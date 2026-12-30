import type { Metadata } from 'next';
import BruttoNettoLongTail from '@/components/seo/BruttoNettoLongTail';
import { BerufeTabelle, Karte, MehrBruttoTabelle, QUELLE, RechnerLink, StaedteTabelle, ZweiGehaelterTabelle, Zwischentitel } from '@/components/seo/GehaltsseitenBausteine';
import { alleinInStadt, erwerbsfreibetrag, familieInStadt, FAMILIENGRENZE, fmt, gehalt, KINDERGELD, mindestlohnGrenze, MITTE_VOLLZEIT, nettoVonMehrBrutto, RECHENJAHR, REGELBEDARF_FAMILIE, rund, stundenlohn, warmmieteBisGrundsicherung, wohngeld, zahl, zehner, zweiGehaelter } from '@/lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, KONSUM_ALLEIN_OHNE_WOHNEN, STAEDTE, verdienstAnDerStelle } from '@/lib/berechnungen/verdienststatistik';

const BRUTTO = 2500;
const LETZTE_AKTUALISIERUNG = '2026-12-30';
// Alle Beträge in den Texten kommen aus derselben Rechnung wie die Tabelle, Vergleichswerte aus verdienststatistik.ts.
const sk1 = gehalt(BRUTTO, 1);
const sk3 = gehalt(BRUTTO, 3);
const weniger = zahl(anteilMitWenigerVerdienst(BRUTTO));
const ml26 = mindestlohnGrenze(BRUTTO, 2026);
const ml27 = mindestlohnGrenze(BRUTTO, 2027);
const allein = alleinInStadt(BRUTTO, STAEDTE.leipzig);
const inKoeln = alleinInStadt(BRUTTO, STAEDTE.koeln);
const familie = familieInStadt(BRUTTO, STAEDTE.leipzig);
const frei = erwerbsfreibetrag(false);
const freiMitKind = erwerbsfreibetrag(true);
const gleich = zweiGehaelter(2500, 2500);
const ungleich = zweiGehaelter(3500, 1500);

const TITEL = `2.500 € brutto = ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR})`;
const DESC = `2.500 € brutto: ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Steuerklasse 3 (${RECHENJAHR}). Mit Mindestlohn, Berufen und zwei Gehältern im Vergleich.`;

export const metadata: Metadata = {
  title: TITEL,
  description: DESC,
  keywords: '2500 euro brutto wieviel netto, 2500 brutto netto, 2500 euro brutto, gehalt 2500 brutto, 2500 brutto steuerklasse 3, zwei gehaelter steuerklasse',
  openGraph: {
    title: TITEL,
    description: DESC,
    url: 'https://www.rechenfix.de/finanzen/2500-euro-brutto-netto',
    siteName: 'Rechenfix.de',
    type: 'website',
    locale: 'de_DE',
    images: [{ url: 'https://www.rechenfix.de/opengraph-image', width: 1200, height: 630, alt: `2.500 Euro brutto netto ${RECHENJAHR} — Rechenfix.de` }],
  },
  twitter: { card: 'summary_large_image', title: TITEL, description: DESC },
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/2500-euro-brutto-netto' },
};

