'use client';

import { useState, useMemo } from 'react';
import { berechneDreisatz } from '@/lib/berechnungen/dreisatz';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

export default function DreisatzRechner() {
  const [a1, setA1] = useState('3');
  const [b1, setB1] = useState('6');
  const [a2, setA2] = useState('7');
  const [antiproportional, setAntiproportional] = useState(false);

  const nA1 = parseDeutscheZahl(a1);
  const nB1 = parseDeutscheZahl(b1);
  const nA2 = parseDeutscheZahl(a2);

  const ergebnis = useMemo(
    () => berechneDreisatz({ a1: nA1, b1: nB1, a2: nA2, antiproportional }),
    [nA1, nB1, nA2, antiproportional]
  );

  const fmt = (n: number) =>
    n.toLocaleString('de-DE', { maximumFractionDigits: 4 });

  const fehlend = fehlendeFelder(
    ['Wert A1', a1, '>0'],
    ['Wert B1', b1, '>0'],
    ['Wert A2', a2, '>0'],
  );

  return (
    <div>
      {/* Modus-Toggle */}
      <div className="mb-6">
        <RadioToggleGroup
          name="dreisatz-modus"
          legend="Berechnungsart"
          srOnlyLegend
          options={[
            { value: 'prop', label: 'Proportional' },
            { value: 'anti', label: 'Antiproportional' },
          ]}
          value={antiproportional ? 'anti' : 'prop'}
          onChange={(v) => setAntiproportional(v === 'anti')}
        />
      </div>

      {/* Hinweis */}
      <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
        {antiproportional
          ? '\u201EJe mehr, desto weniger\u201C — z.\u00A0B. mehr Arbeiter = weniger Tage'
          : '\u201EJe mehr, desto mehr\u201C — z.\u00A0B. mehr \u00C4pfel = h\u00F6herer Preis'}
      </p>

      {/* Eingabefelder */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">
          Bekanntes Wertepaar
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label htmlFor="dreisatz-wert-a1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Wert A1
            </label>
            <NummerEingabe
              id="dreisatz-wert-a1"
              value={a1}
              onChange={setA1}
              placeholder="z.B. 3"
            />
          </div>
          <div>
            <label htmlFor="dreisatz-wert-b1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Wert B1
            </label>
            <NummerEingabe
              id="dreisatz-wert-b1"
              value={b1}
              onChange={setB1}
              placeholder="z.B. 6"
            />
          </div>
        </div>

        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">
          Gesuchter Wert
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dreisatz-wert-a2" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Wert A2
            </label>
            <NummerEingabe
              id="dreisatz-wert-a2"
              value={a2}
              onChange={setA2}
              placeholder="z.B. 7"
            />
          </div>
          <div className="flex items-end">
            <div className="w-full px-4 py-3 text-lg rounded-xl bg-primary-50 dark:bg-primary-500/10 border-2 border-primary-200 dark:border-primary-500/30 text-primary-700 dark:text-primary-300 font-bold text-center">
              B2 = {ergebnis ? fmt(ergebnis.b2) : '?'}
            </div>
          </div>
        </div>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {ergebnis && nA1 > 0 && nB1 > 0 && nA2 > 0 && (
        <>
          <div className="result-box mb-6">
            <p className="text-white/80 text-sm mb-1">
              Wenn {fmt(nA1)} ≙ {fmt(nB1)}, dann {fmt(nA2)} ≙
            </p>
            <p className="text-4xl font-bold">{fmt(ergebnis.b2)}</p>
          </div>

          {/* Rechenweg */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">
              Rechenweg (Schritt für Schritt)
            </h2>
            <ol className="space-y-3">
              {ergebnis.schritte.map((schritt, i) => (
                <li key={i} className="flex gap-3 items-start">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-primary-500 text-white text-sm font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="text-gray-700 dark:text-gray-300 text-sm pt-0.5 font-mono">
                    {schritt}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <CrossLink href="/alltag/prozentrechner" emoji="%" text="Prozente berechnen" />

          <ErgebnisAktionen
            ergebnisText={`${fmt(nA1)} ≙ ${fmt(nB1)}, dann ${fmt(nA2)} ≙ ${fmt(ergebnis.b2)}`}
            seitenTitel="Dreisatz-Rechner"
          />

          <AiExplain
            rechnerName="Dreisatz-Rechner"
            eingaben={{ a1: nA1, b1: nB1, a2: nA2, antiproportional }}
            ergebnis={{ b2: ergebnis.b2 }}
          />
        </>
      )}
      </ErgebnisBereich>
    </div>
  );
}
