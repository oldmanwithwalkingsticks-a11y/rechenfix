/**
 * E-Auto oder Verbrenner: Kosten zweier Autos über die Haltedauer.
 *
 * Rechenweg je Auto: Wertverlust (Kaufpreis minus Restwert) + Energie + Versicherung + Wartung und Reifen + Kfz-Steuer;
 * beim E-Auto dazu die Wallbox, abzüglich Förderung und THG-Prämie. Ohne Zinsen und ohne Preissteigerungen, wie im
 * Kostenvergleich des ADAC (https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/autokosten/elektroauto-kostenvergleich/).
 *
 * Marktwerte gibt der Nutzer ein. Hier stehen nur die Startwerte, mit Herkunft. Preise für Strom und Sprit, der
 * Restwert, die Kfz-Steuer und die Förderung kommen aus ihren eigenen Libs.
 *
 * Einordnung am 23.12.2026: Der ADAC nennt im Oktober 2026 für VW ID.3 Neo (50 kWh) und Golf 1.5 TSI Trend bei 15.000 km
 * im Jahr, fünf Jahren und 45 ct/kWh 60,1 gegen 56,4 ct/km, also rund 2.800 € Nachteil fürs E-Auto; gleichauf liegen
 * beide dort zwischen 20.000 und 30.000 km im Jahr. Die Startwerte hier ergeben 2.871 € und 28.339 km. Die Eingaben sind
 * aber nicht dieselben: Der ADAC rechnet mit 2,23 €/l, WLTP-Verbrauch und ohne Wallbox.
 */
import { LADEPREISE } from './ladepreise-parameter';
import { SPRITPREISE_REFERENZ } from './spritpreise-parameter';
import { berechneKfzSteuer } from './kfz-steuer';
import { restwertFaktor, type WertverlustTyp } from './wertverlust-auto';
import { formatZahl } from '../zahlenformat';

export type Kraftstoff = 'benzin' | 'diesel';

export interface EautoAnnahmen {
  kaufpreis: number;
  /** Staatlicher Zuschuss, einmalig (lib/berechnungen/eauto-foerderung.ts). */
  foerderung: number;
  /** Wallbox mit Einbau, einmalig. */
  wallbox: number;
  /** Restwert am Ende der Haltedauer in Prozent des Kaufpreises. */
  restwertProzent: number;
  /** kWh je 100 km, mit Ladeverlusten. */
  verbrauch: number;
  /** Anteil des Stroms, der zu Hause geladen wird, in Prozent. */
  anteilZuhause: number;
  /** €/kWh */
  preisZuhause: number;
  /** €/kWh */
  preisUnterwegs: number;
  versicherungJahr: number;
  wartungJahr: number;
  thgPraemieJahr: number;
}

export interface VerbrennerAnnahmen {
  kaufpreis: number;
  restwertProzent: number;
  /** Liter je 100 km. */
  verbrauch: number;
  /** €/l */
  preisLiter: number;
  versicherungJahr: number;
  wartungJahr: number;
  kfzSteuerJahr: number;
}

export interface EautoVerbrennerEingabe {
  fahrleistungJahr: number;
  /** Volle Jahre. */
  haltedauer: number;
  eauto: EautoAnnahmen;
  verbrenner: VerbrennerAnnahmen;
}

/** Posten über die ganze Haltedauer in vollen Euro; Gutschriften sind negativ. */
export interface AutoKosten {
  wertverlust: number;
  foerderung: number;
  wallbox: number;
  energie: number;
  versicherung: number;
  wartung: number;
  kfzSteuer: number;
  thgPraemie: number;
  gesamt: number;
  proMonat: number;
  centProKm: number;
  /** Energiekosten je 100 km in Euro. */
  energieJe100km: number;
}

/**
 * Ab welcher Fahrleistung ist das E-Auto günstiger?
 * 'ab': ab `km` im Jahr · 'bis': nur bis `km` im Jahr (Strom je km teurer als Sprit) · 'immer' · 'nie'
 */
