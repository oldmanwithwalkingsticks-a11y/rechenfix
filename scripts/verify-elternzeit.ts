/**
 * Prüfskript für lib/berechnungen/elternzeit.ts.
 *
 * Sollwerte aus dem Gesetz und von Hand am Kalender gerechnet, nie aus der Lib. Bis 26.12.2026 erwartete dieses Skript nach
 * zwölf Monaten Elternzeit 24 Monate Rest für die Mutter, weil die Lib das ausgab. Richtig sind 22 Monate und 2 Tage: Der
 * Mutterschutz nach der Geburt zählt zu ihren 36 Monaten (§ 15 Abs. 2 Satz 3 BEEG).
 *
 * Quellen: https://www.gesetze-im-internet.de/beeg/ (§§ 4, 15, 16, 18, 28), § 3 Abs. 2 MuSchG, §§ 187, 188 BGB.
 * Nicht modelliert: mehrere Abschnitte je Elternteil, Kürzung des Urlaubs (§ 17), Adoptiv- und Pflegekinder.
 *
 * Ausführen: npx tsx scripts/verify-elternzeit.ts
 */

import {
  berechneElternzeit,
  maxWochenstunden,
  vorschlagBeginnMutter,
  zeitspanne,
  type ElternzeitAbschnitt,
  type ElternzeitInput,
} from '../lib/berechnungen/elternzeit';
import { isoDateLocal } from './welle4-overrides';

const faelle: { name: string; ist: unknown; soll: unknown }[] = [];
const f = (name: string, ist: unknown, soll: unknown) => faelle.push({ name, ist, soll });
const calc = (e: ElternzeitInput) => berechneElternzeit({ p1Monate: 12, p2Monate: 2, ...e })!;
const zeitraum = (a: ElternzeitAbschnitt) => `${isoDateLocal(a.beginn)} bis ${isoDateLocal(a.ende)}`;
const spanne = (z: { monate: number; tage: number }) => `${z.monate} M ${z.tage} T`;
const probleme = (a: ElternzeitAbschnitt) => a.probleme.join(' ') || 'keins';

// === A: Startfall. Geburt 15.01.2025, Mutter 12 Monate, anderer Elternteil 2 ===
// Mutterschutz: 15.01. + 56 Tage = 12.03.2025. Mutter ab 13.03.2025, letzter Tag 12.03.2026 (§ 188 Abs. 2 BGB).
// Anmeldung: 7 Wochen vor dem Beginn, die Erklärung muss am Tag davor da sein: 13.03. − 50 Tage = 22.01.2025.
const a = calc({ geburt: '2025-01-15' });
f('A-01 Mutterschutz bis 12.03.2025', isoDateLocal(a.mutterschutzEnde), '2025-03-12');
f('A-02 Mutter: Zeitraum', zeitraum(a.mutter), '2025-03-13 bis 2026-03-12');
f('A-03 anderer Elternteil: Zeitraum', zeitraum(a.partner), '2025-01-15 bis 2025-03-14');
f('A-04 zusammen 14 Monate', a.gesamtMonate, 14);
f('A-05 dritter Geburtstag', isoDateLocal(a.dritterGeburtstag), '2028-01-15');
f('A-06 achter Geburtstag', isoDateLocal(a.achterGeburtstag), '2033-01-15');
f('A-07 Anmeldung Mutter', isoDateLocal(a.mutter.anmeldung), '2025-01-22');
f('A-08 Anmeldung anderer Elternteil', isoDateLocal(a.partner.anmeldung), '2024-11-26');
// § 18 Abs. 1 Satz 2 Nr. 1: frühestens acht Wochen (56 Tage) vor dem Beginn.
f('A-09 Kündigungsschutz Mutter frühestens ab', isoDateLocal(a.mutter.schutzAb), '2025-01-16');
f('A-10 Kündigungsschutz anderer Elternteil frühestens ab', isoDateLocal(a.partner.schutzAb), '2024-11-20');
f('A-11 kein Problem', `${probleme(a.mutter)}, ${probleme(a.partner)}`, 'keins, keins');

