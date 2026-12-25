import { getStrompreis } from './strompreis';
import { gleicheWaerme, HEIZPREIS, VERBRAUCH_GAS } from './heizpreise';

export type Energietraeger = 'gas' | 'oel' | 'fernwaerme' | 'waermepumpe' | 'pellets';

export interface HeizkostenEingabe {
  wohnflaeche: number;
  energietraeger: Energietraeger;
  verbrauchProQm: number;  // kWh/m²/Jahr
  preisProKwh: number;     // Cent/kWh
}

export interface HeizkostenErgebnis {
  verbrauchGesamt: number;
  kostenJahr: number;
  kostenMonat: number;
  kostenProQm: number;
}

/**
 * Vorgaben des Rechners. Preise und Nutzungsgrade kommen aus heizpreise.ts, der Wärmepumpen-Tarif aus strompreis.ts. Der
 * Verbrauch ist für Gas angesetzt (VERBRAUCH_GAS); die übrigen Werte liefern dieselbe Wärme, sonst vergleicht der Rechner
 * verschiedene Häuser. Bis Welle 242 standen hier fünf Verbräuche ohne Quelle.
 */
const DEFAULTS: Record<Energietraeger, { verbrauch: number; preis: number; label: string }> = {
  gas: { verbrauch: VERBRAUCH_GAS, preis: HEIZPREIS.gas, label: 'Erdgas' },
  oel: { verbrauch: gleicheWaerme(VERBRAUCH_GAS, 'gas', 'oel'), preis: HEIZPREIS.oel, label: 'Heizöl' },
  fernwaerme: { verbrauch: gleicheWaerme(VERBRAUCH_GAS, 'gas', 'fernwaerme'), preis: HEIZPREIS.fernwaerme, label: 'Fernwärme' },
  waermepumpe: { verbrauch: gleicheWaerme(VERBRAUCH_GAS, 'gas', 'waermepumpe'), preis: getStrompreis('waermepumpen_tarif'), label: 'Wärmepumpe (Strom)' },
  pellets: { verbrauch: gleicheWaerme(VERBRAUCH_GAS, 'gas', 'pellets'), preis: HEIZPREIS.pellets, label: 'Holzpellets' },
};

export function getEnergietraegerDefaults(e: Energietraeger) { return DEFAULTS[e]; }
export function getAlleEnergietraeger() {
  return Object.entries(DEFAULTS).map(([key, val]) => ({ key: key as Energietraeger, ...val }));
}

export function berechneHeizkosten(eingabe: HeizkostenEingabe): HeizkostenErgebnis | null {
  const { wohnflaeche, verbrauchProQm, preisProKwh } = eingabe;
  if (!(wohnflaeche > 0) || !(verbrauchProQm >= 0) || !(preisProKwh >= 0)) return null;

  const verbrauchGesamt = wohnflaeche * verbrauchProQm;
  const kostenJahr = verbrauchGesamt * (preisProKwh / 100);
  const kostenMonat = kostenJahr / 12;
  const kostenProQm = kostenJahr / wohnflaeche;

  return {
    verbrauchGesamt: Math.round(verbrauchGesamt),
    kostenJahr: Math.round(kostenJahr * 100) / 100,
    kostenMonat: Math.round(kostenMonat * 100) / 100,
    kostenProQm: Math.round(kostenProQm * 100) / 100,
  };
}

export interface HeizvergleichZeile { key: Energietraeger; label: string; verbrauchProQm: number; preisProKwh: number; kostenJahr: number }

/** Alle Energieträger bei gleicher Wärme: Der eingegebene Verbrauch wird über die Nutzungsgrade umgerechnet. */
export function vergleicheHeizkosten(
  wohnflaeche: number, verbrauchProQm: number, traeger: Energietraeger, preise: Partial<Record<Energietraeger, number>> = {},
): HeizvergleichZeile[] {
  return getAlleEnergietraeger().map(({ key, label, preis }) => {
    const verbrauch = gleicheWaerme(verbrauchProQm, traeger, key);
    const preisProKwh = preise[key] ?? preis;
    const r = berechneHeizkosten({ wohnflaeche, energietraeger: key, verbrauchProQm: verbrauch, preisProKwh });
    return { key, label, verbrauchProQm: verbrauch, preisProKwh, kostenJahr: r?.kostenJahr ?? 0 };
  });
}
