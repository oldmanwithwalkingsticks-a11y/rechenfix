/**
 * Verify-Script für Rechenwege: Eine Eingabe steht dort so, wie mit ihr gerechnet wird.
 *
 * Anlass (Karolas Abnahme vom 22.12.2026, Befund A1): Der E-Auto-Ladekosten-Rechner zeigte bei 21,5 kWh
 * „22 kWh × 0,65 € = 13,98 €“. Das Ergebnis stimmte, die gezeigte Rechnung nicht. Dasselbe Muster stand
 * in über zwanzig Rechnern; bei einem 15,6-Zoll-Bildschirm las man „16 Zoll × 2,54 = 39,6 cm“.
 *
 * 1. formatEingabe (lib/zahlenformat.ts) rundet Eingaben nicht.
 * 2. In components/rechner/ läuft auf keiner Zeile mit × oder ÷ eine Eingabe (const nX = … parseDeutscheZahl …)
 *    durch einen eigenen Formatierer der Komponente (fmt0, f0, eur …) oder durch Math.round und toFixed.
 *    Dafür gibt es formatEingabe. Der Seitenverhältnis-Rechner machte so aus 2,35:1 „1.920 × 1 ÷ 2“.
 *
 * Zwischenergebnisse dürfen gerundet sein; ob eine Kette mit ihnen aufgeht, prüft Karola im Browser.
 *
 * Ausführen: npx tsx scripts/verify-rechenweg.ts
 */

import { readFileSync, readdirSync } from 'node:fs';
import { formatEingabe } from '../lib/zahlenformat';

type Fall = { name: string; ist: string | number; soll: string | number };
const faelle: Fall[] = [
  { name: '21,5 bleibt 21,5', ist: formatEingabe(21.5), soll: '21,5' },
  { name: 'ganze Zahl ohne Nachkommastellen, mit Tausenderpunkt', ist: formatEingabe(1500), soll: '1.500' },
  { name: 'Preis mit drei Stellen', ist: formatEingabe(0.295, 2), soll: '0,295' },
  { name: 'Preis wird auf zwei Stellen aufgefüllt', ist: formatEingabe(0.3, 2), soll: '0,30' },
  { name: 'Differenz ohne Rechenrest (80 − 20,1)', ist: formatEingabe(80 - 20.1), soll: '59,9' },
];

/** Kommentare entfernen, Zeilen erhalten. */
function ohneKommentare(s: string): string {
  const leer = (m: string) => m.replace(/[^\n]/g, ' ');
  return s
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, leer)
    .replace(/\/\*[\s\S]*?\*\//g, leer)
    .replace(/^[ \t]*\/\/.*$/gm, leer);
}

/** Fundstellen „Zeile: Aufruf“ in einem Quelltext. */
function gerundeteEingaben(quelle: string): string[] {
  const s = ohneKommentare(quelle);
  const formatierer = new Set([...s.matchAll(/const (\w+) = \(\w+[^)]*\)[^=\n]*=>[^;]*?(?:FractionDigits|Math\.round|toFixed)/g)].map(m => m[1]));
  const eingaben = new Set([...s.matchAll(/const (n[A-Z]\w*)\s*=[^;\n]*parseDeutscheZahl/g)].map(m => m[1]));
  const funde: string[] = [];
  s.split('\n').forEach((zeile, i) => {
    if (!/[×÷]/.test(zeile)) return;
    for (const m of zeile.matchAll(/\b(\w+)\(([^()]*)\)/g)) {
      if (!formatierer.has(m[1]) && m[1] !== 'round') continue;
      const namen = m[2].split(',')[0].match(/[A-Za-z_]\w*/g) ?? [];
      if (namen.length > 0 && namen.every(n => eingaben.has(n))) funde.push(`${i + 1}: ${m[0]}`);
    }
    for (const m of zeile.matchAll(/\b(\w+)\.toFixed\(\d*\)/g)) {
      if (eingaben.has(m[1])) funde.push(`${i + 1}: ${m[0]}`);
    }
  });
  return funde;
}

const PROBE = [
  "const nKwh = parseDeutscheZahl(kwh);",
  "const fmt0 = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 0 });",
  '<p>{fmt0(nKwh)} kWh × 2 = {fmt0(ergebnis.x)}</p>',
  '<p>{formatEingabe(nKwh)} kWh × 2 = {fmt0(ergebnis.x)}</p>',
  '<p>{fmt0(nKwh)} kWh</p>',
  'formel: `${Math.round(nKwh)} × 2`,',
  'formel: `${nKwh.toFixed(1)} ÷ 2`,',
].join('\n');
faelle.push({ name: 'Selbsttest: die Suche findet genau die drei gerundeten Eingaben', ist: gerundeteEingaben(PROBE).join(' | '), soll: '3: fmt0(nKwh) | 6: round(nKwh) | 7: nKwh.toFixed(1)' });

const ordner = 'components/rechner';
const dateien = readdirSync(ordner).filter(f => f.endsWith('.tsx')).sort();
const funde = dateien.flatMap(f => gerundeteEingaben(readFileSync(`${ordner}/${f}`, 'utf-8')).map(x => `${f}:${x}`));
faelle.push({ name: `keine gerundete Eingabe im Rechenweg (${dateien.length} Rechner)${funde.length ? ': ' + funde.slice(0, 12).join(', ') : ''}`, ist: funde.length, soll: 0 });

let ok = 0;
for (const f of faelle) {
  const gruen = f.ist === f.soll;
  if (gruen) ok++;
  console.log(`${gruen ? '✓' : '✗'} ${f.name}: ist ${f.ist}, soll ${f.soll}`);
}
console.log(`\nRechenwege: ${ok}/${faelle.length} grün`);
process.exit(ok === faelle.length ? 0 : 1);
