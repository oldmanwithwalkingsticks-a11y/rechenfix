import { berechneLohnsteuerMitZuschlaegenJahr, monatsanteilPAP, kirchensteuerAusBmg } from './lohnsteuer';
import { istSachsen, pvAnteilAg, pvAnteilAn2026, PV_BASIS_SATZ_2026 } from './pflegeversicherung';
import { istImUebergangsbereich, berechneBemessungsgrundlageAN, berechneBemessungsgrundlageGesamt, getMidijobUntergrenze, MIDIJOB_OBERGRENZE_MONAT } from './midijob-uebergang';
import { getAktuelleMidijobParameter } from './midijob-parameter';
import { getMinijobGrenzeMonat } from './mindestlohn';
import { getMinijobKvPauschaleProzent, KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT } from './sv-parameter';
import { anteilCent, VOLLZEIT_STUNDEN_MONAT } from './_helpers';

export interface BruttoNettoEingabe {
  bruttoMonat: number;
  steuerklasse: 1 | 2 | 3 | 4 | 5 | 6;
  kirchensteuer: boolean;
  kirchensteuersatz: 8 | 9;
  kinderfreibetraege: number;
  /**
   * Anzahl berücksichtigungsfähiger Kinder unter 25 Jahren für die PV
   * (§ 55 Abs. 3 SGB XI — eigener Begriff, nicht identisch mit
   * `kinderfreibetraege`). Wenn undefined, wird für Abwärtskompatibilität aus
   * `kinderfreibetraege` abgeleitet (Math.floor).
   */
  kinderUnter25?: number;
  /**
   * Land des Beschäftigungsorts, Kürzel oder Name; '' = außerhalb Sachsens. Nur Sachsen ändert die Rechnung (0,5 pp mehr
   * Pflegebeitrag, § 58 Abs. 3 SGB XI). Der Kirchensteuersatz kommt getrennt über `kirchensteuersatz`.
   */
  bundesland: string;
  kvArt: 'gesetzlich' | 'privat';
  kvZusatzbeitrag: number;
  /**
   * Privat Versicherte: voller Monatsbeitrag zur privaten Krankenversicherung ohne Pflege. Den Zuschuss des Arbeitgebers
   * (§ 257 Abs. 2 SGB V) rechnet die Lib selbst und zieht nur den Rest ab. Bei gesetzlich Versicherten ohne Wirkung.
   */
  kvPrivatBeitrag: number;
  /** Privat Versicherte: voller Monatsbeitrag zur privaten Pflegepflichtversicherung (§ 23 SGB XI). Fehlt er: 0. */
  pflegePrivatBeitrag?: number;
  /**
   * Privat Versicherte: Teil beider Beiträge, der die Lohnsteuer mindert, also ohne Wahlleistungen und Krankentagegeld
   * („Basisbeitrag“ in der Jahresbescheinigung der Versicherung, § 10 Abs. 1 Nr. 3 EStG). Fehlt er: der ganze Beitrag.
   */
  privatBasisbeitrag?: number;
  /**
   * Beamte zahlen keine Renten- und Arbeitslosenversicherung und keine Beiträge zur gesetzlichen Pflegeversicherung (§ 5 Abs. 1
   * SGB VI, § 27 Abs. 1 Nr. 1 SGB III, § 6 Abs. 1 Nr. 2 SGB V); ihre private Versicherung zahlen sie ohne Zuschuss. Ohne
   * Angabe: angestellt, auch für Mitglieder eines Versorgungswerks: Ihr Beitrag ist in der Regel so hoch wie der zur
   * Rentenversicherung (§ 172a SGB VI), und die Vorsorgepauschale ist dieselbe (§ 39b Abs. 2 Satz 5 Nr. 3 Buchst. a EStG).
   */
  status?: 'angestellt' | 'beamte';
  /**
   * Kein Zuschlag für Kinderlose, obwohl kein Kind unter 25 da ist: Versicherte unter 23 und Eltern, deren Kinder alle
   * 25 oder älter sind (§ 55 Abs. 3 Satz 1 bis 3 SGB XI). Ohne Angabe: nein.
   */
  ohneKinderlosenzuschlag?: boolean;
  /** Minijob: auf Antrag von der Rentenversicherung befreit (§ 6 Abs. 1b SGB VI). Über der Minijob-Grenze ohne Wirkung. */
  rvBefreit: boolean;
  abrechnungszeitraum: 'monat' | 'jahr';
  weihnachtsgeld?: number; // Brutto-Weihnachtsgeld (0 = keins)
  /**
   * W168: regelmäßiges Monatsentgelt für die Zone der Sozialversicherung, wenn es vom Brutto dieses
   * Monats abweicht. Bei Kurzarbeit bleibt das Soll-Entgelt maßgeblich; ein vorübergehend niedriges
   * Ist-Entgelt macht keinen Minijob oder Midijob. Fehlt das Feld: Brutto plus ein Zwölftel Weihnachtsgeld.
   */
  regelEntgeltMonat?: number;
}

