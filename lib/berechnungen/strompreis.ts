/**
 * Strompreis Deutschland — zentrale SSOT.
 *
 * Quelle: BDEW-Strompreisanalyse Oktober 2026 (28.10.2026) für den Durchschnitt, Verivox
 * (Dezember 2026) für Neukundentarif und Grundversorgung. Alle Preise auf ganze Cent gerundet.
 * Aktualisieren, sobald der BDEW eine neue Ausgabe veröffentlicht (wenige Male im Jahr).
 *
 * Konsumenten importieren ausschließlich `getStrompreis(profil)` oder die
 * passende benannte Konstante — niemals hartcodierte Werte (32, 36, 37 ct
 * etc.) verwenden.
 */

export const STROMPREIS_2026 = {
  /** BDEW-Mittelwert aller Tarife (Bestand + Neu + Grundversorgung), 3.500 kWh/Jahr, inkl. Grundpreis; genau 37,3 (STROMPREIS_META.durchschnittGenau) */
  durchschnitt_bdew: 37,
  /** Typischer Festpreis-Neukundentarif inkl. Grundpreis. Verivox 02.12.2026 und Jahresrückblick 17.12.2026 rund 33, Tageswert 18.12.2026 rund 34 (4.000 kWh) */
  neukunden_festpreis: 33,
  /** Grundversorgungstarif. Verivox 02.12.2026: 40 bis 41 ct inkl. Grundpreis (4.000 kWh) */
  grundversorgung: 40,
  /**
   * Wärmepumpenstrom mit eigenem Zähler, inkl. Grundpreis: 25,99 ct am 1. April 2026 bei 7.500 kWh (Monitoringbericht
   * Energie 2026, Tabelle 45). Genauer Wert und Preis ohne eigenen Zähler: PREISE_BNETZA in heizpreise.ts, dort stehen
   * auch die Preise der anderen Heizungen. Stand: 25.12.2026.
   */
  waermepumpen_tarif: 26,
} as const;

/**
 * Herkunft und Alter der Werte oben. Bewusst NICHT in STROMPREIS_2026 selbst,
 * weil StromTarifProfil dessen Schluessel als Tarifprofile verwendet — ein
 * Textfeld dort wuerde den Rueckgabetyp von getStrompreis aufweichen.
 */
export const STROMPREIS_META = {
  /** Datenstand der Quelle. BDEW veroeffentlicht wenige Male im Jahr. */
  stand: '2026-10',
  /** Ungerundeter BDEW-Durchschnitt der Ausgabe `stand`, ct/kWh; durchschnitt_bdew ist dieser Wert auf ganze Cent gerundet. */
  durchschnittGenau: 37.3,
  /**
   * Tag, an dem zuletzt gegen die BDEW-Seite abgeglichen wurde, ob eine neuere
   * Ausgabe vorliegt. Diesen Wert prueft check-jahreswerte, nicht `stand`:
   * Ein alter Datenstand bedeutet hier keinen falschen Wert, sondern nur, dass
   * die Quelle selbst noch nichts Neueres veroeffentlicht hat.
   * Zuletzt bestaetigt: Ausgabe Oktober 2026 (28.10.2026), Haushalte bisher
   * 37,3 ct/kWh (April-Ausgabe 37,0, Januar-Ausgabe 37,2 ct/kWh).
   */
  geprueft: '2026-12-22',
  quelle: 'BDEW-Strompreisanalyse',
  /** Monat der Verivox-Preise fuer neukunden_festpreis und grundversorgung. */
  standNeukunden: '2026-12',
} as const;

/**
 * Stromsteuer für Haushalte in ct/kWh, ohne Mehrwertsteuer.
 * § 3 StromStG: 20,50 €/MWh. § 16 Abs. 2 StromStG: 1,00 €/MWh vom 01.01.2027 bis 31.12.2027.
 * Stand: 22.12.2026. Quelle: Haushaltsbegleitgesetz 2027, Art. 15, BGBl. 2026 I Nr. 393 vom 21.12.2026.
 * Texte nennen beide Sätze mit Jahr; so bleiben die statisch gebauten Seiten über den Jahreswechsel richtig.
 */
export const STROMSTEUER = {
  regelsatz: 2.05,
  satz2027: 0.1,
  /** Senkung mit 19 % Mehrwertsteuer in ct/kWh: (2,05 − 0,1) × 1,19 = 2,3205 */
  entlastung2027Brutto: (2.05 - 0.1) * 1.19,
} as const;

/**
 * Was ein Wechsel im Schnitt bringt, ct/kWh. Bundesnetzagentur, SMARD-Artikel „Einzelhandelsdaten Strom und Gas“ vom
 * 27.10.2026: Preise am 1. April 2026; Vorteil der 3,7 Millionen Haushalte, die im ersten Halbjahr 2026 gewechselt haben.
 * Stand: 25.12.2026. Die Bundesnetzagentur rechnet mit 3.500 kWh im Jahr. Neue Ausgabe: Termin smard-einzelhandel-strom.
 */
export const STROMWECHSEL_BNETZA = {
  stichtag: '1. April 2026',
  zeitraum: 'ersten Halbjahr 2026',
  grundversorgung: 41.23,
  /** Vertrag beim örtlichen Grundversorger außerhalb der Grundversorgung. */
  sondervertragGrundversorger: 37.62,
  andererLieferant: 36.85,
  vorteilWechsler: 2.57,
  verbrauch: 3500,
  quelle: {
    titel: 'Bundesnetzagentur (SMARD): Einzelhandelsdaten Strom und Gas 2026',
    url: 'https://www.smard.de/page/home/topic-article/444/221452/einzelhandelsdaten-strom-und-gas',
  },
} as const;

/**
 * Ökostrom gegen alle Verträge, Durchschnitt der Haushaltskunden am 1. April 2026, ct/kWh. Monitoringbericht 2026 von
 * Bundesnetzagentur und Bundeskartellamt (25.11.2026), S. 31. Stand: 25.12.2026. Neue Ausgabe: Termin monitoringbericht-strom.
 */
export const OEKOSTROM_BNETZA = {
  oekostrom: 37.31,
  alleVertraege: 37.96,
  /** Anteil der Haushaltskunden mit Ökostrom 2025, Prozent. */
  anteilHaushalte: 63,
  quelle: {
    titel: 'Bundesnetzagentur und Bundeskartellamt: Monitoringbericht Energie 2026',
    url: 'https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf',
  },
} as const;

/**
 * CO₂ des deutschen Strommix je verbrauchter Kilowattstunde, ohne Vorketten. Umweltbundesamt: 344 g im Jahr 2025 (2024: 353,
 * 2023: 379). Stand: 25.12.2026. Neuer Wert im Frühjahr: Termin heizdaten-kww.
 */
export const STROMMIX_CO2 = {
  kgJeKwh: 0.344,
  jahr: 2025,
  quelle: {
    titel: 'Umweltbundesamt: Strom- und Wärmeversorgung in Zahlen',
    url: 'https://www.umweltbundesamt.de/themen/klima-energie/energieversorgung/strom-waermeversorgung-in-zahlen',
    hinweis: 'Strommix 2025: 344 g CO₂ je Kilowattstunde.',
  },
} as const;

export type StromTarifProfil = keyof typeof STROMPREIS_2026;

export function getStrompreis(profil: StromTarifProfil = 'durchschnitt_bdew'): number {
  return STROMPREIS_2026[profil];
}
