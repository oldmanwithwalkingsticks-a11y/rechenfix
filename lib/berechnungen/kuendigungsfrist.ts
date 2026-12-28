import { parseIsoLokal, addMonateLokal, fristEndeMonate } from '../datum-lokal';

/**
 * Kündigungsfristen im Arbeitsverhältnis nach § 622 BGB. Stand: 28.12.2026, im Wortlaut gelesen
 * (https://www.gesetze-im-internet.de/bgb/__622.html).
 *
 *  Abs. 1  vier Wochen zum 15. oder zum Monatsende
 *  Abs. 2  für den Arbeitgeber länger, je nach Dauer beim Zugang der Kündigung
 *  Abs. 3  vereinbarte Probezeit, längstens sechs Monate: zwei Wochen
 *  Abs. 4  Tarifverträge dürfen von Abs. 1 bis 3 abweichen, auch nach unten
 *  Abs. 5  Arbeitsverträge dürfen verlängern; kürzer als Abs. 1 nur bei Aushilfen bis drei Monate und in Betrieben mit in
 *          der Regel höchstens 20 Arbeitnehmern (dort mindestens vier Wochen)
 *  Abs. 6  für den Arbeitnehmer darf keine längere Frist vereinbart werden als für den Arbeitgeber
 */
export type Kuendiger = 'arbeitnehmer' | 'arbeitgeber';
export type FristEinheit = 'wochen' | 'monate';
/** Zulässiger Endtag: jeder Tag, 15. oder Monatsende, nur Monats-, Quartals- oder Halbjahresende. */
export type FristTermin = 'tag' | 'mitteOderEnde' | 'monatsende' | 'quartalsende' | 'halbjahresende';
export type FristQuelle = 'arbeitsvertrag' | 'tarifvertrag';

export interface Frist {
  anzahl: number;
  einheit: FristEinheit;
  termin: FristTermin;
}

export const GRUNDFRIST: Frist = { anzahl: 4, einheit: 'wochen', termin: 'mitteOderEnde' };
export const PROBEZEIT_FRIST: Frist = { anzahl: 2, einheit: 'wochen', termin: 'tag' };
export const PROBEZEIT_MAX_MONATE = 6;
/** § 622 Abs. 2 Satz 1 BGB: Jahre beim Zugang → Monate zum Monatsende. Die Nummer im Gesetz ist die Stelle in der Liste. */
export const ARBEITGEBER_STAFFEL = [
  { abJahren: 2, monate: 1 },
  { abJahren: 5, monate: 2 },
  { abJahren: 8, monate: 3 },
  { abJahren: 10, monate: 4 },
  { abJahren: 12, monate: 5 },
  { abJahren: 15, monate: 6 },
  { abJahren: 20, monate: 7 },
] as const;
/** § 1 Abs. 1 und § 23 Abs. 1 KSchG: länger als sechs Monate beschäftigt, in der Regel mehr als zehn Arbeitnehmer. */
export const KSCHG_WARTEZEIT_MONATE = 6;
export const KSCHG_BETRIEBSGROESSE = 10;
/** § 4 Satz 1 KSchG: Klage innerhalb von drei Wochen nach Zugang der schriftlichen Kündigung. */
export const KLAGEFRIST_WOCHEN = 3;
/** § 622 Abs. 5 Satz 1 Nr. 2 BGB */
export const KLEINBETRIEB_MAX = 20;

export interface KuendigungsfristEingabe {
  kuendiger: Kuendiger;
  beschaeftigtSeit: string; // ISO date
  probezeit: boolean;
  probezeitDauer: 3 | 6; // Monate
  kuendigungsDatum: string; // ISO date, Tag des Zugangs
  /** Laut Vertrag gilt die Staffel des Arbeitgebers (§ 622 Abs. 2) auch, wenn der Arbeitnehmer kündigt. */
  staffelFuerBeide?: boolean;
  /** Frist aus dem Arbeits- oder Tarifvertrag; ohne Angabe gilt das Gesetz. */
  eigeneFrist?: Frist & { quelle: FristQuelle };
}