export interface WeihnachtsgeldErgebnis {
  brutto: number;
  lohnsteuer: number;
  solidaritaet: number;
  kirchensteuer: number;
  krankenversicherung: number;
  rentenversicherung: number;
  arbeitslosenversicherung: number;
  pflegeversicherung: number;
  abzuege: number;
  netto: number;
}

export interface BruttoNettoErgebnis {
  bruttoMonat: number;
  bruttoJahr: number;
  lohnsteuer: number;
  solidaritaet: number;
  kirchensteuer: number;
  krankenversicherung: number;
  rentenversicherung: number;
  arbeitslosenversicherung: number;
  pflegeversicherung: number;
  gesamtAbzuege: number;
  nettoMonat: number;
  nettoJahr: number;
  steuernGesamt: number;
  sozialabgabenGesamt: number;
  nettoProStunde: number;          // Netto ÷ (40 × 52 ÷ 12) Stunden, W196 (vorher ÷ 160)
  abzuegeProzent: number;
  weihnachtsgeld?: WeihnachtsgeldErgebnis;
  /** Zuschuss des Arbeitgebers zur privaten Kranken- und Pflegeversicherung, zusammen; schon vom Beitrag abgezogen. Sonst 0. */
  arbeitgeberzuschuss: number;
  /** Beitrag zur Pflegeversicherung enthält den Zuschlag für Kinderlose. */
  kinderlosenzuschlag: boolean;
  /**
   * W167: Zone der Sozialversicherung nach dem regelmäßigen Monatsentgelt (laufendes Brutto plus ein
   * Zwölftel des Weihnachtsgelds). 'regulaer' auch bei Steuerklasse VI im Bereich bis 2.000 €.
   */
  svZone: SvZone;
}

export type SvZone = 'minijob' | 'uebergang' | 'regulaer';

export const BUNDESLAENDER = [
  { kuerzel: 'BW', name: 'Baden-Württemberg', kirchensteuersatz: 8 as const },
  { kuerzel: 'BY', name: 'Bayern', kirchensteuersatz: 8 as const },
  { kuerzel: 'BE', name: 'Berlin', kirchensteuersatz: 9 as const },
  { kuerzel: 'BB', name: 'Brandenburg', kirchensteuersatz: 9 as const },
  { kuerzel: 'HB', name: 'Bremen', kirchensteuersatz: 9 as const },
  { kuerzel: 'HH', name: 'Hamburg', kirchensteuersatz: 9 as const },
  { kuerzel: 'HE', name: 'Hessen', kirchensteuersatz: 9 as const },
  { kuerzel: 'MV', name: 'Mecklenburg-Vorpommern', kirchensteuersatz: 9 as const },
  { kuerzel: 'NI', name: 'Niedersachsen', kirchensteuersatz: 9 as const },
  { kuerzel: 'NW', name: 'Nordrhein-Westfalen', kirchensteuersatz: 9 as const },
  { kuerzel: 'RP', name: 'Rheinland-Pfalz', kirchensteuersatz: 9 as const },
  { kuerzel: 'SL', name: 'Saarland', kirchensteuersatz: 9 as const },
  { kuerzel: 'SN', name: 'Sachsen', kirchensteuersatz: 9 as const },
  { kuerzel: 'ST', name: 'Sachsen-Anhalt', kirchensteuersatz: 9 as const },
  { kuerzel: 'SH', name: 'Schleswig-Holstein', kirchensteuersatz: 9 as const },
  { kuerzel: 'TH', name: 'Thüringen', kirchensteuersatz: 9 as const },
];

// Lohnsteuer/Jahressteuer via zentrale PAP-2026-Formel (§ 32a EStG)
// aus lib/berechnungen/lohnsteuer.ts — eine Quelle der Wahrheit, keine lineare
// Approximation mehr. Der BruttoNetto-Rechner kennt kein Jahresfreibetrag-Feld → 0.
// Die Vorsorgepauschale nach § 39b Abs. 2 Satz 5 Nr. 3 EStG wird mit den konkreten SV-Daten des
// Nutzers ermittelt (Zusatzbeitrag, PV-Kinderlosenstatus, privat versichert, Beamte).
function buildVorsorgeParams(eingabe: BruttoNettoEingabe, zuschuss: number): {
  kvArt: 'gesetzlich' | 'privat';
  kvZusatzbeitragProzent: number;
  kinderUnter25: number;
  kvPrivatBeitragJahr: number;
  rvBefreit: boolean;
  pvKinderlosZuschlag: boolean;
  pvSachsen: boolean;
  avFrei: boolean;
} {
  const kinderUnter25 = eingabe.kinderUnter25 ?? Math.floor(eingabe.kinderfreibetraege);
  const beamte = eingabe.status === 'beamte';
  const privat = istPrivat(eingabe);
  // Buchst. d: Bei privat Versicherten mindert der Basisbeitrag abzüglich des steuerfreien Arbeitgeberzuschusses die Lohnsteuer.
  const beitrag = eingabe.kvPrivatBeitrag + (eingabe.pflegePrivatBeitrag ?? 0);
  const basis = Math.min(beitrag, eingabe.privatBasisbeitrag ?? beitrag);
  return {
    kvArt: privat ? 'privat' : 'gesetzlich',
    kvZusatzbeitragProzent: eingabe.kvZusatzbeitrag,
    kinderUnter25,
    kvPrivatBeitragJahr: privat ? Math.max(0, basis - zuschuss) * 12 : 0,
    rvBefreit: beamte,
    // W147: Der PV-Abzug unten (pvAnteilAn2026) enthält bei 0 Kindern den Zuschlag für
    // Kinderlose. Die Vorsorgepauschale muss ihn dann ebenfalls enthalten (PAP-Eingang PVZ).
    pvKinderlosZuschlag: !privat && kinderUnter25 === 0 && !eingabe.ohneKinderlosenzuschlag,
    pvSachsen: istSachsen(eingabe.bundesland),
    avFrei: beamte,
  };
}

