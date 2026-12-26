'use client';

import { useState, useMemo } from 'react';
import { formatEingabe, parseDeutscheZahl } from '@/lib/zahlenformat';
import { getStrompreis } from '@/lib/berechnungen/strompreis';
import { LADEPREISE } from '@/lib/berechnungen/ladepreise-parameter';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

const STROMPREIS_DEFAULT = String(getStrompreis('neukunden_festpreis'));

type Fahrprofil = 'stadt' | 'gemischt' | 'autobahn';
type TempBereich = 'unter0' | '0bis10' | '10bis25' | 'ueber25';

const FAHRPROFIL_FAKTOR: Record<Fahrprofil, number> = {
  stadt: 1.05,
  gemischt: 0.85,
  autobahn: 0.70,
};

const TEMP_FAKTOR: Record<TempBereich, number> = {
  unter0: 0.70,
  '0bis10': 0.85,
  '10bis25': 1.00,
  ueber25: 0.90,
};

const TEMP_LABEL: Record<TempBereich, string> = {
  unter0: 'Unter 0 °C',
  '0bis10': '0 – 10 °C',
  '10bis25': '10 – 25 °C',
  ueber25: 'Über 25 °C (mit Klima)',
};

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
const FAHRSTIL_FAKTOR = {
  sparsam: 1.14,
  normal: 1.00,
  sportlich: 0.87,
} as const;

type Fahrstil = keyof typeof FAHRSTIL_FAKTOR;

