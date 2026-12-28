export type MinijobArt = 'gewerblich' | 'privathaushalt';

export interface MinijobEingabe {
  verdienst: number;         // €/Monat
  art: MinijobArt;
  rentenversicherungspflicht: boolean;
  /**
   * Schon aus einem anderen Grund rentenversicherungspflichtig: Hauptjob, Ausbildung, Pflege, Arbeitslosengeld I,
   * Kindererziehungszeit oder mehrere Minijobs mit zusammen mindestens 175 €. Dann gilt der Mindestbeitrag aus 175 € nicht
   * (Minijob-Zentrale, „Rentenversicherungspflicht“, gelesen am 28.12.2026), und der Eigenanteil bleibt auch darunter bei
   * 3,6 %. Ohne Angabe: nein.
   */
  schonRvPflichtig?: boolean;
  /**
   * Volle Altersrente nach Ablauf des Monats, in dem die Regelaltersgrenze erreicht wurde: versicherungsfrei ohne Antrag
   * (§ 5 Abs. 4 Satz 1 Nr. 1 SGB VI). Kein Eigenanteil und keine Zuschläge an Entgeltpunkten (§ 76b Abs. 4 SGB VI); der
   * Arbeitgeber zahlt die Pauschale trotzdem (§ 172 Abs. 3 SGB VI). Geht `rentenversicherungspflicht` vor.
   */
  altersvollrente?: boolean;
  /** Privat krankenversichert: keine Pauschale zur Krankenversicherung, sie gilt nur für gesetzlich Versicherte (§ 249b SGB V). */
  privatVersichert?: boolean;
  /** Betrieb mit mehr als 30 Beschäftigten: keine Umlage U1 (§ 1 Abs. 1 AAG). Im Privathaushalt ohne Wirkung. */
  ohneU1?: boolean;
  stundenProWoche?: number;  // optional
}

export type JobStatus = 'minijob' | 'midijob' | 'regulaer';

export interface MinijobErgebnis {
  verdienst: number;
  status: JobStatus;

  // AN-Seite
  rvEigenanteil: number;
  nettoAN: number;
  nettoAN_ohneRv: number;   // Vergleich

  // AG-Seite. W207: Pauschalen nur bei status 'minijob'. Im Übergangsbereich und darüber zahlt der
  // Arbeitgeber keine Pauschalen, sondern seinen regulären Anteil (berechneArbeitgeberSvMonat in
  // brutto-netto.ts); dort sind alle AG-Beträge 0, agGesamtkosten = verdienst, und nettoAN enthält
  // keine Abzüge. Der Minijob-Rechner zeigt diese Werte außerhalb des Minijobs nicht an.
  agRentenversicherung: number;
  agKrankenversicherung: number;
  agKvSatzProzent: number;      // W206: Pauschale zur KV in Prozent (gewerblich 13 bzw. ab 2027 17,5; Privathaushalt 5; privat Versicherte 0)
  agLohnsteuer: number;
  agUmlagen: number;
  agUnfallversicherung: number; // nur Privathaushalt
  agAbgabenGesamt: number;
  agGesamtkosten: number;
  agAufschlagProzent: number;

  // Stundenlohn
  stundenlohn: number | null;
  unterMindestlohn: boolean;
  maxStundenProWoche: number; // bei Mindestlohn und diesem Verdienst

  // Konstanten
  minijobGrenze: number;
  midijobObergrenze: number;
  mindestlohn: number;

  // Rentenpunkte je Jahr, unabhängig von der gewählten Variante, nur im Minijob
  rentenpunkteMitBeitrag: number;   // mit eigenem Beitrag (§ 70 Abs. 1 SGB VI)
  rentenpunkteBefreit: number;      // befreit: Zuschläge aus dem Beitrag des Arbeitgebers (§ 76b SGB VI)
  rentenplusEuroMonat: number;      // Unterschied beider Varianten als Monatsrente, zum Rentenwert des Stichtags
}

