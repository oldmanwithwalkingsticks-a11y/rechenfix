/**
 * FeiertageAmWochenende — Blogartikel 22 (Warum Brückentage keinen einzigen Urlaubstag sparen)
 *
 * Wie viele der neun bundesweiten Feiertage in jedem Jahr von 1991 bis 2050 auf Samstag
 * oder Sonntag fallen. Vier ist das Maximum; diese Jahre sind koralle und beschriftet.
 * 1991 ist das erste volle Jahr mit dem 3. Oktober als Feiertag.
 *
 * Daten: nicht getippt, sondern beim Rendern berechnet — 9 minus
 * anzahlBundesweiterFeiertageMoBisFr(jahr) aus lib/berechnungen/feiertage.ts. Ergebnis:
 * vier am Wochenende 1993, 1999, 2004, 2010, 2021, 2027, 2032, 2038, 2049; keiner in 23 der
 * 60 Jahre, zuletzt 2024 und 2025.
 *
 * Geometrie: 60 Säulen zu 10 px ab x = 56 (8 px breit), 0 bis 4 Feiertage auf y = 300 bis
 * 140 (40 px je Feiertag). Jahreszahlen der Vier-Jahre 6 px über der Säule, Größe 10,
 * je 22 px breit, mindestens 50 px Abstand (fünf Jahre). Achse links bis x = 48,
 * Zehnjahresmarken y = 318. Fußtexte y = 364 und 382 in viewBox 680 × 392.
 * Paarweise geprüft (Chromium-Bbox), kein Überlauf.
 *
 * Server-Komponente, statisch. Dark Mode über <style> mit .dark-Selektor.
 */
import { anzahlBundesweiterFeiertageMoBisFr } from '@/lib/berechnungen/feiertage';

const VON = 1991;
const BIS = 2050;
const ARTIKEL_JAHR = 2027;
const JAHRE = Array.from({ length: BIS - VON + 1 }, (_, i) => VON + i);
const WOCHENENDE = JAHRE.map((j) => 9 - anzahlBundesweiterFeiertageMoBisFr(j));
const MAX = Math.max(...WOCHENENDE);

const X0 = 56;
const SPALTE = 10;
const BREITE = 8;
const PY0 = 300;
const JE = 40;
const py = (n: number) => PY0 - n * JE;
const xs = (i: number) => X0 + SPALTE * i;

export default function FeiertageAmWochenende() {
  const schlimmste = JAHRE.filter((_, i) => WOCHENENDE[i] === MAX);
  const keiner = JAHRE.filter((_, i) => WOCHENENDE[i] === 0);
  return (
    <figure className="my-8">
      <svg width="100%" viewBox="0 0 680 392" role="img" xmlns="http://www.w3.org/2000/svg" className="rounded-xl text-gray-900 dark:text-gray-100">
        <style>{`
          .fw-n { fill: #9FC3E7; }
          .fw-max { fill: #993C1D; }
          .fw-t-coral { fill: #993C1D; }
          .fw-gitter { stroke: #E5E7EB; }
          .dark .fw-n { fill: #2C5480; }
          .dark .fw-max { fill: #F0997B; }
          .dark .fw-t-coral { fill: #F0997B; }
          .dark .fw-gitter { stroke: #374151; }
        `}</style>
        <title>{`Bundesweite Feiertage am Wochenende, ${VON} bis ${BIS}`}</title>
        <desc>
          {JAHRE.map((j, i) => `${j}: ${WOCHENENDE[i]}`).join(', ')}
          {`. Höchstens ${MAX} der neun bundesweiten Feiertage können aufs Wochenende fallen, das war oder ist ${schlimmste.join(', ')} so. In ${keiner.length} der ${JAHRE.length} Jahre liegen alle neun auf Werktagen.`}
        </desc>

        <text x="24" y="34" fontSize="17" fontWeight="500" fill="currentColor">Bundesweite Feiertage am Wochenende</text>
        <text x="24" y="54" fontSize="12" fill="#9ca3af">{`Von neun Feiertagen fallen so viele auf Samstag oder Sonntag, ${VON} bis ${BIS}`}</text>

        {[0, 1, 2, 3, 4].map((n) => (
          <g key={n}>
            <line x1={X0 - 6} y1={py(n)} x2={X0 + SPALTE * JAHRE.length} y2={py(n)} className="fw-gitter" strokeWidth="1" />
            <text x={X0 - 10} y={py(n) + 3.5} fontSize="10" textAnchor="end" fill="#9ca3af">{n}</text>
          </g>
        ))}

        {JAHRE.map((j, i) => {
          const n = WOCHENENDE[i];
          const istMax = n === MAX;
          return (
            <g key={j}>
              {n > 0 && <rect x={xs(i) + 1} y={py(n)} width={BREITE} height={PY0 - py(n)} rx="1.5" className={istMax ? 'fw-max' : 'fw-n'} />}
              {istMax && (
                <text x={xs(i) + 5} y={py(n) - 6} fontSize="10" fontWeight={j === ARTIKEL_JAHR ? 700 : 500} textAnchor="middle" className="fw-t-coral">{j}</text>
              )}
            </g>
          );
        })}
        <line x1={X0} y1={PY0} x2={X0 + SPALTE * JAHRE.length} y2={PY0} stroke="#9ca3af" strokeWidth="1" />
        {JAHRE.map((j, i) =>
          j % 10 === 0 ? (
            <g key={j}>
              <line x1={xs(i) + 5} y1={PY0} x2={xs(i) + 5} y2={PY0 + 4} stroke="#9ca3af" strokeWidth="1" />
              <text x={xs(i) + 5} y="318" fontSize="10" textAnchor="middle" fill="#9ca3af">{j}</text>
            </g>
          ) : null,
        )}

        <line x1="24" y1="340" x2="656" y2="340" stroke="#d1d5db" strokeWidth="1" />
        <text x="24" y="360" fontSize="12" fill="#9ca3af">{`${MAX} am Wochenende ist das Maximum: ${schlimmste.length}-mal in ${JAHRE.length} Jahren, immer wenn der 1. Mai ein Samstag ist.`}</text>
        <text x="24" y="378" fontSize="12" fill="#9ca3af">{`Keiner am Wochenende in ${keiner.length} der ${JAHRE.length} Jahre, zuletzt ${keiner.filter((j) => j < ARTIKEL_JAHR).slice(-2).join(' und ')}.`}</text>
      </svg>
      <figcaption className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        {`${ARTIKEL_JAHR} fallen ${MAX} bundesweite Feiertage aufs Wochenende, mehr geht nicht. Zuletzt war das ${schlimmste.filter((j) => j < ARTIKEL_JAHR).slice(-1)[0]} so, das nächste Mal ${schlimmste.filter((j) => j > ARTIKEL_JAHR)[0]}.`}
      </figcaption>
    </figure>
  );
}
