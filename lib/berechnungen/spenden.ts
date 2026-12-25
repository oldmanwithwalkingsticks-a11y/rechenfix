import {
  berechneEStGrund,
  berechneSoli,
  berechneKirchensteuerByBundesland,
  type Bundesland,
} from './einkommensteuer';
import { berechneGrenzsteuersatz } from './steuerprogression';

/**
 * Spenden sind höchstens bis 20 % des Gesamtbetrags der Einkünfte abziehbar, der Rest wird in die folgenden Jahre
 * übertragen (§ 10b Abs. 1 Satz 1 Nr. 1, Satz 9 EStG). Stand: 25.12.2026.
 * Quelle: https://www.gesetze-im-internet.de/estg/__10b.html
 */
export const SPENDEN_HOECHSTSATZ = 0.2;

export interface SpendenErgebnis {
  spendenbetrag: number;
  zvE: number;
  maxAbsetzbar: number;          // zvE * 0.20
  tatsaechlichAbsetzbar: number; // min(spende, maxAbsetzbar)
  grenzsteuersatz: number;       // personal marginal tax rate in %
  steuerersparnisESt: number;
  steuerersparnisSoli: number;
  steuerersparnisKiSt: number;
  steuerersparnisGesamt: number;
  effektiveKosten: number;       // spende - gesamtersparnis
  foerderquote: number;          // ersparnis / spende * 100
}

export function berechneSpendenErsparnis(
  spendenbetrag: number,
  zvE: number,
  kirchensteuer: boolean,
  bundesland: Bundesland = 'Nordrhein-Westfalen',
): SpendenErgebnis | null {
  if (spendenbetrag <= 0 || zvE <= 0) return null;

  const maxAbsetzbar = Math.round(zvE * SPENDEN_HOECHSTSATZ);
  const tatsaechlichAbsetzbar = Math.min(spendenbetrag, maxAbsetzbar);

  // Grenzsteuersatz analytisch aus dem § 32a-Tarif (Grundtarif), wie im Steuerprogressions-Rechner.
  // W177: Vorher (ESt(zvE) − ESt(zvE − 1)) × 100 — die ESt ist auf volle Euro abgerundet, die Differenz
  // ist daher 0 oder 1 € und der Satz 0 % oder 100 % (bei 50.000 € zvE: 100 % statt 35 %).
  const estVoll = berechneEStGrund(zvE, 2026);
  const grenzsteuersatz = berechneGrenzsteuersatz(zvE, false);

  // ESt-Ersparnis: ESt(zvE) − ESt(zvE − absetzbar)
  const estNachSpende = berechneEStGrund(zvE - tatsaechlichAbsetzbar, 2026);
  const steuerersparnisESt = estVoll - estNachSpende;

  // Soli-Ersparnis: Differenz der Soli-Beträge (Milderungszone korrekt, § 4 SolzG).
  // Nicht pauschal 5,5 % der ESt-Ersparnis — bei zvE knapp über Freigrenze ignoriert
  // die Pauschale, dass der Soli vor/nach Spende unter der Freigrenze liegen kann.
  const soliVoll = berechneSoli(estVoll, false, 2026);
  const soliNachSpende = berechneSoli(estNachSpende, false, 2026);
  const steuerersparnisSoli = Math.round((soliVoll - soliNachSpende) * 100) / 100;

  // KiSt-Ersparnis: Differenz über Bundesland-abhängigen Satz (8 % BY/BW, 9 % sonst)
  const kistVoll = kirchensteuer ? berechneKirchensteuerByBundesland(estVoll, bundesland) : 0;
  const kistNachSpende = kirchensteuer ? berechneKirchensteuerByBundesland(estNachSpende, bundesland) : 0;
  const steuerersparnisKiSt = Math.round((kistVoll - kistNachSpende) * 100) / 100;

  const steuerersparnisGesamt = Math.round(
    (steuerersparnisESt + steuerersparnisSoli + steuerersparnisKiSt) * 100,
  ) / 100;

  const effektiveKosten = Math.round((spendenbetrag - steuerersparnisGesamt) * 100) / 100;

  const foerderquote = spendenbetrag > 0
    ? Math.round((steuerersparnisGesamt / spendenbetrag) * 10000) / 100
    : 0;

  return {
    spendenbetrag,
    zvE,
    maxAbsetzbar,
    tatsaechlichAbsetzbar,
    grenzsteuersatz,
    steuerersparnisESt,
    steuerersparnisSoli,
    steuerersparnisKiSt,
    steuerersparnisGesamt,
    effektiveKosten,
    foerderquote,
  };
}
