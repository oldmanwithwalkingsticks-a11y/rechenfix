/**
 * Elternzeit nach dem BEEG: Zeitraum, Anmeldefrist, Kündigungsschutz und Restanspruch für die Mutter (p1) und den anderen
 * Elternteil (p2). Je Elternteil ein zusammenhängender Abschnitt.
 *
 * - § 15 Abs. 2: höchstens 36 Monate je Elternteil und Kind bis zum dritten Geburtstag; davon dürfen bis zu 24 Monate
 *   zwischen dem dritten und dem achten Geburtstag liegen. Der Mutterschutz nach der Geburt zählt bei der Mutter mit
 *   (Satz 3): Nach acht Wochen bleiben ihr rund 34 Monate.
 * - § 15 Abs. 4: höchstens 32 Wochenstunden Arbeit, für vor dem 01.09.2021 geborene Kinder 30 (§ 28 Abs. 1).
 * - § 16 Abs. 1: Anmeldung 7 Wochen vor Beginn, für Zeiten ab dem dritten Geburtstag 13 Wochen.
 * - § 18 Abs. 1: Kündigungsschutz ab der Anmeldung, frühestens 8 bzw. 14 Wochen vor Beginn, bis zum Ende.
 * - § 4 Abs. 3, 4 und 6: zwei weitere Monate Basiselterngeld, höchstens ein Monat gleichzeitig (Geburten ab 01.04.2024).
 * - § 3 Abs. 2 MuSchG: Ende des Mutterschutzes, gerechnet mit schutzfristNachGeburt aus mutterschutz.ts.
 * Stand: 27.12.2026. Quelle: https://www.gesetze-im-internet.de/beeg/
 *
 * Bis 26.12.2026 zog der Rechner den Mutterschutz nicht vom Anspruch der Mutter ab (nach zwölf Monaten 24 statt rund 22 Monate
 * Rest) und nahm auch Zeiten vor der Geburt, nach dem achten Geburtstag und mehr als 24 Monate nach dem dritten hin.
 *
 * Fristen (W179): Ende ist der letzte Tag (§ 188 Abs. 2, 3 BGB), 12 Monate ab 13.03.2026 enden am 12.03.2027. Die 7 bzw. 13
 * Wochen laufen bis zum Tag vor Beginn, die Anmeldung muss am Tag davor da sein: Beginn minus 50 bzw. 92 Tage.
 */

import { addMonateLokal, fristEndeMonate, isoLokal, parseIsoLokal } from '../datum-lokal';
import { schutzfristNachGeburt } from './mutterschutz';

export const MAX_ELTERNZEIT_MONATE = 36; // § 15 Abs. 2 BEEG
export const MAX_MONATE_NACH_3_GEBURTSTAG = 24; // § 15 Abs. 2 Satz 2 BEEG
export const ANMELDEFRIST_TAGE_VOR_3_GEBURTSTAG = 49; // 7 Wochen, § 16 Abs. 1 Satz 1 Nr. 1 BEEG
export const ANMELDEFRIST_TAGE_NACH_3_GEBURTSTAG = 91; // 13 Wochen, § 16 Abs. 1 Satz 1 Nr. 2 BEEG
export const KUENDIGUNGSSCHUTZ_TAGE_VOR_BEGINN = 56; // 8 Wochen, § 18 Abs. 1 Satz 2 Nr. 1 BEEG
export const KUENDIGUNGSSCHUTZ_TAGE_VOR_BEGINN_NACH_3_GEBURTSTAG = 98; // 14 Wochen, § 18 Abs. 1 Satz 2 Nr. 2 BEEG
export const PARTNERMONATE_MINDEST = 2; // § 4 Abs. 4 BEEG
export const TEILZEITANSPRUCH_AB_STUNDEN = 15; // § 15 Abs. 7 Satz 1 Nr. 3 BEEG

/** Erlaubte Wochenstunden in der Elternzeit im Schnitt des Monats: 32, für vor dem 01.09.2021 geborene Kinder 30. */
export function maxWochenstunden(geburt: Date): number {
  return geburt < new Date(2021, 8, 1) ? 30 : 32;
}

export interface ElternzeitInput {
  /** ISO-Datum. Pflicht. Bei leer/ungültig: null. */
  geburt: string;
  /** Errechneter Termin, ISO-Datum. Nur nötig, wenn das Kind früher kam: Dann dauert der Mutterschutz länger. */
  termin?: string;
  /** Mutterschutz nach der Geburt zwölf statt acht Wochen (Früh- oder Mehrlingsgeburt, Behinderung des Kindes). */
  zwoelfWochen?: boolean;
  /** Beginn der Mutter. Leer = Tag nach dem Mutterschutz. */
  p1Beginn?: string;
  p1Monate?: number;
  /** Beginn des anderen Elternteils. Leer = Tag der Geburt. */
  p2Beginn?: string;
  p2Monate?: number;
}

