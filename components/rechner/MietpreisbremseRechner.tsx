'use client';

import { useState, useMemo } from 'react';
import { formatEingabe, parseDeutscheZahl } from '@/lib/zahlenformat';
import { berechneMietpreisbremse, type MietpreisbremseAusnahme } from '@/lib/berechnungen/mietpreisbremse';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';

const AUSNAHMEN: { key: MietpreisbremseAusnahme; label: string; text: string }[] = [
  { key: 'keine', label: 'Keine Ausnahme', text: 'Die Mietpreisbremse greift voll.' },
  { key: 'neubau', label: 'Neubau (Erstbezug nach 01.10.2014)', text: 'Wohnungen, die nach dem 01.10.2014 erstmals genutzt und vermietet wurden, sind von der Mietpreisbremse ausgenommen (§ 556f BGB).' },
  { key: 'modernisierung', label: 'Erste Vermietung nach umfassender Modernisierung', text: 'Bei der ersten Vermietung nach einer umfassenden Modernisierung (Investition ≥ 1/3 eines vergleichbaren Neubaus) gilt die Mietpreisbremse nicht (§ 556f BGB). Bei jeder weiteren Vermietung gilt sie wieder.' },
  { key: 'vormiete', label: 'Vormiete war bereits höher', text: 'Lag die Vormiete bereits über 110 % der Vergleichsmiete, darf der Vermieter sie weiter verlangen, aber nicht mehr (§ 556e BGB).' },
  { key: 'par549', label: 'Zimmer beim Vermieter, Kurzzeitmiete oder Wohnheim', text: 'Die Mietpreisbremse gilt nicht für überwiegend vom Vermieter möblierte Zimmer in seiner eigenen Wohnung, für Wohnraum zum vorübergehenden Gebrauch und für Studenten- und Jugendwohnheime (§ 549 Abs. 2 und 3 BGB). Eine möblierte Wohnung allein ist keine Ausnahme.' },
];

