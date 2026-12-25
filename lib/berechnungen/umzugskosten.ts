/**
 * Umzugskosten: Richtwerte für die Umzugsfirma und für den Umzug in Eigenregie.
 *
 * Die Preise sind keine Tarife, sondern liegen zwischen veröffentlichten Preisen (UMZUG_VERGLEICH). Neu bestimmt am
 * 25.12.2026: Bis dahin rechnete der Rechner mit 25 bis 45 € je m² ohne Quelle, ab 60 m² über den Durchschnittswerten der
 * Sparkasse, und sprang bei 50, 100 und 500 km. Konsumiert vom umzugskosten-rechner, auch von seinen Texten in lib/rechner-config/alltag.ts.
 * Pflege: Termine umzugspreise und umzugspauschale in lib/termine.ts. Prüfskript: scripts/verify-umzugskosten.ts.
 */
import { SPRITPREISE_REFERENZ } from '@/lib/berechnungen/spritpreise-parameter';

export const UMZUG_STAND = '2026-12-25';

/** Grenzen der beiden Eingabefelder. */
export const UMZUG_GRENZEN = { flaecheMin: 10, flaecheMax: 400, kmMax: 1500 } as const;

/**
 * Umzugsfirma, brutto: Grundpreis + Fläche + Strecke + Treppen, dazu die Spanne nach unten und oben.
 * Stand: 25.12.2026. Quellen: UMZUG_VERGLEICH; Treppen 50 bis 100 € je Etage ohne Aufzug (Müller & Woschke, Berlin).
 */
export const FIRMA_PREISE = { grundpreis: 200, jeQm: 13, jeKm: 1.25, jeEtage: 75, spanne: 0.25 } as const;

/**
 * Zusatzleistungen der Firma, brutto. Stand: 25.12.2026. Quellen: Preislisten von ULG (Köln, November 2026) und
 * Müller & Woschke (Berlin, 28.05.2026). `von` und `bis` sind die veröffentlichten Preise.
 */
export const ZUSATZ_PREISE = {
  einpackenJeQm: 4,
  einpackenMindestens: 180,
  montage: 250,
  halteverbotJeAdresse: 150,
  klavier: 350,
  veroeffentlicht: {
    etage: [50, 100],
    einpacken: [179, 500],
    montage: [150, 400],
    halteverbot: [80, 214],
    klavier: [300, 800],
  },
} as const;

export type FahrzeugTyp = 'transporter' | 'koffer' | 'lkw75';

/**
 * Mietfahrzeuge. `flaeche` ist die Wohnfläche, deren Hausrat in eine Fuhre passt, bei 3 bis 4 m³ je 10 m² Wohnfläche.
 * Miete je Tag und Verbrauch sind Annahmen innerhalb der veröffentlichten Preise: 3,5 t 80 bis 180 € am Tag
 * (Müller & Woschke), über 3,5 t ab 94 € (lkwvermietung.de); Transporter 9 bis 12 l, 7,5-Tonner 15 bis 20 l je 100 km
 * (lkwvermietung.de). Stand: 25.12.2026.
 * Führerschein: bis 3,5 t Klasse B, bis 7,5 t Klasse C1 (§ 6 Abs. 1 FeV).
 */
export const UMZUG_FAHRZEUGE: Record<FahrzeugTyp, {
  name: string; laderaum: number; flaeche: number; miete: number; verbrauch: number; maut: boolean;
}> = {
  transporter: { name: 'Transporter bis 3,5 t', laderaum: 12, flaeche: 30, miete: 80, verbrauch: 10, maut: false },
  koffer: { name: '3,5-Tonner mit Koffer', laderaum: 20, flaeche: 60, miete: 120, verbrauch: 12, maut: false },
  lkw75: { name: '7,5-Tonner', laderaum: 35, flaeche: 100, miete: 160, verbrauch: 18, maut: true },
};

/**
 * Umzug in Eigenregie: Kartons und Material (rund ein Karton je m²), Verpflegung der Helfer und die Regeln der Vermieter.
 * 100 bis 250 Freikilometer am Tag, danach 0,15 bis 0,35 € je km (lkwvermietung.de). Mehr als 500 km Fahrt am Tag sind
 * neben dem Laden nicht zu schaffen, darüber rechnet der Rechner einen weiteren Miettag. Stand: 25.12.2026.
 */
