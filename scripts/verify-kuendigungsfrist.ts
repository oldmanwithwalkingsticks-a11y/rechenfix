/**
 * Verify-Script für lib/berechnungen/kuendigungsfrist.ts (Welle-4 M2a, 03.05.2026; neu gefasst am 28.12.2026).
 *
 * Die Sollwerte sind von Hand aus dem Gesetz gerechnet, nie aus der Ausgabe der Lib:
 *   - § 622 BGB (Grundfrist, Staffel, Probezeit, Vertrag und Tarifvertrag): https://www.gesetze-im-internet.de/bgb/__622.html
 *   - §§ 187, 188 BGB: Der Tag des Zugangs zählt nicht mit; fehlt der gleichnamige Tag, endet die Frist am Monatsletzten.
 *   - BAG 29.01.2015, 2 AZR 280/14: Eine Vertragsfrist geht der gesetzlichen nur vor, wenn sie in jedem Fall später endet.
 *   - § 38 Abs. 1 SGB III (Meldung), § 4 KSchG (Klagefrist), § 1 Abs. 1 KSchG (länger als sechs Monate).
 *   - § 222 Abs. 2 ZPO, § 26 Abs. 3 SGB X: Endet die Frist an Samstag, Sonntag oder Feiertag, zählt der nächste Werktag.
 *   - BAG 25.03.2004, 2 AZR 324/03: Kündigung vor dem ersten Arbeitstag, Frist im Zweifel ab Zugang.
 *
 * Bis 27.12.2026 standen hier 33 Fälle, alle zum Enddatum. Der Hinweis auf den Kündigungsschutz kam trotzdem erst ab sieben
 * Monaten, und bei Zugang vor dem ersten Arbeitstag stand eine falsche Betriebszugehörigkeit da. Deshalb prüft Teil 5 bis 8
 * jetzt auch Hinweise und Nebenangaben.
 *
 * Ausführen: npx tsx scripts/verify-kuendigungsfrist.ts
 */
import {
  arbeitgeberFrist, arbeitsuchendMeldung, berechneKuendigungsfrist, fristEnde, fristText, vertragMindestensGleichLang,
  type Frist, type FristQuelle, type KuendigungsfristEingabe,
} from '../lib/berechnungen/kuendigungsfrist';
import { isoLokal, parseIsoLokal } from '../lib/datum-lokal';

let ok = 0;
const fehler: string[] = [];
const gleich = (name: string, ist: unknown, soll: unknown) => {
  if (JSON.stringify(ist) === JSON.stringify(soll)) ok++;
  else fehler.push(`${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`);
};
const rechne = (e: Partial<KuendigungsfristEingabe> & { beschaeftigtSeit: string; kuendigungsDatum: string }) =>
  berechneKuendigungsfrist({ kuendiger: 'arbeitnehmer', probezeit: false, probezeitDauer: 6, ...e });
const ag = (beschaeftigtSeit: string, kuendigungsDatum: string, rest: Partial<KuendigungsfristEingabe> = {}) =>
  rechne({ kuendiger: 'arbeitgeber', beschaeftigtSeit, kuendigungsDatum, ...rest })!;
const an = (beschaeftigtSeit: string, kuendigungsDatum: string, rest: Partial<KuendigungsfristEingabe> = {}) =>
  rechne({ beschaeftigtSeit, kuendigungsDatum, ...rest })!;
const tag = (d: Date | null) => (d ? isoLokal(d) : null);
const f = (anzahl: number, einheit: Frist['einheit'], termin: Frist['termin']): Frist => ({ anzahl, einheit, termin });
const titel = (r: { hinweise: { titel: string }[] }) => r.hinweise.map(h => h.titel);

