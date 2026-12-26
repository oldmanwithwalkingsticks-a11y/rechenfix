import type { ReactNode } from 'react';

/** Hinweis statt Ergebnis, solange Pflichtfelder leer sind. Die Namen liefert `fehlendeFelder` aus lib/pflichtfelder.ts. */
export function EingabeFehlt({ fehlend }: { fehlend: string[] }) {
  return (
    <div role="status" className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 mb-6">
      <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">Noch kein Ergebnis</p>
      <p className="text-amber-800 dark:text-amber-300 text-sm">Bitte ausfüllen: {fehlend.join(', ')}.</p>
    </div>
  );
}

/**
 * Umschließt alles, was aus den Eingaben gerechnet ist, auch Kopieren, Teilen und „Fix erklärt“. Fehlt ein Pflichtfeld,
 * steht dort nur der Hinweis; ein Ergebnis aus einem leeren Feld ist nie zu sehen und geht nie an die KI. Hat eine
 * Komponente mehrere Bereiche, bekommen alle außer dem ersten `ohneHinweis`.
 */
export default function ErgebnisBereich({ fehlend, ohneHinweis = false, children }: {
  fehlend: string[];
  ohneHinweis?: boolean;
  children: ReactNode;
}) {
  if (fehlend.length === 0) return <>{children}</>;
  return ohneHinweis ? null : <EingabeFehlt fehlend={fehlend} />;
}
