#!/usr/bin/env node
// Pre-Deploy-Lint: Zum sichtbaren Stand-Datum jeder Rechtsseite steht eine Zeile in
// docs/rechtstexte/aenderungshistorie.md
//
// ANLASS (30.11.2026): Welle 220 (6df6411, Blogartikel 22) hat /ki-transparenz geändert —
// Stand-Datum „26. September 2026" → „30. November 2026", „Kling AI 4.0" in der
// Generatortabelle — in einem Inhalts-Commit ohne recht:-Präfix und ohne Zeile in der
// Änderungshistorie. check-ki-generatoren.mjs hat die Nennung erzwungen; die Zeile hat
// nichts erzwungen. Gefunden hat es Susanne Recht im Tageslauf vom 30.11.2026 (Fund 2).
// Dieselbe Klasse wie b0d0072, 54f0b11 und 8692dae, die in der Vollprüfung Q4/2026
// nachgetragen wurden. Die Historie sagt im eigenen Kopf: Lücken zwischen Commits und
// Protokoll bedeuten, dass am Verfahren vorbei geändert wurde.
//
// REGEL: Wer einen der Rechtstexte aus SEITEN ändert und dabei das Stand-Datum rückt,
// macht einen eigenen Commit mit recht:-Präfix und trägt in die erste Tabelle der Historie
// eine Zeile ein: Datum = Stand-Datum (TT.MM.JJJJ), Seite = Pfad in Backticks.
//
// WAS GEPRÜFT WIRD: je Seite das sichtbare Stand-Datum, gegen die Zeilen der ERSTEN
// Tabelle mit dem Kopf KOPF. Die Datei hat weitere Tabellen mit demselben Kopf
// (Quartalsabgleiche); eine Zeile dort zählt nicht. Tagesgenaues Stand-Datum: eine Zeile
// mit genau diesem Datum und dieser Seite. Nur Monat und Jahr (die Nutzungsbedingungen
// tragen „Oktober 2026"): eine Zeile dieser Seite aus diesem Monat.
// Das Stand-Datum ist entweder die Konstante STAND = '…' (KI-Transparenz) oder der Text
// „Stand: <Datum>" — je genau ein Vorkommen, sonst keine Aussage (Exit 2): Ein Guard, der
// bei einem umgebauten Seitenkopf still durchläuft, prüft nichts mehr.
//
// WAS NICHT GEPRÜFT WIRD: Änderungen, die das Stand-Datum nicht rücken (etwa „nur
// Darstellung", Welle 201). Die findet weiter der Quartalsabgleich mit
// git log --grep='^recht:' und Susannes Tageslauf.
//
// SELBSTTEST vor jedem echten Lauf, an Texten im Speicher (nicht an der echten Historie,
// damit er nicht von deren Inhalt abhängt):
//   (1) passende Zeile in der ersten Tabelle            → nicht gemeldet
//   (2) keine Zeile der Seite                           → gemeldet
//   (3) Zeile derselben Seite, anderer Tag im Monat     → gemeldet
//   (4) passende Zeile nur in der zweiten Tabelle       → gemeldet
//   (5) passende Zeile mit anderer Seite                → gemeldet
//   (6) Monatsdatum, Zeile derselben Seite im Monat     → nicht gemeldet
//   (7) Monatsdatum, Zeile nur im Vormonat              → gemeldet
//   (8) Stand-Datum aus „Stand: 6. September 2026"      → 06.09.2026
//   (9) Stand-Datum aus STAND = '30. November 2026'     → 30.11.2026
//  (10) Stand-Datum aus „Stand: Oktober 2026"           → Monat 10.2026
//  (11) zwei Stand-Daten auf einer Seite                → keine Aussage
//
// Exit 0: alle Stand-Daten haben eine Zeile. Exit 1: mindestens eine fehlt.
// Exit 2: Selbsttest gescheitert oder Eingabe nicht auswertbar — keine Aussage.
//
// Aufruf: node scripts/check-rechtstexte-stand.mjs

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RED = '\x1b[31m', GREEN = '\x1b[32m', RESET = '\x1b[0m';

