/**
 * Verify-Script für leere Pflichtfelder (lib/pflichtfelder.ts, components/ui/ErgebnisBereich.tsx).
 *
 * Anlass (26.12.2026): `parseDeutscheZahl('')` ist 0. Wer ein Feld leerte, bekam deshalb ein mit 0 gerechnetes Ergebnis,
 * zum Beispiel „Infinity Pakete“ (Laminat-Rechner) oder „Ihre Miete ist zulässig“ ohne Wohnfläche
 * (Mietpreisbremse-Rechner); in anderen Rechnern verschwand das Ergebnis ohne Erklärung.
 *
 * Das Skript rendert jede Komponente aus components/rechner ohne Browser und setzt dabei einzelne Zustände von Hand:
 *  1. Die Startseite jedes Rechners zeigt keinen Hinweis und kein Infinity oder NaN.
 *  2. Jedes vorbelegte Zahlenfeld wird geleert, in der Startansicht und in jeder anderen Betriebsart, auch in
 *     Zeilenlisten. Danach steht dort „Noch kein Ergebnis“ mit dem Namen des Feldes, und Kopieren, Teilen und
 *     Ergebniskasten sind weg. Ausgenommen sind die Felder in FREIWILLIG, jedes mit Grund.
 *  3. In dasselbe Feld wird 0 geschrieben: Es steht ein Ergebnis oder der Hinweis da, nie Infinity oder NaN.
 *  4. Am Quelltext: Jedes Zahlenfeld mit Startwert steht in `fehlendeFelder(…)` oder in FREIWILLIG. Das deckt auch
 *     Felder ab, die erst bei zwei geänderten Auswahlen sichtbar sind.
 *  5. FREIWILLIG enthält nichts Überholtes.
 *  6. `fehlendeFelder` selbst: leer, Minuszeichen, 0, Zeilenlisten, Doppelte.
 *
 * Neuer Rechner: Pflichtfelder in `fehlendeFelder` aufzählen, das Ergebnis mit <ErgebnisBereich> umschließen. Ist ein
 * Feld wirklich freiwillig (das Ergebnis stimmt auch ohne Angabe), kommt es mit Grund nach FREIWILLIG.
 *
 * Ausführen: npx tsx scripts/verify-leere-felder.ts [Rechner …]
 */
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { readdirSync, readFileSync } from 'node:fs';
import { fehlendeFelder } from '../lib/pflichtfelder';

/** Grund → Rechner → Zustände (Namen aus useState). */
const FREIWILLIG: Record<string, Record<string, string>> = {
  'Kostenposten: leer heißt keine Kosten, der Posten steht mit 0 € in der Aufstellung oder fehlt dort': {
    Autokosten: 'versicherung kfzSteuer wartung reifen tuev waschanlage',
    Betriebskosten: 'miete versicherungen software telefonInternet buchhaltung sonstigeFix fahrtkosten marketing unternehmerlohn',
    Budget: 'miete stromGas versicherungen lebensmittel mobilitaet internetHandy abosStreaming freizeitAusgehen kleidung sonstiges',
    EautoVerbrenner: 'wallbox',
    FreelancerStundensatz: 'krankenversicherung rentenvorsorge betriebsausgaben',
    Grunderwerbsteuer: 'makler',
    Lieferservice: 'liefergebuehr trinkgeld',
    Nebenkosten: 'heizkosten warmwasser wasser muell grundsteuer versicherung hauswart',
    Reisekosten: 'maut unterkunft aktivitaeten',
    Waermepumpe: 'wartungWp foerderung wartung.gas wartung.oel wartung.fernwaerme',
    WahrerStundenlohn: 'pendel fahrt essen ueberstunden',
  },
  'Anzahl: leer heißt keine, das Ergebnis nennt die Zahl': {
    Arbeitszeit: 'pausen',
    Elternzeit: 'p2Monate',
    Malerkosten: 'fenster tueren',
    NetzteilWatt: 'ram ssd hdd luefter',
    Tapetenbedarf: 'fenster tueren',
    Ueberstunden: 'tagesStunden',
  },
  'Zusatzangabe: leer entfällt nur die Zeile, die daraus gerechnet ist': {
    Bmi: 'alter',
    EautoLadekosten: 'akku jahresKm',
    Flaechen: 'paraB',
    Fliesenbedarf: 'fliesenpreis',
    Ftp: 'gewicht',
    Handykosten: 'datenvolumen',
    HerzfrequenzZonen: 'ruhepuls',
    Koerperfett: 'alter',
    Laminat: 'preis',
    Makronaehrstoffe: 'gewicht',
    SchritteKilometer: 'gewicht',
    Whr: 'koerpergroesse',
  },
  'Teil einer Zeitangabe: leer zählt als 0, erst eine Zeit ganz ohne Angabe fehlt': {
    Pace: 'paceMin paceSek',
    SchwimmPace: 't400Sek t200Min t200Sek',
    Uhrzeit: 'stunden minuten',
  },
  'Leere Zeile: zählt nicht mit, die Anzahl steht im Ergebnis': {
    Durchschnitt: 'einzelWerte.wert gEintraege.wert',
    Notenschluessel: 'noten.note',
    RezeptUmrechner: 'zutaten.menge',
  },
  'Zählt nur mit einem privilegierten Erwerb und ist dann Pflicht': {
    Zugewinnausgleich: 'privilegJahrP1 privilegJahrP2',
  },
  'Generator auf Knopfdruck: leer gilt die Zahl, die als Platzhalter im Feld steht': {
    Zufallszahl: 'zMin zMax zAnzahl wAnzahl mAnzahl lAnzahl lAus pLaenge',
  },
};

