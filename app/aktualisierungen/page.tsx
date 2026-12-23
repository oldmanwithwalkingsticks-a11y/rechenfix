import type { Metadata } from 'next';
import Breadcrumbs from '@/components/layout/Breadcrumbs';
import ZurueckButton from '@/components/layout/ZurueckButton';
import StructuredData from '@/components/seo/StructuredData';
import {
  AenderungsListe,
  AusblickListe,
  type AnzeigeEintrag,
  type RechnerNamen,
} from '@/components/aenderungen/AenderungsListe';
import { AENDERUNGEN, AUSBLICK, START_DATUM, letzteAenderung, neuSeit } from '@/lib/aenderungen';
import { FEEDBACK_LOG, getLatestFeedbackDate, type FeedbackStatus } from '@/lib/feedback-log';
import { isoLokal } from '@/lib/datum-lokal';
import { formatGermanDate } from '@/lib/format-date';
import { rechner } from '@/lib/rechner-config';
import {
  generateBreadcrumbSchema,
  generateWebPageSchema,
  SITE_URL,
  SITE_NAME,
} from '@/lib/seo';

const PAGE_TITLE = 'Aktualisierungen und Korrekturen';
const PAGE_DESC =
  'Alle Änderungen an den Rechnern seit April 2026: neue Gesetze und Werte, eigene Korrekturen, ' +
  'neue Rechner und Nutzerwünsche, mit Datum.';
const PAGE_URL = `${SITE_URL}/aktualisierungen`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESC,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: `${PAGE_TITLE} | ${SITE_NAME}`,
    description: PAGE_DESC,
    url: PAGE_URL,
    siteName: SITE_NAME,
    type: 'website',
    locale: 'de_DE',
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: `${PAGE_TITLE} — ${SITE_NAME}`,
      },
    ],
  },
};

const LINK_KLASSEN = 'text-primary-600 dark:text-primary-400 underline underline-offset-2';

const STAND: Record<FeedbackStatus, string | undefined> = {
  umgesetzt: undefined,
  'in-umsetzung': 'in Umsetzung',
  eingegangen: 'eingegangen',
  abgelehnt: 'abgelehnt',
};

/** Protokoll und Nutzerwünsche in einer Liste, neueste zuerst; an einem Tag erst das Protokoll in seiner Reihenfolge. */
function alleEintraege(): AnzeigeEintrag[] {
  const wuensche: AnzeigeEintrag[] = FEEDBACK_LOG.map(w => ({
    datum: w.datumUmsetzung ?? w.datumAnfrage,
    art: 'wunsch',
    titel: w.wunsch,
    text: w.kommentar,
    rechner: w.bereich.includes('/') ? [w.bereich.split('/')[1]] : undefined,
    anfrage: w.datumAnfrage,
    stand: STAND[w.status],
  }));
  return [...AENDERUNGEN, ...wuensche].sort((a, b) => b.datum.localeCompare(a.datum));
}

function rechnerNamen(): RechnerNamen {
  const seit = neuSeit();
  return Object.fromEntries(
    rechner.map(r => [r.slug, { titel: r.titel, href: `/${r.kategorieSlug}/${r.slug}`, seit: seit[r.slug] }]),
  );
}

export default function AktualisierungenPage() {
  const namen = rechnerNamen();
  const zuletzt = [getLatestFeedbackDate(), letzteAenderung()].sort()[1];

  const webPageSchema = generateWebPageSchema({
    url: PAGE_URL,
    name: PAGE_TITLE,
    description: PAGE_DESC,
    dateModified: zuletzt,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Start', url: '/' },
    { name: 'Aktualisierungen', url: '/aktualisierungen' },
  ]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <StructuredData data={webPageSchema} />
      <StructuredData data={breadcrumbSchema} />

      <Breadcrumbs items={[{ label: 'Aktualisierungen' }]} />
      <ZurueckButton />

      <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-gray-100 mb-4">{PAGE_TITLE}</h1>

      <div className="space-y-4 mb-10 text-gray-700 dark:text-gray-300 leading-relaxed">
        <p>
          Gesetze, Preise und Rechenregeln ändern sich. Hier steht, was wir an den Rechnern geändert haben, seit
          Rechenfix am {formatGermanDate(START_DATUM)} online ging: mit Datum und betroffenem Rechner, bei Gesetzen und
          Werten meist auch mit der Quelle. Letzte Änderung: {formatGermanDate(zuletzt)}.
        </p>
        <p>
          Eigene Fehler stehen auch hier, wenn ein Ergebnis oder eine Aussage falsch war. Nicht aufgeführt sind
          Änderungen an Technik und Gestaltung, die man beim Rechnen nicht bemerkt. Das Protokoll haben wir im Dezember
          2026 angelegt und die Zeit davor aus der Änderungshistorie nachgetragen.
        </p>
        <p>
          Fehler gefunden oder einen Wunsch? Schreiben Sie an{' '}
          <a href="mailto:info@rechenfix.de" className={LINK_KLASSEN}>
            info@rechenfix.de
          </a>{' '}
          oder nutzen Sie den Feedback-Knopf am Ende jeder Rechnerseite. Wir antworten in der Regel innerhalb von 48
          Stunden.
        </p>
        <p>
          <a href="#ausblick" className={LINK_KLASSEN}>
            Was als Nächstes kommt
          </a>
        </p>
      </div>

      <AenderungsListe eintraege={alleEintraege()} namen={namen} />

      <section aria-labelledby="ausblick" className="mt-12">
        <h2 id="ausblick" className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 scroll-mt-24">
          Was als Nächstes kommt
        </h2>
        <AusblickListe punkte={AUSBLICK} namen={namen} gebautAm={isoLokal(new Date())} />
      </section>
    </div>
  );
}