export const SELBST_PREISE = {
  verpackungJeQm: 2, verpflegung: 50, kmJeMiettag: 500, freiKmJeMiettag: 150, mehrKm: 0.25,
} as const;

/**
 * Lkw-Maut für Fahrzeuge über 3,5 und unter 7,5 t mit EURO VI, CO₂-Klasse 1, auf Autobahnen und Bundesstraßen:
 * 5,2 + 1,1 + 1,4 + 7,4 Cent je km (Anlage 1 BFStrMG). Gilt auch für private Fahrten (Toll Collect, § 1 BFStrMG).
 * Stand: 25.12.2026. Quelle: https://www.gesetze-im-internet.de/bfstrmg/anlage_1.html
 */
export const MAUT_JE_KM = 0.151;

/** Nachsendeauftrag der Deutschen Post für Privatkunden, sechs Monate. Stand: 25.12.2026. Quelle: deutschepost.de. */
export const NACHSENDEAUFTRAG = { online: 31.9, filiale: 34.9, monate: 6 } as const;

/** Farbe und Material zum Selberstreichen, je m² Wohnfläche: zwei Anstriche mit Farbe zu 5 €/l wie im Malerkosten-Rechner. */
export const STREICHEN_JE_QM = 5;

/** Gebühr für das Ummelden des Autos in einen anderen Zulassungsbezirk, ohne Schilder. Quelle: ADAC, 22.06.2026. */
export const KFZ_UMMELDUNG = { altesKennzeichen: 17, neuesKennzeichen: 27, schilder: 25 } as const;

/** Haftung der Umzugsfirma je m³ Laderaum, den der Umzug braucht (§ 451e HGB). Stand: 25.12.2026. */
export const HAFTUNG_JE_M3 = 620;

/** Zuschlag am Wochenende, an Feiertagen und im Sommer, Prozent (Müller & Woschke: 10–20 % und 10–15 %). */
export const SAISONZUSCHLAG = { von: 10, bis: 20 } as const;

/**
 * Pauschbeträge für sonstige Umzugsauslagen bei beruflichem Umzug, ab 01.03.2024 (§ 10 BUKG, § 9 Abs. 2 BUKG).
 * `weitere` gilt für Ehe- oder Lebenspartner und ledige Kinder, Stief- und Pflegekinder, die mit umziehen. `ohneWohnung`
 * gilt, wenn vorher ODER nachher keine eigene Wohnung da ist (§ 10 Abs. 2 BUKG).
 * Stand: 25.12.2026. Quelle: BMF 28.12.2023, IV C 5 – S 2353/20/10004 :003 (Lohnsteuer-Handbuch 2026, Anhang 29 IV).
 */
export const UMZUGSPAUSCHALE = { berechtigte: 964, weitere: 643, ohneWohnung: 193, unterrichtJeKind: 1286 } as const;

/**
 * Veröffentlichte Preise ohne Zusatzleistungen, brutto. `flaeche` und `km` sind die Größe und Strecke, mit denen der
 * Rechner verglichen wird. Bei der Sparkasse (Durchschnittswerte für ganz Deutschland) liegt die Mitte des Rechners immer in
 * der Spanne, bei den beiden Firmen überschneiden sich die Spannen. Abgerufen am 25.12.2026.
 */
