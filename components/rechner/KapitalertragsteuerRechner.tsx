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
import { BUNDESLAENDER, kirchensteuersatzFuer, type Bundesland } from '@/lib/berechnungen/einkommensteuer';

type Ertragsart = 'zinsen' | 'dividenden' | 'aktien' | 'aktien-etf' | 'misch-etf';

const ERTRAGSARTEN: { key: Ertragsart; label: string; teilfreistellung: number }[] = [
  { key: 'zinsen', label: 'Zinsen', teilfreistellung: 0 },
  { key: 'dividenden', label: 'Dividenden', teilfreistellung: 0 },
  { key: 'aktien', label: 'Aktien-Kursgewinne (direkt)', teilfreistellung: 0 },
  { key: 'aktien-etf', label: 'Aktien-ETF/Fonds (≥ 51 %)', teilfreistellung: 0.3 },
  { key: 'misch-etf', label: 'Misch-Fonds (≥ 25 % Aktien)', teilfreistellung: 0.15 },
];

type PauschStatus = 'nein' | 'teilweise' | 'ja';

export default function KapitalertragsteuerRechner() {
  const [ertragsart, setErtragsart] = useState<Ertragsart>('zinsen');
  const [ertrag, setErtrag] = useState('2000');
  const [pauschStatus, setPauschStatus] = useState<PauschStatus>('nein');
  const [restFreibetrag, setRestFreibetrag] = useState('500');
  const [verheiratet, setVerheiratet] = useState(false);
  const [kirchensteuer, setKirchensteuer] = useState(false);
  const [bundesland, setBundesland] = useState<Bundesland>('Nordrhein-Westfalen');
  const [verlusteAufgeteilt, setVerlusteAufgeteilt] = useState(false);
  const [verlusteAllgemein, setVerlusteAllgemein] = useState('0');
  const [verlusteAktien, setVerlusteAktien] = useState('0');

  const kirchensteuersatz = kirchensteuersatzFuer(bundesland);
  const nErtrag = Math.max(0, parseDeutscheZahl(ertrag));
  const nVerlusteAllgemein = Math.max(0, parseDeutscheZahl(verlusteAllgemein));
  const nVerlusteAktien = Math.max(0, parseDeutscheZahl(verlusteAktien));
  // Verlustverrechnung nach § 20 Abs. 6 EStG:
  // - Aktien-Topf: nur direkte Aktien-Veräußerungsverluste mit Aktien-Gewinnen
  // - Allgemeiner Topf: alle anderen Verluste mit allen anderen Kapitalerträgen
  // Im single-field-Modus (verlusteAufgeteilt=false) wird verlusteAllgemein als
  // pauschaler Topf verwendet — der User ist selbst verantwortlich, dass der
  // Wert zur Ertragsart passt.
  const nVerluste = verlusteAufgeteilt
    ? (ertragsart === 'aktien' ? nVerlusteAktien : nVerlusteAllgemein)
    : nVerlusteAllgemein;
  const pauschVoll = verheiratet ? 2000 : 1000;
  const art = ERTRAGSARTEN.find(a => a.key === ertragsart)!;

  const ergebnis = useMemo(() => {
    const verfuegbarerPausch =
      pauschStatus === 'nein'
        ? pauschVoll
        : pauschStatus === 'ja'
          ? 0
          : Math.max(0, parseDeutscheZahl(restFreibetrag));

    const nachTeilfreistellung = nErtrag * (1 - art.teilfreistellung);
    const teilfreistellungBetrag = nErtrag - nachTeilfreistellung;

    const nachVerlust = Math.max(0, nachTeilfreistellung - nVerluste);
    const steuerpflichtig = Math.max(0, nachVerlust - verfuegbarerPausch);

    // Kirchensteuer reduziert die Bemessungsgrundlage der Abgeltungssteuer leicht:
    // AbgSt = e / (4 + k) , k = 0.08 / 0.09
    let abgSt = 0;
    if (steuerpflichtig > 0) {
      if (kirchensteuer) {
        const k = kirchensteuersatz / 100;
        abgSt = steuerpflichtig / (4 + k);
      } else {
        abgSt = steuerpflichtig * 0.25;
      }
    }
    const soli = abgSt * 0.055;
    const kiSt = kirchensteuer ? abgSt * (kirchensteuersatz / 100) : 0;
    const steuerGesamt = abgSt + soli + kiSt;
    const nettoErtrag = nErtrag - steuerGesamt;
    const effektiverSatz = nErtrag > 0 ? (steuerGesamt / nErtrag) * 100 : 0;

    return {
      verfuegbarerPausch,
      teilfreistellungBetrag,
      nachTeilfreistellung,
      nachVerlust,
      steuerpflichtig,
      abgSt,
      soli,
      kiSt,
      steuerGesamt,
      nettoErtrag,
      effektiverSatz,
    };
  }, [nErtrag, art, pauschStatus, pauschVoll, restFreibetrag, nVerluste, kirchensteuer, kirchensteuersatz]);

  const fmt = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt0 = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  // W184: effektiver Steuersatz vorher toFixed(2) („26.38 %“), jetzt de-DE („26,38 %“)
  const satzText = ergebnis.effektiverSatz.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fehlend = fehlendeFelder(
    ['Höhe der Erträge pro Jahr', ertrag],
    pauschStatus === 'teilweise' && ['Restlicher Freibetrag', restFreibetrag],
  );

  return (
    <div>
      {/* Ertragsart */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Art der Kapitalerträge</label>
        <div className="flex flex-wrap gap-2">
          {ERTRAGSARTEN.map(a => (
            <button type="button" aria-pressed={ertragsart === a.key}
              key={a.key}
              onClick={() => setErtragsart(a.key)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-all min-h-[48px] ${
                ertragsart === a.key
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
        {art.teilfreistellung > 0 && (
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
            Teilfreistellung: <strong>{(art.teilfreistellung * 100).toFixed(0)} %</strong> steuerfrei (InvStG).
          </p>
        )}
      </div>

      {/* Ertrag */}
      <div className="mb-6">
        <label htmlFor="kapitalertragsteuer-hoehe-der-ertraege-pro" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Höhe der Erträge pro Jahr</label>
        <NummerEingabe id="kapitalertragsteuer-hoehe-der-ertraege-pro" value={ertrag} onChange={setErtrag} placeholder="2000" einheit="€/Jahr" />
      </div>

      {/* Familienstand */}
      <div className="mb-6">
        <RadioToggleGroup
          name="kapitalertrag-verheiratet"
          legend="Familienstand"
          options={[
            { value: 'nein', label: 'Single (1.000 €)' },
            { value: 'ja', label: 'Verheiratet (2.000 €)' },
          ]}
          value={verheiratet ? 'ja' : 'nein'}
          onChange={(v) => setVerheiratet(v === 'ja')}
        />
      </div>

      {/* Sparerpauschbetrag */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sparerpauschbetrag ausgeschöpft?</label>
        <div className="flex flex-col sm:flex-row gap-2">
          {([
            ['nein', `Nein (${fmt0(pauschVoll)} € frei)`],
            ['teilweise', 'Teilweise'],
            ['ja', 'Ja (komplett)'],
          ] as const).map(([val, label]) => (
            <button type="button" aria-pressed={pauschStatus === val}
              key={val}
              onClick={() => setPauschStatus(val)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all min-h-[48px] ${
                pauschStatus === val
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {pauschStatus === 'teilweise' && (
          <div className="mt-3">
            <label htmlFor="kapitalertragsteuer-restlicher-freibetrag" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Restlicher Freibetrag</label>
            <NummerEingabe id="kapitalertragsteuer-restlicher-freibetrag" value={restFreibetrag} onChange={setRestFreibetrag} placeholder="500" einheit="€" />
          </div>
        )}
      </div>

      {/* Kirchensteuer */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Kirchensteuer</label>
        <div className="flex gap-2">
          {([
            [false, 'Nein'],
            [true, 'Ja'],
          ] as const).map(([val, label]) => (
            <button type="button" aria-pressed={kirchensteuer === val}
              key={String(val)}
              onClick={() => setKirchensteuer(val)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all min-h-[48px] ${
                kirchensteuer === val
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {kirchensteuer && (
          <div className="mt-3">
            <label htmlFor="kest-bundesland" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
              Bundesland (8 % in Bayern und Baden-Württemberg, sonst 9 %)
            </label>
            <select
              id="kest-bundesland"
              value={bundesland}
              onChange={e => setBundesland(e.target.value as Bundesland)}
              className="w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]"
            >
              {BUNDESLAENDER.map(bl => (
                <option key={bl} value={bl}>{bl}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Verlustverrechnung */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Verlustverrechnung (optional)</label>
        {!verlusteAufgeteilt ? (
          <>
            <NummerEingabe aria-label="Verlustverrechnung" value={verlusteAllgemein} onChange={setVerlusteAllgemein} placeholder="0" einheit="€" />
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Realisierte Verluste aus dem gleichen Verlusttopf, die mit den Erträgen verrechnet werden können.</p>
          </>
        ) : (
          <div className="space-y-3">
            <div>
              <label htmlFor="kapitalertragsteuer-verluste-aktien-topf" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Verluste Aktien-Topf</label>
              <NummerEingabe id="kapitalertragsteuer-verluste-aktien-topf" value={verlusteAktien} onChange={setVerlusteAktien} placeholder="0" einheit="€" />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Nur aus direkt gehaltenen Aktien — nur mit Aktien-Kursgewinnen verrechenbar.</p>
            </div>
            <div>
              <label htmlFor="kapitalertragsteuer-verluste-allgemeiner-topf" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Verluste allgemeiner Topf</label>
              <NummerEingabe id="kapitalertragsteuer-verluste-allgemeiner-topf" value={verlusteAllgemein} onChange={setVerlusteAllgemein} placeholder="0" einheit="€" />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">ETF, Anleihen, Zertifikate u. a. — mit allen Erträgen außer direkten Aktien-Gewinnen verrechenbar.</p>
            </div>
            <div className="text-xs text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-2">
              Aktuell wirkt: <strong>{ertragsart === 'aktien' ? 'Aktien-Topf' : 'Allgemeiner Topf'}</strong> (abhängig von Ertragsart „{art.label}“).
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setVerlusteAufgeteilt(v => !v)}
          className="mt-2 text-xs text-primary-600 dark:text-primary-400 underline"
        >
          {verlusteAufgeteilt ? '→ Aufschlüsselung zurücknehmen (ein Feld)' : '→ Verluste nach Töpfen aufschlüsseln (§ 20 Abs. 6 EStG)'}
        </button>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      <div className="result-box mb-6" style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}>
        <p className="text-white/90 text-sm mb-1">Netto-Ertrag nach Steuern</p>
        <p className="text-5xl font-bold">{fmt0(ergebnis.nettoErtrag)} €</p>
        <p className="text-white/90 text-sm mt-1">
          Steuerlast: <strong>{fmt0(ergebnis.steuerGesamt)} €</strong> · effektiver Steuersatz: <strong>{satzText} %</strong>
        </p>
      </div>

      {/* Aufschlüsselung */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Aufschlüsselung</h2>
        <table className="w-full text-sm">
          <tbody>
            <tr className="text-gray-600 dark:text-gray-400">
              <td className="py-2">Brutto-Ertrag</td>
              <td className="py-2 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmt(nErtrag)} €</td>
            </tr>
            {art.teilfreistellung > 0 && (
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">− Teilfreistellung ({(art.teilfreistellung * 100).toFixed(0)} %)</td>
                <td className="py-2 text-right tabular-nums text-green-700 dark:text-green-400">− {fmt(ergebnis.teilfreistellungBetrag)} €</td>
              </tr>
            )}
            {nVerluste > 0 && (
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">− Verlustverrechnung</td>
                <td className="py-2 text-right tabular-nums text-green-700 dark:text-green-400">− {fmt(Math.min(nVerluste, ergebnis.nachTeilfreistellung))} €</td>
              </tr>
            )}
            <tr className="text-gray-600 dark:text-gray-400">
              <td className="py-2">− Sparerpauschbetrag</td>
              <td className="py-2 text-right tabular-nums text-green-700 dark:text-green-400">− {fmt(Math.min(ergebnis.verfuegbarerPausch, ergebnis.nachVerlust))} €</td>
            </tr>
            <tr className="text-gray-700 dark:text-gray-300 font-semibold">
              <td className="py-2">= Steuerpflichtig</td>
              <td className="py-2 text-right tabular-nums">{fmt(ergebnis.steuerpflichtig)} €</td>
            </tr>
            <tr className="text-gray-600 dark:text-gray-400">
              <td className="py-2">Abgeltungssteuer (25 %)</td>
              <td className="py-2 text-right tabular-nums text-red-700 dark:text-red-300">{fmt(ergebnis.abgSt)} €</td>
            </tr>
            <tr className="text-gray-600 dark:text-gray-400">
              <td className="py-2">Solidaritätszuschlag (5,5 %)</td>
              <td className="py-2 text-right tabular-nums text-red-700 dark:text-red-300">{fmt(ergebnis.soli)} €</td>
            </tr>
            {kirchensteuer && (
              <tr className="text-gray-600 dark:text-gray-400">
                <td className="py-2">Kirchensteuer ({kirchensteuersatz} %)</td>
                <td className="py-2 text-right tabular-nums text-red-700 dark:text-red-300">{fmt(ergebnis.kiSt)} €</td>
              </tr>
            )}
            <tr className="border-t-2 border-primary-200 dark:border-primary-500/40 font-bold text-primary-700 dark:text-primary-300">
              <td className="py-2">Steuerlast gesamt</td>
              <td className="py-2 text-right tabular-nums">{fmt(ergebnis.steuerGesamt)} €</td>
            </tr>
            <tr className="font-bold text-green-700 dark:text-green-400">
              <td className="py-2">Netto-Ertrag</td>
              <td className="py-2 text-right tabular-nums">{fmt(ergebnis.nettoErtrag)} €</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Hinweis-Box */}
      <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
        <p className="text-blue-800 dark:text-blue-300 text-xs">
          <strong>Tipp:</strong> Erteilen Sie Ihrer Bank einen <strong>Freistellungsauftrag</strong> über den Sparerpauschbetrag ({fmt0(pauschVoll)} € {verheiratet ? 'für Ehepaare' : 'Single'}), damit die Bank keine Steuer auf die ersten Erträge abführt. Der Freibetrag kann auf mehrere Banken verteilt werden — die Summe darf den Höchstbetrag aber nicht überschreiten.
        </p>
      </div>

      <CrossLink href="/finanzen/etf-sparplanrechner" emoji="📈" text="ETF-Sparplanrechner: Vermögensaufbau mit ETFs berechnen" />
      <CrossLink href="/finanzen/sparrechner" emoji="💰" text="Sparrechner: Zinsen und Endkapital berechnen" />
      <CrossLink href="/finanzen/steuererstattung-rechner" emoji="📄" text="Steuererstattungs-Rechner: Wie viel kommt vom Finanzamt zurück?" />

      <ErgebnisAktionen
        ergebnisText={`Kapitalertragsteuer: Bei ${fmt0(nErtrag)} € ${art.label} = ${fmt0(ergebnis.steuerGesamt)} € Steuern (effektiv ${satzText} %) → Netto ${fmt0(ergebnis.nettoErtrag)} €`}
        seitenTitel="Kapitalertragsteuer-Rechner"
        pdfDaten={[
          {
            titel: 'Steuer-Aufschlüsselung',
            zeilen: [
              { label: 'Abgeltungsteuer', wert: `- ${fmt(ergebnis.abgSt)} €` },
              { label: 'Solidaritätszuschlag', wert: `- ${fmt(ergebnis.soli)} €` },
              { label: 'Kirchensteuer', wert: `- ${fmt(ergebnis.kiSt)} €` },
              { label: 'Steuerlast gesamt', wert: `- ${fmt(ergebnis.steuerGesamt)} €` },
            ],
          },
          {
            titel: 'Ergebnis',
            zeilen: [
              { label: 'Netto-Ertrag', wert: `${fmt(ergebnis.nettoErtrag)} €`, highlight: true },
              { label: 'Effektiver Steuersatz', wert: `${satzText} %` },
            ],
          },
        ]}
      />

      <AiExplain
        rechnerName="Kapitalertragsteuer-Rechner"
        eingaben={{
          ertragsart: art.label,
          bruttoErtragEuro: fmt(nErtrag),
          sparerpauschbetragEuro: fmt0(ergebnis.verfuegbarerPausch),
          verheiratet: verheiratet ? 'Ja' : 'Nein',
          kirchensteuer: kirchensteuer ? `Ja (${kirchensteuersatz} %, ${bundesland})` : 'Nein',
          verlusteEuro: fmt(nVerluste),
          verlustToepfeAufgeteilt: verlusteAufgeteilt ? 'Ja' : 'Nein',
        }}
        ergebnis={{
          steuerpflichtigEuro: fmt(ergebnis.steuerpflichtig),
          abgeltungssteuerEuro: fmt(ergebnis.abgSt),
          soliEuro: fmt(ergebnis.soli),
          kirchensteuerEuro: fmt(ergebnis.kiSt),
          steuerGesamtEuro: fmt(ergebnis.steuerGesamt),
          nettoErtragEuro: fmt(ergebnis.nettoErtrag),
          effektiverSatzProzent: `${ergebnis.effektiverSatz.toFixed(2)} %`,
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