export interface KuendigungsfristHinweis {
  titel: string;
  text: string;
}

export interface KuendigungsfristErgebnis {
  /** Letzter Tag des Arbeitsverhältnisses, auch wenn er auf ein Wochenende fällt. */
  ende: Date;
  /** Bei einem Ende am Samstag oder Sonntag der Freitag davor, sonst null. */
  freitagDavor: Date | null;
  kuendigungsFristText: string;
  rechtsgrundlage: string;
  /** Arbeitsverhältnis hatte beim Zugang schon begonnen */
  begonnen: boolean;
  betriebszugehoerigkeitJahre: number;
  betriebszugehoerigkeitMonate: number;
  betriebszugehoerigkeitText: string;
  /** Tage von heute bis zum Ende, 0 am letzten Tag, danach null. */
  verbleibendeKalendertage: number | null;
  kuendigungsDatum: Date;
  istProbezeit: boolean;
  /** Ende nach dem Arbeitsvertrag, wenn dessen Frist hinter der gesetzlichen zurücktritt. */
  endeNachVertrag: Date | null;
  /** § 38 Abs. 1 SGB III. Nicht auf den nächsten Werktag verschoben, das sagt der Hinweis (Feiertage hängen am Bundesland). */
  arbeitsuchendBis: Date;
  /** § 4 Satz 1 KSchG, nur bei Kündigung durch den Arbeitgeber. Auch hier ohne Verschiebung. */
  klageBis: Date | null;
  hinweise: KuendigungsfristHinweis[];
}

function addDays(date: Date, days: number): Date {
  const r = new Date(date);
  r.setDate(r.getDate() + days);
  return r;
}

const endOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth() + 1, 0);

/** Nächster zulässiger Endtag ab `date` (einschließlich). */
function aufTermin(date: Date, termin: FristTermin): Date {
  if (termin === 'tag') return date;
  if (termin === 'mitteOderEnde') {
    const fuenfzehnter = new Date(date.getFullYear(), date.getMonth(), 15);
    return fuenfzehnter >= date ? fuenfzehnter : endOfMonth(date);
  }
  const schritt = termin === 'quartalsende' ? 3 : termin === 'halbjahresende' ? 6 : 1;
  const m = date.getMonth();
  return new Date(date.getFullYear(), m - (m % schritt) + schritt, 0);
}

/** Ende der Frist: Der Tag des Zugangs zählt nicht mit (§ 187 Abs. 1, § 188 Abs. 2 und 3 BGB), dann der nächste zulässige Endtag. */
export function fristEnde(zugang: Date, frist: Frist): Date {
  // W189: Monate über addMonateLokal; setMonth lief beim 31.05. + 1 Monat auf den 01.07. über.
  const frueh = frist.einheit === 'wochen' ? addDays(zugang, frist.anzahl * 7) : addMonateLokal(zugang, frist.anzahl);
  return aufTermin(frueh, frist.termin);
}

const TERMIN_TEXT: Record<FristTermin, string> = {
  tag: '',
  mitteOderEnde: ' zum 15. oder zum Monatsende',
  monatsende: ' zum Monatsende',
  quartalsende: ' zum Quartalsende',
  halbjahresende: ' zum Halbjahresende',
};

export function fristText({ anzahl, einheit, termin }: Frist): string {
  const wort = einheit === 'wochen' ? (anzahl === 1 ? 'Woche' : 'Wochen') : anzahl === 1 ? 'Monat' : 'Monate';
  return `${anzahl} ${wort}${TERMIN_TEXT[termin]}`;
}

/**
 * Setzt sich die Frist aus dem Arbeitsvertrag gegen die gesetzliche durch? Nur, wenn sie „in jedem Fall“ zu einem Ende führt,
 * das nicht früher liegt (BAG 29.01.2015, 2 AZR 280/14: sechs Monate zum Halbjahresende gegen sieben Monate zum Monatsende,
 * die gesetzliche Frist gilt). Verglichen wird deshalb jeder Zugangstag aus vier Jahren, nicht nur der eingegebene.
 */
