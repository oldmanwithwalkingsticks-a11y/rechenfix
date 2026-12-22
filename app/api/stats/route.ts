import { NextResponse } from 'next/server';
import { redis, KEYS } from '@/lib/redis';
import { istAdminAngemeldet } from '@/lib/admin-session';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

interface ClickEntry {
  p: string;
  c: string;
  r: string;
  t: number;
}

interface FeedbackEntry {
  v: 'ja' | 'nein' | 'grund';
  r: string;
  t: number;
  /** W129: Eingabe-Ereignisse im Rechnerbereich vor dem Klick. */
  e?: number;
  /** W129: Sekunden zwischen Seitenaufbau und Klick. */
  s?: number;
  /** Geraeteklasse, nur in Eintraegen bis Welle 226 (22.12.2026). */
  g?: 'mobil' | 'tablet' | 'desktop';
  /** W129: gewaehlter Grund, nur bei v === 'grund'. */
  gr?: string;
}

interface PdfEntry {
  r: string;
  t: number;
}

interface KiEntry {
  f: string;
  r: string;
  s: 'ok' | 'fehler';
  t: number;
}

// Upstash/Redis LPUSH+LRANGE liefert Einträge je nach Client bereits als
// deserialisierte Objekte oder als JSON-Strings — wir akzeptieren beides.
function parseEntry<T>(raw: unknown): T | null {
  if (raw && typeof raw === 'object') return raw as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  return null;
}

export async function GET() {
  if (!(await istAdminAngemeldet())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const [clicksRaw, feedbacksRaw, pdfsRaw, kiRaw] = await Promise.all([
      redis.lrange(KEYS.clicks, 0, -1),
      redis.lrange(KEYS.feedbacks, 0, -1),
      redis.lrange(KEYS.pdfs, 0, -1),
      redis.lrange(KEYS.ki, 0, -1),
    ]);

    const clicks = (clicksRaw as unknown[])
      .map(r => parseEntry<ClickEntry>(r))
      .filter((c): c is ClickEntry => !!c);

    const feedbacks = (feedbacksRaw as unknown[])
      .map(r => parseEntry<FeedbackEntry>(r))
      .filter((f): f is FeedbackEntry => !!f);

    const pdfs = (pdfsRaw as unknown[])
      .map(r => parseEntry<PdfEntry>(r))
      .filter((p): p is PdfEntry => !!p);

    const ki = (kiRaw as unknown[])
      .map(r => parseEntry<KiEntry>(r))
      .filter((k): k is KiEntry => !!k);

    return NextResponse.json({ clicks, feedbacks, pdfs, ki });
  } catch {
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

// DELETE: löscht alle Einträge eines bestimmten Monats (YYYY-MM)
export async function DELETE(req: Request) {
  if (!(await istAdminAngemeldet())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const monat = searchParams.get('monat');
  if (!monat || !/^\d{4}-\d{2}$/.test(monat)) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  try {
    const [clicksRaw, feedbacksRaw, pdfsRaw, kiRaw] = await Promise.all([
      redis.lrange(KEYS.clicks, 0, -1),
      redis.lrange(KEYS.feedbacks, 0, -1),
      redis.lrange(KEYS.pdfs, 0, -1),
      redis.lrange(KEYS.ki, 0, -1),
    ]);

    const imMonat = (t: number) => {
      const d = new Date(t);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return key === monat;
    };

    const keepClicks = (clicksRaw as unknown[])
      .map(r => parseEntry<ClickEntry>(r))
      .filter((c): c is ClickEntry => !!c && !imMonat(c.t));
    const keepFeedbacks = (feedbacksRaw as unknown[])
      .map(r => parseEntry<FeedbackEntry>(r))
      .filter((f): f is FeedbackEntry => !!f && !imMonat(f.t));
    const keepPdfs = (pdfsRaw as unknown[])
      .map(r => parseEntry<PdfEntry>(r))
      .filter((p): p is PdfEntry => !!p && !imMonat(p.t));
    const keepKi = (kiRaw as unknown[])
      .map(r => parseEntry<KiEntry>(r))
      .filter((k): k is KiEntry => !!k && !imMonat(k.t));

    // Neu schreiben: alte Liste löschen, dann RPUSH in Originalreihenfolge
    // (LRANGE 0..-1 liefert neueste zuerst; für LPUSH-History wieder umdrehen)
    await redis.del(KEYS.clicks);
    if (keepClicks.length > 0) {
      await redis.rpush(KEYS.clicks, ...keepClicks.map(c => JSON.stringify(c)));
    }
    await redis.del(KEYS.feedbacks);
    if (keepFeedbacks.length > 0) {
      await redis.rpush(KEYS.feedbacks, ...keepFeedbacks.map(f => JSON.stringify(f)));
    }
    await redis.del(KEYS.pdfs);
    if (keepPdfs.length > 0) {
      await redis.rpush(KEYS.pdfs, ...keepPdfs.map(p => JSON.stringify(p)));
    }
    await redis.del(KEYS.ki);
    if (keepKi.length > 0) {
      await redis.rpush(KEYS.ki, ...keepKi.map(k => JSON.stringify(k)));
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
