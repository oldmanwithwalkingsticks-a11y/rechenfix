/**
 * Elterngeld nach dem Bundeselterngeld- und Elternzeitgesetz (BEEG), geltendes Recht bis zur geplanten Reform für
 * Geburten ab 01.11.2027 (Termin elterngeld-reform-2027). Wortlaut gelesen am 27.12.2026, Stand Gesetz vom 22.12.2025
 * (BGBl. 2025 I Nr. 370): https://www.gesetze-im-internet.de/beeg/
 *
 * Bis 27.12.2026 halbierte der Rechner beim ElterngeldPlus den Betrag selbst. § 4a Abs. 2 BEEG halbiert aber nur die
 * Obergrenze; bei Teilzeit war das Ergebnis deshalb bis zur Hälfte zu niedrig. scripts/verify-elterngeld.ts rechnet jetzt
 * gegen die Beispiele des Familienportals.
 */

export type ElterngeldVariante = 'basis' | 'plus';

/**
 * § 1 Abs. 8 BEEG: Über diesem zu versteuernden Einkommen gibt es kein Elterngeld, für Paare (Summe beider) und
 * Alleinerziehende gleich. Maßgeblich ist der Geburtstag (§ 28 Abs. 5): Der Betrag gilt für Kinder, die ab dem 01.04.2025
 * geboren sind, nicht für alle, die gerade Elterngeld beziehen. Stand: 27.12.2026.
 */
export const ELTERNGELD_EINKOMMENSGRENZE_2026 = 175_000;

/** § 28 Abs. 5 BEEG: Grenze für Geburten vom 01.04.2024 bis 31.03.2025, ebenfalls für alle gleich. Stand: 27.12.2026. */
export const ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024 = 200_000;

/** § 2 Abs. 3 Satz 2 BEEG: Beim Einkommensunterschied zählen vom Netto vor der Geburt höchstens 2.770 €. Stand: 27.12.2026. */
export const ELTERNGELD_VORGEBURT_DECKEL_2026 = 2_770;

/** Beträge im Monat nach § 2 Abs. 1 und 4, § 2a Abs. 1 und 4 und § 4a Abs. 2 BEEG. Stand: 27.12.2026. */
export const ELTERNGELD_BETRAEGE = {
  basis: { mindestens: 300, hoechstens: 1_800, geschwisterMindestens: 75, jeWeiteresKind: 300 },
  plus: { mindestens: 150, hoechstens: 900, geschwisterMindestens: 37.5, jeWeiteresKind: 150 },
} as const;

/** § 4 Abs. 3 und 4 BEEG: Monate je Elternteil und für das Paar mit Partnermonaten; ein Basismonat sind zwei Plus-Monate. */
export const ELTERNGELD_MONATE = {
  basis: { elternteil: 12, paar: 14 },
  plus: { elternteil: 24, paar: 28 },
} as const;

export interface ElterngeldEingabe {
  nettoVorGeburt: number;
  nettoDanach: number;
  variante: ElterngeldVariante;
  /** Kinder, die bei dieser Geburt zur Welt kamen (1 = keine Mehrlinge). */
  kinder: number;
  geschwisterbonus: boolean;
  /** Mutter, die nach der Geburt Mutterschaftsgeld der Krankenkasse oder den Zuschuss des Arbeitgebers bekommt. */
  mutterschaftsgeld: boolean;
  /** Zu versteuerndes Jahreseinkommen, bei Paaren die Summe beider. `null` oder `undefined`: keine Anspruchsprüfung. */
  zvE?: number | null;
}

export interface ElterngeldErgebnis {
  monatlich: number;
  /** Elterngeld im Monat ohne Zuschläge. */
  basisBetrag: number;
  geschwisterbonusBetrag: number;
  mehrlingszuschlag: number;
  /** Prozentsatz nach § 2 Abs. 1 und 2 BEEG, z. B. 65. */
  ersatzrate: number;
  /** Netto vor der Geburt; mit Einkommen danach der Unterschied, dann zählen vom Netto vorher höchstens 2.770 €. */
  relevantesEinkommen: number;
  /** Prozentsatz × relevantesEinkommen, vor Mindestbetrag und Obergrenze. */
  ausUnterschied: number;
  /** Höchstbetrag im Monat ohne Zuschläge: 1.800 €, beim ElterngeldPlus das halbe Basiselterngeld ohne Einkommen danach. */
  obergrenze: number;
  /** Welche Grenze den Betrag bestimmt. */
  begrenztDurch: 'mindestbetrag' | 'obergrenze' | null;
  /** Monate, für die ein Elternteil Elterngeld ausgezahlt bekommt. */
  monateElternteil: number;
  /** Dieselbe Zahl für das Paar mit Partnermonaten. */
  monatePaar: number;
  /** Lebensmonate mit Mutterschaftsgeld, sie zählen als Basiselterngeld-Monate der Mutter; 0 ohne Mutterschaftsgeld. */
  mutterschaftsMonate: number;
  gesamtEinElternteil: number;
  /** Paar mit Partnermonaten, gleiches Netto beider angenommen: Die Partnermonate richten sich nach dem anderen Elternteil. */
  gesamt: number;
  /** Zu versteuerndes Einkommen über der Grenze (§ 1 Abs. 8 BEEG). Die Beträge gelten dann nicht. */
  anspruchAusgeschlossen: boolean;
}

const cent = (euro: number) => Math.round(Math.round(euro * 1e6) / 1e4) / 100;

