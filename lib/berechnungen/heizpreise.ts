/**
 * Heizen: Preise, Nutzungsgrade, Jahresarbeitszahlen, Wartung, CO₂ und Verbrauch, zentrale SSOT für den Heizkosten- und den
 * Wärmepumpen-Rechner, ihre Texte in lib/rechner-config/wohnen.ts, die KI-Anweisungen und den KI-Rechner.
 *
 * Preise sind Durchschnitte für 2026 mit Steuern und Grundpreis: Gas, Fernwärme und Strom zum Stichtag 1. April 2026, Heizöl
 * und Pellets im Mittel des Jahres. Keine Preise in Komponenten oder Configs tippen. scripts/verify-heizpreise.ts prüft das,
 * die Pflege steht in lib/termine.ts (heizpreise-monitoringbericht, heizpreise-oel-pellets, heizdaten-kww).
 *
 * Nicht übernehmen: Tabellen des Heizspiegels. co2online verlangt für die gewerbliche Nutzung eine Genehmigung.
 */

import { BRUTTO_FAKTOR_REGULAER } from './mwst';
import { getStrompreis, STROMMIX_CO2, STROMSTEUER } from './strompreis';

export type Heizart = 'gas' | 'oel' | 'fernwaerme' | 'waermepumpe' | 'pellets' | 'elektro';

const rund1 = (n: number) => Math.round(n * 10) / 10;
const rund5 = (n: number) => Math.round(n / 5) * 5;
const rund10 = (n: number) => Math.round(n / 10) * 10;
const mittel = (w: readonly number[]) => w.reduce((a, b) => a + b, 0) / w.length;

// ── Preise ──────────────────────────────────────────────────────────────────────────────────────

/**
 * Durchschnittspreise der Haushalte am 1. April 2026 in ct/kWh, mit Grundpreis und Mehrwertsteuer. Stand: 25.12.2026.
 * Quelle: Monitoringbericht Energie 2026 von Bundesnetzagentur und Bundeskartellamt, S. 190 (Tabelle 45, Heizstrom bei
 * 7.500 kWh) und S. 272 (Tabelle 67, Gas).
 */
export const PREISE_BNETZA = {
  stichtag: '1. April 2026',
  gas: 12.16,
  /** Wärmepumpenstrom mit eigenem Zähler; der Rechenwert steht gerundet in STROMPREIS_2026.waermepumpen_tarif. */
  waermepumpeEigenerZaehler: 25.99,
  /** Wärmepumpenstrom über den Haushaltszähler. */
  waermepumpeGemeinsam: 31.16,
  nachtspeicher: 27.58,
  heizstromVerbrauch: 7500,
} as const;

/** Neue Gasverträge im Einfamilienhaus, 20.000 kWh, ct/kWh. Quelle: BDEW-Gaspreisanalyse Oktober 2026, S. 7. Stand: 25.12.2026. */
export const GAS_NEUVERTRAG = { preis: 13.83, stichtag: '1. Oktober 2026', januar: 11.11, verbrauch: 20000 } as const;

/**
 * Heizöl in € je 100 l mit Steuern, Deutschland. Quelle: Weekly Oil Bulletin der EU-Kommission, Wochen vom 05.01. bis
 * 21.12.2026. Ein Liter Heizöl hat rund 10 kWh (BAFA, Infoblatt CO₂-Faktoren). Stand: 25.12.2026.
 */
export const HEIZOEL_2026 = {
  jahresmittel: 133.41, januar: 92.4, oktober: 170.4, zuletzt: 158.04, zuletztAm: '21. Dezember 2026', kwhJeLiter: 10,
} as const;

/**
 * Holzpellets in € je Tonne bei 6 t. Quelle: Deutsches Pelletinstitut (DEPI), Mittel der zwölf Monatswerte 2026. Ein Kilogramm
 * Pellets hat rund 5 kWh. Stand: 25.12.2026.
 */
