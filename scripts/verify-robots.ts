/**
 * verify-robots.ts — robots.txt sperrt die Vorabdaten von Next.js und keine Seite.
 *
 * ANLASS (Search Console, abgelesen am 17.12.2026): Von 5.720 Abrufen des Googlebots in 90 Tagen
 * gingen 44 % auf Adressen mit `?_rsc=` (Vorabdaten, die der Next.js-Router für jeden sichtbaren
 * Link lädt) und nur 8 % auf HTML; 127 Seiten, darunter alle Blogartikel, hatte Google nie
 * abgerufen. app/robots.ts sperrt seitdem `/*?_rsc=` und `/*&_rsc=`. Eine Sperre in robots.txt
 * wirkt still: Trifft eine spätere Regel versehentlich Seiten, meldet das weder der Build noch
 * die Seite selbst, nur Wochen später die Search Console.
 *
 * GEPRÜFT:
 *   (1) Selbsttest des Regelabgleichs an den Beispielen aus Googles Spezifikation
 *       (developers.google.com/crawling/docs/robots-txt/robots-txt-spec, Abschnitte „URL matching
 *       based on path values“ und „Order of precedence for rules“): `*` steht für beliebige
 *       Zeichen, `$` am Ende für das Ende der Adresse, sonst gilt die Regel als Anfang der
 *       Adresse; es gewinnt die längste passende Regel, bei gleicher Länge die erlaubende.
 *   (2) Die Regeln aus app/robots.ts für `*`: genau allow `/` und disallow `/*?_rsc=`, `/*&_rsc=`.
 *   (3) Vorabdaten-Adressen gesperrt, darunter zwei echte aus der Crawling-Statistik.
 *   (4) Jede Adresse der Sitemap (app/sitemap.ts) erlaubt, dazu Skripte und Bilder unter /_next/,
 *       die Google zum Rendern braucht.
 *
 * Aufruf: npx tsx scripts/verify-robots.ts   (läuft mit npm run verify:alle)
 */
import robots from '../app/robots';
import sitemap from '../app/sitemap';

type Fall = { name: string; ist: string | number | boolean; soll: string | number | boolean };
const faelle: Fall[] = [];
const fall = (name: string, ist: Fall['ist'], soll: Fall['soll']) => faelle.push({ name, ist, soll });

type Regel = { erlaubt: boolean; muster: string };

function passt(muster: string, pfad: string): boolean {
  const ende = muster.endsWith('$');
  const kern = ende ? muster.slice(0, -1) : muster;
  const teile = kern.split('*').map((t) => t.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + teile.join('.*') + (ende ? '$' : '')).test(pfad);
}

/** Googles Vorrang: längste passende Regel; bei gleicher Länge die erlaubende. Keine Regel = erlaubt. */
function erlaubt(regeln: Regel[], pfad: string): boolean {
  let laenge = -1;
  let ergebnis = true;
  for (const r of regeln) {
    if (!r.muster || !passt(r.muster, pfad)) continue;
    const l = r.muster.length;
    if (l > laenge || (l === laenge && r.erlaubt)) {
      laenge = l;
      ergebnis = r.erlaubt;
    }
  }
  return ergebnis;
}

const R = (erlaubend: string[], sperrend: string[]): Regel[] => [
  ...erlaubend.map((muster) => ({ erlaubt: true, muster })),
  ...sperrend.map((muster) => ({ erlaubt: false, muster })),
];

// ── (1) Selbsttest an Googles Beispielen ──────────────────────────────────────
// „Passt“-Beispiele: Regel als Sperre, passt = gesperrt.
const passtBeispiele: [string, string, boolean][] = [
  ['/fish', '/fish', true],
  ['/fish', '/fish.html', true],
  ['/fish', '/fish/salmon.html', true],
  ['/fish', '/fishheads', true],
  ['/fish', '/fish.php?id=anything', true],
  ['/fish', '/Fish.asp', false],
  ['/fish', '/catfish', false],
  ['/fish', '/?id=fish', false],
  ['/*.php$', '/filename.php', true],
  ['/*.php$', '/folder/filename.php', true],
  ['/*.php$', '/filename.php?parameters', false],
  ['/*.php$', '/filename.php/', false],
  ['/fish*.php', '/fish.php', true],
  ['/fish*.php', '/fishheads/catfish.php?parameters', true],
  ['/fish*.php', '/Fish.PHP', false],
];
for (const [muster, pfad, gesperrt] of passtBeispiele) {
  fall(`Selbsttest: disallow ${muster} gegen ${pfad}`, !erlaubt(R([], [muster]), pfad), gesperrt);
}
// Vorrang-Beispiele aus der Spezifikation.
fall('Selbsttest: allow /p, disallow / → /page erlaubt', erlaubt(R(['/p'], ['/']), '/page'), true);
fall('Selbsttest: allow /folder, disallow /folder → /folder/page erlaubt', erlaubt(R(['/folder'], ['/folder']), '/folder/page'), true);
fall('Selbsttest: allow /page, disallow /*.htm → /page.htm gesperrt', erlaubt(R(['/page'], ['/*.htm']), '/page.htm'), false);
fall('Selbsttest: allow /$, disallow / → / erlaubt', erlaubt(R(['/$'], ['/']), '/'), true);
fall('Selbsttest: allow /$, disallow / → /page.htm gesperrt', erlaubt(R(['/$'], ['/']), '/page.htm'), false);

