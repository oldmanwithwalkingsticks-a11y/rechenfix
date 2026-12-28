'use client';

import { useState, useMemo } from 'react';
import {
  berechneMinijob,
  MINIJOB_GRENZE,
  MIDIJOB_OBERGRENZE,
  type MinijobArt,
} from '@/lib/berechnungen/minijob';
import { clampInputValue, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

// W200: die geltende Grenze aus der Lib (ab 01.01.2027: 633 €), vorher fest 603 mit „(Grenze)“
const GRENZE = String(MINIJOB_GRENZE);
const SCHNELLWAHL = Array.from(new Set(['150', '300', '450', '600', GRENZE]));

/** Eigener Beitrag zur Rentenversicherung: Regelfall, auf Antrag befreit (§ 6 Abs. 1b SGB VI), Altersrente nach der Regelaltersgrenze (§ 5 Abs. 4 SGB VI). */
type RvWahl = 'beitrag' | 'befreit' | 'altersrente';

// W207: „-“, „,“ und „.“ sowie negative Werte zählen als 0, vorher zeigte der Rechner „NaN €“ (Guard G1)
function zahlOderNull(wert: string): number {
  const zahl = parseDeutscheZahl(wert);
  return Number.isFinite(zahl) && zahl > 0 ? zahl : 0;
}

export default function MinijobRechner() {
  const [verdienst, setVerdienst] = useState('600');
  const [art, setArt] = useState<MinijobArt>('gewerblich');
  const [rv, setRv] = useState<RvWahl>('beitrag');
  const [schonRvPflichtig, setSchonRvPflichtig] = useState(false);
  const [krankenversicherung, setKrankenversicherung] = useState<'gesetzlich' | 'privat'>('gesetzlich');
  const [ueber30, setUeber30] = useState(false);
  const [stunden, setStunden] = useState('');

  const verdienstNum = zahlOderNull(verdienst);
  const stundenNum = zahlOderNull(stunden) || undefined;

  const ergebnisse = useMemo(() => {
    const rechne = (wahl: RvWahl) => berechneMinijob({
      verdienst: verdienstNum,
      art,
      rentenversicherungspflicht: wahl === 'beitrag',
      altersvollrente: wahl === 'altersrente',
      schonRvPflichtig,
      privatVersichert: krankenversicherung === 'privat',
      ohneU1: ueber30,
      stundenProWoche: stundenNum,
    });
    return { beitrag: rechne('beitrag'), befreit: rechne('befreit'), altersrente: rechne('altersrente') };
  }, [verdienstNum, art, schonRvPflichtig, krankenversicherung, ueber30, stundenNum]);
  const ergebnis = ergebnisse[rv];

  // W207: Pauschalen, Netto und Aufschlüsselung gibt es nur im Minijob. Darüber zeigt der Rechner die
  // Einordnung und verweist auf den Midijob- bzw. Brutto-Netto-Rechner.
  const istMinijob = ergebnis.status === 'minijob';
  const statusText = ergebnis.status === 'midijob' ? 'Midijob-Übergangsbereich' : 'reguläre Beschäftigung';

  const fmtEuro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace('-', '−');
  // W184: gewerblich enthalten die AG-Kosten den Beitrag zur Berufsgenossenschaft (gesetzliche
  // Unfallversicherung) nicht — vorher hieß das Ergebnis trotzdem „Gesamtkosten“. Im Privathaushalt
  // ist die Unfallversicherung (1,6 %) enthalten.
  const ohneBg = art === 'gewerblich';
  const agKostenLabel = ohneBg ? 'Arbeitgeberkosten (ohne Beitrag zur Berufsgenossenschaft)' : 'Arbeitgeber-Gesamtkosten';
  // W184: Prozent und Stunden vorher roh im Kopier-/PDF-Text („+31.17%“, „10.01 h“), jetzt de-DE
  const fmtZ = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });

  const statusLabel =
    ergebnis.status === 'minijob' ? { text: 'Minijob ✓', color: 'bg-green-700' } :
    ergebnis.status === 'midijob' ? { text: '⚠️ Midijob-Übergangsbereich', color: 'bg-orange-700' } :
    { text: '⚠️ Reguläre Beschäftigung', color: 'bg-red-600' }; // W188: Plaketten -700/-600 statt -500 (weiße Schrift ≥ 4,5:1)

  // Unter 175 € gilt der Mindestbeitrag, außer man ist schon anderweitig rentenversicherungspflichtig.
  const unterMindestbemessung = istMinijob && verdienstNum > 0 && verdienstNum < 175;
  const umlagenLabel = art === 'privathaushalt' ? 'Umlagen (U1, U2)' : ueber30 ? 'Umlagen (U2, Insolvenzgeld)' : 'Umlagen (U1, U2, Insolvenzgeld)';
  const eigenanteilSatz = art === 'gewerblich' ? '3,6' : '13,6';

  const fehlend = fehlendeFelder(
    ['Monatlicher Verdienst', verdienst],
  );

  return (
    <div>
      {/* === 1: Verdienst === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">1</span>
          Monatlicher Verdienst
        </h2>
        <NummerEingabe aria-label="Monatlicher Verdienst" value={verdienst} onChange={v => setVerdienst(clampInputValue(v, 0, null))} min={0} placeholder="600" einheit="€" />
        <div className="flex flex-wrap gap-2 mt-2">
          {SCHNELLWAHL.map(v => (
            <button type="button" aria-pressed={verdienst === v}
              key={v}
              onClick={() => setVerdienst(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${verdienst === v ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}
            >
              {v} €{v === GRENZE ? ' (Grenze)' : ''}
            </button>
          ))}
        </div>
        <div className={`mt-3 inline-block px-3 py-1 rounded-lg text-xs font-semibold text-white ${statusLabel.color}`}>
          {statusLabel.text}
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          Es zählt der Durchschnitt: Jahresverdienst geteilt durch 12, einschließlich Urlaubs- und Weihnachtsgeld, das sicher gezahlt wird. Einzelne Monate dürfen über der Grenze liegen.
        </p>
      </div>

      {/* === 2: Art === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">2</span>
          Art des Minijobs
        </h2>
        <RadioToggleGroup
          name="minijob-art"
          legend="Art des Minijobs"
          srOnlyLegend
          options={[
            { value: 'gewerblich', label: '🏢 Gewerblich' },
            { value: 'privathaushalt', label: '🏡 Privathaushalt' },
          ]}
          value={art}
          onChange={(v) => setArt(v as MinijobArt)}
        />
      </div>

      {/* === 3: Rentenversicherung === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">3</span>
          Rentenversicherung
        </h2>
        <RadioToggleGroup
          name="minijob-rv"
          legend="Rentenversicherung"
          srOnlyLegend
          options={[
            { value: 'beitrag', label: 'Mit eigenem Beitrag (Regelfall)' },
            { value: 'befreit', label: 'Befreit auf Antrag' },
            { value: 'altersrente', label: 'Volle Altersrente ab Regelaltersgrenze' },
          ]}
          value={rv}
          onChange={(v) => setRv(v as RvWahl)}
          columns={2}
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          {rv === 'beitrag' && <>Sie zahlen {eigenanteilSatz} % vom Verdienst und erwerben volle Rentenpunkte.</>}
          {rv === 'befreit' && <>Ihr Eigenanteil entfällt. Der Arbeitgeber zahlt seine Pauschale weiter, daraus entstehen Zuschläge zur Rente. Sie sind kleiner als die Rentenpunkte mit eigenem Beitrag.</>}
          {rv === 'altersrente' && <>Wer nach der Regelaltersgrenze eine volle Altersrente bekommt, ist ohne Antrag versicherungsfrei. Sie können darauf schriftlich verzichten; dann zahlen Sie den Eigenanteil und Ihre Rente steigt (§ 5 Abs. 4 SGB VI). Wählen Sie dafür „Mit eigenem Beitrag“.</>}
        </p>
        {unterMindestbemessung && rv === 'beitrag' && (
          <label className="flex items-start gap-2 cursor-pointer mt-3">
            <input type="checkbox" checked={schonRvPflichtig} onChange={e => setSchonRvPflichtig(e.target.checked)} className="w-5 h-5 mt-0.5 rounded text-primary-600 dark:text-primary-400 focus:ring-primary-200" />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Ich bin schon anderweitig rentenversicherungspflichtig: Hauptjob, Ausbildung, Pflege, Arbeitslosengeld I, Kindererziehungszeit oder mehrere Minijobs mit zusammen mindestens 175 €. Dann gilt der Mindestbeitrag aus 175 € nicht.
            </span>
          </label>
        )}
      </div>

      {/* === 4: Krankenversicherung und Betrieb (nur für die Kosten des Arbeitgebers) === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">4</span>
          Krankenversicherung des Minijobbers
        </h2>
        <RadioToggleGroup
          name="minijob-kv"
          legend="Krankenversicherung des Minijobbers"
          srOnlyLegend
          options={[
            { value: 'gesetzlich', label: 'Gesetzlich (auch familienversichert)' },
            { value: 'privat', label: 'Privat' },
          ]}
          value={krankenversicherung}
          onChange={(v) => setKrankenversicherung(v as 'gesetzlich' | 'privat')}
          columns={2}
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Zählt nur für die Kosten des Arbeitgebers: Die Pauschale zur Krankenversicherung zahlt er nur für gesetzlich Versicherte (§ 249b SGB V).
        </p>
        {art === 'gewerblich' && (
          <label className="flex items-start gap-2 cursor-pointer mt-3">
            <input type="checkbox" checked={ueber30} onChange={e => setUeber30(e.target.checked)} className="w-5 h-5 mt-0.5 rounded text-primary-600 dark:text-primary-400 focus:ring-primary-200" />
            <span className="text-sm text-gray-700 dark:text-gray-300">Der Betrieb hat mehr als 30 Beschäftigte. Dann entfällt die Umlage U1.</span>
          </label>
        )}
      </div>

      {/* === 5: Stunden === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">5</span>
          Stunden pro Woche <span className="text-xs font-normal text-gray-600 dark:text-gray-400">(optional)</span>
        </h2>
        <NummerEingabe aria-label="Stunden pro Woche (optional)" value={stunden} onChange={v => setStunden(clampInputValue(v, 0, null))} min={0} placeholder="z.B. 10" einheit="Std." />
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* === ERGEBNIS === */}
      {istMinijob ? (
        <div className="result-box mb-6">
          <p className="text-white/80 text-sm mb-1">Netto für Arbeitnehmer</p>
          <p className="text-5xl font-bold">{fmtEuro(ergebnis.nettoAN)} €</p>
          <p className="text-white/80 text-sm mt-1">
            {agKostenLabel}: <strong>{fmtEuro(ergebnis.agGesamtkosten)} €</strong>
          </p>
          {ergebnis.nettoAN < 0 && (
            <p className="text-white/80 text-sm mt-1">Sie zahlen drauf: Der Beitrag zur Rentenversicherung wird mindestens aus 175 € berechnet und ist höher als Ihr Verdienst.</p>
          )}
        </div>
      ) : (
        <div className="result-box mb-6">
          <p className="text-white/80 text-sm mb-1">{fmtEuro(ergebnis.verdienst)} € im Monat</p>
          <p className="text-4xl font-bold">Kein Minijob</p>
          <p className="text-white/80 text-sm mt-1">
            Über der Minijob-Grenze von {ergebnis.minijobGrenze} €: {statusText}, keine Pauschalabgaben
          </p>
        </div>
      )}

      {/* Midijob-Warnung */}
      {ergebnis.status === 'midijob' && (
        <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 rounded-xl p-4 mb-6">
          <p className="text-orange-800 dark:text-orange-300 text-sm">
            <strong>⚠️ Übergangsbereich (Midijob):</strong> Ihr Verdienst liegt über der Minijob-Grenze von {ergebnis.minijobGrenze} € und höchstens bei {MIDIJOB_OBERGRENZE.toLocaleString('de-DE')} €. Pauschalabgaben fallen hier nicht an: Der Arbeitgeber zahlt seinen regulären Anteil zur Sozialversicherung, Ihre Beiträge sind reduziert und steigen gleitend bis zum vollen Satz (§ 20 Abs. 2 SGB IV). Netto und Arbeitgeberkosten berechnet der <a href="/finanzen/midijob-rechner" className="underline underline-offset-2">Midijob-Rechner</a>.
          </p>
        </div>
      )}
      {ergebnis.status === 'regulaer' && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-4 mb-6">
          <p className="text-red-800 dark:text-red-300 text-sm">
            <strong>⚠️ Reguläre Beschäftigung:</strong> Ihr Verdienst liegt über dem Midijob-Übergangsbereich. Es gelten volle Sozialabgaben und Lohnsteuer nach Ihrer persönlichen Steuerklasse. Nutzen Sie den <a href="/finanzen/brutto-netto-rechner" className="underline underline-offset-2">Brutto-Netto-Rechner</a>.
          </p>
        </div>
      )}

      {/* Aufschlüsselung AN/AG — W207: nur im Minijob */}
      {istMinijob && (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mb-6">
        <div className="px-4 pt-4 pb-1">
          <h2 className="font-bold text-gray-700 dark:text-gray-200">Aufschlüsselung</h2>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Aufschlüsselung">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/30 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-400">
                <th className="px-4 py-2 text-left font-semibold">Position</th>
                <th className="px-4 py-2 text-right font-semibold">Arbeitnehmer</th>
                <th className="px-4 py-2 text-right font-semibold">Arbeitgeber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              <tr>
                <td className="px-4 py-2.5 text-gray-700 dark:text-gray-300">Bruttoverdienst</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.verdienst)} €</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.verdienst)} €</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">RV-Eigenanteil ({eigenanteilSatz} %{unterMindestbemessung && !schonRvPflichtig ? ', Beitrag mindestens aus 175 €' : ''})</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">{ergebnis.rvEigenanteil > 0 ? `−${fmtEuro(ergebnis.rvEigenanteil)} €` : '—'}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Pauschale Rentenversicherung ({art === 'gewerblich' ? '15' : '5'} %)</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">−{fmtEuro(ergebnis.agRentenversicherung)} €</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Pauschale Krankenversicherung {ergebnis.agKvSatzProzent > 0 ? `(${ergebnis.agKvSatzProzent.toLocaleString('de-DE')} %)` : '(entfällt, privat versichert)'}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">{ergebnis.agKrankenversicherung > 0 ? `−${fmtEuro(ergebnis.agKrankenversicherung)} €` : '—'}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Pauschale Lohnsteuer (2 %)</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">−{fmtEuro(ergebnis.agLohnsteuer)} €</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">{umlagenLabel}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">−{fmtEuro(ergebnis.agUmlagen)} €</td>
              </tr>
              {ergebnis.agUnfallversicherung > 0 && (
                <tr>
                  <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Unfallversicherung (1,6 %)</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">−{fmtEuro(ergebnis.agUnfallversicherung)} €</td>
                </tr>
              )}
              <tr className="bg-blue-50 dark:bg-blue-500/10 font-bold">
                <td className="px-4 py-3 text-blue-800 dark:text-blue-300">= Netto / {ohneBg ? 'AG-Kosten ohne BG-Beitrag' : 'Gesamtkosten'}</td>
                <td className="px-4 py-3 text-right tabular-nums text-blue-800 dark:text-blue-300">{fmtEuro(ergebnis.nettoAN)} €</td>
                <td className="px-4 py-3 text-right tabular-nums text-blue-800 dark:text-blue-300">{fmtEuro(ergebnis.agGesamtkosten)} €</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/30 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700">
          {ohneBg ? (
            <><strong>💡 Kosten Arbeitgeber:</strong> Ihr Minijob kostet den Arbeitgeber {fmtEuro(ergebnis.agGesamtkosten)} € — das sind {ergebnis.agAufschlagProzent.toLocaleString('de-DE')} % Aufschlag auf den Bruttoverdienst. Hinzu kommt der Beitrag zur Berufsgenossenschaft (gesetzliche Unfallversicherung), der je nach Branche unterschiedlich hoch ist und hier nicht enthalten ist.</>
          ) : (
            <><strong>💡 Gesamtkosten Arbeitgeber:</strong> Ihr Minijob kostet den Arbeitgeber insgesamt {fmtEuro(ergebnis.agGesamtkosten)} € — das sind {ergebnis.agAufschlagProzent.toLocaleString('de-DE')} % Aufschlag auf den Bruttoverdienst.</>
          )}
        </div>
      </div>
      )}

      {/* Stundenlohn-Info */}
      {ergebnis.stundenlohn !== null && (
        <div className={`border rounded-xl p-4 mb-6 ${ergebnis.unterMindestlohn ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30' : 'bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30'}`}>
          <p className={`text-sm ${ergebnis.unterMindestlohn ? 'text-red-800 dark:text-red-300' : 'text-green-800 dark:text-green-300'}`}>
            {ergebnis.unterMindestlohn ? '⚠️' : '✓'} <strong>Ihr Stundenlohn:</strong> {fmtEuro(ergebnis.stundenlohn)} €/Std. (aktueller Mindestlohn: {fmtEuro(ergebnis.mindestlohn)} €/Std.)
            {ergebnis.unterMindestlohn && <> — <strong>Stundenlohn unter Mindestlohn!</strong></>}
          </p>
          <p className="text-xs mt-1 text-gray-600 dark:text-gray-400">
            Bei {fmtEuro(ergebnis.verdienst)} € und Mindestlohn dürfen Sie max. <strong>{ergebnis.maxStundenProWoche.toLocaleString('de-DE')} Std./Woche</strong> arbeiten.
          </p>
        </div>
      )}

      {/* Vergleich: eigener Rentenbeitrag oder befreit. Bei voller Altersrente gibt es keine Befreiung und keine Zuschläge. */}
      {istMinijob && rv !== 'altersrente' && verdienstNum > 0 && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mb-6">
          <div className="px-4 pt-4 pb-1">
            <h2 className="font-bold text-gray-700 dark:text-gray-200">Mit eigenem Rentenbeitrag oder befreit</h2>
          </div>
          <div className="grid grid-cols-2 divide-x divide-gray-100 dark:divide-gray-700">
            {([['beitrag', 'Mit eigenem Beitrag', ergebnis.rentenpunkteMitBeitrag], ['befreit', 'Befreit', ergebnis.rentenpunkteBefreit]] as const).map(([wahl, name, punkte]) => (
              <div key={wahl} className={`p-3 sm:p-4 ${rv === wahl ? 'bg-primary-50 dark:bg-primary-500/10' : ''}`}>
                <div className="text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wide">{name}</div>
                <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-200 mt-1 whitespace-nowrap">{fmtEuro(ergebnisse[wahl].nettoAN)} €</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  {punkte.toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} Rentenpunkte im Jahr
                </div>
              </div>
            ))}
          </div>
          <p className="px-4 py-3 bg-gray-50 dark:bg-gray-700/30 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700">
            Der eigene Beitrag kostet {fmtEuro(ergebnisse.beitrag.rvEigenanteil * 12)} € im Jahr und bringt rund {fmtEuro(ergebnis.rentenplusEuroMonat)} € mehr Rente im Monat für jedes Jahr. Wichtiger sind für viele der Schutz bei Erwerbsminderung und der Zugang zur Reha: Dafür zählen vor allem Monate mit eigenem Beitrag.
          </p>
        </div>
      )}

      {/* Hinweis KV — W207: nur im Minijob, im Midijob besteht Versicherungsschutz */}
      {istMinijob && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="text-amber-800 dark:text-amber-300 text-xs">
            <strong>⚠️ Hinweis:</strong> Der Minijob versichert Sie nicht in der Krankenversicherung. Sie brauchen eine eigene Absicherung, zum Beispiel über den Hauptjob, die Familienversicherung, die studentische oder eine freiwillige Versicherung. Lohnsteuer zahlen Sie nicht, wenn der Arbeitgeber wie üblich die Pauschsteuer von 2 % übernimmt.
          </p>
        </div>
      )}

      <CrossLink href="/finanzen/brutto-netto-rechner" emoji="💰" text="Brutto-Netto-Rechner für reguläre Gehälter" />
      <CrossLink href="/finanzen/stundenlohn-rechner" emoji="⏱️" text="Stundenlohn berechnen" />
      <CrossLink href="/arbeit/teilzeit-rechner" emoji="📅" text="Teilzeit-Rechner: Gehalt bei reduzierter Arbeitszeit" />

      {istMinijob ? (
        <ErgebnisAktionen
          ergebnisText={`Minijob ${fmtEuro(ergebnis.verdienst)} € (${art}): Netto ${fmtEuro(ergebnis.nettoAN)} € | RV-Eigenanteil ${fmtEuro(ergebnis.rvEigenanteil)} € | ${ohneBg ? 'AG-Kosten ohne BG-Beitrag' : 'AG-Gesamtkosten'} ${fmtEuro(ergebnis.agGesamtkosten)} € (+${fmtZ(ergebnis.agAufschlagProzent)} %)`}
          seitenTitel="Minijob-Rechner"
          pdfDaten={[
            {
              titel: 'Minijob',
              zeilen: [
                { label: 'Verdienst pro Monat', wert: `${fmtEuro(ergebnis.verdienst)} €` },
                { label: 'Netto (Arbeitnehmer)', wert: `${fmtEuro(ergebnis.nettoAN)} €`, highlight: true },
                { label: 'RV-Eigenanteil', wert: ergebnis.rvEigenanteil > 0 ? `- ${fmtEuro(ergebnis.rvEigenanteil)} €` : 'entfällt' },
                { label: 'Stundenlohn', wert: ergebnis.stundenlohn !== null ? `${fmtEuro(ergebnis.stundenlohn)} €` : 'n/a' },
                { label: 'Max. Stunden pro Woche', wert: `${fmtZ(ergebnis.maxStundenProWoche)} h` },
              ],
            },
            {
              titel: 'Arbeitgeber-Kosten',
              zeilen: [
                { label: ohneBg ? 'AG-Kosten (ohne Beitrag zur Berufsgenossenschaft)' : 'AG-Gesamtkosten', wert: `${fmtEuro(ergebnis.agGesamtkosten)} €` },
                { label: `Pauschale Krankenversicherung (${fmtZ(ergebnis.agKvSatzProzent)} %)`, wert: `${fmtEuro(ergebnis.agKrankenversicherung)} €` },
                { label: 'Aufschlag', wert: `+ ${fmtZ(ergebnis.agAufschlagProzent)} %` },
              ],
            },
          ]}
        />
      ) : (
        <ErgebnisAktionen
          ergebnisText={`${fmtEuro(ergebnis.verdienst)} € im Monat: kein Minijob (Grenze ${ergebnis.minijobGrenze} €), ${statusText}, keine Pauschalabgaben`}
          seitenTitel="Minijob-Rechner"
          pdfDaten={[
            {
              titel: 'Einordnung',
              zeilen: [
                { label: 'Verdienst pro Monat', wert: `${fmtEuro(ergebnis.verdienst)} €` },
                { label: 'Minijob-Grenze', wert: `${ergebnis.minijobGrenze} €` },
                { label: 'Einordnung', wert: statusText, highlight: true },
              ],
            },
          ]}
        />
      )}

      <AiExplain
        rechnerName="Minijob-Rechner"
        eingaben={{
          verdienst: `${fmtEuro(verdienstNum)} €`,
          art,
          rentenversicherung: { beitrag: 'mit eigenem Beitrag', befreit: 'auf Antrag befreit', altersrente: 'versicherungsfrei (volle Altersrente nach der Regelaltersgrenze)' }[rv],
          krankenversicherung,
          betriebUeber30Beschaeftigte: art === 'gewerblich' ? (ueber30 ? 'ja' : 'nein') : 'Privathaushalt',
          stunden: stunden || 'nicht angegeben',
        }}
        ergebnis={istMinijob ? {
          status: ergebnis.status,
          nettoAN: `${fmtEuro(ergebnis.nettoAN)} €`,
          rvEigenanteil: `${fmtEuro(ergebnis.rvEigenanteil)} €`,
          rentenpunkteImJahr: rv === 'altersrente' ? 'keine' : `${ergebnis.rentenpunkteMitBeitrag} mit eigenem Beitrag, ${ergebnis.rentenpunkteBefreit} befreit (Unterschied ${fmtEuro(ergebnis.rentenplusEuroMonat)} € Monatsrente je Jahr)`,
          agKvPauschale: `${fmtZ(ergebnis.agKvSatzProzent)} % = ${fmtEuro(ergebnis.agKrankenversicherung)} €`,
          agGesamtkosten: `${fmtEuro(ergebnis.agGesamtkosten)} €${ohneBg ? ' (ohne Beitrag zur Berufsgenossenschaft)' : ''}`,
          agAufschlag: `${fmtZ(ergebnis.agAufschlagProzent)} %`,
          stundenlohn: ergebnis.stundenlohn !== null ? `${fmtEuro(ergebnis.stundenlohn)} €` : 'n/a',
        } : {
          status: ergebnis.status,
          einordnung: `kein Minijob, ${statusText}: über der Minijob-Grenze von ${ergebnis.minijobGrenze} €, keine Pauschalabgaben`,
          stundenlohn: ergebnis.stundenlohn !== null ? `${fmtEuro(ergebnis.stundenlohn)} €` : 'n/a',
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
