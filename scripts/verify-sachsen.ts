/**
 * Verify-Script: Pflegeversicherung in Sachsen (§ 58 Abs. 3 und 5 SGB XI).
 *
 * Anlass (Karolas Bestandsprüfung des Steuerklassen-Vergleichs, 28.12.2026): Zehn Rechner boten Sachsen zur Auswahl an,
 * rechneten dort aber mit 1,8 statt 2,3 % Arbeitnehmeranteil. Das Netto war bei 3.500 € brutto 12,41 € im Monat zu hoch, die
 * Lohnsteuer ebenfalls, weil der Beitrag in die Vorsorgepauschale eingeht.
 *
 * Sollwerte von Hand, nicht aus der Lib:
 *  - Sätze: Beschäftigte tragen in Sachsen 1 Prozentpunkt allein, den Rest je zur Hälfte: 1 + (3,6 − 1) ÷ 2 = 2,3 %, der
 *    Arbeitgeber 1,3 %. Zuschlag und Abschläge kommen wie überall dazu (§ 55 Abs. 3 SGB XI).
 *  - Lohnsteuer: § 39b Abs. 2 EStG mit PV 2,9 % in der Vorsorgepauschale, § 32a EStG 2026 (Tarif hier eigens nachgebaut).
 *  - Übergangsbereich: lohn-info.de, Beispiel 2026 mit 1.000 €: beitragspflichtige Einnahme 854,06 € und 568,36 €,
 *    Arbeitnehmeranteil 10,23 €, in Sachsen 13,07 € (2,30 % × 568,36 €).
 *
 * Die Anzeige der zehn Rechner prüft Teil 3 von verify-beispielwerte.ts.
 * Ausführen: npx tsx scripts/verify-sachsen.ts
 */
import { istSachsen, pvAnteilAg, pvAnteilAn2026 } from '../lib/berechnungen/pflegeversicherung';
import { berechneArbeitgeberSvMonat, berechneBruttoNetto, BUNDESLAENDER } from '../lib/berechnungen/brutto-netto';
import { BUNDESLAENDER as NAMEN } from '../lib/berechnungen/einkommensteuer';
import { berechneLohnsteuer } from '../lib/berechnungen/lohnsteuer';
import { berechneKurzarbeitergeld } from '../lib/berechnungen/kurzarbeitergeld';
import { berechneNebenjob } from '../lib/berechnungen/nebenjob';
import { berechneSteuerklassenVergleich } from '../lib/berechnungen/steuerklassen-vergleich';
import { KI_TOOLS } from '../lib/ki-rechner/tools';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};
const rund = (n: number, stellen = 2) => Number(n.toFixed(stellen));

// --- 1. Sätze ---
const AN = [2.4, 1.8, 1.55, 1.3, 1.05, 0.8]; // 0 bis 5 Kinder unter 25, in Prozent
for (let k = 0; k <= 5; k++) {
  gleich(`Arbeitnehmeranteil, ${k} Kinder`, rund(pvAnteilAn2026(k) * 100, 4), AN[k]);
  gleich(`Arbeitnehmeranteil Sachsen, ${k} Kinder`, rund(pvAnteilAn2026(k, true, false, true) * 100, 4), rund(AN[k] + 0.5, 4));
}
gleich('Arbeitgeberanteil 1,8 %, in Sachsen 1,3 %', [pvAnteilAg(), pvAnteilAg(true)].map(x => rund(x * 100, 4)), [1.8, 1.3]);
gleich('Nur Sachsen ist Sachsen', [...BUNDESLAENDER.map(b => b.kuerzel), ...NAMEN, '', undefined].filter(istSachsen), ['SN', 'Sachsen']);

// --- 2. Brutto-Netto: Klasse I, kinderlos, Zusatzbeitrag 2,9 %, ohne Kirchensteuer ---
const bn = (bruttoMonat: number, bundesland: string, kinder = 0, steuerklasse: 1 | 6 = 1) => berechneBruttoNetto({
  bruttoMonat, steuerklasse, kirchensteuer: false, kirchensteuersatz: 9, kinderfreibetraege: kinder, kinderUnter25: kinder,
  bundesland, kvArt: 'gesetzlich', kvZusatzbeitrag: 2.9, kvPrivatBeitrag: 0, rvBefreit: false, abrechnungszeitraum: 'monat',
});
function tarif(zvE: number): number { // § 32a Abs. 1 EStG 2026
  const x = Math.floor(zvE);
  if (x <= 12348) return 0;
  if (x <= 17799) { const y = (x - 12348) / 10000; return Math.floor((914.51 * y + 1400) * y); }
  if (x <= 69878) { const z = (x - 17799) / 10000; return Math.floor((173.1 * z + 2397) * z + 1034.87); }
  return Math.floor(0.42 * x - 11135.63);
}
/** Lohnsteuer im Monat, Klasse I: Brutto − 1.230 − 36 − Vorsorgepauschale (RV 9,3 %, KV 8,45 %, PV mit Zuschlag). */
const lohnsteuerHand = (monat: number, pvProzent: number) => {
  const jahr = monat * 12;
  const vorsorge = Math.ceil((Math.floor(jahr * 9.3) + Math.floor(Math.min(jahr, 69750) * (8.45 + pvProzent))) / 100);
  return Math.floor(tarif(jahr - 1266 - vorsorge) * 100 / 12) / 100;
};
for (const [monat, netto, nettoSachsen] of [[2500, 1768.92, 1759.67], [3500, 2333.25, 2320.84], [5812.5, 3536.88, 3518.48]] as const) {
  gleich(`${monat} € außerhalb Sachsens`, bn(monat, 'NW').nettoMonat, netto);
  gleich(`${monat} € in Sachsen`, bn(monat, 'SN').nettoMonat, nettoSachsen);
  gleich(`${monat} €: Kürzel und Name gleich`, bn(monat, 'Sachsen').nettoMonat, nettoSachsen);
  gleich(`${monat} €: Lohnsteuer von Hand`, [bn(monat, 'NW').lohnsteuer, bn(monat, 'SN').lohnsteuer], [lohnsteuerHand(monat, 2.4), lohnsteuerHand(monat, 2.9)]);
}
gleich('3.500 €: Pflegebeitrag 84,00 und 101,50 €', [bn(3500, 'NW').pflegeversicherung, bn(3500, 'SN').pflegeversicherung], [84, 101.5]);
for (const b of BUNDESLAENDER.filter(x => x.kuerzel !== 'SN')) gleich(`3.500 € in ${b.name} wie ohne Angabe`, bn(3500, b.kuerzel).nettoMonat, bn(3500, '').nettoMonat);