/** Beamte sind hier immer privat versichert; freiwillig gesetzlich versicherte bildet der Rechner nicht ab. */
function istPrivat(eingabe: BruttoNettoEingabe): boolean {
  return eingabe.kvArt === 'privat' || eingabe.status === 'beamte';
}

/**
 * Zuschuss des Arbeitgebers für privat Versicherte: so viel, wie er bei einem gesetzlich Versicherten mit dem durchschnittlichen
 * Zusatzbeitrag zahlen würde, höchstens die Hälfte des Beitrags (§ 257 Abs. 2 SGB V, § 61 Abs. 2 SGB XI; Sachsen 1,3 %
 * in der Pflege, § 58 Abs. 3 SGB XI). 2026 höchstens 508,59 € und 104,63 € im Monat. Beamte und Minijobber bekommen keinen.
 */
export function arbeitgeberzuschussPrivat(eingabe: BruttoNettoEingabe, bruttoMonat: number, svZone: SvZone): { kv: number; pv: number } {
  if (!istPrivat(eingabe) || eingabe.status === 'beamte' || svZone === 'minijob' || bruttoMonat <= 0) return { kv: 0, pv: 0 };
  const basis = Math.min(bruttoMonat, BBG_KV_MONAT);
  return {
    kv: Math.min(anteilCent(eingabe.kvPrivatBeitrag, 0.5), anteilCent(basis, KV_BASISSATZ_AN_2026) + anteilCent(basis, KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT / 200)),
    pv: Math.min(anteilCent(eingabe.pflegePrivatBeitrag ?? 0, 0.5), anteilCent(basis, pvAnteilAg(istSachsen(eingabe.bundesland)))),
  };
}

// W147: Lohnsteuer, Soli und Kirchensteuer-Bemessungsgrundlage kommen aus einem PAP-Lauf
// (berechneLohnsteuerMitZuschlaegenJahr). Keine eigene Soli- oder KiSt-Formel in dieser Datei.
function berechneJahreswerte(
  jahresBrutto: number,
  eingabe: BruttoNettoEingabe,
  vorsorge: ReturnType<typeof buildVorsorgeParams>,
) {
  return berechneLohnsteuerMitZuschlaegenJahr(jahresBrutto, eingabe.steuerklasse, 0, eingabe.kinderfreibetraege, vorsorge);
}

// Beitragsbemessungsgrenzen 2026 (einheitlich, seit 2025 keine West/Ost-Trennung)
export const BBG_KV_MONAT = 5812.50;   // · 69.750 €/Jahr
export const BBG_RV_MONAT = 8450;      // · 101.400 €/Jahr

// SV-AN-Beitragssätze 2026 (paritätisch hälftig, exportiert für Konsumenten außerhalb
// dieser Lib, z. B. GmbhGfRechner). KV-Zusatzbeitrag kommt aus sv-parameter.ts,
// PV-Satz + Kinderabschlag aus pflegeversicherung.ts (pvAnteilAn2026).
export const KV_BASISSATZ_AN_2026 = 0.073;    // § 241 SGB V: 14,6 % hälftig
export const RV_SATZ_AN_2026 = 0.093;         // § 158 SGB VI: 18,6 % hälftig
export const AV_SATZ_AN_2026 = 0.013;         // § 341 SGB III: 2,6 % hälftig
// Minijob (gewerblich): RV-Eigenanteil des Arbeitnehmers = 18,6 % Beitragssatz − 15 % Arbeitgeberanteil
// (§ 168 Abs. 1 Nr. 1b SGB VI), wie in minijob.ts. Entfällt bei Befreiung (§ 6 Abs. 1b SGB VI).
export const RV_EIGENANTEIL_MINIJOB_2026 = 0.036;
// W167: Mindestbeitragsbemessungsgrundlage in der RV des Minijobs (§ 163 Abs. 8 SGB VI). Der volle
// Beitrag von 18,6 % wird mindestens aus 175 € berechnet (32,55 €); der Arbeitgeber zahlt 15 % des
// tatsächlichen Entgelts, den Rest der Arbeitnehmer. Ab 175 € ergibt das genau 3,6 %.
// Beispiel Minijob-Zentrale (FAQ 54): 150 € → Arbeitgeber 22,50 €, Arbeitnehmer 10,05 €.
export const RV_MINDESTBEMESSUNG_MINIJOB = 175;