export type Gleichstand = { art: 'ab'; km: number } | { art: 'bis'; km: number } | { art: 'immer' } | { art: 'nie' };

export interface EautoVerbrennerErgebnis {
  kilometerGesamt: number;
  /** Strompreis im Mittel aus zu Hause und unterwegs, €/kWh. */
  strompreisMittel: number;
  eauto: AutoKosten;
  verbrenner: AutoKosten;
  /** Verbrenner minus E-Auto über die Haltedauer: positiv = E-Auto günstiger. */
  vorteilEauto: number;
  vorteilEautoMonat: number;
  gleichstand: Gleichstand;
  /** Kaufpreis, bei dem das E-Auto genauso viel kostet wie der Verbrenner; null, wenn es keinen gibt. */
  kaufpreisGleichstand: number | null;
}

/** Restwert in vollen Prozent aus der Marktkurve in wertverlust-auto.ts. */
export function restwertRichtwert(haltedauer: number, typ: Extract<WertverlustTyp, 'elektro' | 'verbrenner'>): number {
  return Math.round(restwertFaktor(haltedauer, typ) * 100);
}

/**
 * Kfz-Steuer der beiden Vergleichswagen nach § 9 Abs. 1 Nr. 2 Buchst. c KraftStG (Erstzulassung ab 2021), gerechnet mit
 * kfz-steuer.ts: Benziner mit 1.500 ccm und 125 g/km, Diesel mit 2.000 ccm und 120 g/km. Annahmen für Kompaktwagen.
 */
export const VERGLEICHSWAGEN: Record<Kraftstoff, { hubraum: number; co2: number }> = {
  benzin: { hubraum: 1500, co2: 125 },
  diesel: { hubraum: 2000, co2: 120 },
};
export function kfzSteuerRichtwert(kraftstoff: Kraftstoff): number {
  const { hubraum, co2 } = VERGLEICHSWAGEN[kraftstoff];
  return berechneKfzSteuer({ zulassung: 'ab-2021', antrieb: kraftstoff, hubraum, co2 })!.jahresSteuer;
}

/**
 * Startwerte: zwei Kompaktwagen in der Basisausstattung. Stand: 23.12.2026.
 * - Kaufpreise gerundet nach dem ADAC-Kostenvergleich Herbst/Winter 2026: ID.3 Neo (50 kWh) Trend 33.995 €,
 *   Golf 1.5 TSI Trend 30.210 €, Golf 2.0 TDI Trend 33.810 €
 * - 15.000 km im Jahr und fünf Jahre: Grundlage des ADAC-Vergleichs
 * - 18 kWh/100 km mit Ladeverlusten: Mittelklasse-Profil des E-Auto-Ladekosten-Rechners
 * - 80 % zu Hause: ergibt mit den Preisen aus ladepreise-parameter.ts 42,6 ct/kWh; der ADAC setzt für „überwiegend zu
 *   Hause, gelegentlich öffentlich“ 45 ct an
 * - Wallbox 2.000 €: innerhalb der Spanne des ADAC von rund 1.200 bis 3.500 € mit Einbau
 * - Versicherung 960 € im Jahr für beide: Startwert des Autokosten-Rechners (80 € im Monat). Verivox fand im Januar 2026
 *   keinen einheitlichen Abstand: rund 40 % der Vollkaskotarife waren fürs E-Auto teurer, 35 % günstiger
 * - Wartung und Reifen 800 gegen 900 € im Jahr: ADAC-Autokosten Frühjahr/Sommer 2026, Mittel aus ID.3 und Kona Elektro
 *   (67 € im Monat) gegen Golf und Kona Benziner (75 € im Monat)
 * - THG-Prämie 0 €: hängt vom Anbieter ab
 */
