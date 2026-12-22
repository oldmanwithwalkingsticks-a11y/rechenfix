/**
 * Zählung der Seitenaufrufe ohne Zugriff auf das Endgerät (Welle 225).
 *
 * ANLASS: BGH, Urteil vom 17.12.2026, I ZR 5/26, Rn. 79 f. und 101. § 25 TDDDG schützt jede
 * Information auf dem Endgerät, ob mit oder ohne Personenbezug; berechtigte Interessen nach der
 * DSGVO ersetzen die Einwilligung nicht. Das Skript von Vercel (Paket @vercel/analytics 2.0.1,
 * ausgeliefertes Skript 0.1.3) las bei jedem Aufruf den Eintrag `__va_attribution` im lokalen
 * Speicher, `document.referrer`, `navigator.webdriver` und `navigator.userAgent`. Gemessen am
 * 22.12.2026 am live ausgelieferten Skript.
 *
 * WAS DIESE DATEI STATTDESSEN TUT: Sie meldet je Seitenaufruf allein die Adresse der Seite,
 * zusammengesetzt aus der festen Domain und dem Pfad, den der Router von Next.js kennt. Ohne
 * Suchparameter, ohne die Seite davor, ohne Eigenschaften des Geräts, ohne Speicher und Cookies.
 *
 * WAS VERCEL SELBST ERGÄNZT: Der Besucher-Tageswert entsteht aus der eingehenden Anfrage, Automaten
 * filtert Vercel über die Browserkennung in den Kopfzeilen (vercel.com/docs/analytics, Abschnitte
 * „How visitors are determined“ und „Bots“). Beides braucht kein Skript auf dem Endgerät.
 *
 * NICHT ERWEITERN: Jede weitere Angabe vom Gerät (Referrer, Fenstergröße, Sprache, Speicher) macht
 * die Abschnitte 6 und 7 der Datenschutzerklärung falsch. `scripts/verify-reichweitenmessung.ts`
 * lässt die Meldung gegen Attrappen laufen und ist rot, sobald sie etwas davon anfasst.
 */

const BASIS = 'https://www.rechenfix.de';

/** Fester Eingang der Reichweitenmessung bei Vercel; gilt für jede Auslieferung. */
export const MESSADRESSE_FEST = '/_vercel/insights/view';

/**
 * Vercel legt je Projekt einen eigenen Pfad an und gibt ihn beim Build als JSON mit
 * („Resilient Intake“, vercel.com/docs/analytics/privacy-policy). Fehlt er oder ist er
 * unlesbar, gilt der feste Eingang.
 */
export function messadresse(konfiguration: string | undefined): string {
  if (!konfiguration) return MESSADRESSE_FEST;
  try {
    const pfad: unknown = JSON.parse(konfiguration)?.analytics?.viewEndpoint;
    // Nur ein Pfad auf der eigenen Domain, nie eine fremde Adresse.
    if (typeof pfad !== 'string' || !/^\/?[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*$/.test(pfad)) return MESSADRESSE_FEST;
    return pfad.startsWith('/') ? pfad : `/${pfad}`;
  } catch {
    return MESSADRESSE_FEST;
  }
}

/** Meldet einen Seitenaufruf. Fehler bleiben still: Die Seite funktioniert auch ohne Zählung. */
export function meldeSeitenaufruf(pfad: string, adresse: string): void {
  fetch(adresse, {
    method: 'POST',
    keepalive: true,
    // Ohne Cookies und ohne Referer-Kopfzeile: Sonst ginge die volle Adresse samt Suchparametern mit.
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ o: BASIS + pfad }),
  }).catch(() => {});
}
