/**
 * Verify-Script für lib/berechnungen/elterngeld.ts.
 *
 * Alle Sollwerte kommen aus dem Gesetz (gesetze-im-internet.de/beeg, gelesen am 27.12.2026) oder aus den Beispielen des
 * Familienportals (familienportal.de, „Wie viel Elterngeld kann ich bekommen?“), von Hand gerechnet, nie aus der Lib.
 *
 * Anlass (Karolas Prüfung vom 27.12.2026): Der Rechner halbierte beim ElterngeldPlus den Betrag. § 4a Abs. 2 BEEG halbiert
 * nur die Obergrenze: „höchstens die Hälfte des Basiselterngeldes, das der berechtigten Person zustünde, wenn sie …
 * keine Einnahmen … hätte“. Bei 2.000 € vorher und 1.200 € danach standen 260 statt 520 € da. Dieses Skript hatte bis dahin
 * keinen einzigen Fall mit ElterngeldPlus, Mehrlingen oder Zuschlägen.
 *
 * Karolas Nachprüfung vom selben Tag: Ein Tag mit Mutterschaftsgeld genügt, damit ein Lebensmonat zählt (§ 4 Abs. 4 Satz 3
 * BEEG), für die Tage danach gibt es anteilig Elterngeld (§ 3 Abs. 1 Satz 2). Der Rechner nahm immer zwei volle Monate an.
 *
 * Welle 187 davor: Die Ersatzrate sank erst ab 1.240 statt ab 1.200 € (§ 2 Abs. 2 Satz 2 BEEG).
 *
 * Ausführen: npx tsx scripts/verify-elterngeld.ts
 */

import { berechneElterngeld, berechneErsatzrate, berechneVergleich, fruehgeburtMonate, type ElterngeldEingabe } from '../lib/berechnungen/elterngeld';
import { isoLokal } from '../lib/datum-lokal';

type Fall = { name: string; ist: unknown; soll: unknown };
const faelle: Fall[] = [];
const pruefe = (name: string, ist: unknown, soll: unknown) => faelle.push({ name, ist, soll });

const eingabe = (nettoVorGeburt: number, nettoDanach: number, rest: Partial<ElterngeldEingabe> = {}): ElterngeldEingabe =>
  ({ nettoVorGeburt, nettoDanach, variante: 'basis', kinder: 1, geschwisterbonus: false, mutterschaftsgeld: false, ...rest });
const basis = (vor: number, danach = 0, rest: Partial<ElterngeldEingabe> = {}) => berechneElterngeld(eingabe(vor, danach, rest))!;
const plus = (vor: number, danach = 0, rest: Partial<ElterngeldEingabe> = {}) => berechneElterngeld(eingabe(vor, danach, { variante: 'plus', ...rest }))!;

// --- Ersatzrate, § 2 Abs. 1 und 2 BEEG ---
for (const [netto, satz] of [[0, 1], [300, 1], [340, 1], [342, 0.999], [900, 0.72], [996, 0.672], [998, 0.671], [999.99, 0.67], [1000, 0.67], [1200, 0.67], [1201.99, 0.67],
  [1202, 0.669], [1210, 0.665], [1220, 0.66], [1240, 0.65], [1260, 0.65], [2500, 0.65]] as const) {
  pruefe(`Ersatzrate bei ${netto} €`, berechneErsatzrate(netto), satz);
}

// --- Basiselterngeld, § 2 BEEG ---
for (const [name, ist, soll] of [
  ['1.230 € × 65,5 %', basis(1230).monatlich, 805.65],
  ['1.240 € × 65 %', basis(1240).monatlich, 806],
  ['2.500 € × 65 %', basis(2500).monatlich, 1625],
  ['1.000 € × 67 %', basis(1000).monatlich, 670],
  ['900 € × 72 %', basis(900).monatlich, 648],
  ['2.760 € × 65 %', basis(2760).monatlich, 1794],
  ['Höchstbetrag ab 2.770 €', basis(2770).monatlich, 1800],
  ['Höchstbetrag bei 4.000 €', basis(4000).monatlich, 1800],
  ['Mindestbetrag ohne Einkommen', basis(0).monatlich, 300],
  // § 2 Abs. 3: Unterschied, vom Netto vorher höchstens 2.770 €; der Satz richtet sich nach dem Netto vorher.
  ['Teilzeit 4.000 / 1.500: (2.770 − 1.500) × 65 %', basis(4000, 1500).monatlich, 825.5],
  ['Teilzeit 1.250 / 500: 750 × 65 %', basis(1250, 500).monatlich, 487.5],
  ['Teilzeit 900 / 400: 500 × 72 %', basis(900, 400).monatlich, 360],
  ['danach genauso viel: Mindestbetrag', basis(2000, 2000).monatlich, 300],
  ['danach mehr: Mindestbetrag', basis(2000, 2600).monatlich, 300],
] as const) pruefe(`Basis: ${name}`, ist, soll);

