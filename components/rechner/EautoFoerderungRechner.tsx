'use client';

import { useState, useMemo } from 'react';
import {
  berechneEautoFoerderung,
  eautoBescheideVollstaendig,
  eautoFoerderBetraege,
  eautoStufeAb,
  EAUTO_FOERDER_STUFEN,
  EAUTO_PHEV_CO2_HOECHSTENS,
  EAUTO_PHEV_REICHWEITE_MINDESTENS,
  EAUTO_ZULASSUNG_AB,
  EAUTO_BEV_ZULASSUNG_BIS,
  EAUTO_PHEV_ZULASSUNG_BIS,
  EAUTO_ANTRAGSFRIST_MONATE,
  EAUTO_MINDESTHALTEDAUER_MONATE,
  type EautoFahrzeugart,
  type EautoHaushalt,
  type EautoKinder,
} from '@/lib/berechnungen/eauto-foerderung';
import { parseDeutscheZahl, clampInputValue, clampInputValueOnBlur } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

const EINKOMMEN_MAX = 9_999_999;

// Ganze Euro ohne Nachkommastellen, Durchschnitte mit 50 Cent mit zwei Stellen.
const eur = (n: number) =>
  Number.isInteger(n)
    ? n.toLocaleString('de-DE')
    : n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const datumDe = (iso: string) => iso.split('-').reverse().join('.');

const KINDER_TEXT: Record<EautoKinder, string> = { 0: 'ohne Kind', 1: '1 Kind', 2: '2 oder mehr Kinder' };
const HAUSHALT_KINDER_TEXT: Record<EautoKinder, string> = {
  0: 'ohne förderrelevantes Kind',
  1: 'mit einem förderrelevanten Kind',
  2: 'mit zwei oder mehr förderrelevanten Kindern',
};
const ART_TEXT: Record<EautoFahrzeugart, string> = {
  bev: 'reines E-Auto',
  phev: 'Plug-in-Hybrid oder Range-Extender',
};

