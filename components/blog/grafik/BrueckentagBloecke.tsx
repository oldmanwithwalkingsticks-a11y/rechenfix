/**
 * BrueckentagBloecke — Blogartikel 22 (Warum Brückentage keinen einzigen Urlaubstag sparen)
 *
 * Die drei Brückentag-Blöcke 2027 aus der Übersicht eines Reiseportals (1. bis 10. Januar,
 * 20. März bis 4. April, 1. bis 23. Mai), jeder Tag einsortiert: Urlaubstag, Feiertag auf
 * Montag bis Freitag oder Wochenendtag. Darunter die Summe.
 *
 * Daten: nicht getippt, sondern beim Rendern gezählt — Wochentag je Tag aus dem Datum,
 * Feiertage aus getFeiertage(2027, 'by') (lib/berechnungen/feiertage.ts; Bayern, weil der
 * Januar-Block Heilige Drei Könige braucht). Urlaubstag = Montag bis Freitag ohne Feiertag.
 * Ergebnis: 10 = 4 + 2 + 4, 16 = 8 + 2 + 6, 23 = 13 + 2 + 8, zusammen 49 = 25 + 6 + 18.
 *
 * Geometrie: Beschriftung links ab x = 24 (längste „20. März bis 4. April“, Größe 12,
 * endet rechnerisch bei x = 163), Balken ab x = 176 mit 8,8 px je Tag (49 Tage enden bei
 * x = 607), Gesamtzahl 8 px rechts vom Balken (längste „49 Tage“ endet bei x = 663).
 * Zahlen in den Segmenten nur ab zwei Tagen Breite (17,6 px). Legende y = 300, Fußtexte
 * y = 352 und 370 in viewBox 680 × 380. Paarweise geprüft (Chromium-Bbox), kein Überlauf.
 *
 * Server-Komponente, statisch. Dark Mode über <style> mit .dark-Selektor.
 */
import { getFeiertage } from '@/lib/berechnungen/feiertage';

const JAHR = 2027;
const BLOECKE = [
  { name: '1. bis 10. Januar', von: new Date(JAHR, 0, 1), bis: new Date(JAHR, 0, 10) },
  { name: '20. März bis 4. April', von: new Date(JAHR, 2, 20), bis: new Date(JAHR, 3, 4) },
  { name: '1. bis 23. Mai', von: new Date(JAHR, 4, 1), bis: new Date(JAHR, 4, 23) },
];

const FEIERTAGE = new Set(getFeiertage(JAHR, 'by').map((f) => f.datum.toDateString()));

function zaehle(von: Date, bis: Date) {
  let urlaub = 0;
  let feiertag = 0;
  let wochenende = 0;
  for (const d = new Date(von); d <= bis; d.setDate(d.getDate() + 1)) {
    const wt = d.getDay();
    if (wt === 0 || wt === 6) wochenende++;
    else if (FEIERTAGE.has(d.toDateString())) feiertag++;
    else urlaub++;
  }
  return { urlaub, feiertag, wochenende, tage: urlaub + feiertag + wochenende };
}

const ZEILEN = BLOECKE.map((b) => ({ name: b.name, ...zaehle(b.von, b.bis) }));
const SUMME = ZEILEN.reduce(
  (s, z) => ({ urlaub: s.urlaub + z.urlaub, feiertag: s.feiertag + z.feiertag, wochenende: s.wochenende + z.wochenende, tage: s.tage + z.tage }),
  { urlaub: 0, feiertag: 0, wochenende: 0, tage: 0 },
);
const ALLE = [...ZEILEN, { name: 'Zusammen', ...SUMME }];

const X0 = 176;
const PX_TAG = 8.8;
const Y0 = 96;
const ZEILE = 46;
const HOEHE = 26;
const TEILE = [
  { schluessel: 'urlaub', klasse: 'bb-urlaub', text: 'bb-t-urlaub', name: 'Urlaubstage' },
  { schluessel: 'feiertag', klasse: 'bb-feier', text: 'bb-t-feier', name: 'Feiertage Mo–Fr' },
  { schluessel: 'wochenende', klasse: 'bb-we', text: 'bb-t-we', name: 'Wochenendtage' },
] as const;

