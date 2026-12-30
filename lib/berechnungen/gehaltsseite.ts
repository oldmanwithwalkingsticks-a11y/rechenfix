/**
 * Rechnungen für die Gehaltsseiten unter /finanzen/…-euro-brutto-netto.
 *
 * Jeder Betrag im Text dieser Seiten kommt von hier. Bis Dezember 2026 standen viele getippt da und widersprachen der Tabelle
 * darüber: Steuerklasse 2 ohne Kind, sächsische Beispiele mit dem Beitrag der anderen Länder, Sparbeträge ohne Rechnung.
 * Alle Werte gelten für das Rechenjahr des Rechenkerns (SV_RECHENSTAND) und wandern am Jahreswechsel von selbst mit.
 */
import { BBG_KV_MONAT, BBG_RV_MONAT, berechneBruttoNetto, SV_RECHENSTAND, type BruttoNettoErgebnis } from './brutto-netto';
import { getAktuelleBuergergeldParameter } from './buergergeld-parameter';
import { KINDERGELD_PRO_KIND_MONAT } from './kindergeld';
import { getAktuellerMindestlohn, mindestlohnMonatVollzeit } from './mindestlohn';
import { WOCHEN_PRO_MONAT } from './_helpers';
import { JAEG_2026_JAHR, JAEG_2026_MONAT, KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT } from './sv-parameter';
import { berechneWohngeld, type Mietstufe } from './wohngeld';
import { KONSUM_ALLEIN_OHNE_WOHNEN, NEBENKOSTEN_QM, verdienstAnDerStelle, type Stadt } from './verdienststatistik';

export type Steuerklasse = 1 | 2 | 3 | 4 | 5 | 6;
export const RECHENJAHR = SV_RECHENSTAND.getFullYear();

/** 2.054,17 */
export const fmt = (v: number) => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 2.054 */
export const rund = (v: number) => Math.round(v).toLocaleString('de-DE');
/** 2.670, für Werte, die selbst nur geschätzt sind */
export const zehner = (v: number) => rund(Math.round(v / 10) * 10);
/** 18 oder 33,2 */
export const zahl = (v: number, stellen = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: stellen });

/**
 * Netto wie im Brutto-Netto-Rechner: gesetzlich versichert, durchschnittlicher Zusatzbeitrag, ohne Kirchensteuer. Ein Kind zählt
 * als Kinderfreibetrag 1,0 und als Kind unter 25; das spart den Zuschlag für Kinderlose in der Pflegeversicherung. In Sachsen
 * zahlen Beschäftigte dort 0,5 Prozentpunkte mehr (§ 58 Abs. 3 SGB XI).
 */
export function gehalt(brutto: number, steuerklasse: Steuerklasse, kinder: 0 | 1 = 0, sachsen = false): BruttoNettoErgebnis {
  return berechneBruttoNetto({
    bruttoMonat: brutto,
    steuerklasse,
    kirchensteuer: false,
    kirchensteuersatz: 9,
    kinderfreibetraege: kinder,
    kinderUnter25: kinder,
    bundesland: sachsen ? 'SN' : 'NW',
    kvArt: 'gesetzlich',
    kvZusatzbeitrag: KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT,
    kvPrivatBeitrag: 0,
    rvBefreit: false,
    abrechnungszeitraum: 'monat',
  });
}

/** Steuerklasse 2 gibt es nur mit Kind (§ 24b EStG), alle anderen Zeilen der Tabelle gelten ohne Kinder. */
export const kinderInTabelle = (steuerklasse: Steuerklasse): 0 | 1 => (steuerklasse === 2 ? 1 : 0);

/** Mitte der Bruttomonatsverdienste in Vollzeit, auf 10 € gerundet; sie ist aus Klassen von 200 € berechnet. */
export const MITTE_VOLLZEIT = Math.round(verdienstAnDerStelle(50) / 10) * 10;

/** Was von `plus` Euro mehr Brutto im Monat netto ankommt, Steuerklasse 1. */
export const nettoVonMehrBrutto = (brutto: number, plus: number) => gehalt(brutto + plus, 1).nettoMonat - gehalt(brutto, 1).nettoMonat;

/** Allein in einer Stadt, Steuerklasse 1: 50 m² zur mittleren Angebotsmiete mit Nebenkosten, danach die durchschnittlichen Ausgaben. */
export const WOHNUNG_ALLEIN_QM = 50;
export function alleinInStadt(brutto: number, stadt: Stadt) {
  const netto = gehalt(brutto, 1, 0, stadt.sachsen).nettoMonat;
  const kalt = WOHNUNG_ALLEIN_QM * stadt.mieteQm;
  const warm = kalt + WOHNUNG_ALLEIN_QM * NEBENKOSTEN_QM;
  const nachMiete = netto - warm;
  return { netto, kalt, warm, nachMiete, nachAusgaben: nachMiete - KONSUM_ALLEIN_OHNE_WOHNEN, mietanteil: (warm / netto) * 100 };
}

/** Paar mit einem Kind und einem Gehalt in Steuerklasse 3, dazu das Kindergeld: 75 m² zur mittleren Angebotsmiete. */
export const WOHNUNG_FAMILIE_QM = 75;
export const KINDERGELD = KINDERGELD_PRO_KIND_MONAT;
export function familieInStadt(brutto: number, stadt: Stadt) {
  const netto = gehalt(brutto, 3, 1, stadt.sachsen).nettoMonat;
  const einkommen = netto + KINDERGELD;
  const warm = WOHNUNG_FAMILIE_QM * (stadt.mieteQm + NEBENKOSTEN_QM);
  return { netto, einkommen, warm, nachMiete: einkommen - warm };
}

