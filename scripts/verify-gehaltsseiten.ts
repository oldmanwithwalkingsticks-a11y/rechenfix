/**
 * verify-gehaltsseiten.ts — die Seiten 2.000 bis 5.000 € brutto, „Mindestlohn netto“ und die Brutto-Netto-Tabelle.
 *
 * Anlass (Bestandsprüfung vom 29.12.2026): In den Tabellen stimmte alles bis auf Steuerklasse 2, die ohne Kind gerechnet war. In
 * den Texten darunter standen zwanzig falsche Stellen: getippte Beträge, die der Tabelle widersprachen, Jahresverdienste mit
 * Sonderzahlungen neben Monatsverdiensten ohne, ein Freibetrag von 398 statt 378 €, Gehälter und Mieten ohne Quelle, sogar eine
 * interne Notiz. Kein Prüfskript las diese Seiten.
 *
 * Geprüft wird:
 *  1. Netto je Steuerklasse gegen Sollwerte aus einer eigenen Referenzrechnung (Python, Lohnsteuer nach dem Programmablaufplan).
 *     Je Rechenjahr ein Block: Fehlt er nach dem Jahreswechsel, ist das Skript rot.
 *  2. Vergleichswerte: Verteilung vollständig, Anteile von Hand nachgerechnet, Berufe und Mieten plausibel.
 *  3. Aussagen: Sätze wie „In München wäre das Geld vorher aufgebraucht“ stimmen nur, solange die Rechnung sie trägt.
 *  4. Seiten gerendert: Tabelle, Beschriftungen, Länge der Beschreibung, keine Altlasten, keine zusammenstoßenden Zahlen.
 *  5. Quelltext: Kein Euro-Betrag ist getippt, außer den hier aufgeführten Eingaben und gesetzlichen Stufen.
 *
 * Ausführen: npx tsx scripts/verify-gehaltsseiten.ts   (läuft mit npm run verify:alle)
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import * as g from '../lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, KONSUMAUSGABEN, NEBENKOSTEN_QM, STAEDTE, verdienstAnDerStelle } from '../lib/berechnungen/verdienststatistik';
import { TERMINE } from '../lib/termine';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};
const wahr = (name: string, bedingung: boolean) => gleich(name, bedingung, true);
const cent = (v: number) => Math.round(v * 100) / 100;

const STUFEN = [2000, 2500, 3000, 3500, 4000, 5000] as const;
const KLASSEN = [1, 2, 3, 4, 5, 6] as const;

// 1. Netto: Steuerklassen 1 bis 6 (2 mit einem Kind), dann Klasse 3 mit Kind und Klasse 1 in Sachsen
const SOLL: Record<number, Record<number, number[]>> = {
  2026: {
    2000: [1476.84, 1558.75, 1565.0, 1476.84, 1267.0, 1222.67, 1577.0, 1469.25],
    2500: [1768.92, 1868.75, 1956.25, 1768.92, 1490.59, 1446.25, 1971.25, 1759.67],
    3000: [2054.42, 2162.09, 2312.17, 2054.42, 1721.84, 1682.5, 2327.17, 2043.5],
    3500: [2333.25, 2448.75, 2628.59, 2333.25, 1959.42, 1916.42, 2645.25, 2320.84],
    4000: [2605.5, 2728.67, 2928.17, 2605.5, 2185.09, 2140.75, 2946.34, 2591.59],
    5000: [3130.09, 3268.25, 3510.67, 3130.09, 2632.17, 2587.92, 3532.84, 3113.59],
  },
};
const soll = SOLL[g.RECHENJAHR];
wahr(`Sollwerte für ${g.RECHENJAHR} sind hinterlegt`, soll !== undefined);
for (const b of STUFEN) {
  const ist = [...KLASSEN.map((k) => g.gehalt(b, k, g.kinderInTabelle(k)).nettoMonat), g.gehalt(b, 3, 1).nettoMonat, g.gehalt(b, 1, 0, true).nettoMonat];
  if (soll) gleich(`Netto ${b} €`, ist.map(cent), soll[b]);
}

// 2. Vergleichswerte
const ANTEILE: Record<number, number> = { 2000: 1.28, 2500: 6.35, 3000: 18.08, 3500: 32.36, 4000: 46.84, 5000: 67.37 };
for (const b of STUFEN) wahr(`${b} €: ${ANTEILE[b]} % verdienen weniger`, Math.abs(anteilMitWenigerVerdienst(b) - ANTEILE[b]) < 0.011);
wahr('Verteilung: 98,2 % verdienen weniger als 12.100 €', Math.abs(anteilMitWenigerVerdienst(12_100) - 98.22) < 0.011);
gleich('Mitte der Monatsverdienste in Vollzeit', g.MITTE_VOLLZEIT, 4130);
wahr('Klasse 3.300 bis 3.700 € ist der stärkste Bereich von 400 € Breite',
  Array.from({ length: 55 }, (_, i) => 100 + i * 200).every((v) => anteilMitWenigerVerdienst(v + 400) - anteilMitWenigerVerdienst(v) <= anteilMitWenigerVerdienst(3700) - anteilMitWenigerVerdienst(3300) + 1e-9));
const berufe = Object.values(BERUFE);
wahr('Berufe: unteres Viertel < Mitte < oberes Viertel', berufe.every((b) => b.unten < b.mitte && b.mitte < b.oben));
gleich('Berufe: jede Kennung einmal', new Set(berufe.map((b) => b.id)).size, berufe.length);
gleich('Städte', Object.keys(STAEDTE).length, 14);
gleich('Nebenkosten je m²', NEBENKOSTEN_QM, 2.67);
const kostenspiegel = readFileSync('lib/rechner-config/wohnen.ts', 'utf-8');
wahr('Nebenkosten wie im Nebenkosten-Rechner', kostenspiegel.includes(`bei ${g.fmt(NEBENKOSTEN_QM)} €/m² und Monat`));
gleich('Konsum ohne Wohnen', [KONSUMAUSGABEN.alleinlebend.gesamt - KONSUMAUSGABEN.alleinlebend.wohnen, KONSUMAUSGABEN.dreiPersonen.gesamt - KONSUMAUSGABEN.dreiPersonen.wohnen], [1223, 3044]);
wahr('Termin für die Vergleichswerte', TERMINE.some((t) => t.id === 'gehaltsseiten-vergleichswerte' && t.wiederholungMonate === 12));

// 3. Rechnungen und Aussagen. Von Hand: § 11b SGB II 100 + 84 + 144 + 20 (mit Kind 50); Depot 360 × 0,50 + 840 × 0,25 usw.
const allein = (b: number, s: keyof typeof STAEDTE) => g.alleinInStadt(b, STAEDTE[s]);
const familie = (b: number, s: keyof typeof STAEDTE) => g.familieInStadt(b, STAEDTE[s]);
const nettoPlus = (b: number, plus: number) => g.nettoVonMehrBrutto(b, plus);
gleich('Erwerbsfreibetrag ohne und mit Kind', [g.erwerbsfreibetrag(false), g.erwerbsfreibetrag(true)], [348, 378]);
gleich('Zulage im Altersvorsorgedepot', [360, 1200, 1800, 2400].map(g.depotZulage), [180, 390, 540, 540]);
gleich('Warmmiete 50 m² in Köln: 50 × (13,65 + 2,67)', cent(allein(4000, 'koeln').warm), 816);
gleich('Warmmiete 75 m² in München: 75 × (21,29 + 2,67)', cent(familie(5000, 'muenchen').warm), 1797);
gleich('Betriebsrente: 100 € mit 15 % Zuschuss', cent(g.betriebsrente(3500, 100).imVertrag), 115);
gleich('Mindestlohn: höchstens so viele Wochenstunden für 2.000 €', [2026, 2027].map((j) => g.mindestlohnGrenze(2000, j).wochenstunden), [33.2, 31.6]);
const mieten = Object.values(STAEDTE).map((s) => s.mieteQm);
const AUSSAGEN: [string, boolean][] = [
  ['2.000: in Klasse 3 fällt keine Lohnsteuer an', g.gehalt(2000, 3).lohnsteuer === 0],
  ['2.000: unter dem Mindestlohn bei 40 Stunden', g.mindestlohnGrenze(2000, 2026).vollzeit > 2000],
  ['2.000: reicht allein in keiner der 14 Städte', Object.values(STAEDTE).every((s) => g.alleinInStadt(2000, s).nachAusgaben < 0)],
  ['2.000: Duisburg ist die günstigste, München die teuerste der 14 Städte', Math.min(...mieten) === STAEDTE.duisburg.mieteQm && Math.max(...mieten) === STAEDTE.muenchen.mieteQm],
  ['2.000: Familie nach der Miete unter dem Regelbedarf', familie(2000, 'duisburg').nachMiete < g.REGELBEDARF_FAMILIE],
  ['2.000: Berufe liegen in der Mitte höher', [BERUFE.friseur, BERUFE.gastronomie, BERUFE.gebaeudereinigung, BERUFE.verkauf].every((b) => b.mitte > 2000)],
  ['2.500: über dem Mindestlohn 2026, unter dem von 2027', g.mindestlohnGrenze(2500, 2026).vollzeit < 2500 && g.mindestlohnGrenze(2500, 2027).vollzeit > 2500],
  ['2.500: Berufe liegen in der Mitte höher', [BERUFE.gastronomie, BERUFE.gebaeudereinigung, BERUFE.verkauf, BERUFE.koch].every((b) => b.mitte > 2500)],
  ['2.500: Mitte mehr als die Hälfte höher', g.MITTE_VOLLZEIT > 2500 * 1.5],
  ['2.500: in Köln fehlt Geld', allein(2500, 'koeln').nachAusgaben < 0],
  ['2.500: Familie unter der Grenze der Grundsicherung', familie(2500, 'leipzig').nachMiete < g.FAMILIENGRENZE],
  ['2.500: gleiche Gehälter 4/4 besser, 3.500 und 1.500 € 3/5 besser', g.zweiGehaelter(2500, 2500).mit44 > g.zweiGehaelter(2500, 2500).mit35 && g.zweiGehaelter(3500, 1500).mit35 > g.zweiGehaelter(3500, 1500).mit44],
  ['2.500: Faustregel 60 %', [4000, 5000, 7000].every((s) => { const z = g.zweiGehaelter(s * 0.6, s * 0.4); return z.mit35 > z.mit44; }) && [4000, 5000, 7000].every((s) => { const z = g.zweiGehaelter(s * 0.55, s * 0.45); return z.mit35 < z.mit44; })],
  ['3.000: unteres Fünftel', anteilMitWenigerVerdienst(3000) < 20],
  ['3.000: Mitte in Verkauf, Bäckerei und Küche', [BERUFE.verkauf, BERUFE.baecker, BERUFE.koch].every((b) => Math.abs(b.mitte - 3000) <= 50)],
  ['3.000: Dortmund reicht, München nicht', allein(3000, 'dortmund').nachAusgaben > 0 && allein(3000, 'muenchen').nachAusgaben < 0],
  ['3.000: Netto je Stunde steigt bei 32 Stunden', g.gehalt(2400, 1).nettoMonat / 32 > g.gehalt(3000, 1).nettoMonat / 40],
  ['3.500: gut zwei Drittel verdienen mehr', anteilMitWenigerVerdienst(3500) > 30 && anteilMitWenigerVerdienst(3500) < 100 / 3],
  ['3.500: Praxis, Tischlerei und Lager darunter, Büro und Gebäudetechnik darüber', [BERUFE.mfa, BERUFE.tischler, BERUFE.lager].every((b) => b.mitte < 3500) && [BERUFE.buero, BERUFE.elektro].every((b) => b.mitte > 3500)],
  ['3.500: Dresden reicht, München nicht', allein(3500, 'dresden').nachAusgaben > 0 && allein(3500, 'muenchen').nachAusgaben < 0],
  ['3.500: Familie über der Grenze der Grundsicherung', familie(3500, 'dresden').nachMiete > g.FAMILIENGRENZE],
  ['4.000: knapp unter der Mitte', anteilMitWenigerVerdienst(4000) > 44 && anteilMitWenigerVerdienst(4000) < 50],
  ['4.000: Kita und Pflege in der Mitte über 4.000 €', BERUFE.erzieher.mitte > 4000 && BERUFE.altenpflege.mitte > 4000],
  ['4.000: von 100 € mehr bleibt gut die Hälfte', nettoPlus(4000, 100) > 50 && nettoPlus(4000, 100) < 58],
  ['5.000: zwei Drittel verdienen weniger', Math.abs(anteilMitWenigerVerdienst(5000) - 200 / 3) < 2],
  ['5.000: etwa die Hälfte bleibt', nettoPlus(5000, 100) > 48 && nettoPlus(5000, 100) < 53],
  ['5.000: reicht allein auch in München', allein(5000, 'muenchen').nachAusgaben > 0],
  ['5.000: Miete der Familie nimmt fast die Hälfte', familie(5000, 'muenchen').warm / familie(5000, 'muenchen').einkommen > 0.44 && familie(5000, 'muenchen').warm / familie(5000, 'muenchen').einkommen < 0.5],
  ['5.000: München mit 5.000 € etwa wie Köln mit 4.000 €, schlechter als Leipzig mit 4.000 €', Math.abs(familie(5000, 'muenchen').nachMiete - familie(4000, 'koeln').nachMiete) < 60 && familie(5000, 'muenchen').nachMiete < familie(4000, 'leipzig').nachMiete],
  ['5.000: Industriemechanik oben darüber, Hochbau und Software darunter', BERUFE.industriemechaniker.oben > 5000 && BERUFE.bauingenieur.mitte > 5000 && BERUFE.softwareentwicklung.unten > 5000],
  ['5.000: alle drei Grenzen liegen darüber, in dieser Reihenfolge', 5000 < g.GRENZEN.krankenversicherung && g.GRENZEN.krankenversicherung < g.GRENZEN.privatMonat && g.GRENZEN.privatMonat < g.GRENZEN.rentenversicherung],
  ['5.000: kein Solidaritätszuschlag', g.gehalt(5000, 1).solidaritaet === 0],
  ['Wohngeld für drei Personen: bis 3.000 € in jeder Mietstufe, ab 4.000 € in keiner', (['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const).every((m) => [2000, 2500, 3000].every((b) => g.wohngeld(b, 3, m) > 0) && [4000, 5000].every((b) => g.wohngeld(b, 3, m) === 0))],
  ['3.500: noch etwas Wohngeld bei Mietstufe III', g.wohngeld(3500, 3, 'III') > 30],
  ['Oberstes Zehntel beginnt über 7.000 €', verdienstAnDerStelle(90) > 7000],
];
for (const [name, trifftZu] of AUSSAGEN) wahr(name, trifftZu);

// 4. und 5. Seiten
const NIE = [/DACH/, /Gutverdiener/, /Search-Console|Keyword|W15B/, /Perzentil/, /398 €/, /Sozialgeld/, /ImmoScout|mietpreise\.info/, /Verbraucherzentrale/, /TVöD/, /85 ?%/, /20 Cent/, /sämtliche Freibeträge|alle Freibeträge/, /undefined|NaN|Infinity|\[object/, /PD26_/, /Aufstocker/];
const text = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>/g, '').replace(/<\/(?:p|h\d|li|tr|td|th|summary|div|span)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
/** „Steuerklasse 1 1.476,84 €“: zwei Zahlen hintereinander liest niemand richtig. */
const STOSS = /[A-Za-zäöüß]+ \d{1,4} \d[\d.,]* ?(?:€|%|m²)/;
wahr('Selbsttest: zusammenstoßende Zahlen werden gefunden', STOSS.test('bleiben in Steuerklasse 1 1.476,84 € netto') && !STOSS.test('bleiben 1.476,84 € netto in Steuerklasse 1'));

