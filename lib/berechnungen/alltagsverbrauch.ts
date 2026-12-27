/**
 * Wie viel mehr Verbrenner im Alltag verbrauchen, als der Hersteller nach WLTP angibt. Mittelwerte der EU-Kommission aus
 * den Verbrauchsmessern in den Fahrzeugen, Erstzulassung 2022: Benziner +21,1 %, Diesel +17,1 %. Stand: 26.07.2024, die
 * neueste Veröffentlichung der Kommission (geprüft am 27.12.2026). Das ICCT kommt für Verbrenner und Hybride der
 * Zulassung 2023 auf 19 % (02.06.2026).
 * Bis zur Fassung vom 26.12.2026 standen auf den Seiten „meist nah am Normwert“, „15–25 %“ und „20–30 %“ nebeneinander.
 */
export const ALLTAG_MEHRVERBRAUCH = { benzin: 21.1, diesel: 17.1, zulassung: 2022 };

export const ALLTAG_QUELLE = {
  titel: 'EU-Kommission: Verbrauch von Pkw im Alltag',
  url: 'https://climate.ec.europa.eu/news-other-reads/news/publication-real-world-co2-emissions-and-fuel-consumption-cars-and-vans-collected-2022-2024-07-26_en',
  hinweis: 'Messwerte aus den Fahrzeugen, Zulassung 2022: im Schnitt 21,1 % (Benziner) und 17,1 % (Diesel) mehr als nach WLTP (26.07.2024)',
};

/** Verbrauch im Alltag aus der Herstellerangabe. */
export function alltagsverbrauch(angabe: number, art: 'benzin' | 'diesel'): number {
  return angabe * (1 + ALLTAG_MEHRVERBRAUCH[art] / 100);
}

/** So viel Prozent Reichweite kostet der Mehrverbrauch: 1 − 1 ÷ 1,211. */
export function reichweitenverlust(art: 'benzin' | 'diesel'): number {
  return (1 - 1 / (1 + ALLTAG_MEHRVERBRAUCH[art] / 100)) * 100;
}
