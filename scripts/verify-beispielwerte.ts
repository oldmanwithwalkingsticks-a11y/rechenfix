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
 * Dritter Anlass (Nachprüfung der Welle 248, 27.12.2026): Text und Rechner einer Seite widersprachen sich. „Der Mutterschutz wird
 * vollständig angerechnet“ stand über einem Rechner, der nichts abzog. Deshalb prüft Teil 3 auch Elternzeit und Mutterschutz.
 *
 * Vierter Anlass (Bestandsprüfung vom 27.12.2026): Der Kündigungsfrist-Rechner gab § 622 Abs. 6 BGB viermal verkehrt herum
 * wieder und nannte die Meldefrist bei der Agentur für Arbeit falsch, der Arbeitslosengeld-Rechner ebenso.
 *
 * Fünfter Anlass (28.12.2026): Der Blogartikel zu Steuerklasse 3 und seine Grafik ließen beim Arbeitslosengeld nur die Klasse
 * vom 1. Januar gelten und widersprachen damit dem berichtigten Rechner. Deshalb liest Teil 2 auch Blogartikel und Grafiken.
 *
 * Sechster Anlass (28.12.2026): Im Steuerklassen-Vergleich standen rund 25 getippte Beispielzahlen, und vier Leistungen hatten
 * angeblich dieselbe Stichtagsregel. Drei Gehaltsseiten rechneten sächsische Beispiele mit dem Pflegebeitrag der anderen Länder.
 *
 * Siebter Anlass (Nachprüfung der Welle 254, 28.12.2026): Der Nebenjob-Rechner nannte Steuern und Sozialabgaben zusammen
 * „Steuerbelastung“ und in der Tabelle 14,8 % statt 16,3 %. Die Rechnung dazu prüft scripts/verify-nebenjob.ts.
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
import { alltagsverbrauch, AUTOBAHN_AUFSCHLAG, reichweitenverlust } from '../lib/berechnungen/alltagsverbrauch';
import { TERMINE } from '../lib/termine';
import { berechneSteuerklassenVergleich } from '../lib/berechnungen/steuerklassen-vergleich';
import { berechneBruttoNetto } from '../lib/berechnungen/brutto-netto';
import { berechneMinijob, type MinijobEingabe } from '../lib/berechnungen/minijob';
import { berechneLohnsteuerMitZuschlaegenJahr, monatsanteilPAP } from '../lib/berechnungen/lohnsteuer';
import { berechneElterngeld } from '../lib/berechnungen/elterngeld';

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
// Steuerklassen-Vergleich: Die Beispiele im Text kommen aus der Lib, kinderlos und außerhalb Sachsens.
const ganz = (n: number) => Math.round(Math.abs(n)).toLocaleString('de-DE');
const paar = (a: number, b: number) => {
  const v = berechneSteuerklassenVergleich({ bruttoJahr1: a, bruttoJahr2: b, kirchensteuer1: false, kirchensteuer2: false, kirchensteuersatz: 9, kinderfreibetraege: 0 });
  const k = (name: string) => v.kombinationen.find(x => x.name === name) ?? v.kombinationen.find(x => x.name === 'IV/IV')!;
  return { iii: k('III/V'), iv: k('IV/IV'), f: k('IV/IV mit Faktor'), faktor: v.faktor.toLocaleString('de-DE', { minimumFractionDigits: 3 }), steuer: ganz(v.jahressteuerSplitting) };
};
const p1 = paar(50000, 25000);
const p2 = paar(80000, 20000);
gleich('Beispielpaar: III/V mit Nachzahlung, IV/IV mit Erstattung', [p1.iii.differenzZurSplitting < 0, p1.iv.differenzZurSplitting > 0, p2.iii.differenzZurSplitting < 0], [true, true, true]);
// „bis etwa 60:40 IV/IV mit Faktor, bei größerem Abstand III/V“ und „bei 160.000 € und mehr schon bei fast gleichen Gehältern“
for (const summe of [50000, 60000, 80000, 100000, 120000, 140000]) {
  const vorn = (anteil: number) => { const v = paar(summe * anteil, summe * (1 - anteil)); return v.iii.nettoGesamtMonat > v.f.nettoGesamtMonat; };
  gleich(`${summe} € zusammen: III/V liegt bei 56:44 hinten, bei 62:38 vorn`, [vorn(0.56), vorn(0.62)], [false, true]);
}
for (const summe of [160000, 200000]) {
  const v = paar(summe * 0.55, summe * 0.45);
  gleich(`${summe} € zusammen: III/V liegt schon bei 55:45 vorn`, v.iii.nettoGesamtMonat > v.f.nettoGesamtMonat, true);
}
// „bringt III statt V rund 200 € mehr Elterngeld“: § 2c, § 2e, § 2f BEEG — Brutto − 1.230 ÷ 12 − Lohnsteuer − 21 % Sozialabgaben.
const elterngeldBei = (sk: 3 | 5) => {
  const monat = 25000 / 12;
  const lst = monatsanteilPAP(berechneLohnsteuerMitZuschlaegenJahr(25000, sk, 0, 0, { kinderUnter25: 1 }).lstJahr);
  return berechneElterngeld({ nettoVorGeburt: monat - 1230 / 12 - lst - monat * 0.21, nettoDanach: 0, variante: 'basis', kinder: 1, geschwisterbonus: false, mutterschaftsgeld: false })!.monatlich;
};
gleich('Elterngeld mit 25.000 € brutto: III statt V bringt rund 200 € (190 bis 210)', Math.abs(elterngeldBei(3) - elterngeldBei(5) - 200) <= 10, true);
const bnMonat = (bruttoMonat: number, bundesland: string) => berechneBruttoNetto({ bruttoMonat, steuerklasse: 1, kirchensteuer: false, kirchensteuersatz: 9, kinderfreibetraege: 0, kinderUnter25: 0,
  bundesland, kvArt: 'gesetzlich', kvZusatzbeitrag: 2.9, kvPrivatBeitrag: 0, rvBefreit: false, abrechnungszeitraum: 'monat' }).nettoMonat;
