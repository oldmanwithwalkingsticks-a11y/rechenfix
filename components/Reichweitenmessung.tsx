'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { meldeSeitenaufruf, messadresse } from '@/lib/reichweite';

// Next.js setzt den Wert beim Build ein; dafür muss der Name hier ausgeschrieben stehen.
const ADRESSE = messadresse(process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG);

/**
 * Zählt Seitenaufrufe beim Laden und bei jedem Seitenwechsel im Browser. Was gemeldet wird und
 * warum nicht mehr, steht in lib/reichweite.ts.
 */
export default function Reichweitenmessung() {
  const pfad = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !pfad) return;
    meldeSeitenaufruf(pfad, ADRESSE);
  }, [pfad]);

  return null;
}