/** Beträge, die im Quelltext stehen dürfen: Gehaltsstufen dieser Seiten, runde Beispiele und gesetzliche Stufen. */
const ERLAUBT: Record<number, number[]> = {
  2000: [100, 500, 50, 600, 520, 1000, 1200, 1500, 84, 144, 20], // § 11b SGB II; 50 € im Monat = 600 € im Jahr
  2500: [100, 50, 2000, 3000, 1200, 1500], // 50 bis 100 € sparen; Ende der Staffel in § 11b SGB II; 3.500 und 1.500 € als Paar
  3000: [100, 90, 150, 600, 2400, 3500], // 3 und 5 % von 3.000 €; 32 statt 40 Stunden
  3500: [100, 700, 2800, 3000, 3700, 30, 150, 360, 1200, 1800], // 80 %; Stufen der Zulage
  4000: [100, 800, 1000, 3200, 5000], // 80 %; Grundfreibetrag gut 1.000 € im Monat
  5000: [100, 200, 500, 1000, 4000, 7000], // Entgeltumwandlung 200 €; 80 %
};
const getippt = (quelltext: string) => {
  let rest = quelltext;
  for (let vorher = ''; vorher !== rest; ) { vorher = rest; rest = rest.replace(/\$?\{[^{}]*\}/g, (m) => (/\n\s*frage:/.test(m) ? m.slice(1, -1) : '§')); }
  return [...rest.matchAll(/(?<![\d§.,])(\d[\d.]*(?:,\d+)?) (?:€|Euro)/g)].map((m) => Number(m[1].replace(/\./g, '').replace(',', '.')));
};
gleich('Selbsttest: getippte Beträge werden gefunden', getippt('Es bleiben 2.050 € netto, mit ${fmt(x)} € und {rund(a.b({ c: 1 }))} € und 12,41 €.'), [2050, 12.41]);