export const PELLETS_2026 = { jahresmittel: 423, zuletzt: 463, zuletztMonat: 'Dezember 2026', kwhJeKg: 5 } as const;

/** Fernwärme am 1. April 2026, Mehrfamilienhaus, ct/kWh mit Mehrwertsteuer. Quelle: AGFW, 22.07.2026. Stand: 25.12.2026. */
export const FERNWAERME_AGFW = { preis: 15.6, von: 12.5, bis: 17.5, stichtag: '1. April 2026' } as const;

/** Rechenwerte in ct/kWh, eine Nachkommastelle; Wärmepumpenstrom auf ganze Cent aus strompreis.ts. */
export const HEIZPREIS: Record<Heizart, number> = {
  gas: rund1(PREISE_BNETZA.gas),
  oel: rund1(HEIZOEL_2026.jahresmittel / HEIZOEL_2026.kwhJeLiter),
  fernwaerme: FERNWAERME_AGFW.preis,
  waermepumpe: getStrompreis('waermepumpen_tarif'),
  pellets: rund1(PELLETS_2026.jahresmittel / 10 / PELLETS_2026.kwhJeKg),
  elektro: rund1(PREISE_BNETZA.nachtspeicher),
};

/** Letzter Preis 2026 in ct/kWh, wo er deutlich vom Durchschnitt abweicht. */
export const HEIZPREIS_ZULETZT = {
  gas: rund1(GAS_NEUVERTRAG.preis),
  oel: rund1(HEIZOEL_2026.zuletzt / HEIZOEL_2026.kwhJeLiter),
  pellets: rund1(PELLETS_2026.zuletzt / 10 / PELLETS_2026.kwhJeKg),
} as const;

