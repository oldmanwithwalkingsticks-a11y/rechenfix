'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';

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

/**
 * W129: Klartext zu den sechs Grund-IDs aus components/ui/FeedbackButtons.tsx.
 * Einmal hier definiert -- kein zweites Mapping an anderer Stelle.
 */
const GRUND_LABEL: Record<string, string> = {
  falsch: 'Ergebnis wirkt falsch',
  anderes: 'Wollte etwas anderes berechnen',
  'feld-fehlt': 'Eingabefeld fehlt',
  unklar: 'Zu kompliziert oder unverstaendlich',
  'weg-fehlt': 'Rechenweg oder Erklaerung fehlt',
  defekt: 'Etwas hat nicht funktioniert',
};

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

type Tab = 'programm' | 'rechner' | 'alle' | 'feedback' | 'pdf' | 'ki' | 'social';

interface SocialPlattformStatus {
  platform: string;
  zustaendig: number;
  erledigt: number;
  runde: number;
  letzterRundenwechsel: string | null;
  naechsterSlug: string | null;
}

interface SocialStatus {
  queueLaenge: number;
  abgerufenAm: string;
  plattformen: SocialPlattformStatus[];
  /** W118 — von /api/social-status seit W52 geliefert, bis dahin ungenutzt.
   *  Unterscheidet „TikTok heute nicht am Zug" von „TikTok abgeschaltet". */
  tiktokTakttagHeute?: boolean;
  tiktokNaechsterTakttag?: string;
}

// W186: KI_LABELS vorher innerhalb der Komponente (ESLint react-hooks/exhaustive-deps: fehlende Abhängigkeit von useMemo).
const KI_LABELS: Record<string, string> = {
  'erklaerung': 'Fix erklärt',
  'ki-rechner': 'KI-Rechner',
  'was-waere-wenn': 'Was wäre wenn…?',
  'strom-spartipp': 'KI-Spartipp Strom',
  'schlaf-tipp': 'Schlaf-Tipp',
};

const AUTH_STORAGE_KEY = 'rf_admin_stats_token';

