'use client';

import { useState, useMemo } from 'react';
import { berechneBruttoNetto, BUNDESLAENDER, arbeitgeberzuschussPrivat, fmtAbzugsquote, SV_RECHENSTAND, BBG_KV_MONAT, BBG_RV_MONAT } from '@/lib/berechnungen/brutto-netto';
import type { BruttoNettoErgebnis } from '@/lib/berechnungen/brutto-netto';
import { JAEG_2026_JAHR, JAEG_2026_MONAT, KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT } from '@/lib/berechnungen/sv-parameter';
import { STEUERERSTATTUNG_DURCHSCHNITT } from '@/lib/berechnungen/steuererstattung';
import { parseDeutscheZahl } from '@/lib/zahlenformat';
import NummerEingabe from '@/components/ui/NummerEingabe';
import ErgebnisBereich from '@/components/ui/ErgebnisBereich';
import { fehlendeFelder } from '@/lib/pflichtfelder';
import AiExplain from '@/components/rechner/AiExplain';
import WasWaereWenn from '@/components/rechner/WasWaereWenn';
import SchnellCheck from '@/components/rechner/SchnellCheck';
import WasserfallSvg from '@/components/rechner/WasserfallSvg';
import { AffiliateBox } from '@/components/AffiliateBox';
import CrossLink from '@/components/ui/CrossLink';
import { getMinijobGrenzeMonat } from '@/lib/berechnungen/mindestlohn';
import { MIDIJOB_OBERGRENZE_MONAT } from '@/lib/berechnungen/midijob-uebergang';
import RadioToggleGroup from '@/components/ui/RadioToggleGroup';
import SachsenHinweis from '@/components/ui/SachsenHinweis';

const TABELLEN_WERTE = [1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 6000];

// Beträge der Texte aus dem Rechenkern, zum Rechenstand der Sozialversicherung.
const RECHENJAHR = SV_RECHENSTAND.getFullYear();
const euro = (n: number, stellen = 0) => `${n.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen })} €`;
const NETTO_3500 = berechneSchnell(3500, 1);
/** Kirchensteuer im Monat, Steuerklasse 1 ohne Kinder. */
const kirchensteuerMonat = (brutto: number, satz: 8 | 9) => berechneBruttoNetto({
  bruttoMonat: brutto, steuerklasse: 1, kirchensteuer: true, kirchensteuersatz: satz, kinderfreibetraege: 0, bundesland: 'NW',
  kvArt: 'gesetzlich', kvZusatzbeitrag: KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT, kvPrivatBeitrag: 0, rvBefreit: false, abrechnungszeitraum: 'monat',
}).kirchensteuer;
const kistVonBis = (brutto: number) => `${euro(kirchensteuerMonat(brutto, 8))} bis ${euro(kirchensteuerMonat(brutto, 9))}`;
const kist30Jahre = ([8, 9] as const).map(s => euro(Math.round(kirchensteuerMonat(3500, s) * 360 / 100) * 100)).join(' bis ');
/** Höchster Zuschuss des Arbeitgebers zur privaten Kranken- und Pflegeversicherung. */
const maxZuschuss = (bundesland: string) => arbeitgeberzuschussPrivat({
  bruttoMonat: BBG_KV_MONAT, steuerklasse: 1, kirchensteuer: false, kirchensteuersatz: 9, kinderfreibetraege: 0, bundesland, kvArt: 'privat',
  kvZusatzbeitrag: 0, kvPrivatBeitrag: 1e5, pflegePrivatBeitrag: 1e5, rvBefreit: false, abrechnungszeitraum: 'monat',
}, BBG_KV_MONAT, 'regulaer');
const ZUSCHUSS = maxZuschuss('NW');

// Pflegeversicherung (§ 55 Abs. 3 SGB XI): Kinderlose ab 23 zahlen den Zuschlag, Eltern nie, ab dem zweiten Kind unter 25
// sinkt der Beitrag. `kinder` geht als kinderUnter25 in die Lib.
const PV_KINDER_OPTIONEN = [
  { value: 'keine', label: 'Keine Kinder', kinder: 0, ohneZuschlag: false },
  { value: 'unter23', label: 'Keine Kinder, ich bin unter 23', kinder: 0, ohneZuschlag: true },
  { value: 'erwachsen', label: 'Nur Kinder ab 25', kinder: 0, ohneZuschlag: true },
  { value: '1', label: '1 Kind unter 25', kinder: 1, ohneZuschlag: false },
  { value: '2', label: '2 Kinder unter 25', kinder: 2, ohneZuschlag: false },
  { value: '3', label: '3 Kinder unter 25', kinder: 3, ohneZuschlag: false },
  { value: '4', label: '4 Kinder unter 25', kinder: 4, ohneZuschlag: false },
  { value: '5', label: '5 oder mehr Kinder unter 25', kinder: 5, ohneZuschlag: false },
];
const FREIBETRAG_OPTIONEN = Array.from({ length: 13 }, (_, i) => i / 2);

type Status = 'angestellt' | 'beamte' | 'minijob-befreit';
const STATUS_LABEL: Record<Status, string> = {
  angestellt: 'Angestellt',
  beamte: 'Beamtin oder Beamter',
  'minijob-befreit': 'Minijob, von der Rentenversicherung befreit',
};

