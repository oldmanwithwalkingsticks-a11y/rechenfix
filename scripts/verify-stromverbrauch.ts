/**
 * Prüfskript für lib/berechnungen/stromverbrauch.ts, STROMWECHSEL_BNETZA und die Texte, die daraus entstehen.
 *
 * Anlass (25.12.2026): Für vier Personen standen im Stromkosten-Rechner 4.250 und 4.500 kWh auf derselben Seite, in einer
 * KI-Anweisung 4.000 kWh. Der Steuererstattungs-Rechner nannte zwei Durchschnitte nebeneinander (1.240 € und „rund 1.000 €“).
 *
 * Sollwerte von Hand aus den Quellen übertragen: BDEW-Studie vom 20.05.2026 (Kurzfassung Folien 9 und 24, Langfassung Folien 24 bis 39),
 * SMARD-Artikel der Bundesnetzagentur vom 27.10.2026, Monitoringbericht Energie 2026 (S. 31). Eine neue Ausgabe ändert Lib und Sollwerte zusammen.
 *
 * Aufruf: npx tsx scripts/verify-stromverbrauch.ts (läuft in npm run verify:alle)
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import {
  HAUSHALTSVERBRAUCH, HAUSHALTSVERBRAUCH_ALLE, VERBRAUCHSANTEILE, VERBRAUCH_WOHNFORM, verbrauchFuerKi,
} from '../lib/berechnungen/stromverbrauch';
import { STROMWECHSEL_BNETZA as W, OEKOSTROM_BNETZA } from '../lib/berechnungen/strompreis';
import { typischeJahreskosten } from '../lib/berechnungen/stromvergleich';
import { wohnenRechner } from '../lib/rechner-config/wohnen';
import { finanzenRechner } from '../lib/rechner-config/finanzen';
import StromkostenRechner from '../components/rechner/StromkostenRechner';
import StromvergleichRechner from '../components/rechner/StromvergleichRechner';
import { TERMINE } from '../lib/termine';

const ROOT = join(__dirname, '..');
let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}
const de = (n: number, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });

// 1. Werte aus den Quellen
pruefe('BDEW je Haushaltsgröße', HAUSHALTSVERBRAUCH.map((h) => h.durchschnitt), [1556, 2551, 3508, 4175]);
pruefe('BDEW alle Haushalte', HAUSHALTSVERBRAUCH_ALLE, 2434);
pruefe('BDEW Anteile', VERBRAUCHSANTEILE.map((a) => a.prozent), [29.2, 12.6, 12.3, 10.1, 8.6, 7.7]);
const WOHNFORM = VERBRAUCH_WOHNFORM.map((v) => [v.wohnung, v.wohnungWarmwasser, v.haus, v.hausWarmwasser]);
pruefe('BDEW nach Wohnform', WOHNFORM, [[1265, 1678, 1880, 2207], [1993, 2630, 2817, 3337], [2524, 3643, 3673, 4259], [2833, 4423, 4162, 5340]]);
// Gegenrechnung: mit den Haushalten je Gruppe (Folien 24 bis 39) gewichtet, muss der Durchschnitt je Haushaltsgröße herauskommen (± 1 kWh)
const GRUPPEN = [[1363, 738, 505, 221], [787, 306, 965, 202], [173, 122, 356, 126], [121, 80, 466, 127]];
GRUPPEN.forEach((n, i) => {
  const mittel = WOHNFORM[i].reduce((s, v, k) => s + v * n[k], 0) / n.reduce((a, b) => a + b, 0);
  pruefe(`Wohnform ergibt gewichtet den Durchschnitt, ${HAUSHALTSVERBRAUCH[i].label}`, Math.abs(mittel - HAUSHALTSVERBRAUCH[i].durchschnitt) <= 1, true);
});
pruefe('Kleinste Gruppen wie in der Fußnote', GRUPPEN.flat().filter((n) => n < 130).sort((a, b) => a - b), [80, 121, 122, 126, 127]);
for (const h of HAUSHALTSVERBRAUCH) {
  pruefe(`Richtwert ${h.label} höchstens 4 % neben dem Durchschnitt`, Math.abs(h.richtwert / h.durchschnitt - 1) <= 0.04, true);
}

// 2. Wechselersparnis: gerechnet wie bei der Bundesnetzagentur (3.500 kWh), dort 153 € und 331 Mio. € für 3,7 Mio. Haushalte
const euro = (ct: number) => Math.round((ct * W.verbrauch) / 100);
pruefe('Grundversorgung zu anderem Lieferanten', euro(W.grundversorgung - W.andererLieferant), 153);
pruefe('Grundversorgung zu Vertrag beim selben Versorger', euro(W.grundversorgung - W.sondervertragGrundversorger), 126);
pruefe('Alle Wechsler', euro(W.vorteilWechsler), 90);
pruefe('Alle Wechsler, Summe wie SMARD (± 1 %)', Math.abs((W.vorteilWechsler * 35 * 3.7) / 331 - 1) < 0.01, true);
pruefe('Ökostrom und alle Verträge am 1. April 2026', [OEKOSTROM_BNETZA.oekostrom, OEKOSTROM_BNETZA.alleVertraege, OEKOSTROM_BNETZA.anteilHaushalte], [37.31, 37.96, 63]);

// 3. Komponenten zeigen die Werte der Lib
const text = (html: string) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '|').replace(/&nbsp;/g, ' ').replace(/\|+/g, '|');
const zeige = (K: ComponentType) => text(renderToStaticMarkup(createElement(PathnameContext.Provider, { value: '/pruefung' }, createElement(K))));
const kosten = zeige(StromkostenRechner);
const vergleich = zeige(StromvergleichRechner);
for (const h of HAUSHALTSVERBRAUCH) {
  pruefe(`Stromkosten-Rechner zeigt ${h.label}`, kosten.includes(`|${h.label}|${de(h.durchschnitt)} kWh|`), true);
  pruefe(`Stromvergleich-Rechner zeigt ${h.label}`,
    vergleich.includes(`|${h.label} (${de(h.durchschnitt)} kWh)|ca. ${de(typischeJahreskosten(h.durchschnitt), 2)} €/Jahr|`), true);
}
pruefe('Stromkosten-Rechner zeigt alle Haushalte', kosten.includes('|Alle Haushalte|2.434 kWh|'), true);
pruefe('Stromvergleich ohne Ökostrom-Schalter und „günstigsten“ Tarif', /Ökostrom|Günstigster/.test(vergleich), false);
pruefe('Stromvergleich zeigt den Neukundentarif', vergleich.includes('|Typischer Neukundentarif|29,57 ct/kWh + 10,00 €/Monat|'), true);
pruefe('Beide nennen die Quelle', [kosten, vergleich].map((t) => t.includes('BDEW, Haushalte 2025')), [true, true]);

// 4. Texte
const seite = (slug: string) => JSON.stringify([...wohnenRechner, ...finanzenRechner].find((r) => r.slug === slug));
const SEITEN: Record<string, { drin: string[]; weg: RegExp[] }> = {
  'stromkosten-rechner': {
    drin: ['1.556', '2.551', '3.508', '4.175', '2.434', 'In der Wohnung sind es 1.993 kWh, im Einfamilienhaus 2.817 kWh', '2.630 kWh in der Wohnung und 3.337 kWh im Haus',
      '2.630 statt 1.993 kWh im Jahr', '["4 und mehr","2.833","4.423","4.162","5.340"]', 'nur 80 bis 127 befragten Haushalten', '29 % des Stroms',
      '4,38 ct/kWh günstiger', 'rund 153 € im Jahr', 'rund 90 € im Jahr', 'rund 210 € im Jahr', 'bei 5.000 kWh rund 350 €', '2.700 kWh 27 € im Jahr',
      // Photovoltaik: 1.200 bis 1.600 kWh Restbezug, 4.000 kWh ohne Anlage, je 32,89 ct + 144 € (gerundet auf 10 €)
      'gespart wird der Arbeitspreis, hier 32,89 ct/kWh', 'auf rund 540–670 € (statt 1.460 € ohne PV)'],
    weg: [/4\.250/, /8–15/, /135–270/, /24–32/, /55–75/, /150–250/, /10–25 %/, /mehrere hundert Euro/, /20-30%/, /1\.480 €/, /voller? Endkundenpreis/, /Stromspiegel|co2online/],
  },
  'stromvergleich-rechner': {
    drin: ['1.556', '2.551', '3.508', '4.175', '2.434', 'in der Wohnung im Schnitt 1.993 kWh, im Einfamilienhaus 2.817 kWh, mit elektrischem Warmwasser 2.630 und 3.337 kWh', 'rund 90 €/Jahr', 'rund 153 €/Jahr', 'rund 126 €/Jahr', 'rund 41 % des Strompreises', 'höchstens ein Monat',
      'im Durchschnitt 37,31 ct/kWh, alle Verträge zusammen 37,96 ct', 'Rund 63 % der Haushalte beziehen Ökostrom'],
    weg: [/100–300/, /[Ss]echs Wochen/, /6 Wochen/, /ein Drittel/, /5\.500 kWh/, /4\.500 kWh \(/, /20–30%/, /dreistellige/, /30–34 ct/, /günstigsten Stromerzeugungsarten/, /Viele Ökostromtarife/, /Stromspiegel|co2online/],
  },
  'steuererstattung-rechner': {
    drin: ['"wert":"1.240 €"', 'im Schnitt 1.240 € zurück (Statistisches Bundesamt)'],
    weg: [/rund 1\.000 €/, /15–40 €/, /300–800 €/, /unter einer Stunde/],
  },
};
for (const [slug, { drin, weg }] of Object.entries(SEITEN)) {
  const t = seite(slug);
  for (const d of drin) pruefe(`${slug}: „${d}“ steht da`, t.includes(d), true);
  for (const w of weg) pruefe(`${slug}: ${w} steht nicht mehr da`, w.test(t), false);
}

// 5. KI-Anweisungen
const route = readFileSync(join(ROOT, 'app/api/explain/route.ts'), 'utf8');
pruefe('Satzteil für die KI', verbrauchFuerKi(), '1 Person rund 1.500 kWh, 2 Personen rund 2.500 kWh, 3 Personen rund 3.500 kWh, 4+ Personen rund 4.200 kWh');
for (const k of ["'Stromkosten-Rechner'", "'__strom_spartipp__'"]) {
  const zeile = route.split('\n').find((z) => z.trimStart().startsWith(`${k}: \``)) ?? '';
  pruefe(`${k} liest den Verbrauch aus der Lib`, zeile.includes('${verbrauchFuerKi()}'), true);
  pruefe(`${k} nennt keine eigenen Beträge`, /\d ?€/.test(zeile), false);
}

// 6. Niemand sonst führt eine eigene Liste „n Personen = x kWh“
const EIGENE_LISTE = /\b\d\+?[- ]Person(en)?\b[^\n]{0,25}?\b\d\.?\d{3}\b(?=[^\n]{0,12}kWh)|\b\d\+?[- ]Person(en)?\b'?, (kwh|verbrauch): '?\d{4}/;
const ALT = ["{ label: '4 Personen', kwh: '4500' },", "['4-Personen-Haushalt', '4.500 kWh'],", '4 Personen ca. 4.500 kWh, 5+ Personen', '4 Personen ~4.000 kWh/Jahr'];
for (const a of ALT) pruefe(`Selbsttest: „${a}“ schlägt an`, EIGENE_LISTE.test(a), true);
function dateien(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? dateien(p) : /\.tsx?$/.test(e) ? [p] : [];
  });
}
const funde = ['components', 'lib/rechner-config', 'app'].flatMap((d) => dateien(join(ROOT, d)))
  .flatMap((p) => readFileSync(p, 'utf8').split('\n').map((z, i) => ({ ort: `${relative(ROOT, p).replace(/\\/g, '/')}:${i + 1}`, z })))
  .filter(({ z }) => EIGENE_LISTE.test(z)).map(({ ort }) => ort);
pruefe('Eigene Verbrauchslisten außerhalb der Lib', funde, []);

// 7. Termine für neue Ausgaben
for (const id of ['stromverbrauch-haushalte', 'smard-einzelhandel-strom', 'monitoringbericht-strom']) pruefe(`Termin ${id}`, TERMINE.some((t) => t.id === id), true);

if (rot.length) {
  for (const r of rot) console.error(`✗ ${r}`);
  console.error(`\nStromverbrauch: ${gruen}/${gruen + rot.length} — ${rot.length} rot`);
  process.exit(1);
}
console.log(`Stromverbrauch: ${gruen}/${gruen} grün`);
