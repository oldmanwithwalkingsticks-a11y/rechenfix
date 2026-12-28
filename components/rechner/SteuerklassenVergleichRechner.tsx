'use client';

import { useState, useMemo } from 'react';
import { berechneSteuerklassenVergleich, pvKinderAus, type KombinationErgebnis } from '@/lib/berechnungen/steuerklassen-vergleich';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import { BUNDESLAENDER, SV_RECHENSTAND } from '@/lib/berechnungen/brutto-netto';
import { getMinijobGrenzeMonat } from '@/lib/berechnungen/mindestlohn';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import SachsenHinweis from '@/components/ui/SachsenHinweis';

const fmtEuro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtEuro0 = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

const KINDER_OPTIONEN = [
  { value: '0', label: '0' },
  { value: '0.5', label: '0,5' },
  { value: '1', label: '1' },
  { value: '1.5', label: '1,5' },
  { value: '2', label: '2' },
  { value: '2.5', label: '2,5' },
  { value: '3', label: '3' },
  { value: '3.5', label: '3,5' },
  { value: '4', label: '4' },
  { value: '4.5', label: '4,5' },
  { value: '5', label: '5 oder mehr' },
];

// Pflegeversicherung (§ 55 Abs. 3 SGB XI): Es zählt, ob man Kinder hat, und ab dem zweiten, ob sie unter 25 sind. Der Wert ist
// das Feld kinderUnter25 der Lib; 1 steht für alle Eltern ohne Abschlag.
const PV_KINDER_OPTIONEN = [
  { value: '0', label: 'Keine Kinder (Zuschlag für Kinderlose)' },
  { value: '1', label: 'Eltern, höchstens ein Kind unter 25' },
  { value: '2', label: '2 Kinder unter 25' },
  { value: '3', label: '3 Kinder unter 25' },
  { value: '4', label: '4 Kinder unter 25' },
  { value: '5', label: '5 oder mehr Kinder unter 25' },
];

/** Ausgleich der Lohnsteuer bei der Steuererklärung als Text: „973 € Nachzahlung“, „345 € Erstattung“, „kein Ausgleich“. */
function ausgleichText(k: KombinationErgebnis): string {
  const betrag = Math.round(Math.abs(k.differenzZurSplitting));
  if (betrag === 0) return 'kein Ausgleich';
  return `${fmtEuro0(betrag)} € ${k.differenzZurSplitting < 0 ? 'Nachzahlung' : 'Erstattung'}`;
}

