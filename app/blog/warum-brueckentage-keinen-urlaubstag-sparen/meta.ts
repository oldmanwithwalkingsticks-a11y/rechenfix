import type { BlogArtikel } from '@/lib/blog';

/**
 * Metadaten Artikel 22 (Brückentage). Liegt im selben Ordner wie page.mdx
 * (driftfrei). Gelesen von lib/blog.ts (Registry) und von page.mdx selbst.
 */
export const artikel: Omit<BlogArtikel, 'slug'> = {
  nummer: 22,
  titel: 'Warum Brückentage keinen einzigen Urlaubstag sparen',
  beschreibung:
    'Ein Brückentag bringt einen freien Tag, nicht vier. Was in den beworbenen Blöcken steckt, warum 2027 mit vier Feiertagen am Wochenende das schlechteste mögliche Jahr ist, was das je Bundesland bedeutet und warum Deutschland nichts nachholt.',
  datum: '2026-11-30',
  rechnerSlug: 'arbeitstage-rechner',
  rechnerPfad: '/arbeit/arbeitstage-rechner',
};