export interface Zeitspanne { monate: number; tage: number }

/** Warum ein Zeitraum nicht möglich ist. Die Sätze dazu stehen in der Komponente. */
export type ElternzeitProblem = 'volleMonate' | 'vorGeburt' | 'imMutterschutz' | 'zuLang' | 'nachDrittemZuLang' | 'nachAchtem';

export interface ElternzeitAbschnitt {
  beginn: Date;
  /** Letzter Tag; bei 0 Monaten der Tag vor dem Beginn. */
  ende: Date;
  monate: number;
  anmeldung: Date;
  /** Der Schutz beginnt mit der Anmeldung, aber nicht vor diesem Tag. */
  schutzAb: Date;
  probleme: ElternzeitProblem[];
  /** Was vom Anspruch bleibt; bei einem Problem 0. */
  rest: Zeitspanne;
  /** Davon nach dem dritten Geburtstag noch nutzbar. */
  restNachDrittem: Zeitspanne;
}

export interface ElternzeitErgebnis {
  geburt: Date;
  mutterschutzEnde: Date;
  /** Tage, um die eine Geburt vor dem Termin den Mutterschutz verlängert. */
  angehaengteTage: number;
  dritterGeburtstag: Date;
  achterGeburtstag: Date;
  mutter: ElternzeitAbschnitt;
  partner: ElternzeitAbschnitt;
  /** Volle Monate, die der Mutter nach dem Mutterschutz höchstens bleiben: 34 nach acht Wochen, 33 nach zwölf. */
  mutterHoechstens: number;
  gesamtMonate: number;
  /**
   * Zwei Partnermonate für die vollen 14 Monate Basiselterngeld. Die Mutter hat ihre zwei Monate schon durch die
   * Mutterschaftsleistungen (§ 4 Abs. 4 Satz 3 BEEG), es kommt deshalb auf den anderen Elternteil an.
   */
  partnermonateOk: boolean;
  /**
   * true, wenn die Elternzeit des anderen Elternteils mehr als einen Monat mit Mutterschutz und Elternzeit der Mutter
   * zusammenfällt: Basiselterngeld gibt es dann nicht für alle Monate gleichzeitig (Geburten ab 01.04.2024).
   */
  basisParallelHinweis: boolean;
}

const addTage = (d: Date, t: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + t);
const minDatum = (a: Date, b: Date) => (a < b ? a : b);

/** Volle Monate und Resttage von `von` (zählt mit) bis `bis` (zählt nicht mit): 13.03.2027 bis 15.01.2029 = 22 Monate, 2 Tage. */
export function zeitspanne(von: Date, bis: Date): Zeitspanne {
  if (bis <= von) return { monate: 0, tage: 0 };
  let monate = (bis.getFullYear() - von.getFullYear()) * 12 + bis.getMonth() - von.getMonth();
  while (addMonateLokal(von, monate) > bis) monate--;
  return { monate, tage: Math.round((bis.getTime() - addMonateLokal(von, monate).getTime()) / 86_400_000) };
}

const kuerzer = (a: Zeitspanne, b: Zeitspanne) => (a.monate < b.monate || (a.monate === b.monate && a.tage < b.tage) ? a : b);

function mutterschutz(input: ElternzeitInput, geburt: Date) {
  const termin = input.termin ? parseIsoLokal(input.termin) : null;
  return schutzfristNachGeburt(geburt, termin && !isNaN(termin.getTime()) ? termin : null, input.zwoelfWochen === true);
}

/**
 * Vorschlag für den Beginn der Mutter: Tag nach dem Ende des Mutterschutzes als 'YYYY-MM-DD'; '' bei leerer oder ungültiger
 * Geburt. W189: vorher mit new Date(iso) und toISOString(), über die Umstellung auf Sommerzeit einen Tag zu früh.
 */
export function vorschlagBeginnMutter(input: Pick<ElternzeitInput, 'geburt' | 'termin' | 'zwoelfWochen'>): string {
  const g = parseIsoLokal(input.geburt);
  if (isNaN(g.getTime())) return '';
  return isoLokal(addTage(mutterschutz(input, g).ende, 1));
}

