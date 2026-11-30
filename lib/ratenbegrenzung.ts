import { createHmac } from 'node:crypto';

/**
 * Ratenbegrenzung und Fehlversuchszählung (seit 30.11.2026; Paul Sicher Z10, M6/M11).
 *
 * Prüfwert: HMAC-SHA256 über die IP-Adresse mit dem Geheimnis aus RATELIMIT_SALT,
 * hexadezimal, auf 32 Zeichen gekürzt. Das ist Pseudonymisierung, keine Anonymisierung:
 * Der Personenbezug bleibt nach Art. 4 Nr. 5 DSGVO bestehen, weil wir das Geheimnis halten.
 * Ohne Geheimnis wäre der Wert wirkungslos — der IPv4-Raum ist durchrechenbar. Deshalb
 * gibt es ohne RATELIMIT_SALT keinen Prüfwert, und die Endpunkte weisen die Anfrage ab
 * (so hält es der KI-Rechner seit jeher). Die IP-Adresse selbst steht in keinem Schlüssel
 * und keinem Wert.
 *
 * Zähler in Redis (Upstash, Frankfurt am Main), alle mit Ablaufzeit:
 *   rechenfix:kirl:<prüfwert>                KI-Rechner                 20 je Stunde,  3600 s
 *   rechenfix:exrl:<prüfwert>                KI-Erklärungen             20 je Stunde,  3600 s
 *   rechenfix:exrl:ki:<prüfwert>             davon __ki_rechner__        6 je Stunde,  3600 s
 *   rechenfix:fbrl:<prüfwert>                Feedback                    5 je Stunde,  3600 s
 *   rechenfix:admin-login-fehler:<prüfwert>  Admin-Anmeldung, Fehlversuche   5,          900 s
 *
 * Dieses Modul greift nicht auf Redis zu: Schlüssel lassen sich ohne Datenbank bilden und
 * prüfen. `zaehle` bekommt den Client übergeben.
 */

export const PRAEFIX = {
  kiRechner: 'rechenfix:kirl:',
  erklaerung: 'rechenfix:exrl:',
  erklaerungKiRechner: 'rechenfix:exrl:ki:',
  feedback: 'rechenfix:fbrl:',
  adminLogin: 'rechenfix:admin-login-fehler:',
} as const;

/** HMAC-SHA256(adresse, salt), hex, die ersten 32 Zeichen. */
export function pruefwert(adresse: string, salt: string): string {
  return createHmac('sha256', salt).update(adresse).digest('hex').slice(0, 32);
}

/** Redis-Schlüssel eines Zählers: Präfix plus Prüfwert, nie die Adresse selbst. */
export function zaehlerSchluessel(praefix: string, adresse: string, salt: string): string {
  return praefix + pruefwert(adresse, salt);
}

/** Erste Adresse aus x-forwarded-for, sonst x-real-ip, sonst 'unknown'. */
export function clientAdresse(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || req.headers.get('x-real-ip')
    || 'unknown';
}

interface Zaehlerspeicher {
  incr(schluessel: string): Promise<number>;
  expire(schluessel: string, sekunden: number): Promise<unknown>;
}

/**
 * Zählt eine Anfrage. true, solange die Grenze nicht überschritten ist. Die Ablaufuhr
 * startet mit der ersten Anfrage. Ist der Speicher nicht erreichbar, wirft die Funktion;
 * der Aufrufer weist die Anfrage dann ab.
 */
export async function zaehle(
  speicher: Zaehlerspeicher,
  schluessel: string,
  grenze: number,
  sekunden: number,
): Promise<boolean> {
  const n = await speicher.incr(schluessel);
  if (n === 1) await speicher.expire(schluessel, sekunden);
  return n <= grenze;
}

/** Länge eines Werts als JSON in Bytes (UTF-8). */
export function jsonBytes(wert: unknown): number {
  return Buffer.byteLength(JSON.stringify(wert) ?? '', 'utf8');
}

/**
 * Liest den Anfragekörper höchstens bis `maxBytes`. Zu groß ist er, wenn Content-Length
 * mehr ankündigt oder tatsächlich mehr Bytes ankommen; dann wird nicht weitergelesen.
 */
export async function liesBegrenzt(
  req: Request,
  maxBytes: number,
): Promise<{ text: string } | { zuGross: true }> {
  const angekuendigt = Number(req.headers.get('content-length'));
  if (Number.isFinite(angekuendigt) && angekuendigt > maxBytes) return { zuGross: true };
  if (!req.body) return { text: '' };
  const leser = req.body.getReader();
  const teile: Uint8Array[] = [];
  let gelesen = 0;
  for (;;) {
    const { done, value } = await leser.read();
    if (done) break;
    gelesen += value.byteLength;
    if (gelesen > maxBytes) {
      await leser.cancel().catch(() => {});
      return { zuGross: true };
    }
    teile.push(value);
  }
  return { text: Buffer.concat(teile).toString('utf8') };
}
