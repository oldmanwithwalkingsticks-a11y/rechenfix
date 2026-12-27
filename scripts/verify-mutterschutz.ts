/**
 * Verify-Script für lib/berechnungen/mutterschutz.ts (Welle-4 M2b, 03.05.2026).
 *
 * Sollwerte aus dem Gesetz, nicht aus der Lib:
 *   - § 3 MuSchG, https://www.gesetze-im-internet.de/muschg_2018/__3.html
 *     - Abs. 1: sechs Wochen (42 Tage) vor dem errechneten Termin
 *     - Abs. 2 Satz 1 und 2: acht Wochen danach, zwölf bei Früh- und Mehrlingsgeburten und bei Behinderung
 *     - Abs. 2 Satz 3: Bei JEDER Geburt vor dem Termin verlängert sich die Frist danach um die Tage, die davor ausgefallen
 *       sind. Bis 26.12.2026 stand hier „bei Frühgeburt“, und das Skript prüfte nur diesen Fall: Vier Tage zu früh ergaben
 *       56 statt 60 Tage, und niemand sah es.
 *   - § 24i Abs. 2 SGB V: höchstens 13 € je Kalendertag von der Krankenkasse
 *   - § 19 Abs. 2 MuSchG: insgesamt höchstens 210 € vom Bundesamt für Soziale Sicherung
 *   - § 20 Abs. 1 MuSchG: Zuschuss des Arbeitgebers = Netto je Kalendertag − 13 €, für alle Frauen mit Anspruch nach § 24i
 *     SGB V oder § 19 Abs. 2 MuSchG, also auch bei privater Versicherung und im Minijob
 *
 * Nicht modelliert: Schutzfristen nach einer Fehlgeburt (§ 3 Abs. 5 MuSchG), sie stehen nur im Text der Seite.
 *
 * Datum-Vergleich: `isoDateLocal` aus welle4-overrides (Welle-4-Standard
 * nach M2a kuendigungsfrist-Hotfix, UTC-Shift-Falle vermieden).
 *
 * Ausführen: npx tsx scripts/verify-mutterschutz.ts
 */

import { berechneMutterschutz } from '../lib/berechnungen/mutterschutz';
import { isoDateLocal } from './welle4-overrides';

type TestCase = {
  name: string;
  actual: string | number | null;
  expected: string | number | null;
  tolerance?: number;
};

const cases: TestCase[] = [];

const isNull = (v: unknown): number => v === null ? 1 : 0;

const calc = (params: {
  geburtstermin: string;
  geburtsArt?: 'normal' | 'fruehgeburt' | 'mehrlingsgeburt' | 'behinderung';
  tatsaechlich?: string;
  netto?: number;
  beschaeftigung?: 'gesetzlich' | 'privat' | 'minijob' | 'selbststaendig';
  minijobVersicherung?: 'eigen' | 'familie';
}) => berechneMutterschutz({
  geburtstermin: params.geburtstermin,
  geburtsArt: params.geburtsArt ?? 'normal',
  tatsaechlichesGeburtsdatum: params.tatsaechlich ?? '',
  nettoGehalt: params.netto ?? 2400,
  beschaeftigung: params.beschaeftigung ?? 'gesetzlich',
  minijobVersicherung: params.minijobVersicherung,
});

// === Cluster A: § 3 Abs. 1 MuSchG — Schutzfrist 6 Wochen vor Entbindung ===
//
// Manuell:
//   ET = 2025-09-01: beginn = 2025-09-01 - 42 Tage = 2025-07-21.
//   ET = 2026-02-15: beginn = 2026-02-15 - 42 Tage = 2026-01-04.

const a1 = calc({ geburtstermin: '2025-09-01' });
cases.push(
  { name: 'A-01 ET 01.09.2025: beginn = 21.07.',                actual: isoDateLocal(a1!.beginn), expected: '2025-07-21' },
  { name: 'A-01: tageVorGeburt = 42',                           actual: a1!.tageVorGeburt,        expected: 42 },
);