export default function BrueckentagBloecke() {
  const anderer = SUMME.feiertag + SUMME.wochenende;
  return (
    <figure className="my-8">
      <svg width="100%" viewBox="0 0 680 380" role="img" xmlns="http://www.w3.org/2000/svg" className="rounded-xl text-gray-900 dark:text-gray-100">
        <style>{`
          .bb-urlaub { fill: #185FA5; }
          .bb-feier { fill: #5DCAA5; }
          .bb-we { fill: #D1D5DB; }
          .bb-t-urlaub { fill: #FFFFFF; }
          .bb-t-feier { fill: #04342C; }
          .bb-t-we { fill: #374151; }
          .bb-fuge { stroke: #FFFFFF; }
          .dark .bb-urlaub { fill: #85B7EB; }
          .dark .bb-feier { fill: #0F6E56; }
          .dark .bb-we { fill: #4B5563; }
          .dark .bb-t-urlaub { fill: #0C2340; }
          .dark .bb-t-feier { fill: #FFFFFF; }
          .dark .bb-t-we { fill: #F3F4F6; }
          .dark .bb-fuge { stroke: #111827; }
        `}</style>
        <title>{`Woraus die Brückentag-Blöcke ${JAHR} bestehen`}</title>
        <desc>
          {ALLE.map((z) => `${z.name}: ${z.tage} Tage, davon ${z.urlaub} Urlaubstage, ${z.feiertag} Feiertage auf Montag bis Freitag und ${z.wochenende} Wochenendtage.`).join(' ')}
          {` Von ${SUMME.tage} freien Tagen sind ${SUMME.urlaub} Urlaub; die übrigen ${anderer} wären auch ohne Urlaub frei.`}
        </desc>

        <text x="24" y="34" fontSize="17" fontWeight="500" fill="currentColor">{`Woraus ${SUMME.tage} freie Tage bestehen`}</text>
        <text x="24" y="54" fontSize="12" fill="#9ca3af">{`Die drei Brückentag-Blöcke ${JAHR} eines Reiseportals, gerechnet für Bayern`}</text>

        {ALLE.map((z, i) => {
          const y = Y0 + ZEILE * i + (i === ALLE.length - 1 ? 14 : 0);
          let x = X0;
          return (
            <g key={z.name}>
              <text x="24" y={y + HOEHE / 2 + 4} fontSize="12" fontWeight={i === ALLE.length - 1 ? 700 : 500} fill="currentColor">{z.name}</text>
              {TEILE.map((t) => {
                const n = z[t.schluessel];
                const breite = n * PX_TAG;
                const xa = x;
                x += breite;
                return (
                  <g key={t.schluessel}>
                    <rect x={xa} y={y} width={breite} height={HOEHE} className={`${t.klasse} bb-fuge`} strokeWidth="1" />
                    {n >= 2 && (
                      <text x={xa + breite / 2} y={y + HOEHE / 2 + 4} fontSize="11" fontWeight="600" textAnchor="middle" className={t.text}>{n}</text>
                    )}
                  </g>
                );
              })}
              <text x={x + 8} y={y + HOEHE / 2 + 4} fontSize="12" fontWeight="700" fill="currentColor">{`${z.tage} Tage`}</text>
            </g>
          );
        })}
        <line x1="24" y1={Y0 + ZEILE * 3 - 4} x2={X0 + SUMME.tage * PX_TAG} y2={Y0 + ZEILE * 3 - 4} stroke="#9ca3af" strokeWidth="1" />

        {TEILE.map((t, i) => (
          <g key={t.schluessel}>
            <rect x={X0 + i * 150} y="292" width="12" height="12" rx="2" className={t.klasse} />
            <text x={X0 + i * 150 + 18} y="302" fontSize="12" fill="currentColor">{t.name}</text>
          </g>
        ))}

        <line x1="24" y1="330" x2="656" y2="330" stroke="#d1d5db" strokeWidth="1" />
        <text x="24" y="350" fontSize="12" fill="#9ca3af">{`${SUMME.urlaub} der ${SUMME.tage} Tage sind Urlaub. Die übrigen ${anderer} hätte man auch ohne Urlaub frei gehabt.`}</text>
        <text x="24" y="368" fontSize="12" fill="#9ca3af">Urlaubstag: Montag bis Freitag ohne Feiertag. Heilige Drei Könige zählt nur in BW, BY und ST.</text>
      </svg>
      <figcaption className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        {`Jeder Urlaubstag bringt genau einen freien Tag. Von ${SUMME.tage} Tagen am Stück sind ${SUMME.urlaub} Urlaub, ${SUMME.feiertag} Feiertage und ${SUMME.wochenende} Wochenendtage.`}
      </figcaption>
    </figure>
  );
}
