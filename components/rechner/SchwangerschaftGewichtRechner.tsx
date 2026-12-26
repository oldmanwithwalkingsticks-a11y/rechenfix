'use client';

import { useState, useMemo } from 'react';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import { bmiKategorien } from '@/lib/berechnungen/bmi';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

/**
 * Grobe BMI-Kategorie für die IOM-2009-Gewichtsempfehlung. Die IOM-Tabelle
 * unterscheidet nicht nach Adipositas-Grad (alle Adipös → gleiche Empfehlung
 * 5-9 kg Zunahme), daher fusionieren wir Adipositas I/II/III aus `bmiKategorien`
 * zu einer einzigen Stufe.
 */
type BmiKat = 'unter' | 'normal' | 'ueber' | 'adipos';

const GESAMT_EINLING: Record<BmiKat, [number, number]> = {
  unter: [12.5, 18.0],
  normal: [11.5, 16.0],
  ueber: [7.0, 11.5],
  adipos: [5.0, 9.0],
};

// W187: vorher unter [22, 28], normal [17, 25], ueber [14, 23], adipos [11, 19].
// IOM 2009 nennt für Zwillinge nur vorläufige Werte in lb (normal 37–54, übergewichtig 31–50,
// adipös 25–42 lb = 16,8–24,5 / 14,1–22,7 / 11,3–19,1 kg) und für Untergewicht KEINE Empfehlung
// (zu wenig Daten) → null, die Komponente zeigt dann einen Hinweis statt einer Spanne.
const GESAMT_ZWILLING: Record<BmiKat, [number, number] | null> = {
  unter: null,
  normal: [16.8, 24.5],
  ueber: [14.1, 22.7],
  adipos: [11.3, 19.1],
};

// kg/Woche im 2.+3. Trimester
const PRO_WOCHE: Record<BmiKat, [number, number]> = {
  unter: [0.44, 0.58],
  normal: [0.35, 0.50],
  ueber: [0.23, 0.33],
  adipos: [0.17, 0.27],
};

/**
 * Mapping: WHO-Kategorien aus `bmi.ts` → grobe IOM-Kategorie. Die Schwellen
 * (18,5 / 25 / 30 / 35 / 40) stammen damit zentral aus `bmiKategorien` und
 * driften nicht gegen die BMI-Haupt-Lib.
 */
function getKat(bmi: number): BmiKat {
  const k = bmiKategorien.find((cat) => bmi >= cat.min && bmi < cat.max);
  if (!k) return 'adipos'; // über dem letzten Kategorie-Bereich
  if (k.label === 'Untergewicht') return 'unter';
  if (k.label === 'Normalgewicht') return 'normal';
  if (k.label === 'Übergewicht') return 'ueber';
  return 'adipos'; // alle Adipositas-Grade (I/II/III) fusionieren
}

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });

export default function SchwangerschaftGewichtRechner() {
  const [vorGewicht, setVorGewicht] = useState('65');
  const [aktGewicht, setAktGewicht] = useState('72');
  const [groesse, setGroesse] = useState('168');
  const [ssw, setSsw] = useState('20');
  const [zwillinge, setZwillinge] = useState(false);

  const ergebnis = useMemo(() => {
    const vor = parseDeutscheZahl(vorGewicht) || 0;
    const akt = parseDeutscheZahl(aktGewicht) || 0;
    const gr = parseDeutscheZahl(groesse) || 0;
    const w = Math.max(1, Math.min(42, parseDeutscheZahl(ssw) || 0));

    const bmi = gr > 0 ? vor / ((gr / 100) ** 2) : 0;
    const kat = getKat(bmi);
    const katLabel: Record<BmiKat, string> = {
      unter: 'Untergewicht',
      normal: 'Normalgewicht',
      ueber: 'Übergewicht',
      adipos: 'Adipositas',
    };

    const gesamtRange = zwillinge ? GESAMT_ZWILLING[kat] : GESAMT_EINLING[kat];
    const proWocheRange = PRO_WOCHE[kat];

    // Erwartete Zunahme bis aktueller SSW (Mitte der Range)
    let erwartetUnten = 0;
    let erwartetOben = 0;
    if (w <= 12) {
      const faktor = w / 12;
      erwartetUnten = 0.5 * faktor;
      erwartetOben = 2.0 * faktor;
    } else {
      const wochenAb13 = w - 12;
      erwartetUnten = 0.5 + wochenAb13 * proWocheRange[0];
      erwartetOben = 2.0 + wochenAb13 * proWocheRange[1];
    }

    const aktuelleZunahme = akt - vor;
    const erwartetMitte = (erwartetUnten + erwartetOben) / 2;
    const differenz = aktuelleZunahme - erwartetMitte;

    let status: 'im' | 'ueber' | 'unter';
    if (aktuelleZunahme >= erwartetUnten && aktuelleZunahme <= erwartetOben) status = 'im';
    else if (aktuelleZunahme > erwartetOben) status = 'ueber';
    else status = 'unter';

    return {
      bmi,
      kat,
      katLabel: katLabel[kat],
      gesamtRange,
      proWocheRange,
      aktuelleZunahme,
      erwartetUnten,
      erwartetOben,
      erwartetMitte,
      differenz,
      status,
    };
  }, [vorGewicht, aktGewicht, groesse, ssw, zwillinge]);

  const statusColor = ergebnis.status === 'im' ? 'green' : 'yellow';
  const statusText = ergebnis.status === 'im'
    ? 'Im empfohlenen Bereich'
    : ergebnis.status === 'ueber'
      ? 'Über dem empfohlenen Bereich'
      : 'Unter dem empfohlenen Bereich';

  const fehlend = fehlendeFelder(
    ['Gewicht vor der Schwangerschaft', vorGewicht, '>0'],
    ['Aktuelles Gewicht', aktGewicht, '>0'],
    ['Körpergröße', groesse, '>0'],
    ['Aktuelle SSW', ssw, '>0'],
  );

  return (
    <div>
      <div className="space-y-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
        <div>
          <label htmlFor="schwangerschaft-gewicht-gewicht-vor-der-schwangerschaft" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Gewicht vor der Schwangerschaft</label>
          <NummerEingabe id="schwangerschaft-gewicht-gewicht-vor-der-schwangerschaft" value={vorGewicht} onChange={setVorGewicht} einheit="kg" />
        </div>
        <div>
          <label htmlFor="schwangerschaft-gewicht-aktuelles-gewicht" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Aktuelles Gewicht</label>
          <NummerEingabe id="schwangerschaft-gewicht-aktuelles-gewicht" value={aktGewicht} onChange={setAktGewicht} einheit="kg" />
        </div>
        <div>
          <label htmlFor="schwangerschaft-gewicht-koerpergroesse" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Körpergröße</label>
          <NummerEingabe id="schwangerschaft-gewicht-koerpergroesse" value={groesse} onChange={setGroesse} einheit="cm" />
        </div>
        <div>
          <label htmlFor="schwangerschaft-gewicht-aktuelle-ssw" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Aktuelle SSW</label>
          <NummerEingabe id="schwangerschaft-gewicht-aktuelle-ssw" value={ssw} onChange={setSsw} einheit="SSW" />
        </div>
        <div>
          <RadioToggleGroup
            name="schwanger-mehrling"
            legend="Einling oder Zwillinge?"
            options={[
              { value: 'nein', label: 'Einling' },
              { value: 'ja', label: 'Zwillinge' },
            ]}
            value={zwillinge ? 'ja' : 'nein'}
            onChange={(v) => setZwillinge(v === 'ja')}
          />
        </div>
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      <div className="result-box mb-6">
        <p className="text-white/80 text-sm mb-1">Sie haben bisher zugenommen</p>
        <p className="text-5xl font-bold">{fmt(ergebnis.aktuelleZunahme)} kg</p>
        <div className="mt-3">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusColor === 'green' ? 'bg-green-700' : 'bg-yellow-700'} text-white`}>
            {statusText}
          </span>
        </div>
        <p className="text-white/80 text-sm mt-3">
          BMI vor SS: <strong>{fmt(ergebnis.bmi, 1)}</strong> ({ergebnis.katLabel})
        </p>
      </div>

      {/* Empfehlungen */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Empfehlung (IOM-Richtlinien)</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Empfohlene Gesamtzunahme{zwillinge && ergebnis.gesamtRange ? ' (Zwillinge, vorläufig)' : ''}</span>
            <span className="font-medium">{ergebnis.gesamtRange ? `${fmt(ergebnis.gesamtRange[0])} – ${fmt(ergebnis.gesamtRange[1])} kg` : 'keine IOM-Empfehlung'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Erwartet bis SSW {ssw}</span>
            <span className="font-medium">{fmt(ergebnis.erwartetUnten)} – {fmt(ergebnis.erwartetOben)} kg</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Pro Woche (2.+3. Trimester)</span>
            <span className="font-medium">{fmt(ergebnis.proWocheRange[0], 2)} – {fmt(ergebnis.proWocheRange[1], 2)} kg</span>
          </div>
        </div>
      </div>

      {/* W187: Hinweis für Zwillinge — vorher Spanne 22–28 kg bei Untergewicht als „IOM-Empfehlung“ */}
      {zwillinge && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-4">
          <p className="text-sm text-amber-800 dark:text-amber-300">
            {ergebnis.gesamtRange
              ? 'Für Zwillinge nennt das IOM (2009) nur vorläufige Gesamtwerte und keine Wochenraten — die Werte „Erwartet bis SSW“ und „Pro Woche“ gelten für Einlinge. Bitte die Entwicklung mit Ärztin, Arzt oder Hebamme besprechen.'
              : 'Für Zwillingsschwangerschaften bei Untergewicht gibt das IOM (2009) mangels Daten keine Empfehlung zur Gesamtzunahme. Bitte die angestrebte Zunahme ärztlich abklären; die Werte „Erwartet bis SSW“ und „Pro Woche“ gelten für Einlinge.'}
          </p>
        </div>
      )}

      {/* Verteilung */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3 text-sm">Verteilung der Gewichtszunahme</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {[
            ['Baby', '≈ 3,3 kg'],
            ['Plazenta', '≈ 0,7 kg'],
            ['Fruchtwasser', '≈ 0,9 kg'],
            ['Gebärmutter', '≈ 1,0 kg'],
            ['Brustgewebe', '≈ 0,5 kg'],
            ['Blutvolumen', '≈ 1,5 kg'],
            ['Wasser', '≈ 1,5 kg'],
            ['Fettreserven', '≈ 3,0 kg'],
          ].map(([l, v]) => (
            <div key={l} className="flex justify-between border-b border-gray-100 dark:border-gray-700 py-1">
              <span className="text-gray-600 dark:text-gray-400">{l}</span>
              <span className="font-medium">{v}</span>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-gray-600 dark:text-gray-400 mb-6">
        ⚠️ Die Empfehlungen basieren auf den IOM-Richtlinien. Jede Schwangerschaft ist individuell — sprechen Sie Abweichungen mit Ihrer Hebamme oder Ihrem Arzt ab.
      </p>

      <CrossLink href="/gesundheit/ssw-rechner" emoji="🤰" text="SSW berechnen" />
      <CrossLink href="/gesundheit/geburtstermin-rechner" emoji="📅" text="Geburtstermin berechnen" />
      <CrossLink href="/gesundheit/bmi-rechner" emoji="⚖️" text="BMI berechnen" />

      <ErgebnisAktionen
        ergebnisText={`Schwangerschafts-Gewichtszunahme: ${fmt(ergebnis.aktuelleZunahme)} kg bei SSW ${ssw} (Empfohlen gesamt: ${ergebnis.gesamtRange ? `${fmt(ergebnis.gesamtRange[0])}–${fmt(ergebnis.gesamtRange[1])} kg` : 'keine IOM-Empfehlung für Zwillinge bei Untergewicht, ärztlich abklären'})`}
        seitenTitel="Gewichtszunahme-Rechner (Schwangerschaft)"
      />

      <AiExplain
        rechnerName="Gewichtszunahme-Rechner (Schwangerschaft)"
        eingaben={{
          'Gewicht vor SS': `${vorGewicht} kg`,
          'Aktuelles Gewicht': `${aktGewicht} kg`,
          'Größe': `${groesse} cm`,
          'SSW': ssw,
          'Mehrlinge': zwillinge ? 'Zwillinge' : 'Einling',
        }}
        ergebnis={{
          'BMI vor SS': `${fmt(ergebnis.bmi, 1)} (${ergebnis.katLabel})`,
          'Aktuelle Zunahme': `${fmt(ergebnis.aktuelleZunahme)} kg`,
          'Empfohlene Gesamtzunahme': ergebnis.gesamtRange ? `${fmt(ergebnis.gesamtRange[0])}–${fmt(ergebnis.gesamtRange[1])} kg${zwillinge ? ' (Zwillinge, vorläufig)' : ''}` : 'keine IOM-Empfehlung (Zwillinge, Untergewicht) – ärztlich abklären',
          'Status': statusText,
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