const a2 = calc({ geburtstermin: '2026-02-15' });
cases.push(
  { name: 'A-02 ET 15.02.2026: beginn = 04.01.',                actual: isoDateLocal(a2!.beginn), expected: '2026-01-04' },
);

// === Cluster B: § 3 Abs. 2 MuSchG — Schutzfrist nach Entbindung ===
//
// Standard 8 Wochen (56 Tage):
//   ET 2025-09-01: ende = 2025-09-01 + 56 Tage = 2025-10-27.
//   gesamtTage = 42 + 56 = 98. gesamtWochen = 14.0.
const b1 = calc({ geburtstermin: '2025-09-01' });
cases.push(
  { name: 'B-01 ET 01.09.: ende = 27.10. (8 Wo nach)',          actual: isoDateLocal(b1!.ende), expected: '2025-10-27' },
  { name: 'B-01: tageNachGeburt = 56',                          actual: b1!.tageNachGeburt,     expected: 56 },
  // W182: Beginn und Ende zählen mit (42 + Entbindungstag + 56 = 99, § 24i Abs. 3 SGB V); vorher 98.
  { name: 'B-01: gesamtTage = 99 (42 + 1 + 56)',                actual: b1!.gesamtTage,         expected: 99 },
  { name: 'B-01: gesamtWochen = 14,1',                          actual: b1!.gesamtWochen,       expected: 14.1, tolerance: 0.05 },
);

// Frühgeburt → 12 Wochen nach (84 Tage):
//   ET 2025-09-01, Geburt 2025-09-01: nicht-genommene Vortage = 0,
//   ende = 2025-09-01 + 84 Tage = 2025-11-24.
const b2 = calc({ geburtstermin: '2025-09-01', tatsaechlich: '2025-09-01', geburtsArt: 'fruehgeburt' });
cases.push(
  { name: 'B-02 Frühgeburt am ET: tageNachGeburt = 84',         actual: b2!.tageNachGeburt, expected: 84 },
  { name: 'B-02 Frühgeburt am ET: ende = 24.11.',               actual: isoDateLocal(b2!.ende), expected: '2025-11-24' },
);

// Mehrlinge: gleiche 12-Wo-Logik wie Frühgeburt:
const b3 = calc({ geburtstermin: '2025-09-01', geburtsArt: 'mehrlingsgeburt' });
cases.push(
  { name: 'B-03 Mehrlinge ohne tatsächliche Geburt: gesamtTage = 42+1+84',  actual: b3!.gesamtTage, expected: 127 },
);

// === Cluster C: § 3 Abs. 2 Satz 3 MuSchG — ausgefallene Tage vor der Geburt werden hinten angehängt ===
//
// ET 2025-09-01, tatsächliche Geburt 2025-08-15 (17 Tage zu früh), Frühgeburt:
//   beginn = 2025-09-01 - 42 = 2025-07-21 (geplant)
//   nicht-genommene Vortage = 2025-09-01 - 2025-08-15 = 17
//   angehaengteTage = 17
//   ende = 2025-08-15 + (84 + 17) = 2025-08-15 + 101 Tage = 2025-11-24

const c1 = calc({ geburtstermin: '2025-09-01', tatsaechlich: '2025-08-15', geburtsArt: 'fruehgeburt' });
cases.push(
  { name: 'C-01 Frühgeburt 17 d früher: angehaengteTage = 17',  actual: c1!.angehaengteTage,    expected: 17 },
  { name: 'C-01 ende = 2025-11-24',                             actual: isoDateLocal(c1!.ende), expected: '2025-11-24' },
);

