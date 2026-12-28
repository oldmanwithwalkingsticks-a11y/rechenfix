/**
 * Pflichtfelder eines Rechners. `parseDeutscheZahl('')` ist 0, ein geleertes Feld rechnete deshalb still mit 0 weiter:
 * „Infinity Pakete“ im Laminat-Rechner, „Ihre Miete ist zulässig“ ohne Wohnfläche (gemessen am 26.12.2026).
 *
 * Verwendung in jeder Rechner-Komponente mit <NummerEingabe>, direkt vor dem return:
 *
 *   const fehlend = fehlendeFelder(
 *     ['Kaufpreis', kaufpreis, '>0'],             // leer oder 0 ist keine Angabe
 *     ['Zinssatz', zinssatz],                     // 0 ist erlaubt, leer nicht
 *     modus === 'direkt' && ['Fläche', flaeche],  // Feld nur in dieser Betriebsart sichtbar
 *     ['Menge der Zutaten', zutaten.map(z => z.menge)], // Zeilenliste: ein leeres Feld genügt
 *     mounted && ['Einzugsdatum', einzug, 'datum'],     // Datumsfeld; `mounted`, wenn erst ein useEffect den Startwert setzt
 *     ['Beginn', beginn, 'zeit'],                       // Uhrzeitfeld
 *   );
 *   …
 *   <ErgebnisBereich fehlend={fehlend}>…Ergebnis, Kopieren, „Fix erklärt“…</ErgebnisBereich>
 *
 * Freiwillige Felder (Preis je Paket, Türen, einzelne Kostenposten) stehen nicht in der Liste, sondern mit Begründung in
 * scripts/verify-leere-felder.ts. Das Skript leert jedes vorbelegte Feld jedes Rechners und prüft den Hinweis.
 */
import { parseDeutscheZahl } from './zahlenformat';

export type Pflichtfeld = readonly [name: string, wert: string | readonly string[], regel?: '>0' | 'datum' | 'zeit'];

/**
 * Brauchbares Datum aus <input type="date">: leer ist keins, und ein Jahr vor 1000 entsteht nur, solange jemand die Jahreszahl
 * noch tippt („0002“, „0020“, „0202“).
 */
export const istDatum = (wert: string): boolean => /^[1-9]\d{3}-\d{2}-\d{2}$/.test(wert);
const istZeit = (wert: string): boolean => /^\d{2}:\d{2}/.test(wert);

const istLeer = (wert: string): boolean => {
  const text = wert.trim();
  return text === '' || text === '-' || Number.isNaN(parseDeutscheZahl(text));
};

/**
 * Namen der Pflichtfelder ohne brauchbare Angabe, in der Reihenfolge der Eingaben und ohne Doppelte. Steht im Feld eine
 * 0, die keine Angabe ist, sagt der Name das dazu: „Wohnfläche (größer als 0)“.
 */
export function fehlendeFelder(...felder: (Pflichtfeld | false | null | undefined)[]): string[] {
  const namen: string[] = [];
  for (const feld of felder) {
    if (!feld) continue;
    const [name, angabe, regel] = feld;
    const werte = typeof angabe === 'string' ? [angabe] : angabe;
    const leer = regel === 'datum' ? (w: string) => !istDatum(w) : regel === 'zeit' ? (w: string) => !istZeit(w) : istLeer;
    const text = werte.some(leer) ? name
      : regel === '>0' && werte.some(wert => !(parseDeutscheZahl(wert) > 0)) ? `${name} (größer als 0)` : null;
    if (text && !namen.includes(text)) namen.push(text);
  }
  return namen;
}
