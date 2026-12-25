/**
 * Wächter für die Anzeigentexte in components/AffiliateBox.tsx.
 *
 * Anlass (24.12.2026): Beim Abgleich mit den Seiten der Partner stimmten viele Texte nicht mehr. Tagesgeld „ohne
 * Mindesteinlage“ (verlangt werden 1.000 €), Kfz-Versicherung „bis zu 850 €“ (steht bei CHECK24 beim Strom), Handytarife
 * „ab 5 €/Monat“ (gibt es dort nicht), Berufsunfähigkeit „Note 1,1“ (alter Test), Rechtsschutz „übernimmt Anwalts- und
 * Gerichtskosten bei Scheidung“ (versichert ist nur eine Beratung). Zahlen und Urteile ändern sich beim Partner, ohne
 * dass es hier jemand merkt. Deshalb sagt ein Anzeigentext nur, was der Partner anbietet.
 *
 * Prüfungen:
 *   1. Wortlaut: keine Ziffer und kein Wort aus VERBOTEN in tagline und CONTEXT_TEXTS; höchstens 160 Zeichen.
 *      Selbsttest: Jeder Satz aus ALTE_TEXTE muss anschlagen.
 *   2. Pflichtteile: Rechtsschutz-Texte nennen die Grenze des Schutzes (PFLICHTTEILE).
 *   3. Platzierungen: Jede <AffiliateBox> und jeder affiliate-Eintrag hat einen eigenen Text in CONTEXT_TEXTS. Kein Text
 *      und kein Deeplink ohne Platzierung, sonst veralten sie ungesehen.
 *   4. Ziele: CHECK24 nur auf den vier vereinbarten Seiten, keine Adresse aus TOTE_ZIELE, die Programme aus OHNE_ZIEL
 *      ohne Deeplink.
 *   5. Darstellung: Der Text steht in beiden Varianten genau einmal da und trägt keine Klasse, die ihn auf dem Handy
 *      ausblendet oder abschneidet.
 *
 * Ob die Zielseiten noch erreichbar sind, prüft scripts/pruefe-affiliate-ziele.ts (braucht Netz, deshalb nicht hier).
 *
 * Aufruf: npx tsx scripts/verify-affiliate-texte.ts (läuft in npm run verify:alle)
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { AffiliateBox, AFFILIATE_PROGRAMS, CONTEXT_TEXTS, CONTEXT_DEEPLINKS, type ProgramId } from '../components/AffiliateBox';

const ROOT = join(__dirname, '..');
const MAX_LAENGE = 160;

const VERBOTEN: [string, RegExp][] = [
  ['Zahl', /\d/],
  ['Betrag oder Prozentsatz', /€|%|\bEuro\b|Prozent/],
  ['Preisaussage', /günstig|billig|preiswert|niedrige|kostenlos|gratis|unverbindlich|Bonus/i],
  ['Ersparnis', /\b(sparen|spart|senken|senkt)\b/i],
  ['Testurteil', /Testsieger|Warentest|Finanztest|Focus Money|ausgezeichnet|fairst|\bNote\b/i],
  ['Versprechen', /garantiert|Garantie|Bestpreis|Maximum|optimal|perfekt|verhindert|übernimmt|automatisch|einfachste/i],
  ['Tempo', /Minuten|in unter|sofort|schnell/i],
];

/** Sätze, die bis zum 24.12.2026 in den Anzeigen standen. Schlägt einer nicht an, ist das Muster kaputt. */
const ALTE_TEXTE = [
  'Stromtarife vergleichen und bis zu 500 € pro Jahr sparen.',
  'Kfz-Versicherung für Ihr E-Auto vergleichen — oft günstiger als für Verbrenner.',
  'WISO Steuer führt die Günstigerprüfung automatisch durch und holt das Maximum für Familien heraus.',
  'Nebeneinkünfte korrekt in der Steuererklärung angeben — WISO Steuer verhindert Steuernachzahlungen.',
  'Rechtsschutzversicherung mit Familienrecht? KS Auxilia übernimmt Anwalts- und Gerichtskosten bei Scheidung.',
  'Kredite vergleichen — niedrige Zinsen, schnelle Auszahlung, kostenlos.',
  'Risikolebensversicherung von CosmosDirekt — mehrfach Testsieger bei Stiftung Warentest, zum Schutz Ihrer Familie.',
  'Unfallversicherung: Weltweiter Schutz — fairster Schadenregulierer laut Focus Money.',
  'Zählen Sie die Tage — und sichern Sie sich jetzt Ihr Hotel zum Bestpreis bei hotel.de.',
  'Vielfach ausgezeichneter Versicherungsschutz für Reise, Gesundheit und Vorsorge',
  'Gas- und Heizstromtarife vergleichen und Heizkosten senken.',
];