function getMonatKey(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getMonatLabel(key: string) {
  const [jahr, monat] = key.split('-');
  const monate = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  return `${monate[parseInt(monat) - 1]} ${jahr}`;
}

function aktuellerMonat() {
  return getMonatKey(Date.now());
}

function isImMonat(t: number, monatKey: string) {
  return getMonatKey(t) === monatKey;
}

export default function AffiliateStatsPage() {
  // S1 — Die Anmeldung liegt in einem HttpOnly-Cookie, das JavaScript nicht
  // lesen kann. Der Anmeldestand wird deshalb nicht im Client gehalten, sondern
  // vom Server erfragt: Antwortet /api/stats mit 401, ist niemand angemeldet.
  // `null` heisst "wird gerade geprueft".
  const [angemeldet, setAngemeldet] = useState<boolean | null>(null);
  const [passwortEingabe, setPasswortEingabe] = useState('');
  const [authFehler, setAuthFehler] = useState(false);
  const [anmeldeLaeuft, setAnmeldeLaeuft] = useState(false);
  const [gesperrt, setGesperrt] = useState(false);
  const [ladeStatus, setLadeStatus] = useState<'idle' | 'lade' | 'fehler' | 'ok'>('idle');

  const [alleClicks, setAlleClicks] = useState<ClickEntry[]>([]);
  const [alleFeedbacks, setAlleFeedbacks] = useState<FeedbackEntry[]>([]);
  const [allePdfs, setAllePdfs] = useState<PdfEntry[]>([]);
  const [alleKi, setAlleKi] = useState<KiEntry[]>([]);
  const [monat, setMonat] = useState(aktuellerMonat());
  const [tab, setTab] = useState<Tab>('programm');
  const [socialData, setSocialData] = useState<SocialStatus | null>(null);
  const [socialStatus, setSocialStatus] = useState<'idle' | 'lade' | 'fehler' | 'ok'>('idle');
  const [berichtStatus, setBerichtStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // Altbestand aufräumen: Vor S1 lag hier das Kennwort im Klartext. Wer die
  // Seite noch im selben Tab offen hatte, trägt den Wert sonst weiter mit sich.
  useEffect(() => {
    try { sessionStorage.removeItem(AUTH_STORAGE_KEY); } catch { /* ignore */ }
  }, []);

  const ladeStats = useCallback(async () => {
    setLadeStatus('lade');
    try {
      const res = await fetch('/api/stats', { cache: 'no-store' });
      if (res.status === 401) {
        setAngemeldet(false);
        setLadeStatus('idle');
        return;
      }
      if (!res.ok) {
        setLadeStatus('fehler');
        return;
      }
      const data = await res.json();
      setAlleClicks(Array.isArray(data.clicks) ? data.clicks : []);
      setAlleFeedbacks(Array.isArray(data.feedbacks) ? data.feedbacks : []);
      setAllePdfs(Array.isArray(data.pdfs) ? data.pdfs : []);
      setAlleKi(Array.isArray(data.ki) ? data.ki : []);
      setAngemeldet(true);
      setLadeStatus('ok');
    } catch {
      setLadeStatus('fehler');
    }
  }, []);

  // Beim ersten Laden einmal anfragen — das beantwortet zugleich, ob eine
  // gültige Sitzung besteht.
  useEffect(() => {
    ladeStats();
  }, [ladeStats]);

  const ladeSocial = useCallback(async () => {
    setSocialStatus('lade');
    try {
      const res = await fetch('/api/social-status', { cache: 'no-store' });
      if (!res.ok) {
        setSocialStatus('fehler');
        return;
      }
      setSocialData(await res.json());
      setSocialStatus('ok');
    } catch {
      setSocialStatus('fehler');
    }
  }, []);

  // Social-Status erst beim Aktivieren des Tabs laden. Das Sitzungscookie geht
  // automatisch mit; es muss nichts mitgegeben werden.
  useEffect(() => {
    if (tab === 'social' && angemeldet) ladeSocial();
  }, [tab, angemeldet, ladeSocial]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const pw = passwortEingabe.trim();
    if (!pw || anmeldeLaeuft) return;
    setAuthFehler(false);
    setAnmeldeLaeuft(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwort: pw }),
      });
      if (res.status === 429) {
        setAuthFehler(true);
        setGesperrt(true);
        return;
      }
      if (!res.ok) {
        setAuthFehler(true);
        return;
      }
      setPasswortEingabe('');
      setGesperrt(false);
      await ladeStats();
    } catch {
      setAuthFehler(true);
    } finally {
      setAnmeldeLaeuft(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch { /* ignore */ }
    setAngemeldet(false);
    setAlleClicks([]);
    setAlleFeedbacks([]);
    setAllePdfs([]);
    setAlleKi([]);
    setSocialData(null);
    setLadeStatus('idle');
  };

  // Verfügbare Monate ermitteln
  const verfuegbareMonate = useMemo(() => {
    const set = new Set<string>();
    for (const c of alleClicks) set.add(getMonatKey(c.t));
    for (const f of alleFeedbacks) set.add(getMonatKey(f.t));
    for (const k of alleKi) set.add(getMonatKey(k.t));
    if (set.size === 0) set.add(aktuellerMonat());
    return Array.from(set).sort().reverse();
  }, [alleClicks, alleFeedbacks, alleKi]);

  // Daten nach gewähltem Monat filtern
  const clicks = useMemo(() => alleClicks.filter(c => isImMonat(c.t, monat)), [alleClicks, monat]);
  const feedbacks = useMemo(() => alleFeedbacks.filter(f => isImMonat(f.t, monat)), [alleFeedbacks, monat]);
  const pdfs = useMemo(() => allePdfs.filter(p => isImMonat(p.t, monat)), [allePdfs, monat]);

  const kiEreignisse = useMemo(() => alleKi.filter(k => isImMonat(k.t, monat)), [alleKi, monat]);

  const nachKiFunktion = useMemo(() => {
    const map = new Map<string, { ok: number; fehler: number; letzter: number }>();
    for (const k of kiEreignisse) {
      const e = map.get(k.f) ?? { ok: 0, fehler: 0, letzter: 0 };
      if (k.s === 'ok') e.ok++; else e.fehler++;
      if (k.t > e.letzter) e.letzter = k.t;
      map.set(k.f, e);
    }
    return Array.from(map.entries())
      .map(([feature, d]) => ({ feature, label: KI_LABELS[feature] ?? feature, gesamt: d.ok + d.fehler, ...d }))
      .sort((a, b) => b.gesamt - a.gesamt);
  }, [kiEreignisse]);

  const nachKiRechner = useMemo(() => {
    const map = new Map<string, { count: number; letzter: number }>();
    for (const k of kiEreignisse) {
      if (!k.r) continue;
      const e = map.get(k.r);
      if (e) { e.count++; if (k.t > e.letzter) e.letzter = k.t; }
      else map.set(k.r, { count: 1, letzter: k.t });
    }
    return Array.from(map.entries())
      .map(([rechner, d]) => ({ rechner, ...d }))
      .sort((a, b) => b.count - a.count);
  }, [kiEreignisse]);

  const nachPdfRechner = useMemo(() => {
    const map = new Map<string, { count: number; letzter: number }>();
    for (const p of pdfs) {
      const e = map.get(p.r);
      if (e) { e.count++; if (p.t > e.letzter) e.letzter = p.t; }
      else map.set(p.r, { count: 1, letzter: p.t });
    }
    return Array.from(map.entries())
      .map(([rechner, d]) => ({ rechner, ...d }))
      .sort((a, b) => b.count - a.count);
  }, [pdfs]);

  const nachProgramm = useMemo(() => {
    const map = new Map<string, { count: number; letzter: number }>();
    for (const c of clicks) {
      const e = map.get(c.p);
      if (e) { e.count++; if (c.t > e.letzter) e.letzter = c.t; }
      else map.set(c.p, { count: 1, letzter: c.t });
    }
    return Array.from(map.entries()).map(([programm, d]) => ({ programm, ...d })).sort((a, b) => b.count - a.count);
  }, [clicks]);

  const nachRechner = useMemo(() => {
    const map = new Map<string, Map<string, { count: number; letzter: number }>>();
    for (const c of clicks) {
      if (!map.has(c.r)) map.set(c.r, new Map());
      const prog = map.get(c.r)!;
      const e = prog.get(c.p);
      if (e) { e.count++; if (c.t > e.letzter) e.letzter = c.t; }
      else prog.set(c.p, { count: 1, letzter: c.t });
    }
    const result: { rechner: string; programm: string; count: number; letzter: number }[] = [];
    map.forEach((progs, rechner) => progs.forEach((d, programm) => result.push({ rechner, programm, ...d })));
    return result.sort((a, b) => b.count - a.count);
  }, [clicks]);

  const alleKlicks = useMemo(() => [...clicks].sort((a, b) => b.t - a.t), [clicks]);

  // W129: In derselben Redis-Liste stehen jetzt Bewertungen (v 'ja'/'nein') und
  // Gruende (v 'grund'). Ohne diese Trennung zaehlte jeder Grund als weiteres Nein.
  const bewertungen = useMemo(
    () => feedbacks.filter(f => f.v === 'ja' || f.v === 'nein'),
    [feedbacks],
  );
  const gruende = useMemo(() => feedbacks.filter(f => f.v === 'grund'), [feedbacks]);

  const feedbackStats = useMemo(() => {
    const map = new Map<string, { ja: number; nein: number; letzter: number }>();
    for (const f of bewertungen) {
      const e = map.get(f.r) || { ja: 0, nein: 0, letzter: 0 };
      if (f.v === 'ja') e.ja++; else e.nein++;
      if (f.t > e.letzter) e.letzter = f.t;
      map.set(f.r, e);
    }
    return Array.from(map.entries())
      .map(([rechner, d]) => {
        const gesamt = d.ja + d.nein;
        return { rechner, ...d, gesamt, rate: gesamt > 0 ? (d.ja / gesamt) * 100 : 0 };
      })
      .sort((a, b) => b.gesamt - a.gesamt);
  }, [bewertungen]);

  const feedbackGesamt = useMemo(() => {
    const ja = bewertungen.filter(f => f.v === 'ja').length;
    return { ja, nein: bewertungen.length - ja, gesamt: bewertungen.length };
  }, [bewertungen]);

  /** W129: Gruende gesamt, absteigend, plus 'ohne Grund' als Differenz zu den Neins. */
  const gruendeGesamt = useMemo(() => {
    const map = new Map<string, number>();
    for (const g of gruende) {
      const id = typeof g.gr === 'string' ? g.gr : 'unbekannt';
      map.set(id, (map.get(id) || 0) + 1);
    }
    const zeilen = Array.from(map.entries())
      .map(([id, anzahl]) => ({ id, anzahl }))
      .sort((a, b) => b.anzahl - a.anzahl);
    const roh = feedbackGesamt.nein - gruende.length;
    // Negativ heisst: mehr Gruende als Neins im Monat -- etwa wenn das Nein im
    // Vormonat liegt. Dann 0 anzeigen und die Rohzahlen daneben, damit es auffaellt.
    return { zeilen, ohneGrund: Math.max(0, roh), rohDifferenz: roh };
  }, [gruende, feedbackGesamt]);

  /** W129: Gruende je Rechner, nur Rechner mit mindestens einem Grund. */
  const gruendeJeRechner = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const g of gruende) {
      const id = typeof g.gr === 'string' ? g.gr : 'unbekannt';
      const je = map.get(g.r) || new Map<string, number>();
      je.set(id, (je.get(id) || 0) + 1);
      map.set(g.r, je);
    }
    return Array.from(map.entries())
      .map(([rechner, je]) => ({
        rechner,
        eintraege: Array.from(je.entries())
          .map(([id, anzahl]) => ({ id, anzahl }))
          .sort((a, b) => b.anzahl - a.anzahl),
        gesamt: Array.from(je.values()).reduce((a, b) => a + b, 0),
      }))
      .sort((a, b) => b.gesamt - a.gesamt);
  }, [gruende]);

  /** W118 — reines Tagesdatum (YYYY-MM-DD) ohne Uhrzeit, für den
   *  TikTok-Takttag. fmtDate erwartet Millisekunden und hängt eine Uhrzeit an. */
  const fmtTag = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

  const fmtDate = (t: number) => {
    const d = new Date(t);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  };

  // CSV generieren für gewählten Monat
  const buildCsv = useCallback(() => {
    const lines: string[] = [];
    lines.push('Typ;Datum;Programm/Bewertung;Context/Rechner;Seite');

    for (const c of [...clicks].sort((a, b) => a.t - b.t)) {
      lines.push(`Affiliate-Klick;${fmtDate(c.t)};${c.p};${c.c || '-'};${c.r}`);
    }
    for (const f of [...bewertungen].sort((a, b) => a.t - b.t)) {
      lines.push(`Feedback;${fmtDate(f.t)};${f.v === 'ja' ? 'Daumen hoch' : 'Daumen runter'};${f.r};${f.r}`);
    }

    lines.push('');
    lines.push('--- ZUSAMMENFASSUNG ---');
    lines.push(`Monat;${getMonatLabel(monat)}`);
    lines.push(`Affiliate-Klicks gesamt;${clicks.length}`);
    lines.push(`Feedback gesamt;${feedbackGesamt.gesamt}`);
    lines.push(`Daumen hoch;${feedbackGesamt.ja}`);
    lines.push(`Daumen runter;${feedbackGesamt.nein}`);
    if (feedbackGesamt.gesamt > 0) {
      lines.push(`Zufriedenheitsrate;${((feedbackGesamt.ja / feedbackGesamt.gesamt) * 100).toFixed(0)}%`);
    }

    lines.push('');
    lines.push('--- AFFILIATE NACH PROGRAMM ---');
    lines.push('Programm;Klicks');
    for (const r of nachProgramm) lines.push(`${r.programm};${r.count}`);

    lines.push('');
    lines.push('--- FEEDBACK NACH RECHNER ---');
    lines.push('Rechner;Daumen hoch;Daumen runter;Gesamt;Zufriedenheit');
    for (const r of feedbackStats) lines.push(`${r.rechner};${r.ja};${r.nein};${r.gesamt};${r.rate.toFixed(0)}%`);

    lines.push('');
    lines.push('--- GRUENDE ---');
    lines.push('Grund;Anzahl');
    for (const g of gruendeGesamt.zeilen) {
      lines.push(`${GRUND_LABEL[g.id] || g.id};${g.anzahl}`);
    }
    lines.push(`ohne Grund;${gruendeGesamt.ohneGrund}`);

    lines.push('');
    lines.push('--- GRUENDE NACH RECHNER ---');
    lines.push('Rechner;Grund;Anzahl');
    for (const r of gruendeJeRechner) {
      for (const g of r.eintraege) {
        lines.push(`${r.rechner};${GRUND_LABEL[g.id] || g.id};${g.anzahl}`);
      }
    }

    lines.push('');
    lines.push('--- KI-NUTZUNG NACH FUNKTION ---');
    lines.push('Funktion;Aufrufe;davon Fehler');
    for (const k of nachKiFunktion) lines.push(`${k.label};${k.gesamt};${k.fehler}`);
    return lines.join('\n');
  }, [clicks, bewertungen, monat, feedbackGesamt, gruendeGesamt, gruendeJeRechner, nachProgramm, feedbackStats, nachKiFunktion]);

  const handleExport = () => {
    const blob = new Blob([buildCsv()], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rechenfix-bericht-${monat}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBerichtSenden = async () => {
    setBerichtStatus('sending');
    try {
      const res = await fetch('/api/monthly-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monat: getMonatLabel(monat), csv: buildCsv() }),
      });
      setBerichtStatus(res.ok ? 'sent' : 'error');
    } catch {
      setBerichtStatus('error');
    }
  };

  const handleLoeschen = async () => {
    if (!angemeldet) return;
    if (!confirm(`Alle Daten für ${getMonatLabel(monat)} unwiderruflich löschen?`)) return;
    try {
      const res = await fetch(`/api/stats?monat=${monat}`, { method: 'DELETE' });
      if (res.ok) {
        await ladeStats();
      }
    } catch { /* ignore */ }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'programm', label: 'Nach Programm' },
    { key: 'rechner', label: 'Nach Rechner' },
    { key: 'alle', label: 'Alle Klicks' },
    { key: 'feedback', label: 'Feedback' },
    { key: 'pdf', label: 'PDF-Downloads' },
    { key: 'ki', label: 'KI-Nutzung' },
    { key: 'social', label: 'Social' },
  ];

  // Solange der Server noch nicht geantwortet hat, ist unklar, ob eine Sitzung
  // besteht. In dieser Zeit weder Anmeldemaske noch Daten zeigen.
  if (angemeldet === null) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <p className="text-sm text-gray-600 dark:text-gray-400">Anmeldung wird geprüft …</p>
      </div>
    );
  }

  // Login-Screen
  if (!angemeldet) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Admin-Login</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Passwort erforderlich für Zugriff auf die Affiliate- &amp; Feedback-Statistiken.
        </p>
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            value={passwortEingabe}
            onChange={e => setPasswortEingabe(e.target.value)}
            placeholder="Passwort"
            autoFocus
            className="w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400 min-h-[48px]"
          />
          {authFehler && (
            <p className="text-sm text-red-700 dark:text-red-300">
              {gesperrt
                ? 'Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen.'
                : 'Passwort falsch. Bitte erneut versuchen.'}
            </p>
          )}
          <button
            type="submit"
            disabled={!passwortEingabe || anmeldeLaeuft}
            className="w-full px-4 py-3 text-sm font-medium rounded-xl bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[48px]"
          >
            {anmeldeLaeuft ? 'Wird geprüft …' : 'Anmelden'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between mb-2 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          Affiliate- &amp; Feedback-Statistiken
        </h1>
        <button
          onClick={handleLogout}
          className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 underline"
        >
          Abmelden
        </button>
      </div>

      <p className="text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-lg px-3 py-2 mb-6">
        Monatliche Auswertung. Daten werden serverseitig in Upstash Redis gespeichert und sind geräteübergreifend verfügbar.
      </p>

      {ladeStatus === 'lade' && (
        <div className="text-sm text-gray-600 dark:text-gray-400 mb-6">Daten werden geladen …</div>
      )}
      {ladeStatus === 'fehler' && (
        <div className="text-sm text-red-700 dark:text-red-300 mb-6">
          Fehler beim Laden der Daten.
          <button onClick={() => ladeStats()} className="ml-2 underline">
            Erneut versuchen
          </button>
        </div>
      )}

      {/* Monatsauswahl */}
      <div className="flex items-center gap-3 mb-6">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Monat:</label>
        <select
          value={monat}
          onChange={e => { setMonat(e.target.value); setBerichtStatus('idle'); }}
          className="px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-400"
        >
          {verfuegbareMonate.map(m => (
            <option key={m} value={m}>
              {getMonatLabel(m)}{m === aktuellerMonat() ? ' (aktuell)' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Übersicht */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Affiliate-Klicks</p>
          <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">{clicks.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Programme</p>
          <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">{nachProgramm.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Feedback</p>
          <p className="text-3xl font-bold text-green-700 dark:text-green-400">{feedbackGesamt.gesamt}</p>
          <p className="text-xs text-gray-600 dark:text-gray-400">👍 {feedbackGesamt.ja} / 👎 {feedbackGesamt.nein}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Zufriedenheit</p>
          <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">
            {feedbackGesamt.gesamt > 0 ? `${((feedbackGesamt.ja / feedbackGesamt.gesamt) * 100).toFixed(0)}%` : '—'}
          </p>
        </div>
      </div>

      {/* Aktionen */}
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={handleExport}
          disabled={clicks.length === 0 && feedbacks.length === 0}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          CSV exportieren
        </button>
        <button
          onClick={handleBerichtSenden}
          disabled={berichtStatus === 'sending' || berichtStatus === 'sent' || (clicks.length === 0 && feedbacks.length === 0)}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {berichtStatus === 'sending' ? 'Wird gesendet...' : berichtStatus === 'sent' ? 'Gesendet ✓' : berichtStatus === 'error' ? 'Fehler — erneut senden' : 'Bericht per E-Mail senden'}
        </button>
        <button
          onClick={handleLoeschen}
          disabled={clicks.length === 0 && feedbacks.length === 0}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Monat löschen
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              tab === t.key
                ? 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Social-Status — eigener Block, unabhängig von Klick-/Feedback-Daten */}
      {tab === 'social' && (
        <div className="space-y-4">
          {socialStatus === 'lade' && (
            <div className="text-center py-12 text-gray-600 dark:text-gray-400">Lade Social-Status…</div>
          )}
          {socialStatus === 'fehler' && (
            <div className="text-center py-12 text-red-700 dark:text-red-300">Social-Status konnte nicht geladen werden.</div>
          )}
          {socialStatus === 'ok' && socialData && (
            <>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Queue-Länge: <strong>{socialData.queueLaenge}</strong> · abgerufen {fmtDate(new Date(socialData.abgerufenAm).getTime())}
              </div>
              {socialData.plattformen.map((p) => (
                <div key={p.platform} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 capitalize mb-3">{p.platform}</h3>
                  {p.zustaendig === 0 ? (
                    p.platform === 'tiktok' && socialData.tiktokTakttagHeute === false ? (
                      <>
                        <p className="text-gray-700 dark:text-gray-300">Heute kein Takttag</p>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                          TikTok postet jeden zweiten Tag.
                          {socialData.tiktokNaechsterTakttag
                            ? ` Nächster Post am ${fmtTag(socialData.tiktokNaechsterTakttag)}.`
                            : ''}
                        </p>
                      </>
                    ) : (
                      <p className="text-gray-600 dark:text-gray-400">inaktiv</p>
                    )
                  ) : (
                    <>
                      <div className="text-2xl font-extrabold text-gray-900 dark:text-gray-50 mb-2">Runde {p.runde}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        <strong>{p.erledigt}</strong> von <strong>{p.zustaendig}</strong> erledigt
                      </div>
                      <div className="h-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-3">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                          style={{ width: `${Math.round((p.erledigt / p.zustaendig) * 100)}%` }}
                        />
                      </div>
                      <div className="text-sm text-gray-700 dark:text-gray-300">
                        Nächster Rechner:{' '}
                        {p.naechsterSlug ? (
                          <span className="font-mono text-xs">{p.naechsterSlug}</span>
                        ) : (
                          <span className="text-gray-600 dark:text-gray-400">Runde abgeschlossen — der nächste Lauf startet die neue Runde</span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Letzter Rundenwechsel:{' '}
                        {p.letzterRundenwechsel ? fmtDate(new Date(p.letzterRundenwechsel).getTime()) : 'noch keiner'}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Tab Content */}
      {tab !== 'social' && (clicks.length === 0 && feedbacks.length === 0 ? (
        <div className="text-center py-12 text-gray-600 dark:text-gray-400">
          Keine Daten für {getMonatLabel(monat)} vorhanden.
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          {tab === 'programm' && (
            clicks.length === 0 ? (
              <div className="text-center py-12 text-gray-600 dark:text-gray-400">Keine Affiliate-Klicks in diesem Monat.</div>
            ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Programm</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Klicks</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Letzter Klick</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {nachProgramm.map(r => (
                  <tr key={r.programm} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{r.programm}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{r.count}</td>
                    <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{fmtDate(r.letzter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            )
          )}

          {tab === 'rechner' && (
            clicks.length === 0 ? (
              <div className="text-center py-12 text-gray-600 dark:text-gray-400">Keine Affiliate-Klicks in diesem Monat.</div>
            ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Rechner</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Programm</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Klicks</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Letzter Klick</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {nachRechner.map((r, i) => (
                  <tr key={`${r.rechner}-${r.programm}-${i}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200 font-mono text-xs">{r.rechner}</td>
                    <td className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">{r.programm}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{r.count}</td>
                    <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{fmtDate(r.letzter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            )
          )}

          {tab === 'alle' && (
            clicks.length === 0 ? (
              <div className="text-center py-12 text-gray-600 dark:text-gray-400">Keine Affiliate-Klicks in diesem Monat.</div>
            ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Datum/Uhrzeit</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Programm</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Context</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Seite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {alleKlicks.map((c, i) => (
                  <tr key={`${c.t}-${i}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">{fmtDate(c.t)}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{c.p}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{c.c || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400 font-mono text-xs">{c.r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            )
          )}

          {tab === 'feedback' && (
            feedbacks.length === 0 ? (
              <div className="text-center py-12 text-gray-600 dark:text-gray-400">Keine Feedback-Daten in diesem Monat.</div>
            ) : (
              <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Rechner</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">👍</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">👎</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Gesamt</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Zufriedenheit</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Letztes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {feedbackStats.map(r => (
                    <tr key={r.rechner} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 text-gray-800 dark:text-gray-200 font-mono text-xs">{r.rechner}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-green-700 dark:text-green-400">{r.ja}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-red-700 dark:text-red-300">{r.nein}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{r.gesamt}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          r.rate >= 80 ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400'
                            : r.rate >= 50 ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'
                            : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300'
                        }`}>
                          {r.rate.toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{fmtDate(r.letzter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-gray-200 dark:border-gray-700 mt-2">
                <p className="px-4 py-3 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide bg-gray-50 dark:bg-gray-700/30">Gruende gesamt</p>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                      <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">Grund</th>
                      <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300 text-right">Anzahl</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {gruendeGesamt.zeilen.map(g => (
                      <tr key={`gr-${g.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="px-4 py-2 text-gray-800 dark:text-gray-200">{GRUND_LABEL[g.id] || g.id}</td>
                        <td className="px-4 py-2 text-right tabular-nums text-gray-600 dark:text-gray-400">{g.anzahl}</td>
                      </tr>
                    ))}
                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-400 italic">
                        ohne Grund
                        {gruendeGesamt.rohDifferenz < 0 && (
                          <span className="ml-2 not-italic text-xs text-red-700 dark:text-red-300">
                            (Neins {feedbackGesamt.nein}, Gruende {gruendeGesamt.zeilen.reduce((a, b) => a + b.anzahl, 0)} — pruefen)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-gray-600 dark:text-gray-400">{gruendeGesamt.ohneGrund}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {gruendeJeRechner.length > 0 && (
                <div className="border-t border-gray-200 dark:border-gray-700 mt-2">
                  <p className="px-4 py-3 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide bg-gray-50 dark:bg-gray-700/30">Gruende je Rechner</p>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                        <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">Rechner</th>
                        <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">Gruende</th>
                        <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300 text-right">Gesamt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                      {gruendeJeRechner.map(r => (
                        <tr key={`grr-${r.rechner}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                          <td className="px-4 py-2 text-gray-800 dark:text-gray-200 font-mono text-xs">{r.rechner}</td>
                          <td className="px-4 py-2 text-gray-600 dark:text-gray-400 text-xs">
                            {r.eintraege.map(g => `${GRUND_LABEL[g.id] || g.id} ${g.anzahl}`).join(' · ')}
                          </td>
                          <td className="px-4 py-2 text-right tabular-nums text-gray-600 dark:text-gray-400">{r.gesamt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-gray-200 dark:border-gray-700 mt-2">
                <p className="px-4 py-3 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide bg-gray-50 dark:bg-gray-700/30">Einzelne Feedbacks</p>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                      <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">Datum/Uhrzeit</th>
                      <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">Bewertung</th>
                      <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">Rechner</th>
                      <th className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">Eing. · Sek. · Geraet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {[...bewertungen].sort((a, b) => b.t - a.t).map((f, i) => (
                      <tr key={`fb-${f.t}-${i}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400 whitespace-nowrap">{fmtDate(f.t)}</td>
                        <td className="px-4 py-2">{f.v === 'ja' ? <span className="text-green-700 dark:text-green-400">👍 Ja</span> : <span className="text-red-700 dark:text-red-300">👎 Nein</span>}</td>
                        <td className="px-4 py-2 text-gray-800 dark:text-gray-200 font-mono text-xs">{f.r}</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400 text-xs whitespace-nowrap tabular-nums">
                          {`${f.e ?? '—'} · ${f.s ?? '—'} · ${f.g ?? '—'}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )
          )}

          {tab === 'pdf' && (
            pdfs.length === 0 ? (
              <div className="text-center py-12 text-gray-600 dark:text-gray-400">Keine PDF-Downloads in diesem Monat.</div>
            ) : (
            <>
              <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                Gesamt: <strong>{pdfs.length}</strong> PDF-Downloads · <strong>{nachPdfRechner.length}</strong> verschiedene Rechner
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Rechner</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">PDF-Downloads</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Letzter Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {nachPdfRechner.map((r, i) => (
                    <tr key={`${r.rechner}-${i}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 text-gray-800 dark:text-gray-200 font-mono text-xs">{r.rechner}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{r.count}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{fmtDate(r.letzter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
            )
          )}

          {tab === 'ki' && (
            kiEreignisse.length === 0 ? (
              <div className="text-center py-12 text-gray-600 dark:text-gray-400">Keine KI-Nutzung in diesem Monat.</div>
            ) : (
            <>
              <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                Gesamt: <strong>{kiEreignisse.length}</strong> Aufrufe · <strong>{nachKiFunktion.length}</strong> Funktionen · Fehlerquote: <strong>{((kiEreignisse.filter(k => k.s === 'fehler').length / kiEreignisse.length) * 100).toFixed(1)}&nbsp;%</strong>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Funktion</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Aufrufe</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">davon Fehler</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Letzter Aufruf</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {nachKiFunktion.map((k, i) => (
                    <tr key={`${k.feature}-${i}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{k.label}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{k.gesamt}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{k.fehler}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{fmtDate(k.letzter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-3 mt-8">Nach Rechner</h3>
              {nachKiRechner.length === 0 ? (
                <div className="text-sm text-gray-600 dark:text-gray-400">Keine Aufrufe mit Rechnerbezug — der KI-Rechner gehört zu keinem einzelnen Rechner.</div>
              ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">Rechner</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Aufrufe</th>
                    <th className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 text-right">Letzter Aufruf</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {nachKiRechner.map((r, i) => (
                    <tr key={`${r.rechner}-${i}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 text-gray-800 dark:text-gray-200 font-mono text-xs">{r.rechner}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-400">{r.count}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{fmtDate(r.letzter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </>
            )
          )}
        </div>
      ))}
    </div>
  );
}
