'use client';

import { useState, useMemo, useEffect } from 'react';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import { clampInputValue, clampInputValueOnBlur } from '@/lib/zahlenformat';
import { isoLokal } from '@/lib/datum-lokal';
import { berechneZyklen, zyklusTagesArt, type ZyklusTagesArt } from '@/lib/berechnungen/zyklus';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import { useMounted } from '@/lib/hooks/useMounted';

type Modus = 1 | 3 | 6;

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}

function fmtShort(d: Date): string {
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// W189: vorher toISOString() (UTC). Kurz nach Mitternacht (bis 01:00 Uhr MEZ bzw. 02:00 Uhr MESZ)
// stand ein Tag zu früh im Feld: am 20.10.2026 um 00:30 Uhr der 05.10.2026 statt des 06.10.2026.
function defaultStart(): string {
  const d = addDays(new Date(), -14);
  return isoLokal(d);
}

export default function ZyklusRechner() {
  // SSG-Hydration-Guard: Startdatum leer, erst client-seitig setzen.
  const [startDatum, setStartDatum] = useState('');
  const [laenge, setLaenge] = useState('28');
  const [periode, setPeriode] = useState('5'); // P3.6: Perioden-Dauer in Tagen, Default 5
  const [modus, setModus] = useState<Modus>(3);
  const mounted = useMounted();

  useEffect(() => {
    setStartDatum(defaultStart());
  }, []);

  // Das Eingabefeld klammert auf 1–20, dieselben Grenzen wie die Absicherung
  // unten (seit 28.09.2026, Smoketest C3). Innerhalb davon wird jeder Wert im
  // Kalender angewendet; ausserhalb des typischen Bereichs 2–10 erscheint
  // weiterhin ein Warnhinweis, statt die Eingabe abzuweisen (Prompt 144b).
  const periodenTage = useMemo(() => {
    const p = parseInt(periode);
    if (!Number.isFinite(p) || p <= 0) return 5;
    return Math.max(1, Math.min(20, p)); // harte Untergrenze 1, Obergrenze 20 zur Crash-Sicherheit
  }, [periode]);

  const periodeAusserhalbRange = useMemo(() => {
    const p = parseInt(periode);
    return Number.isFinite(p) && (p < 2 || p > 10);
  }, [periode]);

  const ergebnis = useMemo(() => {
    const l = Math.max(21, Math.min(35, parseInt(laenge) || 28));
    // W189: vorher new Date(startDatum) (UTC-Mitternacht = 01:00/02:00 Uhr deutscher Zeit); der erste
    // Periodentag und der erste fruchtbare Tag blieben im Kalender unmarkiert, siehe lib/berechnungen/zyklus.ts
    const zyklen = berechneZyklen(startDatum, l, modus);
    if (!zyklen) return null;
    return { laenge: l, zyklen };
  }, [startDatum, laenge, modus]);

  // Kalender-Daten für den ersten Zyklus (aktueller Monat + ggf. nachfolgender)
  const kalenderMonate = useMemo(() => {
    if (!ergebnis) return [];
    const start = ergebnis.zyklen[0].periodenBeginn;
    const endeLetzterZyklus = ergebnis.zyklen[ergebnis.zyklen.length - 1].naechstePeriode;
    const monate: { jahr: number; monat: number }[] = [];
    const cur = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cur <= endeLetzterZyklus) {
      monate.push({ jahr: cur.getFullYear(), monat: cur.getMonth() });
      cur.setMonth(cur.getMonth() + 1);
    }
    return monate.slice(0, modus === 1 ? 2 : modus === 3 ? 4 : 7);
  }, [ergebnis, modus]);

  function getDayKind(date: Date): ZyklusTagesArt {
    if (!ergebnis) return 'normal';
    return zyklusTagesArt(date, ergebnis.zyklen, periodenTage);
  }

  const heute = new Date();
  heute.setHours(0, 0, 0, 0);

  const fehlend = fehlendeFelder(
    mounted && ['Erster Tag der letzten Periode', startDatum, 'datum'],
    ['Länge der Periode', periode, '>0'],
  );

  return (
    <div>
      <div className="space-y-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
        <div>
          <label htmlFor="zyklus-start-datum" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Erster Tag der letzten Periode</label>
          <input id="zyklus-start-datum" type="date" value={startDatum} onChange={e => setStartDatum(e.target.value)} className="w-full min-h-[48px] px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200" />
        </div>
        <div>
          <label htmlFor="zyklus-select-1" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Zykluslänge</label>
          <select id="zyklus-select-1" value={laenge} onChange={e => setLaenge(e.target.value)} className="w-full min-h-[48px] px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200">
            {Array.from({ length: 15 }, (_, i) => 21 + i).map(n => <option key={n} value={n}>{n} Tage</option>)}
          </select>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Vom ersten Tag der Periode bis zum Tag vor der nächsten Periode.</p>
        </div>
        <div>
          <label htmlFor="zyklus-periode" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Länge der Periode (Tage)</label>
          <input
            id="zyklus-periode"
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            step={1}
            value={periode}
            onChange={e => setPeriode(clampInputValue(e.target.value, 1, 20))}
            onBlur={e => setPeriode(clampInputValueOnBlur(e.target.value, 1, 20))}
            className="w-full min-h-[48px] px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200"
          />
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Durchschnittliche Dauer der Menstruationsblutung. Typischer Bereich: 3–7 Tage.</p>
          {periodeAusserhalbRange && (
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
              Ungewöhnlich {parseInt(periode) < 2 ? 'kurzer' : 'langer'} Wert — bitte prüfen. Die Berechnung läuft dennoch.
            </p>
          )}
        </div>
        <div>
          <RadioToggleGroup
            name="zyklus-vorausberechnung"
            legend="Vorausberechnung"
            options={[
              { value: '1', label: '1 Zyklus' },
              { value: '3', label: '3 Zyklen' },
              { value: '6', label: '6 Zyklen' },
            ]}
            value={String(modus)}
            onChange={(v) => setModus(Number(v) as Modus)}
            columns={3}
          />
        </div>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {ergebnis && (
        <>
          <div className="result-box mb-6">
            <p className="text-white/80 text-sm mb-1">Nächster Eisprung</p>
            <p className="text-4xl font-bold">{fmtDate(ergebnis.zyklen[0].eisprung)}</p>
            <p className="text-white/80 text-sm mt-3">
              Fruchtbar: <strong>{fmtShort(ergebnis.zyklen[0].fruchtbarVon)} – {fmtShort(ergebnis.zyklen[0].fruchtbarBis)}</strong>
            </p>
            <p className="text-white/80 text-sm">
              Nächste Periode: <strong>{fmtShort(ergebnis.zyklen[0].naechstePeriode)}</strong>
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Kalender</h2>
            <div className="flex flex-wrap gap-3 text-xs mb-3">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-400 inline-block"></span>Periode</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-300 inline-block"></span>Fruchtbar</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-600 inline-block"></span>Eisprung</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {kalenderMonate.map(({ jahr, monat }) => {
                const first = new Date(jahr, monat, 1);
                const lastDay = new Date(jahr, monat + 1, 0).getDate();
                const startWeekday = (first.getDay() + 6) % 7; // Mo=0
                const cells: (Date | null)[] = Array(startWeekday).fill(null);
                for (let d = 1; d <= lastDay; d++) cells.push(new Date(jahr, monat, d));
                while (cells.length % 7 !== 0) cells.push(null);
                return (
                  <div key={`${jahr}-${monat}`}>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                      {first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
                    </p>
                    <div className="grid grid-cols-7 gap-0.5 text-[10px] text-gray-600 dark:text-gray-400 mb-1">
                      {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(l => <div key={l} className="text-center">{l}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-0.5">
                      {cells.map((c, i) => {
                        if (!c) return <div key={i} className="aspect-square"></div>;
                        const kind = getDayKind(c);
                        const istHeute = c.getTime() === heute.getTime();
                        const color =
                          kind === 'period' ? 'bg-red-600 text-white' :
                          kind === 'ovulation' ? 'bg-green-600 text-white font-bold' :
                          kind === 'fertile' ? 'bg-green-200 dark:bg-green-800 text-gray-800 dark:text-gray-100' :
                          'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-400';
                        return (
                          <div key={i} className={`aspect-square flex items-center justify-center rounded text-[11px] ${color} ${istHeute ? 'ring-2 ring-primary-500' : ''}`}>
                            {kind === 'ovulation' ? '★' : c.getDate()}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {modus > 1 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Zyklus-Übersicht">
              <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Zyklus-Übersicht</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-600 dark:text-gray-400 text-left">
                    <th className="pb-2">Zyklus</th>
                    <th className="pb-2">Periode</th>
                    <th className="pb-2">Eisprung</th>
                    <th className="pb-2">Fruchtbar</th>
                    <th className="pb-2">Nächste Periode</th>
                  </tr>
                </thead>
                <tbody>
                  {ergebnis.zyklen.map((z, i) => (
                    <tr key={i} className="border-t border-gray-100 dark:border-gray-700">
                      <td className="py-1.5 font-medium">{i + 1}</td>
                      <td>{fmtShort(z.periodenBeginn)}</td>
                      <td>{fmtShort(z.eisprung)}</td>
                      <td>{fmtShort(z.fruchtbarVon)} – {fmtShort(z.fruchtbarBis)}</td>
                      <td>{fmtShort(z.naechstePeriode)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-2">
          Wichtig — nicht zur Verhütung geeignet
        </p>
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Dieser Rechner liefert eine statistische Orientierung über mögliche fruchtbare Tage. Die tatsächliche Fruchtbarkeit variiert je Zyklus und Person erheblich. Zur Empfängnisverhütung bitte ausschließlich medizinisch anerkannte Methoden verwenden (Kondom, hormonelle Verhütung, IUP, NFP nach ärztlicher Schulung). Dieser Rechner ist keine Garantie für oder gegen eine Schwangerschaft.
        </p>
      </div>

      <CrossLink href="/gesundheit/geburtstermin-rechner" emoji="📅" text="Geburtstermin-Rechner" />
      <CrossLink href="/gesundheit/ssw-rechner" emoji="🤰" text="SSW-Rechner" />
      <CrossLink href="/alltag/tagerechner" emoji="📆" text="Tage zwischen Daten" />

      <ErgebnisAktionen
        ergebnisText={ergebnis ? `Eisprung: ${fmtShort(ergebnis.zyklen[0].eisprung)} · Fruchtbar: ${fmtShort(ergebnis.zyklen[0].fruchtbarVon)}–${fmtShort(ergebnis.zyklen[0].fruchtbarBis)}` : ''}
        seitenTitel="Zyklusrechner"
      />

      <AiExplain
        rechnerName="Zyklusrechner"
        eingaben={{
          'Erster Tag letzte Periode': startDatum,
          'Zykluslänge': `${laenge} Tage`,
          'Perioden-Länge': `${periodenTage} Tage`,
          'Vorausberechnung': `${modus} Zyklus/Zyklen`,
        }}
        ergebnis={ergebnis ? {
          'Eisprung': fmtShort(ergebnis.zyklen[0].eisprung),
          'Fruchtbares Fenster': `${fmtShort(ergebnis.zyklen[0].fruchtbarVon)} – ${fmtShort(ergebnis.zyklen[0].fruchtbarBis)}`,
          'Nächste Periode': fmtShort(ergebnis.zyklen[0].naechstePeriode),
        } : {}}
      />
      </ErgebnisBereich>
    </div>
  );
}
