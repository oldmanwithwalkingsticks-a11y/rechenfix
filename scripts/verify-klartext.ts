/**
 * verify-klartext.ts — keine Auszeichnung in Texten, die die Seite als reinen Text ausgibt.
 *
 * Anlass (Nachprüfung der Welle 256, 28.12.2026): In der letzten FAQ des Minijob-Rechners stand wörtlich
 * „[Brutto-Netto-Rechner](/finanzen/brutto-netto-rechner)“ auf der Seite, dazu seit Längerem Sternchen in vier FAQ-Antworten
 * des Arbeitslosengeld-, Zugewinnausgleich- und Binär-Rechners. Die Seite wandelt dort nichts um, und im FAQ-Schema für
 * Suchmaschinen stand dasselbe.
 *
 * Was die Seite umwandelt:
 *  - `html` im Baustein `text` (lib/rechner-config): HTML. Fett ist <strong>, ein Link <a href="…">.
 *  - `einleitung` einer Kategorie: Markdown-Links, sonst nichts.
 *  - Alle anderen Felder sind reiner Text: FAQ, Tabellen, Kacheln, Schritte, Fazit, Checklisten, Infoboxen, Titel, Quellen.
 *
 * Geprüft wird:
 *  1. Selbsttest der Regeln an Beispielen.
 *  2. Rechner und Kategorien aus lib/rechner-config, das Änderungsprotokoll und der Ausblick, die Nutzerwünsche und die
 *     Kopfdaten der Blogartikel, jedes Textfeld einzeln und mit eingesetzten Werten.
 *  3. Quelltext unter app/ und components/: sichtbarer JSX-Text, die FAQ, die direkt in Seiten und Komponenten stehen, und
 *     HTML-Zeichen wie &ldquo; in Zeichenketten. JSX löst sie nur im Text und in Attributen auf, in Zeichenketten nicht.
 *
 * Ausführen: npx tsx scripts/verify-klartext.ts   (läuft mit npm run verify:alle)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { kategorien, rechner } from '../lib/rechner-config';
import { AENDERUNGEN, AUSBLICK } from '../lib/aenderungen';
import { FEEDBACK_LOG } from '../lib/feedback-log';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};

// text = reiner Text, html = Feld `html`, links = `einleitung`, jsx = Text im Quelltext (JSX löst &uuml; selbst auf)
type Art = 'text' | 'html' | 'links' | 'jsx';
const REGELN: { name: string; muster: RegExp; gilt: Art[] }[] = [
  { name: 'Sternchen', muster: /\*\*[^*\n]+\*\*|(?<![\w*])\*[^\s*][^*\n]*[^\s*]\*(?![\w*])/, gilt: ['text', 'html', 'links', 'jsx'] },
  { name: 'Markdown-Link', muster: /\[[^\]\n]+\]\((?:\/|#|https?:|mailto:)[^)\s]*\)/, gilt: ['text', 'html', 'jsx'] },
  { name: 'Backticks', muster: /`[^`\n]+`/, gilt: ['text', 'html', 'links', 'jsx'] },
  { name: 'Markdown-Überschrift', muster: /^#{1,6} /m, gilt: ['text', 'html', 'links', 'jsx'] },
  { name: 'HTML-Tag', muster: /<\/?[a-z][a-z0-9]*(?:\s[^<>]*)?\/?>/i, gilt: ['text', 'links'] },
  { name: 'HTML-Zeichen', muster: /&(?:[a-z]{2,8}|#\d{2,5});/i, gilt: ['text', 'links'] },
];
const funde = (text: string, art: Art = 'text') =>
  REGELN.filter((r) => r.gilt.includes(art) && r.muster.test(text)).map((r) => r.name);

// 1. Selbsttest
const SELBSTTEST: [string, Art, string[]][] = [
  ['Ein **Bit** ist die kleinste Einheit.', 'text', ['Sternchen']],
  ['Das gilt *nur* für Eltern.', 'text', ['Sternchen']],
  ['zeigt der [Brutto-Netto-Rechner](/finanzen/brutto-netto-rechner).', 'text', ['Markdown-Link']],
  ['Siehe [Gesetz](https://www.gesetze-im-internet.de/).', 'html', ['Markdown-Link']],
  ['Siehe [Gesetz](https://www.gesetze-im-internet.de/).', 'links', []],
  ['Die Funktion `sin` rechnet im Bogenmaß.', 'text', ['Backticks']],
  ['## Überschrift', 'text', ['Markdown-Überschrift']],
  ['Das ist <strong>wichtig</strong>.', 'text', ['HTML-Tag']],
  ['Das ist <strong>wichtig</strong>.', 'html', []],
  ['3 &nbsp;km', 'text', ['HTML-Zeichen']],
  ['Gl&uuml;ck und **mehr**', 'jsx', ['Sternchen']],
  ['3 * 4 * 5 = 60, also a * b und 2*3*4', 'text', []],
  ['* Ohne Gewähr. Alle Werte 2026*', 'text', []],
  ['Intervall [0; 1] (siehe oben), Liste [1](2)', 'text', []],
  ['x < 5 und y > 3, bei 5 < x', 'text', []],
  ['Müller & Söhne; Soll & Haben', 'text', []],
  ['Platz #1 und #hashtag', 'text', []],
];
for (const [text, art, soll] of SELBSTTEST) gleich(`Selbsttest „${text}“ (${art})`, funde(text, art), soll);

// 2. Daten: jedes Textfeld einzeln, mit eingesetzten Werten
let felder = 0;
function pruefeText(wo: string, text: string, art: Art = 'text') {
  felder++;
  const f = funde(text, art);
  if (f.length === 0) return;
  const regel = REGELN.find((r) => r.name === f[0])!;
  const treffer = regel.muster.exec(text)!;
  fehler.push(`${wo}: ${f.join(', ')} in reinem Text: „${text.slice(Math.max(0, treffer.index - 25), treffer.index + 60)}“`);
}
// Adressen, Kennungen und Schalter, die niemand als Text sieht
const KEIN_TEXT = new Set(['slug', 'kategorieSlug', 'url', 'href', 'typ', 'variante', 'art', 'programId', 'context', 'variant', 'icon', 'datum', 'letzteAktualisierung', 'id']);
function laufe(wo: string, wert: unknown, feld = ''): void {
  if (typeof wert === 'string') {
    if (!KEIN_TEXT.has(feld)) pruefeText(wo, wert, feld === 'html' ? 'html' : feld === 'einleitung' ? 'links' : 'text');
  } else if (Array.isArray(wert)) {
    wert.forEach((w, i) => laufe(`${wo}[${i}]`, w, feld));
  } else if (wert && typeof wert === 'object') {
    for (const [k, w] of Object.entries(wert)) laufe(`${wo}.${k}`, w, k);
  }
}

// 3. Quelltext: sichtbarer JSX-Text und FAQ direkt in Seiten und Komponenten
let jsxTexte = 0;
function quelltexte(ordner: string): string[] {
  return readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const pfad = join(ordner, e.name);
    if (e.isDirectory()) return pfad === join('app', 'api') ? [] : quelltexte(pfad);
    return e.name.endsWith('.tsx') ? [pfad] : [];
  });
}
function pruefeQuelltext(datei: string) {
  const quelle = ts.createSourceFile(datei, readFileSync(datei, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const wo = (n: ts.Node) => `${datei.replace(/\\/g, '/')}:${quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
  // Feste Teile eines Textes; eingesetzte Werte zählen als ein Zeichen, damit ein Link um sie herum auffällt.
  const alsText = (n: ts.Expression): string | null => {
    if (ts.isStringLiteralLike(n)) return n.text;
    if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => 'x' + s.literal.text).join('');
    return null;
  };
  const faqWert = (n: ts.Node) => ts.isPropertyAssignment(n.parent) && ['frage', 'antwort'].includes(n.parent.name.getText());
  const gehe = (n: ts.Node) => {
    if (ts.isJsxText(n) && n.text.trim()) {
      jsxTexte++;
      pruefeText(wo(n), n.text.trim(), 'jsx');
    }
    const faq = ts.isPropertyAssignment(n) && ts.isIdentifier(n.name) && ['frage', 'antwort'].includes(n.name.text);
    if (faq) {
      const t = alsText(n.initializer);
      if (t !== null) pruefeText(wo(n), t);
    } else if ((ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) && !ts.isJsxAttribute(n.parent) && !faqWert(n)) {
      const zeichen = REGELN.find((r) => r.name === 'HTML-Zeichen')!.muster.exec(alsText(n)!);
      if (zeichen) fehler.push(`${wo(n)}: ${zeichen[0]} in einer Zeichenkette steht wörtlich auf der Seite`);
    }
    ts.forEachChild(n, gehe);
  };
  gehe(quelle);
}

(async () => {
  for (const r of rechner) laufe(r.slug, r);
  for (const k of kategorien) laufe(`Kategorie ${k.slug}`, k);
  AENDERUNGEN.forEach((a) => laufe(`Änderung ${a.datum}`, a));
  AUSBLICK.forEach((a, i) => laufe(`Ausblick ${i + 1}`, a));
  FEEDBACK_LOG.forEach((a, i) => laufe(`Nutzerwunsch ${i + 1}`, a));
  let artikel = 0;
  for (const e of readdirSync(join('app', 'blog'), { withFileTypes: true })) {
    const meta = join('app', 'blog', e.name, 'meta.ts');
    if (!e.isDirectory() || !existsSync(meta)) continue;
    artikel++;
    laufe(`Blog ${e.name}`, (await import(pathToFileURL(meta).href)).artikel);
  }
  for (const d of [...quelltexte('app'), ...quelltexte('components')]) pruefeQuelltext(d);
  // Läuft die Prüfung ins Leere (Feld umbenannt, Ordner verschoben), soll sie nicht grün sein.
  gleich('Umfang: alle Rechner, Artikel und Seitentexte gelesen', [rechner.length > 200, artikel > 20, felder > 20000, jsxTexte > 5000], [true, true, true, true]);
  for (const f of fehler) console.error('  ✗ ' + f);
  console.log(`Klartext: ${felder} Textfelder und ${ok} Prüfungen grün, ${fehler.length} rot`);
  process.exit(fehler.length > 0 ? 1 : 0);
})();