// W166: Rechenstand der Sozialversicherung. Minijob-Grenze und Übergangsbereich werden zum selben
// Stichtag bestimmt wie alle übrigen Werte dieser Datei (Lohnsteuer-PAP, BBG und Beitragssätze 2026).
// Ohne diesen Stichtag würde ab 01.01.2027 die Minijob-Grenze 633 € gelten, während Faktor F,
// BE-Formeln und alle Sätze noch von 2026 sind. Umstellung auf 2027 im Termin midijob-parameter-2027.
// W173: Auch der Wahrer-Stundenlohn-Rechner nimmt Feiertage und Mindestlohn aus diesem Jahr. Beim
// Umstellen dort die Beispielwerte im Block wahrer-stundenlohn (finanzen.ts) und den Eintrag
// wahrer-stundenlohn in lib/social/captions.json neu rechnen, danach Bilder nach CLAUDE.md.
// W191: lokale Mitternacht; vorher new Date('2026-07-01') = UTC-Mitternacht, westlich von UTC der 30.06.2026.
export const SV_RECHENSTAND = new Date(2026, 6, 1);
// Alias für interne Verwendung
const BBG_KV = BBG_KV_MONAT;
const BBG_RV = BBG_RV_MONAT;

export function berechneBruttoNetto(eingabe: BruttoNettoEingabe): BruttoNettoErgebnis {
  let brutto = eingabe.bruttoMonat;
  if (eingabe.abrechnungszeitraum === 'jahr') {
    brutto = eingabe.bruttoMonat / 12;
  }

  const bbgRv = BBG_RV;
  const wgBrutto = eingabe.weihnachtsgeld ?? 0;
  const svZone = eingabe.status === 'beamte'
    ? 'regulaer'
    : bestimmeSvZone(eingabe.regelEntgeltMonat ?? brutto + wgBrutto / 12, eingabe.steuerklasse);
  // W176: Im Minijob zahlt der Arbeitnehmer keinen Beitrag zur Kranken-, Pflege- und
  // Arbeitslosenversicherung. Bei Lohnsteuer nach den individuellen Merkmalen (Steuerkarte statt
  // Pauschalsteuer) entfallen deshalb diese Teilbeträge der Vorsorgepauschale (BMF-Schreiben vom
  // 14.08.2025 zur Vorsorgepauschale ab 2026): KV und PV nach Rn. 16 (PAP: PKV = 1 ohne Beitrag), AV nach
  // Rn. 22, weil der Minijob in der Arbeitslosenversicherung versicherungsfrei ist (§ 27 Abs. 2 SGB III;
  // PAP: ALV = 1). Der Teilbetrag RV bleibt typisiert und entfällt bei Befreiung (Rn. 11, rvBefreit =
  // KRV 1). Wirkt nur in den Klassen V und VI; in I bis IV liegt ein Minijob unter dem Grundfreibetrag.
  // Vorher rechnete der PAP hier die Teilbeträge wie bei einem regulären Job, die Lohnsteuer lag zu niedrig.
  // Privat Versicherte: Ihr eigener Beitrag zählt auch im Minijob (§ 39b Abs. 2 Satz 5 Nr. 3 Buchst. d EStG).
  const zuschuss = arbeitgeberzuschussPrivat(eingabe, brutto, svZone);
  const privat = istPrivat(eingabe);
  const vorsorge = buildVorsorgeParams(eingabe, zuschuss.kv + zuschuss.pv);
  const vorsorgeParams = svZone === 'minijob'
    ? { ...vorsorge, kvArt: 'privat' as const, rvBefreit: eingabe.rvBefreit, pvKinderlosZuschlag: false, avFrei: true }
    : vorsorge;

  // Lohnsteuer, Soli, Kirchensteuer — Monatswerte wie im PAP bei monatlichem Lohnzahlungszeitraum.
  // Kinderfreibeträge wirken nur auf Soli und Kirchensteuer (§ 51a Abs. 2a EStG, § 3 Abs. 2a SolzG),
  // der Soli hat Freigrenze (Klasse III doppelt) und Milderungszone (§§ 3, 4 SolzG).
  const jahreswerte = berechneJahreswerte(brutto * 12, eingabe, vorsorgeParams);
  const lohnsteuer = monatsanteilPAP(jahreswerte.lstJahr);
  const solidaritaet = monatsanteilPAP(jahreswerte.soliJahr);
  const kstSatz = eingabe.kirchensteuersatz;
  const kirchensteuer = eingabe.kirchensteuer
    ? kirchensteuerAusBmg(monatsanteilPAP(jahreswerte.kistBmgJahr), kstSatz)
    : 0;

  // Sozialabgaben
  // W163: Sonderzonen nach SGB IV.
  //  - Minijob (bis zur Geringfügigkeitsgrenze, § 8 Abs. 1a SGB IV): Der Arbeitnehmer trägt nur den
  //    RV-Eigenanteil (W167: mit Mindestbemessung 175 €, § 163 Abs. 8 SGB VI; entfällt bei Befreiung).
  //    KV, PV und AV zahlt allein der Arbeitgeber.
  //  - Übergangsbereich (§ 20 Abs. 2a SGB IV, Geringfügigkeitsgrenze + 0,01 € bis 2.000 €): Der
  //    Arbeitnehmeranteil je Zweig wird aus der reduzierten Bemessungsgrundlage BE_AN (Satz 6)
  //    berechnet. Der PV-Zuschlag für Kinderlose wird abweichend aus BE_gesamt (Satz 1) berechnet
  //    und vom Arbeitnehmer allein getragen (DRV, Übergangsbereich; lohn-info.de, Beispiel 2026).
  //  - Lohnsteuer und Vorsorgepauschale bleiben unberührt: Der Übergangsbereich ist steuerlich
  //    unbeachtlich.
  // W167: Die Zone richtet sich nach dem regelmäßigen Monatsentgelt. Ein Weihnachtsgeld, das sicher
  // jedes Jahr gezahlt wird, zählt mit einem Zwölftel mit (Geringfügigkeits-Richtlinien B 2.2.1;
  // Gemeinsames Rundschreiben Übergangsbereich vom 20.12.2022, Ziffer 4.2.1). Steuerklasse VI heißt,
  // es gibt einen Hauptjob: Für den Übergangsbereich zählen dann alle versicherungspflichtigen Entgelte
  // zusammen (§ 20 Abs. 2 Halbsatz 2 SGB IV). Der Rechner nimmt an, dass die Summe über 2.000 € liegt,
  // und rechnet die vollen Sätze. Ein erster Minijob neben dem Hauptjob bleibt Minijob (§ 8 Abs. 2
  // Satz 1 SGB IV).

  // PV-AN-Satz nach § 55 Abs. 3 SGB XI — Kinderlos-Zuschlag UND Kinderabschlag (2.–5. Kind).
  // Anzahl berücksichtigungsfähiger Kinder unter 25: bevorzugt das explizite Feld;
  // Fallback für Abwärtskompatibilität aus `kinderfreibetraege` (ganzzahlig gerundet).
  const kinderUnter25 = eingabe.kinderUnter25 ?? Math.floor(eingabe.kinderfreibetraege);
  const sachsen = istSachsen(eingabe.bundesland);
  const pvSatz = pvAnteilAn2026(kinderUnter25, !eingabe.ohneKinderlosenzuschlag, false, sachsen);
  // Zuschlag für Kinderlose getrennt, weil er im Übergangsbereich aus BE_gesamt berechnet wird
  // (pvAnteilAn2026 mit hatKindGehabt = true liefert denselben Satz ohne Zuschlag).
  const pvZuschlag = pvSatz - pvAnteilAn2026(kinderUnter25, true, true, sachsen);

  const lfd = anSvMonat(brutto, svZone, eingabe, pvSatz, pvZuschlag, zuschuss);
  const krankenversicherung = lfd.kv;
  const rentenversicherung = lfd.rv;
  const arbeitslosenversicherung = lfd.av;
  const pflegeversicherung = lfd.pv;

  const steuernGesamt = lohnsteuer + solidaritaet + kirchensteuer;
  const sozialabgabenGesamt = krankenversicherung + rentenversicherung + arbeitslosenversicherung + pflegeversicherung;
  const gesamtAbzuege = steuernGesamt + sozialabgabenGesamt;
  const nettoMonat = Math.round((brutto - gesamtAbzuege) * 100) / 100;

  // Weihnachtsgeld-Berechnung
  let weihnachtsgeldErgebnis: WeihnachtsgeldErgebnis | undefined;

  if (wgBrutto > 0) {
    // Steuer auf den sonstigen Bezug wie im PAP (MSONST): Jahreslohnsteuer mit WG minus ohne WG.
    const jahresBruttoOhne = brutto * 12;
    const jahresBruttoMit = jahresBruttoOhne + wgBrutto;
    const ohne = berechneJahreswerte(jahresBruttoOhne, eingabe, vorsorgeParams);
    const mit = berechneJahreswerte(jahresBruttoMit, eingabe, vorsorgeParams);
    const wgLohnsteuer = Math.max(0, Math.round((mit.lstJahr - ohne.lstJahr) * 100) / 100);

    // Soli auf den sonstigen Bezug (PAP MSOLZSTS): 5,5 % der Steuer auf den Bezug, sobald die
    // fiktive Jahressteuer MIT Bezug und MIT Kinderfreibeträgen die Freigrenze übersteigt
    // (Klasse III doppelt); für sonstige Bezüge kennt der PAP keine Milderungszone. Die
    // Bedingung ist genau dann erfüllt, wenn der PAP für das Jahr mit Bezug einen Soli > 0
    // ausweist — so bleibt die Freigrenze allein im PAP und steht hier nicht als Literal.
    const wgSolidaritaet = mit.soliJahr > 0
      ? Math.floor(Math.round(wgLohnsteuer * 100) * 5.5 / 100) / 100
      : 0;

    // Kirchensteuer auf den Bezug: Bemessungsgrundlage ist die Steuer auf den Bezug selbst (PAP BKS = STS).
    const wgKirchensteuer = eingabe.kirchensteuer
      ? kirchensteuerAusBmg(wgLohnsteuer, kstSatz)
      : 0;

    // SV-Beiträge auf das Weihnachtsgeld (W167).
    //  - Regulär: Einmalzahlung bis zur anteiligen Jahres-BBG (§ 23a Abs. 3 SGB IV), Auszahlung im
    //    Dezember angenommen: Jahres-BBG minus laufendes beitragspflichtiges Jahresentgelt.
    //  - Minijob und Übergangsbereich: Die Einmalzahlung gehört in den Auszahlungsmonat (§ 23a Abs. 1
    //    Satz 3 SGB IV). Beitrag = Beitrag aus (laufend + Weihnachtsgeld) minus Beitrag aus dem laufenden
    //    Entgelt. Im Übergangsbereich gilt die Formel, solange der Monat 2.000 € nicht übersteigt;
    //    darüber die allgemeinen Regeln (Gemeinsames Rundschreiben vom 20.12.2022, Ziffer 4.3.3.3).
    let wgKV: number;
    let wgRV: number;
    let wgAV: number;
    let wgPV: number;
    if (svZone === 'regulaer') {
      const restKv = Math.max(0, 12 * BBG_KV - 12 * Math.min(brutto, BBG_KV));
      const restRv = Math.max(0, 12 * bbgRv - 12 * Math.min(brutto, bbgRv));
      const kvBasisWg = Math.min(wgBrutto, restKv);
      const rvBasisWg = Math.min(wgBrutto, restRv);
      wgKV = privat
        ? 0 // PKV: kein zusätzlicher Beitrag
        : anteilCent(kvBasisWg, KV_BASISSATZ_AN_2026) + anteilCent(kvBasisWg, eingabe.kvZusatzbeitrag / 200);
      wgRV = eingabe.status === 'beamte' ? 0 : anteilCent(rvBasisWg, RV_SATZ_AN_2026);
      wgAV = eingabe.status === 'beamte' ? 0 : anteilCent(rvBasisWg, AV_SATZ_AN_2026);
      // PV auf WG: gleiche Staffel nach § 55 Abs. 3 SGB XI wie beim Monatsbrutto
      wgPV = privat ? 0 : anteilCent(kvBasisWg, pvSatz);
    } else {
      const monat = brutto + wgBrutto;
      const zoneMonat: SvZone = svZone === 'uebergang' && monat > MIDIJOB_OBERGRENZE_MONAT ? 'regulaer' : svZone;
      const mit = anSvMonat(monat, zoneMonat, eingabe, pvSatz, pvZuschlag, zuschuss);
      const r = (x: number) => Math.round(x * 100) / 100;
      wgKV = privat ? 0 : r(mit.kv - lfd.kv);
      wgRV = r(mit.rv - lfd.rv);
      wgAV = r(mit.av - lfd.av);
      wgPV = r(mit.pv - lfd.pv);
    }

    const wgAbzuege = wgLohnsteuer + wgSolidaritaet + wgKirchensteuer + wgKV + wgRV + wgAV + wgPV;
    const wgNetto = Math.round((wgBrutto - wgAbzuege) * 100) / 100;

    weihnachtsgeldErgebnis = {
      brutto: wgBrutto,
      lohnsteuer: wgLohnsteuer,
      solidaritaet: wgSolidaritaet,
      kirchensteuer: wgKirchensteuer,
      krankenversicherung: Math.round(wgKV * 100) / 100,
      rentenversicherung: wgRV,
      arbeitslosenversicherung: wgAV,
      pflegeversicherung: Math.round(wgPV * 100) / 100,
      abzuege: Math.round(wgAbzuege * 100) / 100,
      netto: wgNetto,
    };
  }

  return {
    bruttoMonat: Math.round(brutto * 100) / 100,
    bruttoJahr: Math.round(brutto * 12 * 100) / 100,
    lohnsteuer,
    solidaritaet,
    kirchensteuer,
    krankenversicherung: Math.round(krankenversicherung * 100) / 100,
    rentenversicherung,
    arbeitslosenversicherung,
    pflegeversicherung: Math.round(pflegeversicherung * 100) / 100,
    gesamtAbzuege: Math.round(gesamtAbzuege * 100) / 100,
    nettoMonat,
    nettoJahr: Math.round(nettoMonat * 12 * 100) / 100,
    steuernGesamt: Math.round(steuernGesamt * 100) / 100,
    sozialabgabenGesamt: Math.round(sozialabgabenGesamt * 100) / 100,
    nettoProStunde: Math.round(nettoMonat / VOLLZEIT_STUNDEN_MONAT * 100) / 100,
    abzuegeProzent: brutto > 0 ? Math.round((gesamtAbzuege / brutto) * 1000) / 10 : 0,
    weihnachtsgeld: weihnachtsgeldErgebnis,
    arbeitgeberzuschuss: Math.round((zuschuss.kv + zuschuss.pv) * 100) / 100,
    kinderlosenzuschlag: !privat && svZone !== 'minijob' && pvZuschlag > 0,
    svZone,
  };
}