/** Rechner, die ihre Eingaben selbst prüfen und den Fehler benennen: Für sie gilt Regel 2, Regel 4 entfällt. */
const EIGENE_PRUEFUNG = ['Bruch', 'EautoVerbrenner', 'Umzugskosten'];
/** Felder eines zweiten Rechenteils: Ihr Hinweis steht dort, das Hauptergebnis bleibt stehen. */
const ZWEITER_BEREICH = ['Unterhalts.elternNettoKind'];

let ok = 0;
let ansichtenGesamt = 0;
let felderGesamt = 0;
const fehler: string[] = [];
const pruefe = (bedingung: boolean, text: string) => { if (bedingung) ok++; else fehler.push(text); };

// --- Zustände von Hand setzen: useState liefert der Reihe nach die Werte aus `gesetzt`. ---
const echtesUseState = React.useState;
let zaehler = 0;
let gesetzt = new Map<number, unknown>();
let startwerte: unknown[] = [];
(React as { useState: unknown }).useState = (start: unknown) => {
  const i = zaehler++;
  const wert = typeof start === 'function' ? (start as () => unknown)() : start;
  startwerte[i] = wert;
  return echtesUseState(gesetzt.has(i) ? gesetzt.get(i) : wert);
};
function rendere(komponente: React.ComponentType, werte: Map<number, unknown> = new Map()): string {
  zaehler = 0; gesetzt = werte; startwerte = [];
  return renderToStaticMarkup(createElement(PathnameContext.Provider, { value: '/pruefung' }, createElement(komponente)));
}