// Keine Frühgeburt, aber vier Tage vor dem Termin: ET 2025-09-01, Geburt 2025-08-28.
//   Frist danach = 56 + 4 = 60 Tage → 2025-10-27, derselbe Tag wie bei einer Geburt am Termin.
//   Gesamt: 21.07. bis 27.10.2025 = 38 + 1 + 60 = 99 Tage, die Frist geht nicht verloren.
const c2 = calc({ geburtstermin: '2025-09-01', tatsaechlich: '2025-08-28' });
cases.push(
  { name: 'C-02 Regelfall 4 d früher: angehaengteTage = 4',     actual: c2!.angehaengteTage,    expected: 4 },
  { name: 'C-02 tageNachGeburt = 60',                           actual: c2!.tageNachGeburt,     expected: 60 },
  { name: 'C-02 ende = 2025-10-27',                             actual: isoDateLocal(c2!.ende), expected: '2025-10-27' },
  { name: 'C-02 gesamtTage = 99',                               actual: c2!.gesamtTage,         expected: 99 },
);

// Geburt zehn Wochen vor dem Termin, also vor Beginn der Schutzfrist: ET 2025-09-01, Geburt 2025-06-23 (70 Tage früher).
//   Ausgefallen sind die vollen 42 Tage, mehr hatte die Frist vor der Geburt nicht.
//   Frist danach = 84 + 42 = 126 Tage → 2025-10-27. Beginn = Tag der Geburt, gesamt 127 Tage.
const c3 = calc({ geburtstermin: '2025-09-01', tatsaechlich: '2025-06-23', geburtsArt: 'fruehgeburt' });
cases.push(
  { name: 'C-03 Frühgeburt 70 d früher: höchstens 42 Tage',     actual: c3!.angehaengteTage,    expected: 42 },
  { name: 'C-03 ende = 2025-10-27',                             actual: isoDateLocal(c3!.ende), expected: '2025-10-27' },
  { name: 'C-03 beginn = Tag der Geburt',                       actual: isoDateLocal(c3!.beginn), expected: '2025-06-23' },
  { name: 'C-03 tageVorGeburt = 0',                             actual: c3!.tageVorGeburt,      expected: 0 },
  { name: 'C-03 gesamtTage = 127',                              actual: c3!.gesamtTage,         expected: 127 },
);

// === Cluster D: Späte Geburt (nach ET) ===
//
// ET 2025-09-01, tatsächliche Geburt 2025-09-08 (7 Tage später), normal:
//   beginn = 2025-07-21 (geplant)
//   ende = 2025-09-08 + 56 = 2025-11-03
//   tageNachGeburt = 56 (normal nach Geburt)
//   spaeterTage = 7 (die Frist vor der Geburt war so viel länger), hinten angehängt wird nichts
//   tageVorGeburt = 49 (von 21.07. bis 08.09.)

const d1 = calc({ geburtstermin: '2025-09-01', tatsaechlich: '2025-09-08' });
cases.push(
  { name: 'D-01 Späte Geburt +7d: ende = 03.11.',               actual: isoDateLocal(d1!.ende), expected: '2025-11-03' },
  { name: 'D-01: spaeterTage = 7',                              actual: d1!.spaeterTage,        expected: 7 },
  { name: 'D-01: angehaengteTage = 0',                          actual: d1!.angehaengteTage,    expected: 0 },
  { name: 'D-01: tageVorGeburt = 49',                           actual: d1!.tageVorGeburt,      expected: 49 },
  { name: 'D-01: tageNachGeburt = 56',                          actual: d1!.tageNachGeburt,     expected: 56 },
);

// === Cluster E: Mutterschaftsgeld § 24i SGB V ===
//
// Gesetzlich versichert, Netto 2.400 €/Mon → 80 €/Tag.
//   kasseSatzTag = min(13, 80) = 13.
//   agZuschussTag = round((80 - 13) × 100) / 100 = 67.
//   kasseMonat = 13 × 30 = 390.
//   agZuschussMonat = 67 × 30 = 2010.

