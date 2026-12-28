import { istSachsen, PV_MEHRANTEIL_SACHSEN } from '@/lib/berechnungen/pflegeversicherung';

const PUNKTE = (PV_MEHRANTEIL_SACHSEN * 100).toLocaleString('de-DE', { minimumFractionDigits: 1 });

/**
 * Hinweis unter der Bundesland-Auswahl der Netto-Rechner, nur bei Sachsen sichtbar: höherer Arbeitnehmeranteil zur
 * Pflegeversicherung (§ 58 Abs. 3 SGB XI). Der Beschäftigungsort zählt, viele tragen hier aber ihren Wohnort ein.
 */
export default function SachsenHinweis({ bundesland }: { bundesland: string }) {
  if (!istSachsen(bundesland)) return null;
  return (
    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
      In Sachsen zahlen Beschäftigte {PUNKTE} Prozentpunkte mehr zur Pflegeversicherung, der Arbeitgeber entsprechend
      weniger (§ 58 Abs. 3 SGB XI). Es zählt der Arbeitsort. Arbeiten Sie in einem anderen Land, wählen Sie dieses.
    </p>
  );
}
