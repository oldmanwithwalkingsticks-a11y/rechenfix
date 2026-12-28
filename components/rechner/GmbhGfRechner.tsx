'use client';

import { useState, useMemo } from 'react';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import { AffiliateBox } from '@/components/AffiliateBox';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import SachsenHinweis from '@/components/ui/SachsenHinweis';
import {
  berechneEStGrund,
  berechneSoli,
  berechneKirchensteuerByBundesland,
  BUNDESLAENDER,
  WK_PAUSCHALE_AN_2026,
  type Bundesland,
} from '@/lib/berechnungen/einkommensteuer';
import {
  BBG_KV_MONAT,
  BBG_RV_MONAT,
  KV_BASISSATZ_AN_2026,
  RV_SATZ_AN_2026,
  AV_SATZ_AN_2026,
} from '@/lib/berechnungen/brutto-netto';
import { istSachsen, pvAnteilAn2026, PV_BASIS_SATZ_2026 } from '@/lib/berechnungen/pflegeversicherung';
import {
  KV_ERMAESSIGTER_BEITRAGSSATZ_2026,
  KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT,
} from '@/lib/berechnungen/sv-parameter';

const fmtEur = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const fmt0 = (n: number) => Math.round(n).toLocaleString('de-DE') + ' €';
// W184: Abgabenquote vorher toFixed(1) („38.4 %“) und KV-Zusatzbeitrag-Vorbelegung per String() („2.9“), jetzt de-DE
const fmtQuote = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function GmbhGfRechner() {
  const [brutto, setBrutto] = useState('6000'); // Monatsgehalt
  const [beherrschend, setBeherrschend] = useState(true);
  const [splitting, setSplitting] = useState(false);
  const [kv, setKv] = useState<'gkv' | 'pkv'>('gkv');
  const [kvZusatz, setKvZusatz] = useState(KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT.toLocaleString('de-DE'));
  const [pkvBeitrag, setPkvBeitrag] = useState('650');
  const [kirche, setKirche] = useState(false);
  const [bundesland, setBundesland] = useState<Bundesland>('Nordrhein-Westfalen');
  const [kinder, setKinder] = useState('0');
  const [firmenwagen, setFirmenwagen] = useState(false);
  const [listenpreis, setListenpreis] = useState('45000');
  const [km, setKm] = useState('20');

  const ergebnis = useMemo(() => {
    const monBrutto = parseDeutscheZahl(brutto) || 0;
    const jahresBrutto = monBrutto * 12;

    // Firmenwagen: geldwerter Vorteil (1% Listenpreis + 0,03% × km × Listenpreis) pro Monat
    const listen = parseDeutscheZahl(listenpreis) || 0;
    const kmWert = parseDeutscheZahl(km) || 0;
    const gwVMonat = firmenwagen ? (0.01 * listen + 0.0003 * kmWert * listen) : 0;
    const gwVJahr = gwVMonat * 12;

    // Steuerpflichtiges Brutto (inkl. Firmenwagen)
    const steuerBruttoJahr = jahresBrutto + gwVJahr;

    // Sozialabgaben 2026 (aus zentraler Lib)
    const bbgKVPV = BBG_KV_MONAT * 12;
    const bbgRVAV = BBG_RV_MONAT * 12;

    const kvBasis = Math.min(steuerBruttoJahr, bbgKVPV);
    const rvBasis = Math.min(steuerBruttoJahr, bbgRVAV);

    const kvZusatzSatz = (parseDeutscheZahl(kvZusatz) || 0) / 100;
    const anzKinder = Math.max(0, Math.floor(parseDeutscheZahl(kinder) || 0));
    // PV-AN-Anteil inkl. Kinderlos-Zuschlag und Kinderabschlag — aus zentraler Lib
    // (§ 55 Abs. 3 SGB XI, PUEG 2023).
    // Sachsen: 0,5 pp mehr, aber nur mit Arbeitgeberanteil (§ 58 Abs. 3, § 61 Abs. 1 SGB XI). Wer den Beitrag allein
    // zahlt wie der beherrschende GGF, zahlt überall denselben vollen Satz.
    const pvAnSatz = pvAnteilAn2026(anzKinder, true, false, !beherrschend && istSachsen(bundesland));

    let anKv = 0, anPv = 0, anRv = 0, anAv = 0;

    if (beherrschend) {
      // Beherrschender GGF: SV-frei, keine Pflichtbeiträge zu RV und ALV. Kranken- und Pflegeversicherung
      // bleiben Pflicht: in der GKV als freiwilliges Mitglied mit vollem Beitrag (ermäßigter Satz 14,0 %
      // ohne Krankengeld, § 243 SGB V, plus voller Zusatzbeitrag) und voller Pflegeversicherung — einen
      // gesetzlichen Arbeitgeberzuschuss gibt es nicht. In der PKV steckt beides im eingegebenen Beitrag.
      // W178: vorher wurde bei GKV gar kein Beitrag abgezogen (6.000 € → 4.451 € netto).
      anRv = 0;
      anAv = 0;
      if (kv === 'gkv') {
        anKv = kvBasis * (KV_ERMAESSIGTER_BEITRAGSSATZ_2026 + kvZusatzSatz);
        anPv = kvBasis * (pvAnSatz + PV_BASIS_SATZ_2026);
      }
    } else {
      // Nicht-beherrschend: normaler AN-Anteil aus zentralen Konstanten
      if (kv === 'gkv') {
        anKv = kvBasis * (KV_BASISSATZ_AN_2026 + kvZusatzSatz / 2);
      }
      anPv = kvBasis * pvAnSatz;
      anRv = rvBasis * RV_SATZ_AN_2026;
      anAv = rvBasis * AV_SATZ_AN_2026;
    }

    // PKV: individueller Nutzer-Eingabewert (Default 650 €/Monat, KV-Teil)
    // PV wird separat über pvAnSatz berechnet (gilt auch für privat KV-Versicherte).
    const pkvMonat = kv === 'pkv' ? Math.max(0, parseDeutscheZahl(pkvBeitrag) || 0) : 0;
    const pkvJahr = pkvMonat * 12;

    // Werbungskostenpauschale (§ 9a Nr. 1 EStG) + Sonderausgaben (vereinfacht)
    const werbungskosten = WK_PAUSCHALE_AN_2026;
    // Vorsorgeaufwendungen: Basis-Kranken- und Pflegeversicherung voll abziehbar (§ 10 Abs. 1 Nr. 3 EStG),
    // beim nicht beherrschenden GGF zusätzlich der RV-Arbeitnehmeranteil (§ 10 Abs. 1 Nr. 2, Abs. 3 EStG).
    // Vereinfachung: Der PKV-Beitrag gilt ganz als Basisabsicherung. W178: vorher beim beherrschenden GGF
    // pauschal höchstens 7.000 € und beim nicht beherrschenden ohne den PKV-Beitrag.
    const vorsorge = anRv + anKv + anPv + pkvJahr;

    const zvE = Math.max(0, steuerBruttoJahr - werbungskosten - vorsorge);
    // ESt nach § 32a EStG: Grundtarif oder Splittingtarif (verheiratet Zusammen)
    const est = splitting
      ? 2 * berechneEStGrund(zvE / 2, 2026)
      : berechneEStGrund(zvE, 2026);
    // Soli mit Freigrenze (§ 4 SolzG): 20.350 € Grundtarif / 40.700 € Splittingtarif,
    // inkl. Milderungszone.
    const soli = berechneSoli(est, splitting, 2026);
    // Kirchensteuer mit Bundesland-Abhängigkeit (8 % BY/BW, 9 % sonst)
    const kirchensteuer = kirche ? berechneKirchensteuerByBundesland(est, bundesland) : 0;

    const summeAbgabenJahr = anKv + anPv + anRv + anAv + est + soli + kirchensteuer + pkvJahr;
    const nettoJahr = jahresBrutto - (anKv + anPv + anRv + anAv) - est - soli - kirchensteuer - pkvJahr;
    const nettoMonat = nettoJahr / 12;

    const quote = jahresBrutto > 0 ? (summeAbgabenJahr / jahresBrutto) * 100 : 0;

    return {
      jahresBrutto,
      gwVMonat,
      gwVJahr,
      steuerBruttoJahr,
      anKv, anPv, anRv, anAv,
      pkvJahr,
      est, soli, kirchensteuer,
      zvE,
      nettoMonat,
      nettoJahr,
      summeAbgabenJahr,
      quote,
    };
  }, [brutto, beherrschend, splitting, kv, kvZusatz, pkvBeitrag, kirche, bundesland, kinder, firmenwagen, listenpreis, km]);

  const kistSatzProzent = bundesland === 'Bayern' || bundesland === 'Baden-Württemberg' ? 8 : 9;

  const fehlend = fehlendeFelder(
    ['GF-Bruttogehalt / Monat', brutto],
    kv === 'gkv' && ['KV-Zusatzbeitrag', kvZusatz],
    kv === 'pkv' && ['Monatlicher PKV-Beitrag', pkvBeitrag],
    firmenwagen && ['Listenpreis', listenpreis, '>0'],
    firmenwagen && ['Entfernung Arbeit', km],
  );

  return (
    <div>
      <div className="space-y-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
        <div>
          <label htmlFor="gmbh-gf-gf-bruttogehalt-monat" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">GF-Bruttogehalt / Monat</label>
          <NummerEingabe id="gmbh-gf-gf-bruttogehalt-monat" value={brutto} onChange={setBrutto} einheit="€" />
        </div>

        <div>
          <RadioToggleGroup
            name="gmbhgf-stellung"
            legend="Stellung"
            options={[
              { value: 'ja', label: 'Beherrschend (SV-frei)' },
              { value: 'nein', label: 'Nicht beherrschend' },
            ]}
            value={beherrschend ? 'ja' : 'nein'}
            onChange={(v) => setBeherrschend(v === 'ja')}
          />
          {/* W187: vorher „&gt; 50 % Anteile oder Sperrminorität“; BSG 14.03.2018, B 12 KR 13/17 R: mindestens 50 % oder umfassende Sperrminorität */}
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Beherrschend = mindestens 50 % der Anteile oder eine umfassende Sperrminorität (alle Gesellschafterbeschlüsse blockierbar) → sozialversicherungsfrei.</p>
        </div>

        <div>
          <RadioToggleGroup
            name="gmbhgf-splitting"
            legend="Familienstand / Veranlagung"
            options={[
              { value: 'grund', label: 'Ledig / Einzelveranlagung (Grundtarif)' },
              { value: 'splitting', label: 'Verheiratet, Zusammenveranlagung (Splittingtarif)' },
            ]}
            value={splitting ? 'splitting' : 'grund'}
            onChange={(v) => setSplitting(v === 'splitting')}
          />
        </div>

        <div>
          <RadioToggleGroup
            name="gmbhgf-kv"
            legend="Krankenversicherung"
            options={[
              { value: 'gkv', label: 'GKV' },
              { value: 'pkv', label: 'PKV' },
            ]}
            value={kv}
            onChange={(v) => setKv(v as 'gkv' | 'pkv')}
          />
        </div>

        {kv === 'gkv' && (
          <div>
            <label htmlFor="gmbh-gf-kv-zusatzbeitrag" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">KV-Zusatzbeitrag</label>
            <NummerEingabe id="gmbh-gf-kv-zusatzbeitrag" value={kvZusatz} onChange={setKvZusatz} einheit="%" />
          </div>
        )}

        {kv === 'pkv' && (
          <div>
            <label htmlFor="gmbhgf-pkv" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Monatlicher PKV-Beitrag
            </label>
            <NummerEingabe id="gmbhgf-pkv" value={pkvBeitrag} onChange={setPkvBeitrag} einheit="€" />
            <p id="gmbhgf-pkv-hint" className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              {beherrschend
                ? 'PKV-Beiträge variieren individuell (Alter, Tarif, Selbstbehalt). Typische Bandbreite: 400–1.000 € pro Monat. Tragen Sie Ihren Gesamtbeitrag für Kranken- und Pflegepflichtversicherung ein — als beherrschender GGF zahlen Sie ihn ohne gesetzlichen Arbeitgeberzuschuss.'
                : 'PKV-Beiträge variieren individuell (Alter, Tarif, Selbstbehalt). Typische Bandbreite: 400–1.000 € pro Monat. Tragen Sie Ihren tatsächlichen KV-Beitrag ein — die Pflegepflichtversicherung wird separat berechnet.'}
            </p>
          </div>
        )}

        <div>
          <label htmlFor="gmbh-gf-anzahl-kinder" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Anzahl Kinder</label>
          <NummerEingabe id="gmbh-gf-anzahl-kinder" value={kinder} onChange={setKinder} einheit="" />
        </div>

        <div>
          <label htmlFor="gmbhgf-bundesland" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Bundesland</label>
          <select
            id="gmbhgf-bundesland"
            value={bundesland}
            onChange={e => setBundesland(e.target.value as Bundesland)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm min-h-[48px]"
          >
            {BUNDESLAENDER.map(bl => (
              <option key={bl} value={bl}>{bl}</option>
            ))}
          </select>
          {!beherrschend && <SachsenHinweis bundesland={bundesland} />}
        </div>

        <div className="flex items-center gap-2">
          <input id="kirche" type="checkbox" checked={kirche} onChange={e => setKirche(e.target.checked)} className="w-5 h-5" />
          <label htmlFor="kirche" className="text-sm text-gray-700 dark:text-gray-300">Kirchensteuer ({kistSatzProzent} %)</label>
        </div>

        {kirche && (
          <p className="text-xs text-gray-600 dark:text-gray-400">Bayern und Baden-Württemberg: 8 %, sonst 9 %.</p>
        )}

        <div className="flex items-center gap-2">
          <input id="fw" type="checkbox" checked={firmenwagen} onChange={e => setFirmenwagen(e.target.checked)} className="w-5 h-5" />
          <label htmlFor="fw" className="text-sm text-gray-700 dark:text-gray-300">Firmenwagen (1-%-Regelung)</label>
        </div>

        {firmenwagen && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="gmbh-gf-listenpreis" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Listenpreis</label>
              <NummerEingabe id="gmbh-gf-listenpreis" value={listenpreis} onChange={setListenpreis} einheit="€" />
            </div>
            <div>
              <label htmlFor="gmbh-gf-entfernung-arbeit" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Entfernung Arbeit</label>
              <NummerEingabe id="gmbh-gf-entfernung-arbeit" value={km} onChange={setKm} einheit="km" />
            </div>
          </div>
        )}
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      <div className="result-box mb-6">
        <p className="text-white/80 text-sm mb-1">Ihr Netto / Monat</p>
        <p className="text-5xl font-bold">{fmt0(ergebnis.nettoMonat)}</p>
        <p className="text-white/80 text-sm mt-2">
          Jahresnetto: <strong>{fmt0(ergebnis.nettoJahr)}</strong> · Abgabenquote: <strong>{fmtQuote(ergebnis.quote)} %</strong>
        </p>
      </div>

      {/* Aufschlüsselung */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Aufschlüsselung (Jahreswerte)</h2>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">Jahresbrutto</span><span className="font-medium">{fmtEur(ergebnis.jahresBrutto)}</span></div>
          {ergebnis.gwVJahr > 0 && (
            <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">+ Geldwerter Vorteil Firmenwagen</span><span className="font-medium">{fmtEur(ergebnis.gwVJahr)}</span></div>
          )}
          <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">zu versteuerndes Einkommen</span><span className="font-medium">{fmtEur(ergebnis.zvE)}</span></div>
          <div className="border-t border-gray-100 dark:border-gray-700 my-2"></div>
          <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">Einkommensteuer</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.est)}</span></div>
          {ergebnis.soli > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">Soli</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.soli)}</span></div>}
          {ergebnis.kirchensteuer > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">Kirchensteuer</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.kirchensteuer)}</span></div>}
          {ergebnis.anRv > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">Rentenversicherung (AN)</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.anRv)}</span></div>}
          {ergebnis.anAv > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">Arbeitslosenvers. (AN)</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.anAv)}</span></div>}
          {ergebnis.anKv > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">{beherrschend ? 'GKV freiwillig (voller Beitrag)' : 'GKV (AN)'}</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.anKv)}</span></div>}
          {ergebnis.anPv > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">{beherrschend ? 'Pflegeversicherung (voller Beitrag)' : 'Pflegeversicherung (AN)'}</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.anPv)}</span></div>}
          {ergebnis.pkvJahr > 0 && <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-400">PKV-Beitrag (geschätzt)</span><span className="font-medium text-red-700 dark:text-red-300">− {fmtEur(ergebnis.pkvJahr)}</span></div>}
          <div className="border-t border-gray-200 dark:border-gray-600 mt-2 pt-2 flex justify-between font-bold">
            <span className="text-gray-800 dark:text-gray-100">= Jahresnetto</span>
            <span className="text-primary-600 dark:text-primary-400">{fmtEur(ergebnis.nettoJahr)}</span>
          </div>
        </div>
      </div>

      {beherrschend && (
        <div className="mb-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl p-4 text-sm text-green-800 dark:text-green-200">
          <strong>Beherrschender GGF:</strong> sozialversicherungsfrei — keine Pflichtbeiträge zu Renten- und Arbeitslosenversicherung. Kranken-, Pflege- und Altersvorsorge organisieren Sie selbst (häufig PKV + private/bAV). Freiwillig gesetzlich versichert zahlen Sie den vollen Beitrag ohne Arbeitgeberanteil; gerechnet wird mit dem ermäßigten Satz von 14,0 % ohne Krankengeld (mit Krankengeld-Wahlerklärung 14,6 %) plus Zusatzbeitrag und Pflegeversicherung, bis zur Beitragsbemessungsgrenze.
        </div>
      )}

      <p className="text-xs text-gray-600 dark:text-gray-400 mb-6">
        ⚠️ Hinweis: Vereinfachte Schätzung auf Basis §32a EStG 2026. PKV-Beitrag ist eine Pauschale. Für die genaue Berechnung Ihres Gehalts empfehlen wir eine Lohnbuchhaltung oder einen Steuerberater.
      </p>

      <CrossLink href="/finanzen/brutto-netto-rechner" emoji="💶" text="Brutto-Netto-Rechner" />
      <CrossLink href="/finanzen/gehaltsvergleich" emoji="📊" text="Gehaltsvergleich" />
      <CrossLink href="/finanzen/minijob-rechner" emoji="💼" text="Minijob-Rechner" />

      <AffiliateBox programId="lexware" context="gmbh" />

      <ErgebnisAktionen
        ergebnisText={`GmbH-GF-Gehalt: ${fmt0(ergebnis.nettoMonat)} netto/Monat bei ${brutto} € brutto (${fmtQuote(ergebnis.quote)} % Abgabenquote)`}
        seitenTitel="GmbH-Geschäftsführer-Rechner"
        pdfDaten={[
          {
            titel: 'GmbH-Geschäftsführer-Gehalt',
            zeilen: [
              { label: 'Jahresbrutto', wert: `${fmtEur(ergebnis.jahresBrutto)}` },
              { label: 'Netto pro Monat', wert: `${fmt0(ergebnis.nettoMonat)}`, highlight: true },
              { label: 'Netto pro Jahr', wert: `${fmt0(ergebnis.nettoJahr)}` },
              { label: 'Einkommensteuer', wert: `${fmtEur(ergebnis.est)}` },
              { label: 'Abgabenquote', wert: `${fmtQuote(ergebnis.quote)} %` },
            ],
          },
        ]}
      />

      <AiExplain
        rechnerName="GmbH-Geschäftsführer-Rechner"
        eingaben={{
          'GF-Brutto/Monat': `${brutto} €`,
          'Beteiligung': beherrschend ? 'Beherrschend (SV-frei)' : 'Nicht beherrschend',
          'Veranlagung': splitting ? 'Zusammen (Splittingtarif)' : 'Einzel (Grundtarif)',
          'KV': kv === 'gkv' ? 'GKV' : `PKV (${pkvBeitrag} €/M)`,
          'Bundesland': bundesland,
          'Kirchensteuer': kirche ? `Ja (${kistSatzProzent} %)` : 'Nein',
          'Firmenwagen': firmenwagen ? `Ja (${listenpreis} €, ${km} km)` : 'Nein',
        }}
        ergebnis={{
          'Netto/Monat': fmt0(ergebnis.nettoMonat),
          'Netto/Jahr': fmt0(ergebnis.nettoJahr),
          'Abgabenquote': `${ergebnis.quote.toFixed(1)} %`,
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
