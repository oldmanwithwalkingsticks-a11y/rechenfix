/**
 * E-Auto-Förderung des Bundes für Privatpersonen (sozial gestaffelt).
 *
 * Rechtsgrundlage: Bekanntmachung der Richtlinie zur sozial gestaffelten Förderung der
 * Anschaffung von elektrisch betriebenen Fahrzeugen (E-Auto-Förderung) vom 19. Mai 2026,
 * BMUKN. Bewilligungsbehörde: BAFA, Antrag über https://foerderzentrale.gov.de.
 * Stand: 22.12.2026. Quelle: https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Foerderprogramme/foerderrichtlinie_e-auto_foerderung_bf.pdf
 * (Text der Richtlinie am 22.12.2026 im Browser ausgelesen; bis dahin keine Änderung der Richtlinie gefunden.)
 *
 * Die Beträge sind Festbeträge (Nr. 6), unabhängig vom Listenpreis. Es gibt keinen Rechtsanspruch
 * (Nr. 7.3); sind die Mittel des Klima- und Transformationsfonds ausgeschöpft, kann das BAFA einen
 * Förderstopp aussprechen (Nr. 9). Der Rechner zeigt deshalb eine voraussichtliche Förderung.
 *
 * Termine in lib/termine.ts: `eauto-foerderung-phev-2027` (Regel für Plug-in-Hybride ab 01.07.2027)
 * und `eauto-foerderung-richtlinie` (vierteljährlich: Änderung der Richtlinie oder Förderstopp).
 */

/** Nr. 6: reines Batterieelektrofahrzeug oder Brennstoffzellenfahrzeug ('bev'), von außen
 *  aufladbares Hybridelektrofahrzeug, also Plug-in-Hybrid oder Range-Extender ('phev'). */
export type EautoFahrzeugart = 'bev' | 'phev';

/** Wie das zu versteuernde Haushaltsjahreseinkommen belegt wird (Nr. 2 Buchst. k, Nr. 8.1). */
export type EautoHaushalt = 'allein' | 'gemeinsam' | 'getrennt';

/** Förderrelevante Kinder (Nr. 2 Buchst. m): 0, 1 oder 2 = „zwei oder mehr“. */
export type EautoKinder = 0 | 1 | 2;

export interface EautoFoerderStufe {
  /** Obergrenze des zu versteuernden Haushaltsjahreseinkommens dieser Stufe, einschließlich. */
  bisEinkommen: number;
  /** Beträge je Kinderzahl [0, 1, 2 oder mehr]; null = nicht förderfähig. */
  bev: [number | null, number | null, number | null];
  phev: [number | null, number | null, number | null];
}

// Nr. 6 der Richtlinie, beide Tabellen. Stand: 22.12.2026. Quelle: Richtlinie vom 19.05.2026 (oben).
// Stufen „0 € bis 45.000 €“, „45.001 € bis 60.000 €“ … Die Bescheide weisen volle Euro aus; der
// Durchschnitt zweier Bescheide kann auf 50 Cent enden. Ein solcher Wert über einer Grenze (45.000,50 €)
// zählt hier zur nächsten Stufe, also zur niedrigeren Förderung.
export const EAUTO_FOERDER_STUFEN: readonly EautoFoerderStufe[] = [
  { bisEinkommen: 45_000, bev: [5_000, 5_500, 6_000], phev: [3_500, 4_000, 4_500] },
  { bisEinkommen: 60_000, bev: [4_000, 4_500, 5_000], phev: [2_500, 3_000, 3_500] },
  { bisEinkommen: 80_000, bev: [3_000, 3_500, 4_000], phev: [1_500, 2_000, 2_500] },
  { bisEinkommen: 85_000, bev: [null, 3_500, 4_000], phev: [null, 2_000, 2_500] },
  { bisEinkommen: 90_000, bev: [null, null, 4_000], phev: [null, null, 2_500] },
];

// Nr. 4: zu versteuerndes Haushaltsjahreseinkommen höchstens 80.000 € zuzüglich 5.000 € je
// förderrelevantem Kind, höchstens jedoch 90.000 €. Stand: 22.12.2026. Quelle: Richtlinie vom 19.05.2026.
export const EAUTO_EINKOMMENSGRENZE_BASIS = 80_000;
export const EAUTO_EINKOMMENSGRENZE_JE_KIND = 5_000;
export const EAUTO_EINKOMMENSGRENZE_HOECHSTENS = 90_000;

// Nr. 3 und Nr. 6: Plug-in-Hybride und Range-Extender nur mit höchstens 60 g/km CO₂ (WLTP, gewichtet
// kombiniert, CoC Nr. 49.4) oder mindestens 80 km elektrischer Reichweite (EAER city, CoC Nr. 49.5).
export const EAUTO_PHEV_CO2_HOECHSTENS = 60;
export const EAUTO_PHEV_REICHWEITE_MINDESTENS = 80;

