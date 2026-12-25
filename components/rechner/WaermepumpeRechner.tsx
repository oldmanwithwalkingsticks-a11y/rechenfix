'use client';

import { useState, useMemo } from 'react';
import {
  berechneWaermepumpe,
  HEIZUNG_LABELS,
  preisAltVorgabe,
  STARTKOSTEN_ALT,
  type AlteHeizung,
} from '@/lib/berechnungen/waermepumpe';
import {
  ERDWAERME_ANSCHAFFUNG, JAZ_GEMESSEN, NUTZUNGSGRAD, preisHinweis, VERBRAUCH_BAUJAHR, wartungJahr, WP_ANGEBOTE, WP_ANSCHAFFUNG, type Baujahr,
} from '@/lib/berechnungen/heizpreise';
import { getStrompreis } from '@/lib/berechnungen/strompreis';
import {
  BEG_FOERDERUNG_2026,
  berechneBegFoerderquote,
  begHoechstsatz,
  BEG_LAUTSTAERKE_HINWEIS_2026,
  type EinkommensbonusProzent,
} from '@/lib/berechnungen/beg-foerderung';
import { clampInputValue, clampInputValueOnBlur, formatEingabe, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

// Validation-Range für Wohnfläche: 30 m² (kleine Wohnung) bis 1.000 m²
// (großes EFH oder MFH-Einheit). Darüber → Gewerbe / Fachplanung,
// nicht Scope dieses Konsumenten-Rechners.
const WOHNFLAECHE_MIN = 30;
const WOHNFLAECHE_MAX = 1000;

const HEIZUNGEN = Object.keys(HEIZUNG_LABELS) as AlteHeizung[];
const BAUJAHRE = Object.keys(VERBRAUCH_BAUJAHR) as Baujahr[];
const PREIS_LABELS: Record<AlteHeizung, string> = {
  gas: 'Gaspreis', oel: 'Heizölpreis', elektro: 'Strompreis der alten Heizung', fernwaerme: 'Fernwärmepreis',
};
const ENERGIE_LABELS: Record<AlteHeizung, string> = { gas: 'Gas', oel: 'Heizöl', elektro: 'Heizstrom', fernwaerme: 'Fernwärme' };
const vorgaben = (f: (h: AlteHeizung) => number) =>
  Object.fromEntries(HEIZUNGEN.map((h) => [h, formatEingabe(f(h))])) as Record<AlteHeizung, string>;

const JAZ_MIN = 1;
const JAZ_MAX = 7;
const JAZ_SCHNELLWAHL = [
  { wert: JAZ_GEMESSEN.luft.von, label: `${formatEingabe(JAZ_GEMESSEN.luft.von)} (Luft, sehr heißes Heizwasser)` },
  { wert: JAZ_GEMESSEN.luft.mittel, label: `${formatEingabe(JAZ_GEMESSEN.luft.mittel)} (Luft-Wasser, Schnitt)` },
  { wert: JAZ_GEMESSEN.erdreich.mittel, label: `${formatEingabe(JAZ_GEMESSEN.erdreich.mittel)} (Erdwärme, Schnitt)` },
];
const KOSTEN_SCHNELLWAHL = [
  { wert: 25000, label: '25.000 € (günstiges Angebot)' },
  { wert: WP_ANSCHAFFUNG, label: `${WP_ANSCHAFFUNG.toLocaleString('de-DE')} € (Luft-Wasser, mittleres Angebot)` },
  { wert: ERDWAERME_ANSCHAFFUNG, label: `${ERDWAERME_ANSCHAFFUNG.toLocaleString('de-DE')} € (Erdwärme mit Bohrung)` },
];

function Schritt({ nr, titel, children }: { nr: number; titel: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
        <span className="w-6 h-6 bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold">{nr}</span>
        {titel}
      </h2>
      {children}
    </div>
  );
}

const HINWEIS = 'text-xs text-gray-600 dark:text-gray-400 mt-1';
const AUSWAHL = 'w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm';
const schnellwahl = (aktiv: boolean) =>
  `px-3 py-1.5 min-h-[44px] rounded-lg text-xs font-medium transition-all ${aktiv ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`;

function Kostenverlauf({ jahre, start, altJahr, wpJahr }: { jahre: number; start: number; altJahr: number; wpJahr: number }) {
  const max = Math.max(altJahr * jahre, start + wpJahr * jahre, 1);
  const linie = (startwert: number, proJahr: number) => `0,${60 - (startwert / max) * 60} 100,${60 - ((startwert + proJahr * jahre) / max) * 60}`;
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
      <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Summe der Kosten über {jahre} Jahre</h2>
      <svg viewBox="0 0 100 60" className="w-full h-48" preserveAspectRatio="none" role="img"
        aria-label={`Kosten über ${jahre} Jahre: alte Heizung ${Math.round(altJahr * jahre).toLocaleString('de-DE')} €, Wärmepumpe mit Investition ${Math.round(start + wpJahr * jahre).toLocaleString('de-DE')} €`}>
        <polyline fill="none" stroke="#ef4444" strokeWidth="1.5" points={linie(0, altJahr)} vectorEffect="non-scaling-stroke" />
        <polyline fill="none" stroke="#10b981" strokeWidth="1.5" points={linie(start, wpJahr)} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-2">
        <span>Heute</span>
        <span>nach {jahre} Jahren</span>
      </div>
      <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-700 dark:text-gray-300">
        <div className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-500"></span> Alte Heizung</div>
        <div className="flex items-center gap-1"><span className="w-3 h-0.5 bg-green-500"></span> Wärmepumpe mit Investition</div>
      </div>
    </div>
  );
}

