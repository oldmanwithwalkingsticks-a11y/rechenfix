'use client';

import { useMemo, useState } from 'react';
import {
  berechneUmzugskosten, einpackPreis, selbstGegenFirma, umzugsfahrzeug,
  FIRMA_PREISE, HAFTUNG_JE_M3, MAUT_JE_KM, NACHSENDEAUFTRAG, SAISONZUSCHLAG, SELBST_PREISE, UMZUG_FAHRZEUGE, UMZUG_GRENZEN, ZUSATZ_PREISE,
  type Etage, type Fuehrerschein,
} from '@/lib/berechnungen/umzugskosten';
import { SPRITPREISE_REFERENZ } from '@/lib/berechnungen/spritpreise-parameter';
import { clampInputValue, clampInputValueOnBlur, formatEingabe, formatEuro, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

type Art = 'firma' | 'selbst';

const GROESSE_SCHNELLWAHL = [
  { label: '30 m² (1 Zi.)', wert: 30 },
  { label: '60 m² (2 Zi.)', wert: 60 },
  { label: '80 m² (3 Zi.)', wert: 80 },
  { label: '100 m² (4 Zi.)', wert: 100 },
  { label: '120 m²', wert: 120 },
];

const ENTFERNUNG_SCHNELLWAHL = [
  { label: 'Gleiche Stadt', wert: 10 },
  { label: 'Nachbarstadt', wert: 50 },
  { label: '100 km', wert: 100 },
  { label: 'Fernumzug, 500 km', wert: 500 },
];

const ETAGE_OPTIONEN: { key: Etage; label: string }[] = [
  { key: 'eg', label: 'Erdgeschoss' },
  { key: '1og', label: '1. OG' },
  { key: '2og', label: '2. OG' },
  { key: '3og', label: '3. OG' },
  { key: '4og', label: '4. OG+' },
  { key: 'aufzug', label: 'Mit Aufzug' },
];

const eur = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;

function Zeile({ label, wert }: { label: string; wert: number }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
      <span className="font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">{eur(wert)}</span>
    </div>
  );
}

