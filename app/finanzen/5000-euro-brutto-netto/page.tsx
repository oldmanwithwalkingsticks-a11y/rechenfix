import type { Metadata } from 'next';
import BruttoNettoLongTail from '@/components/seo/BruttoNettoLongTail';
import { BerufeTabelle, Karte, MehrBruttoTabelle, QUELLE, StaedteTabelle, Zwischentitel } from '@/components/seo/GehaltsseitenBausteine';
import { alleinInStadt, betriebsrente, familieInStadt, fmt, gehalt, GRENZEN, KINDERGELD, MITTE_VOLLZEIT, nettoVonMehrBrutto, RECHENJAHR, rund, zahl, zehner } from '@/lib/berechnungen/gehaltsseite';
import { anteilMitWenigerVerdienst, BERUFE, STAEDTE, verdienstAnDerStelle } from '@/lib/berechnungen/verdienststatistik';

const BRUTTO = 5000;
const LETZTE_AKTUALISIERUNG = '2026-12-30';
// Alle Beträge in den Texten kommen aus derselben Rechnung wie die Tabelle, Vergleichswerte aus verdienststatistik.ts.
const sk1 = gehalt(BRUTTO, 1);
const sk3 = gehalt(BRUTTO, 3);
const weniger = zahl(anteilMitWenigerVerdienst(BRUTTO));
const allein = alleinInStadt(BRUTTO, STAEDTE.muenchen);
const inLeipzig = alleinInStadt(BRUTTO, STAEDTE.leipzig);
const familie = familieInStadt(BRUTTO, STAEDTE.muenchen);
const vierTage = gehalt(BRUTTO * 0.8, 1);
const plus100 = nettoVonMehrBrutto(BRUTTO, 100);
const rente = betriebsrente(BRUTTO, 200);

const TITEL = `5.000 € brutto = ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR})`;
const DESC = `5.000 € brutto: ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Steuerklasse 3 (${RECHENJAHR}). Mit Berufen, Mieten und Krankenversicherung im Vergleich.`;

export const metadata: Metadata = {
  title: TITEL,
  description: DESC,
  keywords: '5000 euro brutto wieviel netto, 5000 brutto netto, 5000 euro brutto, gehalt 5000 brutto, 5000 brutto steuerklasse 3, 5000 brutto muenchen',
  openGraph: {
    title: TITEL,
    description: DESC,
    url: 'https://www.rechenfix.de/finanzen/5000-euro-brutto-netto',
    siteName: 'Rechenfix.de',
    type: 'website',
    locale: 'de_DE',
    images: [{ url: 'https://www.rechenfix.de/opengraph-image', width: 1200, height: 630, alt: `5.000 Euro brutto netto ${RECHENJAHR} — Rechenfix.de` }],
  },
  twitter: { card: 'summary_large_image', title: TITEL, description: DESC },
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/5000-euro-brutto-netto' },
};

