import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { redis } from '@/lib/redis';
import {
  PRAEFIX,
  clientAdresse,
  jsonBytes,
  liesBegrenzt,
  zaehle,
  zaehlerSchluessel,
} from '@/lib/ratenbegrenzung';

// Feste Liste der Typen, die die eigenen Formulare schicken: die Beschriftungen aus
// TYPEN in app/feedback/FeedbackClient.tsx und 'Rechner verbessern' aus
// components/ui/FeedbackButtons.tsx. Wer dort eine Beschriftung ändert, ändert sie hier.
const FEEDBACK_TYPEN: readonly string[] = [
  'Rechner-Wunsch',
  'Fehler melden',
  'Bewertung',
  'Rechner verbessern',
  'KI-Feedback',
];

// Grenzen (Paul Z10, seit 30.11.2026): Prüfung vor dem Zählen und vor dem Versand.
const MAX_ANFRAGE_BYTES = 8 * 1024;
const MAX_FELDER_BYTES = 4 * 1024; // felder zusammen als JSON
const MAX_EMAIL_ZEICHEN = 254;

// Ratenbegrenzung in Redis je Internetanschluss (Prüfwert aus lib/ratenbegrenzung.ts,
// nie die IP-Adresse): 5 Meldungen je Stunde, darüber 429 ohne Versand.
const GRENZE_STUNDE = 5;
const FENSTER_SEKUNDEN = 3600;

export async function POST(request: NextRequest) {
  const roh = await liesBegrenzt(request, MAX_ANFRAGE_BYTES);
  if ('zuGross' in roh) {
    return NextResponse.json({ error: 'Anfrage zu groß (höchstens 8 KB).' }, { status: 413 });
  }

  let body: { typ?: unknown; felder?: unknown; email?: unknown };
  try {
    const geparst: unknown = JSON.parse(roh.text);
    if (!geparst || typeof geparst !== 'object' || Array.isArray(geparst)) throw new Error('kein Objekt');
    body = geparst as typeof body;
  } catch {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 });
  }

  const { typ, felder, email } = body;

  if (!typ || !felder) {
    return NextResponse.json({ error: 'typ und felder sind erforderlich' }, { status: 400 });
  }
  if (typeof typ !== 'string' || !FEEDBACK_TYPEN.includes(typ)) {
    return NextResponse.json({ error: 'Unbekannter Feedback-Typ' }, { status: 400 });
  }
  if (typeof felder !== 'object' || Array.isArray(felder)) {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 });
  }
  if (jsonBytes(felder) > MAX_FELDER_BYTES) {
    return NextResponse.json({ error: 'Rückmeldung zu lang (höchstens 4 KB).' }, { status: 413 });
  }
  if (email != null && (typeof email !== 'string' || email.length > MAX_EMAIL_ZEICHEN)) {
    return NextResponse.json({ error: 'Ungültige E-Mail-Adresse' }, { status: 400 });
  }

  // Ohne Salt kein Prüfwert — wie beim KI-Rechner wird die Anfrage abgewiesen.
  const salt = process.env.RATELIMIT_SALT;
  if (!salt) {
    return NextResponse.json({ error: 'Ratenbegrenzung nicht konfiguriert.' }, { status: 500 });
  }
  try {
    const erlaubt = await zaehle(
      redis,
      zaehlerSchluessel(PRAEFIX.feedback, clientAdresse(request), salt),
      GRENZE_STUNDE,
      FENSTER_SEKUNDEN,
    );
    if (!erlaubt) {
      return NextResponse.json(
        { error: 'Zu viele Rückmeldungen. Bitte versuchen Sie es in einer Stunde erneut.' },
        { status: 429 },
      );
    }
  } catch (err) {
    // Wie beim KI-Rechner: Ohne erreichbaren Zähler kein Versand.
    console.error('Ratenbegrenzung nicht erreichbar:', err);
    return NextResponse.json({ error: 'Feedback derzeit nicht verfügbar' }, { status: 503 });
  }

  const timestamp = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' });
  const userAgent = request.headers.get('user-agent') || 'Unbekannt';

  const felderText = Object.entries(felder as Record<string, unknown>)
    .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    .join('\n');

  const textBody = [
    `Feedback-Typ: ${typ}`,
    `Zeitpunkt: ${timestamp}`,
    email ? `E-Mail: ${email}` : null,
    '',
    '--- Felder ---',
    felderText,
    '',
    '--- Meta ---',
    `User-Agent: ${userAgent}`,
  ]
    .filter(line => line !== null)
    .join('\n');

  const apiKey = process.env.RESEND_API_KEY;

  if (apiKey) {
    try {
      const resend = new Resend(apiKey);
      await resend.emails.send({
        from: 'Rechenfix Feedback <feedback@rechenfix.de>',
        to: 'info@rechenfix.de',
        subject: `[Rechenfix Feedback] Typ: ${typ}`,
        text: textBody,
      });
    } catch (err) {
      console.log('[Feedback] Resend-Fehler, Fallback auf Log:', err);
      console.log('[Feedback]', textBody);
    }
  } else {
    console.log('[Feedback] Kein RESEND_API_KEY, Fallback auf Log:');
    console.log('[Feedback]', textBody);
  }

  return NextResponse.json({ success: true });
}