const e1 = calc({ geburtstermin: '2025-09-01', netto: 2400, beschaeftigung: 'gesetzlich' });
cases.push(
  { name: 'E-01 Gesetzlich Netto 2400: kasseSatzTag = 13',      actual: e1!.kasseSatzTag,      expected: 13 },
  { name: 'E-01: agZuschussTag = 67',                           actual: e1!.agZuschussTag,     expected: 67 },
  { name: 'E-01: kasseMonat = 390',                             actual: e1!.kasseMonat,        expected: 390 },
  { name: 'E-01: agZuschussMonat = 2010',                       actual: e1!.agZuschussMonat,   expected: 2010 },
);

// Niedriges Netto: Netto 360 €/Mon → 12 €/Tag → kasseSatzTag = 12, AG-Zuschuss = 0.
const e2 = calc({ geburtstermin: '2025-09-01', netto: 360, beschaeftigung: 'gesetzlich' });
cases.push(
  { name: 'E-02 Gesetzlich Netto 360: kasseSatzTag = 12 (Cap nicht erreicht)', actual: e2!.kasseSatzTag, expected: 12 },
  { name: 'E-02: agZuschussTag = 0 (max(0, ...))',              actual: e2!.agZuschussTag,     expected: 0 },
);

// Privat versichert, Netto 2.400 €: Zuschuss 80 − 13 = 67 €/Tag = 2.010 €/Monat, dazu einmalig 210 €.
//   Es fehlen 13 € × 30 = 390 € im Monat. Gesamt über 99 Tage: 67 × 99 + 210 = 6.843 €.
//   Bis 26.12.2026 zeigte der Rechner 2.400 € im Monat.
const e3 = calc({ geburtstermin: '2025-09-01', netto: 2400, beschaeftigung: 'privat' });
cases.push(
  { name: 'E-03 Privat: Krankenkasse = 0',                      actual: e3!.kasseMonat,        expected: 0 },
  { name: 'E-03 Privat: agZuschussMonat = 2010',                actual: e3!.agZuschussMonat,   expected: 2010 },
  { name: 'E-03 Privat: einkommenMonat = 2010',                 actual: e3!.einkommenMonat,    expected: 2010 },
  { name: 'E-03 Privat: fehltMonat = 390',                      actual: e3!.fehltMonat,        expected: 390 },
  { name: 'E-03 Privat: einmalzahlung = 210',                   actual: e3!.einmalzahlung,     expected: 210 },
  { name: 'E-03 Privat: gesamtEinkommen = 6843',                actual: e3!.gesamtEinkommen,   expected: 6843 },
);

// Minijob, selbst gesetzlich versichert, Netto 500 €: 13 €/Tag Kasse, Zuschuss 500/30 − 13 = 3,67 €/Tag = 110 €/Monat.
const e4 = calc({ geburtstermin: '2025-09-01', netto: 500, beschaeftigung: 'minijob', minijobVersicherung: 'eigen' });
cases.push(
  { name: 'E-04 Minijob/eigen: kasseSatzTag = 13',              actual: e4!.kasseSatzTag,      expected: 13 },
  { name: 'E-04: agZuschussMonat = 110',                        actual: e4!.agZuschussMonat,   expected: 110 },
  { name: 'E-04: einkommenMonat = 500',                         actual: e4!.einkommenMonat,    expected: 500 },
  { name: 'E-04: einmalzahlung = 0',                            actual: e4!.einmalzahlung,     expected: 0 },
);

// Minijob, familienversichert, Netto 500 €: Zuschuss 110 €/Monat, einmalig 210 €, es fehlen 390 €/Monat.
const e5 = calc({ geburtstermin: '2025-09-01', netto: 500, beschaeftigung: 'minijob', minijobVersicherung: 'familie' });
cases.push(
  { name: 'E-05 Minijob/familie: einmalzahlung = 210',          actual: e5!.einmalzahlung,     expected: 210 },
  { name: 'E-05: kasseSatzTag = 0',                             actual: e5!.kasseSatzTag,      expected: 0 },
  { name: 'E-05: agZuschussMonat = 110',                        actual: e5!.agZuschussMonat,   expected: 110 },
  { name: 'E-05: fehltMonat = 390',                             actual: e5!.fehltMonat,        expected: 390 },
);