function Kostenbalken({ teile }: { teile: { label: string; wert: number; farbe: string }[] }) {
  const sichtbar = teile.filter((t) => t.wert > 0);
  const summe = sichtbar.reduce((s, t) => s + t.wert, 0);
  return (
    <div className="mt-4">
      <div className="flex h-5 rounded-full overflow-hidden">
        {sichtbar.map((t) => (
          <div key={t.label} className={`${t.farbe} h-full transition-all`} style={{ width: `${(t.wert / summe) * 100}%` }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-600 dark:text-gray-400">
        {sichtbar.map((t) => (
          <span key={t.label} className="flex items-center gap-1">
            <span className={`w-2.5 h-2.5 rounded-full ${t.farbe} inline-block`} />
            {t.label} ({eur(t.wert)})
          </span>
        ))}
      </div>
    </div>
  );
}

const BLAU = 'bg-blue-400 dark:bg-blue-500';
const ORANGE = 'bg-orange-400 dark:bg-orange-500';
const GRUEN = 'bg-green-400 dark:bg-green-500';
const LILA = 'bg-purple-400 dark:bg-purple-500';

export default function UmzugskostenRechner() {
  const [wohnflaeche, setWohnflaeche] = useState('60');
  const [entfernung, setEntfernung] = useState('50');
  const [art, setArt] = useState<Art>('firma');
  const [etageAlt, setEtageAlt] = useState<Etage>('2og');
  const [etageNeu, setEtageNeu] = useState<Etage>('1og');
  const [fuehrerschein, setFuehrerschein] = useState<Fuehrerschein>('b');
  const [einpackservice, setEinpackservice] = useState(false);
  const [moebelmontage, setMoebelmontage] = useState(false);
  const [halteverbotszone, setHalteverbotszone] = useState(false);
  const [klaviertransport, setKlaviertransport] = useState(false);

  const nFlaeche = parseDeutscheZahl(wohnflaeche);
  const nKm = parseDeutscheZahl(entfernung);
  const { flaecheMin, flaecheMax, kmMax } = UMZUG_GRENZEN;
  const firmaAktiv = art === 'firma';
  // Ein leeres Feld liest parseDeutscheZahl als 0. 0 km ist eine gültige Eingabe (Umzug im selben Haus), ein leeres Feld nicht.
  const flaecheOk = nFlaeche > 0;
  const kmOk = entfernung.trim() !== '' && nKm >= 0;
  const fehlend = [
    ...(flaecheOk ? [] : [`Wohnfläche (${flaecheMin} bis ${flaecheMax} m²)`]),
    ...(kmOk ? [] : [`Entfernung (0 bis ${formatEingabe(kmMax)} km)`]),
  ];

  const ergebnis = useMemo(
    () => (flaecheOk && kmOk
      ? berechneUmzugskosten({
          wohnflaeche: nFlaeche, entfernung: nKm, etageAlt, etageNeu, fuehrerschein,
          // Zusatzleistungen gibt es nur bei der Firma; beim Selbstumzug sind die Kästchen ausgeblendet.
          einpackservice: firmaAktiv && einpackservice,
          moebelmontage: firmaAktiv && moebelmontage,
          halteverbotszone: firmaAktiv && halteverbotszone,
          klaviertransport: firmaAktiv && klaviertransport,
        })
      : null),
    [nFlaeche, nKm, flaecheOk, kmOk, etageAlt, etageNeu, fuehrerschein, firmaAktiv, einpackservice, moebelmontage, halteverbotszone, klaviertransport],
  );

  const zusatz = [
    { id: 'einpack', label: 'Einpackservice', preis: einpackPreis(flaecheOk ? nFlaeche : 0), checked: einpackservice, set: setEinpackservice },
    { id: 'moebel', label: 'Möbel ab- und aufbauen', preis: ZUSATZ_PREISE.montage, checked: moebelmontage, set: setMoebelmontage },
    { id: 'halte', label: 'Halteverbot an beiden Adressen', preis: 2 * ZUSATZ_PREISE.halteverbotJeAdresse, checked: halteverbotszone, set: setHalteverbotszone },
    { id: 'klavier', label: 'Klaviertransport', preis: ZUSATZ_PREISE.klavier, checked: klaviertransport, set: setKlaviertransport },
  ];

  const firma = ergebnis?.firma;
  const selbst = ergebnis?.selbst;
  const wagen = selbst ? UMZUG_FAHRZEUGE[selbst.fahrzeug] : null;
  const spanne = firma ? `${eur(firma.von)} bis ${eur(firma.bis)}` : '';

  let vergleich = '';
  if (ergebnis && firma && selbst) {
    const lage = selbstGegenFirma(ergebnis);
    if (!firmaAktiv) vergleich = `Eine Umzugsfirma kostet dafür ohne Zusatzleistungen ungefähr ${spanne}, Treppen eingerechnet.`;
    else if (lage === 'guenstiger') vergleich = `Selbst organisiert kostet der Umzug rund ${eur(selbst.gesamt)}. Die Umzugsfirma kostet damit ${eur(firma.von - selbst.gesamt)} bis ${eur(firma.bis - selbst.gesamt)} mehr.`;
    else if (lage === 'inSpanne') vergleich = `Selbst organisiert kostet der Umzug rund ${eur(selbst.gesamt)}. Das liegt in der Preisspanne der Umzugsfirma, Eigenregie spart hier also wenig oder nichts.`;
    else vergleich = `Selbst organisiert kostet der Umzug rund ${eur(selbst.gesamt)}, also mehr als mit einer Umzugsfirma. Auf dieser Strecke summieren sich Fuhren, Miettage und Diesel.`;
  }

  const knopf = (aktiv: boolean) => `px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
    aktiv ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
  }`;
  const auswahl = (id: string, label: string, wert: Etage, setzen: (e: Etage) => void) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <select
        id={id}
        value={wert}
        onChange={(e) => setzen(e.target.value as Etage)}
        className="w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]"
      >
        {ETAGE_OPTIONEN.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
      </select>
    </div>
  );

  return (
    <div>
      {/* Wohnfläche */}
      <div className="mb-4">
        <label htmlFor="umzugskosten-wohnflaeche" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Wohnfläche der alten Wohnung</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {GROESSE_SCHNELLWAHL.map((g) => (
            <button type="button" key={g.wert} aria-pressed={nFlaeche === g.wert} onClick={() => setWohnflaeche(String(g.wert))} className={knopf(nFlaeche === g.wert)}>
              {g.label}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-1/2">
          <NummerEingabe
            id="umzugskosten-wohnflaeche"
            value={wohnflaeche}
            onChange={(v) => setWohnflaeche(clampInputValue(v, flaecheMin, flaecheMax))}
            onBlur={(v) => setWohnflaeche(clampInputValueOnBlur(v, flaecheMin, flaecheMax))}
            placeholder="60"
            einheit="m²"
            min={flaecheMin}
            max={flaecheMax}
          />
        </div>
      </div>

      {/* Entfernung */}
      <div className="mb-4">
        <label htmlFor="umzugskosten-entfernung" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Entfernung zwischen den Wohnungen</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {ENTFERNUNG_SCHNELLWAHL.map((e) => (
            <button type="button" key={e.wert} aria-pressed={nKm === e.wert} onClick={() => setEntfernung(String(e.wert))} className={knopf(nKm === e.wert)}>
              {e.label}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-1/2">
          <NummerEingabe
            id="umzugskosten-entfernung"
            value={entfernung}
            onChange={(v) => setEntfernung(clampInputValue(v, 0, kmMax))}
            onBlur={(v) => setEntfernung(clampInputValueOnBlur(v, 0, kmMax))}
            placeholder="50"
            einheit="km"
            min={0}
            max={kmMax}
          />
        </div>
      </div>

      {/* Art des Umzugs */}
      <div className="mb-4">
        <RadioToggleGroup
          name="umzug-art"
          legend="Art des Umzugs"
          options={[
            { value: 'firma', label: 'Mit Umzugsfirma' },
            { value: 'selbst', label: 'Selbst organisiert' },
          ]}
          value={art}
          onChange={(v) => setArt(v as Art)}
        />
      </div>

      {/* Etagen */}
      <div className="mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {auswahl('umzugskosten-etage-alt', 'Etage der alten Wohnung', etageAlt, setEtageAlt)}
          {auswahl('umzugskosten-etage-neu', 'Etage der neuen Wohnung', etageNeu, setEtageNeu)}
        </div>
        {!firmaAktiv && (
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Beim Selbstumzug kosten Treppen kein Geld, aber Zeit und Helfer. Die Etagen zählen hier nur für den Vergleich mit der Umzugsfirma.
          </p>
        )}
      </div>

      {firmaAktiv ? (
        <fieldset className="border-0 p-0 m-0 mb-6">
          <legend className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Zusatzleistungen</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {zusatz.map((z) => (
              <label
                key={z.id}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                  z.checked
                    ? 'bg-primary-50 dark:bg-primary-500/10 border-primary-300 dark:border-primary-500/50'
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={z.checked}
                  onChange={(e) => z.set(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 dark:text-primary-400 focus:ring-primary-400"
                />
                <span className="text-sm text-gray-800 dark:text-gray-200">{z.label}</span>
                <span className="ml-auto text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">+{eur(z.preis)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="mb-6">
          <RadioToggleGroup
            name="umzug-fuehrerschein"
            legend="Führerschein"
            options={[
              { value: 'b', label: 'Klasse B (bis 3,5 t)' },
              { value: 'c1', label: 'C1 oder alte Klasse 3 (bis 7,5 t)' },
            ]}
            value={fuehrerschein}
            onChange={(v) => setFuehrerschein(v as Fuehrerschein)}
          />
        </div>
      )}

      {!ergebnis && (
        <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Noch kein Ergebnis</p>
          <p className="text-amber-800 dark:text-amber-300 text-sm">Bitte ausfüllen: {fehlend.join(', ')}.</p>
        </div>
      )}

      {ergebnis && firma && selbst && wagen && (
        <>
          <div className="result-box mb-6">
            <p className="text-white/80 text-sm mb-1">
              {firmaAktiv ? 'Umzugsfirma, geschätzte Preisspanne' : 'Selbst organisiert, geschätzte Kosten'}
            </p>
            <p className="text-3xl min-[360px]:text-4xl sm:text-5xl font-bold">{firmaAktiv ? spanne : `rund ${eur(selbst.gesamt)}`}</p>
            <p className="text-white/80 text-sm mt-2">
              {firmaAktiv
                ? 'Was Ihre Firma verlangt, zeigt erst das Angebot nach der Besichtigung.'
                : `${wagen.name}${selbst.fahrten > 1 ? `, ${selbst.fahrten} Fuhren` : ''}, ${selbst.miettage === 1 ? '1 Miettag' : `${selbst.miettage} Miettage`}`}
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">So setzt sich der Betrag zusammen</h2>
            <div className="space-y-3">
              {firmaAktiv ? (
                <>
                  <Zeile label="Grundpreis" wert={firma.grundpreis} />
                  <Zeile label={`Wohnfläche (${formatEingabe(nFlaeche)} m² × ${eur(FIRMA_PREISE.jeQm)})`} wert={firma.flaeche} />
                  {firma.strecke > 0 && <Zeile label={`Strecke (${formatEingabe(nKm)} km × ${formatEuro(FIRMA_PREISE.jeKm)})`} wert={firma.strecke} />}
                  {firma.treppen > 0 && <Zeile label={`Treppen (${firma.etagen} ${firma.etagen === 1 ? 'Etage' : 'Etagen'} × ${eur(FIRMA_PREISE.jeEtage)})`} wert={firma.treppen} />}
                  {firma.einpackservice > 0 && <Zeile label="Einpackservice" wert={firma.einpackservice} />}
                  {firma.moebelmontage > 0 && <Zeile label="Möbel ab- und aufbauen" wert={firma.moebelmontage} />}
                  {firma.halteverbotszone > 0 && <Zeile label={`Halteverbot (2 × ${eur(ZUSATZ_PREISE.halteverbotJeAdresse)})`} wert={firma.halteverbotszone} />}
                  {firma.klaviertransport > 0 && <Zeile label="Klaviertransport" wert={firma.klaviertransport} />}
                </>
              ) : (
                <>
                  <Zeile label={`Miete ${wagen.name} (${selbst.miettage} × ${eur(wagen.miete)})`} wert={selbst.miete} />
                  {selbst.mehrKmKosten > 0 && <Zeile label={`Mehrkilometer (${formatEingabe(selbst.mehrKm)} km × ${formatEuro(SELBST_PREISE.mehrKm)})`} wert={selbst.mehrKmKosten} />}
                  {selbst.kraftstoff > 0 && <Zeile label={`Diesel (${formatEingabe(selbst.kmGesamt)} km, ${wagen.verbrauch} l je 100 km, ${formatEingabe(SPRITPREISE_REFERENZ.diesel, 2)} €/l)`} wert={selbst.kraftstoff} />}
                  {selbst.maut > 0 && <Zeile label={`Lkw-Maut (${formatEingabe(selbst.kmGesamt)} km × ${formatEingabe(MAUT_JE_KM * 100)} Cent)`} wert={selbst.maut} />}
                  <Zeile label={`Kartons und Material (${formatEingabe(nFlaeche)} m² × ${eur(SELBST_PREISE.verpackungJeQm)})`} wert={selbst.verpackung} />
                  <Zeile label="Verpflegung der Helfer" wert={selbst.verpflegung} />
                </>
              )}
              <div className="flex justify-between gap-4 text-sm pt-2 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-700 dark:text-gray-200 font-bold">{firmaAktiv ? 'Mittelwert' : 'Zusammen'}</span>
                <span className="font-bold text-primary-600 dark:text-primary-400 whitespace-nowrap">{eur(firmaAktiv ? firma.mitte : selbst.gesamt)}</span>
              </div>
              {firmaAktiv && (
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Die Spanne reicht {FIRMA_PREISE.spanne * 100} % nach unten und nach oben, auf 10 € gerundet.
                </p>
              )}
            </div>
            <Kostenbalken
              teile={firmaAktiv
                ? [
                    { label: 'Grundpreis und Fläche', wert: firma.grundpreis + firma.flaeche, farbe: BLAU },
                    { label: 'Strecke', wert: firma.strecke, farbe: ORANGE },
                    { label: 'Treppen', wert: firma.treppen, farbe: LILA },
                    { label: 'Zusatzleistungen', wert: firma.einpackservice + firma.moebelmontage + firma.halteverbotszone + firma.klaviertransport, farbe: GRUEN },
                  ]
                : [
                    { label: 'Miete', wert: selbst.miete + selbst.mehrKmKosten, farbe: BLAU },
                    { label: selbst.maut > 0 ? 'Diesel und Maut' : 'Diesel', wert: selbst.kraftstoff + selbst.maut, farbe: ORANGE },
                    { label: 'Material', wert: selbst.verpackung, farbe: GRUEN },
                    { label: 'Verpflegung', wert: selbst.verpflegung, farbe: LILA },
                  ]}
            />
          </div>

          {!firmaAktiv && (selbst.fahrten > 1 || selbst.fahrzeug === 'lkw75') && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6 text-sm text-amber-800 dark:text-amber-300 space-y-2">
              {selbst.fahrten > 1 && (
                <p>
                  <strong>{selbst.fahrten} Fuhren:</strong> Der Hausrat aus {formatEingabe(nFlaeche)} m² passt nicht auf einmal in diesen Wagen. Der Rechner zählt deshalb {formatEingabe(selbst.kmGesamt)} km.
                  {umzugsfahrzeug(nFlaeche, 'c1') !== selbst.fahrzeug && ` Mit Klasse C1 oder der alten Klasse 3 dürften Sie einen ${UMZUG_FAHRZEUGE.lkw75.name} fahren, der mehr fasst.`}
                </p>
              )}
              {selbst.fahrzeug === 'lkw75' && (
                <p>
                  <strong>{wagen.name}:</strong> Sie brauchen die Klasse C1 oder die alte Klasse 3. Auf Autobahnen und Bundesstraßen kostet er Lkw-Maut, auch bei einem privaten Umzug. Der Rechner setzt sie für die ganze Strecke an.
                </p>
              )}
            </div>
          )}

          <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
            <p className="text-blue-800 dark:text-blue-300 text-sm"><strong>Vergleich:</strong> {vergleich}</p>
          </div>

          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Weitere Kosten (nicht eingerechnet)</h2>
            <div className="space-y-3">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-gray-600 dark:text-gray-400">Nachsendeauftrag der Post ({NACHSENDEAUFTRAG.monate} Monate, online)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">{formatEuro(NACHSENDEAUFTRAG.online)}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-gray-600 dark:text-gray-400">Alte Wohnung selbst streichen (Farbe und Material)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">rund {eur(ergebnis.streichen)}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-gray-600 dark:text-gray-400">Ummeldung beim Einwohnermeldeamt</span>
                <span className="font-semibold text-green-700 dark:text-green-400">kostenlos</span>
              </div>
            </div>
          </div>

          <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-xl p-4 mb-4">
            <p className="font-bold text-green-800 dark:text-green-300 text-sm mb-2">Nicht vergessen:</p>
            <ul className="text-green-700 dark:text-green-400 text-sm space-y-1">
              <li>✓ Nachsendeauftrag bei der Post einrichten</li>
              <li>✓ Wohnsitz innerhalb von 2 Wochen ummelden</li>
              <li>✓ Strom- und Gasanbieter ummelden oder wechseln</li>
              <li>✓ Internet/Telefon am neuen Wohnort anmelden</li>
              <li>✓ Adressänderung bei Bank, Versicherungen, Arbeitgeber</li>
              <li>✓ Neue Adresse beim Rundfunkbeitrag melden</li>
            </ul>
          </div>

          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
            <p className="text-amber-800 dark:text-amber-300 text-xs">
              {firmaAktiv ? (
                <>
                  <strong>Hinweis:</strong> Richtwerte aus veröffentlichten Preisen, kein Angebot. Holen Sie mindestens drei Angebote ein. Am Wochenende und im Sommer verlangen viele Firmen {SAISONZUSCHLAG.von} bis {SAISONZUSCHLAG.bis} % mehr. Bei Schäden haftet die Firma bis {HAFTUNG_JE_M3} € je m³ Laderaum.
                </>
              ) : (
                <>
                  <strong>Hinweis:</strong> Richtwerte aus veröffentlichten Preisen. Miete, freie Kilometer und Selbstbeteiligung sind je Vermieter verschieden. Angesetzt sind {SELBST_PREISE.freiKmJeMiettag} freie Kilometer am Tag und ein weiterer Miettag je {SELBST_PREISE.kmJeMiettag} km Fahrt.
                </>
              )}
            </p>
          </div>

          <CrossLink href="/wohnen/mietrechner" emoji="🏠" text="Neue Miete berechnen" />
          <CrossLink href="/wohnen/nebenkosten-rechner" emoji="📋" text="Nebenkosten der neuen Wohnung" />

          <ErgebnisAktionen
            ergebnisText={firmaAktiv
              ? `Umzug mit ${formatEingabe(nFlaeche)} m² über ${formatEingabe(nKm)} km: Umzugsfirma ${spanne}, selbst organisiert rund ${eur(selbst.gesamt)}`
              : `Umzug mit ${formatEingabe(nFlaeche)} m² über ${formatEingabe(nKm)} km, selbst organisiert: rund ${eur(selbst.gesamt)} (${wagen.name}${selbst.fahrten > 1 ? `, ${selbst.fahrten} Fuhren` : ''})`}
            seitenTitel="Umzugskosten-Rechner"
          />

          <AiExplain
            rechnerName="Umzugskosten-Rechner"
            eingaben={{
              wohnflaeche: nFlaeche,
              entfernungKm: nKm,
              art: firmaAktiv ? 'Mit Umzugsfirma' : 'Selbst organisiert',
              etageAlt: ETAGE_OPTIONEN.find((e) => e.key === etageAlt)?.label ?? etageAlt,
              etageNeu: ETAGE_OPTIONEN.find((e) => e.key === etageNeu)?.label ?? etageNeu,
              ...(firmaAktiv
                ? { zusatzleistungen: zusatz.filter((z) => z.checked).map((z) => z.label).join(', ') || 'keine' }
                : { fuehrerschein: fuehrerschein === 'b' ? 'Klasse B' : 'Klasse C1 oder alte Klasse 3' }),
            }}
            ergebnis={{
              umzugsfirmaVon: firma.von,
              umzugsfirmaBis: firma.bis,
              selbstOrganisiert: selbst.gesamt,
              ...(firmaAktiv ? {} : { fahrzeug: wagen.name, fuhren: selbst.fahrten, miettage: selbst.miettage }),
            }}
          />
        </>
      )}
    </div>
  );
}
