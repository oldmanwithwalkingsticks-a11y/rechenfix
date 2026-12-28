/**
 * Verify-Script für den Nebenjob-Rechner (lib/berechnungen/nebenjob.ts).
 *
 * Anlass (28.12.2026): Der Rechner nannte Steuern und Sozialabgaben zusammen „Steuerbelastung“, zog im Minijob unter 175 € den
 * Mindestbeitrag zur Rentenversicherung ab, obwohl er neben einem rentenversicherungspflichtigen Hauptjob nicht gilt, und
 * berechnete die Sozialabgaben eines zweiten Jobs, als gäbe es den ersten nicht.
 *
 * Die Sollwerte kommen aus dem Gesetz und sind hier eigens gerechnet, nicht aus der Lib übernommen:
 *  - Übergangsbereich mit dem gesamten Arbeitsentgelt beider Jobs (§ 20 Abs. 2 und 2a SGB IV, 2026: F = 0,6619, Grenze 603 €)
 *  - Beiträge beider Jobs zusammen nur bis zur Beitragsbemessungsgrenze (§ 22 Abs. 2 SGB IV, 2026: 5.812,50 € und 8.450 €)
 *  - Minijob neben dem Hauptjob: 3,6 % (18,6 % minus 15 %), auch unter 175 € (Minijob-Zentrale, „Rentenversicherungspflicht“)
 *  - Nachzahlung oder Erstattung: aus einer eigenen Rechnung in Python (Tarif § 32a EStG 2026, Vorsorge § 10 EStG)
 *
 * Ausführen: npx tsx scripts/verify-nebenjob.ts
 */
import { berechneNebenjob, istHauptjobMinijob, type NebenjobArt } from '../lib/berechnungen/nebenjob';
import { berechneBruttoNetto } from '../lib/berechnungen/brutto-netto';
import type { Bundesland } from '../lib/berechnungen/einkommensteuer';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};
const nj = (haupt: number, art: NebenjobArt, neben: number, land: Bundesland = 'Nordrhein-Westfalen', kirche = false) => berechneNebenjob(haupt, art, neben, kirche, land)!;

// --- 1. Minijob neben dem Hauptjob: 3,6 %, auch unter 175 € ---
for (const [neben, beitrag] of [[50, 1.8], [100, 3.6], [174, 6.26], [175, 6.3], [450, 16.2], [603, 21.71]] as const) {
  gleich(`Minijob ${neben} €: Rentenbeitrag`, nj(3500, 'minijob', neben).nebenjobSozialversicherung, beitrag);
  gleich(`Steuerkarte ${neben} €: derselbe Rentenbeitrag`, nj(3500, 'steuerkarte', neben).nebenjobSozialversicherung, beitrag);
}
const rv = (monat: number, steuerklasse: 1 | 6) => berechneBruttoNetto({ bruttoMonat: monat, steuerklasse, kirchensteuer: false, kirchensteuersatz: 9, kinderfreibetraege: 0, kinderUnter25: 0,
  bundesland: '', kvArt: 'gesetzlich', kvZusatzbeitrag: 2.9, kvPrivatBeitrag: 0, rvBefreit: false, abrechnungszeitraum: 'monat' }).rentenversicherung;
gleich('Brutto-Netto-Rechner, 100 €: Mindestbeitrag in Klasse I, nicht in Klasse VI', [rv(100, 1), rv(100, 6)], [17.55, 3.6]);

// --- 2. Zweiter Job über der Minijob-Grenze ---
/** Arbeitnehmeranteil für ein Entgelt nach dem Gesetz, kinderlos, ungerundet. */
function beitrag(entgelt: number, sachsen: boolean): number {
  const g = 603, f = 0.6619, kv = 0.073 + 0.0145, pv = sachsen ? 0.023 : 0.018, zuschlag = 0.006, rvAv = 0.093 + 0.013;
  if (entgelt <= 2000) {
    const arbeitnehmer = 2000 / (2000 - g) * (entgelt - g);
    const gesamt = f * g + (2000 / (2000 - g) - g / (2000 - g) * f) * (entgelt - g);
    return arbeitnehmer * (kv + pv + rvAv) + gesamt * zuschlag;
  }
  return Math.min(entgelt, 5812.5) * (kv + pv + zuschlag) + Math.min(entgelt, 8450) * rvAv;
}
const zuGross: string[] = [];
let paare = 0;
for (const land of ['Nordrhein-Westfalen', 'Sachsen'] as const) {
  for (const haupt of [603.01, 700, 1000, 1500, 1999.99, 2000, 2000.01, 3500, 5000, 5500, 5812.5, 7000, 8000, 8450, 9000, 12000]) {
    for (const neben of [603.01, 700, 1000, 1400, 2500, 6000]) {
      const soll = beitrag(haupt + neben, land === 'Sachsen') - beitrag(haupt, land === 'Sachsen');
      const ist = nj(haupt, 'steuerkarte', neben, land).nebenjobSozialversicherung;
      paare++;
      if (Math.abs(ist - soll) > 0.035) zuGross.push(`${land} ${haupt}+${neben}: ist ${ist}, soll ${soll.toFixed(2)}`); // je Zweig auf Cent gerundet
    }
  }
}
gleich(`Sozialabgaben beider Jobs zusammen minus Hauptjob (${paare} Paare)`, zuGross, []);
// Von Hand: 312,50 × 11,15 % + 1.000 × 10,6 % · 1.000 × 10,6 % · 450 × 10,6 % · 2.200 × 21,75 % − 280,17 €
for (const [haupt, neben, soll] of [[3500, 1000, 217.5], [5500, 1000, 140.84], [7000, 1000, 106], [8000, 1000, 47.7], [9000, 1000, 0], [1500, 700, 198.33], [1000, 700, 216.78]] as const) {
  gleich(`${haupt} € und ${neben} €: Sozialabgaben`, nj(haupt, 'steuerkarte', neben).nebenjobSozialversicherung, soll);
}

