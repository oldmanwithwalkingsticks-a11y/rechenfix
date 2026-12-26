'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { berechneRente } from '@/lib/berechnungen/rente';
import { RENTENWERT_AB_01_07_2026 } from '@/lib/berechnungen/rente';
import { BBG_RV_MONAT } from '@/lib/berechnungen/brutto-netto';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';

const RENTENEINTRITT_OPTIONEN = [
  { label: '63 (mit Abschlägen)', wert: 63 },
  { label: '65', wert: 65 },
  { label: '66', wert: 66 },
  { label: '67 (Regelaltersgrenze)', wert: 67 },
];

export default function RentenRechner() {
  const [alter, setAlter] = useState('35');
  const [renteneintritt, setRenteneintritt] = useState(67);
  const [monatsbrutto, setMonatsbrutto] = useState('3500');
  const [beitragsjahre, setBeitragsjahre] = useState('15');
  const [rentenpunkte, setRentenpunkte] = useState('');
  // W187: Startwert 0 statt 1,5 — die Steigerung zählt relativ zum Durchschnittsentgelt (siehe lib/berechnungen/rente.ts)
  const [gehaltssteigerung, setGehaltssteigerung] = useState('0');
  const [gewuenschtesNetto, setGewuenschtesNetto] = useState('2000');

  const nAlter = parseDeutscheZahl(alter);
  const nMonatsbrutto = parseDeutscheZahl(monatsbrutto);
  const nBeitragsjahre = parseDeutscheZahl(beitragsjahre);
  const nRentenpunkte = rentenpunkte.trim() ? parseDeutscheZahl(rentenpunkte) : null;
  const nGehaltssteigerung = parseDeutscheZahl(gehaltssteigerung);
  const nGewuenschtesNetto = parseDeutscheZahl(gewuenschtesNetto);

  const ergebnis = useMemo(
    () => berechneRente({
      alter: nAlter,
      renteneintrittsalter: renteneintritt,
      monatsbrutto: nMonatsbrutto,
      beitragsjahre: nBeitragsjahre,
      bekannteRentenpunkte: nRentenpunkte,
      gehaltssteigerung: nGehaltssteigerung,
      gewuenschtesNetto: nGewuenschtesNetto,
    }),
    [nAlter, renteneintritt, nMonatsbrutto, nBeitragsjahre, nRentenpunkte, nGehaltssteigerung, nGewuenschtesNetto],
  );

  const fmt = (n: number) => Math.round(n).toLocaleString('de-DE');
  const fmtDez = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fehlend = fehlendeFelder(
    ['Aktuelles Alter', alter, '>0'],
    ['Aktuelles Monatsbrutto', monatsbrutto, '>0'],
    ['Bisherige Beitragsjahre', beitragsjahre],
    ['Gewünschtes Netto-Einkommen im Alter', gewuenschtesNetto],
  );

  return (
    <div>
      {/* Alter & Renteneintritt */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="renten-aktuelles-alter" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aktuelles Alter</label>
          <NummerEingabe id="renten-aktuelles-alter" value={alter} onChange={setAlter} placeholder="z.B. 35" einheit="Jahre" />
        </div>
        <div>
          <label htmlFor="renten-select-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gewünschtes Renteneintrittsalter</label>
          <select id="renten-select-1"
            value={renteneintritt}
            onChange={e => setRenteneintritt(Number(e.target.value))}
            className="w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]"
          >
            {RENTENEINTRITT_OPTIONEN.map(o => (
              <option key={o.wert} value={o.wert}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Gehalt & Beitragsjahre */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="renten-aktuelles-monatsbrutto" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aktuelles Monatsbrutto</label>
          <NummerEingabe id="renten-aktuelles-monatsbrutto" value={monatsbrutto} onChange={setMonatsbrutto} placeholder="z.B. 3500" einheit="€" />
        </div>
        <div>
          <label htmlFor="renten-bisherige-beitragsjahre" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bisherige Beitragsjahre</label>
          <NummerEingabe id="renten-bisherige-beitragsjahre" value={beitragsjahre} onChange={setBeitragsjahre} placeholder="z.B. 15" einheit="Jahre" />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            Inkl. Ausbildung, Studium (wenn versichert), Kindererziehungszeiten.
          </p>
        </div>
      </div>

      {/* Rentenpunkte & Gehaltssteigerung */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="renten-bereits-gesammelte-rentenpunkte" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bereits gesammelte Rentenpunkte (optional)</label>
          <NummerEingabe id="renten-bereits-gesammelte-rentenpunkte" value={rentenpunkte} onChange={setRentenpunkte} placeholder="z.B. 12,5" einheit="EP" />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            Finden Sie auf Ihrer Renteninformation. Falls unbekannt, wird geschätzt.
          </p>
        </div>
        <div>
          <label htmlFor="renten-gehaltsentwicklung-ueber-dem" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gehaltsentwicklung über dem Lohndurchschnitt pro Jahr</label>
          <NummerEingabe id="renten-gehaltsentwicklung-ueber-dem" value={gehaltssteigerung} onChange={setGehaltssteigerung} placeholder="z.B. 1" einheit="%" />
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            0 % = Ihr Gehalt steigt wie die Löhne insgesamt. Alle Beträge in heutigen Werten.
          </p>
        </div>
      </div>

      {/* Gewünschtes Netto im Alter */}
      <div className="mb-6">
        <label htmlFor="renten-gewuenschtes-netto-einkommen-im" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gewünschtes Netto-Einkommen im Alter</label>
        <div className="w-full sm:w-1/2">
          <NummerEingabe id="renten-gewuenschtes-netto-einkommen-im" value={gewuenschtesNetto} onChange={setGewuenschtesNetto} placeholder="z.B. 2000" einheit="€/Monat" />
        </div>
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
          Für die Berechnung Ihrer Rentenlücke.
        </p>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {ergebnis && (
        <>
          {/* Brutto-Rente */}
          <div className="result-box mb-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
              <div>
                <p className="text-white/80 text-sm mb-1">Geschätzte Brutto-Monatsrente</p>
                <p className="text-5xl font-bold">{fmt(ergebnis.bruttoRente)} €</p>
                <p className="text-white/80 text-xs sm:text-sm mt-2">
                  = {fmtDez(ergebnis.gesamtRentenpunkte)} Rentenpunkte × {fmtDez(ergebnis.rentenwert)} €/Punkt
                  {ergebnis.abschlagProzent > 0 && <> (nach {fmtDez(ergebnis.abschlagProzent)} % Abschlag)</>}
                </p>
              </div>
              <div className="sm:text-right">
                <span
                  className="inline-block px-3 py-1 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                >
                  Netto: ca. {fmt(ergebnis.nettoRente)} €
                </span>
              </div>
            </div>
          </div>

          {/* BBG-Kappungs-Hinweis, nur wenn Brutto ueber BBG RV */}
          {nMonatsbrutto > BBG_RV_MONAT && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
              <p className="text-amber-800 dark:text-amber-300 text-sm">
                <strong>Hinweis:</strong> Ihr Bruttoeinkommen liegt über der Beitragsbemessungsgrenze Rentenversicherung (BBG 2026: {fmt(BBG_RV_MONAT)} €/Monat, {fmt(BBG_RV_MONAT * 12)} €/Jahr). Für die Rentenpunkte werden nur Einkommensanteile bis zur BBG berücksichtigt — Ihre maximal möglichen Entgeltpunkte sind daher bei <strong>1,9521 EP/Jahr</strong> gedeckelt.
              </p>
            </div>
          )}

          {/* Rentenpunkte-Übersicht */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Rentenpunkte-Übersicht</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Bereits erworben</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{fmtDez(ergebnis.bisherigeRentenpunkte)} Punkte</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Noch zu erwerben ({ergebnis.jahreBisRente} Jahre)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{fmtDez(ergebnis.zukuenftigeRentenpunkte)} Punkte</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-700 dark:text-gray-200 font-bold">Gesamte Rentenpunkte</span>
                <span className="font-bold text-primary-600 dark:text-primary-400">{fmtDez(ergebnis.gesamtRentenpunkte)} Punkte</span>
              </div>
            </div>

            {/* Balken: bisherige vs. zukünftige */}
            <div className="mt-4">
              <div className="flex h-5 rounded-full overflow-hidden">
                <div
                  className="bg-green-400 dark:bg-green-500 transition-all duration-500"
                  style={{ width: `${(ergebnis.bisherigeRentenpunkte / ergebnis.gesamtRentenpunkte) * 100}%` }}
                />
                <div
                  className="bg-blue-400 dark:bg-blue-500 transition-all duration-500"
                  style={{ width: `${(ergebnis.zukuenftigeRentenpunkte / ergebnis.gesamtRentenpunkte) * 100}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-400 dark:bg-green-500 inline-block" />
                  Bereits erworben
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-400 dark:bg-blue-500 inline-block" />
                  Noch zu erwerben
                </span>
              </div>
            </div>
          </div>

          {/* Renten-Details */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 mb-6">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-4">Renten-Berechnung</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Brutto-Rente (ohne Abschlag)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{fmt(ergebnis.bruttoRenteOhneAbschlag)} €/Monat</span>
              </div>
              {ergebnis.abschlagProzent > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-red-700 dark:text-red-300">Abschlag ({ergebnis.abschlagMonate} Monate × 0,3%)</span>
                  <span className="font-semibold text-red-700 dark:text-red-300">−{fmtDez(ergebnis.abschlagProzent)}%</span>
                </div>
              )}
              <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-700 dark:text-gray-200 font-bold">Brutto-Monatsrente</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{fmt(ergebnis.bruttoRente)} €</span>
              </div>
              <div className="flex justify-between text-sm">
                {/* W187: Besteuerungsanteil nach Rentenbeginn-Jahr (§ 22 EStG n. F.: 2026 84 %, bis 2058 100 %) */}
                <span className="text-gray-600 dark:text-gray-400">Steuerpflichtiger Anteil bei Rentenbeginn {ergebnis.rentenbeginnJahr}</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{fmtDez(ergebnis.steuerpflichtAnteil)}%</span>
              </div>
              {/* W187: vorher eine Zeile „Abzüge (Steuer + KV/PV, geschätzt)“ mit pauschal 10,85 % KV/PV */}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Kranken- und Pflegeversicherung ({fmtDez(ergebnis.kvPvSatzProzent)} %)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">−{fmt(ergebnis.kvPvMonat)} €</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Einkommensteuer (geschätzt)</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">−{fmt(ergebnis.steuerMonat)} €</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-700 dark:text-gray-200 font-bold">Geschätzte Netto-Monatsrente</span>
                <span className="font-bold text-green-700 dark:text-green-400">{fmt(ergebnis.nettoRente)} €</span>
              </div>
            </div>
            <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
              Aktueller Rentenwert: {fmtDez(ergebnis.rentenwert)} € | Durchschnittsentgelt: {fmt(ergebnis.durchschnittsentgelt)} €/Jahr
            </p>
            {/* W187: Annahmen der Netto-Schätzung (keine Kinder-Eingabe in der Komponente) */}
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
              Annahmen: gesetzlich krankenversichert mit Ø-Zusatzbeitrag, kinderlos (Pflegeversicherung 4,2 %; mit Kindern 3,6 %), alleinstehend, keine weiteren Einkünfte. Steuer nach Abzug von Werbungskosten- (102 €) und Sonderausgaben-Pauschbetrag (36 €) sowie der KV/PV-Beiträge.
            </p>
          </div>

          {/* Stichtag-Hinweis 01.07.2026 — verschwindet automatisch nach dem Switch */}
          {new Date() < new Date(2026, 6, 1) && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
              <p className="text-blue-800 dark:text-blue-300 text-sm">
                <span aria-hidden="true">📅</span>{' '}
                <strong>Ab 01.07.2026:</strong> Der Rentenwert steigt auf {fmtDez(RENTENWERT_AB_01_07_2026)} € (+4,24 %).
                Ihre geschätzte Brutto-Rente läge dann bei ca.{' '}
                <strong>{fmt(ergebnis.gesamtRentenpunkte * RENTENWERT_AB_01_07_2026 * (1 - ergebnis.abschlagProzent / 100))} €</strong>/Monat.
              </p>
              <p className="text-blue-800 dark:text-blue-300 text-xs mt-1">
                Quelle: Rentenanpassungsverordnung 2026 (BMAS 05.03.2026)
              </p>
            </div>
          )}

          {/* Rentenlücke */}
          <div className={`rounded-xl p-5 mb-6 border ${
            ergebnis.rentenluecke > 0
              ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30'
              : 'bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30'
          }`}>
            <h2 className={`font-bold mb-4 ${
              ergebnis.rentenluecke > 0
                ? 'text-red-800 dark:text-red-300'
                : 'text-green-800 dark:text-green-300'
            }`}>
              Rentenlücke
            </h2>

            {/* Balkendiagramm */}
            <div className="mb-4">
              {(() => {
                const maxWert = Math.max(ergebnis.gewuenschtesNetto, ergebnis.nettoRente);
                const renteBreite = maxWert > 0 ? (ergebnis.nettoRente / maxWert) * 100 : 0;
                const wunschBreite = maxWert > 0 ? (ergebnis.gewuenschtesNetto / maxWert) * 100 : 0;
                return (
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                        <span>Gewünschtes Netto</span>
                        <span className="font-semibold">{fmt(ergebnis.gewuenschtesNetto)} €</span>
                      </div>
                      <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                        <div className="bg-blue-400 dark:bg-blue-500 h-full rounded-full transition-all" style={{ width: `${wunschBreite}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                        <span>Geschätzte Netto-Rente</span>
                        <span className="font-semibold">{fmt(ergebnis.nettoRente)} €</span>
                      </div>
                      <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden relative">
                        <div className="bg-green-400 dark:bg-green-500 h-full rounded-full transition-all" style={{ width: `${renteBreite}%` }} />
                        {ergebnis.rentenluecke > 0 && (
                          <div
                            className="absolute top-0 bg-red-400/30 dark:bg-red-500/30 h-full transition-all"
                            style={{ left: `${renteBreite}%`, width: `${wunschBreite - renteBreite}%` }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="space-y-2">
              {ergebnis.rentenluecke > 0 ? (
                <>
                  <p className="text-sm font-bold text-red-800 dark:text-red-300">
                    Monatliche Lücke: {fmt(ergebnis.rentenluecke)} €
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-300">
                    Um die Lücke zu schließen, müssten Sie ab heute ca. <strong>{fmt(ergebnis.sparrateMonatlich)} €/Monat</strong> zusätzlich sparen.
                  </p>
                  <p className="text-xs text-red-800 dark:text-red-300">
                    (Annahme: 5% Rendite p.a., 20 Jahre Entnahmephase, benötigtes Kapital: ca. {fmt(ergebnis.benoetigtesKapital)} €)
                  </p>
                  <p className="mt-2 text-xs">
                    <Link href="/finanzen/etf-sparplanrechner" className="text-primary-600 dark:text-primary-400 underline font-medium">
                      ETF-Sparplan berechnen →
                    </Link>
                  </p>
                </>
              ) : (
                <p className="text-sm font-bold text-green-800 dark:text-green-300">
                  Keine Lücke — Ihre Rente reicht voraussichtlich aus.
                </p>
              )}
            </div>
          </div>

          <CrossLink href="/finanzen/etf-sparplanrechner" emoji="📈" text="Rentenlücke mit ETF-Sparplan schließen" />
          <CrossLink href="/finanzen/sparrechner" emoji="🏦" text="Klassischer Sparplan für die Rente" />

          {/* Hinweis */}
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-2">
            <p className="text-amber-800 dark:text-amber-300 text-xs">
              <strong>Hinweis:</strong> Dies ist eine vereinfachte Schätzung. Die tatsächliche Rente hängt von vielen Faktoren ab, u.a. der Rentenanpassung, Inflation und Ihrer individuellen Erwerbsbiografie. Ihre offizielle Renteninformation erhalten Sie jährlich von der Deutschen Rentenversicherung.
            </p>
          </div>

          {ergebnis.rentenluecke > 0 && (
            <AffiliateBox programId="verivox" context="rente" variant="compact" />
          )}

          <ErgebnisAktionen
            ergebnisText={`Rentenrechner: Brutto-Rente ca. ${fmt(ergebnis.bruttoRente)} €/Monat | Netto ca. ${fmt(ergebnis.nettoRente)} € | ${fmtDez(ergebnis.gesamtRentenpunkte)} Rentenpunkte | Rentenlücke: ${ergebnis.rentenluecke > 0 ? fmt(ergebnis.rentenluecke) + ' €' : 'keine'}`}
            seitenTitel="Rentenrechner"
            pdfDaten={[
              {
                titel: 'Gesetzliche Rente (Prognose)',
                zeilen: [
                  { label: 'Rentenpunkte gesamt', wert: `${fmtDez(ergebnis.gesamtRentenpunkte)} Punkte` },
                  { label: 'Aktueller Rentenwert', wert: `${fmtDez(ergebnis.rentenwert)} €/Punkt` },
                  { label: 'Brutto-Rente pro Monat', wert: `${fmt(ergebnis.bruttoRente)} €`, highlight: true },
                  { label: 'Netto-Rente (ca.)', wert: `${fmt(ergebnis.nettoRente)} €` },
                ],
              },
              {
                titel: 'Vorsorge-Analyse',
                zeilen: [
                  { label: 'Gewünschtes Netto', wert: `${fmt(ergebnis.gewuenschtesNetto)} €` },
                  { label: 'Rentenlücke pro Monat', wert: ergebnis.rentenluecke > 0 ? `${fmt(ergebnis.rentenluecke)} €` : 'keine' },
                  { label: 'Benötigtes Kapital', wert: `${fmt(ergebnis.benoetigtesKapital)} €` },
                  { label: 'Nötige Sparrate pro Monat', wert: `${fmt(ergebnis.sparrateMonatlich)} €` },
                ],
              },
            ]}
          />

          <AiExplain
            rechnerName="Rentenrechner"
            eingaben={{
              alter: nAlter,
              renteneintrittsalter: renteneintritt,
              monatsbrutto: nMonatsbrutto,
              beitragsjahre: nBeitragsjahre,
              bekannteRentenpunkte: nRentenpunkte ?? 'geschätzt',
              gehaltssteigerung: nGehaltssteigerung,
              gewuenschtesNetto: nGewuenschtesNetto,
            }}
            ergebnis={{
              bruttoRente: ergebnis.bruttoRente,
              nettoRente: ergebnis.nettoRente,
              // W187: Aufteilung der Abzüge und Annahme kinderlos
              kvPvMonat: ergebnis.kvPvMonat,
              kvPvSatzProzent: ergebnis.kvPvSatzProzent,
              steuerMonat: ergebnis.steuerMonat,
              besteuerungsanteilProzent: ergebnis.steuerpflichtAnteil,
              annahme: 'kinderlos, gesetzlich versichert, alleinstehend',
              gesamtRentenpunkte: ergebnis.gesamtRentenpunkte,
              abschlagProzent: ergebnis.abschlagProzent,
              rentenluecke: ergebnis.rentenluecke,
              sparrate: ergebnis.sparrateMonatlich,
            }}
          />
        </>
      )}
      </ErgebnisBereich>
    </div>
  );
}
