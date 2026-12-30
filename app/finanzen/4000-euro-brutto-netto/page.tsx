import type { Metadata } from 'next';
import BruttoNettoLongTail from '@/components/seo/BruttoNettoLongTail';
import { BerufeTabelle, Karte, MehrBruttoTabelle, QUELLE, StaedteTabelle, StufenTabelle, Zwischentitel } from '@/components/seo/GehaltsseitenBausteine';
import { alleinInStadt, familieInStadt, fmt, gehalt, KINDERGELD, MITTE_VOLLZEIT, nettoVonMehrBrutto, RECHENJAHR, rund, zahl } from '@/lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, KONSUMAUSGABEN, STAEDTE } from '@/lib/berechnungen/verdienststatistik';

const BRUTTO = 4000;
const LETZTE_AKTUALISIERUNG = '2026-12-30';
// Alle Beträge in den Texten kommen aus derselben Rechnung wie die Tabelle, Vergleichswerte aus verdienststatistik.ts.
const sk1 = gehalt(BRUTTO, 1);
const sk3 = gehalt(BRUTTO, 3);
const weniger = zahl(anteilMitWenigerVerdienst(BRUTTO));
const allein = alleinInStadt(BRUTTO, STAEDTE.koeln);
const familie = familieInStadt(BRUTTO, STAEDTE.koeln);
const vierTage = gehalt(BRUTTO * 0.8, 1);
const plus100 = nettoVonMehrBrutto(BRUTTO, 100);

const TITEL = `4.000 € brutto = ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR})`;
const DESC = `4.000 € brutto: ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Steuerklasse 3 (${RECHENJAHR}). Mit Berufen, Mieten und Gehaltserhöhung im Vergleich.`;

export const metadata: Metadata = {
  title: TITEL,
  description: DESC,
  keywords: '4000 euro brutto wieviel netto, 4000 brutto netto, 4000 euro brutto, gehalt 4000 brutto, 4000 brutto steuerklasse 1, 4000 brutto koeln',
  openGraph: {
    title: TITEL,
    description: DESC,
    url: 'https://www.rechenfix.de/finanzen/4000-euro-brutto-netto',
    siteName: 'Rechenfix.de',
    type: 'website',
    locale: 'de_DE',
    images: [{ url: 'https://www.rechenfix.de/opengraph-image', width: 1200, height: 630, alt: `4.000 Euro brutto netto ${RECHENJAHR} — Rechenfix.de` }],
  },
  twitter: { card: 'summary_large_image', title: TITEL, description: DESC },
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/4000-euro-brutto-netto' },
};

