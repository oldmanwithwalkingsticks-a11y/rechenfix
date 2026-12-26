/**
 * Verify-Script für Zahleneingaben: Der Rechner rechnet mit der Zahl, die im Feld steht.
 *
 * Anlass (Karolas Nachprüfung vom 26.12.2026): Im Abo-Rechner wurde aus „9,99“ beim Tippen 999 €, der Durchschnittsrechner
 * las „1,7; 2,3; 3,0“ als sechs Werte, der Rezept-Umrechner „1.500“ Gramm als 1,5 und „1/2“ als 1. Dazu kam
 * `parseInt` auf Textfeldern: Aus „7,6“ Jahren Betriebszugehörigkeit wurden 7, aus einer Obergrenze „1.000“ im
 * Zufallsgenerator 1, aus der Untergrenze 0 die 1.
 *
 * Am Quelltext von components/rechner und lib/berechnungen:
 *  1. Niemand liest Zahlen mit eigenem `….replace(',', '.')`. Dafür gibt es parseDeutscheZahl, leseZahl und parseGanzeZahl
 *     in lib/zahlenformat.ts. Ausnahmen mit Grund in EIGENES_LESEN.
 *  2. Ein Textfeld speichert den getippten Text, nie die Zahl: im onChange steht kein parse… und kein Number(…).
 *  3. `parseInt`, `parseFloat` und `Number` nie auf dem Zustand eines <NummerEingabe>.
 *  4. Zahlenfelder sind <NummerEingabe>; ein <input type="text" inputMode="decimal"> braucht einen Grund in FREIER_TEXT.
 * Dazu Fälle für die Lesefunktionen, Wertelisten, Rezeptmengen, angefangene Beschäftigungsjahre und ein Rechenlauf durch
 * die Komponenten mit gesetztem Zustand.
 *
 * Ausführen: npx tsx scripts/verify-zahleneingaben.ts
 */
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { readdirSync, readFileSync } from 'node:fs';
import { leseZahl, parseGanzeZahl } from '../lib/zahlenformat';
import { leseWerteListe } from '../lib/berechnungen/durchschnitt';
import { leseMenge, rechneMenge, type Einheit } from '../lib/berechnungen/rezept';
import { zaehlendeBetriebsjahre } from '../lib/berechnungen/abfindung';

const EIGENES_LESEN: Record<string, string> = {
  'components/rechner/TaschenrechnerRechner.tsx': 'liest das eigene Ergebnis zurück, das nie Tausenderpunkte hat',
  'lib/berechnungen/bruchrechnung.ts': 'liest dasselbe Format wie parseDeutscheZahl, aber exakt mit BigInt',
  'lib/berechnungen/taschenrechner.ts': 'liest einen Term mit Rechenzeichen, kein Zahlenfeld',
};
const FREIER_TEXT: Record<string, string> = {
  'components/rechner/PromilleRechner.tsx': 'kleine Felder in einer Zeile; prüft mit istGueltigeZahleneingabe und speichert den Text',
  'components/rechner/QuersummeRechner.tsx': 'Ziffernfolge beliebiger Länge, die als Text gerechnet wird',
  'components/rechner/RezeptUmrechner.tsx': 'Mengen dürfen Brüche sein; leseMenge liest sie, Unlesbares nennt der Rechner',
};

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};

// --- 1. Lesefunktionen ---
for (const [text, soll] of [
  ['1.500', 1500], ['1,7', 1.7], ['1.7', 1.7], ['0.500', 0.5], ['1.234,56', 1234.56], ['−5', -5], ['+3', 3], [',5', 0.5], ['1,', 1],
  ['', null], ['-', null], ['2+', null], ['1/2', null], ['12 g', null], ['4,7,2', null], ['1.7,2.3', null],
] as const) gleich(`leseZahl(„${text}“)`, leseZahl(text), soll);
for (const [text, soll] of [['1.000', 1000], ['0', 0], ['-5', -5], ['7,9', 7], ['', 0], ['-', 0]] as const) {
  gleich(`parseGanzeZahl(„${text}“)`, parseGanzeZahl(text), soll);
}