// --- 1. Grundfrist: vier Wochen zum 15. oder Monatsende (Abs. 1) ---
for (const [zugang, soll] of [
  ['2025-06-01', '2025-06-30'], // + 28 = 29.06.
  ['2025-06-15', '2025-07-15'], // + 28 = 13.07.
  ['2025-06-30', '2025-07-31'], // + 28 = 28.07.
  ['2026-09-17', '2026-10-15'], // + 28 = 15.10., genau auf dem Termin
  ['2026-02-15', '2026-03-15'], // + 28 = 15.03., Februar mit 28 Tagen
  ['2026-02-16', '2026-03-31'],
  ['2028-02-01', '2028-02-29'], // Schaltjahr
  ['2026-12-28', '2027-01-31'],
] as const) {
  gleich(`Arbeitnehmer, Zugang ${zugang}`, isoLokal(an('2024-01-01', zugang).ende), soll);
  gleich(`Arbeitgeber unter zwei Jahren, Zugang ${zugang}`, isoLokal(ag(`${Number(zugang.slice(0, 4)) - 1}-08-01`, zugang).ende), soll);
}
gleich('Fundstelle Grundfrist', an('2004-01-01', '2026-06-15').rechtsgrundlage, '§ 622 Abs. 1 BGB');
gleich('Arbeitnehmer nach 22 Jahren: weiter vier Wochen', isoLokal(an('2004-01-01', '2026-06-15').ende), '2026-07-15');

// --- 2. Staffel für den Arbeitgeber (Abs. 2): Zugang 15.06.2026, je Stufe am Jahrestag und am Tag davor ---
for (const [jahre, soll, nr, sollDavor] of [
  [2, '2026-07-31', 1, '2026-07-15'], [5, '2026-08-31', 2, '2026-07-31'], [8, '2026-09-30', 3, '2026-08-31'], [10, '2026-10-31', 4, '2026-09-30'],
  [12, '2026-11-30', 5, '2026-10-31'], [15, '2026-12-31', 6, '2026-11-30'], [20, '2027-01-31', 7, '2026-12-31'],
] as const) {
  const r = ag(`${2026 - jahre}-06-15`, '2026-06-15');
  gleich(`${jahre} Jahre am Tag des Zugangs`, [isoLokal(r.ende), r.rechtsgrundlage], [soll, `§ 622 Abs. 2 Satz 1 Nr. ${nr} BGB`]);
  gleich(`einen Tag vor ${jahre} Jahren`, isoLokal(ag(`${2026 - jahre}-06-16`, '2026-06-15').ende), sollDavor);
}
gleich('Zugang 31.05., ein Monat: 30.06. (§ 188 Abs. 3)', isoLokal(ag('2023-01-01', '2026-05-31').ende), '2026-06-30');
gleich('Zugang 31.01., sieben Monate: 31.08.', isoLokal(ag('2004-01-01', '2026-01-31').ende), '2026-08-31');
gleich('Zugang im Februar, sieben Monate: 30.09.', isoLokal(ag('2004-01-01', '2026-02-10').ende), '2026-09-30');
gleich('Stufe wird erst während der Frist erreicht: zählt nicht', isoLokal(ag('2020-09-01', '2025-08-31').ende), '2025-09-30');
gleich('Fristtext', [1, 2, 7].map(m => fristText(f(m, 'monate', 'monatsende'))), ['1 Monat zum Monatsende', '2 Monate zum Monatsende', '7 Monate zum Monatsende']);
gleich('Staffel unter zwei Jahren', arbeitgeberFrist(1).rechtsgrundlage, '§ 622 Abs. 1 BGB');

// --- 3. Probezeit (Abs. 3): zwei Wochen, letzter Tag nach § 187 Abs. 2, § 188 Abs. 2 BGB ---
const pz = { probezeit: true } as const;
gleich('Probezeit', [isoLokal(an('2025-01-01', '2025-04-15', pz).ende), an('2025-01-01', '2025-04-15', pz).rechtsgrundlage], ['2025-04-29', '§ 622 Abs. 3 BGB']);
gleich('letzter Tag der Probezeit', isoLokal(ag('2025-01-01', '2025-06-30', pz).ende), '2025-07-14');
gleich('ein Tag nach der Probezeit', isoLokal(ag('2025-01-01', '2025-07-01', pz).ende), '2025-07-31');
gleich('Probezeit drei Monate, Zugang im vierten', an('2025-01-01', '2025-04-15', { probezeit: true, probezeitDauer: 3 }).istProbezeit, false);
gleich('Probezeit gilt auch mit Staffel für beide', isoLokal(an('2025-01-01', '2025-04-15', { ...pz, staffelFuerBeide: true }).ende), '2025-04-29');