const faq = [
  {
    frage: '2.500 Euro brutto — wie viel netto in Steuerklasse 1?',
    antwort: `${fmt(sk1.nettoMonat)} € netto im Jahr ${RECHENJAHR}. Von den 2.500 € gehen ${zahl(sk1.abzuegeProzent, 1)} % ab: ${fmt(sk1.gesamtAbzuege - sk1.lohnsteuer)} € Beiträge zur Sozialversicherung und ${fmt(sk1.lohnsteuer)} € Lohnsteuer. Die Kirchensteuer würde rund ${rund(sk1.lohnsteuer * 0.09)} € kosten.`,
  },
  {
    frage: 'Welche Berufe verdienen typischerweise 2.500 Euro brutto?',
    antwort: `Vor allem Vollzeitkräfte am unteren Ende in Verkauf, Küche, Service und Reinigung. Ein Viertel verdient dort weniger als ${rund(BERUFE.verkauf.unten)} € (Verkauf), ${rund(BERUFE.koch.unten)} € (Küche), ${rund(BERUFE.gastronomie.unten)} € (Gastronomie) und ${rund(BERUFE.gebaeudereinigung.unten)} € (Gebäudereinigung). Die Mitte liegt in all diesen Berufen höher, zum Beispiel im Verkauf bei ${rund(BERUFE.verkauf.mitte)} € (Entgeltatlas der Bundesagentur für Arbeit, 2025).`,
  },
  {
    frage: 'Wie viel netto bei 2.500 Euro brutto in Steuerklasse 3?',
    antwort: `In Steuerklasse 3 bleiben ${fmt(sk3.nettoMonat)} € netto, ${fmt(sk3.nettoMonat - sk1.nettoMonat)} € mehr als in Klasse 1. Dafür hat der andere Klasse 5. Verdienen beide 2.500 €, ist das ein schlechter Tausch: Mit 3 und 5 kommen zusammen ${fmt(gleich.mit35)} € aufs Konto, bei 4 und 4 sind es ${fmt(gleich.mit44)} €.`,
  },
  {
    frage: 'Was ist der Erwerbstätigen-Freibetrag bei 2.500 Euro brutto?',
    antwort: `Derselbe wie bei 2.000 €: ${rund(frei)} €, mit einem minderjährigen Kind ${rund(freiMitKind)} €. So viel vom Lohn bleibt frei, wenn jemand ergänzend Grundsicherungsgeld bekommt (bis Juni 2026: Bürgergeld). Der Betrag wächst nur bis 1.200 € brutto, mit Kind bis 1.500 €. Wer allein lebt, hat mit 2.500 € brutto erst ab einer anerkannten Warmmiete von rund ${rund(warmmieteBisGrundsicherung(BRUTTO))} € einen Anspruch.`,
  },
  {
    frage: 'Reicht 2.500 Euro brutto für eine Familie in Leipzig?',
    antwort: `Mit einem Gehalt wird es eng. In Steuerklasse 3 bleiben in Sachsen ${fmt(familie.netto)} € netto, mit ${rund(KINDERGELD)} € Kindergeld ${fmt(familie.einkommen)} €. Nach rund ${rund(familie.warm)} € Warmmiete für 75 m² sind es ${rund(familie.nachMiete)} € für drei Personen. Dazu kommt aber meist Wohngeld, bei Mietstufe III rund ${zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat, und oft Kinderzuschlag.`,
  },
  {
    frage: 'Welche Sparquote ist bei 2.500 Euro brutto realistisch?',
    antwort: `Wer allein lebt, hat wenig Spielraum. In Leipzig bleiben nach der Warmmiete für 50 m² ${rund(allein.nachMiete)} €. Alleinlebende geben im Schnitt ${rund(KONSUM_ALLEIN_OHNE_WOHNEN)} € für alles außer Wohnen aus. 50 bis 100 € im Monat sind möglich, wenn die Ausgaben darunter liegen. Zuerst zählt eine Reserve für zwei bis drei Monate, danach die Altersvorsorge.`,
  },
  {
    frage: 'Wo liegt 2.500 Euro brutto im deutschen Lohngefüge?',
    antwort: `Weit unten: Rund ${weniger} % der Vollzeitbeschäftigten verdienen weniger, die übrigen mehr. Das unterste Zehntel endet bei rund ${zehner(verdienstAnDerStelle(10))} €, die Mitte liegt bei rund ${rund(MITTE_VOLLZEIT)} €. Grundlage ist die Verdiensterhebung des Statistischen Bundesamts vom April 2025, ohne Urlaubs- und Weihnachtsgeld.`,
  },
  {
    frage: 'Was bleibt von einer Gehaltserhöhung bei 2.500 Euro brutto?',
    antwort: `Von 100 € mehr Brutto bleiben ${fmt(nettoVonMehrBrutto(BRUTTO, 100))} € netto (Steuerklasse 1). Eine Erhöhung um 5 % auf ${rund(BRUTTO * 1.05)} € bringt ${fmt(nettoVonMehrBrutto(BRUTTO, BRUTTO * 0.05))} €, der Sprung auf 3.000 € brutto sind ${fmt(nettoVonMehrBrutto(BRUTTO, 500))} € netto mehr im Monat. Der Mindestlohn steigt 2027 um ${zahl((ml27.mindestlohn / ml26.mindestlohn - 1) * 100, 1)} %.`,
  },
];