// Mindestlohn und Minijob-Grenze aus zentraler SSOT mit Stichtag-Switch:
// der Mindestlohn springt am 01.01.2027 auf 14,60 €, die Minijob-Grenze auf 633 €.
// MINDESTLOHN_2026 bleibt als Re-Export für Konsumenten, die explizit den
// 2026er Wert brauchen (z.B. SEO-Texte mit Jahresbezug).
// W206: berechneMinijob nimmt einen Stichtag (Standard heute) und bestimmt Grenze, Mindestlohn und
// KV-Pauschale zu diesem Tag. Der Nebenjob-Rechner übergibt SV_RECHENSTAND.
import { getAktuellerMindestlohn, getMinijobGrenzeMonat, MINIJOB_GRENZE_MONAT } from './mindestlohn';
import { DURCHSCHNITTSENTGELT_2026, getAktuellerRentenwert } from './rente';
import { getMinijobKvPauschaleProzent } from './sv-parameter';
import { anteilCent, WOCHEN_PRO_MONAT } from './_helpers';
export { MINDESTLOHN_2026 } from './mindestlohn';
export { WOCHEN_PRO_MONAT } from './_helpers';

export const MINIJOB_GRENZE = MINIJOB_GRENZE_MONAT;   // €/Monat (Mindestlohn × 130 / 3 → 603 € in 2026)
export const MIDIJOB_OBERGRENZE = 2000;               // €/Monat
// Durchschnittliches Bruttoentgelt gesetzl. RV 2026: 51.944 €/Jahr (§ 69 SGB VI, Anlage 1)
// → Rentenpunkte-Umrechnung via SSOT-Konstante aus rente.ts.

function rund2(n: number): number {
  return Math.round(n * 100) / 100;
}

// W167: Umlagen und Unfallversicherung 2026 laut Minijob-Zentrale („Minijob-Beiträge 2026", 16.12.2025):
// U1 0,80 % (gesenkt von 1,1 %), U2 0,22 %, Insolvenzgeldumlage 0,15 % (nur gewerblich),
// Unfallversicherung im Privathaushalt 1,6 %. Gewerblich kommt der Beitrag zur Berufsgenossenschaft
// dazu; er hängt von Branche und Gefahrtarif ab und ist hier nicht enthalten.
const UMLAGE_U1_2026 = 0.008;
const UMLAGE_U2_2026 = 0.0022;
const UNFALLVERSICHERUNG_PRIVATHAUSHALT_2026 = 0.016;

/**
 * Insolvenzgeldumlage zum Stichtag als Dezimalwert: 0,12 % vom 01.01. bis 31.12.2027, davor und danach 0,15 % (§ 360 SGB III;
 * Gesetz zur Modernisierung und Digitalisierung der Arbeitsförderung, BGBl. 2026 I Nr. 411, Art. 1 Nr. 49a und Art. 2 Nr. 1b).
 */
export function getInsolvenzgeldumlage(stichtag: Date = new Date()): number {
  return stichtag >= new Date(2027, 0, 1) && stichtag < new Date(2028, 0, 1) ? 0.0012 : 0.0015;
}

/** Umlagesätze zum Stichtag in Prozent, für die Texte der Seite: gewerblich mit, Privathaushalt ohne Insolvenzgeldumlage. */
export function getMinijobUmlagenProzent(stichtag: Date = new Date()): { u1: number; u2: number; insolvenzgeld: number; gewerblich: number; privathaushalt: number } {
  const p = (x: number) => Math.round(x * 1e6) / 1e4;
  const insolvenzgeld = getInsolvenzgeldumlage(stichtag);
  return {
    u1: p(UMLAGE_U1_2026), u2: p(UMLAGE_U2_2026), insolvenzgeld: p(insolvenzgeld),
    gewerblich: p(UMLAGE_U1_2026 + UMLAGE_U2_2026 + insolvenzgeld), privathaushalt: p(UMLAGE_U1_2026 + UMLAGE_U2_2026),
  };
}

