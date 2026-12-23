/**
 * W17A.1.F-Helper — Dumpt die für den Python-Image-Builder relevanten
 * Felder aller 170 Rechner als JSON nach lib/social/_rechner-snapshot.json.
 *
 * Aufruf:
 *   npx tsx scripts/dump-rechner-data.ts
 *
 * Wird vor jedem social-image-builder.py-Run aufgerufen, damit das
 * Python-Script die TS-Configs nicht parsen muss.
 *
 * Output-Schema (slug → { kategorieSlug, titel, icon, beispiel, beschreibung }),
 * dazu `ohneSocialPosts`: Rechner, für die keine Kacheln erzeugt werden (Welle 231).
 * In .gitignore, wird pro Build neu erzeugt — analog client-data.ts-Pattern.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import { rechner } from '../lib/rechner-config';
import { OHNE_SOCIAL_POSTS } from '../lib/social/config';

const OUTPUT_PATH = './lib/social/_rechner-snapshot.json';

const snapshot: Record<string, {
  kategorieSlug: string;
  titel: string;
  icon: string;
  beispiel: string;
  beschreibung: string;
}> = {};

for (const r of rechner) {
  snapshot[r.slug] = {
    kategorieSlug: r.kategorieSlug,
    titel: r.titel,
    icon: r.icon ?? '📊',
    beispiel: r.beispiel ?? '',
    beschreibung: r.beschreibung ?? '',
  };
}

// Die Ausnahmeliste darf nichts nennen, was es nicht gibt oder was gepostet wird.
const queue: string[] = JSON.parse(readFileSync('./lib/social/queue.json', 'utf8')).queue;
const unbekannt = OHNE_SOCIAL_POSTS.filter((s) => !snapshot[s]);
const inQueue = OHNE_SOCIAL_POSTS.filter((s) => queue.includes(s));
if (unbekannt.length > 0 || inQueue.length > 0) {
  if (unbekannt.length > 0) console.error(`FEHLER: OHNE_SOCIAL_POSTS nennt unbekannte Slugs: ${unbekannt.join(', ')}`);
  if (inQueue.length > 0) console.error(`FEHLER: OHNE_SOCIAL_POSTS nennt Slugs aus queue.json: ${inQueue.join(', ')}`);
  process.exit(1);
}

const payload = {
  version: 1,
  generatedFor: 'scripts/social-image-builder.py',
  ohneSocialPosts: OHNE_SOCIAL_POSTS,
  rechner: snapshot,
};

mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n');

console.log(`Snapshot (${Object.keys(snapshot).length} Rechner) → ${OUTPUT_PATH}`);