export function vertragMindestensGleichLang(vertrag: Frist, gesetz: Frist): boolean {
  for (let i = 0; i < 1461; i++) {
    const zugang = new Date(2024, 0, 1 + i);
    if (fristEnde(zugang, vertrag) < fristEnde(zugang, gesetz)) return false;
  }
  return true;
}

/** Frist und Fundstelle für den Arbeitgeber nach vollen Jahren beim Zugang (§ 622 Abs. 1 und 2 BGB). */
export function arbeitgeberFrist(jahre: number): { frist: Frist; rechtsgrundlage: string } {
  for (let i = ARBEITGEBER_STAFFEL.length - 1; i >= 0; i--) {
    if (jahre >= ARBEITGEBER_STAFFEL[i].abJahren) {
      return {
        frist: { anzahl: ARBEITGEBER_STAFFEL[i].monate, einheit: 'monate', termin: 'monatsende' },
        rechtsgrundlage: `§ 622 Abs. 2 Satz 1 Nr. ${i + 1} BGB`,
      };
    }
  }
  return { frist: GRUNDFRIST, rechtsgrundlage: '§ 622 Abs. 1 BGB' };
}

function diffDays(a: Date, b: Date): number {
  // W187: vorher Math.floor — über die Sommerzeit-Umstellung fehlt zwischen zwei Mitternächten eine Stunde
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

function calcBetriebszugehoerigkeit(von: Date, bis: Date): { jahre: number; monate: number; text: string; totalMonate: number } {
  let jahre = bis.getFullYear() - von.getFullYear();
  let monate = bis.getMonth() - von.getMonth();
  if (bis.getDate() < von.getDate()) monate--;
  if (monate < 0) {
    jahre--;
    monate += 12;
  }
  const totalMonate = jahre * 12 + monate;

  const parts: string[] = [];
  if (jahre > 0) parts.push(`${jahre} ${jahre === 1 ? 'Jahr' : 'Jahre'}`);
  if (monate > 0 || parts.length === 0) parts.push(`${monate} ${monate === 1 ? 'Monat' : 'Monate'}`);

  return { jahre, monate, text: parts.join(', '), totalMonate };
}

/**
 * Spätester Tag für die Meldung bei der Agentur für Arbeit. § 38 Abs. 1 SGB III: drei Monate vor dem Ende; liegen zwischen
 * Kenntnis und Ende weniger als drei Monate, innerhalb von drei Tagen nach Kenntnis. Ende 30.11. → 31.08. (die drei Monate
 * September bis November liegen dazwischen). Als Kenntnis gilt hier der Tag des Zugangs.
 */
export function arbeitsuchendMeldung(zugang: Date, ende: Date): { bis: Date; dreiTage: boolean } {
  const dreiMonateVorher = addDays(addMonateLokal(addDays(ende, 1), -3), -1);
  return zugang <= dreiMonateVorher ? { bis: dreiMonateVorher, dreiTage: false } : { bis: addDays(zugang, 3), dreiTage: true };
}

const langesDatum = (d: Date) => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// W189: Maßgeblich ist die Dauer des Arbeitsverhältnisses beim Zugang der Kündigung, nicht am Ende der Frist. Beschäftigt seit
// 30.11.2021, Zugang 01.09.2026: 4 volle Jahre → 1 Monat zum Monatsende = 31.10.2026.
export function berechneKuendigungsfrist(eingabe: KuendigungsfristEingabe): KuendigungsfristErgebnis | null {
  if (!eingabe.beschaeftigtSeit || !eingabe.kuendigungsDatum) return null;

  // W189: lokale Mitternacht statt new Date(iso) (UTC), sonst lagen der 15. und der Monatsletzte „vor“ dem Fristende.
  const beschaeftigtSeit = parseIsoLokal(eingabe.beschaeftigtSeit);
  const zugang = parseIsoLokal(eingabe.kuendigungsDatum);
  if (isNaN(beschaeftigtSeit.getTime()) || isNaN(zugang.getTime())) return null;

  const heute = new Date();
  heute.setHours(0, 0, 0, 0);

  const arbeitgeber = eingabe.kuendiger === 'arbeitgeber';
  // Zugang vor dem ersten Arbeitstag: vorher „10 Monate“ Betriebszugehörigkeit (Beginn 01.05., Zugang 01.03.2026)
  const begonnen = zugang >= beschaeftigtSeit;
  const zugehoerigkeit = begonnen
    ? calcBetriebszugehoerigkeit(beschaeftigtSeit, zugang)
    : { jahre: 0, monate: 0, text: 'noch nicht begonnen', totalMonate: 0 };

  // --- Gesetzliche Frist ---
  // Letzter Probezeittag nach § 187 Abs. 2, § 188 Abs. 2 BGB: Beginn 01.02., 6 Monate → 31.07.
  const istProbezeit = eingabe.probezeit && zugang <= fristEndeMonate(beschaeftigtSeit, eingabe.probezeitDauer);
  const gesetz = istProbezeit
    ? { frist: PROBEZEIT_FRIST, rechtsgrundlage: '§ 622 Abs. 3 BGB' }
    : arbeitgeberFrist(arbeitgeber || eingabe.staffelFuerBeide ? zugehoerigkeit.jahre : 0);
  const staffelLautVertrag = !istProbezeit && !arbeitgeber && !!eingabe.staffelFuerBeide && gesetz.frist !== GRUNDFRIST;

  let ende = fristEnde(zugang, gesetz.frist);
  let kuendigungsFristText = fristText(gesetz.frist) + (istProbezeit ? ' (Probezeit)' : '');
  let rechtsgrundlage = staffelLautVertrag ? `Arbeitsvertrag, Staffel wie ${gesetz.rechtsgrundlage}` : gesetz.rechtsgrundlage;
  let endeNachVertrag: Date | null = null;
  const hinweise: KuendigungsfristHinweis[] = [];

  // --- Frist aus dem Vertrag ---
  const eigene = eingabe.eigeneFrist;
  if (eigene) {
    const endeEigene = fristEnde(zugang, eigene);
    if (eigene.quelle === 'tarifvertrag') {
      ende = endeEigene;
      kuendigungsFristText = `${fristText(eigene)} (Tarifvertrag)`;
      rechtsgrundlage = 'Tarifvertrag (§ 622 Abs. 4 BGB)';
    } else if (vertragMindestensGleichLang(eigene, gesetz.frist)) {
      ende = endeEigene;
      kuendigungsFristText = `${fristText(eigene)} (Arbeitsvertrag)`;
      rechtsgrundlage = 'Arbeitsvertrag (§ 622 Abs. 5 Satz 3 BGB)';
      if (!arbeitgeber) {
        hinweise.push({
          titel: 'Frist im Vertrag',
          text: 'Für Sie darf keine längere Frist vereinbart sein als für den Arbeitgeber (§ 622 Abs. 6 BGB). Steht das anders im Vertrag, ist die Klausel unwirksam.',
        });
      }
    } else {
      endeNachVertrag = endeEigene;
      const ausnahme = arbeitgeber && zugehoerigkeit.jahre >= ARBEITGEBER_STAFFEL[0].abJahren
        ? ''
        : ` Ausnahmen gibt es für Aushilfen in den ersten drei Monaten und für Betriebe mit höchstens ${KLEINBETRIEB_MAX} Arbeitnehmern, dort mit mindestens vier Wochen. Dann gilt das Datum aus dem Vertrag.`;
      hinweise.push({
        titel: 'Frist im Vertrag',
        text: `Nach „${fristText(eigene)}“ wäre das Ende am ${langesDatum(endeEigene)}. Im Arbeitsvertrag zählt eine Frist nur, wenn sie an keinem Tag des Jahres zu einem früheren Ende führt als die gesetzliche (§ 622 Abs. 5 BGB; Bundesarbeitsgericht, 2 AZR 280/14). Gerechnet ist deshalb mit der gesetzlichen Frist.${ausnahme}`,
      });
    }
  }

  // --- Hinweise ---
  if (!begonnen) {
    hinweise.push({
      titel: 'Kündigung vor dem ersten Arbeitstag',
      text: 'Die Frist läuft im Zweifel schon ab dem Zugang, nicht erst ab dem ersten Arbeitstag (Bundesarbeitsgericht, 2 AZR 324/03). Der Vertrag kann etwas anderes regeln oder die Kündigung vor Arbeitsbeginn ausschließen.',
    });
  }

  const klageBis = arbeitgeber ? addDays(zugang, KLAGEFRIST_WOCHEN * 7) : null;
  if (klageBis) {
    hinweise.push({
      titel: 'Klagefrist',
      text: `Wer sich gegen die Kündigung wehren will, muss innerhalb von drei Wochen nach dem Zugang beim Arbeitsgericht klagen, hier bis ${langesDatum(klageBis)} (§ 4 KSchG). Ist das ein Samstag, Sonntag oder Feiertag, genügt der nächste Werktag (§ 222 Abs. 2 ZPO). Danach gilt sie als wirksam (§ 7 KSchG), auch in kleinen Betrieben.`,
    });
    // „länger als sechs Monate“: ab dem Tag nach sechs vollen Monaten. Vorher `> 6`, also erst ab sieben Monaten.
    if (begonnen && zugehoerigkeit.totalMonate >= KSCHG_WARTEZEIT_MONATE) {
      hinweise.push({
        titel: 'Kündigungsschutz',
        text: `Nach mehr als sechs Monaten im Betrieb braucht der Arbeitgeber einen anerkannten Grund, wenn er in der Regel mehr als ${KSCHG_BETRIEBSGROESSE} Arbeitnehmer beschäftigt (§§ 1, 23 KSchG).`,
      });
    }
  }

  hinweise.push({
    titel: 'Schriftform',
    text: 'Die Kündigung muss auf Papier mit Originalunterschrift erfolgen, egal von welcher Seite (§ 623 BGB). E-Mail, SMS, Messenger oder ein Gespräch genügen nicht.',
  });

  const meldung = arbeitsuchendMeldung(zugang, ende);
  hinweise.push({
    titel: 'Arbeitsuchend melden',
    text: meldung.dreiTage
      ? `Bis zum Ende bleiben weniger als drei Monate. Melden Sie sich deshalb innerhalb von drei Tagen, nachdem Sie davon erfahren haben, bei der Agentur für Arbeit, hier bis ${langesDatum(meldung.bis)} (§ 38 SGB III). Ist das ein Samstag, Sonntag oder Feiertag, genügt der nächste Werktag (§ 26 Abs. 3 SGB X). Sonst droht beim Arbeitslosengeld eine Sperrzeit von einer Woche.`
      : `Melden Sie sich spätestens drei Monate vor dem Ende bei der Agentur für Arbeit, hier bis ${langesDatum(meldung.bis)} (§ 38 SGB III). Sonst droht beim Arbeitslosengeld eine Sperrzeit von einer Woche.`,
  });

  if (!arbeitgeber) {
    hinweise.push({
      titel: 'Arbeitslosengeld',
      text: 'Wer selbst kündigt, ohne einen wichtigen Grund zu haben, bekommt in der Regel zwölf Wochen lang kein Arbeitslosengeld (§ 159 SGB III).',
    });
  }

  const wochentag = ende.getDay();
  const tageBisEnde = diffDays(ende, heute);

  return {
    ende,
    freitagDavor: wochentag === 6 ? addDays(ende, -1) : wochentag === 0 ? addDays(ende, -2) : null,
    kuendigungsFristText,
    rechtsgrundlage,
    begonnen,
    betriebszugehoerigkeitJahre: zugehoerigkeit.jahre,
    betriebszugehoerigkeitMonate: zugehoerigkeit.monate,
    betriebszugehoerigkeitText: zugehoerigkeit.text,
    verbleibendeKalendertage: tageBisEnde >= 0 ? tageBisEnde : null,
    kuendigungsDatum: zugang,
    istProbezeit,
    endeNachVertrag,
    arbeitsuchendBis: meldung.bis,
    klageBis,
    hinweise,
  };
}
