/**
 * Vergleichswerte für die Gehaltsseiten unter /finanzen/…-euro-brutto-netto: Verdienste, Mieten, Ausgaben.
 *
 * Nur amtliche Quellen, je Block mit Stand und Fundstelle. Zwei Fallen, die bis Dezember 2026 auf den Seiten standen:
 *  - Monatsverdienst ohne und Jahresverdienst mit Sonderzahlungen sind zwei verschiedene Größen. Wer den Jahreswert durch zwölf
 *    teilt und neben den Monatswert stellt, macht aus 3.500 € „Spitzenniveau“. Hier steht bei jedem Wert, was er enthält.
 *  - Spannen je Beruf ohne Quelle. Alle Berufe kommen aus dem Entgeltatlas, mit der Kennung zum Nachschlagen.
 *
 * Neue Ausgaben: Termin „gehaltsseiten-vergleichswerte“ in lib/termine.ts. Geprüft von scripts/verify-gehaltsseiten.ts.
 */

/**
 * Verteilung der Bruttomonatsverdienste von Vollzeitbeschäftigten im April 2025, ohne Sonderzahlungen, in Prozent je Klasse.
 * Klassenbreite 200 €: [untere Grenze, Anteil]. 1,78 % verdienen mehr als 12.100 €.
 * Quelle: Statistisches Bundesamt, Verdiensterhebung 2025 (Grafik „Verteilung der Bruttomonatsverdienste“), abgerufen am 29.12.2026.
 */
const VERTEILUNG_BREITE = 200;
const VERTEILUNG_APRIL_2025: readonly (readonly [number, number])[] = [
  [100, 0.01], [300, 0.02], [500, 0.04], [700, 0.04], [900, 0.05], [1100, 0.08], [1300, 0.1], [1500, 0.25],
  [1700, 0.36], [1900, 0.66], [2100, 1.76], [2300, 2.98], [2500, 4.21], [2700, 4.75], [2900, 5.54], [3100, 5.62],
  [3300, 5.89], [3500, 6.26], [3700, 5.64], [3900, 5.16], [4100, 4.5], [4300, 4.33], [4500, 4.03], [4700, 3.45],
  [4900, 3.27], [5100, 2.87], [5300, 2.6], [5500, 2.29], [5700, 2.18], [5900, 1.9], [6100, 1.73], [6300, 1.6],
  [6500, 1.59], [6700, 1.31], [6900, 1.19], [7100, 1.03], [7300, 0.87], [7500, 0.85], [7700, 0.77], [7900, 0.72],
  [8100, 0.56], [8300, 0.55], [8500, 0.52], [8700, 0.44], [8900, 0.41], [9100, 0.37], [9300, 0.32], [9500, 0.33],
  [9700, 0.26], [9900, 0.33], [10100, 0.24], [10300, 0.21], [10500, 0.19], [10700, 0.18], [10900, 0.18], [11100, 0.15],
  [11300, 0.12], [11500, 0.14], [11700, 0.11], [11900, 0.11],
];

/** Anteil der Vollzeitbeschäftigten in Prozent, die weniger als `bruttoMonat` verdienen (innerhalb einer Klasse gleichmäßig verteilt). */
export function anteilMitWenigerVerdienst(bruttoMonat: number): number {
  let summe = 0;
  for (const [von, anteil] of VERTEILUNG_APRIL_2025) {
    summe += anteil * Math.min(1, Math.max(0, (bruttoMonat - von) / VERTEILUNG_BREITE));
  }
  return summe;
}

/** Bruttomonatsverdienst, unter dem `prozent` der Vollzeitbeschäftigten liegen; 50 ergibt die Mitte (Median). */
export function verdienstAnDerStelle(prozent: number): number {
  let summe = 0;
  for (const [von, anteil] of VERTEILUNG_APRIL_2025) {
    if (summe + anteil >= prozent) return von + ((prozent - summe) / anteil) * VERTEILUNG_BREITE;
    summe += anteil;
  }
  throw new Error(`Über ${summe.toFixed(1)} % reicht die Verteilung nicht.`);
}

/**
 * Entgeltatlas der Bundesagentur für Arbeit, Datenstand 2025, Deutschland, Vollzeit: ein Viertel verdient weniger als `unten`, die
 * Hälfte weniger als `mitte`, ein Viertel mehr als `oben`. Urlaubs- und Weihnachtsgeld sind enthalten und auf zwölf Monate verteilt.
 * Abgerufen am 29. und 30.12.2026: https://web.arbeitsagentur.de/entgeltatlas/beruf/<id>
 */
