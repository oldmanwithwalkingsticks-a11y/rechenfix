/**
 * Verify-Script für lib/berechnungen/pendlerpauschale.ts (Welle-4 M2a, 03.05.2026).
 *
 * Externe Quellen (E6, nicht-zirkulär):
 *   - EStG § 9 Abs. 1 Satz 3 Nr. 4 (Entfernungspauschale, BMF-/Finanzgerichts-
 *     Standard-Zitierweise): https://www.gesetze-im-internet.de/estg/__9.html
 *   - StÄndG 2025 (BGBl. I 2025 Nr. 363): einheitlicher Satz 0,38 €/km ab dem
 *     ersten Kilometer seit 01.01.2026 (Ablösung der vormaligen 0,30/0,38-Staffel).
 *   - EStG § 4 Abs. 5 Nr. 6c (Homeoffice-Pauschale): 6 €/Tag, max. 210 Tage:
 *     https://www.gesetze-im-internet.de/estg/__4.html
 *
 * Stand: testet GEGENWÄRTIGEN Lib-Stand (PENDLERPAUSCHALE_SATZ_2026 = 0,38).
 * Welle-3-Slot 152c (potenzielle 45-Cent-Reform) bleibt geparkt — nicht
 * vorausnehmen.
 *
 * Lib-Befund: § 101 EStG Mobilitätsprämie wird NICHT in der Lib modelliert
 * (nur im Erklärtext der Konfig erwähnt) → kein Test-Cluster dafür.
 *
 * W187: steuerersparnis rechnet jetzt den Arbeitnehmer-Pauschbetrag an (§ 9a Satz 1 Nr. 1 Buchst. a EStG,
 * https://www.gesetze-im-internet.de/estg/__9a.html: 1.230 €, „wenn nicht höhere Werbungskosten
 * nachgewiesen werden“): Ersparnis = (max(1.230, P + W) − max(1.230, W)) × Satz. Die frühere Größe
 * P × Satz heißt jetzt steuerersparnisObergrenze. Cluster B prüft die Obergrenze, Cluster F die Ersparnis.
 *
 * Ausführen: npx tsx scripts/verify-pendlerpauschale.ts
 */

import {
  berechnePendlerpauschale,
  berechneArbeitstage,
  PENDLERPAUSCHALE_SATZ_2026,
  HOMEOFFICE_PAUSCHALE_PRO_TAG,
  HOMEOFFICE_PAUSCHALE_MAX_TAGE,
} from '../lib/berechnungen/pendlerpauschale';

type TestCase = {
  name: string;
  actual: number;
  expected: number;
  tolerance?: number; // Default 0.01
};

const cases: TestCase[] = [];

// Helper für Null-Checks (L-33 Variant b)
const isNull = (v: unknown): number => v === null ? 1 : 0;

const calc = (km: number, tage: number, sat: number, ho = 0, awWoche = 5, weitere = 0) =>
  berechnePendlerpauschale({
    entfernungKm: km,
    arbeitstageProJahr: tage,
    grenzsteuersatz: sat,
    homeofficeTageProWoche: ho,
    arbeitstageProWoche: awWoche,
    weitereWerbungskosten: weitere,
  });

// === Cluster A: Konstanten gegen StÄndG 2025 ===

cases.push(
  { name: 'A-01 PENDLERPAUSCHALE_SATZ_2026 (StÄndG 2025)', actual: PENDLERPAUSCHALE_SATZ_2026, expected: 0.38, tolerance: 0.0001 },
  { name: 'A-02 HOMEOFFICE_PAUSCHALE_PRO_TAG (§ 4 Abs. 5)', actual: HOMEOFFICE_PAUSCHALE_PRO_TAG, expected: 6, tolerance: 0 },
  { name: 'A-03 HOMEOFFICE_PAUSCHALE_MAX_TAGE',             actual: HOMEOFFICE_PAUSCHALE_MAX_TAGE, expected: 210, tolerance: 0 },
);

// === Cluster B: Entfernungspauschale (einheitlicher 0,38-Tarif) ===
//
// Manuell: pauschale = km × 0,38 × tage; Obergrenze = pauschale × satz/100 (W187: vorher „ersparnis“)
//   25 km × 0,38 × 220 = 2.090,00 €; bei 35 % → 731,50 €
//   10 km × 0,38 × 220 =   836,00 €; bei 35 % → 292,60 €
//   50 km × 0,38 × 200 = 3.800,00 €; bei 42 % → 1.596,00 €
//   100 km × 0,38 × 230 = 8.740,00 €; bei 45 % → 3.933,00 €
//   1 km × 0,38 × 200 = 76,00 €; bei 14 % → 10,64 €