/** Wohngeld wie im Wohngeld-Rechner: ein Gehalt, keine Freibeträge, Miete mindestens so hoch wie der Höchstbetrag der Mietstufe. */
export function wohngeld(brutto: number, personen: number, mietstufe: Mietstufe): number {
  const ergebnis = berechneWohngeld({
    haushaltsmitglieder: personen,
    bruttoEinkommen: brutto,
    miete: 2000,
    mietstufe,
    heizkostenpauschale: true,
    freibetragSchwerbehindert: false,
    freibetragAlleinerziehend: false,
    freibetragErwerbstaetig: false,
  });
  if (!ergebnis) throw new Error('Wohngeld ohne Ergebnis');
  return ergebnis.wohngeldMonat;
}

/** Entgeltumwandlung für die Betriebsrente: `betrag` aus dem Brutto, was netto fehlt und was mit 15 % vom Arbeitgeber ankommt (§ 1a Abs. 1a BetrAVG). */
export function betriebsrente(brutto: number, betrag: number) {
  return { kostetNetto: gehalt(brutto, 1).nettoMonat - gehalt(brutto - betrag, 1).nettoMonat, imVertrag: betrag * 1.15 };
}

/** Zwei Gehälter im Haushalt: Netto zusammen mit den Steuerklassen 4 und 4 und mit 3 (höheres Gehalt) und 5. */
export function zweiGehaelter(hoeher: number, niedriger: number) {
  return {
    mit44: gehalt(hoeher, 4).nettoMonat + gehalt(niedriger, 4).nettoMonat,
    mit35: gehalt(hoeher, 3).nettoMonat + gehalt(niedriger, 5).nettoMonat,
  };
}

/** Mindestlohn eines Jahres, sein Monatsgehalt bei 40 Wochenstunden und die Wochenstunden, die er bei `brutto` höchstens erlaubt. */
export function mindestlohnGrenze(brutto: number, jahr: number) {
  const mindestlohn = getAktuellerMindestlohn(new Date(jahr, 5, 1));
  return {
    mindestlohn,
    vollzeit: mindestlohnMonatVollzeit(mindestlohn),
    wochenstunden: Math.floor((brutto / mindestlohn / WOCHEN_PRO_MONAT) * 10) / 10,
  };
}
/** Bruttostundenlohn bei dieser Wochenarbeitszeit (Monat = 52 ÷ 12 Wochen). */
export const stundenlohn = (brutto: number, wochenstunden: number) => brutto / (wochenstunden * WOCHEN_PRO_MONAT);

const GRUNDSICHERUNG = getAktuelleBuergergeldParameter(SV_RECHENSTAND);
export const REGELSATZ_ALLEIN = GRUNDSICHERUNG.regelsaetze.rbs1_alleinstehend;
/** Vom Bruttolohn nicht angerechnet (§ 11b Abs. 2 und 3 SGB II), hier immer der Höchstbetrag: Alle Seiten liegen über 1.500 €. */
export function erwerbsfreibetrag(mitKind: boolean): number {
  const f = GRUNDSICHERUNG.einkommensfreibetrag;
  const ende = mitKind ? f.stufe3ObergrenzeMitKind : f.stufe3ObergrenzeOhneKind;
  return (
    f.grundfreibetrag +
    (f.stufe1Obergrenze - f.grundfreibetrag) * f.stufe1Quote +
    (f.stufe2Obergrenze - f.stufe1Obergrenze) * f.stufe2QuoteOhneKind +
    (ende - f.stufe2Obergrenze) * f.stufe3Quote
  );
}
/** Regelbedarf für ein Paar mit einem Kind von 6 bis 13 Jahren, ohne Miete. */
export const REGELBEDARF_FAMILIE = 2 * GRUNDSICHERUNG.regelsaetze.rbs2_paarProPerson + GRUNDSICHERUNG.regelsaetze.rbs5_kind_6_13;
/** Bleibt dieser Familie nach der Warmmiete weniger, kommt ergänzende Grundsicherung infrage: Regelbedarf plus Freibetrag. */
export const FAMILIENGRENZE = REGELBEDARF_FAMILIE + erwerbsfreibetrag(true);
/** Ab dieser Warmmiete reicht das Gehalt für eine allein lebende Person nicht mehr: Netto minus Freibetrag minus Regelsatz. */
export const warmmieteBisGrundsicherung = (brutto: number) => gehalt(brutto, 1).nettoMonat - erwerbsfreibetrag(false) - REGELSATZ_ALLEIN;

/** Grenzen in der Sozialversicherung im Rechenjahr, je Monat (JAEG: Versicherungspflichtgrenze, § 6 Abs. 6 SGB V). */
export const GRENZEN = { krankenversicherung: BBG_KV_MONAT, rentenversicherung: BBG_RV_MONAT, privatMonat: JAEG_2026_MONAT, privatJahr: JAEG_2026_JAHR };

/** Altersvorsorgedepot (seit 01.01.2027, BGBl. 2026 I Nr. 156): 50 Cent je Euro bis 360 € im Jahr, 25 Cent je Euro bis 1.800 €. */
export const depotZulage = (eigenbeitragJahr: number) => Math.min(eigenbeitragJahr, 360) * 0.5 + Math.max(0, Math.min(eigenbeitragJahr, 1800) - 360) * 0.25;