const text = (html: string) => html.replace(/<(style|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const UNSINN = /Infinity|NaN|∞|Invalid Date/;
const hinweis = (html: string) => /Noch kein Ergebnis|role="(?:alert|status)"[^>]*>(?:<(?:p|strong)[^>]*>)*[^<\s]/.test(html);
const ergebnis = (html: string) => /Ergebnis kopieren/.test(html);
const istZahl = (wert: unknown): wert is string => typeof wert === 'string' && /^\d[\d.,]*$/.test(wert);
/** Werte aller Zahlenfelder in ihrer Reihenfolge. */
const felder = (html: string) => [...html.matchAll(/<input[^>]*>/g)].map(m => m[0])
  .filter(t => /inputmode="(?:decimal|numeric)"|type="number"/i.test(t)).map(t => /\svalue="([^"]*)"/.exec(t)?.[1] ?? '');
/** Hat das Setzen des Zustands vorbelegte Zahlenfelder geleert und sonst nichts an den Feldern geändert? */
const geleert = (vorher: string[], nachher: string[]) =>
  vorher.length === nachher.length && vorher.some((v, i) => v !== nachher[i]) && vorher.every((v, i) => v === nachher[i] || nachher[i] === '');

const nur = process.argv.slice(2);
const frei = new Map<string, boolean>();
for (const gruppe of Object.values(FREIWILLIG)) for (const [name, liste] of Object.entries(gruppe)) {
  for (const zustand of liste.split(' ')) frei.set(`${name}.${zustand}`, false);
}

async function pruefeRechner(datei: string) {
  const name = datei.replace(/(Rechner)?\.tsx$/, '');
  const quelle = readFileSync(`components/rechner/${datei}`, 'utf-8');
  const komponente = (await import(`../components/rechner/${datei}`)).default as React.ComponentType;
  const haupt = quelle.slice(quelle.indexOf('export default function'));
  const namen = [...haupt.matchAll(/const \[(\w+)[^\]]*\]\s*=\s*useState/g)].map(m => m[1]);

  const start = rendere(komponente);
  const werte = [...startwerte];
  pruefe(!hinweis(start), `${name}: Hinweis schon in der Startansicht`);
  pruefe(!UNSINN.test(start), `${name}: Infinity oder NaN in der Startansicht`);

  // Ansichten: Start, dazu jeder umgelegte Schalter und jede andere Betriebsart. Deren Werte stehen im Quelltext: in
  // Vergleichen (`modus === 'raum'`), in `case 'kasten':` und im Typ des Zustands (`useState<'text' | 'felder'>`).
  const ansichten: { titel: string; werte: Map<number, unknown> }[] = [{ titel: 'Start', werte: new Map() }];
  const literale = (t: string) => [...t.matchAll(/'([^']+)'/g)].map(m => m[1]);
  const typen = new Map([...haupt.matchAll(/const \[(\w+)[^\]]*\]\s*=\s*useState<([^>()]*)>/g)].map(m => {
    const alias = /^\w+$/.test(m[2]) ? new RegExp(`type ${m[2]}\\s*=([^;]*);`).exec(quelle) : null;
    return [m[1], literale(alias ? alias[1] : m[2])] as const;
  }));
  const andereWerte = (ausdruck: string, wert: string, weitere: string[] = []) =>
    new Set([...weitere, ...[...quelle.matchAll(new RegExp(`${ausdruck} [!=]== '([^']+)'`, 'g'))].map(m => m[1])].filter(w => w !== wert));
  namen.forEach((zustand, i) => {
    const wert = werte[i];
    const ansicht = (titel: string, neu: unknown) => ansichten.push({ titel, werte: new Map([[i, neu]]) });
    if (typeof wert === 'boolean') ansicht(`${zustand}=${!wert}`, !wert);
    else if (typeof wert === 'string') for (const w of andereWerte(`\\b${zustand}`, wert, typen.get(zustand))) ansicht(`${zustand}=${w}`, w);
    else if (wert && typeof wert === 'object') {
      // Auswahl in einer Zeile oder einem Objekt, zum Beispiel die Form der Backform
      const objekt = (Array.isArray(wert) ? wert[0] : wert) as Record<string, unknown> | undefined;
      for (const [feld, inhalt] of Object.entries(objekt && typeof objekt === 'object' ? objekt : {})) {
        if (typeof inhalt !== 'string' || !/^[a-z]/.test(inhalt)) continue;
        for (const w of andereWerte(`\\.${feld}`, inhalt)) {
          const neu = { ...objekt, [feld]: w };
          ansicht(`${zustand}.${feld}=${w}`, Array.isArray(wert) ? [neu, ...wert.slice(1)] : neu);
        }
      }
    }
  });

  for (const ansicht of ansichten) {
    let grund: string;
    try { grund = rendere(komponente, ansicht.werte); } catch { continue; } // Diesen Wert hat der Zustand nicht
    ansichtenGesamt++;
    const vorher = felder(grund);
    pruefe(!UNSINN.test(grund), `${name} (${ansicht.titel}): Infinity oder NaN`);
    const pruefeFeld = (zustand: string, i: number, startwert: string, setze: (wert: string) => unknown) => {
      const schluessel = `${name}.${zustand}`;
      const stelle = `${schluessel} (${ansicht.titel})`;
      const leer = rendere(komponente, new Map([...ansicht.werte, [i, setze('')]]));
      if (!geleert(vorher, felder(leer))) return;
      felderGesamt++;
      pruefe(!UNSINN.test(leer), `${stelle}: leer ergibt Infinity oder NaN`);
      if (hinweis(grund)) return; // In dieser Ansicht fehlt schon etwas anderes
      if (startwert === '0') {
        pruefe(hinweis(leer) || text(leer) === text(grund), `${stelle}: Startwert 0, leer ergibt aber etwas anderes`);
      } else if (frei.has(schluessel)) {
        if (!hinweis(leer)) frei.set(schluessel, true);
      } else if (ergebnis(grund) || hinweis(leer)) {
        pruefe(hinweis(leer), `${stelle}: leer, aber kein Hinweis${ergebnis(leer) ? ' und ein Ergebnis' : ''}`);
        pruefe(!hinweis(leer) || !ergebnis(leer) || ZWEITER_BEREICH.includes(schluessel), `${stelle}: Hinweis und trotzdem ein Ergebnis`);
      }
      const nullwert = rendere(komponente, new Map([...ansicht.werte, [i, setze('0')]]));
      pruefe(!UNSINN.test(nullwert), `${stelle}: 0 ergibt Infinity oder NaN`);
      pruefe(!ergebnis(grund) || ergebnis(nullwert) || hinweis(nullwert), `${stelle}: 0 ergibt weder Ergebnis noch Hinweis`);
    };
    namen.forEach((zustand, i) => {
      const wert = ansicht.werte.has(i) ? ansicht.werte.get(i) : werte[i];
      if (istZahl(wert)) pruefeFeld(zustand, i, wert, w => w);
      if (Array.isArray(wert)) wert.forEach((zeile: unknown, z) => {
        const ersetze = (neu: unknown) => wert.map((alt: unknown, k) => (k === z ? neu : alt));
        if (istZahl(zeile)) pruefeFeld(zustand, i, zeile, ersetze);
        else if (zeile && typeof zeile === 'object') for (const [feld, inhalt] of Object.entries(zeile)) {
          if (istZahl(inhalt)) pruefeFeld(`${zustand}.${feld}`, i, inhalt, w => ersetze({ ...zeile, [feld]: w }));
        }
      });
      else if (wert && typeof wert === 'object') for (const [feld, inhalt] of Object.entries(wert)) {
        if (istZahl(inhalt)) pruefeFeld(`${zustand}.${feld}`, i, inhalt, w => ({ ...wert, [feld]: w }));
      }
    });
  }

  // Regel 4 am Quelltext
  const listen = [...haupt.matchAll(/fehlendeFelder\(([\s\S]*?)\n\s*\)/g)].map(m => m[1]).join('\n');
  if (!EIGENE_PRUEFUNG.includes(name)) for (const m of haupt.matchAll(/<NummerEingabe\b[^>]*?\bvalue=\{(\w+)\}/g)) {
    const wert = werte[namen.indexOf(m[1])];
    if (!istZahl(wert) || wert === '0') continue;
    const schluessel = `${name}.${m[1]}`;
    pruefe(new RegExp(`\\b${m[1]}\\b`).test(listen) || frei.has(schluessel), `${schluessel}: steht weder in fehlendeFelder noch in FREIWILLIG`);
  }
}

