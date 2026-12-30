'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { Aenderung, AenderungsArt, Ausblick } from '@/lib/aenderungen';
import { formatGermanDate } from '@/lib/format-date';
import { isoLokal } from '@/lib/datum-lokal';

export type AnzeigeArt = AenderungsArt | 'wunsch';

/** Eintrag des Protokolls oder ein Nutzerwunsch aus lib/feedback-log.ts. */
export type AnzeigeEintrag = Omit<Aenderung, 'art'> & {
  art: AnzeigeArt;
  /** Nutzerwunsch: Tag der Anfrage und, falls nicht umgesetzt, der Stand. */
  anfrage?: string;
  stand?: string;
};

/** Titel, Adresse und (bei später dazugekommenen) erster Tag je Rechner. */
export type RechnerNamen = Record<string, { titel: string; href: string; seit?: string }>;

const ARTEN: Record<AnzeigeArt, { knopf: string; marke: string; farbe: string }> = {
  gesetz: { knopf: 'Gesetze und Werte', marke: 'Gesetz und Werte', farbe: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100' },
  korrektur: { knopf: 'Korrekturen', marke: 'Korrektur', farbe: 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100' },
  neu: { knopf: 'Neue Rechner', marke: 'Neu', farbe: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100' },
  verbesserung: { knopf: 'Verbesserungen', marke: 'Verbesserung', farbe: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100' },
  wunsch: { knopf: 'Nutzerwünsche', marke: 'Nutzerwunsch', farbe: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100' },
};
const REIHENFOLGE = Object.keys(ARTEN) as AnzeigeArt[];

const LINK_KLASSEN = 'text-primary-600 dark:text-primary-400 underline underline-offset-2';

/** So viele Monate sind ohne Filter aufgeklappt. */
const OFFENE_MONATE = 2;
/** Ab so vielen Rechnern oder Punkten steht die Aufzählung in einem Aufklapper. */
const AUFKLAPPEN_AB = 6;

function abonniereHash(neu: () => void) {
  window.addEventListener('hashchange', neu);
  return () => window.removeEventListener('hashchange', neu);
}
const ohneAbo = () => () => {};

function zeitraum(e: AnzeigeEintrag): string {
  if (!e.von) return formatGermanDate(e.datum);
  const von = formatGermanDate(e.von);
  return `${e.von.slice(0, 4) === e.datum.slice(0, 4) ? von.replace(/ \d{4}$/, '') : von} bis ${formatGermanDate(e.datum)}`;
}

function alleSlugs(e: AnzeigeEintrag): string[] {
  return [...new Set([...(e.rechner ?? []), ...(e.punkte ?? []).flatMap(p => p.rechner)])];
}

function RechnerLinks({ slugs, namen }: { slugs: string[]; namen: RechnerNamen }) {
  return (
    <>
      {slugs.map((s, i) => (
        <span key={s}>
          {i > 0 && ', '}
          <Link href={namen[s]?.href ?? '/'} prefetch={false} className={LINK_KLASSEN}>
            {namen[s]?.titel ?? s}
          </Link>
        </span>
      ))}
    </>
  );
}

function Eintrag({ e, namen, slug, offen }: { e: AnzeigeEintrag; namen: RechnerNamen; slug: string | null; offen: boolean }) {
  const art = ARTEN[e.art];
  const punkte = (e.punkte ?? []).filter(p => !slug || p.rechner.includes(slug));
  const rechner = e.rechner ?? [];
  const punkteListe = (
    <ul className="mt-2 space-y-2 list-disc pl-5">
      {punkte.map(p => (
        <li key={p.rechner.join() + p.text}>
          <RechnerLinks slugs={p.rechner} namen={namen} />: {p.text}
        </li>
      ))}
    </ul>
  );
  return (
    <li className="py-5 first:pt-3 border-b border-gray-200 dark:border-gray-700 last:border-0">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mb-2">
        <time dateTime={e.datum} className="text-gray-600 dark:text-gray-400 font-medium">
          {zeitraum(e)}
        </time>
        <span className={`inline-block px-2.5 py-0.5 rounded-full font-semibold ${art.farbe}`}>{art.marke}</span>
        {e.stand && <span className="text-gray-600 dark:text-gray-400">{e.stand}</span>}
      </p>
      <h4 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">{e.titel}</h4>
      <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
        <p>{e.text}</p>
        {punkte.length > AUFKLAPPEN_AB ? (
          <details key={String(offen)} open={offen} className="mt-2">
            <summary className="cursor-pointer font-medium py-1">{punkte.length} Änderungen im Einzelnen</summary>
            {punkteListe}
          </details>
        ) : (
          punkte.length > 0 && punkteListe
        )}
        {rechner.length > 0 && rechner.length <= AUFKLAPPEN_AB && (
          <p className="mt-2">
            Betrifft: <RechnerLinks slugs={rechner} namen={namen} />
          </p>
        )}
        {rechner.length > AUFKLAPPEN_AB && (
          <details className="mt-2">
            <summary className="cursor-pointer font-medium py-1">Betrifft {rechner.length} Rechner</summary>
            <p className="mt-1">
              <RechnerLinks slugs={rechner} namen={namen} />
            </p>
          </details>
        )}
        {e.seiten && (
          <p className="mt-2">
            Betrifft die Seiten:{' '}
            {e.seiten.map((s, i) => (
              <span key={s.pfad}>
                {i > 0 && ', '}
                <Link href={s.pfad} prefetch={false} className={LINK_KLASSEN}>
                  {s.titel}
                </Link>
              </span>
            ))}
          </p>
        )}
        {e.alleRechner && <p className="mt-2">Betrifft: alle Rechner</p>}
        {e.anfrage && <p className="mt-2">Anfrage vom {formatGermanDate(e.anfrage)}</p>}
        {e.quellen && (
          <p className="mt-2">
            Quelle:{' '}
            {e.quellen.map((q, i) => (
              <span key={q.url}>
                {i > 0 && ', '}
                <a href={q.url} target="_blank" rel="noopener noreferrer" className={LINK_KLASSEN}>
                  {q.titel}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

/**
 * Änderungsprotokoll mit Filter. Alle Einträge stehen im ausgelieferten HTML; ohne JavaScript fehlt nur das Filtern.
 *
 * Filter nach Rechner über den Anker (/aktualisierungen#bmi-rechner), gesetzt vom Link am „Aktualisiert am“-Datum.
 */
export function AenderungsListe({ eintraege, namen }: { eintraege: AnzeigeEintrag[]; namen: RechnerNamen }) {
  const id = useId();
  const kopf = useRef<HTMLHeadingElement>(null);
  const [art, setArt] = useState<AnzeigeArt | null>(null);
  const [suche, setSuche] = useState('');
  const hash = useSyncExternalStore(abonniereHash, () => window.location.hash.slice(1), () => '');
  const slug = Object.hasOwn(namen, hash) ? hash : null;

  // Wer von einer Rechnerseite kommt, landet beim Protokoll statt über der Einleitung.
  useEffect(() => {
    if (!slug) return;
    kopf.current?.scrollIntoView();
    kopf.current?.focus({ preventScroll: true });
  }, [slug]);

  const wort = suche.trim().toLocaleLowerCase('de-DE');
  /** Einträge nach Rechner und Suchwort, noch ohne die Art (für die Zahlen an den Knöpfen). */
  const grundmenge = useMemo(
    () =>
      eintraege.filter(e => {
        if (slug) {
          const seit = namen[slug].seit;
          const betroffen = alleSlugs(e).includes(slug) || (e.alleRechner && (!seit || e.datum >= seit));
          if (!betroffen) return false;
        }
        if (!wort) return true;
        const text = [e.titel, e.text, ...(e.punkte ?? []).map(p => p.text), ...alleSlugs(e).map(s => namen[s]?.titel ?? ''), ...(e.seiten ?? []).map(s => s.titel)];
        return text.join(' ').toLocaleLowerCase('de-DE').includes(wort);
      }),
    [eintraege, namen, slug, wort],
  );
  const sichtbar = art ? grundmenge.filter(e => e.art === art) : grundmenge;
  const gefiltert = Boolean(art || slug || wort);

  // Nach einem Rechner gefiltert stehen seine eigenen Einträge oben und die für alle Rechner darunter.
  const fuerAlle = slug ? sichtbar.filter(e => e.alleRechner) : [];
  const gruppen: { schluessel: string; name: string; eintraege: AnzeigeEintrag[] }[] = [];
  for (const e of sichtbar) {
    if (slug && e.alleRechner) continue;
    const schluessel = e.datum.slice(0, 7);
    if (gruppen.at(-1)?.schluessel !== schluessel) {
      gruppen.push({ schluessel, name: formatGermanDate(`${schluessel}-01`).replace(/^1\. /, ''), eintraege: [] });
    }
    gruppen.at(-1)!.eintraege.push(e);
  }
  if (fuerAlle.length > 0) gruppen.push({ schluessel: 'alle', name: 'Änderungen an allen Rechnern', eintraege: fuerAlle });

  function alleRechnerZeigen() {
    window.history.replaceState(window.history.state, '', window.location.pathname);
    window.dispatchEvent(new Event('hashchange'));
    // Der Knopf verschwindet gleich; ohne neuen Fokus stünde die Tastatur wieder am Seitenanfang.
    kopf.current?.focus({ preventScroll: true });
  }

  const knopf = (aktiv: boolean) =>
    `min-h-[44px] px-4 rounded-full text-sm font-medium border transition-colors ${
      aktiv
        ? 'bg-primary-600 border-primary-600 text-white dark:bg-primary-600'
        : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 hover:border-primary-500'
    }`;

  return (
    <section aria-labelledby={`${id}-titel`}>
      <h2
        id={`${id}-titel`}
        ref={kopf}
        tabIndex={-1}
        className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 scroll-mt-24 focus:outline-none"
      >
        {slug ? `Änderungen: ${namen[slug].titel}` : 'Alle Änderungen'}
      </h2>

      {slug && (
        <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link href={namen[slug].href} className={LINK_KLASSEN}>
            Zum Rechner
          </Link>
          <button type="button" onClick={alleRechnerZeigen} className={`${LINK_KLASSEN} min-h-[44px]`}>
            Änderungen aller Rechner zeigen
          </button>
        </p>
      )}

      <div role="group" aria-label="Nach Art filtern" className="flex flex-wrap gap-2 mb-4">
        <button type="button" aria-pressed={art === null} onClick={() => setArt(null)} className={knopf(art === null)}>
          Alle ({grundmenge.length})
        </button>
        {REIHENFOLGE.map(a => (
          <button key={a} type="button" aria-pressed={art === a} onClick={() => setArt(a)} className={knopf(art === a)}>
            {ARTEN[a].knopf} ({grundmenge.filter(e => e.art === a).length})
          </button>
        ))}
      </div>

      <label htmlFor={`${id}-suche`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        Rechner oder Stichwort suchen
      </label>
      <input
        id={`${id}-suche`}
        type="search"
        value={suche}
        onChange={e => setSuche(e.target.value)}
        placeholder="z. B. Kindergeld"
        autoComplete="off"
        className="w-full min-h-[48px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
      />
      <p role="status" className="mt-3 mb-4 text-sm text-gray-600 dark:text-gray-400">
        {sichtbar.length === 0
          ? 'Dazu gibt es keinen Eintrag.'
          : `${sichtbar.length} ${sichtbar.length === 1 ? 'Eintrag' : 'Einträge'}, neueste zuerst`}
      </p>

      {gruppen.map((m, i) => (
        <details
          key={`${m.schluessel}-${gefiltert}`}
          open={gefiltert || i < OFFENE_MONATE}
          className="mb-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 sm:px-5"
        >
          <summary className="cursor-pointer py-4 text-gray-900 dark:text-gray-100">
            <h3 className="inline text-lg font-bold">{m.name}</h3>{' '}
            <span className="text-sm text-gray-600 dark:text-gray-400">
              ({m.eintraege.length} {m.eintraege.length === 1 ? 'Eintrag' : 'Einträge'})
            </span>
          </summary>
          <ul className="border-t border-gray-200 dark:border-gray-700">
            {m.eintraege.map(e => (
              <Eintrag key={`${e.datum}-${e.titel}`} e={e} namen={namen} slug={slug} offen={gefiltert} />
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

/** Was als Nächstes kommt. Punkte, deren Stichtag da ist, fallen im Browser heraus; `gebautAm` ist der Tag des Builds. */
export function AusblickListe({ punkte, namen, gebautAm }: { punkte: Ausblick[]; namen: RechnerNamen; gebautAm: string }) {
  const heute = useSyncExternalStore(ohneAbo, () => isoLokal(new Date()), () => gebautAm);
  const offen = punkte.filter(p => !p.ab || p.ab > heute);
  if (offen.length === 0) return <p className="text-sm text-gray-700 dark:text-gray-300">Im Moment steht nichts an.</p>;
  return (
    <ul className="space-y-4">
      {offen.map(p => (
        <li key={p.titel} className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">{p.titel}</h3>
          <p>
            <span className="font-medium">{p.ab ? `Ab dem ${formatGermanDate(p.ab)}.` : 'Noch nicht beschlossen.'}</span> {p.text}
          </p>
          <p>
            Betrifft: <RechnerLinks slugs={p.rechner} namen={namen} />
          </p>
        </li>
      ))}
    </ul>
  );
}
