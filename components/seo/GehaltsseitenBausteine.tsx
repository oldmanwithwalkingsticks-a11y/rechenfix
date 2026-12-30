import Link from 'next/link';
import type { ReactNode } from 'react';
import type { QuelleConfig } from '@/lib/rechner-config/types';
import { alleinInStadt, fmt, gehalt, nettoVonMehrBrutto, RECHENJAHR, rund, stundenlohn, WOHNUNG_ALLEIN_QM, zahl } from '@/lib/berechnungen/gehaltsseite';
import { KONSUM_ALLEIN_OHNE_WOHNEN, KONSUMAUSGABEN, NEBENKOSTEN_QM, type Beruf, type Stadt } from '@/lib/berechnungen/verdienststatistik';

/**
 * Bausteine der Gehaltsseiten: Abschnitte, Tabellen und Quellen. Die Tabellen rechnen selbst (lib/berechnungen/gehaltsseite.ts),
 * die Vergleichswerte stehen mit Quelle in lib/berechnungen/verdienststatistik.ts.
 */

const LINK = 'text-primary-600 dark:text-primary-400 underline underline-offset-2';
const KOPF = 'px-1.5 py-2.5 sm:p-3 font-semibold text-gray-700 dark:text-gray-200';
const ZELLE = 'px-1.5 py-2.5 sm:p-3 text-right text-gray-600 dark:text-gray-400 whitespace-nowrap';

/** Karte mit h2, darin die Abschnitte der Seite. */
export function Karte({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="card p-6 md:p-8 mb-8">
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">{titel}</h2>
      <div className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed space-y-4">{children}</div>
    </section>
  );
}

export function Zwischentitel({ children }: { children: ReactNode }) {
  return <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 pt-2">{children}</h3>;
}

export function RechnerLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className={LINK}>{children}</Link>;
}

function Tabelle({ name, kopf, children, hinweis }: { name: string; kopf: string[]; children: ReactNode; hinweis: ReactNode }) {
  return (
    <div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={name}>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-primary-50 dark:bg-primary-500/10">
              {kopf.map((k, i) => <th key={k} scope="col" className={`${KOPF} ${i === 0 ? 'text-left' : 'text-right'}`}>{k}</th>)}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">{hinweis}</p>
    </div>
  );
}

