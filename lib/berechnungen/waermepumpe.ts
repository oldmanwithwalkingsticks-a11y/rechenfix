import { BEG_FOERDERUNG_2026 } from './beg-foerderung';
import {
  CO2_JE_KWH, HEIZPREIS, JAZ_GEMESSEN, NUTZUNGSGRAD, VERBRAUCH_BAUJAHR, wartungJahr, WP_ANSCHAFFUNG, type Baujahr,
} from './heizpreise';

export type AlteHeizung = 'gas' | 'oel' | 'elektro' | 'fernwaerme';

export interface WaermepumpeEingabe {
  alteHeizung: AlteHeizung;
  heizkostenBekannt: boolean;
  heizkostenAktuell: number;     // €/Jahr für Gas, Öl, Strom oder Fernwärme, ohne Wartung (wenn bekannt)
  wohnflaeche: number;           // nur für die Schätzung
  baujahr: Baujahr;              // nur für die Schätzung
  preisAlt: number;              // ct/kWh der alten Heizung
  strompreis: number;            // ct/kWh für die Wärmepumpe
  jaz: number;                   // Jahresarbeitszahl
  wartungAlt: number;            // €/Jahr
  wartungWp: number;             // €/Jahr
  anschaffungskosten: number;    // €
  foerderungProzent: number;     // %
  /** Obergrenze der förderfähigen Kosten (BEG: 28.000 € für die 1. Wohneinheit); fehlt sie: keine Grenze */
  foerderfaehigeKostenMax?: number;
  jahre: number;                 // Betrachtungszeitraum
}

export interface WaermepumpeErgebnis {
  verbrauchAlt: number;          // kWh/Jahr der alten Heizung
  waermebedarfKwh: number;       // kWh Wärme/Jahr
  jaz: number;
  stromverbrauchWp: number;      // kWh/Jahr
  energiekostenAlt: number;      // €/Jahr
  stromkostenWp: number;         // €/Jahr
  betriebskostenWp: number;      // €/Jahr (inkl. Wartung)
  betriebskostenAlt: number;     // €/Jahr (inkl. Wartung)
  ersparnisJaehrlich: number;    // €/Jahr
  foerderungEuro: number;
  nettoInvestition: number;
  amortisationJahre: number;     // Infinity wenn keine Ersparnis
  gesamtkostenAlt: number;       // über Betrachtungszeitraum
  gesamtkostenWp: number;        // über Betrachtungszeitraum
  gesamtersparnis: number;
  co2Alt: number;                // kg/Jahr
  co2Wp: number;                 // kg/Jahr
  co2ErsparnisJahr: number;      // kg/Jahr
  co2ErsparnisProzent: number;
  lohntSich: boolean;
}

export const HEIZUNG_LABELS: Record<AlteHeizung, string> = {
  'gas': 'Gas',
  'oel': 'Öl',
  'elektro': 'Elektro (Nachtspeicher)',
  'fernwaerme': 'Fernwärme',
};

/** Energiekosten der alten Heizung im Jahr, mit denen der Rechner startet. Beispielannahme. */
export const STARTKOSTEN_ALT = 2000;

function rund2(n: number): number { return Math.round(n * 100) / 100; }
function rund0(n: number): number { return Math.round(n); }

/**
 * Vergleicht die Wärmepumpe mit dem Weiterbetrieb der alten Heizung bei gleicher Wärme und gleichbleibenden Preisen.
 * Wärme = eingekaufte Energie × Nutzungsgrad der alten Heizung, Strom = Wärme ÷ Jahresarbeitszahl. Bis Welle 242 galt die
 * eingekaufte Energie selbst als Wärme (Kessel ohne Verluste), und bekannte Kosten zählten nur bei Gas.
 * Liefert null, wenn Preis, Kosten, Fläche, Jahresarbeitszahl oder Anschaffung fehlen.
 */