// --- 3. Übergangsbereich, Minijob, Klasse VI, Arbeitgeber ---
gleich('1.000 €, Eltern: 10,23 €, in Sachsen 13,07 €', [bn(1000, '', 1).pflegeversicherung, bn(1000, 'SN', 1).pflegeversicherung], [10.23, 13.07]);
gleich('1.000 €, kinderlos: dazu 854,06 × 0,6 % = 5,12 €', bn(1000, 'SN').pflegeversicherung, 18.19);
// Halber Cent: 5.812,50 × 1,8 % = 104,625 €. Bis 28.12.2026 zeigte der Rechner 104,62 €.
gleich('7.000 €, ein Kind: Pflegebeitrag kaufmännisch gerundet', bn(7000, 'NW', 1).pflegeversicherung, 104.63);
gleich('500 € Minijob: kein Unterschied', bn(500, 'SN').nettoMonat, bn(500, '').nettoMonat);
gleich('1.000 € in Klasse VI: 1.000 × 2,9 %', bn(1000, 'SN', 0, 6).pflegeversicherung, 29);
for (const [monat, weniger] of [[500, 0], [1000, 2.84], [3500, 17.5], [8000, 29.07]] as const) { // 8.000 €: 104,625 → 104,63 minus 75,5625 → 75,56
  gleich(`${monat} €: Arbeitgeber zahlt in Sachsen ${weniger} € weniger`,
    rund(berechneArbeitgeberSvMonat(monat, 2.9) - berechneArbeitgeberSvMonat(monat, 2.9, undefined, 'SN')), weniger);
}

// --- 4. Rechner, die darauf aufbauen ---
const lst = (bundesland?: string) => berechneLohnsteuer({ brutto: 3500, steuerklasse: 1, kirchensteuer: false, kirchensteuersatz: 9,
  kinderfreibetraege: 0, kinderUnter25: 0, bundesland, jahresfreibetrag: 0, zeitraum: 'monat' }).lohnsteuerMonat;
gleich('Lohnsteuer-Rechner 3.500 €', [lst(), lst('BY'), lst('SN')], [405.5, 405.5, 400.41]);
const kug = (bundesland?: string) => berechneKurzarbeitergeld({ sollBrutto: 3500, istBrutto: 1750, steuerklasse: 1, mitKind: false,
  kirchensteuer: false, kirchensteuersatz: 9, bundesland })!;
gleich('Kurzarbeitergeld bleibt gleich, das Netto nicht', [kug().kug, kug('Sachsen').kug, kug().nettoSoll, kug('Sachsen').nettoSoll], [617.1, 617.1, 2333.25, 2320.84]);
const nj = (land: 'Bayern' | 'Sachsen') => berechneNebenjob(3500, 'steuerkarte', 1000, false, land)!;
gleich('Nebenjob 1.000 € in Klasse VI: 21,75 und 22,25 % Sozialabgaben', [nj('Bayern').nebenjobSozialversicherung, nj('Sachsen').nebenjobSozialversicherung], [217.5, 222.5]);
gleich('Nebenjob: Netto des Hauptjobs', [nj('Bayern').hauptjobNettoMonat, nj('Sachsen').hauptjobNettoMonat], [2333.25, 2320.84]);
const skv = berechneSteuerklassenVergleich({ bruttoJahr1: 55000, bruttoJahr2: 35000, kirchensteuer1: false, kirchensteuer2: false,
  kirchensteuersatz: 9, kinderfreibetraege: 0, bundesland: 'SN' });
gleich('Steuerklassen-Vergleich: III/V und Jahressteuer in Sachsen (BMF-Steuerrechner: 11.006 €)', [skv.kombinationen[0].nettoGesamtMonat, skv.jahressteuerSplitting], [4923.93, 11006]);
const werkzeug = KI_TOOLS.find(t => t.name === 'berechne_brutto_netto')!;
const ki = (sachsen?: boolean) => (werkzeug.run({ bruttoMonat: 3500, steuerklasse: 1, kirchensteuer: false, kirchensteuersatz: 9, sachsen,
  kinderfreibetraege: 0, kvZusatzbeitrag: 2.9 }) as { nettoMonat: number }).nettoMonat;
gleich('KI-Rechner: ohne Angabe, nein, ja', [ki(), ki(false), ki(true)], [2333.25, 2333.25, 2320.84]);

for (const f of fehler) console.error('  ✗ ' + f);
console.log(`Sachsen: ${ok} Prüfungen grün, ${fehler.length} rot`);
process.exit(fehler.length > 0 ? 1 : 0);