function bestimmeSvZone(regelEntgelt: number, steuerklasse: number): SvZone {
  if (regelEntgelt <= 0) return 'regulaer';
  if (regelEntgelt <= getMinijobGrenzeMonat(SV_RECHENSTAND)) return 'minijob';
  if (steuerklasse !== 6 && regelEntgelt <= MIDIJOB_OBERGRENZE_MONAT) return 'uebergang';
  return 'regulaer';
}

/**
 * W167: Arbeitnehmeranteile eines Monats für ein Entgelt in einer festen Zone (laufender Monat oder
 * Auszahlungsmonat des Weihnachtsgelds).
 *  - minijob: nur RV, Gesamtbeitrag 18,6 % aus mindestens 175 € minus 15 % Arbeitgeberanteil. In Steuerklasse VI
 *    gibt es einen Hauptjob; wer dort schon rentenversicherungspflichtig ist, zahlt keinen Mindestbeitrag
 *    (Minijob-Zentrale, „Rentenversicherungspflicht“, gelesen am 28.12.2026).
 *  - uebergang: BE_AN je Zweig, PV-Zuschlag aus BE_gesamt. Liegt das Monatsentgelt unter der
 *    Untergrenze (nur möglich, wenn das Weihnachtsgeld die Zone hebt), gilt BE = Entgelt × F, und der
 *    Arbeitnehmer trägt nur den PV-Zuschlag (Gemeinsames Rundschreiben vom 20.12.2022, Ziffer 4.3.3.2).
 *  - regulaer: halbe Sätze bis zur monatlichen BBG.
 * Jeder Beitrag wird mit anteilCent kaufmännisch auf Cent gerundet (§ 2 Abs. 1 BVV). Math.round allein
 * traf den halben Cent nicht immer: 5.812,50 € × 1,8 % sind 104,625 €, also 104,63 €, nicht 104,62 €.
 */
