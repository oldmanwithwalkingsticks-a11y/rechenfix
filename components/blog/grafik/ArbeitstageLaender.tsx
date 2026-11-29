/**
 * ArbeitstageLaender — Blogartikel 22 (Warum Brückentage keinen einzigen Urlaubstag sparen)
 *
 * Arbeitstage 2026 und 2027 in allen 16 Ländern bei einer Fünf-Tage-Woche (Montag bis
 * Freitag ohne gesetzliche Feiertage), als Hantel: hohler Punkt 2026, voller Punkt 2027,
 * rechts der Zuwachs.
 *
 * Daten: nicht getippt, sondern beim Rendern gezählt — zaehleArbeitstageZeitraum aus
 * lib/berechnungen/feiertage.ts für das ganze Jahr. Ergebnis: 2026 zwischen 252 (BW, BY)
 * und 254, 2027 zwischen 253 und 256 (BB, HB, HH, NI, SH); jedes Land +1 oder +2.
 * Modellierung wie im Arbeitstage-Rechner: Mariä Himmelfahrt in Bayern pauschal (2026 und
 * 2027 ohnehin am Wochenende), Fronleichnam nur in den sechs landesweit feiernden Ländern.
 *
 * Geometrie: Ländernamen ab x = 24 (längster „Mecklenburg-Vorpommern“, Größe 11, endet
 * rechnerisch bei x = 157), Achse 251 bis 257 auf x = 220 bis 580 (60 px je Tag),
 * Zuwachs rechtsbündig bei x = 640. Zeilen 17 px ab y = 110 (letzte y = 365). Legende
 * y = 78, Achsenzahlen y = 94. Fußtexte y = 400 und 418 in viewBox 680 × 428.
 * Paarweise geprüft (Chromium-Bbox), kein Überlauf.
 *
 * Server-Komponente, statisch. Dark Mode über <style> mit .dark-Selektor.
 */
import { zaehleArbeitstageZeitraum, type Bundesland } from '@/lib/berechnungen/feiertage';

const VORHER = 2026;
const NACHHER = 2027;
const LAENDER: [Bundesland, string][] = [
  ['bw', 'Baden-Württemberg'],
  ['by', 'Bayern'],
  ['be', 'Berlin'],
  ['bb', 'Brandenburg'],
  ['hb', 'Bremen'],
  ['hh', 'Hamburg'],
  ['he', 'Hessen'],
  ['mv', 'Mecklenburg-Vorpommern'],
  ['ni', 'Niedersachsen'],
  ['nw', 'Nordrhein-Westfalen'],
  ['rp', 'Rheinland-Pfalz'],
  ['sl', 'Saarland'],
  ['sn', 'Sachsen'],
  ['st', 'Sachsen-Anhalt'],
  ['sh', 'Schleswig-Holstein'],
  ['th', 'Thüringen'],
];

const jahr = (j: number, bl: Bundesland) => zaehleArbeitstageZeitraum(new Date(j, 0, 1), new Date(j, 11, 31), bl, [1, 2, 3, 4, 5]);
const tage = (j: number, bl: Bundesland) => jahr(j, bl).arbeitstage;
const WERKTAGE = [VORHER, NACHHER].map((j) => jahr(j, 'hh').werktage);

const ZEILEN = LAENDER.map(([bl, name]) => ({ name, vorher: tage(VORHER, bl), nachher: tage(NACHHER, bl) })).sort(
  (a, b) => b.nachher - a.nachher || b.vorher - a.vorher || a.name.localeCompare(b.name, 'de'),
);

const A_MIN = 251;
const A_MAX = 257;
const X0 = 220;
const X1 = 580;
const px = (v: number) => X0 + ((v - A_MIN) / (A_MAX - A_MIN)) * (X1 - X0);
const Y0 = 110;
const ZEILE = 17;

