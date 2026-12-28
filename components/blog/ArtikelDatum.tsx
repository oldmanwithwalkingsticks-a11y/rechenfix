/**
 * Sichtbares Veröffentlichungsdatum für Blog-Artikel (MDX).
 * Server-Komponente, rein präsentational. Wird direkt unter der H1
 * eines Artikels gerendert: <ArtikelDatum datum={artikel.datum} />.
 *
 * Formatierung identisch zur Blog-Übersicht (app/blog/page.tsx):
 * langes deutsches Datum. Das <time>-Element mit dateTime liefert
 * zusätzlich ein maschinenlesbares Datum.
 *
 * Wurde eine Aussage später geändert, steht in meta.ts `aktualisiert`, und die Zeile nennt beide Tage:
 * <ArtikelDatum datum={artikel.datum} aktualisiert={artikel.aktualisiert} />.
 *
 * Kein negativer oberer Rand (W149): Der Abstand zur H1 kommt allein aus deren
 * mb-3. Das frühere -mt-4 zog das Datum 4 px in den Titel hinein; bei
 * zweizeiligen Titeln stieß es an die Unterlängen der zweiten Zeile.
 */
const lang = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

export default function ArtikelDatum({ datum, aktualisiert }: { datum: string; aktualisiert?: string }) {

  return (
    <p className="mb-8 text-sm text-gray-600 dark:text-gray-400">
      Veröffentlicht am <time dateTime={datum}>{lang(datum)}</time>
      {aktualisiert && <>, aktualisiert am <time dateTime={aktualisiert}>{lang(aktualisiert)}</time></>}
    </p>
  );
}
