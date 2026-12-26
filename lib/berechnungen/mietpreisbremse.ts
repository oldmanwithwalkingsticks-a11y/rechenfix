/**
 * Mietpreisbremse-Berechnung gemäß BGB § 556d.
 *
 * Quellen:
 *   - § 556d BGB (zulässige Wiedervermietungsmiete: max. 110 % der ortsüblichen
 *     Vergleichsmiete in angespannten Wohnungsmärkten):
 *     https://www.gesetze-im-internet.de/bgb/__556d.html
 *   - § 556e Abs. 1 BGB (höhere Vormiete: zulässig bis zu ihrer Höhe, nicht darüber; Minderungen und
 *     Erhöhungen aus dem letzten Jahr des Vormieters zählen nicht)
 *   - § 556f BGB (Ausnahmen: nach dem 01.10.2014 erstmals genutzt und vermietet; erste Vermietung nach
 *     umfassender Modernisierung, Investition ≥ 1/3 eines vergleichbaren Neubaus)
 *   - § 549 Abs. 2 und 3 BGB (Wohnraum zum vorübergehenden Gebrauch, möbliertes Zimmer in der Wohnung des
 *     Vermieters, Studenten- und Jugendwohnheime). Eine möblierte Wohnung allein ist keine Ausnahme.
 *   - § 556g BGB (qualifizierter Auskunftsanspruch des Mieters; Rückforderung nur
 *     nach Rüge — innerhalb von 30 Monaten nach Mietbeginn und bei laufendem Vertrag
 *     rückwirkend ab Mietbeginn, sonst ab Zugang der Rüge; Abs. 2 seit 01.04.2020, W181)
 *
 * Stand: 2026 (Mietpreisbremse-Verlängerung bis 31.12.2029 durch das Gesetz zur
 * Änderung der Regelungen über die zulässige Miethöhe bei Mietbeginn,
 * BT-Drs. 21/322 i.d.F. 21/631, Bundestag 26.06.2025, Bundesrat 11.07.2025).
 *
 * Welle 5 Track-A Block-C C1 (04.05.2026) — Lib-Extraktion aus
 * MietpreisbremseRechner.tsx (Welle-2-Pattern). Component zuvor KEINE-LIB mit
 * 7-Output-`useMemo`-Block (Z. 31–48 Pre-Refactor). Mietspiegel-Pattern (a):
 * Vergleichsmiete als User-Eingabe, keine PLZ-/Ortsteil-Tabelle.
 *
 * L-35-Disziplin (dokumentierte Lib-Vereinfachungen ggü. Konfig-Erklärtext +
 * BGB-Norm):
 *   - § 556e Abs. 1 BGB seit 26.12.2026 als Wert: `vormiete` hebt die Obergrenze an, die Bremse greift
 *     weiter. Vorher hieß es bei höherer Vormiete „greift nicht“, auch wenn die Miete darüber lag.
 *     § 556e Abs. 2 (Modernisierung in den letzten drei Jahren) ist NICHT modelliert
 *   - § 556f BGB Erstbezug-Datum NICHT geprüft; nur boolean-Ausnahme
 *     („Neubau (Erstbezug nach 01.10.2014)")
 *   - § 556f BGB 1/3-Modernisierungs-Schwelle NICHT berechnet; nur boolean-
 *     Ausnahme („Umfassende Modernisierung")
 *   - § 559 BGB Modernisierungszuschlag (8 % p. a. der Modernisierungskosten)
 *     NICHT modelliert — kein Eingabe-Feld in der Component, getrennter Rechner-
 *     Slot wäre Out-of-Scope für Mietpreisbremse-Domäne
 *   - § 556g BGB Auskunftsanspruch / Rüge-Wirkung NICHT modelliert (Erklärtext-
 *     only in der UI)
 *   - § 556d Abs. 2 BGB BL-Verordnungs-Geltungsbereich NICHT als BL-Tabelle
 *     modelliert; einfacher User-Toggle „Mietpreisbremse gilt am Ort?"
 *   - § 549 BGB nur als boolean-Ausnahme; Möblierungszuschlag NICHT modelliert
 */

/**
 * § 556d Abs. 1 BGB: zulässiger Aufschlag auf die ortsübliche Vergleichsmiete.
 * 10 % entspricht Multiplikator 1,10.
 */
export const MIETPREISBREMSE_AUFSCHLAG_PROZENT = 0.10;

