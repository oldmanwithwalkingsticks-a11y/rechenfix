/**
 * Prüfskript für lib/berechnungen/taxi.ts und die Texte des taxi-rechner.
 *
 * Sollwerte von Hand aus den Tarifen der Städte gerechnet (Grundpreis + Kilometer je Stufe + Wartezeit), am 24.12.2026 um
 * den Münchner Tarif seit 01.07.2026 und den Hamburger Tarif ab 01.02.2027 erweitert. Dazu eine Gegenprobe von außen:
 * die 10-km-Preise von vier Städten aus der Pressemitteilung der Stadt Hamburg vom 15.12.2026.
 *
 * Jeder Fall nennt seinen Tag. Mit „heute“ würden die Fälle am nächsten Stichtag von selbst rot (W186, Köln).
 *
 * Aufruf: npx tsx scripts/verify-taxi-smoke.ts
 * Exit 0 = alle Fälle grün, Exit 1 = mindestens ein Fall rot.
 */
import {
  berechneTaxi, getAktivePhase, getNaechstePhase, taxiSpannen, TARIFE, TARIFE_STAND, TAXI_STAEDTE,
} from '../lib/berechnungen/taxi';
import { autoRechner } from '../lib/rechner-config/auto';
import { TERMINE } from '../lib/termine';

let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}
const tag = (iso: string) => new Date(`${iso}T12:00:00`);

// 1. Fahrpreise am Stichtag: [Stadt, Tag, km, Wartezeit in Minuten, Fahrpreis, gültig seit]
const FAELLE: [string, string, number, number, number, string][] = [
  ['berlin', '2026-12-24', 10, 0, 29.40, '2024-06-02'],
  ['berlin', '2026-12-24', 3, 0, 12.70, '2024-06-02'],
  ['hamburg', '2026-12-24', 10, 0, 30.80, '2025-02-01'],
  ['hamburg', '2027-01-31', 10, 5, 33.97, '2025-02-01'],
  ['hamburg', '2027-02-01', 10, 0, 32.10, '2027-02-01'],
  ['hamburg', '2027-02-01', 9, 0, 30.00, '2027-02-01'],
  ['hamburg', '2027-02-01', 10, 5, 35.27, '2027-02-01'],
  ['muenchen', '2026-06-30', 10, 0, 32.90, '2025-01-01'],
  ['muenchen', '2026-07-01', 10, 0, 32.30, '2026-07-01'],
  ['muenchen', '2026-12-24', 7, 0, 24.80, '2026-07-01'],
  ['muenchen', '2026-12-24', 40, 10, 113.80, '2026-07-01'],
  ['koeln', '2026-05-31', 10, 0, 29.70, '2022-09-01'],
  ['koeln', '2026-06-02', 10, 0, 33.90, '2026-06-01'],
  ['koeln', '2027-03-02', 10, 0, 35.00, '2027-03-01'],
  ['koeln', '2027-03-02', 10, 5, 38.00, '2027-03-01'],
  ['frankfurt', '2026-12-24', 10, 0, 28.00, '2024-12-18'],
  ['stuttgart', '2026-12-24', 10, 0, 31.20, '2022-10-01'],
  ['duesseldorf', '2026-12-24', 10, 0, 32.00, '2025-05-01'],
];
for (const [stadt, am, km, min, soll, seit] of FAELLE) {
  const r = berechneTaxi(stadt, km, false, min, tag(am))!;
  pruefe(`${stadt} am ${am}, ${km} km, ${min} min: Fahrpreis`, r.fahrpreis, soll);
  pruefe(`${stadt} am ${am}, ${km} km, ${min} min: gültig seit`, r.stadt.stand, seit);
}
pruefe('Berlin 10 km mit 10 % Trinkgeld', berechneTaxi('berlin', 10, false, 0, tag('2026-12-24'))!.gesamtMitTrinkgeld, 32.34);

// 2. Gegenprobe von außen: 10 km laut Stadt Hamburg (15.12.2026), jeweils mit derselben Wartezeit von 7,2 Minuten
for (const [stadt, am, soll] of [
  ['hamburg', '2027-02-01', 36.66], ['muenchen', '2027-02-01', 36.98], ['koeln', '2027-03-01', 39.32], ['duesseldorf', '2027-02-01', 37.16],
] as [string, string, number][]) {
  pruefe(`10 km ${stadt} laut Stadt Hamburg`, berechneTaxi(stadt, 10, false, 7.2, tag(am))!.fahrpreis, soll);
}

