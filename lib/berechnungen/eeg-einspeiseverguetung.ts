/**
 * EEG-Einspeisevergütung Photovoltaik — zentrale SSOT.
 *
 * Zwei Rechtsstände, maßgeblich ist der Tag der Inbetriebnahme:
 *
 * 1. Bis 31.12.2026: § 48, § 49, § 53 EEG 2023, Sätze nach Leistungsstufen (SAETZE).
 *    Quelle: Bundesnetzagentur (BNetzA) EEG-Förderung & -Fördersätze, laufend
 *    aktualisiert · BSW-Solarwirtschaft Vergütungssätze-Übersicht 07/2025.
 *    Stand: 10/2026 (Sätze ab 01.08.2026 von der BNetzA veröffentlicht, W177).
 *    Werte = anzulegender Wert minus 0,4 ct nach § 53 Abs. 1 EEG 2023.
 * 2. Ab 01.01.2027: EEG 2027 (EEG_2027 unten), ein Satz für Dachanlagen unter 20 kW,
 *    darüber keine feste Vergütung mehr.
 *
 * Maßgeblich für die 20-jährige Vergütung ist der Satz zum Zeitpunkt der
 * Inbetriebnahme der Anlage.
 */

import { parseIsoLokal } from '../datum-lokal';

export interface EegSatz {
  /** Bis 10 kWp, Teileinspeisung (Eigenverbrauch + Überschuss-Einspeisung) */
  bis10kWp_teil: number;
  /** Bis 10 kWp, Volleinspeisung (kein Eigenverbrauch) */
  bis10kWp_voll: number;
  /** 10–40 kWp, Teileinspeisung */
  bis40kWp_teil: number;
  /** 10–40 kWp, Volleinspeisung */
  bis40kWp_voll: number;
  /** 40–100 kWp, Teileinspeisung */
  bis100kWp_teil: number;
  /** 40–100 kWp, Volleinspeisung */
  bis100kWp_voll: number;
}

interface EegBucket {
  /** ISO-Datum YYYY-MM-DD, ab dem dieser Satz gilt */
  gueltigAb: string;
  werte: EegSatz;
  /**
   * true = Werte sind die planmäßige −1 %-Degression nach § 49 EEG 2023,
   * aber noch nicht von der BNetzA bestätigt. UI-Hinweis sinnvoll.
   */
  prognose?: boolean;
}

/**
 * EEG 2027 für Solaranlagen auf Gebäuden, Inbetriebnahme ab 01.01.2027.
 * Stand: 22.12.2026. Quelle: Gesetzesbeschluss BR-Drs. 735/26 (Bundestag 10.12.2026, Bundesrat 18.12.2026);
 * die Verkündung im Bundesgesetzblatt stand am 22.12.2026 noch aus.
 *
 * - Unter 20 kW, Inbetriebnahme 2027 oder 2028: anzulegender Wert 8 ct (§ 48 Abs. 2 Nr. 1) minus 1 ct
 *   (§ 53 Abs. 2 Nr. 1) = 7,0 ct. Ab 2029 sinken beide um dasselbe, die Vergütung bleibt 20 Jahre bei 7,0 ct.
 * - Ab 20 kW gibt es keine Einspeisevergütung (§ 21 Abs. 1 Nr. 1); in der Direktvermarktung gilt der
 *   anzulegende Wert 6,2 ct (§ 48 Abs. 1).
 * - Inbetriebnahme ab 01.08.2027: 1 % weniger je Halbjahr (§ 49), hier noch nicht hinterlegt
 *   (Termin eeg-2027-absenkung).
 * - Zahlungen erst nach Genehmigung der EU-Kommission (§ 104, Termin eeg-2027-genehmigung).
 * - Der Aufschlag für Volleinspeisung entfällt nach der Begründung (BT-Drs. 21/7867). Der Beschluss streicht
 *   § 48 Abs. 2a aber nicht ausdrücklich: im Januar 2027 mit den Sätzen der BNetzA abgleichen.
 */
export const EEG_2027 = {
  gueltigAb: '2027-01-01',
  /** Feste Einspeisevergütung in ct/kWh, Dachanlagen unter `grenzeKw`. */
  verguetung: 7.0,
  /** Anzulegender Wert in der Direktvermarktung ab `grenzeKw`, ct/kWh. */
  anzulegenderWertAbGrenze: 6.2,
  grenzeKw: 20,
} as const;

/**
 * EEG 2023, Halbjahres-Buckets sortiert nach gueltigAb. Der Getter findet immer den
 * jüngsten Bucket ≤ Stichtag. Abgeschlossen: Ab 01.01.2027 gilt EEG_2027.
 */