const HISTORIE = 'docs/rechtstexte/aenderungshistorie.md';
const KOPF = '| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |';
const SEITEN = [
  { seite: '/impressum', datei: 'app/impressum/page.tsx' },
  { seite: '/datenschutz', datei: 'app/datenschutz/page.tsx' },
  { seite: '/nutzungsbedingungen', datei: 'app/nutzungsbedingungen/page.tsx' },
  { seite: '/barrierefreiheit', datei: 'app/barrierefreiheit/page.tsx' },
  { seite: '/ki-transparenz', datei: 'app/ki-transparenz/page.tsx' },
];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
  'September', 'Oktober', 'November', 'Dezember'];
const MONAT_MUSTER = MONATE.join('|');

class KeineAussage extends Error {}

function keineAussage(text) {
  console.error(`${RED}✗ check-rechtstexte-stand: ${text}${RESET}`);
  process.exit(2);
}

const zwei = (n) => String(n).padStart(2, '0');

/** Stand-Datum einer Seite: { tag: 'TT.MM.JJJJ' } oder { monat: 'MM.JJJJ' }, dazu der Wortlaut. */
function standDatum(quelltext) {
  const funde = [];
  const konstante = /const STAND = '([^']*)'/g;
  for (const m of quelltext.matchAll(konstante)) funde.push(m[1]);
  const sichtbar = new RegExp(`Stand:\\s+((?:\\d{1,2}\\.\\s+)?(?:${MONAT_MUSTER})\\s+\\d{4})`, 'g');
  for (const m of quelltext.matchAll(sichtbar)) funde.push(m[1]);
  if (funde.length !== 1) {
    throw new KeineAussage(`${funde.length} Stand-Daten gefunden, erwartet genau eines` +
      (funde.length ? ` (${funde.join(' | ')})` : ''));
  }
  const wortlaut = funde[0].replace(/\s+/g, ' ').trim();
  const m = wortlaut.match(new RegExp(`^(?:(\\d{1,2})\\. )?(${MONAT_MUSTER}) (\\d{4})$`));
  if (!m) throw new KeineAussage(`Stand-Datum nicht lesbar: „${wortlaut}"`);
  const monat = zwei(MONATE.indexOf(m[2]) + 1);
  if (m[1]) return { tag: `${zwei(m[1])}.${monat}.${m[3]}`, wortlaut };
  return { monat: `${monat}.${m[3]}`, wortlaut };
}

