/**
 * Prüfskript für lib/berechnungen/eauto-verbrenner.ts und lib/berechnungen/wertverlust-auto.ts
 * (E-Auto-oder-Verbrenner-Rechner, Wertverlust-Rechner).
 *
 * Sollwerte am 23.12.2026 mit einer eigenen Rechnung in Python (Decimal, kaufmännische Rundung) aus dem beschriebenen
 * Rechenweg bestimmt, nicht aus der Lib übernommen. Alle Eingaben stehen hier fest, damit ein neuer Spritpreis nichts
 * rot färbt. Kfz-Steuer: § 9 Abs. 1 Nr. 2 Buchst. c KraftStG. Restwerte: DAT, 06.11.2026 (49,5 / 57,9 / 56,7 %).
 *
 * Aufruf: npx tsx scripts/verify-eauto-verbrenner.ts
 * Exit 0 = alle Fälle grün, Exit 1 = mindestens ein Fall rot.
 */
import {
  berechneEautoVerbrenner,
  evStandardEingabe,
  gleichstandText,
  kfzSteuerRichtwert,
  restwertRichtwert,
  EV_STANDARD,
  type EautoAnnahmen,
  type EautoVerbrennerEingabe,
  type VerbrennerAnnahmen,
} from '../lib/berechnungen/eauto-verbrenner';
import { LADEPREISE } from '../lib/berechnungen/ladepreise-parameter';
import { SPRITPREISE_REFERENZ } from '../lib/berechnungen/spritpreise-parameter';
import { restwertFaktor, type WertverlustTyp } from '../lib/berechnungen/wertverlust-auto';

let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}
const rund2 = (n: number) => Math.round(n * 100) / 100;

const E: EautoAnnahmen = {
  kaufpreis: 34_000, foerderung: 0, wallbox: 2_000, restwertProzent: 41, verbrauch: 18, anteilZuhause: 80,
  preisZuhause: 0.37, preisUnterwegs: 0.65, versicherungJahr: 960, wartungJahr: 800, thgPraemieJahr: 0,
};
const V: VerbrennerAnnahmen = {
  kaufpreis: 30_000, restwertProzent: 50, verbrauch: 6.5, preisLiter: 1.842, versicherungJahr: 960, wartungJahr: 900, kfzSteuerJahr: 92,
};
const fall = (km: number, jahre: number, e: Partial<EautoAnnahmen> = {}, v: Partial<VerbrennerAnnahmen> = {}) =>
  berechneEautoVerbrenner({ fahrleistungJahr: km, haltedauer: jahre, eauto: { ...E, ...e }, verbrenner: { ...V, ...v } })!;