const b1 = calc(25, 220, 35);
cases.push(
  { name: 'B-01 25 km, 220 Tage @ 35 %: pauschaleGesamt',  actual: b1!.pauschaleGesamt,  expected: 2090.00 },
  { name: 'B-01 25 km, 220 Tage @ 35 %: steuerersparnisObergrenze', actual: b1!.steuerersparnisObergrenze,  expected: 731.50 },
);

const b2 = calc(10, 220, 35);
cases.push(
  { name: 'B-02 10 km, 220 Tage @ 35 %: pauschaleGesamt',  actual: b2!.pauschaleGesamt,  expected: 836.00 },
  { name: 'B-02 10 km, 220 Tage @ 35 %: Obergrenze ohne Pauschbetrag',  actual: b2!.steuerersparnisObergrenze,  expected: 292.60 },
);

const b3 = calc(50, 200, 42);
cases.push(
  { name: 'B-03 50 km, 200 Tage @ 42 %: pauschaleGesamt',  actual: b3!.pauschaleGesamt,  expected: 3800.00 },
  { name: 'B-03 50 km, 200 Tage @ 42 %: Obergrenze ohne Pauschbetrag',  actual: b3!.steuerersparnisObergrenze,  expected: 1596.00 },
);

const b4 = calc(100, 230, 45);
cases.push(
  { name: 'B-04 100 km, 230 Tage @ 45 %: pauschaleGesamt', actual: b4!.pauschaleGesamt,  expected: 8740.00 },
  { name: 'B-04 100 km, 230 Tage @ 45 %: Obergrenze ohne Pauschbetrag', actual: b4!.steuerersparnisObergrenze,  expected: 3933.00 },
);

const b5 = calc(1, 200, 14);
cases.push(
  { name: 'B-05 1 km, 200 Tage @ 14 %: pauschaleGesamt',   actual: b5!.pauschaleGesamt, expected: 76.00 },
  { name: 'B-05 1 km, 200 Tage @ 14 %: Obergrenze ohne Pauschbetrag',   actual: b5!.steuerersparnisObergrenze, expected: 10.64 },
);

// monatlicheErsparnis = steuerersparnis / 12
//   B-01 (W187): 301,00 / 12 = 25,0833...
cases.push(
  // W187: monatlicheErsparnis = steuerersparnis (über Pauschbetrag) / 12 = (2.090 − 1.230) × 0,35 / 12 = 301 / 12
  { name: 'B-06 monatlicheErsparnis = ersparnis/12 (B-01)', actual: b1!.monatlicheErsparnis, expected: 301 / 12 },
);

// === Cluster C: Homeoffice-Pauschale § 4 Abs. 5 Nr. 6c EStG ===
//
//  - 0 HO-Tage/Woche → homeofficeTageJahr = 0, homeofficePauschale = 0
//  - 2 HO/5-Tage-Woche, 220 Arbeitstage/J: ho = round(2 × 220/5) = round(88) = 88;
//                                          pauschale = 88 × 6 = 528 €
//  - 5 HO/5-Tage-Woche, 230 Arbeitstage/J: ho = min(round(230), 210) = 210;
//                                          pauschale = 210 × 6 = 1.260 €  (Cap)
//  - 6 HO/5-Tage-Woche, 230 Arbeitstage/J: ho = min(round(276), 210) = 210 (Cap)

const c1 = calc(25, 220, 35, 0, 5);
cases.push(
  { name: 'C-01 0 HO-Tage: homeofficeTageJahr',     actual: c1!.homeofficeTageJahr,   expected: 0,    tolerance: 0 },
  { name: 'C-01 0 HO-Tage: homeofficePauschale',    actual: c1!.homeofficePauschale,  expected: 0 },
);

const c2 = calc(25, 220, 35, 2, 5);
cases.push(
  { name: 'C-02 2 HO/5-Wo, 220 Tage: homeofficeTageJahr',  actual: c2!.homeofficeTageJahr,  expected: 88,  tolerance: 0 },
  { name: 'C-02 2 HO/5-Wo, 220 Tage: homeofficePauschale', actual: c2!.homeofficePauschale, expected: 528 },
);

const c3 = calc(25, 230, 35, 5, 5);
cases.push(
  { name: 'C-03 5 HO/5-Wo, 230 Tage: Cap auf 210 Tage',    actual: c3!.homeofficeTageJahr,  expected: 210, tolerance: 0 },
  { name: 'C-03 Cap-Pauschale = 1.260 €',                  actual: c3!.homeofficePauschale, expected: 1260 },
);

