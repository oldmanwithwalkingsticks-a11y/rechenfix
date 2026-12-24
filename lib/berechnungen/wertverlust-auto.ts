/**
 * SSOT für den Wertverlust von Pkw nach Alter (Wertverlust-Rechner, Rechner E-Auto oder Verbrenner).
 *
 * Jahresraten für das 1. bis 5. Jahr, danach ein fester Satz. Durchschnittliche Marktkurven, keine Bewertung eines
 * einzelnen Autos. Abgleich mit den Restwerten der Deutschen Automobil Treuhand für drei Jahre alte Autos mit
 * 60.000 km, in Prozent des Listenneupreises: reine E-Autos 49,5, Benziner 57,9, Diesel 56,7.
 * Stand: 06.11.2026. Quelle: https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/
 *
 *   elektro     0,68 × 0,84 × 0,87 = 49,7 %   (bis 23.12.2026: 0,70 × 0,86 × 0,89 = 53,6 %, das war zu hoch)
 *   verbrenner  0,76 × 0,87 × 0,90 = 59,5 %   (Volumenmodelle; Benziner und Diesel zusammen)
 *   premium     0,80 × 0,89 × 0,91 = 64,8 %   (wertstabile Modelle)
 *
 * Halbjährlich gegen die DAT halten: Termin `eauto-verbrenner-annahmen` in lib/termine.ts. Ändern sich Raten, die Texte
 * des wertverlust-auto-rechner in lib/rechner-config/auto.ts nachziehen (dort stehen Beispiele mit festen Zahlen).
 */

export type WertverlustTyp = 'verbrenner' | 'premium' | 'elektro';

export const WERTVERLUST_RATEN: Record<WertverlustTyp, readonly number[]> = {
  verbrenner: [0.24, 0.13, 0.10, 0.09, 0.08],
  premium: [0.20, 0.11, 0.09, 0.08, 0.07],
  elektro: [0.32, 0.16, 0.13, 0.10, 0.09],
};

/** Jahresrate ab dem 6. Jahr. */
export const WERTVERLUST_RATE_AB_JAHR_6: Record<WertverlustTyp, number> = {
  verbrenner: 0.07,
  premium: 0.06,
  elektro: 0.08,
};

/** Wertverlustrate im Jahr `index + 1`. */
export function wertverlustRate(index: number, typ: WertverlustTyp): number {
  return index < WERTVERLUST_RATEN[typ].length ? WERTVERLUST_RATEN[typ][index] : WERTVERLUST_RATE_AB_JAHR_6[typ];
}

/** Anteil des Neupreises, der nach `jahre` vollen Jahren übrig ist (1 = Neuwagen). */
export function restwertFaktor(jahre: number, typ: WertverlustTyp): number {
  let faktor = 1;
  for (let i = 0; i < jahre; i++) faktor *= 1 - wertverlustRate(i, typ);
  return faktor;
}
