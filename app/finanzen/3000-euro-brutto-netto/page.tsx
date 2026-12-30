import type { Metadata } from 'next';
import BruttoNettoLongTail from '@/components/seo/BruttoNettoLongTail';
import { BerufeTabelle, Karte, MehrBruttoTabelle, QUELLE, RechnerLink, StaedteTabelle, TeilzeitTabelle, Zwischentitel } from '@/components/seo/GehaltsseitenBausteine';
import { alleinInStadt, familieInStadt, fmt, gehalt, KINDERGELD, MITTE_VOLLZEIT, nettoVonMehrBrutto, RECHENJAHR, rund, wohngeld, zahl, zehner } from '@/lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, STAEDTE } from '@/lib/berechnungen/verdienststatistik';

const BRUTTO = 3000;
const LETZTE_AKTUALISIERUNG = '2026-12-30';
// Alle Beträge in den Texten kommen aus derselben Rechnung wie die Tabelle, Vergleichswerte aus verdienststatistik.ts.
const sk1 = gehalt(BRUTTO, 1);
const sk3 = gehalt(BRUTTO, 3);
const weniger = zahl(anteilMitWenigerVerdienst(BRUTTO));
const allein = alleinInStadt(BRUTTO, STAEDTE.dortmund);
const inMuenchen = alleinInStadt(BRUTTO, STAEDTE.muenchen);
const familie = familieInStadt(BRUTTO, STAEDTE.dortmund);
const vierTage = gehalt(BRUTTO * 0.8, 1);

const TITEL = `3.000 € brutto = ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR})`;
const DESC = `3.000 € brutto: ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Steuerklasse 3 (${RECHENJAHR}). Mit Berufen, Mieten und Teilzeit im Vergleich.`;

export const metadata: Metadata = {
  title: TITEL,
  description: DESC,
  keywords: '3000 euro brutto wieviel netto, 3000 brutto netto, 3000 euro brutto, gehalt 3000 brutto, 3000 brutto steuerklasse 1, 4 tage woche 3000 brutto',
  openGraph: {
    title: TITEL,
    description: DESC,
    url: 'https://www.rechenfix.de/finanzen/3000-euro-brutto-netto',
    siteName: 'Rechenfix.de',
    type: 'website',
    locale: 'de_DE',
    images: [{ url: 'https://www.rechenfix.de/opengraph-image', width: 1200, height: 630, alt: `3.000 Euro brutto netto ${RECHENJAHR} — Rechenfix.de` }],
  },
  twitter: { card: 'summary_large_image', title: TITEL, description: DESC },
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/3000-euro-brutto-netto' },
};

