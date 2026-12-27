/**
 * Mutterschutz: Schutzfristen nach § 3 MuSchG und Einkommen in dieser Zeit.
 *
 * Schutzfrist vor der Geburt: sechs Wochen vor dem errechneten Termin (§ 3 Abs. 1). Danach acht Wochen, zwölf bei Früh- und
 * Mehrlingsgeburten und, auf Antrag, bei einer Behinderung des Kindes (§ 3 Abs. 2 Satz 2 und 4).
 * Kommt das Kind VOR dem errechneten Termin, verlängert sich die Frist nach der Geburt um die Tage, die davor ausgefallen sind
 * (§ 3 Abs. 2 Satz 3). Das gilt für jede Geburt vor dem Termin, nicht nur für Frühgeburten, und höchstens für die 42 Tage
 * vor dem Termin. Bis 26.12.2026 hängte der Rechner die Tage nur bei „Frühgeburt“ an, dort dafür ohne Grenze.
 *
 * Geld: Die Krankenkasse zahlt bis zu 13 € je Kalendertag (§ 24i Abs. 2 SGB V), wer nicht selbst gesetzlich versichert ist,
 * bekommt vom Bundesamt für Soziale Sicherung insgesamt höchstens 210 € (§ 19 Abs. 2 MuSchG). Der Arbeitgeber zahlt in beiden
 * Fällen den Unterschied zwischen 13 € und dem Netto je Kalendertag (§ 20 Abs. 1 Satz 2 MuSchG), auch im Minijob.
 * Bis 26.12.2026 rechnete der Rechner bei privat Versicherten mit dem vollen Netto und im Minijob ohne Zuschuss.
 *
 * Stand: 27.12.2026. Quellen: https://www.gesetze-im-internet.de/muschg_2018/__3.html (§§ 19, 20 ebenda),
 * https://www.gesetze-im-internet.de/sgb_5/__24i.html, https://magazin.minijob-zentrale.de/mutterschaftsgeld-im-minijob/
 */
import { parseIsoLokal } from '../datum-lokal';

export type GeburtsArt = 'normal' | 'fruehgeburt' | 'mehrlingsgeburt' | 'behinderung';
export type Beschaeftigung = 'gesetzlich' | 'privat' | 'minijob' | 'selbststaendig';
export type MinijobVersicherung = 'eigen' | 'familie';

export interface MutterschutzEingabe {
  geburtstermin: string; // ISO date
  geburtsArt: GeburtsArt;
  tatsaechlichesGeburtsdatum: string; // ISO date, leer = noch nicht geboren
  nettoGehalt: number;
  beschaeftigung: Beschaeftigung;
  /** Nur relevant bei beschaeftigung === 'minijob'. 'eigen' → bis 13 €/Tag von der Krankenkasse;
   *  'familie' → einmalig bis 210 € vom Bundesamt. Default: 'familie' (häufigerer Fall bei Minijobberinnen). */
  minijobVersicherung?: MinijobVersicherung;
}

export interface MutterschutzErgebnis {
  beginn: Date;
  ende: Date;
  geburtstermin: Date;
  tatsaechlicheGeburt: Date | null;
  gesamtTage: number;
  gesamtWochen: number;
  tageVorGeburt: number;
  tageNachGeburt: number;
  /** Kind kam vor dem Termin: so viele Tage hängen hinten dran (höchstens 42). */
  angehaengteTage: number;
  /** Kind kam nach dem Termin: so viele Tage länger war die Frist vor der Geburt. */
  spaeterTage: number;
  // Mutterschaftsgeld
  kasseSatzTag: number;
  kasseMonat: number;
  agZuschussTag: number;
  agZuschussMonat: number;
  einkommenMonat: number;
  gesamtEinkommen: number;
  /** Bundesamt für Soziale Sicherung: insgesamt höchstens 210 €, sonst 0. */
  einmalzahlung: number;
  /** So viel fehlt im Monat gegenüber dem bisherigen Netto (ohne die Einmalzahlung). */
  fehltMonat: number;
  geldHinweis: string;
  // Termine
  meldeTermin: string;
  antragTermin: Date;
  elterngeldFrist: string;
}

function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

const cent = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

export const SCHUTZFRIST_VOR_TAGE = 42; // 6 Wochen, § 3 Abs. 1 MuSchG
export const SCHUTZFRIST_NACH_TAGE = 56; // 8 Wochen, § 3 Abs. 2 Satz 1 MuSchG
export const SCHUTZFRIST_NACH_VERLAENGERT_TAGE = 84; // 12 Wochen, § 3 Abs. 2 Satz 2 MuSchG
export const MUTTERSCHAFTSGELD_TAG = 13; // € je Kalendertag, § 24i Abs. 2 SGB V, § 20 Abs. 1 MuSchG
export const MUTTERSCHAFTSGELD_BUNDESAMT = 210; // € insgesamt, § 19 Abs. 2 MuSchG

/**
 * Letzter Tag der Schutzfrist nach der Geburt und die Tage, die eine Geburt vor dem Termin hinten anhängt.
 * Der Entbindungstag zählt nicht mit (§ 187 Abs. 1 BGB): Geburt am 15.01. → acht Wochen bis 12.03.
 * Auch der Elternzeit-Rechner nimmt diese Funktion.
 */