export default function EautoFoerderungRechner() {
  const [art, setArt] = useState<EautoFahrzeugart>('bev');
  const [phevOk, setPhevOk] = useState(true);
  const [haushalt, setHaushalt] = useState<EautoHaushalt>('gemeinsam');
  const [p1a, setP1a] = useState('58.000');
  const [p1b, setP1b] = useState('54.000');
  const [p2a, setP2a] = useState('20.000');
  const [p2b, setP2b] = useState('18.000');
  const [kinder, setKinder] = useState<EautoKinder>(1);
  const [erstzulassung, setErstzulassung] = useState('');

  // Leeres oder angefangenes Feld = null, nicht 0: parseDeutscheZahl('') liefert 0, und aus einem
  // einzigen Bescheid würde sonst der halbe Durchschnitt und eine zu hohe Förderung.
  const zahl = (s: string): number | null => {
    const n = s.trim() === '' ? NaN : parseDeutscheZahl(s);
    return isNaN(n) ? null : Math.min(Math.max(n, 0), EINKOMMEN_MAX);
  };
  const vollstaendig = eautoBescheideVollstaendig(haushalt, [zahl(p1a), zahl(p1b)], [zahl(p2a), zahl(p2b)]);

  const ergebnis = useMemo(
    () =>
      berechneEautoFoerderung({
        fahrzeugart: art,
        phevBedingungErfuellt: phevOk,
        haushalt,
        bescheidePerson1: [zahl(p1a) ?? 0, zahl(p1b) ?? 0],
        bescheidePerson2: [zahl(p2a) ?? 0, zahl(p2b) ?? 0],
        kinder,
        erstzulassung: erstzulassung || undefined,
      }),
    [art, phevOk, haushalt, p1a, p1b, p2a, p2b, kinder, erstzulassung],
  );

  const stufeText = (i: number) =>
    i === EAUTO_FOERDER_STUFEN.length
      ? `über ${eur(EAUTO_FOERDER_STUFEN[i - 1].bisEinkommen)} €`
      : `${eur(eautoStufeAb(i))} bis ${eur(EAUTO_FOERDER_STUFEN[i].bisEinkommen)} €`;
  const stufeAktuell = ergebnis.stufeIndex === null ? stufeText(EAUTO_FOERDER_STUFEN.length) : stufeText(ergebnis.stufeIndex);

  const grundText: Record<string, string> = {
    einkommen: `Das zu versteuernde Haushaltseinkommen von ${eur(ergebnis.haushaltsEinkommen)} € liegt über der Grenze von ${eur(ergebnis.einkommensgrenze)} € für einen Haushalt ${HAUSHALT_KINDER_TEXT[kinder]} (Nr. 4 der Förderrichtlinie).`,
    'phev-bedingung': `Plug-in-Hybride und Range-Extender werden nur gefördert, wenn sie höchstens ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ ausstoßen oder mindestens ${EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrisch fahren (Nr. 3 der Förderrichtlinie).`,
    'zulassung-vor-2026': `Gefördert werden nur Neufahrzeuge mit erstmaliger Zulassung ab dem ${datumDe(EAUTO_ZULASSUNG_AB)}.`,
    'bev-zulassung-nach-2029': `Die Förderrichtlinie gilt für reine E-Autos mit erstmaliger Zulassung bis zum ${datumDe(EAUTO_BEV_ZULASSUNG_BIS)}.`,
    'phev-zulassung-ab-juli-2027': `Plug-in-Hybride und Range-Extender werden nur bei erstmaliger Zulassung bis zum ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)} gefördert. Für spätere Zulassungen will die Bundesregierung die Förderung neu regeln; beschlossen ist dazu noch nichts.`,
  };

  const ergebnisText = ergebnis.foerderfaehig
    ? `E-Auto-Förderung: voraussichtlich ${eur(ergebnis.foerderung)} € (${ART_TEXT[art]}, Haushaltseinkommen ${eur(ergebnis.haushaltsEinkommen)} €, ${KINDER_TEXT[kinder]})`
    : `E-Auto-Förderung: nicht förderfähig (${ART_TEXT[art]}, Haushaltseinkommen ${eur(ergebnis.haushaltsEinkommen)} €, ${KINDER_TEXT[kinder]})`;

  const feld = (id: string, label: string, wert: string, setzen: (s: string) => void) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <NummerEingabe
        id={id}
        value={wert}
        onChange={(v) => setzen(clampInputValue(v, 0, EINKOMMEN_MAX))}
        onBlur={(v) => setzen(clampInputValueOnBlur(v, 0, EINKOMMEN_MAX))}
        placeholder="z. B. 45.000"
        einheit="€"
        min={0}
        max={EINKOMMEN_MAX}
      />
    </div>
  );

  return (
    <div>
      <div className="mb-5">
        <RadioToggleGroup
          name="eauto-foerderung-fahrzeug"
          legend="Fahrzeug"
          options={[
            { value: 'bev', label: '⚡ Reines E-Auto oder Brennstoffzelle' },
            { value: 'phev', label: '🔌 Plug-in-Hybrid oder Range-Extender' },
          ]}
          value={art}
          onChange={(v) => setArt(v as EautoFahrzeugart)}
        />
        {art === 'phev' && (
          <label className="mt-3 flex items-start gap-3 min-h-[48px] rounded-xl border border-gray-200 dark:border-gray-600 p-3 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={phevOk}
              onChange={(e) => setPhevOk(e.target.checked)}
              className="mt-0.5 w-5 h-5 rounded border-gray-300 dark:border-gray-600"
            />
            <span>
              Höchstens {EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ (WLTP, gewichtet kombiniert) oder mindestens {EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrische Reichweite innerorts (EAER city); beide Werte stehen in der EU-Konformitätsbescheinigung des Fahrzeugs.
            </span>
          </label>
        )}
      </div>

      <div className="mb-5">
        <RadioToggleGroup
          name="eauto-foerderung-haushalt"
          legend="Einkommensteuerbescheide im Haushalt"
          options={[
            { value: 'allein', label: 'Ich allein' },
            { value: 'gemeinsam', label: 'Paar, gemeinsam veranlagt' },
            { value: 'getrennt', label: 'Paar, je eigene Bescheide' },
          ]}
          value={haushalt}
          onChange={(v) => setHaushalt(v as EautoHaushalt)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-2">
        {feld(
          'eauto-foerderung-bescheid-1',
          haushalt === 'gemeinsam' ? 'Zu versteuerndes Einkommen, jüngster gemeinsamer Bescheid' : haushalt === 'getrennt' ? 'Ihr zu versteuerndes Einkommen, jüngster Bescheid' : 'Zu versteuerndes Einkommen, jüngster Bescheid',
          p1a,
          setP1a,
        )}
        {feld(
          'eauto-foerderung-bescheid-2',
          haushalt === 'gemeinsam' ? 'Zu versteuerndes Einkommen, gemeinsamer Bescheid davor' : haushalt === 'getrennt' ? 'Ihr zu versteuerndes Einkommen, Bescheid davor' : 'Zu versteuerndes Einkommen, Bescheid davor',
          p1b,
          setP1b,
        )}
        {haushalt === 'getrennt' && (
          <>
            {feld('eauto-foerderung-partner-1', 'Partner oder Partnerin, jüngster Bescheid', p2a, setP2a)}
            {feld('eauto-foerderung-partner-2', 'Partner oder Partnerin, Bescheid davor', p2b, setP2b)}
          </>
        )}
      </div>
      <p className="text-xs text-gray-600 dark:text-gray-400 mb-5">
        Maßgeblich ist das „zu versteuernde Einkommen“ aus den beiden aktuellsten Einkommensteuerbescheiden des Finanzamts, für zwei aufeinanderfolgende Steuerjahre, die höchstens drei Jahre zurückliegen. Je Person zählt der Durchschnitt, für den Haushalt die Summe. Nicht das Brutto-Gehalt.
      </p>

      <div className="mb-5">
        <RadioToggleGroup
          name="eauto-foerderung-kinder"
          legend="Kinder unter 18 mit Kindergeld im Haushalt"
          options={[
            { value: '0', label: 'Keine' },
            { value: '1', label: '1 Kind' },
            { value: '2', label: '2 oder mehr' },
          ]}
          value={String(kinder)}
          onChange={(v) => setKinder(Number(v) as EautoKinder)}
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Es zählen Kinder, die am Tag der Erstzulassung noch nicht 18 sind und für die Kindergeld besteht.
        </p>
      </div>

      <div className="mb-6">
        <label htmlFor="eauto-foerderung-erstzulassung" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Erstzulassung (freiwillig, für Fristen)
        </label>
        <input
          id="eauto-foerderung-erstzulassung"
          type="date"
          min="2025-01-01"
          max="2031-12-31"
          value={erstzulassung}
          onChange={(e) => setErstzulassung(e.target.value)}
          className="w-full sm:w-1/2 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Gefördert werden Neuwagen mit Erstzulassung ab {datumDe(EAUTO_ZULASSUNG_AB)}: reine E-Autos bis {datumDe(EAUTO_BEV_ZULASSUNG_BIS)}, Plug-in-Hybride bis {datumDe(EAUTO_PHEV_ZULASSUNG_BIS)}.
        </p>
      </div>

      <div className="result-box mb-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <p className="text-white/80 text-sm mb-1">Voraussichtliche E-Auto-Förderung</p>
            {vollstaendig ? (
              <p className="text-5xl font-bold">{eur(ergebnis.foerderung)} €</p>
            ) : (
              <p className="text-2xl font-bold">{haushalt === 'getrennt' ? 'Bitte alle vier Bescheide eintragen' : 'Bitte beide Bescheide eintragen'}</p>
            )}
          </div>
          {vollstaendig && (
            <div className="sm:text-right">
              <span className="inline-block px-3 py-1 rounded-lg text-sm font-semibold" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                {ergebnis.foerderfaehig ? `Stufe ${stufeAktuell}` : 'nicht förderfähig'}
              </span>
            </div>
          )}
        </div>
      </div>

      {!vollstaendig && (
        <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Noch kein Ergebnis: Es fehlt ein Bescheid</p>
          <p className="text-amber-800 dark:text-amber-300 text-sm">
            Die Förderung richtet sich nach dem Durchschnitt aus zwei Steuerjahren, und das BAFA verlangt beide Bescheide. Fehlt Ihnen einer, können Sie die Steuererklärung für dieses Jahr beim Finanzamt nachreichen. Steht im Bescheid ein zu versteuerndes Einkommen von 0 €, tragen Sie 0 ein.
          </p>
        </div>
      )}

      {vollstaendig && !ergebnis.foerderfaehig && ergebnis.grund && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Keine Förderung nach der Richtlinie</p>
          <p className="text-amber-800 dark:text-amber-300 text-sm">{grundText[ergebnis.grund]}</p>
        </div>
      )}

      {vollstaendig && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
          <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">So rechnet die Förderrichtlinie</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">{haushalt === 'getrennt' ? 'Ihr Durchschnitt der zwei Bescheide' : 'Durchschnitt der zwei Bescheide'}</td>
                <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{eur(ergebnis.durchschnittPerson1)} €</td>
              </tr>
              {haushalt === 'getrennt' && (
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">Durchschnitt des Partners oder der Partnerin</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{eur(ergebnis.durchschnittPerson2)} €</td>
                </tr>
              )}
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">Zu versteuerndes Haushaltsjahreseinkommen</td>
                <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{eur(ergebnis.haushaltsEinkommen)} €</td>
              </tr>
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">Einkommensgrenze ({KINDER_TEXT[kinder]})</td>
                <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{eur(ergebnis.einkommensgrenze)} €</td>
              </tr>
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">Einkommensstufe</td>
                <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{stufeAktuell}</td>
              </tr>
              <tr className="border-t-2 border-primary-200 dark:border-primary-500/40 font-bold text-primary-700 dark:text-primary-300">
                <td className="py-2">Förderung ({ART_TEXT[art]})</td>
                <td className="py-2 text-right">{eur(ergebnis.foerderung)} €</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="mb-6">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Förderbeträge für {art === 'bev' ? 'reine E-Autos' : 'Plug-in-Hybride und Range-Extender'}</h2>
        <div
          className="overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label={`Rechner: Förderbeträge für ${art === 'bev' ? 'reine E-Autos' : 'Plug-in-Hybride und Range-Extender'} nach Einkommen und Kindern`}
        >
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="text-left text-gray-700 dark:text-gray-200">
                <th scope="col" className="py-2 pr-2 sm:pr-3">Haushalts&shy;einkommen</th>
                <th scope="col" className="py-2 px-1 sm:px-2 text-right">ohne Kind</th>
                <th scope="col" className="py-2 px-1 sm:px-2 text-right">1 Kind</th>
                <th scope="col" className="py-2 pl-1 sm:pl-2 text-right">2 oder mehr</th>
              </tr>
            </thead>
            <tbody>
              {EAUTO_FOERDER_STUFEN.map((stufe, i) => (
                <tr key={stufe.bisEinkommen} className="border-t border-gray-200 dark:border-gray-600">
                  <th scope="row" className="py-2 pr-2 sm:pr-3 text-left font-normal text-gray-600 dark:text-gray-400">{stufeText(i)}</th>
                  {eautoFoerderBetraege(stufe, art).map((betrag, k) => {
                    const aktiv = vollstaendig && ergebnis.stufeIndex === i && kinder === k;
                    return (
                      <td
                        key={k}
                        className={`py-2 px-1 sm:px-2 text-right whitespace-nowrap ${aktiv ? 'bg-primary-500 text-white font-bold rounded' : 'text-gray-800 dark:text-gray-200'}`}
                        aria-current={aktiv ? 'true' : undefined}
                      >
                        {betrag === null ? (
                          <>
                            <span aria-hidden="true">–</span>
                            <span className="sr-only">nicht förderfähig</span>
                          </>
                        ) : (
                          `${eur(betrag)} €`
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          „–“ heißt nicht förderfähig. Über {eur(EAUTO_FOERDER_STUFEN[EAUTO_FOERDER_STUFEN.length - 1].bisEinkommen)} € zu versteuerndem Haushaltseinkommen gibt es keine Förderung. Quelle: Nr. 6 der Förderrichtlinie vom 19.05.2026.
        </p>
      </div>

      {vollstaendig && art === 'phev' && ergebnis.betragAlsBev !== null && ergebnis.foerderfaehig && (
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
          <p className="text-blue-800 dark:text-blue-300 text-sm">
            Mit einem reinen E-Auto bekäme derselbe Haushalt {eur(ergebnis.betragAlsBev)} €, also {eur(ergebnis.betragAlsBev - ergebnis.foerderung)} € mehr.
          </p>
        </div>
      )}

      {vollstaendig && ergebnis.antragBis && ergebnis.haltenBis && (
        <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-green-700 dark:text-green-400 text-sm mb-2">Ihre Fristen bei Erstzulassung am {datumDe(erstzulassung)}</p>
          <ul className="text-gray-800 dark:text-gray-200 text-sm space-y-1 list-disc pl-5">
            <li>
              Antrag erst nach der Zulassung, spätestens {EAUTO_ANTRAGSFRIST_MONATE} Monate danach, also bis zum {datumDe(ergebnis.antragBis)}, online über{' '}
              <a href="https://foerderzentrale.gov.de" target="_blank" rel="noopener noreferrer" className="text-primary-600 dark:text-primary-400 underline underline-offset-2">foerderzentrale.gov.de</a>{' '}
              mit BundID (Online-Ausweis oder ELSTER-Zertifikat).
            </li>
            <li>
              Das Auto muss mindestens {EAUTO_MINDESTHALTEDAUER_MONATE} Monate auf Sie zugelassen bleiben, also mindestens bis zum {datumDe(ergebnis.haltenBis)}; in dieser Zeit nicht ins Betriebsvermögen einlegen.
            </li>
          </ul>
        </div>
      )}

      <CrossLink href="/auto/kfz-steuer-rechner" emoji="🚙" text="Kfz-Steuer: Wie lange Ihr E-Auto steuerfrei bleibt" />
      <CrossLink href="/technik/eauto-ladekosten-rechner" emoji="⚡" text="Was das Laden Ihres E-Autos pro 100 km kostet" />

      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-2">
        <p className="text-amber-800 dark:text-amber-300 text-xs">
          <strong>Hinweis:</strong> Unverbindliche Orientierung nach der Förderrichtlinie vom 19.05.2026. Einen Rechtsanspruch gibt es nicht; das BAFA entscheidet über jeden Antrag und kann die Förderung stoppen, wenn die Mittel ausgeschöpft sind. Gefördert werden nur Neuwagen im Privatvermögen, je Person einmal.
        </p>
      </div>

      {vollstaendig && (
        <>
          <div className="mt-4">
            <AiExplain
              rechnerName="E-Auto-Förderrechner"
              eingaben={{
                fahrzeug: ART_TEXT[art],
                ...(art === 'phev' ? { phevBedingungErfuellt: phevOk } : {}),
                haushalt,
                haushaltsEinkommenEuro: ergebnis.haushaltsEinkommen,
                kinder: KINDER_TEXT[kinder],
                ...(erstzulassung ? { erstzulassung: datumDe(erstzulassung) } : {}),
              }}
              ergebnis={{
                foerderungEuro: ergebnis.foerderung,
                foerderfaehig: ergebnis.foerderfaehig,
                ...(ergebnis.grund ? { grund: ergebnis.grund } : {}),
                einkommensstufe: stufeAktuell,
                einkommensgrenzeEuro: ergebnis.einkommensgrenze,
                ...(ergebnis.antragBis ? { antragSpaetestensBis: datumDe(ergebnis.antragBis) } : {}),
                ...(ergebnis.haltenBis ? { zugelassenLassenBis: datumDe(ergebnis.haltenBis) } : {}),
              }}
            />
          </div>

          <div className="mt-6">
            <ErgebnisAktionen
              ergebnisText={ergebnisText}
              seitenTitel="E-Auto-Förderrechner"
              pdfDaten={[
                {
                  titel: 'E-Auto-Förderung',
                  zeilen: [
                    { label: 'Fahrzeug', wert: ART_TEXT[art] },
                    { label: 'Zu versteuerndes Haushaltsjahreseinkommen', wert: `${eur(ergebnis.haushaltsEinkommen)} €` },
                    { label: 'Förderrelevante Kinder', wert: KINDER_TEXT[kinder] },
                    { label: 'Einkommensgrenze', wert: `${eur(ergebnis.einkommensgrenze)} €` },
                    { label: 'Voraussichtliche Förderung', wert: ergebnis.foerderfaehig ? `${eur(ergebnis.foerderung)} €` : 'nicht förderfähig', highlight: true },
                    ...(ergebnis.antragBis ? [{ label: 'Antrag spätestens bis', wert: datumDe(ergebnis.antragBis) }] : []),
                    ...(ergebnis.haltenBis ? [{ label: 'Mindestens zugelassen bis', wert: datumDe(ergebnis.haltenBis) }] : []),
                  ],
                },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}