// 1. Volle Rechnung: [Name, Ergebnis, Posten E, Summe E, Posten V, Summe V, Vorteil, Gleichstand, Kaufpreis bei Gleichstand]
type Soll = [string, ReturnType<typeof fall>, number[], number, number[], number, number, string, number | null];
const FAELLE: Soll[] = [
  ['Grundfall', fall(15_000, 5), [20060, 0, 2000, 5751, 4800, 4000, 0], 36611, [15000, 8980, 4800, 4500, 460], 33740, -2871, 'ab 28339.14', 29133.47],
  ['3.000 € Förderung', fall(15_000, 5, { foerderung: 3_000 }), [20060, -3000, 2000, 5751, 4800, 4000, 0], 33611, [15000, 8980, 4800, 4500, 460], 33740, 129, 'ab 14401.86', 34218.22],
  ['Diesel', fall(15_000, 5, {}, { kaufpreis: 34_000, verbrauch: 5.5, preisLiter: 2.056, kfzSteuerJahr: 241 }), [20060, 0, 2000, 5751, 4800, 4000, 0], 36611, [17000, 8481, 4800, 4500, 1205], 35986, -625, 'ab 18434.07', 32940.68],
  ['Strom je km teurer als Sprit', fall(20_000, 4, { kaufpreis: 20_000, restwertProzent: 45, wallbox: 0, preisZuhause: 0.9, preisUnterwegs: 0.9 }, { restwertProzent: 54, verbrauch: 5, preisLiter: 1.6, versicherungJahr: 800, wartungJahr: 700, kfzSteuerJahr: 60 }), [11000, 0, 0, 12960, 3840, 3200, 0], 31000, [13800, 6400, 3200, 2800, 240], 26440, -4560, 'bis 6097.56', 11709.09],
  ['E-Auto immer günstiger, mit THG', fall(12_000, 3, { kaufpreis: 30_000, restwertProzent: 50, foerderung: 4_000, wallbox: 0, thgPraemieJahr: 200 }, { restwertProzent: 60, verbrauch: 7, preisLiter: 1.8, versicherungJahr: 900, wartungJahr: 1_000, kfzSteuerJahr: 150 }), [15000, -4000, 0, 2760, 2880, 2400, -600], 18440, [12000, 4536, 2700, 3000, 450], 22686, 4246, 'immer', 38491.04],
  ['E-Auto nie günstiger', fall(10_000, 5, { preisZuhause: 1.2, preisUnterwegs: 1.2 }), [20060, 0, 2000, 10800, 4800, 4000, 0], 41660, [15000, 5987, 4800, 4500, 460], 30747, -10913, 'nie', 15502.54],
];
for (const [name, r, postenE, summeE, postenV, summeV, vorteil, gleich, preis] of FAELLE) {
  const e = r.eauto, v = r.verbrenner;
  pruefe(`${name}: Posten E-Auto`, [e.wertverlust, e.foerderung, e.wallbox, e.energie, e.versicherung, e.wartung, e.thgPraemie], postenE);
  pruefe(`${name}: Summe E-Auto`, e.gesamt, summeE);
  pruefe(`${name}: Posten Verbrenner`, [v.wertverlust, v.energie, v.versicherung, v.wartung, v.kfzSteuer], postenV);
  pruefe(`${name}: Summe Verbrenner`, v.gesamt, summeV);
  pruefe(`${name}: Vorteil E-Auto`, r.vorteilEauto, vorteil);
  const g = r.gleichstand;
  pruefe(`${name}: Gleichstand`, 'km' in g ? `${g.art} ${rund2(g.km)}` : g.art, gleich);
  pruefe(`${name}: Kaufpreis bei Gleichstand`, r.kaufpreisGleichstand === null ? null : rund2(r.kaufpreisGleichstand), preis);
}

// 2. Rückrechnung: Bei der genannten Fahrleistung und beim genannten Kaufpreis liegen beide gleichauf. Jeder Posten ist
//    auf volle Euro gerundet, deshalb bis 3 € Rest.
{
  const r = fall(15_000, 5);
  const km = 'km' in r.gleichstand ? r.gleichstand.km : 0;
  pruefe('Gleichstand km eingesetzt', Math.abs(fall(km, 5).vorteilEauto) <= 3, true);
  pruefe('Gleichstand km + 2.000: E-Auto günstiger', fall(km + 2_000, 5).vorteilEauto > 0, true);
  pruefe('Gleichstand km − 2.000: Verbrenner günstiger', fall(km - 2_000, 5).vorteilEauto < 0, true);
  pruefe('Gleichstand Kaufpreis eingesetzt', Math.abs(fall(15_000, 5, { kaufpreis: r.kaufpreisGleichstand! }).vorteilEauto) <= 3, true);
}

// 3. Ränder: kein Ergebnis ohne Kilometer oder Jahre; Restwert 100 % ohne Kaufpreis-Gleichstand; keine -0
pruefe('0 km', berechneEautoVerbrenner({ fahrleistungJahr: 0, haltedauer: 5, eauto: E, verbrenner: V }), null);
pruefe('0 Jahre', berechneEautoVerbrenner({ fahrleistungJahr: 10_000, haltedauer: 0, eauto: E, verbrenner: V }), null);
pruefe('Restwert 100 %', fall(15_000, 5, { restwertProzent: 100 }).kaufpreisGleichstand, null);
pruefe('Förderung 0 ist 0 und nicht -0', Object.is(fall(15_000, 5).eauto.foerderung, 0), true);
pruefe('THG 0 ist 0 und nicht -0', Object.is(fall(15_000, 5).eauto.thgPraemie, 0), true);

