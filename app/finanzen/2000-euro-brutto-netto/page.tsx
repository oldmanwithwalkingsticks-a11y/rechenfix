import type { Metadata } from 'next';
import BruttoNettoLongTail from '@/components/seo/BruttoNettoLongTail';
import { BerufeTabelle, Karte, MehrBruttoTabelle, QUELLE, RechnerLink, StaedteTabelle, StundenTabelle, Zwischentitel } from '@/components/seo/GehaltsseitenBausteine';
import { alleinInStadt, erwerbsfreibetrag, familieInStadt, fmt, gehalt, KINDERGELD, mindestlohnGrenze, MITTE_VOLLZEIT, nettoVonMehrBrutto, RECHENJAHR, REGELBEDARF_FAMILIE, REGELSATZ_ALLEIN, rund, stundenlohn, warmmieteBisGrundsicherung, wohngeld, zahl, zehner } from '@/lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, KONSUM_ALLEIN_OHNE_WOHNEN, STAEDTE } from '@/lib/berechnungen/verdienststatistik';

const BRUTTO = 2000;
const LETZTE_AKTUALISIERUNG = '2026-12-30';
// Alle Beträge in den Texten kommen aus derselben Rechnung wie die Tabelle, Vergleichswerte aus verdienststatistik.ts.
const sk1 = gehalt(BRUTTO, 1);
const sk3 = gehalt(BRUTTO, 3);
const weniger = zahl(anteilMitWenigerVerdienst(BRUTTO));
const ml26 = mindestlohnGrenze(BRUTTO, 2026);
const ml27 = mindestlohnGrenze(BRUTTO, 2027);
const allein = alleinInStadt(BRUTTO, STAEDTE.duisburg);
const familie = familieInStadt(BRUTTO, STAEDTE.duisburg);
const frei = erwerbsfreibetrag(false);
const freiMitKind = erwerbsfreibetrag(true);
const mietgrenze = warmmieteBisGrundsicherung(BRUTTO);
const vollzeit = (BRUTTO / 30) * 40;

const TITEL = `2.000 € brutto = ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR})`;
const DESC = `2.000 € brutto: ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Steuerklasse 3 (${RECHENJAHR}). Mit Mindestlohn, Berufen und Miete im Vergleich.`;

export const metadata: Metadata = {
  title: TITEL,
  description: DESC,
  keywords: '2000 euro brutto wieviel netto, 2000 brutto netto, 2000 euro brutto, gehalt 2000 brutto, teilzeit 2000 brutto, grundsicherungsgeld aufstocken',
  openGraph: {
    title: TITEL,
    description: DESC,
    url: 'https://www.rechenfix.de/finanzen/2000-euro-brutto-netto',
    siteName: 'Rechenfix.de',
    type: 'website',
    locale: 'de_DE',
    images: [{ url: 'https://www.rechenfix.de/opengraph-image', width: 1200, height: 630, alt: `2.000 Euro brutto netto ${RECHENJAHR} — Rechenfix.de` }],
  },
  twitter: { card: 'summary_large_image', title: TITEL, description: DESC },
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/2000-euro-brutto-netto' },
};

