import { SPRITPREISE_REFERENZ } from './spritpreise-parameter';
import { STROMPREIS_2026 } from './strompreis';
import { restwertFaktorAbAlter, type WertverlustTyp } from './wertverlust-auto';

export type Antriebsart = 'benzin' | 'diesel' | 'elektro' | 'hybrid';
export type FinanzierungsModus = 'bar' | 'finanziert';

export interface AutokostenEingabe {
  kaufpreis: number;
  fahrzeugAlter: number;
  haltedauer: number;
  finanzierung: FinanzierungsModus;
  monatlicheRate: number;
  versicherungMonat: number;
  kfzSteuerJahr: number;
  fahrleistungJahr: number;
  verbrauch: number;
  antrieb: Antriebsart;
  kraftstoffpreis: number;
  wartungJahr: number;
  reifenJahr: number;
  tuevZweiJahre: number;
  parkkostenMonat: number;
  waschanlagePflegeMonat: number;
}

export interface KostenBlock {
  label: string;
  monat: number;
  jahr: number;
  anteilProzent: number;
  farbe: string;
}

export interface StreckenKosten {
  label: string;
  km: number;
  kosten: number;
  hinweis?: string;
}

export interface AutokostenErgebnis {
  // Hauptergebnisse
  gesamtMonat: number;
  gesamtJahr: number;
  kostenProKm: number;
  kostenProTag: number;

  // Wertverlust
  restwert: number;
  gesamtWertverlust: number;
  wertverlustJahr: number;
  wertverlustMonat: number;

  // Einzelposten (Jahr)
  kraftstoffJahr: number;
  kraftstoffVerbrauchJahr: number;   // Liter oder kWh pro Jahr
  kraftstoffProKm: number;           // reine Spritkosten pro km
  versicherungJahr: number;
  steuerJahr: number;
  wartungGesamtJahr: number;
  sonstigeJahr: number;

  // Aufschlüsselung
  kostenBloecke: KostenBlock[];

  // Streckenkosten
  streckenKosten: StreckenKosten[];

  // Finanzierung
  istFinanziert: boolean;
  finanzierungJahr: number;

  // Vergleich
  vergleichText: string;
  vergleichProzent: number;
}

/** Kurve für den Wertverlust: E-Autos eine eigene, Benziner, Diesel und Hybride die der Verbrenner. */
export function wertverlustTyp(antrieb: Antriebsart): WertverlustTyp {
  return antrieb === 'elektro' ? 'elektro' : 'verbrenner';
}

// W182: Benzin, Diesel und Hybrid aus der Spritpreis-SSOT (ADAC-Bundesschnitt). Vorher fest 1,75 / 1,65 €;
// weil der Rechner diese Werte beim ersten Rendern per useEffect setzt, überschrieben sie den SSOT-Startwert.
export const STANDARD_PREISE: Record<Antriebsart, number> = {
  benzin: SPRITPREISE_REFERENZ.superE10,
  diesel: SPRITPREISE_REFERENZ.diesel,
  // Haushaltsstrom aus der Strompreis-SSOT; vorher fest 0,35 €, während der Text 0,37 € nannte.
  elektro: STROMPREIS_2026.durchschnitt_bdew / 100,
  hybrid: SPRITPREISE_REFERENZ.superE10,
};

export const ANTRIEB_EINHEITEN: Record<Antriebsart, string> = {
  benzin: '€/l',
  diesel: '€/l',
  elektro: '€/kWh',
  hybrid: '€/l',
};

export const VERBRAUCH_EINHEITEN: Record<Antriebsart, string> = {
  benzin: 'l/100 km',
  diesel: 'l/100 km',
  elektro: 'kWh/100 km',
  hybrid: 'l/100 km',
};

const FARBEN = [
  '#6366f1', // Wertverlust - Indigo
  '#f59e0b', // Kraftstoff - Amber
  '#3b82f6', // Versicherung - Blue
  '#ef4444', // Steuer - Red
  '#10b981', // Wartung - Emerald
  '#8b5cf6', // TÜV - Violet
  '#ec4899', // Parken/Pflege - Pink
];

function rund2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Restwert in vollen Euro nach der gemeinsamen Kurve in wertverlust-auto.ts, ab dem heutigen Alter des Autos. */
function berechneRestwert(kaufpreis: number, fahrzeugAlter: number, haltedauer: number, antrieb: Antriebsart): number {
  return Math.max(0, Math.round(kaufpreis * restwertFaktorAbAlter(fahrzeugAlter, haltedauer, wertverlustTyp(antrieb))));
}