// --- 4. Frist aus dem Vertrag (Abs. 4 bis 6) ---
// Sechs Wochen zum Quartalsende: letzte Zugangstage 17.02. (Schaltjahr 18.02.), 19.05., 19.08., 19.11.
for (const [zugang, soll] of [
  ['2026-02-17', '2026-03-31'], ['2026-02-18', '2026-06-30'], ['2028-02-18', '2028-03-31'], ['2028-02-19', '2028-06-30'],
  ['2026-05-19', '2026-06-30'], ['2026-05-20', '2026-09-30'], ['2026-08-19', '2026-09-30'], ['2026-11-19', '2026-12-31'], ['2026-11-20', '2027-03-31'],
] as const) gleich(`6 Wochen zum Quartalsende, Zugang ${zugang}`, isoLokal(fristEnde(parseIsoLokal(zugang), f(6, 'wochen', 'quartalsende'))), soll);
gleich('6 Monate zum Halbjahresende, Zugang 31.12.', isoLokal(fristEnde(parseIsoLokal('2026-12-31'), f(6, 'monate', 'halbjahresende'))), '2027-06-30');
gleich('6 Monate zum Halbjahresende, Zugang 01.01.', isoLokal(fristEnde(parseIsoLokal('2026-01-01'), f(6, 'monate', 'halbjahresende'))), '2026-12-31');

const stufe = (jahre: number) => arbeitgeberFrist(jahre).frist;
for (const [name, vertrag, gesetz, soll] of [
  ['BAG 2 AZR 280/14: 6 Monate zum Halbjahresende gegen 7 Monate', f(6, 'monate', 'halbjahresende'), stufe(20), false],
  ['7 Monate zum Halbjahresende gegen 7 Monate', f(7, 'monate', 'halbjahresende'), stufe(20), true],
  ['6 Wochen zum Quartalsende gegen 1 Monat', f(6, 'wochen', 'quartalsende'), stufe(2), true],
  ['6 Wochen zum Quartalsende gegen 2 Monate', f(6, 'wochen', 'quartalsende'), stufe(5), false],
  ['3 Monate zum Monatsende gegen 3 Monate', f(3, 'monate', 'monatsende'), stufe(8), true],
  ['3 Monate zum Monatsende gegen 4 Monate', f(3, 'monate', 'monatsende'), stufe(10), false],
  ['1 Monat zum Monatsende gegen vier Wochen', f(1, 'monate', 'monatsende'), stufe(0), true],
  ['4 Wochen zum Monatsende gegen vier Wochen zum 15. oder Monatsende', f(4, 'wochen', 'monatsende'), stufe(0), true],
  ['4 Wochen ohne Termin gegen vier Wochen zum 15. oder Monatsende', f(4, 'wochen', 'tag'), stufe(0), false],
  ['4 Wochen zum Monatsende gegen 1 Monat', f(4, 'wochen', 'monatsende'), stufe(2), false], // Zugang 03.03.: 31.03. statt 30.04.
] as const) gleich(name, vertragMindestensGleichLang(vertrag, gesetz), soll);