export function schutzfristNachGeburt(geburt: Date, termin: Date | null, verlaengert: boolean): { ende: Date; angehaengteTage: number } {
  const zuFrueh = termin ? diffDays(termin, geburt) : 0;
  const angehaengteTage = Math.min(SCHUTZFRIST_VOR_TAGE, Math.max(0, zuFrueh));
  return { ende: addDays(geburt, (verlaengert ? SCHUTZFRIST_NACH_VERLAENGERT_TAGE : SCHUTZFRIST_NACH_TAGE) + angehaengteTage), angehaengteTage };
}

export function berechneMutterschutz(eingabe: MutterschutzEingabe): MutterschutzErgebnis | null {
  if (!eingabe.geburtstermin) return null;
  // W191: vorher new Date(iso) = UTC-Mitternacht; westlich von UTC lagen alle Daten einen Tag zu früh.
  const et = parseIsoLokal(eingabe.geburtstermin);
  if (isNaN(et.getTime())) return null;

  const tatsaechlich = eingabe.tatsaechlichesGeburtsdatum ? parseIsoLokal(eingabe.tatsaechlichesGeburtsdatum) : null;
  if (tatsaechlich && isNaN(tatsaechlich.getTime())) return null;

  const geburt = tatsaechlich ?? et;
  const { ende, angehaengteTage } = schutzfristNachGeburt(geburt, et, eingabe.geburtsArt !== 'normal');
  // Kommt das Kind schon vor den sechs Wochen, gibt es vorher keine Schutzfrist: Sie beginnt mit dem Tag der Geburt.
  const geplanterBeginn = addDays(et, -SCHUTZFRIST_VOR_TAGE);
  const beginn = geburt < geplanterBeginn ? geburt : geplanterBeginn;
  const tageVorGeburt = diffDays(geburt, beginn);
  const tageNachGeburt = diffDays(ende, geburt);
  const spaeterTage = Math.max(0, diffDays(geburt, et));

  // Beginn und Ende zählen beide mit: 6 Wochen vor dem Termin + Entbindungstag + 8 Wochen danach
  // = 42 + 1 + 56 = 99 Tage (§ 3 MuSchG, § 24i Abs. 3 SGB V). W182: vorher diffDays ohne den Endtag (98).
  const gesamtTage = diffDays(ende, beginn) + 1;
  const gesamtWochen = Math.round(gesamtTage / 7 * 10) / 10;

  // Mutterschaftsgeld und Zuschuss. Ein Monat zählt 30 Kalendertage: 13 € × 30 = 390 €.
  const nettoTag = eingabe.nettoGehalt / 30;
  const selbst = eingabe.beschaeftigung === 'selbststaendig';
  const vomBundesamt = eingabe.beschaeftigung === 'privat'
    || (eingabe.beschaeftigung === 'minijob' && (eingabe.minijobVersicherung ?? 'familie') === 'familie');
  const grundTag = Math.min(MUTTERSCHAFTSGELD_TAG, nettoTag);
  const kasseSatzTag = selbst || vomBundesamt ? 0 : grundTag;
  const agZuschussTag = selbst ? 0 : Math.max(0, nettoTag - MUTTERSCHAFTSGELD_TAG);
  const einmalzahlung = vomBundesamt ? Math.min(MUTTERSCHAFTSGELD_BUNDESAMT, cent(grundTag * gesamtTage)) : 0;
  const einkommenMonat = cent((kasseSatzTag + agZuschussTag) * 30);
  const fehltMonat = selbst ? 0 : cent(eingabe.nettoGehalt - einkommenMonat);
  const geldHinweis = selbst
    ? 'Für Selbstständige gilt das Mutterschutzgesetz nicht. Wer freiwillig gesetzlich versichert ist und Anspruch auf Krankengeld hat, bekommt Mutterschaftsgeld in Höhe des Krankengeldes (§ 24i Abs. 2 SGB V).'
    : vomBundesamt
      ? 'Der Arbeitgeber zahlt Ihr Netto abzüglich 13 € je Kalendertag (§ 20 MuSchG), das Bundesamt für Soziale Sicherung auf Antrag insgesamt höchstens 210 € (§ 19 Abs. 2 MuSchG). Das volle Netto erreichen Sie damit nicht.'
      : agZuschussTag > 0
        ? 'Krankenkasse und Arbeitgeber zahlen zusammen Ihr bisheriges Netto weiter.'
        : 'Bis 390 € Netto im Monat zahlt die Krankenkasse Ihr bisheriges Netto allein, einen Zuschuss des Arbeitgebers gibt es dann nicht.';

  const kasseMonat = cent(kasseSatzTag * 30);
  const agZuschussMonat = cent(agZuschussTag * 30);
  const gesamtEinkommen = cent((kasseSatzTag + agZuschussTag) * gesamtTage + einmalzahlung);

  // Termine
  const antragTermin = addDays(et, -49); // 7 Wochen vor ET

  return {
    beginn,
    ende,
    geburtstermin: et,
    tatsaechlicheGeburt: tatsaechlich,
    gesamtTage,
    gesamtWochen,
    tageVorGeburt,
    tageNachGeburt,
    angehaengteTage,
    spaeterTage,
    kasseSatzTag: cent(kasseSatzTag),
    kasseMonat,
    agZuschussTag: cent(agZuschussTag),
    agZuschussMonat,
    einkommenMonat,
    gesamtEinkommen,
    einmalzahlung,
    fehltMonat,
    geldHinweis,
    meldeTermin: 'Empfohlen: Sobald Sie die Schwangerschaft bestätigt haben',
    antragTermin,
    elterngeldFrist: 'Spätestens 3 Monate nach Geburt (rückwirkend)',
  };
}
