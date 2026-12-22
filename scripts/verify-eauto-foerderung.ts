/**
 * Prüfskript für lib/berechnungen/eauto-foerderung.ts (E-Auto-Förderrechner).
 *
 * Sollwerte aus der Richtlinie zur sozial gestaffelten Förderung der Anschaffung von elektrisch
 * betriebenen Fahrzeugen (E-Auto-Förderung) vom 19.05.2026, abgeschrieben am 22.12.2026, nicht aus
 * der Lib übernommen:
 *   Nr. 4  Einkommensgrenze 80.000 € + 5.000 € je förderrelevantem Kind, höchstens 90.000 €
 *   Nr. 6  zwei Tabellen (reine E-Autos; Plug-in-Hybride und Range-Extender), Zulassungszeiträume
 *          01.01.2026 bis 31.12.2029 bzw. bis 30.06.2027
 *   Nr. 3  Plug-in-Hybride nur mit höchstens 60 g/km CO₂ oder mindestens 80 km Reichweite
 *   Nr. 5  Mindesthaltedauer 36 Monate; Nr. 8.1 Antrag spätestens 12 Monate nach der Zulassung
 *   Nr. 2 Buchst. k  zwei Bescheide je Person; ein leeres Feld ist kein Bescheid, eine 0 schon
 *          (BAFA, Häufige Fragen Nr. 3.10 und 6.1, abgerufen am 22.12.2026)
 *
 * Aufruf: npx tsx scripts/verify-eauto-foerderung.ts
 * Exit 0 = alle Fälle grün, Exit 1 = mindestens ein Fall rot.
 */
import {
  EAUTO_FOERDER_STUFEN,
  berechneEautoFoerderung,
  eautoBescheideVollstaendig,
  eautoEinkommensgrenze,
  type EautoFoerderEingabe,
  type EautoKinder,
} from '../lib/berechnungen/eauto-foerderung';

let gruen = 0;
const rot: string[] = [];
function pruefe(name: string, ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else rot.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
}

// 1. Tabellen aus Nr. 6, je Zeile [bis Einkommen, ohne Kind, ein Kind, zwei oder mehr]
const SOLL_BEV: [number, number | null, number | null, number | null][] = [
  [45_000, 5_000, 5_500, 6_000],
  [60_000, 4_000, 4_500, 5_000],
  [80_000, 3_000, 3_500, 4_000],
  [85_000, null, 3_500, 4_000],
  [90_000, null, null, 4_000],
];
const SOLL_PHEV: [number, number | null, number | null, number | null][] = [
  [45_000, 3_500, 4_000, 4_500],
  [60_000, 2_500, 3_000, 3_500],
  [80_000, 1_500, 2_000, 2_500],
  [85_000, null, 2_000, 2_500],
  [90_000, null, null, 2_500],
];
pruefe('Anzahl Stufen', EAUTO_FOERDER_STUFEN.length, 5);
EAUTO_FOERDER_STUFEN.forEach((s, i) => {
  pruefe(`Stufe ${i + 1} reines E-Auto`, [s.bisEinkommen, ...s.bev], SOLL_BEV[i]);
  pruefe(`Stufe ${i + 1} Plug-in-Hybrid`, [s.bisEinkommen, ...s.phev], SOLL_PHEV[i]);
});

// 2. Nr. 4 gegen die Tabellen: Die letzte förderfähige Stufe je Kinderzahl endet an der Grenze.
const SOLL_GRENZE: Record<EautoKinder, number> = { 0: 80_000, 1: 85_000, 2: 90_000 };
for (const k of [0, 1, 2] as EautoKinder[]) {
  pruefe(`Einkommensgrenze ${k} Kinder`, eautoEinkommensgrenze(k), SOLL_GRENZE[k]);
  for (const art of ['bev', 'phev'] as const) {
    const letzte = [...EAUTO_FOERDER_STUFEN].reverse().find((s) => (art === 'bev' ? s.bev : s.phev)[k] !== null);
    pruefe(`Tabelle ${art} endet bei der Grenze für ${k} Kinder`, letzte?.bisEinkommen, SOLL_GRENZE[k]);
  }
}

// 3. Rechnungen an den Grenzen
const basis: EautoFoerderEingabe = {
  fahrzeugart: 'bev', phevBedingungErfuellt: true, haushalt: 'allein',
  bescheidePerson1: [40_000, 40_000], bescheidePerson2: [0, 0], kinder: 0,
};
const f = (e: Partial<EautoFoerderEingabe>) => berechneEautoFoerderung({ ...basis, ...e });

