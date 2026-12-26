/**
 * Marktwerte und Bewertungsskala zum Leasingfaktor. Vorher stand auf der Seite „Branchenschnitt 0,63“ ohne Quelle; das war der
 * Wert von LeasingMarkt.de für 2024.
 *
 * Durchschnitte: LeasingMarkt.de, Leasing-Rückspiegel 2025, S. 6, 11 und 12 (angefragte Fahrzeuge, Rate durch Bruttolistenpreis).
 * Skala: LeasingMarkt.de, Ratgeber „Leasingfaktor“. Andere setzen die Grenzen anders, der ADAC nennt bis 1,2 noch „gut“.
 * Stand: 26.12.2026. Neue Ausgabe: Termin `leasing-rueckspiegel` in lib/termine.ts.
 */
export const LEASINGFAKTOR_MARKT = {
  jahr: 2025,
  gesamt: 0.62,
  privat: 0.61,
  gewerbe: 0.63,
  antrieb: { benzin: 0.60, elektro: 0.61, diesel: 0.64, hybrid: 0.69 },
  quelle: 'https://www.leasingmarkt.de/contentful-media-cdn/3vVyO3uw60uSWckmhFK3QN-30a25e006bd00d5a0148388bee3bbea2-Leasing-Rueckspiegel-2025.pdf',
  quelleSkala: 'https://www.leasingmarkt.de/magazin/leasing/leasingfaktor',
};

/** `unter`: Der Faktor (auf zwei Stellen gerundet) liegt darunter. Die letzte Stufe hat keine Grenze. */
export const LEASINGFAKTOR_SKALA: { unter: number; bereich: string; label: string; farbe: string }[] = [
  { unter: 0.5, bereich: 'unter 0,50', label: 'Top-Angebot', farbe: 'green' },
  { unter: 0.7, bereich: '0,50 – 0,69', label: 'sehr gut', farbe: 'green' },
  { unter: 0.9, bereich: '0,70 – 0,89', label: 'gut', farbe: 'lime' },
  { unter: 1.01, bereich: '0,90 – 1,00', label: 'okay', farbe: 'amber' },
  { unter: Infinity, bereich: 'über 1,00', label: 'eher teuer', farbe: 'red' },
];

export const bewerteLeasingfaktor = (faktor: number) =>
  LEASINGFAKTOR_SKALA.find(s => Math.round(faktor * 100) / 100 < s.unter)!;