function anSvMonat(
  ae: number,
  zone: SvZone,
  eingabe: BruttoNettoEingabe,
  pvSatz: number,
  pvZuschlag: number,
  zuschuss: { kv: number; pv: number },
): { kv: number; rv: number; av: number; pv: number } {
  const r = (x: number) => Math.round(x * 100) / 100;
  // Private Kranken- und Pflegeversicherung: eigener Anteil nach Abzug des Zuschusses, in jeder Zone gleich. Ein Beitrag zur
  // gesetzlichen Pflegeversicherung fällt nicht an (§ 23 SGB XI).
  const eigen = istPrivat(eingabe)
    ? { kv: r(eingabe.kvPrivatBeitrag - zuschuss.kv), pv: r((eingabe.pflegePrivatBeitrag ?? 0) - zuschuss.pv) }
    : null;
  const kvHalb = (basis: number) => anteilCent(basis, KV_BASISSATZ_AN_2026) + anteilCent(basis, eingabe.kvZusatzbeitrag / 200);
  if (ae <= 0 || eingabe.status === 'beamte') return { kv: eigen?.kv ?? 0, rv: 0, av: 0, pv: eigen?.pv ?? 0 };

  if (zone === 'minijob') {
    // W206: Cent kaufmännisch über anteilCent, wie im Minijob-Rechner (minijob.ts)
    const rv = eingabe.rvBefreit
      ? 0
      : Math.max(0, r(anteilCent(eingabe.steuerklasse === 6 ? ae : Math.max(ae, RV_MINDESTBEMESSUNG_MINIJOB), 0.186) - anteilCent(ae, 0.15)));
    return { kv: eigen?.kv ?? 0, rv, av: 0, pv: eigen?.pv ?? 0 };
  }

  if (zone === 'uebergang' && ae < getMidijobUntergrenze(SV_RECHENSTAND)) {
    const be = r(ae * getAktuelleMidijobParameter(SV_RECHENSTAND).faktorF);
    return { kv: eigen?.kv ?? 0, rv: 0, av: 0, pv: eigen?.pv ?? anteilCent(be, pvZuschlag) };
  }

  if (zone === 'uebergang' && istImUebergangsbereich(ae, SV_RECHENSTAND)) {
    const beAn = r(berechneBemessungsgrundlageAN(ae, SV_RECHENSTAND));
    const beGesamt = r(berechneBemessungsgrundlageGesamt(ae, SV_RECHENSTAND));
    return {
      kv: eigen?.kv ?? kvHalb(Math.min(beAn, BBG_KV)),
      rv: anteilCent(Math.min(beAn, BBG_RV), RV_SATZ_AN_2026),
      av: anteilCent(Math.min(beAn, BBG_RV), AV_SATZ_AN_2026),
      pv: eigen?.pv ?? anteilCent(beAn, pvSatz - pvZuschlag) + anteilCent(beGesamt, pvZuschlag),
    };
  }

  const kvBasis = Math.min(ae, BBG_KV);
  const rvBasis = Math.min(ae, BBG_RV);
  return {
    kv: eigen?.kv ?? kvHalb(kvBasis),
    rv: anteilCent(rvBasis, RV_SATZ_AN_2026),
    av: anteilCent(rvBasis, AV_SATZ_AN_2026),
    pv: eigen?.pv ?? anteilCent(kvBasis, pvSatz),
  };
}