// --- Beispiele des Familienportals: 2.000 € vorher, 1.200 oder 500 € danach ---
pruefe('Familienportal 2.000 / 1.200: Unterschied', basis(2000, 1200).relevantesEinkommen, 800);
pruefe('Familienportal 2.000 / 1.200: Basis im Monat und über 12 Monate', [basis(2000, 1200).monatlich, basis(2000, 1200).gesamtEinElternteil], [520, 6240]);
pruefe('Familienportal 2.000 / 1.200: Plus im Monat und über 24 Monate', [plus(2000, 1200).monatlich, plus(2000, 1200).gesamtEinElternteil], [520, 12480]);
pruefe('Familienportal 2.000 / 1.200: Obergrenze 650 €, greift nicht', [plus(2000, 1200).obergrenze, plus(2000, 1200).begrenztDurch], [650, null]);
pruefe('Familienportal 2.000 / 500: Basis im Monat und über 12 Monate', [basis(2000, 500).monatlich, basis(2000, 500).gesamtEinElternteil], [975, 11700]);
pruefe('Familienportal 2.000 / 500: Plus im Monat und über 24 Monate', [plus(2000, 500).monatlich, plus(2000, 500).gesamtEinElternteil], [650, 15600]);
pruefe('Familienportal 2.000 / 500: Obergrenze greift', plus(2000, 500).begrenztDurch, 'obergrenze');

// --- ElterngeldPlus, § 4a Abs. 2 BEEG ---
for (const [name, ist, soll] of [
  ['2.500 € ohne Teilzeit: 1.625 ÷ 2', plus(2500).monatlich, 812.5],
  ['4.000 € ohne Teilzeit: höchstens 900 €', plus(4000).monatlich, 900],
  ['ohne Einkommen vorher: mindestens 150 €', plus(0).monatlich, 150],
  ['2.500 / 1.200: 845 €, begrenzt auf 812,50 €', plus(2500, 1200).monatlich, 812.5],
  ['2.500 / 1.250: genau die Obergrenze', plus(2500, 1250).monatlich, 812.5],
  ['2.500 / 1.300: 1.200 × 65 %', plus(2500, 1300).monatlich, 780],
  ['3.500 / 1.500: 1.270 × 65 %, Obergrenze 900 €', plus(3500, 1500).monatlich, 825.5],
  ['1.000 / 700: 300 × 67 %, über dem Mindestbetrag', plus(1000, 700).monatlich, 201],
  ['1.000 / 900: 67 €, Mindestbetrag', plus(1000, 900).monatlich, 150],
  ['danach genauso viel: Mindestbetrag', plus(2000, 2000).monatlich, 150],
] as const) pruefe(`Plus: ${name}`, ist, soll);
pruefe('Vergleich 2.000 / 1.200: Plus bringt 6.240 € mehr', berechneVergleich(eingabe(2000, 1200))!.mehrMitPlus, 6240);
pruefe('Vergleich 2.500 € ohne Teilzeit: gleich viel', berechneVergleich(eingabe(2500, 0))!.mehrMitPlus, 0);

// --- Zuschläge, § 2a und § 4a Abs. 2 Satz 3 BEEG ---
for (const [kinder, imBasis, imPlus] of [[1, 0, 0], [2, 300, 150], [3, 600, 300], [4, 900, 450]] as const) {
  pruefe(`Mehrlingszuschlag bei ${kinder} Kindern`, [basis(2500, 0, { kinder }).mehrlingszuschlag, plus(2500, 0, { kinder }).mehrlingszuschlag], [imBasis, imPlus]);
}
pruefe('Drillinge bei 2.500 €: 1.625 + 600', basis(2500, 0, { kinder: 3 }).monatlich, 2225);
pruefe('Geschwisterbonus 10 % von 1.625 €', basis(2500, 0, { geschwisterbonus: true }).monatlich, 1787.5);
pruefe('Geschwisterbonus mindestens 75 €', basis(0, 0, { geschwisterbonus: true }).monatlich, 375);
pruefe('Geschwisterbonus im Plus mindestens 37,50 €', plus(0, 0, { geschwisterbonus: true }).monatlich, 187.5);
pruefe('Geschwisterbonus zusätzlich zum Höchstbetrag', basis(5000, 0, { geschwisterbonus: true }).monatlich, 1980);
pruefe('Bonus und Mehrlinge zusammen: 520 + 52 + 150', plus(2000, 1200, { geschwisterbonus: true, kinder: 2 }).monatlich, 722);

