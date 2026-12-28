/**
 * Grafik: Drei Lohnersatzleistungen, drei völlig verschiedene Stichtagsregeln
 * für dieselbe Steuerklasse.
 *
 * Elterngeld — § 2c Abs. 3 BEEG: maßgeblich ist die Steuerklasse aus der
 * Bescheinigung für den letzten Monat des Bemessungszeitraums; hat sich die
 * Klasse geändert, gilt die abweichende Angabe, wenn sie in der überwiegenden
 * Zahl der Monate des Bemessungszeitraums gegolten hat. Bemessungszeitraum in
 * der Regel zwölf Monate. BSG 28.03.2019 (B 10 EG 8/17 R): relative
 * Betrachtung, keine feste Sieben; Monate ohne Einnahmen sind keine Zählmonate.
 *
 * Arbeitslosengeld — § 153 Abs. 2 SGB III: Die Feststellung der Lohnsteuer
 * richtet sich nach der Lohnsteuerklasse, die zu Beginn des Jahres, in dem der
 * Anspruch entstanden ist, als Lohnsteuerabzugsmerkmal gebildet war. Spätere
 * Änderungen zählen ab ihrem Tag (Abs. 2 Satz 2), der Tausch zwischen Eheleuten
 * nur unter den Bedingungen des Abs. 3.
 *
 * Krankengeld — § 47 Abs. 2 Satz 1 SGB V: Bemessungsgrundlage ist das im
 * letzten vor Beginn der Arbeitsunfähigkeit abgerechneten
 * Entgeltabrechnungszeitraum, mindestens während der letzten abgerechneten vier
 * Wochen erzielte Arbeitsentgelt. Die Steuerklasse wirkt über die
 * 90-Prozent-Netto-Grenze des § 47 Abs. 1 Satz 2 SGB V, die bei üblichen
 * Netto-Anteilen fast immer greift.
 *
 * Layout-Entscheidung: Gemeinsamer rechter Endpunkt für alle drei Bahnen. Das
 * Ereignis ist die Konstante, die Fenster sind die Variable — nur so wird
 * sichtbar, dass dieselbe Frage je nach Leistung an drei verschiedenen Stellen
 * beantwortet wird.
 *
 * Beim ALG I ist der 1. Januar bewusst als PUNKT gezeichnet, und er sitzt
 * bewusst an wechselnder Stelle: Der 1. Januar liegt je nach Eintritt des
 * Ereignisses zwischen einem Tag und zwölf Monaten zurück. Das helle Band vom
 * Punkt bis zum Ereignis (v5, Dezember 2026) steht für spätere Änderungen der
 * Klasse; vorher sagte die Grafik, nach dem 1. Januar zähle nichts mehr.
 *
 * v3 (27.08.2026) — GEOMETRIE-KORREKTUR nach Sichtprüfung im Inkognito.
 * In v1/v2 standen Leistungsname und Norm links NEBEN der Bahn, bei x=24, die
 * Bahnen begannen bei x=92. Alle sechs Beschriftungen sind breiter als diese
 * 68 px: „Arbeitslosengeld" endet rechnerisch bei x=147, „§ 153 Abs. 2 SGB III"
 * bei x=134. Sämtliche Labels lagen also auf den Bahnen. Nachgemessen mit einem
 * Breitenmodell von 0,55 × fontSize je Zeichen.
 *
 * v3 stellt jede Bahn als eigenen Block dar: Kopfzeile mit Leistungsname (x=24)
 * und Norm (x=200), darunter die Zeitachse über die volle Breite, darunter
 * Regel und Planbarkeit. Damit kollidiert nichts mehr, und die Zeitachse
 * gewinnt 68 px an Länge.
 *
 * v4 (27.08.2026) — ZWEITE GEOMETRIE-KORREKTUR, wieder nach Sichtprüfung.
 * In v3 saß das Label „1. Januar“ der ALG-Bahn 18 px über der Bahnlinie,
 * die Bahn 26 px unter der Kopfzeile. Zwischen Kopfzeile und Label blieben
 * damit 8 px — bei 11 px Schriftgröße eine Überlappung, zusätzlich waagerecht
 * (Label x=100..155, Kopfzeile x=24..147). Der Fehler betraf nur diese eine
 * Bahn, weil nur sie ein Label über der Linie trägt; in v3 waren lediglich
 * die Regel- und Planbar-Zeilen unter den Bahnen durchgerechnet worden.
 *
 * v4 setzt den Abstand Kopfzeile→Bahn von 26 auf 40 px. Zwischen Kopfzeile und
 * Label liegen damit 22 px. Blockhöhe 100 → 118 px, viewBox-Höhe 520 → 572 (v5: 588).
 *
 * LEHRE: Eine Beschriftung links neben einem Diagrammfeld braucht eine
 * gemessene Spaltenbreite — und jedes Element, das nur in EINER von mehreren
 * gleichartigen Reihen vorkommt, muss einzeln gegen seine Nachbarn geprüft
 * werden. Es fällt bei einer Reihenprüfung sonst durch. Dritter Fall derselben
 * Fehlerklasse in Welle 115/116.
 *
 * Server-Komponente, statisch. Dark Mode über <style> mit .dark-Selektor.
 * Muster: components/blog/grafik/ZehnProzentZeitachse.tsx.
 */
