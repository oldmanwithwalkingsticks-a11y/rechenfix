/**
 * Proteinbedarf aus Körpergewicht, Aktivität und Ziel.
 *
 * Quellen (Stand 26.12.2026):
 *   - DGE, Referenzwert: 0,8 g/kg für Erwachsene unter 65 Jahren, 1,0 g/kg ab 65 Jahren (Schätzwert).
 *   - DGE, Positionspapier „Proteinzufuhr im Sport“, Ernährungs Umschau 7/2020: bis etwa fünf Stunden Sport in der Woche
 *     kein höherer Bedarf, darüber 1,2 bis 2,0 g/kg. Ab 2 g/kg auf Dauer sind Schäden an den Nieren nicht auszuschließen.
 *   - EFSA: keine Obergrenze; das Doppelte ihres Referenzwerts von 0,83 g/kg, also rund 1,7 g/kg, gilt bei Erwachsenen als sicher
 *     (EFSA Journal 2012;10(2):2557).
 *   - ISSN, Position Stand 2017: 1,4 bis 2,0 g/kg genügen den meisten Sporttreibenden; 20 bis 40 g je Portion.
 * Die Werte je Aktivität innerhalb der Spanne und die Zuschläge für die Ziele sind Rechenannahmen von rechenfix.
 */
export type Aktivitaet = 'kaum' | 'leicht' | 'kraft' | 'intensiv' | 'ausdauer';
export type ProteinZiel = 'halten' | 'aufbau' | 'abnehmen';

/** DGE-Referenzwerte in g je kg Körpergewicht und Tag. */
export const DGE_PROTEIN = { bis64: 0.8, ab65: 1.0 };

/** Spanne der DGE für Menschen, die mehr als etwa fünf Stunden in der Woche trainieren. */
export const DGE_SPORT = { von: 1.2, bis: 2.0, abStundenProWoche: 5 };

/** Referenzwert der EFSA für Erwachsene in g je kg; die DGE rundet auf 0,8. */
export const EFSA_REFERENZ = 0.83;

/** Vom EFSA-Gremium als sicher eingestuft: das Doppelte des eigenen Referenzwerts. */
export const EFSA_SICHER = 2 * EFSA_REFERENZ;

/** Mehr gibt der Rechner nicht aus, auch nicht mit Zuschlag (vorher bis 2,3 g/kg). */
export const PROTEIN_OBERGRENZE = DGE_SPORT.bis;

export const AKTIVITAETEN: { key: Aktivitaet; label: string; faktor: number }[] = [
  { key: 'kaum',     label: 'Kaum aktiv / kein Sport',            faktor: DGE_PROTEIN.bis64 },
  { key: 'leicht',   label: 'Leicht aktiv / Hobbysport',          faktor: DGE_SPORT.von },
  { key: 'kraft',    label: 'Regelmäßiges Krafttraining',         faktor: 1.6 },
  { key: 'intensiv', label: 'Intensives Krafttraining / Bodybuilding', faktor: DGE_SPORT.bis },
  { key: 'ausdauer', label: 'Ausdauersport intensiv',             faktor: 1.4 },
];

export const PROTEIN_ZIELE: { key: ProteinZiel; label: string; zuschlag: number }[] = [
  { key: 'halten',   label: 'Gewicht halten', zuschlag: 0 },
  { key: 'aufbau',   label: 'Muskelaufbau',   zuschlag: 0.2 },
  { key: 'abnehmen', label: 'Abnehmen',       zuschlag: 0.3 },
];

export interface ProteinErgebnis {
  /** g je kg Körpergewicht, höchstens PROTEIN_OBERGRENZE */
  faktor: number;
  /** true = Aktivität und Zuschlag lägen über der Obergrenze */
  begrenzt: boolean;
  bedarf: number;
  proMahlzeit: number;
}

export function berechneProtein(gewicht: number, aktivitaet: Aktivitaet, ziel: ProteinZiel, mahlzeiten: number): ProteinErgebnis | null {
  if (!(gewicht > 0) || !(mahlzeiten > 0)) return null;
  const roh = Math.round((AKTIVITAETEN.find(a => a.key === aktivitaet)!.faktor + PROTEIN_ZIELE.find(z => z.key === ziel)!.zuschlag) * 10) / 10;
  const faktor = Math.min(roh, PROTEIN_OBERGRENZE);
  const bedarf = gewicht * faktor;
  return { faktor, begrenzt: roh > PROTEIN_OBERGRENZE, bedarf, proMahlzeit: bedarf / mahlzeiten };
}
