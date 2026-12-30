/**
 * Verify-Script für das öffentliche Änderungsprotokoll (lib/aenderungen.ts, Seite /aktualisierungen).
 *
 * Jede Rechnerseite zeigt „Aktualisiert am …“ und verlinkt auf ihre Einträge im Protokoll. Steht das Datum ohne Eintrag
 * da, führt der Link ins Leere, und niemand kann nachvollziehen, was sich geändert hat. Deshalb:
 *
 * 1. Zu jedem `letzteAktualisierung` gibt es einen Eintrag, der den Rechner nennt (oder alle Rechner betrifft) und
 *    dessen Zeitraum `von` bis `datum` den Tag enthält.
 * 2. Das Protokoll ist nicht jünger als das Datum an der Rechnerseite: Nennt ein Eintrag den Rechner namentlich als
 *    Gesetz, Korrektur oder neu, und ist er jünger als `letzteAktualisierung`, fehlt dort das neue Datum. Vor dem
 *    ERSTER_TAG_DER_REGEL gab es die Regel nicht, ältere Paare bleiben außen vor.
 * 3. Slugs gibt es, Daten sind gültig und absteigend sortiert, Titel je Tag eindeutig, Quellen haben https-Adressen.
 * 4. Jede Rechnerseite verlinkt auf ihre Einträge, auch eine mit eigener Datei unter app/ (heute der Wohngeld-Rechner).
 * 5. Keine internen Bezeichnungen (Welle, Prompt, Karola, Commit …): Das Protokoll ist für Nutzer geschrieben.
 *
 * Ausführen: npx tsx scripts/verify-aenderungen.ts
 */

import { existsSync, readFileSync } from 'node:fs';
import { AENDERUNGEN, AUSBLICK, START_DATUM, letzteAenderung, neuSeit, slugsVon, type Aenderung } from '../lib/aenderungen';
import { FEEDBACK_LOG } from '../lib/feedback-log';
import { rechner } from '../lib/rechner-config';

const ERSTER_TAG_DER_REGEL = '2026-12-23';
const INTERN = /\bWelle\b|\bW\d{2,3}\b|\bPrompt|\bKarola\b|\bCommit\b|\bSSOT\b|\bLib\b|\bConfig\b|\bCode-?Claude\b|\bTODO\b|@@/;

type Stand = { slug: string; letzteAktualisierung?: string };

const tagOk = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};

/** Rechner, deren Datum kein Eintrag erklärt. */
function ohneEintrag(liste: Aenderung[], stand: Stand[]): string[] {
  return stand
    .filter(r => {
      const tag = r.letzteAktualisierung;
      if (!tag) return true;
      return !liste.some(e => (e.von ?? e.datum) <= tag && tag <= e.datum && (e.alleRechner || slugsVon(e).includes(r.slug)));
    })
    .map(r => `${r.slug} (${r.letzteAktualisierung ?? 'ohne Datum'})`);
}

/** Rechner, die ein jüngerer Eintrag nennt, als ihr Datum sagt. */
function datumVergessen(liste: Aenderung[], stand: Stand[]): string[] {
  return stand.flatMap(r =>
    liste
      .filter(e => e.datum >= ERSTER_TAG_DER_REGEL && e.art !== 'verbesserung' && slugsVon(e).includes(r.slug))
      .filter(e => (r.letzteAktualisierung ?? '') < (e.von ?? e.datum))
      .map(e => `${r.slug} (${r.letzteAktualisierung}, Eintrag ${e.datum})`),
  );
}

function unsortiert(liste: Aenderung[]): string[] {
  return liste.flatMap((e, i) => (i > 0 && liste[i - 1].datum < e.datum ? [`${e.datum} ${e.titel}`] : []));
}

const texte = (e: Aenderung) => [e.titel, e.text, ...(e.punkte ?? []).map(p => p.text), ...(e.quellen ?? []).map(q => q.titel)];
const mitInternem = (alle: string[]) => alle.filter(t => INTERN.test(t));

const slugs = new Set(rechner.map(r => r.slug));
const doppelte = AENDERUNGEN.map(e => `${e.datum} ${e.titel}`).filter((t, i, alle) => alle.indexOf(t) !== i);
const genannt = [...AENDERUNGEN.flatMap(slugsVon), ...AUSBLICK.flatMap(p => p.rechner), ...FEEDBACK_LOG.filter(w => w.bereich.includes('/')).map(w => w.bereich.split('/')[1])];
const seiten = ['app/[kategorie]/[rechner]/page.tsx', ...rechner.map(r => `app/${r.kategorieSlug}/${r.slug}/page.tsx`).filter(d => existsSync(d))];
const quellen = AENDERUNGEN.flatMap(e => e.quellen ?? []);