// --- Monate, § 4 Abs. 3 und 4 BEEG; Mutterschutz acht Wochen = zwei, zwölf Wochen (Mehrlinge) = drei Lebensmonate ---
const monate = (e: ReturnType<typeof basis>) => [e.monateElternteil, e.monatePaar, e.mutterschaftsMonate];
pruefe('Monate Basis', monate(basis(2500)), [12, 14, 0]);
pruefe('Monate Plus', monate(plus(2500)), [24, 28, 0]);
pruefe('Monate Basis mit Mutterschaftsgeld', monate(basis(2500, 0, { mutterschaftsgeld: true })), [10, 12, 2]);
pruefe('Monate Plus mit Mutterschaftsgeld', monate(plus(2500, 0, { mutterschaftsgeld: true })), [20, 24, 2]);
pruefe('Monate Basis mit Mutterschaftsgeld, Zwillinge', monate(basis(2500, 0, { mutterschaftsgeld: true, kinder: 2 })), [9, 11, 3]);
pruefe('Summe der Mutter: 10 × 1.625 €', basis(2500, 0, { mutterschaftsgeld: true }).gesamtEinElternteil, 16250);
pruefe('Summe Paar: 14 × 1.625 €', basis(2500).gesamt, 22750);

// --- Mutterschutz auf den Tag genau, § 3 Abs. 1 Satz 2 und § 4 Abs. 4 Satz 3 BEEG, § 3 Abs. 2 MuSchG, §§ 187, 188 BGB ---
// Soll je Zeile: Monate, Ende der Schutzfrist, Ende des Lebensmonats, Resttage, Tage des Lebensmonats, ausgezahlte Monate (Kalender von Hand).
const tag = (j: number, m: number, t: number) => new Date(j, m - 1, t);
const mutter = (geburt: Date, termin: Date | null, rest: Partial<ElterngeldEingabe> = {}) => basis(2500, 0, { mutterschaftsgeld: true, geburt, termin, ...rest });
const schutz = (e: ReturnType<typeof basis>) =>
  [e.mutterschaftsMonate, isoLokal(e.resttage!.mutterschutzEnde), isoLokal(e.resttage!.lebensmonatEnde), e.resttage!.tage, e.resttage!.tageImLebensmonat, e.monateElternteil];
const T20 = tag(2026, 5, 20);
for (const [name, ist, soll] of [
  ['am Termin, 20.05.2026', schutz(mutter(T20, null)), [2, '2026-07-15', '2026-07-19', 4, 30, 10]],
  ['nach dem Termin geboren, nichts hängt an', schutz(mutter(tag(2026, 5, 25), T20)), [2, '2026-07-20', '2026-07-24', 4, 30, 10]],
  ['4 Tage früher: gerade noch zwei Monate, kein Resttag', schutz(mutter(tag(2026, 5, 16), T20)), [2, '2026-07-15', '2026-07-15', 0, 30, 10]],
  ['5 Tage früher: ein Tag im dritten Lebensmonat', schutz(mutter(tag(2026, 5, 15), T20)), [3, '2026-07-15', '2026-08-14', 30, 31, 9]],
  ['über den Februar: 3 Tage früher genügen', schutz(mutter(tag(2027, 1, 12), tag(2027, 1, 15))), [3, '2027-03-12', '2027-04-11', 30, 31, 9]],
  ['Geburt am 31.01.2027', schutz(mutter(tag(2027, 1, 31), null)), [2, '2027-03-28', '2027-03-30', 2, 30, 10]],
  ['Geburt über den Jahreswechsel', schutz(mutter(tag(2026, 12, 20), null)), [2, '2027-02-14', '2027-02-19', 5, 31, 10]],
  ['zwölf Wochen, ein Kind', schutz(mutter(T20, null, { zwoelfWochen: true })), [3, '2026-08-12', '2026-08-19', 7, 31, 9]],
  ['Zwillinge am Termin', schutz(mutter(T20, null, { kinder: 2 })), [3, '2026-08-12', '2026-08-19', 7, 31, 9]],
  ['Zwillinge, 7 Tage früher', schutz(mutter(tag(2026, 5, 13), T20, { kinder: 2 })), [3, '2026-08-12', '2026-08-12', 0, 31, 9]],
  ['Zwillinge, 8 Tage früher: vierter Monat', schutz(mutter(tag(2026, 5, 12), T20, { kinder: 2 })), [4, '2026-08-12', '2026-09-11', 30, 31, 8]],
  ['41 Tage früher: 8 Wochen + 41 Tage, noch kein Monat mehr', schutz(mutter(tag(2026, 4, 9), T20)), [4, '2026-07-15', '2026-08-08', 24, 31, 8]],
  ['42 Tage früher: 12 Wochen + 42 Tage und ein Monat mehr', schutz(mutter(tag(2026, 4, 8), T20)), [5, '2026-08-12', '2026-09-07', 26, 31, 8]],
  ['60 Tage früher: angehängt werden höchstens 42 Tage', schutz(mutter(tag(2026, 3, 21), T20)), [5, '2026-07-25', '2026-08-20', 26, 31, 9]],
] as const) pruefe(`Mutterschutz: ${name}`, ist, soll);
pruefe('Resttage: 1.625 € × 4 ÷ 30, Summe 10 Monate und Paar 12 Monate', [mutter(T20, null).resttage!.betrag, mutter(T20, null).gesamtEinElternteil, mutter(T20, null).gesamt], [216.67, 16466.67, 19716.67]);
pruefe('Resttage: 1.625 € × 30 ÷ 31, Summe 9 Monate', [mutter(tag(2026, 5, 15), T20).resttage!.betrag, mutter(tag(2026, 5, 15), T20).gesamtEinElternteil], [1572.58, 16197.58]);
pruefe('Resttage sind Basiselterngeld, auch vor ElterngeldPlus mit Teilzeit: 20 × 520 € + 1.300 € × 4 ÷ 30',
  [plus(2000, 1200, { mutterschaftsgeld: true, geburt: T20 }).resttage!.betrag, plus(2000, 1200, { mutterschaftsgeld: true, geburt: T20 }).gesamtEinElternteil], [173.33, 10573.33]);
