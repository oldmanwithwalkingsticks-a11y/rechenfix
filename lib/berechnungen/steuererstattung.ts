/**
 * Durchschnittliche Erstattung von Arbeitnehmern: Steuerpflichtige mit Einkünften nur aus nichtselbstständiger Arbeit und
 * eventuell Kapitalerträgen, die eine Erstattung bekamen (13,2 von 15,2 Mio. Veranlagten; 1,8 Mio. zahlten nach).
 * Stand: 10.06.2026. Quelle: https://www.destatis.de/DE/Themen/Staat/Steuern/Lohnsteuer-Einkommensteuer/im-fokus-steuererklaerung.html
 * Destatis veröffentlicht jedes Jahr im Juni ein neues Steuerjahr (Termin steuererstattung-durchschnitt).
 */
export const STEUERERSTATTUNG_DURCHSCHNITT = { erstattung: 1240, steuerjahr: 2022 } as const;

/**
 * Steuerermäßigung nach § 35a EStG: 20 % der Arbeitskosten, direkt von der Einkommensteuer. Jede Gruppe hat im Jahr ihren
 * eigenen Höchstbetrag: Minijob im Haushalt 510 € (Abs. 1), haushaltsnahe Dienstleistungen 4.000 € (Abs. 2),
 * Handwerkerleistungen 1.200 € (Abs. 3). Nur mit Rechnung und Zahlung auf das Konto (Abs. 5 Satz 3).
 * Stand: 25.12.2026. Quelle: https://www.gesetze-im-internet.de/estg/__35a.html
 * Laut Entwurf des Einkommensteuerreformgesetzes 2027 für Handwerker nur noch 15 %, höchstens 900 € (Termin handwerkerbonus-2027).
 */
export const STEUERERMAESSIGUNG_35A = {
  satz: 0.2,
  minijobMax: 510,
  dienstleistungMax: 4000,
  handwerkerMax: 1200,
} as const;

export interface SteuererstattungEingabe {
  jahresbrutto: number;
  steuerklasse: number;
  entfernungKm: number;
  arbeitstage: number;
  homeofficeTage: number;
  beruflicheAusgaben: number;
  /** Beiträge zu Gewerkschaften, zählen seit 2026 zusätzlich zum Pauschbetrag (§ 9a Satz 3 EStG). */
  gewerkschaftsbeitrag: number;
  kirchensteuer: boolean;
  /** Arbeitskosten für haushaltsnahe Dienstleistungen (§ 35a Abs. 2 EStG), ohne Handwerker. */
  haushaltsnaheDL: number;
  /** Arbeitskosten für Handwerkerleistungen (§ 35a Abs. 3 EStG). */
  handwerker: number;
  spenden: number;
}

export interface ErstattungsPosten {
  label: string;
  betrag: number;
  info?: string;
}

export interface SteuererstattungErgebnis {
  geschaetzteErstattung: number;
  werbungskostenGesamt: number;
  werbungskostenUeberPauschbetrag: number;
  pendlerpauschale: number;
  homeofficePauschale: number;
  /** W187: Tage mit Fahrt zur ersten Tätigkeitsstätte = Arbeitstage − Homeoffice-Tage (vorher alle Arbeitstage). */
  pendeltage: number;
  /** W187: geschätztes zu versteuerndes Einkommen vor den eingegebenen Posten (PAP 2026, Steuerklassen-Annahme). */
  zvEGeschaetzt: number;
  grenzsteuersatz: number;
  /** Geschätzte Einkommensteuer vor den eingetragenen Posten; mehr als sie kann nicht zurückkommen. */
  einkommensteuerVorher: number;
  steuerersparnisWerbungskosten: number;
  steuerersparnisGewerkschaft: number;
  steuerersparnisHaushaltsnaheDL: number;
  steuerersparnisHandwerker: number;
  steuerersparnisSonderausgaben: number;
  /** Höchstens abziehbare Spenden: 20 % des geschätzten Gesamtbetrags der Einkünfte. */
  spendenHoechstbetrag: number;
  posten: ErstattungsPosten[];
}

import { WK_PAUSCHALE_AN_2026, SA_PAUSCHALE_2026, GRUNDFREIBETRAG_2026, berechneEStMitSplitting } from './einkommensteuer';
import { PENDLERPAUSCHALE_SATZ_2026 } from './pendlerpauschale';
import { SPENDEN_HOECHSTSATZ } from './spenden';
import { berechneLohnsteuerMitZuschlaegenJahr, type Steuerklasse } from './lohnsteuer';
import { berechneGrenzsteuersatz as grenzsatzNachTarif } from './steuerprogression';
import { KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT } from './sv-parameter';

