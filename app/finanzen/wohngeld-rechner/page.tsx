import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/layout/Breadcrumbs';
import ZurueckButton from '@/components/layout/ZurueckButton';
import StandHinweis from '@/components/StandHinweis';
import StructuredData from '@/components/seo/StructuredData';
import { generateFAQSchema, generateBreadcrumbSchema } from '@/lib/seo';
import { kategorien, getRechnerByKategorie } from '@/lib/rechner-config';
import {
  HOECHSTBETRAEGE_WOGG_2026,
  ZUSCHLAG_PRO_PERSON_WOGG_2026,
} from '@/lib/berechnungen/wohngeld';

const AKTUELLER_SLUG = 'wohngeld-rechner';
const KATEGORIE_SLUG = 'finanzen';
const stand = getRechnerByKategorie(KATEGORIE_SLUG).find(r => r.slug === AKTUELLER_SLUG)?.letzteAktualisierung;

const BMWSB_WOHNGELDRECHNER_URL =
  'https://www.bmwsb.bund.de/DE/wohnen/wohngeld/wohngeldrechner/wohngeldrechner-2025_node.html';

const MIETSTUFEN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

export const metadata: Metadata = {
  title: 'Wohngeld 2026: Anspruch, Mietstufen & Berechnung erklärt',
  description:
    // W187: vorher „Link zum verbindlichen BMWSB-Wohngeldrechner“ — verbindlich ist nur der Bescheid (§ 24 Abs. 2 WoGG)
    'Wohngeld 2026: Wer hat Anspruch, wie funktionieren die Mietstufen und welche Höchstbeträge gelten? Kompakte Erklärung mit Link zum offiziellen BMWSB-Wohngeldrechner.',
  alternates: { canonical: 'https://www.rechenfix.de/finanzen/wohngeld-rechner' },
  openGraph: {
    title: 'Wohngeld 2026: Anspruch, Mietstufen & Berechnung erklärt',
    description:
      'Wohngeld 2026: Anspruch, Mietstufen, Höchstbeträge. Mit Link zum offiziellen BMWSB-Rechner.',
    url: 'https://www.rechenfix.de/finanzen/wohngeld-rechner',
    siteName: 'Rechenfix.de',
    type: 'article',
    locale: 'de_DE',
    images: [
      {
        url: 'https://www.rechenfix.de/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Wohngeld 2026 — Rechenfix.de',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wohngeld 2026: Anspruch, Mietstufen & Berechnung erklärt',
    description:
      'Wohngeld 2026: Anspruch, Mietstufen, Höchstbeträge. Mit Link zum offiziellen BMWSB-Rechner.',
  },
};

const faq = [
  {
    frage: 'Wer hat Anspruch auf Wohngeld?',
    antwort:
      'Mieter und Eigentümer (Selbstnutzer) mit Einkommen oberhalb des Grundsicherungsgeld-Bedarfs, aber unterhalb der Einkommensgrenzen nach dem Wohngeldgesetz. Ausgeschlossen sind Empfänger von Grundsicherungsgeld oder Grundsicherung im Alter, da diese Leistungen den Unterkunftsbedarf bereits enthalten. Der Antrag wird bei der Wohngeldbehörde der jeweiligen Kommune gestellt.',
  },
  {
    frage: 'Welche Einkommensgrenzen gelten 2026?',
    antwort:
      'Wohngeld kennt keine feste Einkommensgrenze. Ob Anspruch besteht, ergibt sich aus dem Zusammenspiel von Haushaltsgröße, Mietstufe, zu berücksichtigender Miete und den Abzügen nach §§ 14 bis 16 WoGG — also Werbungskosten sowie pauschale Abzüge von 10, 20 oder 30 Prozent für Steuer, Kranken- und Rentenversicherung, dazu individuelle Freibeträge. Die Obergrenzen steigen mit der Mietstufe und der Haushaltsgröße. Für die konkrete Prüfung Ihrer Konstellation nutzen Sie bitte den offiziellen BMWSB-Wohngeldrechner.',
  },
  {
    frage: 'Wie finde ich meine Mietstufe?',
    antwort:
      'Die Mietstufe ist im Mietstufenverzeichnis des BMWSB festgelegt und hängt vom Mietniveau der Gemeinde ab. Die Zuordnung findet man beim örtlichen Wohngeldamt oder über Online-Tools der Bundesländer — viele Portale erlauben die Suche per Gemeindename oder Postleitzahl.',
  },
  {
    frage: 'Wird Wohngeld rückwirkend gezahlt?',
    antwort:
      'Wohngeld wird grundsätzlich ab dem Ersten des Monats gezahlt, in dem der Antrag bei der Wohngeldbehörde eingegangen ist (§ 25 Abs. 2 WoGG). Eine Rückwirkung für frühere Monate gibt es nur in engen Ausnahmefällen — zum Beispiel wenn ein zuvor gestellter Antrag auf Grundsicherungsgeld abgelehnt wurde und der Wohngeldantrag noch im Folgemonat nachgereicht wird (§ 25 Abs. 3 WoGG), oder bei einer rückwirkenden Mieterhöhung von mehr als zehn Prozent (§ 27 WoGG). Für zurückliegende Monate ohne solche Ausnahmesituation entsteht kein Anspruch — ein zügiger Antrag ist daher wichtig.',
  },
  {
    frage: 'Warum verweist rechenfix.de für die Berechnung auf den BMWSB-Rechner?',
    antwort:
      'Die Wohngeldberechnung verlangt eine Einkommensermittlung pro Haushaltsmitglied mit individueller Werbungskostenpauschale, eigenen Pauschalabzügen und Freibeträgen nach den §§ 14 bis 17 WoGG. Diese Pro-Person-Logik bildet der offizielle Wohngeldrechner des BMWSB genau ab — verbindlich ist aber auch sein Ergebnis nicht, sondern allein der schriftliche Bescheid der Wohngeldbehörde (§ 24 Abs. 2 WoGG). Statt eine vereinfachte Eigenberechnung anzubieten, die im Mehrpersonen-Haushalt von der amtlichen Berechnung abweichen könnte, erklären wir hier dauerhaft die Grundlagen — Anspruch, Mietstufen, Höchstbeträge und Rechenweg — und verweisen für ein genaues Ergebnis auf den Rechner des Bundes.', // W187: vorher „exakt und verbindlich“ / „für Ihr verbindliches Ergebnis“
  },
];

const breadcrumbItems = [
  { name: 'Startseite', url: 'https://www.rechenfix.de/' },
  { name: 'Finanzen', url: 'https://www.rechenfix.de/finanzen' },
  {
    name: 'Wohngeld-Rechner',
    url: 'https://www.rechenfix.de/finanzen/wohngeld-rechner',
  },
];

function fmtEuro(n: number): string {
  return n.toLocaleString('de-DE');
}

export default function WohngeldErklaerseite() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <StructuredData data={generateBreadcrumbSchema(breadcrumbItems)} />
      <StructuredData data={generateFAQSchema(faq)} />

      <Breadcrumbs
        items={[
          { label: 'Finanzen', href: '/finanzen' },
          { label: 'Wohngeld-Rechner' },
        ]}
      />
      {stand && <StandHinweis letzteAktualisierung={stand} slug={AKTUELLER_SLUG} />}

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 min-w-0">

          <ZurueckButton fallbackHref="/finanzen" label="Zurück" />

          {/* Hinweis-Banner, prominent abgesetzt, oberhalb des H1 */}
          <div
            role="note"
            aria-label="Hinweis zum Wohngeld-Rechner"
            className="card p-5 md:p-6 mb-6 border-2 border-amber-400 dark:border-amber-500/60 bg-amber-50 dark:bg-amber-500/10"
          >
            <p className="text-sm md:text-base text-amber-900 dark:text-amber-100 leading-relaxed">
              {/* W187: vorher „Für die verbindliche Berechnung …“ — verbindlich ist nur der Bescheid der Wohngeldbehörde */}
              <strong>Hinweis:</strong> Diese Seite erklärt Ihnen Anspruch, Mietstufen,
              Höchstbeträge und die Berechnung des Wohngelds, damit Sie Ihr Ergebnis einordnen
              können. Für eine <strong>genaue Berechnung Ihres individuellen
              Wohngeldanspruchs</strong> nutzen Sie bitte den{' '}
              <a
                href={BMWSB_WOHNGELDRECHNER_URL}
                target="_blank"
                rel="noopener"
                className="underline font-semibold text-amber-900 dark:text-amber-100 hover:text-amber-700 dark:hover:text-amber-200"
              >
                offiziellen Wohngeldrechner des BMWSB
              </a>{' '}
              — er bildet die Einkommensermittlung pro Person und alle Freibeträge exakt ab.
              Verbindlich ist allein der Bescheid Ihrer Wohngeldbehörde.
            </p>
          </div>

          {/* Hauptinhalt */}
          <div className="card p-6 md:p-8 mb-8">
            <h1 className="text-2xl md:text-3xl font-extrabold text-primary-700 dark:text-primary-300 mb-3">
              Wohngeld 2026 — Anspruch, Mietstufen & Berechnung erklärt
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Was Wohngeld ist, wer Anspruch hat, wie sich die Höhe ergibt — kompakt erklärt mit
              den aktuellen Höchstbeträgen nach § 12 WoGG.
            </p>

            <section className="prose dark:prose-invert max-w-none">
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Was ist Wohngeld?
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Wohngeld ist ein Zuschuss des Staates zu den Wohnkosten. Mieter erhalten einen
                Mietzuschuss, selbstnutzende Eigentümer einen Lastenzuschuss (§ 1 WoGG). Die
                Leistung wird je zur Hälfte von Bund und Ländern finanziert. Wohngeld ist
                einkommensabhängig und keine Sozialleistung im engeren Sinne: Empfänger stehen in
                der Regel im Arbeitsleben, erhalten aber wegen hoher Wohnkosten eine Entlastung.
              </p>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Mit der Wohngeld-Plus-Reform zum 01.01.2023 wurde der Anspruchsberechtigten-Kreis
                deutlich erweitert. Zusätzlich gibt es seither eine Heizkostenkomponente und eine
                Klimakomponente. Die Höchstbeträge werden alle zwei Jahre dynamisiert; die letzte
                Fortschreibung trat zum 01.01.2025 in Kraft und gilt auch 2026 unverändert.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Wer hat Anspruch auf Wohngeld?
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300">
                <li>Mieter oder Eigentümer (Selbstnutzer) mit Hauptwohnsitz in Deutschland.</li>
                <li>
                  Das Haushaltseinkommen liegt über dem Bedarf des Grundsicherungsgelds
                  (bis 30.06.2026 Bürgergeld), aber unter den Einkommensgrenzen des
                  Wohngeldgesetzes.
                </li>
                <li>
                  Kein gleichzeitiger Bezug von Grundsicherungsgeld, Grundsicherung im Alter oder
                  Hilfe zum Lebensunterhalt — diese Leistungen enthalten bereits einen
                  Unterkunftsanteil.
                </li>
                <li>
                  Der Antrag wird bei der Wohngeldbehörde der Gemeinde, Stadt oder des Kreises
                  gestellt, in der Regel als Mieter- oder Lastenzuschussantrag.
                </li>
              </ul>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-3">
                Das Grundsicherungsgeld löste zum 01.07.2026 das Bürgergeld ab (13. SGB-II-ÄndG).
                Am gegenseitigen Ausschluss von Wohngeld und dieser Grundsicherungsleistung nach
                § 7 WoGG ändert sich dadurch inhaltlich nichts.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Mietstufen I bis VII
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Jede Gemeinde ist per Wohngeldverordnung einer der sieben Mietstufen zugeordnet.
                Die Einstufung richtet sich nach dem örtlichen Mietniveau — höhere Stufen bedeuten
                höhere Höchstbeträge und damit potenziell mehr Wohngeld. Die Einstufungen werden
                periodisch überprüft und mit den Bundesländern abgestimmt.
              </p>
              <ul className="list-disc pl-6 space-y-1 text-gray-700 dark:text-gray-300">
                <li>Stufe I — Gemeinden mit dem niedrigsten Mietniveau.</li>
                <li>Stufe IV — mittleres Niveau, viele mittlere Groß- und Mittelstädte.</li>
                <li>
                  Stufe VII — höchstes Niveau, unter anderem München, Frankfurt am Main und
                  Teile Hamburgs.
                </li>
              </ul>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-3">
                Die genaue Einstufung findet man im Mietstufenverzeichnis des BMWSB oder über
                Portale der Bundesländer, die häufig eine Suche nach Gemeindename und
                Postleitzahl anbieten.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Höchstbeträge 2026 nach § 12 WoGG
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                {/* W187: vorher „Eine höhere tatsächliche Miete wird nur bis zu diesem Höchstbetrag angesetzt.“ (ohne Klimakomponente, ohne Mietbegriff) */}
                Die folgende Tabelle zeigt den monatlichen Höchstbetrag der Miete, bis zu dem
                Wohngeld berechnet wird — abhängig von der Haushaltsgröße und der Mietstufe der
                Gemeinde. Miete ist dabei die <strong>Bruttokaltmiete</strong> nach § 9 WoGG, also
                die Miete einschließlich Umlagen, aber ohne Heiz- und Warmwasserkosten. Eine höhere
                tatsächliche Miete wird nur bis zum Höchstbetrag zuzüglich Klimakomponente
                angesetzt.
              </p>
              <div className="overflow-x-auto -mx-2" tabIndex={0} role="region" aria-label="Höchstbeträge der Miete nach Haushaltsgröße und Mietstufe">
                <table className="w-full text-sm border-collapse min-w-[540px]">
                  <thead>
                    <tr className="bg-primary-50 dark:bg-primary-500/10">
                      <th className="text-left p-2.5 sm:p-3 font-semibold text-gray-700 dark:text-gray-200 rounded-tl-lg">
                        Haushaltsgröße
                      </th>
                      {MIETSTUFEN.map((stufe, i) => (
                        <th
                          key={stufe}
                          className={`text-right p-2.5 sm:p-3 font-semibold text-gray-700 dark:text-gray-200 ${
                            i === MIETSTUFEN.length - 1 ? 'rounded-tr-lg' : ''
                          }`}
                        >
                          Stufe {stufe}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {HOECHSTBETRAEGE_WOGG_2026.map((zeile, idx) => (
                      <tr
                        key={idx}
                        className={idx % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/30' : ''}
                      >
                        <td className="p-2.5 sm:p-3 text-gray-800 dark:text-gray-200 font-medium">
                          {idx + 1} {idx === 0 ? 'Person' : 'Personen'}
                        </td>
                        {zeile.map((wert, s) => (
                          <td
                            key={s}
                            className="p-2.5 sm:p-3 text-right text-gray-700 dark:text-gray-300"
                          >
                            {fmtEuro(wert)} €
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="bg-primary-50/60 dark:bg-primary-500/5 text-xs">
                      <td className="p-2.5 sm:p-3 text-gray-600 dark:text-gray-400 italic">
                        Zuschlag je weitere Person
                      </td>
                      {ZUSCHLAG_PRO_PERSON_WOGG_2026.map((wert, s) => (
                        <td
                          key={s}
                          className="p-2.5 sm:p-3 text-right text-gray-600 dark:text-gray-400 italic"
                        >
                          +{fmtEuro(wert)} €
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-3">
                Werte nach § 12 Abs. 1 WoGG in der Fassung der Wohngeld-Plus-Reform,
                BGBl. 2024 I Nr. 314 (Dynamisierungsverordnung vom 21.10.2024, gültig seit
                01.01.2025, unverändert 2026).
              </p>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-4">
                {/* W187: vorher „Beide Beträge werden auf die anzusetzende Höchstmiete aufgeschlagen …“ —
                    § 11 Abs. 1 WoGG: Klimakomponente erhöht die Obergrenze, Heizkostenkomponente kommt immer hinzu */}
                Zusätzlich zum Höchstbetrag wirken zwei Komponenten auf die zu berücksichtigende
                Miete. Die <strong>Heizkostenkomponente</strong> nach § 12 Abs. 6 WoGG entlastet bei
                den gestiegenen Energiekosten: Sie reicht von <strong>110,40 €</strong> monatlich für
                einen Ein-Personen-Haushalt bis <strong>225,40 €</strong> bei fünf Personen
                (je weitere Person zusätzlich 27,60 €). Die <strong>Klimakomponente</strong> nach
                § 12 Abs. 7 WoGG berücksichtigt höhere Mieten in energetisch sanierten Gebäuden und
                liegt zwischen <strong>19,20 €</strong> (eine Person) und <strong>39,20 €</strong>
                {' '}(fünf Personen; je weitere Person zusätzlich 4,80 €). Die beiden Komponenten wirken
                unterschiedlich (§ 11 Abs. 1 WoGG): Die Klimakomponente erhöht den Höchstbetrag — die
                tatsächliche Bruttokaltmiete zählt bis zur Summe aus Höchstbetrag und Klimakomponente.
                Die Heizkostenkomponente kommt dagegen immer zur angesetzten Miete hinzu, auch wenn die
                Miete unter dem Höchstbetrag liegt. Erst diese Summe geht in die Wohngeldformel ein.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Wie wird Wohngeld berechnet?
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Das Wohngeld errechnet sich nach § 19 WoGG in Verbindung mit Anlage 2 in vier
                Schritten:
              </p>
              <ol className="list-decimal pl-6 space-y-2 text-gray-700 dark:text-gray-300">
                <li>
                  Ermittlung des Gesamteinkommens aller Haushaltsmitglieder nach den §§ 13 bis 16
                  WoGG. Davon abgezogen werden Werbungskosten bei Arbeitnehmern sowie pauschale
                  Abzüge von 10, 20 oder 30 Prozent für Steuer, Kranken- und Rentenversicherung,
                  abhängig von der jeweiligen Beitragspflicht pro Person.
                </li>
                <li>
                  {/* W187: vorher „Überschreitet die tatsächliche Miete den Höchstbetrag, wird nur der Höchstbetrag angesetzt.“ */}
                  Ermittlung der zu berücksichtigenden Miete nach § 11 WoGG: die Bruttokaltmiete
                  (§ 9 WoGG) höchstens bis zur Summe aus Höchstbetrag nach § 12 Abs. 1 und
                  Klimakomponente nach § 12 Abs. 7, dazu immer die Heizkostenkomponente nach
                  § 12 Abs. 6.
                </li>
                <li>
                  Anwendung der Anlage-2-Formel mit drei Koeffizienten je nach Haushaltsgröße.
                  Die Formel verbindet das bereinigte Einkommen und die angesetzte Miete zu einem
                  rechnerischen Wohngeldbetrag.
                </li>
                <li>
                  {/* W185: vorher „auf den nächsten vollen Eurobetrag aufgerundet“; Anlage 3 Nr. 3 WoGG rundet kaufmännisch. */}
                  Rechenschritte und Rundungen nach § 19 Abs. 2 WoGG in Verbindung mit Anlage 3.
                  Der errechnete Betrag wird kaufmännisch auf volle Euro gerundet (unter 0,50 €
                  ab, ab 0,50 € auf).
                </li>
              </ol>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-3">
                Die Berechnung berücksichtigt zahlreiche Detailregeln zu Freibeträgen (zum
                Beispiel für Alleinerziehende oder Schwerbehinderte) und Besonderheiten der
                wohngeldrechtlichen Haushaltszusammensetzung. Für eine präzise
                Einzelfallberechnung empfehlen wir den{' '}
                <a
                  href={BMWSB_WOHNGELDRECHNER_URL}
                  target="_blank"
                  rel="noopener"
                  className="text-primary-600 dark:text-primary-400 underline"
                >
                  offiziellen BMWSB-Wohngeldrechner
                </a>
                .
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Einkommensermittlung: vom Brutto zum wohngeldrechtlichen Einkommen
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Maßgeblich ist nicht das Bruttoeinkommen, sondern das nach den §§ 13 bis 16 WoGG
                <strong> bereinigte Jahreseinkommen</strong> aller Haushaltsmitglieder. Vom
                Bruttoeinkommen jedes Mitglieds werden zunächst die <strong>Werbungskosten</strong>
                abgezogen — bei Arbeitnehmern mindestens die Werbungskostenpauschale von
                <strong> 102,50 € pro Monat</strong> (1.230 € im Jahr), sofern keine höheren Kosten
                nachgewiesen werden.
              </p>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Anschließend mindern <strong>pauschale Abzüge</strong> das Einkommen: jeweils
                <strong> 10 Prozent</strong> für die Entrichtung von Steuern, von Pflichtbeiträgen
                zur Kranken- und Pflegeversicherung sowie von Pflichtbeiträgen zur
                Rentenversicherung. Wer alle drei Pauschalen erfüllt — der typische
                sozialversicherungspflichtige Arbeitnehmer —, kommt auf <strong>30 Prozent</strong>
                Abzug; Rentner mit Kranken- und Pflegeversicherung, aber ohne Rentenbeitrag, auf
                20 Prozent. Erst auf das so bereinigte Einkommen werden die Freibeträge nach
                § 17 WoGG angerechnet.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Freibeträge nach § 17 WoGG
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Bestimmte Lebenslagen werden über zusätzliche Freibeträge berücksichtigt, die das
                anzurechnende Einkommen weiter senken:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300">
                <li>
                  <strong>Menschen mit Schwerbehinderung</strong> (Grad der Behinderung von 100
                  oder darunter bei häuslicher Pflegebedürftigkeit): <strong>1.800 € im Jahr</strong>
                  {' '}(150 € im Monat) je betroffenem Haushaltsmitglied.
                </li>
                <li>
                  <strong>Alleinerziehende</strong>: ein <strong>pauschaler Freibetrag von 1.320 €
                  im Jahr</strong> (110 € im Monat) — anders als im Steuerrecht nicht pro Kind,
                  sondern einmal je Haushalt.
                </li>
                <li>
                  <strong>Kinder mit eigenem Erwerbseinkommen</strong> bis zur Vollendung des
                  25. Lebensjahres: ein Freibetrag von bis zu 1.200 € im Jahr.
                </li>
              </ul>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-3">
                Einen allgemeinen Erwerbstätigen-Freibetrag wie beim Grundsicherungsgeld kennt das
                Wohngeldrecht dagegen <strong>nicht</strong> — die Entlastung Erwerbstätiger erfolgt
                allein über die genannten Pauschalabzüge von bis zu 30 Prozent.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Vermögen: wann der Anspruch ausgeschlossen ist
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Wohngeld setzt voraus, dass kein <strong>erhebliches Vermögen</strong> vorhanden ist
                (§ 21 Nr. 3 WoGG). Als Richtwert der Wohngeld-Verwaltungsvorschrift gilt Vermögen
                in der Regel ab rund <strong>60.000 € für das erste Haushaltsmitglied</strong> und
                zusätzlich <strong>30.000 € für jedes weitere</strong> als erheblich. Selbst genutztes
                Wohneigentum in angemessener Größe sowie übliches Hausrats- und
                Altersvorsorgevermögen bleiben dabei unberücksichtigt. Die Vermögensgrenzen sind
                damit deutlich großzügiger als beim Grundsicherungsgeld.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Mietzuschuss und Lastenzuschuss für Eigentümer
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Mieter erhalten Wohngeld als <strong>Mietzuschuss</strong>. Selbstnutzende
                <strong> Eigentümer</strong> einer Wohnung oder eines Hauses können stattdessen einen
                <strong> Lastenzuschuss</strong> beantragen — hier treten an die Stelle der Miete die
                laufenden Belastungen aus Schuldzinsen, Tilgung und Bewirtschaftung, ebenfalls
                begrenzt durch die Höchstbeträge nach § 12 WoGG. Die Berechnung folgt im Übrigen
                denselben Regeln wie beim Mietzuschuss.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Antrag, Zuständigkeit und Bewilligungszeitraum
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Den Antrag stellen Sie bei der <strong>Wohngeldstelle</strong> Ihrer Stadt, Gemeinde
                oder Ihres Landkreises; viele Kommunen bieten inzwischen Online-Anträge an. Wohngeld
                wird ab dem <strong>Ersten des Antragsmonats</strong> gezahlt (§ 25 WoGG) — ein
                verspäteter Antrag lässt sich nicht für zurückliegende Monate nachholen. Bewilligt
                wird in der Regel ein <strong>Bewilligungszeitraum von zwölf Monaten</strong>; danach
                ist ein Weiterleistungsantrag nötig. Ändern sich Einkommen, Miete oder
                Haushaltsgröße wesentlich, ist das der Wohngeldstelle mitzuteilen, damit das
                Wohngeld korrekt angepasst werden kann.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Beispielrechnung
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                {/* W185: vorher „rund 215 € (Wert nach offiziellem BMWSB-Wohngeldrechner)“ — der Wert entsprach
                    exakt der stillgelegten Lib-Formel (Y = 1.400 × 0,7 = 980 €, M = 500 € ohne Heizkostenkomponente).
                    Nach §§ 14, 16 WoGG (LSt bei 1.400 € StKl I laut berechneBruttoNetto = 0 → 20 %):
                    Y = (16.800 − 1.230) × 0,8 ÷ 12 = 1.038 €; M = 500 + 110,40 = 610,40 €
                    (Klimakomponente erhöht nur den Höchstbetrag 511 €); 1 Pers.: a 0,04, b 4,797E-4, c 4,080E-5
                    → z4 = 254,13 → 254 €. */}
                {/* W187: vorher „verbindlich ist allein das Ergebnis des offiziellen BMWSB-Wohngeldrechners …“ */}
                Ein Single-Haushalt in Mietstufe IV mit 1.400 € Bruttoeinkommen aus
                nichtselbständiger Arbeit und einer Bruttokaltmiete von 500 € kommt 2026 nach der
                Formel der Anlage 2 auf ein Wohngeld von rund <strong>254 €</strong> monatlich. Vom
                Jahresbrutto (16.800 €) gehen die Werbungskostenpauschale von 1.230 € und 20 Prozent
                Pauschalabzug für Kranken- und Rentenversicherung ab — Einkommensteuer fällt bei
                diesem Lohn nicht an. Das wohngeldrechtliche Einkommen liegt damit bei 1.038 € im
                Monat. Angesetzt werden die Miete von 500 € (unter dem Höchstbetrag von 511 €) und
                die Heizkostenkomponente von 110,40 €, zusammen 610,40 €. Dieser Wert
                dient nur der <strong>Orientierung</strong>; genau rechnet der offizielle
                BMWSB-Wohngeldrechner, verbindlich ist allein der Bescheid Ihrer Wohngeldbehörde.
              </p>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-4">
                Häufige Fragen (FAQ)
              </h2>
              <div className="space-y-4">
                {faq.map((f, i) => (
                  <details
                    key={i}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4"
                  >
                    <summary className="cursor-pointer font-semibold text-gray-800 dark:text-gray-100">
                      {f.frage}
                    </summary>
                    <p className="mt-3 text-gray-700 dark:text-gray-300 leading-relaxed">
                      {f.antwort}
                    </p>
                  </details>
                ))}
              </div>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Weiterführende Links
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300">
                <li>
                  <a
                    href={BMWSB_WOHNGELDRECHNER_URL}
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    Offizieller BMWSB-Wohngeldrechner
                  </a>{' '}
                  {/* W187: vorher „verbindliche Berechnung des Bundes“ */}
                  — genaue, aber unverbindliche Berechnung des Bundes.
                </li>
                <li>
                  <a
                    href="https://www.gesetze-im-internet.de/wogg/__12.html"
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    § 12 WoGG
                  </a>{' '}
                  — Höchstbeträge für Miete und Belastung.
                </li>
                <li>
                  <a
                    href="https://www.gesetze-im-internet.de/wogg/anlage_2.html"
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    Anlage 2 WoGG
                  </a>{' '}
                  — Berechnungsformel (Koeffizienten a, b, c pro Haushaltsgröße).
                </li>
                <li>
                  <a
                    href="https://www.bmwsb.bund.de/DE/wohnen/wohngeld/wohngeld-plus/wohngeld-plus_node.html"
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    BMWSB — Informationen zur Wohngeld-Plus-Reform
                  </a>
                  .
                </li>
              </ul>

              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                Quellen &amp; Rechtsgrundlagen
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300">
                <li>
                  <a
                    href="https://www.gesetze-im-internet.de/wogg/__12.html"
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    § 12 WoGG
                  </a>{' '}
                  — Höchstbeträge für Miete und Belastung (Anlage 1, Mietstufen I–VII).
                </li>
                <li>
                  <a
                    href="https://www.gesetze-im-internet.de/wogg/__19.html"
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    § 19 WoGG
                  </a>{' '}
                  — Höhe des Wohngeldes; Berechnungsformel nach Anlage 2.
                </li>
                <li>
                  <a
                    href="https://www.gesetze-im-internet.de/wogg/__14.html"
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    §§ 14–17 WoGG
                  </a>{' '}
                  — Einkommensermittlung, Werbungskosten, Pauschalabzüge und Freibeträge.
                </li>
                <li>
                  <a
                    href={BMWSB_WOHNGELDRECHNER_URL}
                    target="_blank"
                    rel="noopener"
                    className="text-primary-600 dark:text-primary-400 underline"
                  >
                    BMWSB-Wohngeldrechner
                  </a>{' '}
                  {/* W187: vorher „verbindliche Berechnung des Bundesministeriums …“ */}
                  — genaue, aber unverbindliche Berechnung des Bundesministeriums für Wohnen,
                  Stadtentwicklung und Bauwesen.
                </li>
              </ul>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-4">
                {/* W187: vorher „die verbindliche Berechnung leistet der offizielle BMWSB-Wohngeldrechner“ */}
                Diese Seite bietet eine allgemeine Erläuterung zum Wohngeld und ersetzt keine
                Rechts- oder Sozialberatung. Maßgeblich für Ihren Anspruch ist der Bescheid Ihrer
                Wohngeldstelle; eine genaue, aber unverbindliche Berechnung bietet der offizielle
                BMWSB-Wohngeldrechner. Stand der Werte: 2026 (Höchstbeträge unverändert seit
                01.01.2025).
              </p>
            </section>
          </div>

        </div>

        {/* Sidebar — hidden on mobile, visible on desktop (identisch zu Rechner-Seiten) */}
        <aside className="hidden lg:block lg:w-64 shrink-0" aria-label="Weitere Rechner in Finanzen">
          <div className="lg:sticky lg:top-24 max-h-[calc(100vh-7rem)] overflow-y-auto space-y-3 pr-1">
            {kategorien
              .filter(k => k.slug === KATEGORIE_SLUG)
              .map(k => {
                const katRechner = getRechnerByKategorie(k.slug);
                return (
                  <div key={k.slug} className="card p-4">
                    <Link
                      href={`/${k.slug}`}
                      className="flex items-center gap-2 font-bold text-sm text-gray-800 dark:text-gray-200 hover:text-primary-600 dark:hover:text-primary-400 transition-colors mb-2"
                    >
                      <span>{k.icon}</span>
                      <span>{k.name}</span>
                      <span className="text-xs font-normal text-gray-600 dark:text-gray-400 ml-auto">{katRechner.length}</span>
                    </Link>
                    <ul className="space-y-0.5">
                      {katRechner.map(r => {
                        const istAktuell = r.slug === AKTUELLER_SLUG;
                        return (
                          <li key={r.slug}>
                            <Link
                              href={`/${r.kategorieSlug}/${r.slug}`}
                              aria-current={istAktuell ? 'page' : undefined}
                              className={`flex items-center gap-2 py-1.5 px-2 -mx-1 rounded-lg text-[13px] transition-all ${
                                istAktuell
                                  ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-500/10 font-medium'
                                  : 'text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10'
                              }`}
                            >
                              <span>{r.icon}</span>
                              <span className="truncate">{r.titel}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

          </div>
        </aside>
      </div>
    </div>
  );
}
