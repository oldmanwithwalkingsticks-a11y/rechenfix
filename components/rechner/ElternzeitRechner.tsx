'use client';

import { useState, useMemo, useEffect } from 'react';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import {
  berechneElternzeit,
  maxWochenstunden,
  TEILZEITANSPRUCH_AB_STUNDEN,
  vorschlagBeginnMutter,
  type ElternzeitAbschnitt,
  type ElternzeitErgebnis,
  type ElternzeitProblem,
  type Zeitspanne,
} from '@/lib/berechnungen/elternzeit';
import { isoLokal, parseIsoLokal } from '@/lib/datum-lokal';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import { useMounted } from '@/lib/hooks/useMounted';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';

const FELD = 'w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]';
const HINWEIS = 'mt-1 text-xs text-gray-600 dark:text-gray-400';

// W189: vorher toISOString() (UTC). Kurz nach Mitternacht (bis 01:00 Uhr MEZ bzw. 02:00 Uhr MESZ)
// stand ein Tag zu früh im Feld: am 20.10.2026 um 00:30 Uhr der 19.07.2026 statt des 20.07.2026.
function defaultGeburt(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 3);
  return isoLokal(d);
}

const tagVor = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);

function fmtKurz(d: Date): string {
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** { monate: 22, tage: 2 } → „22 Monate und 2 Tage“ */
function dauerText({ monate, tage }: Zeitspanne): string {
  const teile = [];
  if (monate) teile.push(`${monate} ${monate === 1 ? 'Monat' : 'Monate'}`);
  if (tage) teile.push(`${tage} ${tage === 1 ? 'Tag' : 'Tage'}`);
  return teile.join(' und ') || 'keiner';
}

const monateText = (n: number) => `${n} ${n === 1 ? 'Monat' : 'Monate'}`;

const kopierText = (wer: string, a: ElternzeitAbschnitt) => a.monate > 0
  ? `${wer} ${monateText(a.monate)} (${fmtKurz(a.beginn)}–${fmtKurz(a.ende)}, Anmeldung bis ${fmtKurz(a.anmeldung)})`
  : `${wer} keine Elternzeit`;

function problemText(p: ElternzeitProblem, e: ElternzeitErgebnis, istMutter: boolean): string {
  switch (p) {
    case 'volleMonate':
      return 'Bitte volle Monate eintragen, zum Beispiel 12.';
    case 'vorGeburt':
      return `Elternzeit beginnt frühestens mit der Geburt am ${fmtKurz(e.geburt)}.`;
    case 'imMutterschutz':
      return `Der Mutterschutz dauert bis zum ${fmtKurz(e.mutterschutzEnde)}. Die Elternzeit der Mutter beginnt frühestens am Tag danach.`;
    case 'zuLang':
      return istMutter
        ? `So lange geht es nicht. Der Mutterschutz nach der Geburt zählt zu den 36 Monaten der Mutter dazu, danach bleiben höchstens ${e.mutterHoechstens} volle Monate.`
        : 'So lange geht es nicht. Jeder Elternteil hat höchstens 36 Monate je Kind.';
    case 'nachDrittemZuLang':
      return `Nach dem 3. Geburtstag am ${fmtKurz(e.dritterGeburtstag)} sind höchstens 24 Monate möglich.`;
    case 'nachAchtem':
      return `Elternzeit endet spätestens am Tag vor dem 8. Geburtstag, also am ${fmtKurz(tagVor(e.achterGeburtstag))}.`;
  }
}

function Zeile({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 px-4 py-3 text-sm">
      <span className="text-gray-600 dark:text-gray-400">{name}</span>
      <span className="font-medium text-gray-800 dark:text-gray-200 text-right">{children}</span>
    </div>
  );
}

function Fristen({ titel, a, e, istMutter }: { titel: string; a: ElternzeitAbschnitt; e: ElternzeitErgebnis; istMutter: boolean }) {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden mb-3">
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{titel}</p>
      </div>
      <div className="divide-y divide-gray-100 dark:divide-gray-700">
        {istMutter && (
          <Zeile name="Mutterschutz bis">
            {fmtKurz(e.mutterschutzEnde)}
            {e.angehaengteTage > 0 && ` (${e.angehaengteTage} ${e.angehaengteTage === 1 ? 'Tag' : 'Tage'} angehängt)`}
          </Zeile>
        )}
        {a.monate > 0 && (
          <>
            <Zeile name="Anmeldung beim Arbeitgeber bis">{fmtKurz(a.anmeldung)}</Zeile>
            <Zeile name="Elternzeit-Beginn">{fmtKurz(a.beginn)}</Zeile>
            <Zeile name="Elternzeit-Ende">{fmtKurz(a.ende)}</Zeile>
            <Zeile name="Kündigungsschutz ab der Anmeldung">frühestens {fmtKurz(a.schutzAb)}, bis {fmtKurz(a.ende)}</Zeile>
          </>
        )}
        <Zeile name={`Noch möglich bis ${fmtKurz(tagVor(e.achterGeburtstag))}`}>{dauerText(a.rest)}</Zeile>
        <Zeile name="Davon nach dem 3. Geburtstag höchstens">{dauerText(a.restNachDrittem)}</Zeile>
      </div>
      {istMutter && (
        <p className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700">
          Der Mutterschutz nach der Geburt zählt zu den 36 Monaten dazu (§ 15 Abs. 2 BEEG) und ist hier schon abgezogen.
        </p>
      )}
    </div>
  );
}

