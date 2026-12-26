/**
 * Reaktions-, Brems- und Anhalteweg: Faustformeln der Fahrschule und s = v² ÷ (2a). Seit 26.12.2026 hier statt in der
 * Komponente, damit die Texte (lib/rechner-config/auto.ts) dieselben Werte nennen: Dort stand für Schnee und Eis „etwa das
 * Dreifache“, der Rechner setzt für Eis das 5,3-Fache an.
 */
export function faustformelWege(v: number) {
  const reaktion = (v / 10) * 3;
  const bremsNormal = (v / 10) * (v / 10);
  const bremsGefahr = bremsNormal / 2;
  return { reaktion, bremsNormal, bremsGefahr, anhalteNormal: reaktion + bremsNormal, anhalteGefahr: reaktion + bremsGefahr };
}

/**
 * Die Faustformeln entsprechen a = 3,858 m/s² (normal) beziehungsweise a = 7,716 m/s² (Gefahrenbremsung) — hergeleitet
 * daraus, dass 3,6² × 2a genau 100 ergeben muss, damit aus km/h ohne Umrechnung Meter werden.
 */
export const FAUSTFORMEL_A_NORMAL = 3.858;
export const FAUSTFORMEL_A_GEFAHR = 7.716;

/**
 * Verzögerung in m/s² nach Fahrbahnzustand, Werte aus den üblichen Bereichen: trocken 7 bis 9, Regen 5 bis 7, Schnee und Eis
 * 1 bis 3. Quelle: https://www.rechner.club/weg-zeit-geschwindigkeit/bremsweg-berechnen
 */
export const FAHRBAHNEN = [
  { id: 'trocken', name: 'trockener Asphalt', a: 8.0, emoji: '☀️' },
  { id: 'nass', name: 'nasse Fahrbahn', a: 6.0, emoji: '🌧️' },
  { id: 'schnee', name: 'Schnee', a: 3.0, emoji: '❄️' },
  { id: 'eis', name: 'Eis', a: 1.5, emoji: '🧊' },
] as const;

export type FahrbahnId = (typeof FAHRBAHNEN)[number]['id'];

/** Bremsweg in Metern nach s = v²/(2a), v in km/h. */
export function bremswegPhysik(vKmh: number, a: number) {
  const vMs = vKmh / 3.6;
  return (vMs * vMs) / (2 * a);
}

/** Reaktionsweg in Metern bei frei wählbarer Reaktionszeit. */
export function reaktionswegPhysik(vKmh: number, sekunden: number) {
  return (vKmh / 3.6) * sekunden;
}
