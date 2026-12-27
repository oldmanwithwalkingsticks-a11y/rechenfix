import type { RechnerConfig } from './types';
import { MIETREFORM_INDEX, MIETREFORM_QUELLE, MIETREFORM_STAND } from '@/lib/mietrechtsreform';
import { ARBEITSPREIS_DURCHSCHNITT, ARBEITSPREIS_NEUKUNDEN, typischeJahreskosten, arbeitspreisAusMischpreis } from '@/lib/berechnungen/stromvergleich';
import { getStrompreis, STROMPREIS_META, STROMSTEUER, STROMWECHSEL_BNETZA, OEKOSTROM_BNETZA, STROMMIX_CO2 } from '@/lib/berechnungen/strompreis';
import { HAUSHALTSVERBRAUCH, HAUSHALTSVERBRAUCH_ALLE, VERBRAUCHSANTEILE, VERBRAUCH_WOHNFORM, BDEW_VERBRAUCH_QUELLE, BDEW_WOHNFORM_QUELLE } from '@/lib/berechnungen/stromverbrauch';
import { LADEPREISE } from '@/lib/berechnungen/ladepreise-parameter';
import { EEG_2027 } from '@/lib/berechnungen/eeg-einspeiseverguetung';
import { BEG_FOERDERUNG_2026 } from '@/lib/berechnungen/beg-foerderung';
import { berechneHeizkosten, vergleicheHeizkosten, type Energietraeger, type HeizvergleichZeile } from '@/lib/berechnungen/heizkosten';
import { berechneWaermepumpe, STARTKOSTEN_ALT, waermepumpeStart, type WaermepumpeEingabe } from '@/lib/berechnungen/waermepumpe';
import {
  CO2_JE_KWH, CO2_PREIS, co2Aufschlag, ERDWAERME_ANSCHAFFUNG, FERNWAERME_AGFW, GAS_NEUVERTRAG, GASHEIZUNG_NETTO, gasheizungBrutto,
  HEIZ_QUELLEN, HEIZOEL_2026, HEIZPREIS, HEIZPREIS_ZULETZT, JAZ_GEMESSEN, JAZ_PLANUNG, NUTZUNGSGRAD, PELLETS_2026, PREISE_BNETZA,
  VERBRAUCH_BAUJAHR, VERBRAUCH_GAS, WAERMEVERBRAUCH, wartungJahr, WP_ANGEBOTE, WP_ANSCHAFFUNG,
} from '@/lib/berechnungen/heizpreise';

// Stromvergleich (W182): Beispielwerte aus der Strompreis-SSOT. BDEW-Mittel und Neukundentarif sind
// Mischpreise inkl. Grundpreis; der Rechner zerlegt sie in Arbeitspreis + 10 €/Monat.
const SV_FMT = (n: number, d = 2) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const SV_DS = typischeJahreskosten(2500);
const SV_NK = Math.round((2500 * ARBEITSPREIS_NEUKUNDEN + 12000)) / 100;
// Stromkosten-Rechner (W182): BDEW-Mittel 37 ct inkl. Grundpreis = Arbeitspreis SK_AP + 12 €/Monat.
const SK_AP = arbeitspreisAusMischpreis(getStrompreis('durchschnitt_bdew'), 12);
const SK = (kwh: number) => Math.round(kwh * SK_AP + 14400) / 100;
// Stand und ungerundeter Wert der BDEW-Strompreisanalyse, damit eine neue Ausgabe nur in strompreis.ts eingetragen wird.
const BDEW_STAND = STROMPREIS_META.stand.split('-').reverse().join('/');
const BDEW_GENAU = SV_FMT(STROMPREIS_META.durchschnittGenau, 1);
const VERIVOX_STAND = STROMPREIS_META.standNeukunden.split('-').reverse().join('/');
// Stromverbrauch und Wechselersparnis: Zahlen der Texte aus stromverbrauch.ts und STROMWECHSEL_BNETZA.
const KWH = (n: number) => SV_FMT(n, 0);
const [HV1, HV2, HV3, HV4] = HAUSHALTSVERBRAUCH;
const WOHNFORM2 = VERBRAUCH_WOHNFORM[1];
const PREIS_GV = getStrompreis('grundversorgung');
const PREIS_NK = getStrompreis('neukunden_festpreis');
const anteil = (i: number) => SV_FMT(VERBRAUCHSANTEILE[i].prozent, 0);
/** Ersparnis in Euro bei ct/kWh Unterschied und dem Verbrauch der Bundesnetzagentur (3.500 kWh). */
const proJahr = (ct: number, kwh: number = STROMWECHSEL_BNETZA.verbrauch) => SV_FMT((ct * kwh) / 100, 0);
const WB = STROMWECHSEL_BNETZA;
const GV_ZU_ANDEREN = WB.grundversorgung - WB.andererLieferant;
const GV_ZU_SONDERVERTRAG = WB.grundversorgung - WB.sondervertragGrundversorger;
// Beispiel „Ersparnis durch einen Wechsel“: beide Mischpreise als Arbeitspreis + 10 €/Monat Grundpreis.
const WX_KWH = 3000;
const WX_ALT = arbeitspreisAusMischpreis(PREIS_GV);
const WX_NEU = arbeitspreisAusMischpreis(PREIS_NK);
const wxKosten = (ap: number) => (WX_KWH * ap) / 100 + 120;
const WX_DIFF = wxKosten(WX_ALT) - wxKosten(WX_NEU);

// Photovoltaik: Beispiele mit dem Satz des EEG 2027 und dem Neukundentarif, gerechnet wie im Rechner
// (Wartung 1,5 % der Investition im Jahr).
const EEG27 = SV_FMT(EEG_2027.verguetung, 1);
const PV_STROM = getStrompreis('neukunden_festpreis');
const pvErsparnis = (kwh: number) => SV_FMT((kwh * PV_STROM) / 100, 0);
const pvEinspeisung = (kwh: number) => SV_FMT((kwh * EEG_2027.verguetung) / 100, 0);
const pvNutzen = (eigen: number, einspeisung: number) => (eigen * PV_STROM + einspeisung * EEG_2027.verguetung) / 100;
const pvJahre = (investition: number, nutzen: number) => SV_FMT(investition / (nutzen - 0.015 * investition), 0);
const auf10 = (n: number) => SV_FMT(Math.round(n / 10) * 10, 0);

// Heizkosten- und Wärmepumpen-Rechner: jede Zahl der Texte aus heizpreise.ts, heizkosten.ts und waermepumpe.ts.
const HZ1 = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const HZE = (n: number) => SV_FMT(n, 0);
const HZP = (anteil: number) => `${Math.round(anteil * 100)} %`;
/** Ein € je m² oder Monat mit zwei Nachkommastellen, wie im Rechner. */
const HZ2 = (n: number) => SV_FMT(n, 2);
/** Beschlossene Indexbremse (§ 557b Abs. 4 BGB in der Fassung der BT-Drs. 21/9936): über 3 % im Jahr zählt nur die Hälfte. */
const mietreformAnstieg = (prozent: number) => (prozent <= 3 ? prozent : 3 + (prozent - 3) / 2);
const HK100 = Object.fromEntries(
  vergleicheHeizkosten(100, VERBRAUCH_GAS, 'gas').map((zeile) => [zeile.key, zeile]),
) as Record<Energietraeger, HeizvergleichZeile>;
const HK_TRAEGER: Energietraeger[] = ['gas', 'oel', 'fernwaerme', 'waermepumpe', 'pellets'];
const HK_GAS80 = berechneHeizkosten({ wohnflaeche: 80, energietraeger: 'gas', verbrauchProQm: VERBRAUCH_GAS, preisProKwh: HEIZPREIS.gas })!;
const HK_GAS100 = berechneHeizkosten({ wohnflaeche: 100, energietraeger: 'gas', verbrauchProQm: VERBRAUCH_GAS, preisProKwh: HEIZPREIS.gas })!;
const HK_WP120 = berechneHeizkosten({
  wohnflaeche: 120, energietraeger: 'waermepumpe', verbrauchProQm: HK100.waermepumpe.verbrauchProQm, preisProKwh: HEIZPREIS.waermepumpe,
})!;
/** € je m² für einen Gasverbrauch in kWh/m². */
const hkGasJeQm = (verbrauch: number) => (verbrauch * HEIZPREIS.gas) / 100;
/** CO₂ in Tonnen für 100 m². */
const hkCo2 = (t: Energietraeger) => HZ1((HK100[t].verbrauchProQm * 100 * CO2_JE_KWH[t]) / 1000);
const BEG = BEG_FOERDERUNG_2026;

const WPS = waermepumpeStart();
const wpBeispiel = (abweichung: Partial<WaermepumpeEingabe> = {}) => berechneWaermepumpe({ ...WPS, ...abweichung })!;
const WPB = wpBeispiel();
const wpFoerder = (prozent: number) => wpBeispiel({ foerderungProzent: prozent });
const WP30 = wpFoerder(BEG.grundfoerderung);
const WP70 = wpFoerder(BEG.maxGesamtfoerderung);
const WP80 = wpFoerder(BEG.maxGesamtfoerderungNiedrigesEinkommen);
const wpJahre = (n: number) => HZE(n);
/** Jahresarbeitszahl, ab der eine Kilowattstunde Wärme aus der Wärmepumpe weniger kostet als aus der Gasheizung. */
const wpGleichstand = (strom: number) => HZ1((strom / HEIZPREIS.gas) * NUTZUNGSGRAD.gas);
const wpPlan = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const JAZ_LUFT = JAZ_GEMESSEN.luft;
const JAZ_ERDE = JAZ_GEMESSEN.erdreich;
const wpZuschuss = (prozent: number) => HZE((BEG.maxFoerderfaehigeKosten_einheit1 * prozent) / 100);
const [BEG_STUFE1, BEG_STUFE2, BEG_STUFE3] = BEG.einkommensbonusStufen;

const SM_KG = STROMMIX_CO2.kgJeKwh.toLocaleString('de-DE');

export const wohnenRechner: RechnerConfig[] = [
  {
    slug: 'stromkosten-rechner',
    letzteAktualisierung: '2026-12-26',
    quellen: [
      { titel: `BDEW-Strompreisanalyse ${BDEW_STAND} (Bundesverband der Energie- und Wasserwirtschaft)`, url: 'https://www.bdew.de/service/daten-und-grafiken/bdew-strompreisanalyse/', hinweis: `Durchschnittlicher Haushaltsstrompreis ${BDEW_GENAU} ct/kWh, Preiszusammensetzung, Referenzverbrauch 3.500 kWh/Jahr.` },
      { titel: 'Verivox: Strompreisentwicklung', url: 'https://www.verivox.de/strom/strompreisentwicklung/', hinweis: 'Preise für Neukunden seit 2025, 4.000 kWh/Jahr inkl. Grundpreis (abgerufen 22.12.2026)' },
      { titel: 'Bundesnetzagentur (BNetzA): Netzentgelte und Strommarkt', url: 'https://www.bundesnetzagentur.de/DE/Vportal/Energie/start.html' },
      { titel: `§ 3 StromStG: Stromsteuer (Regelsatz ${SV_FMT(STROMSTEUER.regelsatz)} ct/kWh)`, url: 'https://www.gesetze-im-internet.de/stromstg/__3.html' },
      { titel: 'Haushaltsbegleitgesetz 2027 (BGBl. 2026 I Nr. 393)', url: 'https://www.recht.bund.de/bgbl/1/2026/393/VO.html', hinweis: `Art. 15: Stromsteuer ${SV_FMT(STROMSTEUER.satz2027, 1)} ct/kWh vom 01.01. bis 31.12.2027 (§ 16 Abs. 2 StromStG); Art. 17: Lieferanten müssen die Senkung in der Abrechnung berücksichtigen.` },
      { ...BDEW_VERBRAUCH_QUELLE, hinweis: 'Durchschnitt nach Haushaltsgröße und Anteile der Geräte, 6.657 Haushalte.' },
      { ...BDEW_WOHNFORM_QUELLE, hinweis: 'Verbrauch in Wohnung und Haus, mit und ohne elektrisches Warmwasser, Folien 24 bis 39.' },
      { ...STROMWECHSEL_BNETZA.quelle, hinweis: `Preise nach Vertragsart am ${WB.stichtag} und Ersparnis der Wechsler.` },
      { titel: '§ 20a EnWG: Lieferantenwechsel', url: 'https://www.gesetze-im-internet.de/enwg_2005/__20a.html', hinweis: 'Der Wechsel darf keine zusätzlichen Kosten verursachen.' },
      { titel: '§ 20 StromGVV: Kündigung der Grundversorgung', url: 'https://www.gesetze-im-internet.de/stromgvv/__20.html', hinweis: 'Zwei Wochen Frist, keine gesonderten Entgelte.' },
    ],
    zeigtAuthorBio: true,
    titel: 'Stromkostenrechner',
    beschreibung: 'Stromkosten berechnen: Jahresverbrauch, Arbeitspreis und Grundpreis — mit Haushaltsgröße-Schnellwahl.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Stromkostenrechner 2026 — Verbrauch & Tarif',
    metaDescription: 'Stromkosten berechnen ✓ Nach Verbrauch & Tarif ✓ Pro Tag, Monat, Jahr ✓ Mit Verbrauchstabelle ✓ Kostenlos. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['stromkosten rechner', 'stromkosten berechnen', 'stromverbrauch kosten', 'strompreis rechner', 'kwh kosten'],
    icon: '⚡',
    beispiel: `Beispiel: 2.500 kWh × ${SV_FMT(SK_AP)} ct/kWh + 12 €/Monat Grundpreis = ${SV_FMT(SK(2500), 0)} € pro Jahr (BDEW-Mittel 37 ct/kWh inkl. Grundpreis)`,
    affiliate: { programId: 'check24', context: 'strom' },
    // contentBloecke (W19): „Zusammensetzungs-Leitformat" — Preis-Anteile (kreis) +
    // Verbrauchs-Skalierung (balken) + Haushalts-Tabelle. Werte gespiegelt aus
    // lib/berechnungen/strompreis.ts (STROMPREIS_2026.durchschnitt_bdew = 37 ct).
    // W182: Die 37 ct des BDEW enthalten den Grundpreis anteilig (3.500 kWh). Vorher wurde mit 37 ct
    // Arbeitspreis + 12 €/Monat gerechnet (3.500 kWh: 1.439 €, „effektiv 41,1 ct“), also der Grundpreis
    // doppelt. Jetzt Arbeitspreis SK_AP = 37 − 144 € ÷ 3.500 kWh = 32,89 ct; 3.500 kWh → 1.295 € = 37 ct.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie sich Ihre Stromkosten zusammensetzen',
        html: `<p>Die jährliche Stromrechnung setzt sich aus zwei Posten zusammen: dem <strong>Arbeitspreis</strong> und dem <strong>Grundpreis</strong>. Der Arbeitspreis ist der Preis pro verbrauchter Kilowattstunde (ct/kWh) — er fällt nur an, wenn auch wirklich Strom fließt. Der Grundpreis ist ein fester monatlicher Betrag (€/Monat), der unabhängig vom Verbrauch gezahlt wird; er deckt Zählermiete, Abrechnung und die Bereitstellung des Anschlusses. Die Formel lautet: <strong>Jahreskosten = Arbeitspreis × Verbrauch + Grundpreis × 12</strong>.</p><p>Aus dieser Zweiteilung folgt ein wichtiger Effekt: Der <strong>effektive</strong> Preis pro Kilowattstunde liegt immer etwas über dem reinen Arbeitspreis, weil der feste Grundpreis auf alle verbrauchten Kilowattstunden umgelegt wird. Wer wenig verbraucht, spürt das stärker — bei 1.500 kWh wiegt ein Grundpreis von 144 € im Jahr deutlich schwerer pro kWh als bei 4.000 kWh. Deshalb sind Tarife mit niedrigem Grundpreis für Wenigverbraucher oft günstiger, während Vielverbraucher eher auf einen niedrigen Arbeitspreis achten sollten.</p><p>Genau hier setzt der Rechner an: Er trennt beide Posten sauber und zeigt neben den Jahres-, Monats- und Tageskosten auch den effektiven kWh-Preis. So lassen sich zwei Tarife mit unterschiedlicher Aufteilung aus Grund- und Arbeitspreis erst sinnvoll vergleichen — nämlich bezogen auf den eigenen, realen Jahresverbrauch.</p><p>In der Praxis zahlt man die Stromkosten nicht jährlich auf einen Schlag, sondern in monatlichen <strong>Abschlägen</strong>: Der Versorger schätzt den Jahresverbrauch und teilt die erwarteten Kosten in zwölf gleiche Raten. Einmal im Jahr folgt die <strong>Jahresabrechnung</strong>, bei der der tatsächlich abgelesene Verbrauch gegengerechnet wird — daraus ergibt sich eine Gutschrift oder eine Nachzahlung. Wer seinen Abschlag zu niedrig ansetzt, riskiert eine hohe Nachzahlung; ein zu hoher Abschlag bindet dagegen unnötig Geld. Der Rechner hilft, einen realistischen Abschlag zu bestimmen, indem er die Jahreskosten auf den Monat herunterbricht.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'kreis',
        titel: 'Woraus der Strompreis besteht',
        daten: [
          { label: 'Beschaffung & Vertrieb', wert: 41, einheit: '%' },
          { label: 'Steuern, Abgaben & Umlagen', wert: 34, einheit: '%' },
          { label: 'Netzentgelte', wert: 25, einheit: '%' },
        ],
        fussnote: 'Anteile am Haushaltsstrompreis, BDEW 2026. Rund 59 % (Steuern/Abgaben/Umlagen + Netzentgelte) sind staatlich bzw. netzseitig festgelegt — nur etwa 41 % lassen sich über die Anbieterwahl beeinflussen.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahreskosten bei 3.500 kWh',
        schritte: [
          { label: `Arbeitspreis: 3.500 kWh × ${SV_FMT(SK_AP)} ct/kWh`, formel: `3.500 × ${SV_FMT(SK_AP / 100, 4)} €`, ergebnis: `${SV_FMT(SK(3500) - 144)} €` },
          { label: 'Grundpreis: 12 €/Monat × 12 Monate', formel: '12 € × 12', ergebnis: '144,00 €' },
          { label: 'Jahreskosten gesamt', formel: `${SV_FMT(SK(3500) - 144)} € + 144 €`, ergebnis: `${SV_FMT(SK(3500))} €` },
          { label: 'Effektiver kWh-Preis', formel: `${SV_FMT(SK(3500))} € ÷ 3.500 kWh`, ergebnis: `${SV_FMT(SK(3500) / 35, 1)} ct/kWh` },
        ],
        fazit: `Bei 3.500 kWh, einem Arbeitspreis von ${SV_FMT(SK_AP)} ct/kWh und 12 €/Monat Grundpreis ergeben sich rund ${SV_FMT(SK(3500), 0)} € im Jahr — knapp ${SV_FMT(Math.ceil(SK(3500) / 12), 0)} € im Monat. Der effektive kWh-Preis (${SV_FMT(SK(3500) / 35, 1)} ct, das BDEW-Mittel) liegt über dem reinen Arbeitspreis, weil der Grundpreis auf jede Kilowattstunde umgelegt wird. Bei weniger Verbrauch fällt dieser Aufschlag pro kWh noch deutlicher aus — und genau deshalb lohnt es sich, beim Tarifvergleich nicht nur auf den Arbeitspreis, sondern auf diese effektive Gesamtgröße zu schauen. Ein Tarif mit niedrigerem Arbeitspreis, aber höherem Grundpreis kann unterm Strich teurer sein.`,
      },
      {
        typ: 'text',
        titel: 'Grundpreis und Arbeitspreis verstehen',
        html: `<p>Der <strong>Grundpreis</strong> ist der verbrauchsunabhängige Teil des Tarifs. Er wird als fester Betrag pro Monat oder Jahr berechnet und ändert sich nicht, egal ob die Wohnung leer steht oder rund um die Uhr Geräte laufen. Der Rechner startet mit 12 €/Monat; Ihren Betrag finden Sie auf der Abrechnung. Der Grundpreis deckt die Kosten, die der Versorger unabhängig von der gelieferten Menge hat — vor allem Messung, Abrechnung und Netzbereitstellung.</p><p>Der <strong>Arbeitspreis</strong> dagegen ist der verbrauchsabhängige Teil: jede gelieferte Kilowattstunde kostet einen festen Centbetrag. Hier schlagen Beschaffung, Steuern, Umlagen und ein Teil der Netzentgelte durch. Weil beide Preisbestandteile zusammenwirken, lässt sich ein Tarif <strong>nie am Arbeitspreis allein</strong> bewerten: Ein Lockangebot mit sehr niedrigem Arbeitspreis, aber hohem Grundpreis kann für einen Single mit wenig Verbrauch teurer sein als ein Tarif mit moderatem Arbeitspreis und niedrigem Grundpreis.</p><p>Der einzig faire Vergleich führt deshalb über die <strong>Gesamtkosten beim eigenen Jahresverbrauch</strong>. Genau das rechnet dieser Rechner aus — und macht damit sichtbar, welcher Tarif für den konkreten Haushalt wirklich günstiger ist. Wer seinen Jahresverbrauch nicht kennt, findet ihn auf der letzten Jahresabrechnung oder schätzt ihn über Haushaltsgröße und Wohnform (siehe Tabellen).</p><p>Beim Tarifvergleich lohnt der Blick auf zwei weitere Bedingungen, die der reine Preis nicht zeigt: die <strong>Preisgarantie</strong> und die <strong>Vertragslaufzeit</strong>. Eine eingeschränkte Preisgarantie deckt oft nur Beschaffung und Vertrieb ab, nicht aber Steuern und Umlagen — steigen diese, steigt trotz „Garantie" der Preis. Lange Erstlaufzeiten mit automatischer Verlängerung können einen Wechsel erschweren, während kurze Kündigungsfristen flexibel halten. Auch Boni (Neukunden- oder Sofortbonus) verzerren den Erstjahrespreis: Sie senken die Kosten im ersten Jahr, fallen danach aber weg. Für einen ehrlichen Vergleich rechnet man den Bonus heraus und betrachtet den Preis im zweiten Vertragsjahr.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Durchschnittlicher Verbrauch und Kosten nach Haushaltsgröße',
        kopf: ['Haushalt', 'kWh/Jahr', 'Kosten/Jahr'],
        zeilen: [
          ...HAUSHALTSVERBRAUCH.map((h) => [h.label, KWH(h.durchschnitt), `${SV_FMT(SK(h.durchschnitt), 0)} €`]),
          ['Alle Haushalte', KWH(HAUSHALTSVERBRAUCH_ALLE), `${SV_FMT(SK(HAUSHALTSVERBRAUCH_ALLE), 0)} €`],
        ],
        fussnote: `Verbrauch: BDEW, Haushalte 2025, Durchschnitt über Wohnungen und Häuser, ohne Haushalte mit Solaranlage, E-Auto oder Stromheizung. Kosten gerundet: ${SV_FMT(SK_AP)} ct/kWh + 12 €/Monat Grundpreis (zusammen das BDEW-Mittel von 37 ct/kWh bei 3.500 kWh).`,
      },
      {
        typ: 'tabelle',
        titel: 'Wohnung oder Haus: Verbrauch nach Wohnform',
        kopf: ['Personen', 'Wohnung', 'Wohnung mit WW', 'Haus', 'Haus mit WW'],
        zeilen: VERBRAUCH_WOHNFORM.map((v) => [v.label, KWH(v.wohnung), KWH(v.wohnungWarmwasser), KWH(v.haus), KWH(v.hausWarmwasser)]),
        fussnote: 'Durchschnittlicher Verbrauch in kWh im Jahr. Quelle: BDEW, Stromverbrauch im Haushalt 2025, Langfassung. Wohnung heißt Mehrfamilienhaus, Haus heißt Einfamilienhaus. „Mit WW“: Das Warmwasser im Hauptbad wird mit Strom erhitzt, etwa im Durchlauferhitzer. Im Haus kommen Außenbeleuchtung, Heizungspumpe und oft mehr Geräte dazu. Die Tabelle oben fasst alle vier Fälle zusammen. Ab drei Personen beruhen fünf der Werte auf nur 80 bis 127 befragten Haushalten.',
      },
      {
        typ: 'diagramm',
        variante: 'balken',
        titel: 'Stromkosten nach Verbrauch',
        daten: [
          { label: '1.500 kWh', wert: Math.round(SK(1500)), einheit: '€' },
          { label: '2.500 kWh', wert: Math.round(SK(2500)), einheit: '€' },
          { label: '3.500 kWh', wert: Math.round(SK(3500)), einheit: '€' },
          { label: '4.500 kWh', wert: Math.round(SK(4500)), einheit: '€' },
        ],
        fussnote: `Jahreskosten bei ${SV_FMT(SK_AP)} ct/kWh + 12 €/Monat Grundpreis. Der Grundpreis (144 €/Jahr) bildet den Sockel, die Kosten steigen darüber linear mit dem Verbrauch.`,
      },
      {
        typ: 'text',
        titel: 'Was den Strompreis beeinflusst — und was nicht',
        html: `<p>Ein großer Teil des Strompreises ist <strong>nicht verhandelbar</strong>. 2026 entfallen rund 59 % auf Steuern, Abgaben, Umlagen und Netzentgelte: die Stromsteuer (${SV_FMT(STROMSTEUER.regelsatz)} ct/kWh nach § 3 StromStG), die Mehrwertsteuer von 19 % auf den Gesamtpreis, diverse Umlagen sowie die regional unterschiedlichen Netzentgelte. Diese Bestandteile zahlt jeder Haushalt, unabhängig vom Anbieter — sie sind staatlich bzw. behördlich festgelegt.</p><p>Für das Jahr 2027 ist die Stromsteuer auf <strong>${SV_FMT(STROMSTEUER.satz2027, 1)} ct/kWh</strong> gesenkt, befristet bis zum 31. Dezember 2027 (§ 16 Abs. 2 StromStG). Mit der Mehrwertsteuer sind das rund ${SV_FMT(STROMSTEUER.entlastung2027Brutto, 1)} ct weniger je Kilowattstunde, bei 3.500 kWh etwa ${SV_FMT((3500 * STROMSTEUER.entlastung2027Brutto) / 100, 0)} € im Jahr. Stromlieferanten müssen die Senkung in der Abrechnung für 2027 berücksichtigen. Die Preise auf dieser Seite haben noch den Stand 2026.</p><p>Beeinflussbar sind die übrigen rund 41 % für <strong>Beschaffung und Vertrieb</strong>. Hier entscheidet die Anbieter- und Tarifwahl. 2026 liegt der Durchschnittspreis laut BDEW bisher bei ${BDEW_GENAU} ct/kWh (Stand ${BDEW_STAND}), rund 2 Cent unter dem Vorjahr, vor allem weil die Netzentgelte durch einen Bundeszuschuss um 1,7 Cent zurückgingen. Trotzdem bleibt eine erhebliche Spanne: In der Grundversorgung kostet Strom im Dezember 2026 im Schnitt 40 bis 41 ct/kWh, ein neuer Vertrag rund 33 bis 34 ct (Verivox, jeweils mit Grundpreis).</p><p>Auffällig ist der Unterschied zwischen <strong>Bestands- und Neukunden</strong>: Wer jahrelang im selben (oft teuren) Tarif bleibt, zahlt regelmäßig mehr als jemand, der aktiv vergleicht und wechselt. Die Grundversorgung ist dabei selten die günstigste Option — sie ist nur der Standardtarif, in dem man ohne aktive Wahl landet.</p><p>Hinter den staatlichen Bestandteilen stecken mehrere Posten: Neben der Stromsteuer und der Mehrwertsteuer fließen verschiedene <strong>Umlagen</strong> in den Preis ein, etwa für Kraft-Wärme-Kopplung oder für Netzbetreiber-Pflichten. Die früher prominente EEG-Umlage zur Förderung erneuerbarer Energien wird seit 2022 nicht mehr über den Strompreis erhoben, sondern aus dem Bundeshaushalt finanziert — das hat die Rechnung spürbar entlastet. Gleichzeitig schwanken die <strong>Beschaffungskosten</strong> mit dem Börsenstrompreis: Infolge des Iran-Kriegs sind die Großhandelspreise 2026 deutlich gestiegen. Das spüren zuerst Neukunden, die im Januar noch rund 23 ct/kWh zahlten, und zum Jahreswechsel 2026/2027 auch viele Haushalte in der Grundversorgung. Solche Bewegungen treffen vor allem den beeinflussbaren 41-%-Anteil — ein weiterer Grund, den Tarif regelmäßig zu prüfen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Strom sparen: wo es sich wirklich lohnt',
        html: `<p>Beim Stromsparen lohnt der Blick auf die <strong>größten Verbraucher</strong>. Im durchschnittlichen Haushalt sind das laut BDEW Fernseher, Computer, Router und andere Informationstechnik mit zusammen ${anteil(0)} % des Stroms. Danach folgen Waschen und Trocknen (${anteil(1)} %), Beleuchtung (${anteil(2)} %) und Kühlgeräte (${anteil(3)} %). Wer sein Wasser mit Strom erwärmt, hat einen weiteren großen Posten: Ein Haushalt mit zwei Personen braucht in der Wohnung dann im Schnitt ${KWH(WOHNFORM2.wohnungWarmwasser)} statt ${KWH(WOHNFORM2.wohnung)} kWh im Jahr. Heizlüfter und Nachtspeicheröfen kommen noch obendrauf.</p><p>Auch kleine Posten summieren sich: der <strong>Standby-Betrieb</strong> von Geräten, alte Lampen, halb volle Maschinen. Abschaltbare Steckdosenleisten, LED und volle Beladung senken die verbrauchte Menge — und damit den Arbeitspreis-Anteil der Rechnung. Der Gewinn lässt sich leicht überschlagen: 100 kWh weniger sparen so viele Euro, wie Ihr Arbeitspreis in Cent beträgt.</p><p>Der zweite große Hebel ist nicht der Verbrauch, sondern der <strong>Preis</strong>: ein Tarifvergleich mit anschließendem Wechsel. Am ${WB.stichtag} war Strom bei einem anderen Lieferanten laut Bundesnetzagentur im Schnitt ${SV_FMT(GV_ZU_ANDEREN)} ct/kWh günstiger als in der Grundversorgung. Bei ${KWH(WB.verbrauch)} kWh sind das rund ${proJahr(GV_ZU_ANDEREN)} € im Jahr — oft mehr als jede einzelne Sparmaßnahme am Gerät.</p><p>Wer wissen will, welche Geräte im eigenen Haushalt am meisten ziehen, kann mit einem einfachen <strong>Strommessgerät</strong> (Steckdosen-Messgerät) einzelne Verbraucher über einige Tage messen und auf das Jahr hochrechnen. Häufig entlarvt das stille Dauerläufer: einen alten Zweitkühlschrank im Keller, eine in die Jahre gekommene Heizungs-Umwälzpumpe oder einen Router und TV-Geräte, die nie ganz ausgehen. Schon der Austausch eines einzigen ineffizienten Dauerverbrauchers kann mehr bringen als viele kleine Verhaltensänderungen. Sinnvoll ist deshalb die Reihenfolge: zuerst die größten und am längsten laufenden Geräte prüfen, dann den Tarif optimieren — und beides zusammen ergibt die größte Ersparnis.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Stromkosten senken',
        punkte: [
          'Den eigenen Jahresverbrauch kennen (Zählerstand ablesen oder letzte Abrechnung prüfen).',
          'Tarife mindestens einmal jährlich vergleichen — Bestandskunden zahlen oft mehr als Neukunden.',
          'Immer Grund- UND Arbeitspreis zusammen rechnen, nie nur den Arbeitspreis vergleichen.',
          'Die Grundversorgung verlassen, wenn ein günstigerer Tarif verfügbar ist.',
          'Standby-Verbrauch mit abschaltbaren Steckdosenleisten reduzieren.',
          'Auf effiziente Geräte achten (Kühlen, Waschen, Trocknen) und volle Beladung nutzen.',
          'Den monatlichen Abschlag an den tatsächlichen Verbrauch anpassen, um hohe Nachzahlungen am Jahresende zu vermeiden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Vergleichen lohnt sich',
        text: `Jeder Cent Unterschied je Kilowattstunde macht bei ${KWH(WB.verbrauch)} kWh ${proJahr(1)} € im Jahr aus. Haushalte, die im ${WB.zeitraum} gewechselt haben, zahlen laut Bundesnetzagentur im Schnitt ${SV_FMT(WB.vorteilWechsler)} ct/kWh weniger, also rund ${proJahr(WB.vorteilWechsler)} € im Jahr; aus der Grundversorgung heraus ist es mehr. Wichtig beim Vergleich: immer den Gesamtpreis aus Grund- und Arbeitspreis bezogen auf den eigenen Verbrauch betrachten — nicht nur den beworbenen Arbeitspreis. Achten Sie zusätzlich auf die Vertragslaufzeit und darauf, ob ein Neukundenbonus den günstig wirkenden Erstjahrespreis verzerrt.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Regionale Unterschiede',
        text: 'Die Netzentgelte werden pro Netzgebiet festgelegt und unterscheiden sich je nach Wohnort zum Teil deutlich. Derselbe Verbrauch kann deshalb in zwei Regionen unterschiedlich viel kosten — ein Grund, warum bundesweite Durchschnittspreise immer nur eine Orientierung sind und der eigene Tarifvergleich am Wohnort die belastbare Zahl liefert. Tendenziell sind die Netzentgelte in ländlichen Regionen mit langen Leitungen und in Gebieten mit viel Wind- oder Solarausbau höher als in dicht besiedelten Städten.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechnet man Stromkosten?',
        antwort: `Stromkosten = Verbrauch in kWh × Arbeitspreis in ct/kWh ÷ 100 + Grundpreis × 12 Monate. Beispiel: 2.500 kWh × ${SV_FMT(SK_AP)} ct ÷ 100 = ${SV_FMT(SK(2500) - 144)} € Arbeitspreis + 144 € Grundpreis = ${SV_FMT(SK(2500))} € pro Jahr.`,
      },
      {
        frage: 'Wie viel Strom verbraucht ein 2-Personen-Haushalt?',
        antwort: `Im Schnitt ${KWH(HV2.durchschnitt)} kWh im Jahr, über Wohnungen und Häuser gerechnet (BDEW, Haushalte 2025). Die Wohnform macht viel aus: In der Wohnung sind es ${KWH(WOHNFORM2.wohnung)} kWh, im Einfamilienhaus ${KWH(WOHNFORM2.haus)} kWh. Wird das Warmwasser mit Strom erzeugt, steigt der Verbrauch auf ${KWH(WOHNFORM2.wohnungWarmwasser)} kWh in der Wohnung und ${KWH(WOHNFORM2.hausWarmwasser)} kWh im Haus.`,
      },
      {
        frage: 'Wie viel kostet eine kWh Strom 2026?',
        antwort: 'Der BDEW-Durchschnittspreis für Haushaltskunden liegt 2026 bei rund 37 Cent pro kWh über alle Tarifgruppen (Bestand + Neu + Grundversorgung). Der monatliche Grundpreis ist darin anteilig enthalten (bei 3.500 kWh im Jahr). Festpreis-Neuverträge liegen im Dezember 2026 bei rund 33 ct, die Grundversorgung bei rund 40 ct.',
      },
      {
        frage: 'Was verbraucht am meisten Strom im Haushalt?',
        antwort: `Im durchschnittlichen Haushalt entfallen laut BDEW ${anteil(0)} % des Stroms auf Fernseher, Computer, Router und andere Informationstechnik, ${anteil(1)} % auf Waschen und Trocknen, ${anteil(2)} % auf Beleuchtung, ${anteil(3)} % auf Kühlen und Gefrieren, ${anteil(4)} % auf Kochen und ${anteil(5)} % auf Spülen (Haushalte 2025). Den Rest teilen sich kleinere Posten wie Heizungspumpe, Klimagerät oder Garten. Wer mit Strom Wasser erwärmt, hat dafür einen eigenen großen Posten.`,
      },
      {
        frage: 'Wann lohnt sich der Stromanbieter-Wechsel?',
        antwort: `Ein Stromanbieter-Wechsel lohnt sich fast immer, wenn man noch in der teureren Grundversorgung ist (rund ${PREIS_GV} ct/kWh) oder seit Jahren beim selben Anbieter ohne Tarif-Update bleibt. Ein Festpreis-Neukundentarif kostet rund ${PREIS_NK} ct/kWh (Verivox, ${VERIVOX_STAND}): Gegenüber der Grundversorgung sind das bei 3.000 kWh rund ${proJahr(PREIS_GV - PREIS_NK, 3000)} € im Jahr, bei 5.000 kWh rund ${proJahr(PREIS_GV - PREIS_NK, 5000)} €. Im Schnitt aller Wechsler ist es weniger: Für Wechsel im ${WB.zeitraum} kommt die Bundesnetzagentur auf rund ${proJahr(WB.vorteilWechsler)} € im Jahr. Der Wechsel selbst darf nichts kosten (§ 20a EnWG). Die Grundversorgung kündigen Sie mit zwei Wochen Frist (§ 20 StromGVV), andere Verträge zum Ende der Laufzeit. Der neue Anbieter übernimmt die Abmeldung beim bisherigen. Wichtig: Bonusprämien des Neuvertrags realistisch über 24 Monate verteilen, nicht als Rabatt im ersten Jahr verbuchen — manche Anbieter zahlen den Bonus erst nach 12 Monaten Vertragstreue aus.`,
      },
      {
        frage: 'Wieviel Strom verbraucht ein E-Auto pro Jahr?',
        antwort: `Das hängt von Strecke und Auto ab. Bei 15.000 km im Jahr und 18 kWh je 100 km (ab Wallbox gemessen, mit Ladeverlusten) sind es ${KWH(150 * 18)} kWh. Ein sparsames Auto mit 15 kWh je 100 km kommt auf ${KWH(150 * 15)} kWh, ein großes mit 22 kWh auf ${KWH(150 * 22)} kWh. Lädt das Auto nur zu Hause, kommen diese Kilowattstunden zum Haushaltsstrom dazu. Für die Wallbox gibt es eigene Autostromtarife mit niedrigerem Netzentgelt (§ 14a EnWG), oft mit zweitem Zähler und zweitem Grundpreis: Jeder Cent weniger je Kilowattstunde spart bei ${KWH(150 * 18)} kWh ${proJahr(1, 150 * 18)} € im Jahr, der zweite Grundpreis geht davon ab. Mit eigener Photovoltaik-Anlage sinken die Kosten weiter, wenn das Auto tagsüber lädt. Schnellladen unterwegs ist deutlich teurer, im Mittel rund ${SV_FMT(LADEPREISE.dcSchnell * 100, 0)} ct/kWh.`,
      },
      {
        frage: 'Wie wirkt sich Photovoltaik-Eigenverbrauch auf die Stromkosten aus?',
        antwort: `Eine PV-Anlage senkt die Stromkosten in zwei Schritten: Erstens durch direkten Eigenverbrauch des erzeugten Stroms (statt Bezug aus dem Netz, gespart wird der Arbeitspreis, hier ${SV_FMT(SK_AP)} ct/kWh; der Grundpreis läuft weiter), zweitens durch Einspeisevergütung des Überschusses (${EEG27} ct/kWh für neue Dachanlagen unter 20 kWp bei Inbetriebnahme ab 2027). Eine typische 6-kWp-Anlage in Süddeutschland erzeugt 5.500–6.500 kWh/Jahr; ohne Speicher liegt der Eigenverbrauchsanteil bei 25–35 % (etwa 1.700 kWh selbst genutzt), mit Speicher ist er höher, begrenzt durch den eigenen Verbrauch. Bei 4.000 kWh Jahresverbrauch und einer Anlage mit Speicher deckt die Anlage rund 60–70 % des eigenen Verbrauchs (${KWH(2400)}–${KWH(2800)} kWh) — die Stromkosten sinken auf rund ${auf10(SK(1200))}–${auf10(SK(1600))} € (statt ${auf10(SK(4000))} € ohne PV), zusätzlich gibt es für den Überschuss etwa ${auf10(((5500 - 2800) * EEG_2027.verguetung) / 100)}–${auf10(((6500 - 2400) * EEG_2027.verguetung) / 100)} € Einspeisevergütung im Jahr. Die Wirtschaftlichkeit hängt stark vom Speicherpreis und der Eigenverbrauchsquote ab.`,
      },
      {
        frage: 'Was sind dynamische Stromtarife und für wen lohnen sie sich?',
        antwort: 'Bei einem dynamischen Stromtarif folgt der Arbeitspreis dem Preis an der Strombörse, statt für die Laufzeit festzustehen. Seit 2025 muss jeder Stromlieferant einen solchen Tarif anbieten (§ 41a EnWG). Zum Börsenpreis kommen ein Aufschlag des Anbieters und die festen Bestandteile wie Netzentgelt, Steuern und Umlagen dazu. Günstig ist Strom meist bei viel Wind und Sonne, teuer am frühen Abend. Voraussetzung ist ein intelligentes Messsystem (Smart Meter), das ab 6.000 kWh Jahresverbrauch ohnehin vorgeschrieben ist. Ein dynamischer Tarif lohnt sich vor allem für Haushalte, die viel Strom verschieben können, etwa mit Wallbox oder Wärmepumpe. Wie viel das bringt, hängt vom Börsenpreis ab und lässt sich nicht versprechen. Wer hauptsächlich abends zu den Spitzenzeiten verbraucht und nicht steuern kann, fährt mit Festpreistarif besser. Tools wie Home-Assistant oder das Energie-Management vieler Wallboxen automatisieren das Lastverschieben heute weitgehend.',
      },
    ],
  },
  {
    slug: 'nebenkosten-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Nebenkostenrechner',
    beschreibung: 'Mietnebenkosten berechnen: Alle Posten von Heizung bis Müll — mit Warmmiete und Kosten pro m².',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Nebenkostenrechner — Nebenkosten berechnen',
    metaDescription: 'Nebenkosten berechnen ✓ Alle Posten ✓ Warmmiete ermitteln ✓ Kosten pro m² ✓ Kostenlos. Jetzt Nebenkosten prüfen! ✓ Mit KI-Erklärung.',
    keywords: ['nebenkosten rechner', 'nebenkosten berechnen', 'mietnebenkosten', 'betriebskosten rechner', 'warmmiete berechnen'],
    icon: '🏢',
    beispiel: 'Beispiel: 650 € Kaltmiete + 200 € Nebenkosten = 850 € Warmmiete (13,08 €/m² bei 65 m²)',
    faq: [
      {
        frage: 'Was zählt alles zu den Nebenkosten?',
        antwort: 'Zu den umlagefähigen Nebenkosten gehören: Heizkosten, Warmwasser, Kaltwasser/Abwasser, Müllentsorgung, Grundsteuer, Gebäudeversicherung, Hausmeister, Treppenhausreinigung, Gartenpflege, Aufzug, Schornsteinfeger und Straßenreinigung. Nicht umlagefähig sind Verwaltungskosten, Reparaturen und Instandhaltung.',
      },
      {
        // W185: vorher Betriebskostenspiegel 2023 (2,51 / 3,15 €/m², Heizung 1,00–1,50 €/m²);
        // jetzt DMB-Spiegel Abrechnungsjahr 2024, veröffentlicht 18.12.2025 (mieterbund.de).
        frage: 'Wie hoch sind normale Nebenkosten pro m²?',
        antwort: 'Laut Betriebskostenspiegel des Deutschen Mieterbunds für das Abrechnungsjahr 2024 (veröffentlicht im Dezember 2025, aktuellster verfügbarer Stand) liegen die durchschnittlichen Nebenkosten in Deutschland bei 2,67 €/m² und Monat (umgelegte Posten im Schnitt). Fallen alle umlagefähigen Kostenarten an, sind bis zu 3,68 €/m² möglich. Heizung und Warmwasser machen mit durchschnittlich 1,32 €/m² (in der Spitze 2,18 €/m²) den größten Anteil aus. Regional und je nach Gebäudezustand schwanken die Werte zwischen 2,00 und 4,50 €/m².',
      },
      {
        frage: 'Was ist der Unterschied zwischen Kaltmiete und Warmmiete?',
        antwort: 'Die Kaltmiete (Nettomiete) ist die reine Raummiete ohne Nebenkosten. Die Warmmiete (Bruttomiete) ist die Kaltmiete plus alle Nebenkosten (Heizung, Wasser, Müll etc.). Die Warmmiete ist der tatsächliche monatliche Betrag, den Sie an den Vermieter zahlen.',
      },
      {
        frage: 'Wie viel Prozent des Einkommens sollte man für Miete ausgeben?',
        antwort: 'Als Faustregel gilt: Die Warmmiete sollte maximal 30% des Nettoeinkommens betragen. In Großstädten wie München, Hamburg oder Berlin liegt die Mietbelastung jedoch oft bei 35–40%. Über 40% gilt als kritisch — es bleibt zu wenig für andere Ausgaben.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Nebenkosten sind — kalt, warm und umlagefähig',
        html: `<p>Nebenkosten — rechtlich <strong>Betriebskosten</strong> — sind die laufenden Kosten, die dem Eigentümer durch das Gebäude entstehen und die er per Mietvertrag auf die Mieter umlegen darf. Welche Posten das sind, regelt abschließend <strong>§ 2 der Betriebskostenverordnung (BetrKV)</strong> mit 17 Kategorien. Was dort nicht aufgeführt ist, darf nicht umgelegt werden.</p><p>Die <strong>Kaltmiete</strong> ist die reine Raummiete. Kaltmiete plus Betriebskosten ergibt die <strong>Warmmiete</strong> — den Betrag, der tatsächlich jeden Monat an den Vermieter fließt. Üblich sind monatliche Vorauszahlungen, die am Jahresende mit den tatsächlichen Kosten abgerechnet werden; daraus entsteht eine Nachzahlung oder ein Guthaben. Dieser Rechner stellt alle Posten zusammen, bildet die monatliche Summe, die Warmmiete und die Belastung pro Quadratmeter — so lässt sich die eigene Abrechnung gegen einen realistischen Erwartungswert halten. Eine Rechtsberatung ersetzt er nicht.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Typische Verteilung der Nebenkostenposten',
        werte: [
          { label: 'Heizung & Warmwasser', wert: '~40–50 %', hinweis: 'größter Block, verbrauchsabhängig' },
          { label: 'Wasser & Abwasser', wert: '~12–15 %' },
          { label: 'Grundsteuer', wert: '~10 %', hinweis: 'öffentliche Last' },
          { label: 'Hauswart & Gartenpflege', wert: '~8–10 %' },
          { label: 'Müllentsorgung', wert: '~6–8 %' },
          { label: 'Versicherung & Sonstige', wert: 'Rest', hinweis: 'je nach Gebäude' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Umlagefähige Posten nach § 2 BetrKV',
        kopf: ['Posten', 'Umlagefähig?', 'BetrKV / Hinweis'],
        zeilen: [
          ['Grundsteuer', 'Ja', '§ 2 Nr. 1 (öffentliche Lasten)'],
          ['Wasser & Abwasser', 'Ja', '§ 2 Nr. 2–3'],
          ['Heizung & Warmwasser', 'Ja', '§ 2 Nr. 4–6, verbrauchsabhängig (HeizkostenV)'],
          ['Aufzug', 'Ja', '§ 2 Nr. 7 (nur Betrieb)'],
          ['Straßenreinigung & Müll', 'Ja', '§ 2 Nr. 8'],
          ['Gebäudereinigung & Ungeziefer', 'Ja', '§ 2 Nr. 9'],
          ['Gartenpflege', 'Ja', '§ 2 Nr. 10'],
          ['Allgemeinstrom & Beleuchtung', 'Ja', '§ 2 Nr. 11'],
          ['Schornsteinreinigung', 'Ja', '§ 2 Nr. 12'],
          ['Sach- & Haftpflichtversicherung', 'Ja', '§ 2 Nr. 13'],
          ['Hauswart', 'Ja', '§ 2 Nr. 14 (Betrieb, nicht Reparatur)'],
          ['Kabel / Antenne', 'Eingeschränkt', '§ 2 Nr. 15; Sammel-Kabelvertrag seit 01.07.2024 nicht mehr umlagefähig'],
          ['Sonstige Betriebskosten', 'Nur wenn benannt', '§ 2 Nr. 17 — muss im Vertrag konkret stehen'],
        ],
        fussnote: '§ 2 BetrKV zählt die umlagefähigen Posten abschließend auf — was nicht genannt ist, bleibt Sache des Vermieters. „Sonstige Betriebskosten" (Nr. 17) müssen im Mietvertrag ausdrücklich benannt sein; ein pauschaler Verweis genügt nicht.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Nebenkosten einer 70-m²-Wohnung',
        schritte: [
          { label: 'Heizkosten + Warmwasser', formel: '80 € + 20 €', ergebnis: '100 €' },
          { label: 'Wasser/Abwasser + Müll', formel: '25 € + 12 €', ergebnis: '37 €' },
          { label: 'Grundsteuer + Gebäudeversicherung', formel: '22 € + 12 €', ergebnis: '34 €' },
          { label: 'Hauswart + Sonstige', formel: '16 € + 8 €', ergebnis: '24 €' },
          { label: 'Monatliche Nebenkosten gesamt', formel: '100 + 37 + 34 + 24', ergebnis: '195 €' },
          { label: 'Pro Quadratmeter (÷ 70 m²)', formel: '195 € ÷ 70 m²', ergebnis: '2,79 €/m²' },
        ],
        // W185: vorher Vergleich mit 2,51 / 3,15 €/m² (Spiegel 2023), jetzt 2,67 / 3,68 €/m² (Abrechnungsjahr 2024).
        fazit: 'Die Wohnung kommt auf 195 € Nebenkosten im Monat, also 2.340 € im Jahr. Mit 2,79 €/m² liegt sie leicht über dem Mieterbund-Durchschnitt von 2,67 €/m², aber deutlich unter dem Wert von 3,68 €/m², wenn alle Kostenarten anfallen — ein plausibler Bereich. Bei 700 € Kaltmiete ergibt sich eine Warmmiete von 895 € (12,79 €/m²); die Nebenkosten machen damit rund 22 % der Warmmiete aus. Der Rechner zeigt diese komplette Aufschlüsselung automatisch, sobald die Einzelposten eingetragen sind. Der Quadratmeterwert ist dabei die wichtigste Vergleichsgröße: Erst er macht Wohnungen unterschiedlicher Größe vergleichbar und zeigt, ob die eigene Belastung im üblichen Rahmen liegt. Wichtig ist, beim Vergleich nur die umlagefähigen Posten gegenüberzustellen — die monatliche Vorauszahlung im Mietvertrag kann höher oder niedriger angesetzt sein als die später tatsächlich abgerechneten Kosten.',
      },
      {
        typ: 'text',
        titel: 'Umlageschlüssel — wie die Kosten verteilt werden',
        html: `<p>Die Gesamtkosten des Hauses werden über einen <strong>Umlageschlüssel</strong> auf die einzelnen Wohnungen verteilt. Gesetzlicher Standard nach § 556a BGB ist die Verteilung nach <strong>Wohnfläche</strong> (Quadratmeter), sofern im Vertrag nichts anderes vereinbart ist.</p><p>Daneben sind drei weitere Schlüssel üblich: nach <strong>Personenzahl</strong> (etwa für Müll und Wasser), nach <strong>Wohneinheiten</strong> (gleicher Anteil je Wohnung) oder nach <strong>Verbrauch</strong>. Für Heizung und Warmwasser ist die verbrauchsabhängige Abrechnung sogar Pflicht: Die Heizkostenverordnung schreibt vor, dass mindestens 50 und höchstens 70 Prozent der Heizkosten nach gemessenem Verbrauch verteilt werden, der Rest nach Fläche — das belohnt sparsames Heizen. Welcher Schlüssel für die übrigen Posten gilt, steht im Mietvertrag; fehlt eine Regelung, greift automatisch die Wohnfläche. Ein einmal vereinbarter Schlüssel darf nicht ohne sachlichen Grund gewechselt werden.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Durchschnittliche Nebenkosten in Deutschland',
        // W185: vorher 2,51 €/m² / bis 3,15 €/m² (Spiegel 2023) und Heizung 1,00–1,50 €/m².
        werte: [
          { label: 'Durchschnitt (umgelegt)', wert: '2,67 €/m²', hinweis: 'Mieterbund-Betriebskostenspiegel, Abrechnungsjahr 2024' },
          { label: 'Bei voller Ausnutzung', wert: 'bis 3,68 €/m²' },
          { label: 'Anteil Heizung & Warmwasser', wert: '1,32 €/m²', hinweis: 'Durchschnitt, in der Spitze 2,18 €/m²' },
          { label: 'Regionale Spanne', wert: '2,00–4,50 €/m²', hinweis: 'je nach Lage und Gebäude' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Nicht umlagefähige Kosten — was der Vermieter selbst trägt',
        kopf: ['Kostenart', 'Warum nicht umlagefähig'],
        zeilen: [
          ['Verwaltungskosten', 'Kosten der Hausverwaltung — in § 2 BetrKV nicht genannt'],
          ['Instandhaltung & Instandsetzung', 'Erhalt der Bausubstanz ist Vermietersache'],
          ['Reparaturen', 'Einzelmaßnahmen, keine laufenden Betriebskosten'],
          ['Instandhaltungsrücklage', 'Vermögensbildung des Eigentümers'],
          ['Kontoführung & Bankgebühren', 'Verwaltungsnahe Kosten'],
          ['Leerstandskosten', 'Anteil leerstehender Wohnungen trägt der Vermieter'],
        ],
        fussnote: 'Tauchen solche Posten in der Abrechnung auf, sind sie herauszurechnen. Der häufigste Fehler ist die versteckte Umlage von Verwaltungs- oder Reparaturkosten — beides ist nach § 2 BetrKV ausgeschlossen. Tückisch sind Mischposten: Beim Hauswart etwa ist nur der laufende Betrieb (z. B. Schneeräumen, Pflege) umlagefähig, nicht aber Reparaturen, die er nebenbei ausführt — diese Anteile müssen herausgerechnet werden.',
      },
      {
        typ: 'text',
        titel: 'Die Abrechnung prüfen — Fristen und Rechte',
        html: `<p>Der Vermieter muss <strong>einmal jährlich</strong> abrechnen. Nach § 556 Abs. 3 BGB ist ihm die Abrechnung <strong>spätestens zwölf Monate nach Ende des Abrechnungszeitraums</strong> mitzuteilen. Versäumt er diese Frist, kann er eine Nachzahlung grundsätzlich nicht mehr verlangen — es sei denn, er hat die Verspätung nicht zu vertreten.</p><p>Umgekehrt hat der Mieter nach Zugang der Abrechnung <strong>zwölf Monate Zeit</strong>, Einwendungen zu erheben. Innerhalb dieser Frist lohnt eine genaue Prüfung: Stimmt der Abrechnungszeitraum (höchstens zwölf Monate)? Ist der Umlageschlüssel korrekt und gleichbleibend? Tauchen ausschließlich umlagefähige Posten auf — keine Verwaltungs-, Reparatur- oder Instandhaltungskosten? Laut Deutschem Mieterbund ist etwa jede zweite Abrechnung fehlerhaft. Wer Zweifel hat, darf die Original-Belege beim Vermieter einsehen; bei strittigen Punkten helfen Mietervereine weiter. Dieser Rechner liefert Orientierung, keine Rechtsberatung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Nachzahlung oder Guthaben? Vorauszahlung gegen Ist',
        schritte: [
          { label: 'Monatliche Vorauszahlung', formel: '180 €/Monat', ergebnis: '180 €' },
          { label: 'Summe der Vorauszahlungen im Jahr', formel: '180 € × 12', ergebnis: '2.160 €' },
          { label: 'Tatsächliche Kosten laut Abrechnung', formel: 'Ist-Betrag', ergebnis: '2.340 €' },
          { label: 'Differenz = Nachzahlung', formel: '2.340 € − 2.160 €', ergebnis: '180 € Nachzahlung' },
        ],
        fazit: 'Liegen die tatsächlichen Kosten über den Vorauszahlungen, entsteht eine Nachzahlung — hier 180 €. Liegen sie darunter, gibt es ein Guthaben: Wäre die Vorauszahlung 200 €/Monat (2.400 €/Jahr) gewesen, ergäbe sich bei gleichem Ist-Betrag ein Guthaben von 60 €. Dieser Rechner ermittelt die laufende monatliche Belastung; die Jahresabrechnung des Vermieters stellt ihr die geleisteten Vorauszahlungen gegenüber. Eine zu knapp kalkulierte Vorauszahlung führt regelmäßig zu Nachzahlungen — nach der Abrechnung darf sie sowohl der Vermieter als auch der Mieter auf ein realistisches Niveau anpassen. Wer Nachzahlungen vermeiden will, kann die monatliche Vorauszahlung an den hier berechneten Ist-Wert annähern; das glättet die Jahresbelastung und verhindert böse Überraschungen, etwa nach einem Winter mit hohen Energiepreisen.',
      },
      {
        typ: 'text',
        titel: 'Heizung und Warmwasser — der größte Kostenblock',
        html: `<p>Heizung und Warmwasser sind in fast jeder Abrechnung der mit Abstand größte Posten — oft 40 bis 50 Prozent der gesamten Nebenkosten. Die Höhe hängt vom <strong>Energieträger</strong> (Gas, Öl, Fernwärme, Wärmepumpe), vom energetischen Zustand des Gebäudes und vom eigenen Heizverhalten ab. In einem unsanierten Altbau können die Heizkosten doppelt so hoch liegen wie in einem gut gedämmten Neubau.</p><p>Anders als die meisten Posten werden Heizung und Warmwasser nicht pauschal nach Fläche, sondern <strong>verbrauchsabhängig</strong> abgerechnet. Die Heizkostenverordnung verlangt, dass 50 bis 70 Prozent der Kosten nach dem gemessenen Verbrauch und der Rest nach Wohnfläche verteilt werden — wer wenig heizt, zahlt also spürbar weniger. Seit 2023 teilt zudem das Kohlendioxidkostenaufteilungsgesetz die CO₂-Abgabe je nach energetischem Zustand des Gebäudes zwischen Vermieter und Mieter auf: Je schlechter die Dämmung, desto größer der Anteil, den der Vermieter trägt. Auf der Abrechnung erscheinen Heizung und Warmwasser daher meist als eigener, detaillierter Block.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Stellschrauben: Nebenkosten senken',
        werte: [
          { label: '1 °C weniger Raumtemperatur', wert: '~6 %', hinweis: 'weniger Heizkosten je Grad' },
          { label: 'Empfohlene Raumtemperatur', wert: '20 / 18 °C', hinweis: 'Wohnen / Schlafen' },
          { label: 'Dusche statt Vollbad', wert: '~100 L', hinweis: 'Wasser pro Vorgang' },
          { label: 'Konsequente Mülltrennung', wert: 'weniger Restmüll', hinweis: 'Restmüll teurer als Wertstoff' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Abrechnungsfrist: 12 Monate (§ 556 Abs. 3 BGB)',
        text: 'Der Vermieter muss die Betriebskostenabrechnung spätestens zwölf Monate nach Ende des Abrechnungszeitraums zustellen. Versäumt er diese Frist, kann er keine Nachzahlung mehr verlangen — außer er hat die Verspätung nicht zu vertreten. Umgekehrt hat der Mieter zwölf Monate ab Zugang der Abrechnung Zeit, Einwendungen zu erheben. Wichtig: Ein ausgewiesenes Guthaben muss der Vermieter auch nach Fristablauf auszahlen — der Ausschluss nach § 556 Abs. 3 BGB betrifft nur Nachforderungen, nicht Erstattungen zugunsten des Mieters. Diese Fristen sind gesetzlich festgelegt; im Streitfall hilft ein Mieterverein oder eine Rechtsberatung. Dieser Rechner ersetzt keine Rechtsberatung.',
      },
      {
        typ: 'checkliste',
        titel: 'Nebenkostenabrechnung Schritt für Schritt prüfen',
        punkte: [
          'Abrechnungszeitraum kontrollieren: Er darf höchstens zwölf Monate umfassen.',
          'Frist prüfen: Kam die Abrechnung innerhalb von zwölf Monaten nach Ende des Zeitraums?',
          'Umlageschlüssel prüfen: Stimmt er mit dem Mietvertrag überein und blieb er gleich?',
          'Nur umlagefähige Posten? Verwaltungskosten, Reparaturen und Instandhaltung dürfen nicht auftauchen.',
          'Eigene Wohnfläche mit der Abrechnung vergleichen — ein Flächenfehler verschiebt den ganzen Anteil.',
          'Vorauszahlungen gegenrechnen: Summe der geleisteten Zahlungen gegen die ausgewiesenen Ist-Kosten.',
          'Bei Zweifeln Belegeinsicht verlangen und Einwendungen innerhalb von zwölf Monaten schriftlich erheben.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Belege beim Vermieter einsehen',
        text: 'Erscheint ein Posten zu hoch oder unklar, hat der Mieter das Recht, die Original-Belege beim Vermieter einzusehen — von den Rechnungen der Versorger bis zum Hauswart-Vertrag. Am besten schriftlich um einen Termin zur Belegeinsicht bitten und auffällige Positionen gezielt mit dem Vorjahr vergleichen. Sprünge ohne erkennbaren Grund, etwa stark gestiegene Hauswart- oder Gartenkosten, sind ein typischer Ansatzpunkt. Wer unsicher ist, lässt die Abrechnung von einem Mieterverein prüfen — das ist oft günstiger als eine Nachzahlung aus einer fehlerhaften Abrechnung.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Werte sind Durchschnitt — regional sehr unterschiedlich',
        text: 'Alle hier genannten Quadratmeter-Werte und Anteile sind bundesweite Orientierung, kein fester Maßstab. Die tatsächlichen Nebenkosten hängen stark von Lage, Baujahr, Dämmstandard, Energieträger und individuellem Verbrauch ab — zwischen einem gut gedämmten Neubau und einem unsanierten Altbau kann sich die Belastung verdoppeln. Eine Abweichung vom Durchschnitt ist daher kein Beweis für einen Fehler. Maßgeblich ist immer die konkrete, durch Belege gedeckte Abrechnung des eigenen Hauses. Auch der Betriebskostenspiegel des Deutschen Mieterbundes versteht sich ausdrücklich als Orientierungshilfe, nicht als zulässige Obergrenze: Liegen die Kosten darüber, kann das an objektiven Faktoren wie einer großen Grünanlage, einem Aufzug oder hohen kommunalen Gebühren liegen — entscheidend bleibt, dass jeder einzelne Posten umlagefähig und korrekt verteilt ist.',
      },
    ],
    quellen: [
      {
        titel: '§ 2 BetrKV: Aufstellung der Betriebskosten',
        url: 'https://www.gesetze-im-internet.de/betrkv/__2.html',
        hinweis: 'Abschließende Liste der umlagefähigen Posten (17 Kategorien).',
      },
      {
        titel: '§ 556 BGB: Vereinbarungen über Betriebskosten',
        url: 'https://www.gesetze-im-internet.de/bgb/__556.html',
        hinweis: 'Abrechnungsfrist 12 Monate und Einwendungsfrist des Mieters.',
      },
      // W185: Quelle für die Quadratmeter-Werte ergänzt (vorher ohne Beleg).
      {
        titel: 'Deutscher Mieterbund: Betriebskostenspiegel (Abrechnungsjahr 2024)',
        url: 'https://www.mieterbund.de/betriebskostenspiegel/',
        hinweis: 'Veröffentlicht 18.12.2025: Ø 2,67 €/m² und Monat, bis 3,68 €/m² bei allen Kostenarten, Heizung und Warmwasser Ø 1,32 €/m².',
      },
    ],
    affiliate: [
      { programId: 'check24', context: 'nebenkosten' },
      { programId: 'cosmosdirekt', context: 'hausrat' },
    ],
  },
  {
    slug: 'mietrechner',
    letzteAktualisierung: '2026-12-27',
    zeigtAuthorBio: true,
    titel: 'Mietrechner',
    beschreibung: 'Warmmiete berechnen und Mietbelastung prüfen: Kaltmiete, Nebenkosten und Mietbelastungsquote.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Mietrechner — Mietbelastung berechnen',
    metaDescription: 'Mietbelastung berechnen ✓ Warmmiete & Kaltmiete ✓ Preis pro m² ✓ 30%-Regel prüfen ✓ Kostenlos. Jetzt Miete checken! ✓ Mit KI-Erklärung.',
    keywords: ['mietrechner', 'mietbelastung', 'warmmiete berechnen', 'miete berechnen', 'mietpreis rechner', 'miete einkommen'],
    icon: '🔑',
    beispiel: 'Beispiel: 850 € Warmmiete / 2.500 € Netto = 34% Mietbelastung (über der empfohlenen 30%-Grenze)',
    faq: [
      {
        frage: 'Wie berechne ich die Mietbelastung?',
        antwort: 'Mietbelastung = Warmmiete ÷ Nettoeinkommen × 100. Beispiel: 850 € Warmmiete ÷ 2.500 € Netto × 100 = 34%. Die Warmmiete ist Kaltmiete plus alle Nebenkosten. Als gesund gilt eine Belastung unter 30%.',
      },
      {
        frage: 'Was ist ein normaler Mietpreis pro m²?',
        antwort: 'Bestandswohnungen wurden im 3. Quartal 2026 im Schnitt für 9,01 €/m² kalt angeboten, so die Auswertung der Inserate von ImmoScout24. In München waren es 20,20 €, in Hamburg 13,41 € und in Berlin 13,23 €. Neubauwohnungen kosteten im Schnitt 13,42 €. Bestehende Mietverträge liegen oft darunter. Für Nebenkosten samt Heizung kommen grob 2,50–3,50 €/m² dazu. Was in Ihrer Stadt üblich ist, zeigt der Mietspiegel.',
      },
      {
        frage: 'Was passiert wenn die Miete über 30% liegt?',
        antwort: 'Bei einer Mietbelastung über 30% bleibt weniger Geld für Lebenshaltung, Sparen und unvorhergesehene Ausgaben. Ab 40% gilt die Belastung als kritisch. Mögliche Maßnahmen: kleinere Wohnung, günstigere Lage, WG-Zimmer oder Einkommen erhöhen.',
      },
      {
        frage: 'Welche Nebenkosten sind in der Warmmiete enthalten?',
        antwort: 'Die Warmmiete umfasst die Kaltmiete plus die umlagefähigen Betriebskosten nach § 2 BetrKV. Dazu zählen typisch Heizung, Warmwasser, Wasser/Abwasser, Müllabfuhr, Hausmeister, Treppenhausreinigung, Gartenpflege, Aufzugswartung, Versicherungen für das Gebäude und Grundsteuer. NICHT in der Warmmiete enthalten sind Strom für die eigene Wohnung, Internet, Telefon, Rundfunkbeitrag, Hausratversicherung und Stellplatz/Garage (sofern separat ausgewiesen). Reparaturen am Gebäude trägt grundsätzlich der Vermieter, nicht die Nebenkosten — Verwaltungskosten dürfen ebenfalls nicht umgelegt werden. Über Vorauszahlungen muss der Vermieter jährlich abrechnen. Einwände gegen die Abrechnung können Sie bis zum Ende des zwölften Monats nach ihrem Zugang erheben (§ 556 Abs. 3 BGB).',
      },
      {
        frage: 'Wie hoch darf die Kaution sein?',
        antwort: 'Die Mietkaution ist gesetzlich auf maximal drei Netto-Kaltmieten begrenzt (§ 551 BGB). Bei einer Kaltmiete von 800 € sind das also höchstens 2.400 €. Der Mieter darf die Kaution in drei gleichen monatlichen Raten zahlen — die erste Rate mit Beginn des Mietverhältnisses. Der Vermieter muss die Kaution getrennt vom eigenen Vermögen verzinslich anlegen (Sparkonto mit Sparkassen-Zinssatz für dreimonatige Kündigungsfrist), die Zinsen stehen dem Mieter zu. Nach Auszug hat der Vermieter eine angemessene Frist (typisch 6 Monate, in Streitfällen bis 12 Monate für die Endabrechnung der Nebenkosten) zur Rückzahlung. Eine Bürgschaft oder Mietkautionsversicherung ist als Alternative möglich, wird aber vom Vermieter nicht zwingend akzeptiert.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Mietspiegel und ortsüblicher Vergleichsmiete?',
        antwort: 'Die ortsübliche Vergleichsmiete ist der gesetzliche Begriff aus § 558 BGB — die übliche Miete für Wohnungen vergleichbarer Art, Größe, Ausstattung, Beschaffenheit und Lage, soweit sie in den letzten sechs Jahren vereinbart oder geändert wurde. Der Mietspiegel ist eines von mehreren Werkzeugen, um die ortsübliche Vergleichsmiete praktisch zu ermitteln; daneben gibt es Sachverständigen-Gutachten und den Verweis auf drei konkrete Vergleichswohnungen. Ein qualifizierter Mietspiegel (wissenschaftlich erstellt, mindestens alle zwei Jahre fortgeschrieben) gilt vor Gericht als verlässliche Beweisgrundlage für die ortsübliche Vergleichsmiete; ein einfacher Mietspiegel ist nur Orientierung. Bei Mieterhöhungen und bei der Mietpreisbremse ist die ortsübliche Vergleichsmiete die maßgebliche Bezugsgröße. Für das Wohngeld zählt sie nicht, dort gelten Höchstbeträge nach der Mietenstufe Ihrer Gemeinde.',
      },
      {
        frage: 'Mietpreisbremse — wann gilt sie und welche Ausnahmen gibt es?',
        antwort: `Die Mietpreisbremse (§§ 556d ff. BGB) gilt bei Neuvermietung in Gebieten mit angespanntem Wohnungsmarkt — die Bundesländer benennen einzeln, welche Gemeinden darunterfallen (in vielen Großstädten und Ballungsräumen). Die Miete bei Neuvermietung darf höchstens 10 % über der ortsüblichen Vergleichsmiete liegen. Die Regelung wurde 2025 bis 31.12.2029 verlängert. Ausgenommen sind (1) Wohnungen, die nach dem 01.10.2014 erstmals genutzt und vermietet wurden, (2) die erste Vermietung nach einer umfassenden Modernisierung (Kosten ab etwa einem Drittel eines Neubaus) und (3) Wohnraum zum vorübergehenden Gebrauch sowie möblierte Zimmer in der Wohnung des Vermieters (§ 549 BGB). Eine möblierte Wohnung allein ist keine Ausnahme. War die Vormiete schon höher, darf der Vermieter sie weiter verlangen, aber nicht mehr. Wichtig: Der Mieter muss den Verstoß in Textform rügen. Rügt er innerhalb von 30 Monaten nach Mietbeginn und läuft der Vertrag noch, gibt es die Überzahlung seit Mietbeginn zurück, sonst erst ab der Rüge (§ 556g Abs. 2 BGB). ${MIETREFORM_STAND} Die Reform regelt unter anderem den Möbelzuschlag und die Kurzzeitmiete neu.`,
      },
      {
        frage: 'Indexmiete vs. Staffelmiete — wo liegen die Unterschiede?',
        antwort: 'Bei der Indexmiete (§ 557b BGB) steigt die Miete mit dem Verbraucherpreisindex (VPI) — der Vermieter kann die Miete frühestens nach 12 Monaten mit dem aktuellen Index erhöhen, indem er den Anstieg und die neue Miete in Textform mitteilt (eine E-Mail genügt). Bei der Staffelmiete (§ 557a BGB) stehen die Erhöhungen schon schriftlich im Vertrag und werden ohne weitere Zustimmung wirksam. Für jede Staffel muss dort die neue Miete oder die Erhöhung in Euro stehen, etwa 20 € mehr ab dem zweiten Jahr; ein Prozentsatz genügt nicht. Jede Staffel gilt mindestens ein Jahr. Beide Varianten schließen reguläre Mieterhöhungen nach § 558 BGB (Anpassung an ortsübliche Vergleichsmiete) aus. Praxis-Vergleich: Indexmiete ist bei niedriger Inflation günstiger für Mieter, bei hoher Inflation ungünstiger; Staffelmiete bietet Planungssicherheit für beide Seiten, kann aber bei moderaterer Inflation deutlich über dem ortsüblichen Niveau enden. Die Mietpreisbremse gilt bei der Indexmiete nur für die Miete zu Beginn (§ 557b Abs. 4 BGB), bei der Staffelmiete für jede einzelne Staffel (§ 557a Abs. 4 BGB).',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Kaltmiete, Warmmiete, Nebenkosten — die Begriffe',
        html: `<p>Wer eine Wohnung sucht, stößt schnell auf drei Begriffe, die leicht durcheinandergeraten. Die <strong>Kaltmiete</strong> (auch Nettokaltmiete oder Grundmiete) ist das reine Entgelt für die Wohnfläche — ohne jede Nebenleistung. Die <strong>Nebenkosten</strong> sind die umlagefähigen Betriebskosten, etwa für Wasser, Müll, Hausreinigung, Aufzug und Gebäudeversicherung, samt der Heizkosten. Beides zusammen ergibt die <strong>Warmmiete</strong> — den Betrag, der tatsächlich jeden Monat abgeht.</p><p>In Wohnungsanzeigen steht oft nur die Kaltmiete groß im Titel, weil sie niedriger und damit attraktiver wirkt. Für die eigene Budgetplanung zählt aber allein die Warmmiete. Dieser Rechner addiert Kaltmiete und Nebenkosten zur Warmmiete, ermittelt den Quadratmeterpreis und setzt die Warmmiete ins Verhältnis zu Ihrem Nettoeinkommen. So sehen Sie auf einen Blick, was die Wohnung wirklich kostet und ob die Belastung tragbar ist. Gerade beim Vergleich mehrerer Wohnungen lohnt es sich, immer dieselbe Größe heranzuziehen: Eine niedrige Kaltmiete mit hohen Nebenkosten kann am Ende teurer sein als eine höhere Kaltmiete mit knappen Betriebskosten. Eine Rechts- oder Finanzberatung ersetzt der Rechner nicht.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Warmmiete berechnen (Kalt + Nebenkosten + Heizung)',
        schritte: [
          { label: 'Kaltmiete', formel: 'Grundmiete für die Fläche', ergebnis: '650 €' },
          { label: 'Kalte Nebenkosten', formel: 'Wasser, Müll, Hausreinigung …', ergebnis: '130 €' },
          { label: 'Heizkosten', formel: 'Heizung + Warmwasser', ergebnis: '70 €' },
          { label: 'Warmmiete', formel: '650 + 130 + 70', ergebnis: '850 €' },
        ],
        fazit: 'Die Warmmiete von 850 Euro ist die Summe aus Kaltmiete und sämtlichen Nebenkosten — hier 650 Euro Grundmiete plus 200 Euro Betriebskosten, von denen ein Teil auf die kalten Nebenkosten und ein Teil auf Heizung und Warmwasser entfällt. Im Rechner oben tragen Sie Kaltmiete und Nebenkosten getrennt ein; die Aufteilung der Nebenkosten in kalte und warme Posten ist für die Gesamtsumme nicht entscheidend, hilft aber beim Prüfen der Abrechnung. Heizkosten schwanken stark mit Jahreszeit und Energiepreis: Der in der Vorauszahlung angesetzte Monatswert ist ein Durchschnitt, im Winter liegt der reale Verbrauch deutlich darüber. Genau deshalb ist die Warmmiete die ehrlichere Vergleichsgröße als die Kaltmiete — sie bildet ab, was monatlich tatsächlich vom Konto geht.',
      },
      {
        typ: 'tabelle',
        titel: 'Mietbestandteile im Überblick',
        kopf: ['Posten', 'Enthalten in', 'Beispielbetrag'],
        zeilen: [
          ['Grundmiete (Fläche)', 'Kaltmiete', '650 €'],
          ['Wasser / Abwasser', 'kalte Nebenkosten', '35 €'],
          ['Müllabfuhr', 'kalte Nebenkosten', '20 €'],
          ['Hausreinigung / Hausmeister', 'kalte Nebenkosten', '30 €'],
          ['Gebäudeversicherung, Grundsteuer', 'kalte Nebenkosten', '25 €'],
          ['Aufzug, Gartenpflege u. a.', 'kalte Nebenkosten', '20 €'],
          ['Heizung + Warmwasser', 'warme Nebenkosten', '70 €'],
          ['Warmmiete gesamt', 'Kaltmiete + Nebenkosten', '850 €'],
        ],
        fussnote: 'Beispielwerte für eine 65-m²-Wohnung. Die kalten Nebenkosten (hier rund 130 €) plus die Heizkosten (rund 70 €) ergeben die Nebenkosten von 200 €. Strom für die eigene Wohnung, Internet, Rundfunkbeitrag, Hausratversicherung und ein separat ausgewiesener Stellplatz gehören NICHT zur Warmmiete und kommen monatlich obendrauf. Welche Betriebskosten überhaupt umgelegt werden dürfen, regelt die Betriebskostenverordnung (§ 2 BetrKV); Verwaltungs- und Reparaturkosten zählen ausdrücklich nicht dazu.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mietbelastungsquote berechnen',
        schritte: [
          { label: 'Warmmiete', formel: 'Kaltmiete + Nebenkosten', ergebnis: '850 €' },
          { label: 'Monatliches Nettoeinkommen', formel: 'nach Steuern und SV', ergebnis: '2.500 €' },
          { label: 'Mietbelastung', formel: '850 € ÷ 2.500 € × 100', ergebnis: '34 %' },
          { label: 'Rest nach Miete', formel: '2.500 € − 850 €', ergebnis: '1.650 €' },
        ],
        fazit: 'Mit 34 Prozent liegt die Mietbelastung in diesem Beispiel über der oft genannten 30-Prozent-Marke. Entscheidend ist die Warmmiete, nicht die Kaltmiete, und als Basis dient das Nettoeinkommen — also das, was nach Steuern und Sozialabgaben übrig bleibt. Wer hier sein Bruttogehalt einsetzt, rechnet sich die Belastung künstlich niedrig. Nach Abzug der Miete bleiben 1.650 Euro für alle übrigen Ausgaben — Lebensmittel, Strom, Versicherungen, Mobilität, Sparen. Ob 34 Prozent tragbar sind, hängt stark von der Lebenssituation ab: In teuren Großstädten ist dieser Wert für Single-Haushalte fast die Regel, während er für eine Familie mit nur einem Einkommen schon eng werden kann. Die Quote ist ein Orientierungswert, kein starres Limit.',
      },
      {
        typ: 'text',
        titel: 'Wie viel Miete ist tragbar? Die 30-%-Faustregel',
        html: `<p>Die bekannteste Faustregel lautet: Die Warmmiete sollte höchstens 30 Prozent des Nettoeinkommens ausmachen. Der Gedanke dahinter ist einfach — bleiben mindestens 70 Prozent für alles andere, ist genug Spielraum für Lebenshaltung, Rücklagen und unerwartete Ausgaben. Die Regel ist griffig, aber bewusst grob: Sie unterscheidet nicht zwischen hohen und niedrigen Einkommen und ignoriert regionale Mietniveaus.</p><p>In der Praxis tragen Haushalte mit höherem Einkommen auch 35 oder 40 Prozent, weil der absolute Rest noch groß genug bleibt. Umgekehrt kann bei kleinem Einkommen schon eine Quote von 30 Prozent zu eng sein, wenn nach der Miete kaum etwas übrig bleibt. Hilfreich ist deshalb ein zweiter Blick auf den absoluten Restbetrag: Für eine Einzelperson sollten nach der Miete grob 800 bis 1.000 Euro im Monat bleiben. In teuren Städten liegt die realistische Belastung für Solo-Haushalte ohnehin oft bei 35 bis 45 Prozent — die 30-Prozent-Marke ist dort eher Wunsch als Wirklichkeit.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Tragbare Miete bei 2.500 € netto (30-%-Regel)',
        schritte: [
          { label: 'Nettoeinkommen', formel: 'monatlich', ergebnis: '2.500 €' },
          { label: '30-%-Grenze', formel: '2.500 € × 30 %', ergebnis: '750 €' },
          { label: 'Empfohlene Warmmiete (max.)', formel: '= 30-%-Grenze', ergebnis: '≤ 750 €' },
          { label: 'Beispiel-Warmmiete 850 € liegt …', formel: '850 € − 750 €', ergebnis: '100 € darüber' },
        ],
        fazit: 'Bei 2.500 Euro netto liegt die nach der 30-Prozent-Regel empfohlene Warmmiete bei höchstens 750 Euro. Eine Wohnung mit 850 Euro Warmmiete liegt also 100 Euro darüber — tragbar, aber mit weniger Puffer. Wer die 750-Euro-Grenze einhalten will, hat drei Stellschrauben: eine günstigere oder kleinere Wohnung, eine preiswertere Lage oder ein höheres Haushaltseinkommen, etwa durch Teilen der Wohnung in einer WG. Die Grenze ist kein Verbot: Viele Haushalte wohnen bewusst etwas teurer, weil ihnen Lage oder Größe wichtig sind, und sparen dafür an anderer Stelle. Wichtig ist nur, die Entscheidung mit offenen Augen zu treffen und den realen Restbetrag im Blick zu behalten — nicht erst, wenn die erste Nebenkostenabrechnung kommt.',
      },
      {
        typ: 'tabelle',
        titel: 'Belastungsquote richtig einordnen',
        kopf: ['Mietbelastung', 'Einordnung', 'Was es bedeutet'],
        zeilen: [
          ['bis 25 %', 'komfortabel', 'viel Spielraum zum Sparen und für Rücklagen'],
          ['25–30 %', 'solide', 'klassischer Richtwert, gut tragbar'],
          ['30–35 %', 'grenzwertig', 'in Großstädten oft normal, Puffer wird knapper'],
          ['35–40 %', 'angespannt', 'wenig Reserve, Rücklagen leiden'],
          ['über 40 %', 'kritisch', 'kaum Spielraum; Wohngeld/Alternativen prüfen'],
        ],
        fussnote: 'Die Schwellen sind Orientierungswerte, keine starren Grenzen. Maßgeblich ist immer der absolute Restbetrag nach der Miete und die persönliche Lebenssituation — ein Single mit hohem Einkommen verkraftet 38 Prozent leichter als eine Familie mit knappem Budget bei 30 Prozent. Bei dauerhaft hoher Belastung lohnt die Prüfung von Wohngeld (Mietzuschuss) oder bei sehr niedrigen Einkommen der Grundsicherung.',
      },
      {
        typ: 'text',
        titel: 'Warmmiete pro m² und Vergleich mit dem Mietspiegel',
        html: `<p>Der Quadratmeterpreis macht Wohnungen unterschiedlicher Größe vergleichbar. Man unterscheidet den Kaltmietpreis pro Quadratmeter (Kaltmiete geteilt durch Wohnfläche) und den Warmmietpreis pro Quadratmeter. In Wohnungsanzeigen und im Mietspiegel ist meist der Kaltpreis pro Quadratmeter gemeint. Bei 650 Euro Kaltmiete und 65 Quadratmetern sind das genau 10 Euro pro Quadratmeter — ein Wert, der je nach Stadt günstig oder teuer sein kann.</p><p>Zum Einordnen dient der örtliche Mietspiegel: eine Übersicht der ortsüblichen Vergleichsmieten einer Gemeinde, gegliedert nach Baujahr, Größe, Ausstattung und Lage. Ein qualifizierter Mietspiegel (§ 558d BGB) wird wissenschaftlich erstellt und mindestens alle zwei Jahre fortgeschrieben; er gilt vor Gericht als verlässliche Grundlage. Liegt die verlangte Kaltmiete pro Quadratmeter deutlich über dem Mietspiegelwert, kann in Gebieten mit Mietpreisbremse ein Anspruch auf Rückforderung bestehen. Den Quadratmeterpreis immer kalt vergleichen — sonst verzerren unterschiedlich hohe Nebenkosten das Bild.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Miete pro m² (Kaltmiete ÷ Wohnfläche)',
        schritte: [
          { label: 'Kaltmiete', formel: 'monatlich', ergebnis: '650 €' },
          { label: 'Wohnfläche', formel: 'laut Mietvertrag', ergebnis: '65 m²' },
          { label: 'Kaltmiete pro m²', formel: '650 € ÷ 65 m²', ergebnis: '10,00 €/m²' },
          { label: 'Warmmiete pro m²', formel: '850 € ÷ 65 m²', ergebnis: '≈ 13,08 €/m²' },
        ],
        fazit: 'Der Kaltmietpreis von 10 Euro pro Quadratmeter ist die Größe, die sich mit dem Mietspiegel und mit anderen Wohnungen vergleichen lässt. Der Warmpreis von rund 13,08 Euro zeigt dagegen die tatsächliche Quadratmeter-Belastung inklusive Nebenkosten. Beide Werte haben ihren Nutzen: der Kaltpreis fürs Vergleichen, der Warmpreis fürs Budget. Achten Sie beim Vergleich darauf, dass die Wohnfläche korrekt angegeben ist — Schrägen, Balkone und Keller werden nur anteilig oder gar nicht zur Wohnfläche gezählt. Weicht die im Vertrag genannte Fläche deutlich von der tatsächlichen ab (mehr als 10 Prozent), kann das mietrechtlich relevant sein. Eine zu groß angegebene Fläche senkt den ausgewiesenen Quadratmeterpreis und lässt die Wohnung günstiger wirken, als sie ist.',
      },
      {
        typ: 'vergleich',
        titel: 'Inklusiv- vs. exklusiv ausgewiesene Nebenkosten',
        spalteA: 'Warmmiete (NK inklusive)',
        spalteB: 'Kaltmiete + NK separat',
        zeilen: [
          { kriterium: 'Was in der Anzeige steht', a: 'ein Betrag, alles drin', b: 'Kaltmiete plus „zzgl. NK"' },
          { kriterium: 'Vergleichbarkeit', a: 'direkt mit anderer Warmmiete', b: 'erst nach Addition vergleichbar' },
          { kriterium: 'Risiko', a: 'bei einer Pauschale keine Nachzahlung, aber auch keine Rückzahlung', b: 'Vorauszahlung zu niedrig angesetzt, dann Nachzahlung' },
          { kriterium: 'Worauf achten', a: 'Pauschale oder Vorauszahlung?', b: 'NK realistisch? Jahresabrechnung prüfen' },
          { kriterium: 'Fürs Budget zählt', a: 'die Warmmiete', b: 'Kaltmiete + realistische NK' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor der Wohnungszusage prüfen',
        punkte: [
          'Warmmiete erfragen, nicht nur die Kaltmiete aus der Anzeige.',
          'Art der Nebenkosten klären: Pauschale oder Vorauszahlung mit Jahresabrechnung?',
          'Nebenkosten-Vorauszahlung auf Plausibilität prüfen — zu niedrige Werte führen zur Nachzahlung.',
          'Kaution prüfen: maximal drei Kaltmieten, in drei Raten zahlbar (§ 551 BGB).',
          'Kaltmiete pro Quadratmeter mit dem örtlichen Mietspiegel abgleichen.',
          'In Gebieten mit Mietpreisbremse prüfen, ob die Miete höchstens 10 % über der Vergleichsmiete liegt.',
          'Mietart klären: Standard-, Index- oder Staffelmiete — wie steigt die Miete künftig?',
          'Einmalige Einzugskosten einplanen: Kaution, Umzug, eventuell Renovierung.',
          'Stellplatz, Strom, Internet und Rundfunkbeitrag als Zusatzkosten mitrechnen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Nebenkosten-Vorauszahlung realistisch ansetzen',
        text: 'Ein häufiger Stolperstein sind zu niedrig angesetzte Nebenkosten-Vorauszahlungen. Manche Vermieter kalkulieren die monatliche Vorauszahlung knapp, damit die Warmmiete in der Anzeige attraktiver wirkt — die Lücke kommt dann ein Jahr später als Nachzahlung. Als grober Anhaltspunkt liegen die gesamten Nebenkosten inklusive Heizung oft bei rund 2,50 bis 3,50 Euro pro Quadratmeter und Monat. Liegt die ausgewiesene Vorauszahlung deutlich darunter, lohnt die Nachfrage nach der letzten Betriebskostenabrechnung. Planen Sie sicherheitshalber einen Puffer von 10 bis 15 Prozent auf die Nebenkosten ein, besonders bei schwankenden Energiepreisen. So vermeiden Sie, dass eine scheinbar günstige Wohnung am Jahresende zur teuren Überraschung wird.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Die 30-%-Regel ist eine Faustregel',
        text: 'Die 30-Prozent-Regel ist ein grober Orientierungswert, kein gesetzliches Limit und keine Bonitätsvorgabe. Je nach Einkommenshöhe, Haushaltsgröße und Region kann die sinnvolle Grenze deutlich darüber oder darunter liegen. In teuren Großstädten ist eine Belastung von 35 bis 45 Prozent für Single-Haushalte heute verbreitet; bei kleinem Einkommen kann dagegen schon ein Wert unter 30 Prozent eng werden. Maßgeblich ist immer, was nach der Miete real für Lebenshaltung und Rücklagen übrig bleibt. Alle Werte auf dieser Seite sind Beispielwerte zur Veranschaulichung; Mietniveaus und Nebenkosten unterscheiden sich stark nach Ort und Zeitpunkt. Dieser Rechner liefert eine Orientierung und ersetzt keine Rechts- oder Finanzberatung.',
      },
    ],
    quellen: [
      { titel: '§ 556 BGB: Vereinbarungen über Betriebskosten', url: 'https://www.gesetze-im-internet.de/bgb/__556.html', hinweis: 'Grundlage für umlagefähige Nebenkosten und die Betriebskostenabrechnung' },
      { titel: 'Betriebskostenverordnung (BetrKV)', url: 'https://www.gesetze-im-internet.de/betrkv/', hinweis: 'Welche Betriebskosten auf Mieter umgelegt werden dürfen (§ 2 BetrKV)' },
      { titel: '§ 556d BGB: Mietpreisbremse — zulässige Miethöhe bei Mietbeginn', url: 'https://www.gesetze-im-internet.de/bgb/__556d.html', hinweis: 'Verlängert bis 31.12.2029 (BT-Drs. 21/322 i.d.F. 21/631)' },
      { titel: 'ImmoScout24 WohnBarometer: Angebotsmieten im 3. Quartal 2026', url: 'https://www.immobilienscout24.de/unternehmen/news-medien/news/default-title/die-stadt-zieht-mietnachfrage-in-metropolen-und-grossstaedten-steigt-deutlich-die-mieten-bleiben-stabil/', hinweis: 'Bestand und Neubau, bundesweit und für die acht größten Städte (01.10.2026)' },
      { titel: '§ 558d BGB: Qualifizierter Mietspiegel', url: 'https://www.gesetze-im-internet.de/bgb/__558d.html', hinweis: 'wissenschaftlich erstellt, mind. alle zwei Jahre fortgeschrieben' },
    ],
  },
  {
    slug: 'heizkosten-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Heizkostenrechner',
    beschreibung: 'Heizkosten berechnen: Gas, Öl, Fernwärme, Wärmepumpe oder Pellets, verglichen bei gleicher Wärme.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Heizkostenrechner — Heizkosten berechnen',
    metaDescription: 'Heizkosten kostenlos berechnen: Gas, Öl, Fernwärme, Wärmepumpe und Pellets bei gleicher Wärme verglichen, mit Preisen für 2026 und Quellen.',
    keywords: ['heizkosten rechner', 'heizkosten berechnen', 'gaskosten rechner', 'heizung kosten', 'energiekosten rechner'],
    icon: '🔥',
    beispiel: `Beispiel: 80 m² × ${VERBRAUCH_GAS} kWh/m² × ${HZ1(HEIZPREIS.gas)} ct/kWh (Gas) = ${HZE(HK_GAS80.kostenJahr)} € pro Jahr (${HZE(HK_GAS80.kostenMonat)} €/Monat)`,
    faq: [
      {
        frage: 'Wie hoch sind die Heizkosten pro m² im Jahr?',
        antwort: `Mit ${VERBRAUCH_GAS} kWh Gas je Quadratmeter und den Durchschnittspreisen für 2026 sind es ${HZ2(HK_GAS100.kostenProQm)} € je m² im Jahr. Dieselbe Wärme kostet mit Heizöl ${HZ2(HK100.oel.kostenJahr / 100)} €, mit Fernwärme ${HZ2(HK100.fernwaerme.kostenJahr / 100)} €, mit Pellets ${HZ2(HK100.pellets.kostenJahr / 100)} € und mit einer Wärmepumpe ${HZ2(HK100.waermepumpe.kostenJahr / 100)} €. Das ist nur die Energie, Wartung und Anschaffung kommen dazu. Entscheidend ist das Haus: In einem Gebäude ab 2010 sind es mit Gas rund ${HZE(hkGasJeQm(VERBRAUCH_BAUJAHR.ab2010.verbrauch))} €, in einem bis 1983 rund ${HZE(hkGasJeQm(VERBRAUCH_BAUJAHR.bis1983.verbrauch))} € je m².`,
      },
      {
        frage: 'Welcher Energieträger ist am günstigsten?',
        antwort: `Je Kilowattstunde sind 2026 Pellets mit ${HZ1(HEIZPREIS.pellets)} ct am billigsten, vor Gas mit ${HZ1(HEIZPREIS.gas)} ct und Heizöl mit ${HZ1(HEIZPREIS.oel)} ct. Fernwärme kostet im Schnitt ${HZ1(HEIZPREIS.fernwaerme)} ct, Strom für die Wärmepumpe ${HZ1(HEIZPREIS.waermepumpe)} ct. Für die gleiche Wärme liegt trotzdem die Wärmepumpe vorn, weil sie aus einer Kilowattstunde Strom im Schnitt ${HZ1(JAZ_LUFT.mittel)} kWh Wärme macht: ${HZE(HK100.waermepumpe.kostenJahr)} € im Jahr bei 100 m², Pellets ${HZE(HK100.pellets.kostenJahr)} €, Gas ${HZE(HK100.gas.kostenJahr)} €. Pellets und Wärmepumpe kosten dafür in der Anschaffung mehr.`,
      },
      {
        frage: 'Wie viel kWh Heizenergie braucht man pro m²?',
        antwort: `Wohngebäude verbrauchten ${WAERMEVERBRAUCH.jahr} im Schnitt ${WAERMEVERBRAUCH.tatsaechlich} kWh je m² Wohnfläche für Heizung und Warmwasser, umgerechnet auf einen durchschnittlichen Winter ${WAERMEVERBRAUCH.witterungsbereinigt} (dena-Gebäudereport 2026). Nach den Energieausweisen von Ein- und Zweifamilienhäusern sind es bei einem Baujahr bis 1983 rund ${VERBRAUCH_BAUJAHR.bis1983.verbrauch} kWh, von 1995 bis 2002 rund ${VERBRAUCH_BAUJAHR.bis2002.verbrauch} und ab 2010 rund ${VERBRAUCH_BAUJAHR.ab2010.verbrauch}. Ihr eigener Wert steht in der Heizkostenabrechnung. Der Energieausweis bezieht sich auf die Gebäudenutzfläche, die größer ist als die Wohnfläche; multiplizieren Sie seinen Wert mit 1,2, bei beheiztem Keller mit 1,35.`,
      },
      {
        frage: 'Lohnt sich eine Wärmepumpe gegenüber Gas?',
        antwort: `Bei den laufenden Kosten meistens ja. Für 100 m² mit ${VERBRAUCH_GAS} kWh Gas je m² kostet die Energie im Jahr ${HZE(HK100.gas.kostenJahr)} €, der Strom für die Wärmepumpe ${HZE(HK100.waermepumpe.kostenJahr)} €. Gerechnet ist das mit einer Jahresarbeitszahl von ${HZ1(JAZ_LUFT.mittel)}, dem Schnitt aus Messungen in Bestandsgebäuden. Bis hinunter zu einer Jahresarbeitszahl von rund ${wpGleichstand(HEIZPREIS.waermepumpe)} bleibt der Strom billiger als das Gas. Ob sich der Umstieg insgesamt rechnet, hängt an Anschaffung und Förderung. Das rechnet der Wärmepumpen-Rechner mit Ihren Zahlen.`,
      },
      {
        frage: 'Soll ich den Durchschnittspreis oder meinen eigenen Tarif eintragen?',
        antwort: `Ihren eigenen. Die Vorgaben sind Durchschnitte für 2026, und die Abweichungen sind groß: Neue Gasverträge kosteten am ${GAS_NEUVERTRAG.stichtag} im Schnitt ${HZ1(HEIZPREIS_ZULETZT.gas)} ct/kWh, der Durchschnitt aller Verträge lag am ${PREISE_BNETZA.stichtag} bei ${HZ1(HEIZPREIS.gas)} ct. Teilen Sie den Betrag der letzten Jahresrechnung durch die Kilowattstunden. So steckt der Grundpreis mit drin.`,
      },
      {
        frage: 'Wie rechne ich Liter Heizöl oder Kilogramm Pellets in kWh um?',
        antwort: `Ein Liter Heizöl hat rund ${HEIZOEL_2026.kwhJeLiter} kWh, ein Kilogramm Pellets rund ${PELLETS_2026.kwhJeKg} kWh. 1.500 Liter Öl sind also rund ${HZE(1500 * HEIZOEL_2026.kwhJeLiter)} kWh, und ${HZE(HEIZOEL_2026.jahresmittel)} € je 100 Liter entsprechen ${HZ1(HEIZPREIS.oel)} ct/kWh. Bei Pellets ergeben ${HZE(PELLETS_2026.jahresmittel)} € je Tonne ${HZ1(HEIZPREIS.pellets)} ct/kWh. Auf der Gasrechnung stehen die Kilowattstunden schon.`,
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Heizkosten verstehen: Verbrauch mal Preis',
        html: `<p>Die jährlichen Heizkosten folgen einer einfachen Gleichung: <strong>Wohnfläche × Verbrauch je Quadratmeter × Energiepreis</strong>. Der Verbrauch in Kilowattstunden je Quadratmeter und Jahr (kWh/m²) sagt, wie viel Energie ein Quadratmeter im Jahr braucht. Mal Fläche ergibt das den Gesamtverbrauch, mal Preis die Jahreskosten.</p><p>Es gibt also <strong>zwei Stellschrauben</strong>. Der Verbrauch hängt vor allem am Gebäude: Dämmung, Fenster, Baujahr, dazu Ihre Gewohnheiten. Der Preis hängt am Energieträger und am Tarif. Ein Haus mit Gas und 100 kWh je m² kostet im Jahr so viel wie eines mit Pellets und ${HZE((100 * HEIZPREIS.gas) / HEIZPREIS.pellets)} kWh: Das eine spart über den Verbrauch, das andere über den Preis.</p><p>Der Rechner startet mit Durchschnittswerten für 2026. Ersetzen Sie sie durch die Werte aus Ihrer Abrechnung. Liegt das Ergebnis über der Summe Ihrer zwölf Abschläge, droht eine Nachzahlung. Dann lohnt es sich, den Abschlag früh anpassen zu lassen.</p><p>Schalten Sie im Rechner auf eine andere Heizung um, rechnet er den Verbrauch so um, dass <strong>gleich viel Wärme</strong> in der Wohnung ankommt. Nur so sind die Kosten vergleichbar: Eine Kilowattstunde Strom für die Wärmepumpe leistet viel mehr als eine Kilowattstunde Gas, dafür kostet sie auch mehr.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Fünf Heizungen, gleiche Wärme: Kosten für 100 m²',
        kopf: ['Energieträger', 'Davon wird Wärme', 'Verbrauch (kWh/m²)', 'Preis (ct/kWh)', 'Kosten im Jahr'],
        zeilen: HK_TRAEGER.map((t) => [
          HK100[t].label,
          t === 'waermepumpe' ? `das ${HZ1(NUTZUNGSGRAD.waermepumpe)}-Fache` : HZP(NUTZUNGSGRAD[t]),
          HZ1(HK100[t].verbrauchProQm),
          HZ1(HK100[t].preisProKwh),
          `${HZE(HK100[t].kostenJahr)} €`,
        ]),
        fussnote: `Startpunkt sind ${VERBRAUCH_GAS} kWh Gas je m², rund die Mitte zwischen dem tatsächlichen Verbrauch der Wohngebäude ${WAERMEVERBRAUCH.jahr} (${WAERMEVERBRAUCH.tatsaechlich} kWh) und dem auf einen durchschnittlichen Winter umgerechneten (${WAERMEVERBRAUCH.witterungsbereinigt} kWh). Die übrigen Verbräuche liefern dieselbe Wärme. Die Nutzungsgrade stammen aus dem Technikkatalog der Deutschen Energie-Agentur und gelten für neue Anlagen, der von Gas ist auf die abgerechneten Kilowattstunden umgerechnet. Der Wert der Wärmepumpe ist der Schnitt aus Messungen des Fraunhofer ISE an ${JAZ_LUFT.anlagen} Luft-Wasser-Wärmepumpen im Bestand. Nur Energie, ohne Wartung und Anschaffung.`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gasheizung, 100 m²: Schritt für Schritt',
        schritte: [
          { label: 'Gesamtverbrauch', formel: `100 m² × ${VERBRAUCH_GAS} kWh/m²`, ergebnis: `${HZE(HK_GAS100.verbrauchGesamt)} kWh/Jahr` },
          { label: 'Jahreskosten', formel: `${HZE(HK_GAS100.verbrauchGesamt)} kWh × ${HZ1(HEIZPREIS.gas)} ct ÷ 100`, ergebnis: `${HZE(HK_GAS100.kostenJahr)} €/Jahr` },
          { label: 'Kosten im Monat', formel: `${HZE(HK_GAS100.kostenJahr)} € ÷ 12`, ergebnis: `${HZ2(HK_GAS100.kostenMonat)} €/Monat` },
          { label: 'Heizkosten je Quadratmeter', formel: `${HZE(HK_GAS100.kostenJahr)} € ÷ 100 m²`, ergebnis: `${HZ2(HK_GAS100.kostenProQm)} €/m² im Jahr` },
        ],
        fazit: `Der Quadratmeterwert ist die nützlichste Vergleichsgröße. Mit dem tatsächlichen Durchschnitt von ${WAERMEVERBRAUCH.tatsaechlich} kWh wären es ${HZ2(hkGasJeQm(WAERMEVERBRAUCH.tatsaechlich))} € je m², mit dem witterungsbereinigten ${HZ2(hkGasJeQm(WAERMEVERBRAUCH.witterungsbereinigt))} €. Liegt Ihr Wert deutlich darüber, prüfen Sie zuerst den Verbrauch: Dämmung, Einstellung der Heizung, Warmwasser. Liegt der Verbrauch im Rahmen und die Rechnung trotzdem hoch, ist der Tarif das Problem.`,
      },
      {
        typ: 'tabelle',
        titel: 'Woher die Preise stammen: Durchschnitt 2026 und letzter Stand',
        kopf: ['Energieträger', 'Rechenwert', 'Bezug', 'Zuletzt oder Spanne'],
        zeilen: [
          ['Erdgas', `${HZ1(HEIZPREIS.gas)} ct`, `alle Verträge am ${PREISE_BNETZA.stichtag}`, `${HZ1(HEIZPREIS_ZULETZT.gas)} ct für neue Verträge am ${GAS_NEUVERTRAG.stichtag}`],
          ['Heizöl', `${HZ1(HEIZPREIS.oel)} ct`, `Mittel 2026: ${HZE(HEIZOEL_2026.jahresmittel)} € je 100 l`, `${HZ1(HEIZPREIS_ZULETZT.oel)} ct (${HZE(HEIZOEL_2026.zuletzt)} €) am ${HEIZOEL_2026.zuletztAm}`],
          ['Fernwärme', `${HZ1(HEIZPREIS.fernwaerme)} ct`, `Mischpreis am ${FERNWAERME_AGFW.stichtag}`, `meist ${HZ1(FERNWAERME_AGFW.von)} bis ${HZ1(FERNWAERME_AGFW.bis)} ct, je nach Netz`],
          ['Wärmepumpenstrom', `${HZ1(HEIZPREIS.waermepumpe)} ct`, `eigener Zähler, ${PREISE_BNETZA.stichtag}`, `${HZ1(PREISE_BNETZA.waermepumpeGemeinsam)} ct über den Haushaltszähler`],
          ['Holzpellets', `${HZ1(HEIZPREIS.pellets)} ct`, `Mittel 2026: ${HZE(PELLETS_2026.jahresmittel)} € je Tonne`, `${HZ1(HEIZPREIS_ZULETZT.pellets)} ct (${HZE(PELLETS_2026.zuletzt)} €) im ${PELLETS_2026.zuletztMonat}`],
        ],
        fussnote: `Alle Preise je Kilowattstunde mit Mehrwertsteuer, Strom, Gas und Fernwärme mit Grundpreis. Quellen: Monitoringbericht von Bundesnetzagentur und Bundeskartellamt, BDEW, EU-Kommission, Deutsches Pelletinstitut, AGFW. Wie stark ein einzelner Tagespreis täuscht, zeigt Heizöl: Im Januar 2026 kosteten 100 Liter im Schnitt ${HZE(HEIZOEL_2026.januar)} €, im Oktober ${HZE(HEIZOEL_2026.oktober)} €. Für eine Jahresrechnung taugt deshalb nur ein Mittelwert oder Ihre eigene Rechnung.`,
      },
      {
        typ: 'tabelle',
        titel: 'Was das Baujahr ausmacht: Verbrauch und Kosten für 100 m²',
        kopf: ['Baujahr', 'Verbrauch (kWh/m²)', 'Gas im Jahr', 'Wärmepumpe im Jahr'],
        zeilen: Object.values(VERBRAUCH_BAUJAHR).map(({ label, verbrauch }) => {
          const v = vergleicheHeizkosten(100, verbrauch, 'gas');
          return [label, String(verbrauch), `${HZE(v.find((x) => x.key === 'gas')!.kostenJahr)} €`, `${HZE(v.find((x) => x.key === 'waermepumpe')!.kostenJahr)} €`];
        }),
        fussnote: 'Durchschnitt der Energieausweise von Ein- und Zweifamilienhäusern nach dem Technikkatalog der Deutschen Energie-Agentur, umgerechnet auf die Wohnfläche und auf 5 kWh gerundet. Die Baujahre bis 1983 liegen so nah beieinander, dass sie hier eine Zeile bilden. Ab 2010 zählen auch Häuser mit Wärmepumpe mit, die wenig Energie einkaufen; mit Gas liegt der Verbrauch dort eher höher. Ein unsaniertes altes Haus kann weit über dem Durchschnitt liegen.',
      },
      {
        typ: 'text',
        titel: 'Was den Verbrauch treibt: Gebäude, Warmwasser, Gewohnheiten',
        html: `<p>Den größten Hebel hat die <strong>Gebäudehülle</strong>. Fassade, Dach, Kellerdecke und Fenster entscheiden, wie viel Wärme verloren geht. Zwischen einem durchschnittlichen Haus bis Baujahr 1983 und einem ab 2010 liegt beim Verbrauch der Faktor ${HZ1(VERBRAUCH_BAUJAHR.bis1983.verbrauch / VERBRAUCH_BAUJAHR.ab2010.verbrauch)}.</p><p>Dazu kommt das <strong>Warmwasser</strong>. Wird es nicht gemessen, setzt die Heizkostenverordnung in Ausnahmefällen 32 kWh je m² Wohnfläche an (§ 9 Abs. 2 HeizkostenV). Gemessen am witterungsbereinigten Durchschnitt von ${WAERMEVERBRAUCH.witterungsbereinigt} kWh ist das gut ein Fünftel, und dieser Teil sinkt nicht, wenn Sie das Haus dämmen.</p><p>Beim <strong>Heizverhalten</strong> zählt vor allem die Raumtemperatur: Jedes Grad weniger spart rund sechs Prozent. Stoßlüften statt gekippter Fenster, eine Absenkung in der Nacht und freie Heizkörper helfen zusätzlich. In einem Mehrfamilienhaus zählt auch die Lage: Eine Wohnung in der Mitte braucht weniger als eine unter dem Dach oder an der Giebelwand, weil sie von den Nachbarn mitgewärmt wird. Bei Gas und Öl kommt der <strong>Kessel</strong> dazu. Der Rechner nimmt eine Brennwertheizung an, bei der ${HZP(NUTZUNGSGRAD.gas)} der abgerechneten Gasmenge als Wärme ankommen. Ein alter Kessel schafft weniger, dieselbe Wohnung braucht dann mehr Gas.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Gas gegen Wärmepumpe: der direkte Vergleich für 100 m²',
        spalteA: 'Erdgas',
        spalteB: 'Luft-Wasser-Wärmepumpe',
        zeilen: [
          { kriterium: 'Verbrauch im Jahr', a: `${HZE(HK100.gas.verbrauchProQm * 100)} kWh Gas`, b: `${HZE(HK100.waermepumpe.verbrauchProQm * 100)} kWh Strom` },
          { kriterium: 'Preis', a: `${HZ1(HEIZPREIS.gas)} ct/kWh`, b: `${HZ1(HEIZPREIS.waermepumpe)} ct/kWh (eigener Zähler)` },
          { kriterium: 'Energiekosten im Jahr', a: `${HZE(HK100.gas.kostenJahr)} €`, b: `${HZE(HK100.waermepumpe.kostenJahr)} €` },
          { kriterium: 'Wartung und Reparaturen im Jahr', a: `rund ${HZE(wartungJahr('gas'))} €`, b: `rund ${HZE(wartungJahr('waermepumpe'))} €` },
          { kriterium: 'CO₂ im Jahr', a: `${hkCo2('gas')} t`, b: `${hkCo2('waermepumpe')} t (Strommix ${STROMMIX_CO2.jahr})` },
          { kriterium: 'Neue Anlage mit Einbau', a: `rund ${HZE(gasheizungBrutto(GASHEIZUNG_NETTO.von))}–${HZE(gasheizungBrutto(GASHEIZUNG_NETTO.bis))} €`, b: `${HZE(WP_ANGEBOTE.von)}–${HZE(WP_ANGEBOTE.bis)} € in ${WP_ANGEBOTE.anzahl} Angeboten, vor Förderung` },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wärmepumpe, 120 m²: wenig Strom, hoher Preis',
        schritte: [
          { label: 'Stromverbrauch', formel: `120 m² × ${HZ1(HK100.waermepumpe.verbrauchProQm)} kWh/m²`, ergebnis: `${HZE(HK_WP120.verbrauchGesamt)} kWh/Jahr` },
          { label: 'Jahreskosten', formel: `${HZE(HK_WP120.verbrauchGesamt)} kWh × ${HZ1(HEIZPREIS.waermepumpe)} ct ÷ 100`, ergebnis: `${HZ2(HK_WP120.kostenJahr)} €/Jahr` },
          { label: 'Kosten im Monat', formel: `${HZ2(HK_WP120.kostenJahr)} € ÷ 12`, ergebnis: `${HZ2(HK_WP120.kostenMonat)} €/Monat` },
          { label: 'Heizkosten je Quadratmeter', formel: `${HZ2(HK_WP120.kostenJahr)} € ÷ 120 m²`, ergebnis: `${HZ2(HK_WP120.kostenProQm)} €/m² im Jahr` },
        ],
        fazit: `Der Strom kostet je Kilowattstunde gut doppelt so viel wie Gas, und trotzdem sind es nur ${HZ2(HK_WP120.kostenProQm)} statt ${HZ2(HK_GAS100.kostenProQm)} € je m². Der Grund: Gut zwei Drittel der Wärme holt die Wärmepumpe aus der Umgebung. In den Messungen des Fraunhofer ISE lag die Jahresarbeitszahl von Luft-Wasser-Wärmepumpen in Bestandsgebäuden zwischen ${HZ1(JAZ_LUFT.von)} und ${HZ1(JAZ_LUFT.bis)}. Beim schlechtesten Wert steigen die Stromkosten in diesem Beispiel auf rund ${HZE((HK_WP120.kostenJahr * JAZ_LUFT.mittel) / JAZ_LUFT.von)} € im Jahr. Mit Gas wären es für dieselben 120 m² ${HZE(HK100.gas.kostenJahr * 1.2)} €.`,
      },
      {
        typ: 'text',
        titel: 'Heizung tauschen: Förderung, CO₂-Preis und neue Regeln für Gas und Öl',
        html: `<p>Beim Wechsel auf eine klimafreundliche Heizung zahlt die <strong>KfW (Zuschuss 458)</strong> ${BEG.grundfoerderung} Prozent Grundförderung. Selbstnutzer bekommen beim Tausch einer Öl-, Kohle- oder Nachtspeicherheizung oder einer mindestens 20 Jahre alten Gasheizung ${BEG.klimageschwindigkeitsbonus} Prozent Klimageschwindigkeitsbonus dazu und je nach Einkommen ${BEG_STUFE3.prozent}, ${BEG_STUFE2.prozent} oder ${BEG_STUFE1.prozent} Prozent Einkommensbonus. Zusammen sind es höchstens ${BEG.maxGesamtfoerderung} Prozent, in der niedrigsten Einkommensstufe ${BEG.maxGesamtfoerderungNiedrigesEinkommen} Prozent, von höchstens ${HZE(BEG.maxFoerderfaehigeKosten_einheit1)} € für die erste Wohnung. Ab dem 1. Februar 2027 sinken Klimabonus und Höchstbetrag jedes halbe Jahr.</p><p>Im Gas- und Ölpreis steckt der <strong>CO₂-Preis</strong>. Er liegt ${CO2_PREIS.jahre} zwischen ${CO2_PREIS.von} und ${CO2_PREIS.bis} € je Tonne (§ 10 Abs. 2 BEHG). Das sind bei Gas ${HZ1(co2Aufschlag('gas', CO2_PREIS.von))} bis ${HZ1(co2Aufschlag('gas', CO2_PREIS.bis))} ct je Kilowattstunde, bei Heizöl ${HZ1(co2Aufschlag('oel', CO2_PREIS.von))} bis ${HZ1(co2Aufschlag('oel', CO2_PREIS.bis))} ct, jeweils mit Mehrwertsteuer.</p><p>Neue <strong>Gas- und Ölheizungen</strong> bleiben erlaubt. Wer sie nach dem 29. Juli 2026 in ein bestehendes Haus einbauen lässt, muss aber einen Teil der Wärme aus klimafreundlichen Brennstoffen wie Biomethan decken: ab 2029 mindestens 10 Prozent, ab 2030 dann 15 Prozent, ab 2035 sind es 30 Prozent und ab 2040 schließlich 60 Prozent (§ 43 GModG). Was diese Brennstoffe dann kosten, ist offen. Rechnen Sie deshalb nicht mit dem heutigen Gaspreis für die ganze Lebensdauer. Was der Umstieg in Ihrem Fall kostet, rechnet der <a href="/wohnen/waermepumpen-rechner">Wärmepumpen-Rechner</a>.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Heizöl gegen Holzpellets für 100 m²',
        spalteA: 'Heizöl',
        spalteB: 'Holzpellets',
        zeilen: [
          { kriterium: 'Menge im Jahr', a: `rund ${HZE((HK100.oel.verbrauchProQm * 100) / HEIZOEL_2026.kwhJeLiter)} Liter`, b: `rund ${HZ1((HK100.pellets.verbrauchProQm * 100) / PELLETS_2026.kwhJeKg / 1000)} Tonnen` },
          { kriterium: 'Preis', a: `${HZ1(HEIZPREIS.oel)} ct/kWh`, b: `${HZ1(HEIZPREIS.pellets)} ct/kWh` },
          { kriterium: 'Energiekosten im Jahr', a: `${HZE(HK100.oel.kostenJahr)} €`, b: `${HZE(HK100.pellets.kostenJahr)} €` },
          { kriterium: 'Wartung und Reparaturen im Jahr', a: `rund ${HZE(wartungJahr('oel'))} €`, b: `rund ${HZE(wartungJahr('pellets'))} €` },
          { kriterium: 'CO₂ im Jahr', a: `${hkCo2('oel')} t`, b: `${hkCo2('pellets')} t (ohne das CO₂ aus dem Holz selbst)` },
          { kriterium: 'Platz', a: 'Öltank', b: 'Pelletlager' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Vorgaben ersetzen, wo Sie es besser wissen',
        text: `Die Vorgaben sind Durchschnitte und nur ein Startpunkt. Den Verbrauch nehmen Sie aus der Heizkostenabrechnung der letzten zwei bis drei Jahre, den Preis aus der Jahresrechnung: Betrag geteilt durch Kilowattstunden. Die ${HZ1(HEIZPREIS.waermepumpe)} ct für die Wärmepumpe gelten für einen eigenen Zähler mit Wärmepumpentarif. Läuft sie über den Haushaltszähler, waren es im Schnitt ${HZ1(PREISE_BNETZA.waermepumpeGemeinsam)} ct. Für 2027 ist die Stromsteuer gesenkt. Mit Mehrwertsteuer macht das rund ${HZ1(STROMSTEUER.entlastung2027Brutto)} ct je Kilowattstunde aus, sobald Ihr Anbieter die Senkung weitergibt.`,
      },
      {
        typ: 'checkliste',
        titel: 'Heizkosten senken: die wirksamsten Hebel',
        punkte: [
          'Raumtemperatur bewusst wählen: Jedes Grad weniger spart rund 6 % Heizenergie. 20 °C im Wohnzimmer und 18 °C im Schlafzimmer sind ein guter Richtwert.',
          'Stoßlüften statt Dauerkippen: mehrmals am Tag kurz weit öffnen, damit die Wände nicht auskühlen.',
          'Programmierbare Thermostate nutzen: Sie senken nachts und bei Abwesenheit von selbst ab.',
          'Heizkörper entlüften und freihalten: Gluckernde oder zugestellte Heizkörper geben weniger Wärme ab.',
          'Hydraulischen Abgleich machen lassen: Er verteilt die Wärme gleichmäßig, damit nicht ein Raum zu warm und der andere zu kalt ist.',
          'Vor dem Heizungstausch den eigenen Verbrauch kennen, dann Energieträger und Förderung vergleichen, nicht umgekehrt.',
          'Energieberatung nutzen: Das BAFA zahlt die Hälfte des Honorars, bei Ein- und Zweifamilienhäusern höchstens 650 €.',
          'Gas- und Stromtarif einmal im Jahr prüfen: Ein Wechsel senkt den Preis je Kilowattstunde, ohne dass Sie am Haus etwas ändern.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Verbrauch über mehrere Jahre mitteln',
        text: `Ein einzelnes Heizjahr sagt wenig, weil Winter verschieden sind. ${WAERMEVERBRAUCH.jahr} war mild: Der Verbrauch der Wohngebäude lag ${HZP(1 - WAERMEVERBRAUCH.tatsaechlich / WAERMEVERBRAUCH.witterungsbereinigt)} unter dem eines durchschnittlichen Winters. Mitteln Sie die Abrechnungen von zwei oder drei Jahren. Notieren Sie Ihren Wert einmal im Jahr: Steigt er plötzlich, ohne dass der Winter strenger war, stimmt etwas mit der Anlage oder ihrer Einstellung nicht.`,
      },
    ],
    quellen: [
      HEIZ_QUELLEN.monitoring,
      HEIZ_QUELLEN.bdewGas,
      HEIZ_QUELLEN.oel,
      HEIZ_QUELLEN.pellets,
      HEIZ_QUELLEN.fernwaerme,
      HEIZ_QUELLEN.dena,
      HEIZ_QUELLEN.kww,
      HEIZ_QUELLEN.ise,
      HEIZ_QUELLEN.ebev,
      HEIZ_QUELLEN.behg,
      HEIZ_QUELLEN.gmodg43,
      HEIZ_QUELLEN.energieberatung,
      { titel: '§ 9 HeizkostenV: Warmwasser', url: 'https://www.gesetze-im-internet.de/heizkostenv/__9.html' },
    ],
    affiliate: { programId: 'check24', context: 'heizkosten' },
  },
  {
    slug: 'grunderwerbsteuer-rechner',
    letzteAktualisierung: '2026-06-29',
    titel: 'Grunderwerbsteuerrechner',
    beschreibung: 'Grunderwerbsteuer und Kaufnebenkosten berechnen: Nach Bundesland mit Makler, Notar und Grundbuch.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Grunderwerbsteuer-Rechner — je Bundesland',
    metaDescription: 'Grunderwerbsteuer berechnen ✓ Alle 16 Bundesländer ✓ Mit Makler & Notarkosten ✓ Kaufnebenkosten gesamt. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['grunderwerbsteuer rechner', 'grunderwerbsteuer', 'kaufnebenkosten rechner', 'immobilien nebenkosten', 'grunderwerbsteuer bundesland'],
    icon: '🏡',
    beispiel: 'Beispiel: 300.000 € in NRW → 19.500 € Steuer (6,5%) + 10.710 € Makler + 4.500 € Notar + 1.500 € Grundbuch = 36.210 € Nebenkosten',
    faq: [
      {
        frage: 'Wie hoch ist die Grunderwerbsteuer?',
        antwort: 'Die Grunderwerbsteuer variiert je nach Bundesland zwischen 3,5% (Bayern) und 6,5% (Brandenburg, NRW, Saarland, Schleswig-Holstein). Bei einem Kaufpreis von 300.000 Euro sind das zwischen 10.500 und 19.500 Euro.',
      },
      {
        frage: 'Wie hoch sind die gesamten Kaufnebenkosten?',
        antwort: 'Die Kaufnebenkosten betragen insgesamt ca. 8–15% des Kaufpreises. Sie setzen sich zusammen aus: Grunderwerbsteuer (3,5–6,5%), Makler (ca. 3,57% Käuferanteil), Notar (ca. 1,5%) und Grundbuch (ca. 0,5%). Bei 300.000 € sind das 24.000 bis 45.000 €.',
      },
      {
        frage: 'Wann muss die Grunderwerbsteuer bezahlt werden?',
        antwort: 'Die Grunderwerbsteuer wird nach Beurkundung des Kaufvertrags vom Finanzamt festgesetzt. Der Bescheid kommt in der Regel 4–8 Wochen nach dem Notartermin. Die Zahlung ist innerhalb eines Monats fällig. Erst nach Bezahlung erteilt das Finanzamt die Unbedenklichkeitsbescheinigung, die für die Eigentumsumschreibung im Grundbuch nötig ist.',
      },
      {
        frage: 'Kann man die Grunderwerbsteuer von der Steuer absetzen?',
        antwort: 'Bei einer selbstgenutzten Immobilie ist die Grunderwerbsteuer leider nicht steuerlich absetzbar. Bei vermieteten Immobilien können die Kaufnebenkosten (inkl. Grunderwerbsteuer) über die Gebäudeabschreibung steuerlich geltend gemacht werden.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist die Grunderwerbsteuer?',
        html: `<p>Die <strong>Grunderwerbsteuer</strong> (GrESt) nach § 1 GrEStG fällt beim Kauf von Grundstücken, Häusern und Eigentumswohnungen an — und ist mit Abstand der größte einzelne Kaufnebenkostenposten. Ihre Höhe legt jedes Bundesland selbst fest; die Sätze reichen 2026 von 3,5 % in Bayern bis 6,5 % in mehreren Ländern. Bemessungsgrundlage ist der im notariellen Kaufvertrag vereinbarte Kaufpreis.</p><p>Dieser Rechner ermittelt die Grunderwerbsteuer für Ihr Bundesland und rechnet Makler, Notar und Grundbuch zu den gesamten Kaufnebenkosten zusammen. Diese Kosten müssen Sie aus Eigenkapital aufbringen — die Gesamtfinanzierung kalkulieren Sie mit dem <a href="/wohnen/baufinanzierung-rechner">Baufinanzierungs-Rechner</a>. Wer die Immobilie vermietet, kann die Nebenkosten über die Abschreibung geltend machen; eine Renditebetrachtung liefert der <a href="/wohnen/mietrendite-rechner">Mietrendite-Rechner</a>. Anders als die jährlich wiederkehrende Grundsteuer ist die Grunderwerbsteuer eine einmalige Steuer, die nur beim Eigentümerwechsel anfällt — sie sollte daher von Anfang an als fester Kaufnebenkostenblock eingeplant werden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kaufnebenkosten bei 300.000 € in NRW',
        schritte: [
          { label: 'Grunderwerbsteuer (NRW 6,5 %)', formel: '300.000 € × 6,5 %', ergebnis: '19.500 €' },
          { label: 'Maklerprovision (3,57 %)', formel: '300.000 € × 3,57 %', ergebnis: '10.710 €' },
          { label: 'Notarkosten (1,5 %)', formel: '300.000 € × 1,5 %', ergebnis: '4.500 €' },
          { label: 'Grundbuch (0,5 %)', formel: '300.000 € × 0,5 %', ergebnis: '1.500 €' },
          { label: 'Kaufnebenkosten gesamt', formel: '19.500 + 10.710 + 4.500 + 1.500', ergebnis: '36.210 €' },
        ],
        fazit: 'Bei 300.000 € Kaufpreis in Nordrhein-Westfalen summieren sich die Kaufnebenkosten auf 36.210 € — gut 12 % des Kaufpreises. Größter Brocken ist die Grunderwerbsteuer mit 19.500 €, gefolgt von der Maklerprovision. In Bayern läge die Grunderwerbsteuer bei nur 10.500 € (3,5 %), die Nebenkosten entsprechend niedriger. Wichtig: Banken finanzieren diese Nebenkosten in der Regel nicht mit — sie müssen aus Eigenkapital kommen und gehören von Anfang an in die Kaufplanung. Der Makleranteil entfällt, wenn ohne Makler oder direkt vom Bauträger gekauft wird; dann sinken die Nebenkosten auf rund 8,5 % des Kaufpreises. Wer flexibel beim Standort ist, kann über die Bundeslandwahl zusätzlich mehrere tausend Euro sparen.',
      },
      {
        typ: 'tabelle',
        titel: 'Grunderwerbsteuer aller 16 Bundesländer 2026',
        kopf: ['Bundesland', 'Satz', 'Bei 300.000 €'],
        zeilen: [
          ['Bayern', '3,5 %', '10.500 €'],
          ['Baden-Württemberg', '5,0 %', '15.000 €'],
          ['Niedersachsen', '5,0 %', '15.000 €'],
          ['Rheinland-Pfalz', '5,0 %', '15.000 €'],
          ['Sachsen-Anhalt', '5,0 %', '15.000 €'],
          ['Thüringen', '5,0 %', '15.000 €'],
          ['Hamburg', '5,5 %', '16.500 €'],
          ['Bremen', '5,5 %', '16.500 €'],
          ['Sachsen', '5,5 %', '16.500 €'],
          ['Berlin', '6,0 %', '18.000 €'],
          ['Hessen', '6,0 %', '18.000 €'],
          ['Mecklenburg-Vorpommern', '6,0 %', '18.000 €'],
          ['Brandenburg', '6,5 %', '19.500 €'],
          ['Nordrhein-Westfalen', '6,5 %', '19.500 €'],
          ['Saarland', '6,5 %', '19.500 €'],
          ['Schleswig-Holstein', '6,5 %', '19.500 €'],
        ],
        fussnote: 'Die Grunderwerbsteuer ist Ländersache (Art. 105 Abs. 2a GG), daher die große Spanne. Mehrere Länder haben ihre Sätze zuletzt geändert: Thüringen senkte zum 01.01.2024 als bislang einziges Land von 6,5 auf 5,0 %; Bremen erhöhte zum 01.07.2025 auf 5,5 %; Hamburg und Sachsen liegen seit 2023 bei 5,5 %. Bayern hält seit 2006 unverändert die niedrigsten 3,5 %. Maßgeblich ist der Satz zum Zeitpunkt des notariellen Kaufvertrags — nicht der bei Besichtigung oder Reservierung geltende. Wer einen Kauf über einen Jahreswechsel oder einen angekündigten Satzwechsel plant, sollte den Beurkundungstermin bewusst legen.',
      },
      {
        typ: 'tabelle',
        titel: 'Die Kaufnebenkosten im Überblick (bei 300.000 €)',
        kopf: ['Posten', 'Satz', 'Betrag', 'Finanzierbar?'],
        zeilen: [
          ['Grunderwerbsteuer', '3,5–6,5 %', '10.500–19.500 €', 'nein'],
          ['Maklerprovision (Käufer)', '~3,57 %', '10.710 €', 'nein'],
          ['Notarkosten', '~1,5 %', '4.500 €', 'nein'],
          ['Grundbuch', '~0,5 %', '1.500 €', 'nein'],
          ['Summe', '~8–15 %', '24.000–45.000 €', 'aus Eigenkapital'],
        ],
        fussnote: 'Die gesamten Kaufnebenkosten liegen je nach Bundesland und Maklereinsatz bei rund 8 bis 15 % des Kaufpreises. Banken finanzieren sie in aller Regel nicht mit, weil ihnen kein Gegenwert im Beleihungswert der Immobilie gegenübersteht — Sie müssen sie also aus eigenen Mitteln tragen. Wer ohne Makler oder direkt vom Bauträger kauft, spart den größten variablen Posten. Notar- und Grundbuchkosten richten sich nach der bundeseinheitlichen Gebührenordnung und lassen sich kaum beeinflussen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Maklerprovision seit 2020 geteilt',
        text: 'Seit Dezember 2020 gilt bei der Vermittlung von Wohnungen und Einfamilienhäusern an Verbraucher das Prinzip der geteilten Maklerprovision (§§ 656c, 656d BGB): Beauftragt der Verkäufer den Makler, muss der Käufer höchstens die Hälfte tragen, und er zahlt erst, wenn der Verkäufer seinen Anteil nachweislich beglichen hat. In der Praxis liegt der Käuferanteil meist bei 3,57 % inklusive Mehrwertsteuer, regional sind aber auch 2,38 % oder andere Sätze üblich; verhandelbar ist die Provision ebenfalls. Beim Kauf direkt vom Bauträger oder von privat ohne Makler entfällt sie ganz — das senkt die Nebenkosten spürbar. Achten Sie im Exposé und im Vertrag genau darauf, wer den Makler beauftragt hat und welcher Anteil auf Sie entfällt. Eine Provision, die der Käufer allein und in voller Höhe tragen soll, ist bei Wohnimmobilien an Verbraucher seit der Reform unwirksam — in diesem Fall sollten Sie die Aufteilung vor der Unterschrift korrigieren lassen.',
      },
      {
        typ: 'text',
        titel: 'Ablauf und Fälligkeit Schritt für Schritt',
        html: `<p>Der Weg zur Grunderwerbsteuer ist klar geregelt. Nach dem <strong>Notartermin</strong>, bei dem der Kaufvertrag beurkundet wird, meldet der Notar den Vorgang dem Finanzamt. Dieses setzt die Grunderwerbsteuer per Bescheid fest, der meist vier bis acht Wochen später eintrifft. Die <strong>Zahlung</strong> ist dann innerhalb eines Monats fällig. Erst wenn das Finanzamt den Eingang bestätigt, stellt es die <strong>Unbedenklichkeitsbescheinigung</strong> aus.</p><p>Ohne diese Bescheinigung trägt das Grundbuchamt den neuen Eigentümer nicht ein — die Grunderwerbsteuer ist also faktisch Voraussetzung für den Eigentumsübergang. Planen Sie die Liquidität entsprechend: Die Steuer wird früh fällig, lange bevor eine Mieteinnahme oder ein Verkaufserlös fließt. Anders als diese einmalige Steuer fällt die laufende <a href="/wohnen/grundsteuer-rechner">Grundsteuer</a> Jahr für Jahr an — beide gehören in die Gesamtkostenrechnung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Sonderfälle: Neubau, Bauträger und Erbbaurecht',
        html: `<p>Bei einem <strong>Neubau vom Bauträger</strong> kommt es darauf an, wie der Vertrag gestaltet ist. Wird ein bebautes oder zu bebauendes Grundstück als einheitliches Vertragswerk verkauft, erhebt das Finanzamt die Grunderwerbsteuer in der Regel auf den <strong>Gesamtpreis aus Grundstück und Gebäude</strong>. Kaufen Sie dagegen zuerst nur das Grundstück und beauftragen unabhängig davon ein Bauunternehmen, fällt die Steuer nur auf den Grundstückspreis an — die Finanzämter prüfen solche Konstellationen aber genau auf einen sachlichen Zusammenhang.</p><p>Auch beim <strong>Erbbaurecht</strong> entsteht Grunderwerbsteuer: Bemessungsgrundlage ist dann der kapitalisierte Erbbauzins über die Laufzeit, nicht ein Kaufpreis. Wer ein Haus auf fremdem Grund über einen Erbbauvertrag erwirbt, sollte diese Besonderheit einkalkulieren. In allen Zweifelsfällen lohnt der Blick in den Vertrag gemeinsam mit dem Notar — die Aufteilung der Bemessungsgrundlage entscheidet schnell über mehrere tausend Euro Steuer.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Wann gar keine Grunderwerbsteuer anfällt',
        text: 'Mehrere Erwerbsvorgänge sind von der Grunderwerbsteuer befreit. Käufe zwischen Ehegatten oder eingetragenen Lebenspartnern lösen keine Steuer aus, ebenso Übertragungen zwischen Verwandten in gerader Linie — also zwischen Eltern und Kindern, Großeltern und Enkeln. Auch der Erwerb durch Erbschaft oder Schenkung ist grunderwerbsteuerfrei; hier greift stattdessen die Erbschaft- oder Schenkungsteuer mit ihren eigenen Freibeträgen. Schließlich gilt eine Freigrenze von 2.500 € nach § 3 GrEStG: Bleibt der Kaufpreis darunter, fällt keine Steuer an. Wichtig ist, dass es sich um eine echte Freigrenze handelt — wird sie überschritten, ist der gesamte Betrag steuerpflichtig, nicht nur der übersteigende Teil.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Legaler Spartrick: bewegliches Inventar separat ausweisen',
        text: 'Auf mitgekauftes bewegliches Inventar fällt keine Grunderwerbsteuer an — besteuert wird nur der Erwerb des Grundstücks samt fest verbundener Bestandteile. Wird im Kaufvertrag etwa eine Einbauküche, eine Markise, ein Gartenhaus, eine Sauna oder eine hochwertige Sat-Anlage gesondert mit einem realistischen Wert ausgewiesen, mindert dieser Betrag die Bemessungsgrundlage. Bei einem Satz von 6,5 % spart jeder so ausgewiesene Tausender 65 € Steuer. Wichtig: Der Wert muss angemessen und nachweisbar sein — das Finanzamt erkennt überhöhte Inventaransätze nicht an und kann bei einem groben Missverhältnis die gesamte Aufteilung verwerfen. Als grobe Orientierung gelten Inventarwerte bis etwa 15 % des Kaufpreises als unkritisch; darüber sollten Belege bereitliegen.',
      },
      {
        typ: 'tabelle',
        titel: 'Wie viel das Bundesland ausmacht (300.000 €)',
        kopf: ['Bundesland', 'Satz', 'Grunderwerbsteuer', 'Mehr/Weniger ggü. Bayern'],
        zeilen: [
          ['Bayern', '3,5 %', '10.500 €', '—'],
          ['Hamburg', '5,5 %', '16.500 €', '+6.000 €'],
          ['Hessen', '6,0 %', '18.000 €', '+7.500 €'],
          ['Nordrhein-Westfalen', '6,5 %', '19.500 €', '+9.000 €'],
        ],
        fussnote: 'Dieselbe Immobilie kostet allein bei der Grunderwerbsteuer je nach Bundesland bis zu 9.000 € mehr — zwischen dem günstigen Bayern (3,5 %) und den teuersten Ländern mit 6,5 %. Wer beim Standort flexibel ist, etwa in einer Grenzregion sucht, kann das in die Entscheidung einbeziehen. Maßgeblich ist die Lage der Immobilie, nicht der Wohnsitz des Käufers. Eine Verlagerung eines Teils des Kaufpreises auf Inventar oder eine geschickte Vertragsgestaltung kann die Steuerlast zusätzlich senken, ersetzt aber nicht die fachliche Beratung im Einzelfall. Über die gesamten Nebenkosten gerechnet — Makler, Notar und Grundbuch kommen hinzu — fällt der Standortunterschied sogar noch etwas stärker ins Gewicht.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Hessengeld: Förderung für Erstkäufer in Hessen',
        text: 'Hessen gleicht einen Teil der Grunderwerbsteuer über das Hessengeld aus. Beim erstmaligen Erwerb selbstgenutzten Wohneigentums gibt es 10.000 € je erwachsenem Erwerber (maximal 20.000 € bei zwei Käufern) plus 5.000 € je Kind unter 18 Jahren, das mit einzieht — begrenzt auf die tatsächlich gezahlte Grunderwerbsteuer. Die Förderung ist ausdrücklich nicht einkommensabhängig. Wichtig: Es gibt keine Sofort-Kompensation — der Zuschuss wird erst nach dem Einzug über zehn Jahre in zehn gleichen Jahresraten ausgezahlt. Maßgeblich ist ein notarieller Kaufvertrag ab dem 01.03.2024, und es darf kein Vorbesitz an Wohneigentum bestehen, auch kein geerbtes oder in einem anderen Bundesland gelegenes. Der Antrag läuft digital über das Kundenportal der WIBank. Bundesweite Erstkäufer-Freibeträge sind bislang nur diskutiert, aber nicht beschlossen.',
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Immobilienkauf prüfen',
        punkte: [
          'Den Grunderwerbsteuersatz des Bundeslands kennen, in dem die Immobilie liegt.',
          'Alle Kaufnebenkosten einplanen — sie sind in der Regel nicht finanzierbar.',
          'Ausreichend Liquidität für die früh fällige Grunderwerbsteuer bereithalten.',
          'Bewegliches Inventar mit realistischem Wert separat im Kaufvertrag ausweisen.',
          'In Hessen prüfen, ob die Voraussetzungen für das Hessengeld erfüllt sind.',
          'Prüfen, ob der Kauf grunderwerbsteuerfrei ist (Familie, Erbschaft, unter 2.500 €).',
          'Bei Neubau oder Bauträger die Vertragsgestaltung auf die Bemessungsgrundlage prüfen.',
          'Die Unbedenklichkeitsbescheinigung abwarten — ohne sie keine Grundbuch-Umschreibung.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kurzfazit und Ausblick',
        text: 'Die Grunderwerbsteuer ist der größte einzelne Kaufnebenkostenposten und schwankt je nach Bundesland zwischen 3,5 und 6,5 % des Kaufpreises. Zusammen mit Makler, Notar und Grundbuch ergeben sich rund 8 bis 15 % Nebenkosten, die aus Eigenkapital zu tragen sind. Sparpotenzial bieten der separate Inventarausweis, der maklerfreie Kauf und — in Hessen — das Hessengeld. Bundesweite Erstkäufer-Freibeträge werden seit Jahren diskutiert, sind aber Stand 2026 nicht beschlossen; planen Sie deshalb mit den heute geltenden Sätzen. Dieser Rechner liefert eine erste Orientierung und ersetzt keine Steuerberatung — bei größeren Beträgen, gemischten Erwerben oder Gestaltungsfragen sind eine Steuerberaterin oder ein Notar die richtige Anlaufstelle. Da die Grunderwerbsteuer schnell fünfstellig wird, lohnt sich die frühe Auseinandersetzung mit Bundeslandsatz, Inventaraufteilung und möglichen Befreiungen praktisch immer.',
      },
    ],
    quellen: [
      { titel: 'Grunderwerbsteuergesetz (GrEStG) – gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/grestg_1983/' },
      { titel: 'GrEStG § 11 – Steuersatz (Länderzuständigkeit Art. 105 Abs. 2a GG)', url: 'https://www.gesetze-im-internet.de/grestg_1983/__11.html' },
      { titel: 'BGB §§ 656c/656d – Maklerkosten-Teilung bei Wohnimmobilien', url: 'https://www.gesetze-im-internet.de/bgb/__656c.html' },
      { titel: 'Hessisches Finanzministerium / WIBank – Hessengeld (Förderrichtlinie)', url: 'https://finanzen.hessen.de/initiativen/hessengeld' },
    ],
    affiliate: [
      { programId: 'cosmosdirekt', context: 'wohngebaeude' },
      { programId: 'wiso', context: 'grunderwerbsteuer', variant: 'compact' },
    ],
  },
  {
    slug: 'baufinanzierung-rechner',
    letzteAktualisierung: '2026-12-23',
    titel: 'Baufinanzierungs-Rechner',
    beschreibung: 'Baufinanzierung berechnen: Monatsrate, Gesamtkosten, Restschuld und Tilgungsplan für Ihre Immobilienfinanzierung.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Baufinanzierungs-Rechner — Rate & Zinsen',
    metaDescription: 'Baufinanzierung berechnen: Monatsrate, Kaufnebenkosten, Restschuld und Tilgungsplan ✓ Alle Bundesländer ✓ Sondertilgung ✓ KI-Erklärung.',
    keywords: ['baufinanzierung rechner', 'baufinanzierung berechnen', 'immobilienkredit rechner', 'hypothekenrechner', 'monatsrate immobilie', 'tilgungsplan', 'restschuld berechnen', 'immobilienfinanzierung', 'hauskauf rechner', 'baukredit rechner'],
    icon: '🏗️',
    beispiel: 'Kaufpreis 350.000 €, 70.000 € EK, NRW, 3,5% Zins, 2% Tilgung: → Nebenkosten: 42.245 €, Darlehen: 322.245 €, Rate: 1.477 €/Monat, Restschuld nach 15 J.: ca. 195.000 €.',
    faq: [
      {
        frage: 'Wie hoch sollte die monatliche Rate maximal sein?',
        antwort: 'Die monatliche Rate sollte maximal 35% Ihres Nettohaushaltseinkommens betragen. Bei einem Nettoeinkommen von 4.000 € wären das maximal 1.400 €. Bedenken Sie auch Rücklagen für Reparaturen, Versicherungen und unvorhergesehene Ausgaben — rechnen Sie mit ca. 1 €/m² Wohnfläche pro Monat für Instandhaltung.',
      },
      {
        frage: 'Wie viel Eigenkapital brauche ich für eine Immobilie?',
        antwort: 'Empfohlen werden 20-30% der Gesamtkosten (Kaufpreis + Nebenkosten). Mindestens sollten die Kaufnebenkosten (ca. 10-12% des Kaufpreises) aus Eigenkapital bezahlt werden. Je mehr Eigenkapital, desto bessere Zinskonditionen und desto geringer das Finanzierungsrisiko.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Sollzins und Effektivzins?',
        antwort: 'Der Sollzins (auch Nominalzins) ist der reine Zinssatz für das Darlehen. Der Effektivzins enthält zusätzlich alle Kreditnebenkosten und ist daher der bessere Vergleichswert. Für die Berechnung der monatlichen Rate wird der Sollzins verwendet, für den Kreditvergleich der Effektivzins.',
      },
      {
        frage: 'Was passiert nach Ende der Zinsbindung?',
        antwort: 'Nach der Zinsbindung müssen Sie die Restschuld weiterfinanzieren — entweder bei der gleichen Bank (Prolongation) oder bei einer anderen Bank (Umschuldung). Die neuen Konditionen richten sich nach dem dann aktuellen Zinsniveau. Tipp: Ein Forward-Darlehen sichert Ihnen bis zu 60 Monate im Voraus die aktuellen Zinsen.',
      },
      {
        frage: 'Lohnt sich Sondertilgung bei der Baufinanzierung?',
        antwort: 'Ja, Sondertilgungen lohnen sich fast immer. Sie reduzieren die Restschuld schneller, senken die Zinskosten und verkürzen die Gesamtlaufzeit. Achten Sie darauf, im Darlehensvertrag das Recht auf Sondertilgungen (meist 5-10% p.a.) zu vereinbaren, um keine Vorfälligkeitsentschädigung zahlen zu müssen.',
      },
      {
        frage: 'Wie hoch sind die Kaufnebenkosten in meinem Bundesland?',
        antwort: 'Die Nebenkosten setzen sich zusammen aus Grunderwerbsteuer (3,5-6,5% je nach Bundesland), Notar und Grundbuch (ca. 2%) und Makler (ca. 3,57%). In Bayern betragen die Nebenkosten ca. 9%, in NRW ca. 12%. Bei 350.000 € Kaufpreis sind das zwischen 31.500 € und 42.000 €.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie eine Baufinanzierung funktioniert',
        html: `<p>Eine Baufinanzierung ist ein zweckgebundener Kredit für Kauf oder Bau einer Immobilie — fast immer als <strong>Annuitätendarlehen</strong>. Dabei bleibt die monatliche Rate über die gesamte Zinsbindung gleich, doch ihre Zusammensetzung verschiebt sich: Anfangs steckt viel Zins und wenig Tilgung in der Rate, mit jeder Zahlung sinkt die Restschuld, der Zinsanteil wird kleiner und der Tilgungsanteil wächst. Die Höhe der Rate ergibt sich aus Darlehensbetrag, Sollzins und anfänglicher Tilgung.</p><p>Der Rechner ermittelt Ihre Monatsrate, die Kaufnebenkosten, das nötige Darlehen, die Restschuld nach Ende der Zinsbindung und einen vollständigen Tilgungsplan. Die größte Nebenkostenposition — die Grunderwerbsteuer — berechnen Sie für Ihr Bundesland mit dem <a href="/wohnen/grunderwerbsteuer-rechner">Grunderwerbsteuer-Rechner</a>. So sehen Sie auf einen Blick, ob die Finanzierung zu Ihrem Budget passt. Eine solide Faustregel: Die Monatsrate sollte rund 35 % des Nettohaushaltseinkommens nicht überschreiten, und die Kaufnebenkosten sollten aus eigenen Mitteln stammen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Hauptbeispiel: 350.000 € Kaufpreis in NRW',
        schritte: [
          { label: 'Grunderwerbsteuer (NRW 6,5 %)', formel: '350.000 € × 6,5 %', ergebnis: '22.750 €' },
          { label: 'Notar & Grundbuch (2 %)', formel: '350.000 € × 2 %', ergebnis: '7.000 €' },
          { label: 'Maklerprovision (3,57 %)', formel: '350.000 € × 3,57 %', ergebnis: '12.495 €' },
          { label: 'Kaufnebenkosten gesamt', formel: '22.750 + 7.000 + 12.495', ergebnis: '42.245 €' },
          { label: 'Gesamtkosten', formel: '350.000 € + 42.245 €', ergebnis: '392.245 €' },
          { label: 'Darlehensbetrag', formel: '392.245 € − 70.000 € EK', ergebnis: '322.245 €' },
          { label: 'Monatsrate (3,5 % Zins + 2 % Tilgung)', formel: '322.245 × 5,5 % ÷ 12', ergebnis: '1.477 €' },
          { label: 'Restschuld nach 15 Jahren', formel: 'aus dem Tilgungsplan', ergebnis: '~195.000 €' },
        ],
        fazit: 'Das Beispiel zeigt eindrücklich, wie stark die Kaufnebenkosten ins Gewicht fallen: Grunderwerbsteuer, Notar und Makler summieren sich in NRW auf 42.245 € — Geld, das Banken nur ungern mitfinanzieren und das deshalb aus Eigenkapital kommen sollte. Nach Abzug der Nebenkosten vom Eigenkapital von 70.000 € bleibt ein Darlehensbedarf von 322.245 €. Bei 3,5 % Sollzins und 2 % Anfangstilgung ergibt sich daraus eine Monatsrate von 1.477 €. Nach 15 Jahren Zinsbindung bleibt eine Restschuld von etwa 195.000 €, die anschließend weiterfinanziert werden muss.',
      },
      {
        typ: 'tabelle',
        titel: 'Kaufnebenkosten bei 350.000 € Kaufpreis',
        kopf: ['Posten', 'Satz', 'Betrag'],
        zeilen: [
          ['Grunderwerbsteuer (NRW)', '6,5 %', '22.750 €'],
          ['Notar & Grundbuch', '~2,0 %', '7.000 €'],
          ['Maklerprovision (Käuferanteil)', '~3,57 %', '12.495 €'],
          ['Summe Nebenkosten', '~12 %', '42.245 €'],
        ],
        fussnote: 'Die Kaufnebenkosten betragen je nach Bundesland und Maklereinsatz rund 9 bis 12 % des Kaufpreises und kommen zum eigentlichen Kaufpreis hinzu. Größter Posten ist die Grunderwerbsteuer, die von 3,5 % in Bayern bis 6,5 % in mehreren Ländern reicht. Notar und Grundbuchamt rechnen nach der Gebührenordnung ab, in der Praxis sind das rund 2 % des Kaufpreises. Die Maklerprovision wird seit Dezember 2020 bei selbstgenutztem Wohneigentum zwischen Käufer und Verkäufer geteilt; der Käuferanteil liegt meist bei 3,57 % inklusive Mehrwertsteuer. Entscheidend: Diese Kosten finanzieren Banken in der Regel nicht mit — sie müssen aus Eigenkapital aufgebracht werden und gehören von Anfang an fest in die Planung.',
      },
      {
        typ: 'tabelle',
        titel: 'Grunderwerbsteuer nach Bundesland 2026',
        kopf: ['Satz', 'Bundesländer'],
        zeilen: [
          ['3,5 %', 'Bayern'],
          ['5,0 %', 'Baden-Württemberg, Niedersachsen, Rheinland-Pfalz, Sachsen-Anhalt, Thüringen (2024 gesenkt)'],
          ['5,5 %', 'Hamburg (2023), Sachsen (2023), Bremen (seit 01.07.2025)'],
          ['6,0 %', 'Berlin, Hessen, Mecklenburg-Vorpommern'],
          ['6,5 %', 'Brandenburg, Nordrhein-Westfalen, Saarland, Schleswig-Holstein'],
        ],
        fussnote: 'Die Grunderwerbsteuer ist Ländersache, deshalb unterscheiden sich die Sätze deutlich. Bemessungsgrundlage ist der im Kaufvertrag vereinbarte Kaufpreis (§ 11 GrEStG); fällig wird die Steuer rund vier Wochen nach dem Steuerbescheid. Ohne ihre Zahlung stellt das Finanzamt keine Unbedenklichkeitsbescheinigung aus — und ohne diese erfolgt keine Eintragung ins Grundbuch. Käufe zwischen Ehegatten oder Verwandten in gerader Linie sind grunderwerbsteuerfrei, ebenso Erwerbe unterhalb der Freigrenze von 2.500 €. Mehrere Länder haben ihre Sätze zuletzt geändert: Thüringen senkte zum 01.01.2024 von 6,5 auf 5,0 %, Bremen hob zum 01.07.2025 auf 5,5 % an. Der Bundesdurchschnitt liegt bei rund 5,5 %. Wer beim Standort flexibel ist, kann durch die Wahl des Bundeslands deutlich sparen — bei 350.000 € Kaufpreis liegen zwischen Bayern (3,5 %) und NRW (6,5 %) über 10.000 € Unterschied allein bei der Grunderwerbsteuer.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Wie viel Eigenkapital brauchen Sie?',
        text: 'Als Faustregel empfehlen Fachleute 20 bis 30 % Eigenkapital, mindestens aber genug, um die Kaufnebenkosten plus 10 bis 20 % des Kaufpreises abzudecken. Der Grund: Banken finanzieren die Nebenkosten in der Regel nicht mit, und je mehr Eigenkapital Sie einbringen, desto niedriger ist der Beleihungsauslauf — also das Verhältnis von Darlehen zum Immobilienwert. Ein niedriger Beleihungsauslauf bedeutet ein geringeres Risiko für die Bank und damit spürbar bessere Zinskonditionen. Eine Vollfinanzierung über 100 % des Kaufpreises ist zwar möglich, wird aber mit deutlich höheren Zinsen erkauft und erhöht das Risiko, bei einem späteren Verkauf auf Restschulden sitzenzubleiben. Wer kann, hält zusätzlich eine Reserve für unerwartete Kosten zurück — das Eigenkapital bis auf den letzten Euro einzusetzen, ist selten ratsam. Auch Eigenleistungen am Bau, ein bereits vorhandenes Grundstück oder Bausparguthaben zählen als Eigenkapital und verbessern die Konditionen ebenso wie Bargeld auf dem Konto.',
      },
      {
        typ: 'vergleich',
        titel: 'Sollzins gegen Effektivzins',
        spalteA: 'Sollzins',
        spalteB: 'Effektivzins',
        zeilen: [
          { kriterium: 'Was er enthält', a: 'reiner Darlehenszins', b: 'Zins plus Kreditnebenkosten' },
          { kriterium: 'Wofür', a: 'Berechnung der Monatsrate', b: 'Vergleich von Angeboten' },
          { kriterium: 'Höhe', a: 'niedriger', b: 'etwas höher' },
          { kriterium: 'Im Rechner', a: 'für die Rate verwendet', b: 'beim Bankvergleich beachten' },
          { kriterium: 'Beispiel', a: '3,5 % Sollzins', b: 'z. B. 3,6 % effektiv' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wie die Anfangstilgung die Laufzeit verändert',
        schritte: [
          { label: '1 % Anfangstilgung', formel: 'Rate 1.208 €/Monat', ergebnis: '~40 Jahre' },
          { label: '2 % Anfangstilgung', formel: 'Rate 1.477 €/Monat', ergebnis: '~28 Jahre' },
          { label: '3 % Anfangstilgung', formel: 'Rate 1.745 €/Monat', ergebnis: '~22 Jahre' },
        ],
        fazit: 'Am Beispieldarlehen von 322.245 € bei 3,5 % Sollzins zeigt sich der Hebel der Anfangstilgung: Mit nur 1 % Tilgung beträgt die Rate zwar bequeme 1.208 €, die Rückzahlung zieht sich aber über rund 40 Jahre und kostet über die Laufzeit am meisten Zinsen. Mit 2 % Tilgung steigt die Rate auf 1.477 €, die Laufzeit sinkt auf etwa 28 Jahre. Bei 3 % sind es 1.745 € Rate und nur noch rund 22 Jahre. KfW und Verbraucherzentralen empfehlen mindestens 2 % Anfangstilgung. Durch die Annuität steigt der Tilgungsanteil ohnehin von Jahr zu Jahr automatisch an, weil der Zinsanteil mit sinkender Restschuld kleiner wird. Eine höhere Anfangstilgung bedeutet damit nicht nur schnellere Schuldenfreiheit, sondern über die Laufzeit auch deutlich geringere Gesamtzinskosten.',
      },
      {
        typ: 'text',
        titel: 'Zinsbindung und Anschlussfinanzierung',
        html: `<p>Die <strong>Zinsbindung</strong> legt fest, wie lange der vereinbarte Sollzins gilt — üblich sind 10, 15 oder 20 Jahre. Eine längere Bindung gibt mehr Planungssicherheit, kostet aber meist einen kleinen Zinsaufschlag. In Niedrigzinsphasen sichert eine lange Bindung günstige Konditionen, in Hochzinsphasen kann eine kürzere Bindung sinnvoll sein, um später zu besseren Sätzen umzuschulden. Eine vollständige Tilgung schon innerhalb der Zinsbindung schließt das Zinsänderungsrisiko ganz aus, erfordert aber eine hohe Anfangstilgung und damit eine höhere Rate.</p><p>Nach Ablauf der Zinsbindung bleibt fast immer eine Restschuld, die zum dann gültigen Zins weiterfinanziert wird — entweder bei derselben Bank (Prolongation) oder bei einer anderen (Umschuldung). Wer früh plant, sichert sich mit einem Forward-Darlehen bis zu rund 60 Monate im Voraus den heutigen Zins. Wird ein laufendes Darlehen vorzeitig abgelöst, kann eine Vorfälligkeitsentschädigung anfallen — deren Höhe schätzt der <a href="/wohnen/vorfaelligkeitsentschaedigung-rechner">Vorfälligkeitsentschädigungs-Rechner</a>.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Restschuld nach 15 Jahren und die Wirkung von Sondertilgungen',
        schritte: [
          { label: 'Darlehen zu Beginn', formel: 'Start', ergebnis: '322.245 €' },
          { label: 'Restschuld nach 15 J (ohne Extra)', formel: 'aus dem Tilgungsplan', ergebnis: '~195.000 €' },
          { label: 'Mit 200 €/Monat Sondertilgung', formel: '15 J × 12 × 200 €', ergebnis: '~36.000 € extra getilgt' },
          { label: 'Restschuld dann (grob)', formel: 'inkl. Zinsersparnis', ergebnis: '~150.000 €' },
          { label: 'Zinsersparnis', formel: 'über die Laufzeit', ergebnis: 'mehrere tausend €' },
        ],
        fazit: 'Nach 15 Jahren Zinsbindung sind beim Beispieldarlehen erst rund 127.000 € getilgt — es bleibt eine Restschuld von etwa 195.000 €, die zum dann gültigen Zins weiterfinanziert werden muss. Genau hier setzen Sondertilgungen an: Wer zusätzlich 200 € im Monat einzahlt, tilgt über 15 Jahre rund 36.000 € extra und drückt zusammen mit den ersparten Zinsen die Restschuld grob auf etwa 150.000 €. Das verkürzt die Restlaufzeit und senkt das Zinsänderungsrisiko bei der Anschlussfinanzierung. Je früher und je mehr getilgt wird, desto größer der Effekt — denn jeder getilgte Euro spart künftige Zinsen über die gesamte Restlaufzeit.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Sondertilgung: fast immer lohnend',
        text: 'Die meisten Banken räumen ein Sondertilgungsrecht von 5 bis 10 % der Darlehenssumme pro Jahr ein, das ohne Vorfälligkeitsentschädigung genutzt werden kann. Sondertilgungen lohnen sich fast immer: Sie senken die Restschuld schneller, sparen Zinsen über die gesamte Restlaufzeit und verkürzen die Gesamtlaufzeit spürbar. Wichtig ist, das Recht auf Sondertilgungen ausdrücklich im Darlehensvertrag festzuschreiben — sonst kann die Bank zusätzliche Zahlungen ablehnen oder eine Entschädigung verlangen. Schon kleine, regelmäßige Sonderzahlungen oder die jährliche Steuerrückerstattung wirken über die Jahre stark. Ein kurzer Vergleich lohnt dennoch: Bringt eine sichere Geldanlage mehr Rendite, als der Sollzins kostet, kann auch das Anlegen sinnvoll sein — bei heutigen Bauzinsen ist die Tilgung aber meist die bessere Wahl. Wer ein vereinbartes Sondertilgungsrecht nicht nutzt, verschenkt es: Meist verfällt der nicht genutzte Anteil Jahr für Jahr und lässt sich nicht ansparen.',
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Kreditabschluss prüfen',
        punkte: [
          'Haushaltsrechnung aufstellen: Die Monatsrate sollte etwa 35 % des Nettohaushaltseinkommens nicht übersteigen.',
          'Eigenkapital prüfen — mindestens die Kaufnebenkosten, besser plus 10 bis 20 % des Kaufpreises.',
          'Die Grunderwerbsteuer für das jeweilige Bundesland einplanen; sie ist nicht finanzierbar.',
          'Ein Sondertilgungsrecht von 5 bis 10 % pro Jahr im Vertrag vereinbaren.',
          'Mindestens zwei bis drei Finanzierungsangebote einholen und über den Effektivzins vergleichen.',
          'Eine Instandhaltungsrücklage von etwa 1 €/m² Wohnfläche und Monat einkalkulieren.',
          'Bei Neubau oder Sanierung zinsgünstige KfW-Förderkredite und Zuschüsse prüfen.',
          'Eine Anfangstilgung von mindestens 2 % wählen, um die Laufzeit im Rahmen zu halten.',
          'Die Anschlussfinanzierung frühzeitig bedenken — die Restschuld nach der Zinsbindung im Blick behalten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Geplanter GrESt-Freibetrag und Schlusshinweis',
        text: 'Seit einiger Zeit diskutiert das Bundesfinanzministerium einen Grunderwerbsteuer-Freibetrag für Erstkäufer in der Größenordnung von 250.000 bis 400.000 €. Wichtig: Das ist Stand 2026 nur eine Diskussion — es liegt kein Gesetzentwurf vor und nichts ist beschlossen. Planen Sie Ihren Kauf deshalb mit den heute geltenden Sätzen und warten Sie nicht auf eine mögliche Reform. Dieser Rechner liefert eine unverbindliche Orientierung: Die tatsächlichen Konditionen hängen von Bonität, Beleihungsauslauf, Bank und Zinsniveau ab, und der Tilgungsplan ist eine Modellrechnung ohne Gewähr. Er ersetzt keine Finanzierungs- oder Steuerberatung. Holen Sie vor dem Abschluss mehrere Angebote ein und lassen Sie sich bei Bedarf unabhängig beraten. Schon ein Zehntelprozentpunkt weniger Zins spart bei einem sechsstelligen Darlehen über die Laufzeit mehrere tausend Euro — der Vergleich mehrerer Angebote lohnt sich daher immer.',
      },
    ],
    quellen: [
      { titel: 'Grunderwerbsteuergesetz (GrEStG) § 11 – gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/grestg_1983/__11.html' },
      { titel: 'Bundesministerium der Finanzen – Grunderwerbsteuer (Länderzuständigkeit)', url: 'https://www.bundesfinanzministerium.de/' },
      { titel: 'KfW – Wohneigentum & Baufinanzierung (Tilgung/Anschlussfinanzierung)', url: 'https://www.kfw.de/inlandsfoerderung/Privatpersonen/Neubau/' },
      { titel: 'Verbraucherzentrale – Baufinanzierung: Tilgung, Zinsbindung, Sondertilgung', url: 'https://www.verbraucherzentrale.de/wissen/geld-versicherungen/sparen-und-anlegen/baufinanzierung' },
    ],
    affiliate: { programId: 'cosmosdirekt', context: 'bauherrenhaftpflicht' },
  },
  {
    slug: 'quadratmeter-rechner',
    letzteAktualisierung: '2026-06-18',
    titel: 'Quadratmeter-Rechner',
    beschreibung: 'Fläche in m² berechnen: Rechteck, Kreis, Dreieck, L-Form, Trapez. Mehrere Flächen addieren.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Quadratmeter-Rechner — Fläche in m² berechnen',
    metaDescription: 'Quadratmeter berechnen ✓ Rechteck, Kreis, Dreieck, L-Form ✓ Mehrere Flächen addieren ✓ Kostenlos. Jetzt Fläche berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['quadratmeter rechner', 'fläche berechnen', 'qm rechner', 'm2 rechner', 'flächenrechner', 'wohnfläche berechnen', 'quadratmeter berechnen formel'],
    icon: '📐',
    beispiel: 'Rechteck 5 m × 4 m: A = 5 × 4 = 20 m². Kreis mit r = 3 m: A = π × 3² ≈ 28,27 m². Dreieck 6 m × 4 m: A = (6 × 4) / 2 = 12 m².',
    // W19-Goldstandard: quadratmeter-rechner auf volle Tiefe (16 Bausteine, ~1.560 W),
    // Leitformat „beispielrechnung" (6× dominant). WOHN-Kontext (WoFlV, Miete/m², BGH),
    // disjunkt zu mathe/flaechenrechner (reine Geometrie) — eigener vergleich-Baustein
    // Wohnfläche vs. Grundfläche. Geometrie-Logik aus lib/berechnungen/quadratmeter.ts
    // gespiegelt (l×b, Summe, Einheiten ×10000/×1e6); WoFlV-Anrechnung gegen § 4 WoFlV
    // verifiziert (≥2 m 100 %, 1–<2 m 50 %, <1 m 0 %, Balkon i.d.R. 25 %). erklaerung Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wohnfläche berechnen — warum die Methode zählt',
        html: `<p>„Wie viele Quadratmeter hat die Wohnung?" klingt nach einer simplen Frage — ist es aber nicht. Denn dieselbe Wohnung kann je nach <strong>Berechnungsmethode</strong> unterschiedlich groß ausfallen. Die nackte Grundfläche (Länge × Breite aller Räume) ist nur der Ausgangspunkt.</p><p>Für Miete, Mietspiegel und Nebenkostenabrechnung zählt die <strong>Wohnfläche</strong> nach der <strong>Wohnflächenverordnung (WoFlV)</strong>. Sie rechnet bestimmte Bereiche nur anteilig: Flächen unter Dachschrägen, Balkone und Terrassen zählen nicht voll. Deshalb ist die Wohnfläche fast immer kleiner als die reine Grundfläche.</p><p>Dieser Rechner ermittelt zunächst die geometrische Fläche jedes Raumes (Rechteck, Kreis, Dreieck, L-Form, Trapez) und summiert sie. Bei Dachschrägen oder Balkonen teilen Sie die Fläche in Zonen auf und setzen die anrechenbaren Anteile an. So kommen Sie von der Grundfläche zur korrekten Wohnfläche — der Zahl, auf die es im Mietvertrag wirklich ankommt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rechteckiger Raum (Länge × Breite)',
        schritte: [
          { label: 'Länge des Raumes', formel: '5,2 m', ergebnis: '5,2 m' },
          { label: 'Breite des Raumes', formel: '4,0 m', ergebnis: '4,0 m' },
          { label: 'Fläche = Länge × Breite', formel: '5,2 m × 4,0 m', ergebnis: '20,8 m²' },
        ],
        fazit: 'Ein rechteckiger Raum von 5,2 m × 4,0 m hat 20,8 m². Das ist die Grundformel für jeden geraden Raum — bei verwinkelten Grundrissen zerlegt man die Fläche in mehrere Rechtecke und addiert sie.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Ganze Wohnung: Räume summieren',
        schritte: [
          { label: 'Wohnzimmer (5 × 4 m)', formel: '20,0 m²', ergebnis: '20,0 m²' },
          { label: 'Schlafzimmer (4 × 3,5 m)', formel: '14,0 m²', ergebnis: '14,0 m²' },
          { label: 'Küche (3 × 2,5 m)', formel: '7,5 m²', ergebnis: '7,5 m²' },
          { label: 'Bad (2,5 × 2 m) + Flur (4 × 1,2 m)', formel: '5,0 + 4,8 m²', ergebnis: '9,8 m²' },
          { label: 'Gesamtfläche', formel: '20 + 14 + 7,5 + 9,8', ergebnis: '51,3 m²' },
        ],
        fazit: 'Die Wohnung kommt auf 51,3 m². Jeder Raum wird einzeln berechnet und summiert — genau das übernimmt die Funktion „Weitere Fläche hinzufügen". Wände, Treppen über drei Stufen und Türnischen zählen dabei nicht mit (§ 3 WoFlV).',
      },
      {
        typ: 'beispielrechnung',
        titel: 'L-förmiger Raum: in Rechtecke zerlegen',
        schritte: [
          { label: 'Teil-Rechteck 1 (Hauptraum)', formel: '5 m × 4 m', ergebnis: '20,0 m²' },
          { label: 'Teil-Rechteck 2 (Anbau)', formel: '3 m × 2,5 m', ergebnis: '7,5 m²' },
          { label: 'L-Form gesamt', formel: '20 + 7,5', ergebnis: '27,5 m²' },
        ],
        fazit: 'Ein L-förmiger Raum wird in zwei Rechtecke zerlegt und addiert: 27,5 m². Der Rechner bietet dafür den Modus „L-Form" — so lassen sich verwinkelte Grundrisse ohne Trigonometrie exakt erfassen.',
      },
      {
        typ: 'text',
        titel: 'Wohnflächenverordnung: was zählt wie viel',
        html: `<p>Die <strong>Wohnflächenverordnung (WoFlV)</strong> regelt seit 2004, welche Flächen in welchem Umfang zur Wohnfläche gehören. Maßgeblich ist die <strong>lichte Höhe</strong> an der jeweiligen Stelle — also der Abstand von Boden zu Decke.</p><p>Voll angerechnet werden Flächen mit einer Höhe von <strong>mindestens 2 m</strong>. Liegt die Höhe zwischen <strong>1 m und unter 2 m</strong> — der klassische Dachschrägen-Fall — zählt die Fläche nur <strong>zur Hälfte</strong>. Bereiche unter <strong>1 m</strong> Höhe zählen <strong>gar nicht</strong>. Unbeheizbare Wintergärten und Schwimmbäder werden zur Hälfte angerechnet.</p><p><strong>Balkone, Loggien, Dachgärten und Terrassen</strong> zählen in der Regel zu einem Viertel (25 %), höchstens jedoch zur Hälfte (§ 4 Nr. 4 WoFlV). Keller, Waschküche, Heizungsraum, Abstellräume außerhalb der Wohnung und Garagen gehören <strong>nicht</strong> zur Wohnfläche. Diese Regeln erklären, warum die Wohnfläche einer Dachgeschosswohnung oft deutlich unter ihrer Grundfläche liegt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'WoFlV: Anrechnung der Flächen (§ 4)',
        kopf: ['Bereich', 'Anrechnung zur Wohnfläche', 'WoFlV'],
        zeilen: [
          ['Räume / Raumteile, lichte Höhe ≥ 2 m', '100 %', '§ 4 Nr. 1'],
          ['Raumteile 1 m bis unter 2 m (Dachschräge)', '50 %', '§ 4 Nr. 2'],
          ['Raumteile unter 1 m', '0 %', 'nicht angerechnet'],
          ['Unbeheizbarer Wintergarten, Schwimmbad', '50 %', '§ 4 Nr. 3'],
          ['Balkon, Loggia, Dachgarten, Terrasse', 'i. d. R. 25 % (max. 50 %)', '§ 4 Nr. 4'],
          ['Keller, Waschküche, Garage', '0 %', '§ 2 Abs. 3'],
        ],
        fussnote: 'Nach § 4 WoFlV. Treppen mit mehr als drei Stufen, Türnischen und Schornsteine zählen bei der Grundfläche nicht mit (§ 3 Abs. 3 WoFlV). Maßgeblich ist die lichte Höhe an der jeweiligen Stelle.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Dachschräge: anrechenbare Fläche je Zone',
        schritte: [
          { label: 'Zone ≥ 2 m Höhe (volle Anrechnung)', formel: '12 m² × 100 %', ergebnis: '12,0 m²' },
          { label: 'Zone 1–2 m Höhe (halbe Anrechnung)', formel: '6 m² × 50 %', ergebnis: '3,0 m²' },
          { label: 'Zone unter 1 m (keine Anrechnung)', formel: '2 m² × 0 %', ergebnis: '0,0 m²' },
          { label: 'Anrechenbare Wohnfläche', formel: '12 + 3 + 0', ergebnis: '15,0 m²' },
        ],
        fazit: 'Ein Dachzimmer mit 20 m² Grundfläche bringt nur 15 m² anrechenbare Wohnfläche. Messen Sie die Breite des Raumes an den Stellen, wo die Höhe 1 m und 2 m erreicht — so trennen Sie die drei Zonen sauber.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Balkon mit 25 % Anrechnung',
        schritte: [
          { label: 'Tatsächliche Balkonfläche', formel: '8 m²', ergebnis: '8 m²' },
          { label: 'Anrechnung nach § 4 Nr. 4 WoFlV', formel: '8 m² × 25 %', ergebnis: '2,0 m²' },
          { label: 'Bei hochwertigem Balkon (max.)', formel: '8 m² × 50 %', ergebnis: '4,0 m²' },
        ],
        fazit: 'Ein 8-m²-Balkon zählt regulär mit 2 m² zur Wohnfläche, höchstens mit 4 m². Wer einen 8-m²-Balkon im Vertrag voll als Wohnfläche findet, sollte nachrechnen — das ist nach WoFlV nicht zulässig.',
      },
      {
        typ: 'text',
        titel: 'Wohnfläche vs. Grundfläche vs. Nutzfläche',
        html: `<p>Drei Begriffe werden gern verwechselt. Die <strong>Grundfläche</strong> ist die reine Bodenfläche eines Raumes (Länge × Breite), ohne jede Anrechnungsregel — sie ist die Basis aller weiteren Berechnungen und wird in der Architektur nach DIN 277 verwendet.</p><p>Die <strong>Wohnfläche</strong> nach WoFlV leitet sich daraus ab, rechnet aber Dachschrägen, Balkone und unbeheizte Räume nur anteilig. Sie ist die rechtlich relevante Größe für <strong>Mietvertrag, Mietspiegel, Wohngeld und Nebenkosten</strong> — und meist kleiner als die Grundfläche.</p><p>Die <strong>Nutzfläche</strong> (ebenfalls DIN 277) umfasst alle nutzbaren Flächen eines Gebäudes nach Zweck — auch Keller, Technik- und Lagerräume, die nicht zur Wohnfläche zählen. Für Mieter ist fast immer die <strong>Wohnfläche</strong> die entscheidende Zahl. Wer ein Angebot prüft, sollte deshalb klären, welcher Flächenbegriff gemeint ist — gerade bei Neubau-Exposés steht oft die größere Grund- oder Nutzfläche im Vordergrund.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Wohnfläche vs. Grundfläche im Direktvergleich',
        spalteA: 'Wohnfläche (WoFlV)',
        spalteB: 'Grundfläche (DIN 277)',
        zeilen: [
          { kriterium: 'Wofür maßgeblich', a: 'Miete, Mietspiegel, Wohngeld', b: 'Bau, Architektur, Planung' },
          { kriterium: 'Dachschrägen', a: 'anteilig (50 % bzw. 0 %)', b: 'voll gezählt' },
          { kriterium: 'Balkon / Terrasse', a: 'i. d. R. 25 %', b: 'separat ausgewiesen' },
          { kriterium: 'Tendenz', a: 'meist kleiner', b: 'meist größer' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Miete pro Quadratmeter',
        schritte: [
          { label: 'Kaltmiete pro Monat', formel: '850 €', ergebnis: '850 €' },
          { label: 'Wohnfläche', formel: '65 m²', ergebnis: '65 m²' },
          { label: 'Miete pro m² (Kaltmiete ÷ Fläche)', formel: '850 € ÷ 65 m²', ergebnis: '13,08 €/m²' },
        ],
        fazit: 'Die Wohnung kostet 13,08 € Kaltmiete pro Quadratmeter. Dieser Wert macht Wohnungen vergleichbar und ist die Grundlage für den Abgleich mit dem örtlichen Mietspiegel — weshalb die korrekte Wohnfläche so wichtig ist.',
      },
      {
        typ: 'tabelle',
        titel: 'Flächeneinheiten umrechnen',
        kopf: ['Einheit', 'Entspricht', 'Verwendung'],
        zeilen: [
          ['1 m²', '10.000 cm²', 'Wohnfläche, Zimmer'],
          ['1 m²', '≈ 10,76 Quadratfuß (sq ft)', 'US-/UK-Angaben'],
          ['1 Ar (a)', '100 m²', 'kleine Grundstücke'],
          ['1 Hektar (ha)', '10.000 m² = 100 Ar', 'Landwirtschaft, Parks'],
          ['1 Quadratfuß', '≈ 0,0929 m²', 'Umrechnung aus sq ft'],
        ],
        fussnote: 'Der Rechner zeigt cm², mm², Ar und Hektar automatisch an. Für internationale Angebote ist der Quadratfuß relevant: 1 m² ≈ 10,76 sq ft, 1 sq ft ≈ 0,0929 m².',
      },
      {
        typ: 'text',
        titel: 'Häufige Fehler beim Ausmessen',
        html: `<p>Beim Selbstausmessen schleichen sich typische Fehler ein. Der häufigste: zwar von Wand zu Wand messen, aber <strong>Heizkörpernischen, Erker oder Sockelleisten</strong> falsch behandeln. Gemessen wird die lichte Bodenfläche des Raumes; die Wände selbst zählen nicht mit.</p><p>Zweiter Fehler: <strong>Dachschrägen pauschal</strong> abziehen, statt die drei Höhenzonen sauber zu trennen. Wer einfach „ein Drittel weniger" rechnet, liegt oft daneben — entscheidend sind die tatsächlichen Breiten an der 1-m- und 2-m-Linie.</p><p>Dritter Fehler: den <strong>Balkon voll mitzählen</strong>. Er gehört nur zu 25 % (höchstens 50 %) zur Wohnfläche. Und schließlich werden <strong>Räume vergessen oder doppelt erfasst</strong> — gerade bei verwinkelten Grundrissen hilft eine kleine Skizze mit nummerierten Teilflächen. Faustregel: lieber jeden Raum einzeln messen und notieren, als die Gesamtfläche schätzen. Die Skizze ist später auch der beste Beleg, falls es um eine Mietabweichung geht.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wenn die Wohnfläche nicht stimmt — was das kostet',
        html: `<p>Wohnflächen im Mietvertrag sind erstaunlich oft falsch — Studien zufolge weicht bei vielen Wohnungen die angegebene von der tatsächlichen Fläche ab, meist zu Lasten der Mieter. Das ist kein Kavaliersdelikt, denn an der Fläche hängen Kaltmiete, Mietspiegel-Einordnung und die Verteilung vieler Nebenkosten.</p><p>Die Rechtsprechung zieht eine klare Grenze: Weicht die <strong>tatsächliche Wohnfläche um mehr als 10 %</strong> von der vertraglich vereinbarten nach unten ab, liegt nach ständiger Rechtsprechung des Bundesgerichtshofs ein <strong>Mangel der Mietsache</strong> vor. Die Miete kann dann um den Prozentsatz der Abweichung gemindert werden — und zu viel gezahlte Miete lässt sich unter Umständen rückwirkend zurückfordern.</p><p>Wichtig: Die 10-%-Grenze ist eine Erheblichkeitsschwelle, kein Freibetrag. Liegt die Abweichung darüber, wird der volle Unterschied relevant, nicht nur der Teil über 10 %. Vor Auszug oder Mietminderung lohnt deshalb das genaue Nachmessen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wohnflächen-Abweichung: über 10 % weniger',
        schritte: [
          { label: 'Vertraglich vereinbart', formel: '75 m²', ergebnis: '75 m²' },
          { label: 'Tatsächlich gemessen', formel: '66 m²', ergebnis: '66 m²' },
          { label: 'Abweichung', formel: '(75 − 66) ÷ 75', ergebnis: '12 % (> 10 %)' },
          { label: 'Mögliche Minderung bei 900 € Miete', formel: '900 € × 12 %', ergebnis: '≈ 108 €/Monat' },
        ],
        fazit: 'Bei 12 % zu wenig Fläche liegt ein Mangel vor — die Miete kann um rund 12 % gemindert werden, hier etwa 108 € im Monat. Über ein Jahr sind das fast 1.300 €. Maßgeblich ist die nach WoFlV korrekt ermittelte Fläche.',
      },
      {
        typ: 'checkliste',
        titel: 'Wohnfläche korrekt ermitteln',
        punkte: [
          'Jeden Raum einzeln ausmessen (Länge × Breite), verwinkelte Räume in Rechtecke zerlegen.',
          'Bei Dachschrägen die Breite an den 1-m- und 2-m-Höhenlinien messen und in drei Zonen aufteilen.',
          'Dachschräge 1–2 m nur zur Hälfte, unter 1 m gar nicht anrechnen.',
          'Balkon/Terrasse mit 25 % ansetzen (höchstens 50 %).',
          'Keller, Waschküche, Heizungsraum und Garage nicht mitzählen.',
          'Wände, Treppen über drei Stufen und Türnischen herausrechnen.',
          'Ergebnis mit der Vertragsfläche vergleichen — Abweichung über 10 % prüfen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Mehr als 10 % Abweichung? Mietminderung prüfen',
        text: 'Messen Sie Ihre Wohnung selbst nach und vergleichen Sie das Ergebnis mit der Fläche im Mietvertrag. Liegt die tatsächliche Wohnfläche mehr als 10 % unter der vereinbarten, liegt nach BGH-Rechtsprechung ein Mangel vor: Die Miete kann um den Prozentsatz der Abweichung gemindert und zu viel Gezahltes unter Umständen zurückgefordert werden. Dokumentieren Sie die Messung sorgfältig (Skizze, Maße je Raum, Fotos der Dachschrägen) und holen Sie bei größeren Beträgen mietrechtlichen Rat ein.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Für welche Wohnungen gilt die WoFlV?',
        text: 'Die Wohnflächenverordnung gilt unmittelbar verbindlich nur für preisgebundenen (öffentlich geförderten) Wohnraum. Für frei finanzierte Mietwohnungen ist sie nicht zwingend vorgeschrieben — in der Praxis und nach BGH-Rechtsprechung wird die Wohnfläche dort aber regelmäßig nach denselben WoFlV-Regeln berechnet, sofern im Vertrag nichts anderes vereinbart ist. Dieser Rechner liefert eine Orientierung und ersetzt keine fachkundige Wohnflächenberechnung oder Rechtsberatung im Streitfall.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechnet man Quadratmeter?',
        antwort: 'Für ein Rechteck multiplizieren Sie Länge × Breite. Ein Raum mit 5 m Länge und 4 m Breite hat eine Fläche von 20 m². Für andere Formen wie Kreis, Dreieck oder Trapez gibt es jeweils eigene Formeln, die unser Rechner automatisch anwendet.',
      },
      {
        frage: 'Wie berechne ich die Fläche eines L-förmigen Raums?',
        antwort: 'Teilen Sie den L-förmigen Raum gedanklich in zwei Rechtecke auf. Berechnen Sie die Fläche jedes Rechtecks einzeln (Länge × Breite) und addieren Sie die beiden Ergebnisse. Unser Rechner bietet dafür den Modus „L-Form" an.',
      },
      {
        frage: 'Zählen Dachschrägen zur Wohnfläche?',
        antwort: 'Nach der Wohnflächenverordnung (WoFlV) zählen Flächen unter Dachschrägen nur bedingt: Ab 2 m Höhe voll, zwischen 1 m und 2 m zur Hälfte, unter 1 m gar nicht. Dadurch ist die anrechenbare Wohnfläche im Dachgeschoss oft deutlich kleiner als die Grundfläche.',
      },
      {
        frage: 'Was ist der Unterschied zwischen m² und Ar?',
        antwort: '1 Ar entspricht 100 Quadratmetern (10 m × 10 m). Das Ar wird vor allem für Grundstücksflächen verwendet, ist aber im Alltag weitgehend durch den Quadratmeter und Hektar (= 100 Ar) ersetzt worden.',
      },
      {
        frage: 'Wie berechne ich die Fläche einer runden Fläche?',
        antwort: 'Die Fläche eines Kreises berechnen Sie mit der Formel A = π × r² (Pi mal Radius zum Quadrat). Wenn Sie nur den Durchmesser kennen, teilen Sie ihn durch 2, um den Radius zu erhalten. Beispiel: Durchmesser 6 m → Radius 3 m → Fläche = π × 9 ≈ 28,27 m².',
      },
    ],
    quellen: [
      { titel: 'Wohnflächenverordnung (WoFlV)', url: 'https://www.gesetze-im-internet.de/woflv/', hinweis: '§ 4 Anrechnung: ≥ 2 m voll, 1–<2 m zur Hälfte, < 1 m gar nicht; Balkon i. d. R. 25 %' },
    ],
  },
  {
    slug: 'tapetenbedarf-rechner',
    letzteAktualisierung: '2026-05-21',
    titel: 'Tapetenbedarf-Rechner',
    beschreibung: 'Tapetenbedarf berechnen: Rollen-Anzahl mit Rapport, Verschnitt und Abzügen für Fenster & Türen.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Tapetenbedarf-Rechner — Anzahl Rollen',
    metaDescription: 'Tapetenbedarf berechnen ✓ Rollen-Anzahl ermitteln ✓ Mit Rapport & Verschnitt ✓ Fenster/Türen abziehen. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['tapetenbedarf rechner', 'tapetenrollen berechnen', 'wie viele rollen tapete', 'tapetenbedarf berechnen', 'rapport tapete', 'verschnitt tapete', 'tapetenbedarf online rechner'],
    icon: '🖼️',
    beispiel: 'Raum 5 m × 4 m, Höhe 2,50 m: Gesamtbreite = 18 m → 34 Bahnen (bei 0,53 m). Rollenlänge 10,05 m ÷ 2,50 m = 4 Bahnen/Rolle → 34 ÷ 4 = 9 Rollen. Mit 10 % Verschnitt ≈ 10 Rollen.',
    faq: [
      {
        frage: 'Wie berechne ich den Tapetenbedarf für einen Raum?',
        antwort: 'Messen Sie die Breite und Höhe aller Wände, die tapeziert werden sollen. Der Rechner teilt die Gesamtbreite durch die Rollenbreite (Anzahl Bahnen), berechnet wie viele Bahnen auf eine Rolle passen und berücksichtigt Verschnitt und Rapport. Fenster und Türen werden von der Fläche abgezogen.',
      },
      {
        frage: 'Was bedeutet Rapport bei Tapeten?',
        antwort: 'Der Rapport ist die Musterhöhe — also der Abstand, nach dem sich das Tapetendesign vertikal wiederholt. Er steht auf dem Etikett und liegt meist zwischen 15 und 64 cm. Beim Zuschnitt muss der Rapport zur Wandhöhe addiert werden, um das Muster passend auszurichten.',
      },
      {
        frage: 'Wie viel Verschnitt sollte ich einplanen?',
        antwort: 'Bei einfarbigen Tapeten ohne Rapport reichen 5–10 %. Bei Mustertapeten mit Rapport sollten Sie 10–15 % einplanen, da beim Anpassen des Musters mehr Material verloren geht. Bei komplexen Räumen mit vielen Ecken eher 15 %.',
      },
      {
        frage: 'Soll ich Fenster und Türen beim Tapetenbedarf abziehen?',
        antwort: 'Große Fenster und Türen sollten abgezogen werden, da sie die tapezierbare Fläche deutlich verringern. Kleine Fenster (unter ca. 1 m²) werden oft nicht abgezogen, weil der Zuschnitt drumherum ähnlich viel Material verbraucht.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Normalrolle und Breitrolle?',
        antwort: 'Die Normalrolle ist 0,53 m breit und 10,05 m lang — sie ist der Standard für die meisten Tapeten. Die Breitrolle (Doppelrolle) ist 1,06 m breit und 25 m lang. Breitrollen sind wirtschaftlicher und erzeugen weniger Nähte, sind aber schwerer zu verarbeiten.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Tapetenbedarf berechnen — Bahnen statt Fläche',
        html: `<p>Anders als bei Bodenbelägen rechnet man Tapeten nicht über die reine Quadratmeterzahl, sondern über <strong>Bahnen</strong>. Eine Bahn ist ein senkrechter Streifen Tapete von der Decke bis zum Boden. Der Grund: Tapete kommt in Rollen fester Breite, und eine angebrochene Bahn lässt sich kaum sinnvoll weiterverwenden — es entsteht zwangsläufig Verschnitt, den eine reine Flächenrechnung übersieht.</p><p>Die Rechnung läuft deshalb in drei Schritten. Erstens: Wie viele Bahnen passen nebeneinander an die Wände? Das ergibt sich aus dem <strong>Wandumfang geteilt durch die Bahnbreite</strong> (Standard 0,53 m), aufgerundet. Zweitens: Wie viele ganze Bahnen ergibt eine Rolle? Das ist die <strong>Rollenlänge geteilt durch die Bahnenhöhe</strong> (Wandhöhe plus Rapport), abgerundet. Drittens: Bahnen gesamt geteilt durch Bahnen pro Rolle, aufgerundet — plus ein Verschnitt-Zuschlag. So vermeidet man die typische Falle, bei der eine Quadratmeter-Rechnung zu wenig Rollen ergibt, weil sie den Bahnen-Verschnitt nicht berücksichtigt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wandumfang → Anzahl Bahnen',
        schritte: [
          { label: 'Wandumfang (alle Breiten addieren)', formel: '2 × 5 m + 2 × 4 m', ergebnis: '18 m' },
          { label: 'Bahnen = Umfang ÷ Bahnbreite', formel: '18 m ÷ 0,53 m', ergebnis: '33,96' },
          { label: 'Auf ganze Bahnen aufrunden', formel: 'aufgerundet', ergebnis: '34 Bahnen' },
        ],
        fazit: 'Für ein Zimmer von 5 × 4 m ist der Wandumfang die Summe aller vier Wandbreiten: 18 m. Geteilt durch die Standard-Bahnbreite von 0,53 m ergeben sich 33,96 — aufgerundet 34 Bahnen. Aufgerundet wird, weil eine angebrochene Bahn am Wandende nicht halbiert werden kann; der Rest ist Verschnitt. Türen und Fenster ändern an der Bahnenzahl meist wenig: Über und unter einer Öffnung braucht man weiterhin kurze Stücke, und die Bahn an der Türseite läuft trotzdem über die volle Wandbreite mit. Deshalb rechnet man die Bahnen über den vollen Umfang und zieht Öffnungen nur grob ab.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Bahnen pro Rolle (Rollenlänge ÷ Bahnenhöhe)',
        schritte: [
          { label: 'Rollenlänge und Wandhöhe', formel: 'Rolle 10,05 m, Wand 2,50 m', ergebnis: 'gegeben' },
          { label: 'Bahnen pro Rolle = Länge ÷ Höhe', formel: '10,05 m ÷ 2,50 m', ergebnis: '4,02' },
          { label: 'Auf ganze Bahnen abrunden', formel: 'abgerundet', ergebnis: '4 Bahnen/Rolle' },
        ],
        fazit: 'Eine Standardrolle ist 10,05 m lang. Bei 2,50 m Wandhöhe passen rechnerisch 4,02 Bahnen auf eine Rolle — hier wird aber <strong>abgerundet</strong>, denn die 0,02 übrige Rollenlänge reichen nicht für eine fünfte volle Bahn. Es bleiben also 4 nutzbare Bahnen pro Rolle, der kurze Rest ist Verschnitt. Genau hier zeigt sich, warum die Wandhöhe so entscheidend ist: Bei 3,35 m Höhe (Altbau) passten nur noch 3 Bahnen pro Rolle, bei 2,00 m dagegen 5. Wenige Zentimeter mehr Raumhöhe können die Zahl der Bahnen pro Rolle kippen und damit den Rollenbedarf spürbar erhöhen. Bei sehr hohen Altbauwänden lohnt deshalb oft die XL-Rolle mit 25 m Länge, weil sie diesen Sprung abfedert und pro Rolle deutlich mehr volle Bahnen liefert.',
      },
      {
        typ: 'tabelle',
        titel: 'Standard-Rollenmaße im Vergleich',
        kopf: ['Rollentyp', 'Breite × Länge', 'Fläche'],
        zeilen: [
          ['Normalrolle (Standard)', '0,53 m × 10,05 m', '≈ 5,3 m²'],
          ['Normalrolle XL', '0,53 m × 25 m', '≈ 13,3 m²'],
          ['Breitrolle (Doppelrolle)', '1,06 m × 10,05 m', '≈ 10,7 m²'],
          ['Breitrolle XL (Vlies)', '1,06 m × 25 m', '≈ 26,5 m²'],
        ],
        fussnote: 'Die Normalrolle 0,53 m × 10,05 m ist das verbreitete Euro-Maß und für gemusterte Tapeten üblich. Breitrollen (1,06 m) decken pro Bahn die doppelte Wandbreite ab, erzeugen weniger Nähte und sind wirtschaftlicher auf großen, geraden Flächen — dafür schwerer zu handhaben. Vliestapeten gibt es oft als XL-Rolle mit 25 m Länge.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rollen gesamt (Bahnen ÷ Bahnen pro Rolle, aufrunden)',
        schritte: [
          { label: 'Bahnen ÷ Bahnen pro Rolle', formel: '34 ÷ 4', ergebnis: '8,5 → 9 Rollen' },
          { label: 'Verschnitt-Zuschlag 10 %', formel: '9 × 1,10', ergebnis: '9,9' },
          { label: 'Auf ganze Rollen aufrunden', formel: 'aufgerundet', ergebnis: '10 Rollen' },
        ],
        fazit: 'Aus 34 benötigten Bahnen und 4 Bahnen pro Rolle ergeben sich 8,5 — aufgerundet 9 Rollen. Mit 10 % Verschnitt-Zuschlag für Zuschnitt-Abfälle und kleine Messfehler landet man bei 9,9, also 10 Rollen. Für diesen unifarbenen Raum (kein Rapport) sind 10 Rollen die Empfehlung. Das mehrfache Aufrunden — bei den Bahnen, bei den Rollen und durch den Verschnitt — wirkt zunächst großzügig, ist aber Absicht: Lieber eine Rolle übrig als eine Rolle zu wenig. Eine fehlende Rolle stoppt die Arbeit, und die nachgekaufte stammt oft aus einer anderen Charge mit minimal abweichender Farbe.',
      },
      {
        typ: 'text',
        titel: 'Rapport: warum Mustertapeten mehr verbrauchen',
        html: `<p>Der <strong>Rapport</strong> ist der Musterversatz einer Tapete — die Höhe, nach der sich das Muster senkrecht wiederholt. Bei einer Uni-Tapete ohne Muster ist er null: Jede Bahn kann direkt unter der vorigen abgeschnitten werden. Bei einer Mustertapete dagegen muss jede neue Bahn so angesetzt werden, dass das Muster zur Nachbarbahn passt.</p><p>Genau das kostet Material. Damit das Muster fluchtet, muss am oberen Ende jeder Bahn ein Stück <strong>weggeschnitten</strong> werden — im Schnitt etwa eine halbe Rapporthöhe pro Bahn. Je größer der Rapport, desto mehr Abfall. In der Bahnenrechnung schlägt sich das nieder, weil die nutzbare Bahnenhöhe steigt: Statt der reinen Wandhöhe rechnet man <strong>Wandhöhe plus Rapport</strong>. Dadurch passen weniger ganze Bahnen auf eine Rolle, und der Rollenbedarf steigt. Der Rapport steht auf dem Etikett jeder Rolle und liegt bei Mustertapeten meist zwischen 15 und 64 cm. Er gehört zwingend in die Rechnung — sonst wird der Bedarf systematisch unterschätzt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Rapport 32 cm — der Versatz erhöht die Bahnenhöhe',
        schritte: [
          { label: 'Bahnenhöhe = Wandhöhe + Rapport', formel: '2,50 m + 0,32 m', ergebnis: '2,82 m' },
          { label: 'Bahnen pro Rolle = 10,05 ÷ 2,82', formel: '10,05 m ÷ 2,82 m', ergebnis: '3,56 → 3' },
          { label: 'Rollen = ⌈34 ÷ 3⌉ × 1,10', formel: '12 × 1,10 = 13,2', ergebnis: '14 Rollen' },
        ],
        fazit: 'Mit einem Rapport von 32 cm steigt die Bahnenhöhe von 2,50 m auf 2,82 m. Dadurch passen nur noch 3 statt 4 Bahnen auf eine Rolle. Bei weiterhin 34 Bahnen werden daraus 12 Rollen, mit 10 % Verschnitt 14 Rollen. Derselbe Raum braucht also als Mustertapete 14 statt 10 Rollen — vier Rollen mehr, allein durch den Musterversatz. Das zeigt, wie stark der Rapport ins Gewicht fällt: Bei großen Mustern lohnt es sich, den Verschnitt-Zuschlag von vornherein höher anzusetzen und vor dem Kauf genau nachzurechnen. Wer das Muster sparsamer ansetzen will, kann benachbarte Bahnen versetzt zuschneiden (Mustersprung-Tapeten erlauben das), spart damit aber nur begrenzt — die nutzbare Bahnenhöhe und damit der grundsätzliche Mehrbedarf bleiben.',
      },
      {
        typ: 'tabelle',
        titel: 'Verschnitt-Zuschlag nach Mustertyp',
        kopf: ['Tapetentyp', 'Rapport', 'Empfohlener Zuschlag'],
        zeilen: [
          ['Uni / strukturiert', '0 cm', '~5 %'],
          ['Kleiner Rapport', 'unter 25 cm', '~10 %'],
          ['Großer Rapport', '25 cm und mehr', '~15 %'],
          ['Versetzter Rapport (Stufen)', 'beliebig, versetzt', '15–20 %'],
        ],
        fussnote: 'Der Verschnitt-Zuschlag deckt Zuschnitt-Abfälle, Musterversatz und kleine Messfehler ab. Bei vielen Ecken, Erkern, Nischen oder schrägen Wänden eher den oberen Wert wählen. Beim versetzten Rapport (Stufen- oder Diagonalrapport) ist der Abfall am größten, weil das Muster zusätzlich seitlich springt.',
      },
      {
        typ: 'text',
        titel: 'Fenster, Türen und Muster richtig ansetzen',
        html: `<p>Fenster und Türen verkleinern die zu tapezierende Fläche — aber nur begrenzt. Man zieht ihre Fläche zwar von der Wandfläche ab, doch um die Öffnungen herum bleibt fast immer <strong>Verschnitt</strong>: Über und unter einem Fenster braucht man kurze Bahnenstücke, deren Reste selten anderswo passen. Deshalb sollte man den Abzug für Öffnungen nicht zu großzügig ansetzen — kleine Fenster unter etwa 1 m² oft gar nicht.</p><p>Beim <strong>Ansetzen des Musters</strong> arbeitet man sich von einer Ecke oder Fensterkante aus systematisch weiter und richtet jede Bahn nach dem Muster der vorigen aus. Praktisch hilft es, die Rollen vorab zu nummerieren und in Schneidereihenfolge zuzuschneiden, damit das Muster über alle Wände durchläuft. An Außenecken und schrägen Wänden entsteht zusätzlicher Verschnitt, weil dort selten eine volle Bahn passt. Wer mit Reserve plant und eine Rolle mehr einkalkuliert, vermeidet den größten Ärger: dass mitten in der Arbeit eine Rolle fehlt und die nachgekaufte aus einer anderen Produktionscharge mit leicht abweichender Farbe stammt.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Typischer Mehrverbrauch durch das Muster',
        werte: [
          { label: 'Uni-Tapete', wert: '~5 % Verschnitt', hinweis: 'kein Musterversatz — jede Bahn lässt sich direkt unter der vorigen abschneiden' },
          { label: 'Kleiner Rapport (< 25 cm)', wert: '~10 % mehr', hinweis: 'moderater Versatz, etwas Abfall am oberen Rand jeder Bahn' },
          { label: 'Großer Rapport (≥ 25 cm)', wert: '~15–20 % mehr', hinweis: 'jede Bahn muss aufs Muster der Nachbarbahn ausgerichtet werden' },
          { label: 'Beispielraum (18 m Umfang, 2,50 m)', wert: 'uni 10 → 32 cm Rapport 14 Rollen', hinweis: 'der Musterversatz kostet in diesem Raum vier zusätzliche Rollen — rund 40 % mehr Material' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Tapetenkauf — Schritt für Schritt',
        punkte: [
          'Wandumfang aller zu tapezierenden Wände messen und die Breiten addieren.',
          'Raumhöhe an mehreren Stellen prüfen — alte Wände sind selten exakt gleich hoch.',
          'Rapport (Musterversatz) vom Rollenetikett ablesen und in die Rechnung einbeziehen.',
          'Verschnitt-Zuschlag wählen: uni ~5 %, kleiner Rapport ~10 %, großer ~15–20 %.',
          'Fenster und Türen nur grob abziehen — kleine Öffnungen oft gar nicht.',
          'Eine Rolle Reserve einplanen, besonders bei Mustertapeten und für spätere Ausbesserungen.',
          'Charge- bzw. Anfertigungsnummer notieren und alle Rollen aus derselben Charge kaufen.',
          'Vlies oder Papier klären: Vlies ist oft breiter (1,06 m) und wird Wand-an-Kleister verarbeitet.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Immer dieselbe Charge kaufen',
        text: 'Tapetenrollen aus unterschiedlichen Produktionschargen — auf dem Etikett als Chargen-, Bade- oder Anfertigungsnummer angegeben — können minimal in der Farbe abweichen. An der Wand nebeneinander wird das als feiner Streifen sichtbar, der sich nicht mehr beheben lässt. Kaufen Sie deshalb alle Rollen mit derselben Nummer auf einmal und lieber eine Rolle mehr als zu wenig: Eine spätere Nachbestellung trifft fast immer eine andere Charge. Bewahren Sie eine angebrochene Restrolle für künftige Ausbesserungen auf — falls einmal eine Bahn beschädigt wird, ersetzen Sie sie aus demselben Bad und nicht aus einer neuen Lieferung.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Bei großem Rapport großzügig kalkulieren',
        text: 'Die Rechnung liefert einen Richtwert, keine zentimetergenaue Garantie. Bei Mustertapeten mit großem Rapport steigt der Verschnitt überproportional, weil jede Bahn auf das Muster der Nachbarbahn ausgerichtet werden muss und am oberen Rand Abfall bleibt. Kalkulieren Sie hier großzügig und planen Sie mindestens eine Rolle Reserve. Auch krumme Wände, Erker, Nischen und schräge Decken erhöhen den Bedarf über den rechnerischen Wert hinaus. Im Zweifel lieber eine Rolle zu viel als zu wenig: Reststücke lassen sich für Ausbesserungen nutzen, eine fehlende Rolle dagegen unterbricht die Arbeit — womöglich für Tage, bis Nachschub aus der passenden Charge da ist.',
      },
    ],
    quellen: [
      {
        titel: 'Tapetenbedarf — Bahnen- und Rapportberechnung',
        hinweis: 'Bedarf über Bahnenanzahl und Rollenmaße; der Musterrapport erhöht den Verschnitt — die Werte sind Richtwerte, Öffnungen und schiefe Wände beeinflussen das Ergebnis.',
      },
    ],
  },
  {
    slug: 'stromvergleich-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Stromvergleich-Rechner',
    beschreibung: 'Stromanbieter vergleichen: Aktuelle Kosten berechnen, Sparpotenzial ermitteln und günstigere Tarife finden.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Stromvergleich — Tarife vergleichen & sparen',
    metaDescription: 'Stromvergleich-Rechner: Ihre Stromkosten im Jahr berechnen, mit dem Durchschnitt und einem typischen Neukundentarif vergleichen und die Ersparnis sehen.',
    keywords: ['stromvergleich rechner', 'stromanbieter vergleichen', 'stromkosten vergleich', 'strom sparen', 'günstiger strom', 'stromtarif vergleichen', 'strompreis vergleich', 'stromanbieter wechseln', 'stromvergleich 2026'],
    icon: '🔌',
    beispiel: `Beispiel 2.500 kWh: Das BDEW-Mittel von 37 ct/kWh enthält den Grundpreis schon anteilig; mit 10 €/Monat Grundpreis entspricht es ${SV_FMT(ARBEITSPREIS_DURCHSCHNITT)} ct/kWh Arbeitspreis → ${SV_FMT(SV_DS)} €/Jahr. Festpreis-Neukundentarif (33 ct inkl. Grundpreis = ${SV_FMT(ARBEITSPREIS_NEUKUNDEN)} ct + 10 €/Monat): ${SV_FMT(SV_NK)} €/Jahr → Sparpotenzial: ${SV_FMT(SV_DS - SV_NK, 0)} €.`,
    faq: [
      {
        frage: 'Wie hoch sind die durchschnittlichen Stromkosten pro Jahr?',
        antwort: `Das hängt vom Verbrauch ab. Beim BDEW-Durchschnitt nach Haushaltsgröße zahlt eine Person (${KWH(HV1.durchschnitt)} kWh) rund ${SV_FMT(typischeJahreskosten(HV1.durchschnitt), 0)} € im Jahr, zwei Personen (${KWH(HV2.durchschnitt)} kWh) rund ${SV_FMT(typischeJahreskosten(HV2.durchschnitt), 0)} €, drei Personen (${KWH(HV3.durchschnitt)} kWh) rund ${SV_FMT(typischeJahreskosten(HV3.durchschnitt), 0)} € und vier oder mehr (${KWH(HV4.durchschnitt)} kWh) rund ${SV_FMT(typischeJahreskosten(HV4.durchschnitt), 0)} € — jeweils mit 10 €/Monat Grundpreis. Der BDEW-Durchschnittspreis liegt 2026 bei ca. 37 ct/kWh einschließlich Grundpreis (bei 3.500 kWh), Festpreis-Neukundentarife bei rund 33 ct/kWh.`,
      },
      {
        frage: 'Wie viel kann ich durch einen Stromanbieterwechsel sparen?',
        antwort: `Haushalte, die im ${WB.zeitraum} den Lieferanten gewechselt haben, zahlen laut Bundesnetzagentur im Schnitt ${SV_FMT(WB.vorteilWechsler)} ct/kWh weniger. Bei ${KWH(WB.verbrauch)} kWh sind das rund ${proJahr(WB.vorteilWechsler)} € im Jahr. Mehr ist es aus der Grundversorgung heraus: Sie kostete am ${WB.stichtag} im Schnitt ${SV_FMT(WB.grundversorgung)} ct/kWh, Verträge bei anderen Lieferanten ${SV_FMT(WB.andererLieferant)} ct, ein Unterschied von rund ${proJahr(GV_ZU_ANDEREN)} € im Jahr. Mit einem günstigen Neukundentarif kann es auch mehr sein; was bei Ihnen herauskommt, zeigt der Rechner.`,
      },
      {
        frage: 'Ist Ökostrom teurer als normaler Strom?',
        antwort: `Im Schnitt nicht. Ökostrom kostete Haushalte am ${WB.stichtag} im Durchschnitt ${SV_FMT(OEKOSTROM_BNETZA.oekostrom)} ct/kWh, alle Verträge zusammen ${SV_FMT(OEKOSTROM_BNETZA.alleVertraege)} ct (Monitoringbericht der Bundesnetzagentur und des Bundeskartellamts). Deutlich teurer war die Grundversorgung mit ${SV_FMT(WB.grundversorgung)} ct, etwas günstiger ein Vertrag bei einem anderen Lieferanten mit ${SV_FMT(WB.andererLieferant)} ct. Rund ${OEKOSTROM_BNETZA.anteilHaushalte} % der Haushalte beziehen Ökostrom. Wer Wert auf den Ausbau neuer Anlagen legt, achtet auf ein Siegel wie ok-power oder das Grüner Strom-Label.`,
      },
      {
        frage: 'Wie viel Strom verbraucht ein durchschnittlicher Haushalt?',
        antwort: `Im Schnitt ${KWH(HAUSHALTSVERBRAUCH_ALLE)} kWh im Jahr. Nach Haushaltsgröße sind es laut BDEW ${KWH(HV1.durchschnitt)} kWh bei einer Person, ${KWH(HV2.durchschnitt)} kWh bei zwei, ${KWH(HV3.durchschnitt)} kWh bei drei und ${KWH(HV4.durchschnitt)} kWh bei vier und mehr Personen (Haushalte 2025). Die Wohnform macht viel aus: Zwei Personen brauchen in der Wohnung im Schnitt ${KWH(WOHNFORM2.wohnung)} kWh, im Einfamilienhaus ${KWH(WOHNFORM2.haus)} kWh, mit elektrischem Warmwasser ${KWH(WOHNFORM2.wohnungWarmwasser)} und ${KWH(WOHNFORM2.hausWarmwasser)} kWh.`,
      },
      {
        frage: 'Worauf sollte ich beim Stromanbieterwechsel achten?',
        antwort: 'Achten Sie auf: Vertragslaufzeit (max. 12 Monate empfohlen), Preisgarantie (mindestens so lang wie die Vertragslaufzeit), keine Vorauskasse oder Pakettarife, Kündigungsfrist (bei Verträgen seit dem 1. März 2022 höchstens ein Monat), und lesen Sie Bewertungen anderer Kunden. Vermeiden Sie Tarife mit Bonus, der erst nach 12 Monaten ausgezahlt wird.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Stromtarife vergleichen — Grundpreis + Arbeitspreis',
        html: `<p>Ein Stromtarif besteht aus <strong>zwei Preisbestandteilen</strong>: dem <strong>Grundpreis</strong> und dem <strong>Arbeitspreis</strong>. Der Grundpreis ist eine feste monatliche Gebühr, unabhängig vom Verbrauch — etwa für Zähler und Abrechnung. Der Arbeitspreis wird pro verbrauchter <strong>Kilowattstunde (kWh)</strong> berechnet und in Cent pro kWh angegeben.</p><p>Die <strong>Jahreskosten</strong> ergeben sich aus beidem: <strong>Verbrauch × Arbeitspreis + Grundpreis × 12</strong>. Deshalb reicht es nicht, nur auf den Cent-Preis pro kWh oder nur auf den Grundpreis zu schauen — erst die Kombination ergibt die tatsächlichen Kosten. Anders als ein reiner Stromkosten-Rechner, der den Verbrauch eines Tarifs berechnet, <strong>vergleicht</strong> dieser Rechner zwei Tarife direkt: Ihren aktuellen gegen einen alternativen. So sehen Sie auf einen Blick, ob sich ein Wechsel lohnt und wie viel er pro Jahr bringt. Die Preise tragen Sie selbst ein — am besten von Ihrer letzten Abrechnung. Genau das ist der entscheidende Punkt: Weil sich Strompreise ständig ändern, bringt nur der Vergleich mit Ihren eigenen, aktuellen Zahlen ein belastbares Ergebnis. Pauschale Tagespreise wären schon nach kurzer Zeit überholt.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Alter vs. neuer Tarif',
        spalteA: 'Alter Tarif (z. B. Grundversorgung)',
        spalteB: 'Neuer Tarif (nach Wechsel)',
        zeilen: [
          { kriterium: `Preis mit Grundpreis (Verivox, ${VERIVOX_STAND})`, a: `rund ${PREIS_GV} ct/kWh`, b: `rund ${PREIS_NK} ct/kWh` },
          { kriterium: 'Jahreskosten', a: 'höher', b: 'niedriger' },
          { kriterium: 'Bindung', a: 'jederzeit kündbar (Grundversorgung)', b: 'meist 12 Monate Laufzeit' },
          { kriterium: 'Eignung', a: 'Übergang oder wer nicht wechseln will', b: 'Sparpotenzial nutzen' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahreskosten bei 3.000 kWh',
        schritte: [
          { label: 'Verbrauchskosten (Arbeitspreis)', formel: '3.000 kWh × 35 ct ÷ 100', ergebnis: '1.050 €' },
          { label: 'Grundpreis (pro Jahr)', formel: '11 € × 12', ergebnis: '132 €' },
          { label: 'Jahreskosten gesamt', formel: '1.050 € + 132 €', ergebnis: '1.182 €' },
        ],
        fazit: 'Die Jahreskosten sind Verbrauch × Arbeitspreis plus Grundpreis × 12. Für 3.000 kWh bei 35 ct/kWh und 11 € Grundpreis im Monat ergeben sich 1.182 €. Man sieht: Bei diesem Verbrauch macht der Arbeitspreis (1.050 €) den Löwenanteil aus, der fixe Grundpreis (132 €) fällt weniger ins Gewicht. Die genannten Cent-Beträge sind nur ein Beispiel — tragen Sie für ein realistisches Ergebnis Ihre eigenen Werte aus der Stromabrechnung ein, denn die Preise unterscheiden sich stark nach Region und Tarif. Praktischer Nebeneffekt der Rechnung: Teilt man die 1.182 € durch die 3.000 kWh, ergibt sich der effektive Gesamtpreis von rund 39 ct pro kWh — inklusive Grundpreis. Dieser Mischpreis ist die ehrlichste Kennzahl, um zwei Tarife wirklich zu vergleichen.',
      },
      {
        typ: 'text',
        titel: 'Warum der Arbeitspreis bei hohem Verbrauch dominiert',
        html: `<p>Ob der <strong>Grundpreis</strong> oder der <strong>Arbeitspreis</strong> die Stromrechnung stärker prägt, hängt vom Verbrauch ab. Der Grundpreis ist ein <strong>fixer Betrag</strong> pro Jahr — er bleibt gleich, egal ob man wenig oder viel Strom nutzt. Der Arbeitspreis dagegen <strong>steigt mit jeder Kilowattstunde</strong>.</p><p>Bei einem <strong>Wenigverbraucher</strong> (etwa 1.500 kWh im Single-Haushalt) fällt der fixe Grundpreis relativ stark ins Gewicht — hier lohnt der Blick auf einen niedrigen Grundpreis. Bei einem <strong>Vielverbraucher</strong> (etwa 4.500 kWh in der Familie) dominiert dagegen der Arbeitspreis: Bei so vielen Kilowattstunden macht schon ein Cent Unterschied pro kWh über das Jahr rund 45 Euro aus. Für große Haushalte ist deshalb ein niedriger Arbeitspreis der entscheidende Hebel, für kleine eher der Grundpreis. Wer vergleicht, sollte beide Werte im Blick haben — und immer auf den eigenen Jahresverbrauch beziehen. Vorsicht bei reinen Lock-Angeboten mit sehr niedrigem Arbeitspreis, aber hohem Grundpreis: Für Wenigverbraucher kann ein solcher Tarif am Ende teurer sein als einer mit moderatem Arbeitspreis und niedrigem Grundpreis. Erst die Jahreskosten-Rechnung zeigt, welcher wirklich günstiger ist.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Wenig- vs. Vielverbraucher',
        spalteA: 'Wenigverbraucher (~1.500 kWh)',
        spalteB: 'Vielverbraucher (~4.500 kWh)',
        zeilen: [
          { kriterium: 'Gewicht des Grundpreises', a: 'hoch — der fixe Anteil fällt stark ins Gewicht', b: 'gering — verteilt sich auf viele kWh' },
          { kriterium: 'Gewicht des Arbeitspreises', a: 'geringer', b: 'dominiert die Rechnung' },
          { kriterium: 'Worauf achten', a: 'niedriger Grundpreis', b: 'niedriger Arbeitspreis pro kWh' },
          { kriterium: 'Wechsel-Hebel', a: 'Grundpreis-Tarife vergleichen', b: 'jeder Cent Arbeitspreis zählt' },
          { kriterium: 'Faustregel', a: 'Grundpreis ist ein spürbarer Anteil', b: 'Arbeitspreis macht fast alles aus' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Ersparnis durch einen Wechsel',
        schritte: [
          { label: `Grundversorgung (${SV_FMT(WX_ALT)} ct, 10 €/Monat)`, formel: `${KWH(WX_KWH)} × ${SV_FMT(WX_ALT / 100, 4)} € + 10 € × 12`, ergebnis: `${SV_FMT(wxKosten(WX_ALT))} €` },
          { label: `Neukundentarif (${SV_FMT(WX_NEU)} ct, 10 €/Monat)`, formel: `${KWH(WX_KWH)} × ${SV_FMT(WX_NEU / 100, 4)} € + 10 € × 12`, ergebnis: `${SV_FMT(wxKosten(WX_NEU))} €` },
          { label: 'Ersparnis pro Jahr', formel: `${SV_FMT(wxKosten(WX_ALT))} € − ${SV_FMT(wxKosten(WX_NEU))} €`, ergebnis: `${SV_FMT(WX_DIFF)} €` },
        ],
        fazit: `Hier stehen ${PREIS_GV} gegen ${PREIS_NK} ct/kWh (Verivox, ${VERIVOX_STAND}, jeweils mit Grundpreis), zerlegt in Arbeitspreis und 10 €/Monat Grundpreis. Das sind rund ${SV_FMT(WX_DIFF, 0)} € im Jahr, also ${SV_FMT(WX_DIFF / 12)} € pro Monat. Ihre tatsächliche Ersparnis hängt von Ihrem aktuellen und dem neuen Tarif ab — vergleichen Sie mit aktuellen Angeboten. Am größten ist das Sparpotenzial meist für Haushalte, die noch in der Grundversorgung sind und nie aktiv gewechselt haben. Über mehrere Jahre summiert sich die Ersparnis: ${SV_FMT(WX_DIFF, 0)} € im Jahr sind in fünf Jahren ${SV_FMT(WX_DIFF * 5, 0)} €. Deshalb lohnt es sich, den Vergleich nicht einmalig, sondern regelmäßig zu machen — Tarife und Preise ändern sich, und was heute günstig ist, kann in zwei Jahren überholt sein.`,
      },
      {
        typ: 'tabelle',
        titel: 'Woraus sich der Strompreis zusammensetzt',
        kopf: ['Bestandteil', 'Wer bestimmt ihn?', 'Durch Wechsel beeinflussbar?'],
        zeilen: [
          ['Beschaffung & Vertrieb', 'der Anbieter', 'ja — der Hebel beim Wechsel'],
          ['Netzentgelt', 'Netzbetreiber (regional)', 'nein — für alle Anbieter gleich'],
          [`Stromsteuer (2026: ${SV_FMT(STROMSTEUER.regelsatz)} ct/kWh, 2027: ${SV_FMT(STROMSTEUER.satz2027, 1)} ct/kWh)`, 'Staat', 'nein'],
          ['Konzessionsabgabe', 'Kommune', 'nein'],
          ['Umlagen', 'gesetzlich festgelegt', 'nein'],
          ['Mehrwertsteuer (19 %)', 'Staat', 'nein'],
        ],
        fussnote: 'Auf Beschaffung und Vertrieb entfallen 2026 laut BDEW rund 41 % des Strompreises — diesen Teil beeinflusst der Anbieter und damit ein Wechsel. Netzentgelte und staatliche Abgaben sind für alle Anbieter gleich und regional unterschiedlich. Deshalb variieren die Endpreise je nach Wohnort, selbst beim selben Anbieter. Wer also liest, ein bestimmter Anbieter sei „der günstigste", sollte das mit Skepsis sehen: Was am eigenen Wohnort gilt, hängt maßgeblich vom regionalen Netzentgelt ab. Der einzige verlässliche Weg ist der konkrete Vergleich für die eigene Postleitzahl und den eigenen Verbrauch.',
      },
      {
        typ: 'text',
        titel: 'Boni, Preisgarantie & Kündigungsfristen — Fallen beim Wechsel',
        html: `<p>Beim Tarifvergleich locken viele Angebote mit <strong>Boni</strong> — einem Sofort- oder Neukundenbonus, der den Preis im ersten Jahr stark senkt. Die Falle: Im <strong>Folgejahr</strong> entfällt der Bonus, und der reguläre Preis kann deutlich höher liegen. Manche Boni werden zudem erst nach zwölf Monaten ausgezahlt — wer vorher wechselt oder kündigt, geht leer aus.</p><p>Drei Punkte schützen vor bösen Überraschungen. Erstens die <strong>Preisgarantie</strong>: Sie sollte möglichst die gesamte Vertragslaufzeit abdecken, damit der Anbieter nicht mitten im Jahr erhöht. Zweitens die <strong>Laufzeit</strong>: maximal zwölf Monate halten flexibel. Drittens die <strong>Kündigungsfrist</strong>: Bei Verträgen seit dem 1. März 2022 beträgt sie höchstens einen Monat. Wer nicht kündigt, bleibt nach der ersten Laufzeit im Vertrag, kommt dann aber jederzeit mit höchstens einem Monat Frist heraus; bis dahin zahlt er oft den teureren Folgepreis. Bei älteren Verträgen waren Verlängerungen um bis zu ein Jahr möglich. Wer Bonus-Tarife nutzen möchte, sollte sich das Ende der ersten Laufzeit notieren und dann wechseln. Vorauskasse- und Pakettarife meidet man besser — sie bergen ein Insolvenzrisiko, und ungenutzte Pakete zahlt man trotzdem. Wer den jährlichen Aufwand des Wechselns scheut, fährt mit einem stabilen Tarif ohne Lockbonus oft entspannter: etwas teurer im ersten Jahr, dafür planbar und ohne den Stress, jedes Jahr rechtzeitig kündigen zu müssen.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Bonus-Tarif vs. stabiler Tarif',
        spalteA: 'Bonus-Tarif (Neukunde)',
        spalteB: 'Stabiler Tarif (ohne Lockbonus)',
        zeilen: [
          { kriterium: 'Erstes Jahr', a: 'günstig durch Sofort-/Neukundenbonus', b: 'normaler Preis' },
          { kriterium: 'Folgejahr', a: 'oft deutlich teurer (Bonus entfällt)', b: 'stabil, gut kalkulierbar' },
          { kriterium: 'Bonus-Auszahlung', a: 'teils erst nach 12 Monaten', b: 'kein Bonus nötig' },
          { kriterium: 'Strategie', a: 'jährlich wechseln, um den Bonus mitzunehmen', b: 'einmal wählen, dann liegen lassen' },
          { kriterium: 'Risiko', a: 'nach dem ersten Jahr zum teureren Folgepreis bleiben', b: 'gering' },
        ],
      },
      {
        typ: 'statistik',
        titel: `Was ein Wechsel im Schnitt bringt (${KWH(WB.verbrauch)} kWh)`,
        werte: [
          { label: 'Alle Wechsler', wert: `rund ${proJahr(WB.vorteilWechsler)} €/Jahr`, hinweis: `${SV_FMT(WB.vorteilWechsler)} ct/kWh, Wechsel im ${WB.zeitraum} (Bundesnetzagentur)` },
          { label: 'Grundversorgung → anderer Lieferant', wert: `rund ${proJahr(GV_ZU_ANDEREN)} €/Jahr`, hinweis: `Durchschnittspreise am ${WB.stichtag} (Bundesnetzagentur)` },
          { label: 'Grundversorgung → anderer Vertrag beim selben Versorger', wert: `rund ${proJahr(GV_ZU_SONDERVERTRAG)} €/Jahr`, hinweis: `Durchschnittspreise am ${WB.stichtag} (Bundesnetzagentur)` },
          { label: 'Wenigverbraucher (~1.500 kWh)', wert: 'geringere absolute Ersparnis', hinweis: 'weniger kWh bedeuten weniger Hebel beim Arbeitspreis' },
          { label: 'Vielverbraucher (~4.500 kWh)', wert: 'größere absolute Ersparnis', hinweis: 'jeder Cent Arbeitspreis wirkt sich stärker aus' },
          { label: 'Wichtig zur Einordnung', wert: 'Durchschnittswerte', hinweis: 'Durchschnitte, keine Zusage — die tatsächliche Ersparnis hängt vom eigenen Verbrauch und den aktuellen Tarifen ab und ändert sich mit dem Markt' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Stromtarif sicher wechseln',
        punkte: [
          'Eigenen Jahresverbrauch (kWh) und aktuelle Preise von der letzten Abrechnung ablesen.',
          'Arbeitspreis (ct/kWh) und Grundpreis (€/Monat) getrennt vergleichen, nicht nur den Endpreis.',
          'Vertragslaufzeit prüfen: maximal 12 Monate sind empfehlenswert.',
          'Auf eine Preisgarantie achten — möglichst über die gesamte Laufzeit.',
          'Keine Vorauskasse- oder Paket-Tarife wählen (Insolvenzrisiko, ungenutzte Pakete kosten).',
          'Bonus-Tarife genau prüfen: Wann wird der Bonus ausgezahlt, wie hoch ist der Folgepreis?',
          'Ende der ersten Laufzeit notieren und rechtzeitig kündigen (Frist bei Verträgen seit März 2022: höchstens ein Monat).',
          'Keine Sorge vor Unterbrechung: Der Wechsel ist gesetzlich abgesichert, der Strom fließt weiter.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Der Grundversorgungstarif ist selten der günstigste',
        text: `Wer nie aktiv einen Stromvertrag gewählt hat, landet automatisch in der Grundversorgung des örtlichen Stadtwerks — und die ist fast immer einer der teuersten Tarife am Markt. Sie hat zwar Vorteile (jederzeit kündbar, sehr stabil), aber preislich lohnt sich der Vergleich fast immer. Schon ein anderer Vertrag beim selben Versorger war am ${WB.stichtag} laut Bundesnetzagentur im Schnitt ${SV_FMT(GV_ZU_SONDERVERTRAG)} ct/kWh günstiger, bei ${KWH(WB.verbrauch)} kWh rund ${proJahr(GV_ZU_SONDERVERTRAG)} € im Jahr. Ein Wechsel ist dabei unkompliziert und gesetzlich abgesichert: Der Strom fließt ohne Unterbrechung weiter, der neue Anbieter übernimmt die Abmeldung beim alten. Es lohnt sich, den eigenen Tarif alle ein bis zwei Jahre zu überprüfen. Ein häufiges Missverständnis: Viele fürchten, beim Wechsel könnte der Strom kurz ausfallen oder es brauche neue Leitungen. Beides ist nicht der Fall — physisch ändert sich nichts, es wechselt nur der Vertragspartner für die Abrechnung. Die Versorgungssicherheit bleibt durch den örtlichen Netzbetreiber jederzeit gewährleistet.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Preise sind Eingabewerte — aktuelle Tarife selbst vergleichen',
        text: 'Strompreise ändern sich laufend und unterscheiden sich stark nach Region, Anbieter und Tarif. Dieser Rechner arbeitet deshalb mit Ihren eigenen Eingaben. Zum Vergleich stehen nur zwei Durchschnittspreise daneben, das BDEW-Mittel und ein typischer Neukundentarif; Tagespreise einzelner Anbieter kennt er nicht. Lesen Sie Arbeitspreis, Grundpreis und Verbrauch von Ihrer letzten Stromabrechnung ab und holen Sie für den Vergleich aktuelle Angebote ein, etwa über unabhängige Vergleichsportale oder direkt bei den Anbietern. So erhalten Sie ein realistisches Bild Ihres persönlichen Sparpotenzials. Achten Sie bei Vergleichsportalen auf die Voreinstellungen: Filter wie „nur Tarife mit Preisgarantie" oder „ohne Vorauskasse" blenden riskante Angebote aus. Und prüfen Sie immer den Preis im zweiten Jahr, nicht nur den beworbenen Bonuspreis des ersten Jahres — sonst vergleichen Sie Einmaleffekte statt der dauerhaften Kosten.',
      },
    ],
    quellen: [
      { titel: `BDEW-Strompreisanalyse ${BDEW_STAND}`, url: 'https://www.bdew.de/service/daten-und-grafiken/bdew-strompreisanalyse/', hinweis: `Durchschnittspreis ${BDEW_GENAU} ct/kWh und seine Bestandteile.` },
      { titel: 'Verivox: Strompreisentwicklung', url: 'https://www.verivox.de/strom/strompreisentwicklung/', hinweis: `Neukundentarif und Grundversorgung, ${VERIVOX_STAND}, mit Grundpreis.` },
      { ...STROMWECHSEL_BNETZA.quelle, hinweis: `Preise nach Vertragsart am ${WB.stichtag} und Ersparnis der Wechsler.` },
      { ...OEKOSTROM_BNETZA.quelle, hinweis: `Ökostrom im Vergleich zu allen Verträgen am ${WB.stichtag}, S. 31.` },
      { ...BDEW_VERBRAUCH_QUELLE, hinweis: 'Durchschnittlicher Verbrauch nach Haushaltsgröße.' },
      { ...BDEW_WOHNFORM_QUELLE, hinweis: 'Verbrauch in Wohnung und Haus, Folien 24 bis 39.' },
      { titel: 'Bundesnetzagentur: Laufzeit, Verlängerung und Kündigungsfrist von Energieverträgen', url: 'https://www.bundesnetzagentur.de/DE/Vportal/Energie/Vertragsarten/vertragsabschluss_table.html', hinweis: 'Unterschied zwischen Verträgen vor und ab dem 1. März 2022 (§ 309 Nr. 9 BGB).' },
    ],
  },
  {
    slug: 'mietrendite-rechner',
    letzteAktualisierung: '2026-06-28',
    titel: 'Mietrendite-Rechner',
    beschreibung: 'Mietrendite berechnen: Brutto- und Nettomietrendite für Immobilien als Kapitalanlage, mit Cashflow-Analyse.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Mietrendite-Rechner — Brutto & Netto',
    metaDescription: 'Mietrendite berechnen: Brutto- und Nettorendite, Eigenkapitalrendite und Cashflow für Immobilien ✓ Mit Kredit ✓ KI-Erklärung.',
    keywords: ['mietrendite rechner', 'mietrendite berechnen', 'bruttomietrendite', 'nettomietrendite', 'eigenkapitalrendite immobilie', 'immobilie als kapitalanlage', 'mietmultiplikator', 'cashflow immobilie', 'rendite immobilie berechnen', 'immobilienrendite'],
    icon: '📊',
    beispiel: 'Kaufpreis 250.000 €, 800 € Kaltmiete/Monat (9.600 €/Jahr) → Bruttomietrendite 3,8 %, Nettomietrendite 2,1 %, Mietmultiplikator 26. Mit 225.000 € Kredit (3,5 % Zins, 2 % Tilgung) beträgt die Kreditrate 1.031 €/Monat — bei nur 485 €/Monat Reinertrag ergibt das einen negativen Cashflow von −546 €/Monat und eine Eigenkapitalrendite von −4,1 %. Bei aktuellen Zinsen reicht eine Bruttorendite von 3,8 % für einen positiven Cashflow nicht aus.',
    faq: [
      {
        frage: 'Was ist eine gute Mietrendite?',
        antwort: 'Eine Bruttomietrendite ab 5% gilt als gut, 3–5% als durchschnittlich und unter 3% als gering. In Großstädten liegen die Renditen oft nur bei 2–3% (dafür höhere Wertsteigerung), in kleineren Städten sind 5–8% möglich. Die Nettomietrendite liegt immer 1–2 Prozentpunkte unter der Bruttomietrendite.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Brutto- und Nettomietrendite?',
        antwort: 'Die Bruttomietrendite berechnet sich einfach aus Jahresmiete geteilt durch Kaufpreis. Die Nettomietrendite ist aussagekräftiger: Sie berücksichtigt die Kaufnebenkosten (8–15%) in der Investitionssumme und zieht nicht umlagefähige Kosten (Verwaltung, Instandhaltung, Mietausfall) von den Einnahmen ab.',
      },
      {
        frage: 'Was ist der Mietmultiplikator?',
        antwort: 'Der Mietmultiplikator (auch Vervielfältiger) gibt an, wie viele Jahreskaltmieten der Kaufpreis entspricht: Kaufpreis geteilt durch Jahresmiete. Ein Wert unter 20 gilt als günstig, 20–25 als durchschnittlich und über 25 als teuer. Er eignet sich gut für einen schnellen Vergleich verschiedener Objekte.',
      },
      {
        frage: 'Lohnt sich eine Immobilie als Kapitalanlage?',
        antwort: 'Das hängt von vielen Faktoren ab: Kaufpreis, Mieteinnahmen, Zinsniveau, Lage und steuerliche Situation. Grundsätzlich gilt: Immobilien lohnen sich bei guter Lage, realistischer Miete und günstiger Finanzierung. Bedenken Sie auch Wertsteigerung und Steuervorteile (AfA). Unser Rechner hilft bei der ersten Einschätzung.',
      },
      {
        frage: 'Wie beeinflusst die Finanzierung meine Rendite?',
        antwort: 'Durch den Leverage-Effekt (Hebelwirkung) kann eine Kreditfinanzierung die Eigenkapitalrendite steigern — solange die Gesamtrendite über dem Kreditzins liegt. Gleichzeitig sinkt aber der monatliche Cashflow durch die Kreditrate, und der Hebel wirkt auch bei Verlusten verstärkt. Je mehr Eigenkapital, desto sicherer, aber desto geringer die EK-Rendite.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was die Mietrendite über eine Kapitalanlage verrät',
        html: `<p>Die Mietrendite zeigt, wie rentabel eine vermietete Immobilie ist. Drei Kennzahlen gehören zusammen: Die <strong>Bruttomietrendite</strong> (Jahreskaltmiete geteilt durch Kaufpreis) ist schnell berechnet, rechnet das Objekt aber schön, weil sie Nebenkosten und laufende Kosten ignoriert. Die <strong>Nettomietrendite</strong> bezieht Kaufnebenkosten und nicht-umlagefähige Kosten ein und ist deshalb deutlich aussagekräftiger. Die <strong>Eigenkapitalrendite</strong> schließlich misst, was Ihr eingesetztes Eigenkapital nach Zinsen tatsächlich erwirtschaftet.</p><p>Dazu kommt der <strong>Mietmultiplikator</strong> — der Kaufpreis ausgedrückt in Jahreskaltmieten — als schnelle Bewertung. Dieser Rechner ermittelt alle vier Größen plus den monatlichen Cashflow. Die Kaufnebenkosten für Ihr Bundesland liefert der <a href="/wohnen/grunderwerbsteuer-rechner">Grunderwerbsteuer-Rechner</a>, die passende Finanzierung der <a href="/wohnen/baufinanzierung-rechner">Baufinanzierungs-Rechner</a>. Wichtig: Brutto eignet sich nur zum Vorsortieren — die Entscheidung fällt über Nettorendite und Cashflow. Schon kleine Unterschiede bei Miete, Zins oder Nebenkosten verschieben das Ergebnis erheblich; deshalb lohnt es sich, mehrere Szenarien durchzurechnen, statt sich auf eine einzige Brutto-Zahl zu verlassen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Bruttomietrendite-Spannen nach Lage 2026',
        werte: [
          { label: 'A-Lagen (München, Hamburg, Frankfurt)', wert: '2,5–3,5 %', hinweis: 'Fokus auf Wertsteigerung statt Cashflow' },
          { label: 'B-Lagen (Leipzig, Dresden, Hannover)', wert: '4,0–5,5 %', hinweis: 'ausgewogenes Verhältnis' },
          { label: 'C/D-Lagen (Chemnitz, Gelsenkirchen)', wert: '6,0–9,0 %', hinweis: 'höhere Rendite, höheres Leerstandsrisiko' },
          { label: 'Bundesdurchschnitt', wert: '~3,8 %', hinweis: 'Stand 2026' },
          { label: 'Finanztip-Schwelle „gut"', wert: 'ab 4,0 %', hinweis: 'unter 3 % meist kein positiver Cashflow' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Bruttomietrendite Schritt für Schritt',
        schritte: [
          { label: 'Jahreskaltmiete', formel: '800 € × 12', ergebnis: '9.600 €' },
          { label: 'Bruttomietrendite', formel: '9.600 € ÷ 250.000 € × 100', ergebnis: '3,8 %' },
          { label: 'Mietmultiplikator', formel: '250.000 € ÷ 9.600 €', ergebnis: '26' },
        ],
        fazit: 'Die Bruttomietrendite ist die einfachste Kennzahl: 800 € Kaltmiete ergeben 9.600 € im Jahr, geteilt durch den Kaufpreis von 250.000 € sind das 3,8 %. Der Mietmultiplikator von 26 sagt dasselbe anders herum — der Kaufpreis entspricht 26 Jahreskaltmieten. Ab einem Multiplikator über 25 gilt eine Immobilie als eher teuer. Mit 3,8 % liegt das Objekt knapp unter der Finanztip-Schwelle von 4 %, ab der eine Kapitalanlage als wirtschaftlich attraktiv gilt. Diese Brutto-Zahl blendet aber alle Kosten aus — wie viel davon real übrig bleibt, zeigt erst die Nettorechnung. Zur Einordnung: Erst ein Multiplikator unter 25, also eine Bruttorendite über 4 %, gilt als wirtschaftlich attraktiv, während Werte über 30 fast immer auf reine Wertsteigerungs-Spekulation hindeuten.',
      },
      {
        typ: 'tabelle',
        titel: 'Von der Brutto- zur Nettomietrendite',
        kopf: ['Position', 'Betrag'],
        zeilen: [
          ['Kaufpreis', '250.000 €'],
          ['+ Kaufnebenkosten (10 %)', '25.000 €'],
          ['= Gesamtinvestition', '275.000 €'],
          ['Jahreskaltmiete', '9.600 €'],
          ['− Mietausfall (5 %)', '−480 €'],
          ['− nicht-umlagefähige Kosten', '−1.800 €'],
          ['− Instandhaltung', '−1.500 €'],
          ['= Reinertrag', '5.820 €'],
          ['Nettomietrendite', '2,1 %'],
        ],
        fussnote: 'Die Nettomietrendite setzt den Reinertrag ins Verhältnis zur gesamten Investition inklusive Kaufnebenkosten. Aus 9.600 € Jahresmiete werden nach 5 % Mietausfallwagnis, den nicht auf den Mieter umlegbaren Kosten und der Instandhaltungsrücklage nur noch 5.820 € echter Ertrag. Geteilt durch die Gesamtinvestition von 275.000 € ergibt das 2,1 % — fast die Hälfte weniger als die Bruttorendite. Genau diese Lücke zwischen 3,8 und 2,1 % unterschätzen viele Einsteiger. Die Nettomietrendite liegt typischerweise ein bis drei Prozentpunkte unter der Bruttomietrendite; je höher Kaufnebenkosten und Bewirtschaftungskosten, desto größer der Abstand. In diesem Beispiel verschlingen allein die nicht-umlagefähigen Kosten, die Instandhaltung und das Mietausfallwagnis rund 3.780 € im Jahr — Geld, das in der schnellen Bruttorechnung komplett fehlt. Wer die Nettorendite kennt, vermeidet die häufigste Fehleinschätzung beim Immobilienkauf.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Der Mietmultiplikator als Schnellcheck',
        text: 'Der Mietmultiplikator (auch Vervielfältiger oder Kaufpreisfaktor) gibt an, wie viele Jahreskaltmieten der Kaufpreis entspricht: Kaufpreis geteilt durch Jahreskaltmiete. Er ist der Kehrwert der Bruttomietrendite und eignet sich gut, um Objekte schnell zu vergleichen. Als grobe Einordnung gilt: Ein Multiplikator unter 20 ist günstig, 20 bis 25 durchschnittlich und über 25 teuer. Ein Faktor von 25 entspricht 4 % Bruttorendite, ein Faktor von 30 nur noch rund 3,3 %. In begehrten Großstadtlagen liegen die Multiplikatoren oft bei 30 bis 40, weil Käufer dort auf Wertsteigerung statt auf laufende Rendite setzen. Wichtig: Der Multiplikator sagt nichts über Bausubstanz, Lageentwicklung oder Mietpotenzial — er ist nur ein erster Filter, kein Ersatz für die genaue Netto- und Cashflow-Rechnung. Praktisch ist der Faktor vor allem für den Erstvergleich mehrerer Inserate: Zwei Wohnungen mit gleichem Kaufpreis, aber unterschiedlichem Multiplikator zeigen sofort, welche die höhere Mietrendite verspricht.',
      },
      {
        typ: 'statistik',
        titel: 'Der Cashflow-Realitätscheck (Beispiel mit Kredit)',
        werte: [
          { label: 'Darlehen', wert: '225.000 €', hinweis: 'bei 50.000 € Eigenkapital' },
          { label: 'Kreditrate (3,5 % Zins + 2 % Tilgung)', wert: '1.031 €/Monat', hinweis: 'Zins und Tilgung' },
          { label: 'Reinertrag', wert: '485 €/Monat', hinweis: '5.820 € im Jahr' },
          { label: 'Monatlicher Cashflow', wert: '−546 €', hinweis: 'muss zugeschossen werden' },
          { label: 'Eigenkapitalrendite', wert: '−4,1 %', hinweis: 'negativer Leverage 2026' },
        ],
      },
      {
        typ: 'text',
        titel: 'Der Leverage-Effekt — ein Hebel in beide Richtungen',
        html: `<p>Eine Kreditfinanzierung kann die <strong>Eigenkapitalrendite</strong> steigern — aber nur, wenn die Objektrendite über dem Kreditzins liegt. Dieser Hebel heißt Leverage-Effekt: Solange das Objekt mehr abwirft, als der Kredit kostet, vergrößert jeder geliehene Euro die Rendite auf das eigene Kapital. Liegt der Kreditzins dagegen über der Bruttorendite — der Normalfall 2026 —, kehrt sich der Hebel um. Dann übersteigen die Zinsen den Ertrag, der Cashflow wird negativ und die Eigenkapitalrendite sinkt unter null.</p><p>Genau das zeigt das Beispiel: 3,5 % Kreditzins gegen 3,8 % Bruttorendite klingt knapp positiv, doch nach Abzug aller Bewirtschaftungskosten bleibt eine Netto-Objektrendite von nur 2,1 % — deutlich unter dem Zins. Der Hebel wirkt dann gegen den Anleger. Ob Ihre Mieterwartung überhaupt realistisch ist, prüfen Sie mit dem <a href="/wohnen/mietrechner">Mietrechner</a>. Daraus folgt eine einfache Regel: Vor dem Kauf immer den erwarteten Kreditzins der realistischen Netto-Objektrendite gegenüberstellen — liegt der Zins darüber, müssen Sie monatlich zuschießen und sollten genug Reserven einplanen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Eigenkapitalrendite ehrlich gerechnet',
        schritte: [
          { label: 'Reinertrag', formel: 'Jahresertrag nach Kosten', ergebnis: '5.820 €' },
          { label: 'Zinsen (3,5 % auf 225.000 €)', formel: '225.000 € × 3,5 %', ergebnis: '7.875 €' },
          { label: 'Ertrag nach Zinsen', formel: '5.820 € − 7.875 €', ergebnis: '−2.055 €' },
          { label: 'Eigenkapitalrendite', formel: '−2.055 € ÷ 50.000 € × 100', ergebnis: '−4,1 %' },
        ],
        fazit: 'Für die Eigenkapitalrendite zählt nur der Zinsanteil als Kosten — die Tilgung gilt als Vermögensaufbau und wird nicht abgezogen. Trotzdem ist das Ergebnis hier negativ: Die Zinsen von 7.875 € übersteigen den Reinertrag von 5.820 € um gut 2.000 €, was auf 50.000 € Eigenkapital eine Rendite von −4,1 % bedeutet. Anders gesagt: Das Investment kostet laufend Geld, statt Rendite zu schaffen. Positiv würde die Rechnung erst bei einer höheren Bruttorendite (etwa ab 4,5 %), mehr Eigenkapital, einem niedrigeren Zins oder einer höheren Miete. Wertsteigerung und Steuervorteile sind hier noch nicht berücksichtigt — sie können das Bild verbessern, ändern aber nichts am negativen laufenden Cashflow. Genau dieser Effekt überrascht viele Käufer, die nur die Bruttorendite mit dem Zins vergleichen und die Bewirtschaftungskosten unterschätzen.',
      },
      {
        typ: 'text',
        titel: 'Nicht-umlagefähige Kosten drücken die Rendite',
        html: `<p>Anders als die meisten Betriebskosten lassen sich einige Ausgaben <strong>nicht auf den Mieter umlegen</strong> — sie trägt der Eigentümer allein und sie schmälern direkt die Nettorendite. Dazu zählen die Kosten der Hausverwaltung (rund 20 bis 30 € je Einheit und Monat), die Kontoführung, anteilige Reparaturen sowie die Instandhaltungsrücklage. Letztere sollte mindestens etwa 1 % des Kaufpreises pro Jahr betragen, bei Altbauten eher mehr.</p><p>Hinzu kommt das <strong>Mietausfallwagnis</strong>: Selbst in guter Lage steht eine Wohnung bei Mieterwechsel ein bis drei Monate leer, über die Jahre sind das 2 bis 5 % Mietausfall. Auch Sonderumlagen der Eigentümergemeinschaft für Dach, Heizung oder Fassade können anfallen. Welche Betriebskosten umlagefähig sind und welche nicht, ordnet der <a href="/wohnen/nebenkosten-rechner">Nebenkosten-Rechner</a> ein. Wer diese Posten von Anfang an konservativ ansetzt, erspart sich böse Überraschungen. Als grobe Orientierung sollten Sie für Bewirtschaftung und Rücklage zusammen rund ein Viertel bis ein Drittel der Kaltmiete einkalkulieren — bei älteren Objekten eher mehr.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kaufnebenkosten als Rendite-Bremse',
        werte: [
          { label: 'Bayern (GrESt 3,5 %)', wert: '~9 % Nebenkosten', hinweis: 'Gesamtinvestition ~272.500 €' },
          { label: 'NRW (GrESt 6,5 %)', wert: '~12 % Nebenkosten', hinweis: 'Gesamtinvestition ~280.000 €' },
          { label: 'Wirkung auf die Nettorendite', wert: '−0,1 bis −0,2 Pp', hinweis: 'je höher die Nebenkosten' },
          { label: 'Bestandteile', wert: 'GrESt + Notar + Makler', hinweis: '3,5–6,5 % + ~2 % + ~3,57 %' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Kauf einer Kapitalanlage',
        punkte: [
          'Die realistische Bestandsmiete prüfen — nicht die Wunschmiete des Verkäufers ansetzen.',
          'Alle nicht-umlagefähigen Kosten und eine Instandhaltungsrücklage einkalkulieren.',
          'Ein Mietausfallwagnis von 2 bis 5 % fest einplanen.',
          'Den monatlichen Cashflow rechnen, nicht nur die Bruttorendite.',
          'Die Kaufnebenkosten des Bundeslands in die Gesamtinvestition einbeziehen.',
          'Mit mindestens 20 % Eigenkapital finanzieren, um den Cashflow zu stabilisieren.',
          'Lage und Wertsteigerungspotenzial gegen die laufende Rendite abwägen.',
          'Den Kreditzins der Objektrendite gegenüberstellen — bei negativem Leverage zugespitzt rechnen.',
          'Die mögliche Wertsteigerung der Lage einschätzen, aber nicht als sicheren Ertrag einplanen.',
          'Steuerliche Effekte wie die Gebäude-AfA mit einer Steuerberatung durchrechnen.',
        ],
      },
      {
        typ: 'text',
        titel: 'Wertsteigerung und Steuer: das vollständige Bild',
        html: `<p>Der laufende Cashflow ist nur eine Seite der Rechnung. Bei Immobilien kommen zwei Effekte hinzu, die dieser Rechner bewusst ausklammert, weil sie stark vom Einzelfall abhängen. Erstens die <strong>Wertsteigerung</strong>: In gefragten Lagen kann der Immobilienwert über die Jahre wachsen, sodass ein negativer laufender Cashflow durch den Vermögenszuwachs mehr als ausgeglichen wird — garantiert ist das aber nicht, Werte können auch fallen.</p><p>Zweitens die <strong>Steuer</strong>: Als Vermieter setzen Sie die Gebäude-AfA (für Gebäude ab 2023 drei Prozent pro Jahr, bei Altbauten zwei bis 2,5 Prozent) sowie Zinsen, Verwaltung und Instandhaltung als Werbungskosten ab. In den ersten Jahren übersteigen die Abschreibungen oft den Mietüberschuss — der entstehende steuerliche Verlust senkt die Steuerlast auf andere Einkünfte und verbessert den realen Cashflow spürbar. Wie stark, hängt vom persönlichen Steuersatz ab und gehört in die Hände einer Steuerberatung.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Wann sich der Cashflow positiv stellen lässt',
        punkte: [
          'Eine Bruttomietrendite ab etwa 4,5 % wählen — darunter trägt sich die Finanzierung 2026 selten selbst.',
          'Mehr Eigenkapital einsetzen, um Darlehensbetrag und Zinslast zu senken.',
          'Einen möglichst niedrigen Sollzins sichern und Angebote über den Effektivzins vergleichen.',
          'Eine niedrigere Anfangstilgung senkt zwar die Rate, verlängert aber die Laufzeit — bewusst abwägen.',
          'Objekte mit Mietsteigerungspotenzial bevorzugen, etwa unter Marktmiete vermietete Wohnungen.',
          'Nicht-umlagefähige Kosten durch effiziente Verwaltung und gute Bausubstanz gering halten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Die Bruttomietrendite eignet sich zum schnellen Vorsortieren, die Entscheidung fällt aber über Nettomietrendite und Cashflow. 2026 gilt: Liegt der Kreditzins über der Bruttorendite, ist der laufende Cashflow oft negativ — der Hebel wirkt dann gegen den Anleger. Ein positiver Cashflow braucht eine höhere Bruttorendite (Faustregel ab etwa 4,5 %), mehr Eigenkapital, einen niedrigeren Zins oder eine höhere Miete. Zwei Faktoren sind in diesem Rechner bewusst ausgeklammert, gehören aber in jede Gesamtbetrachtung: die mögliche Wertsteigerung der Immobilie und die steuerlichen Effekte, vor allem die Gebäude-AfA. Dieser Rechner liefert eine erste Einschätzung und ersetzt keine Anlage- oder Steuerberatung. Rechnen Sie konservativ und holen Sie für eine konkrete Anlageentscheidung fachlichen Rat ein.',
      },
    ],
    quellen: [
      { titel: 'Finanztip – Mietrendite berechnen: Formel, Beispiele & Tipps', url: 'https://www.finanztip.de/baufinanzierung/mietrendite-berechnen/' },
      { titel: 'Destatis – Statistisches Bundesamt: Bau- & Immobilienpreisindex', url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Baupreise-Immobilienpreisindex/' },
      { titel: 'Deutsche Bundesbank – Indikatorensystem Wohnimmobilienmarkt', url: 'https://www.bundesbank.de/de/statistiken/indikatorensaetze/wohnimmobilienpreise' },
      { titel: 'Verbraucherzentrale – Immobilie als Kapitalanlage', url: 'https://www.verbraucherzentrale.de/wissen/geld-versicherungen/sparen-und-anlegen' },
    ],
    affiliate: { programId: 'cosmosdirekt', context: 'wohngebaeude' },
  },
  {
    slug: 'indexmiete-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Indexmiete-Rechner',
    beschreibung: 'Indexmiete berechnen: Mieterhöhung bei Indexmietvertrag basierend auf dem Verbraucherpreisindex (VPI).',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Indexmiete — Mieterhöhung nach Preisindex',
    metaDescription: 'Indexmiete berechnen: Mieterhöhung basierend auf dem Verbraucherpreisindex (VPI) ✓ Aktuelle VPI-Werte ✓ 12-Monats-Frist ✓ KI-Erklärung.',
    keywords: ['indexmiete rechner', 'indexmiete berechnen', 'indexmietvertrag', 'vpi mieterhöhung', 'verbraucherpreisindex miete', 'mieterhöhung indexmiete', 'indexmiete erhöhung', 'staffelmiete vs indexmiete', 'destatis vpi', 'mietanpassung'],
    icon: '📈',
    beispiel: 'Kaltmiete 800 € · VPI bei Vertragsabschluss 117,4 (Dezember 2023) · VPI bei der Anpassung 125,8 (August 2026) → Veränderung +7,16 % → neue Kaltmiete 857,24 € (+57,24 €/Monat, +686,88 €/Jahr).',
    faq: [
      {
        frage: 'Was ist eine Indexmiete?',
        antwort: 'Eine Indexmiete ist eine Mietform nach § 557b BGB, bei der die Kaltmiete an die Entwicklung des Verbraucherpreisindex (VPI) gekoppelt ist. Steigt der VPI, darf der Vermieter die Miete im gleichen Verhältnis erhöhen. Fällt der VPI, kann die Miete auch sinken — in der Praxis sehr selten. Die Indexmiete muss im Mietvertrag ausdrücklich vereinbart sein, sonst gilt sie nicht.',
      },
      {
        frage: 'Wie berechne ich die Indexmiete?',
        antwort: 'Formel: Neue Kaltmiete = Aktuelle Kaltmiete × (Aktueller VPI / VPI bei Vertragsabschluss). Beispiel: Kaltmiete 800 €, VPI alt 117,4 (Dezember 2023), VPI neu 125,8 (August 2026) → 800 × 125,8 / 117,4 = 857,24 € (der Rechner rundet erst das Endergebnis). Die prozentuale Steigerung des VPI (+7,16 %) wird 1:1 auf die Miete übertragen. Nebenkosten sind von der Berechnung ausgenommen, sie werden separat abgerechnet.',
      },
      {
        frage: 'Wo finde ich den aktuellen Verbraucherpreisindex?',
        antwort: 'Der VPI wird monatlich vom Statistischen Bundesamt veröffentlicht — unter www.destatis.de im Bereich "Preise → Verbraucherpreisindex". Seit 2023 gilt das Basisjahr 2020 = 100 Punkte. Der Wert von 125,8 (August 2026) bedeutet beispielsweise, dass das Preisniveau seit 2020 um 25,8 % gestiegen ist. Auch die Bundesbank und der Mieterbund informieren regelmäßig über die aktuellen VPI-Werte.',
      },
      {
        frage: 'Wie oft darf die Indexmiete erhöht werden?',
        antwort: 'Frühestens alle 12 Monate. Zwischen zwei Mieterhöhungen aufgrund des Indexes muss mindestens ein Jahr liegen (§ 557b Abs. 2 BGB). Die Erhöhung muss außerdem vom Vermieter in Textform (§ 557b Abs. 3 BGB, also auch per E-Mail) erklärt und begründet werden — mit Angabe des alten und neuen VPI-Werts. Sie gilt dann frühestens im übernächsten Monat nach Zugang der Erklärung. Die gesetzliche Kappungsgrenze von 20 % in drei Jahren gilt für Indexmieten NICHT.',
      },
      {
        frage: 'Kann die Indexmiete auch sinken?',
        antwort: 'Ja, theoretisch. Wenn der VPI zwischen zwei Anpassungen sinkt, muss die Miete ebenfalls entsprechend reduziert werden — das sieht § 557b BGB ausdrücklich vor. In der Praxis kommt das allerdings nur sehr selten vor, da der VPI in den letzten Jahrzehnten fast ausschließlich gestiegen ist. Als Mieter können Sie in einem solchen Fall vom Vermieter eine niedrigere Miete verlangen und sollten sich bei Weigerung an den Mieterbund oder einen Anwalt wenden.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist eine Indexmiete?',
        html: `<p>Bei einer <strong>Indexmiete</strong> nach § 557b BGB ist die Kaltmiete an den <strong>Verbraucherpreisindex (VPI)</strong> des Statistischen Bundesamtes gekoppelt. Steigt das allgemeine Preisniveau, darf der Vermieter die Miete im selben Verhältnis anheben — die Erhöhung folgt also direkt der Inflation. Damit das gilt, muss die Indexmiete im Mietvertrag ausdrücklich vereinbart sein; ohne diese Klausel ist sie unwirksam. Der VPI nutzt das Basisjahr 2020 = 100 Punkte.</p><p>Dieser Rechner ermittelt aus altem und aktuellem VPI-Wert die prozentuale Veränderung und daraus die neue Kaltmiete samt monatlicher und jährlicher Mehrbelastung. Betroffen ist nur die Kaltmiete — die Nebenkosten werden weiter nach Verbrauch abgerechnet. Ihre Gesamtbelastung überblicken Sie mit dem <a href="/wohnen/mietrechner">Mietrechner</a>; wie stark die Inflation die Kaufkraft verändert, zeigt der <a href="/finanzen/inflationsrechner">Inflationsrechner</a>. Wichtig vorab: Die Indexmiete ist kein Freibrief für beliebige Erhöhungen — sie ist an strenge Form- und Fristregeln gebunden, die dieser Beitrag Schritt für Schritt erklärt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Indexmieterhöhung Schritt für Schritt',
        schritte: [
          { label: 'VPI bei Vertragsabschluss', formel: 'Dezember 2023', ergebnis: '117,4' },
          { label: 'VPI bei der Anpassung', formel: 'August 2026', ergebnis: '125,8' },
          { label: 'VPI-Veränderung', formel: '(125,8 − 117,4) ÷ 117,4 × 100', ergebnis: '+7,16 %' },
          { label: 'Neue Kaltmiete', formel: '800 € × 125,8 ÷ 117,4', ergebnis: '857,24 €' },
          { label: 'Mehrbetrag pro Monat', formel: '857,24 € − 800 €', ergebnis: '+57,24 €' },
          { label: 'Mehrbetrag pro Jahr', formel: '57,24 € × 12', ergebnis: '+686,88 €' },
        ],
        fazit: 'Die prozentuale Veränderung des Verbraucherpreisindex wird eins zu eins auf die Kaltmiete übertragen. Im Beispiel steigt der VPI von 117,4 auf 125,8 Punkte — das sind 7,16 %. Aus 800 € Kaltmiete werden damit 857,24 €, also 57,24 € mehr im Monat und 686,88 € im Jahr. Wichtig: Der Rechner rundet erst das Endergebnis auf zwei Nachkommastellen, nicht schon den Zwischenwert — sonst entstehen kleine Abweichungen. Die hier verwendeten VPI-Zahlen sind Beispielwerte (Dezember 2023 = 117,4, August 2026 = 125,8); den tagesaktuellen Indexstand prüfen Sie für Ihre eigene Berechnung selbst auf destatis.de.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Wo Sie den Verbraucherpreisindex finden',
        text: 'Den Verbraucherpreisindex veröffentlicht das Statistische Bundesamt monatlich auf destatis.de unter „Preise → Verbraucherpreisindex", in der Regel um die Monatsmitte für den Vormonat. Maßgeblich ist seit 2023 das Basisjahr 2020 = 100 Punkte und ausschließlich der Gesamtindex, nicht einzelne Unterindizes wie Energie oder Nahrungsmittel. Für die Berechnung Ihrer Indexmiete brauchen Sie zwei Werte: den im Mietvertrag genannten Ausgangs-VPI (Stand bei Vertragsabschluss oder letzter Anpassung) und den aktuellen Monatswert. Achten Sie darauf, dass beide Werte zur selben Indexreihe und zum selben Basisjahr gehören — das Statistische Bundesamt rechnet ältere Reihen regelmäßig auf das neue Basisjahr um. Da sich der Index monatlich ändert, sollten Sie den tagesaktuellen Wert immer direkt bei Destatis nachschlagen und nicht auf gespeicherte Beispielwerte vertrauen. Für den im Vertrag genannten Ausgangswert gilt: Steht dort eine ältere Indexreihe (etwa Basisjahr 2015 oder 2010), rechnet Destatis sie auf das aktuelle Basisjahr um — entscheidend ist, dass beide Werte denselben Bezug haben.',
      },
      {
        typ: 'vergleich',
        titel: 'Indexmiete gegen Staffelmiete',
        spalteA: 'Indexmiete (§ 557b BGB)',
        spalteB: 'Staffelmiete (§ 557a BGB)',
        zeilen: [
          { kriterium: 'Grundlage', a: 'an den VPI gekoppelt', b: 'feste Beträge im Voraus vereinbart' },
          { kriterium: 'Planbarkeit', a: 'abhängig von der Inflation', b: 'voll planbar' },
          { kriterium: 'Anpassung', a: 'frühestens alle 12 Monate', b: 'zu festgelegten Terminen' },
          { kriterium: 'Bei hoher Inflation', a: 'steigt schnell', b: 'bleibt wie vereinbart' },
          { kriterium: 'Bei niedriger Inflation', a: 'steigt kaum', b: 'steigt trotzdem' },
          { kriterium: 'Kombination', a: 'nicht mit Staffel kombinierbar', b: 'nicht mit Index kombinierbar' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Indexmiete gegen Vergleichsmieten-Erhöhung',
        spalteA: 'Indexmiete (§ 557b)',
        spalteB: 'Vergleichsmiete (§ 558)',
        zeilen: [
          { kriterium: 'Maßstab', a: 'Verbraucherpreisindex', b: 'ortsübliche Vergleichsmiete (Mietspiegel)' },
          { kriterium: 'Kappungsgrenze', a: 'keine (nur der VPI begrenzt)', b: '20 % in 3 Jahren, angespannte Märkte 15 %' },
          { kriterium: 'Begründung', a: 'alter und neuer VPI-Wert', b: 'Mietspiegel oder Vergleichswohnungen' },
          { kriterium: 'Häufigkeit', a: 'frühestens alle 12 Monate', b: 'nach Wartefrist, dann begrenzt' },
          { kriterium: 'Bei Indexvertrag', a: 'gilt dieser Mechanismus', b: '§ 558 ist ausgeschlossen' },
        ],
      },
      {
        typ: 'text',
        titel: 'Welches Mietmodell passt zu wem?',
        html: `<p>Index-, Staffel- und Vergleichsmiete schließen sich gegenseitig aus — im Vertrag gilt immer nur eines. Welches sinnvoll ist, hängt vor allem von der erwarteten Preisentwicklung ab. Die <strong>Staffelmiete</strong> punktet mit absoluter Planbarkeit, weil die Beträge von vornherein feststehen; sie kann sich aber in inflationsschwachen Phasen für Mieter ungünstig anfühlen, wenn die Miete stärker steigt als die allgemeinen Preise. Die <strong>Indexmiete</strong> bleibt in ruhigen Zeiten moderat, wird in Hochinflationsphasen aber schnell teuer.</p><p>Die klassische <strong>Vergleichsmiete</strong> nach § 558 BGB ist an den örtlichen Mietspiegel gebunden und durch die Kappungsgrenze gedeckelt — dafür kann der Vermieter sie nur in größeren Abständen und mit Begründung anheben. Für Mieter mit Wunsch nach Kalkulierbarkeit ist in inflationären Zeiten die Staffelmiete oft die ruhigere Wahl, während die Indexmiete bei stabilen Preisen attraktiv bleibt. Entscheidend ist, die Klausel vor Unterschrift genau zu lesen und die eigene Erwartung an die Inflation ehrlich einzuschätzen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Die Anpassungsregeln nach § 557b Abs. 2 BGB',
        html: `<p>Eine Indexmiete darf <strong>frühestens alle zwölf Monate</strong> angepasst werden — zwischen zwei Erhöhungen muss mindestens ein Jahr liegen. Die Anpassung wirkt nicht automatisch: Der Vermieter muss sie in Textform erklären und dabei den alten und den neuen VPI-Wert sowie die daraus folgende Mieterhöhung angeben. Eine fehlerhafte oder unvollständige Erklärung ist unwirksam. Die neue Miete gilt dann ab dem übernächsten Monat nach Zugang der Erklärung.</p><p>Während der Indexbindung sind andere Erhöhungswege gesperrt: Weder eine Anhebung auf die ortsübliche Vergleichsmiete (§ 558 BGB) noch eine Modernisierungsumlage (§ 559 BGB) ist zulässig. Eine Ausnahme gilt für bauliche Maßnahmen, die der Vermieter nicht zu vertreten hat, etwa weil ein Gesetz sie vorschreibt. Der Einbau einer neuen Heizung nach dem Gebäudeenergiegesetz gehört nicht dazu: Dafür darf eine Indexmiete nicht erhöht werden (§ 557b Abs. 2 BGB). Anders als bei der Mietpreisbremse, deren Grenzen der <a href="/wohnen/mietpreisbremse-rechner">Mietpreisbremse-Rechner</a> abbildet, begrenzt bei der Indexmiete allein die Entwicklung des Preisindex die Miethöhe.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Keine Kappungsgrenze bei der Indexmiete',
        text: 'Ein zentraler Unterschied zur normalen Mieterhöhung: Die gesetzliche Kappungsgrenze von 20 % in drei Jahren (in angespannten Wohnungsmärkten 15 %) nach § 558 Abs. 3 BGB gilt für Indexmieten ausdrücklich nicht. Die Höhe der Erhöhung wird allein durch die Entwicklung des Verbraucherpreisindex begrenzt. In Phasen niedriger Inflation ist das für Mieter günstig — die Miete steigt dann nur geringfügig. In Hochinflationsphasen kann es dagegen deutlich teurer werden als eine vergleichsmietenbasierte Erhöhung: 2022 und 2023 lag die jährliche Inflation zeitweise über 7 %, was bei 800 € Kaltmiete schon in einem einzigen Jahr über 55 € mehr im Monat bedeuten konnte. Wer einen Indexmietvertrag unterschreibt, sollte sich dieser fehlenden Deckelung bewusst sein und die mögliche Belastung in inflationären Zeiten einkalkulieren. Umgekehrt ist die Indexmiete in Phasen sehr niedriger Inflation für Mieter sogar günstiger als eine Vergleichsmietenerhöhung, weil die Miete dann kaum steigt — der Mechanismus wirkt also in beide Richtungen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Mietrechtsreform: Bremse für hohe Indexsteigerungen beschlossen',
        text: `${MIETREFORM_INDEX} Ein Beispiel: Steigen die Preise in einem Jahr um 5 %, zählen die ersten 3 % voll und von den übrigen 2 % nur die Hälfte. Statt 5 % wären 4 % erlaubt, bei 800 € Kaltmiete also ${HZ2(800 * (1 + mietreformAnstieg(5) / 100))} statt ${HZ2(800 * 1.05)} €. Bis das Gesetz in Kraft ist, folgt die Miete dem Index in voller Höhe. So rechnet auch dieser Rechner.`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mehrjahres-Szenario bei rund 2,5 % VPI pro Jahr',
        schritte: [
          { label: 'Start-Kaltmiete', formel: 'Ausgangswert', ergebnis: '800,00 €' },
          { label: 'Nach Jahr 1 (+2,5 %)', formel: '800 × 1,025', ergebnis: '820,00 €' },
          { label: 'Nach Jahr 2 (+2,5 %)', formel: '820 × 1,025', ergebnis: '840,50 €' },
          { label: 'Nach Jahr 3 (+2,5 %)', formel: '840,50 × 1,025', ergebnis: '861,51 €' },
          { label: 'Mehrbetrag nach 3 Jahren', formel: '861,51 € − 800 €', ergebnis: '+61,51 €/Monat' },
        ],
        fazit: 'Indexmieterhöhungen wirken kumulativ: Jede Anpassung baut auf der bereits erhöhten Miete auf, nicht auf der ursprünglichen. Im illustrativen Szenario mit jeweils 2,5 % VPI-Anstieg pro Jahr wächst die Kaltmiete in drei Jahren von 800 € auf rund 861,51 € — gut 61,50 € mehr im Monat, ohne dass eine Kappungsgrenze greift. Über zehn Jahre summiert sich selbst eine moderate Inflation spürbar. Die Werte sind gerundet und dienen nur der Veranschaulichung; die tatsächliche Entwicklung hängt vom realen VPI-Verlauf ab, der mal stärker, mal schwächer ausfällt und in einzelnen Jahren sogar leicht negativ sein kann.',
      },
      {
        typ: 'vergleich',
        titel: 'Steigender gegen fallenden VPI',
        spalteA: 'VPI steigt (Normalfall)',
        spalteB: 'VPI sinkt (selten)',
        zeilen: [
          { kriterium: 'Folge für die Miete', a: 'Vermieter darf erhöhen', b: 'Miete muss gesenkt werden' },
          { kriterium: 'Rechtsgrundlage', a: '§ 557b Abs. 1 BGB', b: '§ 557b Abs. 1 BGB (gilt beidseitig)' },
          { kriterium: 'Wer wird aktiv', a: 'Vermieter erklärt die Erhöhung', b: 'Mieter verlangt die Senkung' },
          { kriterium: 'Praxis', a: 'VPI fast immer gestiegen', b: 'sehr selten, kurze Phasen' },
          { kriterium: 'Bei Weigerung', a: 'Erhöhung prüfen, ggf. Mieterbund', b: 'Senkung einfordern, ggf. Mieterbund' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Index-Erhöhung als Mieter prüfen',
        punkte: [
          'Ist die Indexmiete im Mietvertrag ausdrücklich vereinbart? Ohne Klausel ist sie unwirksam.',
          'Liegen seit der letzten Anpassung mindestens zwölf Monate?',
          'Ist die Erhöhung in Textform erklärt und nennt sie den alten und den neuen VPI-Wert?',
          'Stammen beide VPI-Werte aus derselben Indexreihe und demselben Basisjahr (2020 = 100)?',
          'Stimmt die Prozentrechnung — wurde nur der Gesamtindex verwendet, nicht ein Unterindex?',
          'Bezieht sich die Erhöhung nur auf die Kaltmiete, nicht auf die Nebenkosten?',
          'Gilt die neue Miete frühestens ab dem übernächsten Monat nach Zugang der Erklärung?',
          'Bei Zweifeln den Deutschen Mieterbund oder eine Mietrechtsberatung einschalten.',
        ],
      },
      {
        typ: 'text',
        titel: 'Indexmiete aus Vermietersicht',
        html: `<p>Für Vermieter ist die Indexmiete vor allem ein <strong>automatischer Inflationsausgleich</strong>: Die Miete folgt dem Preisindex, ohne dass ein Mietspiegel herangezogen oder eine Modernisierung begründet werden muss. Das spart Aufwand und vermeidet Streit über die ortsübliche Vergleichsmiete. Im Gegenzug bindet sich der Vermieter aber: Während der Indexbindung ist eine Erhöhung nach § 558 BGB ausgeschlossen und eine nach § 559 BGB nur für Maßnahmen möglich, die er nicht zu vertreten hat. Bei einem sinkenden Index muss die Miete sogar gesenkt werden.</p><p>Pflicht ist die formgerechte Erklärung — in Textform, mit altem und neuem VPI-Wert und unter Wahrung der zwölfmonatigen Mindestfrist. Fehlerhafte Erklärungen sind unwirksam und kosten bares Geld. Wer eine Wohnung als Kapitalanlage betrachtet, sollte die Indexmiete in die Renditebetrachtung einbeziehen; eine erste Einschätzung liefert der <a href="/wohnen/mietrendite-rechner">Mietrendite-Rechner</a>.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor Unterschrift eines Indexmietvertrags',
        punkte: [
          'Den genauen Wortlaut der Indexklausel lesen — sie muss klar auf den VPI des Statistischen Bundesamtes verweisen.',
          'Den im Vertrag genannten Ausgangs-VPI mit dem aktuellen Destatis-Wert abgleichen.',
          'Die eigene Erwartung an die Inflation realistisch einschätzen und die mögliche Mehrbelastung durchrechnen.',
          'Bedenken, dass keine Kappungsgrenze greift — anders als bei der Vergleichsmiete nach § 558 BGB.',
          'Prüfen, ob Modernisierungsumlagen während der Indexbindung wirklich ausgeschlossen sind.',
          'Bei längerer Mietdauer die kumulative Wirkung über mehrere Jahre überschlagen.',
          'Im Zweifel die Klausel vom Mieterbund oder einer Mietrechtsberatung prüfen lassen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Die Indexmiete folgt der Inflation: In ruhigen Preisphasen steigt sie nur moderat, in Hochinflationsphasen dagegen schnell und ohne Kappungsgrenze. Für Mieter bedeutet das Planbarkeit bei stabilen Preisen, aber ein spürbares Risiko bei hoher Inflation; für Vermieter einen bequemen, aber bindenden Inflationsausgleich. Entscheidend ist in jedem Fall der korrekte VPI: Verwenden Sie den im Vertrag genannten Ausgangswert und den tagesaktuellen Monatswert von destatis.de, beide aus derselben Indexreihe. Die hier gezeigten VPI-Zahlen sind Beispielwerte (Dezember 2023 und August 2026) und kein tagesaktueller Live-Wert. Dieser Rechner liefert eine erste Orientierung und ersetzt keine Rechtsberatung — bei einer strittigen Mieterhöhung helfen der Deutsche Mieterbund oder eine Fachanwältin für Mietrecht.',
      },
    ],
    quellen: [
      { titel: 'BGB § 557b – Indexmiete (gesetze-im-internet.de)', url: 'https://www.gesetze-im-internet.de/bgb/__557b.html' },
      { titel: 'Statistisches Bundesamt (Destatis) – Verbraucherpreisindex (VPI)', url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Verbraucherpreisindex/_inhalt.html' },
      { titel: 'Destatis – Rechenhilfe zur Anpassung von Verträgen (Wertsicherung)', url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Verbraucherpreisindex/Methoden/Erlaeuterungen/preisindizes-vertraege.html' },
      { titel: 'Deutscher Mieterbund – Indexmiete', url: 'https://www.mieterbund.de/' },
      MIETREFORM_QUELLE,
    ],
  },
  {
    slug: 'waermepumpen-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Wärmepumpen-Rechner',
    beschreibung: 'Wärmepumpe berechnen: Stromkosten, Förderung und Amortisation gegenüber Gas, Öl, Nachtspeicher oder Fernwärme.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Wärmepumpen-Rechner — Kosten & Förderung',
    metaDescription: 'Lohnt sich eine Wärmepumpe? Stromkosten, KfW-Förderung und Amortisation gegenüber Gas, Öl und Fernwärme kostenlos berechnen, mit Preisen für 2026.',
    keywords: ['wärmepumpe rechner', 'wärmepumpe kosten', 'wärmepumpe amortisation', 'beg förderung 2026', 'jahresarbeitszahl jaz', 'wärmepumpe altbau', 'wärmepumpe vs gas', 'wärmepumpen stromtarif', 'heizung tauschen', 'luft wasser wärmepumpe'],
    icon: '🔥',
    beispiel: `Bisher ${HZE(STARTKOSTEN_ALT)} € Gas im Jahr zu ${HZ1(HEIZPREIS.gas)} ct/kWh sind ${HZE(WPB.verbrauchAlt)} kWh, davon werden ${HZP(NUTZUNGSGRAD.gas)} zu Wärme. Die Wärmepumpe (JAZ ${HZ1(WPS.jaz)}) braucht dafür ${HZE(WPB.stromverbrauchWp)} kWh Strom zu ${HZ1(HEIZPREIS.waermepumpe)} ct. Mit Wartung sind das ${HZE(WPB.betriebskostenWp)} statt ${HZE(WPB.betriebskostenAlt)} € im Jahr, also ${HZE(WPB.ersparnisJaehrlich)} € weniger. Bei ${HZE(WP_ANSCHAFFUNG)} € Anschaffung und ${BEG.grundfoerderung} % Förderung ist sie nach rund ${wpJahre(WP30.amortisationJahre)} Jahren bezahlt, bei ${BEG.maxGesamtfoerderung} % nach rund ${wpJahre(WP70.amortisationJahre)}, bei ${BEG.maxGesamtfoerderungNiedrigesEinkommen} % nach rund ${wpJahre(WP80.amortisationJahre)}.`,
    faq: [
      {
        frage: 'Was kostet eine Wärmepumpe mit Einbau?',
        antwort: `In einer Auswertung der Verbraucherzentrale Rheinland-Pfalz vom Juli 2026 stecken ${WP_ANGEBOTE.anzahl} Angebote für Luft-Wasser-Wärmepumpen in Ein- und Zweifamilienhäusern. Sie lagen zwischen ${HZE(WP_ANGEBOTE.von)} und ${HZE(WP_ANGEBOTE.bis)} € mit Einbau und vor Förderung, im Durchschnitt bei ${HZE(WP_ANGEBOTE.mittel)} €. Die Hälfte kostete weniger als ${HZE(WP_ANGEBOTE.median)} €. Eine Erdwärmepumpe mit Bohrung ist teurer: Der Technikkatalog der Deutschen Energie-Agentur setzt für 10 kW rund ${HZE(ERDWAERME_ANSCHAFFUNG)} € an.`,
      },
      {
        frage: 'Wie viel Förderung bekomme ich für eine Wärmepumpe?',
        antwort: `Die KfW (Zuschuss 458) zahlt seit dem 21.07.2026: ${BEG.grundfoerderung} % Grundförderung, dazu für Selbstnutzer ${BEG.klimageschwindigkeitsbonus} % Klimageschwindigkeitsbonus (Ersatz einer funktionsfähigen Öl-, Kohle-, Gasetagen- oder Nachtspeicherheizung oder einer mindestens 20 Jahre alten Gasheizung) und einen Einkommensbonus nach dem zu versteuernden Haushaltseinkommen: ${BEG_STUFE1.prozent} % bis ${HZE(BEG_STUFE1.bisZvE)} €, ${BEG_STUFE2.prozent} % bis ${HZE(BEG_STUFE2.bisZvE)} €, ${BEG_STUFE3.prozent} % bis ${HZE(BEG_STUFE3.bisZvE)} €. Mit mindestens einem minderjährigen Kind zählt das Einkommen ${HZE(BEG.kinderMinderungZvE)} € niedriger. Zusammen sind es höchstens ${BEG.maxGesamtfoerderung} %, in der niedrigsten Einkommensstufe ${BEG.maxGesamtfoerderungNiedrigesEinkommen} %, von höchstens ${HZE(BEG.maxFoerderfaehigeKosten_einheit1)} € für die erste Wohneinheit. Der Zuschuss beträgt also höchstens ${wpZuschuss(BEG.maxGesamtfoerderung)} oder ${wpZuschuss(BEG.maxGesamtfoerderungNiedrigesEinkommen)} €. Ab dem 01.02.2027 sinken Klimabonus und Höchstbetrag jedes halbe Jahr.`,
      },
      {
        frage: 'Was ist die Jahresarbeitszahl (JAZ)?',
        antwort: `Sie sagt, wie viel Wärme eine Wärmepumpe übers Jahr aus einer Kilowattstunde Strom macht. Bei einer JAZ von 3 werden aus 1 kWh Strom 3 kWh Wärme. Das Fraunhofer ISE hat ${JAZ_GEMESSEN.jahr} in bewohnten Bestandsgebäuden gemessen: Luft-Wasser-Wärmepumpen kamen im Schnitt auf ${HZ1(JAZ_LUFT.mittel)} (${HZ1(JAZ_LUFT.von)} bis ${HZ1(JAZ_LUFT.bis)}), Erdwärmepumpen auf ${HZ1(JAZ_ERDE.mittel)} (${HZ1(JAZ_ERDE.von)} bis ${HZ1(JAZ_ERDE.bis)}). Für die Förderung verlangt die Richtlinie eine berechnete JAZ von mindestens 3,0, für alle Arten von Wärmepumpen.`,
      },
      {
        frage: 'Funktioniert eine Wärmepumpe im Altbau?',
        antwort: `Ja. In den Messungen des Fraunhofer ISE hing die Jahresarbeitszahl nicht vom Baujahr ab, die Häuser waren unterschiedlich weit saniert, das älteste stammt von 1826. Entscheidend ist, wie heiß das Heizwasser sein muss. Reichen am kältesten Tag 55 °C, rechnen Planer mit einer JAZ um ${SV_FMT(JAZ_PLANUNG[1].luft, 1)}, bei 70 °C mit rund ${HZ1(JAZ_PLANUNG[2].luft)}. Oft genügt es, einzelne zu kleine Heizkörper zu tauschen und die Heizung richtig einzustellen, um die Temperatur zu senken.`,
      },
      {
        frage: 'Wie hoch sind die Stromkosten einer Wärmepumpe?',
        antwort: `Für ein Haus, das bisher ${HZE(STARTKOSTEN_ALT)} € Gas im Jahr braucht, sind es ${HZE(WPB.stromverbrauchWp)} kWh Strom und mit einem Wärmepumpentarif von ${HZ1(HEIZPREIS.waermepumpe)} ct ${HZE(WPB.stromkostenWp)} € im Jahr. Läuft die Wärmepumpe über den Haushaltszähler zu ${HZ1(PREISE_BNETZA.waermepumpeGemeinsam)} ct, sind es ${HZE(wpBeispiel({ strompreis: PREISE_BNETZA.waermepumpeGemeinsam }).stromkostenWp)} €. Beide Preise sind Durchschnitte vom ${PREISE_BNETZA.stichtag}. Für Wartung und Reparaturen kommen rund ${HZE(wartungJahr('waermepumpe'))} € dazu.`,
      },
      {
        frage: 'Wann hat sich eine Wärmepumpe bezahlt gemacht?',
        antwort: `Mit den Startwerten des Rechners spart sie ${HZE(WPB.ersparnisJaehrlich)} € im Jahr. Bei ${HZE(WP_ANSCHAFFUNG)} € Anschaffung dauert es mit ${BEG.grundfoerderung} % Förderung rund ${wpJahre(WP30.amortisationJahre)} Jahre, mit ${BEG.maxGesamtfoerderung} % rund ${wpJahre(WP70.amortisationJahre)} und mit ${BEG.maxGesamtfoerderungNiedrigesEinkommen} % rund ${wpJahre(WP80.amortisationJahre)} Jahre. Verglichen wird dabei mit dem Weiterbetrieb der alten Heizung. Muss sie ohnehin ersetzt werden, steht auf der anderen Seite der Preis einer neuen, bei Gas rund ${HZE(gasheizungBrutto(GASHEIZUNG_NETTO.von))} bis ${HZE(gasheizungBrutto(GASHEIZUNG_NETTO.bis))} €. Dann ist die Wärmepumpe viel früher bezahlt.`,
      },
      {
        frage: 'Darf ich noch eine neue Gas- oder Ölheizung einbauen?',
        antwort: 'Ja. Das Gebäudemodernisierungsgesetz hat die Vorgabe von 65 % erneuerbarer Wärme gestrichen. Wird die Heizung nach dem 29. Juli 2026 in ein bestehendes Gebäude eingebaut, muss ein Teil der Wärme aber aus klimafreundlichen Brennstoffen wie Biomethan kommen: ab 2029 mindestens 10 %, ab 2030 dann 15 %, ab 2035 sind es 30 % und ab 2040 schließlich 60 % (§ 43 GModG). Eine solarthermische Anlage auf dem Dach oder eine Hybridheizung mit Wärmepumpe kann die Pflicht erfüllen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Lohnt sich eine Wärmepumpe? Die vier Hebel',
        html: `<p>Ob sich der Umstieg auf eine <strong>Wärmepumpe</strong> rechnet, entscheidet sich an vier Größen: Ihrem Wärmebedarf, dem Verhältnis von Strompreis zu Gaspreis, der Jahresarbeitszahl und dem Eigenanteil nach Förderung. Die <strong>Jahresarbeitszahl (JAZ)</strong> sagt, wie viele Kilowattstunden Wärme die Anlage aus einer Kilowattstunde Strom macht.</p><p>Bei den laufenden Kosten liegt die Wärmepumpe meistens vorn. Mit Strom zu ${HZ1(HEIZPREIS.waermepumpe)} ct und Gas zu ${HZ1(HEIZPREIS.gas)} ct ist ihre Wärme ab einer JAZ von rund ${wpGleichstand(HEIZPREIS.waermepumpe)} billiger als die aus einer Gas-Brennwertheizung. Mit Haushaltsstrom zu ${HZE(getStrompreis('durchschnitt_bdew'))} ct liegt die Grenze bei rund ${wpGleichstand(getStrompreis('durchschnitt_bdew'))}. Der gemessene Schnitt in Bestandsgebäuden ist ${HZ1(JAZ_LUFT.mittel)}.</p><p>Schwerer wiegt die Anschaffung. Mit den Startwerten spart die Wärmepumpe ${HZE(WPB.ersparnisJaehrlich)} € im Jahr, und davon muss der Eigenanteil bezahlt werden. Deshalb entscheidet die <strong>Förderung</strong> darüber, ob es zwei Jahrzehnte dauert oder länger. Was Ihre alte Heizung kostet, rechnen Sie bei Bedarf vorab mit dem <a href="/wohnen/heizkosten-rechner">Heizkosten-Rechner</a> aus.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: `Voll durchgerechnet: ${HZE(STARTKOSTEN_ALT)} € Gas im Jahr`,
        schritte: [
          { label: 'Gasverbrauch', formel: `${HZE(STARTKOSTEN_ALT)} € ÷ ${HZ1(HEIZPREIS.gas)} ct`, ergebnis: `${HZE(WPB.verbrauchAlt)} kWh` },
          { label: 'Wärme daraus', formel: `${HZE(WPB.verbrauchAlt)} kWh × ${HZP(NUTZUNGSGRAD.gas)}`, ergebnis: `${HZE(WPB.waermebedarfKwh)} kWh` },
          { label: 'Strom für die Wärmepumpe', formel: `${HZE(WPB.waermebedarfKwh)} kWh ÷ JAZ ${HZ1(WPS.jaz)}`, ergebnis: `${HZE(WPB.stromverbrauchWp)} kWh` },
          { label: 'Kosten der Wärmepumpe', formel: `${HZE(WPB.stromverbrauchWp)} kWh × ${HZ1(HEIZPREIS.waermepumpe)} ct + ${HZE(WPS.wartungWp)} € Wartung`, ergebnis: `${HZE(WPB.betriebskostenWp)} €/Jahr` },
          { label: 'Kosten der Gasheizung', formel: `${HZE(STARTKOSTEN_ALT)} € + ${HZE(WPS.wartungAlt)} € Wartung`, ergebnis: `${HZE(WPB.betriebskostenAlt)} €/Jahr` },
          { label: 'Ersparnis im Jahr', formel: `${HZE(WPB.betriebskostenAlt)} € − ${HZE(WPB.betriebskostenWp)} €`, ergebnis: `${HZE(WPB.ersparnisJaehrlich)} €` },
          { label: `Eigenanteil bei ${BEG.grundfoerderung} % Förderung`, formel: `${HZE(WP_ANSCHAFFUNG)} € − ${BEG.grundfoerderung} % × ${HZE(BEG.maxFoerderfaehigeKosten_einheit1)} €`, ergebnis: `${HZE(WP30.nettoInvestition)} €` },
          { label: 'Bezahlt nach', formel: `${HZE(WP30.nettoInvestition)} € ÷ ${HZE(WPB.ersparnisJaehrlich)} €`, ergebnis: `rund ${wpJahre(WP30.amortisationJahre)} Jahren` },
          { label: 'CO₂ im Jahr', formel: `${HZE(WPB.co2Alt)} kg mit Gas, ${HZE(WPB.co2Wp)} kg mit Wärmepumpe`, ergebnis: `${WPB.co2ErsparnisProzent} % weniger` },
        ],
        fazit: `Strom kostet je Kilowattstunde gut doppelt so viel wie Gas, die Wärmepumpe braucht aber nur gut ein Viertel der Energie. Mit ${BEG.maxGesamtfoerderung} % Förderung sinkt der Eigenanteil auf ${HZE(WP70.nettoInvestition)} €, und sie ist nach rund ${wpJahre(WP70.amortisationJahre)} Jahren bezahlt, mit ${BEG.maxGesamtfoerderungNiedrigesEinkommen} % nach rund ${wpJahre(WP80.amortisationJahre)} Jahren. Gefördert werden dabei höchstens ${HZE(BEG.maxFoerderfaehigeKosten_einheit1)} der ${HZE(WP_ANSCHAFFUNG)} €. Planer rechnen bei Wärmepumpen mit rund 20 Jahren Lebensdauer. Ohne Boni spricht im reinen Vergleich mit einer Gasheizung, die noch läuft, also wenig für einen sofortigen Tausch. Mit Boni oder bei einer Heizung am Lebensende sieht es anders aus.`,
      },
      {
        typ: 'tabelle',
        titel: 'Jahresarbeitszahl, Strom und Ersparnis im Beispiel',
        kopf: ['Jahresarbeitszahl', 'Stromverbrauch', 'Stromkosten', 'Ersparnis gegenüber Gas'],
        zeilen: ([
          [JAZ_LUFT.von, 'schwächste gemessene Luftanlage'],
          [JAZ_PLANUNG[1].luft, 'Planungswert bei 55 °C'],
          [JAZ_LUFT.mittel, 'Luft-Wasser im Schnitt'],
          [JAZ_ERDE.mittel, 'Erdwärme im Schnitt'],
          [JAZ_LUFT.bis, 'beste gemessene Luftanlage'],
        ] as [number, string][]).map(([jaz, name]) => {
          const e = wpBeispiel({ jaz });
          return [`${SV_FMT(jaz, 1)} (${name})`, `${HZE(e.stromverbrauchWp)} kWh`, `${HZE(e.stromkostenWp)} €`, `${HZE(e.ersparnisJaehrlich)} € im Jahr`];
        }),
        fussnote: `Immer dieselben ${HZE(WPB.waermebedarfKwh)} kWh Wärme und ${HZ1(HEIZPREIS.waermepumpe)} ct je Kilowattstunde Strom, mit Wartung auf beiden Seiten. Zwischen der schwächsten und der besten gemessenen Luftanlage liegen ${HZE(wpBeispiel({ jaz: JAZ_LUFT.von }).stromkostenWp - wpBeispiel({ jaz: JAZ_LUFT.bis }).stromkostenWp)} € Stromkosten im Jahr. Messwerte: Fraunhofer ISE, ${JAZ_GEMESSEN.jahr}, ${JAZ_LUFT.anlagen} Luft- und ${JAZ_ERDE.anlagen} Erdwärmepumpen. Erdwärme braucht im Schnitt weniger Strom als Luft, kostet in der Anschaffung aber deutlich mehr.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Die Jahresarbeitszahl verständlich erklärt',
        text: `JAZ ${HZ1(JAZ_LUFT.mittel)} heißt: Aus 1 kWh Strom werden ${HZ1(JAZ_LUFT.mittel)} kWh Wärme, ${HZ1(JAZ_LUFT.mittel - 1)} davon kommen aus Luft, Erde oder Grundwasser. Je kleiner der Abstand zwischen dieser Quelle und dem Heizwasser, desto weniger Strom braucht die Anlage. Eine Fußbodenheizung kommt mit rund 35 °C aus, kleine alte Heizkörper brauchen an kalten Tagen 60 °C und mehr. In der Praxis weicht der Wert vom Datenblatt ab, weil Wetter, Einstellung und Warmwasser mitspielen. Ein Strom- und ein Wärmemengenzähler an der Anlage zeigen nach dem ersten Jahr, welche JAZ sie wirklich erreicht.`,
      },
      {
        typ: 'tabelle',
        titel: 'Womit Planer rechnen: Jahresarbeitszahl nach Heizwassertemperatur',
        kopf: ['Vorlauf am kältesten Tag', 'Typisches Haus', 'Luft-Wasser', 'Erdwärme'],
        zeilen: JAZ_PLANUNG.map((p) => [`${p.vorlauf} °C`, p.haus, wpPlan(p.luft), wpPlan(p.erdreich)]),
        fussnote: 'Planungswerte aus dem Technikkatalog der Deutschen Energie-Agentur (August 2026). Die Temperatur gilt für den kältesten Tag, den größten Teil des Jahres reicht kühleres Wasser. Die Jahresarbeitszahl gilt fürs ganze Jahr. Ob Ihre Heizkörper mit weniger auskommen, testen Sie im Winter: Senken Sie die Vorlauftemperatur der alten Heizung an kalten Tagen auf 55 °C. Bleibt es überall warm, sind die Heizkörper groß genug.',
      },
      {
        typ: 'tabelle',
        titel: 'Förderung der KfW für Wärmepumpen (Zuschuss 458, seit 21.07.2026)',
        kopf: ['Baustein', 'Höhe', 'Voraussetzung'],
        zeilen: [
          ['Grundförderung', `${BEG.grundfoerderung} %`, 'alle Eigentümer, auch Vermieter, Bestandsgebäude'],
          ['Klimageschwindigkeitsbonus', `+${BEG.klimageschwindigkeitsbonus} %`, 'Selbstnutzer, Ersatz einer Öl-, Kohle-, Gasetagen- oder Nachtspeicherheizung oder einer mindestens 20 Jahre alten Gasheizung'],
          ['Einkommensbonus', `+${BEG_STUFE1.prozent} / +${BEG_STUFE2.prozent} / +${BEG_STUFE3.prozent} %`, `Selbstnutzer, zu versteuerndes Haushaltseinkommen bis ${HZE(BEG_STUFE1.bisZvE)} / ${HZE(BEG_STUFE2.bisZvE)} / ${HZE(BEG_STUFE3.bisZvE)} €`],
          ['Höchste Förderung', `${BEG.maxGesamtfoerderung} % oder ${BEG.maxGesamtfoerderungNiedrigesEinkommen} %`, `${BEG.maxGesamtfoerderungNiedrigesEinkommen} % nur in der Stufe mit ${BEG_STUFE1.prozent} % Einkommensbonus`],
          ['Förderfähige Kosten', `${HZE(BEG.maxFoerderfaehigeKosten_einheit1)} €`, `erste Wohneinheit, also höchstens ${wpZuschuss(BEG.maxGesamtfoerderung)} € oder ${wpZuschuss(BEG.maxGesamtfoerderungNiedrigesEinkommen)} € Zuschuss`],
        ],
        fussnote: `Mit mindestens einem minderjährigen Kind im Haushalt zählt das Einkommen einmalig ${HZE(BEG.kinderMinderungZvE)} € niedriger. Maßgeblich ist das zu versteuernde Einkommen des Haushalts im Schnitt des zweiten und dritten Jahres vor dem Antrag: für einen Antrag 2026 also 2023 und 2024, für einen Antrag 2027 dann 2024 und 2025. Ab dem 01.02.2027 sinkt der Klimageschwindigkeitsbonus jedes halbe Jahr um 4 Punkte, ab dem 01.08.2028 gibt es ihn nicht mehr. Die förderfähigen Kosten sinken jedes halbe Jahr um 750 €. Es zählt der Tag des Antrags.`,
      },
      {
        typ: 'text',
        titel: 'Förderung beantragen: erst der Vertrag, dann der Antrag',
        html: `<p>Die Reihenfolge überrascht viele: Zum Antrag gehört ein <strong>schon geschlossener Vertrag</strong> mit dem Fachbetrieb. Darin muss stehen, dass er erst mit der Zusage der KfW wirksam wird (aufschiebende Bedingung) oder ohne Zusage endet (auflösende Bedingung). Der teuerste Fehler ist ein Vertrag <strong>ohne diese Bedingung</strong>. Dann gilt das Vorhaben als begonnen, und es gibt keine Förderung.</p><p>Der Ablauf: Angebote einholen, Vertrag mit der Bedingung und dem geplanten Datum schließen, vom Fachbetrieb oder Energieeffizienz-Experten die <strong>Bestätigung zum Antrag (BzA)</strong> geben lassen, im Portal „Meine KfW“ beide Angaben eintragen und den Vertrag hochladen. Nach der Zusage haben Sie 36 Monate Zeit. Das Geld kommt nach Einbau und Nachweis, Sie strecken es also vor.</p><p>Wer den Klimageschwindigkeitsbonus bekommt, sollte die Kürzung im Blick haben: Ein Antrag bis zum 31. Januar 2027 bringt noch ${BEG.klimageschwindigkeitsbonus} %. Eine <strong>Energieberatung</strong> vorab bezuschusst das BAFA mit der Hälfte des Honorars, bei Ein- und Zweifamilienhäusern mit höchstens 650 €.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Voraussetzungen und Schritte vor dem Kauf',
        punkte: [
          'Bestandsgebäude: Der Bauantrag liegt mindestens fünf Jahre zurück.',
          'Berechnete Jahresarbeitszahl von mindestens 3,0, gleich für Luft-, Erd- und Wasserwärmepumpen.',
          'Ein Gerät aus der Liste der förderfähigen Anlagen wählen.',
          'Lautstärke bei Luftwärmepumpen: Das Außengerät muss mindestens 10 dB unter den Grenzwerten der Ökodesign-Verordnung liegen.',
          'Den hydraulischen Abgleich fest in das Angebot aufnehmen lassen.',
          'Vertrag nur mit aufschiebender oder auflösender Bedingung unterschreiben, dann den Antrag stellen.',
          'Heizlast berechnen lassen, damit die Anlage nicht zu groß wird.',
          'Mehrere Angebote vergleichen: In der Auswertung der Verbraucherzentrale kostete das teuerste mehr als das Doppelte des günstigsten.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Funktioniert die Wärmepumpe im Altbau?',
        text: `Dass eine Wärmepumpe im Altbau nicht funktioniert, widerlegen die Messungen. Das Fraunhofer ISE hat Anlagen in bewohnten Ein- und Zweifamilienhäusern begleitet, vom unsanierten bis zum voll sanierten Haus. Ein Zusammenhang zwischen Baujahr und Jahresarbeitszahl zeigte sich nicht. Was zählt, ist die Temperatur des Heizwassers, und die lässt sich oft mit wenig Aufwand senken: zu kleine Heizkörper tauschen, die Heizkurve flacher einstellen, die Heizung hydraulisch abgleichen. Wer ohnehin dämmen will, fängt mit der obersten Geschossdecke und der Kellerdecke an, das ist günstig und senkt den Wärmebedarf. Nötig ist eine Vollsanierung vor dem Einbau nicht. Sinnvoll ist eine Heizlastberechnung, bevor Sie sich für ein Gerät entscheiden.`,
      },
      {
        typ: 'text',
        titel: 'Wärmepumpenstrom: eigener Zähler oder Haushaltstarif?',
        html: `<p>Für Wärmepumpen gibt es günstigere Stromtarife. Möglich macht das <strong>§ 14a EnWG</strong>: Wer die Wärmepumpe als steuerbare Verbrauchseinrichtung anmeldet, zahlt weniger Netzentgelt. Dafür darf der Netzbetreiber die Leistung bei Engpässen drosseln, mindestens 4,2 kW bleiben aber verfügbar.</p><p>Bei <strong>Modul 1</strong> gibt es eine feste Gutschrift, und die Wärmepumpe kann über den Haushaltszähler laufen. Bei <strong>Modul 2</strong> sinkt das Netzentgelt je Kilowattstunde, dafür braucht sie einen eigenen Zähler. Im Marktcheck der Verbraucherzentrale NRW vom Februar 2026 kosteten Tarife mit eigenem Zähler im Schnitt 24 ct je Kilowattstunde und 140 € Grundpreis im Jahr, Tarife nach Modul 1 dagegen 31,5 ct und 200 €. Über alle Verträge hinweg waren es am ${PREISE_BNETZA.stichtag} mit Grundpreis ${HZ1(PREISE_BNETZA.waermepumpeEigenerZaehler)} ct mit eigenem und ${HZ1(PREISE_BNETZA.waermepumpeGemeinsam)} ct ohne eigenen Zähler (Bundesnetzagentur, bei ${HZE(PREISE_BNETZA.heizstromVerbrauch)} kWh).</p><p>Bei ${HZE(WPB.stromverbrauchWp)} kWh macht dieser Abstand ${HZE((WPB.stromverbrauchWp * (PREISE_BNETZA.waermepumpeGemeinsam - PREISE_BNETZA.waermepumpeEigenerZaehler)) / 100)} € im Jahr aus. Dagegen stehen die Kosten für den zweiten Zähler. Tarife vergleichen Sie mit dem <a href="/wohnen/stromvergleich-rechner">Stromvergleich-Rechner</a>. Was eigener Solarstrom bringt, rechnet der <a href="/wohnen/photovoltaik-rechner">Photovoltaik-Rechner</a>.</p>`,
      },
      {
        typ: 'vergleich',
        titel: `Mit ${BEG.grundfoerderung} % gegen ${BEG.maxGesamtfoerderung} % Förderung`,
        spalteA: `Nur Grundförderung (${BEG.grundfoerderung} %)`,
        spalteB: `Mit Klima- und Einkommensbonus (${BEG.maxGesamtfoerderung} %)`,
        zeilen: [
          { kriterium: `Zuschuss auf höchstens ${HZE(BEG.maxFoerderfaehigeKosten_einheit1)} €`, a: `${HZE(WP30.foerderungEuro)} €`, b: `${HZE(WP70.foerderungEuro)} €` },
          { kriterium: `Eigenanteil bei ${HZE(WP_ANSCHAFFUNG)} €`, a: `${HZE(WP30.nettoInvestition)} €`, b: `${HZE(WP70.nettoInvestition)} €` },
          { kriterium: `Bezahlt nach (${HZE(WPB.ersparnisJaehrlich)} € Ersparnis im Jahr)`, a: `rund ${wpJahre(WP30.amortisationJahre)} Jahren`, b: `rund ${wpJahre(WP70.amortisationJahre)} Jahren` },
          { kriterium: 'Voraussetzung', a: 'keine Einkommensgrenze, auch Vermieter', b: `Selbstnutzer, alte Heizung, Einkommen bis ${HZE(BEG_STUFE2.bisZvE)} €` },
          { kriterium: `Zum Vergleich: ${BEG.maxGesamtfoerderungNiedrigesEinkommen} %, Einkommen bis ${HZE(BEG_STUFE1.bisZvE)} €`, a: `${HZE(WP80.nettoInvestition)} € Eigenanteil`, b: `bezahlt nach rund ${wpJahre(WP80.amortisationJahre)} Jahren` },
        ],
      },
      {
        typ: 'text',
        titel: 'Was die Rechnung in den nächsten Jahren verschiebt',
        html: `<p>Der Rechner nimmt gleichbleibende Preise an. In Wirklichkeit bewegen sich beide Seiten. Drei Dinge stehen fest:</p><p><strong>Strom:</strong> Für 2027 ist die Stromsteuer gesenkt. Mit Mehrwertsteuer sind das rund ${HZ1(STROMSTEUER.entlastung2027Brutto)} ct je Kilowattstunde. Bei ${HZE(WPB.stromverbrauchWp)} kWh spart das ${HZE((WPB.stromverbrauchWp * STROMSTEUER.entlastung2027Brutto) / 100)} € im Jahr, wenn der Anbieter es weitergibt.</p><p><strong>CO₂-Preis:</strong> ${CO2_PREIS.jahre} liegt er zwischen ${CO2_PREIS.von} und ${CO2_PREIS.bis} € je Tonne (§ 10 Abs. 2 BEHG). Im Gaspreis stecken dadurch ${HZ1(co2Aufschlag('gas', CO2_PREIS.von))} bis ${HZ1(co2Aufschlag('gas', CO2_PREIS.bis))} ct je Kilowattstunde. Wie es danach weitergeht, ist offen.</p><p><strong>Neue Gasheizungen:</strong> Sie brauchen ab 2029 einen wachsenden Anteil klimafreundlicher Brennstoffe (§ 43 GModG). Für die alte Heizung, die Sie weiter betreiben, gilt das nicht.</p><p>Rechnen Sie zwei oder drei Fälle durch, statt sich auf einen Preis zu verlassen. Bei ${HZ1(HEIZPREIS_ZULETZT.gas)} ct, dem Durchschnitt neuer Gasverträge vom ${GAS_NEUVERTRAG.stichtag}, und demselben Gasverbrauch steigt die Ersparnis im Beispiel von ${HZE(WPB.ersparnisJaehrlich)} auf ${HZE(wpBeispiel({ preisAlt: HEIZPREIS_ZULETZT.gas, heizkostenAktuell: (STARTKOSTEN_ALT / HEIZPREIS.gas) * HEIZPREIS_ZULETZT.gas }).ersparnisJaehrlich)} € im Jahr.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'So verbessern Sie die Wirtschaftlichkeit',
        punkte: [
          'Die Temperatur des Heizwassers senken: größere Heizkörper in einzelnen Räumen, flachere Heizkurve.',
          'Einen Wärmepumpentarif nach § 14a EnWG nutzen und jedes Jahr prüfen.',
          'Eigenen Solarstrom einplanen: Er ersetzt einen Teil des gekauften Stroms.',
          'Klima- und Einkommensbonus prüfen und den Antrag vor der nächsten Kürzung stellen.',
          'Die Anlage passend auslegen lassen: Eine zu große Wärmepumpe kostet mehr und schaltet zu oft ab.',
          'Mehrere Angebote mit gleichem Leistungsumfang vergleichen.',
          'Nach dem ersten Winter die Jahresarbeitszahl ablesen und die Einstellung nachbessern lassen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurz-Fazit',
        text: `Im Betrieb ist die Wärmepumpe bei den Durchschnittspreisen für 2026 günstiger als eine Gasheizung, auch mit einer mäßigen Jahresarbeitszahl. Bezahlt macht sie sich vor allem mit den Boni der KfW oder wenn die alte Heizung ohnehin ersetzt werden muss. Tragen Sie Ihre eigenen Zahlen ein: die letzte Jahresrechnung, den Strompreis aus einem Angebot und den Preis des Fachbetriebs. Der Rechner gibt eine Orientierung und ersetzt keine Energieberatung. Für die Förderung gilt, was die KfW am Tag Ihres Antrags veröffentlicht hat.`,
      },
    ],
    quellen: [
      { titel: 'KfW: Heizungsförderung für Privatpersonen, Zuschuss 458 (Merkblatt)', url: 'https://www.kfw.de/inlandsfoerderung/Privatpersonen/Bestehende-Immobilie/F%C3%B6rderprodukte/Heizungsf%C3%B6rderung-f%C3%BCr-Privatpersonen-Wohngeb%C3%A4ude-(458)/', hinweis: 'Fördersätze, Vertrag mit Bedingung, Frist von 36 Monaten. Merkblatt gültig ab 24.09.2026.' },
      { titel: 'Richtlinie BEG Einzelmaßnahmen vom 17.08.2026, BAnz AT 27.08.2026 B1', url: 'https://www.energiewechsel.de/KAENEF/Redaktion/DE/Standardartikel/Foerderprogramme/beg-em.html', hinweis: 'Jahresarbeitszahl mindestens 3,0 (Nr. 3.4.6), Lautstärke (Nr. 3.4.5), Kürzungen ab 01.02.2027.' },
      HEIZ_QUELLEN.ise,
      HEIZ_QUELLEN.kww,
      HEIZ_QUELLEN.monitoring,
      HEIZ_QUELLEN.bdewGas,
      HEIZ_QUELLEN.angebote,
      { titel: 'Verbraucherzentrale NRW: Marktcheck Stromtarife für Wärmepumpen (20. Februar 2026)', url: 'https://www.verbraucherzentrale.nrw/sites/default/files/2026-03/2026_02_marktcheck_warmepumpenstromtarife_vz-nrw.pdf' },
      { titel: '§ 14a EnWG: steuerbare Verbrauchseinrichtungen', url: 'https://www.gesetze-im-internet.de/enwg_2005/__14a.html' },
      HEIZ_QUELLEN.ebev,
      STROMMIX_CO2.quelle,
      HEIZ_QUELLEN.behg,
      HEIZ_QUELLEN.gmodg43,
      HEIZ_QUELLEN.energieberatung,
    ],
  },
  {
    slug: 'photovoltaik-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Photovoltaik-Rechner',
    beschreibung: 'Photovoltaik-Anlage berechnen: Ertrag, Eigenverbrauch, Einspeisevergütung und Amortisation Ihrer Solaranlage.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Photovoltaik-Rechner — Ertrag & Amortisation',
    metaDescription: 'Photovoltaik berechnen: Ertrag, Eigenverbrauch, Einspeisevergütung und Amortisation ✓ Mit/ohne Speicher ✓ CO₂-Ersparnis ✓ KI-Erklärung.',
    keywords: ['photovoltaik rechner', 'pv rechner', 'solaranlage berechnen', 'einspeisevergütung 2027', 'einspeisevergütung 2026', 'photovoltaik amortisation', 'solarrechner', 'pv ertrag berechnen', 'batteriespeicher rechner'],
    icon: '☀️',
    // W185: Annahme Jahresverbrauch 6.800 kWh ergänzt — erst damit setzt PhotovoltaikRechner.tsx 30 % an
    // (quote = 0,3 × Verbrauch ÷ Ertrag, begrenzt auf 25–40 %); beim Startwert 4.000 kWh sind es 25 %.
    beispiel: `Eine 8 kWp-Anlage auf einem Süddach (30°) erzeugt ca. 6.800 kWh pro Jahr. Bei 6.800 kWh Jahresverbrauch (30 % Eigenverbrauch; beim Startwert 4.000 kWh rechnet der Rechner mit 25 %) und ${PV_STROM} ct/kWh Strompreis (Festpreis-Neuvertrag 2026) entstehen ca. ${pvErsparnis(2040)} € Ersparnis plus rund ${pvEinspeisung(4760)} € Einspeisung (${EEG27} ct/kWh bei Inbetriebnahme ab 2027) = ca. ${SV_FMT(pvNutzen(2040, 4760), 0)} € Jahresertrag.`,
    faq: [
      {
        // W185: vorher „Ost-/West 720–800 kWh/kWp (85 %)“ und „3.200 kWh (Nord steil)“; pv-ertragsmodell.ts:
        // 850 × 0,85 = 723; Minimum Nord × flach = 8 × 850 × 0,65 × 0,87 = 3.845 (Nord sehr steil 4.022).
        frage: 'Wie viel Strom produziert eine PV-Anlage?',
        antwort: 'In Deutschland liefert eine PV-Anlage typischerweise 400–1.000 kWh pro kWp und Jahr — stark abhängig von Ausrichtung, Neigung und Verschattung. Süd-Dächer mit 25–35° Neigung erreichen das Optimum (rund 850 kWh/kWp inkl. Performance Ratio 0,85), Nord-Dächer kommen auf rund 553 kWh/kWp (65 % des Optimums), Ost-/West-Dächer auf rund 723 kWh/kWp (85 %). Eine 8-kWp-Anlage erzeugt damit zwischen rund 3.850 kWh (Nord, flach) und 6.800 kWh (Süd optimal) pro Jahr. Unser Rechner berücksichtigt Ihre konkrete Ausrichtung und Neigung über die Faktoren-Tabelle (Quelle: Mertens, „Photovoltaik", Hanser Verlag).',
      },
      {
        frage: 'Was kostet eine Photovoltaik-Anlage 2026?',
        antwort: 'Schlüsselfertige PV-Anlagen kosten 2026 ca. 1.100–1.500 € pro kWp inklusive Montage. Eine typische 8-kWp-Anlage liegt bei 8.800–12.000 €. Mit Batteriespeicher kommen 700–1.000 € pro kWh Speicherkapazität hinzu. Seit 2023 gilt 0 % Mehrwertsteuer auf PV-Anlagen bis 30 kWp.',
      },
      {
        frage: 'Wie hoch ist die Einspeisevergütung 2026 und 2027?',
        antwort: `Entscheidend ist der Tag der Inbetriebnahme. Für neue Dachanlagen unter 20 kWp, die ab dem 01.01.2027 ans Netz gehen, sind es ${EEG27} ct/kWh, 20 Jahre lang (EEG 2027). Ab 20 kWp gibt es für neue Anlagen keine feste Vergütung mehr, sondern den Marktwert oder die Direktvermarktung mit Marktprämie. Der Bundestag hat das Gesetz am 10.12.2026 beschlossen, der Bundesrat hat es am 18.12.2026 gebilligt; ausgezahlt wird erst, wenn die EU-Kommission die Förderung genehmigt hat (§ 104 EEG 2027). Für Inbetriebnahmen ab August 2027 sinkt der Satz halbjährlich. Anlagen, die zwischen dem 01.08. und dem 31.12.2026 in Betrieb gegangen sind, behalten die alten Sätze: 7,70 ct/kWh bis 10 kWp und 6,66 ct/kWh für Anteile von 10 bis 40 kWp, bei Volleinspeisung 12,22 bzw. 10,24 ct/kWh. Aktuelle Werte veröffentlicht die Bundesnetzagentur.`,
      },
      {
        frage: 'Lohnt sich ein Batteriespeicher?',
        antwort: 'Ein Batteriespeicher erhöht den Eigenverbrauch von rund 30 % auf 55–75 %. Das lohnt sich finanziell meist bei Strompreisen über 30 ct/kWh. Die Amortisationszeit des Speichers selbst liegt bei 10–15 Jahren. Faustregel für die Größe: 1 kWh Speicher pro 1.000 kWh Jahresverbrauch.',
      },
      {
        frage: 'Wann amortisiert sich eine PV-Anlage?',
        antwort: 'Ohne Speicher amortisieren sich PV-Anlagen typischerweise nach 10–14 Jahren, mit Speicher nach 12–16 Jahren. Bei einer Lebensdauer von 25–30 Jahren ergibt sich eine lange Gewinnphase. Der genaue Wert hängt von Strompreis, Eigenverbrauchsquote und Investitionskosten ab — unser Rechner zeigt Ihren individuellen Wert.',
      },
      {
        frage: 'Wie groß muss die PV-Anlage für meinen Verbrauch sein?',
        antwort: 'Als Faustregel gilt: 1 kWp PV-Leistung pro 1.000 kWh Jahresverbrauch deckt rechnerisch den Bedarf — allerdings nur übers Jahr gerechnet. Pro kWp werden ca. 5–6 m² Dachfläche benötigt. Bei einem Verbrauch von 4.000 kWh wären also 4 kWp und rund 25 m² Fläche sinnvoll.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum sich Photovoltaik vor allem über den Eigenverbrauch lohnt',
        html: `<p>Eine Photovoltaik-Anlage rechnet sich in erster Linie über den <strong>Eigenverbrauch</strong>, nicht über die Einspeisung. Jede selbst genutzte Kilowattstunde spart den vollen Haushaltsstrompreis von rund ${PV_STROM} ct, während für eingespeisten Überschuss ab 2027 nur ${EEG27} ct vergütet werden — der Eigenverbrauch ist also fast fünfmal so wertvoll. Wer Strom dann verbraucht, wenn die Sonne scheint, holt aus derselben Anlage spürbar mehr heraus.</p><p>Dieser Rechner schätzt für Ihre Anlagengröße, Ausrichtung und Dachneigung den Jahresertrag, teilt ihn in Eigenverbrauch und Einspeisung auf und ermittelt daraus die Stromkosten-Ersparnis, die Einspeisevergütung, die CO₂-Einsparung und eine grobe Amortisationsdauer. Die nutzbare Dachfläche bestimmen Sie vorab mit dem <a href="/wohnen/dachflaechen-rechner">Dachflächen-Rechner</a>, Ihren tatsächlichen Stromverbrauch mit dem <a href="/wohnen/stromkosten-rechner">Stromkosten-Rechner</a>. Alle Werte sind Planungs-Richtwerte für die erste Orientierung — die verbindliche Auslegung übernimmt ein Fachbetrieb vor Ort. So sehen Sie auf einen Blick, ob sich die Investition für Ihr Dach und Ihren Verbrauch lohnt und welche Anlagengröße sinnvoll ist.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Einspeisevergütung nach Inbetriebnahme und Anlagengröße',
        kopf: ['Inbetriebnahme und Anlagengröße', 'Überschuss (Teileinspeisung)', 'Volleinspeisung'],
        zeilen: [
          ['01.01.–31.07.2027, unter 20 kWp', `${EEG27} ct/kWh`, 'kein höherer Satz vorgesehen'],
          ['ab 01.01.2027, ab 20 kWp', 'keine feste Vergütung', 'keine feste Vergütung'],
          ['01.08.–31.12.2026, bis 10 kWp', '7,70 ct/kWh', '12,22 ct/kWh'],
          ['01.08.–31.12.2026, 10 bis 40 kWp', '6,66 ct/kWh', '10,24 ct/kWh'],
          ['01.08.–31.12.2026, 40 bis 100 kWp', '5,44 ct/kWh', '10,24 ct/kWh'],
        ],
        fussnote: 'Maßgeblich ist der Satz am Tag der Inbetriebnahme; er gilt unverändert für 20 Jahre plus das restliche Inbetriebnahme-Jahr. Ab 2027 bekommt eine Dachanlage unter 20 kWp einen einheitlichen Satz für den gesamten eingespeisten Strom, Leistungsstufen gibt es nicht mehr. Für Inbetriebnahmen ab dem 01.08.2027 sinkt der anzulegende Wert, aus dem sich die Vergütung ergibt, je Halbjahr um 1 % (§ 49 EEG 2027). Den höheren Satz für Volleinspeisung will der Gesetzgeber für neue Anlagen abschaffen. Für Anlagen bis Ende 2026 wird bei mehreren Leistungsstufen anteilig vergütet: Die ersten 10 kWp einer 15-kWp-Anlage erhalten 7,70 ct, die restlichen 5 kWp 6,66 ct. „Überschuss" meint Teileinspeisung mit Eigenverbrauch — der Normalfall am Eigenheim. Die aktuellen Werte veröffentlicht die Bundesnetzagentur.',
      },
      {
        typ: 'beispielrechnung',
        titel: '8-kWp-Anlage auf einem Süddach (30°)',
        schritte: [
          { label: 'Jahresertrag', formel: '8 kWp × 850 kWh × 1,00 × 1,00', ergebnis: '6.800 kWh' },
          // W185: Verbrauchsannahme 6.800 kWh im Label ergänzt (vorher nur „30 %“, Rechner-Start 4.000 kWh → 25 %).
          { label: 'Eigenverbrauch (30 % bei 6.800 kWh Jahresverbrauch)', formel: '6.800 kWh × 0,30', ergebnis: '2.040 kWh' },
          { label: 'Stromkosten-Ersparnis', formel: `2.040 kWh × ${PV_STROM} ct`, ergebnis: `${pvErsparnis(2040)} €` },
          { label: 'Einspeisung (70 %)', formel: `4.760 kWh × ${EEG27} ct`, ergebnis: `${pvEinspeisung(4760)} €` },
          { label: 'Jahres-Nutzen gesamt', formel: `${pvErsparnis(2040)} € + ${pvEinspeisung(4760)} €`, ergebnis: `${SV_FMT(pvNutzen(2040, 4760), 0)} €` },
          { label: 'CO₂-Einsparung', formel: `6.800 kWh × ${SM_KG} kg`, ergebnis: `≈ ${HZ1(6.8 * STROMMIX_CO2.kgJeKwh)} t` },
        ],
        fazit: `Die 8-kWp-Anlage liefert auf einem optimal ausgerichteten Süddach rund 6.800 kWh im Jahr. Verbraucht der Haushalt ebenfalls rund 6.800 kWh im Jahr (etwa mit Wärmepumpe oder E-Auto), setzt der Rechner ohne Speicher eine Eigenverbrauchsquote von 30 % an: Der Haushalt nutzt 2.040 kWh selbst und spart so ${pvErsparnis(2040)} € Stromkosten. Die übrigen 4.760 kWh fließen ins Netz und bringen bei Inbetriebnahme ab 2027 ${pvEinspeisung(4760)} € Einspeisevergütung — zusammen rund ${SV_FMT(pvNutzen(2040, 4760), 0)} € Nutzen pro Jahr. Beim Startwert des Rechners von 4.000 kWh Verbrauch sind es 25 %: 1.700 kWh × ${PV_STROM} ct = ${pvErsparnis(1700)} € Ersparnis plus 5.100 kWh × ${EEG27} ct = ${pvEinspeisung(5100)} € Einspeisung, zusammen rund ${SV_FMT(pvNutzen(1700, 5100), 0)} €. Deutlich sichtbar: Der kleinere, selbst genutzte Anteil bringt mehr Geld als die größere eingespeiste Menge. Ein Batteriespeicher oder eine Wärmepumpe würde die Eigenverbrauchsquote anheben und den Jahres-Nutzen weiter steigern.`,
      },
      {
        typ: 'tabelle',
        titel: 'Jahresertrag je Ausrichtung (8 kWp, optimale Neigung)',
        kopf: ['Ausrichtung', 'Faktor', 'Ertrag pro kWp', '8-kWp-Anlage'],
        zeilen: [
          ['Süd', '100 %', '850 kWh', '6.800 kWh'],
          ['Süd-Ost / Süd-West', '95 %', '808 kWh', '6.460 kWh'],
          ['Ost / West', '85 %', '723 kWh', '5.780 kWh'],
          ['Nord-Ost / Nord-West', '72 %', '612 kWh', '4.896 kWh'],
          ['Nord', '65 %', '553 kWh', '4.420 kWh'],
        ],
        fussnote: 'Grundlage ist ein Süd-Optimum von 850 kWh je kWp und Jahr (inklusive Performance Ratio 0,85 für Modul-, Wechselrichter- und Leitungsverluste). Ausrichtung und Dachneigung verändern diesen Wert über Faktoren: Ein Nord-Dach liefert nur rund 65 % eines Süd-Dachs. Zusätzlich wirkt die Neigung — flach (0–15°) 87 %, optimal (25–35°) 100 %, sehr steil (45°+) 91 %. Beide Faktoren werden multipliziert. Ost-West-Dächer erreichen einen geringeren Spitzenertrag, verteilen den Strom aber gleichmäßiger über den Tag und passen damit oft besser zum Verbrauch. Standort (Süddeutschland über Norddeutschland) und Verschattung sind in der Tabelle nicht berücksichtigt — ein verschatteter Süd-Giebel kann schlechter abschneiden als ein freies Ost-Dach. Eine Aufteilung der Module auf zwei Dachseiten ist oft sinnvoller, als alles auf eine schlechtere Fläche zu zwingen. Datengrundlage: Konrad Mertens, „Photovoltaik".',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Eigenverbrauch schlägt Einspeisung',
        text: `Der größte Hebel für die Wirtschaftlichkeit ist die Eigenverbrauchsquote. Eine selbst genutzte Kilowattstunde spart rund ${PV_STROM} ct Haushaltsstrom, eine eingespeiste bringt ab 2027 nur ${EEG27} ct — der Eigenverbrauch ist fast fünfmal so wertvoll. Ohne Speicher liegt die Quote meist bei 25–35 %, mit einem 5–10-kWh-Batteriespeicher steigt sie auf 55–75 %, in Kombination mit Wärmepumpe oder E-Auto auf bis zu 85 %. Die Quote lässt sich auch ohne Speicher heben: Wasch- und Spülmaschine sowie Trockner tagsüber laufen lassen, das E-Auto mit Sonnenüberschuss laden und die Warmwasserbereitung in die Mittagsstunden legen. Ob sich ein Speicher rechnet, hängt vom Strompreis und Ihrem Abendverbrauch ab — als Faustregel lohnt er sich ab etwa 30 ct/kWh. Wichtig ist nicht eine möglichst große, sondern eine zum Verbrauch passende Anlage: Strom, der nur für ${EEG27} ct ins Netz geht, bringt wenig zusätzlichen Nutzen.`,
      },
      {
        typ: 'vergleich',
        titel: 'Teileinspeisung oder Volleinspeisung?',
        spalteA: 'Teileinspeisung',
        spalteB: 'Volleinspeisung',
        zeilen: [
          { kriterium: 'Prinzip', a: 'Eigenverbrauch zuerst, nur Überschuss ins Netz', b: 'der gesamte Strom wird eingespeist' },
          { kriterium: 'Inbetriebnahme ab 2027, unter 20 kWp', a: `${EEG27} ct/kWh`, b: 'kein höherer Satz vorgesehen' },
          { kriterium: 'Inbetriebnahme August bis Dezember 2026, bis 10 kWp', a: '7,70 ct/kWh', b: '12,22 ct/kWh' },
          { kriterium: 'Wirtschaftlichkeit', a: 'meist höher durch ~33 ct Ersparnis je kWh', b: 'rechnet sich mit dem Satz ab 2027 kaum noch' },
          { kriterium: 'Typischer Fall', a: 'Eigenheim mit Tagesverbrauch', b: 'Zweitdach, reine Investitionsanlage' },
          { kriterium: 'Festlegung', a: 'flexibel, der Standardfall', b: 'vorab dem Netzbetreiber zu melden' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Amortisations-Szenarien (8 kWp, grobe Richtwerte)',
        kopf: ['Szenario', 'Investition', 'Jahres-Nutzen', 'Amortisation'],
        zeilen: [
          // Sätze des EEG 2027 (Inbetriebnahme ab 2027); Amortisation wie im Rechner: Investition ÷ (Nutzen − 1,5 % Wartung).
          // Speicher: 0,6 + 8 × 0,015 = 72 %, gedeckelt auf 70 % Autarkie bei 6.800 kWh Verbrauch → 4.760 kWh selbst genutzt.
          ['Ohne Speicher (30 % Eigenverbrauch)', '~10.000 €', `~${auf10(pvNutzen(2040, 4760))} €`, `~${pvJahre(10000, pvNutzen(2040, 4760))} Jahre`],
          ['Mit 8-kWh-Speicher (70 % Eigenverbrauch)', '~16.000 €', `~${auf10(pvNutzen(4760, 2040))} €`, `~${pvJahre(16000, pvNutzen(4760, 2040))} Jahre`],
          ['Volleinspeisung', '~9.500 €', `~${auf10(pvNutzen(0, 6800))} €`, `~${pvJahre(9500, pvNutzen(0, 6800))} Jahre`],
        ],
        fussnote: 'Schlüsselfertige Anlagen kosten 2026 rund 1.100–1.500 € je kWp inklusive Montage; ein Batteriespeicher schlägt mit 700–1.000 € je kWh zu Buche. Seit 2023 entfällt auf Kauf und Installation bis 30 kWp die Mehrwertsteuer (0 % USt), die genannten Preise sind also Nettopreise. Die Szenarien sind grobe Richtwerte für 6.800 kWh Jahresverbrauch und Inbetriebnahme ab 2027; von dem Nutzen gehen jährlich 1,5 % der Investition für Wartung ab. Der Speicher erhöht den Eigenverbrauch und damit den Jahres-Nutzen. Bei kleinerem Stromverbrauch verlängert er wegen der Zusatzkosten die Amortisation. Bei einer Lebensdauer von 25–30 Jahren bleibt nach der Amortisation eine lange Gewinnphase. Die Amortisation verkürzt sich, wenn die Strompreise steigen, und verlängert sich bei sinkenden Preisen oder geringer Eigenverbrauchsquote. Die tatsächlichen Werte hängen von Strompreis, Eigenverbrauchsquote, Förderung und Angebotspreis ab — holen Sie für eine belastbare Rechnung mindestens zwei Angebote ein.',
      },
      {
        typ: 'text',
        titel: 'Batteriespeicher, Wärmepumpe und CO₂-Bilanz',
        html: `<p>Ein <strong>Batteriespeicher</strong> verschiebt überschüssigen Solarstrom vom Mittag in den Abend und hebt die Eigenverbrauchsquote von rund 30 % auf 55–75 %. Als Faustregel für die Größe gilt etwa 1 kWh Speicher je 1.000 kWh Jahresverbrauch — ein typischer Haushalt liegt damit bei 5–10 kWh. Der Speicher selbst amortisiert sich langsamer als die reine Anlage, weil seine Zusatzkosten dem zusätzlichen Eigenverbrauch gegenüberstehen; wirtschaftlich wird er vor allem bei hohem Abendverbrauch und Strompreisen über 30 ct/kWh.</p><p>Noch wirkungsvoller ist die Kombination mit einer <strong>Wärmepumpe</strong>: Sie nimmt den Solarstrom tagsüber für Heizung und Warmwasser auf und treibt die Eigenverbrauchsquote auf 60–75 %. Auch ökologisch zahlt sich die Anlage aus — jede Kilowattstunde Solarstrom spart ${HZE(STROMMIX_CO2.kgJeKwh * 1000)} g CO₂ gegenüber dem deutschen Strommix (Umweltbundesamt, ${STROMMIX_CO2.jahr}). Eine 8-kWp-Anlage vermeidet so etwa ${HZ1(6.8 * STROMMIX_CO2.kgJeKwh)} Tonnen CO₂ pro Jahr. Wird der Strommix sauberer, schrumpft dieser Vorteil mit der Zeit.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Rechtslage: Was das EEG 2027 ändert',
        text: `Das EEG 2027 ist beschlossen (Bundestag 10.12.2026, Bundesrat 18.12.2026) und gilt für Anlagen, die ab dem 01.01.2027 in Betrieb gehen. Neue Dachanlagen unter 20 kWp behalten damit eine feste Einspeisevergütung: ${EEG27} ct/kWh bei Inbetriebnahme 2027 und 2028, 6,5 ct 2029 und 6,0 ct 2030, jeweils vor der halbjährlichen Absenkung. Offen ist noch die Genehmigung der EU-Kommission; vorher darf die Förderung nach § 104 EEG 2027 nicht angewendet werden (Stand 22.12.2026). Neu ist auch die Einspeisegrenze: Neue Dachanlagen unter 20 kWp dürfen höchstens 50 % ihrer Leistung einspeisen, bis ein intelligentes Messsystem (Smart Meter) mit Steuerbox eingebaut und getestet ist; von 20 bis unter 100 kWp gelten die 50 % dauerhaft. In Phasen negativer Börsen-Strompreise entfällt die Vergütung, sobald ein intelligentes Messsystem eingebaut ist; als Ausgleich verlängert sich der 20-jährige Vergütungszeitraum. Für Anlagen, die bis Ende 2026 in Betrieb gegangen sind, gilt das bisherige Recht weiter. Diese Einordnung ersetzt keine Rechtsberatung — maßgeblich ist der jeweils geltende Gesetzesstand.`,
      },
      {
        typ: 'text',
        titel: 'Steuer, Anmeldung und Pflichten',
        html: `<p>Einnahmen aus PV-Anlagen bis 30 kWp auf Wohngebäuden sind seit 2023 von der <strong>Einkommensteuer befreit</strong> — Einspeisevergütung und der geldwerte Vorteil des Eigenverbrauchs müssen nicht mehr in der Steuererklärung angegeben werden. Auf Kauf und Installation fällt zudem keine Mehrwertsteuer an (0 % USt bis 30 kWp). Damit entfällt für die meisten Eigenheim-Anlagen der frühere steuerliche Aufwand fast vollständig.</p><p>Pflicht bleibt die Registrierung im <strong>Marktstammdatenregister</strong> der Bundesnetzagentur innerhalb eines Monats nach Inbetriebnahme — ohne sie wird keine Vergütung gezahlt. Außerdem ist die Anlage beim Netzbetreiber anzumelden. Wer über einen kleinen Einstieg nachdenkt, prüft mit dem <a href="/wohnen/balkon-solar-rechner">Balkonkraftwerk-Rechner</a> die steckerfertige Variante; die Kombination mit der Heizung rechnet der <a href="/wohnen/waermepumpen-rechner">Wärmepumpen-Rechner</a> durch.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor der Anschaffung einer PV-Anlage',
        punkte: [
          'Dachfläche, Ausrichtung und Neigung prüfen — Süd bis Ost-West eignet sich gut; Verschattung durch Bäume oder Nachbargebäude möglichst vermeiden.',
          'Den eigenen Jahres-Stromverbrauch ermitteln und die Anlagengröße daran ausrichten (Faustregel: 1 kWp je 1.000 kWh).',
          'Den Eigenverbrauch maximieren — große Verbraucher in die Sonnenstunden legen, E-Auto und Warmwasser einbinden.',
          'Einen Batteriespeicher nur abwägen, wenn abends viel Strom gebraucht wird und der Strompreis über 30 ct/kWh liegt.',
          'Die Statik des Dachs und den Zustand der Eindeckung prüfen lassen — bei anstehender Sanierung beides zusammen erledigen.',
          'Mindestens zwei bis drei Angebote von Fachbetrieben einholen und auf Leistungen, Komponenten und Garantie achten.',
          'Den Inbetriebnahme-Zeitpunkt im Blick behalten — der dann geltende Vergütungssatz gilt anschließend 20 Jahre fest.',
          'Die Anmeldung im Marktstammdatenregister und beim Netzbetreiber fest einplanen.',
          'Auf das intelligente Messsystem mit Steuerbox achten: Erst danach entfällt bei neuen Anlagen unter 20 kWp die Einspeisegrenze von 50 %.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Schätzung für die Planung, keine Fachplanung',
        text: 'Dieser Rechner liefert eine unverbindliche Orientierung. Erträge und Strompreise haben den Stand 2026, die Vergütung für neue Anlagen folgt dem EEG 2027: Die Sätze ändern sich halbjährlich, der Strompreis ist regional und vertragsabhängig, und der tatsächliche Ertrag hängt von Standort, Verschattung, Modul- und Wechselrichterqualität sowie vom Wetter ab. Die ausgewiesene Amortisation ist eine grobe Modellrechnung und keine Renditezusage. Ob und wie schnell sich eine Anlage rechnet, bleibt immer eine individuelle Frage. Für die konkrete Auslegung, die Statik- und Verschattungsanalyse sowie ein verbindliches Angebot ziehen Sie mindestens zwei Fachbetriebe hinzu; herstellerneutrale Informationen bieten die Bundesnetzagentur und die Verbraucherzentralen. Die rechtlichen Hinweise geben den Stand 2026 wieder und ersetzen keine Steuer- oder Rechtsberatung. Prüfen Sie vor einer Entscheidung den aktuellen Vergütungssatz; die nächste Absenkung ist zum 01.08.2027 vorgesehen.',
      },
    ],
    quellen: [
      { titel: 'Bundesnetzagentur — EEG-Fördersätze (Stand 08/2026)', hinweis: 'Einspeisevergütung bis 10 kWp 7,70 ct/kWh (Teil) / 12,22 ct (Voll), gültig für Inbetriebnahme 01.08.–31.12.2026; 20 Jahre fest ab Inbetriebnahme.' },
      { titel: 'EEG 2027, Gesetzesbeschluss (BR-Drs. 735/26)', url: 'https://dserver.bundestag.de/brd/2026/0735-26.pdf', hinweis: `Unter 20 kW: anzulegender Wert 8 ct (§ 48 Abs. 2) minus 1 ct (§ 53 Abs. 2) = ${EEG27} ct/kWh; 50-%-Grenze (§ 9 Abs. 2); Absenkung ab 01.08.2027 (§ 49); Genehmigungsvorbehalt (§ 104).` },
      { titel: `BDEW-Strompreisanalyse ${BDEW_STAND}, Verivox ${VERIVOX_STAND}`, hinweis: `Festpreis-Neuvertrag rund 33 ct/kWh (Verivox; Eigenverbrauchs-Ersparnis); Durchschnitt ${BDEW_GENAU} ct/kWh (BDEW).` },
      { titel: 'PV-Ertragsmodell (Mertens „Photovoltaik" / energie-experten, Stand 04/2026)', hinweis: 'Basisertrag 850 kWh/kWp/Jahr (Süd/optimal); Ertrag = kWp × 850 × Ausrichtungs- × Neigungsfaktor.' },
      { titel: '§ 3 Nr. 72 EStG, § 12 Abs. 3 UStG, Marktstammdatenregisterverordnung', hinweis: 'Einkommensteuerfreiheit und 0 % Umsatzsteuer bis 30 kWp; Registrierung innerhalb eines Monats nach Inbetriebnahme.' },
      STROMMIX_CO2.quelle,
    ],
  },
  {
    slug: 'dachflaechen-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Dachflächen-Rechner',
    beschreibung: 'Dachfläche berechnen: Satteldach, Pultdach, Walmdach oder Flachdach — mit Material- und PV-Potenzial.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Dachflächen-Rechner — Fläche in m² berechnen',
    metaDescription: 'Dachfläche berechnen für Sattel-, Pult-, Walm- und Flachdach ✓ Mit Dachneigung ✓ Ziegelbedarf ✓ PV-Potenzial ✓ Mit KI-Erklärung.',
    keywords: ['dachfläche berechnen', 'dachflächen rechner', 'dachneigung', 'satteldach fläche', 'pultdach berechnen', 'walmdach fläche', 'dachziegel berechnen', 'sparrenlänge'],
    icon: '🏠',
    beispiel: 'Haus 10 × 8 m mit Satteldach bei 35° Neigung: Sparrenlänge = 4 m ÷ cos(35°) ≈ 4,88 m → Fläche = 2 × 10 × 4,88 = 97,7 m².',
    faq: [
      {
        frage: 'Wie berechne ich die Fläche eines Satteldachs?',
        antwort: 'Die Dachfläche eines Satteldachs berechnen Sie mit: 2 × Länge × (Breite / 2) / cos(Neigung). Die Division durch den Kosinus der Neigung berücksichtigt, dass die Sparrenlänge länger ist als die halbe Hausbreite. Beispiel: Haus 10 × 8 m, 35° Neigung → Sparrenlänge 4,88 m → Gesamtfläche 97,7 m². Unser Rechner macht das automatisch.',
      },
      {
        frage: 'Welche Dachneigung ist üblich?',
        antwort: 'Satteldächer haben typischerweise 30–45°, Pultdächer 5–25°, Walmdächer 22–45°, Flachdächer weniger als 10° (meist 2–5° zur Entwässerung). Die optimale Neigung für eine PV-Anlage liegt in Deutschland bei rund 30–35° Süd. Bei der Wahl spielen auch Eindeckung (Mindestneigung der Ziegel) und Statik eine Rolle.',
      },
      {
        frage: 'Wie viele Dachziegel brauche ich pro m²?',
        antwort: 'Je nach Modell: 10–15 Ziegel/m². Doppel-S-Pfannen liegen bei 10,5/m², Frankfurter Pfannen bei 10,2/m², Biberschwanzziegel bei 34/m² (wegen kleinerem Format). Plus 5 % Verschnitt. Fragen Sie den Baustoffhandel nach dem exakten Verlegewert für Ihr gewähltes Modell — Hersteller geben diesen an.',
      },
      {
        // W185: vorher „→ ~12 kWp“; DachflaechenRechner.tsx: 70 m² ÷ 5,5 m²/kWp = 12,7 kWp (Anzeige „12,7 kWp“).
        frage: 'Wie groß kann meine PV-Anlage auf diesem Dach werden?',
        antwort: 'Faustregel: Pro kWp benötigen Sie rund 5–5,5 m² Modulfläche. Bei Schrägdächern sind etwa 70 % der Fläche nutzbar (Abstände zu Rand, Kamin, Dachfenstern). Bei 100 m² Dachfläche ergibt das ca. 70 m² nutzbar → rund 12,7 kWp Anlagengröße (bei 5,5 m² je kWp, so rechnet auch der Rechner). Der spezifische Jahresertrag beträgt in Deutschland bei optimaler Süd-Ausrichtung rund 850 kWh pro kWp (inkl. Performance Ratio 0,85 nach VDI 6002). Unser Rechner zeigt das PV-Potenzial automatisch — mit dem vollständigen Faktor-Modell für Ihre Ausrichtung und Neigung arbeitet der Photovoltaik-Rechner.',
      },
      {
        frage: 'Was ist der Dachüberstand und warum wichtig?',
        antwort: 'Der Dachüberstand ist der Bereich, der über die Fassade hinausragt. Er schützt vor Schlagregen, senkt die sommerliche Aufheizung und verlängert die Lebensdauer der Fassade. Typische Werte: 30 cm bei modernen Neubauten, 50–80 cm in Bergregionen oder bei traditionellen Häusern. Der Überstand vergrößert auch die zu deckende Dachfläche und muss bei der Materialberechnung berücksichtigt werden.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum die Dachfläche größer ist als die Grundfläche',
        html: `<p>Die Dachfläche ist die Grundlage fast jeder Dacharbeit — Eindeckung, Dämmung, Unterspannbahn, PV-Anlage und Regenrinne werden alle danach kalkuliert. Entscheidend ist: Durch die <strong>Neigung</strong> ist die geneigte Dachfläche immer größer als der Grundriss des Hauses. Ein 80-m²-Grundriss wird bei 35° Dachneigung schon zu rund 98 m² Dachfläche. Wer mit der reinen Grundfläche rechnet, bestellt deshalb systematisch zu wenig Material.</p><p>Dieser Rechner ermittelt die Dachfläche für die vier gängigen Formen — Sattel, Pult, Walm und Flach — und leitet daraus Ziegel-, Dachlatten- und Unterspannbahn-Bedarf sowie ein grobes PV-Potenzial ab. Grundlage ist reine <strong>Trigonometrie</strong>: die Grundmaße geteilt durch den Kosinus der Neigung. Für das saubere Aufmaß unregelmäßiger Grundrisse hilft der <a href="/mathe/flaechenrechner">Flächenrechner</a>; den Bedarf für andere Bauflächen ermittelt analog der <a href="/wohnen/fliesenbedarf-rechner">Fliesenbedarf-Rechner</a>. Die Ergebnisse sind Planungs-Richtwerte — das verbindliche Aufmaß macht der Dachdecker. Schon für die erste Kostenschätzung und die Anfrage beim Baustoffhandel ist die richtige Dachfläche aber unverzichtbar, denn jeder Posten von der Eindeckung bis zur Dämmung hängt direkt an dieser Zahl.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Satteldach 10 × 8 m bei 35° Neigung',
        schritte: [
          { label: 'Grundmaße (ohne Überstand)', formel: 'Länge × Breite', ergebnis: '10 × 8 m' },
          { label: 'Halbe Hausbreite', formel: '8 ÷ 2', ergebnis: '4 m' },
          { label: 'Sparrenlänge', formel: '4 ÷ cos(35°)', ergebnis: '≈ 4,88 m' },
          { label: 'Dachfläche', formel: '2 × 10 × 4,88', ergebnis: '97,7 m²' },
          { label: 'Dachziegel (12/m² + 5 %)', formel: '⌈97,7 × 12 × 1,05⌉', ergebnis: '1.232 Stück' },
          { label: 'Dachlatten', formel: '97,7 × 3,3 lfm', ergebnis: '≈ 322 lfm' },
        ],
        fazit: 'Beim Satteldach besteht das Dach aus zwei geneigten Rechtecken. Die Sparrenlänge — von der Traufe bis zum First — ist länger als die halbe Hausbreite: 4 m geteilt durch den Kosinus von 35° ergeben rund 4,88 m. Zwei Flächen von je 10 m Länge ergeben so 97,7 m² — gegenüber 80 m² Grundfläche sind das 22 % mehr. Daraus folgen rund 1.232 Dachziegel (12 Stück pro m² plus 5 % Verschnitt) und etwa 322 laufende Meter Dachlatten. Das Beispiel rechnet ohne Dachüberstand; der voreingestellte Überstand von 0,5 m vergrößert Länge und Breite vorab und erhöht die Fläche.',
      },
      {
        typ: 'tabelle',
        titel: 'Formeln je Dachform',
        kopf: ['Dachform', 'Flächenformel', 'Typische Neigung'],
        zeilen: [
          ['Satteldach', '2 × Länge × (Breite/2) ÷ cos α', '35–45°'],
          ['Pultdach', 'Länge × Breite ÷ cos α', '11–25°'],
          ['Walmdach', 'Grundfläche ÷ cos α', '30–45°'],
          ['Flachdach', 'Länge × Breite', '2–5°'],
        ],
        fussnote: 'Allen geneigten Formen liegt derselbe Kern zugrunde: Die ebene Grundfläche wird durch den Kosinus der Neigung geteilt, weil die Schräge länger ist als ihre waagerechte Projektion. Beim Walmdach mit überall gleicher Neigung gilt das mathematisch exakt für die gesamte Grundfläche — unabhängig von der Neigungsrichtung jeder einzelnen Teilfläche. Das Flachdach ist der Sonderfall: Bei sehr geringer Neigung entspricht die Dachfläche praktisch der Grundfläche. Bei Walmdächern mit unterschiedlichen Neigungen, Krüppelwalmen oder Gauben wird die Rechnung komplexer und gehört in fachliche Hände. Das Pultdach ist mit nur einer Fläche am einfachsten zu rechnen und bietet zugleich eine große, einheitlich ausgerichtete Fläche, was es für PV-Anlagen besonders attraktiv macht.',
      },
      {
        typ: 'checkliste',
        titel: 'Aufmaß Schritt für Schritt',
        punkte: [
          'Länge und Breite des Gebäudes am Grundriss oder vor Ort messen.',
          'Den Dachüberstand bestimmen und beidseitig zu Länge und Breite addieren.',
          'Die Dachneigung ermitteln — aus dem Bauplan oder mit einer Neigungs-App am Sparren.',
          'Die passende Dachform wählen: Sattel, Pult, Walm oder Flach.',
          'Mit der Formel die Dachfläche berechnen oder den Rechner nutzen.',
          'Flächen von Gauben, Dachfenstern und Kaminen separat erfassen und abziehen.',
          'Bei mehreren Dachteilen jede Fläche einzeln berechnen und addieren.',
          'Das Ergebnis grob gegen den Faktor 1/cos(Neigung) auf Plausibilität prüfen.',
          'Bei Unsicherheit über die Neigung lieber etwas großzügiger schätzen und Reserve einplanen.',
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Von der Grundfläche zur Dachfläche',
        kopf: ['Neigung', 'Faktor (1 ÷ cos α)', 'Mehrfläche'],
        zeilen: [
          ['22°', '1,08', '+8 %'],
          ['30°', '1,15', '+15 %'],
          ['35°', '1,22', '+22 %'],
          ['45°', '1,41', '+41 %'],
          ['60°', '2,00', '+100 %'],
        ],
        fussnote: 'Der Faktor zeigt, um wie viel die geneigte Dachfläche größer ist als die darunterliegende Grundfläche. Er steigt mit der Neigung überproportional: Bis etwa 30° bleibt der Aufschlag mit 15 % moderat, bei 45° sind es schon 41 %, und bei 60° verdoppelt sich die Fläche. Für die Materialkalkulation zählt immer die tatsächliche Dachfläche, nie der Grundriss. Wer ein steileres Dach plant, sollte den deutlich höheren Materialbedarf von Anfang an einkalkulieren — er schlägt sich direkt in Ziegel-, Latten- und Dämmungskosten nieder. Umgekehrt heißt ein flaches Dach nicht automatisch wenig Material: Dort entfällt zwar der Neigungsaufschlag, dafür sind oft aufwändigere Abdichtungen statt einfacher Ziegel nötig.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Mindestneigung je Eindeckung',
        text: 'Nicht jede Eindeckung passt zu jeder Neigung. Die Regeldachneigung gibt an, ab welchem Winkel eine Deckung ohne zusätzliche Maßnahmen regensicher ist: Betondachsteine ab etwa 22°, Tonziegel und Schiefer ab rund 25°, Biberschwanzziegel ab 30°. Flachere Dächer unter 5° brauchen eine vollflächige Abdichtung aus Bitumen- oder Kunststoffbahnen (EPDM) statt einer Ziegeldeckung. Wird die Regeldachneigung der gewählten Ziegel unterschritten, ist das nicht automatisch unmöglich — es verlangt aber zusätzliche Sicherheit, etwa ein wasserdichtes Unterdach. Umgekehrt gilt: Sehr steile Dächer brauchen oft Sturmklammern, damit die Ziegel bei Wind sicher liegen, und in schneereichen Regionen sind zusätzlich Schneefanggitter sinnvoll. Die konkrete Mindestneigung und die nötige Unterdachklasse legen die Fachregeln des Dachdeckerhandwerks (ZVDH) und das Datenblatt des Ziegelmodells fest. Wer ohnehin saniert, sollte die Eindeckung daher früh zur Dachneigung passend auswählen, statt umgekehrt — das spart aufwändige Sonderlösungen am Unterdach.',
      },
      {
        typ: 'tabelle',
        titel: 'Ziegelbedarf je Dachsteintyp',
        kopf: ['Ziegeltyp', 'Stück pro m²', 'Hinweis'],
        zeilen: [
          ['Großformat / Doppel-S', '8–10', 'wenige große Ziegel, schnell verlegt'],
          ['Betondachstein / Frankfurter Pfanne', '10–11', 'günstiger Standard'],
          ['Tonziegel', '12–18', 'je nach Modell'],
          ['Biberschwanz', '18–36', 'kleinteilig, oft Doppeldeckung'],
          ['Schiefer', '20–60', 'aufwändig, handwerklich anspruchsvoll'],
        ],
        fussnote: 'Der Stückbedarf pro Quadratmeter hängt stark vom Format ab — von wenigen großen Pfannen bis zu Dutzenden kleiner Biberschwänze. Der Rechner kalkuliert mit einem Mittelwert von 12 Ziegeln pro Quadratmeter; das passt gut zu gängigen Tonziegeln, weicht bei Großformat oder Biberschwanz aber deutlich ab. Maßgeblich ist immer der Verlegewert des konkret gewählten Modells, den der Hersteller im Datenblatt angibt. Dazu kommen 5 bis 10 % Verschnitt, bei komplizierten Dachformen mit vielen Graten und Kehlen oder bei Schiefer eher 15 %. Eine kleine Reserve aus derselben Charge hilft bei späteren Reparaturen, weil spätere Nachbestellungen oft farblich leicht abweichen. Schwerere Eindeckungen wie Schiefer oder Doppeldeckungen wirken sich zudem auf die nötige Dachstatik aus.',
      },
      {
        typ: 'checkliste',
        titel: 'Materialbedarf ermitteln',
        punkte: [
          'Dachziegel: Dachfläche × Stück pro m² (modellabhängig) × Verschnittfaktor, aufgerundet.',
          'Dachlatten: rund 3 bis 3,3 laufende Meter je Quadratmeter Dachfläche einplanen.',
          'Unterspannbahn: Dachfläche plus etwa 15 % für Überlappungen an den Rändern.',
          'Firstziegel: etwa drei Stück je laufendem Meter First.',
          'Sonderziegel für Grat, Ortgang und Pultabschluss gesondert nach laufendem Meter zählen.',
          'Konterlatten, Nägel, Sturmklammern und Dichtbänder als Kleinmaterial nicht vergessen.',
          'Bei Dämmung und PV den zusätzlichen Bedarf separat über die Dachfläche rechnen.',
          'Eine kleine Ziegel-Reserve aus derselben Charge für spätere Reparaturen zurücklegen.',
          'Den Bedarf an Dachrinne und Fallrohren über die Trauflänge und nicht über die Fläche bestimmen.',
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Satteldach gegen Walmdach',
        spalteA: 'Satteldach',
        spalteB: 'Walmdach',
        zeilen: [
          { kriterium: 'Flächen', a: 'zwei geneigte Flächen, zwei Giebel', b: 'vier geneigte Flächen, keine Giebel' },
          { kriterium: 'Materialaufwand', a: 'geringer, einfache rechteckige Flächen', b: 'höher, mehr Grate, Kehlen und Verschnitt' },
          { kriterium: 'Windstabilität', a: 'gut', b: 'sehr gut, rundum geneigt' },
          { kriterium: 'Wohnraum unterm Dach', a: 'viel, mit großen senkrechten Giebelwänden', b: 'weniger durch die vier abgeschrägten Seiten' },
          { kriterium: 'Solar-Eignung', a: 'gut auf der durchgehenden Südseite', b: 'kleinere, mehrfach ausgerichtete Einzelflächen' },
          { kriterium: 'Optik / Kosten', a: 'schlicht und günstig', b: 'repräsentativ, aber teurer' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor der Dachsanierung',
        punkte: [
          'Das finale Aufmaß durch einen Dachdecker bestätigen lassen — der Rechner liefert nur die Vorplanung.',
          'Verschnitt und eine Reserve aus gleicher Charge fest einkalkulieren.',
          'Die GEG-Pflicht zur Dachdämmung prüfen: Sie greift bei Sanierung von mehr als 10 % der Dachfläche.',
          'Die Statik prüfen, wenn ein schwererer Belag oder eine PV-Anlage aufs Dach kommt.',
          'Die Mindestneigung der gewünschten Eindeckung mit der vorhandenen Dachneigung abgleichen.',
          'Gerüst, Entsorgung des Altmaterials und Wetterfenster rechtzeitig einplanen.',
          'Eine ohnehin geplante PV-Anlage gleich mit der Eindeckung montieren, um Gerüstkosten zu sparen.',
          'Mehrere Angebote einholen und auf enthaltene Leistungen, Entsorgung und Garantie achten.',
        ],
      },
      {
        typ: 'text',
        titel: 'Wie viel Solarstrom das Dach liefern kann',
        // W185: vorher „rund 5 bis 7 m² Modulfläche“; FAQ nennt 5–5,5 m², das Bauteil rechnet fest mit 5,5 m² je kWp.
        html: `<p>Aus der Dachfläche lässt sich grob abschätzen, wie groß eine <strong>PV-Anlage</strong> werden kann. Als Faustregel braucht ein Kilowatt-Peak rund 5 bis 5,5 m² Modulfläche; dieser Rechner setzt 5,5 m² an. Nutzbar ist allerdings nicht das ganze Dach: Bei Schrägdächern rechnet man mit etwa 70 % der Fläche, bei Flachdächern wegen der Aufständerung und der Verschattungsabstände nur mit rund 50 %. Hinzu kommen Mindestabstände zu Rand, First, Kamin und Dachfenstern.</p><p>Ein optimal nach Süden ausgerichtetes Dach mit 30 bis 35° Neigung liefert in Deutschland rund 850 kWh pro kWp und Jahr. Der Wert dieses Rechners ist aber bewusst nur eine <strong>grobe Potenzial-Schätzung</strong> — die genaue Auslegung mit Ausrichtung, Neigung und Verschattung übernimmt der <a href="/wohnen/photovoltaik-rechner">Photovoltaik-Rechner</a> mit dem vollständigen Faktor-Modell. Wer ohnehin das Dach saniert, sollte die PV-Frage gleich mitdenken: Module und neue Eindeckung in einem Zug zu montieren, spart Gerüst und Arbeitszeit. Ob sich die Anlage am Ende lohnt, hängt von Eigenverbrauch, Speicher und Einspeisevergütung ab — Faktoren, die der spezialisierte Rechner berücksichtigt.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Schätzung für die Planung, kein Ersatz fürs Aufmaß',
        text: 'Diese Berechnung gilt für regelmäßige Dachformen mit gleichmäßiger Neigung und ist eine Schätzung für die Vorplanung. Gauben, Erker, Kehlen, Grate, Krüppelwalme und unterschiedliche Neigungen müssen gesondert erfasst werden — dafür ist das Aufmaß durch einen Dachdecker maßgeblich. Der Ziegelbedarf hängt vom konkreten Modell ab; verbindlich ist der Verlegewert laut Hersteller-Datenblatt, nicht der hier verwendete Mittelwert von 12 Stück pro Quadratmeter. Das ausgewiesene PV-Potenzial ist nur eine grobe Orientierung und ersetzt keine Fachplanung der Solaranlage. Statik, Mindestneigung, Unterdachklasse und die GEG-Dämmpflicht sind projektabhängig fachlich zu prüfen. Nutzen Sie das Ergebnis als unverbindliche Grundlage für die Materialvorauswahl und die Kostenschätzung, nicht als verbindliche Bestell- oder Bauanweisung. Gerade bei Dacharbeiten in der Höhe gehören Montage und Aufmaß ohnehin in fachkundige Hände — eine sorgfältige Vorplanung mit realistischen Mengen erleichtert dann das Angebotsgespräch mit dem Betrieb.',
      },
    ],
    quellen: [
      { titel: 'Dachflächen-Geometrie (Trigonometrie)', hinweis: 'Satteldach 2 × Länge × (Breite/2)/cos(Neigung); Walmdach Grundfläche/cos(Neigung); geneigte Fläche +15 % bei 30°, +41 % bei 45°.' },
      { titel: 'Eindeckung & Mindestneigung (ZVDH-Fachregeln)', hinweis: 'Betondachstein ab 22°, Tonziegel ab 25°, Biberschwanz ab 30°; Ziegelbedarf 10–36 Stück/m² je Typ; 5–10 % Verschnitt (Walm/Schiefer 15 %).' },
      { titel: 'PV-Ertragsmodell (Mertens/energie-experten, Stand 04/2026)', hinweis: 'Grobe Potenzial-Schätzung ~5–7 m²/kWp, Basis 850 kWh/kWp Süd-Optimum. Genaue Auslegung im Photovoltaik-Rechner.' },
    ],
  },
  {
    slug: 'malerkosten-rechner',
    letzteAktualisierung: '2026-06-21',
    titel: 'Malerkosten-Rechner',
    beschreibung: 'Streichkosten für Wand und Decke berechnen — Farbbedarf, Material und Malerkosten mit Einkaufsliste.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Malerkosten-Rechner — Farbbedarf & Kosten',
    metaDescription: 'Malerkosten-Rechner: Streichfläche, Farbbedarf, Materialkosten und Maler-Honorar berechnen ✓ Selbst vs. Maler ✓ Einkaufsliste ✓ Mit KI-Erklärung.',
    keywords: ['malerkosten rechner', 'streichen kosten', 'farbbedarf rechner', 'maler kosten', 'wand streichen kosten', 'decke streichen', 'wandfarbe menge', 'streichfläche berechnen'],
    icon: '🎨',
    beispiel: 'Beispiel: Raum 5×4×2,5 m, 1 Fenster, 1 Tür, 2 Anstriche, Decke mitstreichen → ca. 62 m² Streichfläche, 19 l Farbe (95 €), Material ~135 €. Mit Maler ca. 682 € (12,3 h × 42 € + 30 € Anfahrt).',
    faq: [
      {
        frage: 'Wie viel Farbe brauche ich pro Quadratmeter?',
        antwort: 'Als Faustregel: 0,15 Liter pro Quadratmeter pro Anstrich, das entspricht ca. 6,7 m² Reichweite pro Liter. Bei zwei Anstrichen verdoppelt sich der Bedarf. Der Rechner rundet immer auf volle Liter auf, damit Sie ausreichend Farbe kaufen.',
      },
      {
        frage: 'Brauche ich einen oder zwei Anstriche?',
        antwort: 'Einmaliges Streichen reicht nur für Auffrischungen in derselben Farbe. Bei Farbwechsel oder nach längerer Zeit sind zwei Anstriche Standard. Von dunkel auf hell brauchen Sie oft drei Anstriche oder einen Haftgrund.',
      },
      {
        frage: 'Was kostet ein Maler pro Quadratmeter?',
        antwort: 'Professionelle Maler berechnen meist 8 bis 15 € pro Quadratmeter inkl. Farbe für Standardanstriche, plus Anfahrt und Nebenleistungen. Der Rechner kalkuliert intern mit ca. 42 € Stundenlohn und einer Leistung von 10 m²/h.',
      },
      {
        frage: 'Lohnt sich Premium-Farbe?',
        antwort: 'Ja, oft. Hochwertige Farben (Klasse 1/2 Nassabrieb, hohes Deckvermögen) benötigen häufig nur einen Anstrich statt zwei und sparen damit Arbeitszeit und manchmal sogar Material. Für Küche, Bad und Flure empfehlen wir immer scheuerbeständige Qualität.',
      },
      {
        frage: 'Wie lange brauche ich zum Streichen eines Zimmers?',
        antwort: 'Ein durchschnittlicher Hobby-Streicher schafft ca. 5 m² pro Stunde. Für einen 60 m²-Wandbereich mit zwei Anstrichen sollten Sie 12 bis 15 Stunden einplanen, verteilt auf zwei Tage (Trocknungszeit zwischen den Anstrichen).',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie sich Malerkosten zusammensetzen',
        html: `<p>Die Kosten für Maler- und Anstricharbeiten setzen sich aus mehreren Posten zusammen. Den größten Anteil hat meist der <strong>Lohn</strong>: Maler rechnen entweder nach Quadratmetern oder nach Arbeitsstunden ab, üblich sind grob 40 bis 50 Euro je Fachkraftstunde. Hinzu kommt das <strong>Material</strong> — Farbe, Grundierung, Abdeckfolie, Kreppband und Werkzeug — sowie eine <strong>Anfahrtspauschale</strong>.</p><p>Oft unterschätzt werden die <strong>Vorarbeiten</strong>: Möbel abdecken, Risse spachteln, Löcher füllen, alte Tapeten entfernen oder eine Grundierung auftragen. Diese Schritte kosten Zeit und damit Geld, sind aber entscheidend für ein sauberes Ergebnis. Dieser Rechner ermittelt zunächst die Streichfläche aus den Raummaßen — Wandumfang mal Höhe plus Decke, abzüglich Fenster und Türen — und rechnet daraus Farbbedarf, Materialkosten und, falls gewünscht, die Maler-Arbeitskosten. Anders als ein reiner Materialmengen-Rechner wie der Tapetenbedarf-Rechner geht es hier um die Kosten der Arbeit, nicht nur um die benötigte Menge.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wohnzimmer streichen (5 × 4 × 2,5 m, Decke)',
        schritte: [
          { label: 'Wandfläche', formel: '2 × (5 + 4) × 2,5 m', ergebnis: '45 m²' },
          { label: 'Decke', formel: '5 × 4 m', ergebnis: '20 m²' },
          { label: 'Abzug Fenster + Tür', formel: '1,5 + 2,0', ergebnis: '− 3,5 m²' },
          { label: 'Streichfläche', formel: '45 + 20 − 3,5', ergebnis: '61,5 m²' },
          { label: 'Material (2 Anstriche, Standardfarbe)', formel: '19 l × 5 € + 40 €', ergebnis: '135 €' },
          { label: 'Mit Maler', formel: '12,3 h × 42 € + 30 €', ergebnis: '≈ 682 €' },
        ],
        fazit: 'Aus den Raummaßen ergibt sich die Streichfläche: Wandumfang mal Höhe plus Decke, abzüglich Fenster und Türen — hier 61,5 Quadratmeter. Für zwei Anstriche mit Standard-Wandfarbe rechnet der Rechner 19 Liter Farbe und kommt inklusive Abdeckmaterial und Werkzeug auf rund 135 Euro Materialkosten beim Selbermachen. Beauftragt man einen Maler, kommen etwa 12,3 Arbeitsstunden zu 42 Euro plus 30 Euro Anfahrt hinzu — der Gesamtpreis liegt dann bei rund 682 Euro. Das entspricht für diesen Raum grob 11 Euro pro Quadratmeter inklusive Material. Die zugrunde gelegten Sätze (0,15 Liter Farbe je Quadratmeter und Anstrich, 10 Quadratmeter pro Stunde beim Profi) sind Richtwerte; im Rechner lassen sich Raum, Anstriche und Farbqualität anpassen. Wer nur einen Anstrich braucht — eine Auffrischung in gleicher Farbe — halbiert den Arbeitsaufwand und damit den Maler-Lohnanteil entsprechend.',
      },
      {
        typ: 'text',
        titel: 'Was ein Quadratmeter je nach Arbeit kostet',
        html: `<p>Der Quadratmeterpreis hängt stark von der Art der Arbeit ab. <strong>Wände streichen</strong> mit Dispersionsfarbe ist am günstigsten; es umfasst zwei Anstriche auf vorbereitetem Untergrund. <strong>Tapezieren</strong> ist aufwendiger, weil Bahnen zugeschnitten, eingekleistert und blasenfrei angebracht werden müssen — Raufaser ist dabei günstiger als Vlies- oder Mustertapete.</p><p><strong>Lackieren</strong> von Türen, Zargen oder Heizkörpern wird oft pro Stück statt pro Quadratmeter berechnet, weil das saubere Abkleben und mehrere dünne Schichten viel Zeit kosten. <strong>Spachteln und Grundieren</strong> sind Vorarbeiten, die je nach Zustand des Untergrunds nötig werden und den Preis zusätzlich erhöhen. Wichtig: Dieser Rechner berechnet das <strong>Streichen mit Wandfarbe</strong>; für andere Gewerke dienen die folgenden Richtwerte als grobe Orientierung. Die tatsächlichen Preise hängen von Untergrund, Aufwand, Region und Betrieb ab und werden im konkreten Angebot festgelegt. Eine grobe Orientierung: Streichen ist günstiger als Tapezieren, und beide sind günstiger als hochwertiges Lackieren. Wer mehrere Gewerke kombiniert, lässt sie sinnvollerweise im selben Auftrag erledigen — das spart Anfahrten und Rüstzeiten.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Richtpreise je Gewerk (Orientierung)',
        kopf: ['Arbeit', '€/m² (Richtwert)', 'Hinweis'],
        zeilen: [
          ['Wände streichen (2 Anstriche)', '≈ 8–15 €', 'inkl. Material; im Rechner berechnet'],
          ['Decke streichen', '≈ 10–18 €', 'aufwendiger über Kopf'],
          ['Raufaser tapezieren', '≈ 8–14 €', 'plus Material; Streichen separat'],
          ['Vlies-/Mustertapete', '≈ 14–25 €', 'Materialpreis stark variabel'],
          ['Altanstrich/Tapete entfernen', '≈ 5–12 €', 'Vorarbeit, je nach Zustand'],
          ['Spachteln / Grundieren', '≈ 5–15 €', 'je nach Untergrund'],
          ['Türen/Zargen lackieren', '≈ 60–120 €/Stück', 'pro Stück, nicht pro m²'],
        ],
        fussnote: 'Redaktionelle Richtwerte (Stand 2026) zur Orientierung, inklusive Lohn und — wo angegeben — Material. Die Preise schwanken erheblich nach Region, Auftragsgröße, Untergrund und Betrieb; in Ballungsräumen liegen sie meist höher. Nur das Streichen mit Wandfarbe rechnet dieser Rechner konkret; alle anderen Gewerke sind hier reine Vergleichswerte. Maßgeblich ist immer das schriftliche Angebot eines Fachbetriebs mit ausgewiesenem Leistungsumfang.',
      },
      {
        typ: 'beispielrechnung',
        titel: '3-Zimmer-Wohnung komplett streichen',
        schritte: [
          { label: 'Wohnzimmer (5×4×2,5, Decke)', formel: '', ergebnis: '61,5 m²' },
          { label: 'Schlafzimmer (4×3×2,5, Decke)', formel: '', ergebnis: '43,5 m²' },
          { label: 'Flur (4×1,5×2,5, Decke)', formel: '', ergebnis: '29,5 m²' },
          { label: 'Streichfläche gesamt', formel: '61,5 + 43,5 + 29,5', ergebnis: '134,5 m²' },
          { label: 'Mit Maler (2 Anstriche, inkl. Material)', formel: '≈ 41 l Farbe + ~27 h × 42 €', ergebnis: '≈ 1.400 €' },
        ],
        fazit: 'Für eine ganze Wohnung summiert man die Streichflächen der einzelnen Räume. Drei Räume mit zusammen 134,5 Quadratmetern Streichfläche erfordern bei zwei Anstrichen rund 41 Liter Standardfarbe. Beim Selbermachen liegen die Materialkosten bei etwa 245 Euro; mit Fachbetrieb kommen rund 27 Arbeitsstunden hinzu, sodass der Gesamtpreis bei etwa 1.400 Euro liegt — grob 10 bis 11 Euro pro Quadratmeter inklusive Material. Bei einer leeren Wohnung vor dem Einzug arbeiten Maler schneller und damit oft günstiger pro Quadratmeter als in möblierten, bewohnten Räumen mit viel Abdeck- und Rückbauaufwand. Für jeden Raum lässt sich die Fläche einzeln im Rechner bestimmen und addieren.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Decke und Wände inklusive Grundierung',
        schritte: [
          { label: 'Streichfläche (Decke + Wände)', formel: 'wie Wohnzimmer', ergebnis: '61,5 m²' },
          { label: 'Grundierung + 2 Anstriche', formel: '3 Durchgänge', ergebnis: '3×' },
          { label: 'Farbe / Grundierung', formel: '28 l × 5 €', ergebnis: '140 €' },
          { label: 'Abdeckung + Werkzeug', formel: 'Folie, Kreppband, Rolle, Pinsel', ergebnis: '40 €' },
          { label: 'Material gesamt', formel: '140 + 40', ergebnis: '180 €' },
          { label: 'Mit Maler', formel: '~18,5 h × 42 € + 30 €', ergebnis: '≈ 985 €' },
        ],
        fazit: 'Wird auf einen neuen, saugenden oder fleckigen Untergrund gestrichen — etwa frischer Putz, ausgebesserte Stellen oder ein Wechsel von Dunkel auf Hell — empfiehlt sich eine Grundierung als zusätzlicher Durchgang. Im Rechner bildet man das über die Zahl der Anstriche ab: Aus zwei werden drei Durchgänge. Für den 61,5-Quadratmeter-Raum steigt der Farb- und Grundierungsbedarf damit auf rund 28 Liter, die Materialkosten auf etwa 180 Euro. Mit Maler kommen rund 18,5 Arbeitsstunden hinzu, der Gesamtpreis liegt bei etwa 985 Euro. Die Grundierung kostet zwar extra, spart aber oft einen weiteren Deckanstrich und sorgt für ein gleichmäßiges Ergebnis. Material und Lohn weist der Rechner getrennt aus, sodass sich beide Posten einzeln prüfen lassen.',
      },
      {
        typ: 'text',
        titel: 'Selbst streichen oder Fachbetrieb beauftragen',
        html: `<p>Beim einfachen Streichen von Wänden lässt sich durch Eigenleistung am meisten sparen, weil der Lohnanteil entfällt. Für den Beispielraum mit gut 60 Quadratmetern Streichfläche stehen rund 135 Euro Materialkosten beim Selbermachen etwa 680 Euro mit Fachbetrieb gegenüber. Dafür investiert man als Hobby-Streicher allerdings Zeit — der Rechner schätzt rund 25 Stunden für zwei Anstriche.</p><p>Ein Fachbetrieb ist schneller, liefert ein gleichmäßigeres Ergebnis und übernimmt Haftung und Vorarbeiten. Sinnvoll ist die Beauftragung vor allem bei hohen Decken und Treppenhäusern (Gerüst, Sicherheit), bei anspruchsvollen Techniken wie Lasuren oder Spachteltechnik und bei großen Flächen unter Zeitdruck, etwa vor einem Einzug. Wer handwerklich geübt ist, Zeit hat und nur normale Wandflächen streichen will, fährt mit Eigenleistung deutlich günstiger. Eine ehrliche Abwägung bezieht den eigenen Stundenwert mit ein: 25 Stunden Arbeit sind nicht umsonst, auch wenn sie auf keiner Rechnung stehen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kennzahlen rund um Malerkosten',
        werte: [
          { label: 'Stundensatz Maler (Geselle)', wert: '≈ 40–50 €/h', hinweis: 'der Rechner kalkuliert mit 42 €/h' },
          { label: 'Streichleistung Profi', wert: '≈ 10 m²/h', hinweis: 'pro Anstrich; Hobby ≈ 5 m²/h' },
          { label: 'Farbbedarf', wert: '≈ 0,15 l/m²', hinweis: 'je Anstrich, Standardfarbe' },
          { label: 'Materialanteil (Streichen mit Maler)', wert: '≈ 15–25 %', hinweis: 'der Großteil entfällt auf den Lohn' },
          { label: 'Anfahrtspauschale', wert: '≈ 30–60 €', hinweis: 'einmalig je Auftrag' },
        ],
      },
      {
        typ: 'text',
        titel: 'Vorarbeiten und versteckte Kostenposten',
        html: `<p>Den Preis treiben vor allem die Vorarbeiten, die im ersten Angebot leicht übersehen werden. <strong>Spachteln und Schleifen</strong> von Rissen, Dübellöchern und unebenen Stellen, das <strong>Entfernen alter Tapeten</strong> samt Kleisterresten und das <strong>Grundieren</strong> saugender Untergründe sind Arbeitsschritte, die separat Zeit kosten.</p><p>Hinzu kommen <strong>Abdecken und Abkleben</strong> von Böden, Möbeln, Steckdosen und Fenstern sowie am Ende die <strong>Entsorgung</strong> von Tapetenresten und Farbeimern. Bei bewohnten, möblierten Räumen ist dieser Aufwand höher als in einer leeren Wohnung. Auch ein <strong>Farbwechsel von Dunkel auf Hell</strong> kann einen zusätzlichen Anstrich nötig machen. Diese Posten erklären, warum zwei Angebote für denselben Raum stark voneinander abweichen können: Das günstigere klammert die Vorarbeiten oft aus. Beim Vergleich lohnt es sich daher, genau auf den Leistungsumfang zu achten — nicht nur auf den Quadratmeterpreis. Ein seriöses Angebot listet diese Schritte einzeln auf, sodass nachvollziehbar bleibt, wofür gezahlt wird. Pauschalangebote ohne Aufschlüsselung sind schwerer zu vergleichen und bergen das Risiko späterer Nachträge.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Angebote richtig vergleichen',
        punkte: [
          'Angebote immer auf gleicher Quadratmeter-Basis vergleichen (Streichfläche, nicht Grundfläche).',
          'Den Leistungsumfang prüfen: Sind Vorarbeiten wie Spachteln und Grundieren enthalten?',
          'Zahl der Anstriche klären — ein oder zwei Durchgänge macht einen großen Unterschied.',
          'Material- und Lohnanteil getrennt ausweisen lassen — der Lohnanteil ist als Handwerkerleistung anteilig steuerlich absetzbar.',
          'Auf die Mehrwertsteuer achten — bei Privatkunden ist sie im Endpreis enthalten.',
          'Anfahrts- und Entsorgungspauschalen erfragen.',
          'Bei Eigenleistung den eigenen Zeitaufwand realistisch einplanen.',
          'Einen Festpreis statt Abrechnung nach Aufwand vereinbaren, wenn die Fläche klar ist.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Mehrere Angebote einholen und Vorarbeiten klären',
        text: 'Holen Sie für Malerarbeiten möglichst zwei bis drei Angebote ein und achten Sie darauf, dass sie denselben Leistungsumfang beschreiben. Der häufigste Grund für stark abweichende Preise sind nicht die reinen Streichkosten, sondern die Vorarbeiten: Spachteln, Grundieren, Tapeten entfernen, Abkleben und Entsorgung. Lassen Sie diese Posten im Angebot einzeln aufführen, statt sie pauschal abzunicken. Klären Sie außerdem die Zahl der Anstriche und die Farbqualität, denn beides verändert Material und Arbeitszeit deutlich. Ein etwas teureres Angebot mit klar definierten Vorarbeiten ist oft günstiger als ein Lockpreis, bei dem die Hälfte der nötigen Schritte später als Nachtrag berechnet wird. Wer die Fläche kennt, kann zudem einen Festpreis statt einer Abrechnung nach Stunden vereinbaren. Ein kurzer Vor-Ort-Termin vor der Angebotsabgabe sorgt dafür, dass der Betrieb den Untergrund realistisch einschätzt und Nachträge unwahrscheinlicher werden.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Preise sind Richtwerte, regional und saisonal variabel',
        text: 'Alle Preise und Sätze auf dieser Seite sind redaktionelle Richtwerte mit Stand 2026 und dienen der Orientierung. Die tatsächlichen Malerkosten hängen von Region, Auftragsgröße, Zustand des Untergrunds, Farbqualität und Auslastung der Betriebe ab — in Ballungsräumen und zu Stoßzeiten wie dem Spätsommer liegen sie meist höher. Der Rechner kalkuliert das Streichen mit Wandfarbe nach festen Annahmen (Farbbedarf, Streichleistung, Stundensatz); diese lassen sich nicht für jeden Einzelfall exakt abbilden. Maßgeblich ist immer das schriftliche Angebot eines Fachbetriebs mit ausgewiesenem Leistungsumfang. Dieser Rechner liefert eine Kostenschätzung zur Orientierung, keinen verbindlichen Kostenvoranschlag.',
      },
    ],
    quellen: [
      { titel: 'Bundesverband Farbe Gestaltung Bautenschutz (Maler- und Lackiererhandwerk)', url: 'https://www.farbe.de', hinweis: 'Hintergrund zu Stundensätzen und Leistungen im Malerhandwerk.' },
      { titel: 'Statistisches Bundesamt (Destatis) — Handwerk und Baupreise', url: 'https://www.destatis.de', hinweis: 'Preisentwicklung im Bau- und Ausbauhandwerk.' },
      { titel: 'Methodik der Berechnung', hinweis: 'Streichfläche = Wandumfang × Höhe + Decke − Fenster/Türen; Material = Farbbedarf (0,15 l/m² je Anstrich) × Preis + Abdeckung/Werkzeug; Maler-Lohn = Fläche × Anstriche ÷ 10 m²/h × 42 €/h + Anfahrt. Richtpreise je Gewerk sind redaktionelle Orientierungswerte (Stand 2026).' },
    ],
  },
  {
    slug: 'grundsteuer-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Grundsteuer-Rechner',
    beschreibung: 'Neue Grundsteuer berechnen: Grundsteuerwert, Steuermessbetrag und jährliche Grundsteuer nach dem Bundesmodell.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Grundsteuer-Rechner 2026 — Bundesmodell',
    metaDescription: 'Grundsteuer berechnen: Bundesmodell, Bayern und Baden-Württemberg ✓ Bodenrichtwert ✓ Hebesatz ✓ KI-Erklärung.',
    keywords: ['grundsteuer rechner', 'grundsteuer 2026', 'grundsteuerreform', 'bodenrichtwert', 'hebesatz', 'grundsteuerwert', 'bundesmodell grundsteuer', 'grundsteuer bayern', 'grundsteuer baden-württemberg'],
    icon: '🏠',
    // W187: vorher „Grundsteuerwert ca. 242.000 € → Messbetrag ca. 75 € → Grundsteuer ca. 375 €/Jahr“ (vereinfachtes Modell:
    // Kapitalisierungsfaktor 15, Bodenwert voll und unabgezinst, ohne Land/Mietniveaustufe/Miteigentumsanteil)
    beispiel: 'Eigentumswohnung in Nordrhein-Westfalen (Mietniveaustufe 3), 120 m² Wohnfläche, Baujahr 1990, Grundstück 400 m² mit Miteigentumsanteil 250/1.000, Bodenrichtwert 200 €/m², Hebesatz 500 %: Grundsteuerwert 172.600 € → Messbetrag 53,51 € → Grundsteuer rund 268 €/Jahr (Schätzung nach dem Ertragswertverfahren des BewG).',
    faq: [
      // W187: vorher „setzt sich aus Bodenwert (Fläche × Bodenrichtwert) und Gebäudewert (Ertragswertverfahren) zusammen“
      { frage: 'Wie wird die neue Grundsteuer berechnet?', antwort: 'Beim Bundesmodell: Grundsteuerwert × Steuermesszahl (0,031 % Wohnen) × kommunaler Hebesatz. Für Wohngrundstücke ermittelt das Finanzamt den Grundsteuerwert im Ertragswertverfahren (§§ 252–257 BewG): Aus einer gesetzlich festgelegten Nettokaltmiete je Quadratmeter (nach Land, Baujahr, Wohnungsgröße und Mietniveaustufe der Gemeinde) entsteht nach Abzug pauschaler Bewirtschaftungskosten der Reinertrag, der mit einem Vervielfältiger kapitalisiert wird; hinzu kommt der abgezinste Bodenwert (Fläche × Bodenrichtwert, bei Eigentumswohnungen nur der Miteigentumsanteil). Bayern nutzt ein reines Flächenmodell, Baden-Württemberg ein Bodenwertmodell ohne Berücksichtigung des Gebäudes.' },
      { frage: 'Was ist der Bodenrichtwert?', antwort: 'Der Bodenrichtwert gibt den durchschnittlichen Wert pro Quadratmeter Boden in einer bestimmten Lage an. Er wird vom Gutachterausschuss der Gemeinde festgelegt und kann kostenlos auf boris.de (oder den Länder-Portalen) abgerufen werden. Er ist ein zentraler Bestandteil der neuen Grundsteuer-Berechnung.' },
      { frage: 'Wo finde ich den Hebesatz meiner Gemeinde?', antwort: 'Der Hebesatz wird jährlich von der Gemeinde im Rahmen des Haushaltsplans beschlossen und auf der Gemeinde-Website veröffentlicht. Der bundesweite Durchschnitt liegt bei etwa 500 %, in Großstädten oft 600–900 %, im ländlichen Raum teils unter 400 %.' },
      { frage: 'Unterscheiden sich die Bundesländer?', antwort: 'Ja. 11 Länder nutzen das Bundesmodell. Bayern hat ein reines Flächenmodell ohne Berücksichtigung von Bodenrichtwerten, Baden-Württemberg ein Bodenwertmodell ohne Gebäudebewertung, Hamburg ein Wohnlagemodell. Niedersachsen und Hessen nutzen Flächen-Lage-Modelle mit Zuschlägen für gute Lagen.' },
      { frage: 'Wann muss ich die Grundsteuer zahlen?', antwort: 'Die Grundsteuer wird grundsätzlich quartalsweise gezahlt: 15. Februar, 15. Mai, 15. August und 15. November. Auf Antrag ist auch eine jährliche Zahlung zum 1. Juli möglich. Bei vermieteten Wohnungen kann die Grundsteuer auf die Mieter umgelegt werden.' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Die neue Grundsteuer seit 2025',
        html: `<p>Seit dem 1. Januar 2025 gilt in Deutschland die <strong>reformierte Grundsteuer</strong>. Auslöser war ein Urteil des Bundesverfassungsgerichts von 2018, das die jahrzehntealten Einheitswerte für verfassungswidrig erklärte, weil sie längst nicht mehr die realen Wertverhältnisse abbildeten. Seither werden alle rund 36 Millionen Grundstücke neu bewertet — entweder nach dem bundesweiten <strong>Bundesmodell</strong> oder nach einem der fünf abweichenden Landesmodelle.</p><p>Die Grundsteuer fällt — anders als die einmalige <a href="/wohnen/grunderwerbsteuer-rechner">Grunderwerbsteuer</a> beim Kauf — Jahr für Jahr an und gehört in jede Kostenplanung, etwa neben der <a href="/wohnen/baufinanzierung-rechner">Baufinanzierung</a>. Dieser Rechner bildet die drei wichtigsten Modelle ab: das Bundesmodell, das bayerische Flächenmodell und das Bodenwertmodell aus Baden-Württemberg. Welches für Sie gilt, hängt allein vom Bundesland ab, in dem das Grundstück liegt — nicht von Ihrem Wohnsitz oder vom Finanzamt, das den Bescheid erlässt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Bundesmodell Schritt für Schritt',
        // W187: vorher Bodenwert 80.000 € + Gebäudewert 120 × 7,50 × 12 × 15 = 162.000 € → 242.000 € → 75,02 € → 375,10 €
        schritte: [
          { label: 'Nettokaltmiete (Anlage 39 BewG)', formel: 'NRW, Wohnung ≥ 100 m², Baujahr 1979–1990, Mietniveaustufe 3', ergebnis: '6,15 €/m²' },
          { label: 'Rohertrag', formel: '120 m² × 6,15 € × 12', ergebnis: '8.856 €' },
          { label: 'Reinertrag', formel: '8.856 € − 25 % Bewirtschaftungskosten', ergebnis: '6.642 €' },
          { label: 'Kapitalisierter Reinertrag', formel: '6.642 € × 25,27 (48 Jahre, 3,0 %)', ergebnis: '167.843,34 €' },
          { label: 'Abgezinster Bodenwert', formel: '400 m² × 200 € × 250/1.000 × 0,2420', ergebnis: '4.840 €' },
          { label: 'Grundsteuerwert', formel: '172.683,34 €, abgerundet auf volle 100 €', ergebnis: '172.600 €' },
          { label: 'Steuermessbetrag', formel: '172.600 € × 0,31 ‰', ergebnis: '53,51 €' },
          { label: 'Jahres-Grundsteuer', formel: '53,51 € × 500 % Hebesatz', ergebnis: '267,55 €' },
        ],
        fazit: 'Beim Bundesmodell entsteht der Grundsteuerwert einer Eigentumswohnung im Ertragswertverfahren. Das Gesetz gibt eine Nettokaltmiete je Quadratmeter vor, die nach Land, Wohnungsgröße und Baujahr gestaffelt ist (hier 6,15 € in Nordrhein-Westfalen) und je nach Mietniveaustufe der Gemeinde um bis zu 20 % sinkt oder um bis zu 40 % steigt. Von den 8.856 € Jahresmiete gehen 25 % pauschale Bewirtschaftungskosten ab. Der Reinertrag von 6.642 € wird mit 25,27 kapitalisiert — dem Vervielfältiger für 48 Jahre Restnutzungsdauer (80 Jahre Gesamtnutzungsdauer minus 32 Jahre Alter am 01.01.2022) und 3,0 % Liegenschaftszins. Dazu kommt der Bodenwert, bei der Eigentumswohnung nur der Miteigentumsanteil von 250/1.000 (20.000 €), abgezinst mit 0,2420 auf 4.840 €. Auf den Grundsteuerwert von 172.600 € wird die Steuermesszahl von 0,31 ‰ angewandt, und der Messbetrag von 53,51 € mal dem kommunalen Hebesatz von 500 % ergibt 267,55 € Grundsteuer im Jahr. Bei einem Hebesatz von 700 % läge dieselbe Wohnung bei rund 375 € — der Hebesatz wirkt also linear auf das Ergebnis.',
      },
      {
        typ: 'vergleich',
        titel: 'Wertabhängig oder wertunabhängig?',
        spalteA: 'Bundesmodell (wertabhängig)',
        spalteB: 'Eigenmodelle (Fläche/Boden)',
        zeilen: [
          { kriterium: 'Grundlage', a: 'Bodenrichtwert + Miete + Baujahr', b: 'Fläche (Bayern) bzw. Bodenwert (BW)' },
          { kriterium: 'Gebäude zählt', a: 'ja, über den Ertragswert', b: 'Bayern ja (Fläche), BW nein' },
          { kriterium: 'Lagevorteil', a: 'wirkt voll', b: 'Bayern gar nicht, BW stark' },
          { kriterium: 'Verbreitung', a: '11 Länder', b: 'Bayern, BW, Hamburg, Hessen, Niedersachsen' },
          { kriterium: 'Tendenz', a: 'Toplagen teurer', b: 'Bayern lageneutral, BW grundstücksabhängig' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Welches Bundesland nutzt welches Modell?',
        text: 'Elf Länder rechnen nach dem Bundesmodell: Berlin, Brandenburg, Bremen, Mecklenburg-Vorpommern, Nordrhein-Westfalen, Rheinland-Pfalz, Sachsen, Sachsen-Anhalt, Saarland, Schleswig-Holstein und Thüringen. Fünf Länder haben über die sogenannte Öffnungsklausel eigene Wege gewählt: Bayern ein reines Flächenmodell, Baden-Württemberg ein Bodenwertmodell, Hamburg ein Wohnlagemodell, Hessen ein Flächen-Faktor-Modell und Niedersachsen ein Flächen-Lage-Modell. Wichtig für die Nutzung dieses Rechners: Abgebildet sind nur die drei verbreitetsten Varianten — Bundesmodell, Bayern und Baden-Württemberg. Die Eigenheiten der Modelle in Hamburg, Hessen und Niedersachsen (Lage-Faktoren, Wohnlagezuschläge) sind nicht hinterlegt; für Grundstücke in diesen Ländern liefert der Rechner daher keine passende Schätzung. Den maßgeblichen Wert entnehmen Sie in diesen Fällen immer dem Bescheid des zuständigen Finanzamts; die Landesfinanzverwaltungen stellen zudem eigene Erläuterungen und teils eigene Online-Hilfen bereit. Innerhalb des Bundesmodells weichen einzelne Länder bei der Steuermesszahl ab: Sachsen setzt für Wohngrundstücke 0,36 ‰ an, das Saarland 0,34 ‰; für unbebaute Grundstücke gelten in Berlin 0,45 ‰, in Bremen 0,75 ‰, in Sachsen 0,36 ‰ und im Saarland 0,64 ‰ — der Rechner berücksichtigt das.', // W187: Satz zu Landes-Messzahlen ergänzt
      },
      {
        typ: 'text',
        titel: 'Die Bausteine des Bundesmodells',
        html: `<p>Der <strong>Grundsteuerwert</strong> im Bundesmodell besteht aus zwei Teilen. Der <strong>Bodenwert</strong> ist schlicht die Grundstücksfläche multipliziert mit dem Bodenrichtwert. Diesen Wert legt der Gutachterausschuss der Gemeinde fest; er lässt sich kostenlos über das Portal boris.de beziehungsweise die Bodenrichtwert-Portale der Länder abrufen.</p><p>Der <strong>Ertragsteil</strong> entsteht über eine gesetzlich festgelegte Nettokaltmiete: Anlage 39 zum Bewertungsgesetz nennt für jedes Land Mietwerte je Quadratmeter nach Gebäudeart, Wohnungsgröße und Baujahr, die je nach Mietniveaustufe der Gemeinde um bis zu 20 % gesenkt oder bis zu 40 % erhöht werden (§ 254 BewG). Davon gehen pauschale Bewirtschaftungskosten ab (§ 255, Anlage 40); der Reinertrag wird mit einem Vervielfältiger kapitalisiert, der von der Restnutzungsdauer des Gebäudes und dem Liegenschaftszins abhängt (§§ 253, 256, Anlage 37). Den Bodenwert zinst das Gesetz über dieselbe Restnutzungsdauer ab (§ 257, Anlage 41); mindestens zählen aber 75 % des Bodenwerts (§ 251). Bei Eigentumswohnungen geht nur der Miteigentumsanteil am Grundstück ein. Bodenrichtwert, Mietniveaustufe und Hebesatz geben Sie selbst ein. Dieser Rechner folgt dem gesetzlichen Rechenweg, bleibt aber eine Schätzung — Garagen, gewerblich genutzte Flächen oder eine durch Modernisierung verlängerte Nutzungsdauer sind nicht abgebildet. Verbindlich ist der Grundsteuerwertbescheid; bei Abweichungen lohnt der Abgleich der dort genannten Angaben.</p>`, // W187: vorher „vierstufige Baujahres-Tabelle … Kapitalisierungsfaktor … gute Näherung“
      },
      {
        typ: 'vergleich',
        titel: 'Bayern-Flächenmodell gegen Bundesmodell',
        spalteA: 'Bayern (Flächenmodell)',
        spalteB: 'Bundesmodell',
        zeilen: [
          { kriterium: 'Berechnung', a: 'Grundfläche × 0,04 € + Wohnfläche × 0,50 €', b: 'kapitalisierter Reinertrag + abgezinster Bodenwert' }, // W187: vorher „Bodenwert + Gebäudeertragswert“
          { kriterium: 'Wohnermäßigung', a: '−30 % (Faktor 0,70)', b: 'Steuermesszahl 0,031 %' },
          { kriterium: 'Rolle des Werts', a: 'keine — nur Fläche zählt', b: 'Bodenrichtwert und Miete entscheidend' },
          { kriterium: 'Gleiche Fläche, Toplage', a: 'gleicher Beitrag wie einfache Lage', b: 'deutlich höher' },
          { kriterium: 'Charakter', a: 'einfach, lageneutral', b: 'wertorientiert, aufwändiger' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'BW-Bodenwertmodell gegen Bundesmodell',
        spalteA: 'Baden-Württemberg (Bodenwert)',
        spalteB: 'Bundesmodell',
        zeilen: [
          { kriterium: 'Berechnung', a: 'Grundfläche × Bodenrichtwert', b: 'Boden- plus Gebäudewert' },
          { kriterium: 'Messzahl Wohnen', a: '0,91 ‰ (1,30 ‰ − 30 %)', b: '0,031 %' },
          { kriterium: 'Gebäude zählt', a: 'nein, nur Grund und Boden', b: 'ja, über den Ertragswert' },
          { kriterium: 'Großes Grundstück', a: 'teuer, unabhängig vom Haus', b: 'moderater, weil Gebäude mitzählt' },
          { kriterium: 'Toplage', a: 'stark steigend', b: 'steigend, aber gedämpfter' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Der Hebesatz — der kommunale Stellhebel',
        text: 'Den letzten und oft entscheidenden Faktor bestimmt nicht das Land, sondern die Gemeinde: den Hebesatz. Er wird in Prozent auf den Steuermessbetrag angewandt und jährlich im Haushalt der Kommune beschlossen. Bundesweit liegt er im Schnitt bei rund 500 %, in vielen Großstädten zwischen 600 und 900 %, mit Spitzen über 1.000 % in einzelnen Städten, während ländliche Gemeinden teils unter 400 % bleiben. Die Reform sollte für die Kommunen aufkommensneutral sein — die Gesamteinnahmen also gleich bleiben; ob die einzelne Gemeinde diesen Maßstab eingehalten hat, lässt sich an ihrem alten und neuen Hebesatz ablesen. Auf der Ebene der einzelnen Eigentümer führt sie aber zu deutlichen Verschiebungen: Wer früher über einen niedrigen Einheitswert begünstigt war, zahlt heute oft mehr, während mancher in der Toplage profitiert. Den Hebesatz Ihrer Gemeinde finden Sie auf deren Website oder im aktuellen Haushaltsplan. Weil er sich jährlich ändern kann, lohnt vor einem Kauf der Blick auf die Hebesatz-Entwicklung der vergangenen Jahre.',
      },
      {
        typ: 'text',
        titel: 'Gewinner und Verlierer der Reform',
        html: `<p>Die Reform sollte die Grundsteuer gerechter machen, indem sie wieder an aktuellen Werten ansetzt. Für den einzelnen Eigentümer bedeutet das aber Bewegung in beide Richtungen. <strong>Tendenziell teurer</strong> wird es für Grundstücke in begehrten, stark im Wert gestiegenen Lagen — vor allem im Bundesmodell und im baden-württembergischen Bodenwertmodell, wo hohe Bodenrichtwerte voll durchschlagen. <strong>Tendenziell günstiger</strong> kann es für Eigentümer einfacher Lagen oder kleinerer Grundstücke werden, die früher über veraltete Einheitswerte überdurchschnittlich belastet waren.</p><p>Weil die Gemeinden ihre Hebesätze zugleich anpassen konnten, lässt sich die endgültige Belastung erst aus dem Zusammenspiel von Bewertung und Hebesatz ablesen. Ein höherer Grundsteuerwert führt nicht zwingend zu einer höheren Steuer, wenn die Gemeinde den Hebesatz gesenkt hat — und umgekehrt. Erst der konkrete Bescheid zeigt das tatsächliche Ergebnis. Ein Vergleich der Steuer vor und nach der Reform ist deshalb nur dann aussagekräftig, wenn man Bewertung und Hebesatz zusammen betrachtet.</p>`,
      },
      {
        typ: 'text',
        titel: 'Rechtsstand 2026: Ist das Bundesmodell verfassungsgemäß?',
        html: `<p>Das Bundesmodell stand juristisch auf dem Prüfstand. Am 10. Dezember 2025 entschied der <strong>Bundesfinanzhof</strong>, dass es verfassungskonform ist, und wies drei Revisionen aus Nordrhein-Westfalen, Sachsen und Berlin ab (II R 25/24, II R 31/24, II R 3/25); eine Vorlage an das Bundesverfassungsgericht lehnte er ab. Die Urteilsbegründungen wurden am 22. Januar 2026 veröffentlicht.</p><p>Damit ist das letzte Wort aber noch nicht gesprochen: Gegen eine der Entscheidungen ist seit dem 9. März 2026 eine <strong>Verfassungsbeschwerde beim Bundesverfassungsgericht</strong> anhängig (1 BvR 472/26), getragen vom Bund der Steuerzahler und von Haus & Grund. Zu den Ländermodellen steht eine höchstrichterliche Klärung noch aus; eine erste mündliche Verhandlung zum baden-württembergischen Modell wurde für etwa April 2026 erwartet. Wer einen hohen Bescheid hat, kann zur Sicherheit Einspruch einlegen und das Verfahren offenhalten.</p><p>Für die Praxis heißt das: Die neue Grundsteuer ist seit 2025 zu zahlen, auch während offene Verfahren laufen — ein Einspruch sichert lediglich die Möglichkeit einer späteren Korrektur.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Bescheid prüfen und Einspruch einlegen',
        punkte: [
          'Zwei Bescheide unterscheiden: Grundsteuerwertbescheid vom Finanzamt, Grundsteuerbescheid von der Gemeinde.',
          'Die eigenen Angaben prüfen — Grundstücks- und Wohnfläche, Bodenrichtwert, Baujahr.',
          'Bewertungsfehler beim Finanzamt rügen, Hebesatz- oder Festsetzungsfehler bei der Gemeinde.',
          'Die Einspruchsfrist von einem Monat ab Zugang des Bescheids einhalten (§ 355 AO).',
          'Bei einem auffällig hohen Bescheid Einspruch zur Wahrung der Rechte einlegen.',
          'Laufende Musterverfahren im Blick behalten und den Einspruch gegebenenfalls ruhen lassen.',
          'Bei komplexen Fällen eine Steuerberaterin oder einen Lohnsteuerhilfeverein hinzuziehen.',
        ],
      },
      {
        typ: 'text',
        titel: 'Grundsteuer A, B und C — und die Umlage auf Mieter',
        html: `<p>Die Grundsteuer kennt drei Arten. <strong>Grundsteuer A</strong> betrifft land- und forstwirtschaftliche Betriebe, <strong>Grundsteuer B</strong> bebaute und unbebaute Grundstücke — der Standardfall für Wohnimmobilien. Neu seit der Reform ist die <strong>Grundsteuer C</strong>: Gemeinden dürfen für baureife, aber unbebaute Grundstücke einen erhöhten Hebesatz festlegen, um Spekulation zu bremsen und Bauland zu mobilisieren.</p><p>Für Vermieter wichtig: Die Grundsteuer B ist nach der Betriebskostenverordnung in voller Höhe auf die Mieter umlagefähig und fließt in die <a href="/wohnen/nebenkosten-rechner">Nebenkostenabrechnung</a> ein. Gezahlt wird sie quartalsweise zum 15. Februar, Mai, August und November, auf Antrag auch jährlich zum 1. Juli. Bei vermieteten Objekten lässt sie sich als Werbungskosten absetzen; Selbstnutzer können das nicht. In die Renditebetrachtung einer Kapitalanlage gehört sie ebenfalls — der <a href="/wohnen/mietrendite-rechner">Mietrendite-Rechner</a> hilft dabei.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Grundsteuer im Blick behalten',
        punkte: [
          'Den Grundsteuerwert- und den Grundsteuerbescheid gemeinsam mit den eigenen Angaben abgleichen.',
          'Den Bodenrichtwert auf boris.de für die eigene Lage nachschlagen.',
          'Den aktuellen Hebesatz auf der Website der Gemeinde prüfen.',
          'Bei Vermietung die Grundsteuer in die Nebenkostenabrechnung und die Steuererklärung aufnehmen.',
          'Bei auffällig hoher Belastung die Einspruchsfrist von einem Monat nutzen.',
          'Veränderungen am Grundstück (Anbau, Abriss, Nutzungsänderung) dem Finanzamt melden.',
          'Vor einem Immobilienkauf den örtlichen Hebesatz in die laufenden Kosten einrechnen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kurzfazit',
        // W187: vorher „sowie die gesetzlichen Mietniveau- und Restnutzungs-Korrekturen sind nicht hinterlegt“
        text: 'Wie hoch Ihre Grundsteuer ausfällt, hängt von drei Dingen ab: dem Modell Ihres Bundeslands, der Lage und Größe des Grundstücks sowie dem Hebesatz Ihrer Gemeinde. Durch die Reform zahlen manche Eigentümer mehr als früher, andere weniger — eine pauschale Aussage ist nicht möglich. Dieser Rechner liefert eine Orientierung für die drei abgebildeten Modelle (Bundesmodell, Bayern, Baden-Württemberg); die Eigenmodelle aus Hamburg, Hessen und Niedersachsen sind nicht hinterlegt. Beim Bundesmodell folgt er dem Ertragswertverfahren des Bewertungsgesetzes mit Mietniveaustufe, Restnutzungsdauer und Abzinsung, bleibt aber eine Schätzung. Verbindlich ist allein der Bescheid des Finanzamts und der Gemeinde. Bei Zweifeln an der Bewertung lohnen ein genauer Blick in den Bescheid und gegebenenfalls ein fristgerechter Einspruch; dieser Rechner ersetzt keine Steuerberatung. Da die Grundsteuer jedes Jahr anfällt, summieren sich auch kleine Bewertungsfehler über die Jahre — eine einmalige sorgfältige Prüfung lohnt sich daher fast immer.',
      },
    ],
    quellen: [
      { titel: 'Grundsteuergesetz (GrStG) i.d.F. ab 01.01.2025 – gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/grstg_1973/' },
      { titel: 'Bewertungsgesetz (BewG) §§ 243 ff. – Grundsteuerwert (Bundesmodell)', url: 'https://www.gesetze-im-internet.de/bewg/' },
      { titel: 'Bundesfinanzhof – Urteile v. 10.12.2025 zum Grundsteuer-Bundesmodell (II R 25/24, II R 31/24, II R 3/25)', url: 'https://www.bundesfinanzhof.de/de/anhaengige-verfahren/im-fokus-grundsteuer/' },
      { titel: 'BORIS-D – Bodenrichtwerte der Länder', url: 'https://www.bodenrichtwerte-boris.de/' },
    ],
    affiliate: [
      { programId: 'wiso', context: 'grundsteuer' },
      { programId: 'cosmosdirekt', context: 'wohngebaeude' },
    ],
  },
  {
    slug: 'mietpreisbremse-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Mietpreisbremse-Rechner',
    beschreibung: 'Mietpreisbremse prüfen: Ist Ihre Miete zulässig und wie viel können Sie zurückfordern?',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Mietpreisbremse-Rechner — Miete zu hoch?',
    metaDescription: 'Mietpreisbremse prüfen: Ist Ihre Miete zulässig oder zu hoch? Vergleichsmiete, max. 110 %-Grenze und Rückforderung kostenlos berechnen.',
    keywords: ['mietpreisbremse', 'mietpreisbremse rechner', 'miete zu hoch', 'vergleichsmiete', 'ortsübliche miete', 'mietspiegel', 'mietminderung', 'rüge vermieter', 'miete zurückfordern'],
    icon: '🏠',
    beispiel: 'Beispiel: Vergleichsmiete 10 €/m², aktuelle Miete 12 €/m², 65 m² → Max erlaubt: 11 €/m² = 715 €, Ist: 780 € → 65 €/Monat zu viel = 780 € pro Jahr.',
    faq: [
      {
        frage: 'Wie hoch darf die Miete laut Mietpreisbremse sein?',
        antwort: 'Die Miete darf höchstens 10 Prozent über der ortsüblichen Vergleichsmiete laut Mietspiegel liegen. Bei einer Vergleichsmiete von 10 €/m² sind also maximal 11 €/m² erlaubt. Die Mietpreisbremse gilt aber nur in Gebieten, die per Landesverordnung als angespannter Wohnungsmarkt ausgewiesen sind.',
      },
      {
        frage: 'Wie lange gilt die Mietpreisbremse?',
        antwort: 'Die Mietpreisbremse wurde mit dem Gesetz zur Änderung der Regelungen über die zulässige Miethöhe bei Mietbeginn (BT-Drs. 21/322 i.d.F. 21/631, Bundestag 26.06.2025, Bundesrat 11.07.2025) bis 31.12.2029 verlängert. Die bisherige Fünfjahresfrist für Landesverordnungen wurde gestrichen, das Außerkrafttreten vom 31.12.2025 auf 31.12.2029 verschoben. Die 10-Prozent-Grenze und die Ausnahmen (§§ 556e, 556f BGB) bleiben unverändert.',
      },
      {
        frage: 'Kann ich zu viel gezahlte Miete zurückfordern?',
        antwort: 'Ja, wenn Sie den Verstoß vorher in Textform gerügt haben (§ 556g Abs. 2 BGB). Rügen Sie innerhalb von 30 Monaten nach Beginn des Mietverhältnisses und läuft der Mietvertrag noch, können Sie die zu viel gezahlte Miete seit Mietbeginn zurückverlangen (für Mietverträge ab dem 1. April 2020). Rügen Sie später oder ist das Mietverhältnis schon beendet, gibt es nur die Miete zurück, die nach Zugang der Rüge fällig wurde. Die Rüge sollte qualifiziert sein — also den konkreten Verstoß gegen § 556d BGB benennen und die geforderte Reduzierung beziffern.',
      },
      {
        frage: 'Wann greift die Mietpreisbremse nicht?',
        antwort: 'Frei ist die Miete bei Wohnungen, die nach dem 01.10.2014 erstmals genutzt und vermietet wurden, und bei der ersten Vermietung nach einer umfassenden Modernisierung (Investition ≥ 1/3 eines Neubaus, § 556f BGB). War die Vormiete schon höher als erlaubt, darf der Vermieter sie weiter verlangen, aber nicht mehr (§ 556e BGB). Möblierte Wohnungen fallen unter die Bremse. Ausgenommen sind nur möblierte Zimmer in der Wohnung, die der Vermieter selbst bewohnt, Wohnraum zum vorübergehenden Gebrauch sowie Studenten- und Jugendwohnheime (§ 549 Abs. 2 und 3 BGB). Ein befristeter Vertrag allein genügt nicht.',
      },
      {
        frage: 'Wo finde ich die ortsübliche Vergleichsmiete?',
        antwort: 'Im Mietspiegel Ihrer Stadt. Die meisten Großstädte bieten den Mietspiegel kostenlos als PDF auf der Stadt-Website. Alternativ gibt es Mietspiegel-Apps und Auskunft beim Mieterverein. Achten Sie darauf, dass Ihre Wohnung zur richtigen Rubrik passt (Baujahr, Lage, Ausstattung).',
      },
      {
        frage: 'Wie formuliere ich eine Rüge an den Vermieter?',
        antwort: 'Die Rüge braucht Textform, eine E-Mail genügt also (§ 556g Abs. 2 BGB). Sicherer ist ein Weg, den Sie nachweisen können, etwa ein Einschreiben. Benennen Sie den Verstoß gegen § 556d BGB, die ortsübliche Vergleichsmiete und den Betrag, um den die Miete sinken soll. Mustervorlagen gibt es kostenlos beim Deutschen Mieterbund. Eine Beratung beim Mieterverein ist empfehlenswert.',
      },
      {
        frage: 'Was kostet ein Verfahren gegen den Vermieter?',
        antwort: 'Bei einem Streitwert von 1.000 € liegen die Anwalts- und Gerichtskosten bei rund 500 bis 800 € pro Instanz. Eine Rechtsschutzversicherung mit Mietrecht übernimmt diese Kosten. Ein Mieterverein bietet für rund 50 bis 90 € Jahresbeitrag kompetente Beratung und einfache Schriftsätze — oft reicht das bereits, um die Sache außergerichtlich zu klären.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist die Mietpreisbremse?',
        html: `<p>Die <strong>Mietpreisbremse</strong> nach §§ 556d ff. BGB begrenzt in angespannten Wohnungsmärkten die Miete bei Neu- und Wiedervermietung: Sie darf dort höchstens <strong>10 % über der ortsüblichen Vergleichsmiete</strong> liegen. Entscheidend ist, dass sie nur in Gebieten gilt, die das jeweilige Bundesland per Rechtsverordnung als angespannten Wohnungsmarkt ausgewiesen hat — ohne eine solche Verordnung greift die Bremse am Ort nicht.</p><p>Dieser Rechner ermittelt aus der ortsüblichen Vergleichsmiete die zulässige Höchstmiete, vergleicht sie mit Ihrer Ist-Miete und zeigt eine mögliche Überhöhung pro Monat und Jahr. Anders als die <a href="/wohnen/indexmiete-rechner">Indexmiete</a>, die der Inflation folgt, knüpft die Mietpreisbremse an den Mietspiegel an. Ihre monatliche Gesamtbelastung aus Kalt- und Warmmiete behalten Sie mit dem <a href="/wohnen/mietrechner">Mietrechner</a> im Blick. Wichtig vorab: Die Bremse betrifft den Mietbeginn bei Neuvermietung — war die Miete schon zu Vertragsbeginn zu hoch, lässt sie sich rügen; spätere reguläre Mieterhöhungen sind dagegen ein anderes Thema.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Ist die Miete zulässig? Das Hauptbeispiel',
        schritte: [
          { label: 'Ortsübliche Vergleichsmiete', formel: 'aus dem Mietspiegel', ergebnis: '10,00 €/m²' },
          { label: 'Zulässige Höchstmiete', formel: '10,00 € × 1,10', ergebnis: '11,00 €/m²' },
          { label: 'Höchstmiete bei 65 m²', formel: '11,00 € × 65', ergebnis: '715 €/Monat' },
          { label: 'Tatsächliche Miete', formel: '12,00 € × 65', ergebnis: '780 €/Monat' },
          { label: 'Überhöhung pro Monat', formel: '780 € − 715 €', ergebnis: '65 €' },
          { label: 'Überhöhung pro Jahr', formel: '65 € × 12', ergebnis: '780 €' },
        ],
        fazit: 'Die zulässige Höchstmiete ergibt sich aus der ortsüblichen Vergleichsmiete plus 10 % nach § 556d Abs. 1 BGB. Im Beispiel liegt die Vergleichsmiete bei 10 €/m², erlaubt sind also 11 €/m² oder 715 € bei 65 m². Tatsächlich verlangt der Vermieter 12 €/m², also 780 € — das sind 65 € zu viel im Monat und 780 € im Jahr. Wichtig: Dieser Befund gilt nur, wenn am Ort eine gültige Landesverordnung besteht und keine Ausnahme greift. Der Rechner verwendet die von Ihnen eingegebene Vergleichsmiete; den maßgeblichen Wert entnehmen Sie dem örtlichen Mietspiegel.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Verlängert bis Ende 2029 — aber nur mit Landesverordnung',
        text: 'Die Mietpreisbremse wurde durch das Gesetz zur Änderung der Regelungen über die zulässige Miethöhe bei Mietbeginn bis zum 31.12.2029 verlängert. Der Bundestag beschloss es am 26.06.2025, der Bundesrat billigte es am 11.07.2025; in Kraft ist die Verlängerung seit dem 23.07.2025. Die bisherige Fünfjahresfrist für Landesverordnungen wurde gestrichen, das Außerkrafttreten vom 31.12.2025 auf den 31.12.2029 verschoben. Entscheidend bleibt aber: Die Bremse wirkt nur dort, wo das Bundesland ein Gebiet per Rechtsverordnung als angespannten Wohnungsmarkt ausgewiesen hat. Viele Verordnungen sind befristet und müssen verlängert oder neu erlassen werden. Spätestens am 31.12.2029 treten sie außer Kraft. Prüfen Sie daher zuerst, ob Ihr Wohnort aktuell von einer gültigen Verordnung erfasst ist — andernfalls gilt die 10-%-Grenze für Ihren Vertrag nicht. Eine Übersicht der ausgewiesenen Gebiete führen die Justiz- oder Bauministerien der Länder sowie die örtlichen Mietervereine.',
      },
      {
        typ: 'text',
        titel: 'Die ortsübliche Vergleichsmiete und der Mietspiegel',
        html: `<p>Maßstab der Mietpreisbremse ist die <strong>ortsübliche Vergleichsmiete</strong>, die im Mietspiegel der Stadt oder Gemeinde festgehalten ist. Es gibt zwei Formen: den qualifizierten Mietspiegel (wissenschaftlich erstellt, rechtlich stärker) und den einfachen Mietspiegel. Viele Städte stellen ihn kostenlos als PDF auf der eigenen Website bereit; Auskunft geben auch der örtliche Mieterverein oder der Deutsche Mieterbund. Maßgeblich ist die richtige Rubrik nach Lage, Baujahr, Größe und Ausstattung — die Wohnung muss korrekt eingeordnet werden.</p><p>Gibt es keinen Mietspiegel, lässt sich die Vergleichsmiete über ein Sachverständigengutachten oder mehrere Vergleichswohnungen ermitteln. Dieser Rechner erwartet die Vergleichsmiete als Eingabe und nimmt Ihnen die Mietspiegel-Recherche nicht ab. Welche Betriebskosten der Vermieter zusätzlich umlegen darf, ordnet der <a href="/wohnen/nebenkosten-rechner">Nebenkosten-Rechner</a> ein — denn die 10-%-Grenze betrifft nur die Kaltmiete, nicht die Nebenkosten.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Wann die Mietpreisbremse nicht greift',
        kopf: ['Ausnahme', 'Bedingung', 'Rechtsgrundlage'],
        zeilen: [
          ['Neubau', 'Erstbezug nach dem 01.10.2014', '§ 556f BGB'],
          ['Umfassende Modernisierung', 'nur die erste Vermietung danach; Investition ≥ 1/3 der Neubaukosten', '§ 556f BGB'],
          ['Höhere Vormiete', 'Vormiete lag schon über Vergleichsmiete + 10 %; zulässig bis zu ihrer Höhe', '§ 556e BGB'],
          ['Zimmer beim Vermieter', 'in der Wohnung, die er selbst bewohnt, überwiegend von ihm möbliert', '§ 549 Abs. 2 Nr. 2 BGB'],
          ['Vorübergehender Gebrauch', 'kurze Miete für einen besonderen Zweck, z. B. Ferienwohnung', '§ 549 Abs. 2 Nr. 1 BGB'],
          ['Studenten- und Jugendwohnheim', 'Zimmer oder Wohnung im Heim', '§ 549 Abs. 3 BGB'],
          ['Kein ausgewiesenes Gebiet', 'keine gültige Landesverordnung', '§ 556d Abs. 2 BGB'],
        ],
        fussnote: 'Bei höherer Vormiete ist die Vormiete die Grenze, in allen anderen Zeilen gilt die 10-%-Grenze nicht. Eine möblierte Wohnung steht nicht in der Liste, weil sie unter die Mietpreisbremse fällt. Der Rechner fragt die Ausnahme ab und rechnet bei höherer Vormiete mit ihr; ob ein Ausnahmegrund wirklich vorliegt, prüft er nicht. Einen Zuschlag für eine Modernisierung in den letzten drei Jahren (§ 556e Abs. 2 BGB) berechnet er nicht. Ob eine umfassende Modernisierung oder eine höhere Vormiete tatsächlich vorliegt, ist im Streitfall eine juristische Frage. Auf die Vormiete kann sich der Vermieter nur berufen, wenn er den neuen Mieter vor Vertragsschluss in Textform darüber informiert hat. Im Zweifel hilft der Mieterverein bei der Einordnung.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Bestandsschutz: höhere Vormiete bleibt zulässig (§ 556e)',
        schritte: [
          { label: 'Ortsübliche Vergleichsmiete', formel: 'Mietspiegel', ergebnis: '10,00 €/m²' },
          { label: 'Rechnerische Höchstmiete', formel: '10,00 € × 1,10', ergebnis: '11,00 €/m²' },
          { label: 'Vormiete (Vormieter zahlte)', formel: 'bestehender Vertrag', ergebnis: '11,50 €/m²' },
          { label: 'Zulässige Neuvertragsmiete', formel: 'höhere Vormiete bleibt', ergebnis: '11,50 €/m²' },
        ],
        fazit: 'Lag die Miete des Vormieters bereits über der Vergleichsmiete plus 10 %, darf der Vermieter diese höhere Vormiete weiter verlangen — das ist der Bestandsschutz nach § 556e BGB. Im Beispiel wären rechnerisch nur 11 €/m² erlaubt, doch weil der Vormieter schon 11,50 €/m² zahlte, bleibt dieser Wert zulässig. Voraussetzung ist, dass der Vermieter den neuen Mieter vor Vertragsschluss in Textform über die Höhe der Vormiete informiert hat; fehlt diese Auskunft, kann sich der Vermieter nicht auf den Bestandsschutz berufen. Frühere Mietminderungen oder zeitlich begrenzte Nachlässe bleiben dabei außen vor — auch hier lohnt im Zweifel die Prüfung durch den Mieterverein.',
      },
      {
        typ: 'checkliste',
        titel: 'Als Mieter einen Verstoß prüfen',
        punkte: [
          'Gilt am Wohnort aktuell eine Landesverordnung zur Mietpreisbremse?',
          'Liegt die Kaltmiete pro Quadratmeter über der Vergleichsmiete plus 10 %?',
          'Greift eine Ausnahme — Neubau, erste Vermietung nach umfassender Modernisierung, höhere Vormiete, möbliertes Zimmer beim Vermieter oder Miete auf kurze Zeit? Eine möblierte Wohnung allein ist keine.',
          'Stammt die Vergleichsmiete aus dem richtigen Mietspiegel-Feld (Lage, Baujahr, Größe, Ausstattung)?',
          'Eine qualifizierte Rüge nach § 556g BGB in Textform an den Vermieter senden.',
          'Fristen beachten: Innerhalb von 30 Monaten nach Mietbeginn gerügt, gibt es die Überzahlung seit Vertragsbeginn zurück; danach nur ab Zugang der Rüge.',
          'Bei Unsicherheit den örtlichen Mieterverein oder eine Mietrechtsberatung einschalten.',
          'Belege sammeln — Mietvertrag, Mietspiegel-Auszug und Schriftverkehr für eine spätere Rüge bereithalten.',
        ],
      },
      {
        typ: 'text',
        titel: 'Auskunftsanspruch und Rüge nach § 556g BGB',
        html: `<p>Die Mietpreisbremse wirkt <strong>nicht automatisch</strong>. Wer zu viel zahlt, muss selbst aktiv werden. § 556g BGB gibt Mietern dafür zwei Werkzeuge: zum einen einen <strong>Auskunftsanspruch</strong> — der Vermieter muss auf Verlangen Auskunft über die Vormiete oder einen geltend gemachten Ausnahmegrund geben. Zum anderen die <strong>Rüge</strong>: eine Erklärung in Textform, die den Verstoß gegen § 556d BGB benennt und die Herabsetzung auf die zulässige Miete fordert.</p><p>Entscheidend ist der Zeitpunkt: Rügen Sie innerhalb von <strong>30 Monaten nach Beginn des Mietverhältnisses</strong> und besteht der Mietvertrag noch, können Sie die zu viel gezahlte Miete <strong>rückwirkend seit Mietbeginn</strong> zurückverlangen (§ 556g Abs. 2 BGB, für Mietverträge ab dem 1. April 2020). Bei einer späteren Rüge oder nach dem Auszug gibt es nur die Miete zurück, die nach Zugang der Rüge fällig wurde. Je früher Sie rügen, desto mehr sichern Sie sich. Eine automatische Rückzahlung erfolgt nicht — bei Streit hilft der Mieterverein oder eine Anwältin für Mietrecht, notfalls vor Gericht. Eine Mietrechtsschutzversicherung kann die Kosten abdecken.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Was eine erfolgreiche Rüge bringt',
        schritte: [
          { label: 'Überhöhung pro Monat', formel: '780 € − 715 €', ergebnis: '65 €' },
          { label: 'Pro Jahr', formel: '65 € × 12', ergebnis: '780 €' },
          { label: 'Über 3 Jahre', formel: '780 € × 3', ergebnis: '2.340 €' },
          { label: 'Niedrigere Miete dauerhaft', formel: '780 € → 715 €', ergebnis: '−65 €/Monat' },
        ],
        fazit: 'Am Hauptbeispiel zeigt sich, warum sich die Prüfung lohnt: 65 € Überhöhung im Monat summieren sich auf 780 € im Jahr und über drei Jahre auf 2.340 €. Wer innerhalb von 30 Monaten nach Mietbeginn rügt, bekommt die Überzahlung seit Vertragsbeginn zurück; wer später rügt, nur ab Zugang der Rüge. Zusätzlich sinkt die laufende Miete dauerhaft auf den zulässigen Wert von 715 €, was über die gesamte restliche Mietzeit wirkt. Schnelles Handeln ist also bares Geld wert. Die Werte gelten unter der Annahme, dass die Bremse am Ort gilt und keine Ausnahme einschlägig ist; ob die Rüge am Ende durchgreift, hängt vom Einzelfall ab.',
      },
      {
        typ: 'text',
        titel: 'Mietpreisbremse aus Vermietersicht',
        html: `<p>Auch für Vermieter lohnt der Blick auf die Bremse — vor allem, um <strong>Rückforderungen zu vermeiden</strong>. Wer in einem ausgewiesenen Gebiet neu vermietet, sollte die zulässige Höchstmiete vorab aus dem Mietspiegel berechnen und Ausnahmen sauber dokumentieren. Besonders wichtig: Will man sich auf eine höhere Vormiete berufen (§ 556e BGB), muss der neue Mieter vor Vertragsschluss in Textform darüber informiert werden — fehlt dieser Nachweis, entfällt der Bestandsschutz.</p><p>Fehlerhafte oder fehlende Angaben führen dazu, dass Mieter zu viel gezahlte Miete nach einer Rüge zurückverlangen können — bei einer Rüge in den ersten 30 Monaten sogar rückwirkend ab Mietbeginn. Ein sauberer Mietspiegel-Bezug schafft Rechtssicherheit. Wer eine Wohnung als Kapitalanlage betrachtet, sollte die zulässige Miete in die Renditeplanung einbeziehen; eine erste Einschätzung liefert der <a href="/wohnen/mietrendite-rechner">Mietrendite-Rechner</a>. Wer die zulässige Miete von Anfang an korrekt ansetzt, vermeidet nicht nur Rückforderungen, sondern auch das Risiko, dass die Wohnung wegen einer offensichtlich überhöhten Miete schwerer zu vermieten ist.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Mietrechtsreform: beschlossen, aber noch nicht in Kraft',
        text: `${MIETREFORM_STAND} Für die Mietpreisbremse sind zwei Punkte wichtig. Erstens der Möbelzuschlag: Der Vermieter muss ihn vor Vertragsschluss von sich aus nennen, sonst gilt die Wohnung als unmöbliert. Er darf im Monat höchstens 1 % des Zeitwerts der Möbel betragen; bei voll möblierten Wohnungen gelten bis zu 10 % der Miete für die leere Wohnung als angemessen. Zweitens die Kurzzeitmiete: Ausgenommen ist sie nur noch bei einem besonderen, vorübergehenden Bedarf und für höchstens sechs Monate, mit Verlängerung zehn. Beides soll am ersten Tag des vierten Monats nach der Verkündung starten und nur für neue Verträge gelten. Ein Bußgeld für Verstöße gegen die Mietpreisbremse enthält das Gesetz nicht. Die vom Justizministerium eingesetzte Expertengruppe Mietrecht hat sich in ihrem Abschlussbericht vom 14.12.2026 darauf nicht einigen können.`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Die Mietpreisbremse begrenzt die Miete bei Neuvermietung auf höchstens 10 % über der ortsüblichen Vergleichsmiete — aber nur in Gebieten mit gültiger Landesverordnung und nur, wenn Sie aktiv werden. Prüfen Sie zuerst, ob Ihr Ort erfasst ist, dann die Vergleichsmiete im Mietspiegel und mögliche Ausnahmen. Liegt ein Verstoß vor, hilft eine qualifizierte Rüge in Textform; zurückfordern lässt sich die Überzahlung seit Mietbeginn, wenn Sie innerhalb von 30 Monaten rügen, sonst ab Zugang der Rüge. Die Verlängerung gilt bis Ende 2029. Dieser Rechner liefert eine erste Orientierung und ersetzt keine Rechtsberatung — bei einer strittigen Mieterhöhung sind der Deutsche Mieterbund, ein örtlicher Mieterverein oder eine Fachanwältin für Mietrecht die richtigen Ansprechpartner. Eine Mitgliedschaft im Mieterverein ist mit rund 50 bis 90 € im Jahr günstig und liefert Musterbriefe, Beratung und Rückhalt im Streitfall.',
      },
    ],
    quellen: [
      { titel: 'BGB § 556d – Zulässige Miethöhe bei Mietbeginn (gesetze-im-internet.de)', url: 'https://www.gesetze-im-internet.de/bgb/__556d.html' },
      { titel: 'BGB §§ 556e–556g – Ausnahmen, Vor-Mietzins, Auskunft & Rüge', url: 'https://www.gesetze-im-internet.de/bgb/__556g.html' },
      { titel: 'BGB § 549 – Auf Wohnraummietverhältnisse anwendbare Vorschriften (Ausnahmen)', url: 'https://www.gesetze-im-internet.de/bgb/__549.html' },
      MIETREFORM_QUELLE,
      { titel: 'Bundesjustizministerium – Abschlussbericht der Expertengruppe Mietrecht (14.12.2026)', url: 'https://www.bmjv.de/SharedDocs/Pressemitteilungen/DE/2026/1214_Miete.html' },
      { titel: 'Deutscher Bundestag – Mietpreisbremse bis 2029 verlängert (BT-Drs. 21/322 i.d.F. 21/631)', url: 'https://www.bundestag.de/dokumente/textarchiv/2025/kw26-de-mietpreisbremse-1084786' },
      { titel: 'Bundesregierung – Verlängerung der Mietpreisbremse (in Kraft 23.07.2025)', url: 'https://www.bundesregierung.de/breg-de/aktuelles/verlaengerung-mietpreisbremse-2350648' },
    ],
    affiliate: [
      { programId: 'ks-auxilia', context: 'mietpreisbremse' },
      { programId: 'cosmosdirekt', context: 'hausrat' },
    ],
  },
  {
    slug: 'poolkosten-rechner',
    letzteAktualisierung: '2026-12-22',
    titel: 'Poolkosten-Rechner',
    beschreibung: 'Jährliche Betriebskosten für Pool: Wasser, Strom, Chemie und Wartung — mit Heizung und Abdeckung.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Poolkosten-Rechner — Betriebskosten pro Jahr',
    metaDescription: 'Poolkosten berechnen: Jährliche Kosten für Wasser, Strom, Chemie und Wartung Ihres Pools — mit Heizung und Abdeckung.',
    keywords: ['poolkosten rechner', 'pool betriebskosten', 'pool strom kosten', 'pool chemie kosten', 'pool wärmepumpe kosten', 'pool wasser kosten', 'pool unterhalt', 'swimmingpool kosten jahr'],
    icon: '🏊',
    beispiel: 'Beispiel: 40 m³ Pool, ohne Heizung, mit Abdeckung, Mai–September → Wasser ≈ 192 €, Filterstrom ≈ 272 €, Chemie ≈ 240 €, Wartung ≈ 410 €. Gesamt ≈ 1.114 €/Jahr.',
    faq: [
      {
        frage: 'Was kostet ein Pool pro Jahr an Betriebskosten?',
        antwort: 'Die Spanne ist groß. Ein kleiner Aufstellpool (10 m³) ohne Heizung kostet etwa 300–500 € Betriebskosten pro Saison. Ein mittlerer Gartenpool (40 m³) ohne Heizung liegt bei rund 900–1.300 €. Mit Wärmepumpe kommen 200–400 € Heizstrom hinzu. Ein großer Pool (60 m³ und mehr) mit Heizung kann schnell 2.000–3.000 € pro Jahr kosten.',
      },
      {
        frage: 'Lohnt sich eine Wärmepumpe für den Pool?',
        antwort: 'Ja — wenn Sie die Saison verlängern möchten. Eine Poolwärmepumpe mit COP 5 erzeugt aus 1 kWh Strom etwa 5 kWh Wärme, das ist deutlich effizienter als Elektroheizstab (COP 1) oder Gas. Mit einer Abdeckung können Sie die Heizkosten nochmal um 30 % senken. Günstiger und völlig kostenfrei im Betrieb ist allerdings eine Solarheizung — sie braucht aber genügend Dach- oder Terrassenfläche und funktioniert nur bei Sonnenschein.',
      },
      {
        // W185: vorher „rund 250–400 € Chemie“; Rechner: 40 m³ × 7,50 €/m³ = 300 €, mit Abdeckung × 0,80 = 240 €.
        frage: 'Wie viel Chlor brauche ich für meinen Pool?',
        antwort: 'Als Richtwert: 1–3 g Chlor pro m³ Wasser pro Woche, bei starker Nutzung oder Hitze mehr. Wichtiger als die Menge ist der freie Chlorgehalt von 0,3–0,6 mg/l — mit Teststreifen oder digitalem Messgerät kontrollieren. Parallel muss der pH-Wert zwischen 7,0 und 7,4 liegen, sonst wirkt das Chlor nicht richtig. Ein gut gepflegter 40-m³-Pool kommt mit rund 240–300 € Chemie pro Saison aus (mit bzw. ohne Abdeckung, bei starker Nutzung mehr).',
      },
      {
        frage: 'Wie lange muss die Filterpumpe täglich laufen?',
        antwort: 'Faustregel: Das gesamte Poolvolumen sollte etwa 2-mal pro Tag durch den Filter laufen. Bei einem 40-m³-Pool und einer 10-m³/h-Pumpe sind das ca. 8 Stunden, mit einer kleineren 8-m³/h-Pumpe entsprechend ca. 10 Stunden. Übliche Laufzeit: 6–10 h. An heißen Tagen und bei intensiver Nutzung kann mehr sinnvoll sein, nachts weniger. Moderne Pumpen laufen mit variabler Drehzahl und passen sich automatisch an — das spart bis zu 60 % Strom.',
      },
      {
        frage: 'Kann ich den Pool auch mit Photovoltaik betreiben?',
        antwort: 'Ja, und das ist sehr effizient. Mit einem smarten Pool-Controller läuft die Filterpumpe dann, wenn die PV-Anlage genug Strom liefert — tagsüber und bei Sonne, also genau wenn der Pool ohnehin arbeiten soll. Eine Wärmepumpe profitiert ebenfalls stark, weil sie tagsüber direkt Solarstrom nutzt. Wer seinen Pool überwiegend mit eigenem Solarstrom betreibt, kann die laufenden Stromkosten auf 100–200 € pro Saison drücken.',
      },
      {
        frage: 'Lohnt sich die Investition in eine Abdeckung?',
        antwort: 'Fast immer. Eine einfache Solarfolie (80–150 €) reduziert Verdunstung, hält die Wärme, verkürzt die nötige Pumpenlaufzeit und senkt den Chemieverbrauch. Rollabdeckungen und Rollläden kosten 1.000–4.000 €, amortisieren sich aber bei einem mittleren Pool innerhalb von 3–5 Jahren. Zusätzlich: Abdeckungen sind eine wichtige Sicherheitsmaßnahme für Kinder und Haustiere.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Die laufenden Kosten werden oft unterschätzt',
        html: `<p>Ein eigener Pool im Garten ist verlockend — doch nach der Anschaffung folgen Jahr für Jahr <strong>Betriebskosten</strong>, die viele unterschätzen. Sie verteilen sich auf fünf Posten: Wasser (Befüllung plus Verdunstung), Filterstrom, eine optionale Heizung, Chemie zur Wasserpflege und Wartung. Dieser Rechner schlüsselt diese Posten für Ihre Poolgröße, Saisonlänge, Heizung und Abdeckung in eine Jahressumme auf — pro Jahr, pro Monat und pro Badetag.</p><p>Der größte Stromfresser im laufenden Betrieb ist die Filterpumpe, die täglich rund acht Stunden läuft. Wer wissen möchte, was die einzelnen Stromverbraucher im Haushalt insgesamt kosten, kann das mit dem <a href="/wohnen/stromkosten-rechner">Stromkosten-Rechner</a> einordnen. Die hier ausgewiesenen Beträge sind Richtwerte auf Basis durchschnittlicher Preise — der tatsächliche Bedarf hängt stark von Nutzung, Wetter und örtlichen Tarifen ab. Die einmalige Anschaffung des Pools selbst ist bewusst nicht enthalten; im Fokus stehen die jährlichen Folgekosten. Schon vor dem Kauf lohnt der Blick auf diese Zahlen — gerade bei steigenden Strompreisen ist die jährliche Belastung kein Nebenaspekt.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kostenanteile im 40-m³-Beispiel',
        werte: [
          { label: 'Wartung', wert: '410 € (37 %)', hinweis: 'Reinigung, Zubehör, Verschleiß' },
          { label: 'Filterstrom', wert: '272 € (24 %)', hinweis: 'Pumpe 8 h/Tag über die Saison' },
          { label: 'Chemie', wert: '240 € (22 %)', hinweis: 'pH, Chlor, Algizid — mit Abdeckung' },
          { label: 'Wasser', wert: '192 € (17 %)', hinweis: 'Befüllung plus Verdunstung' },
          { label: 'Gesamt pro Jahr', wert: '1.114 €', hinweis: '40 m³, ohne Heizung, mit Abdeckung, Mai–September' },
          { label: 'Pro Badetag', wert: '≈ 7 €', hinweis: '1.114 € verteilt auf die rund 153 Saisontage von Mai bis September' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahreskosten für einen 40-m³-Pool',
        schritte: [
          { label: 'Wasser', formel: '40 × 1,2 × 4 €', ergebnis: '192 €' },
          { label: 'Filterstrom (0,6-kW-Pumpe)', formel: '8 h × 0,6 × 153 Tage × 37 ct', ergebnis: '≈ 272 €' },
          { label: 'Heizung', formel: 'ohne Heizung', ergebnis: '0 €' },
          { label: 'Chemie (mit Abdeckung)', formel: '40 × 7,50 × 0,80', ergebnis: '240 €' },
          { label: 'Wartung', formel: '250 € + 40 × 4 €', ergebnis: '410 €' },
          { label: 'Gesamt pro Jahr', formel: '192 + 272 + 240 + 410', ergebnis: '1.114 €' },
        ],
        fazit: 'Ein 40-m³-Pool ohne Heizung, aber mit Abdeckung, kostet über die Saison Mai bis September rund 1.114 € im Jahr. Den größten Anteil hat überraschend die Wartung mit 410 €, gefolgt vom Filterstrom mit 272 € und der Chemie mit 240 €. Das Wasser schlägt mit 192 € zu Buche — der Pool wird einmal befüllt, und über die Saison werden etwa 20 % des Volumens nachgefüllt. Würde man heizen, käme der mit Abstand teuerste Posten hinzu. Die Abdeckung senkt hier die Chemie um 20 % (von 300 auf 240 €). Gerechnet wird mit 37 ct/kWh Strom und 4 € pro Kubikmeter Wasser.',
      },
      {
        typ: 'tabelle',
        titel: 'Die fünf Kostenposten und ihre Einflüsse',
        kopf: ['Posten', 'Berechnung', 'Haupteinflüsse'],
        zeilen: [
          ['Wasser', 'Volumen × 1,2 × Wasserpreis', 'Größe, Wasserpreis'],
          ['Filterstrom', '8 h × Pumpe (kW) × Saisontage × Strompreis', 'Größe, Saison, Strompreis'],
          ['Heizung', '~3–6 kWh/Tag × Saisontage (Wärmepumpe)', 'Heizart, Saison, Abdeckung'],
          ['Chemie', '7,50 €/m³ (× 0,80 mit Abdeckung)', 'Größe, Abdeckung'],
          ['Wartung', '250 € + 4 €/m³', 'Größe'],
        ],
        fussnote: 'Die Pumpenleistung richtet sich nach der Poolgröße: unter 25 m³ rund 0,4 kW, bis 50 m³ etwa 0,6 kW, darüber 0,9 kW. Filterstrom und Heizung hängen direkt von der Saisonlänge ab, weil sie täglich anfallen; Wasser, Chemie und Wartung sind in der Modellrechnung dagegen weitgehend saisonunabhängig. Die Heizung ist optional, aber der mit Abstand größte Hebel nach oben — ohne Heizung bleibt der Pool günstiger, dafür ist das Wasser erst im Hochsommer richtig warm. Der Wasserbedarf von 120 % des Volumens deckt die einmalige Befüllung plus etwa 20 % Nachfüllen für Verdunstung über die Saison ab. Alle Werte sind Richtgrößen für einen typischen Privatpool.',
      },
      {
        typ: 'statistik',
        titel: 'Was die Abdeckung spart',
        werte: [
          { label: 'Chemie', wert: '−20 %', hinweis: '300 € → 240 € im Beispiel' },
          // W185: vorher 220 € → 154 € (32 ct/kWh); PoolkostenRechner.tsx rechnet mit der SSOT 37 ct:
          // 40 m³, Mai–Sep: 4,5 kWh × 153 = 688,5 kWh × 0,37 = 254,75 € → × 0,70 = 178,32 €.
          { label: 'Heizkosten', wert: '−30 %', hinweis: 'z. B. 255 € → 178 € mit Wärmepumpe; weniger Wärmeverlust nachts' },
          { label: 'Verdunstung', wert: 'bis −90 %', hinweis: 'deutlich weniger Wasser nachfüllen' },
          { label: 'Filterlaufzeit', wert: 'kürzer', hinweis: 'weniger Laub und Schmutz im Wasser' },
          { label: 'Sicherheit', wert: 'zusätzlich', hinweis: 'feste Abdeckungen schützen Kinder und Tiere' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Die Filterpumpe ist der heimliche Stromfresser',
        text: 'Die Filterpumpe muss laufen, damit das Wasser sauber und keimfrei bleibt — typischerweise rund acht Stunden am Tag über die gesamte Saison. Als Dauerläufer summiert sie sich schnell: Im 40-m³-Beispiel sind es über fünf Monate rund 734 Kilowattstunden und damit etwa 272 € allein für den Filterbetrieb. Zwei Hebel senken diese Kosten spürbar. Erstens eine energieeffiziente Umwälzpumpe mit Frequenzregelung, die mit variabler Drehzahl läuft und bis zu 60 % weniger Strom braucht als eine einfache Pumpe. Zweitens eine bedarfsgerechte Laufzeit: Die Faustregel lautet, das gesamte Poolvolumen etwa zweimal täglich umzuwälzen — an kühlen Tagen oder bei wenig Nutzung genügt oft weniger. Eine Zeitschaltuhr oder ein smarter Controller automatisiert das, ohne dass die Wasserqualität leidet. Wichtig ist nur, die Umwälzung nicht zu stark zu kürzen: Steht das Wasser zu lange, vermehren sich Algen, und die eingesparten Stromkosten zahlt man über mehr Chemie und Reinigung wieder drauf. Die richtige Balance aus Laufzeit und Wasserqualität ist daher der eigentliche Spar-Schlüssel.',
      },
      {
        typ: 'tabelle',
        titel: 'Heizoptionen im Überblick',
        kopf: ['Heizart', 'Effizienz / Kosten', 'Hinweis'],
        zeilen: [
          ['Keine Heizung', '0 € Betrieb', 'kürzere Badesaison, ab ca. Juni warm'],
          // W185: vorher „~220 €/Saison im Beispiel“ (32 ct, ohne Abdeckung); Beispiel hat Abdeckung → 178 €, ohne 255 €.
          ['Wärmepumpe', 'effizient (COP ~5), im Beispiel ~178 €/Saison mit Abdeckung (ohne ~255 €)', 'die beliebteste Lösung'],
          ['Elektro-Direktheizung', 'teuer (COP 1, 1 kWh Strom = 1 kWh Wärme)', 'nur für kurzes Aufheizen'],
          ['Solarabsorber', 'Betrieb nahezu 0 €', 'wetterabhängig, braucht Fläche'],
        ],
        fussnote: 'Die Heizung ist optional, aber der teuerste Einzelposten, sobald sie genutzt wird. Am wirtschaftlichsten arbeitet eine Wärmepumpe: Mit einem COP von etwa 5 macht sie aus einer Kilowattstunde Strom rund fünf Kilowattstunden Wärme — ein Elektro-Heizstab braucht für dieselbe Wärme die fünffache Strommenge. Ein Solarabsorber nutzt kostenlose Sonnenwärme und verursacht im Betrieb kaum Kosten, liefert aber nur bei Sonnenschein. In jedem Fall senkt eine Abdeckung die Heizkosten um rund 30 %, weil nachts weniger Wärme verloren geht. Ein Elektro-Heizstab ist nur für kurzes Nachheizen sinnvoll; wer den Pool dauerhaft warm halten will, fährt mit der Wärmepumpe oder dem Solarabsorber deutlich günstiger. Auch die Zieltemperatur zählt: Jedes Grad mehr kostet spürbar zusätzliche Energie.',
      },
      {
        typ: 'statistik',
        titel: 'Saisonlänge treibt die laufenden Stromkosten',
        werte: [
          { label: 'Mai–September (153 Tage)', wert: '≈ 272 €', hinweis: 'Filterstrom im 40-m³-Beispiel' },
          { label: 'April–Oktober (214 Tage)', wert: '≈ 380 €', hinweis: 'längere Saison, mehr Pumpenbetrieb' },
          { label: 'Ganzjährig (365 Tage)', wert: '≈ 648 €', hinweis: 'nur Filterstrom gerechnet, ganz ohne Heizung' },
          { label: 'Saisonunabhängig', wert: 'Wasser, Chemie, Wartung', hinweis: 'bleiben weitgehend gleich' },
          { label: 'Mit Heizung', wert: 'zusätzlich', hinweis: 'auch die Heizkosten steigen mit jedem Saisontag' },
        ],
      },
      {
        typ: 'text',
        titel: 'Erstinvestition gegen laufende Folgekosten',
        html: `<p>Die Anschaffung und der Betrieb eines Pools sind zwei getrennte Themen. Bei der <strong>Erstinvestition</strong> reicht die Spanne von wenigen Hundert Euro für einen einfachen Aufstellpool über einige Tausend für einen Stahlwandpool bis weit über 50.000 € für ein gemauertes oder betoniertes Einbaubecken. Dieser Rechner betrachtet bewusst nur die <strong>laufenden Jahreskosten</strong> — die Anschaffung bleibt außen vor, weil sie einmalig und höchst individuell ist.</p><p>Wichtig ist, beides zusammen zu denken: Ein günstiges Becken kann durch Heizung, Filterstrom und Chemie über die Jahre teurer werden als gedacht. Gerade die Heizung ist der größte laufende Hebel — eine effiziente Wärmepumpe rechnet sich gegenüber einem Elektro-Heizstab oft schnell. Wer eine solche Anschaffung plant, kann ihre Wirtschaftlichkeit mit dem <a href="/wohnen/waermepumpen-rechner">Wärmepumpen-Rechner</a> abschätzen. So fließt nicht nur der Kaufpreis, sondern auch der Betrieb in die Entscheidung ein. Als grobe Orientierung gilt: Ein kleiner Aufstellpool ohne Heizung bleibt pro Saison niedrig dreistellig, während ein großer, beheizter Pool schnell 2.000 bis 3.000 € im Jahr verschlingt — über die Lebensdauer oft mehr als der Anschaffungspreis eines günstigen Beckens.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'So senken Sie die Poolkosten',
        punkte: [
          'Eine Abdeckung nutzen — sie spart gleichzeitig Wasser, Chemie und Heizenergie und ist der größte Einzelhebel.',
          'Eine energieeffiziente Umwälzpumpe mit variabler Drehzahl statt einer einfachen Dauerlaufpumpe einsetzen.',
          'Die Pumpenlaufzeit bedarfsgerecht einstellen, statt sie pauschal rund um die Uhr laufen zu lassen.',
          'Die Saison bewusst wählen — jede zusätzliche Woche verlängert Filter- und Heizkosten.',
          'Beim Heizen auf Wärmepumpe oder Solarabsorber setzen statt auf eine teure Elektro-Direktheizung.',
          'Wasser sparsam einsetzen und mit Abdeckung die Verdunstung gering halten.',
          'Wartung und Wasserpflege selbst übernehmen, um Servicekosten zu sparen.',
          'Die Zieltemperatur niedrig halten — jedes Grad mehr kostet spürbar zusätzliche Heizenergie.',
          'Vorhandenen Solarstrom nutzen und Pumpe sowie Wärmepumpe bevorzugt am Tag laufen lassen.',
        ],
      },
      {
        typ: 'text',
        titel: 'Den Pool mit eigenem Solarstrom betreiben',
        html: `<p>Filter- und Wärmepumpe laufen vor allem tagsüber — genau dann, wenn eine <strong>Photovoltaik-Anlage</strong> Strom liefert. Wer eigenen Solarstrom nutzt, kann die laufenden Stromkosten des Pools daher drastisch senken. Ein smarter Pool-Controller lässt die Filterpumpe bevorzugt dann laufen, wenn genug Solarstrom vorhanden ist, sodass oft nur ein kleiner Rest aus dem Netz kommt.</p><p>In Kombination mit einer Wärmepumpe und einer Abdeckung wird ein sonnenreicher Haushaltspool fast zum Nullkostenpool im Stromverbrauch. Ob sich eine PV-Anlage für den eigenen Haushalt — Pool inklusive — rechnet, lässt sich mit dem <a href="/wohnen/photovoltaik-rechner">Photovoltaik-Rechner</a> durchspielen. Der Pool ist dabei ein idealer Tagverbraucher, weil er den Solarstrom nutzt, wenn er ohnehin anfällt, statt ihn günstig ins Netz einzuspeisen. So sinkt nicht nur die Pool-Stromrechnung, sondern auch die Amortisationszeit der Anlage. Ein Batteriespeicher ist dafür nicht zwingend nötig, da Pumpe und Heizung ohnehin meist tagsüber laufen, wenn die Sonne scheint — die zeitliche Überschneidung von Erzeugung und Verbrauch ist hier der entscheidende Vorteil.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte, keine Garantie',
        text: `Die berechneten Kosten sind Richtwerte auf Basis durchschnittlicher Preise — insbesondere des mittleren Haushaltsstrompreises von 37 ct/kWh nach der BDEW-Strompreisanalyse ${BDEW_STAND}. Ihr tatsächlicher Tarif kann erheblich abweichen, ebenso der örtliche Wasserpreis. Auch der Wasser- und Chemiebedarf hängt stark von Nutzung, Wetter, Besucherzahl und Pflegegewohnheiten ab und schwankt von Saison zu Saison. Nicht enthalten sind die Erstinvestition in den Pool und seine Technik sowie größere Reparaturen, Reinvestitionen oder Versicherungen. Das Ergebnis dient der Orientierung über die Größenordnung der jährlichen Folgekosten und ist eine unverbindliche Schätzung, kein verbindlicher Kostenplan. Bei Salzwasser-Elektrolyse oder anderen Pflegesystemen verschieben sich die Chemiekosten gegenüber dem hier angesetzten Standard zusätzlich, und auch die Pumpentechnik oder eine ungewöhnliche Beckenform können vom Modell abweichen. Für eine genaue Kalkulation lohnt der Blick auf die eigenen Strom- und Wasserrechnungen. Auch die jeweils gewählte Heizart, die Zieltemperatur und das individuelle Badeverhalten verändern das Ergebnis deutlich — sehen Sie die Jahressumme daher als Größenordnung, nicht als exakte Rechnung.`,
      },
    ],
    quellen: [
      { titel: `BDEW-Strompreisanalyse ${BDEW_STAND}`, hinweis: `Durchschnittlicher Haushaltsstrompreis ${BDEW_GENAU} ct/kWh, gerechnet mit gerundet ${getStrompreis('durchschnitt_bdew')} ct; Grundlage der Filter- und Heizstromkosten.` },
      { titel: 'Pool-Betriebskosten (Praxis-Richtwerte)', hinweis: 'Abdeckung spart ~30 % Heizenergie und ~20 % Chemie; Filterpumpe ~8 h/Tag; Wasser-Nachfüllbedarf ~20 % des Volumens.' },
      { titel: 'Poolkosten-Methodik', hinweis: 'Jahreskosten = Wasser (Vol × 1,2 × Preis) + Filterstrom (8 h × Pumpe kW × Tage × Strompreis) + Heizung + Chemie (7,50 €/m³) + Wartung (250 € + 4 €/m³). Richtwerte ohne Erstinvestition.' },
    ],
  },
  {
    slug: 'vorfaelligkeitsentschaedigung-rechner',
    letzteAktualisierung: '2026-06-28',
    titel: 'Vorfälligkeitsentschädigung-Rechner',
    beschreibung: 'Vorfälligkeitsentschädigung berechnen: Geschätzte Kosten bei vorzeitiger Kreditablösung nach der Aktiv-Passiv-Methode.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Vorfälligkeitsentschädigung — VFE berechnen',
    metaDescription: 'Vorfälligkeitsentschädigung berechnen: VFE bei vorzeitiger Kreditablösung kostenlos schätzen — mit 10-Jahres-Sonderkündigungsrecht.',
    keywords: ['vorfälligkeitsentschädigung berechnen', 'vfe rechner', 'kredit ablösen', 'baufinanzierung vorzeitig kündigen', 'aktiv passiv methode', '10 jahre sonderkündigungsrecht', '§ 489 bgb', 'umschuldung', 'restschuld ablösen'],
    icon: '🏦',
    beispiel: 'Restschuld 150.000 €, Vertragszins 2,5 %, Marktzins 3,5 %, Restlaufzeit 5 Jahre → Zinsmarge −1 % (Marktzins über Vertragszins → kein Zinsschaden, keine VFE). Umgekehrt bei Vertragszins 4,0 % und Marktzins 2,5 % → Zinsmarge 1,5 % × 150.000 × 5 × 0,85 ≈ 9.562 € + 300 € Gebühr.',
    faq: [
      {
        frage: 'Was ist eine Vorfälligkeitsentschädigung?',
        antwort: 'Die Vorfälligkeitsentschädigung (VFE) ist der finanzielle Ausgleich, den eine Bank verlangen darf, wenn Sie Ihr Immobiliendarlehen vor Ablauf der Zinsbindung zurückzahlen. Rechtsgrundlage ist § 490 BGB. Die Bank entschädigt sich damit für entgangene Zinseinnahmen, weil sie das Geld zum (meist niedrigeren) aktuellen Marktzins wieder anlegen muss. Bei einer Ablösung über das gesetzliche Sonderkündigungsrecht nach § 489 BGB fällt dagegen keine VFE an.',
      },
      {
        frage: 'Wie wird die VFE berechnet?',
        antwort: 'Banken verwenden die sogenannte Aktiv-Passiv-Methode: Sie vergleichen den Zinsertrag aus Ihrem Darlehen mit dem Zinsertrag einer Wiederanlage zum aktuellen Marktzins (z. B. Hypothekenpfandbriefe). Die Differenz ist der Zinsschaden. Davon werden ersparte Verwaltungs- und Risikokosten abgezogen — in der Praxis meist pauschal mit dem Faktor 0,85. Zusätzlich fällt eine Bearbeitungsgebühr von 200 bis 400 € an. Die exakte Berechnung berücksichtigt auch die vertraglich vereinbarte Tilgung und Sondertilgungsrechte.',
      },
      {
        frage: 'Wann muss ich gar keine VFE zahlen?',
        antwort: 'In mehreren Fällen: (1) Wenn der aktuelle Marktzins über Ihrem Vertragszins liegt — dann hat die Bank keinen Zinsschaden. (2) Nach 10 Jahren Zinsbindung durch das Sonderkündigungsrecht nach § 489 BGB (6 Monate Frist). (3) Bei fehlerhaften Widerrufsbelehrungen im Kreditvertrag, die ggf. den Widerruf auch Jahre später ermöglichen. (4) In bestimmten Härtefällen wie schwerer Krankheit, Arbeitslosigkeit oder berechtigtem Verkaufsinteresse — hier müssen Sie aber konkret mit der Bank verhandeln.',
      },
      {
        frage: 'Was ist das 10-Jahres-Sonderkündigungsrecht?',
        antwort: 'Nach § 489 Abs. 1 Nr. 2 BGB dürfen Darlehensnehmer jeden Immobilienkredit 10 Jahre nach vollständiger Auszahlung mit einer Frist von 6 Monaten kündigen — ohne Vorfälligkeitsentschädigung. Das Recht ist gesetzlich unabdingbar, es kann also nicht vertraglich ausgeschlossen werden. Die 10 Jahre laufen ab Valutierung (Auszahlung), nicht ab Vertragsabschluss. Prüfen Sie vor jeder Umschuldung zuerst, ob dieses Recht für Sie schon zur Verfügung steht — es ist der mit Abstand günstigste Ausstiegsweg.',
      },
      {
        frage: 'Lohnt sich eine Umschuldung trotz Vorfälligkeitsentschädigung?',
        antwort: 'Nur wenn die Zinsersparnis über die Restlaufzeit die VFE plus Umschuldungsnebenkosten deutlich übersteigt. Faustregel: Zinsdifferenz von mindestens 1 Prozentpunkt, Restlaufzeit von mindestens 3 Jahren. Beispielrechnung: Bei 150.000 € Restschuld und 1 % niedrigerem Zins sparen Sie ca. 1.500 € pro Jahr an Zinsen. Eine VFE von 8.000 € rechnet sich dann erst nach etwa 5–6 Jahren. Unser Rechner liefert die VFE-Schätzung, mit dem Baufinanzierungsrechner können Sie die neue Rate gegenrechnen.',
      },
      {
        frage: 'Kann die Bank die VFE frei berechnen?',
        antwort: 'Nein. Der Bundesgerichtshof hat in mehreren Urteilen (u. a. XI ZR 388/14) klare Vorgaben gemacht. Die Bank muss von der Zinsschadenssumme die ersparten Verwaltungskosten, das ersparte Risiko und die Möglichkeit von Sondertilgungen abziehen. Eine zu hoch berechnete VFE ist nicht selten. Lassen Sie sich die Berechnung immer schriftlich aufschlüsseln. Die Verbraucherzentrale bietet günstige Prüfungen an, mit denen sich oft mehrere Tausend Euro sparen lassen. Im Streitfall hilft ein Fachanwalt für Bankrecht weiter.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist eine Vorfälligkeitsentschädigung?',
        html: `<p>Wer ein Immobiliendarlehen <strong>vor Ablauf der Zinsbindung</strong> zurückzahlt, muss der Bank meist eine <strong>Vorfälligkeitsentschädigung</strong> (VFE) zahlen. Der Gedanke dahinter: Die Bank hat mit einem festen Zinssatz über eine bestimmte Laufzeit kalkuliert. Wird der Kredit vorzeitig abgelöst, muss sie das Geld zu den aktuellen Konditionen neu anlegen — liegen die unter Ihrem Vertragszins, entgehen ihr Zinseinnahmen. Genau diesen Zinsschaden darf sie nach § 502 BGB ersetzt verlangen, allerdings nur, wenn die Rückzahlung auf einem berechtigten Interesse beruht, etwa einem Immobilienverkauf.</p><p>Dieser Rechner schätzt die VFE nach der vereinfachten Aktiv-Passiv-Methode und ist bewusst eine <strong>grobe Orientierung</strong> — die echte Bankabrechnung kann abweichen. Die laufende Rate Ihrer Finanzierung kalkulieren Sie mit dem <a href="/wohnen/baufinanzierung-rechner">Baufinanzierungs-Rechner</a>. Wichtig zu wissen: Seit dem Umfeld steigender Zinsen ab 2022 ist die VFE in vielen Fällen sogar null, weil der Marktzins über dem alten Vertragszins liegt — eine kurze Prüfung lohnt sich daher immer zuerst.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'VFE-Schätzung Schritt für Schritt',
        schritte: [
          { label: 'Restschuld', formel: 'aktueller Stand', ergebnis: '150.000 €' },
          { label: 'Zinsmarge', formel: 'Vertragszins 4,0 % − Marktzins 2,5 %', ergebnis: '1,5 %' },
          { label: 'Jährlicher Zinsschaden', formel: '150.000 € × 1,5 %', ergebnis: '2.250 €' },
          { label: 'Über 5 Jahre Restlaufzeit', formel: '2.250 € × 5', ergebnis: '11.250 €' },
          { label: 'Abzüglich 15 % (Risiko/Verwaltung)', formel: '11.250 € × 0,85', ergebnis: '9.562,50 €' },
          { label: 'Plus Bearbeitungsgebühr', formel: '+ 300 €', ergebnis: '9.862,50 €' },
        ],
        fazit: 'Die Bank verliert für jedes Jahr der Restlaufzeit die Differenz zwischen Ihrem Vertragszins und dem aktuellen Marktzins — hier 1,5 % auf 150.000 €, also 2.250 € pro Jahr. Über die fünf Jahre Restlaufzeit summiert sich das auf 11.250 €. Davon zieht die Bank ersparte Verwaltungs- und Risikokosten ab (in dieser Näherung pauschal 15 %), sodass rund 9.562 € bleiben; mit der Bearbeitungsgebühr ergeben sich etwa 9.862,50 €. Wichtig: Das ist eine grobe Schätzung. Die echte Abrechnung rechnet mit dem sinkenden Restschuldverlauf, einer Barwert-Abzinsung und der konkreten Wiederanlagerendite — sie kann daher abweichen. Läge der Marktzins bei oder über den 4,0 % Vertragszins, wäre die Zinsmarge null oder negativ und es fiele überhaupt keine Vorfälligkeitsentschädigung an.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Wann gar keine VFE anfällt',
        text: 'In mehreren Fällen darf die Bank keine Vorfälligkeitsentschädigung verlangen. Erstens, wenn der aktuelle Marktzins über Ihrem Vertragszins liegt — dann hat die Bank keinen Zinsschaden, sondern könnte das Geld sogar günstiger neu verleihen. Zweitens nach dem 10-Jahres-Sonderkündigungsrecht des § 489 Abs. 1 Nr. 2 BGB, das ab vollständiger Auszahlung greift. Drittens, wenn die Pflichtangaben im Vertrag unzureichend sind (§ 502 Abs. 2 Nr. 2 BGB) — dann entfällt der Anspruch vollständig. Viertens bei Rückzahlung aus einer vertraglich vorgesehenen Restschuldversicherung. Fünftens, wenn die Bank selbst kündigt, etwa bei Zahlungsverzug — dann fallen nur Verzugszinsen an. Und sechstens bei variablem Zins oder bereits abgelaufener Zinsbindung, weil es dann keine geschützte Zinserwartung mehr gibt. Manche Banken versuchen dennoch, eine pauschale Bearbeitungsgebühr durchzusetzen — auch das ist rechtlich häufig angreifbar und sollte nicht ungeprüft akzeptiert werden.',
      },
      {
        typ: 'vergleich',
        titel: 'Immobiliardarlehen gegen Allgemein-Verbraucherdarlehen',
        spalteA: 'Immobiliardarlehen (Baukredit)',
        spalteB: 'Allgemein-Verbraucherdarlehen (Ratenkredit)',
        zeilen: [
          { kriterium: 'Obergrenze (Cap)', a: 'kein €-Cap', b: '1 % der Restschuld (> 1 J), 0,5 % (≤ 1 J)' },
          { kriterium: 'Berechnung', a: 'Aktiv-Passiv-Methode, „angemessen"', b: 'gedeckelt nach § 502 Abs. 3 BGB' },
          { kriterium: 'Beispiel 150.000 €', a: 'frei, hier ~9.862 € (Näherung)', b: 'maximal 1.500 € (1 %)' },
          { kriterium: 'Rechtsgrundlage', a: '§ 502 Abs. 1 BGB, BGH XI ZR 388/14', b: '§ 502 Abs. 3 BGB' },
          { kriterium: 'Typischer Fall', a: 'Hauskauf, Anschlussfinanzierung', b: 'Auto, Möbel, Konsum' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Aktiv-Passiv- gegen Aktiv-Aktiv-Methode',
        spalteA: 'Aktiv-Passiv-Methode',
        spalteB: 'Aktiv-Aktiv-Methode',
        zeilen: [
          { kriterium: 'Wiederanlage', a: 'in Kapitalmarkttitel (Pfandbriefe)', b: 'als neues Darlehen ausgereicht' },
          { kriterium: 'Vergleich', a: 'Vertragszins ↔ Wiederanlagerendite', b: 'Vertragszins ↔ neuer Kreditzins' },
          { kriterium: 'Praxis', a: 'von den meisten Banken genutzt', b: 'seltener' },
          { kriterium: 'Status', a: 'vom BGH gebilligt', b: 'vom BGH gebilligt' },
          { kriterium: 'Tendenz', a: 'meist etwas höher', b: 'meist etwas niedriger' },
        ],
      },
      {
        typ: 'text',
        titel: 'Wie die Aktiv-Passiv-Methode den Zinsschaden ermittelt',
        html: `<p>Die <strong>Aktiv-Passiv-Methode</strong> ist die in der Praxis maßgebliche Berechnungsart und vom Bundesgerichtshof gebilligt. Sie stellt zwei Zahlungsströme gegenüber: Auf der Aktiv-Seite stehen die Zinsen, die die Bank über die Restlaufzeit von Ihnen erhalten hätte; auf der Passiv-Seite die Erträge, die sie erzielt, wenn sie das zurückgezahlte Geld in laufzeitgleiche Hypothekenpfandbriefe anlegt. Die Differenz beider Barwerte ist der eigentliche Zinsschaden.</p><p>Korrekt gerechnet wird dabei der <strong>sinkende Restschuldverlauf</strong> berücksichtigt — die Restschuld nimmt durch die laufende Tilgung ab, also auch der entgangene Zins — und die künftigen Beträge werden auf den heutigen Barwert abgezinst. Von der Summe zieht die Bank ersparte Verwaltungskosten und das ersparte Ausfallrisiko ab. Dieser Rechner vereinfacht den Barwertvergleich zu einer Jahresbetrachtung; die exakte Abrechnung der Bank ist komplexer und sollte stets nachgerechnet werden.</p>`,
      },
      {
        typ: 'text',
        titel: 'Der 10-Jahres-Hebel nach § 489 BGB',
        html: `<p>Der wichtigste Spartipp steckt in <strong>§ 489 Abs. 1 Nr. 2 BGB</strong>: Jeden Immobilienkredit dürfen Sie zehn Jahre nach der vollständigen Auszahlung mit einer Frist von sechs Monaten kündigen — und zwar <strong>entschädigungsfrei</strong>. Es fällt keinerlei Vorfälligkeitsentschädigung an, Sie zahlen nur die Restschuld. Dieses Recht ist gesetzlich unabdingbar und lässt sich vertraglich nicht ausschließen. Die zehn Jahre laufen ab Valutierung, nicht ab Vertragsabschluss.</p><p>Dieser Zeitpunkt ist zugleich die Obergrenze der ersatzfähigen Zinserwartung: Nach dem BGH-Urteil XI ZR 75/23 vom 03.12.2024 darf die VFE nicht über den frühestmöglichen entschädigungsfreien Ausstieg hinaus gerechnet werden. Wer länger als zehn Jahre gebunden ist und über eine Umschuldung nachdenkt, sollte zuerst diesen Termin prüfen und die Zinsen mit dem <a href="/finanzen/zinsrechner">Zinsrechner</a> gegenrechnen — oft lohnt es, die wenigen Monate bis zum Stichtag abzuwarten. Maßgeblich ist das Datum der letzten Teilauszahlung: Bei einem Neubau, der in Raten ausgezahlt wurde, beginnt die Zehnjahresfrist erst mit der vollständigen Valutierung, nicht mit der ersten Teilzahlung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Volle VFE gegen erfolgreiche Anfechtung',
        spalteA: 'VFE wird voll fällig',
        spalteB: 'Anspruch entfällt',
        zeilen: [
          { kriterium: 'Betrag (Beispiel)', a: '~9.862 €', b: '0 €' },
          { kriterium: 'Voraussetzung', a: 'Vertrag und Berechnung korrekt', b: 'Pflichtangaben unzureichend (§ 502 Abs. 2 Nr. 2)' },
          { kriterium: 'Weitere Gründe', a: '—', b: 'fehlerhafte Widerrufsbelehrung, Banken-Kündigung' },
          { kriterium: 'Prüfung', a: 'Abrechnung dennoch kontrollieren', b: 'durch Verbraucherzentrale/Anwalt belegen' },
          { kriterium: 'Wirkung', a: 'Zahlung in voller Höhe', b: 'komplette Ersparnis' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Häufige Fehler in VFE-Abrechnungen',
        text: 'VFE-Forderungen sind oft zu hoch — eine Prüfung lohnt sich. Typische Fehler: Die Bank rechnet den Zinsschaden über die gesamte Restlaufzeit, obwohl der frühestmögliche entschädigungsfreie Ausstieg (Ende der Zinsbindung oder das 10-Jahres-Recht) früher liegt. Häufig fehlen oder stimmen die gesetzlich vorgeschriebenen Berechnungsangaben im Vertrag nicht, was den Anspruch ganz entfallen lassen kann. Auch vereinbarte Sondertilgungsrechte, die den Zinsschaden mindern, werden gern übergangen, ebenso ersparte Verwaltungs- und Risikokosten. Die Verbraucherzentrale bietet eine günstige Prüfung der VFE-Abrechnung gegen eine feste Gebühr an; nicht selten lassen sich so mehrere tausend Euro sparen. Lassen Sie sich die Forderung immer schriftlich und nachvollziehbar aufschlüsseln, bevor Sie zahlen.',
      },
      {
        typ: 'checkliste',
        titel: 'Die VFE-Abrechnung der Bank prüfen',
        punkte: [
          'Wurde der Zinsschaden nur bis zum frühestmöglichen Ausstieg gerechnet, nicht über die volle Laufzeit?',
          'Ist der sinkende Restschuldverlauf berücksichtigt, nicht die konstante Anfangs-Restschuld?',
          'Wurden die künftigen Beträge auf den heutigen Barwert abgezinst?',
          'Sind ersparte Verwaltungskosten und das ersparte Risiko abgezogen?',
          'Wurden vereinbarte Sondertilgungsrechte zugunsten des Kreditnehmers angesetzt?',
          'Stimmt der Wiederanlagezins mit der laufzeitgleichen Pfandbriefrendite überein?',
          'Enthält der Vertrag alle gesetzlichen Pflichtangaben — sonst entfällt der Anspruch ganz?',
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor der vorzeitigen Ablösung prüfen',
        punkte: [
          'Läuft die Zinsbindung noch, oder ist sie bereits abgelaufen (dann keine VFE)?',
          'Sind seit der vollständigen Auszahlung schon zehn Jahre vergangen (§ 489 BGB)?',
          'Besteht ein berechtigtes Interesse an der Rückzahlung, etwa ein Immobilienverkauf (§ 500 Abs. 2)?',
          'Enthält der Vertrag alle gesetzlichen Pflichtangaben zur VFE-Berechnung?',
          'Wurden vereinbarte Sondertilgungsrechte berücksichtigt?',
          'Die schriftliche VFE-Abrechnung der Bank anfordern und nachrechnen lassen.',
          'Die VFE der erwarteten Zinsersparnis und allen Umschuldungsnebenkosten gegenüberstellen.',
          'Im Zweifel die Verbraucherzentrale oder einen Fachanwalt für Bankrecht einschalten.',
        ],
      },
      {
        typ: 'text',
        titel: 'Wann sich die Ablösung trotz VFE lohnt',
        html: `<p>Eine vorzeitige Ablösung lohnt sich nur, wenn der Vorteil größer ist als die VFE samt Nebenkosten. Drei typische Anlässe: der <strong>Immobilienverkauf</strong> (die VFE wird meist direkt vom Erlös abgezogen), die <strong>Umschuldung</strong> bei deutlich gesunkenem Zins — die allerdings selten aufgeht, weil die VFE den Zinsvorteil oft auffrisst — und der Einsatz von <strong>Eigenmitteln</strong> aus Erbschaft oder Bonus. Faustregel: erst ab etwa einem Prozentpunkt Zinsdifferenz und mindestens drei Jahren Restlaufzeit genauer rechnen.</p><p>Stellen Sie die VFE immer der Zinsersparnis über die Restlaufzeit gegenüber. Beim Verkauf einer Kapitalanlage gehört die VFE in die Gesamtrechnung — der <a href="/wohnen/mietrendite-rechner">Mietrendite-Rechner</a> hilft bei der Bewertung, und die Kauf- beziehungsweise Verkaufsnebenkosten ordnet der <a href="/wohnen/grunderwerbsteuer-rechner">Grunderwerbsteuer-Rechner</a> ein. In den ersten zehn Jahren kann die VFE zudem gemindert werden, wenn ein berechtigter Grund zum Verkauf vorliegt — etwa ein berufsbedingter Umzug, eine Trennung oder eine ernste Erkrankung; das ist im Einzelfall mit der Bank zu verhandeln.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Wie genau ist diese Schätzung?',
        text: 'Dieser Rechner nutzt eine vereinfachte Aktiv-Passiv-Näherung: Er rechnet mit nur einem Marktzins, einem pauschalen Abschlag von 15 % für ersparte Kosten und einer Pauschalgebühr von 300 €. Nicht abgebildet sind die Abzinsung auf den Barwert, der genaue Verlauf der sinkenden Restschuld, eine separate Pfandbrief-Rendite, der Eingang von Sondertilgungsrechten und die Deckelung der Zinserwartung auf den frühestmöglichen Ausstieg. Die echte Bankabrechnung kann daher abweichen — meist liegt sie in einer ähnlichen Größenordnung, im Einzelfall aber höher oder niedriger. Verstehen Sie das Ergebnis als Orientierung für die Entscheidung, ob sich eine genaue Prüfung lohnt, nicht als verbindliche Berechnung. Für die rechtsverbindliche Höhe ist allein die nachvollziehbar aufgeschlüsselte Abrechnung der Bank maßgeblich — und auch die kann fehlerhaft sein und gehört kontrolliert. Tendenziell liegt diese vereinfachte Schätzung eher am oberen Rand, weil sie weder die Abzinsung noch die mit der Zeit sinkende Restschuld einrechnet — beides würde den ausgewiesenen Betrag in der Praxis meist etwas verringern.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kurzfazit',
        text: 'Eine Vorfälligkeitsentschädigung entsteht nur bei fester Zinsbindung, einer positiven Zinsmarge (Vertragszins über Marktzins) und innerhalb der ersten zehn Jahre nach Auszahlung. Der wichtigste Unterschied: Immobiliardarlehen kennen keinen festen Euro-Cap und werden nach der Aktiv-Passiv-Methode „angemessen" berechnet, während Allgemein-Verbraucherdarlehen (Ratenkredite) auf 1 % beziehungsweise 0,5 % der Restschuld gedeckelt sind. Prüfen Sie vor jeder Ablösung das 10-Jahres-Recht nach § 489 BGB und lassen Sie jede VFE-Abrechnung kontrollieren. Dieser Rechner liefert eine erste Orientierung und ersetzt keine Rechts- oder Finanzberatung — bei einer konkreten Forderung sind die Verbraucherzentrale oder ein Fachanwalt für Bankrecht die richtigen Ansprechpartner. Angesichts der oft vierstelligen Beträge ist die Prüfungsgebühr von wenigen Dutzend Euro fast immer gut investiert — sie kann im Erfolgsfall mehrere tausend Euro sparen.',
      },
    ],
    quellen: [
      { titel: 'BGB § 502 – Vorfälligkeitsentschädigung (gesetze-im-internet.de)', url: 'https://www.gesetze-im-internet.de/bgb/__502.html' },
      { titel: 'BGB § 489 – Ordentliches Kündigungsrecht des Darlehensnehmers (10-Jahres-Recht)', url: 'https://www.gesetze-im-internet.de/bgb/__489.html' },
      { titel: 'BGH, Urteil v. 03.12.2024 – XI ZR 75/23 (Berechnungsangaben / Zinserwartung)', url: 'https://www.bundesgerichtshof.de/' },
      { titel: 'Verbraucherzentrale – Vorfälligkeitsentschädigung prüfen lassen', url: 'https://www.verbraucherzentrale.de/wissen/geld-versicherungen/kredit-und-schulden/vorfaelligkeitsentschaedigung' },
    ],
    affiliate: { programId: 'cosmosdirekt', context: 'wohngebaeude' },
  },
  {
    slug: 'energiekosten-rechner',
    letzteAktualisierung: '2026-12-22',
    titel: 'Energiekosten-Rechner',
    beschreibung: 'Stromkosten mehrerer Geräte zusammenrechnen: Leistung, Nutzungszeit und Tage pro Woche je Gerät — Gesamtkosten pro Jahr für deinen Haushalt.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Energiekosten-Rechner — Stromkosten aller Geräte',
    metaDescription: 'Energiekosten pro Gerät berechnen: Stromverbrauch und Kosten pro Tag, Monat und Jahr kostenlos ermitteln — für bis zu 10 Geräte.',
    keywords: ['energiekosten rechner', 'stromkosten gerät berechnen', 'watt in kwh', 'verbrauch berechnen', 'standby kosten', 'kühlschrank stromkosten', 'waschmaschine stromkosten', 'stromverbrauch haushalt', 'kwh kosten'],
    icon: '⚡',
    beispiel: 'PC im Homeoffice: 200 W × 6 h × 5 Tage × 52 / 1000 = 312 kWh/Jahr. Bei 37 ct/kWh (BDEW-Mittel 2026) = 115,44 €/Jahr — also ca. 9,60 €/Monat nur für den Arbeitsrechner.',
    faq: [
      {
        frage: 'Wie rechne ich Watt in kWh und Stromkosten um?',
        antwort: 'Die Formel: Leistung in Watt × Betriebsstunden ÷ 1.000 = kWh. Beispiel: Ein 2.000-W-Föhn, 10 Minuten täglich, ergibt 2.000 × 10 ÷ 60 ÷ 1.000 = 0,333 kWh/Tag bzw. 122 kWh/Jahr. Bei 37 ct/kWh entspricht das 45 €/Jahr. Unser Rechner übernimmt diese Umrechnung automatisch inklusive Hochrechnung auf Monat und Jahr.',
      },
      {
        frage: 'Welche Geräte sind die größten Stromfresser im Haushalt?',
        antwort: 'In absoluten Zahlen meist der elektrische Backofen, der Trockner, ältere Kühlgeräte und die Waschmaschine. In kleinen Haushalten dominieren oft Unterhaltungselektronik und der WLAN-Router, weil sie rund um die Uhr laufen. Bei einem Dauerverbraucher mit 10 W summieren sich schon fast 30 € pro Jahr — 50 W Stand-by entsprechen bereits 140 €/Jahr. Der Energiekosten-Rechner zeigt in der Tabelle, welches Gerät welchen Anteil an Ihrer Stromrechnung hat.',
      },
      {
        frage: 'Wie viel spart eine neue Energieeffizienzklasse?',
        antwort: 'Deutlich mehr, als viele denken. Ein neuer Kühlschrank der Klasse A verbraucht im Vergleich zu einem G-Klasse-Gerät rund 60 % weniger Strom — über die typische Lebensdauer von 15 Jahren summiert sich das auf 700–1.200 €. Moderne Wärmepumpentrockner sparen gegenüber älteren Kondenstrocknern bis zu 50 %. Der Aufpreis für effiziente Geräte amortisiert sich bei intensiver Nutzung meist innerhalb von 3 bis 5 Jahren.',
      },
      {
        frage: 'Wie finde ich den Stromverbrauch meines Geräts heraus?',
        antwort: 'Drei Möglichkeiten: (1) Typenschild an der Rückseite oder Unterseite des Geräts — dort steht die maximale Leistung in Watt. (2) Herstellerangabe auf dem Energielabel in kWh/Jahr. (3) Am genauesten: Ein Strommessgerät (Baumarkt oder online ab 15 €) zwischen Steckdose und Gerät stecken und den tatsächlichen Verbrauch über einen Tag oder eine Woche messen. Besonders bei Altgeräten ist die Messung oft ernüchternd.',
      },
      {
        frage: 'Lohnt es sich, Geräte nachts abzuschalten?',
        antwort: 'Ja — und zwar deutlich. Ein typischer Entertainment-Bereich (Fernseher, Receiver, Soundbar, Spielkonsole) zieht im Stand-by oft 15–30 W. Das entspricht 40–85 € pro Jahr. Mit einer schaltbaren Mehrfachsteckdose oder einem smarten Stecker kosten diese Geräte im ausgeschalteten Zustand 0 W. Ein WLAN-Router sollte dagegen nur abgeschaltet werden, wenn Sie ihn wirklich nicht brauchen — die ständige Neuverbindung nutzt Akkus und kostet Zeit.',
      },
      {
        frage: 'Welcher Strompreis ist realistisch?',
        antwort: 'Der BDEW-Durchschnitt in Deutschland liegt 2026 bei etwa 37 ct/kWh über alle Tarifgruppen. In der Grundversorgung zahlen viele Haushalte 38–45 ct/kWh, während günstige Festpreis-Neukundentarife typisch bei 33 ct/kWh starten. Wer schon lange nicht mehr gewechselt hat, zahlt fast immer zu viel — ein Vergleich lohnt sich praktisch immer. Unser Rechner arbeitet mit dem Preis, den Sie eingeben; prüfen Sie ihn am besten einmal im Jahr auf Ihrer Abrechnung.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wozu dieser Rechner dient',
        html: `<p>Dieser Rechner beantwortet eine Frage von unten her: Was kosten <strong>alle Ihre Elektrogeräte zusammen</strong> an Strom — pro Jahr? Sie erfassen Gerät für Gerät die Leistung in Watt, die tägliche Nutzungsdauer und die Nutzungstage pro Woche; der Rechner summiert bis zu zehn Geräte zu den gesamten Stromkosten und zeigt, welches Gerät welchen Anteil hat. So baut man die Stromrechnung Posten für Posten zusammen, auch ohne eine Jahresabrechnung.</p><p>Damit grenzt er sich klar von zwei Nachbarn ab: Der <strong>Stromkosten-Rechner</strong> geht von oben heran — man kennt den Jahresverbrauch vom Zähler und rechnet Tarif und Grundpreis darauf. Der <strong>Stromverbrauch-Rechner</strong> prüft ein <strong>einzelnes</strong> Gerät im Schnellcheck. Dieser Energiekosten-Rechner liegt dazwischen: ein <strong>Geräte-Inventar von unten</strong>, ideal, wenn man die größten Treiber im Haushalt finden oder den Verbrauch vor der ersten Abrechnung abschätzen will. Gerechnet wird nur mit Strom — Gas und Heizöl gehören in die Heizkosten-Rechner. Je nach Ausgangslage — Zähler bekannt, einzelnes Gerät oder Inventar von unten — ist ein anderer dieser drei Rechner das passende Werkzeug.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Typische Geräte mit Nutzung und Jahreskosten',
        kopf: ['Gerät', 'Watt', 'h/Tag', 'Tage/Woche', 'kWh/Jahr', '€/Jahr'],
        zeilen: [
          ['LED-Lampe', '10', '5', '7', '18', '7 €'],
          ['WLAN-Router', '10', '24', '7', '87', '32 €'],
          ['Laptop', '60', '6', '7', '131', '48 €'],
          ['Fernseher (50″)', '100', '4', '7', '146', '54 €'],
          ['Gaming-PC', '200', '4', '7', '291', '108 €'],
          ['Wäschetrockner', '2.500', '1', '3', '390', '144 €'],
        ],
        fussnote: 'Werte nach der Rechner-Formel kWh/Jahr = Watt × Stunden/Tag × Nutzungstage/Woche × 52 ÷ 1.000, Kosten bei 37 ct/kWh (BDEW-Mittel 2026). Die Beispiel-Nutzung ist frei wählbar — entscheidend sind Ihre eigenen Werte. Achtung bei Kühl- und Gefriergeräten: Dort gibt die aufgedruckte Watt-Zahl die Spitzenleistung an, der Kompressor läuft aber nur 30 bis 50 Prozent der Zeit; hier besser die Herstellerangabe in kWh/Jahr (meist 100 bis 300 kWh) direkt eintragen.',
      },
      {
        typ: 'text',
        titel: 'Die Formel je Gerät — und warum die Summe zählt',
        html: `<p>Pro Gerät ist die Rechnung simpel: <strong>Watt × Stunden pro Tag</strong> ergibt die Energie pro Tag in Wattstunden. Über die <strong>Nutzungstage pro Woche</strong> und 52 Wochen wird daraus der Jahresverbrauch, geteilt durch 1.000 in Kilowattstunden — die Einheit auf der Stromrechnung. Mal dem Strompreis ergibt sich der Eurobetrag pro Gerät und Jahr.</p><p>Der eigentliche Mehrwert entsteht aber erst durch die <strong>Summe</strong>: Einzeln wirkt jedes Gerät harmlos, doch zusammengerechnet ergibt sich die echte Haushalts-Stromrechnung — und vor allem die Verteilung. Oft zeigt sich, dass nicht das eine große Gerät den Ausschlag gibt, sondern viele Dauerläufer in der Summe. Genau deshalb erfasst dieser Rechner mehrere Geräte nebeneinander und stellt ihre Anteile gegenüber, statt nur einen Einzelwert zu liefern. Wer sein Inventar einmal eingibt, sieht sofort, wo sich Sparen lohnt — und kann einzelne Geräte testweise verändern. Das Ergebnis pro Gerät zeigt der Rechner zusätzlich pro Tag und Monat, sodass sich die Größenordnung auch für kurze Zeiträume einordnen lässt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mini-Haushalt: vier Geräte aufsummieren',
        schritte: [
          { label: 'Fernseher', formel: '100 W × 4 h × 7 Tage × 52 ÷ 1.000', ergebnis: '146 kWh · 54 €' },
          { label: 'Gaming-PC', formel: '200 W × 4 h × 7 Tage × 52 ÷ 1.000', ergebnis: '291 kWh · 108 €' },
          { label: 'WLAN-Router (24/7)', formel: '10 W × 24 h × 7 Tage × 52 ÷ 1.000', ergebnis: '87 kWh · 32 €' },
          { label: 'LED-Beleuchtung', formel: '40 W × 5 h × 7 Tage × 52 ÷ 1.000', ergebnis: '73 kWh · 27 €' },
          { label: 'Summe', formel: '146 + 291 + 87 + 73 kWh', ergebnis: '≈ 597 kWh · 221 €/Jahr' },
        ],
        fazit: 'So baut man die Stromrechnung von unten auf: Jedes Gerät wird einzeln gerechnet, dann werden alle addiert. Im Beispiel kommen Fernseher, Gaming-PC, Router und Beleuchtung zusammen auf rund 597 Kilowattstunden und etwa 221 Euro im Jahr. Aufschlussreich ist die Verteilung: Der Gaming-PC ist mit 108 Euro der größte Posten, doch der unscheinbare 10-Watt-Router kostet mit 32 Euro mehr als die gesamte Beleuchtung — weil er rund um die Uhr läuft. Genau dieses Gesamtbild plus die Anteile liefert der Rechner für bis zu zehn Geräte. Wer dann einzelne Werte verändert — ein effizienteres Gerät, weniger Laufzeit — sieht sofort, wie sich die Jahressumme bewegt. Schon vier Geräte zeigen das Prinzip; mit Küche, Bad und Unterhaltung kommt ein durchschnittlicher Haushalt schnell auf das Mehrfache dieser Summe.',
      },
      {
        typ: 'tabelle',
        titel: 'Dauerläufer vs. Gelegenheitsgeräte',
        kopf: ['Gerät', 'Leistung', 'Nutzung', 'kWh/Jahr', '€/Jahr'],
        zeilen: [
          ['WLAN-Router (Dauerläufer)', '10 W', '24 h/Tag', '~87 kWh', '~32 €'],
          ['Kühlschrank (Dauerläufer)', '~120 kWh/Jahr*', 'rund um die Uhr', '~120 kWh', '~44 €'],
          ['Stand-by mehrerer Geräte', '~50 W', '24 h/Tag', '~437 kWh', '~162 €'],
          ['Wasserkocher (Gelegenheit)', '2.000 W', '~10 Min/Tag', '~121 kWh', '~45 €'],
          ['Toaster (Gelegenheit)', '1.000 W', '~5 Min/Tag', '~30 kWh', '~11 €'],
        ],
        fussnote: 'Die überraschende Erkenntnis: Ein scheinbar harmloser 10-Watt-Router kostet über das Jahr mehr als ein 1.000-Watt-Toaster, weil er nie ausgeht. Nicht die Wattzahl allein entscheidet, sondern Wattzahl mal Stunden. *Beim Kühlschrank ist die Herstellerangabe in kWh/Jahr angesetzt, nicht die Spitzenleistung. Die größten versteckten Posten sind fast immer die unscheinbaren Dauerläufer und der Stand-by-Verbrauch — sie gehören als Erstes ins Inventar.',
      },
      {
        typ: 'text',
        titel: 'Nutzungstage pro Woche — der unterschätzte Hebel',
        html: `<p>Ein Detail, das viele übersehen: Neben Leistung und Stundenzahl sind die <strong>Nutzungstage pro Woche</strong> ein großer Hebel. Ein Gerät, das nur an fünf statt sieben Tagen läuft, verbraucht rund 30 Prozent weniger — bei gleicher Leistung und Tagesnutzung. Gerade im Homeoffice macht das viel aus: Der Arbeits-PC an fünf Wochentagen kostet spürbar weniger als ein durchlaufender Rechner am Wochenende.</p><p>Deshalb fragt der Rechner die Tage pro Woche bewusst ab, statt pauschal mit sieben zu rechnen. Wasch- und Spülmaschine laufen vielleicht drei- bis viermal die Woche, der Fernseher dagegen täglich. Wer die Nutzung realistisch einträgt, bekommt ein deutlich genaueres Bild als mit einer groben Dauerannahme. Umgekehrt sind echte Dauerläufer — Kühlschrank, Router, Stand-by-Geräte — immer mit sieben Tagen und 24 Stunden anzusetzen; bei ihnen ist die lange Laufzeit der eigentliche Kostentreiber, nicht die Leistung. Auch saisonale Geräte wie ein Heizlüfter oder eine Klimaanlage lassen sich abbilden, indem man die Nutzungstage auf die Wochen der tatsächlichen Nutzung herunterrechnet.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kennzahlen rund um den Stromverbrauch',
        werte: [
          { label: '1 W Dauerlast', wert: '≈ 3,24 €/Jahr', hinweis: 'rund um die Uhr, bei 37 ct/kWh' },
          { label: 'Beispiel-Geräte-Summe', wert: '≈ 597 kWh ≈ 221 €', hinweis: 'vier Geräte aus der Beispielrechnung' },
          { label: 'Strompreis (BDEW-Mittel)', wert: `${getStrompreis('durchschnitt_bdew')} ct/kWh`, hinweis: `Stand ${BDEW_STAND}` },
          { label: 'Anteil Dauerläufer + Stand-by', wert: '≈ 25–40 %', hinweis: 'Kühlen, Router, Stand-by laufen 24/7' },
          { label: 'Geräte im Rechner', wert: 'bis zu 10', hinweis: 'einzeln erfassen und summieren' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Strompreis-Szenarien auf eine Haushaltssumme',
        kopf: ['Tarif', 'ct/kWh', '€/Jahr bei 2.000 kWh'],
        zeilen: [
          ['Wärmepumpenstrom (eigener Zähler)', '28', '560 €'],
          ['Festpreis-Neukundentarif', '33', '660 €'],
          ['BDEW-Mittelwert', '37', '740 €'],
          ['Grundversorgung', '40', '800 €'],
        ],
        fussnote: `Dieselbe Geräte-Summe von beispielhaft 2.000 kWh im Jahr kostet je nach Tarif unterschiedlich viel: Ein Wechsel von der Grundversorgung (40 ct) zum Festpreis-Neuvertrag (33 ct) spart hier 140 Euro im Jahr, ohne ein einziges Gerät anzufassen. Gerundete Preise: Durchschnitt nach BDEW (Stand ${BDEW_STAND}), Neukundentarif und Grundversorgung nach Verivox (Stand ${VERIVOX_STAND}); der Wärmepumpentarif ist ein Richtwert und setzt einen separaten Zähler voraus. Maßgeblich ist der eigene Arbeitspreis von der Abrechnung. Die 2.000 kWh dienen nur als runde Beispielsumme — setzen Sie Ihre eigene Geräte-Summe und Ihren Preis ein, um die jährliche Differenz zwischen den Tarifen für Ihren Haushalt zu sehen.`,
      },
      {
        typ: 'text',
        titel: 'Anschlussleistung und der Kühlschrank-Sonderfall',
        html: `<p>Ein Stolperstein beim Erfassen: Die auf dem Gerät aufgedruckte <strong>Watt-Zahl ist die maximale Anschlussleistung</strong>, nicht der Dauerverbrauch. Geräte mit Kompressor — Kühlschrank, Gefriertruhe, Wärmepumpe — laufen nur etwa 30 bis 50 Prozent der Zeit unter Last. Wer hier stur „Watt × 24 Stunden" rechnet, überschätzt den Verbrauch massiv: Aus einem realen Kühlschrank mit rund 120 kWh würden so leicht 1.000 kWh und mehr.</p><p>Für solche taktenden Dauerläufer trägt man deshalb besser die <strong>Herstellerangabe in kWh pro Jahr</strong> ein (sie steht auf dem EU-Energielabel) oder schätzt die effektive Laufzeit. Geräte, die im Betrieb konstant ziehen — PC, Fernseher, Lampen, Router, Wasserkocher — lassen sich dagegen direkt über Watt × Stunden rechnen, hier stimmt die Formel ohne Abschlag. Am genauesten ist ohnehin ein günstiges Steckdosen-Messgerät, das den realen Verbrauch eines Geräts über ein paar Tage misst. Mit dem gemessenen kWh-Wert liefert der Rechner dann ein verlässliches Inventar. Ältere Kühlgeräte können das Doppelte eines neuen Modells verbrauchen — gerade hier lohnt der Blick auf die kWh-Angabe besonders.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Geräte-Inventar sauber erfassen',
        punkte: [
          'Die Leistung in Watt vom Typenschild oder Datenblatt ablesen.',
          'Bei Kühl- und Gefriergeräten die Herstellerangabe in kWh/Jahr verwenden, nicht Watt × 24 h.',
          'Realistische Nutzungsstunden pro Tag schätzen, nicht die maximale Laufzeit.',
          'Die Nutzungstage pro Woche einzeln festlegen (Waschmaschine ≠ Fernseher).',
          'Vergessene Dauerläufer ergänzen: Router, Repeater, Ladegeräte, Aquariumpumpe.',
          'Stand-by-Verbraucher mit ihrer niedrigen Stand-by-Leistung (1–5 W) erfassen.',
          'Den eigenen Strompreis aus der Jahresabrechnung übernehmen.',
          'Für den Gesamtverbrauch laut Zähler ergänzend den Stromkosten-Rechner nutzen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Erst die Dauerläufer prüfen',
        text: 'Beim Sparen lohnt es sich, zuerst die Dauerläufer in den Blick zu nehmen — also Geräte, die rund um die Uhr laufen. Eine kleine Wattzahl täuscht: Ein 10-Watt-Router kostet über das Jahr mehr als 30 Euro, ein altes 20-Watt-Steckernetzteil sogar über 60 Euro, einfach weil sie nie ausgehen. Multipliziert man Watt mit 8.760 Jahresstunden, wird aus jedem Watt Dauerlast rund 3,24 Euro pro Jahr. Tragen Sie deshalb zuerst alle Geräte ein, die durchlaufen — Kühlschrank, Router, Repeater, Ladegeräte, Stand-by-Verbraucher. Dort, nicht bei den selten genutzten Hochleistungsgeräten wie Toaster oder Wasserkocher, schlummern die größten unbemerkten Kosten. Eine abschaltbare Steckdosenleiste ist oft die günstigste Sparmaßnahme.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Strompreis ist ein Referenzwert',
        text: `Der voreingestellte Strompreis von 37 ct/kWh ist der BDEW-Mittelwert mit Stand ${BDEW_STAND} und dient nur als Ausgangspunkt. Strompreise schwanken stark nach Tarif, Anbieter und Region: Die Grundversorgung liegt oft bei 40 ct und mehr, günstige Festpreis-Neuverträge teils unter 33 ct. Tragen Sie deshalb Ihren eigenen Arbeitspreis von der Stromrechnung ein. Beachten Sie außerdem den monatlichen Grundpreis Ihres Vertrags, der hier nicht enthalten ist. Wenn Sie Ihren gesamten Jahresverbrauch bereits von der Abrechnung kennen, ist der Stromkosten-Rechner für den Haushalt das passendere Werkzeug; dieser Rechner ist für das Erfassen und Aufsummieren einzelner Geräte gedacht. Die hinterlegten Preise werden nach jeder BDEW-Veröffentlichung aktualisiert, können zwischen den Updates aber bereits überholt sein.`,
      },
    ],
    quellen: [
      { titel: 'BDEW — Strompreisanalyse 2026', url: 'https://www.bdew.de', hinweis: `Durchschnittliche Strompreise für Haushalte (Stand ${BDEW_STAND}).` },
      { titel: 'Statistisches Bundesamt (Destatis) — Energiepreise der Haushalte', url: 'https://www.destatis.de', hinweis: 'Preisentwicklung Strom für private Haushalte.' },
      { titel: 'Methodik der Berechnung', hinweis: 'Jahresverbrauch je Gerät = Leistung (W) × Stunden/Tag × Nutzungstage/Woche × 52 ÷ 1.000; Kosten = kWh × Arbeitspreis (ct/kWh) ÷ 100; Summe über alle Geräte. Voreingestellter Strompreis 37 ct/kWh (BDEW-Mittel 2026), eigene Eingabe maßgeblich.' },
    ],
  },
  {
    slug: 'fliesenbedarf-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Fliesenbedarf-Rechner',
    beschreibung: 'Fliesenbedarf berechnen: Anzahl Fliesen, Fliesenkleber und Fugenmasse für Boden und Wand.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Fliesenbedarf-Rechner — Kleber & Fugenmasse',
    metaDescription: 'Fliesenbedarf berechnen: Anzahl Fliesen, Kleber und Fugenmasse für Ihre Fläche — mit Verschnitt, Verlegemuster und Einkaufsliste. Kostenlos.',
    keywords: ['fliesenbedarf rechner', 'fliesen berechnen', 'fliesenbedarf berechnen', 'fliesenkleber berechnen', 'fugenmasse berechnen', 'fliesen pro qm', 'verschnitt fliesen', 'fliesenrechner'],
    icon: '🧱',
    beispiel: 'Beispiel: 7,5 m² mit 30×60 cm Fliesen, gerade verlegt (5 % Verschnitt) → 44 Fliesen, 2 Säcke Kleber (25 kg), 2 Gebinde Fugenmasse (5 kg)',
    faq: [
      {
        frage: 'Wie berechne ich die Anzahl Fliesen pro Quadratmeter?',
        antwort: 'Teilen Sie 10.000 durch das Produkt aus Fliesenlänge und -breite in Zentimetern. Bei 30 × 60 cm: 10.000 ÷ (30 × 60) = 5,56 Fliesen/m². Bei 60 × 60 cm: 10.000 ÷ 3.600 = 2,78 Fliesen/m². Die Gesamtanzahl ergibt sich durch Multiplikation mit der Fläche plus Verschnittzuschlag.',
      },
      {
        frage: 'Wie viel Verschnitt muss ich bei Fliesen einplanen?',
        antwort: 'Bei gerader Verlegung ca. 5 %, bei Drittelverband ca. 10 % und bei diagonaler Verlegung ca. 15 %. In verwinkelten Räumen mit vielen Ecken und Aussparungen sollten Sie zusätzlich 2–5 % aufschlagen. Bei Großformaten in kleinen Räumen ebenfalls etwas mehr planen.',
      },
      {
        frage: 'Wie viel Fliesenkleber brauche ich pro Quadratmeter?',
        antwort: 'Der Bedarf liegt bei 3–5 kg/m², abhängig von Fliesengröße und Zahnspachtelgröße. Standard ist ca. 4 kg/m². Bei großformatigen Fliesen (ab 60×60 cm) mit Buttering-Floating-Verfahren steigt der Bedarf auf 5–6 kg/m². Ein 25-kg-Sack reicht somit für ca. 5–6 m² bei Standardfliesen.',
      },
      {
        frage: 'Wie viel Fugenmasse wird pro Quadratmeter benötigt?',
        antwort: 'Ca. 0,5–1 kg pro m², abhängig von Fugenbreite und Fliesengröße. Kleine Fliesen (z. B. Mosaik) brauchen mehr Fugenmasse, große Fliesen weniger. Als Richtwert rechnet man mit 0,75 kg/m². Ein 5-kg-Gebinde reicht für ca. 6–7 m².',
      },
      {
        frage: 'Welches Verlegemuster ist am sparsamsten?',
        antwort: 'Die gerade Verlegung (Kreuzfuge) verursacht mit ca. 5 % den geringsten Verschnitt. Der Drittelverband ist ein guter Kompromiss aus Optik und Materialverbrauch (ca. 10 %). Diagonal verlegen sieht elegant aus, kostet aber ca. 15 % mehr Material.',
      },
      {
        frage: 'Was kosten Fliesen pro Quadratmeter?',
        antwort: 'Die Preisspanne ist groß: einfache Keramikfliesen ab 10–15 €/m², Feinsteinzeug 20–35 €/m², Naturstein ab 40 €/m² aufwärts. Hinzu kommen Kleber (ca. 18 € pro 25-kg-Sack für 5–6 m²) und Fugenmasse (ca. 12 € pro 5-kg-Gebinde für 6–7 m²). Verlegen lassen kostet zusätzlich 30–60 €/m².',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum die genaue Menge zählt',
        html: `<p>Wer Fliesen kauft, steht vor einem doppelten Risiko: Zu wenig bestellt, fehlt mitten in der Verlegung Material — und eine <strong>Nachbestellung</strong> stammt oft aus einer anderen Produktionscharge, die in Farbton und Maß leicht abweicht. Zu viel bestellt, bleibt teures Restmaterial liegen. Eine genaue Berechnung vorab spart deshalb Geld und Nerven.</p><p>Dieser Rechner ermittelt aus Fläche und Fliesenformat die benötigte <strong>Stückzahl</strong> samt Verschnittaufschlag sowie den Bedarf an <strong>Fliesenkleber</strong> und <strong>Fugenmasse</strong> — und liefert so eine komplette Einkaufsliste. Die Werte sind Praxis-Richtwerte; maßgeblich bleiben am Ende die Stückzahl je Karton und die Mengenangaben auf den Gebinden. Für das saubere Aufmaß in unterschiedlichen Maßeinheiten hilft der <a href="/mathe/einheiten-umrechner">Einheiten-Umrechner</a>, etwa beim Umrechnen von Zentimeter-Maßen in Quadratmeter. So steht am Anfang eine belastbare Fläche, auf der die gesamte Materialrechnung aufbaut. Schon ein um zwei, drei Quadratmeter zu knapp gemessener Raum kann am Ende einen ganzen Karton Fliesen kosten, der dann fehlt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Verschnitt-Richtwerte je Verlegeart',
        kopf: ['Verlegeart', 'Verschnitt', 'Hinweis'],
        zeilen: [
          ['Gerade (Kreuzfuge)', '5–10 %', 'sparsamstes Muster, ideal für Anfänger'],
          ['Drittelverband', '~10 %', 'versetzte Reihen, dynamischere Optik'],
          ['Diagonal', '10–15 %', 'alle Randfliesen müssen geschnitten werden'],
          ['Fischgrät / Großformat', '15–20 %', 'viele Schnitte oder große Bruchstücke'],
          ['Bruch-Zuschlag', '+ ~2 %', 'für Transport- und Verarbeitungsbruch'],
          ['Reserve', '+ ~5 %', 'für spätere Reparaturen, gleiche Charge'],
        ],
        fussnote: 'Der Verschnitt entsteht beim Zuschneiden an Wänden, Ecken und Aussparungen wie Rohren oder Heizkörpernischen. Je komplexer das Muster und der Grundriss, desto mehr Abfall fällt an. Die Zuschläge addieren sich: Wer diagonal in einem verwinkelten Raum verlegt, plant eher die 15 % plus Bruch und Reserve ein. Die Reserve ist besonders wertvoll, weil sie aus derselben Charge stammt — eine später beschädigte Fliese lässt sich dann unauffällig ersetzen, während eine Nachbestellung farblich abweichen kann. Bei sehr teuren Fliesen kann es sich lohnen, den Verschnitt durch geschickte Plattenaufteilung zu minimieren; bei günstiger Ware wiegt die Sicherheit eines ausreichenden Vorrats meist schwerer als die Ersparnis.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 7,5 m² mit 30×60-Fliesen',
        schritte: [
          { label: 'Zu belegende Fläche', formel: '', ergebnis: '7,5 m²' },
          { label: 'Fliesen pro m²', formel: '10.000 ÷ (30 × 60)', ergebnis: '≈ 5,56' },
          { label: 'Fliesen ohne Verschnitt', formel: '7,5 × 5,56', ergebnis: '41,67' },
          { label: 'Mit 5 % Verschnitt', formel: '41,67 × 1,05', ergebnis: '43,75' },
          { label: 'Aufgerundet', formel: 'aufrunden', ergebnis: '44 Fliesen' },
          { label: 'Fliesenkleber', formel: '7,5 × 4 kg ÷ 25', ergebnis: '30 kg = 2 Säcke' },
          { label: 'Fugenmasse', formel: '7,5 × 0,75 kg ÷ 5', ergebnis: '5,6 kg = 2 Gebinde' },
        ],
        fazit: 'Für 7,5 m² im modernen 30×60-Format ergeben sich bei gerader Verlegung mit 5 % Verschnitt 44 Fliesen. Die Rechnung läuft in zwei Schritten: Zuerst die Fliesen pro Quadratmeter (10.000 geteilt durch das Produkt der Kantenlängen, hier 5,56), dann mal Fläche und Verschnittfaktor, am Ende aufgerundet — halbe Fliesen gibt es nicht. Beim Material kommen 30 kg Kleber (zwei 25-kg-Säcke) und 5,6 kg Fugenmasse (zwei 5-kg-Gebinde) hinzu. Bei diagonaler Verlegung mit 15 % wären es rund 48 Fliesen — das Verlegemuster verändert die Stückzahl also spürbar.',
      },
      {
        typ: 'tabelle',
        titel: 'Fliesen pro Quadratmeter je Format',
        kopf: ['Format (cm)', 'Fliesen pro m²', 'Typischer Einsatz'],
        zeilen: [
          ['10 × 10', '100', 'Mosaik, kleine Wandflächen'],
          ['15 × 20', '~33', 'Wandfliesen klassisch'],
          ['20 × 20', '25', 'Wand und Boden'],
          ['30 × 30', '~11,1', 'Bodenklassiker Bad/Küche'],
          ['30 × 60', '~5,56', 'modernes Standardformat'],
          ['60 × 60', '~2,78', 'Großformat für Böden'],
          ['120 × 120', '~0,69', 'XXL, sehr ebener Untergrund nötig'],
        ],
        fussnote: 'Die Werte ergeben sich aus 10.000 geteilt durch die Fläche einer Fliese in Quadratzentimetern — so rechnet auch dieser Rechner, jeweils mit dem Werkmaß ohne Fugenbreite. Weil jede Fliese mit Fuge real ein klein wenig mehr Fläche bedeckt, liegt die Stückzahl damit minimal auf der sicheren Seite; dieser kleine Überschuss ist eine willkommene Reserve. Große Formate brauchen weniger Fliesen pro Quadratmeter und haben weniger Fugen, stellen aber höhere Anforderungen an einen ebenen Untergrund.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Fugenbreite richtig einordnen',
        text: 'Zwischen den Fliesen liegt die Fuge — typisch sind etwa 3 mm, bei Großformaten auch mehr. Das sogenannte Nennmaß (das belegte Maß je Fliese) ist deshalb das Werkmaß plus die umlaufende Fugenbreite. Wer mit dem Nennmaß rechnet, kommt auf geringfügig weniger Fliesen pro Quadratmeter, weil jede Fliese samt Fuge mehr Fläche abdeckt. Dieser Rechner verwendet bewusst das Werkmaß ohne Fuge und liegt damit ein bis zwei Prozent über dem reinen Bedarf — ein gewollter kleiner Sicherheitspuffer. Wichtig ist, bei der Verlegung gleichmäßige Fugen mit Kreuzabstandhaltern einzuhalten: Schwankende Fugenbreiten verschieben nicht nur die Optik, sondern bei großen Flächen auch die tatsächliche Reichweite des Materials. Bei Großformaten sind breitere Fugen von 3 bis 5 mm üblich, bei kleinen Wandfliesen reichen oft 2 mm — die Fugenbreite ist damit auch eine Gestaltungsentscheidung, nicht nur eine technische Größe.',
      },
      {
        typ: 'text',
        titel: 'Das Aufmaß richtig nehmen',
        html: `<p>Jede Mengenrechnung ist nur so gut wie die zugrunde liegende Fläche. Für den <strong>Boden</strong> gilt Länge × Breite; bei verwinkelten Räumen zerlegt man die Fläche in einzelne Rechtecke und addiert sie. Für <strong>Wände</strong> rechnet man Umfang × Höhe und zieht anschließend Türen, Fenster und andere Öffnungen ab. Boden und Wand werden getrennt berechnet, weil sich Format und Verschnitt oft unterscheiden.</p><p>Praktisch hilft es, jede Wandfläche einzeln zu messen und zu notieren, statt im Kopf zu addieren — so geht keine Nische verloren. Für die reine Flächenberechnung unregelmäßiger Grundrisse eignet sich der <a href="/mathe/flaechenrechner">Flächenrechner</a>, der Rechtecke, Dreiecke und zusammengesetzte Formen zusammenführt. Erst wenn die Quadratmeterzahl steht, ergibt der Fliesenbedarf belastbare Zahlen. Ein um wenige Quadratmeter zu knapp gemessener Raum führt sonst direkt zur gefürchteten Nachbestellung aus fremder Charge. Messen Sie an mehreren Stellen, denn gerade Altbauwände sind selten exakt rechtwinklig — der größte gemessene Wert ist für die Materialmenge der sichere.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kleberbedarf je Zahnkelle',
        kopf: ['Zahnung', 'Verbrauch', 'Typisch für'],
        zeilen: [
          ['4 mm', '~1,6–2 kg/m²', 'kleine Wandfliesen'],
          ['6 mm', '~2,5 kg/m²', 'mittlere Formate'],
          ['8 mm', '~3,5 kg/m²', 'größere Bodenfliesen'],
          ['10 mm', '~5 kg/m²', 'Großformat ab 60 cm, Buttering-Floating'],
        ],
        fussnote: 'Die Klebermenge hängt vor allem von der Zahnkellengröße ab, dazu von Untergrund und Fliesenrückseite. Dieser Rechner arbeitet mit einem Mittelwert von 4 kg/m², der gut zu mittleren Boden-Formaten passt. Bei kleinen Wandfliesen liegt der reale Verbrauch darunter, bei Großformaten mit beidseitigem Verkleben (Buttering-Floating) deutlich darüber. Maßgeblich ist immer das Datenblatt des konkreten Klebers — dort steht der Verbrauch je Zahnung präzise. Im Zweifel lieber einen Sack mehr einplanen, denn angebrochener Kleber lässt sich nicht lange lagern. Auch die Verarbeitungszeit (Topfzeit) ist begrenzt — größere Flächen daher in handhabbaren Abschnitten anrühren, statt einen ganzen Sack auf einmal anzumischen.',
      },
      {
        typ: 'vergleich',
        titel: 'Kleine gegen große Fliesen',
        spalteA: 'Kleine Fliesen',
        spalteB: 'Großformat (ab 60 cm)',
        zeilen: [
          { kriterium: 'Verschnitt', a: 'geringer, flexibel bei Schnitten', b: 'höher, große Bruchstücke fallen an' },
          { kriterium: 'Fugenanteil', a: 'viele Fugen, mehr Fugenmasse', b: 'wenige Fugen, ruhigere Optik' },
          { kriterium: 'Untergrund', a: 'verzeiht kleine Unebenheiten', b: 'braucht sehr ebenen Untergrund' },
          { kriterium: 'Kleber & Technik', a: 'Standardkleber genügt meist', b: 'Flexkleber, oft Buttering-Floating' },
          { kriterium: 'Verlegung', a: 'einfacher für Selbermacher', b: 'schwer, oft zu zweit zu handhaben' },
          { kriterium: 'Wirkung im Raum', a: 'kleinteilig, wirkt belebt', b: 'großzügig, lässt Räume größer wirken' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Fliesenkauf — die wichtigsten Schritte',
        punkte: [
          'Die Fläche exakt aufmessen und Boden sowie Wand getrennt berechnen.',
          'Das Verlegemuster festlegen, da es den Verschnitt und damit die Stückzahl bestimmt.',
          'Auf den Bedarf den Verschnitt plus Bruch und eine Reserve von etwa 5 % aufschlagen.',
          'Die gesamte Menge auf einmal und aus einer Charge (gleiche Tonnummer) bestellen.',
          'Das Datenblatt des Klebers prüfen und die Zahnkelle zur Fliesengröße passend wählen.',
          'Die Stückzahl je Karton beachten und die Gesamtmenge auf volle Kartons aufrunden.',
          'Zusatzmaterial wie Fugenmasse, Silikon, Abstandhalter und Grundierung mit einplanen.',
          'In Nassräumen die Verbundabdichtung unter den Fliesen nach DIN 18534 nicht vergessen.',
          'Ein bis zwei Reservefliesen aus derselben Charge zurücklegen und gut aufbewahren.',
        ],
      },
      {
        typ: 'text',
        titel: 'Zusatzmaterial nicht vergessen',
        html: `<p>Fliesen, Kleber und Fugenmasse sind nur der Kern der Einkaufsliste. Hinzu kommen <strong>Silikon</strong> für die elastischen Anschluss- und Dehnungsfugen (etwa an Wannenrand und in Raumecken), <strong>Kreuzabstandhalter</strong> für gleichmäßige Fugen, eine passende <strong>Grundierung</strong> für den Untergrund und in Nassräumen eine <strong>Abdichtung</strong> nach DIN 18534 unter den Fliesen. Auch Sockelleisten oder passende Abschlussprofile gehören oft dazu.</p><p>Gerade der Untergrund entscheidet über das Ergebnis: Ist er uneben, muss er vorher ausgeglichen werden, bevor die erste Fliese gesetzt wird. Wie viel Ausgleichsmasse oder Estrich dafür nötig ist, lässt sich mit dem <a href="/wohnen/estrich-rechner">Estrich-Rechner</a> abschätzen. Diese Posten sind im Fliesenrechner nicht enthalten, gehören aber fest zur Kalkulation — sonst fehlt am Verlegetag ausgerechnet das Kleinmaterial, das den Unterschied zwischen Provisorium und sauberer Arbeit ausmacht. Praktisch ist, das gesamte Zubehör zusammen mit den Fliesen einzukaufen — so passt die Fugenfarbe zur Fliese und das Silikon zur Fuge, und ein zweiter Weg in den Baumarkt bleibt erspart.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Eine Charge, ein Einkauf',
        text: 'Der wichtigste Praxistipp lautet: die komplette Menge auf einmal und aus derselben Charge kaufen. Fliesen werden in Bränden produziert, und unterschiedliche Chargen weichen in Farbton, Glasur und manchmal sogar im Maß minimal voneinander ab — nebeneinander verlegt fällt das auf. Die Chargen- oder Tonnummer steht auf jedem Karton; achten Sie beim Kauf darauf, dass alle Kartons dieselbe tragen. Planen Sie zusätzlich ein bis zwei Fliesen über den rechnerischen Bedarf hinaus als Reserve ein und heben Sie diese auf. Wird Jahre später eine Fliese beschädigt, ist die Originalcharge längst ausverkauft — die zurückgelegten Stücke sind dann Gold wert und ersparen einen sichtbaren Flick aus abweichendem Material.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte, keine Gewähr',
        text: 'Die Berechnung liefert Richtwerte aus der Handwerkspraxis und versteht sich als unverbindliche Schätzung. Der tatsächliche Bedarf hängt von Untergrund, Verlegeart, Fliesenformat, Fugenbreite und dem konkreten Produkt ab und kann abweichen. Verbindlich sind die Stückzahl je Karton sowie die Mengen- und Verbrauchsangaben auf den Verpackungen von Kleber und Fugenmasse. Bei Nassräumen, geheizten Böden oder anspruchsvollen Untergründen sind zusätzliche Anforderungen an Abdichtung und Material zu beachten — im Zweifel hilft die Beratung im Fachhandel oder durch einen Fliesenleger. Nutzen Sie das Ergebnis als fundierte Vorkalkulation und bestellen Sie lieber eine kleine Reserve mit, als mitten im Projekt ohne passendes Material dazustehen. Auch die im Rechner ausgewiesenen Materialkosten sind grobe Richtgrößen — die tagesaktuellen Preise im Bau- und Fachmarkt sind maßgeblich.',
      },
    ],
    quellen: [
      { titel: 'Verschnitt-Richtwerte (Handwerkspraxis)', hinweis: 'Gerade Verlegung 5–10 %, diagonal/Verband 10–15 %, Fischgrät/Großformat 15–20 %; zzgl. ~2 % Bruch und ~5 % Reserve.' },
      { titel: 'Fliesenkleber-Verbrauch nach Zahnung', hinweis: '4-mm-Kelle ~1,6–2 kg/m², 6 mm ~2,5, 8 mm ~3,5, 10 mm/Großformat ~5 kg/m². Datenblatt des Klebers maßgeblich.' },
      { titel: 'Fliesenbedarf-Methodik', hinweis: 'Fliesen/m² = 10.000 ÷ (Länge × Breite in cm); Anzahl = Fläche × Fliesen/m² × (1 + Verschnitt), aufgerundet. Fugenmaß einrechnen. Richtwerte, keine Gewähr.' },
    ],
  },
  {
    slug: 'laminat-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Laminat-Rechner',
    beschreibung: 'Laminat- und Parkettbedarf berechnen: Pakete, Verschnitt und Materialkosten.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Laminat-Rechner — Pakete & Verschnitt',
    metaDescription: 'Laminat-Rechner: Pakete, Verschnitt, Trittschalldämmung und Sockelleisten kostenlos berechnen — mit Verlegemuster-Auswahl und Einkaufsliste.',
    keywords: ['laminat rechner', 'laminat berechnen', 'parkett rechner', 'laminat pakete berechnen', 'verschnitt laminat', 'laminat m2 rechner', 'laminatbedarf', 'parkett bedarf'],
    icon: '🪵',
    beispiel: 'Beispiel: 20 m² Raum, 2,49 m²/Paket, gerade verlegt (10 % Verschnitt) → 9 Pakete (22,41 m²), 270 € Materialkosten, 21 m² Trittschalldämmung',
    // W19-Goldstandard: laminat-rechner auf volle Tiefe (15 Bausteine, ~1.560 W), Leitformat
    // „beispielrechnung" 5× dominant. MATERIAL-Bedarf inkl. Verschnitt — disjunkt zu
    // quadratmeter (Wohnfläche/WoFlV). Logik aus lib/berechnungen/laminat.ts gespiegelt:
    // Bedarf = Fläche × (1+Verschnitt%); Pakete = ceil(Bedarf/Paketinhalt); Trittschall ×1,05;
    // Sockelleisten = Umfang ×1,10; Materialkosten = Pakete × Preis; Preis/m² = Kosten/Fläche.
    // Verschnitt-Sätze aus Rechner-Realität (config): gerade/Schiffsboden 10 %, diagonal 15 %,
    // Fischgrät 20 % (NICHT 5/10 aus Prompt — L-34: Rechner schlägt Annahme). Paket 2,49 m² /
    // 30 € gespiegelt (beispiel-Feld). erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Laminatbedarf richtig berechnen (Fläche + Verschnitt)',
        html: `<p>Wie viel Laminat Sie kaufen müssen, ergibt sich aus zwei Größen: der <strong>Bodenfläche</strong> des Raumes und einem <strong>Verschnitt-Zuschlag</strong>. Die reine Fläche (Länge × Breite, bei verwinkelten Räumen in Rechtecke zerlegt und addiert) ist nur der Ausgangspunkt.</p><p>Beim Verlegen entsteht zwangsläufig <strong>Verschnitt</strong>: An Wänden, in Ecken und um Heizungsrohre werden Dielen zugeschnitten, und die Reststücke passen nicht überall wieder. Deshalb rechnet man auf die Fläche einen Zuschlag — bei gerader Verlegung (Schiffsboden) etwa <strong>10 %</strong>, bei diagonaler rund <strong>15 %</strong>, bei Fischgrät bis <strong>20 %</strong>.</p><p>Aus der so ermittelten benötigten Fläche werden schließlich <strong>ganze Pakete</strong>: Da Laminat nur paketweise verkauft wird, teilt man den Bedarf durch den Paketinhalt und rundet auf. Genau diese Schritte — Fläche, Verschnitt, Pakete — nimmt der Rechner ab und nennt zusätzlich Trittschalldämmung, Sockelleisten und den Materialüberschuss, der als Reserve übrig bleibt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rechteckiger Raum: 20 m² + Verschnitt',
        schritte: [
          { label: 'Raumfläche (5 m × 4 m)', formel: '5 × 4', ergebnis: '20 m²' },
          { label: 'Verschnitt gerade Verlegung', formel: '+ 10 %', ergebnis: '× 1,10' },
          { label: 'Benötigte Laminatfläche', formel: '20 × 1,10', ergebnis: '22,0 m²' },
        ],
        fazit: 'Für einen 20 m² großen Raum mit gerader Verlegung brauchen Sie rund 22 m² Laminat — die 10 % Verschnitt decken Zuschnitt und Anpassungen ab. Aus dieser Zahl werden im nächsten Schritt ganze Pakete.',
      },
      {
        typ: 'tabelle',
        titel: 'Verschnitt-Zuschlag nach Verlegemuster',
        kopf: ['Verlegemuster', 'Verschnitt-Zuschlag', 'Hinweis'],
        zeilen: [
          ['Gerade / Schiffsboden', '~10 %', 'sparsamstes Muster, anfängerfreundlich'],
          ['Diagonal (45°)', '~15 %', 'viele schräge Schnitte an den Wänden'],
          ['Fischgrät', '~20 %', 'viele Passschnitte, Spezial-Dielen'],
          ['Verwinkelte Räume (Erker, Nischen)', '+3–5 %', 'zusätzlich zum Mustersatz'],
        ],
        fussnote: 'Erfahrungswerte; der Rechner nutzt diese Sätze je gewähltem Verlegemuster. Konkret: 20 m² Raum werden mit gerade 22,0 m², diagonal 23,0 m² und Fischgrät 24,0 m² Bedarf gerechnet — gut ein bis zwei Pakete Unterschied. Bei kleinen oder stark verwinkelten Räumen großzügiger kalkulieren.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Pakete berechnen (immer aufrunden!)',
        schritte: [
          { label: 'Benötigte Fläche (aus Beispiel oben)', formel: '22,0 m²', ergebnis: '22,0 m²' },
          { label: 'Paketinhalt', formel: '2,49 m²/Paket', ergebnis: '2,49 m²' },
          { label: 'Pakete', formel: '22,0 ÷ 2,49 = 8,84 →', ergebnis: '9 Pakete' },
          { label: 'Tatsächliche Fläche', formel: '9 × 2,49', ergebnis: '22,41 m²' },
        ],
        fazit: '22 m² Bedarf ÷ 2,49 m²/Paket = 8,84 — aufgerundet auf 9 ganze Pakete (22,41 m²). Die rund 2,4 m² Überschuss sind kein Fehler, sondern die nötige Reserve. Niemals abrunden — sonst fehlt am Ende Material.',
      },
      {
        typ: 'text',
        titel: 'Warum Verschnitt einplanen — Zuschnitt, Reserve, Muster',
        html: `<p>Der Verschnitt-Zuschlag ist kein Sicherheitspuffer aus übertriebener Vorsicht, sondern eine <strong>rechnerische Notwendigkeit</strong>. Jede Diele, die an einer Wand endet, wird abgeschnitten — und das Reststück lässt sich nur weiterverwenden, wenn es lang genug für die nächste Reihe ist. Bei kurzen Resten landet mehr im Abfall.</p><p>Mehrere Faktoren erhöhen den Verschnitt: <strong>diagonale Verlegung</strong> (rund 15 % statt 10 %), <strong>Fischgrät</strong> (bis 20 %), viele <strong>Ecken, Nischen und Rohre</strong> sowie <strong>Dekore mit großem Wiederholmuster</strong>, bei denen Dielen passend ausgerichtet werden müssen. Auch der Reihenversatz verbraucht an den Reihenenden Material.</p><p>Ein zweiter Grund, etwas mehr zu kaufen, ist die <strong>Reserve</strong>. Wird später eine Diele beschädigt, brauchen Sie Ersatz aus derselben Charge — und die ist nach ein, zwei Jahren oft nicht mehr lieferbar. Lieber ein Paket zu viel einplanen als am Ende ein einzelnes nachkaufen zu müssen, das farblich nicht mehr passt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'L-förmiger Raum: Teilflächen summieren',
        schritte: [
          { label: 'Teilfläche 1 (5 × 4 m)', formel: '5 × 4', ergebnis: '20 m²' },
          { label: 'Teilfläche 2 (3 × 2 m)', formel: '3 × 2', ergebnis: '6 m²' },
          { label: 'Summe der Grundfläche', formel: '20 + 6', ergebnis: '26 m²' },
          { label: '+ 10 % Verschnitt → Bedarf', formel: '26 × 1,10', ergebnis: '28,6 m²' },
        ],
        fazit: 'Der L-Raum wird in zwei Rechtecke zerlegt: 26 m² Grundfläche, mit 10 % Verschnitt 28,6 m² Bedarf — bei 2,49 m²/Paket also 12 Pakete. Wegen der zusätzlichen Innenecke sind 3–5 % mehr sinnvoll; diagonal verlegt wären es eher 15 %.',
      },
      {
        typ: 'tabelle',
        titel: 'Was außer Laminat noch dazugehört',
        kopf: ['Komponente', 'Wofür', 'Menge / Hinweis'],
        zeilen: [
          ['Trittschalldämmung', 'Schall + kleine Unebenheiten', 'Raumfläche + ~5 % (Rechner: × 1,05)'],
          ['Dampfbremse (PE-Folie)', 'Feuchteschutz von unten', 'auf Estrich / im Erdgeschoss Pflicht'],
          ['Sockelleisten', 'Randabschluss, Dehnfuge verdecken', 'Umfang + ~10 % (Rechner: × 1,10)'],
          ['Übergangsprofile', 'Türschwellen, Dehnfugen', 'je Übergang eines'],
          ['Dehnungsfuge', 'Bewegungsraum für das Holz', '8–15 mm Wandabstand ringsum'],
        ],
        fussnote: 'Trittschall und (bei Bedarf) Dampfbremse liegen unter dem Laminat, Sockelleisten und Profile schließen es ab. Der Rechner kalkuliert Trittschall und Sockelleisten automatisch mit.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Materialkosten & Preis pro m²',
        schritte: [
          { label: 'Benötigte Pakete (aus Beispiel oben)', formel: '9 Pakete', ergebnis: '9' },
          { label: 'Preis je Paket', formel: '9 × 30 €', ergebnis: '270 €' },
          { label: 'Preis pro m² (auf 20 m² Raum)', formel: '270 € ÷ 20 m²', ergebnis: '13,50 €/m²' },
        ],
        fazit: 'Neun Pakete à 30 € kosten 270 € — auf die 20 m² Raumfläche gerechnet 13,50 € pro m². Der m²-Preis liegt über dem reinen Paketpreis pro m² (≈ 12 €), weil Verschnitt und Aufrundung mitbezahlt werden. Trittschall und Sockelleisten kommen noch hinzu.',
      },
      {
        typ: 'text',
        titel: 'Verlegerichtung & Musterversatz',
        html: `<p>Die <strong>Verlegerichtung</strong> beeinflusst Optik und Verschnitt. Als Faustregel verlegt man Laminat <strong>parallel zum Lichteinfall</strong> — also längs zur Fensterfront. So fallen die Längsfugen weniger auf und der Raum wirkt größer und ruhiger.</p><p>Wer <strong>diagonal</strong> verlegt, setzt einen gestalterischen Akzent und lässt kleine Räume optisch größer erscheinen — zahlt das aber mit <strong>mehr Verschnitt</strong> (rund 15 % statt 10 %), weil an den Wänden viele schräge Schnitte anfallen.</p><p>Wichtig ist außerdem der <strong>Reihenversatz</strong>: Die Stoßfugen benachbarter Reihen sollten versetzt liegen (meist um mindestens 30–40 cm), nie auf einer Linie. Das sieht natürlicher aus und macht den Bodenverbund stabiler. Den Verschnitt erhöht das leicht, weil jede Reihe mit einem zugeschnittenen Stück beginnt. Bei Dekoren mit ausgeprägtem Holzmuster lohnt es sich, vor dem Verkleben ein paar Reihen <strong>lose vorzulegen</strong>, um Muster und Versatz zu prüfen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Sockelleisten-Bedarf',
        schritte: [
          { label: 'Raumumfang (5 m × 4 m)', formel: '2 × (5 + 4)', ergebnis: '18 m' },
          { label: '+ 10 % Reserve (Gehrung, Verschnitt)', formel: '18 × 1,10', ergebnis: '19,8 m' },
          { label: 'Stücke à 2,40 m', formel: '19,8 ÷ 2,40 = 8,25 →', ergebnis: '9 Stück' },
        ],
        fazit: 'Umfang 18 m plus 10 % Reserve ergibt 19,8 m Sockelleisten — bei 2,40-m-Stücken also 9 Leisten. Türöffnungen müssen Sie nicht abziehen: An den Türzargen werden Abschlüsse und Übergangsprofile gebraucht.',
      },
      {
        typ: 'text',
        titel: 'Untergrund & Nutzungsklasse',
        html: `<p>Vor dem Verlegen entscheidet der <strong>Untergrund</strong> über das Ergebnis. Er muss <strong>eben, trocken und sauber</strong> sein — Unebenheiten über etwa 2–3 mm pro Meter sollten ausgeglichen werden, sonst federt der Boden später und die Klickverbindungen können brechen. Auf Estrich und im Erdgeschoss gehört eine <strong>Dampfbremse</strong> (PE-Folie) unter die Trittschalldämmung, um aufsteigende Feuchtigkeit fernzuhalten.</p><p>Beim Material selbst lohnt der Blick auf die <strong>Nutzungsklasse</strong>. Sie beschreibt die Abriebfestigkeit: <strong>Klasse 23 / AC4</strong> eignet sich für stark genutzte Wohnräume, <strong>Klasse 31–33 / AC4–AC5</strong> für gewerbliche oder sehr beanspruchte Flächen. Für ein Schlafzimmer reicht eine niedrigere Klasse als für einen vielbegangenen Flur.</p><p>Wichtig ist außerdem die <strong>Dehnungsfuge</strong>: Laminat arbeitet mit Temperatur und Feuchte, daher rundum 8–15 mm Abstand zur Wand lassen — die Sockelleiste verdeckt die Fuge später. Wer diese Punkte beachtet, hat lange Freude am Boden.</p>`,
      },
      {
        typ: 'text',
        titel: 'Gilt die Rechnung auch für Vinyl, Parkett & Kork?',
        html: `<p>Die Bedarfsrechnung ist nicht auf Laminat beschränkt: Sie funktioniert für alle <strong>Klick-Bodenbeläge</strong> — also auch für <strong>Vinyl (Designboden), Klick-Parkett und Kork</strong>. Entscheidend sind immer dieselben drei Größen: Raumfläche, Paketinhalt und Verlegemuster.</p><p>Unterschiede gibt es im Detail. <strong>Vinyl</strong> ist oft schon mit integrierter Trittschalldämmung erhältlich — dann entfällt die separate Dämmung. <strong>Echtholz-Parkett</strong> verlangt sorgfältigere Akklimatisierung und mehr Verschnitt bei aufwendigen Mustern wie Fischgrät. <strong>Vollvinyl</strong> lässt sich auch in Feuchträumen verlegen, klassisches Laminat dagegen nicht.</p><p>Auch beim <strong>Preis</strong> liegen Welten dazwischen: einfaches Laminat ab etwa 5 €/m², robustes ab 10 €/m², Zweischicht-Parkett 20–50 €/m², Dreischicht bis 80 €/m². Für die reine Mengenberechnung spielt das keine Rolle — Sie geben einfach Paketinhalt und Paketpreis Ihres gewählten Produkts ein, und der Rechner liefert Pakete und Materialkosten.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Typische Paketgrößen, Preise & Reichweite',
        werte: [
          { label: 'Paketinhalt (typisch)', wert: '2,0–3,0 m²', hinweis: 'steht auf der Verpackung' },
          { label: 'Preis je Paket', wert: '15–60 €', hinweis: 'je Klasse, Dekor und Format' },
          { label: 'Laminat Klasse 31 / 33', wert: '5–10 / 10–20 €/m²', hinweis: 'Klasse = Beanspruchbarkeit' },
          { label: 'Sockelleiste je Stück', wert: '2,40 m', hinweis: 'Stückzahl = Bedarf ÷ 2,40, aufrunden' },
          { label: 'Trittschall / Sockelleiste', wert: '2–5 €/m² / 1–4 €/lfdm', hinweis: 'Zusatzkosten' },
        ],
      },
      {
        typ: 'text',
        titel: 'Häufige Fehler beim Laminatbedarf',
        html: `<p>Ein paar Fehler tauchen bei der Bedarfsplanung immer wieder auf. Der teuerste ist das <strong>Abrunden</strong> der Paketzahl: Wer 8,4 Pakete braucht und nur 8 kauft, steht mitten beim Verlegen ohne Material da — und bekommt die fehlende Charge oft nicht farbgleich nach.</p><p>Zweiter Klassiker: den <strong>Verschnitt vergessen</strong> oder zu knapp ansetzen. Gerade bei diagonaler Verlegung oder vielen Ecken reichen pauschale 5 % nicht. Drittens wird häufig die <strong>Charge</strong> ignoriert — Pakete aus verschiedenen Produktionsläufen können sich im Farbton unterscheiden, also alles auf einmal aus einem Los kaufen.</p><p>Und schließlich die Baustelle vor dem Boden: Wer den <strong>Untergrund</strong> nicht ausgleicht, die <strong>Dehnungsfuge</strong> zur Wand vergisst oder das Material nicht <strong>akklimatisieren</strong> lässt, riskiert Fugen, Wölbungen oder knackende Klickverbindungen. Die Mengenrechnung ist nur der erste Schritt — die Vorbereitung entscheidet über das Ergebnis.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Laminatkauf',
        punkte: [
          'Raumfläche genau ausmessen — verwinkelte Räume in Rechtecke zerlegen und addieren.',
          'Verschnitt nach Muster wählen: ~10 % gerade, ~15 % diagonal, ~20 % Fischgrät (+3–5 % bei Nischen).',
          'Paketinhalt (m²) auf der Verpackung prüfen und auf ganze Pakete aufrunden.',
          'Alle Pakete aus derselben Charge / Produktionsnummer kaufen (Farbgleichheit).',
          'Trittschalldämmung und auf Estrich eine Dampfbremse einplanen.',
          'Sockelleisten nach Umfang + 10 % und Übergangsprofile je Tür berechnen.',
          'Pakete vor dem Verlegen mindestens 48 Stunden im Raum akklimatisieren lassen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Eine Reservepackung behalten',
        text: 'Heben Sie nach dem Verlegen mindestens eine ungeöffnete Restpackung auf — idealerweise samt Etikett mit Dekor- und Chargennummer. Wird später eine Diele durch Möbel, Wasser oder einen Kratzer beschädigt, können Sie sie einzeln austauschen, ohne den ganzen Boden anzugehen. Nach ein bis zwei Jahren ist genau Ihr Dekor in derselben Charge oft nicht mehr erhältlich, und neue Ware weicht in Farbton und Struktur leicht ab. Ein Reservepaket im Keller ist die günstigste Reparaturversicherung.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Verschnitt variiert — großzügig kalkulieren',
        text: 'Die Verschnitt-Prozentsätze sind Erfahrungswerte, keine festen Größen. Wie viel Material tatsächlich übrig bleibt, hängt von Raumzuschnitt, Dielenlänge, Muster und der eigenen Verlege-Erfahrung ab — Einsteiger produzieren mehr Reste als Profis. Im Zweifel lieber etwas großzügiger kalkulieren: Ein zu knapp gekauftes Paket lässt sich oft nicht farbgleich nachordern, während ein Überschuss als Reserve dient oder sich (ungeöffnet) meist zurückgeben lässt. Dieser Rechner liefert eine verlässliche Orientierung, ersetzt aber nicht das Nachmessen vor Ort.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich die Anzahl Laminat-Pakete?',
        antwort: 'Multiplizieren Sie Ihre Raumfläche mit dem Verschnittfaktor (z. B. × 1,10 bei 10 % Verschnitt) und teilen Sie das Ergebnis durch die Paketgröße in m² (steht auf der Verpackung). Runden Sie immer auf die nächste ganze Zahl auf, da Sie keine halben Pakete kaufen können.',
      },
      {
        frage: 'Wie viel Verschnitt muss ich bei Laminat einplanen?',
        antwort: 'Bei gerader Verlegung (Schiffsboden) ca. 10 %, bei diagonaler Verlegung ca. 15 % und bei Fischgrätmuster ca. 20 %. In verwinkelten Räumen mit Nischen oder Erkern zusätzlich 3–5 % aufschlagen. Anfänger sollten generell etwas mehr einplanen.',
      },
      {
        frage: 'Brauche ich eine Trittschalldämmung unter dem Laminat?',
        antwort: 'Ja, in den meisten Fällen. Die Trittschalldämmung reduziert Gehgeräusche und gleicht kleine Unebenheiten im Untergrund aus. Sie wird nicht benötigt, wenn sie bereits in die Laminatdielen integriert ist (bei vielen Premium-Produkten der Fall). Auf mineralischem Untergrund (Estrich) ist zusätzlich eine Dampfbremse erforderlich.',
      },
      {
        frage: 'Was kostet Laminat pro Quadratmeter?',
        antwort: 'Einfaches Laminat (Klasse 31) kostet 5–10 €/m², robustes Laminat (Klasse 33) 10–20 €/m². Echtholz-Parkett liegt bei 20–80 €/m² je nach Holzart und Aufbau. Hinzu kommen Trittschalldämmung (2–5 €/m²) und Sockelleisten (1–4 €/lfdm). Der Einbau durch einen Fachbetrieb kostet zusätzlich 10–25 €/m².',
      },
      {
        frage: 'Wie viele Sockelleisten brauche ich?',
        antwort: 'Berechnen Sie den Raumumfang (2 × Länge + 2 × Breite) und addieren Sie 10 % Reserve für Schnitte. Sockelleisten werden in Stücken von 2,40 m verkauft. Türöffnungen müssen nicht abgezogen werden, da Sie an den Zargen Übergangsprofile oder Abschlüsse setzen.',
      },
      {
        frage: 'Kann ich den Laminat-Rechner auch für Vinyl und Parkett nutzen?',
        antwort: 'Ja. Der Rechner funktioniert für alle Klick-Bodenbeläge: Laminat, Vinyl, Parkett und Kork. Entscheidend sind Raumfläche, Paketgröße und Verlegemuster. Die Verschnitt-Werte gelten für alle diese Materialien gleichermaßen.',
      },
    ],
    quellen: [
      { titel: 'Laminat-Bedarfsberechnung — Methodik', hinweis: 'Bedarf = Raumfläche × Verschnittzuschlag (gerade/Schiffsboden ~10 %, diagonal ~15 %, Fischgrät ~20 %), aufgerundet auf volle Pakete. Sockelleisten = Umfang + 10 %, Trittschall = Fläche + 5 %. Werte sind Richtwerte.' },
    ],
  },
  {
    slug: 'beton-rechner',
    letzteAktualisierung: '2026-12-23',
    titel: 'Beton-Rechner',
    beschreibung: 'Betonmenge berechnen: Kubikmeter und benötigte Säcke für Fundament, Bodenplatte und Pfosten.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Beton-Rechner — Betonmenge & Säcke berechnen',
    metaDescription: 'Betonmenge kostenlos berechnen — Volumen, Gewicht und Säcke für Fundament, Bodenplatte oder Pfosten. Mit Zuschlag und Kostenvergleich.',
    keywords: ['beton rechner', 'betonmenge berechnen', 'beton säcke', 'fundament beton', 'beton kubikmeter', 'fertigbeton', 'lieferbeton'],
    icon: '🧱',
    beispiel: 'Bodenplatte 3 × 2 × 0,15 m = 0,9 m³ + 10 % = 0,99 m³. Gewicht: 2.376 kg. Säcke (25 kg): 83 Stück.',
    faq: [
      {
        frage: 'Wie viel Beton brauche ich für ein Fundament?',
        antwort: 'Berechnen Sie Länge × Breite × Tiefe. Ein Streifenfundament von 6 × 0,3 × 0,8 m benötigt 1,44 m³ Beton. Mit 10 % Zuschlag: 1,58 m³. Das sind etwa 3.800 kg — hier ist Lieferbeton die richtige Wahl. Für ein einzelnes Pfosten-Punktfundament (30 cm Durchmesser, 80 cm tief) reichen ca. 2 Säcke à 25 kg.',
      },
      {
        // W185: vorher „Ab etwa 0,5 m³ … als Lieferbeton 80–120 € plus Anfahrt“. Preislisten 2026 (Siemsen,
        // Heidelberg Materials): C20/25–C25/30 rund 180–215 €/m³ netto, unter 7,5 m³ Differenz × 24–25 €/m³.
        // Modell der Lib (195 € + 25 € Mindermenge, × 1,19): 1 m³ 425,43 € vs. 84 Säcke 546 €; 0,5 m³ 324,28 € vs. 273 €.
        frage: 'Ab wann lohnt sich Lieferbeton?',
        antwort: 'Rechnerisch ab etwa 0,7 m³ (rund 60 Säcke à 25 kg). Transportbeton der Klassen C20/25 bis C25/30 kostet laut Preislisten 2026 rund 180–215 € je m³ netto. Bei Kleinmengen kommt ein Mindermengenzuschlag hinzu: Unter 7,5 m³ je Fahrzeug berechnen viele Werke die fehlende Menge mit rund 25 € je m³. 1 m³ Lieferbeton kostet so rund 425 € inklusive MwSt., als Sackware (84 Säcke à 6,50 €) rund 546 €. Bei 0,5 m³ ist die Sackware mit rund 273 € dagegen günstiger als Lieferbeton (rund 324 €). Dazu kommt die gesparte Mischarbeit; eine Betonpumpe oder die Anfahrt außerhalb des Liefergebiets kosten extra.',
      },
      {
        frage: 'Wie viel wiegt ein Kubikmeter Beton?',
        antwort: 'Normalbeton wiegt ca. 2.400 kg/m³ (2,4 Tonnen). Das ist wichtig für den Transport: Eine Palette 25-kg-Säcke (42 Stück) wiegt über eine Tonne und ergibt nur 0,5 m³ Beton. Bedenken Sie die Tragfähigkeit Ihres Fahrzeugs und die Erreichbarkeit der Baustelle.',
      },
      {
        frage: 'Was bedeutet der Zuschlag?',
        antwort: 'Der Zuschlag ist ein Sicherheitspuffer für Schwund, Verschütten und Unebenheiten. 10 % sind empfohlen. Bei sehr unebenen Untergründen oder komplizierten Schalungen sollten Sie 15–20 % einplanen. Restbeton kann für kleine Projekte (Gehwegplatten, Pfosten) verwendet werden.',
      },
      {
        frage: 'Kann ich den Rechner auch für Mörtel oder Estrich verwenden?',
        antwort: 'Für Estrich und Putz nutzen Sie besser den Estrich-Rechner, der die materialspezifischen Dichten berücksichtigt. Mörtel hat eine ähnliche Dichte wie Beton (ca. 2.200 kg/m³), aber die benötigte Menge ist wegen der dünneren Schichten ganz anders.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was der Beton-Rechner leistet',
        html: `<p>Dieser Rechner ermittelt die benötigte <strong>Betonmenge</strong> für Fundamente, Bodenplatten, Pfostenlöcher und Stützen. Aus den Abmessungen berechnet er das Volumen in Kubikmetern, daraus das Gewicht und die Anzahl der Fertigbeton-Säcke — und stellt die Kosten von Sackware und Lieferbeton gegenüber. So lässt sich vor dem Einkauf einschätzen, welcher Bezugsweg sich lohnt.</p><p>Ein häufiger Stolperstein ist die <strong>Maßeinheit</strong>: Alle Längen müssen in Metern eingegeben werden. Eine 15 cm dicke Bodenplatte sind 0,15 m, nicht 15 — ein hier verrutschtes Komma vervielfacht die Menge. Wer das Volumen verschiedener Formen zur Kontrolle separat nachrechnen möchte, kann den <a href="/mathe/volumenrechner">Volumenrechner</a> nutzen. Wichtig ist außerdem: Bei tragenden Bauteilen liefert dieser Rechner nur die Materialmenge, nicht die statisch erforderliche Festigkeitsklasse oder Bewehrung — dafür braucht es eine Fachplanung. Für lose verfüllte Pfostenlöcher oder Gartenmäuerchen genügt das Ergebnis als Orientierung; sobald Lasten abgetragen werden, beginnt die Sache aber bei der Statik, nicht beim Materialeinkauf.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Bodenplatte 3 × 2 × 0,15 m',
        schritte: [
          { label: 'Abmessungen', formel: 'L × B × H', ergebnis: '3 × 2 × 0,15 m' },
          { label: 'Volumen', formel: '3 × 2 × 0,15', ergebnis: '0,9 m³' },
          { label: 'Mit 10 % Zuschlag', formel: '0,9 × 1,10', ergebnis: '0,99 m³' },
          { label: 'Gewicht', formel: '0,99 × 2.400 kg/m³', ergebnis: '2.376 kg' },
          { label: 'Säcke à 25 kg', formel: '0,99 ÷ 0,012 m³/Sack', ergebnis: '83 Säcke' },
          { label: 'Sackware-Kosten', formel: '83 × 6,50 €', ergebnis: '≈ 539 €' },
          // W185: vorher „0,99 × 100 €/m³ ≈ 99 €“; Listenpreis 2026 + Mindermengenzuschlag, brutto (lib/berechnungen/beton.ts).
          { label: 'Lieferbeton (inkl. MwSt.)', formel: '(0,99 × 195 € + 6,51 m³ Mindermenge × 25 €) × 1,19', ergebnis: '≈ 423 €' },
        ],
        fazit: 'Für eine Bodenplatte von 3 × 2 m in 15 cm Dicke ergeben sich 0,9 m³, mit 10 % Zuschlag 0,99 m³ und damit rund 2,4 Tonnen Beton. Wichtig ist die Säckezahl: Sie wird über das Volumen gerechnet, nicht über das Gewicht. Ein 25-kg-Sack ergibt etwa 0,012 m³, also braucht man 0,99 ÷ 0,012 ≈ 83 Säcke — über das Gewicht (2.376 ÷ 25) käme man fälschlich auf 96. Sackware ist hier mit rund 539 € zudem teurer als Lieferbeton: Selbst mit Mindermengenzuschlag kostet der knappe Kubikmeter aus dem Werk rund 423 € inklusive MwSt.',
      },
      {
        typ: 'tabelle',
        titel: 'Festigkeitsklassen nach DIN EN 206',
        kopf: ['Klasse', 'Zementgehalt (ca.)', 'Typische Anwendung'],
        zeilen: [
          ['C8/10 (Magerbeton)', '~150 kg/m³', 'Sauberkeitsschicht, Pfosten verfüllen — nicht tragend'],
          ['C20/25', '~300 kg/m³', 'Streifenfundament, Garagen-/Terrassenplatte; Mindestklasse bewehrt'],
          ['C25/30', '~350 kg/m³', 'Einfamilienhaus-Fundament, Kellerwände, WU-Beton'],
        ],
        fussnote: 'Die Bezeichnung wie C20/25 nennt zwei Druckfestigkeiten in N/mm²: den am Zylinder und den am Würfel gemessenen Wert. Je höher die Klasse, desto mehr Zement und desto höher die Tragfähigkeit und Dichtigkeit. Magerbeton C8/10 ist bewusst zementarm und dient nur als nicht tragende Unterlage oder zum Verfüllen; weil er kaum Zement enthält, ist er günstig, aber eben nicht belastbar. Für bewehrte, tragende Bauteile ist C20/25 die übliche Mindestklasse; wo höhere Lasten oder drückendes Wasser auftreten, kommt C25/30 oder wasserundurchlässiger WU-Beton zum Einsatz. Auch die Umgebung spielt eine Rolle: Für außenliegende, frost- und taumittelbelastete Bauteile gelten zusätzliche Expositionsklassen, die die Mindestfestigkeit nach oben treiben. Welche Klasse statisch nötig ist, gehört in die Tragwerksplanung.',
      },
      {
        typ: 'vergleich',
        titel: 'Standardbeton C20/25 gegen C25/30',
        spalteA: 'C20/25 (Standard)',
        spalteB: 'C25/30 (Konstruktion)',
        zeilen: [
          { kriterium: 'Zementgehalt', a: '~300 kg/m³', b: '~350 kg/m³' },
          { kriterium: 'Typische Bauteile', a: 'Streifenfundament, Garagen-/Terrassenplatte', b: 'EFH-Fundament, Kellerwände' },
          { kriterium: 'Tragfähigkeit', a: 'Mindestklasse für bewehrten Beton', b: 'höhere Festigkeit und Dichtigkeit' },
          { kriterium: 'WU-Beton', a: 'in der Regel nicht', b: 'geeignet (Keller, Tiefgarage)' },
          { kriterium: 'Wann wählen', a: 'übliche private Bauteile', b: 'höhere Lasten, drückendes Wasser' },
          { kriterium: 'Verfügbarkeit', a: 'als Sackware und Lieferbeton', b: 'meist als Lieferbeton bestellt' },
          { kriterium: 'Magerbeton C8/10', a: 'als günstige Unterlage darunter eingesetzt', b: 'als nicht tragende Sauberkeitsschicht möglich' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Volumen-Richtwerte typischer Bauteile',
        kopf: ['Bauteil', 'Maße', 'Volumen'],
        zeilen: [
          ['Bodenplatte je m² (10 cm)', '1 m² × 0,10 m', '0,10 m³/m²'],
          ['Bodenplatte je m² (15 cm)', '1 m² × 0,15 m', '0,15 m³/m²'],
          ['Zaunpfosten-Fundament', '0,30 × 0,30 × 0,80 m', '0,072 m³'],
          ['Punktfundament', '0,40 × 0,40 × 0,80 m', '0,128 m³'],
          ['Streifenfundament je lfd. m', '0,30 × 0,80 m', '0,24 m³/m'],
        ],
        fussnote: 'Mit diesen Richtwerten lässt sich der Bedarf grob überschlagen: Eine 20 m² große Bodenplatte mit 15 cm Dicke braucht etwa 3 m³, ein 8 m langes Streifenfundament rund 1,9 m³. Mehrere gleiche Pfostenlöcher werden einfach mit ihrer Stückzahl multipliziert, statt jedes einzeln zu erfassen. Die Werte gelten ohne Zuschlag — für Schalungsübermaß und Verdichtungsverlust sind 5 bis 10 % aufzuschlagen. Unter Fundamenten gehört zudem eine frostfreie Schotterschicht, die nicht zum Betonvolumen zählt, aber mitgeplant werden muss. Bei unregelmäßigen Grundrissen zerlegt man die Fläche in einfache Rechtecke und addiert deren Volumen — genau das macht auch die L-Form-Option des Rechners.',
      },
      {
        typ: 'vergleich',
        titel: 'Sackware, Selbstmischen oder Transportbeton?',
        spalteA: 'Sackware / Selbstmischen',
        spalteB: 'Transportbeton (Lieferbeton)',
        zeilen: [
          // W185: vorher „~90–170 €/m³ plus Anfahrt“, Grenzen 0,5 / 1 / 0,8 m³; jetzt Preislisten 2026 mit
          // Mindermengenzuschlag — Break-even laut Lib bei rund 0,66 m³ (25-kg-Säcke) bzw. 0,75 m³ (40-kg-Säcke).
          { kriterium: 'Lohnt sich', a: 'kleine Mengen bis ~0,7 m³', b: 'ab etwa 0,7 m³ aufwärts' },
          { kriterium: 'Kosten', a: 'Sack 6,50–9,50 €, selbst gemischt ~40–80 €/m³', b: '~180–215 €/m³ netto, unter 7,5 m³ plus ~25 € je fehlendem m³' },
          { kriterium: 'Aufwand', a: 'von Hand oder Mischer, körperlich', b: 'fertig geliefert, schnell verbaut' },
          { kriterium: 'Qualität', a: 'schwankt mit Sorgfalt beim Mischen', b: 'werksgleich, definierte Festigkeitsklasse' },
          { kriterium: 'Break-even', a: 'bis ~0,7 m³ meist günstiger', b: 'ab ~0,7 m³ günstiger' },
          { kriterium: 'Mindestmenge', a: 'keine, sackweise frei', b: 'Kleinmengen möglich, unter 7,5 m³ mit Mindermengenzuschlag' },
          { kriterium: 'Lagerung', a: 'Säcke trocken lagern, sonst Klumpen', b: 'sofort verarbeiten, keine Lagerung' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rundes Punktfundament für einen Pfosten',
        schritte: [
          { label: 'Durchmesser × Höhe', formel: 'D × H', ergebnis: '0,30 × 0,80 m' },
          { label: 'Radius', formel: '0,30 ÷ 2', ergebnis: '0,15 m' },
          { label: 'Volumen', formel: 'π × 0,15² × 0,80', ergebnis: '≈ 0,057 m³' },
          { label: 'Mit 10 % Zuschlag', formel: '0,057 × 1,10', ergebnis: '≈ 0,062 m³' },
          { label: 'Gewicht', formel: '0,062 × 2.400', ergebnis: '≈ 149 kg' },
          { label: 'Säcke à 25 kg', formel: '0,062 ÷ 0,012', ergebnis: '6 Säcke' },
        ],
        fazit: 'Für ein rundes Pfostenfundament gilt die Zylinderformel: π mal Radius zum Quadrat mal Höhe. Bei 30 cm Durchmesser ist der Radius 0,15 m; mit 80 cm Tiefe ergibt das rund 0,057 m³, mit Zuschlag 0,062 m³. Daraus werden über das Sack-Volumen sechs 25-kg-Säcke. Entscheidend ist, den Durchmesser zu halbieren: Wer mit dem vollen Durchmesser statt dem Radius rechnet, erhält die vierfache Menge. Bei mehreren gleichen Pfosten multipliziert man das Ergebnis mit ihrer Anzahl. Sechs Säcke je Loch klingen nach wenig, doch bei zehn Pfosten sind es schon 60 Säcke — ab dieser Größenordnung lohnt der Blick auf Lieferbeton.',
      },
      {
        typ: 'vergleich',
        titel: 'Quader oder Zylinder — die richtige Formel',
        spalteA: 'Quader (L × B × H)',
        spalteB: 'Zylinder (π × (D/2)² × H)',
        zeilen: [
          { kriterium: 'Typische Bauteile', a: 'Bodenplatte, Streifenfundament, Stufe', b: 'Säule, Punktfundament, Pfostenloch' },
          { kriterium: 'Formel', a: 'Länge × Breite × Höhe', b: 'π × Radius² × Höhe' },
          { kriterium: 'Beispiel', a: '3 × 2 × 0,15 = 0,9 m³', b: 'π × 0,15² × 0,8 ≈ 0,057 m³' },
          { kriterium: 'Häufiger Fehler', a: 'cm statt m eingegeben', b: 'Durchmesser statt Radius' },
          { kriterium: 'Mischformen', a: 'L-Form aus zwei Rechtecken addieren', b: 'mehrere Säulen einzeln zählen' },
          { kriterium: 'Materialeffekt', a: 'große Fläche, hohes Gesamtvolumen', b: 'kompakt, oft wenige Säcke je Loch' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Aushärtung, Wetter und Frosttiefe',
        text: 'Beton erreicht seine Nennfestigkeit erst nach 28 Tagen — nach 3 Tagen sind es etwa 50 %, nach 7 Tagen rund 70 %. Begehbar ist er meist nach etwa drei Tagen. In den ersten sieben Tagen sollte die Oberfläche feucht gehalten werden (abdecken, befeuchten), damit der Beton nicht zu schnell austrocknet und Risse bekommt. Betoniert wird nicht unter +5 °C, da Frost das noch nicht erhärtete Gefüge zerstört; bei Hitze umgekehrt vor zu schnellem Austrocknen schützen. Frischbeton sollte innerhalb von rund 90 Minuten verarbeitet sein. Bei Fundamenten ist die Frosttiefe entscheidend: Sie müssen mindestens 80 cm tief gegründet werden, in Bergregionen bis 120 cm, sonst drohen Frosthebungen und Risse. Eine frostfreie Schotterschicht unter dem Beton gehört dazu. Gut zu wissen: Eine raschere Festigkeitsentwicklung lässt sich über die Betonsorte beeinflussen, nicht durch mehr Wasser — im Gegenteil senkt ein zu hoher Wasseranteil die Endfestigkeit spürbar.',
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Betonieren',
        punkte: [
          'Die passende Festigkeitsklasse wählen — bei tragenden Teilen nach statischer Vorgabe.',
          'Volumen je Bauteil berechnen und 5 bis 10 % Zuschlag für Schalung und Schwund aufschlagen.',
          // W185: vorher „Lieferbeton ab etwa 1 m³“; Break-even laut Rechner rund 0,7 m³.
          'Den Bezugsweg festlegen: Sackware für kleine Mengen, Lieferbeton ab etwa 0,7 m³ — der Rechner vergleicht beide Wege.',
          'Bei Fundamenten die Frosttiefe (mindestens 80 cm) und eine Schotterschicht einplanen.',
          'Bei tragenden Bauteilen und größeren Flächen die Bewehrung nach Statik einlegen.',
          'Das Wetter prüfen: nicht unter +5 °C und nicht bei starker Hitze betonieren.',
          'Die Nachbehandlung sicherstellen — verdichten und sieben Tage feucht halten.',
          'Genug Helfer und Mischkapazität bereitstellen; Frischbeton ist nur rund 90 Minuten verarbeitbar.',
          'Bei rundem Querschnitt mit dem Radius rechnen, nicht mit dem vollen Durchmesser.',
          'Alle Maße in Meter umrechnen, bevor das Volumen berechnet wird — 15 cm sind 0,15 m.',
        ],
      },
      {
        typ: 'text',
        titel: 'Vom Fundament zum fertigen Aufbau',
        html: `<p>Der Beton ist die tragende Basis, auf der weitere Schichten folgen. Auf einer ausgehärteten Bodenplatte kommt im Hochbau meist zunächst eine Dämmung und darauf der <strong>Estrich</strong> als Ausgleichsschicht — dessen Materialbedarf lässt sich mit dem <a href="/wohnen/estrich-rechner">Estrich-Rechner</a> ermitteln. Den abschließenden Belag wie Fliesen plant anschließend der <a href="/wohnen/fliesenbedarf-rechner">Fliesenbedarf-Rechner</a>. So baut eine Schicht auf der nächsten auf.</p><p>Wichtig ist die Reihenfolge und die Geduld dazwischen: Erst wenn der Beton ausreichend erhärtet und ein eventueller Estrich belegreif getrocknet ist, geht es weiter. Wer hier Zeit spart, riskiert Risse und Feuchteschäden im fertigen Aufbau. Bei tragenden Bauteilen steht ohnehin die Fachplanung am Anfang: Festigkeitsklasse, Bewehrung und Gründungstiefe gehören in fachkundige Hände, bevor der erste Kubikmeter Beton angerührt wird. Für Gartenprojekte wie Zaunpfosten, Wäschespinnen oder ein Mäuerchen reicht dagegen die hier ermittelte Menge gut aus — hier ist der Beton kein Tragwerk, sondern schlicht ein schweres Fundament gegen Wind und Wackeln.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Richtwerte — keine Tragwerksplanung',
        text: 'Die berechneten Mengen sind Richtwerte. Die Sack-Ergiebigkeit schwankt herstellerabhängig um etwa ±15 % — maßgeblich ist die Angabe auf dem Sack-Etikett, nicht der Mittelwert des Rechners. Vor allem aber gilt: Tragende Bauteile wie Fundamente, Decken, Stützen und Kellerwände müssen statisch bemessen und nach DIN EN 206 / DIN 1045-2 ausgeführt und bewehrt werden. Dieser Rechner liefert ausschließlich die Materialmenge und ersetzt weder die Tragwerksplanung durch einen Statiker noch die Wahl der richtigen Festigkeitsklasse und Bewehrung. Bei Fundamenten, erdberührten oder wasserbelasteten Bauteilen und überall, wo Lasten abgetragen werden, ist fachlicher Rat zwingend. Nutzen Sie das Ergebnis als unverbindliche Mengen- und Kostenschätzung für die Vorplanung, nicht als Bauanweisung. Auch die genannten Preise sind grobe Richtwerte und schwanken regional sowie mit der bestellten Menge erheblich — ein konkretes Angebot des Baustoffhändlers oder Betonwerks ist am Ende maßgeblich.',
      },
    ],
    quellen: [
      { titel: 'DIN EN 206 / DIN 1045-2 (Beton)', hinweis: 'Festigkeitsklassen C8/10 (Mager), C20/25 (Standard privat), C25/30 (EFH-Fundament/WU); Nennfestigkeit nach 28 Tagen. Tragende Bauteile statisch zu bemessen.' },
      { titel: 'Trockenbeton-Ergiebigkeit (Hersteller/Praxis)', hinweis: '40-kg-Sack ≈ 17–20 L, 25-kg-Sack ≈ 10–14 L Frischbeton; ~60 Säcke/m³ (40 kg). Ergiebigkeit ±15 % herstellerabhängig, Sack-Etikett maßgeblich.' },
      { titel: 'Beton-Methodik', hinweis: 'Volumen Quader L×B×H bzw. Zylinder π×(D/2)²×H; Gewicht = Volumen × 2.400 kg/m³; Säcke = Volumen mit Zuschlag ÷ Sack-Volumen (25 kg = 0,012 m³). Lieferbeton = (Volumen × 195 € + Mindermenge bis 7,5 m³ × 25 €) × 1,19. Richtwerte, keine Statikberatung.' },
      // W185: Belege für den Lieferbetonpreis ergänzt (vorher ohne Quelle, 100 €/m³).
      { titel: 'Siemsen — Preisliste 2026 Transportbeton und Betonpumpen', url: 'https://www.siemsen.de/fileadmin/content/Preisliste_2026_Transportbeton_und_Betonpumpen.pdf', hinweis: 'Gültig ab 01.01.2026, netto: C20/25 F3 0/16 181,50 €/m³, C25/30 185,00–187,50 €/m³; unter 7,5 m³ je fehlendem m³ 25 €.' },
      { titel: 'Heidelberg Materials — Preisliste Beton Nordrhein-Westfalen 2026', url: 'https://www.heidelbergmaterials.de/system/files/2025-09/Preisliste%20Heidelberg%20Materials%20Beton_Nordrhein-Westfalen_2026.pdf', hinweis: 'Gültig ab 01.10.2025, netto: C20/25 208–210 €/m³, C25/30 213 €/m³ zzgl. Pflichtzuschläge; unter 7,5 m³ Differenz × 25 €/m³.' },
    ],
  },
  {
    slug: 'estrich-rechner',
    letzteAktualisierung: '2026-06-27',
    titel: 'Estrich-Rechner',
    beschreibung: 'Estrich- und Putzmenge berechnen: Materialbedarf in kg und Säcke für Boden und Wand.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Estrich-Rechner — Materialbedarf berechnen',
    metaDescription: 'Estrich- und Putzmenge kostenlos berechnen — Zementestrich, Fließestrich, Kalkzement- und Gipsputz. Gewicht, Säcke und Kosten.',
    keywords: ['estrich rechner', 'estrich menge berechnen', 'estrich bedarf', 'putz rechner', 'verputz menge', 'zementestrich', 'fließestrich'],
    icon: '🏗️',
    beispiel: '20 m² Zementestrich, 50 mm: Volumen 1,0 m³, Gewicht 2.000 kg, 53 Säcke à 40 kg (~424 €).',
    faq: [
      {
        frage: 'Wie dick muss Estrich sein?',
        antwort: 'Auf Fußbodenheizung: mindestens 45 mm über den Heizungsrohren (gesamt oft 65–75 mm). Ohne Heizung: 35–45 mm auf Dämmung, 25–30 mm direkt auf Beton. Die Mindestdicke hängt von der Nutzung ab — bei schweren Möbeln oder Gewerberäumen mehr.',
      },
      {
        frage: 'Was ist besser — Zementestrich oder Fließestrich?',
        antwort: 'Fließestrich ist einfacher zu verarbeiten (selbstnivellierend) und ideal für Fußbodenheizung. Zementestrich ist günstiger, robuster und auch für Nassräume geeignet. Für Heimwerker ist Fließestrich bequemer, für Profis ist Zementestrich Standard.',
      },
      {
        frage: 'Wie lange muss Estrich trocknen?',
        antwort: 'Faustregel: 1 cm Schichtdicke = 1 Woche Trocknungszeit bei Zementestrich. Ein 5 cm dicker Estrich braucht also mindestens 5 Wochen. Fließestrich trocknet etwas schneller. Vor dem Verlegen des Bodenbelags muss die Restfeuchte gemessen werden (CM-Messung).',
      },
      {
        frage: 'Wie viel Putz brauche ich für einen Raum?',
        antwort: 'Berechnen Sie die Wandfläche (Umfang × Raumhöhe − Fenster/Türen). Ein Raum mit 4 × 5 m und 2,50 m Höhe hat ca. 45 m² Wandfläche (minus Öffnungen). Bei 15 mm Kalkzement-Putz: 45 × 0,015 × 1.600 = 1.080 kg, also ca. 36 Säcke à 30 kg.',
      },
      {
        frage: 'Kann ich Gipsputz im Badezimmer verwenden?',
        antwort: 'Nein — Gipsputz ist nicht feuchtigkeitsbeständig. Im Badezimmer, in der Küche (Spritzbereich) und in Kellerräumen verwenden Sie Kalkzement-Putz. Unter Fliesen im Nassbereich ist zusätzlich eine Abdichtung (Flüssigfolie) Pflicht.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was der Estrich-Rechner leistet',
        html: `<p>Dieser Rechner ermittelt den Materialbedarf für zwei Bauaufgaben: <strong>Estrich</strong> als tragende Ausgleichsschicht auf dem Boden und <strong>Putz</strong> als Beschichtung der Wand. In beiden Fällen wird aus Fläche und Schichtdicke das Volumen bestimmt, daraus über die Materialdichte das Gewicht und schließlich die Anzahl der benötigten Säcke — jeweils mit 5 % Reserve für Verschnitt und Schwund.</p><p>Entscheidend sind zwei Eingaben: die <strong>Materialwahl</strong> (Zement- oder Fließestrich am Boden, Kalkzement- oder Gipsputz an der Wand) und die <strong>Dicke</strong>, denn beide gehen direkt in die Menge ein. Schon wenige Millimeter mehr Dicke summieren sich auf großer Fläche zu erheblichem Mehrbedarf. Voraussetzung für ein belastbares Ergebnis ist die korrekt gemessene Fläche; bei verwinkelten Räumen hilft der <a href="/mathe/flaechenrechner">Flächenrechner</a>, Teilflächen sauber zusammenzuführen. Die ausgewiesenen Mengen und Kosten sind Richtwerte — maßgeblich bleibt das Datenblatt des konkreten Produkts. Wer Trockenmörtel selbst anmischt, sollte zudem ausreichend sauberes Anmachwasser und ein passendes Rührwerk bereithalten, denn die Materialmengen sind beträchtlich.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Zementestrich für 20 m² bei 50 mm',
        schritte: [
          { label: 'Fläche', formel: '', ergebnis: '20 m²' },
          { label: 'Schichtdicke', formel: '50 mm = 0,05 m', ergebnis: '0,05 m' },
          { label: 'Volumen', formel: '20 × 0,05', ergebnis: '1,0 m³' },
          { label: 'Gewicht', formel: '1,0 m³ × 2.000 kg/m³', ergebnis: '2.000 kg' },
          { label: 'Mit 5 % Reserve', formel: '2.000 × 1,05', ergebnis: '2.100 kg' },
          { label: 'Säcke à 40 kg', formel: '2.100 ÷ 40, aufgerundet', ergebnis: '53 Säcke' },
          { label: 'Materialkosten', formel: '53 × 8 €', ergebnis: '≈ 424 €' },
        ],
        fazit: 'Für 20 m² Zementestrich in 50 mm Dicke ergeben sich rund 2.000 kg Trockenmaterial — bei einer Dichte von 2.000 kg/m³ und einem Volumen von genau einem Kubikmeter. Mit den üblichen 5 % Reserve sind es 2.100 kg, also 53 Säcke à 40 kg und etwa 424 € Materialkosten. Auffällig ist das Gewicht: Eine kleine Fläche bringt schnell über zwei Tonnen Material zusammen, was beim Transport bedacht sein will. Die Reserve fängt Schwund, Mischverluste und kleine Unebenheiten im Untergrund ab.',
      },
      {
        typ: 'tabelle',
        titel: 'Material-Übersicht: Dichte, Sackgröße, Einsatz',
        kopf: ['Material', 'Dichte', 'Sackgröße', 'Typischer Einsatz'],
        zeilen: [
          ['Zementestrich', '2.000 kg/m³', '40 kg', 'Boden, robust, auch Nassraum/außen'],
          ['Fließestrich (Calciumsulfat)', '1.800 kg/m³', '25 kg', 'Boden, selbstnivellierend, ideal für FBH'],
          ['Kalkzement-Putz', '1.600 kg/m³', '30 kg', 'Wand innen und außen, auch Feuchtraum'],
          ['Gipsputz', '1.200 kg/m³', '30 kg', 'Wand, nur trockene Innenräume'],
        ],
        fussnote: 'Die Dichte bestimmt, wie schwer ein Kubikmeter des fertigen Materials ist, und geht direkt in die Mengenrechnung ein. Zementestrich ist mit 2.000 kg/m³ am schwersten und robustesten, Gipsputz mit 1.200 kg/m³ am leichtesten. Estriche werden in deutlich größerer Dicke eingebaut als Putze, weshalb am Boden viel mehr Material anfällt als an der Wand. Die Sackgrößen unterscheiden sich je Produkt — der Rechner berücksichtigt das automatisch und rechnet das Gewicht auf ganze Säcke um.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Derselbe Raum mit Fließestrich bei 45 mm',
        schritte: [
          { label: 'Fläche', formel: '', ergebnis: '20 m²' },
          { label: 'Schichtdicke', formel: '45 mm = 0,045 m', ergebnis: '0,045 m' },
          { label: 'Volumen', formel: '20 × 0,045', ergebnis: '0,9 m³' },
          { label: 'Gewicht', formel: '0,9 m³ × 1.800 kg/m³', ergebnis: '1.620 kg' },
          { label: 'Mit 5 % Reserve', formel: '1.620 × 1,05', ergebnis: '1.701 kg' },
          { label: 'Säcke à 25 kg', formel: '1.701 ÷ 25, aufgerundet', ergebnis: '69 Säcke' },
          { label: 'Materialkosten', formel: '69 × 12 €', ergebnis: '≈ 828 €' },
        ],
        fazit: 'Derselbe Raum mit Fließestrich zeigt den Materialeinfluss: Bei der geringeren Dichte von 1.800 kg/m³ und der zulässig dünneren Schicht von 45 mm fällt mit 1.620 kg weniger Gewicht an als beim Zementestrich. Wegen der kleineren 25-kg-Säcke werden es trotzdem 69 Stück, und durch den höheren Sackpreis liegen die Materialkosten mit rund 828 € deutlich über dem Zementestrich. Das verdeutlicht: Material und zulässige Dicke verändern Gewicht, Säckezahl und Kosten gleichzeitig. Fließestrich punktet dafür mit selbstnivellierender Verarbeitung und besserer FBH-Eignung — der Mehrpreis erkauft handfeste Vorteile.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Mindestdicken nach DIN 18560',
        text: 'Die Schichtdicke ist nicht frei wählbar, sondern in der DIN 18560-2 geregelt. Für schwimmenden Estrich auf Dämmung gilt im Wohnbereich: Zementestrich mindestens 45 mm, Calciumsulfat-/Fließestrich mindestens 35 bis 40 mm. Verbundestrich direkt auf dem Rohbeton kommt mit rund 25 bis 30 mm aus, Estrich auf Trennlage liegt dazwischen. Bei Fußbodenheizung zählt die Überdeckung über den Heizrohren: mindestens 45 mm beim Zement, 35 mm beim Calciumsulfat — mit einem 16 bis 17 mm starken Rohr ergibt das Gesamtdicken um 60 bis 62 mm (Zement) beziehungsweise 51 bis 52 mm (Calciumsulfat). Zu dünner Estrich neigt zu Rissen und Verformung, zu dicker verlängert die Trocknung und treibt die Kosten. Die statisch erforderliche Dicke hängt zudem von der Nutzlast ab — in Wohnräumen gelten andere Werte als in Gewerbe- oder Lagerflächen. Im Zweifel gibt das Estrich-Datenblatt die zulässige Mindestdicke je Anwendung an.',
      },
      {
        typ: 'text',
        titel: 'Aufbauarten: schwimmend, Verbund oder Trennlage',
        html: `<p>Estrich wird auf drei grundlegend verschiedene Arten eingebaut. Der <strong>schwimmende Estrich</strong> liegt auf einer Dämmschicht und ist durch einen Randdämmstreifen vom Mauerwerk entkoppelt — er bietet Tritt- und Wärmeschutz und ist im Wohnungsbau der Standard, etwa über Fußbodenheizungen. Der <strong>Verbundestrich</strong> wird fest mit dem tragenden Untergrund verbunden und eignet sich für hohe Lasten bei geringer Aufbauhöhe, etwa in Garagen oder Kellern.</p><p>Dazwischen liegt der <strong>Estrich auf Trennlage</strong>, der durch eine Folie vom Untergrund getrennt, aber nicht gedämmt ist. Welche Variante passt, hängt von Schall- und Wärmeschutz, Aufbauhöhe und Belastung ab. Beim Verbundestrich auf Rohbeton entscheidet die Qualität des Untergrunds über das Ergebnis — wie viel Beton für eine tragende Bodenplatte nötig ist, lässt sich mit dem <a href="/wohnen/beton-rechner">Beton-Rechner</a> abschätzen. In jedem Fall gehört ein Randdämmstreifen rund um die Fläche dazu, damit der Estrich arbeiten kann, ohne zu reißen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wandputz: 30 m² mit 12 mm Kalkzement',
        schritte: [
          { label: 'Wandfläche (abzgl. Öffnungen)', formel: '', ergebnis: '30 m²' },
          { label: 'Schichtdicke', formel: '12 mm = 0,012 m', ergebnis: '0,012 m' },
          { label: 'Volumen', formel: '30 × 0,012', ergebnis: '0,36 m³' },
          { label: 'Gewicht', formel: '0,36 m³ × 1.600 kg/m³', ergebnis: '576 kg' },
          { label: 'Mit 5 % Reserve', formel: '576 × 1,05', ergebnis: '605 kg' },
          { label: 'Säcke à 30 kg', formel: '605 ÷ 30, aufgerundet', ergebnis: '21 Säcke' },
        ],
        fazit: 'Wandputz braucht ein Vielfaches weniger Material als Estrich, weil die Schichtdicke mit 10 bis 15 mm winzig ist im Vergleich zu den 45 mm und mehr am Boden. Für 30 m² Wand mit 12 mm Kalkzement-Putz fallen nur 576 kg an, mit Reserve 605 kg, also 21 Säcke à 30 kg. Würde man dieselbe Fläche als Estrich mit 50 mm ausführen, käme man auf ein Mehrfaches an Gewicht. Genau deshalb wählt der Rechner getrennte Listen für Boden und Wand. Beim Aufmaß der Wand gilt: Umfang mal Raumhöhe, dann Türen, Fenster und größere Aussparungen abziehen.',
      },
      {
        typ: 'tabelle',
        titel: 'Trocknungszeiten und Restfeuchte',
        kopf: ['Material / Dicke', 'Faustregel Trocknung', 'Hinweis'],
        zeilen: [
          ['Zementestrich bis 4 cm', '~1 Woche je cm', '4 cm ≈ 4 Wochen'],
          ['Zementestrich über 4 cm', '~2 Wochen je cm', 'überproportional langsamer'],
          ['Fließestrich / Calciumsulfat', '~5–7 Tage', 'rund dreimal schneller'],
          ['Restfeuchte vor Belag', '≤ 2,0 %', '≤ 1,8 % bei Fußbodenheizung'],
        ],
        fussnote: 'Die Trocknungszeit ist kein Detail, sondern entscheidet über die Haltbarkeit des späteren Bodenbelags: Wird zu früh verlegt, drohen Feuchteschäden, Schimmel und Ablösungen. Die Faustregel von rund einer Woche je Zentimeter gilt nur für Zementestrich bis vier Zentimeter und unter guten Bedingungen — dickere Schichten trocknen überproportional langsamer. Vor dem Verlegen ist die Belegreife zwingend durch eine CM-Messung zu prüfen; sie misst die tatsächliche Restfeuchte. Erst wenn die Grenzwerte unterschritten sind, darf der Belag aufgebracht werden. Heizestriche werden zusätzlich nach einem Aufheizprotokoll funktionsgeheizt.',
      },
      {
        typ: 'vergleich',
        titel: 'Zementestrich gegen Fließestrich',
        spalteA: 'Zementestrich',
        spalteB: 'Fließestrich (Calciumsulfat)',
        zeilen: [
          { kriterium: 'Verarbeitung', a: 'abziehen, Erfahrung nötig', b: 'selbstnivellierend, fließt eben aus' },
          { kriterium: 'Mindestdicke (schwimmend)', a: '≥ 45 mm', b: '≥ 35–40 mm, geringere Aufbauhöhe' },
          { kriterium: 'Fußbodenheizung', a: 'gut geeignet', b: 'sehr gut, bessere Wärmeleitung' },
          { kriterium: 'Feuchte', a: 'unempfindlich, Nassraum und außen', b: 'empfindlich, nur trockene Innenräume' },
          { kriterium: 'Trocknung', a: 'langsam (~1 Woche/cm)', b: 'schnell (5–7 Tage)' },
          { kriterium: 'Kosten', a: 'günstiger pro Sack', b: 'höherer Materialpreis' },
          { kriterium: 'Eignung', a: 'Standard für Profis, Nassraum', b: 'bequem für Heimwerker, FBH' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Estrich-Einbau',
        punkte: [
          'Material und Aufbauart (schwimmend, Verbund, Trennlage) nach Nutzung und Untergrund wählen.',
          'Die nötige Mindestdicke nach DIN 18560 prüfen, bei Fußbodenheizung die Rohrüberdeckung beachten.',
          'Die Menge inklusive 5 % Reserve berechnen und gegen das Hersteller-Datenblatt abgleichen.',
          'Randdämmstreifen an allen Wänden und Durchbrüchen vorsehen, damit der Estrich arbeiten kann.',
          'Den Untergrund reinigen, prüfen und bei Bedarf grundieren (Tiefengrund) für gute Haftung.',
          'Genügend Trockenzeit einplanen und die Belegreife vor dem Belag per CM-Messung bestätigen.',
          'Bei Heizestrich das Aufheizprotokoll führen, bevor der Bodenbelag verlegt wird.',
          'Beim Material den Einsatzort beachten: Gipsputz und Fließestrich nicht im Nassbereich verwenden.',
          'Genug Helfer und passendes Werkzeug bereithalten — Estrich muss zügig in einem Zug eingebaut werden.',
        ],
      },
      {
        typ: 'text',
        titel: 'Nach dem Estrich kommt der Belag',
        html: `<p>Der Estrich ist die Grundlage, nicht das Finish. Erst nach vollständiger Trocknung und bestätigter Belegreife folgt der eigentliche Bodenbelag — Fliesen, Laminat, Parkett oder Vinyl. Wer direkt im Anschluss fliesen möchte, kann den Materialbedarf dafür gleich mit dem <a href="/wohnen/fliesenbedarf-rechner">Fliesenbedarf-Rechner</a> ermitteln und so Estrich und Belag in einem Rutsch planen.</p><p>Wichtig ist die Reihenfolge: Ein zu früh verlegter Belag auf noch feuchtem Estrich ist eine der häufigsten Ursachen für spätere Bauschäden. Lieber ein paar Tage länger warten und die Restfeuchte messen, als den fertigen Boden zu riskieren. Auch der Untergrund will passend vorbereitet sein — bei Fliesen etwa mit Grundierung und in Nassräumen mit einer Abdichtung unter dem Belag. So greifen Estrich, Vorbereitung und Belag sauber ineinander, und der Aufbau hält dauerhaft. Bei Fußbodenheizung kommt das Funktionsheizen hinzu: Der Estrich wird nach einem festen Protokoll langsam aufgeheizt und wieder abgekühlt, bevor der Belag verlegt wird — das bringt verbliebene Restspannungen heraus.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Richtwerte, keine Statikberatung',
        text: 'Die berechneten Mengen sind Richtwerte und können durch Dichte- und Mischungsschwankungen, den Wassergehalt und die Saugfähigkeit des Untergrunds abweichen — verbindlich sind die Verbrauchs- und Mengenangaben auf dem Hersteller-Datenblatt des konkreten Produkts. Die genannten Mindestdicken nach DIN 18560 sind allgemeine Anhaltspunkte; die statisch und bauphysikalisch erforderliche Dicke hängt von Nutzlast, Aufbau und Dämmung ab und ist projektabhängig. Diese Schätzung ersetzt weder die Planung durch einen Estrichfachbetrieb noch die Beurteilung durch einen Statiker. Bei Fußbodenheizung, hohen Lasten, Nassräumen oder unsicherem Untergrund sollte fachlicher Rat eingeholt werden. Nutzen Sie das Ergebnis als Vorkalkulation für Materialeinkauf und Kostenschätzung, nicht als verbindliche Bauanweisung. Auch die Kostenangaben sind grobe Durchschnittswerte — Großmengen im Baustoffhandel sind oft spürbar günstiger als Baumarktpreise, und regionale Unterschiede sind erheblich.',
      },
    ],
    quellen: [
      { titel: 'DIN 18560-2 (Estriche im Bauwesen)', hinweis: 'Mindestdicken: schwimmender Zementestrich ≥ 45 mm, Calciumsulfatestrich ≥ 35–40 mm; FBH-Mindestüberdeckung 45 mm (Zement) / 35 mm (Calciumsulfat).' },
      { titel: 'Estrich-Trocknung & Restfeuchte (Praxis/CM-Messung)', hinweis: 'Faustregel Zementestrich ~1 Woche/cm bis 4 cm; Belegreife bei Restfeuchte ≤ 2 % (≤ 1,8 % mit FBH); Fließestrich trocknet deutlich schneller.' },
      { titel: 'Estrich-Methodik', hinweis: 'Volumen = Fläche × Dicke; Gewicht = Volumen × Dichte (Zement 2000, Fließ 1800, Kalkzement-Putz 1600, Gips 1200 kg/m³); Säcke = Gewicht × 1,05 ÷ Sackgewicht. Richtwerte, Datenblatt maßgeblich.' },
    ],
  },
  {
    slug: 'balkon-solar-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Balkon-Solar-Rechner',
    beschreibung: 'Balkon-Solaranlage berechnen: Ertrag, Eigenverbrauch und Amortisation für 600W/800W Balkonkraftwerke.',
    kategorie: 'Wohnen & Energie',
    kategorieSlug: 'wohnen',
    metaTitle: 'Balkonsolar-Rechner — Ertrag & Amortisation',
    metaDescription: 'Balkonkraftwerk kostenlos berechnen — Ertrag, Eigenverbrauch, Amortisation und CO₂-Ersparnis für 600W/800W Anlagen. Mit Spartipps.',
    keywords: ['balkonkraftwerk rechner', 'balkon solar rechner', 'balkonkraftwerk ertrag', 'balkonkraftwerk amortisation', '800 watt balkonkraftwerk', 'mini pv anlage', 'stecker solaranlage'],
    icon: '☀️',
    beispiel: '800 W, Süd, Aufständerung: 0,8 × 950 × 1,0 × 0,9 = 684 kWh/Jahr. Eigenverbrauch 205 kWh × 33 ct (Festpreis-Neuvertrag 2026) = 67,65 € Ersparnis.',
    faq: [
      {
        frage: 'Wie viel spart ein Balkonkraftwerk pro Jahr?',
        antwort: 'Bei 800 W, Südausrichtung und 33 ct/kWh Strompreis (Festpreis-Neuvertrag 2026): ca. 60–80 € pro Jahr (bei 30 % Eigenverbrauch). Bei 37 ct/kWh (BDEW-Mittel) entsprechend mehr. Wer stromintensive Geräte gezielt tagsüber laufen lässt, kann auf 100–130 € kommen. Über 20 Jahre summiert sich das auf 1.200–2.600 € — abzüglich der Anschaffungskosten von 400–900 €.',
      },
      {
        frage: 'Wann rechnet sich ein Balkonkraftwerk?',
        antwort: 'Typischerweise nach 6–12 Jahren, abhängig von Preis, Ausrichtung und Eigenverbrauch. Budget-Anlagen (400 €) amortisieren sich schneller als Premium-Sets mit Speicher (900 €). Ab dem Break-even produziert die Anlage reinen Gewinn — bei einer Lebensdauer von 25+ Jahren ein gutes Geschäft.',
      },
      {
        frage: 'Warum nur 30 % Eigenverbrauch?',
        antwort: 'Ein Balkonkraftwerk produziert am meisten Strom mittags, wenn viele Haushalte wenig verbrauchen (Arbeit, Schule). Ohne Speicher wird der überschüssige Strom ins Netz eingespeist — ohne Vergütung. Mit Speicher oder gezieltem Lastmanagement (Geräte tagsüber laufen lassen) steigt der Eigenverbrauch auf 40–60 %.',
      },
      {
        frage: 'Brauche ich als Mieter eine Genehmigung?',
        antwort: 'Seit der WEG-Reform 2024 ist die Installation eines Balkonkraftwerks eine privilegierte bauliche Veränderung. Der Vermieter oder die WEG kann die Anbringung nicht mehr grundlos ablehnen — nur die Art der Installation (z. B. Bohrungen in die Fassade) kann geregelt werden. Eine Anmeldung beim Marktstammdatenregister ist trotzdem Pflicht.',
      },
      {
        frage: 'Was ist besser — 600 W oder 800 W?',
        antwort: '800 W ist seit 2024 der neue Standard und produziert ca. 33 % mehr Strom als 600 W. Die Mehrkosten sind gering (50–100 €). Bestehende 600-W-Anlagen können auf 800 W umgestellt werden, indem der Wechselrichter per Software-Update auf die neue Grenze gesetzt wird (herstellerabhängig).',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Balkonkraftwerk: der einfachste Einstieg in eigenen Solarstrom',
        html: `<p>Ein <strong>Balkonkraftwerk</strong> (Steckersolargerät oder Mini-PV-Anlage) ist der einfachste Weg zu eigenem Solarstrom — gerade für Mieterinnen und Mieter. Ein bis zwei Module hängen am Balkon, an der Fassade oder stehen im Garten und speisen über einen Wechselrichter direkt ins Hausnetz ein. Seit dem Solarpaket I 2024 darf der Wechselrichter bis 800 Watt liefern, die Anmeldung ist auf eine kurze Online-Eintragung geschrumpft, und ein Elektriker ist nicht mehr nötig.</p><p>Dieser Rechner schätzt für Ihre Modulleistung, Ausrichtung und Aufstellungsart den Jahresertrag, den selbst genutzten Anteil, die jährliche Stromkosten-Ersparnis, die CO₂-Einsparung und die Amortisationsdauer. Wer ein eigenes Dach hat und größer einsteigen möchte, vergleicht das Ergebnis mit dem <a href="/wohnen/photovoltaik-rechner">Photovoltaik-Rechner</a>; den eigenen Stromverbrauch als Bezugsgröße liefert der <a href="/wohnen/stromkosten-rechner">Stromkosten-Rechner</a>. Alle Werte sind Richtwerte für die erste Orientierung und ersetzen keine Vor-Ort-Planung. Anders als eine Aufdach-Anlage lässt sich ein Balkonkraftwerk jederzeit wieder abbauen und beim Umzug mitnehmen — das macht es besonders für Mietwohnungen attraktiv und zu einem risikoarmen Einstieg in die Solarstrom-Erzeugung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Balkonkraftwerk oder Aufdach-Anlage?',
        spalteA: 'Balkonkraftwerk',
        spalteB: 'Aufdach-PV-Anlage',
        zeilen: [
          { kriterium: 'Leistung', a: 'bis 800 W (Wechselrichter)', b: 'mehrere kWp, z. B. 8 kWp' },
          { kriterium: 'Kosten', a: '300–800 € (Komplett-Set)', b: '10.000 € und mehr' },
          { kriterium: 'Montage', a: 'selbst, ohne Elektriker', b: 'Fachbetrieb erforderlich' },
          { kriterium: 'Anmeldung', a: 'nur Marktstammdatenregister', b: 'MaStR plus Netzanschluss' },
          { kriterium: 'Einspeisevergütung', a: 'keine — nur Eigenverbrauch zählt', b: 'EEG-Vergütung für Überschuss' },
          { kriterium: 'Mieter-Tauglichkeit', a: 'ideal, jederzeit abbaubar', b: 'nur für Eigentümer' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: '800-W-Anlage, Süd, aufgeständert',
        schritte: [
          { label: 'Jahresertrag', formel: '0,8 kWp × 950 × 1,0 × 0,9', ergebnis: '684 kWh' },
          { label: 'Eigenverbrauch (30 %)', formel: '684 kWh × 0,30', ergebnis: '205 kWh' },
          { label: 'Stromkosten-Ersparnis', formel: '205 kWh × 33 ct', ergebnis: '67,65 €' },
          { label: 'CO₂-Einsparung', formel: `684 kWh × ${SM_KG} kg`, ergebnis: `≈ ${HZE(684 * STROMMIX_CO2.kgJeKwh)} kg` },
          { label: 'Amortisation (400-€-Set)', formel: '400 € ÷ 67,65 €', ergebnis: '≈ 6 Jahre' },
        ],
        fazit: 'Eine 800-Watt-Anlage mit zwei Modulen liefert nach Süden und aufgeständert rund 684 kWh im Jahr. Da Balkonkraftwerke keine Einspeisevergütung erhalten, zählt allein der Eigenverbrauch: Bei der typischen Quote von 30 % nutzt der Haushalt 205 kWh selbst und spart so 67,65 € pro Jahr. Ein günstiges 400-Euro-Set hat sich damit nach rund sechs Jahren bezahlt gemacht; ein teureres Premium-Set mit Speicher braucht entsprechend länger. Wer große Verbraucher gezielt in die Mittagsstunden legt, hebt die Eigenverbrauchsquote und verkürzt die Amortisation. Bei einem höheren Strompreis von 37 ct/kWh fällt die Ersparnis ebenfalls größer aus; in der Praxis reicht die Spanne von gut 40 € bis über 100 € pro Jahr.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: '800 VA Wechselrichter, bis 2.000 Wp Module',
        text: 'Seit dem Solarpaket I (16.05.2024, § 3 Nr. 43 EEG) gelten zwei getrennte Grenzen: Der Wechselrichter darf höchstens 800 Voltampere (VA) ins Hausnetz abgeben, die angeschlossenen Module dürfen aber zusammen bis 2.000 Wattpeak (Wp) leisten. Die 800er-Grenze bezieht sich also ausdrücklich auf den Wechselrichter-Ausgang, nicht auf die Modulleistung. Das klingt zunächst widersprüchlich, ist aber gewollt: Mehr Modulleistung über dem 800-W-Cap bringt vor allem morgens, abends und bei Ost-West-Ausrichtung zusätzlichen Ertrag, weil die Module dann näher an die volle Wechselrichterleistung herankommen. An sonnigen Mittagen wird die Spitze auf 800 W begrenzt — über den Tag gerechnet steigt der Ertrag dennoch. Ein Balkonkraftwerk mit etwa 1.700–2.000 Wp Modulen an einem 800-VA-Wechselrichter ist deshalb 2026 die gängige Empfehlung. Wer die Module in zwei Himmelsrichtungen montiert, etwa Ost und West, verteilt den Ertrag noch gleichmäßiger über den Tag und nutzt den Wechselrichter besser aus, weil sich die Erzeugungsspitzen nicht gegenseitig wegnehmen.',
      },
      {
        typ: 'vergleich',
        titel: 'Senkrecht an der Brüstung oder aufgeständert?',
        spalteA: 'Senkrecht an der Brüstung',
        spalteB: 'Aufgeständert (≈ 30°)',
        zeilen: [
          { kriterium: 'Ertragsfaktor', a: '70 % (steiler Winkel)', b: '90 % (nahezu optimal)' },
          { kriterium: 'Ertrag (800 W, Süd)', a: '~532 kWh', b: '~684 kWh' },
          { kriterium: 'Platzbedarf', a: 'gering, bündig am Geländer', b: 'mehr Tiefe für das Gestell' },
          { kriterium: 'Windlast', a: 'niedrig, dicht am Geländer', b: 'höher — sichere Befestigung wichtig' },
          { kriterium: 'Optik', a: 'unauffällig, flächenbündig', b: 'sichtbar abgewinkelt' },
          { kriterium: 'Typische Eignung', a: 'Mietbalkon mit wenig Platz', b: 'Flachdach, Terrasse, Garten' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Jahresertrag je Ausrichtung (800 W, aufgeständert)',
        kopf: ['Ausrichtung', 'Faktor', 'Ertrag', 'Eigenverbrauchs-Ersparnis'],
        zeilen: [
          ['Süd', '100 %', '684 kWh', '~67,65 €'],
          // W185: vorher ~57,50 € / ~47,40 €; balkon-solar.ts rundet erst die Eigenverbrauchs-kWh:
          // round(581 × 0,3) = 174 kWh × 33 ct = 57,42 €; round(479 × 0,3) = 144 kWh × 33 ct = 47,52 €.
          ['Süd-West / Süd-Ost', '85 %', '581 kWh', '~57,40 €'],
          ['West / Ost', '70 %', '479 kWh', '~47,50 €'],
          ['Nord', '60 %', '410 kWh', '~40,60 €'],
        ],
        fussnote: 'Die Werte gelten für eine 800-Watt-Anlage mit aufgeständerten Modulen (Faktor 0,9). Frei auf einem Flachdach oder im Garten optimal ausgerichtet (Faktor 1,0) liegt der Ertrag noch etwas höher, senkrecht an der Brüstung (Faktor 0,7) entsprechend niedriger. Süd liefert den höchsten Jahresertrag, doch West- und Ost-Anlagen erzeugen ihren Strom morgens und abends — also dann, wenn viele Haushalte tatsächlich Strom brauchen. Dadurch kann die Eigenverbrauchsquote bei Ost-West höher liegen und den geringeren Spitzenertrag teilweise ausgleichen. Selbst ein Nord-Balkon lohnt bei guter Aufständerung noch. Die Ersparnis ist mit 33 ct/kWh und 30 % Eigenverbrauch gerechnet; Verschattung und Wetter sind nicht berücksichtigt. Schon ein Geländer, ein Nachbarbalkon oder ein Baum, der über die Mittagsstunden Schatten wirft, kann den Ertrag deutlich drücken — ein verschattungsfreier Standort ist daher wichtiger als die letzte Stufe der idealen Ausrichtung.',
      },
      {
        typ: 'text',
        titel: 'Eigenverbrauch — der eigentliche Hebel',
        html: `<p>Anders als bei Aufdach-Anlagen gibt es für Balkonstrom <strong>keine Einspeisevergütung</strong>. Jede Kilowattstunde, die ungenutzt ins Netz fließt, bringt also nichts — nur der selbst verbrauchte Strom spart bares Geld. Genau deshalb ist die Eigenverbrauchsquote die wichtigste Stellschraube für die Wirtschaftlichkeit. Ohne weiteres Zutun liegt sie bei rund 30 %, weil die Anlage mittags am meisten liefert, wenn viele Haushalte außer Haus sind.</p><p>Mit etwas Lastmanagement steigt die Quote spürbar: Wasch- und Spülmaschine sowie Trockner per Zeitschaltuhr in die Mittagsstunden legen, das Warmwasser tagsüber bereiten und Dauerverbraucher wie Kühlschrank, Router und Standby-Geräte decken sich ohnehin gut mit der Tageserzeugung. So sind 40–50 % Eigenverbrauch realistisch. Wie viel das in Euro bringt, hängt an Ihrem <a href="/wohnen/stromkosten-rechner">Stromverbrauch und Strompreis</a> — und mit einer <a href="/wohnen/waermepumpen-rechner">Wärmepumpe</a> als großem Tagverbraucher steigt der nutzbare Anteil zusätzlich. Ein einfacher Energiekostenmesser an der Steckdose zeigt schnell, wie viel die Anlage tatsächlich liefert, und hilft dabei, stromintensive Aufgaben gezielt in die ertragreichen Stunden zu verschieben.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Anmeldung im Marktstammdatenregister — Schritt für Schritt',
        punkte: [
          'Ein kostenloses Benutzerkonto im Marktstammdatenregister (MaStR) der Bundesnetzagentur anlegen.',
          'Unter „Stromerzeugungsanlage" die vereinfachte Kategorie „Steckerfertige Solaranlage" wählen.',
          'Den Standort der Anlage angeben (Adresse, gegebenenfalls Wohneinheit).',
          'Modul- und Wechselrichterleistung sowie das Inbetriebnahmedatum eintragen.',
          'Die Zählernummer des Stromzählers bereithalten und eintragen.',
          'Die Registrierung innerhalb eines Monats nach Inbetriebnahme abschließen.',
          'Keine separate Anmeldung beim Netzbetreiber nötig — er wird über das MaStR automatisch informiert.',
          'Den Austausch eines alten Ferraris-Zählers gegen einen Zweirichtungszähler abwarten; er ist kostenlos.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stecker und Sicherheit',
        text: 'Für den Anschluss reicht laut der Produktnorm DIN VDE V 0126-95 (seit Dezember 2025) eine normale Schuko-Haushaltssteckdose, solange die Module nicht mehr als 960 Wattpeak leisten. Bei größeren Anlagen bis 2.000 Wp empfehlen die Normen eine spezielle Energiesteckvorrichtung, etwa einen Wieland-Stecker, den eine Elektrofachkraft setzt. In jedem Fall muss der Wechselrichter über einen NA-Schutz verfügen, also eine automatische Abschaltung bei Netzausfall — das verhindert, dass die Anlage bei Stromausfall weiter einspeist und Arbeiten am Netz gefährdet. Achten Sie beim Kauf auf ein CE-Kennzeichen, einen geprüften Wechselrichter und eine standsichere, windfeste Befestigung. Die Steckdose sollte fest installiert und unbeschädigt sein; Verlängerungen oder Mehrfachsteckdosen gehören nicht in den Anschluss eines Balkonkraftwerks. Im Zweifel lohnt der kurze Check durch eine Elektrofachkraft, besonders in älteren Gebäuden mit unklarer Leitungsabsicherung.',
      },
      {
        typ: 'checkliste',
        titel: 'Worauf Sie beim Kauf achten sollten',
        punkte: [
          'Einen Wechselrichter mit höchstens 800 VA Ausgangsleistung und integriertem NA-Schutz wählen.',
          'Module mit zusammen bis zu 2.000 Wp einplanen, um morgens und abends mehr Ertrag zu holen.',
          'Auf CE-Kennzeichnung, Hersteller-Garantie (Module oft 25 Jahre) und einen geprüften Wechselrichter achten.',
          'Die Aufstellung an den Standort anpassen — aufgeständert bringt deutlich mehr als senkrecht an der Brüstung.',
          'Eine standsichere, windfeste Halterung passend zu Balkon, Fassade, Flachdach oder Garten auswählen.',
          'Den Anschluss über eine fest installierte, unbeschädigte Steckdose ohne Mehrfachstecker vorsehen.',
          'Bei mehr als 960 Wp Modulleistung eine Energiesteckvorrichtung durch eine Elektrofachkraft setzen lassen.',
          'Komplett-Sets vergleichen — sie sind meist günstiger und ab Werk aufeinander abgestimmt.',
          'Einen Batteriespeicher nur ergänzen, wenn der Abendverbrauch hoch ist; sonst verlängert er die Amortisation.',
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Balkonkraftwerk mit oder ohne Speicher?',
        spalteA: 'Ohne Speicher',
        spalteB: 'Mit Speicher',
        zeilen: [
          { kriterium: 'Eigenverbrauchsquote', a: '30 %, mit Lastmanagement 40–50 %', b: '60–80 %' },
          { kriterium: 'Mehrkosten', a: 'keine', b: '300–800 € zusätzlich' },
          { kriterium: 'Amortisation', a: 'kurz, oft 4–8 Jahre', b: 'länger, oft grenzwertig' },
          { kriterium: 'Abendnutzung', a: 'kaum — Strom fehlt nach Sonnenuntergang', b: 'gut — gespeicherter Strom abrufbar' },
          { kriterium: 'Sinnvoll bei', a: 'Tagesverbrauch, kleinem Budget', b: 'hohem Abendverbrauch' },
        ],
      },
      {
        typ: 'text',
        titel: 'Recht und Steuer rund um das Balkonkraftwerk',
        html: `<p>Seit dem Solarpaket I ist die Installation eines Balkonkraftwerks eine <strong>privilegierte Maßnahme</strong>: Mieterinnen und Mieter haben nach § 554 BGB einen Anspruch auf Zustimmung des Vermieters, Wohnungseigentümer nach § 20 WEG einen Anspruch gegenüber der Eigentümergemeinschaft. Ablehnen lässt sich das nur in begründeten Ausnahmefällen — geregelt werden darf lediglich die Art der Befestigung, etwa aus Gründen der Statik, des Brandschutzes oder der Optik, nicht aber die Anbringung an sich. Ein kurzes, sachliches Schreiben an Vermieter oder Verwaltung mit Angabe des Modells und der geplanten Befestigung beugt Missverständnissen vor und beschleunigt die Zustimmung erfahrungsgemäß deutlich.</p><p>Steuerlich ist die Sache einfach: Auf Kauf und Installation fällt seit Januar 2023 keine Mehrwertsteuer an (0 % USt), und Einnahmen entstehen ohnehin keine, weil es keine Einspeisevergütung gibt. Ein alter Ferraris-Zähler, der rückwärtsläuft, wird übergangsweise geduldet, bis der Netzbetreiber ihn kostenlos gegen einen Zweirichtungszähler tauscht. Wer später aufs eigene Dach umsteigt, ermittelt die nötige Fläche mit dem <a href="/wohnen/dachflaechen-rechner">Dachflächen-Rechner</a>.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Schätzung für die Orientierung, keine Rechtsberatung',
        text: 'Dieser Rechner liefert eine unverbindliche Orientierung. Die ausgewiesenen Erträge sind Richtwerte — der tatsächliche Strom hängt von Standort, Verschattung, Modulqualität und Wetter ab, und die Eigenverbrauchsquote ist von Ihrem persönlichen Verbrauchsprofil abhängig. Die genannten Beträge gehen von 30 % Eigenverbrauch und einem Strompreis von 33 ct/kWh aus; mit anderem Verbrauch oder Tarif fallen sie höher oder niedriger aus. Die rechtlichen Hinweise geben den Stand 2026 wieder (Solarpaket I, DIN VDE V 0126-95, § 554 BGB, § 20 WEG) und können sich durch neue Gesetze oder Normen ändern. Sie ersetzen keine Rechts-, Steuer- oder Elektrofachberatung. Prüfen Sie vor dem Kauf die aktuelle Rechtslage und lassen Sie den Anschluss im Zweifel von einer Fachkraft abnehmen. Die Amortisation ist eine grobe Modellrechnung und keine Renditezusage; ob sich eine Anlage rechnet, bleibt eine individuelle Frage des Standorts, des Verbrauchs und des gewählten Sets.',
      },
    ],
    quellen: [
      { titel: 'Solarpaket I / § 3 Nr. 43 EEG (Steckersolargeräte)', hinweis: 'Wechselrichter max. 800 VA, Module max. 2.000 Wp; seit 16.05.2024; nur noch MaStR-Registrierung, keine Netzbetreiber-Anmeldung.' },
      { titel: 'Bundesnetzagentur — Marktstammdatenregister (Balkon-Solar)', hinweis: 'Registrierungspflicht innerhalb 1 Monat nach Inbetriebnahme; vereinfachte Kategorie „Steckerfertige Solaranlage" mit wenigen Angaben.' },
      { titel: 'DIN VDE V 0126-95 / § 554 BGB / § 20 WEG', hinweis: 'Schuko bis 960 Wp zulässig (seit 12/2025), darüber Energiesteckvorrichtung; Steckersolar als privilegierte Maßnahme im Miet- und WEG-Recht.' },
      { titel: 'Balkon-Solar-Ertragsmodell (Branchenkonsens, Stand 04/2026)', hinweis: 'Spez. Ertrag 950 kWh/kWp brutto; Ausrichtungs- (Süd 1,0 … Nord 0,6) und Aufstellungsfaktoren (Brüstung 0,7 / Aufständerung 0,9 / Flach 1,0); Eigenverbrauch 30 % ohne Speicher.' },
      STROMMIX_CO2.quelle,
    ],
  },
];
