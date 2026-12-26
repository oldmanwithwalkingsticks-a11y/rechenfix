'use client';

import { useState, useMemo } from 'react';
import { formatEingabe, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import { LADEPREISE, ladepreisDe } from '@/lib/berechnungen/ladepreise-parameter';
import { SPRITPREISE_REFERENZ } from '@/lib/berechnungen/spritpreise-parameter';
import { STROMPREIS_META } from '@/lib/berechnungen/strompreis';

/**
 * E-Auto-Ladekosten-Rechner (Technik-Kategorie). BLOCK B — YMYL (Preise).
 *
 * Inline-Logik (keine separate lib/berechnungen-Datei):
 * - Kosten pro 100 km = Verbrauch(kWh/100km) × Strompreis(€/kWh)
 * - Kosten Vollladung = Akku(kWh) × Strompreis(€/kWh)
 * - Jahreskosten = Kosten/100 km × (Jahres-km ÷ 100)
 * Haushaltsstrom aus STROMPREIS_2026 (BDEW), oeffentliche Ladepreise aus LADEPREISE.
 * Beide Staende kommen aus den Konstanten, nicht aus diesem Kommentar.
 */

const VERBRAUCH_OPTIONEN = [
  { key: '15', label: 'Kleinwagen (15 kWh/100 km)' },
  { key: '18', label: 'Mittelklasse (18 kWh/100 km)' },
  { key: '22', label: 'SUV / groß (22 kWh/100 km)' },
  { key: 'custom', label: 'Eigener Wert' },
];
const LADEORT_OPTIONEN = [
  { key: ladepreisDe(LADEPREISE.wallbox), label: `Wallbox / Haushalt (${ladepreisDe(LADEPREISE.wallbox)} €/kWh)` },
  { key: ladepreisDe(LADEPREISE.oeffentlichAC), label: `Öffentlich AC (${ladepreisDe(LADEPREISE.oeffentlichAC)} €/kWh)` },
  { key: ladepreisDe(LADEPREISE.dcSchnell), label: `DC-Schnellladen (${ladepreisDe(LADEPREISE.dcSchnell)} €/kWh)` },
  { key: ladepreisDe(LADEPREISE.pvEigen), label: `PV-Eigenstrom (${ladepreisDe(LADEPREISE.pvEigen)} €/kWh)` },
  { key: 'custom', label: 'Eigener Preis' },
];

// Vergleichs-Ladeorte aus der Ladepreis-SSOT (lib/berechnungen/ladepreise-parameter.ts).
const VERGLEICH_ORTE: Array<{ name: string; preis: number }> = [
  { name: 'Wallbox / Haushalt', preis: LADEPREISE.wallbox },
  { name: 'Öffentlich AC', preis: LADEPREISE.oeffentlichAC },
  { name: 'DC-Schnellladen', preis: LADEPREISE.dcSchnell },
  { name: 'PV-Eigenstrom', preis: LADEPREISE.pvEigen },
];

// 'YYYY-MM-TT' oder 'YYYY-MM' zu 'MM/YYYY'.
const monatJahr = (iso: string) => { const [j, m] = iso.split('-'); return `${m}/${j}`; };
const STAND_STROM = monatJahr(STROMPREIS_META.stand);
const STAND_LADEN = monatJahr(LADEPREISE.stand);

// Benziner-Referenz für den Vergleich.
const BENZIN_L = 7.5;
const BENZIN_PREIS = SPRITPREISE_REFERENZ.superE10;
const BENZIN_L_DE = BENZIN_L.toFixed(1).replace('.', ',');
const BENZIN_PREIS_DE = BENZIN_PREIS.toFixed(3).replace('.', ',');

export default function EautoLadekostenRechner() {
  const [verbrauchProfil, setVerbrauchProfil] = useState('18');
  const [verbrauch, setVerbrauch] = useState('18');
  const [ladeort, setLadeort] = useState(ladepreisDe(LADEPREISE.wallbox));
  const [strompreis, setStrompreis] = useState(ladepreisDe(LADEPREISE.wallbox));
  const [akku, setAkku] = useState('60');
  const [jahresKm, setJahresKm] = useState('15000');

  const nVerbrauch = parseDeutscheZahl(verbrauch);
  const nStrompreis = parseDeutscheZahl(strompreis);
  const nAkku = parseDeutscheZahl(akku);
  const nJahresKm = parseDeutscheZahl(jahresKm);

  const handleVerbrauchProfil = (key: string) => {
    setVerbrauchProfil(key);
    if (key !== 'custom') setVerbrauch(key);
  };
  const handleLadeort = (key: string) => {
    setLadeort(key);
    if (key !== 'custom') setStrompreis(key);
  };

  const ergebnis = useMemo(() => {
    if (nVerbrauch <= 0 || nStrompreis <= 0) return null;
    const pro100 = nVerbrauch * nStrompreis;
    const vollladung = nAkku > 0 ? nAkku * nStrompreis : 0;
    const jahr = nJahresKm > 0 ? pro100 * (nJahresKm / 100) : 0;
    const benzin100 = BENZIN_L * BENZIN_PREIS;
    const ersparnis100 = benzin100 - pro100;
    return { pro100, vollladung, jahr, benzin100, ersparnis100 };
  }, [nVerbrauch, nStrompreis, nAkku, nJahresKm]);

  const eur = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const eur0 = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 0 });

  const fehlend = fehlendeFelder(
    ['Verbrauch', verbrauch, '>0'],
    ['Strompreis', strompreis, '>0'],
  );

  return (
    <div>
      {/* Eingaben */}
      <div className="grid gap-4 sm:grid-cols-2 mb-4">
        <div>
          <label htmlFor="ek-vprofil" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fahrzeug-Verbrauch</label>
          <select id="ek-vprofil" value={verbrauchProfil} onChange={(e) => handleVerbrauchProfil(e.target.value)} className="input-field w-full">
            {VERBRAUCH_OPTIONEN.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ek-verbrauch" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Verbrauch</label>
          <NummerEingabe id="ek-verbrauch" value={verbrauch} onChange={(v) => { setVerbrauch(v); setVerbrauchProfil('custom'); }} placeholder="18" einheit="kWh/100km" />
        </div>
        <div>
          <label htmlFor="ek-ladeort" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ladeort / Strompreis</label>
          <select id="ek-ladeort" value={ladeort} onChange={(e) => handleLadeort(e.target.value)} className="input-field w-full">
            {LADEORT_OPTIONEN.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ek-strompreis" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Strompreis</label>
          <NummerEingabe id="ek-strompreis" value={strompreis} onChange={(v) => { setStrompreis(v); setLadeort('custom'); }} placeholder={ladepreisDe(LADEPREISE.wallbox)} einheit="€/kWh" />
        </div>
        <div>
          <label htmlFor="ek-akku" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Akku-Kapazität</label>
          <NummerEingabe id="ek-akku" value={akku} onChange={setAkku} placeholder="60" einheit="kWh" />
        </div>
        <div>
          <label htmlFor="ek-jahreskm" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Jahresfahrleistung</label>
          <NummerEingabe id="ek-jahreskm" value={jahresKm} onChange={setJahresKm} placeholder="15000" einheit="km" />
        </div>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {ergebnis ? (
        <>
          <div className="result-box mb-2">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
              <div>
                <p className="text-white/80 text-sm mb-1">Ladekosten pro 100 km</p>
                <p className="text-5xl font-bold">{eur(ergebnis.pro100)} €</p>
              </div>
              <div className="sm:text-right space-y-1">
                {ergebnis.vollladung > 0 && (
                  <span className="inline-block px-3 py-1 rounded-lg text-sm font-semibold" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                    Vollladung: {eur(ergebnis.vollladung)} €
                  </span>
                )}
                {ergebnis.jahr > 0 && <span className="block text-white/80 text-sm">Jahreskosten: {eur0(ergebnis.jahr)} €</span>}
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-6">
            Richtwerte: Haushaltsstrom Stand {STAND_STROM} ({STROMPREIS_META.quelle}), öffentliche Ladepreise Stand {STAND_LADEN} — tatsächliche Tarife variieren stark. Ohne Gewähr.
          </p>

          {/* Rechenweg */}
          <div className="bg-accent-50 dark:bg-accent-700/20 border border-accent-200 dark:border-accent-600/40 rounded-xl p-4 mb-6">
            <p className="font-semibold text-accent-700 dark:text-accent-400 text-sm mb-1">Rechenweg</p>
            <p className="text-gray-800 dark:text-gray-200 font-mono text-sm">
              {formatEingabe(nVerbrauch)} kWh × {formatEingabe(nStrompreis, 2)} € = {eur(ergebnis.pro100)} €/100 km
            </p>
            {ergebnis.vollladung > 0 && (
              <p className="text-gray-800 dark:text-gray-200 font-mono text-sm">
                {formatEingabe(nAkku)} kWh × {formatEingabe(nStrompreis, 2)} € = {eur(ergebnis.vollladung)} € pro Vollladung
              </p>
            )}
          </div>

          {/* Vergleich je Ladeort */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Dieselbe Fahrt je Ladeort (pro 100 km)</h2>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Dieselbe Fahrt je Ladeort (pro 100 km)">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-600">
                    <th className="text-left py-2 pr-4 font-semibold text-gray-700 dark:text-gray-300">Ladeort</th>
                    <th className="text-left py-2 pr-4 font-semibold text-gray-700 dark:text-gray-300">Strompreis</th>
                    <th className="text-left py-2 font-semibold text-gray-700 dark:text-gray-300">Kosten / 100 km</th>
                  </tr>
                </thead>
                <tbody>
                  {VERGLEICH_ORTE.map((o) => {
                    const kosten = nVerbrauch * o.preis;
                    const aktiv = Math.abs(o.preis - nStrompreis) < 0.001;
                    return (
                      <tr key={o.name} className={`border-b border-gray-100 dark:border-gray-600/50 ${aktiv ? 'bg-primary-50 dark:bg-primary-500/10 font-bold' : ''}`}>
                        <td className="py-2.5 pr-4 text-gray-800 dark:text-gray-200">{o.name}</td>
                        <td className="py-2.5 pr-4 text-gray-600 dark:text-gray-400">{eur(o.preis)} €/kWh</td>
                        <td className="py-2.5 text-gray-800 dark:text-gray-200">{eur(kosten)} €</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-gray-300 dark:border-gray-500">
                    <td className="py-2.5 pr-4 text-gray-800 dark:text-gray-200">Benziner (Vergleich)</td>
                    <td className="py-2.5 pr-4 text-gray-600 dark:text-gray-400">{BENZIN_L_DE} l × {BENZIN_PREIS_DE} €</td>
                    <td className="py-2.5 text-gray-800 dark:text-gray-200">{eur(ergebnis.benzin100)} €</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {ergebnis.ersparnis100 > 0 && (
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                Ersparnis gegenüber dem Benziner mit Ihrem Ladeort: {eur(ergebnis.ersparnis100)} € pro 100 km.
              </p>
            )}
          </div>

          <CrossLink href="/technik/eauto-ladezeit-rechner" emoji="⚡" text="Wie lange dauert die Ladung?" />
          <CrossLink href="/auto/spritkosten-rechner" emoji="⛽" text="Verbrenner-Spritkosten vergleichen" />

          <ErgebnisAktionen
            ergebnisText={`E-Auto laden: ${eur(ergebnis.pro100)} €/100 km am gewählten Ladeort (Richtwert) — Vollladung ${eur(ergebnis.vollladung)} €`}
            seitenTitel="E-Auto-Ladekosten-Rechner"
          />
          <AiExplain
            rechnerName="E-Auto-Ladekosten-Rechner"
            eingaben={{ verbrauchKWh100km: nVerbrauch, strompreisEurKWh: nStrompreis, akkuKWh: nAkku, jahresKm: nJahresKm }}
            ergebnis={{ proHundertKm: Number(ergebnis.pro100.toFixed(2)), vollladung: Number(ergebnis.vollladung.toFixed(2)), jahreskosten: Math.round(ergebnis.jahr) }}
          />
        </>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Geben Sie Verbrauch und Strompreis ein, um die Ladekosten zu berechnen.
        </p>
      )}
      </ErgebnisBereich>
    </div>
  );
}
