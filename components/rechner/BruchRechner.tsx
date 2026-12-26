'use client';

import { useState, useMemo, useId } from 'react';
import {
  berechneBrueche,
  kuerzeBruch,
  dezimalTextZuBruch,
  ganzzahlText,
  vergleicheBrueche,
  gemischtZuBruch,
  zuGemischt,
  kuerzen,
  dezimalAnzeige,
  prozentAnzeige,
  rechenwegBrueche,
  rechenwegKuerzen,
  rechenwegDezimalZuBruch,
  rechenwegBruchZuDezimal,
  rechenwegVergleich,
  bruecheDazwischen,
  rechenwegDazwischen,
  mediantText,
  zerlegeBruchEingabe,
  DAZWISCHEN_MAX,
  type Operation,
  type Bruch,
  type BruchRechenErgebnis,
  type KuerzenErgebnis,
  type GemischteZahl,
  type VergleichErgebnis,
  type OperandQuelle,
  type RechenwegSchritt,
  type DezimalAnzeige,
  type ProzentAnzeige,
  type DazwischenErgebnis,
} from '@/lib/berechnungen/bruchrechnung';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisAktionen from '@/components/ui/ErgebnisAktionen';
import AiExplain from '@/components/rechner/AiExplain';
import CrossLink from '@/components/ui/CrossLink';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';

type Tab = 'rechnen' | 'kuerzen' | 'dezimal' | 'vergleichen' | 'dazwischen';

/** Null als BigInt — Zähler, Nenner und ganze Teile sind seit W154 BigInt. */
const NULL = BigInt(0);

// Lange Ziffernfolgen brechen um (W154): min-w-0 und max-w-full lassen die Anzeige schrumpfen,
// break-all trennt die Ziffern. Ohne das sprengt ein 34-stelliger Zähler das Layout bei 412 px.
function BruchAnzeige({ zaehler, nenner, className = '' }: { zaehler: bigint; nenner: bigint; className?: string }) {
  return (
    <span className={`inline-flex flex-col items-center mx-1 min-w-0 max-w-full ${className}`}>
      <span className="text-center px-1 leading-tight break-all">{String(zaehler)}</span>
      <span className="w-full border-t-2 border-current" />
      <span className="text-center px-1 leading-tight break-all">{String(nenner)}</span>
    </span>
  );
}

function GemischtAnzeige({ ganz, zaehler, nenner, className = '' }: { ganz: bigint; zaehler: bigint; nenner: bigint; className?: string }) {
  if (zaehler === NULL) {
    return <span className={`min-w-0 break-all ${className}`}>{String(ganz)}</span>;
  }
  return (
    <span className={`inline-flex items-center min-w-0 max-w-full ${className}`}>
      <span className="mr-0.5 min-w-0 break-all">{String(ganz)}</span>
      <BruchAnzeige zaehler={zaehler < NULL ? -zaehler : zaehler} nenner={nenner} />
    </span>
  );
}

/**
 * Ganzzahl aus einem Bruchfeld (W150): Kommazahlen und ungültige Eingaben ergeben null, statt
 * stumm zu runden. Seit W154 liest ganzzahlText() den Text direkt als BigInt, ohne den Umweg
 * über eine Gleitkommazahl.
 */
const ganzzahl = ganzzahlText;

const HINWEIS_GANZZAHL = 'Zähler, Nenner und ganze Zahl bitte als ganze Zahlen eingeben.';
const HINWEIS_ZN = 'Zähler und Nenner bitte als ganze Zahlen eingeben.';

/**
 * Rechenweg Schritt für Schritt (W152). Nummerierung und Klassen wie der Inhaltsbaustein
 * „beispielrechnung“ im ContentBlockRenderer, damit Rechner und Beispiel gleich aussehen.
 */