const router = { push() {}, replace() {}, back() {}, forward() {}, refresh() {}, prefetch() {} } as never;
async function seiten() {
  const alle = [...STUFEN.map((b) => ({ slug: `${b}-euro-brutto-netto`, b: b as number })), { slug: 'mindestlohn-netto', b: 0 }, { slug: 'brutto-netto-tabelle', b: -1 }];
  for (const { slug, b } of alle) {
    const modul = await import(`../app/finanzen/${slug}/page`);
    const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, createElement(PathnameContext.Provider, { value: `/finanzen/${slug}` }, createElement(modul.default))));
    const sichtbar = text(html);
    const kopf = `${modul.metadata.title} ${modul.metadata.description}`;
    for (const m of NIE) gleich(`${slug} ohne ${m}`, m.exec(sichtbar)?.[0] ?? null, null);
    gleich(`${slug}: Beschreibung höchstens 155 Zeichen`, modul.metadata.description.length <= 155, true);
    gleich(`${slug}: kein Häkchen in Titel und Beschreibung`, /[✓✔]/.test(kopf), false);
    gleich(`${slug}: OG- und Twitter-Titel wie der Titel`, [modul.metadata.openGraph.title, modul.metadata.twitter.title], [modul.metadata.title, modul.metadata.title]);
    if (b === -1) continue;
    const brutto = b === 0 ? g.mindestlohnGrenze(0, g.RECHENJAHR).vollzeit : b;
    const zeilen = KLASSEN.map((k) => `${g.fmt(g.gehalt(brutto, k, g.kinderInTabelle(k)).nettoMonat)} €`);
    const tabelle = [...html.matchAll(/<td class="p-3 text-right font-bold[^"]*">([^<]*)<\/td>/g)].map((m) => m[1]);
    gleich(`${slug}: Tabelle mit sechs Klassen, Klasse 2 mit Kind`, tabelle, zeilen);
    wahr(`${slug}: Klasse 2 heißt „Alleinerziehend, ein Kind“`, html.includes('Alleinerziehend, ein Kind'));
    if (b === 0) continue;
    wahr(`${slug}: Titel nennt Netto und Rechenjahr`, modul.metadata.title.includes(`${g.fmt(g.gehalt(b, 1).nettoMonat)} € netto (${g.RECHENJAHR})`));
    gleich(`${slug}: keine zusammenstoßenden Zahlen`, STOSS.exec(sichtbar)?.[0] ?? null, null);
    gleich(`${slug}: acht Fragen`, (html.match(/<details/g) ?? []).length, 8);
    wahr(`${slug}: Quellen mit Entgeltatlas, Destatis und BBSR`, ['entgeltatlas', 'destatis.de', '21/050/2105005'].every((q) => html.includes(q)));
    const erlaubt = new Set([b, ...ERLAUBT[b]]);
    const quelltext = readFileSync(`app/finanzen/${slug}/page.tsx`, 'utf-8').replace(/\/\/.*/g, '');
    gleich(`${slug}: kein getippter Betrag`, [...new Set(getippt(quelltext).filter((v) => !erlaubt.has(v)))], []);
  }
  if (fehler.length > 0) {
    console.error(`verify-gehaltsseiten: ${fehler.length} Fehler\n - ${fehler.join('\n - ')}`);
    process.exit(1);
  }
  console.log(`verify-gehaltsseiten: ${ok} Prüfungen, alle in Ordnung (${g.RECHENJAHR}).`);
}
void seiten();