// === B: Rest (§ 15 Abs. 2 BEEG) ===
// Mutter: vom 13.03.2025 bis zum 14.01.2028 sind es 34 Monate (bis 12.01.2028) und 2 Tage (13. und 14.01.). Minus 12 = 22 M 2 T.
f('B-01 Mutter nach 12 Monaten', spanne(a.mutter.rest), '22 M 2 T');
f('B-02 anderer Elternteil nach 2 Monaten', spanne(a.partner.rest), '34 M 0 T');
f('B-03 davon nach dem 3. Geburtstag höchstens 24', spanne(a.partner.restNachDrittem), '24 M 0 T');
f('B-04 Mutter ohne Elternzeit', spanne(calc({ geburt: '2025-01-15', p1Monate: 0 }).mutter.rest), '34 M 2 T');
f('B-05 Mutter 34 Monate: möglich', probleme(calc({ geburt: '2025-01-15', p1Monate: 34 }).mutter), 'keins');
f('B-06 Mutter 34 Monate: Rest', spanne(calc({ geburt: '2025-01-15', p1Monate: 34 }).mutter.rest), '0 M 2 T');
f('B-07 Mutter 35 Monate: zu lang', probleme(calc({ geburt: '2025-01-15', p1Monate: 35 }).mutter), 'zuLang');
f('B-07a höchstens nach acht und nach zwölf Wochen', [a.mutterHoechstens, calc({ geburt: '2025-01-15', zwoelfWochen: true }).mutterHoechstens].join(' und '), '34 und 33');
f('B-08 anderer Elternteil 36 Monate: möglich', probleme(calc({ geburt: '2025-01-15', p2Monate: 36 }).partner), 'keins');
f('B-09 anderer Elternteil 37 Monate: zu lang', probleme(calc({ geburt: '2025-01-15', p2Monate: 37 }).partner), 'zuLang');
f('B-10 zeitspanne: 13.03.2027 bis vor den 15.01.2029', spanne(zeitspanne(new Date(2027, 2, 13), new Date(2029, 0, 15))), '22 M 2 T');
f('B-11 zeitspanne: Ende vor Beginn', spanne(zeitspanne(new Date(2027, 2, 13), new Date(2027, 2, 13))), '0 M 0 T');

// === C: Mutterschutz bei Geburt vor dem Termin und mit zwölf Wochen (§ 3 Abs. 2 MuSchG) ===
// Geburt 10.01.2025, Termin 15.01.2025: 56 + 5 = 61 Tage → 12.03.2025.
// Zwölf Wochen: 15.01. + 84 Tage = 09.04.2025. Rest nach 12 Monaten: 10.04.2026 bis 14.01.2028 = 21 M (bis 09.01.) + 5 T.
const c1 = calc({ geburt: '2025-01-10', termin: '2025-01-15' });
f('C-01 fünf Tage zu früh: Mutterschutz bis', isoDateLocal(c1.mutterschutzEnde), '2025-03-12');
f('C-02 fünf Tage zu früh: angehängt', c1.angehaengteTage, 5);
f('C-03 Termin vor der Geburt: nichts angehängt', calc({ geburt: '2025-01-15', termin: '2025-01-10' }).angehaengteTage, 0);
const c4 = calc({ geburt: '2025-01-15', zwoelfWochen: true });
f('C-04 zwölf Wochen: Mutterschutz bis', isoDateLocal(c4.mutterschutzEnde), '2025-04-09');
f('C-05 zwölf Wochen: Rest nach 12 Monaten', spanne(c4.mutter.rest), '21 M 5 T');
f('C-06 Vorschlag Beginn: Tag nach dem Mutterschutz', vorschlagBeginnMutter({ geburt: '2025-01-10', termin: '2025-01-15', zwoelfWochen: true }), '2025-04-10');

