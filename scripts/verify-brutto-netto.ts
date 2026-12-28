/**
 * Verify-Script für die Sonderfälle des Brutto-Netto-Rechenkerns: privat Versicherte, Beamte, Kinderangaben zur Pflegeversicherung.
 *
 * Anlass (Karola-Bericht vom 28.12.2026): Für gesetzlich Versicherte stimmte jeder Betrag, aber
 *   - „Privat“ zog den gesetzlichen Pflegebeitrag samt Zuschlag für Kinderlose ab (7.000 €: 139,50 €; §§ 20, 23 SGB XI),
 *   - „RV-befreit (z. B. Beamte)“ ließ Arbeitslosen- und Pflegeversicherung stehen (§ 27 Abs. 1 Nr. 1 SGB III),
 *   - „0 (kinderlos)“ rechnete den Zuschlag auch Eltern erwachsener Kinder und Versicherten unter 23 (§ 55 Abs. 3 SGB XI),
 *   - die Lohnsteuer privat Versicherter kannte weder Arbeitgeberzuschuss noch Basisbeitrag (§ 39b Abs. 2 Satz 5 Nr. 3 Buchst. d EStG).
 *
 * Teil 1: Lohnsteuer gegen den amtlichen Rechner des BMF (bmf-steuerrechner.de, Lohnsteuer 2026, abgelesen am 28.12.2026). Er kennt
 *         den Basisbeitrag und den Zuschuss als Eingaben; die Fälle hier sind so gewählt, dass die Lib auf dieselben Beträge kommt.
 * Teil 2: Netto gegen eine eigene Rechnung nach dem Gesetz (Python, ohne diese Lib; 8.000 Zufallsfälle ohne Abweichung am 28.12.2026).
 *
 * Ausführen: npx tsx scripts/verify-brutto-netto.ts
 */
import { berechneBruttoNetto, type BruttoNettoEingabe } from '../lib/berechnungen/brutto-netto';
import { berechneLohnsteuerPAP2026 } from '../lib/berechnungen/_lohnsteuer-pap-2026';
import { monatsanteilPAP } from '../lib/berechnungen/lohnsteuer';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (ist === soll) ok++;
  else fehler.push(`${name}: ist ${ist}, soll ${soll}`);
};

// ── Teil 1: amtlicher Lohnsteuerrechner ─────────────────────────────────────────────────────────
type SK = 1 | 2 | 3 | 4 | 5 | 6;
/** Monatsbrutto, Klasse, Basisbeitrag und Zuschuss im Monat, Beamte, Lohnsteuer laut BMF */
const AMTLICH: [number, SK, number, number, boolean, number][] = [
  [7000, 1, 560, 350, false, 1606.08],
  [7000, 3, 700, 400, false, 978],
  [9000, 1, 120, 60, false, 2411.08],
  [3000, 6, 400, 200, false, 792.16],
  [5000, 1, 300, 0, true, 1033],
  [4200, 4, 250, 0, true, 768],
  [3000, 5, 150, 0, true, 801.66],
];
for (const [brutto, steuerklasse, basis, zuschuss, beamte, soll] of AMTLICH) {
  const { lstJahr } = berechneLohnsteuerPAP2026({
    jahresBrutto: brutto * 12, steuerklasse,
    vorsorge: { kvArt: 'privat', kvPrivatBeitragJahr: (basis - zuschuss) * 12, rvBefreit: beamte, avFrei: beamte },
  });
  gleich(`BMF ${brutto} € Klasse ${steuerklasse}${beamte ? ' Beamte' : ''}, Basis ${basis}, Zuschuss ${zuschuss}`, monatsanteilPAP(lstJahr), soll);
}

// ── Teil 2: Netto aus eigener Rechnung ──────────────────────────────────────────────────────────
const rechne = (bruttoMonat: number, mehr: Partial<BruttoNettoEingabe> = {}) => berechneBruttoNetto({
  bruttoMonat, steuerklasse: 1, kirchensteuer: false, kirchensteuersatz: 9, kinderfreibetraege: 0, kinderUnter25: 0, bundesland: 'NW',
  kvArt: 'gesetzlich', kvZusatzbeitrag: 2.9, kvPrivatBeitrag: 0, rvBefreit: false, abrechnungszeitraum: 'monat', ...mehr,
});
const zeile = (e: ReturnType<typeof berechneBruttoNetto>) =>
  [e.lohnsteuer, e.krankenversicherung, e.rentenversicherung, e.arbeitslosenversicherung, e.pflegeversicherung, e.arbeitgeberzuschuss, e.nettoMonat].join(' ');