const faq = [
  {
    frage: '4.000 Euro brutto — wie viel netto in Steuerklasse 1?',
    antwort: `Es bleiben ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR}). Die Lohnsteuer beträgt ${fmt(sk1.lohnsteuer)} €, die Sozialversicherung ${fmt(sk1.gesamtAbzuege - sk1.lohnsteuer)} €, zusammen ${zahl(sk1.abzuegeProzent, 1)} % des Bruttos. Wer in der Kirche ist, zahlt rund ${rund(sk1.lohnsteuer * 0.09)} € mehr.`,
  },
  {
    frage: 'Welche Berufe verdienen typischerweise 4.000 Euro brutto?',
    antwort: `Zum Beispiel Kaufleute für Büromanagement (Mitte ${rund(BERUFE.buero.mitte)} €) und Elektronikerinnen und Elektroniker in der Gebäudetechnik (${rund(BERUFE.elektro.mitte)} €). In Kitas (${rund(BERUFE.erzieher.mitte)} €) und in der Altenpflege (${rund(BERUFE.altenpflege.mitte)} €) liegt die Mitte schon darüber. Die Zahlen aus dem Entgeltatlas der Bundesagentur für Arbeit gelten für Vollzeit im Jahr 2025, mit Urlaubs- und Weihnachtsgeld.`,
  },
  {
    frage: 'Wie viel netto bei 4.000 Euro brutto in Steuerklasse 3?',
    antwort: `Es bleiben ${fmt(sk3.nettoMonat)} € netto, ${fmt(sk3.nettoMonat - sk1.nettoMonat)} € mehr im Monat als in Klasse 1. Klasse 3 steht Verheirateten und Verpartnerten offen, wenn der andere Klasse 5 wählt. Bei zwei ähnlichen Gehältern lohnt sich das nicht, dann ist 4 und 4 besser. Die Steuer für das Jahr ist in beiden Fällen gleich.`,
  },
  {
    frage: 'Reicht 4.000 Euro brutto für eine Familie in Köln?',
    antwort: `Für ein Paar mit einem Kind und nur einem Gehalt ist es knapp, aber machbar. In Steuerklasse 3 mit Kind bleiben ${fmt(familie.netto)} € netto, mit ${rund(KINDERGELD)} € Kindergeld ${fmt(familie.einkommen)} €. 75 m² kosten in Köln rund ${rund(familie.warm)} € warm. Es bleiben ${rund(familie.nachMiete)} € für drei Personen. In Leipzig wären es ${rund(familieInStadt(BRUTTO, STAEDTE.leipzig).nachMiete)} €.`,
  },
  {
    frage: 'Welche Sparquote ist bei 4.000 Euro brutto realistisch?',
    antwort: `Wer allein in Köln lebt und so viel ausgibt wie der Durchschnitt, behält ${rund(allein.nachAusgaben)} € im Monat, ${zahl((allein.nachAusgaben / allein.netto) * 100)} % des Nettos. In Leipzig sind es ${rund(alleinInStadt(BRUTTO, STAEDTE.leipzig).nachAusgaben)} €. 10 % des Nettos wären rund ${rund(sk1.nettoMonat * 0.1)} €, 15 % rund ${rund(sk1.nettoMonat * 0.15)} €.`,
  },
  {
    frage: 'Wo liegt 4.000 Euro brutto im deutschen Lohngefüge?',
    antwort: `Fast genau in der Mitte: Rund ${weniger} % der Vollzeitbeschäftigten verdienen weniger als 4.000 €, die übrigen mehr. Die Mitte liegt bei rund ${rund(MITTE_VOLLZEIT)} € (Statistisches Bundesamt, April 2025, ohne Urlaubs- und Weihnachtsgeld). Der Durchschnitt liegt höher, weil sehr hohe Gehälter ihn nach oben ziehen.`,
  },
  {
    frage: 'Was bleibt von einer Gehaltserhöhung bei 4.000 Euro brutto?',
    antwort: `Von 100 € mehr Brutto kommen ${fmt(plus100)} € an (Steuerklasse 1). Wer ${rund(BRUTTO * 1.05)} € statt 4.000 € verdient (5 % mehr), hat ${fmt(nettoVonMehrBrutto(BRUTTO, BRUTTO * 0.05))} € mehr auf dem Konto. Bis 5.000 € brutto wächst das Netto um ${fmt(nettoVonMehrBrutto(BRUTTO, 1000))} €.`,
  },
  {
    frage: 'Wie viel netto bleibt bei 4.000 Euro brutto und 80 Prozent Teilzeit?',
    antwort: `3.200 € brutto und ${fmt(vierTage.nettoMonat)} € netto. Statt 800 € brutto fehlen netto ${rund(sk1.nettoMonat - vierTage.nettoMonat)} €. Das Netto sinkt also um ${zahl((1 - vierTage.nettoMonat / sk1.nettoMonat) * 100)} % bei 20 % weniger Arbeitszeit (Steuerklasse 1).`,
  },
];