const faq = [
  {
    frage: '5.000 Euro brutto — wie viel netto in Steuerklasse 1?',
    antwort: `Es bleiben ${fmt(sk1.nettoMonat)} € netto (${RECHENJAHR}, gesetzlich versichert, ohne Kirchensteuer). Abgezogen werden ${fmt(sk1.gesamtAbzuege)} €, das sind ${zahl(sk1.abzuegeProzent, 1)} %. Davon entfallen ${fmt(sk1.lohnsteuer)} € auf die Lohnsteuer. Einen Solidaritätszuschlag gibt es bei diesem Gehalt nicht.`,
  },
  {
    frage: 'Welche Berufe verdienen typischerweise 5.000 Euro brutto?',
    antwort: `Vor allem IT, Technik und Industrie. Die Mitte liegt bei Fachinformatikerinnen und Fachinformatikern bei ${rund(BERUFE.fachinformatiker.mitte)} €, in der IT-Administration bei ${rund(BERUFE.itAdmin.mitte)} € und im Hochbau bei ${rund(BERUFE.bauingenieur.mitte)} € für Ingenieurinnen und Ingenieure. In der Softwareentwicklung verdient ein Viertel weniger als ${rund(BERUFE.softwareentwicklung.unten)} €, 5.000 € sind dort also wenig (Entgeltatlas der Bundesagentur für Arbeit, 2025).`,
  },
  {
    frage: 'Wie viel netto bei 5.000 Euro brutto in Steuerklasse 3?',
    antwort: `${fmt(sk3.nettoMonat)} € netto. Gegenüber Klasse 1 sind das ${fmt(sk3.nettoMonat - sk1.nettoMonat)} € mehr im Monat. Voraussetzung ist eine Ehe oder eingetragene Lebenspartnerschaft, der andere bekommt Klasse 5. Wie viel Steuer beide im Jahr zahlen, entscheidet nicht die Klasse, sondern die Steuererklärung.`,
  },
  {
    frage: 'Reicht 5.000 Euro brutto für eine Familie in München?',
    antwort: `Ja, aber die Miete nimmt fast die Hälfte. In Steuerklasse 3 mit einem Kind bleiben ${fmt(familie.netto)} € netto, mit ${rund(KINDERGELD)} € Kindergeld ${fmt(familie.einkommen)} €. 75 m² kosten in München rund ${rund(familie.warm)} € warm. Danach sind es ${rund(familie.nachMiete)} € für drei Personen, ungefähr so viel wie in Köln mit 4.000 € brutto.`,
  },
  {
    frage: 'Welche Sparquote ist bei 5.000 Euro brutto realistisch?',
    antwort: `Allein in München bleiben nach Warmmiete und durchschnittlichen Ausgaben ${rund(allein.nachAusgaben)} € im Monat, ${zahl((allein.nachAusgaben / allein.netto) * 100)} % des Nettos. In Leipzig sind es ${rund(inLeipzig.nachAusgaben)} € oder ${zahl((inLeipzig.nachAusgaben / inLeipzig.netto) * 100)} %. Wer schon länger zu einer niedrigeren Miete wohnt, kann auch in München mehr zurücklegen.`,
  },
  {
    frage: 'Wo liegt 5.000 Euro brutto im deutschen Lohngefüge?',
    antwort: `Im oberen Drittel: Rund ${weniger} % der Vollzeitbeschäftigten verdienen weniger als 5.000 €. Die Mitte liegt bei rund ${rund(MITTE_VOLLZEIT)} €. Zum obersten Zehntel gehört, wer mehr als rund ${zehner(verdienstAnDerStelle(90))} € im Monat verdient (Statistisches Bundesamt, April 2025, ohne Urlaubs- und Weihnachtsgeld).`,
  },
  {
    frage: 'Was bleibt von einer Gehaltserhöhung bei 5.000 Euro brutto?',
    antwort: `Etwa die Hälfte: Von 100 € mehr Brutto kommen ${fmt(plus100)} € an (Steuerklasse 1), von 500 € mehr ${fmt(nettoVonMehrBrutto(BRUTTO, 500))} €. Ab ${fmt(GRENZEN.krankenversicherung)} € brutto im Monat steigen die Beiträge zur Kranken- und Pflegeversicherung nicht weiter, dann bleibt von jeder Erhöhung wieder mehr.`,
  },
  {
    frage: 'Wie viel netto bleibt bei 5.000 Euro brutto und 80 Prozent Teilzeit?',
    antwort: `4.000 € brutto und ${fmt(vierTage.nettoMonat)} € netto. Sie verzichten auf 1.000 € brutto, netto fehlen ${rund(sk1.nettoMonat - vierTage.nettoMonat)} €. Bei einem Fünftel weniger Arbeitszeit sinkt das Netto damit um ${zahl((1 - vierTage.nettoMonat / sk1.nettoMonat) * 100)} %.`,
  },
];