/**
 * W166: Arbeitgeberanteil zur Sozialversicherung für ein Monatsentgelt, gesetzlich krankenversichert,
 * Rechenstand 2026, ohne Umlagen (U1, U2, Insolvenzgeld) und ohne Unfallversicherung.
 *  - Minijob (gewerblich): Pauschalbeiträge KV (§ 249b SGB V) und RV 15 % (§ 168 Abs. 1 Nr. 1b SGB VI).
 *    W206: KV-Pauschale zum Rechenstand aus sv-parameter.ts, 2026 13 %, ab 2027 14,6 % plus durchschnittlicher
 *    Zusatzbeitrag (2027: 17,5 %, GKV-Beitragssatzstabilisierungsgesetz). Beträge über anteilCent.
 *  - Übergangsbereich: Gesamtbeitrag je Zweig aus BE_gesamt (halber Satz, auf Cent gerundet, verdoppelt)
 *    minus Arbeitnehmeranteil je Zweig aus BE_AN; der PV-Zuschlag für Kinderlose belastet nur den
 *    Arbeitnehmer (§ 20 Abs. 2a SGB IV; DRV, Übergangsbereich). Prüfanker lohn-info.de: AE 1.000 €,
 *    Zusatzbeitrag 3,0 % → 241,62 €.
 *  - sonst: halbe Beitragssätze bis zur jeweiligen Beitragsbemessungsgrenze; ebenso bei Steuerklasse VI
 *    (W167, Zweitjob: alle versicherungspflichtigen Entgelte zählen zusammen, § 20 Abs. 2 SGB IV).
 *  - Sachsen (`bundesland`, § 58 Abs. 3 und 5 SGB XI): Der Arbeitnehmer trägt in der Pflegeversicherung 2,3 % statt 1,8 %,
 *    der Arbeitgeber entsprechend weniger; im Minijob ohne Folge.
 */