// RV im Minijob: voller Beitrag 18,6 % (§ 158 SGB VI), mindestens aus 175 € (§ 163 Abs. 8 SGB VI).
// Der Arbeitgeber trägt 15 % (gewerblich) bzw. 5 % (Privathaushalt) des tatsächlichen Entgelts, den
// Rest der Minijobber (§ 168 Abs. 1 Nr. 1b und 1c SGB VI): ab 175 € also 3,6 % bzw. 13,6 %. Neben einem
// rentenversicherungspflichtigen Hauptjob gilt der Mindestbeitrag nicht (`schonRvPflichtig`).
const RV_BEITRAGSSATZ_2026 = 0.186;
const RV_MINDESTBEMESSUNG = 175;

function getStatus(verdienst: number, minijobGrenze: number): JobStatus {
  if (verdienst <= minijobGrenze) return 'minijob';
  if (verdienst <= MIDIJOB_OBERGRENZE) return 'midijob';
  return 'regulaer';
}

export function berechneMinijob(e: MinijobEingabe, stichtag: Date = new Date()): MinijobErgebnis {
  const { art, schonRvPflichtig = false, altersvollrente = false, privatVersichert = false, stundenProWoche } = e;
  const eigenerBeitrag = e.rentenversicherungspflicht && !altersvollrente;
  // W207: zweite Sicherung neben der Komponente — NaN, Infinity und negative Werte zählen als 0 (Guard G1)
  const verdienst = Number.isFinite(e.verdienst) && e.verdienst > 0 ? e.verdienst : 0;
  const minijobGrenze = getMinijobGrenzeMonat(stichtag);
  const mindestlohn = getAktuellerMindestlohn(stichtag);
  const status = getStatus(verdienst, minijobGrenze);

  // === ARBEITGEBER-ABGABEN ===
  // W206: KV-Pauschale gewerblich zum Stichtag (bis 2026 13 %, ab 01.01.2027 14,6 % plus durchschnittlicher
  // Zusatzbeitrag, 2027 zusammen 17,5 %; § 249b SGB V). Alle Beträge mit anteilCent: kaufmännisch auf
  // Cent, vorher rund2(Entgelt × Satz), das halbe Cent teils abrundete.
  // W207: Pauschalen nur im Minijob. § 249b SGB V, § 172 Abs. 3 und 3a SGB VI und § 40a Abs. 2 EStG
  // gelten für geringfügig Beschäftigte; im Übergangsbereich (§ 20 Abs. 2 SGB IV) und darüber zahlt der
  // Arbeitgeber seinen regulären Anteil. Vorher rechnete die Lib die Pauschalen bei jedem Verdienst
  // (1.500 €: KV und RV 420,00 € statt 332,03 € Arbeitgeberanteil, dazu 2 % Pauschsteuer).
  let agRv = 0, agKv = 0, agLst = 0, agUml = 0, agUnfall = 0;
  const agKvSatzProzent = privatVersichert ? 0 : art === 'gewerblich' ? getMinijobKvPauschaleProzent(stichtag) : 5;
  const u1 = e.ohneU1 && art === 'gewerblich' ? 0 : UMLAGE_U1_2026;

  if (status === 'minijob' && art === 'gewerblich') {
    agRv = anteilCent(verdienst, 0.15);   // 15 % RV
    agKv = anteilCent(verdienst, agKvSatzProzent / 100);
    agLst = anteilCent(verdienst, 0.02);  // 2 % pauschale Lohnsteuer
    agUml = rund2(anteilCent(verdienst, u1) + anteilCent(verdienst, UMLAGE_U2_2026) + anteilCent(verdienst, getInsolvenzgeldumlage(stichtag)));
  } else if (status === 'minijob') {
    agRv = anteilCent(verdienst, 0.05);           // 5 % RV
    agKv = anteilCent(verdienst, agKvSatzProzent / 100); // 5 % KV
    agLst = anteilCent(verdienst, 0.02);          // 2 % Pauschsteuer
    agUml = rund2(anteilCent(verdienst, UMLAGE_U1_2026) + anteilCent(verdienst, UMLAGE_U2_2026)); // keine Insolvenzgeldumlage
    agUnfall = anteilCent(verdienst, UNFALLVERSICHERUNG_PRIVATHAUSHALT_2026);
  }

  const agAbgabenGesamt = rund2(agRv + agKv + agLst + agUml + agUnfall);
  const agGesamtkosten = rund2(verdienst + agAbgabenGesamt);
  const agAufschlagProzent = verdienst > 0 ? rund2(agAbgabenGesamt * 100 / verdienst + 1e-9) : 0; // 1e-9: 9,625 ist als Kommazahl etwas kleiner

  // === ARBEITNEHMER-ABGABEN ===
  // AN-Eigenanteil zur RV: voller Beitrag (mindestens aus 175 €) minus AG-Pauschale (W167)
  const rvBasis = schonRvPflichtig ? verdienst : Math.max(verdienst, RV_MINDESTBEMESSUNG);
  const rvEigenanteil = (status === 'minijob' && eigenerBeitrag && verdienst > 0)
    ? Math.max(0, rund2(anteilCent(rvBasis, RV_BEITRAGSSATZ_2026) - agRv))
    : 0;

  const nettoAN = rund2(verdienst - rvEigenanteil);
  const nettoAN_ohneRv = rund2(verdienst);

  // === STUNDENLOHN ===
  // Der Mindestlohn wird am ungerundeten Stundenlohn geprüft und die Höchststunden werden abgerundet. Vorher ergab der
  // aufgerundete Höchstwert (360 €: 5,98 Std.), im Rechner eingetragen, „Stundenlohn unter Mindestlohn“.
  let stundenlohn: number | null = null;
  let unterMindestlohn = false;
  if (stundenProWoche && stundenProWoche > 0) {
    const genau = verdienst / (stundenProWoche * WOCHEN_PRO_MONAT);
    stundenlohn = rund2(genau);
    unterMindestlohn = genau < mindestlohn - 1e-9;
  }
  const maxStundenProWoche = Math.floor(verdienst / mindestlohn / WOCHEN_PRO_MONAT * 100 + 1e-9) / 100;

  // === RENTENPUNKTE ===
  // 1 Rentenpunkt = Durchschnittsbrutto 2026: 51.944 €/Jahr (§ 69 SGB VI + Anlage 1). Mit eigenem Beitrag zählt die
  // beitragspflichtige Einnahme, also mindestens 175 € im Monat, wo der Mindestbeitrag gilt (§ 163 Abs. 8, § 70 Abs. 1 SGB VI).
  // Wer befreit ist, bekommt Zuschläge im Verhältnis des Arbeitgeberbeitrags zum vollen Beitrag: Entgeltpunkte aus dem Verdienst
  // × 15 ÷ 18,6, im Privathaushalt × 5 ÷ 18,6 (§ 76b Abs. 1 und 2 SGB VI). Vorher standen dort 0 Punkte.
  const istMinijob = status === 'minijob' && verdienst > 0 && !altersvollrente;
  const punkteMit = istMinijob ? rvBasis * 12 / DURCHSCHNITTSENTGELT_2026 : 0;
  const punkteBefreit = istMinijob ? verdienst * 12 / DURCHSCHNITTSENTGELT_2026 * (art === 'gewerblich' ? 0.15 : 0.05) / RV_BEITRAGSSATZ_2026 : 0;
  const drei = (x: number) => Math.round(x * 1000) / 1000;

  return {
    verdienst: rund2(verdienst),
    status,
    rvEigenanteil,
    nettoAN,
    nettoAN_ohneRv,
    agRentenversicherung: agRv,
    agKrankenversicherung: agKv,
    agKvSatzProzent,
    agLohnsteuer: agLst,
    agUmlagen: agUml,
    agUnfallversicherung: agUnfall,
    agAbgabenGesamt,
    agGesamtkosten,
    agAufschlagProzent,
    stundenlohn,
    unterMindestlohn,
    maxStundenProWoche,
    minijobGrenze,
    midijobObergrenze: MIDIJOB_OBERGRENZE,
    mindestlohn,
    rentenpunkteMitBeitrag: drei(punkteMit),
    rentenpunkteBefreit: drei(punkteBefreit),
    rentenplusEuroMonat: rund2((punkteMit - punkteBefreit) * getAktuellerRentenwert(stichtag)),
  };
}