export const UMZUG_VERGLEICH: { quelle: 'sparkasse' | 'ulg' | 'mueller'; umzug: string; flaeche: number; km: number; von: number; bis: number }[] = [
  { quelle: 'sparkasse', umzug: '35 m², vor Ort', flaeche: 35, km: 10, von: 350, bis: 1050 },
  { quelle: 'sparkasse', umzug: '60 m², vor Ort', flaeche: 60, km: 10, von: 700, bis: 1200 },
  { quelle: 'sparkasse', umzug: '85 m², vor Ort', flaeche: 85, km: 10, von: 850, bis: 1450 },
  { quelle: 'sparkasse', umzug: '120 m², vor Ort', flaeche: 120, km: 10, von: 1200, bis: 2000 },
  { quelle: 'sparkasse', umzug: '35 m², über 600 km', flaeche: 35, km: 700, von: 750, bis: 1800 },
  { quelle: 'sparkasse', umzug: '60 m², über 600 km', flaeche: 60, km: 700, von: 1000, bis: 2400 },
  { quelle: 'sparkasse', umzug: '85 m², über 600 km', flaeche: 85, km: 700, von: 1250, bis: 3000 },
  { quelle: 'sparkasse', umzug: '120 m², über 600 km', flaeche: 120, km: 700, von: 2600, bis: 3600 },
  { quelle: 'ulg', umzug: '30 m² in Köln', flaeche: 30, km: 10, von: 500, bis: 785 },
  { quelle: 'ulg', umzug: '60 m² in Köln', flaeche: 60, km: 10, von: 785, bis: 1214 },
  { quelle: 'ulg', umzug: '80 m² in Köln', flaeche: 80, km: 10, von: 1142, bis: 1714 },
  { quelle: 'ulg', umzug: '100 m² in Köln', flaeche: 100, km: 10, von: 1571, bis: 2285 },
  { quelle: 'mueller', umzug: 'bis 35 m² in Berlin', flaeche: 35, km: 10, von: 550, bis: 1100 },
  { quelle: 'mueller', umzug: '35–55 m² in Berlin', flaeche: 45, km: 10, von: 850, bis: 1600 },
  { quelle: 'mueller', umzug: '55–80 m² in Berlin', flaeche: 67, km: 10, von: 1200, bis: 2100 },
  { quelle: 'mueller', umzug: '80–110 m² in Berlin', flaeche: 95, km: 10, von: 1700, bis: 2800 },
];

export const UMZUG_QUELLEN = {
  sparkasse: { name: 'Sparkasse.de', url: 'https://www.sparkasse.de/pk/ratgeber/wohnen/zu-hause/umzugskosten.html' },
  ulg: { name: 'ULG, Köln', url: 'https://ulg-koeln.de/umzugskosten-koeln' },
  mueller: { name: 'Müller & Woschke, Berlin', url: 'https://www.umzug-berlin.de/blog/was-kostet-ein-umzugsunternehmen/' },
} as const;

export type Etage = 'eg' | '1og' | '2og' | '3og' | '4og' | 'aufzug';
export type Fuehrerschein = 'b' | 'c1';

export interface UmzugskostenEingabe {
  /** m² */
  wohnflaeche: number;
  /** km, einfache Strecke */
  entfernung: number;
  etageAlt: Etage;
  etageNeu: Etage;
  einpackservice: boolean;
  moebelmontage: boolean;
  halteverbotszone: boolean;
  klaviertransport: boolean;
  /** Klasse B bis 3,5 t, C1 (oder alte Klasse 3) bis 7,5 t */
  fuehrerschein: Fuehrerschein;
}

export interface FirmaErgebnis {
  grundpreis: number;
  flaeche: number;
  strecke: number;
  /** Etagen ohne Aufzug, alte und neue Wohnung zusammen */
  etagen: number;
  treppen: number;
  einpackservice: number;
  moebelmontage: number;
  halteverbotszone: number;
  klaviertransport: number;
  /** Summe der gerundeten Posten */
  mitte: number;
  /** auf 10 € gerundet */
  von: number;
  bis: number;
}

export interface SelbstErgebnis {
  fahrzeug: FahrzeugTyp;
  fahrten: number;
  /** alle Fahrten hin und zurück */
  kmGesamt: number;
  miettage: number;
  miete: number;
  mehrKm: number;
  mehrKmKosten: number;
  kraftstoff: number;
  maut: number;
  verpackung: number;
  verpflegung: number;
  /** Summe der gerundeten Posten */
  gesamt: number;
}

export interface UmzugskostenErgebnis {
  firma: FirmaErgebnis;
  selbst: SelbstErgebnis;
  /** Farbe und Material zum Selberstreichen der alten Wohnung */
  streichen: number;
}

const ETAGEN: Record<Etage, number> = { eg: 0, '1og': 1, '2og': 2, '3og': 3, '4og': 4, aufzug: 0 };

const auf10 = (n: number) => Math.round(n / 10) * 10;

/** Was der Einpackservice für diese Wohnfläche kostet. */
export function einpackPreis(wohnflaeche: number): number {
  return Math.round(Math.max(ZUSATZ_PREISE.einpackenMindestens, wohnflaeche * ZUSATZ_PREISE.einpackenJeQm));
}