export function berechneArbeitgeberSvMonat(
  bruttoMonat: number,
  kvZusatzbeitragProzent: number,
  steuerklasse?: number,
  bundesland: string = '',
): number {
  const r = (x: number) => Math.round(x * 100) / 100;
  const pvAg = pvAnteilAg(istSachsen(bundesland));
  if (bruttoMonat <= 0) return 0;
  if (bruttoMonat <= getMinijobGrenzeMonat(SV_RECHENSTAND)) {
    return r(anteilCent(bruttoMonat, getMinijobKvPauschaleProzent(SV_RECHENSTAND) / 100) + anteilCent(bruttoMonat, 0.15));
  }
  const halbKv = KV_BASISSATZ_AN_2026 + kvZusatzbeitragProzent / 200;
  // W167: Steuerklasse VI (Zweitjob) ohne Übergangsbereich, wie in berechneBruttoNetto.
  if (steuerklasse !== 6 && istImUebergangsbereich(bruttoMonat, SV_RECHENSTAND)) {
    const g = r(berechneBemessungsgrundlageGesamt(bruttoMonat, SV_RECHENSTAND));
    const a = r(berechneBemessungsgrundlageAN(bruttoMonat, SV_RECHENSTAND));
    const kv = anteilCent(g, halbKv) * 2 - (anteilCent(a, KV_BASISSATZ_AN_2026) + anteilCent(a, kvZusatzbeitragProzent / 200));
    const pv = anteilCent(g, PV_BASIS_SATZ_2026) * 2 - anteilCent(a, 2 * PV_BASIS_SATZ_2026 - pvAg);
    const rv = anteilCent(g, RV_SATZ_AN_2026) * 2 - anteilCent(a, RV_SATZ_AN_2026);
    const av = anteilCent(g, AV_SATZ_AN_2026) * 2 - anteilCent(a, AV_SATZ_AN_2026);
    return r(kv + pv + rv + av);
  }
  const kvBasis = Math.min(bruttoMonat, BBG_KV);
  const rvBasis = Math.min(bruttoMonat, BBG_RV);
  return r(
    anteilCent(kvBasis, KV_BASISSATZ_AN_2026) + anteilCent(kvBasis, kvZusatzbeitragProzent / 200) + anteilCent(kvBasis, pvAg)
    + anteilCent(rvBasis, RV_SATZ_AN_2026) + anteilCent(rvBasis, AV_SATZ_AN_2026),
  );
}

/**
 * Abzugsquote deutsch ausgeben. Der Wert kommt bereits auf eine Nachkommastelle
 * gerundet aus berechneBruttoNetto(); hier wird ausschliesslich das
 * Dezimaltrennzeichen gesetzt.
 *
 * Bewusst NICHT "fmtProzent" genannt: dieser Name existiert repo-weit siebenmal
 * als dateiprivate const, teils mit zwei Nachkommastellen. Ein exportierter
 * gleichnamiger Helfer wuerde beim Import still das dortige Verhalten aendern.
 *
 * NICHT fuer CSS-Angaben verwenden — dort wird die rohe Zahl mit Punkt gebraucht
 * (siehe BruttoNettoRechner.tsx:570).
 */
export function fmtAbzugsquote(v: number): string {
  return v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