export default function ArbeitstageLaender() {
  const min = Math.min(...ZEILEN.map((z) => z.nachher));
  const max = Math.max(...ZEILEN.map((z) => z.nachher));
  const dMin = Math.min(...ZEILEN.map((z) => z.nachher - z.vorher));
  const dMax = Math.max(...ZEILEN.map((z) => z.nachher - z.vorher));
  const werktage = WERKTAGE[0] === WERKTAGE[1] ? `Beide Jahre haben ${WERKTAGE[0]} Tage Mo–Fr.` : `${VORHER} hat ${WERKTAGE[0]}, ${NACHHER} ${WERKTAGE[1]} Tage Mo–Fr.`;
  return (
    <figure className="my-8">
      <svg width="100%" viewBox="0 0 680 428" role="img" xmlns="http://www.w3.org/2000/svg" className="rounded-xl text-gray-900 dark:text-gray-100">
        <style>{`
          .al-vorher { fill: #FFFFFF; stroke: #6B7280; }
          .al-nachher { fill: #185FA5; }
          .al-steg { stroke: #9FC3E7; }
          .al-t-blau { fill: #185FA5; }
          .al-gitter { stroke: #E5E7EB; }
          .dark .al-vorher { fill: #111827; stroke: #9CA3AF; }
          .dark .al-nachher { fill: #85B7EB; }
          .dark .al-steg { stroke: #2C5480; }
          .dark .al-t-blau { fill: #85B7EB; }
          .dark .al-gitter { stroke: #374151; }
        `}</style>
        <title>{`Arbeitstage ${VORHER} und ${NACHHER} nach Bundesland`}</title>
        <desc>
          {`Arbeitstage Montag bis Freitag ohne gesetzliche Feiertage. `}
          {ZEILEN.map((z) => `${z.name}: ${VORHER} ${z.vorher}, ${NACHHER} ${z.nachher}`).join('; ')}
          {`. Jedes Land hat ${NACHHER} ${dMin} oder ${dMax} Arbeitstage mehr. ${werktage}`}
        </desc>

        <text x="24" y="34" fontSize="17" fontWeight="500" fill="currentColor">{`Arbeitstage ${VORHER} und ${NACHHER} nach Bundesland`}</text>
        <text x="24" y="54" fontSize="12" fill="#9ca3af">Fünf-Tage-Woche, Montag bis Freitag ohne gesetzliche Feiertage</text>

        <circle cx={X0 + 4} cy="74" r="4.5" className="al-vorher" strokeWidth="1.5" />
        <text x={X0 + 14} y="78" fontSize="11" fill="currentColor">{VORHER}</text>
        <circle cx={X0 + 64} cy="74" r="4.5" className="al-nachher" />
        <text x={X0 + 74} y="78" fontSize="11" fill="currentColor">{NACHHER}</text>
        <text x="640" y="78" fontSize="11" textAnchor="end" fill="#9ca3af">mehr</text>

        {Array.from({ length: A_MAX - A_MIN + 1 }, (_, i) => A_MIN + i).map((v) => (
          <g key={v}>
            <line x1={px(v)} y1="100" x2={px(v)} y2={Y0 + ZEILE * (ZEILEN.length - 1) + 6} className="al-gitter" strokeWidth="1" />
            <text x={px(v)} y="94" fontSize="10" textAnchor="middle" fill="#9ca3af">{v}</text>
          </g>
        ))}

        {ZEILEN.map((z, i) => {
          const y = Y0 + ZEILE * i;
          return (
            <g key={z.name}>
              <text x="24" y={y + 4} fontSize="11" fill="currentColor">{z.name}</text>
              <line x1={px(z.vorher)} y1={y} x2={px(z.nachher)} y2={y} className="al-steg" strokeWidth="3" />
              <circle cx={px(z.vorher)} cy={y} r="4.5" className="al-vorher" strokeWidth="1.5" />
              <circle cx={px(z.nachher)} cy={y} r="4.5" className="al-nachher" />
              <text x="640" y={y + 4} fontSize="11" fontWeight="600" textAnchor="end" className="al-t-blau">{`+${z.nachher - z.vorher}`}</text>
            </g>
          );
        })}

        <line x1="24" y1="380" x2="656" y2="380" stroke="#d1d5db" strokeWidth="1" />
        <text x="24" y="400" fontSize="12" fill="#9ca3af">{`${NACHHER} sind es ${min} bis ${max} Arbeitstage, ${dMin} oder ${dMax} mehr als ${VORHER}.`}</text>
        <text x="24" y="418" fontSize="12" fill="#9ca3af">{`${werktage} Mariä Himmelfahrt liegt beide Male am Wochenende.`}</text>
      </svg>
      <figcaption className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        {`Weil ${NACHHER} weniger Feiertage auf Werktage fallen, arbeitet man in jedem Bundesland ${dMin} oder ${dMax} Tage mehr als ${VORHER} – bei gleichem Monatsgehalt.`}
      </figcaption>
    </figure>
  );
}