export default function ElternzeitRechner() {
  // SSG-Hydration-Guard: Geburtsdatum leer, client-seitig setzen.
  const [geburt, setGeburt] = useState('');
  const [termin, setTermin] = useState('');
  const [zwoelfWochen, setZwoelfWochen] = useState(false);
  const [p1Beginn, setP1Beginn] = useState('');
  const [p1Monate, setP1Monate] = useState('12');
  const [p2Beginn, setP2Beginn] = useState('');
  const [p2Monate, setP2Monate] = useState('2');
  const [teilzeit, setTeilzeit] = useState(false);
  const [teilzeitStunden, setTeilzeitStunden] = useState('20');
  const mounted = useMounted();

  useEffect(() => {
    setGeburt(defaultGeburt());
  }, []);

  // Vorschlag für den Beginn der Mutter: Tag nach dem Mutterschutz (W179: vorher der letzte Mutterschutztag).
  const effP1Beginn = useMemo(
    () => p1Beginn || vorschlagBeginnMutter({ geburt, termin, zwoelfWochen }),
    [geburt, termin, zwoelfWochen, p1Beginn],
  );
  const effP2Beginn = p2Beginn || geburt;

  const ergebnis = useMemo(() => berechneElternzeit({
    geburt,
    termin: termin || undefined,
    zwoelfWochen,
    p1Beginn: effP1Beginn || undefined,
    p1Monate: parseDeutscheZahl(p1Monate) || 0,
    p2Beginn: effP2Beginn || undefined,
    p2Monate: parseDeutscheZahl(p2Monate) || 0,
  }), [geburt, termin, zwoelfWochen, effP1Beginn, effP2Beginn, p1Monate, p2Monate]);

  const fehlend = fehlendeFelder(
    mounted && ['Geburtsdatum des Kindes', geburt, 'datum'],
    ['Dauer der Mutter', p1Monate],
    teilzeit && ['Stunden/Woche', teilzeitStunden],
  );

  const geburtDatum = parseIsoLokal(geburt);
  const maxStunden = isNaN(geburtDatum.getTime()) ? 32 : maxWochenstunden(geburtDatum);
  const stunden = parseDeutscheZahl(teilzeitStunden) || 0;
  const probleme = ergebnis
    ? [
        ...ergebnis.mutter.probleme.map(p => ({ wer: 'Mutter', text: problemText(p, ergebnis, true) })),
        ...ergebnis.partner.probleme.map(p => ({ wer: 'Anderer Elternteil', text: problemText(p, ergebnis, false) })),
      ]
    : [];

  return (
    <div>
      {/* Geburt und Mutterschutz */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="elternzeit-geburtsdatum-des-kindes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Geburtsdatum des Kindes</label>
          <input id="elternzeit-geburtsdatum-des-kindes" type="date" value={geburt} onChange={e => setGeburt(e.target.value)} className={FELD} />
        </div>
        <div>
          <label htmlFor="elternzeit-mutterschutz" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mutterschutz nach der Geburt</label>
          <select id="elternzeit-mutterschutz" value={zwoelfWochen ? '12' : '8'} onChange={e => setZwoelfWochen(e.target.value === '12')} className={FELD}>
            <option value="8">8 Wochen (Regelfall)</option>
            <option value="12">12 Wochen (Frühgeburt, Mehrlinge, Behinderung)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="elternzeit-errechneter-termin" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Errechneter Termin (nur, wenn das Kind früher kam)</label>
          <input id="elternzeit-errechneter-termin" type="date" value={termin} onChange={e => setTermin(e.target.value)} className={`${FELD} sm:w-1/2`} />
          <p className={HINWEIS}>Kam das Kind vor dem Termin, dauert der Mutterschutz nach der Geburt um diese Tage länger (§ 3 Abs. 2 MuSchG).</p>
        </div>
      </div>

      {/* Mutter */}
      <div className="mb-4 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Elternzeit der Mutter</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="elternzeit-beginn" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Beginn, frühestens nach dem Mutterschutz</label>
            <input id="elternzeit-beginn" type="date" value={effP1Beginn} onChange={e => setP1Beginn(e.target.value)} className={FELD} />
          </div>
          <div>
            <label htmlFor="elternzeit-dauer" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Dauer in vollen Monaten</label>
            <NummerEingabe id="elternzeit-dauer" value={p1Monate} onChange={setP1Monate} placeholder="12" einheit="Monate" />
          </div>
        </div>
      </div>

      {/* Anderer Elternteil */}
      <div className="mb-4 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Elternzeit des anderen Elternteils</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="elternzeit-beginn-2" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Beginn, frühestens ab der Geburt</label>
            <input id="elternzeit-beginn-2" type="date" value={effP2Beginn} onChange={e => setP2Beginn(e.target.value)} className={FELD} />
          </div>
          <div>
            <label htmlFor="elternzeit-dauer-2" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Dauer in vollen Monaten</label>
            <NummerEingabe id="elternzeit-dauer-2" value={p2Monate} onChange={setP2Monate} placeholder="2" einheit="Monate" />
          </div>
        </div>
      </div>

      {/* Teilzeit */}
      <div className="mb-6 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Teilzeit während Elternzeit?</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">Erlaubt sind bis zu {maxStunden} Stunden pro Woche im Monatsdurchschnitt</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={teilzeit}
            aria-label="Teilzeit während Elternzeit"
            onClick={() => setTeilzeit(!teilzeit)}
            className={`w-12 h-7 flex-shrink-0 rounded-full relative transition-colors ${teilzeit ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${teilzeit ? 'translate-x-5' : ''}`} />
          </button>
        </div>
        {teilzeit && (
          <div className="mt-3">
            <label htmlFor="elternzeit-stunden-woche" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Stunden/Woche</label>
            <NummerEingabe id="elternzeit-stunden-woche" value={teilzeitStunden} onChange={setTeilzeitStunden} placeholder="20" einheit="h/Woche" />
            {stunden > maxStunden && (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">
                Mehr als {maxStunden} Stunden pro Woche im Monatsdurchschnitt sind in der Elternzeit nicht erlaubt (§ 15 Abs. 4 BEEG).
              </p>
            )}
            {stunden > 0 && stunden < TEILZEITANSPRUCH_AB_STUNDEN && (
              <p className={HINWEIS}>
                Erlaubt, wenn der Arbeitgeber zustimmt. Durchsetzen lässt sich Teilzeit in der Elternzeit nur für {TEILZEITANSPRUCH_AB_STUNDEN} bis {maxStunden} Stunden (§ 15 Abs. 7 BEEG).
              </p>
            )}
          </div>
        )}
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Zeitraum nicht möglich: Grund statt Ergebnis */}
      {ergebnis && probleme.length > 0 && (
        <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-3">
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-1">So ist die Elternzeit nicht möglich</p>
          <ul className="space-y-1 text-sm text-amber-800 dark:text-amber-300">
            {probleme.map(p => <li key={p.wer + p.text}><strong>{p.wer}:</strong> {p.text}</li>)}
          </ul>
        </div>
      )}

      {/* Ergebnis */}
      {ergebnis && probleme.length === 0 && (
        <>
          {/* Hauptergebnis */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center mb-4">
            <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">Gesamte Elternzeit</p>
            <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">
              {monateText(ergebnis.gesamtMonate)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Mutter: {monateText(ergebnis.mutter.monate)} · Anderer Elternteil: {monateText(ergebnis.partner.monate)}
            </p>
          </div>

          <Fristen titel="Mutter — Fristen" a={ergebnis.mutter} e={ergebnis} istMutter />
          <Fristen titel="Anderer Elternteil — Fristen" a={ergebnis.partner} e={ergebnis} istMutter={false} />

          {/* Hinweise */}
          {!ergebnis.partnermonateOk && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-3">
              <p className="text-xs text-amber-800 dark:text-amber-300">
                <strong>Partnermonate:</strong> 14 statt 12 Monate Basiselterngeld gibt es nur, wenn auch der andere Elternteil mindestens 2 Monate Elterngeld bezieht, in der Regel mit Elternzeit. Alleinerziehende können alle 14 Monate selbst nehmen (§ 4c BEEG).
              </p>
            </div>
          )}

          {ergebnis.basisParallelHinweis && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-3">
              <p className="text-xs text-amber-800 dark:text-amber-300">
                <strong>Elterngeld gleichzeitig:</strong> Elternzeit dürfen beide Eltern gleichzeitig nehmen. Basiselterngeld gibt es bei Geburten ab dem 1. April 2024 aber nur für höchstens einen Lebensmonat gleichzeitig, und nur in den ersten zwölf Lebensmonaten; die Monate mit Mutterschaftsleistungen zählen als Basiselterngeld-Monate der Mutter. Ausnahmen gelten unter anderem für Mehrlinge und für Kinder, die mindestens sechs Wochen zu früh kamen. Den zweiten Partnermonat also nicht parallel legen — etwa in den 13. oder 14. Lebensmonat — oder ElterngeldPlus wählen.
              </p>
            </div>
          )}

          <CrossLink href="/finanzen/elterngeld-rechner" emoji="💰" text="Elterngeld berechnen" />
          <CrossLink href="/arbeit/mutterschutz-rechner" emoji="🤱" text="Mutterschutz-Fristen berechnen" />
          {teilzeit && (
            <CrossLink href="/arbeit/teilzeit-rechner" emoji="⏰" text="Teilzeitgehalt berechnen" />
          )}

          <ErgebnisAktionen
            ergebnisText={`Elternzeit: ${kopierText('Mutter', ergebnis.mutter)}, ${kopierText('anderer Elternteil', ergebnis.partner)}.`}
            seitenTitel="Elternzeit-Rechner"
          />

          <AiExplain
            rechnerName="Elternzeit-Rechner"
            eingaben={{
              geburtsdatum: geburt,
              ...(termin ? { errechneterTermin: termin } : {}),
              mutterschutzNachDerGeburt: zwoelfWochen ? '12 Wochen' : '8 Wochen',
              beginnMutter: effP1Beginn,
              monateMutter: ergebnis.mutter.monate,
              beginnAndererElternteil: effP2Beginn,
              monateAndererElternteil: ergebnis.partner.monate,
              teilzeit,
              teilzeitStunden: teilzeit ? stunden : 0,
            }}
            ergebnis={{
              gesamtMonate: ergebnis.gesamtMonate,
              mutterschutzBis: fmtKurz(ergebnis.mutterschutzEnde),
              endeMutter: fmtKurz(ergebnis.mutter.ende),
              endeAndererElternteil: fmtKurz(ergebnis.partner.ende),
              anmeldungMutterBis: fmtKurz(ergebnis.mutter.anmeldung),
              anmeldungAndererElternteilBis: fmtKurz(ergebnis.partner.anmeldung),
              nochMoeglichMutter: dauerText(ergebnis.mutter.rest),
              nochMoeglichAndererElternteil: dauerText(ergebnis.partner.rest),
            }}
          />
        </>
      )}
      </ErgebnisBereich>

      <p className="mt-4 text-xs text-gray-600 dark:text-gray-400">
        Für Adoptiv- und Pflegekinder zählt der Tag der Aufnahme statt der Geburt (§ 15 Abs. 2 BEEG). Diesen Fall und mehrere Abschnitte je Elternteil rechnet der Rechner nicht.
      </p>
    </div>
  );
}