export const EV_STANDARD = {
  fahrleistungJahr: 15_000,
  haltedauer: 5,
  eauto: {
    kaufpreis: 34_000,
    wallbox: 2_000,
    verbrauch: 18,
    anteilZuhause: 80,
    preisZuhause: LADEPREISE.wallbox,
    preisUnterwegs: LADEPREISE.dcSchnell,
    versicherungJahr: 960,
    wartungJahr: 800,
    thgPraemieJahr: 0,
  },
  verbrenner: {
    benzin: { kaufpreis: 30_000, verbrauch: 6.5, preisLiter: SPRITPREISE_REFERENZ.superE10 },
    diesel: { kaufpreis: 34_000, verbrauch: 5.5, preisLiter: SPRITPREISE_REFERENZ.diesel },
    versicherungJahr: 960,
    wartungJahr: 900,
  },
} as const;

/** THG-Prämie: Angebote für 2027 im Dezember 2026, €/Jahr. Nur für den Hinweistext; gerechnet wird mit der Eingabe. */
export const THG_ANGEBOTE_2027 = { von: 150, bis: 250, stand: 'Dezember 2026' } as const;

/** Vollständige Eingabe aus den Startwerten; mit Restwerten nach der Haltedauer. */
export function evStandardEingabe(
  abweichung: {
    fahrleistungJahr?: number;
    haltedauer?: number;
    kraftstoff?: Kraftstoff;
    eauto?: Partial<EautoAnnahmen>;
    verbrenner?: Partial<VerbrennerAnnahmen>;
  } = {},
): EautoVerbrennerEingabe {
  const haltedauer = abweichung.haltedauer ?? EV_STANDARD.haltedauer;
  const kraftstoff = abweichung.kraftstoff ?? 'benzin';
  return {
    fahrleistungJahr: abweichung.fahrleistungJahr ?? EV_STANDARD.fahrleistungJahr,
    haltedauer,
    eauto: {
      ...EV_STANDARD.eauto,
      foerderung: 0,
      restwertProzent: restwertRichtwert(haltedauer, 'elektro'),
      ...abweichung.eauto,
    },
    verbrenner: {
      ...EV_STANDARD.verbrenner[kraftstoff],
      versicherungJahr: EV_STANDARD.verbrenner.versicherungJahr,
      wartungJahr: EV_STANDARD.verbrenner.wartungJahr,
      kfzSteuerJahr: kfzSteuerRichtwert(kraftstoff),
      restwertProzent: restwertRichtwert(haltedauer, 'verbrenner'),
      ...abweichung.verbrenner,
    },
  };
}

// Jeder Posten wird auf volle Euro gerundet und die Summe aus den gerundeten Posten gebildet, damit die Tabelle aufgeht.
// „+ 0“ macht aus -0 eine 0.
const euro = (n: number) => Math.round(n) + 0;

function summe(posten: Omit<AutoKosten, 'gesamt' | 'proMonat' | 'centProKm' | 'energieJe100km'>, jahre: number, km: number, energieJe100km: number): AutoKosten {
  const gesamt = Object.values(posten).reduce((a, b) => a + b, 0);
  return { ...posten, gesamt, proMonat: gesamt / (jahre * 12), centProKm: (gesamt / km) * 100, energieJe100km };
}

