/**
 * Vergleichswerte des ADAC: was ein Auto im Monat und je Kilometer kostet.
 *
 * ADAC_AUTOKOSTEN: Autokostenübersicht „Alle Hersteller“, Ausgabe Herbst/Winter 2026.
 * Stand: Oktober 2026 (im Dokument „Aktualisiert: 10.2026“), gelesen am 24.12.2026.
 * Quelle: https://assets.adac.de/Autodatenbank/Autokosten/autokostenuebersicht.pdf
 * Grundlage: Neuwagen, fünf Jahre, 15.000 km im Jahr, mit Wertverlust, ohne Zinsen, Versicherung ohne Rabatte.
 * Übernommen sind die Spalten „Gesamtkosten“, „Wertverlust“ (Euro im Monat) und „Kosten pro km“ (Cent). `modelle` und
 * `unter600` sind in der Tabelle gezählt: 33 von 1.203 Modellen kosten weniger als 600 € im Monat.
 * Bis 24.12.2026 stand im autokosten-rechner stattdessen „laut ADAC 400 bis 600 €“ für einen Kompaktwagen, das sagt die
 * Übersicht nicht.
 *
 * ADAC_GEBRAUCHT: Unterhaltskosten drei Jahre alter Autos, OHNE Wertverlust, deshalb nie neben die Neuwagenwerte stellen,
 * ohne das dazuzusagen. Stand: 19.03.2026.
 *
 * PFLEGE: Die Übersicht erscheint im Frühjahr und im Herbst. Termin `adac-autokosten-uebersicht` in lib/termine.ts.
 * Konsumiert vom autokosten-rechner und von der FAQ des reisekosten-rechner.
 */
export const ADAC_AUTOKOSTEN = {
  stand: 'Oktober 2026',
  url: 'https://assets.adac.de/Autodatenbank/Autokosten/autokostenuebersicht.pdf',
  jahre: 5,
  kmJahr: 15_000,
  modelle: 1_203,
  unter600: 33,
  guenstigstes: { name: 'Dacia Sandero mit Autogas', monat: 472, wertverlustMonat: 163, centProKm: 37.8 },
  golf: { name: 'VW Golf 1.5 TSI Trend', monat: 705, wertverlustMonat: 349, centProKm: 56.4 },
} as const;

export const ADAC_GEBRAUCHT = {
  stand: 'März 2026',
  url: 'https://presse.adac.de/meldungen/adac-ev/technik/gebraucht-und-guenstig.html',
  name: 'VW Golf Variant',
  alterJahre: 3,
  monat: 346,
} as const;
