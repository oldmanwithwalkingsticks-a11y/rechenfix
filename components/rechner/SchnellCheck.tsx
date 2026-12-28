'use client';

import { useState, useMemo, useCallback } from 'react';
import { BBG_KV_MONAT, SV_RECHENSTAND } from '@/lib/berechnungen/brutto-netto';
import { JAEG_2026_JAHR, JAEG_2026_MONAT } from '@/lib/berechnungen/sv-parameter';
import { MINDESTLOHN, getMinijobGrenzeMonat, mindestlohnMonatVollzeit, unterMindestlohnBeiVollzeit } from '@/lib/berechnungen/mindestlohn';

interface SchnellCheckProps {
  brutto: number;
  steuerklasse: number;
  kirchensteuer: boolean;
  kirchensteuersatz: number;
  kirchensteuerBetrag: number;
  /** Der Rechner zieht den Zuschlag für Kinderlose ab (aus dem Ergebnis, nicht aus den Kinderfreibeträgen). */
  kinderlosenzuschlag: boolean;
  /** Privat kranken- und pflegeversichert, auch Beamte. */
  privat: boolean;
  /** Für Beamte gilt der Mindestlohn nicht. */
  beamte: boolean;
}

interface Tipp {
  id: string;
  text: string;
}

export default function SchnellCheck({
  brutto,
  steuerklasse,
  kirchensteuer,
  kirchensteuersatz,
  kirchensteuerBetrag,
  kinderlosenzuschlag,
  privat,
  beamte,
}: SchnellCheckProps) {
  const [geschlossen, setGeschlossen] = useState<Set<string>>(new Set());

  const schliessen = useCallback((id: string) => {
    setGeschlossen(prev => new Set(prev).add(id));
  }, []);

  const alleTipps = useMemo<Tipp[]>(() => {
    const tipps: Tipp[] = [];

    // W196: Mindestlohn zuerst — sichtbar sind höchstens zwei Tipps, und ein Lohn unter dem Mindestlohn
    // wiegt schwerer als jeder Spartipp (vorher stand er an letzter Stelle und fiel z. B. bei Kirchensteuer
    // und PV-Zuschlag weg). Schwelle Mindestlohn × 40 × 52 ÷ 12 = 2.409,33 € statt × 160 − 20 = 2.204 €.
    // Im Minijob-Bereich kein Hinweis: Dort wäre eine 40-Stunden-Woche ohnehin unzulässig.
    if (!beamte && brutto > getMinijobGrenzeMonat(SV_RECHENSTAND) && unterMindestlohnBeiVollzeit(brutto, MINDESTLOHN)) {
      const zwei = (x: number) => x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      tipps.push({
        id: 'mindestlohn',
        text: `Bei einer 40-Stunden-Woche läge dieses Gehalt unter dem gesetzlichen Mindestlohn: ${zwei(MINDESTLOHN)} € × 40 × 52 ÷ 12 = ${zwei(mindestlohnMonatVollzeit(MINDESTLOHN))} € im Monat. Arbeiten Sie Vollzeit, prüfen Sie Ihren Arbeitsvertrag.`,
      });
    }

    // Kirchensteuer aktiviert → konkreten Betrag anzeigen
    if (kirchensteuer && brutto > 0 && kirchensteuerBetrag > 0) {
      const betrag = kirchensteuerBetrag.toLocaleString('de-DE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      tipps.push({
        id: 'kirchensteuer',
        text: `Kirchensteuer (${kirchensteuersatz} %): ${betrag} € im Monat. Sie zählt in der Steuererklärung als Sonderausgabe, einen Teil bekommen Sie so zurück.`,
      });
    }

    // Steuerklasse 5: hohe Abzüge im Monat, Jahressteuer bei jeder Kombination gleich
    if (steuerklasse === 5) {
      tipps.push({
        id: 'sk5',
        text: 'In Steuerklasse 5 fehlt der Grundfreibetrag, deshalb sind die Abzüge im Monat hoch. Mit 4/4 verteilt sich die Steuer anders auf Sie beide; die Steuer für das ganze Jahr bleibt gleich.',
      });
    }

    // Steuerklasse 6 → Hinweis auf höchste Abzüge
    if (steuerklasse === 6) {
      tipps.push({
        id: 'sk6',
        text: 'Steuerklasse 6 gilt für den Zweitjob und hat die höchsten Abzüge — kein Grundfreibetrag.',
      });
    }

    // Brutto über der Beitragsbemessungsgrenze der Kranken- und Pflegeversicherung, nur für gesetzlich Versicherte. Eine private
    // Versicherung kommt erst über der Versicherungspflichtgrenze in Frage (§ 6 Abs. 1 Nr. 1 und Abs. 6 SGB V).
    if (!privat && brutto > BBG_KV_MONAT) {
      const grenze = BBG_KV_MONAT.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      tipps.push({
        id: 'kvgrenze',
        text: `Ihr Gehalt liegt über der Beitragsbemessungsgrenze der Kranken- und Pflegeversicherung (${grenze} €). Auf den Teil darüber zahlen Sie dort keine Beiträge.${brutto > JAEG_2026_MONAT ? ` Über ${JAEG_2026_JAHR.toLocaleString('de-DE')} € im Jahr dürfen Sie auch in eine private Krankenversicherung wechseln.` : ''}`,
      });
    }

    // Zuschlag für Kinderlose, wenn der Rechner ihn abzieht (im Minijob und bei privat Versicherten nicht)
    if (kinderlosenzuschlag) {
      tipps.push({
        id: 'pvzuschlag',
        text: 'Ohne Kinder zahlen Sie ab 23 Jahren einen Zuschlag von 0,6 % zur Pflegeversicherung. Eltern zahlen ihn nicht, auch nicht mit erwachsenen Kindern. Trifft das zu, wählen Sie oben „Nur Kinder ab 25“.',
      });
    }

    // Brutto unter 2100 → Wohngeld-Hinweis, nicht beim Zweitjob
    if (steuerklasse !== 6 && brutto > 0 && brutto < 2100) {
      tipps.push({
        id: 'wohngeld',
        text: 'Bei diesem Gehalt besteht möglicherweise Anspruch auf Wohngeld. Das hängt von Haushalt, Miete und Wohnort ab. Prüfen Sie dies bei Ihrer Gemeinde.',
      });
    }

    return tipps;
  }, [brutto, steuerklasse, kirchensteuer, kirchensteuersatz, kirchensteuerBetrag, kinderlosenzuschlag, privat, beamte]);

  // Nur nicht-geschlossene Tipps, maximal 2
  const sichtbareTipps = alleTipps
    .filter(t => !geschlossen.has(t.id))
    .slice(0, 2);

  if (sichtbareTipps.length === 0) return null;

  return (
    <div className="space-y-2 mb-5 no-print">
      {sichtbareTipps.map(tipp => (
        <div
          key={tipp.id}
          className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-700/30 rounded-xl px-4 py-3 animate-in fade-in duration-300"
        >
          <span className="text-base shrink-0 mt-0.5">💡</span>
          <p className="flex-1 text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
            {tipp.text}
          </p>
          <button
            onClick={() => schliessen(tipp.id)}
            className="shrink-0 mt-0.5 p-0.5 rounded-lg text-amber-400 dark:text-amber-500 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-800/30 transition-colors"
            aria-label="Tipp schließen"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