export default function ReichweitenRechner() {
  const [akku, setAkku] = useState('60');
  const [wltp, setWltp] = useState('400');
  const [profil, setProfil] = useState<Fahrprofil>('gemischt');
  const [temp, setTemp] = useState<TempBereich>('10bis25');
  const [klima, setKlima] = useState(false);
  const [fahrstil, setFahrstil] = useState<Fahrstil>('normal');
  const [strompreis, setStrompreis] = useState(STROMPREIS_DEFAULT);

  const nAkku = parseDeutscheZahl(akku);
  const nWltp = parseDeutscheZahl(wltp);
  const nPreis = parseDeutscheZahl(strompreis);

  const ergebnis = useMemo(() => {
    if (nAkku <= 0 || nWltp <= 0) {
      return null;
    }
    const wltpVerbrauch = (nAkku / nWltp) * 100; // kWh/100km WLTP
    const gesamtFaktor =
        FAHRPROFIL_FAKTOR[profil]
      * TEMP_FAKTOR[temp]
      * (klima ? 0.90 : 1.00)
      * FAHRSTIL_FAKTOR[fahrstil];
    const realVerbrauch = wltpVerbrauch / gesamtFaktor;
    const realReichweite = (nAkku / realVerbrauch) * 100;
    const ladekosten100 = (realVerbrauch * nPreis) / 100;
    const ladekostenVoll = (nAkku * nPreis) / 100;
    const verlust = nWltp - realReichweite;
    const verlustProzent = (verlust / nWltp) * 100;
    return {
      wltpVerbrauch,
      realVerbrauch,
      realReichweite,
      ladekosten100,
      ladekostenVoll,
      verlust,
      verlustProzent,
    };
  }, [nAkku, nWltp, profil, temp, klima, fahrstil, nPreis]);

  const fmt = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt0 = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  const fehlend = fehlendeFelder(
    ['Akkukapazität', akku, '>0'],
    ['WLTP-Reichweite', wltp, '>0'],
    ['Strompreis', strompreis],
  );

  return (
    <div>
      {/* Akku */}
      <div className="mb-5">
        <label htmlFor="reichweiten-akkukapazitaet" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Akkukapazität</label>
        <NummerEingabe id="reichweiten-akkukapazitaet" value={akku} onChange={setAkku} placeholder="60" einheit="kWh" />
        <div className="flex flex-wrap gap-2 mt-2">
          {['40', '60', '77', '100'].map(v => (
            <button type="button" aria-pressed={akku === v}
              key={v}
              onClick={() => setAkku(v)}
              className={`px-3 py-1.5 text-xs rounded-lg ${akku === v ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
            >
              {v} kWh
            </button>
          ))}
        </div>
      </div>

      {/* WLTP */}
      <div className="mb-5">
        <label htmlFor="reichweiten-wltp-reichweite" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">WLTP-Reichweite (Herstellerangabe)</label>
        <NummerEingabe id="reichweiten-wltp-reichweite" value={wltp} onChange={setWltp} placeholder="400" einheit="km" />
      </div>

      {/* Fahrprofil */}
      <div className="mb-5">
        <RadioToggleGroup
          name="reichweite-profil"
          legend="Fahrprofil"
          options={[
            { value: 'stadt', label: 'Stadt' },
            { value: 'gemischt', label: 'Gemischt' },
            { value: 'autobahn', label: 'Autobahn' },
          ]}
          value={profil}
          onChange={(v) => setProfil(v as Fahrprofil)}
          columns={3}
        />
      </div>

      {/* Temperatur */}
      <div className="mb-5">
        <label htmlFor="reichweiten-select-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Außentemperatur</label>
        <select id="reichweiten-select-1"
          value={temp}
          onChange={e => setTemp(e.target.value as TempBereich)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
        >
          {(Object.keys(TEMP_LABEL) as TempBereich[]).map(k => (
            <option key={k} value={k}>{TEMP_LABEL[k]}</option>
          ))}
        </select>
      </div>

      {/* Klima */}
      <div className="mb-5">
        <RadioToggleGroup
          name="reichweite-klima"
          legend="Heizung / Klimaanlage"
          options={[
            { value: 'aus', label: 'Aus' },
            { value: 'an', label: 'An (−10 %)' },
          ]}
          value={klima ? 'an' : 'aus'}
          onChange={(v) => setKlima(v === 'an')}
        />
      </div>

      {/* Fahrstil (W16.0-rev2) */}
      <div className="mb-5">
        <RadioToggleGroup
          name="reichweite-fahrstil"
          legend="Fahrstil"
          options={[
            { value: 'sparsam', label: 'Sparsam' },
            { value: 'normal', label: 'Normal' },
            { value: 'sportlich', label: 'Sportlich' },
          ]}
          value={fahrstil}
          onChange={(v) => setFahrstil(v as Fahrstil)}
          columns={3}
        />
      </div>

      {/* Strompreis */}
      <div className="mb-6">
        <label htmlFor="reichweiten-strompreis" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Strompreis</label>
        <NummerEingabe id="reichweiten-strompreis" value={strompreis} onChange={setStrompreis} placeholder={STROMPREIS_DEFAULT} einheit="ct/kWh" />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Neuer Haushaltsstrom-Vertrag ≈ {getStrompreis('neukunden_festpreis')} ct, Durchschnitt aller Tarife ≈ {getStrompreis('durchschnitt_bdew')} ct, öffentlich AC ≈ {Math.round(LADEPREISE.oeffentlichAC * 100)} ct, DC-Schnelllader ≈ {Math.round(LADEPREISE.dcSchnell * 100)} ct.</p>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {ergebnis && (
        <>
          {/* Ergebnis */}
          <div className="result-box mb-6" style={{ background: 'linear-gradient(135deg, #0ea5e9, #3b82f6)' }}>
            <p className="text-white/90 text-sm mb-1">Reale Reichweite</p>
            <p className="text-5xl font-bold">{fmt0(ergebnis.realReichweite)} km</p>
            <p className="text-white/90 text-sm mt-2">
              {fmt0(ergebnis.verlust)} km weniger als WLTP ({fmt0(ergebnis.verlustProzent)} % Abschlag)
            </p>
          </div>

          {/* Aufschlüsselung */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Details</h2>
            <table className="w-full text-sm">
              <tbody>
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">WLTP-Verbrauch</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.wltpVerbrauch)} kWh/100 km</td>
                </tr>
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">Realer Verbrauch</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.realVerbrauch)} kWh/100 km</td>
                </tr>
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">Ladekosten pro 100 km</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.ladekosten100)} €</td>
                </tr>
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">Volle Ladung ({formatEingabe(nAkku)} kWh)</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.ladekostenVoll)} €</td>
                </tr>
                <tr className="border-t-2 border-primary-200 dark:border-primary-500/40 font-bold">
                  <td className="py-2 text-primary-700 dark:text-primary-300">WLTP vs. Real</td>
                  <td className="py-2 text-right text-primary-700 dark:text-primary-300 tabular-nums">{formatEingabe(nWltp)} km → {fmt0(ergebnis.realReichweite)} km</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      <CrossLink href="/auto/autokosten-rechner" emoji="🚗" text="Autokosten-Rechner: Alle Kosten inkl. Wertverlust" />
      <CrossLink href="/wohnen/stromkosten-rechner" emoji="💡" text="Stromkosten-Rechner: Jahresverbrauch und Kosten" />
      <CrossLink href="/auto/kfz-steuer-rechner" emoji="📄" text="Kfz-Steuer-Rechner: Steuer für E-Autos und Verbrenner" />

      <ErgebnisAktionen
        ergebnisText={
          ergebnis
            ? `E-Auto-Reichweite: ${fmt0(ergebnis.realReichweite)} km real (WLTP ${formatEingabe(nWltp)} km) bei ${fmt(ergebnis.realVerbrauch)} kWh/100 km — Ladekosten ${fmt(ergebnis.ladekosten100)} €/100 km`
            : 'Bitte Akkukapazität und WLTP-Reichweite angeben.'
        }
        seitenTitel="Reichweiten-Rechner E-Auto"
      />

      <AffiliateBox programId="check24" context="eauto" />

      <AiExplain
        rechnerName="Reichweiten-Rechner E-Auto"
        eingaben={{
          akkukapazitaetKwh: formatEingabe(nAkku),
          wltpKm: formatEingabe(nWltp),
          fahrprofil: profil,
          temperatur: TEMP_LABEL[temp],
          klimaHeizung: klima ? 'An' : 'Aus',
          fahrstil: fahrstil,
          strompreisCtProKwh: fmt(nPreis),
        }}
        ergebnis={
          ergebnis
            ? {
                realReichweiteKm: fmt0(ergebnis.realReichweite),
                realVerbrauchKwhPro100Km: fmt(ergebnis.realVerbrauch),
                wltpVerbrauchKwhPro100Km: fmt(ergebnis.wltpVerbrauch),
                ladekosten100KmEuro: fmt(ergebnis.ladekosten100),
                ladekostenVollEuro: fmt(ergebnis.ladekostenVoll),
                abschlagProzent: fmt0(ergebnis.verlustProzent),
              }
            : { hinweis: 'Keine Eingabe' }
        }
      />
      </ErgebnisBereich>
    </div>
  );
}