// W15B-SPEZIFIK-START
const spezifischerContent = (
  <Karte titel="5.000 Euro brutto: zwei Drittel verdienen weniger">
    <Zwischentitel>Wo 5.000 € im Vergleich stehen</Zwischentitel>
    <p>
      Mit 5.000 € im Monat verdienen Sie mehr als rund {weniger} % der Vollzeitbeschäftigten. Die Mitte liegt bei rund {rund(MITTE_VOLLZEIT)} €, das oberste Zehntel beginnt bei rund {zehner(verdienstAnDerStelle(90))} €. Alle Werte stammen vom April 2025 und enthalten kein Urlaubs- und Weihnachtsgeld.
    </p>
    <Zwischentitel>Berufe mit Gehältern um 5.000 €</Zwischentitel>
    <BerufeTabelle berufe={[BERUFE.industriemechaniker, BERUFE.fachinformatiker, BERUFE.itAdmin, BERUFE.bauingenieur, BERUFE.softwareentwicklung]} />
    <p>
      Ein Studium ist für 5.000 € nicht nötig: In der Industriemechanik verdient ein Viertel der Fachkräfte mehr als {rund(BERUFE.industriemechaniker.oben)} €. Umgekehrt liegen Ingenieurinnen und Ingenieure im Hochbau mit 5.000 € unter der Mitte ihres Berufs.
    </p>
    <Zwischentitel>Allein wohnen mit 5.000 € brutto</Zwischentitel>
    <p>
      Selbst in München, der teuersten der 14 größten Großstädte, reicht das Gehalt. Für 50 m² werden in Anzeigen rund {rund(allein.kalt)} € kalt verlangt, mit Nebenkosten {rund(allein.warm)} €. Das sind {zahl(allein.mietanteil)} % des Nettos. Nach der Miete bleiben {rund(allein.nachMiete)} €, nach durchschnittlichen Ausgaben {rund(allein.nachAusgaben)} €. Wer mit demselben Gehalt in Leipzig lebt, hat {rund(inLeipzig.nachAusgaben - allein.nachAusgaben)} € im Monat mehr übrig.
    </p>
    <StaedteTabelle brutto={BRUTTO} staedte={[STAEDTE.leipzig, STAEDTE.hamburg, STAEDTE.frankfurt, STAEDTE.muenchen]} />
    <Zwischentitel>Familie mit einem Kind in München</Zwischentitel>
    <p>
      Mit einem Gehalt in Steuerklasse 3 und Kindergeld kommen {rund(familie.einkommen)} € zusammen. Die Warmmiete für 75 m² nimmt davon {zahl((familie.warm / familie.einkommen) * 100)} %. Es bleiben {rund(familie.nachMiete)} €. In Leipzig wären es {rund(familieInStadt(BRUTTO, STAEDTE.leipzig).nachMiete)} €. Ein Angebot aus München mit 5.000 € ist für eine Familie also nicht besser als eines aus Leipzig mit 4.000 €: Dort bleiben nach der Miete {rund(familieInStadt(4000, STAEDTE.leipzig).nachMiete)} €.
    </p>
    <Zwischentitel>Was eine Gehaltserhöhung bringt</Zwischentitel>
    <MehrBruttoTabelle brutto={BRUTTO} />
    <Zwischentitel>Betriebsrente</Zwischentitel>
    <p>
      Bei diesem Gehalt spart Entgeltumwandlung spürbar Abzüge: 200 € vom Brutto kosten netto {fmt(rente.kostetNetto)} €, und der Arbeitgeber muss in der Regel 15 % dazugeben. Im Vertrag landen dann {rund(rente.imVertrag)} € im Monat. Auf die spätere Rente fallen Steuern und meist Beiträge zur Krankenversicherung an.
    </p>
  </Karte>
);
// W15B-SPEZIFIK-END

const subtypBlock = (
  <Karte titel="Drei Grenzen über 5.000 Euro brutto">
    <p>
      Mit 5.000 € zahlen Sie auf das ganze Gehalt Beiträge zur Sozialversicherung. Darüber gibt es {RECHENJAHR} drei Grenzen:
    </p>
    <ul className="list-disc pl-5 space-y-1">
      <li><strong>{fmt(GRENZEN.krankenversicherung)} € im Monat:</strong> Ab hier steigen die Beiträge zur Kranken- und Pflegeversicherung nicht weiter.</li>
      <li><strong>{fmt(GRENZEN.privatMonat)} € im Monat ({rund(GRENZEN.privatJahr)} € im Jahr):</strong> Wer mehr verdient, darf in die private Krankenversicherung wechseln, in der Regel zum Jahreswechsel. Fest zugesagtes Urlaubs- und Weihnachtsgeld zählt mit.</li>
      <li><strong>{fmt(GRENZEN.rentenversicherung)} € im Monat:</strong> Ab hier steigen auch die Beiträge zur Renten- und Arbeitslosenversicherung nicht weiter.</li>
    </ul>
    <p>
      Ein Wechsel in die private Krankenversicherung will gut überlegt sein. Die Beiträge richten sich nach Alter und Gesundheit statt nach dem Gehalt, und jedes Kind kostet extra. Zurück in die gesetzliche Kasse kommt in der Regel nur, wer wieder unter die Grenze fällt und noch keine 55 ist (§ 6 SGB V).
    </p>
    <p>
      Den Spitzensteuersatz von 42 % zahlen Sie mit 5.000 € noch nicht. Er beginnt in Steuerklasse 1 erst bei gut 7.000 € brutto im Monat.
    </p>
  </Karte>
);

export default function Page() {
  return (
    <BruttoNettoLongTail
      brutto={BRUTTO}
      seoText={`Mit 5.000 € brutto verdienen Sie mehr als zwei Drittel der Vollzeitbeschäftigten. Es bleiben ${fmt(sk1.nettoMonat)} € netto in Steuerklasse 1 und ${fmt(sk3.nettoMonat)} € in Klasse 3. Von jeder Gehaltserhöhung kommt etwa die Hälfte an.`}
      faq={faq}
      spezifischerContent={spezifischerContent}
      subtypBlock={subtypBlock}
      quellen={[QUELLE.verteilung, QUELLE.entgeltatlas, QUELLE.mieten, QUELLE.nebenkosten, QUELLE.ausgaben, QUELLE.versicherungspflicht, QUELLE.betriebsrente, QUELLE.lohnsteuer]}
      letzteAktualisierung={LETZTE_AKTUALISIERUNG}
      zeigtAuthorBio={true}
    />
  );
}