export default function MietpreisbremseRechner() {
  const [vergleichsmiete, setVergleichsmiete] = useState('10');
  const [aktuelleMiete, setAktuelleMiete] = useState('12');
  const [wohnflaeche, setWohnflaeche] = useState('65');
  const [giltBremse, setGiltBremse] = useState(true);
  const [ausnahme, setAusnahme] = useState<MietpreisbremseAusnahme>('keine');
  const [vormiete, setVormiete] = useState('11,50');

  const nVergleich = parseDeutscheZahl(vergleichsmiete);
  const nMiete = parseDeutscheZahl(aktuelleMiete);
  const nFlaeche = parseDeutscheZahl(wohnflaeche);
  const nVormiete = parseDeutscheZahl(vormiete);

  const ergebnis = useMemo(
    () =>
      berechneMietpreisbremse({
        vergleichsmiete: nVergleich,
        aktuelleMiete: nMiete,
        wohnflaeche: nFlaeche,
        giltBremse,
        ausnahme,
        vormiete: nVormiete,
      }),
    [nVergleich, nMiete, nFlaeche, giltBremse, ausnahme, nVormiete],
  );

  const fmt = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt0 = (n: number) =>
    n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  const zuHoch = ergebnis.greiftBremse && ergebnis.ueberhoehungMonat > 0;
  // Höhere Vormiete als Obergrenze (§ 556e Abs. 1 BGB); liegt sie unter 110 %, bleibt es bei 110 %.
  const vormieteZaehlt = ausnahme === 'vormiete' && ergebnis.maxProM2 === nVormiete;
  const grenzeName = vormieteZaehlt ? 'Vormiete' : '110 %';
  const aktAusnahme = AUSNAHMEN.find(a => a.key === ausnahme)!;
  // Ohne Bremse gibt es keine Höchstmiete: Aufschlüsselung, Kopiertext und KI-Angaben nennen dann nur den Grund.
  const grundOhneBremse = giltBremse ? aktAusnahme.label : 'am Ort gilt keine Mietpreisbremse';

  const fehlend = fehlendeFelder(
    ['Ortsübliche Vergleichsmiete', vergleichsmiete, '>0'],
    ['Ihre aktuelle Kaltmiete', aktuelleMiete, '>0'],
    ['Wohnfläche', wohnflaeche, '>0'],
    ausnahme === 'vormiete' && ['Miete des Vormieters', vormiete, '>0'],
  );

  return (
    <div>
      {/* Vergleichsmiete */}
      <div className="mb-5">
        <label htmlFor="mietpreisbremse-ortsuebliche-vergleichsmiete" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ortsübliche Vergleichsmiete</label>
        <NummerEingabe id="mietpreisbremse-ortsuebliche-vergleichsmiete" value={vergleichsmiete} onChange={setVergleichsmiete} placeholder="10" einheit="€/m² kalt" />
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Finden Sie im Mietspiegel Ihrer Stadt (oft kostenlos online).</p>
      </div>

      {/* Aktuelle Miete */}
      <div className="mb-5">
        <label htmlFor="mietpreisbremse-ihre-aktuelle-kaltmiete" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ihre aktuelle Kaltmiete</label>
        <NummerEingabe id="mietpreisbremse-ihre-aktuelle-kaltmiete" value={aktuelleMiete} onChange={setAktuelleMiete} placeholder="12" einheit="€/m²" />
      </div>

      {/* Wohnfläche */}
      <div className="mb-5">
        <label htmlFor="mietpreisbremse-wohnflaeche" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Wohnfläche</label>
        <NummerEingabe id="mietpreisbremse-wohnflaeche" value={wohnflaeche} onChange={setWohnflaeche} placeholder="65" einheit="m²" />
      </div>

      {/* Gilt Bremse */}
      <div className="mb-5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Mietpreisbremse gilt am Ort?</label>
        <div className="flex flex-col sm:flex-row gap-2">
          {[
            { val: true, label: 'Ja (angespannter Wohnungsmarkt)' },
            { val: false, label: 'Nein / Unsicher' },
          ].map(opt => (
            <button type="button" aria-pressed={giltBremse === opt.val}
              key={String(opt.val)}
              onClick={() => setGiltBremse(opt.val)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all min-h-[48px] ${
                giltBremse === opt.val
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Gilt in den meisten Großstädten und Ballungsräumen — Liste auf der Website Ihres Bundeslandes.</p>
      </div>

      {/* Ausnahme */}
      <div className="mb-6">
        <label htmlFor="mietpreisbremse-select-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Ausnahme?</label>
        <select id="mietpreisbremse-select-1"
          value={ausnahme}
          onChange={e => setAusnahme(e.target.value as MietpreisbremseAusnahme)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 min-h-[48px] text-sm"
        >
          {AUSNAHMEN.map(a => (
            <option key={a.key} value={a.key}>{a.label}</option>
          ))}
        </select>
        {ausnahme === 'vormiete' && (
          <div className="mt-4">
            <label htmlFor="mietpreisbremse-vormiete" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Miete des Vormieters</label>
            <NummerEingabe id="mietpreisbremse-vormiete" value={vormiete} onChange={setVormiete} placeholder="11,50" einheit="€/m² kalt" />
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Der Vermieter muss sie Ihnen vor Vertragsschluss nennen. Erhöhungen aus dem letzten Jahr des alten Mietverhältnisses und Mietminderungen zählen nicht mit (§ 556e Abs. 1 BGB).</p>
          </div>
        )}
      </div>

      <ErgebnisBereich fehlend={fehlend}>
      {/* Ergebnis */}
      {!ergebnis.greiftBremse ? (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-5 mb-6">
          <h2 className="font-bold text-amber-800 dark:text-amber-300 mb-1">Mietpreisbremse greift nicht</h2>
          <p className="text-amber-800 dark:text-amber-300 text-sm">{giltBremse ? aktAusnahme.text : 'An Ihrem Ort gilt die Mietpreisbremse nach Angabe nicht. Die Miete ist dort grundsätzlich frei verhandelbar. Liegt sie mehr als 20 % über den üblichen Entgelten und nutzt der Vermieter ein geringes Angebot aus, ist das eine Ordnungswidrigkeit (Mietpreisüberhöhung, § 5 WiStG). Mietwucher ist strafbar (§ 291 StGB).'}</p>
        </div>
      ) : zuHoch ? (
        <div className="result-box mb-6" style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}>
          <p className="text-white/90 text-sm mb-1">Ihre Miete ist zu hoch um</p>
          <p className="text-5xl font-bold">{fmt(ergebnis.ueberhoehungMonat)} €/Monat</p>
          <p className="text-white/90 text-sm mt-1">
            Jährliche Überzahlung: <strong>{fmt0(ergebnis.ueberhoehungJahr)} €</strong>
          </p>
        </div>
      ) : (
        <div className="result-box mb-6" style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}>
          <p className="text-white/90 text-sm mb-1">Gute Nachricht</p>
          <p className="text-3xl md:text-4xl font-bold">Ihre Miete ist zulässig.</p>
          <p className="text-white/90 text-sm mt-2">{vormieteZaehlt ? 'Sie liegt nicht über der höheren Vormiete, die hier die Grenze ist.' : 'Sie liegen innerhalb der 110 %-Grenze der Mietpreisbremse.'}</p>
        </div>
      )}

      {/* Aufschlüsselung */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 mb-6">
        <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Aufschlüsselung</h2>
        <table className="w-full text-sm">
          <tbody>
            <tr className="text-gray-600 dark:text-gray-400">
              <td className="py-2">Ortsübliche Vergleichsmiete</td>
              <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(nVergleich)} €/m²</td>
            </tr>
            {ergebnis.greiftBremse && (
              <>
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">Max. zulässige Miete ({grenzeName})</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.maxProM2)} €/m²</td>
                </tr>
                <tr className="text-gray-600 dark:text-gray-400">
                  <td className="py-2">Max. Kaltmiete/Monat ({formatEingabe(nFlaeche)} m²)</td>
                  <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.maxMonat)} €</td>
                </tr>
              </>
            )}
            <tr className="text-gray-600 dark:text-gray-400">
              <td className="py-2">Ihre aktuelle Kaltmiete/Monat</td>
              <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200 tabular-nums">{fmt(ergebnis.istMonat)} €</td>
            </tr>
            <tr className="border-t-2 border-primary-200 dark:border-primary-500/40 font-bold">
              {ergebnis.greiftBremse ? (
                <>
                  <td className="py-2 text-primary-700 dark:text-primary-300">Differenz / Monat</td>
                  <td className={`py-2 text-right tabular-nums ${zuHoch ? 'text-red-700 dark:text-red-300' : 'text-green-700 dark:text-green-400'}`}>
                    {zuHoch ? '+' : ''}{fmt(ergebnis.ueberhoehungMonat)} €
                  </td>
                </>
              ) : (
                <>
                  <td className="py-2 text-primary-700 dark:text-primary-300">Grenze der Mietpreisbremse</td>
                  <td className="py-2 text-right text-gray-800 dark:text-gray-200">gilt hier nicht</td>
                </>
              )}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Hinweis Rüge */}
      {zuHoch && (
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-6">
          <p className="font-semibold text-blue-800 dark:text-blue-300 text-sm mb-1">So gehen Sie vor</p>
          <p className="text-blue-800 dark:text-blue-300 text-sm">
            Sie müssen den Vermieter <strong>in Textform rügen</strong> (am besten nachweisbar, etwa per Einschreiben). Rügen Sie <strong>innerhalb von 30 Monaten nach Mietbeginn</strong> und läuft der Vertrag noch, können Sie die Differenz <strong>seit Mietbeginn</strong> zurückverlangen; bei einer späteren Rüge oder nach dem Auszug nur für die Zeit nach Zugang der Rüge (§ 556g Abs. 2 BGB, Mietverträge ab 1. April 2020). Eine qualifizierte Rüge nennt den konkreten Verstoß gegen § 556d BGB und die Höhe der geforderten Rückzahlung.
          </p>
        </div>
      )}

      <CrossLink href="/wohnen/mietrechner" emoji="🏠" text="Mietrechner: Warm- und Kaltmiete, Nebenkosten inkl." />
      <CrossLink href="/wohnen/indexmiete-rechner" emoji="📊" text="Indexmiete-Rechner: Zulässige Erhöhung prüfen" />
      <CrossLink href="/wohnen/nebenkosten-rechner" emoji="💡" text="Nebenkosten-Rechner: Was darf der Vermieter umlegen?" />

      <ErgebnisAktionen
        ergebnisText={
          !ergebnis.greiftBremse
            ? `Mietpreisbremse greift nicht: ${grundOhneBremse}`
            : zuHoch
              ? `Mietpreisbremse: Ihre Miete ist ${fmt(ergebnis.ueberhoehungMonat)} €/Monat zu hoch (${fmt0(ergebnis.ueberhoehungJahr)} €/Jahr). Max. zulässig: ${fmt(ergebnis.maxProM2)} €/m²`
              : `Mietpreisbremse: Miete ist zulässig (${fmt(nMiete)} €/m² ≤ ${fmt(ergebnis.maxProM2)} €/m²)`
        }
        seitenTitel="Mietpreisbremse-Rechner"
      />

      <AiExplain
        rechnerName="Mietpreisbremse-Rechner"
        eingaben={{
          vergleichsmieteEuroProM2: fmt(nVergleich),
          aktuelleMieteEuroProM2: fmt(nMiete),
          wohnflaecheM2: formatEingabe(nFlaeche),
          mietpreisbremseGilt: giltBremse ? 'Ja' : 'Nein',
          ausnahme: aktAusnahme.label,
          ...(ausnahme === 'vormiete' ? { vormieteEuroProM2: fmt(nVormiete) } : {}),
        }}
        ergebnis={{
          bremseGreift: ergebnis.greiftBremse ? 'Ja' : `Nein: ${grundOhneBremse}`,
          aktuellMonatEuro: fmt(ergebnis.istMonat),
          ...(ergebnis.greiftBremse
            ? {
                maxZulaessigEuroProM2: fmt(ergebnis.maxProM2),
                maxMietMonatEuro: fmt(ergebnis.maxMonat),
                ueberhoehungMonatEuro: fmt(ergebnis.ueberhoehungMonat),
                ueberhoehungJahrEuro: fmt0(ergebnis.ueberhoehungJahr),
              }
            : {}),
        }}
      />
      </ErgebnisBereich>
    </div>
  );
}