const PFLICHTTEILE: [ProgramId, string[], RegExp][] = [
  ['ks-auxilia', ['rechtsschutz', 'kuendigung', 'abfindung', 'bussgeld'], /künftige.*nicht/],
  ['ks-auxilia', ['urlaubstage', 'ueberstunden', 'mietpreisbremse'], /künftige.*Wartezeit/],
  ['ks-auxilia', ['scheidung', 'zugewinn', 'ehegattenunterhalt', 'unterhalt'], /Beratung.*nicht das ganze Verfahren/],
  ['wiso', ['erbschaft', 'schenkungssteuer'], /nicht enthalten/],
  ['cosmosdirekt', ['altersvorsorge', 'sparplan', 'einmalanlage', 'juniorSparplan'], /Rentenversicherung.*schwanken/],
];

const CHECK24_SEITEN = new Set(['/', '/stromanbieter-wechseln/', '/gasvergleich/', '/kfz-versicherung/', '/kredit/']);
/** Am 24.12.2026 mit 404 gemessen. */
const TOTE_ZIELE = ['https://www.check24.net/strom/', 'https://www.check24.net/gas/', 'https://kreditvergleich.smava.de/'];
/** Einfacher Awin-Link: Awin leitet auf die Einstiegsseite, die der Partner dafür vorgesehen hat. */
const OHNE_ZIEL: ProgramId[] = ['smava', 'ks-auxilia'];

const fehler: string[] = [];
let faelle = 0;
const pruefe = (gut: boolean, meldung: string) => { faelle += 1; if (!gut) fehler.push(meldung); };
const programme = Object.keys(AFFILIATE_PROGRAMS) as ProgramId[];
const kontexte = (p: ProgramId) => Object.keys(CONTEXT_TEXTS[p] ?? {});
const treffer = (t: string) => VERBOTEN.filter(([, re]) => re.test(t)).map(([name]) => name);

// 1. Wortlaut
for (const t of ALTE_TEXTE) pruefe(treffer(t).length > 0, `Selbsttest: kein Muster trifft „${t}“`);
for (const p of programme) {
  const texte: [string, string][] = [
    ['tagline', AFFILIATE_PROGRAMS[p].tagline],
    ...kontexte(p).map((k): [string, string] => [k, CONTEXT_TEXTS[p]![k]]),
  ];
  for (const [k, t] of texte) {
    const art = treffer(t);
    pruefe(art.length === 0, `Wortlaut: ${p}/${k} — ${art.join(', ')}: „${t}“`);
    pruefe(t.length <= MAX_LAENGE, `Wortlaut: ${p}/${k} — ${t.length} Zeichen (höchstens ${MAX_LAENGE})`);
  }
}

// 2. Pflichtteile
for (const [p, ks, re] of PFLICHTTEILE) {
  for (const k of ks) {
    const t = CONTEXT_TEXTS[p]?.[k] ?? '';
    pruefe(re.test(t), `Pflichtteil: ${p}/${k} — ${re} fehlt in „${t}“`);
  }
}

