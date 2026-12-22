/**
 * verify-reichweitenmessung.ts — die Zählung der Seitenaufrufe greift nicht auf das Endgerät zu,
 * und die Datenschutzerklärung beschreibt genau diese Zählung.
 *
 * ANLASS (22.12.2026): BGH, Urteil vom 17.12.2026, I ZR 5/26, Rn. 79 f.: § 25 TDDDG gilt auch für
 * Informationen ohne Personenbezug. Bis Welle 225 stand in Abschnitt 6 der Datenschutzerklärung die
 * gegenteilige Begründung, und das Skript von Vercel las bei jedem Aufruf den lokalen Speicher.
 * Niemand hatte das Skript ausgeführt; „cookielos“ galt als Beleg.
 *
 * GEPRÜFT:
 *   (1) Selbsttest der Attrappen: Ein Zugriff auf Speicher, Cookies, Referrer oder Browserdaten wird
 *       bemerkt.
 *   (2) meldeSeitenaufruf() läuft gegen diese Attrappen: kein Zugriff, genau eine Meldung, ihr Inhalt
 *       allein die Adresse, ohne Cookies und ohne Referer-Kopfzeile.
 *   (3) messadresse(): fester Eingang ohne oder bei unlesbarer Konfiguration, eigener Pfad mit
 *       Konfiguration, nie eine fremde Adresse.
 *   (4) components/Reichweitenmessung.tsx und lib/reichweite.ts nennen im Code keine der
 *       Schnittstellen, die auf das Endgerät zugreifen; das Layout bindet die Komponente ein.
 *   (5) app/datenschutz/page.tsx: Die alte Begründung ist weg, die Beschreibung der Meldung steht da.
 *
 * Aufruf: npx tsx scripts/verify-reichweitenmessung.ts   (läuft mit npm run verify:alle)
 */
import { readFileSync } from 'node:fs';
import { MESSADRESSE_FEST, meldeSeitenaufruf, messadresse } from '../lib/reichweite';

type Wert = string | number | boolean;
const faelle: { name: string; ist: Wert; soll: Wert }[] = [];
const fall = (name: string, ist: Wert, soll: Wert) => faelle.push({ name, ist, soll });

// ── Attrappen: Jeder Zugriff wird festgehalten ──────────────────────────────
const zugriffe: string[] = [];
const falle = (name: string): object =>
  new Proxy({}, { get: (_ziel, feld) => { zugriffe.push(`${name}.${String(feld)}`); return undefined; } });
const GERAET = ['localStorage', 'sessionStorage', 'indexedDB', 'caches', 'navigator', 'document', 'screen', 'location', 'history', 'performance', 'window'];
for (const name of GERAET) {
  Object.defineProperty(globalThis, name, { configurable: true, get: () => { zugriffe.push(name); return falle(name); } });
}

const global = globalThis as unknown as Record<string, Record<string, unknown>>;
void global.localStorage.getItem;
void global.document.referrer;
fall('Selbsttest: Zugriffe werden bemerkt', zugriffe.join(' '), 'localStorage localStorage.getItem document document.referrer');
zugriffe.length = 0;

// ── Meldung ─────────────────────────────────────────────────────────────────
const meldungen: { adresse: string; optionen: RequestInit }[] = [];
globalThis.fetch = ((adresse: string, optionen: RequestInit) => {
  meldungen.push({ adresse, optionen });
  return Promise.reject(new Error('Netz weg'));
}) as unknown as typeof fetch;

meldeSeitenaufruf('/finanzen/brutto-netto-rechner', MESSADRESSE_FEST);
fall('Zugriffe auf das Endgerät', zugriffe.join(' '), '');
fall('Zahl der Meldungen', meldungen.length, 1);
fall('Ziel', meldungen[0].adresse, '/_vercel/insights/view');
fall('Inhalt', String(meldungen[0].optionen.body), '{"o":"https://www.rechenfix.de/finanzen/brutto-netto-rechner"}');
fall('Methode', String(meldungen[0].optionen.method), 'POST');
fall('ohne Cookies', String(meldungen[0].optionen.credentials), 'omit');
fall('ohne Referer', String(meldungen[0].optionen.referrerPolicy), 'no-referrer');
fall('Kopfzeilen', JSON.stringify(meldungen[0].optionen.headers), '{"Content-Type":"application/json"}');

// ── Messadresse ─────────────────────────────────────────────────────────────
const konfig = (viewEndpoint: unknown) => JSON.stringify({ analytics: { viewEndpoint } });
fall('keine Konfiguration', messadresse(undefined), MESSADRESSE_FEST);
fall('leere Konfiguration', messadresse(''), MESSADRESSE_FEST);
fall('unlesbar', messadresse('{kaputt'), MESSADRESSE_FEST);
fall('ohne analytics', messadresse('{"speedInsights":{}}'), MESSADRESSE_FEST);
fall('null', messadresse('null'), MESSADRESSE_FEST);
fall('eigener Pfad (Form vom 22.12.2026)', messadresse(konfig('7d1bdb1de8ab3460/view')), '/7d1bdb1de8ab3460/view');
fall('eigener Pfad mit Schrägstrich', messadresse(konfig('/7d1bdb1de8ab3460/view')), '/7d1bdb1de8ab3460/view');
fall('fremde Adresse', messadresse(konfig('https://example.com/view')), MESSADRESSE_FEST);
fall('fremde Adresse ohne Protokoll', messadresse(konfig('//example.com/view')), MESSADRESSE_FEST);
fall('kein Text', messadresse(konfig(5)), MESSADRESSE_FEST);

// ── Quelltext ───────────────────────────────────────────────────────────────
const lies = (pfad: string) => readFileSync(pfad, 'utf8');
const ohneKommentare = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const VERBOTEN = /localStorage|sessionStorage|indexedDB|cookie|(?<!no-)referrer(?!Policy)|navigator|userAgent|matchMedia|\bscreen\b|location|innerWidth|devicePixelRatio|useSearchParams/gi;
for (const datei of ['lib/reichweite.ts', 'components/Reichweitenmessung.tsx']) {
  fall(`${datei}: Schnittstellen zum Endgerät`, (ohneKommentare(lies(datei)).match(VERBOTEN) ?? []).join(' '), '');
}
fall('Layout bindet die Zählung ein', (lies('app/layout.tsx').match(/<Reichweitenmessung \/>/g) ?? []).length, 1);

// ── Datenschutzerklärung ────────────────────────────────────────────────────
const text = ohneKommentare(lies('app/datenschutz/page.tsx')).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
for (const alt of ['ist eine Einwilligung nach § 25 TDDDG nicht erforderlich', 'cookielos', 'Verweildauer']) {
  fall(`Datenschutz ohne „${alt}“`, text.includes(alt), false);
}
for (const neu of [
  'Diese Meldung enthält nur die Adresse der aufgerufenen Seite, ohne Suchparameter.',
  'Es speichert nichts auf Ihrem Gerät und liest dort nichts aus',
]) {
  fall(`Datenschutz mit „${neu.slice(0, 48)}…“`, text.includes(neu), true);
}

const rot = faelle.filter((f) => f.ist !== f.soll);
for (const f of rot) console.error(`✗ ${f.name}\n    Soll: ${f.soll}\n    Ist:  ${f.ist}`);
if (rot.length > 0) {
  console.error(`verify-reichweitenmessung: ${rot.length} von ${faelle.length} Fällen rot`);
  process.exit(1);
}
console.log(`verify-reichweitenmessung: ${faelle.length}/${faelle.length} Fälle grün`);
