/**
 * Stromverbrauch privater Haushalte: zentrale Werte für Stromkosten- und Stromvergleich-Rechner und die KI-Anweisungen
 * (app/api/explain/route.ts). Kein Rechner führt eigene Werte je Haushaltsgröße.
 *
 * Anlass (25.12.2026): Für vier Personen standen im Stromkosten-Rechner 4.250 und 4.500 kWh auf derselben Seite, in einer
 * KI-Anweisung 4.000 kWh; keine der Listen nannte eine Quelle.
 *
 * Neue Ausgaben trägt der Termin stromverbrauch-haushalte (lib/termine.ts) ein.
 */

/**
 * Durchschnitt über Wohnungen und Häuser. BDEW-Studie „Stromverbrauch im Haushalt 2025“, Kurzfassung vom 20.05.2026,
 * Folien 9 und 16 (6.657 Haushalte ohne Solaranlage und ohne E-Auto, die nicht mit Strom heizen).
 * Stand: 25.12.2026. Quelle: BDEW_VERBRAUCH_QUELLE.
 *
 * `richtwert` ist die runde Zahl für die Schnellwahl und für Beispiele, höchstens 4 % neben dem Durchschnitt.
 */
export const HAUSHALTSVERBRAUCH = [
  { label: '1 Person', durchschnitt: 1556, richtwert: 1500 },
  { label: '2 Personen', durchschnitt: 2551, richtwert: 2500 },
  { label: '3 Personen', durchschnitt: 3508, richtwert: 3500 },
  { label: '4+ Personen', durchschnitt: 4175, richtwert: 4200 },
] as const;

/** Durchschnitt aller Haushalte derselben Studie (Folie 9). */
export const HAUSHALTSVERBRAUCH_ALLE = 2434;

export const BDEW_VERBRAUCH_QUELLE = {
  titel: 'BDEW: Stromverbrauch im Haushalt 2025 (Kurzfassung, 20. Mai 2026)',
  url: 'https://www.bdew.de/media/documents/BDEW_Stromverbrauchsanalyse_20260520_Kurzfassung_FINAL_T09F4Rr.pdf',
} as const;

/** Wofür ein durchschnittlicher Haushalt Strom braucht, in Prozent. Dieselbe Studie, Folie 24, Spalte 2025. */
export const VERBRAUCHSANTEILE = [
  { bereich: 'Fernseher, Computer, Router und andere Informationstechnik', prozent: 29.2 },
  { bereich: 'Waschen und Trocknen', prozent: 12.6 },
  { bereich: 'Beleuchtung', prozent: 12.3 },
  { bereich: 'Kühlen und Gefrieren', prozent: 10.1 },
  { bereich: 'Kochen', prozent: 8.6 },
  { bereich: 'Spülen', prozent: 7.7 },
] as const;

/**
 * Vergleichswerte nach Wohnform und Warmwasser, kWh im Jahr. Stromspiegel 2025 der co2online gGmbH (erscheint alle zwei
 * Jahre), gelesen am 25.12.2026 auf den Seiten „Stromverbrauch im Haushalt“ und „Stromverbrauch berechnen“, beide gleich.
 * `…Warmwasser`: Warmwasser aus Durchlauferhitzer oder Boiler.
 */
export const STROMSPIEGEL = [
  { label: '1 Person', wohnung: 1200, wohnungWarmwasser: 1600, haus: 1800, hausWarmwasser: 2100 },
  { label: '2 Personen', wohnung: 1900, wohnungWarmwasser: 2500, haus: 2700, hausWarmwasser: 3200 },
  { label: '3 Personen', wohnung: 2400, wohnungWarmwasser: 3500, haus: 3500, hausWarmwasser: 4100 },
  { label: '4 Personen', wohnung: 2600, wohnungWarmwasser: 4000, haus: 3800, hausWarmwasser: 4700 },
  { label: '5 Personen', wohnung: 3100, wohnungWarmwasser: 5000, haus: 4500, hausWarmwasser: 6000 },
] as const;

export const STROMSPIEGEL_QUELLE = {
  titel: 'co2online: Stromspiegel, Stromverbrauch nach Haushaltsgröße',
  url: 'https://www.co2online.de/energie-sparen/strom-sparen/strom-sparen-stromspartipps/stromverbrauch-im-haushalt/',
} as const;

/** Satzteil für die KI-Anweisungen: „1 Person rund 1.500 kWh, …“. */
export const verbrauchFuerKi = (): string =>
  HAUSHALTSVERBRAUCH.map((h) => `${h.label} rund ${h.richtwert.toLocaleString('de-DE')} kWh`).join(', ');