// --- 3. Prozentwerte und Steuererklärung ---
const werte = (haupt: number, art: NebenjobArt, neben: number) => {
  const e = nj(haupt, art, neben);
  return [e.nebenjobNettoMonat, e.abzuegeNebenjobProzent, e.steuerNachErklaerungJahr, e.abzuegeNachErklaerungProzent];
};
gleich('Minijob 450 €', werte(3500, 'minijob', 450), [433.8, 3.6, 0, 3.6]);
gleich('3500 € und 450 €, steuerkarte', werte(3500, 'steuerkarte', 450), [376.72, 16.3, 871.04, 32.4]);
gleich('3500 € und 1000 €, steuerkarte', werte(3500, 'steuerkarte', 1000), [670.75, 32.9, 1597, 46.2]);
gleich('3500 € und 1500 €, steuerkarte', werte(3500, 'steuerkarte', 1500), [999.17, 33.4, 2432.04, 46.9]);
gleich('1000 € und 700 €, steuerkarte', werte(1000, 'steuerkarte', 700), [405.06, 42.1, -437.92, 36.9]);
gleich('7000 € und 1000 €, steuerkarte', werte(7000, 'steuerkarte', 1000), [782.25, 21.8, 3385.29, 50]);
gleich('3500 € und 1000 €, selbststaendig', werte(3500, 'selbststaendig', 1000), [689.33, 31.1, 0, 31.1]);

// --- 4. Hauptjob, der selbst ein Minijob ist ---
gleich('Hauptjob bis 603 € ist ein Minijob', [0, 500, 603, 603.01].map(istHauptjobMinijob), [false, true, true, false]);
gleich('Dann kein Ergebnis', [berechneNebenjob(500, 'steuerkarte', 450, false), berechneNebenjob(603, 'minijob', 450, false), berechneNebenjob(603, 'selbststaendig', 450, false)], [null, null, null]);
gleich('Leere oder unmögliche Eingaben: kein Ergebnis', [[0, 450], [3500, 0], [NaN, 450], [3500, NaN], [-5, 450]].map(([h, n]) => berechneNebenjob(h, 'minijob', n, false)), [null, null, null, null, null]);

// --- 5. Erklärungen ---
const text = (haupt: number, neben: number, art: NebenjobArt = 'steuerkarte') => nj(haupt, art, neben).zusammenrechnung;
gleich('Keine Erklärung, wo nichts zusammengerechnet wird', [text(3500, 1000), text(3500, 450), text(1500, 450), text(7000, 450, 'minijob'), text(7000, 1000, 'selbststaendig')], ['', '', '', '', '']);
gleich('Übergangsbereich: kleiner oder entfällt', [text(1000, 700).includes('hier 1.700 €. Die Ermäßigung wird kleiner'), text(1500, 700).includes('hier 2.200 €. Die Ermäßigung entfällt')], [true, true]);
gleich('Mehrabzug im Hauptjob: 342,11 × 1.000 ÷ 1.700 − 125,33 und 326,25 − 280,17', [text(1000, 700).includes('rund 76 € mehr ab'), text(1500, 700).includes('rund 46 € mehr ab')], [true, true]);
gleich('Beitragsbemessungsgrenze: erst eine, dann beide', [text(5500, 1000).includes('Rentenversicherung') || text(5500, 1000).includes('Arbeitslosenversicherung'), text(8000, 1000).includes('Renten- und Arbeitslosenversicherung (8.450 €)')], [false, true]);

for (const f of fehler) console.error('  ✗ ' + f);
console.log(`Nebenjob: ${ok} Prüfungen grün, ${fehler.length} rot`);
process.exit(fehler.length > 0 ? 1 : 0);