pruefe('Resttage mit Mehrlingszuschlag: (1.625 + 300) × 7 ÷ 31', mutter(T20, null, { kinder: 2 }).resttage!.betrag, 434.68);
pruefe('ohne Geburtsdatum keine Resttage', basis(2500, 0, { mutterschaftsgeld: true }).resttage, null);
pruefe('ohne Mutterschaftsgeld keine Resttage', basis(2500, 0, { geburt: T20 }).resttage, null);
pruefe('zwölf Wochen ohne Geburtsdatum: drei Monate', monate(basis(2500, 0, { mutterschaftsgeld: true, zwoelfWochen: true })), [9, 11, 3]);
// § 4 Abs. 5 BEEG: mindestens 6, 8, 12 und 16 Wochen vor dem Termin
pruefe('Monate mehr bei Frühgeburt an den Schwellen', [41, 42, 55, 56, 83, 84, 111, 112].map(tage => fruehgeburtMonate(tag(2026, 1, 1), new Date(2026, 0, 1 + tage))), [0, 1, 1, 2, 2, 3, 3, 4]);

// --- Einkommensgrenze, § 1 Abs. 8 BEEG: „mehr als 175 000 Euro“ ---
pruefe('Grenze: 175.000 € mit Anspruch, 175.000,01 € ohne, keine Angabe mit',
  [175000, 175000.01, null].map(zvE => basis(2500, 0, { zvE }).anspruchAusgeschlossen), [false, true, false]);
pruefe('Grenze nach Geburtstag, § 28 Abs. 5 BEEG: 31.03.2025 mit 200.000 und 200.000,01 €, 01.04.2025 mit 175.000,01 €',
  [[tag(2025, 3, 31), 200000], [tag(2025, 3, 31), 200000.01], [tag(2025, 4, 1), 175000.01]].map(([geburt, zvE]) => basis(2500, 0, { geburt: geburt as Date, zvE: zvE as number }).anspruchAusgeschlossen), [false, true, true]);
pruefe('negative Eingaben: kein Ergebnis', [berechneElterngeld(eingabe(-1, 0)), berechneElterngeld(eingabe(2500, -1))], [null, null]);

let rot = 0;
for (const f of faelle) {
  const ok = JSON.stringify(f.ist) === JSON.stringify(f.soll);
  if (!ok) rot++;
  console.log(`  ${ok ? '✓' : '✗'} ${f.name}${ok ? '' : `: ist ${JSON.stringify(f.ist)}, soll ${JSON.stringify(f.soll)}`}`);
}
console.log('');
console.log(`Ergebnis: ${faelle.length - rot}/${faelle.length} grün, ${rot} rot.`);
process.exit(rot === 0 ? 0 : 1);