// Nr. 6: Zeiträume der erstmaligen Zulassung, jeweils einschließlich. Nr. 9: Die Richtlinie trat am
// 19.05.2026 in Kraft und tritt am 31.12.2029 außer Kraft. ISO-Zeichenketten, verglichen als Text.
export const EAUTO_ZULASSUNG_AB = '2026-01-01';
export const EAUTO_BEV_ZULASSUNG_BIS = '2029-12-31';
export const EAUTO_PHEV_ZULASSUNG_BIS = '2027-06-30';
export const EAUTO_RICHTLINIE_VOM = '2026-05-19';
export const EAUTO_RICHTLINIE_BIS = '2029-12-31';

// Nr. 8.1: Antrag erst nach der erstmaligen Zulassung, spätestens 12 Monate danach.
// Nr. 5: Das Fahrzeug bleibt mindestens 36 Monate auf die antragstellende Person zugelassen.
export const EAUTO_ANTRAGSFRIST_MONATE = 12;
export const EAUTO_MINDESTHALTEDAUER_MONATE = 36;

export function eautoFoerderBetraege(stufe: EautoFoerderStufe, art: EautoFahrzeugart) {
  return art === 'bev' ? stufe.bev : stufe.phev;
}

/** Nr. 4: Einkommensgrenze für die Zahl der förderrelevanten Kinder (2 = zwei oder mehr). */
export function eautoEinkommensgrenze(kinder: EautoKinder): number {
  return Math.min(
    EAUTO_EINKOMMENSGRENZE_BASIS + kinder * EAUTO_EINKOMMENSGRENZE_JE_KIND,
    EAUTO_EINKOMMENSGRENZE_HOECHSTENS,
  );
}

/** Untergrenze einer Stufe in vollen Euro (0 bzw. Obergrenze der vorigen Stufe + 1). */
export function eautoStufeAb(index: number): number {
  return index === 0 ? 0 : EAUTO_FOERDER_STUFEN[index - 1].bisEinkommen + 1;
}

/** Index der Stufe für ein Haushaltseinkommen, null über der höchsten Stufe. */
export function eautoStufeIndex(haushaltsEinkommen: number): number | null {
  const i = EAUTO_FOERDER_STUFEN.findIndex((s) => haushaltsEinkommen <= s.bisEinkommen);
  return i === -1 ? null : i;
}

/** Förderbetrag ohne Datumsprüfung; null = nach Einkommen und Kindern nicht förderfähig. */
export function eautoFoerderBetrag(
  art: EautoFahrzeugart,
  haushaltsEinkommen: number,
  kinder: EautoKinder,
): number | null {
  const i = eautoStufeIndex(haushaltsEinkommen);
  if (i === null) return null;
  return eautoFoerderBetraege(EAUTO_FOERDER_STUFEN[i], art)[kinder];
}