// === D: Zeiten nach dem dritten Geburtstag ===
// Beginn 01.06.2030, Geburt 15.01.2025: 13 Wochen Frist → 01.06. − 92 Tage = 01.03.2030, Schutz 14 Wochen (98 Tage) = 23.02.2030.
const d1 = calc({ geburt: '2025-01-15', p1Beginn: '2030-06-01', p1Monate: 6 });
f('D-01 Zeitraum', zeitraum(d1.mutter), '2030-06-01 bis 2030-11-30');
f('D-02 Anmeldung 13 Wochen', isoDateLocal(d1.mutter.anmeldung), '2030-03-01');
f('D-03 Kündigungsschutz 14 Wochen', isoDateLocal(d1.mutter.schutzAb), '2030-02-23');
f('D-04 24 Monate ab dem 3. Geburtstag: möglich', probleme(calc({ geburt: '2025-01-15', p2Beginn: '2028-01-15', p2Monate: 24 }).partner), 'keins');
f('D-05 danach nichts mehr nach dem 3. Geburtstag', spanne(calc({ geburt: '2025-01-15', p2Beginn: '2028-01-15', p2Monate: 24 }).partner.restNachDrittem), '0 M 0 T');
f('D-06 25 Monate ab dem 3. Geburtstag: zu lang', probleme(calc({ geburt: '2025-01-15', p2Beginn: '2028-01-15', p2Monate: 25 }).partner), 'nachDrittemZuLang');
// Über den 3. Geburtstag hinweg: Beginn 15.07.2027, 12 Monate. Beide Fristen gelten, die frühere zählt:
// 15.07.2027 − 50 Tage = 26.05.2027; 15.01.2028 − 92 Tage = 15.10.2027 → 26.05.2027.
// Sechs Monate (15.01. bis 14.07.2028) liegen nach dem Geburtstag, es bleiben 18.
const d7 = calc({ geburt: '2025-01-15', p2Beginn: '2027-07-15', p2Monate: 12 });
f('D-07 über den 3. Geburtstag: Anmeldung', isoDateLocal(d7.partner.anmeldung), '2027-05-26');
f('D-08 über den 3. Geburtstag: danach bleiben', spanne(d7.partner.restNachDrittem), '18 M 0 T');
// Beginn 20.12.2027, 3 Monate: 20.12. − 50 = 31.10.2027, aber 15.10.2027 ist früher.
f('D-09 kurz vor dem 3. Geburtstag: Anmeldung', isoDateLocal(calc({ geburt: '2025-01-15', p2Beginn: '2027-12-20', p2Monate: 3 }).partner.anmeldung), '2027-10-15');
f('D-10 Ende am Tag vor dem 8. Geburtstag: möglich', probleme(calc({ geburt: '2025-01-15', p2Beginn: '2032-01-15', p2Monate: 12 }).partner), 'keins');
f('D-11 Ende einen Tag später: nicht möglich', probleme(calc({ geburt: '2025-01-15', p2Beginn: '2032-01-16', p2Monate: 12 }).partner), 'nachAchtem');

// === E: Eingaben, die es nicht gibt ===
f('E-01 Beginn vor der Geburt', probleme(calc({ geburt: '2025-01-15', p2Beginn: '2025-01-14' }).partner), 'vorGeburt');
f('E-02 Mutter am letzten Mutterschutztag', probleme(calc({ geburt: '2025-01-15', p1Beginn: '2025-03-12' }).mutter), 'imMutterschutz');
f('E-03 Mutter am Tag danach: möglich', probleme(calc({ geburt: '2025-01-15', p1Beginn: '2025-03-13' }).mutter), 'keins');
f('E-04 halbe Monate', probleme(calc({ geburt: '2025-01-15', p1Monate: 7.5 }).mutter), 'volleMonate');
f('E-05 negative Dauer zählt als keine Elternzeit', calc({ geburt: '2025-01-15', p1Monate: -5 }).mutter.monate, 0);
f('E-06 ohne Elternzeit kein Problem mit dem Beginn', probleme(calc({ geburt: '2025-01-15', p2Beginn: '2025-01-01', p2Monate: 0 }).partner), 'keins');
f('E-07 leere Geburt', berechneElternzeit({ geburt: '' }), null);
f('E-08 ungültige Geburt', berechneElternzeit({ geburt: 'kein-datum' }), null);
f('E-09 ungültiger Beginn', berechneElternzeit({ geburt: '2025-01-15', p1Beginn: 'foo' }), null);