const vertrag = (frist: Frist, quelle: FristQuelle = 'arbeitsvertrag') => ({ eigeneFrist: { ...frist, quelle } });
{
  const r = ag('2004-01-01', '2026-03-10', vertrag(f(4, 'wochen', 'tag')));
  gleich('Arbeitgeber nach 22 Jahren, Vertrag 4 Wochen: gesetzliche Frist', [isoLokal(r.ende), r.rechtsgrundlage, tag(r.endeNachVertrag)], ['2026-10-31', '§ 622 Abs. 2 Satz 1 Nr. 7 BGB', '2026-04-07']);
  gleich('… Hinweis ohne die Ausnahme für kleine Betriebe', [titel(r)[0], /höchstens 20/.test(r.hinweise[0].text)], ['Frist im Vertrag', false]);
}
{
  const r = ag('2025-08-01', '2026-03-10', vertrag(f(4, 'wochen', 'tag')));
  gleich('Arbeitgeber unter zwei Jahren, Vertrag 4 Wochen ohne Termin', [isoLokal(r.ende), tag(r.endeNachVertrag)], ['2026-04-15', '2026-04-07']);
  gleich('… Hinweis nennt die Ausnahme (§ 622 Abs. 5)', /höchstens 20 Arbeitnehmern/.test(r.hinweise[0].text), true);
}
{
  const r = ag('2004-01-01', '2026-03-10', vertrag(f(4, 'wochen', 'tag'), 'tarifvertrag'));
  gleich('Tarifvertrag darf kürzen (Abs. 4)', [isoLokal(r.ende), r.rechtsgrundlage, r.endeNachVertrag], ['2026-04-07', 'Tarifvertrag (§ 622 Abs. 4 BGB)', null]);
}
{
  const r = an('2020-01-01', '2026-03-10', vertrag(f(3, 'monate', 'quartalsende')));
  gleich('Arbeitnehmer, 3 Monate zum Quartalsende', [isoLokal(r.ende), r.kuendigungsFristText], ['2026-06-30', '3 Monate zum Quartalsende (Arbeitsvertrag)']);
  gleich('… Hinweis auf § 622 Abs. 6: nicht länger als für den Arbeitgeber', /keine längere Frist .* als für den Arbeitgeber/.test(r.hinweise[0].text), true);
}
gleich('Arbeitnehmer, Vertrag 2 Wochen: gesetzliche Frist', isoLokal(an('2020-01-01', '2026-03-10', vertrag(f(2, 'wochen', 'tag'))).ende), '2026-04-15');
gleich('Vertrag 2 Wochen in der Probezeit: gilt', isoLokal(an('2026-01-01', '2026-03-10', { ...pz, ...vertrag(f(2, 'wochen', 'tag')) }).ende), '2026-03-24');
gleich('Staffel laut Vertrag für beide, zwölf Jahre', [isoLokal(an('2014-01-01', '2026-06-15', { staffelFuerBeide: true }).ende), an('2014-01-01', '2026-06-15', { staffelFuerBeide: true }).rechtsgrundlage], ['2026-11-30', 'Arbeitsvertrag, Staffel wie § 622 Abs. 2 Satz 1 Nr. 5 BGB']);
gleich('Staffel für beide unter zwei Jahren: Grundfrist', an('2025-08-01', '2026-06-15', { staffelFuerBeide: true }).rechtsgrundlage, '§ 622 Abs. 1 BGB');

// --- 5. Betriebszugehörigkeit beim Zugang ---
for (const [seit, zugang, soll] of [
  ['2018-03-15', '2025-06-30', '7 Jahre, 3 Monate'], ['2020-08-20', '2025-04-10', '4 Jahre, 7 Monate'], ['2025-06-15', '2026-06-15', '1 Jahr'],
  ['2026-06-01', '2026-06-15', '0 Monate'], ['2026-05-15', '2026-06-15', '1 Monat'],
] as const) gleich(`Betriebszugehörigkeit ${seit} bis ${zugang}`, ag(seit, zugang).betriebszugehoerigkeitText, soll);

// --- 6. Zugang vor dem ersten Arbeitstag (vorher „10 Monate“) ---
{
  const r = an('2026-05-01', '2026-03-01');
  gleich('vor dem ersten Arbeitstag', [r.begonnen, r.betriebszugehoerigkeitText, isoLokal(r.ende)], [false, 'noch nicht begonnen', '2026-03-31']);
  gleich('… mit Hinweis', titel(r).includes('Kündigung vor dem ersten Arbeitstag'), true);
  gleich('… mit Probezeit zwei Wochen ab Zugang', isoLokal(an('2026-05-01', '2026-03-01', pz).ende), '2026-03-15');
  const lang = ag('2029-05-01', '2026-03-01');
  gleich('… drei Jahre vorher: keine Staffel, kein Kündigungsschutz', [isoLokal(lang.ende), titel(lang).includes('Kündigungsschutz')], ['2026-03-31', false]);
  gleich('am ersten Arbeitstag', an('2026-05-01', '2026-05-01').begonnen, true);
}

