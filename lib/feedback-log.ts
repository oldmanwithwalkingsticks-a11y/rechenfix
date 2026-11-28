/**
 * Public-Feedback-Log: nutzer-initiierte Wünsche und ihre Umsetzung.
 *
 * Konsumiert von:
 * - app/aktualisierungen/page.tsx (öffentliche Übersicht)
 * - app/sitemap.ts (lastModified via getLatestFeedbackDate)
 *
 * Neue Einträge oben einfügen oder per id-Sort egal — Page sortiert
 * chronologisch absteigend.
 */

export type FeedbackStatus =
  | 'eingegangen'
  | 'in-umsetzung'
  | 'umgesetzt'
  | 'abgelehnt';

export type FeedbackEntry = {
  id: string;              // 'YYYY-MM-DD-NN'
  datumAnfrage: string;    // ISO YYYY-MM-DD
  datumUmsetzung?: string; // optional, ISO YYYY-MM-DD
  status: FeedbackStatus;
  bereich: string;         // 'kategorie/slug' oder 'allgemein'
  wunsch: string;
  kommentar: string;
};

export const FEEDBACK_LOG: FeedbackEntry[] = [
  {
    id: '2026-11-25-01',
    datumAnfrage: '2026-11-25',
    datumUmsetzung: '2026-11-26',
    status: 'umgesetzt',
    bereich: 'mathe/bruchrechner',
    wunsch: 'Unklar, wie man im Bruchrechner etwas eingibt',
    kommentar:
      'Über den Feldern steht jetzt, wohin Zähler und Nenner gehören. ' +
      'Wer 3/4 in einem Zug ins obere Feld tippt (mit Computertastatur) ' +
      'oder einfügt, bekommt ' +
      'den Zähler oben und den Nenner unten; bisher verschluckte das ' +
      'Feld den Schrägstrich, und aus 3/4 wurde 34. Das Feld für die ' +
      'ganze Zahl erscheint nur noch, wenn man unter dem Bruch auf ' +
      '„+ ganze Zahl davor“ tippt; dort lässt sich 2 3/4 mit ' +
      'Computertastatur ebenfalls in einem Zug tippen. In den Fragen ' +
      'steht neu, wie die Eingabe geht.',
  },
  {
    id: '2026-11-18-01',
    datumAnfrage: '2026-11-18',
    datumUmsetzung: '2026-11-19',
    status: 'umgesetzt',
    bereich: 'mathe/bruchrechner',
    wunsch: 'Einen einzelnen Bruch wie 17/25 umrechnen',
    kommentar:
      'Der Reiter „Dezimal ↔ Bruch“ zeigt in der Richtung „Bruch → ' +
      'Dezimal und Prozent“ jetzt auch den Prozentwert, mit Rechenweg: ' +
      '17/25 = 0,68 = 68 %. Geht der Nenner in 100 auf, erweitert der ' +
      'Rechenweg auf Hundertstel (17/25 = 68/100). Wer Punkte aus einer ' +
      'Klassenarbeit wie 17 von 25 in eine Note umrechnen möchte, kommt ' +
      'von dort direkt zum Notenschlüssel-Rechner.',
  },
  {
    id: '2026-10-20-01',
    datumAnfrage: '2026-10-20',
    datumUmsetzung: '2026-10-21',
    status: 'umgesetzt',
    bereich: 'mathe/bruchrechner',
    wunsch: 'Brüche finden, die zwischen zwei Brüchen liegen',
    kommentar:
      'Neuer Reiter „Brüche dazwischen“: Der Rechner findet 1 bis 20 Brüche ' +
      'zwischen zwei Brüchen — über den Hauptnenner und, wenn zwischen den ' +
      'Zählern kein Platz ist, eine zusätzliche Erweiterung — mit Rechenweg ' +
      'und dem schnellen Weg über den Mediant. Beispiel: Zwischen 1/11 und ' +
      '1/9 liegen 19/198 und 10/99.',
  },
  {
    id: '2026-09-28-01',
    datumAnfrage: '2026-09-28',
    datumUmsetzung: '2026-09-30',
    status: 'umgesetzt',
    bereich: 'mathe/bruchrechner',
    wunsch: 'Vollständigen Rechenweg anzeigen',
    kommentar:
      'Vollständiger Rechenweg Schritt für Schritt in allen vier ' +
      'Reitern — mit Kehrwert beim Teilen, Erweiterungsfaktoren, ' +
      'Kürzen mit GGT, Umwandlung gemischter Zahlen und Dezimalzahlen; ' +
      'Vergleichen jetzt über gleichnamige Brüche.',
  },
  {
    id: '2026-09-23-01',
    datumAnfrage: '2026-09-23',
    datumUmsetzung: '2026-09-23',
    status: 'umgesetzt',
    bereich: 'mathe/bruchrechner',
    wunsch: 'Dezimalzahl mal Bruch rechnen',
    kommentar:
      'Beim Rechnen mit Brüchen lässt sich jede Seite der Aufgabe ' +
      'jetzt auch als Dezimalzahl eingeben, etwa 0,75 × 2/3. Die ' +
      'Dezimalzahl wird exakt in einen Bruch umgewandelt, und der ' +
      'Rechenweg zeigt diesen Schritt mit (0,75 = 75/100 = 3/4). ' +
      'Bei der Umsetzung ist aufgefallen, dass der Rechner eine ' +
      'Kommazahl in den Bruchfeldern bisher stillschweigend auf eine ' +
      'ganze Zahl rundete und damit ein falsches Ergebnis zeigte. ' +
      'Stattdessen erscheint jetzt ein Hinweis. Periodische ' +
      'Dezimalzahlen wie 0,333… lassen sich nicht exakt eintippen; ' +
      'dafür bitte den Bruch 1/3 verwenden.',
  },
  {
    id: '2026-05-31-01',
    datumAnfrage: '2026-05-31',
    datumUmsetzung: '2026-05-31',
    status: 'umgesetzt',
    bereich: 'auto/reichweiten-rechner',
    wunsch:
      'Erweiterte Faktoren für realistischere ' +
      'Reichweiten-Berechnung',
    kommentar:
      'Nutzer-Hinweis bezog sich darauf, dass zu wenige Faktoren ' +
      'berücksichtigt würden. Tatsächlich waren Fahrprofil, ' +
      'Außentemperatur und Klimaanlage bereits als Eingaben ' +
      'enthalten — das ging aus der Bedienung möglicherweise ' +
      'nicht klar genug hervor. Neu hinzugefügt: Fahrstil ' +
      '(sparsam/normal/sportlich) als vierter Faktor analog ' +
      'ADAC- und AutoScout24-Standard. Mitfahrer-Gewicht und ' +
      'Straßenbelag haben physikalisch nur sehr geringen ' +
      'Einfluss (1-3 %) und werden im FAQ transparent ' +
      'eingeordnet.',
  },
  {
    id: '2026-05-26-01',
    datumAnfrage: '2026-05-26',
    datumUmsetzung: '2026-05-26',
    status: 'umgesetzt',
    bereich: 'mathe/abi-rechner',
    wunsch: 'Mehr Nachkommastellen bei der Berechnung',
    kommentar:
      'Alle Zwischenwerte (Block-I, Block-II) sowie die ' +
      'Abi-Durchschnittsnote werden jetzt mit 2 Nachkommastellen ' +
      'ausgegeben (vorher 1).',
  },
];

export function getLatestFeedbackDate(): string {
  const dates = FEEDBACK_LOG
    .map(e => e.datumUmsetzung ?? e.datumAnfrage)
    .sort()
    .reverse();
  return dates[0];
}