export default function WaermepumpeRechner() {
  const [alteHeizung, setAlteHeizung] = useState<AlteHeizung>('gas');
  const [heizkostenBekannt, setHeizkostenBekannt] = useState(true);
  const [heizkostenAktuell, setHeizkostenAktuell] = useState(String(STARTKOSTEN_ALT));
  const [wohnflaeche, setWohnflaeche] = useState('120');
  const [baujahr, setBaujahr] = useState<Baujahr>('bis1983');
  // Preis und Wartung je Heizung, damit ein eigener Wert beim Umschalten stehen bleibt
  const [preise, setPreise] = useState(() => vorgaben(preisAltVorgabe));
  const [wartung, setWartung] = useState(() => vorgaben(wartungJahr));
  // Wärmepumpenstrom mit eigenem Zähler ist als Default realistischer als Haushaltsstrom — Nutzer kann hochklemmen.
  const [strompreis, setStrompreis] = useState(String(getStrompreis('waermepumpen_tarif')));
  const [jaz, setJaz] = useState(formatEingabe(JAZ_GEMESSEN.luft.mittel));
  const [wartungWp, setWartungWp] = useState(formatEingabe(wartungJahr('waermepumpe')));
  // F1: BEG-Boni-Schalter — Förderquote berechnet sich daraus dynamisch
  const [boniKlima, setBoniKlima] = useState(false);
  // W182: Einkommensbonus seit 21.07.2026 gestaffelt (40/30/10 %), Effizienzbonus entfallen
  const [boniEinkommen, setBoniEinkommen] = useState<EinkommensbonusProzent>(0);
  const [anschaffung, setAnschaffung] = useState(String(WP_ANSCHAFFUNG));
  const [foerderung, setFoerderung] = useState('30');
  const [jahre, setJahre] = useState('20');

  // Roh-Wohnfläche für Warnung; effektive Wohnfläche für Berechnung wird
  // hart auf MAX gecappt (Untergrenze nicht: User soll selbst korrigieren).
  const wohnflaecheRoh = parseDeutscheZahl(wohnflaeche);
  const wohnflaecheEffektiv = Math.min(WOHNFLAECHE_MAX, wohnflaecheRoh);
  const preisAlt = preise[alteHeizung];
  const wartungAlt = wartung[alteHeizung];
  const wohnflaecheWarning: string | null = wohnflaecheRoh > WOHNFLAECHE_MAX
    ? `Für Wohnflächen über ${WOHNFLAECHE_MAX.toLocaleString('de-DE')} m² (große Mehrfamilienhäuser, Gewerbe) ist eine individuelle Fachplanung erforderlich. Die Berechnung läuft mit ${WOHNFLAECHE_MAX.toLocaleString('de-DE')} m² weiter.`
    : wohnflaecheRoh > 0 && wohnflaecheRoh < WOHNFLAECHE_MIN
      ? `Bitte mindestens ${WOHNFLAECHE_MIN} m² eingeben — kleinere Einheiten werden in der Regel anders beheizt (Etagenheizung, Klimagerät).`
      : null;

  const ergebnis = useMemo(
    () => berechneWaermepumpe({
      alteHeizung,
      heizkostenBekannt,
      heizkostenAktuell: parseDeutscheZahl(heizkostenAktuell),
      wohnflaeche: wohnflaecheEffektiv,
      baujahr,
      preisAlt: parseDeutscheZahl(preisAlt),
      strompreis: parseDeutscheZahl(strompreis),
      jaz: parseDeutscheZahl(jaz),
      wartungAlt: parseDeutscheZahl(wartungAlt) || 0,
      wartungWp: parseDeutscheZahl(wartungWp) || 0,
      anschaffungskosten: parseDeutscheZahl(anschaffung),
      foerderungProzent: parseDeutscheZahl(foerderung),
      foerderfaehigeKostenMax: BEG_FOERDERUNG_2026.maxFoerderfaehigeKosten_einheit1,
      jahre: parseInt(jahre, 10) || 20,
    }),
    [alteHeizung, heizkostenBekannt, heizkostenAktuell, wohnflaecheEffektiv, baujahr, preisAlt, strompreis, jaz, wartungAlt, wartungWp, anschaffung, foerderung, jahre],
  );

  const fehlt = (wert: string) => !(parseDeutscheZahl(wert) > 0);
  const fehlend = [
    heizkostenBekannt && fehlt(heizkostenAktuell) && 'Energiekosten',
    !heizkostenBekannt && fehlt(wohnflaeche) && 'Wohnfläche',
    fehlt(preisAlt) && PREIS_LABELS[alteHeizung],
    fehlt(strompreis) && 'Strompreis für die Wärmepumpe',
    fehlt(jaz) && 'Jahresarbeitszahl',
    fehlt(anschaffung) && 'Anschaffungskosten',
  ].filter(Boolean) as string[];

  const fmtEuro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const fmtZahl = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

  const jahreZahl = parseInt(jahre, 10) || 20;
  const lohnt = !!ergebnis && isFinite(ergebnis.amortisationJahre);
  const amortZahl = lohnt ? fmtZahl(ergebnis.amortisationJahre) : '';
  const amortText = lohnt ? `${amortZahl} ${amortZahl === '1' ? 'Jahr' : 'Jahren'}` : 'Nie (keine Ersparnis)';

  return (
    <div>
      <Schritt nr={1} titel="Aktuelle Heizung">
        <select id="waermepumpe-heizung" aria-label="Aktuelle Heizung" value={alteHeizung} onChange={e => setAlteHeizung(e.target.value as AlteHeizung)} className={AUSWAHL}>
          {HEIZUNGEN.map(k => (
            <option key={k} value={k}>{HEIZUNG_LABELS[k]}</option>
          ))}
        </select>
      </Schritt>

      <Schritt nr={2} titel={`Kosten für ${ENERGIE_LABELS[alteHeizung]} im Jahr`}>
        <div className="mb-2">
          <RadioToggleGroup
            name="waermepumpe-heizkosten"
            legend="Energiekosten bekannt oder schätzen"
            srOnlyLegend
            options={[
              { value: 'bekannt', label: 'Bekannt' },
              { value: 'schaetzen', label: 'Schätzen' },
            ]}
            value={heizkostenBekannt ? 'bekannt' : 'schaetzen'}
            onChange={(v) => setHeizkostenBekannt(v === 'bekannt')}
          />
        </div>
        {heizkostenBekannt ? (
          <>
            <NummerEingabe aria-label="Energiekosten der alten Heizung in Euro pro Jahr" value={heizkostenAktuell} min={0} max={100000}
              onChange={(v) => setHeizkostenAktuell(clampInputValue(v, 0, 100000))} placeholder={String(STARTKOSTEN_ALT)} einheit="€/Jahr" />
            <p className={HINWEIS}>Heizung und Warmwasser laut Jahresrechnung, ohne Wartung.</p>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="waermepumpe-wohnflaeche" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Wohnfläche</label>
              <NummerEingabe id="waermepumpe-wohnflaeche" value={wohnflaeche} onChange={setWohnflaeche} placeholder="120" einheit="m²" />
            </div>
            <div>
              <label htmlFor="waermepumpe-baujahr" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Baujahr des Hauses</label>
              <select id="waermepumpe-baujahr" value={baujahr} onChange={e => setBaujahr(e.target.value as Baujahr)} className={AUSWAHL}>
                {BAUJAHRE.map(k => (
                  <option key={k} value={k}>{VERBRAUCH_BAUJAHR[k].label}</option>
                ))}
              </select>
            </div>
            {wohnflaecheWarning && (
              <div
                role="alert"
                aria-live="polite"
                className="sm:col-span-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-800 dark:text-amber-300"
              >
                <strong>Hinweis:</strong> {wohnflaecheWarning}
              </div>
            )}
            <p className={`${HINWEIS} sm:col-span-2`}>
              Im Schnitt {VERBRAUCH_BAUJAHR[baujahr].verbrauch} kWh je m² Wohnfläche und Jahr für dieses Baujahr, aus den Energieausweisen von
              Ein- und Zweifamilienhäusern. Ihr Haus kann deutlich darüber oder darunter liegen.
            </p>
          </div>
        )}
      </Schritt>

      <Schritt nr={3} titel={PREIS_LABELS[alteHeizung]}>
        <NummerEingabe aria-label={PREIS_LABELS[alteHeizung]} value={preisAlt} min={0} max={200} placeholder={formatEingabe(preisAltVorgabe(alteHeizung))} einheit="ct/kWh"
          onChange={(v) => setPreise({ ...preise, [alteHeizung]: clampInputValue(v, 0, 200) })} />
        <p className={HINWEIS}>{preisHinweis(alteHeizung)}</p>
      </Schritt>

      <Schritt nr={4} titel="Strompreis für die Wärmepumpe">
        <NummerEingabe aria-label="Strompreis für die Wärmepumpe" value={strompreis} min={0} max={200} placeholder={String(getStrompreis('waermepumpen_tarif'))} einheit="ct/kWh"
          onChange={(v) => setStrompreis(clampInputValue(v, 0, 200))} />
        <p className={HINWEIS}>{preisHinweis('waermepumpe')}</p>
      </Schritt>

      <Schritt nr={5} titel="Jahresarbeitszahl der Wärmepumpe">
        <NummerEingabe aria-label="Jahresarbeitszahl der Wärmepumpe" value={jaz} min={JAZ_MIN} max={JAZ_MAX} placeholder={formatEingabe(JAZ_GEMESSEN.luft.mittel)}
          onChange={(v) => setJaz(clampInputValue(v, 0, JAZ_MAX))} onBlur={(v) => setJaz(clampInputValueOnBlur(v, JAZ_MIN, JAZ_MAX))} />
        <div className="flex flex-wrap gap-2 mt-2">
          {JAZ_SCHNELLWAHL.map(({ wert, label }) => (
            <button type="button" key={wert} aria-pressed={parseDeutscheZahl(jaz) === wert} onClick={() => setJaz(formatEingabe(wert))} className={schnellwahl(parseDeutscheZahl(jaz) === wert)}>
              {label}
            </button>
          ))}
        </div>
        <p className={HINWEIS}>
          Wärme je Kilowattstunde Strom. Gemessen in bewohnten Häusern im Bestand, Luft-Wasser von {formatEingabe(JAZ_GEMESSEN.luft.von)} bis{' '}
          {formatEingabe(JAZ_GEMESSEN.luft.bis)} (Fraunhofer ISE). Je kühler das Heizwasser sein darf, desto besser der Wert.
        </p>
      </Schritt>

      <Schritt nr={6} titel="Wartung und Reparaturen im Jahr">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="waermepumpe-wartung-alt" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Alte Heizung</label>
            <NummerEingabe id="waermepumpe-wartung-alt" value={wartungAlt} min={0} max={10000} einheit="€"
              onChange={(v) => setWartung({ ...wartung, [alteHeizung]: clampInputValue(v, 0, 10000) })} />
          </div>
          <div>
            <label htmlFor="waermepumpe-wartung-neu" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Wärmepumpe</label>
            <NummerEingabe id="waermepumpe-wartung-neu" value={wartungWp} min={0} max={10000} einheit="€"
              onChange={(v) => setWartungWp(clampInputValue(v, 0, 10000))} />
          </div>
        </div>
        <p className={HINWEIS}>Richtwerte für ein Einfamilienhaus aus dem Technikkatalog der Deutschen Energie-Agentur, mit Mehrwertsteuer.</p>
      </Schritt>

      <Schritt nr={7} titel="Anschaffungskosten der Wärmepumpe">
        <NummerEingabe aria-label="Anschaffungskosten der Wärmepumpe" value={anschaffung} min={0} max={500000} placeholder={String(WP_ANSCHAFFUNG)} einheit="€"
          onChange={(v) => setAnschaffung(clampInputValue(v, 0, 500000))} />
        <div className="flex flex-wrap gap-2 mt-2">
          {KOSTEN_SCHNELLWAHL.map(({ wert, label }) => (
            <button type="button" key={wert} aria-pressed={parseDeutscheZahl(anschaffung) === wert} onClick={() => setAnschaffung(String(wert))} className={schnellwahl(parseDeutscheZahl(anschaffung) === wert)}>
              {label}
            </button>
          ))}
        </div>
        <p className={HINWEIS}>
          Mit Einbau, vor Förderung. {WP_ANGEBOTE.anzahl} Angebote für Luft-Wasser-Wärmepumpen lagen 2026 zwischen {fmtEuro(WP_ANGEBOTE.von)} und{' '}
          {fmtEuro(WP_ANGEBOTE.bis)} € (Verbraucherzentrale Rheinland-Pfalz).
        </p>
      </Schritt>

      <Schritt nr={8} titel="BEG-Förderung">
        <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
          Konditionen für Anträge ab 21.07.2026: Grundförderung {BEG_FOERDERUNG_2026.grundfoerderung} % für jeden Antragsteller. Boni sind kombinierbar — gedeckelt bei {BEG_FOERDERUNG_2026.maxGesamtfoerderung} %, in der 40-%-Einkommensstufe bei {BEG_FOERDERUNG_2026.maxGesamtfoerderungNiedrigesEinkommen} %. Gefördert werden höchstens {BEG_FOERDERUNG_2026.maxFoerderfaehigeKosten_einheit1.toLocaleString('de-DE')} € Kosten (1. Wohneinheit).
        </p>
        <fieldset className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 mb-3">
          <legend className="px-2 text-xs text-gray-600 dark:text-gray-400">Boni nach KfW 458</legend>
          <label className="flex items-start gap-2 mb-2 cursor-pointer">
            <input
              type="checkbox"
              checked={boniKlima}
              onChange={(e) => {
                const next = { klimageschwindigkeit: e.target.checked, einkommensbonus: boniEinkommen };
                setBoniKlima(e.target.checked);
                setFoerderung(String(berechneBegFoerderquote(next)));
              }}
              className="mt-1 min-w-[20px] min-h-[20px]"
            />
            <span className="text-xs text-gray-700 dark:text-gray-300">
              <strong>Klimageschwindigkeitsbonus +{BEG_FOERDERUNG_2026.klimageschwindigkeitsbonus} %</strong> — nur Selbstnutzer: Ersatz einer funktionsfähigen Öl-, Kohle-, Gasetagen- oder Nachtspeicherheizung oder einer mindestens 20 Jahre alten Gasheizung.
            </span>
          </label>
          <label htmlFor="waermepumpe-einkommensbonus-nur-selbstnutzer" className="block mb-1 text-xs text-gray-700 dark:text-gray-300">
            <strong>Einkommensbonus</strong> — nur Selbstnutzer, nach zu versteuerndem Haushaltseinkommen (mit mindestens einem minderjährigen Kind zählt es {BEG_FOERDERUNG_2026.kinderMinderungZvE.toLocaleString('de-DE')} € niedriger):
          </label>
          <select
            id="waermepumpe-einkommensbonus-nur-selbstnutzer"
            value={boniEinkommen}
            onChange={(e) => {
              const stufe = Number(e.target.value) as EinkommensbonusProzent;
              setBoniEinkommen(stufe);
              setFoerderung(String(berechneBegFoerderquote({ klimageschwindigkeit: boniKlima, einkommensbonus: stufe })));
            }}
            className="w-full mb-2 px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200"
          >
            <option value={0}>kein Einkommensbonus (zvE über 50.000 €)</option>
            <option value={10}>+10 % — zvE 40.001 bis 50.000 €</option>
            <option value={30}>+30 % — zvE 30.001 bis 40.000 €</option>
            <option value={40}>+40 % — zvE bis 30.000 € (Deckel 80 %)</option>
          </select>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Den Effizienzbonus (+5 %) gibt es für Anträge ab 21.07.2026 nicht mehr.
          </p>
        </fieldset>
        <NummerEingabe aria-label="Förderquote in Prozent" value={foerderung} min={0} max={100} placeholder="30" einheit="%"
          onChange={(v) => setFoerderung(clampInputValue(v, 0, 100))} />
        {parseInt(foerderung, 10) >= begHoechstsatz(boniEinkommen) && (
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
            ⓘ Maximalförderung erreicht (Deckel bei {begHoechstsatz(boniEinkommen)} % nach BEG-Richtlinie).
          </p>
        )}
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          {BEG_LAUTSTAERKE_HINWEIS_2026}
        </p>
      </Schritt>

      <Schritt nr={9} titel="Betrachtungszeitraum">
        <RadioToggleGroup
          name="waermepumpe-jahre"
          legend="Betrachtungszeitraum"
          srOnlyLegend
          columns={4}
          options={['10', '15', '20', '25'].map(v => ({ value: v, label: `${v} Jahre` }))}
          value={jahre}
          onChange={setJahre}
        />
      </Schritt>

      {!ergebnis && (
        <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Noch kein Ergebnis</p>
          <p className="text-amber-800 dark:text-amber-300 text-sm">Bitte ausfüllen: {fehlend.join(', ')}.</p>
        </div>
      )}

      {ergebnis && (
      <>
      {/* === ERGEBNIS === */}
      <div className="result-box mb-6" style={ergebnis.lohntSich ? { background: 'linear-gradient(135deg, #059669, #10b981)' } : undefined}>
        <p className="text-white/80 text-sm mb-1">{lohnt ? 'Amortisation nach' : 'Amortisation'}</p>
        <p className="text-5xl font-bold">{amortText}</p>
        <p className="text-white/80 text-sm mt-1">
          {ergebnis.gesamtersparnis >= 0 ? 'Gesamtersparnis' : 'Mehrkosten'} über {jahre} Jahre: <strong>{fmtEuro(Math.abs(ergebnis.gesamtersparnis))} €</strong>
        </p>
      </div>

      {/* Kostenvergleich */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mb-6">
        <div className="px-4 pt-4 pb-1">
          <h2 className="font-bold text-gray-700 dark:text-gray-200">Kostenvergleich</h2>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Kostenvergleich">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/30 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-400">
                <th className="px-2 sm:px-4 py-2 text-left font-semibold">Position</th>
                <th className="px-2 sm:px-4 py-2 text-right font-semibold">Alte Heizung</th>
                <th className="px-2 sm:px-4 py-2 text-right font-semibold">Wärmepumpe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              <tr>
                <td className="px-2 sm:px-4 py-2.5 text-gray-600 dark:text-gray-400">Energie im Jahr</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.energiekostenAlt)} €</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.stromkostenWp)} €</td>
              </tr>
              <tr>
                <td className="px-2 sm:px-4 py-2.5 text-gray-600 dark:text-gray-400">Mit Wartung und Reparaturen</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.betriebskostenAlt)} €</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.betriebskostenWp)} €</td>
              </tr>
              <tr>
                <td className="px-2 sm:px-4 py-2.5 text-gray-600 dark:text-gray-400">{ergebnis.ersparnisJaehrlich >= 0 ? 'Jährliche Ersparnis' : 'Jährliche Mehrkosten'}</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className={`px-2 sm:px-4 py-2.5 text-right tabular-nums ${ergebnis.ersparnisJaehrlich >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-300'}`}>{fmtEuro(Math.abs(ergebnis.ersparnisJaehrlich))} €</td>
              </tr>
              <tr>
                <td className="px-2 sm:px-4 py-2.5 text-gray-600 dark:text-gray-400">Investition (nach Förderung)</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">{fmtEuro(ergebnis.nettoInvestition)} €</td>
              </tr>
              <tr>
                <td className="px-2 sm:px-4 py-2.5 text-gray-600 dark:text-gray-400">Gesamtkosten ({jahre} Jahre)</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.gesamtkostenAlt)} €</td>
                <td className="px-2 sm:px-4 py-2.5 text-right tabular-nums text-gray-800 dark:text-gray-200">{fmtEuro(ergebnis.gesamtkostenWp)} €</td>
              </tr>
              <tr className={`font-bold ${ergebnis.gesamtersparnis > 0 ? 'bg-green-50 dark:bg-green-500/10' : 'bg-red-50 dark:bg-red-500/10'}`}>
                <td className={`px-2 sm:px-4 py-3 ${ergebnis.gesamtersparnis > 0 ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>= {ergebnis.gesamtersparnis >= 0 ? 'Gesamtersparnis' : 'Mehrkosten'}</td>
                <td className="px-2 sm:px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">—</td>
                <td className={`px-2 sm:px-4 py-3 text-right tabular-nums text-lg ${ergebnis.gesamtersparnis > 0 ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                  {fmtEuro(Math.abs(ergebnis.gesamtersparnis))} €
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <Kostenverlauf jahre={jahreZahl} start={ergebnis.nettoInvestition} altJahr={ergebnis.betriebskostenAlt} wpJahr={ergebnis.betriebskostenWp} />

      {/* Förderungs-Box */}
      <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
        <p className="text-blue-800 dark:text-blue-300 text-sm">
          <strong>💰 Ihre Förderung:</strong> {formatEingabe(parseDeutscheZahl(foerderung) || 0)} % von {fmtEuro(Math.min(parseDeutscheZahl(anschaffung), BEG_FOERDERUNG_2026.maxFoerderfaehigeKosten_einheit1))} € förderfähigen Kosten = {fmtEuro(ergebnis.foerderungEuro)} € Zuschuss. Eigenanteil: {fmtEuro(ergebnis.nettoInvestition)} €.
        </p>
      </div>

      {/* JAZ-Info */}
      <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 rounded-xl p-4 mb-6">
        <p className="text-indigo-800 dark:text-indigo-300 text-sm">
          <strong>⚡ So kommt der Stromverbrauch zustande:</strong> {fmtEuro(ergebnis.verbrauchAlt)} kWh {ENERGIE_LABELS[alteHeizung]} ergeben bei einem Nutzungsgrad von {Math.round(NUTZUNGSGRAD[alteHeizung] * 100)} % rund {fmtEuro(ergebnis.waermebedarfKwh)} kWh Wärme. Mit einer Jahresarbeitszahl von {formatEingabe(ergebnis.jaz)} braucht die Wärmepumpe dafür <strong>{fmtEuro(ergebnis.stromverbrauchWp)} kWh Strom</strong>.{alteHeizung === 'gas' || alteHeizung === 'oel' ? ' Ein alter Kessel nutzt den Brennstoff meist schlechter, dann fällt der Vergleich für die Wärmepumpe besser aus.' : ''}
        </p>
      </div>

      {/* CO2-Box */}
      <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-xl p-4 mb-6">
        <p className="text-green-800 dark:text-green-300 text-sm">
          <strong>🌱 CO₂:</strong> {fmtEuro(ergebnis.co2Wp)} statt {fmtEuro(ergebnis.co2Alt)} kg im Jahr, {ergebnis.co2ErsparnisJahr >= 0
            ? <>das sind {fmtEuro(ergebnis.co2ErsparnisProzent)} % weniger.</>
            : <>das sind {fmtEuro(-ergebnis.co2ErsparnisProzent)} % mehr.</>}
          {alteHeizung === 'fernwaerme' && ' Der Wert Ihrer Fernwärme hängt vom Netz ab und steht in den Angaben Ihres Versorgers.'}
        </p>
      </div>

      {/* Hinweis */}
      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
        <p className="text-amber-800 dark:text-amber-300 text-xs">
          <strong>⚠️ Hinweis:</strong> Verglichen wird mit dem Weiterbetrieb der alten Heizung bei gleichbleibenden Preisen. Muss sie ohnehin ersetzt werden, kommen auf ihrer Seite die Kosten einer neuen Heizung dazu, und die Wärmepumpe ist schneller bezahlt.
        </p>
      </div>

      <CrossLink href="/wohnen/heizkosten-rechner" emoji="🔥" text="Heizkosten berechnen und Energieträger vergleichen" />
      <CrossLink href="/wohnen/stromkosten-rechner" emoji="💡" text="Stromkosten berechnen und senken" />
      <CrossLink href="/wohnen/stromvergleich-rechner" emoji="⚡" text="Stromanbieter vergleichen und sparen" />

      <ErgebnisAktionen
        ergebnisText={`Wärmepumpe: Amortisation${lohnt ? ' nach' : ':'} ${amortText} | ${ergebnis.gesamtersparnis >= 0 ? 'Gesamtersparnis' : 'Mehrkosten'} ${fmtEuro(Math.abs(ergebnis.gesamtersparnis))} € über ${jahre} Jahre | Investition (nach Förderung): ${fmtEuro(ergebnis.nettoInvestition)} € | ${ergebnis.ersparnisJaehrlich >= 0 ? 'Jährliche Ersparnis' : 'Jährliche Mehrkosten'}: ${fmtEuro(Math.abs(ergebnis.ersparnisJaehrlich))} € | JAZ ${formatEingabe(ergebnis.jaz)}`}
        seitenTitel="Wärmepumpen-Rechner"
      />

      <AffiliateBox programId="check24" context="waermepumpe" />

      <AiExplain
        rechnerName="Wärmepumpen-Rechner"
        eingaben={{
          alteHeizung: HEIZUNG_LABELS[alteHeizung],
          energiekostenAlt: heizkostenBekannt
            ? `${fmtEuro(parseDeutscheZahl(heizkostenAktuell))} €/Jahr`
            : `geschätzt für ${formatEingabe(wohnflaecheEffektiv)} m², Baujahr ${VERBRAUCH_BAUJAHR[baujahr].label}`,
          preisAlteHeizung: `${preisAlt} ct/kWh`,
          strompreisWaermepumpe: `${strompreis} ct/kWh`,
          jahresarbeitszahl: jaz,
          wartungProJahr: `alte Heizung ${wartungAlt || 0} €, Wärmepumpe ${wartungWp || 0} €`,
          anschaffung: `${fmtEuro(parseDeutscheZahl(anschaffung))} €`,
          foerderung: `${formatEingabe(parseDeutscheZahl(foerderung) || 0)} % von höchstens ${fmtEuro(BEG_FOERDERUNG_2026.maxFoerderfaehigeKosten_einheit1)} €`,
          betrachtung: `${jahre} Jahre`,
        }}
        ergebnis={{
          amortisation: lohnt ? `nach ${amortText}` : amortText,
          betriebskostenWp: `${fmtEuro(ergebnis.betriebskostenWp)} €/Jahr`,
          betriebskostenAlt: `${fmtEuro(ergebnis.betriebskostenAlt)} €/Jahr`,
          ersparnisJaehrlich: `${fmtEuro(ergebnis.ersparnisJaehrlich)} €/Jahr`,
          nettoInvestition: `${fmtEuro(ergebnis.nettoInvestition)} €`,
          gesamtersparnis: `${fmtEuro(ergebnis.gesamtersparnis)} €`,
          co2Ersparnis: `${fmtEuro(ergebnis.co2ErsparnisJahr)} kg/Jahr`,
        }}
      />
      </>
      )}
    </div>
  );
}