const z = (n: number, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Hinweis unter dem Preisfeld: woher die Vorgabe kommt und was zuletzt galt. */
export function preisHinweis(h: Heizart): string {
  switch (h) {
    case 'gas':
      return `Durchschnitt aller Verträge am ${PREISE_BNETZA.stichtag}. Neue Verträge kosteten am ${GAS_NEUVERTRAG.stichtag} im Schnitt ${z(HEIZPREIS_ZULETZT.gas, 1)} ct.`;
    case 'oel':
      return `Durchschnitt 2026: ${z(HEIZOEL_2026.jahresmittel)} € je 100 Liter, ein Liter hat rund ${HEIZOEL_2026.kwhJeLiter} kWh. Am ${HEIZOEL_2026.zuletztAm} waren es ${z(HEIZOEL_2026.zuletzt)} €, also ${z(HEIZPREIS_ZULETZT.oel, 1)} ct.`;
    case 'fernwaerme':
      return `Durchschnitt am ${FERNWAERME_AGFW.stichtag}. Je nach Netz sind es meist ${z(FERNWAERME_AGFW.von, 1)} bis ${z(FERNWAERME_AGFW.bis, 1)} ct.`;
    case 'pellets':
      return `Durchschnitt 2026: ${z(PELLETS_2026.jahresmittel)} € je Tonne, ein Kilogramm hat rund ${PELLETS_2026.kwhJeKg} kWh. Im ${PELLETS_2026.zuletztMonat} waren es ${z(PELLETS_2026.zuletzt)} €, also ${z(HEIZPREIS_ZULETZT.pellets, 1)} ct.`;
    case 'elektro':
      return `Durchschnitt für Nachtspeicherstrom am ${PREISE_BNETZA.stichtag}. Heizen Sie mit Haushaltsstrom, tragen Sie Ihren Tarif ein.`;
    case 'waermepumpe':
      return `Durchschnitt für Wärmepumpenstrom mit eigenem Zähler am ${PREISE_BNETZA.stichtag}, über den Haushaltszähler waren es ${z(PREISE_BNETZA.waermepumpeGemeinsam, 1)} ct. Für 2027 ist die Stromsteuer gesenkt, das sind rund ${z(STROMSTEUER.entlastung2027Brutto, 1)} ct weniger, wenn der Anbieter sie weitergibt.`;
  }
}

// ── Nutzungsgrad und Jahresarbeitszahl ──────────────────────────────────────────────────────────

/**
 * Heizwert je Brennwert bei Erdgas (Anlage 2 Teil 4 EBeV 2030). Gas wird nach Brennwert abgerechnet, der Nutzungsgrad im
 * Technikkatalog bezieht sich auf den Heizwert.
 */
export const GAS_HEIZWERT_JE_BRENNWERT = 0.903;

/**
 * Jahresarbeitszahlen 2024, gemessen in bewohnten Ein- und Zweifamilienhäusern im Bestand. Quelle: Fraunhofer ISE, Projekt
 * WP-QS im Bestand (Ende 2025). Ein Zusammenhang mit dem Baujahr zeigte sich nicht, entscheidend ist die Temperatur des
 * Heizwassers. Stand: 25.12.2026.
 */
export const JAZ_GEMESSEN = {
  jahr: 2024,
  luft: { anlagen: 49, mittel: 3.4, von: 2.6, bis: 4.9 },
  erdreich: { anlagen: 13, mittel: 4.3, von: 3.6, bis: 5.4 },
} as const;

/**
 * Planungswerte der Jahresarbeitszahl nach Vor- und Rücklauftemperatur am kältesten Tag. Quelle: KWW-Technikkatalog
 * Wärmeplanung, Version 1.1 (August 2026), Tabellen 10 und 12. Stand: 25.12.2026.
 */
export const JAZ_PLANUNG = [
  { vorlauf: 35, haus: 'Neubau oder kernsaniert, Fußbodenheizung', luft: 3.75, erdreich: 4.6 },
  { vorlauf: 55, haus: 'Altbau, saniert', luft: 3.0, erdreich: 3.6 },
  { vorlauf: 70, haus: 'Altbau, unsaniert', luft: 2.6, erdreich: 3.15 },
] as const;

/**
 * Wärme je eingekaufter Kilowattstunde. Quelle: KWW-Technikkatalog Wärmeplanung, Version 1.1 (August 2026), Tabellen 2, 4, 5, 9
 * und 40: Gas-Brennwert 99 % vom Heizwert, Öl 93 %, Pellets 95 %, Hausstation der Fernwärme 95 %, Strom direkt 100 %. Gas auf
 * ganze Prozent der abgerechneten Kilowattstunden gerundet. Alte Kessel liegen darunter. Stand: 25.12.2026.
 */
export const NUTZUNGSGRAD: Record<Heizart, number> = {
  gas: Math.round(99 * GAS_HEIZWERT_JE_BRENNWERT) / 100,
  oel: 0.93,
  fernwaerme: 0.95,
  waermepumpe: JAZ_GEMESSEN.luft.mittel,
  pellets: 0.95,
  elektro: 1,
};

/** Verbrauch in kWh, der mit einer anderen Heizung dieselbe Wärme liefert, auf eine Nachkommastelle. */
export function gleicheWaerme(verbrauch: number, von: Heizart, nach: Heizart): number {
  return von === nach ? verbrauch : rund1((verbrauch * NUTZUNGSGRAD[von]) / NUTZUNGSGRAD[nach]);
}

// ── Wartung und Reparaturen ─────────────────────────────────────────────────────────────────────

/**
 * Wartung, Inspektion und Reparaturen je Jahr, ohne Mehrwertsteuer. Quelle: KWW-Technikkatalog Wärmeplanung, Version 1.1
 * (August 2026): Kessel mit 20 kW, Luft-Wasser-Wärmepumpe mit 10 kW, Hausstation der Fernwärme mit 30 kW, fünf elektrische
 * Heizgeräte zu je 20 €. Stand: 25.12.2026.
 */
export const WARTUNG_NETTO: Record<Heizart, number> = { gas: 300, oel: 400, fernwaerme: 150, waermepumpe: 400, pellets: 1600, elektro: 100 };

/** Wartung und Reparaturen je Jahr mit Mehrwertsteuer, auf 10 € gerundet. */
export const wartungJahr = (h: Heizart): number => rund10(WARTUNG_NETTO[h] * BRUTTO_FAKTOR_REGULAER);

// ── CO₂ ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * CO₂ in kg je eingekaufter Kilowattstunde, ohne Vorketten. Erdgas 0,0558 t/GJ × 3,2508 GJ/MWh und Heizöl 0,074 t/GJ ×
 * 3,6 GJ/MWh nach Anlage 2 Teil 4 EBeV 2030; Fernwärme und Pellets nach dem BAFA-Infoblatt CO₂-Faktoren 2025, Strom nach dem
 * Umweltbundesamt. Der Wert der Fernwärme hängt vom Netz ab. Stand: 25.12.2026.
 */
export const CO2_JE_KWH: Record<Heizart, number> = {
  gas: 0.0558 * 3.2508,
  oel: 0.074 * 3.6,
  fernwaerme: 0.28,
  waermepumpe: STROMMIX_CO2.kgJeKwh,
  pellets: 0.036,
  elektro: STROMMIX_CO2.kgJeKwh,
};

/**
 * Preis der CO₂-Zertifikate 2026 und 2027 in € je Tonne: Korridor nach § 10 Abs. 2 BEHG. Stand: 25.12.2026. Für 2028 nennt
 * das Gesetz keinen Preis; Termin co2-preis-2028.
 */
export const CO2_PREIS = { von: 55, bis: 65, jahre: '2026 und 2027' } as const;
/** Anteil des CO₂-Preises am Energiepreis in ct/kWh, mit Mehrwertsteuer. */
export const co2Aufschlag = (h: 'gas' | 'oel', eurJeTonne: number): number => (CO2_JE_KWH[h] * eurJeTonne * BRUTTO_FAKTOR_REGULAER) / 10;

// ── Verbrauch ───────────────────────────────────────────────────────────────────────────────────

/**
 * Wärmeverbrauch der Wohngebäude 2024 in kWh je m² Wohnfläche: tatsächlich und auf einen durchschnittlichen Winter
 * umgerechnet. Quelle: dena-Gebäudereport 2026, S. 51. Stand: 25.12.2026.
 */
export const WAERMEVERBRAUCH = { jahr: 2024, tatsaechlich: 128, witterungsbereinigt: 149 } as const;

/** Vorgabe des Rechners für Gas: rund die Mitte zwischen den beiden Werten von 2024. Annahme. */
export const VERBRAUCH_GAS = rund10(mittel([WAERMEVERBRAUCH.tatsaechlich, WAERMEVERBRAUCH.witterungsbereinigt]));

/**
 * Verbrauch nach Baujahr für Ein- und Zweifamilienhäuser aus den Energieausweisen. Der KWW-Technikkatalog (Tabelle 54, nach
 * DIBt 2026) nennt kWh je m² Bruttogeschossfläche; × 1,3 ergibt Gebäudenutzfläche (Anmerkung HO dort), × 1,2 Wohnfläche
 * (§ 82 Abs. 2 GModG, ohne beheizten Keller). Mittel der Baualtersklassen, auf 5 gerundet. Stand: 25.12.2026.
 */
const NUTZFLAECHE_JE_GESCHOSSFLAECHE = 1.3;
const NUTZFLAECHE_JE_WOHNFLAECHE = 1.2;
const jeWohnflaeche = (klassen: readonly number[]) => rund5(mittel(klassen) * NUTZFLAECHE_JE_GESCHOSSFLAECHE * NUTZFLAECHE_JE_WOHNFLAECHE);

export type Baujahr = 'bis1983' | 'bis1994' | 'bis2002' | 'bis2009' | 'ab2010';
export const VERBRAUCH_BAUJAHR: Record<Baujahr, { label: string; verbrauch: number }> = {
  bis1983: { label: 'bis 1983', verbrauch: jeWohnflaeche([97.43, 97.61, 94.99, 93.69, 95.27, 95.19]) },
  bis1994: { label: '1984 bis 1994', verbrauch: jeWohnflaeche([86.62]) },
  bis2002: { label: '1995 bis 2002', verbrauch: jeWohnflaeche([73.12]) },
  bis2009: { label: '2003 bis 2009', verbrauch: jeWohnflaeche([57.88]) },
  ab2010: { label: 'ab 2010', verbrauch: jeWohnflaeche([38.79, 37.08]) },
};

// ── Anschaffung ─────────────────────────────────────────────────────────────────────────────────

/**
 * Angebote für Luft-Wasser-Wärmepumpen in Ein- und Zweifamilienhäusern mit Einbau, brutto, vor Förderung. Quelle:
 * Verbraucherzentrale Rheinland-Pfalz, zweiter Check von 160 Angeboten (Juli 2026; September 2025 bis April 2026).
 * `erdwaermeNetto`: Sole-Wasser-Wärmepumpe mit 10 kW samt Bohrung, KWW-Technikkatalog 2026, Tabelle 12. Stand: 25.12.2026.
 */
export const WP_ANGEBOTE = { anzahl: 160, von: 21099, median: 34898, mittel: 36397, bis: 54168, erdwaermeNetto: 45900 } as const;
/** Vorgabe des Rechners: der Median, auf 1.000 € gerundet. */
export const WP_ANSCHAFFUNG = Math.round(WP_ANGEBOTE.median / 1000) * 1000;
/** Neue Gas-Brennwertheizung mit 10 und 20 kW samt Schornstein und Speicher, netto. KWW-Technikkatalog 2026, Tabelle 5. */
export const GASHEIZUNG_NETTO = { von: 11800, bis: 16600 } as const;
export const gasheizungBrutto = (netto: number): number => Math.round((netto * BRUTTO_FAKTOR_REGULAER) / 1000) * 1000;
export const ERDWAERME_ANSCHAFFUNG = Math.round((WP_ANGEBOTE.erdwaermeNetto * BRUTTO_FAKTOR_REGULAER) / 5000) * 5000;

// ── Quellen ─────────────────────────────────────────────────────────────────────────────────────

export const HEIZ_QUELLEN = {
  monitoring: {
    titel: 'Bundesnetzagentur und Bundeskartellamt: Monitoringbericht Energie 2026',
    url: 'https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf',
    hinweis: 'Durchschnittspreise der Haushalte für Gas und Heizstrom am 1. April 2026.',
  },
  bdewGas: {
    titel: 'BDEW: Gaspreisanalyse Oktober 2026',
    url: 'https://www.bdew.de/media/documents/BDEW_Gaspreisanalyse_102026_1.pdf',
    hinweis: 'Preise neuer Gasverträge nach Monaten.',
  },
  oel: {
    titel: 'Europäische Kommission: Weekly Oil Bulletin',
    url: 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en',
    hinweis: 'Heizölpreise in Deutschland mit Steuern, Wochenwerte 2026.',
  },
  pellets: {
    titel: 'Deutsches Pelletinstitut (DEPI): Pelletpreis',
    url: 'https://www.depi.de/pelletpreis-wirtschaftlichkeit/',
    hinweis: 'Durchschnitt für Deutschland bei 6 Tonnen, Monatswerte 2026.',
  },
  fernwaerme: {
    titel: 'AGFW: Fernwärme-Preisübersicht',
    url: 'https://www.agfw.de/energiewirtschaft-recht-politik/wirtschaft-und-markt/markt-preise/agfw-preisuebersicht',
    hinweis: 'Mischpreis Mehrfamilienhaus am 1. April 2026.',
  },
  kww: {
    titel: 'Deutsche Energie-Agentur (dena): KWW-Technikkatalog Wärmeplanung, Version 1.1, August 2026',
    url: 'https://www.kww-halle.de/angebote/infothek/detail/kww-technikkatalog-waermeplanung-begleitdokument',
    hinweis: 'Nutzungsgrade, Wartung, Verbrauch nach Baujahr. Rechteinhaber: Bundesministerium für Wirtschaft und Energie, Lizenz CC BY 4.0. Eigene Umrechnung auf Mehrwertsteuer, Wohnfläche und Brennwert.',
  },
  ise: {
    titel: 'Fraunhofer ISE: WP-QS im Bestand, Messungen an Wärmepumpen in Ein- und Zweifamilienhäusern',
    url: 'https://www.ise.fraunhofer.de/de/forschungsprojekte/wp-qs-im-bestand.html',
    hinweis: 'Gemessene Jahresarbeitszahlen 2024.',
  },
  dena: {
    titel: 'dena: Gebäudereport 2026',
    url: 'https://www.dena.de/fileadmin/dena/Publikationen/PDFs/2026/dena_GR_2026.pdf',
    hinweis: 'Wärmeverbrauch je Quadratmeter Wohnfläche 2024, S. 51.',
  },
  ebev: {
    titel: 'Anlage 2 EBeV 2030: Emissionsfaktoren für Heizöl und Erdgas',
    url: 'https://www.gesetze-im-internet.de/ebev_2030/anlage_2.html',
  },
  behg: {
    titel: '§ 10 BEHG: CO₂-Preis 2026 und 2027',
    url: 'https://www.gesetze-im-internet.de/behg/__10.html',
    hinweis: 'Korridor von 55 bis 65 € je Tonne.',
  },
  gmodg43: {
    titel: '§ 43 GModG: neue Heizungen mit Gas oder Öl',
    url: 'https://www.gesetze-im-internet.de/geg/__43.html',
    hinweis: 'Klimafreundliche Anteile ab 2029 für Heizungen, die nach dem 29. Juli 2026 in ein bestehendes Gebäude kommen.',
  },
  energieberatung: {
    titel: 'BAFA: Energieberatung für Wohngebäude',
    url: 'https://www.bafa.de/DE/Energie/Energieberatung/Energieberatung_EBWN/01_Modul_EBW/01_Modul_EBW_node.html',
    hinweis: 'Zuschuss von 50 %, höchstens 650 € im Ein- und Zweifamilienhaus.',
  },
  angebote: {
    titel: 'Verbraucherzentrale Rheinland-Pfalz: Wärmepumpen-Angebote im Check (Juli 2026)',
    url: 'https://www.verbraucherzentrale-rlp.de/pressemitteilungen/waermepumpenangebote-im-check-grosse-preisunterschiede-und-versteckte-kosten-bleiben-123787',
    hinweis: '160 Angebote für Ein- und Zweifamilienhäuser, mit Einbau, vor Förderung.',
  },
} as const;

/** Die Zahlen für „Fix erklärt“, damit das Modell keine eigenen nennt. */
export const heizzahlenFuerKi = (): string =>
  `Preise 2026 im Schnitt: Gas ${z(HEIZPREIS.gas, 1)}, Heizöl ${z(HEIZPREIS.oel, 1)}, Fernwärme ${z(HEIZPREIS.fernwaerme, 1)}, ` +
  `Wärmepumpenstrom ${z(HEIZPREIS.waermepumpe)}, Pellets ${z(HEIZPREIS.pellets, 1)} ct/kWh. Verbrauch der Wohngebäude ${WAERMEVERBRAUCH.jahr}: ` +
  `${WAERMEVERBRAUCH.tatsaechlich} kWh je m² Wohnfläche, auf einen durchschnittlichen Winter umgerechnet ${WAERMEVERBRAUCH.witterungsbereinigt}; ` +
  `mit einer Wärmepumpe ist es rund ein Viertel davon als Strom`;