(async () => {
  const gleich = (ist: string[], soll: string[], was: string) => pruefe(JSON.stringify(ist) === JSON.stringify(soll), `fehlendeFelder ${was}: ${JSON.stringify(ist)}`);
  gleich(fehlendeFelder(['A', ''], ['B', ' '], ['C', '-'], ['D', '5'], ['E', '0']), ['A', 'B', 'C'], 'leer und Minuszeichen');
  gleich(fehlendeFelder(['A', '0', '>0'], ['B', '0,5', '>0'], ['C', '', '>0'], ['D', '-3', '>0']), ['A (größer als 0)', 'C', 'D (größer als 0)'], 'größer als 0');
  gleich(fehlendeFelder(['A', ['1', '']], ['B', ['1', '0'], '>0'], ['C', [], '>0'], ['D', ['0', '2']]), ['A', 'B (größer als 0)'], 'Zeilenlisten');
  gleich(fehlendeFelder(false, null, undefined, ['A', ''], ['A', '']), ['A'], 'Betriebsart und Doppelte');

  const dateien = readdirSync('components/rechner').filter(d => /\.tsx$/.test(d) && !/^(AiExplain|ContentBlockRenderer|RechnerLoader|WasserfallSvg)/.test(d))
    .filter(d => nur.length === 0 || nur.some(n => d.startsWith(n)));
  for (const datei of dateien) {
    try { await pruefeRechner(datei); } catch (e) { fehler.push(`${datei}: ${String(e).slice(0, 200)}`); }
  }
  if (nur.length === 0) for (const [schluessel, gebraucht] of frei) pruefe(gebraucht, `FREIWILLIG ${schluessel}: überholt (Feld fehlt oder zeigt inzwischen den Hinweis)`);

  for (const f of fehler) console.error('  ✗ ' + f);
  console.log(`Leere Felder: ${dateien.length} Rechner, ${ansichtenGesamt} Ansichten, ${felderGesamt} geleerte Felder; ${ok} Prüfungen grün, ${fehler.length} rot`);
  process.exit(fehler.length > 0 ? 1 : 0);
})();
