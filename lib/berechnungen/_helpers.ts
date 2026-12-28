/**
 * Interne Helper-Funktionen für den `lib/berechnungen`-Layer.
 * Unterstrich-Prefix signalisiert: private Helfer, kein öffentliches Modul.
 * Rechner-Komponenten importieren NICHT direkt aus _helpers, sondern aus
 * der jeweiligen Domain-Lib (brutto-netto.ts, teilzeit.ts, urlaubstage.ts …).
 */

/**
 * Urlaubstage auf zwei Nachkommastellen, ohne Auf- oder Abrunden auf ganze Tage. Für den vollen Jahresurlaub,
 * die Umrechnung auf andere Arbeitstage (Teilzeit) und den vertraglichen Mehrurlaub: Ohne Rundungsvorschrift
 * bleibt der Bruchteil stehen (BAG, 23.01.2018, 9 AZR 200/17, Rn. 30 ff.; BAG, 08.05.2018, 9 AZR 578/17, Rn. 11).
 * Stand: 26.12.2026. Vorher wurde auch hier ab 0,5 aufgerundet (27,5 → 28, 28 × 3/5 = 16,8 → 17).
 */
export function urlaubstageGenau(tage: number): number {
  return Math.round(tage * 100) / 100;
}

/**
 * Teilurlaub nach § 5 Abs. 1 a–c BUrlG, und nur der: Bruchteile von mindestens einem halben Tag werden auf volle
 * Tage aufgerundet (§ 5 Abs. 2 BUrlG), kleinere bleiben auf zwei Nachkommastellen stehen, weil Abrunden ohne
 * Rechtsgrundlage unzulässig ist (BAG, 23.01.2018, 9 AZR 200/17). Stand: 26.12.2026.
 *
 * Gesetzestext: „Bruchteile von Urlaubstagen, die mindestens einen halben
 * Tag ergeben, sind auf volle Urlaubstage aufzurunden."
 */
export function rundeTeilurlaub(tage: number): number {
  const t = Math.round(tage * 1e6) / 1e6; // Gleitkomma-Reste (z. B. 13,4999999) glätten
  const ganz = Math.floor(t);
  const rest = t - ganz;
  return rest >= 0.5 ? ganz + 1 : Math.round(t * 100) / 100;
}

/**
 * Durchschnittliche Wochen pro Monat (52/12 ≈ 4,3333…).
 * Bewusst als Division-Ausdruck statt gerundetes Literal — macht die
 * Herkunft explizit und vermeidet „Warum nicht 4,33?"-Diskussionen.
 * Verwendet in Stundenlohn- und Gehalts-Hochrechnungen.
 */
export const WOCHEN_PRO_MONAT = 52 / 12;

/**
 * Wochenstunden einer Vollzeitstelle, wo ein Rechner kein eigenes Stundenfeld hat
 * (Brutto-Netto „Netto pro Stunde“, Mindestlohn-Hinweis, Seite „Mindestlohn netto“, Tipp des Tages).
 */
export const VOLLZEIT_WOCHENSTUNDEN = 40;

/**
 * Arbeitsstunden einer Vollzeitstelle im Monatsdurchschnitt: 40 × 52 ÷ 12 = 173,33…
 * W196: Vorher stand an drei Stellen 160 (4 Wochen × 40) und in einer FAQ 174. Ein Monat hat
 * im Schnitt 52 ÷ 12 = 4,33 Wochen, nicht 4.
 */
export const VOLLZEIT_STUNDEN_MONAT = VOLLZEIT_WOCHENSTUNDEN * WOCHEN_PRO_MONAT;

/**
 * W206: Beitrag als Anteil eines Entgelts, kaufmännisch auf Cent gerundet und ohne Gleitkommafehler.
 * Gerechnet wird in ganzen Zahlen: Entgelt in Cent mal Satz in Millionsteln. `satz` ist ein Anteil
 * (0,175 für 17,5 %), höchstens sechs Nachkommastellen; so passt auch der halbe Zusatzbeitrag einer
 * Krankenkasse mit zwei Nachkommastellen (2,69 % ÷ 2 = 0,01345) hinein.
 * Vorher hieß es Math.round(entgelt × satz × 100) ÷ 100. Das rundet bei einem halben Cent falsch ab,
 * wenn das Produkt knapp darunter dargestellt wird: 175 × 0,175 ergibt 30,624999…, also 30,62 € statt 30,63 €.
 */
export function anteilCent(entgelt: number, satz: number): number {
  const cent = Math.round(entgelt * 100);
  const millionstel = Math.round(satz * 1_000_000);
  const produkt = cent * millionstel;
  const gerundet = produkt >= 0 ? Math.floor((produkt + 500_000) / 1_000_000) : -Math.floor((-produkt + 500_000) / 1_000_000);
  return gerundet / 100;
}
