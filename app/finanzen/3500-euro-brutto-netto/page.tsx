import type { Metadata } from 'next';
import BruttoNettoLongTail from '@/components/seo/BruttoNettoLongTail';
import { BerufeTabelle, Karte, MehrBruttoTabelle, QUELLE, RechnerLink, StaedteTabelle, Zwischentitel } from '@/components/seo/GehaltsseitenBausteine';
import { alleinInStadt, betriebsrente, depotZulage, familieInStadt, fmt, gehalt, KINDERGELD, MITTE_VOLLZEIT, nettoVonMehrBrutto, RECHENJAHR, rund, wohngeld, zahl, zehner } from '@/lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, STAEDTE } from '@/lib/berechnungen/verdienststatistik';

const BRUTTO = 3500;
const LETZTE_AKTUALISIERUNG = '2026-12-30';
// Alle Beträge in den Texten kommen aus derselben Rechnung wie die Tabelle, Vergleichswerte aus verdienststatistik.ts.
const sk1 = gehalt(BRUTTO, 1);
const sk3 = gehalt(BRUTTO, 3);
const weniger = zahl(anteilMitWenigerVerdienst(BRUTTO));
const allein = alleinInStadt(BRUTTO, STAEDTE.dresden);
const familie = familieInStadt(BRUTTO, STAEDTE.dresden);
const vierTage = gehalt(BRUTTO * 0.8, 1);
const rente = betriebsrente(BRUTTO, 100);

const TITEL = `3.500 € brutto = ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR})`;
const DESC = `3.500 € brutto: ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Steuerklasse 3 (${RECHENJAHR}). Mit Berufen, Mieten und Altersvorsorge im Vergleich.`;

export const metadata: Metadata = {
  title: TITEL,
  description: DESC,
  keywords: '3500 euro brutto wieviel netto, 3500 brutto netto, 3500 euro brutto, gehalt 3500 brutto, dresden gehalt, entgeltumwandlung 100 euro',
  openGraph: {
    title: TITEL,
    description: DESC,
    url: 'https://www.rechenfix.de/finanzen/3500-euro-brutto-netto',
    siteName: 'Rechenfix.de',
    type: 'website',
    locale: 'de_DE',
    images: [{ url: 'https://www.rechenfix.de/opengraph-image', width: 1200, height: 630, alt: `3.500 Euro brutto netto ${RECHENJAHR} — Rechenfix.de` }],
  },
  twitter: { card: 'summary_large_image', title: TITEL, description: DESC },
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/3500-euro-brutto-netto' },
};

