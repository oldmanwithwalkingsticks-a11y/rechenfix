/**
 * Prüfskript für lib/berechnungen/heizpreise.ts, heizkosten.ts und waermepumpe.ts und die Texte beider Rechner.
 *
 * Anlass (25.12.2026): Preise und Verbräuche standen ohne Quelle da, Heizöl kostete im einen Rechner 11, im anderen 13 ct/kWh.
 * Der Wärmepumpen-Rechner nahm die eingekaufte Energie als Wärme und überging die Jahresrechnung bei Öl, Strom und Fernwärme.
 *
 * Sollwerte mit einer eigenen Rechnung in Python aus den Quellen bestimmt, nicht aus der Lib übernommen.
 *
 * Aufruf: npx tsx scripts/verify-heizpreise.ts
 * Exit 0 = alle Fälle grün, Exit 1 = mindestens ein Fall rot.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CO2_JE_KWH, co2Aufschlag, ERDWAERME_ANSCHAFFUNG, GASHEIZUNG_NETTO, gasheizungBrutto, gleicheWaerme, HEIZPREIS, HEIZPREIS_ZULETZT, heizzahlenFuerKi,
  JAZ_GEMESSEN, NUTZUNGSGRAD, preisHinweis, VERBRAUCH_BAUJAHR, VERBRAUCH_GAS, wartungJahr, WP_ANSCHAFFUNG, type Baujahr, type Heizart,
} from '../lib/berechnungen/heizpreise';
import { berechneHeizkosten, getEnergietraegerDefaults, vergleicheHeizkosten, type Energietraeger } from '../lib/berechnungen/heizkosten';
import { berechneWaermepumpe, waermepumpeStart, type AlteHeizung, type WaermepumpeEingabe } from '../lib/berechnungen/waermepumpe';
import { berechneBalkonSolar } from '../lib/berechnungen/balkon-solar';
import { STROMMIX_CO2 } from '../lib/berechnungen/strompreis';
import { wohnenRechner } from '../lib/rechner-config/wohnen';
import { KI_TOOLS } from '../lib/ki-rechner/tools';
import { TERMINE } from '../lib/termine';
import captions from '../lib/social/captions.json';

let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}
const datei = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const rund = (n: number, stellen: number) => Math.round(n * 10 ** stellen) / 10 ** stellen;

// 1. Preise, Nutzungsgrade, Wartung, CO₂: [Heizung, ct/kWh, Nutzungsgrad, Wartung brutto, kg CO₂ je kWh]
const WERTE: [Heizart, number, number, number, number][] = [
  ['gas', 12.2, 0.89, 360, 0.1814],
  ['oel', 13.3, 0.93, 480, 0.2664],
  ['fernwaerme', 15.6, 0.95, 180, 0.28],
  ['waermepumpe', 26, 3.4, 480, 0.344],
  ['pellets', 8.5, 0.95, 1900, 0.036],
  ['elektro', 27.6, 1, 120, 0.344],
];
for (const [h, preis, grad, wartung, co2] of WERTE) {
  pruefe(`Preis ${h}`, HEIZPREIS[h], preis);
  pruefe(`Nutzungsgrad ${h}`, NUTZUNGSGRAD[h], grad);
  pruefe(`Wartung ${h}`, wartungJahr(h), wartung);
  pruefe(`CO₂ ${h}`, rund(CO2_JE_KWH[h], 4), co2);
}
pruefe('Letzte Preise', HEIZPREIS_ZULETZT, { gas: 13.8, oel: 15.8, pellets: 9.3 });
pruefe('CO₂-Preis im Gas- und Ölpreis', [co2Aufschlag('gas', 55), co2Aufschlag('gas', 65), co2Aufschlag('oel', 55), co2Aufschlag('oel', 65)].map((n) => rund(n, 2)), [1.19, 1.4, 1.74, 2.06]);
pruefe('Anschaffung', [WP_ANSCHAFFUNG, ERDWAERME_ANSCHAFFUNG, gasheizungBrutto(GASHEIZUNG_NETTO.von), gasheizungBrutto(GASHEIZUNG_NETTO.bis)], [35000, 55000, 14000, 20000]);
pruefe('Verbrauch nach Baujahr', (Object.keys(VERBRAUCH_BAUJAHR) as Baujahr[]).map((b) => VERBRAUCH_BAUJAHR[b].verbrauch), [150, 135, 115, 90, 60]);
pruefe('Vorgabe Gas', VERBRAUCH_GAS, 140);

// 2. Heizkosten: [m², kWh/m², eingegeben für, dann je Heizung kWh/m² und € im Jahr]
const TRAEGER: Energietraeger[] = ['gas', 'oel', 'fernwaerme', 'waermepumpe', 'pellets'];
const VERGLEICH: [number, number, Energietraeger, [number, number][]][] = [
  [80, 140, 'gas', [[140, 1366.4], [134, 1425.76], [131.2, 1637.38], [36.6, 761.28], [131.2, 892.16]]],
  [100, 140, 'gas', [[140, 1708], [134, 1782.2], [131.2, 2046.72], [36.6, 951.6], [131.2, 1115.2]]],
  [120, 36.6, 'waermepumpe', [[139.8, 2046.67], [133.8, 2135.45], [131, 2452.32], [36.6, 1141.92], [131, 1336.2]]],
  [65.5, 200, 'oel', [[209, 1670.12], [200, 1742.3], [195.8, 2000.68], [54.7, 931.54], [195.8, 1090.12]]],
  [100, 60, 'gas', [[60, 732], [57.4, 763.42], [56.2, 876.72], [15.7, 408.2], [56.2, 477.7]]],
  [90, 110, 'fernwaerme', [[117.4, 1289.05], [112.4, 1345.43], [110, 1544.4], [30.7, 718.38], [110, 841.5]]],
];
for (const [flaeche, verbrauch, fuer, soll] of VERGLEICH) {
  pruefe(`Vergleich ${flaeche} m², ${verbrauch} kWh ${fuer}`, vergleicheHeizkosten(flaeche, verbrauch, fuer).map((z) => [z.key, z.verbrauchProQm, z.kostenJahr]), TRAEGER.map((t, i) => [t, ...soll[i]]));
}
pruefe('Vergleich mit eigenem Ölpreis', vergleicheHeizkosten(100, 140, 'gas', { oel: 15.8 }).find((z) => z.key === 'oel')!.kostenJahr, 2117.2);
pruefe('Heizkosten 80 m² Gas', berechneHeizkosten({ wohnflaeche: 80, energietraeger: 'gas', verbrauchProQm: 140, preisProKwh: 12.2 }), { verbrauchGesamt: 11200, kostenJahr: 1366.4, kostenMonat: 113.87, kostenProQm: 17.08 });
pruefe('Heizkosten: leere Eingabe', [NaN, 0, -5].map((f) => berechneHeizkosten({ wohnflaeche: f, energietraeger: 'gas', verbrauchProQm: 140, preisProKwh: 12.2 })), [null, null, null]);
pruefe('Vorgaben des Rechners', TRAEGER.map((t) => [getEnergietraegerDefaults(t).verbrauch, getEnergietraegerDefaults(t).preis]), [[140, 12.2], [134, 13.3], [131.2, 15.6], [36.6, 26], [131.2, 8.5]]);
pruefe('Gleiche Heizung bleibt unverändert', gleicheWaerme(123.456, 'gas', 'gas'), 123.456);

// 3. Wärmepumpe: [Abweichung vom Start, kWh alt, kWh Wärme, kWh Strom, € alt, € WP, Ersparnis, Eigenanteil, Jahre, Gesamt, kg alt, kg WP, %]
type WpSoll = [number, number, number, number, number, number, number, number | null, number, number, number, number];
const WP: [string, AlteHeizung, Partial<WaermepumpeEingabe>, WpSoll][] = [
  ['Start', 'gas', {}, [16393, 14590, 4291, 2360, 1595.72, 764.28, 26600, 34.8, -11314.37, 2974, 1476, 50]],
  ['70 % Förderung', 'gas', { foerderungProzent: 70 }, [16393, 14590, 4291, 2360, 1595.72, 764.28, 15400, 20.15, -114.37, 2974, 1476, 50]],
  ['80 % Förderung', 'gas', { foerderungProzent: 80 }, [16393, 14590, 4291, 2360, 1595.72, 764.28, 12600, 16.49, 2685.63, 2974, 1476, 50]],
  ['Öl', 'oel', {}, [15038, 13985, 4113, 2480, 1549.44, 930.56, 26600, 28.58, -7988.77, 4006, 1415, 65]],
  ['Nachtspeicher', 'elektro', {}, [7246, 7246, 2131, 2120, 1034.13, 1085.87, 26600, 24.5, -4882.69, 2493, 733, 71]],
  ['Fernwärme', 'fernwaerme', {}, [12821, 12179, 3582, 2180, 1411.37, 768.63, 26600, 34.61, -11227.45, 3590, 1232, 66]],
  ['JAZ 2,6', 'gas', { jaz: 2.6 }, [16393, 14590, 5612, 2360, 1939.02, 420.98, 26600, 63.19, -18180.33, 2974, 1930, 35]],
  ['Erdwärme', 'gas', { jaz: 4.3 }, [16393, 14590, 3393, 2360, 1362.2, 997.8, 26600, 26.66, -6643.92, 2974, 1167, 61]],
  ['keine Ersparnis', 'gas', { jaz: 1.5, strompreis: 37 }, [16393, 14590, 9727, 2360, 4078.91, -1718.91, 26600, null, -60978.14, 2974, 3346, -13]],
  ['geschätzt, Gas', 'gas', { heizkostenBekannt: false }, [18000, 16020, 4712, 2556, 1705.06, 850.94, 26600, 31.26, -9581.18, 3265, 1621, 50]],
  ['geschätzt, Öl', 'oel', { heizkostenBekannt: false, wohnflaeche: 150, baujahr: 'bis2002' }, [16508, 15352, 4515, 2675.57, 1654.01, 1021.56, 26600, 26.04, -6168.84, 4398, 1553, 65]],
  ['geschätzt, Fernwärme, 25 Jahre', 'fernwaerme', { heizkostenBekannt: false, wohnflaeche: 1000, baujahr: 'bis2009', jahre: 25 }, [84316, 80100, 23559, 13333.26, 6605.29, 6727.97, 26600, 3.95, 141599.23, 23608, 8104, 66]],
  ['eigene Preise', 'gas', { heizkostenAktuell: 3500, preisAlt: 13.8, strompreis: 31.2, jaz: 3, anschaffungskosten: 25000, foerderungProzent: 46, jahre: 15 }, [25362, 22572, 7524, 3860, 2827.54, 1032.46, 13500, 13.08, 1986.96, 4601, 2588, 44]],
  ['ohne Förderung', 'gas', { heizkostenAktuell: 500, anschaffungskosten: 20000, foerderungProzent: 0, jahre: 10 }, [4098, 3648, 1073, 860, 758.93, 101.07, 20000, 197.88, -18989.3, 743, 369, 50]],
];
for (const [name, heizung, abweichung, soll] of WP) {
  const e = berechneWaermepumpe({ ...waermepumpeStart(heizung), ...abweichung })!;
  pruefe(`Wärmepumpe ${name}`, [
    e.verbrauchAlt, e.waermebedarfKwh, e.stromverbrauchWp, e.betriebskostenAlt, e.betriebskostenWp, e.ersparnisJaehrlich, e.nettoInvestition,
    isFinite(e.amortisationJahre) ? e.amortisationJahre : null, e.gesamtersparnis, e.co2Alt, e.co2Wp, e.co2ErsparnisProzent,
  ], soll);
}
const start = waermepumpeStart();
pruefe('Wärmepumpe: leere und unmögliche Eingaben', ([
  { heizkostenAktuell: NaN }, { heizkostenAktuell: 0 }, { preisAlt: 0 }, { preisAlt: NaN }, { strompreis: NaN }, { jaz: 0 }, { jaz: NaN }, { anschaffungskosten: NaN }, { anschaffungskosten: 0 },
  { heizkostenBekannt: false, wohnflaeche: NaN }, { heizkostenBekannt: false, wohnflaeche: 0 },
] as Partial<WaermepumpeEingabe>[]).filter((a) => berechneWaermepumpe({ ...start, ...a }) !== null), []);
pruefe('Wärmepumpe: leere Förderquote zählt als 0 %', berechneWaermepumpe({ ...start, foerderungProzent: NaN })!.nettoInvestition, 35000);

// 4. Texte beider Rechner
const text = (slug: string) => JSON.stringify(wohnenRechner.find((r) => r.slug === slug));
const hk = text('heizkosten-rechner');
const wp = text('waermepumpen-rechner');
const fehlt = (quelle: string, stellen: string[]) => stellen.filter((s) => !quelle.includes(s));
const steht = (quelle: string, stellen: (string | RegExp)[]) => stellen.filter((s) => (typeof s === 'string' ? quelle.includes(s) : s.test(quelle))).map(String);
pruefe('Heizkosten-Text: Ergebnisse', fehlt(hk, [
  '1.366 € pro Jahr (114 €/Monat)', '1.708 €', '1.782 €', '2.047 €', '952 €', '1.115 €', '17,08 €', '9,52 €', '1.141,92 €', '95,16 €', '142,33 €', '15,62 €', '18,18 €', '1.493 €',
  '12,2 ct', '13,3 ct', '15,6 ct', '8,5 ct', '13,8 ct', '15,8 ct', '9,3 ct', '31,2 ct', '92 €', '170 €', '2,5 t', '1,3 t', '1,2 bis 1,4 ct', '1,7 bis 2,1 ct', '2,3 ct',
]), []);
pruefe('Wärmepumpen-Text: Ergebnisse', fehlt(wp, [
  '16.393 kWh', '14.590 kWh', '4.291 kWh', '1.596 €/Jahr', '2.360 €/Jahr', '764 €', '26.600 €', '15.400 €', '12.600 €', 'rund 35 Jahre', 'rund 20 Jahre', 'rund 16 Jahre',
  '1.459 €', '421 € im Jahr', '616 € im Jahr', '998 € im Jahr', '1.106 € im Jahr', '1.337 €', '1.027 €', 'rund 1,9', 'rund 2,7', '222 €', '100 € im Jahr', '50 % weniger', '36.397 €', '55.000 €',
]), []);
pruefe('Texte: alte und falsche Angaben sind weg', [hk, wp].flatMap((t) => steht(t, [
  '28 ct', '1.680 €', '1.344 €', '544 €', '~', 'Heizlast unter', 'TA-Lärm', '3,8 (Sole', '3,8 bei', 'Ende 2028', 'auf 17 %', '1.300 €', 'Fassung 21.12.2023', 'Heizspiegel',
  'Jahr für Jahr', /zuerst den Vertrag/, /Antrag muss vor Vertrag/, '2,0–2,5', '12–18 Jahre', '✓', '"url":"https://www.destatis.de"', '"url":"https://www.bmwk.de"', '"url":"https://www.gesetze-im-internet.de/"',
])), []);
pruefe('Meta-Beschreibungen bis 155 Zeichen', ['heizkosten-rechner', 'waermepumpen-rechner'].filter((s) => wohnenRechner.find((r) => r.slug === s)!.metaDescription.length > 155), []);
pruefe('Förderung: richtige Reihenfolge und Mindest-JAZ', fehlt(wp, ['schon geschlossener Vertrag', 'aufschiebende Bedingung', 'mindestens 3,0, für alle Arten', 'Ökodesign-Verordnung', '36 Monate', '31. Januar 2027']), []);
pruefe('Jede Quelle hat eine Adresse', ['heizkosten-rechner', 'waermepumpen-rechner'].flatMap((s) => wohnenRechner.find((r) => r.slug === s)!.quellen!.filter((q) => !q.url).map((q) => q.titel)), []);

// 5. Hinweise unter den Preisfeldern
const HINWEISE: [Heizart, string[]][] = [
  ['gas', ['1. April 2026', '1. Oktober 2026', '13,8 ct']],
  ['oel', ['133 € je 100 Liter', '158 €', '15,8 ct']],
  ['fernwaerme', ['12,5 bis 17,5 ct']],
  ['pellets', ['423 € je Tonne', '463 €', '9,3 ct']],
  ['elektro', ['Nachtspeicherstrom']],
  ['waermepumpe', ['31,2 ct', '2,3 ct', '2027']],
];
for (const [h, stellen] of HINWEISE) pruefe(`Hinweis ${h}`, fehlt(preisHinweis(h), stellen), []);

// 6. Keine Preise in den Komponenten, KI-Anweisungen aus der Lib
for (const k of ['HeizkostenRechner', 'WaermepumpeRechner']) {
  pruefe(`${k}: keine getippten Vorgaben`, steht(datei(`components/rechner/${k}.tsx`), [/useState\('(12|13|14|26|28|30000)'\)/, /placeholder="(12|28|140|30000)"/, /\d+([.,]\d+)? ?ct\b/]), []);
}
pruefe('Fix erklärt: Zahlen aus der Lib', fehlt(datei('app/api/explain/route.ts'), ['${heizzahlenFuerKi()}', "'Wärmepumpen-Rechner': `"]), []);
pruefe('Fix erklärt: Preise', fehlt(heizzahlenFuerKi(), ['Gas 12,2', 'Heizöl 13,3', 'Fernwärme 15,6', 'Wärmepumpenstrom 26', 'Pellets 8,5', '128 kWh', '149']), []);
const tool = JSON.stringify(KI_TOOLS.find((t) => t.name === 'berechne_heizkosten')!.input_schema);
pruefe('KI-Rechner: Vorgaben', fehlt(tool, ['gas 140, oel 134, fernwaerme 131.2, waermepumpe 36.6, pellets 131.2', 'gas 12.2, oel 13.3, fernwaerme 15.6, waermepumpe 26, pellets 8.5']), []);

// 7. Strommix in den Solarrechnern: 684 kWh × 0,344 = 235 kg, 6.800 kWh = 2,3 t
pruefe('Strommix', STROMMIX_CO2.kgJeKwh, 0.344);
pruefe('Balkonkraftwerk: 684 kWh', berechneBalkonSolar(800, 'sued', 'aufstaenderung', 2500, 33, 400)!.co2ErsparungKg, 235);
pruefe('Solar-Texte', [...fehlt(text('photovoltaik-rechner'), ['6.800 kWh × 0,344 kg', '≈ 2,3 t', '344 g CO₂']), ...fehlt(text('balkon-solar-rechner'), ['684 kWh × 0,344 kg', '≈ 235 kg'])], []);
pruefe('Solar: kein alter Faktor', steht(datei('components/rechner/PhotovoltaikRechner.tsx') + datei('lib/berechnungen/balkon-solar.ts'), ['0.38']), []);

// 8. Social-Texte
const s = (captions as { captions: Record<string, { captionIg: string; captionFb: string; socialHeadline: string }> }).captions;
for (const feld of ['captionIg', 'captionFb'] as const) {
  pruefe(`Social Heizkosten ${feld}`, fehlt(s['heizkosten-rechner'][feld], ['140 kWh/m² × 12,2 ct → 1.366 €', '131,2 kWh/m² × 15,6 ct → 1.637 €', '36,6 kWh/m² Strom × 26 ct → 761 €', 'rund 150 kWh', 'rund 60']), []);
  pruefe(`Social Wärmepumpe ${feld}`, fehlt(s['waermepumpen-rechner'][feld], ['2.360 € im Jahr', 'Strom 1.116 € + Wartung 480 € → 1.596 €', '764 € im Jahr', '26.600 €', 'rund 35 Jahren', 'rund 20 Jahre', 'rund 16']), []);
}
pruefe('Social: Kacheln', [s['heizkosten-rechner'].socialHeadline, s['waermepumpen-rechner'].socialHeadline], ['1.366 € / Jahr', '16–35 Jahre']);

// 9. Pflege
pruefe('Termine', ['heizpreise-oel-pellets', 'heizpreise-monitoringbericht', 'heizdaten-kww', 'co2-preis-2028', 'beg-degression'].filter((id) => !TERMINE.some((t) => t.id === id)), []);
pruefe('Jahresarbeitszahl gemessen', [JAZ_GEMESSEN.luft, JAZ_GEMESSEN.erdreich], [{ anlagen: 49, mittel: 3.4, von: 2.6, bis: 4.9 }, { anlagen: 13, mittel: 4.3, von: 3.6, bis: 5.4 }]);

const gesamt = gruen + rot.length;
if (rot.length > 0) {
  for (const zeile of rot) console.error(`ROT  ${zeile}`);
  console.error(`verify-heizpreise: ${rot.length} von ${gesamt} Fällen rot`);
  process.exit(1);
}
console.log(`verify-heizpreise: ${gesamt}/${gesamt} Fälle grün`);
