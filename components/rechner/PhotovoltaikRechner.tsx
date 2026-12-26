'use client';

import { useState, useMemo } from 'react';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import { EEG_2027, getMischVerguetung } from '@/lib/berechnungen/eeg-einspeiseverguetung';
import { getStrompreis, STROMMIX_CO2, STROMPREIS_META } from '@/lib/berechnungen/strompreis';
import {
  AUSRICHTUNG_LABELS,
  NEIGUNG_LABELS,
  berechnePvErtrag,
  type Ausrichtung,
  type Neigung,
} from '@/lib/berechnungen/pv-ertragsmodell';

// EEG-Vergütung, Strompreis und Ertragsfaktoren aus zentralen SSOT-Libs
// (lib/berechnungen/eeg-einspeiseverguetung.ts, strompreis.ts,
// pv-ertragsmodell.ts) — niemals Beträge oder Faktoren hartcodieren.
const STROMPREIS_DEFAULT = String(getStrompreis('neukunden_festpreis'));

// Inbetriebnahme als Auswahl statt über das heutige Datum: Seit dem EEG 2027 hängen Satz und Anspruch daran,
// und wer jetzt plant, nimmt ab 2027 in Betrieb. Ohne new Date() bleibt auch das statische HTML gleich.
type Inbetriebnahme = '2026' | '2027';
const STICHTAG: Record<Inbetriebnahme, Date> = { '2026': new Date(2026, 11, 31), '2027': new Date(2027, 0, 1) };

const AUSRICHTUNG_IDS = Object.keys(AUSRICHTUNG_LABELS) as Ausrichtung[];
const NEIGUNG_IDS = Object.keys(NEIGUNG_LABELS) as Neigung[];

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtEur = (n: number) => fmt(Math.round(n)) + ' €';

