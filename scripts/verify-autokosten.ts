/**
 * Prüfskript für lib/berechnungen/autokosten.ts: Wertverlust nach der gemeinsamen Kurve in
 * lib/berechnungen/wertverlust-auto.ts, Kostenblöcke, Texte, ADAC-Vergleichswerte und Social-Text des autokosten-rechner.
 *
 * Sollwerte am 24.12.2026 mit einer eigenen Rechnung in Python bestimmt (Kaufpreis × Jahresfaktoren ab dem Alter des
 * Autos, angebrochene Jahre anteilig, volle Euro), nicht aus der Lib übernommen.
 *
 * Aufruf: npx tsx scripts/verify-autokosten.ts
 * Exit 0 = alle Fälle grün, Exit 1 = mindestens ein Fall rot.
 */
import { berechneAutokosten, wertverlustTyp, type Antriebsart, type AutokostenEingabe } from '../lib/berechnungen/autokosten';
import { restwertFaktor, restwertFaktorAbAlter } from '../lib/berechnungen/wertverlust-auto';
import { ADAC_AUTOKOSTEN, ADAC_GEBRAUCHT } from '../lib/berechnungen/adac-autokosten';
import { alltagRechner } from '../lib/rechner-config/alltag';
import { TERMINE } from '../lib/termine';
import { autoRechner } from '../lib/rechner-config/auto';
import captions from '../lib/social/captions.json';

let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}

// Startwerte des Rechners mit festem Spritpreis, damit ein neuer Preis nichts rot färbt
const START: AutokostenEingabe = {
  kaufpreis: 25_000, fahrzeugAlter: 0, haltedauer: 5, finanzierung: 'bar', monatlicheRate: 350, versicherungMonat: 80,
  kfzSteuerJahr: 150, fahrleistungJahr: 15_000, verbrauch: 7, antrieb: 'benzin', kraftstoffpreis: 1.842, wartungJahr: 600,
  reifenJahr: 400, tuevZweiJahre: 120, parkkostenMonat: 0, waschanlagePflegeMonat: 15,
};
const f = (abweichung: Partial<AutokostenEingabe>) => berechneAutokosten({ ...START, ...abweichung })!;

// 1. Wertverlust: [Kaufpreis, Alter, Haltedauer, Antrieb, Verlust]
const FAELLE: [number, number, number, Antriebsart, number][] = [
  [25_000, 0, 5, 'benzin', 12_545],
  [25_000, 0, 1, 'benzin', 6_000],
  [25_000, 0, 3, 'diesel', 10_123],
  [25_000, 0, 8, 'hybrid', 14_982],
  [25_000, 0, 5, 'elektro', 14_825],
  [34_000, 0, 5, 'elektro', 20_162],
  [30_000, 0, 5, 'benzin', 15_054],
  [20_000, 1, 3, 'benzin', 5_749],
  [20_000, 3, 3, 'benzin', 4_428],
  [20_000, 3, 3, 'elektro', 4_930],
  [15_000, 6, 4, 'benzin', 3_779],
  [15_000, 6, 4, 'elektro', 4_254],
  [12_000, 12, 5, 'diesel', 3_652],
  [20_000, 1.5, 2.5, 'benzin', 4_722],
  [30_000, 0, 2.5, 'benzin', 11_182],
];
for (const [kaufpreis, fahrzeugAlter, haltedauer, antrieb, verlust] of FAELLE) {
  const r = f({ kaufpreis, fahrzeugAlter, haltedauer, antrieb });
  pruefe(`${antrieb}, ${kaufpreis} €, Alter ${fahrzeugAlter}, ${haltedauer} Jahre: Verlust`, r.gesamtWertverlust, verlust);
  pruefe(`${antrieb}, ${kaufpreis} €, Alter ${fahrzeugAlter}, ${haltedauer} Jahre: Restwert`, r.restwert, kaufpreis - verlust);
}

// 2. Gemeinsame Kurve: gleiche Größe, gleicher Wert wie im Wertverlust-Rechner; Ränder ohne NaN
for (const typ of ['verbrenner', 'premium', 'elektro'] as const) {
  pruefe(`${typ}: zwei Abschnitte ergeben die ganze Strecke`, Math.abs(restwertFaktor(3, typ) * restwertFaktorAbAlter(3, 4, typ) - restwertFaktor(7, typ)) < 1e-12, true);
}
pruefe('Antrieb und Kurve', (['benzin', 'diesel', 'hybrid', 'elektro'] as const).map(wertverlustTyp), ['verbrenner', 'verbrenner', 'verbrenner', 'elektro']);
pruefe('sehr altes Auto', Number.isFinite(f({ fahrzeugAlter: 100_000 }).restwert), true);
pruefe('sehr lange Haltedauer', f({ haltedauer: 100_000 }).restwert, 0);
pruefe('Haltedauer 0', berechneAutokosten({ ...START, haltedauer: 0 }), null);

// 3. Beispiel des Rechners: 2.509 Wertverlust, 1.934,10 Sprit, 960, 150, 1.000, 60, 180
const B = f({});
pruefe('Beispiel: Jahr, Monat, je km', [B.gesamtJahr, B.gesamtMonat, B.kostenProKm.toFixed(2)], [6793.1, 566.09, '0.45']);
pruefe('Beispiel: Blöcke', B.kostenBloecke.map((b) => b.jahr), [2509, 1934.1, 960, 150, 1000, 60, 180]);
pruefe('Finanzierung: Rate statt Wertverlust', f({ finanzierung: 'finanziert' }).gesamtJahr, 8484.1);