/** Multiplikator-Form (1 + Aufschlag) für die Höchstmiete-Berechnung. */
export const MIETPREISBREMSE_FAKTOR = 1 + MIETPREISBREMSE_AUFSCHLAG_PROZENT;

/** Trivial-kalendarisch für die Jahres-Hochrechnung der Überhöhung. */
const MONATE_PRO_JAHR = 12;

/** 'par549' = Zimmer in der Wohnung des Vermieters, vorübergehender Gebrauch, Wohnheim (§ 549 Abs. 2 und 3 BGB) */
export type MietpreisbremseAusnahme = 'keine' | 'neubau' | 'modernisierung' | 'vormiete' | 'par549';

export interface MietpreisbremseEingabe {
  /** Ortsübliche Vergleichsmiete laut Mietspiegel (€/m² kalt). */
  vergleichsmiete: number;
  /** Tatsächlich vereinbarte Kaltmiete (€/m²). */
  aktuelleMiete: number;
  /** Wohnfläche der Wohnung (m²). */
  wohnflaeche: number;
  /**
   * Mietpreisbremse gilt am Ort (Landesverordnung § 556d Abs. 2 BGB).
   * False → kein Schutz, max-Berechnung wird trotzdem zur Information ausgewiesen.
   */
  giltBremse: boolean;
  /**
   * Ausnahme-Tatbestand. 'keine' = Bremse greift voll, 'vormiete' = Bremse greift mit der Vormiete als
   * Obergrenze; alle anderen Werte setzen `greiftBremse` auf false.
   */
  ausnahme: MietpreisbremseAusnahme;
  /** Miete des Vormieters (€/m² kalt); zählt nur bei `ausnahme: 'vormiete'`. */
  vormiete?: number;
}

export interface MietpreisbremseErgebnis {
  /** Zulässige Höchstmiete pro m²: Vergleichsmiete × 1,10 oder die höhere Vormiete (§ 556e Abs. 1 BGB). */
  maxProM2: number;
  /** Zulässige Höchstmiete pro Monat (maxProM2 × Wohnfläche). */
  maxMonat: number;
  /** Tatsächliche Kaltmiete pro Monat (aktuelleMiete × Wohnfläche). */
  istMonat: number;
  /** Überhöhung pro m² (geclampt auf 0). */
  ueberhoehungProM2: number;
  /** Überhöhung pro Monat (€). */
  ueberhoehungMonat: number;
  /** Hochrechnung Überhöhung pro Jahr (× 12). */
  ueberhoehungJahr: number;
  /**
   * Bremse greift effektiv:
   * `giltBremse === true` und keine Ausnahme außer der höheren Vormiete. Wenn false, ist die
   * Überhöhungs-Information nur akademisch (Vermieter darf höher gehen).
   */
  greiftBremse: boolean;
}

/**
 * Berechnet die zulässige Höchstmiete und ggf. die Überhöhung gegenüber der
 * Mietpreisbremse-Grenze.
 *
 * Reine Wert-Funktion: keine Validierung negativer Werte (Component clampt
 * Eingabe-Felder auf ≥ 0 via `parseDeutscheZahl`).
 */
export function berechneMietpreisbremse(
  eingabe: MietpreisbremseEingabe,
): MietpreisbremseErgebnis {
  const { vergleichsmiete, aktuelleMiete, wohnflaeche, giltBremse, ausnahme } = eingabe;

  const grenze = vergleichsmiete * MIETPREISBREMSE_FAKTOR;
  const maxProM2 = ausnahme === 'vormiete' ? Math.max(grenze, eingabe.vormiete ?? 0) : grenze;
  const ueberhoehungProM2 = Math.max(0, aktuelleMiete - maxProM2);
  const maxMonat = maxProM2 * wohnflaeche;
  const istMonat = aktuelleMiete * wohnflaeche;
  const ueberhoehungMonat = ueberhoehungProM2 * wohnflaeche;
  const ueberhoehungJahr = ueberhoehungMonat * MONATE_PRO_JAHR;
  const greiftBremse = giltBremse && (ausnahme === 'keine' || ausnahme === 'vormiete');

  return {
    maxProM2,
    maxMonat,
    istMonat,
    ueberhoehungProM2,
    ueberhoehungMonat,
    ueberhoehungJahr,
    greiftBremse,
  };
}