export function berechneEautoVerbrenner(e: EautoVerbrennerEingabe): EautoVerbrennerErgebnis | null {
  const { fahrleistungJahr, haltedauer, eauto, verbrenner } = e;
  if (!(fahrleistungJahr > 0) || !(haltedauer > 0)) return null;

  const km = fahrleistungJahr * haltedauer;
  const anteil = eauto.anteilZuhause / 100;
  const strompreisMittel = anteil * eauto.preisZuhause + (1 - anteil) * eauto.preisUnterwegs;
  const stromJe100 = eauto.verbrauch * strompreisMittel;
  const spritJe100 = verbrenner.verbrauch * verbrenner.preisLiter;

  const verlustE = eauto.kaufpreis * (1 - eauto.restwertProzent / 100);
  const verlustV = verbrenner.kaufpreis * (1 - verbrenner.restwertProzent / 100);

  const kostenE = summe(
    {
      wertverlust: euro(verlustE),
      foerderung: euro(-eauto.foerderung),
      wallbox: euro(eauto.wallbox),
      energie: euro((km / 100) * stromJe100),
      versicherung: euro(eauto.versicherungJahr * haltedauer),
      wartung: euro(eauto.wartungJahr * haltedauer),
      // § 3d KraftStG: steuerfrei bei Erstzulassung bis 31.12.2030, längstens bis 31.12.2035. Stand: 23.12.2026.
      kfzSteuer: 0,
      thgPraemie: euro(-eauto.thgPraemieJahr * haltedauer),
    },
    haltedauer, km, stromJe100,
  );
  const kostenV = summe(
    {
      wertverlust: euro(verlustV),
      foerderung: 0,
      wallbox: 0,
      energie: euro((km / 100) * spritJe100),
      versicherung: euro(verbrenner.versicherungJahr * haltedauer),
      wartung: euro(verbrenner.wartungJahr * haltedauer),
      kfzSteuer: euro(verbrenner.kfzSteuerJahr * haltedauer),
      thgPraemie: 0,
    },
    haltedauer, km, spritJe100,
  );

  // Kosten ohne Energie: Sie hängen im Modell nicht von den Kilometern ab, die Energie steigt mit jedem Kilometer gleich.
  const ohneEnergieUndVerlustE =
    eauto.wallbox - eauto.foerderung + (eauto.versicherungJahr + eauto.wartungJahr - eauto.thgPraemieJahr) * haltedauer;
  const festE = verlustE + ohneEnergieUndVerlustE;
  const festV = verlustV + (verbrenner.versicherungJahr + verbrenner.wartungJahr + verbrenner.kfzSteuerJahr) * haltedauer;
  const mehrFest = festE - festV; // > 0: E-Auto ohne Energie teurer
  const spartJeKmImJahr = ((spritJe100 - stromJe100) / 100) * haltedauer; // Ersparnis je Kilometer Jahresfahrleistung

  let gleichstand: Gleichstand;
  if (mehrFest <= 0 && spartJeKmImJahr >= 0) gleichstand = { art: 'immer' };
  else if (mehrFest >= 0 && spartJeKmImJahr <= 0) gleichstand = { art: 'nie' };
  else gleichstand = { art: mehrFest > 0 ? 'ab' : 'bis', km: mehrFest / spartJeKmImJahr };

  // Kaufpreis des E-Autos, bei dem beide gleich viel kosten.
  const verlustAnteil = 1 - eauto.restwertProzent / 100;
  const spielraum = festV + (km / 100) * (spritJe100 - stromJe100) - ohneEnergieUndVerlustE;
  const kaufpreisGleichstand = verlustAnteil > 0 && spielraum > 0 ? spielraum / verlustAnteil : null;

  const vorteilEauto = kostenV.gesamt - kostenE.gesamt;
  return {
    kilometerGesamt: km,
    strompreisMittel,
    eauto: kostenE,
    verbrenner: kostenV,
    vorteilEauto,
    vorteilEautoMonat: vorteilEauto / (haltedauer * 12),
    gleichstand,
    kaufpreisGleichstand,
  };
}

/** Ein Satz zum Gleichstand, für Rechner, Kopiertext und Texte der Seite. */
export function gleichstandText(g: Gleichstand): string {
  if (g.art === 'immer') return 'Bei diesen Eingaben ist das E-Auto bei jeder Fahrleistung günstiger.';
  if (g.art === 'nie') return 'Bei diesen Eingaben ist der Verbrenner bei jeder Fahrleistung günstiger.';
  const km = formatZahl(Math.round(g.km));
  if (g.art === 'ab') {
    return g.km > 100_000
      ? `Das E-Auto wäre rechnerisch erst ab ${km} km im Jahr günstiger, also bei keiner üblichen Fahrleistung.`
      : `Das E-Auto ist ab ${km} km im Jahr günstiger.`;
  }
  return `Das E-Auto ist nur bis ${km} km im Jahr günstiger, weil sein Strom je Kilometer mehr kostet als der Sprit.`;
}