const faq = [
  {
    frage: '2.000 Euro brutto — wie viel netto in Steuerklasse 1?',
    antwort: `${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR}, gesetzlich versichert, kinderlos). Abgezogen werden ${zahl(sk1.abzuegeProzent, 1)} %: ${fmt(sk1.lohnsteuer)} € Lohnsteuer und ${fmt(sk1.gesamtAbzuege - sk1.lohnsteuer)} € für Kranken-, Pflege-, Renten- und Arbeitslosenversicherung. Mit Kirchensteuer sind es rund ${rund(sk1.lohnsteuer * 0.09)} € weniger.`,
  },
  {
    frage: 'Welche Berufe verdienen typischerweise 2.000 Euro brutto?',
    antwort: `In Vollzeit nur wenige. Bei Friseurinnen und Friseuren liegt die Mitte bei ${rund(BERUFE.friseur.mitte)} €, bei Fachkräften in der Gastronomie bei ${rund(BERUFE.gastronomie.mitte)} € und in der Gebäudereinigung bei ${rund(BERUFE.gebaeudereinigung.mitte)} € (Entgeltatlas der Bundesagentur für Arbeit, 2025). 2.000 € passen deshalb eher zu einer Teilzeitstelle: Bei 30 Wochenstunden sind das ${fmt(stundenlohn(BRUTTO, 30))} € je Stunde.`,
  },
  {
    frage: 'Wie viel netto bei 2.000 Euro brutto in Steuerklasse 3?',
    antwort: `In Steuerklasse 3 bleiben ${fmt(sk3.nettoMonat)} € netto. Das sind ${fmt(sk3.nettoMonat - sk1.nettoMonat)} € mehr als in Klasse 1, nämlich genau die Lohnsteuer: In Klasse 3 fällt bei 2.000 € noch keine an. Klasse 3 gibt es nur für Verheiratete und eingetragene Lebenspartnerschaften, der andere hat dann Klasse 5 und zahlt mehr. Über das ganze Jahr bleibt die gemeinsame Steuer gleich.`,
  },
  {
    frage: 'Was ist der Erwerbstätigen-Freibetrag bei 2.000 Euro brutto?',
    antwort: `Wer arbeitet und ergänzend Grundsicherungsgeld bekommt (bis Juni 2026: Bürgergeld), dem wird nicht der ganze Lohn angerechnet. Bei 2.000 € brutto bleiben ${rund(frei)} € frei, mit einem minderjährigen Kind ${rund(freiMitKind)} €. So setzt sich der Betrag zusammen: 100 € Grundbetrag, 84 € (20 % von 100 bis 520 €), 144 € (30 % von 520 bis 1.000 €) und 20 € (10 % von 1.000 bis 1.200 €). Mit Kind reicht die letzte Stufe bis 1.500 € und bringt 50 €. Das regelt § 11b SGB II.`,
  },
  {
    frage: 'Reicht 2.000 Euro brutto für eine Familie?',
    antwort: `Mit einem Gehalt kaum. Hat das Paar ein Kind, bleiben ${fmt(familie.netto)} € netto in Steuerklasse 3, mit ${rund(KINDERGELD)} € Kindergeld ${fmt(familie.einkommen)} €. Nach der Warmmiete für 75 m² in Duisburg sind es noch ${rund(familie.nachMiete)} € für drei Personen. Das ist weniger als der Regelbedarf in der Grundsicherung von ${rund(REGELBEDARF_FAMILIE)} €. Wohngeld hilft hier deutlich: Bei Mietstufe III sind es für diese Familie rund ${zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat. Dazu kommt oft Kinderzuschlag.`,
  },
  {
    frage: 'Welche Sparquote ist bei 2.000 Euro brutto realistisch?',
    antwort: `Wer allein wohnt, kann kaum etwas zurücklegen. In Duisburg, der günstigsten der 14 größten Großstädte, bleiben nach ${rund(allein.warm)} € Warmmiete ${rund(allein.nachMiete)} €. Alleinlebende geben im Schnitt ${rund(KONSUM_ALLEIN_OHNE_WOHNEN)} € im Monat für alles außer Wohnen aus. Sparen gelingt also nur mit deutlich niedrigeren Ausgaben oder einer geteilten Wohnung. Schon 50 € im Monat sind nach einem Jahr 600 €, eine erste Reserve für Reparaturen.`,
  },
  {
    frage: 'Wo liegt 2.000 Euro brutto im deutschen Lohngefüge?',
    antwort: `Ganz unten: Nur rund ${weniger} % der Vollzeitbeschäftigten verdienen weniger als 2.000 € im Monat. Die Mitte liegt bei rund ${rund(MITTE_VOLLZEIT)} €. Das zeigt die Verdiensterhebung des Statistischen Bundesamts für April 2025, ohne Urlaubs- und Weihnachtsgeld.`,
  },
  {
    frage: 'Was bleibt von einer Gehaltserhöhung bei 2.000 Euro brutto?',
    antwort: `Von 100 € mehr Brutto kommen ${fmt(nettoVonMehrBrutto(BRUTTO, 100))} € netto an, von 500 € mehr ${fmt(nettoVonMehrBrutto(BRUTTO, 500))} € (Steuerklasse 1). Mehr Stunden bringen oft mehr: Wer von 30 auf 40 Wochenstunden geht, kommt bei gleichem Stundenlohn auf ${rund(vollzeit)} € brutto und ${fmt(gehalt(vollzeit, 1).nettoMonat)} € netto.`,
  },
];