function Zeile({ index, titel, werte }: { index: number; titel: ReactNode; werte: string[] }) {
  return (
    <tr className={index % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/30' : ''}>
      <th scope="row" className="px-1.5 py-2.5 sm:p-3 text-left font-medium text-gray-800 dark:text-gray-200">{titel}</th>
      {werte.map((w, i) => <td key={i} className={ZELLE}>{w}</td>)}
    </tr>
  );
}

/** Verdienste je Beruf aus dem Entgeltatlas, jede Zeile mit Link zur Fundstelle. */
export function BerufeTabelle({ berufe }: { berufe: Beruf[] }) {
  return (
    <Tabelle
      name="Verdienste nach Beruf"
      kopf={['Beruf', '25 % unter', 'Mitte', '25 % über']}
      hinweis="Brutto im Monat, Vollzeit, Deutschland, 2025: Ein Viertel verdient weniger als der erste Wert, ein Viertel mehr als der letzte. Urlaubs- und Weihnachtsgeld sind enthalten und auf zwölf Monate verteilt, das laufende Monatsgehalt liegt dann etwas darunter. Quelle: Entgeltatlas der Bundesagentur für Arbeit."
    >
      {berufe.map((b, i) => (
        <Zeile
          key={b.id}
          index={i}
          titel={<a href={`https://web.arbeitsagentur.de/entgeltatlas/beruf/${b.id}`} target="_blank" rel="noopener noreferrer" className={`${LINK} hyphens-auto`}>{b.name}</a>}
          werte={[b.unten, b.mitte, b.oben].map((v) => `${rund(v)} €`)}
        />
      ))}
    </Tabelle>
  );
}

const mitVorzeichen = (v: number) => `${v < 0 ? '−' : ''}${rund(Math.abs(v))} €`;

/** Allein leben in vier Städten: Warmmiete, Rest nach der Miete, Rest nach durchschnittlichen Ausgaben. */
export function StaedteTabelle({ brutto, staedte }: { brutto: number; staedte: Stadt[] }) {
  const sachsen = staedte.filter((s) => s.sachsen).map((s) => s.name);
  return (
    <Tabelle
      name="Allein leben: Miete und was übrig bleibt"
      kopf={['Stadt', 'Miete warm', 'Bleibt danach', 'Nach Ausgaben']}
      hinweis={`Je Monat, Steuerklasse 1, Wohnung mit ${WOHNUNG_ALLEIN_QM} m². Angebotsmieten 2025 in mittlerer bis guter Lage (BBSR), dazu ${fmt(NEBENKOSTEN_QM)} € Nebenkosten je m²; Strom kommt noch hinzu. Letzte Spalte: nach weiteren ${rund(KONSUM_ALLEIN_OHNE_WOHNEN)} €, die Alleinlebende im Schnitt für alles außer Wohnen ausgeben (Statistisches Bundesamt, 2025).${sachsen.length > 0 ? ` Netto in ${sachsen.join(' und ')} mit dem höheren Pflegebeitrag in Sachsen.` : ''}`}
    >
      {staedte.map((s, i) => {
        const a = alleinInStadt(brutto, s);
        return <Zeile key={s.name} index={i} titel={s.name} werte={[`${rund(a.warm)} €`, `${rund(a.nachMiete)} €`, mitVorzeichen(a.nachAusgaben)]} />;
      })}
    </Tabelle>
  );
}

/** Was von einer Gehaltserhöhung netto ankommt, Steuerklasse 1. */
export function MehrBruttoTabelle({ brutto }: { brutto: number }) {
  const stufen = [
    { titel: '100 € mehr', plus: 100 },
    { titel: '3 % mehr', plus: brutto * 0.03 },
    { titel: '5 % mehr', plus: brutto * 0.05 },
    { titel: '500 € mehr', plus: 500 },
  ].filter((s, i) => i === 0 || s.plus !== 100);
  return (
    <Tabelle
      name="Gehaltserhöhung: mehr Brutto, mehr Netto"
      kopf={['Erhöhung', 'Neues Brutto', 'Mehr Netto', 'Davon bleiben']}
      hinweis={`Je Monat, Steuerklasse 1, gesetzlich versichert, ohne Kirchensteuer, ${RECHENJAHR}.`}
    >
      {stufen.map((s, i) => {
        const netto = nettoVonMehrBrutto(brutto, s.plus);
        return <Zeile key={s.titel} index={i} titel={s.titel} werte={[`${rund(brutto + s.plus)} €`, `${fmt(netto)} €`, `${zahl((netto / s.plus) * 100)} %`]} />;
      })}
    </Tabelle>
  );
}

/** Dasselbe Gehalt bei weniger Wochenstunden: Stundenlohn und Vollzeitgehalt. */
export function StundenTabelle({ brutto, stunden }: { brutto: number; stunden: number[] }) {
  return (
    <Tabelle
      name="Stundenlohn nach Wochenstunden"
      kopf={['Wochenstunden', 'Stundenlohn brutto', 'Auf 40 Stunden gerechnet']}
      hinweis="Ein Monat hat im Schnitt 52 ÷ 12 = 4,33 Wochen."
    >
      {stunden.map((h, i) => <Zeile key={h} index={i} titel={`${h} Stunden`} werte={[`${fmt(stundenlohn(brutto, h))} €`, `${rund((brutto / h) * 40)} €`]} />)}
    </Tabelle>
  );
}

/** Teilzeit bei gleichem Stundenlohn: Brutto und Netto. */
export function TeilzeitTabelle({ brutto }: { brutto: number }) {
  const voll = gehalt(brutto, 1).nettoMonat;
  return (
    <Tabelle
      name="Teilzeit: weniger Stunden, weniger Netto"
      kopf={['Je Woche', 'Brutto', 'Netto', 'Weniger Netto']}
      hinweis={`Je Monat, Steuerklasse 1, gleicher Stundenlohn, 40 Stunden als Vollzeit, ${RECHENJAHR}.`}
    >
      {[40, 36, 32, 30, 20].map((h, i) => {
        const teil = (brutto * h) / 40;
        const netto = gehalt(teil, 1).nettoMonat;
        return <Zeile key={h} index={i} titel={`${h} Std.`} werte={[`${rund(teil)} €`, `${fmt(netto)} €`, h === 40 ? '–' : `${rund(voll - netto)} €`]} />;
      })}
    </Tabelle>
  );
}

/** Was von 100 € mehr ankommt, über alle Gehaltsstufen. */
export function StufenTabelle({ stufen, brutto }: { stufen: number[]; brutto: number }) {
  return (
    <Tabelle
      name="Was von 100 Euro mehr ankommt"
      kopf={['Brutto', 'Netto', 'Abzüge', 'Von 100 € mehr bleiben']}
      hinweis={`Je Monat, Steuerklasse 1, gesetzlich versichert, ohne Kirchensteuer, ${RECHENJAHR}.`}
    >
      {stufen.map((b, i) => {
        const g = gehalt(b, 1);
        const name = `${rund(b)} €`;
        return <Zeile key={b} index={i} titel={b === brutto ? name : <RechnerLink href={`/finanzen/${b}-euro-brutto-netto`}>{name}</RechnerLink>} werte={[`${fmt(g.nettoMonat)} €`, `${zahl((1 - g.nettoMonat / b) * 100)} %`, `${fmt(nettoVonMehrBrutto(b, 100))} €`]} />;
      })}
    </Tabelle>
  );
}

/** Zwei Gehälter mit den Steuerklassen 4/4 und 3/5. */
export function ZweiGehaelterTabelle({ paare }: { paare: { titel: string; mit44: number; mit35: number }[] }) {
  return (
    <Tabelle
      name="Zwei Gehälter mit Steuerklasse 4 und 4 oder 3 und 5"
      kopf={['Gehälter brutto', 'Netto mit 4 und 4', 'Netto mit 3 und 5']}
      hinweis={`Netto beider zusammen je Monat, ohne Kinder und Kirchensteuer, ${RECHENJAHR}. In der Kombination 3 und 5 hat das höhere Gehalt Klasse 3.`}
    >
      {paare.map((p, i) => <Zeile key={p.titel} index={i} titel={p.titel} werte={[`${fmt(p.mit44)} €`, `${fmt(p.mit35)} €`]} />)}
    </Tabelle>
  );
}

const GII = 'https://www.gesetze-im-internet.de';
export const QUELLE = {
  verteilung: { titel: 'Statistisches Bundesamt: Verteilung der Bruttomonatsverdienste von Vollzeitbeschäftigten', url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/_Grafik/_Interaktiv/verteilung-bruttomonatsverdienste-vollzeitbeschaeftigung.html', hinweis: 'April 2025, ohne Urlaubs- und Weihnachtsgeld. Anteile und Mitte aus den veröffentlichten Klassen berechnet.' },
  entgeltatlas: { titel: 'Bundesagentur für Arbeit: Entgeltatlas', url: 'https://web.arbeitsagentur.de/entgeltatlas/', hinweis: 'Datenstand 2025, Vollzeit, mit Urlaubs- und Weihnachtsgeld.' },
  mieten: { titel: 'Bundestagsdrucksache 21/5005, Frage 99: Angebotsmieten in den 14 größten Großstädten', url: 'https://dserver.bundestag.de/btd/21/050/2105005.pdf', hinweis: 'BBSR-Wohnungsmarktbeobachtung 2025: Wohnungen im Internet, 40 bis 100 m², nettokalt. Bestehende Verträge sind meist günstiger.' },
  nebenkosten: { titel: 'Deutscher Mieterbund: Betriebskostenspiegel für das Abrechnungsjahr 2024', url: 'https://www.mieterbund.de/betriebskostenspiegel/', hinweis: `Im Schnitt ${fmt(NEBENKOSTEN_QM)} € je m² und Monat mit Heizung und Warmwasser, ohne Haushaltsstrom.` },
  ausgaben: { titel: 'Statistisches Bundesamt: Konsumausgaben nach Haushaltstyp', url: 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Einkommen-Konsum-Lebensbedingungen/Konsumausgaben-Lebenshaltungskosten/Tabellen/liste-haushaltstyp.html', hinweis: `Laufende Wirtschaftsrechnungen 2025: Alleinlebende ${rund(KONSUMAUSGABEN.alleinlebend.gesamt)} € im Monat, davon ${rund(KONSUMAUSGABEN.alleinlebend.wohnen)} € für Wohnen und Energie.` },
  lohnsteuer: { titel: '§ 39b EStG: Einbehaltung der Lohnsteuer', url: `${GII}/estg/__39b.html` },
  mindestlohn: { titel: 'Mindestlohngesetz und Fünfte Mindestlohnanpassungsverordnung', url: `${GII}/milog/`, hinweis: '13,90 € je Stunde im Jahr 2026, 14,60 € ab 1. Januar 2027.' },
  freibetrag: { titel: '§ 11b SGB II: Absetzbeträge vom Erwerbseinkommen', url: `${GII}/sgb_2/__11b.html` },
  wohngeld: { titel: '§ 19 WoGG: Höhe des Wohngeldes', url: `${GII}/wogg/__19.html`, hinweis: 'Beispiele wie im Wohngeld-Rechner: ein Gehalt, Miete mindestens so hoch wie der Höchstbetrag der Mietstufe.' },
  brueckenteilzeit: { titel: '§ 9a TzBfG: Zeitlich begrenzte Verringerung der Arbeitszeit', url: `${GII}/tzbfg/__9a.html` },
  betriebsrente: { titel: '§ 1a BetrAVG: Entgeltumwandlung und Zuschuss des Arbeitgebers', url: `${GII}/betravg/__1a.html` },
  depot: { titel: 'Altersvorsorgereformgesetz, BGBl. 2026 I Nr. 156', url: 'https://www.recht.bund.de/bgbl/1/2026/156/VO.html' },
  versicherungspflicht: { titel: '§ 6 SGB V: Versicherungsfreiheit', url: `${GII}/sgb_5/__6.html`, hinweis: 'Grenze für den Wechsel in die private Krankenversicherung (Abs. 6) und Rückkehr ab 55 (Abs. 3a).' },
} satisfies Record<string, QuelleConfig>;