export function berechneElternzeit(input: ElternzeitInput): ElternzeitErgebnis | null {
  if (!input.geburt) return null;
  const g = parseIsoLokal(input.geburt);
  if (isNaN(g.getTime())) return null;

  const { ende: mutterschutzEnde, angehaengteTage } = mutterschutz(input, g);
  const nachMutterschutz = addTage(mutterschutzEnde, 1);
  // Am 29. Februar Geborene vollenden ihr Lebensjahr sonst am 28. Februar, der Tag danach ist der 1. März.
  const geburtstag = (jahre: number) => new Date(g.getFullYear() + jahre, g.getMonth(), g.getDate());
  const dritter = geburtstag(3);
  const achter = geburtstag(8);

  const p1B = input.p1Beginn ? parseIsoLokal(input.p1Beginn) : nachMutterschutz;
  const p2B = input.p2Beginn ? parseIsoLokal(input.p2Beginn) : g;
  if (isNaN(p1B.getTime()) || isNaN(p2B.getTime())) return null;

  /** `guthaben`: der volle Anspruch; bei der Mutter die Zeit vom Ende des Mutterschutzes bis zum dritten Geburtstag. */
  const abschnitt = (beginn: Date, eingabe: number, istMutter: boolean, guthaben: Zeitspanne): ElternzeitAbschnitt => {
    const monate = Math.max(0, eingabe);
    const ganz = Math.floor(monate);
    const ende = fristEndeMonate(beginn, ganz);
    const danach = addTage(ende, 1);
    const grenzeNachDrittem = addMonateLokal(beginn > dritter ? beginn : dritter, MAX_MONATE_NACH_3_GEBURTSTAG);
    const probleme: ElternzeitProblem[] = [];
    if (monate !== ganz) probleme.push('volleMonate');
    if (ganz > 0) {
      if (beginn < g) probleme.push('vorGeburt');
      else if (istMutter && beginn < nachMutterschutz) probleme.push('imMutterschutz');
      if (ganz > guthaben.monate) probleme.push('zuLang');
      if (danach > grenzeNachDrittem) probleme.push('nachDrittemZuLang');
      if (danach > achter) probleme.push('nachAchtem');
    }
    const leer: Zeitspanne = { monate: 0, tage: 0 };
    const rest = probleme.length ? leer : { monate: guthaben.monate - ganz, tage: guthaben.tage };
    const bisherNachDrittem = ganz > 0 && danach > dritter ? zeitspanne(danach, grenzeNachDrittem) : { monate: MAX_MONATE_NACH_3_GEBURTSTAG, tage: 0 };
    // Ein Abschnitt über den dritten Geburtstag hinweg braucht beide Fristen: 7 Wochen vor dem Beginn und 13 Wochen vor dem Geburtstag.
    const fristFrueh = addTage(beginn, -ANMELDEFRIST_TAGE_VOR_3_GEBURTSTAG - 1);
    const fristSpaet = (ab: Date) => addTage(ab, -ANMELDEFRIST_TAGE_NACH_3_GEBURTSTAG - 1);
    const anmeldung = beginn >= dritter ? fristSpaet(beginn) : danach > dritter ? minDatum(fristFrueh, fristSpaet(dritter)) : fristFrueh;
    return {
      beginn, ende, monate: ganz, anmeldung, probleme, rest,
      schutzAb: addTage(beginn, -(beginn < dritter ? KUENDIGUNGSSCHUTZ_TAGE_VOR_BEGINN : KUENDIGUNGSSCHUTZ_TAGE_VOR_BEGINN_NACH_3_GEBURTSTAG)),
      restNachDrittem: probleme.length ? leer : kuerzer(rest, bisherNachDrittem),
    };
  };
  const guthabenMutter = zeitspanne(nachMutterschutz, dritter);
  const mutter = abschnitt(p1B, input.p1Monate ?? 0, true, guthabenMutter);
  const partner = abschnitt(p2B, input.p2Monate ?? 0, false, { monate: MAX_ELTERNZEIT_MONATE, tage: 0 });

  // § 4 Abs. 6 BEEG: Monate mit Mutterschaftsleistungen zählen als Basiselterngeld-Monate der Mutter. Grob geprüft:
  // Überschneidung in den ersten zwölf Lebensmonaten länger als ein Monat.
  const mutterBis = mutter.monate > 0 && mutter.ende > mutterschutzEnde ? mutter.ende : mutterschutzEnde;
  const parallelBis = minDatum(partner.ende, minDatum(mutterBis, fristEndeMonate(g, 12)));
  const parallelAb = partner.beginn > g ? partner.beginn : g;
  const basisParallelHinweis = g >= new Date(2024, 3, 1) && partner.monate > 0 && parallelBis >= parallelAb
    && fristEndeMonate(parallelAb, 1) < parallelBis;

  return {
    geburt: g, mutterschutzEnde, angehaengteTage, dritterGeburtstag: dritter, achterGeburtstag: achter, mutter, partner,
    mutterHoechstens: guthabenMutter.monate,
    gesamtMonate: mutter.monate + partner.monate,
    partnermonateOk: partner.monate >= PARTNERMONATE_MINDEST,
    basisParallelHinweis,
  };
}