export function berechneWaermepumpe(e: WaermepumpeEingabe): WaermepumpeErgebnis | null {
  if (!(e.preisAlt > 0) || !(e.strompreis > 0) || !(e.jaz > 0) || !(e.jahre > 0)) return null;
  if (!(e.anschaffungskosten > 0) || !(e.wartungAlt >= 0) || !(e.wartungWp >= 0)) return null;
  if (e.heizkostenBekannt ? !(e.heizkostenAktuell > 0) : !(e.wohnflaeche > 0)) return null;

  const nutzungsgrad = NUTZUNGSGRAD[e.alteHeizung];
  // Die Verbräuche nach Baujahr stehen für den Bestand, der meist mit Gas heizt; daraus die Wärme, dann der Verbrauch der eigenen Heizung.
  const verbrauchAlt = e.heizkostenBekannt
    ? e.heizkostenAktuell / (e.preisAlt / 100)
    : (e.wohnflaeche * VERBRAUCH_BAUJAHR[e.baujahr].verbrauch * NUTZUNGSGRAD.gas) / nutzungsgrad;
  const waermebedarf = verbrauchAlt * nutzungsgrad;

  const energiekostenAlt = verbrauchAlt * (e.preisAlt / 100);
  const betriebskostenAlt = energiekostenAlt + e.wartungAlt;

  const stromverbrauchWp = waermebedarf / e.jaz;
  const stromkostenWp = stromverbrauchWp * (e.strompreis / 100);
  const betriebskostenWp = stromkostenWp + e.wartungWp;

  const ersparnisJaehrlich = betriebskostenAlt - betriebskostenWp;

  // W182: Förderquote nur auf die förderfähigen Kosten (BEG-Obergrenze); vorher auf die volle Investition.
  const foerderfaehig = Math.min(e.anschaffungskosten, e.foerderfaehigeKostenMax ?? Infinity);
  const foerderungEuro = foerderfaehig * (Math.min(100, Math.max(0, e.foerderungProzent || 0)) / 100);
  const nettoInvestition = e.anschaffungskosten - foerderungEuro;

  const amortisationJahre = ersparnisJaehrlich > 0
    ? nettoInvestition / ersparnisJaehrlich
    : Infinity;

  const gesamtkostenAlt = betriebskostenAlt * e.jahre;
  const gesamtkostenWp = nettoInvestition + betriebskostenWp * e.jahre;
  const gesamtersparnis = gesamtkostenAlt - gesamtkostenWp;

  const co2Alt = verbrauchAlt * CO2_JE_KWH[e.alteHeizung];
  const co2Wp = stromverbrauchWp * CO2_JE_KWH.waermepumpe;
  const co2ErsparnisJahr = co2Alt - co2Wp;

  return {
    verbrauchAlt: rund0(verbrauchAlt),
    waermebedarfKwh: rund0(waermebedarf),
    jaz: e.jaz,
    stromverbrauchWp: rund0(stromverbrauchWp),
    energiekostenAlt: rund2(energiekostenAlt),
    stromkostenWp: rund2(stromkostenWp),
    betriebskostenWp: rund2(betriebskostenWp),
    betriebskostenAlt: rund2(betriebskostenAlt),
    ersparnisJaehrlich: rund2(ersparnisJaehrlich),
    foerderungEuro: rund2(foerderungEuro),
    nettoInvestition: rund2(nettoInvestition),
    amortisationJahre: isFinite(amortisationJahre) ? rund2(amortisationJahre) : Infinity,
    gesamtkostenAlt: rund2(gesamtkostenAlt),
    gesamtkostenWp: rund2(gesamtkostenWp),
    gesamtersparnis: rund2(gesamtersparnis),
    co2Alt: rund0(co2Alt),
    co2Wp: rund0(co2Wp),
    co2ErsparnisJahr: rund0(co2ErsparnisJahr),
    co2ErsparnisProzent: rund0((co2ErsparnisJahr / co2Alt) * 100),
    lohntSich: gesamtersparnis > 0,
  };
}

/** Preis der alten Heizung, mit dem der Rechner startet. */
export const preisAltVorgabe = (h: AlteHeizung): number => HEIZPREIS[h];

/** Die Eingaben, mit denen der Rechner startet; die Beispiele in lib/rechner-config/wohnen.ts rechnen damit. */
export const waermepumpeStart = (alteHeizung: AlteHeizung = 'gas'): WaermepumpeEingabe => ({
  alteHeizung,
  heizkostenBekannt: true,
  heizkostenAktuell: STARTKOSTEN_ALT,
  wohnflaeche: 120,
  baujahr: 'bis1983',
  preisAlt: preisAltVorgabe(alteHeizung),
  strompreis: HEIZPREIS.waermepumpe,
  jaz: JAZ_GEMESSEN.luft.mittel,
  wartungAlt: wartungJahr(alteHeizung),
  wartungWp: wartungJahr('waermepumpe'),
  anschaffungskosten: WP_ANSCHAFFUNG,
  foerderungProzent: BEG_FOERDERUNG_2026.grundfoerderung,
  foerderfaehigeKostenMax: BEG_FOERDERUNG_2026.maxFoerderfaehigeKosten_einheit1,
  jahre: 20,
});