// 4. Restwerte in Prozent nach 1, 3, 5, 8, 10 und 15 Jahren
const KURVEN: [WertverlustTyp, number[]][] = [
  ['elektro', [68, 49.69, 40.7, 31.69, 26.82, 17.68]],
  ['verbrenner', [76, 59.51, 49.82, 40.07, 34.66, 24.11]],
  ['premium', [80, 64.79, 55.44, 46.04, 40.68, 29.86]],
];
for (const [typ, soll] of KURVEN) pruefe(`Restwertkurve ${typ}`, [1, 3, 5, 8, 10, 15].map((j) => rund2(restwertFaktor(j, typ) * 100)), soll);
pruefe('Neuwagen ohne Verlust', restwertFaktor(0, 'elektro'), 1);
pruefe('E-Auto nach 3 Jahren nahe DAT 49,5 %', Math.abs(restwertFaktor(3, 'elektro') * 100 - 49.5) <= 3, true);
pruefe('Verbrenner nach 3 Jahren nahe DAT 57,3 % (Mittel)', Math.abs(restwertFaktor(3, 'verbrenner') * 100 - (57.9 + 56.7) / 2) <= 3, true);
pruefe('Richtwerte nach 5 Jahren', [restwertRichtwert(5, 'elektro'), restwertRichtwert(5, 'verbrenner')], [41, 50]);

// 5. Kfz-Steuer der Vergleichswagen: 30 + 40 + 22 € und 190 + 40 + 11 €
pruefe('Kfz-Steuer Benziner 1.500 ccm, 125 g/km', kfzSteuerRichtwert('benzin'), 92);
pruefe('Kfz-Steuer Diesel 2.000 ccm, 120 g/km', kfzSteuerRichtwert('diesel'), 241);

// 6. Startwerte hängen an ihren Quellen, nicht an eigenen Zahlen
const S: EautoVerbrennerEingabe = evStandardEingabe();
pruefe('Startwert Strom zu Hause', S.eauto.preisZuhause, LADEPREISE.wallbox);
pruefe('Startwert Strom unterwegs', S.eauto.preisUnterwegs, LADEPREISE.dcSchnell);
pruefe('Startwert Super E10', S.verbrenner.preisLiter, SPRITPREISE_REFERENZ.superE10);
pruefe('Startwert Diesel', evStandardEingabe({ kraftstoff: 'diesel' }).verbrenner.preisLiter, SPRITPREISE_REFERENZ.diesel);
pruefe('Startwert ohne Förderung', S.eauto.foerderung, 0);
pruefe('Startwert Versicherung gleich', EV_STANDARD.eauto.versicherungJahr, EV_STANDARD.verbrenner.versicherungJahr);

// 7. Sätze zum Gleichstand
pruefe('Satz ab', gleichstandText({ art: 'ab', km: 28339.14 }), 'Das E-Auto ist ab 28.339 km im Jahr günstiger.');
pruefe('Satz ab, unerreichbar', gleichstandText({ art: 'ab', km: 300366 }), 'Das E-Auto wäre rechnerisch erst ab 300.366 km im Jahr günstiger, also bei keiner üblichen Fahrleistung.');
pruefe('Satz bis', gleichstandText({ art: 'bis', km: 6097.56 }), 'Das E-Auto ist nur bis 6.098 km im Jahr günstiger, weil sein Strom je Kilometer mehr kostet als der Sprit.');

const gesamt = gruen + rot.length;
if (rot.length > 0) {
  for (const z of rot) console.error(`  ✗ ${z}`);
  console.error(`verify-eauto-verbrenner: ${rot.length} von ${gesamt} Fällen rot`);
  process.exit(1);
}
console.log(`verify-eauto-verbrenner: ${gruen}/${gesamt} Fälle grün`);
