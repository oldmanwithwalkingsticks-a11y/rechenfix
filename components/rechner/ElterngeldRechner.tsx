'use client';

import { useState, useMemo } from 'react';
import {
  berechneVergleich,
  monateMitMutterschaftsgeld,
  ELTERNGELD_BETRAEGE,
  ELTERNGELD_EINKOMMENSGRENZE_2026,
  ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024,
  ELTERNGELD_MONATE,
  ELTERNGELD_VORGEBURT_DECKEL_2026,
  type ElterngeldVariante,
} from '@/lib/berechnungen/elterngeld';
import { clampInputValue, formatEingabe, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

const NAME: Record<ElterngeldVariante, string> = { basis: 'Basiselterngeld', plus: 'ElterngeldPlus' };
const KINDER = [
  { value: '1', label: 'Ein Kind' },
  { value: '2', label: 'Zwillinge' },
  { value: '3', label: 'Drillinge' },
  { value: '4', label: 'Vierlinge' },
];
const ganz = (n: number) => n.toLocaleString('de-DE');
const fmt = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const betrag = (v: string) => clampInputValue(v, 0, 1_000_000);

export default function ElterngeldRechner() {
  const [nettoVorGeburt, setNettoVorGeburt] = useState('2500');
  const [nettoDanach, setNettoDanach] = useState('0');
  const [zvEInput, setZvEInput] = useState('');
  const [variante, setVariante] = useState<ElterngeldVariante>('basis');
  const [kinderInput, setKinderInput] = useState('1');
  const [geschwisterbonus, setGeschwisterbonus] = useState(false);
  const [mutterschaftsgeld, setMutterschaftsgeld] = useState(false);

  const nVor = parseDeutscheZahl(nettoVorGeburt);
  const nNach = parseDeutscheZahl(nettoDanach);
  const kinder = Number(kinderInput);
  const zvETrim = zvEInput.trim();
  const zvE = zvETrim === '' ? null : parseDeutscheZahl(zvETrim);

  const vergleich = useMemo(
    () => berechneVergleich({ nettoVorGeburt: nVor, nettoDanach: nNach, variante, kinder, geschwisterbonus, mutterschaftsgeld, zvE }),
    [nVor, nNach, variante, kinder, geschwisterbonus, mutterschaftsgeld, zvE]
  );
  const ergebnis = vergleich && vergleich[variante];
  const istPlus = variante === 'plus';
  const mitTeilzeit = nNach > 0;
  const grenzen = ELTERNGELD_BETRAEGE[variante];
  const monate = ELTERNGELD_MONATE[variante];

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
            { value: 'basis', label: NAME.basis },
            { value: 'plus', label: NAME.plus },
          ]}
          value={variante}
          onChange={(v) => setVariante(v as ElterngeldVariante)}
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">
          {grenzen.mindestens} bis {ganz(grenzen.hoechstens)} € im Monat, bis zu {monate.elternteil} Monate je Elternteil,
          als Paar zusammen {monate.paar}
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
          onChange={(v) => setNettoVorGeburt(betrag(v))}
          placeholder="z. B. 2500"
          einheit="€"
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Durchschnitt der zwölf Monate vor der Geburt, ohne Weihnachtsgeld und andere Einmalzahlungen
        </p>
      </div>

      {/* Nettoeinkommen nach der Geburt */}
      <div className="mb-5">
        <label htmlFor="elterngeld-nettoeinkommen-waehrend" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Nettoeinkommen nach der Geburt (monatlich)
        </label>
        <NummerEingabe
          id="elterngeld-nettoeinkommen-waehrend"
          value={nettoDanach}
          onChange={(v) => setNettoDanach(betrag(v))}
          placeholder="0 wenn nicht arbeitend"
          einheit="€"
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          0, wenn Sie nicht arbeiten. Neben dem Elterngeld sind im Schnitt bis zu 32 Stunden pro Woche erlaubt.
        </p>
      </div>

      {/* Mehrlinge */}
      <div className="mb-5">
        <RadioToggleGroup
          name="elterngeld-kinder"
          legend="Kinder bei dieser Geburt"
          options={KINDER}
          value={kinderInput}
          onChange={setKinderInput}
          columns={4}
        />
      </div>

      {/* zu versteuerndes Einkommen (für Anspruchsprüfung) */}
      <div className="mb-5">
        <label htmlFor="elterngeld-zve" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Zu versteuerndes Jahreseinkommen (freiwillig)
        </label>
        <NummerEingabe
          id="elterngeld-zve"
          value={zvEInput}
          onChange={(v) => setZvEInput(clampInputValue(v, 0, 100_000_000))}
          placeholder="z. B. 60000"
          einheit="€"
        />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Aus dem Steuerbescheid für das Kalenderjahr vor der Geburt, bei Paaren die Summe beider. Über{' '}
          {ganz(ELTERNGELD_EINKOMMENSGRENZE_2026)} € gibt es kein Elterngeld (§ 1 Abs. 8 BEEG).
        </p>
      </div>

      {/* Schalter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <ToggleButton
          label="Geschwisterbonus"
          sublabel="Noch ein Kind unter 3, zwei unter 6 oder eines mit Behinderung unter 14 Jahren"
          checked={geschwisterbonus}
          onChange={setGeschwisterbonus}
        />
        <ToggleButton
          label="Mutterschaftsgeld nach der Geburt"
          sublabel="Für Mütter, die im Mutterschutz Geld von Krankenkasse oder Arbeitgeber bekommen"
          checked={mutterschaftsgeld}
          onChange={setMutterschaftsgeld}
        />
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Kein Anspruch: § 1 Abs. 8 und § 28 Abs. 5 BEEG */}
      {ergebnis && ergebnis.anspruchAusgeschlossen && zvE !== null && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-2xl p-6 mb-4">
          <p className="text-base font-bold text-red-700 dark:text-red-300 mb-2">
            Kein Anspruch auf Elterngeld
          </p>
          <p className="text-sm text-red-800 dark:text-red-300 leading-relaxed">
            Ihr zu versteuerndes Jahreseinkommen liegt über {ganz(ELTERNGELD_EINKOMMENSGRENZE_2026)} €. Für Kinder, die ab dem
            1. April 2025 geboren sind, gibt es dann kein Elterngeld. Die Grenze ist für Paare und Alleinerziehende gleich
            (§ 1 Abs. 8 BEEG).
          </p>
          <p className="text-xs text-red-700 dark:text-red-300 mt-3">
            {zvE <= ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024
              ? `Ist Ihr Kind zwischen dem 1. April 2024 und dem 31. März 2025 geboren, liegt die Grenze bei ${ganz(ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024)} € und Sie haben Anspruch. Lassen Sie das Feld dann leer, um den Betrag zu sehen.`
              : 'Das Mutterschaftsgeld und der Zuschuss des Arbeitgebers hängen nicht von dieser Grenze ab.'}
          </p>
        </div>
      )}

      {/* Ergebnis */}
      {vergleich && ergebnis && !ergebnis.anspruchAusgeschlossen && (
        <div className="space-y-4">
          {/* Hauptergebnis */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
            <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">
              Monatliches {NAME[variante]}
            </p>
            <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">
              {fmt(ergebnis.monatlich)} €
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {ergebnis.begrenztDurch === 'mindestbetrag'
                ? 'Mindestbetrag'
                : ergebnis.begrenztDurch === 'obergrenze'
                  ? istPlus ? 'Obergrenze: halbes Basiselterngeld ohne Teilzeit' : 'Höchstbetrag'
                  : `${ergebnis.ersatzrate.toLocaleString('de-DE')} % ${mitTeilzeit ? 'des Einkommensunterschieds' : 'des Nettos vor der Geburt'}`}
              {ergebnis.monatlich > ergebnis.basisBetrag && ' plus Zuschlag'}
            </p>
          </div>

          {/* Dauer und Summe. Bis W183 stand hier nur der Betrag für 14 Monate; den gibt es nur für ein Paar mit gleichem
              Netto. Mit Mutterschaftsgeld werden der Mutter weniger Monate ausgezahlt (§ 4 Abs. 4 Satz 3 BEEG). */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl px-2 py-4 sm:px-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Auszahlung an Sie allein</p>
              <p className="text-lg sm:text-xl font-bold whitespace-nowrap text-gray-800 dark:text-gray-100">bis {ergebnis.monateElternteil} Monate</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {ergebnis.mutterschaftsMonate > 0
                  ? `nach ${ergebnis.mutterschaftsMonate} Monaten mit Mutterschaftsgeld`
                  : `Paar zusammen bis ${ergebnis.monatePaar} Monate`}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl px-2 py-4 sm:px-4 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Gesamt für Sie allein</p>
              <p className="text-lg sm:text-xl font-bold whitespace-nowrap text-accent-700 dark:text-accent-400">{fmt(ergebnis.gesamtEinElternteil)} €</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">über {ergebnis.monateElternteil} Monate</p>
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {ergebnis.mutterschaftsMonate > 0
              ? `Die ersten ${ergebnis.mutterschaftsMonate} Lebensmonate zählen als Basiselterngeld-Monate der Mutter. Das Mutterschaftsgeld wird angerechnet, daneben bleibt meist kein Elterngeld übrig (§ 3 Abs. 1 und § 4 Abs. 4 BEEG). `
              : `Mütter mit Mutterschaftsgeld bekommen für die ersten ${monateMitMutterschaftsgeld(kinder)} Lebensmonate meist kein Elterngeld ausgezahlt. Schalten Sie dafür oben „Mutterschaftsgeld nach der Geburt“ ein. `}
            Mit {istPlus ? '4' : '2'} Partnermonaten des anderen Elternteils käme das Paar auf bis zu {fmt(ergebnis.gesamt)} €
            ({ergebnis.monatePaar} Monate), wenn beide dasselbe Netto hatten; seine Monate richten sich nach seinem eigenen
            Einkommen. Kommt das Kind mindestens sechs Wochen zu früh, gibt es mehr Monate (§ 4 Abs. 5 BEEG).
          </p>

          {/* Aufschlüsselung */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aufschlüsselung</p>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              <Zeile
                label={mitTeilzeit ? 'Einkommensunterschied' : 'Netto vor der Geburt'}
                wert={`${fmt(ergebnis.relevantesEinkommen)} €`}
                hinweis={!mitTeilzeit ? undefined
                  : nNach >= Math.min(nVor, ELTERNGELD_VORGEBURT_DECKEL_2026) ? 'Ihr Einkommen nach der Geburt ist nicht geringer als vorher.'
                    : nVor > ELTERNGELD_VORGEBURT_DECKEL_2026
                      ? `${ganz(ELTERNGELD_VORGEBURT_DECKEL_2026)} € − ${formatEingabe(nNach)} €; vom Netto vor der Geburt zählen höchstens ${ganz(ELTERNGELD_VORGEBURT_DECKEL_2026)} € (§ 2 Abs. 3 BEEG)`
                      : `${formatEingabe(nVor)} € − ${formatEingabe(nNach)} €`}
              />
              <Zeile label={`davon ${ergebnis.ersatzrate.toLocaleString('de-DE')} % (Ersatzrate)`} wert={`${fmt(ergebnis.ausUnterschied)} €`} />
              {ergebnis.begrenztDurch === 'mindestbetrag' && (
                <Zeile label="Mindestbetrag" wert={`${fmt(grenzen.mindestens)} €`} />
              )}
              {ergebnis.begrenztDurch === 'obergrenze' && (
                <Zeile
                  label={istPlus ? 'Obergrenze' : 'Höchstbetrag'}
                  wert={`${fmt(ergebnis.obergrenze)} €`}
                  hinweis={istPlus ? 'Hälfte des Basiselterngeldes, das Sie ohne Einkommen nach der Geburt bekämen (§ 4a Abs. 2 BEEG)' : undefined}
                />
              )}
              {ergebnis.geschwisterbonusBetrag > 0 && (
                <Zeile
                  label="Geschwisterbonus"
                  wert={`+${fmt(ergebnis.geschwisterbonusBetrag)} €`}
                  hinweis={`10 %, mindestens ${fmt(grenzen.geschwisterMindestens)} €`}
                  zuschlag
                />
              )}
              {ergebnis.mehrlingszuschlag > 0 && (
                <Zeile
                  label="Mehrlingszuschlag"
                  wert={`+${fmt(ergebnis.mehrlingszuschlag)} €`}
                  hinweis={`${grenzen.jeWeiteresKind} € für jedes weitere Kind`}
                  zuschlag
                />
              )}
              <div className="flex justify-between gap-3 px-4 py-3 text-sm font-bold bg-primary-50/50 dark:bg-primary-500/5">
                <span className="text-gray-800 dark:text-gray-100">Elterngeld pro Monat</span>
                <span className="whitespace-nowrap text-primary-600 dark:text-primary-400">{fmt(ergebnis.monatlich)} €</span>
              </div>
            </div>
          </div>

          {/* Vergleichstabelle */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Vergleich: Basiselterngeld vs. ElterngeldPlus</p>
            </div>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Vergleich: Basiselterngeld vs. ElterngeldPlus">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <th className="text-left px-4 py-2.5 text-gray-600 dark:text-gray-400 font-medium"><span className="sr-only">Angabe</span></th>
                    {(['basis', 'plus'] as const).map(v => (
                      <th key={v} className={`text-right px-4 py-2.5 font-semibold ${variante === v ? 'text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        {NAME[v]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  <tr>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Pro Monat</td>
                    <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.basis.monatlich)} €</td>
                    <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.plus.monatlich)} €</td>
                  </tr>
                  <tr className="bg-primary-50/30 dark:bg-primary-500/5">
                    <td className="px-4 py-2.5 font-semibold text-gray-800 dark:text-gray-100">
                      Gesamt ein Elternteil ({vergleich.basis.monateElternteil} / {vergleich.plus.monateElternteil} Monate)
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-800 dark:text-gray-200">{fmt(vergleich.basis.gesamtEinElternteil)} €</td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-800 dark:text-gray-200">{fmt(vergleich.plus.gesamtEinElternteil)} €</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">
                      Paar mit Partnermonaten ({vergleich.basis.monatePaar} / {vergleich.plus.monatePaar} Monate), gleiches Netto
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.basis.gesamt)} €</td>
                    <td className="px-4 py-2.5 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(vergleich.plus.gesamt)} €</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">Obergrenze pro Monat ohne Zuschläge</td>
                    <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">{fmt(vergleich.basis.obergrenze)} €</td>
                    <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">{fmt(vergleich.plus.obergrenze)} €</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700">
              {!mitTeilzeit
                ? 'Ohne Einkommen nach der Geburt ist ElterngeldPlus halb so hoch und läuft doppelt so lange, in der Summe also gleich viel. Mit Teilzeit bringt es oft mehr.'
                : vergleich.mehrMitPlus >= 1
                  ? `Arbeiten Sie die ganze Zeit in diesem Umfang, bringt ElterngeldPlus zusammen ${fmt(vergleich.mehrMitPlus)} € mehr als Basiselterngeld.`
                  : 'Bei diesem Einkommen bringen beide Varianten zusammen gleich viel, ElterngeldPlus verteilt es auf die doppelte Zeit.'}
            </p>
          </div>

          {/* Einordnung */}
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4">
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              <strong>Hinweis:</strong> Vereinfachte Berechnung. Die Elterngeldstelle ermittelt das Netto mit eigenen Pauschalen,
              maßgeblich ist ihr Bescheid.
              {zvE === null && ` Ihr zu versteuerndes Einkommen haben Sie nicht angegeben: Über ${ganz(ELTERNGELD_EINKOMMENSGRENZE_2026)} € im Jahr besteht kein Anspruch.`}
            </p>
          </div>

          <CrossLink href="/arbeit/mutterschutz-rechner" emoji="🤱" text="Mutterschutz-Fristen berechnen" />

          <ErgebnisAktionen
            ergebnisText={`${NAME[variante]}: ${fmt(ergebnis.monatlich)} € / Monat, ${fmt(ergebnis.gesamtEinElternteil)} € für einen Elternteil (${ergebnis.monateElternteil} Monate${ergebnis.mutterschaftsMonate > 0 ? ' nach dem Mutterschaftsgeld' : ''}); Paar mit Partnermonaten bei gleichem Netto ${fmt(ergebnis.gesamt)} € (${ergebnis.monatePaar} Monate)`}
            seitenTitel="Elterngeld-Rechner"
            pdfDaten={[
              {
                titel: NAME[variante],
                zeilen: [
                  { label: mitTeilzeit ? 'Einkommensunterschied' : 'Netto vor der Geburt', wert: `${fmt(ergebnis.relevantesEinkommen)} €` },
                  { label: 'Ersatzrate', wert: `${ergebnis.ersatzrate.toLocaleString('de-DE')} %` },
                  { label: 'Elterngeld pro Monat', wert: `${fmt(ergebnis.monatlich)} €`, highlight: true },
                  { label: 'Ausgezahlte Monate ein Elternteil', wert: `${ergebnis.monateElternteil} Monate` },
                  { label: 'Gesamt ein Elternteil', wert: `${fmt(ergebnis.gesamtEinElternteil)} €` },
                  { label: `Paar mit Partnermonaten (${ergebnis.monatePaar} Monate, gleiches Netto)`, wert: `${fmt(ergebnis.gesamt)} €` },
                ],
              },
            ]}
          />
          <AiExplain
            rechnerName="Elterngeld-Rechner"
            eingaben={{
              nettoVorGeburt: nVor,
              nettoNachDerGeburt: nNach,
              variante: NAME[variante],
              kinderBeiDerGeburt: kinder,
              geschwisterbonus,
              mutterschaftsgeldNachDerGeburt: mutterschaftsgeld,
            }}
            ergebnis={{
              monatlich: ergebnis.monatlich,
              ersatzrateProzent: ergebnis.ersatzrate,
              begrenztDurch: ergebnis.begrenztDurch ?? 'keine Grenze',
              gesamtEinElternteil: ergebnis.gesamtEinElternteil,
              ausgezahlteMonateEinElternteil: ergebnis.monateElternteil,
              gesamtPaarBeiGleichemNetto: ergebnis.gesamt,
              ausgezahlteMonatePaar: ergebnis.monatePaar,
              basiselterngeldMonatlich: vergleich.basis.monatlich,
              elterngeldPlusMonatlich: vergleich.plus.monatlich,
              elterngeldPlusInsgesamtMehr: vergleich.mehrMitPlus,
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

function Zeile({ label, wert, hinweis, zuschlag = false }: { label: string; wert: string; hinweis?: string; zuschlag?: boolean }) {
  return (
    <div className="px-4 py-3 text-sm">
      <div className="flex justify-between gap-3">
        <span className="text-gray-600 dark:text-gray-400">{label}</span>
        <span className={`font-medium whitespace-nowrap ${zuschlag ? 'text-green-700 dark:text-green-400' : 'text-gray-800 dark:text-gray-200'}`}>{wert}</span>
      </div>
      {hinweis && <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{hinweis}</p>}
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
