'use client';

import { useMemo, useState } from 'react';
import {
  berechneHeizkosten, getAlleEnergietraeger, vergleicheHeizkosten, type Energietraeger,
} from '@/lib/berechnungen/heizkosten';
import {
  gleicheWaerme, JAZ_GEMESSEN, NUTZUNGSGRAD, preisHinweis, VERBRAUCH_BAUJAHR, VERBRAUCH_GAS, WAERMEVERBRAUCH, type Baujahr,
} from '@/lib/berechnungen/heizpreise';
import { clampInputValue, formatEingabe, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';

const TRAEGER = getAlleEnergietraeger();
const VORGABE_PREISE = Object.fromEntries(TRAEGER.map((t) => [t.key, formatEingabe(t.preis)])) as Record<Energietraeger, string>;
const BAUJAHRE = Object.keys(VERBRAUCH_BAUJAHR) as Baujahr[];

const FLAECHE_MAX = 1000;
const VERBRAUCH_MAX = 1000;
const PREIS_MAX = 200;

const prozent = (n: number) => `${Math.round(n * 100)} %`;

export default function HeizkostenRechner() {
  const [wohnflaeche, setWohnflaeche] = useState('80');
  const [energietraeger, setEnergietraeger] = useState<Energietraeger>('gas');
  // Verbrauch, wie er eingegeben wurde. Für die anderen Energieträger rechnet der Rechner ihn auf dieselbe Wärme um.
  const [basis, setBasis] = useState<{ traeger: Energietraeger; wert: string }>({ traeger: 'gas', wert: String(VERBRAUCH_GAS) });
  const [preise, setPreise] = useState<Record<Energietraeger, string>>(VORGABE_PREISE);

  const basisZahl = parseDeutscheZahl(basis.wert);
  const verbrauch = energietraeger === basis.traeger
    ? basis.wert
    : basisZahl > 0 ? formatEingabe(gleicheWaerme(basisZahl, basis.traeger, energietraeger)) : basis.wert;
  const preis = preise[energietraeger];

  const flaecheZahl = parseDeutscheZahl(wohnflaeche);
  const verbrauchZahl = parseDeutscheZahl(verbrauch);
  const preisZahl = parseDeutscheZahl(preis);

  const fehlend = [
    !(flaecheZahl > 0) && 'Wohnfläche',
    !(verbrauchZahl > 0) && 'Verbrauch',
    !(preisZahl > 0) && 'Energiepreis',
  ].filter(Boolean) as string[];

  const ergebnis = useMemo(
    () => fehlend.length > 0 ? null : berechneHeizkosten({
      wohnflaeche: flaecheZahl, energietraeger, verbrauchProQm: verbrauchZahl, preisProKwh: preisZahl,
    }),
    [fehlend.length, flaecheZahl, energietraeger, verbrauchZahl, preisZahl],
  );

  const vergleich = useMemo(() => {
    if (!ergebnis) return [];
    const eigene = Object.fromEntries(
      TRAEGER.map((t) => [t.key, parseDeutscheZahl(preise[t.key])]).filter(([, p]) => (p as number) > 0),
    ) as Partial<Record<Energietraeger, number>>;
    return vergleicheHeizkosten(flaecheZahl, basisZahl, basis.traeger, eigene);
  }, [ergebnis, flaecheZahl, basisZahl, basis.traeger, preise]);

  const fmt = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const label = TRAEGER.find((t) => t.key === energietraeger)!.label;

  return (
    <div>
      <div className="mb-4">
        <label htmlFor="heizkosten-wohnflaeche" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Wohnfläche</label>
        <NummerEingabe
          id="heizkosten-wohnflaeche" value={wohnflaeche} min={0} max={FLAECHE_MAX} placeholder="80" einheit="m²"
          onChange={(v) => setWohnflaeche(clampInputValue(v, 0, FLAECHE_MAX))}
        />
      </div>

      <div className="mb-5" role="group" aria-labelledby="heizkosten-traeger">
        <p id="heizkosten-traeger" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Energieträger</p>
        <div className="flex flex-wrap gap-2">
          {TRAEGER.map((e) => (
            <button type="button" aria-pressed={energietraeger === e.key}
              key={e.key}
              onClick={() => setEnergietraeger(e.key)}
              className={`px-3 py-2 min-h-[48px] rounded-xl text-sm font-medium transition-all ${
                energietraeger === e.key
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="heizkosten-verbrauch" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {energietraeger === 'waermepumpe' ? 'Stromverbrauch im Jahr' : 'Verbrauch im Jahr'}
          </label>
          <NummerEingabe
            id="heizkosten-verbrauch" value={verbrauch} min={0} max={VERBRAUCH_MAX} placeholder={String(VERBRAUCH_GAS)} einheit="kWh/m²"
            onChange={(v) => setBasis({ traeger: energietraeger, wert: clampInputValue(v, 0, VERBRAUCH_MAX) })}
          />
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            {energietraeger === 'waermepumpe'
              ? `Nur der Strom. Aus einer Kilowattstunde macht eine Luft-Wasser-Wärmepumpe im Schnitt ${formatEingabe(JAZ_GEMESSEN.luft.mittel)} kWh Wärme.`
              : `Steht in der Abrechnung oder im Energieausweis. ${WAERMEVERBRAUCH.jahr} verbrauchten Wohngebäude im Schnitt ${WAERMEVERBRAUCH.tatsaechlich} kWh, umgerechnet auf einen durchschnittlichen Winter ${WAERMEVERBRAUCH.witterungsbereinigt}.`}
          </p>
        </div>
        <div>
          <label htmlFor="heizkosten-energiepreis" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Energiepreis mit Grundpreis
          </label>
          <NummerEingabe
            id="heizkosten-energiepreis" value={preis} min={0} max={PREIS_MAX} placeholder={VORGABE_PREISE[energietraeger]} einheit="ct/kWh"
            onChange={(v) => setPreise({ ...preise, [energietraeger]: clampInputValue(v, 0, PREIS_MAX) })}
          />
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{preisHinweis(energietraeger)}</p>
        </div>
      </div>

      <div className="mb-6" role="group" aria-labelledby="heizkosten-baujahr">
        <p id="heizkosten-baujahr" className="text-sm text-gray-700 dark:text-gray-300 mb-2">Verbrauch nicht zur Hand? Schätzwert nach Baujahr des Hauses:</p>
        <div className="flex flex-wrap gap-2">
          {BAUJAHRE.map((b) => {
            const wert = String(VERBRAUCH_BAUJAHR[b].verbrauch);
            const aktiv = basis.traeger === 'gas' && basis.wert === wert;
            return (
              <button type="button" key={b} aria-pressed={aktiv}
                onClick={() => setBasis({ traeger: 'gas', wert })}
                className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-medium transition-all ${
                  aktiv
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
                }`}
              >
                {VERBRAUCH_BAUJAHR[b].label}
              </button>
            );
          })}
        </div>
      </div>

      {!ergebnis && (
        <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Noch kein Ergebnis</p>
          <p className="text-amber-800 dark:text-amber-300 text-sm">Bitte ausfüllen: {fehlend.join(', ')}.</p>
        </div>
      )}

      {ergebnis && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
            <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">Heizkosten pro Jahr</p>
            <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">{fmt(ergebnis.kostenJahr)} €</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Pro Monat</p>
              <p className="text-lg font-bold text-gray-800 dark:text-gray-100">{fmt(ergebnis.kostenMonat)} €</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Pro m²/Jahr</p>
              <p className="text-lg font-bold text-gray-800 dark:text-gray-100">{fmt(ergebnis.kostenProQm)} €</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Verbrauch</p>
              <p className="text-lg font-bold text-gray-800 dark:text-gray-100">{ergebnis.verbrauchGesamt.toLocaleString('de-DE')} kWh</p>
            </div>
          </div>

          <ErgebnisAktionen
            ergebnisText={`Heizkosten pro Jahr mit ${label}: ${fmt(ergebnis.kostenJahr)} € (${fmt(ergebnis.kostenMonat)} €/Monat, ${fmt(ergebnis.kostenProQm)} €/m²)`}
            seitenTitel="Heizkostenrechner"
          />
          <AiExplain
            rechnerName="Heizkosten-Rechner"
            eingaben={{
              wohnflaeche: `${formatEingabe(flaecheZahl)} m²`,
              energietraeger: label,
              verbrauchProQm: `${formatEingabe(verbrauchZahl)} kWh je m² und Jahr`,
              preisProKwh: `${formatEingabe(preisZahl)} ct/kWh`,
            }}
            ergebnis={{
              kostenJahr: ergebnis.kostenJahr,
              kostenMonat: ergebnis.kostenMonat,
              kostenProQm: ergebnis.kostenProQm,
              verbrauchGesamt: ergebnis.verbrauchGesamt,
              vergleichProJahr: Object.fromEntries(vergleich.map((v) => [v.label, `${Math.round(v.kostenJahr)} €`])),
            }}
          />

          {/* Vergleichstabelle */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Gleiche Wärme, andere Heizung: {formatEingabe(flaecheZahl)} m²</p>
            </div>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Kosten nach Energieträger">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <th className="text-left px-4 py-2.5 text-gray-600 dark:text-gray-400 font-medium">Energieträger</th>
                    <th className="text-right px-4 py-2.5 text-gray-600 dark:text-gray-400 font-medium">kWh/m²</th>
                    <th className="text-right px-4 py-2.5 text-gray-600 dark:text-gray-400 font-medium">ct/kWh</th>
                    <th className="text-right px-4 py-2.5 text-gray-600 dark:text-gray-400 font-medium">Kosten/Jahr</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {vergleich.map((e) => (
                    <tr key={e.key} className={energietraeger === e.key ? 'bg-primary-50/50 dark:bg-primary-500/5' : ''}>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">
                        {e.label} {energietraeger === e.key && '←'}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">{formatEingabe(e.verbrauchProQm)}</td>
                      <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">{formatEingabe(e.preisProKwh)}</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">{fmt(e.kostenJahr)} €</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700">
              Aus Ihrem Verbrauch umgerechnet. Von der eingekauften Energie kommen als Wärme an: Gas {prozent(NUTZUNGSGRAD.gas)}, Öl{' '}
              {prozent(NUTZUNGSGRAD.oel)}, Fernwärme {prozent(NUTZUNGSGRAD.fernwaerme)}, Pellets {prozent(NUTZUNGSGRAD.pellets)}. Eine
              Luft-Wasser-Wärmepumpe macht aus einer Kilowattstunde Strom {formatEingabe(JAZ_GEMESSEN.luft.mittel)} kWh Wärme, gemessen im Schnitt in
              Bestandsgebäuden. Nur Energie, ohne Wartung und Anschaffung.
            </p>
          </div>

          <CrossLink href="/wohnen/nebenkosten-rechner" emoji="🏠" text="Alle Nebenkosten berechnen" />
          <CrossLink href="/wohnen/waermepumpen-rechner" emoji="🔥" text="Lohnt sich der Umstieg auf eine Wärmepumpe?" />
        </div>
      )}
    </div>
  );
}
