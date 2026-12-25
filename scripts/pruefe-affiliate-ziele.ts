/**
 * Ruft jede Zielseite der Anzeigen einmal auf und meldet, welche nicht mehr da sind.
 *
 * Anlass (24.12.2026): check24.net/strom/ und kreditvergleich.smava.de lieferten 404. Sechs Rechner schickten Besucher
 * dorthin, ohne dass es auffiel: Awin leitet auch auf tote Adressen weiter.
 *
 * Aufgerufen wird die Seite des Partners selbst, nie der Awin-Link (das wäre ein Selbstklick).
 *
 * Ergebnis je Ziel: ok, TOT (404, 410 oder eine Fehlerseite) oder unklar (Bot-Schutz, Zeitüberschreitung; von Hand im
 * Browser öffnen). Exit 1 nur bei TOT. Braucht Netz und läuft deshalb nicht in verify:alle, sondern monatlich mit dem
 * Termin awin-programme.
 *
 * Aufruf: npx tsx scripts/pruefe-affiliate-ziele.ts
 */
import { AFFILIATE_PROGRAMS, CONTEXT_DEEPLINKS, CONTEXT_TEXTS, type ProgramId } from '../components/AffiliateBox';

const FEHLERSEITE = /nicht gefunden|not found|\b404\b|existiert nicht/i;

const ziele = new Map<string, string[]>();
const ohneZiel = new Set<string>();
const merke = (url: string, wo: string) => {
  if (url) ziele.set(url, [...(ziele.get(url) ?? []), wo]);
  else ohneZiel.add(wo.split('/')[0]);
};
for (const p of Object.keys(AFFILIATE_PROGRAMS) as ProgramId[]) {
  const dl = CONTEXT_DEEPLINKS[p];
  const ks = Object.keys(CONTEXT_TEXTS[p] ?? {});
  if (ks.length === 0) merke(dl?.default || AFFILIATE_PROGRAMS[p].deeplink, p);
  for (const k of ks) merke(dl?.[k] || dl?.default || AFFILIATE_PROGRAMS[p].deeplink, `${p}/${k}`);
}

async function lage(url: string): Promise<{ art: 'ok' | 'TOT' | 'unklar'; grund: string }> {
  try {
    const r = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
      headers: { 'user-agent': 'rechenfix-Linkpruefung (+https://www.rechenfix.de)', accept: 'text/html', 'accept-language': 'de' },
    });
    if (r.status === 404 || r.status === 410) return { art: 'TOT', grund: `HTTP ${r.status}` };
    if (!r.ok) return { art: 'unklar', grund: `HTTP ${r.status}` };
    const titel = (/<title[^>]*>([^<]*)<\/title>/i.exec(await r.text())?.[1] ?? '').trim();
    if (FEHLERSEITE.test(titel)) return { art: 'TOT', grund: `Titel „${titel}“` };
    return { art: 'ok', grund: r.url === url ? titel.slice(0, 60) : `weiter zu ${r.url}` };
  } catch (e) {
    return { art: 'unklar', grund: (e as Error).message };
  }
}

(async () => {
  const zahl = { ok: 0, TOT: 0, unklar: 0 };
  for (const [url, wo] of ziele) {
    const { art, grund } = await lage(url);
    zahl[art] += 1;
    console.log(`${art.padEnd(6)} ${url}  [${wo.join(', ')}]  ${grund}`);
  }
  console.log(`\nAnzeigenziele: ${ziele.size} geprüft, ${zahl.ok} ok, ${zahl.TOT} tot, ${zahl.unklar} unklar`);
  if (ohneZiel.size) console.log(`Ohne eigenes Ziel, Awin leitet auf die Seite des Partners: ${[...ohneZiel].join(', ')}`);
  if (zahl.unklar) console.log('Unklare Ziele bitte im Browser öffnen, nicht über die Anzeige auf der Seite.');
  process.exit(zahl.TOT ? 1 : 0);
})();
