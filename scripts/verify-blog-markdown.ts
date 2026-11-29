/**
 * verify-blog-markdown.ts — Markdown-Fallen in den Blogartikeln, die der Build nicht meldet.
 *
 * ANLASS (Vorbereitung von Blogartikel 22, 29.11.2026): Im gebauten Artikel standen zwei Sätze
 * als nummerierte Liste. Eine Zeile, die mit „1. “ beginnt, beginnt nach CommonMark auch mitten
 * in einem Absatz eine Liste: Aus „… seit dem⏎1. Januar 1900 in Kraft …“ wird ein Listenpunkt
 * „Januar 1900 in Kraft …“ mit der Ziffer 1 davor. Dieselbe Falle war schon live, drei Stellen im
 * Artikel zum Bankjahr und eine im Artikel zu Steuerklasse 3, jeweils seit der Veröffentlichung.
 * Andere Zahlen als 1 beginnen mitten im Absatz keine Liste; „20. September“ am Zeilenanfang ist
 * harmlos. Ein Bindestrich, Stern oder Plus mit Leerzeichen am Zeilenanfang beginnt dagegen
 * immer eine Aufzählung.
 *
 * Außerdem rendert das Blog keine Markdown-Tabellen (kein remark-gfm in next.config.mjs): Zeilen
 * mit „|“ am Anfang erscheinen als Rohtext. Artikel 22 hatte im Entwurf vier solche Tabellen.
 *
 * GEPRÜFT wird jede app/blog/<slug>/page.mdx, Zeile für Zeile:
 *   (1) „1. “ oder „1) “ am Zeilenanfang direkt nach einer Textzeile
 *   (2) „- “, „* “ oder „+ “ am Zeilenanfang direkt nach einer Textzeile
 *   (3) „|“ am Zeilenanfang
 * Textzeile heißt: nicht leer, beginnt nicht mit „<“, „{“, „#“, „>“, „|“ oder einem Listenzeichen,
 * und liegt nicht in einem JSX-Ausdruck über mehrere Zeilen (zum Beispiel <Quellen eintraege={[…]}).
 * Eine gewollte Liste steht nach einer Leerzeile und fällt deshalb nicht auf.
 *
 * SELBSTTEST vor dem Scan an Beispielen im Speicher: Jede Regel muss ihr Beispiel finden, eine
 * Liste nach einer Leerzeile und eine Zahl größer 1 am Zeilenanfang dürfen nichts finden.
 *
 * Aufruf: npx tsx scripts/verify-blog-markdown.ts   (läuft mit npm run verify:alle)
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

type Fall = { name: string; ist: string | number | boolean; soll: string | number | boolean };
const faelle: Fall[] = [];
const fall = (name: string, ist: Fall['ist'], soll: Fall['soll']) => faelle.push({ name, ist, soll });

const LISTE_EINS = /^1[.)] /;
const LISTE_ZEICHEN = /^[-*+] /;
const TABELLE = /^\|/;

function istTextzeile(z: string): boolean {
  if (!z.trim()) return false;
  if (/^[<{#>|]/.test(z)) return false;
  if (LISTE_EINS.test(z) || LISTE_ZEICHEN.test(z) || /^\d+[.)] /.test(z)) return false;
  if (/^\s/.test(z)) return false;
  return true;
}

function funde(text: string): string[] {
  const zeilen = text.split(/\r?\n/);
  const ergebnis: string[] = [];
  let tiefe = 0; // offene geschweifte Klammern eines JSX-Ausdrucks über mehrere Zeilen
  zeilen.forEach((z, i) => {
    const imAusdruck = tiefe > 0;
    if (!imAusdruck) {
      const vorher = i > 0 ? zeilen[i - 1] : '';
      if (LISTE_EINS.test(z) && istTextzeile(vorher)) ergebnis.push(`${i + 1}: Liste mit 1 mitten im Absatz`);
      if (LISTE_ZEICHEN.test(z) && istTextzeile(vorher)) ergebnis.push(`${i + 1}: Aufzählung mitten im Absatz`);
      if (TABELLE.test(z)) ergebnis.push(`${i + 1}: Markdown-Tabelle`);
    }
    if (imAusdruck || /^[<{]/.test(z)) {
      for (const c of z) {
        if (c === '{') tiefe++;
        else if (c === '}') tiefe = Math.max(0, tiefe - 1);
      }
    }
  });
  return ergebnis;
}

// ── Selbsttest ──────────────────────────────────────────────────────────────
const zahl = (t: string) => funde(t).length;
fall('Selbsttest: „1. Januar“ nach Textzeile', zahl('Sie ist seit dem\n1. Januar 1900 in Kraft.'), 1);
fall('Selbsttest: „1) “ nach Textzeile', zahl('Erstens kommt\n1) etwas.'), 1);
fall('Selbsttest: Bindestrich nach Textzeile', zahl('Drei Punkte:\n- erstens'), 1);
fall('Selbsttest: Tabelle', zahl('| a | b |\n|---|---|'), 2);
fall('Selbsttest: Liste nach Leerzeile bleibt still', zahl('Drei Punkte:\n\n1. erstens\n2. zweitens\n- drittens'), 0);
fall('Selbsttest: „20. September“ am Zeilenanfang bleibt still', zahl('mit dem Weltkindertag am\n20. September in Thüringen.'), 0);
fall('Selbsttest: „1. “ in JSX-Ausdruck bleibt still', zahl('<Quellen eintraege={[\n  {\n1. Januar\n  },\n]} />'), 0);
fall('Selbsttest: Zeilenumbruch mit „am 1. Januar“ bleibt still', zahl('Sie ist seit\ndem 1. Januar 1900 in Kraft.'), 0);

// ── Scan aller Artikel ──────────────────────────────────────────────────────
const BLOG = join('app', 'blog');
const artikel = readdirSync(BLOG, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(BLOG, d.name, 'page.mdx')))
  .map((d) => join(BLOG, d.name, 'page.mdx'))
  .sort();
fall('Artikel gefunden (mindestens 20)', artikel.length >= 20, true);
const alleFunde: string[] = [];
for (const datei of artikel) {
  for (const f of funde(readFileSync(datei, 'utf-8'))) alleFunde.push(`${datei}:${f}`);
}
fall(`Scan über ${artikel.length} Artikel${alleFunde.length ? ': ' + alleFunde.join('; ') : ''}`, alleFunde.length, 0);

let ok = 0;
for (const f of faelle) {
  const gruen = f.ist === f.soll;
  if (gruen) ok++;
  console.log(`${gruen ? '✓' : '✗'} ${f.name}: ist ${f.ist}, soll ${f.soll}`);
}
console.log(`\nBlog-Markdown: ${ok}/${faelle.length} grün`);
process.exit(ok === faelle.length ? 0 : 1);