function Rechenweg({ schritte }: { schritte: RechenwegSchritt[] }) {
  if (schritte.length === 0) return null;
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Rechenweg</p>
      </div>
      <ol className="px-4 py-3 space-y-3">
        {schritte.map((s, i) => (
          <li key={i} className="flex gap-3 items-start">
            <span className="shrink-0 w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-500/20 text-primary-700 dark:text-primary-300 text-xs font-bold flex items-center justify-center mt-0.5">
              {i + 1}
            </span>
            <div className="min-w-0">
              <span className="block text-gray-700 dark:text-gray-300">{s.titel}</span>
              <span className="block font-mono text-xs text-gray-600 dark:text-gray-400 mt-0.5 [overflow-wrap:anywhere]">{s.rechnung}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Hinweis({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
    >
      {text}
    </div>
  );
}

// Feedback 2026-11-25-01: Die ganze Zahl einer gemischten Zahl hat einen eigenen Modus, ein- und ausgeschaltet unter dem
// Bruch. Vorher stand das Feld immer links daneben, ohne sichtbare Beschriftung und mit „0“ als Platzhalter.
type OperandModus = 'bruch' | 'gemischt' | 'dezimal';

type OperandOk = { ok: true; bruch: Bruch; text: string; quelle: OperandQuelle };
type Operand = OperandOk | { ok: false; fehler: string };

/** Ergebnis eines Tabs: entweder ein sichtbarer Hinweis oder die Werte (W150, nie stumm leer). */
type Pruefung<T> = { ok: false; fehler: string } | ({ ok: true } & T);

// `ganzzahl('')` ist 0; ein leeres Feld für Zähler oder Nenner ist aber keine Angabe (26.12.2026: „[leer]/3 + 2/5 = 2/5“).
const HINWEIS_LEER = 'Bitte Zähler und Nenner eingeben.';
const leer = (...felder: string[]) => felder.some(feld => feld.trim() === '');

/** Liest eine Seite der Rechnung — als Bruch (auch gemischt) oder als Dezimalzahl (W150). */
function leseOperand(
  name: string, modus: OperandModus, dezimal: string, z: string, n: string, g: string,
): Operand {
  if (modus === 'dezimal') {
    const r = dezimalTextZuBruch(dezimal);
    if (!r) {
      return { ok: false, fehler: `${name}: bitte eine Dezimalzahl eingeben, zum Beispiel 0,75.` };
    }
    const text = dezimal.trim();
    return { ok: true, bruch: r.bruch, text, quelle: { art: 'dezimal', text, roh: r.roh, bruch: r.bruch } };
  }
  if (leer(z, n)) return { ok: false, fehler: `${name}: ${HINWEIS_LEER}` };
  const zaehler = ganzzahl(z);
  const nenner = ganzzahl(n);
  const ganz = ganzzahl(g); // leeres Feld = 0
  if (zaehler === null || nenner === null || ganz === null) {
    const hinweis = modus === 'gemischt' ? HINWEIS_GANZZAHL : HINWEIS_ZN;
    return { ok: false, fehler: `${name}: ${hinweis} Für Kommazahlen auf „Dezimalzahl“ umschalten.` };
  }
  if (nenner === NULL) return { ok: false, fehler: `${name}: Der Nenner darf nicht 0 sein.` };
  const bruch: Bruch = ganz !== NULL ? gemischtZuBruch(ganz, zaehler, nenner) : { zaehler, nenner };
  const quelle: OperandQuelle = ganz !== NULL
    ? { art: 'gemischt', ganz, zaehler, nenner, bruch }
    : { art: 'bruch', bruch };
  return { ok: true, bruch, text: ganz !== NULL ? `${ganz} ${zaehler}/${nenner}` : `${zaehler}/${nenner}`, quelle };
}

function OperandEingabe({
  nr, modus, setModus, dezimal, setDezimal, zaehler, setZaehler, nenner, setNenner, ganz, setGanz,
}: {
  nr: 1 | 2;
  modus: OperandModus; setModus: (m: OperandModus) => void;
  dezimal: string; setDezimal: (v: string) => void;
  zaehler: string; setZaehler: (v: string) => void;
  nenner: string; setNenner: (v: string) => void;
  ganz: string; setGanz: (v: string) => void;
}) {
  const gemischt = modus === 'gemischt';
  return (
    <div className="flex flex-col items-center gap-2">
      <RadioToggleGroup
        name={`bruch-modus-${nr}`}
        legend={`Zahl ${nr} eingeben als`}
        srOnlyLegend
        options={[
          { value: 'bruch', label: 'Bruch' },
          { value: 'dezimal', label: 'Dezimalzahl' },
        ]}
        value={modus === 'dezimal' ? 'dezimal' : 'bruch'}
        onChange={(v) => setModus(v as OperandModus)}
      />
      {modus === 'dezimal' ? (
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5">Zahl {nr} (Dezimalzahl)</p>
          <div className="w-32">
            <NummerEingabe aria-label={`Zahl ${nr} als Dezimalzahl`} value={dezimal} onChange={setDezimal} placeholder="0,75" />
          </div>
        </div>
      ) : (
        modus === 'gemischt'
          ? <BruchEingabe zaehler={zaehler} setZaehler={setZaehler} nenner={nenner} setNenner={setNenner} ganz={ganz} setGanz={setGanz} label={`Zahl ${nr} (gemischte Zahl)`} />
          : <BruchEingabe zaehler={zaehler} setZaehler={setZaehler} nenner={nenner} setNenner={setNenner} label={`Bruch ${nr}`} />
      )}
      {/* Feste Höhe auch ohne Knopf, damit die Rechenzeichen in allen Modi gleich stehen */}
      <div className="h-8 flex items-center">
        {modus !== 'dezimal' && (
          <button
            type="button"
            aria-pressed={gemischt}
            onClick={() => setModus(gemischt ? 'bruch' : 'gemischt')}
            className="text-xs font-medium text-primary-700 dark:text-primary-300 underline underline-offset-2 px-2 py-1.5 rounded-md hover:bg-primary-50 dark:hover:bg-primary-500/10"
          >
            {gemischt ? '−\u00a0ohne ganze Zahl' : '+\u00a0ganze Zahl davor'}
          </button>
        )}
      </div>
    </div>
  );
}

function BruchEingabe({
  zaehler, setZaehler, nenner, setNenner, ganz, setGanz, label,
}: {
  zaehler: string; setZaehler: (v: string) => void;
  nenner: string; setNenner: (v: string) => void;
  ganz?: string; setGanz?: (v: string) => void;
  label: string;
}) {
  // Feedback 2026-11-25-01: „3/4“ im Zählerfeld (getippt oder eingefügt) verteilt sich auf Zähler und Nenner, der
  // Cursor springt ins Nennerfeld; im Feld für die ganze Zahl geht es mit Leerzeichen weiter
  // („2 3/4“). Vorher verwarf das Feld den Schrägstrich stumm.
  const basisId = useId();
  const id = { ganz: `${basisId}-ganz`, zaehler: `${basisId}-zaehler`, nenner: `${basisId}-nenner` };
  const mitGanz = ganz !== undefined && setGanz !== undefined;
  const sonderEingabe = (feld: 'ganz' | 'zaehler') => (wert: string) => {
    const t = zerlegeBruchEingabe(wert, mitGanz);
    if (!t) return;
    if (setGanz && (t.ganz !== undefined || feld === 'ganz')) setGanz(t.ganz ?? '');
    setZaehler(t.zaehler);
    if (t.nenner !== undefined) setNenner(t.nenner);
    requestAnimationFrame(() => {
      const el = document.getElementById(id[t.weiter]) as HTMLInputElement | null;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };
  return (
    <div>
      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5">{label}</p>
      <div className="flex items-center gap-2">
        {mitGanz && (
          <div className="flex flex-col items-center gap-1">
            <div className="w-14">
              <NummerEingabe id={id.ganz} aria-label={`${label}, ganze Zahl`} value={ganz} onChange={setGanz} placeholder="2" beiSonderEingabe={sonderEingabe('ganz')} />
            </div>
            <span className="text-xs text-gray-600 dark:text-gray-400">Ganze</span>
          </div>
        )}
        <div className="flex flex-col items-center gap-0.5">
          <div className="w-16">
            <NummerEingabe id={id.zaehler} aria-label={`${label}, Zähler`} value={zaehler} onChange={setZaehler} placeholder="1" beiSonderEingabe={sonderEingabe('zaehler')} />
          </div>
          <div className="w-16 border-t-2 border-gray-400 dark:border-gray-500" />
          <div className="w-16">
            <NummerEingabe id={id.nenner} aria-label={`${label}, Nenner`} value={nenner} onChange={setNenner} placeholder="2" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Feedback 2026-11-25-01: kurze Anleitung über den Eingabefeldern (Nutzerfeedback 25.11.2026). Bis dahin erklärte
 * nur das Aussehen der Felder, wohin Zähler und Nenner gehören. „In einem Zug“ nur mit Computertastatur: Die
 * Zahlentastatur am Handy (inputMode="decimal") hat keinen Schrägstrich und keine Leertaste (Karola, Hinweis C1, 27.11.2026).
 */
function EingabeHinweis({ gemischt = false }: { gemischt?: boolean }) {
  return (
    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
      Zähler ins obere Feld, Nenner ins untere – für 3/4 also 3 oben und 4 unten. Mit einer Computertastatur können Sie 3/4 auch in einem Zug ins obere Feld tippen.
      {gemischt && ' Für eine gemischte Zahl wie 2\u00a03/4 unter dem Bruch auf „+\u00a0ganze Zahl davor“ tippen.'}
    </p>
  );
}

const tabOptionen: { key: Tab; label: string }[] = [
  { key: 'rechnen', label: 'Brüche rechnen' },
  { key: 'kuerzen', label: 'Kürzen' },
  { key: 'dezimal', label: 'Dezimal ↔ Bruch' },
  { key: 'vergleichen', label: 'Vergleichen' },
  // W190: Nutzerfeedback 20.10.2026 („welche Zahlen liegen zwischen einem Neuntel und einem Elftel“)
  { key: 'dazwischen', label: 'Brüche dazwischen' },
];

const operationen: Operation[] = ['+', '-', '×', '÷'];

export default function BruchRechner() {
  const [tab, setTab] = useState<Tab>('rechnen');

  // Tab 1: Rechnen
  const [z1, setZ1] = useState('1');
  const [n1, setN1] = useState('3');
  const [g1, setG1] = useState('');
  const [op, setOp] = useState<Operation>('+');
  const [z2, setZ2] = useState('2');
  const [n2, setN2] = useState('5');
  const [g2, setG2] = useState('');
  const [modus1, setModus1] = useState<OperandModus>('bruch');
  const [modus2, setModus2] = useState<OperandModus>('bruch');
  const [d1, setD1] = useState('0,75');
  const [d2, setD2] = useState('0,5');

  // Tab 2: Kürzen
  const [kz, setKz] = useState('12');
  const [kn, setKn] = useState('18');

  // Tab 3: Dezimal
  const [dezMode, setDezMode] = useState<'zuBruch' | 'zuDezimal'>('zuBruch');
  const [dezWert, setDezWert] = useState('0,75');
  const [dz, setDz] = useState('3');
  const [dn, setDn] = useState('4');

  // Tab 4: Vergleichen
  const [vz1, setVz1] = useState('2');
  const [vn1, setVn1] = useState('3');
  const [vz2, setVz2] = useState('3');
  const [vn2, setVn2] = useState('4');

  // Tab 5: Brüche dazwischen (W190)
  const [wz1, setWz1] = useState('1');
  const [wn1, setWn1] = useState('3');
  const [wz2, setWz2] = useState('1');
  const [wn2, setWn2] = useState('2');
  const [wAnzahl, setWAnzahl] = useState('3');

  // Ergebnis Tab 1
  const rechnung = useMemo<Pruefung<{ o1: OperandOk; o2: OperandOk; ergebnis: BruchRechenErgebnis }>>(() => {
    // Feedback 2026-11-25-01: Die ganze Zahl zählt nur, wenn ihr Feld eingeblendet ist („+ ganze Zahl davor“)
    const o1 = leseOperand(modus1 === 'bruch' ? 'Bruch 1' : 'Zahl 1', modus1, d1, z1, n1, modus1 === 'gemischt' ? g1 : '');
    const o2 = leseOperand(modus2 === 'bruch' ? 'Bruch 2' : 'Zahl 2', modus2, d2, z2, n2, modus2 === 'gemischt' ? g2 : '');
    if (!o1.ok) return { ok: false, fehler: o1.fehler };
    if (!o2.ok) return { ok: false, fehler: o2.fehler };
    if (op === '÷' && o2.bruch.zaehler === NULL) return { ok: false, fehler: 'Durch 0 kann man nicht teilen.' };
    const ergebnis = berechneBrueche(o1.bruch, op, o2.bruch);
    if (!ergebnis) return { ok: false, fehler: 'Diese Aufgabe lässt sich nicht berechnen.' };
    return { ok: true, o1, o2, ergebnis };
  }, [modus1, d1, z1, n1, g1, op, modus2, d2, z2, n2, g2]);
  const rechenErgebnis = rechnung.ok ? rechnung.ergebnis : null;
  // Dezimalanzeige mit „=“ nur bei exaktem Wert, sonst „≈“ (W153)
  const anzeige1 = rechenErgebnis ? dezimalAnzeige(rechenErgebnis.ergebnis) : null;
  const rechenweg1 = useMemo(
    () => (rechnung.ok ? rechenwegBrueche(rechnung.o1.quelle, op, rechnung.o2.quelle, rechnung.ergebnis) : []),
    [rechnung, op],
  );

  // Ergebnis Tab 2
  const kuerzen2 = useMemo<Pruefung<{ e: KuerzenErgebnis }>>(() => {
    if (leer(kz, kn)) return { ok: false, fehler: HINWEIS_LEER };
    const z = ganzzahl(kz);
    const n = ganzzahl(kn);
    if (z === null || n === null) return { ok: false, fehler: HINWEIS_ZN };
    if (n === NULL) return { ok: false, fehler: 'Der Nenner darf nicht 0 sein.' };
    const e = kuerzeBruch({ zaehler: z, nenner: n });
    return e ? { ok: true, e } : { ok: false, fehler: 'Dieser Bruch lässt sich nicht kürzen.' };
  }, [kz, kn]);
  const kuerzenErgebnis = kuerzen2.ok ? kuerzen2.e : null;

  // Ergebnis Tab 3
  const dezimal3 = useMemo<Pruefung<{ e: { bruch: Bruch; anzeige: DezimalAnzeige | null; prozent: ProzentAnzeige | null; gemischt: GemischteZahl | null; weg: RechenwegSchritt[] } }>>(() => {
    if (dezMode === 'zuBruch') {
      // Exakt aus den Ziffern (W150) statt über die Gleitkommazahl
      const r = dezimalTextZuBruch(dezWert);
      if (!r) return { ok: false, fehler: 'Bitte eine Dezimalzahl eingeben, zum Beispiel 0,75.' };
      return { ok: true, e: { bruch: r.bruch, anzeige: null, prozent: null, gemischt: zuGemischt(r.bruch), weg: rechenwegDezimalZuBruch(dezWert, r) } };
    } else {
      if (leer(dz, dn)) return { ok: false, fehler: HINWEIS_LEER };
      const z = ganzzahl(dz);
      const n = ganzzahl(dn);
      if (z === null || n === null) return { ok: false, fehler: HINWEIS_ZN };
      if (n === NULL) return { ok: false, fehler: 'Der Nenner darf nicht 0 sein.' };
      const b = kuerzen({ zaehler: z, nenner: n });
      const anzeige = dezimalAnzeige(b);
      // Prozent aus demselben gerundeten Wert wie die Dezimalzahl (W205)
      const prozent = prozentAnzeige(b);
      if (anzeige === null || prozent === null) return { ok: false, fehler: 'Dieser Bruch lässt sich nicht umrechnen.' };
      return { ok: true, e: { bruch: b, anzeige, prozent, gemischt: zuGemischt(b), weg: rechenwegBruchZuDezimal({ zaehler: z, nenner: n }, b) } };
    }
  }, [dezMode, dezWert, dz, dn]);
  const dezimalErgebnis = dezimal3.ok ? dezimal3.e : null;

  // Ergebnis Tab 4
  const vergleich4 = useMemo<Pruefung<{ e: VergleichErgebnis; b1: Bruch; b2: Bruch }>>(() => {
    if (leer(vz1, vn1, vz2, vn2)) return { ok: false, fehler: HINWEIS_LEER };
    const z1v = ganzzahl(vz1);
    const n1v = ganzzahl(vn1);
    const z2v = ganzzahl(vz2);
    const n2v = ganzzahl(vn2);
    if (z1v === null || n1v === null || z2v === null || n2v === null) return { ok: false, fehler: HINWEIS_ZN };
    if (n1v === NULL || n2v === NULL) return { ok: false, fehler: 'Der Nenner darf nicht 0 sein.' };
    const e = vergleicheBrueche({ zaehler: z1v, nenner: n1v }, { zaehler: z2v, nenner: n2v });
    return e ? { ok: true, e, b1: { zaehler: z1v, nenner: n1v }, b2: { zaehler: z2v, nenner: n2v } } : { ok: false, fehler: 'Diese Brüche lassen sich nicht vergleichen.' };
  }, [vz1, vn1, vz2, vn2]);
  const vergleichErgebnis = vergleich4.ok ? vergleich4.e : null;

  // Ergebnis Tab 5
  const dazwischen5 = useMemo<Pruefung<{ e: DazwischenErgebnis }>>(() => {
    if (leer(wz1, wn1, wz2, wn2)) return { ok: false, fehler: HINWEIS_LEER };
    const z1w = ganzzahl(wz1);
    const n1w = ganzzahl(wn1);
    const z2w = ganzzahl(wz2);
    const n2w = ganzzahl(wn2);
    const anzahl = ganzzahl(wAnzahl);
    if (z1w === null || n1w === null || z2w === null || n2w === null) return { ok: false, fehler: HINWEIS_ZN };
    if (n1w === NULL || n2w === NULL) return { ok: false, fehler: 'Der Nenner darf nicht 0 sein.' };
    if (anzahl === null || anzahl < BigInt(1) || anzahl > BigInt(DAZWISCHEN_MAX)) {
      return { ok: false, fehler: `Anzahl bitte als ganze Zahl von 1 bis ${DAZWISCHEN_MAX} eingeben.` };
    }
    const b1: Bruch = { zaehler: z1w, nenner: n1w };
    const b2: Bruch = { zaehler: z2w, nenner: n2w };
    if (vergleicheBrueche(b1, b2)?.zeichen === '=') {
      return { ok: false, fehler: 'Beide Brüche sind gleich groß — dazwischen liegt kein Bruch.' };
    }
    const e = bruecheDazwischen(b1, b2, Number(anzahl));
    return e ? { ok: true, e } : { ok: false, fehler: 'Für diese Brüche lässt sich nichts berechnen.' };
  }, [wz1, wn1, wz2, wn2, wAnzahl]);
  const dazwischenErgebnis = dazwischen5.ok ? dazwischen5.e : null;
  const rechenweg5 = useMemo(() => (dazwischenErgebnis ? rechenwegDazwischen(dazwischenErgebnis) : []), [dazwischenErgebnis]);


  return (
    <div>
      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {tabOptionen.map(t => (
          <button type="button" aria-pressed={tab === t.key}
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              tab === t.key
                ? 'bg-primary-500 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Feedback 2026-11-25-01: Anleitung, wo Bruchfelder stehen (im Reiter „Dezimal → Bruch“ gibt es keine) */}
      {(tab !== 'dezimal' || dezMode === 'zuDezimal') && <EingabeHinweis gemischt={tab === 'rechnen'} />}

      {/* Tab 1: Brüche rechnen */}
      {tab === 'rechnen' && (
        <div>
          <div className="flex flex-wrap items-end justify-center gap-3 mb-6">
            <OperandEingabe nr={1} modus={modus1} setModus={setModus1} dezimal={d1} setDezimal={setD1} zaehler={z1} setZaehler={setZ1} nenner={n1} setNenner={setN1} ganz={g1} setGanz={setG1} />

            <div className="flex gap-1 pb-4 sm:pb-14">
              {operationen.map(o => (
                <button type="button" aria-pressed={op === o}
                  key={o}
                  onClick={() => setOp(o)}
                  className={`w-10 h-10 rounded-lg text-lg font-bold transition-all ${
                    op === o
                      ? 'bg-primary-500 text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>

            <OperandEingabe nr={2} modus={modus2} setModus={setModus2} dezimal={d2} setDezimal={setD2} zaehler={z2} setZaehler={setZ2} nenner={n2} setNenner={setN2} ganz={g2} setGanz={setG2} />
          </div>

          {!rechnung.ok && <Hinweis text={rechnung.fehler} />}

          {rechenErgebnis && rechnung.ok && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-2">Ergebnis</p>
                <div className="flex items-center justify-center text-4xl font-extrabold text-primary-700 dark:text-primary-300">
                  <BruchAnzeige zaehler={rechenErgebnis.ergebnis.zaehler} nenner={rechenErgebnis.ergebnis.nenner} />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-sm text-gray-600 dark:text-gray-400">
                  {anzeige1 && <span className="min-w-0 [overflow-wrap:anywhere]">{anzeige1.zeichen} {anzeige1.wert}</span>}
                  {rechenErgebnis.gemischt && (
                    <span className="inline-flex items-center min-w-0 max-w-full">
                      = <GemischtAnzeige
                        ganz={rechenErgebnis.gemischt.ganz}
                        zaehler={rechenErgebnis.gemischt.zaehler}
                        nenner={rechenErgebnis.gemischt.nenner}
                      />
                    </span>
                  )}
                </div>
              </div>

              <Rechenweg schritte={rechenweg1} />

              <CrossLink href="/alltag/prozentrechner" emoji="%" text="Bruch in Prozent umrechnen" />

              <ErgebnisAktionen
                ergebnisText={`${rechnung.o1.text} ${op} ${rechnung.o2.text} = ${rechenErgebnis.ergebnis.zaehler}/${rechenErgebnis.ergebnis.nenner}${anzeige1 ? ` (${anzeige1.zeichen} ${anzeige1.wert})` : ''}`}
                seitenTitel="Bruchrechner"
              />

              <AiExplain
                rechnerName="Bruchrechner"
                eingaben={{ eingabe1: rechnung.o1.text, bruch1Zaehler: String(rechnung.o1.bruch.zaehler), bruch1Nenner: String(rechnung.o1.bruch.nenner), operation: op, eingabe2: rechnung.o2.text, bruch2Zaehler: String(rechnung.o2.bruch.zaehler), bruch2Nenner: String(rechnung.o2.bruch.nenner) }}
                ergebnis={{ ergebnisZaehler: String(rechenErgebnis.ergebnis.zaehler), ergebnisNenner: String(rechenErgebnis.ergebnis.nenner), dezimal: anzeige1 ? `${anzeige1.zeichen} ${anzeige1.wert}` : null }}
              />
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Kürzen */}
      {tab === 'kuerzen' && (
        <div>
          <div className="flex justify-center mb-6">
            <BruchEingabe zaehler={kz} setZaehler={setKz} nenner={kn} setNenner={setKn} label="Bruch eingeben" />
          </div>

          {!kuerzen2.ok && <Hinweis text={kuerzen2.fehler} />}

          {kuerzenErgebnis && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-2">Gekürzter Bruch</p>
                <div className="flex items-center justify-center text-4xl font-extrabold text-primary-700 dark:text-primary-300">
                  <BruchAnzeige zaehler={kuerzenErgebnis.gekuerzt.zaehler} nenner={kuerzenErgebnis.gekuerzt.nenner} />
                </div>
                {kuerzenErgebnis.istBereitsGekuerzt ? (
                  <p className="text-sm text-green-700 dark:text-green-400 mt-3">Der Bruch ist bereits vollständig gekürzt.</p>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
                    {/* String(): React 18 rendert BigInt-Kinder nicht, obwohl die Typen sie zulassen (W154) */}
                    Gekürzt mit GGT {String(kuerzenErgebnis.teilGgt)} — Zähler und Nenner durch {String(kuerzenErgebnis.teilGgt)} geteilt.
                  </p>
                )}
              </div>

              <Rechenweg schritte={rechenwegKuerzen(kuerzenErgebnis)} />
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Dezimal ↔ Bruch */}
      {tab === 'dezimal' && (
        <div>
          <div className="mb-4">
            <RadioToggleGroup
              name="bruch-dezmode"
              legend="Umrechnungsrichtung"
              options={[
                { value: 'zuBruch', label: 'Dezimal → Bruch' },
                { value: 'zuDezimal', label: 'Bruch → Dezimal und Prozent' },
              ]}
              value={dezMode}
              onChange={(v) => setDezMode(v as 'zuBruch' | 'zuDezimal')}
              activeColor="accent"
            />
          </div>

          <div className="flex justify-center mb-6">
            {dezMode === 'zuBruch' ? (
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5">Dezimalzahl</p>
                <div className="w-32">
                  <NummerEingabe aria-label="Dezimalzahl" value={dezWert} onChange={setDezWert} placeholder="0,75" />
                </div>
              </div>
            ) : (
              <BruchEingabe zaehler={dz} setZaehler={setDz} nenner={dn} setNenner={setDn} label="Bruch eingeben" />
            )}
          </div>

          {!dezimal3.ok && <Hinweis text={dezimal3.fehler} />}

          {dezimalErgebnis && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                {dezMode === 'zuBruch' ? (
                  <>
                    <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-2">Als Bruch</p>
                    <div className="flex items-center justify-center text-4xl font-extrabold text-primary-700 dark:text-primary-300">
                      <BruchAnzeige zaehler={dezimalErgebnis.bruch.zaehler} nenner={dezimalErgebnis.bruch.nenner} />
                    </div>
                    {dezimalErgebnis.gemischt && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 inline-flex items-center justify-center max-w-full">
                        = <GemischtAnzeige ganz={dezimalErgebnis.gemischt.ganz} zaehler={dezimalErgebnis.gemischt.zaehler} nenner={dezimalErgebnis.gemischt.nenner} />
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-2">Als Dezimalzahl</p>
                    <p className="text-4xl font-extrabold text-primary-700 dark:text-primary-300 [overflow-wrap:anywhere]">
                      {dezimalErgebnis.anzeige?.zeichen === '≈' ? '≈ ' : ''}{dezimalErgebnis.anzeige?.wert}
                    </p>
                    {/* Prozent (W205, Nutzerfeedback 18.11.2026 „17/25“): 0,68 = 68 % */}
                    <p className="text-2xl font-bold text-primary-700 dark:text-primary-300 mt-2 [overflow-wrap:anywhere]">
                      {dezimalErgebnis.prozent?.zeichen} {dezimalErgebnis.prozent?.wert} %
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 inline-flex items-center justify-center max-w-full">
                      <BruchAnzeige zaehler={dezimalErgebnis.bruch.zaehler} nenner={dezimalErgebnis.bruch.nenner} className="text-base" />
                      <span className="ml-1 min-w-0 [overflow-wrap:anywhere]">{dezimalErgebnis.anzeige?.zeichen} {dezimalErgebnis.anzeige?.wert}</span>
                    </p>
                  </>
                )}
              </div>

              <Rechenweg schritte={dezimalErgebnis.weg} />

              {/* Punkte wie 17 von 25 als Note: Notenschlüssel-Rechner (W205) */}
              {dezMode === 'zuDezimal' && (
                <CrossLink href="/mathe/notenschluessel-rechner" emoji="📝" text="Punkte einer Klassenarbeit in eine Note umrechnen" />
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Vergleichen */}
      {tab === 'vergleichen' && (
        <div>
          <div className="flex flex-wrap items-end justify-center gap-4 mb-6">
            <BruchEingabe zaehler={vz1} setZaehler={setVz1} nenner={vn1} setNenner={setVn1} label="Bruch 1" />
            <div className="pb-4 text-2xl font-bold text-gray-600 dark:text-gray-400">?</div>
            <BruchEingabe zaehler={vz2} setZaehler={setVz2} nenner={vn2} setNenner={setVn2} label="Bruch 2" />
          </div>

          {!vergleich4.ok && <Hinweis text={vergleich4.fehler} />}

          {vergleichErgebnis && vergleich4.ok && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                <div className="flex items-center justify-center gap-4 text-3xl font-extrabold text-primary-700 dark:text-primary-300">
                  <BruchAnzeige zaehler={vergleich4.b1.zaehler} nenner={vergleich4.b1.nenner} />
                  <span className={`text-4xl ${
                    vergleichErgebnis.zeichen === '='
                      ? 'text-green-700 dark:text-green-400'
                      : 'text-accent-700 dark:text-accent-400'
                  }`}>
                    {vergleichErgebnis.zeichen}
                  </span>
                  <BruchAnzeige zaehler={vergleich4.b2.zaehler} nenner={vergleich4.b2.nenner} />
                </div>
              </div>

              {/* Die frühere Dezimalzeile steht jetzt als letzter Schritt „Kontrolle“ im Rechenweg (W152). */}
              <Rechenweg schritte={rechenwegVergleich(vergleich4.b1, vergleich4.b2, vergleichErgebnis)} />
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Brüche dazwischen (W190) */}
      {tab === 'dazwischen' && (
        <div>
          <div className="flex flex-wrap items-end justify-center gap-4 mb-4">
            <BruchEingabe zaehler={wz1} setZaehler={setWz1} nenner={wn1} setNenner={setWn1} label="Bruch 1" />
            <div className="pb-4 text-sm font-medium text-gray-600 dark:text-gray-400">und</div>
            <BruchEingabe zaehler={wz2} setZaehler={setWz2} nenner={wn2} setNenner={setWn2} label="Bruch 2" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            <label htmlFor="bruch-dazwischen-anzahl" className="text-sm text-gray-600 dark:text-gray-400">Wie viele Brüche dazwischen? (1 bis {DAZWISCHEN_MAX})</label>
            <div className="w-20">
              <NummerEingabe id="bruch-dazwischen-anzahl" value={wAnzahl} onChange={setWAnzahl} placeholder="3" />
            </div>
          </div>

          {!dazwischen5.ok && <Hinweis text={dazwischen5.fehler} />}

          {dazwischenErgebnis && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-500/15 dark:to-primary-600/10 rounded-2xl p-6 text-center">
                <p className="text-sm text-primary-600 dark:text-primary-400 font-medium mb-3">
                  {dazwischenErgebnis.brueche.length === 1 ? 'Ein Bruch dazwischen' : `${dazwischenErgebnis.brueche.length} Brüche dazwischen`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-3 text-2xl font-extrabold text-primary-700 dark:text-primary-300">
                  <BruchAnzeige zaehler={dazwischenErgebnis.kleiner.zaehler} nenner={dazwischenErgebnis.kleiner.nenner} className="text-lg font-semibold text-gray-600 dark:text-gray-400" />
                  {dazwischenErgebnis.brueche.map((b, i) => (
                    <span key={i} className="inline-flex items-center min-w-0 max-w-full">
                      <span className="text-lg text-gray-600 dark:text-gray-400 mx-1">&lt;</span>
                      {b.gekuerzt.nenner === BigInt(1)
                        ? <span className="mx-1 min-w-0 break-all">{String(b.gekuerzt.zaehler)}</span>
                        : <BruchAnzeige zaehler={b.gekuerzt.zaehler} nenner={b.gekuerzt.nenner} />}
                    </span>
                  ))}
                  <span className="text-lg text-gray-600 dark:text-gray-400 mx-1">&lt;</span>
                  <BruchAnzeige zaehler={dazwischenErgebnis.groesser.zaehler} nenner={dazwischenErgebnis.groesser.nenner} className="text-lg font-semibold text-gray-600 dark:text-gray-400" />
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
                  Zwischen zwei verschiedenen Brüchen liegen unendlich viele weitere. Mit einer größeren Anzahl findet der Rechner mehr davon.
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                <span className="font-semibold">Schneller Weg für einen Bruch:</span> Zähler plus Zähler, Nenner plus Nenner.{' '}
                <span className="font-mono text-xs [overflow-wrap:anywhere]">{mediantText(dazwischenErgebnis)}</span> liegt immer zwischen beiden Brüchen.
              </div>

              <Rechenweg schritte={rechenweg5} />

              <ErgebnisAktionen
                ergebnisText={`Brüche zwischen ${dazwischenErgebnis.kleiner.zaehler}/${dazwischenErgebnis.kleiner.nenner} und ${dazwischenErgebnis.groesser.zaehler}/${dazwischenErgebnis.groesser.nenner}: ${dazwischenErgebnis.brueche.map(b => (b.gekuerzt.nenner === BigInt(1) ? String(b.gekuerzt.zaehler) : `${b.gekuerzt.zaehler}/${b.gekuerzt.nenner}`)).join(', ')}`}
                seitenTitel="Bruchrechner"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
