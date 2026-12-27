/**
 * SSOT für den Wertverlust von Pkw nach Alter (Wertverlust-Rechner, Autokosten-Rechner, Rechner E-Auto oder Verbrenner).
 *
 * Jahresraten für das 1. bis 5. Jahr, danach ein fester Satz. Durchschnittliche Marktkurven, keine Bewertung eines
 * einzelnen Autos. Abgleich mit den Restwerten der Deutschen Automobil Treuhand für drei Jahre alte Autos mit
 * 60.000 km, in Prozent des Listenneupreises: reine E-Autos 49,5, Benziner 57,9, Diesel 56,7.
 * Stand: 06.11.2026. Quelle: https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/
 *
 *   elektro     0,68 × 0,84 × 0,87 = 49,7 %   (bis 23.12.2026: 0,70 × 0,86 × 0,89 = 53,6 %, das war zu hoch)
 *   verbrenner  0,76 × 0,87 × 0,90 = 59,5 %   (Volumenmodelle; Benziner und Diesel zusammen)
 *   premium     0,80 × 0,89 × 0,91 = 64,8 %   (besonders wertstabile Modelle; bis 26.12.2026 „Premium / SUV“)
 *
 * „premium“ steht für die besten Modelle am Markt, nicht für eine Preisklasse: Die Prognosen von AUTO BILD und JD Power
 * Schwacke nennen nach drei Jahren und 60.000 km 69,5 % (G-Klasse), 65,2 % (Dacia Jogger) und 64,9 % (Porsche 911), für
 * die beste Oberklasse aber 54,5 % und den besten Kleinwagen 61,9 %. Stand: 15.10.2026, jährlich im Oktober.
 * Quelle: https://www.autobild.de/artikel/wertmeister-2026-28853349.html
 *
 * Halbjährlich gegen die DAT halten: Termin `eauto-verbrenner-annahmen` in lib/termine.ts. Ändern sich Raten, die Texte
 * des wertverlust-auto-rechner in lib/rechner-config/auto.ts nachziehen (dort stehen Beispiele mit festen Zahlen) und den
 * Social-Text des autokosten-rechner in lib/social/captions.json (scripts/verify-autokosten.ts vergleicht ihn).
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

/**
 * Anteil des heutigen Werts, der nach weiteren `jahre` Jahren übrig ist, wenn das Auto heute `alter` Jahre alt ist.
 * Angebrochene Jahre zählen anteilig (halbes Jahr = Wurzel aus dem Jahresfaktor).
 */
export function restwertFaktorAbAlter(alter: number, jahre: number, typ: WertverlustTyp): number {
  const start = Math.max(0, alter);
  const ende = start + Math.max(0, jahre);
  const stufen = WERTVERLUST_RATEN[typ].length;
  let faktor = 1;
  for (let i = 0; i < stufen; i++) {
    const anteil = Math.min(ende, i + 1) - Math.max(start, i);
    if (anteil > 0) faktor *= (1 - WERTVERLUST_RATEN[typ][i]) ** anteil;
  }
  const spaeter = ende - Math.max(start, stufen);
  return spaeter > 0 ? faktor * (1 - WERTVERLUST_RATE_AB_JAHR_6[typ]) ** spaeter : faktor;
}

/** Anteil des Neupreises, der nach `jahre` Jahren übrig ist (1 = Neuwagen). */
export function restwertFaktor(jahre: number, typ: WertverlustTyp): number {
  return restwertFaktorAbAlter(0, jahre, typ);
}
