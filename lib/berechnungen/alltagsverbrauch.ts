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

/**
 * Was einzelne Dinge beim Verbrauch ausmachen, gelesen am 27.12.2026. Konsumiert vom spritkosten-rechner (Texte, Spartipp).
 * Bis 26.12.2026 standen dort Spannen ohne Quelle, und eine Dachbox kostete „1–2 L“, ein Heckträger „weniger als die Dachbox“.
 *
 * - fahrweise, klima, zuladung, hochschalten: ADAC, 05.05.2026. „Bis zu 20 %“ gilt für alle Spartipps zusammen.
 * - reifen05bar, tempo100, kaltstartLiter: Umweltbundesamt, 22.04.2026
 * - dachbox: ADAC, 08.02.2022, bei 130 km/h im Schnitt aller getesteten Boxen
 * - radtraeger: ADAC, 22.08.2024, bei 130 km/h; auf der Anhängerkupplung ist es der höchste gemessene Wert
 * - wohnwagen: promobil, 18.12.2022, Schnitt der Zugwagentests 2020 bis 2022
 * - flotte: Kraftfahrt-Bundesamt laut Autohaus, Durchschnitt aller Pkw im Jahr 2023
 */
export const VERBRAUCH_EINFLUSS = {
  fahrweise: 20, // %, höchstens
  klima: [0.3, 1.5], // L/100 km
  zuladung100kg: 0.3, // L/100 km, höchstens
  hochschalten: 2000, // U/min
  reifen05bar: 5, // %
  tempo100: 15, // % weniger als bei 120 km/h
  kaltstartLiter: 30, // L/100 km direkt nach dem Start
  dachbox: { prozent: 18, liter: 1 },
  radtraeger: { kupplung: 6.3, dach: 34.2, heckklappe: 44.3 }, // %
  wohnwagen: { benzin: 60, diesel: 49 }, // %
  flotte: { benzin: 7.7, diesel: 7.0, jahr: 2023 }, // L/100 km
} as const;

/**
 * Autobahntankstellen gegen Tankstellen abseits der Autobahn, Cent je Liter: im Schnitt 33, je nach Bundesland 17 bis 43.
 * ADAC, Erhebung vom 6. bis 19.04.2026, veröffentlicht am 07.07.2026. PFLEGE: jährlich, Termin `autobahn-spritpreise`.
 */
export const AUTOBAHN_AUFSCHLAG = { schnitt: 33, von: 17, bis: 43, erhebung: 'April 2026' } as const;

export const VERBRAUCH_QUELLEN = [
  { titel: 'ADAC: Sprit sparen, Tipps zum Verbrauch', url: 'https://www.adac.de/verkehr/tanken-kraftstoff-antrieb/tipps-zum-tanken/sprit-sparen-tipps/', hinweis: 'Bis zu 20 % weniger Verbrauch, Klimaanlage 0,3 bis 1,5 L/100 km, 100 kg Zuladung bis 0,3 L (05.05.2026)' },
  { titel: 'Umweltbundesamt: Sprit sparen', url: 'https://www.umweltbundesamt.de/sprit-sparen', hinweis: 'Reifendruck, Tempo und Verbrauch direkt nach dem Start (22.04.2026)' },
  { titel: 'ADAC: Autobahntankstellen im Schnitt um 33 Cent je Liter teurer', url: 'https://presse.adac.de/meldungen/adac-ev/verkehr/autobahntankstellen-im-schnitt-um-33-cent-je-liter-teurer.html', hinweis: 'Erhebung vom 6. bis 19. April 2026, veröffentlicht am 07.07.2026' },
  { titel: 'ADAC: Fahren mit Dachbox', url: 'https://presse.adac.de/meldungen/adac-ev/technik/fahren-mit-dachbox.html', hinweis: 'Mehrverbrauch bei 130 km/h, im Schnitt 18 % oder rund 1 L/100 km (08.02.2022)' },
  { titel: 'ADAC: Fahrradträger im Vergleich', url: 'https://www.adac.de/rund-ums-fahrzeug/ausstattung-technik-zubehoer/zubehoer/fahrradtraeger/', hinweis: 'Mehrverbrauch bei 130 km/h je nach Art des Trägers (22.08.2024)' },
  { titel: 'promobil: Verbrauch mit Wohnwagen', url: 'https://www.promobil.de/wohnwagen/zugwagen/verbrauchsanalyse-benzin-diesel-elektro/', hinweis: 'Zugwagentests 2020 bis 2022: Diesel 49 %, Benziner 60 % mehr (18.12.2022)' },
  { titel: 'Autohaus: Durchschnittsverbrauch aller Pkw', url: 'https://www.autohaus.de/nachrichten/autohersteller/durchschnittsverbrauch-autos-seit-jahren-kaum-sparsamer-3619950', hinweis: 'Zahlen des Kraftfahrt-Bundesamts für 2023: Benziner 7,7, Diesel 7,0 L/100 km' },
];