// W15B-SPEZIFIK-START
const spezifischerContent = (
  <Karte titel="2.000 Euro brutto: eher Teilzeit als Vollzeit">
    <Zwischentitel>Wo 2.000 € im Vergleich stehen</Zwischentitel>
    <p>
      In Vollzeit verdient fast niemand so wenig: Nur rund {weniger} % der Vollzeitbeschäftigten in Deutschland liegen unter 2.000 € im Monat, die Mitte liegt bei rund {rund(MITTE_VOLLZEIT)} €. Die Zahlen stammen aus der Verdiensterhebung des Statistischen Bundesamts vom April 2025 und enthalten kein Urlaubs- und Weihnachtsgeld.
    </p>
    <Zwischentitel>Wie viele Stunden für 2.000 € erlaubt sind</Zwischentitel>
    <p>
      Der Mindestlohn liegt bei {fmt(ml26.mindestlohn)} € je Stunde (2026) und {fmt(ml27.mindestlohn)} € (2027). Für 2.000 € im Monat dürfen das 2026 höchstens {zahl(ml26.wochenstunden, 1)} und 2027 höchstens {zahl(ml27.wochenstunden, 1)} Wochenstunden sein. Bei 40 Stunden stehen Ihnen 2026 mindestens {fmt(ml26.vollzeit)} € und 2027 mindestens {fmt(ml27.vollzeit)} € zu.
    </p>
    <StundenTabelle brutto={BRUTTO} stunden={[30, 25, 20]} />
    <Zwischentitel>Berufe mit niedrigen Vollzeitgehältern</Zwischentitel>
    <BerufeTabelle berufe={[BERUFE.friseur, BERUFE.gastronomie, BERUFE.gebaeudereinigung, BERUFE.verkauf]} />
    <p>
      In der Gastronomie und beim Friseur kommt oft Trinkgeld dazu. Geben es die Gäste freiwillig, ist es steuerfrei, ohne Obergrenze (§ 3 Nr. 51 EStG).
    </p>
    <Zwischentitel>Allein wohnen mit 2.000 € brutto</Zwischentitel>
    <p>
      Vom Netto bleiben nach der Warmmiete für 50 m² in Duisburg {rund(allein.nachMiete)} €, in München {rund(alleinInStadt(BRUTTO, STAEDTE.muenchen).nachMiete)} €. Alleinlebende geben im Schnitt {rund(KONSUM_ALLEIN_OHNE_WOHNEN)} € im Monat für alles außer Wohnen aus. Das reicht in keiner dieser Städte. Wer allein von 2.000 € brutto lebt, muss sparsamer sein als der Durchschnitt, sich die Wohnung teilen oder eine alte, günstige Miete haben.
    </p>
    <StaedteTabelle brutto={BRUTTO} staedte={[STAEDTE.duisburg, STAEDTE.leipzig, STAEDTE.koeln, STAEDTE.muenchen]} />
    <Zwischentitel>Mit Partner und Kind</Zwischentitel>
    <p>
      Verdient nur einer, bleiben {fmt(familie.netto)} € netto in Steuerklasse 3 und mit dem Kindergeld {fmt(familie.einkommen)} €. Eine Wohnung mit 75 m² kostet in Duisburg rund {rund(familie.warm)} € warm. Es bleiben {rund(familie.nachMiete)} € für drei Personen. In der Grundsicherung liegt allein der Regelbedarf für zwei Erwachsene und ein Kind von 6 bis 13 Jahren bei {rund(REGELBEDARF_FAMILIE)} €, die Miete kommt dort noch dazu. Ohne zweites Gehalt braucht die Familie Unterstützung. <RechnerLink href="/finanzen/wohngeld-rechner">Wohngeld</RechnerLink> macht viel aus: In einer Stadt mit Mietstufe III sind es rund {zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat, dazu kommt oft Kinderzuschlag.
    </p>
    <Zwischentitel>Was mehr Stunden oder ein höherer Lohn bringen</Zwischentitel>
    <MehrBruttoTabelle brutto={BRUTTO} />
    <p>
      Mehr Stunden wirken stärker als eine übliche Lohnerhöhung: Von 30 auf 40 Wochenstunden steigt das Brutto bei gleichem Stundenlohn auf {rund(vollzeit)} €, das Netto um {rund(gehalt(vollzeit, 1).nettoMonat - sk1.nettoMonat)} €. Andere Fälle rechnet der <RechnerLink href="/arbeit/teilzeit-rechner">Teilzeit-Rechner</RechnerLink>.
    </p>
  </Karte>
);
// W15B-SPEZIFIK-END

const subtypBlock = (
  <Karte titel="Grundsicherungsgeld neben 2.000 Euro brutto">
    <p>
      Seit dem 1. Juli 2026 heißt das Bürgergeld Grundsicherungsgeld. Auch wer arbeitet, kann es ergänzend bekommen, wenn Lohn und andere Einnahmen nicht reichen. Ein Teil des Lohns bleibt dabei frei (§ 11b SGB II):
    </p>
    <ul className="list-disc pl-5 space-y-1">
      <li>die ersten 100 € ganz</li>
      <li>von 100 bis 520 €: 20 %, das sind 84 €</li>
      <li>von 520 bis 1.000 €: 30 %, das sind 144 €</li>
      <li>von 1.000 bis 1.200 €: 10 %, das sind 20 €; mit einem minderjährigen Kind bis 1.500 €, das sind 50 €</li>
    </ul>
    <p>
      Bei 2.000 € brutto ist der Höchstbetrag erreicht: <strong>{rund(frei)} €</strong>, mit Kind <strong>{rund(freiMitKind)} €</strong>.
    </p>
    <p>
      <strong>Beispiel für eine Person allein:</strong> Vom Netto von {fmt(sk1.nettoMonat)} € gehen {rund(frei)} € Freibetrag ab, angerechnet werden also {fmt(sk1.nettoMonat - frei)} €. Der Regelsatz beträgt {rund(REGELSATZ_ALLEIN)} €. Ein Anspruch entsteht damit erst, wenn die Warmmiete über {rund(mietgrenze)} € liegt und das Jobcenter sie als angemessen anerkennt. Außerdem darf das Vermögen nicht zu hoch sein.
    </p>
    <p>
      Deckt schon Wohngeld den Bedarf, geht es vor. Für eine Person allein sind es bei 2.000 € brutto und Mietstufe III rund {zehner(wohngeld(BRUTTO, 1, 'III'))} € im Monat. Beides lässt sich hier prüfen: <RechnerLink href="/finanzen/buergergeld-rechner">Bürgergeld-Rechner</RechnerLink> und <RechnerLink href="/finanzen/wohngeld-rechner">Wohngeld-Rechner</RechnerLink>.
    </p>
  </Karte>
);

export default function Page() {
  return (
    <BruttoNettoLongTail
      brutto={BRUTTO}
      seoText={`Mit 2.000 € brutto arbeiten Sie vermutlich in Teilzeit: Bei 40 Wochenstunden schreibt der Mindestlohn 2026 mindestens ${fmt(ml26.vollzeit)} € vor, 2027 sind es ${fmt(ml27.vollzeit)} €. Die Lohnsteuer ist mit ${fmt(sk1.lohnsteuer)} € in Steuerklasse 1 noch niedrig. Den größten Teil der Abzüge machen die Beiträge zur Sozialversicherung aus.`}
      faq={faq}
      spezifischerContent={spezifischerContent}
      subtypBlock={subtypBlock}
      quellen={[QUELLE.verteilung, QUELLE.entgeltatlas, QUELLE.mieten, QUELLE.nebenkosten, QUELLE.ausgaben, QUELLE.mindestlohn, QUELLE.freibetrag, QUELLE.wohngeld, QUELLE.lohnsteuer]}
      letzteAktualisierung={LETZTE_AKTUALISIERUNG}
      zeigtAuthorBio={true}
    />
  );
}
