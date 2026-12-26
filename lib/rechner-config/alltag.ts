import type { RechnerConfig } from './types';
import { SPRITPREISE_REFERENZ } from '@/lib/berechnungen/spritpreise-parameter';
import { ADAC_AUTOKOSTEN } from '@/lib/berechnungen/adac-autokosten';
import { STEUERERMAESSIGUNG_35A } from '@/lib/berechnungen/steuererstattung';
import { streamingDienste, streamingPreis as stPreis } from '@/lib/berechnungen/streaming-kosten';
import { berechneAbos, VORDEFINIERTE_ABOS } from '@/lib/berechnungen/abo';
import { getKaffeePreise } from '@/lib/berechnungen/kaffee';
import { berechneLieferservice, LIEFERPASS } from '@/lib/berechnungen/lieferservice';
import {
  berechneUmzugskosten, FIRMA_PREISE, HAFTUNG_JE_M3, KFZ_UMMELDUNG, MAUT_JE_KM, NACHSENDEAUFTRAG, SAISONZUSCHLAG, STREICHEN_JE_QM,
  UMZUG_FAHRZEUGE, UMZUG_QUELLEN, UMZUG_VERGLEICH, UMZUGSPAUSCHALE, ZUSATZ_PREISE,
  type UmzugskostenEingabe, type UmzugskostenErgebnis,
} from '@/lib/berechnungen/umzugskosten';

// § 35a EStG beim privaten Umzug: Umzugsfirma = haushaltsnahe Dienstleistung, Renovierung = Handwerkerleistung.
const UMZUG_35A = `${STEUERERMAESSIGUNG_35A.dienstleistungMax.toLocaleString('de-DE')} €`;
const HANDWERKER_35A = `${STEUERERMAESSIGUNG_35A.handwerkerMax.toLocaleString('de-DE')} €`;

// Streaming-Beispiel (W182): Preise aus der Rechner-Lib, damit Beispiel und Rechner übereinstimmen.
const ST_NF = stPreis('netflix', 'Standard');
const ST_SP = stPreis('spotify', 'Premium');
const ST_DI = stPreis('disney', 'Standard');
const ST_SUMME = Math.round((ST_NF + ST_SP + ST_DI) * 100) / 100;

// Deutsche Zahlformatierung, wie in auto.ts und technik.ts.
const eur = (n: number, dezimal = 2) => n.toFixed(dezimal).replace('.', ',');
// Mit Tausenderpunkt und zwei Nachkommastellen: 1858.75 -> '1.858,75'
const eurP = (n: number) => n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?=,))/g, '.');

// Beispielreise des reisekosten-rechner: 500 km einfach, 7 l/100 km, 2 Personen,
// 7 Naechte. Nur der Sprit haengt am Preis, die uebrigen Posten sind Annahmen.
const RK_LITER = 70;
const RK_MAUT = 30;
const RK_SPRIT = RK_LITER * SPRITPREISE_REFERENZ.superE10;
const RK_ANREISE = RK_SPRIT + RK_MAUT;
const RK_UNTERKUNFT = 560;
const RK_VERPFLEGUNG = 800;
const RK_AKTIVITAETEN = 320;
const RK_GESAMT = RK_ANREISE + RK_UNTERKUNFT + RK_VERPFLEGUNG + RK_AKTIVITAETEN;

// Umzugskosten: Beispiel und Tabellen aus der Rechner-Lib. Ohne Angabe Erdgeschoss, ohne Zusatzleistungen, Klasse B.
const ganz = (n: number) => n.toLocaleString('de-DE');

// Abo-Rechner: Beispiel aus den Vorgaben des Rechners, Streaming-Spannen aus der Preisliste.
const aboPreis = (name: string) => VORDEFINIERTE_ABOS.find((a) => a.name === name)!.betrag;
const AB_NAMEN = ['Netflix', 'Spotify', 'Fitnessstudio', 'Handy-Vertrag'];
const AB = berechneAbos(AB_NAMEN.map((name) => ({ id: name, name, betrag: aboPreis(name), aktiv: true })))!;
const AB_STUNDENLOHN = 20;
const AB_STUNDEN = Math.round(AB.gesamtJaehrlich / AB_STUNDENLOHN);
const stSpanne = (ids: string[]) => {
  const preise = streamingDienste.filter((d) => ids.includes(d.id)).flatMap((d) => d.varianten.map((v) => v.preis));
  return `${Math.round(Math.min(...preise))}–${Math.round(Math.max(...preise))} €`;
};

// Kaffee-Rechner: Vollautomat gegen Café to go bei zwei Tassen am Tag. Tassenpreis = Mitte von 15 bis 25 Cent.
const KA_VOLLAUTOMAT = { anschaffung: 300, tasse: 0.2 };
const KA_CAFE = getKaffeePreise().cafe.preis;
const KA_SPART_MONAT = (2 * (KA_CAFE - KA_VOLLAUTOMAT.tasse) * 365) / 12;

// Lieferservice-Rechner: alle Zahlen aus dem Rechenkern, damit Text und Ergebnis nicht auseinanderlaufen.
const LS_EINGABE = { bestellungenProWoche: 3, bestellwert: 25, liefergebuehr: 3, trinkgeld: 2 };
const LS = berechneLieferservice(LS_EINGABE);
const lsMonat = (proWoche: number) => ganz(Math.round(berechneLieferservice({ ...LS_EINGABE, bestellungenProWoche: proWoche }).kostenProMonat));
const LS_VIELFACHES = LS.kostenProBestellung / LS.selbstKochenProMahlzeit;
const LP_GLEICH = LIEFERPASS.preisMonat / LS_EINGABE.liefergebuehr;
const LP_AB = Math.floor(LP_GLEICH) + 1;
const lpSaldo = (bestellungen: number) => bestellungen * LS_EINGABE.liefergebuehr - LIEFERPASS.preisMonat;
const LP_GEBUEHREN = (LS_EINGABE.bestellungenProWoche * LS_EINGABE.liefergebuehr * 52) / 12;
const LP_STAND = LIEFERPASS.stand.split('-').reverse().join('.');
const umzug = (wohnflaeche: number, entfernung: number, e: Partial<UmzugskostenEingabe> = {}) => berechneUmzugskosten({
  wohnflaeche, entfernung, etageAlt: 'eg', etageNeu: 'eg', einpackservice: false, moebelmontage: false, halteverbotszone: false,
  klaviertransport: false, fuehrerschein: 'b', ...e,
})!;
const umSpanne = (r: UmzugskostenErgebnis) => `${ganz(r.firma.von)}–${ganz(r.firma.bis)} €`;
const umZeile = (name: string, wohnflaeche: number, entfernung: number) => {
  const r = umzug(wohnflaeche, entfernung);
  return [name, umSpanne(r), `rund ${ganz(Math.round(r.selbst.gesamt / 10) * 10)} €`];
};
// Startwerte des Rechners
const UM_BSP = umzug(60, 50, { etageAlt: '2og', etageNeu: '1og' });
const UM_WAGEN = UMZUG_FAHRZEUGE[UM_BSP.selbst.fahrzeug];
const UM_EXTRA = ZUSATZ_PREISE.veroeffentlicht;
const UM_POST = eur(NACHSENDEAUFTRAG.online);

export const alltagRechner: RechnerConfig[] = [
  {
    slug: 'prozentrechner',
    letzteAktualisierung: '2026-06-11',
    quellen: [
      { titel: 'Grundbegriffe der Prozentrechnung (Grundwert, Prozentwert, Prozentsatz)', hinweis: 'Standard-Schulmathematik (Sekundarstufe I). Prozent = Anteil von hundert; die drei Grundgrößen über die Grundgleichung verbunden.' },
      { titel: 'Prozentpunkte vs. Prozent', hinweis: 'Unterschied zwischen absoluter (Prozentpunkte) und relativer (Prozent) Änderung — gängige Fehlerquelle.' },
    ],
    titel: 'Prozentrechner',
    beschreibung: 'Prozente berechnen: Prozentwert, Grundwert, Prozentsatz, Aufschlag & Rabatt — mit Rechenweg.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Prozentrechner ▷ Prozente & Prozentsätze',
    metaDescription: 'Prozentrechner: Prozentwert, Grundwert, Prozentsatz, Aufschlag & Rabatt sofort berechnen — mit Rechenweg, Formel und KI-Erklärung.',
    keywords: ['prozentrechner', 'prozent berechnen', 'prozentwert berechnen', 'grundwert berechnen', 'prozentsatz berechnen', 'prozentualer aufschlag', 'rabatt berechnen', 'prozentrechnung formel', 'wie viel prozent', 'prozent ausrechnen'],
    icon: '%',
    beispiel: 'Beispiel: 25% von 200 = 200 × (25 ÷ 100) = 50. Oder: 200 + 25% Aufschlag = 200 + 50 = 250.',
    // contentBloecke (W19): eigenständiges „Grundtypen- & Formel-Leitformat" —
    // beispielrechnung-dominiert, je Rechenart ein Beispiel. Bewusst KEIN vergleich-
    // Block und KEINE vergleich-Dominanz (das bleibt dreisatz vorbehalten), kein
    // Diagramm. Beispiele konsistent zu lib/berechnungen/prozent.ts (Prozentwert
    // G×p/100, Prozentsatz (W/G)×100, Grundwert (W/p)×100, Auf-/Abschlag).
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Prozentrechnung: die drei Grundgrößen',
        html: `<p>Fast jede Prozentaufgabe dreht sich um drei Größen, die zusammengehören: den <strong>Grundwert</strong>, den <strong>Prozentwert</strong> und den <strong>Prozentsatz</strong>. Der Grundwert ist das Ganze, die Basis, die immer <strong>100 %</strong> entspricht — zum Beispiel der ursprüngliche Preis einer Ware. Der Prozentsatz gibt an, welcher Anteil davon betrachtet wird (etwa 19 %). Und der Prozentwert ist der konkrete Betrag, der diesem Anteil entspricht (die 19 % in Euro).</p><p>Der Trick der gesamten Prozentrechnung: Kennt man zwei dieser drei Größen, lässt sich die dritte immer berechnen. Daraus ergeben sich genau drei Grundaufgaben — den Prozentwert suchen, den Prozentsatz suchen oder den Grundwert suchen. Alle drei beruhen auf derselben Beziehung: Prozentwert geteilt durch Grundwert ergibt den Prozentsatz (als Dezimalzahl). Stellt man diese Gleichung um, erhält man die jeweils gesuchte Größe.</p><p>Wer sich diese Dreiteilung einprägt, löst praktisch jede Prozentaufgabe sicher — egal ob es um Rabatte, Mehrwertsteuer, Zinsen oder Notenschnitte geht. Der erste Schritt ist immer derselbe: Welche der drei Größen ist gegeben, und welche wird gesucht? Erst danach wählt man die passende Formel. Genau diese Reihenfolge — erst zuordnen, dann rechnen — verhindert die meisten Fehler.</p><p>Ein Bild hilft beim Einprägen: Stellen Sie sich den Grundwert als ganzen Kuchen vor (100 %), den Prozentsatz als die Größe eines Stücks in Prozent und den Prozentwert als das tatsächliche Stück auf dem Teller. Wer den ganzen Kuchen und die Stückgröße kennt, berechnet das Stück (Prozentwert). Wer Kuchen und Stück kennt, berechnet die Stückgröße (Prozentsatz). Und wer Stück und Stückgröße kennt, schließt auf den ganzen Kuchen zurück (Grundwert). Diese drei Blickrichtungen decken jede Prozentaufgabe ab, die im Alltag vorkommt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Prozentwert berechnen',
        schritte: [
          { label: 'Gesucht: 19 % von 250 € (Grundwert 250 €, Prozentsatz 19 %)', formel: 'Prozentwert = G × (p ÷ 100)', ergebnis: '250 € × 0,19' },
          { label: 'Ausrechnen', formel: '250 € × 0,19', ergebnis: '47,50 €' },
        ],
        fazit: '19 % von 250 € sind 47,50 €. So bestimmt man jeden Prozentwert: Grundwert mal Prozentsatz, geteilt durch 100. Das ist der häufigste Fall im Alltag — etwa die Mehrwertsteuer auf einen Nettopreis, ein Rabattbetrag im Sale oder der Zinsbetrag auf ein Guthaben. Wer die Dezimalform nutzt (19 % = 0,19), spart sich das Teilen durch 100 und multipliziert direkt: 250 € × 0,19.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Prozentsatz berechnen',
        schritte: [
          { label: 'Gesucht: Welcher Anteil sind 30 von 120? (Prozentwert 30, Grundwert 120)', formel: 'Prozentsatz = (W ÷ G) × 100', ergebnis: '(30 ÷ 120) × 100' },
          { label: 'Ausrechnen', formel: '0,25 × 100', ergebnis: '25 %' },
        ],
        fazit: '30 sind 25 % von 120. Der Prozentsatz beantwortet die Frage „Wie viel Prozent ist der eine Wert vom anderen?" — nützlich etwa beim Berechnen einer Quote, eines Marktanteils, einer Bestehensquote in einer Prüfung oder des erreichten Anteils an einem Sparziel. Wichtig: Der Grundwert (hier 120) steht immer im Nenner, der Prozentwert (hier 30) im Zähler.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Grundwert berechnen',
        schritte: [
          { label: 'Gesucht: 45 sind 15 % von welchem Ganzen? (Prozentwert 45, Prozentsatz 15 %)', formel: 'Grundwert = (W ÷ p) × 100', ergebnis: '(45 ÷ 15) × 100' },
          { label: 'Ausrechnen', formel: '3 × 100', ergebnis: '300' },
        ],
        fazit: 'Wenn 45 genau 15 % sind, beträgt der Grundwert (100 %) 300. Hier sucht man die Basis, von der ein bekannter Anteil stammt — zum Beispiel den ursprünglichen Bruttopreis, wenn nur der Steueranteil oder der Rabattbetrag bekannt ist.',
      },
      {
        typ: 'tabelle',
        titel: 'Prozent, Bruch und Dezimalzahl',
        kopf: ['Prozent', 'Bruch', 'Dezimalzahl'],
        zeilen: [
          ['10 %', '1/10', '0,1'],
          ['12,5 %', '1/8', '0,125'],
          ['25 %', '1/4', '0,25'],
          ['50 %', '1/2', '0,5'],
          ['75 %', '3/4', '0,75'],
          ['100 %', '1/1', '1'],
        ],
        fussnote: 'Prozent heißt wörtlich „von hundert" (lateinisch per centum): 1 % = 1/100 = 0,01. Wer die Dezimalform kennt, multipliziert direkt — 30 % von 80 = 0,3 × 80 = 24.',
      },
      {
        typ: 'text',
        titel: 'Aufschlag und Abschlag: Erhöhen und Vermindern',
        html: `<p>Zwei besonders häufige Varianten der Prozentrechnung sind der <strong>Aufschlag</strong> und der <strong>Abschlag</strong>. Beim Aufschlag wird ein Prozentsatz zum Grundwert hinzugerechnet — so entsteht aus dem Nettopreis der Bruttopreis (Aufschlag der Mehrwertsteuer) oder aus dem Einkaufs- der Verkaufspreis (Gewinnaufschlag). Beim Abschlag wird ein Prozentsatz abgezogen, etwa beim Rabatt im Sale, beim Skonto auf einer Rechnung oder beim Mengenrabatt.</p><p>Rechnerisch gilt: Ein Aufschlag von 19 % bedeutet, den Grundwert mit <strong>1,19</strong> zu multiplizieren; ein Abschlag von 20 % bedeutet, mit <strong>0,80</strong> zu multiplizieren. Diese „Faktor-Methode" ist schneller als der Umweg über den Prozentwert und weniger fehleranfällig.</p><p>Der häufigste Denkfehler lauert beim Hintereinanderschalten: Wer einen Preis um 20 % erhöht und danach um 20 % senkt, landet <strong>nicht</strong> wieder beim Ausgangswert. Aus 100 € werden mit +20 % erst 120 €, danach mit −20 % nur 96 € — denn die zweite Prozentzahl bezieht sich auf den bereits veränderten, höheren Wert. Bei Prozenten kommt es also immer darauf an, auf welche Basis sie sich beziehen.</p><p>Die Faktor-Methode hilft auch beim Zurückrechnen: Wenn ein Bruttopreis 119 € beträgt und 19 % Mehrwertsteuer enthält, teilt man durch 1,19 und erhält den Nettopreis von 100 € — nicht etwa, indem man 19 % von 119 € abzieht (das ergäbe fälschlich 96,39 €). Dieser Unterschied zwischen „Prozent draufrechnen" und „Prozent herausrechnen" ist eine der häufigsten Fehlerquellen bei Rechnungen, Kassenbons und in der Buchhaltung. Merksatz: Aufschlagen heißt multiplizieren, Herausrechnen heißt dividieren.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rabatt und Mehrwertsteuer kombiniert',
        schritte: [
          { label: 'Ausgangspreis 80 €, 20 % Rabatt abziehen', formel: '80 € − (80 € × 0,20)', ergebnis: '64,00 €' },
          { label: 'Auf den rabattierten Preis 19 % MwSt aufschlagen', formel: '64 € × 1,19', ergebnis: '76,16 €' },
        ],
        fazit: 'Reihenfolge und Basis entscheiden: Die 19 % MwSt werden auf den bereits rabattierten Preis (64 €) gerechnet, nicht auf die ursprünglichen 80 €. Rabatt und Aufschlag beziehen sich auf verschiedene Grundwerte — deshalb lässt sich ein Prozentsatz nie einfach von einem anderen abziehen.',
      },
      {
        typ: 'tabelle',
        titel: 'Häufige Auf- und Abschläge als Faktor',
        kopf: ['Veränderung', 'Faktor', 'Beispiel: 200 € →'],
        zeilen: [
          ['+ 19 % (MwSt)', '× 1,19', '238,00 €'],
          ['+ 7 % (ermäßigte MwSt)', '× 1,07', '214,00 €'],
          ['− 3 % (Skonto)', '× 0,97', '194,00 €'],
          ['− 10 % (Rabatt)', '× 0,90', '180,00 €'],
          ['− 20 % (Rabatt)', '× 0,80', '160,00 €'],
          ['+ 100 % (Verdopplung)', '× 2,00', '400,00 €'],
        ],
        fussnote: 'Die Faktor-Methode ist schneller und sicherer als der Umweg über den Prozentwert: einmal multiplizieren genügt. Zum Herausrechnen eines Aufschlags durch denselben Faktor teilen.',
      },
      {
        typ: 'text',
        titel: 'Prozentuale Veränderung berechnen',
        html: `<p>Sehr oft will man wissen, um wie viel Prozent sich ein Wert verändert hat — der Spritpreis gegenüber dem Vormonat, der Umsatz gegenüber dem Vorjahr, das Gewicht gegenüber dem Jahresanfang. Die Formel dafür lautet: <strong>Veränderung in Prozent = (neuer Wert − alter Wert) ÷ alter Wert × 100</strong>. Entscheidend ist, dass der <strong>alte Wert</strong> die Basis (100 %) bildet — er steht im Nenner.</p><p>Ein Beispiel: Steigt eine Miete von 800 € auf 880 €, beträgt die Veränderung (880 − 800) ÷ 800 × 100 = 10 %. Sinkt ein Preis von 50 € auf 40 €, sind das (40 − 50) ÷ 50 × 100 = −20 %. Ein negatives Ergebnis bedeutet eine Abnahme, ein positives eine Zunahme. Wer Basis und Vergleichswert vertauscht, erhält ein falsches Ergebnis — deshalb immer zuerst festlegen, welcher Wert „vorher" und welcher „nachher" ist.</p>`,
      },
      {
        typ: 'text',
        titel: 'Prozentpunkte sind nicht dasselbe wie Prozent',
        html: `<p>Eine der hartnäckigsten Verwechslungen betrifft den Unterschied zwischen <strong>Prozentpunkten</strong> und <strong>Prozent</strong>. Steigt ein Zinssatz von 4 % auf 6 %, dann ist das eine Erhöhung um <strong>2 Prozentpunkte</strong> — gemessen an der absoluten Differenz der beiden Sätze. Relativ betrachtet ist es aber eine Steigerung um <strong>50 %</strong>, denn von 4 ausgehend sind 2 die Hälfte.</p><p>Beide Aussagen sind richtig, sie beschreiben nur Verschiedenes: Der Prozentpunkt ist die schlichte Differenz zweier Prozentzahlen, das Prozent die relative Veränderung. In Nachrichten zu Zinsen, Wahlergebnissen, Arbeitslosen- oder Inflationsraten wird das oft durcheinandergebracht. Wer genau liest, erkennt am Wort „Prozentpunkte", dass eine Differenz gemeint ist — und rechnet im Zweifel selbst nach, um die relative Veränderung einzuordnen.</p><p>Ein Wahlbeispiel macht den Unterschied greifbar: Erhält eine Partei statt 10 % nun 12 % der Stimmen, hat sie 2 Prozentpunkte zugelegt — aber ihr Ergebnis ist relativ um 20 % gestiegen. Beim Bauzins wiegt der Unterschied finanziell schwer: Ein Anstieg von 3 % auf 4 % sind nur 1 Prozentpunkt, bedeutet aber rund ein Drittel mehr Zinskosten. Faustregel für den Alltag: Prozentpunkte beschreiben den Abstand zwischen zwei Prozentzahlen, Prozent die Veränderung relativ zum Ausgangswert. Wer beide Angaben kennt, lässt sich von Schlagzeilen nicht in die Irre führen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Brutto, netto und der richtige Bezugswert',
        html: `<p>Viele Prozentfehler entstehen, weil unklar bleibt, welcher Wert die 100 %-Basis ist. Beim <strong>Rabatt</strong> ist es der Originalpreis, beim <strong>Mehrwertsteuer-Aufschlag</strong> der Nettopreis, beim <strong>Trinkgeld</strong> die Rechnungssumme und bei einer <strong>Gehaltserhöhung</strong> das bisherige Bruttogehalt. Wechselt die Basis, ändert sich das Ergebnis — obwohl derselbe Prozentsatz im Spiel ist.</p><p>Besonders tückisch ist die Mehrwertsteuer: Sie wird stets auf den Nettopreis aufgeschlagen, nicht auf den Bruttopreis. Wer aus einem Bruttobetrag die enthaltene Steuer ermitteln will, darf deshalb nicht einfach 19 % vom Brutto abziehen, sondern muss durch 1,19 teilen. Im Zweifel hilft die Kontrollfrage: „Hundert Prozent — wovon eigentlich?" Wer diese Frage vor jeder Rechnung beantwortet, wählt automatisch den richtigen Grundwert und vermeidet den häufigsten Prozentfehler überhaupt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Typische Prozent-Aufgaben im Alltag',
        punkte: [
          'Rabatt im Sale: Wie viel spare ich, und was kostet die Ware danach?',
          'Trinkgeld: 5 bis 10 % der Rechnungssumme schnell überschlagen.',
          'Mehrwertsteuer heraus- oder aufrechnen (÷ 1,19 bzw. × 1,19).',
          'Zinsen auf Spar- oder Kreditbeträge pro Jahr berechnen.',
          'Anteile im Notenschnitt oder bei Umfragen als Prozent ausdrücken.',
          'Gehaltserhöhung in Euro umrechnen (Brutto × Prozentsatz).',
          'Tank- oder Mengenrabatt pro Liter bzw. Stück bewerten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Schnell im Kopf: der 10-%-Trick',
        text: '10 % einer Zahl bekommt man, indem man das Komma eine Stelle nach links schiebt: 10 % von 80 € sind 8 €. Davon ausgehend rechnet man die meisten Alltagsprozente im Kopf — 5 % sind die Hälfte davon (4 €), 20 % das Doppelte (16 €), 15 % die Summe aus 10 % und 5 % (12 €). So lässt sich ein Rabatt oder ein Trinkgeld in Sekunden überschlagen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Welcher Wert ist gesucht?',
        text: 'Bevor Sie rechnen, klären Sie: Suche ich den Prozentwert (den Anteil in Euro), den Prozentsatz (wie viel Prozent) oder den Grundwert (das Ganze)? Erst diese Zuordnung entscheidet, welche der drei Grundformeln greift. Dieser Rechner nimmt Ihnen die Formelwahl ab — Sie wählen einfach die Rechenart.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich Prozent?',
        antwort: 'Um den Prozentwert zu berechnen, multiplizieren Sie den Grundwert mit dem Prozentsatz und teilen durch 100. Formel: Prozentwert = Grundwert × Prozentsatz ÷ 100. Beispiel: 25% von 200 = 200 × 25 ÷ 100 = 50.',
      },
      {
        frage: 'Wie berechne ich einen prozentualen Aufschlag?',
        antwort: 'Multiplizieren Sie den Ausgangswert mit (1 + Prozentsatz ÷ 100). Beispiel: 200 € + 19% Aufschlag = 200 × 1,19 = 238 €. Der Aufschlag allein beträgt 200 × 0,19 = 38 €.',
      },
      {
        frage: 'Wie berechne ich einen Rabatt in Prozent?',
        antwort: 'Multiplizieren Sie den Originalpreis mit dem Prozentsatz und teilen durch 100, dann ziehen Sie das Ergebnis ab. Beispiel: 80 € mit 25% Rabatt: 80 × 25 ÷ 100 = 20 € Rabatt. Neuer Preis: 80 − 20 = 60 €.',
      },
      {
        frage: 'Wie viel Prozent sind 45 von 200?',
        antwort: 'Teilen Sie den Prozentwert durch den Grundwert und multiplizieren mit 100: (45 ÷ 200) × 100 = 22,5%. Also sind 45 genau 22,5% von 200.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Prozent und Prozentpunkten?',
        antwort: 'Prozent beschreibt eine relative Veränderung, Prozentpunkte eine absolute. Steigt ein Zinssatz von 2% auf 3%, ist das eine Steigerung um 1 Prozentpunkt, aber um 50% (relativ).',
      },
      {
        frage: 'Wie berechne ich den Grundwert?',
        antwort: 'Teilen Sie den Prozentwert durch den Prozentsatz und multiplizieren mit 100. Formel: Grundwert = Prozentwert ÷ Prozentsatz × 100. Beispiel: 45 sind 15% von welchem Wert? 45 ÷ 15 × 100 = 300.',
      },
      {
        frage: 'Warum ergibt +50% und dann −50% nicht den Ausgangswert?',
        antwort: 'Weil sich der Grundwert ändert: 100 + 50% = 150. Jetzt sind 50% von 150 = 75. Also 150 − 75 = 75, nicht 100. Der Grundwert für die Senkung ist der bereits erhöhte Wert.',
      },
      {
        frage: 'Wie rechne ich Bruch in Prozent um?',
        antwort: 'Teilen Sie den Zähler durch den Nenner und multiplizieren mit 100. Beispiel: 3/4 = 3 ÷ 4 × 100 = 75%. Umgekehrt: 75% = 75/100 = 3/4.',
      },
    ],
  },
  {
    slug: 'dreisatz-rechner',
    letzteAktualisierung: '2026-06-11',
    zeigtAuthorBio: true,
    titel: 'Dreisatzrechner',
    beschreibung: 'Dreisatz online berechnen: proportional und antiproportional, mit Rechenweg Schritt für Schritt.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Dreisatzrechner — kostenlos online berechnen',
    metaDescription: 'Dreisatzrechner 2026 \u2713 Proportional & antiproportional \u2713 Mit Rechenweg \u2713 Sofort-Ergebnis. Jetzt kostenlos berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['dreisatzrechner', 'dreisatz berechnen', 'dreisatz online', 'proportional', 'antiproportional', 'dreisatz formel'],
    icon: '\u2696\uFE0F',
    beispiel: 'Beispiel: 3 \u00C4pfel kosten 6 \u20AC. Was kosten 7 \u00C4pfel? \u2192 (6 \u00F7 3) \u00D7 7 = 14 \u20AC',
    // contentBloecke (W19): eigenständiges „Proportionalitäts- & Vergleich-Leitformat" —
    // prägend ZWEI vergleich-Blöcke (proportional vs. antiproportional; gerader vs.
    // ungerader Dreisatz) + ein linie-Diagramm. Bewusst KEINE tabelle (grenzt von prozent
    // ab, das beispielrechnung-/tabellen-lastig ist). Beispiele konsistent zu
    // lib/berechnungen/dreisatz.ts: proportional B2 = B1×A2÷A1, antiproportional B2 = B1×A1÷A2.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was der Dreisatz ist',
        html: `<p>Der Dreisatz ist eine der ältesten und nützlichsten Rechentechniken überhaupt: Aus <strong>drei bekannten Werten</strong> schließt man auf einen vierten, unbekannten. Sein Name kommt genau daher — man rechnet in drei Schritten („Sätzen") zur Lösung. Die Grundidee ist die <strong>Verhältnisgleichheit</strong>: Zwei Größen stehen in einem festen Verhältnis zueinander, und dieses Verhältnis bleibt gleich, egal wie groß oder klein die Mengen werden.</p><p>Ein einfaches Bild: Wenn 3 Brötchen 1,20 € kosten, dann kostet jedes Brötchen einen festen Betrag — und aus diesem Einheitspreis lässt sich der Preis für jede beliebige Menge berechnen. Genau dieser Umweg über die <strong>Einheit (1)</strong> ist der Kern des Dreisatzes: erst herunterrechnen auf eine Einheit, dann hochrechnen auf die gesuchte Menge.</p><p>Im Alltag steckt der Dreisatz überall: beim Umrechnen von Preisen und Mengen im Supermarkt, beim Anpassen von Kochrezepten auf eine andere Personenzahl, beim Berechnen von Arbeitszeiten, Verbrauch, Maßstäben auf Landkarten oder Währungsumrechnungen. Entscheidend ist nur eine Vorfrage, die über den richtigen Rechenweg bestimmt: Verändern sich beide Größen in dieselbe Richtung oder in entgegengesetzte? Daraus ergeben sich die zwei Varianten des Dreisatzes — der proportionale und der antiproportionale.</p><p>Der Dreisatz ist deshalb so mächtig, weil er ohne Formelwissen auskommt: Man muss weder eine Gleichung aufstellen noch eine Unbekannte isolieren. Es genügt, in zwei kleinen Schritten zu denken — erst auf eine Einheit, dann auf die Zielmenge. Diese Schlichtheit macht ihn zur ersten Wahl im Kopf oder auf einem Zettel, lange bevor man zum Taschenrechner greift. Genau deshalb wird er in der Schule früh und gründlich geübt: Wer den Dreisatz beherrscht, löst später Prozent-, Zins- und Maßstabsaufgaben fast nebenbei mit.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Proportional vs. antiproportional',
        spalteA: 'Proportional — je mehr, desto mehr',
        spalteB: 'Antiproportional — je mehr, desto weniger',
        zeilen: [
          { kriterium: 'Grundidee', a: 'beide Größen wachsen im gleichen Verhältnis', b: 'eine Größe wächst, die andere schrumpft im gleichen Verhältnis' },
          { kriterium: 'Typisches Beispiel', a: 'mehr Brötchen → mehr Geld', b: 'mehr Arbeiter → weniger Zeit' },
          { kriterium: 'Rechenweg', a: 'auf 1 dividieren, dann auf Ziel multiplizieren', b: 'auf 1 multiplizieren, dann auf Ziel dividieren' },
          { kriterium: 'Formel', a: 'B2 = B1 × A2 ÷ A1', b: 'B2 = B1 × A1 ÷ A2' },
          { kriterium: 'Woran erkennbar', a: 'verdoppelt sich A, verdoppelt sich B', b: 'verdoppelt sich A, halbiert sich B' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Proportionaler Dreisatz',
        schritte: [
          { label: 'Ausgangswerte', formel: '3 Brötchen = 1,20 €', ergebnis: '1,20 € für 3 Stück' },
          { label: 'Auf 1 Brötchen herunter (÷ 3)', formel: '1,20 € ÷ 3', ergebnis: '0,40 € je Brötchen' },
          { label: 'Auf 7 Brötchen hoch (× 7)', formel: '0,40 € × 7', ergebnis: '2,80 €' },
        ],
        fazit: 'Sieben Brötchen kosten 2,80 €. Beim proportionalen Dreisatz führt der Weg immer über den Einheitswert: erst auf 1 herunterrechnen (dividieren), dann auf die Zielmenge hochrechnen (multiplizieren). Kurzformel: B2 = B1 × A2 ÷ A1. Probe gefällig? Der Preis je Brötchen (0,40 €) bleibt in jeder Zeile gleich — dieser konstante Quotient pro Stück bestätigt, dass die Rechnung stimmt und der Zusammenhang tatsächlich proportional ist.',
      },
      {
        typ: 'vergleich',
        titel: 'Gerader vs. ungerader Dreisatz: die Rechenrichtung',
        spalteA: 'Gerader Dreisatz',
        spalteB: 'Ungerader Dreisatz',
        zeilen: [
          { kriterium: 'Entspricht', a: 'proportional', b: 'antiproportional' },
          { kriterium: 'Schritt auf die Einheit (1)', a: 'dividieren (÷ A1)', b: 'multiplizieren (× A1)' },
          { kriterium: 'Schritt auf die Zielmenge', a: 'multiplizieren (× A2)', b: 'dividieren (÷ A2)' },
          { kriterium: 'Pfeil-Bild', a: 'beide Spalten gleiche Richtung', b: 'Spalten gegenläufig' },
          { kriterium: 'Häufige Verwechslung', a: 'antiproportionale Aufgabe gerade gerechnet', b: 'gerade Aufgabe antiproportional gerechnet' },
        ],
      },
      {
        typ: 'diagramm',
        variante: 'linie',
        titel: 'Proportionaler Zusammenhang: Menge und Preis',
        daten: [
          { label: '1 Stück', wert: 0.4, einheit: '€' },
          { label: '2', wert: 0.8, einheit: '€' },
          { label: '3', wert: 1.2, einheit: '€' },
          { label: '5', wert: 2.0, einheit: '€' },
          { label: '10', wert: 4.0, einheit: '€' },
        ],
        fussnote: 'Die gerade Linie durch den Nullpunkt ist das Kennzeichen der Proportionalität: doppelte Menge = doppelter Preis, halbe Menge = halber Preis. Bei antiproportionalen Zusammenhängen wäre die Kurve dagegen nicht gerade, sondern fallend gebogen (eine Hyperbel), weil das Produkt der beiden Größen konstant bleibt.',
      },
      {
        typ: 'text',
        titel: 'Antiproportional erkennen und rechnen',
        html: `<p>Beim <strong>antiproportionalen</strong> Dreisatz (auch „ungerader Dreisatz") verhalten sich die beiden Größen gegenläufig: Wird die eine größer, wird die andere im gleichen Verhältnis kleiner. Das klassische Beispiel sind Arbeiter und Zeit — je mehr Personen an einer Aufgabe arbeiten, desto weniger Zeit brauchen sie. Ähnlich ist es bei Geschwindigkeit und Fahrzeit (schneller fahren, kürzer unterwegs) oder bei der Anzahl der Portionen und der Vorratsdauer.</p><p>Rechnerisch sind hier die beiden Schritte gegenüber dem proportionalen Fall <strong>vertauscht</strong>: Statt erst zu dividieren und dann zu multiplizieren, multipliziert man zuerst (um auf eine Einheit hochzurechnen) und dividiert anschließend (um auf die Zielmenge zu kommen). Anschaulich: Ein einzelner Arbeiter braucht am längsten, also rechnet man von „4 Arbeiter, 6 Tage" zunächst auf „1 Arbeiter" hoch — der bräuchte das Vierfache.</p><p>Der häufigste Fehler ist, eine antiproportionale Aufgabe wie eine proportionale zu behandeln. Dann käme heraus, dass weniger Arbeiter weniger Zeit brauchen — was offensichtlich unsinnig ist. Genau deshalb steht am Anfang jeder Dreisatz-Aufgabe die Frage: Bedeutet „mehr" hier auch „mehr" — oder bedeutet „mehr" hier „weniger"?</p><p>Weitere antiproportionale Klassiker aus dem Alltag: Ein Vorrat reicht für eine bestimmte Zahl von Personen — kommen mehr Esser hinzu, reicht er entsprechend kürzer. Eine feste Strecke wird mit höherer Geschwindigkeit in kürzerer Zeit zurückgelegt. Eine Wassermenge füllt einen Tank über mehrere Leitungen schneller als über eine. Allen gemeinsam ist: Das <strong>Produkt</strong> der beiden Größen bleibt konstant (Arbeiter × Tage, km/h × Stunden, Personen × Tage Vorrat). Dieses konstante Produkt ist die rechnerische Signatur der Antiproportionalität — beim proportionalen Dreisatz ist es dagegen der <strong>Quotient</strong>, der konstant bleibt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Antiproportionaler Dreisatz',
        schritte: [
          { label: 'Ausgangswerte', formel: '4 Maler = 6 Tage', ergebnis: '6 Tage bei 4 Malern' },
          { label: 'Auf 1 Maler hoch (× 4)', formel: '6 Tage × 4', ergebnis: '24 Tage (1 Maler)' },
          { label: 'Auf 3 Maler herunter (÷ 3)', formel: '24 Tage ÷ 3', ergebnis: '8 Tage' },
        ],
        fazit: 'Drei Maler brauchen 8 Tage — weniger Arbeiter, mehr Zeit. Beim antiproportionalen Dreisatz sind die Rechenschritte vertauscht: erst multiplizieren (auf 1 hoch), dann dividieren (auf die Zielmenge). Kurzformel: B2 = B1 × A1 ÷ A2. Die Gegenprobe: Arbeiter mal Tage ergibt in jeder Zeile 24 (4×6, 1×24, 3×8) — dieses konstante Produkt ist der Beweis, dass der Zusammenhang antiproportional ist und richtig gerechnet wurde.',
      },
      {
        typ: 'text',
        titel: 'Dreisatz, Prozent und Zuordnung',
        html: `<p>Dreisatz und Prozentrechnung sind eng verwandt — viele Prozentaufgaben lassen sich als Dreisatz lösen und umgekehrt. „19 % von 250 €" ist nichts anderes als die Zuordnung „100 % entsprechen 250 €, wie viel entsprechen 19 %?", also ein proportionaler Dreisatz. Wer mit dem Dreisatz sicher ist, hat damit automatisch ein Werkzeug für die meisten Prozentfragen. Mehr dazu im <a href="/alltag/prozentrechner">Prozentrechner</a>.</p><p>Wann ist der Dreisatz die einfachere Wahl? Immer dann, wenn keine der drei Prozent-Grundgrößen direkt gegeben ist, sondern schlicht ein Verhältnis vorliegt — etwa beim Umrechnen von Rezeptmengen, Maßstäben oder Verbrauchswerten. Der Dreisatz verlangt kein Vorwissen über Grundwert oder Prozentsatz; er funktioniert allein über das Verhältnis der bekannten Werte. Das macht ihn zum vielleicht universellsten Alltagsrechner.</p><p>Umgekehrt hilft die Prozent-Brille beim Dreisatz: Wer erkennt, dass eine Zuordnung „pro Stück", „pro Kilogramm" oder „pro Stunde" gemeint ist, hat den Einheitswert schon gefunden — und damit den entscheidenden Zwischenschritt. Ob man die Aufgabe am Ende „Dreisatz" oder „Prozentrechnung" nennt, ist zweitrangig; beide beschreiben dieselbe proportionale Beziehung aus unterschiedlichen Blickwinkeln. Praktisch heißt das: Eine Methode reicht, um beide Aufgabentypen souverän zu lösen.</p><p>Ein kurzes Rechenbeispiel zeigt die Brücke: „Im Sale sind 30 % Rabatt, die Ware kostet danach 49 € — wie hoch war der ursprüngliche Preis?" Als Dreisatz gedacht entsprechen 70 % (der reduzierte Anteil) genau 49 €. Dann entspricht 1 % dem Wert 49 € ÷ 70 = 0,70 €, und 100 % (der Originalpreis) sind 0,70 € × 100 = 70 €. Derselbe Drei-Schritt-Weg wie beim Brötchen-Beispiel — nur dass die „Menge" hier in Prozent gemessen wird. Wer diese Übertragung einmal verstanden hat, sieht in fast jeder Rabatt-, Trinkgeld- oder Steuerfrage einen verkappten Dreisatz.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Dreisatz in 3 Schritten lösen',
        punkte: [
          'Die bekannten Werte ordnen: Welche zwei Größen gehören zusammen, und welcher Wert ist gesucht?',
          'Art bestimmen: Verändern sich beide Größen gleichläufig (proportional) oder gegenläufig (antiproportional)?',
          'Auf die Einheit (1) zurückrechnen — bei proportional dividieren, bei antiproportional multiplizieren.',
          'Auf die Zielmenge hochrechnen — bei proportional multiplizieren, bei antiproportional dividieren.',
          'Einheiten vorab angleichen (g mit g, € mit €) und erst am Ende sinnvoll runden.',
          'Plausibilität prüfen: Passt das Ergebnis zur Richtung (mehr/weniger)?',
          'Gegenprobe: Bei proportional bleibt der Quotient, bei antiproportional das Produkt der beiden Größen in jeder Zeile konstant.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Erst fragen: mehr = mehr oder mehr = weniger?',
        text: 'Bevor Sie eine einzige Zahl notieren, beantworten Sie die eine entscheidende Frage: Wenn die eine Größe größer wird — wird die andere dann auch größer (proportional) oder kleiner (antiproportional)? Diese Frage legt fest, ob im Zwischenschritt multipliziert oder dividiert wird. Wer sie zuerst klärt, vermeidet den mit Abstand häufigsten Dreisatz-Fehler — nämlich eine gegenläufige Beziehung versehentlich gleichläufig zu rechnen und so ein unsinniges Ergebnis zu erhalten.',
      },
      {
        typ: 'text',
        titel: 'Warum der Dreisatz so verlässlich ist',
        html: `<p>Die Stärke des Dreisatzes liegt in seiner <strong>Verhältnistreue</strong>: Solange der zugrunde liegende Zusammenhang tatsächlich linear ist, liefert er exakte Ergebnisse — unabhängig von der Größenordnung der Zahlen. Genau deshalb ist er seit Jahrhunderten fester Bestandteil des Rechnens im Handel, Handwerk und Haushalt. Die einzige echte Voraussetzung ist, dass die Proportionalität im betrachteten Bereich wirklich gilt; wo sie das nicht tut (etwa bei Trocknungs- oder Kochzeiten), führt der Dreisatz in die Irre. Wer diese Grenze kennt und die richtige Variante wählt, hat mit dem Dreisatz ein Werkzeug, das fast jede Alltagsrechnung sicher löst.</p><p>Für komplexere Fälle gibt es den <strong>mehrgliedrigen Dreisatz</strong> (Kettensatz): Hängt die gesuchte Größe von mehreren Faktoren ab — etwa „5 Maler streichen 200 m² in 8 Stunden, wie lange brauchen 7 Maler für 350 m²?" —, löst man die Aufgabe in mehreren aufeinanderfolgenden Dreisatz-Schritten. Dabei prüft man für jeden Faktor einzeln, ob er proportional oder antiproportional wirkt: Mehr Fläche bedeutet mehr Zeit (proportional), mehr Maler bedeutet weniger Zeit (antiproportional). Wer jeden Schritt sauber hinschreibt und das Zwischenergebnis notiert, hält selbst verschachtelte Aufgaben zuverlässig im Griff — die Grundlogik aus Ordnen, Art bestimmen und über die Einheit rechnen bleibt in jedem einzelnen Teilschritt exakt dieselbe.</p>`,
      },
    ],
    faq: [
      {
        frage: 'Was ist der Dreisatz und wofür braucht man ihn?',
        antwort: 'Der Dreisatz ist eine mathematische Methode, um aus drei bekannten Werten einen vierten zu berechnen. Man nutzt ihn im Alltag z.\u00A0B. beim Einkaufen, Kochen, Tanken oder Umrechnen von Währungen.',
      },
      {
        frage: 'Wie berechnet man den Dreisatz?',
        antwort: 'In drei Schritten: 1. Ausgangswerte aufschreiben (z.\u00A0B. 3 Äpfel = 6\u00A0\u20AC). 2. Auf eine Einheit umrechnen (6 \u00F7 3 = 2\u00A0\u20AC). 3. Mit der gesuchten Menge multiplizieren (2 \u00D7 7 = 14\u00A0\u20AC).',
      },
      {
        frage: 'Was ist der Unterschied zwischen proportionalem und antiproportionalem Dreisatz?',
        antwort: 'Proportional: Je mehr, desto mehr (z.\u00A0B. mehr kaufen = teurer). Antiproportional: Je mehr, desto weniger (z.\u00A0B. mehr Arbeiter = weniger Tage). Beim proportionalen Dreisatz teilt man im zweiten Schritt, beim antiproportionalen multipliziert man.',
      },
      {
        frage: 'Woran erkenne ich, ob ein Dreisatz proportional oder antiproportional ist?',
        antwort: 'Fragen Sie sich: Wenn ich den einen Wert verdopple, verdoppelt sich dann auch der andere? Ja \u2192 proportional. Halbiert er sich? \u2192 antiproportional. Beispiel: Doppelt so viele \u00C4pfel kosten doppelt so viel (proportional). Doppelt so viele Arbeiter brauchen halb so lange (antiproportional).',
      },
      {
        frage: 'Kann der Dreisatzrechner auch mit Kommazahlen rechnen?',
        antwort: 'Ja, unser Dreisatzrechner unterstützt beliebige Dezimalzahlen. Geben Sie Kommazahlen einfach mit einem Punkt als Dezimaltrennzeichen ein (z. B. 3.5 statt 3,5).',
      },
      {
        frage: 'Wann nutze ich den Dreisatz statt Prozentrechnung?',
        antwort: 'Beide Methoden lösen ähnliche Probleme, aber mit unterschiedlichem Schwerpunkt. Den Dreisatz nutzt man, wenn das Verhältnis zweier konkreter Größen bekannt ist (3 Äpfel kosten 6 €, was kosten 7?) und die Bezugsgröße nicht 100 ist. Die Prozentrechnung passt, wenn von vornherein in Hundertstel-Anteilen gedacht wird (15 % Rabatt auf 80 €) — sie ist letztlich ein Spezialfall des Dreisatzes mit dem Grundwert 100. Faustregel: Bei Mengen, Längen, Zeiten und Bedarfsrechnungen ist der Dreisatz natürlicher; bei Steuern, Rabatten, Wachstumsraten und Anteilen ist die Prozentrechnung etablierter und schneller im Kopf zu führen.',
      },
      {
        frage: 'Funktioniert der Dreisatz immer?',
        antwort: 'Nur dann, wenn die beiden Größen tatsächlich proportional oder antiproportional zusammenhängen — also wenn der eine Wert linear vom anderen abhängt. Viele Alltagssituationen sind nichtlinear: Trocknungszeit von Farbe steigt nicht linear mit der Schichtdicke, Bremsweg eines Autos wächst quadratisch mit der Geschwindigkeit, neun Frauen können kein Kind in einem Monat bekommen. Vor jeder Dreisatz-Anwendung lohnt der Verdoppelungs-Test: Verdoppelt sich der eine Wert wirklich, wenn ich den anderen verdopple? Wenn nein, ist es kein klassischer Dreisatz, und das Ergebnis wäre falsch. In solchen Fällen braucht es Funktionsgleichungen, Tabellen oder empirische Werte.',
      },
      {
        frage: 'Ist der Dreisatz dasselbe wie eine lineare Funktion?',
        antwort: 'Im Kern ja: Der proportionale Dreisatz beschreibt eine Ursprungsgerade — also eine lineare Funktion der Form y = m × x ohne y-Achsen-Abschnitt. Der Faktor m ist dabei der „Stückpreis" oder „Verbrauch pro Einheit". Der antiproportionale Dreisatz entspricht einer Hyperbel (y = k ÷ x), bei der das Produkt der beiden Werte konstant bleibt. Die Schule führt den Dreisatz typisch in der 6. Klasse als praktisches Werkzeug ein, lange bevor lineare Funktionen formal in der 7./8. Klasse behandelt werden — viele Erwachsene erkennen erst später, dass beide Konzepte mathematisch dasselbe beschreiben, nur mit unterschiedlicher Notation.',
      },
    ],
    quellen: [
      { titel: 'Bronstein, Semendjajew: Taschenbuch der Mathematik', hinweis: 'Standard-Referenz für Proportionalitätsrechnungen und lineare Funktionen (Verlag Harri Deutsch, jährliche Neuauflagen)' },
      { titel: 'KMK-Bildungsstandards Mathematik für den mittleren Bildungsabschluss', hinweis: 'Leitidee „Funktionaler Zusammenhang" — proportionale und antiproportionale Zuordnungen ab Klasse 6 (Beschluss der Kultusministerkonferenz 2003, fortgeschrieben 2022)' },
    ],
  },
  {
    slug: 'tagerechner',
    letzteAktualisierung: '2026-10-20',
    zeigtAuthorBio: true,
    titel: 'Tagerechner',
    beschreibung: 'Tage zwischen zwei Daten berechnen: Kalendertage, Arbeitstage, Wochen und Monate auf einen Blick.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Tagerechner — Tage zwischen zwei Daten',
    metaDescription: 'Tage berechnen ✓ Zwischen zwei Daten ✓ Mit Arbeitstagen ✓ Wochen & Monate ✓ Kostenlos. Jetzt Tage zählen! ✓ Mit KI-Erklärung.',
    keywords: ['tagerechner', 'tage berechnen', 'tage zwischen zwei daten', 'arbeitstage berechnen', 'datum differenz', 'tage zählen'],
    icon: '📅',
    beispiel: 'Beispiel: Vom 01.01.2026 bis 31.12.2026 = 364 Tage (365 mit Mitzählung) = 52 Wochen',
    // W19-Goldstandard: tagerechner auf volle Tiefe (~1.500 W, 10 Bausteine), Leitformat
    // „Anwendungsfall-Sammlung" — mehrere Beispielrechnungen + Text-Tiefe, KEINE großen Tabellen,
    // KEIN Diagramm. Beispiele konsistent zur lib/berechnungen/tage.ts (Arbeitstage Mo–Fr, Start
    // inkl./Ende exkl., OHNE Feiertagsabzug; mitzaehlen = +1). Keine Rechtsberatung. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wofür man Tage zwischen zwei Daten zählt',
        html: `<p>Die Frage „Wie viele Tage liegen zwischen zwei Daten?" taucht im Alltag, im Beruf und im Privaten ständig auf — und ist überraschend fehleranfällig, wenn man sie im Kopf rechnet. Der Tagerechner nimmt einem das ab und gibt das Ergebnis gleich in mehreren Einheiten aus: Kalendertage, volle Wochen mit Resttagen, Monate und Jahre sowie getrennt die Arbeitstage (Montag bis Freitag) und die Wochenendtage.</p><p>Die Anwendungen sind vielfältig. Im <strong>Alltag</strong> geht es um die Dauer eines Urlaubs, einer Reise oder die Zeit bis zu einem Ereignis. Im <strong>Beruf</strong> um Projektlaufzeiten, Zahlungsziele oder das Prüfen von Fristen. Im <strong>Privaten</strong> um Jubiläen, Geburtstage oder die Schwangerschaftswoche.</p><p>Zwei Dinge beeinflussen das Ergebnis maßgeblich. Erstens die Frage, ob man <strong>Kalendertage oder Arbeitstage</strong> zählt — denn Wochenenden machen über längere Zeiträume einen großen Unterschied. Zweitens, ob der <strong>Start- und der Endtag mitgezählt</strong> werden: Ein Zeitraum „vom 1. bis zum 14." umfasst 14 Tage, wenn beide Tage zählen, aber nur 13, wenn der Starttag ausgenommen wird. Beide Varianten sind je nach Anwendungsfall richtig — der Rechner bietet deshalb einen Schalter dafür.</p><p>Gerade weil scheinbar einfache Datumsrechnungen so leicht danebengehen — vergessene Schalttage, falsch gezählte Randtage, verwechselte Monatslängen —, lohnt sich ein Werkzeug, das all das automatisch berücksichtigt. Die folgenden Beispiele zeigen typische Anwendungsfälle, jeweils konkret durchgerechnet.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Urlaubsdauer in Arbeitstagen',
        schritte: [
          { label: 'Zeitraum 01.07. bis 14.07.2026 (mit Start + Endtag)', formel: '14.07. − 01.07. + 1', ergebnis: '14 Kalendertage' },
          { label: 'davon Wochenendtage (Sa + So)', formel: '2 Wochenenden', ergebnis: '4 Tage' },
          { label: 'Arbeitstage (Mo–Fr)', formel: '14 − 4', ergebnis: '10 Arbeitstage' },
        ],
        fazit: 'Wichtig: Gesetzliche Feiertage zählt der Rechner als normalen Arbeitstag mit — fällt einer in den Zeitraum, müssen Sie ihn für die exakte Urlaubstage-Zahl selbst abziehen.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Zahlungsziel einer Rechnung',
        schritte: [
          { label: 'Rechnungsdatum', formel: '10.06.2026', ergebnis: '10.06.2026' },
          { label: '+ 14 Tage (netto)', formel: '10.06. + 14 Tage', ergebnis: '24.06.2026' },
          { label: '+ 30 Tage (netto)', formel: '10.06. + 30 Tage', ergebnis: '10.07.2026' },
        ],
        fazit: 'Zahlungsziele werden fast immer in Kalendertagen gerechnet, nicht in Werktagen — Wochenenden zählen also mit. Als Fristbeginn gilt meist das Rechnungs- bzw. Zugangsdatum.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Errechneter Geburtstermin (Naegele-Regel)',
        schritte: [
          { label: '1. Tag der letzten Periode', formel: '01.03.2026', ergebnis: '01.03.2026' },
          { label: '+ 280 Tage (40 Wochen)', formel: '01.03. + 280 Tage', ergebnis: '06.12.2026' },
        ],
        fazit: 'Die Naegele-Regel rechnet 280 Tage ab dem ersten Tag der letzten Periode. Das ist ein statistischer Richtwert; maßgeblich ist die ärztliche Bestätigung — nur wenige Geburten erfolgen exakt am errechneten Termin.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Countdown bis zu einem Ereignis',
        schritte: [
          { label: 'Vom 11.06.2026 bis Heiligabend', formel: '24.12.2026 − 11.06.2026', ergebnis: '196 Tage' },
          { label: 'In volle Wochen', formel: '196 ÷ 7', ergebnis: 'genau 28 Wochen' },
        ],
        fazit: 'Praktisch für Reiseplanung, Jubiläen oder das Zählen bis zu einem Geburtstag. Wer den Zieltag mitzählen möchte, aktiviert den Schalter „Start + Endtag mitzählen" — dann sind es 197 Tage.',
      },
      {
        typ: 'text',
        titel: 'Tage in Wochen, Monate und Jahre umrechnen',
        html: `<p>Der Tagerechner gibt das Ergebnis nicht nur in Tagen aus, sondern rechnet es automatisch in verschiedene Einheiten um — das macht eine Zeitspanne anschaulicher. 100 Tage sind zum Beispiel 14 Wochen und 2 Tage; 500 Tage sind gut ein Jahr und vier Monate.</p><p>Bei Wochen ist die Umrechnung eindeutig: Tage geteilt durch 7 ergibt die vollen Wochen, der Rest sind die übrigen Tage. Bei <strong>Monaten und Jahren</strong> wird es kniffliger, weil Monate unterschiedlich lang sind — von 28 bis 31 Tagen. Eine Spanne lässt sich deshalb nicht einfach durch 30 teilen. Der Rechner geht stattdessen kalendarisch vor: Er zählt, wie viele volle Monate und Jahre zwischen den beiden Daten liegen, und gibt den Rest in Tagen an.</p><p>Das erklärt auch, warum „ein Monat" je nach Ausgangsdatum unterschiedlich viele Tage hat. Ein Monat ab dem 31. Januar endet am 28. Februar (oder 29. im Schaltjahr), umfasst also nur 28 Tage; ein Monat ab dem 1. März dagegen 31 Tage. Für eine exakte Planung ist es deshalb oft sinnvoller, mit Tagen statt mit Monaten zu rechnen — genau diese Grundlage liefert der Tagerechner.</p>`,
      },
      {
        typ: 'text',
        titel: 'Der Lebenstag-Zähler: Wie viele Tage bin ich alt?',
        html: `<p>Eine beliebte Spielart der Tageszählung ist die Frage „Wie viele Tage bin ich schon alt?". Dazu gibt man einfach das eigene Geburtsdatum als Startdatum und das heutige Datum als Enddatum ein — der Rechner liefert die Zahl der gelebten Tage.</p><p>Die Ergebnisse sind oft erstaunlich: Wer 30 Jahre alt ist, hat bereits rund 10.957 Tage gelebt, mit 50 Jahren sind es etwa 18.262 Tage und mit 80 Jahren rund 29.220. Die genaue Zahl hängt davon ab, wie viele Schaltjahre im eigenen Leben lagen.</p><p>Manche Menschen feiern runde Tageszahlen als kleine persönliche Meilensteine — den 10.000., 20.000. oder 30.000. Lebenstag. Den 10.000. Tag erreicht man übrigens im Alter von etwa 27 Jahren und fünf Monaten. Solche Zahlen haben keinen praktischen Nutzen, machen aber Spaß und zeigen, wie viel Zeit hinter scheinbar gewöhnlichen Jahren steckt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Kalendertage, Werktage, Arbeitstage — die Unterschiede',
        html: `<p>Drei Begriffe werden oft durcheinandergeworfen, meinen aber Verschiedenes — und je nach Kontext ist mal der eine, mal der andere gemeint.</p><p><strong>Kalendertage</strong> sind schlicht alle Tage: Montag bis Sonntag, einschließlich Feiertagen. Wenn ein Vertrag oder ein Zahlungsziel von „30 Tagen" spricht, sind in aller Regel Kalendertage gemeint — Wochenenden zählen mit.</p><p><strong>Werktage</strong> sind die Tage, an denen üblicherweise gearbeitet wird. Hier wird es uneindeutig: In manchen Definitionen umfassen Werktage Montag bis Samstag (alle Tage außer Sonn- und Feiertagen), in anderen nur Montag bis Freitag. Im Versandhandel etwa wird der Samstag häufig als Werktag mitgezählt, in der Lohnabrechnung oft nicht.</p><p><strong>Arbeitstage</strong> meinen im engeren Sinn die Wochenarbeitstage Montag bis Freitag. Genau diese zählt der Tagerechner: Er gibt die Anzahl der Tage von Montag bis Freitag im gewählten Zeitraum aus. <strong>Feiertage zieht er dabei nicht ab</strong>, weil diese je nach Bundesland unterschiedlich sind. Wer eine feiertagsgenaue Zahl braucht — etwa für Urlaubstage oder Lieferfristen —, muss die regionalen Feiertage selbst berücksichtigen.</p><p>Ein praktisches Beispiel: Über ein ganzes Jahr mit 365 Tagen entfallen 104 Tage auf Wochenenden, sodass rund 261 Wochentage (Mo–Fr) übrig bleiben. Zieht man die je nach Bundesland 9 bis 13 gesetzlichen Feiertage ab, die auf einen Wochentag fallen, kommt man auf etwa 248 bis 252 echte Arbeitstage im Jahr — eine Zahl, die für Projektplanung und Kapazitätsrechnungen oft gebraucht wird.</p>`,
      },
      {
        typ: 'text',
        titel: 'Schaltjahre und warum der Februar manchmal 29 Tage hat',
        html: `<p>Wer Tage über eine Jahresgrenze hinweg zählt, stößt früher oder später auf das Schaltjahr. Ein normales Jahr hat 365 Tage, ein Schaltjahr 366 — der zusätzliche Tag ist der 29. Februar.</p><p>Der Grund ist astronomisch: Die Erde umrundet die Sonne nicht in genau 365, sondern in rund 365,2422 Tagen. Würde man diesen Rest ignorieren, würden sich die Jahreszeiten über Jahrhunderte langsam durch den Kalender schieben. Der Schalttag fängt das ab.</p><p>Die Regel dafür ist dreistufig: Ein Jahr ist ein Schaltjahr, wenn es durch 4 teilbar ist — mit einer Ausnahme: Volle Jahrhundertjahre sind nur dann Schaltjahre, wenn sie zusätzlich durch 400 teilbar sind. Deshalb war das Jahr 2000 ein Schaltjahr, 1900 und 2100 dagegen nicht. Die nächsten Schaltjahre sind 2028, 2032 und 2036; 2026 und 2027 sind keine. Für Tagesdifferenzen heißt das: Liegt ein 29. Februar im gewählten Zeitraum, kommt ein Tag hinzu, den es in anderen Jahren nicht gibt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Datumsdifferenzen über lange Zeiträume',
        html: `<p>Über kurze Zeiträume ist die Tageszählung trivial, über lange wird sie anspruchsvoller — vor allem wegen der Schaltjahre. Zwischen zwei Daten, die mehrere Jahrzehnte auseinanderliegen, summieren sich die eingeschobenen Schalttage spürbar: In 40 Jahren liegen je nach Lage rund zehn Schalttage, die mitgezählt werden müssen. Wer pauschal mit 365 Tagen pro Jahr rechnet, verzählt sich über solche Zeiträume um mehrere Tage.</p><p>Der Tagerechner berücksichtigt das automatisch, weil er mit den tatsächlichen Kalenderdaten arbeitet und nicht mit einer Pauschale. Innerhalb des heutigen Kalenders — des gregorianischen, der 1582 eingeführt wurde — sind die Ergebnisse zuverlässig.</p><p>Eine historische Kuriosität am Rande: Beim Wechsel vom julianischen zum gregorianischen Kalender wurden 1582 in mehreren Ländern zehn Tage übersprungen — auf den 4. Oktober folgte direkt der 15. Oktober. Für Datumsberechnungen vor dieser Umstellung weicht das rechnerische Ergebnis deshalb vom historisch tatsächlich verwendeten Datum ab. Für alle praktischen Zwecke im Alltag spielt das keine Rolle.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Typische Anwendungsfälle des Tagerechners',
        punkte: [
          'Urlaubsplanung — Arbeitstage zwischen zwei Daten ermitteln',
          'Kündigungs- und Vertragsfristen prüfen (Vertrag bzw. Gesetz beachten)',
          'Zahlungsziele von Rechnungen bestimmen',
          'Projektlaufzeiten und Meilensteine planen',
          'Schwangerschaftswoche und errechneten Termin abschätzen',
          'Jubiläen, Geburtstage und Countdowns berechnen',
          'Aufbewahrungsfristen für Unterlagen im Blick behalten',
          'Reisedauer und Aufenthalte planen',
        ],
      },
      {
        typ: 'text',
        titel: 'Fristen richtig zählen — die häufigsten Stolperfallen',
        html: `<p>Beim Zählen von Fristen passieren immer wieder dieselben Fehler — meist, weil unklar ist, welcher Tag mitzählt.</p><p><strong>Beginnt die Frist am Ereignistag oder am Folgetag?</strong> Bei vielen Fristen wird der Tag des auslösenden Ereignisses nicht mitgezählt, die Frist beginnt erst am Tag danach. Eine „14-Tage-Frist" ab einem Montag kann deshalb je nach Regelung am übernächsten Montag oder einen Tag früher enden. Wer den Starttag versehentlich mitzählt, kommt auf einen Tag zu wenig.</p><p><strong>Was, wenn das Fristende auf ein Wochenende oder einen Feiertag fällt?</strong> In vielen Bereichen verschiebt sich das Fristende dann auf den nächsten Werktag. Diese Verschiebung gilt aber nicht überall gleich — sie hängt von der jeweiligen Regelung ab.</p><p>Wichtig: Der Tagerechner ist ein Hilfsmittel zum Zählen, keine Rechtsberatung. Welche Frist konkret gilt, wie sie beginnt und ob sie sich verschiebt, ergibt sich aus dem jeweiligen Vertrag oder Gesetz. Bei rechtlich bedeutsamen Fristen — etwa Kündigung, Widerruf oder Einspruch — sollten Sie im Zweifel fachkundigen Rat einholen, statt sich allein auf eine berechnete Tageszahl zu verlassen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'So zählt dieser Rechner',
        text: 'Dieser Rechner zählt die Arbeitstage als Wochentage von Montag bis Freitag und zieht gesetzliche Feiertage nicht ab, weil diese je nach Bundesland verschieden sind. Standardmäßig wird die reine Differenz zwischen Start- und Enddatum gebildet; über den Schalter „Start + Endtag mitzählen" können Sie beide Randtage einbeziehen. Für eine feiertagsgenaue Planung — etwa von Urlaubstagen oder Lieferfristen — berücksichtigen Sie die Feiertage Ihres Bundeslandes zusätzlich selbst.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich die Tage zwischen zwei Daten?',
        antwort: 'Geben Sie Start- und Enddatum ein und der Rechner ermittelt automatisch die Differenz in Tagen. Standardmäßig wird der Starttag nicht mitgezählt. Aktivieren Sie „Start + Endtag mitzählen", wenn beide Tage zählen sollen.',
      },
      {
        frage: 'Werden Feiertage bei den Arbeitstagen berücksichtigt?',
        antwort: 'Nein, unser Rechner zählt als Arbeitstage alle Tage von Montag bis Freitag. Gesetzliche Feiertage werden nicht abgezogen, da diese je nach Bundesland unterschiedlich sind (9–13 pro Jahr). Ziehen Sie die Feiertage Ihres Bundeslandes manuell ab.',
      },
      {
        frage: 'Soll ich Start- und Endtag mitzählen?',
        antwort: 'Das hängt vom Anwendungsfall ab. Bei Fristen (z. B. Kündigungsfrist) wird der Starttag üblicherweise nicht mitgezählt. Bei Urlaubsberechnungen oder Veranstaltungsdauern zählen Start- und Endtag meist mit. Im Zweifel prüfen Sie die geltenden Regelungen.',
      },
      {
        frage: 'Wie viele Arbeitstage hat ein Jahr?',
        antwort: 'Ein normales Jahr hat ca. 261 Arbeitstage (365 minus 104 Wochenendtage). Abzüglich gesetzlicher Feiertage (je nach Bundesland 9–13) bleiben ca. 248–252 Arbeitstage. Ein Schaltjahr hat 262 Arbeitstage vor Feiertagsabzug.',
      },
      {
        frage: 'Was ist ein Schaltjahr und warum gibt es sie?',
        antwort: 'Ein Schaltjahr hat 366 statt 365 Tage — der zusätzliche Tag (29. Februar) gleicht die Differenz zwischen Kalenderjahr und Sonnenjahr aus. Ein Sonnenjahr (Erdumlauf um die Sonne) dauert rund 365,2422 Tage. Würde man das ignorieren, würden die Jahreszeiten über Jahrhunderte aus dem Kalender wandern. Die Regel: Schaltjahr ist jedes durch 4 teilbare Jahr — Ausnahme: durch 100 teilbar = kein Schaltjahr, Ausnahme von der Ausnahme: durch 400 teilbar = doch Schaltjahr. Konkret: 2024 ja, 2025 nein, 2026 nein, 2027 nein, 2028 ja. Das Jahr 2000 war Schaltjahr (durch 400), 1900 und 2100 sind keine. Diese Regelung wurde 1582 mit dem Gregorianischen Kalender eingeführt und reduziert den Drift gegen das Sonnenjahr auf rund 1 Tag in 3.000 Jahren.',
      },
      {
        frage: 'Wie viele Tage liegen zwischen zwei Geburtstagen?',
        antwort: 'In normalen Jahren liegen genau 365 Tage zwischen zwei Geburtstagen, in Schaltjahren 366 — sofern der 29. Februar im Zeitraum liegt. Wer auf der Suche nach „Wie viele Tage bin ich alt?" ist: Geben Sie das Geburtsdatum als Start und das heutige Datum als Ende ein. Bei einem 30-Jährigen sind das rund 10.957 Tage, bei einem 50-Jährigen 18.262 Tage, bei einem 80-Jährigen rund 29.220 Tage — die Schwankungen entstehen durch die Zahl der dazwischenliegenden Schaltjahre. Beliebt: der eigene 10.000., 20.000. oder 30.000. Lebenstag als Anlass — den 10.000. Tag erreichen Sie mit 27 Jahren und etwa 5 Monaten.',
      },
      {
        frage: 'Wirkt sich die Sommerzeit auf die Tageberechnung aus?',
        antwort: 'Auf reine Tagezählungen nicht — ein Kalendertag bleibt ein Kalendertag, unabhängig davon, ob er 23, 24 oder 25 Stunden hat. Auf Stunden-/Minutengenauigkeit aber sehr wohl: Am letzten Sonntag im März fehlt eine Stunde (Uhren springen 2:00 → 3:00), am letzten Sonntag im Oktober kommt eine zurück (3:00 → 2:00). Wer Tage in Stunden umrechnet und der Zeitraum überschneidet sich mit einer Umstellung, muss eine Stunde manuell addieren oder abziehen. Beispiel: Vom 28. März 0:00 Uhr bis 28. März 24:00 Uhr in einem Sommerzeit-Beginn-Jahr sind es 23 Stunden, nicht 24. Bei mehrtägigen Zeiträumen über die Umstellung hinweg gleichen sich die +1 und −1 jährlich aus.',
      },
      {
        frage: 'Wie weit zurück oder voraus kann der Tagerechner rechnen?',
        antwort: 'Der Rechner unterstützt Daten von etwa 1900 bis 2100 zuverlässig. Innerhalb dieses Bereichs werden Schaltjahr-Regel, Monatslängen und Wochentag-Berechnung korrekt berücksichtigt. Für historische Daten vor 1582 (Einführung des Gregorianischen Kalenders) liefert der Rechner zwar einen mathematisch korrekten Tag-Differenzwert, aber das damals real verwendete Datum (Julianischer Kalender) weicht ab — vom 4. auf den 15. Oktober 1582 wurde damals 10 Tage übersprungen. Für rein kalendarische Tagezählung im Alltag (Geburtstag, Vertragslaufzeit, Projektplanung über Jahrzehnte) ist der Rechner ohne Einschränkung nutzbar.',
      },
    ],
    quellen: [
      { titel: '§ 187 BGB: Fristbeginn', url: 'https://www.gesetze-im-internet.de/bgb/__187.html' },
      { titel: '§ 188 BGB: Fristende', url: 'https://www.gesetze-im-internet.de/bgb/__188.html' },
      { titel: 'ISO 8601: Datums- und Zeitformat-Standard', hinweis: 'Internationaler Standard für Kalenderdaten, Wochennummerierung, Zeiträume; in Deutschland als DIN ISO 8601 übernommen' },
    ],
  },
  {
    slug: 'rabattrechner',
    letzteAktualisierung: '2026-06-20',
    titel: 'Rabattrechner',
    beschreibung: 'Rabatt berechnen: Endpreis, Ersparnis in Euro, Rabatt in Prozent & Doppelrabatt — mit Rechenweg.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Rabattrechner — Rabatt in Euro berechnen',
    metaDescription: 'Rabattrechner 2026 ✓ Endpreis nach Rabatt ✓ Ersparnis in Euro ✓ Doppelrabatt berechnen ✓ Mit Rechenweg ✓ Kostenlos. ✓ Mit KI-Erklärung.',
    keywords: ['rabattrechner', 'rabatt berechnen', 'rabatt in euro', 'endpreis berechnen', 'doppelrabatt', 'rabatt prozent', 'ersparnis berechnen', 'sale rechner', 'angebot berechnen', 'preisnachlass berechnen'],
    icon: '🏷️',
    beispiel: 'Beispiel: Ein Produkt kostet 149,99 € und ist um 20% reduziert. Ersparnis: 149,99 × 20 ÷ 100 = 30,00 €. Endpreis: 149,99 − 30,00 = 119,99 €.',
    faq: [
      {
        frage: 'Wie berechne ich einen Rabatt in Euro?',
        antwort: 'Multiplizieren Sie den Originalpreis mit dem Rabatt-Prozentsatz und teilen durch 100. Beispiel: 149,99 € mit 20% Rabatt: 149,99 × 20 ÷ 100 = 30,00 € Ersparnis. Endpreis: 149,99 − 30,00 = 119,99 €.',
      },
      {
        frage: 'Wie viel Prozent Rabatt bekomme ich?',
        antwort: 'Berechnen Sie die Ersparnis (Originalpreis minus reduzierter Preis), teilen Sie durch den Originalpreis und multiplizieren mit 100. Beispiel: Von 80 € auf 60 € = (80 − 60) ÷ 80 × 100 = 25% Rabatt.',
      },
      {
        frage: 'Warum sind 20% + 10% Rabatt nicht 30%?',
        antwort: 'Weil der zweite Rabatt auf den bereits reduzierten Preis berechnet wird, nicht auf den Originalpreis. Beispiel: 100 € − 20% = 80 €. Dann 80 € − 10% = 72 €. Gesamtrabatt: 28%, nicht 30%. Dieses Prinzip heißt multiplikativer Rabatt.',
      },
      {
        frage: 'Wie berechne ich den Originalpreis aus dem reduzierten Preis?',
        antwort: 'Teilen Sie den reduzierten Preis durch (1 − Rabatt ÷ 100). Beispiel: Der Endpreis ist 75 € bei 25% Rabatt. Originalpreis = 75 ÷ 0,75 = 100 €.',
      },
      {
        frage: 'Was ist Skonto und wie berechne ich es?',
        antwort: 'Skonto ist ein Preisnachlass bei schneller Zahlung, typischerweise 2–3% bei Zahlung innerhalb von 10–14 Tagen. Berechnung wie ein normaler Rabatt: 1.000 € Rechnung mit 2% Skonto = 1.000 × 0,98 = 980 €. Ersparnis: 20 €.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Rabatt berechnen — der Prozent-Abzug vom Preis',
        html: `<p>Ein Rabatt ist ein prozentualer Nachlass auf einen Preis. Um den Endpreis zu finden, zieht man den Rabattanteil vom Originalpreis ab. Die Formel lautet: Endpreis = Originalpreis × (1 − Rabatt ÷ 100). Ein Rabatt von 20 Prozent bedeutet also, dass 80 Prozent des Preises übrig bleiben. Die <strong>Ersparnis</strong> in Euro ist die Differenz zwischen Original- und Endpreis.</p><p>In der Praxis sind zwei Fragen häufig: Wie viel zahle ich nach einem bekannten Rabatt — und wie viel Prozent Rabatt sind es eigentlich, wenn ein Preis von X auf Y gesenkt wurde? Beides rechnet dieser Rechner aus und zeigt den vollständigen Rechenweg. Wichtig ist, immer zu unterscheiden zwischen dem Prozent-Rabatt (relativer Nachlass) und der Ersparnis in Euro (absoluter Betrag): 20 Prozent auf 50 Euro sind nur 10 Euro, 20 Prozent auf 500 Euro dagegen 100 Euro. Für die Beurteilung eines Angebots zählt am Ende immer der Endpreis, nicht die Prozentzahl auf dem Schild.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '20 % Rabatt auf 80 €',
        schritte: [
          { label: 'Originalpreis', formel: 'Ausgangspreis', ergebnis: '80,00 €' },
          { label: 'Rabattsatz', formel: 'prozentualer Nachlass', ergebnis: '20 %' },
          { label: 'Ersparnis', formel: '80 € × 20 ÷ 100', ergebnis: '16,00 €' },
          { label: 'Endpreis', formel: '80 € − 16 €', ergebnis: '64,00 €' },
        ],
        fazit: 'Bei 20 Prozent Rabatt auf 80 Euro sparen Sie 16 Euro und zahlen 64 Euro. Der Rechenweg ist immer gleich: Erst die Ersparnis bestimmen (Preis mal Rabatt geteilt durch 100), dann vom Originalpreis abziehen. Wer schneller rechnen will, nutzt den verbleibenden Anteil: 20 Prozent Rabatt heißt, 80 Prozent bleiben übrig — also einfach 80 Euro mal 0,8. Beide Wege führen zu denselben 64 Euro. Diese Über-den-Daumen-Methode hilft im Laden, wenn kein Taschenrechner zur Hand ist: 10 Prozent sind ein Zehntel des Preises, 20 Prozent das Doppelte davon, 5 Prozent die Hälfte von 10 Prozent. So lässt sich der ungefähre Endpreis auch im Kopf abschätzen, bevor man an der Kasse steht. Gerade bei runden Rabattsätzen wie 10, 20, 25 oder 50 Prozent gelingt die Kopfrechnung besonders leicht, weil sich der Preis dann durch glatte Teiler ergibt.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Reduziert von 250 € auf 200 € — wie viel Prozent?',
        schritte: [
          { label: 'Originalpreis', formel: 'vorher', ergebnis: '250,00 €' },
          { label: 'Neuer Preis', formel: 'nachher', ergebnis: '200,00 €' },
          { label: 'Ersparnis', formel: '250 € − 200 €', ergebnis: '50,00 €' },
          { label: 'Rabatt in Prozent', formel: '50 € ÷ 250 € × 100', ergebnis: '20 %' },
        ],
        fazit: 'Wird ein Preis von 250 auf 200 Euro gesenkt, sind das 20 Prozent Rabatt — nicht 25. Der häufige Fehler: die Ersparnis (50 Euro) auf den neuen Preis (200 Euro) zu beziehen, das ergäbe fälschlich 25 Prozent. Maßgeblich ist immer der Originalpreis als Basis. Die Formel lautet: Ersparnis geteilt durch Originalpreis mal 100. Diese Rückrechnung ist nützlich, um Streichpreis-Angebote zu prüfen: Steht „statt 250 € nur 200 €" am Regal, sehen Sie mit einem Griff, ob der angepriesene Rabatt stimmt. Umgekehrt lässt sich aus Endpreis und Rabatt auch der Originalpreis zurückrechnen — Endpreis geteilt durch den verbleibenden Anteil, hier 200 Euro geteilt durch 0,8 ergibt wieder 250 Euro.',
      },
      {
        typ: 'tabelle',
        titel: 'Rabatt-Schnelltabelle (bei 100 € Originalpreis)',
        kopf: ['Rabatt', 'Ersparnis', 'Endpreis'],
        zeilen: [
          ['10 %', '10,00 €', '90,00 €'],
          ['20 %', '20,00 €', '80,00 €'],
          ['25 %', '25,00 €', '75,00 €'],
          ['30 %', '30,00 €', '70,00 €'],
          ['40 %', '40,00 €', '60,00 €'],
          ['50 %', '50,00 €', '50,00 €'],
          ['70 %', '70,00 €', '30,00 €'],
        ],
        fussnote: 'Werte für einen Originalpreis von 100 €. Für andere Preise proportional umrechnen: Bei 250 € Originalpreis sind 20 Prozent dann 50 € Ersparnis. Die Tabelle macht deutlich, dass erst hohe Rabattsätze ab etwa 30 bis 40 Prozent den Preis spürbar senken; ein „10 Prozent"-Gutschein klingt gut, bewegt aber bei kleinen Beträgen wenig.',
      },
      {
        typ: 'text',
        titel: 'Mehrere Rabatte: warum man NICHT addiert',
        html: `<p>Ein verbreiteter Irrtum: Wenn auf einen Artikel erst 20 Prozent Sale und dann noch einmal 10 Prozent per Gutschein gewährt werden, ergibt das keine 30 Prozent. Der zweite Rabatt wird nämlich nicht auf den Originalpreis berechnet, sondern auf den bereits reduzierten Preis. Mehrere Rabatte wirken deshalb <strong>multiplikativ</strong>, nicht additiv — der Gesamtrabatt fällt immer kleiner aus als die Summe der Einzelrabatte.</p><p>Rechnerisch multipliziert man die verbleibenden Anteile: 20 Prozent Rabatt lassen 80 Prozent übrig (Faktor 0,8), 10 Prozent lassen 90 Prozent übrig (Faktor 0,9). Zusammen ergibt 0,8 × 0,9 = 0,72 — es bleiben also 72 Prozent des Preises, der Gesamtrabatt beträgt 28 Prozent. Die Reihenfolge spielt dabei keine Rolle: ob erst 20 und dann 10 Prozent oder umgekehrt, das Ergebnis ist identisch. Je mehr Einzelrabatte kombiniert werden, desto größer wird die Lücke zur naiven Summe. Wer den Gesamtrabatt korrekt wissen will, rechnet die Schritte immer nacheinander durch — genau das übernimmt der Doppelrabatt-Modus des Rechners.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '20 % + zusätzlich 10 % (multiplikativ)',
        schritte: [
          { label: 'Originalpreis', formel: 'Ausgangspreis', ergebnis: '100,00 €' },
          { label: 'Nach 20 % Rabatt', formel: '100 € × 0,80', ergebnis: '80,00 €' },
          { label: 'Nach weiteren 10 %', formel: '80 € × 0,90', ergebnis: '72,00 €' },
          { label: 'Gesamtrabatt', formel: '(100 − 72) ÷ 100 × 100', ergebnis: '28 % (nicht 30 %)' },
        ],
        fazit: 'Aus 20 Prozent plus 10 Prozent werden nicht 30, sondern 28 Prozent Gesamtrabatt. Der zweite Nachlass von 10 Prozent greift nur noch auf die 80 Euro, die nach dem ersten Rabatt übrig sind — also auf 8 Euro statt auf 10. So entsteht die Differenz. Der Effekt ist umso größer, je höher die kombinierten Rabatte sind: 50 Prozent plus 50 Prozent ergeben keine 100, sondern nur 75 Prozent — der Artikel ist nie geschenkt. Für Verbraucher heißt das: Ein „Extra-10-Prozent-Gutschein auf alles, auch auf Sale-Ware" bringt real weniger, als die Werbung suggeriert. Wer zwei Aktionen kombiniert, sollte den Endpreis immer konkret nachrechnen, statt die Prozente im Kopf zu addieren.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Skonto: 2 % bei Zahlung in 14 Tagen',
        schritte: [
          { label: 'Rechnungsbetrag', formel: 'Bruttobetrag', ergebnis: '1.000,00 €' },
          { label: 'Skontosatz', formel: 'bei Zahlung in 14 Tagen', ergebnis: '2 %' },
          { label: 'Skonto-Ersparnis', formel: '1.000 € × 2 ÷ 100', ergebnis: '20,00 €' },
          { label: 'Zahlbetrag', formel: '1.000 € − 20 €', ergebnis: '980,00 €' },
        ],
        fazit: 'Skonto ist ein Preisnachlass für schnelle Zahlung und rechnet sich wie ein normaler Rabatt: 2 Prozent auf eine Rechnung von 1.000 Euro sind 20 Euro Ersparnis, der Zahlbetrag sinkt auf 980 Euro. Was nach wenig klingt, ist aufs Jahr gerechnet erheblich: Wer 2 Prozent Skonto nutzt, um statt nach 30 schon nach 14 Tagen zu zahlen, spart die 2 Prozent für 16 vorgezogene Tage — hochgerechnet entspricht das einer Rendite von deutlich über 40 Prozent pro Jahr. Für Unternehmen lohnt es sich daher fast immer, Skonto zu ziehen, selbst wenn dafür kurz der Kontokorrentkredit bemüht werden müsste. Vor dem Ziehen lohnt aber ein Blick auf die Skontofrist im Vertrag — wird sie versäumt, ist der volle Betrag fällig. Skonto wird stets vom Rechnungsbetrag berechnet, nicht von einem bereits rabattierten Zwischenpreis.',
      },
      {
        typ: 'text',
        titel: 'UVP, Streichpreis und psychologische Tricks',
        html: `<p>Nicht jeder ausgewiesene Rabatt ist ein echter Preisvorteil. Die <strong>UVP</strong> (unverbindliche Preisempfehlung des Herstellers) liegt oft deutlich über dem Preis, zu dem ein Produkt ohnehin schon verkauft wird. Wirbt ein Händler mit „40 Prozent unter UVP", kann der Straßenpreis trotzdem nur wenig günstiger sein als üblich. Der durchgestrichene <strong>Streichpreis</strong> daneben ist nicht immer ein realer früherer Verkaufspreis.</p><p>Hinzu kommen psychologische Effekte: Ein hoher Ausgangspreis lässt den reduzierten Preis als großes Schnäppchen erscheinen (Ankereffekt), zeitlich begrenzte Aktionen erzeugen Kaufdruck, und runde Rabatt-Prozente wirken großzügiger, als sie sind. Seriöse Orientierung gibt nur der Vergleich des Endpreises mit dem tatsächlichen Marktpreis — etwa über Preisvergleichsportale oder die eigene Preisbeobachtung über einige Wochen. Eine EU-Regel verpflichtet Händler inzwischen, bei Rabattaktionen den niedrigsten Preis der letzten 30 Tage als Bezugsgröße anzugeben; dieser Wert ist aussagekräftiger als ein beliebiger Streichpreis. Wer regelmäßig kauft, dem hilft ein kurzer Preischeck vor dem Klick — oft war der vermeintliche Aktionspreis schon Tage zuvor genauso verfügbar. Entscheidend bleibt: nicht der Rabatt, sondern der Endpreis.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Echter Rabatt vs. hochgesetzter Streichpreis',
        spalteA: 'Echter Rabatt',
        spalteB: 'Hochgesetzter Streichpreis',
        zeilen: [
          { kriterium: 'Bezugsgröße', a: 'tatsächlicher früherer Verkaufspreis', b: 'künstlich hohe UVP oder nie verlangter Preis' },
          { kriterium: 'Endpreis vs. Markt', a: 'liegt unter dem üblichen Marktpreis', b: 'kaum günstiger als sonst' },
          { kriterium: '30-Tage-Tiefstpreis', a: 'Rabatt darauf bezogen', b: 'Streichpreis blendet ihn aus' },
          { kriterium: 'Erkennbar durch', a: 'Preisvergleich, eigene Beobachtung', b: 'auffällig hoher „statt"-Preis' },
          { kriterium: 'Worauf achten', a: 'der Endpreis zählt', b: 'Prozentzahl als Lockmittel' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Typische Rabatt-Aktionen — neutral eingeordnet',
        werte: [
          { label: 'Black Friday / Cyber Monday', wert: 'Ende November', hinweis: 'viele Aktionen, aber nicht immer der echte Tiefstpreis des Jahres' },
          { label: 'Saison-Schlussverkauf', wert: '30–70 %', hinweis: 'Mode und Saisonware, oft echte Nachlässe gegen Saisonende' },
          { label: 'Gutscheincodes', wert: '5–20 %', hinweis: 'wirken multiplikativ auf bereits reduzierte Preise' },
          { label: 'Mengenangebot „3 für 2"', wert: '≈ 33 %', hinweis: 'nur ein Vorteil bei tatsächlichem Bedarf' },
          { label: 'Skonto (B2B)', wert: '2–3 %', hinweis: 'bei Zahlung in 10–14 Tagen' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Rabatte richtig bewerten',
        punkte: [
          'Auf den Endpreis schauen, nicht auf die Rabatt-Prozente.',
          'Den reduzierten Preis mit dem tatsächlichen Marktpreis vergleichen, nicht mit der UVP.',
          'Mehrere Rabatte nacheinander rechnen, nie die Prozente addieren.',
          'Den niedrigsten Preis der letzten 30 Tage als ehrliche Bezugsgröße heranziehen.',
          'Versandkosten und Zusatzkosten in den Endpreis einrechnen.',
          'Bei Mengenangeboten den echten Stückpreis ausrechnen.',
          'Skonto bei Rechnungen nutzen — die Jahresrendite ist meist hoch.',
          'Sich von Countdown-Timern und „nur heute" nicht zu Spontankäufen drängen lassen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Mehrere Rabatte immer nacheinander rechnen',
        text: 'Die wichtigste Faustregel bei kombinierten Rabatten: niemals die Prozente addieren, sondern Schritt für Schritt rechnen. Multiplizieren Sie die verbleibenden Anteile — 20 Prozent Rabatt bedeuten Faktor 0,8, weitere 15 Prozent Faktor 0,85, zusammen 0,8 × 0,85 = 0,68, also 32 Prozent Gesamtrabatt statt der naiven 35. Im Kopf geht das selten sauber auf, deshalb lohnt der Doppelrabatt-Modus des Rechners. Praktisch wichtig wird das bei „Extra-Gutschein auf Sale-Ware" oder gestaffelten Aktionen: Der reale Vorteil ist stets etwas kleiner als beworben. Wer den Endpreis konkret ausrechnet, trifft die bessere Kaufentscheidung als jemand, der sich von der addierten Prozentsumme blenden lässt.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Der Endpreis zählt, nicht der Streichpreis',
        text: 'Ein hoher durchgestrichener Preis macht ein Angebot nicht automatisch gut. Streichpreise und UVP sind nicht immer der echte Marktpreis — manchmal wird der Ausgangspreis nur angesetzt, damit der Rabatt größer wirkt. Aussagekräftig ist allein der Vergleich des Endpreises mit dem, was das Produkt sonst tatsächlich kostet. Hilfreich sind Preisvergleichsportale und die seit der EU-Preisangabenregel verpflichtende Angabe des niedrigsten Preises der letzten 30 Tage. Die Beispielwerte auf dieser Seite dienen der Veranschaulichung der Rechenwege; konkrete Rabattaktionen und Preise unterscheiden sich nach Händler und Zeitpunkt. Eine ruhige Minute zum Nachrechnen schützt zuverlässiger vor Fehlkäufen als jede zeitlich begrenzte Aktion. Lassen Sie sich nicht von der Prozentzahl, sondern vom Endpreis leiten.',
      },
    ],
    quellen: [
      { titel: 'Rabatt- & Skonto-Berechnung', hinweis: 'Endpreis = Preis × (1 − Rabatt/100); Rabatt in % = Ersparnis ÷ Originalpreis × 100; mehrere Rabatte wirken multiplikativ, nicht additiv.' },
    ],
  },
  {
    slug: 'countdown',
    letzteAktualisierung: '2026-06-26',
    titel: 'Countdown-Rechner',
    beschreibung: 'Wie viele Tage bis Weihnachten, Ostern, Silvester oder Ihrem Geburtstag? Live-Countdown mit Sekunden-Anzeige.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Countdown — Tage bis Weihnachten & Ostern',
    metaDescription: 'Countdown-Rechner: Wie viele Tage bis Weihnachten, Ostern, Silvester oder Ihrem Geburtstag? Live-Countdown mit Tagen, Stunden und Sekunden.',
    keywords: ['countdown rechner', 'wie viele tage bis weihnachten', 'tage bis ostern', 'countdown silvester', 'tage bis sommerferien', 'tage zähler', 'countdown timer', 'tage bis geburtstag', 'wie lange noch bis weihnachten', 'countdown online'],
    icon: '⏳',
    beispiel: 'Beispiel-Stichtag 5. April 2026: bis Weihnachten (24. Dezember) sind es noch 263 Tage, ca. 37 Wochen. Im Live-Rechner aktualisiert sich der Wert sekundengenau.',
    faq: [
      {
        frage: 'Wie viele Tage sind es noch bis Weihnachten?',
        antwort: 'Der Countdown-Rechner zeigt Ihnen in Echtzeit die verbleibenden Tage, Stunden, Minuten und Sekunden bis Weihnachten (24. Dezember). Die Anzeige aktualisiert sich jede Sekunde automatisch.',
      },
      {
        frage: 'Wann ist Ostern dieses Jahr?',
        antwort: 'Das Osterdatum wird nach dem Gauss-Algorithmus berechnet und variiert jedes Jahr. Der Rechner zeigt automatisch das nächste Osterdatum an und zählt die verbleibende Zeit herunter.',
      },
      {
        frage: 'Kann ich ein eigenes Datum für den Countdown eingeben?',
        antwort: 'Ja, klicken Sie auf „Eigenes Datum" und geben Sie Ihr Wunschdatum ein. Optional können Sie eine Bezeichnung vergeben (z. B. „Mein Geburtstag"). Der Countdown startet sofort.',
      },
      {
        frage: 'Wie genau ist der Countdown?',
        antwort: 'Der Countdown aktualisiert sich jede Sekunde und ist auf die Sekunde genau. Die Berechnung basiert auf der aktuellen Systemzeit Ihres Geräts.',
      },
      {
        frage: 'Funktioniert der Countdown auch auf dem Handy?',
        antwort: 'Ja, der Countdown-Rechner ist vollständig responsiv und funktioniert auf allen Geräten — Smartphone, Tablet und Desktop. Die Live-Anzeige tickt auch mobil sekundengenau.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist ein Countdown-Rechner?',
        html: `<p>Ein <strong>Countdown-Rechner</strong> zeigt in Echtzeit, wie viel Zeit bis zu einem bestimmten Datum verbleibt — heruntergezählt auf Tage, Stunden, Minuten und Sekunden. Die Anzeige aktualisiert sich jede Sekunde, sodass man die Vorfreude auf Weihnachten, den Urlaub oder einen persönlichen Termin förmlich ticken sieht.</p><p>Die Rechnung dahinter ist denkbar einfach: <strong>verbleibende Zeit = Zieldatum − aktuelle Uhrzeit</strong>. Weil der Rechner die Systemzeit Ihres Geräts nutzt, ist das Ergebnis sekundengenau und immer aktuell. Voreingestellt sind beliebte Anlässe wie Weihnachten, Silvester, Ostern oder Halloween; daneben lässt sich jedes eigene Datum eintragen.</p><p>Für die Differenz zwischen zwei <strong>festen</strong> Daten — etwa zur Fristberechnung — ist dagegen der <a href="/alltag/tagerechner">Tagerechner</a> das passende Werkzeug. Der Countdown blickt immer von jetzt nach vorn.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Tage bis Weihnachten',
        schritte: [
          { label: 'Beispiel-Stichtag (heute)', formel: '5. April 2026', ergebnis: 'Start' },
          { label: 'Zieldatum', formel: '24. Dezember 2026', ergebnis: 'Weihnachten' },
          { label: 'Differenz in Tagen', formel: '24.12. − 5.4.', ergebnis: '263 Tage' },
          { label: 'In Wochen', formel: '263 ÷ 7', ergebnis: '~37,6 Wochen' },
        ],
        fazit: 'Vom Beispiel-Stichtag 5. April 2026 sind es noch 263 Tage bis Weihnachten — rund 37,6 Wochen. Im echten Rechner aktualisiert sich dieser Wert sekundengenau, weil er die aktuelle Uhrzeit Ihres Geräts vom Zieldatum abzieht. Einen Tag später wären es 262 Tage.',
      },
      {
        typ: 'tabelle',
        titel: 'Tage bis gängige Anlässe (Beispiel-Stichtag 5.4.2026)',
        kopf: ['Anlass', 'Datum', 'Tage ab 5.4.2026'],
        zeilen: [
          ['Sommerferien (ca.)', '1. Juli 2026', '87 Tage'],
          ['Halloween', '31. Oktober 2026', '209 Tage'],
          ['Nikolaus', '6. Dezember 2026', '245 Tage'],
          ['Weihnachten', '24. Dezember 2026', '263 Tage'],
          ['Silvester', '31. Dezember 2026', '270 Tage'],
        ],
        fussnote: 'Tage gerechnet ab dem Beispiel-Stichtag 5. April 2026. Im Live-Rechner verschiebt sich jeder Wert täglich um einen Tag nach unten; nach dem jeweiligen Datum springt der Countdown automatisch auf das nächste Vorkommen im Folgejahr.',
      },
      {
        typ: 'text',
        titel: 'Zeiteinheiten umrechnen: Tage, Stunden, Sekunden',
        html: `<p>Eine verbleibende Zeitspanne lässt sich in ganz unterschiedlichen Einheiten ausdrücken — und genau das macht ein Countdown anschaulich. Dieselbe Wartezeit wirkt in <strong>Tagen</strong> überschaubar, in <strong>Sekunden</strong> riesig: 263 Tage sind über 22 Millionen Sekunden.</p><p>Die Umrechnung folgt festen Faktoren: Ein Tag hat 24 Stunden, eine Stunde 60 Minuten, eine Minute 60 Sekunden. Ein Tag entspricht damit <strong>86.400 Sekunden</strong>, eine Woche 604.800. Wer von Tagen auf Wochen umrechnet, teilt durch 7; für Stunden multipliziert man mit 24.</p><p>Der Live-Ticker nutzt genau diese Kette: Er bestimmt die Sekundendifferenz zum Zieldatum und rechnet sie für die Anzeige in Tage, Stunden, Minuten und Sekunden zurück. Deshalb läuft die Sekundenstelle sichtbar herunter, während sich die Tage nur einmal um Mitternacht ändern.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 263 Tage in kleinere Einheiten',
        schritte: [
          { label: 'Ausgangswert', formel: '263 Tage', ergebnis: '263 Tage' },
          { label: 'In Stunden', formel: '263 × 24', ergebnis: '6.312 Stunden' },
          { label: 'In Minuten', formel: '6.312 × 60', ergebnis: '378.720 Minuten' },
          { label: 'In Sekunden', formel: '378.720 × 60', ergebnis: '22.723.200 Sekunden' },
        ],
        fazit: 'Dieselbe Wartezeit lässt sich in beliebige Einheiten ausdrücken: 263 Tage sind gut 6.300 Stunden oder über 22 Millionen Sekunden. Der Live-Countdown zeigt genau diese Sekunden herunterlaufen — das macht das Warten greifbar.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Schaltjahre zählen automatisch mit',
        text: 'Ein Schaltjahr hat 366 statt 365 Tage — der zusätzliche 29. Februar gleicht aus, dass ein Erdumlauf rund 365,2422 Tage dauert. Schaltjahr ist ein Jahr, das durch 4 teilbar ist, außer es ist durch 100, aber nicht durch 400 teilbar (2000 war ein Schaltjahr, 1900 nicht). Liegt der 29. Februar im Countdown-Zeitraum, zählt der Rechner ihn automatisch mit, weil er mit echten Kalenderdaten statt mit pauschalen 365 Tagen rechnet.',
      },
      {
        typ: 'text',
        titel: 'Schaltjahre, Zeitzonen und Sommerzeit',
        html: `<p>Zwei Feinheiten beeinflussen jede Datumsrechnung. Erstens die <strong>Schaltjahre</strong>: Alle vier Jahre schiebt der 29. Februar einen zusätzlichen Tag ein, damit der Kalender im Takt mit dem Sonnenjahr bleibt. Liegt dieser Tag im Countdown-Zeitraum, zählt der Rechner ihn automatisch mit, weil er mit echten Kalenderdaten statt mit pauschalen 365 Tagen arbeitet.</p><p>Zweitens die <strong>Zeitzone und Sommerzeit</strong>: Der Countdown nutzt die lokale Zeit Ihres Geräts. Bei der Umstellung auf Sommer- oder Winterzeit verschiebt sich ein Tag einmalig um eine Stunde — für die Tagesanzeige unerheblich, für sekundengenaue Planung über Zeitzonen hinweg aber gut zu wissen.</p><p>Wer die exakte Uhrzeit eines Ereignisses berechnen oder Zeitspannen addieren möchte, findet im <a href="/alltag/uhrzeitrechner">Uhrzeitrechner</a> das spezialisierte Werkzeug dafür.</p>`,
      },
      {
        typ: 'text',
        titel: 'Ostern und die beweglichen Feiertage',
        html: `<p>Die meisten Countdown-Ziele haben ein festes Datum — Weihnachten am 24. Dezember, Silvester am 31. Dezember. <strong>Ostern</strong> dagegen ist ein <strong>beweglicher Feiertag</strong>: Es fällt auf den ersten Sonntag nach dem ersten Frühlingsvollmond und kann zwischen dem 22. März und dem 25. April liegen.</p><p>Der Rechner bestimmt das Datum mit dem <strong>Gauß-Algorithmus</strong> für den gregorianischen Kalender — derselben Methode, die Carl Friedrich Gauß im 19. Jahrhundert formulierte. Von Ostern hängen weitere Termine ab: Christi Himmelfahrt (39 Tage danach), Pfingsten (49 Tage) und Fronleichnam (60 Tage) verschieben sich entsprechend mit.</p><p>Für einen Countdown bedeutet das: Das Zieldatum wird nicht fest hinterlegt, sondern jedes Jahr neu berechnet. So zeigt der Rechner immer das nächste tatsächliche Osterdatum an, ohne dass es jemand manuell pflegen müsste.</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Stolperfallen bei der Datumsrechnung',
        html: `<p>Beim Zählen von Tagen schleichen sich typische Fehler ein. Der häufigste ist der <strong>Off-by-one-Fehler</strong>: Zählt man den Start- oder den Zieltag mit? Ein Countdown rechnet die <strong>volle Differenz</strong> bis zum Zieldatum — der heutige Tag zählt nur anteilig, je nach Uhrzeit. Deshalb kann „noch 5 Tage" am Morgen und am Abend dieselbe Tageszahl, aber unterschiedlich viele Stunden bedeuten.</p><p>Eine zweite Falle sind <strong>Monatslängen</strong>: Nicht jeder Monat hat 30 Tage, der Februar mal 28, mal 29. Wer im Kopf grob rechnet, verschätzt sich schnell um ein, zwei Tage. Der Rechner umgeht das, weil er mit echten Kalenderdaten arbeitet.</p><p>Drittens die <strong>Zeitumstellung</strong>: In den Nächten der Sommer- und Winterzeitumstellung hat ein Tag 23 beziehungsweise 25 Stunden. Für die Tagesanzeige spielt das keine Rolle, für eine sekundengenaue Stundenzählung über die Umstellung hinweg aber schon.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Countdown-Rechner oder Tagerechner?',
        spalteA: 'Countdown-Rechner',
        spalteB: 'Tagerechner',
        zeilen: [
          { kriterium: 'Frage', a: 'Wie lange noch bis …?', b: 'Wie viele Tage zwischen zwei Daten?' },
          { kriterium: 'Bezugspunkt', a: 'jetzt (live, sekundengenau)', b: 'zwei feste Daten' },
          { kriterium: 'Anzeige', a: 'läuft herunter, tickt', b: 'fester Differenzwert' },
          { kriterium: 'Werktage', a: 'nein (Brutto-Tage)', b: 'ja, mit Werktags-Option' },
          { kriterium: 'Typischer Einsatz', a: 'Vorfreude, Deadline-Ticker', b: 'Fristen, Alter, Zeiträume' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: eigenes Datum (Urlaubsbeginn)',
        schritte: [
          { label: 'Beispiel-Stichtag', formel: '5. April 2026', ergebnis: 'heute' },
          { label: 'Urlaubsbeginn', formel: '1. August 2026', ergebnis: 'Zieldatum' },
          { label: 'Verbleibende Tage', formel: '1.8. − 5.4.', ergebnis: '118 Tage' },
          { label: 'In Wochen', formel: '118 ÷ 7', ergebnis: '~16,9 Wochen' },
        ],
        fazit: 'Auch eigene Termine wie Urlaub, Hochzeit oder eine Projekt-Deadline lassen sich eintragen. Vom 5. April bis zum 1. August 2026 sind es 118 Tage, also knapp 17 Wochen. Eine optionale Bezeichnung hilft, mehrere Countdowns auseinanderzuhalten.',
      },
      {
        typ: 'tabelle',
        titel: 'Zeiteinheiten im Überblick',
        kopf: ['Einheit', 'entspricht', 'in Sekunden'],
        zeilen: [
          ['1 Minute', '60 Sekunden', '60'],
          ['1 Stunde', '60 Minuten', '3.600'],
          ['1 Tag', '24 Stunden', '86.400'],
          ['1 Woche', '7 Tage', '604.800'],
          ['1 Jahr (365 Tage)', '52,14 Wochen', '31.536.000'],
        ],
        fussnote: 'Ein gewöhnliches Jahr hat 365 Tage, ein Schaltjahr 366. Die Sekundenzahl eines Tages (86.400) ist die Basis jedes Live-Countdowns — der Rechner zählt sie sekundenweise herunter.',
      },
      {
        typ: 'text',
        titel: 'Anlässe und Anwendungen',
        html: `<p>Countdowns begleiten die beliebtesten Momente des Jahres. In der <strong>Vorweihnachtszeit</strong> zählen Familien die Tage bis Heiligabend, vor den <strong>Sommerferien</strong> fiebern Schüler dem ersten freien Tag entgegen, und vor <strong>Silvester</strong> tickt die Uhr bis Mitternacht. Auch Ostern, Nikolaus, Valentinstag und Halloween sind voreingestellt.</p><p>Mindestens ebenso nützlich sind persönliche Anlässe: der nächste <strong>Geburtstag</strong>, ein <strong>Hochzeitstag</strong>, der Beginn einer lang geplanten <strong>Reise</strong> oder das Ende eines Projekts. Ein benannter Countdown macht solche Ziele sichtbar und motiviert, weil der Fortschritt jeden Tag spürbar wird.</p><p>Im beruflichen Alltag helfen Countdowns bei <strong>Deadlines</strong>: Wie viele Wochen bleiben bis zur Abgabe, bis zum Launch, bis zum Messetermin? Wer dabei sein Alter in Tagen oder verbleibende Lebenswochen neugierig betrachtet, findet im <a href="/alltag/lebenszeit-rechner">Lebenszeit-Rechner</a> eine verwandte Perspektive.</p>`,
      },
      {
        typ: 'text',
        titel: 'Countdowns, die wirklich motivieren',
        html: `<p>Ein Countdown ist mehr als eine Spielerei — richtig genutzt, wird er zum <strong>Motivations-Werkzeug</strong>. Der Trick liegt im sichtbaren Fortschritt: Wenn die verbleibenden Wochen Stück für Stück schrumpfen, fühlt sich ein fernes Ziel plötzlich erreichbar an. Das funktioniert für Vorfreude genauso wie für Disziplin.</p><p>Besonders wirksam sind <strong>benannte</strong> Countdowns. „Noch 84 Tage" ist abstrakt; „Noch 84 Tage bis zum Halbmarathon" verknüpft die Zahl mit einem konkreten Vorhaben. Wer mehrere Ziele parallel verfolgt, legt für jedes einen eigenen Countdown mit eindeutiger Bezeichnung an.</p><p>Auch beim <strong>Lernen und Sparen</strong> hilft die Methode: Tage bis zur Prüfung, Wochen bis zum Reisebudget. Die Zahl erinnert täglich daran, dranzubleiben — und der Moment, in dem der Countdown null erreicht, ist die Belohnung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Vom Raketenstart in den Alltag',
        html: `<p>Das Wort <strong>Countdown</strong> stammt aus der Raumfahrt: Vor einem Raketenstart wird rückwärts gezählt — „zehn, neun, acht …" —, weil sich so jeder Arbeitsschritt einem festen Zeitpunkt vor dem Start zuordnen lässt. Diese Idee, die Zeit bis zu einem Ereignis sichtbar herunterzuzählen, hat sich längst in den Alltag verbreitet.</p><p>Heute begegnen uns Countdowns überall: in <strong>Webshops</strong> bis zum Angebotsende, in <strong>Apps</strong> bis zum nächsten Event, auf <strong>Einladungen</strong> bis zur Hochzeit. Der psychologische Effekt ist immer derselbe: Eine konkrete Zahl erzeugt mehr Dringlichkeit und Vorfreude als ein vages „bald".</p><p>Ein Online-Countdown überträgt dieses Prinzip auf beliebige Termine. Statt im Kopf zu rechnen, sieht man die verbleibende Zeit auf einen Blick — und kann sie jederzeit für ein neues Ziel anpassen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Ein Ereignis rückwärts planen',
        punkte: [
          'Zieldatum festlegen (Hochzeit, Umzug, Prüfung, Produktstart)',
          'Countdown setzen — verbleibende Wochen auf einen Blick',
          'Aufgaben rückwärts terminieren: Was muss X Wochen vorher fertig sein?',
          'Pufferzeiten einplanen, nicht bis zum letzten Tag durchtakten',
          'Für die Zählung echter Arbeitstage den Tagerechner mit Werktags-Option nutzen',
          'Wichtige Etappen als eigene Countdowns mit Bezeichnung anlegen',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Zeit-Eckwerte auf einen Blick',
        werte: [
          { label: '1 Tag', wert: '86.400 Sekunden', hinweis: 'Basis des Live-Tickers' },
          { label: '1 Woche', wert: '604.800 Sekunden', hinweis: '7 × 86.400' },
          { label: 'Schaltjahr', wert: '366 Tage', hinweis: 'alle 4 Jahre (29.02.)' },
          { label: 'Ostern-Spanne', wert: '22.3. – 25.4.', hinweis: 'Gauß-Algorithmus' },
          { label: 'Genauigkeit', wert: 'sekundengenau', hinweis: 'basiert auf Gerätezeit' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Brutto-Tage, kein Werktags-Rechner',
        text: 'Der Countdown rechnet mit der lokalen Zeit und Zeitzone Ihres Geräts — eine falsch gestellte Systemuhr verschiebt entsprechend das Ergebnis. Er zählt Brutto-Kalendertage, keine Arbeitstage: Wochenenden und Feiertage sind enthalten. Für die Zählung echter Werktage zwischen zwei festen Daten nutzen Sie den Tagerechner mit Werktags-Option. Die Anzeige dient der Orientierung und Vorfreude, nicht der rechtsverbindlichen Fristberechnung.',
      },
    ],
    quellen: [
      { titel: 'Physikalisch-Technische Bundesanstalt (PTB) — gesetzliche Zeit und Zeitumstellung in Deutschland', hinweis: 'Zeitzonen, Sommer-/Winterzeit' },
      { titel: 'Gregorianischer Kalender — Schaltjahresregel (durch 4, außer durch 100 und nicht durch 400)', hinweis: 'Kalender-Methodik' },
      { titel: 'Gaußsche Osterformel', hinweis: 'Berechnung des Ostersonntags (22. März bis 25. April)' },
    ],
  },
  {
    slug: 'lebenszeit-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Lebenszeit-Rechner',
    beschreibung: 'Wie viele Tage haben Sie bereits gelebt? Überraschende Fakten über Ihre Lebenszeit, Herzschläge und verbleibende Wochenenden.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Lebenszeit-Rechner — 1,5 Mrd. Herzschläge mit 40',
    metaDescription: 'Lebenszeit-Rechner: Mit 40 sind es rund 14.600 gelebte Tage, 1,5 Mrd. Herzschläge und über 13 Jahre Schlaf. Ihre Zahlen kostenlos berechnen.',
    keywords: ['lebenszeit rechner', 'wie viele tage habe ich gelebt', 'tage gelebt', 'lebenserwartung rechner', 'herzschläge berechnen', 'wie alt bin ich in tagen', 'lebenszeit statistik', 'verbleibende lebenszeit', 'alter in tagen', 'lebensuhr'],
    icon: '🧬',
    // W187: vorher ohne Stichtag („ca. 13.170 Tage“ = Stand 05.04.2026); Stichtag wie in den übrigen Beispielen.
    beispiel: 'Beispiel: Geboren am 15. März 1990, Stichtag 21.06.2026 → Sie haben 13.247 Tage gelebt, Ihr Herz hat bei 70 Schlägen pro Minute ca. 1,34 Milliarden Mal geschlagen.',
    faq: [
      {
        frage: 'Wie genau ist der Lebenszeit-Rechner?',
        antwort: 'Die Berechnung der gelebten Tage, Stunden und Minuten ist exakt auf den Tag genau. Die Angaben zu Schlafzeit, Smartphone-Nutzung und Herzschlägen sind statistische Durchschnittswerte und dienen als Orientierung — individuelle Werte können abweichen.',
      },
      {
        frage: 'Woher stammen die Daten zur Lebenserwartung?',
        // W187: vorher 78,5 / 83,2 Jahre (Sterbetafel 2022/2024)
        antwort: 'Die statistischen Lebenserwartungen (Männer: 78,8 Jahre, Frauen: 83,4 Jahre) basieren auf der aktuellen Sterbetafel 2023/2025 des Statistischen Bundesamtes (Destatis) für Deutschland. Die tatsächliche Lebenserwartung hängt von individuellen Faktoren wie Lebensstil und genetischer Veranlagung ab.',
      },
      {
        frage: 'Wie viele Herzschläge hat ein Mensch im Leben?',
        antwort: 'Bei durchschnittlich 70 Schlägen pro Minute schlägt das Herz etwa 100.000 Mal am Tag, 36,8 Millionen Mal im Jahr und rund 2,5 bis 3 Milliarden Mal im gesamten Leben. Der Rechner berechnet die Herzschläge basierend auf Ihrem tatsächlichen Alter.',
      },
      {
        frage: 'Kann ich das Ergebnis teilen?',
        antwort: 'Ja, über die Teilen-Funktion können Sie Ihr Ergebnis als Text kopieren oder den Link direkt über WhatsApp, soziale Netzwerke oder per E-Mail versenden. Die Ergebnisse werden nicht gespeichert — Ihre Daten bleiben privat.',
      },
    ],
    quellen: [
      // W187: vorher „Männer 78,5 / Frauen 83,2 Jahre“, URL nur Startseite
      { titel: 'Destatis — Sterbetafel 2023/2025 / Lebenserwartung', url: 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Sterbefaelle-Lebenserwartung/sterbetafel.html', hinweis: 'Durchschnittliche Lebenserwartung bei Geburt in Deutschland (Männer 78,8 / Frauen 83,4 Jahre, Stand 07.07.2026)' },
      { titel: 'WHO / Statista — Zeitverwendung', hinweis: 'Durchschnittswerte zu Schlaf-, Arbeits- und Mediennutzungszeit' },
      { titel: 'Medizinische Durchschnittswerte — Ruhepuls und Atemfrequenz', hinweis: 'Erwachsene in Ruhe: rund 60–100 Herzschläge/Min (Modellwert 70) und 12–18 Atemzüge/Min (Modellwert 15)' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie sich ein Leben aufteilt',
        html: `<p>Die meisten Menschen denken über ihr Leben in Jahren — selten in Tagen, Stunden oder Tätigkeiten. Genau das macht der Lebenszeit-Rechner sichtbar: Er übersetzt das Geburtsdatum in greifbare Zahlen und zeigt, wie sich gelebte Zeit statistisch auf Schlaf, Arbeit, Mahlzeiten und Bildschirm verteilt. Nicht als Mahnung, sondern als <strong>Perspektive</strong>.</p><p>Die Rechnung selbst ist einfach: Aus dem Abstand zwischen Geburtsdatum und heute ergeben sich die gelebten Tage; mit statistischen Durchschnittswerten lassen sich daraus Schlafjahre, Herzschläge und Atemzüge ableiten. Diese Durchschnitte stammen aus Erhebungen von WHO, Statista und dem Statistischen Bundesamt — sie beschreiben den typischen Menschen, nicht den einzelnen. Trotzdem entsteht ein erstaunliches Bild davon, wie viel Zeit ganz selbstverständlich in wenige große Blöcke fließt. Wer einmal sieht, dass rund ein Drittel des Lebens auf Schlaf entfällt, schaut anders auf die verbleibenden zwei Drittel. Der Rechner braucht dafür nur zwei Eingaben — Geburtsdatum und Geschlecht —, alles Weitere ergibt sich aus den hinterlegten Durchschnittswerten.</p>`,
      },
      {
        typ: 'diagramm',
        titel: 'Ein 80-jähriges Leben in großen Blöcken (Durchschnittswerte)',
        variante: 'gestapelt',
        einheit: 'Jahre',
        gestapelt: [
          { label: '80 Jahre', segmente: [
            { name: 'Schlaf', wert: 26.7 },
            { name: 'Übrige Zeit (Kindheit, Freizeit, Familie)', wert: 24.5 },
            { name: 'Bildschirm / Smartphone', wert: 13.3 },
            { name: 'Arbeit', wert: 10.5 },
            { name: 'Essen & Trinken', wert: 5 },
          ] },
        ],
        fussnote: 'Schematische Aufteilung eines 80-jährigen Lebens nach statistischen Durchschnitten: Schlaf ein Drittel (≈ 26,7 J), Arbeit rund 10,5 J (40 h/Woche über etwa 35 Berufsjahre), Bildschirmzeit bei 4 h täglich über das ganze Leben gerechnet ≈ 13,3 J, Essen rund 5 J. Die übrige Zeit umfasst Kindheit, Freizeit, Familie und Wege. Individuell verschiebt sich das Bild stark. Bemerkenswert ist, dass Schlaf und Bildschirmzeit zusammen rund die Hälfte des Diagramms füllen — zwei Blöcke, die im Alltag kaum auffallen, weil sie sich auf viele kleine Portionen verteilen.',
      },
      {
        typ: 'statistik',
        titel: 'Beeindruckende Zahlen einer 40-jährigen Person',
        werte: [
          { label: 'Gelebte Tage', wert: '14.609', hinweis: 'rund 40 Jahre, über 350.000 Stunden oder 21 Millionen Minuten' },
          { label: 'Herzschläge', wert: '≈ 1,47 Mrd', hinweis: '70 pro Minute, etwa 100.000 am Tag' },
          { label: 'Atemzüge', wert: '≈ 316 Mio', hinweis: '15 pro Minute, rund 21.600 am Tag' },
          { label: 'Bereits geschlafen', wert: '≈ 13,3 Jahre', hinweis: 'ein Drittel der bisherigen Lebenszeit, etwa 4.870 Nächte' },
          { label: 'Bildschirmzeit bisher', wert: '≈ 6,7 Jahre', hinweis: 'rund 58.400 Stunden bei 4 h pro Tag' },
        ],
      },
      {
        typ: 'text',
        titel: 'Schlaf — ein Drittel des Lebens',
        html: `<p>Kein anderer Block ist so groß wie der <strong>Schlaf</strong>. Bei durchschnittlich acht Stunden pro Nacht verbringt ein Mensch rund ein Drittel seines Lebens schlafend — über ein ganzes Leben summiert sind das mehr als 25 Jahre. Das klingt nach viel verlorener Zeit, ist aber das Gegenteil: Schlaf ist die Phase, in der sich Körper und Gehirn regenerieren, Erinnerungen festigen und das Immunsystem arbeitet.</p><p>Genau deshalb ist der große Schlafanteil kein Grund zur Sorge, sondern eine Einladung, die <strong>Qualität</strong> dieser Zeit ernst zu nehmen. Wer ein Drittel des Lebens schläft, profitiert mehr von gutem Schlaf als von fast jeder anderen Gewohnheit. Auch die übrigen Blöcke laden zum Nachdenken ein: Die rund vier Stunden tägliche Bildschirmzeit summieren sich über die Jahre zu einer Größenordnung, die mit den Arbeitsjahren mithalten kann — eine der wenigen Zahlen in dieser Aufstellung, die sich bewusst steuern lässt. Während Schlaf und Arbeit weitgehend feststehen, ist die Bildschirmzeit der Block mit dem größten persönlichen Spielraum.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Zeit-Posten über ein 80-jähriges Leben',
        kopf: ['Tätigkeit', 'Jahre / Anteil', 'Annahme / Quelle'],
        zeilen: [
          ['Schlaf', '≈ 26,7 J (ein Drittel)', '8 h pro Tag (WHO, Statista)'],
          ['Übrige Zeit', '≈ 24,5 J', 'Kindheit, Freizeit, Familie, Wege'],
          ['Bildschirm / Smartphone', '≈ 13,3 J', '4 h pro Tag, Durchschnitt Deutschland'],
          ['Arbeit', '≈ 10,5 J', '40 h/Woche über etwa 35 Berufsjahre'],
          ['Essen & Trinken', '≈ 5 J', 'statistischer Durchschnitt'],
        ],
        fussnote: 'Werte sind gerundete Durchschnitte über ein modellhaftes 80-Jahre-Leben und können individuell deutlich abweichen — Schichtarbeit, Teilzeit, Pendelwege oder Mediengewohnheiten verschieben die Anteile spürbar. Die Summe ergibt 80 Jahre. Auffällig ist, dass die beiden steuerbarsten Posten — Bildschirmzeit und Schlaf — zusammen den größten Teil ausmachen; gerade hier lohnt ein bewusster Umgang am meisten.',
      },
      {
        typ: 'diagramm',
        titel: 'Ein Tag mit 24 Stunden: Werktag und Wochenende',
        variante: 'gestapelt',
        einheit: 'Stunden',
        gestapelt: [
          { label: 'Werktag', segmente: [
            { name: 'Schlaf', wert: 8 },
            { name: 'Arbeit', wert: 8 },
            { name: 'Freizeit', wert: 4 },
            { name: 'Sonstiges (Essen, Wege, Haushalt)', wert: 4 },
          ] },
          { label: 'Wochenende', segmente: [
            { name: 'Schlaf', wert: 9 },
            { name: 'Arbeit', wert: 0 },
            { name: 'Freizeit', wert: 9 },
            { name: 'Sonstiges (Essen, Wege, Haushalt)', wert: 6 },
          ] },
        ],
        fussnote: 'Typische Aufteilung eines 24-Stunden-Tags als Beispiel — an freien Tagen verschiebt sich die acht-stündige Arbeitszeit zu Schlaf und Freizeit. Genau diese wenigen freien Stunden machen den Unterschied im erlebten Alltag aus und erklären, warum Wochenenden ein so greifbares Zeitmaß sind. Wer an einem Werktag eine Stunde Bildschirmzeit gegen Bewegung oder Schlaf tauscht, verändert über ein ganzes Berufsleben eine erstaunlich große Zeitmenge — die kleinen täglichen Entscheidungen summieren sich zu den großen Blöcken im Lebensdiagramm.',
      },
      {
        typ: 'text',
        titel: 'Lebenserwartung in Deutschland — der Geschlechtsunterschied',
        html: `<p>Die statistische <strong>Lebenserwartung</strong> in Deutschland liegt nach den Sterbetafeln des Statistischen Bundesamts (Destatis) bei rund <strong>78,8 Jahren für Männer</strong> und <strong>83,4 Jahren für Frauen</strong> (Sterbetafel 2023/2025). Frauen leben im Durchschnitt also knapp fünf Jahre länger — ein Unterschied, der sich seit Jahrzehnten zeigt und auf eine Mischung aus biologischen, sozialen und verhaltensbedingten Faktoren zurückgeführt wird.</p><p>Wichtig ist die Einordnung: Diese Zahlen sind <strong>Durchschnitte</strong> über die gesamte Bevölkerung, keine Vorhersage für eine einzelne Person. Die individuelle Lebenserwartung hängt von Lebensstil, Ernährung, Bewegung, sozialem Umfeld, genetischer Veranlagung und medizinischer Versorgung ab — Faktoren, die teils beeinflussbar sind. Der Rechner nutzt die Destatis-Mittelwerte als neutrale Bezugsgröße, um daraus die verbleibende Zeit als Perspektive abzuleiten. Es geht ausdrücklich nicht um eine Prognose des eigenen Lebens, sondern um ein Gefühl für Größenordnungen. Auch die Lebenserwartung selbst ist kein fester Wert: Sie ist über die letzten Jahrzehnte gestiegen, und wer ein bestimmtes Alter bereits erreicht hat, hat statistisch sogar eine etwas höhere Resterwartung als die Geburtsjahrgangs-Tabelle nahelegt.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Lebenserwartung und verbleibende Zeit (Beispiel: 40 Jahre alt)',
        werte: [
          // W187: vorher 78,5 / 83,2 Jahre, 4,7 Jahre Abstand, 14.063 / 15.780 Tage verbleibend
          { label: 'Lebenserwartung Männer', wert: '78,8 Jahre', hinweis: 'Destatis-Sterbetafel 2023/2025 für Deutschland' },
          { label: 'Lebenserwartung Frauen', wert: '83,4 Jahre', hinweis: 'rund 4,6 Jahre mehr als Männer' },
          { label: 'Verbleibend (40-j. Mann)', wert: '14.173 Tage', hinweis: '≈ 38,8 Jahre, etwa 2.024 volle Wochenenden' },
          { label: 'Verbleibend (40-j. Frau)', wert: '15.853 Tage', hinweis: '≈ 43,4 Jahre, etwa 2.264 volle Wochenenden' },
          { label: 'Bereits gelebt (Mann, 40 J)', wert: '51 %', hinweis: 'gut die Hälfte der statistischen Zeit; bei einer Frau gleichen Alters erst rund 48 %' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Verbleibende Wochenenden eines 40-jährigen Mannes',
        schritte: [
          // W187: vorher 78,5 × 365,25 ≈ 28.672 → 14.063 Tage → ≈ 2.009 Wochenenden
          { label: 'Statistische Lebenserwartung (Mann)', formel: 'Destatis 2023/2025', ergebnis: '78,8 Jahre' },
          { label: 'In Tage umrechnen', formel: '78,8 × 365,25', ergebnis: '≈ 28.782 Tage' },
          { label: 'Bereits gelebte Tage abziehen', formel: '28.782 − 14.609', ergebnis: '14.173 Tage' },
          { label: 'In Wochenenden umrechnen', formel: '14.173 ÷ 7 (abgerundet)', ergebnis: '2.024 volle Wochenenden' },
        ],
        fazit: 'Rund 2.000 Wochenenden — diese Zahl wirkt überschaubarer als 14.000 Tage und genau das ist der Punkt. Wochenenden sind ein greifbares Maß: Man kann sie sich vorstellen, planen und bewusst gestalten. Die Rechnung ist kein Countdown, sondern eine Einladung, die freie Zeit nicht beiläufig verstreichen zu lassen. Wer 365,25 statt 365 Tage pro Jahr ansetzt, berücksichtigt übrigens die Schaltjahre — auf Jahrzehnte gerechnet macht das mehrere Tage Unterschied und hält die Umrechnung präzise.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gelebte gegen verbleibende Tage',
        schritte: [
          { label: 'Gelebte Tage (40 Jahre)', formel: 'heute − Geburtsdatum', ergebnis: '14.609 Tage' },
          // W187: vorher 78,5 × 365,25 ≈ 28.672, verbleibend 14.063 Tage
          { label: 'Erwartete Gesamttage (Mann)', formel: '78,8 × 365,25', ergebnis: '≈ 28.782 Tage' },
          { label: 'Anteil bereits gelebt', formel: '14.609 ÷ 28.782', ergebnis: '≈ 51 %' },
          { label: 'Statistisch verbleibend', formel: '28.782 − 14.609', ergebnis: '14.173 Tage' },
        ],
        fazit: 'Mit 40 Jahren hat ein Mann statistisch gut die Hälfte seiner Zeit hinter sich — und ungefähr die Hälfte noch vor sich. Diese Symmetrie überrascht viele, weil sich die erste Lebenshälfte mit Kindheit, Ausbildung und Berufseinstieg sehr voll anfühlt. Die zweite Hälfte bietet damit reichlich Raum, den man bewusst füllen kann. Für eine gleichaltrige Frau verschiebt sich die Marke nach hinten: Bei 83,4 Jahren Lebenserwartung sind mit 40 erst rund 48 Prozent gelebt, also noch etwas mehr als die Hälfte offen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Durchschnittswerte — individuell stark abweichend',
        text: 'Alle Angaben außer den exakt berechneten gelebten Tagen beruhen auf statistischen Durchschnitten. Lebenserwartung, Schlafdauer, Bildschirmzeit und Herzfrequenz schwanken von Mensch zu Mensch erheblich. Die Lebenserwartung ist zudem eine Aussage über eine ganze Bevölkerung, keine Vorhersage für eine einzelne Person — wer gesund lebt, kann deutlich darüber liegen. Verstehen Sie die Zahlen als Perspektive und Anstoß zum Nachdenken, nicht als persönliche Prognose. Auch die Aufteilung in Schlaf-, Arbeits- und Bildschirmjahre beruht auf groben Mittelwerten: Ein Frühaufsteher mit körperlichem Beruf und wenig Mediennutzung kommt zu einem ganz anderen Bild als ein Bildschirmarbeiter mit langem Pendelweg. Setzen Sie für sich selbst gern eigene Annahmen an. Genau darin liegt der eigentliche Wert des Rechners: Er liefert keine endgültige Wahrheit, sondern einen Ausgangspunkt, um die eigene Zeitverteilung einmal ehrlich zu betrachten.',
      },
      {
        typ: 'checkliste',
        titel: 'Zeit bewusster nutzen — Anregungen',
        punkte: [
          'Die größten Blöcke ernst nehmen: Schlafqualität und Bildschirmzeit lassen sich aktiv gestalten und wirken über Jahre.',
          'Freie Zeit planen wie Termine: Was im Kalender steht, fällt seltener der Beiläufigkeit zum Opfer.',
          'Wochenenden als Einheit denken: Bewusst entscheiden, wie das nächste Wochenende aussehen soll, statt es verstreichen zu lassen.',
          'Bildschirmzeit überprüfen: Schon eine Stunde weniger pro Tag summiert sich über ein Jahr zu rund zwei Wochen Wachzeit.',
          'Auf die Gesundheit achten: Bewegung, Ernährung und soziale Kontakte beeinflussen die individuelle Lebenserwartung nachweislich.',
          'Die Perspektive nicht als Druck verstehen: Es geht um Bewusstheit, nicht um einen Countdown — kleine Veränderungen genügen.',
          'Routinen hinterfragen, die viel Zeit binden: Schon kleine Anpassungen an täglichen Gewohnheiten wirken über Jahre stark, weil sie sich vielfach summieren.',
          'Das Ergebnis als Gesprächsanlass nutzen: Mit Familie oder Freunden über die eigenen Zeit-Prioritäten zu sprechen, macht aus Zahlen konkrete Entscheidungen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Wochenenden als greifbares Maß',
        text: 'Große Zahlen wie 14.000 Tage sind schwer zu fassen. Wochenenden dagegen kann man sich vorstellen: Etwa 2.000 verbleibende Wochenenden bei einem 40-Jährigen bedeuten rund 2.000 Gelegenheiten für Ausflüge, Zeit mit Familie und Freunden oder Ruhe. Wer die eigene Zeit in dieser Einheit denkt, trifft Entscheidungen oft bewusster — nicht aus Angst vor dem Ende, sondern aus Wertschätzung für die freie Zeit, die noch kommt. Dieselbe Idee funktioniert mit anderen Einheiten: Sommer, Geburtstage mit den eigenen Kindern oder gemeinsame Urlaube sind ebenfalls zählbar und oft noch eindrücklicher als Wochenenden. Welche Einheit man wählt, ist Geschmackssache — der Effekt, Zeit greifbar zu machen, bleibt derselbe.',
      },
      {
        typ: 'text',
        titel: 'So rechnet dieser Rechner',
        html: `<p><strong>Die exakten Zahlen</strong> (gelebte Tage, Herzschläge, Atemzüge) ergeben sich direkt aus dem Geburtsdatum — Tag für Tag, Minute für Minute, mit einem Durchschnittspuls von 70 Schlägen und 15 Atemzügen pro Minute. Diese Werte sind auf den Tag genau und hängen von keiner Statistik ab.</p><p><strong>Die Verteilungen</strong> (Schlaf, Arbeit, Essen, Bildschirmzeit) beruhen auf statistischen Durchschnittswerten aus Zeitverwendungserhebungen: ein Drittel des Lebens Schlaf, rund vier Stunden Bildschirmzeit pro Tag, etwa 10,5 Jahre Arbeit über ein Erwerbsleben. Das sind Durchschnitte zur Veranschaulichung, keine Aussage über das individuelle Leben.</p><p><strong>Die verbleibende Zeit</strong> basiert auf der durchschnittlichen Lebenserwartung nach der Sterbetafel des Statistischen Bundesamts (Destatis) — ein statistischer Orientierungswert, kein Schicksal. Sie hängt von Lebensstil, Gesundheit, Veranlagung und vielen weiteren Faktoren ab und ist deshalb bewusst als grobe Perspektive zu lesen.</p>`,
      },
    ],
  },
  {
    slug: 'streaming-kosten-rechner',
    letzteAktualisierung: '2026-10-29',
    titel: 'Streaming-Kosten-Rechner',
    beschreibung: 'Berechnen Sie Ihre monatlichen Streaming-Kosten: Netflix, Disney+, Spotify und mehr auf einen Blick.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Streaming-Kosten — Netflix, Disney+ & Prime',
    metaDescription: 'Streaming-Kosten-Rechner: Was kosten Netflix, Disney+, Spotify & Co. zusammen? Monatliche, jährliche und langfristige Kosten auf einen Blick.',
    keywords: ['streaming kosten rechner', 'streaming abos kosten', 'netflix kosten', 'disney plus kosten', 'spotify kosten', 'streaming vergleich', 'abo kosten berechnen', 'streaming ausgaben', 'was kosten meine abos', 'streaming sparen'],
    icon: '📺',
    beispiel: `Beispiel: Netflix Standard (${eur(ST_NF)} €) + Spotify Premium (${eur(ST_SP)} €) + Disney+ Standard (${eur(ST_DI)} €) = ${eur(ST_SUMME)} € pro Monat, ${eurP(ST_SUMME * 12)} € pro Jahr.`,
    // W19-Goldstandard: streaming-kosten-rechner auf volle Tiefe (15 Bausteine, ~1.560 W),
    // Leitformat „statistik" (4× dominant). Logik aus lib/berechnungen/streaming-kosten.ts
    // gespiegelt: monatlich = Abo-Summe + sonstige; ×12 Jahr; ×5/×10; Arbeitsstunden =
    // Jahr ÷ Mindestlohn (13,90 €). BEWUSST keine festen Anbieterpreise als dauerhaft —
    // neutraler Beispiel-Haushalt (66 €/Monat) + typische Kategorie-Spannen, „Preise ändern
    // sich"-Hinweis. Kein Autorenblock. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum Streaming-Abos heimlich teuer werden (Abo-Stacking)',
        html: `<p>Einzeln betrachtet wirkt jedes Streaming-Abo harmlos: 8, 12 oder 15 € im Monat fühlen sich nach „kann ich mir leisten" an. Das Problem entsteht durch <strong>Abo-Stacking</strong> — das unbemerkte Aufstapeln vieler kleiner Abos: Video hier, Musik da, Sport dazu, ein Cloud-Speicher nebenher.</p><p>Weil jeder Dienst separat und meist per automatischer Abbuchung läuft, verschwindet die <strong>Gesamtsumme</strong> aus dem Blick. Genau das nennt man <strong>Abo-Blindheit</strong>: Man kennt die einzelnen Beträge, aber nicht ihre Summe. Erst wer alle Abos nebeneinanderlegt, sieht die monatliche Gesamtbelastung — und ist oft überrascht.</p><p>Dieser Rechner macht genau das sichtbar. Sie tragen Ihre aktiven Abos (oder einfach Ihre Monatsbeträge) ein und sehen sofort die Summe pro Monat, pro Jahr und hochgerechnet über fünf und zehn Jahre. Der eigentliche Aha-Effekt liegt nicht im Monatsbetrag, sondern in der Hochrechnung — sie übersetzt die kleinen Zahlen in das, was sie über die Zeit wirklich kosten.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Beispiel-Haushalt: vier Abos auf einen Blick',
        werte: [
          { label: 'Video-Streaming', wert: '~14 €/Monat', hinweis: 'Standard-Tarif (typische Spanne 7–22 €)' },
          { label: 'Musik-Streaming', wert: '~12 €/Monat', hinweis: 'Premium-Einzeltarif' },
          { label: 'Sport-Streaming', wert: '~30 €/Monat', hinweis: 'meist der teuerste Posten' },
          { label: 'Cloud / Hörbuch', wert: '~10 €/Monat', hinweis: 'kleinere Zusatz-Abos' },
          { label: 'Monatssumme', wert: '66 €', hinweis: 'vier Abos zusammengerechnet' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Vier Abos summiert: Monat → Jahr → 5 Jahre',
        schritte: [
          { label: 'Monatssumme (4 Abos)', formel: '14 + 12 + 30 + 10', ergebnis: '66 €' },
          { label: 'Pro Jahr', formel: '66 € × 12', ergebnis: '792 €' },
          { label: 'Über 5 Jahre', formel: '792 € × 5', ergebnis: '3.960 €' },
          { label: 'Arbeitsstunden zum Mindestlohn 2026', formel: '792 € ÷ 13,90 €', ergebnis: '≈ 57 h/Jahr' },
        ],
        fazit: 'Vier Abos für „nur" 66 € im Monat summieren sich auf 792 € im Jahr und fast 4.000 € in fünf Jahren. Zum Mindestlohn von 2026 (13,90 €) müssten Sie rund 57 Stunden im Jahr allein fürs Streaming arbeiten. Genau diese Hochrechnung macht der Rechner sichtbar.',
      },
      {
        typ: 'text',
        titel: 'Der wahre Preis: Hochrechnung über die Jahre',
        html: `<p>Der psychologische Trick hinter Abos ist die <strong>kleine Monatszahl</strong>. 12 € oder 15 € fühlen sich harmlos an — die Summe über Jahre tut es nicht. Genau hier setzt die Hochrechnung an: Sie übersetzt den unscheinbaren Monatsbetrag in das, was er wirklich kostet.</p><p>Ein einzelnes 14-€-Abo ergibt über zehn Jahre bereits <strong>1.680 €</strong>. Der oben gerechnete Beispiel-Haushalt mit 66 € im Monat kommt in einem Jahrzehnt auf rund <strong>7.920 €</strong> — die Größenordnung eines ordentlichen Gebrauchtwagens oder mehrerer Urlaube.</p><p>Wichtig: Diese Zahlen rechnen noch ohne künftige <strong>Preiserhöhungen</strong>, die in der Branche regelmäßig vorkommen — real liegt die Summe also eher höher. Der Sinn der Hochrechnung ist nicht, Streaming schlechtzureden, sondern eine bewusste Entscheidung zu ermöglichen: Welche Abos sind mir diese Jahressumme wert, und welche laufen nur nebenher mit? Wer das einmal durchrechnet, kündigt erfahrungsgemäß mindestens ein Abo.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Was Abos über 10 Jahre kosten',
        werte: [
          { label: '1 Abo à 14 €/Monat', wert: '1.680 €', hinweis: 'über 10 Jahre' },
          { label: '1 Sport-Abo à 30 €/Monat', wert: '3.600 €', hinweis: 'über 10 Jahre' },
          { label: 'Beispiel-Haushalt 66 €/Monat', wert: '7.920 €', hinweis: 'über 10 Jahre, ohne Preiserhöhungen' },
          { label: 'Preissteigerungen', wert: 'kommen obendrauf', hinweis: 'reale Summe meist höher' },
        ],
      },
      {
        typ: 'text',
        titel: 'Streaming im Haushaltsbudget — die digitalen Fixkosten',
        html: `<p>Streaming-Abos gehören längst zu den <strong>festen monatlichen Kosten</strong> — ähnlich wie Strom, Handytarif oder Versicherungen. Anders als diese tauchen sie aber selten als bewusster Budgetposten auf, weil sie über App-Stores und Kreditkarte fast unsichtbar abgebucht werden.</p><p>Sinnvoll ist deshalb, Streaming als eigene Zeile im <strong>Haushaltsbudget</strong> zu führen. Als grobe Orientierung dient die 50-30-20-Regel: Fixkosten und Konsum sollten das Budget nicht sprengen. Wenn Streaming einen spürbaren Anteil der „Spaß"-Ausgaben auffrisst, lohnt der kritische Blick.</p><p>Zu den <strong>digitalen Fixkosten</strong> zählt außerdem mehr als nur Video und Musik: Cloud-Speicher, Software-Abos, Hörbuch-Dienste, Fitness-Apps und Gaming-Flatrates. In Summe ergeben diese „kleinen" Digitalabos oft noch einmal so viel wie die klassischen Streaming-Dienste. Wer ausmistet, sollte sie alle auf einmal durchgehen — nicht nur Video und Musik.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Abo-Kategorien & typische Preisspannen',
        kopf: ['Kategorie', 'Beispiele', 'Typische Spanne €/Monat'],
        zeilen: [
          ['Video-Streaming', 'Serien & Filme', '7–22 €'],
          ['Musik-Streaming', 'Einzel- und Family-Tarife', '7–22 €'],
          ['Sport-Streaming', 'Live-Sport, Bundesliga', '12–45 €'],
          ['Gaming-Abo', 'Spiele-Flatrates, Online-Dienste', '4–18 €'],
          ['Cloud & Hörbuch', 'Speicher, Hörbuch-Abos', '3–12 €'],
        ],
        fussnote: 'Spannen je nach Tarif (mit/ohne Werbung, Einzel/Family) und Anbieter. Konkrete Preise ändern sich laufend — als Orientierung gedacht, nicht als feste Werte. Stand 10/2026.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahres-Ersparnis durch Kündigung ungenutzter Abos',
        schritte: [
          { label: 'Selten genutztes Abo', formel: '15 €/Monat', ergebnis: '15 €' },
          { label: 'Zweites ungenutztes Abo', formel: '10 €/Monat', ergebnis: '10 €' },
          { label: 'Monatliche Ersparnis nach Kündigung', formel: '15 € + 10 €', ergebnis: '25 €' },
          { label: 'Ersparnis pro Jahr', formel: '25 € × 12', ergebnis: '300 €' },
        ],
        fazit: 'Zwei kaum genutzte Abos für zusammen 25 € im Monat zu kündigen, spart 300 € im Jahr — ohne Komfortverlust, weil die Inhalte ohnehin brachlagen. Über fünf Jahre sind das 1.500 €.',
      },
      {
        typ: 'text',
        titel: 'Abo-Fallen: automatische Verlängerung & Preiserhöhungen',
        html: `<p>Abos sind so gebaut, dass man sie leicht vergisst — und genau das ist Teil des Geschäftsmodells. Die häufigste Falle ist die <strong>automatische Verlängerung</strong>: Wer nicht aktiv kündigt, zahlt weiter, oft jahrelang. Seit 2022 müssen online geschlossene Abos zwar einen <strong>Kündigungsbutton</strong> bieten und sind in der Regel monatlich kündbar — genutzt wird er aber selten.</p><p>Die zweite Falle sind <strong>schleichende Preiserhöhungen</strong>. Anbieter heben Preise regelmäßig an oder verschieben Funktionen in teurere Tarife (etwa 4K nur noch im Premium-Abo). Weil die Erhöhung pro Monat klein wirkt, fällt sie kaum auf — über das Jahr summiert sie sich.</p><p>Dritte Falle: <strong>Gratis-Testphasen</strong>, die sich ohne Erinnerung in ein bezahltes Abo verwandeln. Wer eine Testphase startet, sollte den Kündigungstermin sofort notieren. Faustregel gegen alle drei Fallen: einmal im Jahr die Kontoauszüge nach wiederkehrenden Abbuchungen durchgehen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Genutzt vs. bezahlt — wo das Geld versickert',
        werte: [
          { label: 'Mehrfach-Abos', wert: 'die Regel', hinweis: 'drei und mehr Abos pro Haushalt sind verbreitet' },
          { label: 'Karteileichen', wert: 'oft 1–2 pro Haushalt', hinweis: 'seit Wochen ungenutzte Abos, die nebenher laufen' },
          { label: 'Vergessene Test-Abos', wert: 'verbreitet', hinweis: 'Gratisphase wird zum Dauer-Abo' },
          { label: 'Sparpotenzial je Karteileiche', wert: '120–360 €/Jahr', hinweis: 'je nach Abo-Höhe (10–30 €/Monat)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Vom Kabel-TV zum Streaming — warum es wieder teurer wurde',
        html: `<p>Streaming trat einst mit dem Versprechen an, das teure <strong>Kabel- und Pay-TV abzulösen</strong>: ein Abo, riesige Mediathek, jederzeit kündbar — für deutlich weniger Geld. Eine Zeit lang ging die Rechnung auf.</p><p>Dann kam die <strong>Fragmentierung</strong>: Immer mehr Anbieter zogen ihre Inhalte auf eigene Plattformen zurück. Wer früher alles bei einem Dienst fand, braucht heute mehrere Abos, um dieselben Serien und Filme zu sehen. Aus „ein Abo statt Kabel" wurde „vier Abos plus Sport".</p><p>Unterm Strich zahlen viele Haushalte heute wieder so viel wie früher fürs Kabelfernsehen — nur verteilt auf mehrere Rechnungen. Hinzu kommen <strong>Werbung in den günstigen Tarifen</strong> und regelmäßige Preiserhöhungen. Das macht den bewussten Umgang wichtiger denn je: Nicht jedes Abo muss dauerhaft laufen, und kostenlose Mediatheken decken einen größeren Teil ab, als viele denken.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Einzel-Monatsabos vs. Bundle / Jahresabo',
        spalteA: 'Einzel-Monatsabos',
        spalteB: 'Bundle / Jahresabo',
        zeilen: [
          { kriterium: 'Preis', a: 'voller Monatspreis je Dienst', b: 'oft 15–20 % günstiger im Jahresabo' },
          { kriterium: 'Flexibilität', a: 'jederzeit kündbar', b: 'Bindung für die Laufzeit' },
          { kriterium: 'Mehrere Dienste', a: 'jeder Dienst einzeln', b: 'Bundle fasst mehrere zusammen' },
          { kriterium: 'Risiko', a: 'läuft ungenutzt weiter', b: 'Vorauszahlung bindet Kapital' },
        ],
      },
      {
        typ: 'text',
        titel: 'Streaming clever nutzen: rotieren, teilen, kündigen',
        html: `<p>Wer nicht auf Streaming verzichten will, kann die Kosten trotzdem deutlich senken. Der wirksamste Hebel ist die <strong>Abo-Rotation</strong>: Statt vier Dienste dauerhaft zu bezahlen, bucht man jeden Monat nur einen, schaut die gewünschten Inhalte gebündelt und kündigt wieder. Weil alle großen Anbieter monatlich kündbar sind, lassen sich so 50 bis 70 Prozent sparen.</p><p>Zweiter Hebel: <strong>Family-Tarife teilen</strong>. Ein Family-Abo kostet kaum mehr als ein Einzelabo, deckt aber mehrere Profile ab — geteilt mit Mitbewohnern oder Familie sinkt der Pro-Kopf-Preis stark (die Anbieter-Bedingungen zum Haushalt beachten).</p><p>Dritter Hebel: <strong>kostenlose Alternativen</strong>. Die öffentlich-rechtlichen Mediatheken (ARD, ZDF, Arte) und werbefinanzierte Gratis-Dienste decken einen großen Teil des Bedarfs ab. Kombiniert mit ein, zwei bezahlten Abos lässt sich der Streaming-Bedarf oft halbieren — ohne das Gefühl, auf etwas zu verzichten.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Abo-Rotation: ein Dienst pro Monat statt vier',
        schritte: [
          { label: '4 Dienste dauerhaft parallel (je ~14 €)', formel: '4 × 14 € × 12', ergebnis: '672 €/Jahr' },
          { label: 'Rotation: nur 1 Dienst pro Monat', formel: '14 € × 12', ergebnis: '168 €/Jahr' },
          { label: 'Jahres-Ersparnis', formel: '672 € − 168 €', ergebnis: '504 €' },
        ],
        fazit: 'Wer vier Dienste rotiert statt sie dauerhaft parallel zu zahlen, kommt mit einem aktiven Abo pro Monat aus und spart rund 504 € im Jahr (etwa 75 %). Voraussetzung sind monatlich kündbare Tarife — bei den großen Anbietern Standard.',
      },
      {
        typ: 'statistik',
        titel: 'Die Spar-Hebel im Überblick',
        werte: [
          { label: 'Abo-Rotation', wert: '50–70 % Ersparnis', hinweis: 'nur ein Dienst pro Monat' },
          { label: 'Jahresabo statt Monat', wert: '15–20 % günstiger', hinweis: 'bei dauerhaft genutzten Diensten' },
          { label: 'Family-Tarif teilen', wert: 'Pro-Kopf deutlich weniger', hinweis: 'Anbieter-Bedingungen beachten' },
          { label: 'Werbe-Tarife', wert: 'spürbar billiger', hinweis: 'gegen Werbeeinblendungen' },
          { label: 'Karteileichen kündigen', wert: '120–360 €/Jahr', hinweis: 'je ungenutztem Abo' },
        ],
      },
      {
        typ: 'text',
        titel: 'Konten teilen — was die Anbieter erlauben',
        html: `<p>Family- und geteilte Tarife sind ein großer Spar-Hebel — doch die Anbieter haben die Regeln verschärft. Viele Dienste binden das <strong>Teilen an einen gemeinsamen Haushalt</strong> und gehen gegen die Weitergabe von Passwörtern über Haushaltsgrenzen hinweg vor.</p><p>Erlaubt bleibt in der Regel: ein Family-Tarif für <strong>Personen, die zusammen wohnen</strong>, mit mehreren Profilen und parallelen Streams. Häufig nicht mehr erlaubt ist das Teilen des Kontos mit Freunden in anderen Haushalten — manche Anbieter bieten dafür kostenpflichtige „Zusatzmitglieder" an.</p><p>Wer einen Family-Tarif nutzt, sollte deshalb die <strong>aktuellen Nutzungsbedingungen</strong> prüfen, statt sich auf alte Gewohnheiten zu verlassen. Innerhalb des eigenen Haushalts bleibt das Teilen der günstigste Weg, mehrere Nutzer abzudecken — der Pro-Kopf-Preis sinkt deutlich, ganz legal.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Abos ausmisten — der Kosten-Check',
        punkte: [
          'Kontoauszüge der letzten 12 Monate nach wiederkehrenden Abbuchungen durchsehen.',
          'Jedes Abo ehrlich bewerten: Wann zuletzt genutzt?',
          'Karteileichen (seit Wochen ungenutzt) sofort kündigen.',
          'Bei dauerhaft genutzten Diensten auf das oft günstigere Jahresabo umstellen.',
          'Family-Tarife prüfen und mit Haushalt oder Familie teilen.',
          'Gratis-Mediatheken als Ersatz für ein bezahltes Abo testen.',
          'Kündigungs- und Verlängerungstermine im Kalender notieren.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kündigungstermine im Kalender notieren',
        text: 'Tragen Sie bei jedem neuen Abo — und besonders bei jeder Gratis-Testphase — sofort den Kündigungstermin in den Kalender ein, mit Erinnerung ein paar Tage vorher. Das ist der einfachste Schutz gegen die automatische Verlängerung und gegen vergessene Test-Abos, die sich klammheimlich in Dauerkosten verwandeln. Wer mehrere Abos rotiert, plant am besten feste „Wechseltage" pro Monat ein. Online geschlossene Abos lassen sich seit 2022 über den gesetzlich vorgeschriebenen Kündigungsbutton mit wenigen Klicks beenden.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Preisspannen sind Orientierung — Anbieterpreise ändern sich',
        text: 'Die in diesem Rechner und den Beispielen genannten Preisspannen sind eine Orientierung, keine festen Anbieterpreise. Streaming-Dienste ändern ihre Tarife regelmäßig, verschieben Funktionen zwischen Stufen und führen neue Werbe- oder Premium-Optionen ein — konkrete Preise können daher abweichen und veralten schnell. Maßgeblich sind immer die aktuellen Konditionen des jeweiligen Anbieters. Für die Hochrechnung gilt: Tragen Sie Ihre tatsächlich gezahlten Monatsbeträge ein, dann stimmt das Ergebnis für Ihren Haushalt.',
      },
    ],
    faq: [
      {
        frage: 'Wie viel gibt der durchschnittliche Deutsche für Streaming aus?',
        antwort: 'Laut aktuellen Studien gibt der durchschnittliche deutsche Haushalt über 40 Euro pro Monat für Streaming aus. Haushalte mit Sport-Streaming (DAZN, Sky) liegen oft bei 60 bis 100 Euro. Viele Nutzer unterschätzen ihre Gesamtausgaben, weil die einzelnen Beträge gering erscheinen.',
      },
      {
        frage: 'Wie kann ich bei Streaming-Abos sparen?',
        antwort: 'Die effektivste Methode ist die Abo-Rotation: Statt alle Dienste gleichzeitig zu bezahlen, nutzen Sie jeden Monat nur einen. Weitere Tipps: Family-Tarife teilen, Jahresabos nutzen (15–20 % günstiger), werbegestützte Tarife wählen und ungenutzte Abos konsequent kündigen.',
      },
      {
        frage: 'Sind die Preise im Rechner aktuell?',
        antwort: 'Die Preise werden regelmäßig aktualisiert und entsprechen den aktuellen Standardpreisen der jeweiligen Anbieter für Deutschland (Stand 2026). Aktionspreise, Bundles und regionale Sonderangebote können abweichen.',
      },
      {
        frage: 'Kann ich eigene Streaming-Dienste hinzufügen?',
        antwort: 'Ja, über das Feld „Sonstige Abos" können Sie einen beliebigen monatlichen Betrag eingeben. So erfassen Sie auch kleinere Dienste, App-Abos oder andere regelmäßige Digitalkosten, die nicht in der Liste enthalten sind.',
      },
    ],
    quellen: [
      { titel: 'Abo-Kostenrechnung — Methodik', hinweis: 'Summe der Monatsbeiträge × Laufzeit (Jahr = × 12, 5/10 Jahre entsprechend). Preisspannen sind Orientierung; konkrete Anbieterpreise ändern sich laufend.' },
    ],
  },
  {
    slug: 'kaffee-kosten-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Kaffee-Kosten-Rechner',
    beschreibung: 'Berechnen Sie Ihre täglichen, monatlichen und jährlichen Kaffeekosten — mit Spartipps und Vergleichen.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Kaffee-Kosten-Rechner — So viel geben Sie aus',
    metaDescription: 'Kaffee-Kosten-Rechner: Tägliche, monatliche und jährliche Kaffeeausgaben berechnen. Mit Spartipps, 30-Jahres-Projektion und Vergleichen.',
    keywords: ['kaffee kosten rechner', 'kaffee kosten pro tag', 'kaffee kosten pro monat', 'kaffee kosten pro jahr', 'kaffee ausgaben berechnen', 'kaffee sparen', 'filterkaffee kosten', 'kapselkaffee kosten', 'café kosten', 'starbucks kosten'],
    icon: '☕',
    beispiel: 'Beispiel: 2 Kaffees pro Tag à 3,50 € (Café-to-go) = 2 × 3,50 × 365 = 2.555 € pro Jahr.',
    faq: [
      {
        frage: 'Wie viel kostet ein Kaffee am Tag wirklich?',
        antwort: 'Das hängt stark von der Zubereitungsart ab: Filterkaffee zu Hause kostet nur 10–20 Cent pro Tasse, eine Kapsel 30–50 Cent, ein Café-to-go vom Bäcker 2,50–4,50 € und ein Starbucks-Getränk 4–6 €. Über das Jahr gerechnet macht dieser Unterschied Hunderte bis Tausende Euro aus.',
      },
      {
        frage: 'Wie viel Geld spare ich, wenn ich auf Filterkaffee umsteige?',
        antwort: 'Bei 2 Kaffees pro Tag sparen Sie beim Umstieg von Café-to-go (3,50 €) auf Filterkaffee (0,15 €) rund 2.445 € pro Jahr. Bei Starbucks (5,00 €) auf Filterkaffee sogar 3.540 € pro Jahr — genug für einen schönen Urlaub.',
      },
      {
        frage: 'Wie viel Kaffee trinken die Deutschen im Durchschnitt?',
        antwort: 'Deutschland ist eine Kaffee-Nation: 2025 waren es im Schnitt rund 161 Liter pro Kopf, so der Deutsche Kaffeeverband. Auf den Tag gerechnet sind das 0,44 Liter oder etwa 3,5 Tassen zu 125 ml.',
      },
      {
        frage: 'Wie viel Koffein ist gesund?',
        antwort: 'Die Europäische Behörde für Lebensmittelsicherheit (EFSA) empfiehlt maximal 400 mg Koffein pro Tag für gesunde Erwachsene. Das entspricht etwa 4 Tassen Filterkaffee oder 5 Espressi. Schwangere sollten maximal 200 mg pro Tag konsumieren.',
      },
      {
        frage: 'Lohnt sich eine Kaffeemaschine mit Mahlwerk?',
        antwort: `Gegenüber dem Café schnell. Ein Vollautomat mit Mahlwerk kostet ab etwa ${KA_VOLLAUTOMAT.anschaffung} €, die Tasse daraus rund 15 bis 25 Cent. Wer zwei Tassen am Tag statt für ${eur(KA_CAFE)} € im Café zu Hause trinkt, spart rund ${ganz(Math.round(KA_SPART_MONAT))} € im Monat. Die Anschaffung ist dann nach etwa ${eur(KA_VOLLAUTOMAT.anschaffung / KA_SPART_MONAT, 1)} Monaten bezahlt. Teurere Geräte brauchen entsprechend länger, Strom und Entkalker kommen dazu.`,
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum Kaffeekosten unterschätzt werden',
        html: `<p>Eine einzelne Tasse Kaffee kostet wenig — und genau das macht die Ausgabe so unauffällig. Der sogenannte <strong>Latte-Faktor</strong> beschreibt das Prinzip: Kleine, regelmäßige Beträge fallen im Alltag kaum auf, summieren sich über Monate und Jahre aber zu erstaunlichen Summen. Drei Euro für den Coffee to go wirken harmlos; an mehreren Tagen pro Woche sind das über das Jahr schnell mehrere Hundert Euro.</p><p>Dieser Rechner macht aus der kleinen Tagesausgabe eine konkrete Jahres- und Mehrjahressumme. Er multipliziert die Zahl der Tassen pro Tag mit dem Preis pro Tasse und rechnet auf Woche, Monat, Jahr und längere Zeiträume hoch. Es geht dabei nicht ums Moralisieren — Kaffee darf ein Genuss sein. Der Rechner liefert nur die nüchterne Zahl, damit eine bewusste Entscheidung möglich ist: Wer sieht, was der tägliche Kaffee übers Jahr kostet, kann selbst abwägen, ob und wo sich etwas ändern soll. Schon eine grobe Schätzung der eigenen Tassenzahl reicht, um eine belastbare Hausnummer zu bekommen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kennzahlen rund um den Kaffeekonsum',
        werte: [
          { label: 'Pro-Kopf-Konsum Deutschland', wert: '≈ 161 L/Jahr', hinweis: 'Deutscher Kaffeeverband, Jahr 2025' },
          { label: 'Tassen pro Tag (Durchschnitt)', wert: '≈ 3,5', hinweis: '161 L ÷ 365 Tage, Tasse zu 125 ml' },
          { label: 'Filterkaffee zu Hause', wert: '≈ 0,15 €/Tasse', hinweis: 'Richtwert, nur die Bohnen' },
          { label: 'Kapsel zu Hause', wert: '≈ 0,40 €/Tasse', hinweis: 'Richtwert je Kapsel' },
          { label: 'Café to go', wert: '≈ 3,50 €/Tasse', hinweis: 'Richtwert, regional sehr unterschiedlich' },
        ],
      },
      {
        typ: 'text',
        titel: 'Welche Kosten beim Kaffee zusammenkommen',
        html: `<p>Was eine Tasse kostet, hängt stark von der Zubereitung ab. Beim <strong>Filterkaffee</strong> oder in der French Press zählen praktisch nur die Bohnen — gemahlener Kaffee aus dem Supermarkt liegt grob bei 15 Cent pro Tasse. <strong>Kapseln und Pads</strong> sind bequem, aber deutlich teurer: Pro Portion kommen schnell 30 bis 40 Cent zusammen, weil man Kaffee und Verpackung mitbezahlt.</p><p>Hinzu kommt bei Vollautomaten und Maschinen die <strong>Anschaffung</strong>, die sich über die Nutzungsdauer auf jede Tasse verteilt, sowie <strong>Strom</strong>, Entkalker und Reinigung. Den größten Sprung macht der <strong>Café-Aufschlag</strong>: Ein Kaffee außer Haus kostet ein Vielfaches der Zutaten, weil Personal, Miete, Service und Marge eingepreist sind — 3,50 Euro und mehr sind üblich, bei großen Ketten auch 5 Euro. Für die ehrliche Kostenrechnung lohnt es sich, alle diese Posten zu sehen statt nur den Bohnenpreis. Dieser Rechner arbeitet mit dem Preis pro fertiger Tasse, in den Sie Ihre realen Kosten einsetzen können. Der größte Hebel liegt fast immer beim Kaffee außer Haus.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '2 Tassen pro Tag: zu Hause vs. Café',
        schritte: [
          { label: 'Filterkaffee zu Hause', formel: '2 × 0,15 € × 365', ergebnis: '109,50 €/Jahr' },
          { label: 'Café to go', formel: '2 × 3,50 € × 365', ergebnis: '2.555,00 €/Jahr' },
          { label: 'Differenz pro Jahr', formel: '2.555 − 109,50', ergebnis: '2.445,50 €' },
          { label: 'Über 10 Jahre', formel: '2.445,50 × 10', ergebnis: '≈ 24.455 €' },
        ],
        fazit: 'Zwei Tassen am Tag sind schnell getrunken — der Preisunterschied zwischen Selbermachen und Café ist trotzdem enorm. Zu Hause als Filterkaffee kosten sie rund 110 Euro im Jahr, als täglicher Coffee to go dagegen über 2.500 Euro. Die Differenz von rund 2.445 Euro pro Jahr summiert sich über zehn Jahre auf etwa 24.000 Euro. Das ist keine Aufforderung, nie mehr ins Café zu gehen — der Punkt ist die Größenordnung: Wer den Café-Kaffee als bewussten Genuss einplant und den Alltagsbedarf zu Hause deckt, behält die Kosten im Griff, ohne ganz zu verzichten. Bei nur einer Café-Tasse täglich halbiert sich die Differenz entsprechend, bei drei steigt sie weiter — die Hochrechnung skaliert direkt mit der Tassenzahl. Die hier genutzten Preise sind Richtwerte; setzen Sie im Rechner Ihre eigenen ein.',
      },
      {
        typ: 'statistik',
        titel: 'Jahreskosten je Zubereitung (2 Tassen/Tag)',
        werte: [
          { label: 'Filterkaffee', wert: '≈ 110 €/Jahr', hinweis: '2 × 0,15 € × 365' },
          { label: 'Kapsel / Pad', wert: '≈ 292 €/Jahr', hinweis: '2 × 0,40 € × 365' },
          { label: 'Café to go', wert: '≈ 2.555 €/Jahr', hinweis: '2 × 3,50 € × 365' },
          { label: 'Große Kette (Starbucks & Co.)', wert: '≈ 3.650 €/Jahr', hinweis: '2 × 5,00 € × 365' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Kosten pro Tasse nach Zubereitung',
        kopf: ['Methode', 'ca. €/Tasse', 'Anmerkung'],
        zeilen: [
          ['Filterkaffee / French Press', '≈ 0,15 €', 'nur Bohnen, günstigste Variante'],
          ['Vollautomat (Bohnen)', '≈ 0,15–0,25 €', 'plus Anschaffung und Strom'],
          ['Pad-Maschine', '≈ 0,20–0,30 €', 'Pads teurer als lose Bohnen'],
          ['Kapsel (Nespresso & Co.)', '≈ 0,40 €', 'bequem, höchster Preis zu Hause'],
          ['Café to go', '≈ 3,50 €', 'Personal, Miete, Service eingepreist'],
          ['Große Kaffeekette', '≈ 5,00 €', 'Spezialgetränke oft noch teurer'],
        ],
        fussnote: 'Richtwerte (Stand 2026) für eine einfache Tasse Kaffee; Spezialgetränke wie Latte Macchiato oder Cappuccino liegen darüber. Die Werte für Vollautomat und Pad-Maschine berücksichtigen nur die laufenden Verbrauchskosten — Anschaffung, Strom, Entkalker und Reinigung kommen hinzu und verteilen sich über die Nutzungsdauer auf den Tassenpreis. Kaffeepreise schwanken regional und mit dem Rohkaffee-Weltmarkt erheblich; maßgeblich sind Ihre tatsächlichen Ausgaben, die Sie im Rechner eintragen.',
      },
      {
        typ: 'text',
        titel: 'Stromkosten der Maschine grob einordnen',
        html: `<p>Bei Kaffeemaschine und Vollautomat fällt neben den Bohnen auch <strong>Strom</strong> an — meist weniger, als man denkt, aber nicht null. Den größten Anteil hat nicht das Brühen selbst, sondern das <strong>Aufheizen und Warmhalten</strong>: Geräte, die lange im Stand-by bleiben oder eine Warmhalteplatte betreiben, ziehen über den Tag spürbar Strom. Ein Vollautomat mit Schnellaufheizung und automatischer Abschaltung ist hier sparsamer.</p><p>Als grobe Orientierung liegen die jährlichen Stromkosten einer regelmäßig genutzten Maschine im niedrigen zweistelligen Eurobereich — ein kleiner, aber realer Posten neben dem Bohnenpreis. Wer es genau wissen will, findet die Leistungsaufnahme in Watt auf dem Typenschild und kann den Verbrauch mit dem <strong>Stromkosten-Rechner</strong> bestimmen, statt ihn hier zu schätzen. Für die reine Kaffee-Kostenrechnung genügt es, den Strom als kleinen Aufschlag auf den Tassenpreis mitzudenken; den Löwenanteil machen ohnehin die Zutaten und — bei Café-Besuchen — der Aufschlag außer Haus aus. Über die Lebensdauer eines Geräts können Anschaffung und Strom zusammen einige Hundert Euro ausmachen, verteilt auf viele Tausend Tassen bleibt der Aufschlag je Tasse aber gering.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Umstieg spart: vom Café zum Filterkaffee',
        schritte: [
          { label: 'Café to go (2 Tassen/Tag)', formel: '2 × 3,50 € × 365', ergebnis: '2.555 €/Jahr' },
          { label: 'Filterkaffee zu Hause', formel: '2 × 0,15 € × 365', ergebnis: '110 €/Jahr' },
          { label: 'Ersparnis pro Jahr', formel: '2.555 − 110', ergebnis: '≈ 2.445 €' },
          { label: 'Ersparnis über 5 Jahre', formel: '2.445 × 5', ergebnis: '≈ 12.225 €' },
        ],
        fazit: 'Schon ein teilweiser Umstieg verändert die Summe deutlich. Wer den täglichen Coffee to go durch selbst gebrühten Filterkaffee ersetzt, spart bei zwei Tassen rund 2.445 Euro im Jahr — über fünf Jahre mehr als 12.000 Euro. In der Praxis muss es kein kompletter Verzicht sein: Schon den Alltagskaffee zu Hause zu kochen und das Café für besondere Momente zu reservieren, bringt den Großteil der Ersparnis. Der Rechner zeigt für Ihre eigene Tassenzahl und Ihren Preis, wie groß der Effekt eines solchen Umstiegs konkret wäre — und ab welcher Nutzung sich sogar die Anschaffung einer besseren Maschine rechnet. Eine gute Thermoskanne und Bohnen kosten zusammen oft unter 50 Euro — der Betrag ist bei täglichem Konsum meist schon im ersten Monat wieder drin.',
      },
      {
        typ: 'statistik',
        titel: 'So viel sind 5, 10 und 30 Jahre Kaffee',
        werte: [
          { label: '1 Jahr', wert: '≈ 2.555 €', hinweis: 'Café to go, 2 Tassen/Tag als Beispiel' },
          { label: '5 Jahre', wert: '≈ 12.775 €' },
          { label: '10 Jahre', wert: '≈ 25.550 €' },
          { label: '30 Jahre', wert: '≈ 76.650 €', hinweis: 'Größenordnung eines Kleinwagens oder mehrerer Urlaube' },
        ],
      },
      {
        typ: 'text',
        titel: 'Was die Hochrechnung zeigt — und was nicht',
        html: `<p>Große Mehrjahressummen wirken eindrucksvoll, lassen sich aber leicht missverstehen. Die rund 76.000 Euro für 30 Jahre Café-Kaffee entstehen nur, wenn man jeden Tag zwei Tassen außer Haus kauft und der Preis konstant bleibt — beides sind Annahmen, keine Vorhersagen. Schon wer am Wochenende zu Hause bleibt oder gelegentlich pausiert, liegt deutlich darunter. Die Zahl ist also eine Obergrenze des Modells, kein Schicksal.</p><p>Sinnvoll ist die Hochrechnung trotzdem: Sie übersetzt eine unscheinbare Gewohnheit in eine greifbare Größenordnung und macht Entscheidungen vergleichbar. Ob dieses Geld besser angelegt wäre, ist eine persönliche Frage — für manche ist der tägliche Café-Besuch ein fester Bestandteil von Lebensqualität, für andere ein leicht verzichtbarer Posten. Der Rechner trifft diese Wertung nicht. Er zeigt nur die Summe, damit Sie sie bewusst gegen den Nutzen abwägen können. Genau darin liegt der praktische Wert: nicht im Verzicht um seiner selbst willen, sondern in der informierten Wahl.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Wie man Kaffeekosten senkt',
        punkte: [
          'Den Alltagskaffee zu Hause kochen, das Café bewusst für besondere Momente nutzen.',
          'Lose Bohnen oder Filterkaffee sind pro Tasse am günstigsten.',
          'Kapsel- und Pad-Systeme nach dem Preis pro Tasse bewerten, nicht nur nach dem Komfort.',
          'Eine Maschine erst kaufen, wenn sich die Anschaffung über die Nutzung rechnet.',
          'Geräte mit automatischer Abschaltung wählen — das spart Standby-Strom.',
          'Beim Außer-Haus-Kaffee auf Treue- oder Mehrwegrabatte achten.',
          'Die eigene Tassenzahl realistisch erfassen — gefühlt trinkt man oft weniger als tatsächlich.',
          'Mit den eigenen Zahlen rechnen statt mit pauschalen Schätzwerten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Eigene Zahlen einsetzen statt Schätzwerte',
        text: 'Die größte Genauigkeit erreichen Sie mit Ihren echten Werten: Wie viele Tassen trinken Sie wirklich pro Tag, und was kostet eine Tasse bei Ihrer Zubereitung? Rechnen Sie den Tassenpreis zu Hause einmal selbst aus — Packungspreis geteilt durch die Zahl der Tassen, die eine Packung ergibt. Bei Kapseln ist es der Packungspreis geteilt durch die Kapselzahl. Für den Café-Kaffee nehmen Sie den tatsächlich gezahlten Preis. Die im Rechner hinterlegten Werte sind nur Richtwerte als Startpunkt; Ihre persönliche Summe kann deutlich darüber oder darunter liegen. Schon eine kurze, ehrliche Bestandsaufnahme zeigt, wo das Geld wirklich hingeht — und ob sich eine Umstellung für Sie lohnt. Diese fünf Minuten Rechnen liefern einen ehrlicheren Wert als jede pauschale Faustregel, weil Ihr Konsum und Ihre Preise individuell sind.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Preise sind Referenzwerte, regional variabel',
        text: 'Alle voreingestellten Preise auf dieser Seite sind redaktionelle Richtwerte mit Stand 2026 und dienen nur der Orientierung. Die tatsächlichen Kosten schwanken erheblich — nach Region, Marke, Café und der Entwicklung des Rohkaffee-Weltmarkts, der in den letzten Jahren spürbar in Bewegung war. Auch innerhalb einer Stadt liegen Café-Preise weit auseinander. Maßgeblich sind deshalb immer Ihre eigenen Ausgaben, die Sie im Rechner eintragen können. Die Hochrechnungen zeigen Größenordnungen, keine exakte Prognose: Sie verändern sich mit jeder Preis- oder Gewohnheitsänderung. Auch die voreingestellten Café-Preise sind nur Mittelwerte — in Großstädten liegen sie oft höher, in kleineren Orten teils darunter. Dieser Rechner ist ein Werkzeug zur Orientierung, keine Ernährungs- oder Finanzberatung.',
      },
    ],
    quellen: [
      { titel: 'Deutscher Kaffeeverband — Deutscher Kaffeemarkt 2025 (02.04.2026)', url: 'https://www.kaffeeverband.de/media/presse_pdf/Deutscher_Kaffeemarkt_2025.pdf', hinweis: 'Pro-Kopf-Konsum rund 161 Liter.' },
      { titel: 'Statistisches Bundesamt (Destatis) — Verbraucherpreise', url: 'https://www.destatis.de', hinweis: 'Hintergrund zur Preisentwicklung bei Kaffee.' },
      { titel: 'Methodik der Hochrechnung', hinweis: 'Kosten = Tassen pro Tag × Preis pro Tasse × Tage; Jahres- und Mehrjahressummen entsprechend hochgerechnet. Voreingestellte Tassenpreise sind Richtwerte (Stand 2026), die eigene Eingabe bleibt maßgeblich.' },
    ],
  },
  {
    slug: 'lieferservice-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Lieferservice-Rechner',
    beschreibung: 'Berechnen Sie Ihre Lieferservice-Kosten pro Monat und Jahr — mit Vergleich zum Selberkochen und Spartipps.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Lieferservice-Rechner — Was kostet Bestellen?',
    metaDescription: 'Lieferservice-Rechner: Berechnen Sie Ihre monatlichen und jährlichen Lieferkosten. Mit Vergleich zum Selberkochen und Sparpotenzial. ✓ Mit KI-Erklärung.',
    keywords: ['lieferservice rechner', 'lieferservice kosten', 'lieferdienst kosten', 'bestellen kosten', 'lieferando kosten', 'selber kochen sparen', 'essenslieferung kosten', 'liefergebühr rechner', 'lieferdienst vs selber kochen', 'essen bestellen kosten'],
    icon: '🛵',
    beispiel: 'Beispiel: 3× pro Woche à 25 € + 3 € Liefergebühr + 2 € Trinkgeld = 3 × 30 × 52 = 4.680 € pro Jahr.',
    faq: [
      {
        frage: 'Wie viel kostet der Lieferdienst im Monat?',
        antwort: `Das hängt vor allem davon ab, wie oft Sie bestellen. Bei ${ganz(LS.kostenProBestellung)} € je Bestellung (${LS_EINGABE.bestellwert} € Essen, ${LS_EINGABE.liefergebuehr} € Liefergebühr, ${LS_EINGABE.trinkgeld} € Trinkgeld) sind es mit einer Bestellung pro Woche ${lsMonat(1)} € im Monat, mit zwei ${lsMonat(2)} € und mit drei ${lsMonat(3)} €. Tragen Sie oben Ihre eigenen Beträge ein.`,
      },
      {
        frage: 'Wie viel kostet Selberkochen pro Mahlzeit?',
        antwort: `Der Rechner nimmt ${LS.selbstKochenProMahlzeit} € je Mahlzeit an. Das ist ein Richtwert: Je nach Rezept und Zutaten sind es etwa 3–5 € pro Person, bei einfachen Gerichten wie Pasta, Reis mit Gemüse oder Suppe 1,50–3 €. Eine Lieferbestellung liegt mit Gebühr und Trinkgeld oft bei 20–35 €.`,
      },
      {
        frage: `Lohnt sich ein Lieferpass (z. B. ${LIEFERPASS.anbieter})?`,
        antwort: `Sobald die gesparten Liefergebühren die Monatsgebühr übersteigen. ${LIEFERPASS.anbieter} kostet ${eur(LIEFERPASS.preisMonat)} € im Monat (Stand ${LP_STAND}). Bei ${LS_EINGABE.liefergebuehr} € Liefergebühr lohnt sich das ab ${LP_AB} Bestellungen im Monat. Bei drei Bestellungen pro Woche sparen Sie rund ${ganz(Math.round(LP_GEBUEHREN))} € Liefergebühr im Monat, nach Abzug des Passes rund ${ganz(Math.round(LP_GEBUEHREN - LIEFERPASS.preisMonat))} €. Solche Pässe gelten meist erst ab einem Mindestbestellwert, und eine Servicegebühr kann trotzdem anfallen.`,
      },
      {
        frage: 'Wie kann ich beim Bestellen am meisten sparen?',
        antwort: `Die größten Hebel sind: Selbstabholung statt Lieferung (spart Liefergebühr und Trinkgeld, im Beispiel ${LS_EINGABE.liefergebuehr + LS_EINGABE.trinkgeld} € je Bestellung), Gutscheine und Aktionen nutzen, größere Mengen bestellen und am nächsten Tag aufwärmen, und generell seltener bestellen — schon eine Bestellung weniger pro Woche spart über 1.500 € im Jahr.`,
      },
      {
        frage: 'Ist Selberkochen wirklich immer günstiger?',
        antwort: `Fast immer. Im Beispiel dieses Rechners kostet eine Bestellung ${ganz(LS.kostenProBestellung)} €, eine selbst gekochte Mahlzeit ${LS.selbstKochenProMahlzeit} €. Bestellen ist damit das ${eur(LS_VIELFACHES, 1)}-Fache. Selbst aufwendige Gerichte mit hochwertigen Zutaten kosten selten mehr als 8–10 € pro Person. Eine Ausnahme können Gerichte sein, für die Sie besondere Geräte oder seltene Zutaten kaufen müssten, zum Beispiel Sushi.`,
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Bestellen wirklich kostet',
        html: `<p>Ein paar Klicks auf dem Smartphone, und kurze Zeit später steht das Essen vor der Tür. Lieferdienste sind bequem — doch was sie übers Jahr kosten, bleibt oft unsichtbar, weil jede einzelne Bestellung für sich harmlos wirkt. Dieser Rechner macht die Summe sichtbar: Er multipliziert die <strong>Kosten je Bestellung</strong> (Bestellwert plus Liefergebühr plus Trinkgeld) mit der wöchentlichen Bestellfrequenz und rechnet auf Monat und Jahr hoch.</p><p>Spannend wird der Blick erst im Jahresmaßstab. Eine 30-Euro-Bestellung dreimal pro Woche sind schnell mehrere Tausend Euro im Jahr — Geld, das im Alltag kaum auffällt, weil es in kleinen Häppchen abfließt. Es geht dabei nicht um ein Verbot: Bestellen darf seinen Platz haben. Der Rechner liefert nur die Zahl, mit der sich bewusster entscheiden lässt. Wer die Lieferkosten ins gesamte Monatsbudget einordnen möchte, nutzt ergänzend den <a href="/alltag/budget-rechner">Budget-Rechner</a>. So zeigt sich, welchen Anteil das Bestellen an den gesamten Lebenshaltungskosten hat. Bei drei Bestellungen pro Woche sind es im Beispiel ${lsMonat(3)} € im Monat.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Eine typische Bestellung über das Jahr',
        schritte: [
          { label: 'Bestellwert (Speisen)', formel: '', ergebnis: '25 €' },
          { label: 'Liefergebühr', formel: '', ergebnis: '3 €' },
          { label: 'Trinkgeld', formel: '', ergebnis: '2 €' },
          { label: 'Kosten je Bestellung', formel: '25 + 3 + 2', ergebnis: '30 €' },
          { label: 'Pro Woche', formel: '30 × 3', ergebnis: '90 €' },
          { label: 'Pro Jahr', formel: '90 × 52', ergebnis: '4.680 €' },
          { label: 'Pro Monat', formel: '4.680 ÷ 12', ergebnis: '390 €' },
        ],
        fazit: 'Eine 25-Euro-Bestellung wird mit Liefergebühr und Trinkgeld schnell zur 30-Euro-Ausgabe. Dreimal pro Woche bestellt, sind das 90 € in der Woche, 390 € im Monat und 4.680 € im Jahr. Genau diese Hochrechnung überrascht die meisten, denn im Moment der Bestellung denkt niemand an die Jahressumme. Der Rechner addiert alle drei Bausteine — Bestellwert, Liefergebühr und Trinkgeld — und multipliziert sie mit Ihrer tatsächlichen Frequenz. So entsteht aus vielen kleinen Beträgen eine greifbare Zahl. Wichtig ist dabei keine Schuld: Die Bequemlichkeit hat ihren Wert. Sichtbar wird nur, an welcher Stelle sich der größte Hebel verbirgt — meist nicht beim einzelnen Preis, sondern bei der Häufigkeit.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wie die Bestellfrequenz die Jahreskosten treibt',
        schritte: [
          { label: 'Kosten je Bestellung', formel: '25 + 3 + 2', ergebnis: '30 €' },
          { label: '1× pro Woche', formel: '30 × 52', ergebnis: '1.560 €/Jahr' },
          { label: '2× pro Woche', formel: '30 × 2 × 52', ergebnis: '3.120 €/Jahr' },
          { label: '3× pro Woche', formel: '30 × 3 × 52', ergebnis: '4.680 €/Jahr' },
          { label: 'Hebel je Bestellung/Woche', formel: '30 × 52', ergebnis: '1.560 €/Jahr' },
        ],
        fazit: 'Die Frequenz ist der eigentliche Kostentreiber. Jede zusätzliche Bestellung pro Woche schlägt bei 30 € mit rund 1.560 € im Jahr zu Buche — denn 30 € mal 52 Wochen ergeben genau diese Summe. Wer von drei auf zwei Bestellungen pro Woche geht, spart also rund 1.560 € im Jahr, ohne komplett zu verzichten. Das ist die ermutigende Botschaft hinter der Staffel: Man muss nicht aufhören zu bestellen, um spürbar zu sparen. Schon eine einzige Bestellung weniger pro Woche entspricht über das Jahr dem Preis eines Kurzurlaubs. Der Rechner zeigt diese Staffel für Ihre eigenen Werte und macht den Hebel sofort greifbar.',
      },
      {
        typ: 'vergleich',
        titel: 'Bestellen gegen Selberkochen',
        spalteA: 'Bestellen',
        spalteB: 'Selberkochen',
        zeilen: [
          { kriterium: 'Kosten je Mahlzeit/Person', a: '20–35 €', b: '3–5 € (einfach 1,50–3 €)' },
          { kriterium: 'Zusatzkosten', a: 'Liefergebühr, Servicepauschale, Trinkgeld', b: 'einmalige Grundausstattung in der Küche' },
          { kriterium: 'Zeitaufwand', a: 'gering, 30–45 Min Wartezeit', b: 'Einkauf, Kochen und Aufräumen' },
          { kriterium: 'Jahreskosten bei 3×/Woche', a: '≈ 4.680 €', b: `≈ ${ganz(LS.selbstKochenProJahr)} € (${LS.selbstKochenProMahlzeit} € × ${LS_EINGABE.bestellungenProWoche} × 52)` },
          { kriterium: 'Kontrolle über Zutaten', a: 'gering, festes Gericht', b: 'voll: Menge, Frische und Würzung selbst bestimmt' },
          { kriterium: 'Differenz pro Jahr', a: 'Referenz', b: `rund ${ganz(LS.ersparnisProJahr)} € weniger` },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Die versteckten Kosten einer Bestellung',
        text: 'Der Speisenpreis ist nur ein Teil der Rechnung. Hinzu kommen meist eine Liefergebühr von 2–5 €, in vielen Apps eine prozentuale Servicepauschale, ein Mindestbestellwert, der zu Zusatzbestellungen verleitet, sowie Trinkgeld. So wird aus einer 25-Euro-Bestellung schnell eine Ausgabe von 30 € oder mehr. Ein Grund für die höheren Preise liegt im Hintergrund: Lieferdienste behalten laut Statista 13–30 % des Bestellwerts als Provision der Gastronomie ein — diese Kosten fließen in die Endpreise ein. Deshalb sind Direktbestellung beim Restaurant und vor allem Selbstabholung oft spürbar günstiger. Wer die Nebenkosten kennt, wird beim nächsten Mindestbestellwert nicht mehr automatisch ein zusätzliches Getränk in den Warenkorb legen, nur um die Schwelle zu erreichen. Auch dynamische Liefergebühren spielen eine Rolle: Zu Stoßzeiten oder bei schlechtem Wetter steigen sie in manchen Apps spürbar an, und kurze Lieferdistanzen werden teils mit Mindestpauschalen belegt. Ein Blick auf die Aufschlüsselung vor dem Bezahlen lohnt sich daher fast immer.',
      },
      {
        typ: 'statistik',
        titel: 'Der Liefermarkt in Zahlen',
        werte: [
          { label: 'Lieferando-Datenbasis', wert: '16 Mio.', hinweis: 'Bestellprofile im Report 2024/25' },
          { label: 'Partner-Gastronomien', wert: '~38.000', hinweis: 'in über 2.000 Städten in Deutschland' },
          { label: 'Ø Bestellwert', wert: '≈ 25,80 €', hinweis: 'Just Eat Takeaway, Nordeuropa; stützt den 25–30-€-Korridor' },
          { label: 'Gastro-Provision der Lieferdienste', wert: '13–30 %', hinweis: 'Statista; erhöht die Endpreise gegenüber Direktbestellung' },
          { label: 'Selbstgekochte Mahlzeit', wert: '3–5 €/Person', hinweis: 'einfache Gerichte sogar 1,50–3 € pro Portion' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Spar-Hebel mit typischer Ersparnis',
        kopf: ['Strategie', 'So funktioniert es', 'Ersparnis'],
        zeilen: [
          ['Selbstabholung', 'Bestellung selbst im Restaurant abholen', `Liefergebühr und Trinkgeld, im Beispiel ${LS_EINGABE.liefergebuehr + LS_EINGABE.trinkgeld} € je Bestellung`],
          ['Meal-Prep', 'Sonntags für mehrere Tage vorkochen', `rund ${ganz(LS.kostenProBestellung - LS.selbstKochenProMahlzeit)} € je ersetzter Bestellung`],
          ['Lieferpass', `Monatsgebühr, lohnt sich bei ${LS_EINGABE.liefergebuehr} € Liefergebühr ab ${LP_AB} Bestellungen im Monat`, 'Liefergebühren entfallen'],
          ['Aktionen/Gutscheine', 'Neukunden- und Treuerabatte nutzen', '5–15 % je Bestellung'],
          ['Frequenz senken', 'Eine Bestellung pro Woche weniger', '≈ 1.560 € pro Jahr'],
        ],
        fussnote: 'Die Hebel lassen sich kombinieren, wirken aber unterschiedlich stark: Die größte Einzelersparnis bringt fast immer das Senken der Frequenz, weil sie direkt auf die Jahressumme durchschlägt. Selbstabholung und Gutscheine senken den Preis pro Bestellung, ändern aber nichts an der Häufigkeit. Ein Lieferpass lohnt sich nur, wenn die gesparten Liefergebühren die Monatsgebühr übersteigen — bei seltenen Bestellungen ist er ein Verlustgeschäft. Vorsicht ist bei Aktionen geboten: Rabattcodes senken zwar den Einzelpreis, verleiten aber leicht dazu, häufiger zu bestellen, und heben den Spareffekt damit wieder auf.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Lohnt sich ein Lieferpass? Der Break-even',
        schritte: [
          { label: 'Monatsgebühr Lieferpass', formel: '', ergebnis: `${eur(LIEFERPASS.preisMonat)} € (${LIEFERPASS.anbieter})` },
          { label: 'Gesparte Liefergebühr je Bestellung', formel: '', ergebnis: '≈ 3 €' },
          { label: 'Break-even', formel: `${eur(LIEFERPASS.preisMonat)} ÷ ${LS_EINGABE.liefergebuehr}`, ergebnis: `≈ ${eur(LP_GLEICH, 1)} Bestellungen/Monat` },
          { label: 'Bei 4 Bestellungen/Monat', formel: `4 × ${LS_EINGABE.liefergebuehr} − ${eur(LIEFERPASS.preisMonat)}`, ergebnis: `+ ${eur(lpSaldo(4))} € Ersparnis` },
          { label: 'Bei 1 Bestellung/Monat', formel: `1 × ${LS_EINGABE.liefergebuehr} − ${eur(LIEFERPASS.preisMonat)}`, ergebnis: `− ${eur(-lpSaldo(1))} € Verlust` },
        ],
        fazit: `Ein Lieferpass wie ${LIEFERPASS.anbieter} rechnet sich nur ab einer bestimmten Bestellhäufigkeit. Die Logik ist einfach: Man teilt die Monatsgebühr durch die je Bestellung gesparte Liefergebühr. Bei ${eur(LIEFERPASS.preisMonat)} € Gebühr (Stand ${LP_STAND}) und ${LS_EINGABE.liefergebuehr} € gesparter Liefergebühr liegt der Break-even bei rund ${eur(LP_GLEICH, 1)} Bestellungen im Monat, der Pass lohnt sich also ab ${LP_AB}. Wer viermal im Monat bestellt, spart rund ${ganz(Math.round(lpSaldo(4)))} € monatlich; wer nur einmal bestellt, zahlt mit dem Pass rund ${ganz(Math.round(-lpSaldo(1)))} € drauf. Entscheidend ist die ehrliche Einschätzung der eigenen Frequenz — und der Hinweis, dass ein Pass auch dazu verleiten kann, häufiger zu bestellen, nur um ihn auszunutzen. Genau dann kehrt sich der vermeintliche Spareffekt ins Gegenteil.`,
      },
      {
        typ: 'text',
        titel: 'Der Lieferpass ist auch nur ein Abo',
        html: `<p>Ein Lieferpass mit fester Monatsgebühr ist im Kern ein <strong>Abo</strong> — und teilt dessen typische Tücke: Er läuft weiter, ob man ihn nutzt oder nicht. In Monaten, in denen seltener bestellt wird, zahlt man die Gebühr trotzdem. Deshalb lohnt es sich, den Pass wie jedes andere Abo regelmäßig zu prüfen und in bestellarmen Phasen zu pausieren oder zu kündigen.</p><p>Wer den Überblick über alle laufenden Abos behalten will — vom Streaming bis zum Lieferpass — findet im <a href="/alltag/abo-rechner">Abo-Rechner</a> das passende Werkzeug. Die gleiche Logik gilt für viele kleine Komfort-Ausgaben: Einzeln kaum spürbar, summieren sie sich über das Jahr zu festen Beträgen. Der bewusste Umgang beginnt nicht mit Verzicht, sondern mit dem Überblick darüber, was tatsächlich genutzt wird und was nur aus Gewohnheit weiterläuft. Ein praktischer Test: Wer den Pass einen Monat lang pausiert und dabei kaum etwas vermisst, braucht ihn vermutlich nicht dauerhaft.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Bewusster bestellen — ohne Verzicht',
        punkte: [
          'Die eigene Bestellfrequenz ehrlich einschätzen — oft bestellt man häufiger, als man denkt.',
          'Einen festen Koch- oder Meal-Prep-Tag pro Woche einplanen, um eine Bestellung gezielt zu ersetzen.',
          'Bei passender Gelegenheit Selbstabholung wählen und so Liefergebühr und Trinkgeld sparen.',
          'Den Mindestbestellwert nicht durch unnötige Zusatzartikel künstlich erreichen.',
          'Vor dem Abschluss eines Lieferpasses den eigenen Break-even durchrechnen.',
          'Rabattaktionen nur nutzen, wenn ohnehin bestellt wird — nicht als Anlass für eine Extra-Bestellung.',
          'Direkt beim Restaurant bestellen, wenn das günstiger ist als über die Plattform.',
        ],
      },
      {
        typ: 'text',
        titel: 'Warum wir trotzdem bestellen',
        html: `<p>Die Gründe fürs Bestellen sind nachvollziehbar: Zeitmangel nach einem langen Arbeitstag, fehlende Lust oder Übung beim Kochen, die Freude an Abwechslung oder schlicht Bequemlichkeit. Nichts davon ist verkehrt — Zeit und Nerven haben ebenfalls einen Wert, und ein gelegentliches Lieblingsgericht vom Lieblingsrestaurant ist gut investiertes Geld.</p><p>Der Rechner will deshalb nicht moralisieren, sondern eine Grundlage schaffen. Wer weiß, dass eine Bestellung weniger pro Woche rund 1.560 € im Jahr ausmacht, kann selbst abwägen, wo die Grenze zwischen sinnvollem Komfort und reiner Gewohnheit verläuft. Was an Bestellungen eingespart wird, muss nicht auf dem Konto versickern: Mit dem <a href="/finanzen/sparrechner">Sparrechner</a> lässt sich durchspielen, wie aus einem regelmäßig zurückgelegten Betrag über die Jahre eine spürbare Rücklage wird. So wird aus bewusstem Bestellen ein konkreter finanzieller Vorteil, ganz ohne Verzichtsgefühl. Auch die Gesundheit profitiert oft nebenbei, weil selbst gekochte Mahlzeiten in der Regel weniger Salz, Zucker und Fett enthalten als Lieferküche — das ist aber ein willkommener Nebeneffekt, kein moralischer Maßstab.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte statt Einzelfall',
        text: 'Die genannten Werte sind Marktdurchschnitte mit Stand 2024/2025 aus Quellen wie dem Lieferando-Report, Statista und Just Eat Takeaway. Sie dienen der Einordnung — die tatsächlichen Kosten hängen von Stadt, Anbieter, Restaurant und Ihren konkreten Bestellungen ab und können deutlich abweichen. Der Rechner bildet ausschließlich die von Ihnen eingegebenen Beträge ab. Es geht ausdrücklich nicht darum, Lieferdienste schlechtzureden — sie schaffen Komfort und unterstützen die Gastronomie. Ziel ist allein Transparenz: zu sehen, was die eigene Bestellgewohnheit übers Jahr kostet, und auf dieser Basis frei zu entscheiden. Die Beispielwerte auf dieser Seite veranschaulichen die Methodik; im Rechner zählen nur Ihre eigenen Zahlen. Auch die Jahres-Hochrechnung ist bewusst vereinfacht: Sie hält die heutigen Preise konstant und unterstellt eine gleichmäßige Bestellfrequenz, während der reale Alltag mit Urlauben, Aktionen und Preissteigerungen schwankt.',
      },
    ],
    quellen: [
      { titel: 'Lieferando Report 2024/25 (Just Eat Takeaway)', hinweis: 'Datenbasis 16 Mio. Bestellprofile bei ~38.000 Partner-Gastronomien in über 2.000 Städten; Civey-Umfrage 2.500 Befragte.' },
      { titel: 'Statista: Lieferdienst-Provisionen', hinweis: 'Lieferdienste behalten 13–30 % des Bestellwerts als Gastro-Provision ein; beeinflusst Endpreise und macht Selbstabholung günstiger.' },
      { titel: 'Just Eat Takeaway: durchschnittlicher Bestellwert', hinweis: 'Ø Bestellwert Nordeuropa ~25,80 €; stützt den typischen 25–30-€-Korridor.' },
      { titel: 'Lieferservice-Methodik', hinweis: `Jahreskosten = Bestellungen/Woche × (Bestellwert + Liefergebühr + Trinkgeld) × 52. Selberkochen mit ${LS.selbstKochenProMahlzeit} € je Mahlzeit angenommen, eine Bestellung zählt als eine Mahlzeit. Keine Anbieterempfehlung.` },
    ],
  },
  {
    slug: 'abo-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Abo-Rechner',
    beschreibung: 'Alle Abos auf einen Blick: Berechnen Sie Ihre monatlichen und jährlichen Abo-Kosten — mit Ranking und Spartipps.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Abo-Rechner — Was kosten alle Ihre Abos?',
    metaDescription: 'Abo-Rechner: Berechnen Sie die Gesamtkosten aller Abos pro Monat, Jahr und Jahrzehnt. Mit Tortendiagramm, Ranking und Kündigungstipps. ✓ Mit KI-Erklärung.',
    keywords: ['abo rechner', 'abo kosten', 'abonnement kosten', 'monatliche abos', 'streaming abos kosten', 'abo übersicht', 'abo kündigen sparen', 'fixkosten rechner', 'abos berechnen', 'abo vergleich'],
    icon: '🔄',
    beispiel: `Beispiel: Netflix (${eur(aboPreis('Netflix'))} €) + Spotify (${eur(aboPreis('Spotify'))} €) + Fitnessstudio (${aboPreis('Fitnessstudio')} €) + Handy (${aboPreis('Handy-Vertrag')} €) = ${eur(AB.gesamtMonatlich)} €/Monat = ${eurP(AB.gesamtJaehrlich)} €/Jahr.`,
    faq: [
      {
        frage: 'Wie viel geben Deutsche durchschnittlich für Abos aus?',
        antwort: 'Für digitale Abos wie Streaming, Musik und Cloud sind es im Schnitt 62 € im Monat je Haushalt, im Vorjahr waren es 55 € (BearingPoint Submix-Studie 2026). 19 % der Haushalte zahlen mehr als 100 €. In zehn Jahren werden aus 62 € im Monat 7.440 €. Fitnessstudio und Handytarif zählen nicht zu den digitalen Abos und kommen dazu.',
      },
      {
        frage: 'Welche Abos werden am häufigsten vergessen?',
        antwort: 'Am häufigsten werden kleine digitale Abos vergessen: Cloud-Speicher, App-Abonnements, VPN-Dienste und kostenlose Testphasen, die automatisch kostenpflichtig werden. Prüfen Sie regelmäßig Ihre App-Store-Einstellungen und Kontoauszüge auf unbekannte Abbuchungen.',
      },
      {
        frage: 'Wie kann ich ungenutzte Abos finden?',
        antwort: 'Gehen Sie Ihre Kontoauszüge der letzten 3 Monate durch und markieren Sie jede wiederkehrende Abbuchung. Fragen Sie sich bei jedem Posten: Habe ich das in den letzten 30 Tagen genutzt? Wenn nicht, kündigen Sie probeweise — die meisten Dienste können jederzeit wieder aktiviert werden.',
      },
      {
        frage: 'Lohnt sich ein Jahresabo gegenüber dem Monatsabo?',
        antwort: 'Oft ja, rechnen Sie es kurz nach: Kostet ein Dienst 12 € im Monat und das Jahresabo 120 €, sparen Sie 24 € im Jahr, das sind rund 17 %. Es lohnt sich nur bei Diensten, die Sie sicher das ganze Jahr nutzen. Sonst zahlen Sie im Voraus für Monate, in denen Sie den Dienst nicht brauchen.',
      },
      {
        frage: 'Wie oft sollte ich meine Abos überprüfen?',
        antwort: 'Einmal im Quartal genügt. Setzen Sie sich einen festen Termin, z. B. am ersten Sonntag jedes Quartals. So verhindern Sie, dass ungenutzte Abos über Monate weiterlaufen und unnötig Geld kosten.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Abos — die Fixkosten des digitalen Alltags',
        html: `<p><strong>Abonnements</strong> sind zu festen Kosten des digitalen Alltags geworden: Streaming, Musik, Cloud-Speicher, Fitnessstudio, Software und Mobilfunk werden Monat für Monat automatisch abgebucht. Jeder einzelne Betrag wirkt klein — in der Summe entsteht aber ein fester Kostenblock, der oft unbemerkt mitläuft. Dieser Rechner trägt alle laufenden Abos zusammen, bildet die <strong>Monats-, Jahres- und Jahrzehnt-Kosten</strong> und zeigt mit Tortendiagramm und Ranking, welches Abo den größten Anteil ausmacht.</p><p>Die Rechnung selbst ist denkbar einfach: Alle monatlichen Beträge werden addiert und mit zwölf multipliziert. Aufschlussreich ist erst der Gesamtblick — denn wenn alle Posten nebeneinanderstehen, fällt auf, was sich tatsächlich summiert. Wer wissen möchte, wie viele <strong>Arbeitsstunden</strong> hinter den Abo-Kosten stecken, kann das mit dem <a href="/finanzen/stundenlohn-rechner">Stundenlohn-Rechner</a> nachsehen — ${eurP(AB.gesamtJaehrlich)} € im Jahr entsprechen bei ${AB_STUNDENLOHN} € Netto-Stundenlohn rund ${AB_STUNDEN} Arbeitsstunden, also mehr als einer ganzen Arbeitswoche. Es geht dabei nicht um Verzicht, sondern um Transparenz: Wer seine Abos kennt, entscheidet bewusster, wofür das Geld läuft, und behält ohne schlechtes Gewissen, was ihm wirklich etwas wert ist.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Der Abo-Markt in Zahlen',
        werte: [
          { label: 'Digitale Abos je Haushalt', wert: 'Ø 62 €/Monat', hinweis: 'BearingPoint Submix-Studie 2026, +7 € gegenüber Vorjahr' },
          { label: 'Haushalte über 100 €/Monat', wert: '19 %', hinweis: 'im Vorjahr noch 15 %' },
          { label: 'Nutzung von Bundles', wert: '29 %', hinweis: 'mehrere Dienste im Paket gebündelt' },
          { label: 'Abo-Kategorien je Haushalt', wert: 'Ø 2,3', hinweis: 'etwa Video, Musik und Cloud parallel' },
          { label: 'Hochrechnung auf das Jahr', wert: '≈ 744 €', hinweis: '62 € × 12, allein für digitale Abos' },
          { label: 'Hochrechnung auf zehn Jahre', wert: '≈ 7.440 €', hinweis: '62 € × 120, ohne künftige Preissteigerungen gerechnet' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: vier Abos über Monat, Jahr und Jahrzehnt',
        schritte: [
          { label: 'Netflix (Video-Streaming, Tarif Standard)', formel: '', ergebnis: `${eur(aboPreis('Netflix'))} €` },
          { label: 'Spotify (Musik, Tarif Premium)', formel: '', ergebnis: `${eur(aboPreis('Spotify'))} €` },
          { label: 'Fitnessstudio (Beispielwert)', formel: '', ergebnis: `${aboPreis('Fitnessstudio')} €` },
          { label: 'Handytarif (Beispielwert)', formel: '', ergebnis: `${aboPreis('Handy-Vertrag')} €` },
          { label: 'Summe pro Monat', formel: `${eur(aboPreis('Netflix'))} + ${eur(aboPreis('Spotify'))} + ${aboPreis('Fitnessstudio')} + ${aboPreis('Handy-Vertrag')}`, ergebnis: `${eur(AB.gesamtMonatlich)} €` },
          { label: 'Pro Jahr', formel: `${eur(AB.gesamtMonatlich)} × 12`, ergebnis: `${eurP(AB.gesamtJaehrlich)} €` },
          { label: 'In zehn Jahren', formel: `${eur(AB.gesamtMonatlich)} × 120`, ergebnis: `${eurP(AB.gesamtIn10Jahren)} €` },
        ],
        fazit: `Vier alltägliche Abos — Streaming, Musik, Fitnessstudio und Handytarif — kommen zusammen auf ${eur(AB.gesamtMonatlich)} € im Monat. Das wirkt überschaubar, ergibt über das Jahr aber ${eurP(AB.gesamtJaehrlich)} € und über ein Jahrzehnt ${eurP(AB.gesamtIn10Jahren)} €. Genau diese Hochrechnung macht den Unterschied sichtbar: Einzeln betrachtet entscheidet man bei jedem Abo locker, in der Summe geht es um einen vierstelligen Jahresbetrag. Der Rechner addiert beliebig viele Posten, multipliziert mit zwölf für die Jahreskosten und mit 120 für die Zehn-Jahres-Sicht. Wichtig ist dabei kein Spar-Zwang: Wer ein Abo bewusst und gern nutzt, behält es. Sichtbar wird vor allem, welche Posten man fast vergessen hatte — und genau dort lohnt der zweite Blick.`,
      },
      {
        typ: 'tabelle',
        titel: 'Typische Abo-Kategorien und Preisspannen',
        kopf: ['Kategorie', 'Beispiele', 'Preis pro Monat'],
        zeilen: [
          ['Video-Streaming', 'Netflix, Disney+, Prime, DAZN', stSpanne(['netflix', 'disney', 'prime', 'dazn'])],
          ['Musik-Streaming', 'Spotify, Apple Music', stSpanne(['spotify', 'apple-music'])],
          ['Fitness & Sport', 'Fitnessstudio, Sport-Apps', '10–60 €'],
          ['Cloud & Software', 'Cloud-Speicher, Office, VPN', '3–20 €'],
          ['Mobilfunk', 'SIM-only- und Smartphone-Tarife', '10–65 €'],
          ['Presse & Lesen', 'Zeitung, Magazine, Hörbücher', '5–25 €'],
        ],
        fussnote: 'Die Spannen sind Orientierungswerte aus dem deutschen Markt 2025/2026; der konkrete Preis hängt von Tarif, Nutzerzahl und Werbeoptionen ab. Werbefinanzierte Einstiegstarife liegen am unteren Rand, werbefreie Premium- oder 4K-Stufen am oberen. Auffällig ist, dass mehrere kleine Posten (Cloud, eine App, ein VPN) einzeln kaum ins Gewicht fallen, zusammen aber schnell 20 bis 30 € im Monat ergeben — und gerade diese kleinen Beträge sind es, die in der Kontoübersicht untergehen. Wer seine Abos in solche Kategorien sortiert, erkennt rasch, wo sich gleichartige Dienste überschneiden: etwa zwei Streaming-Anbieter mit ähnlichem Filmangebot oder eine Cloud, die der Handytarif ohnehin schon mitliefert. Die Kategorien-Sicht ist damit der erste Schritt, um Doppelungen aufzulösen.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Abo-Fallen, die leicht übersehen werden',
        text: 'Nicht der einzelne Preis ist das Problem, sondern die Masse und die Unsichtbarkeit. Drei Fallen tauchen besonders häufig auf: Erstens Gratis-Testphasen, die nach Ablauf automatisch in ein kostenpflichtiges Abo übergehen, ohne dass eine Erinnerung kommt. Zweitens doppelte Dienste — mehrere Streaming-Anbieter oder zwei Cloud-Speicher nebeneinander, von denen einer genügen würde. Drittens kleine App-Store- und Play-Store-Abos, die monatlich abgebucht werden und in der Kontoübersicht leicht untergehen. Hinzu kommt das klassische „irgendwann kündige ich das mal", das oft nie passiert. Tückisch ist außerdem, dass viele Abos bei Vertragsabschluss als „kostenlos" aktivierte Zusatzoptionen starten und erst nach der Testphase Geld kosten. Hilfreich ist eine feste Routine: ein fixer Termin pro Quartal, an dem alle wiederkehrenden Abbuchungen durchgesehen werden. Schon das bloße Auflisten deckt bei den meisten Menschen ein bis zwei vergessene Posten auf. Ein zweiter Blick lohnt sich besonders bei Abos, die über einen App-Store statt direkt beim Anbieter abgerechnet werden — sie tauchen in der normalen Vertragsübersicht oft gar nicht auf.',
      },
      {
        typ: 'text',
        titel: 'Streaming — der größte Kostentreiber',
        html: `<p>Den stärksten Schub bei den Abo-Kosten liefert das <strong>Streaming</strong>. Wo früher ein einzelner Dienst genügte, verteilen sich gefragte Filme, Serien und Sportrechte heute auf viele Anbieter — wer „alles" sehen will, bucht schnell drei oder vier Abos parallel. Laut der Simon-Kucher-Streaming-Studie 2025 ist das durchschnittliche Streaming-Budget binnen eines Jahres von 23 € auf rund <strong>30 € im Monat</strong> gestiegen, ein Plus von etwa 30 %. Gleichzeitig sagen 34 % der Befragten, ihre Streaming-Ausgaben seien zu hoch — unter den unter 39-Jährigen sind es sogar 48 %.</p><p>Der Hebel liegt hier weniger im Verzicht als im bewussten Wechseln: Wer Dienste gezielt für ein bis zwei Monate bucht, alles Interessante schaut und danach kündigt, zahlt deutlich weniger als bei vier Dauerabos. Hilfreich ist auch, Familien- oder Duo-Tarife zu prüfen, die mehrere Nutzer auf ein günstigeres Abo bringen. Wer das eingesparte Geld stattdessen langfristig anlegen möchte, kann mit dem <a href="/finanzen/etf-sparplanrechner">ETF-Sparplanrechner</a> durchspielen, was aus einem kleinen monatlichen Betrag über die Jahre werden kann.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Wie Haushalte ihre Abos nutzen',
        werte: [
          { label: 'Haushalte mit Videostreaming-Abo', wert: '76 %', hinweis: 'EY Digital Household Study' },
          { label: 'Abos je Haushalt (Durchschnitt)', wert: 'Ø 2,5', hinweis: 'Deloitte Media Consumer Survey 2024; 64 % mit mindestens einem Bezahl-Abo' },
          { label: 'Erwägen Kündigung wegen Preiserhöhung', wert: '31 %', hinweis: 'EY Digital Household Study' },
          { label: 'Finden Streaming-Ausgaben zu hoch', wert: '34 %', hinweis: 'Simon-Kucher 2025; bei unter 39-Jährigen sogar 48 %' },
          { label: 'Nutzen mehr Dienste als nötig', wert: '26 %', hinweis: 'Simon-Kucher 2025; bewusste Mehrfachnutzung' },
          { label: 'Vom Überangebot frustriert', wert: '58 %', hinweis: 'EY Digital Household Study; Suche und Auswahl als Belastung' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Monatsabo gegen Jahresabo — am Beispiel Musik-Streaming',
        spalteA: 'Monatsabo',
        spalteB: 'Jahresabo',
        zeilen: [
          { kriterium: 'Zahlweise', a: 'monatlich, jederzeit kündbar', b: 'einmal im Voraus für zwölf Monate' },
          { kriterium: 'Preis (Beispiel)', a: '12 €/Monat = 144 €/Jahr', b: 'rund 120 €/Jahr (≈ 10 €/Monat)' },
          { kriterium: 'Ersparnis', a: 'keine', b: '24 € im Jahr, rund 17 %' },
          { kriterium: 'Flexibilität', a: 'hoch — sofort beendbar', b: 'gering — Vorauszahlung ist gebunden' },
          { kriterium: 'Risiko', a: 'zahlt auch in ungenutzten Monaten', b: 'Geld gebunden, wenn man früher aufhört' },
          { kriterium: 'Kündigung', a: 'meist zum Monatsende möglich', b: 'erst zum Ende der bezahlten Laufzeit' },
          { kriterium: 'Liquidität', a: 'gleichmäßige kleine Beträge', b: 'einmalige größere Vorauszahlung' },
          { kriterium: 'Geeignet für', a: 'wer den Dienst nur zeitweise nutzt', b: 'wer den Dienst ganzjährig sicher nutzt' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Abo-Audit — die Routine gegen stille Abbuchungen',
        punkte: [
          'Einmal pro Quartal die Kontoauszüge der letzten drei Monate auf wiederkehrende Abbuchungen durchgehen.',
          'Bei jedem Abo die 30-Tage-Frage stellen: Habe ich diesen Dienst im letzten Monat wirklich genutzt?',
          'Doppelte Dienste aufspüren — etwa mehrere Streaming-Anbieter mit ähnlichem Angebot.',
          'Abos den Bereichen Bedürfnis und Wunsch zuordnen, um zu sehen, was wirklich verzichtbar wäre.',
          'App-Store- und Play-Store-Abos prüfen; dort laufen kleine Beträge oft unbemerkt weiter.',
          'Abgelaufene Gratis-Testphasen kontrollieren, bevor sie automatisch kostenpflichtig werden.',
          'Selten genutzte Abos kündigen oder gezielt rotieren statt dauerhaft parallel laufen zu lassen.',
          'Bei oft genutzten Diensten prüfen, ob ein Jahresabo oder ein Familien-/Duo-Tarif günstiger ist.',
          'Kündigungsfristen notieren, damit sich Verträge nicht automatisch um ein weiteres Jahr verlängern.',
          'Gemeinsam genutzte Abos in der Familie oder im Freundeskreis offen abrechnen, damit niemand doppelt zahlt.',
          'Einen festen Termin setzen, zum Beispiel den ersten Sonntag im Quartal, damit die Kontrolle nicht untergeht.',
        ],
      },
      {
        typ: 'text',
        titel: 'Abos als leichtester Fixkosten-Hebel',
        html: `<p>Bei der Haushaltsplanung gelten Abos als <strong>Fixkosten</strong> — wiederkehrende Beträge, die unabhängig vom täglichen Verhalten anfallen. Anders als Miete, Versicherungen oder ein Kredit lassen sie sich aber besonders leicht verändern: Ein unnötiges Abo ist mit wenigen Klicks gekündigt, während große Fixkosten oft nur mit Aufwand zu senken sind. Genau deshalb sind Abos der bequemste Hebel, um schnell Spielraum zu schaffen.</p><p>In der bekannten 50/30/20-Orientierung zählen viele Abos zu den Wünschen, manche (Mobilfunk, beruflich genutzte Software) eher zu den Bedürfnissen. Wer den Gesamtüberblick sucht, ordnet seine Abos am besten in ein vollständiges Haushaltsbudget ein — dafür eignet sich der <a href="/alltag/budget-rechner">Budget-Rechner</a>. Und was am Abo gespart wird, lässt sich mit dem <a href="/finanzen/sparrechner">Sparrechner</a> als wachsende Rücklage weiterdenken. Schon 30 € weniger im Monat sind 360 € mehr im Jahr — Geld, das ohne Einschnitt beim Lebensstandard frei wird, weil es zuvor in kaum genutzte Dienste floss. Genau das macht Abos zum dankbarsten Einstieg, wenn das Budget einmal Luft braucht.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Sparverhalten — so reagieren Haushalte',
        werte: [
          { label: 'Abo aus finanziellen Gründen beendet', wert: '17 %', hinweis: 'Zattoo TV-Streaming-Report 2025' },
          { label: 'Abo nur für kurze Zeit abgeschlossen', wert: '25 %', hinweis: 'Zattoo TV-Streaming-Report 2025; etwa für eine bestimmte Serie' },
          { label: 'Nutzen Super-Bundles', wert: '41 %', hinweis: 'Simon-Kucher 2025; mehrere Dienste im Paket gebündelt' },
          { label: 'Ø Bezahl-Abos je Person', wert: 'Ø 2,8', hinweis: 'Simon-Kucher 2025; leicht über dem Haushaltsschnitt' },
          { label: 'Wechsel zu temporären Buchungen', wert: 'steigend', hinweis: 'Dienst gezielt für ein bis zwei Monate, dann kündigen' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte statt Einzelfall',
        text: 'Die genannten Zahlen sind Marktdurchschnitte aus aktuellen Studien (2024–2026) und dienen nur der Einordnung — die tatsächlichen Kosten hängen von den konkret gebuchten Diensten, der Nutzerzahl und der gewählten Zahlweise ab. Der Rechner bildet ausschließlich die eingegebenen Beträge ab und gibt keine Empfehlung, welches Abo behalten oder gekündigt werden sollte; das bleibt eine persönliche Entscheidung. Auch die Hochrechnung auf zehn Jahre ist bewusst vereinfacht: Sie hält die heutigen Beträge konstant, während reale Abopreise sich über die Zeit verändern. Eine Beratung zu Verträgen, Kündigungsfristen oder Geldanlage ersetzt dieses Werkzeug nicht. Es schafft Transparenz über die Summe Ihrer laufenden Abos — die Bewertung, was davon den Preis wert ist, treffen Sie selbst. Ein Abo, das Freude bereitet oder beruflich gebraucht wird, ist gut investiertes Geld; es geht allein darum, die stillen und vergessenen Posten sichtbar zu machen. Wer regelmäßig hinschaut, behält die Kontrolle, ohne sich etwas zu verbieten — und genau das ist der eigentliche Zweck dieses Rechners.',
      },
    ],
    quellen: [
      { titel: 'BearingPoint Submix-Studie 2026', hinweis: 'Ø 62 €/Monat für digitale Abos je Haushalt; 19 % zahlen über 100 €/Monat; rund 2,3 Abo-Kategorien je Haushalt; Befragung in DE/FR/UK.' },
      { titel: 'Simon-Kucher Streaming-Studie 2025', hinweis: 'Ø Streaming-Budget 30 €/Monat (+30 %); 34 % empfinden die Ausgaben als zu hoch (unter 39-Jährige 48 %); Ø 2,8 Bezahl-Abos; 41 % nutzen Super-Bundles.' },
      { titel: 'EY Digital Household Study', hinweis: '76 % der Haushalte mit Videostreaming-Abo; 31 % erwägen Kündigung wegen Preiserhöhungen.' },
      { titel: 'Deloitte Media Consumer Survey 2024', hinweis: '64 % mit kostenpflichtigem Abo; Ø 2,5 Abos je Haushalt.' },
      { titel: 'Zattoo TV-Streaming-Report 2025', hinweis: '17 % beendeten ein Abo aus finanziellen Gründen; 25 % schlossen ein Abo nur für kurze Zeit ab.' },
      { titel: 'Abo-Kosten-Methodik', hinweis: 'Jahreskosten = Summe der Monatsbeträge × 12; Jahrzehnt = × 120. Marktdurchschnitte als Orientierung, individuelle Kosten variieren.' },
    ],
  },
  {
    slug: 'handykosten-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Handykosten-Rechner',
    beschreibung: 'Handykosten berechnen: Effektive Monatskosten, Jahreskosten und Kostenaufschlüsselung für Ihren Mobilfunkvertrag.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Handykosten-Rechner — Monatlich & jährlich',
    metaDescription: 'Handykosten berechnen: Effektive Monatskosten inkl. Gerät, Tarif und Zusatzoptionen ✓ Anbieter-Vergleich ✓ KI-Erklärung.',
    keywords: ['handykosten rechner', 'handykosten berechnen', 'handyvertrag kosten', 'mobilfunk kosten', 'handykosten pro monat', 'effektive handykosten', 'handytarif vergleich', 'monatliche handykosten', 'handyvertrag vergleich', 'smartphone kosten'],
    icon: '📱',
    beispiel: 'Beispiel: Tarif 15 €/Monat + Smartphone (600 €, 24-Monats-Vertrag = 25 €/Monat) + Auslandsoption 5 € = 45 € effektive Monatskosten = 540 €/Jahr.',
    faq: [
      {
        frage: 'Wie berechne ich meine tatsächlichen Handykosten?',
        antwort: 'Addieren Sie zum monatlichen Tarifpreis die Kosten für Ihr Gerät (Kaufpreis geteilt durch Nutzungsdauer in Monaten), Zusatzoptionen (z.B. Auslandsflatrate) und eventuelle Einmalgebühren (Anschlussgebühr geteilt durch Vertragslaufzeit). Das Ergebnis sind Ihre effektiven monatlichen Handykosten. Unser Rechner macht das automatisch für Sie.',
      },
      {
        frage: 'Ist ein Handyvertrag mit oder ohne Gerät günstiger?',
        antwort: 'In den meisten Fällen ist der Kauf eines Smartphones ohne Vertrag (separat) günstiger. Ein SIM-only-Tarif kostet oft nur 10–20 € pro Monat, während Verträge mit Gerät 40–65 € kosten. Über 24 Monate sparen Sie typischerweise 100–300 €, wenn Sie das Gerät separat kaufen und einen günstigen Tarif wählen.',
      },
      {
        frage: 'Was sind typische Handykosten pro Monat in Deutschland?',
        antwort: 'Deutsche geben durchschnittlich 20–35 € pro Monat für ihren Mobilfunktarif aus (ohne Gerät). Mit Smartphone-Vertrag steigen die Kosten auf 40–65 €. Prepaid-Nutzer kommen oft mit 5–10 € aus. Die günstigsten Allnet-Flats mit 5 GB beginnen ab etwa 8–12 € monatlich.',
      },
      {
        frage: 'Lohnt sich monatlich kündbar oder ein 24-Monats-Vertrag?',
        antwort: 'Monatlich kündbare Tarife sind meist nur 1–3 € teurer als 24-Monats-Verträge, bieten aber volle Flexibilität. Bei einem Preisunterschied von 2 € zahlen Sie über 24 Monate nur 48 € mehr, können aber jederzeit zu einem besseren Angebot wechseln. Für die meisten Nutzer lohnt sich die Flexibilität.',
      },
      {
        frage: 'Welche versteckten Kosten gibt es bei Handyverträgen?',
        antwort: 'Häufige versteckte Kosten sind: Anschlussgebühren (25–40 €), Kosten für Datenvolumen über dem Limit, Roaming-Gebühren außerhalb der EU, teure Sonderrufnummern, automatisch aktivierte Zusatzdienste nach der Testphase und Kosten bei Vertragsverlängerung (oft zu schlechteren Konditionen). Prüfen Sie monatlich Ihre Rechnung.',
      },
      {
        frage: 'Wie viel Datenvolumen brauche ich wirklich?',
        antwort: 'Das hängt von Ihrer Nutzung ab: Nur Messaging und E-Mail = 1–3 GB, Social Media und Surfen = 5–10 GB, Videos unterwegs = 15–30 GB, intensives Streaming = 30+ GB. Prüfen Sie Ihren aktuellen Verbrauch in den Smartphone-Einstellungen unter „Mobilfunkdaten". WLAN-Nutzung zählt nicht zum Mobilfunkverbrauch.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Echte gegen scheinbare Handykosten',
        // W184: Anschlussgebühr ergänzt (Rechner hat jetzt ein Feld „Anschlussgebühr (einmalig)“)
        html: `<p>Was ein Handy wirklich im Monat kostet, lässt sich selten an einer einzigen Zahl ablesen. Neben dem reinen <strong>Tarifpreis</strong> stecken in den Gesamtkosten oft eine versteckte <strong>Geräterate</strong>, kostenpflichtige Zusatzoptionen und einmalige Gebühren. Erst wenn man diese Bausteine zusammenrechnet, wird die effektive Monatsbelastung sichtbar.</p><p>Dieser Rechner macht genau das: Er addiert den Tarif, die Zusatzoptionen sowie den auf die Laufzeit verteilten Gerätepreis und eine einmalige Anschlussgebühr zu den <strong>effektiven Monatskosten</strong> und rechnet sie aufs Jahr hoch. So wird vergleichbar, was sonst hinter „nur 1 Euro Zuzahlung"-Angeboten verschwimmt. Es geht dabei nicht um Verzicht, sondern um Klarheit: Wer seine echten Kosten kennt, erkennt schnell, ob ein Tarif zum eigenen Nutzungsverhalten passt. Wie viele <strong>Arbeitsstunden</strong> hinter dem Handyvertrag stehen, zeigt ergänzend der <a href="/finanzen/stundenlohn-rechner">Stundenlohn-Rechner</a> — eine überraschend greifbare Perspektive auf laufende Fixkosten. Gerade weil die Beträge klein wirken, lohnt der Blick auf die Jahressumme: 45 € im Monat sind über zwei Jahre bereits mehr als 1.000 €, oft mehr als das Gerät neu gekostet hat.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Laufzeitvertrag gegen Prepaid',
        spalteA: 'Laufzeitvertrag',
        spalteB: 'Prepaid',
        zeilen: [
          { kriterium: 'Zahlung', a: 'feste Monatsrate, meist 24 Monate', b: 'Guthaben aufladen, keine Bindung' },
          { kriterium: 'Kosten', a: 'ab ca. 10–20 €/Monat als SIM-only', b: '5–10 €/Monat für Wenignutzer' },
          { kriterium: 'Preis pro GB', a: 'große Pakete günstiger pro GB', b: 'kleine Pakete, teurer pro GB' },
          { kriterium: 'Kostenkontrolle', a: 'feste monatliche Rechnung, aber Vertragsbindung', b: 'voll im Griff, da nur aufgeladenes Guthaben ausgegeben wird' },
          { kriterium: 'Flexibilität', a: 'gering; monatlich kündbare Tarife als Mittelweg', b: 'hoch, jederzeit wechselbar' },
          { kriterium: 'Aufladen/Abbuchen', a: 'automatisch per monatlicher Lastschrift', b: 'manuell oder per Auto-Aufladung frei wählbar' },
          { kriterium: 'Geeignet für', a: 'Vielnutzer mit hohem, regelmäßigem Datenbedarf', b: 'Wenignutzer, Zweitkarte oder Kinderhandy' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Effektive Monatskosten Schritt für Schritt',
        schritte: [
          { label: 'Tarifpreis', formel: '', ergebnis: '15 €' },
          { label: 'Geräterate', formel: '600 € ÷ 24 Monate', ergebnis: '25 €' },
          { label: 'Auslandsoption', formel: '', ergebnis: '5 €' },
          { label: 'Effektive Monatskosten', formel: '15 + 25 + 5', ergebnis: '45 €' },
          { label: 'Pro Jahr', formel: '45 × 12', ergebnis: '540 €' },
          { label: 'Über die Laufzeit', formel: '45 × 24', ergebnis: '1.080 €' },
        ],
        fazit: 'Der reine Tarif von 15 € wirkt günstig — doch mit der auf 24 Monate verteilten Geräterate (600 € ÷ 24 = 25 €) und einer Auslandsoption von 5 € liegen die effektiven Monatskosten bei 45 €, also 540 € im Jahr. Über die volle Laufzeit summiert sich das auf 1.080 €. Genau diese Aufteilung macht den Unterschied sichtbar: Das Gerät kostet effektiv mehr als der Tarif selbst. Wichtig ist, die Geräterate nur einmal zu zählen — sie steckt entweder im höheren Monatspreis eines Bündelangebots oder im einmaligen Kaufpreis beim Separatkauf, nie in beidem. Der Rechner trennt diese Bausteine sauber und zeigt, welcher Posten den größten Anteil ausmacht.',
      },
      {
        typ: 'vergleich',
        titel: 'Gebündelt gegen getrennt gekauft',
        spalteA: 'Gerät im Tarif gebündelt',
        spalteB: 'Gerät separat gekauft',
        zeilen: [
          { kriterium: 'Tarif pro Monat', a: 'höher, z. B. 45 €', b: 'SIM-only, z. B. 12 €' },
          { kriterium: 'Gerät', a: 'im Monatspreis versteckt', b: 'einmalig zum Marktpreis, z. B. 540 €' },
          { kriterium: 'Summe über 24 Monate', a: '45 × 24 = 1.080 €', b: '12 × 24 + 540 = 828 €' },
          { kriterium: 'Ersparnis', a: 'keine', b: '≈ 252 € (rund ein Viertel)' },
          { kriterium: 'Verivox-Schnitt', a: 'Referenz', b: 'Ø 25 %, in der Spitze bis 37 % günstiger' },
          { kriterium: 'Wichtig', a: 'Geräterate läuft oft auch nach voller Abzahlung weiter', b: 'Gerätepreis fällt nur einmal an, keine versteckte Doppelrate' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Mobilfunkmarkt 2025/2026 in Zahlen',
        werte: [
          { label: 'Ø Preis pro GB in Deutschland', wert: '1,80 €', hinweis: 'tefficient 2025; europäische Spitzengruppe' },
          { label: 'Günstigster DE-Tarif mit 10 GB', wert: '18,92 €', hinweis: 'EU-Ø 11,64 € — rund 63 % über dem Durchschnitt' },
          { label: 'Tarife im 2. Vertragsjahr teurer', wert: '40 %', hinweis: 'Verivox 2025; höherer Preis bei unveränderter Leistung' },
          { label: 'Ø mobiler Datenverbrauch', wert: '< 5 GB/Monat', hinweis: 'Bundesnetzagentur Jahresbericht 2024; viele 20-GB-Tarife sind überdimensioniert' },
          { label: 'Ersparnis durch Getrenntkauf', wert: 'Ø 25 %', hinweis: 'Verivox 25.11.2025; in der Spitze bis 37 %' },
          { label: '5-GB-Allnet-Flat beim Discounter', wert: 'oft < 10 €/Monat', hinweis: 'für die meisten Alltagsnutzer ausreichend' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Versteckte Kosten im Handyvertrag',
        text: 'Nicht jede Position steht groß auf dem Werbeplakat. Häufige Zusatzkosten sind: eine einmalige Anschlussgebühr (oft 25–40 €), Roaming-Gebühren außerhalb der EU, teure Sonderrufnummern (0900er, 0180er) sowie Zusatzdienste, die bei Vertragsabschluss „kostenlos" aktiviert werden und nach der Testphase Geld kosten. Auch eine zweite SIM (MultiSIM oder eSIM) schlägt monatlich zu Buche. Besonders tückisch ist die automatische Vertragsverlängerung: Wer die Kündigungsfrist verpasst, bleibt oft zu schlechteren Konditionen gebunden. Verivox hat 2025 gezeigt, dass rund 40 % der Tarife ab dem zweiten Jahr teurer werden — bei unveränderter Leistung. Hinzu kommen Kosten, wenn das Datenvolumen überschritten wird: Manche Tarife drosseln dann nur die Geschwindigkeit, andere buchen kostenpflichtig nach. Ein Blick auf die monatliche Rechnung, ein bewusst gewähltes Datenpaket und ein notierter Kündigungstermin schützen vor solchen stillen Aufschlägen — und kosten nichts außer ein paar Minuten im Quartal. Wer einen Preisanstieg im Anschreiben des Anbieters bemerkt, hat häufig ein Sonderkündigungsrecht und kann zum Wechselzeitpunkt ein besseres Angebot mitnehmen.',
      },
      {
        typ: 'tabelle',
        titel: 'Wie viel Datenvolumen braucht welcher Nutzungstyp?',
        kopf: ['Nutzungstyp', 'Typische Aktivitäten', 'Datenbedarf/Monat'],
        zeilen: [
          ['Wenignutzer', 'Messaging, E-Mail, Telefonie', '1–3 GB'],
          ['Alltagsnutzer', 'Social Media, Surfen, Karten', '5–10 GB'],
          ['Vielnutzer', 'Videos unterwegs, Musik-Streaming', '15–30 GB'],
          ['Power-Nutzer', 'Dauer-Streaming, Tethering', '30+ GB'],
        ],
        fussnote: 'Laut Bundesnetzagentur liegt der durchschnittliche mobile Datenverbrauch in Deutschland noch unter 5 GB pro Monat. Viele gebuchte Tarife mit 20 GB oder mehr sind damit deutlich überdimensioniert — und teurer als nötig. Wer den eigenen Verbrauch in den Smartphone-Einstellungen prüft, findet oft heraus, dass ein kleineres Paket völlig ausreicht, zumal das meiste Datenvolumen ohnehin im heimischen oder beruflichen WLAN anfällt. Ein zu großes Paket ist kein Sicherheitspuffer, sondern meist nur ein dauerhaft zu hoher Festpreis. Wer viel unterwegs streamt oder den Anschluss als Tethering für den Laptop nutzt, liegt natürlich höher — für diese Fälle lohnt ein größeres Paket. Entscheidend ist, die eigene Realität ein bis zwei Monate lang zu messen, statt nach Gefühl ein üppiges Volumen zu buchen.',
      },
      {
        typ: 'vergleich',
        titel: 'Deutschland gegen den EU-Durchschnitt',
        spalteA: 'Deutschland',
        spalteB: 'EU-Vergleich',
        zeilen: [
          { kriterium: 'Ø Preis pro GB', a: '≈ 1,80 €', b: 'Baltikum 0,25 €, Polen 0,35 €' },
          { kriterium: 'Günstigster 10-GB-Tarif', a: '18,92 €', b: 'EU-Ø 11,64 €' },
          { kriterium: '50-GB-Tarif', a: '28,88 €', b: 'rund 45 % über EU-Ø' },
          { kriterium: '20-GB-Tarif', a: '19,88 €', b: 'rund 23 % über EU-Ø' },
          { kriterium: 'Einordnung', a: 'europäische Spitzengruppe (teuer)', b: 'Nord- und Osteuropa deutlich günstiger' },
          { kriterium: 'Folge für Nutzer', a: 'Vergleichen lohnt sich hier besonders', b: 'die günstigsten Tarife gibt es oft nur über einen Anbieterwechsel' },
          { kriterium: 'Grund', a: 'hohe Netzausbau-Kosten, vergleichsweise wenig Preiskampf', b: 'dichtere Märkte mit deutlich mehr Wettbewerb' },
          { kriterium: 'Roaming', a: 'EU-weit zu Inlandskonditionen', b: 'außerhalb der EU oft deutlich teurer' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Handykosten senken — die wichtigsten Hebel',
        punkte: [
          'Einmal im Jahr die aktuellen Tarife vergleichen; der Markt ändert sich schnell, und Bestandskunden zahlen oft zu viel.',
          'Den tatsächlichen Datenverbrauch in den Smartphone-Einstellungen prüfen und das Paket darauf zuschneiden.',
          'Zuhause und am Arbeitsplatz konsequent WLAN nutzen — das senkt den nötigen Datenbedarf spürbar.',
          'Monatlich kündbare Tarife bevorzugen; sie kosten meist nur 1–2 € mehr, geben aber volle Flexibilität.',
          'Das Smartphone 3–4 Jahre statt nur 2 Jahre nutzen, um die effektive Geräterate zu halbieren.',
          'Gerät separat kaufen und mit einem SIM-only-Tarif kombinieren, statt es im Vertrag zu bündeln.',
          'Familien- oder Partnerkarten prüfen, die pro Person günstiger sind als Einzelverträge.',
          'Vor Vertragsende die Kündigungsfrist im Blick behalten, um automatische Verlängerungen zu schlechteren Konditionen zu vermeiden.',
          'Bei einem gemeldeten Preisanstieg das Sonderkündigungsrecht prüfen und gezielt zu einem günstigeren Angebot wechseln.',
        ],
      },
      {
        typ: 'text',
        titel: 'Gerätelebensdauer als stärkster Hebel',
        html: `<p>Der wirksamste Stellhebel bei den Handykosten ist nicht der Tarif, sondern die <strong>Nutzungsdauer des Geräts</strong>. Da der Gerätepreis auf die Monate verteilt wird, sinkt die effektive Rate mit jedem zusätzlichen Nutzungsjahr. Ein Smartphone für 600 € kostet über 2 Jahre 25 € im Monat, über 4 Jahre nur noch 12,50 € — die effektiven Gerätekosten halbieren sich, ohne dass man auf irgendetwas verzichtet.</p><p>Moderne Geräte erhalten heute oft fünf oder mehr Jahre Sicherheitsupdates, und ein Akkutausch kostet einen Bruchteil eines Neugeräts. Wer sein Handy bewusst länger nutzt, spart über die Jahre dreistellige Beträge und schont nebenbei die Umwelt, weil weniger Elektroschrott anfällt. Ein gebraucht oder generalüberholt gekauftes Vorjahresmodell senkt die effektive Rate zusätzlich, ohne spürbare Einbußen im Alltag. Der Handytarif ist letztlich ein Abo wie viele andere — wer den Überblick über alle laufenden Verträge behalten will, nutzt dafür den <a href="/alltag/abo-rechner">Abo-Rechner</a>, und für die Einordnung ins gesamte Monatsbudget den <a href="/alltag/budget-rechner">Budget-Rechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Warum viele Tarife überdimensioniert sind',
        html: `<p>Große Datenpakete wirken wie ein Schnäppchen, weil der Preis pro Gigabyte sinkt — doch das nützt wenig, wenn das Volumen ungenutzt verfällt. Bei einem Durchschnittsverbrauch von unter 5 GB zahlen viele Haushalte dauerhaft für 20 GB oder mehr, die sie nie ausschöpfen. Der vermeintlich günstige GB-Preis verleitet so zu einem insgesamt zu teuren Tarif.</p><p>Sinnvoller ist es, vom realen Verbrauch auszugehen und einen kleinen Puffer einzuplanen, statt sich vom Pro-GB-Preis leiten zu lassen. Eine 5-GB-Allnet-Flat gibt es beim Discounter oft für unter 10 € im Monat — für die meisten Alltagsnutzer völlig ausreichend. Was dadurch frei wird, lässt sich mit dem <a href="/finanzen/sparrechner">Sparrechner</a> als wachsende Rücklage weiterdenken: Schon 15 € weniger im Monat sind 180 € im Jahr, die an anderer Stelle mehr Wirkung entfalten. Der Pro-GB-Preis ist also nur dann eine sinnvolle Kennzahl, wenn man das Volumen auch tatsächlich nutzt — sonst vergleicht man den Preis für etwas, das ungenutzt verfällt. Ehrlicher ist die Frage nach dem Gesamtpreis für das Volumen, das man wirklich braucht.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte statt Einzelfall',
        text: 'Die genannten Preise sind Marktdurchschnitte mit Stand 2025/2026 aus Quellen wie Verivox, tefficient, der EU-Kommission und der Bundesnetzagentur. Sie dienen der Einordnung — der konkrete Tarif hängt von Anbieter, Netz, Datenvolumen und gewählten Optionen ab und ändert sich laufend. Der Rechner bildet ausschließlich die eingegebenen Beträge ab und spricht bewusst keine Empfehlung für einen bestimmten Anbieter oder Tarif aus. Er ersetzt keine individuelle Vertragsberatung, sondern schafft Transparenz über die effektiven Gesamtkosten Ihres Handys. Roaming-, Auslands- und Sonderrufnummern-Tarife sind nicht abgebildet und können im Einzelfall stark abweichen. Innerhalb der EU gelten seit der Roaming-Verordnung die Inlandskonditionen, außerhalb können jedoch hohe Gebühren anfallen. Welcher Tarif am Ende der richtige ist, entscheiden Sie selbst — am besten nach einem aktuellen Vergleich. Auch die Beispielwerte auf dieser Seite dienen nur der Veranschaulichung; im Rechner zählen ausschließlich Ihre eigenen Eingaben zu Tarif, Gerät und Optionen. So entsteht ein realistisches Bild Ihrer persönlichen Handykosten, das Sie jederzeit mit neuen Angeboten gegenrechnen können.',
      },
    ],
    quellen: [
      { titel: 'Verivox-Preisanalyse Smartphone + Tarif (Stand 25.11.2025)', hinweis: 'Getrenntkauf Ø 25 %, bis 37 % günstiger als gebündeltes Angebot; Modellfälle Durchschnitts- und Premiumnutzer.' },
      { titel: 'Verivox-Tarifanalyse September 2025', hinweis: '40 % aller Mobilfunktarife werden ab dem 2. Vertragsjahr teurer bei gleicher Leistung; nach Mindestlaufzeit monatlich kündbar.' },
      { titel: 'tefficient / TK-Wettbewerb: Mobilfunkkosten 2025', hinweis: 'Ø Umsatz pro GB in Deutschland ~1,80 €; europäische Spitzengruppe. Günstigste Länder Baltikum/Polen/Finnland.' },
      { titel: 'EU-Kommission: Mobilfunkpreise im Vergleich', hinweis: 'Günstigster DE-Tarif 10 GB 18,92 € (EU-Ø 11,64 €); deutsche Mobilfunkpreise signifikant über EU27-Durchschnitt.' },
      { titel: 'Bundesnetzagentur Jahresbericht 2024', hinweis: 'Ø mobiler Datenverbrauch in DE unter 5 GB/Monat; Grundlage für Tarif-Dimensionierung.' },
      { titel: 'Handykosten-Methodik', hinweis: 'Effektive Monatskosten = Tarif + Zusatzoptionen + Gerätepreis ÷ Laufzeit; Jahreskosten × 12. Marktdurchschnitte, keine Anbieterempfehlung.' },
    ],
  },
  {
    slug: 'umzugskosten-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Umzugskosten-Rechner',
    beschreibung: 'Umzugskosten berechnen: Geschätzte Kosten für Umzugsfirma, Transporter, Verpackung und Nebenkosten.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Umzugskosten-Rechner — Was kostet mein Umzug?',
    metaDescription: 'Umzugskosten berechnen: Umzugsfirma oder Transporter, Verpackung und Nebenkosten nach Wohnungsgröße, Entfernung und Etage schätzen.',
    keywords: ['umzugskosten rechner', 'umzugskosten berechnen', 'was kostet ein umzug', 'umzugsfirma kosten', 'umzug kosten schätzen', 'umzugskosten deutschland', 'umzug selbst organisiert kosten', 'transporter umzug kosten', 'umzugskosten steuer absetzen', 'umzug checkliste'],
    icon: '📦',
    beispiel: `60 m², 50 km, 2. OG → 1. OG: Umzugsfirma ${umSpanne(UM_BSP)} | selbst mit ${UM_WAGEN.name}: rund ${ganz(UM_BSP.selbst.gesamt)} €.`,
    faq: [
      {
        frage: 'Was kostet ein Umzug mit Umzugsfirma?',
        antwort: `Das hängt vor allem von Wohnfläche, Strecke und Treppen ab. Innerhalb der Stadt, ohne Treppen und Zusatzleistungen, schätzt der Rechner für 30 m² ${umSpanne(umzug(30, 10))}, für 60 m² ${umSpanne(umzug(60, 10))} und für 80 m² ${umSpanne(umzug(80, 10))}. Über 500 km kosten 60 m² ungefähr ${umSpanne(umzug(60, 500))}. Jede Etage ohne Aufzug kommt mit rund ${FIRMA_PREISE.jeEtage} € dazu. Am Wochenende und im Sommer verlangen viele Firmen ${SAISONZUSCHLAG.von} bis ${SAISONZUSCHLAG.bis} % mehr.`,
      },
      {
        frage: 'Kann ich Umzugskosten von der Steuer absetzen?',
        antwort: `Bei einem beruflichen Umzug ja, als Werbungskosten. Beruflich ist er zum Beispiel beim ersten Job, bei einem Jobwechsel, bei einer Versetzung oder wenn Sie für Hin- und Rückweg zusammen mindestens eine Stunde am Tag sparen. Absetzbar sind Transport, Reisekosten, doppelte Miete und die Maklergebühr für eine Mietwohnung, dazu eine Pauschale von ${UMZUGSPAUSCHALE.berechtigte} € plus ${UMZUGSPAUSCHALE.weitere} € für den Ehepartner und jedes ledige Kind, das mit umzieht. Bei einem privaten Umzug zieht das Finanzamt 20 % der Arbeits- und Fahrtkosten der Umzugsfirma direkt von der Steuer ab, höchstens ${UMZUG_35A} im Jahr. Handwerker, etwa für die Renovierung, haben einen eigenen Höchstbetrag von ${HANDWERKER_35A} (§ 35a EStG).`,
      },
      {
        frage: 'Wie groß muss der Transporter sein?',
        antwort: `Rechnen Sie mit 3 bis 4 m³ Laderaum je 10 m² Wohnfläche. Bis ${UMZUG_FAHRZEUGE.transporter.flaeche} m² reicht ein Transporter mit rund ${UMZUG_FAHRZEUGE.transporter.laderaum} m³, bis ${UMZUG_FAHRZEUGE.koffer.flaeche} m² ein 3,5-Tonner mit Koffer und rund ${UMZUG_FAHRZEUGE.koffer.laderaum} m³, bis ${UMZUG_FAHRZEUGE.lkw75.flaeche} m² ein 7,5-Tonner mit rund ${UMZUG_FAHRZEUGE.lkw75.laderaum} m³. Bei 60 m² mit vollem Keller wird es im 3,5-Tonner knapp: Dann vorher ausmisten oder zweimal fahren.`,
      },
      {
        frage: 'Welchen Führerschein brauche ich für den Umzugswagen?',
        antwort: `Mit Klasse B fahren Sie Fahrzeuge bis 3,5 t zulässiger Gesamtmasse, also Transporter und 3,5-Tonner mit Koffer. Für einen 7,5-Tonner brauchen Sie die Klasse C1 oder die alte Klasse 3. Über 3,5 t fällt außerdem auf Autobahnen und Bundesstraßen Lkw-Maut an, auch bei einem privaten Umzug: rund ${eur(MAUT_JE_KM * 100, 1)} Cent je Kilometer für ein Fahrzeug mit Euro VI. Fragen Sie den Vermieter, wie er die Maut abrechnet.`,
      },
      {
        frage: 'Wie finde ich eine günstige Umzugsfirma?',
        antwort: 'Holen Sie mindestens drei Angebote ein und lassen Sie die Wohnung vorher besichtigen, vor Ort oder per Video. Vergleichen Sie dann, was im Preis steckt: Anfahrt, Treppen, Möbelmontage, Kartons und Halteverbot. Ein Festpreis schützt davor, dass eine Verzögerung am Umzugstag teuer wird. Vorsicht bei Firmen ohne Anschrift und Bewertungen oder mit hoher Anzahlung.',
      },
      {
        frage: 'Welche Nebenkosten kommen beim Umzug dazu?',
        antwort: `Am meisten bindet die Kaution für die neue Wohnung, bis zu drei Nettokaltmieten. Dazu kommen Farbe und Material für die alte Wohnung (rund ${STREICHEN_JE_QM} € je m² Wohnfläche, wenn Sie selbst streichen), der Nachsendeauftrag (${UM_POST} € online für ${NACHSENDEAUFTRAG.monate} Monate), oft eine doppelte Miete im Übergangsmonat und das Ummelden des Autos: ungefähr ${KFZ_UMMELDUNG.altesKennzeichen} € mit altem und ${KFZ_UMMELDUNG.neuesKennzeichen} € mit neuem Kennzeichen, Schilder extra.`,
      },
    ],
    affiliate: [
      { programId: 'cosmosdirekt', context: 'hausrat' },
      { programId: 'check24', context: 'umzug', variant: 'compact' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wovon die Umzugskosten abhängen',
        html: `<p>Was ein Umzug kostet, entscheiden vor allem vier Dinge: die <strong>Wohnfläche</strong> (mehr Hausrat, mehr Arbeitszeit), die <strong>Entfernung</strong>, die <strong>Treppen</strong> in beiden Häusern und die Frage, ob eine Umzugsfirma kommt oder Sie selbst fahren. Dazu kommt der Termin: Am Wochenende und im Sommer ist es teurer.</p><p>Für die <strong>Umzugsfirma</strong> rechnet der Rechner mit einem Grundpreis von ${FIRMA_PREISE.grundpreis} €, ${FIRMA_PREISE.jeQm} € je m² Wohnfläche, ${eur(FIRMA_PREISE.jeKm)} € je Kilometer und ${FIRMA_PREISE.jeEtage} € je Etage ohne Aufzug, dazu die gewählten Zusatzleistungen. Weil Firmen sehr verschieden kalkulieren, zeigt er eine Spanne von ${FIRMA_PREISE.spanne * 100} % nach unten und oben. Die Beträge liegen zwischen veröffentlichten Preisen; der Vergleich steht weiter unten.</p><p>Für den <strong>Selbstumzug</strong> zählt er Wagenmiete, Diesel, Kartons und die Verpflegung der Helfer zusammen, bei Bedarf auch eine zweite Fuhre, Mehrkilometer und die Lkw-Maut. Beides sind Richtwerte, kein Angebot. Was Sie bis zum Umzug zurücklegen müssen, planen Sie mit dem <a href="/finanzen/sparrechner">Sparrechner</a>, die Monate danach mit dem <a href="/alltag/budget-rechner">Budget-Rechner</a>.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Umzugs-Zeitplan — was wann zu tun ist',
        punkte: [
          '3 Monate vorher: Umzugsfirma beauftragen (für einen Termin im Sommer noch früher), alte Wohnung fristgerecht kündigen, Sonderurlaub beantragen.',
          '4–6 Wochen vorher: Kartons und Verpackungsmaterial besorgen, Halteverbotszone beantragen, Helfer organisieren, Sperrmülltermin vereinbaren.',
          '4–6 Wochen vorher: Nicht benötigte Gegenstände aussortieren, verkaufen oder spenden — das senkt Volumen und damit die Kosten.',
          '2 Wochen vorher: Nachsendeauftrag bei der Post einrichten, Strom, Gas und Internet für die neue Wohnung ummelden.',
          '2 Wochen vorher: Schul- oder Kindergartenplatz klären und wichtige Adressänderungen vorbereiten.',
          'Umzugstag: Zählerstände in beiden Wohnungen ablesen und ein Übergabeprotokoll erstellen.',
          'Umzugstag: Wertsachen, Dokumente und Medikamente selbst transportieren statt mit ins Umzugsgut zu geben.',
          'Nach dem Umzug: Binnen zwei Wochen beim Einwohnermeldeamt ummelden, danach Bank, Versicherung und Arbeitgeber informieren.',
          'Nach dem Umzug: Sichtbare Transportschäden spätestens am nächsten Tag bei der Firma melden, versteckte innerhalb von 14 Tagen. Danach verfällt der Anspruch (§ 451f HGB).',
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Firma gegen Selbstumzug — 60 m², 50 km',
        schritte: [
          { label: 'Firma: Grundpreis + Fläche', formel: `${FIRMA_PREISE.grundpreis} + 60 × ${FIRMA_PREISE.jeQm}`, ergebnis: `${ganz(UM_BSP.firma.grundpreis + UM_BSP.firma.flaeche)} €` },
          { label: 'Firma: Strecke', formel: `50 km × ${eur(FIRMA_PREISE.jeKm)} €`, ergebnis: `rund ${ganz(UM_BSP.firma.strecke)} €` },
          { label: 'Firma: Treppen', formel: `${UM_BSP.firma.etagen} Etagen × ${FIRMA_PREISE.jeEtage} €`, ergebnis: `${ganz(UM_BSP.firma.treppen)} €` },
          { label: 'Umzugsfirma, Mittelwert', formel: `${ganz(UM_BSP.firma.grundpreis + UM_BSP.firma.flaeche)} + ${ganz(UM_BSP.firma.strecke)} + ${ganz(UM_BSP.firma.treppen)}`, ergebnis: `${ganz(UM_BSP.firma.mitte)} €` },
          { label: 'Umzugsfirma, Spanne', formel: `Mittelwert ± ${FIRMA_PREISE.spanne * 100} %`, ergebnis: umSpanne(UM_BSP) },
          { label: 'Selbst: Wagen + Diesel', formel: `${ganz(UM_BSP.selbst.miete)} + ${ganz(UM_BSP.selbst.kraftstoff)}`, ergebnis: `${ganz(UM_BSP.selbst.miete + UM_BSP.selbst.kraftstoff)} €` },
          { label: 'Selbst: Material + Verpflegung', formel: `${ganz(UM_BSP.selbst.verpackung)} + ${ganz(UM_BSP.selbst.verpflegung)}`, ergebnis: `${ganz(UM_BSP.selbst.verpackung + UM_BSP.selbst.verpflegung)} €` },
          { label: 'Selbstumzug gesamt', formel: `${ganz(UM_BSP.selbst.miete + UM_BSP.selbst.kraftstoff)} + ${ganz(UM_BSP.selbst.verpackung + UM_BSP.selbst.verpflegung)}`, ergebnis: `${ganz(UM_BSP.selbst.gesamt)} €` },
        ],
        fazit: `Eine 60-m²-Wohnung zieht 50 km weit, vom zweiten in ein erstes Obergeschoss, beide ohne Aufzug. Die Umzugsfirma kostet dafür ungefähr ${umSpanne(UM_BSP)}. In Eigenregie sind es rund ${ganz(UM_BSP.selbst.gesamt)} € für einen ${UM_WAGEN.name} (einen Tag für ${UM_WAGEN.miete} €), 100 km Diesel, Kartons und Verpflegung. Der Unterschied von mindestens ${ganz(UM_BSP.firma.von - UM_BSP.selbst.gesamt)} € ist der Preis dafür, dass andere tragen, fahren und bei Schäden haften. In beiden Fällen kommen der Nachsendeauftrag und das Streichen der alten Wohnung dazu.`,
      },
      {
        typ: 'tabelle',
        titel: 'Richtpreise nach Wohnfläche und Entfernung',
        kopf: ['Umzug', 'Mit Firma', 'In Eigenregie'],
        zeilen: [
          umZeile('1 Zimmer (30 m²), 10 km', 30, 10),
          umZeile('2 Zimmer (60 m²), 10 km', 60, 10),
          umZeile('3 Zimmer (80 m²), 10 km', 80, 10),
          umZeile('4 Zimmer (100 m²), 10 km', 100, 10),
          umZeile('2 Zimmer (60 m²), 500 km', 60, 500),
          umZeile('4 Zimmer (100 m²), 500 km', 100, 500),
        ],
        fussnote: `Alle Werte kommen aus dem Rechner: ohne Treppen und Zusatzleistungen, in Eigenregie auf 10 € gerundet und mit Klasse B, über 60 m² also mit zwei Fuhren im 3,5-Tonner. Bei weiten Strecken schrumpft der Vorteil der Eigenregie: Der Wagen muss hin und zurück, kostet mehrere Miettage und Mehrkilometer. Eine Übernachtung ist nicht eingerechnet.`,
      },
      {
        typ: 'tabelle',
        titel: 'Der Rechner im Vergleich mit veröffentlichten Preisen',
        kopf: ['Quelle', 'Umzug', 'Preis dort', 'Rechner'],
        zeilen: UMZUG_VERGLEICH.map((v) => [UMZUG_QUELLEN[v.quelle].name, v.umzug, `${ganz(v.von)}–${ganz(v.bis)} €`, umSpanne(umzug(v.flaeche, v.km))]),
        fussnote: 'Abgerufen am 25.12.2026, jeweils ohne Zusatzleistungen. Die Sparkasse nennt Durchschnittswerte für ganz Deutschland, die beiden Umzugsfirmen ihre eigenen Preise; die in Berlin liegen am höchsten. „Vor Ort“ und Umzüge in einer Stadt rechnet der Rechner mit 10 km, „über 600 km“ mit 700 km, eine Größenspanne mit ihrer Mitte.',
      },
      {
        typ: 'vergleich',
        titel: 'Umzugsfirma gegen Selbstumzug',
        spalteA: 'Umzugsfirma',
        spalteB: 'Selbst organisiert',
        zeilen: [
          { kriterium: 'Kosten', a: 'höher, mit Festpreis planbar', b: 'auf kurzen Strecken deutlich günstiger' },
          { kriterium: 'Zeit & Kraft', a: 'gering, Profis tragen und fahren', b: 'hoch, eigene Arbeit und Helfer nötig' },
          { kriterium: 'Haftung bei Schäden', a: `Firma haftet bis ${HAFTUNG_JE_M3} € je m³ Laderaum (§ 451e HGB)`, b: 'Sie tragen Schäden selbst, am Mietwagen bis zur Selbstbeteiligung' },
          { kriterium: 'Schwere Möbel / Klavier', a: `gegen Aufpreis, Klavier etwa ${UM_EXTRA.klavier[0]}–${UM_EXTRA.klavier[1]} €`, b: 'Risiko und Aufwand beim Tragen' },
          { kriterium: 'Planbarkeit', a: 'fester Termin und Festpreis möglich', b: 'abhängig von Helfern und Mietwagen' },
          { kriterium: 'Geeignet bei', a: 'großer Wohnung, weiter Strecke, wertvollen Möbeln', b: 'kleiner Wohnung, kurzer Strecke, knappem Budget' },
          { kriterium: 'Kompromiss', a: 'nur Transport buchen', b: 'selbst packen, Profis fahren' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Beruflicher Umzug: Werbungskosten und Pauschale',
        text: `Ist ein Umzug beruflich veranlasst, sind die Kosten Werbungskosten (§ 9 EStG, R 9.9 LStR). Das gilt beim ersten Job, bei einem Jobwechsel, bei einer Versetzung und wenn sich die Fahrzeit für Hin- und Rückweg zusammen um mindestens eine Stunde am Tag verkürzt. Absetzbar sind Transport, Reisekosten, die Maklergebühr für eine Mietwohnung und doppelte Miete: für die alte Wohnung längstens sechs Monate, für die neue längstens drei. Für alles Übrige, etwa Trinkgelder, Schönheitsreparaturen oder das Ummelden, gibt es ohne Belege eine Pauschale. Für die umziehende Person sind es ${UMZUGSPAUSCHALE.berechtigte} €, für den Ehe- oder Lebenspartner und jedes ledige Kind, das mit umzieht, je ${UMZUGSPAUSCHALE.weitere} €. Die Beträge gelten seit dem 01.03.2024 und auch 2026. Ein Paar mit einem Kind kommt so auf ${UMZUGSPAUSCHALE.berechtigte} + 2 × ${UMZUGSPAUSCHALE.weitere} = ${ganz(UMZUGSPAUSCHALE.berechtigte + 2 * UMZUGSPAUSCHALE.weitere)} €. Unverheiratete Partner zählen nicht mit. Wer vorher oder nachher keine eigene Wohnung hat, bekommt nur ${UMZUGSPAUSCHALE.ohneWohnung} €: zum Beispiel, wer für die erste Stelle bei den Eltern auszieht. Statt der Pauschale können Sie auch die höheren tatsächlichen Auslagen nachweisen.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Privater Umzug: § 35a EStG nutzen',
        text: `Auch ein privater Umzug bringt einen Steuervorteil — allerdings über einen anderen Weg. Die Umzugsfirma ist eine haushaltsnahe Dienstleistung: Nach § 35a EStG lassen sich 20 % ihrer Arbeitskosten direkt von der Steuerschuld abziehen, höchstens ${UMZUG_35A} pro Jahr. Begünstigt sind die reinen Lohn- und Fahrtkosten der Umzugsfirma, nicht jedoch Materialkosten wie Kartons oder Verpackung. Zwei Bedingungen sind zwingend: Es muss eine ordnungsgemäße Rechnung vorliegen, und die Zahlung muss unbar per Überweisung erfolgen — Barzahlung erkennt das Finanzamt nicht an. Wer also ohnehin privat umzieht, sollte die Rechnung der Umzugsfirma aufheben und keinesfalls bar zahlen, um diesen Abzug nicht zu verlieren. Der Höchstbetrag gilt pro Haushalt und Jahr und umfasst alle haushaltsnahen Dienstleistungen zusammen, also auch Reinigungsfirma und Gartenpflege. Handwerker zählen nicht dazu: Wer die Wohnung streichen oder den Boden abschleifen lässt, bekommt dafür zusätzlich 20 % der Arbeitskosten zurück, höchstens ${HANDWERKER_35A} im Jahr.`,
      },
      {
        typ: 'checkliste',
        titel: 'Spar-Checkliste für den Umzug',
        punkte: [
          `An einem Werktag im Winterhalbjahr umziehen: Am Wochenende und im Sommer verlangen viele Firmen ${SAISONZUSCHLAG.von} bis ${SAISONZUSCHLAG.bis} % mehr.`,
          'Mindestens drei Angebote einholen und genau auf enthaltene Leistungen, Haftung und Anfahrt vergleichen.',
          'Bei weiten Strecken nach einer Beiladung fragen: Ihr Hausrat fährt mit dem eines anderen Kunden, dafür ist der Termin weniger genau.',
          'Kartons gebraucht beschaffen oder kostenlos im Supermarkt erfragen statt neu zu kaufen.',
          'Vor dem Umzug konsequent ausmisten und Verkäufliches zu Geld machen — weniger Volumen senkt die Kosten direkt.',
          'Eine Teilleistung buchen: selbst packen und nur den Transport schwerer Möbel den Profis überlassen.',
          'Freunde und Familie als Helfer einplanen und mit Verpflegung statt Bezahlung danken.',
          'Beim Mietwagen auf freie Kilometer und Selbstbeteiligung achten, nicht nur auf den Tagespreis.',
          'Möbel vor dem Umzug ausmessen und prüfen, ob sie in die neue Wohnung passen, um Fehlkäufe zu vermeiden.',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Faustregeln und Aufpreise',
        werte: [
          { label: 'Laderaum', wert: '3–4 m³', hinweis: 'je 10 m² Wohnfläche' },
          { label: 'Etage ohne Aufzug', wert: `${UM_EXTRA.etage[0]}–${UM_EXTRA.etage[1]} €`, hinweis: `der Rechner nimmt ${FIRMA_PREISE.jeEtage} €` },
          { label: 'Einpackservice', wert: `${UM_EXTRA.einpacken[0]}–${UM_EXTRA.einpacken[1]} €`, hinweis: `der Rechner nimmt ${ZUSATZ_PREISE.einpackenJeQm} € je m², mindestens ${ZUSATZ_PREISE.einpackenMindestens} €` },
          { label: 'Möbel ab- und aufbauen', wert: `${UM_EXTRA.montage[0]}–${UM_EXTRA.montage[1]} €`, hinweis: `der Rechner nimmt ${ZUSATZ_PREISE.montage} €` },
          { label: 'Halteverbot je Adresse', wert: `${UM_EXTRA.halteverbot[0]}–${UM_EXTRA.halteverbot[1]} €`, hinweis: `der Rechner nimmt ${ZUSATZ_PREISE.halteverbotJeAdresse} €` },
          { label: 'Klaviertransport', wert: `${UM_EXTRA.klavier[0]}–${UM_EXTRA.klavier[1]} €`, hinweis: `der Rechner nimmt ${ZUSATZ_PREISE.klavier} €` },
          { label: 'Wochenende und Sommer', wert: `+${SAISONZUSCHLAG.von}–${SAISONZUSCHLAG.bis} %`, hinweis: 'nicht eingerechnet' },
        ],
      },
      {
        typ: 'text',
        titel: 'Nebenkosten, die leicht vergessen werden',
        html: `<p>Der Transport ist nur ein Teil der Rechnung. Am meisten Geld bindet die <strong>Kaution</strong> für die neue Wohnung: bis zu drei Nettokaltmieten, während die alte Kaution oft erst Monate nach dem Auszug zurückkommt. Dazu kommt häufig eine <strong>doppelte Miete</strong> für den Übergangsmonat. Wer die alte Wohnung selbst streicht, zahlt für Farbe und Material rund ${STREICHEN_JE_QM} € je m² Wohnfläche; genauer rechnet der <a href="/wohnen/malerkosten-rechner">Malerkosten-Rechner</a>.</p><p>Kleiner, aber sicher fällig sind der <strong>Nachsendeauftrag</strong> der Post (${UM_POST} € online, ${eur(NACHSENDEAUFTRAG.filiale)} € in der Filiale, für ${NACHSENDEAUFTRAG.monate} Monate) und das <strong>Ummelden des Autos</strong>: laut ADAC ungefähr ${KFZ_UMMELDUNG.altesKennzeichen} €, wenn Sie das Kennzeichen behalten, und ${KFZ_UMMELDUNG.neuesKennzeichen} € mit neuem Kennzeichen, dazu rund ${KFZ_UMMELDUNG.schilder} € für Schilder. Das Ummelden beim Einwohnermeldeamt kostet nichts. Ob die neue Wohnung auf Dauer ins Budget passt, prüfen Sie mit dem <a href="/wohnen/mietrechner">Mietrechner</a>, die laufenden Betriebskosten schätzt der <a href="/wohnen/nebenkosten-rechner">Nebenkosten-Rechner</a>.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Steuer-Checkliste: Belege richtig sammeln',
        punkte: [
          'Den beruflichen Anlass dokumentieren: Arbeitsvertrag, Versetzungsschreiben oder Nachweis der kürzeren Fahrzeit aufbewahren.',
          'Alle Rechnungen der Umzugsfirma sammeln und ausschließlich unbar per Überweisung bezahlen.',
          'Beim beruflichen Umzug die Kosten in der Anlage N der Steuererklärung als Werbungskosten eintragen.',
          'Beim privaten Umzug den § 35a EStG nutzen und die Arbeitskosten gesondert ausweisen lassen.',
          `Die Pauschale ohne Einzelnachweis ansetzen: ${UMZUGSPAUSCHALE.berechtigte} € plus ${UMZUGSPAUSCHALE.weitere} € für den Ehepartner und jedes ledige Kind, das mit umzieht.`,
          'Zweiter beruflicher Umzug innerhalb von fünf Jahren: Die Pauschale steigt um 50 %, wenn Sie bei beiden Umzügen vorher und nachher eine eigene Wohnung hatten.',
          'Doppelte Miete und Maklergebühr der neuen Mietwohnung beim beruflichen Umzug gesondert auflisten.',
          `Bei Kindern an Nachhilfe wegen des Schulwechsels denken: bis ${ganz(UMZUGSPAUSCHALE.unterrichtJeKind)} € je Kind, mit Belegen.`,
          'Belege mindestens so lange aufbewahren, bis der Steuerbescheid bestandskräftig ist.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte und Stand der Angaben',
        text: 'Die Preise sind Richtwerte, abgeglichen am 25.12.2026 mit den Quellen unten. Was Ihr Umzug kostet, hängt auch von Region, Termin und Hausrat ab; maßgeblich ist das schriftliche Angebot. Die Wagenmiete, der Verbrauch und die Zahl der Miettage sind Annahmen innerhalb der veröffentlichten Spannen. Die Steuerangaben entsprechen dem Stand 2026 (BMF-Schreiben vom 28.12.2023) und ersetzen keine Steuerberatung: Ob ein Umzug beruflich veranlasst ist, entscheidet im Zweifel das Finanzamt.',
      },
    ],
    quellen: [
      { titel: 'Sparkasse: Umzugskosten', url: UMZUG_QUELLEN.sparkasse.url, hinweis: 'Durchschnittliche Transportkosten nach Wohnfläche, vor Ort und über 600 km. Abgerufen am 25.12.2026.' },
      { titel: 'ULG, Köln: Preisliste', url: UMZUG_QUELLEN.ulg.url, hinweis: 'Umzüge in Köln nach Wohnfläche, Einpackservice, Halteverbot. Stand November 2026.' },
      { titel: 'Müller & Woschke, Berlin: Preistabelle', url: UMZUG_QUELLEN.mueller.url, hinweis: 'Umzüge in Berlin nach Wohnfläche, Aufpreise für Treppen, Montage, Klavier, Wochenende und Sommer. Stand 28.05.2026.' },
      { titel: 'lkwvermietung.de: Preise für Mietwagen', url: 'https://www.lkwvermietung.de/lkw-mieten-preise.html', hinweis: 'Tagespreise, freie Kilometer, Mehrkilometer und Verbrauch. Abgerufen am 25.12.2026.' },
      { titel: 'Anlage 1 BFStrMG: Mautsätze', url: 'https://www.gesetze-im-internet.de/bfstrmg/anlage_1.html', hinweis: `Über 3,5 bis unter 7,5 t, Euro VI, CO₂-Klasse 1: ${eur(MAUT_JE_KM * 100, 1)} Cent je Kilometer.` },
      { titel: 'Deutsche Post: Nachsendeservice', url: 'https://www.deutschepost.de/de/n/nachsendeservice.html', hinweis: 'Preise für Privatkunden. Abgerufen am 25.12.2026.' },
      { titel: 'BMF-Schreiben vom 28.12.2023: Umzugskosten', url: 'https://esth.bundesfinanzministerium.de/lsth/2026/B-Anhaenge/Anhang-29/IV/inhalt.html', hinweis: `Pauschbeträge seit 01.03.2024: ${UMZUGSPAUSCHALE.berechtigte} €, ${UMZUGSPAUSCHALE.weitere} € und ${UMZUGSPAUSCHALE.ohneWohnung} €, Unterricht bis ${ganz(UMZUGSPAUSCHALE.unterrichtJeKind)} €. Lohnsteuer-Handbuch 2026, Anhang 29 IV.` },
      { titel: '§§ 8 bis 10 BUKG', url: 'https://www.gesetze-im-internet.de/bukg_1990/__10.html', hinweis: 'Doppelte Miete (§ 8), Unterricht (§ 9 Abs. 2), Pauschale und wer sie bekommt (§ 10).' },
      { titel: '§ 35a EStG', url: 'https://www.gesetze-im-internet.de/estg/__35a.html', hinweis: `Privater Umzug: 20 % der Arbeitskosten der Umzugsfirma, höchstens ${UMZUG_35A} im Jahr (Abs. 2); Handwerker höchstens ${HANDWERKER_35A} (Abs. 3); Rechnung und Überweisung nötig.` },
      { titel: '§§ 451e und 451f HGB', url: 'https://www.gesetze-im-internet.de/hgb/__451e.html', hinweis: `Haftung der Umzugsfirma bis ${HAFTUNG_JE_M3} € je m³ Laderaum; Fristen für die Schadensanzeige.` },
    ],
  },
  {
    slug: 'trinkgeld-rechner',
    letzteAktualisierung: '2026-06-14',
    titel: 'Trinkgeld-Rechner',
    beschreibung: 'Trinkgeld berechnen: Prozent oder fester Betrag, Rechnung teilen, auf glatten Betrag aufrunden.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Trinkgeld-Rechner — Betrag & Rechnung teilen',
    metaDescription: 'Trinkgeld berechnen: Prozent oder Festbetrag ✓ Rechnung teilen ✓ Aufrunden ✓ Vergleichstabelle ✓ Mit KI-Erklärung.',
    keywords: ['trinkgeld rechner', 'trinkgeld berechnen', 'trinkgeld prozent', 'rechnung teilen rechner', 'wie viel trinkgeld', 'trinkgeld deutschland', 'trinkgeld restaurant', 'tip calculator deutsch', 'trinkgeld aufrunden', 'trinkgeld knigge'],
    icon: '💰',
    beispiel: 'Rechnung: 45,00 € × 10% = 4,50 € Trinkgeld → Gesamt: 49,50 € | Bei 2 Personen: 24,75 € pro Person.',
    faq: [
      {
        frage: 'Wie viel Trinkgeld gibt man im Restaurant in Deutschland?',
        antwort: 'In Deutschland sind 5 bis 10 Prozent Trinkgeld im Restaurant üblich, bei besonders gutem Service auch 10 bis 15 Prozent. Viele runden einfach auf den nächsten glatten Betrag auf. Trinkgeld ist in Deutschland freiwillig — im Gegensatz zu den USA, wo 15 bis 20 Prozent erwartet werden.',
      },
      {
        frage: 'Muss man in Deutschland Trinkgeld geben?',
        antwort: 'Nein, Trinkgeld ist in Deutschland freiwillig. Es gibt keinen Rechtsanspruch darauf. Kein Trinkgeld zu geben wird aber als Signal für schlechten Service verstanden. In der Regel wird mindestens aufgerundet oder 5-10% gegeben.',
      },
      {
        frage: 'Ist Trinkgeld steuerfrei?',
        antwort: 'Für Angestellte ja: Freiwilliges Trinkgeld, das direkt vom Gast gegeben wird, ist nach § 3 Nr. 51 EStG steuerfrei und sozialversicherungsfrei — ohne Obergrenze. Wird das Trinkgeld über den Arbeitgeber verteilt oder als fester Aufschlag berechnet, ist es steuerpflichtig. Selbstständige müssen Trinkgeld als Betriebseinnahme versteuern.',
      },
      {
        frage: 'Wie teile ich die Rechnung fair auf mehrere Personen auf?',
        antwort: 'Die einfachste Methode: Gesamtbetrag inklusive Trinkgeld durch die Anzahl der Personen teilen. Fairer ist es, wenn Personen mit deutlich höheren Bestellungen entsprechend mehr zahlen. Unser Rechner berechnet den Pro-Person-Betrag automatisch, wenn Sie die Personenanzahl eingeben.',
      },
      {
        frage: 'Wie viel Trinkgeld gibt man beim Friseur, Taxi oder Lieferdienst?',
        antwort: 'Beim Friseur sind 5-10% üblich, beim Taxi rundet man auf oder gibt 5-10%. Beim Lieferdienst sind 1-3 Euro je nach Bestellwert und Wetter angemessen. Im Hotel gibt man dem Zimmermädchen 1-2 Euro pro Nacht und dem Kofferträger 1-2 Euro pro Gepäckstück.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Trinkgeld in Deutschland — Erwartung und Konvention',
        html: `<p>Trinkgeld ist in Deutschland eine <strong>freiwillige Anerkennung</strong> für guten Service — anders als etwa in den USA, wo es einen festen Teil des Einkommens der Servicekräfte ausmacht. Es gibt keinen Rechtsanspruch und keine vorgeschriebene Höhe; die genannten Sätze sind reine Orientierung.</p><p>Im Restaurant haben sich <strong>5 bis 10 Prozent</strong> des Rechnungsbetrags eingebürgert, bei besonders gutem Service auch bis 15 Prozent. Sehr verbreitet ist das schlichte Aufrunden auf einen glatten Betrag: Aus 27,30 € werden 30 € mit den Worten „stimmt so". Gezahlt wird das Trinkgeld direkt an die Bedienung, nicht auf dem Tisch hinterlassen. Üblich ist es, beim Bezahlen den gewünschten Gesamtbetrag zu nennen — die Servicekraft gibt dann nur die Differenz heraus. Dieser Rechner ermittelt den Betrag auf drei Wegen: prozentual, als fester Eurobetrag oder durch Aufrunden — und teilt die Summe auf Wunsch gleich durch die Zahl der Gäste.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Übliche Trinkgeld-Sätze nach Anlass',
        kopf: ['Anlass', 'Üblicher Satz', 'Beispiel'],
        zeilen: [
          ['Restaurant', '5–10 % (bis 15 % bei top Service)', '60 € Rechnung → 3–6 €'],
          ['Café / Bar', 'Aufrunden oder 1–2 € je Getränk', '8,50 € → 10 €'],
          ['Lieferdienst', '1–3 € je nach Bestellwert und Wetter', '25 € Bestellung → 2 €'],
          ['Taxi', 'Auf den nächsten Euro aufrunden oder 5–10 %', '18,40 € → 20 €'],
          ['Friseur', '5–10 % des Rechnungsbetrags', '40 € → 2–4 €'],
          ['Hotel', '1–2 € pro Nacht / pro Gepäckstück', 'Zimmerservice 1–2 €'],
        ],
        fussnote: 'Alle Werte sind Richtwerte, keine Vorschrift. Maßgeblich bleibt die eigene Zufriedenheit mit dem Service — bei mäßiger Leistung darf das Trinkgeld kleiner ausfallen oder ganz entfallen, bei herausragender größer.',
      },
      {
        typ: 'beispielrechnung',
        titel: '10 Prozent Trinkgeld auf 48,50 €',
        schritte: [
          { label: 'Trinkgeld prozentual berechnen', formel: '48,50 € × 10 ÷ 100', ergebnis: '4,85 €' },
          { label: 'Gesamtbetrag bilden', formel: '48,50 € + 4,85 €', ergebnis: '53,35 €' },
          { label: 'Praktisch aufrunden (optional)', formel: 'auf 54,00 € → Trinkgeld 5,50 €', ergebnis: '≈ 11,3 %' },
        ],
        fazit: 'Zehn Prozent ergeben 4,85 € Trinkgeld, die Rechnung steigt damit auf 53,35 €. In der Praxis nennt man der Bedienung oft einen leicht aufgerundeten glatten Betrag wie 54 € — das hebt das Trinkgeld geringfügig auf rund 11 Prozent. Der schnelle Kopfrechen-Trick für 10 Prozent: das Komma eine Stelle nach links schieben (48,50 € → 4,85 €). Fünf Prozent sind die Hälfte davon, 15 Prozent die Summe aus 10 und 5 Prozent.',
      },
      {
        typ: 'text',
        titel: 'Prozent oder aufrunden? Zwei Wege zum Trinkgeld',
        html: `<p>Für die Höhe des Trinkgelds gibt es zwei gängige Methoden. Der <strong>prozentuale Weg</strong> multipliziert den Rechnungsbetrag mit dem gewünschten Satz: 10 Prozent von 50 € sind 5 €. Diese Methode ist fair und nachvollziehbar, ergibt aber oft krumme Beträge wie 53,35 €.</p><p>Der <strong>Aufrund-Weg</strong> dreht die Logik um: Man legt einen glatten Zielbetrag fest und gibt die Differenz als Trinkgeld. Aus 47,30 € werden 50 €, das Trinkgeld beträgt dann 2,70 €. Das ist bequem und im Alltag am weitesten verbreitet, der tatsächliche Prozentsatz schwankt dabei aber je nach Ausgangssumme. Im Rechner schaltet die Option „Aufrunden" den Gesamtbetrag auf den nächsten vollen Euro; für ein frei gewähltes rundes Ziel nutzt man den Modus „fester Betrag" und gibt die Differenz direkt ein. Beide Wege führen zum selben Ergebnis — der Rechner zeigt zu jedem Betrag automatisch den entsprechenden Prozentsatz an.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Vergleich: Trinkgeld-Sätze bei 50 € Rechnung',
        kopf: ['Satz', 'Trinkgeld', 'Endsumme'],
        zeilen: [
          ['5 %', '2,50 €', '52,50 €'],
          ['10 %', '5,00 €', '55,00 €'],
          ['15 %', '7,50 €', '57,50 €'],
          ['20 %', '10,00 €', '60,00 €'],
        ],
        fussnote: 'Genau diese vier Sätze blendet der Rechner zu jeder Eingabe automatisch als Vergleich ein — so sieht man auf einen Blick, wie sich die Endsumme zwischen sparsam (5 %) und großzügig (20 %) verschiebt. In Deutschland liegt der Alltag meist im Bereich 5 bis 10 Prozent.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rechnung auf 4 Personen aufteilen',
        schritte: [
          { label: 'Rechnungsbetrag der Gruppe', formel: '92,00 €', ergebnis: '92,00 €' },
          { label: 'Trinkgeld 10 % aufschlagen', formel: '92,00 € × 10 ÷ 100', ergebnis: '9,20 €' },
          { label: 'Gesamtbetrag bilden', formel: '92,00 € + 9,20 €', ergebnis: '101,20 €' },
          { label: 'Durch 4 Personen teilen', formel: '101,20 € ÷ 4', ergebnis: '25,30 € pro Person' },
        ],
        fazit: 'Inklusive Trinkgeld zahlt jeder der vier Gäste 25,30 €. Das gleichmäßige Teilen ist die schnellste Variante und passt, wenn alle ähnlich viel bestellt haben. Hat jemand deutlich teurer gegessen oder eine teure Flasche Wein geordert, ist es fairer, diesen Anteil vorab herauszurechnen und nur den Rest gleichmäßig zu teilen. Der Rechner zeigt den Pro-Person-Betrag sofort, sobald die Personenzahl eingetragen ist. Praktischer Nebeneffekt des Teilens: Krumme Pro-Kopf-Beträge lassen sich noch einmal auf einen glatten Wert aufrunden — würde man hier auf 26 € pro Person gehen, käme spielend ein etwas großzügigeres Trinkgeld zusammen, ohne dass es jemand im Einzelnen spürt.',
      },
      {
        typ: 'tabelle',
        titel: 'Trinkgeld international — was im Ausland gilt',
        kopf: ['Land / Region', 'Konvention', 'Hinweis'],
        zeilen: [
          ['USA', '15–20 %, faktisch erwartet', 'Servicekräfte leben vom Trinkgeld'],
          ['Großbritannien', '10–15 %', '„Service charge" oft schon auf der Rechnung'],
          ['Frankreich / Italien', 'Service meist inklusive', '„Service compris" — trotzdem 5–10 % gern gesehen'],
          ['Österreich / Schweiz', '5–10 %, häufig aufrunden', 'Ähnlich wie in Deutschland'],
          ['Japan / Südkorea', 'Unüblich', 'Kann als unhöflich aufgefasst werden'],
          ['Ägypten / Marokko', 'Bakschisch fast überall erwartet', 'Auch für kleine Gefälligkeiten'],
        ],
        fussnote: 'Vor Reisen lohnt ein kurzer Blick auf die lokalen Gepflogenheiten — die Spannweite reicht von „Trinkgeld ist Pflicht" (USA) bis „Trinkgeld ist eine Beleidigung" (Japan). Den passenden Betrag rechnet man mit dem Prozentrechner schnell um. Gerade in den USA gilt: Wer den erwarteten Satz unterschreitet, sendet ein deutliches Signal der Unzufriedenheit, weil das Personal dort tatsächlich vom Trinkgeld lebt.',
      },
      {
        typ: 'tabelle',
        titel: 'Trinkgeld-Schnelltabelle nach Rechnungshöhe',
        kopf: ['Rechnung', '5 %', '10 %', '15 %'],
        zeilen: [
          ['20 €', '1,00 €', '2,00 €', '3,00 €'],
          ['35 €', '1,75 €', '3,50 €', '5,25 €'],
          ['50 €', '2,50 €', '5,00 €', '7,50 €'],
          ['80 €', '4,00 €', '8,00 €', '12,00 €'],
          ['120 €', '6,00 €', '12,00 €', '18,00 €'],
        ],
        fussnote: 'Diese Schnellübersicht spart das Kopfrechnen für die häufigsten Rechnungshöhen. Wer einen krummen Betrag dazwischen hat, nimmt den nächstgelegenen Wert als Anhaltspunkt und rundet anschließend auf einen glatten Endbetrag auf. Für 10 Prozent genügt ohnehin der Trick, das Komma eine Stelle nach links zu schieben.',
      },
      {
        typ: 'text',
        titel: 'Bargeld oder Karte — was beim Service ankommt',
        html: `<p>Bei Kartenzahlung lässt sich das Trinkgeld meist direkt auf dem Terminal aufschlagen: Man nennt den Gesamtbetrag, das Gerät bucht ihn in einem Schritt ab. Bequem — allerdings landet der Betrag dann zunächst beim Betrieb und wird je nach Haus erst später an die Servicekraft weitergegeben.</p><p>Wer sicher sein will, dass das Trinkgeld vollständig und unmittelbar bei der bedienenden Person ankommt, gibt es <strong>bar</strong>, auch wenn die Rechnung selbst per Karte beglichen wird. Steuerlich ist freiwilliges, direkt vom Gast gegebenes Trinkgeld für Angestellte übrigens komplett <strong>steuer- und sozialabgabenfrei</strong> (§ 3 Nr. 51 EStG) — ohne Obergrenze. Anders sieht es aus, wenn ein fester „Service charge" auf der Rechnung steht oder das Trinkgeld über den Arbeitgeber verteilt wird: Dann ist es steuerpflichtig. Selbstständige, etwa Friseure mit eigenem Salon, müssen Trinkgeld als Betriebseinnahme versteuern.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wann ist mehr, wann weniger angemessen?',
        html: `<p>Die Sätze in den Tabellen sind Ausgangspunkte, kein Automatismus. Maßstab ist die erlebte <strong>Servicequalität</strong>: aufmerksame, freundliche und schnelle Bedienung verdient eher den oberen Rand der Spanne, eine lieblose Abfertigung den unteren — oder gar nichts.</p><p>Nach oben rundet man typischerweise bei besonderen Anlässen, großen Gruppen, die viel Arbeit machen, oder wenn die Servicekraft Sonderwünsche unkompliziert erfüllt hat. Zurückhaltung ist berechtigt bei langen Wartezeiten ohne Erklärung, falsch gebrachten Speisen oder unfreundlichem Auftreten. Wichtig dabei: Der Preis eines Gerichts sagt nichts über die Servicequalität — auch bei einer günstigen Rechnung kann der Service hervorragend sein und ein gutes Trinkgeld verdienen. Wer unsicher ist, liegt mit dem in Deutschland üblichen Aufrunden auf einen glatten Betrag fast immer richtig: Es ist unkompliziert, wirkt nie geizig und überfordert auch das eigene Budget nicht. Ein kleines Trinkgeld ist außerdem besser als gar keines — es zeigt Wertschätzung, selbst wenn die Summe bescheiden bleibt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Aufrunden statt Prozent: 47,30 € → 50 €',
        schritte: [
          { label: 'Glatten Zielbetrag festlegen', formel: '50,00 €', ergebnis: 'Wunschsumme' },
          { label: 'Trinkgeld als Differenz', formel: '50,00 € − 47,30 €', ergebnis: '2,70 €' },
          { label: 'Tatsächlichen Prozentsatz prüfen', formel: '2,70 € ÷ 47,30 € × 100', ergebnis: '≈ 5,7 %' },
        ],
        fazit: 'Die beliebte „stimmt so"-Methode: Statt einen Prozentsatz zu rechnen, legt man einen runden Zielbetrag fest — hier 50 € — und das Trinkgeld ergibt sich als Differenz von 2,70 €, also rund 5,7 Prozent. Im Rechner bildet man das über den Modus „fester Betrag" ab, der zu jeder Eingabe den Prozentsatz mitliefert. Achtung Begriffsunterschied: Die separate Option „Aufrunden" hebt die Endsumme dagegen nur auf den nächsten vollen Euro (47,30 € → 48 €), nicht auf die nächste runde Zehnerstelle.',
      },
      {
        typ: 'statistik',
        titel: 'Orientierungswerte: Trinkgeld in Deutschland',
        werte: [
          { label: 'Restaurant (Standard)', wert: '5–10 %', hinweis: 'der Rechnungssumme' },
          { label: 'Restaurant (top Service)', wert: 'bis 15 %', hinweis: 'bei besonderer Aufmerksamkeit' },
          { label: 'Café / Bar', wert: '1–2 €', hinweis: 'je Getränk oder Aufrunden' },
          { label: 'Taxi / Lieferdienst', wert: '1–3 €', hinweis: 'oder auf glatt aufrunden' },
          { label: 'Steuerlast für Angestellte', wert: '0 €', hinweis: 'steuerfrei nach § 3 Nr. 51 EStG' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Trinkgeld-Etikette: Knigge für den Alltag',
        punkte: [
          'Trinkgeld direkt der bedienenden Person geben oder den Gesamtbetrag nennen — nicht wortlos auf dem Tisch liegen lassen.',
          'Bei gutem Service großzügiger sein; war die Leistung schlecht, darf das Trinkgeld klein ausfallen oder entfallen.',
          'Soll das Trinkgeld sicher ankommen, bar geben — auch wenn die Rechnung per Karte läuft.',
          'In der Gruppe vorab klären, ob jeder einzeln gibt oder einer für alle das Trinkgeld übernimmt.',
          'Im Ausland die lokale Konvention beachten — von erwartet (USA) bis unüblich (Japan).',
          'Glatte Beträge erleichtern das Herausgeben: lieber auf den nächsten Euro aufrunden als krumme Cent-Beträge.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Bei Gruppen das Trinkgeld vorab klären',
        text: 'Wenn mehrere Personen zusammen essen, sorgt eine kurze Absprache vor dem Bezahlen für klare Verhältnisse: Gibt jeder sein eigenes Trinkgeld oder legt einer für den Tisch etwas drauf? Praktisch ist es, den Gesamtbetrag inklusive Trinkgeld festzulegen und dann gleichmäßig zu teilen — der Pro-Person-Betrag steht im Rechner sofort. Hat jemand deutlich mehr bestellt, rechnet man dessen Anteil besser vorab heraus, statt die ganze Differenz auf alle umzulegen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Trinkgeld ist freiwillig — keine Pflicht',
        text: 'In Deutschland besteht kein Rechtsanspruch auf Trinkgeld; alle hier genannten Sätze sind Orientierungswerte, keine Vorschrift. Niemand muss ein bestimmtes Trinkgeld geben, und die Höhe richtet sich allein nach der eigenen Zufriedenheit. Ein fester „Service charge" auf der Rechnung ist dagegen kein Trinkgeld, sondern Teil des Preises — zusätzliches freiwilliges Trinkgeld ist dann nicht mehr nötig, aber weiterhin möglich. Auch ein Pflichtaufschlag „für die Bedienung" oder eine Servicepauschale bei großen Gesellschaften ersetzt das freiwillige Trinkgeld bereits; in diesem Fall genügt ein kleiner Aufschlag oder gar keiner. Wer unsicher ist, fragt einfach nach, ob der Service schon enthalten ist.',
      },
    ],
    quellen: [
      {
        titel: 'Trinkgeld-Konventionen Gastronomie',
        hinweis: 'Übliche Richtwerte in Deutschland; Trinkgeld ist freiwillig, die Sätze sind Orientierung und keine Vorschrift. Steuerfreiheit für Angestellte nach § 3 Nr. 51 EStG.',
      },
    ],
  },
  {
    slug: 'geburtstag-rechner',
    letzteAktualisierung: '2026-10-21',
    titel: 'Geburtstags-Rechner',
    beschreibung: 'Geburtstag berechnen: Alter in Tagen, Stunden und Minuten, Wochentag der Geburt, Sternzeichen und nächster runder Geburtstag.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Geburtstags-Rechner — Alter in Tagen & Stunden',
    metaDescription: 'Geburtsdatum analysieren: Alter in Tagen, Stunden und Minuten ✓ Wochentag der Geburt ✓ Sternzeichen ✓ Nächster runder Geburtstag ✓ Live-Zähler.',
    keywords: ['geburtstag rechner', 'alter in tagen', 'alter in stunden', 'wochentag geburt', 'wie alt bin ich in tagen', 'sternzeichen berechnen', 'nächster runder geburtstag', 'geburtstag berechnen', 'alter in minuten', 'tage seit geburt'],
    icon: '🎂',
    // W187: vorher ohne Stichtag „35 Jahre, 9 Monate, 28 Tage = 13.087 Tage = 314.088 Stunden“ (in sich nicht stimmig); jetzt Stichtag wie die übrigen Beispiele
    beispiel: 'Geboren am 15.06.1990, Stichtag 21.06.2026 → 36 Jahre, 0 Monate, 6 Tage = 13.155 Tage = 315.720 Stunden = ca. 1,14 Milliarden Sekunden.',
    faq: [
      {
        frage: 'Wie alt bin ich in Tagen?',
        antwort: 'Geben Sie einfach Ihr Geburtsdatum ein — der Rechner zeigt Ihnen sofort Ihr exaktes Alter in Tagen, Stunden, Minuten und Sekunden. Ein 30-Jähriger hat z. B. bereits über 10.950 Tage gelebt, ein 50-Jähriger über 18.250 Tage.',
      },
      {
        frage: 'An welchem Wochentag bin ich geboren?',
        antwort: 'Der Rechner ermittelt automatisch den Wochentag Ihres Geburtsdatums. Im Volksmund gelten Sonntagskinder als besonders glücklich. Statistisch werden in Deutschland die meisten Kinder an einem Dienstag geboren, da geplante Geburten unter der Woche stattfinden.',
      },
      {
        frage: 'Wann bin ich 10.000 Tage alt?',
        antwort: '10.000 Tage entsprechen etwa 27 Jahren und 5 Monaten. Unser Rechner zeigt Ihnen das genaue Datum dieses Meilensteins an — und ob Sie ihn bereits erreicht haben oder er noch bevorsteht. Weitere Meilensteine: 1.000 Tage (ca. 2 Jahre 9 Monate), 20.000 Tage (ca. 54 Jahre 9 Monate).',
      },
      {
        frage: 'Wie berechne ich mein genaues Alter?',
        antwort: 'Das genaue Alter wird berechnet, indem die vollen Jahre, zusätzlichen Monate und Resttage zwischen Geburtsdatum und heutigem Datum ermittelt werden. Für Tage wird die Differenz in Kalendertagen berechnet. Unser Rechner macht das automatisch — auch Schaltjahre werden berücksichtigt.',
      },
      {
        frage: 'Was ist mein Sternzeichen?',
        antwort: 'Das Sternzeichen wird durch das Geburtsdatum bestimmt. Es gibt 12 Sternzeichen, die jeweils einen Zeitraum von etwa einem Monat abdecken. Geben Sie Ihr Geburtsdatum ein und der Rechner zeigt Ihr Sternzeichen mit Symbol und Datumsbereich an.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was der Geburtstagsrechner ausgibt',
        html: `<p>Der Geburtstagsrechner macht aus einem einzigen Datum — Ihrem Geburtsdatum — eine ganze Reihe persönlicher Zahlen. Er bestimmt Ihr <strong>exaktes Alter</strong> in Jahren, Monaten und Tagen, zählt die <strong>gelebten Tage, Wochen und Stunden</strong>, nennt den <strong>Wochentag Ihrer Geburt</strong> und rechnet, wie viele Tage es noch bis zum nächsten Geburtstag und bis zum nächsten runden Jubiläum sind. Zusätzlich zeigt er das Sternzeichen.</p><p>Wichtig ist der Unterschied zwischen <strong>Alter</strong> und <strong>gelebten Tagen</strong>: Das Alter zählt volle Jahre seit der Geburt, die gelebten Tage dagegen jeden einzelnen Kalendertag — inklusive aller Schalttage. Deshalb hat ein 36-Jähriger nicht einfach 36 × 365 Tage hinter sich, sondern ein paar Tage mehr. Anders als der reine <strong>Tagerechner</strong>, der die Differenz zwischen zwei beliebigen Daten bildet, dreht sich hier alles um den eigenen Geburtstag. Und anders als der <strong>Geburtstermin-Rechner</strong> für die Schwangerschaft geht es nicht um ein erwartetes, sondern um ein bereits geschehenes Datum. Aus dem einen Geburtsdatum lässt sich so eine ganze persönliche Zeit-Bilanz ableiten.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Exaktes Alter aus dem Geburtsdatum',
        schritte: [
          { label: 'Geburtsdatum', formel: '', ergebnis: '15.06.1990' },
          { label: 'Stichtag (Beispiel)', formel: '', ergebnis: '21.06.2026' },
          { label: 'Jahre', formel: '2026 − 1990', ergebnis: '36' },
          { label: 'Monate', formel: 'Juni − Juni', ergebnis: '0' },
          { label: 'Tage', formel: '21 − 15', ergebnis: '6' },
          { label: 'Exaktes Alter', formel: '', ergebnis: '36 Jahre, 0 Monate, 6 Tage' },
        ],
        fazit: 'Das exakte Alter ermittelt der Rechner kalendarisch: Er zieht Jahr von Jahr, Monat von Monat und Tag von Tag ab. Für den 15.06.1990 ergeben sich am Beispiel-Stichtag 21.06.2026 genau 36 Jahre, 0 Monate und 6 Tage. Knifflig wird es, wenn der Tag oder Monat des Stichtags kleiner ist als beim Geburtsdatum — etwa am 10. Juni: Dann „leiht" sich die Rechnung Tage aus dem Vormonat und reduziert die Monate um eins, genau wie beim schriftlichen Subtrahieren. So bleibt das Ergebnis immer korrekt, unabhängig von unterschiedlich langen Monaten. Das volle Lebensjahr ist erst am Geburtstag selbst erreicht; einen Tag vorher ist man noch ein Jahr jünger. Der Rechner nimmt einem dieses fehleranfällige Abzählen ab.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gelebte Tage insgesamt (inkl. Schaltjahre)',
        schritte: [
          { label: 'Geburtsdatum', formel: '', ergebnis: '15.06.1990' },
          { label: 'Stichtag (Beispiel)', formel: '', ergebnis: '21.06.2026' },
          { label: 'Volle Jahre × 365', formel: '36 × 365', ergebnis: '13.140 Tage' },
          { label: 'Schalttage addieren', formel: '+ 9 (1992–2024)', ergebnis: '13.149 Tage' },
          { label: 'Resttage bis zum Stichtag', formel: '+ 6', ergebnis: '13.155 Tage' },
          { label: 'In Wochen', formel: '13.155 ÷ 7', ergebnis: '≈ 1.879 Wochen' },
        ],
        fazit: 'Die gelebten Tage zählen jeden Kalendertag einzeln und sind deshalb mehr als 36 mal 365. Zwischen Juni 1990 und Juni 2026 liegen neun Schaltjahre (1992, 1996, 2000, 2004, 2008, 2012, 2016, 2020, 2024), die je einen 29. Februar beisteuern — macht 13.149 Tage bis zum 36. Geburtstag und mit sechs weiteren Tagen 13.155 gelebte Tage am Stichtag. Geteilt durch sieben sind das rund 1.879 vollständige Wochen. Aus den Tagen leitet der Rechner auch die gelebten Stunden (Tage × 24) und sogar Minuten und Sekunden ab. Genau diese Zählung über den echten Kalenderabstand — statt einer pauschalen 365-Tage-Annahme — macht das Ergebnis exakt. Über die Jahrzehnte summieren sich die Schalttage zu mehreren Wochen Unterschied. Bei einem 80-Jährigen sind es bereits rund 20 zusätzliche Tage allein durch die Schaltjahre.',
      },
      {
        typ: 'text',
        titel: 'Wie man den Wochentag der Geburt bestimmt',
        html: `<p>An welchem Wochentag man geboren wurde, lässt sich aus dem Datum berechnen — der Kalender wiederholt sich in einem festen Muster. Ein gewöhnliches Jahr hat 365 Tage, das sind 52 Wochen und ein Tag. Deshalb verschiebt sich ein bestimmtes Datum von Jahr zu Jahr um einen Wochentag nach hinten, in Schaltjahren um zwei.</p><p>Für die Berechnung von Hand gibt es elegante Verfahren wie die <strong>Doomsday-Methode</strong>: Jedes Jahr hat einen „Doomsday", einen Wochentag, auf den mehrere leicht merkbare Daten fallen (etwa der 4.4., 6.6., 8.8., 10.10. und 12.12.). Von diesem Ankertag aus zählt man die Tage bis zum gesuchten Datum und nimmt den Rest bei Division durch 7. Der Rechner nutzt direkt die Kalenderfunktion und liefert das Ergebnis sofort — die Doomsday-Methode zeigt nur, dass dahinter eine nachvollziehbare Logik steckt und kein Zufall. Das funktioniert für jedes Datum im gregorianischen Kalender — auch für den Wochentag eines kommenden Geburtstags lässt sich so im Voraus bestimmen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wochentag eines Geburtsdatums bestimmen',
        schritte: [
          { label: 'Beispiel-Geburtsdatum', formel: '', ergebnis: '15.06.1990' },
          { label: 'Doomsday-Tag des Jahres 1990', formel: 'fällt auf', ergebnis: 'Mittwoch' },
          { label: 'Anker-Datum 6.6.1990', formel: '= Doomsday', ergebnis: 'Mittwoch' },
          { label: 'Vom 6. zum 15. Juni', formel: '9 Tage, 9 mod 7 = 2', ergebnis: '+ 2 Wochentage' },
          { label: 'Wochentag', formel: 'Mittwoch + 2', ergebnis: 'Freitag' },
        ],
        fazit: 'Der 15. Juni 1990 war ein Freitag. Über die Doomsday-Methode kommt man so darauf: Im Jahr 1990 ist der „Doomsday" ein Mittwoch, und der 6. Juni gehört zu den Ankertagen, die immer auf diesen Wochentag fallen. Vom 6. bis zum 15. Juni sind es neun Tage; neun geteilt durch sieben lässt den Rest zwei, also rückt man zwei Wochentage weiter — von Mittwoch über Donnerstag zu Freitag. Der Rechner ermittelt denselben Wochentag direkt aus dem Kalender, ohne dass man rechnen muss. Wer mag, kann das Verfahren aber für jedes Datum nachvollziehen — es ist die Grundlage vieler Kopfrechen-Tricks, mit denen man Wochentage in Sekunden bestimmt.',
      },
      {
        typ: 'tabelle',
        titel: 'Tage-Meilensteine und ungefähres Alter',
        kopf: ['Meilenstein', 'ca. Alter', 'Hinweis'],
        zeilen: [
          ['1.000 Tage', '≈ 2,7 Jahre', 'oft der erste bewusste Geburtstag'],
          ['5.000 Tage', '≈ 13,7 Jahre', 'mitten in der Jugend'],
          ['10.000 Tage', '≈ 27,4 Jahre', 'beliebter Anlass zum Feiern'],
          ['15.000 Tage', '≈ 41,1 Jahre', ''],
          ['20.000 Tage', '≈ 54,8 Jahre', ''],
          ['25.000 Tage', '≈ 68,4 Jahre', ''],
          ['30.000 Tage', '≈ 82,1 Jahre', ''],
          ['1.000.000 Stunden', '≈ 114 Jahre', 'selten erreicht'],
        ],
        fussnote: 'Das ungefähre Alter ergibt sich, indem man die Tage durch 365,25 (die durchschnittliche Jahreslänge inklusive Schalttage) teilt. Der Rechner zeigt für jeden Meilenstein zusätzlich das genaue Kalenderdatum und ob er schon erreicht ist — der 10.000-Tage-Tag ist zum Beispiel ein hübscher Anlass zum Feiern abseits des klassischen Geburtstags. Die 1.000.000 gelebten Stunden entsprechen rund 114 Jahren und werden daher nur selten erlebt. Wer das genaue Datum seines 10.000-Tage-Tags kennt, kann es sich vormerken — er liegt einige Monate nach dem 27. Geburtstag und fällt nur selten mit einem Geburtstag zusammen.',
      },
      {
        typ: 'text',
        titel: 'Der nächste Geburtstag und der 29. Februar',
        html: `<p>Neben dem Rückblick zeigt der Rechner auch nach vorn: Wie viele Tage sind es noch bis zum <strong>nächsten Geburtstag</strong>, auf welchen Wochentag fällt er, und wie alt werden Sie dann? Zusätzlich rechnet er bis zum nächsten <strong>runden Geburtstag</strong> — also dem nächsten Vielfachen von zehn — und nennt das genaue Datum.</p><p>Ein Sonderfall sind die am <strong>29. Februar</strong> Geborenen, die „Schalttagkinder": Ihr eigentlicher Geburtstag existiert nur alle vier Jahre. In den übrigen Jahren feiern die meisten am 28. Februar oder am 1. März — rechtlich gilt in Deutschland der 1. März als Tag, an dem das neue Lebensjahr beginnt. Der Rechner ermittelt das Alter trotzdem korrekt, weil er mit dem tatsächlichen Kalenderabstand arbeitet. Auch sonst sorgt die Schaltjahresregel dafür, dass die Tagezählung über Jahrzehnte exakt bleibt — jeder vierte Februar bringt einen Tag mehr. Über sehr lange Zeiträume gleicht zusätzlich die 400-Jahre-Regel die winzige Abweichung des Kalenders vom Sonnenjahr aus.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Tage bis zum nächsten runden Geburtstag',
        schritte: [
          { label: 'Aktuelles Alter (Beispiel-Stichtag)', formel: '21.06.2026', ergebnis: '36 Jahre' },
          { label: 'Nächster runder Geburtstag', formel: 'nächstes Vielfaches von 10', ergebnis: '40' },
          { label: 'Datum', formel: '15.06.2030', ergebnis: '40. Geburtstag' },
          { label: 'Jahre bis dahin', formel: '40 − 36', ergebnis: '4' },
          { label: 'Tage bis dahin', formel: 'Kalenderabstand', ergebnis: '1.455 Tage' },
        ],
        fazit: 'Den nächsten runden Geburtstag findet der Rechner, indem er zum nächsten Vielfachen von zehn aufrundet. Wer 36 ist, hat als nächsten runden Geburtstag die 40 — erreicht am 15. Juni 2030, also in 4 Jahren oder rund 1.455 Tagen. Der reguläre nächste Geburtstag liegt natürlich früher: Am Beispiel-Stichtag ist der 36. Geburtstag schon vorbei, der 37. folgt am 15. Juni 2027, einem Dienstag, in 359 Tagen. Solche Countdowns sind praktisch für die Planung größerer Feiern. Weil der Rechner mit dem echten Kalenderabstand arbeitet, stimmen die Tageszahlen auch über Schaltjahre hinweg — zwischen 2026 und 2030 liegt mit 2028 ein Schaltjahr, dessen 29. Februar in den 1.455 Tagen bereits enthalten ist.',
      },
      {
        typ: 'statistik',
        titel: 'Kennzahlen rund um die Zeitrechnung',
        werte: [
          { label: 'Tage pro Jahr', wert: '365', hinweis: 'im Schaltjahr 366' },
          { label: 'Wochen pro Jahr', wert: '≈ 52,14', hinweis: '365 ÷ 7' },
          { label: 'Stunden pro Jahr', wert: '8.760', hinweis: 'im Schaltjahr 8.784' },
          { label: 'Schaltjahr', wert: 'alle 4 Jahre', hinweis: 'außer volle Jahrhunderte ohne Teilbarkeit durch 400' },
          { label: 'Durchschnittliche Jahreslänge', wert: '365,2425 Tage', hinweis: 'gregorianischer Kalender' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Eingabe korrekt machen',
        punkte: [
          'Das vollständige Geburtsdatum mit Tag, Monat und Jahr eingeben.',
          'Auf das richtige Datumsformat achten — Tag und Monat nicht vertauschen.',
          'Eine vierstellige Jahreszahl verwenden, damit das Jahrhundert eindeutig ist.',
          'Ein Datum in der Zukunft ergibt kein Alter — der Rechner verlangt ein vergangenes Datum.',
          'Schalttagkinder geben den 29. Februar ein; der Rechner rechnet korrekt weiter.',
          'Die Werte beziehen sich auf den heutigen Tag — morgen ist die Tagezahl um eins höher.',
          'Für die Differenz zwischen zwei beliebigen Daten den Tagerechner nutzen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Schaltjahr und der 29. Februar',
        text: 'Der Kalender ist nicht ganz gleichmäßig: Ein Sonnenjahr dauert etwa 365,2425 Tage, weshalb fast alle vier Jahre ein Schalttag (29. Februar) eingefügt wird. Ausnahme sind volle Jahrhundertjahre — 1900 war kein Schaltjahr, 2000 dagegen schon, weil es durch 400 teilbar ist. Diese Regel hält den Kalender langfristig im Takt mit den Jahreszeiten. Für die Geburtstagsberechnung bedeutet das: Die gelebten Tage werden über den echten Kalenderabstand gezählt, nicht über eine pauschale 365-Tage-Annahme. Wer am 29. Februar geboren ist, hat seinen kalendarischen Geburtstag nur alle vier Jahre — das Alter berechnet der Rechner aber jederzeit korrekt aus dem tatsächlichen Zeitabstand.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Eigenes Datum eingeben für persönliche Werte',
        text: 'Am interessantesten wird der Rechner mit dem eigenen Geburtsdatum: Probieren Sie aus, an welchem Wochentag Sie geboren wurden, wie viele Tage Sie schon gelebt haben und wann Ihr nächster runder Geburtstag ansteht. Auch für andere lässt sich das schnell herausfinden — etwa, um zum 10.000-Tage-Tag eines Familienmitglieds zu gratulieren, einem ungewöhnlichen Anlass abseits des klassischen Geburtstags. Die Werte aktualisieren sich täglich, ein erneuter Blick lohnt sich also immer wieder. Alle Beispiele auf dieser Seite beziehen sich auf feste Stichtage zur Veranschaulichung; im Rechner zählt stattdessen der heutige Tag. So ergibt jede Eingabe Ihre ganz persönlichen, tagesaktuellen Werte.',
      },
    ],
    quellen: [
      { titel: 'Gregorianischer Kalender und Schaltjahresregel (Methodik)', hinweis: 'Alters- und Tagesberechnung nach dem gregorianischen Kalender; Schalttag alle 4 Jahre, außer volle Jahrhunderte ohne Teilbarkeit durch 400. Durchschnittliche Jahreslänge 365,2425 Tage.' },
      { titel: 'Wochentagsbestimmung (Doomsday-Methode)', hinweis: 'Verfahren zur Bestimmung des Wochentags eines beliebigen Datums über einen jährlichen Ankertag und den Rest modulo 7.' },
    ],
  },
  {
    slug: 'skontorechner',
    letzteAktualisierung: '2026-06-21',
    titel: 'Skontorechner',
    beschreibung: 'Skonto berechnen: Ersparnis durch Skonto und effektiven Jahreszins — lohnt sich die frühzeitige Zahlung?',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Skontorechner — Jahreszins & Ersparnis',
    metaDescription: 'Skonto berechnen: Ersparnis und effektiver Jahreszins bei Skonto-Nutzung ✓ Lohnt sich Skonto? ✓ KI-Erklärung.',
    keywords: ['skontorechner', 'skonto berechnen', 'skonto ersparnis', 'effektiver jahreszins skonto', 'skonto 2 prozent', 'skonto ziehen', 'skonto formel', 'zahlungsziel skonto'],
    icon: '💸',
    beispiel: 'Beispiel: 5.000 € Rechnung, 2 % Skonto bei Zahlung in 10 Tagen, Zahlungsziel 30 Tage → 100 € Ersparnis, effektiver Jahreszins ≈ 36,7 % p.a.',
    faq: [
      {
        frage: 'Was ist Skonto?',
        antwort: 'Skonto ist ein Preisnachlass (meist 2–3 %) für schnelle Zahlung einer Rechnung. Typische Klausel: "2 % Skonto bei Zahlung in 10 Tagen, sonst 30 Tage netto." Sie dürfen den Skonto-Betrag vom Rechnungsbetrag abziehen, wenn Sie innerhalb der Skontofrist bezahlen.',
      },
      {
        frage: 'Lohnt sich Skonto immer?',
        antwort: 'In fast allen Fällen: ja. Der effektive Jahreszins von Skonto liegt meist deutlich über 30 % — selbst ein Kontokorrentkredit zu 10 % ist günstiger. Ausnahme: Wenn Sie das Geld wirklich nicht flüssig haben und kein Kredit möglich ist. Dann lohnt sich Skonto nicht.',
      },
      {
        frage: 'Wie hoch ist der effektive Jahreszins bei Skonto?',
        antwort: 'Die Formel lautet: (Skontosatz / (100 − Skontosatz)) × (360 / (Zahlungsziel − Skontofrist)) × 100. Bei 2 % Skonto, 10 Tagen Frist und 30 Tagen Ziel ergibt das ≈ 36,7 % p.a. Bei 3 % / 14 / 30 sind es sogar ≈ 68,8 % p.a. Unser Rechner berechnet den exakten Wert automatisch.',
      },
      {
        frage: 'Wie buche ich Skonto richtig?',
        antwort: 'Bei Zahlungsausgängen buchen Sie die Rechnung zunächst in voller Höhe, dann beim Zahlvorgang die Differenz auf das Konto "Erhaltene Skonti". Die Vorsteuer wird entsprechend angepasst. Buchhaltungssoftware wie Lexware Office oder sevDesk automatisiert das.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Skonto und Rabatt?',
        antwort: 'Rabatt ist ein Preisnachlass, der bereits auf der Rechnung berücksichtigt ist (z. B. Mengenrabatt). Skonto ist ein zusätzlicher Nachlass für schnelles Bezahlen. Beides kann kombiniert auftreten: Zuerst Rabatt auf den Listenpreis, dann Skonto auf den Rechnungsbetrag.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist Skonto? — Nachlass fürs schnelle Zahlen',
        html: `<p><strong>Skonto</strong> ist ein Preisnachlass, den ein Verkäufer dafür gewährt, dass die Rechnung besonders schnell bezahlt wird — typischerweise innerhalb einer kurzen <strong>Skontofrist</strong>. Die klassische Kondition lautet: „2 % Skonto bei Zahlung innerhalb von 10 Tagen, sonst 30 Tage netto." Wer innerhalb der 10 Tage zahlt, darf 2 Prozent vom Rechnungsbetrag abziehen; wer länger braucht, zahlt den vollen Betrag bis zum Zahlungsziel.</p><p>Wichtig ist die Abgrenzung zum <strong>Rabatt</strong>: Ein Rabatt ist ein allgemeiner Preisnachlass (Mengen-, Treue- oder Aktionsrabatt), der unabhängig vom Zahlungszeitpunkt gilt und meist schon auf der Rechnung steht. Skonto dagegen ist an die <strong>schnelle Zahlung</strong> gebunden und wird erst beim Bezahlen gezogen. Beides kann zusammentreffen: Erst wird der Rabatt vom Listenpreis abgezogen, dann das Skonto auf den so entstandenen Rechnungsbetrag. Dieser Rechner ermittelt den Skontobetrag, den Zahlbetrag und — besonders aufschlussreich — den effektiven Jahreszins, der hinter dem Skonto steckt. So wird aus einer scheinbar kleinen Prozentzahl eine handfeste Finanzkennzahl, die man mit Kreditzinsen vergleichen kann.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Skontobetrag und Zahlbetrag',
        schritte: [
          { label: 'Rechnungsbetrag', formel: '', ergebnis: '5.000 €' },
          { label: 'Skontosatz', formel: '', ergebnis: '2 %' },
          { label: 'Skontobetrag', formel: '5.000 € × 2 ÷ 100', ergebnis: '100 €' },
          { label: 'Zahlbetrag mit Skonto', formel: '5.000 € − 100 €', ergebnis: '4.900 €' },
        ],
        fazit: 'Bei einem Rechnungsbetrag von 5.000 Euro und 2 Prozent Skonto beträgt der Skontobetrag 100 Euro. Wer innerhalb der Skontofrist zahlt, überweist also nur 4.900 Euro statt 5.000 Euro und spart 100 Euro. Die Rechnung ist denkbar einfach: Rechnungsbetrag mal Skontosatz geteilt durch 100 ergibt den Skontobetrag, abgezogen vom Rechnungsbetrag ergibt sich der Zahlbetrag. Hundert Euro klingen nach wenig — gemessen daran, dass man dafür nur rund drei Wochen früher zahlt, ist es aber eine beachtliche Rendite. Wie groß sie wirklich ist, zeigt der effektive Jahreszins im nächsten Schritt.',
      },
      {
        typ: 'text',
        titel: 'Skontofrist und Zahlungsziel verstehen',
        html: `<p>Zwei Fristen bestimmen das Skonto. Die <strong>Skontofrist</strong> ist der kurze Zeitraum, in dem man zahlen muss, um den Abzug zu bekommen — im Beispiel 10 Tage. Das <strong>Zahlungsziel</strong> ist die längere Frist, bis zu der die Rechnung spätestens ohne Abzug zu begleichen ist — typischerweise 30 Tage. Beide Fristen laufen ab Rechnungs- bzw. Lieferdatum, sofern nichts anderes vereinbart ist.</p><p>Für die Bewertung des Skontos zählt die <strong>Differenz</strong> beider Fristen: Sie gibt an, wie viele Tage früher man sein Geld einsetzt, um den Nachlass zu bekommen. Im Standardfall sind das 30 minus 10, also 20 Tage. Je kleiner diese Differenz, desto wertvoller ist das Skonto — denn man bekommt denselben Prozentsatz für eine noch kürzere Vorauszahlung. Der Rechner setzt für die Differenz mindestens einen Tag an, damit die Zinsrechnung auch bei ungewöhnlichen Eingaben stabil bleibt. Genau diese Tagedifferenz ist der Hebel hinter dem oft überraschend hohen effektiven Jahreszins.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Effektiver Jahreszins des Skontos',
        schritte: [
          { label: 'Skontosatz', formel: '', ergebnis: '2 %' },
          { label: 'Tagedifferenz', formel: 'Zahlungsziel 30 − Skontofrist 10', ergebnis: '20 Tage' },
          { label: 'Formel (Tagebasis 360)', formel: '2 ÷ (100 − 2) × 360 ÷ 20 × 100', ergebnis: '' },
          { label: 'Effektiver Jahreszins', formel: '0,0204 × 18 × 100', ergebnis: '36,7 % p. a.' },
        ],
        fazit: 'Der effektive Jahreszins übersetzt das Skonto in einen Zinssatz pro Jahr — und macht es vergleichbar mit Kreditzinsen. Die kaufmännische Formel lautet: Skontosatz geteilt durch (100 minus Skontosatz), mal 360 geteilt durch die Tagedifferenz, mal 100. Mit 2 Prozent Skonto und 20 Tagen Differenz ergibt das rund 36,7 Prozent pro Jahr. Der Rechner nutzt die handelsübliche Tagebasis von 360 Tagen (kaufmännisches Jahr). Das Ergebnis ist verblüffend: Wer das Skonto nicht zieht, verzichtet auf eine Rendite, die kein normaler Anlage- oder Kreditzins erreicht. Genau deshalb gilt die Skonto-Ausnutzung als eine der lukrativsten kurzfristigen Finanzentscheidungen im Geschäftsalltag.',
      },
      {
        typ: 'text',
        titel: 'Warum sich Skonto fast immer lohnt',
        html: `<p>Der hohe effektive Jahreszins ist kein Zufall, sondern die Kernbotschaft des Skontos: Ein <strong>Skonto nicht zu ziehen ist teuer</strong>. Wer die Rechnung erst zum Zahlungsziel begleicht, statt die Skontofrist zu nutzen, „leiht" sich faktisch den Skontobetrag für die paar zusätzlichen Tage — zu einem Zinssatz, der im Beispiel bei 36,7 Prozent pro Jahr liegt.</p><p>Zum Vergleich: Ein <strong>Kontokorrentkredit</strong> (Überziehung des Geschäftskontos) kostet meist um die 10 Prozent im Jahr, ein normaler Betriebsmittelkredit oft weniger. Solange der effektive Skontozins über dem Kreditzins liegt — und das ist fast immer der Fall — lohnt es sich, das Skonto auch mit geliehenem Geld zu ziehen. Der Rechner zeigt diesen Vergleich direkt an: Im Standardbeispiel ist die Skonto-Nutzung selbst gegenüber einem 10-Prozent-Kredit noch rund 72 Euro günstiger. Nur wenn Liquidität komplett fehlt oder die Skontofrist faktisch nicht einhaltbar ist, kann es anders aussehen. Als Faustregel gilt: Skonto ziehen, wann immer es geht.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Skonto ziehen mit geliehenem Geld — lohnt es sich?',
        schritte: [
          { label: 'Skontobetrag (Ersparnis)', formel: '5.000 € × 2 %', ergebnis: '100 €' },
          { label: 'Kreditkosten für 20 Tage (10 % p. a.)', formel: '5.000 € × 10 % × 20 ÷ 360', ergebnis: '27,78 €' },
          { label: 'Vorteil Skonto gegenüber Kredit', formel: '100 € − 27,78 €', ergebnis: '72,22 €' },
        ],
        fazit: 'Angenommen, das Geld für die schnelle Zahlung fehlt gerade und müsste über den Kontokorrentkredit (10 Prozent pro Jahr) finanziert werden. Selbst dann lohnt sich das Skonto: Den Skontobetrag von 100 Euro erhält man sofort, die Kreditkosten für die 20 Tage betragen nur 27,78 Euro (5.000 Euro × 10 Prozent × 20 ÷ 360). Unterm Strich bleibt ein Vorteil von 72,22 Euro gegenüber dem Verzicht aufs Skonto. Genau diese Rechnung zeigt der Rechner mit an. Sie macht anschaulich, warum die Skonto-Nutzung fast immer die bessere Wahl ist — der effektive Skontozins von 36,7 Prozent ist eben weit höher als die 10 Prozent Kreditzins. Erst wenn der Kreditzins über dem Skontozins läge, kippte das Ergebnis.',
      },
      {
        typ: 'tabelle',
        titel: 'Effektivzins je Konstellation',
        kopf: ['Konstellation (Skonto / Frist / Ziel)', 'Tagediff.', 'Effektivzins p. a.', 'Bewertung'],
        zeilen: [
          ['2 % / 10 / 30 Tage', '20', '36,7 %', 'sehr lohnend'],
          ['3 % / 10 / 30 Tage', '20', '55,7 %', 'sehr lohnend'],
          ['2 % / 14 / 30 Tage', '16', '45,9 %', 'sehr lohnend'],
          ['3 % / 14 / 30 Tage', '16', '69,6 %', 'sehr lohnend'],
          ['2 % / 10 / 14 Tage', '4', '183,7 %', 'extrem lohnend'],
          ['3 % / 10 / 60 Tage', '50', '22,3 %', 'lohnend'],
        ],
        fussnote: 'Effektiver Jahreszins nach der kaufmännischen Formel Skontosatz ÷ (100 − Skontosatz) × 360 ÷ Tagedifferenz × 100, Tagebasis 360. Zwei Muster sind erkennbar: Ein höherer Skontosatz steigert den Effektivzins, und eine kürzere Tagedifferenz (Zahlungsziel nah an der Skontofrist) steigert ihn noch stärker. Selbst die niedrigste Konstellation der Tabelle liegt mit gut 22 Prozent deutlich über jedem üblichen Kreditzins — Skonto lohnt sich praktisch immer. Die extreme Spitze von rund 184 Prozent zeigt, wie wertvoll ein Skonto wird, wenn Skontofrist und Zahlungsziel nur wenige Tage auseinanderliegen.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Skonto auf den Bruttobetrag',
        schritte: [
          { label: 'Rechnungsbetrag brutto (5.000 € + 19 % MwSt)', formel: '', ergebnis: '5.950 €' },
          { label: 'Skontosatz', formel: '', ergebnis: '2 %' },
          { label: 'Skontobetrag', formel: '5.950 € × 2 ÷ 100', ergebnis: '119 €' },
          { label: 'Zahlbetrag mit Skonto', formel: '5.950 € − 119 €', ergebnis: '5.831 €' },
        ],
        fazit: 'Auf welchen Betrag bezieht sich das Skonto — netto oder brutto? In der Praxis wird Skonto üblicherweise vom Bruttorechnungsbetrag (inklusive Mehrwertsteuer) gezogen. Dieser Rechner wendet den Skontosatz schlicht auf den eingegebenen Betrag an und hat kein separates Mehrwertsteuer-Feld — Sie tragen also den Betrag ein, von dem das Skonto berechnet werden soll, in der Regel den Bruttobetrag. Bei 5.950 Euro brutto und 2 Prozent ergibt das 119 Euro Skonto und 5.831 Euro Zahlbetrag. Buchhalterisch mindert der Skontoabzug nachträglich auch die abzuführende beziehungsweise abziehbare Umsatzsteuer; für die reine Frage „Was zahle ich?" genügt aber der Bruttobezug. Im Zweifel steht die maßgebliche Bezugsgröße in den Zahlungsbedingungen der Rechnung.',
      },
      {
        typ: 'text',
        titel: 'Skonto in der Praxis',
        html: `<p>Skonto ist vor allem im <strong>Geschäftsverkehr zwischen Unternehmen</strong> (B2B) verbreitet — bei Lieferanten, im Großhandel und im Handwerk. Viele Lieferanten räumen Stammkunden standardmäßig 2 bis 3 Prozent Skonto ein; im Baugewerbe sind Skontoklauseln in Verträgen und Schlussrechnungen üblich. Für Betriebe ist die konsequente Skonto-Nutzung ein echter Kostenhebel, weil sie sich über viele Rechnungen summiert.</p><p>Im Verhältnis zu Privatkunden (B2C) ist Skonto seltener, kommt aber vor — etwa bei Handwerkerrechnungen oder größeren Anschaffungen. Wichtig: Skonto gilt nur, wenn es <strong>vereinbart</strong> ist; einen gesetzlichen Anspruch gibt es nicht. Ob und in welcher Höhe Skonto gewährt wird, steht in den Zahlungsbedingungen (auf der Rechnung, im Angebot oder im Rahmenvertrag). Wer Skonto zieht, ohne dass es vereinbart ist, zahlt zu wenig und riskiert eine Nachforderung. Umgekehrt sollte man vereinbartes Skonto auch wirklich nutzen — es ist bares Geld, das sonst verfällt. Ein kurzer Blick auf die Zahlungsbedingungen jeder Eingangsrechnung lohnt sich daher fast immer. Manche Betriebe automatisieren das sogar und lassen ihre Buchhaltung Skontofristen überwachen, damit kein Abzug verfällt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Skonto richtig prüfen und ziehen',
        punkte: [
          'Die Zahlungsbedingungen prüfen: Ist Skonto vereinbart, mit welchem Satz und welcher Frist?',
          'Die Skontofrist im Kalender notieren — sie ist kürzer als das Zahlungsziel.',
          'Den Bezugsbetrag klären: Skonto wird in der Regel vom Bruttorechnungsbetrag gezogen.',
          'Rechtzeitig überweisen — entscheidend ist oft der Zahlungseingang, nicht der Absende-Tag.',
          'Den Skontobetrag korrekt vom Rechnungsbetrag abziehen und mit der Zahlung dokumentieren.',
          'Bei knapper Liquidität prüfen, ob sich Skonto auch mit Kreditfinanzierung lohnt (meist ja).',
          'In der Buchhaltung die Umsatzsteuer-Korrektur des Skontos beachten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Skonto schlägt fast jeden Kredit',
        text: 'Die wichtigste Faustregel: Solange der effektive Jahreszins des Skontos über Ihrem Kreditzins liegt, lohnt sich die Skonto-Nutzung — notfalls sogar mit kurzfristig geliehenem Geld. Schon ein gewöhnliches „2 Prozent in 10 Tagen, 30 Tage netto" entspricht rund 37 Prozent Jahreszins; das übertrifft jeden Kontokorrent- oder Ratenkredit deutlich. Wer mehrere Lieferantenrechnungen hat, sollte Skonto deshalb systematisch ziehen und die Skontofristen aktiv überwachen. Die einzige echte Ausnahme ist akute Zahlungsunfähigkeit. Über ein Jahr gerechnet bringt die konsequente Skonto-Nutzung in einem Betrieb mit vielen Eingangsrechnungen schnell eine vierstellige Ersparnis.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Konditionen variieren je Vertrag',
        text: 'Die hier gezeigten Konditionen (2 Prozent, 10 Tage Skontofrist, 30 Tage Ziel) sind verbreitete Richtwerte, aber kein allgemeingültiger Standard. Skontosatz, Skontofrist und Zahlungsziel werden zwischen den Vertragsparteien frei vereinbart und stehen in den jeweiligen Zahlungsbedingungen — maßgeblich ist immer Ihre konkrete Rechnung. Der berechnete effektive Jahreszins ist eine kaufmännische Vergleichsgröße auf Tagebasis 360, keine bankübliche Effektivzins-Angabe nach Preisangabenverordnung. Dieser Rechner ersetzt keine Steuer- oder Rechtsberatung; bei Fragen zur umsatzsteuerlichen Behandlung des Skontos oder zu vertraglichen Skontoklauseln hilft eine Steuerberatung oder eine Fachperson weiter.',
      },
    ],
    quellen: [
      { titel: 'Skonto- und Effektivzins-Methodik (kaufmännisches Rechnen)', hinweis: 'Skontobetrag = Rechnungsbetrag × Skontosatz ÷ 100; Zahlbetrag = Rechnungsbetrag − Skontobetrag; effektiver Jahreszins = Skontosatz ÷ (100 − Skontosatz) × 360 ÷ (Zahlungsziel − Skontofrist) × 100 (Tagebasis 360, kaufmännisches Jahr).' },
      { titel: 'IHK — Skonto und Zahlungsbedingungen im Geschäftsverkehr', url: 'https://www.ihk.de', hinweis: 'Grundlagen zu Skonto, Zahlungszielen und Effektivverzinsung.' },
    ],
  },
  {
    slug: 'uhrzeitrechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Uhrzeitrechner',
    beschreibung: 'Uhrzeiten berechnen: Zeitdifferenz, Stunden addieren/subtrahieren und Zeitzonen umrechnen.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Uhrzeitrechner — Zeitdifferenz & Zeitzonen',
    metaDescription: 'Uhrzeiten berechnen: Zeitdifferenz, Stunden addieren/subtrahieren und Zeitzonen umrechnen ✓ Dezimalstunden ✓ KI-Erklärung.',
    keywords: ['uhrzeitrechner', 'zeitdifferenz berechnen', 'stunden addieren', 'zeitzonen rechner', 'dezimalstunden', 'zeitverschiebung berechnen', 'mez est umrechnen'],
    icon: '🕐',
    beispiel: 'Von 08:30 bis 17:00 = 8 h 30 min = 8,50 Dezimalstunden. 12:00 MEZ + 2 h 30 min = 14:30. 12:00 MEZ entspricht 06:00 EST (New York).',
    faq: [
      {
        frage: 'Wie berechne ich die Zeitdifferenz zwischen zwei Uhrzeiten?',
        antwort: 'Rechnen Sie beide Uhrzeiten in Minuten um (Stunden × 60 + Minuten) und bilden Sie die Differenz. Beispiel: 17:00 − 08:30 → 1020 − 510 = 510 Minuten = 8 h 30 min. Bei Nachtschichten (Endzeit < Startzeit) wird die Zeit bis Mitternacht plus die Zeit nach Mitternacht addiert.',
      },
      {
        frage: 'Was sind Dezimalstunden?',
        antwort: 'Dezimalstunden sind Stunden mit Nachkommastelle statt Minutenformat. 30 Minuten = 0,50 Dezimalstunden, 45 Min = 0,75, 15 Min = 0,25. Die Umrechnung: Minuten ÷ 60. Achtung: 8:30 entspricht 8,50 Dezimalstunden — nicht 8,30! Für Lohnabrechnungen ist das Dezimalformat Standard.',
      },
      {
        frage: 'Wie viele Stunden Zeitverschiebung hat New York?',
        antwort: 'New York liegt in der Zeitzone EST (Eastern Standard Time, UTC−5). Zur deutschen MEZ (UTC+1) beträgt die Zeitverschiebung 6 Stunden — in Deutschland ist es also 6 Stunden später als in New York. In der Sommerzeit sind es meist ebenfalls 6 Stunden, weil beide Länder umstellen. Ausnahme sind die Wochen, in denen die USA schon (ab dem zweiten Sonntag im März) oder noch (bis zum ersten Sonntag im November) Sommerzeit haben, Europa aber nicht: Dann sind es 5 Stunden. Der Rechner berücksichtigt das über das Datum.', // W184: Ausnahmewochen ergänzt, Rechner rechnet jetzt datumsgenau
      },
      {
        frage: 'Was ist der Unterschied zwischen MEZ und MESZ?',
        antwort: 'MEZ (Mitteleuropäische Zeit) gilt von Ende Oktober bis Ende März und entspricht UTC+1. MESZ (Mitteleuropäische Sommerzeit) gilt von Ende März bis Ende Oktober und entspricht UTC+2. Beim Wechsel wird die Uhr um eine Stunde vor- bzw. zurückgestellt. Der Rechner erkennt am eingegebenen Datum automatisch, ob MEZ oder MESZ gilt.', // W184: vorher „arbeitet standardmäßig mit MEZ (UTC+1)“ (Rechner rechnete fest UTC+1)
      },
      {
        frage: 'Wie rechne ich Stunden und Minuten in Dezimal um?',
        antwort: 'Teilen Sie die Minuten durch 60 und addieren Sie den Wert zu den vollen Stunden: 2 h 15 min = 2 + 15/60 = 2,25 h. Umgekehrt: Multiplizieren Sie den Nachkommateil mit 60: 3,75 h = 3 h + 0,75 × 60 = 3 h 45 min. Unser Rechner zeigt beide Formate automatisch an.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Uhrzeitrechner: Differenz, Addition und Zeitzonen',
        html: `<p>Der <strong>Uhrzeitrechner</strong> löst drei alltägliche Aufgaben rund um die Zeit: Er berechnet die <strong>Differenz</strong> zwischen zwei Uhrzeiten, <strong>addiert oder subtrahiert</strong> Stunden und Minuten und rechnet zwischen <strong>Zeitzonen</strong> um. Alle drei Modi sind über Tabs erreichbar und liefern das Ergebnis sofort bei der Eingabe.</p><p>Hinter jeder Funktion steckt dieselbe Idee: Uhrzeiten werden in <strong>Minuten seit Mitternacht</strong> umgerechnet, verrechnet und wieder ins Stunden-Minuten-Format zurückgewandelt. So lassen sich Schichtzeiten, Flugdauern oder Meeting-Zeiten über Ländergrenzen hinweg sauber bestimmen.</p><p>Geht es dagegen um ganze <strong>Tage</strong> zwischen zwei Daten, ist der <a href="/alltag/tagerechner">Tagerechner</a> das richtige Werkzeug — der Uhrzeitrechner bleibt im Bereich von Stunden und Minuten innerhalb eines oder weniger Tage.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Zeitzonen und ihre UTC-Offsets',
        kopf: ['Stadt / Zone', 'UTC-Offset', 'Diff. zu Berlin*'],
        zeilen: [
          ['Berlin (MEZ)', 'UTC+1', '—'],
          ['London (GMT)', 'UTC+0', '−1 h'],
          ['New York (EST)', 'UTC−5', '−6 h'],
          ['Chicago (CST)', 'UTC−6', '−7 h'],
          ['Los Angeles (PST)', 'UTC−8', '−9 h'],
          ['Dubai (GST)', 'UTC+4', '+3 h'],
          ['Mumbai (IST)', 'UTC+5:30', '+4:30 h'],
          ['Peking (CST)', 'UTC+8', '+7 h'],
          ['Tokio (JST)', 'UTC+9', '+8 h'],
          ['Sydney (AEST)', 'UTC+10', '+9 h'],
        ],
        fussnote: '*Differenz zur Berliner Standardzeit (MEZ, UTC+1), ohne Sommerzeit. In der Sommerzeit verschieben sich viele Zonen um eine Stunde — und nicht jedes Land stellt um. Indien (IST) hat mit +5:30 sogar einen halbstündigen Versatz. Für eine Videokonferenz mit Sydney etwa liegt der Gesprächspartner neun Stunden voraus — was vormittags in Berlin bereits später Nachmittag in Australien ist.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Zeitdifferenz und Dezimalstunden',
        schritte: [
          { label: 'Startzeit in Minuten', formel: '8 × 60 + 30', ergebnis: '510 min' },
          { label: 'Endzeit in Minuten', formel: '17 × 60 + 0', ergebnis: '1.020 min' },
          { label: 'Differenz', formel: '1.020 − 510', ergebnis: '510 min' },
          { label: 'In Stunden:Minuten', formel: '510 ÷ 60', ergebnis: '8 h 30 min' },
          { label: 'In Dezimalstunden', formel: '510 ÷ 60', ergebnis: '8,50 h' },
        ],
        fazit: 'Eine Schicht von 08:30 bis 17:00 dauert 510 Minuten, also 8 Stunden 30 Minuten oder 8,50 Dezimalstunden. Wichtig: 8:30 sind NICHT 8,30 Dezimalstunden — 30 Minuten entsprechen 0,50 Stunden, weil eine Stunde 60 Minuten hat.',
      },
      {
        typ: 'text',
        titel: 'Dezimalstunden: warum 8:30 zu 8,50 wird',
        html: `<p>In der Arbeitswelt rechnet man Zeit selten im Format Stunden:Minuten, sondern in <strong>Dezimalstunden</strong>. Der Grund ist praktisch: Mit 8,50 Stunden lässt sich direkt multiplizieren, mit „8:30" nicht. Für Lohnabrechnung, Zeiterfassung und Projektabrechnung ist das Dezimalformat deshalb Standard.</p><p>Die Umrechnung ist einfach: <strong>Minuten ÷ 60</strong>. 30 Minuten sind 0,50 Stunden, 15 Minuten 0,25, 45 Minuten 0,75. Der klassische Stolperstein: 8:30 Uhr sind <strong>8,50</strong> Dezimalstunden, nicht 8,30 — denn 30 von 60 Minuten sind eine halbe Stunde.</p><p>Wer aus Dezimalstunden den Lohn ableiten will, multipliziert sie mit dem Stundensatz. Den passenden Brutto- oder Nettowert pro Stunde liefert der <a href="/finanzen/stundenlohn-rechner">Stundenlohn-Rechner</a> — zusammen ergibt das eine schnelle Verdienstrechnung.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Minuten in Dezimalstunden umrechnen',
        kopf: ['Minuten', 'Dezimalstunden', 'Merkhilfe'],
        zeilen: [
          ['15 min', '0,25 h', 'Viertelstunde'],
          ['20 min', '0,33 h', 'Drittelstunde'],
          ['30 min', '0,50 h', 'halbe Stunde'],
          ['40 min', '0,67 h', 'zwei Drittel'],
          ['45 min', '0,75 h', 'Dreiviertelstunde'],
          ['50 min', '0,83 h', 'fünf Sechstel'],
        ],
        fussnote: 'Dezimalstunden = Minuten ÷ 60. Sie sind in der Lohn- und Zeitabrechnung Standard, weil sich mit ihnen direkt multiplizieren lässt: 8,50 h × Stundenlohn ergibt sofort den Betrag. Der häufigste Fehler ist, das Minutenformat (8:30) versehentlich als Dezimalzahl (8,30) zu verwenden.',
      },
      {
        typ: 'text',
        titel: 'Stunden addieren und über Mitternacht rechnen',
        html: `<p>Im zweiten Modus addiert oder subtrahiert der Rechner Zeitdauern — und meistert dabei den <strong>Tageswechsel</strong>. Addiert man zu 22:00 Uhr vier Stunden, landet man bei 02:00 Uhr am Folgetag; der Rechner zeigt dann einen <strong>Tagesoffset von +1</strong> an. Ebenso bei Subtraktion über Mitternacht zurück: 03:00 − 5 h ergibt 22:00 am Vortag.</p><p>Technisch rechnet er alles in Minuten und normalisiert das Ergebnis in den Bereich 00:00–23:59. Überschreitet die Summe 1.440 Minuten (24 Stunden), wird der Überhang als zusätzlicher Tag ausgewiesen — bei Schichtplänen, Nachtdiensten und Flugzeiten unverzichtbar.</p><p>Bei der <strong>Zeitdifferenz</strong> über Mitternacht greift dieselbe Logik umgekehrt: Liegt die Endzeit vor der Startzeit (Nachtschicht 22:00–06:00), wird der Folgetag angenommen und die Zeit bis Mitternacht plus die Zeit danach addiert — hier 8 Stunden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 12:00 Berlin in New York',
        schritte: [
          { label: 'Ausgangszeit', formel: '12:00 in Berlin', ergebnis: 'MEZ (UTC+1)' },
          { label: 'Quell-Offset abziehen', formel: '12:00 − 1 h', ergebnis: '11:00 UTC' },
          { label: 'Ziel-Offset addieren', formel: '11:00 + (−5 h)', ergebnis: '06:00' },
          { label: 'Ergebnis', formel: 'New York EST', ergebnis: '06:00 EST' },
        ],
        fazit: 'Um 12:00 Uhr mittags in Berlin ist es in New York erst 06:00 Uhr morgens — sechs Stunden früher. Die Regel: erst den Offset der Quellzone abziehen (auf UTC normieren), dann den Offset der Zielzone addieren. Bei Sommerzeit ändern sich beide Offsets.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Sommerzeit verschiebt die Offsets',
        text: 'Die häufigste Falle bei Zeitzonen ist die Sommerzeit. Im Sommer verschieben sich viele Zonen um eine Stunde: Berlin wird zu MESZ (UTC+2), New York zu EDT (UTC−4). Weil Europa und die USA an leicht unterschiedlichen Terminen umstellen, kann die Differenz zwischen zwei Städten für ein bis zwei Wochen im Jahr sogar um eine Stunde abweichen. Nicht jedes Land kennt überhaupt eine Sommerzeit — Indien, China und Dubai stellen nie um. Der Rechner berücksichtigt all das automatisch für das eingegebene Datum.', // W184: vorher „Die im Rechner hinterlegten Offsets sind Standardzeit-Werte.“
      },
      {
        typ: 'text',
        titel: 'Zeitzonen, UTC und Sommerzeit (DST)',
        html: `<p>Alle Zeitzonen beziehen sich auf die <strong>Koordinierte Weltzeit (UTC)</strong>. Eine Zone wird als Offset angegeben: Berlin ist im Winter UTC+1, Tokio UTC+9. Beim Umrechnen normiert man die Quellzeit erst auf UTC (Quell-Offset abziehen) und addiert dann den Ziel-Offset.</p><p>Komplizierter wird es durch die <strong>Sommerzeit (DST)</strong>. In der EU gilt sie vom letzten Sonntag im März bis zum letzten Sonntag im Oktober; die Uhr springt dann eine Stunde vor. Dadurch verändert sich der Offset einer Zone je nach Jahreszeit — und damit auch die Differenz zwischen zwei Orten. Genau das ist ein häufiger Grund für verpasste internationale Termine.</p><p>Weil nicht alle Länder umstellen und die Termine variieren, rechnet der Rechner <strong>mit dem Datum</strong>: Er wendet die Umstellungsregeln jeder Zone aus der IANA-Zeitzonendatenbank an und wählt Sommer- oder Winterzeit automatisch. Wer bis zu einem festen Termin herunterzählen will, kombiniert ihn mit dem <a href="/alltag/countdown">Countdown-Rechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Woher die Zeitzonen kommen',
        html: `<p>Bis ins 19. Jahrhundert hatte jede Stadt ihre eigene <strong>Ortszeit</strong>, bestimmt vom Sonnenhöchststand. Das funktionierte, solange man langsam reiste — wurde aber mit der <strong>Eisenbahn</strong> zum Problem: Fahrpläne ließen sich kaum koordinieren, wenn jeder Bahnhof eine andere Uhr zeigte.</p><p>Die Lösung kam 1884 auf der <strong>Internationalen Meridiankonferenz</strong> in Washington: Die Erde wurde in 24 <strong>Zeitzonen</strong> zu je 15 Längengraden eingeteilt, ausgehend vom Nullmeridian in Greenwich. Daraus entstand die Greenwich Mean Time (GMT), Vorläufer der heutigen <strong>UTC</strong>.</p><p>Heute folgen die Zonengrenzen nicht mehr streng den Längengraden, sondern politischen Landesgrenzen — weshalb es krumme Offsets wie Indiens UTC+5:30 gibt. China nutzt trotz seiner Breite eine einzige Zeitzone. Die Logik der UTC-Offsets blieb aber erhalten.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Standardzeit und Sommerzeit im Vergleich',
        kopf: ['Zone', 'Standardzeit', 'Sommerzeit'],
        zeilen: [
          ['Berlin', 'UTC+1 (MEZ)', 'UTC+2 (MESZ)'],
          ['London', 'UTC+0 (GMT)', 'UTC+1 (BST)'],
          ['New York', 'UTC−5 (EST)', 'UTC−4 (EDT)'],
          ['Los Angeles', 'UTC−8 (PST)', 'UTC−7 (PDT)'],
          ['Dubai', 'UTC+4', 'UTC+4 (keine DST)'],
          ['Tokio', 'UTC+9', 'UTC+9 (keine DST)'],
        ],
        fussnote: 'EU- und US-Sommerzeit beginnen und enden an leicht unterschiedlichen Terminen, weshalb die Differenz zwischen Europa und Nordamerika zweimal im Jahr kurzzeitig um eine Stunde abweicht. Dubai, Tokio, Peking und Indien kennen keine Sommerzeit.',
      },
      {
        typ: 'vergleich',
        titel: 'Standardzeit oder Sommerzeit?',
        spalteA: 'Standardzeit',
        spalteB: 'Sommerzeit (DST)',
        zeilen: [
          { kriterium: 'Berlin', a: 'MEZ = UTC+1', b: 'MESZ = UTC+2' },
          { kriterium: 'Gültigkeit (EU)', a: 'Ende Okt – Ende März', b: 'Ende März – Ende Okt' },
          { kriterium: 'Umstellung', a: 'Uhr 1 h zurück', b: 'Uhr 1 h vor' },
          { kriterium: 'Weltweit', a: 'überall definiert', b: 'nicht in allen Ländern' },
          { kriterium: 'Effekt auf Differenz', a: 'fester Offset', b: 'Offset +1 h, variabel' },
        ],
      },
      {
        typ: 'text',
        titel: 'Typische Anwendungsfälle',
        html: `<p>Der Uhrzeitrechner begleitet viele Alltags- und Berufssituationen. Am häufigsten ist die <strong>Arbeitszeit</strong>: Wie viele Stunden waren es von 08:30 bis 17:00 abzüglich Pause? Das Ergebnis in Dezimalstunden lässt sich direkt in die Zeiterfassung übertragen.</p><p>International wird der <strong>Zeitzonen-Modus</strong> wichtig: Wann ist 15:00 Uhr Berlin in San Francisco, damit niemand mitten in der Nacht in einer Videokonferenz sitzt? Auch bei <strong>Reisen</strong> hilft die Umrechnung, den Jetlag abzuschätzen oder die Ankunftszeit in Ortszeit zu planen.</p><p>Selbst in der Küche ist der Additionsmodus nützlich: Wenn ein Braten drei Stunden gart und um 18:30 fertig sein soll, beantwortet die Rückrechnung, wann der Ofen anspringen muss. So wird aus Minutenrechnerei eine Sache von Sekunden.</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Fehler beim Zeitrechnen',
        html: `<p>Beim Rechnen mit Uhrzeiten passieren immer wieder dieselben Fehler. Der bekannteste ist die <strong>Dezimal-Falle</strong>: 8:30 als 8,30 Stunden zu lesen statt korrekt als 8,50. Schon bei wenigen Schichten summiert sich das in der Lohnabrechnung zu spürbaren Beträgen.</p><p>Zweitens der <strong>Mitternachts-Fehler</strong>: Bei einer Nachtschicht von 22:00 bis 06:00 einfach 6 − 22 zu rechnen, ergibt eine negative Zahl. Richtig ist, den Tageswechsel zu berücksichtigen — der Rechner tut das über die Über-Mitternacht-Option automatisch.</p><p>Drittens die <strong>Zeitzonen-Falle</strong>: die Sommerzeit zu vergessen oder anzunehmen, alle Länder stellten gleichzeitig um. Wer einen Termin mit New York oder London plant, prüft am besten beidseitig, welche Zeit gerade gilt — sonst landet das Meeting eine Stunde daneben.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Ein internationales Meeting planen',
        punkte: [
          'Eigene Zeitzone und die der Teilnehmer notieren (UTC-Offset)',
          'Prüfen, ob gerade Sommer- oder Winterzeit gilt — und das beidseitig',
          'Wunschzeit in UTC umrechnen, dann in jede Zielzone zurück',
          'Auf Datumssprung achten: Tokio ist der Berliner Zeit oft einen Kalendertag voraus',
          'Eine für alle erträgliche Uhrzeit wählen, keine Nacht-Slots',
          'Termin in der Einladung mit Zeitzone angeben (z. B. 15:00 MEZ)',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Zeit-Eckwerte auf einen Blick',
        werte: [
          { label: '1 Stunde', wert: '60 Minuten', hinweis: '0,50 h = 30 min' },
          { label: 'Dezimal-Umrechnung', wert: 'Minuten ÷ 60', hinweis: '8:30 = 8,50 h' },
          { label: 'MEZ', wert: 'UTC+1', hinweis: 'Sommer: MESZ UTC+2' },
          { label: 'EU-Sommerzeit', wert: 'März – Okt', hinweis: 'jeweils letzter Sonntag' },
          { label: 'Berlin – New York', wert: '6 Stunden', hinweis: 'Standardzeit' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Sommerzeit nach Datum — kritische Termine gegenprüfen',
        // W184: vorher „arbeitet mit den Standard-Offsets …; die Sommerzeit wird über ein separates Feld berücksichtigt“ (gab es nicht)
        text: 'Der Rechner wendet die Sommerzeitregeln der IANA-Zeitzonendatenbank auf das eingegebene Datum an. Weil Umstellungstermine zwischen Ländern variieren und sich politisch ändern können, sollten Sie bei kritischen internationalen Terminen die aktuelle Ortszeit gegenprüfen. Für die rechtsverbindliche Erfassung von Arbeitszeit gilt die Zeiterfassung des Arbeitgebers, nicht diese Überschlagsrechnung. Auch Sonderfälle wie die seltenen Halbstunden- oder Dreiviertelstunden-Zonen (etwa Nepal mit UTC+5:45) sind nicht alle hinterlegt. Die Ergebnisse dienen der Orientierung im Alltag.',
      },
    ],
    quellen: [
      { titel: 'Physikalisch-Technische Bundesanstalt (PTB) — gesetzliche Zeit in Deutschland (MEZ/MESZ)', hinweis: 'Zeitzonen, Sommer-/Winterzeit-Umstellung' },
      { titel: 'IANA Time Zone Database (tz database)', hinweis: 'Prinzip der UTC-Offsets und DST-Regeln je Zone' },
      { titel: 'EU-Richtlinie 2000/84/EG — Sommerzeitregelung', hinweis: 'Beginn letzter Sonntag März, Ende letzter Sonntag Oktober' },
    ],
  },
  {
    slug: 'hundejahre-rechner',
    letzteAktualisierung: '2026-06-18',
    titel: 'Hundejahre-Rechner',
    beschreibung: 'Hundejahre in Menschenjahre umrechnen — differenziert nach Größe und Rasse. Vergessen Sie die alte 1:7-Formel!',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Hundejahre-Rechner — Alter in Menschenjahren',
    metaDescription: 'Hundealter in Menschenjahre umrechnen ✓ Differenziert nach Größe und Rasse ✓ Wissenschaftliche Formel ✓ Mit Lebensphase und KI-Erklärung.',
    keywords: ['hundejahre rechner', 'hundealter menschenjahre', 'hundejahre umrechnen', 'wie alt ist mein hund', 'hundealter rasse', 'hunde lebenserwartung'],
    icon: '🐕',
    beispiel: 'Ein 5 Jahre alter Labrador (groß): 15 + 9 + 3 × 6 = 42 Menschenjahre. Ein 5 Jahre alter Chihuahua (klein): 15 + 9 + 3 × 4 = 36 Menschenjahre.',
    // W19-Goldstandard: hundejahre-rechner auf volle Tiefe (15 Bausteine, ~1.560 W), Leitformat
    // „tabelle" 4× dominant (Größen-Staffel, AVMA-Faustregel, Rassen, Lebensphasen). Fachlich:
    // „× 7"-Regel NUR als überholt; moderne Umrechnung nichtlinear + größenabhängig. Rechner-
    // Staffel gespiegelt (formel-Feld): Jahr 1 = 15, Jahr 2 = +9 (→24), ab Jahr 3 +4/+5/+6/+7
    // (klein/mittel/groß/Riese). Log-Formel 16×ln(Alter)+31 als 2. wiss. Ansatz zum Vergleich.
    // Beispiele lib-exakt (3 J klein = 28; 5 J groß = 42). Näherung, keine Tierarzt-Beratung.
    // erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum die „mal 7"-Regel falsch ist',
        html: `<p>„Ein Hundejahr sind sieben Menschenjahre" — diese Faustregel kennt fast jeder, und sie ist <strong>biologisch nicht haltbar</strong>. Sie unterstellt, dass Hunde gleichmäßig altern. Tatsächlich altern sie aber <strong>am Anfang viel schneller</strong> und später langsamer.</p><p>Schon mit einem Jahr ist ein Hund <strong>geschlechtsreif und fast ausgewachsen</strong> — eine Entwicklung, für die ein Mensch rund 15 Jahre braucht. Die „× 7"-Regel würde daraus nur 7 Jahre machen und damit ein Kleinkind beschreiben. Umgekehrt überschätzt sie das Alter mancher kleiner Hunde im hohen Alter.</p><p>Der zweite, oft übersehene Faktor ist die <strong>Größe</strong>: Kleine Hunde altern deutlich langsamer als große. Ein Chihuahua wird oft 15 Jahre alt, eine Dogge selten älter als 9. Eine seriöse Umrechnung muss deshalb <strong>nichtlinear</strong> sein und die Hundegröße berücksichtigen — genau das macht dieser Rechner.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Hundealter in Menschenjahren (nach Größe)',
        kopf: ['Hundealter', 'klein (< 10 kg)', 'mittel (10–25 kg)', 'groß (25–45 kg)'],
        zeilen: [
          ['1 Jahr', '15', '15', '15'],
          ['2 Jahre', '24', '24', '24'],
          ['3 Jahre', '28', '29', '30'],
          ['5 Jahre', '36', '39', '42'],
          ['8 Jahre', '48', '54', '60'],
          ['10 Jahre', '56', '64', '72'],
          ['12 Jahre', '64', '74', '84'],
        ],
        fussnote: 'Nach der gängigen größenabhängigen Staffel: Jahr 1 = 15, Jahr 2 = +9 (→ 24), ab Jahr 3 je nach Größe + 4 (klein) / + 5 (mittel) / + 6 (groß) Menschenjahre. Riesenrassen + 7. Alle Werte sind Näherungen.',
      },
      {
        typ: 'beispielrechnung',
        titel: '3-jähriger kleiner Hund (z. B. Dackel)',
        schritte: [
          { label: '1. Lebensjahr', formel: '= 15 Menschenjahre', ergebnis: '15' },
          { label: '2. Lebensjahr', formel: '+ 9', ergebnis: '24' },
          { label: '3. Lebensjahr (klein, + 4)', formel: '24 + 4', ergebnis: '28' },
        ],
        fazit: 'Ein 3 Jahre alter kleiner Hund entspricht rund 28 Menschenjahren — also einem jungen Erwachsenen in den besten Jahren. Nach der alten „× 7"-Regel wären es nur 21, was die schnelle Jugendentwicklung völlig unterschätzt.',
      },
      {
        typ: 'beispielrechnung',
        titel: '8-jähriger großer Hund (z. B. Labrador)',
        schritte: [
          { label: '1. + 2. Jahr', formel: '15 + 9', ergebnis: '24' },
          { label: 'Jahre 3 bis 8 (groß, je + 6)', formel: '6 × 6', ergebnis: '+ 36' },
          { label: 'Menschenalter gesamt', formel: '24 + 36', ergebnis: '60' },
        ],
        fazit: 'Ein 8 Jahre alter großer Hund entspricht rund 60 Menschenjahren — er ist also bereits ein Senior, obwohl er „erst" acht ist. Ein gleichaltriger kleiner Hund käme nur auf 48 Jahre (24 + 6 × 4). Dieselbe Zahl, je nach Größe ein ganz anderes Lebensalter.',
      },
      {
        typ: 'text',
        titel: 'Warum große Hunde schneller altern',
        html: `<p>Dass große Hunde früher altern als kleine, ist gut dokumentiert — und auf den ersten Blick paradox: In der Tierwelt leben größere Arten meist länger (man denke an Elefanten). Bei <strong>Hunden derselben Art</strong> ist es umgekehrt.</p><p>Der Hauptgrund ist das <strong>rasante Wachstum</strong>. Eine Dogge legt im ersten Jahr von wenigen Hundert Gramm auf über 70 kg zu, ein Chihuahua nur auf etwa 3 kg. Dieses extreme Tempo bedeutet, dass sich die Zellen großer Hunde sehr schnell teilen — was den <strong>Zellverschleiß</strong> beschleunigt und das Risiko für Tumore und altersbedingte Schäden erhöht.</p><p>Hinzu kommt die <strong>höhere Dauerbelastung</strong> von Herz, Gelenken und Organen, die eine große Körpermasse versorgen und tragen müssen. Forschende vermuten, dass große Hunde gewissermaßen „im Zeitraffer" leben. Für die Praxis heißt das: Ein großer Hund erreicht jede Lebensphase — bis hin zum Senior — deutlich früher als ein kleiner.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Die größenabhängige Faustregel im Überblick',
        kopf: ['Lebensabschnitt', 'Anrechnung', 'Hinweis'],
        zeilen: [
          ['1. Lebensjahr', '≈ 15 Menschenjahre', 'Welpe → Jugendlicher, sehr schnell'],
          ['2. Lebensjahr', '+ 9 (→ 24 gesamt)', 'Junghund → junger Erwachsener'],
          ['ab 3. Jahr, klein (< 10 kg)', '+ 4 pro Jahr', 'altern am langsamsten'],
          ['ab 3. Jahr, mittel (10–25 kg)', '+ 5 pro Jahr', '—'],
          ['ab 3. Jahr, groß (25–45 kg)', '+ 6 pro Jahr', '—'],
          ['ab 3. Jahr, Riese (> 45 kg)', '+ 7 pro Jahr', 'altern am schnellsten'],
        ],
        fussnote: 'Diese größenabhängige Staffel (an AVMA-Empfehlungen angelehnt) ersetzt die überholte „× 7"-Regel und liefert Näherungswerte.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Logarithmische Formel (Epigenetik, 2019)',
        schritte: [
          { label: 'Wissenschaftliche Formel', formel: 'Mensch ≈ 16 × ln(Hundealter) + 31', ergebnis: '—' },
          { label: 'Mittelgroßer Hund, 5 Jahre', formel: '16 × ln(5) + 31 = 16 × 1,61 + 31', ergebnis: '≈ 57' },
          { label: 'Zum Vergleich: Größen-Staffel', formel: 'mittel: 24 + 3 × 5', ergebnis: '39' },
        ],
        fazit: 'Die logarithmische Formel aus der Epigenetik-Forschung (2019, an Labradoren entwickelt) ergibt für einen 5-Jährigen rund 57 Menschenjahre — mehr als die Größen-Staffel (39). Beide sind Näherungen mit unterschiedlichem Ansatz; dieser Rechner nutzt die größenabhängige Staffel.',
      },
      {
        typ: 'vergleich',
        titel: 'Alte „× 7"-Regel vs. moderne Staffel',
        spalteA: 'Alte „× 7"-Regel',
        spalteB: 'Moderne Staffel (größenabhängig)',
        zeilen: [
          { kriterium: '1-jähriger Hund', a: '7 Menschenjahre', b: '15 Menschenjahre' },
          { kriterium: '5-jähriger kleiner Hund', a: '35 Jahre', b: '36 Jahre' },
          { kriterium: '5-jähriger großer Hund', a: '35 Jahre', b: '42 Jahre' },
          { kriterium: 'Berücksichtigt die Größe?', a: 'nein', b: 'ja' },
          { kriterium: 'Wissenschaftlich', a: 'überholt', b: 'aktueller Stand' },
        ],
      },
      {
        typ: 'text',
        titel: 'Lebenserwartung nach Rasse & Größe',
        html: `<p>Die <strong>Größe</strong> ist der wichtigste Einzelfaktor für die Lebenserwartung eines Hundes — wichtiger als die einzelne Rasse. Grob gilt: <strong>kleine Hunde 14–16 Jahre</strong>, mittlere 12–14, große 10–12 und Riesenrassen nur 7–10 Jahre.</p><p>Innerhalb dieser Spannen gibt es rassetypische Unterschiede und gesundheitliche Veranlagungen. Manche Rassen neigen zu Hüftproblemen, Herzerkrankungen oder bestimmten Tumoren, was die Lebenserwartung drückt; robuste Mischlinge sind im Schnitt oft langlebiger als stark überzüchtete Rassehunde.</p><p>Entscheidend ist am Ende aber weniger die Statistik als die <strong>Haltung</strong>: ausgewogenes Futter ohne Übergewicht, regelmäßige Bewegung, Zahn- und Vorsorgepflege sowie geistige Auslastung können das Leben spürbar verlängern. Übergewicht allein kostet einen Hund im Schnitt ein bis zwei Lebensjahre. Die Umrechnung in Menschenjahre bleibt dabei immer eine <strong>Näherung</strong> — der individuelle Hund kann deutlich abweichen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Typische Lebenserwartung nach Größe',
        werte: [
          { label: 'Klein (< 10 kg)', wert: '14–16 Jahre', hinweis: 'Chihuahua, Yorkie, Dackel' },
          { label: 'Mittel (10–25 kg)', wert: '12–14 Jahre', hinweis: 'Beagle, Mops, Cocker Spaniel' },
          { label: 'Groß (25–45 kg)', wert: '10–12 Jahre', hinweis: 'Labrador, Schäferhund, Boxer' },
          { label: 'Riese (> 45 kg)', wert: '7–10 Jahre', hinweis: 'Dogge, Bernhardiner' },
          { label: 'Ältester dok. Hund', wert: '29 Jahre', hinweis: '„Bluey", Australian Cattle Dog' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Größenklassen & Beispielrassen',
        kopf: ['Größenklasse', 'Beispielrassen', 'Lebenserwartung'],
        zeilen: [
          ['klein (< 10 kg)', 'Chihuahua, Dackel, Yorkshire Terrier', '14–16 Jahre'],
          ['mittel (10–25 kg)', 'Beagle, Cocker Spaniel, Border Collie', '12–14 Jahre'],
          ['groß (25–45 kg)', 'Labrador, Schäferhund, Boxer', '10–12 Jahre'],
          ['Riese (> 45 kg)', 'Dogge, Bernhardiner, Neufundländer', '7–10 Jahre'],
        ],
        fussnote: 'Die Größenklasse bestimmt sowohl die Alterungsgeschwindigkeit als auch die Lebenserwartung. Innerhalb einer Klasse gibt es rassetypische Abweichungen.',
      },
      {
        typ: 'tabelle',
        titel: 'Die Lebensphasen des Hundes',
        kopf: ['Phase', 'Hundealter', 'entspricht beim Menschen'],
        zeilen: [
          ['Welpe', '0–1 Jahr', 'Kindheit & Pubertät'],
          ['Junghund', '1–2 Jahre', 'Jugendlicher / junger Erwachsener'],
          ['Erwachsen', '2–6 Jahre', 'Blütezeit (~25–45)'],
          ['Reif', '6–10 Jahre', 'mittleres Alter, erste graue Haare'],
          ['Senior', 'ab ~7–10 Jahren', 'große Rassen früher'],
        ],
        fussnote: 'Die Übergänge verschieben sich mit der Größe — große Hunde erreichen jede Phase früher als kleine.',
      },
      {
        typ: 'text',
        titel: 'Welpenzeit: das erste Jahr im Zeitraffer',
        html: `<p>Kein Lebensabschnitt eines Hundes ist so dicht gepackt wie das <strong>erste Jahr</strong>. In nur zwölf Monaten durchläuft ein Welpe das, wofür ein Mensch rund 15 Jahre braucht — von der Geburt über die Kindheit bis in die Pubertät.</p><p>Die ersten Wochen sind besonders rasant: Ein Welpe öffnet die Augen erst nach etwa zehn bis vierzehn Tagen, lernt dann in wenigen Wochen Laufen, Spielen und soziale Regeln. Mit rund einem halben Jahr setzt die <strong>Geschlechtsreife</strong> ein, mit etwa einem Jahr ist der Hund körperlich weitgehend ausgewachsen — kleine Rassen früher, große später.</p><p>Diese Geschwindigkeit erklärt, warum die <strong>Prägephase</strong> in den ersten Monaten so wichtig ist: Was ein Welpe an Erfahrungen, Sozialkontakten und Training mitbekommt, prägt ihn fürs ganze Leben. Wer das Hundealter realistisch umrechnet, sieht sofort, dass ein „einjähriger" Hund eben kein Baby mehr ist, sondern bereits ein Teenager.</p>`,
      },
      {
        typ: 'text',
        titel: 'Hundealter & Pflege — was sich mit den Jahren ändert',
        html: `<p>Mit dem Alter ändern sich die Bedürfnisse eines Hundes spürbar — und zwar früher, als viele denken. Schon im <strong>reifen Alter</strong> (etwa ab der Lebensmitte) lässt die Aktivität nach, der Stoffwechsel verlangsamt sich, und das Gewicht muss stärker im Blick behalten werden, weil Übergewicht Gelenke und Organe zusätzlich belastet.</p><p>In der <strong>Senior-Phase</strong> kommen typische Alterserscheinungen dazu: steifere Gelenke (Arthrose), nachlassendes Gehör und Sehvermögen, empfindlichere Verdauung und häufiger Zahnprobleme. Angepasstes, leicht verdauliches <strong>Senior-Futter</strong>, weiche Liegeplätze, kürzere, dafür regelmäßige Spaziergänge und Zahnpflege helfen, die Lebensqualität zu erhalten.</p><p>Wichtig ist die <strong>Vorsorge</strong>: Ab der Senior-Phase gehört ein jährlicher Gesundheits-Check mit Blutbild zum Pflichtprogramm, um Nieren-, Leber- oder Herzprobleme früh zu erkennen. Wer das Alter seines Hundes realistisch einordnet — statt sich von der „× 7"-Regel täuschen zu lassen —, erkennt den Übergang in die Senior-Phase rechtzeitig und kann gegensteuern.</p>`,
      },
      {
        typ: 'text',
        titel: 'Mischlinge & Grenzfälle: welche Größenklasse zählt?',
        html: `<p>Die Umrechnung steht und fällt mit der <strong>Größenklasse</strong> — doch nicht jeder Hund lässt sich eindeutig einsortieren. Bei <strong>Mischlingen</strong> oder Hunden zwischen zwei Klassen orientiert man sich am besten am <strong>Gewicht</strong>: Es ist der zuverlässigere Maßstab als die bloße Schulterhöhe.</p><p>Faustregel: bis etwa 10 kg klein, 10–25 kg mittel, 25–45 kg groß, darüber Riese. Liegt ein Hund genau auf einer Grenze, kann man beide Nachbarklassen durchrechnen und bekommt eine realistische <strong>Spanne</strong> statt eines scheingenauen Werts.</p><p>Wichtig ist außerdem das <strong>Idealgewicht</strong>, nicht das aktuelle: Ein übergewichtiger mittelgroßer Hund bleibt für die Umrechnung ein mittelgroßer Hund — das Übergewicht verkürzt zwar die Lebenserwartung, ändert aber nicht die Größenklasse. Wer unsicher ist, fragt in der Tierarztpraxis nach der Einordnung; dort lässt sich auch klären, welche Lebenserwartung für die konkrete Rasse oder Mischung realistisch ist.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Das Alter des Hundes richtig einschätzen',
        punkte: [
          'Größenklasse bestimmen (klein < 10 kg, mittel 10–25, groß 25–45, Riese > 45 kg).',
          'Größenabhängige Staffel statt der überholten „× 7"-Regel verwenden.',
          'Die ersten zwei Jahre extra zählen (15 + 9 = 24 Menschenjahre).',
          'Ab Jahr 3 je nach Größe + 4 bis + 7 Menschenjahre pro Hundejahr.',
          'Lebensphase einordnen (Welpe / Junghund / erwachsen / reif / senior).',
          'Bei großen Rassen die Senior-Phase früher ansetzen.',
          'Die Umrechnung als Orientierung verstehen — Rasse und Gesundheit variieren.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Senior-Vorsorge ab etwa 7 Jahren (große Rassen früher)',
        text: 'Sobald ein Hund in die Senior-Phase kommt, lohnt sich ein jährlicher Gesundheits-Check beim Tierarzt — inklusive Blutbild, um Nieren-, Leber- oder Herzprobleme früh zu erkennen. Bei kleinen Hunden beginnt diese Phase etwa mit 10–12 Jahren, bei mittelgroßen ab 8–10, bei großen schon ab 7–8 und bei Riesenrassen bereits mit 5–6 Jahren. Achten Sie früh auf Anzeichen wie nachlassende Aktivität, steifere Gelenke, Gewichtsveränderungen oder trüber werdende Augen. Angepasstes Futter, weiche Liegeplätze und ruhigere, dafür regelmäßige Bewegung tun älteren Hunden gut.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Die Umrechnung ist eine Näherung',
        text: 'Jede Umrechnung von Hunde- in Menschenjahre ist eine Näherung, kein exakter Wert. Selbst die modernen, größenabhängigen Formeln bilden nur den Durchschnitt ab — der einzelne Hund kann je nach Rasse, Veranlagung, Ernährung und Gesundheitszustand deutlich abweichen. Auch die wissenschaftlichen Modelle (Größen-Staffel und logarithmische Epigenetik-Formel) kommen zu unterschiedlichen Werten. Nutzen Sie das Ergebnis als unterhaltsame Orientierung und als Anlass, das Alter Ihres Hundes bewusst wahrzunehmen — für gesundheitliche Fragen bleibt die Tierärztin die richtige Ansprechpartnerin.',
      },
    ],
    faq: [
      {
        frage: 'Stimmt die alte Formel 1 Hundejahr = 7 Menschenjahre nicht mehr?',
        antwort: 'Nein, diese Faustformel ist veraltet und wissenschaftlich nicht haltbar. Hunde altern im ersten Lebensjahr viel schneller (entspricht ca. 15 Menschenjahren), im zweiten immer noch schneller (+9), danach langsamer (+4 bis +7 je nach Größe). Außerdem altern kleine Hunde deutlich langsamer als große — unsere Formel berücksichtigt beide Faktoren.',
      },
      {
        frage: 'Wie alt wird ein Hund durchschnittlich?',
        antwort: 'Die Lebenserwartung hängt stark von der Größe ab: Kleine Hunde (unter 10 kg) werden 14–16 Jahre alt, mittelgroße 12–14, große 10–12 und Riesenrassen wie die Dogge nur 7–10 Jahre. Individuelle Faktoren wie Ernährung, Bewegung, Veranlagung und tierärztliche Versorgung spielen eine große Rolle.',
      },
      {
        frage: 'Warum altern große Hunde schneller?',
        antwort: 'Große Hunde wachsen in ihrem ersten Jahr enorm schnell — ein Welpe einer Dogge kann in 12 Monaten auf über 70 kg kommen. Dieses schnelle Wachstum führt zu höherem Zellverschleiß und belastet Gelenke, Herz und innere Organe stärker. Kleine Hunde wachsen moderater und haben dadurch eine biologische Reserve für ein längeres Leben.',
      },
      {
        frage: 'Ab wann gilt ein Hund als Senior?',
        antwort: 'Das hängt von der Größe ab: Kleine Hunde gelten ab etwa 10–12 Jahren als Senior, mittelgroße ab 8–10, große ab 7–8 und Riesenrassen bereits ab 5–6 Jahren. Als Faustregel: Wenn ein Hund etwa 70 % seiner durchschnittlichen Lebenserwartung erreicht hat, ist er in der Senior-Phase angelangt und sollte häufiger zum Tierarzt.',
      },
      {
        frage: 'Wie kann ich das Leben meines Hundes verlängern?',
        antwort: 'Die wichtigsten Faktoren sind: ausgewogene, hochwertige Ernährung (nicht überfüttern — Übergewicht verkürzt das Leben um 1–2 Jahre!), regelmäßige Bewegung angepasst an Größe und Alter, jährliche Vorsorge-Checks beim Tierarzt, Zahnpflege, Impfschutz und geistige Auslastung. Kastration verlängert nachweislich die Lebenserwartung bei vielen Rassen.',
      },
    ],
    quellen: [
      { titel: 'Hundealter-Umrechnung — moderne Methodik', hinweis: 'Größenabhängige Staffel (Jahr 1 = 15, Jahr 2 = +9, ab Jahr 3 +4 bis +7 je Größe; an AVMA-Empfehlungen angelehnt) bzw. logarithmische Formel (16 × ln(Alter) + 31, 2019). Die „mal 7"-Regel gilt als überholt; alle Werte sind Näherungen.' },
    ],
  },
  {
    slug: 'dm-euro-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'DM-Euro-Rechner',
    beschreibung: 'D-Mark und andere Altwährungen der Eurozone zum unwiderruflich festgelegten Kurs umrechnen — 21 Währungen, amtliche Rundungsregeln.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'DM in Euro umrechnen — amtlicher Kurs 1,95583',
    metaDescription: 'D-Mark kostenlos in Euro umrechnen zum unwiderruflich festgelegten Kurs 1 € = 1,95583 DM — plus 20 weitere Altwährungen der Eurozone.',
    keywords: ['dm in euro umrechnen', 'dm euro rechner', 'd-mark in euro', 'umrechnungskurs dm euro', 'schilling in euro', 'altwährung umrechnen', '1,95583'],
    icon: '💶',
    beispiel: 'Beispiel: 100 DM ÷ 1,95583 = 51,1292… € → 51,13 €. Umgekehrt: 50 € × 1,95583 = 97,79 DM.',
    faq: [
      {
        frage: 'Wie rechne ich D-Mark in Euro um?',
        antwort: 'Man teilt den D-Mark-Betrag durch 1,95583. 100 DM ergeben also 100 ÷ 1,95583 = 51,13 €. Der Kurs ist unwiderruflich festgelegt und ändert sich nicht — das Ergebnis ist damit exakt, nicht nur ungefähr.',
      },
      {
        // W185: vorher „Wer durch zwei teilt, liegt rund 2,3 Prozent zu niedrig“ — 1,95583 ÷ 2 = 0,97792, also 2,21 %.
        // Die 2,3 % der Bundesbank (Monatsbericht 01/2004) betreffen die Gegenrichtung (Euro-Preis × 2 = +2,26 %).
        frage: 'Stimmt die Faustregel „D-Mark durch zwei"?',
        antwort: 'Nur ungefähr, und sie führt systematisch in die Irre. Der echte Kurs ist 1,95583, nicht 2,0. Wer durch zwei teilt, liegt rund 2,2 Prozent zu niedrig; wer umgekehrt einen Euro-Preis verdoppelt, um ihn „in Mark" zu prüfen, kommt rund 2,26 Prozent zu hoch heraus. Diesen zweiten Fehler hat die Deutsche Bundesbank benannt und mit rund 2,3 Prozent beziffert.',
      },
      {
        frage: 'Kann ich D-Mark heute noch umtauschen?',
        antwort: 'Ja. Die Deutsche Bundesbank tauscht D-Mark zeitlich unbefristet, betraglich unbegrenzt und gebührenfrei in Euro um — in ihren Filialen oder per Post über die Filiale Mainz. Normale Banken sind dazu nicht verpflichtet. Zum 31. Dezember 2025 waren noch rund 12,13 Milliarden D-Mark nicht zurückgegeben.',
      },
      {
        frage: 'Warum hat der Kurs sechs Stellen und trotzdem nur fünf Nachkommastellen?',
        antwort: 'Die Verordnung verlangt sechs signifikante Stellen, nicht sechs Nachkommastellen. Bei 1,95583 sind die Ziffern 1-9-5-5-8-3 die sechs signifikanten Stellen. Bei der italienischen Lira (1 € = 1936,27) gibt es deshalb sogar nur zwei Nachkommastellen, weil die sechs Ziffern schon vor dem Komma liegen.',
      },
      {
        frage: 'Rechnet der Rechner auch Schilling, Franc oder Lira um?',
        antwort: 'Ja. Neben der D-Mark kennt er 20 weitere unwiderruflich festgelegte Altwährungen der Eurozone — vom österreichischen Schilling über den französischen Franc und die italienische Lira bis zur kroatischen Kuna. Für Umrechnungen zwischen zwei Altwährungen läuft der Weg vorschriftsgemäß über den Euro.',
      },
      {
        frage: 'Warum hat Bulgarien denselben Kurs wie die D-Mark?',
        antwort: 'Bulgarien ist zum 1. Januar 2026 der Eurozone beigetreten. Der bulgarische Lew war seit den 1990er-Jahren fest an die D-Mark gekoppelt, weshalb sein Euro-Kurs mit 1,95583 exakt dem der alten D-Mark entspricht. Die Zahl 1,95583 ist damit seit 2026 wieder ein gültiger Umrechnungskurs.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Ein Kurs, den eine Verordnung festschreibt',
        html: `<p>Der <strong>DM-Euro-Rechner</strong> rechnet Beträge zwischen der <strong>D-Mark</strong> und dem Euro um — und zwar nicht zu einem tagesaktuellen Wechselkurs, sondern zu dem Kurs, den die Europäische Union ein für alle Mal festgeschrieben hat: <strong>1 Euro = 1,95583 D-Mark</strong>. Rechtsgrundlage ist die Verordnung (EG) Nr. 2866/98 des Rates vom 31. Dezember 1998, in Kraft seit dem 1. Januar 1999. Der Kurs ist dort ausdrücklich <strong>unwiderruflich</strong> — er schwankt nicht, er wird nicht angepasst, er gilt heute noch.</p><p>Woher die krumme Zahl kommt, ist selbst Teil der Geschichte: Sie war kein politisch ausgehandelter Wert. Nach dem damaligen EG-Vertrag durfte die Festlegung den Außenwert der europäischen Rechnungseinheit ECU nicht verändern. Deshalb wurden schlicht die ECU-Kurse übernommen, die die Kommission am 31. Dezember 1998 nach dem üblichen Verfahren für die täglichen amtlichen ECU-Kurse berechnet hatte. Aus einer ECU wurde exakt ein Euro — und aus dem damaligen ECU-Kurs der D-Mark die Zahl 1,95583.</p><p>Dieselbe Verordnung legte die Kurse aller damaligen Gründungswährungen fest. Wer alte Reisekassen mit Schilling, Franc, Lira oder Peseta findet, kann sie deshalb genauso exakt umrechnen wie D-Mark.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Die 21 unwiderruflich festgelegten Kurse',
        kopf: ['Währung', 'Code', '1 € =', 'Euro seit'],
        zeilen: [
          ['Deutsche Mark', 'DEM', '1,95583', '1999'],
          ['Österreichischer Schilling', 'ATS', '13,7603', '1999'],
          ['Belgischer Franc', 'BEF', '40,3399', '1999'],
          ['Spanische Peseta', 'ESP', '166,386', '1999'],
          ['Finnmark', 'FIM', '5,94573', '1999'],
          ['Französischer Franc', 'FRF', '6,55957', '1999'],
          ['Irisches Pfund', 'IEP', '0,787564', '1999'],
          ['Italienische Lira', 'ITL', '1936,27', '1999'],
          ['Luxemburgischer Franc', 'LUF', '40,3399', '1999'],
          ['Niederländischer Gulden', 'NLG', '2,20371', '1999'],
          ['Portugiesischer Escudo', 'PTE', '200,482', '1999'],
          ['Griechische Drachme', 'GRD', '340,750', '2001'],
          ['Slowenischer Tolar', 'SIT', '239,640', '2007'],
          ['Zypern-Pfund', 'CYP', '0,585274', '2008'],
          ['Maltesische Lira', 'MTL', '0,429300', '2008'],
          ['Slowakische Krone', 'SKK', '30,1260', '2009'],
          ['Estnische Krone', 'EEK', '15,6466', '2011'],
          ['Lettischer Lats', 'LVL', '0,702804', '2014'],
          ['Litauischer Litas', 'LTL', '3,45280', '2015'],
          ['Kroatische Kuna', 'HRK', '7,53450', '2023'],
          ['Bulgarischer Lew', 'BGN', '1,95583', '2026'],
        ],
        fussnote: 'Alle Kurse per EU-Verordnung unwiderruflich festgelegt (Gründungskurse: VO (EG) Nr. 2866/98; spätere Beitritte per Änderungsverordnung). Der bulgarische Lew war an die D-Mark gekoppelt und hat deshalb denselben Kurs.',
      },
      {
        typ: 'text',
        titel: 'Sechs signifikante Stellen — nicht sechs Nachkommastellen',
        html: `<p>Die Verordnung (EG) Nr. 1103/97 schreibt vor, dass jeder Umrechnungskurs mit <strong>sechs signifikanten Stellen</strong> festzulegen ist. Ein Erwägungsgrund definiert das genau: gezählt wird ab der ersten von links, die keine Null ist — von dort an sechs Ziffern.</p><p>Bei 1,95583 sind das die Ziffern 1-9-5-5-8-3: sechs signifikante Stellen, aber nur fünf Nachkommastellen. Die verbreitete Formulierung „auf sechs Nachkommastellen gerundet" ist also falsch. Dass die Regel wirklich signifikante Stellen meint, zeigen die anderen Kurse: Die italienische Lira steht bei 1 € = 1936,27 — sechs Ziffern, aber nur zwei Nachkommastellen, weil vier schon vor dem Komma liegen. Die Finnmark dagegen lautet 5,94573, das irische Pfund sogar 0,787564 mit sechs Nachkommastellen.</p><p>Für die Praxis heißt das: Der Kurs wird in voller Länge verwendet — nie auf „ungefähr 1,96" oder „rund 2" verkürzt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Das Rundungsverbot der EU-Verordnung',
        html: `<p>Kaum bekannt, aber der eigentliche Kern der Regelung: Die Verordnung (EG) Nr. 1103/97 schreibt einer ganzen Volkswirtschaft vor, <strong>wie</strong> zu runden ist. Vier Regeln aus Artikel 4 und 5:</p><p><strong>Der Kurs wird nicht gerundet oder gekürzt</strong> (Art. 4 Abs. 2). Er geht immer in voller Länge in die Rechnung ein.</p><p><strong>Kein inverser Kurs</strong> (Art. 4 Abs. 3): Man darf nicht mit einem abgeleiteten Kehrwert wie 0,511292 multiplizieren, sondern muss durch 1,95583 <strong>teilen</strong>. Der Grund: Ein gerundeter Kehrwert würde gerade bei hohen Beträgen zu spürbaren Ungenauigkeiten führen.</p><p><strong>Der Dreiecksweg</strong> (Art. 4 Abs. 4): Ein Betrag zwischen zwei nationalen Währungen wird zuerst in Euro umgerechnet und erst dann weiter — das Zwischenergebnis in Euro darf nicht vorzeitig gerundet werden. Eine Peseta-Summe in Lira musste also über den Euro laufen.</p><p><strong>Kaufmännische Cent-Rundung</strong> (Art. 5): Der zu zahlende Betrag wird am Ende auf den nächstliegenden Cent gerundet; liegt er genau in der Mitte, wird aufgerundet. Dieser Rechner bildet genau diese Kette ab.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 100 D-Mark in Euro',
        schritte: [
          { label: 'Ausgangsbetrag', formel: '100 DM', ergebnis: '100 DM' },
          { label: 'Amtlicher Kurs', formel: '1 € = 1,95583 DM', ergebnis: 'unwiderruflich' },
          { label: 'Division durch den Kurs', formel: '100 ÷ 1,95583', ergebnis: '51,1292… €' },
          { label: 'Rundung auf den Cent', formel: 'Art. 5 VO 1103/97', ergebnis: '51,13 €' },
        ],
        fazit: 'Aus 100 D-Mark werden exakt 51,13 Euro. Zum Vergleich: Die beliebte Faustregel „durch zwei" ergäbe 50,00 € — also 1,13 € zu wenig.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 1.000 Schilling in D-Mark (Dreiecksweg)',
        schritte: [
          { label: 'Ausgangsbetrag', formel: '1.000 ATS', ergebnis: '1.000 ATS' },
          { label: 'Schritt 1: Schilling → Euro', formel: '1.000 ÷ 13,7603', ergebnis: '72,672… €' },
          { label: 'Zwischenergebnis nicht runden', formel: 'Art. 4 Abs. 4', ergebnis: 'voller Wert' },
          { label: 'Schritt 2: Euro → D-Mark', formel: '72,672… × 1,95583', ergebnis: '142,15 DM' },
        ],
        fazit: 'Zwischen zwei Altwährungen führt der vorgeschriebene Weg immer über den Euro. Das Euro-Zwischenergebnis bleibt dabei ungerundet — nur der Endbetrag wird auf den Cent gerundet.',
      },
      {
        typ: 'text',
        titel: 'Der Verdopplungs-Fehler im Kopf',
        html: `<p>Weil 1,95583 so nah an 2 liegt, hat sich über Jahre die Faustregel „mal zwei" beziehungsweise „durch zwei" eingebürgert. Bequem — aber sie liegt systematisch daneben, und zwar immer in dieselbe Richtung.</p><p>Die Deutsche Bundesbank hat den Effekt im Monatsbericht Januar 2004 selbst benannt und beziffert: Die vielfach nach der Faustregel 1:2 vorgenommene Umrechnung der Euro-Preise in D-Mark ergibt angesichts des tatsächlichen Kurses von 1,95583 einen <strong>um 2,3 Prozent überhöhten Wert</strong> — und wirkt sich damit zu Ungunsten des Euro aus.</p><p>Umgekehrt gerechnet: Wer einen Euro-Preis im Kopf <strong>verdoppelt</strong>, um ihn „in Mark" zu prüfen, kommt rund 2,26 Prozent zu hoch heraus (2 ÷ 1,95583 = 1,0226). Fünf Euro sind eben 9,78 D-Mark, nicht 10. Jede solche Kopfrechnung ließ den Euro-Preis ein Stück teurer erscheinen, als er war — bei jedem einzelnen Einkauf, über Jahre hinweg. Genau deshalb rechnet dieser Rechner mit dem vollen Kurs und nicht mit der Faustregel.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kopfrechnung „durch zwei" gegen den echten Kurs',
        kopf: ['D-Mark', 'Korrekt (÷ 1,95583)', 'Faustregel (÷ 2)'],
        zeilen: [
          ['5 DM', '2,56 €', '2,50 €'],
          ['10 DM', '5,11 €', '5,00 €'],
          ['19,99 DM', '10,22 €', '9,99 €'],
          ['100 DM', '51,13 €', '50,00 €'],
          ['1.000 DM', '511,29 €', '500,00 €'],
        ],
        // W185: vorher „um rund 2,3 Prozent“ — Halbieren ergibt 2,21 % zu wenig (z. B. 50,00 statt 51,13 €).
        fussnote: 'Die Faustregel unterschätzt den Euro-Wert durchgängig um rund 2,2 Prozent. Je höher der Betrag, desto größer der absolute Unterschied.',
      },
      {
        typ: 'text',
        titel: 'Das Ende als Zahlungsmittel — Gesetz gegen Kulanz',
        html: `<p>Fast alle erinnern den Abschied der D-Mark falsch. Populär ist der 28. Februar 2002 als „letzter Tag der D-Mark". Ein Gesetz war das nicht.</p><p>Maßgeblich ist das Gesetz über die Beendigung der Zahlungsmitteleigenschaft (Artikel 1 des Gesetzes vom 16. Dezember 1999, BGBl. I S. 2402). Danach verloren die D-Mark-Banknoten und -Münzen ihre Eigenschaft als gesetzliches Zahlungsmittel bereits <strong>mit Ablauf des 31. Dezember 2001</strong>. Dasselbe Gesetz verpflichtet die Bundesbank, ab dem 1. Januar 2002 zum festen Kurs umzutauschen.</p><p>Der 28. Februar 2002 war dagegen nur eine <strong>freiwillige Selbstverpflichtung</strong> von Handel, Banken und Automatenwirtschaft — die sogenannte modifizierte Stichtagsregelung. In Januar und Februar 2002 nahmen viele Geschäfte D-Mark noch an; bezahlt werden konnte in Mark, das Wechselgeld gab es aber nur in Euro. Verpflichtet war dazu niemand.</p><p>Die EU-Verordnung Nr. 974/98 hätte sogar einen Parallelumlauf von bis zu sechs Monaten erlaubt. Deutschland nutzte diesen Spielraum bewusst nicht, um Handel und Banken die Doppelbelastung zu ersparen — in den meisten Geschäften wurde schon Ende Januar 2002 fast nur noch in Euro gezahlt.</p>`,
      },
      {
        typ: 'text',
        titel: 'D-Mark umtauschen — unbefristet, bis heute',
        html: `<p>Anders als in fast allen anderen Ländern der Eurozone kann man D-Mark <strong>bis heute</strong> umtauschen. Die Deutsche Bundesbank nimmt sie <strong>zeitlich unbefristet, betraglich unbegrenzt und gebührenfrei</strong> an — in ihren Filialen oder per Post über die Filiale Mainz. Normale Geschäftsbanken sind dazu nicht verpflichtet.</p><p>Wie viel noch draußen ist, überrascht: Zum 31. Dezember 2025 waren rund <strong>12,13 Milliarden D-Mark</strong> nicht zurückgegeben — etwa 5,61 Milliarden in Scheinen und 6,52 Milliarden in Münzen, zusammen ein Gegenwert von rund 6,2 Milliarden Euro. Ein Teil davon ist verloren, ein Teil vergessen, ein Teil wird bewusst als Erinnerungsstück behalten. Der jährliche Rücklauf ist klein und stetig: Allein 2025 wurden noch rund 53 Millionen D-Mark umgetauscht, ein Gegenwert von gut 27 Millionen Euro.</p><p>Damit ist Deutschland die Ausnahme, nicht die Regel. Frankreich tauschte Scheine nur bis Februar 2012 um, Italien bis Dezember 2011, Spanien bis Juni 2021, Portugal bis Februar 2022. Unbefristet umtauschbar sind nur die Währungen weniger Länder, darunter Deutschland, Österreich und Irland. Eine schöne Fußnote der Geldgeschichte: Seit dem Beitritt Bulgariens zum 1. Januar 2026 ist die Zahl 1,95583 wieder ein gültiger Umrechnungskurs — für den Lew, der einst fest an die D-Mark gekoppelt war.</p>`,
      },
      {
        typ: 'text',
        titel: 'Alte Preise einordnen — Kurs ist nicht Kaufkraft',
        html: `<p>Ein häufiger Denkfehler: Der feste Kurs sagt, wie viele Euro ein D-Mark-Betrag <strong>nominal</strong> wert ist — nicht, was er heute noch <strong>kaufen</strong> kann. 100 D-Mark aus dem Jahr 1990 sind rechnerisch 51,13 Euro. Was diese 51,13 Euro heute im Supermarkt bewirken, ist eine ganz andere Frage.</p><p>Für den reinen Umtausch alter Scheine, für alte Rechnungen, Sparbücher oder Kaufbelege ist der feste Kurs genau das Richtige — er ist unwiderruflich und exakt. Wer dagegen wissen will, wie teuer ein alter Mark-Preis im Vergleich zu heute war, braucht zusätzlich die Preisentwicklung über die Jahre. Dafür ist der <a href="/finanzen/inflationsrechner">Inflationsrechner</a> das passende Werkzeug: Er rechnet die Kaufkraft zwischen zwei Jahren um, während dieser Rechner den amtlichen Währungskurs abbildet.</p><p>Kurz gesagt beantwortet dieser Rechner die Frage, wie viele Euro ein D-Mark-Betrag ist. Der Inflationsrechner beantwortet, wie viel das nach Kaufkraft wert ist. Beide Fragen sind berechtigt — und werden oft verwechselt.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Nicht alles alte Geld ist umtauschbar',
        text: 'Bargeld der DDR und der früheren sowjetischen Besatzungszone tauscht die Bundesbank nicht um — es hat keinen Umtauschwert. Der unwiderrufliche Kurs und die unbefristete Umtauschmöglichkeit gelten ausschließlich für die D-Mark der Bundesrepublik und die übrigen früheren Euro-Landeswährungen.',
      },
      {
        typ: 'checkliste',
        titel: 'Beim Umtausch beachten',
        punkte: [
          // W185: vorher „rund 2,3 Prozent daneben“ (das ist die Gegenrichtung Euro × 2); Halbieren: 2,2 % zu niedrig.
          'D-Mark-Betrag durch 1,95583 teilen — nicht durch 2. Die Faustregel liegt rund 2,2 Prozent zu niedrig.',
          'Umtausch nur bei der Deutschen Bundesbank (Filiale oder Post über Mainz), gebührenfrei und ohne Frist.',
          'Scheine und Münzen werden beide angenommen; auch alte, längst eingezogene Serien.',
          'DDR-Mark und Bargeld der sowjetischen Besatzungszone sind vom Umtausch ausgeschlossen.',
          'Für Schilling, Franc, Lira, Peseta und die übrigen Altwährungen gelten eigene, ebenfalls feste Kurse (siehe Tabelle oben).',
        ],
      },
    ],
    quellen: [
      { titel: 'Verordnung (EG) Nr. 1103/97 des Rates v. 17.06.1997', url: 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:31997R1103', hinweis: 'Umrechnungs- und Rundungsregeln (Art. 4 und 5): sechs signifikante Stellen, kein inverser Kurs, Dreiecksweg über den Euro, kaufmännische Cent-Rundung.' },
      { titel: 'Verordnung (EG) Nr. 2866/98 des Rates v. 31.12.1998', url: 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:31998R2866', hinweis: 'Legt die unwiderruflichen Umrechnungskurse der Gründungswährungen fest, darunter 1 € = 1,95583 DM.' },
      { titel: 'Deutsche Bundesbank — Monatsbericht Januar 2004, „Der Euro und die Preise"', hinweis: 'Benennt und beziffert den Kopfrechen-Fehler der Faustregel 1:2 mit rund 2,3 Prozent zu Ungunsten des Euro.' },
      { titel: 'Deutsche Bundesbank — FAQ zu DM-Banknoten; Umtauschzahlen zum 31.12.2025', hinweis: 'Unbefristeter, gebührenfreier Umtausch; rund 12,13 Mrd. DM noch nicht zurückgegeben. DDR-Bargeld nicht umtauschbar.' },
      { titel: 'Gesetz über die Beendigung der Zahlungsmitteleigenschaft (DMBeEndG), Art. 1 des Gesetzes v. 16.12.1999, BGBl. I S. 2402', hinweis: 'D-Mark verlor die Eigenschaft als gesetzliches Zahlungsmittel mit Ablauf des 31.12.2001; der 28.02.2002 war nur eine freiwillige Selbstverpflichtung des Handels.' },
    ],
  },
  {
    slug: 'waehrungsrechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Währungsrechner',
    // W187: vorher 29 Währungen (inkl. BGN und RUB) mit Kursen vom 27.06.2026 (Samstag, kein EZB-Fixing)
    beschreibung: 'Beträge zwischen 27 Währungen umrechnen — mit statischen EZB-Referenzkursen vom 19.10.2026.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Währungsrechner — 27 Währungen weltweit',
    metaDescription: 'Währungsrechner: Beträge zwischen 27 Währungen umrechnen ✓ EUR, USD, GBP, CHF, JPY, PLN, TRY ✓ Statische EZB-Referenzkurse ✓ Mit KI-Erklärung.',
    keywords: ['währungsrechner', 'wechselkurs rechner', 'euro dollar umrechnen', 'euro franken umrechnen', 'währung umrechnen', 'devisenrechner', 'wechselkurse'],
    icon: '💱',
    // W187: vorher Kurs 1,135 (113,50 $ / 88,11 €) — EZB-Referenzkurs 19.10.2026: 1,1225
    beispiel: 'Beispiel: 100 € in USD bei Kurs 1,1225 → (100 / 1,0) × 1,1225 = 112,25 $. Umgekehrt: 100 $ in € → (100 / 1,1225) × 1,0 = 89,09 €.',
    faq: [
      {
        frage: 'Sind die Wechselkurse aktuell?',
        antwort: 'Nein, der Rechner nutzt statische EZB-Referenzkurse mit Stand vom 19.10.2026. Für grobe Orientierung ist das ausreichend. Für echte Transaktionen nutzen Sie bitte die aktuellen Kurse Ihrer Bank oder einen Echtzeit-Dienst (EZB-Referenzkurs, xe.com).',
      },
      {
        frage: 'Welche Währungen unterstützt der Rechner?',
        // W187: BGN (seit 01.01.2026 Euro in Bulgarien) und RUB (kein EZB-Referenzkurs seit 03/2022) gestrichen
        antwort: 'Insgesamt 27 Währungen: EUR, USD, GBP, CHF, JPY, PLN, CZK, TRY, SEK, NOK, DKK, HUF, RON, AUD, CAD, NZD, CNY, INR, BRL, THB, KRW, ZAR, MXN, SGD, HKD, ILS und AED. Den bulgarischen Lew gibt es nicht mehr: Bulgarien zahlt seit dem 1. Januar 2026 mit dem Euro (Umrechnungskurs 1 € = 1,95583 Lew). Für den russischen Rubel veröffentlicht die EZB seit März 2022 keinen Referenzkurs.',
      },
      {
        frage: 'Warum bekomme ich bei der Bank einen schlechteren Kurs?',
        antwort: 'Banken schlagen eine Marge von meist 1–5 % auf den Marktkurs auf. Flughafen-Wechselstuben verlangen oft 10 % oder mehr. Kreditkarten der großen Netzwerke (Visa/Mastercard) liegen meist nahe am Marktkurs, es kann aber eine Auslandseinsatzgebühr hinzukommen.',
      },
      {
        frage: 'Was ist der EZB-Referenzkurs?',
        antwort: 'Die Europäische Zentralbank veröffentlicht werktäglich um 16:00 Uhr einen offiziellen Referenzkurs für den Euro gegenüber 29 Währungen (Stand 2026). Dieser Kurs dient als Orientierung, ist aber kein handelbarer Kurs — er basiert auf einer Stichprobe internationaler Banken.',
      },
      {
        frage: 'Wie kann ich günstig Geld wechseln?',
        antwort: 'Kostenfrei wechseln Sie meist mit speziellen Reisekreditkarten oder Neobanken (z. B. Wise, Revolut, DKB). Vermeiden Sie Wechselstuben an Flughäfen und Touristenzentren. Bargeld vor der Reise in Deutschland zu tauschen ist oft teurer als am Reiseziel Geld abzuheben.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Währungen umrechnen über den Euro als Basis',
        html: `<p>Der <strong>Währungsrechner</strong> rechnet Beträge zwischen 27 Währungen um — von Euro, Dollar und Pfund bis zu Yen, Lira und Won. Alle Kurse sind auf den <strong>Euro normiert (EUR = 1)</strong>, sodass jede Umrechnung über den Euro als gemeinsame Basis läuft: erst in Euro, dann in die Zielwährung.</p><p>Die Grundformel ist einfach: <strong>(Betrag ÷ Kurs der Ausgangswährung) × Kurs der Zielwährung</strong>. Für zwei Fremdwährungen ohne direkten Kurs entsteht so automatisch ein <strong>Kreuzkurs</strong> über den Euro. Das Ergebnis erscheint live in beide Richtungen.</p><p>Ein wichtiger Hinweis vorweg, der weiter unten ausführlich erklärt wird: Die hinterlegten Kurse sind <strong>Referenzwerte mit Stichtag</strong>, keine Live-Kurse. Wer Reisetermine plant, kombiniert den Rechner gern mit dem <a href="/alltag/uhrzeitrechner">Uhrzeitrechner</a> für die Zeitverschiebung am Zielort.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 100 Euro in US-Dollar',
        schritte: [
          { label: 'Ausgangsbetrag', formel: '100 €', ergebnis: '100 €' },
          { label: 'EUR-Kurs (Basis)', formel: 'Kurs_EUR = 1,0', ergebnis: 'Referenz' },
          // W187: vorher Kurs 1,135 → 113,50 $ (Stand 27.06.2026)
          { label: 'USD-Kurs', formel: 'Kurs_USD = 1,1225', ergebnis: '1 € = 1,1225 $' },
          { label: 'Umrechnung', formel: '(100 / 1,0) × 1,1225', ergebnis: '112,25 $' },
        ],
        fazit: 'Bei einem Referenzkurs von 1,1225 werden aus 100 € rund 112,25 US-Dollar. Die Formel lautet immer (Betrag ÷ Kurs der Ausgangswährung) × Kurs der Zielwährung — weil alle Kurse auf den Euro als Basis (EUR = 1) normiert sind. Stand der Kurse: EZB-Referenzkurse vom 19.10.2026.',
      },
      {
        typ: 'tabelle',
        // W187: vorher Stand 27.06.2026 mit 1,135 $ / 0,862 £ / 0,915 Fr. / 183,5 ¥ / 4,24 zł / 53,3 ₺ / 24,25 Kč / 356 Ft / 37,9 ฿
        titel: 'Referenzkurse (Auszug, EZB, Stand 19.10.2026)',
        kopf: ['Währung', 'Code', '1 € ='],
        zeilen: [
          ['US-Dollar', 'USD', '1,1225 $'],
          ['Britisches Pfund', 'GBP', '0,84205 £'],
          ['Schweizer Franken', 'CHF', '0,9261 Fr.'],
          ['Japanischer Yen', 'JPY', '177,63 ¥'],
          ['Polnischer Zloty', 'PLN', '4,3713 zł'],
          ['Türkische Lira', 'TRY', '55,6227 ₺'],
          ['Tschechische Krone', 'CZK', '24,343 Kč'],
          ['Ungarischer Forint', 'HUF', '363,40 Ft'],
          ['Thailändischer Baht', 'THB', '37,665 ฿'],
        ],
        fussnote: 'Auszug der EZB-Euro-Referenzkurse vom 19.10.2026, Basis EUR = 1. Der Rechner kennt 27 Währungen. Es sind Referenz-Momentaufnahmen, keine Live-Kurse — die tatsächlichen Marktkurse ändern sich täglich.',
      },
      {
        typ: 'text',
        titel: 'Umrechnungslogik und Kreuzkurse',
        html: `<p>Hinter dem Rechner steckt ein einfaches Prinzip: Jede Währung hat einen festen Kurs zum <strong>Euro</strong>. 1 € sind zum Beispiel 1,1225 $ oder 177,63 ¥. Will man von einer Fremdwährung in eine andere umrechnen, geht der Weg immer über den Euro als <strong>Drehscheibe</strong>.</p><p>Beispiel Dollar nach Pfund: Man rechnet die Dollar zuerst in Euro um (Betrag ÷ 1,1225) und das Ergebnis dann in Pfund (× 0,84205). Diesen abgeleiteten Kurs nennt man <strong>Kreuzkurs</strong> — er ergibt sich, indem man die beiden Euro-Kurse durcheinander teilt.</p><p>Genau so arbeiten auch professionelle Systeme: Der Euro (oder im Welthandel der US-Dollar) dient als Leitwährung, gegen die alle anderen gemessen werden. Der Vorteil: Man braucht nicht für jedes Währungspaar einen eigenen Kurs, sondern nur einen Kurs je Währung zur Basis.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Kreuzkurs Dollar in Pfund',
        schritte: [
          { label: 'Ausgangsbetrag', formel: '200 US-Dollar', ergebnis: '200 $' },
          // W187: vorher 200 / 1,135 = 176,21 € × 0,862 = 151,89 £, Kreuzkurs ≈ 0,759
          { label: 'Schritt 1: $ → €', formel: '200 / 1,1225', ergebnis: '178,17 €' },
          { label: 'Schritt 2: € → £', formel: '178,17 × 0,84205', ergebnis: '150,03 £' },
          { label: 'Kreuzkurs USD/GBP', formel: '0,84205 / 1,1225', ergebnis: '≈ 0,750' },
        ],
        fazit: 'Für zwei Währungen ohne direkten Kurs — etwa Dollar zu Pfund — läuft die Rechnung über den Euro als Drehscheibe: erst in Euro, dann in die Zielwährung. 200 $ ergeben so rund 150 £. Den Kreuzkurs erhält man, indem man die beiden EUR-Kurse durcheinander teilt.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Referenzkurs ist nicht gleich Live-Kurs',
        text: 'Wichtig: Dieser Rechner arbeitet mit statischen EZB-Referenzkursen mit Stichtag 19.10.2026 — das sind KEINE Live-Kurse. Die tatsächlichen Wechselkurse an den Devisenmärkten ändern sich täglich, in turbulenten Phasen auch innerhalb von Stunden. Für eine tagesaktuelle oder transaktionsrelevante Umrechnung nutzen Sie die EZB-Referenzkurse (ecb.europa.eu) oder die Konditionen Ihrer Bank. Banken, Wechselstuben und Kreditkarten erheben zudem Aufschläge (meist 1–3 % plus Gebühren) — der reale Kurs beim Geldwechsel weicht also zusätzlich vom Referenzkurs ab.',
      },
      {
        typ: 'text',
        titel: 'Referenzkurs gegen Realkurs: die Aufschläge',
        html: `<p>Der wichtigste praktische Punkt: Der <strong>Referenzkurs</strong> ist nicht der Kurs, den man beim Geldwechseln bekommt. Banken und Wechselstuben schlagen eine <strong>Marge</strong> auf — meist 1 bis 3 %, an Flughäfen auch 10 % und mehr. Kreditkarten rechnen näher am Marktkurs, viele Banken erheben aber zusätzlich 1 bis 2 % Auslandseinsatzgebühr.</p><p>Eine versteckte Falle ist die <strong>dynamische Währungsumrechnung (DCC)</strong>: Beim Kartenzahlen im Ausland fragt das Terminal manchmal, ob in Euro statt in Landeswährung abgerechnet werden soll. Das klingt bequem, kostet aber fast immer einen schlechteren Kurs plus Aufschlag — daher <strong>immer in Landeswährung zahlen</strong>.</p><p>Wer im Ausland einkauft und sich die Mehrwertsteuer erstatten lässt, findet die Logik dazu im <a href="/finanzen/mwst-rueckerstattung-rechner">MwSt-Rückerstattungs-Rechner</a> — gerade bei Tax-Free-Shopping außerhalb der EU lohnt sich der Blick.</p>`,
      },
      {
        typ: 'text',
        titel: 'Warum statische Kurse statt Live-Daten?',
        html: `<p>Warum nutzt der Rechner keine <strong>Live-Kurse</strong>? Echtzeit-Wechselkurse erfordern eine kostenpflichtige Datenanbindung an einen Marktanbieter und ständige Aktualisierung. Für einen kostenlosen Rechner wäre das unwirtschaftlich — und für die meisten Alltagsfragen sind Referenzkurse mit Stichtag völlig ausreichend.</p><p>Wechselkurse großer Währungen schwanken an normalen Tagen nur um <strong>Zehntelprozent</strong>. Für den Kaffee in Istanbul, den Preis im New Yorker Online-Shop oder die Trinkgeld-Kalkulation in Prag spielt das keine Rolle. Erst bei größeren Beträgen oder echten Transaktionen lohnt der Blick auf den tagesaktuellen Kurs.</p><p>Geplant ist als Erweiterung eine <strong>automatische wöchentliche Aktualisierung</strong> der Referenzkurse aus den EZB-Daten, mit der statischen Liste als Fallback. Bis dahin gilt der angegebene Stichtag — der hier auf den 19. Oktober 2026 aktualisiert wurde.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Referenzkurs gegen Realkurs',
        spalteA: 'Referenzkurs',
        spalteB: 'Realkurs beim Wechseln',
        zeilen: [
          { kriterium: 'Quelle', a: 'EZB / Marktmittel', b: 'Bank, Wechselstube, Karte' },
          { kriterium: 'Aufschlag', a: 'keiner', b: '1–10 % je nach Anbieter' },
          { kriterium: 'Zweck', a: 'Orientierung, Vergleich', b: 'tatsächliche Transaktion' },
          // W187: vorher 567,50 $ (Kurs 1,135) / ~550 $
          { kriterium: 'Beispiel 500 €', a: '561,25 $ (Kurs 1,1225)', b: '~544 $ (3 % Aufschlag)' },
          { kriterium: 'DCC beim Bezahlen', a: 'nicht relevant', b: 'immer in Landeswährung zahlen' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: was der Aufschlag kostet',
        schritte: [
          // W187: vorher 500 € × 1,135 = 567,50 $ → 550,48 $
          { label: 'Referenzwert', formel: '500 € × 1,1225', ergebnis: '561,25 $' },
          { label: 'Wechselstuben-Aufschlag', formel: '+ 3 %', ergebnis: 'schlechterer Kurs' },
          { label: 'Effektiv erhalten', formel: '561,25 × 0,97', ergebnis: '~544,41 $' },
          { label: 'Differenz', formel: '561,25 − 544,41', ergebnis: '~17 $ weniger' },
        ],
        fazit: 'Der Referenzkurs ist nicht der Kurs, den man beim Wechseln bekommt. Bei 3 % Aufschlag erhält man für 500 € statt 561,25 $ nur rund 544 $ — etwa 17 $ weniger. An Flughäfen sind 10 % und mehr üblich; dann schrumpft der Betrag noch deutlicher.',
      },
      {
        typ: 'text',
        titel: 'Was Wechselkurse beeinflusst',
        html: `<p>Warum schwanken Wechselkurse überhaupt? Sie entstehen aus <strong>Angebot und Nachfrage</strong> an den internationalen Devisenmärkten — und die werden von mehreren Faktoren getrieben. Die wichtigsten sind die <strong>Leitzinsen</strong>: Höhere Zinsen locken internationales Kapital an und stärken eine Währung, weil Anleger dort mehr Rendite erwarten.</p><p>Ein zweiter Faktor ist die <strong>Inflation</strong>: Steigen die Preise in einem Land schnell, verliert seine Währung an Kaufkraft und tendenziell an Wert. Das erklärt, warum Währungen wie die türkische Lira über die Jahre stark abgewertet haben.</p><p>Dazu kommen <strong>wirtschaftliche und politische Stabilität</strong>, die Handelsbilanz und Rohstoffpreise. Die EZB veröffentlicht werktäglich um 16:00 Uhr ihre offiziellen Euro-Referenzkurse — die wichtigste neutrale Orientierungsgröße im Euroraum.</p>`,
      },
      {
        typ: 'text',
        titel: 'Die wichtigsten Reisewährungen',
        html: `<p>Innerhalb der <strong>Eurozone</strong> entfällt das Umrechnen ganz — 21 EU-Länder zahlen mit dem Euro, seit dem 1. Januar 2026 auch Bulgarien. Doch schon beliebte Nachbarziele tanzen aus der Reihe: Die <strong>Schweiz</strong> nutzt den Franken, <strong>Tschechien</strong> die Krone, <strong>Polen</strong> den Zloty, <strong>Ungarn</strong> den Forint.</p><p>Für Fernreisen sind der <strong>US-Dollar</strong> (USA, viele Pauschalpreise weltweit), das <strong>britische Pfund</strong> und der <strong>Yen</strong> die häufigsten Größen. Stark schwankende Währungen wie die <strong>türkische Lira</strong> machen das Umrechnen besonders wichtig, weil sich Preise gefühlt schnell ändern.</p><p>Der Rechner deckt mit 27 Währungen praktisch alle gängigen Reiseziele und Handelspartner ab. Für seltenere Währungen wie den vietnamesischen Dong oder das ägyptische Pfund empfiehlt sich ein spezialisierter Live-Dienst.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Typische Aufschläge beim Geldwechsel',
        kopf: ['Wechsel-Weg', 'typischer Aufschlag', 'Hinweis'],
        zeilen: [
          ['Hausbank (Bargeld)', '1–3 %', 'oft plus feste Gebühr'],
          ['Wechselstube Innenstadt', '2–5 %', 'Kurse vergleichen'],
          ['Flughafen-Wechselstube', '10 % und mehr', 'möglichst meiden'],
          ['Kreditkarte (Visa/Mastercard)', 'nahe Marktkurs', 'plus 1–2 % Auslandsgebühr'],
          ['Reisekarte / Neobank', '0–1 %', 'oft gebührenfrei (Wise, Revolut)'],
        ],
        fussnote: 'Richtwerte; die konkreten Konditionen unterscheiden sich je Anbieter und Karte. Am teuersten ist meist der Bargeldtausch am Flughafen, am günstigsten das Abheben mit einer gebührenfreien Reisekreditkarte am Zielort. Wer mehrere kleine Beträge abhebt, zahlt oft mehrfach feste Automatengebühren — größere Beträge auf einmal abzuheben ist dann günstiger.',
      },
      {
        typ: 'vergleich',
        titel: 'Bargeld oder Karte auf Reisen?',
        spalteA: 'Bargeld',
        spalteB: 'Karte / Smartphone',
        zeilen: [
          { kriterium: 'Kurs', a: 'Wechselstuben-Marge', b: 'nahe Marktkurs (Visa/MC)' },
          { kriterium: 'Gebühren', a: 'Tauschgebühr', b: 'evtl. Auslandseinsatzgebühr' },
          { kriterium: 'Sicherheit', a: 'Verlust-/Diebstahlrisiko', b: 'sperrbar' },
          { kriterium: 'Akzeptanz', a: 'überall, auch bei Ausfall', b: 'nicht überall, Netz nötig' },
          { kriterium: 'Empfehlung', a: 'kleiner Notgroschen', b: 'Hauptzahlung, gebührenfreie Karte' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Geld wechseln auf Reisen',
        punkte: [
          'Vor der Reise den aktuellen EZB-Referenzkurs als Vergleichsmaßstab notieren',
          'Eine Karte ohne Fremdwährungs- und Abhebegebühr mitnehmen',
          'Bargeld bevorzugt am Zielort am Automaten abheben, nicht am Flughafen tauschen',
          'Beim Kartenzahlen immer in Landeswährung abrechnen (DCC ablehnen)',
          'Kleinen Bargeld-Notgroschen für Trinkgeld und Kartenausfall dabeihaben',
          'Wechselstuben-Kurse vergleichen — der erste Schalter ist selten der beste',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Währungs-Eckwerte',
        werte: [
          { label: 'Basis', wert: 'EUR = 1', hinweis: 'alle Kurse darauf normiert' },
          { label: '1 € (Stand 19.10.2026)', wert: '1,1225 $', hinweis: 'EZB-Referenzkurs' },
          { label: 'Bankaufschlag', wert: '1–3 %', hinweis: 'Flughafen 10 %+' },
          { label: 'EZB-Kurs', wert: 'werktäglich 16:00', hinweis: 'offizielle Referenz' },
          { label: 'Währungen im Rechner', wert: '27', hinweis: 'inkl. Reisewährungen' },
        ],
      },
      {
        typ: 'text',
        titel: 'Reise-Tipps: günstig an Fremdwährung kommen',
        html: `<p>Für die Urlaubskasse lohnen sich ein paar Faustregeln. <strong>Bargeld am Zielort abheben</strong> ist meist günstiger, als in Deutschland zu tauschen — vorausgesetzt, man nutzt eine Karte ohne Fremdwährungsgebühr. Den Tausch an <strong>Flughafen-Wechselstuben</strong> sollte man dagegen meiden, weil dort die schlechtesten Kurse warten.</p><p>Sinnvoll ist ein <strong>Mix</strong>: eine gebührenfreie Reisekreditkarte für die meisten Zahlungen plus ein kleiner Bargeldbetrag für Trinkgeld, Märkte und den Fall, dass das Kartennetz ausfällt. So bleibt man flexibel, ohne unnötig Marge zu zahlen.</p><p>Wer die Reise plant, behält auch das Datum im Blick: Der <a href="/alltag/countdown">Countdown-Rechner</a> zählt die Tage bis zum Abflug — und der Wechselkurs lässt sich kurz vor Abreise noch einmal gegen den aktuellen EZB-Kurs prüfen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Fehler beim Umrechnen',
        html: `<p>Beim Umrechnen schleichen sich typische Fehler ein. Der erste: den <strong>Referenzkurs für den Realkurs halten</strong>. Wer am Flughafen wechselt, bekommt deutlich weniger als die Tabelle verspricht — die Marge frisst schnell 10 %.</p><p>Zweitens das <strong>DCC-Angebot annehmen</strong>: Lässt man die Kartenzahlung im Ausland in Euro statt Landeswährung abrechnen, zahlt man fast immer einen Aufschlag. Die Regel lautet ausnahmslos: in Landeswährung zahlen.</p><p>Drittens die <strong>Kommastelle</strong> bei Währungen mit hohem Kurs: Bei Yen oder Won steht hinter einem Euro schnell eine drei- oder vierstellige Zahl. Wer hier eine Null übersieht, verschätzt sich um den Faktor zehn — beim Umrechnen großer Beträge ein teurer Irrtum.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Referenzkurse mit Stichtag — keine Anlageberatung',
        text: 'Alle Kurse sind statische Referenzwerte (EZB-Referenzkurse) mit Stichtag 19.10.2026 und keine Live-Kurse. Sie dienen der groben Orientierung, nicht als Grundlage für Transaktionen oder Anlageentscheidungen. Für tagesaktuelle Kurse nutzen Sie die EZB-Referenzkurse oder Ihre Bank. Der reale Kurs beim Wechseln weicht durch Aufschläge ab. Eine automatische wöchentliche Kursaktualisierung ist als Erweiterung geplant; bis dahin gilt der angegebene Stichtag.',
      },
    ],
    quellen: [
      // W187: vorher „Stand 27.06.2026“; Bundesbank-Veröffentlichung als Abrufquelle ergänzt
      { titel: 'EZB — Euro-Referenzkurse', url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html', hinweis: 'Tägliche offizielle Referenzkurse (werktags 16:00); Basis der hinterlegten Kurse, Stand 19.10.2026. AED ohne EZB-Kurs: USD-Kurs × 3,6725 (feste Dollar-Bindung).' },
      { titel: 'Deutsche Bundesbank — Euro-Referenzkurse der EZB (Wechselkursstatistik, Tageskurse)', url: 'https://www.bundesbank.de/resource/blob/804114/92733476568fcf300174b1efe6a3c9cb/472B63F073F071307366337C94F8C870/ii-euro-referenzkurse-der-ezb-data.pdf', hinweis: 'Tageskurse vom 19.10.2026, u. a. USD 1,1225, GBP 0,84205, CHF 0,9261, JPY 177,63' },
      { titel: 'Referenzkurs-Prinzip (Basis EUR = 1, Kreuzkurs über den Euro)', hinweis: 'Umrechnungsmethodik des Rechners' },
    ],
  },
  {
    slug: 'schuhgroessen-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Schuhgrößen-Umrechner',
    beschreibung: 'Schuhgrößen umrechnen: EU, US, UK und cm — für Damen, Herren und Kinder mit vollständiger Tabelle.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Schuhgrößen-Umrechner 2026 — EU, US, UK & cm',
    metaDescription: 'Schuhgrößen umrechnen: EU, US, UK und cm Fußlänge — für Damen, Herren und Kinder. Mit vollständiger Umrechnungstabelle.',
    keywords: ['schuhgrößen umrechner', 'schuhgröße umrechnen', 'eu us uk schuhgröße', 'schuhgröße cm', 'fußlänge schuhgröße', 'damen schuhgröße us', 'herren schuhgröße uk', 'kinderschuhgröße', 'schuhgröße tabelle'],
    icon: '👟',
    // W187: vorher „Herren EU 43 = US 9,5 = UK 8,5 = 27,5 cm“ (eigene Herren-Zuordnung für EU/UK/cm)
    beispiel: 'Beispiel: Damen EU 39 entspricht US 8,5, UK 6 und etwa 25 cm Fußlänge. Herren EU 43 = US 10 = UK 9 = 28,0 cm — EU, UK und cm gelten für Damen und Herren gleich, nur die US-Skala unterscheidet sich.',
    faq: [
      {
        frage: 'Warum sind Schuhgrößen nicht international einheitlich?',
        antwort: 'Historisch haben sich in Europa, den USA und Großbritannien unterschiedliche Maßsysteme entwickelt — basierend auf Zoll, Pariser Stich oder speziellen Zoll-Brüchen. Einheitsversuche wie die ISO-Norm Mondopoint (Fußlänge in mm) haben sich im Handel nie durchgesetzt, weil Hersteller und Kunden an ihren gewohnten Systemen festhalten.',
      },
      {
        frage: 'Welche Größe bei halben EU-Größen wählen?',
        antwort: 'Halbe Größen (z. B. 38,5 oder 42,5) sind ein Kompromiss zwischen zwei ganzen Größen. Liegt Ihre gemessene Fußlänge genau dazwischen, wählen Sie im Zweifel die größere — gerade bei geschlossenen Schuhen und Laufschuhen. Bei Sandalen dürfen Sie knapper gehen, weil der Fuß dort mehr Luft hat.',
      },
      {
        frage: 'Warum passen gleiche Größen verschiedener Marken unterschiedlich?',
        antwort: 'Jeder Hersteller arbeitet mit eigenen Leisten (Schuhformen). Die Größenangabe ist nur ein grober Richtwert — Breite, Spann und Zehenbox können stark variieren. Amerikanische Marken fallen oft etwas großzügiger aus als italienische oder französische. Probieren Sie bei einem neuen Markenwechsel immer zwei Größen zur Auswahl.',
      },
      {
        frage: 'Unterscheiden sich Damen- und Herrenschuhe nur in der Größe?',
        antwort: 'Nein. Damen- und Herrenschuhe unterscheiden sich in Leistenform (Damen enger), Ballenbreite und oft auch in der Fersenform. Eine Herren-US-8 ist zwar ähnlich lang wie eine Damen-US-9,5, aber der Schnitt passt einem Damenfuß meist nicht optimal. Unisex-Modelle sind hier oft die bessere Wahl bei Umrechnung.',
      },
      {
        frage: 'Wie messe ich Kinderfüße richtig?',
        antwort: 'Am besten mit einer WMS-Schablone (Weiten-Messsystem) im Fachgeschäft — die berücksichtigt auch die Fußbreite (Schmal, Mittel, Weit). Zu Hause: Kind auf Papier stellen, Umriss ziehen und längsten Punkt plus 12–17 mm Zugabe für das Wachstum berechnen. Kontrollieren Sie spätestens alle 3–4 Monate, ob der Schuh noch passt.',
      },
      {
        frage: 'Was bedeutet die Angabe cm bei Schuhgrößen?',
        antwort: 'Die cm-Angabe steht meist für die Länge des Innenschuhs oder — genauer — der Einlegesohle. Sie ist das zuverlässigste Maß, weil es unabhängig vom nationalen System ist. Japanische Hersteller geben ihre Größen grundsätzlich in cm an. Für eine verlässliche Umrechnung eignet sich die Fußlänge plus 0,5–1 cm Zugabe am besten.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Schuhgrößen umrechnen: EU, US, UK und cm',
        html: `<p>Wer im Ausland oder online Schuhe kauft, steht schnell vor einem Rätsel: Die <strong>Größensysteme</strong> in Europa, den USA und Großbritannien stimmen nicht überein. Dieser <strong>Schuhgrößen-Umrechner</strong> übersetzt zwischen <strong>EU, US, UK</strong> und der <strong>Fußlänge in cm</strong> — getrennt für Damen, Herren und Kinder.</p><p>Der Grund für das Durcheinander ist historisch: Jedes Land hat sein eigenes Maßsystem entwickelt, mit eigenem Nullpunkt und eigener Schrittweite. Erschwerend kommt hinzu, dass das US-System für Damen und Herren <strong>unterschiedliche Zahlen</strong> vergibt — eine Damen-US-8,5 ist nicht dasselbe wie eine Herren-US-8,5.</p><p>Wer neben Schuhen auch Kleidung über Ländergrenzen bestellt, findet im <a href="/alltag/kleidergroessen-rechner">Kleidergrößen-Rechner</a> das passende Gegenstück für Konfektionsgrößen.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'US-System und UK-System',
        spalteA: 'US-System',
        spalteB: 'UK-System',
        zeilen: [
          { kriterium: 'Ursprung', a: 'Zoll-Brüche (barleycorn)', b: 'Zoll-Brüche, eigener Nullpunkt' },
          // W187: vorher UK „getrennte Skalen“, Versatz „~0,5 Größe tiefer als US“, Herren EU 43 = US 9,5 / UK 8,5
          { kriterium: 'Damen/Herren', a: 'getrennte Skalen (Damen = Herren + 1,5)', b: 'eine gemeinsame Skala' },
          { kriterium: 'Versatz', a: '—', b: 'Herren 1, Damen 2,5 Größen tiefer als US' },
          { kriterium: 'Herren EU 43', a: 'US 10', b: 'UK 9' },
          { kriterium: 'Damen EU 39', a: 'US 8,5', b: 'UK 6' },
        ],
      },
      {
        typ: 'text',
        titel: 'Das EU-System: der Pariser Stich',
        html: `<p>Das europäische System beruht auf dem <strong>Pariser Stich</strong>: Eine Größe entspricht 2/3 Zentimeter, also rund 6,67 mm. Gemessen wird allerdings nicht die nackte Fußlänge, sondern die Länge des <strong>Schuhleistens</strong> samt Zugabe für die Zehen. Deshalb liegt die EU-Zahl rechnerisch über der reinen Fußlänge.</p><p>Die EU-Zahl ist die Leistenlänge in Stich: <strong>Leistenlänge cm ≈ EU × 0,667</strong>. Für die Fußlänge rechnet die internationale Norm ISO 19407 zwei Stich Zugabe heraus: <strong>Fußlänge cm ≈ (EU − 2) × 0,667</strong>. Umgekehrt landet eine Fußlänge von 25 cm bei etwa EU 39. Beides sind Faustregeln — maßgeblich bleibt die <strong>Umrechnungstabelle</strong>, weil die Systeme nicht exakt linear ineinander übergehen.</p><p>Am verlässlichsten ist ohnehin die <strong>cm-Angabe</strong>: Sie ist unabhängig vom nationalen System. Japanische Hersteller etwa geben ihre Größen grundsätzlich in Zentimetern an — ein Maß, das keine Umrechnung braucht.</p>`,
      },
      {
        typ: 'text',
        titel: 'Woher die Schuhgrößen stammen',
        html: `<p>Die Schuhgröße hat eine lange Geschichte — und eine überraschend dünne Beleglage. Weit verbreitet ist die Erzählung, König Edward II. habe 1324 die Schuhgröße erfunden. Belegt ist etwas anderes: Das Statut <em>Composition of Yards and Perches</em> definierte bereits zwischen 1266 und 1303 drei Gerstenkörner als einen Zoll, und Edwards Dekret von 1324 betraf Zoll, Fuß und Yard — nicht Schuhe. Ein Schuhgrößensystem hat er nachweislich nicht eingeführt.</p><p>Die erste dokumentierte Größenskala stammt von Randle Holme III (<em>Academy of Armory and Blazon</em>, 1688) — und sie rechnete in <strong>Viertelzoll</strong>, nicht in Gerstenkörnern. Ein System mit einem Drittel Zoll pro Größe, also einem <strong>Gerstenkorn</strong> (8,47 mm), ist erst 1856 bei Robert Gardiner belegt; es prägt bis heute die Schrittweite der UK- und US-Größen. Schon bei Holme findet sich der Sprung, den beide Skalen noch haben: nach Kindergröße 13 beginnt die Erwachsenenskala wieder bei 1.</p><p>Auf dem Kontinent setzte sich der <strong>Pariser Stich</strong> durch, um 1800 in Frankreich festgelegt: 2/3 Zentimeter pro Größe. Weil die Systeme von unterschiedlichen Grundeinheiten und Nullpunkten ausgehen, lassen sie sich bis heute nicht sauber ineinander überführen — die Norm ISO 19407 sagt das ausdrücklich selbst und bezeichnet ihre Umrechnungstabellen nur als Leitlinie. Der Vereinheitlichungsversuch <strong>Mondopoint</strong> (ISO 9407) misst schlicht die Fußlänge in Millimetern; im europäischen Handel hat er sich nie durchgesetzt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Umrechnungstabelle Damen',
        kopf: ['EU', 'US', 'UK', 'cm'],
        zeilen: [
          ['36', '6', '3,5', '23,0'],
          ['37', '6,5', '4', '23,5'],
          ['38', '7,5', '5', '24,5'],
          ['39', '8,5', '6', '25,0'],
          ['40', '9', '6,5', '25,5'],
          ['41', '10', '7,5', '26,5'],
          ['42', '10,5', '8', '27,0'],
          ['43', '11,5', '9', '28,0'],
          ['44', '12', '9,5', '28,5'],
        ],
        fussnote: 'Damen-Umrechnung EU/US/UK und Fußlänge in cm. Maßgeblich ist die cm-Spalte — sie ist unabhängig vom nationalen System. EU, UK und cm gelten für Herren genauso; nur die US-Nummer ist für Damen 1,5 höher (US Damen = UK + 2,5). Halbe EU-Größen (38,5 / 40,5 …) liegen jeweils dazwischen.',
      },
      {
        typ: 'vergleich',
        titel: 'Damen oder Herren? Der US-Geschlechter-Versatz',
        spalteA: 'Damen',
        spalteB: 'Herren',
        zeilen: [
          // W187: vorher Herren EU 39 = US 6 / UK 5,5 / 24,5 cm, EU 43 = US 9,5 / UK 8,5 — EU und UK sind geschlechtsneutral
          { kriterium: 'EU 39', a: 'US 8,5 / UK 6', b: 'US 7 / UK 6' },
          { kriterium: 'EU 43', a: 'US 11,5 / UK 9', b: 'US 10 / UK 9' },
          { kriterium: 'cm bei EU 39', a: '25,0 cm', b: '25,0 cm' },
          { kriterium: 'US-Nummer (gleiche EU)', a: 'höher', b: 'niedriger (1,5 Größen)' },
          { kriterium: 'Leistenform', a: 'enger geschnitten', b: 'breiter geschnitten' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: von der Fußlänge zur Größe',
        schritte: [
          { label: 'Fuß ausmessen (Ferse–längste Zehe)', formel: 'abends, größerer Fuß', ergebnis: '24,2 cm' },
          { label: 'Zugabe für Bewegungsfreiheit', formel: '+ 0,5 bis 1 cm', ergebnis: '~25,0 cm' },
          { label: 'In der Damen-Tabelle nachsehen', formel: '25,0 cm', ergebnis: 'EU 39' },
          { label: 'Andere Systeme ablesen', formel: 'EU 39', ergebnis: 'US 8,5 / UK 6' },
        ],
        fazit: 'Aus 24,2 cm gemessener Fußlänge plus rund 0,7 cm Zugabe ergeben sich etwa 25 cm — das entspricht in der Damen-Tabelle EU 39, also US 8,5 und UK 6. Die gemessene cm-Länge ist immer der verlässlichste Ausgangspunkt, weil sie unabhängig vom Größensystem ist.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Schuhgrößen sind nicht genormt',
        text: 'Der wichtigste Hinweis vorweg: Schuhgrößen sind NICHT international genormt. Selbst innerhalb desselben Systems fällt dieselbe Größe je nach Hersteller, Marke und Modell unterschiedlich aus — Abweichungen von einer halben bis ganzen Größe sind normal. Italienische und französische Marken fallen oft kleiner aus, amerikanische großzügiger. Jede Umrechnung ist deshalb nur ein Richtwert. Im Zweifel die Fußlänge in cm messen und mit der konkreten Größentabelle des jeweiligen Herstellers abgleichen — die schlägt jede allgemeine Umrechnung.',
      },
      {
        typ: 'text',
        titel: 'Den Fuß richtig ausmessen',
        html: `<p>Die beste Grundlage für die richtige Größe ist die tatsächliche <strong>Fußlänge</strong>. Dafür stellt man sich am besten <strong>abends</strong> auf ein Blatt Papier — Füße schwellen im Tagesverlauf um bis zu 5 % an, und ein morgens gekaufter Schuh kann abends drücken.</p><p>Den Fußumriss mit senkrecht gehaltenem Stift nachziehen und vom hintersten Fersenpunkt bis zur längsten Zehe messen. Dann <strong>0,5 bis 1 cm Zugabe</strong> für Bewegungsfreiheit addieren. Wichtig: <strong>beide Füße</strong> messen — sie sind selten exakt gleich groß, und maßgeblich ist immer der größere.</p><p>Diese Methode liefert die cm-Länge, aus der sich jede Systemgröße ablesen lässt. Wer ohnehin gerade seine Körpermaße erfasst, findet im <a href="/gesundheit/bmi-rechner">BMI-Rechner</a> ein weiteres einfaches Mess-Werkzeug für die Selbsteinschätzung.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Fußlänge richtig messen',
        punkte: [
          'Am Abend messen, wenn die Füße ihr größtes Volumen haben',
          'Auf ein Blatt Papier stellen, Stift senkrecht halten, Umriss ziehen',
          'Von der Ferse bis zur längsten Zehe messen (nicht immer die große Zehe)',
          '0,5 bis 1 cm Zugabe für Bewegungsfreiheit addieren',
          'Beide Füße messen — der größere bestimmt die Größe',
          'Mit der cm-Spalte der Tabelle abgleichen, nicht mit der EU-Schätzung',
        ],
      },
      {
        typ: 'text',
        titel: 'Weite und Passform: mehr als nur Länge',
        html: `<p>Die Länge ist nur die halbe Miete — entscheidend für den Komfort ist auch die <strong>Weite</strong>. Zwei Füße gleicher Länge können unterschiedlich breit sein, und ein zu schmaler Schuh drückt selbst in der richtigen Größe. Das deutsche <strong>WMS-System</strong> (Weiten-Mess-System) unterscheidet deshalb Schmal, Mittel und Weit.</p><p>Auch der <strong>Spann</strong> — die Höhe des Fußrückens — variiert stark. Ein hoher Spann braucht mehr Volumen, sonst schnürt der Schuh über dem Rist ein. Viele Hersteller bieten Modelle in verschiedenen Weiten an, gekennzeichnet etwa mit Buchstaben wie B (schmal) bis E oder mehr (weit).</p><p>Beim Anprobieren gilt: Der Schuh soll an der breitesten Stelle des Fußes — dem <strong>Ballen</strong> — bequem sitzen, ohne zu quetschen oder zu rutschen. Wer zwischen zwei Längen schwankt, entscheidet oft die Weite, welche Größe besser passt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Umrechnungstabelle Herren',
        kopf: ['EU', 'US', 'UK', 'cm'],
        zeilen: [
          // W187: vorher 39: 6/5,5/24,5 · 40: 7/6/25,0 · 41: 8/7/26,0 · 42: 8,5/7,5/26,5 · 43: 9,5/8,5/27,5 (eigene Herren-Zuordnung)
          ['39', '7', '6', '25,0'],
          ['40', '7,5', '6,5', '25,5'],
          ['41', '8,5', '7,5', '26,5'],
          ['42', '9', '8', '27,0'],
          ['43', '10', '9', '28,0'],
          ['44', '10,5', '9,5', '28,5'],
          ['45', '11,5', '10,5', '29,5'],
          ['46', '12', '11', '30,0'],
          ['47', '13', '12', '31,0'],
        ],
        fussnote: 'Herren-Umrechnung. EU, UK und cm sind dieselben wie bei Damen; nur im US-System ergibt dieselbe EU-Größe für Herren eine niedrigere Nummer (EU 43 → Herren US 10, Damen US 11,5; US Herren = UK + 1). Wer international bestellt, muss die richtige US-Skala wählen.',
      },
      {
        typ: 'vergleich',
        titel: 'International shoppen: US-Shop oder UK-Shop',
        spalteA: 'US-Shop',
        spalteB: 'UK-Shop',
        zeilen: [
          { kriterium: 'Größenangabe', a: 'US-Nummer (Damen ≠ Herren)', b: 'UK-Nummer' },
          { kriterium: 'Häufige Stolperfalle', a: 'Damen-/Herren-Skala verwechseln', b: 'UK 1 (Herren) bzw. 2,5 (Damen) Nummern tiefer als US' }, // W187: vorher „UK halbe Nummer tiefer als US“
          { kriterium: 'Sicherster Weg', a: 'cm-Angabe nutzen', b: 'cm-Angabe nutzen' },
          { kriterium: 'Rückgabe', a: 'Versand teuer und langsam', b: 'innerhalb EU oft einfacher' },
          { kriterium: 'Beispiel Damen EU 39', a: 'US 8,5', b: 'UK 6' },
        ],
      },
      {
        typ: 'text',
        titel: 'Kinderschuhe: eigene Regeln',
        html: `<p>Bei Kinderschuhen gelten eigene Regeln, denn Kinderfüße wachsen rasant — in den ersten Jahren um bis zu anderthalb Größen pro Jahr. Fachleute empfehlen, alle <strong>drei bis vier Monate</strong> nachzumessen, weil Kinder zu kleine Schuhe oft nicht spüren und melden.</p><p>Im Schuh sollte zwischen längster Zehe und Spitze mindestens <strong>12 mm Spielraum</strong> sein — genug zum Abrollen und Wachsen, aber nicht so viel, dass der Fuß rutscht. Die bekannte <strong>Daumenprobe</strong> ist unzuverlässig, weil Kinder die Zehen reflexartig einziehen; besser ist eine Messschablone oder das Ausmessen einer herausnehmbaren Innensohle.</p><p>Wichtig: nicht „auf Zuwachs" zu groß kaufen — zu große Schuhe geben keinen Halt und stören das Gangbild. Wer den nächsten Mess-Termin nicht vergessen will, kann ihn sich mit dem <a href="/alltag/countdown">Countdown-Rechner</a> als Erinnerung setzen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Fehler beim Größenkauf',
        html: `<p>Beim Schuhkauf schleichen sich typische Fehler ein. Der häufigste: <strong>vom System ausgehen statt vom Fuß</strong>. Wer „immer 42" kauft, ignoriert, dass dieselbe Zahl je nach Marke eine halbe Größe daneben liegen kann. Besser ist, die cm-Länge zu kennen und damit zu vergleichen.</p><p>Ein zweiter Klassiker ist das <strong>Messen am Morgen</strong>: Der Fuß ist dann am kleinsten, der abends gekaufte Schuh passt besser. Ebenso unterschätzt: nur den <strong>einen</strong> Fuß zu messen — fast jeder hat einen leicht größeren, der die Größe bestimmt.</p><p>Und schließlich der teure Fehler beim Online-Kauf: die <strong>Geschlechter-Skala</strong> im US-System zu verwechseln. Eine Damen-US-8,5 ist rund zwei Nummern von einer Herren-US-8,5 entfernt — wer das übersieht, hält am Ende den falschen Schuh in der Hand.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Schuhgrößen-Eckwerte',
        werte: [
          { label: 'Pariser Stich', wert: '6,67 mm', hinweis: '1 EU-Größe = 2/3 cm' },
          { label: 'Zugabe Fußlänge', wert: '0,5–1 cm', hinweis: 'für Bewegungsfreiheit' },
          { label: 'US Damen vs. Herren', wert: '~2 Größen', hinweis: 'bei gleicher EU-Größe' },
          { label: 'Kinder nachmessen', wert: 'alle 3–4 Monate', hinweis: '12 mm Spielraum' },
          { label: 'Fußschwellung', wert: 'bis 5 %', hinweis: 'deshalb abends messen' },
        ],
      },
      {
        typ: 'text',
        titel: 'International online Schuhe kaufen',
        // W187: vorher „… liegt schnell zwei Nummern daneben. Britische Shops nutzen UK-Größen, die meist eine halbe Nummer tiefer liegen als US.“
        html: `<p>Beim internationalen <strong>Online-Shopping</strong> lohnt sich ein kurzer Umrechnungs-Check, bevor man bestellt. Amerikanische Shops geben US-Größen an — und zwar getrennt nach Damen und Herren. Wer die falsche Skala erwischt, liegt schnell anderthalb Nummern daneben. Britische Shops nutzen UK-Größen, die für Damen und Herren gleich sind und bei Herren eine, bei Damen zweieinhalb Nummern tiefer liegen als US.</p><p>Der sicherste Weg führt über die <strong>cm-Angabe</strong>: Viele seriöse Shops nennen zu jeder Größe die Innensohlen- oder Fußlänge in Zentimetern. Dieses Maß ist eindeutig und erspart das Rätselraten zwischen den Systemen.</p><p>Bei teurer Rücksendung ins Ausland gilt: lieber vorab genau messen, als zwei Größen blind bestellen. Eine kurze Umrechnung spart Versandkosten, Wartezeit und Frust — gerade bei Marken, die man noch nicht kennt.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte — Herstellertabelle schlägt Umrechnung',
        text: 'Alle Umrechnungen sind Richtwerte. Schuhgrößen sind nicht genormt, und dieselbe Größe fällt je nach Hersteller unterschiedlich aus. Für einen sicheren Kauf messen Sie die Fußlänge in Zentimetern und gleichen sie mit der Größentabelle des konkreten Herstellers ab — diese ist immer verbindlicher als eine allgemeine Umrechnung. Bei Kinderfüßen und orthopädischen Fragen hilft die Beratung im Fachgeschäft mit Mess-System weiter. Auch Sportschuhe weichen häufig ab — Laufschuhe etwa werden oft eine halbe Nummer größer empfohlen, weil der Fuß bei Belastung nach vorn rutscht.',
      },
    ],
    quellen: [
      { titel: 'ISO 19407:2023 — Footwear, Sizing, Conversion of sizing systems', url: 'https://www.iso.org/standard/83106.html', hinweis: 'Stufung EU 6,67 mm, UK und US je 8,47 mm; laut Normtext gibt es keine exakte Umrechnung zwischen den Systemen' },
      { titel: 'ISO 9407:2019 — Footwear sizing, Mondopoint system of sizing and marking', url: 'https://webstore.ansi.org/standards/iso/iso94072019', hinweis: 'Fußlänge in Millimetern als Größenangabe' },
      { titel: 'Randle Holme III, The Academy of Armory and Blazon (1688)', hinweis: 'Erste dokumentierte Schuhgrößenskala — in Viertelzoll-Schritten' },
      { titel: 'SATRA Bulletin — The diversity of footwear sizing systems (2023)', url: 'https://www.satra.com/bulletin/article.php?id=3230', hinweis: 'Forschungsverband der Schuhindustrie zu Systemgeschichte und kursierenden Legenden' },
      { titel: 'Pariser Stich — europäisches Schuhgrößensystem (1 Stich = 2/3 cm)', hinweis: 'Methodik EU-Größen' },
      // W187: Beleg für geschlechtsneutrale EU-/UK-Skala und den US-Versatz ergänzt
      { titel: 'Wikipedia (en) — Shoe size', url: 'https://en.wikipedia.org/wiki/Shoe_size', hinweis: 'EU-Größe = 3/2 × Leistenlänge in cm, für beide Geschlechter; UK-Erwachsenengröße = 3 × Leistenlänge in Zoll − 25, nominell für Damen und Herren; US Herren = UK + 1, US Damen = US Herren + 1,5 („common scale“) bzw. + 1 (FIA).' },
      { titel: 'Brannock Device — US-Patent 1.682.366, angemeldet 1925, erteilt 1928', url: 'https://patents.google.com/patent/US1682366', hinweis: 'Messgerät hinter der US-Skala' },
      { titel: 'WMS-Weitenmesssystem (Deutsches Schuhinstitut) für Kinderschuhe', hinweis: 'Längen- und Weitenmessung bei Kindern' },
    ],
  },
  {
    slug: 'kleidergroessen-rechner',
    letzteAktualisierung: '2026-06-21',
    titel: 'Kleidergrößen-Umrechner',
    beschreibung: 'Kleidergrößen umrechnen: DE, EU, US, UK und IT für Damen und Herren mit Maßtabelle und Empfehlung.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Kleidergrößen-Umrechner — DE, US, UK & IT',
    metaDescription: 'Kleidergrößen umrechnen: DE, EU, US, UK und IT für Damen und Herren mit Maßtabelle und Größenempfehlung.',
    keywords: ['kleidergrößen umrechnen', 'konfektionsgrößen', 'damen größe', 'herren größe', 'us größe in deutsche', 'uk größe', 'italienische größe', 'maßtabelle kleidung'],
    icon: '👕',
    beispiel: 'Damen DE 38 entspricht EU 38, US 6, UK 10 und IT 44. Herren DE 50 entspricht EU 50, US 40, UK 40 und IT 50.',
    faq: [
      {
        frage: 'Warum sind italienische Größen anders als deutsche?',
        antwort: 'Italienische Damengrößen liegen üblicherweise 6 Nummern über den deutschen. DE 38 entspricht IT 44. Grund ist historisch: Italien nutzt ein Maßsystem, das auf dem Brustumfang in Zentimetern basiert — DE 38 hat typischerweise eine Oberweite von etwa 88 cm, was in Italien mit Größe 44 bezeichnet wird. Bei Herren ist das italienische System dagegen meist identisch mit dem deutschen.',
      },
      {
        frage: 'Wie rechne ich US-Damengrößen in deutsche um?',
        antwort: 'Für Damen gilt als Faustregel: Deutsche Größe = US-Größe + 32. Eine US 6 entspricht also DE 38, US 10 entspricht DE 42. Bei US-Modemarken mit "Vanity Sizing" kann die Realität leicht abweichen — zwei Hersteller können dieselbe US 8 mit 1 bis 2 cm Unterschied in der Oberweite produzieren. Körpermaße sind daher immer verlässlicher als die reine Größenangabe.',
      },
      {
        frage: 'Was bedeutet "Vanity Sizing"?',
        antwort: 'Vanity Sizing ist die Praxis, Kleidung mit kleineren Größenbezeichnungen zu versehen, als es den tatsächlichen Maßen entspricht — um Kunden ein schmeichelhaftes Gefühl zu geben. Besonders in den USA und Großbritannien verbreitet: Eine Frau, die heute US 6 trägt, hätte vor 30 Jahren US 10 getragen, obwohl sich ihre Maße nicht geändert haben. Die Folge: Größenangaben sind kein verlässlicher Vergleichsmaßstab mehr.',
      },
      {
        frage: 'Welche Körpermaße brauche ich zum Bestellen?',
        antwort: 'Für Oberteile: Oberweite (Damen) bzw. Brustumfang (Herren). Für Hosen: Taille und Hüfte (Damen) bzw. Bundweite (Herren), gegebenenfalls Innenbeinlänge. Für Kleider: Oberweite, Taille und Hüfte. Messen Sie mit einem weichen Maßband direkt auf der Haut oder dünner Unterwäsche — nicht über Pullover. Das Maßband sollte locker, aber ohne zu hängen, anliegen.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Konfektionsgröße und Normalgröße?',
        antwort: 'Konfektionsgrößen (DE 32 bis 52) sind die Standardgrößen, die auf durchschnittliche Körpermaße normgerecht ausgelegt sind. Daneben gibt es Kurzgrößen (halbe Zahl, z. B. 18, 19, 20 — für kleinere Personen), Langgrößen (76, 78 — für größere Personen) und Plus Sizes (ab DE 46/48). Bei Herren gibt es zusätzlich die Schlankgrößen (25–32) und die Untersetzt-Größen (50–64).',
      },
      {
        frage: 'Passt meine Größe bei verschiedenen Marken gleich?',
        antwort: 'Nein — leider nicht. Trotz DIN-Norm weichen Hersteller teils erheblich voneinander ab. Eine DE 38 bei H&M kann anders sitzen als eine DE 38 bei Zara oder Marc O\\\'Polo. Besonders Premium- und Design-Marken fallen oft enger aus. Lesen Sie immer die Maßangaben in der Produktbeschreibung und vergleichen Sie mit unserer Maßtabelle. Bei Unsicherheit: zwei Größen bestellen und die passendere behalten.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum Kleidergrößen international unterschiedlich sind',
        html: `<p>Eine Hose in Größe 40 trägt in den USA eine ganz andere Nummer — Kleidergrößen sind international nicht einheitlich. Jedes Land nutzt sein eigenes <strong>Größensystem</strong>: In Deutschland und der EU sind es die Konfektionsgrößen 32, 34, 36 und so weiter; die USA zählen bei Damen 0, 2, 4, das Vereinigte Königreich (UK) 4, 6, 8, und Italien (IT) verwendet wieder andere Nummern. Dieser Umrechner ordnet die Systeme einander zu.</p><p>Praktisch wird das vor allem beim <strong>Online-Shopping im Ausland</strong>: Wer in einem US- oder UK-Shop bestellt, muss seine deutsche Größe übersetzen. Der Rechner zeigt für eine eingegebene Größe sofort die Entsprechung in DE, EU, US, UK und IT — und kann aus Körpermaßen die passende Konfektionsgröße ableiten. Wichtig zu wissen: Diese Tabellen sind eine neutrale Maß-Zuordnung, kein Werturteil über Körper. Für Schuhe gilt ein eigenes System; dafür nutzen Sie den separaten Schuhgrößen-Umrechner. Mit DE, EU, US, UK und IT deckt der Rechner die im Online-Handel mit Abstand häufigsten Größensysteme ab.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Damen-Oberbekleidung: DE/EU ↔ US ↔ UK ↔ IT',
        kopf: ['DE / EU', 'US', 'UK', 'IT'],
        zeilen: [
          ['32', '0', '4', '38'],
          ['34', '2', '6', '40'],
          ['36', '4', '8', '42'],
          ['38', '6', '10', '44'],
          ['40', '8', '12', '46'],
          ['42', '10', '14', '48'],
          ['44', '12', '16', '50'],
          ['46', '14', '18', '52'],
          ['48', '16', '20', '54'],
          ['50', '18', '22', '56'],
          ['52', '20', '24', '58'],
        ],
        fussnote: 'Umrechnung der Damen-Konfektionsgrößen zwischen den gängigen Systemen. In Deutschland und der EU ist die Nummer identisch; die US-Größe liegt um 4 unter der UK-Größe, die italienische (IT) um 6 über der deutschen. Die Zuordnung ist eine neutrale Maß-Zuordnung und folgt der gängigen Branchenkonvention. Maßgeblich für den Kauf bleibt die Maßtabelle des jeweiligen Herstellers.',
      },
      {
        typ: 'tabelle',
        titel: 'Herren-Oberbekleidung: DE/EU ↔ US ↔ UK ↔ IT',
        kopf: ['DE / EU', 'US', 'UK', 'IT'],
        zeilen: [
          ['44', '34', '34', '44'],
          ['46', '36', '36', '46'],
          ['48', '38', '38', '48'],
          ['50', '40', '40', '50'],
          ['52', '42', '42', '52'],
          ['54', '44', '44', '54'],
          ['56', '46', '46', '56'],
          ['58', '48', '48', '58'],
          ['60', '50', '50', '60'],
          ['62', '52', '52', '62'],
        ],
        fussnote: 'Bei Herren-Oberbekleidung sind US- und UK-Größe identisch und liegen um 10 unter der deutschen Nummer; die italienische Größe entspricht der deutschen. Eine deutsche 50 ist also eine US/UK 40 und eine IT 50. Auch hier gilt: Die Zuordnung ist eine Orientierung, die konkrete Passform legt der Hersteller fest.',
      },
      {
        typ: 'text',
        titel: 'Wie man richtig misst',
        html: `<p>Damit die Umrechnung passt, kommt es auf korrekt genommene <strong>Körpermaße</strong> an. Gemessen wird mit einem flexiblen Maßband direkt am Körper, über dünner Kleidung oder der nackten Haut, ohne das Band zu straff zu ziehen. Drei Maße sind für Oberbekleidung entscheidend: <strong>Oberweite beziehungsweise Brustumfang</strong> (an der breitesten Stelle), <strong>Taillenumfang</strong> (an der schmalsten Stelle, meist etwas oberhalb des Bauchnabels) und <strong>Hüftumfang</strong> (an der breitesten Stelle des Gesäßes).</p><p>Bei Damen werden alle drei Maße verwendet, bei Herren vor allem Brust und Taille. Stehen Sie beim Messen aufrecht und entspannt, ohne den Bauch einzuziehen — sonst fällt das Kleidungsstück später zu eng aus. Am besten misst eine zweite Person, weil das Band so waagerecht bleibt. Notieren Sie die Werte in Zentimetern; mit ihnen findet der Rechner die nächstgelegene Konfektionsgröße. Diese Maße sind reine Zahlen zur Größenfindung — sie sagen nichts über Gesundheit oder Idealmaße aus, sondern dienen allein dazu, dass die Kleidung passt. Schon wenige Millimeter Unterschied können dabei über zwei benachbarte Größen entscheiden.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Damen: Körpermaße (cm) → DE-Größe',
        kopf: ['DE-Größe', 'Oberweite', 'Taille', 'Hüfte'],
        zeilen: [
          ['32', '76 cm', '60 cm', '84 cm'],
          ['34', '80 cm', '64 cm', '88 cm'],
          ['36', '84 cm', '68 cm', '92 cm'],
          ['38', '88 cm', '72 cm', '96 cm'],
          ['40', '92 cm', '76 cm', '100 cm'],
          ['42', '96 cm', '80 cm', '104 cm'],
          ['44', '100 cm', '85 cm', '108 cm'],
          ['46', '104 cm', '90 cm', '112 cm'],
          ['48', '110 cm', '96 cm', '116 cm'],
          ['50', '116 cm', '102 cm', '120 cm'],
          ['52', '122 cm', '108 cm', '124 cm'],
        ],
        fussnote: 'Zuordnung gemessener Körpermaße zur deutschen Konfektionsgröße bei Damen-Oberbekleidung. Liegen die Maße zwischen zwei Zeilen, wählt man im Zweifel die größere Größe. Deuten Oberweite, Taille und Hüfte auf unterschiedliche Größen, richtet man sich bei Oberteilen nach der Oberweite, bei Hosen und Röcken nach der Hüfte.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Aus Körpermaßen die Damengröße ableiten',
        schritte: [
          { label: 'Gemessene Oberweite', formel: '', ergebnis: '94 cm' },
          { label: 'Gemessene Taille', formel: '', ergebnis: '78 cm' },
          { label: 'Gemessene Hüfte', formel: '', ergebnis: '101 cm' },
          { label: 'Nächste Tabellengröße', formel: 'geringste Abweichung zu 92/76/100', ergebnis: 'DE 40' },
          { label: 'In anderen Systemen', formel: '', ergebnis: 'EU 40 · US 8 · UK 12 · IT 46' },
        ],
        fazit: 'Der Rechner vergleicht die eingegebenen Maße mit den Werten jeder Tabellenzeile und wählt die Größe mit der kleinsten durchschnittlichen Abweichung. Oberweite 94, Taille 78 und Hüfte 101 Zentimeter liegen am nächsten an der Zeile für DE 40 (92/76/100) — diese Größe wird empfohlen. Umgerechnet entspricht das EU 40, US 8, UK 12 und IT 46. Wenn die drei Maße auf unterschiedliche Größen deuten — etwa schmale Taille bei breiterer Hüfte — richtet sich Konfektionsware meist nach der Oberweite (bei Oberteilen) oder der Hüfte (bei Hosen und Röcken). In solchen Fällen kann es sinnvoll sein, zur größeren Größe zu greifen oder zwei Größen zu bestellen. Gemessen wird über dünner Kleidung an der jeweils breitesten beziehungsweise schmalsten Stelle. Wer regelmäßig im Ausland bestellt, notiert sich die eigene Größe am besten einmal in allen fünf Systemen und hat sie dann immer parat.',
      },
      {
        typ: 'tabelle',
        titel: 'Herren: Körpermaße (cm) → DE-Größe',
        kopf: ['DE-Größe', 'Brust', 'Taille'],
        zeilen: [
          ['44', '88 cm', '76 cm'],
          ['46', '92 cm', '80 cm'],
          ['48', '96 cm', '84 cm'],
          ['50', '100 cm', '88 cm'],
          ['52', '104 cm', '92 cm'],
          ['54', '108 cm', '96 cm'],
          ['56', '112 cm', '100 cm'],
          ['58', '116 cm', '104 cm'],
          ['60', '120 cm', '108 cm'],
          ['62', '124 cm', '112 cm'],
        ],
        fussnote: 'Zuordnung von Brust- und Taillenumfang zur deutschen Konfektionsgröße bei Herren-Oberbekleidung. Bei deutlich abweichenden Werten für Brust und Taille richtet sich Sakko- und Hemdgröße in der Regel nach dem Brustumfang. Für Hosen ist zusätzlich die Bundweite (in Zoll oder cm) und die Schrittlänge maßgeblich, die in dieser Tabelle nicht enthalten sind.',
      },
      {
        typ: 'text',
        titel: 'Sondergrößen und Buchstabengrößen',
        html: `<p>Neben den normalen Konfektionsgrößen gibt es <strong>Sondergrößen</strong> für unterschiedliche Körperproportionen. <strong>Kurzgrößen</strong> (oft mit „K" oder halbierter Nummer wie 19, 20, 21) sind für kleinere Personen geschnitten, <strong>Langgrößen</strong> für größere. <strong>Untergrößen</strong> wiederum sind etwas weiter geschnitten. Die Grundgröße bleibt dabei gleich — verändert wird nur die Länge oder Weite des Schnitts.</p><p>Verbreitet sind außerdem die internationalen <strong>Buchstabengrößen</strong> S, M, L und XL. Für sie gibt es allerdings keine exakte, einheitliche Umrechnung in deutsche Konfektionsgrößen — die Zuordnung schwankt von Marke zu Marke erheblich. Grob entspricht bei Damen S etwa der Größe 34 bis 36, M der 38 bis 40 und L der 42 bis 44, doch das ist nur eine Orientierung. Dieser Umrechner arbeitet deshalb mit den präzisen Nummerngrößen und den Körpermaßen statt mit Buchstaben. Im Zweifel gibt die Maßtabelle des jeweiligen Herstellers den verlässlichsten Anhaltspunkt. Bei Hosen kommen außerdem Bundweite und Schrittlänge ins Spiel, oft in Zoll angegeben — 32 Zoll Bundweite entsprechen etwa 81 Zentimetern.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kinder- und Jugendgrößen nach Körpergröße',
        kopf: ['Körpergröße', 'Kindergröße', 'ungefähres Alter'],
        zeilen: [
          ['86–92 cm', '92', '1,5–2 Jahre'],
          ['98–104 cm', '104', '3–4 Jahre'],
          ['110–116 cm', '116', '5–6 Jahre'],
          ['122–128 cm', '128', '7–8 Jahre'],
          ['134–140 cm', '140', '9–10 Jahre'],
          ['146–152 cm', '152', '11–12 Jahre'],
          ['158–164 cm', '164', '13–14 Jahre'],
          ['170–176 cm', '176', 'ab 15 Jahren'],
        ],
        fussnote: 'Bei Kinderkleidung entspricht die Größe nach DIN EN 13402 schlicht der Körpergröße in Zentimetern — Größe 140 passt also einem etwa 140 Zentimeter großen Kind. Die Altersangaben sind nur grobe Anhaltspunkte, da Kinder sehr unterschiedlich wachsen; entscheidend ist immer die gemessene Körpergröße, nicht das Alter. Dieser Rechner selbst rechnet Damen- und Herrengrößen um; die Kindergrößen sind hier zur Orientierung aufgeführt.',
      },
      {
        typ: 'checkliste',
        titel: 'Tipps für den sicheren Online-Kauf',
        punkte: [
          'Die Maßtabelle des jeweiligen Shops prüfen — sie hat immer Vorrang vor allgemeinen Umrechnungen.',
          'Die eigenen Körpermaße (Oberweite/Brust, Taille, Hüfte) in Zentimetern bereithalten.',
          'Bei ausländischen Shops das Größensystem beachten (US, UK und IT weichen ab).',
          'Zwischen zwei Größen im Zweifel die größere wählen.',
          'Material und Schnitt berücksichtigen: Stretch fällt enger, Oversized weiter aus.',
          'Produktbewertungen lesen — oft steht dort, ob ein Teil groß oder klein ausfällt.',
          'Rückgaberecht und Rücksendekosten vor der Bestellung prüfen.',
          'Bei Unsicherheit zwei Größen bestellen und die nicht passende zurücksenden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Größen variieren je nach Marke und Schnitt',
        text: 'So hilfreich Umrechnungstabellen sind — sie liefern immer nur einen Richtwert. Die tatsächliche Passform schwankt erheblich von Marke zu Marke und sogar von Modell zu Modell, weil Hersteller unterschiedliche Schnitte und Proportionen zugrunde legen. Dasselbe Etikett „Größe 40" kann bei zwei Marken spürbar unterschiedlich ausfallen. Maßgeblich ist deshalb immer die konkrete Maßtabelle des Herstellers für das jeweilige Kleidungsstück, nicht eine allgemeine Länderumrechnung. Diese Tabellen geben für jedes Produkt die genauen Zentimeterwerte an. Die Umrechnung auf dieser Seite ist eine neutrale Orientierung zwischen den Größensystemen und ersetzt nicht den Blick in die Hersteller-Angaben oder die Anprobe.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Eigene Maße notieren, Rückversand einplanen',
        text: 'Wer seine Körpermaße einmal sauber notiert — Oberweite oder Brust, Taille und Hüfte in Zentimetern — kann sie bei jeder Bestellung mit der Maßtabelle des Shops abgleichen und spart sich viel Rätselraten. Bewahren Sie die Werte zum Beispiel in den Notizen des Handys auf. Planen Sie bei Online-Bestellungen außerdem von vornherein einen möglichen Rückversand ein, gerade bei Grenzfällen zwischen zwei Größen: Lieber zwei Größen bestellen, in Ruhe anprobieren und die nicht passende zurückschicken, als ein zu enges oder zu weites Teil zu behalten. Das gilt besonders bei Marken, deren Passform man noch nicht kennt. Viele Shops bieten zudem einen Größenberater an, der nach Eingabe weniger Maße eine Empfehlung gibt — ein nützlicher zweiter Abgleich neben diesem Umrechner.',
      },
    ],
    quellen: [
      { titel: 'DIN EN 13402 — Größenbezeichnung von Bekleidung', hinweis: 'Technische Norm zur Kennzeichnung von Konfektionsgrößen nach Körpermaßen; Grundlage der Maß-Zuordnung.' },
      { titel: 'Methodik der Umrechnung', hinweis: 'Mapping-Tabellen DE/EU/US/UK/IT sowie Zuordnung gemessener Körpermaße (Oberweite/Brust, Taille, Hüfte) zur nächstgelegenen Konfektionsgröße. Richtwerte, herstellerabhängig.' },
    ],
  },
  {
    slug: 'reisekosten-rechner',
    letzteAktualisierung: '2026-12-24',
    titel: 'Reisekosten-Rechner',
    beschreibung: 'Reisekosten berechnen: Gesamtbudget für Anreise, Unterkunft, Essen und Aktivitäten planen.',
    kategorie: 'Alltag & Leben',
    kategorieSlug: 'alltag',
    metaTitle: 'Reisekosten-Rechner — Urlaub-Budget planen',
    metaDescription: 'Reisekosten kostenlos berechnen — Anreise, Unterkunft, Verpflegung und Aktivitäten. Budget pro Person und Tag mit Kostenaufteilung.',
    keywords: ['reisekosten rechner', 'urlaub budget', 'reisebudget planen', 'urlaubskosten', 'reise kosten berechnen', 'urlaub kosten pro tag'],
    icon: '✈️',
    beispiel: `7 Nächte, 2 Personen, Auto (500 km, ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l): Anreise ${eur(RK_ANREISE)} €, Unterkunft 560 €, Verpflegung 800 €, Aktivitäten 320 € = ${eurP(RK_GESAMT)} € (${eur(RK_GESAMT / 2)} €/Pers.).`,
    faq: [
      {
        frage: 'Wie genau ist die Berechnung?',
        antwort: 'Der Rechner liefert eine solide Planungsgrundlage. Die tatsächlichen Kosten können 10–20 % abweichen — durch Trinkgelder, spontane Ausgaben, Währungsschwankungen oder günstigere Angebote. Planen Sie einen Puffer von 10–15 % ein, dann sind Sie auf der sicheren Seite.',
      },
      {
        frage: 'Werden Autokosten nur als Sprit berechnet?',
        antwort: `Ja — der Rechner kalkuliert Spritkosten plus Maut/Vignette. Mit Verschleiß, Versicherung und Wertverlust kostet ein Auto deutlich mehr: Für einen neuen ${ADAC_AUTOKOSTEN.golf.name} nennt der ADAC ${Math.round(ADAC_AUTOKOSTEN.golf.centProKm)} Cent pro Kilometer, für das günstigste Modell der Übersicht ${Math.round(ADAC_AUTOKOSTEN.guenstigstes.centProKm)} Cent (${ADAC_AUTOKOSTEN.stand}). Für einen fairen Vergleich mit Bahn oder Flug sollten Sie die Vollkosten berücksichtigen.`,
      },
      {
        frage: 'Was kostet ein Urlaub pro Person und Tag?',
        antwort: 'Im Haupturlaub 2025 waren es im Schnitt 130 €, so die Deutsche Tourismusanalyse 2026. In Deutschland waren es 122 €, in Kroatien 97 €, in der Türkei 108 €, in Italien 136 €, in Spanien 143 €, in Griechenland 147 € und bei Fernreisen 141 €. Gemeint sind die gesamten Ausgaben geteilt durch die Reisetage, die Anreise steckt also mit drin.',
      },
      {
        frage: 'Wie kann ich bei der Anreise sparen?',
        antwort: 'Den Super Sparpreis der Bahn früh buchen (auf kurzen Strecken ab 6,99 €, Stand November 2026) oder Flüge über Vergleichsportale suchen (Skyscanner, Google Flights). Beim Auto: Mitfahrer einladen und Kosten teilen. Fernbusse sind oft am günstigsten. Wer beim Datum flexibel ist, spart: Schon ein Tag Unterschied kann den Flugpreis deutlich senken.',
      },
      {
        frage: 'Wird die Reiseversicherung pro Person berechnet?',
        antwort: 'Nein — die Versicherung wird als Gesamtbetrag eingegeben. Viele Reiseversicherungen gelten pro Familie oder Gruppe. Eine gute Auslandskrankenversicherung kostet laut Finanztip 10 bis 30 € im Jahr. Für den Reiserücktritt nennt der ADAC bei 1.000 € Reisepreis einen Jahresbeitrag ab 31,70 €, also gut 3 %. Bei der Kostenaufteilung wird die Versicherung auf alle Personen umgelegt.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was alles in ein Reisebudget gehört',
        html: `<p>Ein realistisches Reisebudget besteht aus weit mehr als dem Flug- oder Hotelpreis. Die fünf großen Blöcke sind <strong>Anreise</strong> (Sprit und Maut beim Auto oder Ticketpreis bei Bahn und Flug), <strong>Unterkunft</strong> pro Nacht, <strong>Verpflegung</strong>, <strong>Aktivitäten</strong> samt Eintritten und eine eventuelle <strong>Reiseversicherung</strong>. Dazu kommt ein Puffer für Unvorhergesehenes. Erst wenn alle Posten zusammenstehen, wird sichtbar, was eine Reise tatsächlich kostet.</p><p>Dieser Rechner führt diese Bausteine zusammen und zeigt die Kosten als Gesamtsumme, pro Person und pro Tag — mit einer Aufteilung der einzelnen Blöcke. So lässt sich das Urlaubsbudget vorab planen, statt am Ende der Reise überrascht zu werden. Wichtig: Es geht hier um die <strong>private Urlaubsplanung</strong>, nicht um steuerliche Reisekosten oder Dienstreisen. Wer die Reise in seine gesamten Monatsausgaben einordnen möchte, nutzt ergänzend den <a href="/alltag/budget-rechner">Budget-Rechner</a> und plant die Rücklage rechtzeitig ein. So wird aus einer groben Schätzung im Kopf eine belastbare Zahl, mit der sich Ziel, Dauer und Komfort der Reise bewusst abwägen lassen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kostenposten des Beispiels aufgeschlüsselt',
        kopf: ['Posten', 'Berechnung', 'Betrag'],
        zeilen: [
          ['Anreise (Auto)', `Sprit hin+rück ${eur(RK_SPRIT)} € + Maut ${eur(RK_MAUT)} €`, `${eur(RK_ANREISE)} €`],
          ['Unterkunft', '80 €/Nacht × 7 Nächte', '560,00 €'],
          ['Verpflegung', '50 € × 2 Personen × 8 Tage', '800,00 €'],
          ['Aktivitäten', '20 € × 2 Personen × 8 Tage', '320,00 €'],
          ['Gesamt', 'Summe aller Posten', `${eurP(RK_GESAMT)} €`],
          ['Pro Person', `${eurP(RK_GESAMT)} € ÷ 2`, `${eurP(RK_GESAMT / 2)} €`],
        ],
        fussnote: 'Das Beispiel rechnet eine Woche zu zweit mit dem Auto. Auffällig ist, dass Verpflegung und Aktivitäten über die Tage und Personen laufen — und Tage hier Nächte plus eins bedeuten, weil An- und Abreisetag mitzählen. Bei sieben Nächten sind das acht Tage. Deshalb ist die Verpflegung mit 800 € der größte Einzelposten, noch vor der Unterkunft. Genau diese Aufschlüsselung hilft, den richtigen Hebel zu finden: Wer hier sparen will, setzt eher bei der täglichen Verpflegung an als bei der einmaligen Anreise. Würde man stattdessen vier statt zwei Personen eintragen, verdoppelten sich Verpflegung und Aktivitäten, während Anreise und Unterkunft gleich blieben — der Kostenvorteil pro Kopf wächst also mit der Gruppengröße.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wie die Anreisekosten mit dem Auto entstehen',
        schritte: [
          { label: 'Strecke hin und zurück', formel: '500 km × 2', ergebnis: '1.000 km' },
          { label: 'Spritverbrauch gesamt', formel: '1.000 km × 7 l/100 km', ergebnis: '70 Liter' },
          { label: 'Spritkosten', formel: `${RK_LITER} l × ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l`, ergebnis: `${eur(RK_SPRIT)} €` },
          { label: 'Maut / Vignette', formel: '', ergebnis: '30,00 €' },
          { label: 'Anreise gesamt', formel: `${eur(RK_SPRIT)} + ${eur(RK_MAUT, 0)}`, ergebnis: `${eur(RK_ANREISE)} €` },
        ],
        fazit: `Die Autoanreise rechnet der Rechner als Hin- und Rückfahrt: 500 km einfache Strecke werden zu 1.000 km, bei 7 Litern Verbrauch je 100 km sind das 70 Liter, die bei ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l rund ${eur(RK_SPRIT)} € kosten. Mit ${eur(RK_MAUT, 0)} € Maut ergeben sich ${eur(RK_ANREISE)} €. Wichtig zu wissen: Hier zählen nur die reinen Spritkosten plus Maut. Verschleiß, Wertverlust und Versicherung sind nicht enthalten. Rechnet man sie mit, nennt der ADAC für einen neuen ${ADAC_AUTOKOSTEN.golf.name} ${Math.round(ADAC_AUTOKOSTEN.golf.centProKm)} Cent je Kilometer und für das günstigste Modell der Übersicht ${Math.round(ADAC_AUTOKOSTEN.guenstigstes.centProKm)} Cent (${ADAC_AUTOKOSTEN.stand}). Für einen fairen Vergleich mit Bahn oder Flug sollte man das im Hinterkopf behalten. Zu zweit oder zu viert bleibt das Auto trotzdem oft günstig, weil sich die Anreisekosten auf alle Mitfahrenden verteilen.`,
      },
      {
        typ: 'tabelle',
        titel: 'Was ein Haupturlaub je nach Ziel kostet',
        kopf: ['Reiseziel', 'Ø Kosten pro Person', 'Einordnung'],
        zeilen: [
          ['Inland (Deutschland)', '1.170 €', 'günstigster Schnitt'],
          ['Österreich', '1.183 €', 'preiswertes Nachbarland'],
          ['Kroatien', '1.303 €', 'beliebtes Mittelmeerziel'],
          ['Italien', '1.672 €', 'oberes Mittelfeld'],
          ['Türkei', '1.766 €', 'oft als Pauschalreise'],
          ['Griechenland', '1.872 €', 'teuerstes Mittelmeerziel'],
          ['Fernreise', '2.673 €', 'höchste Kosten je Person'],
        ],
        fussnote: 'Die Werte stammen aus der 42. Deutschen Tourismusanalyse 2026 und beziehen sich auf den Haupturlaub pro Person, inklusive Anreise, Unterkunft und Verpflegung. Sie zeigen, dass das Reiseziel den größten Einzelhebel auf die Gesamtkosten hat: Zwischen einem Inlandsurlaub und einer Fernreise liegen im Schnitt mehr als 1.500 € pro Person. Innerhalb Europas ist die Spanne kleiner, aber spürbar — wer flexibel beim Ziel ist, kann allein durch die Wahl des Landes mehrere Hundert Euro sparen, ohne beim Komfort Abstriche zu machen. Zu beachten ist, dass diese Durchschnitte über alle Reisestile mitteln — ein Sparurlaub in Griechenland kann günstiger ausfallen als eine Komfortreise nach Österreich.',
      },
      {
        typ: 'statistik',
        titel: 'Der deutsche Reisemarkt in Zahlen',
        werte: [
          { label: 'Ø Haupturlaub 2025', wert: '1.636 €/Person', hinweis: 'Rekordwert, +92 € gegenüber 2024' },
          { label: 'Tageskosten im Schnitt', wert: '130 €/Person', hinweis: '2015 noch 88 €; Fernreise 141 €' },
          { label: 'Durchschnittliche Reisedauer', wert: '12,6 Tage', hinweis: 'Haupturlaub 2025' },
          { label: 'Mindestens eine 5-tägige Reise', wert: '64 %', hinweis: 'der Befragten 2025' },
          { label: 'Mehrfach verreist', wert: '44 %', hinweis: 'mehr als eine längere Reise im Jahr' },
          { label: 'Reiseziel im Inland', wert: '35 %', hinweis: 'beliebtestes Einzelziel der Deutschen' },
          { label: 'Reisen außerhalb Europas', wert: '17 %', hinweis: 'höhere Anreise- und Nebenkosten' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Anreise mit dem Auto gegen Bahn oder Flug',
        spalteA: 'Auto',
        spalteB: 'Bahn / Flug',
        zeilen: [
          { kriterium: 'Kostenlogik', a: 'Sprit + Maut, unabhängig von der Personenzahl', b: 'fester Preis pro Person' },
          { kriterium: '1 Person', a: 'voller Spritpreis allein', b: 'oft günstiger, vor allem mit Sparpreis' },
          { kriterium: '2–4 Personen', a: 'Kosten teilen sich, meist am günstigsten', b: 'Preis vervielfacht sich pro Kopf' },
          { kriterium: 'Flexibilität', a: 'hoch, jederzeit losfahren, Gepäck frei', b: 'an Fahrplan und Gepäckgrenzen gebunden' },
          { kriterium: 'Vor Ort', a: 'Wagen verfügbar, aber Parkkosten', b: 'Mietwagen oder Nahverkehr nötig' },
          { kriterium: 'Zeit & Komfort', a: 'lange Strecken anstrengend', b: 'schnell und entspannter, kein Fahren' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Zusatzkosten, die das Budget sprengen',
        text: 'Die Hauptposten sind schnell kalkuliert — die Überraschungen lauern im Kleingedruckten. Häufig vergessen werden: eine Reiserücktritts- und Auslandskrankenversicherung (zusammen oft 30–80 €), die Kurtaxe an vielen Urlaubsorten (1–4 € pro Person und Tag), Parkgebühren am Flughafen oder Hotel, Roaming-Kosten außerhalb der EU, die Kaution und Vollkasko beim Mietwagen sowie Trinkgelder, die in manchen Ländern fest erwartet werden. Auch Gepäck- und Sitzplatzgebühren bei Billigflügen und die Wechselkurs-Aufschläge beim Geldabheben im Ausland summieren sich. Wer einen Puffer von 10–15 % auf die Gesamtsumme einplant, fängt diese Posten ab und muss im Urlaub nicht knausern. Es lohnt sich, die typischen Zusatzkosten des konkreten Ziels vorab kurz zu recherchieren — gerade Kurtaxe, Roaming und Mietwagen-Selbstbeteiligung werden oft erst vor Ort sichtbar. Eine gute Reisekreditkarte ohne Fremdwährungsgebühr spart außerhalb der Eurozone zusätzlich bares Geld.',
      },
      {
        typ: 'tabelle',
        titel: 'Tagesbudget je nach Reisestil (Richtwerte)',
        kopf: ['Reisestil', 'Pro Person und Tag', 'Typisch dafür'],
        zeilen: [
          ['Sparreise', '~70 €', 'Hostel, Selbstverpflegung, kostenlose Highlights'],
          ['Mittelklasse', '~130 €', 'Budget-Hotel, Mischung aus Kochen und Restaurant'],
          ['Komfort', '200 €+', 'gutes Hotel, Restaurants, viele Aktivitäten'],
        ],
        fussnote: 'Das Tagesbudget umfasst Unterkunft, Verpflegung und Aktivitäten, aber nicht die einmalige Anreise. Die drei Stufen sind Richtwerte dieser Seite, keine Erhebung. Zum Vergleich: Die Tourismusanalyse kommt für den Haupturlaub 2025 auf 130 € pro Person und Tag, dort steckt die Anreise aber mit drin. Nach oben ist die Spanne offen — in teuren Städten oder bei gehobenem Anspruch sind auch 250 € und mehr schnell erreicht. Nach unten lässt sich mit Ferienwohnung, Selbstverpflegung und kostenlosen Sehenswürdigkeiten viel bewegen. Der größte Unterschied entsteht meist bei der Verpflegung: Wer überwiegend selbst kocht statt auswärts zu essen, halbiert diesen Posten oft. Auch innerhalb desselben Ziels lässt sich der Reisestil frei wählen — ein Sparreisender und ein Komfortreisender können im selben Land Welten an Tagesbudget auseinanderliegen.',
      },
      {
        typ: 'checkliste',
        titel: 'Reisekosten senken — ohne Verzicht auf Urlaub',
        punkte: [
          'In der Nebensaison reisen — Unterkunft und Flug sind dann oft deutlich günstiger als in den Ferien.',
          'Flüge und Hotels früh buchen, idealerweise drei bis sechs Monate vorher, und flexible Reisedaten nutzen.',
          'Ferienwohnung statt Hotel wählen, gerade für Familien und Gruppen — mit Küche sinken die Essenskosten deutlich.',
          'Bei der Autoanreise Mitfahrende einplanen, um die Spritkosten pro Kopf zu senken.',
          'Lokale Supermärkte und Märkte statt Touristenrestaurants nutzen, zumindest für einen Teil der Mahlzeiten.',
          'Pauschalreise und Einzelbuchung gegenrechnen — mal ist das Paket günstiger, mal die freie Kombination.',
          'City-Cards für Nahverkehr und Sehenswürdigkeiten prüfen, wenn viele Eintritte geplant sind.',
          'Eine Reisekreditkarte ohne Fremdwährungsgebühr nutzen, um beim Bezahlen im Ausland nicht draufzuzahlen.',
        ],
      },
      {
        typ: 'text',
        titel: 'Anreise und Fremdwährung clever planen',
        html: `<p>Zwei Posten lassen sich mit etwas Vorbereitung gut steuern. Bei der <strong>Anreise mit dem Auto</strong> hängen die Spritkosten direkt von Strecke, Verbrauch und Spritpreis ab — wer die echte Distanz und einen realistischen Literpreis ansetzt, plant genauer. Die reinen Spritkosten für eine Strecke lassen sich vorab mit dem <a href="/auto/spritkosten-rechner">Spritkosten-Rechner</a> abschätzen und dann im Reisebudget berücksichtigen.</p><p>Bei Reisen außerhalb der Eurozone kommt die <strong>Fremdwährung</strong> ins Spiel. Wechselkurse und die Gebühren beim Abheben oder Bezahlen im Ausland können mehrere Prozent ausmachen. Wer den ungefähren Betrag in Landeswährung kennt, vermeidet böse Überraschungen — eine schnelle Umrechnung liefert der <a href="/alltag/waehrungsrechner">Währungsrechner</a>. So bleibt das Urlaubsbudget auch dann belastbar, wenn vor Ort in einer anderen Währung bezahlt wird, und man behält den Überblick über die tatsächlichen Ausgaben. Ein guter Richtwert: Statt am Flughafen zu schlechten Kursen zu wechseln, hebt man besser direkt vor Ort am Geldautomaten ab — am günstigsten mit einer Karte ohne Fremdwährungsgebühr.</p>`,
      },
      {
        typ: 'text',
        titel: 'Mit Budget-Disziplin entspannt verreisen',
        html: `<p>Ein geplantes Reisebudget wirkt am besten, wenn es vor der Buchung steht — nicht erst, wenn die Kreditkartenabrechnung kommt. Sinnvoll ist, einen Gesamtbetrag festzulegen und ihn auf die Posten und Reisetage herunterzubrechen. Eine einfache <strong>Tageskasse</strong> vor Ort hilft, den Rahmen zu halten, ohne ständig nachrechnen zu müssen.</p><p>Damit der Urlaub das übrige Budget nicht aus der Bahn wirft, lohnt sich eine <strong>Urlaubsrücklage</strong>, die übers Jahr verteilt aufgebaut wird. Schon ein fester Monatsbetrag summiert sich: Wer den Ø-Haupturlaub von gut 1.600 € pro Person anpeilt, legt dafür rund 135 € im Monat zurück. Wie eine solche Rücklage anwächst, lässt sich mit dem <a href="/finanzen/sparrechner">Sparrechner</a> durchspielen. So wird die Reise schon bezahlt, bevor sie beginnt — und der Urlaub bleibt frei von finanziellem Nachklang. Wer den Sparbetrag per Dauerauftrag automatisiert, merkt die Belastung kaum und steht im Sommer mit gefüllter Reisekasse da, ganz ohne Kreditkartenstress im Herbst.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte statt Festpreis',
        text: 'Die genannten Durchschnitte stammen aus der 42. Deutschen Tourismusanalyse 2026 und dienen der Einordnung. Die tatsächlichen Reisekosten variieren stark nach Ziel, Saison, Komfortanspruch und Buchungszeitpunkt — derselbe Urlaub kann je nach Woche und Anbieter mehrere Hundert Euro auseinanderliegen. Der Rechner bildet ausschließlich die von Ihnen eingegebenen Werte ab und versteht sich als Planungshilfe, nicht als Reiseangebot oder Preisgarantie. Es geht um die private Urlaubsplanung, nicht um steuerlich absetzbare Reisekosten, Verpflegungsmehraufwand oder Dienstreisepauschalen — dafür gelten eigene Regeln und eigene Pauschbeträge, die dieser Rechner bewusst nicht abbildet. Verbindlich sind am Ende immer die konkreten Preise von Unterkunft, Transport und Anbietern zum Zeitpunkt Ihrer Buchung. Sehen Sie die berechnete Summe daher als Orientierungsrahmen, an dem Sie Angebote messen, und nicht als feste Reisekasse — ein Puffer für Spontanes gehört bei jeder Reise dazu.',
      },
    ],
    quellen: [
      { titel: '42. Deutsche Tourismusanalyse 2026 (BAT-Stiftung für Zukunftsfragen)', url: 'https://www.stiftungfuerzukunftsfragen.de/42-deutsche-tourismusanalyse-2026/', hinweis: 'Ø Haupturlaub 1.636 €/Person (2025), Inland 1.170 €, Fernreise 2.673 €, Tageskosten Ø 130 €. Repräsentative Befragung >3.000 Personen.' },
      { titel: 'Tourismusanalyse: Reisekosten nach Zielen 2025', hinweis: 'Pro-Person-Kosten u. a. Griechenland 1.872 €, Türkei 1.766 €, Italien 1.672 €, Kroatien 1.303 €, Österreich 1.183 €.' },
      { titel: 'ADAC: Autokostenübersicht', url: ADAC_AUTOKOSTEN.url, hinweis: `Vollkosten je Kilometer, Stand ${ADAC_AUTOKOSTEN.stand}` },
      { titel: 'Finanztip: Auslandskrankenversicherung', url: 'https://www.finanztip.de/krankenversicherung/auslandsreisekrankenversicherung/', hinweis: 'gute Tarife für 10 bis 30 € im Jahr' },
      { titel: 'ADAC: Was ist eine Reiserücktrittsversicherung?', url: 'https://www.adac.de/produkte/versicherungen/ratgeber/was-ist-eine-reiseruecktrittsversicherung/', hinweis: 'Jahresbeitrag ab 31,70 € bei 1.000 € Versicherungssumme, November 2025' },
      { titel: 'Reisekosten-Methodik', hinweis: 'Gesamt = Anreise (Sprit hin+rück + Maut) + Unterkunft × Nächte + (Verpflegung + Aktivitäten) × Personen × Tage + Versicherung. Tage = Nächte + 1. Richtwerte, kein Reiseangebot.' },
    ],
  },
  {
    slug: 'zeitwert-rechner',
    letzteAktualisierung: '2026-09-02',
    titel: 'Zeitwert-Rechner',
    beschreibung: 'Zeitwert gebrauchter Gegenstände und Fahrzeuge berechnen: Restwert nach Alter, Nutzungsdauer und Zustand — für Versicherung, Verkauf oder Schadensersatz.',
    kategorie: 'Alltag & Leben',
    kategorieSlug: 'alltag',
    metaTitle: 'Zeitwert-Rechner — Restwert nach AfA-Tabelle',
    metaDescription: 'Zeitwert kostenlos berechnen — Auto, Elektronik, Möbel. Restwert nach Alter, Nutzungsdauer und Zustand, Nutzungsdauern nach amtlicher AfA-Tabelle.',
    keywords: ['zeitwert rechner', 'restwert berechnen', 'wertverlust', 'zeitwert möbel', 'zeitwert elektronik', 'lineare abschreibung', 'gebrauchtwert', 'zeitwert auto', 'zeitwert fahrzeug', 'restwert auto berechnen'],
    icon: '📦',
    beispiel: 'Pkw 30.000 €, 3 Jahre alt, Nutzungsdauer 6 Jahre (AfA 4.2.1), Zustand gut (75 %): Zeitwert = (30.000 − 15.000) × 0,75 = 11.250 €.',
    faq: [
      {
        frage: 'Wie berechnet man den Zeitwert?',
        antwort: 'Zeitwert = Neupreis minus jährlicher Wertverlust mal Alter, das Ergebnis multipliziert mit dem Zustandsfaktor. Bei einem Fernseher für 800 €, 4 Jahre alt, Nutzungsdauer 7 Jahre (AfA-Tabelle 6.14.4), Zustand gut: Der jährliche Wertverlust beträgt 800 ÷ 7 = 114,29 €, nach 4 Jahren bleiben 342,86 € linearer Zeitwert, mal 0,75 ergibt 257,14 €. Wichtig ist die Reihenfolge: Erst am Ende wird gerundet. Wer den Zwischenwert rundet, landet ein paar Cent daneben.',
      },
      {
        frage: 'Welche Nutzungsdauer soll ich wählen?',
        antwort: 'Die Auswahlliste im Rechner folgt der amtlichen AfA-Tabelle „AV" des Bundesfinanzministeriums: Pkw und Kombi 6 Jahre (Fundstelle 4.2.1), Motorrad und Fahrrad 7 (4.2.2), Wohnmobil und Wohnwagen 8 (4.2.9), PC und Notebook 3 (6.14.3.2), Kamera, Fernseher und Audiogeräte 7 (6.14.4), Kühlschrank und Waschmaschine 10 (7.7 und 7.2.10), Büromöbel 13 (6.15). Die Einbauküche mit 15 Jahren ist ein Erfahrungswert — die Tabelle führt sie nicht. Für Steuer und Buchhaltung gelten die Tabellenwerte; wer für einen privaten Verkauf schätzt, darf kürzer ansetzen, denn das ergibt einen niedrigeren und meist realistischeren Wert.',
      },
      {
        frage: 'Was zahlt die Versicherung — Zeitwert oder Neuwert?',
        antwort: 'Das hängt von Ihrem Vertrag ab. Die meisten Hausratversicherungen erstatten den Neuwert (Wiederbeschaffungspreis), wenn eine Neuwertklausel vereinbart ist. Ohne Neuwertklausel erhalten Sie nur den Zeitwert. Prüfen Sie Ihre Police — der Unterschied kann erheblich sein.',
      },
      {
        frage: 'Ist der Zeitwert dasselbe wie der Verkaufspreis?',
        antwort: 'Nicht unbedingt. Der Zeitwert ist ein rechnerischer Wert nach linearer Abschreibung. Der Verkaufspreis richtet sich nach Angebot und Nachfrage. Apple-Produkte erzielen auf dem Gebrauchtmarkt oft höhere Preise als der rechnerische Zeitwert, während No-Name-Elektronik oft weniger einbringt.',
      },
      {
        frage: 'Was passiert nach Ende der Nutzungsdauer?',
        antwort: 'Der rechnerische Zeitwert ist dann 0 €. Das bedeutet nicht, dass der Gegenstand wertlos ist — ein 12 Jahre alter Massivholztisch kann noch lange nutzbar und auf dem Gebrauchtmarkt gefragt sein. Die lineare Abschreibung ist ein Rechenmodell, kein Abbild der Realität.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist der Zeitwert?',
        html: `<p>Der <strong>Zeitwert</strong> eines Gegenstands ist sein aktueller Wert unter Berücksichtigung von Alter und Nutzung — also das, was er heute noch wert ist, nicht was er neu gekostet hat. Drei Begriffe gehören zusammen: Der <strong>Neuwert</strong> (oder Neupreis) ist der Anschaffungspreis. Der <strong>Zeitwert</strong> ist der durch Abnutzung verringerte aktuelle Wert. Der <strong>Restwert</strong> bezeichnet den verbleibenden Wert am Ende der geplanten Nutzungsdauer.</p><p>Dieser Rechner schätzt den Zeitwert von <strong>privatem Hausrat und Geräten</strong> — Möbel, Elektronik, Haushaltsgeräte — über eine einfache lineare Wertminderung plus einen Zustandsfaktor. Das ist nützlich bei der Hausratversicherung, im Schadensfall oder beim Gebrauchtverkauf. <strong>Wichtig zur Abgrenzung:</strong> Das ist kein Steuerthema. Die steuerliche Abschreibung von Anlagegütern (AfA nach § 7 EStG) für Betriebe und Vermieter folgt eigenen Regeln und Tabellen — dafür gibt es den AfA-Rechner. Hier geht es um den Alltagswert eines gebrauchten Gegenstands, nicht um Steuern. Für den steuerlichen Fall — etwa die Abschreibung eines Arbeitsmittels — verweist der Rechner bewusst auf den AfA-Rechner.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Typische Nutzungsdauern je Kategorie',
        werte: [
          { label: 'Elektronik', wert: '3 Jahre', hinweis: 'Smartphone, Laptop, Fernseher' },
          { label: 'Möbel (günstig)', wert: '5 Jahre' },
          { label: 'Möbel (hochwertig)', wert: '8 Jahre' },
          { label: 'Haushaltsgroßgeräte', wert: '10 Jahre', hinweis: 'Waschmaschine, Kühlschrank' },
          { label: 'Einbauküche', wert: '15 Jahre' },
        ],
      },
      {
        typ: 'text',
        titel: 'Lineare Abschreibung — gleichmäßiger Wertverlust',
        html: `<p>Die einfachste und gebräuchlichste Methode ist die <strong>lineare Wertminderung</strong>: Der Gegenstand verliert in jedem Jahr denselben Betrag an Wert. Diesen jährlichen Wertverlust erhält man, indem man den Neupreis durch die erwartete Nutzungsdauer teilt. Ein Möbelstück für 1.200 Euro mit acht Jahren Nutzungsdauer verliert demnach 150 Euro pro Jahr.</p><p>Der Zeitwert nach einer bestimmten Zeit ist dann der Neupreis minus dem Wertverlust mal dem Alter. Nach drei Jahren sind das 1.200 minus 450, also 750 Euro. Die Wertminderung läuft linear bis auf null am Ende der Nutzungsdauer — das Modell unterstellt keinen Restwert-Sockel, wie ihn manche Sachen behalten. Entscheidend ist die realistisch gewählte <strong>Nutzungsdauer</strong>: Elektronik altert schnell (oft drei Jahre), eine hochwertige Küche hält fünfzehn. Der Rechner bietet hier feste Stufen von 3, 5, 8, 10 und 15 Jahren sowie eine eigene Angabe. Diese Stufen orientieren sich an typischen Produktgruppen, ersetzen aber nicht die Einschätzung des konkreten Falls — robustes Massivholz hält oft länger als die Pauschale, schnelllebige Technik manchmal kürzer.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Linearer Zeitwert eines Möbelstücks',
        schritte: [
          { label: 'Neupreis', formel: '', ergebnis: '1.200 €' },
          { label: 'Nutzungsdauer (Möbel hochwertig)', formel: '', ergebnis: '8 Jahre' },
          { label: 'Jährlicher Wertverlust', formel: '1.200 € ÷ 8', ergebnis: '150 €/Jahr' },
          { label: 'Alter', formel: '', ergebnis: '3 Jahre' },
          { label: 'Linearer Zeitwert', formel: '1.200 − 150 × 3', ergebnis: '750 €' },
        ],
        fazit: 'Ein hochwertiges Möbelstück für 1.200 Euro mit einer Nutzungsdauer von acht Jahren verliert linear 150 Euro pro Jahr. Nach drei Jahren beträgt der lineare Zeitwert 750 Euro — der Gegenstand hat also 450 Euro an Wert verloren und 62,5 Prozent seines Neupreises behalten. Diese Rechnung berücksichtigt nur das Alter, noch nicht den konkreten Zustand. Bis zum Ende der acht Jahre sinkt der lineare Zeitwert gleichmäßig weiter bis auf null. Würde man eine kürzere Nutzungsdauer ansetzen — etwa bei Elektronik mit drei Jahren — wäre der Wertverlust pro Jahr entsprechend höher und der Zeitwert nach derselben Zeit deutlich niedriger. Bei drei Jahren Nutzungsdauer wäre der jährliche Verlust 400 Euro und der Zeitwert nach drei Jahren bereits null. Die gewählte Nutzungsdauer ist damit der wichtigste Stellhebel der Rechnung.',
      },
      {
        typ: 'text',
        titel: 'Der Zustandsfaktor — gleiches Alter, anderer Wert',
        html: `<p>Zwei gleich alte Gegenstände können sehr unterschiedlich erhalten sein. Deshalb ergänzt der Rechner die reine Altersrechnung um einen <strong>Zustandsfaktor</strong>, der den linearen Zeitwert zusätzlich anpasst. Ein pfleglich behandeltes Sofa ist mehr wert als ein gleich altes mit Flecken und durchgesessenen Polstern.</p><p>Der Rechner bietet fünf Stufen: <strong>sehr gut</strong> (Faktor 0,9), <strong>gut</strong> (0,75), <strong>gebraucht</strong> (0,6), <strong>stark gebraucht</strong> (0,4) und <strong>mangelhaft</strong> (0,2). Der zustandsbereinigte Zeitwert ist einfach der lineare Zeitwert multipliziert mit diesem Faktor. Aus 750 Euro linearem Zeitwert werden bei gutem Zustand (0,75) also 562,50 Euro. Der Faktor bildet ab, was im Gebrauchtmarkt selbstverständlich ist: Der Zustand schlägt sich direkt im Preis nieder. Selbst ein junger Gegenstand in mangelhaftem Zustand kann so stark an Wert verlieren — und ein gepflegter älterer mehr behalten, als das Alter allein vermuten ließe. Der Faktor wirkt dabei immer auf den bereits altersgeminderten Wert, nicht auf den Neupreis; Alter und Zustand werden also nacheinander angewendet.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Zustandsbereinigter Zeitwert',
        schritte: [
          { label: 'Linearer Zeitwert (aus Schritt zuvor)', formel: '', ergebnis: '750 €' },
          { label: 'Zustand', formel: 'Gut', ergebnis: 'Faktor 0,75' },
          { label: 'Zustandsbereinigter Zeitwert', formel: '750 € × 0,75', ergebnis: '562,50 €' },
          { label: 'Restwert in Prozent', formel: '562,50 ÷ 1.200', ergebnis: '46,9 %' },
        ],
        fazit: 'Der Zustand passt den Zeitwert zusätzlich an. Das Möbelstück mit linearem Zeitwert von 750 Euro ist in gutem, aber nicht neuwertigem Zustand — Faktor 0,75. Multipliziert ergibt das einen zustandsbereinigten Zeitwert von 562,50 Euro, also rund 46,9 Prozent des Neupreises. Wäre es in sehr gutem Zustand (Faktor 0,9), läge der Wert bei 675 Euro; bei mangelhaftem Zustand (0,2) nur noch bei 150 Euro. Derselbe Gegenstand im selben Alter kann je nach Pflege also stark unterschiedlich bewertet werden. Genau das macht den Zustandsfaktor wichtig — er bringt die nüchterne Altersrechnung näher an den tatsächlichen Marktwert. Für eine faire Einschätzung sollte man den Zustand ehrlich und nicht zu optimistisch wählen. Im Gebrauchtmarkt entscheidet er oft stärker über den erzielbaren Preis als ein oder zwei Jahre Altersunterschied — ein gepflegtes Gerät verkauft sich besser als ein vernachlässigtes gleichen Alters.',
      },
      {
        typ: 'tabelle',
        titel: 'Zeitwert je Zustand (Beispiel: linearer Zeitwert 750 €)',
        kopf: ['Zustand', 'Faktor', 'Zeitwert €', 'Restwert %'],
        zeilen: [
          ['Sehr gut', '0,9', '675 €', '56,3 %'],
          ['Gut', '0,75', '562,50 €', '46,9 %'],
          ['Gebraucht', '0,6', '450 €', '37,5 %'],
          ['Stark gebraucht', '0,4', '300 €', '25 %'],
          ['Mangelhaft', '0,2', '150 €', '12,5 %'],
        ],
        fussnote: 'Derselbe Gegenstand (Neupreis 1.200 €, 3 Jahre alt, linearer Zeitwert 750 €) je nach Zustand. Der Zustandsfaktor multipliziert den linearen Zeitwert; das Restwert-Prozent bezieht sich auf den Neupreis. Zwischen „sehr gut" und „mangelhaft" liegt ein Faktor von rund viereinhalb — der Pflegezustand ist also fast so entscheidend wie das Alter. Wer verkauft, sollte den Zustand belegen können (Fotos, Originalrechnung); wer versichert ist, sollte ihn nicht zu optimistisch ansetzen.',
      },
      {
        typ: 'tabelle',
        titel: 'Restwert über die Nutzungsdauer (1.200 €, 8 Jahre, linear)',
        kopf: ['Jahr', 'Restwert % (linear)', 'Zeitwert €'],
        zeilen: [
          ['0 (neu)', '100 %', '1.200 €'],
          ['1', '87,5 %', '1.050 €'],
          ['2', '75 %', '900 €'],
          ['3', '62,5 %', '750 €'],
          ['4', '50 %', '600 €'],
          ['5', '37,5 %', '450 €'],
          ['6', '25 %', '300 €'],
          ['7', '12,5 %', '150 €'],
          ['8', '0 %', '0 €'],
        ],
        fussnote: 'Linearer Wertverlauf für ein Beispielgut von 1.200 Euro über acht Jahre Nutzungsdauer, ohne Zustandsfaktor. Der Restwert sinkt jedes Jahr um denselben Prozentsatz (hier 12,5 Prozentpunkte = 100 ÷ 8). Ein gewählter Zustandsfaktor verschiebt die gesamte Kurve nach unten: Bei „gut" (0,75) wären die Prozentwerte mit 0,75 zu multiplizieren. Der Rechner zeigt den Verlauf für die jeweils eingegebene Nutzungsdauer als Kurve an und stellt den heutigen Zeitwert darin als Punkt dar, sodass man sofort sieht, wo der Gegenstand auf seiner Wertkurve gerade steht.',
      },
      {
        typ: 'statistik',
        titel: 'Wertverlust-Kennzahlen (Beispiel 1.200 €, 8 Jahre)',
        werte: [
          { label: 'Jährlicher Wertverlust', wert: '150 €', hinweis: '1.200 € ÷ 8 Jahre' },
          { label: 'Restwert nach halber Nutzungsdauer', wert: '50 %', hinweis: 'linear, hier nach 4 Jahren' },
          { label: 'Zeitwert nach 4 Jahren (linear)', wert: '600 €', hinweis: 'vor Zustandsfaktor' },
          { label: 'Restwert am Ende der Nutzungsdauer', wert: '0 %', hinweis: 'linear, ohne Restwert-Sockel' },
          { label: 'Zustandsfaktoren', wert: '90/75/60/40/20 %', hinweis: 'sehr gut bis mangelhaft' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Restwert nach 3 Jahren je Nutzungsdauer (linear)',
        werte: [
          { label: 'Nutzungsdauer 3 Jahre', wert: '0 %', hinweis: 'nach 3 Jahren abgeschrieben' },
          { label: 'Nutzungsdauer 5 Jahre', wert: '40 %' },
          { label: 'Nutzungsdauer 8 Jahre', wert: '62,5 %' },
          { label: 'Nutzungsdauer 10 Jahre', wert: '70 %' },
          { label: 'Nutzungsdauer 15 Jahre', wert: '80 %' },
        ],
      },
      {
        typ: 'text',
        titel: 'Wozu der Zeitwert dient',
        html: `<p>Der Zeitwert ist in mehreren Alltagssituationen die entscheidende Größe. Bei der <strong>Hausratversicherung</strong> unterscheidet man Neuwert- und Zeitwertversicherung: Eine Zeitwertentschädigung ersetzt nur den aktuellen Wert, nicht den Neupreis — gut zu wissen, bevor man eine günstigere Police wählt. Im <strong>Schadensfall</strong> (etwa nach einem Wasserschaden) bemisst sich die Erstattung oft am Zeitwert des beschädigten Gegenstands.</p><p>Auch beim <strong>Gebrauchtverkauf</strong> hilft der Zeitwert, einen fairen Preis zu finden — er liefert eine sachliche Ausgangsbasis für Anzeige und Verhandlung. Und bei einer <strong>Erbauseinandersetzung</strong> oder Vermögensaufteilung gibt er eine neutrale Orientierung für den Wert von Hausrat. In all diesen Fällen ist der berechnete Zeitwert eine <strong>Schätzung zur Orientierung</strong>, kein verbindliches Gutachten: Versicherungen, Sachverständige und Gerichte können eigene Tabellen oder Bewertungsverfahren anlegen. Bei der Hausratversicherung lohnt der Blick in die Police: Viele moderne Verträge ersetzen zum Neuwert, ältere oder günstige Tarife nur zum Zeitwert. Dies ist keine Rechtsberatung.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Realistische Eingaben für eine gute Schätzung',
        punkte: [
          'Den tatsächlichen Neupreis ansetzen, nicht den heutigen Neupreis eines Nachfolgemodells.',
          'Das Alter in vollen Jahren seit der Anschaffung angeben.',
          'Eine realistische Nutzungsdauer wählen — Elektronik kürzer, Möbel und Küche länger.',
          'Den Zustand ehrlich einschätzen, nicht zu optimistisch.',
          'Bei der Hausratversicherung prüfen, ob Neuwert- oder Zeitwertersatz vereinbart ist.',
          'Für hochwertige Einzelstücke gegebenenfalls ein Sachverständigen-Gutachten einholen.',
          'Den Zeitwert als Orientierung verstehen, nicht als verbindlichen Preis.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Belege sichern und Zustand ehrlich einschätzen',
        text: 'Zwei kleine Gewohnheiten machen die Zeitwert-Schätzung belastbar. Erstens: Originalrechnungen und Kaufbelege aufbewahren — sie sichern den Neupreis und das Anschaffungsdatum, beides Grundlage jeder Wertberechnung. Bei der Hausratversicherung sind Belege im Schadensfall oft entscheidend für die Erstattung. Zweitens: den Zustand ehrlich und eher konservativ einschätzen. Beim Verkauf wirkt ein zu hoch angesetzter Wert abschreckend, bei der Versicherung kann ein geschöntes Bild im Schadensfall Probleme machen. Für teure Einzelstücke wie Schmuck, Kunst oder hochwertige Technik lohnt sich ein kurzes Foto-Inventar samt Belegen — das beschleunigt jede spätere Bewertung und macht den errechneten Zeitwert nachvollziehbar. Ein einmal angelegtes Inventar hilft außerdem, im Schadensfall nichts zu vergessen und die Summen schnell zusammenzustellen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Versicherungen nutzen eigene Tabellen',
        text: 'Der berechnete Zeitwert ist eine Orientierung nach einem einfachen, transparenten Modell — lineare Wertminderung plus Zustandsfaktor. In der Praxis können Versicherer, Sachverständige und Gerichte abweichende Bewertungsverfahren oder eigene Abschreibungstabellen verwenden, die etwa einen Mindest-Restwert vorsehen oder bestimmte Gegenstände anders behandeln. Auch der tatsächlich erzielbare Gebrauchtpreis hängt von Marke, Nachfrage und Verkaufskanal ab und kann vom rechnerischen Zeitwert abweichen. Nutzen Sie das Ergebnis deshalb als sachliche Ausgangsbasis — für die Anzeige, das Versicherungsgespräch oder die eigene Einschätzung — und nicht als verbindlichen Wert. Bei größeren Beträgen oder im Streitfall hilft ein Sachverständiger weiter. Dies ist keine Rechts- oder Versicherungsberatung.',
      },
    ],
    quellen: [
      { titel: 'Zeitwert-Methodik (lineare Wertminderung + Zustandsfaktor)', hinweis: 'Zeitwert = Neupreis − (Neupreis ÷ Nutzungsdauer) × Alter, nicht unter 0; bereinigt = linearer Zeitwert × Zustandsfaktor (0,9 / 0,75 / 0,6 / 0,4 / 0,2).' },
      {
        titel: 'BMF, AfA-Tabelle für die allgemein verwendbaren Anlagegüter („AV"), IV D 2-S 1551-188/00, 15.12.2000, BStBl I 2000 S. 1532',
        url: 'https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/Weitere_Steuerthemen/Betriebspruefung/AfA-Tabellen/Ergaenzende-AfA-Tabellen/AfA-Tabelle_AV.html',
        hinweis: 'Betriebsgewöhnliche Nutzungsdauern; Pkw und Kombi 6 Jahre (4.2.1), Motorräder und Fahrräder 7 (4.2.2), Wohnmobile 8 (4.2.9), PC und Notebooks 3 (6.14.3.2), Foto- und Videogeräte 7 (6.14.4), Büromöbel 13 (6.15), Kühlschränke und Waschmaschinen 10 (7.7 / 7.2.10). Gültig für Anschaffungen nach dem 31.12.2000.',
      },
      { titel: 'Gesamtverband der Deutschen Versicherungswirtschaft (GDV) — Hausrat und Zeitwert', url: 'https://www.gdv.de', hinweis: 'Hintergrund zu Neuwert- und Zeitwertversicherung im Hausrat.' },
    ],
  },
  {
    slug: 'budget-rechner',
    letzteAktualisierung: '2026-06-27',
    titel: 'Budget-Rechner',
    beschreibung: 'Haushaltsbudget berechnen: Einnahmen vs. Ausgaben aufschlüsseln, Sparpotenzial identifizieren und 50/30/20-Regel prüfen.',
    kategorie: 'Alltag',
    kategorieSlug: 'alltag',
    metaTitle: 'Budget-Rechner — 50/30/20-Regel & Sparquote',
    metaDescription: 'Haushaltsbudget kostenlos berechnen: Einnahmen und Ausgaben aufschlüsseln, Sparquote ermitteln und 50/30/20-Regel prüfen — mit KI-Erklärung.',
    keywords: ['budget rechner', 'haushaltsbuch', '50 30 20 regel', 'haushaltsbudget', 'ausgaben berechnen', 'sparquote', 'budgetplaner', 'haushaltsbuch rechner', 'ausgaben aufschlüsseln'],
    icon: '💰',
    beispiel: '2.500 € Netto, 1.845 € Ausgaben → 655 € Überschuss, 26,2 % Sparquote. Bedürfnisse: 1.480 € (Soll: 1.250 €), Wünsche: 365 € (Soll: 750 €).',
    faq: [
      {
        frage: 'Was ist die 50/30/20-Regel?',
        antwort: 'Die 50/30/20-Regel empfiehlt, 50 % des Nettoeinkommens für Bedürfnisse (Miete, Essen, Versicherungen), 30 % für Wünsche (Freizeit, Abos, Kleidung) und 20 % zum Sparen auszugeben. Sie wurde von Elizabeth Warren populär gemacht und dient als einfacher Orientierungsrahmen.',
      },
      {
        frage: 'Wie hoch sollte die Sparquote sein?',
        antwort: 'Finanzexperten empfehlen mindestens 15–20 % des Nettoeinkommens. Der Durchschnitt in Deutschland liegt bei rund 11 %. Der erste Schritt ist ein Notgroschen von 3–6 Monatsgehältern. Danach können Sie in ETFs oder andere Anlageformen investieren.',
      },
      {
        frage: 'Wie viel sollte die Miete vom Netto betragen?',
        antwort: 'Als Faustregel gilt: Die Warmmiete sollte nicht mehr als ein Drittel (33 %) des Nettoeinkommens betragen. Bei 2.500 € Netto wären das maximal 833 €. In teuren Großstädten liegt der Anteil oft bei 40 % oder mehr.',
      },
      {
        frage: 'Was zählt zu Bedürfnissen und was zu Wünschen?',
        antwort: 'Bedürfnisse sind lebensnotwendige Ausgaben: Miete, Nebenkosten, Strom, Versicherungen, Lebensmittel, Mobilität und Internet. Wünsche sind alles, was das Leben angenehmer macht, aber nicht überlebensnotwendig ist: Streaming, Restaurantbesuche, neue Kleidung, Hobbys.',
      },
      {
        frage: 'Was mache ich bei einem Haushaltsdefizit?',
        antwort: 'Prüfen Sie zuerst die großen Posten: Miete (Umzug?), Versicherungen (Vergleich?), Mobilität (ÖPNV statt Auto?). Dann die kleinen: Abos kündigen, Einkäufe mit Liste planen, Stromanbieter wechseln. Ein Haushaltsbuch über 3 Monate zeigt, wo versteckte Ausgaben liegen. Bei dauerhaft nicht gedeckten Ausgaben hilft eine gemeinnützige Schuldnerberatung weiter.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ein Haushaltsbudget zeigt',
        html: `<p>Ein <strong>Haushaltsbudget</strong> stellt alle monatlichen Einnahmen den Ausgaben gegenüber. Es zeigt auf einen Blick, wie viel am Monatsende übrig bleibt, wofür das Geld verwendet wird und wo Spielraum entsteht. Dieser Rechner teilt die Ausgaben in zehn Kategorien, bildet den <strong>Überschuss</strong> (Einnahmen minus Ausgaben) und prüft, wie die Verteilung zur bekannten 50/30/20-Regel passt. Schon das bloße Aufschreiben verschafft vielen Haushalten zum ersten Mal einen klaren Überblick.</p><p>Der Überschuss ist das Geld, das nach allen Ausgaben für das Sparen oder Anlegen zur Verfügung steht. Aus ihm leitet der Rechner die <strong>Sparquote</strong> ab — den Anteil des Einkommens, der nicht ausgegeben wird. Wer diese Zahlen kennt, kann in Ruhe und ohne Druck entscheiden, wo eine Anpassung sinnvoll wäre und wo bereits alles im grünen Bereich liegt. Es geht dabei nicht um ein gutes oder schlechtes Budget, sondern um Klarheit über die eigene Lage. Ein erster Überschuss lässt sich später etwa mit dem <a href="/finanzen/zinsrechner">Zinsrechner</a> über mehrere Jahre hochrechnen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Haushaltsbudget aufstellen — Schritt für Schritt',
        punkte: [
          'Alle Einnahmen erfassen: Netto-Gehalt, Nebenjob, Kindergeld, Mieteinnahmen und andere regelmäßige Eingänge.',
          'Fixkosten zusammentragen: Miete, Nebenkosten, Strom, Versicherungen, Abos und Ratenzahlungen, die Monat für Monat gleich hoch sind.',
          'Variable Kosten schätzen: Lebensmittel, Mobilität, Freizeit und Kleidung schwanken — am besten über drei Monate hinweg beobachten.',
          'Jährliche Kosten auf den Monat umlegen: Versicherungsbeiträge, KFZ-Steuer oder Urlaub durch zwölf teilen und mitplanen.',
          'Überschuss bestimmen: Einnahmen minus Ausgaben ergibt den Betrag, der zum Sparen übrig bleibt.',
          'Sparquote berechnen und mit dem eigenen Ziel vergleichen, nicht mit dem Durchschnitt anderer.',
          'Unregelmäßige Einnahmen vorsichtig ansetzen — bei schwankendem Einkommen besser den niedrigeren Monat als Basis nehmen.',
          'Ein Haushaltsbuch über mehrere Monate führen, um versteckte oder vergessene Ausgaben sichtbar zu machen.',
        ],
      },
      {
        typ: 'tabelle',
        titel: '50/30/20 im 2.500-Euro-Haushalt: Ist gegen Soll',
        kopf: ['Bereich', 'Ist (Beispiel)', 'Soll (50/30/20)', 'Einordnung'],
        zeilen: [
          ['Bedürfnisse', '1.480 € (59,2 %)', '1.250 € (50 %)', 'über der Orientierung'],
          ['Wünsche', '365 € (14,6 %)', '750 € (30 %)', 'unter der Orientierung'],
          ['Sparen', '655 € (26,2 %)', '500 € (20 %)', 'über der Orientierung'],
          ['Summe', '2.500 €', '2.500 €', 'ausgeglichen'],
        ],
        fussnote: 'Die Prozente beziehen sich auf das Netto-Einkommen von 2.500 €. Im Beispiel liegen die Bedürfnisse mit rund 59 % über der 50-Prozent-Orientierung — das ist bei höheren Mieten völlig normal und kein Grund zur Sorge. Weil dafür die Wünsche niedrig ausfallen, bleibt eine Sparquote von 26 %, deutlich über den 20 % der Regel. Die 50/30/20-Aufteilung ist also kein Soll, das punktgenau erreicht werden muss, sondern ein Rahmen, an dem man die eigene Verteilung spiegeln kann. Ein hoher Bedürfnis-Anteil ist oft kein Spar-, sondern ein Struktur-Thema: Er verweist eher auf Miete und feste Verträge als auf den täglichen Einkauf. Wer hier nachjustieren möchte, setzt deshalb sinnvoller bei großen Fixkosten an als bei kleinen Alltagsausgaben. Entscheidend ist das Gesamtbild — hier steht am Monatsende ein solider Überschuss.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 2.500 Euro Netto durchgerechnet',
        schritte: [
          { label: 'Einnahmen', formel: 'Netto 2.500 + weitere 0', ergebnis: '2.500 €' },
          { label: 'Bedürfnisse', formel: '750 + 80 + 100 + 350 + 150 + 50', ergebnis: '1.480 €' },
          { label: 'Wünsche', formel: '40 + 150 + 75 + 100', ergebnis: '365 €' },
          { label: 'Ausgaben gesamt', formel: '1.480 + 365', ergebnis: '1.845 €' },
          { label: 'Überschuss', formel: '2.500 − 1.845', ergebnis: '655 €' },
          { label: 'Sparquote', formel: '655 ÷ 2.500 × 100', ergebnis: '26,2 %' },
        ],
        fazit: 'Bei 2.500 € Netto und 1.845 € Ausgaben bleibt ein monatlicher Überschuss von 655 €. Geteilt durch das Einkommen ergibt das eine Sparquote von 26,2 % — der Anteil, der nicht ausgegeben wird. Die Bedürfnisse summieren sich auf 1.480 € (Miete, Strom, Versicherungen, Lebensmittel, Mobilität, Internet), die Wünsche auf 365 € (Abos, Freizeit, Kleidung, Sonstiges). Der Rechner ordnet jede Kategorie automatisch den Bereichen Bedürfnisse oder Wünsche zu und vergleicht die Summen mit den Soll-Werten 1.250 € und 750 €. So wird sofort sichtbar, wo das eigene Budget vom Orientierungsrahmen abweicht — in diesem Fall mit höheren Fixkosten, dafür sehr sparsamen Wünschen. Probieren Sie die Felder mit Ihren eigenen Zahlen aus: Schon das Anpassen einer einzelnen Position zeigt, wie stark sie auf Überschuss und Sparquote durchschlägt. Der Überschuss von 655 € landet rechnerisch im Bereich Sparen und hebt die Sparquote über die 20-Prozent-Orientierung.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: '50/30/20 ist eine Orientierung, keine starre Norm',
        text: 'Die 50/30/20-Regel — 50 % für Bedürfnisse, 30 % für Wünsche, 20 % zum Sparen — geht auf die US-Juristin Elizabeth Warren zurück und dient als einfacher Einstieg in die Budgetplanung. Sie ist bewusst grob gehalten und passt nicht zu jeder Lebenslage. In Städten mit hohen Mieten oder bei niedrigem Einkommen liegen die Bedürfnisse oft deutlich über 50 %, ohne dass dabei etwas falsch läuft — dann verschiebt sich die Verteilung eben, und 20 % Sparen sind nicht immer erreichbar. Auch die Grenze zwischen Bedürfnis und Wunsch ist fließend und persönlich: Ein Auto kann auf dem Land notwendig und in der Stadt verzichtbar sein. Verstehen Sie die Regel als Spiegel, nicht als Vorgabe: Sie hilft, das eigene Budget einzuordnen, und ersetzt keine Bewertung der persönlichen Situation. Schon ein kleiner, regelmäßiger Sparbetrag ist mehr wert als ein unerreichbares Prozentziel.',
      },
      {
        typ: 'text',
        titel: 'Sparquote berechnen und einordnen',
        html: `<p>Die <strong>Sparquote</strong> ist der Anteil des Einkommens, der nicht ausgegeben wird: Überschuss geteilt durch Einnahmen, mal hundert. Bei 655 € Überschuss und 2.500 € Einnahmen sind das 26,2 %. Die Sparquote macht Budgets unterschiedlicher Höhe vergleichbar, weil sie nicht den Euro-Betrag, sondern den Anteil betrachtet.</p><p>Zur Einordnung: Die durchschnittliche Sparquote der privaten Haushalte in Deutschland liegt seit Jahren bei rund 11 %. Viele Ratgeber nennen 15 bis 20 % als Richtwert für eine solide Vorsorge — wohlgemerkt als Ziel, nicht als Mindestpflicht. Wer am Anfang nur wenige Prozent zurücklegen kann, baut trotzdem eine Gewohnheit auf, die mit steigendem Einkommen wächst. Auch eine negative Sparquote — also ein Defizit — ist ein Signal zum Hinschauen, kein Urteil über den Menschen dahinter. Wer wissen möchte, wie viel Netto pro Arbeitsstunde überhaupt übrig bleibt, kann das mit dem <a href="/finanzen/stundenlohn-rechner">Stundenlohn-Rechner</a> nachsehen; für den langfristigen Aufbau eines Sparbetrags eignet sich der <a href="/finanzen/etf-sparplanrechner">ETF-Sparplanrechner</a>. Wichtig bleibt: Die Sparquote bewertet nicht den Menschen, sondern nur eine Zahl.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Sparpotenziale finden — sachlich und ohne Verzicht zu erzwingen',
        punkte: [
          'Laufende Abos und Streaming-Dienste durchgehen — vergessene oder doppelte Abos kündigen.',
          'Strom- und Gastarif einmal im Jahr vergleichen; ein Anbieterwechsel ist meist unkompliziert.',
          'Versicherungen prüfen: Brauchen Sie jede Police, und gibt es gleichwertigen Schutz günstiger?',
          'Handy- und Internetvertrag auf den tatsächlichen Bedarf anpassen.',
          'Lebensmittel mit Einkaufsliste und Wochenplan kaufen, um Spontankäufe und Wegwerfen zu reduzieren.',
          'Beim Auto Alternativen prüfen: ÖPNV, Fahrgemeinschaft oder das Deutschlandticket für Pendelstrecken.',
          'Bankgebühren und Kontomodelle vergleichen — ein kostenloses Girokonto spart still über das ganze Jahr.',
          'Kredit- und Ratenzahlungen mit hohen Zinsen zuerst angehen; gespartes Zinsgeld ist die sicherste Rendite.',
          'Größere Anschaffungen ein paar Tage liegen lassen — oft erledigt sich der Wunsch von selbst.',
        ],
      },
      {
        typ: 'vergleich',
        titel: '50/30/20-Regel und Umschlagmethode im Vergleich',
        spalteA: '50/30/20-Regel',
        spalteB: 'Umschlagmethode',
        zeilen: [
          { kriterium: 'Grundidee', a: 'Einkommen in drei feste Anteile aufteilen', b: 'Bargeld pro Kategorie in getrennte Umschläge legen' },
          { kriterium: 'Aufwand', a: 'gering — einmal aufteilen, dann beobachten', b: 'höher — jeden Einkauf einem Umschlag zuordnen' },
          { kriterium: 'Stärke', a: 'schneller Überblick über die grobe Verteilung', b: 'hartes Limit, weil leerer Umschlag = kein Geld mehr' },
          { kriterium: 'Schwäche', a: 'sagt nichts über einzelne Posten', b: 'unpraktisch bei Karten- und Online-Zahlung' },
          { kriterium: 'Geeignet für', a: 'Einstieg und groben Rahmen', b: 'wer variable Kosten strikt deckeln möchte' },
          { kriterium: 'Kontrolle', a: 'monatlicher Soll-Ist-Abgleich genügt', b: 'tägliche Sichtkontrolle am Umschlag-Inhalt' },
        ],
      },
      {
        typ: 'text',
        titel: 'Weitere Methoden und der Notgroschen',
        html: `<p>Neben der 50/30/20-Regel und der Umschlagmethode gibt es das <strong>Zero-Based-Budgeting</strong>: Hier wird jedem Euro des Einkommens vorab eine Aufgabe gegeben, bis am Ende rechnerisch null übrig bleibt — auch das Sparen ist dabei ein fester Posten. Das Verfahren ist genauer, aber aufwändiger und passt zu Menschen, die ihr Geld bis ins Detail steuern wollen. Welche Methode die richtige ist, hängt allein vom eigenen Stil ab; keine ist objektiv besser, und ein Wechsel ist jederzeit möglich.</p><p>Vor dem Anlegen steht bei den meisten Empfehlungen der <strong>Notgroschen</strong>: eine Reserve von etwa drei bis sechs Netto-Monatsgehältern auf einem jederzeit verfügbaren Konto, etwa Tagesgeld. Er federt unerwartete Ausgaben wie eine Autoreparatur oder eine kaputte Waschmaschine ab, ohne dass dafür ein Kredit nötig wird. Wie groß die Reserve sein sollte, hängt von der Sicherheit des Einkommens ab: Bei festem Job reichen oft drei Monatsgehälter, bei schwankendem Einkommen sind sechs ratsam. Wie ein angesparter Betrag mit Zinsen wächst, zeigt der <a href="/finanzen/sparrechner">Sparrechner</a>.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Typische Ausgabenverteilung in Deutschland',
        werte: [
          { label: 'Wohnen (Miete, Energie)', wert: 'rund 36 %', hinweis: 'meist der größte Einzelposten' },
          { label: 'Ernährung', wert: 'rund 15 %', hinweis: 'Lebensmittel und Getränke' },
          { label: 'Mobilität', wert: 'rund 14 %', hinweis: 'Auto, ÖPNV, Kraftstoff' },
          { label: 'Freizeit und Kultur', wert: 'rund 11 %', hinweis: 'Hobbys, Ausgehen, Reisen' },
          { label: 'Sparquote (Durchschnitt)', wert: 'rund 11 %', hinweis: 'Anteil des nicht ausgegebenen Einkommens' },
          { label: 'Bekleidung', wert: 'rund 4 %', hinweis: 'Kleidung und Schuhe' },
          { label: 'Notgroschen (Faustregel)', wert: '3–6 Netto', hinweis: 'verfügbare Reserve in Monatsgehältern' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Reserve und Sparen aufbauen — eine sinnvolle Reihenfolge',
        punkte: [
          'Zuerst einen kleinen Puffer von ein bis zwei Monatsausgaben für kurzfristige Überraschungen anlegen.',
          'Teure Dispo- oder Konsumkredite vorrangig zurückführen, da deren Zinsen jede Sparrendite übersteigen.',
          'Den Notgroschen auf drei bis sechs Netto-Monatsgehälter ausbauen, gut erreichbar auf Tagesgeld.',
          'Einen festen Sparbetrag direkt nach Geldeingang zur Seite legen — der Rest steht zum Ausgeben bereit.',
          'Den Sparbetrag per Dauerauftrag automatisieren, damit das Sparen nicht von der Tagesform abhängt.',
          'Sparziele konkret benennen (Reserve, Anschaffung, Vorsorge), das hält die Motivation stabil.',
          'Den Sparbetrag bei einer Gehaltserhöhung anheben, bevor sich die Ausgaben daran gewöhnen.',
          'Erst nach gefülltem Notgroschen über längerfristige Anlageformen nachdenken.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Orientierungswerte — keine Finanzberatung',
        text: 'Dieser Rechner liefert Orientierungswerte für die eigene Haushaltsplanung und ersetzt keine individuelle Finanz-, Anlage- oder Schuldnerberatung. Die genannten Richtwerte (50/30/20-Regel, Sparquote, Notgroschen) sind allgemeine Faustregeln und keine auf Ihre Situation zugeschnittene Empfehlung; konkrete Anlageprodukte werden bewusst nicht empfohlen. Die Ergebnisse sind nur so genau wie die eingegebenen Zahlen — gerade variable Kosten lassen sich erst nach ein paar Monaten Haushaltsbuch realistisch abschätzen. Wenn Ausgaben dauerhaft die Einnahmen übersteigen oder Schulden drücken, ist das kein persönliches Versagen — eine gemeinnützige Schuldnerberatung (etwa bei der Verbraucherzentrale, Caritas, Diakonie oder dem AWO) hilft kostenlos und vertraulich weiter. Die Wartezeiten lohnen sich, und ein frühzeitiger Termin verschafft Luft. Bei Fragen zur Geldanlage ist eine unabhängige, auf Honorarbasis arbeitende Beratung sinnvoll, die keine Produkte verkauft. Dieser Rechner versteht sich als neutraler Ausgangspunkt, der Ihnen die Zahlen ordnet — die Entscheidungen treffen Sie selbst.',
      },
    ],
    quellen: [
      { titel: '50/30/20-Methodik (Budget-Faustregel)', hinweis: 'Aufteilung des Netto-Einkommens in 50 % Bedürfnisse, 30 % Wünsche, 20 % Sparen; populär gemacht von Elizabeth Warren („All Your Worth", 2005). Orientierungsrahmen, keine starre Norm.' },
      { titel: 'Statistisches Bundesamt (Destatis) — Konsumausgaben privater Haushalte', url: 'https://www.destatis.de', hinweis: 'Anhaltspunkte zur typischen Ausgabenstruktur (Wohnen, Ernährung, Mobilität, Freizeit) und zur durchschnittlichen Sparquote privater Haushalte.' },
      { titel: 'Verbraucherzentrale — Haushaltsbuch und Budgetplanung', url: 'https://www.verbraucherzentrale.de', hinweis: 'Methodik zum Erfassen von Einnahmen und Ausgaben, Spartipps sowie Hinweise auf gemeinnützige Schuldnerberatung bei finanzieller Notlage.' },
    ],
  },
];