const PAUSCHBETRAG = WK_PAUSCHALE_AN_2026;
const HOMEOFFICE_MAX = 1260;
const HOMEOFFICE_PRO_TAG = 6;

/**
 * W187: Steuerklassen-Annahmen für die Veranlagung. Vorher wurde der Grenzsteuersatz direkt aus dem
 * Jahresbrutto bestimmt (40.000 € → 32 % statt ≈ 28,4 %), mit Faktoren 0,85 (III) / 1,12 (V) auf das Brutto.
 * Jetzt: zvE aus dem PAP 2026 (Arbeitnehmer-Pauschbetrag 1.230 €, Sonderausgaben-Pauschbetrag 36 €,
 * Vorsorgepauschale gesetzlich versichert mit Ø-Zusatzbeitrag; kinderlos, in Klasse II ein Kind und
 * Entlastungsbetrag 4.260 €), dann der Tarif nach § 32a EStG wie bei der Veranlagung:
 *  - I, II, IV: Grundtarif auf das eigene zvE.
 *  - III: Splittingtarif, Partner ohne eigenes Einkommen.
 *  - V: Splittingtarif, Partner (Klasse III) verdient 60 % des gemeinsamen Einkommens
 *       (gemeinsames zvE = eigenes zvE ÷ 0,4).
 *  - VI: Zweitjob; der Hauptjob schöpft gerade den Grundfreibetrag aus (zvE + 12.348 €).
 */
const ANTEIL_V_AM_PAAR = 0.4;

interface TarifAnnahme {
  /** Geschätztes eigenes zvE (PAP 2026). */
  zvEEigen: number;
  /** zvE, auf das der Tarif angewendet wird (bei III/V gemeinsames zvE des Paares, bei VI inkl. Hauptjob). */
  zvE: number;
  splitting: boolean;
}

function tarifAnnahme(brutto: number, steuerklasse: number): TarifAnnahme {
  const sk = (steuerklasse >= 1 && steuerklasse <= 6 ? steuerklasse : 1) as Steuerklasse;
  const kinder = sk === 2 ? 1 : 0;
  const zvE = Math.max(0, berechneLohnsteuerMitZuschlaegenJahr(brutto, sk, 0, 0, {
    kvArt: 'gesetzlich',
    kvZusatzbeitragProzent: KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT,
    kinderUnter25: kinder,
    pvKinderlosZuschlag: kinder === 0,
  }).zvE);
  switch (sk) {
    case 3: return { zvEEigen: zvE, zvE, splitting: true };
    case 5: return { zvEEigen: zvE, zvE: zvE / ANTEIL_V_AM_PAAR, splitting: true };
    case 6: return { zvEEigen: zvE, zvE: zvE + GRUNDFREIBETRAG_2026, splitting: false };
    default: return { zvEEigen: zvE, zvE, splitting: false };
  }
}

/**
 * Gesamtbetrag der Einkünfte für die Spendengrenze, mit denselben Annahmen wie tarifAnnahme: in Klasse V das gemeinsame
 * Einkommen des Paares, in Klasse VI mit dem Hauptjob.
 */
function gesamtbetragDerEinkuenfte(eigeneEinkuenfte: number, steuerklasse: number): number {
  if (steuerklasse === 5) return eigeneEinkuenfte / ANTEIL_V_AM_PAAR;
  if (steuerklasse === 6) return eigeneEinkuenfte + GRUNDFREIBETRAG_2026;
  return eigeneEinkuenfte;
}

const estNachTarif = (zvE: number, splitting: boolean) =>
  berechneEStMitSplitting(Math.max(0, zvE), splitting, 2026);

// Pendlerpauschale 2026: einheitlich 0,38 €/km ab dem ersten Kilometer
// (§ 9 Abs. 1 Nr. 4 EStG i.d.F. StÄndG 2025). Zentrale Konstante aus pendlerpauschale.ts.
function berechnePendlerpauschale(km: number, pendeltage: number): number {
  if (km <= 0 || pendeltage <= 0) return 0;
  // W187: vorher Math.round(km); § 9 Abs. 1 Satz 3 Nr. 4 Satz 2 EStG zählt nur volle Kilometer (wie pendlerpauschale.ts).
  return Math.floor(km) * PENDLERPAUSCHALE_SATZ_2026 * pendeltage;
}

