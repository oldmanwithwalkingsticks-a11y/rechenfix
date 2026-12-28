/**
 * Verify-Script für die Barrierefreiheits-Regeln aus CLAUDE.md (Welle 201, erweitert in Welle 202).
 *
 * Anlass: Die axe-Messung über alle 258 Seiten der Sitemap vom 02.11.2026 fand Eingabefelder ohne
 * Beschriftung auf 32 Seiten, Schalter ohne Namen, ein Auswahlfeld ohne Namen, Links im Fließtext, die
 * nur an der Farbe zu erkennen waren, und — in der Handyansicht — 475 waagerecht scrollbare Tabellen,
 * die per Tastatur nicht erreichbar waren. axe sah viele unverknüpfte <label> nicht, weil ein
 * Platzhalter wie „z. B. 75“ als Name durchgeht. Dieses Skript prüft die Regeln am Quelltext.
 *
 * Geprüft in components/ und app/ (ohne app/admin/), Kommentare ausgenommen:
 *  1. Jedes Eingabefeld (NummerEingabe, input, select, textarea; nicht checkbox, radio, hidden, submit,
 *     button, range) trägt id, aria-label oder aria-labelledby oder steht in einem <label>.
 *  2. Jedes feste htmlFor="x" hat in derselben Datei ein Element mit id="x", und jedes Feld mit fester
 *     id="x" ohne aria-label/aria-labelledby hat ein htmlFor="x" in derselben Datei.
 *  3. Jedes <div> mit overflow-x-auto trägt tabIndex (role="region" und aria-label dazu).
 *  4. Die alte Fließtext-Linkklasse „text-primary-600 dark:text-primary-400 hover:underline“ kommt nicht vor.
 *  5. Schalter (runder Knopf, der einen Zustand umkehrt) tragen role="switch" und aria-checked.
 *  6. Kein scrollbarer Bereich heißt nur „Tabelle“, und in einer Datei trägt kein fester Name zweimal
 *     role="region" (Welle 202; axe landmark-unique).
 *  7. Kein leerer Tabellenkopf <th></th> oder <th />; über einer Zeilenbeschriftung steht ein
 *     <span className="sr-only">…</span> (Welle 202; axe empty-table-header).
 *  8. Genau ein <main>, in app/layout.tsx (Welle 202; axe landmark-no-duplicate-main).
 *  9. Ein <button>, der seinen gewählten Zustand über eine bedingte Farbklasse zeigt
 *     (className={`… ${bedingung ? 'bg-…' : 'bg-…'}`}), sagt den Zustand auch Screenreadern:
 *     aria-pressed, aria-checked, aria-selected, aria-expanded oder eine role (Welle 213; WCAG 4.1.2).
 *     Ausgenommen: Knöpfe mit disabled= (die Farbe zeigt, ob der Knopf bedienbar ist) und die
 *     Einträge in AKTION_OK (Aktionen, deren Ergebnis anders angesagt wird).
 * 10. Keine feste id="x" innerhalb von .map(…): Ab zwei Einträgen stünde sie doppelt auf der Seite, und die
 *     Beschriftung des zweiten Feldes führte ins erste (Energiekosten- und Abi-Rechner bis 12/2026; WCAG 4.1.2).
 * 11. Jede feste id="x" steht in ihrer Datei nur einmal. Im Brutto-Netto-Rechner trugen „Kinder unter 25 Jahren“ und
 *     „Höhe“ des Weihnachtsgelds bis 12/2026 dieselbe id: Die Beschriftung „Höhe“ gehörte zum falschen Feld. Prüfung 2
 *     sieht das nicht, weil es zu jeder id ein htmlFor gibt. Ausnahmen mit Grund in ID_ZWEIMAL_OK.
 *
 * Die Überschriften-Hierarchie (axe heading-order) prüft die axe-Messung, nicht dieses Skript.
 *
 * Ausführen: npx tsx scripts/verify-barrierefreiheit.ts
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function tsxDateien(ordner: string): string[] {
  const aus: string[] = [];
  for (const name of readdirSync(ordner)) {
    const p = join(ordner, name);
    if (statSync(p).isDirectory()) aus.push(...tsxDateien(p));
    else if (p.endsWith('.tsx')) aus.push(p);
  }
  return aus;
}

const dateien = [...tsxDateien('components'), ...tsxDateien('app')]
  .map(p => p.replace(/\\/g, '/'))
  .filter(p => !p.startsWith('app/admin/'))
  .sort();

/** Kommentare entfernen, Zeilen erhalten (für Zeilennummern). */
function ohneKommentare(s: string): string {
  const leer = (m: string) => m.replace(/[^\n]/g, ' ');
  return s
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, leer)
    .replace(/\/\*[\s\S]*?\*\//g, leer)
    .replace(/^[ \t]*\/\/.*$/gm, leer);
}

