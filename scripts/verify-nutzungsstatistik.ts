/**
 * verify-nutzungsstatistik.ts — /api/track speichert genau das, was Abschnitt 8a der
 * Datenschutzerklärung nennt, und die Meldungen lesen nichts aus dem Endgerät aus.
 *
 * ANLASS (22.12.2026): Seit Welle 129 (02.09.2026) speicherte der Feedback-Knopf zusätzlich die
 * Zahl der Eingaben, die Sekunden auf der Seite, die Geräteklasse aus der Fensterbreite und den
 * gewählten Grund. Abschnitt 8a nannte bis Welle 226 nichts davon.
 *
 * GEPRÜFT:
 *   (1) Der Endpunkt läuft gegen eine Attrappe der Datenbank: Je Ereignisart werden genau die
 *       Felder der Tabelle FELDER gespeichert, auch wenn die Anfrage mehr mitschickt.
 *   (2) Zu jedem gespeicherten Feld steht die Angabe im passenden Punkt von Abschnitt 8a.
 *   (3) Jede Stelle, die an /api/track meldet, schickt nur bekannte Felder; FeedbackButtons nennt
 *       keine Schnittstelle, die Gerät oder Browser ausliest.
 *   (4) Die Obergrenze der Listen und die Begründung zu § 25 TDDDG stehen richtig im Text.
 *
 * Ein neues Feld ist hier rot, bis Tabelle und Datenschutzerklärung nachgezogen sind.
 *
 * Aufruf: npx tsx scripts/verify-nutzungsstatistik.ts   (läuft mit npm run verify:alle)
 */
import { readFileSync, readdirSync } from 'node:fs';

type Wert = string | number | boolean;
const faelle: { name: string; ist: Wert; soll: Wert }[] = [];
const fall = (name: string, ist: Wert, soll: Wert) => faelle.push({ name, ist, soll });

const lies = (pfad: string) => readFileSync(pfad, 'utf8');
const ohneKommentare = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Je Ereignisart: Anfrage, Überschrift des Punkts in 8a, gespeichertes Feld → Angabe im Text. */
const FELDER: Record<string, { anfrage: object; punkt: string; felder: Record<string, string> }> = {
  click: {
    anfrage: { programId: 'check24', context: 'strom', rechner: '/wohnen/stromkosten-rechner' },
    punkt: 'Affiliate-Klicks:',
    felder: { p: 'Programm-ID', r: 'Rechner-Seitenpfad', t: 'Zeitstempel', c: 'der Kontext der angeklickten Fläche' },
  },
  feedback: {
    anfrage: { feedback: 'nein', rechner: '/finanzen/kreditrechner', eingaben: 3, sekunden: 41 },
    punkt: 'Rechner-Feedback:',
    felder: {
      v: 'die Bewertung (ja/nein)',
      r: 'den Pfad des Rechners',
      e: 'wie oft Sie vorher im Rechner etwas eingegeben oder geändert haben',
      s: 'wie viele Sekunden seit dem Aufruf der Seite vergangen sind',
      t: 'den Zeitstempel',
    },
  },
  'feedback-grund': {
    anfrage: { grund: 'unklar', rechner: '/finanzen/kreditrechner' },
    punkt: 'Rechner-Feedback:',
    felder: { v: 'einen von sechs vorgegebenen Gründen', gr: 'den gewählten Grund', r: 'den Pfad des Rechners', t: 'den Zeitstempel' },
  },
  pdf: {
    anfrage: { rechner: 'Kreditrechner' },
    punkt: 'PDF-Downloads:',
    felder: { r: 'die Bezeichnung des Rechners', t: 'den Zeitstempel' },
  },
  ki: {
    anfrage: { feature: 'erklaerung', rechner: 'Kreditrechner', status: 'ok' },
    punkt: 'Nutzung der KI-Funktionen:',
    felder: { f: 'die Bezeichnung der Funktion', r: 'die Bezeichnung des Rechners', s: 'ob die Anfrage erfolgreich war', t: 'den Zeitstempel' },
  },
};
/** Was eine Meldung höchstens enthalten darf (Feldnamen der Anfrage). */
const ANFRAGE_FELDER = new Set(['type', ...Object.values(FELDER).flatMap((f) => Object.keys(f.anfrage))]);

const sortiert = (namen: Iterable<string>) => Array.from(namen).sort().join(' ');

