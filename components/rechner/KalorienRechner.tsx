'use client';

import { useState, useMemo } from 'react';
import { berechneKalorien } from '@/lib/berechnungen/kalorien';
import { parseDeutscheZahl, parseGanzeZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import { AffiliateBox } from '@/components/AffiliateBox';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

const AKTIVITAETEN = [
  { label: 'Kaum aktiv (Bürojob, kein Sport)', faktor: 1.2 },
  { label: 'Leicht aktiv (1-2× Sport/Woche)', faktor: 1.375 },
  { label: 'Mäßig aktiv (3-5× Sport/Woche)', faktor: 1.55 },
  { label: 'Sehr aktiv (6-7× Sport/Woche)', faktor: 1.725 },
  { label: 'Extrem aktiv (Leistungssport/körperliche Arbeit)', faktor: 1.9 },
];

export default function KalorienRechner() {
  const [geschlecht, setGeschlecht] = useState<'frau' | 'mann'>('frau');
  const [alter, setAlter] = useState('30');
  const [groesse, setGroesse] = useState('170');
  const [gewicht, setGewicht] = useState('70');
  const [aktivitaet, setAktivitaet] = useState('1.375');
  const [ziel, setZiel] = useState<'abnehmen' | 'halten' | 'zunehmen'>('halten');

  const nAlter = parseGanzeZahl(alter);
  const nGroesse = parseDeutscheZahl(groesse);
  const nGewicht = parseDeutscheZahl(gewicht);
  const nAktivitaet = parseFloat(aktivitaet);

  const ergebnis = useMemo(
    () => berechneKalorien({ geschlecht, alter: nAlter, groesse: nGroesse, gewicht: nGewicht, aktivitaet: nAktivitaet, ziel }),
    [geschlecht, nAlter, nGroesse, nGewicht, nAktivitaet, ziel]
  );

  const fmt = (n: number) => n.toLocaleString('de-DE');

  // Balken-Positionen berechnen
  const balkenDaten = useMemo(() => {
    if (!ergebnis) return null;
    const max = ergebnis.gesamtumsatz * 1.15;
    return {
      grundProzent: (ergebnis.grundumsatz / max) * 100,
      zielProzent: (ergebnis.zielKalorien / max) * 100,
      gesamtProzent: (ergebnis.gesamtumsatz / max) * 100,
    };
  }, [ergebnis]);

  const aktivitaetLabel = AKTIVITAETEN.find(a => a.faktor === nAktivitaet)?.label || '';

  const fehlend = fehlendeFelder(
    ['Alter', alter, '>0'],
    ['Größe', groesse, '>0'],
    ['Gewicht', gewicht, '>0'],
  );

  return (
    <div>
      {/* Geschlecht Toggle */}
      <div className="mb-6">
        <RadioToggleGroup
          name="kalorien-geschlecht"
          legend="Geschlecht"
          options={[{ value: 'frau', label: 'Frau' }, { value: 'mann', label: 'Mann' }]}
          value={geschlecht}
          onChange={(v) => setGeschlecht(v as 'frau' | 'mann')}
        />
      </div>

      {/* Eingaben */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div>
          <label htmlFor="kalorien-alter" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Alter</label>
          <NummerEingabe id="kalorien-alter" value={alter} onChange={setAlter} placeholder="z.B. 30" einheit="Jahre" />
        </div>
        <div>
          <label htmlFor="kalorien-groesse" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Größe</label>
          <NummerEingabe id="kalorien-groesse" value={groesse} onChange={setGroesse} placeholder="z.B. 170" einheit="cm" />
        </div>
        <div>
          <label htmlFor="kalorien-gewicht" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gewicht</label>
          <NummerEingabe id="kalorien-gewicht" value={gewicht} onChange={setGewicht} placeholder="z.B. 70" einheit="kg" />
        </div>
      </div>

      {/* Aktivitätslevel */}
      <div className="mb-4">
        <label htmlFor="kalorien-select-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aktivitätslevel</label>
        <select id="kalorien-select-1"
          value={aktivitaet}
          onChange={e => setAktivitaet(e.target.value)}
          className="w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]"
        >
          {AKTIVITAETEN.map(a => (
            <option key={a.faktor} value={a.faktor}>{a.label}</option>
          ))}
        </select>
      </div>

      {/* Ziel Toggle */}
      <div className="mb-6">
        <RadioToggleGroup
          name="kalorien-ziel"
          legend="Ziel"
          options={[
            { value: 'abnehmen', label: 'Abnehmen' },
            { value: 'halten', label: 'Gewicht halten' },
            { value: 'zunehmen', label: 'Zunehmen' },
          ]}
          value={ziel}
          onChange={(v) => setZiel(v as 'abnehmen' | 'halten' | 'zunehmen')}
          fullWidth
        />
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {ergebnis && nAlter > 0 && nGroesse > 0 && nGewicht > 0 && (
        <>
          {/* Hauptergebnis */}
          <div className="result-box mb-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
              <div>
                <p className="text-white/80 text-sm mb-1">
                  Empfohlene Tageskalorien{ziel === 'abnehmen' ? ' (zum Abnehmen)' : ziel === 'zunehmen' ? ' (zum Zunehmen)' : ''}
                </p>
                <p className="text-5xl font-bold">{fmt(ergebnis.zielKalorien)} <span className="text-2xl">kcal</span></p>
              </div>
            </div>
          </div>

          {/* Minimum-Klammer-Hinweis */}
          {ergebnis.zielGeklammertAufGrundumsatz && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                <strong>Hinweis:</strong> Ihr eingegebenes Kalorienziel liegt rechnerisch unter dem Grundumsatz. Wir haben den Wert auf den Grundumsatz geklammert, da eine Aufnahme darunter gesundheitlich nicht empfohlen wird. Bei geplanter Gewichtsreduktion sind professionelle Begleitung und langsamere Defizite (≤ 500 kcal/Tag) sinnvoller.
              </p>
            </div>
          )}

          {/* Aufschlüsselung */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Aufschlüsselung</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Grundumsatz (Ruhe)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{fmt(ergebnis.grundumsatz)} kcal</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Gesamtumsatz (mit Aktivität)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{fmt(ergebnis.gesamtumsatz)} kcal</span>
              </div>
              {ergebnis.differenz !== 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ergebnis.differenz < 0 ? 'Kaloriendefizit' : 'Kalorienüberschuss'}
                  </span>
                  <span className={`font-semibold ${ergebnis.differenz < 0 ? 'text-orange-700 dark:text-orange-400' : 'text-green-700 dark:text-green-400'}`}>
                    {ergebnis.differenz > 0 ? '+' : ''}{fmt(ergebnis.differenz)} kcal
                  </span>
                </div>
              )}
            </div>

            {/* Visualisierung */}
            {balkenDaten && (
              <div className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-600">
                <div className="relative h-8 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                  {/* Grundumsatz */}
                  <div
                    className="absolute inset-y-0 left-0 bg-blue-300 dark:bg-blue-500/60 rounded-l-full"
                    style={{ width: `${balkenDaten.grundProzent}%` }}
                  />
                  {/* Bis Ziel */}
                  <div
                    className="absolute inset-y-0 left-0 bg-primary-400 dark:bg-primary-500/60 rounded-l-full"
                    style={{ width: `${balkenDaten.zielProzent}%` }}
                  />
                  {/* Bis Gesamt */}
                  {ziel !== 'halten' && (
                    <div
                      className="absolute inset-y-0 left-0 bg-gray-300 dark:bg-gray-500/40 rounded-l-full -z-0"
                      style={{ width: `${balkenDaten.gesamtProzent}%` }}
                    />
                  )}
                  {/* Ziel-Markierung */}
                  <div
                    className="absolute inset-y-0 bg-primary-400 dark:bg-primary-500/60 rounded-l-full"
                    style={{ width: `${balkenDaten.zielProzent}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-gray-600 dark:text-gray-400">
                  <span>Grundumsatz: {fmt(ergebnis.grundumsatz)}</span>
                  {ziel !== 'halten' && <span>Empfehlung: {fmt(ergebnis.zielKalorien)}</span>}
                  <span>Gesamtumsatz: {fmt(ergebnis.gesamtumsatz)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Makronährstoff-Verteilung */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Makronährstoff-Verteilung</h2>
            <div className="space-y-3">
              {/* Protein */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">Protein ({ergebnis.protein}%)</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{fmt(ergebnis.proteinGramm)} g</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-red-400 dark:bg-red-500/70 rounded-full" style={{ width: `${ergebnis.protein}%` }} />
                </div>
              </div>
              {/* Kohlenhydrate */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">Kohlenhydrate ({ergebnis.kohlenhydrate}%)</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{fmt(ergebnis.kohlenhydrateGramm)} g</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 dark:bg-amber-500/70 rounded-full" style={{ width: `${ergebnis.kohlenhydrate}%` }} />
                </div>
              </div>
              {/* Fett */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">Fett ({ergebnis.fett}%)</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{fmt(ergebnis.fettGramm)} g</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-green-400 dark:bg-green-500/70 rounded-full" style={{ width: `${ergebnis.fett}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Hinweis-Box */}
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-2">
            <p className="text-amber-800 dark:text-amber-300 text-xs">
              <strong>Hinweis:</strong> Diese Berechnung liefert Richtwerte. Individuelle Faktoren wie Muskelmasse, Stoffwechsel und Gesundheitszustand können den Bedarf beeinflussen. Konsultieren Sie bei Unsicherheit einen Arzt oder Ernährungsberater.
            </p>
          </div>

          <CrossLink href="/gesundheit/bmi-rechner" emoji="📊" text="BMI berechnen — Gewicht einordnen" />
          <CrossLink href="/gesundheit/wasserbedarf-rechner" emoji="💧" text="Täglichen Wasserbedarf berechnen" />

          <AffiliateBox programId="naturesway" context="kalorien" />

          <ErgebnisAktionen
            ergebnisText={`Kalorienbedarf: ${fmt(ergebnis.zielKalorien)} kcal/Tag (Grundumsatz: ${fmt(ergebnis.grundumsatz)} kcal, Gesamtumsatz: ${fmt(ergebnis.gesamtumsatz)} kcal)`}
            seitenTitel="Kalorienrechner"
          />

          <AiExplain
            rechnerName="Kalorienrechner"
            eingaben={{
              geschlecht,
              alter: nAlter,
              groesse: nGroesse,
              gewicht: nGewicht,
              aktivitaet: aktivitaetLabel,
              ziel,
            }}
            ergebnis={{
              grundumsatz: ergebnis.grundumsatz,
              gesamtumsatz: ergebnis.gesamtumsatz,
              zielKalorien: ergebnis.zielKalorien,
              proteinGramm: ergebnis.proteinGramm,
              kohlenhydrateGramm: ergebnis.kohlenhydrateGramm,
              fettGramm: ergebnis.fettGramm,
            }}
          />
        </>
      )}
      </ErgebnisBereich>
    </div>
  );
}