const c4 = calc(25, 230, 35, 6, 5);
cases.push(
  { name: 'C-04 6 HO/5-Wo (über Wochenkapazität): Cap',    actual: c4!.homeofficeTageJahr,  expected: 210, tolerance: 0 },
);

// homeofficeVorteilhaft: HO > Pendler?
//   B-01 (2.090 € Pendler) vs. 0 € HO → false
//   Bei 1 km × 100 Tage × 0,38 = 38 € Pendler vs. 5 HO × 6 € × 100/5 = 600 € → true
const c5 = calc(1, 100, 14, 5, 5);
cases.push(
  { name: 'C-05 homeofficeVorteilhaft (1 km vs. 5 HO)', actual: c5!.homeofficeVorteilhaft ? 1 : 0, expected: 1, tolerance: 0 },
);

// === Cluster D: berechneArbeitstage ===
//
//   5/Wo, 30 Url, 10 Feiertage, 5 Krank, 0 HO:
//     brutto = 5 × 52 = 260
//     netto = 260 - 30 - 10 - 5 = 215
//     anteilPraesenz = (5 - 0) / 5 = 1
//     ergebnis = round(215 × 1) = 215
//
//   5/Wo, 30 Url, 10 FT, 5 Krank, 2 HO:
//     netto = 215; anteilPraesenz = 3/5 = 0,6
//     ergebnis = round(215 × 0,6) = round(129) = 129
//
//   4/Wo (Teilzeit), 25 Url, 8 FT, 0 Krank, 0 HO:
//     brutto = 4 × 52 = 208
//     netto = 208 - 25 - 8 = 175
//     anteil = 4/4 = 1
//     ergebnis = 175
//
//   5/Wo, 0 Url, 0 FT, 0 Krank, 0 HO: brutto = 260, netto = 260, ergebnis = 260
//
//   0/Wo (Edge): brutto = 0, netto = -45 → max(0, ...) = 0

cases.push(
  { name: 'D-01 5/Wo, 30/10/5 Url/FT/Krank, 0 HO',      actual: berechneArbeitstage(5, 30, 10, 5, 0), expected: 215, tolerance: 0 },
  { name: 'D-02 5/Wo, 30/10/5 Url/FT/Krank, 2 HO',      actual: berechneArbeitstage(5, 30, 10, 5, 2), expected: 129, tolerance: 0 },
  { name: 'D-03 4/Wo (Teilzeit), 25/8/0',               actual: berechneArbeitstage(4, 25, 8, 0, 0),  expected: 175, tolerance: 0 },
  { name: 'D-04 5/Wo, 0/0/0/0',                          actual: berechneArbeitstage(5, 0, 0, 0, 0),   expected: 260, tolerance: 0 },
  { name: 'D-05 Edge: 0/Wo (Floor 0)',                   actual: berechneArbeitstage(0, 30, 10, 5, 0), expected: 0,   tolerance: 0 },
);

// === Cluster E: Edge mit Null-Returns ===

cases.push(
  { name: 'E-01 entfernungKm = 0 → null',          actual: isNull(calc(0, 220, 35)),      expected: 1 },
  { name: 'E-02 entfernungKm negativ → null',      actual: isNull(calc(-5, 220, 35)),     expected: 1 },
  { name: 'E-03 arbeitstageProJahr = 0 → null',    actual: isNull(calc(25, 0, 35)),       expected: 1 },
  { name: 'E-04 arbeitstageProJahr negativ → null',actual: isNull(calc(25, -10, 35)),     expected: 1 },
  { name: 'E-05 grenzsteuersatz = 0 → null',       actual: isNull(calc(25, 220, 0)),      expected: 1 },
  { name: 'E-06 grenzsteuersatz negativ → null',   actual: isNull(calc(25, 220, -5)),     expected: 1 },
  { name: 'E-07 Mindest-Input → nicht null',       actual: isNull(calc(1, 1, 14)),        expected: 0 },
);