// --- 2. Wertelisten ---
for (const [text, werte, ungelesen] of [
  ['4; 7; 2; 9; 5', [4, 7, 2, 9, 5], []],
  ['4, 7, 2', [4, 7, 2], []],
  ['4,7,2', [4, 7, 2], []],
  ['1,7; 2,3; 3,0', [1.7, 2.3, 3], []],
  ['1,7 2,3 3,0', [1.7, 2.3, 3], []],
  ['1,7, 2,3, 3,0', [1.7, 2.3, 3], []],
  ['1.7,2.3,3.0', [1.7, 2.3, 3], []],
  ['2.400, 2.600, 2.800, 3.000, 12.000', [2400, 2600, 2800, 3000, 12000], []],
  ['12 000; 15 000', [12000, 15000], []],
  ['-3; 5;', [-3, 5], []],
  ['2+; 3; 1,5', [3, 1.5], ['2+']],
  ['2,3,4; 5', [5], ['2,3,4']],
  ['', [], []],
] as [string, number[], string[]][]) {
  const liste = leseWerteListe(text);
  gleich(`Werteliste „${text}“`, [liste.werte, liste.ungelesen], [werte, ungelesen]);
}

// --- 3. Rezeptmengen ---
for (const [text, soll] of [
  ['1.500', 1500], ['2,5', 2.5], ['1/2', 0.5], ['1 1/2', 1.5], ['½', 0.5], ['1½', 1.5], ['1 ⅓', 4 / 3], ['2-3', null], ['1/0', null], ['-2', null], ['etwas', null],
] as const) gleich(`leseMenge(„${text}“)`, leseMenge(text), soll);
for (const [menge, einheit, faktor, soll] of [
  ['1.500', 'g', 1.5, '2.250 g'], ['250', 'g', 1.5, '375 g'], ['4', 'EL', 3 / 8, '1,5 EL'], ['4', 'Stück', 3 / 8, '2 Stück'], ['1', 'Stück', 0.4, '1 Stück'],
  ['1', 'TL', 0.75, '0,75 TL'], ['1', 'TL', 0.2, '0,2 TL'], ['0,2', 'g', 1, '0,2 g'], ['1/2', 'Stück', 1, '0,5 Stück'], ['1', 'Dose', 1.2, '1 Dose'],
  ['2', 'Dose', 1.5, '3 Dosen'], ['1', 'Prise', 5, '1 Prise'], ['0,01', 'kg', 0.25, '0,0025 kg'], ['1', 'kg', 1.5, '1,50 kg'],
] as [string, Einheit, number, string][]) {
  const m = rechneMenge(menge, einheit, faktor);
  gleich(`${menge} ${einheit} × ${faktor}`, m.art === 'ok' ? m.text : m.art, soll);
}
gleich('leere Menge', rechneMenge(' ', 'g', 2).art, 'leer');
gleich('unlesbare Menge', rechneMenge('2-3', 'EL', 2).art, 'ungelesen');
// Keine abgemessene Menge weicht durch das Runden mehr als 20 % ab, keine wird 0.
for (const einheit of ['g', 'kg', 'ml', 'l', 'EL', 'TL'] as Einheit[]) {
  let schlimmste = 0;
  for (let n = 1; n <= 40000; n++) {
    const soll = n / 1000;
    const m = rechneMenge('1', einheit, soll);
    if (m.art === 'ok') schlimmste = Math.max(schlimmste, Math.abs(m.neu - soll) / soll);
  }
  gleich(`Rundung ${einheit} höchstens 20 %`, schlimmste <= 0.2 + 1e-9, true);
}

// --- 4. § 1a Abs. 2 Satz 3 KSchG: mehr als sechs Monate zählen als volles Jahr ---
for (const [jahre, soll] of [[8, 8], [7.6, 8], [7.5, 7], [7.4, 7], [0.5, 0], [0.6, 1], [0, 0], [NaN, 0]] as const) {
  gleich(`zählende Betriebsjahre ${jahre}`, zaehlendeBetriebsjahre(jahre), soll);
}

