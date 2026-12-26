'use client';

import { useState, useMemo } from 'react';
import { berechneSteuererstattung, STEUERERMAESSIGUNG_35A, STEUERERSTATTUNG_DURCHSCHNITT } from '@/lib/berechnungen/steuererstattung';
import { PENDLERPAUSCHALE_MAX_OHNE_AUTO } from '@/lib/berechnungen/pendlerpauschale';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';

const STEUERKLASSEN = [
  { value: 1, label: 'Steuerklasse I' },
  { value: 2, label: 'Steuerklasse II' },
  { value: 3, label: 'Steuerklasse III' },
  { value: 4, label: 'Steuerklasse IV' },
  { value: 5, label: 'Steuerklasse V' },
  { value: 6, label: 'Steuerklasse VI' },
];

const euro = (n: number) => `${Math.round(n).toLocaleString('de-DE')} €`;

export default function SteuererstattungRechner() {
  const [brutto, setBrutto] = useState('40000');
  const [steuerklasse, setSteuerklasse] = useState(1);
  const [entfernung, setEntfernung] = useState('15');
  const [arbeitstage, setArbeitstage] = useState('220');
  const [homeofficeTage, setHomeofficeTage] = useState('50');
  const [beruflicheAusgaben, setBeruflicheAusgaben] = useState('0');
  const [gewerkschaftsbeitrag, setGewerkschaftsbeitrag] = useState('0');
  const [kirchensteuer, setKirchensteuer] = useState(false);
  const [haushaltsnaheDL, setHaushaltsnaheDL] = useState('0');
  const [handwerker, setHandwerker] = useState('0');
  const [spenden, setSpenden] = useState('0');

  const ergebnis = useMemo(() => {
    const b = parseDeutscheZahl(brutto);
    if (b <= 0) return null;
    return berechneSteuererstattung({
      jahresbrutto: b,
      steuerklasse,
      entfernungKm: parseDeutscheZahl(entfernung),
      arbeitstage: parseDeutscheZahl(arbeitstage),
      homeofficeTage: parseDeutscheZahl(homeofficeTage),
      beruflicheAusgaben: parseDeutscheZahl(beruflicheAusgaben),
      gewerkschaftsbeitrag: parseDeutscheZahl(gewerkschaftsbeitrag),
      kirchensteuer,
      haushaltsnaheDL: parseDeutscheZahl(haushaltsnaheDL),
      handwerker: parseDeutscheZahl(handwerker),
      spenden: parseDeutscheZahl(spenden),
    });
  }, [brutto, steuerklasse, entfernung, arbeitstage, homeofficeTage, beruflicheAusgaben, gewerkschaftsbeitrag, kirchensteuer, haushaltsnaheDL, handwerker, spenden]);

  const fmt = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fehlend = fehlendeFelder(
    ['Jahresbruttoeinkommen', brutto, '>0'],
    ['Entfernung Wohnung–Arbeit', entfernung],
    ['Arbeitstage pro Jahr', arbeitstage],
    ['Homeoffice-Tage', homeofficeTage],
  );

  return (
    <div>
      {/* Eingabefelder */}
      <div className="space-y-4 mb-6">
        {/* Brutto + Steuerklasse */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="steuererstattung-jahresbruttoeinkommen" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Jahresbruttoeinkommen
            </label>
            <NummerEingabe id="steuererstattung-jahresbruttoeinkommen" value={brutto} onChange={setBrutto} einheit="€" placeholder="z.B. 40.000" />
          </div>
          <div>
            <label htmlFor="steuererstattung-select-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Steuerklasse
            </label>
            <select id="steuererstattung-select-1"
              value={steuerklasse}
              onChange={e => setSteuerklasse(Number(e.target.value))}
              className="input-field"
            >
              {STEUERKLASSEN.map(sk => (
                <option key={sk.value} value={sk.value}>{sk.label}</option>
              ))}
            </select>
          </div>
        </div>

        <CrossLink href="/finanzen/brutto-netto-rechner" emoji="💶" text="Nettolohn aus Ihrem Brutto berechnen" />

        {/* Pendler + Arbeitstage */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="steuererstattung-entfernung-wohnung-arbeit" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Entfernung Wohnung–Arbeit (einfach)
            </label>
            <NummerEingabe id="steuererstattung-entfernung-wohnung-arbeit" value={entfernung} onChange={setEntfernung} einheit="km" placeholder="z.B. 25" />
          </div>
          <div>
            <label htmlFor="steuererstattung-arbeitstage-pro-jahr" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {/* W187: vorher „Arbeitstage pro Jahr“ — Homeoffice-Tage wurden zusätzlich als Pendeltage gezählt */}
              Arbeitstage pro Jahr (gesamt)
            </label>
            <NummerEingabe id="steuererstattung-arbeitstage-pro-jahr" value={arbeitstage} onChange={setArbeitstage} placeholder="220" />
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">inklusive Homeoffice-Tage</p>
          </div>
        </div>

        {/* Homeoffice + Berufsausgaben */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="steuererstattung-davon-homeoffice-tage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              davon Homeoffice-Tage
            </label>
            <NummerEingabe id="steuererstattung-davon-homeoffice-tage" value={homeofficeTage} onChange={setHomeofficeTage} placeholder="0" />
            {/* W187: Hinweis auf Pendeltage = Arbeitstage − Homeoffice-Tage und den Sonderfall § 4 Abs. 5 S. 1 Nr. 6c S. 2 EStG */}
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Tage ohne Fahrt zur Arbeitsstätte: 6 €/Tag, max. 1.260 €/Jahr. Für diese Tage entfällt die Pendlerpauschale. Ausnahme: Steht dauerhaft kein anderer Arbeitsplatz zur Verfügung (z. B. Lehrkräfte), gibt es die 6 € auch an Tagen mit Fahrt; das bildet der Rechner nicht ab.</p>
          </div>
          <div>
            <label htmlFor="steuererstattung-berufsbedingte-ausgaben" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Berufsbedingte Ausgaben
            </label>
            <NummerEingabe id="steuererstattung-berufsbedingte-ausgaben" value={beruflicheAusgaben} onChange={setBeruflicheAusgaben} einheit="€" placeholder="0" />
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Fachliteratur, Fortbildung, Arbeitsmittel</p>
          </div>
        </div>

        {/* Gewerkschaft + Spenden */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="steuererstattung-gewerkschaftsbeitrag" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Gewerkschaftsbeitrag
            </label>
            <NummerEingabe id="steuererstattung-gewerkschaftsbeitrag" value={gewerkschaftsbeitrag} onChange={setGewerkschaftsbeitrag} einheit="€" placeholder="0" />
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Jahresbeitrag. Zählt seit 2026 zusätzlich zum Pauschbetrag.</p>
          </div>
          <div>
            <label htmlFor="steuererstattung-spenden" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Spenden
            </label>
            <NummerEingabe id="steuererstattung-spenden" value={spenden} onChange={setSpenden} einheit="€" placeholder="0" />
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Es zählen höchstens 20 % des Gesamtbetrags der Einkünfte.</p>
          </div>
        </div>

        {/* Kirchensteuer Toggle */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={kirchensteuer}
            aria-label="Kirchensteuer zahlen"
            onClick={() => setKirchensteuer(!kirchensteuer)}
            className={`relative w-12 h-7 rounded-full transition-colors duration-200 ${
              kirchensteuer ? 'bg-green-500' : 'bg-red-400'
            }`}
          >
            <span className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform duration-200 ${
              kirchensteuer ? 'translate-x-5' : 'translate-x-0'
            }`} />
          </button>
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Kirchensteuer zahlen
          </span>
        </div>

        {/* Haushaltsnahe Dienstleistungen + Handwerker (§ 35a EStG): getrennte Höchstbeträge */}
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="steuererstattung-haushaltsnahe-dienstleistungen" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Haushaltsnahe Dienstleistungen
              </label>
              <NummerEingabe id="steuererstattung-haushaltsnahe-dienstleistungen" value={haushaltsnaheDL} onChange={setHaushaltsnaheDL} einheit="€" placeholder="0" />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">z. B. Reinigungsfirma, Gartenpflege, Umzug. Bringt höchstens {euro(STEUERERMAESSIGUNG_35A.dienstleistungMax)} im Jahr.</p>
            </div>
            <div>
              <label htmlFor="steuererstattung-handwerker" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Handwerkerleistungen
              </label>
              <NummerEingabe id="steuererstattung-handwerker" value={handwerker} onChange={setHandwerker} einheit="€" placeholder="0" />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">z. B. Maler, Heizungswartung, Schornsteinfeger. Bringt höchstens {euro(STEUERERMAESSIGUNG_35A.handwerkerMax)} im Jahr.</p>
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
            Tragen Sie nur Arbeits-, Fahrt- und Maschinenkosten ein, kein Material. Sie brauchen eine Rechnung und müssen überweisen, bar bezahlt zählt nicht. Für einen Minijob im eigenen Haushalt gibt es höchstens {euro(STEUERERMAESSIGUNG_35A.minijobMax)}.
          </p>
        </div>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {ergebnis && (
        <>
          {/* Hauptergebnis */}
          <div className="result-box mb-4">
            <p className="text-white/70 text-sm mb-1">Geschätzte Steuererstattung</p>
            <p className="text-5xl font-bold">
              {ergebnis.geschaetzteErstattung > 0 ? `ca. ${fmt(ergebnis.geschaetzteErstattung)}` : '0,00'} <span className="text-2xl">€</span>
            </p>
            <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/20">
              <div className="text-center">
                <p className="text-white/60 text-xs mb-1">Werbungskosten</p>
                <p className="text-lg font-bold">{fmt(ergebnis.werbungskostenGesamt)} €</p>
              </div>
              <div className="text-center">
                <p className="text-white/60 text-xs mb-1">Über Pauschbetrag</p>
                <p className="text-lg font-bold">{fmt(ergebnis.werbungskostenUeberPauschbetrag)} €</p>
              </div>
              <div className="text-center">
                <p className="text-white/60 text-xs mb-1">Grenzsteuersatz</p>
                <p className="text-lg font-bold">{(ergebnis.grenzsteuersatz * 100).toFixed(0)} %</p>
              </div>
            </div>
            {/* W187: vorher Grenzsatz aus dem Brutto; jetzt aus dem geschätzten zvE */}
            <p className="text-white/60 text-xs mt-3">
              Geschätztes zu versteuerndes Einkommen: {Math.round(ergebnis.zvEGeschaetzt).toLocaleString('de-DE')} € (Brutto abzüglich Pauschbeträge und Vorsorgepauschale)
            </p>
          </div>

          {parseDeutscheZahl(homeofficeTage) > parseDeutscheZahl(arbeitstage) && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                Die Homeoffice-Tage sind mehr als die Arbeitstage insgesamt. Der Rechner setzt dann keine Pendeltage an.
              </p>
            </div>
          )}

          {ergebnis.pendlerpauschale > PENDLERPAUSCHALE_MAX_OHNE_AUTO && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                <strong>Ohne eigenes Auto weniger:</strong> Mehr als {euro(PENDLERPAUSCHALE_MAX_OHNE_AUTO)} Pendlerpauschale im Jahr gibt es nur für Fahrten mit dem eigenen oder einem überlassenen Auto. Der Rechner setzt hier den vollen Betrag an.
              </p>
            </div>
          )}

          {parseDeutscheZahl(spenden) > ergebnis.spendenHoechstbetrag && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                <strong>Spendengrenze erreicht:</strong> In einem Jahr zählen Spenden bis 20 % des Gesamtbetrags der Einkünfte, hier geschätzt {euro(ergebnis.spendenHoechstbetrag)}. Der Rest geht nicht verloren, das Finanzamt überträgt ihn in die folgenden Jahre.
              </p>
            </div>
          )}

          {/* Steuerklasse-Hinweis */}
          {steuerklasse === 3 && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                <strong>Steuerklasse III:</strong> In dieser Steuerklasse zahlen Sie monatlich bereits weniger Lohnsteuer dank Ehegattensplitting. Dadurch ist Ihr Grenzsteuersatz niedriger — jede absetzbare Ausgabe bringt daher etwas weniger Erstattung. Dafür haben Sie über das Jahr verteilt aber deutlich mehr Netto. {/* W187: Annahme genannt */}Der Rechner nimmt an, dass Ihr Partner kein eigenes Einkommen hat.
              </p>
            </div>
          )}
          {steuerklasse === 5 && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                {/* W187: vorher „Dadurch ist Ihr Grenzsteuersatz höher“ — in der Veranlagung gilt der gemeinsame Splittingtarif */}
                <strong>Steuerklasse V:</strong> In der Steuererklärung zählt der gemeinsame Splittingtarif beider Partner. Der Rechner nimmt an, dass Ihr Partner in Steuerklasse III 60 % des gemeinsamen Einkommens verdient. Verdient er mehr, sind Steuersatz und Erstattung höher, verdient er weniger, niedriger. Bei III/V kommt es trotz Werbungskosten häufig zu einer Nachzahlung.
              </p>
            </div>
          )}
          {steuerklasse === 6 && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                {/* W187: Annahme zum Hauptjob genannt */}
                <strong>Steuerklasse VI:</strong> Diese Steuerklasse gilt für Zweit- und Nebenjobs. In der Steuererklärung werden Haupt- und Nebenjob zusammen besteuert. Der Rechner nimmt an, dass der Hauptjob gerade den Grundfreibetrag ausschöpft; bei höherem Hauptjob-Einkommen sind Steuersatz und Erstattung höher.
              </p>
            </div>
          )}

          {/* Motivations-Text */}
          {ergebnis.geschaetzteErstattung > 0 && (
            <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-green-700 dark:text-green-400">
                <strong>Gut zu wissen:</strong> Wer für {STEUERERSTATTUNG_DURCHSCHNITT.steuerjahr} eine Erstattung bekam, erhielt im Schnitt {STEUERERSTATTUNG_DURCHSCHNITT.erstattung.toLocaleString('de-DE')} € vom Finanzamt zurück. Ihre geschätzte Erstattung liegt bei <strong>{fmt(ergebnis.geschaetzteErstattung)} €</strong>.
                {ergebnis.geschaetzteErstattung > STEUERERSTATTUNG_DURCHSCHNITT.erstattung
                  ? ' Das ist mehr als der Durchschnitt.'
                  : ' Eine Steuererklärung lohnt sich in den meisten Fällen.'}
              </p>
            </div>
          )}

          {ergebnis.geschaetzteErstattung === 0 && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                {ergebnis.einkommensteuerVorher <= 0 ? (
                  <><strong>Keine Einkommensteuer:</strong> Bei diesem Einkommen fällt laut Schätzung keine Einkommensteuer an, weitere Ausgaben bringen deshalb nichts. Hat Ihr Arbeitgeber trotzdem Lohnsteuer einbehalten, etwa weil Sie nur einen Teil des Jahres gearbeitet haben, bekommen Sie sie mit der Steuererklärung zurück.</>
                ) : (
                  <><strong>Tipp:</strong> Mit Ihren aktuellen Angaben liegen Ihre Werbungskosten nicht über dem Pauschbetrag von 1.230 €. Prüfen Sie, ob Sie weitere absetzbare Ausgaben haben (z.B. Arbeitsmittel, Fortbildungen, Umzugskosten).</>
                )}
              </p>
            </div>
          )}

          {/* Aufschlüsselung */}
          {ergebnis.posten.length > 0 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden mb-4">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aufschlüsselung der geschätzten Erstattung</p>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {ergebnis.posten.map(p => (
                  <div key={p.label} className="flex justify-between items-center px-4 py-3">
                    <div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">{p.label}</span>
                      {p.info && <p className="text-xs text-gray-600 dark:text-gray-400">{p.info}</p>}
                    </div>
                    <span className="font-medium text-sm text-green-700 dark:text-green-400">+{fmt(p.betrag)} €</span>
                  </div>
                ))}
                <div className="flex justify-between px-4 py-3 font-bold bg-primary-50/50 dark:bg-primary-500/5">
                  <span className="text-gray-800 dark:text-gray-100">Geschätzte Erstattung</span>
                  <span className="text-primary-600 dark:text-primary-400">ca. {fmt(ergebnis.geschaetzteErstattung)} €</span>
                </div>
              </div>
            </div>
          )}

          {/* Werbungskosten-Details */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden mb-4">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Ihre Werbungskosten im Detail</p>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {ergebnis.pendlerpauschale > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Pendlerpauschale ({ergebnis.pendeltage.toLocaleString('de-DE')} Pendeltage)</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(ergebnis.pendlerpauschale)} €</span>
                </div>
              )}
              {ergebnis.homeofficePauschale > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Homeoffice-Pauschale</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(ergebnis.homeofficePauschale)} €</span>
                </div>
              )}
              {parseDeutscheZahl(beruflicheAusgaben) > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Berufsbedingte Ausgaben</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(parseDeutscheZahl(beruflicheAusgaben))} €</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-3 text-sm">
                <span className="text-gray-600 dark:text-gray-400">Summe Werbungskosten</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(ergebnis.werbungskostenGesamt)} €</span>
              </div>
              <div className="flex justify-between px-4 py-3 text-sm">
                <span className="text-gray-600 dark:text-gray-400">./. Arbeitnehmer-Pauschbetrag</span>
                <span className="font-medium text-gray-800 dark:text-gray-200">−1.230,00 €</span>
              </div>
              <div className="flex justify-between px-4 py-3 text-sm font-bold bg-primary-50/50 dark:bg-primary-500/5">
                <span className="text-gray-800 dark:text-gray-100">Absetzbar über Pauschbetrag</span>
                <span className="text-primary-600 dark:text-primary-400">{fmt(ergebnis.werbungskostenUeberPauschbetrag)} €</span>
              </div>
              {parseDeutscheZahl(gewerkschaftsbeitrag) > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Gewerkschaftsbeitrag, zusätzlich absetzbar</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{fmt(parseDeutscheZahl(gewerkschaftsbeitrag))} €</span>
                </div>
              )}
            </div>
          </div>

          {/* Hinweis */}
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              {/* W187: vorher „hängt ab von … Vorsorgeaufwendungen …“ — die stecken jetzt pauschal im geschätzten zvE */}
              <strong>Hinweis:</strong> Vereinfachte Schätzung der Einkommensteuer-Ersparnis 2026, ohne Solidaritätszuschlag und Kirchensteuer. Das zu versteuernde Einkommen schätzt der Rechner aus dem Brutto (gesetzlich versichert, kinderlos, in Steuerklasse II mit einem Kind). Die tatsächliche Erstattung hängt von weiteren Faktoren ab (andere Einkünfte, tatsächliche Vorsorgeaufwendungen, Kinderfreibeträge, außergewöhnliche Belastungen, einbehaltene Lohnsteuer). Für eine exakte Berechnung nutzen Sie eine Steuersoftware oder einen Steuerberater.
            </p>
          </div>

          <CrossLink href="/finanzen/splitting-rechner" emoji="💑" text="Verheiratet? Splitting-Vorteil berechnen" />

          <ErgebnisAktionen
            ergebnisText={`Geschätzte Steuererstattung: ca. ${fmt(ergebnis.geschaetzteErstattung)} € (Werbungskosten: ${fmt(ergebnis.werbungskostenGesamt)} €, Grenzsteuersatz: ${(ergebnis.grenzsteuersatz * 100).toFixed(0)}%)`}
            seitenTitel="Steuererstattungs-Rechner"
            pdfDaten={[
              {
                titel: 'Steuererstattung (Schätzung)',
                zeilen: [
                  { label: 'Geschätzte Erstattung', wert: `${fmt(ergebnis.geschaetzteErstattung)} €`, highlight: true },
                  { label: 'Werbungskosten gesamt', wert: `${fmt(ergebnis.werbungskostenGesamt)} €` },
                  { label: 'über Pauschbetrag hinaus', wert: `${fmt(ergebnis.werbungskostenUeberPauschbetrag)} €` },
                  { label: 'Pendlerpauschale', wert: `${fmt(ergebnis.pendlerpauschale)} €` },
                  { label: 'Homeoffice-Pauschale', wert: `${fmt(ergebnis.homeofficePauschale)} €` },
                  ...ergebnis.posten.map(p => ({ label: `Ersparnis: ${p.label}`, wert: `${fmt(p.betrag)} €` })),
                  { label: 'Grenzsteuersatz', wert: `${(ergebnis.grenzsteuersatz * 100).toFixed(0)} %` },
                ],
              },
            ]}
          />

          <AiExplain
            rechnerName="Steuererstattungs-Rechner"
            eingaben={{
              jahresbruttoEuro: parseDeutscheZahl(brutto),
              steuerklasse,
              entfernungKm: parseDeutscheZahl(entfernung),
              arbeitstage: parseDeutscheZahl(arbeitstage),
              homeofficeTage: parseDeutscheZahl(homeofficeTage),
              beruflicheAusgabenEuro: parseDeutscheZahl(beruflicheAusgaben),
              gewerkschaftsbeitragEuro: parseDeutscheZahl(gewerkschaftsbeitrag),
              kirchensteuer,
              haushaltsnaheDLEuro: parseDeutscheZahl(haushaltsnaheDL),
              handwerkerleistungenEuro: parseDeutscheZahl(handwerker),
              spendenEuro: parseDeutscheZahl(spenden),
            }}
            ergebnis={{
              geschaetzteErstattungEuro: ergebnis.geschaetzteErstattung,
              werbungskostenGesamtEuro: ergebnis.werbungskostenGesamt,
              grenzsteuersatzProzent: ergebnis.grenzsteuersatz * 100,
              // W187: zvE-Schätzung und Pendeltage für die KI-Erklärung
              zvEGeschaetztEuro: Math.round(ergebnis.zvEGeschaetzt),
              pendeltage: ergebnis.pendeltage,
              // Ersparnis je Posten mit der Regel dahinter, damit die Erklärung keine eigenen Höchstbeträge nennt
              ersparnisJePosten: ergebnis.posten.map(p => `${p.label}: ${fmt(p.betrag)} € (${p.info})`),
            }}
          />
        </>
      )}
      </ErgebnisBereich>
    </div>
  );
}