// ── (2) Regeln aus app/robots.ts ──────────────────────────────────────────────
const liste = (w: string | string[] | undefined): string[] => (w === undefined ? [] : Array.isArray(w) ? w : [w]);
const cfg = robots();
const regelBloecke = Array.isArray(cfg.rules) ? cfg.rules : [cfg.rules];
const fuerAlle = regelBloecke.filter((b) => liste(b.userAgent).includes('*'));
fall('robots.ts: genau ein Regelblock für *', fuerAlle.length, 1);
const block = fuerAlle[0] ?? { allow: [], disallow: [] };
const erlaubend = liste(block.allow);
const sperrend = liste(block.disallow);
fall('robots.ts: allow', erlaubend.join(' '), '/');
fall('robots.ts: disallow', sperrend.join(' '), '/*?_rsc= /*&_rsc=');
fall('robots.ts: Sitemap', liste(cfg.sitemap).join(' '), 'https://www.rechenfix.de/sitemap.xml');
const regeln = R(erlaubend, sperrend);

// ── (3) Vorabdaten gesperrt ───────────────────────────────────────────────────
for (const pfad of [
  '/finanzen/erbschaftsteuer-rechner?_rsc=3PYz-vAwabVY05kx', // Crawling-Statistik 17.12.2026
  '/kochen?_rsc=EMBq3R-FRuZY0pck', // Crawling-Statistik 17.12.2026
  '/?_rsc=abc12',
  '/blog/woher-der-bmi-kommt?_rsc=abc12',
  '/alltag/prozentrechner?x=1&_rsc=abc12',
]) {
  fall(`gesperrt: ${pfad}`, erlaubt(regeln, pfad), false);
}

// ── (4) Seiten und Render-Dateien erlaubt ─────────────────────────────────────
for (const pfad of [
  '/',
  '/ki-rechner',
  '/blog',
  '/blog/warum-brueckentage-keinen-urlaubstag-sparen',
  '/_next/static/chunks/main-app.js',
  '/_next/static/css/app.css',
  '/blog/brueckentage-titelbild.png',
  '/alltag/prozentrechner?wert=17',
]) {
  fall(`erlaubt: ${pfad}`, erlaubt(regeln, pfad), true);
}

async function main() {
  const eintraege = await sitemap();
  fall('Sitemap: mindestens 250 Adressen gelesen', eintraege.length >= 250, true);
  const fremd: string[] = [];
  const gesperrt: string[] = [];
  for (const e of eintraege) {
    const u = new URL(e.url);
    if (u.origin !== 'https://www.rechenfix.de') fremd.push(e.url);
    const pfad = u.pathname + u.search;
    if (!erlaubt(regeln, pfad)) gesperrt.push(pfad);
  }
  fall(`Sitemap: alle ${eintraege.length} Adressen mit https://www.rechenfix.de${fremd.length ? ': ' + fremd.join(', ') : ''}`, fremd.length, 0);
  fall(`Sitemap: keine der ${eintraege.length} Adressen gesperrt${gesperrt.length ? ': ' + gesperrt.slice(0, 5).join(', ') : ''}`, gesperrt.length, 0);

  let ok = 0;
  for (const f of faelle) {
    const gruen = f.ist === f.soll;
    if (gruen) ok++;
    console.log(`${gruen ? '✓' : '✗'} ${f.name}: ist ${f.ist}, soll ${f.soll}`);
  }
  console.log(`\nrobots.txt: ${ok}/${faelle.length} grün`);
  process.exit(ok === faelle.length ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
