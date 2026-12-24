'use client';

import { useMemo, useState } from 'react';
import {
  berechneEautoVerbrenner,
  gleichstandText,
  kfzSteuerRichtwert,
  restwertRichtwert,
  EV_STANDARD,
  THG_ANGEBOTE_2027,
  VERGLEICHSWAGEN,
  type AutoKosten,
  type EautoVerbrennerEingabe,
  type Kraftstoff,
} from '@/lib/berechnungen/eauto-verbrenner';
import {
  EAUTO_FOERDER_STUFEN,
  EAUTO_MINDESTHALTEDAUER_MONATE,
  eautoFoerderBetraege,
  eautoStufeAb,
  type EautoKinder,
} from '@/lib/berechnungen/eauto-foerderung';
import { ELEKTRO_BEFREIUNG } from '@/lib/berechnungen/kfz-steuer-parameter';
import { SPRITPREISE_REFERENZ } from '@/lib/berechnungen/spritpreise-parameter';
import { clampInputValue, clampInputValueOnBlur, formatEingabe, formatZahl, parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import CrossLink from '@/components/ui/CrossLink';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';

const JAHRE_MAX = 15;
const KM_MAX = 200_000;
const EURO_MAX = 500_000;
const KM_STUFEN = [5_000, 10_000, 15_000, 20_000, 30_000];
/** Unter diesem Anteil der höheren Gesamtkosten gelten beide als praktisch gleich teuer. */
const GLEICHAUF_ANTEIL = 0.02;

const STEUERFREI_BIS = `${ELEKTRO_BEFREIUNG.maxBefreiungBis.getDate()}.${ELEKTRO_BEFREIUNG.maxBefreiungBis.getMonth() + 1}.${ELEKTRO_BEFREIUNG.maxBefreiungBis.getFullYear()}`;

const eur = (n: number) => `${formatZahl(Math.round(n))} €`;
const text = (n: number, mindestens = 0) => formatEingabe(n, mindestens).replace(/\./g, '');
const datumDe = (iso: string) => iso.split('-').reverse().join('.');

const KRAFTSTOFF_TEXT: Record<Kraftstoff, string> = { benzin: 'Benziner', diesel: 'Diesel' };
const KINDER_TEXT: Record<EautoKinder, string> = { 0: 'ohne Kind', 1: '1 Kind', 2: '2 oder mehr Kinder' };

const startwert = (k: Kraftstoff) => ({
  kaufpreis: text(EV_STANDARD.verbrenner[k].kaufpreis),
  verbrauch: text(EV_STANDARD.verbrenner[k].verbrauch),
  preis: text(EV_STANDARD.verbrenner[k].preisLiter, 2),
  steuer: text(kfzSteuerRichtwert(k)),
});

export default function EautoVerbrennerRechner() {
  const [km, setKm] = useState(text(EV_STANDARD.fahrleistungJahr));
  const [jahre, setJahre] = useState(text(EV_STANDARD.haltedauer));

  const [eKauf, setEKauf] = useState(text(EV_STANDARD.eauto.kaufpreis));
  const [stufe, setStufe] = useState('ohne');
  const [kinder, setKinder] = useState<EautoKinder>(0);
  const [eVerbrauch, setEVerbrauch] = useState(text(EV_STANDARD.eauto.verbrauch));
  const [anteil, setAnteil] = useState(text(EV_STANDARD.eauto.anteilZuhause));
  const [preisHeim, setPreisHeim] = useState(text(EV_STANDARD.eauto.preisZuhause, 2));
  const [preisUnterwegs, setPreisUnterwegs] = useState(text(EV_STANDARD.eauto.preisUnterwegs, 2));
  const [eRest, setERest] = useState(''); // leer = Richtwert zur Haltedauer
  const [wallbox, setWallbox] = useState(text(EV_STANDARD.eauto.wallbox));
  const [eVersicherung, setEVersicherung] = useState(text(EV_STANDARD.eauto.versicherungJahr));
  const [eWartung, setEWartung] = useState(text(EV_STANDARD.eauto.wartungJahr));
  const [thg, setThg] = useState(text(EV_STANDARD.eauto.thgPraemieJahr));

  const [kraftstoff, setKraftstoff] = useState<Kraftstoff>('benzin');
  const [vKauf, setVKauf] = useState(startwert('benzin').kaufpreis);
  const [vVerbrauch, setVVerbrauch] = useState(startwert('benzin').verbrauch);
  const [literpreis, setLiterpreis] = useState(startwert('benzin').preis);
  const [steuer, setSteuer] = useState(startwert('benzin').steuer);
  const [vRest, setVRest] = useState('');
  const [vVersicherung, setVVersicherung] = useState(text(EV_STANDARD.verbrenner.versicherungJahr));
  const [vWartung, setVWartung] = useState(text(EV_STANDARD.verbrenner.wartungJahr));

  // Beim Wechsel des Kraftstoffs springen nur Felder um, die noch auf dem Startwert stehen.
  const wechsleKraftstoff = (neu: Kraftstoff) => {
    const alt = startwert(kraftstoff);
    const ziel = startwert(neu);
    if (vKauf === alt.kaufpreis) setVKauf(ziel.kaufpreis);
    if (vVerbrauch === alt.verbrauch) setVVerbrauch(ziel.verbrauch);
    if (literpreis === alt.preis) setLiterpreis(ziel.preis);
    if (steuer === alt.steuer) setSteuer(ziel.steuer);
    setKraftstoff(neu);
  };

  // null = leer oder angefangen; ein leeres Pflichtfeld zählt nicht als 0.
  const zahl = (s: string, max: number): number | null => {
    const n = s.trim() === '' ? NaN : parseDeutscheZahl(s);
    return isNaN(n) ? null : Math.min(Math.max(n, 0), max);
  };

  const jahreZahl = (() => {
    const n = zahl(jahre, JAHRE_MAX);
    return n === null || n <= 0 ? null : Math.max(1, Math.round(n));
  })();
  const restE = zahl(eRest, 100) ?? restwertRichtwert(jahreZahl ?? EV_STANDARD.haltedauer, 'elektro');
  const restV = zahl(vRest, 100) ?? restwertRichtwert(jahreZahl ?? EV_STANDARD.haltedauer, 'verbrenner');

  const foerderBetrag = stufe === 'ohne' ? null : eautoFoerderBetraege(EAUTO_FOERDER_STUFEN[Number(stufe)], 'bev')[kinder];
  const foerderung = foerderBetrag ?? 0;

  const pflicht: [string, number | null, boolean][] = [
    // Name, Wert, darf 0 sein
    ['Fahrleistung', zahl(km, KM_MAX), false],
    ['Haltedauer', jahreZahl, false],
    ['Kaufpreis E-Auto', zahl(eKauf, EURO_MAX), false],
    ['Stromverbrauch', zahl(eVerbrauch, 100), false],
    ['Anteil zu Hause geladen', zahl(anteil, 100), true],
    ['Strompreis zu Hause', zahl(preisHeim, 5), true],
    ['Strompreis unterwegs', zahl(preisUnterwegs, 5), true],
    ['Versicherung E-Auto', zahl(eVersicherung, 50_000), true],
    ['Wartung E-Auto', zahl(eWartung, 50_000), true],
    ['Kaufpreis Verbrenner', zahl(vKauf, EURO_MAX), false],
    ['Spritverbrauch', zahl(vVerbrauch, 50), false],
    ['Spritpreis', zahl(literpreis, 10), false],
    ['Versicherung Verbrenner', zahl(vVersicherung, 50_000), true],
    ['Wartung Verbrenner', zahl(vWartung, 50_000), true],
    ['Kfz-Steuer Verbrenner', zahl(steuer, 10_000), true],
  ];
  const fehlend = pflicht.filter(([, wert, nullErlaubt]) => wert === null || (wert === 0 && !nullErlaubt)).map(([name]) => name);
  const vollstaendig = fehlend.length === 0;

  const eingabe: EautoVerbrennerEingabe = {
    fahrleistungJahr: zahl(km, KM_MAX) ?? 0,
    haltedauer: jahreZahl ?? 0,
    eauto: {
      kaufpreis: zahl(eKauf, EURO_MAX) ?? 0,
      foerderung,
      wallbox: zahl(wallbox, 50_000) ?? 0,
      restwertProzent: restE,
      verbrauch: zahl(eVerbrauch, 100) ?? 0,
      anteilZuhause: zahl(anteil, 100) ?? 0,
      preisZuhause: zahl(preisHeim, 5) ?? 0,
      preisUnterwegs: zahl(preisUnterwegs, 5) ?? 0,
      versicherungJahr: zahl(eVersicherung, 50_000) ?? 0,
      wartungJahr: zahl(eWartung, 50_000) ?? 0,
      thgPraemieJahr: zahl(thg, 5_000) ?? 0,
    },
    verbrenner: {
      kaufpreis: zahl(vKauf, EURO_MAX) ?? 0,
      restwertProzent: restV,
      verbrauch: zahl(vVerbrauch, 50) ?? 0,
      preisLiter: zahl(literpreis, 10) ?? 0,
      versicherungJahr: zahl(vVersicherung, 50_000) ?? 0,
      wartungJahr: zahl(vWartung, 50_000) ?? 0,
      kfzSteuerJahr: zahl(steuer, 10_000) ?? 0,
    },
  };
  const schluessel = JSON.stringify(eingabe);
  const ergebnis = useMemo(
    () => (vollstaendig ? berechneEautoVerbrenner(JSON.parse(schluessel) as EautoVerbrennerEingabe) : null),
    [schluessel, vollstaendig],
  );

  const jahreText = jahreZahl === 1 ? '1 Jahr' : `${jahreZahl} Jahre`;
  const jahrenText = jahreZahl === 1 ? '1 Jahr' : `${jahreZahl} Jahren`;
  const vorteil = ergebnis?.vorteilEauto ?? 0;
  const sieger = vorteil > 0 ? 'Das E-Auto' : 'Der Verbrenner';
  const gleichauf = ergebnis !== null && Math.abs(vorteil) < GLEICHAUF_ANTEIL * Math.max(ergebnis.eauto.gesamt, ergebnis.verbrenner.gesamt);

  const feld = (
    id: string, label: string, wert: string, setzen: (s: string) => void, einheit: string, max: number,
    zusatz: { hinweis?: React.ReactNode; min?: number; platzhalter?: string } = {},
  ) => (
    <div>
      <label htmlFor={`eauto-verbrenner-${id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <NummerEingabe
        id={`eauto-verbrenner-${id}`}
        value={wert}
        onChange={(v) => setzen(clampInputValue(v, 0, max))}
        onBlur={(v) => setzen(clampInputValueOnBlur(v, zusatz.min ?? 0, max))}
        placeholder={zusatz.platzhalter ?? '0'}
        einheit={einheit}
        min={zusatz.min ?? 0}
        max={max}
      />
      {zusatz.hinweis && <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{zusatz.hinweis}</p>}
    </div>
  );

  const zeilen: { label: string; feld: keyof AutoKosten; nurWenn?: boolean }[] = ergebnis
    ? [
        { label: 'Wertverlust', feld: 'wertverlust' },
        { label: 'Förderung', feld: 'foerderung', nurWenn: ergebnis.eauto.foerderung !== 0 },
        { label: 'Wallbox mit Einbau', feld: 'wallbox', nurWenn: ergebnis.eauto.wallbox !== 0 },
        { label: 'Strom oder Sprit', feld: 'energie' },
        { label: 'Versicherung', feld: 'versicherung' },
        { label: 'Wartung und Reifen', feld: 'wartung' },
        { label: 'Kfz-Steuer', feld: 'kfzSteuer' },
        { label: 'THG-Prämie', feld: 'thgPraemie', nurWenn: ergebnis.eauto.thgPraemie !== 0 },
      ]
    : [];

  // Balken: Gutschriften sind im ersten Block verrechnet, damit alle drei Blöcke positiv bleiben.
  const balken = (k: AutoKosten) => [
    { name: 'Wertverlust, Wallbox, abzüglich Förderung', wert: Math.max(0, k.wertverlust + k.wallbox + k.foerderung), farbe: '#4f46e5' },
    { name: 'Strom oder Sprit', wert: k.energie, farbe: '#d97706' },
    { name: 'Versicherung, Wartung, Steuer, abzüglich THG-Prämie', wert: Math.max(0, k.versicherung + k.wartung + k.kfzSteuer + k.thgPraemie), farbe: '#0f766e' },
  ];
  const balkenMax = ergebnis ? Math.max(ergebnis.eauto.gesamt, ergebnis.verbrenner.gesamt, 1) : 1;

  const ergebnisSatz = !ergebnis
    ? ''
    : vorteil === 0
      ? `E-Auto und Verbrenner kosten über ${jahreText} gleich viel: ${eur(ergebnis.eauto.gesamt)}`
      : `${sieger} ist über ${jahreText} um ${eur(Math.abs(vorteil))} günstiger (E-Auto ${eur(ergebnis.eauto.gesamt)}, ${KRAFTSTOFF_TEXT[kraftstoff]} ${eur(ergebnis.verbrenner.gesamt)}, ${formatZahl(eingabe.fahrleistungJahr)} km im Jahr)`;

  const karte = 'rounded-2xl border border-gray-200 dark:border-gray-700 p-4 sm:p-5 space-y-4';
  const auswahl = 'w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm';
  const mehr = 'cursor-pointer min-h-[48px] list-none flex items-center gap-2 text-sm font-medium text-primary-600 dark:text-primary-400';
  const pfeil = (
    <svg aria-hidden="true" className="w-4 h-4 shrink-0 group-open:rotate-90 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );

  return (
    <div>
      <h2 className="font-bold text-gray-800 dark:text-gray-200 mb-3">So fahren Sie</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {feld('km', 'Fahrleistung im Jahr', km, setKm, 'km', KM_MAX, { platzhalter: 'z. B. 15000' })}
        {feld('jahre', 'Haltedauer', jahre, setJahre, 'Jahre', JAHRE_MAX, { min: 1, platzhalter: 'z. B. 5', hinweis: `In vollen Jahren, höchstens ${JAHRE_MAX}.` })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <section aria-labelledby="eauto-verbrenner-titel-e" className={karte}>
          <h2 id="eauto-verbrenner-titel-e" className="font-bold text-gray-800 dark:text-gray-200">⚡ E-Auto</h2>
          {feld('e-kauf', 'Kaufpreis E-Auto', eKauf, setEKauf, '€', EURO_MAX, { platzhalter: 'z. B. 34000' })}
          <div>
            <label htmlFor="eauto-verbrenner-foerderung" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Staatliche Förderung: zu versteuerndes Haushaltseinkommen</label>
            <select id="eauto-verbrenner-foerderung" value={stufe} onChange={(e) => setStufe(e.target.value)} className={auswahl}>
              <option value="ohne">ohne Förderung rechnen</option>
              {EAUTO_FOERDER_STUFEN.map((s, i) => (
                <option key={s.bisEinkommen} value={String(i)}>{`${formatZahl(eautoStufeAb(i))} bis ${formatZahl(s.bisEinkommen)} €`}</option>
              ))}
            </select>
            {stufe === 'ohne' ? (
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Für privat gekaufte oder geleaste Neuwagen. Es zählt das zu versteuernde Einkommen aus dem Steuerbescheid, nicht das Brutto.</p>
            ) : (
              <div className="mt-3">
                <RadioToggleGroup
                  name="eauto-verbrenner-kinder"
                  legend="Kinder unter 18 mit Kindergeld im Haushalt"
                  options={[
                    { value: '0', label: 'Keine' },
                    { value: '1', label: '1 Kind' },
                    { value: '2', label: '2 oder mehr' },
                  ]}
                  value={String(kinder)}
                  onChange={(v) => setKinder(Number(v) as EautoKinder)}
                />
                <p role="status" className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                  {foerderBetrag === null
                    ? 'In dieser Stufe gibt es mit dieser Kinderzahl keine Förderung.'
                    : `Angesetzt: ${eur(foerderung)} Förderung.`}
                </p>
              </div>
            )}
          </div>
          {feld('e-verbrauch', 'Stromverbrauch mit Ladeverlusten', eVerbrauch, setEVerbrauch, 'kWh/100 km', 100, { platzhalter: 'z. B. 18' })}
          {feld('anteil', 'Davon zu Hause geladen', anteil, setAnteil, '%', 100, { platzhalter: 'z. B. 80' })}
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4">
            {feld('preis-heim', 'Strompreis zu Hause', preisHeim, setPreisHeim, '€/kWh', 5, { platzhalter: 'z. B. 0,37' })}
            {feld('preis-unterwegs', 'Strompreis unterwegs', preisUnterwegs, setPreisUnterwegs, '€/kWh', 5, { platzhalter: 'z. B. 0,65' })}
          </div>
          <details className="group">
            <summary className={mehr}>
              {pfeil}
              <span>
                Weitere Annahmen zum E-Auto ändern
                <span className="block text-xs font-normal text-gray-600 dark:text-gray-400">
                  Restwert {formatEingabe(restE)} %, Wallbox {eur(eingabe.eauto.wallbox)}, Versicherung {eur(eingabe.eauto.versicherungJahr)}, Wartung {eur(eingabe.eauto.wartungJahr)} im Jahr
                </span>
              </span>
            </summary>
            <div className="space-y-4 mt-3">
              {feld('e-rest', 'Restwert am Ende, in Prozent des Kaufpreises', eRest, setERest, '%', 100, {
                platzhalter: `Richtwert ${restE}`,
                hinweis: `Leer lassen für den Richtwert nach ${jahrenText}: ${restwertRichtwert(jahreZahl ?? EV_STANDARD.haltedauer, 'elektro')} %.`,
              })}
              {feld('wallbox', 'Wallbox mit Einbau, einmalig', wallbox, setWallbox, '€', 50_000, { hinweis: 'Der ADAC nennt im November 2026 rund 1.200 bis 3.500 € im Einfamilienhaus. 0, wenn schon vorhanden oder nicht nötig.' })}
              {feld('e-versicherung', 'Versicherung E-Auto', eVersicherung, setEVersicherung, '€/Jahr', 50_000)}
              {feld('e-wartung', 'Wartung und Reifen E-Auto', eWartung, setEWartung, '€/Jahr', 50_000)}
              {feld('thg', 'THG-Prämie', thg, setThg, '€/Jahr', 5_000, { hinweis: `Freiwillig. Für 2027 boten Vermittler im ${THG_ANGEBOTE_2027.stand} rund ${THG_ANGEBOTE_2027.von} bis ${THG_ANGEBOTE_2027.bis} €.` })}
            </div>
          </details>
        </section>

        <section aria-labelledby="eauto-verbrenner-titel-v" className={karte}>
          <h2 id="eauto-verbrenner-titel-v" className="font-bold text-gray-800 dark:text-gray-200">⛽ Verbrenner</h2>
          {feld('v-kauf', 'Kaufpreis Verbrenner', vKauf, setVKauf, '€', EURO_MAX, { platzhalter: 'z. B. 30000' })}
          <RadioToggleGroup
            name="eauto-verbrenner-kraftstoff"
            legend="Kraftstoff"
            options={[
              { value: 'benzin', label: 'Benzin' },
              { value: 'diesel', label: 'Diesel' },
            ]}
            value={kraftstoff}
            onChange={(v) => wechsleKraftstoff(v as Kraftstoff)}
          />
          {feld('v-verbrauch', 'Spritverbrauch', vVerbrauch, setVVerbrauch, 'l/100 km', 50, { platzhalter: 'z. B. 6,5' })}
          {feld('literpreis', 'Spritpreis', literpreis, setLiterpreis, '€/l', 10, {
            platzhalter: 'z. B. 1,90',
            hinweis: `Startwert: Bundesschnitt für ${kraftstoff === 'benzin' ? 'Super E10' : 'Diesel'} laut ADAC, Stand ${datumDe(SPRITPREISE_REFERENZ.stand)}. Rechnen Sie ruhig auch mit einem höheren Preis.`,
          })}
          <details className="group">
            <summary className={mehr}>
              {pfeil}
              <span>
                Weitere Annahmen zum Verbrenner ändern
                <span className="block text-xs font-normal text-gray-600 dark:text-gray-400">
                  Restwert {formatEingabe(restV)} %, Versicherung {eur(eingabe.verbrenner.versicherungJahr)}, Wartung {eur(eingabe.verbrenner.wartungJahr)}, Steuer {eur(eingabe.verbrenner.kfzSteuerJahr)} im Jahr
                </span>
              </span>
            </summary>
            <div className="space-y-4 mt-3">
              {feld('v-rest', 'Restwert am Ende, in Prozent des Kaufpreises', vRest, setVRest, '%', 100, {
                platzhalter: `Richtwert ${restV}`,
                hinweis: `Leer lassen für den Richtwert nach ${jahrenText}: ${restwertRichtwert(jahreZahl ?? EV_STANDARD.haltedauer, 'verbrenner')} %.`,
              })}
              {feld('v-versicherung', 'Versicherung Verbrenner', vVersicherung, setVVersicherung, '€/Jahr', 50_000)}
              {feld('v-wartung', 'Wartung und Reifen Verbrenner', vWartung, setVWartung, '€/Jahr', 50_000)}
              {feld('steuer', 'Kfz-Steuer Verbrenner', steuer, setSteuer, '€/Jahr', 10_000, {
                hinweis: `Startwert für ${formatZahl(VERGLEICHSWAGEN[kraftstoff].hubraum)} ccm und ${VERGLEICHSWAGEN[kraftstoff].co2} g/km CO₂. Das E-Auto ist mit 0 € angesetzt.`,
              })}
            </div>
          </details>
        </section>
      </div>

      {!vollstaendig && (
        <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Noch kein Ergebnis</p>
          <p className="text-amber-800 dark:text-amber-300 text-sm">Bitte ausfüllen: {fehlend.join(', ')}.</p>
        </div>
      )}

      {ergebnis && (
        <>
          <div className="result-box mb-6">
            <p className="text-white/80 text-sm mb-1">
              {vorteil === 0 ? 'Beide kosten gleich viel' : `${sieger} ist über ${jahreText} günstiger um`}
            </p>
            <p className="text-5xl font-bold">{eur(Math.abs(vorteil))}</p>
            <p className="text-white/80 text-sm mt-2">
              {vorteil === 0 ? '' : `${eur(Math.abs(ergebnis.vorteilEautoMonat))} im Monat. `}
              {gleichauf && vorteil !== 0 ? 'Bei so wenig Abstand sind beide praktisch gleich teuer.' : ''}
            </p>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 mt-4">
              {([['⚡ E-Auto', ergebnis.eauto], [`⛽ ${KRAFTSTOFF_TEXT[kraftstoff]}`, ergebnis.verbrenner]] as [string, AutoKosten][]).map(([name, k]) => (
                <div key={name} className="rounded-xl p-3" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                  <p className="text-sm">{name}</p>
                  <p className="text-xl font-bold">{eur(k.gesamt)}</p>
                  <p className="text-xs">{eur(k.proMonat)} im Monat, {formatZahl(k.centProKm, 1)} Cent je km</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-2">Ab wann sich das E-Auto lohnt</h2>
            <p className="text-sm text-gray-700 dark:text-gray-300">{gleichstandText(ergebnis.gleichstand)}</p>
            {ergebnis.kaufpreisGleichstand !== null && (
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                Bei {formatZahl(eingabe.fahrleistungJahr)} km im Jahr wäre Gleichstand, wenn das E-Auto {eur(ergebnis.kaufpreisGleichstand)} statt {eur(eingabe.eauto.kaufpreis)} kostet.
              </p>
            )}
          </div>

          <div className="mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Kosten über {jahreText}, {formatZahl(ergebnis.kilometerGesamt)} km</h2>
            <div aria-hidden="true" className="space-y-3 mb-4">
              {([['E-Auto', ergebnis.eauto], [KRAFTSTOFF_TEXT[kraftstoff], ergebnis.verbrenner]] as [string, AutoKosten][]).map(([name, k]) => (
                <div key={name}>
                  <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1"><span>{name}</span><span>{eur(k.gesamt)}</span></div>
                  <div className="flex h-6 rounded-md overflow-hidden bg-gray-100 dark:bg-gray-700">
                    {balken(k).map((b) => (
                      <div key={b.name} style={{ width: `${(b.wert / balkenMax) * 100}%`, backgroundColor: b.farbe }} />
                    ))}
                  </div>
                </div>
              ))}
              <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                {balken(ergebnis.eauto).map((b) => (
                  <li key={b.name} className="flex items-start gap-2"><span className="mt-0.5 w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: b.farbe }} />{b.name}</li>
                ))}
              </ul>
            </div>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Rechner: Kosten nach Posten">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400">
                    <th scope="col" className="py-2 pr-2 text-left font-medium">Posten</th>
                    <th scope="col" className="py-2 px-2 text-right font-medium">E-Auto</th>
                    <th scope="col" className="py-2 pl-2 text-right font-medium">{KRAFTSTOFF_TEXT[kraftstoff]}</th>
                  </tr>
                </thead>
                <tbody>
                  {zeilen.filter((z) => z.nurWenn !== false).map((z) => (
                    <tr key={z.feld} className="border-b border-gray-100 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                      <th scope="row" className="py-2 pr-2 text-left font-normal">{z.label}</th>
                      <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">{eur(ergebnis.eauto[z.feld])}</td>
                      <td className="py-2 pl-2 text-right tabular-nums whitespace-nowrap">{eur(ergebnis.verbrenner[z.feld])}</td>
                    </tr>
                  ))}
                  <tr className="font-bold text-gray-800 dark:text-gray-100">
                    <th scope="row" className="py-2 pr-2 text-left">Zusammen</th>
                    <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">{eur(ergebnis.eauto.gesamt)}</td>
                    <td className="py-2 pl-2 text-right tabular-nums whitespace-nowrap">{eur(ergebnis.verbrenner.gesamt)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="text-xs text-gray-600 dark:text-gray-400 mt-3 space-y-1 list-disc pl-5">
              <li>
                Strom: {formatEingabe(eingabe.eauto.verbrauch)} kWh × {formatEingabe(ergebnis.strompreisMittel, 2)} € = {formatZahl(ergebnis.eauto.energieJe100km, 2)} € je 100 km. Der Preis ist das Mittel aus {formatEingabe(eingabe.eauto.anteilZuhause)} % zu Hause und dem Rest unterwegs.
              </li>
              <li>
                Sprit: {formatEingabe(eingabe.verbrenner.verbrauch)} l × {formatEingabe(eingabe.verbrenner.preisLiter, 2)} € = {formatZahl(ergebnis.verbrenner.energieJe100km, 2)} € je 100 km.
              </li>
            </ul>
          </div>

          <div className="mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Ihr Vergleich bei anderer Fahrleistung</h2>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Rechner: Vergleich nach Fahrleistung">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400">
                    <th scope="col" className="py-2 pr-2 text-left font-medium">km im Jahr</th>
                    <th scope="col" className="py-2 px-2 text-right font-medium">E-Auto</th>
                    <th scope="col" className="py-2 px-2 text-right font-medium">{KRAFTSTOFF_TEXT[kraftstoff]}</th>
                    <th scope="col" className="py-2 pl-2 text-right font-medium">Günstiger</th>
                  </tr>
                </thead>
                <tbody>
                  {KM_STUFEN.map((k) => {
                    const r = berechneEautoVerbrenner({ ...eingabe, fahrleistungJahr: k })!;
                    return (
                      <tr key={k} className="border-b border-gray-100 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                        <th scope="row" className="py-2 pr-2 text-left font-normal whitespace-nowrap">{formatZahl(k)}</th>
                        <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">{eur(r.eauto.gesamt)}</td>
                        <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">{eur(r.verbrenner.gesamt)}</td>
                        <td className="py-2 pl-2 text-right">{r.vorteilEauto === 0 ? 'gleich' : `${r.vorteilEauto > 0 ? 'E-Auto' : 'Verbrenner'} um ${eur(Math.abs(r.vorteilEauto))}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
              Der Restwert bleibt hier gleich. In Wirklichkeit sinkt er bei beiden Autos, je mehr Sie fahren.
            </p>
          </div>

          {foerderung > 0 && jahreZahl !== null && jahreZahl * 12 < EAUTO_MINDESTHALTEDAUER_MONATE && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
              <p className="text-amber-800 dark:text-amber-300 text-sm">
                Wer die Förderung bekommt, muss das E-Auto mindestens {EAUTO_MINDESTHALTEDAUER_MONATE} Monate auf sich zugelassen lassen. Bei {jahrenText} Haltedauer dürfen Sie sie nicht einrechnen.
              </p>
            </div>
          )}
          {jahreZahl !== null && jahreZahl > 8 && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
              <p className="text-blue-800 dark:text-blue-300 text-sm">
                Die Steuerbefreiung für E-Autos endet spätestens am {STEUERFREI_BIS}. Fahren Sie länger, kommt ab {ELEKTRO_BEFREIUNG.maxBefreiungBis.getFullYear() + 1} eine Kfz-Steuer nach Gewicht dazu; der Rechner setzt sie nicht an.
              </p>
            </div>
          )}

          <CrossLink href="/auto/eauto-foerderung-rechner" emoji="🔌" text="Ihre E-Auto-Förderung genau berechnen" />
          <CrossLink href="/auto/wertverlust-auto-rechner" emoji="📉" text="Restwert und Wertverlust nach Jahren" />

          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-2">
            <p className="text-amber-800 dark:text-amber-300 text-xs">
              <strong>Hinweis:</strong> Schätzung mit Ihren Annahmen, ohne Zinsen und künftige Preisänderungen. Den größten Einfluss haben Kaufpreis und Restwert, und beide hängen vom Modell ab. Keine Finanzberatung.
            </p>
          </div>

          <div className="mt-4">
            <AiExplain
              rechnerName="E-Auto-oder-Verbrenner-Rechner"
              eingaben={{
                fahrleistungKmProJahr: eingabe.fahrleistungJahr,
                haltedauerJahre: eingabe.haltedauer,
                eautoKaufpreisEuro: eingabe.eauto.kaufpreis,
                eautoFoerderungEuro: foerderung,
                eautoWallboxEuro: eingabe.eauto.wallbox,
                eautoRestwertProzent: restE,
                eautoVerbrauchKwhJe100km: eingabe.eauto.verbrauch,
                strompreisMittelEuroJeKwh: Number(ergebnis.strompreisMittel.toFixed(4)),
                anteilZuHauseGeladenProzent: eingabe.eauto.anteilZuhause,
                verbrennerKraftstoff: KRAFTSTOFF_TEXT[kraftstoff],
                verbrennerKaufpreisEuro: eingabe.verbrenner.kaufpreis,
                verbrennerRestwertProzent: restV,
                verbrennerVerbrauchLiterJe100km: eingabe.verbrenner.verbrauch,
                spritpreisEuroJeLiter: eingabe.verbrenner.preisLiter,
              }}
              ergebnis={{
                guenstiger: vorteil === 0 ? 'beide gleich' : vorteil > 0 ? 'E-Auto' : 'Verbrenner',
                abstandEuro: Math.abs(vorteil),
                praktischGleichauf: gleichauf,
                eautoGesamtEuro: ergebnis.eauto.gesamt,
                eautoWertverlustEuro: ergebnis.eauto.wertverlust,
                eautoStromEuro: ergebnis.eauto.energie,
                verbrennerGesamtEuro: ergebnis.verbrenner.gesamt,
                verbrennerWertverlustEuro: ergebnis.verbrenner.wertverlust,
                verbrennerSpritEuro: ergebnis.verbrenner.energie,
                gleichstand: gleichstandText(ergebnis.gleichstand),
              }}
            />
          </div>

          <div className="mt-6">
            <ErgebnisAktionen
              ergebnisText={ergebnisSatz}
              seitenTitel="E-Auto-oder-Verbrenner-Rechner"
              pdfDaten={[
                {
                  titel: 'E-Auto oder Verbrenner',
                  zeilen: [
                    { label: 'Fahrleistung und Haltedauer', wert: `${formatZahl(eingabe.fahrleistungJahr)} km im Jahr, ${jahreText}` },
                    { label: 'E-Auto', wert: `${eur(eingabe.eauto.kaufpreis)}, ${formatEingabe(eingabe.eauto.verbrauch)} kWh/100 km, Restwert ${formatEingabe(restE)} %` },
                    { label: 'Förderung', wert: foerderung > 0 ? `${eur(foerderung)} (${KINDER_TEXT[kinder]})` : 'keine angesetzt' },
                    { label: KRAFTSTOFF_TEXT[kraftstoff], wert: `${eur(eingabe.verbrenner.kaufpreis)}, ${formatEingabe(eingabe.verbrenner.verbrauch)} l/100 km, Restwert ${formatEingabe(restV)} %` },
                    { label: 'Kosten E-Auto', wert: eur(ergebnis.eauto.gesamt) },
                    { label: `Kosten ${KRAFTSTOFF_TEXT[kraftstoff]}`, wert: eur(ergebnis.verbrenner.gesamt) },
                    { label: vorteil === 0 ? 'Unterschied' : `${sieger} ist günstiger um`, wert: eur(Math.abs(vorteil)), highlight: true },
                  ],
                },
              ]}
            />
          </div>

          <AffiliateBox programId="smava" context="autokredit" />
        </>
      )}
    </div>
  );
}