async function main() {
  // ── Text ──────────────────────────────────────────────────────────────────
  const seite = ohneKommentare(lies('app/datenschutz/page.tsx'));
  const abschnitt = seite.slice(seite.indexOf('<Section nr="8a"'), seite.indexOf('<Section nr="9"'));
  const klartext = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&bdquo;/g, '„').replace(/&ldquo;/g, '“').replace(/\s+/g, ' ');
  const punkte = (abschnitt.match(/<li>[\s\S]*?<\/li>/g) ?? []).map((p) => klartext(p).trim());
  const text = klartext(abschnitt);
  fall('Abschnitt 8a gefunden, Zahl der Punkte', punkte.length, 5);

  // ── Endpunkt gegen eine Attrappe der Datenbank ────────────────────────────
  // Der Client von Upstash spricht HTTP; statt ins Netz gehen seine Befehle hierher.
  process.env.KV_REST_API_URL = 'https://attrappe.invalid';
  process.env.KV_REST_API_TOKEN = 'attrappe';
  const gespeichert: Record<string, unknown>[] = [];
  const andereBefehle: string[] = [];
  const befehl = ([name, , wert]: string[]) => {
    if (name.toLowerCase() === 'lpush') gespeichert.push(JSON.parse(wert));
    else if (name.toLowerCase() !== 'ltrim') andereBefehle.push(name);
    return { result: 1 };
  };
  globalThis.fetch = (async (_adresse: unknown, optionen: RequestInit) => {
    const inhalt = JSON.parse(String(optionen.body)) as string[] | string[][];
    return Response.json(Array.isArray(inhalt[0]) ? (inhalt as string[][]).map(befehl) : befehl(inhalt as string[]));
  }) as typeof fetch;
  const { POST } = await import('../app/api/track/route');

  const mehr = { geraet: 'mobil', breite: 390, userAgent: 'Probe', ip: '192.0.2.1' };
  for (const [art, soll] of Object.entries(FELDER)) {
    gespeichert.length = 0;
    const antwort = await POST(new Request('https://attrappe.invalid/api/track', {
      method: 'POST', body: JSON.stringify({ type: art, ...soll.anfrage, ...mehr }),
    }));
    fall(`${art}: Antwort`, antwort.status, 200);
    fall(`${art}: Zahl der Einträge`, gespeichert.length, 1);
    fall(`${art}: gespeicherte Felder`, sortiert(Object.keys(gespeichert[0] ?? {})), sortiert(Object.keys(soll.felder)));
    const punkt = punkte.find((p) => p.startsWith(soll.punkt)) ?? '';
    for (const [feld, angabe] of Object.entries(soll.felder)) {
      fall(`${art}: Feld ${feld} steht in 8a („${angabe}“)`, punkt.includes(angabe), true);
    }
  }

  fall('keine anderen Befehle an die Datenbank', andereBefehle.join(' '), '');

  // ── Absender ──────────────────────────────────────────────────────────────
  const quellen = ['app', 'components', 'lib'].flatMap((ordner) =>
    readdirSync(ordner, { recursive: true, encoding: 'utf8' })
      .filter((d) => /\.tsx?$/.test(d)).map((d) => `${ordner}/${d.replace(/\\/g, '/')}`));
  const absender = quellen.filter((d) => /fetch\('\/api\/track'/.test(lies(d)));
  let meldungen = 0;
  for (const datei of absender) {
    const inhalt = ohneKommentare(lies(datei));
    const aufrufe = inhalt.split("fetch('/api/track'").slice(1);
    for (const aufruf of aufrufe) {
      meldungen++;
      const koerper = aufruf.match(/JSON\.stringify\(\{([\s\S]*?)\}\)/)?.[1] ?? '?';
      const namen = Array.from(koerper.matchAll(/(?:^|,)\s*([A-Za-z]+)\s*(?=[:,]|$)/g), (m) => m[1]);
      fall(`${datei}: unbekannte Felder`, namen.filter((n) => !ANFRAGE_FELDER.has(n)).join(' ') || (namen.includes('type') ? '' : 'nicht lesbar'), '');
    }
  }
  fall('Absender gefunden (mindestens 10 Meldungen)', meldungen >= 10, true);
  const VERBOTEN = /localStorage|sessionStorage|indexedDB|cookie|referrer|navigator|userAgent|matchMedia|\bscreen\b|innerWidth|innerHeight|clientWidth|devicePixelRatio/gi;
  fall('FeedbackButtons: Schnittstellen zum Endgerät', (ohneKommentare(lies('components/ui/FeedbackButtons.tsx')).match(VERBOTEN) ?? []).join(' '), '');

  // ── Obergrenze und Begründung ─────────────────────────────────────────────
  const grenzen = Array.from(lies('app/api/track/route.ts').matchAll(/const MAX_\w+ = (\d+);/g), (m) => m[1]);
  fall('Obergrenzen der vier Listen', grenzen.join(' '), '20000 20000 20000 20000');
  fall('8a nennt die Obergrenze', text.includes('auf jeweils 20.000 Einträge begrenzt'), true);
  fall('8a ohne die alte Begründung', /Da keine personenbezogenen Daten verarbeitet werden/.test(text), false);
  fall('8a mit der Begründung zu § 25', text.includes('weder Informationen auf Ihrem Endgerät speichern noch dort gespeicherte Informationen auslesen'), true);

  const rot = faelle.filter((f) => f.ist !== f.soll);
  for (const f of rot) console.error(`✗ ${f.name}\n    Soll: ${f.soll}\n    Ist:  ${f.ist}`);
  if (rot.length > 0) {
    console.error(`verify-nutzungsstatistik: ${rot.length} von ${faelle.length} Fällen rot`);
    process.exit(1);
  }
  console.log(`verify-nutzungsstatistik: ${faelle.length}/${faelle.length} Fälle grün`);
}

main().catch((e) => { console.error(e); process.exit(1); });