const zeile = (s: string, i: number) => s.slice(0, i).split('\n').length;

/** Ende eines JSX-Tags ab s[i] === '<', mit verschachtelten {…} und Zeichenketten in den Attributen. */
function tagEnde(s: string, i: number): number {
  let tiefe = 0;
  let q: string | null = null;
  for (let j = i + 1; j < s.length; j++) {
    const c = s[j];
    if (q) {
      if (c === '\\') { j++; continue; }
      if (c === q) q = null;
    } else if (c === '"' || c === "'" || (c === '`' && tiefe > 0)) q = c;
    else if (c === '{') tiefe++;
    else if (c === '}') tiefe--;
    else if (c === '>' && tiefe === 0) return j;
  }
  return -1;
}

/** s[i] ist das Zeichen nach '${'; Index der schließenden '}' oder -1. */
function ausdruckEnde(s: string, i: number): number {
  let tiefe = 1;
  let q: string | null = null;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) {
      if (c === '\\') { j++; continue; }
      if (c === q) q = null;
    } else if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === '{' || c === '(') tiefe++;
    else if (c === '}' || c === ')') {
      tiefe--;
      if (tiefe === 0) return j;
    }
  }
  return -1;
}

/** Zerlegt „A ? B : C“ auf oberster Ebene; null, wenn es keine Fallunterscheidung ist. */
function ternaere(a: string): [string, string, string] | null {
  let tiefe = 0;
  let q: string | null = null;
  let frage = -1;
  for (let j = 0; j < a.length; j++) {
    const c = a[j];
    if (q) {
      if (c === q) q = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if ('([{'.includes(c)) tiefe++;
    else if (')]}'.includes(c)) tiefe--;
    else if (c === '?' && tiefe === 0 && frage < 0) {
      if (a[j + 1] === '.' || a[j + 1] === '?') continue;
      frage = j;
    } else if (c === ':' && tiefe === 0 && frage >= 0) {
      return [a.slice(0, frage).trim(), a.slice(frage + 1, j).trim(), a.slice(j + 1).trim()];
    }
  }
  return null;
}

const FARBE = /\b(?:bg|border)-[a-z]+-\d{2,3}\b/;
const ZUSTAND_ARIA = /aria-pressed|aria-checked|aria-selected|aria-expanded|\brole=/;
/** Bedingung einer Fallunterscheidung zwischen zwei Farbklassen im className, sonst null. */
function farbBedingung(attr: string): string | null {
  const cn = attr.indexOf('className={`');
  if (cn < 0) return null;
  const rest = attr.slice(cn + 'className={`'.length);
  for (const m of rest.matchAll(/\$\{/g)) {
    const ende = ausdruckEnde(rest, m.index! + 2);
    if (ende < 0) continue;
    const t = ternaere(rest.slice(m.index! + 2, ende));
    if (t && FARBE.test(t[1]) && FARBE.test(t[2]) && t[1] !== t[2]) return t[0];
  }
  return null;
}
/** Aktionen, keine Auswahl: Datei|Bedingung. */
const AKTION_OK = new Set([
  'components/ui/ErgebnisAktionen.tsx|kopiert', // Kopieren; Ergebnis steht im aria-label und in der Live-Region
]);

/** Feste ids, die in einer Datei zweimal vorkommen dürfen, weil nie beide Stellen zugleich gerendert werden: Datei|id. */
const ID_ZWEIMAL_OK = new Set([
  'components/rechner/AiExplain.tsx|fix-erklaert-panel', // Ladeanzeige oder Antwort, nie beide
]);

/** Feste ids in den Rückgaben von .map(…). Zählt nur Klammern: Anführungszeichen stehen auch in deutschem Text. */
function idsInMap(s: string): { id: string; index: number }[] {
  const aus = new Map<number, string>();
  for (const m of s.matchAll(/\.map\(/g)) {
    let tiefe = 1;
    let j = m.index! + m[0].length;
    for (; j < s.length && tiefe > 0; j++) {
      if ('([{'.includes(s[j])) tiefe++;
      else if (')]}'.includes(s[j])) tiefe--;
    }
    const block = s.slice(m.index!, j);
    for (const t of block.matchAll(/\sid="([^"]+)"/g)) aus.set(m.index! + t.index!, t[1]);
  }
  return [...aus].map(([index, id]) => ({ id, index }));
}

/** Alle Eingabefelder einer Datei: Tag, Attributtext, Position. */
function felderIn(s: string): { tag: string; attr: string; index: number }[] {
  const aus: { tag: string; attr: string; index: number }[] = [];
  for (const m of s.matchAll(/<(NummerEingabe|input|select|textarea)\b/g)) {
    const ende = tagEnde(s, m.index!);
    if (ende < 0) continue;
    aus.push({ tag: m[1], attr: s.slice(m.index! + m[0].length, ende), index: m.index! });
  }
  return aus;
}
const OHNE_NAMEN_OK = /type=["'](checkbox|radio|hidden|submit|button|range|reset|image)["']/;

type Fall = { name: string; ist: string | number; soll: string | number };
const faelle: Fall[] = [];
const unbeschriftet: string[] = [];
const forOhneZiel: string[] = [];
const idOhneLabel: string[] = [];
const scrollOhneTab: string[] = [];
const alteLinks: string[] = [];
const schalterOhneRolle: string[] = [];
const bereichOhneNamen: string[] = [];
const leereKoepfe: string[] = [];
const mains: string[] = [];
const knoepfeOhneZustand: string[] = [];
const idsMehrfach: string[] = [];
const idsDoppelt: string[] = [];
let felder = 0;
let farbKnoepfe = 0;

for (const f of dateien) {
  const s = ohneKommentare(readFileSync(f, 'utf-8'));

  const fors = new Set([...s.matchAll(/htmlFor="([^"]+)"/g)].map(m => m[1]));
  for (const { attr, index } of felderIn(s)) {
    if (OHNE_NAMEN_OK.test(attr)) continue;
    felder++;
    if (/aria-label=|aria-labelledby=/.test(attr)) continue;
    const festeId = attr.match(/\bid="([^"]+)"/);
    if (festeId) {
      if (!fors.has(festeId[1])) idOhneLabel.push(`${f}:${zeile(s, index)} (${festeId[1]})`);
      continue;
    }
    if (/\bid=/.test(attr)) continue;
    const vor = s.slice(0, index);
    if (vor.lastIndexOf('<label') > vor.lastIndexOf('</label>')) continue;
    unbeschriftet.push(`${f}:${zeile(s, index)}`);
  }

  const ids = new Set([...s.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  for (const m of s.matchAll(/htmlFor="([^"]+)"/g)) {
    if (!ids.has(m[1])) forOhneZiel.push(`${f}:${zeile(s, m.index!)} (${m[1]})`);
  }

  for (const m of s.matchAll(/<div\s+className=(?:"[^"]*\boverflow-x-auto\b[^"]*"|\{`[^`]*\boverflow-x-auto\b[^`]*`\})([^>]*)>/g)) {
    if (!/tabIndex=/.test(m[1])) scrollOhneTab.push(`${f}:${zeile(s, m.index!)}`);
  }

  for (const m of s.matchAll(/text-primary-600 dark:text-primary-400 hover:underline/g)) {
    alteLinks.push(`${f}:${zeile(s, m.index!)}`);
  }

  for (const m of s.matchAll(/<button\b((?:[^>{]|\{(?:[^{}]|\{[^{}]*\})*\})*)>/g)) {
    const attr = m[1];
    if (!/rounded-full/.test(attr) || !/set\w+\(!\w+\)/.test(attr)) continue;
    if (!/role="switch"/.test(attr) || !/aria-checked=/.test(attr)) schalterOhneRolle.push(`${f}:${zeile(s, m.index!)}`);
  }

  for (const m of s.matchAll(/aria-label=(?:"Tabelle"|\{[^}]*'Tabelle'[^}]*\})/g)) {
    bereichOhneNamen.push(`${f}:${zeile(s, m.index!)}`);
  }
  const bereichsNamen = new Map<string, number>();
  for (const m of s.matchAll(/role="region"\s+aria-label="([^"]+)"/g)) {
    bereichsNamen.set(m[1], (bereichsNamen.get(m[1]) ?? 0) + 1);
  }
  for (const [name, n] of bereichsNamen) if (n > 1) bereichOhneNamen.push(`${f} (${n}× „${name}“)`);

  for (const m of s.matchAll(/<th\b/g)) {
    const ende = tagEnde(s, m.index!);
    if (ende < 0) continue;
    const selbstschliessend = s[ende - 1] === '/';
    const leer = /^\s*<\/th>/.test(s.slice(ende + 1));
    if (selbstschliessend || leer) leereKoepfe.push(`${f}:${zeile(s, m.index!)}`);
  }

  for (const { id, index } of idsInMap(s)) idsMehrfach.push(`${f}:${zeile(s, index)} (${id})`);

  const stellen = new Map<string, number[]>();
  for (const m of s.matchAll(/\sid="([^"]+)"/g)) stellen.set(m[1], [...(stellen.get(m[1]) ?? []), zeile(s, m.index!)]);
  for (const [id, z] of stellen) if (z.length > 1 && !ID_ZWEIMAL_OK.has(`${f}|${id}`)) idsDoppelt.push(`${f}:${z.join(' und ')} (${id})`);

  for (const m of s.matchAll(/<main\b/g)) mains.push(`${f}:${zeile(s, m.index!)}`);

  for (const m of s.matchAll(/<button\b/g)) {
    const ende = tagEnde(s, m.index!);
    if (ende < 0) continue;
    const attr = s.slice(m.index! + 7, ende);
    const bedingung = farbBedingung(attr);
    if (bedingung === null) continue;
    farbKnoepfe++;
    if (ZUSTAND_ARIA.test(attr) || /\bdisabled=/.test(attr) || AKTION_OK.has(`${f}|${bedingung}`)) continue;
    knoepfeOhneZustand.push(`${f}:${zeile(s, m.index!)} (${bedingung.replace(/\s+/g, ' ').slice(0, 40)})`);
  }
}

const liste = (a: string[]) => (a.length ? ': ' + a.slice(0, 12).join(', ') + (a.length > 12 ? ` … (+${a.length - 12})` : '') : '');
faelle.push({ name: `Eingabefelder mit Beschriftung (${felder} Felder)${liste(unbeschriftet)}`, ist: unbeschriftet.length, soll: 0 });
faelle.push({ name: `htmlFor zeigt auf eine id in derselben Datei${liste(forOhneZiel)}`, ist: forOhneZiel.length, soll: 0 });
faelle.push({ name: `Feld mit fester id hat ein label htmlFor oder aria-label${liste(idOhneLabel)}`, ist: idOhneLabel.length, soll: 0 });
faelle.push({ name: `scrollbare Bereiche (overflow-x-auto) per Tastatur erreichbar${liste(scrollOhneTab)}`, ist: scrollOhneTab.length, soll: 0 });
faelle.push({ name: `Links im Fließtext unterstrichen (keine hover:underline-Fließtextklasse)${liste(alteLinks)}`, ist: alteLinks.length, soll: 0 });
faelle.push({ name: `Schalter mit role="switch" und aria-checked${liste(schalterOhneRolle)}`, ist: schalterOhneRolle.length, soll: 0 });
faelle.push({ name: `scrollbare Bereiche mit eigenem Namen (nicht „Tabelle“, in einer Datei nicht doppelt)${liste(bereichOhneNamen)}`, ist: bereichOhneNamen.length, soll: 0 });
faelle.push({ name: `Tabellenköpfe nicht leer${liste(leereKoepfe)}`, ist: leereKoepfe.length, soll: 0 });
const mainOk = mains.length === 1 && mains[0].startsWith('app/layout.tsx:');
faelle.push({ name: 'genau ein <main>', ist: mainOk ? 'app/layout.tsx' : mains.join(', ') || 'keins', soll: 'app/layout.tsx' });
faelle.push({ name: `Knöpfe mit Farbe für den gewählten Zustand sagen ihn auch an (aria-pressed u. a.; ${farbKnoepfe} Knöpfe mit bedingter Farbklasse)${liste(knoepfeOhneZustand)}`, ist: knoepfeOhneZustand.length, soll: 0 });
faelle.push({ name: `keine feste id in Listen (.map)${liste(idsMehrfach)}`, ist: idsMehrfach.length, soll: 0 });
faelle.push({ name: `jede feste id nur einmal je Datei${liste(idsDoppelt)}`, ist: idsDoppelt.length, soll: 0 });

let ok = 0;
for (const f of faelle) {
  const gruen = f.ist === f.soll;
  if (gruen) ok++;
  console.log(`${gruen ? '✓' : '✗'} ${f.name}: ist ${f.ist}, soll ${f.soll}`);
}
console.log(`\nBarrierefreiheit: ${ok}/${faelle.length} grün`);
process.exit(ok === faelle.length ? 0 : 1);
