import { leseZahl } from '@/lib/zahlenformat';

export type Einheit = 'g' | 'kg' | 'ml' | 'l' | 'EL' | 'TL' | 'Stück' | 'Prise' | 'Bund' | 'Dose' | 'Becher';

export const EINHEITEN: Einheit[] = ['g', 'kg', 'ml', 'l', 'EL', 'TL', 'Stück', 'Prise', 'Bund', 'Dose', 'Becher'];

const PLURAL: Partial<Record<Einheit, string>> = { Prise: 'Prisen', Dose: 'Dosen' };

/** „1 Dose“, „0,5 Dose“, „2 Dosen“. */
export function formatEinheit(menge: number, einheit: Einheit): string {
  return menge <= 1 ? einheit : PLURAL[einheit] ?? einheit;
}

/**
 * Menge aus einem Rezept: Zahlen wie „250“, „1.500“ und „1,5“, dazu Brüche wie „1/2“, „1 1/2“, „½“ und „1½“. Alles andere
 * („2-3“, „etwas“) ergibt null. `parseFloat` las „1.500“ als 1,5 und „1/2“ als 1.
 */
export function leseMenge(text: string): number | null {
  const t = text
    .replace(/[\u00BC-\u00BE\u2150-\u215E]/g, zeichen => ` ${zeichen.normalize('NFKD')}`)
    .replace(/\u2044/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
  const bruch = /^(?:(\d+) )?(\d+) ?\/ ?(\d+)$/.exec(t);
  if (bruch) return Number(bruch[3]) === 0 ? null : Number(bruch[1] ?? 0) + Number(bruch[2]) / Number(bruch[3]);
  const zahl = leseZahl(t);
  return zahl === null || zahl < 0 ? null : zahl;
}

/** So weit darf eine küchentaugliche Rundung vom gerechneten Wert abweichen. Darüber bleibt die Menge genauer stehen. */
const MAX_ABWEICHUNG = 0.2;

/** Schrittweite, mit der eine Menge abgemessen wird. */
function schrittweite(n: number, einheit: Einheit): number {
  if (einheit === 'EL' || einheit === 'TL') return n < 1 ? 0.25 : 0.5;
  if (einheit === 'g' || einheit === 'ml') return n < 10 ? 0.5 : 5;
  return 0.01; // kg und l
}

/**
 * Rundet eine umgerechnete Menge auf das, was man abmessen kann. Stück, Bund, Dose, Becher und Prise bleiben ganz und
 * mindestens 1; steht im Original schon ein halbes Stück, gelten halbe Schritte.
 */
export function rundeMenge(n: number, einheit: Einheit, original: number): number {
  if (n <= 0) return 0;
  if (!['EL', 'TL', 'g', 'ml', 'kg', 'l'].includes(einheit)) {
    const schritt = Number.isInteger(original) ? 1 : 0.5;
    return Math.max(schritt, Math.round(n / schritt) * schritt);
  }
  const schritt = schrittweite(n, einheit);
  const gerundet = Math.round(n / schritt) * schritt;
  return Math.abs(gerundet - n) <= MAX_ABWEICHUNG * n ? Number(gerundet.toFixed(2)) : Number(n.toPrecision(2));
}

export type NeueMenge =
  | { art: 'leer' }
  | { art: 'ungelesen' }
  | { art: 'ok'; original: number; neu: number; text: string };

/** Menge einer Zutat für die neue Portionenzahl. Eine Prise wird nie skaliert. */
export function rechneMenge(menge: string, einheit: Einheit, faktor: number): NeueMenge {
  if (menge.trim() === '') return { art: 'leer' };
  const original = leseMenge(menge);
  if (original === null) return { art: 'ungelesen' };
  const neu = rundeMenge(einheit === 'Prise' ? original : original * faktor, einheit, original);
  const stellen = einheit === 'kg' || einheit === 'l' ? 2 : 0;
  const text = neu.toLocaleString('de-DE', { minimumFractionDigits: neu === 0 ? 0 : stellen, maximumFractionDigits: 4 });
  return { art: 'ok', original, neu, text: `${text} ${formatEinheit(neu, einheit)}` };
}