const X_START = 24;
const X_ENDE = 600;
const SPANNE = X_ENDE - X_START;

const bahnen = [
  {
    id: 'eltern',
    leistung: 'Elterngeld',
    norm: '§ 2c Abs. 3 BEEG',
    kopf: 168,
    fensterVon: 0,
    fensterBis: 1,
    schraffurAb: 5 / 12,
    regel: 'überwiegende Zahl der Monate im Zwölf-Monats-Zeitraum',
    planbar: 'planbar — man weiß es Monate vorher',
    ton: 'gut',
  },
  {
    id: 'alg',
    leistung: 'Arbeitslosengeld',
    norm: '§ 153 Abs. 2 und 3 SGB III',
    kopf: 286,
    punkt: 0.18,
    band: 'spätere Änderungen',
    regel: 'die Klasse am 1. Januar des Anspruchsjahres, danach Änderungen ab ihrem Tag',
    planbar: 'teils planbar — ein Tausch unter Eheleuten zählt nur unter Bedingungen',
    ton: 'neutral',
  },
  {
    id: 'kranken',
    leistung: 'Krankengeld',
    norm: '§ 47 Abs. 2 SGB V',
    kopf: 404,
    fensterVon: 11 / 12,
    fensterBis: 1,
    regel: 'letzter Abrechnungszeitraum, mindestens vier Wochen',
    planbar: 'nicht planbar — es kommt ohne Ankündigung',
    ton: 'hart',
  },
] as const;

