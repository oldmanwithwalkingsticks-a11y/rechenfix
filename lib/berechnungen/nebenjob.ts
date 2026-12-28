import {
  berechneEStGrund,
  berechneSoli,
  berechneKirchensteuerByBundesland,
  kirchensteuersatzFuer,
  WK_PAUSCHALE_AN_2026,
  type Bundesland,
} from './einkommensteuer';
import { BBG_KV_MONAT, BBG_RV_MONAT, berechneBruttoNetto, SV_RECHENSTAND } from './brutto-netto';
import { berechneMinijob } from './minijob';
import { MIDIJOB_OBERGRENZE_MONAT } from './midijob-uebergang';
import { getMinijobGrenzeMonat } from './mindestlohn';
import { KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT } from './sv-parameter';

export type NebenjobArt = 'minijob' | 'steuerkarte' | 'selbststaendig';

export interface NebenjobErgebnis {
  art: NebenjobArt;
  artLabel: string;
  hauptjobBrutto: number;
  nebenjobBrutto: number;

  // Hauptjob (unchanged)
  hauptjobNettoMonat: number;

  // Nebenjob details
  nebenjobLohnsteuer: number;
  nebenjobSoli: number;
  nebenjobKirchensteuer: number;
  nebenjobSozialversicherung: number;
  nebenjobNettoMonat: number;

  // Totals
  gesamtBruttoMonat: number;
  gesamtNettoMonat: number;
  nettoZuwachsMonat: number; // how much more per month vs no side job
  nettoZuwachsJahr: number;

  // Alles, was vom Nebenjob abgeht (Steuern und Sozialabgaben), in Prozent des Nebenjob-Bruttos. Hieß bis
  // 28.12.2026 `steuerbelastungNebenjob` und stand als „Steuerbelastung“ auf der Seite: beim Minijob 3,6 %, obwohl
  // gar keine Steuer anfällt.
  abzuegeNebenjobProzent: number;

  // W171: Steuerkarte — geschätztes Ergebnis der Pflicht-Steuererklärung für den Nebenjob im Jahr:
  // Mehr-Einkommensteuer (mit Soli und Kirchensteuer) durch den zweiten Lohn minus die in Klasse VI
  // einbehaltenen Abzüge. Positiv = Nachzahlung, negativ = Erstattung. Sonst 0.
  steuerNachErklaerungJahr: number;
  nettoZuwachsNachErklaerungJahr: number;
  /** Abzüge in Prozent mit der geschätzten Nachzahlung oder Erstattung; ohne Steuererklärung gleich `abzuegeNebenjobProzent`. */
  abzuegeNachErklaerungProzent: number;

  hinweis: string;
  /** Erklärung, wenn die Sozialabgaben beider Jobs zusammengerechnet sind; sonst leer. */
  zusammenrechnung: string;
}