export default function PhotovoltaikRechner() {
  const [dachflaeche, setDachflaeche] = useState('40');
  const [ausrichtung, setAusrichtung] = useState<Ausrichtung>('sued');
  const [neigung, setNeigung] = useState<Neigung>('optimal');
  const [verbrauch, setVerbrauch] = useState('4000');
  const [strompreis, setStrompreis] = useState(STROMPREIS_DEFAULT);
  const [kwp, setKwp] = useState('');
  const [kosten, setKosten] = useState('');
  const [inbetriebnahme, setInbetriebnahme] = useState<Inbetriebnahme>('2027');
  const [mitSpeicher, setMitSpeicher] = useState(false);
  const [speicherKwh, setSpeicherKwh] = useState('8');
  const [speicherKostenProKwh, setSpeicherKostenProKwh] = useState('800');

  const ergebnis = useMemo(() => {
    const dach = parseDeutscheZahl(dachflaeche) || 0;
    const verb = parseDeutscheZahl(verbrauch) || 0;
    const preis = parseDeutscheZahl(strompreis) || 0;

    const kwpAuto = dach / 5.5;
    const kwpWert = parseDeutscheZahl(kwp) || kwpAuto;
    const kostenAuto = kwpWert * 1300;
    const kostenWert = parseDeutscheZahl(kosten) || kostenAuto;

    // Ertrag aus zentraler SSOT (lib/berechnungen/pv-ertragsmodell.ts):
    // kwp × 850 kWh/kWp/Jahr × Ausrichtungsfaktor × Neigungsfaktor.
    // Performance Ratio 0,85 (VDI 6002) ist im Basiswert eingebacken.
    const nettoErtrag = berechnePvErtrag({ kwp: kwpWert, ausrichtung, neigung });

    // Eigenverbrauchsquote
    let quoteRoh: number;
    if (mitSpeicher) {
      quoteRoh = Math.min(0.75, 0.6 + (parseDeutscheZahl(speicherKwh) || 0) * 0.015);
    } else {
      if (nettoErtrag === 0) quoteRoh = 0;
      else quoteRoh = Math.min(0.4, Math.max(0.25, 0.3 * (verb / nettoErtrag)));
    }

    // W185: vorher konnte der Eigenverbrauch den Jahresverbrauch übersteigen (Startwerte mit 8-kWh-Speicher:
    // 6.182 kWh × 72 % = 4.451 kWh bei 4.000 kWh Verbrauch). Deckel über den Autarkiegrad: höchstens 70 % des
    // Verbrauchs mit Speicher, 40 % ohne (HTW Berlin: 20–33 % ohne, 40–66 % mit 6-kWh-Speicher; VZ RLP 45 %).
    const autarkieMax = mitSpeicher ? 0.7 : 0.4;
    const eigenverbrauch = Math.min(nettoErtrag * quoteRoh, verb * autarkieMax);
    const quote = nettoErtrag > 0 ? eigenverbrauch / nettoErtrag : 0;
    const einspeisung = Math.max(0, nettoErtrag - eigenverbrauch);
    const rest = Math.max(0, verb - eigenverbrauch);

    // EEG-Vergütung aus zentraler SSOT, nach dem Tag der Inbetriebnahme: bis 31.12.2026 Mischvergütung
    // nach Leistungsstufen (EEG 2023), ab 01.01.2027 ein Satz unter 20 kWp (EEG 2027), darüber der
    // anzulegende Wert der Direktvermarktung.
    const verguetungCt = getMischVerguetung(kwpWert, 'teil', STICHTAG[inbetriebnahme]);
    const direktvermarktung = inbetriebnahme === '2027' && kwpWert >= EEG_2027.grenzeKw;

    const ersparnis = eigenverbrauch * preis / 100;
    const einnahmen = einspeisung * verguetungCt / 100;

    const speicherKosten = mitSpeicher
      ? (parseDeutscheZahl(speicherKwh) || 0) * (parseDeutscheZahl(speicherKostenProKwh) || 0)
      : 0;
    const gesamtInvest = kostenWert + speicherKosten;
    const wartung = gesamtInvest * 0.015;
    const gesamtertrag = ersparnis + einnahmen;
    const nettoertrag = gesamtertrag - wartung;
    const amortisation = nettoertrag > 0 ? gesamtInvest / nettoertrag : 0;
    const gewinn20 = nettoertrag * 20 - gesamtInvest;

    const co2 = nettoErtrag * STROMMIX_CO2.kgJeKwh / 1000; // Tonnen

    return {
      kwpWert,
      kostenWert,
      nettoErtrag,
      quote,
      eigenverbrauch,
      einspeisung,
      rest,
      ersparnis,
      einnahmen,
      wartung,
      nettoertrag,
      gesamtInvest,
      amortisation,
      gewinn20,
      co2,
      verguetungCt,
      direktvermarktung,
    };
  }, [dachflaeche, ausrichtung, neigung, verbrauch, strompreis, kwp, kosten, inbetriebnahme, mitSpeicher, speicherKwh, speicherKostenProKwh]);

  const fehlend = fehlendeFelder(
    ['Verfügbare Dachfläche', dachflaeche, '>0'],
    ['Jährlicher Stromverbrauch', verbrauch, '>0'],
    ['Aktueller Strompreis', strompreis],
    mitSpeicher && ['Speicherkapazität', speicherKwh, '>0'],
    mitSpeicher && ['Speicherkosten', speicherKostenProKwh],
  );

  return (
    <div>
      <div className="space-y-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
        <div>
          <label htmlFor="photovoltaik-verfuegbare-dachflaeche" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Verfügbare Dachfläche</label>
          <NummerEingabe id="photovoltaik-verfuegbare-dachflaeche" value={dachflaeche} onChange={setDachflaeche} einheit="m²" />
        </div>
        <div>
          <label htmlFor="photovoltaik-select-1" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Dachausrichtung</label>
          <select id="photovoltaik-select-1" value={ausrichtung} onChange={e => setAusrichtung(e.target.value as Ausrichtung)} className="w-full min-h-[48px] px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200">
            {AUSRICHTUNG_IDS.map(id => <option key={id} value={id}>{AUSRICHTUNG_LABELS[id]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="photovoltaik-select-2" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Dachneigung</label>
          <select id="photovoltaik-select-2" value={neigung} onChange={e => setNeigung(e.target.value as Neigung)} className="w-full min-h-[48px] px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200">
            {NEIGUNG_IDS.map(id => <option key={id} value={id}>{NEIGUNG_LABELS[id]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="photovoltaik-jaehrlicher-stromverbrauch" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Jährlicher Stromverbrauch</label>
          <NummerEingabe id="photovoltaik-jaehrlicher-stromverbrauch" value={verbrauch} onChange={setVerbrauch} einheit="kWh" />
          <div className="flex flex-wrap gap-2 mt-2">
            {[{ l: '1 Pers.', v: '2000' }, { l: '2 Pers.', v: '3500' }, { l: '3–4 Pers.', v: '4500' }, { l: '5+ Pers.', v: '6000' }].map(p => (
              <button key={p.v} onClick={() => setVerbrauch(p.v)} className="text-xs px-3 py-1 rounded-full border border-gray-200 dark:border-gray-700 hover:border-primary-400">{p.l}</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="photovoltaik-aktueller-strompreis" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Aktueller Strompreis</label>
          <NummerEingabe id="photovoltaik-aktueller-strompreis" value={strompreis} onChange={setStrompreis} einheit="ct/kWh" />
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Default {STROMPREIS_DEFAULT} ct = typischer Festpreis-Neuvertrag (Verivox, {STROMPREIS_META.standNeukunden.split('-').reverse().join('/')}).
          </p>
        </div>
        <div>
          <label htmlFor="photovoltaik-anlagengroesse" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Anlagengröße (leer = automatisch)</label>
          <NummerEingabe id="photovoltaik-anlagengroesse" value={kwp} onChange={setKwp} einheit="kWp" placeholder={`Ø ${fmt(ergebnis.kwpWert, 1)}`} />
          <div className="flex flex-wrap gap-2 mt-2">
            {['5', '8', '10', '15'].map(v => (
              <button key={v} onClick={() => setKwp(v)} className="text-xs px-3 py-1 rounded-full border border-gray-200 dark:border-gray-700 hover:border-primary-400">{v} kWp</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="photovoltaik-anlagenkosten" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Anlagenkosten (leer = ca. 1.300 €/kWp)</label>
          <NummerEingabe id="photovoltaik-anlagenkosten" value={kosten} onChange={setKosten} einheit="€" placeholder={`Ø ${fmt(ergebnis.kostenWert)}`} />
        </div>
        <div>
          <RadioToggleGroup
            name="pv-inbetriebnahme"
            legend="Inbetriebnahme"
            options={[
              { value: '2027', label: 'Ab Januar 2027' },
              { value: '2026', label: 'August bis Dezember 2026' },
            ]}
            value={inbetriebnahme}
            onChange={(v) => setInbetriebnahme(v === '2026' ? '2026' : '2027')}
          />
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            {inbetriebnahme === '2027'
              ? `EEG 2027: ${fmt(EEG_2027.verguetung, 1)} ct/kWh für Dachanlagen unter ${EEG_2027.grenzeKw} kWp, 20 Jahre lang. Ausgezahlt wird erst nach der Genehmigung durch die EU-Kommission (§ 104 EEG 2027).`
              : 'Für Anlagen, die bis zum 31.12.2026 in Betrieb gegangen sind, gelten die Sätze des EEG 2023 weiter.'}
          </p>
        </div>
        <div>
          <RadioToggleGroup
            name="pv-speicher"
            legend="Batteriespeicher?"
            options={[
              { value: 'ohne', label: 'Ohne Speicher' },
              { value: 'mit', label: 'Mit Speicher' },
            ]}
            value={mitSpeicher ? 'mit' : 'ohne'}
            onChange={(v) => setMitSpeicher(v === 'mit')}
          />
        </div>
        {mitSpeicher && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="photovoltaik-speicherkapazitaet" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Speicherkapazität</label>
              <NummerEingabe id="photovoltaik-speicherkapazitaet" value={speicherKwh} onChange={setSpeicherKwh} einheit="kWh" />
            </div>
            <div>
              <label htmlFor="photovoltaik-speicherkosten" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Speicherkosten</label>
              <NummerEingabe id="photovoltaik-speicherkosten" value={speicherKostenProKwh} onChange={setSpeicherKostenProKwh} einheit="€/kWh" />
            </div>
          </div>
        )}
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Haupt-Ergebnis */}
      <div className="result-box mb-6">
        <p className="text-white/80 text-sm mb-1">Amortisation nach ca.</p>
        <p className="text-5xl font-bold">
          {ergebnis.amortisation > 0 ? `${fmt(ergebnis.amortisation, 1)} Jahren` : '—'}
        </p>
        <p className="text-white/80 text-sm mt-2">
          Jahresertrag: {fmt(ergebnis.nettoErtrag)} kWh · Eigenverbrauch: {Math.round(ergebnis.quote * 100)}%
        </p>
      </div>

      {/* Ertrags-Übersicht */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Ertrags-Übersicht (pro Jahr)</h2>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">PV-Ertrag</td><td className="py-1.5 text-right font-medium">{fmt(ergebnis.nettoErtrag)} kWh</td></tr>
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">Eigenverbrauch ({Math.round(ergebnis.quote * 100)}%)</td><td className="py-1.5 text-right font-medium">{fmt(ergebnis.eigenverbrauch)} kWh</td></tr>
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">Einspeisung</td><td className="py-1.5 text-right font-medium">{fmt(ergebnis.einspeisung)} kWh</td></tr>
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">Reststrombedarf</td><td className="py-1.5 text-right font-medium">{fmt(ergebnis.rest)} kWh</td></tr>
          </tbody>
        </table>
      </div>

      {/* Finanz-Übersicht */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Finanz-Übersicht</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-600 dark:text-gray-400">
              <th><span className="sr-only">Posten</span></th>
              <th className="text-right font-normal">pro Jahr</th>
              <th className="text-right font-normal">über 20 Jahre</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">Ersparnis Eigenverbrauch</td><td className="py-1.5 text-right">{fmtEur(ergebnis.ersparnis)}</td><td className="py-1.5 text-right">{fmtEur(ergebnis.ersparnis * 20)}</td></tr>
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">{ergebnis.direktvermarktung ? 'Direktvermarktung' : 'Einspeisung'} ({fmt(ergebnis.verguetungCt, 2)} ct/kWh)</td><td className="py-1.5 text-right">{fmtEur(ergebnis.einnahmen)}</td><td className="py-1.5 text-right">{fmtEur(ergebnis.einnahmen * 20)}</td></tr>
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">Wartung</td><td className="py-1.5 text-right">−{fmtEur(ergebnis.wartung)}</td><td className="py-1.5 text-right">−{fmtEur(ergebnis.wartung * 20)}</td></tr>
            <tr className="font-semibold"><td className="py-1.5">Nettoertrag</td><td className="py-1.5 text-right text-green-700 dark:text-green-400">{fmtEur(ergebnis.nettoertrag)}</td><td className="py-1.5 text-right text-green-700 dark:text-green-400">{fmtEur(ergebnis.nettoertrag * 20)}</td></tr>
            <tr><td className="py-1.5 text-gray-600 dark:text-gray-400">Investition</td><td className="py-1.5 text-right">—</td><td className="py-1.5 text-right">−{fmtEur(ergebnis.gesamtInvest)}</td></tr>
            <tr className="font-bold"><td className="py-2">Gewinn nach 20 Jahren</td><td></td><td className={`py-2 text-right ${ergebnis.gewinn20 >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-300'}`}>{fmtEur(ergebnis.gewinn20)}</td></tr>
          </tbody>
        </table>
      </div>

      {ergebnis.direktvermarktung && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-4 mb-4">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Ab {EEG_2027.grenzeKw} kWp gibt es bei Inbetriebnahme ab 2027 keine feste Einspeisevergütung mehr. Gerechnet ist hier mit dem anzulegenden Wert der Direktvermarktung von {fmt(EEG_2027.anzulegenderWertAbGrenze, 1)} ct/kWh, ohne die Kosten des Direktvermarkters.
          </p>
        </div>
      )}

      {/* CO2 */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl p-4 mb-4">
        <p className="text-sm text-green-800 dark:text-green-200">
          🌱 Jährliche CO₂-Ersparnis: <strong>{fmt(ergebnis.co2, 2)} Tonnen</strong>
        </p>
      </div>

      <p className="text-xs text-gray-600 dark:text-gray-400 mb-6">
        ⚠️ Vereinfachte Berechnung. Der tatsächliche Ertrag hängt von Standort, Verschattung und Wetterbedingungen ab. Lassen Sie sich ein individuelles Angebot erstellen.
      </p>

      <AffiliateBox programId="check24" context="photovoltaik" />

      <CrossLink href="/wohnen/waermepumpen-rechner" emoji="🔥" text="PV + Wärmepumpe kombinieren" />
      <CrossLink href="/wohnen/dachflaechen-rechner" emoji="📐" text="Dachfläche exakt berechnen" />
      <CrossLink href="/wohnen/stromkosten-rechner" emoji="⚡" text="Stromkosten ohne PV vergleichen" />

      <ErgebnisAktionen
        ergebnisText={`PV-Anlage ${fmt(ergebnis.kwpWert, 1)} kWp — Amortisation: ${fmt(ergebnis.amortisation, 1)} Jahre, Gewinn nach 20 Jahren: ${fmtEur(ergebnis.gewinn20)}`}
        seitenTitel="Photovoltaik-Rechner"
      />

      <AiExplain
        rechnerName="Photovoltaik-Rechner"
        eingaben={{
          Dachfläche: `${dachflaeche} m²`,
          Anlagengröße: `${fmt(ergebnis.kwpWert, 1)} kWp`,
          Stromverbrauch: `${verbrauch} kWh`,
          Strompreis: `${strompreis} ct/kWh`,
          Inbetriebnahme: inbetriebnahme === '2027' ? 'ab Januar 2027 (EEG 2027)' : 'August bis Dezember 2026 (EEG 2023)',
          Einspeisevergütung: ergebnis.direktvermarktung
            ? `keine feste Vergütung, Direktvermarktung mit ${fmt(ergebnis.verguetungCt, 2)} ct/kWh`
            : `${fmt(ergebnis.verguetungCt, 2)} ct/kWh`,
          Speicher: mitSpeicher ? `${speicherKwh} kWh` : 'Nein',
        }}
        ergebnis={{
          Jahresertrag: `${fmt(ergebnis.nettoErtrag)} kWh`,
          'Amortisation': `${fmt(ergebnis.amortisation, 1)} Jahre`,
          'Gewinn 20 Jahre': fmtEur(ergebnis.gewinn20),
          'CO₂/Jahr': `${fmt(ergebnis.co2, 2)} t`,
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