const sachsenWeniger = `rund ${ganz(bnMonat(3500, '') - bnMonat(3500, 'SN'))} € netto weniger im Monat`;
const TEXTE: Record<string, { drin: string[]; nie: RegExp[] }> = {
  'steuerklassen-vergleich-rechner': {
    drin: [
      `III/V ergibt ca. ${ganz(p1.iii.nettoGesamtMonat)} € Haushaltsnetto/Monat, aber rund ${ganz(p1.iii.differenzZurSplitting)} € Nachzahlung`,
      `IV/IV mit Faktor (${p1.faktor}): ca. ${ganz(p1.f.nettoGesamtMonat)} €/Monat, der Ausgleich am Jahresende liegt bei rund ${ganz(p1.f.differenzZurSplitting)} €`,
      `IV/IV ohne Faktor: ca. ${ganz(p1.iv.nettoGesamtMonat)} €/Monat und rund ${ganz(p1.iv.differenzZurSplitting)} € Erstattung`, `Die Jahressteuer (${p1.steuer} €)`,
      ...[p1.iii.netto1Monat, p1.iii.netto2Monat, p1.iii.nettoGesamtMonat, p1.f.netto1Monat, p1.f.netto2Monat, p1.f.nettoGesamtMonat].map(n => `≈ ${ganz(n)} €/Mon`),
      `rund ${ganz(p1.iii.differenzZurSplitting)} € Nachzahlung`, `rund ${ganz(p1.f.differenzZurSplitting)} € Nachzahlung`, `≈ ${ganz(p1.iii.differenzZurSplitting)} € Nachzahlung`,
      `${ganz(p1.iii.nettoGesamtMonat)} − ${ganz(p1.f.nettoGesamtMonat)}`, `≈ ${ganz(p1.iii.nettoGesamtMonat - p1.f.nettoGesamtMonat)} €/Mon`, `Faktor ${p1.faktor}`,
      `rund ${ganz(p1.iii.nettoGesamtMonat - p1.f.nettoGesamtMonat)} € mehr Haushaltsnetto pro Monat — über das Jahr also etwa ${ganz((p1.iii.nettoGesamtMonat - p1.f.nettoGesamtMonat) * 12)} €`,
      `Die Jahressteuer beträgt in jeder Variante ${p1.steuer} €`, `zusammen ≈ ${ganz(p1.iii.nettoGesamtMonat)} € im Monat`,
      `mit III/V zusammen ${ganz(p2.iii.nettoGesamtMonat)} € netto im Monat, mit IV/IV und Faktor ${ganz(p2.f.nettoGesamtMonat)} €`,
      `Nachzahlung von rund ${ganz(p2.iii.differenzZurSplitting)} €, beim Faktor sind es rund ${ganz(p2.f.differenzZurSplitting)} €`,
      'jede Leistung hat eigene Regeln', 'Es zählt die Klasse vom 1. Januar des Jahres, in dem der Anspruch entsteht', '(§ 153 Abs. 2 und 3 SGB III)', 'höchstens 90 % des Nettos aus dem letzten abgerechneten Monat',
      'Einen Wechsel, der nur diesen Zuschuss erhöhen soll, muss der Arbeitgeber nicht gelten lassen', 'rund 200 € mehr Elterngeld im Monat', 'auf dem amtlichen Vordruck oder online über Mein ELSTER',
      'genügt der Antrag eines Partners (§ 38b Abs. 3 EStG)', 'bis zum 30. November', 'gilt bis zum Ende des folgenden Jahres', 'Beschlossen ist das nicht', 'ab 400 € im Jahr (§ 37 Abs. 5 EStG)',
      'Verwitwete bis zum Ende des Jahres nach dem Todesjahr', 'Mit einem Faktor unter 1'.replace('Mit', 'mit'),
    ],
    nie: [/formlos/, /zwei Jahre/, /[Ee]mpfiehlt/, /Empfehlung des Rechners/, /80:20/, /Netto der letzten 12 Monate/, /fast genauso gut/, /Verwitwete ohne Kind/, /W183/],
  },
  'brutto-netto-rechner': { drin: ['Aus zwei Gründen', '2,3% statt 1,8% zur Pflegeversicherung', sachsenWeniger], nie: [/einzige bundeslandabhängige Faktor/] },
  'midijob-rechner': { drin: ['dort sind es 21,65 %'], nie: [] },
  'nebenjob-rechner': {
    // 450 €: (57,08 + 16,20) ÷ 450 = 16,3 %. Hauptjob 1.500 €, dazu 700 €: 1.500 × 21,75 % = 326,25 € statt 280,17 €, also 46 € mehr.
    drin: ['höheren Arbeitnehmeranteil zur Pflegeversicherung (2,3 % statt 1,8 %', '16,3 %, nach der Steuererklärung rund 32 %', 'für Kinderlose 21,75 %', 'gehen vom Hauptjob rund 46 € im Monat mehr ab',
      'nur die Arbeitslosenversicherung bleibt frei (§ 27 Abs. 2 SGB III)', 'mit 20 % pauschal versteuert (§ 40a Abs. 2a EStG)', 'wenn berechtigte Interessen dagegenstehen', '(§ 2 Abs. 1 ArbZG)',
      'gilt neben einem rentenversicherungspflichtigen Hauptjob nicht', 'über der Minijob-Grenze (Steuerklasse I, kinderlos, gesetzlich krankenversichert)'],
    nie: [/14,8 %/, /rund 21 %/, /[Ss]teuerbelastung/, /alternativlos/, /direkter Konkurrenz/, /kleinen Rentenansprüche/, /nichts an der Abrechnung/, /Hauptjob bleibt unberührt/, /volle Sozialversicherung/, /nicht beliebig viele/, /nicht dauerhaft überschreiten/],
  },
  'urlaubstage-rechner': {
    drin: ['16,8 Tage, nicht 17', '26,67 Tage', 'nur der Teilurlaub', '30 ÷ 2 + 18 ÷ 2 = 15 + 9 = 24 Tage', 'wird dabei nicht gekürzt', '9 AZR 53/14 (F)'],
    nie: [/umzurechnen, damit/, /rechnet der Rechner nicht\. Der Rechner berücksichtigt/, /Jugendarbeitsschutzgesetz[^\n]*Jugendarbeitsschutzgesetz/, /26,67\s*(?:→|, aufgerundet)/, /Bruchteile ab einem halben Tag werden auf den nächsten ganzen Tag aufgerundet/],
  },
  'teilzeit-rechner': {
    drin: ['16,8 Tage', 'mehr als 45 Beschäftigten', '35 Wochenstunden in der Eisen- und Stahlindustrie', 'Gezählt wird das ganze Unternehmen'],
    nie: [/Betrieb(?:en)? (?:mehr als|mit mehr als|>) ?(?:15|45)/, /In Kleinbetrieben/, /Betriebe mit mehr als/, /ab 45 Beschäftigten/, /zwischen 37 und 40/, /BUrlG werden Bruchteile von mindestens einem halben Tag aufgerundet/],
  },
  'elternzeit-rechner': {
    // Mutter, Geburt 15.01.2026: 13.03.2026 bis 14.01.2029 = 34 Monate und 2 Tage, nach zwölf Wochen 33 Monate und 5 Tage.
    drin: ['wenn Ihr Arbeitgeber in der Regel mehr als 15 Arbeitnehmer hat', 'länger als sechs Monate besteht', 'brauchen Sie die Zustimmung Ihres Arbeitgebers (§ 15 Abs. 4 BEEG)',
      'bleiben dann noch 22 Monate und 2 Tage', 'höchstens 34 volle Monate', 'höchstens 33', 'selbst betreuen und erziehen', 'muss eine Frist von drei Monaten einhalten', 'dem darf der Urlaub nicht gekürzt werden', 'längstens bis zum 14. Lebensmonat'],
    nie: [/der Betrieb mehr als 15/, /mindestens (?:6|sechs) Monaten/, /beim eigenen oder einem anderen Arbeitgeber/, /ab dem 15\. Monat/, /verkürzten Frist/, /überwiegend selbst/, /ausdrücklich erklären/, /§ 28 Abs\. 1b/, /nicht der errechnete Termin/, /nicht einfach weiter/],
  },
  'elterngeld-rechner': {
    // Familienportal: 2.000 € vorher, 1.200 € danach → 520 € (Plus genauso), 6.240 und 12.480 €; 500 € danach → 975 und 650 €, 11.700 und 15.600 €.
    drin: ['zusammen 12.480 statt 6.240 Euro', '650 Euro ElterngeldPlus gegenüber 975 Euro Basiselterngeld', '15.600 gegenüber 11.700 Euro', 'Halbiert wird nur die Obergrenze',
      'in den auch nur ein Tag Mutterschaftsgeld fällt', '16.466,67 €', '16.197,58 €', '3 statt 2 Lebensmonate der Mutter',
      'Pflegeeltern in Vollzeitpflege bekommen kein Elterngeld', '2 bis 4 Monate zusätzlich je Elternteil', 'liegt die Grenze bei 200.000 Euro, auch für Alleinerziehende', 'im Hauptvordruck (ESt 1 A)', 'Erst nach der Geburt', 'ab dem Tag der Geburt', 'bei Drillingen 600 Euro'],
    nie: [/✓/, /in allen Fällen/, /alle laufenden Fälle/, /150\.000/, /Pflegeeltern sowie/, /\+4 Plus/, /rückwirkend entfallen/, /Anlage Sonstiges/, /erst danach beginnen/, /halber Satz/, /vier weitere ElterngeldPlus/, /ersten beiden Lebensmonate schon mit/, /meist kein Elterngeld/],
  },
  'mutterschutz-rechner': {
    drin: ['mindestens 99 Tage', 'Das gilt für jede Geburt vor dem Termin, nicht nur für Frühgeburten', '60 statt 56 Tage', 'sobald das Netto über 390 € im Monat liegt, auch im Minijob', 'bekäme sie 2.110 € im Monat vom Arbeitgeber und einmalig 210 €',
      'Kündigungsschutz und Mutterschaftsgeld nach dem MuSchG gibt es für sie nicht', 'nach einer Fehlgeburt nach der 12. Schwangerschaftswoche', 'innerhalb von zwei Wochen nach Zugang der Kündigung'],
    nie: [/✓/, /403 €/, /ohne AG-Zuschuss/, /kein Zuschuss/, /kein Einkommensverlust/, /wegen einer späten Geburt/, /ab der 12\. (?:SSW|Woche|Schwangerschaftswoche)/, /Muster 9/, /ohne jeden Schutz/, /analog zum Beschäftigungsverhältnis/, /Bonus/],
  },
  'kuendigungsfrist-rechner': {
    // Von Hand: 10.03. + 28 = 07.04. → 15.04.; 17.02. + 42 = 31.03. gegen 17.04. → 30.04.; 10.02. + 7 Monate → 30.09.; 10.02. + 14 = 24.02.
    drin: ['Für den Arbeitnehmer darf keine längere Frist vereinbart sein als für den Arbeitgeber', 'aber für den Arbeitnehmer nie über die Frist des Arbeitgebers hinaus', 'spätestens drei Monate vor dem Ende arbeitsuchend',
      'haben Sie dafür drei Tage', 'Es fehlte der Auslieferungsbeleg', 'Seit dem 1. Januar 2019 ist der Satz gestrichen', '15.04.2026', '31.03.2026', '30.04.2026', '15.07.2026', '30. November 2026', '30. September 2026', '24.02.2026',
      'Das sind 9 Jahre und 9 Monate, also gelten 3 Monate zum Monatsende: Ende am 30. Juni 2026', '4 Monate zum Monatsende, das Ende ist der 31. Oktober 2026', 'wenn Arbeits- oder Tarifvertrag das vorsieht', 'wenn Sie zum Ende der Elternzeit kündigen'],
    nie: [/arbeitssuchend/, /[Aa]rbeitgeber darf (?:dabei )?nicht (?:schlechter|kürzer)/, /innerhalb von (?:3|drei) Tagen bei der Agentur/, /Rückschein/, /nicht mehr angewendet/, /immer zugunsten des Arbeitnehmers/, /letzter Arbeitstag ist der/, /undefined|NaN/],
  },
  'arbeitslosengeld-rechner': {
    drin: ['Spätestens drei Monate vor dem Ende arbeitsuchend melden. Bleibt weniger Zeit: innerhalb von drei Tagen', 'online im Fachportal der Bundesagentur oder persönlich', 'mindestens aber um ein Viertel', 'mindestens zwölf Monate lang neben der Hauptstelle',
      'zählt die neue Klasse ab dem Tag der Änderung', 'höchstens ein Jahr (§ 158 SGB III)', 'eine Woche lang kein ALG', 'von 6 bis 24 Monaten'],
    nie: [/persönliche Arbeitslosmeldung/, /persönlich arbeitslos melden/, /verspätete Arbeitslosmeldung/, /ein bis drei Wochen/, /bis zu ein Viertel/, /mindestens 18 Monate vor/, /ändert das ALG für dieses Jahr nicht/, /nicht mehr auf das ALG des laufenden Jahres/, /Spätestens drei Tage nach Kenntnis/, /verdoppelt sich von 6/],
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
  'spritkosten-rechner': {
    drin: ['Benziner im Schnitt 21 %, Diesel 17 %', 'im Schnitt 21 % mehr, als der Hersteller nach WLTP angibt', `rund ${AUTOBAHN_AUFSCHLAG.schnitt} Cent je Liter teurer`, '0,38 € pro Kilometer', '0,56 € für einen VW Golf', 'bis zu 20 % weniger', 'höchstens 6,3 %', 'auf dem Dach 34,2 %', '60 % (Benziner) mehr', '20 Cent je Liter, kostet das 210 € mehr'],
    nie: [/20–30 ?% über/, /15–25 % darunter/, /30 bis 80 %/, /15 bis 25 Cent/, /0,30–0,50 €/, /80–150 €/, /1–2 L\/100km/, /1 bis 2 L\/100km/, /Dynamic/, /Break-Even/, /1\.500–2\.000/, /Infinity|NaN/],
  },
  'wertverlust-auto-rechner': { drin: ['Besonders wertstabiles Modell', 'der beste Kleinwagen bei 61,9 %', '15 Prozentpunkte: 54,5 % in der Oberklasse, 69,5 % bei der G-Klasse', '49,5–69,5 %'], nie: [/Premium/, /SUV/, /Förderwegfall/, /25 Prozentpunkte/, /zweistelligen Prozentbetrag/, /50–65 %/] },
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
// Blogartikel und Grafiken, die eine Regel aus einem Rechner wiederholen. Zeilenumbrüche im Quelltext zählen wie Leerzeichen.
const BLOG: Record<string, { drin: string[]; nie: RegExp[] }> = {
  // Beispiele in Chemnitz, Leipzig und Dresden: Netto mit dem sächsischen Pflegebeitrag, aus der Lib statt getippt.
  'app/finanzen/2000-euro-brutto-netto/page.tsx': { drin: ['Chemnitz: Netto SK1 in Sachsen ca. ${rund(nSachsen(1))} €'], nie: [/1\.477 €/, /\b957 €/] },
  'app/finanzen/2500-euro-brutto-netto/page.tsx': { drin: ['Leipzig: Netto SK1 in Sachsen ca. ${rund(nSachsen(1))} €', '${fmt(nSachsen(3, 1) + 259)} € verfügbar'], nie: [/1\.770 €/, /1\.990 €/, /Knapp ausgeglichen/] },
  'app/finanzen/3500-euro-brutto-netto/page.tsx': { drin: ['Netto SK1 in Sachsen ca. ${rund(nSachsen(1))} €', '${fmt(nSachsen(3, 1) + 259)} € verfügbar'], nie: [/2\.330 €/, /2\.610 €/, /360 €\/Monat/] },
  'app/finanzen/brutto-netto-tabelle/page.tsx': { drin: ['zu versteuernden Einkommen von 69.879 € im Jahr', 'rund 7.230 € brutto im Monat', 'In Sachsen bleibt etwas weniger'], nie: [/66\.761/, /5\.560/] },
  'app/blog/warum-steuerklasse-3-keine-steuern-spart/page.mdx': {
    drin: ['zählen spätere Änderungen ab dem Tag, an dem ihre Voraussetzungen vorliegen', 'wenn sie zum Verhältnis der beiden Löhne passen', 'zählt der Tausch nur, wenn er das Arbeitslosengeld senkt',
      'Es gibt wieder einen Entwurf und ein geplantes Datum, aber keinen Beschluss', '§ 46 Absatz 2 Nummer 3a EStG'],
    nie: [/Ein einziger Stichtag/, /selbst wenn er sie im Februar gewechselt hat/, /ALG I hängt am 1\. Januar/, /Es gibt keinen Gesetzentwurf/, /Nummer 3 Buchstabe a/],
  },
  'app/blog/warum-kinder-die-lohnsteuer-nicht-senken/page.mdx': { drin: ['Seit November 2026 steht es in einem neuen Entwurf, beschlossen ist auch der nicht'], nie: [/trotzdem weiter zitiert wird/] },
  'components/blog/grafik/DreiFensterDreiRegeln.tsx': {
    drin: ['danach Änderungen ab ihrem Tag', 'zählen der 1. Januar und spätere Änderungen'], nie: [/ein einzelner Stichtag/, /Für das Arbeitslosengeld zählt der 1\. Januar/],
  },
};
for (const [datei, { drin, nie }] of Object.entries(BLOG)) {
  const text = readFileSync(datei, 'utf-8').replace(/\s+/g, ' ');
  for (const t of drin) gleich(`${datei} nennt „${t}“`, text.includes(t), true);
  for (const m of nie) gleich(`${datei} ohne ${m}`, m.exec(text)?.[0] ?? null, null);
}
gleich('Steuerklassen III und V: Termin, solange der Artikel „keinen Beschluss“ sagt', TERMINE.some(t => t.id === 'steuerklassen-2030')
  || !readFileSync('app/blog/warum-steuerklasse-3-keine-steuern-spart/page.mdx', 'utf-8').includes('aber keinen Beschluss'), true);
gleich('Steuerklassen-Vergleich: Termin, solange die FAQ „Beschlossen ist das nicht“ sagt', TERMINE.some(t => t.id === 'steuerklassen-2030' && t.was.includes('Steuerklassen-Vergleich-Rechner'))
  || !textVon('steuerklassen-vergleich-rechner').includes('Beschlossen ist das nicht'), true);
// Tabelle: Ab welchem Monatsbrutto (Klasse I, kinderlos) erreicht das zvE 69.879 €? Auf 10 € gerundet.
let spitze = 6000;
while (berechneLohnsteuerMitZuschlaegenJahr(spitze * 12, 1, 0, 0, { kinderUnter25: 0, pvKinderlosZuschlag: true }).zvE < 69879) spitze += 1;
gleich('Spitzensteuersatz ab rund 7.230 € brutto im Monat', Math.round(spitze / 10) * 10, 7230);
// Quellen ohne Adresse kann niemand nachsehen (bis 26.12.2026: „ADAC: Durchschnittsverbrauch und Spritspar-Tipps“).
gleich('Spritkosten: jede Quelle hat eine Adresse', rechner.find(r => r.slug === 'spritkosten-rechner')!.quellen!.filter(q => !q.url).map(q => q.titel), []);
gleich('Termin für die Autobahnpreise, jährlich', TERMINE.some(t => t.id === 'autobahn-spritpreise' && t.wiederholungMonate === 12), true);
// Der Social-Text zum Abo-Rechner zeigt denselben Betrag.
const posts = JSON.parse(readFileSync('lib/social/captions.json', 'utf-8')).captions['abo-rechner'];
gleich('Social-Text Abo-Rechner', [posts.captionIg.includes(`${euro(abo4)} € monatlich`), posts.captionFb.includes(`${euro(abo4)} € monatlich`), posts.socialHeadline],
  [true, true, `${Math.round(abo4 * 12).toLocaleString('de-DE')} € / Jahr`]);
// Gesetz, das noch kommt, und Jahreszahlen, die altern, haben einen Termin, bis es erledigt ist.
gleich('Termin für den Leasing-Rückspiegel', TERMINE.some(t => t.id === 'leasing-rueckspiegel'), true);
gleich('Elterngeld-Reform: Termin, solange die FAQ „noch nicht beschlossen“ sagt', TERMINE.some(t => t.id === 'elterngeld-reform-2027') || !textVon('elterngeld-rechner').includes('Das ist noch nicht beschlossen'), true);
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
// Kosten des Arbeitgebers zum heutigen Tag (KV-Pauschale und Insolvenzgeldumlage wechseln am 01.01.2027); feste Sollwerte in verify-minijob.ts.
const mjKosten = (e: Partial<MinijobEingabe>) =>
  berechneMinijob({ verdienst: 603, art: 'gewerblich', rentenversicherungspflicht: true, ...e }).agGesamtkosten.toLocaleString('de-DE', { minimumFractionDigits: 2 });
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
  ['ElternzeitRechner', { geburt: '2026-01-15' }, ['14 Monate', 'Mutterschutz bis 12.03.2026', 'bis 22.01.2026', '22 Monate und 2 Tage', '34 Monate', 'hier schon abgezogen'], ['nicht möglich', 'Partner 1']],
  ['ElternzeitRechner', { geburt: '2026-01-10', termin: '2026-01-15' }, ['12.03.2026 (5 Tage angehängt)', '21 Monate und 28 Tage'], []],
  ['ElternzeitRechner', { geburt: '2026-01-15', zwoelfWochen: true }, ['Mutterschutz bis 09.04.2026', '21 Monate und 5 Tage'], []],
  ['ElternzeitRechner', { geburt: '2026-01-15', p1Monate: '36' }, ['So ist die Elternzeit nicht möglich', 'höchstens 34 volle Monate'], ['Gesamte Elternzeit', 'Ergebnis kopieren']],
  ['ElternzeitRechner', { geburt: '2026-01-15', zwoelfWochen: true, p1Monate: '34' }, ['höchstens 33 volle Monate'], ['Gesamte Elternzeit']],
  ['ElternzeitRechner', { geburt: '2026-01-15', p1Monate: '7,5' }, ['Bitte volle Monate eintragen'], ['Gesamte Elternzeit']],
  ['ElternzeitRechner', { geburt: '2026-01-15', p1Beginn: '2026-03-01' }, ['Der Mutterschutz dauert bis zum 12.03.2026'], ['Gesamte Elternzeit']],
  ['ElternzeitRechner', { geburt: '2026-01-15', p2Beginn: '2026-01-14' }, ['Anderer Elternteil: Elternzeit beginnt frühestens mit der Geburt am 15.01.2026'], ['Gesamte Elternzeit']],
  ['ElternzeitRechner', { geburt: '2026-01-15', p2Beginn: '2029-01-15', p2Monate: '30' }, ['Nach dem 3. Geburtstag am 15.01.2029 sind höchstens 24 Monate möglich'], ['Gesamte Elternzeit']],
  ['ElternzeitRechner', { geburt: '2026-01-15', p2Beginn: '2034-02-01' }, ['Tag vor dem 8. Geburtstag, also am 14.01.2034'], ['Gesamte Elternzeit']],
  ['ElternzeitRechner', { geburt: '2026-01-15', teilzeit: true, teilzeitStunden: '35' }, ['Mehr als 32 Stunden'], []],
  ['ElternzeitRechner', { geburt: '2021-08-31', teilzeit: true, teilzeitStunden: '10' }, ['bis zu 30 Stunden', 'nur für 15 bis 30 Stunden'], []],
  ['MutterschutzRechner', { geburtstermin: '2026-08-15', nettoGehalt: '2500' }, ['390 €/Monat', '2.110 €/Monat', '2.500 €/Monat', '99 Tage'], ['Weniger als Ihr bisheriges Netto', 'einmalig']],
  ['MutterschutzRechner', { geburtstermin: '2026-08-15', nettoGehalt: '2500', beschaeftigung: 'privat' }, ['210 € (einmalig)', 'im Mutterschutz 2.110 €/Monat', '−390 €/Monat'], ['Krankenkasse 13']],
  ['MutterschutzRechner', { geburtstermin: '2026-08-15', nettoGehalt: '500', beschaeftigung: 'minijob', minijobVersicherung: 'eigen' }, ['110 €/Monat', 'im Mutterschutz 500 €/Monat'], ['entfällt']],
  ['MutterschutzRechner', { geburtstermin: '2026-08-15', tatsaechlich: '2026-08-11' }, ['+4 Tage', '10. Oktober 2026'], ['Längere Frist']],
  ['KuendigungsfristRechner', { beschaeftigtSeit: '2014-01-01', kuendigungsDatum: '2026-06-15' }, ['Mittwoch, 15. Juli 2026', '12 Jahre, 5 Monate', '§ 622 Abs. 1 BGB', '18. Juni 2026'], ['Klagefrist', 'NaN']],
  ['KuendigungsfristRechner', { kuendiger: 'arbeitgeber', beschaeftigtSeit: '2014-01-01', kuendigungsDatum: '2026-06-15' }, ['Montag, 30. November 2026', '5 Monate zum Monatsende', '6. Juli 2026', '31. August 2026', 'Kündigungsschutz'], ['laut Vertrag auch für Sie']],
  ['KuendigungsfristRechner', { kuendiger: 'arbeitgeber', beschaeftigtSeit: '2020-01-01', kuendigungsDatum: '2026-02-17', grundlage: 'vertrag', fristAnzahl: '6', fristEinheit: 'wochen', fristTermin: 'quartalsende' }, ['Donnerstag, 30. April 2026', '31. März 2026'], []],
  ['KuendigungsfristRechner', { beschaeftigtSeit: '2026-05-01', kuendigungsDatum: '2026-03-01' }, ['noch nicht begonnen', 'Dienstag, 31. März 2026'], ['10 Monate']],
  ['KuendigungsfristRechner', { grundlage: 'vertrag', fristAnzahl: '' }, ['Noch kein Ergebnis', 'Länge der Frist'], ['NaN']],
  ['ArbeitslosengeldRechner', {}, ['verringert sich um mindestens ein Viertel'], ['bis zu ein Viertel']],
  ['SpritkostenRechner', {}, ['laut ADAC bis zu 20 % weniger'], []],
  ['BruttoNettoRechner', {}, ['2.333,25', sachsenWeniger], ['In Sachsen zahlen Beschäftigte']],
  // Sonderfälle: Sollwerte aus eigener Rechnung, Lohnsteuer mit dem amtlichen Rechner des BMF abgeglichen (siehe verify-brutto-netto.ts).
  ['BruttoNettoRechner', { pvKinder: 'erwachsen' }, ['2.348,17'], ['Trifft das zu, wählen Sie oben', '2.333,25 € 27.999']],
  ['BruttoNettoRechner', { pvKinder: 'unter23' }, ['2.348,17'], ['Trifft das zu, wählen Sie oben']],
  ['BruttoNettoRechner', { kinder: 1 }, ['Wählen Sie dann auch hier Ihre Kinder'], []],
  ['BruttoNettoRechner', { kinder: 1, pvKinder: '1' }, ['2.348,17'], ['Wählen Sie dann auch hier Ihre Kinder', 'Trifft das zu, wählen Sie oben']],
  ['BruttoNettoRechner', { brutto: '7000', kvArt: 'privat', kvPrivatBeitrag: '560', pflegePrivatBeitrag: '60', privatBasisbeitrag: '560' }, ['4.358,75', 'zahlt Ihr Arbeitgeber 310,00 € Zuschuss', 'Private Pflegeversicherung (Ihr Anteil)'], ['139,50', 'Trifft das zu, wählen Sie oben', 'Beitragsbemessungsgrenze der Kranken- und Pflegeversicherung (']],
  ['BruttoNettoRechner', { brutto: '7000', kvArt: 'privat' }, ['Noch kein Ergebnis', 'Private Krankenversicherung', 'Private Pflegeversicherung'], ['Ihr Nettogehalt (monatlich)']],
  ['BruttoNettoRechner', { brutto: '5000', status: 'beamte', kvPrivatBeitrag: '300', pflegePrivatBeitrag: '0' }, ['3.667,00', 'Freiwillig gesetzlich versicherte Beamte bildet der Rechner nicht ab'], ['Zuschuss zur privaten Versicherung (']],
  ['BruttoNettoRechner', { brutto: '1500', status: 'beamte', kvPrivatBeitrag: '200', pflegePrivatBeitrag: '20' }, ['1.257,34'], ['Midijob (Übergangsbereich', 'Mit dem Weihnachtsgeld liegt', 'läge dieses Gehalt unter dem gesetzlichen Mindestlohn']],
  ['BruttoNettoRechner', { brutto: '500', status: 'minijob-befreit' }, ['Ihr Eigenanteil von 3,6 % zur Rentenversicherung entfällt', '500,00 €'], ['482,00']],
  ['BruttoNettoRechner', { status: 'minijob-befreit' }, ['2.333,25', 'Die Befreiung gibt es nur im Minijob'], []],
  ['BruttoNettoRechner', { brutto: '6000' }, ['Beitragsbemessungsgrenze der Kranken- und Pflegeversicherung ('], ['private Krankenversicherung wechseln', 'könnte sich lohnen']],
  ['BruttoNettoRechner', { brutto: '7000' }, ['dürfen Sie auch in eine private Krankenversicherung wechseln'], []],
  ['BruttoNettoRechner', { steuerklasse: 5 }, ['die Steuer für das ganze Jahr bleibt gleich'], ['Steuerklasse 5 hat die höchsten Abzüge']],
  ['BruttoNettoRechner', { brutto: '500', steuerklasse: 6 }, ['Steuerklasse 6 gilt für den Zweitjob'], ['Anspruch auf Wohngeld']],
  ['BruttoNettoRechner', { weihnachtsgeldAktiv: true }, ['1.915,75', 'Angenommen ist die Auszahlung im Dezember'], []],
  ['BruttoNettoRechner', {}, ['23 € bis 26 €', '32 € bis 36 €', '63 € bis 70 €', '11.700 € bis 13.100 €', '508,59 €', '104,63 €', '75,56 €', '676 € und 338 €', 'gesondert steuerfrei', 'Trifft das zu, wählen Sie oben „Nur Kinder ab 25“'], ['25–35 €', '25–40 €', 'RV-befreit', 'oben rechts', 'Lohnsteuerkarte', 'Werte gerundet', '-0,00', 'abhängig von Steuerklasse, Bundesland']],
  ['MinijobRechner', {}, ['578,40', mjKosten({ verdienst: 600 }), 'Mit eigenem Rentenbeitrag oder befreit', '0,139 Rentenpunkte im Jahr', '0,112 Rentenpunkte im Jahr'], ['0 Rentenpunkte', 'NaN']],
  ['MinijobRechner', { verdienst: '25' }, ['−3,80 €', 'Sie zahlen drauf'], ['-3,80']],
  ['MinijobRechner', { verdienst: '100', schonRvPflichtig: true }, ['96,40'], ['Beitrag mindestens aus 175 €)']],
  ['MinijobRechner', { verdienst: '603', krankenversicherung: 'privat' }, [mjKosten({ privatVersichert: true }), 'entfällt, privat versichert'], ['Pauschale Krankenversicherung (1']],
  ['MinijobRechner', { verdienst: '603', ueber30: true }, [mjKosten({ ohneU1: true }), 'Umlagen (U2, Insolvenzgeld)'], []],
  ['MinijobRechner', { verdienst: '603', rv: 'altersrente' }, ['603,00', mjKosten({}), '§ 5 Abs. 4 SGB VI'], ['Mit eigenem Rentenbeitrag oder befreit']],
  ['MinijobRechner', { verdienst: '603', rv: 'befreit' }, ['603,00', 'Zuschläge zur Rente', '0,112 Rentenpunkte im Jahr'], []],
  ['BruttoNettoRechner', { bundesland: 'SN' }, ['2.320,84', 'In Sachsen zahlen Beschäftigte 0,5 Prozentpunkte mehr', 'Es zählt der Arbeitsort'], []],
  ['GehaltserhoehungRechner', { bundesland: 'SN' }, ['Netto/Monat 2.321 € 2.484 €', 'In Sachsen zahlen Beschäftigte'], ['2.333']],
  ['TeilzeitRechner', { bundesland: 'SN' }, ['2.321', 'In Sachsen zahlen Beschäftigte'], ['2.333']],
  ['UeberstundenRechner', { modus: 'verguetung', bundesland: 'SN' }, ['In Sachsen zahlen Beschäftigte'], []],
  ['NebenjobRechner', { bundesland: 'Sachsen' }, ['2.320,84', 'In Sachsen zahlen Beschäftigte'], ['2.333,25']],
  ['NebenjobRechner', {}, ['2.333,25', 'Bundesland und Kirchensteuer', 'Sachsen-Anhalt', 'Abzüge vom Nebenjob 3,6 %', '433,80'], ['In Sachsen zahlen Beschäftigte', 'Steuerbelastung', 'selbst ein Minijob', 'nach der Steuererklärung']],
  ['NebenjobRechner', { nebenjobBrutto: '100' }, ['96,40', 'Abzüge vom Nebenjob 3,6 %'], ['82,45']],
  ['NebenjobRechner', { art: 'steuerkarte' }, ['376,72', 'Abzüge vom Nebenjob 16,3 %', 'nach der Steuererklärung 32,4 %', 'steht in der Aufschlüsselung', 'Ein zweiter Minijob zählt mit dem Hauptjob zusammen'], ['steht unten', 'Ihr Hauptjob liegt im Übergangsbereich']],
  ['NebenjobRechner', { art: 'steuerkarte', nebenjobBrutto: '1000' }, ['670,75', 'Abzüge vom Nebenjob 32,9 %', 'nach der Steuererklärung 46,2 %'], ['zählen beide Jobs zusammen', 'Ein zweiter Minijob']],
  ['NebenjobRechner', { hauptjobBrutto: '1500', art: 'steuerkarte', nebenjobBrutto: '700' }, ['198,33', 'hier 2.200 €. Die Ermäßigung entfällt', 'vom Hauptjob gehen im Monat rund 46 € mehr ab'], ['Beitragsbemessungsgrenze']],
  ['NebenjobRechner', { hauptjobBrutto: '7000', art: 'steuerkarte', nebenjobBrutto: '1000' }, ['106,00', '(5.812,50 € im Monat). Beiträge', '§ 26 Abs. 4 SGB IV'], ['Renten- und Arbeitslosenversicherung', 'Midijob)']],
  ['NebenjobRechner', { hauptjobBrutto: '500' }, ['Ein Hauptjob bis 603 € ist selbst ein Minijob', 'Midijob-Rechner'], ['Netto-Zuwachs', 'Ergebnis kopieren', 'Noch kein Ergebnis']],
  ['NebenjobRechner', { art: 'selbststaendig', nebenjobBrutto: '1000' }, ['689,33', 'Bei mehr als 410 € Gewinn im Jahr'], ['nach der Steuererklärung', 'Ab 410 €']],
  // Klasse VI, 100 €: 3,60 € Rentenbeitrag, kein Mindestbeitrag neben dem Hauptjob; in Klasse I 17,55 €.
  ['BruttoNettoRechner', { brutto: '100', steuerklasse: 6 }, ['gilt neben einem rentenversicherungspflichtigen Hauptjob nicht', '3,60'], ['17,55']],
  ['BruttoNettoRechner', { brutto: '100' }, ['unter 175 € Verdienst mehr', '17,55'], []],
  // Der Rechner halbiert den Zusatzbeitrag selbst; am Feld stand „AN-Anteil“, die Texte nannten 1,5 bis 3 % und 1.100 € Erstattung.
  ['BruttoNettoRechner', {}, ['KV-Zusatzbeitrag Ihrer Krankenkasse', 'Den vollen Satz eintragen', 'zwischen gut 2 % und über 4 %', 'im Schnitt 1.240 €', 'in jeder Kombination dieselbe', 'rund 150 € netto im Jahr'],
    ['KV-Zusatzbeitrag (AN-Anteil)', 'etwa 1,5 %', 'fast keine Lohnsteuer', '1.100 €', 'Dein Nettogehalt', 'separat eintragen', ' pp ']],
  // 1.000 €: 125,33 € Sozialabgaben (lohn-info.de, mit 2,9 % Zusatzbeitrag), in Sachsen 2,84 € mehr.
  ['MidijobRechner', { brutto: '1000' }, ['874,67', '125,33', 'Bundesland und Kirchensteuer'], ['In Sachsen zahlen Beschäftigte']],
  ['MidijobRechner', { brutto: '1000', bundesland: 'Sachsen' }, ['871,83', '128,17', 'In Sachsen zahlen Beschäftigte'], []],
  ['LohnsteuerRechner', { bundesland: 'SN' }, ['400,41', 'Die Lohnsteuer sinkt dadurch etwas'], ['405,50']],
  ['LohnsteuerRechner', {}, ['405,50'], ['400,41', 'In Sachsen zahlen Beschäftigte']],
  // 72.000 € Jahresgehalt, bis 69.750 €: 2,4 % = 1.674,00 €, in Sachsen 2,9 % = 2.022,75 €; allein getragen überall 4,2 % = 2.929,50 €.
  ['GmbhGfRechner', { beherrschend: false, kv: 'gkv' }, ['1.674,00 €'], ['In Sachsen zahlen Beschäftigte']],
  ['GmbhGfRechner', { beherrschend: false, kv: 'gkv', bundesland: 'Sachsen' }, ['2.022,75 €', 'In Sachsen zahlen Beschäftigte'], []],
  ['GmbhGfRechner', { beherrschend: true, kv: 'gkv', bundesland: 'Sachsen' }, ['2.929,50 €'], ['In Sachsen zahlen Beschäftigte']],
  ['KurzarbeitergeldRechner', { bundesland: 'Sachsen' }, ['617,10', '2.320,84', 'In Sachsen zahlen Beschäftigte'], ['2.333,25']],
  ['SteuerklassenVergleichRechner', {}, ['Höchstes Monatsnetto III/V', '4.950,59 €', '122 € Nachzahlung', '220 € Erstattung', '8 € Nachzahlung', '(Faktor 0,980)', 'rund 11.140 €'],
    ['Empfohlene', 'Minijob?', 'Einen Faktor trägt', 'In Sachsen zahlen']],
  ['SteuerklassenVergleichRechner', { bundesland: 'SN' }, ['4.923,93 €', 'rund 11.006 €', '118 € Nachzahlung', 'In Sachsen zahlen Beschäftigte'], ['4.950,59']],
  ['SteuerklassenVergleichRechner', { brutto1: '110000', brutto2: '110000' }, ['Höchstes Monatsnetto III/V oder V/III', '2.232 € Nachzahlung', 'kein Ausgleich', 'Einen Faktor trägt das Finanzamt hier nicht ein'], ['mit Faktor (', '(Faktor']],
  ['SteuerklassenVergleichRechner', { brutto1: '70000', brutto2: '6000' }, ['Minijob? Person 2 verdient höchstens 603 €', 'Tragen Sie dann 0 € ein'], []],
  ['SteuerklassenVergleichRechner', { brutto1: '70000', brutto2: '0' }, ['3.987,58 €', 'Einen Faktor trägt'], ['Minijob?', '(Faktor']],
  ['SteuerklassenVergleichRechner', { brutto1: '0', brutto2: '0' }, ['Noch kein Ergebnis', 'mindestens ein Bruttojahresgehalt (größer als 0)'], ['Höchstes Monatsnetto']],
  ['SteuerklassenVergleichRechner', { pvKinder: '1' }, ['4.982,26 €'], ['4.950,59']], // Eltern erwachsener Kinder: kein Zuschlag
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
