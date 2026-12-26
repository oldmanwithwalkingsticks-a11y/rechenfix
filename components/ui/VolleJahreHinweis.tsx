import { formatEingabe, parseDeutscheZahl, parseGanzeZahl } from '@/lib/zahlenformat';

/** Unter einem Jahresfeld, dessen Rechner nur volle Jahre kennt: Wer „12,5“ eintippt, erfährt, dass mit 12 gerechnet wird. */
export default function VolleJahreHinweis({ wert }: { wert: string }) {
  const jahre = parseDeutscheZahl(wert);
  const volle = parseGanzeZahl(wert);
  if (!(jahre > volle)) return null;
  return (
    <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
      Gerechnet wird mit vollen Jahren: {volle} statt {formatEingabe(jahre)}.
    </p>
  );
}
