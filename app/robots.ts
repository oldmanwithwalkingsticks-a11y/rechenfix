import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Kein Disallow für /ki-rechner (Welle 22): Googlebot muss die Seite
      // crawlen dürfen, um das noindex-Meta (index:false, follow:true) zu lesen
      // und zu respektieren. Ein Disallow hätte das Crawlen — und damit das
      // Lesen des noindex — verhindert. Die Seite bleibt via noindex aus dem
      // Index, reicht aber Link-Equity an die echten Rechner weiter.
      //
      // Gesperrt sind nur die Vorabdaten von Next.js: Für jeden sichtbaren Link
      // lädt der Router die Daten der Zielseite vorab, unter der Adresse der
      // Seite mit `?_rsc=<Prüfwert>`. Der Googlebot holt sie beim Rendern mit.
      // Crawling-Statistik der Search Console, abgelesen am 17.12.2026 (letzte
      // 90 Tage): 5.720 Abrufe, davon 44 % solche Adressen und 8 % HTML; Zweck
      // zu 100 % „Aktualisieren“, kein Abruf zur „Erkennung“; 127 Seiten hatte
      // Google nie abgerufen, darunter alle Blogartikel. Für die Darstellung der
      // aufgerufenen Seite braucht Google die Vorabdaten nicht, ihre eigenen
      // Daten stehen im HTML; aus demselben Grund verwerfen die Messskripte sie
      // (scripts/messung-seitenbreite.mjs). Besucher sind nicht betroffen,
      // robots.txt gilt nur für Crawler. Prüfung: scripts/verify-robots.ts
      // (läuft mit verify:alle) — keine Seite der Sitemap gesperrt, Vorabdaten
      // gesperrt. Nachmessen: Termin crawl-rsc-nachmessung in lib/termine.ts.
      disallow: ['/*?_rsc=', '/*&_rsc='],
    },
    sitemap: 'https://www.rechenfix.de/sitemap.xml',
  };
}