const privat = (kvPrivatBeitrag: number, pflegePrivatBeitrag: number, mehr: Partial<BruttoNettoEingabe> = {}): Partial<BruttoNettoEingabe> =>
  ({ kvArt: 'privat', kvPrivatBeitrag, pflegePrivatBeitrag, ...mehr });

//                                                                        LSt     KV     RV     AV    PV    Zuschuss Netto
gleich('7.000 € privat 560/60, Basis 560', zeile(rechne(7000, privat(560, 60, { privatBasisbeitrag: 560 }))), '1589.25 280 651 91 30 310 4358.75');
gleich('7.000 € privat 560/60 ohne Basisangabe', zeile(rechne(7000, privat(560, 60))), '1564.08 280 651 91 30 310 4383.92');
gleich('9.000 € privat 1.200/250: Zuschuss am Höchstbetrag', zeile(rechne(9000, privat(1200, 250))), '2126.16 691.41 785.85 109.85 145.37 613.22 5090.16');
gleich('9.000 € privat 1.200/250 in Sachsen: 1,3 % in der Pflege', zeile(rechne(9000, privat(1200, 250, { bundesland: 'SN' }))), '2113.91 691.41 785.85 109.85 174.44 584.15 5074.79');
gleich('Beamte 5.000 €, 300 €', zeile(rechne(5000, privat(300, 0, { status: 'beamte' }))), '1033 300 0 0 0 0 3667');
gleich('Beamte 5.000 €, 300/40 €, auch wenn „gesetzlich“ stehen blieb', zeile(rechne(5000, privat(300, 40, { status: 'beamte', kvArt: 'gesetzlich' }))), '1018.33 300 0 0 40 0 3641.67');
gleich('Beamte 1.500 €: kein Übergangsbereich', `${rechne(1500, privat(200, 20, { status: 'beamte' })).nettoMonat} ${rechne(1500, privat(200, 20, { status: 'beamte' })).svZone}`, '1257.34 regulaer');
gleich('3.500 € kinderlos: Zuschlag', `${rechne(3500).nettoMonat} ${rechne(3500).kinderlosenzuschlag}`, '2333.25 true');
gleich('3.500 € Eltern erwachsener Kinder oder unter 23', zeile(rechne(3500, { ohneKinderlosenzuschlag: true })), '411.58 306.25 325.5 45.5 63 0 2348.17');
gleich('1.500 € im Übergangsbereich ohne Zuschlag', rechne(1500, { ohneKinderlosenzuschlag: true }).nettoMonat, 1218.48);
gleich('3.500 € mit zwei Kindern: Angabe ohne Wirkung', rechne(3500, { kinderUnter25: 2, ohneKinderlosenzuschlag: true }).nettoMonat, rechne(3500, { kinderUnter25: 2 }).nettoMonat);
gleich('Minijob 500 €, befreit', rechne(500, { rvBefreit: true }).nettoMonat, 500);
gleich('Befreiung über der Minijob-Grenze ohne Wirkung', rechne(3500, { rvBefreit: true }).nettoMonat, 2333.25);
gleich('Minijob 500 € Klasse 5, privat 300 €: kein Zuschuss, eigener Beitrag zählt', zeile(rechne(500, privat(300, 0, { steuerklasse: 5 }))), '6.66 300 18 0 0 0 175.34');
const wg = rechne(7000, privat(560, 60, { weihnachtsgeld: 7000 })).weihnachtsgeld!;
gleich('Weihnachtsgeld 7.000 €, privat: keine Kranken- und Pflegebeiträge', [wg.lohnsteuer, wg.solidaritaet, wg.krankenversicherung, wg.rentenversicherung, wg.arbeitslosenversicherung, wg.pflegeversicherung, wg.netto].join(' '), '2666 146.63 0 651 91 0 3445.37');
const wgB = rechne(5000, privat(300, 0, { status: 'beamte', weihnachtsgeld: 1000 })).weihnachtsgeld!;
gleich('Weihnachtsgeld für Beamte: nur Steuern', [wgB.krankenversicherung, wgB.rentenversicherung, wgB.arbeitslosenversicherung, wgB.pflegeversicherung].join(' '), '0 0 0 0');

gleich('8.166,90 € mit sechs Kindern: Jahresbrutto in vollen Cent (vorher 1.921,50 €)', rechne(8166.9, { kinderUnter25: 6, kvZusatzbeitrag: 2.2 }).lohnsteuer, 1921.41);

for (const f of fehler) console.error('  ✗ ' + f);
console.log(`Brutto-Netto, Sonderfälle: ${ok} Prüfungen grün, ${fehler.length} rot`);
process.exit(fehler.length ? 1 : 0);