export default function SteuerklassenVergleichRechner() {
  const [brutto1, setBrutto1] = useState('55000');
  const [brutto2, setBrutto2] = useState('35000');
  const [kist1, setKist1] = useState(false);
  const [kist2, setKist2] = useState(false);
  const [bundesland, setBundesland] = useState('BW');
  const [kinder, setKinder] = useState('0');
  // null = noch nicht selbst gewählt, dann folgt die Auswahl den Kinderfreibeträgen.
  const [pvKinder, setPvKinder] = useState<string | null>(null);
  const pvKinderWert = pvKinder ?? String(pvKinderAus(parseFloat(kinder) || 0));

  const kirchensteuersatz = useMemo(() => {
    const bl = BUNDESLAENDER.find(b => b.kuerzel === bundesland);
    return (bl?.kirchensteuersatz ?? 9) as 8 | 9;
  }, [bundesland]);

  const ergebnis = useMemo(
    () => berechneSteuerklassenVergleich({
      bruttoJahr1: parseDeutscheZahl(brutto1),
      bruttoJahr2: parseDeutscheZahl(brutto2),
      kirchensteuer1: kist1,
      kirchensteuer2: kist2,
      kirchensteuersatz,
      kinderfreibetraege: parseFloat(kinder) || 0,
      kinderUnter25: parseInt(pvKinderWert, 10) || 0,
      bundesland,
    }),
    [brutto1, brutto2, kist1, kist2, kirchensteuersatz, kinder, pvKinderWert, bundesland],
  );

  const maxNetto = Math.max(...ergebnis.kombinationen.map(k => k.nettoGesamtMonat), 1);
  const istBeste = (name: string) => ergebnis.hoechstesMonatsnetto.includes(name);
  const besteName = ergebnis.hoechstesMonatsnetto.join(' oder ');
  const beste = ergebnis.kombinationen.find(k => istBeste(k.name))!;
  const minijobGrenze = getMinijobGrenzeMonat(SV_RECHENSTAND);
  const minijobPersonen = [ergebnis.minijob1 && 'Person 1', ergebnis.minijob2 && 'Person 2'].filter(Boolean).join(' und ');

  const beideNull = brutto1.trim() !== '' && brutto2.trim() !== '' && ergebnis.bruttoGesamt === 0;
  const fehlend = fehlendeFelder(
    ['Bruttojahresgehalt Person 1', brutto1],
    ['Bruttojahresgehalt Person 2', brutto2],
    beideNull && ['mindestens ein Bruttojahresgehalt (größer als 0)', ''],
  );

  return (
    <div>
      {/* === 1: Gehalt Person 1 === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">1</span>
          Bruttojahresgehalt Person 1
        </h2>
        <NummerEingabe aria-label="Bruttojahresgehalt Person 1" value={brutto1} onChange={setBrutto1} placeholder="55.000" einheit="€" />
      </div>

      {/* === 2: Gehalt Person 2 === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">2</span>
          Bruttojahresgehalt Person 2
        </h2>
        <NummerEingabe aria-label="Bruttojahresgehalt Person 2" value={brutto2} onChange={setBrutto2} placeholder="35.000" einheit="€" />
      </div>

      {/* === 3: Kirchensteuer === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">3</span>
          Kirchensteuer
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Person 1</p>
            <RadioToggleGroup
              name="skv-kist1"
              legend="Kirchensteuer Person 1"
              srOnlyLegend
              options={[
                { value: 'nein', label: 'Nein' },
                { value: 'ja', label: '⛪ Ja' },
              ]}
              value={kist1 ? 'ja' : 'nein'}
              onChange={(v) => setKist1(v === 'ja')}
            />
          </div>
          <div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Person 2</p>
            <RadioToggleGroup
              name="skv-kist2"
              legend="Kirchensteuer Person 2"
              srOnlyLegend
              options={[
                { value: 'nein', label: 'Nein' },
                { value: 'ja', label: '⛪ Ja' },
              ]}
              value={kist2 ? 'ja' : 'nein'}
              onChange={(v) => setKist2(v === 'ja')}
            />
          </div>
        </div>
      </div>

      {/* === 4: Bundesland === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">4</span>
          Bundesland
        </h2>
        <label htmlFor="skv-bundesland" className="sr-only">Bundesland</label>
        <select
          id="skv-bundesland"
          value={bundesland}
          onChange={e => setBundesland(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
        >
          {BUNDESLAENDER.map(bl => (
            <option key={bl.kuerzel} value={bl.kuerzel}>{bl.name} (KiSt {bl.kirchensteuersatz} %)</option>
          ))}
        </select>
        <SachsenHinweis bundesland={bundesland} />
      </div>

      {/* === 5: Kinderfreibeträge === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">5</span>
          Kinderfreibeträge
        </h2>
        <label htmlFor="skv-kinder" className="sr-only">Kinderfreibeträge</label>
        <select
          id="skv-kinder"
          value={kinder}
          onChange={e => setKinder(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
        >
          {KINDER_OPTIONEN.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Für jedes gemeinsame Kind 1, für ein Kind aus einer anderen Beziehung meist 0,5. Kinderfreibeträge senken nur Soli und Kirchensteuer.
        </p>
      </div>

      {/* === 6: Kinder in der Pflegeversicherung === */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">6</span>
          Kinder in der Pflegeversicherung
        </h2>
        <label htmlFor="skv-pv-kinder" className="sr-only">Kinder in der Pflegeversicherung</label>
        <select
          id="skv-pv-kinder"
          value={pvKinderWert}
          onChange={e => setPvKinder(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
        >
          {PV_KINDER_OPTIONEN.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Kinderlose ab 23 zahlen 0,6 Prozentpunkte Zuschlag. Wer Kinder hat, zahlt ihn auch dann nicht, wenn sie längst
          erwachsen sind; ab dem zweiten Kind unter 25 sinkt der Beitrag.
        </p>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* === ERGEBNIS === */}
      <div className="result-box mb-6">
        <p className="text-white/80 text-xs uppercase tracking-wide mb-1">Höchstes Monatsnetto</p>
        <p className="text-4xl font-bold">{besteName}</p>
        <p className="text-white/90 text-sm mt-2">
          Zusammen {fmtEuro(beste.nettoGesamtMonat)} € im Monat. Bei der Steuererklärung: {ausgleichText(beste)}.
        </p>
        <p className="text-white/90 text-sm mt-1">
          Die Jahressteuer ist in jeder Kombination gleich: rund {fmtEuro0(ergebnis.jahressteuerSplitting)} €.
        </p>
      </div>

      {minijobPersonen && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="text-amber-800 dark:text-amber-300 text-sm">
            <strong>Minijob?</strong> {minijobPersonen} {minijobPersonen.includes(' und ') ? 'verdienen' : 'verdient'} höchstens {fmtEuro0(minijobGrenze)} € im Monat. Zahlt der Arbeitgeber dafür die Pauschalsteuer von 2 % (§ 40a Abs. 2 EStG), was der Normalfall ist, spielt die Steuerklasse für diesen Lohn keine Rolle, und er gehört nicht in die Steuererklärung. Tragen Sie dann 0 € ein. Gerechnet ist hier ein Minijob, der nach der Steuerklasse versteuert wird.
          </p>
        </div>
      )}

      {/* Vergleichstabelle */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mb-6">
        <div className="px-4 pt-4 pb-1">
          <h2 className="font-bold text-gray-700 dark:text-gray-200">Vergleich aller Kombinationen</h2>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Vergleich aller Kombinationen">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/30 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-400">
                <th className="pl-4 pr-3 py-2 text-left font-semibold">Kombination</th>
                <th className="px-3 py-2 text-right font-semibold">Netto zusammen</th>
                <th className="px-3 py-2 text-right font-semibold">Ausgleich</th>
                <th className="px-3 py-2 text-right font-semibold">Netto Person 1</th>
                <th className="px-3 py-2 text-right font-semibold">Netto Person 2</th>
                <th className="px-3 py-2 text-right font-semibold">LSt P1</th>
                <th className="px-3 py-2 text-right font-semibold">LSt P2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {ergebnis.kombinationen.map(k => (
                <tr key={k.name} className={istBeste(k.name) ? 'bg-green-50 dark:bg-green-500/10 font-semibold' : ''}>
                  <td className="pl-4 pr-3 py-2.5 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {istBeste(k.name) && <span className="mr-1">⭐</span>}
                    {k.name}
                    {k.faktor !== undefined && (
                      <span className="block text-xs text-gray-600 dark:text-gray-400">
                        (Faktor {k.faktor.toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })})
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200 whitespace-nowrap font-bold">{fmtEuro0(k.nettoGesamtMonat)} €</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200 whitespace-nowrap">{ausgleichText(k)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200 whitespace-nowrap">{fmtEuro0(k.netto1Monat)} €</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200 whitespace-nowrap">{fmtEuro0(k.netto2Monat)} €</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200 whitespace-nowrap">{fmtEuro0(k.lohnsteuer1Monat)} €</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200 whitespace-nowrap">{fmtEuro0(k.lohnsteuer2Monat)} €</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
          Netto und Lohnsteuer (LSt) im Monat. Ausgleich: einmal bei der Steuererklärung, im Jahr einbehaltene Lohnsteuer minus
          gemeinsame Jahressteuer. Soli und Kirchensteuer kommen hinzu; weitere Einkünfte und Abzüge ändern den Betrag.
          {ergebnis.faktor >= 1 && ' Einen Faktor trägt das Finanzamt hier nicht ein: Er müsste kleiner als 1 sein, und beide müssen Arbeitslohn beziehen (§ 39f Abs. 1 EStG).'}
        </p>
      </div>

      {/* Balkendiagramm */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Monatliches Netto-Einkommen je Kombination</h2>
        <div className="space-y-4">
          {ergebnis.kombinationen.map(k => {
            const totalBreite = (k.nettoGesamtMonat / maxNetto) * 100;
            const anteil1 = k.nettoGesamtMonat > 0 ? (k.netto1Monat / k.nettoGesamtMonat) * totalBreite : 0;
            const anteil2 = k.nettoGesamtMonat > 0 ? (k.netto2Monat / k.nettoGesamtMonat) * totalBreite : 0;
            return (
              <div key={k.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className={`font-semibold ${istBeste(k.name) ? 'text-green-700 dark:text-green-300' : 'text-gray-700 dark:text-gray-300'}`}>
                    {istBeste(k.name) && '⭐ '}
                    {k.name}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">{fmtEuro0(k.nettoGesamtMonat)} €</span>
                </div>
                <div className="h-6 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden flex">
                  <div className="h-full bg-blue-500" style={{ width: `${anteil1}%` }} title={`Person 1: ${fmtEuro0(k.netto1Monat)} €`} />
                  <div className="h-full bg-green-500" style={{ width: `${anteil2}%` }} title={`Person 2: ${fmtEuro0(k.netto2Monat)} €`} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex gap-4 mt-3 text-xs text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-blue-500 rounded"></span>Person 1</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-green-500 rounded"></span>Person 2</span>
        </div>
      </div>

      {/* Hinweis */}
      <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
        <p className="text-blue-800 dark:text-blue-300 text-sm">
          <strong>ℹ️ Wichtig:</strong> Die Steuerklassenwahl beeinflusst nur die <strong>monatliche Lohnsteuervorauszahlung</strong>, NICHT die Jahressteuer. Bei III/V hat der Hauptverdiener mehr Netto im Monat, dafür kommt bei der Steuererklärung oft eine Nachzahlung. Ist sie hoch, kann das Finanzamt zusätzlich Vorauszahlungen für das nächste Jahr festsetzen (ab 400 € im Jahr, § 37 Abs. 5 EStG). IV/IV mit Faktor trifft die Jahressteuer fast genau.
        </p>
      </div>

      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
        <p className="text-amber-800 dark:text-amber-300 text-xs">
          <strong>⚠️ Hinweis:</strong> Lohnsteuer, Soli und Kirchensteuer nach dem amtlichen Programmablaufplan 2026, Faktor nach § 39f EStG (drei Nachkommastellen, abgeschnitten). Annahmen: beide gesetzlich versichert mit durchschnittlichem Zusatzbeitrag 2,9 %, Jahressteuer nach Splittingtarif mit Pauschbeträgen und Vorsorgepauschale. Bei III/V und beim Faktorverfahren ist die Steuererklärung Pflicht (§ 46 Abs. 2 Nr. 3a EStG).
        </p>
      </div>

      <CrossLink href="/finanzen/splitting-rechner" emoji="💑" text="Splittingvorteil berechnen" />
      <CrossLink href="/finanzen/einkommensteuer-rechner" emoji="📋" text="Einkommensteuer berechnen" />
      <CrossLink href="/finanzen/brutto-netto-rechner" emoji="💶" text="Brutto-Netto-Gehalt berechnen" />
      <CrossLink href="/finanzen/elterngeld-rechner" emoji="👶" text="Elterngeld berechnen" />

      <ErgebnisAktionen
        ergebnisText={`Steuerklassen-Vergleich: Höchstes Monatsnetto ${besteName} | ${ergebnis.kombinationen.map(k => `${k.name}: ${fmtEuro0(k.nettoGesamtMonat)} €/Monat, ${ausgleichText(k)}`).join(' | ')} | Jahressteuer in jeder Kombination ${fmtEuro0(ergebnis.jahressteuerSplitting)} €`}
        seitenTitel="Steuerklassen-Vergleich-Rechner"
        pdfDaten={[
          {
            titel: 'Steuerklassen-Vergleich (Netto/Monat)',
            wertSpalte: 'Gesamt-Netto',
            zeilen: [
              ...ergebnis.kombinationen.map((k) => ({
                label: k.name,
                wert: `${fmtEuro0(k.nettoGesamtMonat)} €`,
                highlight: istBeste(k.name),
              })),
            ],
          },
          {
            titel: 'Ausgleich bei der Steuererklärung (Lohnsteuer)',
            wertSpalte: 'Nachzahlung oder Erstattung',
            zeilen: [
              ...ergebnis.kombinationen.map((k) => ({ label: k.name, wert: ausgleichText(k) })),
              { label: 'Jahressteuer in jeder Kombination', wert: `${fmtEuro0(ergebnis.jahressteuerSplitting)} €`, highlight: true },
            ],
          },
        ]}
      />

      <AiExplain
        rechnerName="Steuerklassen-Vergleich-Rechner"
        eingaben={{
          brutto1: `${fmtEuro0(parseDeutscheZahl(brutto1))} €/Jahr`,
          brutto2: `${fmtEuro0(parseDeutscheZahl(brutto2))} €/Jahr`,
          kirchensteuerP1: kist1 ? 'Ja' : 'Nein',
          kirchensteuerP2: kist2 ? 'Ja' : 'Nein',
          bundesland: BUNDESLAENDER.find(b => b.kuerzel === bundesland)?.name || bundesland,
          kinderfreibetraege: kinder,
          kinderPflegeversicherung: PV_KINDER_OPTIONEN.find(o => o.value === pvKinderWert)?.label ?? pvKinderWert,
        }}
        ergebnis={{
          hoechstesMonatsnetto: besteName,
          ...Object.fromEntries(ergebnis.kombinationen.map(k => [
            k.name,
            `zusammen ${fmtEuro0(k.nettoGesamtMonat)} € netto im Monat, bei der Steuererklärung: ${ausgleichText(k)}`,
          ])),
          jahressteuerInJederKombination: `${fmtEuro0(ergebnis.jahressteuerSplitting)} €`,
          ...(ergebnis.faktor < 1 ? { faktor: ergebnis.faktor.toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) } : {}),
          ...(minijobPersonen ? { minijob: `${minijobPersonen}: höchstens ${fmtEuro0(minijobGrenze)} € im Monat. Bei Pauschalsteuer des Arbeitgebers mit 0 € rechnen.` } : {}),
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
