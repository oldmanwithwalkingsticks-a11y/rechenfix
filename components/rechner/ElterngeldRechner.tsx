'use client';

import { useState, useMemo } from 'react';
import { berechneElterngeld, berechneVergleich, ELTERNGELD_EINKOMMENSGRENZE_2026, ELTERNGELD_VORGEBURT_DECKEL_2026, type ElterngeldVariante } from '@/lib/berechnungen/elterngeld';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

export default function ElterngeldRechner() {
  const [nettoVorGeburt, setNettoVorGeburt] = useState('2500');
  const [nettoDanach, setNettoDanach] = useState('0');
  const [zvEInput, setZvEInput] = useState('');
  const [variante, setVariante] = useState<ElterngeldVariante>('basis');
  const [mehrlinge, setMehrlinge] = useState(false);
  const [geschwisterbonus, setGeschwisterbonus] = useState(false);

  const nVor = parseDeutscheZahl(nettoVorGeburt);
  const nNach = parseDeutscheZahl(nettoDanach);
  const zvETrim = zvEInput.trim();
  const zvE = zvETrim === '' ? null : parseDeutscheZahl(zvETrim);
  const grenzeFormatiert = ELTERNGELD_EINKOMMENSGRENZE_2026.toLocaleString('de-DE');

  const ergebnis = useMemo(
    () => berechneElterngeld({ nettoVorGeburt: nVor, nettoDanach: nNach, variante, mehrlinge, geschwisterbonus, zvE }),
    [nVor, nNach, variante, mehrlinge, geschwisterbonus, zvE]
  );

  const vergleich = useMemo(
    () => berechneVergleich({ nettoVorGeburt: nVor, nettoDanach: nNach, variante, mehrlinge, geschwisterbonus, zvE }),
    [nVor, nNach, variante, mehrlinge, geschwisterbonus, zvE]
  );

  const fmt = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fehlend = fehlendeFelder(
    ['Nettoeinkommen vor der Geburt', nettoVorGeburt],
  );

  return (
    <div>
      {/* Elterngeld-Variante */}
      <div className="mb-5">
        <RadioToggleGroup
          name="elterngeld-variante"
          legend="Elterngeld-Variante"
          options={[
            { value: 'basis', label: 'Basiselterngeld' },
            { value: 'plus', label: 'ElterngeldPlus' },
          ]}
          value={variante}
          onChange={(v) => setVariante(v as ElterngeldVariante)}
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">
          {variante === 'basis'
            ? '12+2 Monate, 300–1.800 € pro Monat'
            : '24+4 Monate, 150–900 € pro Monat'}
        </p>
      </div>

      <CrossLink href="/gesundheit/geburtstermin-rechner" emoji="👶" text="Geburtstermin berechnen" />

      {/* Nettoeinkommen vor der Geburt */}
      <div className="mb-4">
        <label htmlFor="elterngeld-nettoeinkommen-vor-der-geburt" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Nettoeinkommen vor der Geburt (monatlich)
        </label>
        <NummerEingabe
          id="elterngeld-nettoeinkommen-vor-der-geburt"
          value={nettoVorGeburt}
          onChange={setNettoVorGeburt}
          placeholder="z. B. 2500"
          einheit="€"
        />
      </div>

      {/* Nettoeinkommen während Elternzeit */}
      <div className="mb-5">
        <label htmlFor="elterngeld-nettoeinkommen-waehrend" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Nettoeinkommen während Elternzeit (monatlich)
        </label>
        <NummerEingabe
          id="elterngeld-nettoeinkommen-waehrend"
          value={nettoDanach}
          onChange={setNettoDanach}
          placeholder="0 wenn nicht arbeitend"
          einheit="€"
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Bei Teilzeit in der Elternzeit: Ihr voraussichtliches Netto eingeben
        </p>
      </div>

      {/* zu versteuerndes Einkommen (für Anspruchsprüfung) */}
      <div className="mb-5">
        <label htmlFor="elterngeld-zve" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Zu versteuerndes Jahreseinkommen (zvE)
        </label>
        <NummerEingabe
          id="elterngeld-zve"
          value={zvEInput}
          onChange={setZvEInput}
          placeholder="z. B. 60000"
          einheit="€"
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          zvE aus Steuerbescheid. Bei Paaren: Summe beider zvE. Über {grenzeFormatiert} € kein Elterngeldanspruch (§ 1 Abs. 8 BEEG).
        </p>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Toggles */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <ToggleButton
          label="Mehrlingsgeburt"
          sublabel="Zwillinge, Drillinge etc."
          checked={mehrlinge}
          onChange={setMehrlinge}
        />
        <ToggleButton
          label="Geschwisterbonus"
          sublabel="Weiteres Kind unter 3 Jahren"
          checked={geschwisterbonus}
          onChange={setGeschwisterbonus}
        />
      </div>

      {/* Kein Anspruch — § 1 Abs. 8 BEEG */}
      {ergebnis && ergebnis.anspruchAusgeschlossen && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-2xl p-6 mb-4">
          <p className="text-base font-bold text-red-700 dark:text-red-300 mb-2">
            Kein Anspruch auf Elterngeld
          </p>
          <p className="text-sm text-red-800 dark:text-red-300 leading-relaxed">
            Ihr zu versteuerndes Jahreseinkommen (zvE) liegt über {grenzeFormatiert} €. Seit 01.04.2025 (für alle laufenden Fälle ab 01.01.2026) besteht nach <strong>§ 1 Abs. 8 BEEG</strong> kein Anspruch auf Elterngeld — die Grenze gilt sowohl für Paare als auch für Alleinerziehende.
          </p>
          <p className="text-xs text-red-700 dark:text-red-300 mt-3">
            Bezugsdauer und Ersatzrate entfallen. Der Mutterschutz-Zuschuss bleibt davon unberührt.
          </p>
        </div>
      )}

      {/* Ergebnis */}
      {ergebnis && !ergebnis.anspruchAusgeschlossen && (
        <div className="space-y-4">
          {/* zvE-Hinweis, wenn nicht angegeben */}
          {zvE === null && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3">
              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                <strong>Hinweis:</strong> Ohne Angabe des zvE keine Anspruchsprüfung — bei zvE über {grenzeFormatiert} € besteht kein Elterngeldanspruch (§ 1 Abs. 8 BEEG).
              </p>
            </div>
          )}

          {/* Hauptergebnis */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
            <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">
              Monatliches {variante === 'basis' ? 'Basiselterngeld' : 'ElterngeldPlus'}
            </p>
            <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">
              {fmt(ergebnis.monatlich)} €
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Ersatzrate: {ergebnis.ersatzrate.toLocaleString('de-DE')} %
            </p>
          </div>

          {/* Detail-Kacheln */}
          {/* W183: vorher „Gesamt-Elterngeld: monatlich × 14 (12+2 Partnermonate)“ ohne Hinweis — das stimmt nur,
              wenn beide Eltern dasselbe Netto hatten; ein Elternteil allein bekommt höchstens 12 Monatsbeträge. */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Bezugsdauer je Elternteil</p>
              <p className="text-xl font-bold text-gray-800 dark:text-gray-100">bis {ergebnis.bezugsMonateEinElternteil} Monate</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {variante === 'basis'
                  ? 'Paar zusammen bis 14 (12 + 2 Partnermonate)'
                  : 'Paar zusammen bis 28 (24 + 4 Partnermonate)'}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Gesamt für Sie allein</p>
              <p className="text-xl font-bold text-accent-700 dark:text-accent-400">{fmt(ergebnis.gesamtEinElternteil)} €</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">über {ergebnis.bezugsMonateEinElternteil} Monate</p>
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Mit {variante === 'basis' ? '2' : '4'} Partnermonaten des anderen Elternteils käme das Paar auf bis zu{' '}
            {fmt(ergebnis.gesamt)} € ({ergebnis.bezugsMonate} Monate) — aber nur, wenn der andere Elternteil dasselbe
            Netto hatte; seine Partnermonate richten sich nach seinem eigenen Einkommen (§ 4 Abs. 3 und 4 BEEG).
            Alleinerziehende können die Partnermonate selbst nehmen (§ 4c BEEG).
          </p>

          {/* Aufschlüsselung */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aufschlüsselung</p>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              <div className="px-4 py-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Relevantes Einkommen</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(ergebnis.relevantesEinkommen)} €</span>
                </div>
                {nVor > ELTERNGELD_VORGEBURT_DECKEL_2026 && nNach > 0 && (
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 text-right">
                    Vor-Geburt-Netto auf {ELTERNGELD_VORGEBURT_DECKEL_2026.toLocaleString('de-DE')} € gedeckelt (§ 2 Abs. 3 BEEG)
                  </p>
                )}
              </div>
              <div className="flex justify-between px-4 py-3 text-sm">
                <span className="text-gray-600 dark:text-gray-400">Ersatzrate</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">{ergebnis.ersatzrate.toLocaleString('de-DE')} %</span>
              </div>
              <div className="flex justify-between px-4 py-3 text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  {variante === 'basis' ? 'Basiselterngeld' : 'ElterngeldPlus'}
                </span>
                <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(ergebnis.basisBetrag)} €</span>
              </div>
              {ergebnis.geschwisterbonusBetrag > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Geschwisterbonus (+10%)</span>
                  <span className="font-medium text-green-700 dark:text-green-400">+{fmt(ergebnis.geschwisterbonusBetrag)} €</span>
                </div>
              )}
              {ergebnis.mehrlingszuschlag > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Mehrlingszuschlag</span>
                  <span className="font-medium text-green-700 dark:text-green-400">+{fmt(ergebnis.mehrlingszuschlag)} €</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-3 text-sm font-bold bg-primary-50/50 dark:bg-primary-500/5">
                <span className="text-gray-800 dark:text-gray-100">Elterngeld pro Monat</span>
                <span className="text-primary-600 dark:text-primary-400">{fmt(ergebnis.monatlich)} €</span>
              </div>
            </div>
          </div>

          {/* Vergleichstabelle */}
          {vergleich && (
            <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Vergleich: Basiselterngeld vs. ElterngeldPlus</p>
              </div>
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Vergleich: Basiselterngeld vs. ElterngeldPlus">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-700">
                      <th className="text-left px-4 py-2.5 text-gray-600 dark:text-gray-400 font-medium"><span className="sr-only">Zeitraum</span></th>
                      <th className={`text-right px-4 py-2.5 font-semibold ${variante === 'basis' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        Basiselterngeld
                      </th>
                      <th className={`text-right px-4 py-2.5 font-semibold ${variante === 'plus' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        ElterngeldPlus
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Pro Monat</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.basis.monatlich)} €</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.plus.monatlich)} €</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Bezugsdauer</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{vergleich.basis.bezugsMonate} Monate</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{vergleich.plus.bezugsMonate} Monate</td>
                    </tr>
                    {/* W183: vorher nur „Gesamt“ = Paar-Wert mit Partnermonaten. */}
                    <tr className="bg-primary-50/30 dark:bg-primary-500/5">
                      <td className="px-4 py-2.5 font-semibold text-gray-800 dark:text-gray-100">Gesamt ein Elternteil (12 / 24 Monate)</td>
                      <td className="px-4 py-2.5 text-right font-bold text-gray-800 dark:text-gray-200">{fmt(vergleich.basis.gesamtEinElternteil)} €</td>
                      <td className="px-4 py-2.5 text-right font-bold text-gray-800 dark:text-gray-200">{fmt(vergleich.plus.gesamtEinElternteil)} €</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Paar mit Partnermonaten (14 / 28), gleiches Netto</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.basis.gesamt)} €</td>
                      <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.plus.gesamt)} €</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Min/Max pro Monat</td>
                      <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">300–1.800 €</td>
                      <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">150–900 €</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4">
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              <strong>Hinweis:</strong> Vereinfachte Berechnung. Maßgeblich ist der Bescheid der Elterngeldstelle.
              Wenden Sie sich für verbindliche Auskünfte an Ihre zuständige Elterngeldstelle.
            </p>
          </div>

          <CrossLink href="/arbeit/mutterschutz-rechner" emoji="🤱" text="Mutterschutz-Fristen berechnen" />

          <ErgebnisAktionen
            ergebnisText={`${variante === 'basis' ? 'Basiselterngeld' : 'ElterngeldPlus'}: ${fmt(ergebnis.monatlich)} € / Monat, ${fmt(ergebnis.gesamtEinElternteil)} € für einen Elternteil (${ergebnis.bezugsMonateEinElternteil} Monate); Paar mit Partnermonaten bei gleichem Netto ${fmt(ergebnis.gesamt)} € (${ergebnis.bezugsMonate} Monate)`}
            seitenTitel="Elterngeld-Rechner"
            pdfDaten={[
              {
                titel: variante === 'basis' ? 'Basiselterngeld' : 'ElterngeldPlus',
                zeilen: [
                  { label: 'Relevantes Nettoeinkommen', wert: `${fmt(ergebnis.relevantesEinkommen)} €` },
                  { label: 'Ersatzrate', wert: `${ergebnis.ersatzrate.toLocaleString('de-DE')} %` },
                  { label: 'Elterngeld pro Monat', wert: `${fmt(ergebnis.monatlich)} €`, highlight: true },
                  { label: 'Bezugsmonate ein Elternteil', wert: `${ergebnis.bezugsMonateEinElternteil} Monate` },
                  { label: 'Gesamt ein Elternteil', wert: `${fmt(ergebnis.gesamtEinElternteil)} €` },
                  { label: `Paar mit Partnermonaten (${ergebnis.bezugsMonate} Monate, gleiches Netto)`, wert: `${fmt(ergebnis.gesamt)} €` },
                ],
              },
            ]}
          />
          <AiExplain
            rechnerName="Elterngeld-Rechner"
            eingaben={{
              nettoVorGeburt: nVor,
              nettoDanach: nNach,
              variante,
              mehrlinge,
              geschwisterbonus,
            }}
            ergebnis={{
              monatlich: ergebnis.monatlich,
              // W183: ein Elternteil allein vs. Paar-Wert mit Partnermonaten (gleiches Netto angenommen)
              gesamtEinElternteil: ergebnis.gesamtEinElternteil,
              bezugsMonateEinElternteil: ergebnis.bezugsMonateEinElternteil,
              gesamtPaarBeiGleichemNetto: ergebnis.gesamt,
              bezugsMonatePaar: ergebnis.bezugsMonate,
              ersatzrate: ergebnis.ersatzrate,
            }}
          />
        </div>
      )}
      </ErgebnisBereich>

      <AffiliateBox programId="cosmosdirekt" context="risikolebensversicherung" />
      {ergebnis && !ergebnis.anspruchAusgeschlossen && (
        <AffiliateBox programId="wiso" context="mutterschutz" variant="compact" />
      )}
    </div>
  );
}

function ToggleButton({
  label,
  sublabel,
  checked,
  onChange,
}: {
  label: string;
  sublabel: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex-1 flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
        checked
          ? 'border-primary-300 dark:border-primary-500/50 bg-primary-50 dark:bg-primary-500/10'
          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
      }`}
    >
      <div className={`w-10 h-6 rounded-full shrink-0 relative transition-colors duration-200 ${
        checked ? 'bg-green-500' : 'bg-red-400'
      }`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`} />
      </div>
      <div>
        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{label}</p>
        <p className="text-xs text-gray-600 dark:text-gray-400">{sublabel}</p>
      </div>
    </button>
  );
}