// --- 7. Hinweise: Kündigungsschutz, Klagefrist, Schriftform ---
for (const [zugang, soll] of [['2026-06-30', false], ['2026-07-01', true], ['2026-07-15', true], ['2026-08-01', true]] as const) {
  gleich(`Kündigungsschutz bei Beginn 01.01.2026 und Zugang ${zugang}`, titel(ag('2026-01-01', zugang)).includes('Kündigungsschutz'), soll);
}
gleich('Klagefrist drei Wochen nach Zugang', tag(ag('2014-01-01', '2026-06-15').klageBis), '2026-07-06');
const klagetext = ag('2014-01-01', '2026-12-27').hinweise.find(h => h.titel === 'Klagefrist')!.text; // Sonntag + 21 Tage = Sonntag
gleich('Klagefrist endet am Sonntag: Datum bleibt, dazu der Satz zum Werktag', /bis Sonntag, 17\. Januar 2027 .*Ist das ein Samstag, Sonntag oder Feiertag, genügt der nächste Werktag \(§ 222 Abs\. 2 ZPO\)/.test(klagetext), true);
gleich('Klagefrist nur bei Kündigung durch den Arbeitgeber', [an('2014-01-01', '2026-06-15').klageBis, titel(an('2014-01-01', '2026-06-15')).includes('Klagefrist')], [null, false]);
gleich('Schriftform auf beiden Seiten', [ag('2014-01-01', '2026-06-15'), an('2014-01-01', '2026-06-15')].map(r => titel(r).includes('Schriftform')), [true, true]);

// --- 8. Meldung bei der Agentur für Arbeit (§ 38 Abs. 1 SGB III) ---
for (const [zugang, ende, bis, dreiTage] of [
  ['2026-06-15', '2026-11-30', '2026-08-31', false], // September bis November sind drei volle Monate
  ['2026-03-10', '2026-09-30', '2026-06-30', false],
  ['2026-06-15', '2026-07-15', '2026-06-18', true],
  ['2026-03-31', '2026-06-30', '2026-03-31', false], // genau drei Monate
  ['2026-04-01', '2026-06-30', '2026-04-04', true], // ein Tag weniger
  ['2026-11-30', '2027-02-28', '2026-11-30', false],
] as const) {
  const m = arbeitsuchendMeldung(parseIsoLokal(zugang), parseIsoLokal(ende));
  gleich(`Meldung bei Zugang ${zugang}, Ende ${ende}`, [isoLokal(m.bis), m.dreiTage], [bis, dreiTage]);
}
const meldetext = (r: { hinweise: { titel: string; text: string }[] }) => r.hinweise.find(h => h.titel === 'Arbeitsuchend melden')!.text;
gleich('lange Frist: keine drei Tage', /drei Tagen/.test(meldetext(ag('2014-01-01', '2026-06-15'))), false);
// § 26 Abs. 3 SGB X verschiebt nur ein Fristende; „spätestens drei Monate vor dem Ende“ zählt rückwärts und bleibt ohne den Satz.
gleich('Werktag nur bei den drei Tagen', [an('2014-01-01', '2026-06-15'), ag('2014-01-01', '2026-06-15')].map(r => /nächste Werktag \(§ 26 Abs\. 3 SGB X\)/.test(meldetext(r))), [true, false]);
gleich('kurze Frist: drei Tage', /innerhalb von drei Tagen.*18\. Juni 2026/.test(meldetext(an('2014-01-01', '2026-06-15'))), true);

// --- 9. Wochenende und fehlende Angaben ---
gleich('Ende am Sonntag: Freitag davor', tag(an('2024-01-01', '2026-12-28').freitagDavor), '2027-01-29'); // 31.01.2027
gleich('Ende am Samstag: Freitag davor', tag(ag('2026-01-01', '2026-07-15').freitagDavor), '2026-08-14'); // 15.08.2026
gleich('Ende am Mittwoch', an('2014-01-01', '2026-06-15').freitagDavor, null);
gleich('ohne Datum kein Ergebnis', [['', '2025-06-15'], ['2024-01-01', ''], ['kein-datum', '2025-06-15']].map(([a, b]) => rechne({ beschaeftigtSeit: a, kuendigungsDatum: b })), [null, null, null]);

for (const x of fehler) console.error('  ✗ ' + x);
console.log(`Kündigungsfrist: ${ok} Fälle grün, ${fehler.length} rot.`);
process.exit(fehler.length > 0 ? 1 : 0);