// W15B-SPEZIFIK-START
const spezifischerContent = (
  <Karte titel="2.500 Euro brutto: nahe am Mindestlohn">
    <Zwischentitel>Wo 2.500 € im Vergleich stehen</Zwischentitel>
    <p>
      Von 100 Vollzeitbeschäftigten verdienen rund {weniger} weniger als 2.500 € im Monat. Die Mitte liegt bei rund {rund(MITTE_VOLLZEIT)} €, also mehr als die Hälfte höher (Statistisches Bundesamt, April 2025, ohne Urlaubs- und Weihnachtsgeld).
    </p>
    <Zwischentitel>Was der Mindestlohn 2027 ändert</Zwischentitel>
    <p>
      Bei 40 Wochenstunden entsprechen 2.500 € einem Stundenlohn von {fmt(stundenlohn(BRUTTO, 40))} €. Das reicht für den Mindestlohn 2026 von {fmt(ml26.mindestlohn)} €, aber nicht für die {fmt(ml27.mindestlohn)} €, die ab dem 1. Januar 2027 gelten. Dann stehen Ihnen bei 40 Stunden mindestens {fmt(ml27.vollzeit)} € zu, und 2.500 € sind nur noch bis {zahl(ml27.wochenstunden, 1)} Wochenstunden zulässig. Steht 2027 bei 40 Stunden weiter 2.500 € auf der Abrechnung, sprechen Sie das an.
    </p>
    <Zwischentitel>Berufe, in denen 2.500 € vorkommen</Zwischentitel>
    <BerufeTabelle berufe={[BERUFE.gastronomie, BERUFE.gebaeudereinigung, BERUFE.verkauf, BERUFE.koch]} />
    <p>
      In allen vier Berufen verdient mehr als die Hälfte der Vollzeitkräfte mehr als 2.500 €. Die Löhne unterscheiden sich stark nach Region. Der Entgeltatlas zeigt die Werte auch für Ihr Bundesland, das hilft vor dem nächsten Gespräch.
    </p>
    <Zwischentitel>Allein wohnen mit 2.500 € brutto</Zwischentitel>
    <p>
      In Leipzig bleiben {fmt(allein.netto)} € netto, etwas weniger als in anderen Ländern, weil Beschäftigte in Sachsen mehr für die Pflegeversicherung zahlen. Eine Wohnung mit 50 m² kostet in der Anzeige rund {rund(allein.kalt)} € kalt und mit Nebenkosten {rund(allein.warm)} €. Danach sind {rund(allein.nachMiete)} € übrig. In Köln sind es {rund(inKoeln.nachMiete)} €: Dort fehlen am durchschnittlichen Budget von Alleinlebenden {rund(-inKoeln.nachAusgaben)} € im Monat.
    </p>
    <StaedteTabelle brutto={BRUTTO} staedte={[STAEDTE.duisburg, STAEDTE.leipzig, STAEDTE.koeln, STAEDTE.muenchen]} />
    <Zwischentitel>Mit einem Kind in Leipzig</Zwischentitel>
    <p>
      Lebt eine Familie von einem Gehalt, bleiben {rund(familie.netto)} € netto in Steuerklasse 3 und mit dem Kindergeld {rund(familie.einkommen)} €. Nach der Warmmiete für 75 m² sind es {rund(familie.nachMiete)} €. Das liegt unter den {rund(FAMILIENGRENZE)} €, die der Familie mit ergänzender Grundsicherung blieben (Regelbedarf {rund(REGELBEDARF_FAMILIE)} € und {rund(freiMitKind)} € Freibetrag für Erwerbstätige). Meist schließen <RechnerLink href="/finanzen/wohngeld-rechner">Wohngeld</RechnerLink> und Kinderzuschlag die Lücke: Allein das Wohngeld liegt in einer Stadt mit Mietstufe III bei rund {zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat.
    </p>
    <Zwischentitel>Was eine Gehaltserhöhung bringt</Zwischentitel>
    <MehrBruttoTabelle brutto={BRUTTO} />
  </Karte>
);
// W15B-SPEZIFIK-END

const subtypBlock = (
  <Karte titel="Zwei Gehälter: Steuerklasse 4 und 4 oder 3 und 5?">
    <p>
      Verdienen beide, entscheidet der Unterschied zwischen den Gehältern, welche Steuerklassen im Monat mehr bringen:
    </p>
    <ZweiGehaelterTabelle paare={[{ titel: '2.500 € und 2.500 €', ...gleich }, { titel: '3.500 € und 1.500 €', ...ungleich }]} />
    <p>
      Bei zweimal 2.500 € bringt 4 und 4 im Monat {fmt(gleich.mit44 - gleich.mit35)} € mehr. Bei 3.500 und 1.500 € liegt dagegen 3 und 5 vorn, um {fmt(ungleich.mit35 - ungleich.mit44)} €. Als Faustregel gilt: 3 und 5 lohnt sich, wenn ein Gehalt mindestens 60 % des gemeinsamen Bruttos ausmacht.
    </p>
    <p>
      An der Steuer für das ganze Jahr ändert die Wahl nichts, sie wird mit der Steuererklärung ausgeglichen. Wer 3 und 5 hat, muss eine abgeben und zahlt oft etwas nach. Das Netto im Monat zählt aber für Elterngeld und Arbeitslosengeld. Mit Ihren Zahlen rechnet der <RechnerLink href="/finanzen/steuerklassen-vergleich-rechner">Steuerklassen-Vergleich</RechnerLink>.
    </p>
  </Karte>
);

export default function Page() {
  return (
    <BruttoNettoLongTail
      brutto={BRUTTO}
      seoText={`2.500 € brutto liegen nahe am Mindestlohn: Für eine Stelle mit 40 Wochenstunden sind 2026 mindestens ${fmt(ml26.vollzeit)} € vorgeschrieben, 2027 schon ${fmt(ml27.vollzeit)} €. In Steuerklasse 1 gehen ${fmt(sk1.lohnsteuer)} € Lohnsteuer und ${fmt(sk1.gesamtAbzuege - sk1.lohnsteuer)} € Beiträge zur Sozialversicherung ab.`}
      faq={faq}
      spezifischerContent={spezifischerContent}
      subtypBlock={subtypBlock}
      quellen={[QUELLE.verteilung, QUELLE.entgeltatlas, QUELLE.mieten, QUELLE.nebenkosten, QUELLE.ausgaben, QUELLE.mindestlohn, QUELLE.freibetrag, QUELLE.wohngeld, QUELLE.lohnsteuer]}
      letzteAktualisierung={LETZTE_AKTUALISIERUNG}
      zeigtAuthorBio={true}
    />
  );
}