// 4. Texte: keine alten Werte, Anteile der Fixkosten überall gleich
const config = autoRechner.find((r) => r.slug === 'autokosten-rechner')!;
const texte = JSON.stringify(config);
for (const alt of ['12.866', '12.900', '10.686', '4.112', '2.488', '62 %']) pruefe(`alter Wert ${alt} steht nicht mehr im Text`, texte.includes(alt), false);
const fix = [...texte.matchAll(/(\d+) (?:% — fallen an|Prozent der Gesamtkosten\. Nur)/g)].map((m) => m[1]);
pruefe('Anteil der Fixkosten steht zweimal und gleich', [fix.length, new Set(fix).size], [2, 1]);

// 5. Social-Text: gleiche Zahlen wie die Lib beim Spritpreis, den der Text selbst nennt
const post = (captions as { captions: Record<string, { captionIg: string; captionFb: string; socialHeadline: string }> }).captions['autokosten-rechner'];
const preis = Number(/\(7 l, (\d,\d+) €\/l\)/.exec(post.captionIg)?.[1].replace(',', '.'));
const P = f({ kraftstoffpreis: preis });
const z = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const block = (label: string) => P.kostenBloecke.find((b) => b.label === label)!;
for (const [name, text] of [['Instagram', post.captionIg], ['Facebook', post.captionFb]]) {
  pruefe(`${name}: Gesamt`, text.includes(`~${z(P.gesamtMonat)} €/Monat → ${z(P.gesamtJahr)} €/Jahr`), true);
  pruefe(`${name}: Wertverlust`, text.includes(`Wertverlust allein: ${z(block('Wertverlust').monat)} €/Monat → ${z(block('Wertverlust').jahr)} €/Jahr`), true);
  pruefe(`${name}: Sprit`, text.includes(`${z(block('Kraftstoff').monat)} €/Monat → ${z(block('Kraftstoff').jahr)} €/Jahr`), true);
  pruefe(`${name}: je Kilometer`, text.includes(`Pro Kilometer: ${P.kostenProKm.toFixed(2).replace('.', ',')} €`), true);
}
pruefe('Kachel', post.socialHeadline, `${z(P.gesamtMonat)} € / Monat`);

// 6. Vergleichswerte des ADAC: in sich stimmig, im Text zu finden, keine Spannen ohne Quelle mehr
for (const m of [ADAC_AUTOKOSTEN.golf, ADAC_AUTOKOSTEN.guenstigstes]) {
  const cent = (m.monat * 12 * 100) / ADAC_AUTOKOSTEN.kmJahr;
  pruefe(`ADAC ${m.name}: Monatswert und Cent je Kilometer passen zusammen`, Math.abs(cent - m.centProKm) <= 0.1, true);
  pruefe(`ADAC ${m.name}: steht mit Betrag im Text`, texte.includes(m.name) && texte.includes(`${m.monat} €`) && texte.includes(`${(m.centProKm / 100).toFixed(2).replace('.', ',')} €/km`), true);
}
pruefe('ADAC Gebrauchtwagen nur mit dem Hinweis „ohne Wertverlust“', new RegExp(`${ADAC_GEBRAUCHT.monat} € im Monat, dort aber ohne Wertverlust`).test(texte), true);
pruefe('Ergebnis vergleicht nicht mehr mit einem festen Durchschnitt', 'vergleichText' in B, false);
const text = (slug: string) => JSON.stringify([...autoRechner, ...alltagRechner].find((r) => r.slug === slug)!);
for (const [slug, alt] of [
  ['autokosten-rechner', '400–600 €'], ['autokosten-rechner', '400 bis 600 Euro'], ['autokosten-rechner', '0,30 und 0,60'],
  ['autokosten-rechner', '300–500 €'], ['autokosten-rechner', '300 bis 500 €'], ['autokosten-rechner', '12.000 km'],
  ['taxi-rechner', '300–600 €'], ['reisekosten-rechner', '30–60 Cent'], ['reisekosten-rechner', '30 bis 60 Cent'],
  // 15.000 km im Jahr sind ein Beispiel, kein Durchschnitt: laut KBA waren es 2025 im Schnitt 10.616 km je Pkw.
  ['autokosten-rechner', 'Durchschnitt (15.000 km'], ['spritkosten-rechner', 'durchschnittlichen Fahrleistung'],
]) pruefe(`${slug}: „${alt}“ steht nicht mehr im Text`, text(slug).includes(alt), false);
pruefe('reisekosten-rechner nennt den ADAC-Wert', text('reisekosten-rechner').includes(`${Math.round(ADAC_AUTOKOSTEN.golf.centProKm)} Cent pro Kilometer`), true);
pruefe('Termin für die nächste Ausgabe', TERMINE.some((t) => t.id === 'adac-autokosten-uebersicht' && t.wiederholungMonate === 6), true);

const gesamt = gruen + rot.length;
if (rot.length > 0) {
  for (const zeile of rot) console.error(`  ✗ ${zeile}`);
  console.error(`verify-autokosten: ${rot.length} von ${gesamt} Fällen rot`);
  process.exit(1);
}
console.log(`verify-autokosten: ${gruen}/${gesamt} Fälle grün`);