// 3. Platzierungen
function dateien(dir: string, endung: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const pfad = join(dir, e);
    if (statSync(pfad).isDirectory()) return dateien(pfad, endung);
    return e.endsWith(endung) ? [pfad] : [];
  });
}
const benutzt = new Set<string>();
let platzierungen = 0;
function platziert(p: string | undefined, ks: string[], ort: string) {
  platzierungen += 1;
  if (!p || !(p in AFFILIATE_PROGRAMS)) { pruefe(false, `Platzierung: ${ort} — unbekanntes Programm „${p ?? ''}“`); return; }
  if (ks.length === 0) { pruefe(false, `Platzierung: ${ort} — ${p} ohne Kontext`); return; }
  for (const k of ks) {
    benutzt.add(`${p}/${k}`);
    pruefe(kontexte(p as ProgramId).includes(k), `Platzierung: ${ort} — kein eigener Text für ${p}/${k} in CONTEXT_TEXTS`);
  }
}
const ort = (datei: string, src: string, i: number) => `${relative(ROOT, datei).replace(/\\/g, '/')}:${src.slice(0, i).split('\n').length}`;
for (const datei of [...dateien(join(ROOT, 'components'), '.tsx'), ...dateien(join(ROOT, 'app'), '.tsx')]) {
  if (datei.endsWith(join('components', 'AffiliateBox.tsx'))) continue;
  const src = readFileSync(datei, 'utf8');
  for (const m of src.matchAll(/<AffiliateBox\b([\s\S]*?)\/>/g)) {
    if (/programId=\{/.test(m[1])) continue; // gibt config.affiliate weiter, siehe unten
    const fest = /context="([^"]+)"/.exec(m[1])?.[1];
    const wahl = /context=\{([^}]*)\}/.exec(m[1])?.[1] ?? '';
    const ks = fest ? [fest] : [...wahl.matchAll(/[?:]\s*'([^']+)'/g)].map((x) => x[1]);
    platziert(/programId="([^"]+)"/.exec(m[1])?.[1], ks, ort(datei, src, m.index ?? 0));
  }
}
for (const datei of dateien(join(ROOT, 'lib', 'rechner-config'), '.ts').filter((d) => !d.endsWith('client-data.ts'))) {
  const src = readFileSync(datei, 'utf8');
  for (const m of src.matchAll(/\{\s*programId:\s*'([^']+)'([^}]*)\}/g)) {
    const k = /context:\s*'([^']+)'/.exec(m[2])?.[1];
    platziert(m[1], k ? [k] : [], ort(datei, src, m.index ?? 0));
  }
}
for (const p of programme) {
  for (const k of kontexte(p)) pruefe(benutzt.has(`${p}/${k}`), `Ungenutzt: Text ${p}/${k} steht in keiner Platzierung`);
  for (const k of Object.keys(CONTEXT_DEEPLINKS[p] ?? {})) {
    if (k !== 'default') pruefe(kontexte(p).includes(k), `Ungenutzt: Deeplink ${p}/${k} ohne Text`);
  }
}

// 4. Ziele
for (const p of programme) {
  for (const z of [AFFILIATE_PROGRAMS[p].deeplink, ...Object.values(CONTEXT_DEEPLINKS[p] ?? {})]) {
    if (!z) continue;
    pruefe(!TOTE_ZIELE.includes(z), `Ziel: ${p} — ${z} liefert 404`);
    if (p === 'check24') {
      const u = new URL(z);
      pruefe(u.host === 'www.check24.net' && CHECK24_SEITEN.has(u.pathname), `Ziel: check24 — ${z} ist keine der vereinbarten Seiten`);
    }
  }
}

for (const p of OHNE_ZIEL) {
  pruefe(!AFFILIATE_PROGRAMS[p].deeplink && !CONTEXT_DEEPLINKS[p], `Ziel: ${p} — steht in OHNE_ZIEL, hat aber einen Deeplink`);
}

// 5. Darstellung
const text = (h: string) => h.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
for (const p of programme) {
  for (const k of kontexte(p)) {
    for (const variant of ['full', 'compact'] as const) {
      const html = renderToStaticMarkup(createElement(PathnameContext.Provider, { value: '/pruefung' },
        createElement(AffiliateBox, { programId: p, context: k, variant })));
      const m = [...html.matchAll(/<(p|span) class="([^"]*)">([^<]*)<\/\1>/g)].filter((x) => text(x[3]) === CONTEXT_TEXTS[p]![k]);
      const klassen = m[0]?.[2].split(/\s+/) ?? [];
      const verdeckt = klassen.filter((c) => c === 'hidden' || c === 'truncate' || c === 'sr-only' || c.endsWith(':hidden') || c.startsWith('line-clamp'));
      pruefe(m.length === 1 && verdeckt.length === 0,
        `Darstellung: ${p}/${k}, ${variant} — Text ${m.length}-mal gefunden${verdeckt.length ? `, Klasse ${verdeckt.join(' ')}` : ''}`);
    }
  }
}

if (fehler.length) {
  for (const f of fehler) console.error(`✗ ${f}`);
  console.error(`\nAnzeigentexte: ${faelle - fehler.length}/${faelle} — ${fehler.length} rot`);
  process.exit(1);
}
const texte = programme.reduce((n, p) => n + kontexte(p).length, 0);
console.log(`Anzeigentexte: ${faelle}/${faelle} grün (${programme.length} Programme, ${texte} Texte, ${platzierungen} Platzierungen)`);
