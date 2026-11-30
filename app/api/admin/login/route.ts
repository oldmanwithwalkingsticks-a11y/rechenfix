import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  cookieOptionen,
  erzeugeSitzung,
  istKonfiguriert,
  pruefeKennwort,
} from '@/lib/admin-session';
import { redis } from '@/lib/redis';
import { PRAEFIX, clientAdresse, zaehlerSchluessel } from '@/lib/ratenbegrenzung';

/**
 * Anmeldung für den internen Admin-Bereich (Welle S1).
 *
 * Das Kennwort wird hier einmal entgegengenommen, serverseitig gegen
 * `ADMIN_STATS_PASSWORD` geprüft und danach verworfen. Zurück geht nur ein
 * `HttpOnly`-Cookie mit einem signierten Sitzungskennzeichen.
 *
 * Das eingegebene Kennwort wird NICHT protokolliert — weder bei Erfolg noch bei
 * Misserfolg. Sonst wäre es nur aus dem Sitzungsspeicher in die Server-Logs
 * umgezogen. Auch die Fehlversuchszählung speichert ausschließlich die Anzahl,
 * niemals die Eingabe.
 *
 * Ratenbegrenzung: Ein einzelnes Kennwort ohne Versuchsbegrenzung ist
 * durchprobierbar. Nach fünf Fehlversuchen je Adresse ist 15 Minuten Ruhe.
 *
 * Seit 30.11.2026 zählt der Schlüssel mit dem Prüfwert aus lib/ratenbegrenzung.ts
 * (HMAC-SHA256 über die IP-Adresse mit RATELIMIT_SALT), nicht mehr mit der IP-Adresse
 * im Klartext (so seit d978a62, 16.08.2026). Ohne RATELIMIT_SALT keine Anmeldung, wie
 * beim KI-Rechner.
 */

export const dynamic = 'force-dynamic';

const MAX_FEHLVERSUCHE = 5;
const SPERRE_SEKUNDEN = 15 * 60;

/** Zählt einen Fehlversuch und startet beim ersten die Ablaufuhr. */
async function merkeFehlversuch(schluessel: string): Promise<void> {
  try {
    const anzahl = await redis.incr(schluessel);
    if (anzahl === 1) await redis.expire(schluessel, SPERRE_SEKUNDEN);
  } catch {
    // Ist der Zähler nicht erreichbar, bleibt die Anmeldung möglich. Eine
    // ausgefallene Ratenbegrenzung darf den Betreiber nicht aussperren.
  }
}

export async function POST(req: Request) {
  if (!istKonfiguriert()) {
    return NextResponse.json({ error: 'nicht_konfiguriert' }, { status: 500 });
  }

  const salt = process.env.RATELIMIT_SALT;
  if (!salt) {
    return NextResponse.json({ error: 'nicht_konfiguriert' }, { status: 500 });
  }
  const schluessel = zaehlerSchluessel(PRAEFIX.adminLogin, clientAdresse(req), salt);
  try {
    const bisher = Number(await redis.get(schluessel)) || 0;
    if (bisher >= MAX_FEHLVERSUCHE) {
      return NextResponse.json(
        { error: 'zu_viele_versuche' },
        { status: 429, headers: { 'Retry-After': String(SPERRE_SEKUNDEN) } },
      );
    }
  } catch {
    // Zähler nicht erreichbar — siehe Kommentar in merkeFehlversuch.
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const passwort =
    typeof body === 'object' && body !== null && typeof (body as { passwort?: unknown }).passwort === 'string'
      ? (body as { passwort: string }).passwort
      : '';

  if (!(await pruefeKennwort(passwort))) {
    await merkeFehlversuch(schluessel);
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  // Erfolgreiche Anmeldung setzt den Zähler zurück.
  try {
    await redis.del(schluessel);
  } catch {
    /* nicht kritisch */
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, await erzeugeSitzung(), cookieOptionen());
  return res;
}