export function berechneSteuererstattung(e: SteuererstattungEingabe): SteuererstattungErgebnis {
  // W187: vorher Entfernungspauschale für alle Arbeitstage plus Tagespauschale für die Homeoffice-Tage
  // (Homeoffice-Tage doppelt). Die Entfernungspauschale gibt es nur für Tage, an denen die erste
  // Tätigkeitsstätte aufgesucht wird (§ 9 Abs. 1 Satz 3 Nr. 4 Satz 2 EStG), die Tagespauschale für Tage
  // ohne Aufsuchen (§ 4 Abs. 5 Satz 1 Nr. 6c Satz 1 EStG). Sonderfall Satz 2 (dauerhaft kein anderer
  // Arbeitsplatz) bildet der Rechner nicht ab; die Komponente weist darauf hin.
  const pendeltage = Math.max(0, e.arbeitstage - Math.max(0, e.homeofficeTage));
  const pendlerpauschale = berechnePendlerpauschale(e.entfernungKm, pendeltage);
  const homeofficePauschale = Math.min(e.homeofficeTage * HOMEOFFICE_PRO_TAG, HOMEOFFICE_MAX);

  const werbungskostenGesamt = pendlerpauschale + homeofficePauschale + e.beruflicheAusgaben;
  const werbungskostenUeberPauschbetrag = Math.max(werbungskostenGesamt - PAUSCHBETRAG, 0);

  // W187: vorher Grenzsteuersatz × Betrag mit dem Brutto als zvE; jetzt ESt-Differenz mit/ohne die
  // Posten auf das geschätzte zvE (Tarif-Annahme je Steuerklasse, siehe tarifAnnahme).
  const tarif = tarifAnnahme(e.jahresbrutto, e.steuerklasse);
  const grenzsteuersatz = grenzsatzNachTarif(tarif.zvE, tarif.splitting) / 100;
  const estOhne = estNachTarif(tarif.zvE, tarif.splitting);
  const zvENachWK = tarif.zvE - werbungskostenUeberPauschbetrag;
  const estNachWK = estNachTarif(zvENachWK, tarif.splitting);

  // Steuerersparnis aus Werbungskosten über Pauschbetrag
  const steuerersparnisWerbungskosten = Math.max(0, estOhne - estNachWK);

  // Gewerkschaftsbeitrag: „neben den Pauschbeträgen“ (§ 9a Satz 3 EStG), also ab dem ersten Euro, auch wenn die übrigen
  // Werbungskosten unter 1.230 € bleiben. Vorher lief er über die berufsbedingten Ausgaben und ging im Pauschbetrag auf.
  const gewerkschaftsbeitrag = Math.max(0, e.gewerkschaftsbeitrag);
  const zvENachBeitrag = zvENachWK - gewerkschaftsbeitrag;
  const estNachBeitrag = estNachTarif(zvENachBeitrag, tarif.splitting);
  const steuerersparnisGewerkschaft = Math.max(0, estNachWK - estNachBeitrag);

  // Sonderausgaben (Spenden). W187: vorher Spenden × Grenzsatz; der Sonderausgaben-Pauschbetrag von 36 €
  // steckt aber schon im geschätzten zvE (§ 10c Satz 1 EStG: nur „wenn nicht höhere Aufwendungen"
  // nachgewiesen werden). Ohne Kirchensteuer wirkt deshalb nur der Teil über 36 €; wer Kirchensteuer
  // zahlt (§ 10 Abs. 1 Nr. 4 EStG), hat den Pauschbetrag in aller Regel schon damit überschritten.
  // Bei Zusammenveranlagung verdoppelt sich der Pauschbetrag (§ 10c Satz 2 EStG).
  const saPauschbetrag = SA_PAUSCHALE_2026 * (tarif.splitting ? 2 : 1);
  const spendenHoechstbetrag = SPENDEN_HOECHSTSATZ * gesamtbetragDerEinkuenfte(
    Math.max(0, e.jahresbrutto - Math.max(PAUSCHBETRAG, werbungskostenGesamt) - gewerkschaftsbeitrag),
    e.steuerklasse,
  );
  const spenden = Math.min(Math.max(0, e.spenden), spendenHoechstbetrag);
  const spendenAbzug = e.kirchensteuer ? spenden : Math.max(0, spenden - saPauschbetrag);
  const steuerersparnisSonderausgaben = Math.max(0, estNachBeitrag - estNachTarif(zvENachBeitrag - spendenAbzug, tarif.splitting));
  // W187: Die Steuerermäßigung nach § 35a EStG mindert die tarifliche Einkommensteuer und kann nicht höher sein als
  // diese (vorher ungedeckelt, z. B. bei kleinem Einkommen mehr „Erstattung“ als Steuer).
  // Dienstleistungen und Handwerker haben getrennte Höchstbeträge; vorher liefen beide bis 4.000 € zusammen.
  const estVor35a = Math.max(0, estNachBeitrag - steuerersparnisSonderausgaben);
  const ermaessigung = (kosten: number, max: number) => Math.min(Math.max(0, kosten) * STEUERERMAESSIGUNG_35A.satz, max);
  const steuerersparnisHaushaltsnaheDL = Math.min(ermaessigung(e.haushaltsnaheDL, STEUERERMAESSIGUNG_35A.dienstleistungMax), estVor35a);
  const steuerersparnisHandwerker = Math.min(
    ermaessigung(e.handwerker, STEUERERMAESSIGUNG_35A.handwerkerMax),
    estVor35a - steuerersparnisHaushaltsnaheDL,
  );

  // Kirchensteuer und Soli auf die Erstattung sind nicht eingerechnet (Bundesland bzw. Freigrenze offen).

  const geschaetzteErstattung = steuerersparnisWerbungskosten + steuerersparnisGewerkschaft
    + steuerersparnisHaushaltsnaheDL + steuerersparnisHandwerker + steuerersparnisSonderausgaben;

  // Posten-Aufschlüsselung
  const posten: ErstattungsPosten[] = [];

  if (pendlerpauschale > 0) {
    posten.push({
      label: 'Pendlerpauschale',
      // W187: vorher Pendlerpauschale × Grenzsatz × Anteil (lineare Näherung); jetzt wie die übrigen
      // Werbungskosten-Posten anteilig an der ESt-Differenz, damit die Posten die Summe ergeben.
      betrag: (pendlerpauschale / Math.max(werbungskostenGesamt, 1)) * steuerersparnisWerbungskosten,
      // W184: km vorher roh („12.5 km“), jetzt de-DE
      // W187: vorher × Arbeitstage, jetzt × Pendeltage (Arbeitstage − Homeoffice-Tage)
      info: `${Math.floor(e.entfernungKm).toLocaleString('de-DE')} volle km × ${pendeltage.toLocaleString('de-DE')} Pendeltage`,
    });
  }

  if (homeofficePauschale > 0) {
    posten.push({
      label: 'Homeoffice-Pauschale',
      betrag: (homeofficePauschale / Math.max(werbungskostenGesamt, 1)) * steuerersparnisWerbungskosten,
      info: `${e.homeofficeTage} Tage × ${HOMEOFFICE_PRO_TAG} €`,
    });
  }

  if (e.beruflicheAusgaben > 0) {
    posten.push({
      label: 'Berufsbedingte Ausgaben',
      betrag: (e.beruflicheAusgaben / Math.max(werbungskostenGesamt, 1)) * steuerersparnisWerbungskosten,
      info: `Fachliteratur, Fortbildung etc.`,
    });
  }

  if (steuerersparnisGewerkschaft > 0) {
    posten.push({
      label: 'Gewerkschaftsbeitrag',
      betrag: steuerersparnisGewerkschaft,
      info: 'zählt zusätzlich zum Pauschbetrag',
    });
  }

  const info35a = (max: number) => `20 % der Arbeitskosten, höchstens ${max.toLocaleString('de-DE')} € im Jahr`;
  if (steuerersparnisHaushaltsnaheDL > 0) {
    posten.push({
      label: 'Haushaltsnahe Dienstleistungen',
      betrag: steuerersparnisHaushaltsnaheDL,
      info: info35a(STEUERERMAESSIGUNG_35A.dienstleistungMax),
    });
  }

  if (steuerersparnisHandwerker > 0) {
    posten.push({
      label: 'Handwerkerleistungen',
      betrag: steuerersparnisHandwerker,
      info: info35a(STEUERERMAESSIGUNG_35A.handwerkerMax),
    });
  }

  if (steuerersparnisSonderausgaben > 0) {
    posten.push({
      label: 'Spenden',
      betrag: steuerersparnisSonderausgaben,
      // W187: vorher „x% Grenzsteuersatz“ (Spenden × Satz)
      info: e.kirchensteuer ? 'Sonderausgaben, mit dem persönlichen Steuersatz' : `Teil über dem Sonderausgaben-Pauschbetrag (${saPauschbetrag} €)`,
    });
  }

  return {
    geschaetzteErstattung,
    werbungskostenGesamt,
    werbungskostenUeberPauschbetrag,
    pendlerpauschale,
    homeofficePauschale,
    pendeltage,
    zvEGeschaetzt: tarif.zvEEigen,
    grenzsteuersatz,
    einkommensteuerVorher: estOhne,
    steuerersparnisWerbungskosten,
    steuerersparnisGewerkschaft,
    steuerersparnisHaushaltsnaheDL,
    steuerersparnisHandwerker,
    steuerersparnisSonderausgaben,
    spendenHoechstbetrag,
    posten,
  };
}
