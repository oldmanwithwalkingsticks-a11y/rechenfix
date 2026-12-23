import Link from 'next/link';
import { formatGermanDate } from '@/lib/format-date';

interface Props {
  letzteAktualisierung: string;
  /** Slug des Rechners: verlinkt auf seine Änderungen unter /aktualisierungen. Ohne Slug nur das Datum. */
  slug?: string;
}

/**
 * Stand-Hinweis „Aktualisiert am …" — wird in der zentralen Rechner-Page
 * zwischen Breadcrumbs und Zurück-Button gerendert, sobald die Config das
 * `letzteAktualisierung`-Feld setzt. Dezent (text-xs, gray-500), no-print.
 *
 * Eingeführt mit W15A.2 als E-E-A-T-Trust-Signal für AdSense + Nutzer.
 *
 * Der Link führt über den Anker statt über einen Parameter, damit für Google nicht 207 weitere Adressen entstehen.
 * prefetch aus: Das Protokoll ist lang und wird hier nur selten geöffnet.
 */
export default function StandHinweis({ letzteAktualisierung, slug }: Props) {
  return (
    <p className="text-xs text-gray-600 dark:text-gray-400 mb-3 no-print">
      Aktualisiert am {formatGermanDate(letzteAktualisierung)}
      {slug && (
        <>
          {' · '}
          <Link
            href={`/aktualisierungen#${slug}`}
            prefetch={false}
            className="text-primary-600 dark:text-primary-400 underline underline-offset-2"
          >
            Was wurde geändert?
          </Link>
        </>
      )}
    </p>
  );
}