// W171: Neu aufgebaut auf den zentralen Libs, Stand 2026, Hauptjob Steuerklasse I, kinderlos, gesetzlich
// versichert mit Ø-Zusatzbeitrag.
//  - Hauptjob: Netto aus berechneBruttoNetto (Lohnsteuer nach PAP 2026). Vorher eigene Schätzung ohne
//    Vorsorgepauschale (3.500 € → 2.118,58 € statt 2.333,25 €).
//  - Minijob neben dem Hauptjob: Der erste Minijob wird nicht mit dem Hauptjob zusammengerechnet
//    (§ 8 Abs. 2 Satz 1 SGB IV). Lohnsteuer pauschal 2 % beim Arbeitgeber; der Minijobber zahlt den
//    RV-Eigenanteil (3,6 %; Befreiung auf Antrag, § 6 Abs. 1b SGB VI) aus minijob.ts. Der Mindestbeitrag aus
//    175 € gilt neben einem rentenversicherungspflichtigen Hauptjob nicht (Minijob-Zentrale; bis 28.12.2026 zog der
//    Rechner ihn ab: 17,55 € statt 3,60 € bei 100 €). Über der Minijob-Grenze wird wie ein Job auf Steuerkarte gerechnet.
//  - Steuerkarte (Steuerklasse VI): Lohnsteuer, Soli und Kirchensteuer nach PAP 2026, Sozialabgaben aus
//    berechneBruttoNetto: bis zur Minijob-Grenze nur RV-Eigenanteil, darüber volle Sätze. Dazu die
//    geschätzte Nachzahlung oder Erstattung aus der Pflichtveranlagung.
//  - Zusammenrechnung über der Minijob-Grenze (seit 28.12.2026, vorher jeder Job für sich): Für den Übergangsbereich
//    bis 2.000 € zählt das gesamte Arbeitsentgelt (§ 20 Abs. 2 SGB IV), und über der Beitragsbemessungsgrenze sinken die
//    beitragspflichtigen Einnahmen beider Jobs im Verhältnis (§ 22 Abs. 2 SGB IV). Als Abzug des Nebenjobs gilt dann
//    der Unterschied: Sozialabgaben auf beide Jobs zusammen minus Sozialabgaben auf den Hauptjob allein.
//  - Ein „Hauptjob“ bis zur Minijob-Grenze ist selbst ein Minijob, die Zusammenrechnung läuft dann anders (§ 8 Abs. 2
//    SGB IV). Der Rechner zeigt kein Ergebnis, sondern erklärt das (istHauptjobMinijob).
//  - Selbstständig: Mehr-Einkommensteuer im Jahr. zvE = Arbeitslohn − Arbeitnehmer-Pauschbetrag −
//    Vorsorgeaufwendungen (RV-, KV- und PV-Anteil des Arbeitnehmers; KV ohne Krankengeldanteil von 4 %,
//    § 10 Abs. 1 Nr. 2 und 3 EStG) − Sonderausgaben-Pauschbetrag + Gewinn. Härteausgleich nach § 46
//    Abs. 3 und 5 EStG i. V. m. § 70 EStDV: Gewinn bis 410 € im Jahr steuerfrei, bis 820 € gemildert.
//    Keine zusätzliche Sozialversicherung (Ausnahmen wie selbstständige Lehrkräfte, § 2 SGB VI, nicht
//    abgebildet).

const r2 = (x: number) => Math.round(x * 100) / 100;

function bruttoNetto(brutto: number, steuerklasse: 1 | 6, kirchensteuer: boolean, bundesland: Bundesland) {
  return berechneBruttoNetto({
    bruttoMonat: brutto,
    steuerklasse,
    kirchensteuer,
    kirchensteuersatz: kirchensteuersatzFuer(bundesland),
    kinderfreibetraege: 0,
    kinderUnter25: 0,
    bundesland,
    kvArt: 'gesetzlich',
    kvZusatzbeitrag: KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT,
    kvPrivatBeitrag: 0,
    rvBefreit: false,
    abrechnungszeitraum: 'monat',
  });
}

/** § 46 Abs. 3 und 5 EStG, § 70 EStDV: Abzugsbetrag für Nebeneinkünfte ohne Lohnsteuerabzug. */
export function haerteausgleich(nebeneinkuenfteJahr: number): number {
  if (nebeneinkuenfteJahr <= 0) return 0;
  if (nebeneinkuenfteJahr <= 410) return nebeneinkuenfteJahr;
  if (nebeneinkuenfteJahr < 820) return 820 - nebeneinkuenfteJahr;
  return 0;
}

/** Einkommensteuer mit Soli und Kirchensteuer für ein zvE (Grundtarif, Jahr 2026). */
function steuerJahr(zvE: number, kirchensteuer: boolean, bundesland: Bundesland): number {
  const est = berechneEStGrund(Math.max(0, Math.floor(zvE)), 2026);
  return est + berechneSoli(est, false, 2026) + (kirchensteuer ? berechneKirchensteuerByBundesland(est, bundesland) : 0);
}

/** Abziehbare Vorsorgeaufwendungen im Jahr aus den Monatsbeiträgen (KV ohne Krankengeldanteil 4 %). */
function vorsorgeJahr(bn: { rentenversicherung: number; krankenversicherung: number; pflegeversicherung: number }): number {
  return 12 * (bn.rentenversicherung + bn.krankenversicherung * 0.96 + bn.pflegeversicherung);
}

