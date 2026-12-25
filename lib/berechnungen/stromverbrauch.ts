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
 * Durchschnitt nach Wohnform und Warmwasser, kWh im Jahr. Langfassung derselben BDEW-Studie, Folien 24 bis 39, Wert 2025.
 * `wohnung` Mehrfamilienhaus, `haus` Einfamilienhaus; `…Warmwasser`: Warmwasser im Hauptbad mit Strom, sonst ganz ohne Strom.
 * Der BDEW bittet bei Verwendung der Daten um Nennung in der Quellenangabe (Folie 137). Fünf der 16 Werte ab drei Personen
 * beruhen auf 80 bis 127 Haushalten. Mit den Haushalten je Gruppe gewichtet ergeben die Werte HAUSHALTSVERBRAUCH; das rechnet
 * scripts/verify-stromverbrauch.ts nach. Stand: 25.12.2026. Quelle: BDEW_WOHNFORM_QUELLE.
 */
export const VERBRAUCH_WOHNFORM = [
  { label: '1', wohnung: 1265, wohnungWarmwasser: 1678, haus: 1880, hausWarmwasser: 2207 },
  { label: '2', wohnung: 1993, wohnungWarmwasser: 2630, haus: 2817, hausWarmwasser: 3337 },
  { label: '3', wohnung: 2524, wohnungWarmwasser: 3643, haus: 3673, hausWarmwasser: 4259 },
  { label: '4 und mehr', wohnung: 2833, wohnungWarmwasser: 4423, haus: 4162, hausWarmwasser: 5340 },
] as const;

export const BDEW_WOHNFORM_QUELLE = {
  titel: 'BDEW: Stromverbrauch im Haushalt 2025 (Langfassung, 20. Mai 2026)',
  url: 'https://www.bdew.de/media/documents/BDEW_Stromverbrauchsanalyse_20260520_Langfassung_FINAL_Y5imF1o.pdf',
} as const;

/** Satzteil für die KI-Anweisungen: „1 Person rund 1.500 kWh, …“. */
export const verbrauchFuerKi = (): string =>
  HAUSHALTSVERBRAUCH.map((h) => `${h.label} rund ${h.richtwert.toLocaleString('de-DE')} kWh`).join(', ');