export default function DreiFensterDreiRegeln() {
  return (
    <figure className="my-8">
      <svg width="100%" viewBox="0 0 680 588" role="img" xmlns="http://www.w3.org/2000/svg" className="rounded-xl text-gray-900 dark:text-gray-100">
        <style>{`
          .f-gut { fill: #0F6E56; }
          .f-neutral { fill: #185FA5; }
          .f-hart { fill: #993C1D; }
          .t-gut { fill: #0F6E56; }
          .t-neutral { fill: #185FA5; }
          .t-hart { fill: #993C1D; }
          .dark .f-gut { fill: #5DCAA5; }
          .dark .f-neutral { fill: #85B7EB; }
          .dark .f-hart { fill: #F0A88C; }
          .dark .t-gut { fill: #5DCAA5; }
          .dark .t-neutral { fill: #85B7EB; }
          .dark .t-hart { fill: #F0A88C; }
        `}</style>
        <title>Drei Lohnersatzleistungen mit drei verschiedenen Stichtagsregeln für die Steuerklasse</title>
        <desc>
          Beim Elterngeld zählt nach Paragraf 2c Absatz 3 des Bundeselterngeld- und
          Elternzeitgesetzes die Steuerklasse, die in der überwiegenden Zahl der Monate des
          zwölfmonatigen Bemessungszeitraums vor der Geburt gegolten hat. Beim Arbeitslosengeld
          richtet sich die Feststellung der Lohnsteuer nach Paragraf 153 Absatz 2 des Dritten
          Buches Sozialgesetzbuch nach der Steuerklasse, die zu Beginn des Jahres gebildet war, in
          dem der Anspruch entstanden ist. Spätere Änderungen zählen ab ihrem Tag, ein Tausch unter
          Eheleuten nach Absatz 3 nur unter Bedingungen. Beim Krankengeld
          ist nach Paragraf 47 Absatz 2 des Fünften Buches Sozialgesetzbuch der letzte vor Beginn
          der Arbeitsunfähigkeit abgerechnete Entgeltabrechnungszeitraum maßgeblich, mindestens die
          letzten abgerechneten vier Wochen. Elterngeld lässt sich planen, Arbeitslosengeld
          teilweise, Krankengeld gar nicht — und ausgerechnet dort ist das Fenster am kürzesten.
        </desc>

        <text x="24" y="34" fontSize="17" fontWeight="500" fill="currentColor">Dieselbe Steuerklasse, drei verschiedene Stichtage</text>
        <text x="24" y="54" fontSize="12" fill="#9ca3af">Welcher Zeitraum darüber entscheidet, mit welcher Klasse gerechnet wird</text>

        {/* Ereignis-Achse: senkrechte Konstante rechts */}
        <line x1={X_ENDE} y1="120" x2={X_ENDE} y2="500" stroke="#d1d5db" strokeWidth="2" strokeDasharray="4 4" />
        <text x={X_ENDE} y="112" fontSize="12" fontWeight="600" textAnchor="middle" fill="currentColor">Ereignis</text>
        <text x="656" y="516" fontSize="10" textAnchor="end" fill="#9ca3af">Geburt · Arbeitslosigkeit · Erkrankung</text>

        {/* Skala */}
        <text x="24" y="134" fontSize="11" fill="#9ca3af">12 Monate vorher</text>
        <line x1={X_START} y1="142" x2={X_ENDE} y2="142" stroke="#d1d5db" strokeWidth="1" />

        {bahnen.map((b) => {
          const fk = b.ton === 'gut' ? 'f-gut' : b.ton === 'hart' ? 'f-hart' : 'f-neutral';
          const tk = b.ton === 'gut' ? 't-gut' : b.ton === 'hart' ? 't-hart' : 't-neutral';
          const yBahn = b.kopf + 40;
          return (
            <g key={b.id}>
              <text x="24" y={b.kopf} fontSize="14" fontWeight="600" fill="currentColor">{b.leistung}</text>
              <text x="200" y={b.kopf} fontSize="10" fill="#9ca3af">{b.norm}</text>

              <line x1={X_START} y1={yBahn} x2={X_ENDE} y2={yBahn} stroke="#d1d5db" strokeWidth="1" />

              {'fensterVon' in b ? (
                <>
                  <rect
                    x={X_START + b.fensterVon * SPANNE}
                    y={yBahn - 13}
                    width={(b.fensterBis - b.fensterVon) * SPANNE}
                    height="26"
                    rx="4"
                    className={fk}
                    opacity="0.22"
                  />
                  {'schraffurAb' in b && (
                    <rect
                      x={X_START + b.schraffurAb * SPANNE}
                      y={yBahn - 13}
                      width={(b.fensterBis - b.schraffurAb) * SPANNE}
                      height="26"
                      rx="4"
                      className={fk}
                      opacity="0.5"
                    />
                  )}
                </>
              ) : (
                <>
                  <rect
                    x={X_START + b.punkt * SPANNE}
                    y={yBahn - 5}
                    width={(1 - b.punkt) * SPANNE}
                    height="10"
                    className={fk}
                    opacity="0.22"
                  />
                  <text x={X_START + ((1 + b.punkt) / 2) * SPANNE} y={yBahn - 18} fontSize="11" textAnchor="middle" fill="#9ca3af">{b.band}</text>
                  <circle cx={X_START + b.punkt * SPANNE} cy={yBahn} r="7" className={fk} />
                  <text x={X_START + b.punkt * SPANNE} y={yBahn - 18} fontSize="11" textAnchor="middle" className={tk}>1. Januar</text>
                </>
              )}

              <text x="24" y={yBahn + 30} fontSize="11" fill="#9ca3af">{b.regel}</text>
              <text x="24" y={yBahn + 46} fontSize="11" className={tk}>{b.planbar}</text>
            </g>
          );
        })}

        <line x1="24" y1="532" x2="656" y2="532" stroke="#d1d5db" strokeWidth="1" />
        {/* zwei Zeilen: in einer war der Text 701 px breit und am rechten Rand abgeschnitten */}
        <text x="24" y="554" fontSize="12" fill="#9ca3af">Elterngeld lässt sich planen. Arbeitslosengeld teilweise.</text>
        <text x="24" y="571" fontSize="12" fill="#9ca3af">Krankengeld gar nicht — und dort ist das Fenster am kürzesten.</text>
      </svg>
      <figcaption className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        Die verbreitete Faustregel „sieben Monate vorher wechseln“ stammt aus dem Elterngeldrecht.
        Für das Arbeitslosengeld zählen der 1. Januar und spätere Änderungen, für das Krankengeld
        der letzte Lohnzettel.
        Beim Krankengeld entscheidet deshalb nicht die Klasse, die man gewählt hat, sondern die, in
        der man ohnehin steht.
      </figcaption>
    </figure>
  );
}