// Grenze 390 € Netto (13 € × 30): bis dahin kein Zuschuss, einen Euro darüber 1 € im Monat.
const e7 = calc({ geburtstermin: '2025-09-01', netto: 390, beschaeftigung: 'minijob', minijobVersicherung: 'eigen' });
const e8 = calc({ geburtstermin: '2025-09-01', netto: 391, beschaeftigung: 'minijob', minijobVersicherung: 'eigen' });
cases.push(
  { name: 'E-07 Netto 390: kein Zuschuss',                      actual: e7!.agZuschussMonat,   expected: 0 },
  { name: 'E-08 Netto 391: Zuschuss 1 €/Monat',                 actual: e8!.agZuschussMonat,   expected: 1 },
);

// Sehr kleiner Verdienst: Netto 45 €/Monat = 1,50 €/Tag × 99 Tage = 148,50 €, das Bundesamt zahlt weniger als 210 €.
const e9 = calc({ geburtstermin: '2025-09-01', netto: 45, beschaeftigung: 'minijob', minijobVersicherung: 'familie' });
cases.push(
  { name: 'E-09 Netto 45, familienversichert: 148,50 €',        actual: e9!.einmalzahlung,     expected: 148.5 },
);

// Selbstständig: alle Geld-Felder 0.
const e6 = calc({ geburtstermin: '2025-09-01', netto: 4000, beschaeftigung: 'selbststaendig' });
cases.push(
  { name: 'E-06 Selbstständig: kasseSatzTag = 0',               actual: e6!.kasseSatzTag, expected: 0 },
  { name: 'E-06: agZuschussTag = 0',                            actual: e6!.agZuschussTag, expected: 0 },
  { name: 'E-06: einmalzahlung = 0',                            actual: e6!.einmalzahlung, expected: 0 },
  { name: 'E-06: fehltMonat = 0',                               actual: e6!.fehltMonat, expected: 0 },
);

// === Cluster F: antragTermin (ET − 49 Tage) ===
//
// ET 2025-09-01: antragTermin = 2025-09-01 - 49 = 2025-07-14.
const f1 = calc({ geburtstermin: '2025-09-01' });
cases.push(
  { name: 'F-01 antragTermin = ET - 49 Tage = 14.07.',          actual: isoDateLocal(f1!.antragTermin), expected: '2025-07-14' },
);

// === Cluster G: Edge — Null-Returns ===

cases.push(
  { name: 'G-01 leerer geburtstermin → null',                   actual: isNull(calc({ geburtstermin: '' })), expected: 1 },
  { name: 'G-02 ungültiger geburtstermin → null',               actual: isNull(calc({ geburtstermin: 'kein-datum' })), expected: 1 },
  { name: 'G-03 ungültiger tatsaechlich → null',                actual: isNull(calc({ geburtstermin: '2025-09-01', tatsaechlich: 'foo' })), expected: 1 },
);

// === Ausgabe ===
let passed = 0;
let failed = 0;
for (const c of cases) {
  let ok: boolean;
  if (c.actual === null && c.expected === null) {
    ok = true;
  } else if (c.actual === null || c.expected === null) {
    ok = false;
  } else if (typeof c.actual === 'number' && typeof c.expected === 'number') {
    const tol = c.tolerance ?? 0.005;
    ok = Math.abs(c.actual - c.expected) <= tol;
  } else {
    ok = c.actual === c.expected;
  }
  const status = ok ? '✓' : '✗';
  const actualStr = c.actual === null ? 'null' : String(c.actual);
  const expectedStr = c.expected === null ? 'null' : String(c.expected);
  console.log(
    `  ${status} ${c.name.padEnd(58)} ist ${actualStr.padStart(14)}  soll ${expectedStr.padStart(14)}`,
  );
  if (ok) passed++;
  else failed++;
}

console.log('');
console.log(`Ergebnis: ${passed}/${cases.length} grün, ${failed} rot.`);
process.exit(failed === 0 ? 0 : 1);
