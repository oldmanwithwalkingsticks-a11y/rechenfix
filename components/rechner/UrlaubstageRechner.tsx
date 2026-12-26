'use client';

import { useState, useMemo } from 'react';
import {
  berechneUrlaubsanspruch,
  berechneResturlaub,
  type UrlaubsanspruchEingabe,
  type ResturlaubEingabe,
} from '@/lib/berechnungen/urlaubstage';
import { clampInputValue, clampInputValueOnBlur, parseDeutscheZahl } from '@/lib/zahlenformat';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import { AffiliateBox } from '@/components/AffiliateBox';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';

type Modus = 'anspruch' | 'resturlaub';

const fmtZahl = (n: number) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export default function UrlaubstageRechner() {
  const [modus, setModus] = useState<Modus>('anspruch');

  // Modus 1: Urlaubsanspruch
  const [vertraglicheTage, setVertraglicheTage] = useState('30');
  const [arbeitstageProWoche, setArbeitstageProWoche] = useState<5 | 6>(5);
  const [beschaeftigungsBeginn, setBeschaeftigungsBeginn] = useState('');
  const [beschaeftigungsEnde, setBeschaeftigungsEnde] = useState('');
  const [teilzeit, setTeilzeit] = useState(false);
  const [teilzeitTage, setTeilzeitTage] = useState('3');
  const [schwerbehindert, setSchwerbehindert] = useState(false);
  const [zwoelftelung, setZwoelftelung] = useState(false);

  // Modus 2: Resturlaub
  const [urlaubstageProJahr, setUrlaubstageProJahr] = useState('30');
  const [restArbeitstage, setRestArbeitstage] = useState<5 | 6>(5);
  const [kuendigungsDatum, setKuendigungsDatum] = useState('');
  const [bereitsGenommen, setBereitsGenommen] = useState('10');

  const anspruchEingabe: UrlaubsanspruchEingabe = useMemo(() => ({
    vertraglicheTage: parseDeutscheZahl(vertraglicheTage) || 0,
    arbeitstageProWoche,
    beschaeftigungsBeginn: beschaeftigungsBeginn || null,
    beschaeftigungsEnde: beschaeftigungsEnde || null,
    teilzeit,
    teilzeitTage: parseInt(teilzeitTage, 10) || 0,
    schwerbehindert,
    zwoelftelungMehrurlaub: zwoelftelung,
  }), [vertraglicheTage, arbeitstageProWoche, beschaeftigungsBeginn, beschaeftigungsEnde, teilzeit, teilzeitTage, schwerbehindert, zwoelftelung]);

  const resturlaubEingabe: ResturlaubEingabe = useMemo(() => ({
    urlaubstageProJahr: parseDeutscheZahl(urlaubstageProJahr) || 0,
    arbeitstageProWoche: restArbeitstage,
    kuendigungsDatum,
    bereitsGenommen: parseDeutscheZahl(bereitsGenommen) || 0,
  }), [urlaubstageProJahr, restArbeitstage, kuendigungsDatum, bereitsGenommen]);

  const anspruchErgebnis = useMemo(() => berechneUrlaubsanspruch(anspruchEingabe), [anspruchEingabe]);
  const resturlaubErgebnis = useMemo(() => berechneResturlaub(resturlaubEingabe), [resturlaubEingabe]);

  const fehlend = fehlendeFelder(
    modus === 'anspruch' && ['Vertragliche Urlaubstage/Jahr', vertraglicheTage, '>0'],
    modus === 'anspruch' && teilzeit && ['Arbeitstage pro Woche', teilzeitTage, '>0'],
    modus === 'resturlaub' && ['Urlaubstage pro Jahr', urlaubstageProJahr],
    modus === 'resturlaub' && ['Bereits genommene Tage', bereitsGenommen],
  );

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {([
          { key: 'anspruch' as Modus, label: 'Urlaubsanspruch berechnen' },
          { key: 'resturlaub' as Modus, label: 'Resturlaub bei Kündigung' },
        ]).map(t => (
          <button type="button" aria-pressed={modus === t.key}
            key={t.key}
            onClick={() => setModus(t.key)}
            className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              modus === t.key
                ? 'bg-primary-500 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Modus 1: Urlaubsanspruch */}
      {modus === 'anspruch' && (
        <div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label htmlFor="urlaubstage-vertragliche-urlaubstage-jahr" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Vertragliche Urlaubstage/Jahr</label>
              <NummerEingabe
                id="urlaubstage-vertragliche-urlaubstage-jahr"
                value={vertraglicheTage}
                onChange={w => setVertraglicheTage(clampInputValue(w, 0, 365))}
                onBlur={w => setVertraglicheTage(clampInputValueOnBlur(w, 0, 365))}
                min={0}
                max={365}
                einheit="Tage"
              />
            </div>
            <div>
              <label htmlFor="urlaubstage-select-1" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Arbeitstage pro Woche</label>
              <select id="urlaubstage-select-1"
                value={arbeitstageProWoche}
                onChange={e => setArbeitstageProWoche(parseInt(e.target.value, 10) as 5 | 6)}
                className="input-field w-full"
              >
                <option value={5}>5-Tage-Woche</option>
                <option value={6}>6-Tage-Woche</option>
              </select>
            </div>
          </div>

          {/* Unterjährig */}
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Beschäftigungszeitraum (optional)</p>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label htmlFor="urlaubstage-eintritt" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Eintritt</label>
              <input
                id="urlaubstage-eintritt"
                type="date"
                value={beschaeftigungsBeginn}
                onChange={e => setBeschaeftigungsBeginn(e.target.value)}
                className="input-field w-full"
              />
            </div>
            <div>
              <label htmlFor="urlaubstage-austritt" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Austritt</label>
              <input
                id="urlaubstage-austritt"
                type="date"
                value={beschaeftigungsEnde}
                onChange={e => setBeschaeftigungsEnde(e.target.value)}
                className="input-field w-full"
              />
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
            Leer lassen = Beschäftigung im ganzen Jahr. Teilurlaub (ein Zwölftel je vollem Monat) gibt es nur bei Eintritt ab 1. Juli, bei Austritt vor Ablauf der sechsmonatigen Wartezeit oder bei Austritt bis 30. Juni (§ 5 Abs. 1 BUrlG). Sonst besteht der volle Jahresurlaub.
          </p>
          {(beschaeftigungsBeginn || beschaeftigungsEnde) && (
            <label className="flex items-start gap-2 mb-4 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={zwoelftelung}
                onChange={e => setZwoelftelung(e.target.checked)}
                className="w-5 h-5 mt-0.5"
              />
              <span>Arbeitsvertrag kürzt den Mehrurlaub über dem gesetzlichen Minimum bei Ein- oder Austritt anteilig (Zwölftelungsklausel)</span>
            </label>
          )}

          {/* Teilzeit */}
          <div className="flex items-center gap-3 mb-3">
            <button
              type="button"
              role="switch"
              aria-checked={teilzeit}
              aria-label="Teilzeit"
              onClick={() => setTeilzeit(!teilzeit)}
              className={`w-10 h-6 rounded-full transition-all relative ${
                teilzeit ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                teilzeit ? 'left-[18px]' : 'left-0.5'
              }`} />
            </button>
            <span className="text-sm text-gray-700 dark:text-gray-300">Teilzeit</span>
          </div>
          {teilzeit && (
            <div className="mb-4">
              <label htmlFor="urlaubstage-arbeitstage-pro-woche" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Arbeitstage pro Woche (Teilzeit)</label>
              <input
                id="urlaubstage-arbeitstage-pro-woche"
                type="number"
                inputMode="numeric"
                min="1"
                max={arbeitstageProWoche - 1}
                value={teilzeitTage}
                onChange={e => setTeilzeitTage(clampInputValue(e.target.value, 1, arbeitstageProWoche - 1))}
                onBlur={e => setTeilzeitTage(clampInputValueOnBlur(e.target.value, 1, arbeitstageProWoche - 1))}
                className="input-field w-32"
              />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Umrechnung: {teilzeitTage}/{arbeitstageProWoche} der Vollzeit-Tage
              </p>
            </div>
          )}

          {/* Schwerbehinderung */}
          <div className="flex items-center gap-3 mb-6">
            <button
              type="button"
              role="switch"
              aria-checked={schwerbehindert}
              aria-label="Schwerbehindert (GdB ≥ 50)"
              onClick={() => setSchwerbehindert(!schwerbehindert)}
              className={`w-10 h-6 rounded-full transition-all relative ${
                schwerbehindert ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                schwerbehindert ? 'left-[18px]' : 'left-0.5'
              }`} />
            </button>
            <span className="text-sm text-gray-700 dark:text-gray-300">Schwerbehindert (GdB ≥ 50)</span>
          </div>

          <ErgebnisBereich fehlend={fehlend}>
          {/* Ergebnis */}
          {anspruchErgebnis && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">Ihr Urlaubsanspruch</p>
                <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">
                  {fmtZahl(anspruchErgebnis.gesamt)} Tage
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  ≈ {fmtZahl(anspruchErgebnis.wochen)} Wochen Urlaub
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                  {anspruchErgebnis.regel}{anspruchErgebnis.anteiligMonate !== null || beschaeftigungsBeginn || beschaeftigungsEnde ? ` · Kalenderjahr ${anspruchErgebnis.rechenjahr}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Gesetzl. Minimum</p>
                  <p className="text-lg font-bold text-gray-800 dark:text-gray-100">
                    {fmtZahl(anspruchErgebnis.gesetzlichMinimum)} Tage
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Über Minimum</p>
                  <p className={`text-lg font-bold ${
                    anspruchErgebnis.ueberMinimum >= 0
                      ? 'text-green-700 dark:text-green-400'
                      : 'text-red-700 dark:text-red-300'
                  }`}>
                    {anspruchErgebnis.ueberMinimum >= 0 ? '+' : ''}{fmtZahl(anspruchErgebnis.ueberMinimum)} Tage
                  </p>
                </div>
              </div>

              {!anspruchErgebnis.teilurlaub && !Number.isInteger(anspruchErgebnis.gesamt) && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Der Bruchteil bleibt stehen. Aufgerundet wird nach dem Gesetz nur der Teilurlaub im Eintritts- oder Austrittsjahr (§ 5 Abs. 2 BUrlG). Ihr Arbeits- oder Tarifvertrag kann eine Rundung zu Ihren Gunsten vorsehen.
                </p>
              )}

              {/* Aufschlüsselung */}
              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aufschlüsselung</p>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  {anspruchErgebnis.aufschluesselung.map((z, i) => (
                    <div key={i} className={`flex justify-between px-4 py-3 text-sm ${
                      i === anspruchErgebnis.aufschluesselung.length - 1
                        ? 'bg-primary-50/50 dark:bg-primary-500/5 font-bold text-primary-700 dark:text-primary-300'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      <span>{z.label}</span>
                      <span className="font-medium">{z.wert}</span>
                    </div>
                  ))}
                </div>
              </div>

              <CrossLink href="/arbeit/arbeitstage-rechner" emoji="📅" text="Arbeitstage pro Bundesland berechnen" />
              <CrossLink href="/arbeit/teilzeit-rechner" emoji="⏱️" text="Urlaub bei Teilzeit berechnen" />

              <ErgebnisAktionen
                ergebnisText={`Urlaubsanspruch: ${fmtZahl(anspruchErgebnis.gesamt)} Tage (${fmtZahl(anspruchErgebnis.wochen)} Wochen)`}
                seitenTitel="Urlaubstage berechnen"
              />

              <AiExplain
                rechnerName="Urlaubstage-Rechner"
                eingaben={{ vertraglicheTage: parseDeutscheZahl(vertraglicheTage) || 0, arbeitstageProWoche, teilzeit, schwerbehindert }}
                ergebnis={{ gesamt: anspruchErgebnis.gesamt, wochen: anspruchErgebnis.wochen, gesetzlichMinimum: anspruchErgebnis.gesetzlichMinimum, ueberMinimum: anspruchErgebnis.ueberMinimum }}
              />

              <AffiliateBox programId="hansemerkur" context="urlaub" />

              {anspruchErgebnis.vertragUnterMinimum && (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-4">
                  <p className="text-sm text-red-800 dark:text-red-300 flex gap-2">
                    <span className="shrink-0">⚠️</span>
                    <span>Die vertraglichen Urlaubstage liegen unter dem gesetzlichen Mindesturlaub (24 Werktage, bei einer {arbeitstageProWoche}-Tage-Woche {arbeitstageProWoche === 6 ? 24 : 20} Arbeitstage, bei Teilzeit anteilig). Es gilt der gesetzliche Anspruch (§ 13 BUrlG) — damit rechnet der Rechner.</span>
                  </p>
                </div>
              )}
            </div>
          )}
          </ErgebnisBereich>
        </div>
      )}

      {/* Modus 2: Resturlaub bei Kündigung */}
      {modus === 'resturlaub' && (
        <div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label htmlFor="urlaubstage-urlaubstage-pro-jahr" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Urlaubstage pro Jahr</label>
              <NummerEingabe
                id="urlaubstage-urlaubstage-pro-jahr"
                value={urlaubstageProJahr}
                onChange={w => setUrlaubstageProJahr(clampInputValue(w, 0, 365))}
                onBlur={w => setUrlaubstageProJahr(clampInputValueOnBlur(w, 0, 365))}
                min={0}
                max={365}
                einheit="Tage"
              />
            </div>
            <div>
              <label htmlFor="urlaubstage-select-2" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Arbeitstage pro Woche</label>
              <select id="urlaubstage-select-2"
                value={restArbeitstage}
                onChange={e => setRestArbeitstage(parseInt(e.target.value, 10) as 5 | 6)}
                className="input-field w-full"
              >
                <option value={5}>5-Tage-Woche</option>
                <option value={6}>6-Tage-Woche</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label htmlFor="urlaubstage-austrittsdatum" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Austrittsdatum (letzter Tag)</label>
              <input
                id="urlaubstage-austrittsdatum"
                type="date"
                value={kuendigungsDatum}
                onChange={e => setKuendigungsDatum(e.target.value)}
                className="input-field w-full"
              />
            </div>
            <div>
              <label htmlFor="urlaubstage-bereits-genommene-tage" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Bereits genommene Tage</label>
              <NummerEingabe
                id="urlaubstage-bereits-genommene-tage"
                value={bereitsGenommen}
                onChange={w => setBereitsGenommen(clampInputValue(w, 0, 365))}
                onBlur={w => setBereitsGenommen(clampInputValueOnBlur(w, 0, 365))}
                min={0}
                max={365}
                einheit="Tage"
              />
            </div>
          </div>

          <ErgebnisBereich fehlend={fehlend}>
          {/* Ergebnis */}
          {resturlaubErgebnis && (
            <div className="space-y-4 mt-6">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-1">Resturlaub</p>
                <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300">
                  {fmtZahl(resturlaubErgebnis.resturlaub)} Tage
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  {resturlaubErgebnis.vollerAnspruch
                    ? 'Voller Jahresanspruch (Austritt in 2. Jahreshälfte)'
                    : 'Anteiliger Anspruch (Austritt in 1. Jahreshälfte)'}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                  Vorausgesetzt, das Arbeitsverhältnis hat beim Austritt länger als sechs Monate bestanden. Sonst gilt Teilurlaub (§ 5 Abs. 1 b BUrlG) — dafür den Modus „Urlaubsanspruch berechnen“ mit Eintritt und Austritt nutzen.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Anspruch</p>
                  <p className="text-lg font-bold text-gray-800 dark:text-gray-100">
                    {fmtZahl(resturlaubErgebnis.anspruchBisKuendigung)}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Genommen</p>
                  <p className="text-lg font-bold text-gray-800 dark:text-gray-100">
                    {fmtZahl(resturlaubErgebnis.bereitsGenommen)}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Rest</p>
                  <p className="text-lg font-bold text-primary-600 dark:text-primary-400">
                    {fmtZahl(resturlaubErgebnis.resturlaub)}
                  </p>
                </div>
              </div>

              {/* Aufschlüsselung */}
              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aufschlüsselung</p>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  {resturlaubErgebnis.aufschluesselung.map((z, i) => (
                    <div key={i} className={`flex justify-between px-4 py-3 text-sm ${
                      i === resturlaubErgebnis.aufschluesselung.length - 1
                        ? 'bg-primary-50/50 dark:bg-primary-500/5 font-bold text-primary-700 dark:text-primary-300'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      <span>{z.label}</span>
                      <span className="font-medium">{z.wert}</span>
                    </div>
                  ))}
                </div>
              </div>

              <ErgebnisAktionen
                ergebnisText={`Resturlaub: ${fmtZahl(resturlaubErgebnis.resturlaub)} Tage (Anspruch: ${fmtZahl(resturlaubErgebnis.anspruchBisKuendigung)}, genommen: ${fmtZahl(resturlaubErgebnis.bereitsGenommen)})`}
                seitenTitel="Urlaubstage berechnen"
              />

              {/* Hinweis */}
              <div className={`rounded-xl p-4 ${
                resturlaubErgebnis.resturlaub > 0
                  ? 'bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30'
                  : 'bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700'
              }`}>
                <p className={`text-sm flex gap-2 ${
                  resturlaubErgebnis.resturlaub > 0
                    ? 'text-blue-800 dark:text-blue-300'
                    : 'text-gray-600 dark:text-gray-400'
                }`}>
                  <span className="shrink-0">💡</span>
                  <span>{resturlaubErgebnis.hinweis}</span>
                </p>
              </div>
            </div>
          )}
          </ErgebnisBereich>

          {!resturlaubErgebnis && kuendigungsDatum && (
            <div className="bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/30 rounded-xl p-4 mt-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-300">
                Bitte geben Sie ein gültiges Austrittsdatum und positive Urlaubstage ein.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Disclaimer */}
      <p className="text-xs text-gray-600 dark:text-gray-400 mt-6 text-center">
        Allgemeine Information auf Basis des BUrlG. Tarifverträge und Betriebsvereinbarungen können abweichende Regelungen enthalten. Für verbindliche Auskünfte wenden Sie sich an einen Fachanwalt für Arbeitsrecht.
      </p>
    </div>
  );
}