const STATIC_FAQ: { frage: string; antwort: string }[] = [
  {
    frage: 'Wie viel Netto bleibt von meinem Brutto?',
    antwort:
      `Das hängt von Steuerklasse, Kirchensteuerpflicht, Krankenversicherung und Kindern ab. Beispiel: In Steuerklasse 1 ohne Kinder bleiben von 3.500 € brutto ${euro(NETTO_3500.nettoMonat)} netto, rund ${Math.round(100 - NETTO_3500.abzuegeProzent)} %. Bei höheren Gehältern sinkt der Netto-Anteil durch die progressive Lohnsteuer. Bei niedrigen Einkommen ist er höher: Bei 2.000 € brutto sind es knapp 74 %, im Midijob-Bereich darunter noch mehr, weil die Sozialabgaben dort reduziert sind (1.500 €: rund 81 %).`,
  },
  {
    frage: 'Welche Steuerklasse habe ich?',
    antwort:
      'Ledige ohne Kinder sind in Steuerklasse 1. Alleinerziehende mit mindestens einem Kind kommen in Klasse 2 (mit Entlastungsbetrag). Verheiratete starten standardmäßig in 4/4 — können aber zu 3/5 oder zum Faktorverfahren wechseln. Steuerklasse 6 gilt für Zweit- und Nebenjobs. Welche Klasse für Sie eingetragen ist, sehen Sie auf Ihrer monatlichen Lohnabrechnung.',
  },
  {
    frage: 'Was zählt zu den Sozialabgaben?',
    antwort:
      'Vier Pflichtbeiträge: Krankenversicherung (paritätisch 7,3 % plus halber Zusatzbeitrag), Rentenversicherung (paritätisch 9,3 %), Arbeitslosenversicherung (paritätisch 1,3 %) und Pflegeversicherung (paritätisch 1,8 %, in Sachsen 2,3 % für Sie und 1,3 % für den Arbeitgeber, plus 0,6 % Kinderlosenzuschlag, den nur Sie tragen). Arbeitgeber und Arbeitnehmer teilen sich die Beiträge — Ihr Arbeitnehmer-Anteil liegt 2026 bei rund 21 % vom Brutto. Unter 2.000 € brutto (Midijob) ist er niedriger, im Minijob zahlen Sie nur 3,6 % zur Rentenversicherung.',
  },
  {
    frage: 'Was ist die Beitragsbemessungsgrenze?',
    antwort:
      'Die BBG ist die Einkommensgrenze, bis zu der Sozialabgaben berechnet werden. 2026: Kranken- und Pflegeversicherung 5.812,50 €/Monat (69.750 €/Jahr), Renten- und Arbeitslosenversicherung einheitlich 8.450 €/Monat (101.400 €/Jahr). Einkommen oberhalb der Grenze bleibt sozialabgabenfrei. Seit 2025 gilt die BBG bundesweit einheitlich — die frühere Trennung West/Ost wurde aufgehoben.',
  },
  {
    frage: 'Was ist der Solidaritätszuschlag?',
    antwort:
      'Der Soli beträgt 5,5 % der Lohnsteuer, wird aber erst oberhalb einer Freigrenze fällig: 20.350 € Jahres-Lohnsteuer (2026), in Steuerklasse III 40.700 €. Direkt darüber steigt er gleitend an (Milderungszone: höchstens 11,9 % des Betrags über der Freigrenze), die vollen 5,5 % gelten erst ab 37.838 € Jahres-Lohnsteuer. In Steuerklasse 1 ohne Kinder beginnt der Soli bei rund 7.700 € Monatsbrutto (rund 92.400 € im Jahr). Eingetragene Kinderfreibeträge senken die Bemessungsgrundlage und verschieben diese Grenze nach oben. Auf Kapitalerträge fällt der Soli ohne Freigrenze an.',
  },
  {
    frage: 'Warum unterscheidet sich mein Netto je nach Bundesland?',
    antwort:
      'Aus zwei Gründen. Der Kirchensteuersatz beträgt in Bayern und Baden-Württemberg 8 %, in allen anderen Bundesländern 9 % — das wirkt sich nur bei Kirchenmitgliedschaft aus. Und wer in Sachsen arbeitet, zahlt 2,3 % statt 1,8 % zur Pflegeversicherung, weil dort der Buß- und Bettag Feiertag geblieben ist (§ 58 Abs. 3 SGB XI): Bei 3.500 € brutto sind das in Steuerklasse 1 rund 12 € netto weniger im Monat. Frühere Unterschiede bei der Beitragsbemessungsgrenze West/Ost wurden seit 2025 abgeschafft, die BBG gilt nun bundesweit einheitlich. Auch der Zusatzbeitrag unterscheidet sich, aber nach Krankenkasse, nicht nach Bundesland: 2026 liegt er zwischen gut 2 % und über 4 %.',
  },
  {
    frage: 'Lohnt sich die Steuerklassenkombination 3/5?',
    antwort:
      'Bei großem Einkommensunterschied bringt 3/5 dem Hauptverdiener monatlich mehr Netto, weil in Klasse 3 beide Grundfreibeträge berücksichtigt werden. In Klasse 5 fehlt der Grundfreibetrag dafür, die Abzüge sind dort hoch. Die Steuer für das ganze Jahr ist in jeder Kombination dieselbe: Die Steuererklärung ist bei 3/5 Pflicht, und oft folgt eine Nachzahlung. Bei ähnlichem Einkommen ist 4/4 einfacher.',
  },
  {
    frage: 'Wie viel von einer Gehaltserhöhung bleibt netto übrig?',
    antwort:
      'Bei mittleren Einkommen kommen rund 50–60 % der Brutto-Erhöhung als Netto an. Bei höheren Einkommen sinkt das durch die progressive Lohnsteuer auf 45–55 %. Konkret: Aus 200 € Brutto-Erhöhung werden meist 100–115 € Netto.',
  },
  {
    frage: 'Welche Freibeträge berücksichtigt der Rechner?',
    antwort:
      'Der Rechner rechnet automatisch mit dem Grundfreibetrag (2026: 12.348 € Single, 24.696 € verheiratet), den eingetragenen Kinderfreibeträgen (sie senken beim Lohnsteuerabzug nur Solidaritätszuschlag und Kirchensteuer) und dem Entlastungsbetrag für Alleinerziehende. Freibeträge, die das Finanzamt auf Antrag einträgt, etwa für hohe Werbungskosten, die Pendlerpauschale oder außergewöhnliche Belastungen, berücksichtigt er nicht; dafür hat unser Lohnsteuer-Rechner ein eigenes Feld.',
  },
  {
    frage: 'Wie wirken sich Kinderfreibeträge konkret auf mein Netto aus?',
    antwort:
      'Die Lohnsteuer ändern sie nicht. Kinderfreibeträge senken beim monatlichen Abzug nur Solidaritätszuschlag und Kirchensteuer: Beide werden nach einer fiktiven Lohnsteuer berechnet, von der die Freibeträge für Kinder abgezogen sind (§ 51a Abs. 2a EStG) — 2026 sind das 9.756 € je Zähler in den Klassen I bis III und 4.878 € je Zähler in Klasse IV. Der Pflegebeitrag hängt dagegen an der Zahl der Kinder unter 25 (eigenes Feld): Eltern zahlen keinen Zuschlag von 0,6 Prozentpunkten, ab dem zweiten Kind sinkt der Beitrag um 0,25 Punkte je Kind. Weil der niedrigere Pflegebeitrag auch die Vorsorgepauschale senkt, steigt die Lohnsteuer von Eltern dadurch sogar leicht. Ob Kindergeld oder Kinderfreibetrag bei der Einkommensteuer günstiger ist, prüft das Finanzamt erst in der Veranlagung (Günstigerprüfung).',
  },
  {
    frage: 'Lohnt sich der Kirchenaustritt finanziell?',
    antwort:
      `Die Kirchensteuer fällt weg. In Steuerklasse 1 ohne Kinder sind das bei 3.000 € brutto ${kistVonBis(3000)} im Monat, bei 5.000 € ${kistVonBis(5000)}; der kleinere Betrag gilt in Bayern und Baden-Württemberg (8 % statt 9 %). Bei 3.500 € brutto kämen über 30 Jahre ${kist30Jahre} zusammen. Die echte Ersparnis ist kleiner: Gezahlte Kirchensteuer ist als Sonderausgabe absetzbar (§ 10 Abs. 1 Nr. 4 EStG), bei mittleren Einkommen holen Sie damit rund 30 % über die Steuererklärung zurück. Den Austritt erklären Sie je nach Land beim Standesamt oder beim Amtsgericht. Meist kostet er rund 30 €, in einigen Ländern nichts. Die Steuer endet in der Regel mit Ablauf des Monats, in dem Sie austreten.`,
  },
  {
    frage: 'Rechnet der Rechner auch für privat Versicherte und Beamte?',
    antwort:
      `Ja, unter „Erweiterte Optionen“. Privat Versicherte tragen ihren vollen Monatsbeitrag ein, getrennt nach Kranken- und Pflegeversicherung. Den Zuschuss des Arbeitgebers rechnet der Rechner selbst: die Hälfte des Beitrags, ${RECHENJAHR} höchstens ${euro(ZUSCHUSS.kv, 2)} für die Krankenversicherung und ${euro(ZUSCHUSS.pv, 2)} für die Pflegeversicherung (in Sachsen ${euro(maxZuschuss('SN').pv, 2)}). Ein Beitrag zur gesetzlichen Pflegeversicherung fällt nicht an. Die Lohnsteuer mindert nur der Basisbeitrag abzüglich des Zuschusses, also ohne Wahlleistungen und Krankentagegeld. Beamtinnen und Beamte wählen den Status: Renten-, Arbeitslosen- und gesetzliche Pflegeversicherung entfallen, einen Zuschuss gibt es nicht. Wer in einem Versorgungswerk ist (etwa Ärzte, Anwälte, Architekten), rechnet als Angestellter: Der Beitrag ist in der Regel so hoch wie der zur Rentenversicherung.`,
  },
  {
    frage: 'Für wen rechnet der Rechner nicht genau?',
    antwort:
      'Nicht abgebildet sind Beschäftigte nach der Regelaltersgrenze (andere Beiträge, dazu die Aktivrente: bis zu 2.000 € Arbeitslohn im Monat steuerfrei, § 3 Nr. 21 EStG), Werkstudenten, Auszubildende mit höchstens 325 € im Monat und Beamte, die freiwillig gesetzlich versichert sind. In Steuerklasse 2 steigt der Entlastungsbetrag ab dem zweiten Kind um 240 € je Kind und Jahr (§ 24b Abs. 2 EStG); das zählt beim Lohnsteuerabzug nur, wenn das Finanzamt es auf Antrag einträgt.',
  },
  {
    frage: 'Wie berechne ich mein Netto pro Stunde?',
    antwort:
      'Teilen Sie Ihr monatliches Nettogehalt durch Ihre durchschnittlichen Arbeitsstunden pro Monat. Bei einer 40-Stunden-Woche sind das 40 × 52 Wochen ÷ 12 Monate = 173,33 Stunden. Ein Monat hat im Schnitt 4,33 Wochen, nicht 4 — mit 160 Stunden (4 × 40) fiele der Wert zu hoch aus. Beispiel: 2.333,25 € netto ÷ 173,33 = 13,46 € netto pro Stunde. Unser Rechner zeigt diesen Wert für eine 40-Stunden-Woche im Ergebnis an.',
  },
];

function berechneSchnell(brutto: number, sk: 1 | 3 | 5): BruttoNettoErgebnis {
  return berechneBruttoNetto({
    bruttoMonat: brutto,
    steuerklasse: sk,
    kirchensteuer: false,
    kirchensteuersatz: 9,
    kinderfreibetraege: 0,
    bundesland: 'NW',
    kvArt: 'gesetzlich',
    kvZusatzbeitrag: KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT,
    kvPrivatBeitrag: 0,
    rvBefreit: false,
    abrechnungszeitraum: 'monat',
  });
}