/** Zeilen der ersten Tabelle mit dem Kopf KOPF: [{ datum, seiten: [...] }]. */
function ersteTabelle(historie) {
  const zeilen = historie.split('\n');
  const k = zeilen.indexOf(KOPF);
  if (k < 0) throw new KeineAussage(`Tabellenkopf nicht gefunden: ${KOPF}`);
  if (!/^\|[-| ]+\|$/.test(zeilen[k + 1] ?? '')) {
    throw new KeineAussage('unter dem Tabellenkopf steht keine Trennzeile');
  }
  const eintraege = [];
  for (let i = k + 2; i < zeilen.length && zeilen[i].startsWith('|'); i++) {
    const zellen = zeilen[i].split('|');
    const datum = (zellen[1] ?? '').trim();
    const seiten = (zellen[2] ?? '').split(',').map((s) => s.replace(/`/g, '').trim()).filter(Boolean);
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(datum)) {
      throw new KeineAussage(`Zeile ${i + 1} der Historie hat kein Datum TT.MM.JJJJ: „${datum}"`);
    }
    eintraege.push({ datum, seiten });
  }
  if (eintraege.length === 0) throw new KeineAussage('erste Tabelle der Historie ist leer');
  return eintraege;
}

function hatZeile(stand, seite, eintraege) {
  return eintraege.some((e) => e.seiten.includes(seite) &&
    (stand.tag ? e.datum === stand.tag : e.datum.endsWith(`.${stand.monat}`)));
}

// --- Selbsttest ---
function selbsttest() {
  const tabelle = (zeilen) => [KOPF, '|---|---|---|---|---|---|', ...zeilen].join('\n');
  const zeile = (datum, seite) => `| ${datum} | \`${seite}\` | Text | A | Beleg | \`abc1234\` |`;
  const zweite = (zeilen) => `${tabelle([zeile('01.01.2026', '/impressum')])}\n\nText\n\n${tabelle(zeilen)}\n`;
  const tag = { tag: '30.11.2026' };
  const monat = { monat: '10.2026' };
  const faelle = [
    ['(1) passende Zeile', hatZeile(tag, '/ki-transparenz', ersteTabelle(tabelle([zeile('26.11.2026', '/barrierefreiheit'), zeile('30.11.2026', '/ki-transparenz')]))), true],
    ['(2) keine Zeile der Seite', hatZeile(tag, '/ki-transparenz', ersteTabelle(tabelle([zeile('30.11.2026', '/datenschutz')]))), false],
    ['(3) anderer Tag im Monat', hatZeile(tag, '/ki-transparenz', ersteTabelle(tabelle([zeile('29.11.2026', '/ki-transparenz')]))), false],
    ['(4) nur in der zweiten Tabelle', hatZeile(tag, '/ki-transparenz', ersteTabelle(zweite([zeile('30.11.2026', '/ki-transparenz')]))), false],
    ['(5) andere Seite', hatZeile(tag, '/ki-transparenz', ersteTabelle(tabelle([zeile('30.11.2026', '/barrierefreiheit')]))), false],
    ['(6) Monat, Zeile im Monat', hatZeile(monat, '/nutzungsbedingungen', ersteTabelle(tabelle([zeile('02.10.2026', '/nutzungsbedingungen')]))), true],
    ['(7) Monat, Zeile im Vormonat', hatZeile(monat, '/nutzungsbedingungen', ersteTabelle(tabelle([zeile('30.09.2026', '/nutzungsbedingungen')]))), false],
    ['(8) Stand: 6. September 2026', standDatum('<p className="x">Stand: 6. September 2026</p>').tag, '06.09.2026'],
    ['(9) STAND-Konstante', standDatum("const STAND = '30. November 2026';\n<p>Stand: {STAND}</p>").tag, '30.11.2026'],
    ['(10) Stand: Oktober 2026', standDatum('<p>Stand: Oktober 2026</p>').monat, '10.2026'],
  ];
  let zweiStaende;
  try {
    standDatum('<p>Stand: 1. Mai 2026</p><p>Stand: 2. Mai 2026</p>');
    zweiStaende = 'ausgewertet';
  } catch (e) {
    zweiStaende = e instanceof KeineAussage ? 'keine Aussage' : `Fehler: ${e.message}`;
  }
  faelle.push(['(11) zwei Stand-Daten', zweiStaende, 'keine Aussage']);
  for (const [name, ist, soll] of faelle) {
    if (ist !== soll) keineAussage(`Selbsttest gescheitert, keine Aussage: ${name} — erwartet ${soll}, ergab ${ist}`);
  }
  return faelle.length;
}

let anzahlFaelle;
try {
  anzahlFaelle = selbsttest();
} catch (e) {
  keineAussage(`Selbsttest gescheitert, keine Aussage: ${e.message}`);
}

// --- Echter Lauf ---
let eintraege;
try {
  eintraege = ersteTabelle(readFileSync(join(ROOT, HISTORIE), 'utf8'));
} catch (e) {
  keineAussage(`${HISTORIE}: ${e.message}`);
}

const fehlt = [];
const geprueft = [];
for (const { seite, datei } of SEITEN) {
  let stand;
  try {
    stand = standDatum(readFileSync(join(ROOT, datei), 'utf8'));
  } catch (e) {
    keineAussage(`${datei}: ${e.message}`);
  }
  geprueft.push(`${seite} ${stand.tag ?? stand.monat}`);
  if (!hatZeile(stand, seite, eintraege)) fehlt.push({ seite, stand });
}

if (fehlt.length) {
  const bloecke = fehlt.map(({ seite, stand }) =>
    `${seite}: Stand „${stand.wortlaut}" ohne Zeile in ${HISTORIE}\n` +
    `    erwartet in der ersten Tabelle: Datum ${stand.tag ?? `aus dem Monat ${stand.monat}`}, Seite \`${seite}\`\n` +
    '    → Änderung als eigener Commit mit recht:-Präfix und Zeile in der Historie (CLAUDE.md, CI-Hooks)');
  console.error(`${RED}✗ check-rechtstexte-stand: ${bloecke.join('\n  ')}${RESET}`);
  process.exit(1);
}
console.log(`${GREEN}✓ check-rechtstexte-stand: ${SEITEN.length} Rechtsseiten, jedes Stand-Datum hat eine Zeile ` +
  `in der Historie (${geprueft.join(', ')}); Selbsttest ${anzahlFaelle}/${anzahlFaelle}${RESET}`);