/** Fahrzeug nach Wohnfläche und Führerschein: das kleinste, das reicht; mit Klasse B höchstens der 3,5-Tonner. */
export function umzugsfahrzeug(wohnflaeche: number, fuehrerschein: Fuehrerschein): FahrzeugTyp {
  if (wohnflaeche <= UMZUG_FAHRZEUGE.transporter.flaeche) return 'transporter';
  if (fuehrerschein === 'b' || wohnflaeche <= UMZUG_FAHRZEUGE.koffer.flaeche) return 'koffer';
  return 'lkw75';
}

function berechneFirma(e: UmzugskostenEingabe): FirmaErgebnis {
  const etagen = ETAGEN[e.etageAlt] + ETAGEN[e.etageNeu];
  const posten = {
    grundpreis: FIRMA_PREISE.grundpreis,
    flaeche: Math.round(e.wohnflaeche * FIRMA_PREISE.jeQm),
    strecke: Math.round(e.entfernung * FIRMA_PREISE.jeKm),
    treppen: etagen * FIRMA_PREISE.jeEtage,
    einpackservice: e.einpackservice ? einpackPreis(e.wohnflaeche) : 0,
    moebelmontage: e.moebelmontage ? ZUSATZ_PREISE.montage : 0,
    halteverbotszone: e.halteverbotszone ? 2 * ZUSATZ_PREISE.halteverbotJeAdresse : 0,
    klaviertransport: e.klaviertransport ? ZUSATZ_PREISE.klavier : 0,
  };
  const mitte = Object.values(posten).reduce((s, n) => s + n, 0);
  return { ...posten, etagen, mitte, von: auf10(mitte * (1 - FIRMA_PREISE.spanne)), bis: auf10(mitte * (1 + FIRMA_PREISE.spanne)) };
}

function berechneSelbst(e: UmzugskostenEingabe): SelbstErgebnis {
  const fahrzeug = umzugsfahrzeug(e.wohnflaeche, e.fuehrerschein);
  const f = UMZUG_FAHRZEUGE[fahrzeug];
  const fahrten = Math.ceil(e.wohnflaeche / f.flaeche);
  const kmGesamt = fahrten * 2 * e.entfernung;
  const miettage = Math.max(1, Math.ceil(kmGesamt / SELBST_PREISE.kmJeMiettag));
  const mehrKm = Math.max(0, kmGesamt - miettage * SELBST_PREISE.freiKmJeMiettag);
  const posten = {
    miete: miettage * f.miete,
    mehrKmKosten: Math.round(mehrKm * SELBST_PREISE.mehrKm),
    kraftstoff: Math.round(kmGesamt * f.verbrauch / 100 * SPRITPREISE_REFERENZ.diesel),
    maut: f.maut ? Math.round(kmGesamt * MAUT_JE_KM) : 0,
    verpackung: Math.round(e.wohnflaeche * SELBST_PREISE.verpackungJeQm),
    verpflegung: SELBST_PREISE.verpflegung,
  };
  const gesamt = Object.values(posten).reduce((s, n) => s + n, 0);
  return { fahrzeug, fahrten, kmGesamt, miettage, mehrKm, ...posten, gesamt };
}

/**
 * Wo der Selbstumzug neben der Umzugsfirma liegt. Auf weiten Strecken mit mehreren Fuhren kann er mehr kosten als die
 * Obergrenze der Firma (80 m², Klasse B: ab 1.211 km; 200 m²: ab 813 km).
 */
export function selbstGegenFirma({ firma, selbst }: Pick<UmzugskostenErgebnis, 'firma' | 'selbst'>): 'guenstiger' | 'inSpanne' | 'teurer' {
  if (selbst.gesamt < firma.von) return 'guenstiger';
  return selbst.gesamt <= firma.bis ? 'inSpanne' : 'teurer';
}

/** Beide Wege nebeneinander; null bei Fläche ≤ 0, negativer Strecke oder ungültiger Zahl. */
export function berechneUmzugskosten(e: UmzugskostenEingabe): UmzugskostenErgebnis | null {
  if (!Number.isFinite(e.wohnflaeche) || !Number.isFinite(e.entfernung) || e.wohnflaeche <= 0 || e.entfernung < 0) return null;
  return { firma: berechneFirma(e), selbst: berechneSelbst(e), streichen: Math.round(e.wohnflaeche * STREICHEN_JE_QM) };
}