const faq = [
  {
    frage: '3.000 Euro brutto — wie viel netto in Steuerklasse 1?',
    antwort: `Es bleiben ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR}), wenn Sie gesetzlich versichert und kinderlos sind. Die Abzüge machen ${zahl(sk1.abzuegeProzent, 1)} % aus. Kirchensteuer kommt dazu: 9 % der Lohnsteuer, hier rund ${rund(sk1.lohnsteuer * 0.09)} €, in Bayern und Baden-Württemberg 8 % und damit rund ${rund(sk1.lohnsteuer * 0.08)} €.`,
  },
  {
    frage: 'Welche Berufe verdienen typischerweise 3.000 Euro brutto?',
    antwort: `Rund 3.000 € sind das mittlere Vollzeitgehalt in mehreren Ausbildungsberufen: Verkauf ${rund(BERUFE.verkauf.mitte)} €, Bäckerei ${rund(BERUFE.baecker.mitte)} €, Küche ${rund(BERUFE.koch.mitte)} €. Berufskraftfahrerinnen und Berufskraftfahrer liegen mit ${rund(BERUFE.berufskraftfahrer.mitte)} € etwas darüber. Die Werte stammen aus dem Entgeltatlas der Bundesagentur für Arbeit (2025) und enthalten Urlaubs- und Weihnachtsgeld.`,
  },
  {
    frage: 'Wie viel netto bei 3.000 Euro brutto in Steuerklasse 3?',
    antwort: `${fmt(sk3.nettoMonat)} € netto, das sind ${fmt(sk3.nettoMonat - sk1.nettoMonat)} € mehr im Monat als in Steuerklasse 1. Klasse 3 setzt voraus, dass Sie verheiratet oder verpartnert sind und der andere Klasse 5 nimmt. Dort sind die Abzüge höher. Mit der Steuererklärung gleicht sich das aus: Die gemeinsame Steuer für das Jahr ist dieselbe wie mit 4 und 4.`,
  },
  {
    frage: 'Reicht 3.000 Euro brutto für eine Familie mit Kind?',
    antwort: `Mit einem Gehalt nur knapp. In Steuerklasse 3 mit Kind bleiben ${fmt(familie.netto)} € netto, dazu ${rund(KINDERGELD)} € Kindergeld, zusammen ${fmt(familie.einkommen)} €. Nach ${rund(familie.warm)} € Warmmiete für 75 m² in Dortmund sind es ${rund(familie.nachMiete)} € für drei Personen. Bei einer so hohen Miete kommt meist Wohngeld dazu, in einer Stadt mit Mietstufe III rund ${zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat.`,
  },
  {
    frage: 'Welche Sparquote ist bei 3.000 Euro brutto realistisch?',
    antwort: `Das hängt an der Miete. Wer allein in Dortmund lebt, behält nach der Warmmiete ${rund(allein.nachMiete)} € und nach durchschnittlichen Ausgaben ${rund(allein.nachAusgaben)} €, das sind ${zahl((allein.nachAusgaben / allein.netto) * 100)} % des Nettos. In München ginge die gleiche Rechnung nicht auf: Dort fehlen ${rund(-inMuenchen.nachAusgaben)} €. 10 % des Nettos wären rund ${rund(sk1.nettoMonat * 0.1)} € im Monat.`,
  },
  {
    frage: 'Wo liegt 3.000 Euro brutto im deutschen Lohngefüge?',
    antwort: `Im unteren Fünftel: Rund ${weniger} % der Vollzeitbeschäftigten verdienen weniger als 3.000 €, die übrigen mehr. Die Mitte liegt bei rund ${rund(MITTE_VOLLZEIT)} €. Quelle ist die Verdiensterhebung des Statistischen Bundesamts vom April 2025, ohne Urlaubs- und Weihnachtsgeld.`,
  },
  {
    frage: 'Was bleibt von einer Gehaltserhöhung bei 3.000 Euro brutto?',
    antwort: `Von 100 € mehr kommen ${fmt(nettoVonMehrBrutto(BRUTTO, 100))} € an. 3 % mehr sind 90 € brutto und ${fmt(nettoVonMehrBrutto(BRUTTO, 90))} € netto im Monat, 5 % mehr 150 € brutto und ${fmt(nettoVonMehrBrutto(BRUTTO, 150))} € netto. Der Schritt auf 3.500 € bringt ${fmt(nettoVonMehrBrutto(BRUTTO, 500))} €. Alles gilt für Steuerklasse 1 ohne Kirchensteuer.`,
  },
  {
    frage: 'Wie viel netto bleibt bei 3.000 Euro brutto und einer Vier-Tage-Woche?',
    antwort: `Wer von 40 auf 32 Stunden geht, bekommt bei gleichem Stundenlohn 2.400 € brutto und ${fmt(vierTage.nettoMonat)} € netto. Das Brutto sinkt um 20 %, das Netto nur um ${zahl((1 - vierTage.nettoMonat / sk1.nettoMonat) * 100)} %, weil die Lohnsteuer stärker fällt. Weniger werden aber auch die Rentenpunkte, und Arbeitslosengeld, Elterngeld und Krankengeld richten sich nach dem niedrigeren Verdienst.`,
  },
];

