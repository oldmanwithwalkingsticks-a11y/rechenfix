/**
 * FeiertageZweiJahre — Blogartikel 22 (Warum Brückentage keinen einzigen Urlaubstag sparen)
 *
 * Die neun bundesweiten Feiertage 2026 und 2027, jeder als Punkt auf seinem Wochentag.
 * Fällt ein Feiertag auf Samstag oder Sonntag, bringt er in der Fünf-Tage-Woche keinen
 * freien Tag; diese Punkte sind koralle und hohl.
 *
 * Daten: nicht getippt, sondern beim Rendern berechnet — die neun Termine aus
 * getFeiertage(jahr, 'hh') (Hamburg hat nur den Reformationstag zusätzlich, der hier
 * herausgefiltert wird), die Summen aus anzahlBundesweiterFeiertageMoBisFr
 * (lib/berechnungen/feiertage.ts). Ergebnis: 2026 sieben, 2027 fünf auf Montag bis Freitag.
 *
 * Geometrie: Namen links ab x = 24 (längster „Tag der Deutschen Einheit“, Größe 11,
 * endet rechnerisch bei x = 175), zwei Wochenraster mit je sieben Spalten zu 30 px ab
 * x = 196 und x = 440, Zeilen 24 px ab y = 112. Samstag und Sonntag als graue Spalten
 * hinterlegt. Summenzeile y = 346, Fußtexte y = 392 und 410 in viewBox 680 × 420.
 * Paarweise geprüft (Chromium-Bbox), kein Überlauf.
 *
 * Server-Komponente, statisch. Dark Mode über <style> mit .dark-Selektor.
 */
import { anzahlBundesweiterFeiertageMoBisFr, getFeiertage } from '@/lib/berechnungen/feiertage';

const JAHRE = [2026, 2027] as const;
const BUNDESWEIT = [
  'Neujahr',
  'Karfreitag',
  'Ostermontag',
  'Tag der Arbeit',
  'Christi Himmelfahrt',
  'Pfingstmontag',
  'Tag der Deutschen Einheit',
  '1. Weihnachtstag',
  '2. Weihnachtstag',
];
const WOCHE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WOCHE_LANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

/** Spalte 0 = Montag … 6 = Sonntag */
const spalteVon = (d: Date) => (d.getDay() + 6) % 7;

const DATEN = JAHRE.map((jahr) => {
  const liste = getFeiertage(jahr, 'hh').filter((f) => BUNDESWEIT.includes(f.name));
  const nachName = new Map(liste.map((f) => [f.name, f.datum]));
  return {
    jahr,
    tage: BUNDESWEIT.map((name) => nachName.get(name) as Date),
    werktags: anzahlBundesweiterFeiertageMoBisFr(jahr),
  };
});

const X0 = [196, 440];
const SPALTE = 30;
const Y0 = 112;
const ZEILE = 24;
const mitteX = (panel: number, spalte: number) => X0[panel] + SPALTE * (spalte + 0.5);
const mitteY = (zeile: number) => Y0 + ZEILE * zeile;
const datumKurz = (d: Date) => `${d.getDate()}.${d.getMonth() + 1}.`;

export default function FeiertageZweiJahre() {
  const [a, b] = DATEN;
  return (
    <figure className="my-8">
      <svg width="100%" viewBox="0 0 680 420" role="img" xmlns="http://www.w3.org/2000/svg" className="rounded-xl text-gray-900 dark:text-gray-100">
        <style>{`
          .fz-we { fill: #F3F4F6; }
          .fz-frei { fill: #0F6E56; }
          .fz-weg { fill: #FFFFFF; stroke: #993C1D; }
          .fz-t-teal { fill: #0F6E56; }
          .fz-t-coral { fill: #993C1D; }
          .dark .fz-we { fill: #1F2937; }
          .dark .fz-frei { fill: #5DCAA5; }
          .dark .fz-weg { fill: #111827; stroke: #F0997B; }
          .dark .fz-t-teal { fill: #5DCAA5; }
          .dark .fz-t-coral { fill: #F0997B; }
        `}</style>
        <title>{`Die neun bundesweiten Feiertage ${a.jahr} und ${b.jahr} nach Wochentag`}</title>
        <desc>
          {DATEN.map(
            (d) =>
              `${d.jahr}: ` +
              BUNDESWEIT.map((name, i) => `${name} ${WOCHE_LANG[spalteVon(d.tage[i])]} ${datumKurz(d.tage[i])}`).join(', ') +
              `. ${d.werktags} von 9 fallen auf Montag bis Freitag. `,
          ).join('')}
        </desc>

        <text x="24" y="34" fontSize="17" fontWeight="500" fill="currentColor">Neun bundesweite Feiertage, zwei Jahre</text>
        <text x="24" y="54" fontSize="12" fill="#9ca3af">Wochentag jedes Feiertags; am Wochenende bringt er in der Fünf-Tage-Woche keinen freien Tag</text>

        {DATEN.map((d, p) => (
          <g key={d.jahr}>
            <rect x={X0[p] + SPALTE * 5} y={mitteY(0) - 34} width={SPALTE * 2} height={ZEILE * 8 + 46} rx="4" className="fz-we hervor" />
            <text x={X0[p] + SPALTE * 3.5} y="80" fontSize="14" fontWeight="600" textAnchor="middle" fill="currentColor">{d.jahr}</text>
            {WOCHE.map((w, s) => (
              <text key={w} x={mitteX(p, s)} y={mitteY(0) - 18} fontSize="10" textAnchor="middle" fill="#9ca3af">{w}</text>
            ))}
            {d.tage.map((t, z) => {
              const s = spalteVon(t);
              const wochenende = s >= 5;
              return <circle key={z} cx={mitteX(p, s)} cy={mitteY(z) - 4} r="6.5" className={wochenende ? 'fz-weg' : 'fz-frei'} strokeWidth="2" />;
            })}
          </g>
        ))}

        {BUNDESWEIT.map((name, z) => (
          <text key={name} x="24" y={mitteY(z)} fontSize="11" fill="currentColor">{name}</text>
        ))}

        {DATEN.map((d, p) => (
          <text key={d.jahr} x={X0[p] + SPALTE * 3.5} y="346" fontSize="12" fontWeight="600" textAnchor="middle" className={d.werktags < Math.max(a.werktags, b.werktags) ? 'fz-t-coral' : 'fz-t-teal'}>
            {`${d.werktags} von 9 auf Mo–Fr`}
          </text>
        ))}

        <line x1="24" y1="372" x2="656" y2="372" stroke="#d1d5db" strokeWidth="1" />
        <text x="24" y="392" fontSize="12" fill="#9ca3af">{`Gefüllt: Feiertag auf Montag bis Freitag. Hohl: Feiertag am Wochenende, ${9 - b.werktags} davon ${b.jahr}.`}</text>
        <text x="24" y="410" fontSize="12" fill="#9ca3af">Mehr als vier geht nie: Die vier an Ostern gebundenen Feiertage liegen immer werktags.</text>
      </svg>
      <figcaption className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        {`${a.jahr} fallen ${a.werktags} der neun bundesweiten Feiertage auf Montag bis Freitag, ${b.jahr} nur ${b.werktags}: Tag der Arbeit, Tag der Deutschen Einheit und beide Weihnachtstage liegen am Wochenende.`}
      </figcaption>
    </figure>
  );
}