pruefe('allein 45.000 ohne Kind', f({ bescheidePerson1: [45_000, 45_000] }).foerderung, 5_000);
pruefe('Durchschnitt 45.000,50 → zweite Stufe', f({ bescheidePerson1: [45_000, 45_001] }).foerderung, 4_000);
pruefe('Durchschnitt 45.000,50 Haushaltseinkommen', f({ bescheidePerson1: [45_000, 45_001] }).haushaltsEinkommen, 45_000.5);
pruefe('allein 45.001', f({ bescheidePerson1: [45_001, 45_001] }).foerderung, 4_000);
pruefe('gemeinsam 80.000 ohne Kind', f({ haushalt: 'gemeinsam', bescheidePerson1: [80_000, 80_000] }).foerderung, 3_000);
pruefe('80.001 ohne Kind nicht förderfähig', f({ bescheidePerson1: [80_001, 80_001] }).grund, 'einkommen');
pruefe('80.001 ein Kind', f({ bescheidePerson1: [80_001, 80_001], kinder: 1 }).foerderung, 3_500);
pruefe('90.000 zwei Kinder', f({ bescheidePerson1: [90_000, 90_000], kinder: 2 }).foerderung, 4_000);
pruefe('90.001 zwei Kinder', f({ bescheidePerson1: [90_001, 90_001], kinder: 2 }).grund, 'einkommen');
// getrennt: 41.000 + 45.000 = 86.000
const paar = { haushalt: 'getrennt' as const, bescheidePerson1: [40_000, 42_000] as [number, number], bescheidePerson2: [44_000, 46_000] as [number, number] };
pruefe('getrennt Summe der Durchschnitte', f(paar).haushaltsEinkommen, 86_000);
pruefe('getrennt 86.000 ein Kind', f({ ...paar, kinder: 1 }).grund, 'einkommen');
pruefe('getrennt 86.000 zwei Kinder', f({ ...paar, kinder: 2 }).foerderung, 4_000);
pruefe('getrennt 86.000 zwei Kinder PHEV', f({ ...paar, kinder: 2, fahrzeugart: 'phev' }).foerderung, 2_500);
pruefe('gemeinsam ignoriert Person 2', f({ haushalt: 'gemeinsam', bescheidePerson1: [50_000, 50_000], bescheidePerson2: [99_000, 99_000] }).haushaltsEinkommen, 50_000);
pruefe('PHEV ohne Bedingung', f({ fahrzeugart: 'phev', phevBedingungErfuellt: false }).grund, 'phev-bedingung');
pruefe('PHEV ohne Bedingung Betrag', f({ fahrzeugart: 'phev', phevBedingungErfuellt: false }).foerderung, 0);
pruefe('PHEV mit Bedingung, Vergleich reines E-Auto', [f({ fahrzeugart: 'phev' }).foerderung, f({ fahrzeugart: 'phev' }).betragAlsBev], [3_500, 5_000]);

// 4. Zulassungszeiträume (Nr. 6) und Fristen (Nr. 5, Nr. 8.1)
pruefe('reines E-Auto 31.12.2025', f({ erstzulassung: '2025-12-31' }).grund, 'zulassung-vor-2026');
pruefe('reines E-Auto 01.01.2026', f({ erstzulassung: '2026-01-01' }).foerderfaehig, true);
pruefe('reines E-Auto 31.12.2029', f({ erstzulassung: '2029-12-31' }).foerderfaehig, true);
pruefe('reines E-Auto 01.01.2030', f({ erstzulassung: '2030-01-01' }).grund, 'bev-zulassung-nach-2029');
pruefe('PHEV 30.06.2027', f({ fahrzeugart: 'phev', erstzulassung: '2027-06-30' }).foerderfaehig, true);
pruefe('PHEV 01.07.2027', f({ fahrzeugart: 'phev', erstzulassung: '2027-07-01' }).grund, 'phev-zulassung-ab-juli-2027');
pruefe('ohne Datum keine Fristen', [f({}).antragBis, f({}).haltenBis], [undefined, undefined]);
const fr = (d: string) => { const r = f({ erstzulassung: d }); return [r.antragBis, r.haltenBis]; };
pruefe('Fristen ab 15.03.2026', fr('2026-03-15'), ['2027-03-15', '2029-03-15']);
pruefe('Fristen ab 31.01.2026', fr('2026-01-31'), ['2027-01-31', '2029-01-31']);
pruefe('Fristen ab 29.02.2028', fr('2028-02-29'), ['2029-02-28', '2031-02-28']);
pruefe('Fristen ab 31.12.2029', fr('2029-12-31'), ['2030-12-31', '2032-12-31']);
pruefe('keine Fristen ohne Anspruch', f({ erstzulassung: '2025-06-01' }).antragBis, undefined);

// 5. Vollständigkeit der Bescheide: leeres Feld (null) ist keine 0 (Karolas Befund B1 vom 22.12.2026)
pruefe('allein, zwei Bescheide', eautoBescheideVollstaendig('allein', [58_000, 54_000], [null, null]), true);
pruefe('allein, Bescheid davor leer', eautoBescheideVollstaendig('allein', [100_000, null], [null, null]), false);
pruefe('gemeinsam, jüngster Bescheid leer', eautoBescheideVollstaendig('gemeinsam', [null, 54_000], [null, null]), false);
pruefe('gemeinsam, 0 € eingetragen', eautoBescheideVollstaendig('gemeinsam', [0, 0], [null, null]), true);
pruefe('getrennt, vier Bescheide', eautoBescheideVollstaendig('getrennt', [47_000, 49_000], [36_000, 0]), true);
pruefe('getrennt, Partnerfeld leer', eautoBescheideVollstaendig('getrennt', [47_000, 49_000], [36_000, null]), false);

const gesamt = gruen + rot.length;
if (rot.length) {
  console.error(`verify-eauto-foerderung: ${rot.length} von ${gesamt} Fällen rot`);
  for (const z of rot) console.error(`  ✗ ${z}`);
  process.exit(1);
}
console.log(`verify-eauto-foerderung: ${gruen}/${gesamt} Fälle grün`);
