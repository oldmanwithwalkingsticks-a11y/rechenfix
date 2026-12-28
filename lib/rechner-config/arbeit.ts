import type { RechnerConfig } from './types';
import { VPI_AKTUELL, VPI_JAHRESDURCHSCHNITTE } from '@/lib/berechnungen/vpi';
import { berechneFreelancerStundensatz } from '@/lib/berechnungen/freelancer-stundensatz';
import {
  ARBEITGEBER_STAFFEL, GRUNDFRIST, KLEINBETRIEB_MAX, KSCHG_BETRIEBSGROESSE, berechneKuendigungsfrist, fristText,
  type KuendigungsfristEingabe,
} from '@/lib/berechnungen/kuendigungsfrist';

// Zugewinnausgleich-Beispiel (W180): Werte aus der VPI-SSOT, damit Texte und Rechner nach jedem
// monatlichen VPI-Update übereinstimmen (vorher fest „Stand Mai 2026, VPI 125,0"). Heirat 2010,
// Endstichtag = Jahr des aktuellen VPI-Monats; Beträge auf volle Euro gerundet.
const fmtZ = (n: number, d = 0) => {
  const [g, k] = n.toFixed(d).split('.');
  return g.replace(/\B(?=(\d{3})+$)/g, '.') + (k ? ',' + k : '');
};
const ZG_MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const ZG_STAND = `${ZG_MONATE[Number(VPI_AKTUELL.monat.slice(5, 7)) - 1]} ${VPI_AKTUELL.monat.slice(0, 4)}`;
const ZG_JAHR = Number(VPI_AKTUELL.monat.slice(0, 4));
const ZG_VPI = VPI_AKTUELL.wert;
const ZG_F = ZG_VPI / VPI_JAHRESDURCHSCHNITTE[2010];
const ZG_AV1 = Math.round(15000 * ZG_F);
const ZG_Z1 = 80000 - ZG_AV1;
const ZG_AV2 = Math.round(5000 * ZG_F);
const ZG_Z2 = 120000 - ZG_AV2;
const ZG_DIFF = ZG_Z2 - ZG_Z1;
// Ergebnisse ungerundet wie im Rechner; aus den gerundeten Zwischenwerten wären es beim VPI 125,9 je 1 € mehr.
const ZG_AUSGLEICH = Math.round((120000 - 5000 * ZG_F - (80000 - 15000 * ZG_F)) / 2);
const ZG_ERBE = Math.round(50000 * ZG_VPI / VPI_JAHRESDURCHSCHNITTE[2018]);
const ZG_AV1_ERBE = ZG_AV1 + ZG_ERBE;
const ZG_AUSGLEICH_ERBE = Math.round((120000 - 5000 * ZG_F) / 2);
/** Jahresdurchschnitt aus der VPI-SSOT als Text, z. B. „88,1“ (W180: vorher fest im Text). */
const ZG_VJ = (jahr: number) => fmtZ(VPI_JAHRESDURCHSCHNITTE[jahr], 1);

// W185: Beispiel des freelancer-stundensatz-rechner mit den Startwerten von FreelancerStundensatzRechner.tsx
// über die Lib gerechnet (vorher fest „1.200 Std → 56,43 €/Std“, Tagessatz 339 €). Die Arbeitstage hängen an
// den bundesweiten Feiertagen Mo–Fr des laufenden Jahres, wie im Rechner. 2026: 5 × 52 − 30 − 10 − 7 = 213 Tage
// × 6 Std = 1.278 Std; 3.950 ÷ 0,7 × 12 = 67.714,29 € ÷ 1.278 = 52,98 €/Std, Tagessatz 317,91 €.
const FL = berechneFreelancerStundensatz({
  nettoWunsch: 3000, arbeitstageProWoche: 5, urlaubstage: 30, krankheitstage: 10, produktiveStunden: 6,
  krankenversicherung: 450, rentenvorsorge: 300, betriebsausgaben: 200, steuersatz: 30, kleinunternehmer: false,
});
const FL_STD = fmtZ(FL.fakturierbareStundenJahr);
const FL_SATZ = fmtZ(FL.stundensatzNetto, 2);

// Kündigungsfrist-Rechner: Staffel, Fristen und alle Beispieldaten aus dem Rechenkern (28.12.2026, vorher getippt).
const kf = (kuendiger: KuendigungsfristEingabe['kuendiger'], beschaeftigtSeit: string, kuendigungsDatum: string, rest: Partial<KuendigungsfristEingabe> = {}) =>
  berechneKuendigungsfrist({ kuendiger, beschaeftigtSeit, kuendigungsDatum, probezeit: false, probezeitDauer: 6, ...rest })!;
const kfKurz = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
const kfLang = (d: Date) => `${d.getDate()}. ${ZG_MONATE[d.getMonth()]} ${d.getFullYear()}`;
const KF_6J = kf('arbeitgeber', '2020-01-01', '2026-03-10');
const KF_GRUND = kf('arbeitnehmer', '2024-01-01', '2026-03-10');
const KF_MAERZ = kf('arbeitnehmer', '2024-01-01', '2026-03-01');
const KF_AG12 = kf('arbeitgeber', '2014-01-01', '2026-06-15');
const KF_AN12 = kf('arbeitnehmer', '2014-01-01', '2026-06-15');
const KF_AN12_VERTRAG = kf('arbeitnehmer', '2014-01-01', '2026-06-15', { staffelFuerBeide: true });
const KF_PROBE = kf('arbeitnehmer', '2025-12-01', '2026-02-10', { probezeit: true });
const KF_VOR10 = kf('arbeitgeber', '2016-06-01', '2026-03-10');
const KF_AB10 = kf('arbeitgeber', '2016-06-01', '2026-06-01');
const KF_20J = kf('arbeitgeber', '2004-01-01', '2026-02-10');
// Vertrag „sechs Wochen zum Quartalsende“ nach sechs Jahren: Die gesetzliche Frist geht vor (BAG 2 AZR 280/14).
const KF_QUARTAL = kf('arbeitgeber', '2020-01-01', '2026-02-17', { eigeneFrist: { anzahl: 6, einheit: 'wochen', termin: 'quartalsende', quelle: 'arbeitsvertrag' } });

export const arbeitRechner: RechnerConfig[] = [
  {
    slug: 'arbeitszeitrechner',
    letzteAktualisierung: '2026-06-12',
    quellen: [
      { titel: '§ 3 ArbZG: Arbeitszeit der Arbeitnehmer (Höchstarbeitszeit)', url: 'https://www.gesetze-im-internet.de/arbzg/__3.html' },
      { titel: '§ 4 ArbZG: Ruhepausen', url: 'https://www.gesetze-im-internet.de/arbzg/__4.html' },
      { titel: '§ 5 ArbZG: Ruhezeit', url: 'https://www.gesetze-im-internet.de/arbzg/__5.html' },
    ],
    titel: 'Arbeitszeitrechner',
    beschreibung: 'Arbeitszeit berechnen: Tägliche und wöchentliche Arbeitszeit mit Pausen, Dezimalzeit und gesetzlichen Hinweisen.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Arbeitszeitrechner 2026 — Stunden & Pausen',
    metaDescription: 'Arbeitszeit berechnen ✓ Mit Pausen & Dezimalzeit ✓ Tägliche & wöchentliche Berechnung ✓ Gesetzliche Hinweise. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['arbeitszeitrechner', 'arbeitszeit berechnen', 'industrieminuten', 'dezimalzeit', 'arbeitszeit mit pausen', 'wöchentliche arbeitszeit', 'arbeitszeitgesetz'],
    icon: '⏱️',
    beispiel: 'Beginn 08:00, Ende 17:00, 30 min Pause: Brutto 9h, Netto 8h 30min = 8,50 Dezimalstunden.',
    // contentBloecke (W19): „Regel-Schwellen-Leitformat" — Pausenregel-Tabelle (§ 4)
    // + Netto-Beispielrechnung + 2 Warn-Infoboxen (Höchstzeit/Tarif), kein Diagramm.
    // Schwellen gespiegelt aus arbeitszeit.ts (>6 h → 30 min, >9 h → 45 min, >10 h
    // unzulässig). Rechtsstand ArbZG §§ 3/4/5/6, Stand 06/2026; Zeiterfassungs-Reform
    // als geplant gekennzeichnet (BAG 1 ABR 22/21 begründet die Pflicht schon heute).
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Arbeitszeit korrekt erfassen: Brutto, Pause, Netto',
        html: `<p>Die <strong>Arbeitszeit</strong> wird in zwei Größen gedacht. Die <strong>Brutto-Arbeitszeit</strong> ist die Spanne von Arbeitsbeginn bis Arbeitsende — die reine Anwesenheit. Die <strong>Netto-Arbeitszeit</strong> ist die Brutto-Zeit abzüglich aller Pausen und entspricht der tatsächlich geleisteten Arbeit. Nur sie zählt für Lohn, Überstunden und die gesetzlichen Höchstgrenzen.</p><p>Die Rechnung ist einfach: <strong>Netto = Ende − Beginn − Pausen</strong>. Ruhepausen zählen nach dem Arbeitszeitgesetz (ArbZG) ausdrücklich nicht zur Arbeitszeit und sind in der Regel unbezahlt. Der Rechner nimmt die Trennung ab: Er zieht die eingegebenen Pausen ab und weist die Netto-Arbeitszeit in Stunden und Minuten sowie in <strong>Dezimalform</strong> (Industriezeit) aus. Auch Nachtschichten über Mitternacht (etwa 22:00 bis 06:00) werden korrekt gerechnet, und im Wochenmodus lassen sich fünf oder sechs Tage zu Summe und Durchschnitt zusammenfassen. Wichtig für die Abgrenzung: Bereitschaftsdienst am Arbeitsplatz zählt voll als Arbeitszeit, reine Rufbereitschaft dagegen nur mit dem tatsächlichen Einsatz.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Tagesarbeitszeit: 8:00 bis 17:00 mit 60 Minuten Pause',
        schritte: [
          { label: 'Brutto-Arbeitszeit (Ende − Beginn)', formel: '17:00 − 8:00', ergebnis: '9 h (540 min)' },
          { label: 'Pause abziehen', formel: '540 min − 60 min', ergebnis: '480 min' },
          { label: 'Netto in Stunden und Minuten', formel: '480 ÷ 60', ergebnis: '8 h 0 min' },
          { label: 'Dezimalform (Industriezeit)', formel: '480 ÷ 60', ergebnis: '8,00 h' },
        ],
        fazit: 'Aus 9 Stunden Anwesenheit werden 8 Stunden gezählte Arbeitszeit, weil die einstündige Pause nicht zur Arbeitszeit zählt. In Dezimalschreibweise sind das genau 8,00 Stunden — praktisch für die Lohnabrechnung und den Abgleich mit der vertraglichen Sollarbeitszeit. Hätte man nur 30 Minuten Pause eingetragen, käme man auf 8,5 Stunden netto; weil das über 6, aber unter 9 Stunden liegt, wären die 30 Minuten gesetzlich gerade noch ausreichend. Die Pausendauer wirkt sich also direkt auf die bezahlte Netto-Zeit aus.',
      },
      {
        typ: 'tabelle',
        titel: 'Gesetzliche Pausenregelung (§ 4 ArbZG)',
        kopf: ['Arbeitszeit (netto)', 'Mindestpause'],
        zeilen: [
          ['bis 6 Stunden', 'keine Pflichtpause'],
          ['mehr als 6 bis 9 Stunden', '30 Minuten'],
          ['mehr als 9 Stunden', '45 Minuten'],
        ],
        fussnote: 'Die Pause kann in Abschnitte von je mindestens 15 Minuten aufgeteilt werden und darf nicht an den Anfang oder das Ende der Arbeitszeit gelegt werden. Maßgeblich ist die Netto-Arbeitszeit ohne Pausen. Eine Pause muss zudem im Voraus feststehen, damit man sie wirklich zur Erholung nutzen kann — spontane Leerlaufzeiten, in denen man jederzeit wieder einspringen muss, gelten nicht als Ruhepause. Die Pflicht zur Pause besteht unabhängig davon, ob die oder der Beschäftigte sie nehmen möchte — sie dient dem Gesundheitsschutz und ist nicht abdingbar. § 4 ArbZG, Stand 06/2026.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Langer Tag: 7:30 bis 17:30 mit gesetzlicher Mindestpause',
        schritte: [
          { label: 'Brutto-Arbeitszeit (Ende − Beginn)', formel: '17:30 − 7:30', ergebnis: '10 h (600 min)' },
          { label: 'Pflichtpause ab über 9 h Arbeitszeit (§ 4)', formel: '45 min', ergebnis: 'Mindestpause' },
          { label: 'Netto-Arbeitszeit', formel: '600 min − 45 min', ergebnis: '555 min' },
          { label: 'Umrechnen', formel: '555 ÷ 60', ergebnis: '9 h 15 min (9,25 h)' },
        ],
        fazit: 'Die Netto-Arbeitszeit liegt mit 9,25 Stunden über der Neun-Stunden-Schwelle, deshalb sind 45 Minuten Pause das gesetzliche Minimum — 30 Minuten würden hier nicht genügen. Mit 9,25 Stunden bleibt der Tag unter der absoluten Tagesgrenze von 10 Stunden. Würde man die Pause auf 30 Minuten kürzen, wäre die Pausenregel des § 4 ArbZG verletzt. Solche Tage sind außerdem nur erlaubt, wenn der Durchschnitt über 24 Wochen bei 8 Stunden bleibt — ein dauerhafter Zehn-Stunden-Brutto-Rhythmus ohne Ausgleich ist nicht zulässig.',
      },
      {
        typ: 'text',
        titel: 'Höchstarbeitszeit und der 8/10-Stunden-Rahmen (§ 3)',
        html: `<p>Das ArbZG begrenzt die <strong>tägliche Arbeitszeit</strong>: Grundsätzlich sind <strong>8 Stunden pro Werktag</strong> erlaubt. Eine Verlängerung auf bis zu <strong>10 Stunden</strong> ist nur zulässig, wenn sie über einen Ausgleichszeitraum von 6 Kalendermonaten oder 24 Wochen wieder ausgeglichen wird — im Schnitt dürfen 8 Stunden werktäglich nicht überschritten werden. Die 10 Stunden sind eine absolute Obergrenze, keine zweite Regelgrenze.</p><p>Das Gesetz rechnet mit sechs <strong>Werktagen</strong> (Montag bis Samstag). Daraus ergibt sich eine Regel-Wochenhöchstarbeitszeit von <strong>48 Stunden</strong>, vorübergehend bis zu 60 Stunden, sofern der Durchschnitt eingehalten wird. Wer zwei Jobs hat, dessen Arbeitszeiten werden für die Höchstgrenzen <strong>zusammengerechnet</strong>. Verantwortlich für die Einhaltung ist der Arbeitgeber; Verstöße können als Ordnungswidrigkeit mit Bußgeldern geahndet werden. Für Jugendliche und werdende Mütter gelten strengere Sondergesetze mit niedrigeren Grenzen. Nur in echten Notfällen (§ 14 ArbZG) — etwa drohenden Schäden oder unaufschiebbaren Arbeiten — darf vorübergehend von den Grenzen abgewichen werden; das ist die Ausnahme, keine Dauerlösung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wochenarbeitszeit: fünf Tage zusammenrechnen',
        schritte: [
          { label: 'Netto pro Tag (8:00–16:30, 30 min Pause)', formel: '510 min − 30 min', ergebnis: '480 min (8,00 h)' },
          { label: 'Fünf Arbeitstage summieren', formel: '5 × 480 min', ergebnis: '2.400 min' },
          { label: 'Wochenarbeitszeit gesamt', formel: '2.400 ÷ 60', ergebnis: '40 h 0 min (40,00 h)' },
          { label: 'Durchschnitt pro Arbeitstag', formel: '2.400 ÷ 5 ÷ 60', ergebnis: '8,00 h' },
        ],
        fazit: 'Fünf Acht-Stunden-Tage ergeben eine 40-Stunden-Woche — das ist klassische Vollzeit und liegt klar unter der gesetzlichen Regelgrenze von 48 Wochenstunden. Der Wochenmodus des Rechners summiert die Netto-Zeiten und bildet den Tagesdurchschnitt, der für den 8-Stunden-Schnitt nach § 3 ArbZG relevant ist. Praktisch lässt sich so auch ein Gleitzeit- oder Überstundensaldo führen: Liegt die tatsächliche Wochensumme über der vertraglichen Sollzeit (etwa 38,5 oder 40 Stunden), ist die Differenz die geleistete Mehrarbeit.',
      },
      {
        typ: 'tabelle',
        titel: 'Minuten in Dezimalstunden (Industriezeit) umrechnen',
        kopf: ['Minuten', 'Dezimalstunden'],
        zeilen: [
          ['5 min', '0,08'],
          ['10 min', '0,17'],
          ['15 min', '0,25'],
          ['20 min', '0,33'],
          ['30 min', '0,50'],
          ['45 min', '0,75'],
          ['50 min', '0,83'],
        ],
        fussnote: 'Dezimalstunden = Minuten ÷ 60, auf zwei Stellen gerundet. Die vollen Viertelstunden ergeben glatte Werte (15 = 0,25; 30 = 0,50; 45 = 0,75); krumme Minutenwerte werden zu periodischen Dezimalzahlen und gerundet (20 min = 0,333… ≈ 0,33). Der Rechner gibt die Netto-Arbeitszeit immer auch in diesem Format aus. Verwechseln Sie Dezimalstunden nicht mit der gewohnten Uhrzeit: 8,5 Stunden sind acht Stunden und dreißig Minuten, nicht acht Uhr fünfzig. Um aus einer Dezimalzahl wieder Minuten zu machen, multipliziert man den Nachkommateil mit 60: 0,75 × 60 = 45 Minuten.',
      },
      {
        typ: 'text',
        titel: 'Ruhezeit zwischen zwei Arbeitstagen (§ 5)',
        html: `<p>Neben der täglichen Höchstarbeitszeit schreibt das Gesetz eine <strong>Ruhezeit</strong> vor: Zwischen dem Ende eines Arbeitstags und dem Beginn des nächsten müssen mindestens <strong>11 Stunden ununterbrochen</strong> liegen. Wer abends um 22 Uhr Feierabend macht, darf frühestens um 9 Uhr am nächsten Morgen wieder beginnen. Die Ruhezeit liegt zwischen zwei Arbeitstagen, die Pausen unterbrechen den einzelnen Arbeitstag — zwei verschiedene Dinge.</p><p>In bestimmten Branchen (Krankenhaus, Pflege, Gastronomie, Landwirtschaft) darf die Ruhezeit um bis zu eine Stunde auf 10 Stunden verkürzt werden, wenn der Ausfall an anderer Stelle ausgeglichen wird. Praktisch wird es bei Schichtwechseln eng: Endet eine Spätschicht um 23 Uhr, darf die Frühschicht frühestens um 10 Uhr beginnen — sonst ist die 11-Stunden-Ruhezeit verletzt. Wer Schichtpläne erstellt, sollte sie immer mitdenken; sie ist neben der Höchstarbeitszeit die zweite harte Grenze, an der viele Pläne in der Praxis scheitern. Schon ein kurzes dienstliches Telefonat oder Mails am späten Abend können die Ruhezeit rechtlich unterbrechen und neu starten lassen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Dezimalstunden für die Lohnabrechnung',
        text: 'In der Lohnabrechnung wird die Arbeitszeit fast immer in Dezimalstunden (Industriezeit) angegeben, nicht in Stunden und Minuten. Der Grund ist die einfachere Multiplikation mit dem Stundenlohn: 8,25 h × 18 €/h = 148,50 € lässt sich direkt rechnen, während „8 Stunden 15 Minuten × 18 €" erst umgerechnet werden müsste. Faustregel: Minuten durch 60 teilen — 15 min = 0,25; 30 min = 0,50; 45 min = 0,75. Der Rechner zeigt beide Formate automatisch an. Für Überstunden- und Gleitzeitkonten ist die Dezimalform ebenfalls praktisch, weil sich Plus- und Minusstunden direkt addieren und subtrahieren lassen, ohne dass man bei jedem Schritt zwischen Minuten und Stunden umrechnen muss. Am Monatsende ergibt die Summe der Dezimalstunden direkt die abzurechnende Arbeitszeit.',
      },
      {
        typ: 'checkliste',
        titel: 'Arbeitszeit-Dokumentation korrekt führen',
        punkte: [
          'Arbeitsbeginn, Arbeitsende und alle Pausen genau notieren — nicht nur die Gesamtdauer.',
          'Pflichtpausen nach § 4 ArbZG einhalten (30 Min. ab über 6 h, 45 Min. ab über 9 h Netto-Arbeitszeit).',
          'Die 11-stündige Ruhezeit zwischen zwei Arbeitstagen beachten (§ 5).',
          'Die tägliche Grenze von 10 Stunden nicht überschreiten und den 8-Stunden-Schnitt im Blick behalten (§ 3).',
          'Überstunden gesondert dokumentieren — auch zur eigenen Absicherung.',
          'Bei mehreren Jobs die Arbeitszeiten für die Höchstgrenzen zusammenrechnen.',
          'Aufzeichnungen aufbewahren; für die dauerhafte Erfassung ein geeignetes Zeiterfassungssystem nutzen.',
          'Den Tagessaldo gegen die vertragliche Sollarbeitszeit abgleichen, um Plus- und Minusstunden früh zu erkennen.',
          'Nacht-, Sonn- und Feiertagsarbeit separat festhalten — hierfür gelten oft eigene Zuschläge aus Tarif- oder Arbeitsvertrag.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Keine Rechtsberatung — maßgeblich ist das ArbZG',
        text: 'Dieser Rechner bildet den gesetzlichen Rahmen des Arbeitszeitgesetzes ab und liefert eine Orientierung — er ersetzt keine arbeitsrechtliche Beratung. Tarifverträge, Betriebsvereinbarungen und Arbeitsverträge können für Beschäftigte günstigere Regelungen vorsehen (längere Pausen, kürzere Höchstarbeitszeiten, Zuschläge). Im Zweifel ist die für Sie geltende vertragliche oder tarifliche Regelung verbindlich; für die gesetzlichen Mindestgrenzen ist der Originaltext des ArbZG maßgeblich (siehe Quellen). Bei konkreten Streitfragen — etwa zur Vergütung von Bereitschaft, zur Anrechnung von Reise- oder Umkleidezeiten oder zu Sonderregelungen für einzelne Branchen — hilft eine Beratung durch Gewerkschaft, Betriebsrat oder Fachanwalt weiter; dieser Rechner ersetzt sie nicht.',
      },
      {
        typ: 'text',
        titel: 'Zeiterfassung: die aktuelle Rechtslage',
        html: `<p>Seit dem Urteil des Bundesarbeitsgerichts vom <strong>13. September 2022</strong> (1 ABR 22/21) sind Arbeitgeber verpflichtet, die Arbeitszeit ihrer Beschäftigten systematisch zu erfassen — Beginn, Ende und Dauer. Das Gericht leitet die Pflicht aus § 3 Abs. 2 Nr. 1 <strong>Arbeitsschutzgesetz</strong> ab, im Anschluss an das EuGH-Urteil von 2019. Sie gilt damit <strong>schon heute</strong>, unabhängig von Betriebsgröße und Branche; leitende Angestellte sind in der Regel ausgenommen.</p><p>Eine <strong>ausdrückliche Regelung im Arbeitszeitgesetz</strong> — die unter anderem die (grundsätzlich elektronische) Form und Ausnahmen festlegen soll — ist als Reform geplant, <strong>Stand 2026 aber noch nicht in Kraft</strong>. Bis dahin genügt eine objektive, verlässliche und zugängliche Aufzeichnung. Auch eine mögliche Umstellung von der täglichen auf eine wöchentliche Höchstarbeitszeit ist Teil der Reformdebatte, müsste sich aber innerhalb der EU-Arbeitszeitrichtlinie (höchstens 48 Stunden im Wochendurchschnitt) bewegen. Bis zum Inkrafttreten einer Neuregelung bleibt das geltende ArbZG maßgeblich. Bestehende Aufbewahrungsfristen — etwa zwei Jahre für Überstunden-Nachweise nach § 16 ArbZG — gelten unabhängig davon bereits heute.</p>`,
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich meine tägliche Arbeitszeit?',
        antwort: 'Ziehen Sie die Uhrzeit des Arbeitsbeginns von der Uhrzeit des Arbeitsendes ab und subtrahieren Sie die Pausen. Beispiel: 08:00 bis 17:00 = 9 Stunden brutto, minus 30 Minuten Pause = 8 Stunden 30 Minuten netto.',
      },
      {
        frage: 'Was sind Industrieminuten?',
        antwort: 'Industrieminuten (Dezimalzeit) drücken die Arbeitszeit als Dezimalzahl aus statt in Stunden und Minuten. 30 Minuten = 0,50 Industriestunden, 15 Minuten = 0,25, 45 Minuten = 0,75. Das erleichtert die Lohnberechnung.',
      },
      {
        frage: 'Wie viel Pause steht mir gesetzlich zu?',
        antwort: 'Bei mehr als 6 Stunden Arbeitszeit mindestens 30 Minuten, bei mehr als 9 Stunden mindestens 45 Minuten (§ 4 ArbZG). Die Pause kann in Abschnitte von jeweils mindestens 15 Minuten aufgeteilt werden.',
      },
      {
        frage: 'Wie lange darf ich maximal am Tag arbeiten?',
        antwort: 'Grundsätzlich 8 Stunden, maximal 10 Stunden pro Tag (§ 3 ArbZG). Die Verlängerung auf 10 Stunden ist nur zulässig, wenn im Durchschnitt von 6 Monaten oder 24 Wochen 8 Stunden nicht überschritten werden.',
      },
      {
        frage: 'Zählt die Mittagspause zur Arbeitszeit?',
        antwort: 'Nein, Ruhepausen zählen laut ArbZG nicht zur Arbeitszeit und werden in der Regel nicht bezahlt. Ausnahmen können im Arbeitsvertrag, Tarifvertrag oder einer Betriebsvereinbarung geregelt sein.',
      },
      {
        frage: 'Muss der Arbeitgeber die Arbeitszeit erfassen?',
        antwort: 'Ja. Nach dem BAG-Urteil vom September 2022 (1 ABR 22/21) müssen Arbeitgeber Beginn, Ende und Dauer der täglichen Arbeitszeit systematisch erfassen — abgeleitet aus § 3 Abs. 2 Nr. 1 ArbSchG. Eine ausdrückliche Regelung im Arbeitszeitgesetz, die unter anderem die elektronische Form vorschreibt, ist als Reform geplant, Stand 2026 aber noch nicht in Kraft.',
      },
    ],
    affiliate: { programId: 'lexware', context: 'arbeitszeitrechner', variant: 'compact' },
  },
  {
    slug: 'urlaubstage-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Urlaubstage-Rechner',
    beschreibung: 'Urlaubsanspruch berechnen: Gesetzlicher und vertraglicher Urlaub, Teilzeit, Schwerbehinderung & Resturlaub bei Kündigung.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Urlaubstage — Anspruch & Resturlaub',
    metaDescription: 'Urlaubstage berechnen: Gesetzlicher & vertraglicher Urlaub, Teilzeit, Schwerbehinderung und Resturlaub bei Kündigung — kostenlos.',
    keywords: ['urlaubstage rechner', 'urlaubsanspruch berechnen', 'resturlaub kündigung', 'urlaubsanspruch teilzeit', 'gesetzlicher mindesturlaub', 'zusatzurlaub schwerbehinderung', 'urlaubsabgeltung'],
    icon: '🏖️',
    beispiel: '30 Urlaubstage, 3 von 5 Tagen Teilzeit, Eintritt am 01.04.: Die Wartezeit endet noch im selben Jahr, daher voller Anspruch 30 × 3/5 = 18 Tage. Eintritt am 01.08.: Teilurlaub 18 × 5/12 = 7,5 → 8 Tage (aufgerundet nach § 5 Abs. 2 BUrlG).',
    faq: [
      {
        frage: 'Wie viele Urlaubstage stehen mir gesetzlich zu?',
        antwort: 'Bei einer 5-Tage-Woche mindestens 20 Arbeitstage, bei einer 6-Tage-Woche mindestens 24 Werktage pro Jahr. Das entspricht jeweils 4 Wochen bezahltem Urlaub (§ 3 BUrlG). Viele Arbeitgeber gewähren 28–30 Tage.',
      },
      {
        frage: 'Wie wird der Urlaub bei Teilzeit berechnet?',
        antwort: 'Der Urlaubsanspruch wird proportional zu den Arbeitstagen pro Woche berechnet: Teilzeit-Urlaub = Vollzeit-Urlaubstage × (Teilzeit-Tage ÷ Vollzeit-Tage). Beispiel: 30 Tage Vollzeit, 3-Tage-Woche → 30 × 3/5 = 18 Urlaubstage.',
      },
      {
        frage: 'Was passiert mit meinem Urlaub bei Kündigung?',
        antwort: 'Bei Ausscheiden in der 1. Jahreshälfte (bis 30. Juni) erhalten Sie anteilig 1/12 pro vollem Monat. Bei Ausscheiden in der 2. Jahreshälfte haben Sie Anspruch auf den vollen Jahresurlaub, wenn das Arbeitsverhältnis länger als sechs Monate bestanden hat; sonst ebenfalls 1/12 pro vollem Monat (§ 5 Abs. 1 BUrlG). Maßgeblich ist der letzte Tag des Arbeitsverhältnisses, nicht der Tag der Kündigung. Nicht genommener Urlaub muss finanziell abgegolten werden (§ 7 Abs. 4 BUrlG).',
      },
      {
        frage: 'Wie viel Zusatzurlaub gibt es bei Schwerbehinderung?',
        antwort: 'Schwerbehinderte Menschen (GdB ≥ 50) erhalten eine zusätzliche Arbeitswoche Urlaub: 5 Tage bei einer 5-Tage-Woche, 6 Tage bei einer 6-Tage-Woche (§ 208 SGB IX). Bei Teilzeit richtet sich der Zusatzurlaub nach den Arbeitstagen pro Woche, bei einer 3-Tage-Woche also 3 Tage.',
      },
      {
        frage: 'Wann entsteht der volle Urlaubsanspruch?',
        antwort: 'Der volle Jahresurlaub entsteht, wenn das Arbeitsverhältnis länger als sechs Monate besteht (Wartezeit, § 4 BUrlG). Wer bis zum 30. Juni eintritt, erfüllt die Wartezeit noch im selben Jahr und hat dann Anspruch auf den vollen Jahresurlaub. Wer ab dem 1. Juli eintritt, bekommt für das Eintrittsjahr ein Zwölftel je vollem Beschäftigungsmonat (§ 5 Abs. 1 a BUrlG; BAG, 17.11.2015, 9 AZR 179/15). Vertraglicher Mehrurlaub folgt denselben Regeln, wenn der Arbeitsvertrag ihn nicht ausdrücklich anteilig kürzt.',
      },
      {
        frage: 'Wird der Urlaub auf halbe Tage gerundet?',
        antwort: 'Nein. Aufgerundet wird nach dem Gesetz nur der Teilurlaub, also wenn Sie im Eintritts- oder Austrittsjahr Zwölftel bekommen: Bruchteile ab einem halben Tag werden dann ein voller Tag, etwa 7,5 → 8 Tage (§ 5 Abs. 2 BUrlG). Beim vollen Jahresurlaub bleibt jeder Bruchteil stehen. Bei 28 Urlaubstagen und einer 3-Tage-Woche sind es zum Beispiel 16,8 Tage, nicht 17 (BAG, 23.01.2018, 9 AZR 200/17, und 08.05.2018, 9 AZR 578/17). Der Bruchteil wird zum Beispiel stundenweise gewährt; der Rechner zeigt ihn deshalb mit Nachkommastellen an. Arbeits- oder Tarifvertrag können eine Rundung zu Ihren Gunsten vorsehen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Der gesetzliche Mindesturlaub nach § 3 BUrlG',
        html: `<p>Das Bundesurlaubsgesetz (BUrlG) garantiert jedem Arbeitnehmer einen <strong>bezahlten Mindesturlaub</strong>. Nach § 3 BUrlG beträgt er <strong>24 Werktage</strong> pro Jahr. Werktage sind dabei alle Kalendertage außer Sonn- und gesetzlichen Feiertagen — der Samstag zählt also mit. 24 Werktage entsprechen genau <strong>vier Wochen</strong> Urlaub.</p><p>Weil die meisten Menschen heute an fünf Tagen pro Woche arbeiten, rechnet man die 24 Werktage auf die tatsächlichen Arbeitstage um: Bei einer <strong>5-Tage-Woche sind das 20 Arbeitstage</strong>, bei einer 6-Tage-Woche bleiben es 24. In allen Fällen sind es vier Wochen bezahlte Freistellung. Der Anspruch gilt für alle Arbeitnehmer, Auszubildenden und arbeitnehmerähnlichen Personen. Der Arbeitgeber darf dieses Minimum nie unterschreiten — mehr Urlaub vereinbaren darf er aber jederzeit. Für Jugendliche gelten nach dem Jugendarbeitsschutzgesetz höhere Mindestsätze (30 Werktage unter 16, 27 unter 17 und 25 unter 18 Jahren). Dieser Rechner ermittelt den Anspruch aus Wochenarbeitstagen, Vertragsurlaub, Teilzeit und Beschäftigungsdauer. Er ersetzt keine Rechtsberatung.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Gesetzlicher Mindesturlaub nach Arbeitswoche',
        kopf: ['Arbeitswoche', 'Mindesturlaub (§ 3 BUrlG)', 'in Arbeitstagen'],
        zeilen: [
          ['6-Tage-Woche', '24 Werktage', '24 Arbeitstage'],
          ['5-Tage-Woche', '24 Werktage', '20 Arbeitstage'],
          ['4-Tage-Woche', '24 Werktage', '16 Arbeitstage'],
          ['3-Tage-Woche', '24 Werktage', '12 Arbeitstage'],
        ],
        fussnote: 'Das Gesetz nennt einheitlich 24 Werktage (alle Tage außer Sonn-/Feiertagen). Umgerechnet auf die tatsächlichen Arbeitstage ergeben sich immer dieselben vier Wochen Urlaub — nur die Zahl der Tage unterscheidet sich je nach Verteilung der Arbeitswoche.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Vollzeit, 5-Tage-Woche: gesetzlich vs. vertraglich',
        schritte: [
          { label: 'Gesetzlicher Mindesturlaub (5-Tage-Woche)', formel: '24 Werktage × 5/6', ergebnis: '20 Arbeitstage = 4 Wochen' },
          { label: 'Typischer vertraglicher Urlaub', formel: 'in der Praxis oft 28–30 Tage', ergebnis: '30 Tage = 6 Wochen' },
          { label: 'Vorteil über dem Gesetz', formel: '30 − 20', ergebnis: '10 Tage zusätzlich' },
        ],
        fazit: 'Gesetzlich stehen einer Vollzeitkraft in der 5-Tage-Woche 20 Arbeitstage (vier Wochen) zu. In der Praxis liegt der vertragliche Urlaub meist höher — 28 bis 30 Tage sind verbreitet, viele Tarifverträge sehen 30 Tage (sechs Wochen) vor. Was im Arbeits- oder Tarifvertrag steht, gilt, solange es das gesetzliche Minimum nicht unterschreitet. Der Rechner zeigt deshalb beide Größen: den vertraglichen Anspruch, den man einträgt, und das gesetzliche Minimum als Vergleich. Gut zu wissen: Der gesetzliche Mindesturlaub und ein eventueller vertraglicher Mehrurlaub können rechtlich unterschiedlich behandelt werden — etwa beim Verfall am Jahresende. Wer genau wissen will, welcher Teil seines Urlaubs welchen Regeln unterliegt, schaut in den Arbeits- oder Tarifvertrag.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Teilzeit, 3-Tage-Woche: anteiliger Anspruch',
        schritte: [
          { label: 'Vollzeit-Urlaub (5-Tage-Woche)', formel: '30 Tage', ergebnis: '30 Tage' },
          { label: 'Teilzeit-Faktor (3 von 5 Tagen)', formel: '3 ÷ 5', ergebnis: '0,6' },
          { label: 'Urlaubstage Teilzeit', formel: '30 × 0,6', ergebnis: '18 Tage' },
          { label: 'In Wochen umgerechnet', formel: '18 ÷ 3', ergebnis: '6 Wochen' },
        ],
        fazit: 'Bei Teilzeit zählt die Verteilung auf die Wochentage, nicht die tägliche Stundenzahl. Wer an drei statt fünf Tagen arbeitet, erhält mit 18 statt 30 Tagen zwar weniger Urlaubstage — die Urlaubsdauer bleibt aber gleich: 18 ÷ 3 = sechs Wochen, genau wie bei Vollzeit (30 ÷ 5). Niemand wird durch Teilzeit beim Urlaub benachteiligt; die Tage werden nur proportional umgerechnet. Wer an mehr Stunden pro Tag, aber weniger Tagen arbeitet, bekommt entsprechend weniger Tage bei gleicher Wochenzahl. Ändert sich die Zahl der Arbeitstage während des Jahres, wird der Jahresurlaub für jeden Zeitraum getrennt berechnet (BAG, 19.03.2019, 9 AZR 406/17). Bei einem Wechsel von fünf auf drei Tage zum 1. Juli sind das 30 ÷ 2 + 18 ÷ 2 = 15 + 9 = 24 Tage. Der Urlaub aus der Vollzeit wird dabei nicht gekürzt, auch wenn Sie ihn erst in der Teilzeit nehmen (BAG, 10.02.2015, 9 AZR 53/14 (F)). Diesen Fall rechnet der Rechner nicht: Rechnen Sie jeden Zeitraum einzeln und zählen Sie die Tage zusammen.',
      },
      {
        typ: 'text',
        titel: 'Anteiliger Urlaub bei Ein- und Austritt unterm Jahr',
        html: `<p>Wer nicht das ganze Kalenderjahr beschäftigt ist, hat nicht automatisch nur einen anteiligen Urlaubsanspruch. Entscheidend ist die <strong>Wartezeit</strong>: Der volle Jahresurlaub entsteht, sobald das Arbeitsverhältnis länger als <strong>sechs Monate</strong> besteht (§ 4 BUrlG). Wer bis zum 30. Juni eintritt, erfüllt sie noch im selben Jahr und bekommt den vollen Jahresurlaub. Nur in drei Fällen gilt die <strong>Zwölftelung</strong> nach § 5 Abs. 1 BUrlG — ein Zwölftel des Jahresurlaubs je vollem Beschäftigungsmonat: bei Eintritt ab dem 1. Juli für das Eintrittsjahr, bei Austritt vor erfüllter Wartezeit und bei Austritt in der <strong>ersten Jahreshälfte</strong> (bis 30. Juni). Wer in der <strong>zweiten Jahreshälfte</strong> ausscheidet und die Wartezeit erfüllt hat, behält den vollen Jahresurlaub.</p><p>Beim Teilurlaub werden Bruchteile von mindestens einem halben Tag auf volle Tage aufgerundet (§ 5 Abs. 2 BUrlG). Kleinere Bruchteile bleiben stehen. Beim vollen Jahresurlaub und beim vertraglichen Mehrurlaub wird gar nicht gerundet, solange Arbeits- oder Tarifvertrag nichts anderes vorsehen (BAG, 23.01.2018, 9 AZR 200/17). Als voller Monat zählt jeder Monatszeitraum, der vollständig im Arbeitsverhältnis liegt — bei Eintritt am 15. April also 15. April bis 14. Mai usw.; angebrochene Monate bleiben außer Betracht. Vertraglicher Mehrurlaub folgt denselben Regeln, sofern der Arbeitsvertrag ihn nicht ausdrücklich anteilig kürzt (Zwölftelungsklausel) — auch das bildet der Rechner ab. Sonderfälle der Rechtsprechung kann er nicht ersetzen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Eintritt im Mai oder im August: voller Urlaub oder Zwölftelung',
        schritte: [
          { label: 'Jahresurlaub bei Vollzeit', formel: '30 Tage', ergebnis: '30 Tage' },
          { label: 'Eintritt 01.05.: Wartezeit endet 31.10.', formel: '§ 4 BUrlG', ergebnis: 'voller Anspruch 30 Tage' },
          { label: 'Eintritt 01.08.: Wartezeit endet erst im Folgejahr', formel: '30 ÷ 12 × 5 volle Monate', ergebnis: '12,5 → 13 Tage' },
          { label: 'Eintritt 01.05., Vertrag zwölftelt den Mehrurlaub', formel: '20 + 10 ÷ 12 × 8', ergebnis: '26,67 Tage' },
        ],
        fazit: 'Bei Eintritt am 1. Mai ist die sechsmonatige Wartezeit am 31. Oktober erfüllt; danach entsteht der volle Jahresurlaub von 30 Tagen — eine Zwölftelung gibt es nicht. Bei Eintritt am 1. August endet die Wartezeit erst im Folgejahr, deshalb gilt § 5 Abs. 1 a BUrlG: fünf volle Monate ergeben 30 ÷ 12 × 5 = 12,5 Tage, aufgerundet 13. Sieht der Arbeitsvertrag ausdrücklich vor, dass der Mehrurlaub über den gesetzlichen 20 Tagen im Eintrittsjahr anteilig gekürzt wird, bleiben bei Eintritt im Mai 20 + 10 × 8/12 = 26,67 Tage. Aufgerundet wird hier nicht, denn das ist kein Teilurlaub nach § 5 Abs. 1 BUrlG. So rechnet der Rechner. Dies ist keine Rechtsberatung.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Austritt im August: voller Anspruch (2. Jahreshälfte)',
        schritte: [
          { label: 'Jahresurlaub', formel: '30 Tage', ergebnis: '30 Tage' },
          { label: 'Austritt 31.08. → zweite Jahreshälfte (ab Juli)', formel: '§ 5 Abs. 1 BUrlG', ergebnis: 'voller Anspruch 30 Tage' },
          { label: 'Bereits genommen', formel: '30 − 12', ergebnis: '18 Resturlaubstage' },
        ],
        fazit: 'Wer in der zweiten Jahreshälfte ausscheidet und die sechsmonatige Wartezeit erfüllt hat, behält den vollen Jahresurlaub — hier 30 Tage. Nach Abzug der bereits genommenen 12 Tage bleiben 18 Resturlaubstage. Wären sie nicht mehr nehmbar, müssten sie nach § 7 Abs. 4 BUrlG in Geld abgegolten werden. Bei Austritt in der ersten Jahreshälfte (bis Juni) gilt dagegen die Zwölftelung. Der Rechner entscheidet im Modus Resturlaub anhand des Austrittsmonats und setzt die erfüllte Wartezeit voraus; im Modus Urlaubsanspruch prüft er sie, wenn Sie Eintritt und Austritt angeben. Ein häufiger Irrtum: Der volle Anspruch bei Austritt in der zweiten Jahreshälfte bedeutet nicht, dass der Arbeitgeber den Urlaub kürzen darf, weil das Arbeitsverhältnis ja endet — das Gesetz gewährt ihn bewusst ungekürzt. Umgekehrt kann der Arbeitgeber verlangen, dass offener Urlaub vor dem Austritt genommen wird, statt ihn auszuzahlen.',
      },
      {
        typ: 'text',
        titel: 'Übertragung und Verfall — § 7 Abs. 3 BUrlG',
        html: `<p>Urlaub ist nach § 7 Abs. 3 BUrlG grundsätzlich <strong>im laufenden Kalenderjahr</strong> zu nehmen. Was bis zum 31. Dezember nicht genommen wurde, verfällt im Grundsatz. Eine <strong>Übertragung ins Folgejahr</strong> ist nur möglich, wenn <strong>dringende betriebliche</strong> oder <strong>in der Person des Arbeitnehmers liegende Gründe</strong> sie rechtfertigen — etwa volle Auftragsbücher oder eine längere Krankheit.</p><p>Im Fall der Übertragung muss der Urlaub in den <strong>ersten drei Monaten</strong> des Folgejahres genommen werden, also bis zum <strong>31. März</strong>. Danach verfällt er. Eine wichtige Ausnahme hat die Rechtsprechung gesetzt: Der Urlaub verfällt nur, wenn der Arbeitgeber den Arbeitnehmer rechtzeitig und konkret aufgefordert hat, den Urlaub zu nehmen, und auf den drohenden Verfall hingewiesen hat (siehe Warnhinweis). Bei langer Krankheit gilt zudem eine verlängerte Frist von 15 Monaten nach Ende des Urlaubsjahres. Dieser Rechner bildet die Stichtage ab, ersetzt aber keine Rechtsberatung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Resturlaub ins Folgejahr übertragen',
        schritte: [
          { label: 'Jahresurlaub', formel: '30 Tage', ergebnis: '30 Tage' },
          { label: 'Bis zum 31.12. genommen', formel: '30 − 22', ergebnis: '8 Resttage' },
          { label: 'Übertragung nur bei dringenden Gründen (§ 7 Abs. 3)', formel: 'zu nehmen bis 31.03.', ergebnis: '8 Tage übertragbar' },
          { label: 'Nicht bis 31.03. genommen', formel: 'grundsätzlich Verfall', ergebnis: 'außer AG-Hinweis fehlte' },
        ],
        fazit: 'Von 30 Tagen sind 22 genommen, 8 bleiben zum Jahresende offen. Ohne Übertragungsgrund würden sie am 31.12. verfallen; liegt ein dringender betrieblicher oder persönlicher Grund vor, verlängert sich die Frist bis zum 31. März. Entscheidend ist aber die Rechtsprechung: Hat der Arbeitgeber nicht rechtzeitig auf den drohenden Verfall hingewiesen, bleibt der Resturlaub bestehen und verfällt nicht. Wer offene Urlaubstage hat, sollte sie früh einplanen — und im Streitfall die Hinweispflicht des Arbeitgebers prüfen.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Verfall nur bei Hinweis des Arbeitgebers (EuGH/BAG)',
        text: 'Nach der Rechtsprechung von EuGH und Bundesarbeitsgericht verfällt gesetzlicher Urlaub am Jahresende (bzw. zum 31. März) nur dann, wenn der Arbeitgeber seiner Mitwirkungsobliegenheit nachgekommen ist: Er muss den Arbeitnehmer rechtzeitig und klar auffordern, den Urlaub zu nehmen, und ausdrücklich auf den drohenden Verfall hinweisen. Unterlässt er das, bleibt der Urlaubsanspruch bestehen und kann sich über Jahre ansammeln. Bei langer Erkrankung verfällt Urlaub erst 15 Monate nach Ende des Urlaubsjahres. Diese Angaben geben die geltende Rechtslage wieder und sind keine Rechtsberatung — im Einzelfall hilft eine Gewerkschaft oder Fachanwältin für Arbeitsrecht.',
      },
      {
        typ: 'checkliste',
        titel: 'Urlaubsanspruch Schritt für Schritt prüfen',
        punkte: [
          'Arbeits- oder Tarifvertrag prüfen: Wie viele Urlaubstage sind vereinbart? (mindestens das gesetzliche Minimum)',
          'Arbeitstage pro Woche festhalten — sie bestimmen die Umrechnung zwischen Werk- und Arbeitstagen.',
          'Bei Teilzeit den Anteil der Wochenarbeitstage einrechnen (proportionale Umrechnung).',
          'Bei Eintritt ab 1. Juli, Austritt vor Ablauf der Wartezeit oder Austritt bis 30. Juni die vollen Beschäftigungsmonate zählen (Zwölftelung, § 5 BUrlG); sonst gilt der volle Jahresurlaub.',
          'Schwerbehinderung mit GdB ≥ 50? Dann eine zusätzliche Arbeitswoche berücksichtigen (5 Tage bei 5-Tage-Woche, 6 bei 6-Tage-Woche).',
          'Resturlaub vor Jahresende einplanen — sonst droht Verfall (außer der Arbeitgeber hat nicht hingewiesen).',
          'Bei Kündigung: nicht genommenen Urlaub abgelten lassen (§ 7 Abs. 4 BUrlG).',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Vertraglicher Urlaub darf über dem Gesetz liegen',
        text: 'Das BUrlG legt nur die Untergrenze fest. Arbeits- und Tarifverträge gewähren oft deutlich mehr als die gesetzlichen vier Wochen — 28 bis 30 Tage sind in vielen Branchen üblich, manche Tarifverträge gehen darüber hinaus. Maßgeblich für den eigenen Anspruch ist immer die günstigste Regelung. Wichtig ist die Unterscheidung zwischen gesetzlichem und vertraglichem Mehrurlaub: Für den gesetzlichen Teil gelten die strengen Verfalls- und Abgeltungsregeln; beim vertraglichen Mehrurlaub können Arbeitgeber abweichende Regelungen treffen, etwa einen früheren Verfall — aber nur, wenn der Vertrag das klar vorsieht.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Schwerbehinderung: 5 Tage Zusatzurlaub (§ 208 SGB IX)',
        text: 'Schwerbehinderte Menschen mit einem Grad der Behinderung von mindestens 50 haben nach § 208 SGB IX Anspruch auf eine Arbeitswoche zusätzlichen Urlaub — bei einer 5-Tage-Woche also 5 Tage, bei abweichender Verteilung anteilig (z. B. 3 Tage bei einer 3-Tage-Woche). Der Zusatzurlaub kommt zum gesetzlichen und vertraglichen Urlaub hinzu. Gleichgestellte Menschen (Grad der Behinderung 30 bis 49 mit Gleichstellung) haben diesen Anspruch nicht. Der Rechner berücksichtigt den Zusatzurlaub auf Wunsch automatisch. Besteht die Schwerbehinderung nicht das ganze Jahr, gibt es ein Zwölftel des Zusatzurlaubs je vollem Monat, Bruchteile ab einem halben Tag werden aufgerundet (§ 208 Abs. 2 SGB IX). Diesen Fall rechnet der Rechner nicht.',
      },
    ],
    quellen: [
      {
        titel: '§ 3 BUrlG: Dauer des Urlaubs',
        url: 'https://www.gesetze-im-internet.de/burlg/__3.html',
        hinweis: 'Mindesturlaub 24 Werktage (= 4 Wochen).',
      },
      {
        titel: '§ 5 BUrlG: Teilurlaub',
        url: 'https://www.gesetze-im-internet.de/burlg/__5.html',
        hinweis: 'Ein Zwölftel je vollem Monat; Bruchteile ab einem halben Tag werden aufgerundet (Abs. 2).',
      },
      {
        titel: 'BAG, 19.03.2019, 9 AZR 406/17: Urlaub bei wechselnden Arbeitstagen',
        url: 'https://www.bundesarbeitsgericht.de/entscheidung/9-azr-406-17/',
        hinweis: 'Jeder Zeitraum des Jahres wird mit seinen Arbeitstagen berechnet (Leitsatz 1).',
      },
      {
        titel: 'BAG, 10.02.2015, 9 AZR 53/14 (F): Wechsel von Vollzeit in Teilzeit',
        url: 'https://www.bundesarbeitsgericht.de/wp-content/uploads/2021/01/9-AZR-53-14--F.pdf',
        hinweis: 'In Vollzeit erworbener Urlaub darf nicht gekürzt werden; im Anschluss an EuGH, 13.06.2013, C-415/12.',
      },
      {
        titel: 'BAG, 08.05.2018, 9 AZR 578/17: Rundung von Urlaubstagen',
        url: 'https://www.bundesarbeitsgericht.de/entscheidung/9-azr-578-17/',
        hinweis: 'Ohne Rundungsvorschrift bleiben Bruchteile stehen (Rn. 11, mit Verweis auf 9 AZR 200/17, Rn. 30 ff.).',
      },
      {
        titel: '§ 7 BUrlG: Zeitpunkt, Übertragbarkeit und Abgeltung',
        url: 'https://www.gesetze-im-internet.de/burlg/__7.html',
        hinweis: 'Übertragung bis 31.03., Verfall, Abgeltung bei Beendigung.',
      },
    ],
    affiliate: [
      { programId: 'ks-auxilia', context: 'urlaubstage' },
      { programId: 'hotelde', context: 'urlaubstage', variant: 'compact' },
    ],
  },
  {
    slug: 'ueberstunden-rechner',
    letzteAktualisierung: '2026-10-29',
    titel: 'Überstunden-Rechner',
    beschreibung: 'Überstunden berechnen: Pro Woche, Monat und Jahr mit Vergütung, Zuschlag und Stundenlohn-Ermittlung.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Überstunden-Rechner 2026 — Zuschläge & Lohn',
    metaDescription: 'Überstunden berechnen ✓ Pro Woche, Monat & Jahr ✓ Vergütung mit Zuschlag ✓ Stundenlohn ermitteln. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['überstunden rechner', 'überstunden berechnen', 'überstundenvergütung', 'überstundenzuschlag', 'stundenlohn berechnen', 'minusstunden', 'mehrarbeit berechnen'],
    icon: '⏰',
    beispiel: '45 Std. tatsächlich, 40 Std. vertraglich → 5 Überstunden/Woche. Bei 3.500 € Gehalt und 25% Zuschlag: 5 × 25,24 € = 126,20 € brutto.',
    // W19-Goldstandard: ueberstunden-rechner auf volle Tiefe (15 Bausteine, ~1.560 W),
    // Leitformat „beispielrechnung" 4× dominant. Werte aus lib/berechnungen/ueberstunden.ts
    // gespiegelt: Überstunden = tatsächlich − vertraglich; proMonat × 4,33; Stundenlohn =
    // Brutto ÷ Monatsstunden; Überstundenlohn × (1+Zuschlag); Freizeitausgleich = Std ÷ Tagesstd.
    // Kanonisches Beispiel 3.500 €/173,33 h → 20,19 €/Std (deckungsgleich beispiel-Feld).
    // YMYL: KEIN gesetzlicher Pflichtzuschlag — nur Vertrag/Tarif; ArbZG-Grenzen bleiben;
    // keine Rechtsberatung. erklaerung + FAQ bleiben Fallback (bereits YMYL-korrekt).
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Überstunden — was zählt und was vergütet wird',
        html: `<p>Überstunden sind die Arbeitszeit, die <strong>über die vertraglich vereinbarte</strong> Wochen- oder Monatsarbeitszeit hinausgeht. Entscheidend ist die individuelle Arbeitszeit aus dem Arbeitsvertrag — nicht die gesetzliche Höchstgrenze.</p><p>Die Berechnung ist einfach: <strong>tatsächliche Arbeitszeit minus vertragliche Arbeitszeit</strong>. Wer bei 40 Vertragsstunden 45 Stunden arbeitet, hat 5 Überstunden pro Woche. Für den Monat wird der Wochenwert mit 4,33 multipliziert (52 Wochen ÷ 12 Monate).</p><p>Nicht jede Mehrarbeit wird aber automatisch bezahlt. Einen Vergütungsanspruch begründen in der Regel nur <strong>angeordnete oder vom Arbeitgeber gebilligte (geduldete)</strong> Überstunden. Wer freiwillig länger bleibt, hat meist keinen Anspruch. Und: Die Beweislast für geleistete Überstunden liegt beim Arbeitnehmer — Dokumentation ist deshalb der Schlüssel. Begrifflich werden „Überstunden" (über die individuelle Arbeitszeit) und „Mehrarbeit" (über die tarifliche oder gesetzliche Höchstarbeitszeit) im Alltag meist synonym verwendet. Dieser Rechner zeigt sowohl die Stundenzahl als auch eine mögliche Vergütung — wahlweise pro Woche, pro Monat oder für einen frei gewählten Zeitraum.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Überstunden-Vergütung ohne Zuschlag',
        schritte: [
          { label: 'Stundenlohn aus Bruttogehalt', formel: '3.500 € ÷ 173,33 Std.', ergebnis: '≈ 20,19 €/Std.' },
          { label: '10 Überstunden im Monat, 0 % Zuschlag', formel: '10 × 20,19 €', ergebnis: '≈ 201,92 € brutto' },
        ],
        fazit: 'Ohne vereinbarten Zuschlag wird jede Überstunde mit dem normalen Stundenlohn vergütet. Der Stundenlohn ergibt sich aus Bruttomonatsgehalt geteilt durch die Monatsstunden (bei 40 Std./Woche: 173,33 Std.). Die Auszahlung ist normales Arbeitsentgelt und wird regulär versteuert und sozialversichert — netto bleiben je nach Steuerklasse spürbar weniger als die 201,92 € brutto übrig.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit 25 % vertraglichem Zuschlag',
        schritte: [
          { label: 'Überstundenlohn mit 25 % Zuschlag', formel: '20,19 € × 1,25', ergebnis: '≈ 25,24 €/Std.' },
          { label: '10 Überstunden im Monat', formel: '10 × 25,24 €', ergebnis: '≈ 252,40 € brutto' },
        ],
        fazit: 'Ein Zuschlag von 25 % erhöht den Stundenlohn für die Mehrarbeit. Wichtig: Dieser Zuschlag ist nicht gesetzlich vorgeschrieben — er gilt nur, wenn er im Arbeits- oder Tarifvertrag vereinbart ist. Im Beispiel bringen 10 Überstunden statt 201,92 € nun 252,40 € brutto, also rund 50 € mehr.',
      },
      {
        typ: 'tabelle',
        titel: 'Zuschlag-Szenarien im Vergleich (Stundenlohn 20,19 €, 10 Überstunden)',
        kopf: ['Zuschlag', 'Überstundenlohn', 'Vergütung (10 Std.)'],
        zeilen: [
          ['0 % (Pauschalabgeltung/keine Vereinbarung)', '20,19 €/Std.', '201,92 €'],
          ['25 % (häufig in Tarifverträgen)', '25,24 €/Std.', '252,40 €'],
          ['50 % (Sonn-/Feiertag, Nacht)', '30,29 €/Std.', '302,88 €'],
          ['100 % (selten, unzumutbare Zeiten)', '40,38 €/Std.', '403,84 €'],
        ],
        fussnote: 'Die Zuschlagssätze sind branchenübliche Praxiswerte, keine gesetzlichen Vorgaben. Ob und in welcher Höhe ein Zuschlag gilt, steht ausschließlich im Arbeits-, Tarifvertrag oder in einer Betriebsvereinbarung. Die Tabelle zeigt nur die Brutto-Vergütung — netto bleibt nach Steuer und Sozialabgaben weniger übrig; im Rechner selbst lässt sich der Netto-Betrag über Steuerklasse und Bundesland genauer ermitteln.',
      },
      {
        typ: 'text',
        titel: 'Vergütung oder Freizeitausgleich?',
        html: `<p>Überstunden können auf zwei Wegen ausgeglichen werden: durch <strong>Auszahlung</strong> oder durch <strong>Freizeitausgleich</strong>. Welcher Weg gilt, richtet sich nach Arbeits- oder Tarifvertrag.</p><p>Beim <strong>Freizeitausgleich</strong> werden die Mehrstunden später als freie Zeit abgebummelt — häufig über ein Arbeitszeit- oder Gleitzeitkonto. Das ist in der Praxis die häufigste Variante. Bei der <strong>Auszahlung</strong> wird die Mehrarbeit finanziell vergütet; nach § 612 BGB ist eine Vergütung geschuldet, wenn sie den Umständen nach zu erwarten war.</p><p>Ohne abweichende Regelung im Vertrag kann der Arbeitgeber meist einseitig bestimmen, ob ausgezahlt oder ausgeglichen wird. Wichtig: Auch beim Freizeitausgleich zählen dieselben Stunden — 8 Überstunden bei einem 8-Stunden-Tag ergeben einen freien Tag. Ein Zuschlag (z. B. 25 %) erhöht je nach Vereinbarung entweder den ausgezahlten Betrag oder die gutgeschriebene Freizeit. Für viele Beschäftigte ist der Freizeitausgleich attraktiver, weil ausgezahlte Überstunden voll versteuert und sozialversichert werden, während freie Zeit „brutto wie netto" zur Verfügung steht — ein Aspekt, der bei der Wahl des Ausgleichswegs oft unterschätzt wird.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Auszahlung vs. Freizeitausgleich',
        spalteA: 'Auszahlung',
        spalteB: 'Freizeitausgleich',
        zeilen: [
          { kriterium: 'Form', a: 'Geld (Stundenlohn × ggf. Zuschlag)', b: 'Freie Zeit (Stunden gutgeschrieben)' },
          { kriterium: 'Steuer & Sozialabgaben', a: 'voll abgaben­pflichtig', b: 'keine zusätzliche Abgabe auf Freizeit' },
          { kriterium: 'Verbreitung', a: 'seltener, oft ohne Zeitkonto', b: 'Praxis-Standard (Gleitzeit-/Arbeitszeitkonto)' },
          { kriterium: 'Wer entscheidet', a: 'meist Arbeitgeber, wenn Vertrag schweigt', b: 'meist Arbeitgeber, wenn Vertrag schweigt' },
          { kriterium: 'Rechtsgrundlage', a: '§ 612 BGB (Vergütung zu erwarten)', b: 'Arbeits-/Tarifvertrag, Betriebsvereinbarung' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Freizeitausgleich statt Auszahlung',
        schritte: [
          { label: 'Tagesstunden bei 40-Std.-Woche', formel: '40 Std. ÷ 5 Tage', ergebnis: '8 Std./Tag' },
          { label: '20 angesammelte Überstunden', formel: '20 Std. ÷ 8 Std.', ergebnis: '2,5 Ausgleichstage' },
        ],
        fazit: 'Wer 20 Überstunden auf dem Arbeitszeitkonto hat, kann sie bei einem 8-Stunden-Tag in 2,5 freie Tage umwandeln. Beim reinen Stundenausgleich (1:1) bleibt ein eventueller Zuschlag außen vor — ob Zuschlagsstunden auch dem Zeitkonto gutgeschrieben werden, hängt von der Vereinbarung ab.',
      },
      {
        typ: 'text',
        titel: 'Gibt es einen gesetzlichen Überstundenzuschlag?',
        html: `<p>Die kurze Antwort: <strong>Nein.</strong> In Deutschland gibt es <strong>keinen gesetzlichen Anspruch</strong> auf einen Überstundenzuschlag. Ob und in welcher Höhe ein Zuschlag gezahlt wird, ergibt sich ausschließlich aus <strong>Arbeitsvertrag, Tarifvertrag oder Betriebsvereinbarung</strong>.</p><p>Übliche Sätze in der Praxis sind 25 % für reguläre Überstunden und 50 % für Sonn-, Feiertags- oder Nachtarbeit — das sind branchenübliche Werte, keine Vorschriften. Verbreitet ist auch die <strong>Pauschalabgeltung</strong>: „Mit dem Gehalt sind alle Überstunden abgegolten." Solche Klauseln sind aber nur wirksam, wenn klar geregelt ist, wie viele Überstunden umfasst sind; pauschale „alle Überstunden"-Klauseln sind nach der Rechtsprechung oft unwirksam, besonders bei niedrigeren Gehältern.</p><p>Steuerlich gilt: Überstundenvergütung ist normales Arbeitsentgelt. Nur echte Sonn-, Feiertags- und Nachtzuschläge können nach § 3b EStG begrenzt steuerfrei sein — die Mehrarbeit selbst nicht. Dieser Rechner bildet keinen automatischen Pflichtzuschlag ab; der Prozentsatz ist frei wählbar.</p>`,
      },
      {
        typ: 'text',
        titel: 'Pauschalabgeltung im Arbeitsvertrag — wann sie wirksam ist',
        html: `<p>Viele Arbeitsverträge enthalten eine Klausel wie „Überstunden sind mit dem Gehalt abgegolten". Ob das wirklich gilt, hängt entscheidend von der <strong>Formulierung</strong> ab — und ist häufiger unwirksam, als Arbeitgeber annehmen.</p><p>Eine pauschale Klausel ohne Mengenangabe ist nach der Rechtsprechung des Bundesarbeitsgerichts oft <strong>intransparent und damit unwirksam</strong>: Der Arbeitnehmer kann bei Vertragsschluss nicht erkennen, welche Belastung auf ihn zukommt. Eher Bestand haben Klauseln mit einer <strong>konkreten Obergrenze</strong>, etwa „bis zu 10 Überstunden pro Monat sind mit dem Gehalt abgegolten".</p><p>Eine Sonderrolle spielen <strong>Höherverdiener</strong>: Wer deutlich über der Beitragsbemessungsgrenze verdient oder eine leitende Position innehat, bei dem kann die Erwartung einer gesonderten Vergütung nach § 612 BGB entfallen — Mehrarbeit gilt dann oft als Teil des Gesamtpakets. Bei tariflich oder gering bezahlten Beschäftigten ist eine Pauschalabgeltung dagegen kaum durchsetzbar. Im Zweifel lohnt der genaue Blick in den Vertrag; diese Seite ersetzt keine Rechtsberatung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Monats- und Jahresbetrachtung hochgerechnet',
        schritte: [
          { label: 'Überstunden pro Woche', formel: '45 Std. − 40 Std.', ergebnis: '5 Std./Woche' },
          { label: 'Hochrechnung auf den Monat', formel: '5 × 52 ÷ 12', ergebnis: '≈ 21,67 Std./Monat' },
          { label: 'Hochrechnung auf das Jahr', formel: '5 × 52', ergebnis: '260 Std./Jahr' },
          { label: 'In Arbeitstagen (8-Std.-Tag)', formel: '260 ÷ 8', ergebnis: '32,5 Tage' },
        ],
        fazit: 'Aus scheinbar harmlosen 5 Überstunden pro Woche werden über das Jahr 260 Stunden — mehr als 32 zusätzliche Arbeitstage. Die Jahresbetrachtung macht sichtbar, wie sich regelmäßige Mehrarbeit summiert, und ist oft das stärkste Argument für eine klare Regelung zu Ausgleich oder Auszahlung.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Minusstunden — wenn weniger als vertraglich gearbeitet wird',
        schritte: [
          { label: 'Tatsächlich unter Vertrag', formel: '38 Std. − 40 Std.', ergebnis: '−2 Std./Woche' },
          { label: 'Hochrechnung auf den Monat', formel: '−2 × 52 ÷ 12', ergebnis: '≈ −8,67 Std.' },
        ],
        fazit: 'Liegt die tatsächliche unter der vertraglichen Arbeitszeit, entstehen Minusstunden. Ob sie nachgearbeitet werden müssen, hängt von der Ursache ab: Bei angeordneter Kurzarbeit oder fehlender Arbeitszuweisung durch den Arbeitgeber dürfen Minusstunden in der Regel nicht einseitig dem Arbeitnehmer angelastet werden — das ist Betriebsrisiko (§ 615 BGB). Bei selbst gewähltem früheren Gehen ist hingegen ein Ausgleich üblich.',
      },
      {
        typ: 'tabelle',
        titel: 'Arbeitszeitgesetz: Grenzen, die auch für Überstunden gelten',
        kopf: ['Grenze', 'Wert', 'Rechtsgrundlage'],
        zeilen: [
          ['Tägliche Höchstarbeitszeit', '8 Std. (auf 10 verlängerbar*)', '§ 3 ArbZG'],
          ['Ausgleich für 10-Std.-Tage', 'Ø 8 Std. über 6 Monate / 24 Wochen', '§ 3 ArbZG'],
          ['Mindestruhezeit zwischen Schichten', '11 Std.', '§ 5 ArbZG'],
          ['Werktage (Arbeitszeitgesetz)', 'Mo–Sa (6 Tage)', '§ 3 ArbZG'],
          ['Sonn- und Feiertagsarbeit', 'grundsätzlich verboten (Ausnahmen)', '§§ 9–10 ArbZG'],
        ],
        fussnote: '*Die Verlängerung auf 10 Std./Tag ist nur zulässig, wenn im Schnitt über 6 Monate (24 Wochen) 8 Std./Werktag nicht überschritten werden. Überstunden heben diese Grenzen nicht auf — auch angeordnete Mehrarbeit muss im Rahmen des ArbZG bleiben.',
      },
      {
        typ: 'statistik',
        titel: 'Überstunden in Deutschland (Größenordnung)',
        werte: [
          { label: 'Bezahlte Überstunden / Jahr', wert: '~1,3 Mrd Std.', hinweis: 'Größenordnung, IAB-Erhebungen' },
          { label: 'Unbezahlte Überstunden / Jahr', wert: '~0,8 Mrd Std.', hinweis: 'etwa gleiche Größenordnung' },
          { label: 'Anteil unbezahlter Mehrarbeit', wert: '~40 %', hinweis: 'der gesamten Überstunden' },
          { label: 'Ø je Vollzeitkraft', wert: '~1 Std./Woche', hinweis: 'stark branchenabhängig' },
        ],
      },
      {
        typ: 'text',
        titel: 'Überstunden richtig dokumentieren und geltend machen',
        html: `<p>Weil die <strong>Beweislast</strong> beim Arbeitnehmer liegt, entscheidet die Dokumentation oft darüber, ob Überstunden bezahlt werden. Wer keine Nachweise hat, steht im Streitfall schlecht da.</p><p>Sinnvoll ist eine <strong>laufende Aufzeichnung</strong>: Datum, Beginn und Ende der Arbeit, Pausen und die konkrete Aufgabe. Hilfreich ist außerdem, die <strong>Anordnung oder Duldung</strong> festzuhalten — etwa eine E-Mail des Vorgesetzten oder ein abgezeichneter Stundenzettel. Reine Anwesenheit ohne erkennbaren Auftrag reicht für einen Anspruch meist nicht.</p><p>Zu beachten sind <strong>Ausschlussfristen</strong>: Viele Arbeits- und Tarifverträge verlangen, dass Ansprüche innerhalb von drei oder sechs Monaten schriftlich geltend gemacht werden. Wird die Frist versäumt, verfällt der Anspruch — unabhängig davon, ob die Überstunden geleistet wurden. Ohne solche Klausel gilt die regelmäßige Verjährung von drei Jahren. Im Zweifel den Anspruch früh und schriftlich anmelden. Hilfreich ist seit dem BAG-Beschluss zur Arbeitszeiterfassung (1 ABR 22/21), dass Arbeitgeber verpflichtet sind, Arbeitszeiten objektiv und verlässlich zu erfassen — auf diese Aufzeichnungen lässt sich im Streitfall zurückgreifen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Überstunden dokumentieren und geltend machen',
        punkte: [
          'Jede Überstunde mit Datum, Beginn, Ende und Pausen notieren.',
          'Anordnung oder Duldung sichern (E-Mail, abgezeichneter Stundenzettel).',
          'Vertrag/Tarif prüfen: Zuschlag, Pauschalabgeltung, Ausschlussfrist?',
          'Wahl klären: Auszahlung oder Freizeitausgleich — wer entscheidet?',
          'ArbZG im Blick: max. 10 Std./Tag, 11 Std. Ruhezeit.',
          'Ansprüche fristgerecht (oft 3–6 Monate) schriftlich anmelden.',
          'Bei Streit oder unklarer Klausel anwaltlichen Rat einholen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kein gesetzlicher Zuschlag — nur Vertrag oder Tarif',
        text: 'Es gibt in Deutschland keinen gesetzlich vorgeschriebenen Überstundenzuschlag. Ein Zuschlag (z. B. 25 oder 50 %) gilt nur, wenn er im Arbeitsvertrag, Tarifvertrag oder einer Betriebsvereinbarung vereinbart ist — der Prozentsatz in diesem Rechner ist frei wählbar und keine Rechtsvorgabe. Überstunden müssen außerdem entweder vergütet oder durch Freizeit ausgeglichen werden; welcher Weg gilt, regelt der Vertrag. Die Grenzen des Arbeitszeitgesetzes (max. 10 Std./Tag, 11 Std. Ruhezeit) gelten unabhängig davon weiter. Diese Seite ist eine Orientierungshilfe und ersetzt keine Rechtsberatung.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Überstunden schriftlich erfassen',
        text: 'Halten Sie geleistete Überstunden zeitnah und schriftlich fest — idealerweise mit Datum, Uhrzeit, Tätigkeit und einem Nachweis, dass die Mehrarbeit angeordnet oder geduldet wurde. Im Streitfall trägt der Arbeitnehmer die Beweislast; lückenlose Aufzeichnungen und abgezeichnete Stundenzettel sind dann Gold wert. Seit dem BAG-Beschluss zur Arbeitszeiterfassung (1 ABR 22/21) sind Arbeitgeber ohnehin verpflichtet, Arbeitszeiten systematisch zu erfassen — ein gutes Argument, eine verlässliche Erfassung einzufordern.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich meine Überstunden?',
        antwort: 'Ziehen Sie die vertraglich vereinbarte Wochenarbeitszeit von der tatsächlich geleisteten Arbeitszeit ab. Beispiel: 45 Stunden gearbeitet minus 40 Stunden vertraglich = 5 Überstunden pro Woche. Für den Monat multiplizieren Sie mit 4,33.',
      },
      {
        frage: 'Habe ich einen Anspruch auf Überstundenzuschlag?',
        antwort: 'Ein gesetzlicher Anspruch auf Überstundenzuschläge existiert nicht. Der Anspruch ergibt sich aus dem Arbeitsvertrag, Tarifvertrag oder einer Betriebsvereinbarung. Übliche Zuschläge liegen bei 25% bis 50%.',
      },
      {
        frage: 'Wie viele Überstunden sind erlaubt?',
        antwort: 'Die tägliche Arbeitszeit darf grundsätzlich 10 Stunden nicht überschreiten (§ 3 ArbZG). Bei einer 8-Stunden-Regelarbeitszeit sind also maximal 2 Überstunden pro Tag zulässig, wenn der 6-Monats-Durchschnitt von 8 Stunden eingehalten wird.',
      },
      {
        frage: 'Können Überstunden verfallen?',
        antwort: 'Ja. Arbeitsverträge und Tarifverträge enthalten oft Ausschlussfristen (z.B. 3 oder 6 Monate), innerhalb derer Überstunden geltend gemacht werden müssen. Ohne solche Klauseln gilt die gesetzliche Verjährungsfrist von 3 Jahren.',
      },
      {
        frage: 'Muss ich Überstunden leisten wenn der Chef es verlangt?',
        antwort: 'Grundsätzlich nur, wenn der Arbeitsvertrag oder Tarifvertrag eine entsprechende Klausel enthält. In Notfällen (z.B. Naturkatastrophen, drohende Schäden) kann der Arbeitgeber auch ohne vertragliche Grundlage Überstunden anordnen (§ 14 ArbZG).',
      },
      {
        frage: 'Wie werden Überstunden versteuert?',
        antwort: 'Überstundenvergütung ist normales Arbeitsentgelt und wird regulär versteuert und sozialversichert. Es gibt keinen Steuerfreibetrag für Überstunden. Nur bestimmte Zuschläge (Sonn-, Feiertags- und Nachtarbeit) können nach § 3b EStG steuerfrei sein.',
      },
    ],
    quellen: [
      { titel: '§ 3 ArbZG: Höchstarbeitszeit', url: 'https://www.gesetze-im-internet.de/arbzg/__3.html', hinweis: 'Arbeitszeitgrenzen' },
      { titel: '§ 612 BGB: Vergütung', url: 'https://www.gesetze-im-internet.de/bgb/__612.html', hinweis: 'Vergütungsanspruch' },
    ],
    affiliate: [
      { programId: 'ks-auxilia', context: 'ueberstunden' },
      { programId: 'lexware', context: 'ueberstunden', variant: 'compact' },
    ],
  },
  {
    slug: 'pendlerpauschale-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Pendlerpauschale-Rechner',
    beschreibung: 'Pendlerpauschale 2026 berechnen: Entfernungspauschale, Steuerersparnis und Vergleich mit der Homeoffice-Pauschale.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Pendlerpauschale-Rechner — km-Pauschale',
    metaDescription: 'Pendlerpauschale 2026 berechnen ✓ einheitlich 0,38 €/km ab dem ersten Kilometer ✓ Steuerersparnis ✓ Vergleich Homeoffice. Kostenlos mit KI-Erklärung.',
    keywords: ['pendlerpauschale rechner', 'entfernungspauschale 2026', 'pendlerpauschale berechnen', 'fahrtkostenpauschale', 'pendlerpauschale steuerersparnis', 'homeoffice pauschale vergleich', 'km pauschale', 'pendlerpauschale 0,38'],
    icon: '🛣️',
    // W187: vorher „→ 731,50 € Steuerersparnis“ (ohne Arbeitnehmer-Pauschbetrag); (2.090 − 1.230) × 35 % = 301 €
    beispiel: '25 km, 220 Tage, 35 % Grenzsteuersatz, keine weiteren Werbungskosten: 25 × 0,38 € × 220 = 2.090 € Pauschale. Über dem Arbeitnehmer-Pauschbetrag von 1.230 € wirken 860 € → 301 € Steuerersparnis. Ist der Pauschbetrag schon durch andere Werbungskosten ausgeschöpft, sind es bis zu 731,50 €.',
    // W19-Goldstandard (YMYL): pendlerpauschale-rechner auf volle Tiefe (15 Bausteine, ~1.560 W),
    // Leitformat „beispielrechnung" (5× dominant). SSOT aus lib/berechnungen/pendlerpauschale.ts
    // gespiegelt: PENDLERPAUSCHALE_SATZ_2026 = 0,38 €/km ab 1. km (§ 9 Abs. 1 Nr. 4 EStG i.d.F.
    // StÄndG 2025); Höchstbetrag 4.500 €/Jahr außer Pkw (unbegrenzt); HO 6 €/Tag, max 210 Tage
    // (§ 4 Abs. 5 Nr. 6c EStG). Beispielwerte aus der Lib berechnet (20 km/220 T = 1.672 €;
    // 8 km = 668,80 €; 15 km = 1.254 €). Stufenmodell 0,30/0,38 NUR als 2025-Vergleich. 0,45 €
    // nur als geplant (nicht beschlossen). Kein Autorenblock. Keine Steuerberatung. erklaerung Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Pendlerpauschale 2026 — die Reform ab dem ersten Kilometer',
        html: `<p>Die <strong>Pendlerpauschale</strong> (offiziell Entfernungspauschale, § 9 Abs. 1 Nr. 4 EStG) ist ein Werbungskosten-Abzug für den Weg zwischen Wohnung und erster Tätigkeitsstätte. Sie mindert das zu versteuernde Einkommen — die tatsächliche Ersparnis hängt vom persönlichen Grenzsteuersatz ab.</p><p>Zum <strong>1. Januar 2026</strong> wurde die Pauschale reformiert: Seither gilt ein <strong>einheitlicher Satz von 0,38 € pro Entfernungskilometer ab dem ersten Kilometer</strong> (Steueränderungsgesetz 2025). Die bis 2025 geltende Staffelung — 0,30 € für die ersten 20 km, erst ab km 21 dann 0,38 € — ist damit entfallen.</p><p>Davon profitieren vor allem die <strong>Nahpendler</strong>: Wer 10 km einfach pendelt, bekommt jetzt auch auf diese Strecke 0,38 € statt zuvor 0,30 €. Der Satz gilt <strong>verkehrsmittelunabhängig</strong> — ob Auto, Bahn, Fahrrad oder zu Fuß spielt für die Höhe keine Rolle. Maßgeblich ist allein die einfache Entfernung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahres-Pendlerpauschale bei 20 km',
        schritte: [
          { label: 'Einfache Entfernung', formel: '20 km', ergebnis: '20 km' },
          { label: 'Satz pro km (ab 2026)', formel: '0,38 €', ergebnis: '0,38 €' },
          { label: 'Tatsächliche Arbeitstage', formel: '220 Tage', ergebnis: '220' },
          { label: 'Jahres-Pendlerpauschale', formel: '20 × 0,38 € × 220', ergebnis: '1.672 €' },
        ],
        fazit: 'Bei 20 km einfacher Strecke und 220 Arbeitstagen ergeben sich 1.672 € Pendlerpauschale im Jahr. Dieser Betrag mindert als Werbungskosten das zu versteuernde Einkommen — nicht direkt die Steuer.',
      },
      {
        typ: 'tabelle',
        titel: 'Pendlerpauschale 2025 vs. 2026',
        kopf: ['Entfernungsbereich', 'Satz 2025', 'Satz ab 2026'],
        zeilen: [
          ['1.–20. Kilometer', '0,30 €/km', '0,38 €/km'],
          ['ab dem 21. Kilometer', '0,38 €/km', '0,38 €/km'],
          ['einheitlich ab dem 1. km?', 'nein (gestaffelt)', 'ja'],
        ],
        fussnote: 'Die Staffelung 2025 (0,30 € / 0,38 €) wurde mit dem Steueränderungsgesetz 2025 zum 01.01.2026 durch einen einheitlichen Satz von 0,38 € ab dem ersten Kilometer ersetzt. Konkret heißt das für einen Nahpendler mit 12 km und 220 Tagen: 2025 noch 12 × 0,30 € × 220 = 792 €, ab 2026 dagegen 12 × 0,38 € × 220 = 1.003,20 € — gut 211 € mehr pro Jahr. Stand 06/2026.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Von der Pauschale zur echten Steuerersparnis',
        schritte: [
          // W187: vorher „1.672 € × 30 % = 501,60 €“ ohne Arbeitnehmer-Pauschbetrag (§ 9a EStG)
          { label: 'Pendlerpauschale (aus Beispiel oben)', formel: '1.672 €', ergebnis: '1.672 €' },
          { label: 'Arbeitnehmer-Pauschbetrag', formel: 'wird ohnehin abgezogen', ergebnis: '− 1.230 €' },
          { label: 'Zusätzlich wirksam (ohne weitere Werbungskosten)', formel: '1.672 € − 1.230 €', ergebnis: '442 €' },
          { label: 'Persönlicher Grenzsteuersatz', formel: '30 %', ergebnis: '30 %' },
          { label: 'Tatsächliche Steuerersparnis', formel: '442 € × 30 %', ergebnis: '132,60 €' },
          { label: 'Pro Monat', formel: '132,60 € ÷ 12', ergebnis: '11,05 €' },
        ],
        fazit: 'Die 1.672 € Pauschale bringen bei 30 % Grenzsteuersatz ohne weitere Werbungskosten 132,60 € echte Ersparnis — etwa 11 € im Monat. Grund: Den Arbeitnehmer-Pauschbetrag von 1.230 € gibt es auch ohne Nachweis, die Pauschale wirkt nur mit dem Teil darüber. Wer den Pauschbetrag schon mit anderen Werbungskosten (Arbeitsmittel, Fortbildung, Homeoffice-Tage) ausschöpft, spart die vollen 1.672 € × 30 % = 501,60 €. Die Pauschale ist kein Erstattungsbetrag, sondern senkt das zu versteuernde Einkommen; die Ersparnis steigt mit dem Grenzsteuersatz.',
      },
      {
        typ: 'text',
        titel: 'Warum der Arbeitsweg absetzbar ist — das Nettoprinzip',
        html: `<p>Hinter der Pendlerpauschale steht ein Grundgedanke des Steuerrechts: Besteuert wird nur das <strong>Netto-Einkommen</strong> nach Abzug der Kosten, die zur Erzielung des Einkommens nötig sind (objektives Nettoprinzip). Der Weg zur Arbeit ist eine solche <strong>Werbungskost</strong> — ohne ihn gäbe es kein Arbeitsentgelt.</p><p>Die Pauschale ist dabei eine bewusste <strong>Vereinfachung</strong>: Statt jeden Beleg für Sprit, Ticket oder Verschleiß zu sammeln, gewährt der Gesetzgeber einen festen Betrag je Entfernungskilometer. Das spart Bürokratie auf beiden Seiten und macht die Förderung verkehrsmittelneutral — der Radfahrer wird genauso behandelt wie der Autofahrer.</p><p>Genau diese Pauschalierung ist aber auch der Grund, warum die Höhe politisch umstritten ist: Sie wirkt über den Grenzsteuersatz und entlastet Besserverdiener absolut stärker. Die Mobilitätsprämie für Geringverdiener wurde unter anderem geschaffen, um diese Schieflage abzumildern.</p>`,
      },
      {
        typ: 'text',
        titel: 'Was zählt: einfache Strecke, volle Kilometer, Arbeitstage',
        html: `<p>Drei Regeln bestimmen die Höhe. Erstens zählt nur die <strong>einfache Entfernung</strong> — die kürzeste Straßenverbindung zwischen Wohnung und Arbeit, nicht Hin- und Rückfahrt. Die Rückfahrt ist im Satz bereits enthalten. Eine längere Strecke ist nur ansetzbar, wenn sie verkehrsgünstiger ist und regelmäßig genutzt wird.</p><p>Zweitens zählen nur <strong>volle Kilometer</strong>: Angefangene Kilometer werden abgerundet, 24,3 km gelten also als 24 km (§ 9 EStG). Maßstab ist die kürzeste Straßenverbindung laut Routenplaner.</p><p>Drittens entscheiden die tatsächlichen <strong>Arbeitstage</strong>. Abzuziehen sind Urlaub, Feiertage, Krankheits- und Homeoffice-Tage. Bei einer Fünf-Tage-Woche akzeptieren die Finanzämter üblicherweise 220 bis 230 Tage ohne Einzelnachweis. Tage, an denen man nicht zur Arbeitsstätte gefahren ist, dürfen nicht mitgezählt werden — die Pauschale gilt pro tatsächlich gependeltem Tag.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Radfahrer: gleicher Satz, kein Auto nötig',
        schritte: [
          { label: 'Verkehrsmittel', formel: 'Fahrrad', ergebnis: '—' },
          { label: 'Einfache Entfernung', formel: '8 km', ergebnis: '8 km' },
          { label: 'Jahrespauschale', formel: '8 × 0,38 € × 220', ergebnis: '668,80 €' },
        ],
        fazit: 'Auch ohne Auto gilt der volle Satz: Wer 8 km mit dem Fahrrad zur Arbeit fährt, setzt 668,80 € an — exakt so viel wie ein Autofahrer auf gleicher Strecke. Die Pendlerpauschale ist verkehrsmittelunabhängig; selbst Fußgänger erhalten sie.',
      },
      {
        typ: 'tabelle',
        titel: 'Höchstbetrag-Regel nach Verkehrsmittel',
        kopf: ['Verkehrsmittel', 'Jahres-Höchstbetrag', 'Hinweis'],
        zeilen: [
          ['Eigener oder gestellter Pkw', 'unbegrenzt', 'kein Deckel'],
          ['Bahn, Bus, ÖPNV, Fahrrad, zu Fuß', '4.500 €/Jahr', 'Deckel je Kalenderjahr'],
          ['ÖPNV-Ticket teurer als Pauschale?', 'tatsächliche Kosten', 'höhere Ticketkosten ansetzbar'],
        ],
        fussnote: 'Der Höchstbetrag von 4.500 € gilt nur für Wege ohne eigenen Pkw. Wer mit dem eigenen oder einem vom Arbeitgeber überlassenen Auto fährt, kann die Entfernungspauschale ohne Obergrenze ansetzen (§ 9 Abs. 1 Nr. 4 EStG).',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Langpendler mit ÖPNV: der 4.500-€-Deckel greift',
        schritte: [
          { label: 'Rechnerische Pauschale (60 km, 220 T)', formel: '60 × 0,38 € × 220', ergebnis: '5.016 €' },
          { label: 'Höchstbetrag ohne eigenen Pkw', formel: 'Deckel § 9 EStG', ergebnis: '4.500 €' },
          { label: 'Mit eigenem Pkw dagegen', formel: 'kein Deckel', ergebnis: '5.016 €' },
        ],
        fazit: 'Mit Bahn oder ÖPNV ist die Pauschale auf 4.500 €/Jahr gedeckelt — die rechnerischen 5.016 € werden gekürzt. Wer dieselbe Strecke mit dem eigenen Pkw fährt, setzt die vollen 5.016 € an. Ausnahme: Sind die ÖPNV-Ticketkosten höher als 4.500 €, zählen die tatsächlichen Kosten.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wann sich die Angabe überhaupt lohnt',
        schritte: [
          { label: 'Arbeitnehmer-Pauschbetrag 2026', formel: 'automatisch abgezogen', ergebnis: '1.230 €' },
          { label: 'Pauschale bei 15 km / 220 Tage', formel: '15 × 0,38 € × 220', ergebnis: '1.254 €' },
          { label: 'Übersteigt den Pauschbetrag um', formel: '1.254 € − 1.230 €', ergebnis: '24 €' },
        ],
        fazit: 'Erst ab rund 15 km einfacher Strecke (bei 220 Tagen) übersteigt die Pendlerpauschale allein den Arbeitnehmer-Pauschbetrag von 1.230 €, der ohnehin automatisch abgezogen wird. Darunter lohnt die Angabe nur zusammen mit weiteren Werbungskosten (Arbeitsmittel, Fortbildung, Beiträge).',
      },
      {
        typ: 'text',
        titel: 'Homeoffice vs. Pendeln — was ansetzbar ist',
        html: `<p>Seit 2023 gibt es neben der Pendlerpauschale die <strong>Homeoffice-Pauschale</strong> (§ 4 Abs. 5 Nr. 6c EStG): <strong>6 € pro Homeoffice-Tag</strong>, höchstens 210 Tage im Jahr — also maximal 1.260 €. Sie gilt auch ohne separates Arbeitszimmer.</p><p>Die beiden Pauschalen schließen sich <strong>pro Tag</strong> aus: An einem Tag zählt entweder die Fahrt ins Büro (Pendlerpauschale) oder der Heimarbeitstag (Homeoffice-Pauschale) — nie beides. Übers Jahr lassen sie sich aber kombinieren: Bürotage als Pendlerpauschale, Heimtage als Homeoffice-Pauschale.</p><p>Welche Variante an einem mobilen Tag günstiger ist, hängt von der Entfernung ab. Faustregel: Bei <strong>kurzen Strecken</strong> kann die 6-€-Homeoffice-Pauschale den Pendler-Tagesbetrag übersteigen, bei <strong>längeren Strecken</strong> überwiegt die Pendlerpauschale. Die Schwelle liegt bei rund 16 km: 16 × 0,38 € = 6,08 €, knapp über den 6 € Homeoffice. Der Rechner zeigt den direkten Vergleich, sobald Homeoffice-Tage eingetragen werden.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Pendlerpauschale vs. Homeoffice-Pauschale',
        spalteA: 'Pendlerpauschale',
        spalteB: 'Homeoffice-Pauschale',
        zeilen: [
          { kriterium: 'Höhe', a: '0,38 €/km × Entfernung', b: '6 € pauschal pro Tag' },
          { kriterium: 'Wofür', a: 'Tage mit Fahrt zur Arbeitsstätte', b: 'Tage im Homeoffice' },
          { kriterium: 'Jahres-Deckel', a: '4.500 € (Pkw: unbegrenzt)', b: '1.260 € (210 Tage)' },
          { kriterium: 'Günstiger', a: 'ab rund 16 km einfache Strecke', b: 'kurze Strecken / kein Arbeitsweg' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mischwoche: 3 Tage Büro, 2 Tage Homeoffice (30 km)',
        schritte: [
          { label: '3 Bürotage/Woche → Pendlertage', formel: '≈ 132 Tage × 30 km × 0,38 €', ergebnis: '1.504,80 €' },
          { label: '2 Homeoffice-Tage/Woche → HO-Tage', formel: '≈ 88 Tage × 6 €', ergebnis: '528,00 €' },
          { label: 'Werbungskosten gesamt', formel: '1.504,80 € + 528,00 €', ergebnis: '2.032,80 €' },
        ],
        fazit: 'Eine 3-Büro-/2-Homeoffice-Woche bei 30 km kombiniert beide Pauschalen: 1.504,80 € Pendlerpauschale plus 528 € Homeoffice-Pauschale = 2.032,80 € Werbungskosten. Pro Tag zählt immer nur eine der beiden — übers Jahr addieren sie sich.',
      },
      {
        typ: 'statistik',
        titel: 'Homeoffice-Pauschale auf einen Blick',
        werte: [
          { label: 'Satz pro Homeoffice-Tag', wert: '6 €', hinweis: '§ 4 Abs. 5 Nr. 6c EStG' },
          { label: 'Maximale Tage / Jahr', wert: '210 Tage', hinweis: 'gesetzlicher Deckel' },
          { label: 'Höchstbetrag / Jahr', wert: '1.260 €', hinweis: '210 × 6 €' },
          { label: 'Arbeitszimmer nötig?', wert: 'nein', hinweis: 'gilt auch ohne separaten Raum' },
          { label: 'Pendlerpauschale am selben Tag?', wert: 'nein', hinweis: 'pro Tag nur eine Pauschale' },
        ],
      },
      {
        typ: 'text',
        titel: 'Sonderfälle & weitere Wegekosten',
        html: `<p>Über den Standardfall hinaus gibt es mehrere <strong>Sonderregelungen</strong>. Bei <strong>doppelter Haushaltsführung</strong> sind zusätzlich wöchentliche Familienheimfahrten ansetzbar — eine pro Woche mit 0,38 € je Entfernungskilometer. <strong>Menschen mit Behinderung</strong> (Grad ab 70 bzw. ab 50 mit Merkzeichen G) dürfen statt der Pauschale die tatsächlichen Fahrtkosten ansetzen.</p><p>Auch <strong>Unfallkosten</strong> auf dem Arbeitsweg sind zusätzlich zur Pauschale abziehbar, da sie von ihr nicht abgegolten werden. Bei <strong>Bahn oder ÖPNV</strong> gilt: Sind die tatsächlichen Ticketkosten höher als die Entfernungspauschale, können die höheren Kosten angesetzt werden.</p><p>Für <strong>Geringverdiener</strong> unter dem Grundfreibetrag (2026: 12.348 €), die keine Einkommensteuer zahlen, greift die <strong>Mobilitätsprämie</strong> nach § 101 EStG — 14 % der berücksichtigten Entfernungspauschale, direkt mit dem Steuerbescheid ausgezahlt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Pendlerpauschale clever nutzen — und Fehler vermeiden',
        html: `<p>Wer nicht bis zur Steuererklärung warten will, kann sich die Pendlerpauschale schon unterm Jahr beim Finanzamt als <strong>Lohnsteuer-Freibetrag</strong> eintragen lassen (Antrag auf Lohnsteuer-Ermäßigung). Dann fließt die Entlastung Monat für Monat über ein höheres Netto, statt erst mit dem Steuerbescheid.</p><p>Drei <strong>typische Fehler</strong> kosten bares Geld. Erstens das Verwechseln von einfacher Strecke und Hin- und Rückfahrt — angesetzt wird nur die einfache Entfernung. Zweitens zu viele Arbeitstage: Homeoffice-, Urlaubs- und Krankheitstage gehören abgezogen, sonst droht bei einer Prüfung die Korrektur. Drittens das Übersehen des <strong>Arbeitnehmer-Pauschbetrags</strong> von 1.230 € — er wird automatisch gewährt, die Pauschale wirkt nur mit dem übersteigenden Teil.</p><p>Umgekehrt verschenken viele Pendler Geld, weil sie <strong>Zusatzkosten</strong> nicht ansetzen: Unfallkosten, höhere ÖPNV-Tickets oder Familienheimfahrten bei doppelter Haushaltsführung lassen sich zusätzlich geltend machen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Pendlerpauschale in Anlage N richtig eintragen',
        punkte: [
          'Einfache Entfernung über einen Routenplaner ermitteln (kürzeste Straßenverbindung, volle Kilometer).',
          'Tatsächliche Arbeitstage zählen — Urlaub, Feiertage, Krankheit und Homeoffice abziehen.',
          'Pendlerpauschale in Anlage N, Zeile 31 ff. eintragen (Adresse, km, Tage, Verkehrsmittel).',
          'Homeoffice-Tage separat als Homeoffice-Pauschale ansetzen (6 €/Tag).',
          'Bei ÖPNV prüfen, ob die Ticketkosten höher als die Pauschale sind.',
          'Belege bereithalten: Routenplaner-Ausdruck, Arbeitgeber-Bescheinigung über Homeoffice-Tage.',
          'Weitere Werbungskosten sammeln — die Pauschale wirkt erst über dem Pauschbetrag von 1.230 €.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kürzeste Straßenverbindung dokumentieren',
        text: 'Dokumentieren Sie die kürzeste Straßenverbindung mit einem Routenplaner-Ausdruck und legen Sie ihn zu den Steuerunterlagen. Das Finanzamt setzt grundsätzlich die kürzeste Strecke an — eine längere, aber verkehrsgünstigere Route (z. B. Autobahn statt Ortsdurchfahrten) ist nur ansetzbar, wenn Sie sie regelmäßig nutzen und nachvollziehbar Zeit sparen. Halten Sie auch die genutzten Arbeitstage fest (Kalender, Arbeitgeber-Bescheinigung), damit Sie die angesetzte Tageszahl bei Rückfragen belegen können.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: '0,45 €/km geplant, nicht beschlossen — keine Steuerberatung',
        text: 'Eine weitere Anhebung der Pauschale auf 0,45 €/km ist politisch im Gespräch, aber bislang NICHT beschlossen — maßgeblich bleibt der geltende Satz von 0,38 €/km ab dem ersten Kilometer (2026). Ein neuer Wert wird erst übernommen, wenn die Erhöhung im Bundesgesetzblatt steht. Dieser Rechner liefert eine unverbindliche Orientierung und ersetzt keine Steuerberatung — über die endgültige Anerkennung von Wegekosten entscheidet das Finanzamt im Einzelfall.',
      },
    ],
    faq: [
      {
        frage: 'Wie hoch ist die Pendlerpauschale 2026?',
        antwort: 'Seit dem 1. Januar 2026 gilt ein einheitlicher Satz von 0,38 € pro Entfernungskilometer ab dem ersten Kilometer (Steueränderungsgesetz 2025). Die frühere Staffelung (bis 20 km: 0,30 €, darüber: 0,38 €) ist damit entfallen. Es zählt nur die einfache Entfernung, nicht Hin- und Rückfahrt.',
      },
      {
        frage: 'Wird die Hin- und Rückfahrt berechnet?',
        antwort: 'Nein, es wird nur die einfache Entfernung (kürzeste Straßenverbindung) zwischen Wohnung und erster Tätigkeitsstätte angesetzt. Die Rückfahrt ist bereits in der Pauschale enthalten.',
      },
      {
        frage: 'Gilt die Pendlerpauschale auch für Fahrradfahrer?',
        antwort: 'Ja, die Pendlerpauschale gilt unabhängig vom Verkehrsmittel. Egal ob Auto, Fahrrad, Bus, Bahn oder zu Fuß — der Kilometersatz ist identisch. Nur die einfache Entfernung zählt.',
      },
      {
        frage: 'Kann ich Pendlerpauschale und Homeoffice-Pauschale kombinieren?',
        antwort: 'Ja, aber nicht am selben Tag. An Tagen, an denen Sie ins Büro fahren, setzen Sie die Pendlerpauschale an. An Homeoffice-Tagen die Homeoffice-Pauschale (6 €/Tag, max. 1.260 €/Jahr). Beide Pauschalen können in der Steuererklärung nebeneinander geltend gemacht werden.',
      },
      {
        frage: 'Wie viele Arbeitstage kann ich ansetzen?',
        antwort: 'Nur die Tage, an denen Sie tatsächlich zur Arbeitsstätte gefahren sind. Abzuziehen sind Urlaub, Feiertage, Krankheitstage und Homeoffice-Tage. Bei einer 5-Tage-Woche akzeptieren Finanzämter üblicherweise 220–230 Tage ohne Einzelnachweis.',
      },
      {
        frage: 'Wo trage ich die Pendlerpauschale in der Steuererklärung ein?',
        antwort: 'In der Anlage N (Einkünfte aus nichtselbständiger Arbeit), Zeile 31 ff. Geben Sie die Adresse der Arbeitsstätte, die Entfernung in km, die Anzahl der Arbeitstage und das genutzte Verkehrsmittel an.',
      },
      {
        frage: 'Was, wenn ich keine Steuern zahle?',
        antwort: 'Wer mit seinem zu versteuernden Einkommen unter dem Grundfreibetrag von 12.348 € (2026) liegt, zahlt keine Einkommensteuer und kann die Pendlerpauschale steuerlich nicht absetzen. In diesem Fall greift die Mobilitätsprämie nach § 101 EStG: Sie beträgt 14 % der Pendlerpauschalen ab dem 21. Kilometer und wird zusammen mit dem Steuerbescheid ausgezahlt. Die Mobilitätsprämie wurde durch das Steueränderungsgesetz 2025 (BGBl. I 2025 Nr. 363) unbefristet verlängert.',
      },
    ],
    quellen: [
      { titel: '§ 9 Abs. 1 Nr. 4 EStG: Entfernungspauschale', url: 'https://www.gesetze-im-internet.de/estg/__9.html', hinweis: '0,38 €/km ab dem 1. km (ab 2026), Höchstbetrag 4.500 € außer Pkw' },
      { titel: '§ 4 Abs. 5 Nr. 6c EStG: Homeoffice-Pauschale', url: 'https://www.gesetze-im-internet.de/estg/__4.html', hinweis: '6 €/Tag, max. 210 Tage (max. 1.260 €/Jahr)' },
    ],
    affiliate: { programId: 'wiso', context: 'pendlerpauschale' },
  },
  {
    slug: 'promillerechner',
    letzteAktualisierung: '2026-06-29',
    titel: 'Promillerechner',
    beschreibung: 'Blutalkohol berechnen: Nach Bier, Wein oder Schnaps den Promillewert schätzen, mit Abbau-Countdown und Grenzwert-Hinweisen.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Promillerechner 2026 — Blutalkohol berechnen',
    metaDescription: 'Promille berechnen ✓ Nach Bier, Wein, Schnaps ✓ Mit Abbau-Countdown ✓ Grenzwerte & Strafen ✓ Kostenlos. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['promillerechner', 'promille berechnen', 'blutalkohol rechner', 'alkohol abbauen', 'promille nach bier', 'widmark formel', 'alkohol grenzwerte'],
    icon: '🍺',
    beispiel: 'Mann, 80 kg, 2 Bier (0,5L, 5%), vor 2 Stunden: Alkohol = 2 × 20g = 40g. BAK = 40 ÷ (80×0,68) − 0,3 = 0,44‰.',
    faq: [
      {
        frage: 'Wie berechnet man den Promillewert?',
        antwort: 'Mit der Widmark-Formel: Alkoholmenge in Gramm ÷ (Körpergewicht × Reduktionsfaktor). Der Reduktionsfaktor beträgt 0,68 für Männer und 0,55 für Frauen. Pro Stunde werden ca. 0,15‰ abgebaut.',
      },
      {
        frage: 'Wie schnell baut der Körper Alkohol ab?',
        antwort: 'Durchschnittlich 0,10 bis 0,20‰ pro Stunde, im Mittel 0,15‰. Der Abbau ist konstant und kann nicht beschleunigt werden — weder durch Kaffee, Wasser noch durch Bewegung.',
      },
      {
        frage: 'Wie viel Promille hat man nach einem Bier?',
        antwort: 'Ein großes Bier (0,5 L, 5%) enthält ca. 20 g Alkohol. Bei einem Mann (80 kg) ergibt das ca. 0,37‰, bei einer Frau (60 kg) ca. 0,61‰ — jeweils ohne Berücksichtigung des zeitlichen Abbaus.',
      },
      {
        frage: 'Wann darf ich nach Alkohol wieder Auto fahren?',
        antwort: 'Erst wenn der Promillewert unter 0,0‰ liegt (Fahranfänger) bzw. deutlich unter 0,3‰. Als Faustregel: Pro Standardgetränk etwa 2 Stunden warten. Im Zweifelsfall: Nicht fahren!',
      },
      {
        frage: 'Was passiert bei 0,5 Promille am Steuer?',
        antwort: 'Beim ersten Verstoß: 500 € Bußgeld, 2 Punkte in Flensburg und 1 Monat Fahrverbot. Beim zweiten Verstoß: 1.000 €, 2 Punkte, 3 Monate Fahrverbot.',
      },
      {
        frage: 'Gilt die 0,0-Promille-Grenze nur für Fahranfänger?',
        antwort: 'Ja, die absolute 0,0‰-Grenze gilt für Fahranfänger in der Probezeit und für alle Fahrer unter 21 Jahren (§ 24c StVG). Für alle anderen gilt die 0,5‰-Grenze als Ordnungswidrigkeitsgrenze.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie funktioniert der Promillerechner?',
        html: `<p>Der Promillerechner schätzt mit der <strong>Widmark-Formel</strong> den Blutalkoholgehalt (BAK) aus der getrunkenen Menge, dem Körpergewicht, dem Geschlecht und der vergangenen Zeit. Er zeigt, wie hoch der Wert nach dem Trinken etwa ist und wie lange der Abbau bis 0,0 ‰ dauert.</p><p><strong>Wichtig vorweg:</strong> Das Ergebnis ist nur eine grobe Orientierung. Individuelle Faktoren wie Mageninhalt, Lebergesundheit, Medikamente, Tagesform oder Genetik können den tatsächlichen Wert deutlich verschieben — auch nach oben. Der Rechner ersetzt keine amtliche Messung und ist kein Werkzeug, um eine „noch erlaubte" Fahrt zu planen. Der einzig sichere Wert hinter dem Steuer ist <strong>0,0 ‰</strong>. Im Zweifel gilt immer: das Auto stehen lassen. Sinnvoll ist der Rechner vor allem, um ein Gefühl dafür zu bekommen, wie wenig Alkohol nötig ist, um in den strafbaren Bereich zu rutschen, und wie lange der Körper für den Abbau tatsächlich braucht — meist deutlich länger, als man erwartet.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: BAK nach zwei Bier',
        schritte: [
          { label: 'Person', formel: 'Mann, 80 kg', ergebnis: 'Reduktionsfaktor 0,68' },
          { label: 'Getränke', formel: '2 × 0,5 L Bier à 5 %', ergebnis: '40 g Alkohol' },
          { label: 'BAK maximal', formel: '40 g ÷ (80 kg × 0,68)', ergebnis: '0,74 ‰' },
          { label: 'Abbau nach 2 Std.', formel: '2 h × 0,15 ‰/h', ergebnis: '−0,30 ‰' },
          { label: 'BAK aktuell', formel: '0,74 ‰ − 0,30 ‰', ergebnis: 'rund 0,44 ‰' },
        ],
        fazit: 'Nach zwei Bier liegt der Mann rechnerisch bei rund 0,44 ‰ — über der 0,3-‰-Schwelle, ab der bei Ausfallerscheinungen bereits eine Straftat vorliegen kann, und nicht weit unter der 0,5-‰-Ordnungswidrigkeitsgrenze. Schon dieses Alltagsbeispiel zeigt, wie schnell kritische Werte erreicht sind — und die tatsächliche BAK kann höher liegen als die Schätzung.',
      },
      {
        typ: 'text',
        titel: 'Die Widmark-Formel im Detail',
        html: `<p>Die Berechnung läuft in zwei Schritten. Zuerst die Alkoholmenge: <strong>Alkohol (g) = Liter × Volumenprozent × 0,8 × 10</strong> — die 0,8 ist die Dichte von Alkohol. Dann die Blutalkoholkonzentration: <strong>BAK (‰) = Alkohol (g) ÷ (Körpergewicht in kg × Reduktionsfaktor)</strong>. Der Reduktionsfaktor beträgt <strong>0,68 bei Männern und 0,55 bei Frauen</strong> und bildet den Anteil des Körperwassers ab, in dem sich der Alkohol verteilt.</p><p>Weil Frauen im Schnitt einen geringeren Körperwasseranteil haben, erreichen sie bei gleicher Trinkmenge und gleichem Gewicht höhere Promillewerte als Männer. Auch das Körpergewicht wirkt direkt: Je schwerer die Person, desto größer das Verteilungsvolumen und desto niedriger die Konzentration. Wer seinen Körperbau einordnen will, kann den <a href="/gesundheit/bmi-rechner">BMI-Rechner</a> nutzen; dass Alkohol nebenbei rund 7 kcal pro Gramm liefert, zeigt der <a href="/gesundheit/kalorienrechner">Kalorienrechner</a>. Beachten Sie: Die Formel geht von vollständig aufgenommenem Alkohol aus und berücksichtigt weder das sogenannte Resorptionsdefizit noch den Mageninhalt — sie liefert deshalb tendenziell einen Maximalwert, der im Einzelfall aber auch überschritten werden kann. Eine exakte Bestimmung ist nur über eine Blut- oder Atemalkoholmessung möglich.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Promille je Getränk (Maximalwert ohne Abbau)',
        kopf: ['Getränk', 'Menge', 'Mann (80 kg)', 'Frau (60 kg)'],
        zeilen: [
          ['Bier (5 %)', '0,5 L', '0,37 ‰', '0,61 ‰'],
          ['Wein (12 %)', '0,2 L', '0,35 ‰', '0,58 ‰'],
          ['Sekt (11 %)', '0,1 L', '0,16 ‰', '0,27 ‰'],
          ['Schnaps (40 %)', '0,02 L', '0,12 ‰', '0,19 ‰'],
          ['Cocktail (15 %)', '0,3 L', '0,66 ‰', '1,09 ‰'],
          ['2 Bier', '1,0 L', '0,74 ‰', '1,21 ‰'],
          ['3 Bier', '1,5 L', '1,10 ‰', '1,82 ‰'],
        ],
        fussnote: 'Maximalwerte direkt nach dem Trinken, ohne Berücksichtigung des Abbaus. Sie gelten für einen 80 kg schweren Mann und eine 60 kg schwere Frau und sind grobe Schätzungen nach Widmark — der reale Wert kann abweichen. Schon ein Cocktail oder zwei Bier bringen viele Menschen in die Nähe der 0,5-‰-Grenze.',
      },
      {
        typ: 'text',
        titel: 'Alkoholabbau: langsam und nicht zu beschleunigen',
        html: `<p>Der Körper baut Alkohol nur langsam und mit nahezu konstanter Geschwindigkeit ab — rund <strong>0,15 ‰ pro Stunde</strong> (je nach Person zwischen 0,10 und 0,20 ‰). Dieser Abbau findet fast ausschließlich in der Leber statt und lässt sich durch nichts beschleunigen.</p><p>Weder <strong>Kaffee, kalte Duschen, frische Luft, Sport noch das Trinken von Wasser</strong> verkürzen die Abbauzeit — sie machen bestenfalls wacher, senken aber den Promillewert nicht. Ein einzelnes Standardgetränk braucht grob ein bis zwei Stunden, bis es abgebaut ist. Wer abends viel trinkt, sollte deshalb großzügig rechnen: Bis ein hoher Wert vollständig verschwunden ist, vergehen schnell viele Stunden — oft bis weit in den nächsten Tag hinein. „Wach" oder „fit" zu sein bedeutet nicht, nüchtern zu sein. Als grobe Faustregel gilt: Für jedes Bier oder jedes Glas Wein sollte man rund zwei Stunden bis zum vollständigen Abbau einplanen — und selbst diese Schätzung ist nach oben offen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Restalkohol am Morgen unterschätzt man leicht',
        text: 'Eine der häufigsten Ursachen für Trunkenheitsfahrten ist der Restalkohol am Morgen danach. Wer um zwei Uhr nachts noch bei 1,5 ‰ liegt, ist bei einem Abbau von 0,15 ‰ pro Stunde erst nach rund zehn Stunden — also gegen Mittag — wieder bei 0,0 ‰. Wer dann morgens um acht ins Auto steigt, hat noch deutlich über 0,5 ‰ im Blut und begeht eine Ordnungswidrigkeit oder sogar eine Straftat, ohne sich betrunken zu fühlen. Ausgeschlafen zu sein heißt eben nicht, nüchtern zu sein, denn der Abbau läuft im Schlaf nicht schneller. Besonders tückisch ist das nach Feiern, die bis in die frühen Morgenstunden gehen: Der Berufsverkehr am nächsten Morgen fällt oft mitten in die Phase, in der noch erhebliche Restwerte vorhanden sind. Planen Sie nach einem langen Abend den nächsten Morgen bewusst ohne Auto.',
      },
      {
        typ: 'tabelle',
        titel: 'Promille-Grenzwerte im Straßenverkehr',
        kopf: ['Grenze', 'Bedeutung', 'Rechtsgrundlage'],
        zeilen: [
          ['0,0 ‰', 'Fahranfänger & unter 21 — absolutes Verbot', '§ 24c StVG'],
          ['0,3 ‰', 'relative Fahruntüchtigkeit bei Auffälligkeit/Unfall', '§ 316 StGB'],
          ['0,5 ‰', 'Ordnungswidrigkeit für alle Fahrer', '§ 24a StVG'],
          ['1,1 ‰', 'absolute Fahruntüchtigkeit — Straftat', '§ 316 StGB'],
          ['1,6 ‰', 'MPU (auch beim Erstverstoß), Fahrrad-Straftat', 'FeV / § 316 StGB'],
        ],
        fussnote: 'Ab 0,3 ‰ kann bei Ausfallerscheinungen oder einem Unfall bereits eine Straftat vorliegen, obwohl die Ordnungswidrigkeitsgrenze erst bei 0,5 ‰ beginnt. Ab 1,1 ‰ gilt man unwiderlegbar als fahruntüchtig.',
      },
      {
        typ: 'tabelle',
        titel: 'Strafen bei Alkohol am Steuer',
        kopf: ['Fall', 'Bußgeld/Strafe', 'Punkte / Fahrverbot'],
        zeilen: [
          ['Fahranfänger 0,0 ‰', '250 €', '1 Punkt, Aufbauseminar, Probezeit 4 J'],
          ['0,5 ‰ — 1. Verstoß', '500 €', '2 Punkte, 1 Monat Fahrverbot'],
          ['0,5 ‰ — 2. Verstoß', '1.000 €', '2 Punkte, 3 Monate Fahrverbot'],
          ['0,5 ‰ — 3. Verstoß', '1.500 €', '2 Punkte, 3 Monate Fahrverbot'],
          ['ab 1,1 ‰ (Straftat)', 'Geld- oder Freiheitsstrafe', 'Führerscheinentzug, MPU'],
        ],
        fussnote: 'Die Bußgelder gelten für Verstöße ohne Unfall oder Ausfallerscheinungen. Kommt es zum Unfall oder zu auffälliger Fahrweise, greift schon bei niedrigeren Werten das Strafrecht (§ 315c, § 316 StGB). Die Fahrverbots-Dauer beim Wiederholungsverstoß wird je nach Quelle mit zwei bis drei Monaten angegeben.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Schon kleine Mengen wirken',
        text: 'Alkohol wirkt lange bevor ein Grenzwert erreicht ist. Bereits ab etwa 0,3 ‰ sind Reaktionsvermögen, Sehleistung und Risikoeinschätzung messbar eingeschränkt. Kommt es in diesem Bereich zu einem Unfall oder zu einer auffälligen Fahrweise, liegt nach § 316 oder § 315c StGB eine Straftat vor — völlig unabhängig davon, dass die Ordnungswidrigkeitsgrenze erst bei 0,5 ‰ beginnt. Bei einem Unfall werden niedrige Werte vor Gericht faktisch aufgewertet, weil die Beeinträchtigung als nachgewiesen gilt. Auch die Kfz-Versicherung kann ihre Leistung kürzen oder Regress nehmen, wenn Alkohol im Spiel war. Wer trinkt und trotzdem fährt, riskiert also nicht nur Punkte, sondern Vorstrafe, Führerschein und finanzielle Folgen. Hinzu kommt: Bei einem alkoholbedingten Unfall mit Personenschaden drohen zivilrechtliche Schadensersatz- und Schmerzensgeldforderungen, für die die Versicherung im Innenverhältnis Rückgriff nehmen kann — schnell ein Risiko in fünf- bis sechsstelliger Höhe.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Sonderfall Fahranfänger und unter 21',
        text: 'Für Fahranfänger in der Probezeit und für alle Fahrer unter 21 Jahren gilt ein absolutes Alkoholverbot am Steuer — 0,0 ‰ (§ 24c StVG). Schon geringe Restmengen sind tabu. Ein Verstoß zählt als schwerwiegender A-Verstoß: Er kostet 250 € und einen Punkt in Flensburg, verlängert die Probezeit von zwei auf vier Jahre und verpflichtet zur Teilnahme an einem kostenpflichtigen Aufbauseminar. Gerade in dieser statistisch besonders unfallgefährdeten Gruppe soll die Null-Promille-Regel jedes Risiko durch Alkohol ausschließen. Auch alkoholhaltige Lebensmittel oder Medikamente können den Wert minimal heben — im Zweifel also komplett verzichten.',
      },
      {
        typ: 'text',
        titel: 'Fahrrad, E-Scooter und Pedelec',
        html: `<p>Alkohol am Steuer betrifft nicht nur das Auto. Für <strong>Fahrradfahrer</strong> gilt: Ab <strong>1,6 ‰</strong> liegt eine Straftat vor, die regelmäßig eine MPU nach sich zieht und damit auch den Pkw-Führerschein gefährdet. Bei Ausfallerscheinungen oder einem Unfall kann schon ab 0,3 ‰ eine relative Fahruntüchtigkeit angenommen werden — ebenfalls strafbar.</p><p><strong>E-Scooter</strong> werden rechtlich wie Kraftfahrzeuge behandelt: Hier gelten dieselben Grenzen wie beim Auto — 0,5 ‰ als Ordnungswidrigkeit, 1,1 ‰ als Straftat und für Fahranfänger 0,0 ‰. Pedelecs bis 25 km/h zählen dagegen als Fahrräder. Wer also meint, mit dem Roller oder Rad sicher nach Hause zu kommen, irrt — auch dort drohen Punkte, Bußgelder und der Verlust des Führerscheins. Selbst der Fußweg ist nicht ohne Risiko: Stark alkoholisierte Fußgänger gefährden vor allem sich selbst und sind im Straßenverkehr überdurchschnittlich häufig in schwere Unfälle verwickelt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Sicher nach Hause — ohne Risiko',
        punkte: [
          'Schon vor dem ersten Glas den Heimweg ohne eigenes Auto planen (ÖPNV, Taxi, Fahrdienst).',
          'Restalkohol am Morgen einkalkulieren — ein hoher Abendwert ist oft erst mittags abgebaut.',
          'Im Zweifel das Auto stehen lassen, statt auf das eigene Gefühl zu vertrauen.',
          'Nicht auf Hausmittel verlassen — Kaffee, Dusche oder Sport senken den Promillewert nicht.',
          'Bei Gruppen eine nüchterne Person als Fahrer festlegen oder die Schlüssel bewusst abgeben.',
          'Den Rechner nur zur Aufklärung nutzen, nie zur Planung einer „noch erlaubten" Fahrt.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kurzfazit',
        text: 'Der Promillerechner macht sichtbar, wie schnell schon wenige Getränke kritische Werte erzeugen und wie lange der Abbau wirklich dauert. Er liefert aber nur eine Schätzung nach Widmark — die tatsächliche Blutalkoholkonzentration kann im Einzelfall höher ausfallen, abhängig von Tagesform, Mageninhalt, Medikamenten und Konstitution. Deshalb ist er ausdrücklich kein Freifahrtschein: Kein errechneter Wert unter 0,5 ‰ rechtfertigt eine Fahrt, und der einzige wirklich sichere Wert hinter dem Steuer bleibt 0,0 ‰. Im Zweifel niemals fahren. Dieser Rechner dient der Aufklärung über Wirkung und Abbau von Alkohol und ersetzt weder eine amtliche Messung noch eine rechtliche oder medizinische Beratung. Wer regelmäßig das Gefühl hat, die eigene Trinkmenge nur schwer einschätzen zu können, findet bei Beratungsstellen wie der BZgA vertrauliche und kostenlose Unterstützung.',
      },
    ],
    quellen: [
      { titel: 'StVG § 24a – 0,5-Promille-Grenze (Ordnungswidrigkeit)', url: 'https://www.gesetze-im-internet.de/stvg/__24a.html' },
      { titel: 'StVG § 24c – Alkoholverbot für Fahranfänger und unter 21-Jährige', url: 'https://www.gesetze-im-internet.de/stvg/__24c.html' },
      { titel: 'StGB § 316 – Trunkenheit im Verkehr (absolute/relative Fahruntüchtigkeit)', url: 'https://www.gesetze-im-internet.de/stgb/__316.html' },
      { titel: 'Bundesministerium für Digitales und Verkehr – Bußgeldkatalog (Alkohol am Steuer)', url: 'https://bmdv.bund.de/' },
    ],
  },
  {
    slug: 'rechtsschutz-rechner',
    letzteAktualisierung: '2026-06-29',
    titel: 'Rechtsschutz-Rechner',
    beschreibung: 'Rechtsschutzversicherung berechnen: Geschätzte Kosten nach Bausteinen, Selbstbeteiligung und Lebenssituation.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Rechtsschutz-Rechner — Kosten & Beiträge',
    metaDescription: 'Rechtsschutzversicherung berechnen: Geschätzte Kosten nach Bausteinen, Selbstbeteiligung und Lebenssituation — kostenlos mit KI-Erklärung.',
    keywords: ['rechtsschutzversicherung rechner', 'rechtsschutz kosten', 'rechtsschutzversicherung kosten', 'rechtsschutz beitrag', 'rechtsschutzversicherung vergleich', 'rechtsschutz monatlich', 'arbeitsrechtsschutz', 'verkehrsrechtsschutz', 'privatrechtsschutz', 'mietrechtsschutz'],
    icon: '🛡️',
    beispiel: 'Single, Privat + Beruf + Verkehr, 150 € SB, monatlich, angestellt: (15 + 8 + 5) × 1,0 × 0,90 × 1,0 = 25,20 €/Monat = 302,40 €/Jahr.',
    faq: [
      {
        frage: 'Was kostet eine Rechtsschutzversicherung im Durchschnitt?',
        antwort: 'Eine Rechtsschutzversicherung kostet für Singles durchschnittlich 20–35 € pro Monat, für Familien 30–50 €. Der genaue Preis hängt von den gewählten Bausteinen, der Selbstbeteiligung, der Zahlweise und dem Beruf ab. Ein Kombi-Paket aus Privat-, Berufs- und Verkehrsrechtsschutz mit 150 € Selbstbeteiligung liegt typischerweise bei 25–30 € monatlich.',
      },
      {
        frage: 'Welche Rechtsschutz-Bausteine brauche ich wirklich?',
        antwort: 'Die drei wichtigsten Bausteine sind Privatrechtsschutz (Alltags-Streitigkeiten), Berufs-/Arbeitsrechtsschutz (Schutz bei Kündigung und Arbeitsstreitigkeiten) und Verkehrsrechtsschutz (Unfälle, Bußgelder). Mietrechtsschutz lohnt sich zusätzlich für Mieter. Arbeitnehmer sollten den Arbeitsrechtsschutz nicht weglassen — eine Kündigungsschutzklage ist der häufigste und teuerste Rechtsstreit.',
      },
      {
        frage: 'Was ist eine Selbstbeteiligung beim Rechtsschutz?',
        antwort: 'Die Selbstbeteiligung (SB) ist der Betrag, den Sie im Schadensfall selbst zahlen, bevor die Versicherung einspringt. Typische SB-Stufen sind 0 €, 150 €, 250 € und 500 €. Eine SB von 150–250 € senkt den Monatsbeitrag um 10–18 %, während Sie trotzdem vor teuren Rechtsstreitigkeiten geschützt sind. Die SB fällt pro Rechtsschutzfall an, nicht pro Jahr.',
      },
      {
        frage: 'Gibt es Wartezeiten bei Rechtsschutzversicherungen?',
        antwort: 'Ja, die meisten Rechtsschutzversicherungen haben eine Wartezeit von 3 Monaten. In dieser Zeit sind Rechtsstreitigkeiten, deren Ursache in die Wartezeit fällt, nicht versichert. Ausnahme: Verkehrsrechtsschutz hat oft keine Wartezeit. Wichtig: Schließen Sie die Versicherung ab, bevor ein konkreter Konflikt entsteht — nachträglicher Schutz ist ausgeschlossen.',
      },
      {
        frage: 'Lohnt sich Rechtsschutz für Mieter?',
        antwort: 'Ja, für Mieter kann sich Mietrechtsschutz lohnen — besonders in angespannten Wohnungsmärkten. Typische Streitfälle: Nebenkostennachzahlungen, unberechtigte Mieterhöhungen, Eigenbedarfskündigungen oder Rückforderung der Kaution. Allein eine Klage wegen Eigenbedarf kann 2.000–5.000 € kosten. Der Mietrechtsschutz-Baustein kostet nur ca. 6–8 € zusätzlich pro Monat.',
      },
      {
        frage: 'Kann ich den Anwalt frei wählen?',
        antwort: 'Ja, bei einer Rechtsschutzversicherung haben Sie grundsätzlich freie Anwaltswahl. Sie können sich den Anwalt Ihres Vertrauens aussuchen — die Versicherung darf Ihnen keinen bestimmten Anwalt vorschreiben. Viele Versicherer bieten zusätzlich eine telefonische Rechtsberatung an, die Sie kostenlos und ohne Selbstbeteiligung nutzen können.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist eine Rechtsschutzversicherung?',
        html: `<p>Eine <strong>Rechtsschutzversicherung</strong> übernimmt die Kosten eines Rechtsstreits — Anwalts- und Gerichtsgebühren, Gutachter, Zeugen und im Fall einer Niederlage auch die gegnerischen Kosten. So lässt sich das eigene Recht durchsetzen, ohne das volle Prozesskostenrisiko allein zu tragen.</p><p>Der Schutz ist <strong>modular</strong> aufgebaut: Man kombiniert die Bausteine, die zur eigenen Lebenssituation passen — etwa Berufs-, Verkehrs-, Miet- oder Privatrechtsschutz. Der Beitrag richtet sich nach diesen Bausteinen, der gewählten Selbstbeteiligung, der Zahlweise und dem Berufsstatus. Dieser Rechner schätzt daraus einen realistischen Monats- und Jahresbeitrag. <strong>Wichtig:</strong> Das Ergebnis ist eine grobe Orientierung und kein verbindliches Angebot — die tatsächlichen Tarife unterscheiden sich je nach Versicherer, Leistungsumfang und Region zum Teil deutlich. Eine Rechtsschutzversicherung ist damit vor allem eine Absicherung gegen das schwer kalkulierbare Kostenrisiko eines Rechtsstreits: Sie verschafft die finanzielle Freiheit, das eigene Recht auch dann durchzusetzen, wenn der Gegner über mehr Mittel verfügt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Beitrag für einen Single',
        schritte: [
          { label: 'Bausteine', formel: 'Privat 15 € + Beruf 8 € + Verkehr 5 €', ergebnis: '28 €/Monat' },
          { label: 'Berufsstatus', formel: 'angestellt', ergebnis: '× 1,00' },
          { label: 'Selbstbeteiligung 150 €', formel: '− 10 % Rabatt', ergebnis: '× 0,90' },
          { label: 'Zahlweise monatlich', formel: 'kein Rabatt', ergebnis: '× 1,00' },
          { label: 'Monatsbeitrag', formel: '28 € × 1,00 × 0,90', ergebnis: '25,20 €/Monat' },
          { label: 'Jahresbeitrag', formel: '25,20 € × 12', ergebnis: '302,40 €/Jahr' },
        ],
        fazit: 'Ein alleinstehender Angestellter mit Privat-, Berufs- und Verkehrsrechtsschutz und 150 € Selbstbeteiligung zahlt rund 25 € im Monat. Wer jährlich statt monatlich zahlt, spart zusätzlich 5 %. Die Werte sind eine Schätzung — echte Angebote können je nach Versicherer höher oder niedriger ausfallen.',
      },
      {
        typ: 'text',
        titel: 'Wie sich der Beitrag zusammensetzt',
        html: `<p>Der Rechner bildet die übliche Tarifkalkulation nach. Ausgangspunkt ist die <strong>Summe der gewählten Bausteine</strong>. Darauf wirken drei Faktoren: der <strong>Berufsstatus</strong> (Selbstständige zahlen wegen des höheren Streitrisikos rund 15 % mehr, Rentner etwa 5 %, Angestellte den Normalsatz), die <strong>Selbstbeteiligung</strong> (je höher der vereinbarte Eigenanteil, desto größer der Beitragsrabatt) und die <strong>Zahlweise</strong> (jährliche Zahlung bringt meist 5 % Nachlass).</p><p>Diese Stellschrauben erklären, warum zwei Haushalte mit demselben Bausteinpaket sehr unterschiedliche Beiträge zahlen können. Wer die Faktoren kennt, kann den eigenen Tarif gezielt gestalten — etwa eine mittlere Selbstbeteiligung wählen und jährlich zahlen, ohne am Leistungsumfang zu sparen. Die hier hinterlegten Werte sind Modellwerte; reale Versicherer rechnen mit eigenen Tabellen und zusätzlichen Merkmalen wie Wohnort oder Schadenfreiheit.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Die vier Rechtsschutz-Bausteine',
        kopf: ['Baustein', 'Deckt ab', 'Single', 'Familie'],
        zeilen: [
          ['Privat', 'Alltag, Kauf, Internet, Nachbarn', '15 €', '22 €'],
          ['Beruf', 'Kündigung, Abmahnung, Gehalt, Zeugnis', '8 €', '8 €'],
          ['Verkehr', 'Unfall, Bußgeld, Führerschein', '5 €', '7 €'],
          ['Miete', 'Vermieter, Nebenkosten, Kaution', '6 €', '8 €'],
        ],
        fussnote: 'Monatliche Richtbeiträge je Baustein, modellhaft und ohne Rabatte. Die Bausteine lassen sich frei kombinieren; je mehr gebündelt werden, desto günstiger ist meist der Gesamttarif. Die tatsächlichen Preise variieren je nach Versicherer und Leistungsumfang. Der Berufsbaustein kostet im Familientarif gleich viel wie im Single-Tarif, weil er sich auf die antragstellende erwerbstätige Person bezieht — Verkehr und Privat steigen dagegen mit der Zahl der mitversicherten Personen.',
      },
      {
        typ: 'vergleich',
        titel: 'Streitfall mit und ohne Rechtsschutz',
        spalteA: 'Mit Rechtsschutz',
        spalteB: 'Ohne Rechtsschutz',
        zeilen: [
          { kriterium: 'Anwaltskosten', a: 'übernimmt die Versicherung', b: 'voll selbst zu tragen' },
          { kriterium: 'Gerichtskosten', a: 'gedeckt (nach Wartezeit)', b: 'Vorschuss aus eigener Tasche' },
          { kriterium: 'Kosten bei Niederlage', a: 'auch gegnerische Kosten gedeckt', b: 'beide Seiten selbst zu zahlen' },
          { kriterium: 'Eigenanteil', a: 'nur die Selbstbeteiligung', b: 'volles Kostenrisiko' },
          { kriterium: 'Zugang zum Recht', a: 'unabhängig vom Streitwert', b: 'oft Verzicht aus Kostenangst' },
          { kriterium: 'Kostenrisiko', a: 'auf die Selbstbeteiligung begrenzt', b: 'ein Prozess kostet schnell das Vielfache des Jahresbeitrags' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Selbstbeteiligung: niedrig oder hoch?',
        spalteA: 'Niedrige SB (0–150 €)',
        spalteB: 'Hohe SB (250–500 €)',
        zeilen: [
          { kriterium: 'Monatsbeitrag', a: 'höher (0 € SB = voller Preis)', b: 'günstiger (500 € = −25 %)' },
          { kriterium: 'Eigenanteil je Fall', a: 'gering oder keiner', b: '250–500 € pro Streitfall' },
          { kriterium: 'Geeignet für', a: 'wer öfter mit Streit rechnet', b: 'wer selten Fälle erwartet' },
          { kriterium: 'Planbarkeit', a: 'kaum Eigenkosten im Fall', b: 'niedrige feste Prämie' },
          { kriterium: 'Empfehlung', a: '150–250 € als Kompromiss (−10 bis −18 %)', b: 'nur bei sehr geringem Streitrisiko sinnvoll' },
        ],
      },
      {
        typ: 'text',
        titel: 'Wann lohnt sich der Schutz?',
        html: `<p>Ob sich Rechtsschutz lohnt, ist eine einfache Abwägung: Der Jahresbeitrag von rund 300 € steht einem möglichen Streitwert gegenüber, der schnell ein Vielfaches beträgt. Eine <strong>Kündigungsschutzklage</strong> kann je nach Gehalt 3.000 bis 8.000 € kosten, ein Mietstreit 1.000 bis 3.000 €. Schon ein einziger ernsthafter Streitfall kann damit teurer werden als zehn Jahre Beitrag.</p><p>Besonders sinnvoll ist der Schutz für <strong>Arbeitnehmer</strong> (etwa bei Streit um Kündigung, Abfindung oder Zeugnis — siehe <a href="/arbeit/abfindungsrechner">Abfindungs-Rechner</a> und <a href="/arbeit/kuendigungsfrist-rechner">Kündigungsfrist-Rechner</a>), für <strong>Mieter</strong> (zum Beispiel bei Streit um Nebenkosten oder die <a href="/wohnen/mietpreisbremse-rechner">Mietpreisbremse</a>) und für <strong>Vielfahrer</strong>. Wer dagegen kaum rechtliche Risiken hat, kann auf einzelne Bausteine verzichten und so sparen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Typische Fälle aus der Praxis',
        html: `<p>Wofür Rechtsschutz konkret einspringt, zeigen Alltagsbeispiele. Im <strong>Berufsrechtsschutz</strong> sind es vor allem Kündigungsschutzklagen, Streit um Abmahnungen, ausstehendes Gehalt oder ein fehlerhaftes Arbeitszeugnis. Der <strong>Mietrechtsschutz</strong> greift bei überhöhten Nebenkostenabrechnungen, Streit um die Kaution oder Mängeln in der Wohnung.</p><p>Im <strong>Verkehrsrechtsschutz</strong> geht es um Bußgeldbescheide, die Schadensregulierung nach einem Unfall oder den drohenden Entzug des Führerscheins. Der <strong>Privatrechtsschutz</strong> deckt typische Verbraucherfälle ab — etwa Gewährleistung beim Autokauf, Ärger mit Online-Händlern oder Nachbarschaftsstreit. Diese Bandbreite macht deutlich, warum die Bausteine einzeln wählbar sind: Nicht jeder braucht jeden Bereich, und genau das hält den Beitrag schlank. Wer etwa kein Auto besitzt, kann den Verkehrsbaustein weglassen; wer im Eigenheim wohnt, braucht den Mietrechtsschutz nicht. Die richtige Kombination ergibt sich aus der eigenen Lebenssituation und sollte bei Veränderungen — Umzug, Jobwechsel, Familiengründung — neu überprüft werden.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Wartezeiten beachten',
        text: 'Die meisten Rechtsschutzbausteine haben eine Wartezeit von rund drei Monaten: Erst danach besteht voller Schutz. Eine Ausnahme ist vor allem der Verkehrsrechtsschutz, der häufig sofort ohne Wartezeit greift. Entscheidend ist, die Versicherung abzuschließen, bevor ein Konflikt entsteht — denn für bereits laufende oder absehbare Streitigkeiten zahlt keine Rechtsschutzversicherung. Das ist einer der häufigsten Ablehnungsgründe: Wer erst nach der Kündigung oder mitten im Mietstreit abschließt, geht leer aus. Rechtsschutz ist Vorsorge, kein nachträglicher Kostenersatz. Manche Tarife verzichten beim Wechsel von einem bestehenden Vertrag auf die erneute Wartezeit (sogenannte Vorversicherungs-Anrechnung) — ein Punkt, der sich beim Anbieterwechsel zu erfragen lohnt. Wer akut Streit absehen kann, sollte also nicht zögern, sondern den Schutz frühzeitig einrichten.',
      },
      {
        typ: 'vergleich',
        titel: 'Single- oder Familientarif?',
        spalteA: 'Single-Tarif',
        spalteB: 'Familien-Tarif',
        zeilen: [
          { kriterium: 'Versicherte', a: 'nur die antragstellende Person', b: 'Partner und Kinder mitversichert' },
          { kriterium: 'Privat-Baustein', a: 'ca. 15 €/Monat', b: 'ca. 22 €/Monat' },
          { kriterium: 'Kinder', a: 'nicht abgedeckt', b: 'unverheiratete Kinder meist bis Ausbildungsende' },
          { kriterium: 'Sinnvoll für', a: 'Alleinstehende', b: 'Paare und Familien im selben Haushalt' },
          { kriterium: 'Kostenvorteil', a: 'ein eigener Vertrag pro Person nötig', b: 'oft günstiger als mehrere Einzelverträge' },
        ],
      },
      {
        typ: 'text',
        titel: 'Was die Versicherung nicht abdeckt',
        html: `<p>Eine Rechtsschutzversicherung deckt längst nicht jeden Streit. Zu den typischen <strong>Ausschlüssen</strong> gehören vorsätzlich begangene Straftaten, Streitigkeiten rund um den <strong>Hausbau</strong> und Baurisiken, <strong>Kapitalanlagen und Spekulationsgeschäfte</strong> sowie bereits vor Vertragsschluss bestehende Konflikte.</p><p>Auch <strong>familienrechtliche Verfahren</strong> sind meist nur eingeschränkt abgedeckt: Eine Scheidung wird in der Regel nur als anwaltliche Erstberatung übernommen, nicht das gesamte Verfahren — die tatsächlichen Kosten zeigt der <a href="/arbeit/scheidungskosten-rechner">Scheidungskosten-Rechner</a>. Vor dem Abschluss lohnt deshalb ein genauer Blick in die Leistungsbeschreibung: Welche Bereiche sind eingeschlossen, welche ausgeschlossen, und gibt es Höchstgrenzen je Fall? Diese Details entscheiden im Ernstfall über die Deckung. Auch Wartezeiten und sogenannte Vorerstreckungsklauseln, die zeitlich vor dem Vertrag liegende Ursachen ausschließen, sind hier geregelt — wer sie übersieht, erlebt im Schadensfall böse Überraschungen.</p>`,

      },
      {
        typ: 'text',
        titel: 'Freie Anwaltswahl und Gutachterverfahren',
        html: `<p>Ein zentrales Recht der Versicherten ist die <strong>freie Anwaltswahl</strong>. Nach § 127 VVG dürfen Sie den Anwalt Ihres Vertrauens selbst aussuchen — die Versicherung darf Ihnen keinen bestimmten Anwalt vorschreiben. Das sichert eine unabhängige Vertretung Ihrer Interessen.</p><p>Bei Meinungsverschiedenheiten darüber, ob ein Fall hinreichende Aussicht auf Erfolg hat, sieht § 128 VVG ein <strong>Gutachterverfahren</strong> (Stichentscheid) vor: Ein unabhängiger Anwalt beurteilt die Erfolgsaussichten, wenn die Versicherung die Deckung ablehnt. Viele Tarife bieten zusätzlich eine kostenlose telefonische Erstberatung, die nicht auf die Selbstbeteiligung angerechnet wird — eine niedrigschwellige Möglichkeit, eine erste Einschätzung zu bekommen, bevor ein teures Verfahren beginnt. Gerade dieser frühe, unverbindliche Rat hilft oft, einen Streit ohne Gericht beizulegen oder die eigenen Erfolgsaussichten realistisch einzuschätzen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'So sparen Sie beim Beitrag',
        text: 'Mehrere Stellschrauben senken den Beitrag, ohne den Schutz zu schwächen. Bündeln Sie die benötigten Bausteine in einem Kombi-Paket — das ist meist günstiger als einzelne Verträge. Eine Selbstbeteiligung von 150 bis 250 € reduziert die Prämie deutlich, hält den Eigenanteil im Streitfall aber überschaubar. Wer jährlich statt monatlich zahlt, bekommt häufig rund 5 % Rabatt. Vergleichen Sie Tarife regelmäßig, denn die Angebote ändern sich laufend. Und prüfen Sie, ob ein Gruppen- oder Verbandsrechtsschutz über Gewerkschaft, Automobilclub oder Mieterverein günstiger ist als ein eigener Vertrag. Gewerkschaftsmitglieder etwa haben für arbeitsrechtliche Streitigkeiten oft bereits kostenlosen Rechtsschutz und brauchen den Berufsbaustein dann gar nicht. Ein letzter Hebel ist die Vertragslaufzeit: Kurze Laufzeiten mit jährlicher Kündigungsmöglichkeit halten Sie flexibel, falls ein günstigeres Angebot auftaucht.',
      },
      {
        typ: 'checkliste',
        titel: 'Checkliste vor dem Abschluss',
        punkte: [
          'Bedarf je Lebenssituation klären: Arbeitnehmer, Mieter, Vielfahrer oder Familie?',
          'Passende Bausteine auswählen und unnötige weglassen.',
          'Selbstbeteiligung festlegen — 150 bis 250 € sind ein guter Kompromiss.',
          'Wartezeiten und Leistungsausschlüsse genau lesen.',
          'Deckungssumme, Auslandsschutz und Höchstgrenzen je Fall prüfen.',
          'Prüfen, ob über Gewerkschaft, Verein oder Automobilclub bereits Schutz besteht.',
          'Vertragslaufzeit und Kündigungsfristen beachten, um flexibel zu bleiben.',
          'Mehrere Angebote vergleichen, bevor man sich festlegt.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kurzfazit',
        text: 'Der Beitrag einer Rechtsschutzversicherung hängt von den gewählten Bausteinen, der Selbstbeteiligung, der Zahlweise und dem Berufsstatus ab — für Singles liegt er typisch bei rund 20 bis 35 € im Monat, für Familien etwas höher. Der Rechner liefert daraus eine Schätzung, aber kein verbindliches Angebot: Die tatsächlichen Tarife unterscheiden sich je nach Versicherer, Leistungsumfang und Region zum Teil erheblich. Nutzen Sie das Ergebnis als Orientierung und holen Sie vor dem Abschluss konkrete Angebote ein. Achten Sie dabei besonders auf Wartezeiten, Ausschlüsse und Deckungssummen. Ob sich der Abschluss lohnt, hängt am Ende von der persönlichen Risikolage ab — wer als Arbeitnehmer, Mieter oder Vielfahrer einem realen Streitrisiko ausgesetzt ist, profitiert in der Regel deutlich stärker als jemand mit ruhiger Rechtslage. Dieser Rechner ersetzt keine individuelle Versicherungsberatung.',
      },
    ],
    quellen: [
      { titel: 'VVG § 127 – Freie Anwaltswahl in der Rechtsschutzversicherung', url: 'https://www.gesetze-im-internet.de/vvg_2008/__127.html' },
      { titel: 'VVG § 128 – Gutachterverfahren bei Meinungsverschiedenheiten', url: 'https://www.gesetze-im-internet.de/vvg_2008/__128.html' },
      { titel: 'Bundesanstalt für Finanzdienstleistungsaufsicht (BaFin) – Rechtsschutzversicherung', url: 'https://www.bafin.de/DE/Verbraucher/Versicherung/Produkte/Rechtsschutz/rechtsschutz_node.html' },
      { titel: 'Verbraucherzentrale – Rechtsschutzversicherung: Was sie leistet', url: 'https://www.verbraucherzentrale.de/wissen/geld-versicherungen/weitere-versicherungen/rechtsschutzversicherung' },
    ],
  },
  {
    slug: 'freelancer-stundensatz-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Freelancer-Stundensatz-Rechner',
    beschreibung: 'Freelancer-Stundensatz berechnen: Vom Wunsch-Netto zum nötigen Stundensatz inkl. Steuern, Versicherungen und Betriebskosten.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Freelancer-Stundensatz-Rechner — Kalkulation',
    metaDescription: 'Stundensatz für Freelancer berechnen: Vom Wunsch-Netto über Versicherungen und Steuern zum nötigen Stundensatz ✓ Tagessatz ✓ KI-Erklärung.',
    keywords: ['freelancer stundensatz rechner', 'stundensatz berechnen freelancer', 'stundensatz selbstständige', 'freelancer stundensatz kalkulation', 'selbstständig stundensatz', 'freiberufler stundensatz', 'stundensatz berechnen', 'tagessatz freelancer', 'freelancer honorar', 'stundensatz kalkulator'],
    icon: '🖥️',
    // W185: vorher „÷ 1.200 Std = 56,43 €/Std“; jetzt Stunden und Satz aus den Startwerten (FL, siehe Dateikopf).
    beispiel: `Beispiel: 3.000 € Netto-Wunsch + 450 € KV + 300 € Rente + 200 € Betrieb = 3.950 € ÷ 0,7 = 5.642,86 €/Monat × 12 = 67.714 € ÷ ${FL_STD} Std (${FL.arbeitstageJahr} Arbeitstage × 6 Std) = ${FL_SATZ} €/Std netto.`,
    faq: [
      {
        frage: 'Wie berechne ich meinen Stundensatz als Freelancer?',
        antwort: 'Addieren Sie Ihr gewünschtes Netto-Einkommen, Krankenversicherung, Rentenvorsorge und Betriebsausgaben. Teilen Sie durch (1 − Steuersatz) um den Brutto-Bedarf zu erhalten. Multiplizieren Sie mit 12 und teilen Sie durch Ihre fakturierbaren Jahresstunden (typisch: 1.000–1.400). Das Ergebnis ist Ihr nötiger Netto-Stundensatz.',
      },
      {
        frage: 'Warum muss der Freelancer-Stundensatz höher sein als bei Angestellten?',
        antwort: 'Als Freelancer zahlen Sie Krankenversicherung, Rentenvorsorge und Sozialabgaben komplett selbst (ein Angestellter bekommt ~20% vom Arbeitgeber dazu). Außerdem haben Sie keinen bezahlten Urlaub, keine Lohnfortzahlung bei Krankheit und unbezahlte Verwaltungszeit. Faustregel: Der Freelancer-Stundensatz sollte mindestens 1,5× bis 2× über dem vergleichbaren Angestellten-Stundenlohn liegen.',
      },
      {
        frage: 'Was ist ein guter Stundensatz für Freelancer?',
        antwort: 'Das hängt von der Branche ab: IT-Entwickler 80–120 €/Std, Designer 60–100 €, Texter 50–90 €, Marketing 70–130 €, Berater 100–250 €. Ein Stundensatz unter 50 € ist für viele Branchen nicht nachhaltig, da er nach Abzug aller Kosten kaum ein auskömmliches Netto-Einkommen ermöglicht.',
      },
      {
        frage: 'Welche Kosten muss ich als Freelancer einkalkulieren?',
        antwort: 'Die wichtigsten Kosten: Krankenversicherung (450–900 €/Monat), Rentenvorsorge (300–500 €), Betriebsausgaben (Büro, Software, Telefon: 200–500 €), Berufshaftpflicht, Steuerberater, Weiterbildung und Rücklagen für Krankheit und Auftragsflauten (empfohlen: 3–6 Monatsgehälter). Dazu kommt die Einkommensteuer (25–42% je nach Einkommen).',
      },
      {
        frage: 'Soll ich als Freelancer die Kleinunternehmerregelung nutzen?',
        antwort: 'Die Kleinunternehmerregelung (keine USt, solange Vorjahresumsatz unter 25.000 € und laufender Jahresumsatz unter 100.000 € — § 19 UStG seit 01.01.2025) lohnt sich vor allem bei Privatkunden und niedrigen Betriebsausgaben. Bei B2B-Kunden ist sie meist nachteilig: Die USt ist für Geschäftskunden ein durchlaufender Posten, und Sie können keine Vorsteuer aus Ihren Einkäufen abziehen. Für die meisten Freelancer empfiehlt sich die Regelbesteuerung.',
      },
      {
        frage: 'Wie viele Stunden kann ich realistisch pro Monat fakturieren?',
        antwort: 'Realistisch sind 100–120 fakturierbare Stunden pro Monat (bei 5 Arbeitstagen/Woche und 6 produktiven Stunden/Tag). Die restliche Zeit geht für Akquise, Angebotserstellung, Buchhaltung, E-Mails und Verwaltung drauf. Viele Freelancer überschätzen ihre fakturierbare Zeit — planen Sie lieber konservativ und freuen Sie sich über Mehreinnahmen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum der richtige Stundensatz entscheidend ist',
        html: `<p>Der Stundensatz ist die wichtigste Stellschraube jeder selbstständigen Tätigkeit — und zugleich die am häufigsten unterschätzte. Der typische Fehler: Wer aus dem Angestelltenverhältnis kommt, teilt sein bisheriges Bruttogehalt durch die Monatsstunden und landet bei einem scheinbar fairen Satz. Diese Rechnung blendet aus, dass ein Freelancer Krankenversicherung, Altersvorsorge, Steuern und alle Betriebskosten allein trägt und nur einen Teil seiner Arbeitszeit überhaupt in Rechnung stellen kann.</p><p>Dieser Rechner dreht die Logik um: Er startet beim gewünschten Netto-Einkommen und addiert Schritt für Schritt alle Kosten, bis der Satz feststeht, den Sie wirklich brauchen — pro Stunde und als Tagessatz. So sehen Sie, ob Ihr Wunschpreis am Markt durchsetzbar ist. Das Ergebnis ist eine Orientierung für die eigene Kalkulation, keine Steuer- oder Honorarberatung. Wer den Vergleich zum <a href="/finanzen/stundenlohn-rechner">Stundenlohn als Angestellter</a> sucht, sieht den Unterschied sofort.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Vom Wunsch-Netto zum Stundensatz',
        schritte: [
          { label: 'Wunsch-Netto', formel: 'gewünschtes Netto-Einkommen', ergebnis: '3.000 €/Monat' },
          { label: 'Plus feste Kosten', formel: '+ 450 KV + 300 Rente + 200 Betrieb', ergebnis: '+ 950 €' },
          { label: 'Netto-Bedarf', formel: '3.000 + 950', ergebnis: '3.950 €/Monat' },
          { label: 'Steuer einrechnen', formel: '3.950 ÷ (1 − 0,30)', ergebnis: '5.643 €/Monat' },
          { label: 'Jahresbedarf', formel: '5.643 × 12', ergebnis: '67.714 €/Jahr' },
          // W185: Stunden-Schritt ergänzt und Satz aus den Startwerten (vorher fest 1.200 Std → 56,43 €/Std).
          { label: 'Fakturierbare Stunden', formel: `${FL.arbeitstageJahr} Arbeitstage × 6 Std`, ergebnis: `${FL_STD} Std/Jahr` },
          { label: 'Stundensatz netto', formel: `67.714 ÷ ${FL_STD} fakturierbare Std`, ergebnis: `${FL_SATZ} €/Std` },
        ],
        // W185: vorher „rund 1.200 fakturierbaren Jahresstunden … 56,43 € … rund 339 €“.
        fazit: `Aus 3.000 € Wunsch-Netto wird bei 30 % Steuersatz und ${FL_STD} fakturierbaren Jahresstunden ein Netto-Stundensatz von ${FL_SATZ} €. Die Stunden entsprechen den Startwerten des Rechners: fünf Arbeitstage pro Woche, 30 Urlaubs- und 10 Krankheitstage sowie die bundesweiten Feiertage ergeben ${FL.arbeitstageJahr} Arbeitstage mit je sechs produktiven Stunden. Bei Regelbesteuerung kommen darauf noch 19 % Umsatzsteuer, die für Geschäftskunden ein durchlaufender Posten ist. Der Tagessatz ergibt sich aus Stundensatz × produktive Stunden pro Tag — bei sechs Stunden also rund ${fmtZ(FL.tagessatzNetto)} €. Diese drei Zahlen — Stundensatz netto, Stundensatz brutto und Tagessatz — sollten in jedem Angebot zueinander passen.`,
      },
      {
        typ: 'text',
        titel: 'Welche Kosten in den Stundensatz gehören',
        html: `<p>In einen tragfähigen Stundensatz fließen weit mehr Posten ein als das reine Wunsch-Einkommen. Den größten Brocken bildet die <strong>Krankenversicherung</strong>: Als Selbstständiger zahlen Sie den vollen Beitrag allein, je nach Tarif und Einkommen rund 450 bis 900 Euro im Monat. Dazu kommt die <strong>Altersvorsorge</strong> — wer im Alter nicht abrutschen will, sollte mindestens 300 bis 500 Euro monatlich zurücklegen.</p><p>Hinzu treten die laufenden <strong>Betriebsausgaben</strong>: Büro oder Coworking, Software-Abos, Telefon und Internet, Fachliteratur, Versicherungen und der Steuerberater. Auch <strong>Rücklagen</strong> für Krankheit, Auftragsflauten und Weiterbildung gehören in die Kalkulation, denn anders als Angestellte erhalten Freelancer keine Lohnfortzahlung. Erst auf die Summe all dieser Posten wird die <a href="/finanzen/einkommensteuer-rechner">Einkommensteuer</a> aufgeschlagen — je nach Gewinn zwischen 25 und 42 Prozent. Was dann übrig bleibt, ist der monatliche Brutto-Bedarf, den der Stundensatz erwirtschaften muss.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kostenaufschlüsselung am Beispiel',
        kopf: ['Posten', 'Betrag/Monat', 'Anteil'],
        zeilen: [
          ['Netto-Einkommen', '3.000 €', '53,2 %'],
          ['Einkommensteuer (≈ 30 %)', '1.693 €', '30,0 %'],
          ['Krankenversicherung', '450 €', '8,0 %'],
          ['Altersvorsorge', '300 €', '5,3 %'],
          ['Betriebsausgaben', '200 €', '3,5 %'],
          ['Brutto-Bedarf gesamt', '5.643 €', '100 %'],
        ],
        fussnote: 'Aufschlüsselung des monatlichen Brutto-Bedarfs aus dem Beispiel (3.000 € Wunsch-Netto, 30 % Steuersatz). Die Einkommensteuer ergibt sich als Differenz zwischen dem Netto-Bedarf von 3.950 € und dem Brutto-Bedarf von 5.643 €. Die Anteile machen deutlich, dass weniger als die Hälfte des erwirtschafteten Umsatzes als verfügbares Einkommen ankommt — der Rest fließt in Steuern, Vorsorge und Betrieb. Wer das ausblendet, kalkuliert seinen Satz zwangsläufig zu niedrig. Der konkrete Steuersatz hängt vom Gewinn ab und steigt mit zunehmendem Einkommen: Bei einem höheren Wunsch-Netto verschiebt sich der Anteil der Einkommensteuer nach oben, weil der progressive Tarif greift. Deshalb lohnt es sich, die eigene Aufstellung mit den persönlichen Werten zu wiederholen, statt pauschal mit 30 Prozent zu rechnen.',
      },
      {
        typ: 'text',
        titel: 'Fakturierbare Stunden realistisch ansetzen',
        html: `<p>Der zweite große Hebel neben den Kosten sind die <strong>fakturierbaren Stunden</strong> — und genau hier verrechnen sich die meisten. Ein Jahr hat 365 Tage, doch nach Abzug von Wochenenden, Urlaub, Krankheit und Feiertagen bleiben nur rund 200 bis 220 Arbeitstage. Schon das reduziert die theoretisch verfügbare Zeit erheblich.</p><p>Von diesen Arbeitstagen ist zudem nicht jede Stunde abrechenbar. <strong>Akquise, Angebotserstellung, Buchhaltung, E-Mails, Weiterbildung und Verwaltung</strong> verschlingen typischerweise 20 bis 30 Prozent der Arbeitszeit, ohne dass eine Rechnung dabei herausspringt. Realistisch bleiben damit nur etwa 100 bis 120 fakturierbare Stunden pro Monat. Wer mit 160 Stunden kalkuliert, setzt seinen Stundensatz systematisch zu niedrig an und arbeitet die Differenz unbezahlt nach. Die Faustregel lautet deshalb: lieber konservativ planen und sich über jede zusätzliche abrechenbare Stunde freuen, als die Auslastung schönzurechnen und am Monatsende ins Minus zu rutschen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Typische Stundensätze nach Branche 2026',
        kopf: ['Branche', 'Erfahren', 'Einsteiger (−20–40 %)'],
        zeilen: [
          ['IT-Entwicklung', '80–120 €', '50–95 €'],
          ['Senior-Beratung', '120–180 €', '75–145 €'],
          ['Design & Kreativ', '60–100 €', '40–80 €'],
          ['Text & Content', '50–90 €', '30–70 €'],
          ['Marketing', '70–130 €', '45–105 €'],
          ['Übersetzung', '60–80 €', '40–65 €'],
          ['Beratung & Coaching', '100–250 €', '60–200 €'],
        ],
        fussnote: 'Marktübliche Netto-Stundensätze für Freelancer in Deutschland 2026, je nach Branche, Erfahrung und Region. Berufseinsteiger liegen meist 20 bis 40 Prozent unter den Sätzen erfahrener Kräfte. Die Spannen sind Orientierungswerte und keine festen Tarife — gleichen Sie Ihren kalkulierten Satz immer mit dem aktuellen Marktniveau Ihrer Branche ab, um konkurrenzfähig und zugleich auskömmlich zu bleiben. Innerhalb einer Branche entscheidet vor allem die Spezialisierung über die Position in der Spanne: Wer ein gefragtes Nischenwissen mitbringt oder nachweisbare Projekterfolge vorweist, kann das obere Ende verlangen, während breit aufgestellte Generalisten eher im Mittelfeld landen. Auch die Region spielt eine Rolle — in Ballungsräumen werden tendenziell höhere Sätze gezahlt als in strukturschwächeren Gegenden.',
      },
      {
        typ: 'text',
        titel: 'Warum Freelancer mehr brauchen als Angestellte',
        html: `<p>Ein verbreitetes Missverständnis: Viele orientieren sich am Stundenlohn von Angestellten. Ein Angestellter mit 4.000 Euro brutto kommt rechnerisch auf etwa 23 Euro pro Stunde — als Freelancer kämen Sie damit nicht aus. Der Grund liegt in drei Lücken. Erstens trägt bei Angestellten der Arbeitgeber rund 20 Prozent <strong>Sozialversicherungsbeiträge</strong> obendrauf; als Selbstständiger zahlen Sie diese komplett selbst. Ein Blick in den <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a> zeigt, wie viel vom Angestelltenbrutto netto übrig bleibt.</p><p>Zweitens gibt es weder bezahlten Urlaub noch Lohnfortzahlung im Krankheitsfall. Drittens ist ein erheblicher Teil der Arbeitszeit unbezahlte Verwaltung. Als Faustregel sollte der Freelancer-Satz mindestens das 1,5- bis 2-Fache des vergleichbaren Angestellten-Stundenlohns betragen. Je nach Rechtsform kann zusätzlich <a href="/finanzen/gewerbesteuer-rechner">Gewerbesteuer</a> anfallen — Freiberufler sind davon befreit, Gewerbetreibende nicht.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Netto- oder Brutto-Stundensatz?',
        text: 'Der kalkulierte Stundensatz ist zunächst ein Netto-Satz — er deckt Ihre Kosten und Ihr Wunsch-Einkommen. Bei Regelbesteuerung kommen darauf 19 Prozent Umsatzsteuer, die Sie auf der Rechnung gesondert ausweisen und ans Finanzamt abführen. Für Geschäftskunden ist diese Umsatzsteuer ein durchlaufender Posten, den sie als Vorsteuer zurückholen — der Brutto-Satz ist für B2B-Kunden also kein echter Mehrpreis. Kleinunternehmer nach § 19 UStG weisen dagegen keine Umsatzsteuer aus. Der Tagessatz schließlich ergibt sich direkt aus dem Stundensatz: Stundensatz × produktive Stunden pro Tag. Bei 56,43 € und sechs Stunden sind das rund 339 € am Tag. Wer mit Tagessätzen kalkuliert, sollte dieselbe konservative Stundenbasis verwenden wie bei der Stundensatz-Rechnung, damit beide Werte zueinander passen. In manchen Branchen ist der Tagessatz die übliche Verhandlungsgröße, in anderen der Stundensatz — wichtig ist nur, dass beide aus derselben Kalkulation stammen und nicht unabhängig voneinander geschätzt werden.',
      },
      {
        typ: 'tabelle',
        titel: 'Kleinunternehmer oder Regelbesteuerung?',
        kopf: ['Merkmal', 'Kleinunternehmer (§ 19)', 'Regelbesteuerung'],
        zeilen: [
          ['Umsatzsteuer', 'keine auf Rechnungen', '19 % (bzw. 7 %)'],
          ['Vorsteuerabzug', 'nicht möglich', 'voll möglich'],
          ['Voranmeldung', 'entfällt', 'monatlich oder quartalsweise'],
          ['Aufwand', 'gering', 'höher (USt-Meldungen)'],
          ['Lohnt sich bei', 'Privatkunden, wenig Ausgaben', 'B2B, hohe Investitionen'],
        ],
        fussnote: 'Gegenüberstellung der beiden Besteuerungsformen für Freelancer. Die Kleinunternehmerregelung spart Bürokratie und erlaubt günstigere Endpreise für Privatkunden, kostet aber den Vorsteuerabzug. Wer überwiegend für Geschäftskunden arbeitet oder hohe Anschaffungen plant, fährt mit der Regelbesteuerung meist besser, weil die Umsatzsteuer für B2B-Kunden neutral ist und die Vorsteuer aus Einkäufen erstattet wird. Die Entscheidung sollte bewusst und nicht nebenbei fallen. Zu bedenken ist auch, dass ein Wechsel von der Kleinunternehmerregelung zur Regelbesteuerung Sie für mehrere Jahre bindet — ein Hin und Her ist nicht möglich. Wer absehbar wächst oder größere Investitionen plant, sollte die Regelbesteuerung deshalb von Anfang an in Betracht ziehen, statt erst beim Überschreiten der Grenze umzustellen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Kleinunternehmer-Grenzen 2026 (§ 19 UStG)',
        text: 'Seit dem 1. Januar 2025 gelten neue Schwellen für die Kleinunternehmerregelung — sie haben die alten Werte von 22.000 und 50.000 Euro abgelöst und gelten 2026 unverändert. Maßgeblich sind zwei Grenzen: Der Vorjahresumsatz darf 25.000 Euro netto nicht überschritten haben, und der laufende Jahresumsatz darf 100.000 Euro nicht übersteigen. Anders als früher ist die zweite Grenze keine Prognose mehr: Wird sie unterjährig überschritten, fällt die Kleinunternehmer-Eigenschaft mit sofortiger Wirkung weg — ab dem Umsatz, der die Grenze übersteigt, wird Umsatzsteuer fällig. Wer also stark wächst, sollte den laufenden Umsatz im Blick behalten und rechtzeitig auf Regelbesteuerung umstellen, um keine Nachzahlung zu riskieren. Im Zweifel klärt der Steuerberater, welche Variante zur eigenen Kundenstruktur passt.',
      },
      {
        typ: 'checkliste',
        titel: 'Stundensatz nachhaltig kalkulieren',
        punkte: [
          'Alle Kostenposten erfassen — Netto-Wunsch, Krankenversicherung, Altersvorsorge, Betriebsausgaben und Rücklagen.',
          'Steuersatz realistisch ansetzen (je nach Gewinn 25 bis 42 Prozent).',
          'Fakturierbare Stunden konservativ schätzen — eher 100 bis 120 als 160 pro Monat.',
          'Einen Puffer von 10 bis 15 Prozent für unvorhergesehene Kosten einplanen.',
          'Den Satz jährlich mindestens um die Inflationsrate erhöhen.',
          'Mit dem Marktniveau der eigenen Branche abgleichen, um konkurrenzfähig zu bleiben.',
          'Lieber großzügig kalkulieren — ein Rabatt ist leichter zu geben als eine nachträgliche Erhöhung.',
          'Bewusst zwischen Kleinunternehmerregelung und Regelbesteuerung entscheiden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kurzfazit',
        text: 'Der nötige Stundensatz ergibt sich aus dem gewünschten Netto-Einkommen, allen Versicherungen, der Altersvorsorge, den Betriebskosten, der Einkommensteuer und den realistisch fakturierbaren Stunden — und liegt fast immer deutlich höher, als man auf den ersten Blick vermutet. Die naive Rechnung „Wunsch-Netto geteilt durch Monatsstunden" führt regelmäßig zu Sätzen, die nicht einmal die Sozialversicherung decken. Nutzen Sie das Ergebnis dieses Rechners als Orientierung für die eigene Kalkulation und Verhandlung, nicht als verbindliche Vorgabe: Die tatsächlich durchsetzbaren Honorare hängen von Branche, Erfahrung, Region und Verhandlungsgeschick ab. Dieser Rechner ersetzt keine Steuer- oder Honorarberatung — bei steuerlichen Fragen, etwa zur Besteuerungsform oder zur Gewinnermittlung, ist ein Steuerberater die richtige Adresse. Prüfen Sie Ihre Kalkulation außerdem mindestens einmal im Jahr und passen Sie den Satz an gestiegene Kosten und Marktveränderungen an.',
      },
    ],
    quellen: [
      { titel: 'UStG § 19 – Kleinunternehmer (Grenzen 25.000 € / 100.000 € seit 01.01.2025)', url: 'https://www.gesetze-im-internet.de/ustg_1980/__19.html' },
      { titel: 'BMF-Schreiben v. 18.03.2025 – Neuregelung der Kleinunternehmerbesteuerung', url: 'https://www.bundesfinanzministerium.de/' },
      { titel: 'EStG § 32a – Einkommensteuertarif (Brutto-Bedarf/Steuersatz)', url: 'https://www.gesetze-im-internet.de/estg/__32a.html' },
      { titel: 'Deutsche Rentenversicherung – Selbstständige & Altersvorsorge', url: 'https://www.deutsche-rentenversicherung.de/' },
    ],
  },
  {
    slug: 'kuendigungsfrist-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Kündigungsfrist-Rechner',
    beschreibung: 'Kündigungsfrist berechnen: nach Gesetz, Arbeits- oder Tarifvertrag, für Arbeitnehmer und Arbeitgeber, mit dem frühesten Ende des Arbeitsverhältnisses.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Kündigungsfrist-Rechner — § 622 BGB',
    metaDescription: 'Kündigungsfrist berechnen: gesetzliche Fristen für Arbeitnehmer und Arbeitgeber oder die Frist aus dem Vertrag — mit Enddatum und KI-Erklärung.',
    keywords: ['kündigungsfrist berechnen', 'kündigungsfrist rechner', 'gesetzliche kündigungsfrist', 'kündigungsfrist arbeitnehmer', 'kündigungsfrist arbeitgeber', '622 bgb', 'letzter arbeitstag berechnen', 'kündigungsfrist probezeit'],
    icon: '📋',
    beispiel: `Der Arbeitgeber kündigt nach 6 Jahren, das Schreiben geht am 10. März 2026 zu: ${KF_6J.kuendigungsFristText}, das Arbeitsverhältnis endet am ${kfLang(KF_6J.ende)}.`,
    // Rechtsaussagen am 28.12.2026 im Wortlaut geprüft (§§ 130, 187, 188, 622, 623, 626 BGB, KSchG, § 38 SGB III, §§ 151, 168 bis
    // 174 SGB IX, § 113 InsO, § 22 BBiG, §§ 18, 19 BEEG, § 17 MuSchG, § 15 TzBfG). Zahlen und Daten kommen aus kuendigungsfrist.ts.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Kündigungsfristen: die Grundregel des § 622 BGB',
        html: `<p>Wie lange ein Arbeitsverhältnis nach einer Kündigung noch läuft, regelt <strong>§ 622 BGB</strong>. Die gesetzliche <strong>Grundfrist</strong> beträgt <strong>vier Wochen</strong>, und zwar „zum Fünfzehnten oder zum Ende eines Kalendermonats“. Das Arbeitsverhältnis endet also nicht einfach vier Wochen nach der Kündigung, sondern am nächsten 15. oder Monatsletzten, der mindestens vier Wochen entfernt liegt.</p><p>Wichtig ist der Unterschied zwischen <strong>Frist</strong> und <strong>Termin</strong>: Die Frist ist die Mindestdauer (vier Wochen sind 28 Tage), der Termin ist der zulässige Endtag. Beides muss erfüllt sein. Liegt das Ende der vier Wochen dazwischen, läuft das Arbeitsverhältnis bis zum nächsten Termin weiter.</p><p>Die Grundfrist gilt für <strong>beide Seiten</strong>. Für den Arbeitgeber wird sie länger, sobald das Arbeitsverhältnis zwei Jahre besteht. Gerechnet wird ab dem Tag, an dem die Kündigung <strong>zugeht</strong>. Dieser Tag selbst zählt nicht mit.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Grundfrist: vier Wochen zum 15.',
        schritte: [
          { label: 'Kündigung geht zu am', formel: '10. März 2026', ergebnis: '10.03.2026' },
          { label: '+ 4 Wochen (28 Tage)', formel: '10.03. + 28 Tage', ergebnis: '07.04.2026' },
          { label: 'Nächster 15. oder Monatsletzter', formel: 'ab dem 07.04.', ergebnis: kfKurz(KF_GRUND.ende) },
        ],
        fazit: `Eine am 10. März zugegangene Kündigung beendet das Arbeitsverhältnis zum ${kfLang(KF_GRUND.ende)}. Die vier Wochen sind schon am 7. April um, der nächste zulässige Endtag ist aber erst der 15.`,
      },
      {
        typ: 'tabelle',
        titel: 'Der Arbeitgeber kündigt: Fristen nach Betriebszugehörigkeit (§ 622 Abs. 2)',
        kopf: ['Betriebszugehörigkeit beim Zugang', 'Frist für den Arbeitgeber', 'Rechtsgrundlage'],
        zeilen: [
          [`unter ${ARBEITGEBER_STAFFEL[0].abJahren} Jahre`, fristText(GRUNDFRIST), '§ 622 Abs. 1'],
          ...ARBEITGEBER_STAFFEL.map((s, i) => [
            `ab ${s.abJahren} Jahre`,
            fristText({ anzahl: s.monate, einheit: 'monate', termin: 'monatsende' }),
            `§ 622 Abs. 2 Nr. ${i + 1}`,
          ]),
        ],
        fussnote: `Diese längeren Fristen gelten nach dem Gesetz nur, wenn der Arbeitgeber kündigt. Maßgeblich ist die Betriebszugehörigkeit an dem Tag, an dem die Kündigung zugeht. Ab zwei Jahren endet das Arbeitsverhältnis immer an einem Monatsletzten. Beispiel für die längste Frist: Zugang am 10. Februar 2026 nach 22 Jahren, Ende am ${kfLang(KF_20J.ende)}.`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Der Arbeitgeber kündigt nach 12 Jahren',
        schritte: [
          { label: 'Betriebszugehörigkeit beim Zugang', formel: '01.01.2014 bis 15.06.2026', ergebnis: KF_AG12.betriebszugehoerigkeitText },
          { label: 'Frist nach § 622 Abs. 2 Nr. 5', formel: 'ab 12 Jahren', ergebnis: KF_AG12.kuendigungsFristText },
          { label: 'Zugang am 15.06.2026 + 5 Monate', formel: '15.11.2026, dann Monatsende', ergebnis: kfKurz(KF_AG12.ende) },
        ],
        fazit: `Kündigt der Arbeitgeber nach zwölf Jahren, gelten fünf Monate zum Monatsende. Aus dem 15. Juni wird so der ${kfLang(KF_AG12.ende)}.`,
      },
      {
        typ: 'text',
        titel: 'Wer kündigt? Die längeren Fristen binden nur den Arbeitgeber',
        html: `<p>Die verlängerten Fristen des § 622 Abs. 2 BGB gelten <strong>nur für die Kündigung durch den Arbeitgeber</strong>. Je länger jemand im Betrieb ist, desto früher muss der Arbeitgeber Bescheid geben, von einem Monat (ab zwei Jahren) bis zu sieben Monaten (ab 20 Jahren).</p><p>Kündigt der <strong>Arbeitnehmer</strong> selbst, bleibt es nach dem Gesetz bei <strong>vier Wochen</strong>, egal wie lange er schon im Betrieb ist. Das schützt vor einem plötzlichen Verlust der Stelle, ohne den eigenen Wechsel zu erschweren.</p><p><strong>Achtung beim Vertrag:</strong> In vielen Arbeitsverträgen steht, dass die längeren Fristen für beide Seiten gelten. Das ist erlaubt. Dann gilt auch für die eigene Kündigung die Staffel aus der Tabelle, nach zwölf Jahren also fünf Monate statt vier Wochen. Im Rechner stellen Sie das unter „Gelten die längeren Fristen des Arbeitgebers laut Vertrag auch für Sie?“ ein. Verboten ist nur das Umgekehrte: Für den Arbeitnehmer darf <strong>keine längere Frist</strong> vereinbart sein als für den Arbeitgeber (§ 622 Abs. 6 BGB).</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Arbeitnehmer kündigt oder Arbeitgeber kündigt',
        spalteA: 'Arbeitnehmer kündigt',
        spalteB: 'Arbeitgeber kündigt',
        zeilen: [
          { kriterium: 'Gesetzliche Frist', a: '4 Wochen', b: '4 Wochen, ab 2 Jahren 1 bis 7 Monate' },
          { kriterium: 'Hängt von der Dauer ab?', a: 'nein, außer der Vertrag sagt es', b: 'ja, je länger, desto länger' },
          { kriterium: 'Endtag', a: '15. oder Monatsende', b: 'ab 2 Jahren nur Monatsende' },
          { kriterium: 'Grund nötig?', a: 'nein', b: `ja, nach mehr als 6 Monaten in Betrieben mit mehr als ${KSCHG_BETRIEBSGROESSE} Arbeitnehmern` },
          { kriterium: 'Schriftform', a: 'Papier und Unterschrift', b: 'Papier und Unterschrift' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Der Arbeitnehmer kündigt nach 12 Jahren',
        schritte: [
          { label: 'Zugang der eigenen Kündigung', formel: 'beschäftigt seit 01.01.2014', ergebnis: '15.06.2026' },
          { label: 'Gesetzliche Frist: 4 Wochen', formel: '15.06. + 28 Tage = 13.07., dann der 15.', ergebnis: kfKurz(KF_AN12.ende) },
          { label: 'Längere Fristen laut Vertrag für beide', formel: KF_AN12_VERTRAG.kuendigungsFristText, ergebnis: kfKurz(KF_AN12_VERTRAG.ende) },
        ],
        fazit: `Ein Satz im Arbeitsvertrag macht hier viereinhalb Monate aus. Sehen Sie nach, bevor Sie beim neuen Arbeitgeber einen Beginn zusagen.`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kündigung in der Probezeit',
        schritte: [
          { label: 'Zugang in der vereinbarten Probezeit', formel: 'beschäftigt seit 01.12.2025', ergebnis: '10.02.2026' },
          { label: 'Frist nach § 622 Abs. 3', formel: '10.02. + 14 Tage', ergebnis: kfKurz(KF_PROBE.ende) },
        ],
        fazit: 'In der Probezeit gelten zwei Wochen, ohne festen Endtag und für beide Seiten. Die Probezeit muss vereinbart sein und darf höchstens sechs Monate dauern. Es genügt, wenn die Kündigung am letzten Tag der Probezeit zugeht.',
      },
      {
        typ: 'text',
        titel: 'Was im Arbeits- oder Tarifvertrag stehen darf',
        html: `<p>Ein <strong>Tarifvertrag</strong> darf von allen gesetzlichen Fristen abweichen, auch nach unten (§ 622 Abs. 4 BGB). Er gilt, wenn beide Seiten tarifgebunden sind oder wenn der Arbeitsvertrag auf ihn verweist.</p><p>Ein <strong>Arbeitsvertrag</strong> darf die Fristen verlängern. Kürzer als vier Wochen zum 15. oder Monatsende geht nur in zwei Fällen (§ 622 Abs. 5 BGB): bei Aushilfen in den ersten drei Monaten und in Betrieben mit in der Regel höchstens ${KLEINBETRIEB_MAX} Arbeitnehmern. Dort müssen es trotzdem mindestens vier Wochen sein, nur der feste Endtag darf entfallen. Auszubildende zählen nicht mit, Teilzeitkräfte bis 20 Wochenstunden mit 0,5 und bis 30 Stunden mit 0,75. Die Staffel ab zwei Jahren kann der Arbeitsvertrag dem Arbeitgeber auch dort nicht abnehmen.</p><p>Nennt der Vertrag eine eigene Frist mit eigenem Endtag, muss man vergleichen. Nach dem <strong>Bundesarbeitsgericht</strong> (Urteil vom 29.01.2015, 2 AZR 280/14) geht sie der gesetzlichen Frist nur vor, wenn sie in jedem Fall zu einem späteren Ende führt. Es genügt nicht, dass sie an den meisten Tagen des Jahres günstiger ist. Der Rechner prüft das für jeden möglichen Zugangstag.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Vertrag gegen Gesetz: sechs Wochen zum Quartalsende',
        schritte: [
          { label: 'Arbeitgeber kündigt nach 6 Jahren', formel: 'Zugang am 17.02.2026', ergebnis: '17.02.2026' },
          { label: 'Vertrag: 6 Wochen zum Quartalsende', formel: '17.02. + 42 Tage', ergebnis: kfKurz(KF_QUARTAL.endeNachVertrag!) },
          { label: 'Gesetz: 2 Monate zum Monatsende', formel: '17.04., dann Monatsende', ergebnis: kfKurz(KF_QUARTAL.ende) },
        ],
        fazit: `An diesem Tag wäre die Vertragsfrist kürzer als die gesetzliche. Deshalb tritt sie ganz zurück, und es gilt der ${kfLang(KF_QUARTAL.ende)}. In den ersten fünf Jahren wäre es anders: Gegen vier Wochen oder einen Monat setzen sich die sechs Wochen zum Quartalsende immer durch.`,
      },
      {
        typ: 'tabelle',
        titel: 'Sonderfälle im Überblick',
        kopf: ['Situation', 'Frist', 'Was zu beachten ist'],
        zeilen: [
          ['Fristlose Kündigung', 'keine', 'nur aus wichtigem Grund und innerhalb von zwei Wochen, nachdem er bekannt ist (§ 626 BGB)'],
          ['Befristeter Vertrag', 'endet von selbst', 'vorher ordentlich kündbar nur, wenn Arbeits- oder Tarifvertrag das vorsieht (§ 15 Abs. 4 TzBfG)'],
          ['Ausbildung', 'in der Probezeit keine, danach 4 Wochen', 'nach der Probezeit kann nur noch der Auszubildende ordentlich kündigen, wenn er die Ausbildung aufgibt oder den Beruf wechselt (§ 22 BBiG)'],
          ['Schwangerschaft und Mutterschutz', 'Kündigung durch den Arbeitgeber unzulässig', 'bis mindestens vier Monate nach der Entbindung (§ 17 MuSchG)'],
          ['Elternzeit', '3 Monate, wenn Sie zum Ende der Elternzeit kündigen', 'der Arbeitgeber darf während der Elternzeit nicht kündigen (§§ 18, 19 BEEG)'],
          ['Schwerbehinderung', 'mindestens 4 Wochen', 'das Integrationsamt muss vorher zustimmen (§§ 168, 169 SGB IX)'],
          ['Insolvenz des Arbeitgebers', 'höchstens 3 Monate zum Monatsende', 'auch wenn sonst eine längere Frist gilt; eine kürzere bleibt (§ 113 InsO)'],
          ['Aufhebungsvertrag', 'frei vereinbar', 'braucht beide Unterschriften und kann eine Sperrzeit beim Arbeitslosengeld auslösen'],
        ],
        fussnote: 'Diese Fälle rechnet der Rechner nicht. Für Auszubildende gelten andere Fristen als im Ergebnis oben.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Der Zugang zählt, nicht das Datum im Brief',
        schritte: [
          { label: 'Brief geschrieben und abgeschickt', formel: '28. Juni', ergebnis: '28.06.' },
          { label: 'Zugang beim Empfänger', formel: '1. Juli', ergebnis: '01.07.' },
          { label: 'Die Frist läuft ab dem Zugang', formel: 'erster Tag der Frist', ergebnis: '02.07.' },
        ],
        fazit: 'Wird die Kündigung erst am 1. Juli zugestellt, zählt dieser Tag, auch wenn im Brief „zum 30. Juni“ steht. Bei einer Frist zum Monatsende kann ein Tag Verspätung einen ganzen Monat ausmachen.',
      },
      {
        typ: 'text',
        titel: 'Welche Stufe gilt, wenn ein Jubiläum bevorsteht',
        html: `<p>Welche Frist der Arbeitgeber einhalten muss, richtet sich nach der Betriebszugehörigkeit an dem Tag, an dem die Kündigung <strong>zugeht</strong>, nicht am <strong>Ende der Kündigungsfrist</strong>. Das Gesetz fragt, ob das Arbeitsverhältnis zwei, fünf, acht oder mehr Jahre „bestanden hat“.</p><p>Wer eine Grenze erst <strong>während</strong> der laufenden Frist erreicht, bekommt dadurch keine längere Frist. Beispiel: beschäftigt seit 1. Juni 2016, die Kündigung des Arbeitgebers geht am 10. März 2026 zu. Das sind ${KF_VOR10.betriebszugehoerigkeitJahre} Jahre und ${KF_VOR10.betriebszugehoerigkeitMonate} Monate, also gelten ${KF_VOR10.kuendigungsFristText}: Ende am ${kfLang(KF_VOR10.ende)}. Geht die Kündigung erst am 1. Juni 2026 zu, sind es zehn Jahre und ${KF_AB10.kuendigungsFristText}, das Ende ist der ${kfLang(KF_AB10.ende)}.</p><p>Kündigt ein Arbeitgeber gezielt kurz vor einer Grenze, nur um die längere Frist zu vermeiden, kann das im Einzelfall gegen Treu und Glauben verstoßen. Das klärt eine Fachanwältin oder ein Fachanwalt für Arbeitsrecht.</p>`,
      },
      {
        typ: 'text',
        titel: 'Nach der Kündigung: Klagefrist, Meldung und Form',
        html: `<p><strong>Klagefrist:</strong> Wer sich gegen eine Kündigung wehren will, muss innerhalb von <strong>drei Wochen</strong> nach dem Zugang beim Arbeitsgericht klagen (§ 4 KSchG). Fällt der letzte Tag auf ein Wochenende oder einen Feiertag, genügt der nächste Werktag (§ 222 Abs. 2 ZPO). Danach gilt die Kündigung als wirksam, auch wenn sie fehlerhaft war (§ 7 KSchG). Das betrifft auch kleine Betriebe.</p><p><strong>Kündigungsschutz:</strong> Besteht das Arbeitsverhältnis länger als sechs Monate und beschäftigt der Betrieb in der Regel mehr als ${KSCHG_BETRIEBSGROESSE} Arbeitnehmer, braucht der Arbeitgeber einen Grund, der in der Person, im Verhalten oder in dringenden betrieblichen Erfordernissen liegt (§§ 1, 23 KSchG).</p><p><strong>Meldung bei der Agentur für Arbeit:</strong> Melden Sie sich spätestens <strong>drei Monate vor dem Ende</strong> arbeitsuchend. Bleiben weniger als drei Monate, haben Sie dafür <strong>drei Tage</strong>, nachdem Sie vom Ende erfahren haben (§ 38 SGB III). Das gilt auch, wenn Sie selbst kündigen oder gegen die Kündigung klagen. Wer sich zu spät meldet, bekommt eine Woche lang kein Arbeitslosengeld. Wer ohne wichtigen Grund selbst kündigt, muss in der Regel mit zwölf Wochen rechnen (§ 159 SGB III).</p><p><strong>Form:</strong> Eine Kündigung braucht Papier und eine Unterschrift von Hand (§ 623 BGB). Per E-Mail, SMS, Messenger oder mündlich ist sie unwirksam, egal von welcher Seite.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Kündigungsfrist richtig bestimmen',
        punkte: [
          'Zuerst in Arbeits- und Tarifvertrag sehen: Welche Frist steht dort, und gilt sie für beide Seiten?',
          'Wer kündigt? Die gesetzliche Staffel gilt nur für den Arbeitgeber.',
          'Betriebszugehörigkeit bis zu dem Tag zählen, an dem die Kündigung zugeht.',
          'Probezeit vereinbart und noch nicht vorbei? Dann zwei Wochen ohne festen Endtag.',
          'Frist ab dem Zugang rechnen, nicht ab dem Datum im Brief.',
          'Auf den nächsten zulässigen Endtag gehen: 15. oder Monatsende, ab zwei Jahren beim Arbeitgeber nur Monatsende.',
          'Kündigung ausdrucken, von Hand unterschreiben und den Zugang beweisbar machen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Was der Rechner nicht ersetzt',
        text: 'Der Rechner wendet das Gesetz und Ihre Angaben zum Vertrag an. Ob eine Klausel wirksam ist, ob ein Tarifvertrag gilt oder ob besonderer Kündigungsschutz besteht, prüft er nicht. Im Streitfall helfen eine Fachanwältin oder ein Fachanwalt für Arbeitsrecht oder die Gewerkschaft, und zwar innerhalb der drei Wochen für die Klage.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kündigung beweisbar zustellen',
        text: 'Am sichersten ist die Übergabe gegen eine unterschriebene Empfangsbestätigung oder ein Bote, der den Brief gelesen hat und den Einwurf bezeugen kann. Beim Einwurf-Einschreiben brauchen Sie den Auslieferungsbeleg der Post, auf dem der Zusteller den Einwurf bestätigt. Einlieferungsbeleg und Sendungsstatus aus dem Internet genügen nicht. Beim Übergabe-Einschreiben besteht das Risiko, dass der Empfänger es nicht abholt.',
      },
    ],
    faq: [
      {
        frage: 'Wie lang ist die gesetzliche Kündigungsfrist?',
        antwort: 'Für Arbeitnehmer beträgt sie vier Wochen zum 15. oder zum Monatsende, egal wie lange sie im Betrieb sind. Für den Arbeitgeber gilt dasselbe in den ersten zwei Jahren. Danach steigt seine Frist von einem Monat (ab 2 Jahren) auf bis zu sieben Monate (ab 20 Jahren), jeweils zum Monatsende. Im Arbeits- oder Tarifvertrag kann etwas anderes stehen.',
      },
      {
        frage: 'Was bedeutet „zum 15. oder zum Monatsende“?',
        antwort: `Das Arbeitsverhältnis muss an einem 15. oder am letzten Tag eines Monats enden. Beispiel: Geht die Kündigung am 1. März 2026 zu, sind die vier Wochen am 29. März um. Der nächste zulässige Tag ist der ${kfLang(KF_MAERZ.ende)}.`,
      },
      {
        frage: 'Welche Kündigungsfrist gilt in der Probezeit?',
        antwort: 'Zwei Wochen, für beide Seiten und zu jedem beliebigen Tag. Die Probezeit muss vereinbart sein und darf höchstens sechs Monate dauern. Entscheidend ist, dass die Kündigung noch in der Probezeit zugeht. Das Ende darf danach liegen.',
      },
      {
        frage: 'Darf der Arbeitsvertrag die Kündigungsfrist verlängern oder verkürzen?',
        antwort: `Verlängern ja, aber für den Arbeitnehmer nie über die Frist des Arbeitgebers hinaus (§ 622 Abs. 6 BGB). Kürzer als vier Wochen zum 15. oder Monatsende geht im Arbeitsvertrag nur bei Aushilfen in den ersten drei Monaten und in Betrieben mit höchstens ${KLEINBETRIEB_MAX} Arbeitnehmern. Dort darf der feste Endtag entfallen, vier Wochen müssen es trotzdem sein (§ 622 Abs. 5 BGB). Tarifverträge dürfen auch kürzere Fristen festlegen.`,
      },
      {
        frage: 'Was muss ich tun, wenn mir gekündigt wird?',
        antwort: 'Erstens die Klagefrist notieren: drei Wochen nach dem Zugang beim Arbeitsgericht (§ 4 KSchG). Zweitens bei der Agentur für Arbeit arbeitsuchend melden, spätestens drei Monate vor dem Ende. Bleibt weniger Zeit, innerhalb von drei Tagen, nachdem Sie davon erfahren haben (§ 38 SGB III). Drittens die Form prüfen: Ohne Papier und Unterschrift ist die Kündigung unwirksam (§ 623 BGB). Der Rechner nennt Ihnen beide Daten.',
      },
      {
        frage: 'Zählen Jahre vor dem 25. Geburtstag mit?',
        antwort: 'Ja, alle Jahre im Betrieb zählen. Früher stand im Gesetz, dass Zeiten vor dem 25. Geburtstag nicht zählen. Der Europäische Gerichtshof hat das 2010 als Benachteiligung wegen des Alters verworfen (Kücükdeveci, C-555/07). Seit dem 1. Januar 2019 ist der Satz gestrichen.',
      },
      {
        frage: 'Wie weise ich nach, dass die Kündigung zugegangen ist?',
        antwort: 'Am sichersten mit einer unterschriebenen Empfangsbestätigung oder einem Boten als Zeugen. Zum Einwurf-Einschreiben hat das Bundesarbeitsgericht am 30.01.2025 entschieden (2 AZR 68/24): Einlieferungsbeleg und Sendungsstatus beweisen den Zugang nicht. Es fehlte der Auslieferungsbeleg, auf dem der Zusteller den Einwurf bestätigt. Fordern Sie ihn bald bei der Post an, sie bewahrt ihn nicht unbegrenzt auf.',
      },
      {
        frage: 'Welche Kündigungsfrist gilt bei Schwerbehinderung?',
        antwort: 'Mindestens vier Wochen (§ 169 SGB IX), längere gesetzliche oder vertragliche Fristen gehen vor. Wichtiger ist: Der Arbeitgeber braucht vorher die Zustimmung des Integrationsamts, auch für eine fristlose Kündigung (§§ 168, 174 SGB IX). Ohne sie ist die Kündigung unwirksam. Der Schutz gilt auch für Gleichgestellte und beginnt, wenn das Arbeitsverhältnis länger als sechs Monate besteht.',
      },
    ],
    quellen: [
      { titel: '§ 622 BGB: Kündigungsfristen bei Arbeitsverhältnissen', url: 'https://www.gesetze-im-internet.de/bgb/__622.html', hinweis: 'Grundfrist (Abs. 1), Staffel (Abs. 2), Probezeit (Abs. 3), Tarif- und Arbeitsvertrag (Abs. 4 bis 6)' },
      { titel: '§ 623 BGB: Schriftform der Kündigung', url: 'https://www.gesetze-im-internet.de/bgb/__623.html', hinweis: 'Papier und Unterschrift, elektronische Form ausgeschlossen' },
      { titel: '§ 4 KSchG: Anrufung des Arbeitsgerichts', url: 'https://www.gesetze-im-internet.de/kschg/__4.html', hinweis: 'Klage innerhalb von drei Wochen' },
      { titel: '§ 38 SGB III: Rechte und Pflichten der Arbeitsuchenden', url: 'https://www.gesetze-im-internet.de/sgb_3/__38.html', hinweis: 'Meldung drei Monate vor dem Ende, sonst innerhalb von drei Tagen' },
      { titel: '§ 168 SGB IX: Zustimmung des Integrationsamts', url: 'https://www.gesetze-im-internet.de/sgb_9_2018/__168.html', hinweis: 'Besonderer Schutz bei Schwerbehinderung' },
      { titel: '§ 113 InsO: Kündigung eines Dienstverhältnisses', url: 'https://www.gesetze-im-internet.de/inso/__113.html', hinweis: 'Drei Monate zum Monatsende' },
      { titel: 'Bundesarbeitsgericht, 29.01.2015, 2 AZR 280/14', url: 'https://www.bundesarbeitsgericht.de/entscheidung/2-azr-280-14/', hinweis: 'Vertragliche gegen gesetzliche Frist' },
      { titel: 'Bundesarbeitsgericht, 30.01.2025, 2 AZR 68/24', url: 'https://www.bundesarbeitsgericht.de/entscheidung/2-azr-68-24/', hinweis: 'Beweis des Zugangs beim Einwurf-Einschreiben' },
    ],
  },
  {
    slug: 'teilzeit-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Teilzeit-Rechner',
    beschreibung: 'Teilzeitgehalt berechnen: Brutto, geschätztes Netto, Stundenlohn und Urlaubstage bei Reduzierung der Arbeitszeit.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Teilzeit-Rechner 2026 — Gehalt & Stundenlohn',
    metaDescription: 'Teilzeitgehalt berechnen: Brutto, Netto, Stundenlohn und Urlaubstage bei reduzierter Arbeitszeit ✓ Steuerklasse ✓ Vergleich Vollzeit ✓ KI-Erklärung.',
    keywords: ['teilzeit rechner', 'teilzeitgehalt berechnen', 'gehalt bei teilzeit', 'teilzeit netto', 'teilzeit brutto', 'stundenlohn teilzeit', 'urlaubstage teilzeit', 'teilzeit berechnen'],
    icon: '⏰',
    beispiel: '3.500 € Vollzeit bei 40h → 30h Teilzeit = 2.625 € Brutto, ca. 1.841 € Netto (Stkl. I, NRW)',
    faq: [
      {
        frage: 'Wie berechne ich mein Gehalt bei Teilzeit?',
        antwort: 'Teilen Sie Ihre gewünschten Teilzeit-Stunden durch Ihre Vollzeit-Stunden und multiplizieren Sie das Ergebnis mit Ihrem Vollzeit-Bruttogehalt. Beispiel: 30 Stunden / 40 Stunden × 3.500 € = 2.625 € Brutto. Das Netto können Sie mit unserem Rechner unter Berücksichtigung von Steuerklasse und Sozialabgaben berechnen.',
      },
      {
        frage: 'Bleibt der Stundenlohn bei Teilzeit gleich?',
        antwort: 'Ja, der Brutto-Stundenlohn bleibt bei Teilzeit gleich. Wenn Sie in Vollzeit 20,19 €/Stunde verdienen, gilt dieser Stundenlohn auch in Teilzeit. Was sich ändert, ist die Gesamtzahl der bezahlten Stunden pro Monat — und damit das Monatsgehalt.',
      },
      {
        frage: 'Wie viele Urlaubstage habe ich bei Teilzeit?',
        antwort: 'Der Urlaubsanspruch richtet sich nach der Anzahl der Arbeitstage pro Woche, nicht nach den Stunden. Bei 5 Arbeitstagen pro Woche (nur kürzerer Arbeitstag) behalten Sie den vollen Urlaubsanspruch. Bei weniger Arbeitstagen wird proportional gekürzt: 4 Tage/Woche × 30 Urlaubstage / 5 = 24 Urlaubstage. Der tatsächliche Erholungszeitraum bleibt gleich.',
      },
      {
        frage: 'Habe ich ein Recht auf Teilzeit?',
        antwort: 'Ja, nach § 8 TzBfG haben Sie ein Recht auf Teilzeit, wenn: Ihr Arbeitsverhältnis seit mehr als 6 Monaten besteht, Ihr Arbeitgeber in der Regel mehr als 15 Beschäftigte hat (Auszubildende zählen nicht mit) und Sie den Antrag mindestens 3 Monate vorher stellen. Der Arbeitgeber darf nur aus konkreten betrieblichen Gründen ablehnen.',
      },
      {
        frage: 'Wie wirkt sich Teilzeit auf die Rente aus?',
        antwort: 'Teilzeit reduziert Ihre Rentenansprüche proportional zum geringeren Bruttogehalt. Bei einer Reduzierung um 25% erwerben Sie auch 25% weniger Entgeltpunkte. Über 20 Jahre Teilzeit kann das eine um ca. 170 € niedrigere Monatsrente bedeuten. Private Altersvorsorge kann diese Lücke teilweise schließen.',
      },
      {
        frage: 'Was ist Brückenteilzeit?',
        antwort: 'Brückenteilzeit (seit 2019, § 9a TzBfG) ist eine befristete Teilzeit von 1 bis 5 Jahren, nach der Sie automatisch zu Ihrer vorherigen Arbeitszeit zurückkehren. Den Anspruch gibt es nur bei Arbeitgebern mit mehr als 45 Beschäftigten. Er schützt vor der „Teilzeitfalle", also davor, dass man nach einer Reduzierung nicht mehr auf Vollzeit zurückkommt.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Teilzeit — Gehalt und Stunden anteilig',
        html: `<p>Teilzeit bedeutet im Kern eine einfache Rechnung: <strong>Wer weniger arbeitet, verdient anteilig weniger</strong> — aber pro Stunde genauso viel. Das Brutto-Gehalt sinkt exakt im Verhältnis der Stunden. Von 40 auf 30 Wochenstunden zu reduzieren heißt, 75 % des bisherigen Brutto-Gehalts zu beziehen.</p><p>Die Grundformel lautet: <strong>Teilzeit-Brutto = Vollzeit-Brutto × (Teilzeitstunden ÷ Vollzeitstunden)</strong>. Beim <strong>Netto</strong> ist es etwas anders: Es sinkt prozentual meist <strong>weniger stark</strong> als das Brutto, weil das niedrigere Einkommen in eine geringere Steuerprogression fällt und der durchschnittliche Steuersatz mitsinkt. Dieser Rechner zeigt beide Werte — Brutto und Netto — sowie den anteiligen Urlaub und den gleichbleibenden Stundenlohn. So lässt sich vor einer Entscheidung realistisch abschätzen, was am Monatsende übrig bleibt und wie viele freie Tage die neue Stundenzahl bringt. Teilzeit ist dabei nicht auf einen festen Wert festgelegt: Vom geringfügigen Minijob über die klassische Halbtagsstelle bis zur leichten Reduzierung auf 35 oder 32 Wochenstunden ist jede Stundenzahl unterhalb der Vollzeit möglich. Entscheidend ist allein das Verhältnis zur betrieblichen Vollzeit — nach Tarifvertrag reicht sie von 35 Wochenstunden in der Eisen- und Stahlindustrie bis 40 im Bauhauptgewerbe.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Vollzeit 3.000 € bei 40 h → 30 h Teilzeit',
        schritte: [
          { label: 'Teilzeitfaktor', formel: '30 h ÷ 40 h', ergebnis: '0,75 (75 %)' },
          { label: 'Teilzeit-Brutto', formel: '3.000 € × 0,75', ergebnis: '2.250 €/Monat' },
          { label: 'Brutto-Differenz', formel: '3.000 € − 2.250 €', ergebnis: '750 €/Monat weniger' },
        ],
        fazit: 'Das Brutto skaliert exakt linear mit den Stunden: 30 statt 40 Wochenstunden bedeuten 75 % des Gehalts, also 2.250 € statt 3.000 € — über das Jahr 9.000 € weniger brutto. Beim Netto fällt der Unterschied prozentual etwas kleiner aus, weil der niedrigere Verdienst in eine niedrigere Steuerprogression rutscht und der durchschnittliche Steuersatz mitsinkt. Der Stundenlohn bleibt dabei unverändert — man arbeitet weniger, nicht schlechter bezahlt. Wer den Schritt erwägt, sollte neben dem geringeren Monatsgehalt auch die Auswirkung auf Sonderzahlungen und die spätere Rente bedenken: Beide richten sich nach dem reduzierten Verdienst und fallen entsprechend anteilig aus.',
      },
      {
        typ: 'beispielrechnung',
        titel: '20-Stunden-Stelle (halbe Stelle)',
        schritte: [
          { label: 'Teilzeitfaktor', formel: '20 h ÷ 40 h', ergebnis: '0,50 (50 %)' },
          { label: 'Teilzeit-Brutto', formel: '3.000 € × 0,50', ergebnis: '1.500 €/Monat' },
          { label: 'Halbe Stelle, halbes Brutto', formel: '3.000 € ÷ 2', ergebnis: '1.500 €/Monat' },
        ],
        fazit: 'Eine halbe Stelle (20 von 40 Stunden) bedeutet genau die Hälfte des Brutto-Gehalts: 1.500 € statt 3.000 €. Das Brutto halbiert sich exakt, während sich das Netto etwas anders verhält, weil Steuer- und Sozialabgaben nicht linear verlaufen. Wichtig bei kleinen Stundenzahlen: Unterhalb bestimmter Grenzen gelten besondere Beitragsregeln — 2026 bis 603 € Minijob, bis 2.000 € Midijob mit reduzierten Arbeitnehmerbeiträgen. Mit 1.500 € liegt diese Stelle im Midijob-Übergangsbereich. Für die Krankenversicherung kann eine Teilzeitstelle ebenfalls relevant sein: Wer verheiratet ist und mit dem Verdienst unter der Familienversicherungsgrenze bleibt, ist unter Umständen beitragsfrei mitversichert — oberhalb davon wird die Stelle eigenständig beitragspflichtig.',
      },
      {
        typ: 'tabelle',
        titel: 'Wochenstunden → Gehaltsanteil (Basis 3.000 €)',
        kopf: ['Wochenstunden', 'Anteil', 'Brutto/Monat', 'Brutto/Jahr'],
        zeilen: [
          ['40 h (Vollzeit)', '100 %', '3.000 €', '36.000 €'],
          ['35 h', '87,5 %', '2.625 €', '31.500 €'],
          ['30 h', '75 %', '2.250 €', '27.000 €'],
          ['25 h', '62,5 %', '1.875 €', '22.500 €'],
          ['20 h', '50 %', '1.500 €', '18.000 €'],
        ],
        fussnote: 'Basis: 3.000 € Vollzeit-Brutto bei 40 h. Anteil = Teilzeitstunden ÷ Vollzeitstunden. Das Netto sinkt prozentual etwas weniger als das Brutto (Steuerprogression).',
      },
      {
        typ: 'diagramm',
        titel: 'Brutto-Gehalt nach Wochenstunden (Basis 3.000 €)',
        variante: 'balken',
        daten: [
          { label: '40 h', wert: 3000, einheit: '€' },
          { label: '35 h', wert: 2625, einheit: '€' },
          { label: '30 h', wert: 2250, einheit: '€' },
          { label: '25 h', wert: 1875, einheit: '€' },
          { label: '20 h', wert: 1500, einheit: '€' },
        ],
        einheit: '€ Brutto/Monat',
        fussnote: 'Das Brutto-Gehalt sinkt streng linear mit den Wochenstunden — jede Stunde weniger kostet denselben Betrag.',
      },
      {
        typ: 'text',
        titel: 'Urlaub bei Teilzeit — anteilig nach Arbeitstagen',
        html: `<p>Ein häufiges Missverständnis: Teilzeitkräfte haben <strong>nicht</strong> automatisch weniger Urlaub. Entscheidend ist nicht, wie viele Stunden, sondern an wie vielen <strong>Tagen pro Woche</strong> gearbeitet wird. Wer an allen fünf Tagen arbeitet — nur kürzer — hat Anspruch auf die <strong>vollen</strong> Urlaubstage.</p><p>Die Umrechnung erfolgt über die Arbeitstage: <strong>Urlaubstage Teilzeit = Urlaubstage Vollzeit × (Arbeitstage Teilzeit ÷ Arbeitstage Vollzeit)</strong>. Wer bei 30 Urlaubstagen (5-Tage-Woche) auf eine 3-Tage-Woche reduziert, hat Anspruch auf 30 × 3/5 = 18 Tage. Der <strong>Erholungswert bleibt gleich</strong>: 18 Urlaubstage bei 3 Arbeitstagen pro Woche entsprechen genau sechs freien Wochen — exakt so viel wie 30 Tage bei einer 5-Tage-Woche. Geht die Rechnung nicht auf, bleibt der Bruchteil stehen: 28 Urlaubstage ergeben bei einer 3-Tage-Woche 16,8 Tage. Aufgerundet wird nur der Teilurlaub im Eintritts- oder Austrittsjahr (§ 5 Abs. 2 BUrlG). Dieselbe Logik gilt umgekehrt: Wer auf mehr Arbeitstage pro Woche aufstockt, baut ab dann anteilig mehr Urlaub auf. Wechselt die Verteilung der Arbeitstage unterjährig, wird der Jahresurlaub für die einzelnen Zeiträume getrennt berechnet — ein Punkt, den der Europäische Gerichtshof ausdrücklich bestätigt hat, damit bereits erworbene Urlaubsansprüche nicht durch eine spätere Stundenreduzierung gekürzt werden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Urlaub bei 3-Tage-Woche',
        schritte: [
          { label: 'Urlaubs-Formel', formel: '30 Tage × (3 ÷ 5)', ergebnis: '18 Urlaubstage' },
          { label: 'In Wochen umgerechnet', formel: '18 Tage ÷ 3 Tage/Woche', ergebnis: '6 Wochen frei' },
          { label: 'Vollzeit zum Vergleich', formel: '30 Tage ÷ 5 Tage/Woche', ergebnis: '6 Wochen frei' },
        ],
        fazit: 'Wer bei 30 Urlaubstagen (Vollzeit, 5-Tage-Woche) auf eine 3-Tage-Woche wechselt, hat Anspruch auf 18 Urlaubstage. Das klingt nach weniger, ist aber derselbe Erholungswert: 18 Tage bei drei Arbeitstagen pro Woche ergeben sechs freie Wochen — genau wie 30 Tage bei fünf Arbeitstagen. Maßgeblich sind die Arbeitstage, nicht die Stunden. Wer weiterhin an fünf Tagen arbeitet (nur kürzer), behält die vollen 30 Urlaubstage. Das gilt auch für den gesetzlichen Mindesturlaub: Die 24 Werktage nach dem Bundesurlaubsgesetz (20 Arbeitstage bei einer 5-Tage-Woche, 24 bei einer 6-Tage-Woche) rechnen sich genauso anteilig auf die tatsächlichen Arbeitstage um. Tarif- oder Arbeitsvertrag können darüber hinaus mehr Urlaub vorsehen.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Der Stundenlohn bleibt gleich',
        schritte: [
          { label: 'Stundenlohn Vollzeit', formel: '3.000 € ÷ (40 h × 52 ÷ 12)', ergebnis: '17,31 €/h' },
          { label: 'Stundenlohn Teilzeit (30 h)', formel: '2.250 € ÷ (30 h × 52 ÷ 12)', ergebnis: '17,31 €/h' },
          { label: 'Differenz', formel: '17,31 € − 17,31 €', ergebnis: '0 € — identisch' },
        ],
        fazit: 'Der Stundenlohn ändert sich durch Teilzeit nicht. Weil Brutto und Stunden im gleichen Verhältnis sinken, bleibt der Lohn pro Stunde konstant — hier 17,31 € (3.000 € auf 173,33 Monatsstunden bei 40-Stunden-Woche). Gerechnet wird mit 52 Wochen ÷ 12 Monaten, rund 4,33 Wochen je Monat. Eine Teilzeitkraft verdient pro geleisteter Stunde genauso viel wie in Vollzeit — sie arbeitet nur weniger. Eine schlechtere Bezahlung pro Stunde allein wegen Teilzeit wäre nach § 4 TzBfG unzulässig. Genau deshalb ist der Stundenlohn die fairste Größe, um Voll- und Teilzeit zu vergleichen: Er macht sichtbar, dass nicht der Wert der Arbeit sinkt, sondern nur ihre Menge. Wer den Stundenlohn kennt, kann auch leicht überschlagen, was zusätzliche oder weniger Wochenstunden monatlich bedeuten.',
      },
      {
        typ: 'text',
        titel: 'Anspruch auf Teilzeit & Brückenteilzeit (§ 8/§ 9a TzBfG)',
        html: `<p>In Deutschland gibt es einen <strong>gesetzlichen Anspruch auf Teilzeit</strong>. Nach <strong>§ 8 TzBfG</strong> können Sie Ihre Arbeitszeit verringern, wenn Ihr Arbeitsverhältnis länger als <strong>sechs Monate</strong> besteht und Ihr Arbeitgeber <strong>mehr als 15 Arbeitnehmer</strong> beschäftigt. Gezählt wird das ganze Unternehmen, nicht der einzelne Betrieb; Auszubildende zählen nicht mit (§ 8 Abs. 7 TzBfG). Der Antrag muss spätestens drei Monate vor dem gewünschten Beginn gestellt werden; der Arbeitgeber kann nur bei <strong>betrieblichen Gründen</strong> ablehnen.</p><p>Die zeitlich befristete Variante ist die <strong>Brückenteilzeit</strong> nach <strong>§ 9a TzBfG</strong>: Sie erlaubt eine Reduzierung für einen begrenzten Zeitraum von ein bis fünf Jahren mit anschließendem <strong>Rückkehrrecht in Vollzeit</strong>. Dieser Anspruch gilt nur bei Arbeitgebern mit <strong>mehr als 45 Arbeitnehmern</strong>; bei 46 bis 200 Beschäftigten greift eine Zumutbarkeitsgrenze. Wer dauerhaft reduziert, hat dagegen kein automatisches Rückkehrrecht — bei freien Stellen ist eine Rückkehr in Vollzeit aber bevorzugt zu berücksichtigen. Vor einer Entscheidung muss der Arbeitgeber den Wunsch zudem mit der oder dem Beschäftigten erörtern und gemeinsam nach einer einvernehmlichen Lösung suchen (§ 8 Abs. 3 TzBfG). Bei Arbeitgebern mit 15 oder weniger Beschäftigten besteht kein gesetzlicher Anspruch — dort ist Teilzeit nur einvernehmlich möglich. Dies ist keine Rechtsberatung.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Teilzeit-Rechte im Überblick',
        kopf: ['Regelung', 'Voraussetzung', 'Rechtsgrundlage'],
        zeilen: [
          ['Teilzeit (dauerhaft)', 'Arbeitgeber mit mehr als 15 Beschäftigten, Arbeitsverhältnis länger als 6 Monate', '§ 8 TzBfG'],
          ['Brückenteilzeit (befristet)', 'Arbeitgeber mit mehr als 45 Beschäftigten, 1–5 Jahre, Rückkehrrecht', '§ 9a TzBfG'],
          ['Antragsfrist', 'spätestens 3 Monate vor Beginn', '§ 8 Abs. 2 TzBfG'],
          ['Diskriminierungsverbot', 'gleicher Stundenlohn wie Vollzeit', '§ 4 TzBfG'],
          ['Ablehnung', 'nur bei betrieblichen Gründen', '§ 8 Abs. 4 TzBfG'],
        ],
        fussnote: 'Überblick, keine Rechtsberatung. Für Sonderfälle gelten eigene Regeln — etwa die Elternteilzeit nach dem BEEG (eigener Anspruch während der Elternzeit) oder Teilzeit aus familiären Pflegegründen. Bei Arbeitgebern mit höchstens 15 Beschäftigten greift § 8 TzBfG nicht.',
      },
      {
        typ: 'vergleich',
        titel: 'Dauerhafte Teilzeit vs. Brückenteilzeit',
        spalteA: 'Dauerhafte Teilzeit (§ 8)',
        spalteB: 'Brückenteilzeit (§ 9a)',
        zeilen: [
          { kriterium: 'Dauer', a: 'unbefristet', b: 'befristet 1–5 Jahre' },
          { kriterium: 'Rückkehr in Vollzeit', a: 'nur bevorzugt bei freier Stelle', b: 'automatisch nach Ablauf' },
          { kriterium: 'Größe des Arbeitgebers', a: 'mehr als 15 Arbeitnehmer', b: 'mehr als 45 Arbeitnehmer' },
          { kriterium: 'Erneuter Antrag', a: 'frühestens nach 2 Jahren', b: 'frühestens 1 Jahr nach Rückkehr' },
          { kriterium: 'Eignung', a: 'dauerhafte Reduzierung', b: 'planbare Lebensphase (Pflege, Kinder)' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Was Teilzeit oft übersehen lässt',
        werte: [
          { label: 'Stundenlohn', wert: 'unverändert', hinweis: 'gleich wie Vollzeit (§ 4 TzBfG)' },
          { label: 'Netto-Anteil', wert: '> Brutto-Anteil', hinweis: 'Progression senkt den Ø-Steuersatz' },
          { label: 'Rentenpunkte', wert: 'anteilig', hinweis: 'weniger Einzahlung = weniger Anwartschaft' },
          { label: 'Urlaub', wert: 'nach Arbeitstagen', hinweis: 'nicht nach Stunden' },
          { label: 'Sonderzahlungen', wert: 'anteilig', hinweis: 'Weihnachts-/Urlaubsgeld pro rata' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Teilzeit beantragen',
        punkte: [
          'Größe des Arbeitgebers prüfen: § 8 TzBfG gilt erst bei mehr als 15 Arbeitnehmern im ganzen Unternehmen.',
          'Beschäftigungsdauer prüfen: Anspruch erst nach mehr als 6 Monaten.',
          // W185: vorher „schriftlich“; § 8 Abs. 2 TzBfG verlangt seit 01.01.2019 nur Textform.
          'Antrag spätestens 3 Monate vor dem gewünschten Beginn in Textform stellen (eine E-Mail genügt, § 8 Abs. 2 TzBfG).',
          'Gewünschte Stundenzahl und Verteilung auf die Wochentage angeben.',
          'Auswirkung auf Netto, Rente und Sonderzahlungen vorab durchrechnen.',
          'Bei Wunsch auf Rückkehr: Brückenteilzeit (§ 9a TzBfG) prüfen.',
          'Urlaubsanspruch nach Arbeitstagen neu berechnen lassen.',
          'Im Zweifel Betriebsrat oder Rechtsberatung einbeziehen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        // W185: vorher „und schriftlich“ / „schriftlich ablehnend“; § 8 Abs. 2 und 5 TzBfG: Textform (Antrag und Ablehnung).
        titel: 'Antrag drei Monate vorher — in Textform',
        text: 'Der Teilzeitantrag nach § 8 TzBfG muss spätestens drei Monate vor dem gewünschten Beginn beim Arbeitgeber eingehen, und zwar in Textform — eine E-Mail genügt (§ 8 Abs. 2 TzBfG). Nennen Sie den Umfang der Reduzierung und möglichst auch die gewünschte Verteilung der Arbeitszeit auf die Wochentage. Lehnt der Arbeitgeber nicht spätestens einen Monat vor dem gewünschten Beginn in Textform ab, gilt die Teilzeit nach dem Gesetz automatisch als festgelegt (Zustimmungsfiktion, § 8 Abs. 5 TzBfG). Ein datierter Antrag mit Zugangsnachweis sichert diese Frist ab und dient im Streitfall als Nachweis.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Anteilig gilt auch für Sonderzahlungen — keine Rechtsberatung',
        text: 'Die anteilige Berechnung betrifft nicht nur das Monatsgehalt: Auch Weihnachts- und Urlaubsgeld, Boni und andere Sonderzahlungen werden bei Teilzeit in der Regel anteilig im Verhältnis der Arbeitszeit gewährt. Ebenso wirkt sich die geringere Einzahlung auf die spätere Rente aus, weil weniger Entgeltpunkte erworben werden. Dieser Rechner liefert eine Orientierung auf Basis der anteiligen Umrechnung und der Brutto-Netto-Logik 2026 und ersetzt keine Rechts- oder Steuerberatung. Individuelle Faktoren wie Tarifverträge, Betriebsvereinbarungen, Elternteilzeit oder die genaue Verteilung der Stunden können das Ergebnis verändern.',
      },
    ],
    quellen: [
      {
        titel: '§ 8 TzBfG: Anspruch auf Verringerung der Arbeitszeit',
        url: 'https://www.gesetze-im-internet.de/tzbfg/__8.html',
        hinweis: 'Voraussetzungen für den Teilzeitanspruch (Größe des Arbeitgebers, Beschäftigungsdauer, Antragsfrist).',
      },
      {
        titel: '§ 9a TzBfG: Zeitlich begrenzte Verringerung (Brückenteilzeit)',
        url: 'https://www.gesetze-im-internet.de/tzbfg/__9a.html',
        hinweis: 'Befristete Teilzeit mit Rückkehrrecht; Arbeitgeber mit mehr als 45 Arbeitnehmern.',
      },
      {
        titel: 'Hans-Böckler-Stiftung: Tarifliche Wochenarbeitszeit in 25 Branchen',
        url: 'https://www.boeckler.de/de/boeckler-impuls-flexibel-dank-tarif-73864.htm',
        hinweis: 'WSI-Tarifarchiv, Dezember 2025: von 35 Stunden (Eisen und Stahl) bis 40 Stunden (Bauhauptgewerbe, Landwirtschaft).',
      },
    ],
  },
  {
    slug: 'abfindungsrechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Abfindungsrechner',
    beschreibung: 'Abfindung berechnen: Regelabfindung, Netto-Abfindung nach Fünftelregelung und steuerliche Auswirkungen auf einen Blick.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Abfindungsrechner — Netto & Fünftelregelung',
    metaDescription: 'Abfindung berechnen: Regelabfindung, Netto nach Fünftelregelung und Steuerersparnis ✓ Steuerklasse ✓ Kirchensteuer ✓ KI-Erklärung.',
    keywords: ['abfindungsrechner', 'abfindung berechnen', 'netto abfindung', 'fünftelregelung', 'abfindung versteuern', 'regelabfindung berechnen', 'abfindung steuer', 'abfindungsrechner 2026'],
    icon: '💰',
    beispiel: '3.500 € Brutto, 8 Jahre, Faktor 0,5 → Abfindung: 14.000 € brutto → ca. 9.400 € netto mit Fünftelregelung (ledig, Grundtarif, zvE 42.000 €, ohne Kirchensteuer); Steuerersparnis gegenüber voller Besteuerung rund 270 €.',
    faq: [
      {
        frage: 'Wie hoch ist eine übliche Abfindung?',
        antwort: 'Die Faustregel lautet: 0,5 Monatsgehälter (brutto) pro Jahr Betriebszugehörigkeit. Bei 3.500 € Monatsbrutto und 10 Jahren ergibt sich eine Regelabfindung von 17.500 €. In der Praxis variiert der Faktor je nach Verhandlungsposition zwischen 0,25 und 1,5 oder höher.',
      },
      {
        frage: 'Wie wird die Abfindung versteuert?',
        antwort: 'Abfindungen sind voll einkommensteuerpflichtig, aber sozialversicherungsfrei. Durch die Fünftelregelung (§ 34 EStG) wird die Steuerprogression gemildert: Die Steuer wird berechnet, als würde die Abfindung über 5 Jahre verteilt. Seit 2025 muss die Fünftelregelung in der Steuererklärung beantragt werden.',
      },
      {
        frage: 'Was ist die Fünftelregelung?',
        antwort: 'Die Fünftelregelung ist eine steuerliche Begünstigung für außerordentliche Einkünfte wie Abfindungen. Das Finanzamt rechnet ein Fünftel der Abfindung zum Jahreseinkommen, berechnet die Steuerdifferenz und multipliziert diese mit 5. Da der Steuersatz bei niedrigerem Einkommen geringer ist, ergibt sich eine deutliche Steuerersparnis.',
      },
      {
        frage: 'Habe ich Anspruch auf eine Abfindung?',
        antwort: 'Ein gesetzlicher Anspruch auf Abfindung besteht grundsätzlich nicht. Abfindungen werden typischerweise im Rahmen von Aufhebungsverträgen, Vergleichen bei Kündigungsschutzklagen, Sozialplänen oder nach § 1a KSchG (bei Verzicht auf Klage nach betriebsbedingter Kündigung) vereinbart.',
      },
      {
        frage: 'Wird die Abfindung auf das Arbeitslosengeld angerechnet?',
        antwort: 'Nein, eine Abfindung wird nicht auf das Arbeitslosengeld angerechnet — sie kürzt weder Höhe noch Dauer. Allerdings kann bei einem Aufhebungsvertrag eine Sperrzeit von bis zu 12 Wochen verhängt werden. Diese lässt sich vermeiden, wenn die Abfindung maximal 0,5 Monatsgehälter pro Jahr beträgt und betriebsbedingte Gründe vorliegen.',
      },
      {
        frage: 'Muss ich Sozialversicherungsbeiträge auf die Abfindung zahlen?',
        antwort: 'Nein. Echte Abfindungen für den Verlust des Arbeitsplatzes sind sozialversicherungsfrei — es fallen keine Beiträge zur Kranken-, Renten-, Pflege- oder Arbeitslosenversicherung an. Nur Einkommensteuer, ggf. Solidaritätszuschlag und Kirchensteuer werden fällig.',
      },
      {
        frage: 'Wie werden angefangene Jahre bei der Abfindung berechnet?',
        antwort: 'Nach § 1a Abs. 2 Satz 3 KSchG werden Beschäftigungs-Restzeiten von mehr als sechs Monaten auf ein volles Jahr aufgerundet. Beispiel: 7 Jahre und 7 Monate Beschäftigung werden als 8 Jahre gerechnet. Bei genau sechs Monaten oder weniger wird das angefangene Jahr nicht berücksichtigt. Die Aufrundungsregel gilt für die gesetzliche Abfindung nach § 1a KSchG; bei Aufhebungsverträgen oder Sozialplänen können andere Regelungen vereinbart werden.',
      },
      {
        frage: 'Was bedeutet der Auflösungsantrag nach §§ 9, 10 KSchG?',
        antwort: 'Wenn ein Arbeitnehmer mit einer Kündigungsschutzklage erfolgreich ist (die Kündigung also unwirksam war), das Arbeitsverhältnis aber durch den Prozess so belastet ist, dass eine Fortsetzung unzumutbar erscheint, kann das Arbeitsgericht auf seinen Antrag (§ 9 KSchG) die Auflösung gegen Zahlung einer Abfindung anordnen. Die Höchstgrenzen nach § 10 KSchG: bis zu 12 Monatsverdienste; bis zu 15 Monatsverdienste, wenn der Arbeitnehmer mindestens 50 Jahre alt ist und mindestens 15 Jahre Betriebszugehörigkeit hat; bis zu 18 Monatsverdienste, wenn er mindestens 55 Jahre alt ist und mindestens 20 Jahre Betriebszugehörigkeit hat. Es handelt sich um Höchstgrenzen, die das Gericht im Einzelfall ausschöpft oder unterschreitet — nicht um einen gesetzlichen Mindestanspruch.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist eine Abfindung?',
        html: `<p>Eine <strong>Abfindung</strong> ist eine einmalige Zahlung des Arbeitgebers für den Verlust des Arbeitsplatzes. Wichtig: Es gibt in Deutschland <strong>keinen generellen gesetzlichen Anspruch</strong> darauf. Abfindungen entstehen meist im Aufhebungsvertrag, im Vergleich vor dem Arbeitsgericht, über das Klageverzichts-Angebot nach § 1a KSchG oder durch einen Sozialplan. Höhe und Faktor sind weitgehend Verhandlungssache.</p><p>Dieser Rechner ermittelt die Brutto-Regelabfindung aus Monatsgehalt, Betriebsjahren und Faktor sowie das Netto nach der Fünftelregelung. Die Abfindung ist <strong>sozialversicherungsfrei</strong>, aber einkommensteuerpflichtig. Wie sich Ihr laufendes Gehalt netto darstellt, zeigt der <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>; die Abfindung wird steuerlich gesondert behandelt. Wichtig vorab: Eine Abfindung ist kein Schmerzensgeld und kein Lohn für geleistete Arbeit, sondern ein Ausgleich für den Verlust des Arbeitsplatzes — entsprechend hängt ihre Höhe weniger an der bisherigen Leistung als an der Verhandlungslage.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Regelabfindung: Monatsgehalt × Jahre × Faktor',
        schritte: [
          { label: 'Monatsbruttogehalt', formel: '—', ergebnis: '3.500 €' },
          { label: 'Betriebszugehörigkeit', formel: 'volle Jahre', ergebnis: '8 Jahre' },
          { label: 'Faktor (Standard)', formel: '0,5 Monatsgehälter/Jahr', ergebnis: '0,5' },
          { label: 'Brutto-Regelabfindung', formel: '3.500 € × 8 × 0,5', ergebnis: '14.000 €' },
        ],
        fazit: 'Die Regelabfindung ist die in der Praxis gängigste Faustformel: ein halbes Monatsgehalt pro Beschäftigungsjahr. Bei 3.500 € Brutto und acht Jahren ergibt das 14.000 € brutto. Der Faktor 0,5 ist aber nur ein Richtwert — je nach Verhandlungsposition, Branche, Alter und Erfolgsaussicht einer Kündigungsschutzklage reicht er in der Praxis von etwa 0,25 bis 1,5 und mehr. Ältere Beschäftigte mit langer Betriebszugehörigkeit erzielen oft höhere Faktoren, weil ihre Aussichten auf dem Arbeitsmarkt schlechter sind. Entscheidend ist meist, wie angreifbar die Kündigung ist: Je größer das Prozessrisiko für den Arbeitgeber, desto höher die Abfindung.',
      },
      {
        typ: 'text',
        titel: 'Wann gibt es überhaupt eine Abfindung?',
        html: `<p>Da kein allgemeiner Anspruch besteht, hängt die Abfindung am Einzelfall. Beim <strong>Aufhebungsvertrag</strong> einigen sich beide Seiten einvernehmlich, oft gegen Abfindung. In der <strong>Kündigungsschutzklage</strong> endet das Verfahren häufig mit einem Vergleich samt Abfindung. Nach <strong>§ 1a KSchG</strong> kann der Arbeitgeber bei betriebsbedingter Kündigung 0,5 Monatsgehälter pro Jahr anbieten, wenn der Arbeitnehmer auf die Klage verzichtet.</p><p>Gewinnt der Arbeitnehmer die Klage, ist ihm die Rückkehr aber unzumutbar, kann das Gericht das Arbeitsverhältnis nach <strong>§§ 9, 10 KSchG</strong> gegen Abfindung auflösen — mit Höchstgrenzen von 12, 15 oder 18 Monatsverdiensten je nach Alter und Betriebszugehörigkeit. Voraussetzung jeder guten Verhandlung ist eine wirksame Kündigung mit klaren Fristen; diese prüfen Sie mit dem <a href="/arbeit/kuendigungsfrist-rechner">Kündigungsfrist-Rechner</a>.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Die 3-Wochen-Frist nach § 4 KSchG',
        text: 'Die wichtigste Frist im Kündigungsschutz: Eine Kündigungsschutzklage muss innerhalb von drei Wochen nach Zugang der schriftlichen Kündigung beim Arbeitsgericht eingehen (§ 4 KSchG). Wer diese Frist versäumt, verliert nicht nur den Kündigungsschutz, sondern auch jede Verhandlungsposition für eine Abfindung — die Kündigung gilt dann als von Anfang an wirksam. Deshalb gilt: Auch wenn über einen Aufhebungsvertrag verhandelt wird, sollte man die Frist im Blick behalten und im Zweifel vorsorglich Klage erheben, um sich die Optionen offenzuhalten. Die drei Wochen laufen ab dem Tag, an dem die Kündigung tatsächlich zugeht, nicht ab dem Datum auf dem Schreiben. Im Zweifel zählt jeder Tag — eine frühe anwaltliche Beratung ist hier bares Geld wert.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Netto nach Fünftelregelung (Tarif 2026)',
        schritte: [
          { label: 'Brutto-Abfindung', formel: 'wie oben', ergebnis: '14.000 €' },
          { label: 'Zu versteuerndes Jahreseinkommen', formel: 'ledig, ohne Abfindung', ergebnis: '42.000 €' },
          { label: 'Steuer auf zvE', formel: 'ESt(42.000)', ergebnis: '≈ 7.850 €' },
          { label: 'Steuer auf zvE + 1/5', formel: 'ESt(44.800)', ergebnis: '≈ 8.769 €' },
          { label: 'Steuer auf die Abfindung', formel: '5 × (8.769 − 7.850)', ergebnis: '≈ 4.600 €' },
          { label: 'Netto-Abfindung', formel: '14.000 € − 4.600 €', ergebnis: '≈ 9.400 €' },
        ],
        fazit: 'Die Fünftelregelung versteuert so, als wäre die Abfindung über fünf Jahre verteilt geflossen: Man addiert ein Fünftel zum Jahreseinkommen, berechnet die Steuerdifferenz und multipliziert sie mit fünf. Bei einem zu versteuernden Einkommen von 42.000 € (ledig, Grundtarif) ergibt das rund 4.600 € Steuer auf die 14.000 € Abfindung — es bleiben etwa 9.400 € netto. Soli und Kirchensteuer fallen hier nicht an. Ohne die Fünftelregelung läge die Steuer bei rund 4.868 €, das Netto bei 9.132 € — die Ersparnis beträgt also nur etwa 270 €. Bei diesem schon hohen Voreinkommen wirkt die Progressionsglättung kaum.',
      },
      {
        typ: 'text',
        titel: 'Die Fünftelregelung nach § 34 EStG',
        html: `<p>Die <strong>Fünftelregelung</strong> ist eine Steuervergünstigung für außerordentliche Einkünfte wie Abfindungen (§ 34 EStG). Eine Einmalzahlung würde die Progression sonst voll treffen; die Regelung mildert das, indem das Finanzamt rechnet, als wäre die Abfindung über fünf Jahre verteilt. Wichtig: Die <strong>Steuerklasse spielt keine Rolle</strong> — § 34 EStG wirkt bei der Veranlagung über das zu versteuernde Jahreseinkommen, nicht beim Lohnsteuerabzug. Abfindungen sind zudem sozialversicherungsfrei.</p><p>Der Effekt hängt stark vom Voreinkommen ab: Wer wenig verdient und eine hohe Abfindung erhält, spart deutlich; wer ohnehin im hohen Progressionsbereich liegt, kaum. Da der Arbeitgeber seit 2025 die Vergünstigung nicht mehr automatisch anwendet, kommt sie erst über die Steuererklärung zurück — der <a href="/finanzen/steuererstattung-rechner">Steuererstattungs-Rechner</a> hilft, die Erstattung einzuordnen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Seit 2025: Fünftelregelung nur noch über die Steuererklärung',
        text: 'Eine wichtige Änderung durch das Wachstumschancengesetz: Seit dem 1. Januar 2025 wendet der Arbeitgeber die Fünftelregelung nicht mehr automatisch beim Lohnsteuerabzug an. Die Abfindung wird zunächst voll versteuert, der Arbeitgeber behält also mehr Lohnsteuer ein, als am Ende fällig ist. Die Ersparnis durch die Fünftelregelung erhalten Sie erst nach Abgabe der Einkommensteuererklärung als Erstattung vom Finanzamt zurück. Praktische Folge: Planen Sie einen Liquiditätspuffer ein, weil zwischen Auszahlung und Erstattung Monate liegen können. Wer keine Steuererklärung abgibt, verschenkt die Vergünstigung komplett — die Abgabe lohnt sich bei einer Abfindung also fast immer, auch wenn man sonst nicht erklärungspflichtig wäre.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wann sich die Fünftelregelung wirklich lohnt',
        schritte: [
          { label: 'Szenario A: hohes Voreinkommen', formel: 'zvE 42.000 €, Abfindung 14.000 €', ergebnis: 'Ersparnis ~270 €' },
          { label: 'Szenario B: niedriges Voreinkommen', formel: 'zvE 15.000 €, Abfindung 40.000 €', ergebnis: 'Ersparnis mehrere tausend €' },
          { label: 'Faustregel', formel: 'große Abfindung + niedriges Voreinkommen', ergebnis: 'maximaler Effekt' },
        ],
        fazit: 'Die Fünftelregelung wirkt umso stärker, je größer der Sprung in der Progression ist, den sie abfedert. In Szenario A liegt das Voreinkommen mit 42.000 € schon hoch im progressiven Bereich — die zusätzliche Abfindung von 14.000 € bringt deshalb nur rund 270 € Ersparnis. In Szenario B mit nur 15.000 € Voreinkommen und einer hohen Abfindung von 40.000 € füllt die verteilte Abfindung zunächst niedrige Tarifzonen, sodass die Ersparnis mehrere tausend Euro betragen kann. Wer den Auszahlungszeitpunkt beeinflussen kann, prüft daher, in welchem Jahr das übrige Einkommen niedrig ausfällt — etwa bei längerer Arbeitslosigkeit oder einem Sabbatical. Eine Steuerberatung kann den optimalen Zeitpunkt durchrechnen.',
      },
      {
        typ: 'text',
        titel: 'Den Faktor und den Auszahlungszeitpunkt clever wählen',
        html: `<p>Zwei Stellschrauben entscheiden über die Höhe der Netto-Abfindung: der <strong>Faktor</strong> und der <strong>Auszahlungszeitpunkt</strong>. Beim Faktor zählt die Verhandlungsposition — eine angreifbare Kündigung mit Fehlern bei Sozialauswahl, Betriebsratsanhörung oder Form erhöht das Prozessrisiko des Arbeitgebers und damit seine Bereitschaft, mehr zu zahlen. Üblich sind 0,5 Monatsgehälter pro Jahr, in guten Konstellationen deutlich mehr.</p><p>Beim Zeitpunkt lohnt der Blick aufs Jahreseinkommen: Fällt die Abfindung in ein Jahr mit niedrigem übrigen Einkommen — etwa nach längerer Arbeitslosigkeit, in einem Sabbatjahr oder bei einem Wechsel in Teilzeit —, wirkt die Fünftelregelung am stärksten, weil die verteilten Fünftel niedrige Tarifzonen füllen. Eine Verschiebung der Auszahlung über den Jahreswechsel kann daher mehrere tausend Euro Steuern sparen; durchrechnen lässt sich das am besten mit einer Steuerberatung.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Abfindung und Arbeitslosengeld',
        text: 'Eine Abfindung wird nicht auf die Höhe oder Dauer des Arbeitslosengeldes angerechnet — sie ist Geld für den Verlust des Arbeitsplatzes, kein Lohnersatz. Vorsicht gilt aber bei der Sperrzeit: Wer an der Beendigung mitwirkt, etwa durch einen Aufhebungsvertrag, riskiert eine Sperrzeit von bis zu zwölf Wochen (§ 159 SGB III), in der kein Arbeitslosengeld fließt und die Anspruchsdauer sich verkürzt. Vermeiden lässt sich das in der Regel, wenn die Kündigung ohnehin betriebsbedingt drohte und die Abfindung die Regelhöhe von 0,5 Monatsgehältern pro Jahr nicht übersteigt. Wird hingegen die ordentliche Kündigungsfrist durch den Aufhebungsvertrag verkürzt, kann die Agentur für Arbeit das Arbeitslosengeld zusätzlich ruhen lassen. Eine Beratung bei der Agentur vor der Unterschrift schützt vor bösen Überraschungen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Aufrundung angefangener Beschäftigungsjahre',
        text: 'Bei der gesetzlichen Regelabfindung nach § 1a KSchG zählt ein angefangenes Beschäftigungsjahr voll mit, wenn die Restzeit mehr als sechs Monate beträgt (§ 1a Abs. 2 Satz 3 KSchG). Wer sieben Jahre und sieben Monate beschäftigt war, wird also mit acht Jahren gerechnet; sind es nur sieben Jahre und fünf Monate, bleibt es bei sieben Jahren. Das kann bei der Berechnung schnell ein halbes Monatsgehalt ausmachen. Diese Aufrundungsregel gilt allerdings nur für die Abfindung nach § 1a KSchG. Beim Aufhebungsvertrag oder im gerichtlichen Vergleich sind Faktor und Bezugsgröße frei verhandelbar — dort kann man auch ungerundete Zeiten oder höhere Faktoren vereinbaren. Es lohnt sich, die genaue Betriebszugehörigkeit vor der Verhandlung festzuhalten.',
      },
      {
        typ: 'checkliste',
        titel: 'Abfindung verhandeln — worauf es ankommt',
        punkte: [
          'Die Kündigung auf Formfehler prüfen: Betriebsratsanhörung, Sozialauswahl, Schriftform.',
          'Sonderkündigungsschutz klären (Schwangerschaft, Schwerbehinderung, Betriebsrat, Elternzeit).',
          'Die 3-Wochen-Klagefrist nach § 4 KSchG unbedingt wahren.',
          'Den Faktor an der Erfolgsaussicht der Klage ausrichten — je angreifbarer die Kündigung, desto höher.',
          'Den Auszahlungszeitpunkt steuerlich planen (niedriges Voreinkommen senkt die Steuer).',
          'Einen Liquiditätspuffer einplanen, weil die Fünftel-Ersparnis erst über die Steuererklärung zurückkommt.',
          'Vor Unterschrift eines Aufhebungsvertrags die Sperrzeit-Folgen für das Arbeitslosengeld prüfen.',
          'Bei der gesetzlichen Regelabfindung die Aufrundung angefangener Jahre über sechs Monate beachten.',
          'Im Zweifel eine Fachanwältin oder einen Fachanwalt für Arbeitsrecht hinzuziehen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Die Brutto-Abfindung ergibt sich aus Monatsgehalt mal Betriebsjahren mal Faktor — der Faktor ist Verhandlungssache und reicht praktisch von 0,25 bis 1,5. Netto bleibt nach der Fünftelregelung mehr übrig, weil die Progression geglättet wird; der Effekt ist bei niedrigem Voreinkommen groß und bei hohem klein. Seit 2025 kommt die Ersparnis erst über die Steuererklärung zurück, nicht mehr automatisch über den Arbeitgeber. Dieser Rechner schätzt Brutto und Netto nach dem Tarif 2026 und liefert eine Orientierung; er ersetzt keine Steuer- oder Rechtsberatung. Gerade bei größeren Abfindungen oder strittigen Kündigungen lohnen sich eine Fachanwältin für Arbeitsrecht und eine Steuerberatung. Die Kosten dafür sind im Verhältnis zur möglichen Differenz bei Abfindung und Steuer meist gering und amortisieren sich häufig schon durch einen besseren Faktor oder einen klug gewählten Auszahlungszeitpunkt.',
      },
    ],
    quellen: [
      { titel: 'EStG § 34 – Außerordentliche Einkünfte (Fünftelregelung)', url: 'https://www.gesetze-im-internet.de/estg/__34.html' },
      { titel: 'KSchG § 1a – Abfindungsanspruch bei betriebsbedingter Kündigung', url: 'https://www.gesetze-im-internet.de/kschg/__1a.html' },
      { titel: 'KSchG §§ 9, 10 – Auflösung des Arbeitsverhältnisses & Abfindungshöhe', url: 'https://www.gesetze-im-internet.de/kschg/__10.html' },
      { titel: 'KSchG § 4 – Anrufung des Arbeitsgerichts (3-Wochen-Frist)', url: 'https://www.gesetze-im-internet.de/kschg/__4.html' },
    ],
    affiliate: [
      { programId: 'ks-auxilia', context: 'abfindung' },
      { programId: 'wiso', context: 'abfindung' },
    ],
  },
  {
    slug: 'mutterschutz-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Mutterschutz-Rechner',
    beschreibung: 'Mutterschutz berechnen: Beginn, Ende, Dauer und Mutterschaftsgeld — mit allen Fristen auf einen Blick.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Mutterschutz-Rechner 2026 — Mutterschaftsgeld',
    metaDescription: 'Mutterschutz berechnen: Beginn, Ende und Dauer der Schutzfrist, Mutterschaftsgeld und Zuschuss des Arbeitgebers, auch bei früher Geburt.',
    keywords: ['mutterschutz rechner', 'mutterschutz berechnen', 'mutterschutzfrist berechnen', 'mutterschaftsgeld berechnen', 'mutterschutz beginn', 'mutterschutz dauer', 'mutterschutz ende', 'mutterschutz frühgeburt'],
    icon: '🤱',
    beispiel: 'ET: 15. August 2026, gesetzlich versichert, Netto 2.500 € → Mutterschutz: 4. Juli – 10. Oktober 2026 (14 Wochen) → Einkommen: 2.500 €/Monat (volles Netto)',
    faq: [
      {
        frage: 'Wann beginnt und endet der Mutterschutz?',
        antwort: 'Der Mutterschutz beginnt 6 Wochen vor dem errechneten Geburtstermin und endet 8 Wochen nach der Geburt (bei normaler Geburt). Bei Früh- und Mehrlingsgeburten endet er 12 Wochen nach der Geburt, bei einer Behinderung des Kindes auf Antrag ebenfalls. Kommt das Kind vor dem errechneten Termin, verlängert sich die Frist nach der Geburt um diese Tage. Insgesamt sind es damit mindestens 14 Wochen, mit der langen Frist 18 Wochen, jeweils plus Entbindungstag.',
      },
      {
        frage: 'Wie viel Mutterschaftsgeld bekomme ich?',
        antwort: 'Gesetzlich versicherte Arbeitnehmerinnen erhalten bis zu 13 €/Tag von der Krankenkasse, den Rest bis zum bisherigen Netto zahlt der Arbeitgeber. Privat und familienversicherte Frauen erhalten statt der 13 €/Tag insgesamt höchstens 210 € vom Bundesamt für Soziale Sicherung. Ihr Arbeitgeber zahlt trotzdem nur das Netto abzüglich 13 €/Tag, im Monat fehlen also bis zu 390 €. Im Minijob gilt dasselbe je nach Versicherung; einen Zuschuss gibt es dort ab mehr als 390 € Netto im Monat.',
      },
      {
        frage: 'Was passiert, wenn mein Kind früher oder später kommt?',
        antwort: 'Kommt das Kind nach dem Termin, verlängert sich der Mutterschutz: Die 8 Wochen beginnen erst mit dem tatsächlichen Geburtsdatum. Kommt es vor dem Termin, werden die Tage, die vor der Geburt ausgefallen sind, hinten angehängt (§ 3 Abs. 2 MuSchG). Das gilt für jede Geburt vor dem Termin, nicht nur für Frühgeburten. Bei einer Frühgeburt kommen sie zu den 12 Wochen hinzu.',
      },
      {
        frage: 'Habe ich nach einer Fehlgeburt Anspruch auf Mutterschutz?',
        antwort: 'Ja, seit dem 01.06.2025 gibt es nach dem Mutterschutzanpassungsgesetz gestaffelte Schutzfristen nach Fehlgeburt: 2 Wochen ab der 13. SSW, 6 Wochen ab der 17. SSW und 8 Wochen ab der 20. SSW. In dieser Zeit erhalten Sie wie nach einer Geburt Mutterschaftsgeld plus Arbeitgeberzuschuss. Nach einer Fehlgeburt nach der 12. Schwangerschaftswoche gilt außerdem vier Monate lang Kündigungsschutz (§ 17 Abs. 1 MuSchG).',
      },
      {
        frage: 'Kann ich während des Mutterschutzes gekündigt werden?',
        antwort: 'Nein. Vom Beginn der Schwangerschaft bis zum Ende der Schutzfrist, mindestens bis 4 Monate nach der Entbindung, gilt ein besonderer Kündigungsschutz nach § 17 MuSchG. Weiß der Arbeitgeber noch nichts von der Schwangerschaft, können Sie sie ihm bis zwei Wochen nach Zugang der Kündigung mitteilen. Der Arbeitgeber darf in dieser Zeit nicht kündigen — auch nicht in der Probezeit. Nur in absoluten Ausnahmefällen kann die Landesbehörde eine Kündigung zulassen.',
      },
      {
        frage: 'Muss ich meinen Arbeitgeber über die Schwangerschaft informieren?',
        antwort: 'Es gibt keine gesetzliche Pflicht, die Schwangerschaft sofort mitzuteilen. Es wird jedoch empfohlen, den Arbeitgeber zeitnah zu informieren, damit er den Mutterschutz und ggf. Beschäftigungsverbote einhalten kann. Spätestens wenn Sie den Mutterschutz (6 Wochen vor ET) antreten, muss der Arbeitgeber informiert sein.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Mutterschutz und Elternzeit?',
        antwort: 'Der Mutterschutz ist eine gesetzliche Schutzfrist (6+8 Wochen), gilt nur für die Mutter und wird über Mutterschaftsgeld und Arbeitgeberzuschuss bezahlt, bei gesetzlich Versicherten bis zum bisherigen Netto. Die Elternzeit ist eine unbezahlte Freistellung für beide Elternteile, bis zu 3 Jahre je Kind; bei der Mutter zählt der Mutterschutz nach der Geburt dazu. Für die ersten Lebensmonate gibt es auf Antrag Elterngeld, als Basiselterngeld in der Regel 65 bis 67 % des Nettos und höchstens 1.800 € im Monat.',
      },
      {
        frage: 'Was zählt als Frühgeburt?',
        antwort: 'Eine Geburt gilt als Frühgeburt, wenn das Kind ein Geburtsgewicht von weniger als 2.500 g hat oder wenn ärztlich fehlende Reifezeichen festgestellt werden. In beiden Fällen verlängert sich die Schutzfrist nach der Geburt von 8 auf 12 Wochen. Die Ärztin oder der Arzt bescheinigt das auf dem Formular 9. Eine Geburt vor dem errechneten Termin ist für sich allein noch keine Frühgeburt: Dann bleibt es bei 8 Wochen, und die vorher ausgefallenen Tage kommen hinzu.',
      },
      {
        frage: 'Welcher Nachweis ist bei einer Fehl- oder Totgeburt nötig?',
        antwort: 'Eine Fehlgeburt ab der 13. Schwangerschaftswoche bescheinigt die Ärztin oder der Arzt seit dem 01.01.2026 auf dem Formular 9 („Bescheinigung einer Fehlgeburt, Frühgeburt oder Behinderung des Kindes“). Es gilt für Krankenkasse und Arbeitgeber und hat die Übergangsbescheinigung abgelöst, die es von Juni bis Dezember 2025 gab. Eine Totgeburt beurkundet das Standesamt, der Nachweis ist diese Urkunde.',
      },
      {
        frage: 'Gibt es einen Mindestschutz, wenn die Geburt sehr spät erfolgt?',
        antwort: 'Ja. Die Schutzfrist dauert immer mindestens 99 Tage: 42 Tage vor der Geburt, der Entbindungstag und 56 Tage danach. Kommt das Kind später, wird die Frist vor der Geburt länger, die 8 Wochen danach bleiben voll erhalten. Kommt es früher, wird die Frist vor der Geburt kürzer und die danach um dieselben Tage länger (§ 3 MuSchG).',
      },
      {
        frage: 'Gilt der Mutterschutz auch für Schülerinnen und Studentinnen?',
        antwort: 'Zum Teil. Seit dem 01.01.2018 gelten Schutzfristen und Gesundheitsschutz auch für Schülerinnen und Studentinnen, soweit die Ausbildungsstelle Ort, Zeit und Ablauf der Veranstaltungen verpflichtend vorgibt oder ein Pflichtpraktikum läuft. In den Schutzfristen müssen sie an Pflichtveranstaltungen und Prüfungen nicht teilnehmen, dürfen es auf eigenen Wunsch aber, auch in den Wochen nach der Geburt (§ 3 Abs. 3 MuSchG). Kündigungsschutz und Mutterschaftsgeld nach dem MuSchG gibt es für sie nicht (§ 1 Abs. 2 Satz 2 Nr. 8 MuSchG). Wer neben dem Studium angestellt ist, hat aus dieser Beschäftigung den vollen Schutz.',
      },
      {
        frage: 'Was gilt bei einer Totgeburt?',
        antwort: 'Eine Totgeburt liegt vor, wenn das Kind mit mindestens 500 g oder ab der 24. Schwangerschaftswoche ohne Lebenszeichen geboren wird. Es gilt die Schutzfrist von 8 Wochen nach der Geburt; auf 12 Wochen verlängert sie sich bei einer Totgeburt nicht. Auf eigenen Wunsch können Sie schon nach Ablauf von zwei Wochen wieder arbeiten, wenn nach ärztlichem Zeugnis nichts dagegen spricht (§ 3 Abs. 4 MuSchG). Der Kündigungsschutz nach § 17 MuSchG gilt wie nach jeder Entbindung.',
      },
    ],
    affiliate: [
      { programId: 'wiso', context: 'mutterschutz' },
      { programId: 'cosmosdirekt', context: 'risikolebensversicherung' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist der Mutterschutz?',
        html: `<p>Der <strong>Mutterschutz</strong> ist eine gesetzliche Schutzfrist für erwerbstätige Frauen vor und nach der Geburt, geregelt im Mutterschutzgesetz (MuSchG). Er gilt für <strong>alle Frauen in einem Arbeitsverhältnis</strong> — ob Vollzeit, Teilzeit, Minijob, Ausbildung oder befristet. Seit 2018 gelten Schutzfristen und Gesundheitsschutz in Teilen auch für Praktikantinnen, Schülerinnen und Studentinnen. Ziel ist der Schutz von Gesundheit und Einkommen rund um die Entbindung.</p><p>Die Frist beginnt <strong>6 Wochen vor dem errechneten Termin</strong> und endet <strong>8 Wochen nach der Geburt</strong> — zusammen mindestens 14 Wochen. Dieser Rechner ermittelt aus dem Entbindungstermin Beginn, Ende und Dauer Ihrer Schutzfrist sowie die Höhe des Mutterschaftsgeldes. Den voraussichtlichen Termin schätzt der <a href="/gesundheit/geburtstermin-rechner">Geburtstermin-Rechner</a>. Der Beginn richtet sich nach dem ärztlich oder von der Hebamme bescheinigten Termin. Kommt das Kind später, verschiebt sich das Ende nach hinten; kommt es früher, werden die ausgefallenen Tage hinten angehängt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Schutzfrist und Einkommen berechnen',
        schritte: [
          { label: 'Entbindungstermin (ET)', formel: 'errechneter Termin', ergebnis: '15. August 2026' },
          { label: 'Beginn der Schutzfrist', formel: 'ET − 6 Wochen (42 Tage)', ergebnis: '4. Juli 2026' },
          { label: 'Ende der Schutzfrist', formel: 'Geburt + 8 Wochen', ergebnis: '10. Oktober 2026' },
          { label: 'Gesamtdauer', formel: '6 Wochen + Entbindungstag + 8 Wochen', ergebnis: '99 Tage' },
          { label: 'Monatliches Einkommen', formel: 'Mutterschaftsgeld + Arbeitgeberzuschuss', ergebnis: '2.500 € (volles Netto)' },
        ],
        fazit: 'Bei einem errechneten Termin am 15. August 2026 läuft der Mutterschutz vom 4. Juli bis zum 10. Oktober 2026. Ist die Mutter selbst gesetzlich versichert, bleibt ihr bisheriges Netto von 2.500 € über das Mutterschaftsgeld (13 € pro Tag, also 390 € im Monat) und den Arbeitgeberzuschuss (2.110 €) erhalten. Wäre sie privat versichert, bekäme sie 2.110 € im Monat vom Arbeitgeber und einmalig 210 € vom Bundesamt.',
      },
      {
        typ: 'tabelle',
        titel: 'Schutzfristen je Geburtsart',
        kopf: ['Fall', 'Vor Geburt', 'Nach Geburt', 'Mindestens gesamt'],
        zeilen: [
          ['Regelfall', '6 Wochen', '8 Wochen *', '14 Wochen'],
          ['Frühgeburt', '6 Wochen', '12 Wochen *', '18 Wochen'],
          ['Mehrlingsgeburt', '6 Wochen', '12 Wochen *', '18 Wochen'],
          ['Behinderung des Kindes', '6 Wochen', '8 + 4 Wochen * **', '18 Wochen mit Antrag'],
        ],
        fussnote: '* Kommt das Kind vor dem errechneten Termin, werden die ausgefallenen Tage hinten angehängt, in jedem dieser Fälle. ** Die Verlängerung um 4 Wochen gilt nur auf Antrag, wenn die Behinderung innerhalb von 8 Wochen nach der Geburt ärztlich festgestellt wird. Zu allen Zeiten kommt der Entbindungstag hinzu. Die 6 Wochen vor der Geburt darf die werdende Mutter auf eigenen Wunsch durcharbeiten, auf die Frist nach der Geburt kann sie nicht verzichten.',
      },
      {
        typ: 'text',
        titel: 'Geburt vor oder nach dem Termin',
        html: `<p><strong>Vor dem Termin:</strong> Die Tage, die vor der Geburt ausgefallen sind, werden hinten angehängt, höchstens die vollen 42. Das gilt für jede Geburt vor dem errechneten Termin (§ 3 Abs. 2 Satz 3 MuSchG). Kommt das Kind vier Tage früher, sind es danach 60 statt 56 Tage, und der Mutterschutz endet an demselben Tag wie bei einer Geburt am Termin.</p><p><strong>Frühgeburt:</strong> Nur bei einer Frühgeburt im medizinischen Sinn (unter 2.500 g oder mit fehlenden Reifezeichen, ärztlich bescheinigt) sind es 12 statt 8 Wochen. Die ausgefallenen Tage kommen auch hier hinzu: Bei einer Frühgeburt drei Wochen vor dem Termin sind es 12 Wochen und 21 Tage.</p><p><strong>Nach dem Termin:</strong> Die Frist vor der Geburt wird um diese Tage länger, die 8 oder 12 Wochen danach beginnen erst mit dem tatsächlichen Geburtsdatum. Weniger als <strong>99 Tage</strong> (42 Tage vorher, der Entbindungstag und 56 Tage danach) sind es also nie.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Mutterschaftsgeld je nach Versicherung',
        kopf: ['Status', 'Leistung', 'Wer zahlt'],
        zeilen: [
          ['Gesetzlich versichert', 'bis 13 €/Tag + Differenz zum Netto', 'Krankenkasse + Arbeitgeber'],
          ['Privat oder familienversichert', 'insgesamt max. 210 € + Netto abzüglich 13 €/Tag', 'Bundesamt (BAS) + Arbeitgeber'],
          ['Minijob', 'wie oben, je nach Versicherung; Zuschuss ab mehr als 390 € Netto im Monat', 'Krankenkasse oder Bundesamt + Arbeitgeber'],
          ['Selbstständig', 'in Höhe des Krankengeldes, nur mit Krankengeld-Anspruch', 'eigene Krankenkasse'],
        ],
        fussnote: 'Das gesetzliche Mutterschaftsgeld der Krankenkasse ist auf 13 € pro Kalendertag (rund 390 € im Monat) gedeckelt. Privat oder familienversicherte Frauen erhalten stattdessen vom Bundesamt für Soziale Sicherung insgesamt höchstens 210 €. Der Arbeitgeber zieht auch bei ihnen 13 € pro Tag ab (§ 20 MuSchG), deshalb erreichen sie ihr bisheriges Netto nicht.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Was der Arbeitgeberzuschuss abdeckt',
        text: 'Das gesetzliche Mutterschaftsgeld der Krankenkasse beträgt höchstens 13 € pro Kalendertag — bei 30 Tagen also 390 € im Monat. Den Unterschied zum bisherigen Netto zahlt der Arbeitgeber: Nach § 20 MuSchG ist es die Spanne zwischen 13 € und dem durchschnittlichen kalendertäglichen Netto der letzten drei abgerechneten Monate vor der Schutzfrist. Wer selbst gesetzlich versichert ist, kommt so auf das bisherige Netto. Bei privat und familienversicherten Frauen zieht der Arbeitgeber die 13 € ebenfalls ab, obwohl sie vom Bundesamt insgesamt nur bis zu 210 € bekommen; ihnen fehlen bis zu 390 € im Monat. Der Zuschuss greift, sobald das Netto über 390 € im Monat liegt, auch im Minijob. Der Betrieb bekommt ihn über das Umlageverfahren U2 vollständig erstattet.',
      },
      {
        typ: 'text',
        titel: 'Beginn melden und Stolperfallen vermeiden',
        html: `<p>Damit der Schutz greift, muss der Arbeitgeber von der Schwangerschaft wissen. Eine starre gesetzliche Frist für die Mitteilung gibt es nicht, doch ohne diese Kenntnis kann der Betrieb weder die Schutzfristen einhalten noch den Kündigungsschutz beachten — eine frühzeitige, am besten schriftliche Information liegt also im eigenen Interesse. Verschiebt sich der errechnete Termin, verschiebt sich auch der Beginn der sechswöchigen Vorfrist; der Rechner lässt sich mit dem aktualisierten Termin einfach neu durchrechnen.</p><p>Eine häufige Stolperfalle ist das <strong>Mutterschaftsgeld</strong>: Es muss aktiv bei der Krankenkasse beantragt werden und wird nicht automatisch ausgezahlt. Privat oder familienversicherte Frauen stellen den Antrag beim Bundesamt für Soziale Sicherung. Wer den Antrag vergisst, riskiert eine Auszahlungslücke. Ebenso wichtig: Auf die acht oder zwölf Wochen nach der Geburt kann eine Arbeitnehmerin nicht verzichten, auch nicht auf eigenen Wunsch. Eine Ausnahme gibt es nur nach einer Totgeburt oder dem Tod des Kindes (§ 3 Abs. 4 MuSchG).</p>`,
      },
      {
        typ: 'text',
        titel: 'Mutterschutz nach Fehlgeburt — neue Fristen seit 2025',
        html: `<p>Eine der wichtigsten Neuerungen ist der <strong>Mutterschutz nach Fehlgeburt</strong>. Mit dem Mutterschutzanpassungsgesetz vom 24. Februar 2025 (BGBl. 2025 I Nr. 59) gelten seit dem <strong>1. Juni 2025</strong> erstmals gestaffelte Schutzfristen auch nach einer Fehlgeburt. Bis dahin gab es Mutterschutz nur bei Totgeburten ab der 24. Schwangerschaftswoche oder ab 500 g Geburtsgewicht.</p><p>Die neuen Stufen orientieren sich am Zeitpunkt der Fehlgeburt: <strong>2 Wochen ab der 13. Woche, 6 Wochen ab der 17. Woche und 8 Wochen ab der 20. Woche</strong>. Während dieser Zeit gibt es wie nach einer Geburt Mutterschaftsgeld und Arbeitgeberzuschuss. Der besondere Kündigungsschutz gilt nach einer Fehlgeburt nach der 12. Schwangerschaftswoche vier Monate lang, und zwar schon seit 2017. Die Schutzfrist ist freiwillig: Die Frau kann sich ausdrücklich bereit erklären, früher wieder zu arbeiten (§ 3 Abs. 5 MuSchG). Vor der Reform blieb nach einer Fehlgeburt nur die Krankschreibung.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Fehl- und Totgeburt im Überblick',
        kopf: ['Zeitpunkt', 'Schutzfrist', 'Nachweis'],
        zeilen: [
          ['Fehlgeburt ab 13. SSW', '2 Wochen', 'Formular 9'],
          ['Fehlgeburt ab 17. SSW', '6 Wochen', 'Formular 9'],
          ['Fehlgeburt ab 20. SSW', '8 Wochen', 'Formular 9'],
          ['Totgeburt (ab 500 g / 24. SSW)', '8 Wochen', 'Urkunde des Standesamts'],
        ],
        fussnote: 'Bei einer Totgeburt gilt die reguläre Schutzfrist von 8 Wochen; der auf 12 Wochen verlängerte Schutz für Früh- und Mehrlingsgeburten greift hier nicht. Das Formular 9 stellt seit dem 1. Januar 2026 die Ärztin oder der Arzt aus.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kündigungsschutz nach § 17 MuSchG',
        text: 'Schwangere und frisch entbundene Frauen genießen einen besonders strengen Kündigungsschutz. Von Beginn der Schwangerschaft bis zum Ende der Schutzfrist, mindestens bis zum Ablauf von vier Monaten nach der Entbindung, darf der Arbeitgeber das Arbeitsverhältnis grundsätzlich nicht kündigen (§ 17 MuSchG) — unabhängig von der Betriebsgröße und auch während der Probezeit. Selbst betriebsbedingte Gründe rechtfertigen keine Kündigung. Eine Ausnahme ist nur in seltenen Sonderfällen und ausschließlich mit vorheriger Zustimmung der zuständigen obersten Landesbehörde möglich. Der viermonatige Schutz gilt auch nach einer Fehlgeburt nach der 12. Schwangerschaftswoche. Voraussetzung ist, dass der Arbeitgeber von der Schwangerschaft weiß oder innerhalb von zwei Wochen nach Zugang der Kündigung davon erfährt.',
      },
      {
        typ: 'vergleich',
        titel: 'Beschäftigungsverbote: ärztlich oder betrieblich',
        spalteA: 'Ärztliches Beschäftigungsverbot',
        spalteB: 'Betriebliches Beschäftigungsverbot',
        zeilen: [
          { kriterium: 'Auslöser', a: 'individuelle Gesundheitsgefahr für Mutter oder Kind', b: 'gefährlicher Arbeitsplatz (Gefahrstoffe, Nachtarbeit, schweres Heben)' },
          { kriterium: 'Wer stellt es fest', a: 'die behandelnde Ärztin oder der Arzt', b: 'der Arbeitgeber nach Gefährdungsbeurteilung' },
          { kriterium: 'Reichweite', a: 'vollständig oder für bestimmte Tätigkeiten', b: 'greift, wenn keine zumutbare Umgestaltung möglich ist' },
          { kriterium: 'Vergütung', a: 'voller Mutterschutzlohn, kein finanzieller Nachteil', b: 'voller Mutterschutzlohn, kein finanzieller Nachteil' },
          { kriterium: 'Zeitpunkt', a: 'jederzeit während der Schwangerschaft', b: 'unabhängig von den festen Schutzfristen' },
          { kriterium: 'Verhältnis zur Schutzfrist', a: 'gilt zusätzlich, oft schon Monate vorher', b: 'gilt zusätzlich, unabhängig von den 6 + 8 Wochen' },
        ],
      },
      {
        typ: 'text',
        titel: 'Vom Mutterschutz zu Elternzeit und Elterngeld',
        html: `<p>Der Mutterschutz ist nur der erste Baustein. Direkt im Anschluss an die Schutzfrist beginnt in der Regel die <a href="/arbeit/elternzeit-rechner">Elternzeit</a>. Der Mutterschutz nach der Geburt zählt dabei zu den 36 Monaten der Mutter, nach acht Wochen bleiben ihr rund 34 Monate. Während der Elternzeit ruht das Arbeitsverhältnis, der besondere Freistellungs- und Kündigungsschutz besteht weiter.</p><p>Die Geldleistung in dieser Zeit ist nicht mehr das Mutterschaftsgeld, sondern das <a href="/finanzen/elterngeld-rechner">Elterngeld</a> — es wird getrennt bei der Elterngeldstelle beantragt, möglichst innerhalb von drei Monaten nach der Geburt (Rückwirkung). Wer in der Elternzeit in Teilzeit zurückkehren möchte, plant das am besten früh; wie sich das reduzierte Gehalt darstellt, zeigt der <a href="/arbeit/teilzeit-rechner">Teilzeit-Rechner</a>. So greifen Mutterschutz, Elternzeit und Elterngeld lückenlos ineinander — von der Schutzfrist über die Freistellung bis zur finanziellen Absicherung der ersten Lebensmonate des Kindes.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Mutterschutz Schritt für Schritt',
        punkte: [
          'Den errechneten Entbindungstermin ärztlich bestätigen lassen.',
          'Den Arbeitgeber rechtzeitig über die Schwangerschaft informieren — spätestens zu Beginn der Schutzfrist.',
          'Das Mutterschaftsgeld bei der eigenen Krankenkasse beantragen (privat/familienversichert: beim Bundesamt für Soziale Sicherung).',
          'Den Arbeitgeberzuschuss klären, er kommt in der Regel mit der Gehaltsabrechnung.',
          'Bei gesundheitlichen Problemen ein ärztliches Beschäftigungsverbot prüfen lassen.',
          'Im Anschluss die Elternzeit anmelden und das Elterngeld separat beantragen (binnen 3 Monaten).',
          'Beachten: Die Schutzfrist nach der Geburt zählt zu den 36 Monaten Elternzeit der Mutter.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Der Mutterschutz sichert werdende und frisch entbundene Mütter rundum ab: sechs Wochen vor und acht — bei Früh- oder Mehrlingsgeburten zwölf — Wochen nach der Geburt Freistellung, Mutterschaftsgeld plus Arbeitgeberzuschuss und ein besonders starker Kündigungsschutz bis mindestens vier Monate nach der Entbindung. Gesetzlich Versicherte behalten so ihr bisheriges Netto, privat und familienversicherten Frauen fehlen bis zu 390 € im Monat. Seit 2025 gibt es außerdem gestaffelten Schutz nach einer Fehlgeburt. Dieser Rechner bildet den Rechtsstand 2026 ab und liefert eine erste Orientierung — die Geldhöhe der anschließenden Elternzeit ermittelt der Elterngeld-Rechner. Bei Komplikationen, Beschäftigungsverboten oder Streit mit dem Arbeitgeber ersetzt er keine ärztliche oder arbeitsrechtliche Beratung. Wer früh plant, den Arbeitgeber rechtzeitig informiert und Mutterschaftsgeld wie Elterngeld fristgerecht beantragt, sichert sich eine lückenlose Absicherung von der Schwangerschaft bis weit über die Geburt hinaus.',
      },
    ],
    quellen: [
      { titel: 'Mutterschutzgesetz (MuSchG) – gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/muschg_2018/' },
      { titel: 'MuSchG § 3 – Schutzfristen vor und nach der Entbindung', url: 'https://www.gesetze-im-internet.de/muschg_2018/__3.html' },
      { titel: 'MuSchG § 17 – Kündigungsschutz', url: 'https://www.gesetze-im-internet.de/muschg_2018/__17.html' },
      { titel: 'MuSchG § 19 – Mutterschaftsgeld vom Bundesamt', url: 'https://www.gesetze-im-internet.de/muschg_2018/__19.html' },
      { titel: 'MuSchG § 20 – Zuschuss des Arbeitgebers', url: 'https://www.gesetze-im-internet.de/muschg_2018/__20.html' },
      { titel: 'SGB V § 24i – Mutterschaftsgeld der Krankenkasse', url: 'https://www.gesetze-im-internet.de/sgb_5/__24i.html' },
      { titel: 'Minijob-Zentrale – Mutterschaftsgeld im Minijob', url: 'https://magazin.minijob-zentrale.de/mutterschaftsgeld-im-minijob/' },
      { titel: 'KBV – Formular 9 bei Fehlgeburt, Frühgeburt und Behinderung', url: 'https://www.kbv.de/praxis/tools-und-services/praxisnachrichten/2025/10-23/aerztliche-bescheinigung-einer-fehlgeburt-ab-januar-auf-formular-9' },
      { titel: 'BMFSFJ – Mutterschutz & Mutterschutzanpassungsgesetz 2025', url: 'https://www.bmfsfj.de/bmfsfj/themen/familie/schwangerschaft-und-kinderwunsch/mutterschutz' },
    ],
  },
  {
    slug: 'scheidungskosten-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Scheidungskosten-Rechner',
    beschreibung: 'Scheidungskosten berechnen: Gerichtskosten, Anwaltskosten, Verfahrenswert — einvernehmlich vs. streitig im Vergleich.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Scheidungskosten — Was kostet eine Scheidung?',
    metaDescription: 'Scheidungskosten berechnen: Gericht, Anwalt, Verfahrenswert ✓ Einvernehmlich vs. streitig ✓ Verfahrenskostenhilfe ✓ FamGKG & RVG ✓ KI-Erklärung.',
    keywords: ['scheidungskosten rechner', 'was kostet eine scheidung', 'scheidungskosten 2026', 'anwaltskosten scheidung', 'gerichtskosten scheidung', 'verfahrenswert scheidung', 'einvernehmliche scheidung', 'streitige scheidung', 'verfahrenskostenhilfe', 'scheidung kosten'],
    icon: '⚖️',
    // W187: vorher „Verfahrenswert 16.500 € … 1 Anwalt ca. 3.427 € … rund 4.176 € gesamt bzw. 2.088 € pro Person“ — mit
    // Einigungsgebühr (entsteht in Ehesachen nicht, Nr. 1000 Anm. Abs. 5 VV RVG) und VA für nur ein Anrecht (§ 50 FamGKG).
    beispiel: 'Ehepaar, Netto 5.000 €/Monat gesamt, einvernehmliche Scheidung mit Versorgungsausgleich (2 Anrechte) → Verfahrenswert 18.000 € → Gerichtskosten ca. 749 € + 1 Anwalt ca. 2.454 € brutto = rund 3.203 € gesamt bzw. 1.602 € pro Person.',
    faq: [
      {
        frage: 'Was kostet eine Scheidung in Deutschland?',
        antwort: 'Die Kosten hängen vom Verfahrenswert ab, der aus dem 3-fachen gemeinsamen Nettoeinkommen berechnet wird. Eine einvernehmliche Scheidung bei mittlerem Einkommen liegt nach KostBRÄG 2025 (gültig seit 01.06.2025) meist bei 2.500 bis 4.500 Euro gesamt. Streitige Verfahren mit Folgesachen können dagegen 10.000 bis 25.000 Euro oder mehr kosten. Die Kosten werden in der Regel hälftig zwischen den Eheleuten geteilt.',
      },
      {
        frage: 'Wer zahlt die Scheidungskosten?',
        antwort: 'Grundsätzlich werden Gerichts- und Anwaltskosten hälftig zwischen beiden Ehepartnern geteilt — unabhängig davon, wer den Antrag stellt. Jeder Anwalt stellt seinem eigenen Mandanten die Rechnung, die Gerichtskosten zahlt zunächst der Antragsteller, der dann die Hälfte vom anderen Partner zurückfordert. Das Gericht kann in Ausnahmefällen eine abweichende Kostenverteilung beschließen.',
      },
      {
        frage: 'Wie wird der Verfahrenswert berechnet?',
        // W187: vorher „Hinzu kommen 10 % für den Versorgungsausgleich … Sorgerecht und Ehewohnung (je +4.000 Euro pauschal)“
        antwort: 'Der Verfahrenswert beträgt das 3-fache des gemeinsamen monatlichen Nettoeinkommens beider Ehepartner, mindestens jedoch 3.000 Euro (§ 43 FamGKG). Hinzu kommt der Versorgungsausgleich mit 10 % des dreifachen Nettoeinkommens für jedes Anrecht, insgesamt mindestens 1.000 Euro (§ 50 FamGKG) — bei zwei Anrechten also 20 %. Bei streitigen Verfahren erhöhen Folgesachen den Wert: Für Zugewinnausgleich (+20 %) und Unterhalt (+15 %) setzt der Rechner Schätzwerte an, tatsächlich zählen der geforderte Betrag bzw. der Jahresunterhalt; Sorgerecht oder Umgang erhöhen den Wert um 20 %, höchstens 5.000 Euro (§ 44 FamGKG), die Ehewohnung um 5.000 Euro (§ 48 FamGKG).',
      },
      {
        frage: 'Kann ich Scheidungskosten von der Steuer absetzen?',
        antwort: 'Seit 2013 sind Scheidungskosten grundsätzlich nicht mehr als außergewöhnliche Belastung absetzbar — der Bundesfinanzhof hat dies in mehreren Urteilen bestätigt. Ausnahme: Kosten für eine Scheidung, ohne die der Steuerpflichtige seine Existenzgrundlage verlieren würde. Kosten für Scheidungsfolgesachen wie Zugewinn oder Unterhalt sind ebenfalls nicht absetzbar. Anwaltskosten für den laufenden Unterhalt können in bestimmten Fällen als Werbungskosten geltend gemacht werden.',
      },
      {
        frage: 'Was ist Verfahrenskostenhilfe und wer bekommt sie?',
        antwort: 'Die Verfahrenskostenhilfe (VKH) ist die familienrechtliche Variante der Prozesskostenhilfe. Wer die Scheidungskosten aus seinem Einkommen und Vermögen nicht aufbringen kann, erhält staatliche Unterstützung — entweder komplett kostenfrei oder als zinsloses Darlehen in Monatsraten. Der Antrag wird zusammen mit dem Scheidungsantrag beim Familiengericht eingereicht. Maßgeblich ist das Einkommen nach Abzug von Miete, Unterhalt und Freibeträgen.',
      },
      {
        frage: 'Wie lange dauert eine Scheidung?',
        antwort: 'Vor der Scheidung ist grundsätzlich das Trennungsjahr abzuwarten — also ein Jahr getrennt leben. Nach Antragstellung dauert eine einvernehmliche Scheidung meist 3 bis 6 Monate bis zum Scheidungstermin. Streitige Verfahren mit Folgesachen wie Zugewinnausgleich oder Sorgerechtsstreit dauern dagegen oft 1 bis 2 Jahre, in komplexen Fällen auch länger.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was kostet eine Scheidung?',
        html: `<p>Die Kosten einer Scheidung hängen vor allem vom <strong>Verfahrenswert</strong> ab — und der richtet sich nach dem gemeinsamen Nettoeinkommen, nicht danach, wie heftig gestritten wird. Aus dem Verfahrenswert ergeben sich zwei Gebührenblöcke: die Gerichtskosten nach der Tabelle zum FamGKG und die Anwaltskosten nach dem RVG. Beide Tabellen wurden mit dem <strong>KostBRÄG 2025</strong> zum 01.06.2025 um durchschnittlich rund 6 % angehoben; dieser Rechner nutzt die aktuellen Werte.</p><p>Den größten Unterschied macht trotzdem die Einvernehmlichkeit: Eine einvernehmliche Scheidung bei mittlerem Einkommen liegt meist zwischen 2.500 und 4.500 €, ein streitiges Verfahren mit Folgesachen schnell bei 10.000 bis 25.000 € und mehr. Wer sich über die wirtschaftlichen Folgen einer Trennung Gedanken macht — etwa eine <a href="/arbeit/abfindungsrechner">Abfindung</a> nach einem Jobverlust —, sollte diese in die Gesamtplanung einbeziehen. Dieser Rechner schätzt Gerichts- und Anwaltskosten nach den aktuellen Gebührentabellen und zeigt den Anteil pro Person; das eigentliche Scheidungsverfahren betrifft dabei nur die Auflösung der Ehe und den Versorgungsausgleich.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Hauptbeispiel: einvernehmliche Scheidung mit Versorgungsausgleich',
        schritte: [
          { label: 'Gemeinsames Nettoeinkommen', formel: 'pro Monat', ergebnis: '5.000 €' },
          { label: 'Verfahrenswert-Basis', formel: '5.000 € × 3', ergebnis: '15.000 €' },
          // W187: vorher VA +10 % (16.500 €), Anwalt mit 1,0-Einigungsgebühr ≈ 3.427 €, gesamt ≈ 4.176 €, pro Person ≈ 2.088 €
          { label: 'Plus Versorgungsausgleich (2 Anrechte × 10 %)', formel: '15.000 € + 3.000 €', ergebnis: '18.000 €' },
          { label: 'Gerichtskosten', formel: '2,0 × 374,50 € (FamGKG)', ergebnis: '≈ 749 €' },
          { label: 'Ein Anwalt (brutto)', formel: '(1,3 + 1,2) × 817 € + 20 € Auslagen + 19 % MwSt', ergebnis: '≈ 2.454 €' },
          { label: 'Gesamtkosten', formel: '749 € + 2.454 €', ergebnis: '≈ 3.203 €' },
          { label: 'Anteil pro Person', formel: '3.203 € ÷ 2', ergebnis: '≈ 1.602 €' },
        ],
        fazit: 'Bei 5.000 € gemeinsamem Nettoeinkommen liegt der Verfahrenswert bei 15.000 €, mit dem Versorgungsausgleich für zwei Anrechte bei 18.000 €. Daraus ergeben sich rund 749 € Gerichtskosten (zwei Gerichtsgebühren) und für den einen Anwalt etwa 2.454 € brutto — zusammengesetzt aus Verfahrens- und Terminsgebühr plus Auslagenpauschale und Mehrwertsteuer; eine Einigungsgebühr entsteht in der Ehesache nicht. Die Gesamtkosten von rund 3.203 € werden hälftig geteilt, jeder zahlt also etwa 1.602 €. Weil bei der einvernehmlichen Scheidung nur ein Anwalt nötig ist, bleibt es bei diesem Betrag; ein zweiter Anwalt würde die Anwaltskosten verdoppeln — die streitige Variante kostet hier rund 5.658 €, das Einvernehmen spart also gut 40 %. Kämen streitige Folgesachen hinzu, stiege zudem der Verfahrenswert und mit ihm jede einzelne Gebühr — aus rund 3.200 € können so schnell fünfstellige Summen werden.', // W187: vorher „aus rund 4.000 €“
      },
      {
        typ: 'vergleich',
        titel: 'Einvernehmlich gegen streitig',
        spalteA: 'Einvernehmliche Scheidung',
        spalteB: 'Streitige Scheidung',
        zeilen: [
          { kriterium: 'Anwälte', a: 'ein Anwalt reicht', b: 'jeder Partner braucht einen eigenen' },
          // W187: vorher Zeile „Einigungsgebühr: oft, aber günstiger als 2. Anwalt / meist nicht“ und typisch „3.500–6.000 €“
          { kriterium: 'Anwaltsgebühren', a: 'einmal 1,3 + 1,2 (keine Einigungsgebühr in der Ehesache)', b: 'zweimal 1,3 + 1,2' },
          { kriterium: 'Folgesachen', a: 'außergerichtlich/notariell geklärt', b: 'mitverhandelt, erhöhen den Wert' },
          { kriterium: 'Typische Gesamtkosten', a: '2.500–4.500 €', b: '10.000–25.000 € und mehr' },
          { kriterium: 'Dauer', a: '3–6 Monate', b: '1–2 Jahre und länger' },
        ],
      },
      {
        typ: 'text',
        titel: 'Der Verfahrenswert — die Rechengröße für alle Gebühren',
        html: `<p>Der <strong>Verfahrenswert</strong> ist die Basis, aus der Gericht und Anwälte ihre Gebühren ableiten (§ 43 FamGKG). Er beträgt das Dreifache des gemeinsamen monatlichen Nettoeinkommens, mindestens aber 3.000 €. Hinzu kommt der Wert des <strong>Versorgungsausgleichs</strong>, der die Rentenanrechte aus der Ehezeit aufteilt und gesetzlich der Regelfall ist: 10 % des dreifachen Nettoeinkommens für jedes Anrecht, insgesamt mindestens 1.000 € (§ 50 FamGKG). Weil meist jeder Ehegatte mindestens ein Rentenanrecht hat, sind es oft 20 % und mehr; selbst bei notariellem Ausschluss fällt ein Wert für die gerichtliche Prüfung an.</p><p>Bei einem streitigen Verfahren erhöhen <strong>Folgesachen</strong> den Wert weiter: der Zugewinnausgleich nach dem konkreten Streitwert, der Unterhalt nach dem Jahresbetrag, Sorgerecht oder Umgang mit 20 % des Ehesachen-Werts (höchstens 5.000 €, § 44 FamGKG) und die Ehewohnung mit 5.000 € (§ 48 FamGKG). Wie hoch der Zugewinn überhaupt ausfällt, lässt sich vorab mit dem <a href="/arbeit/zugewinnausgleich-rechner">Zugewinnausgleich-Rechner</a> abschätzen, der laufende Unterhalt mit dem <a href="/arbeit/unterhaltsrechner">Unterhalts-Rechner</a>. Je höher der Verfahrenswert, desto höher Gerichts- und Anwaltsgebühren zugleich. Ist das Einkommen ungewöhnlich hoch oder das Vermögen gering, kann das Gericht den Verfahrenswert auf Antrag herauf- oder herabsetzen — die Faustregel ist also nur der Ausgangspunkt.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Gerichtskosten gegen Anwaltskosten (Verfahrenswert 15.000 €)',
        spalteA: 'Gerichtskosten (FamGKG)',
        spalteB: 'Anwaltskosten (RVG)',
        zeilen: [
          { kriterium: '1,0-Gebühr', a: '344 €', b: '762 €' },
          // W187: vorher „1,3 + 1,2 + ggf. 1,0“ / „≈ 2.290–3.197 € brutto“ (mit Einigungsgebühr, die in Ehesachen nicht entsteht)
          { kriterium: 'Berechnung', a: '2,0-Gebühr', b: '1,3 + 1,2' },
          { kriterium: 'Ergebnis', a: '≈ 688 €', b: '≈ 2.291 € brutto' },
          { kriterium: 'Zusätzlich', a: '—', b: 'Auslagen (max. 20 €) + 19 % MwSt' },
          { kriterium: 'Anzahl', a: 'einmal', b: 'einmal (einvernehmlich) oder zweimal' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Die Anwaltsgebühren aufgeschlüsselt',
        text: 'Die Anwaltsvergütung setzt sich aus mehreren Gebühren nach dem Vergütungsverzeichnis zum RVG zusammen, jeweils berechnet auf der RVG-1,0-Gebühr zum Verfahrenswert. Die 1,3-Verfahrensgebühr (Nr. 3100 VV RVG) deckt die Betreuung des Verfahrens ab, die 1,2-Terminsgebühr (Nr. 3104 VV RVG) den Gerichtstermin. Dazu addieren sich die Auslagenpauschale nach Nr. 7002 (20 % der Gebühren, höchstens 20 €) und 19 % Mehrwertsteuer. Eine Einigungsgebühr entsteht in der Ehesache nicht, auch nicht bei einer einvernehmlichen Scheidung (Nr. 1000 Anm. Abs. 5 VV RVG). Sie kann nur anfallen, wenn die Anwältin oder der Anwalt an einer Vereinbarung über eine Folgesache mitwirkt, etwa über Unterhalt oder Zugewinn — dann aus deren Wert, nicht aus dem Wert der Scheidung. Wichtig: Verfahrens- und Terminsgebühr werden auf den vollen Verfahrenswert berechnet — schon ein moderat höherer Wert hebt also beide Gebühren gleichzeitig an.', // W187: vorher „kommt häufig die 1,0-Einigungsgebühr (Nr. 1003 VV RVG) hinzu“
      },
      {
        typ: 'vergleich',
        titel: 'Folgesachen: Verbund gegen außergerichtliche Einigung',
        spalteA: 'Folgesachen im Verbund (streitig)',
        spalteB: 'Außergerichtliche Einigung',
        zeilen: [
          { kriterium: 'Zugewinnausgleich', a: '+ 20 % Verfahrenswert', b: 'notariell/privat geregelt' },
          { kriterium: 'Unterhalt', a: '+ 15 % Verfahrenswert', b: 'Vereinbarung statt Streitwert' },
          { kriterium: 'Sorgerecht / Ehewohnung', a: '+ 20 % (höchstens 5.000 €) bzw. + 5.000 €', b: 'einvernehmlich geklärt' }, // W187: vorher „je + 4.000 € pauschal“
          { kriterium: 'Wirkung', a: 'Gericht + alle Anwaltsgebühren steigen', b: 'Verfahrenswert bleibt niedrig' },
          { kriterium: 'Kosten', a: 'oft 2- bis 4-fach', b: 'deutlich günstiger' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Verfahrenskostenhilfe bei geringem Einkommen',
        text: 'Wer die Scheidung finanziell nicht allein stemmen kann, hat Anspruch auf Verfahrenskostenhilfe (VKH) — die familienrechtliche Variante der Prozesskostenhilfe. Der Staat übernimmt die Gerichts- und Anwaltskosten ganz oder als zinsloses Darlehen in bis zu 48 Monatsraten. Maßgeblich ist nicht das Brutto, sondern das einzusetzende Einkommen nach § 115 ZPO: Vom Nettoeinkommen werden Wohnkosten, Unterhaltspflichten und gesetzliche Freibeträge abgezogen. Eine pauschale Einkommensgrenze gibt es nicht — je nach Miete und Familiensituation kann derselbe Verdienst einmal zu ratenfreier VKH und einmal zu spürbaren Raten führen. Den Antrag stellt Ihr Anwalt gemeinsam mit dem Scheidungsantrag beim Familiengericht. Wer ergänzend Grundsicherung oder Wohngeld bezieht, sollte die gesamte finanzielle Lage im Blick behalten. Wichtig: Verbessert sich die finanzielle Situation innerhalb von vier Jahren nach dem Verfahren deutlich, kann das Gericht die Ratenzahlung nachträglich anpassen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Online-Scheidung — was wirklich dahintersteckt',
        text: 'Sogenannte Online-Scheidungen werben mit niedrigen Preisen, sind aber kein eigenes Verfahren: Es bleibt eine reguläre gerichtliche Scheidung, nur die Kommunikation mit dem Anwalt läuft digital. Der Antrag wird weiterhin über einen zugelassenen Rechtsanwalt beim Familiengericht gestellt, und es gilt derselbe Anwaltszwang. Die Gebühren richten sich unverändert nach FamGKG und RVG — am Verfahrenswert lässt sich nichts „online" sparen. Günstiger wird es allein durch Einvernehmen (ein Anwalt) und die außergerichtliche Klärung der Folgesachen. Seriöse Anbieter weisen die Gebühren transparent nach RVG aus; Vorsicht ist geboten, wenn mit Pauschalen geworben wird, die deutlich unter den gesetzlichen Gebühren liegen. Der Vorteil einer Online-Abwicklung liegt vor allem in der Bequemlichkeit und kurzen Reaktionszeiten, nicht im Preis — die Gebührenhöhe ist gesetzlich vorgegeben.',
      },
      {
        typ: 'text',
        titel: 'Trennungsjahr und Dauer des Verfahrens',
        html: `<p>Eine Scheidung setzt grundsätzlich das <strong>Trennungsjahr</strong> voraus (§ 1565 BGB): Erst nach einem Jahr getrennten Lebens kann der Antrag gestellt werden. Die Trennung ist auch innerhalb derselben Wohnung möglich, wenn Haushalt und Schlafbereich strikt getrennt sind. Eine Härtefall-Ausnahme nach § 1565 Abs. 2 BGB lässt das Jahr nur in engen Grenzen entfallen — etwa bei häuslicher Gewalt, schweren Drohungen oder Suchterkrankungen; bloße Zerrüttung oder ein neuer Partner genügen nicht.</p><p>Die Dauer hängt dann am Streitgrad: einvernehmlich meist drei bis sechs Monate ab Antragstellung, streitig mit Folgesachen ein bis zwei Jahre oder länger. Eine <a href="/arbeit/rechtsschutz-rechner">Rechtsschutzversicherung</a> mit Familienrecht-Baustein kann Anwaltskosten im Streitfall übernehmen — aber nur, wenn der Baustein schon vor der Ehekrise bestand und die Wartezeit von meist drei Jahren eingehalten ist.</p>`,
      },
      {
        typ: 'text',
        titel: 'Ablauf einer Scheidung Schritt für Schritt',
        html: `<p>Der typische <strong>Ablauf</strong> ist überschaubar. Nach Ablauf des Trennungsjahres beauftragt mindestens ein Partner einen Anwalt, der den <strong>Scheidungsantrag</strong> beim Familiengericht einreicht. Das Gericht fordert beide Eheleute auf, Auskunft für den Versorgungsausgleich zu erteilen, holt die Auskünfte der Rentenversicherungsträger ein und setzt den Verfahrenswert fest. Erst danach wird ein Termin anberaumt.</p><p>Im <strong>Scheidungstermin</strong> werden beide Partner kurz angehört; bei Einvernehmen ist er meist nach wenigen Minuten erledigt. Das Gericht spricht die Scheidung aus und entscheidet zugleich über den Versorgungsausgleich. Mit Rechtskraft des Beschlusses ist die Ehe geschieden. Folgesachen wie Zugewinn oder Unterhalt können im Verbund mitlaufen oder — günstiger — vorab außergerichtlich geregelt werden, damit das eigentliche Scheidungsverfahren schlank bleibt. Gegen den Scheidungsbeschluss ist binnen eines Monats die Beschwerde möglich; verzichten beide Partner darauf, wird die Scheidung sofort rechtskräftig.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Scheidungskosten senken',
        punkte: [
          'Einvernehmen anstreben — ein Anwalt statt zwei halbiert die Anwaltskosten.', // W187: vorher „spart fast die Hälfte“ (mit Einigungsgebühr gerechnet)
          'Folgesachen wie Zugewinn und Unterhalt außergerichtlich oder notariell klären.',
          'Den Versorgungsausgleich nicht ohne Grund ausschließen — der Ausschluss kostet selbst.',
          'Verfahrenskostenhilfe prüfen, wenn das Einkommen knapp ist.',
          'Eine Rechtsschutzversicherung mit Familienrecht-Baustein und gewahrter Wartezeit nutzen.',
          'Den Verfahrenswert realistisch halten — keine überhöhten Folgesachen-Streitwerte provozieren.',
          'Eine Herabsetzung des Verfahrenswerts beim Gericht anregen, wenn das Einkommen nur kurzzeitig hoch war.',
          'Mehrere Anwaltskanzleien zu Ablauf und Kosten vergleichen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Steuer und Kostenverteilung',
        text: 'Anders als früher lassen sich Scheidungskosten seit 2013 nicht mehr als außergewöhnliche Belastung absetzen — der Bundesfinanzhof hat das in mehreren Urteilen bestätigt. Eine enge Ausnahme gilt nur, wenn ohne die Scheidung die Existenzgrundlage bedroht wäre. Auch die Kosten der Folgesachen wie Zugewinn oder Unterhalt sind steuerlich nicht abziehbar. Bei der Kostenverteilung gilt der Grundsatz der hälftigen Teilung: Gerichts- und Anwaltskosten tragen beide Eheleute je zur Hälfte, unabhängig davon, wer den Antrag gestellt hat. Jeder Anwalt rechnet mit seinem eigenen Mandanten ab; die Gerichtskosten streckt zunächst der Antragsteller vor und holt sich die Hälfte zurück. Nur in Ausnahmefällen entscheidet das Gericht über eine abweichende Kostenverteilung. Wer den Antrag stellt, hat dadurch keinen Kostennachteil — die hälftige Teilung gilt unabhängig davon, von wem die Scheidung ausgeht.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Kurzfazit',
        text: 'Zwei Größen bestimmen den Preis einer Scheidung: der Verfahrenswert (rund das Dreifache des gemeinsamen Nettoeinkommens plus Versorgungsausgleich und etwaige Folgesachen) und die Frage, ob das Paar sich einig ist. Einvernehmlich mit einem Anwalt bleibt es meist im niedrigen vierstelligen Bereich; streitig mit zwei Anwälten und Folgesachen vervielfacht sich der Betrag. Dieser Rechner schätzt die Gebühren nach den aktuellen FamGKG- und RVG-Tabellen (KostBRÄG 2025); die tatsächlichen Kosten können je nach Streitwert der Folgesachen und Kostenentscheidung des Gerichts abweichen. Er liefert eine erste Orientierung und ersetzt keine Rechtsberatung — die verbindliche Einschätzung gibt eine Fachanwältin oder ein Fachanwalt für Familienrecht. Wer früh auf Einvernehmen setzt und die Folgesachen außergerichtlich klärt, hat den mit Abstand größten Einfluss auf die Endsumme — deutlich mehr als die Wahl zwischen einzelnen Kanzleien oder Online-Angeboten.',
      },
    ],
    quellen: [
      { titel: 'FamGKG § 28 i.V.m. Anlage 2 – Wertgebühren Familiensachen (KostBRÄG 2025)', url: 'https://www.gesetze-im-internet.de/famgkg/__28.html' },
      { titel: 'RVG § 13 i.V.m. Anlage 2 – Anwaltsvergütung (KostBRÄG 2025, BGBl. 2025 I Nr. 109)', url: 'https://www.gesetze-im-internet.de/rvg/__13.html' },
      { titel: 'BGB § 1565 – Scheitern der Ehe / Trennungsjahr', url: 'https://www.gesetze-im-internet.de/bgb/__1565.html' },
      { titel: 'ZPO § 115 – Einsatz von Einkommen & Vermögen (Verfahrenskostenhilfe)', url: 'https://www.gesetze-im-internet.de/zpo/__115.html' },
    ],
  },
  {
    slug: 'zugewinnausgleich-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Zugewinnausgleich-Rechner',
    beschreibung: 'Zugewinnausgleich berechnen: Zugewinn beider Ehepartner und Ausgleichsanspruch bei Scheidung oder Erbfall.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Zugewinnausgleich-Rechner — Anspruch & Höhe',
    metaDescription: 'Zugewinnausgleich berechnen: Zugewinn beider Partner und Ausgleichsanspruch bei Scheidung ✓ § 1373 BGB ✓ KI-Erklärung.',
    keywords: ['zugewinnausgleich rechner', 'zugewinn berechnen', 'ausgleichsanspruch scheidung', 'zugewinngemeinschaft', 'anfangsvermögen endvermögen', '§ 1373 bgb', 'privilegierter erwerb', 'zugewinnausgleich formel', 'ehevertrag zugewinn', 'vermögensauseinandersetzung'],
    icon: '⚖️',
    beispiel: `Heirat 2010, Scheidung ${ZG_JAHR} (Index-Faktor ≈ ${fmtZ(ZG_F, 3)} nach Destatis-VPI, Stand ${ZG_STAND}). Partner 1: Anfangsvermögen 15.000 € → indexiert ${fmtZ(ZG_AV1)} €, Endvermögen 80.000 € → Zugewinn ${fmtZ(ZG_Z1)} €. Partner 2: Anfangsvermögen 5.000 € → indexiert ${fmtZ(ZG_AV2)} €, Endvermögen 120.000 € → Zugewinn ${fmtZ(ZG_Z2)} €. Differenz ${fmtZ(ZG_DIFF)} € → Ausgleichsanspruch ca. ${fmtZ(ZG_AUSGLEICH)} € (Partner 2 zahlt an Partner 1). Ohne Indexierung wären die Zugewinne ${fmtZ(ZG_AV1 - 15000)} € bzw. ${fmtZ(ZG_AV2 - 5000)} € höher und der Ausgleich entsprechend verzerrt.`,
    faq: [
      {
        frage: 'Was ist der Zugewinnausgleich?',
        antwort: 'Der Zugewinnausgleich ist die gesetzliche Vermögensauseinandersetzung bei einer Scheidung (§§ 1373 ff. BGB). Er gilt automatisch für alle Ehepaare ohne Ehevertrag (Zugewinngemeinschaft). Der Partner, dessen Vermögen während der Ehe stärker gewachsen ist, muss dem anderen die Hälfte der Differenz der Zugewinne zahlen. Der Zugewinn wird für jeden Partner aus Endvermögen minus Anfangsvermögen berechnet.',
      },
      {
        frage: 'Wie wird der Zugewinn berechnet?',
        antwort: `Zugewinn = Endvermögen (am Tag des Scheidungsantrags) − indexiertes Anfangsvermögen (am Tag der Heirat, plus privilegierter Erwerb). Wichtig: Nach § 1376 BGB und ständiger Rechtsprechung (BFH BFHE 217, 248) wird das Anfangsvermögen mit dem Verbraucherpreisindex auf den Endstichtag hochgerechnet (Faktor = VPI(End) / VPI(Heirat)). Der Zugewinn kann nie negativ werden. Aus den beiden indexierten Zugewinnen wird die Differenz gebildet, halbiert und dem Partner mit dem niedrigeren Zugewinn als Ausgleichsanspruch zugesprochen. Beispiel (Heirat 2010, Scheidung ${ZG_JAHR}, Index ≈ ${fmtZ(ZG_F, 3)}, Stand ${ZG_STAND}): P1 AV 15.000 → indexiert ${fmtZ(ZG_AV1)} € → Zugewinn ${fmtZ(ZG_Z1)} €. P2 AV 5.000 → indexiert ${fmtZ(ZG_AV2)} € → Zugewinn ${fmtZ(ZG_Z2)} €. Differenz ${fmtZ(ZG_DIFF)} € → Ausgleich rund ${fmtZ(ZG_AUSGLEICH)} € von P2 an P1.`,
      },
      {
        frage: 'Was zählt als privilegierter Erwerb?',
        antwort: 'Erbschaften, Schenkungen von Dritten (nicht vom Ehepartner) und Ausstattungen (§ 1374 Abs. 2 BGB). Diese Vermögenswerte werden dem Anfangsvermögen zugerechnet und sind damit vom Zugewinnausgleich ausgenommen. Wichtig: Nur der Wert zum Zeitpunkt des Erhalts ist privilegiert — spätere Wertsteigerungen (z.B. bei geerbten Aktien oder einer geerbten Immobilie) zählen zum normalen Zugewinn und sind ausgleichspflichtig.',
      },
      {
        frage: 'Kann ich den Zugewinnausgleich vermeiden?',
        antwort: 'Ja, durch einen notariellen Ehevertrag. Die häufigste Alternative ist die Gütertrennung (§ 1414 BGB), bei der kein Zugewinnausgleich stattfindet. Alternativ ist eine modifizierte Zugewinngemeinschaft möglich, bei der nur bestimmte Vermögenswerte (z.B. ein Unternehmen) ausgeschlossen werden. Ein Ehevertrag kann jederzeit während der Ehe geschlossen werden. Kosten: je nach Vermögen 500 bis 2.000 € für Notar und Beratung. Vorsicht: Sittenwidrige Eheverträge, die einen Partner einseitig benachteiligen, sind unwirksam.',
      },
      {
        frage: 'Was passiert mit Schulden beim Zugewinnausgleich?',
        antwort: 'Seit 2009 darf das Anfangsvermögen negativ sein. Wer mit Schulden in die Ehe startet und diese während der Ehe abbaut, hat dadurch einen höheren Zugewinn — der Schuldenabbau wird als Vermögenszuwachs gewertet. Beispiel: Startschulden −20.000 €, Endvermögen +50.000 € → Zugewinn 70.000 €. Vor 2009 wurden negative Anfangsvermögen auf Null gesetzt, was verschuldet in die Ehe gegangene Partner benachteiligte. Auch das Endvermögen kann nie negativ sein — wer am Ende mehr Schulden als Vermögen hat, hat einen Zugewinn von Null.',
      },
      {
        frage: 'Kann ich den Zugewinnausgleich schon vor der Scheidung einfordern?',
        antwort: 'In Sonderfällen ja — über den **vorzeitigen Ausgleich nach § 1385 BGB**. Hauptanwendungsfall ist eine Trennung von mindestens drei Jahren. Daneben kommt der vorzeitige Ausgleich in Betracht, wenn der künftige Ausgleichsanspruch durch das Verhalten des anderen Ehegatten ernsthaft gefährdet ist — zum Beispiel durch nachhaltige Verweigerung der Auskunft, durch Handlungen, die das Endvermögen erheblich mindern, oder durch andere schwere Pflichtverletzungen aus dem Eheverhältnis. Wird der vorzeitige Ausgleich gerichtlich zugesprochen, endet die Zugewinngemeinschaft auch dann, wenn die Ehe formell weiterbesteht; ab diesem Zeitpunkt leben die Ehegatten in Gütertrennung.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist der Zugewinnausgleich?',
        html: `<p>Wer in Deutschland ohne Ehevertrag heiratet, lebt automatisch in der <strong>Zugewinngemeinschaft</strong> (§§ 1363 ff. BGB). Während der Ehe bleiben die Vermögen beider Partner getrennt — jeder bleibt Eigentümer dessen, was er einbringt oder erwirbt. Erst am Ende der Ehe, bei Scheidung oder Tod, wird der <strong>Zugewinn</strong> ausgeglichen: Der Partner, dessen Vermögen während der Ehe stärker gewachsen ist, zahlt dem anderen die Hälfte der Differenz. So werden wirtschaftliche Ungleichgewichte fair ausgeglichen, ohne dass während der Ehe gemeinsame Konten nötig sind.</p><p>Dieser Rechner schätzt den Zugewinn beider Partner und den Ausgleichsanspruch. Strikt zu trennen ist der Zugewinnausgleich vom <strong>Versorgungsausgleich</strong>, der die Rentenanwartschaften aufteilt — beides sind eigenständige Verfahren. Die Verfahrenskosten ermittelt der <a href="/arbeit/scheidungskosten-rechner">Scheidungskosten-Rechner</a>, laufende Zahlungen nach der Trennung der <a href="/arbeit/unterhaltsrechner">Unterhalts-Rechner</a>. Wichtig vorab: Der Zugewinnausgleich betrifft nur das Vermögen — wer während der Ehe was gekauft oder gespart hat, spielt für den Ausgleich keine Rolle, allein der Zuwachs in Zahlen zählt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: `Das Hauptbeispiel: Heirat 2010, Scheidung ${ZG_JAHR}`,
        schritte: [
          { label: `Index-Faktor (VPI ${fmtZ(ZG_VPI, 1)} ÷ ${ZG_VJ(2010)})`, formel: `VPI ${ZG_JAHR} ÷ VPI 2010`, ergebnis: `≈ ${fmtZ(ZG_F, 3)}` },
          { label: 'Partner 1: AV indexiert', formel: `15.000 € × ${fmtZ(ZG_F, 3)}`, ergebnis: `≈ ${fmtZ(ZG_AV1)} €` },
          { label: 'Partner 1: Zugewinn', formel: `80.000 € − ${fmtZ(ZG_AV1)} €`, ergebnis: `≈ ${fmtZ(ZG_Z1)} €` },
          { label: 'Partner 2: AV indexiert', formel: `5.000 € × ${fmtZ(ZG_F, 3)}`, ergebnis: `≈ ${fmtZ(ZG_AV2)} €` },
          { label: 'Partner 2: Zugewinn', formel: `120.000 € − ${fmtZ(ZG_AV2)} €`, ergebnis: `≈ ${fmtZ(ZG_Z2)} €` },
          { label: 'Differenz der Zugewinne', formel: `${fmtZ(ZG_Z2)} € − ${fmtZ(ZG_Z1)} €`, ergebnis: `≈ ${fmtZ(ZG_DIFF)} €` },
          { label: 'Ausgleichsanspruch', formel: `${fmtZ(ZG_DIFF)} € ÷ 2`, ergebnis: `≈ ${fmtZ(ZG_AUSGLEICH)} €` },
        ],
        fazit: `Beide Zugewinne werden getrennt ermittelt: Endvermögen minus indexiertes Anfangsvermögen. Partner 2 hat mit rund ${fmtZ(ZG_Z2)} € deutlich mehr Zugewinn erzielt als Partner 1 mit rund ${fmtZ(ZG_Z1)} €. Die Hälfte der Differenz von rund ${fmtZ(ZG_DIFF)} € — also etwa ${fmtZ(ZG_AUSGLEICH)} € — zahlt Partner 2 an Partner 1. Die VPI-Werte haben den Stand ${ZG_STAND} (VPI ${fmtZ(ZG_VPI, 1)}); da sich der Index laufend ändert, verschieben sich die Beträge bei einem späteren Stichtag leicht. Der tatsächliche Ausgleich hängt zudem von der genauen Vermögensaufstellung und möglichen Sonderfällen ab.`,
      },
      {
        typ: 'text',
        titel: 'Anfangs- und Endvermögen richtig bestimmen',
        html: `<p>Der Zugewinn jedes Partners ist sein <strong>Endvermögen minus indexiertes Anfangsvermögen</strong>. Das <strong>Anfangsvermögen</strong> ist das Vermögen am Tag der Heirat — alle Aktiva wie Geld, Konten, Immobilien und Wertgegenstände abzüglich der Schulden. Das <strong>Endvermögen</strong> wird auf den Tag der Zustellung des Scheidungsantrags festgestellt. Für Immobilien zählt der Verkehrswert, nicht der Kaufpreis oder Einheitswert; Unternehmen brauchen eine professionelle Bewertung, oft der teuerste Teil des Verfahrens.</p><p>In der Praxis ist das Anfangsvermögen nach vielen Jahren schwer nachzuweisen. Wer ein höheres Anfangsvermögen behauptet, muss es belegen — sonst wird es auf null gesetzt. Ein schon bei der Heirat unterschriebenes Vermögensverzeichnis erspart später Streit. Beide Partner schulden sich gegenseitig Auskunft (§ 1379 BGB) zu den Stichtagen Heirat, Trennung und Zustellung. Rentenanwartschaften gehören nicht ins Endvermögen — sie laufen über den Versorgungsausgleich.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Warum das Anfangsvermögen indexiert wird (§ 1376 BGB)',
        schritte: [
          { label: 'Anfangsvermögen nominal (2010)', formel: 'eingebracht', ergebnis: '15.000 €' },
          { label: 'VPI bei Heirat 2010', formel: 'Destatis', ergebnis: ZG_VJ(2010) },
          { label: `VPI Endstichtag ${ZG_JAHR}`, formel: `Stand ${ZG_STAND}`, ergebnis: fmtZ(ZG_VPI, 1) },
          { label: 'Index-Faktor', formel: `${fmtZ(ZG_VPI, 1)} ÷ ${ZG_VJ(2010)}`, ergebnis: `≈ ${fmtZ(ZG_F, 3)}` },
          { label: 'AV indexiert', formel: `15.000 € × ${fmtZ(ZG_F, 3)}`, ergebnis: `≈ ${fmtZ(ZG_AV1)} €` },
          { label: 'Inflationsanteil (kein Zugewinn)', formel: `${fmtZ(ZG_AV1)} € − 15.000 €`, ergebnis: `≈ ${fmtZ(ZG_AV1 - 15000)} €` },
        ],
        fazit: `15.000 € von 2010 sind ${ZG_JAHR} nicht mehr 15.000 € wert. Ohne Indexierung würde die reine Geldentwertung von rund ${fmtZ(ZG_AV1 - 15000)} € fälschlich als Zugewinn gewertet und zur Hälfte ausgeglichen. § 1376 BGB rechnet das heraus, indem das Anfangsvermögen mit dem Verbraucherpreisindex auf den Endstichtag hochgerechnet wird: indexiertes AV = AV × VPI(Ende) ÷ VPI(Heirat). Nur der reale Vermögenszuwachs darüber hinaus zählt als Zugewinn. Maßgeblich sind die VPI-Werte des Statistischen Bundesamtes; die hier verwendeten gelten Stand ${ZG_STAND}.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'VPI-Faktoren je Heiratsjahr verstehen',
        text: `Der Indexierungsfaktor hängt davon ab, wie lange die Ehe gedauert hat: Je weiter die Heirat zurückliegt, desto stärker die Inflationskorrektur. Bei einer Heirat 2000 und Scheidung ${ZG_JAHR} liegt er bei rund ${fmtZ(ZG_VPI / VPI_JAHRESDURCHSCHNITTE[2000], 2)} (VPI ${fmtZ(ZG_VPI, 1)} ÷ ${ZG_VJ(2000)}), bei Heirat 2010 bei rund ${fmtZ(ZG_F, 2)} (${fmtZ(ZG_VPI, 1)} ÷ ${ZG_VJ(2010)}), bei Heirat 2020 bei rund ${fmtZ(ZG_VPI / VPI_JAHRESDURCHSCHNITTE[2020], 2)} und bei einer ganz jungen Ehe von 2024 nur noch bei rund ${fmtZ(ZG_VPI / VPI_JAHRESDURCHSCHNITTE[2024], 2)}. Das Anfangsvermögen wird also umso stärker hochgerechnet, je älter die Ehe ist. Privilegierter Erwerb — etwa eine Erbschaft — wird nicht zum Heiratsjahr, sondern mit dem VPI ab seinem Erwerbsjahr indexiert. Die hier genannten Werte haben den Stand ${ZG_STAND} (VPI ${fmtZ(ZG_VPI, 1)}); den tagesaktuellen Index veröffentlicht das Statistische Bundesamt auf destatis.de. Bei einem späteren Stichtag ändern sich die Faktoren entsprechend. Maßgeblich ist immer der Index des Monats, in dem der Scheidungsantrag zugestellt wurde, beziehungsweise der Heiratsmonat — der Rechner arbeitet vereinfacht mit Jahreswerten, für das laufende Jahr mit dem letzten veröffentlichten Monatswert.`,
      },
      {
        typ: 'text',
        titel: 'Privilegierter Erwerb: Erbschaften und Schenkungen',
        html: `<p>Ein wichtiger Sonderfall ist der <strong>privilegierte Erwerb</strong> nach § 1374 Abs. 2 BGB: Erbschaften, Schenkungen Dritter und Ausstattungen, die ein Partner während der Ehe erhält, zählen nicht zum Zugewinn. Sie werden dem Anfangsvermögen hinzugerechnet und bleiben so beim begünstigten Partner. Wer während der Ehe 50.000 € erbt, muss diese also nicht zur Hälfte abgeben.</p><p>Zwei Einschränkungen sind wichtig. Erstens zählt die <strong>Wertsteigerung</strong> des Erbes — etwa Kursgewinne geerbter Aktien oder der Wertzuwachs einer geerbten Immobilie — sehr wohl zum normalen, ausgleichspflichtigen Zugewinn; privilegiert ist nur der Wert zum Zeitpunkt des Erwerbs. Zweitens sind <strong>Schenkungen zwischen den Ehepartnern</strong> kein privilegierter Erwerb. Wie ein Erbe steuerlich behandelt wird, ist eine getrennte Frage — eine erste Orientierung gibt der <a href="/finanzen/erbschaftsteuer-rechner">Erbschaftsteuer-Rechner</a>. In der Praxis ist der privilegierte Erwerb häufig ein Streitpunkt, weil Datum und Wert der Erbschaft genau belegt werden müssen; Kontoauszüge, Erbschein und Wertgutachten sind hier die wichtigsten Nachweise.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Variante: Partner 1 erbt 2018 während der Ehe',
        schritte: [
          { label: 'Erbschaft 2018 (privilegiert)', formel: '§ 1374 Abs. 2 BGB', ergebnis: '50.000 €' },
          { label: `Erbe indexiert (VPI ${fmtZ(ZG_VPI, 1)} ÷ ${ZG_VJ(2018)})`, formel: `50.000 € × ${fmtZ(ZG_VPI / VPI_JAHRESDURCHSCHNITTE[2018], 3)}`, ergebnis: `≈ ${fmtZ(ZG_ERBE)} €` },
          { label: 'Bereinigtes AV von Partner 1', formel: `${fmtZ(ZG_AV1)} € + ${fmtZ(ZG_ERBE)} €`, ergebnis: `≈ ${fmtZ(ZG_AV1_ERBE)} €` },
          { label: 'Partner 1: Zugewinn', formel: `max(0; 80.000 € − ${fmtZ(ZG_AV1_ERBE)} €)`, ergebnis: '0 €' },
          { label: 'Partner 2: Zugewinn (unverändert)', formel: 'wie Hauptbeispiel', ergebnis: `≈ ${fmtZ(ZG_Z2)} €` },
          { label: 'Ausgleichsanspruch', formel: `(${fmtZ(ZG_Z2)} € − 0 €) ÷ 2`, ergebnis: `≈ ${fmtZ(ZG_AUSGLEICH_ERBE)} €` },
        ],
        fazit: `Erbt ein Partner während der Ehe, zählt die Erbschaft als privilegierter Erwerb (§ 1374 Abs. 2 BGB) zum Anfangsvermögen und ist damit ausgleichsfrei. Sie wird mit dem VPI ab dem Erwerbsjahr indexiert — hier von 2018 (VPI ${ZG_VJ(2018)}) auf ${ZG_JAHR}. Das indexierte Erbe von rund ${fmtZ(ZG_ERBE)} € hebt das bereinigte Anfangsvermögen von Partner 1 über dessen Endvermögen, sodass sein Zugewinn auf null sinkt. Folge: Partner 2 zahlt die Hälfte seines eigenen Zugewinns, hier rund ${fmtZ(ZG_AUSGLEICH_ERBE)} €. Die Wertsteigerung des Erbes selbst — etwa Kursgewinne auf geerbte Aktien — bliebe dagegen normaler, ausgleichspflichtiger Zugewinn.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Schulden und negatives Anfangsvermögen',
        text: 'Seit 2009 darf das Anfangsvermögen negativ sein — eine wichtige Änderung zugunsten von Partnern, die mit Schulden in die Ehe starten. Wer etwa mit 20.000 € Schulden beginnt und am Ende 50.000 € besitzt, hat einen Zugewinn von 70.000 €, weil der Schuldenabbau als Vermögenszuwachs zählt. Vor 2009 wurde negatives Anfangsvermögen auf null gesetzt, was verschuldet eingetretene Partner benachteiligte. Zwei Untergrenzen bleiben aber: Der Zugewinn kann nie negativ werden — wer am Ende ärmer ist als zu Beginn, hat einen Zugewinn von null. Und auch das Endvermögen wird nicht negativ angesetzt. Diese Grenzen verhindern, dass ein Partner für die Verluste des anderen aufkommen muss. Auch das indexierte Anfangsvermögen wird nicht eigens nach unten gekappt — entscheidend ist, dass der Zugewinn am Ende nicht unter null fällt.',
      },
      {
        typ: 'text',
        titel: 'Illoyale Vermögensminderung und Auskunftsanspruch',
        html: `<p>Damit der Ausgleich nicht durch Vermögensverschiebungen unterlaufen wird, kennt das Gesetz Schutzmechanismen. Nach <strong>§ 1375 Abs. 2 BGB</strong> werden <strong>illoyale Vermögensminderungen</strong> dem Endvermögen wieder hinzugerechnet — etwa unentgeltliche Zuwendungen an Dritte ohne sittliche Pflicht, Verschwendung oder Handlungen in Schädigungsabsicht, vor allem nach der Trennung. Wer also nach dem Scheitern der Ehe Geld beiseiteschafft, verbessert seine Position nicht.</p><p>Zentral ist der <strong>Auskunftsanspruch nach § 1379 BGB</strong>: Beide Partner müssen über ihr Vermögen zu den Stichtagen Heirat, Trennung und Zustellung des Scheidungsantrags Auskunft geben und auf Verlangen belegen. Gerade der Stichtag Trennung deckt nachträgliche Minderungen auf. Wer die Auskunft ernsthaft verweigert, riskiert zudem den vorzeitigen Ausgleich nach § 1385 BGB. Die steuerlichen Folgen der Scheidung — etwa den Wegfall des Splittingtarifs — überblicken Sie mit dem <a href="/finanzen/splitting-rechner">Splitting-Rechner</a>. Wer den Verdacht hat, dass der andere Vermögen verschweigt, kann die Auskunft notfalls gerichtlich erzwingen und Belege verlangen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Ausgleich modifizieren oder ausschließen',
        text: 'Wer den Zugewinnausgleich anders regeln will, kann das mit einem notariellen Ehevertrag tun — jederzeit, auch noch während der Ehe. Die weitestgehende Variante ist die Gütertrennung (§ 1414 BGB): Dann findet überhaupt kein Ausgleich statt, jeder behält sein Vermögen. Das passt, wenn beide wirtschaftlich unabhängig sind, schwächt aber den Partner, der für die Familie zurücksteckt. Die mildere modifizierte Zugewinngemeinschaft schließt nur einzelne Werte aus, etwa ein Unternehmen, und erhält den Ausgleich im Übrigen. Die Notar- und Beratungskosten richten sich nach dem Vermögen und liegen bei durchschnittlichen Verhältnissen etwa zwischen 500 und 2.000 €. Wichtig: Eheverträge, die einen Partner sittenwidrig einseitig benachteiligen, sind unwirksam — eine ausgewogene Gestaltung ist also auch im eigenen Interesse.',
      },
      {
        typ: 'checkliste',
        titel: 'Schritte bei Trennung und Scheidung',
        punkte: [
          'Vermögensverzeichnisse für die drei Stichtage zusammenstellen: Heirat, Trennung, Zustellung des Scheidungsantrags.',
          'Verkehrswerte von Immobilien und Unternehmen fachlich ermitteln lassen.',
          'Privilegierten Erwerb (Erbschaften, Schenkungen Dritter) mit Belegen und Datum dokumentieren.',
          'Das Anfangsvermögen belegen — sonst wird es auf null gesetzt.',
          'Mögliche illoyale Vermögensminderungen nach der Trennung prüfen.',
          'Bei dreijähriger Trennung den vorzeitigen Ausgleich nach § 1385 BGB erwägen.',
          'Die VPI-Werte für Heirats- und Endstichtag bei Destatis nachschlagen, um das Anfangsvermögen korrekt zu indexieren.',
          'Eine Fachanwältin oder einen Fachanwalt für Familienrecht hinzuziehen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kurzfazit',
        text: `Der Zugewinnausgleich teilt den während der Ehe erzielten Vermögenszuwachs: Wer mehr Zugewinn hatte, zahlt dem anderen die Hälfte der Differenz. Das Anfangsvermögen wird nach § 1376 BGB um die Inflation bereinigt, privilegierter Erwerb wie Erbschaften bleibt vom Ausgleich ausgenommen. Wie hoch der Anspruch wirklich ausfällt, hängt entscheidend von der Vermögensaufstellung, der Bewertung von Immobilien und Unternehmen sowie von Sonderfällen ab. Dieser Rechner liefert eine erste Orientierung mit VPI-Werten von Destatis (Stand ${ZG_STAND}) und ersetzt keine Rechtsberatung. Für die konkrete Auseinandersetzung — besonders bei Immobilien, Unternehmen oder strittigem Anfangsvermögen — gehört der Fall in die Hände einer Fachanwältin oder eines Fachanwalts für Familienrecht. Weil oft hohe Beträge im Spiel sind und die Bewertung Spielräume lässt, zahlt sich eine sorgfältige, frühzeitige Vorbereitung der Vermögensaufstellung fast immer aus.`,
      },
    ],
    quellen: [
      { titel: 'BGB §§ 1373–1378 – Zugewinn, Anfangs-/Endvermögen, Ausgleichsforderung', url: 'https://www.gesetze-im-internet.de/bgb/__1373.html' },
      { titel: 'BGB § 1376 – Wertermittlung / Indexierung des Anfangsvermögens', url: 'https://www.gesetze-im-internet.de/bgb/__1376.html' },
      { titel: 'BGB § 1374 – Anfangsvermögen & privilegierter Erwerb', url: 'https://www.gesetze-im-internet.de/bgb/__1374.html' },
      { titel: 'Statistisches Bundesamt (Destatis) – Verbraucherpreisindex (§ 1376 Indexierung)', url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Verbraucherpreisindex/_inhalt.html' },
    ],
  },
  {
    slug: 'arbeitstage-rechner',
    letzteAktualisierung: '2026-11-29',
    titel: 'Arbeitstage-Rechner',
    beschreibung: 'Arbeitstage pro Monat, Jahr oder Zeitraum berechnen — mit Feiertagen nach Bundesland und individueller Wochenarbeitszeit.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Arbeitstage-Rechner 2026 und 2027 — Monat & Jahr',
    metaDescription: 'Arbeitstage berechnen für 2026 und 2027 ✓ Pro Monat, Jahr oder Zeitraum ✓ Alle Bundesländer mit Feiertagen ✓ Brückentage ✓ Mit KI-Erklärung.',
    keywords: ['arbeitstage rechner', 'arbeitstage 2026', 'arbeitstage 2027', 'arbeitstage pro monat', 'werktage berechnen', 'feiertage 2026', 'brückentage 2026', 'brückentage 2027', 'arbeitstage bundesland'],
    icon: '📅',
    beispiel: 'Januar 2026 hat 31 Tage, davon 22 Werktage (Mo–Fr). Abzüglich Neujahr (1 Feiertag) bleiben 21 Arbeitstage in NRW.',
    faq: [
      {
        frage: 'Wie viele Arbeitstage hat 2026?',
        antwort: '2026 hat 365 Tage, davon 261 Werktage (Mo–Fr). Nach Abzug der gesetzlichen Feiertage, die auf einen Werktag fallen, bleiben je nach Bundesland 252 (Bayern und Baden-Württemberg mit den meisten Feiertagen) bis 254 Arbeitstage (z. B. Berlin, Hamburg, Bremen). Der genaue Wert hängt davon ab, wie viele Feiertage auf Wochenenden fallen.',
      },
      {
        frage: 'Wie viele Arbeitstage hat 2027?',
        antwort: '2027 hat wie 2026 365 Tage, davon 261 Werktage (Mo–Fr). Vier der neun bundesweiten Feiertage fallen aufs Wochenende: Tag der Arbeit (Sa 01.05.), Tag der Deutschen Einheit (So 03.10.), 1. und 2. Weihnachtstag (Sa 25.12. und So 26.12.). Mehr als vier können es in keinem Jahr sein. Deshalb bleiben je nach Bundesland 253 (Bayern und Baden-Württemberg) bis 256 Arbeitstage (Brandenburg, Bremen, Hamburg, Niedersachsen, Schleswig-Holstein), ein bis zwei mehr als 2026.',
      },
      {
        frage: 'Welche Feiertage gibt es 2026 bundesweit?',
        antwort: 'Bundesweite Feiertage 2026: Neujahr (Do 01.01.), Karfreitag (Fr 03.04.), Ostermontag (Mo 06.04.), Tag der Arbeit (Fr 01.05.), Christi Himmelfahrt (Do 14.05.), Pfingstmontag (Mo 25.05.), Tag der Deutschen Einheit (Sa 03.10.), 1. Weihnachtstag (Fr 25.12.), 2. Weihnachtstag (Sa 26.12.). Alle anderen Feiertage sind landesspezifisch.',
      },
      {
        frage: 'Was sind die besten Brückentage 2026?',
        antwort: 'Top-Brückentage 2026: 1. Mai (Freitag) = automatisch verlängertes Wochenende. Christi Himmelfahrt am 14. Mai (Do): mit dem Freitag als Brückentag 4 Tage am Stück, mit 4 Urlaubstagen (Mo–Mi und Fr) 9 Tage. Fronleichnam am 4. Juni (Do) ebenso in BW/BY/HE/NW/RP/SL. Zwischen den Jahren: Der 25.12. ist ein Freitag, der 26.12. ein Samstag, Silvester ist kein Feiertag. Mit 4 Urlaubstagen (28. bis 31.12.) sind es 10 Tage am Stück bis Sonntag, 3. Januar 2027, weil Neujahr 2027 auf einen Freitag fällt. Jeder Urlaubstag bleibt dabei ein freier Tag; der Rest des Stücks ist Wochenende und Feiertag.',
      },
      {
        frage: 'Werden Samstage als Arbeitstage gezählt?',
        antwort: 'Im arbeitsrechtlichen Sinne sind Samstage Werktage, aber keine Arbeitstage, wenn Sie in einer 5-Tage-Woche arbeiten. Unser Rechner zählt standardmäßig Mo–Fr als Arbeitstage. Sie können aber beliebige Wochentage aktivieren — wer sonntags nicht, aber samstags arbeitet (z. B. im Handel), wählt einfach Mo–Sa.',
      },
      {
        frage: 'Wie berechne ich anteiliges Gehalt?',
        antwort: 'Bei Ein- oder Austritt mitten im Monat wird das Gehalt anteilig nach Arbeitstagen berechnet: anteiliges Brutto = Monatsbrutto ÷ Arbeitstage im Monat × tatsächlich gearbeitete Tage. Beispiel: 3.500 € Monatsgehalt, Januar 2026 hat 21 Arbeitstage, Eintritt am 15.01. → 11 gearbeitete Tage → 3.500 ÷ 21 × 11 = 1.833 €.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was sind Arbeitstage? Kalendertage, Werktage, Arbeitstage',
        html: `<p>Drei Begriffe werden oft verwechselt. <strong>Kalendertage</strong> sind schlicht alle Tage eines Zeitraums — ein Jahr hat 365, im Schaltjahr 366. <strong>Werktage</strong> sind alle Tage außer Sonntagen und gesetzlichen Feiertagen; der Samstag zählt rechtlich als Werktag. <strong>Arbeitstage</strong> sind die Tage, an denen tatsächlich gearbeitet wird — bei einer üblichen Fünf-Tage-Woche also Montag bis Freitag, abzüglich der gesetzlichen Feiertage.</p><p>Dieser Rechner ermittelt die Arbeitstage: Er nimmt die Wochentage der gewählten Arbeitswoche (Standard Montag bis Freitag) und zieht die gesetzlichen Feiertage ab, die auf einen dieser Tage fallen. Feiertage am Wochenende mindern die Zahl nicht, weil dort ohnehin frei ist. Anders als der reine <strong>Tagerechner</strong>, der die Differenz zwischen zwei Daten in Kalendertagen zählt, geht es hier um die produktiv nutzbaren Tage. Wie viele das sind, hängt vom Bundesland ab — denn die Feiertage sind überwiegend Ländersache.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Arbeitstage je Jahr (Beispiel Nordrhein-Westfalen)',
        kopf: ['Jahr', 'Kalendertage', 'Wochenend-Tage', 'Feiertage (Mo–Fr)', 'Arbeitstage'],
        zeilen: [
          ['2025', '365', '104', '10', '251'],
          ['2026', '365', '104', '8', '253'],
          ['2027', '365', '104', '7', '254'],
        ],
        fussnote: 'Beispielwerte für Nordrhein-Westfalen bei einer Fünf-Tage-Woche (Mo–Fr). Die Werktage Mo–Fr betragen in allen drei Jahren 261; die Arbeitstage schwanken nur, weil unterschiedlich viele Feiertage auf einen Werktag fallen. 2025 liegen in NRW zehn Feiertage auf Mo–Fr, 2026 nur acht und 2027 sieben — daher die Spanne von 251 bis 254 Arbeitstagen. In anderen Bundesländern verschiebt sich die Zahl entsprechend der dort geltenden Feiertage.',
      },
      {
        typ: 'text',
        titel: 'Warum die Zahl je Bundesland schwankt',
        html: `<p>Gesetzliche Feiertage sind in Deutschland überwiegend <strong>Ländersache</strong>. Nur neun Feiertage gelten bundesweit: Neujahr, Karfreitag, Ostermontag, Tag der Arbeit, Christi Himmelfahrt, Pfingstmontag, Tag der Deutschen Einheit sowie der erste und zweite Weihnachtstag. Alle weiteren legen die Bundesländer selbst fest — etwa Fronleichnam, Allerheiligen, den Reformationstag oder den Buß- und Bettag.</p><p>Dadurch reicht die Spanne von zehn Feiertagen (etwa in Berlin, Hamburg oder Niedersachsen) bis zu dreizehn in Bayern, das mit Heilige Drei Könige, Fronleichnam, Mariä Himmelfahrt und Allerheiligen die meisten hat. Für die Arbeitstage zählt aber nicht die reine Anzahl, sondern wie viele Feiertage auf einen Werktag fallen: Ein Feiertag am Samstag oder Sonntag reduziert die Arbeitstage nicht. Deshalb kann ein Land mit mehr Feiertagen in manchen Jahren sogar gleich viele oder mehr Arbeitstage haben als ein Land mit weniger — je nachdem, wie die Termine im Kalender liegen. Der Tag der Deutschen Einheit etwa fällt 2026 auf einen Samstag und bringt damit bundesweit keinen freien Werktag. Wählen Sie im Rechner daher immer Ihr Bundesland.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Feiertage und Arbeitstage nach Bundesland (2026)',
        kopf: ['Bundesland', 'Feiertage gesamt', 'davon Mo–Fr 2026', 'Arbeitstage 2026'],
        zeilen: [
          ['Bayern', '13', '9', '252'],
          ['Baden-Württemberg', '12', '9', '252'],
          ['Saarland', '12', '8', '253'],
          ['Hessen', '10', '8', '253'],
          ['Nordrhein-Westfalen', '11', '8', '253'],
          ['Rheinland-Pfalz', '11', '8', '253'],
          ['Sachsen', '11', '8', '253'],
          ['Sachsen-Anhalt', '11', '8', '253'],
          ['Berlin', '10', '7', '254'],
          ['Brandenburg', '12', '7', '254'],
          ['Bremen', '10', '7', '254'],
          ['Hamburg', '10', '7', '254'],
          ['Niedersachsen', '10', '7', '254'],
          ['Schleswig-Holstein', '10', '7', '254'],
          ['Mecklenburg-Vorpommern', '11', '7', '254'],
          ['Thüringen', '11', '7', '254'],
        ],
        fussnote: 'Werte für das Jahr 2026 bei einer Fünf-Tage-Woche. „Feiertage gesamt" ist die Zahl der gesetzlichen Feiertage des Landes; „davon Mo–Fr 2026" zählt nur die, die 2026 auf einen Werktag fallen und damit Arbeitstage reduzieren. Deshalb hat Hessen trotz nur zehn Feiertagen 2026 genauso viele Arbeitstage wie das feiertagsreichere Nordrhein-Westfalen — die Termine liegen unterschiedlich günstig im Kalender. Brandenburg zählt Ostersonntag und Pfingstsonntag ausdrücklich zu seinen zwölf Feiertagen (§ 2 Feiertagsgesetz); beide fallen immer auf einen Sonntag und ändern die Arbeitstage nicht. Modellierungs-Hinweis: Mariä Himmelfahrt wird in Bayern pauschal als Landesfeiertag gezählt (real nur in überwiegend katholischen Gemeinden), Fronleichnam nur in den sechs landesweit feiernden Ländern; das lokale Augsburger Friedensfest ist nicht erfasst.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Arbeitstage im Mai 2026 (Nordrhein-Westfalen)',
        schritte: [
          { label: 'Kalendertage im Mai 2026', formel: '', ergebnis: '31' },
          { label: 'minus Samstage und Sonntage', formel: '10 Tage', ergebnis: '− 10' },
          { label: 'Werktage Mo–Fr', formel: '31 − 10', ergebnis: '21' },
          { label: 'minus Feiertage (Mo–Fr)', formel: '1. Mai, Christi Himmelfahrt, Pfingstmontag', ergebnis: '− 3' },
          { label: 'Arbeitstage', formel: '21 − 3', ergebnis: '18' },
        ],
        fazit: 'Der Mai 2026 zeigt den Feiertags-Effekt besonders deutlich: Von 31 Kalendertagen bleiben nach Abzug der zehn Wochenend-Tage 21 Werktage. Davon sind in Nordrhein-Westfalen gleich drei Feiertage — Tag der Arbeit (1. Mai, Freitag), Christi Himmelfahrt (14. Mai, Donnerstag) und Pfingstmontag (25. Mai) — sodass nur 18 Arbeitstage übrig bleiben. Damit ist der Mai einer der kürzesten Arbeitsmonate des Jahres. Genau solche Schwankungen machen die monatsgenaue Zählung wichtig: Eine pauschale Annahme von rund 21 Arbeitstagen pro Monat läge im Mai um drei Tage daneben. Im Dezember wiederholt sich das Muster wegen der beiden Weihnachtsfeiertage, sodass auch dieser Monat regelmäßig unter dem Durchschnitt liegt. Der Rechner zieht für jeden Monat exakt die Feiertage Ihres Bundeslandes ab.',
      },
      {
        typ: 'text',
        titel: 'Anwendungsfälle: Gehaltsabrechnung, Urlaub, Projektkalkulation',
        html: `<p>Die Zahl der Arbeitstage ist in vielen Situationen die entscheidende Größe. In der <strong>Gehaltsabrechnung</strong> dienen sie zur Umrechnung von Monats- in Tagesentgelt, etwa bei einem unterjährigen Ein- oder Austritt oder zur Ermittlung eines Tagessatzes. Bei der <strong>Urlaubsplanung</strong> hilft die Arbeitstage-Zählung, den realen Effekt von Urlaubstagen zu sehen — und Brückentage optimal zu legen.</p><p>In der <strong>Projektkalkulation</strong> sind Arbeitstage die Basis für die Kapazitätsplanung: Wie viele Personentage stehen in einem Quartal zur Verfügung, was kostet ein Projekt bei einem bestimmten Tagessatz? Auch <strong>Freiberufler</strong> kalkulieren ihren Jahresumsatz über die verfügbaren Arbeitstage abzüglich Urlaub und Krankheit. Und in der <strong>Lohnbuchhaltung</strong> richtet sich die Kürzung bei unbezahltem Fehlen oft nach Arbeitstagen statt Kalendertagen. Selbst die Pendlerpauschale in der Steuererklärung setzt an den tatsächlichen Arbeitstagen an: Angesetzt werden nur die Tage, an denen man wirklich zur Arbeitsstätte gefahren ist, also abzüglich Urlaub, Krankheit und Homeoffice. In all diesen Fällen ist die exakte, bundeslandgenaue Zahl wichtiger als eine grobe Faustregel wie „21 Arbeitstage pro Monat".</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Arbeitstage je Monat (2026, Nordrhein-Westfalen)',
        kopf: ['Monat', 'Arbeitstage 2026'],
        zeilen: [
          ['Januar', '21'],
          ['Februar', '20'],
          ['März', '22'],
          ['April', '20'],
          ['Mai', '18'],
          ['Juni', '21'],
          ['Juli', '23'],
          ['August', '21'],
          ['September', '22'],
          ['Oktober', '22'],
          ['November', '21'],
          ['Dezember', '22'],
        ],
        fussnote: 'Nordrhein-Westfalen 2026, Fünf-Tage-Woche. Summe: 253 Arbeitstage. Der Mai ist mit nur 18 Arbeitstagen der kürzeste Monat, weil dort drei Feiertage auf Werktage fallen; der Juli ist mit 23 der längste, weil er feiertagsfrei ist und viele Werktage hat. April hat wegen Karfreitag und Ostermontag nur 20. Für andere Bundesländer und Jahre weichen die Monatswerte ab — der Rechner berechnet sie für Ihre konkrete Auswahl.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Projektkalkulation: 1. Quartal 2026 (Nordrhein-Westfalen)',
        schritte: [
          { label: 'Januar 2026', formel: 'Arbeitstage', ergebnis: '21' },
          { label: 'Februar 2026', formel: 'Arbeitstage', ergebnis: '20' },
          { label: 'März 2026', formel: 'Arbeitstage', ergebnis: '22' },
          { label: 'Arbeitstage im Quartal', formel: '21 + 20 + 22', ergebnis: '63' },
          { label: 'Personenbudget bei 500 €/Tag', formel: '63 × 500 €', ergebnis: '31.500 €' },
        ],
        fazit: 'Für die Kapazitäts- und Kostenplanung summiert man die Arbeitstage des Zeitraums. Das erste Quartal 2026 hat in Nordrhein-Westfalen 63 Arbeitstage — die einzige Feiertagswirkung ist Neujahr, das bereits im Januar-Wert steckt. Bei einem kalkulatorischen Tagessatz von 500 Euro ergibt das ein Personenbudget von 31.500 Euro je Vollzeitkraft im Quartal. Wer mit echten Verfügbarkeiten plant, zieht von den 63 Tagen noch Urlaub, Fortbildung und erfahrungsgemäße Krankheitstage ab — übrig bleibt die netto verplanbare Kapazität. Genau dafür ist die bundeslandgenaue Arbeitstage-Zahl die saubere Grundlage: Eine Pauschale von „rund 21 Tagen pro Monat" überschätzt die Kapazität in feiertagsreichen Monaten wie Mai oder Dezember deutlich.',
      },
      {
        typ: 'text',
        titel: 'Sonderfälle: Brückentage, Teilzeit, halbe Feiertage',
        html: `<p><strong>Brückentage</strong> sind Werktage, die zwischen einem Feiertag und dem Wochenende liegen — etwa der Freitag nach Christi Himmelfahrt (Donnerstag). Wer diesen einen Urlaubstag nimmt, gewinnt ein langes Wochenende; die Brückentage reduzieren die Arbeitstage aber nicht von selbst, da es reguläre Werktage sind.</p><p>Bei <strong>Teilzeit</strong> mit weniger als fünf Arbeitstagen pro Woche sinkt die Zahl entsprechend — der Rechner lässt deshalb wählen, welche Wochentage als Arbeitstage zählen. Häufig missverstanden werden <strong>Heiligabend (24.12.)</strong> und <strong>Silvester (31.12.)</strong>: Beide sind <strong>keine gesetzlichen Feiertage</strong> und werden vom Rechner nicht abgezogen. Viele Arbeitgeber stellen an diesen Tagen ganz oder ab mittags frei — das ist eine betriebliche oder tarifliche Regelung, kein gesetzlicher Anspruch. Wer solche halben oder freien Tage berücksichtigen will, muss sie manuell einplanen; gesetzlich bleiben es normale Arbeitstage. Auch Schicht- und Wochenendarbeit lässt sich abbilden, indem man die tatsächlich gearbeiteten Wochentage auswählt — der Rechner ist nicht auf die Fünf-Tage-Woche festgelegt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Worauf bei der Arbeitstage-Zählung achten',
        punkte: [
          'Das richtige Bundesland wählen — Feiertage sind überwiegend Ländersache.',
          'Die Arbeitswoche festlegen: Standard Mo–Fr oder bei Teilzeit weniger Tage.',
          'Nur Feiertage zählen, die auf einen Arbeitstag fallen — Wochenend-Feiertage reduzieren nichts.',
          'Heiligabend und Silvester sind keine gesetzlichen Feiertage — separat einplanen.',
          'Bei Zeiträumen über den Jahreswechsel beide Jahre berücksichtigen.',
          'Für Gehaltsabrechnungen klären, ob nach Arbeits- oder nach Kalendertagen gekürzt wird.',
          'In der Projektplanung Urlaub, Fortbildung und Krankheit zusätzlich abziehen.',
          'Brückentage früh beantragen, wenn Sie lange freie Zeiträume wollen — mehr freie Tage bringen sie nicht.',
          'Schaltjahre beachten — sie haben einen Kalendertag mehr.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Regionale Feiertage prüfen — Bundesland wählen',
        text: 'Die Zahl der Arbeitstage hängt unmittelbar vom Bundesland ab, weil die meisten Feiertage Landesrecht sind. Wählen Sie im Rechner immer das Land, in dem die Arbeitsstätte liegt — nicht das, in dem die Firmenzentrale sitzt. Innerhalb eines Landes gibt es zudem lokale Besonderheiten, die hier vereinfacht behandelt werden: Mariä Himmelfahrt gilt in Bayern nur in überwiegend katholischen Gemeinden, wird im Rechner aber landesweit gezählt; Fronleichnam erscheint nur in den Ländern, die ihn flächendeckend feiern. Das Augsburger Friedensfest (nur in Augsburg) ist nicht erfasst. Für rechtsverbindliche Angaben gilt das jeweilige Landes-Feiertagsgesetz. Dieser Rechner liefert eine zuverlässige Orientierung für die Planung.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Brückentage: längere Stücke, nicht mehr freie Tage',
        text: 'Ein Brückentag schenkt keinen freien Tag: Jeder Urlaubstag bringt genau einen freien Tag, egal wo er liegt. Beim Freitag nach Christi Himmelfahrt sind es vier Tage am Stück — ein Urlaubstag, ein Feiertag und ein Wochenende, das ohnehin frei ist. Wie viele freie Tage ein Jahr hat, legt der Kalender fest: Wochenenden, dazu die Feiertage, die auf Montag bis Freitag fallen, dazu Ihr Urlaub. Brückentage verteilen diese Tage nur zu längeren Stücken. Das ist viel wert, deshalb sind sie begehrt — wer sie will, sollte sie früh beantragen. 2027 fallen vier der neun bundesweiten Feiertage aufs Wochenende, mehr geht in keinem Jahr. Wie die Feiertage in Ihrem Land liegen, zeigt der Rechner; den Urlaubsanspruch dazu ermittelt der Urlaubstage-Rechner.',
      },
    ],
    quellen: [
      { titel: 'Gesetzliche Feiertage der Bundesländer (Landesrecht)', hinweis: 'Feiertage sind überwiegend Ländersache: 9 bundesweite plus landesspezifische. Maßgeblich ist das jeweilige Landes-Feiertagsgesetz.' },
      { titel: 'Statistisches Bundesamt (Destatis) — Arbeitszeit und Erwerbstätigkeit', url: 'https://www.destatis.de', hinweis: 'Hintergrunddaten zu Arbeitstagen und Arbeitsvolumen.' },
      { titel: 'Methodik & Osterformel', hinweis: 'Arbeitstage = Wochentage der Arbeitswoche (Standard Mo–Fr) − gesetzliche Feiertage des gewählten Bundeslandes. Bewegliche Feiertage über die Spencer-Variante der Gaußschen Osterformel (gültig 1583–4099).' },
    ],
  },
  {
    slug: 'unterhaltsrechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Unterhaltsrechner',
    beschreibung: 'Kindesunterhalt nach Düsseldorfer Tabelle 2026 berechnen — mit Kindergeld-Verrechnung, Höherstufung und Elternunterhalt-Abschnitt.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Unterhaltsrechner 2026 — Düsseldorfer Tabelle',
    metaDescription: 'Kindesunterhalt nach Düsseldorfer Tabelle 2026 berechnen — mit Kindergeld-Verrechnung, Höherstufung und Elternunterhalt-Abschnitt 2026.',
    keywords: ['unterhaltsrechner', 'kindesunterhalt berechnen', 'düsseldorfer tabelle 2026', 'unterhalt 2026', 'elternunterhalt 2026', 'selbstbehalt unterhalt', 'kindergeld verrechnung', 'höherstufung unterhalt'],
    icon: '⚖️',
    // W187: vorher „= 513 € Zahlbetrag“ — aufgerundet wird nur der Tabellenbetrag (§ 1612a Abs. 2 S. 2 BGB), DT 2026: 512,50 €.
    beispiel: 'Bereinigtes Netto 3.000 €, 1 Kind (8 Jahre), Kindergeld hälftig: Einkommensgruppe 4 → Tabellenbetrag 642 € − 129,50 € Kindergeld = 512,50 € Zahlbetrag/Monat.',
    faq: [
      { frage: 'Wie viel Kindesunterhalt muss ich 2026 zahlen?', antwort: 'Die Höhe richtet sich nach dem bereinigten Nettoeinkommen und dem Alter des Kindes. Bei einem bereinigten Netto von 3.000 € und einem 8-jährigen Kind ergibt sich nach Düsseldorfer Tabelle 2026 Einkommensgruppe 4 ein Tabellenbetrag von 642 € — minus 129,50 € hälftiges Kindergeld = 512,50 € Zahlbetrag. Unser Rechner zeigt den genauen Wert für Ihre Situation.' }, // W187: vorher 513 €
      { frage: 'Was ist die Düsseldorfer Tabelle?', antwort: 'Die Düsseldorfer Tabelle ist eine Leitlinie zur Berechnung des Kindesunterhalts in Deutschland, herausgegeben vom OLG Düsseldorf. Sie enthält Einkommensgruppen und Altersstufen und wird jährlich an die Entwicklung des Mindestbedarfs angepasst. Gerichte orientieren sich bundesweit an dieser Tabelle.' },
      { frage: 'Wird das Kindergeld auf den Unterhalt angerechnet?', antwort: 'Ja. Bei minderjährigen Kindern wird das hälftige Kindergeld (129,50 € in 2026) vom Tabellenbetrag abgezogen, da beide Elternteile das Kind versorgen. Bei volljährigen Kindern wird das volle Kindergeld (259 € in 2026) angerechnet, weil es als Einkommen des Kindes gewertet wird.' },
      { frage: 'Was ist der Selbstbehalt beim Unterhalt?', antwort: 'Der Selbstbehalt ist der Mindestbetrag, der dem Unterhaltspflichtigen zum Leben bleiben muss. 2026 beträgt er 1.450 € monatlich für Erwerbstätige (nicht erwerbstätig: 1.200 €). Er enthält einen Wohnkostenanteil von 520 €. Liegt das Einkommen nach Unterhalt unter dem Selbstbehalt, liegt ein Mangelfall vor.' },
      { frage: 'Was passiert im Mangelfall?', antwort: 'Reicht das Einkommen nach Abzug des Selbstbehalts nicht für den vollen Unterhalt aller Kinder, werden die Zahlbeträge anteilig gekürzt (Quotelung). Jedes Kind erhält einen prozentualen Anteil am verfügbaren Betrag. Minderjährige und privilegiert volljährige Kinder gehen dabei nicht-privilegiert volljährigen Kindern im Rang vor (§ 1609 BGB).' },
      { frage: 'Wie lange muss ich Unterhalt für ein studierendes Kind zahlen?', antwort: 'Solange das Kind eine Erstausbildung oder ein Erststudium zielstrebig durchführt. Der Kindergeld-Anspruch endet mit dem 25. Geburtstag — bis dahin läuft in der Regel auch der Unterhaltsanspruch. Bei Bachelor + Master, Pflichtpraktika oder nachvollziehbaren Verzögerungen kann der Anspruch auch über 25 hinaus bestehen, dann allerdings ohne Kindergeld. Abgebrochene oder beliebig verlängerte Ausbildungen führen zum Wegfall des Anspruchs.' },
      { frage: 'Was bedeutet privilegiert volljährig?', antwort: 'Ein volljähriges Kind gilt als privilegiert (§ 1603 Abs. 2 BGB), wenn es unter 21 Jahre alt ist, unverheiratet ist, im Haushalt eines Elternteils lebt und sich in allgemeiner Schulausbildung befindet. Privilegiert Volljährige werden wie Minderjährige behandelt — es gilt der niedrigere Selbstbehalt von 1.450 € und sie haben Vorrang vor nicht-privilegiert volljährigen Kindern (§ 1609 BGB). Studierende und Auszubildende ab 21 sind nicht-privilegiert; hier gilt der höhere Selbstbehalt von 1.750 €.' },
      { frage: 'Wird die Ausbildungsvergütung meines Kindes auf den Unterhalt angerechnet?', antwort: 'Ja. Eigenes Einkommen des volljährigen Kindes (Ausbildungsvergütung, Nebenjob, BAföG) mindert den Unterhaltsanspruch. Vom Einkommen wird eine Pauschale von rund 100 € für ausbildungsbedingten Mehrbedarf abgezogen (Fahrtkosten, Arbeitsmittel); der Rest wird auf den Tabellenbetrag angerechnet. Beispiel: 500 € Ausbildungsvergütung → 400 € anrechenbar → Unterhaltsanspruch sinkt um 400 €.' },
      {
        frage: 'Muss ich für meine Eltern Unterhalt zahlen?',
        antwort: 'Seit dem Angehörigen-Entlastungsgesetz vom 10.12.2019 (§ 94 Abs. 1a SGB XII) gilt: Elternunterhalt wird erst ab einem Bruttojahreseinkommen von über 100.000 € pro Kind fällig. Liegt Ihr Einkommen darunter, übernimmt die Sozialhilfe die ungedeckten Pflege- oder Heimkosten Ihrer Eltern komplett. Über 100.000 € gilt nach dem BGH (XII ZB 6/24 v. 23.10.2024): Vom bereinigten Netto wird ein Selbstbehalt von 2.650 € abgezogen, vom Überschuss bleiben 70 % anrechnungsfrei, nur 30 % sind als Elternunterhalt zu zahlen. Beispiel: bereinigtes Netto 5.000 € → (5.000 − 2.650) × 30 % = 705 €/Monat. Die früher verbreitete Faustregel mit niedrigerem Selbstbehalt und höherer Anrechnungsquote ist damit überholt.',
      },
      {
        frage: 'Was gilt bei sehr hohem Einkommen?',
        antwort: 'Die Düsseldorfer Tabelle deckt das Nettoeinkommen bis 11.200 € ab. Liegt das bereinigte Nettoeinkommen darüber, gibt es nach § 1610 BGB keine schematische Fortschreibung der Tabelle: Stattdessen ist der konkrete Bedarf des Kindes individuell zu beziffern. Maßgeblich sind tatsächliche Lebensverhältnisse, Schul- und Freizeitkosten, Privatschule, Auslandsaufenthalte. Praxis: Detaillierte Aufstellung statt pauschalierter Quote.',
      },
      {
        frage: 'Wann ändert sich der Unterhalt durch einen Geburtstag?',
        antwort: 'Die Düsseldorfer Tabelle hat drei Altersstufen (0–5, 6–11, 12–17 Jahre). Beim Übergang in die nächste Stufe gilt nach § 1612a Abs. 3 BGB: Der höhere Unterhalt ist bereits für den ganzen Monat des Geburtstags zu zahlen — nicht erst ab dem Folgemonat. Beispiel: Wird das Kind am 20. März 12 Jahre alt, gilt der höhere Stufe-3-Betrag bereits für den gesamten März.',
      },
      {
        frage: 'Welche Wohnkosten stecken im Selbstbehalt?',
        antwort: 'Der notwendige Selbstbehalt nach DT 2026 (1.450 € erwerbstätig / 1.200 € nicht erwerbstätig gegenüber minderjährigen Kindern) enthält pauschal 390 € Kaltmiete plus 130 € Nebenkosten und Heizung — zusammen 520 € Wohnkosten. Wer höhere tatsächliche Wohnkosten nachweist, kann eine Erhöhung des Selbstbehalts geltend machen, soweit die Mehrkosten nicht durch günstigeren Wohnraum vermeidbar wären.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Kindesunterhalt nach der Düsseldorfer Tabelle 2026',
        html: `<p>Die <strong>Düsseldorfer Tabelle</strong> ist die bundesweite Leitlinie zur Bemessung des Kindesunterhalts. Das Oberlandesgericht Düsseldorf gibt sie in Abstimmung mit den anderen Oberlandesgerichten heraus und passt sie jährlich an. Aus dem <strong>bereinigten Nettoeinkommen</strong> des barunterhaltspflichtigen Elternteils und dem <strong>Alter des Kindes</strong> ergibt sich ein Tabellenbetrag, von dem das Kindergeld abgezogen wird — übrig bleibt der monatliche Zahlbetrag.</p><p>Dieser Rechner ermittelt den Zahlbetrag nach der Tabelle 2026, berücksichtigt die Kindergeld-Verrechnung, die Höher- und Herabstufung sowie den Mangelfall. Bei einer Trennung hängen viele Fragen zusammen — die Verfahrenskosten schätzt der <a href="/arbeit/scheidungskosten-rechner">Scheidungskosten-Rechner</a>. Der Kindesunterhalt selbst ist gesetzlich vorrangig: Er geht anderen Unterhaltsansprüchen im Rang vor. Maßgeblich ist immer die Tabelle des Jahres, in dem der Unterhalt geschuldet wird — für Zeiträume ab dem 1. Januar 2026 gilt die Fassung 2026 mit den angehobenen Mindestbedarfssätzen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Hauptbeispiel: 3.000 € Netto, ein Kind (8 Jahre)',
        schritte: [
          { label: 'Bereinigtes Nettoeinkommen', formel: 'pro Monat', ergebnis: '3.000 €' },
          { label: 'Einkommensgruppe', formel: 'bis 3.300 € = Gruppe 4', ergebnis: '115 %' },
          { label: 'Altersstufe (6–11 Jahre)', formel: 'Mindestbedarf', ergebnis: '558 €' },
          { label: 'Tabellenbetrag', formel: '⌈558 € × 1,15⌉', ergebnis: '642 €' },
          { label: 'Hälftiges Kindergeld', formel: '259 € ÷ 2', ergebnis: '129,50 €' },
          { label: 'Zahlbetrag', formel: '642 € − 129,50 €', ergebnis: '512,50 €' }, // W187: vorher 513 €
        ],
        fazit: 'Bei einem bereinigten Netto von 3.000 € fällt ein Unterhaltspflichtiger mit Standard-Annahme (zwei Berechtigte) in Einkommensgruppe 4 mit 115 % des Mindestbedarfs. Für ein achtjähriges Kind (Altersstufe 6–11, Mindestbedarf 558 €) ergibt das einen aufgerundeten Tabellenbetrag von 642 €. Davon wird das hälftige Kindergeld von 129,50 € abgezogen, weil der andere Elternteil das Kind betreut und ebenfalls die halbe Leistung erhält. Es bleibt ein Zahlbetrag von 512,50 € im Monat — aufgerundet wird nur der Tabellenbetrag, nicht der Zahlbetrag. Verdient der Pflichtige mehr, steigt die Gruppe und damit der Betrag; mit nur einem Kind kommt eine Höherstufung hinzu.',
      },
      {
        typ: 'tabelle',
        titel: 'Mindestbedarf nach Altersstufen 2026 (Gruppe 1 = 100 %)',
        kopf: ['Altersstufe', 'Alter', 'Mindestbedarf'],
        zeilen: [
          ['1. Stufe', '0–5 Jahre', '486 €'],
          ['2. Stufe', '6–11 Jahre', '558 €'],
          ['3. Stufe', '12–17 Jahre', '653 €'],
          ['4. Stufe', 'ab 18 Jahre', '698 €'],
        ],
        // W185: vorher „Sie beruhen auf der 7. Mindestunterhaltsverordnung vom 15.11.2024“ — die gibt es nicht
        // (MinUhV vom 03.12.2015, zuletzt geändert durch die Siebte Änderungsverordnung), und sie regelt nur die Stufen 1–3;
        // 698 € (ab 18) setzt die DT 2026 selbst fest (Anm. II: „für die 1., 2. und 3. Altersstufe“).
        fussnote: 'Diese Beträge sind die Richtsätze der Einkommensgruppe 1 (bis 2.100 € Netto, 100 %). Für die ersten drei Stufen entsprechen sie dem Mindestunterhalt nach § 1612a Abs. 1 BGB, den die Mindestunterhaltsverordnung in der Fassung der Siebten Änderungsverordnung (7. MUVÄndV) vom 15.11.2024 (BGBl. 2024 I Nr. 359) festlegt; den Betrag der vierten Stufe setzt die Düsseldorfer Tabelle selbst fest. Mit jeder höheren Einkommensgruppe steigt der Betrag prozentual. Beim Übergang in die nächste Altersstufe gilt der höhere Betrag nach § 1612a Abs. 3 BGB bereits für den ganzen Monat des Geburtstags, nicht erst ab dem Folgemonat. Der Betrag der vierten Stufe (ab 18) gilt für volljährige Kinder unabhängig vom genauen Alter.',
      },
      {
        typ: 'text',
        titel: 'Das bereinigte Nettoeinkommen — Grundlage der Berechnung',
        html: `<p>Ausgangspunkt ist nicht das reine Netto, sondern das <strong>bereinigte Nettoeinkommen</strong>. Davon werden zunächst <strong>berufsbedingte Aufwendungen</strong> abgezogen — pauschal 5 %, mindestens 50 € und höchstens 150 € im Monat. Hinzu kommen berücksichtigungsfähige <strong>Schulden</strong>, etwa Kredite aus der Ehezeit, und Beiträge zu einer zusätzlichen Altersvorsorge bis zu einer bestimmten Grenze. Bei Selbständigen wird der Durchschnitt der letzten drei Jahre angesetzt.</p><p>Je niedriger das bereinigte Netto, desto niedriger die Einkommensgruppe und damit der Unterhalt. Wichtig: Nicht jeder Posten ist abzugsfähig — neue Kredite nach der Trennung oder überhöhte Ausgaben erkennen Gerichte nicht ohne Weiteres an. Wer unsicher ist, welche Positionen zählen, sollte das bereinigte Netto sorgfältig ermitteln, denn schon kleine Abweichungen verschieben die Einkommensgruppe und damit den Zahlbetrag.</p>`,
      },
      {
        typ: 'tabelle',
        // W187: vorher Titel „Zahlbetrag-Beispiel“ (die Spalte zeigt Tabellenbeträge) und Zeilen
        // 6 | 3.900 € | 125 % | 698 €, 10 | 6.400 € | 145 % | 810 €, 15 | 11.200 € | 170 % | 949 €;
        // DT 2026: Gruppe 6 bis 4.100 € 128 %, Gruppe 11 bis 6.400 € 168 %, Gruppe 15 200 %.
        titel: 'Einkommensgruppen 2026 (Tabellenbetrag-Beispiel, Alter 6–11)',
        kopf: ['Gruppe', 'Netto bis', 'Prozent', 'Tabellenbetrag'],
        zeilen: [
          ['1', '2.100 €', '100 %', '558 €'],
          ['4', '3.300 €', '115 %', '642 €'],
          ['6', '4.100 €', '128 %', '715 €'],
          ['11', '6.400 €', '168 %', '938 €'],
          ['15', '11.200 €', '200 %', '1.116 €'],
        ],
        fussnote: 'Die Düsseldorfer Tabelle kennt 15 Einkommensgruppen von 100 % (bis 2.100 € Netto) bis 200 % (bis 11.200 €): bis Gruppe 5 in Schritten von 5 Prozentpunkten (120 %), ab Gruppe 6 in Schritten von 8 Prozentpunkten (128 %, 136 % … 200 %). Hier ist beispielhaft die Altersstufe 6–11 Jahre (Mindestbedarf 558 €) abgebildet; der Tabellenbetrag ist auf volle Euro aufgerundet. Vom Tabellenbetrag wird das Kindergeld noch abgezogen. Liegt das bereinigte Netto über 11.200 €, gibt es keine schematische Fortschreibung — dann wird der konkrete Bedarf des Kindes nach § 1610 BGB individuell ermittelt. Die Gruppen gehen von zwei Unterhaltsberechtigten aus.',
      },
      {
        typ: 'text',
        titel: 'Kindergeld-Verrechnung: hälftig oder voll?',
        html: `<p>Das Kindergeld ist im Tabellenbetrag <strong>nicht enthalten</strong> — es wird separat abgezogen. Bei <strong>minderjährigen Kindern</strong> wird nur die Hälfte des Kindergeldes (2026: 129,50 €) auf den Tabellenbetrag angerechnet. Der Grund: Beide Elternteile sind zum Unterhalt verpflichtet, der betreuende Elternteil leistet seinen Anteil durch die Erziehung und erhält dafür die andere Hälfte des Kindergeldes.</p><p>Bei <strong>volljährigen Kindern</strong> wird dagegen das volle Kindergeld (2026: 259 €) angerechnet, weil es ihnen dann unmittelbar zusteht und als Einkommen gilt. Das Kindergeld selbst wird nach § 32 EStG bis zum 25. Geburtstag gezahlt, solange das Kind in Erstausbildung oder Erststudium ist. Wie hoch der Kindergeldanspruch im Einzelfall ist, zeigt der <a href="/finanzen/kindergeld-rechner">Kindergeld-Rechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Barunterhalt und Betreuungsunterhalt',
        html: `<p>Das Unterhaltsrecht unterscheidet zwei Formen. Der Elternteil, bei dem das minderjährige Kind lebt, erfüllt seine Pflicht durch <strong>Betreuung</strong> — Pflege, Erziehung und Versorgung im Alltag. Der andere Elternteil schuldet den <strong>Barunterhalt</strong>, also die Geldzahlung nach der Düsseldorfer Tabelle. Beide Leistungen gelten als gleichwertig; deshalb wird auch nur das halbe Kindergeld auf den Barunterhalt angerechnet.</p><p>Lebt das Kind zu etwa gleichen Teilen bei beiden Eltern (<strong>Wechselmodell</strong>), verschiebt sich die Rechnung: Dann sind beide bar- und betreuungspflichtig, und der Unterhalt wird nach beiden Einkommen quotiert — ein Sonderfall, den dieser Rechner nicht abbildet. Im klassischen Residenzmodell, bei dem das Kind überwiegend bei einem Elternteil wohnt, gilt dagegen die einfache Tabellenrechnung.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Höher- und Herabstufung',
        text: 'Die Düsseldorfer Tabelle unterstellt, dass der Pflichtige zwei Personen Unterhalt schuldet. Weicht die Zahl der Unterhaltsberechtigten davon ab, wird die Einkommensgruppe angepasst. Bei nur einem Unterhaltsberechtigten erfolgt in der Regel eine Höherstufung um eine Gruppe, weil das Einkommen für weniger Personen reicht. Bei drei oder mehr Berechtigten wird um eine Gruppe herabgestuft. Diese Stufung wirkt direkt auf den Tabellenbetrag und damit auf den Zahlbetrag jedes Kindes. Der Rechner geht standardmäßig von zwei Berechtigten aus und bietet die Anpassung als Option an. Sie ist allerdings nur eine Regel des Einzelfalls — bei sehr hohem oder sehr niedrigem Einkommen kann das Gericht davon abweichen. Zu den Unterhaltsberechtigten zählen dabei nicht nur Kinder, sondern auch ein unterhaltsberechtigter Ehegatte, was die Stufung zusätzlich beeinflussen kann.',
      },
      {
        typ: 'text',
        titel: 'Selbstbehalt und Mangelfall',
        html: `<p>Dem Unterhaltspflichtigen muss ein <strong>Selbstbehalt</strong> als Existenzminimum bleiben. Gegenüber minderjährigen und privilegiert volljährigen Kindern beträgt er 2026 <strong>1.450 €</strong> für Erwerbstätige und 1.200 € für Nicht-Erwerbstätige; gegenüber nicht-privilegiert volljährigen Kindern gilt ein höherer Selbstbehalt von 1.750 €. Im Selbstbehalt sind rund 520 € Wohnkosten enthalten.</p><p>Reicht das Einkommen nach Abzug des Selbstbehalts nicht für den vollen Unterhalt aller Kinder, liegt ein <strong>Mangelfall</strong> vor: Die Zahlbeträge werden anteilig gekürzt. Dabei gilt die Rangfolge des § 1609 BGB — minderjährige und privilegiert volljährige Kinder gehen vor, nicht-privilegiert Volljährige kommen erst danach. Das pfändungsfreie Existenzminimum lässt sich grob mit dem <a href="/finanzen/pfaendungsrechner">Pfändungsrechner</a> einordnen; vermögensrechtliche Folgen der Trennung rechnet der <a href="/arbeit/zugewinnausgleich-rechner">Zugewinnausgleich-Rechner</a> durch.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Selbstbehalts-Stufen 2026',
        kopf: ['Gegenüber', 'Selbstbehalt', 'enthaltene Wohnkosten'],
        zeilen: [
          ['Minderjährige (erwerbstätig)', '1.450 €', '520 €'],
          ['Minderjährige (nicht erwerbstätig)', '1.200 €', '520 €'],
          ['Nicht-privilegiert Volljährige', '1.750 €', '650 €'],
          // W185: vorher Wohnkosten „—“; DT 2026 Anm. D.I: 2.650 € einschließlich 1.000 € Warmmiete.
          ['Elternunterhalt (pflichtiges Kind)', '2.650 €', '1.000 €'],
        ],
        fussnote: 'Der Selbstbehalt sichert das Existenzminimum des Pflichtigen. Gegenüber minderjährigen und privilegiert volljährigen Kindern ist er am niedrigsten, weil deren Unterhalt im Rang vorgeht; gegenüber nicht-privilegiert volljährigen Kindern liegt er höher. Für den Elternunterhalt — also Unterhalt erwachsener Kinder für ihre Eltern — gilt seit dem BGH-Beschluss XII ZB 6/24 ein Mindestselbstbehalt von 2.650 €. Wer höhere tatsächliche Wohnkosten nachweist, kann eine Anhebung des Selbstbehalts geltend machen, soweit günstigerer Wohnraum nicht zumutbar ist.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Unterhalt für volljährige Kinder',
        text: 'Mit der Volljährigkeit endet der Unterhaltsanspruch nicht. Solange das Kind eine Erstausbildung oder ein Erststudium zielstrebig betreibt, besteht er regelmäßig bis zum Abschluss, typischerweise bis etwa zum 25. Lebensjahr. Ab 18 sind beide Elternteile barunterhaltspflichtig, und das volle Kindergeld wird angerechnet. Lebt das Kind nicht mehr im Elternhaushalt, gilt häufig ein eigener Regelbedarf von rund 990 € im Monat. Eigene Einkünfte des Kindes — Ausbildungsvergütung, Nebenjob oder BAföG — mindern den Anspruch: Nach Abzug einer Pauschale von rund 100 € für ausbildungsbedingten Mehrbedarf wird der Rest auf den Bedarf angerechnet. Privilegiert volljährig (unter 21, im Elternhaushalt, allgemeine Schulausbildung) werden Kinder wie Minderjährige behandelt, alle übrigen rangieren nachrangig.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Elternunterhalt 2026: 2.650 € Selbstbehalt, 30 % Anrechnung',
        text: 'Müssen erwachsene Kinder für die Pflege- oder Heimkosten ihrer Eltern aufkommen? Seit dem Angehörigen-Entlastungsgesetz (§ 94 Abs. 1a SGB XII) erst dann, wenn ihr Bruttojahreseinkommen 100.000 € übersteigt — und zwar je Kind einzeln geprüft. Liegt es darunter, trägt der Sozialhilfeträger die ungedeckten Kosten ohne Rückgriff. Wird die Schwelle überschritten, gilt der vom Bundesgerichtshof bestätigte Maßstab (XII ZB 6/24 vom 23.10.2024): Vom bereinigten Nettoeinkommen wird ein Selbstbehalt von 2.650 € abgezogen, und vom übersteigenden Betrag bleiben dem Kind 70 % anrechnungsfrei — nur 30 % sind als Elternunterhalt zu zahlen. Beispiel: bereinigtes Netto 5.000 € → (5.000 − 2.650) × 30 % = 705 € im Monat. Die früher verbreitete Faustregel mit 2.000 € Selbstbehalt und 50 % Anrechnung ist damit überholt.',
      },
      {
        typ: 'checkliste',
        titel: 'Unterhalt richtig berechnen — Schritt für Schritt',
        punkte: [
          'Das bereinigte Nettoeinkommen sauber ermitteln (berufsbedingte Kosten, abzugsfähige Schulden, Altersvorsorge).',
          'Die Altersstufe des Kindes und die passende Einkommensgruppe bestimmen.',
          'Das Kindergeld richtig verrechnen — hälftig bei Minderjährigen, voll bei Volljährigen.',
          'Eine Höher- oder Herabstufung je nach Zahl der Unterhaltsberechtigten prüfen.',
          'Im Mangelfall die Quotelung und die Rangfolge nach § 1609 BGB beachten.',
          'Sonder- und Mehrbedarf (Kita, Nachhilfe, Klassenfahrt) separat geltend machen.',
          'Bei Streit die Beistandschaft des Jugendamts oder eine Fachanwältin für Familienrecht einschalten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Der Kindesunterhalt ergibt sich aus dem bereinigten Nettoeinkommen und dem Alter des Kindes nach der Düsseldorfer Tabelle 2026, abzüglich des Kindergeldes. Höher- und Herabstufung, Selbstbehalt und Mangelfall verschieben den Betrag im Einzelfall. Für den Elternunterhalt gilt seit dem BGH-Beschluss XII ZB 6/24 die 100.000-€-Schwelle, ein Selbstbehalt von 2.650 € und eine Anrechnung von nur 30 %. Dieser Rechner bildet Kindes- und Elternunterhalt nach der aktuellen Tabelle ab; Sonder- und Mehrbedarf sowie Einzelfälle bei sehr hohem Einkommen bleiben außen vor. Verbindlich sind ein Unterhaltstitel oder die gerichtliche Festsetzung — dieser Rechner liefert eine Orientierung und ersetzt keine Rechtsberatung. Wer den Unterhalt rechtssicher festhalten möchte, kann ihn beim Jugendamt kostenlos titulieren lassen; das spart im Streitfall ein gerichtliches Verfahren.',
      },
    ],
    quellen: [
      { titel: 'Düsseldorfer Tabelle 2026 – OLG Düsseldorf (gültig ab 01.01.2026)', url: 'https://www.olg-duesseldorf.nrw.de/infos/Duesseldorfer_Tabelle/' },
      { titel: 'BGB § 1612a – Mindestunterhalt minderjähriger Kinder', url: 'https://www.gesetze-im-internet.de/bgb/__1612a.html' },
      { titel: 'BGH XII ZB 6/24 v. 23.10.2024 – Selbstbehalt beim Elternunterhalt', url: 'https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2024/2024229.html' },
      { titel: 'SGB XII § 94 Abs. 1a – Angehörigen-Entlastungsgesetz (100.000-€-Grenze)', url: 'https://www.gesetze-im-internet.de/sgb_12/__94.html' },
    ],
  },
  {
    slug: 'elternzeit-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Elternzeit-Rechner',
    beschreibung: 'Elternzeit berechnen: Anspruch, Aufteilung zwischen Partnern, Fristen und Meldetermine.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Elternzeit-Rechner — Anspruch & Dauer',
    metaDescription: 'Elternzeit kostenlos berechnen: Anspruch bis zum 8. Geburtstag, Aufteilung zwischen Partnern, Anmeldefristen und Kündigungsschutz.',
    keywords: ['elternzeit rechner', 'elternzeit berechnen', 'elternzeit anmelden', 'elternzeit fristen', 'elternzeit dauer', 'elternzeit partnermonate', 'kündigungsschutz elternzeit', 'elternzeit aufteilen'],
    icon: '👶',
    beispiel: 'Kind geboren 15.01.2026 → Mutterschutz bis 12.03.2026 → Mutter nimmt 12 Monate Elternzeit ab 13.03.2026 → Anmeldung bis spätestens 22.01.2026 → Ende 12.03.2027, danach bleiben ihr noch 22 Monate und 2 Tage. Vater 2 Monate Elternzeit ab Geburt: möglich, Basiselterngeld gibt es aber nur für einen Monat parallel zur Mutter.',
    faq: [
      { frage: 'Wie lange kann ich Elternzeit nehmen?', antwort: 'Jeder Elternteil hat Anspruch auf bis zu 36 Monate Elternzeit pro Kind, nutzbar bis zum 8. Geburtstag des Kindes. Bei der Mutter zählt der Mutterschutz nach der Geburt mit: Nach acht Wochen bleiben ihr rund 34 Monate. Bis zu 24 Monate davon können zwischen dem 3. und 8. Geburtstag genommen werden, ohne Zustimmung des Arbeitgebers, sofern rechtzeitig angemeldet.' },
      // W185: vorher „Die Anmeldung muss schriftlich erfolgen“ ohne Ausnahme; § 16 Abs. 1 BEEG verlangt seit
      // 01.05.2025 (BEG IV) Textform – für Geburten ab 01.05.2025, sonst Schriftform (§ 28 BEEG) – und lässt bei dringenden Gründen eine kürzere Frist zu.
      { frage: 'Wann muss ich die Elternzeit anmelden?', antwort: 'Für Kinder, die ab dem 01.05.2025 geboren oder zur Adoption aufgenommen wurden, genügt die Textform, also auch eine E-Mail; für früher geborene Kinder bleibt es bei der Schriftform mit eigenhändiger Unterschrift (§ 28 BEEG). Die Fristen: 7 Wochen vor Beginn, wenn die Elternzeit in den ersten 3 Lebensjahren liegt; 13 Wochen vor Beginn, wenn sie zwischen dem 3. und 8. Geburtstag liegt. Bei dringenden Gründen ist ausnahmsweise eine angemessene kürzere Frist möglich (§ 16 Abs. 1 BEEG). In den ersten 3 Lebensjahren legen Sie sich mit der Anmeldung für 2 Jahre fest.' },
      { frage: 'Kann ich während der Elternzeit arbeiten?', antwort: 'Ja, erlaubt sind bis zu 32 Stunden pro Woche im Monatsdurchschnitt, bei Kindern, die vor dem 01.09.2021 geboren wurden, 30 Stunden. Für eine Stelle bei einem anderen Arbeitgeber oder eine selbständige Tätigkeit brauchen Sie die Zustimmung Ihres Arbeitgebers (§ 15 Abs. 4 BEEG). Einen klagbaren Anspruch auf Elternzeit-Teilzeit nach § 15 Abs. 6 und 7 BEEG haben Sie für 15–32 Stunden pro Woche und mindestens 2 Monate, wenn Ihr Arbeitgeber in der Regel mehr als 15 Arbeitnehmer hat und das Arbeitsverhältnis länger als 6 Monate besteht — der Arbeitgeber kann dann nur aus dringenden betrieblichen Gründen ablehnen.' },
      { frage: 'Wie wird der Mutterschutz auf die Elternzeit angerechnet?', antwort: 'Der Mutterschutz nach der Geburt zählt zu den 36 Monaten der Mutter (§ 15 Abs. 2 BEEG), und ihre Elternzeit beginnt frühestens danach. Nach 8 Wochen bleiben ihr höchstens 34 volle Monate, nach 12 Wochen (Früh- und Mehrlingsgeburt, auf Antrag bei Behinderung des Kindes) höchstens 33. Kam das Kind vor dem errechneten Termin, verlängern diese Tage den Mutterschutz. Beim Vater wird nichts abgezogen, seine Elternzeit kann direkt ab der Geburt beginnen.' },
      { frage: 'Habe ich während der Elternzeit Kündigungsschutz?', antwort: 'Ja, nach § 18 BEEG besteht ein besonderer Kündigungsschutz ab Anmeldung der Elternzeit (frühestens 8 Wochen vor Beginn, bei Elternzeit zwischen dem 3. und 8. Geburtstag frühestens 14 Wochen) bis zum Ende der Elternzeit. Eine Kündigung ist nur in absoluten Ausnahmefällen mit Zustimmung der zuständigen Landesbehörde zulässig — auch in der Probezeit und unabhängig von der Betriebsgröße.' },
      { frage: 'Was sind Partnermonate?', antwort: 'Für die vollen 14 Monate Basiselterngeld müssen beide Eltern mindestens 2 Monate Elterngeld beziehen, und in mindestens 2 Monaten muss das Einkommen eines Elternteils sinken, in der Regel durch Elternzeit (die sogenannten Partnermonate, § 4 BEEG). Bezieht nur ein Elternteil Elterngeld, sind es höchstens 12 Monate; Alleinerziehende können alle 14 Monate selbst nehmen. Bei Geburten ab dem 1. April 2024 können Eltern Basiselterngeld nur für höchstens einen Monat gleichzeitig beziehen, und nur in den ersten zwölf Lebensmonaten (Ausnahmen u. a. bei Früh- und Mehrlingsgeburten). Die Elternzeit selbst ist immer unbezahlt und kann länger dauern: Basiselterngeld gibt es längstens bis zum 14. Lebensmonat, ElterngeldPlus längstens bis zum 32.' },
      {
        frage: 'Wird mein Urlaub während der Elternzeit gekürzt?',
        antwort: 'Der Arbeitgeber darf den Erholungsurlaub für jeden vollen Kalendermonat Elternzeit um ein Zwölftel kürzen (§ 17 Abs. 1 BEEG). Es ist ein Wahlrecht, kein Automatismus: Er muss die Kürzung erklären, wofür nach dem Bundesarbeitsgericht auch eine stillschweigende Erklärung genügt (19.03.2019, 9 AZR 362/18). Tut er das nicht, bleibt der volle Urlaub bestehen. Angefangene Monate zählen nicht. Wer in der Elternzeit bei seinem Arbeitgeber in Teilzeit arbeitet, dem darf der Urlaub nicht gekürzt werden.',
      },
      {
        frage: 'Kann ich die Elternzeit in mehrere Abschnitte aufteilen?',
        antwort: 'Ja. § 16 Abs. 1 BEEG erlaubt die Aufteilung der Elternzeit in bis zu drei Zeitabschnitte je Elternteil. Liegt der dritte Abschnitt zwischen dem dritten und achten Geburtstag, kann der Arbeitgeber ihn innerhalb von acht Wochen aus dringenden betrieblichen Gründen ablehnen. Für eine Aufteilung in mehr als drei Abschnitte ist die Zustimmung des Arbeitgebers erforderlich.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist Elternzeit?',
        html: `<p>Die <strong>Elternzeit</strong> ist ein gesetzlich garantierter, unbezahlter Anspruch auf Freistellung von der Arbeit nach dem Bundeselterngeld- und Elternzeitgesetz (BEEG). Jeder Elternteil hat unabhängig vom anderen Anspruch auf <strong>bis zu 36 Monate</strong> pro Kind bis zum 8. Geburtstag, wobei bis zu 24 Monate auf die Zeit zwischen dem 3. und 8. Geburtstag übertragbar sind. Bei der Mutter zählt der Mutterschutz nach der Geburt zu den 36 Monaten. Wichtig ist die Abgrenzung: Elternzeit ist die <strong>Freistellung</strong>, das <strong>Elterngeld</strong> ist die Geldleistung — beides wird getrennt beantragt.</p><p>Dieser Rechner ermittelt Fristen und Zeiträume rund um die Elternzeit: Anmeldetermin, Beginn nach dem Mutterschutz, Ende und Kündigungsschutz. Wie viel Geld Ihnen zusteht, zeigt dagegen der <a href="/finanzen/elterngeld-rechner">Elterngeld-Rechner</a>. Anspruch auf Elternzeit haben Arbeitnehmer, Auszubildende, Teilzeit- und Minijobber sowie Adoptiv- und Pflegeeltern — Selbständige nicht, weil es keinen Arbeitgeber gibt, von dem freizustellen wäre. Voraussetzung ist außerdem, dass Sie mit dem Kind in einem Haushalt leben und es selbst betreuen und erziehen; eine Mindestbeschäftigungsdauer beim Arbeitgeber gibt es für die Elternzeit dagegen nicht.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Wer hat Anspruch auf Elternzeit?',
        punkte: [
          'Arbeitnehmer, Auszubildende, Teilzeitbeschäftigte und Minijobber — unabhängig von der Betriebsgröße.',
          'Adoptiv- und Pflegeeltern sowie Eltern, die ein Kind in Vollzeitpflege aufnehmen.',
          'Jeder Elternteil hat einen eigenen Anspruch, unabhängig vom anderen.',
          'Bis zu 36 Monate pro Elternteil und Kind, längstens bis zum 8. Geburtstag — bei der Mutter einschließlich des Mutterschutzes nach der Geburt.',
          'Bis zu 24 Monate sind auf die Zeit zwischen 3. und 8. Geburtstag übertragbar.',
          'Selbständige haben keinen Elternzeit-Anspruch, können aber Elterngeld beziehen.',
          'Auch Großeltern können in engen Ausnahmefällen (§ 15 Abs. 1a BEEG) Elternzeit nehmen.',
        ],
      },
      {
        typ: 'text',
        titel: 'Dauer und Aufteilung der Elternzeit',
        html: `<p>Die bis zu 36 Monate lassen sich flexibel verteilen. Jeder Elternteil darf seine Elternzeit in <strong>bis zu drei Abschnitten</strong> nehmen (§ 16 Abs. 1 BEEG); einen dritten Abschnitt kann der Arbeitgeber nur aus dringenden betrieblichen Gründen ablehnen, wenn er zwischen dem 3. und 8. Geburtstag liegt. Beide Elternteile können die Elternzeit <strong>gleichzeitig, nacheinander oder abwechselnd</strong> nehmen — das eröffnet viele Modelle.</p><p>Ein verbreitetes Muster: Die Mutter nimmt das erste Jahr, der Vater zwei Monate — Elternzeit dürfen beide gleichzeitig nehmen, Basiselterngeld gibt es aber nur für einen Monat parallel, der andere Partnermonat liegt deshalb meist im Anschluss. Wann genau die Elternzeit starten kann, hängt am Geburtstermin und am Mutterschutz; den voraussichtlichen Termin schätzt der <a href="/gesundheit/geburtstermin-rechner">Geburtstermin-Rechner</a>. Wer früh plant, kann Abschnitte und Partnermonate so legen, dass Freistellung und Elterngeld optimal zusammenpassen. Auch ein Wechsel zwischen den Eltern mitten im Jahr ist möglich — wichtig ist nur, dass die Übergänge lückenlos angemeldet sind, damit weder Freistellung noch Kündigungsschutz unterbrochen werden.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Beispiel-Fristenkette: Geburt am 15.01.2026',
        text: 'An einem konkreten Fall wird die Mechanik deutlich. Das Kind kommt am 15. Januar 2026 zur Welt. Der Mutterschutz dauert acht Wochen nach der Geburt, also bis zum 12. März 2026 — die Elternzeit der Mutter kann frühestens am 13. März 2026 beginnen. Nimmt sie zwölf Monate, endet ihre Elternzeit am 12. März 2027. Von ihren 36 Monaten bleiben dann noch 22 Monate und 2 Tage, weil der Mutterschutz mitzählt. Die Anmeldung beim Arbeitgeber muss sieben Wochen vor Beginn vorliegen, hier also spätestens am 22. Januar 2026. Der Vater kann seine Elternzeit dagegen bereits ab der Geburt nehmen, auch gleichzeitig mit der Mutter. Beim Elterngeld gilt aber: Für Geburten ab dem 1. April 2024 gibt es Basiselterngeld nur für höchstens einen Monat gleichzeitig, und die Mutterschutz-Monate zählen als Basiselterngeld-Monate der Mutter. Zwei Monate parallel direkt nach der Geburt sichern die 14 Monate Elterngeld deshalb nicht — den zweiten Partnermonat legt man etwa in den 13. oder 14. Lebensmonat. Bei einer Früh- oder Mehrlingsgeburt dauert der Mutterschutz zwölf Wochen, die Elternzeit der Mutter beginnt entsprechend später. Kommt das Kind nach dem errechneten Termin, verschieben sich Mutterschutz-Ende und Elternzeit-Beginn mit. Kommt es vorher, werden die ausgefallenen Tage hinten angehängt; das Ende bleibt dann dasselbe wie bei einer Geburt am Termin.',
      },
      {
        typ: 'checkliste',
        titel: 'Elternzeit richtig anmelden',
        // W185: vorher „Schriftlich … eine E-Mail genügt der Form nicht, es braucht eine eigenhändige Unterschrift“
        // (bis 30.04.2025 richtig); seit 01.05.2025 Textform nach § 16 Abs. 1 BEEG.
        punkte: [
          'Form beachten: Für Kinder, die ab dem 01.05.2025 geboren wurden, genügt die Textform (z. B. eine E-Mail, § 16 Abs. 1 BEEG); für früher geborene Kinder bleibt die Schriftform mit eigenhändiger Unterschrift (§ 28 BEEG).',
          'Die Frist von sieben Wochen vor Beginn in den ersten drei Lebensjahren einhalten.',
          'Die Frist von 13 Wochen vor Beginn für Elternzeit zwischen dem 3. und 8. Geburtstag beachten.',
          'In den ersten drei Lebensjahren verbindlich festlegen, für welche Zeiten innerhalb von zwei Jahren Elternzeit genommen wird.',
          'Bedenken: Diese Festlegung bindet. Eine Änderung braucht in der Regel die Zustimmung des Arbeitgebers; bei der Geburt eines weiteren Kindes oder in einem Härtefall kann er ein früheres Ende nur aus dringenden betrieblichen Gründen ablehnen (§ 16 Abs. 3 BEEG).',
          'Eine Empfangsbestätigung oder den Zugangsnachweis der Anmeldung aufbewahren.',
          'Das Elterngeld separat und rechtzeitig beantragen (Rückwirkung nur drei Monate).',
        ],
      },
      {
        typ: 'text',
        titel: 'Mutterschutz und Elternzeit der Mutter',
        html: `<p>Bei der Mutter greifen zwei Schutzzeiten ineinander. Direkt nach der Geburt gilt der <strong>Mutterschutz</strong> von acht Wochen, bei Früh- und Mehrlingsgeburten und auf Antrag bei einer Behinderung des Kindes von zwölf Wochen (§ 3 Abs. 2 MuSchG). Die Elternzeit der Mutter kann <strong>frühestens nach Ende des Mutterschutzes</strong> beginnen, und der Mutterschutz nach der Geburt zählt zu ihren 36 Monaten (§ 15 Abs. 2 BEEG). In der Mutterschutzfrist erhält sie Mutterschaftsgeld plus Arbeitgeberzuschuss, nicht Elterngeld.</p><p>Für den <strong>Vater</strong> gibt es keine solche Frist — er kann seine Elternzeit bereits ab dem Tag der Geburt nehmen. Wann der Mutterschutz endet und wie sich die Fristen verschieben, rechnet der <a href="/arbeit/mutterschutz-rechner">Mutterschutz-Rechner</a> aus. Wer beides zusammen plant, vermeidet Lücken und nutzt die Partnermonate optimal. Der Tag der Geburt selbst zählt dabei nicht zur Frist mit — die acht Wochen Mutterschutz beginnen am Tag nach der Entbindung.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Partnermonate für die vollen 14 Monate Elterngeld',
        text: 'Elternzeit und Elterngeld sind getrennt, hängen aber zusammen. Für die vollen 14 Monate Basiselterngeld müssen beide Eltern mindestens zwei Monate Elterngeld beziehen, und in mindestens zwei Monaten muss das Einkommen eines Elternteils sinken — das sind die sogenannten Partnermonate (§ 4 Abs. 3 und 4 BEEG). Bei der Mutter zählen die Monate mit Mutterschaftsgeld mit. Bezieht nur ein Elternteil Elterngeld, gibt es höchstens zwölf Monate. Für Geburten ab dem 1. April 2024 darf Basiselterngeld nur noch für höchstens einen Monat gleichzeitig bezogen werden, und nur in den ersten zwölf Lebensmonaten (Ausnahmen u. a. bei Früh- und Mehrlingsgeburten). Die Elternzeit selbst ist unbezahlt und darf länger laufen als der Elterngeld-Bezug; Freistellung und Kündigungsschutz bleiben dabei bestehen. Alleinerziehende können die vollen 14 Monate auch allein ausschöpfen (§ 4c BEEG). Wie hoch das Elterngeld im Einzelfall ausfällt und welche Variante (Basis, Plus, Partnerschaftsbonus) sich lohnt, gehört in die separate Elterngeld-Planung. Eltern sollten die Partnermonate früh festlegen, weil es Basiselterngeld nur bis zum 14. Lebensmonat gibt.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kündigungsschutz nach § 18 BEEG',
        text: 'Während der Elternzeit gilt ein besonderer Kündigungsschutz. Er beginnt mit der Anmeldung, frühestens jedoch acht Wochen vor dem Beginn der Elternzeit (zwischen dem 3. und 8. Geburtstag frühestens 14 Wochen), und endet mit deren Ablauf (§ 18 BEEG). In dieser Zeit darf der Arbeitgeber nur in absoluten Ausnahmefällen kündigen — etwa bei einer Betriebsstilllegung — und auch dann nur mit Zustimmung der zuständigen obersten Landesbehörde. Der Schutz gilt unabhängig von der Betriebsgröße und sogar während der Probezeit. Nach dem Ende der Elternzeit gilt der Arbeitsvertrag weiter, mit der Arbeitszeit von vorher (§ 15 Abs. 5 BEEG). Ein Recht auf genau denselben Arbeitsplatz gibt es nicht: Der Arbeitgeber darf im Rahmen des Vertrags eine andere, gleichwertige Stelle zuweisen. Wer selbst zum Ende der Elternzeit kündigen will, muss eine Frist von drei Monaten einhalten (§ 19 BEEG); zu einem anderen Zeitpunkt gilt die normale Kündigungsfrist.',
      },
      {
        typ: 'text',
        titel: 'Teilzeit während der Elternzeit',
        html: `<p>Elternzeit bedeutet nicht zwingend null Arbeit: Erlaubt sind <strong>bis zu 32 Wochenstunden</strong> im Monatsdurchschnitt. Für eine Stelle bei einem anderen Arbeitgeber oder eine selbständige Tätigkeit brauchen Sie die Zustimmung Ihres Arbeitgebers (§ 15 Abs. 4 BEEG). Für Kinder, die vor dem 1. September 2021 geboren wurden, liegt die Grenze bei 30 Stunden. Diese Teilzeit verlängert die Elternzeit nicht, erhält aber Einkommen und Kündigungsschutz.</p><p>Davon zu unterscheiden ist der <strong>klagbare Anspruch</strong> auf Teilzeit (§ 15 Abs. 6 und 7 BEEG): Er besteht für 15 bis 32 Stunden und mindestens zwei Monate, wenn der Arbeitgeber in der Regel mehr als 15 Arbeitnehmer hat und das Arbeitsverhältnis länger als sechs Monate besteht. Hier kann der Arbeitgeber nur aus dringenden betrieblichen Gründen ablehnen. Wie sich das reduzierte Gehalt darstellt, rechnet der <a href="/arbeit/teilzeit-rechner">Teilzeit-Rechner</a> aus.</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Stolperfallen bei der Planung',
        // W185: vorher „weil die Frist nicht verkürzbar ist“ — § 16 Abs. 1 Satz 3 BEEG lässt bei dringenden Gründen eine kürzere Frist zu.
        html: `<p>Ein paar Fehler tauchen immer wieder auf. Der häufigste ist die <strong>versäumte Anmeldefrist</strong>: Wer die sieben Wochen verpasst, verschiebt den Beginn der Elternzeit in der Regel entsprechend nach hinten; eine kürzere Frist ist nur ausnahmsweise bei dringenden Gründen möglich (§ 16 Abs. 1 BEEG). Ebenso heikel ist eine <strong>zu starre Festlegung</strong> für zwei Jahre — sie bindet, und spätere Wünsche brauchen in der Regel die Zustimmung des Arbeitgebers.</p><p>Unterschätzt wird oft, dass <strong>Elternzeit und Elterngeld unterschiedliche Fristen und Logiken</strong> haben: Die Elternzeit meldet man beim Arbeitgeber an, das Elterngeld beantragt man bei der Elterngeldstelle, und beim Geld zählen Lebensmonate des Kindes, nicht Kalendermonate. Auch der <strong>zweite Elternteil</strong> sollte früh einsteigen, weil sich Partnermonate sonst kaum noch unterbringen lassen. Wer hier sauber plant, verschenkt weder Freistellung noch Geld.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Urlaubsanspruch in der Elternzeit',
        text: 'Auch in der Elternzeit entsteht Urlaub. Der Arbeitgeber darf ihn aber für jeden vollen Kalendermonat der Elternzeit um ein Zwölftel kürzen (§ 17 Abs. 1 BEEG). Wichtig: Das ist ein Wahlrecht, das er ausüben muss — tut er das nicht, bleibt der volle Urlaubsanspruch bestehen. Wer also vor der Elternzeit noch nicht genommenen Urlaub hat, verliert ihn nicht: Resturlaub aus der Zeit vor der Elternzeit wird nach § 17 Abs. 2 BEEG auf das laufende oder das nächste Urlaubsjahr nach der Elternzeit übertragen. Wer in der Elternzeit beim eigenen Arbeitgeber in Teilzeit arbeitet, dem darf der Urlaub nicht gekürzt werden. Klären Sie die Urlaubsfrage am besten schon bei der Anmeldung der Elternzeit mit.',
      },
      {
        typ: 'checkliste',
        titel: 'Elternzeit planen — Schritt für Schritt',
        // W185: vorher „schriftlich … anmelden“; Textform für Geburten ab 01.05.2025 (§ 16 Abs. 1, § 28 BEEG).
        punkte: [
          'Den voraussichtlichen Geburtstermin und das Ende des Mutterschutzes ermitteln.',
          'Die Aufteilung mit dem Partner abstimmen — gleichzeitig, nacheinander oder abwechselnd.',
          'Mindestens zwei Partnermonate einplanen, um die vollen 14 Monate Elterngeld zu sichern — Basiselterngeld höchstens einen Monat gleichzeitig mit dem anderen Elternteil.',
          'Die Elternzeit fristgerecht beim Arbeitgeber anmelden — in Textform (z. B. per E-Mail) bei Geburt ab 01.05.2025, sonst schriftlich mit Unterschrift.',
          'Die Zeiten für die nächsten zwei Jahre verbindlich festlegen.',
          'Das Elterngeld separat beantragen (Rückwirkung nur drei Monate).',
          'Mit dem Arbeitgeber klären, ob der Jahresurlaub gekürzt wird (§ 17 BEEG).',
          'Eine mögliche Teilzeit und die Rückkehr nach der Elternzeit frühzeitig klären.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Die Elternzeit gibt jedem Elternteil bis zu 36 Monate unbezahlte Freistellung pro Kind, längstens bis zum 8. Geburtstag und bei der Mutter einschließlich des Mutterschutzes nach der Geburt. Dazu kommen ein besonderer Kündigungsschutz und die Rückkehr zur früheren Arbeitszeit. Entscheidend sind die Fristen — sieben beziehungsweise 13 Wochen Anmeldung — und die Partnermonate, die über die vollen 14 Monate Elterngeld bestimmen. Bei der Mutter beginnt die Elternzeit erst nach dem Mutterschutz, beim Vater schon ab der Geburt. Dieser Rechner bildet die zeitliche Seite ab; die Geldhöhe ermittelt der Elterngeld-Rechner. Er liefert eine Orientierung und ersetzt keine Rechtsberatung — bei Streit über Anmeldung, Teilzeit oder Kündigungsschutz hilft eine Fachanwältin oder ein Fachanwalt für Arbeitsrecht weiter. Wer rechtzeitig anmeldet, die Partnermonate einplant und Elternzeit wie Elterngeld zusammen denkt, holt das Maximum an Zeit mit dem Kind und finanzieller Absicherung heraus.',
      },
    ],
    quellen: [
      { titel: 'BEEG § 15 – Anspruch auf Elternzeit', url: 'https://www.gesetze-im-internet.de/beeg/__15.html' },
      { titel: 'BEEG § 16 – Inanspruchnahme & Anmeldefristen der Elternzeit', url: 'https://www.gesetze-im-internet.de/beeg/__16.html' },
      { titel: 'BEEG § 17 – Urlaub', url: 'https://www.gesetze-im-internet.de/beeg/__17.html' },
      { titel: 'BEEG § 18 – Kündigungsschutz während der Elternzeit', url: 'https://www.gesetze-im-internet.de/beeg/__18.html' },
      { titel: 'BEEG § 19 – Kündigung zum Ende der Elternzeit', url: 'https://www.gesetze-im-internet.de/beeg/__19.html' },
      { titel: 'BEEG § 4 – Bezugsdauer des Elterngeldes, Partnermonate', url: 'https://www.gesetze-im-internet.de/beeg/__4.html' },
      { titel: 'BMFSFJ – Elternzeit (Familienportal des Bundes)', url: 'https://familienportal.de/familienportal/familienleistungen/elternzeit' },
    ],
  },
  {
    slug: 'ehegattenunterhalt-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Ehegattenunterhalt-Rechner',
    beschreibung: 'Ehegattenunterhalt berechnen: Trennungsunterhalt und nachehelicher Unterhalt nach der 3/7-Methode mit Selbstbehalt-Check.',
    kategorie: 'Arbeit & Recht',
    kategorieSlug: 'arbeit',
    metaTitle: 'Ehegattenunterhalt-Rechner — 3/7-Methode',
    metaDescription: 'Ehegattenunterhalt berechnen: Trennungsunterhalt und nachehelicher Unterhalt nach der 3/7-Methode mit Selbstbehalt.',
    keywords: ['ehegattenunterhalt', 'trennungsunterhalt berechnen', 'nachehelicher unterhalt', '3/7 methode', 'selbstbehalt ehegatte', 'differenzmethode unterhalt', 'unterhalt scheidung'],
    icon: '⚖️',
    beispiel: 'P1 verdient 3.500 €, P2 verdient 1.200 €. Differenz = 2.300 €. Unterhalt = 2.300 × 3/7 ≈ 986 €/Monat. P1 behält 2.514 €, deutlich über Selbstbehalt.',
    faq: [
      {
        frage: 'Was ist der Unterschied zwischen Trennungs- und nachehelichem Unterhalt?',
        antwort: 'Trennungsunterhalt wird vom Tag der Trennung bis zur rechtskräftigen Scheidung gezahlt und basiert auf § 1361 BGB. Er setzt keinen besonderen Grund voraus — der eheliche Lebensstandard soll gewahrt bleiben. Nachehelicher Unterhalt beginnt mit der rechtskräftigen Scheidung und ist nur in gesetzlich geregelten Fällen geschuldet (Betreuung, Alter, Krankheit, Erwerbslosigkeit, Aufstockung, Ausbildung). Der Grundsatz ist hier die Eigenverantwortung — nachehelicher Unterhalt ist die Ausnahme.',
      },
      {
        frage: 'Wie hoch ist der Selbstbehalt bei Ehegattenunterhalt?',
        antwort: 'Der Selbstbehalt gegenüber Ehegatten richtet sich nach der Düsseldorfer Tabelle 2026 nach der Erwerbstätigkeit des Pflichtigen, nicht nach der Trennungsphase: 1.600 € wenn er erwerbstätig ist, 1.475 € wenn er nicht erwerbstätig ist (z. B. Rentner, Erwerbslose). Diese Differenzierung gilt für Trennungsunterhalt und nachehelichen Unterhalt gleichermaßen. In den Beträgen sind Miete, Nebenkosten und allgemeine Lebenshaltungskosten enthalten. Der Selbstbehalt darf auch bei hohem Unterhaltsanspruch des Partners nicht unterschritten werden — gegebenenfalls wird der Unterhalt gekappt.',
      },
      {
        frage: 'Was bedeutet die 3/7-Methode?',
        antwort: 'Die 3/7-Methode (auch Differenzmethode) ist die gängige Formel zur Berechnung des Ehegattenunterhalts. Der Unterhalt beträgt 3/7 (≈ 42,86 %) der Differenz zwischen den bereinigten Nettoeinkommen beider Ehegatten. Dahinter steht die Überlegung: Der Erwerbstätige darf 1/7 seines Einkommens als Bonus behalten, die restlichen 6/7 werden hälftig aufgeteilt. So erhält jeder Partner wirtschaftlich etwa das gleiche Niveau — mit leichtem Vorteil für den Erwerbstätigen.',
      },
      {
        frage: 'Wird Kindesunterhalt vom Ehegattenunterhalt abgezogen?',
        antwort: 'Ja. Kindesunterhalt hat absoluten Vorrang vor Ehegattenunterhalt (§ 1609 BGB). Er wird vom bereinigten Nettoeinkommen des Unterhaltspflichtigen abgezogen, bevor die 3/7-Berechnung erfolgt. Das reduziert die Bemessungsgrundlage und damit auch den Ehegattenunterhalt spürbar. Unser Rechner berücksichtigt dies automatisch: Entweder ist der Kindesunterhalt bereits im angegebenen Netto abgezogen oder er wird separat eingegeben.',
      },
      {
        frage: 'Wie lange muss Ehegattenunterhalt gezahlt werden?',
        antwort: 'Trennungsunterhalt wird bis zur Rechtskraft der Scheidung gezahlt — das dauert nach dem Trennungsjahr typischerweise weitere 6 bis 12 Monate. Nachehelicher Unterhalt kann theoretisch lebenslang geschuldet sein, wird aber nach § 1578b BGB oft zeitlich begrenzt. Bei kurzen Ehen ohne gemeinsame Kinder sind ein bis drei Jahre üblich; bei langen Ehen mit Kinderbetreuung kann er deutlich länger laufen. Die Gerichte entscheiden im Einzelfall.',
      },
      {
        frage: 'Kann ich auf Trennungsunterhalt verzichten?',
        antwort: 'Nein — ein Verzicht auf Trennungsunterhalt im Voraus (z. B. im Ehevertrag) ist nach § 1614 BGB unwirksam. Anders beim nachehelichen Unterhalt: Hier kann in einem notariellen Ehevertrag oder einer Scheidungsfolgenvereinbarung wirksam verzichtet werden — allerdings prüfen Gerichte solche Verzichte auf Sittenwidrigkeit, besonders wenn ein Partner wirtschaftlich benachteiligt wird. Im Streitfall sollte ein Fachanwalt für Familienrecht hinzugezogen werden.',
      },
      {
        frage: 'Gilt die 3/7-Methode bundesweit?',
        antwort: 'Nein. Die OLG-Bezirke Bamberg, Karlsruhe, München, Nürnberg, Stuttgart und Zweibrücken wenden in ihren Süddeutschen Leitlinien einen Quotienten von 45 % statt 3/7 (≈ 42,86 %) an. Die Differenz ist klein, aber bei höheren Einkommen spürbar — bei 2.300 € Differenz sind es 1.035 € statt 986 €/Monat. Unser Rechner verwendet die bundesweit gebräuchliche 3/7-Methode; für süddeutsche Verfahren ist das Ergebnis um etwa 5 % zu erhöhen oder beim Anwalt mit der lokalen 45-%-Quote nachrechnen zu lassen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Ehegattenunterhalt: Trennungs- und nachehelicher Unterhalt',
        html: `<p>Nach einer Trennung stellt sich die Frage, wer wem Unterhalt schuldet. Das Familienrecht trennt zwei Phasen: den <strong>Trennungsunterhalt</strong> (§ 1361 BGB) vom Tag der Trennung bis zur rechtskräftigen Scheidung und den <strong>nachehelichen Unterhalt</strong> (§§ 1569 ff. BGB) ab der Scheidung. Beide folgen unterschiedlichen Voraussetzungen, werden in der Praxis aber meist mit derselben Formel berechnet — der <strong>3/7-Differenzmethode</strong>.</p><p>Dieser Rechner ermittelt den Unterhalt nach der 3/7- oder der süddeutschen 45-%-Quote, zieht vorrangigen Kindesunterhalt ab und prüft den Selbstbehalt. Bei einer Trennung hängen mehrere Posten zusammen: Die Verfahrenskosten schätzt der <a href="/arbeit/scheidungskosten-rechner">Scheidungskosten-Rechner</a>, wirtschaftliche Folgen wie eine <a href="/arbeit/abfindungsrechner">Abfindung</a> gehören in die Gesamtplanung. Der Ehegattenunterhalt ist dabei gegenüber dem Kindesunterhalt nachrangig. Anders als der Kindesunterhalt folgt er keiner festen Tabelle, sondern ergibt sich aus der Differenz der beiderseitigen Einkommen — der wirtschaftlich stärkere Partner gleicht einen Teil des Gefälles aus.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Grundfall ohne Kind: 3/7 der Einkommensdifferenz',
        schritte: [
          { label: 'Bereinigtes Netto Partner 1', formel: 'Besserverdiener', ergebnis: '3.500 €' },
          { label: 'Bereinigtes Netto Partner 2', formel: '—', ergebnis: '1.200 €' },
          { label: 'Einkommensdifferenz', formel: '3.500 € − 1.200 €', ergebnis: '2.300 €' },
          { label: 'Unterhalt (3/7)', formel: '2.300 € × 3/7', ergebnis: '≈ 986 €' },
          { label: 'Partner 1 behält', formel: '3.500 € − 986 €', ergebnis: '2.514 €' },
          { label: 'Partner 2 hat dann', formel: '1.200 € + 986 €', ergebnis: '2.186 €' },
        ],
        fazit: 'Die Differenzmethode gleicht die Einkommen an, ohne sie ganz zu egalisieren. Aus der Differenz von 2.300 € fließen 3/7 — rund 986 € — an den wirtschaftlich schwächeren Partner. Danach hat Partner 1 noch 2.514 €, Partner 2 kommt auf 2.186 €; der Besserverdiener behält also einen leichten Vorsprung. Der Selbstbehalt von 1.600 € wird hier deutlich überschritten, eine Kappung greift nicht. Wären Kinder zu versorgen, würde deren Unterhalt vorab abgezogen und der Ehegattenunterhalt entsprechend niedriger ausfallen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Warum 3/7 und nicht die Hälfte?',
        text: 'Die 3/7-Quote wirkt auf den ersten Blick willkürlich, hat aber eine klare Logik. Dem erwerbstätigen Partner steht ein Erwerbstätigenbonus von einem Siebtel seines Einkommens zu — als Anreiz, weiter zu arbeiten. Die verbleibenden sechs Siebtel der Differenz werden hälftig geteilt, also je drei Siebtel. Im Ergebnis fließen 3/7 der Einkommensdifferenz an den anderen Partner, während der Besserverdiener etwas mehr behält. Stammt das Einkommen dagegen nicht aus Erwerbstätigkeit, sondern aus Renten, Mieteinnahmen oder Kapitalerträgen, entfällt der Bonus: Solche Nicht-Erwerbseinkünfte werden nicht nach 3/7, sondern hälftig zu je 50 % geteilt. Der Rechner verwendet standardmäßig die 3/7-Quote für Erwerbseinkommen. Hat ein Paar sowohl Arbeitslohn als auch Renten oder Mieteinnahmen, müssen beide Teile getrennt nach ihrer jeweiligen Quote behandelt werden — eine Feinheit, die im Streitfall der Anwalt sauber aufteilt. So bleibt der Erwerbstätigenbonus nur dem Teil vorbehalten, der tatsächlich erarbeitet wurde.',
      },
      {
        typ: 'text',
        titel: 'Bereinigtes Netto und der Vorrang des Kindesunterhalts',
        html: `<p>Grundlage ist das <strong>bereinigte Nettoeinkommen</strong> beider Partner — das Netto nach Abzug berufsbedingter Aufwendungen, berücksichtigungsfähiger Schulden und angemessener Altersvorsorge. Entscheidend ist die Reihenfolge: Zahlt ein Partner <strong>Kindesunterhalt</strong>, wird dieser nach § 1609 BGB <strong>vorab</strong> von seinem Einkommen abgezogen, bevor die 3/7-Quote greift. Der Kindesunterhalt geht dem Ehegattenunterhalt also im Rang vor.</p><p>Das senkt die Bemessungsgrundlage spürbar und damit den Ehegattenunterhalt. Wie hoch der Kindesunterhalt nach der Düsseldorfer Tabelle ausfällt, ermittelt der <a href="/arbeit/unterhaltsrechner">Unterhalts-Rechner</a>. Ein weiterer Punkt: Mietfreies Wohnen im eigenen Haus zählt als <strong>Wohnvorteil</strong> wie Einkommen und erhöht die Bemessungsgrundlage. Nicht-Erwerbseinkünfte wie Renten oder Mieten werden, anders als Arbeitslohn, hälftig statt nach 3/7 geteilt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Kindesunterhalt: Vorabzug senkt den Betrag',
        schritte: [
          { label: 'Bereinigtes Netto Partner 1', formel: 'vor KU-Abzug', ergebnis: '3.500 €' },
          // W187: vorher Kindesunterhalt 513 € (falsch aufgerundeter Zahlbetrag der Gruppe 4); bei 3.500 € Netto
          // gilt DT 2026 Gruppe 5, Kind 6–11: 670 € − 129,50 € = 540,50 €. Folgewerte neu gerechnet.
          { label: 'Kindesunterhalt (vorrangig)', formel: 'DT 2026, Gruppe 5, Kind 6–11', ergebnis: '− 540,50 €' },
          { label: 'Einkommen Partner 1 nach Abzug', formel: '3.500 € − 540,50 €', ergebnis: '2.959,50 €' },
          { label: 'Differenz zu Partner 2', formel: '2.959,50 € − 1.200 €', ergebnis: '1.759,50 €' },
          { label: 'Ehegattenunterhalt (3/7)', formel: '1.759,50 € × 3/7', ergebnis: '≈ 754 €' },
          { label: 'Differenz zum Fall ohne Kind', formel: '986 € − 754 €', ergebnis: '−232 €' },
        ],
        fazit: 'Zahlt Partner 1 für ein achtjähriges Kind 540,50 € Unterhalt (Düsseldorfer Tabelle 2026, Gruppe 5), wird dieser Betrag nach § 1609 BGB zuerst von seinem Einkommen abgezogen. Das bereinigte Netto sinkt auf 2.959,50 €, die Differenz zu Partner 2 auf 1.759,50 € — und damit der Ehegattenunterhalt auf rund 754 €, etwa 232 € weniger als ohne Kind. Das zeigt den gesetzlichen Vorrang des Kindesunterhalts: Kinder werden zuerst bedient, der Ehegatte erst aus dem, was danach übrig bleibt. Bei mehreren Kindern oder höherem Kindesunterhalt kann der Ehegattenunterhalt entsprechend stärker schrumpfen oder ganz entfallen.',
      },
      {
        typ: 'text',
        titel: 'Trennungsunterhalt nach § 1361 BGB',
        html: `<p>Ab dem Tag der <strong>räumlichen Trennung</strong> — die auch innerhalb derselben Wohnung möglich ist, wenn Wohnen, Essen und Wirtschaften getrennt erfolgen — kann der wirtschaftlich schwächere Ehegatte Trennungsunterhalt verlangen (§ 1361 BGB). Er soll den <strong>ehelichen Lebensstandard</strong> bis zur rechtskräftigen Scheidung wahren. Im ersten Trennungsjahr muss der berechtigte Partner in der Regel nicht arbeiten, wenn er es auch vorher nicht tat; ab dem zweiten Jahr besteht eine Erwerbsobliegenheit.</p><p>Auf den Trennungsunterhalt kann man nicht im Voraus wirksam verzichten (§ 1614 BGB) — anders als beim nachehelichen Unterhalt. Parallel zum Unterhalt wird bei der Scheidung das während der Ehe erwirtschaftete Vermögen aufgeteilt; den Ausgleichsanspruch dafür schätzt der <a href="/arbeit/zugewinnausgleich-rechner">Zugewinnausgleich-Rechner</a>. Beide Verfahren laufen unabhängig voneinander.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Nachehelicher Unterhalt: nur mit Tatbestand',
        text: 'Mit der rechtskräftigen Scheidung endet der Trennungsunterhalt, und es gilt der Grundsatz der Eigenverantwortung (§ 1569 BGB): Jeder muss grundsätzlich selbst für seinen Unterhalt sorgen. Ein nachehelicher Anspruch besteht nur, wenn ein gesetzlich anerkannter Tatbestand vorliegt — Betreuung gemeinsamer Kinder (§ 1570), Alter (§ 1571), Krankheit (§ 1572), Erwerbslosigkeit oder Aufstockung (§ 1573) sowie Ausbildung (§ 1575). Zudem kann der Anspruch nach § 1578b BGB der Höhe nach begrenzt oder zeitlich befristet werden, vor allem bei kurzen kinderlosen Ehen, wenn keine ehebedingten Nachteile fortwirken. Der Trennungsunterhalt setzt dagegen keinen besonderen Tatbestand voraus — er besteht allein wegen des Getrenntlebens. Wer nach der Scheidung Unterhalt verlangt, muss seinen Anspruch also begründen und gegebenenfalls belegen, warum eine eigene Erwerbstätigkeit nicht oder nur eingeschränkt zumutbar ist.',
      },
      {
        typ: 'beispielrechnung',
        titel: '3/7 gegen die süddeutsche 45-%-Quote',
        schritte: [
          { label: 'Einkommensdifferenz', formel: 'wie Grundfall', ergebnis: '2.300 €' },
          { label: 'Bundesweit (3/7 ≈ 42,86 %)', formel: '2.300 € × 3/7', ergebnis: '≈ 986 €' },
          { label: 'Süddeutsch (45 %)', formel: '2.300 € × 0,45', ergebnis: '1.035 €' },
          { label: 'Unterschied', formel: '1.035 € − 986 €', ergebnis: '≈ 49 €' },
        ],
        fazit: 'Nicht alle Oberlandesgerichte rechnen gleich. Die Süddeutschen Leitlinien der OLG-Bezirke Bamberg, Karlsruhe, München, Nürnberg, Stuttgart und Zweibrücken setzen statt der bundesweiten 3/7-Quote (rund 42,86 %) glatt 45 % der Differenz an. Bei 2.300 € Einkommensdifferenz ergibt das 1.035 € statt 986 € — rund 49 € mehr im Monat, bei höheren Einkommen entsprechend deutlicher. Welche Quote gilt, hängt vom zuständigen Gericht ab, also vom Wohnort. Der Rechner bietet beide Varianten an; im Zweifel sollte mit der am eigenen OLG üblichen Methode gerechnet werden.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Selbstbehalt als Untergrenze',
        text: 'Dem Unterhaltspflichtigen muss ein Selbstbehalt bleiben. Gegenüber dem Ehegatten beträgt er 2026 nach der Düsseldorfer Tabelle 1.600 €, wenn der Pflichtige erwerbstätig ist, und 1.475 €, wenn er es nicht ist; darin sind rund 580 € Warmmiete enthalten. Wichtig: Die Unterscheidung verläuft entlang der Erwerbstätigkeit, nicht entlang der Trennungs- oder Scheidungsphase. Würde der rechnerische Unterhalt das Einkommen des Pflichtigen unter diesen Selbstbehalt drücken, wird der Unterhalt gekappt — er kann nur so hoch sein, dass dem Pflichtigen sein Selbstbehalt erhalten bleibt. In sehr engen Einkommensverhältnissen kann der Ehegattenunterhalt dadurch null betragen, während der vorrangige Kindesunterhalt bestehen bleibt. Weist der Pflichtige nach, dass seine tatsächlichen Wohnkosten deutlich über dem im Selbstbehalt enthaltenen Anteil liegen und günstigerer Wohnraum nicht zumutbar ist, kann der Selbstbehalt im Einzelfall angehoben werden.',
      },
      {
        typ: 'text',
        titel: 'Wann der Unterhalt endet oder sich ändert',
        html: `<p>Ehegattenunterhalt ist nicht für immer festgeschrieben. Der <strong>Trennungsunterhalt</strong> endet mit der Rechtskraft der Scheidung; danach beginnt — nur bei einem anerkannten Tatbestand — der nacheheliche Unterhalt. Dieser kann nach § 1578b BGB der Höhe nach begrenzt und zeitlich befristet werden, besonders bei kurzen Ehen ohne fortwirkende ehebedingte Nachteile. Eine neue <strong>Ehe</strong> des Berechtigten lässt den Anspruch entfallen, eine verfestigte Lebensgemeinschaft kann ihn ebenfalls beenden.</p><p>Auch laufend kann sich der Betrag ändern: Steigt oder sinkt das Einkommen eines Partners wesentlich oder fällt der Kindesunterhalt weg, ist eine <strong>Anpassung</strong> möglich — notfalls über eine Abänderungsklage. Eigene Einkünfte des Berechtigten, etwa aus einer aufgenommenen Arbeit, werden nach der Differenzmethode gegengerechnet und senken den Anspruch. Wer Unterhalt zahlt oder erhält, sollte solche Veränderungen daher zeitnah prüfen lassen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor der Berechnung prüfen',
        punkte: [
          'Das bereinigte Nettoeinkommen beider Partner sauber ermitteln.',
          'Vorrangigen Kindesunterhalt vorab vom Einkommen des Pflichtigen abziehen.',
          'Die Erwerbstätigkeit des Pflichtigen klären — sie bestimmt den Selbstbehalt (1.600 € oder 1.475 €).',
          'Den zuständigen OLG-Bezirk prüfen: bundesweit 3/7 oder süddeutsch 45 %.',
          'Nicht-Erwerbseinkünfte wie Renten oder Mieten separat zur Hälfte (50 %) teilen.',
          'Den Wohnvorteil mietfreien Eigentums als Einkommen berücksichtigen.',
          'Prüfen, ob der nacheheliche Anspruch nach § 1578b BGB befristet oder begrenzt werden kann.',
          'Bei Streit oder hohen Beträgen eine Fachanwältin für Familienrecht hinzuziehen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Was dieser Rechner nicht abbildet',
        text: 'Der Rechner bildet die Kern-Differenzmethode ab: 3/7 oder 45 % der bereinigten Einkommensdifferenz, den Vorabzug des Kindesunterhalts und die Selbstbehalts-Kappung. Mehrere rechtliche Feinheiten bleiben außen vor und müssen im Einzelfall geprüft werden. Dazu gehören die Erwerbsobliegenheit und ein dem Berechtigten zurechenbares fiktives Einkommen (§ 1574 BGB), die Anrechnung von Vermögen und dessen Erträgen (§ 1577 BGB) sowie der Anschlussunterhalt nach befristetem Unterhalt (§ 1573 Abs. 4 BGB). Auch die Begrenzung oder Befristung nach § 1578b und individuelle Billigkeitsabwägungen sind nicht hinterlegt. Das Ergebnis ist deshalb eine fundierte Orientierung, aber keine verbindliche Festsetzung. Gerade bei langen Ehen mit Kinderbetreuung oder großen Einkommensunterschieden lohnt sich die anwaltliche Prüfung, weil sich dort die größten Abweichungen vom einfachen Quotenmodell ergeben.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Der Ehegattenunterhalt beträgt im Regelfall 3/7 der bereinigten Einkommensdifferenz — in Süddeutschland 45 %. Vorrangig ist der Kindesunterhalt, der zuerst abgezogen wird; nach unten begrenzt der Selbstbehalt von 1.600 € beziehungsweise 1.475 € den Betrag. Trennungsunterhalt besteht allein wegen des Getrenntlebens, nachehelicher Unterhalt nur bei einem anerkannten Tatbestand und kann befristet werden. Dieser Rechner liefert eine fundierte Orientierung nach der aktuellen Düsseldorfer Tabelle 2026, ersetzt aber wegen der vielen Einzelfallfaktoren keine anwaltliche Prüfung. Bei strittigem oder hohem Unterhalt führt der Weg über eine Fachanwältin oder einen Fachanwalt für Familienrecht. Wer den Unterhalt einvernehmlich regelt, kann ihn notariell oder im gerichtlichen Vergleich festhalten — das schafft für beide Seiten Planungssicherheit und vermeidet spätere Auseinandersetzungen.',
      },
    ],
    quellen: [
      { titel: 'BGB § 1361 – Unterhalt bei Getrenntleben (Trennungsunterhalt)', url: 'https://www.gesetze-im-internet.de/bgb/__1361.html' },
      { titel: 'BGB §§ 1569–1578b – Nachehelicher Unterhalt & Begrenzung', url: 'https://www.gesetze-im-internet.de/bgb/__1569.html' },
      { titel: 'BGB § 1609 – Rangfolge mehrerer Unterhaltsberechtigter (Vorrang Kindesunterhalt)', url: 'https://www.gesetze-im-internet.de/bgb/__1609.html' },
      { titel: 'Düsseldorfer Tabelle 2026 – Selbstbehalt gegenüber Ehegatten (OLG Düsseldorf)', url: 'https://www.olg-duesseldorf.nrw.de/infos/Duesseldorfer_Tabelle/' },
    ],
  },
];