/** Bis zur Minijob-Grenze ist auch der Hauptjob ein Minijob; dafür gibt es hier kein Ergebnis. */
export function istHauptjobMinijob(hauptjobBrutto: number): boolean {
  return hauptjobBrutto > 0 && hauptjobBrutto <= getMinijobGrenzeMonat(SV_RECHENSTAND);
}

type BruttoNetto = ReturnType<typeof berechneBruttoNetto>;
type Sozialabgaben = Pick<BruttoNetto, 'krankenversicherung' | 'rentenversicherung' | 'arbeitslosenversicherung' | 'pflegeversicherung' | 'sozialabgabenGesamt'>;

const euro = (n: number, stellen = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
const euroKurz = (n: number) => euro(n, Number.isInteger(n) ? 0 : 2);

/**
 * Sozialabgaben, die ein Nebenjob über der Minijob-Grenze auslöst, mit der Erklärung dazu. Zusammengerechnet wird nur dort,
 * wo es etwas ändert: Hauptjob im Übergangsbereich oder beide Jobs zusammen über der Beitragsbemessungsgrenze.
 */
function sozialabgabenZweitjob(haupt: BruttoNetto, neben: BruttoNetto, bundesland: Bundesland): { sv: Sozialabgaben; text: string } {
  const summe = r2(haupt.bruttoMonat + neben.bruttoMonat);
  const imUebergang = haupt.bruttoMonat <= MIDIJOB_OBERGRENZE_MONAT;
  if (!imUebergang && summe <= BBG_KV_MONAT) return { sv: neben, text: '' };

  const beide = bruttoNetto(summe, 1, false, bundesland);
  const mehr = (zweig: keyof Sozialabgaben) => r2(beide[zweig] - haupt[zweig]);
  const sv: Sozialabgaben = {
    krankenversicherung: mehr('krankenversicherung'),
    rentenversicherung: mehr('rentenversicherung'),
    arbeitslosenversicherung: mehr('arbeitslosenversicherung'),
    pflegeversicherung: mehr('pflegeversicherung'),
    sozialabgabenGesamt: mehr('sozialabgabenGesamt'),
  };

  const texte: string[] = [];
  if (imUebergang) {
    // Anteil des Hauptjobs am gemeinsamen Beitrag: im Verhältnis der Entgelte, im Übergangsbereich wie über der Grenze
    const zusatz = Math.round(beide.sozialabgabenGesamt * haupt.bruttoMonat / summe - haupt.sozialabgabenGesamt);
    texte.push(
      `Ihr Hauptjob liegt im Übergangsbereich bis ${euro(MIDIJOB_OBERGRENZE_MONAT)} € (Midijob), dort sind die Sozialabgaben ermäßigt. ` +
      `Dafür zählen beide Jobs zusammen (§ 20 Abs. 2 SGB IV), hier ${euroKurz(summe)} €. ` +
      (summe <= MIDIJOB_OBERGRENZE_MONAT ? 'Die Ermäßigung wird kleiner' : 'Die Ermäßigung entfällt') +
      (zusatz > 0
        ? `, und auch vom Hauptjob gehen im Monat rund ${euro(zusatz)} € mehr ab. Der Rechner zählt das zu den Abzügen vom Nebenjob, damit der Netto-Zuwachs stimmt.`
        : '.'),
    );
  }
  if (summe > BBG_KV_MONAT) {
    texte.push(
      `Beide Jobs zusammen liegen über der Beitragsbemessungsgrenze der Kranken- und Pflegeversicherung (${euroKurz(BBG_KV_MONAT)} € im Monat)` +
      (summe > BBG_RV_MONAT ? ` und der Renten- und Arbeitslosenversicherung (${euroKurz(BBG_RV_MONAT)} €)` : '') +
      '. Beiträge zahlen Sie nur bis zur Grenze, auf beide Jobs verteilt (§ 22 Abs. 2 SGB IV). Auf der Lohnabrechnung kann ' +
      'zuerst mehr abgehen, weil jeder Arbeitgeber nur den eigenen Lohn kennt. Das prüft die Krankenkasse von sich aus ' +
      '(§ 26 Abs. 4 SGB IV); zu viel gezahlte Beiträge werden erstattet.',
    );
  }
  return { sv, text: texte.join(' ') };
}

export function berechneNebenjob(
  hauptjobBrutto: number,
  art: NebenjobArt,
  nebenjobBrutto: number,
  kirchensteuer: boolean,
  bundesland: Bundesland = 'Nordrhein-Westfalen',
): NebenjobErgebnis | null {
  if (!(hauptjobBrutto > 0) || !(nebenjobBrutto > 0) || istHauptjobMinijob(hauptjobBrutto)) return null;

  const haupt = bruttoNetto(hauptjobBrutto, 1, kirchensteuer, bundesland);
  const hauptjobNettoMonat = haupt.nettoMonat;
  const minijobGrenze = getMinijobGrenzeMonat(SV_RECHENSTAND);

  let artLabel: string;
  let nebenjobLohnsteuer: number;
  let nebenjobSoli: number;
  let nebenjobKirchensteuer: number;
  let nebenjobSozialversicherung: number;
  let hinweis: string;
  let zusammenrechnung = '';
  let steuerNachErklaerungJahr = 0;

  if (art === 'minijob' && nebenjobBrutto <= minijobGrenze) {
    artLabel = `Minijob (bis ${minijobGrenze} €)`;
    nebenjobLohnsteuer = 0;
    nebenjobSoli = 0;
    nebenjobKirchensteuer = 0;
    nebenjobSozialversicherung = berechneMinijob({
      verdienst: nebenjobBrutto,
      art: 'gewerblich',
      rentenversicherungspflicht: true,
      schonRvPflichtig: true,
    }, SV_RECHENSTAND).rvEigenanteil; // W206: zum Rechenstand, wie die Grenze oben
    hinweis = 'Minijob: keine Lohnsteuer für Sie, wenn der Arbeitgeber die 2 % Pauschsteuer zahlt. Vom Lohn gehen nur 3,6 % zur Rentenversicherung ab; davon können Sie sich auf Antrag befreien lassen. Das gilt für den ersten Minijob neben dem Hauptjob.';
  } else if (art === 'steuerkarte' || art === 'minijob') {
    const neben = bruttoNetto(nebenjobBrutto, 6, kirchensteuer, bundesland);
    artLabel = 'Steuerkarte (Steuerklasse VI)';
    nebenjobLohnsteuer = neben.lohnsteuer;
    nebenjobSoli = neben.solidaritaet;
    nebenjobKirchensteuer = neben.kirchensteuer;
    const { sv, text } = nebenjobBrutto > minijobGrenze ? sozialabgabenZweitjob(haupt, neben, bundesland) : { sv: neben, text: '' };
    nebenjobSozialversicherung = sv.sozialabgabenGesamt;
    zusammenrechnung = text;
    const basisZvE = hauptjobBrutto * 12 - WK_PAUSCHALE_AN_2026 - vorsorgeJahr(haupt) - 36;
    const mehrsteuer = steuerJahr(basisZvE + nebenjobBrutto * 12 - vorsorgeJahr(sv), kirchensteuer, bundesland)
      - steuerJahr(basisZvE, kirchensteuer, bundesland);
    steuerNachErklaerungJahr = r2(mehrsteuer - 12 * (neben.lohnsteuer + neben.solidaritaet + neben.kirchensteuer));
    hinweis = art === 'minijob'
      ? `Über ${minijobGrenze} € ist es kein Minijob mehr. Gerechnet wie ein zweiter Job in Steuerklasse VI mit vollen Sozialabgaben. Die Steuererklärung ist dann Pflicht (§ 46 Abs. 2 Nr. 2 EStG).`
      : 'Steuerklasse VI: kein Grundfreibetrag, Lohnsteuer ab dem ersten Euro. Die Steuererklärung ist Pflicht (§ 46 Abs. 2 Nr. 2 EStG). Ob es dann eine Nachzahlung oder eine Erstattung gibt, hängt vom Gesamteinkommen ab; die Schätzung steht in der Aufschlüsselung.' +
        (nebenjobBrutto <= minijobGrenze
          ? ' Gerechnet ist Ihr erster Minijob neben dem Hauptjob, den der Arbeitgeber nach Steuerklasse VI statt pauschal versteuert. Ein zweiter Minijob zählt mit dem Hauptjob zusammen: Dann gehen Beiträge zur Kranken-, Pflege- und Rentenversicherung ab, zusammen gut 20 %.'
          : '');
  } else {
    artLabel = 'Selbstständig (Freelance)';
    nebenjobSozialversicherung = 0;

    const hauptjobJahr = hauptjobBrutto * 12;
    const gewinnJahr = nebenjobBrutto * 12;
    const vorsorge = 12 * (haupt.rentenversicherung + haupt.krankenversicherung * 0.96 + haupt.pflegeversicherung);
    const zvEOhne = Math.max(0, Math.floor(hauptjobJahr - WK_PAUSCHALE_AN_2026 - vorsorge - 36));
    const zvEMit = Math.max(0, Math.floor(hauptjobJahr - WK_PAUSCHALE_AN_2026 - vorsorge - 36 + gewinnJahr - haerteausgleich(gewinnJahr)));
    const estOhne = berechneEStGrund(zvEOhne, 2026);
    const estMit = berechneEStGrund(zvEMit, 2026);
    const zusatzsteuerJahr = Math.max(0, estMit - estOhne);
    const zusatzSoliJahr = Math.max(0, berechneSoli(estMit, false, 2026) - berechneSoli(estOhne, false, 2026));
    const zusatzKiStJahr = kirchensteuer
      ? Math.max(0, berechneKirchensteuerByBundesland(estMit, bundesland) - berechneKirchensteuerByBundesland(estOhne, bundesland))
      : 0;

    nebenjobLohnsteuer = r2(zusatzsteuerJahr / 12);
    nebenjobSoli = r2(zusatzSoliJahr / 12);
    nebenjobKirchensteuer = r2(zusatzKiStJahr / 12);
    hinweis =
      'Selbstständiger Nebenjob: Der Gewinn kommt zum Arbeitslohn dazu und wird mit Ihrem persönlichen Steuersatz besteuert. Bei mehr als 410 € Gewinn im Jahr ist die Steuererklärung Pflicht (§ 46 Abs. 2 Nr. 1 EStG).';
  }

  const nebenjobNettoMonat = r2(
    nebenjobBrutto - nebenjobLohnsteuer - nebenjobSoli - nebenjobKirchensteuer - nebenjobSozialversicherung,
  );

  const gesamtBruttoMonat = r2(hauptjobBrutto + nebenjobBrutto);
  const gesamtNettoMonat = r2(hauptjobNettoMonat + nebenjobNettoMonat);
  const nettoZuwachsMonat = r2(gesamtNettoMonat - hauptjobNettoMonat);
  const nettoZuwachsJahr = r2(nettoZuwachsMonat * 12);
  const nettoZuwachsNachErklaerungJahr = r2(nettoZuwachsJahr - steuerNachErklaerungJahr);

  const prozent = (abzuege: number, brutto: number) => Math.round((abzuege / brutto) * 1000) / 10;
  const abzuegeNebenjobProzent = prozent(nebenjobBrutto - nebenjobNettoMonat, nebenjobBrutto);
  const abzuegeNachErklaerungProzent = prozent(12 * nebenjobBrutto - nettoZuwachsNachErklaerungJahr, 12 * nebenjobBrutto);

  return {
    art,
    artLabel,
    hauptjobBrutto,
    nebenjobBrutto,
    hauptjobNettoMonat,
    nebenjobLohnsteuer,
    nebenjobSoli,
    nebenjobKirchensteuer,
    nebenjobSozialversicherung,
    nebenjobNettoMonat,
    gesamtBruttoMonat,
    gesamtNettoMonat,
    nettoZuwachsMonat,
    nettoZuwachsJahr,
    abzuegeNebenjobProzent,
    steuerNachErklaerungJahr,
    nettoZuwachsNachErklaerungJahr,
    abzuegeNachErklaerungProzent,
    hinweis,
    zusammenrechnung,
  };
}
