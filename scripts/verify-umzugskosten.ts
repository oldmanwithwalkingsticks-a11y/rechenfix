/**
 * Prüfskript für lib/berechnungen/umzugskosten.ts und die Texte des umzugskosten-rechner.
 *
 * Anlass (25.12.2026): Die Umzugsfirma kostete 25 bis 45 € je m² ohne Quelle. 14 von 16 Vergleichsfeldern (Sparkasse und
 * CHECK24) lagen über der Spanne, bei 50, 100 und 500 km sprang der Preis, bei zwei Fuhren zählten die Kilometer nur einmal.
 *
 * Sollwerte mit einer eigenen Rechnung in Python bestimmt (je Posten kaufmännisch gerundet), nicht aus der Lib übernommen.
 * Der Diesel ist als Liter angegeben, damit ein neuer Preis nichts rot färbt.
 *
 * Aufruf: npx tsx scripts/verify-umzugskosten.ts
 * Exit 0 = alle Fälle grün, Exit 1 = mindestens ein Fall rot.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  berechneUmzugskosten, einpackPreis, selbstGegenFirma, umzugsfahrzeug,
  HAFTUNG_JE_M3, KFZ_UMMELDUNG, MAUT_JE_KM, NACHSENDEAUFTRAG, UMZUG_FAHRZEUGE, UMZUG_GRENZEN, UMZUG_VERGLEICH, UMZUGSPAUSCHALE, ZUSATZ_PREISE,
  type Etage, type Fuehrerschein, type UmzugskostenEingabe,
} from '../lib/berechnungen/umzugskosten';
import { SPRITPREISE_REFERENZ } from '../lib/berechnungen/spritpreise-parameter';
import { alltagRechner } from '../lib/rechner-config/alltag';
import { TERMINE } from '../lib/termine';
import captions from '../lib/social/captions.json';

let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}
const LEER: UmzugskostenEingabe = {
  wohnflaeche: 60, entfernung: 10, etageAlt: 'eg', etageNeu: 'eg', einpackservice: false, moebelmontage: false, halteverbotszone: false,
  klaviertransport: false, fuehrerschein: 'b',
};
const U = (e: Partial<UmzugskostenEingabe>) => berechneUmzugskosten({ ...LEER, ...e })!;
const ALLES = { einpackservice: true, moebelmontage: true, halteverbotszone: true, klaviertransport: true };

// 1. Umzugsfirma: [m², km, Etage alt, Etage neu, Zusatz, Mittelwert, von, bis]
const FIRMA: [number, number, Etage, Etage, Partial<UmzugskostenEingabe>, number, number, number][] = [
  [60, 50, '2og', '1og', {}, 1268, 950, 1590],
  [30, 10, 'eg', 'eg', {}, 603, 450, 750],
  [60, 10, 'eg', 'aufzug', {}, 993, 740, 1240],
  [80, 10, 'eg', 'eg', {}, 1253, 940, 1570],
  [100, 10, 'aufzug', 'aufzug', {}, 1513, 1130, 1890],
  [60, 500, 'eg', 'eg', {}, 1605, 1200, 2010],
  [100, 500, '2og', '1og', {}, 2350, 1760, 2940],
  [100, 501, '2og', '1og', {}, 2351, 1760, 2940],
  [100, 500, '3og', 'eg', ALLES, 3650, 2740, 4560],
  [30, 10, 'eg', 'eg', { einpackservice: true }, 783, 590, 980],
  [46, 10, 'eg', 'eg', { einpackservice: true }, 995, 750, 1240],
  [65.5, 12.5, '1og', '1og', {}, 1218, 910, 1520],
  [10, 0, 'eg', 'eg', {}, 330, 250, 410],
  [400, 1500, '4og', '4og', ALLES, 10375, 7780, 12970],
];
for (const [wohnflaeche, entfernung, etageAlt, etageNeu, zusatz, mitte, von, bis] of FIRMA) {
  const f = U({ wohnflaeche, entfernung, etageAlt, etageNeu, ...zusatz }).firma;
  pruefe(`Firma ${wohnflaeche} m², ${entfernung} km, ${etageAlt} → ${etageNeu}`, [f.mitte, f.von, f.bis], [mitte, von, bis]);
}

// 2. Selbstumzug: [m², km, Führerschein, Fahrzeug, Fuhren, km, Tage, Miete, Mehrkilometer, Liter, Maut, Material]
const SELBST: [number, number, Fuehrerschein, string, number, number, number, number, number, number, number, number][] = [
  [60, 50, 'b', 'koffer', 1, 100, 1, 120, 0, 12, 0, 120],
  [30, 10, 'b', 'transporter', 1, 20, 1, 80, 0, 2, 0, 60],
  [31, 10, 'b', 'koffer', 1, 20, 1, 120, 0, 2.4, 0, 62],
  [60, 500, 'c1', 'koffer', 1, 1000, 2, 240, 175, 120, 0, 120],
  [61, 50, 'b', 'koffer', 2, 200, 1, 120, 13, 24, 0, 122],
  [61, 50, 'c1', 'lkw75', 1, 100, 1, 160, 0, 18, 15, 122],
  [100, 500, 'b', 'koffer', 2, 2000, 4, 480, 350, 240, 0, 200],
  [100, 500, 'c1', 'lkw75', 1, 1000, 2, 320, 175, 180, 151, 200],
  [101, 250, 'c1', 'lkw75', 2, 1000, 2, 320, 175, 180, 151, 202],
  [120, 550, 'c1', 'lkw75', 2, 2200, 5, 800, 363, 396, 332, 240],
  [75, 75, 'b', 'koffer', 2, 300, 1, 120, 38, 36, 0, 150],
  [65.5, 12.5, 'b', 'koffer', 2, 50, 1, 120, 0, 6, 0, 131],
  [10, 0, 'b', 'transporter', 1, 0, 1, 80, 0, 0, 0, 20],
];
for (const [wohnflaeche, entfernung, fuehrerschein, wagen, fahrten, km, tage, miete, mehrKm, liter, maut, material] of SELBST) {
  const s = U({ wohnflaeche, entfernung, fuehrerschein }).selbst;
  const diesel = Math.round(liter * SPRITPREISE_REFERENZ.diesel);
  pruefe(`Selbst ${wohnflaeche} m², ${entfernung} km, ${fuehrerschein}`,
    [s.fahrzeug, s.fahrten, s.kmGesamt, s.miettage, s.miete, s.mehrKmKosten, s.kraftstoff, s.maut, s.verpackung, s.verpflegung, s.gesamt],
    [wagen, fahrten, km, tage, miete, mehrKm, diesel, maut, material, 50, miete + mehrKm + diesel + maut + material + 50]);
}

// 3. Veröffentlichte Preise: Sparkasse mit der Mitte in der Spanne, die beiden Firmen mit Überschneidung
for (const v of UMZUG_VERGLEICH) {
  const f = U({ wohnflaeche: v.flaeche, entfernung: v.km }).firma;
  const gut = v.quelle === 'sparkasse' ? f.mitte >= v.von && f.mitte <= v.bis : f.bis >= v.von && f.von <= v.bis;
  pruefe(`Vergleich ${v.quelle}, ${v.umzug}: ${f.von}–${f.bis} (Mitte ${f.mitte}) gegen ${v.von}–${v.bis}`, gut, true);
}
for (const [name, betrag, [von, bis]] of [
  ['Etage', 75, ZUSATZ_PREISE.veroeffentlicht.etage], ['Montage', ZUSATZ_PREISE.montage, ZUSATZ_PREISE.veroeffentlicht.montage],
  ['Halteverbot', ZUSATZ_PREISE.halteverbotJeAdresse, ZUSATZ_PREISE.veroeffentlicht.halteverbot], ['Klavier', ZUSATZ_PREISE.klavier, ZUSATZ_PREISE.veroeffentlicht.klavier],
  ['Einpacken 30 m²', einpackPreis(30), ZUSATZ_PREISE.veroeffentlicht.einpacken], ['Einpacken 120 m²', einpackPreis(120), ZUSATZ_PREISE.veroeffentlicht.einpacken],
] as [string, number, readonly [number, number]][]) pruefe(`Aufpreis ${name} liegt im veröffentlichten Bereich`, betrag >= von && betrag <= bis, true);

// 4. Keine Sprünge: ein Kilometer mehr macht bei der Firma höchstens 2 € aus, ein Quadratmeter höchstens 13 €
let sprungKm = 0;
let sprungQm = 0;
for (const q of [30, 60, 100, 250]) for (let km = 1; km <= UMZUG_GRENZEN.kmMax; km++) {
  sprungKm = Math.max(sprungKm, U({ wohnflaeche: q, entfernung: km }).firma.mitte - U({ wohnflaeche: q, entfernung: km - 1 }).firma.mitte);
}
for (let q = UMZUG_GRENZEN.flaecheMin + 1; q <= UMZUG_GRENZEN.flaecheMax; q++) {
  sprungQm = Math.max(sprungQm, U({ wohnflaeche: q }).firma.mitte - U({ wohnflaeche: q - 1 }).firma.mitte);
}
pruefe('größter Schritt je Kilometer', sprungKm <= 2, true);
pruefe('größter Schritt je Quadratmeter', sprungQm, 13);

// 5. Ränder
for (const [name, e] of [['0 m²', { wohnflaeche: 0 }], ['negative Fläche', { wohnflaeche: -5 }], ['negative Strecke', { entfernung: -1 }], ['keine Zahl', { wohnflaeche: NaN }], ['unendlich', { entfernung: Infinity }]] as [string, Partial<UmzugskostenEingabe>][]) {
  pruefe(`${name}: kein Ergebnis`, berechneUmzugskosten({ ...LEER, ...e }), null);
}
pruefe('Klasse B fährt nie den 7,5-Tonner', [31, 60, 61, 100, 400].map((q) => umzugsfahrzeug(q, 'b')), ['koffer', 'koffer', 'koffer', 'koffer', 'koffer']);
pruefe('nur der 7,5-Tonner zahlt Maut', Object.values(UMZUG_FAHRZEUGE).map((f) => f.maut), [false, false, true]);

// Vergleichssatz im Ergebnis: günstiger, in der Spanne der Firma oder teurer. Bis Welle 241 hieß es auch über der Obergrenze
// „kaum weniger als mit einer Umzugsfirma“. Die Fälle liegen weit genug von den Grenzen, dass ein neuer Dieselpreis nichts ändert.
for (const [wohnflaeche, entfernung, fuehrerschein, soll] of [
  [60, 50, 'b', 'guenstiger'], [100, 300, 'b', 'guenstiger'], [80, 700, 'b', 'inSpanne'], [100, 1000, 'c1', 'inSpanne'],
  [200, 1200, 'b', 'teurer'], [250, 1200, 'c1', 'teurer'],
] as [number, number, Fuehrerschein, string][]) pruefe(`Selbst gegen Firma, ${wohnflaeche} m², ${entfernung} km, ${fuehrerschein}`, selbstGegenFirma(U({ wohnflaeche, entfernung, fuehrerschein })), soll);
pruefe('Selbst gleich Obergrenze zählt zur Spanne', (['von', 'bis'] as const).map((g) => { const e = U({}); return selbstGegenFirma({ firma: e.firma, selbst: { ...e.selbst, gesamt: e.firma[g] } }); }), ['inSpanne', 'inSpanne']);

// 6. Rechtswerte und Gebühren
pruefe('Maut: 5,2 + 1,1 + 1,4 + 7,4 Cent', MAUT_JE_KM.toFixed(3), ((5.2 + 1.1 + 1.4 + 7.4) / 100).toFixed(3));
// 15, 10 und 3 % desselben Endgrundgehalts (§ 10 BUKG): Es muss ein Gehalt geben, das alle drei Beträge erklärt.
const P = UMZUGSPAUSCHALE;
const unten = Math.max((P.berechtigte - 0.5) / 0.15, (P.weitere - 0.5) / 0.1, (P.ohneWohnung - 0.5) / 0.03);
const oben = Math.min((P.berechtigte + 0.5) / 0.15, (P.weitere + 0.5) / 0.1, (P.ohneWohnung + 0.5) / 0.03);
pruefe('Pauschalen: 15, 10 und 3 Prozent desselben Grundgehalts', unten <= oben, true);
pruefe('Pauschalen ab 01.03.2024', P, { berechtigte: 964, weitere: 643, ohneWohnung: 193, unterrichtJeKind: 1286 });
pruefe('Haftung, Post, Kfz', [HAFTUNG_JE_M3, NACHSENDEAUFTRAG.online, NACHSENDEAUFTRAG.filiale, KFZ_UMMELDUNG.altesKennzeichen, KFZ_UMMELDUNG.neuesKennzeichen], [620, 31.9, 34.9, 17, 27]);

// 7. Texte
const config = alltagRechner.find((r) => r.slug === 'umzugskosten-rechner')!;
const texte = JSON.stringify(config);
const komponente = readFileSync(join(__dirname, '..', 'components', 'rechner', 'UmzugskostenRechner.tsx'), 'utf8');
for (const alt of ['25 €/m²', '1.500 € Basis', '1.475 €', '325 €', '2.000–4.000', '2.000-4.000', '20-30%', '20–30 %', '30 Minuten', 'je weitere Person', 'pro weitere Person', 'vorher und nachher keine', '(30 €)', 'rund 30 €', 'über die Firma versichert']) {
  pruefe(`alter Text „${alt}“ steht nicht mehr da`, texte.includes(alt), false);
}
const b = U({ entfernung: 50, etageAlt: '2og', etageNeu: '1og' });
pruefe('Spanne des Beispiels steht in Beispiel, Rechnung und Fazit', texte.split('950–1.590 €').length - 1, 3);
pruefe('Eigenregie des Beispiels', texte.includes(`rund ${b.selbst.gesamt} €`), true);
const faq = (frage: string) => config.faq.find((f) => f.frage.startsWith(frage))?.antwort ?? '';
const tabelle = (titel: string) => config.contentBloecke!.find((x) => x.typ === 'tabelle' && x.titel?.startsWith(titel)) as { zeilen: string[][] };
for (const [q, km] of [[30, 10], [60, 10], [80, 10], [60, 500]]) {
  const f = U({ wohnflaeche: q, entfernung: km }).firma;
  const s = `${f.von.toLocaleString('de-DE')}–${f.bis.toLocaleString('de-DE')} €`;
  pruefe(`${q} m², ${km} km: FAQ und Tabelle nennen ${s}`, [faq('Was kostet').includes(s), tabelle('Richtpreise').zeilen.some((z) => z[0].includes(`${q} m²`) && z[0].includes(`${km} km`) && z[1] === s)], [true, true]);
}
pruefe('Vergleichstabelle zeigt alle Quellen', tabelle('Der Rechner').zeilen.length, UMZUG_VERGLEICH.length);
pruefe('193 €: vorher oder nachher', /vorher oder nachher keine eigene Wohnung hat, bekommt nur 193 €/.test(texte), true);
pruefe('Komponente ohne eigene Preise', /\b(250|300|350)\b|0,35|\* 4\b|GEZ/.test(komponente.replace(/className="[^"]*"|className=\{`[^`]*`\}/g, '').replace(/(bg|text|border)-[a-z]+-\d+/g, '')), false);
pruefe('Komponente nennt alle drei Lagen', ["lage === 'guenstiger'", "lage === 'inSpanne'", 'also mehr als mit einer Umzugsfirma'].map((t) => komponente.includes(t)), [true, true, true]);
pruefe('Komponente ohne den alten Satz', komponente.includes('kaum weniger als'), false);
pruefe('Anzeigen: Hausrat und Strom', JSON.stringify(config.affiliate), JSON.stringify([{ programId: 'cosmosdirekt', context: 'hausrat' }, { programId: 'check24', context: 'umzug', variant: 'compact' }]));
pruefe('Termine zur Pflege', ['umzugspreise', 'umzugspauschale'].map((id) => TERMINE.find((t) => t.id === id)?.wiederholungMonate), [12, 12]);

// 8. Social-Text: Firma genau, Eigenregie auf 10 € gerundet (der Diesel ändert sich laufend)
const post = (captions as { captions: Record<string, { captionIg: string; captionFb: string; socialHeadline: string }> }).captions['umzugskosten-rechner'];
for (const [name, text] of [['Instagram', post.captionIg], ['Facebook', post.captionFb]]) {
  pruefe(`${name}: Spanne`, text.includes('Umzugsfirma → 950–1.590 €') && b.firma.von === 950 && b.firma.bis === 1590, true);
  const selbst = Number(/→ rund (\d+) €/.exec(text)?.[1]);
  pruefe(`${name}: Eigenregie ${selbst} € gegen ${b.selbst.gesamt} €`, Math.abs(selbst - b.selbst.gesamt) <= 10, true);
  pruefe(`${name}: Unterschied`, text.includes(`mindestens ${950 - selbst} €`), true);
  pruefe(`${name}: Etage`, text.includes('rund 75 € je Etage'), true);
}
pruefe('Kachel', post.socialHeadline, 'ab 950 € vs. 320 €');

const gesamt = gruen + rot.length;
if (rot.length > 0) {
  for (const zeile of rot) console.error(`  ✗ ${zeile}`);
  console.error(`verify-umzugskosten: ${rot.length} von ${gesamt} Fällen rot`);
  process.exit(1);
}
console.log(`verify-umzugskosten: ${gruen}/${gesamt} Fälle grün`);