// 3. Phasen: Rückfall auf die erste, nächste Phase, Reihenfolge, erste Stufe bei 0 km
const stadt = (id: string) => TARIFE.find((t) => t.id === id)!;
pruefe('Köln im Jahr 2000: erste Phase', getAktivePhase(stadt('koeln'), tag('2000-01-01')).gueltigAb, '2022-09-01');
pruefe('Hamburg am 24.12.2026: nächster Tarif', getNaechstePhase(stadt('hamburg'), tag('2026-12-24'))?.gueltigAb, '2027-02-01');
pruefe('Hamburg am 01.02.2027: kein weiterer Tarif', getNaechstePhase(stadt('hamburg'), tag('2027-02-01')), null);
pruefe('Köln am 24.12.2026: nächster Tarif', berechneTaxi('koeln', 10, false, 0, tag('2026-12-24'))!.stadt.naechste?.gueltigAb, '2027-03-01');
for (const t of TARIFE) {
  pruefe(`${t.id}: Phasen aufsteigend`, t.phasen.every((p, i) => i === 0 || t.phasen[i - 1].gueltigAb < p.gueltigAb), true);
  pruefe(`${t.id}: Stufen beginnen bei 0 km und steigen`, t.phasen.every((p) => p.stufen[0].abKm === 0 && p.stufen.every((s, i) => i === 0 || p.stufen[i - 1].abKm < s.abKm)), true);
}
pruefe('sieben Städte', TAXI_STAEDTE.length, 7);
pruefe('jede Stadt mit Quelle und Großraumzuschlag', TAXI_STAEDTE.every((t) => /^https:\/\//.test(t.quelleUrl) && getAktivePhase(t, tag('2026-12-24')).grossraum !== undefined), true);

// 4. Spannen, wie sie im Text stehen
pruefe('Spannen am 24.12.2026', taxiSpannen(tag('2026-12-24')), { grund: [4, 5.9], km: [2, 3], warteMinute: [0.6, 0.7167], grossraum: [6, 10] });
pruefe('Spannen am 01.03.2027', taxiSpannen(tag('2027-03-01')), { grund: [4, 5.9], km: [2.1, 3], warteMinute: [0.6, 0.7167], grossraum: [6, 10] });

// 5. Texte: Tarife kommen aus der Lib, die alten festen Angaben sind weg
const config = autoRechner.find((r) => r.slug === 'taxi-rechner')!;
const texte = JSON.stringify(config);
const de = (n: number) => n.toFixed(2).replace('.', ',');
for (const t of TAXI_STAEDTE) {
  const p = getAktivePhase(t, new Date());
  pruefe(`Stadt-Vergleich nennt ${t.name}`, texte.includes(`"label":"${t.name}","wert":"${de(p.grundTag)} € + ${de(p.stufen[0].preisTag)} €/km"`), true);
  const n = getNaechstePhase(t, new Date());
  if (n) pruefe(`Stadt-Vergleich nennt den nächsten Tarif in ${t.name}`, texte.includes(`Ab ${n.gueltigAb.split('-').reverse().join('.')}: ${de(n.grundTag)} €`), true);
}
for (const alt of ['24.04.2026', '5 weitere Städte', 'zwischen 6 und 9 Euro', 'zwischen 0,50 und 0,72', 'meist unter 10 %']) {
  pruefe(`„${alt}“ steht nicht mehr im Text`, texte.includes(alt), false);
}
pruefe('Stand im Text', texte.includes(`Stand ${TARIFE_STAND.split('-').reverse().join('.')}`), true);
pruefe('Meta-Beschreibung höchstens 155 Zeichen', config.metaDescription.length <= 155, true);
pruefe('Meta-Beschreibung zählt die Städte richtig', config.metaDescription.includes(`Hamburg und ${TAXI_STAEDTE.length - 3} weitere Großstädte`), true);
pruefe('Termin für den Abgleich, halbjährlich', TERMINE.some((t) => t.id === 'taxitarife' && t.wiederholungMonate === 6), true);

const gesamt = gruen + rot.length;
if (rot.length > 0) {
  for (const zeile of rot) console.error(`  ✗ ${zeile}`);
  console.error(`verify-taxi-smoke: ${rot.length} von ${gesamt} Fällen rot`);
  process.exit(1);
}
console.log(`verify-taxi-smoke: ${gruen}/${gesamt} Fälle grün`);