export default function BruttoNettoRechner() {
  const [brutto, setBrutto] = useState('3500');
  const [steuerklasse, setSteuerklasse] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [kirchensteuer, setKirchensteuer] = useState(false);
  const [kinder, setKinder] = useState(0);
  const [pvKinder, setPvKinder] = useState('keine');
  const [bundesland, setBundesland] = useState('NW');
  const [kvArt, setKvArt] = useState<'gesetzlich' | 'privat'>('gesetzlich');
  const [kvZusatzbeitrag, setKvZusatzbeitrag] = useState(KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2026_PROZENT.toLocaleString('de-DE'));
  const [kvPrivatBeitrag, setKvPrivatBeitrag] = useState('');
  const [pflegePrivatBeitrag, setPflegePrivatBeitrag] = useState('');
  const [privatBasisbeitrag, setPrivatBasisbeitrag] = useState('');
  const [status, setStatus] = useState<Status>('angestellt');
  const [abrechnungszeitraum, setAbrechnungszeitraum] = useState<'monat' | 'jahr'>('monat');
  const [pdfLaedt, setPdfLaedt] = useState(false);
  const [kopiert, setKopiert] = useState(false);
  const [kopierFehler, setKopierFehler] = useState(false);
  const [weihnachtsgeldAktiv, setWeihnachtsgeldAktiv] = useState(false);
  const [weihnachtsgeldHoehe, setWeihnachtsgeldHoehe] = useState<'100' | '50' | 'eigen'>('100');
  const [weihnachtsgeldBetrag, setWeihnachtsgeldBetrag] = useState('');


  const bruttoNum = parseDeutscheZahl(brutto);
  const bl = BUNDESLAENDER.find(b => b.kuerzel === bundesland);
  const kstSatz = bl?.kirchensteuersatz ?? 9;

  const kvZusatzbeitragNum = parseDeutscheZahl(kvZusatzbeitrag);
  const kvPrivatBeitragNum = parseDeutscheZahl(kvPrivatBeitrag);
  const pflegePrivatBeitragNum = parseDeutscheZahl(pflegePrivatBeitrag);
  const privatBasisbeitragNum = privatBasisbeitrag.trim() === '' ? undefined : parseDeutscheZahl(privatBasisbeitrag);
  const beamte = status === 'beamte';
  const privat = beamte || kvArt === 'privat';
  const pvKinderWahl = PV_KINDER_OPTIONEN.find(o => o.value === pvKinder) ?? PV_KINDER_OPTIONEN[0];
  const weihnachtsgeldBetragNum = parseDeutscheZahl(weihnachtsgeldBetrag);

  const weihnachtsgeldWert = useMemo(() => {
    if (!weihnachtsgeldAktiv) return 0;
    const monatsBrutto = abrechnungszeitraum === 'jahr' ? bruttoNum / 12 : bruttoNum;
    if (weihnachtsgeldHoehe === '100') return monatsBrutto;
    if (weihnachtsgeldHoehe === '50') return Math.round(monatsBrutto * 50) / 100;
    return weihnachtsgeldBetragNum;
  }, [weihnachtsgeldAktiv, weihnachtsgeldHoehe, weihnachtsgeldBetragNum, bruttoNum, abrechnungszeitraum]);

  const ergebnis = useMemo(() => berechneBruttoNetto({
    bruttoMonat: bruttoNum, steuerklasse, kirchensteuer, kirchensteuersatz: kstSatz,
    kinderfreibetraege: kinder, kinderUnter25: pvKinderWahl.kinder, ohneKinderlosenzuschlag: pvKinderWahl.ohneZuschlag,
    bundesland, kvArt, kvZusatzbeitrag: kvZusatzbeitragNum, status: beamte ? 'beamte' : 'angestellt',
    kvPrivatBeitrag: kvPrivatBeitragNum, pflegePrivatBeitrag: pflegePrivatBeitragNum, privatBasisbeitrag: privatBasisbeitragNum,
    rvBefreit: status === 'minijob-befreit', abrechnungszeitraum,
    weihnachtsgeld: weihnachtsgeldWert > 0 ? weihnachtsgeldWert : undefined,
  }), [bruttoNum, steuerklasse, kirchensteuer, kstSatz, kinder, pvKinderWahl, bundesland, kvArt, kvZusatzbeitragNum, beamte, kvPrivatBeitragNum, pflegePrivatBeitragNum, privatBasisbeitragNum, status, abrechnungszeitraum, weihnachtsgeldWert]);

  // Angaben für „Fix erklärt“ und „Was wäre wenn“: immer Monatswerte, auch bei Eingabe als Jahresgehalt.
  const kiEingaben = {
    bruttogehaltMonat: ergebnis.bruttoMonat,
    steuerklasse,
    bundesland: bl?.name ?? bundesland,
    kirchensteuer: kirchensteuer ? `ja, ${kstSatz} %` : 'nein',
    kinderfreibetraege: kinder,
    kinderFuerPflegeversicherung: privat ? 'ohne Bedeutung (privat versichert)' : pvKinderWahl.label,
    status: STATUS_LABEL[status],
    ...(privat
      ? { krankenversicherung: 'privat', beitragPrivateKrankenversicherung: kvPrivatBeitragNum, beitragPrivatePflegeversicherung: pflegePrivatBeitragNum }
      : { krankenversicherung: 'gesetzlich', kvZusatzbeitragProzent: kvZusatzbeitragNum }),
    ...(weihnachtsgeldWert > 0 ? { weihnachtsgeldBrutto: weihnachtsgeldWert } : {}),
  };
  const kiErgebnis = {
    nettogehaltMonat: ergebnis.nettoMonat,
    lohnsteuer: ergebnis.lohnsteuer,
    solidaritaetszuschlag: ergebnis.solidaritaet,
    kirchensteuerBetrag: ergebnis.kirchensteuer,
    krankenversicherung: ergebnis.krankenversicherung,
    rentenversicherung: ergebnis.rentenversicherung,
    arbeitslosenversicherung: ergebnis.arbeitslosenversicherung,
    pflegeversicherung: ergebnis.pflegeversicherung,
    ...(ergebnis.arbeitgeberzuschuss > 0 ? { zuschussDesArbeitgebers: ergebnis.arbeitgeberzuschuss } : {}),
    gesamtabzuegeProzent: ergebnis.abzuegeProzent,
    ...(ergebnis.weihnachtsgeld ? { weihnachtsgeldNetto: ergebnis.weihnachtsgeld.netto } : {}),
  };

  const fmt = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // W184: vorher toFixed(1) („62.5%“) bzw. roh („35.2%“), jetzt de-DE („62,5%“)
  const pct = (n: number, base: number) => (base > 0 ? (n / base) * 100 : 0).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtPct = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const kvLabel = privat ? 'Private Krankenversicherung (Ihr Anteil)' : 'Krankenversicherung';
  const pvLabel = privat ? 'Private Pflegeversicherung (Ihr Anteil)' : 'Pflegeversicherung';

  const skLabel = (sk: number) => {
    const labels: Record<number, string> = { 1: 'SK1', 2: 'SK2', 3: 'SK3', 4: 'SK4', 5: 'SK5', 6: 'SK6' };
    return labels[sk] || `SK${sk}`;
  };

  async function handleCopy() {
    const blName = bl?.name || bundesland;
    let text = `Brutto: ${fmt(ergebnis.bruttoMonat)} € → Netto: ${fmt(ergebnis.nettoMonat)} € (${skLabel(steuerklasse)}, ${blName}, 2026)`;
    if (ergebnis.weihnachtsgeld) {
      text += ` | Weihnachtsgeld: ${fmt(ergebnis.weihnachtsgeld.brutto)} € brutto → ${fmt(ergebnis.weihnachtsgeld.netto)} € netto`;
    }
    try {
      await navigator.clipboard.writeText(text);
      setKopierFehler(false);
      setKopiert(true);
      setTimeout(() => setKopiert(false), 2000);
    } catch {
      setKopiert(false);
      setKopierFehler(true);
      setTimeout(() => setKopierFehler(false), 3000);
    }
  }

  // Klick-Wrapper: lädt die PDF-Toolchain erst bei Bedarf nach und zeigt solange einen Ladezustand.
  const handlePdf = async () => {
    if (pdfLaedt) return;
    setPdfLaedt(true);
    try {
      await erzeugePdf();
    } finally {
      setPdfLaedt(false);
    }
  };

  const erzeugePdf = async () => {
    // Dynamischer Import: jsPDF + autoTable + qrcode + Logo-Base64 bleiben aus dem Initial-Bundle.
    const [{ jsPDF }, autoTableMod, QRCodeMod, { RECHENFIX_LOGO_PNG }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
      import('qrcode'),
      import('@/lib/pdf-logo'),
    ]);
    const autoTable = autoTableMod.default;
    const QRCode = QRCodeMod.default ?? QRCodeMod;

    const url = 'https://www.rechenfix.de/finanzen/brutto-netto-rechner';
    const heute = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const blName = bl?.name || bundesland;
    const zeitraum = abrechnungszeitraum === 'jahr' ? 'Jahr' : 'Monat';

    let qrDataUrl = '';
    try { qrDataUrl = await QRCode.toDataURL(url, { margin: 1, width: 240 }); } catch { qrDataUrl = ''; }

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const seiteB = 210;
    const randX = 18;
    // jspdf-autotable ergänzt doc.lastAutoTable erst zur Laufzeit — typisierter Zugriff ohne `any`.
    const finalY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

    // --- Kopf: Wortmarke-Logo (Ratio 4.381) ---
    const logoB = 62;                 // mm Breite
    const logoH = logoB / 4.381;      // proportionale Hoehe
    try { doc.addImage(RECHENFIX_LOGO_PNG, 'PNG', randX, 14, logoB, logoH); } catch { /* ignore */ }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Erstellt am ${heute}`, seiteB - randX, 20, { align: 'right' });

    let y = 14 + logoH + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(30, 30, 30);
    doc.text('Brutto-Netto-Abrechnung 2026', randX, y);
    y += 6;

    // --- Parameter-Block ---
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90);
    const params = [
      `Steuerklasse: ${skLabel(steuerklasse)}`,
      `Bundesland: ${blName}`,
      `Kirchensteuer: ${kirchensteuer ? 'ja' : 'nein'}`,
      `Kinderfreibeträge: ${kinder.toLocaleString('de-DE')}`,
      ...(privat ? [] : [`Pflegeversicherung: ${pvKinderWahl.label}`]),
      `Krankenversicherung: ${privat ? 'privat' : 'gesetzlich'}`,
      ...(status === 'angestellt' ? [] : [`Status: ${STATUS_LABEL[status]}`]),
      `Abrechnung: pro ${zeitraum}`,
    ];
    const paramZeilen: string[] = doc.splitTextToSize(params.join('   |   '), seiteB - 2 * randX);
    doc.text(paramZeilen, randX, y);
    y += 3 + 5 * paramZeilen.length;

    const eur = (n: number) => `${fmt(n)} €`;

    // --- Tabelle 1: Steuern ---
    autoTable(doc, {
      startY: y,
      head: [['Steuern', 'Betrag / Monat']],
      body: [
        ['Lohnsteuer', `- ${eur(ergebnis.lohnsteuer)}`],
        ['Solidaritätszuschlag', `- ${eur(ergebnis.solidaritaet)}`],
        ['Kirchensteuer', `- ${eur(ergebnis.kirchensteuer)}`],
      ],
      foot: [[{ content: 'Steuern gesamt', styles: { halign: 'left' } }, `- ${eur(ergebnis.steuernGesamt)}`]],
      theme: 'striped',
      headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [235, 240, 250], textColor: [30, 30, 30], fontStyle: 'bold', halign: 'right' },
      columnStyles: { 1: { halign: 'right' } },
      margin: { left: randX, right: randX },
      styles: { fontSize: 10, cellPadding: 2.5 },
    });

    // --- Tabelle 2: Sozialabgaben ---
    autoTable(doc, {
      startY: finalY() + 5,
      head: [['Sozialabgaben (Arbeitnehmer-Anteil)', 'Betrag / Monat']],
      body: [
        [kvLabel, `- ${eur(ergebnis.krankenversicherung)}`],
        ['Rentenversicherung', `- ${eur(ergebnis.rentenversicherung)}`],
        ['Arbeitslosenversicherung', `- ${eur(ergebnis.arbeitslosenversicherung)}`],
        [pvLabel, `- ${eur(ergebnis.pflegeversicherung)}`],
      ],
      foot: [[{ content: 'Sozialabgaben gesamt', styles: { halign: 'left' } }, `- ${eur(ergebnis.sozialabgabenGesamt)}`]],
      theme: 'striped',
      headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [235, 240, 250], textColor: [30, 30, 30], fontStyle: 'bold', halign: 'right' },
      columnStyles: { 1: { halign: 'right' } },
      margin: { left: randX, right: randX },
      styles: { fontSize: 10, cellPadding: 2.5 },
    });

    // --- Tabelle 3: Ergebnis-Übersicht (Netto hervorgehoben) ---
    autoTable(doc, {
      startY: finalY() + 5,
      head: [['Ergebnis', 'Wert']],
      body: [
        ['Brutto pro Monat', eur(ergebnis.bruttoMonat)],
        ['Abzüge gesamt', `- ${eur(ergebnis.gesamtAbzuege)}  (${fmtAbzugsquote(ergebnis.abzuegeProzent)}%)`],
        [{ content: 'Netto pro Monat', styles: { fontStyle: 'bold' } }, { content: eur(ergebnis.nettoMonat), styles: { fontStyle: 'bold', textColor: [21, 128, 61] } }],
        ['Netto pro Jahr', eur(ergebnis.nettoJahr)],
        ['Brutto pro Jahr', eur(ergebnis.bruttoJahr)],
        ['Netto pro Stunde (40-Std.-Woche)', `~ ${eur(ergebnis.nettoProStunde)}`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right' } },
      margin: { left: randX, right: randX },
      styles: { fontSize: 10, cellPadding: 2.5 },
    });

    // --- Tabelle 4: Weihnachtsgeld, falls angegeben ---
    if (ergebnis.weihnachtsgeld) {
      autoTable(doc, {
        startY: finalY() + 5,
        head: [['Weihnachtsgeld', 'Betrag']],
        body: [
          ['Brutto', eur(ergebnis.weihnachtsgeld.brutto)],
          ['Abzüge', `- ${eur(ergebnis.weihnachtsgeld.abzuege)}`],
          ['Netto', eur(ergebnis.weihnachtsgeld.netto)],
        ],
        theme: 'grid',
        headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 1: { halign: 'right' } },
        margin: { left: randX, right: randX },
        styles: { fontSize: 10, cellPadding: 2.5 },
      });
    }

    const yEnd = finalY() + 8;

    // --- QR-Code + Rück-Hinweis ---
    if (qrDataUrl) { try { doc.addImage(qrDataUrl, 'PNG', randX, yEnd, 26, 26); } catch { /* ignore */ } }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(110);
    doc.text('Werte anpassen oder neu berechnen:', randX + 32, yEnd + 9);
    doc.setTextColor(29, 78, 216);
    doc.text(url, randX + 32, yEnd + 15);

    // --- Fußzeile / Disclaimer (immer unten) ---
    doc.setTextColor(140);
    doc.setFontSize(8);
    doc.text(
      'Unverbindliche Modellrechnung nach den Werten 2026 (BBG, SV-Sätze, Einkommensteuertarif). Keine Steuer- oder Rechtsberatung. Quelle: rechenfix.de',
      randX, 289, { maxWidth: seiteB - 2 * randX },
    );

    doc.save('rechenfix-brutto-netto-2026.pdf');

    // Fire-and-forget: erfolgreichen Download zählen (falls Tracking-Prompt schon aktiv; sonst No-Op-Endpoint)
    try {
      fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'pdf', rechner: 'brutto-netto-rechner' }), cache: 'no-store' }).catch(() => {});
    } catch { /* ignore */ }
  };

  function handleShare() {
    const blName = bl?.name || bundesland;
    const text = `Mein Nettogehalt bei ${fmt(ergebnis.bruttoMonat)} € brutto: ${fmt(ergebnis.nettoMonat)} € (${skLabel(steuerklasse)}, ${blName}) — berechnet auf rechenfix.de/finanzen/brutto-netto-rechner`;
    if (navigator.share) {
      navigator.share({ title: 'Brutto-Netto-Berechnung', text });
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  }

  const fehlend = fehlendeFelder(
    ['Bruttogehalt', brutto, '>0'],
    !privat && ['KV-Zusatzbeitrag', kvZusatzbeitrag],
    privat && ['Private Krankenversicherung', kvPrivatBeitrag],
    privat && ['Private Pflegeversicherung', pflegePrivatBeitrag],
  );

  return (
    <div>
      {/* Abrechnungszeitraum */}
      <div className="mb-6 no-print">
        <RadioToggleGroup
          name="bruttonetto-zeitraum"
          legend="Abrechnungszeitraum"
          srOnlyLegend
          options={[
            { value: 'monat', label: 'Monatsgehalt' },
            { value: 'jahr', label: 'Jahresgehalt' },
          ]}
          value={abrechnungszeitraum}
          onChange={(v) => setAbrechnungszeitraum(v as 'monat' | 'jahr')}
        />
      </div>

      {/* Eingaben */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 no-print">
        <div>
          <label htmlFor="brutto-netto-bruttogehalt" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Bruttogehalt ({abrechnungszeitraum === 'monat' ? 'monatlich' : 'jährlich'})
          </label>
          <NummerEingabe id="brutto-netto-bruttogehalt" value={brutto} onChange={setBrutto} placeholder={abrechnungszeitraum === 'monat' ? 'z.B. 3500' : 'z.B. 42000'} einheit="€" />
        </div>
        <div>
          <label htmlFor="bruttonetto-select-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Steuerklasse</label>
          <select id="bruttonetto-select-1" value={steuerklasse} onChange={e => setSteuerklasse(Number(e.target.value) as 1|2|3|4|5|6)} className="input-field">
            <option value={1}>Steuerklasse 1 — Ledig</option>
            <option value={2}>Steuerklasse 2 — Alleinerziehend</option>
            <option value={3}>Steuerklasse 3 — Verheiratet (mehr)</option>
            <option value={4}>Steuerklasse 4 — Verheiratet (gleich)</option>
            <option value={5}>Steuerklasse 5 — Verheiratet (weniger)</option>
            <option value={6}>Steuerklasse 6 — Zweitjob</option>
          </select>
        </div>
        <div>
          <label htmlFor="bruttonetto-select-2" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bundesland</label>
          <select id="bruttonetto-select-2" value={bundesland} onChange={e => setBundesland(e.target.value)} className="input-field">
            {BUNDESLAENDER.map(bl => (
              <option key={bl.kuerzel} value={bl.kuerzel}>{bl.name}</option>
            ))}
          </select>
          <SachsenHinweis bundesland={bundesland} />
        </div>
        <div>
          <label htmlFor="bruttonetto-select-3" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kinderfreibeträge</label>
          <select id="bruttonetto-select-3" value={kinder} onChange={e => setKinder(Number(e.target.value))} className="input-field">
            {FREIBETRAG_OPTIONEN.map(f => <option key={f} value={f}>{f.toLocaleString('de-DE')}</option>)}
          </select>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Zahl auf Ihrer Lohnabrechnung. Senkt nur Solidaritätszuschlag und Kirchensteuer.</p>
        </div>
        <div>
          <label htmlFor="bruttonetto-select-4" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kinder (für die Pflegeversicherung)</label>
          <select id="bruttonetto-select-4" value={pvKinder} onChange={e => setPvKinder(e.target.value)} className="input-field">
            {PV_KINDER_OPTIONEN.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            {privat
              ? 'Nur für gesetzlich Versicherte von Bedeutung.'
              : 'Ohne Kinder zahlen Sie ab 23 Jahren einen Zuschlag. Eltern zahlen ihn nie, auch wenn die Kinder erwachsen sind. Ab dem zweiten Kind unter 25 sinkt Ihr Anteil um 0,25 Prozentpunkte je Kind, bis zum fünften (§ 55 Abs. 3 SGB XI).'}
          </p>
          {!privat && kinder > 0 && pvKinder === 'keine' && (
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">Sie haben Kinderfreibeträge eingetragen. Wählen Sie dann auch hier Ihre Kinder, sonst rechnet der Rechner mit dem Zuschlag für Kinderlose.</p>
          )}
        </div>
      </div>

      {/* Erweiterte Optionen */}
      <details className="mb-6 group no-print">
        <summary className="cursor-pointer text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-600 transition-colors list-none flex items-center gap-2">
          <svg className="w-4 h-4 group-open:rotate-90 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          Erweiterte Optionen (privat versichert, Beamte, Kirchensteuer, Weihnachtsgeld)
        </summary>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4">
          <div>
            <label htmlFor="bruttonetto-status" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select id="bruttonetto-status" value={status} onChange={e => setStatus(e.target.value as Status)} className="input-field">
              {(Object.keys(STATUS_LABEL) as Status[]).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              {status === 'angestellt' && 'Auch für Mitglieder eines Versorgungswerks: Ihr Beitrag ist in der Regel so hoch wie der zur Rentenversicherung.'}
              {beamte && 'Ohne Renten-, Arbeitslosen- und gesetzliche Pflegeversicherung. Freiwillig gesetzlich versicherte Beamte bildet der Rechner nicht ab.'}
              {status === 'minijob-befreit' && (ergebnis.svZone === 'minijob'
                ? 'Ihr Eigenanteil von 3,6 % zur Rentenversicherung entfällt.'
                : `Die Befreiung gibt es nur im Minijob bis ${getMinijobGrenzeMonat(SV_RECHENSTAND)} € im Monat. Darüber rechnet der Rechner den vollen Beitrag.`)}
            </p>
          </div>
          <fieldset className="border-0 p-0 m-0">
            <legend className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kirchensteuer</legend>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={kirchensteuer} onChange={e => setKirchensteuer(e.target.checked)} className="w-5 h-5 rounded text-primary-600 dark:text-primary-400 focus:ring-primary-200" />
              <span className="text-sm text-gray-700 dark:text-gray-300">Ja ({kstSatz}% in {bl?.name})</span>
            </label>
          </fieldset>
          {!beamte && (
            <div>
              <RadioToggleGroup
                name="bruttonetto-kv"
                legend="Krankenversicherung"
                options={[
                  { value: 'gesetzlich', label: 'Gesetzlich' },
                  { value: 'privat', label: 'Privat' },
                ]}
                value={kvArt}
                onChange={(v) => setKvArt(v as 'gesetzlich' | 'privat')}
                activeColor="accent"
                fullWidth
              />
            </div>
          )}
          {!privat ? (
            <div>
              <label htmlFor="brutto-netto-kv-zusatzbeitrag" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">KV-Zusatzbeitrag Ihrer Krankenkasse</label>
              <NummerEingabe id="brutto-netto-kv-zusatzbeitrag" value={kvZusatzbeitrag} onChange={setKvZusatzbeitrag} placeholder="z.B. 2,9" einheit="%" />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Den vollen Satz eintragen, der Rechner nimmt die Hälfte. Durchschnitt 2026: 2,9 %, davon zahlen Sie 1,45 %.</p>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="brutto-netto-pkv-beitrag" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Private Krankenversicherung (Beitrag im Monat)</label>
                <NummerEingabe id="brutto-netto-pkv-beitrag" value={kvPrivatBeitrag} onChange={setKvPrivatBeitrag} placeholder="z.B. 560" einheit="€" />
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{beamte ? 'Ihr Beitrag neben der Beihilfe.' : 'Voller Beitrag. Den Zuschuss des Arbeitgebers zieht der Rechner selbst ab.'}</p>
              </div>
              <div>
                <label htmlFor="brutto-netto-ppv-beitrag" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Private Pflegeversicherung (Beitrag im Monat)</label>
                <NummerEingabe id="brutto-netto-ppv-beitrag" value={pflegePrivatBeitrag} onChange={setPflegePrivatBeitrag} placeholder="z.B. 60" einheit="€" />
              </div>
              <div>
                <label htmlFor="brutto-netto-pkv-basis" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Davon Basisbeitrag (freiwillig)</label>
                <NummerEingabe id="brutto-netto-pkv-basis" value={privatBasisbeitrag} onChange={setPrivatBasisbeitrag} placeholder="z.B. 520" einheit="€" />
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Kranken- und Pflegeversicherung ohne Wahlleistungen und Krankentagegeld; steht in der Bescheinigung Ihrer Versicherung für die Steuer. Ohne Angabe zählt der ganze Beitrag, die Lohnsteuer ist dann eher zu niedrig.</p>
              </div>
            </>
          )}
          <div className="sm:col-span-2 border-t border-gray-200 dark:border-gray-600 pt-4 mt-2">
            <div className="mb-3">
              <RadioToggleGroup
                name="bruttonetto-weihnachtsgeld"
                legend="Weihnachtsgeld"
                options={[
                  { value: 'nein', label: 'Nein' },
                  { value: 'ja', label: 'Ja' },
                ]}
                value={weihnachtsgeldAktiv ? 'ja' : 'nein'}
                onChange={(v) => setWeihnachtsgeldAktiv(v === 'ja')}
                activeColor="accent"
              />
            </div>
            {weihnachtsgeldAktiv && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bruttonetto-weihnachtsgeld-hoehe" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Höhe</label>
                  <select id="bruttonetto-weihnachtsgeld-hoehe"
                    value={weihnachtsgeldHoehe}
                    onChange={e => setWeihnachtsgeldHoehe(e.target.value as '100' | '50' | 'eigen')}
                    className="input-field"
                  >
                    <option value="100">Volles 13. Gehalt (100%)</option>
                    <option value="50">Halbes (50%)</option>
                    <option value="eigen">Eigener Betrag</option>
                  </select>
                </div>
                {weihnachtsgeldHoehe === 'eigen' && (
                  <div>
                    <label htmlFor="brutto-netto-betrag" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Betrag (brutto)</label>
                    <NummerEingabe id="brutto-netto-betrag" value={weihnachtsgeldBetrag} onChange={setWeihnachtsgeldBetrag} placeholder="z.B. 2000" einheit="€" />
                  </div>
                )}
                {weihnachtsgeldHoehe !== 'eigen' && weihnachtsgeldWert > 0 && (
                  <div className="flex items-end">
                    <p className="text-sm text-gray-600 dark:text-gray-400 pb-2">
                      = {fmt(weihnachtsgeldWert)} € brutto
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </details>

      <ErgebnisBereich fehlend={fehlend}>
      {/* KI-Schnellcheck Tipps — W196: Monatsbrutto aus dem Ergebnis, bei „jährlich“ kam vorher der Jahresbetrag an */}
      {bruttoNum > 0 && (
        <SchnellCheck
          brutto={ergebnis.bruttoMonat}
          steuerklasse={steuerklasse}
          kirchensteuer={kirchensteuer}
          kirchensteuersatz={kstSatz}
          kirchensteuerBetrag={ergebnis.kirchensteuer}
          kinderlosenzuschlag={ergebnis.kinderlosenzuschlag}
          privat={privat}
          beamte={beamte}
        />
      )}

      {/* Ergebnis */}
      {bruttoNum > 0 && (
        <>
          <div className="result-box mb-4" id="brutto-netto-ergebnis">
            <p className="text-white/80 text-sm mb-1">Ihr Nettogehalt (monatlich)</p>
            <p className="text-4xl font-bold">{fmt(ergebnis.nettoMonat)} &euro;</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-white/70 text-sm mt-2">
              <span>{fmt(ergebnis.nettoJahr)} € / Jahr</span>
              <span>|</span>
              <span>~{fmt(ergebnis.nettoProStunde)} € / Stunde (40-Std.-Woche)</span>
              <span>|</span>
              <span>{fmtAbzugsquote(ergebnis.abzuegeProzent)}% Abzüge</span>
            </div>
          </div>

          {/* Action-Buttons — Option C: PDF gefüllt (Primär), Rest umrandet (Sekundär) */}
          <div className="flex flex-wrap items-center gap-2.5 mb-4 no-print">
            {/* Primär: Als PDF speichern */}
            <button
              onClick={handlePdf}
              disabled={pdfLaedt}
              className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/50 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
              </svg>
              {pdfLaedt ? 'PDF wird erstellt …' : 'Als PDF speichern'}
            </button>

            {/* Sekundär: Kopieren (Zustandstext erhalten) */}
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-xl border border-primary-500/40 px-3.5 py-2.5 text-sm font-medium text-primary-600 transition-colors hover:bg-primary-50 dark:border-primary-400/40 dark:text-primary-300 dark:hover:bg-primary-500/10 focus:outline-none focus:ring-2 focus:ring-primary-500/40"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2v-2m-6-12h6a2 2 0 012 2v6m-8-8V3m0 2h4" />
              </svg>
              {kopiert ? '✓ Kopiert' : kopierFehler ? 'Fehler' : 'Kopieren'}
            </button>

            {/* Sekundär: Teilen */}
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-xl border border-primary-500/40 px-3.5 py-2.5 text-sm font-medium text-primary-600 transition-colors hover:bg-primary-50 dark:border-primary-400/40 dark:text-primary-300 dark:hover:bg-primary-500/10 focus:outline-none focus:ring-2 focus:ring-primary-500/40"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Teilen
            </button>
          </div>

          {/* Prozentbalken */}
          <div className="mb-6">
            <div className="flex rounded-xl overflow-hidden h-8 text-xs font-medium">
              <div className="bg-green-800 flex items-center justify-center text-white transition-all" style={{ width: `${100 - ergebnis.abzuegeProzent}%` }}>
                {fmtAbzugsquote(100 - ergebnis.abzuegeProzent)}% Netto
              </div>
              <div className="bg-red-700 flex items-center justify-center text-white transition-all" style={{ width: `${ergebnis.bruttoMonat > 0 ? (ergebnis.steuernGesamt / ergebnis.bruttoMonat * 100) : 0}%` }}>
                Steuern
              </div>
              <div className="bg-amber-600 flex items-center justify-center text-gray-900 transition-all" style={{ width: `${ergebnis.bruttoMonat > 0 ? (ergebnis.sozialabgabenGesamt / ergebnis.bruttoMonat * 100) : 0}%` }}>
                Sozial
              </div>
            </div>
            <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-1">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-green-600 inline-block" /> Netto</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-600 inline-block" /> Steuern</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-600 inline-block" /> Sozialabgaben</span>
            </div>
          </div>

          {/* Wasserfall: Brutto → Abzüge → Netto (visuelle Ergänzung zur Aufschlüsselung) */}
          <div className="card p-5 md:p-6 mb-4">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">
              Vom Brutto zum Netto
            </h2>
            <WasserfallSvg
              einheit="€"
              steps={[
                { label: 'Brutto', wert: ergebnis.bruttoMonat, art: 'start' },
                { label: 'Steuern', wert: -(ergebnis.lohnsteuer + ergebnis.solidaritaet + ergebnis.kirchensteuer), art: 'delta' },
                { label: 'Sozialabg.', wert: -ergebnis.sozialabgabenGesamt, art: 'delta' },
                { label: 'Netto', wert: ergebnis.nettoMonat, art: 'summe' },
              ]}
            />
          </div>

          {/* Aufschlüsselung */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 sm:p-5" id="brutto-netto-tabelle">
            <h2 className="font-bold text-gray-700 dark:text-gray-200 mb-3">Aufschlüsselung (monatlich)</h2>
            <table className="w-full text-sm">
              <tbody>
                <Zeile label="Bruttogehalt" wert={ergebnis.bruttoMonat} hervorgehoben />
                <tr><td colSpan={3} className="pt-3 pb-1 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Steuern</td></tr>
                <Zeile label="Lohnsteuer" wert={-ergebnis.lohnsteuer} brutto={ergebnis.bruttoMonat} />
                <Zeile label="Solidaritätszuschlag" wert={-ergebnis.solidaritaet} brutto={ergebnis.bruttoMonat} />
                {kirchensteuer && <Zeile label={`Kirchensteuer (${kstSatz}%)`} wert={-ergebnis.kirchensteuer} brutto={ergebnis.bruttoMonat} />}
                <tr><td colSpan={3} className="pt-3 pb-1 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Sozialabgaben</td></tr>
                <Zeile label={kvLabel} wert={-ergebnis.krankenversicherung} brutto={ergebnis.bruttoMonat} />
                <Zeile label="Rentenversicherung" wert={-ergebnis.rentenversicherung} brutto={ergebnis.bruttoMonat} />
                <Zeile label="Arbeitslosenversicherung" wert={-ergebnis.arbeitslosenversicherung} brutto={ergebnis.bruttoMonat} />
                <Zeile label={pvLabel} wert={-ergebnis.pflegeversicherung} brutto={ergebnis.bruttoMonat} />
                <tr className="border-t-2 border-primary-200 dark:border-primary-500/40 font-bold text-primary-700 dark:text-primary-300">
                  <td className="py-2">Nettogehalt</td>
                  <td className="py-2 text-right">{fmt(ergebnis.nettoMonat)} &euro;</td>
                  <td className="py-2 text-right text-xs">{pct(ergebnis.nettoMonat, ergebnis.bruttoMonat)}%</td>
                </tr>
              </tbody>
            </table>
            {ergebnis.arbeitgeberzuschuss > 0 && (
              <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
                Dazu zahlt Ihr Arbeitgeber {fmt(ergebnis.arbeitgeberzuschuss)} € Zuschuss zur privaten Versicherung (§ 257 SGB V, § 61 SGB XI). Abgezogen ist nur Ihr eigener Anteil.
              </p>
            )}
            {/* W163: Hinweis für Minijob und Übergangsbereich (Sozialabgaben nach § 8 / § 20 Abs. 2a SGB IV).
                W167: nach der Zone der Berechnung (Weihnachtsgeld zählt mit einem Zwölftel, Steuerklasse 6 ohne Übergangsbereich). */}
            {!beamte && ergebnis.bruttoMonat > 0 && ergebnis.bruttoMonat <= MIDIJOB_OBERGRENZE_MONAT && (
              <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
                {ergebnis.svZone === 'minijob'
                  ? `Minijob: Sie zahlen nur den Eigenanteil zur Rentenversicherung (3,6 %; ${steuerklasse === 6 ? 'der Mindestbeitrag aus 175 € gilt neben einem rentenversicherungspflichtigen Hauptjob nicht' : 'unter 175 € Verdienst mehr, weil der Beitrag mindestens aus 175 € berechnet wird'}), bei Befreiung nichts. Zur Krankenversicherung zahlt der Arbeitgeber eine Pauschale, zur Pflege- und Arbeitslosenversicherung fällt nichts an. Die Lohnsteuer ist hier nach Steuerklasse gerechnet, in der Vorsorgepauschale nur mit dem Rentenbeitrag, weil Sie zu Kranken-, Pflege- und Arbeitslosenversicherung nichts zahlen; oft zahlt stattdessen der Arbeitgeber 2 % Pauschalsteuer.`
                  : ergebnis.svZone === 'uebergang'
                  ? 'Midijob (Übergangsbereich bis 2.000 €): Ihre Sozialabgaben werden auf eine reduzierte Bemessungsgrundlage berechnet (§ 20 Abs. 2a SGB IV), den Rest trägt der Arbeitgeber. Die Aufteilung zeigt der Midijob-Rechner.'
                  : steuerklasse === 6
                  ? `Steuerklasse 6 (Zweitjob): Für den Übergangsbereich zählen alle versicherungspflichtigen Jobs zusammen (§ 20 Abs. 2 SGB IV). Der Rechner nimmt an, dass Ihr Hauptjob die Summe über 2.000 € hebt, und rechnet die vollen Sätze. Ein erster Minijob bis ${getMinijobGrenzeMonat(SV_RECHENSTAND)} € neben dem Hauptjob bleibt ein Minijob.`
                  : 'Mit dem Weihnachtsgeld liegt Ihr regelmäßiger Verdienst über 2.000 € im Monat (Jahresverdienst geteilt durch 12). Deshalb gilt der Übergangsbereich nicht, auch nicht in den übrigen Monaten, und es gelten die vollen Sätze.'}
              </p>
            )}
          </div>

          {/* Weihnachtsgeld-Ergebnis */}
          {ergebnis.weihnachtsgeld && (() => {
            const wg = ergebnis.weihnachtsgeld!;
            const wgAbzuegePct = wg.brutto > 0 ? Math.round((wg.abzuege / wg.brutto) * 1000) / 10 : 0;
            const wgSteuern = wg.lohnsteuer + wg.solidaritaet + wg.kirchensteuer;
            const effektiverSteuersatz = wg.brutto > 0 ? Math.round((wgSteuern / wg.brutto) * 1000) / 10 : 0;
            const regelSteuersatz = ergebnis.bruttoMonat > 0 ? Math.round((ergebnis.steuernGesamt / ergebnis.bruttoMonat) * 1000) / 10 : 0;
            const jahresBruttoMitWg = ergebnis.bruttoJahr + wg.brutto;
            const jahresNettoMitWg = ergebnis.nettoJahr + wg.netto;

            return (
              <>
                {/* Sonderzahlung Zusammenfassung */}
                <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-5 mt-4">
                  <h2 className="font-bold text-amber-800 dark:text-amber-300 mb-4 flex items-center gap-2">
                    <span>🎄</span> Sonderzahlung Weihnachtsgeld
                  </h2>

                  {/* Übersichtskarten */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    <div className="bg-white dark:bg-gray-800/60 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Brutto</p>
                      <p className="text-lg font-bold text-gray-800 dark:text-gray-100">{fmt(wg.brutto)} €</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800/60 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Abzüge</p>
                      <p className="text-lg font-bold text-red-700 dark:text-red-300">{fmt(wg.abzuege)} €</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">{fmtPct(wgAbzuegePct)}%</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800/60 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Netto</p>
                      <p className="text-lg font-bold text-green-700 dark:text-green-400">{fmt(wg.netto)} €</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800/60 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Eff. Steuersatz</p>
                      <p className="text-lg font-bold text-amber-700 dark:text-amber-300">{fmtPct(effektiverSteuersatz)}%</p>
                    </div>
                  </div>

                  {/* Hinweis Progression */}
                  {effektiverSteuersatz > regelSteuersatz && (
                    <div className="bg-amber-100 dark:bg-amber-500/20 rounded-lg px-4 py-2.5 mb-4 text-sm text-amber-800 dark:text-amber-200">
                      <strong>Hinweis:</strong> Der effektive Steuersatz auf das Weihnachtsgeld ({fmtPct(effektiverSteuersatz)}%) ist höher als auf Ihr reguläres Gehalt ({fmtPct(regelSteuersatz)}%). Das liegt an der Steuerprogression — die Sonderzahlung wird zum Jahresgehalt addiert und fällt damit in eine höhere Steuerzone.
                    </div>
                  )}

                  {/* Detaillierte Aufschlüsselung */}
                  <table className="w-full text-sm">
                    <tbody>
                      <Zeile label="Weihnachtsgeld (brutto)" wert={wg.brutto} hervorgehoben />
                      <tr><td colSpan={3} className="pt-3 pb-1 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Steuern</td></tr>
                      <Zeile label="Lohnsteuer" wert={-wg.lohnsteuer} brutto={wg.brutto} />
                      <Zeile label="Solidaritätszuschlag" wert={-wg.solidaritaet} brutto={wg.brutto} />
                      {wg.kirchensteuer > 0 && <Zeile label={`Kirchensteuer (${kstSatz}%)`} wert={-wg.kirchensteuer} brutto={wg.brutto} />}
                      <tr><td colSpan={3} className="pt-3 pb-1 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Sozialabgaben</td></tr>
                      {!privat && <Zeile label="Krankenversicherung" wert={-wg.krankenversicherung} brutto={wg.brutto} />}
                      <Zeile label="Rentenversicherung" wert={-wg.rentenversicherung} brutto={wg.brutto} />
                      <Zeile label="Arbeitslosenversicherung" wert={-wg.arbeitslosenversicherung} brutto={wg.brutto} />
                      {!privat && <Zeile label="Pflegeversicherung" wert={-wg.pflegeversicherung} brutto={wg.brutto} />}
                      <tr className="border-t-2 border-amber-300 dark:border-amber-500/40 font-bold text-amber-800 dark:text-amber-300">
                        <td className="py-2">Weihnachtsgeld (netto)</td>
                        <td className="py-2 text-right">{fmt(wg.netto)} &euro;</td>
                        <td className="py-2 text-right text-xs">{pct(wg.netto, wg.brutto)}%</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-3">
                    Berechnung nach der Jahreslohnsteuer-Differenzmethode: Jahressteuer mit Weihnachtsgeld minus Jahressteuer ohne Weihnachtsgeld. Angenommen ist die Auszahlung im Dezember. Kommt das Geld früher im Jahr, können die Sozialabgaben bei Gehältern nahe der Beitragsbemessungsgrenze abweichen.
                  </p>
                </div>

                {/* Jahresübersicht inkl. Weihnachtsgeld */}
                <div className="bg-primary-50 dark:bg-primary-500/10 border border-primary-200 dark:border-primary-500/30 rounded-xl p-5 mt-4">
                  <h2 className="font-bold text-primary-800 dark:text-primary-300 mb-3">Jahresübersicht inkl. Weihnachtsgeld</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Jahresbrutto inkl. Weihnachtsgeld</p>
                      <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{fmt(jahresBruttoMitWg)} €</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{fmt(ergebnis.bruttoJahr)} € Gehalt + {fmt(wg.brutto)} € Weihnachtsgeld</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Jahresnetto inkl. Weihnachtsgeld</p>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-400">{fmt(jahresNettoMitWg)} €</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{fmt(ergebnis.nettoJahr)} € Gehalt + {fmt(wg.netto)} € Weihnachtsgeld</p>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}

          <p className="text-xs text-gray-600 dark:text-gray-400 mt-4 no-print">
            * Berechnung zur Orientierung, ohne Gewähr. Verbindlich ist Ihre Lohnabrechnung.
          </p>

          <CrossLink href="/finanzen/steuererstattung-rechner" emoji="💰" text="Wie viel bekommen Sie vom Finanzamt zurück?" />
          <CrossLink href="/finanzen/gehaltsvergleich" emoji="📊" text="Verdienen Sie genug? Gehalt vergleichen" />

          {/* KI-Buttons (W13.1.2 — Hebel A) — in Calculator-Card hochgezogen,
              Pattern-Konsistenz mit MwSt-Rechner. Above-the-fold-USP-Sichtbarkeit. */}
          <div className="mt-4 no-print flex flex-wrap gap-3">
            <AiExplain rechnerName="Brutto-Netto-Rechner" eingaben={kiEingaben} ergebnis={kiErgebnis} />
            <WasWaereWenn eingaben={kiEingaben} ergebnis={kiErgebnis} />
          </div>

          {/* Konsolidierter Erklär-Block (W13.1.1) — server-rendered für AdSense-Quality
              5 h2-Sections: So funktioniert / Anwendungsfälle / Häufige Fehler / Tipps / FAQ */}

          {/* Section 4: So funktioniert die Brutto-Netto-Berechnung */}
          <section className="mt-8 no-print">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">So funktioniert die Brutto-Netto-Berechnung</h2>
            <div className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed space-y-4">
              <p>
                Brutto ist Ihr vereinbartes Gehalt — Netto das, was nach Abzügen tatsächlich auf Ihrem Konto landet. Vier Posten werden vom Brutto abgezogen:
              </p>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li><strong className="text-gray-800 dark:text-gray-100">Lohnsteuer</strong> — abhängig von Steuerklasse, Freibeträgen und Ihren Beiträgen zur Sozialversicherung</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Solidaritätszuschlag</strong> — nur bei höheren Einkommen (2026: ab rund 92.400 € Jahresbrutto in Steuerklasse 1 ohne Kinder)</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Kirchensteuer</strong> — 8 % (Bayern, Baden-Württemberg) bzw. 9 % (übrige Bundesländer) auf die Lohnsteuer, nur bei Kirchenzugehörigkeit</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Sozialabgaben</strong> — Kranken-, Pflege-, Renten- und Arbeitslosenversicherung, in Summe rund 21 % vom Brutto (Arbeitnehmer-Anteil, unter 2.000 € brutto weniger)</li>
              </ol>
              <p>
                <strong className="text-gray-800 dark:text-gray-100">Formel:</strong> Netto = Brutto − Lohnsteuer − Soli − Kirchensteuer − Sozialabgaben
              </p>
              <p>
                <strong className="text-gray-800 dark:text-gray-100">Beispiel:</strong> Bei 4.000 € Brutto in Steuerklasse 1 (ledig, kinderlos, NRW, ohne Kirchensteuer) bleiben rund <strong className="text-gray-800 dark:text-gray-100">2.606 € Netto</strong> übrig — also etwa 65 % des Brutto. Die Quote sinkt mit höherem Einkommen, weil die Lohnsteuer progressiv steigt. Bei 2.000 € brutto sind es knapp 74 %, im Midijob-Bereich darunter noch mehr.
              </p>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mt-6 mb-3">Alle Abzüge im Detail (2026)</h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong className="text-gray-800 dark:text-gray-100">Lohnsteuer:</strong> Progressive Besteuerung nach dem Einkommensteuertarif § 32a EStG. Grundfreibetrag 2026: 12.348 €. Der Eingangssteuersatz beträgt 14 %, der Spitzensteuersatz 42 % (ab 69.879 €) und der Reichensteuersatz 45 % (ab 277.826 €).</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Solidaritätszuschlag:</strong> 5,5 % der Lohnsteuer, aber erst oberhalb einer Freigrenze von 20.350 € Jahres-Lohnsteuer (Klasse III: 40.700 €), darüber zunächst gleitend in einer Milderungszone. Die meisten Arbeitnehmer zahlen deshalb keinen Soli; abgeschafft ist er nicht.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Kirchensteuer:</strong> 8 % der Lohnsteuer in Baden-Württemberg und Bayern, 9 % in allen anderen Bundesländern. Nur bei Kirchenmitgliedschaft. Eingetragene Kinderfreibeträge senken die Bemessungsgrundlage.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Krankenversicherung (GKV):</strong> Allgemeiner Beitragssatz 14,6 % (Arbeitnehmeranteil: 7,3 %) + kassenindividueller Zusatzbeitrag (Durchschnitt 2026: 2,9 %, AN-Anteil: 1,45 %). Beitragsbemessungsgrenze: 5.812,50 €/Monat.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Rentenversicherung:</strong> 18,6 % (Arbeitnehmeranteil: 9,3 %). BBG 2026 einheitlich: 8.450 €/Monat (seit 2025 keine West/Ost-Trennung mehr).</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Arbeitslosenversicherung:</strong> 2,6 % (Arbeitnehmeranteil: 1,3 %). Gleiche BBG wie RV.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Pflegeversicherung:</strong> 3,6 % (Arbeitnehmeranteil: 1,8 %, in Sachsen 2,3 %). Kinderlose ab 23 Jahren zahlen einen Zuschlag von 0,6 %. Ab dem 2. Kind Abschlag von 0,25 Prozentpunkten je Kind (bis zum 5. Kind, unter 25 Jahren). BBG wie KV.</li>
              </ul>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mt-6 mb-3">Die 6 Steuerklassen erklärt</h3>
              <p>
                Die Steuerklasse bestimmt, wie viel Lohnsteuer monatlich einbehalten wird. Sie beeinflusst nicht die jährliche Steuerlast (die wird über die Steuererklärung ausgeglichen), sondern nur die monatliche Verteilung:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklasse 1:</strong> Ledige, Geschiedene, Verwitwete — die Standardklasse für Alleinstehende.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklasse 2:</strong> Alleinerziehende mit mindestens einem Kind im Haushalt. Bietet den Entlastungsbetrag für Alleinerziehende (4.260 €).</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklasse 3:</strong> Verheiratete mit deutlich höherem Einkommen als der Partner. Günstigste Steuerklasse, aber nur in Kombination mit SK5 für den Partner.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklasse 4:</strong> Verheiratete mit ähnlich hohem Einkommen. Beide Partner werden wie in SK1 besteuert.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklasse 5:</strong> Verheiratete mit deutlich niedrigerem Einkommen, nur zusammen mit SK3 für den Partner. Hohe monatliche Abzüge, abgerechnet wird mit der gemeinsamen Steuererklärung.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklasse 6:</strong> Für Zweit- und Nebenjobs. Keine Freibeträge, daher die höchsten Abzüge.</li>
              </ul>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mt-6 mb-3">Gesetzliche vs. Private Krankenversicherung</h3>
              <p>
                In der gesetzlichen Krankenversicherung (GKV) richtet sich der Beitrag nach dem Einkommen (bis zur BBG). Der Arbeitgeber übernimmt die Hälfte, auch beim Zusatzbeitrag. In der privaten Krankenversicherung (PKV) hängt der Beitrag von Alter, Gesundheitszustand und gewähltem Tarif ab. Der Arbeitgeber zahlt höchstens die Hälfte dazu und {RECHENJAHR} höchstens {euro(ZUSCHUSS.kv, 2)} für die Kranken- und {euro(ZUSCHUSS.pv, 2)} für die Pflegeversicherung. Beamte, Selbstständige und Arbeitnehmer mit einem Bruttoeinkommen über der Versicherungspflichtgrenze (Jahresarbeitsentgeltgrenze {JAEG_2026_JAHR.toLocaleString('de-DE')} €/Jahr bzw. {JAEG_2026_MONAT.toLocaleString('de-DE')} €/Monat, Stand {RECHENJAHR}) können in die PKV wechseln.
              </p>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mt-6 mb-3">Hinweis zur Genauigkeit</h3>
              <p>
                Die Lohnsteuer rechnet unser Brutto-Netto-Rechner nach dem amtlichen Programmablaufplan 2026, mit dem auch Arbeitgeber abrechnen. Abweichen kann Ihre Lohnabrechnung trotzdem: durch eingetragene Freibeträge, den Zusatzbeitrag Ihrer Krankenkasse, Sachbezüge oder Einmalzahlungen. Verbindlich sind die Lohnabrechnung und der Steuerbescheid.
              </p>
            </div>
          </section>

          {/* Section 5: Anwendungsfälle */}
          <section className="mt-8 no-print">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">Anwendungsfälle: Wann brauchen Sie den Brutto-Netto-Rechner?</h2>
            <div className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed space-y-4">
              <p>
                <strong className="text-gray-800 dark:text-gray-100">1. Jobwechsel oder Gehaltsverhandlung.</strong> Sie bekommen ein Angebot über 4.500 € brutto — was bedeutet das netto? Vergleichen Sie mit Ihrem aktuellen Nettogehalt, bevor Sie zusagen. Eine Bruttoerhöhung von 500 € pro Monat bringt durch die Steuerprogression oft nur 250–300 € mehr netto — das macht den Unterschied zwischen &bdquo;lohnt sich&ldquo; und &bdquo;kaum spürbar&ldquo;.
              </p>
              <p>
                <strong className="text-gray-800 dark:text-gray-100">2. Steuerklassen-Wechsel nach Heirat.</strong> Frisch verheiratete Paare können zwischen 4/4, 3/5 oder dem Faktorverfahren wählen. Bei großem Einkommensunterschied bringt 3/5 monatlich mehr Netto für den Hauptverdiener — die endgültige Steuerlast wird allerdings erst in der gemeinsamen Steuererklärung am Jahresende abgerechnet. Berechnen Sie beide Varianten, um die monatlich günstigere Kombination zu finden.
              </p>
              <p>
                <strong className="text-gray-800 dark:text-gray-100">3. Umzug in ein anderes Bundesland.</strong> Bayern und Baden-Württemberg erheben 8 % Kirchensteuer, alle anderen Bundesländer 9 %. Wer in Sachsen arbeitet, zahlt 0,5 Prozentpunkte mehr zur Pflegeversicherung. Unabhängig vom Bundesland lohnt sich der Blick auf die Krankenkasse: Der Zusatzbeitrag liegt 2026 je nach Kasse zwischen gut 2 % und über 4 %. Ein Prozentpunkt weniger bringt bei 3.500 € brutto rund 150 € netto im Jahr.
              </p>
              <p>
                <strong className="text-gray-800 dark:text-gray-100">4. Kirchenein- oder -austritt.</strong> Bei 3.500 € brutto beträgt die Kirchensteuer in Steuerklasse 1 je nach Bundesland {kistVonBis(3500)} im Monat, bei 5.000 € {kistVonBis(5000)}. Einen Teil davon bekommen Mitglieder über die Steuererklärung zurück, weil Kirchensteuer als Sonderausgabe zählt.
              </p>
              <p>
                <strong className="text-gray-800 dark:text-gray-100">5. Familienplanung.</strong> Mit der Geburt eines Kindes ändern sich Freibeträge: die Freibeträge für Kinder (2026: 4.878 € je Elternteil, 9.756 € für beide Eltern), der Entlastungsbetrag für Alleinerziehende und der Wegfall des Pflegeversicherungs-Zuschlags für Kinderlose. Der Rechner berücksichtigt diese Faktoren und zeigt Ihnen das neue Netto sofort.
              </p>
            </div>
          </section>

          {/* Section 6: Häufige Fehler */}
          <section className="mt-8 no-print">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">Häufige Fehler bei der Brutto-Netto-Berechnung</h2>
            <ul className="list-disc pl-5 space-y-3 text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
              <li>
                <strong className="text-gray-800 dark:text-gray-100">Steuerklasse falsch angegeben.</strong> Verheiratete sind nicht automatisch in Klasse 4. Wer 3/5 gewählt hat, bekommt in Klasse 3 mehr Netto und in Klasse 5 weniger. Welche Klasse Sie tatsächlich haben, steht auf Ihrer Lohnabrechnung.
              </li>
              <li>
                <strong className="text-gray-800 dark:text-gray-100">Sozialabgaben unterschätzt.</strong> Viele rechnen mit pauschal 20 %. Tatsächlich liegt der Arbeitnehmer-Anteil 2026 ab 2.000 € brutto bei rund 21 % — abhängig vom Krankenkassen-Zusatzbeitrag und mit zusätzlich 0,6 % Aufschlag für Kinderlose ab 23 Jahren.
              </li>
              <li>
                <strong className="text-gray-800 dark:text-gray-100">Solidaritätszuschlag pauschal abgezogen.</strong> Seit 2021 zahlen rund 90 % der Steuerzahler keinen Soli mehr. Erst ab einer Jahres-Lohnsteuer von 20.350 € (Single 2026) bzw. 40.700 € (gemeinsam) wird er fällig — in Steuerklasse 1 ohne Kinder bei rund 92.400 € Jahresbrutto, und auch dann zunächst gleitend statt sofort mit vollen 5,5 %.
              </li>
              <li>
                <strong className="text-gray-800 dark:text-gray-100">Beitragsbemessungsgrenze ignoriert.</strong> Bei Bruttogehältern über {BBG_KV_MONAT.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € pro Monat zahlen Sie nicht weiter mehr in Kranken- und Pflegeversicherung ein (RV und ALV: bis {BBG_RV_MONAT.toLocaleString('de-DE')} € pro Monat). Wer das nicht weiß, rechnet sein Netto bei hohen Gehältern zu niedrig.
              </li>
              <li>
                <strong className="text-gray-800 dark:text-gray-100">Bundesland-Unterschiede vergessen.</strong> Kirchensteuer ist 8 % in Bayern und Baden-Württemberg, 9 % in allen anderen Bundesländern. Beim Umzug ändert sich das automatisch — auch ohne Kirchenwechsel. In Sachsen kommt der höhere Anteil an der Pflegeversicherung dazu; dort zählt der Arbeitsort.
              </li>
            </ul>
          </section>

          {/* Section 7: Tipps: Mehr Netto vom Brutto (h3 → h2 promoted aus Existing-Pos 20) */}
          <section className="mt-8 no-print">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">Tipps: Mehr Netto vom Brutto</h2>
            <div className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed space-y-4">
              <p>Es gibt legale Wege, Ihr Nettogehalt zu optimieren:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong className="text-gray-800 dark:text-gray-100">Steuerklassenwechsel:</strong> Verheiratete können durch die Kombination 3/5 statt 4/4 das monatliche Netto des Hauptverdieners deutlich erhöhen. Die Steuer für das ganze Jahr bleibt gleich, oft folgt eine Nachzahlung.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Kinderfreibeträge eintragen lassen:</strong> Senkt Solidaritätszuschlag und Kirchensteuer schon beim monatlichen Abzug; die Lohnsteuer bleibt gleich. Für den Pflegebeitrag zählt dagegen die Zahl der Kinder unter 25.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Steuererklärung machen:</strong> Wer für {STEUERERSTATTUNG_DURCHSCHNITT.steuerjahr} Geld zurückbekam, erhielt im Schnitt {STEUERERSTATTUNG_DURCHSCHNITT.erstattung.toLocaleString('de-DE')} € (Statistisches Bundesamt).</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Betriebliche Altersvorsorge:</strong> Beiträge aus dem Bruttolohn sind bis 8 % der Beitragsbemessungsgrenze der Rentenversicherung steuerfrei und bis 4 % beitragsfrei ({RECHENJAHR}: {euro(BBG_RV_MONAT * 0.08)} und {euro(BBG_RV_MONAT * 0.04)} im Monat). Dafür fällt die gesetzliche Rente etwas kleiner aus, und die Betriebsrente wird später versteuert.</li>
                <li><strong className="text-gray-800 dark:text-gray-100">Sachbezüge:</strong> Bis zu 50 € im Monat sind steuerfrei, etwa als Tank- oder Einkaufsgutschein. Liegt der Wert höher, ist alles steuerpflichtig. Ein Jobticket zusätzlich zum Lohn ist gesondert steuerfrei (§ 3 Nr. 15 EStG).</li>
              </ul>
            </div>
          </section>

          {/* Section 8: Häufige Fragen + FAQPage Schema.org */}
          <section className="mt-8 no-print">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">Häufige Fragen zur Brutto-Netto-Berechnung</h2>
            <div className="space-y-4">
              {STATIC_FAQ.map((item, i) => (
                <details key={i} className="group border border-gray-100 dark:border-gray-700 rounded-xl">
                  <summary className="cursor-pointer p-4 font-medium text-gray-800 dark:text-gray-200 hover:text-primary-600 dark:hover:text-primary-400 transition-colors list-none flex justify-between items-center">
                    {item.frage}
                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-400 group-open:rotate-180 transition-transform shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="px-4 pb-4 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                    {item.antwort}
                  </div>
                </details>
              ))}
            </div>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: STATIC_FAQ.map(item => ({
                    '@type': 'Question',
                    name: item.frage,
                    acceptedAnswer: { '@type': 'Answer', text: item.antwort },
                  })),
                }),
              }}
            />
          </section>

        </>
      )}
      </ErgebnisBereich>

      {/* Affiliate-Boxen */}
      {ergebnis && (
        <>
          <AffiliateBox programId="wiso" context="brutto-netto" />
          <AffiliateBox programId="smartsteuer" context="brutto-netto" />
        </>
      )}

      {/* Brutto-Netto-Tabelle (SEO) */}
      <div className="mt-8 no-print">
        <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-3">Brutto-Netto-Tabelle 2026</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Wie viel Netto bleibt vom Brutto? Übersicht für Steuerklasse 1, 3 und 5 (ohne Kirchensteuer, GKV, NRW).
        </p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Brutto-Netto-Tabelle 2026">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-primary-50 dark:bg-primary-500/10">
                <th className="text-left p-2.5 font-semibold text-gray-700 dark:text-gray-200 rounded-tl-lg">Brutto / Monat</th>
                <th className="text-right p-2.5 font-semibold text-gray-700 dark:text-gray-200">Netto SK 1</th>
                <th className="text-right p-2.5 font-semibold text-gray-700 dark:text-gray-200">Netto SK 3</th>
                <th className="text-right p-2.5 font-semibold text-gray-700 dark:text-gray-200 rounded-tr-lg">Netto SK 5</th>
              </tr>
            </thead>
            <tbody>
              {TABELLEN_WERTE.map((b, i) => {
                const sk1 = berechneSchnell(b, 1);
                const sk3 = berechneSchnell(b, 3);
                const sk5 = berechneSchnell(b, 5);
                return (
                  <tr key={b} className={i % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/30' : ''}>
                    <td className="p-2.5 font-medium text-gray-800 dark:text-gray-200">{b.toLocaleString('de-DE')} €</td>
                    <td className="p-2.5 text-right text-gray-600 dark:text-gray-400">{fmt(sk1.nettoMonat)} €</td>
                    <td className="p-2.5 text-right text-gray-600 dark:text-gray-400">{fmt(sk3.nettoMonat)} €</td>
                    <td className="p-2.5 text-right text-gray-600 dark:text-gray-400">{fmt(sk5.nettoMonat)} €</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          Ohne Kirchensteuer, GKV mit 2,9 % durchschnittlichem Zusatzbeitrag (AN-Anteil 1,45 %), keine Kinder, NRW. Stand 2026. Der kassenindividuelle Zusatzbeitrag kann abweichen.
        </p>
      </div>
    </div>
  );
}

function Zeile({ label, wert, hervorgehoben = false, brutto }: { label: string; wert: number; hervorgehoben?: boolean; brutto?: number }) {
  const fmt = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // W184: vorher toFixed(1) („14.2%“), jetzt de-DE
  const prozent = brutto && brutto > 0 ? ((Math.abs(wert) / brutto) * 100).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null;
  return (
    <tr className={hervorgehoben ? 'font-semibold text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}>
      <td className="py-1.5 pr-2 hyphens-auto [overflow-wrap:anywhere]">{label}</td>
      <td className={`py-1.5 text-right ${wert < 0 ? 'text-red-700 dark:text-red-300' : ''}`}>
        {wert < 0 ? `−${fmt(Math.abs(wert))}` : fmt(Math.abs(wert))} &euro;
      </td>
      <td className="py-1.5 text-right text-xs text-gray-600 dark:text-gray-400 w-12 sm:w-16">
        {prozent ? `${prozent}%` : ''}
      </td>
    </tr>
  );
}