const SAETZE: EegBucket[] = [
  // Inbetriebnahme 01.02.–31.07.2026
  {
    gueltigAb: '2026-02-01',
    werte: {
      bis10kWp_teil: 7.78,
      bis10kWp_voll: 12.34,
      bis40kWp_teil: 6.73,
      bis40kWp_voll: 10.35,
      bis100kWp_teil: 5.50,
      bis100kWp_voll: 10.35,
    },
  },
  // Ab 01.08.2026 (Inbetriebnahme bis 31.12.2026), Bundesnetzagentur. W177: vorher als Prognose
  // 7,71 / 12,23 / 6,67 / 10,25 / 5,45 / 10,25 — je 0,01 ct zu hoch, weil die −1 % auf den gerundeten
  // Vergütungssatz statt auf den ungerundeten anzulegenden Wert gerechnet waren (§ 49 EEG 2023).
  {
    gueltigAb: '2026-08-01',
    werte: {
      bis10kWp_teil: 7.70,
      bis10kWp_voll: 12.22,
      bis40kWp_teil: 6.66,
      bis40kWp_voll: 10.24,
      bis100kWp_teil: 5.44,
      bis100kWp_voll: 10.24,
    },
  },
];

/** Gilt für die Inbetriebnahme am Stichtag das EEG 2027? Verglichen mit lokaler Mitternacht (W189). */
export function istEeg2027(stichtag: Date): boolean {
  return stichtag >= parseIsoLokal(EEG_2027.gueltigAb);
}

/**
 * Sätze des EEG 2023 nach Leistungsstufen, nur für Inbetriebnahmen bis 31.12.2026. Für spätere Stichtage
 * gibt es keine Stufen mehr; die Funktion wirft dann, statt still den letzten alten Satz zu liefern.
 */
export function getEegSatz(stichtag: Date): EegSatz & { prognose: boolean } {
  if (istEeg2027(stichtag)) {
    throw new RangeError('getEegSatz: Ab 01.01.2027 gilt EEG_2027, bitte getMischVerguetung verwenden.');
  }
  // Buckets absteigend nach gueltigAb durchsuchen, ersten ≤ Stichtag nehmen.
  // W189: vorher new Date(gueltigAb) = UTC-Mitternacht, in Deutschland 01:00/02:00 Uhr: am 01.08.2026
  // bis 02:00 Uhr zeigte der Photovoltaik-Rechner noch 7,78 statt 7,70 ct/kWh. Jetzt lokale Mitternacht.
  const sorted = [...SAETZE].sort(
    (a, b) => parseIsoLokal(b.gueltigAb).getTime() - parseIsoLokal(a.gueltigAb).getTime(),
  );
  const aktuell = sorted.find(s => stichtag >= parseIsoLokal(s.gueltigAb));
  if (!aktuell) {
    // Stichtag liegt vor dem ältesten Bucket — Fallback auf ältesten
    const fallback = sorted[sorted.length - 1];
    return { ...fallback.werte, prognose: false };
  }
  return { ...aktuell.werte, prognose: aktuell.prognose ?? false };
}

/**
 * Vergütung in ct/kWh für eine Anlage, je nach Tag der Inbetriebnahme.
 *
 * Ab 01.01.2027: unter 20 kW ein Satz für die ganze Anlage, ab 20 kW der anzulegende Wert der
 * Direktvermarktung (keine feste Vergütung; Kosten des Direktvermarkters sind nicht abgezogen).
 *
 * Bis 31.12.2026: Mischvergütung für Anlagen, die mehrere Größenklassen überspannen.
 * Beispiel: 15 kWp Anlage → 10 kWp werden mit bis10kWp-Satz vergütet,
 * 5 kWp mit bis40kWp-Satz; Lib gibt den gewichteten Durchschnitt zurück.
 *
 * Modus 'teil' = Teileinspeisung (Eigenverbrauch erlaubt), 'voll' = Volleinspeisung; ab 2027 ohne Unterschied.
 */
export function getMischVerguetung(
  kwp: number,
  modus: 'teil' | 'voll' = 'teil',
  stichtag: Date = new Date(),
): number {
  if (kwp <= 0) return 0;
  if (istEeg2027(stichtag)) {
    return kwp < EEG_2027.grenzeKw ? EEG_2027.verguetung : EEG_2027.anzulegenderWertAbGrenze;
  }
  const s = getEegSatz(stichtag);
  const t = modus === 'teil';
  const s10 = t ? s.bis10kWp_teil : s.bis10kWp_voll;
  const s40 = t ? s.bis40kWp_teil : s.bis40kWp_voll;
  const s100 = t ? s.bis100kWp_teil : s.bis100kWp_voll;

  if (kwp <= 10) return s10;
  if (kwp <= 40) {
    return (10 / kwp) * s10 + ((kwp - 10) / kwp) * s40;
  }
  if (kwp <= 100) {
    return (10 / kwp) * s10 + (30 / kwp) * s40 + ((kwp - 40) / kwp) * s100;
  }
  // Über 100 kWp: anteilig 100 kWp-Satz für den Rest (vereinfacht)
  return (10 / kwp) * s10 + (30 / kwp) * s40 + (60 / kwp) * s100;
}