// === Cluster F: Steuerersparnis über dem Arbeitnehmer-Pauschbetrag (W187) ===
//
// Ersparnis = (max(1.230, P + W) − max(1.230, W)) × Satz, P = Pauschale, W = weitere Werbungskosten
//   Startwerte 25 km, 220 T, 35 %, W = 0:   (2.090 − 1.230) × 0,35 = 860 × 0,35 = 301,00 €
//   15 km, 220 T, 35 %, W = 0:             (1.254 − 1.230) × 0,35 = 24 × 0,35 = 8,40 €
//   10 km, 220 T, 35 %, W = 0:             836 < 1.230 → 0 €
//   25 km, 220 T, 35 %, W = 500:           (2.590 − 1.230) × 0,35 = 1.360 × 0,35 = 476,00 €
//   25 km, 220 T, 35 %, W = 1.230:         (3.320 − 1.230) × 0,35 = 2.090 × 0,35 = 731,50 € (= Obergrenze)
//   25 km, 220 T, 35 %, W = 2.000:         (4.090 − 2.000) × 0,35 = 731,50 €
//   Seite: 20 km, 220 T, 30 %, W = 0:      (1.672 − 1.230) × 0,30 = 442 × 0,30 = 132,60 €
const f1 = calc(25, 220, 35);
const f2 = calc(15, 220, 35);
const f3 = calc(10, 220, 35);
const f4 = calc(25, 220, 35, 0, 5, 500);
const f5 = calc(25, 220, 35, 0, 5, 1230);
const f6 = calc(25, 220, 35, 0, 5, 2000);
const f7 = calc(20, 220, 30);
cases.push(
  { name: 'F-01 Startwerte: wirksamer Betrag 860 €',          actual: f1!.wirksamerBetrag, expected: 860 },
  { name: 'F-01 Startwerte: Ersparnis 301,00 €',              actual: f1!.steuerersparnis, expected: 301.00 },
  { name: 'F-01 Startwerte: Obergrenze 731,50 € bleibt',      actual: f1!.steuerersparnisObergrenze, expected: 731.50 },
  { name: 'F-02 15 km: nur 24 € über Pauschbetrag → 8,40 €',  actual: f2!.steuerersparnis, expected: 8.40 },
  { name: 'F-03 10 km: unter Pauschbetrag → 0 €',             actual: f3!.steuerersparnis, expected: 0 },
  { name: 'F-04 weitere WK 500 € → 476,00 €',                 actual: f4!.steuerersparnis, expected: 476.00 },
  { name: 'F-05 weitere WK = 1.230 € → volle 731,50 €',       actual: f5!.steuerersparnis, expected: 731.50 },
  { name: 'F-06 weitere WK 2.000 € → volle 731,50 €',         actual: f6!.steuerersparnis, expected: 731.50 },
  { name: 'F-07 Seitenbeispiel 20 km @ 30 % → 132,60 €',      actual: f7!.steuerersparnis, expected: 132.60 },
);

// === G: Höchstbetrag 4.500 € ohne eigenes Auto (§ 9 Abs. 1 Satz 3 Nr. 4 Satz 2 EStG) ===
//   60 km, 220 T, 35 %: 5.016 € Pauschale; mit Auto (5.016 − 1.230) × 0,35 = 1.325,10 €, ohne (4.500 − 1.230) × 0,35 = 1.144,50 €
//   mit 2.000 € weiteren Werbungskosten wirkt die Pauschale ganz: 4.500 × 0,35 = 1.575 €
//   53 km: 4.430,80 €, darunter kein Hinweis
const g1 = calc(60, 220, 35);
const g2 = calc(60, 220, 35, 0, 5, 2000);
const g3 = calc(53, 220, 35);
cases.push(
  { name: 'G-01 60 km mit Auto → 1.325,10 €',                 actual: g1!.steuerersparnis, expected: 1325.10 },
  { name: 'G-02 60 km ohne Auto → 1.144,50 €',                actual: g1!.steuerersparnisOhneAuto ?? -1, expected: 1144.50 },
  { name: 'G-03 60 km ohne Auto, weitere WK 2.000 → 1.575 €', actual: g2!.steuerersparnisOhneAuto ?? -1, expected: 1575 },
  { name: 'G-04 53 km: unter 4.500 €, kein Hinweis',          actual: g3!.steuerersparnisOhneAuto === null ? 0 : 1, expected: 0 },
);

// === Ausgabe ===
let passed = 0;
let failed = 0;
for (const c of cases) {
  const tol = c.tolerance ?? 0.01;
  const delta = Math.abs(c.actual - c.expected);
  const ok = delta <= tol;
  const status = ok ? '✓' : '✗';
  console.log(
    `  ${status} ${c.name.padEnd(58)} ist ${String(c.actual).padStart(14)}  soll ${String(c.expected).padStart(14)}  Δ ${delta.toFixed(4).padStart(8)}`,
  );
  if (ok) passed++;
  else failed++;
}

console.log('');
console.log(`Ergebnis: ${passed}/${cases.length} grün, ${failed} rot.`);
process.exit(failed === 0 ? 0 : 1);