const faq = [
  {
    frage: '3.500 Euro brutto — wie viel netto in Steuerklasse 1?',
    antwort: `Im Jahr ${RECHENJAHR} sind es ${fmt(sk1.nettoMonat)} € netto. Die Abzüge betragen ${fmt(sk1.gesamtAbzuege)} € oder ${zahl(sk1.abzuegeProzent, 1)} %. Das gilt für gesetzlich Versicherte ohne Kinder und ohne Kirchensteuer. Gegenüber 3.000 € brutto bleiben ${fmt(sk1.nettoMonat - gehalt(3000, 1).nettoMonat)} € mehr übrig.`,
  },
  {
    frage: 'Welche Berufe verdienen typischerweise 3.500 Euro brutto?',
    antwort: `Fachkräfte mit Ausbildung. Etwas unter 3.500 € liegt die Mitte bei Medizinischen Fachangestellten (${rund(BERUFE.mfa.mitte)} €), in Tischlereien (${rund(BERUFE.tischler.mitte)} €) und im Lager (${rund(BERUFE.lager.mitte)} €). Im Büromanagement liegt sie mit ${rund(BERUFE.buero.mitte)} € schon höher. Das sind Vollzeitgehälter für 2025 aus dem Entgeltatlas der Bundesagentur für Arbeit, mit Urlaubs- und Weihnachtsgeld.`,
  },
  {
    frage: 'Wie viel netto bei 3.500 Euro brutto in Steuerklasse 3?',
    antwort: `In Steuerklasse 3 bleiben ${fmt(sk3.nettoMonat)} € netto, also ${fmt(sk3.nettoMonat - sk1.nettoMonat)} € mehr als in Klasse 1. Den Vorteil gibt es nur zusammen mit Klasse 5 für die Partnerin oder den Partner. Auf das Jahr gerechnet zahlen beide so viel Steuer wie mit 4 und 4, der Rest gleicht sich mit der Steuererklärung aus.`,
  },
  {
    frage: 'Reicht 3.500 Euro brutto für eine Familie in Dresden?',
    antwort: `Mit einem Gehalt und einem Kind ja, aber ohne große Sprünge. In Steuerklasse 3 bleiben in Sachsen ${fmt(familie.netto)} € netto, mit ${rund(KINDERGELD)} € Kindergeld ${fmt(familie.einkommen)} €. Eine Wohnung mit 75 m² kostet rund ${rund(familie.warm)} € warm. Danach sind es ${rund(familie.nachMiete)} € für drei Personen. In München wären es nach der Miete nur ${rund(familieInStadt(BRUTTO, STAEDTE.muenchen).nachMiete)} €.`,
  },
  {
    frage: 'Welche Sparquote ist bei 3.500 Euro brutto realistisch?',
    antwort: `In Dresden bleiben allein nach Warmmiete und durchschnittlichen Ausgaben ${rund(allein.nachAusgaben)} € im Monat, das sind ${zahl((allein.nachAusgaben / allein.netto) * 100)} % des Nettos. Ein Teil davon gehört auf ein Tagesgeldkonto, bis zwei bis drei Monatsgehälter zusammen sind. In teuren Städten bleibt weniger, in München gar nichts.`,
  },
  {
    frage: 'Wo liegt 3.500 Euro brutto im deutschen Lohngefüge?',
    antwort: `Im unteren Mittelfeld: Rund ${weniger} % der Vollzeitbeschäftigten verdienen weniger als 3.500 €, gut zwei Drittel mehr. Zur Mitte bei rund ${rund(MITTE_VOLLZEIT)} € fehlen etwa ${rund(MITTE_VOLLZEIT - BRUTTO)} €. Die Zahlen kommen vom Statistischen Bundesamt (April 2025, ohne Urlaubs- und Weihnachtsgeld).`,
  },
  {
    frage: 'Was bleibt von einer Gehaltserhöhung bei 3.500 Euro brutto?',
    antwort: `Von 100 € mehr Brutto bleiben ${fmt(nettoVonMehrBrutto(BRUTTO, 100))} € netto (Steuerklasse 1). Eine Erhöhung um 3 % bringt ${fmt(nettoVonMehrBrutto(BRUTTO, BRUTTO * 0.03))} € im Monat, um 5 % ${fmt(nettoVonMehrBrutto(BRUTTO, BRUTTO * 0.05))} €. Bis zur Mitte aller Vollzeitgehälter wären es ${rund(MITTE_VOLLZEIT - BRUTTO)} € brutto und ${rund(nettoVonMehrBrutto(BRUTTO, MITTE_VOLLZEIT - BRUTTO))} € netto mehr.`,
  },
  {
    frage: 'Wie viel netto bleibt bei 3.500 Euro brutto und 80 Prozent Teilzeit?',
    antwort: `2.800 € brutto und ${fmt(vierTage.nettoMonat)} € netto in Steuerklasse 1. Gegenüber Vollzeit fehlen 700 € brutto, netto aber nur ${rund(sk1.nettoMonat - vierTage.nettoMonat)} €. Der Teilzeit-Rechner rechnet andere Stundenzahlen und den Urlaubsanspruch.`,
  },
];

