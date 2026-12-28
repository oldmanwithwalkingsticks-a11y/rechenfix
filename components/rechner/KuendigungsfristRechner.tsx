'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { berechneKuendigungsfrist } from '@/lib/berechnungen/kuendigungsfrist';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import NummerEingabe from '@/components/ui/NummerEingabe';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import { clampInputValue, clampInputValueOnBlur, parseDeutscheZahl } from '@/lib/zahlenformat';
import { isoLokal } from '@/lib/datum-lokal';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import { useMounted } from '@/lib/hooks/useMounted';

const FELD = 'w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]';
const LABEL = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';
const MAX_ANZAHL = { wochen: 52, monate: 12 };

// W189: lokales Datum statt toISOString() (UTC), sonst stand kurz nach Mitternacht noch das gestrige im Feld.
function defaultBeschaeftigtSeit(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 3);
  return isoLokal(d);
}

function fmtDatum(d: Date): string {
  return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtDatumKurz(d: Date): string {
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function KuendigungsfristRechner() {
  const [kuendiger, setKuendiger] = useState<'arbeitnehmer' | 'arbeitgeber'>('arbeitnehmer');
  // Datums-States leer initialisiert, um SSG-Hydration-Mismatch zu vermeiden.
  // Defaults werden erst im useEffect client-seitig gesetzt.
  const [beschaeftigtSeit, setBeschaeftigtSeit] = useState('');
  const [probezeit, setProbezeit] = useState(false);
  const [probezeitDauer, setProbezeitDauer] = useState<3 | 6>(6);
  const [kuendigungsDatum, setKuendigungsDatum] = useState('');
  const [grundlage, setGrundlage] = useState<'gesetz' | 'vertrag'>('gesetz');
  const [staffelFuerBeide, setStaffelFuerBeide] = useState(false);
  const [fristAnzahl, setFristAnzahl] = useState('3');
  const [fristEinheit, setFristEinheit] = useState<'wochen' | 'monate'>('monate');
  const [fristTermin, setFristTermin] = useState<'tag' | 'mitteOderEnde' | 'monatsende' | 'quartalsende' | 'halbjahresende'>('monatsende');
  const [fristQuelle, setFristQuelle] = useState<'arbeitsvertrag' | 'tarifvertrag'>('arbeitsvertrag');
  const mounted = useMounted();

  useEffect(() => {
    setBeschaeftigtSeit(defaultBeschaeftigtSeit());
    setKuendigungsDatum(isoLokal(new Date()));
  }, []);

  const arbeitgeber = kuendiger === 'arbeitgeber';
  const ausVertrag = grundlage === 'vertrag';
  const fristZahl = parseDeutscheZahl(fristAnzahl);
  const ganzeFrist = Number.isInteger(fristZahl);
  const anzahl = ganzeFrist ? fristZahl : 0; // vorher parseInt: aus „2,5“ wurde still 2

  const ergebnis = useMemo(
    () =>
      berechneKuendigungsfrist({
        kuendiger,
        beschaeftigtSeit,
        probezeit,
        probezeitDauer,
        kuendigungsDatum,
        staffelFuerBeide: !ausVertrag && staffelFuerBeide,
        eigeneFrist: ausVertrag && anzahl > 0
          ? { anzahl, einheit: fristEinheit, termin: fristTermin, quelle: fristQuelle }
          : undefined,
      }),
    [kuendiger, beschaeftigtSeit, probezeit, probezeitDauer, kuendigungsDatum, staffelFuerBeide, ausVertrag, anzahl, fristEinheit, fristTermin, fristQuelle],
  );

  // Zeitleiste: Heute, Zugang und Ende in der Reihenfolge des Kalenders, farbig ist die Kündigungsfrist
  const zeitleiste = useMemo(() => {
    if (!ergebnis) return null;
    const heute = new Date();
    heute.setHours(0, 0, 0, 0);
    const punkte = [
      { name: 'Heute', datum: heute, ende: false },
      { name: 'Zugang der Kündigung', datum: ergebnis.kuendigungsDatum, ende: false },
      { name: 'Ende', datum: ergebnis.ende, ende: true },
    ].sort((a, b) => a.datum.getTime() - b.datum.getTime());
    const erster = punkte[0].datum.getTime();
    const spanne = Math.max(1, punkte[2].datum.getTime() - erster);
    const lage = (d: Date) => ((d.getTime() - erster) / spanne) * 100;
    return { punkte, links: lage(ergebnis.kuendigungsDatum), breite: lage(ergebnis.ende) - lage(ergebnis.kuendigungsDatum) };
  }, [ergebnis]);

  const fehlend = fehlendeFelder(
    mounted && ['Beschäftigt seit', beschaeftigtSeit, 'datum'],
    mounted && ['Zugang der Kündigung', kuendigungsDatum, 'datum'],
    ausVertrag && (ganzeFrist ? ['Länge der Frist', fristAnzahl, '>0'] : ['Länge der Frist (nur ganze Wochen oder Monate)', '']),
  );

  return (
    <div>
      {/* Wer kündigt? */}
      <div className="mb-6">
        <RadioToggleGroup
          name="kuendigungsfrist-wer"
          legend="Wer kündigt?"
          columns={2}
          options={[
            { value: 'arbeitnehmer', label: 'Ich kündige (Arbeitnehmer)' },
            { value: 'arbeitgeber', label: 'Mir wird gekündigt (Arbeitgeber)' },
          ]}
          value={kuendiger}
          onChange={v => setKuendiger(v as 'arbeitnehmer' | 'arbeitgeber')}
        />
      </div>

      {/* Beschäftigt seit + Zugang */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="kuendigungsfrist-beschaeftigt-seit" className={LABEL}>Beschäftigt seit</label>
          <input
            id="kuendigungsfrist-beschaeftigt-seit"
            type="date"
            value={beschaeftigtSeit}
            onChange={e => setBeschaeftigtSeit(e.target.value)}
            className={FELD}
          />
          {ergebnis && fehlend.length === 0 && (
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
              Betriebszugehörigkeit beim Zugang: {ergebnis.betriebszugehoerigkeitText}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="kuendigungsfrist-kuendigungsdatum" className={LABEL}>Zugang der Kündigung</label>
          <input
            id="kuendigungsfrist-kuendigungsdatum"
            type="date"
            value={kuendigungsDatum}
            onChange={e => setKuendigungsDatum(e.target.value)}
            className={FELD}
          />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            Tag, an dem das Schreiben übergeben wird oder im Briefkasten liegt
          </p>
        </div>
      </div>

      {/* Probezeit */}
      <div className="mb-4">
        <RadioToggleGroup
          name="kuendigungsfrist-probezeit"
          legend="Probezeit vereinbart?"
          options={[{ value: 'nein', label: 'Nein' }, { value: 'ja', label: 'Ja' }]}
          value={probezeit ? 'ja' : 'nein'}
          onChange={v => setProbezeit(v === 'ja')}
        />
      </div>

      {probezeit && (
        <div className="mb-4">
          <label htmlFor="kuendigungsfrist-select-1" className={LABEL}>Probezeit-Dauer</label>
          <select id="kuendigungsfrist-select-1"
            value={probezeitDauer}
            onChange={e => setProbezeitDauer(parseInt(e.target.value) as 3 | 6)}
            className={FELD}
          >
            <option value={3}>3 Monate</option>
            <option value={6}>6 Monate</option>
          </select>
        </div>
      )}

      {/* Gesetz oder Vertrag */}
      <div className="mb-4">
        <RadioToggleGroup
          name="kuendigungsfrist-grundlage"
          legend="Welche Frist gilt?"
          columns={2}
          options={[
            { value: 'gesetz', label: 'Gesetzliche Frist' },
            { value: 'vertrag', label: 'Frist aus dem Vertrag' },
          ]}
          value={grundlage}
          onChange={v => setGrundlage(v as 'gesetz' | 'vertrag')}
        />
      </div>

      {!ausVertrag && !arbeitgeber && (
        <div className="mb-6">
          <RadioToggleGroup
            name="kuendigungsfrist-beide"
            legend="Gelten die längeren Fristen des Arbeitgebers laut Vertrag auch für Sie?"
            options={[{ value: 'nein', label: 'Nein' }, { value: 'ja', label: 'Ja' }]}
            value={staffelFuerBeide ? 'ja' : 'nein'}
            onChange={v => setStaffelFuerBeide(v === 'ja')}
          />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            Im Vertrag steht dann sinngemäß: Verlängert sich die Kündigungsfrist für den Arbeitgeber, gilt das auch für den Arbeitnehmer.
          </p>
        </div>
      )}

      {ausVertrag && (
        <div className="mb-6 bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div>
              <label htmlFor="kuendigungsfrist-anzahl" className={LABEL}>Länge der Frist</label>
              <NummerEingabe
                id="kuendigungsfrist-anzahl"
                value={fristAnzahl}
                onChange={v => setFristAnzahl(clampInputValue(v, 1, MAX_ANZAHL[fristEinheit]))}
                onBlur={v => setFristAnzahl(clampInputValueOnBlur(v, 1, MAX_ANZAHL[fristEinheit]))}
                min={1}
                max={MAX_ANZAHL[fristEinheit]}
                className={FELD}
              />
            </div>
            <div>
              <label htmlFor="kuendigungsfrist-einheit" className={LABEL}>Einheit</label>
              <select
                id="kuendigungsfrist-einheit"
                value={fristEinheit}
                onChange={e => {
                  const neu = e.target.value as 'wochen' | 'monate';
                  setFristEinheit(neu);
                  setFristAnzahl(alt => clampInputValue(alt, 1, MAX_ANZAHL[neu]));
                }}
                className={FELD}
              >
                <option value="wochen">Wochen</option>
                <option value="monate">Monate</option>
              </select>
            </div>
            <div>
              <label htmlFor="kuendigungsfrist-termin" className={LABEL}>Endet</label>
              <select
                id="kuendigungsfrist-termin"
                value={fristTermin}
                onChange={e => setFristTermin(e.target.value as typeof fristTermin)}
                className={FELD}
              >
                <option value="tag">an jedem Tag</option>
                <option value="mitteOderEnde">am 15. oder Monatsende</option>
                <option value="monatsende">am Monatsende</option>
                <option value="quartalsende">am Quartalsende</option>
                <option value="halbjahresende">am 30. Juni oder 31. Dezember</option>
              </select>
            </div>
          </div>
          <RadioToggleGroup
            name="kuendigungsfrist-quelle"
            legend="Wo steht diese Frist?"
            columns={2}
            options={[
              { value: 'arbeitsvertrag', label: 'Im Arbeitsvertrag' },
              { value: 'tarifvertrag', label: 'Im Tarifvertrag' },
            ]}
            value={fristQuelle}
            onChange={v => setFristQuelle(v as 'arbeitsvertrag' | 'tarifvertrag')}
          />
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
            Ein Tarifvertrag darf kürzere Fristen vorsehen als das Gesetz, ein Arbeitsvertrag nur in wenigen Fällen.
          </p>
        </div>
      )}

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {ergebnis && (
        <>
          {/* Hauptergebnis */}
          <div className="result-box mb-6">
            <p className="text-white/80 text-sm mb-1">Frühestes Ende des Arbeitsverhältnisses</p>
            <p className="text-4xl sm:text-5xl font-bold">{fmtDatum(ergebnis.ende)}</p>
          </div>

          {ergebnis.freitagDavor && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              Das Ende fällt auf ein Wochenende. Wer von Montag bis Freitag arbeitet, hat seinen letzten Arbeitstag am {fmtDatum(ergebnis.freitagDavor)}. Feiertage und Resturlaub sind nicht berücksichtigt.
            </p>
          )}

          {/* Details */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Details</h2>
            <div className="space-y-3">
              {[
                ['Kündigungsfrist', ergebnis.kuendigungsFristText],
                ['Rechtsgrundlage', ergebnis.rechtsgrundlage],
                ['Betriebszugehörigkeit beim Zugang', ergebnis.betriebszugehoerigkeitText],
                ['Tage bis zum Ende', ergebnis.verbleibendeKalendertage === null ? 'Das Datum liegt in der Vergangenheit' : `${ergebnis.verbleibendeKalendertage} ${ergebnis.verbleibendeKalendertage === 1 ? 'Tag' : 'Tage'}`],
              ].map(([name, wert]) => (
                <div key={name} className="flex flex-wrap justify-between gap-x-4 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">{name}</span>
                  <span className="ml-auto font-semibold text-gray-800 dark:text-gray-200 text-right">{wert}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <Link
                  href="/arbeit/urlaubstage-rechner"
                  className="text-sm text-primary-600 dark:text-primary-400 underline"
                >
                  Prüfen Sie Ihren Resturlaub → Urlaubstage-Rechner
                </Link>
              </div>
            </div>
          </div>

          {/* Zeitleiste */}
          {zeitleiste && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 sm:p-5 mb-6">
              <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Zeitleiste</h2>
              <div className="h-2 bg-gray-200 dark:bg-gray-600 rounded-full relative">
                <div
                  className="absolute inset-y-0 bg-primary-400 dark:bg-primary-500 rounded-full"
                  style={{ left: `${zeitleiste.links}%`, width: `${zeitleiste.breite}%` }}
                />
              </div>
              <div className="flex justify-between gap-1 mt-3 text-xs text-gray-600 dark:text-gray-400">
                {zeitleiste.punkte.map(p => (
                  <div key={p.name} className="text-center">
                    <div className={`font-semibold ${p.ende ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300'}`}>{p.name}</div>
                    <div>{fmtDatumKurz(p.datum)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hinweise */}
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
            <h2 className="font-bold text-amber-800 dark:text-amber-300 text-sm mb-2">Was jetzt wichtig ist</h2>
            <ul className="space-y-2">
              {ergebnis.hinweise.map(h => (
                <li key={h.titel} className="text-amber-800 dark:text-amber-300 text-sm">
                  <strong>{h.titel}:</strong> {h.text}
                </li>
              ))}
            </ul>
          </div>

          {/* Affiliate — besonders bei AG-Kündigung */}
          {arbeitgeber && (
            <AffiliateBox programId="ks-auxilia" context="kuendigung" />
          )}

          <CrossLink href="/arbeit/abfindungsrechner" emoji="💰" text="Abfindung berechnen — wie viel steht Ihnen zu?" />
          <CrossLink href="/arbeit/urlaubstage-rechner" emoji="🏖️" text="Resturlaub berechnen" />

          <ErgebnisAktionen
            ergebnisText={`Ende des Arbeitsverhältnisses: ${fmtDatum(ergebnis.ende)} | Kündigungsfrist: ${ergebnis.kuendigungsFristText} | Betriebszugehörigkeit beim Zugang: ${ergebnis.betriebszugehoerigkeitText} | ${ergebnis.rechtsgrundlage}`}
            seitenTitel="Kündigungsfrist-Rechner"
          />

          <AiExplain
            rechnerName="Kündigungsfrist-Rechner"
            eingaben={{
              kuendiger: arbeitgeber ? 'Arbeitgeber' : 'Arbeitnehmer',
              beschaeftigtSeit,
              probezeit: probezeit ? `Ja (${probezeitDauer} Monate)` : 'Nein',
              zugangDerKuendigung: kuendigungsDatum,
              fristgrundlage: ausVertrag ? `Frist aus dem ${fristQuelle === 'tarifvertrag' ? 'Tarifvertrag' : 'Arbeitsvertrag'}` : 'Gesetz',
            }}
            ergebnis={{
              endeDesArbeitsverhaeltnisses: fmtDatum(ergebnis.ende),
              kuendigungsfrist: ergebnis.kuendigungsFristText,
              rechtsgrundlage: ergebnis.rechtsgrundlage,
              betriebszugehoerigkeitBeimZugang: ergebnis.betriebszugehoerigkeitText,
              arbeitsuchendMeldenBis: fmtDatum(ergebnis.arbeitsuchendBis),
              ...(ergebnis.klageBis ? { klagefristBis: fmtDatum(ergebnis.klageBis) } : {}),
              ...(ergebnis.endeNachVertrag ? { endeNachVertragNichtMassgeblich: fmtDatum(ergebnis.endeNachVertrag) } : {}),
            }}
          />
        </>
      )}
      </ErgebnisBereich>
    </div>
  );
}