// === F: Elterngeld: Partnermonate (§ 4 Abs. 4) und gleichzeitiger Bezug (§ 4 Abs. 6) ===
// Die Mutter hat ihre zwei Monate schon durch das Mutterschaftsgeld (§ 4 Abs. 4 Satz 3), es zählt der andere Elternteil.
f('F-01 anderer Elternteil 2 Monate', calc({ geburt: '2025-01-15', p2Monate: 2 }).partnermonateOk, true);
f('F-02 anderer Elternteil 1 Monat', calc({ geburt: '2025-01-15', p2Monate: 1 }).partnermonateOk, false);
f('F-03 Mutter ohne Elternzeit, anderer Elternteil 14 Monate', calc({ geburt: '2025-01-15', p1Monate: 0, p2Monate: 14 }).partnermonateOk, true);
f('F-04 zwei Monate ab Geburt neben der Mutter: Hinweis', a.basisParallelHinweis, true);
f('F-05 ein Monat ab Geburt: kein Hinweis', calc({ geburt: '2025-01-15', p2Monate: 1 }).basisParallelHinweis, false);
f('F-06 ab dem 13. Lebensmonat: kein Hinweis', calc({ geburt: '2025-01-15', p2Beginn: '2026-01-15' }).basisParallelHinweis, false);
f('F-07 Geburt vor dem 01.04.2024: kein Hinweis', calc({ geburt: '2024-03-31' }).basisParallelHinweis, false);
f('F-08 Geburt am 01.04.2024: Hinweis', calc({ geburt: '2024-04-01' }).basisParallelHinweis, true);

// === G: Teilzeit und Kalender ===
f('G-01 32 Stunden bei Geburt ab 01.09.2021', maxWochenstunden(new Date(2021, 8, 1)), 32);
f('G-02 30 Stunden bei Geburt davor (§ 28 Abs. 1 BEEG)', maxWochenstunden(new Date(2021, 7, 31)), 30);
f('G-03 Beginn 31.03., ein Monat', zeitraum(calc({ geburt: '2026-01-31', p1Beginn: '2026-03-31', p1Monate: 1 }).mutter), '2026-03-31 bis 2026-04-30');
// Geburt am 29. Februar: Das dritte Lebensjahr endet mit dem 28.02.2027, 36 Monate ab der Geburt passen genau.
const g4 = calc({ geburt: '2024-02-29', p2Monate: 36 });
f('G-04 Geburt 29.02.2024, 36 Monate', `${zeitraum(g4.partner)}, ${probleme(g4.partner)}`, '2024-02-29 bis 2027-02-28, keins');
f('G-05 Geburt 29.02.2024: Tag nach dem dritten Lebensjahr', isoDateLocal(g4.dritterGeburtstag), '2027-03-01');

let rot = 0;
for (const { name, ist, soll } of faelle) {
  const ok = ist === soll;
  if (!ok) rot++;
  console.log(`  ${ok ? '✓' : '✗'} ${name.padEnd(62)} ist ${String(ist)}${ok ? '' : `  soll ${String(soll)}`}`);
}
console.log('');
console.log(`Ergebnis: ${faelle.length - rot}/${faelle.length} grün, ${rot} rot.`);
process.exit(rot === 0 ? 0 : 1);