/**
 * Prozentsatz nach § 2 Abs. 1 und 2 BEEG als Anteil. Er richtet sich immer nach dem Netto VOR der Geburt: 67 % von 1.000
 * bis 1.200 €; darunter 0,1 Prozentpunkte mehr je volle 2 €, höchstens 100 %; darüber 0,1 Prozentpunkte weniger je volle
 * 2 €, mindestens 65 % (ab 1.240 €).
 */
export function berechneErsatzrate(nettoVorGeburt: number): number {
  const promille = nettoVorGeburt < 1000
    ? Math.min(1000, 670 + Math.floor((1000 - nettoVorGeburt) / 2))
    : Math.max(650, 670 - Math.max(0, Math.floor((nettoVorGeburt - 1200) / 2)));
  return promille / 1000;
}

/**
 * Lebensmonate mit Mutterschaftsgeld nach der Geburt: Acht Wochen Schutzfrist reichen in den zweiten Lebensmonat, zwölf
 * Wochen bei Mehrlingen (§ 3 Abs. 2 MuSchG) in den dritten. Ein angefangener Monat zählt ganz (§ 4 Abs. 4 Satz 3 BEEG).
 */
export function monateMitMutterschaftsgeld(kinder: number): number {
  return kinder > 1 ? 3 : 2;
}

export function berechneElterngeld(eingabe: ElterngeldEingabe): ElterngeldErgebnis | null {
  const { nettoVorGeburt, nettoDanach, variante, kinder, geschwisterbonus, mutterschaftsgeld, zvE } = eingabe;
  if (!(nettoVorGeburt >= 0) || !(nettoDanach >= 0)) return null;

  const istPlus = variante === 'plus';
  const betraege = ELTERNGELD_BETRAEGE[variante];
  const satz = berechneErsatzrate(nettoVorGeburt);
  // § 2 Abs. 3 BEEG: Mit Einkommen nach der Geburt zählt der Unterschied, vom Netto vorher höchstens 2.770 €.
  const relevantesEinkommen = nettoDanach > 0
    ? Math.max(0, Math.min(nettoVorGeburt, ELTERNGELD_VORGEBURT_DECKEL_2026) - nettoDanach)
    : nettoVorGeburt;
  const roh = relevantesEinkommen * satz;

  // § 4a Abs. 2 BEEG: ElterngeldPlus wird wie Basiselterngeld aus dem Einkommensunterschied gerechnet und nicht halbiert.
  // Es ist nur nach oben begrenzt: auf die Hälfte des Basiselterngeldes, das ohne Einkommen nach der Geburt zustünde.
  const { mindestens, hoechstens } = ELTERNGELD_BETRAEGE.basis;
  const obergrenze = istPlus ? Math.min(hoechstens, Math.max(mindestens, nettoVorGeburt * satz)) / 2 : hoechstens;
  const grundbetrag = Math.min(obergrenze, Math.max(betraege.mindestens, roh));

  // § 2a BEEG: Geschwisterbonus 10 %, mindestens 75 € (Plus 37,50 €); Mehrlingszuschlag für jedes weitere Kind.
  const geschwisterbonusBetrag = geschwisterbonus ? Math.max(betraege.geschwisterMindestens, grundbetrag * 0.1) : 0;
  const mehrlingszuschlag = Math.max(0, kinder - 1) * betraege.jeWeiteresKind;
  const monatlich = cent(grundbetrag + geschwisterbonusBetrag + mehrlingszuschlag);

  // § 4 Abs. 4 Satz 3 BEEG: Monate mit Mutterschaftsgeld sind verbrauchte Basismonate, je einer kostet zwei Plus-Monate.
  const mutterschaftsMonate = mutterschaftsgeld ? monateMitMutterschaftsgeld(kinder) : 0;
  const ohneAuszahlung = istPlus ? mutterschaftsMonate * 2 : mutterschaftsMonate;
  const monateElternteil = ELTERNGELD_MONATE[variante].elternteil - ohneAuszahlung;
  const monatePaar = ELTERNGELD_MONATE[variante].paar - ohneAuszahlung;

  return {
    monatlich,
    basisBetrag: cent(grundbetrag),
    geschwisterbonusBetrag: cent(geschwisterbonusBetrag),
    mehrlingszuschlag,
    ersatzrate: Math.round(satz * 1000) / 10,
    relevantesEinkommen: cent(relevantesEinkommen),
    ausUnterschied: cent(roh),
    obergrenze: cent(obergrenze),
    begrenztDurch: roh < betraege.mindestens ? 'mindestbetrag' : roh > obergrenze ? 'obergrenze' : null,
    monateElternteil,
    monatePaar,
    mutterschaftsMonate,
    gesamtEinElternteil: cent(monatlich * monateElternteil),
    gesamt: cent(monatlich * monatePaar),
    anspruchAusgeschlossen: typeof zvE === 'number' && zvE > ELTERNGELD_EINKOMMENSGRENZE_2026,
  };
}

export interface ElterngeldVergleich {
  basis: ElterngeldErgebnis;
  plus: ElterngeldErgebnis;
  /** Was ElterngeldPlus einem Elternteil über die ganze Dauer mehr bringt, wenn er durchgehend gleich viel verdient. */
  mehrMitPlus: number;
}

export function berechneVergleich(eingabe: ElterngeldEingabe): ElterngeldVergleich | null {
  const basis = berechneElterngeld({ ...eingabe, variante: 'basis' });
  const plus = berechneElterngeld({ ...eingabe, variante: 'plus' });
  if (!basis || !plus) return null;
  return { basis, plus, mehrMitPlus: cent(plus.gesamtEinElternteil - basis.gesamtEinElternteil) };
}