// W15B-SPEZIFIK-START
const spezifischerContent = (
  <Karte titel="4.000 Euro brutto: knapp unter der Mitte">
    <Zwischentitel>Wo 4.000 € im Vergleich stehen</Zwischentitel>
    <p>
      Rund {weniger} von 100 Vollzeitbeschäftigten verdienen weniger als 4.000 € im Monat. Damit liegt das Gehalt nur knapp unter der Mitte von rund {rund(MITTE_VOLLZEIT)} €. Gemessen wurde im April 2025, Urlaubs- und Weihnachtsgeld zählen nicht mit. Wer ein 13. Gehalt bekommt, kommt im Jahr auf {rund(BRUTTO * 13)} € statt {rund(BRUTTO * 12)} €; achten Sie beim Vergleichen von Angeboten auf das Jahresgehalt.
    </p>
    <Zwischentitel>Berufe mit Gehältern um 4.000 €</Zwischentitel>
    <BerufeTabelle berufe={[BERUFE.elektro, BERUFE.buero, BERUFE.erzieher, BERUFE.altenpflege]} />
    <p>
      Auffällig sind Kita und Pflege: Beide gelten oft als schlecht bezahlt, die Mitte liegt in Vollzeit aber über 4.000 €. Wer dort in Teilzeit arbeitet, bekommt entsprechend weniger.
    </p>
    <Zwischentitel>Allein wohnen mit 4.000 € brutto</Zwischentitel>
    <p>
      Köln ist teuer, aber nicht so teuer wie München. Für 50 m² verlangen Anzeigen rund {rund(allein.kalt)} € kalt, warm sind es {rund(allein.warm)} € oder {zahl(allein.mietanteil)} % des Nettos. Danach bleiben {rund(allein.nachMiete)} € und nach durchschnittlichen Ausgaben {rund(allein.nachAusgaben)} €. Mit demselben Gehalt haben Sie in Leipzig {rund(alleinInStadt(BRUTTO, STAEDTE.leipzig).nachAusgaben - allein.nachAusgaben)} € im Monat mehr übrig.
    </p>
    <StaedteTabelle brutto={BRUTTO} staedte={[STAEDTE.leipzig, STAEDTE.koeln, STAEDTE.hamburg, STAEDTE.muenchen]} />
    <Zwischentitel>Familie mit einem Kind in Köln</Zwischentitel>
    <p>
      Lebt eine Familie von diesem einen Gehalt, bleiben mit Steuerklasse 3 und Kindergeld {rund(familie.einkommen)} € im Monat. Die Warmmiete für 75 m² beträgt rund {rund(familie.warm)} €. Die übrigen {rund(familie.nachMiete)} € müssen für Lebensmittel, Auto, Kleidung, Freizeit und Rücklagen reichen. Dreipersonenhaushalte geben dafür im Schnitt {rund(KONSUMAUSGABEN.dreiPersonen.gesamt - KONSUMAUSGABEN.dreiPersonen.wohnen)} € aus, haben aber meist mehr als ein Einkommen. Wohngeld gibt es bei diesem Gehalt für drei Personen nicht mehr. Schon eine Teilzeitstelle macht hier viel aus.
    </p>
    <Zwischentitel>Was eine Gehaltserhöhung bringt</Zwischentitel>
    <MehrBruttoTabelle brutto={BRUTTO} />
  </Karte>
);
// W15B-SPEZIFIK-END

const subtypBlock = (
  <Karte titel="Warum von 100 Euro mehr nur gut die Hälfte bleibt">
    <p>
      Von 4.000 € brutto gehen im Schnitt {zahl(sk1.abzuegeProzent)} % ab. Von den nächsten 100 € sind es dagegen {zahl(100 - plus100)} %. Das liegt am Steuertarif: Gut 1.000 € im Monat bleiben steuerfrei, danach steigt der Satz mit jedem Euro. Die Beiträge zur Sozialversicherung steigen dagegen im gleichen Verhältnis wie das Gehalt.
    </p>
    <StufenTabelle stufen={[2000, 2500, 3000, 3500, 4000, 5000]} brutto={BRUTTO} />
    <p>
      Eine Erhöhung lohnt sich trotzdem: Der höhere Satz gilt nur für den Teil, der dazukommt. Dass am Ende weniger bleibt als vorher, kann durch die Lohnsteuer nicht passieren. Anders kann es bei Leistungen sein, die mit dem Einkommen wegfallen, etwa beim Wohngeld.
    </p>
    <p>
      Für Überstunden gilt dasselbe: Werden sie ausgezahlt, bleibt von 100 € rund die Hälfte. Wer sie als Freizeit nimmt, bekommt den vollen Gegenwert.
    </p>
  </Karte>
);

export default function Page() {
  return (
    <BruttoNettoLongTail
      brutto={BRUTTO}
      seoText={`4.000 € brutto liegen fast in der Mitte aller Vollzeitgehälter: Rund ${weniger} % verdienen weniger. In Steuerklasse 1 kommen ${fmt(sk1.nettoMonat)} € auf dem Konto an, von jeder Erhöhung danach nur noch gut die Hälfte.`}
      faq={faq}
      spezifischerContent={spezifischerContent}
      subtypBlock={subtypBlock}
      quellen={[QUELLE.verteilung, QUELLE.entgeltatlas, QUELLE.mieten, QUELLE.nebenkosten, QUELLE.ausgaben, QUELLE.wohngeld, QUELLE.lohnsteuer]}
      letzteAktualisierung={LETZTE_AKTUALISIERUNG}
      zeigtAuthorBio={true}
    />
  );
}