/** Monate zu einem ISO-Datum addieren; fehlt der Tag im Zielmonat, der Monatsletzte (§ 188 Abs. 3 BGB). */
function addMonateIso(iso: string, n: number): string {
  const [j, m, t] = iso.split('-').map(Number);
  const zielMonat = m - 1 + n;
  const zielJahr = j + Math.floor(zielMonat / 12);
  const monatImJahr = ((zielMonat % 12) + 12) % 12;
  const letzterTag = new Date(Date.UTC(zielJahr, monatImJahr + 1, 0)).getUTCDate();
  const tag = Math.min(t, letzterTag);
  return `${zielJahr}-${String(monatImJahr + 1).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
}

export interface EautoFoerderEingabe {
  fahrzeugart: EautoFahrzeugart;
  /** Nur bei 'phev': höchstens 60 g/km CO₂ oder mindestens 80 km elektrische Reichweite. */
  phevBedingungErfuellt: boolean;
  haushalt: EautoHaushalt;
  /** Zu versteuerndes Einkommen der zwei aktuellsten Bescheide; bei 'gemeinsam' die gemeinsamen Bescheide. */
  bescheidePerson1: [number, number];
  /** Nur bei 'getrennt': die zwei aktuellsten Bescheide der Partnerin oder des Partners. */
  bescheidePerson2: [number, number];
  kinder: EautoKinder;
  /** Erstmalige Zulassung als 'YYYY-MM-DD'; leer = ohne Datumsprüfung und ohne Fristen. */
  erstzulassung?: string;
}

export type EautoKeinAnspruchGrund =
  | 'einkommen'
  | 'phev-bedingung'
  | 'zulassung-vor-2026'
  | 'bev-zulassung-nach-2029'
  | 'phev-zulassung-ab-juli-2027';

export interface EautoFoerderErgebnis {
  durchschnittPerson1: number;
  durchschnittPerson2: number;
  /** Summe der Durchschnitte, Nr. 2 Buchst. k. */
  haushaltsEinkommen: number;
  /** Nr. 4 für die gewählte Kinderzahl. */
  einkommensgrenze: number;
  /** Stufe nach Einkommen; null über 90.000 €. */
  stufeIndex: number | null;
  /** Betrag nach Tabelle ohne Datumsprüfung; null = nach Einkommen und Kindern nicht förderfähig. */
  betragNachTabelle: number | null;
  /** Voraussichtliche Förderung nach allen Prüfungen; 0 bei fehlendem Anspruch. */
  foerderung: number;
  foerderfaehig: boolean;
  grund?: EautoKeinAnspruchGrund;
  /** Bei 'phev': Betrag, den ein reines E-Auto in derselben Lage bekäme. */
  betragAlsBev: number | null;
  /** Mit Datum: letzter Tag der Antragsfrist (12 Monate nach der Zulassung). */
  antragBis?: string;
  /** Mit Datum: bis zu diesem Tag mindestens auf die antragstellende Person zugelassen lassen. */
  haltenBis?: string;
}

const durchschnitt = ([a, b]: [number, number]) => (a + b) / 2;

/**
 * Sind alle nötigen Bescheide eingetragen? null = Feld leer. Eine eingetragene 0 zählt: Ein Bescheid
 * über 0 € zu versteuerndes Einkommen ist ein Nachweis (BAFA, Häufige Fragen Nr. 3.10). Ohne zwei
 * Bescheide je Person gibt es keine Förderung (Nr. 2 Buchst. k der Richtlinie, BAFA Nr. 6.1), also auch
 * keinen Betrag. Stand: 22.12.2026. Quelle:
 * https://www.bafa.de/DE/Energie/Energieeffizienz/E-Auto_Foerderung_2026/Haeufige_Fragen/Haeufige_Fragen_node.html
 */
export function eautoBescheideVollstaendig(
  haushalt: EautoHaushalt,
  bescheidePerson1: [number | null, number | null],
  bescheidePerson2: [number | null, number | null],
): boolean {
  const noetig = haushalt === 'getrennt' ? [...bescheidePerson1, ...bescheidePerson2] : bescheidePerson1;
  return noetig.every((n) => n !== null);
}

export function berechneEautoFoerderung(e: EautoFoerderEingabe): EautoFoerderErgebnis {
  const durchschnittPerson1 = durchschnitt(e.bescheidePerson1);
  const durchschnittPerson2 = e.haushalt === 'getrennt' ? durchschnitt(e.bescheidePerson2) : 0;
  const haushaltsEinkommen = durchschnittPerson1 + durchschnittPerson2;
  const einkommensgrenze = eautoEinkommensgrenze(e.kinder);
  const stufeIndex = eautoStufeIndex(haushaltsEinkommen);
  const betragNachTabelle = eautoFoerderBetrag(e.fahrzeugart, haushaltsEinkommen, e.kinder);
  const betragAlsBev = e.fahrzeugart === 'phev' ? eautoFoerderBetrag('bev', haushaltsEinkommen, e.kinder) : null;

  let grund: EautoKeinAnspruchGrund | undefined;
  if (betragNachTabelle === null) grund = 'einkommen';
  else if (e.fahrzeugart === 'phev' && !e.phevBedingungErfuellt) grund = 'phev-bedingung';

  const datum = e.erstzulassung && /^\d{4}-\d{2}-\d{2}$/.test(e.erstzulassung) ? e.erstzulassung : undefined;
  if (!grund && datum) {
    if (datum < EAUTO_ZULASSUNG_AB) grund = 'zulassung-vor-2026';
    else if (e.fahrzeugart === 'bev' && datum > EAUTO_BEV_ZULASSUNG_BIS) grund = 'bev-zulassung-nach-2029';
    else if (e.fahrzeugart === 'phev' && datum > EAUTO_PHEV_ZULASSUNG_BIS) grund = 'phev-zulassung-ab-juli-2027';
  }

  const foerderfaehig = !grund;
  return {
    durchschnittPerson1,
    durchschnittPerson2,
    haushaltsEinkommen,
    einkommensgrenze,
    stufeIndex,
    betragNachTabelle,
    foerderung: foerderfaehig && betragNachTabelle !== null ? betragNachTabelle : 0,
    foerderfaehig,
    grund,
    betragAlsBev,
    antragBis: datum && foerderfaehig ? addMonateIso(datum, EAUTO_ANTRAGSFRIST_MONATE) : undefined,
    haltenBis: datum && foerderfaehig ? addMonateIso(datum, EAUTO_MINDESTHALTEDAUER_MONATE) : undefined,
  };
}
