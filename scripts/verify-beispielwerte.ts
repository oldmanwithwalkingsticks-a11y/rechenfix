/**
 * Verify-Script: Texte und Vorgaben nennen dieselben Zahlen wie der Rechner.
 *
 * Anlass (Karolas Nachprüfung vom 26.12.2026): In zehn Rechnern widersprach die Seite sich selbst oder ihrer Quelle. Der
 * Abo-Rechner führte Netflix mit 14 €, der Streaming-Rechner mit 15,99 €. Die Reichweiten-FAQ nannte 25 % Mehrverbrauch auf der
 * Autobahn, die Faktoren ergeben 50 %. Der Lieferpass lohnte sich im Text ab 4–5 Bestellungen, in der eigenen Rechnung ab 2,3.
 *
 * Zweiter Anlass (Nachprüfung vom 27.12.2026): Auch Sätze ohne Zahl können falsch sein. „Erworbener Urlaub ist umzurechnen“ und
 * „+3 % Staffelmiete“ standen auf Seiten, deren Zahlen alle stimmten. Solche Aussagen stehen unten unter NIE, die richtige
 * Fassung unter DRIN.
 *
 * Die Sollwerte hier sind von Hand aus Gesetz, Preisliste oder Physik gerechnet, nicht aus dem Rechenkern übernommen:
 *  1. Rechenkerne: Preise aus einer Liste, Protein höchstens 2,0 g/kg, Reichweite, Leasingskala, Vormiete.
 *  2. Texte: Jeder Rechner nennt den richtigen Wert (DRIN) und keinen der alten (NIE).
 *  3. Komponenten: Vorzeichen, Hinweise und Felder mit gesetztem Zustand gerendert.
 *
 * Ausführen: npx tsx scripts/verify-beispielwerte.ts
 */
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { readFileSync } from 'node:fs';
import { rechner } from '../lib/rechner-config';
import { VORDEFINIERTE_ABOS } from '../lib/berechnungen/abo';
import { berechneKaffee } from '../lib/berechnungen/kaffee';
import { berechneLieferservice, LIEFERPASS, SELBST_KOCHEN_PRO_MAHLZEIT } from '../lib/berechnungen/lieferservice';
import { streamingPreis } from '../lib/berechnungen/streaming-kosten';
import { AKTIVITAETEN, berechneProtein, PROTEIN_ZIELE } from '../lib/berechnungen/protein';
import { berechneEautoReichweite } from '../lib/berechnungen/eauto-reichweite';
import { bewerteLeasingfaktor, LEASINGFAKTOR_MARKT, LEASINGFAKTOR_SKALA } from '../lib/berechnungen/leasingfaktor';
import { bremswegPhysik, FAHRBAHNEN, faustformelWege } from '../lib/berechnungen/bremsweg';
import { alltagsverbrauch, reichweitenverlust } from '../lib/berechnungen/alltagsverbrauch';
import { TERMINE } from '../lib/termine';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};
const rund = (n: number, stellen = 2) => Number(n.toFixed(stellen));

// --- 1. Rechenkerne ---
for (const [name, id, tarif] of [['Netflix', 'netflix', 'Standard'], ['Spotify', 'spotify', 'Premium'], ['Amazon Prime', 'prime', 'Prime']] as const) {
  gleich(`Abo-Vorgabe ${name} = Streaming-Preisliste`, VORDEFINIERTE_ABOS.find(a => a.name === name)?.betrag, streamingPreis(id, tarif));
}
let abgebrochen = false;
try { streamingPreis('netflix', 'Gibt es nicht'); } catch { abgebrochen = true; }
gleich('streamingPreis bricht bei unbekanntem Tarif ab', abgebrochen, true);

