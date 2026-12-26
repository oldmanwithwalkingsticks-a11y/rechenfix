'use client';

import { useState, useMemo } from 'react';
import {
  berechnePendlerpauschale,
  berechneArbeitstage,
  PENDLERPAUSCHALE_MAX_OHNE_AUTO,
} from '@/lib/berechnungen/pendlerpauschale';
import { parseDeutscheZahl, clampInputValue, clampInputValueOnBlur } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';

const fmtEuro = (n: number) =>
  n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

const STEUERSAETZE = [14, 25, 35, 42, 45];

export default function PendlerpauschaleRechner() {
  const [entfernung, setEntfernung] = useState('25');
  const [arbeitstageMode, setArbeitstageMode] = useState<'direkt' | 'detail'>('direkt');
  const [arbeitstage, setArbeitstage] = useState('220');
  const [grenzsteuersatz, setGrenzsteuersatz] = useState('35');
  // W187: weitere Werbungskosten, damit der Arbeitnehmer-Pauschbetrag (1.230 €) richtig angerechnet wird
  const [weitereWK, setWeitereWK] = useState('0');

  // Detail-Berechnung
  const [tageProWoche, setTageProWoche] = useState('5');
  const [urlaubstage, setUrlaubstage] = useState('30');
  const [feiertage, setFeiertage] = useState('10');
  const [krankheitstage, setKrankheitstage] = useState('10');
  const [homeofficeTage, setHomeofficeTage] = useState('0');

  const homeofficeTageZahl = parseDeutscheZahl(homeofficeTage) || 0;
  const homeofficeMax = parseInt(tageProWoche, 10) || 7;

  const detailArbeitstage = useMemo(() => berechneArbeitstage(
    parseInt(tageProWoche, 10) || 5,
    parseInt(urlaubstage, 10) || 0,
    parseInt(feiertage, 10) || 0,
    parseInt(krankheitstage, 10) || 0,
    homeofficeTageZahl,
  ), [tageProWoche, urlaubstage, feiertage, krankheitstage, homeofficeTageZahl]);

  const effektiveArbeitstage = arbeitstageMode === 'direkt'
    ? parseInt(arbeitstage, 10) || 0
    : detailArbeitstage;

  const ergebnis = useMemo(() => berechnePendlerpauschale({
    entfernungKm: parseDeutscheZahl(entfernung) || 0,
    arbeitstageProJahr: effektiveArbeitstage,
    grenzsteuersatz: parseDeutscheZahl(grenzsteuersatz) || 0,
    homeofficeTageProWoche: homeofficeTageZahl,
    arbeitstageProWoche: parseInt(tageProWoche, 10) || 5,
    weitereWerbungskosten: parseDeutscheZahl(weitereWK) || 0,
  }), [entfernung, effektiveArbeitstage, grenzsteuersatz, homeofficeTageZahl, tageProWoche, weitereWK]);

  const fehlend = fehlendeFelder(
    ['Einfache Entfernung', entfernung, '>0'],
    arbeitstageMode === 'direkt' && ['Arbeitstage pro Jahr', arbeitstage, '>0'],
    !(arbeitstageMode === 'direkt') && ['Arbeitstage/Woche', tageProWoche, '>0'],
    !(arbeitstageMode === 'direkt') && ['Urlaubstage', urlaubstage],
    !(arbeitstageMode === 'direkt') && ['Feiertage', feiertage],
    !(arbeitstageMode === 'direkt') && ['Krankheitstage', krankheitstage],
    ['Grenzsteuersatz', grenzsteuersatz, '>0'],
  );

  return (
    <div>
      {/* Entfernung */}
      <div className="mb-4">
        <label htmlFor="pendlerpauschale-einfache-entfernung-wohnung" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
          Einfache Entfernung Wohnung — Arbeitsstätte
        </label>
        <NummerEingabe
          id="pendlerpauschale-einfache-entfernung-wohnung"
          value={entfernung}
          onChange={v => setEntfernung(clampInputValue(v, 1, 999))}
          onBlur={v => setEntfernung(clampInputValueOnBlur(v, 1, 999))}
          einheit="km"
          min={1}
          max={999}
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Nur die einfache Strecke (nicht Hin + Rück).
        </p>
        <CrossLink href="/auto/spritkosten-rechner" emoji="⛽" text="Spritkosten für Ihren Arbeitsweg berechnen" />
      </div>

      {/* Arbeitstage */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs text-gray-600 dark:text-gray-400">Arbeitstage pro Jahr</label>
          <button
            onClick={() => setArbeitstageMode(arbeitstageMode === 'direkt' ? 'detail' : 'direkt')}
            className="text-xs text-primary-600 hover:text-primary-600 dark:text-primary-400 font-medium"
          >
            {arbeitstageMode === 'direkt' ? 'Detail-Berechnung ▾' : 'Direkt eingeben ▴'}
          </button>
        </div>

        {arbeitstageMode === 'direkt' ? (
          <div className="relative">
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="365"
              aria-label="Arbeitstage pro Jahr"
              value={arbeitstage}
              onChange={e => setArbeitstage(clampInputValue(e.target.value, 1, 365))}
              onBlur={e => setArbeitstage(clampInputValueOnBlur(e.target.value, 1, 365))}
              className="input-field w-full pr-12"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400 text-sm pointer-events-none">Tage</span>
          </div>
        ) : (
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pendlerpauschale-arbeitstage-woche" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Arbeitstage/Woche</label>
                <input
                  id="pendlerpauschale-arbeitstage-woche"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="7"
                  value={tageProWoche}
                  onChange={e => setTageProWoche(clampInputValue(e.target.value, 1, 7))}
                  onBlur={e => setTageProWoche(clampInputValueOnBlur(e.target.value, 1, 7))}
                  className="input-field w-full"
                />
              </div>
              <div>
                <label htmlFor="pendlerpauschale-urlaubstage" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Urlaubstage</label>
                <input
                  id="pendlerpauschale-urlaubstage"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="60"
                  value={urlaubstage}
                  onChange={e => setUrlaubstage(clampInputValue(e.target.value, 0, 60))}
                  onBlur={e => setUrlaubstage(clampInputValueOnBlur(e.target.value, 0, 60))}
                  className="input-field w-full"
                />
              </div>
              <div>
                <label htmlFor="pendlerpauschale-feiertage" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Feiertage</label>
                <input
                  id="pendlerpauschale-feiertage"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="20"
                  value={feiertage}
                  onChange={e => setFeiertage(clampInputValue(e.target.value, 0, 20))}
                  onBlur={e => setFeiertage(clampInputValueOnBlur(e.target.value, 0, 20))}
                  className="input-field w-full"
                />
              </div>
              <div>
                <label htmlFor="pendlerpauschale-krankheitstage" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Krankheitstage</label>
                <input
                  id="pendlerpauschale-krankheitstage"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="365"
                  value={krankheitstage}
                  onChange={e => setKrankheitstage(clampInputValue(e.target.value, 0, 365))}
                  onBlur={e => setKrankheitstage(clampInputValueOnBlur(e.target.value, 0, 365))}
                  className="input-field w-full"
                />
              </div>
            </div>
            <div>
              <label htmlFor="pendlerpauschale-homeoffice-tage-pro-woche" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Homeoffice-Tage pro Woche</label>
              <NummerEingabe
                id="pendlerpauschale-homeoffice-tage-pro-woche"
                value={homeofficeTage}
                onChange={v => setHomeofficeTage(clampInputValue(v, 0, homeofficeMax))}
                onBlur={v => setHomeofficeTage(clampInputValueOnBlur(v, 0, homeofficeMax))}
                className="w-32"
                min={0}
                max={homeofficeMax}
              />
            </div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
              Ergebnis: <strong>{detailArbeitstage} Präsenz-Arbeitstage</strong>
            </p>
          </div>
        )}
      </div>

      {/* Grenzsteuersatz */}
      <div className="mb-6">
        <label htmlFor="pendlerpauschale-grenzsteuersatz" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Grenzsteuersatz</label>
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1">
            <NummerEingabe
              id="pendlerpauschale-grenzsteuersatz"
              value={grenzsteuersatz}
              onChange={v => setGrenzsteuersatz(clampInputValue(v, 0, 100))}
              onBlur={v => setGrenzsteuersatz(clampInputValueOnBlur(v, 0, 100))}
              einheit="%"
              min={0}
              max={100}
            />
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {STEUERSAETZE.map(s => (
            <button type="button" aria-pressed={parseDeutscheZahl(grenzsteuersatz) === s}
              key={s}
              onClick={() => setGrenzsteuersatz(String(s))}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                parseDeutscheZahl(grenzsteuersatz) === s
                  ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-800'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {s}%
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          Der Grenzsteuersatz ist der Steuersatz auf Ihren letzten verdienten Euro. Er liegt meist zwischen 25–42%.
        </p>
      </div>

      {/* W187: weitere Werbungskosten (Arbeitnehmer-Pauschbetrag) */}
      <div className="mb-6">
        <label htmlFor="pendlerpauschale-weitere-werbungskosten" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Weitere Werbungskosten (€/Jahr)</label>
        <NummerEingabe id="pendlerpauschale-weitere-werbungskosten" value={weitereWK} onChange={setWeitereWK} einheit="€" placeholder="0" />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Z. B. Arbeitsmittel, Fortbildung, Homeoffice-Pauschale. Der Arbeitnehmer-Pauschbetrag von 1.230 € wird ohnehin abgezogen; die Pendlerpauschale spart nur mit dem Teil Steuern, um den Ihre Werbungskosten insgesamt darüber liegen.
        </p>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {ergebnis && (
        <div className="space-y-4">
          {/* Hauptergebnis */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
            <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">Ihre Steuerersparnis pro Jahr</p>
            <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">
              {fmtEuro(ergebnis.steuerersparnis)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              = {fmtEuro(ergebnis.monatlicheErsparnis)} pro Monat
            </p>
            {/* W187: vorher Pauschale × Satz ohne Pauschbetrag; Obergrenze bleibt als Zusatzinfo */}
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
              Über dem Arbeitnehmer-Pauschbetrag wirken {fmtEuro(ergebnis.wirksamerBetrag)} der Pauschale.
              {ergebnis.steuerersparnisObergrenze > ergebnis.steuerersparnis + 0.005 && (
                <> Ist der Pauschbetrag schon durch andere Werbungskosten ausgeschöpft, sind es bis zu {fmtEuro(ergebnis.steuerersparnisObergrenze)}.</>
              )}
            </p>
          </div>

          {ergebnis.steuerersparnisOhneAuto !== null && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4">
              <p className="text-sm text-amber-800 dark:text-amber-300">
                <strong>Ohne eigenes Auto weniger:</strong> Mit Bahn, Bus, Fahrrad oder als Mitfahrer sind höchstens {PENDLERPAUSCHALE_MAX_OHNE_AUTO.toLocaleString('de-DE')} € im Jahr absetzbar. Ihre Ersparnis wären dann {fmtEuro(ergebnis.steuerersparnisOhneAuto)} statt {fmtEuro(ergebnis.steuerersparnis)}. Haben Ihre Fahrkarten mehr gekostet, zählt der Fahrkartenpreis.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Pendlerpauschale</p>
              <p className="text-lg font-bold text-gray-800 dark:text-gray-100">
                {fmtEuro(ergebnis.pauschaleGesamt)}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Ersparnis/Monat</p>
              <p className="text-lg font-bold text-gray-800 dark:text-gray-100">
                {fmtEuro(ergebnis.monatlicheErsparnis)}
              </p>
            </div>
          </div>

          {/* Aufschlüsselung */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aufschlüsselung</p>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {ergebnis.aufschluesselung.map((z, i) => (
                <div key={i} className={`flex justify-between px-4 py-3 text-sm ${
                  i >= ergebnis.aufschluesselung.length - 2
                    ? 'bg-primary-50/50 dark:bg-primary-500/5 font-bold text-primary-700 dark:text-primary-300'
                    : 'text-gray-700 dark:text-gray-300'
                }`}>
                  <span>{z.label}</span>
                  <span className="font-medium shrink-0 ml-4">{z.wert}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Homeoffice-Vergleich */}
          {homeofficeTageZahl > 0 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Vergleich: Pendler vs. Homeoffice</p>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className={`rounded-xl p-3 text-center border-2 ${
                    !ergebnis.homeofficeVorteilhaft
                      ? 'border-green-300 dark:border-green-500/50 bg-green-50 dark:bg-green-500/10'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50'
                  }`}>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Pendlerpauschale</p>
                    <p className="text-lg font-bold text-gray-800 dark:text-gray-100">{fmtEuro(ergebnis.pauschaleGesamt)}</p>
                  </div>
                  <div className={`rounded-xl p-3 text-center border-2 ${
                    ergebnis.homeofficeVorteilhaft
                      ? 'border-green-300 dark:border-green-500/50 bg-green-50 dark:bg-green-500/10'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50'
                  }`}>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Homeoffice-Pauschale</p>
                    <p className="text-lg font-bold text-gray-800 dark:text-gray-100">{fmtEuro(ergebnis.homeofficePauschale)}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{ergebnis.homeofficeTageJahr} Tage × 6 €</p>
                  </div>
                </div>
                <p className="text-sm text-center font-medium text-gray-700 dark:text-gray-300">
                  Sie sparen mehr mit: <strong className="text-green-700 dark:text-green-400">
                    {ergebnis.homeofficeVorteilhaft ? 'Homeoffice-Pauschale' : 'Pendlerpauschale'}
                  </strong>
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 text-center">
                  Hinweis: Pro Tag kann nur eine Pauschale angesetzt werden — entweder Pendler oder Homeoffice.
                </p>
              </div>
            </div>
          )}

          {/* Hinweis */}
          <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4">
            <p className="text-sm text-blue-800 dark:text-blue-300 flex gap-2">
              <span className="shrink-0">💡</span>
              <span>Die 0,38 € je Kilometer gelten für jedes Verkehrsmittel, auch für Fahrradfahrer, Fußgänger und Mitfahrer in Fahrgemeinschaften. Nur der Höchstbetrag hängt vom Auto ab.</span>
            </p>
          </div>

          <CrossLink href="/finanzen/steuererstattung-rechner" emoji="💰" text="Gesamte Steuererstattung berechnen" />

          <ErgebnisAktionen
            ergebnisText={`Pendlerpauschale: ${fmtEuro(ergebnis.pauschaleGesamt)} - Steuerersparnis über dem Arbeitnehmer-Pauschbetrag: ${fmtEuro(ergebnis.steuerersparnis)}/Jahr (${fmtEuro(ergebnis.monatlicheErsparnis)}/Monat)`}
            seitenTitel="Pendlerpauschale berechnen"
          />
          <AiExplain
            rechnerName="Pendlerpauschale-Rechner"
            eingaben={{ entfernungKm: parseDeutscheZahl(entfernung) || 0, arbeitstageProJahr: effektiveArbeitstage, grenzsteuersatzProzent: parseDeutscheZahl(grenzsteuersatz) || 0, weitereWerbungskostenEuro: parseDeutscheZahl(weitereWK) || 0 }}
            ergebnis={{ pauschaleGesamtEuro: ergebnis.pauschaleGesamt, wirksamUeberPauschbetragEuro: ergebnis.wirksamerBetrag, steuerersparnisEuro: ergebnis.steuerersparnis, steuerersparnisObergrenzeEuro: ergebnis.steuerersparnisObergrenze, monatlicheErsparnisEuro: ergebnis.monatlicheErsparnis, ...(ergebnis.steuerersparnisOhneAuto !== null && { steuerersparnisOhneEigenesAutoEuro: ergebnis.steuerersparnisOhneAuto }) }}
          />
        </div>
      )}
      </ErgebnisBereich>

      {/* Disclaimer */}
      <p className="text-xs text-gray-600 dark:text-gray-400 mt-6 text-center">
        Allgemeine Information auf Basis des EStG 2026. Für verbindliche Auskünfte wenden Sie sich an einen Steuerberater.
      </p>
    </div>
  );
}
