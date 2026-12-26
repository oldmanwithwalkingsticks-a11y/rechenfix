'use client';

import { useState, useMemo } from 'react';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import { berechneKrankengeld } from '@/lib/berechnungen/krankengeld';

export default function KrankengeldRechner() {
  const [brutto, setBrutto] = useState('3500');
  const [netto, setNetto] = useState('2350');
  const [kinder, setKinder] = useState(true);
  // W183: Kinder unter 25 für den PV-Abschlag ab dem 2. Kind (§ 55 Abs. 3 SGB XI).
  const [kinderUnter25, setKinderUnter25] = useState('1');
  const [versicherung, setVersicherung] = useState<'gesetzlich' | 'privat'>('gesetzlich');

  // W183: Rechnung in lib/berechnungen/krankengeld.ts. Vorher inline mit 6,15 % (kinderlos 6,45 %)
  // Abzug — nur die Hälfte des Versichertenanteils; richtig RV 9,3 % + ALV 1,3 % + PV 1,8 % (+ 0,6 %).
  const ergebnis = useMemo(() => {
    const r = berechneKrankengeld({
      bruttoMonat: parseDeutscheZahl(brutto),
      nettoMonat: parseDeutscheZahl(netto),
      hatKinder: kinder,
      kinderUnter25: parseInt(kinderUnter25, 10) || 0,
    });
    return {
      ...r,
      neTag: r.nettoTag,
      krankengeldNetto: r.krankengeldNettoTag,
    };
  }, [brutto, netto, kinder, kinderUnter25]);
  const fmtProzent = (n: number) =>
    (n * 100).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

  const fmt = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const fmt2 = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fehlend = fehlendeFelder(
    ['Monatliches Bruttogehalt', brutto, '>0'],
    ['Monatliches Nettogehalt', netto, '>0'],
  );

  return (
    <div>
      <div className="space-y-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
        <div>
          <label htmlFor="krankengeld-monatliches-bruttogehalt" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Monatliches Bruttogehalt</label>
          <NummerEingabe id="krankengeld-monatliches-bruttogehalt" value={brutto} onChange={setBrutto} einheit="€" />
        </div>
        <div>
          <label htmlFor="krankengeld-monatliches-nettogehalt" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Monatliches Nettogehalt</label>
          <NummerEingabe id="krankengeld-monatliches-nettogehalt" value={netto} onChange={setNetto} einheit="€" />
        </div>
        <div>
          <RadioToggleGroup
            name="krankengeld-kinder"
            legend="Kinder"
            options={[
              { value: 'ja', label: 'Ja' },
              { value: 'nein', label: 'Nein (kinderlos-Zuschlag)' },
            ]}
            value={kinder ? 'ja' : 'nein'}
            onChange={(v) => setKinder(v === 'ja')}
          />
        </div>
        {kinder && (
          <div>
            <label htmlFor="krankengeld-kinder-unter25" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Davon Kinder unter 25 Jahren (Pflegeversicherung)
            </label>
            <select
              id="krankengeld-kinder-unter25"
              value={kinderUnter25}
              onChange={e => setKinderUnter25(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
            >
              <option value="0">keine (alle Kinder 25 oder älter)</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5 oder mehr</option>
            </select>
          </div>
        )}
        <div>
          <RadioToggleGroup
            name="krankengeld-versicherung"
            legend="Art der Versicherung"
            options={[
              { value: 'gesetzlich', label: 'Gesetzlich' },
              { value: 'privat', label: 'Privat' },
            ]}
            value={versicherung}
            onChange={(v) => setVersicherung(v as 'gesetzlich' | 'privat')}
          />
        </div>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {versicherung === 'privat' ? (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="text-amber-800 dark:text-amber-300 text-sm">
            <strong>ℹ️ Privat Versicherte</strong> erhalten kein gesetzliches Krankengeld, sondern <strong>Krankentagegeld</strong> je nach individuellem Tarif Ihrer PKV. Bitte fragen Sie die Höhe direkt bei Ihrem Versicherer an.
          </p>
        </div>
      ) : (
        <>
          <div className="result-box mb-6">
            <p className="text-white/80 text-sm mb-1">Netto-Krankengeld pro Monat</p>
            <p className="text-5xl font-bold">{fmt(ergebnis.krankengeldNettoMonat)} €</p>
            <p className="text-white/80 text-sm mt-1">
              {fmt2(ergebnis.krankengeldNetto)} € / Tag · Einkommensverlust: {fmt(ergebnis.verlust)} € ({fmt2(ergebnis.verlustProzent)} %)
            </p>
            {/* W183: Abzüge sichtbar machen (vorher nicht angezeigt, intern 6,15 %). */}
            <p className="text-white/80 text-xs mt-2">
              Brutto-Krankengeld {fmt2(ergebnis.krankengeldBruttoTag)} € / Tag, davon ab {fmtProzent(ergebnis.svSatz)} %
              (Rente {fmtProzent(ergebnis.rvSatz)} %, Arbeitslosen {fmtProzent(ergebnis.avSatz)} %, Pflege {fmtProzent(ergebnis.pvSatz)} %)
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mb-6">
            <div className="px-4 pt-4 pb-1"><h2 className="font-bold text-gray-700 dark:text-gray-200">Vergleich</h2></div>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Vergleich">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/30 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    <th className="px-3 py-2 text-left"><span className="sr-only">Zeitraum</span></th>
                    <th className="px-3 py-2 text-right">Netto-Gehalt</th>
                    <th className="px-3 py-2 text-right">Krankengeld</th>
                    <th className="px-3 py-2 text-right">Differenz</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  <tr>
                    <td className="px-3 py-2.5 text-gray-600 dark:text-gray-400">pro Tag</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt2(ergebnis.neTag)} €</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt2(ergebnis.krankengeldNetto)} €</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">−{fmt2(ergebnis.neTag - ergebnis.krankengeldNetto)} €</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 text-gray-600 dark:text-gray-400">pro Monat</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(parseDeutscheZahl(netto))} €</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(ergebnis.krankengeldNettoMonat)} €</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">−{fmt(ergebnis.verlust)} € ({fmt2(ergebnis.verlustProzent)} %)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-2">Timeline</h2>
            <div className="text-xs text-gray-700 dark:text-gray-300 space-y-1">
              <p><strong>Tag 1 – 42 (6 Wochen):</strong> Lohnfortzahlung durch Arbeitgeber (volles Gehalt)</p>
              <p><strong>Ab Tag 43:</strong> Krankengeld durch Krankenkasse</p>
              <p><strong>Maximal:</strong> 78 Wochen (546 Tage) innerhalb von 3 Jahren für dieselbe Krankheit</p>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
            <p className="text-amber-800 dark:text-amber-300 text-xs">
              <strong>ℹ️ Progressionsvorbehalt:</strong> Krankengeld ist steuerfrei, erhöht aber Ihren persönlichen Steuersatz. In der Steuererklärung kann es zu einer Nachzahlung kommen. Nach 78 Wochen Krankengeld kann eine Erwerbsminderungsrente oder Arbeitslosengeld in Frage kommen.
            </p>
          </div>
        </>
      )}

      <CrossLink href="/finanzen/brutto-netto-rechner" emoji="💰" text="Brutto-Netto berechnen" />
      <CrossLink href="/finanzen/buergergeld-rechner" emoji="🏛️" text="Bürgergeld berechnen" />
      <CrossLink href="/finanzen/pflegegeld-rechner" emoji="🤲" text="Pflegegeld berechnen" />

      <ErgebnisAktionen
        ergebnisText={versicherung === 'gesetzlich' ? `Krankengeld: ${fmt(ergebnis.krankengeldNettoMonat)} €/Monat · Einkommensverlust ${fmt(ergebnis.verlust)} € (${fmt2(ergebnis.verlustProzent)} %)` : 'Privat versichert — Krankentagegeld je nach Tarif'}
        seitenTitel="Krankengeld-Rechner"
        pdfDaten={versicherung === 'gesetzlich' ? [
          {
            titel: 'Krankengeld (gesetzlich)',
            zeilen: [
              { label: 'Krankengeld pro Tag (netto)', wert: `${fmt2(ergebnis.krankengeldNetto)} €` },
              { label: 'Krankengeld pro Monat (netto)', wert: `${fmt(ergebnis.krankengeldNettoMonat)} €`, highlight: true },
            ],
          },
          {
            titel: 'Einkommensverlust',
            zeilen: [
              { label: 'Monatlicher Verlust', wert: `- ${fmt(ergebnis.verlust)} € (${fmt2(ergebnis.verlustProzent)} %)` },
            ],
          },
        ] : undefined}
      />

      <AiExplain
        rechnerName="Krankengeld-Rechner"
        eingaben={{
          Bruttogehalt: `${fmt(parseDeutscheZahl(brutto))} €`,
          Nettogehalt: `${fmt(parseDeutscheZahl(netto))} €`,
          Kinder: kinder ? `Ja (${kinderUnter25} unter 25)` : 'Nein',
          Versicherung: versicherung,
        }}
        ergebnis={versicherung === 'gesetzlich' ? {
          'Krankengeld Netto/Monat': `${fmt(ergebnis.krankengeldNettoMonat)} €`,
          'Krankengeld Netto/Tag': `${fmt2(ergebnis.krankengeldNetto)} €`,
          'Abzüge vom Krankengeld': `${fmtProzent(ergebnis.svSatz)} % (RV, ALV, PV)`,
          Einkommensverlust: `${fmt(ergebnis.verlust)} € (${fmt2(ergebnis.verlustProzent)} %)`,
        } : {
          Hinweis: 'Privat Versicherte: Krankentagegeld je nach PKV-Tarif',
        }}
      />
      </ErgebnisBereich>

    </div>
  );
}