const nfJahr = rund(streamingPreis('netflix', 'Standard') * 12);
const nfText = `à ${nfJahr.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;
const kaffee = berechneKaffee({ kaffeeProTag: 2, art: 'cafe', customPreis: 0, jahre: 1 }); // 2 × 3,50 × 365 × 30 = 76.650 €
const liefer = berechneLieferservice({ bestellungenProWoche: 3, bestellwert: 25, liefergebuehr: 3, trinkgeld: 2 });
for (const [name, v, betrag] of [['Kaffee', kaffee.vergleiche, 76_650], ['Lieferservice', liefer.vergleiche, 40_560]] as const) {
  const zeile = v.find(x => x.label.startsWith('Netflix'));
  gleich(`${name}: Netflix-Jahr trägt den Preis der Liste`, zeile?.label.includes(nfText), true);
  gleich(`${name}: Anzahl der Netflix-Jahre`, zeile?.anzahl, Math.floor(betrag / nfJahr));
}
gleich('Lieferservice: 3 × 52 × 30 €', liefer.kostenProJahr, 4680);
gleich('Lieferservice: Selberkochen 3 × 52 × 4 €', liefer.selbstKochenProJahr, 624);

for (const a of AKTIVITAETEN) for (const z of PROTEIN_ZIELE) {
  const e = berechneProtein(75, a.key, z.key, 4)!;
  const roh = rund(a.faktor + z.zuschlag, 1);
  gleich(`Protein ${a.key}/${z.key}: höchstens 2,0 g/kg`, [e.faktor, e.begrenzt], [Math.min(roh, 2), roh > 2]);
}
gleich('Protein 75 kg, Krafttraining, Aufbau: 75 × 1,8 = 135 g', rund(berechneProtein(75, 'kraft', 'aufbau', 4)!.bedarf), 135);

const strecke = (o: Partial<Parameters<typeof berechneEautoReichweite>[0]>) =>
  berechneEautoReichweite({ akku: 60, wltp: 400, profil: 'gemischt', temp: '10bis25', klima: false, fahrstil: 'normal', strompreis: 30, ...o })!;
gleich('Reichweite: 400 × 0,70 × 0,85 × 0,90 = 214,2 km', rund(strecke({ profil: 'autobahn', temp: '0bis10', klima: true }).realReichweite, 1), 214.2);
gleich('Reichweite: 400 × 0,85 = 340 km', rund(strecke({}).realReichweite, 1), 340);
gleich('Autobahn braucht das 1,5-Fache der Stadt', rund(strecke({ profil: 'autobahn' }).realVerbrauch / strecke({ profil: 'stadt' }).realVerbrauch), 1.5);

for (const [faktor, soll] of [[0.49, 'Top-Angebot'], [0.5, 'sehr gut'], [0.69, 'sehr gut'], [0.7, 'gut'], [0.89, 'gut'], [0.9, 'okay'], [1, 'okay'], [1.01, 'eher teuer'], [2, 'eher teuer']] as const) {
  gleich(`Leasingfaktor ${faktor}`, bewerteLeasingfaktor(faktor).label, soll);
}
gleich('Leasingskala: fünf Stufen', LEASINGFAKTOR_SKALA.length, 5);

// v²/(2a) mit v = 50/3,6 m/s: 192,9 geteilt durch 16, 12, 6 und 3
gleich('Bremsweg 50 km/h: trocken, nass, Schnee, Eis', FAHRBAHNEN.map(f => rund(bremswegPhysik(50, f.a), 1)), [12.1, 16.1, 32.2, 64.3]);
gleich('Faustformel 100 km/h: 30 + 100 = 130 m, Gefahrenbremsung 80 m', [faustformelWege(100).anhalteNormal, faustformelWege(100).anhalteGefahr], [130, 80]);

// 6,5 L × 1,211 = 7,87 L; 50 L ÷ 7,87 L × 100 = 635 km. Reichweite: 1 − 1 ÷ 1,211 = 17,4 %, 1 − 1 ÷ 1,171 = 14,6 %
gleich('Verbrenner im Alltag: 6,5 L werden 7,87 L', rund(alltagsverbrauch(6.5, 'benzin')), 7.87);
gleich('Verbrenner im Alltag: Reichweite 17,4 und 14,6 % kürzer', [rund(reichweitenverlust('benzin'), 1), rund(reichweitenverlust('diesel'), 1)], [17.4, 14.6]);

// --- 2. Texte ---
const textVon = (slug: string): string => {
  const r = rechner.find(x => x.slug === slug);
  if (!r) throw new Error(`Rechner ${slug} fehlt`);
  const teile: string[] = [];
  const sammle = (w: unknown): void => {
    if (typeof w === 'string') teile.push(w);
    else if (Array.isArray(w)) w.forEach(sammle);
    else if (w && typeof w === 'object') Object.values(w).forEach(sammle);
  };
  sammle(r);
  return teile.join('\n').replace(/<[^>]+>/g, '');
};
const euro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const abo4 = rund(streamingPreis('netflix', 'Standard') + streamingPreis('spotify', 'Premium') + 30 + 25);
const passAb = Math.floor(LIEFERPASS.preisMonat / 3) + 1;
const TEXTE: Record<string, { drin: string[]; nie: RegExp[] }> = {
  'urlaubstage-rechner': {
    drin: ['16,8 Tage, nicht 17', '26,67 Tage', 'nur der Teilurlaub', '30 ÷ 2 + 18 ÷ 2 = 15 + 9 = 24 Tage', 'wird dabei nicht gekürzt', '9 AZR 53/14 (F)'],
    nie: [/umzurechnen, damit/, /rechnet der Rechner nicht\. Der Rechner berücksichtigt/, /Jugendarbeitsschutzgesetz[^\n]*Jugendarbeitsschutzgesetz/, /26,67\s*(?:→|, aufgerundet)/, /Bruchteile ab einem halben Tag werden auf den nächsten ganzen Tag aufgerundet/],
  },
  'teilzeit-rechner': {
    drin: ['16,8 Tage', 'mehr als 45 Beschäftigten', '35 Wochenstunden in der Eisen- und Stahlindustrie', 'Gezählt wird das ganze Unternehmen'],
    nie: [/Betrieb(?:en)? (?:mehr als|mit mehr als|>) ?(?:15|45)/, /In Kleinbetrieben/, /Betriebe mit mehr als/, /ab 45 Beschäftigten/, /zwischen 37 und 40/, /BUrlG werden Bruchteile von mindestens einem halben Tag aufgerundet/],
  },
  'elternzeit-rechner': {
    drin: ['wenn Ihr Arbeitgeber in der Regel mehr als 15 Arbeitnehmer hat', 'länger als sechs Monate besteht', 'brauchen Sie die Zustimmung Ihres Arbeitgebers (§ 15 Abs. 4 BEEG)'],
    nie: [/der Betrieb mehr als 15/, /mindestens (?:6|sechs) Monaten/, /beim eigenen oder einem anderen Arbeitgeber/],
  },
  'mietpreisbremse-rechner': {
    drin: ['Möblierte Wohnungen fallen unter die Bremse', '17.12.2026', 'höchstens 1 % des Zeitwerts', 'Die Rüge braucht Textform', 'Spätestens am 31.12.2029'],
    nie: [/Miete frei (?:oder erhöht )?festsetzen/, /nicht beschlossen/, /Rüge muss schriftlich/, /oft ausgenommen/, /höchstens fünf Jahre/],
  },
  'mietrechner': { drin: ['Eine möblierte Wohnung allein ist keine Ausnahme', 'innerhalb von 30 Monaten', 'ImmoScout24', 'Für das Wohngeld zählt sie nicht', 'bei der Staffelmiete für jede einzelne Staffel', 'ein Prozentsatz genügt nicht', 'bei einer Pauschale keine Nachzahlung'], nie: [/\+3 %/, /bei beiden Varianten/, /Nachzahlung verdecken/, /möblierte Kurzzeit-Vermietung/, /ab Rüge-Datum/, /8–10 €/, /Wohngeld-Berechnungen/] },
  'indexmiete-rechner': { drin: ['17.12.2026', 'Statt 5 % wären 4 % erlaubt', '832,00 statt 840,00 €', 'neuen Heizung nach dem Gebäudeenergiegesetz'], nie: [/Pflichtsanierungen/, /Mietminderung/] },
  'abo-rechner': {
    drin: [`${euro(abo4)} €/Monat = ${euro(rund(abo4 * 12))} €/Jahr`, `rund ${Math.round((abo4 * 12) / 20)} Arbeitsstunden`, 'mehr als einer ganzen Arbeitswoche'],
    nie: [/\b972 €/, /9\.720/, /\b81 €/, /fast einer ganzen Arbeitswoche/],
  },
  'kaffee-kosten-rechner': { drin: ['nach etwa 1,5 Monaten', 'Die rund 77.000 Euro'], nie: [/2–3 Monaten/, /76\.000/, /Größenordnung eines Kleinwagens/] }, // 300 € ÷ (2 × 3,30 € × 365 ÷ 12) = 1,49
  'lieferservice-rechner': {
    drin: [`ab ${passAb} Bestellungen im Monat`, `${euro(LIEFERPASS.preisMonat)} €`, '7,5-Fache', '≈ 624 €', 'rund 4.056 € weniger', '390 €'],
    nie: [/[Ll]aut Studien/, /50–70 €/, /4–5 Bestellungen/, /3–5×/, /6,99/, /780 €/, /3\.900/, /3–7 €/, /10–15 %/, /Miete für ein Zimmer/],
  },
  'protein-rechner': {
    drin: ['Mehr als 2,0 g/kg gibt er nicht aus', 'das sind rund 1,7 g/kg', 'nicht ausschließen', '1,2 bis 2,0 g/kg'],
    nie: [/unbedenklich/, /1,8–2,2/, /2,5 g\/kg/, /1,0 bis 1,2 g\/kg/],
  },
  'reichweiten-rechner': {
    drin: ['50 Prozent mehr Verbrauch als in der Stadt', '214 km', '21 % (Benziner) und 17 % (Diesel) mehr als angegeben', '15 bis 17 %', 'rund 7,9 L', 'etwa 635 km'],
    nie: [/25 Prozent über/, /215 km/, /nah am Normwert/, /recht nah/, /gut erreichbar/, /näher an der Realität/],
  },
  'spritkosten-rechner': { drin: ['Benziner im Schnitt 21 %, Diesel 17 %', 'im Schnitt 21 % mehr, als der Hersteller nach WLTP angibt'], nie: [/20–30 ?% über/, /15–25 % darunter/] },
  'wertverlust-auto-rechner': { drin: ['Besonders wertstabiles Modell', 'der beste Kleinwagen bei 61,9 %'], nie: [/Premium/, /SUV/] },
  'bremsweg-rechner': { drin: ['1,8 Sekunden', '16,1 m bei Nässe, 32,2 m auf Schnee und 64,3 m auf Eis', '2,7× und 5,3×', '3,9 m/s²'], nie: [/1,5 Sekunden/, /Dreifache/, /verdreifach/, /dreifache Länge/, /Studien nennen/, /schätzen/, /Untergrenze/, /orientiert (?:sich )?am Reaktionsweg/] }, // 50 m ÷ (100 ÷ 3,6) m/s
  'leasingfaktor-rechner': {
    drin: [euro(LEASINGFAKTOR_MARKT.gesamt), euro(LEASINGFAKTOR_MARKT.privat), 'LeasingMarkt.de', 'Von der Preisklasse lässt sich darauf nicht schließen'],
    nie: [/Premium-Modelle/, /Branchenschnitt/, /Kleinwagen\n0,45/, /1,0 \(eher teuer\)/, /\nwirklich günstig\n/],
  },
};
for (const [slug, { drin, nie }] of Object.entries(TEXTE)) {
  const text = textVon(slug);
  for (const t of drin) gleich(`${slug} nennt „${t}“`, text.includes(t), true);
  for (const m of nie) gleich(`${slug} ohne ${m}`, m.exec(text)?.[0] ?? null, null);
}
// Der Social-Text zum Abo-Rechner zeigt denselben Betrag.
const posts = JSON.parse(readFileSync('lib/social/captions.json', 'utf-8')).captions['abo-rechner'];
gleich('Social-Text Abo-Rechner', [posts.captionIg.includes(`${euro(abo4)} € monatlich`), posts.captionFb.includes(`${euro(abo4)} € monatlich`), posts.socialHeadline],
  [true, true, `${Math.round(abo4 * 12).toLocaleString('de-DE')} € / Jahr`]);
// Gesetz, das noch kommt, und Jahreszahlen, die altern, haben einen Termin, bis es erledigt ist.
gleich('Termin für den Leasing-Rückspiegel', TERMINE.some(t => t.id === 'leasing-rueckspiegel'), true);
gleich('Mietrechtsreform: Termin, solange der Stand „frühestens“ sagt', TERMINE.some(t => t.id === 'mietrechtsreform-2027')
  || !readFileSync('lib/mietrechtsreform.ts', 'utf-8').includes('frühestens'), true);

// --- 3. Komponenten mit gesetztem Zustand ---
const echtesUseState = React.useState;
let zaehler = 0;
let gesetzt: Record<number, unknown> = {};
(React as { useState: unknown }).useState = (start: unknown) => {
  const i = zaehler++;
  const wert = typeof start === 'function' ? (start as () => unknown)() : start;
  return echtesUseState(i in gesetzt ? gesetzt[i] : wert);
};
async function zeige(name: string, werte: Record<string, unknown>): Promise<string> {
  const quelle = readFileSync(`components/rechner/${name}.tsx`, 'utf-8');
  const haupt = quelle.slice(quelle.indexOf('export default function'));
  const namen = [...haupt.matchAll(/const \[(\w+)[^\]]*\]\s*=\s*useState/g)].map(m => m[1]);
  for (const n of Object.keys(werte)) if (!namen.includes(n)) throw new Error(`${name}: kein Zustand ${n}`);
  gesetzt = Object.fromEntries(Object.entries(werte).map(([n, w]) => [namen.indexOf(n), w]));
  zaehler = 0;
  const komponente = (await import(`../components/rechner/${name}.tsx`)).default as React.ComponentType;
  const html = renderToStaticMarkup(createElement(PathnameContext.Provider, { value: '/pruefung' }, createElement(komponente)));
  return html.replace(/<(style|svg)[\s\S]*?<\/\1>/g, '').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
}
const ANZEIGEN: [string, Record<string, unknown>, string[], string[]][] = [
  ['TeilzeitRechner', { urlaubstage: '27,5' }, ['Urlaubstage 27,5 27,5 ±0'], ['−-', 'Noch kein Ergebnis']],
  ['TeilzeitRechner', { urlaubstage: '28', arbeitstage: 3 }, ['Urlaubstage 28 16,8 −11,2', 'Der Bruchteil'], []],
  ['TeilzeitRechner', { arbeitstage: 6 }, ['Urlaubstage 30 36 +6'], ['Noch kein Ergebnis']],
  ['TeilzeitRechner', { teilzeitStunden: '42' }, ['Noch kein Ergebnis', '42 Stunden mehr Wochenstunden als die Vollzeit mit 40'], ['Teilzeit-Netto']],
  ['TeilzeitRechner', { teilzeitStunden: '40' }, ['±0,00 Std.', '±0 €'], ['−0']],
  ['UrlaubstageRechner', { vertraglicheTage: '28', teilzeit: true }, ['16,8 Tage', 'Der Bruchteil bleibt stehen'], []],
  ['UrlaubstageRechner', {}, ['30 Tage'], ['Der Bruchteil bleibt stehen']],
  ['MietpreisbremseRechner', { ausnahme: 'vormiete' }, ['32,50 €/Monat', '(Vormiete)', 'Miete des Vormieters'], ['greift nicht']],
  ['MietpreisbremseRechner', { ausnahme: 'vormiete', vormiete: '12' }, ['Ihre Miete ist zulässig', 'höheren Vormiete'], []],
  ['MietpreisbremseRechner', { ausnahme: 'vormiete', vormiete: '' }, ['Noch kein Ergebnis', 'Miete des Vormieters'], ['zulässig.']],
  ['MietpreisbremseRechner', { ausnahme: 'par549' }, ['greift nicht', 'Eine möblierte Wohnung allein ist keine Ausnahme', 'Grenze der Mietpreisbremse gilt hier nicht'], ['Max. zulässige Miete', 'Max. Kaltmiete', 'Differenz / Monat', '715,00']],
  ['MietpreisbremseRechner', { ausnahme: 'neubau' }, ['Grenze der Mietpreisbremse gilt hier nicht', 'Ihre aktuelle Kaltmiete/Monat 780,00 €'], ['Max. zulässige Miete', 'Differenz / Monat']],
  ['MietpreisbremseRechner', { giltBremse: false }, ['Grenze der Mietpreisbremse gilt hier nicht'], ['Max. zulässige Miete', 'Differenz / Monat']],
  ['MietpreisbremseRechner', {}, ['65,00 €/Monat', 'Max. zulässige Miete (110 %) 11,00 €/m²', 'Differenz / Monat +65,00 €'], ['Miete des Vormieters', 'gilt hier nicht']],
  ['WertverlustAutoRechner', { typ: 'premium' }, ['Besonders wertstabiles Modell', '19.438 €', 'Nur wenige Modelle'], ['Premium']],
  ['WertverlustAutoRechner', {}, ['17.852 €'], ['Nur wenige Modelle']],
  ['IndexmieteRechner', {}, ['Geplante Bremse', '17.12.2026'], []],
  ['ProteinRechner', { aktivitaet: 'intensiv', ziel: 'abnehmen' }, ['= 2,0 g pro kg', 'gekappt', '150 g', 'Schäden an den Nieren'], ['2,3 g', 'unbedenklich']],
  ['ProteinRechner', {}, ['90 g', '= 1,2 g pro kg', '5 Stunden Sport'], ['gekappt', 'Schäden an den Nieren']],
  ['KaffeeKostenRechner', { art: 'custom', customPreis: '2,75' }, ['Umstieg von Ihrem Kaffee auf'], ['von Ihr Kaffee']],
  ['BremswegRechner', { tempo: '52,5' }, ['15,8 m Reaktion', '27,6 m Bremsweg', '43,3 m Anhalteweg', 'weicht die Summe hier um 0,1 m ab'], []],
  ['BremswegRechner', {}, ['40 m Anhalteweg'], ['weicht die Summe']],
  ['BremswegRechner', { ansicht: 'physik', fahrbahn: 'eis' }, ['64,3 m Bremsweg', '78,2 m Anhalteweg'], []],
  ['LeasingfaktorRechner', { rate: '400' }, ['= 1,00', 'okay'], []],
  ['LeasingfaktorRechner', {}, ['LeasingMarkt.de', euro(LEASINGFAKTOR_MARKT.privat), 'sehr gut'], ['Branchenschnitt']],
  ['ReichweitenRechner', { profil: 'autobahn', temp: '0bis10', klima: true }, ['214 km', 'An (−10 %)'], []],
  ['AboRechner', {}, ['15,99 €', '12,99 €', '22,99 €', 'Beispielwerte'], []],
  ['LieferserviceRechner', {}, [`angenommen ${SELBST_KOCHEN_PRO_MAHLZEIT},00 € je Mahlzeit`], []],
];
(async () => {
  for (const [name, werte, drin, nicht] of ANZEIGEN) {
    const text = await zeige(name, werte);
    const wie = `${name} ${JSON.stringify(werte)}`;
    for (const t of drin) gleich(`${wie} zeigt „${t}“`, text.includes(t), true);
    for (const t of nicht) gleich(`${wie} zeigt nicht „${t}“`, text.includes(t), false);
  }
  for (const f of fehler) console.error('  ✗ ' + f);
  console.log(`Beispielwerte: ${Object.keys(TEXTE).length} Rechnertexte, ${ok} Prüfungen grün, ${fehler.length} rot`);
  process.exit(fehler.length > 0 ? 1 : 0);
})();
