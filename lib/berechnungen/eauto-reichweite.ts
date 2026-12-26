/**
 * Reale Reichweite eines E-Autos aus dem WLTP-Wert. Die Faktoren wirken auf die Reichweite und multiplizieren sich;
 * der Verbrauch steigt im selben Verhältnis (WLTP-Verbrauch ÷ Faktor). Seit 26.12.2026 hier statt in der Komponente, damit
 * die Texte (lib/rechner-config/auto.ts) dieselben Werte nennen: Dort stand für die Autobahn „25 Prozent über Stadtwert“,
 * die Faktoren ergeben 50.
 */
export type Fahrprofil = 'stadt' | 'gemischt' | 'autobahn';
export type TempBereich = 'unter0' | '0bis10' | '10bis25' | 'ueber25';

export const FAHRPROFIL_FAKTOR: Record<Fahrprofil, number> = {
  stadt: 1.05,
  gemischt: 0.85,
  autobahn: 0.70,
};

export const TEMP_FAKTOR: Record<TempBereich, number> = {
  unter0: 0.70,
  '0bis10': 0.85,
  '10bis25': 1.00,
  ueber25: 0.90,
};

/** Heizung oder Klimaanlage eingeschaltet. */
export const KLIMA_FAKTOR = 0.90;

/**
 * Fahrstil-Faktoren (Divisor-Logik analog FAHRPROFIL_FAKTOR).
 * Quellen: ADAC E-Auto-Reichweiten-Tests, AutoScout24-
 * Reichweiten-Doku, enivio Reichweitenrechner.
 * Stichtag: 26.05.2026.
 *
 * sparsam:   vorausschauend, konsequente Rekuperation
 *            → ~12 % weniger Verbrauch → Divisor 1/0,88 ≈ 1,14
 * normal:    Referenz
 * sportlich: häufige Beschleunigung, späte Bremsmanöver
 *            → ~15 % mehr Verbrauch → Divisor 1/1,15 ≈ 0,87
 */
export const FAHRSTIL_FAKTOR = {
  sparsam: 1.14,
  normal: 1.00,
  sportlich: 0.87,
} as const;

export type Fahrstil = keyof typeof FAHRSTIL_FAKTOR;

export interface EautoReichweiteEingabe {
  akku: number;       // kWh
  wltp: number;       // km
  profil: Fahrprofil;
  temp: TempBereich;
  klima: boolean;
  fahrstil: Fahrstil;
  strompreis: number; // ct/kWh
}

export function berechneEautoReichweite(e: EautoReichweiteEingabe) {
  if (e.akku <= 0 || e.wltp <= 0) return null;
  const wltpVerbrauch = (e.akku / e.wltp) * 100; // kWh/100km WLTP
  const gesamtFaktor =
      FAHRPROFIL_FAKTOR[e.profil]
    * TEMP_FAKTOR[e.temp]
    * (e.klima ? KLIMA_FAKTOR : 1.00)
    * FAHRSTIL_FAKTOR[e.fahrstil];
  const realVerbrauch = wltpVerbrauch / gesamtFaktor;
  const realReichweite = (e.akku / realVerbrauch) * 100;
  const verlust = e.wltp - realReichweite;
  return {
    gesamtFaktor,
    wltpVerbrauch,
    realVerbrauch,
    realReichweite,
    ladekosten100: (realVerbrauch * e.strompreis) / 100,
    ladekostenVoll: (e.akku * e.strompreis) / 100,
    verlust,
    verlustProzent: (verlust / e.wltp) * 100,
  };
}