type Fall = { name: string; ist: string; soll: string };
const leer = (name: string, funde: string[]): Fall => ({ name, ist: funde.slice(0, 8).join(', ') || 'nichts', soll: 'nichts' });

const PROBE: Aenderung[] = [
  { datum: '2027-02-10', art: 'gesetz', titel: 'A', text: 'x', rechner: ['a'] },
  { datum: '2027-02-05', von: '2027-02-01', art: 'korrektur', titel: 'B', text: 'x', punkte: [{ rechner: ['b'], text: 'x' }] },
  { datum: '2027-03-01', art: 'neu', titel: 'C', text: 'Aus Welle 1', rechner: ['c'] },
];
const PROBE_STAND: Stand[] = [
  { slug: 'a', letzteAktualisierung: '2027-02-09' },
  { slug: 'b', letzteAktualisierung: '2027-02-03' },
  { slug: 'c', letzteAktualisierung: '2027-03-01' },
];

const faelle: Fall[] = [
  { name: 'Selbsttest: Datum ohne Eintrag wird gefunden', ist: ohneEintrag(PROBE, PROBE_STAND).join(), soll: 'a (2027-02-09)' },
  { name: 'Selbsttest: vergessenes Datum wird gefunden', ist: datumVergessen(PROBE, PROBE_STAND).join(), soll: 'a (2027-02-09, Eintrag 2027-02-10)' },
  { name: 'Selbsttest: falsche Reihenfolge wird gefunden', ist: unsortiert(PROBE).join(), soll: '2027-03-01 C' },
  { name: 'Selbsttest: interne Bezeichnung wird gefunden', ist: mitInternem(PROBE.flatMap(texte)).join(), soll: 'Aus Welle 1' },
  leer(`Jedes „Aktualisiert am“ hat einen Eintrag (${rechner.length} Rechner)`, ohneEintrag(AENDERUNGEN, rechner)),
  leer('Jeder Eintrag hat das Datum an der Rechnerseite mitgezogen', datumVergessen(AENDERUNGEN, rechner)),
  leer('Alle genannten Rechner gibt es', [...new Set(genannt.filter(s => !slugs.has(s)))]),
  leer('Daten sind gültig und nicht vor dem Start', [
    ...AENDERUNGEN.flatMap(e => [e.datum, e.von ?? e.datum]).filter(d => !tagOk(d) || d < START_DATUM),
    ...AENDERUNGEN.filter(e => e.von && e.von >= e.datum).map(e => `${e.von} bis ${e.datum}`),
    ...AUSBLICK.flatMap(p => (p.ab && !tagOk(p.ab) ? [p.ab] : [])),
  ]),
  leer('Neueste zuerst', unsortiert(AENDERUNGEN)),
  leer('Titel je Tag eindeutig', doppelte),
  leer('Jeder Eintrag sagt, wen er betrifft (außer dem KI-Rechner)', AENDERUNGEN.filter(e => !e.alleRechner && slugsVon(e).length === 0 && !e.seiten?.length && !e.titel.startsWith('KI-Rechner')).map(e => e.titel)),
  leer('Alle genannten Seiten gibt es', AENDERUNGEN.flatMap(e => e.seiten ?? []).filter(s => !existsSync(`app${s.pfad}/page.tsx`)).map(s => s.pfad)),
  leer(`Quellen mit https-Adresse (${quellen.length})`, quellen.filter(q => !/^https:\/\/\S+$/.test(q.url)).map(q => q.url)),
  leer(`Rechnerseiten verlinken auf das Protokoll (${seiten.length} Dateien)`, seiten.filter(d => !/<StandHinweis [^>]*slug=/.test(readFileSync(d, 'utf-8')))),
  leer('Keine internen Bezeichnungen', mitInternem([...AENDERUNGEN.flatMap(texte), ...AUSBLICK.flatMap(p => [p.titel, p.text])])),
  leer('Neue Rechner nicht vor ihrem ersten Eintrag aktualisiert', rechner.filter(r => (r.letzteAktualisierung ?? '') < (neuSeit()[r.slug] ?? '')).map(r => r.slug)),
];

let ok = 0;
for (const f of faelle) {
  const gruen = f.ist === f.soll;
  if (gruen) ok++;
  console.log(`${gruen ? '✓' : '✗'} ${f.name}: ist ${f.ist}, soll ${f.soll}`);
}
console.log(`\n${AENDERUNGEN.length} Einträge, jüngster vom ${letzteAenderung()}.`);
console.log(`Änderungsprotokoll: ${ok}/${faelle.length} grün`);
process.exit(ok === faelle.length ? 0 : 1);