// W15B-SPEZIFIK-START
const spezifischerContent = (
  <Karte titel="3.500 Euro brutto: ein Drittel verdient weniger, zwei Drittel mehr">
    <Zwischentitel>Wo 3.500 € im Vergleich stehen</Zwischentitel>
    <p>
      3.500 € liegen unter der Mitte, aber nicht weit: Rund {weniger} % der Vollzeitbeschäftigten verdienen weniger, die Mitte liegt bei rund {rund(MITTE_VOLLZEIT)} €. Zwischen 3.300 und 3.700 € verdienen so viele Menschen wie in keinem anderen Bereich dieser Breite. Die Zahlen gelten für April 2025, ohne Urlaubs- und Weihnachtsgeld.
    </p>
    <Zwischentitel>Berufe mit Gehältern um 3.500 €</Zwischentitel>
    <BerufeTabelle berufe={[BERUFE.mfa, BERUFE.tischler, BERUFE.lager, BERUFE.elektro, BERUFE.buero]} />
    <p>
      In Praxen, Tischlereien und Lagern liegen 3.500 € etwas über der Mitte. In der Gebäudetechnik und im Büro sind es weniger als üblich. Ein Berufsabschluss sagt also noch nicht, ob 3.500 € viel oder wenig sind.
    </p>
    <Zwischentitel>Allein wohnen mit 3.500 € brutto</Zwischentitel>
    <p>
      In Dresden bleiben {fmt(allein.netto)} € netto. Das sind {fmt(sk1.nettoMonat - allein.netto)} € weniger als außerhalb Sachsens, weil Beschäftigte dort einen halben Prozentpunkt mehr für die Pflegeversicherung zahlen. Für 50 m² verlangen Anzeigen rund {rund(allein.kalt)} € kalt, mit Nebenkosten {rund(allein.warm)} €. Nach der Miete bleiben {rund(allein.nachMiete)} €. Wer so viel ausgibt wie andere Alleinlebende, behält am Monatsende {rund(allein.nachAusgaben)} €. In München wäre das Geld vorher aufgebraucht.
    </p>
    <StaedteTabelle brutto={BRUTTO} staedte={[STAEDTE.dresden, STAEDTE.nuernberg, STAEDTE.berlin, STAEDTE.muenchen]} />
    <p>
      Die Tabelle rechnet mit Mieten aus Anzeigen, in Dresden {fmt(STAEDTE.dresden.mieteQm)} € je m². Wer schon länger in seiner Wohnung lebt, zahlt meist weniger und hat entsprechend mehr übrig.
    </p>
    <Zwischentitel>Familie mit einem Kind in Dresden</Zwischentitel>
    <p>
      Mit einem Gehalt in Steuerklasse 3 und Kindergeld kommen {rund(familie.einkommen)} € im Monat zusammen. Nach der Warmmiete für 75 m² sind es {rund(familie.nachMiete)} €. Das reicht für ein Leben ohne Zuschüsse, aber für wenig Rücklagen. Bei hoher Miete gibt es noch etwas <RechnerLink href="/finanzen/wohngeld-rechner">Wohngeld</RechnerLink>, in einer Stadt mit Mietstufe III rund {zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat.
    </p>
    <Zwischentitel>Was eine Gehaltserhöhung bringt</Zwischentitel>
    <MehrBruttoTabelle brutto={BRUTTO} />
  </Karte>
);
// W15B-SPEZIFIK-END

const subtypBlock = (
  <Karte titel="Altersvorsorge mit 3.500 Euro brutto">
    <p>
      Zwei Wege bringen Geld dazu, das Sie sonst nicht bekämen.
    </p>
    <p>
      <strong>Betriebsrente über Entgeltumwandlung:</strong> Fließen 100 € vom Brutto in den Vertrag, fehlen netto nur {fmt(rente.kostetNetto)} €. Der Arbeitgeber muss in der Regel 15 % dazugeben, also landen {rund(rente.imVertrag)} € im Vertrag (§ 1a BetrAVG). Der Haken: Auf die spätere Betriebsrente zahlen Sie Steuern und, oberhalb eines Freibetrags, Beiträge zur Krankenversicherung. Die gesetzliche Rente fällt etwas niedriger aus.
    </p>
    <p>
      <strong>Altersvorsorgedepot:</strong> Ab 2027 fördert der Staat Sparpläne mit Fonds. Er legt 50 Cent je Euro auf die ersten 360 € im Jahr und 25 Cent je Euro bis 1.800 €:
    </p>
    <ul className="list-disc pl-5 space-y-1">
      <li>30 € im Monat (360 € im Jahr): {rund(depotZulage(360))} € Zulage</li>
      <li>100 € im Monat (1.200 € im Jahr): {rund(depotZulage(1200))} € Zulage</li>
      <li>150 € im Monat (1.800 € im Jahr): {rund(depotZulage(1800))} € Zulage, mehr gibt es nicht</li>
    </ul>
    <p>
      Mit Kindern kommen weitere Zulagen dazu. Das Geld ist bis ins Rentenalter gebunden. Vorher sollte eine Reserve von zwei bis drei Monatsgehältern da sein. Was aus einem Sparplan werden kann, zeigt der <RechnerLink href="/finanzen/etf-sparplanrechner">ETF-Sparplanrechner</RechnerLink>.
    </p>
  </Karte>
);

export default function Page() {
  return (
    <BruttoNettoLongTail
      brutto={BRUTTO}
      seoText={`3.500 € brutto sind ein Gehalt im unteren Mittelfeld: Rund ein Drittel der Vollzeitbeschäftigten verdient weniger, zwei Drittel mehr. In Steuerklasse 1 bleiben ${fmt(sk1.nettoMonat)} € netto, in Sachsen ${fmt(allein.netto)} €.`}
      faq={faq}
      spezifischerContent={spezifischerContent}
      subtypBlock={subtypBlock}
      quellen={[QUELLE.verteilung, QUELLE.entgeltatlas, QUELLE.mieten, QUELLE.nebenkosten, QUELLE.ausgaben, QUELLE.wohngeld, QUELLE.betriebsrente, QUELLE.depot, QUELLE.lohnsteuer]}
      letzteAktualisierung={LETZTE_AKTUALISIERUNG}
      zeigtAuthorBio={true}
    />
  );
}