// --- 5. Quelltext ---
const ohneKommentare = (s: string) => {
  const leer = (m: string) => m.replace(/[^\n]/g, ' ');
  return s.replace(/\{\/\*[\s\S]*?\*\/\}/g, leer).replace(/\/\*[\s\S]*?\*\//g, leer).replace(/^[ \t]*\/\/.*$/gm, leer);
};
/** Komma durch Punkt ersetzen, um danach selbst zu lesen. */
const LESEN = /\.replace\((?:','|\/,\/g?), '\.'\)/;
/** JSX-Elemente eines Namens; Klammern in Attributen werden mitgezählt, damit „=>“ das Element nicht beendet. */
function elemente(s: string, name: string): { zeile: number; text: string }[] {
  const funde: { zeile: number; text: string }[] = [];
  for (const m of s.matchAll(new RegExp(`<${name}\\b`, 'g'))) {
    let tiefe = 0;
    let ende = m.index!;
    while (ende < s.length && !(s[ende] === '>' && tiefe === 0)) {
      if (s[ende] === '{') tiefe++;
      if (s[ende] === '}') tiefe--;
      ende++;
    }
    funde.push({ zeile: s.slice(0, m.index).split('\n').length, text: s.slice(m.index, ende + 1) });
  }
  return funde;
}
function pruefeQuelle(pfad: string, quelle: string): string[] {
  const s = ohneKommentare(quelle);
  const funde: string[] = [];
  const zeile = (i: number) => s.slice(0, i).split('\n').length;
  if (!(pfad in EIGENES_LESEN)) for (const m of s.matchAll(new RegExp(LESEN, 'g'))) {
    funde.push(`${pfad}:${zeile(m.index!)}: eigenes Lesen mit ${m[0]}`);
  }
  for (const e of elemente(s, 'input')) {
    const typ = /\btype="(\w+)"/.exec(e.text)?.[1] ?? 'text';
    if (typ !== 'text') continue;
    if (/\b(?:parseFloat|parseInt|parseDeutscheZahl|parseGanzeZahl|leseZahl|Number)\(/.test(e.text)) funde.push(`${pfad}:${e.zeile}: Textfeld speichert die Zahl statt des Textes`);
    if (/inputMode="(?:decimal|numeric)"/.test(e.text) && !(pfad in FREIER_TEXT)) funde.push(`${pfad}:${e.zeile}: Zahlenfeld ohne NummerEingabe`);
  }
  const felder = new Set(elemente(s, 'NummerEingabe').map(e => /\bvalue=\{(\w+)\}/.exec(e.text)?.[1]).filter(Boolean));
  for (const m of s.matchAll(/\b(parseInt|parseFloat|Number)\((\w+)\s*[,)]/g)) {
    if (felder.has(m[2])) funde.push(`${pfad}:${zeile(m.index!)}: ${m[1]}(${m[2]}) auf einem Eingabefeld`);
  }
  return funde;
}
// Selbsttest: genau die vier alten Schreibweisen fallen auf, die richtigen nicht.
const PROBE = [
  "const v = parseFloat(preis.replace(',', '.'));",
  '<input type="text" value={a.betrag} onChange={e => { setze(Number(e.target.value)); }} />',
  '<input type="text" inputMode="decimal" value={x} onChange={e => setX(e.target.value)} />',
  '<NummerEingabe value={jahre} onChange={w => setJahre(w)} />',
  'const n = parseInt(jahre, 10);',
  '<input type="range" value={n} onChange={e => setN(Number(e.target.value))} />',
  '<input type="text" value={name} onChange={e => setName(e.target.value)} />',
  'const m = parseInt(auswahl, 10); const k = parseGanzeZahl(jahre);',
  "// parseFloat(alt.replace(',', '.'))",
].join('\n');
gleich('Selbsttest der Quelltextsuche', pruefeQuelle('probe.tsx', PROBE).map(f => Number(f.split(':')[1])).sort(), [1, 2, 3, 5]);
let dateien = 0;
for (const ordner of ['components/rechner', 'lib/berechnungen']) for (const datei of readdirSync(ordner)) {
  if (!/\.tsx?$/.test(datei)) continue;
  dateien++;
  const funde = pruefeQuelle(`${ordner}/${datei}`, readFileSync(`${ordner}/${datei}`, 'utf-8'));
  if (funde.length === 0) ok++; else fehler.push(...funde);
}
for (const pfad of Object.keys(EIGENES_LESEN)) gleich(`EIGENES_LESEN ${pfad} noch nötig`, LESEN.test(readFileSync(pfad, 'utf-8')), true);
for (const pfad of Object.keys(FREIER_TEXT)) gleich(`FREIER_TEXT ${pfad} noch nötig`, /inputMode="(?:decimal|numeric)"/.test(readFileSync(pfad, 'utf-8')), true);

// --- 6. Durch die Komponente: Zustand von Hand setzen, gezeigten Text lesen ---
const echtesUseState = React.useState;
let zaehler = 0;
let gesetzt: Record<number, unknown> = {};
(React as { useState: unknown }).useState = (start: unknown) => {
  const i = zaehler++;
  const wert = typeof start === 'function' ? (start as () => unknown)() : start;
  return echtesUseState(i in gesetzt ? gesetzt[i] : wert);
};
/** `werte` nach dem Namen des Zustands, zum Beispiel { rate: '249,99' }. */
async function zeige(name: string, werte: Record<string, unknown>): Promise<string> {
  const quelle = readFileSync(`components/rechner/${name}.tsx`, 'utf-8');
  const haupt = quelle.slice(quelle.indexOf('export default function'));
  const namen = [...haupt.matchAll(/const \[(\w+)[^\]]*\]\s*=\s*useState/g)].map(m => m[1]);
  for (const n of Object.keys(werte)) if (!namen.includes(n)) throw new Error(`${name}: kein Zustand ${n}`);
  gesetzt = Object.fromEntries(Object.entries(werte).map(([n, w]) => [namen.indexOf(n), w]));
  zaehler = 0;
  const komponente = (await import(`../components/rechner/${name}.tsx`)).default as React.ComponentType;
  const html = renderToStaticMarkup(createElement(PathnameContext.Provider, { value: '/pruefung' }, createElement(komponente)));
  return html.replace(/<(style|svg)[\s\S]*?<\/\1>/g, '').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
}
const abo = (betrag: string) => ({ abos: [{ id: 'a', name: 'Netflix', betrag, aktiv: true }] });
const ANZEIGEN: [string, Record<string, unknown>, string[], string[]][] = [
  ['AboRechner', abo('9,99'), ['119,88 €', '1.198,80 €', '1 aktives Abo'], ['Noch kein Ergebnis']],
  ['AboRechner', abo(''), ['Noch kein Ergebnis', 'Betrag für Netflix'], ['Pro Jahr']],
  ['DurchschnittRechner', { werteText: '1,7; 2,3; 3,0' }, ['3 Werte erkannt: 1,7 · 2,3 · 3', '2,3333'], ['Keine Zahl']],
  ['DurchschnittRechner', { werteText: '2+; 3; 1' }, ['2 Werte erkannt', 'nicht mitgerechnet: „2+“'], []],
  ['LeasingfaktorRechner', { rate: '249,99' }, ['(249,99 ÷ 40.000) × 100 = 0,62'], ['(250 ÷']],
  ['MietpreisbremseRechner', { wohnflaeche: '72,5' }, ['(72,5 m²)'], ['73 m²']],
  ['ReichweitenRechner', { akku: '77,4' }, ['Volle Ladung (77,4 kWh)'], ['(77 kWh']],
  ['AbfindungsRechner', { betriebsjahre: '7,6' }, ['7,6 Jahre zählen als 8', '14.000'], []],
  ['AbfindungsRechner', { betriebsjahre: '0,5' }, ['Noch kein Ergebnis', 'über sechs Monate'], []],
  ['TeilzeitRechner', { urlaubstage: '27,5' }, ['Urlaubstage 27,5'], []],
  ['UrlaubstageRechner', { modus: 'resturlaub', kuendigungsDatum: '2026-09-30', bereitsGenommen: '7,5' }, ['22,5 Tage', '7,5'], []],
  ['BremswegRechner', { ansicht: 'physik', reaktionszeit: '0,75' }, ['(50÷3,6)×0,75 = 10,4 m Reaktion'], []],
  ['LieferserviceRechner', { bestellwert: '' }, ['Noch kein Ergebnis', 'Ø Bestellwert'], ['pro Jahr gespart']],
  ['KaffeeKostenRechner', { art: 'custom', customPreis: '2,75' }, ['2.007,50 €'], []],
  ['EtfSparplanRechner', { anlagedauer: '12,5' }, ['Gerechnet wird mit vollen Jahren: 12 statt 12,5'], []],
];

(async () => {
  for (const [name, werte, drin, nicht] of ANZEIGEN) {
    const text = await zeige(name, werte);
    const wie = `${name} ${JSON.stringify(werte).slice(0, 90)}`;
    for (const t of drin) gleich(`${wie} zeigt „${t}“`, text.includes(t), true);
    for (const t of nicht) gleich(`${wie} zeigt nicht „${t}“`, text.includes(t), false);
  }
  for (const f of fehler) console.error('  ✗ ' + f);
  console.log(`Zahleneingaben: ${dateien} Dateien, ${ok} Prüfungen grün, ${fehler.length} rot`);
  process.exit(fehler.length > 0 ? 1 : 0);
})();