export function berechneAutokosten(eingabe: AutokostenEingabe): AutokostenErgebnis | null {
  const {
    kaufpreis, fahrzeugAlter, haltedauer, finanzierung, monatlicheRate,
    versicherungMonat, kfzSteuerJahr, fahrleistungJahr, verbrauch,
    antrieb, kraftstoffpreis, wartungJahr, reifenJahr, tuevZweiJahre,
    parkkostenMonat, waschanlagePflegeMonat,
  } = eingabe;

  if (kaufpreis <= 0 || haltedauer <= 0 || fahrleistungJahr <= 0) return null;

  // === WERTVERLUST ===
  const restwert = berechneRestwert(kaufpreis, fahrzeugAlter, haltedauer, antrieb);
  const gesamtWertverlust = kaufpreis - restwert;
  const wertverlustJahr = rund2(gesamtWertverlust / haltedauer);
  const wertverlustMonat = rund2(wertverlustJahr / 12);

  // === KRAFTSTOFF ===
  const kraftstoffVerbrauchJahr = rund2((fahrleistungJahr / 100) * verbrauch); // Liter oder kWh
  const kraftstoffJahr = rund2(kraftstoffVerbrauchJahr * kraftstoffpreis);
  const kraftstoffProKm = rund2(kraftstoffJahr / fahrleistungJahr * 100) / 100;

  // === VERSICHERUNG ===
  const versicherungJahr = rund2(versicherungMonat * 12);

  // === STEUER ===
  const steuerJahr = kfzSteuerJahr;

  // === WARTUNG & VERSCHLEISS ===
  const tuevJahr = rund2(tuevZweiJahre / 2);
  const wartungGesamtJahr = rund2(wartungJahr + reifenJahr + tuevJahr);

  // === SONSTIGE ===
  const sonstigeJahr = rund2((parkkostenMonat + waschanlagePflegeMonat) * 12);

  // === FINANZIERUNG ===
  const istFinanziert = finanzierung === 'finanziert';
  const finanzierungJahr = istFinanziert ? rund2(monatlicheRate * 12) : 0;

  // === GESAMTKOSTEN ===
  // Bei Finanzierung: Rate statt Wertverlust als monatliche Belastung
  const kostenOhneAnschaffung = kraftstoffJahr + versicherungJahr + steuerJahr + wartungGesamtJahr + sonstigeJahr;
  const gesamtJahr = rund2(
    (istFinanziert ? finanzierungJahr : wertverlustJahr) + kostenOhneAnschaffung
  );
  const gesamtMonat = rund2(gesamtJahr / 12);
  const kostenProKm = rund2(gesamtJahr / fahrleistungJahr * 100) / 100;
  const kostenProTag = rund2(gesamtJahr / 365);

  // === KOSTENBLÖCKE ===
  const bloeckeRoh: { label: string; jahr: number; farbe: string }[] = [];

  if (istFinanziert) {
    bloeckeRoh.push({ label: 'Finanzierungsrate', jahr: finanzierungJahr, farbe: FARBEN[0] });
  } else {
    bloeckeRoh.push({ label: 'Wertverlust', jahr: wertverlustJahr, farbe: FARBEN[0] });
  }
  bloeckeRoh.push({ label: 'Kraftstoff', jahr: kraftstoffJahr, farbe: FARBEN[1] });
  bloeckeRoh.push({ label: 'Versicherung', jahr: versicherungJahr, farbe: FARBEN[2] });
  bloeckeRoh.push({ label: 'Kfz-Steuer', jahr: steuerJahr, farbe: FARBEN[3] });
  bloeckeRoh.push({ label: 'Wartung & Reifen', jahr: rund2(wartungJahr + reifenJahr), farbe: FARBEN[4] });
  if (tuevJahr > 0) {
    bloeckeRoh.push({ label: 'TÜV / HU+AU', jahr: tuevJahr, farbe: FARBEN[5] });
  }
  if (sonstigeJahr > 0) {
    bloeckeRoh.push({ label: 'Parken & Pflege', jahr: sonstigeJahr, farbe: FARBEN[6] });
  }

  const kostenBloecke: KostenBlock[] = bloeckeRoh.map(b => ({
    label: b.label,
    monat: rund2(b.jahr / 12),
    jahr: b.jahr,
    anteilProzent: gesamtJahr > 0 ? rund2((b.jahr / gesamtJahr) * 100) : 0,
    farbe: b.farbe,
  }));

  // === STRECKENKOSTEN (nur Spritkosten, keine Fixkosten) ===
  const streckenKosten: StreckenKosten[] = [
    {
      label: 'Weg zur Arbeit (20 km einfach)',
      km: 40,
      kosten: rund2(40 * kraftstoffProKm),
      hinweis: 'pro Tag (Hin + Zurück)',
    },
    {
      label: 'Wochenendausflug',
      km: 100,
      kosten: rund2(100 * kraftstoffProKm),
    },
    {
      label: 'Urlaub',
      km: 800,
      kosten: rund2(800 * kraftstoffProKm),
    },
  ];

  // === VERGLEICH ===
  const durchschnitt = 500; // ca. 500 €/Monat Durchschnitt in Deutschland
  const vergleichProzent = rund2(((gesamtMonat - durchschnitt) / durchschnitt) * 100);
  let vergleichText: string;
  if (Math.abs(vergleichProzent) < 5) {
    vergleichText = 'Ihre Kosten liegen im deutschen Durchschnitt (ca. 400–600 €/Monat).';
  } else if (vergleichProzent > 0) {
    vergleichText = `Ihre Kosten liegen ca. ${Math.abs(Math.round(vergleichProzent))}% über dem Durchschnitt (ca. 400–600 €/Monat).`;
  } else {
    vergleichText = `Ihre Kosten liegen ca. ${Math.abs(Math.round(vergleichProzent))}% unter dem Durchschnitt (ca. 400–600 €/Monat).`;
  }

  return {
    gesamtMonat, gesamtJahr, kostenProKm, kostenProTag,
    restwert, gesamtWertverlust, wertverlustJahr, wertverlustMonat,
    kraftstoffJahr, kraftstoffVerbrauchJahr, kraftstoffProKm, versicherungJahr, steuerJahr, wartungGesamtJahr, sonstigeJahr,
    kostenBloecke, streckenKosten,
    istFinanziert, finanzierungJahr,
    vergleichText, vergleichProzent,
  };
}