export type Beruf = { id: number; name: string; unten: number; mitte: number; oben: number };
export const BERUFE = {
  friseur: { id: 9907, name: 'Friseurin, Friseur', unten: 1836, mitte: 2236, oben: 2545 },
  gastronomie: { id: 136122, name: 'Fachkraft Gastronomie', unten: 2275, mitte: 2652, oben: 3128 },
  gebaeudereinigung: { id: 10233, name: 'Gebäudereinigerin, Gebäudereiniger', unten: 2441, mitte: 2776, oben: 3215 },
  verkauf: { id: 6627, name: 'Verkäuferin, Verkäufer', unten: 2465, mitte: 2976, oben: 3748 },
  baecker: { id: 3623, name: 'Bäckerin, Bäcker', unten: 2572, mitte: 2980, oben: 3475 },
  koch: { id: 3722, name: 'Köchin, Koch', unten: 2563, mitte: 3018, oben: 3581 },
  berufskraftfahrer: { id: 14717, name: 'Berufskraftfahrerin, Berufskraftfahrer', unten: 2743, mitte: 3196, oben: 3787 },
  mfa: { id: 33213, name: 'Medizinische Fachangestellte', unten: 2824, mitte: 3329, oben: 3868 },
  tischler: { id: 4458, name: 'Tischlerin, Tischler', unten: 2892, mitte: 3355, oben: 3857 },
  lager: { id: 27538, name: 'Fachlageristin, Fachlagerist', unten: 2861, mitte: 3382, oben: 4075 },
  elektro: { id: 15637, name: 'Elektronikerin, Elektroniker (Gebäudetechnik)', unten: 3335, mitte: 3935, oben: 4738 },
  buero: { id: 123265, name: 'Kauffrau, Kaufmann für Büromanagement', unten: 3140, mitte: 4022, oben: 5188 },
  erzieher: { id: 9159, name: 'Erzieherin, Erzieher', unten: 3842, mitte: 4314, oben: 4848 },
  altenpflege: { id: 134834, name: 'Pflegefachkraft in der Altenpflege', unten: 3983, mitte: 4438, oben: 4886 },
  industriemechaniker: { id: 29056, name: 'Industriemechanikerin, Industriemechaniker', unten: 3880, mitte: 4573, oben: 5384 },
  fachinformatiker: { id: 7817, name: 'Fachinformatikerin, Fachinformatiker (Systemintegration)', unten: 4101, mitte: 5189, oben: 6741 },
  itAdmin: { id: 15290, name: 'IT-Systemadministratorin, IT-Systemadministrator', unten: 4470, mitte: 5536, oben: 6817 },
  bauingenieur: { id: 59335, name: 'Ingenieurin, Ingenieur im Hochbau', unten: 4656, mitte: 5731, oben: 7067 },
  softwareentwicklung: { id: 15260, name: 'Softwareentwicklerin, Softwareentwickler', unten: 5034, mitte: 6301, oben: 7723 },
} as const satisfies Record<string, Beruf>;
/** Mitte über alle Berufe, gleiche Abgrenzung. Quelle: Bundesagentur für Arbeit, Pressemitteilung 27/2026 zu den Entgelten 2025. */
export const ENTGELT_MITTE_ALLE_BERUFE = 4217;

/**
 * Angebotsmieten 2025 je m² und Monat, nettokalt: Wohnungen im Internet, 40 bis 100 m², unmöbliert, mittlere Ausstattung,
 * mittlere bis gute Lage, Neubau und Bestand. Wer schon länger wohnt, zahlt meist weniger.
 * Quelle: BBSR-Wohnungsmarktbeobachtung, Antwort der Bundesregierung vom 25.03.2026 (Bundestagsdrucksache 21/5005, Frage 99).
 */
export type Stadt = { name: string; mieteQm: number; sachsen: boolean };
export const STAEDTE = {
  duisburg: { name: 'Duisburg', mieteQm: 8.14, sachsen: false },
  essen: { name: 'Essen', mieteQm: 9.12, sachsen: false },
  dortmund: { name: 'Dortmund', mieteQm: 9.4, sachsen: false },
  dresden: { name: 'Dresden', mieteQm: 9.51, sachsen: true },
  leipzig: { name: 'Leipzig', mieteQm: 10.05, sachsen: true },
  bremen: { name: 'Bremen', mieteQm: 10.78, sachsen: false },
  nuernberg: { name: 'Nürnberg', mieteQm: 12.1, sachsen: false },
  koeln: { name: 'Köln', mieteQm: 13.65, sachsen: false },
  duesseldorf: { name: 'Düsseldorf', mieteQm: 13.61, sachsen: false },
  hamburg: { name: 'Hamburg', mieteQm: 14.83, sachsen: false },
  berlin: { name: 'Berlin', mieteQm: 15.25, sachsen: false },
  stuttgart: { name: 'Stuttgart', mieteQm: 16.06, sachsen: false },
  frankfurt: { name: 'Frankfurt am Main', mieteQm: 16.58, sachsen: false },
  muenchen: { name: 'München', mieteQm: 21.29, sachsen: false },
} as const satisfies Record<string, Stadt>;

/**
 * Nebenkosten mit Heizung und Warmwasser je m² und Monat, ohne Haushaltsstrom.
 * Quelle: Deutscher Mieterbund, Betriebskostenspiegel für das Abrechnungsjahr 2024 (18.12.2025), wie im Nebenkosten-Rechner.
 */
export const NEBENKOSTEN_QM = 2.67;

/**
 * Konsumausgaben privater Haushalte 2025 je Monat, gesamt und davon Wohnen, Energie und Instandhaltung.
 * Quelle: Statistisches Bundesamt, Laufende Wirtschaftsrechnungen, Tabelle „Haushaltstyp“, Stand 10.12.2026.
 */
export const KONSUMAUSGABEN = {
  alleinlebend: { gesamt: 2097, wohnen: 874 },
  dreiPersonen: { gesamt: 4546, wohnen: 1502 },
} as const;
/** Ausgaben Alleinlebender ohne Wohnen: Lebensmittel, Verkehr, Freizeit, Kleidung und alles andere. */
export const KONSUM_ALLEIN_OHNE_WOHNEN = KONSUMAUSGABEN.alleinlebend.gesamt - KONSUMAUSGABEN.alleinlebend.wohnen;