// W15B-SPEZIFIK-START
const spezifischerContent = (
  <Karte titel="3.000 Euro brutto: in vielen Ausbildungsberufen das mittlere Gehalt">
    <Zwischentitel>Wo 3.000 € im Vergleich stehen</Zwischentitel>
    <p>
      Über alle Berufe gesehen ist es wenig: Rund {weniger} % der Vollzeitbeschäftigten verdienen weniger als 3.000 €, die Mitte liegt bei rund {rund(MITTE_VOLLZEIT)} €. Darin stecken auch Stellen für Studierte, für Leitung und in der Industrie. Im Handwerk mit Lebensmitteln, im Verkauf und in der Küche sieht es anders aus.
    </p>
    <Zwischentitel>Berufe, in denen 3.000 € üblich sind</Zwischentitel>
    <BerufeTabelle berufe={[BERUFE.verkauf, BERUFE.baecker, BERUFE.koch, BERUFE.berufskraftfahrer]} />
    <p>
      In Verkauf, Bäckerei und Küche verdient die Hälfte der Fachkräfte mehr als rund 3.000 € und die Hälfte weniger. Wer dort einige Jahre Erfahrung hat und darunter liegt, hat ein gutes Argument für das nächste Gespräch.
    </p>
    <Zwischentitel>Allein wohnen mit 3.000 € brutto</Zwischentitel>
    <p>
      Hier entscheidet der Wohnort. In Dortmund kostet eine Wohnung mit 50 m² in der Anzeige rund {rund(allein.kalt)} € kalt und {rund(allein.warm)} € warm, das sind {zahl(allein.mietanteil)} % des Nettos. In München sind es {rund(inMuenchen.warm)} € und {zahl(inMuenchen.mietanteil)} %. Wer in Dortmund so viel ausgibt wie andere Alleinlebende, behält {rund(allein.nachAusgaben)} € im Monat übrig.
    </p>
    <StaedteTabelle brutto={BRUTTO} staedte={[STAEDTE.dortmund, STAEDTE.bremen, STAEDTE.hamburg, STAEDTE.muenchen]} />
    <Zwischentitel>Familie mit einem Gehalt</Zwischentitel>
    <p>
      Ein Kind, zwei Erwachsene, ein Gehalt: In Steuerklasse 3 bleiben {fmt(familie.netto)} € netto, mit Kindergeld {fmt(familie.einkommen)} €. Nach der Warmmiete für 75 m² in Dortmund sind es {rund(familie.nachMiete)} €. Das ist wenig für drei Personen. Bei diesem Gehalt gibt es aber oft noch Wohngeld: In einer Stadt mit Mietstufe III sind es rund {zehner(wohngeld(BRUTTO, 3, 'III'))} € im Monat, wenn die Miete den Höchstbetrag erreicht. Ihren Anspruch schätzt der <RechnerLink href="/finanzen/wohngeld-rechner">Wohngeld-Rechner</RechnerLink>, der Antrag geht an die Wohngeldstelle der Stadt.
    </p>
    <Zwischentitel>Was eine Gehaltserhöhung bringt</Zwischentitel>
    <MehrBruttoTabelle brutto={BRUTTO} />
    <p>
      Von jeder Erhöhung geht mehr ab als vom bisherigen Gehalt im Schnitt ({zahl(sk1.abzuegeProzent)} %), weil der Steuersatz auf den letzten Euro höher ist als auf die ersten. Weniger als vorher haben Sie dadurch nie. Mit Ihren Zahlen rechnet der <RechnerLink href="/finanzen/gehaltserhoehung-rechner">Gehaltserhöhung-Rechner</RechnerLink>.
    </p>
  </Karte>
);
// W15B-SPEZIFIK-END

const subtypBlock = (
  <Karte titel="Vier-Tage-Woche mit 3.000 Euro brutto">
    <p>
      Wer weniger Stunden arbeitet, verliert netto weniger als brutto. So sieht das bei 3.000 € in Vollzeit aus:
    </p>
    <TeilzeitTabelle brutto={BRUTTO} />
    <p>
      Bei 32 Stunden sind es 600 € weniger brutto und {rund(sk1.nettoMonat - vierTage.nettoMonat)} € weniger netto. Der Stundenlohn nach Abzügen steigt dadurch sogar etwas.
    </p>
    <p>
      Rechnen Sie die Folgen mit ein: Für die Rente zählt das niedrigere Brutto, bei 2.400 € statt 3.000 € entstehen ein Fünftel weniger Rentenpunkte. Elterngeld, Krankengeld und Arbeitslosengeld fallen ebenfalls niedriger aus. Soll es nur für eine Zeit sein, hilft die Brückenteilzeit: In Betrieben mit mehr als 45 Beschäftigten können Sie für ein bis fünf Jahre verkürzen und kehren danach zur alten Stundenzahl zurück (§ 9a TzBfG).
    </p>
  </Karte>
);

export default function Page() {
  return (
    <BruttoNettoLongTail
      brutto={BRUTTO}
      seoText={`Mit 3.000 € brutto verdienen Sie mehr als rund ${weniger} % der Vollzeitbeschäftigten und so viel wie die Mitte in Verkauf, Bäckerei und Küche. Davon bleiben ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1. Ob das reicht, hängt vor allem von der Miete ab.`}
      faq={faq}
      spezifischerContent={spezifischerContent}
      subtypBlock={subtypBlock}
      quellen={[QUELLE.verteilung, QUELLE.entgeltatlas, QUELLE.mieten, QUELLE.nebenkosten, QUELLE.ausgaben, QUELLE.wohngeld, QUELLE.brueckenteilzeit, QUELLE.lohnsteuer]}
      letzteAktualisierung={LETZTE_AKTUALISIERUNG}
      zeigtAuthorBio={true}
    />
  );
}
