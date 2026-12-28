import type { RechnerConfig } from './types';
import { STEUERERMAESSIGUNG_35A, STEUERERSTATTUNG_DURCHSCHNITT } from '../berechnungen/steuererstattung';
import { PENDLERPAUSCHALE_MAX_OHNE_AUTO } from '../berechnungen/pendlerpauschale';
import { berechneBruttoNetto, SV_RECHENSTAND } from '../berechnungen/brutto-netto';
import { berechneMinijob, getMinijobUmlagenProzent, type MinijobEingabe } from '../berechnungen/minijob';
import { getAktuellerMindestlohn, getMinijobGrenzeMonat, MINDESTLOHN_2025 } from '../berechnungen/mindestlohn';
import { DURCHSCHNITTSENTGELT_2026, getAktuellerRentenwert } from '../berechnungen/rente';
import { getMinijobKvPauschaleProzent } from '../berechnungen/sv-parameter';
import {
  berechneVergleich, ELTERNGELD_BETRAEGE, ELTERNGELD_EINKOMMENSGRENZE_2026, ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024, ELTERNGELD_VORGEBURT_DECKEL_2026,
} from '../berechnungen/elterngeld';

// § 35a EStG: Höchstbeträge und die Arbeitskosten, bei denen sie erreicht sind, für die Texte des Steuererstattungs-Rechners.
const EUR0 = (n: number) => `${n.toLocaleString('de-DE')} €`;
const S35A = STEUERERMAESSIGUNG_35A;
const voll35a = (max: number) => EUR0(Math.round(max / S35A.satz));

// Elterngeld: Die Beispiele der Seite kommen aus dem Rechenkern. EGT schreibt volle Euro ohne, sonst mit zwei Nachkommastellen.
const EGT = (n: number) => n.toLocaleString('de-DE', Number.isInteger(n) ? undefined : { minimumFractionDigits: 2 });
const EG_B = ELTERNGELD_BETRAEGE;
const EG = (nettoVorGeburt: number, nettoDanach = 0) =>
  berechneVergleich({ nettoVorGeburt, nettoDanach, variante: 'basis', kinder: 1, geschwisterbonus: false, mutterschaftsgeld: false })!;
// Mutterschutz auf den Tag genau: Termin 20.05.2026, einmal am Termin geboren, einmal fünf Tage früher.
const EG_MUTTER = (geburt: Date) =>
  berechneVergleich({ nettoVorGeburt: 2500, nettoDanach: 0, variante: 'basis', kinder: 1, geschwisterbonus: false, mutterschaftsgeld: true, geburt, termin: new Date(2026, 4, 20) })!.basis;
const EG_AM_TERMIN = EG_MUTTER(new Date(2026, 4, 20));
const EG_FRUEHER = EG_MUTTER(new Date(2026, 4, 15));
const TAG = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
const EG_START = EG(2500);
const EG_2000 = EG(2000);
const EG_TEILZEIT = EG(2000, 1200);
const EG_WENIG = EG(2000, 500);

// Minijob: Beträge und Jahre der Seite kommen aus dem Rechenkern, zum Rechenstand der Sozialversicherung (SV_RECHENSTAND). Steht die
// Grenze oder die KV-Pauschale des Folgejahres schon fest, nennen die Texte sie mit; nach dem Umstellen fällt der Zusatz weg.
const MJ_JAHR = SV_RECHENSTAND.getFullYear();
const MJ_NEUJAHR = new Date(MJ_JAHR + 1, 0, 1);
const MJ_GRENZE = getMinijobGrenzeMonat(SV_RECHENSTAND);
const MJ_GRENZE_NEU = getMinijobGrenzeMonat(MJ_NEUJAHR);
const MJ_LOHN = getAktuellerMindestlohn(SV_RECHENSTAND);
const MJ = (verdienst: number, extra: Partial<MinijobEingabe> = {}) =>
  berechneMinijob({ verdienst, art: 'gewerblich', rentenversicherungspflicht: true, ...extra }, SV_RECHENSTAND);
const MJ_VOLL = MJ(MJ_GRENZE);
const MJ_HAUSHALT = MJ(MJ_GRENZE, { art: 'privathaushalt' });
const MJ_UML = getMinijobUmlagenProzent(SV_RECHENSTAND);
const MJ_KV = getMinijobKvPauschaleProzent(SV_RECHENSTAND);
const MJ_KV_NEU = getMinijobKvPauschaleProzent(MJ_NEUJAHR);
const MJZ = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
const MJ2 = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MJ1 = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const MJ_NEU = MJ_GRENZE_NEU !== MJ_GRENZE;
/** „2026: 603 €, ab 2027: 633 €“, nach dem Umstellen „2027: 633 €“. */
const MJ_GRENZEN = `${MJ_JAHR}: ${MJ_GRENZE} €${MJ_NEU ? `, ab ${MJ_JAHR + 1}: ${MJ_GRENZE_NEU} €` : ''}`;
const MJ_MIDI = `${MJ_JAHR}: ${MJ2(MJ_GRENZE + 0.01)} – 2.000 €${MJ_NEU ? `, ab ${MJ_JAHR + 1}: ${MJ2(MJ_GRENZE_NEU + 0.01)} – 2.000 €` : ''}`;
const MJ_KV_AUSBLICK = MJ_KV_NEU !== MJ_KV
  ? ` Ab 1. Januar ${MJ_JAHR + 1} beträgt die Pauschale zur Krankenversicherung ${MJZ(MJ_KV_NEU)} %: der allgemeine Beitragssatz von 14,6 % plus der durchschnittliche Zusatzbeitrag von ${MJZ(MJ_KV_NEU - 14.6)} % (§ 249b SGB V). Bei ${MJ_GRENZE_NEU} € sind das ${MJ2(berechneMinijob({ verdienst: MJ_GRENZE_NEU, art: 'gewerblich', rentenversicherungspflicht: true }, MJ_NEUJAHR).agKrankenversicherung)} € im Monat.`
  : ` Die Pauschale zur Krankenversicherung ist der allgemeine Beitragssatz von 14,6 % plus der durchschnittliche Zusatzbeitrag von ${MJZ(MJ_KV - 14.6)} % (§ 249b SGB V, seit 2027; vorher 13 %).`;
const MJ_RENTENWERT = getAktuellerRentenwert(SV_RECHENSTAND);
/** Lohnsteuer im Monat bei Abrechnung nach persönlichen Merkmalen statt Pauschsteuer. */
const MJ_LOHNSTEUER = (steuerklasse: 1 | 2 | 3 | 4 | 5 | 6) => berechneBruttoNetto({
  bruttoMonat: MJ_GRENZE, steuerklasse, kirchensteuer: false, kirchensteuersatz: 9, kinderfreibetraege: 0, bundesland: '', kvArt: 'gesetzlich',
  kvZusatzbeitrag: 2.9, kvPrivatBeitrag: 0, rvBefreit: false, abrechnungszeitraum: 'monat',
}).lohnsteuer;

export const finanzenRechner: RechnerConfig[] = [
  {
    slug: 'brutto-netto-rechner',
    letzteAktualisierung: '2026-12-28',
    zeigtAuthorBio: true,
    titel: 'Brutto-Netto-Rechner',
    beschreibung: 'Nettogehalt berechnen: Mit Steuerklasse, Bundesland, Kirchensteuer, KV und allen Sozialabgaben.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Brutto-Netto-Rechner 2026 ▷ Gehaltsrechner',
    metaDescription: 'Brutto-Netto-Rechner 2026: Nettogehalt sofort berechnen — mit Steuerklasse, Bundesland, KV, Kirchensteuer und Aufschlüsselung. Kostenlos.',
    keywords: ['brutto netto rechner', 'brutto netto rechner 2026', 'gehaltsrechner', 'nettogehalt berechnen', 'lohnrechner', 'netto brutto', 'steuerklasse', 'gehaltsrechner 2026', 'nettolohn berechnen', 'was bleibt vom brutto'],
    icon: '💶',
    beispiel: 'Beispiel: Bei 3.500 € brutto, Steuerklasse 1, NRW, keine Kirchensteuer ≈ 2.333 € netto (ca. 33% Abzüge)',
    faq: [
      {
        frage: 'Wie viel Netto bleibt von meinem Brutto?',
        antwort: 'Das hängt von Steuerklasse, Bundesland, Kirchensteuerpflicht und KV ab. Als Faustregel: In Steuerklasse 1 bleiben bei 3.500 € brutto etwa 60-67% als Netto (ca. 2.330 €). Bei höheren Gehältern steigt der Abzugsanteil wegen der progressiven Steuer.',
      },
      {
        frage: 'Welche Steuerklasse habe ich?',
        antwort: 'SK1: Ledige/Geschiedene. SK2: Alleinerziehende. SK3: Verheiratete (höheres Einkommen, Partner in SK5). SK4: Verheiratete (ähnliches Einkommen). SK5: Verheiratete (niedrigeres Einkommen, Partner in SK3). SK6: Zweit-/Nebenjob.',
      },
      {
        frage: 'Warum unterscheidet sich mein Netto je nach Bundesland?',
        antwort: 'Aus zwei Gründen. Der Kirchensteuersatz ist in Baden-Württemberg und Bayern 8%, in allen anderen Bundesländern 9%; das betrifft nur Kirchenmitglieder. Und wer in Sachsen arbeitet, zahlt 2,3% statt 1,8% zur Pflegeversicherung, der Arbeitgeber dafür 1,3% (§ 58 Abs. 3 SGB XI), weil dort der Buß- und Bettag Feiertag geblieben ist. Bei 3.500 € brutto in Steuerklasse 1 sind das rund 12 € netto weniger im Monat. Die früher unterschiedliche Beitragsbemessungsgrenze (BBG) Ost/West in der Rentenversicherung ist seit 2025 vereinheitlicht (8.450 €/Monat bzw. 101.400 €/Jahr bundesweit).',
      },
      {
        frage: 'Was ist der Solidaritätszuschlag?',
        antwort: 'Der Soli beträgt 5,5% der Lohnsteuer, aber erst oberhalb einer Freigrenze von 20.350 € Jahres-Lohnsteuer (2026; Steuerklasse III: 40.700 €). Darüber steigt er in einer Milderungszone gleitend an, die vollen 5,5% gelten ab 37.838 € Jahres-Lohnsteuer. In Steuerklasse 1 ohne Kinder beginnt er bei rund 7.700 € Monatsbrutto. Eingetragene Kinderfreibeträge senken die Bemessungsgrundlage.',
      },
      {
        frage: 'Lohnt sich die Steuerklassenkombination 3/5?',
        antwort: 'Wenn ein Partner deutlich mehr verdient (z.B. 5.000 € vs. 2.000 €), lohnt sich 3/5: Der Hauptverdiener hat mehr Netto. Achtung: Die Jahressteuerlast bleibt gleich — die Steuererklärung ist bei 3/5 Pflicht und kann zu Nachzahlungen führen.',
      },
      {
        frage: 'Wie wirken sich Kinderfreibeträge auf das Nettogehalt aus?',
        antwort: 'Die Lohnsteuer ändern sie nicht. Beim monatlichen Abzug senken Kinderfreibeträge nur Solidaritätszuschlag und Kirchensteuer, weil beide nach einer fiktiven Lohnsteuer mit Kinderfreibeträgen berechnet werden (§ 51a Abs. 2a EStG). Der Pflegebeitrag hängt an der Zahl der Kinder unter 25: kein Zuschlag von 0,6% für Eltern, ab dem zweiten Kind 0,25 Prozentpunkte weniger je Kind. Ob Kindergeld oder Kinderfreibetrag günstiger ist, prüft das Finanzamt in der Veranlagung (Günstigerprüfung).',
      },
      {
        frage: 'Was ist die Beitragsbemessungsgrenze?',
        antwort: 'Die BBG ist die Einkommensgrenze, bis zu der Sozialabgaben berechnet werden. 2026: KV/PV 5.812,50 €/Monat (69.750 €/Jahr), RV/AV einheitlich 8.450 €/Monat (101.400 €/Jahr). Einkommen darüber ist sozialabgabenfrei.',
      },
      {
        frage: 'Wie berechne ich mein Netto pro Stunde?',
        antwort: 'Teilen Sie Ihr monatliches Nettogehalt durch Ihre durchschnittlichen Arbeitsstunden pro Monat. Bei einer 40-Stunden-Woche sind das 40 × 52 Wochen ÷ 12 Monate = 173,33 Stunden. Ein Monat hat im Schnitt 4,33 Wochen, nicht 4 — mit 160 Stunden (4 × 40) fiele der Wert zu hoch aus. Beispiel: 2.333,25 € netto ÷ 173,33 = 13,46 € netto pro Stunde. Unser Rechner zeigt diesen Wert für eine 40-Stunden-Woche im Ergebnis an.',
      },
    ],
    quellen: [
      { titel: '§ 32a EStG: Einkommensteuertarif (Grundtabelle 2026)', url: 'https://www.gesetze-im-internet.de/estg/__32a.html' },
      { titel: '§ 39b EStG: Einbehaltung der Lohnsteuer', url: 'https://www.gesetze-im-internet.de/estg/__39b.html' },
      { titel: '§ 257 SGB V: Zuschuss des Arbeitgebers zur privaten Krankenversicherung', url: 'https://www.gesetze-im-internet.de/sgb_5/__257.html', hinweis: 'Pflegeversicherung: § 61 SGB XI' },
      { titel: '§ 55 SGB XI: Beitragssatz und Zuschlag für Kinderlose', url: 'https://www.gesetze-im-internet.de/sgb_11/__55.html' },
      { titel: 'BMF: Programmablaufplan für den Lohnsteuerabzug 2026', url: 'https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/programmablaufplan.html', hinweis: 'Verbindliche Berechnungsvorschrift für Lohnsteuer + Solidaritätszuschlag + Kirchensteuer' },
      { titel: 'Sozialversicherungs-Rechengrößenverordnung 2026', hinweis: 'BBG, Beitragsbemessungsgrenzen, BMAS-Bekanntmachung im Bundesgesetzblatt' },
    ],
  },
  {
    slug: 'mwst-rechner',
    letzteAktualisierung: '2026-05-21',
    zeigtAuthorBio: true,
    titel: 'MwSt-Rechner',
    beschreibung: 'Mehrwertsteuer berechnen: Brutto ↔ Netto, MwSt herausrechnen, Multi-Rechner für Rechnungen.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'MwSt-Rechner 2026 ▷ Mehrwertsteuer berechnen',
    metaDescription: 'MwSt-Rechner: Mehrwertsteuer sofort berechnen. Brutto ↔ Netto, Multi-Rechner für Rechnungen — 19%, 7% oder eigener Satz. Kostenlos.',
    keywords: ['mwst rechner', 'mehrwertsteuer rechner', 'netto brutto rechner', 'brutto netto', 'umsatzsteuer rechner', 'mwst herausrechnen', 'mehrwertsteuer berechnen', '19 prozent mwst', 'mwst aus brutto berechnen', 'netto berechnen'],
    icon: '🧾',
    beispiel: 'Beispiel: 100 € netto + 19% MwSt = 100 × 1,19 = 119 € brutto. Umgekehrt: 119 € brutto ÷ 1,19 = 100 € netto.',
    affiliate: { programId: 'lexware', context: 'mwst' },
    // W19-Goldstandard: mwst-rechner auf volle Tiefe (~1.300 W, 10 Bausteine), Leitformat
    // „Tabellen-Nachschlagewerk". Alle Sätze/§§ gegen Primärquelle geprüft (Stand 06/2026):
    // gesetze-im-internet.de § 12/§ 13b/§ 14/§ 19 UStG; Gastronomie-Reform StÄndG 2025
    // (BGBl. I Nr. 363, § 12 Abs. 2 Nr. 15 UStG, ab 01.01.2026 Speisen 7 % / Getränke 19 %,
    // Hotel-Frühstück Speisen 7 % — ZDH/Bundesregierung). erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Mehrwertsteuer — die wichtigste Verbrauchsteuer',
        html: `<p>Die Mehrwertsteuer (MwSt) — im Gesetz als Umsatzsteuer (USt) bezeichnet — ist die wichtigste indirekte Steuer in Deutschland und nach der Lohnsteuer die zweitgrößte Einnahmequelle des Staates. Indirekt heißt: Getragen wird sie vom Endverbraucher, abgeführt aber vom Unternehmen. Jeder Betrieb schlägt die Steuer auf seine Netto-Preise auf, zieht sie beim Kunden ein und leitet sie ans Finanzamt weiter. Das Unternehmen ist damit nur Steuereinsammler, nicht Steuerträger.</p><p>Geregelt ist die Steuer im Umsatzsteuergesetz (UStG). Es kennt im Wesentlichen drei Sätze: den Regelsatz von 19 % (§ 12 Abs. 1 UStG) für die meisten Waren und Dienstleistungen, den ermäßigten Satz von 7 % (§ 12 Abs. 2 UStG) für Güter des Grundbedarfs und seit 2023 einen Nullsteuersatz von 0 % für die Lieferung und Installation von Photovoltaikanlagen auf Wohngebäuden (§ 12 Abs. 3 UStG). Für Selbstständige, Händler und die Buchhaltung ist das exakte Umrechnen zwischen Netto und Brutto deshalb Alltag — und eine häufige Fehlerquelle, weil die Logik oft falsch verstanden wird.</p><p>Wirtschaftlich ist die Umsatzsteuer ein Schwergewicht: Sie bringt dem Staat jährlich weit über 250 Milliarden Euro und finanziert damit einen großen Teil des öffentlichen Haushalts. Eingeführt wurde das heutige System der Mehrwertsteuer mit Vorsteuerabzug 1968 — davor wurde die Steuer auf jeder Handelsstufe kumulativ erhoben, was Waren mit langer Lieferkette künstlich verteuerte. Das Mehrwertsteuerprinzip belastet dagegen nur den auf jeder Stufe neu geschaffenen Mehrwert, weshalb am Ende exakt der Verbraucherpreis besteuert wird — unabhängig davon, wie viele Zwischenhändler beteiligt waren.</p>`,
      },
      {
        typ: 'text',
        titel: 'So rechnen Sie richtig — und der häufigste Denkfehler',
        html: `<p>Die wichtigste Regel zuerst: Der Bruttobetrag entspricht <strong>119 %</strong> (bei 19 %) bzw. <strong>107 %</strong> (bei 7 %) des Nettobetrags — nicht 100 %. Wer von einem Bruttopreis die Mehrwertsteuer herausrechnen will, darf deshalb <strong>nicht</strong> einfach den Prozentsatz vom Brutto abziehen.</p><p>Der korrekte Weg führt über die Division: Netto = Brutto ÷ 1,19 (bzw. ÷ 1,07). Erst die Differenz aus Brutto und Netto ergibt den Steuerbetrag. Umgekehrt gilt für den Aufschlag: Brutto = Netto × 1,19. Der Denkfehler „19 % vom Brutto abziehen" führt systematisch zu einem zu niedrigen Nettobetrag, weil sich die 19 % per Definition auf den Nettowert beziehen, nicht auf den ohnehin schon erhöhten Bruttowert. Bei kleinen Beträgen ist der Unterschied gering, bei vierstelligen Rechnungen geht er schnell in zweistellige Eurobeträge — und damit in eine falsche Umsatzsteuer-Voranmeldung.</p><p>Beim ermäßigten Satz gilt dieselbe Logik mit dem Faktor 1,07: Aus 21,40 € brutto werden 21,40 ÷ 1,07 = 20,00 € netto, die Steuer beträgt 1,40 €. Wer regelmäßig zwischen beiden Sätzen wechselt — etwa im Handel mit Lebensmitteln und Non-Food —, sollte die Divisoren 1,19 und 1,07 sicher parat haben. Praktisch ist auch der direkte Weg zum Steueranteil im Bruttopreis: Bei 19 % stecken 19 ÷ 119 = rund 15,97 % des Bruttobetrags als Steuer drin, bei 7 % sind es 7 ÷ 107 = rund 6,54 %.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Brutto in Netto und MwSt zerlegen',
        schritte: [
          { label: 'Bruttobetrag (inkl. 19 % MwSt)', formel: '119,00 €', ergebnis: '119,00 €' },
          { label: 'Netto = Brutto ÷ 1,19', formel: '119,00 € ÷ 1,19', ergebnis: '100,00 €' },
          { label: 'MwSt = Brutto − Netto', formel: '119,00 € − 100,00 €', ergebnis: '19,00 €' },
          { label: 'Gegenprobe: Netto × 1,19', formel: '100,00 € × 1,19', ergebnis: '119,00 €' },
        ],
        fazit: 'Der häufige Denkfehler: 19 % von 119 € = 22,61 € — das wäre falsch. Die 19 % beziehen sich auf die 100 € netto, nicht auf die 119 € brutto. Korrekt sind 19,00 € MwSt.',
      },
      {
        typ: 'tabelle',
        titel: 'Welcher Steuersatz gilt? Übersicht nach Ware/Leistung',
        kopf: ['Ware / Leistung', 'Satz', 'Rechtsgrundlage'],
        zeilen: [
          ['Lebensmittel (Grundnahrung)', '7 %', '§ 12 Abs. 2 Nr. 1 (Anlage 2)'],
          ['Getränke (Wasser, Säfte, Alkohol)', '19 %', '§ 12 Abs. 1'],
          ['Bücher, Zeitungen, Zeitschriften', '7 %', '§ 12 Abs. 2 Nr. 1 + Nr. 14'],
          ['Restaurant: Speisen (vor Ort & to-go)', '7 %', '§ 12 Abs. 2 Nr. 15 (ab 2026)'],
          ['Restaurant: Getränke', '19 %', '§ 12 Abs. 1'],
          ['Hotel-Übernachtung', '7 %', '§ 12 Abs. 2 Nr. 11'],
          ['Hotel-Frühstück (Speisen)', '7 %', '§ 12 Abs. 2 Nr. 15 (ab 2026)'],
          ['Personennahverkehr (ÖPNV)', '7 %', '§ 12 Abs. 2 Nr. 10'],
          ['Taxifahrten (Nahverkehr)', '7 %', '§ 12 Abs. 2 Nr. 10'],
          ['Kultur: Theater, Konzert, Museum', '7 %', '§ 12 Abs. 2 Nr. 7'],
          ['Photovoltaik (Lieferung + Montage)', '0 %', '§ 12 Abs. 3'],
          ['Handwerk, Elektronik, Kleidung', '19 %', '§ 12 Abs. 1'],
          ['Kaviar, Hummer, Langusten', '19 %', 'Anlage 2 (Ausnahme)'],
          ['Süßkartoffeln', '19 %', 'Anlage 2 (Ausnahme)'],
          ['Arzt, Wohnraummiete, Versicherung', 'befreit', '§ 4'],
        ],
        fussnote: 'Die vollständige Liste der 7-%-Güter steht in Anlage 2 zu § 12 Abs. 2 UStG. Stand 06/2026.',
      },
      {
        typ: 'text',
        titel: 'Gastronomie-Reform 2026: dauerhaft 7 % auf Speisen',
        html: `<p>Das <strong>Steueränderungsgesetz 2025</strong> (BGBl. I Nr. 363) hat zum <strong>1. Januar 2026</strong> die Besteuerung der Gastronomie dauerhaft neu geregelt: Restaurant- und Verpflegungsdienstleistungen unterliegen seither dem ermäßigten Satz von <strong>7 %</strong> (§ 12 Abs. 2 Nr. 15 UStG) — mit Ausnahme der Getränke, die weiter mit 19 % besteuert werden.</p><p>Bis Ende 2025 galt eine Ungleichbehandlung: Speisen zum Verzehr vor Ort wurden mit 19 % besteuert, dieselben Speisen zum Mitnehmen (To-Go) nur mit 7 %. Diese Unterscheidung entfällt. Seit 2026 gilt einheitlich: <strong>alle Speisen 7 %, alle Getränke 19 %</strong> — egal ob im Restaurant, am Imbiss, als Lieferung oder zum Mitnehmen. Profitieren von der Senkung nicht nur Restaurants und Cafés, sondern auch Bäckereien und Metzgereien mit Sitzgelegenheit, Caterer sowie die Kita-, Schul- und Krankenhausverpflegung. Beim Hotel-Frühstück sind die Speisen mit 7 %, die Getränke mit 19 % zu besteuern; für Pauschalpreise lässt das Bundesfinanzministerium eine Aufteilung von 30 % auf die Getränke zu.</p><p>Eine Feinheit gibt es bei den Getränken selbst: Milch und Milchmischgetränke mit einem Milchanteil von mindestens 75 % — etwa Latte Macchiato oder Trinkmilch — sowie Leitungswasser gelten als ermäßigt und werden mit 7 % besteuert, wenn sie außer Haus abgegeben werden. Klassische Getränke wie Limonade, Saft, Kaffee oder Alkohol bleiben dagegen bei 19 %. Für die Praxis bedeutet die Reform vor allem weniger Abgrenzungsstreit: Die jahrelange Frage, ob ein Brötchen „zum Hieressen" oder „zum Mitnehmen" verkauft wurde, ist für den Steuersatz auf Speisen nun bedeutungslos geworden.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Reverse-Charge nach § 13b: Wer schuldet die Umsatzsteuer?',
        kopf: ['Fall', 'Schuldner der USt', 'Rechtsgrundlage'],
        zeilen: [
          ['EU-Dienstleistung B2B (SaaS, Beratung, Online-Werbung)', 'Leistungsempfänger', '§ 13b Abs. 1'],
          ['Bauleistungen zwischen Bauunternehmen', 'Leistungsempfänger', '§ 13b Abs. 2 Nr. 4'],
          ['Gebäudereinigung (B2B)', 'Leistungsempfänger', '§ 13b Abs. 2 Nr. 8'],
          ['Industrieschrott und Altmetall', 'Leistungsempfänger', '§ 13b Abs. 2 Nr. 7'],
          ['Lieferung von Anlagegold', 'Leistungsempfänger', '§ 13b Abs. 2 Nr. 9'],
          ['Mobilfunk/Tablets/Konsolen ab 5.000 €', 'Leistungsempfänger', '§ 13b Abs. 2 Nr. 10'],
          ['Inland-Normalfall (zum Kontrast)', 'leistender Unternehmer', '§ 13a UStG'],
        ],
        fussnote: 'Beim Reverse-Charge stellt der Leistende ohne USt-Ausweis aus; der Empfänger schuldet und meldet die Steuer selbst (§ 13b UStG).',
      },
      {
        typ: 'text',
        titel: 'Reverse-Charge in der Praxis',
        html: `<p>In der Praxis funktioniert das Verfahren so: Der leistende Unternehmer stellt eine <strong>Nettorechnung ohne Umsatzsteuer</strong> aus und ergänzt den Pflichthinweis „Steuerschuldnerschaft des Leistungsempfängers". Der Empfänger berechnet die Umsatzsteuer selbst, meldet sie in seiner Umsatzsteuer-Voranmeldung an — und zieht sie zugleich als Vorsteuer wieder ab, sofern er voll vorsteuerabzugsberechtigt ist. Das Ergebnis ist dann eine Nullsumme: Die Steuer wird angemeldet und im selben Atemzug erstattet, es fließt kein Geld.</p><p>Wichtig ist die korrekte Behandlung trotzdem, denn formale Fehler sind teuer. Weist der Leistende fälschlich Umsatzsteuer aus, obwohl Reverse-Charge greift, schuldet er diese Steuer nach § 14c UStG dennoch — der Empfänger darf sie aber <strong>nicht</strong> als Vorsteuer ziehen. Beide Seiten sollten daher vor der Rechnungsstellung prüfen, ob ein Reverse-Charge-Tatbestand vorliegt.</p><p>Für grenzüberschreitende Verkäufe an Privatkunden gibt es ein verwandtes Verfahren, den One-Stop-Shop (OSS): Wer Waren an Verbraucher in anderen EU-Ländern liefert und die EU-weite Lieferschwelle von 10.000 € im Jahr überschreitet, schuldet die Umsatzsteuer im Land des Kunden — kann sie aber gebündelt über das OSS-Portal des Bundeszentralamts für Steuern melden, statt sich in jedem einzelnen Land registrieren zu müssen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Vorsteuerabzug & Umsatzsteuer-Voranmeldung',
        html: `<p>Der <strong>Vorsteuerabzug</strong> ist das Herzstück des Mehrwertsteuersystems und für Unternehmen der wichtigste Hebel. Die Umsatzsteuer, die ein Betrieb auf eigene Einkäufe zahlt — vom Bürostuhl bis zur Maschine —, heißt Vorsteuer. Diese verrechnet er mit der Umsatzsteuer, die er selbst von seinen Kunden eingenommen hat: Ist die eingenommene Steuer höher, führt er die Differenz ans Finanzamt ab; ist die gezahlte Vorsteuer höher, erstattet das Finanzamt den Überschuss. So zahlt das Unternehmen unterm Strich nur Steuer auf den selbst geschaffenen Mehrwert.</p><p>Abgewickelt wird das über die <strong>Umsatzsteuer-Voranmeldung</strong>, die elektronisch über ELSTER eingereicht wird — je nach Vorjahres-Zahllast monatlich oder vierteljährlich, in den ersten beiden Jahren nach einer Gründung grundsätzlich monatlich. Nach Jahresende folgt zusätzlich die Umsatzsteuer-Jahreserklärung, die alle Voranmeldungen zusammenfasst und ausgleicht.</p><p>Voraussetzung für jeden Vorsteuerabzug ist eine <strong>ordnungsgemäße Rechnung</strong> mit allen Pflichtangaben nach § 14 Abs. 4 UStG (siehe Tabelle unten). Fehlt auch nur eine Angabe, kann das Finanzamt den Abzug streichen — der Betrieb bleibt dann auf der gezahlten Vorsteuer sitzen. Deshalb lohnt es sich, eingehende Rechnungen vor der Verbuchung kurz auf Vollständigkeit zu prüfen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Pflichtangaben einer Rechnung für den Vorsteuerabzug (§ 14 Abs. 4 UStG)',
        kopf: ['Pflichtangabe', 'Erläuterung'],
        zeilen: [
          ['Name + Anschrift', 'von leistendem Unternehmer UND Empfänger, jeweils vollständig'],
          ['Steuernummer / USt-IdNr.', 'des leistenden Unternehmers'],
          ['Ausstellungsdatum', 'Datum der Rechnung'],
          ['Rechnungsnummer', 'fortlaufend und einmalig vergeben'],
          ['Menge + Art der Leistung', 'handelsübliche Bezeichnung der Lieferung/Leistung'],
          ['Leistungszeitpunkt', 'Liefer- oder Leistungsdatum bzw. -zeitraum'],
          ['Entgelt (netto)', 'aufgeschlüsselt nach Steuersätzen'],
          ['Steuersatz + Steuerbetrag', 'oder Hinweis auf eine Steuerbefreiung'],
          ['Im Voraus vereinbarte Minderung', 'z. B. Skonto- oder Rabattvereinbarung'],
          ['Aufbewahrungshinweis', 'bei Leistungen an Privatpersonen rund um ein Grundstück'],
        ],
        fussnote: 'Bei Kleinbetragsrechnungen bis 250 € genügen reduzierte Angaben (§ 33 UStDV). Fehlt eine Pflichtangabe, kann das Finanzamt den Vorsteuerabzug verweigern.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Häufige Fehler bei der MwSt',
        text: 'Falscher Steuersatz, falsche Folgen: Wer auf eine 7-%-Leistung 19 % berechnet oder umgekehrt, riskiert eine Nachforderung des Finanzamts samt Zinsen. Wer Umsatzsteuer fälschlich oder zu hoch ausweist, schuldet den Betrag nach § 14c UStG — der Kunde darf ihn trotzdem nicht als Vorsteuer ziehen. Kombi-Angebote wie „Übernachtung mit Frühstück" oder „Menü mit Getränk" müssen sauber in 7-%- und 19-%-Anteile getrennt werden. Und nicht jedes Lebensmittel ist ermäßigt: Kaviar, Hummer und Süßkartoffeln fallen unter den Regelsatz. Im Zweifel den Einzelfall prüfen, statt pauschal „ermäßigt" anzusetzen.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kleinunternehmer nach § 19 UStG',
        text: 'Wer die Kleinunternehmerregelung nach § 19 UStG nutzt, weist auf Rechnungen keine Umsatzsteuer aus — und darf das auch nicht. Die Schwellen seit 2025: Umsatz im Vorjahr bis 25.000 € und im laufenden Kalenderjahr bis 100.000 € (Wachstumschancengesetz). Auf der Rechnung sollte ein Hinweis stehen, etwa „Kein Ausweis von Umsatzsteuer gemäß § 19 UStG". Der Preis dafür: kein eigener Vorsteuerabzug.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich die Mehrwertsteuer?',
        antwort: 'MwSt-Betrag = Nettobetrag × MwSt-Satz ÷ 100. Bei 19% MwSt und 100 € netto: 100 × 19 ÷ 100 = 19 € MwSt. Der Bruttobetrag ist dann 100 + 19 = 119 €.',
      },
      {
        frage: 'Wie rechne ich die MwSt aus einem Bruttobetrag heraus?',
        antwort: 'Nettobetrag = Bruttobetrag ÷ (1 + MwSt-Satz ÷ 100). Bei 119 € brutto und 19%: 119 ÷ 1,19 = 100 € netto. MwSt: 119 − 100 = 19 €. Wichtig: Nicht einfach 19% abziehen!',
      },
      {
        frage: 'Warum darf ich nicht einfach 19% vom Brutto abziehen?',
        antwort: 'Weil die MwSt auf den Nettobetrag aufgeschlagen wird, nicht auf den Bruttobetrag. 119 € − 19% = 96,39 € (falsch). Richtig: 119 ÷ 1,19 = 100 € netto. Die 19% beziehen sich immer auf den Nettowert.',
      },
      {
        frage: 'Wann gilt der ermäßigte MwSt-Satz von 7%?',
        antwort: 'Der ermäßigte Steuersatz von 7% gilt u.a. für Lebensmittel (außer Getränke und Restaurantbesuche), Bücher, Zeitungen, ÖPNV-Tickets, Hotelübernachtungen und kulturelle Veranstaltungen (§ 12 Abs. 2 UStG).',
      },
      {
        frage: 'Was ist der Unterschied zwischen MwSt und USt?',
        antwort: 'Kein Unterschied — es sind Synonyme. „Mehrwertsteuer" (MwSt) ist der umgangssprachliche Begriff, „Umsatzsteuer" (USt) der offizielle, im Gesetz verwendete Begriff (Umsatzsteuergesetz, UStG).',
      },
      {
        frage: 'Muss ich als Kleinunternehmer MwSt berechnen?',
        antwort: 'Nein. Kleinunternehmer nach § 19 UStG (Umsatz unter 25.000 € im Vorjahr und unter 100.000 € im laufenden Kalenderjahr, Stand 2026) sind von der Umsatzsteuer befreit und dürfen keine MwSt auf ihren Rechnungen ausweisen. Sie haben dafür aber auch keinen Vorsteuerabzug. Die Grenzen wurden zum 1. Januar 2025 durch das Wachstumschancengesetz von 22.000 €/50.000 € auf 25.000 €/100.000 € angehoben.',
      },
      {
        frage: 'Welche MwSt gilt im Restaurant 2026?',
        antwort: 'Für Speisen, die vor Ort verzehrt werden, gilt seit 1. Januar 2024 wieder der Regelsteuersatz von 19 %. Für Speisen außer Haus (To-Go, Lieferung) sowie für Grundnahrungsmittel im Supermarkt bleibt der reduzierte Satz von 7 %. Getränke werden im Restaurant grundsätzlich mit 19 % besteuert — auch beim Mitnehmen. Hotelübernachtungen bleiben unverändert bei 7 %; das Frühstück im Hotel wird jedoch wieder mit 19 % besteuert.',
      },
      {
        frage: 'Was ist Reverse-Charge bei MwSt?',
        antwort: 'Beim Reverse-Charge-Verfahren (§ 13b UStG) wird die Steuerschuld vom leistenden Unternehmer auf den Empfänger umgekehrt. Typische Anwendungsfälle: B2B-Leistungen an Unternehmen im EU-Ausland, Bauleistungen zwischen Bauunternehmen, Lieferungen von Schrott und Altmetall. Die Rechnung wird ohne MwSt ausgestellt, muss aber den Hinweis „Steuerschuldnerschaft des Leistungsempfängers" enthalten. Der Empfänger berechnet und führt die MwSt selbst ab.',
      },
      {
        frage: 'Welche Pflichtangaben muss eine Rechnung für den Vorsteuerabzug enthalten?',
        antwort: 'Nach § 14 Abs. 4 UStG: vollständige Anschrift von Rechnungssteller und -empfänger, Steuernummer oder USt-ID des Ausstellers, Rechnungsdatum und fortlaufende Rechnungsnummer, Beschreibung der Leistung, Liefer- oder Leistungszeitraum, Nettobetrag aufgeschlüsselt nach Steuersätzen, MwSt-Satz und MwSt-Betrag, Bruttobetrag. Bei Kleinbetragsrechnungen bis 250 € reichen reduzierte Angaben (§ 33 UStDV). Fehlt eine Pflichtangabe, kann das Finanzamt den Vorsteuerabzug verweigern.',
      },
    ],
    quellen: [
      { titel: '§ 12 UStG: Steuersätze (Regelsatz 19 %, ermäßigt 7 %)', url: 'https://www.gesetze-im-internet.de/ustg_1980/__12.html' },
      { titel: '§ 10 UStG: Bemessungsgrundlage für Lieferungen und sonstige Leistungen', url: 'https://www.gesetze-im-internet.de/ustg_1980/__10.html' },
      { titel: 'BMF: Umsatzsteuer-Anwendungserlass (UStAE)', hinweis: 'Verwaltungsanweisung des BMF zum ermäßigten Steuersatz für Lebensmittel, Bücher, Gastronomie etc.' },
    ],
  },
  {
    slug: 'zinsrechner',
    letzteAktualisierung: '2026-10-20',
    zeigtAuthorBio: true,
    titel: 'Zinsrechner',
    beschreibung: 'Zinsen und Zinseszins berechnen: Mit Sparplan, Jahr-für-Jahr-Tabelle und Zinseszins-Vergleich.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Zinsrechner — Zinsen & Zinseszins berechnen',
    metaDescription: 'Zinsrechner mit Zinseszins ✓ Sparplan berechnen ✓ Jahr-für-Jahr-Tabelle ✓ Kostenlos. Jetzt Zinsen berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['zinsrechner', 'zinseszins rechner', 'zinsen berechnen', 'sparplan rechner', 'zinseszinsrechner', 'kapital berechnen'],
    icon: '📈',
    beispiel: 'Beispiel: 10.000 € bei 3,5% für 10 Jahre mit Zinseszins = 10.000 × 1,035¹⁰ = 14.105,99 €',
    affiliate: { programId: 'cosmosdirekt', context: 'tagesgeld' },
    // W19-Goldstandard: zinsrechner auf volle Tiefe (~1.500 W, 10 Bausteine), Leitformat
    // „Visueller Zeitverlauf" — 2 Diagramme dominant, KEIN Vergleich. Diagrammwerte im Code
    // aus der Zinseszinsformel berechnet (jährliche Verzinsung wie lib/berechnungen/zinsen.ts).
    // Steuerwerte gegen Primärquelle geprüft (Stand 06/2026): Abgeltungsteuer 25 % + 5,5 % Soli
    // = 26,375 % (§ 32d Abs. 1 EStG); Sparerpauschbetrag 1.000/2.000 € (§ 20 Abs. 9 EStG);
    // Günstigerprüfung § 32d Abs. 6 EStG. Vorabpauschale § 18 InvStG (Basiszins 2026 = 3,20 %,
    // BMF 13.01.2026/Bundesbank; 2025: 2,53 %). Soll-/Effektivzins § 6 PAngV. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Zins und Zinseszins — der Unterschied',
        html: `<p>Zinsen sind das Entgelt für überlassenes Kapital, angegeben in Prozent pro Jahr (p. a.). Wer Geld anlegt, erhält Zinsen; wer einen Kredit aufnimmt, zahlt sie. Entscheidend für den Vermögensaufbau ist, wie diese Zinsen verrechnet werden — und genau hier liegt der Unterschied zwischen einfacher Verzinsung und Zinseszins.</p><p>Bei der <strong>einfachen Verzinsung</strong> werden die Zinsen ausschließlich auf das ursprüngliche Anfangskapital berechnet. Der Zinsbetrag bleibt jedes Jahr gleich, das Kapital wächst linear. Beim <strong>Zinseszins</strong> dagegen werden die Zinsen am Ende jeder Periode dem Kapital zugeschlagen und im Folgejahr mitverzinst: Sie erhalten Zinsen auf Ihre Zinsen.</p><p>Dadurch wächst das Kapital nicht linear, sondern <strong>exponentiell</strong> — mit zunehmender Geschwindigkeit. In den ersten Jahren ist der Unterschied klein, doch je länger die Laufzeit, desto stärker der Effekt: Die Zinsbasis wird Jahr für Jahr größer und damit auch der jährliche Zuwachs. Die mathematische Grundlage ist die Zinseszinsformel Endkapital = Startkapital × (1 + p/100) hoch n, wobei p der Zinssatz und n die Anzahl der Jahre ist. Genau dieser Mechanismus macht frühes, regelmäßiges Sparen so wirkungsvoll.</p><p>Ein konkreter Vergleich macht den Unterschied greifbar: 10.000 € zu 5 % wachsen mit einfacher Verzinsung in 30 Jahren auf 25.000 € (30-mal 500 € Zinsen auf das Anfangskapital). Mit Zinseszins werden daraus 43.219 € — über 18.000 € mehr aus genau demselben Startkapital und Zinssatz. Der einzige Unterschied: Beim Zinseszins arbeiten auch die bereits gutgeschriebenen Zinsen jedes Jahr weiter mit. Deshalb beschleunigt sich das Wachstum mit zunehmender Laufzeit, statt gleichmäßig zu bleiben.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Zinseszins Schritt für Schritt (10.000 € zu 3,5 %)',
        schritte: [
          { label: 'Jahr 1: 10.000 € + 3,5 %', formel: '10.000 € × 1,035', ergebnis: '10.350,00 €' },
          { label: 'Jahr 2: 10.350 € + 3,5 %', formel: '10.350 € × 1,035', ergebnis: '10.712,25 €' },
          { label: 'Jahr 3: 10.712,25 € + 3,5 %', formel: '10.712,25 € × 1,035', ergebnis: '11.087,18 €' },
        ],
        fazit: 'Nach 3 Jahren stehen 11.087,18 € auf dem Konto. Die einfache Verzinsung läge bei 11.050 € (3 × 350 €) — der Zinseszins bringt schon hier 37,18 € mehr, weil im 2. und 3. Jahr die bereits gutgeschriebenen Zinsen mitverzinst werden. Dieser Vorsprung wächst exponentiell.',
      },
      {
        typ: 'diagramm',
        variante: 'linie',
        titel: 'So wächst Ihr Kapital über die Zeit',
        daten: [
          { label: 'nach 5 Jahren', wert: Math.round(10000 * Math.pow(1.05, 5)), einheit: '€' },
          { label: 'nach 10 Jahren', wert: Math.round(10000 * Math.pow(1.05, 10)), einheit: '€' },
          { label: 'nach 20 Jahren', wert: Math.round(10000 * Math.pow(1.05, 20)), einheit: '€' },
          { label: 'nach 30 Jahren', wert: Math.round(10000 * Math.pow(1.05, 30)), einheit: '€' },
          { label: 'nach 40 Jahren', wert: Math.round(10000 * Math.pow(1.05, 40)), einheit: '€' },
        ],
        fussnote: 'Annahme: 10.000 € Startkapital bei 5 % p. a. mit jährlichem Zinseszins, ohne weitere Einzahlung. Ohne Zinseszins wären es nach 40 Jahren nur 30.000 € — mit Zinseszins über das Doppelte.',
      },
      {
        typ: 'text',
        titel: 'Warum früh anfangen den größten Hebel hat',
        html: `<p>Beim Zinseszins ist die Zeit der wichtigste Hebel — wichtiger als die Höhe der Sparrate. Weil das Wachstum exponentiell verläuft, zählen die frühen Jahre überproportional: Jeder Euro, der lange liegt, vermehrt sich am stärksten.</p><p>Ein Beispiel: Wer mit 25 Jahren beginnt, monatlich 200 € zu 5 % anzulegen, hat mit 65 über 300.000 €. Wer erst mit 35 startet, kommt unter sonst gleichen Bedingungen nur auf rund 166.000 € — fast die Hälfte weniger, obwohl nur zehn Jahre und 24.000 € weniger eingezahlt wurden. Die verlorenen zehn Jahre sind genau die, in denen der Zinseszins am längsten gewirkt hätte. Diese verpasste Zeit lässt sich später kaum durch höhere Sparraten aufholen: Eine Verdopplung der Rate gleicht den Verlust eines Jahrzehnts Laufzeit selten aus. Die wichtigste Entscheidung beim Vermögensaufbau ist deshalb nicht die Höhe, sondern der Zeitpunkt des Beginns.</p><p>Wie stark die Zeit wiegt, zeigt die Umkehrung: Der Spätstarter mit 35 müsste seine Sparrate auf rund 365 € monatlich erhöhen — fast das Doppelte —, um mit 65 dasselbe Endkapital zu erreichen wie der Frühstarter mit nur 200 €. Verlorene Jahre lassen sich also nur mit deutlich mehr Kapital kompensieren. Wer früh und konsequent kleine Beträge anlegt, steht am Ende oft besser da als jemand, der spät mit großen Summen einsteigt. Der beste Zeitpunkt zu beginnen war gestern — der zweitbeste ist heute.</p><p>Ein zusätzlicher Hebel ist die Dynamik: Wer seine Sparrate jedes Jahr leicht erhöht — etwa im Takt von Gehaltssteigerungen —, verstärkt den Zinseszinseffekt weiter, ohne sich finanziell zu überfordern. Schon eine jährliche Steigerung um zwei bis drei Prozent summiert sich über Jahrzehnte zu einem spürbar höheren Endkapital, weil jede zusätzliche Einzahlung wiederum über die gesamte Restlaufzeit mitverzinst wird.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'kreis',
        titel: 'Eingezahlt vs. Zinsertrag nach 30 Jahren',
        daten: [
          { label: 'Eingezahlt', wert: 10000 + 200 * 12 * 30, einheit: '€' },
          { label: 'Zinsertrag', wert: Math.round(10000 * Math.pow(1.05, 30) + 2400 * ((Math.pow(1.05, 30) - 1) / 0.05)) - (10000 + 200 * 12 * 30), einheit: '€' },
        ],
        fussnote: 'Annahme: 10.000 € Start plus 200 €/Monat (2.400 €/Jahr) über 30 Jahre bei 5 % p. a., jährliche Verzinsung. Endkapital rund 203.000 € — bei langer Laufzeit übersteigt der Zinsertrag die eigenen Einzahlungen deutlich.',
      },
      {
        typ: 'tabelle',
        titel: '72er-Regel: Wann sich das Kapital verdoppelt',
        kopf: ['Zinssatz', '72er-Regel (72 ÷ Satz)', 'Exakt'],
        zeilen: [
          ['1 %', '72 Jahre', '69,7 Jahre'],
          ['2 %', '36 Jahre', '35,0 Jahre'],
          ['3 %', '24 Jahre', '23,4 Jahre'],
          ['4 %', '18 Jahre', '17,7 Jahre'],
          ['5 %', '14,4 Jahre', '14,2 Jahre'],
          ['6 %', '12 Jahre', '11,9 Jahre'],
          ['8 %', '9 Jahre', '9,0 Jahre'],
        ],
        fussnote: 'Die 72er-Regel (72 ÷ Zinssatz) ist eine Faustregel zur Verdopplungszeit, keine exakte Berechnung. Bei niedrigen Sätzen unter 2 % wächst die Abweichung zum exakten Wert.',
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte zum Zinseszins',
        werte: [
          { label: 'Verdopplung bei 6 %', wert: '12 Jahre', hinweis: '72er-Regel; exakt 11,9 Jahre' },
          { label: '1 % mehr Zins (30 J.)', wert: '+33 %', hinweis: 'bei 10.000 €: 32.434 € (4 %) → 43.219 € (5 %)' },
          { label: 'Sparerpauschbetrag', wert: '1.000 €', hinweis: '2.000 € Ehegatten, § 20 Abs. 9 EStG' },
          { label: 'Vorabpauschale', wert: 'jährlich', hinweis: 'auf thesaurierende Fonds; mit späterem Verkaufsgewinn verrechnet' },
        ],
      },
      {
        typ: 'text',
        titel: 'Steuern auf Zinserträge: Abgeltungsteuer & Freibetrag',
        html: `<p>Auf Kapitalerträge — Zinsen, Dividenden und Kursgewinne — erhebt der Staat die <strong>Abgeltungsteuer</strong>. Sie beträgt 25 % (§ 32d Abs. 1 EStG), dazu kommt der Solidaritätszuschlag von 5,5 % auf die Steuer, sodass effektiv <strong>26,375 %</strong> anfallen. Für Kirchenmitglieder erhöht die Kirchensteuer (8 oder 9 %) die Gesamtbelastung auf bis zu rund 28 %.</p><p>Steuerfrei bleibt der <strong>Sparerpauschbetrag</strong> von 1.000 € pro Person bzw. 2.000 € bei zusammenveranlagten Ehegatten (§ 20 Abs. 9 EStG). Damit die Bank Erträge bis zu dieser Grenze ohne Steuerabzug auszahlt, müssen Sie ihr einen <strong>Freistellungsauftrag</strong> erteilen — pro Bank getrennt, die Summe aller Aufträge darf den Höchstbetrag nicht übersteigen. Der Freistellungsauftrag ist also die Anweisung, den Pauschbetrag anzuwenden, nicht der Pauschbetrag selbst.</p><p>Wer mit seinem persönlichen Steuersatz unter 25 % liegt, kann über die <strong>Günstigerprüfung</strong> (§ 32d Abs. 6 EStG) in der Steuererklärung beantragen, dass die Erträge mit dem niedrigeren persönlichen Satz besteuert werden — das Finanzamt erstattet die Differenz, wenn es günstiger ist.</p><p>Ein Rechenbeispiel: Wer 1.500 € Zinsen erzielt und einen Freistellungsauftrag über 1.000 € erteilt hat, zahlt nur auf die übersteigenden 500 € Steuer — 26,375 % von 500 € = 131,88 €. Ohne Freistellungsauftrag würden zunächst auf die vollen 1.500 € 395,63 € einbehalten; den zu viel gezahlten Betrag holt man sich erst über die Steuererklärung zurück. Die Günstigerprüfung lohnt vor allem bei niedrigem Gesamteinkommen — etwa für Studierende, Rentner mit kleiner Rente oder in Jahren ohne Erwerbseinkommen: Liegt der persönliche Grenzsteuersatz unter 25 %, sinkt die Belastung auf dieses Niveau.</p>`,
      },
      {
        typ: 'text',
        titel: 'Vorabpauschale: Steuer auf thesaurierende Fonds',
        html: `<p>Wer in <strong>thesaurierende Fonds oder ETFs</strong> investiert, die ihre Erträge nicht ausschütten, sondern automatisch wieder anlegen, zahlt trotzdem jährlich eine kleine Steuer im Voraus — die <strong>Vorabpauschale</strong> (§ 18 InvStG). Sie sorgt dafür, dass thesaurierende Fonds nicht über Jahrzehnte komplett steuerfrei wachsen, bevor erst beim Verkauf abgerechnet wird.</p><p>Grundlage ist der jährlich vom Bundesfinanzministerium veröffentlichte <strong>Basiszins</strong>, den die Deutsche Bundesbank aus den Renditen langlaufender Bundeswertpapiere ableitet. Für 2026 beträgt er <strong>3,20 %</strong> (2025: 2,53 %) — der höchste Wert seit Einführung der Regelung. Der steuerpflichtige Basisertrag errechnet sich als Fondswert zum Jahresanfang × Basiszins × 70 %. Beispiel: 50.000 € × 3,20 % × 0,7 = 1.120 € Basisertrag.</p><p>Die Vorabpauschale ist der <strong>kleinere</strong> Wert aus diesem Basisertrag und der tatsächlichen Wertsteigerung des Fonds — in einem Verlustjahr fällt sie auf null. Besteuert wird sie mit den üblichen 26,375 %, ein Freistellungsauftrag wird angerechnet. Den Betrag zieht die Depotbank automatisch Anfang des Folgejahres ein (für 2026 also im Januar 2027). Wichtig zur Einordnung: Die Vorabpauschale ist <strong>keine Zusatzsteuer</strong> — sie wird beim späteren Verkauf voll gegengerechnet und mindert lediglich den Steuerstundungseffekt.</p><p>Praktisch heißt das: Auf dem Verrechnungskonto sollte Anfang Januar genug Guthaben liegen, damit die Depotbank die fällige Steuer einziehen kann — sonst drohen eine Rückfrage oder ein Sollsaldo. Bei voll ausgeschöpftem Freistellungsauftrag fällt die Vorabpauschale dagegen gar nicht ins Gewicht.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Inflation nicht vergessen',
        text: 'Ein positiver Zins bedeutet nicht automatisch realen Vermögenszuwachs. Maßgeblich ist der Realzins = Nominalzins − Inflationsrate. Bei 3 % Zinsen und 2 % Inflation bleibt nur rund 1 % reale Rendite; liegt die Inflation über dem Zins, verliert das Geld trotz Zinsgutschrift an Kaufkraft. Faustregel: die durchschnittliche Inflationsrate vom Zinssatz abziehen, um den echten Wertzuwachs einzuschätzen. Aktien und Sachwerte gelten langfristig als besserer Inflationsschutz als Tages- oder Festgeld — bei höherem Risiko.',
      },
      {
        typ: 'text',
        titel: 'Sollzins vs. Effektivzins — worauf es ankommt',
        html: `<p>Beim Kredit stehen zwei Zinssätze im Angebot, und nur einer ist ehrlich vergleichbar. Der <strong>Sollzins</strong> ist der reine Zins auf das geliehene Kapital. Der <strong>Effektivzins</strong> (effektiver Jahreszins, vorgeschrieben nach § 6 PAngV) bezieht zusätzlich Bearbeitungs- und Nebenkosten sowie die unterjährige Verrechnung mit ein — er bildet die tatsächliche jährliche Belastung ab. Deshalb gilt: Kredite immer am Effektivzins vergleichen, nie am niedriger wirkenden Sollzins.</p><p>Beim Sparen gibt es ein Pendant. Auch hier weichen nominaler und effektiver Zins voneinander ab, abhängig vom <strong>Zinsgutschrift-Rhythmus</strong>: Wird der Zins monatlich statt jährlich gutgeschrieben, wirkt der Zinseszins bereits unterjährig — aus einem nominalen Satz wird ein etwas höherer Effektivzins. Bei sonst gleichem Nominalzins ist das Angebot mit häufigerer Gutschrift also das bessere. Wer Sparangebote vergleicht, sollte deshalb nicht nur auf den beworbenen Prozentsatz, sondern auch auf das Gutschrift-Intervall achten.</p><p>Wie groß die Lücke beim Kredit sein kann, zeigt ein Beispiel: Ein Ratenkredit mit 6,0 % Sollzins landet durch Bearbeitungsmodalitäten und die monatliche Verrechnung schnell bei einem effektiven Jahreszins von 6,3 bis 6,5 %. Auf eine Kreditsumme von 15.000 € über fünf Jahre macht ein halber Prozentpunkt bereits mehrere Hundert Euro Mehrkosten aus. Wer zwei Angebote nur am Sollzins misst, übersieht genau diese Differenz — der gesetzlich vorgeschriebene Effektivzins macht sie sichtbar und vergleichbar.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Worauf Sie beim Zinsvergleich achten',
        punkte: [
          'Effektiven statt nominalen Zins vergleichen — nur der Effektivzins macht Angebote vergleichbar',
          'Zinsgutschrift-Rhythmus prüfen: jährlich oder monatlich? Häufigere Gutschrift verstärkt den Zinseszins',
          'Laufzeit und Verfügbarkeit: Tagesgeld ist flexibel, Festgeld bindet das Kapital',
          'Einlagensicherung des Anbieters beachten (gesetzlich 100.000 € pro Bank und Kunde)',
          'Steuer auf Erträge (26,375 %) und Freistellungsauftrag von vornherein einplanen',
          'Bei Sondertilgung oder vorzeitiger Verfügung auf mögliche Vorschusszinsen achten',
        ],
      },
    ],
    faq: [
      {
        frage: 'Was ist der Zinseszins?',
        antwort: 'Beim Zinseszins werden die Zinsen am Ende jeder Periode dem Kapital zugeschlagen und im nächsten Jahr mitverzinst. Sie erhalten also Zinsen auf Ihre Zinsen. Dadurch wächst das Kapital exponentiell — besonders bei langen Laufzeiten entsteht ein enormer Effekt.',
      },
      {
        frage: 'Wie berechne ich den Zinseszins?',
        antwort: 'Endkapital = Anfangskapital × (1 + Zinssatz/100) hoch Anzahl der Jahre. Beispiel: 10.000 € bei 3% für 5 Jahre = 10.000 × 1,03⁵ = 11.592,74 €. Die Zinserträge betragen 1.592,74 €.',
      },
      {
        frage: 'Was bringt eine monatliche Sparrate?',
        antwort: 'Eine regelmäßige Sparrate verstärkt den Zinseszins-Effekt enorm. 200 € monatlich bei 5% Zinsen ergeben nach 30 Jahren über 166.000 € — obwohl nur 72.000 € eingezahlt wurden. Der Rest sind Zinsen und Zinseszinsen.',
      },
      {
        frage: 'Muss ich Steuern auf Zinsen zahlen?',
        antwort: 'Ja, in Deutschland fällt auf Kapitalerträge die Abgeltungssteuer von 25 % plus Solidaritätszuschlag (5,5 % davon) an, insgesamt 26,375 %. Bei Kirchenmitgliedern kommt zusätzlich die Kirchensteuer (8 % in Bayern und Baden-Württemberg, sonst 9 %) hinzu — die Gesamtbelastung steigt damit auf rund 28 %. Der Sparerpauschbetrag von 1.000 € pro Person (2.000 € für Ehepaare) bleibt steuerfrei. Stellen Sie bei Ihrer Bank einen Freistellungsauftrag, damit Erträge bis zu dieser Grenze ohne Steuerabzug ausgezahlt werden.',
      },
      {
        frage: 'Wie lange dauert es, bis sich mein Kapital verdoppelt?',
        antwort: 'Die Faustregel lautet: 72 geteilt durch den Zinssatz ergibt die ungefähre Verdopplungszeit in Jahren. Bei 3% Zinsen: 72 ÷ 3 = ca. 24 Jahre. Bei 6% Zinsen: 72 ÷ 6 = ca. 12 Jahre. Bei 1% Zinsen: 72 ÷ 1 = ca. 72 Jahre.',
      },
      {
        frage: 'Wann lohnt sich der Zinseszins-Effekt am meisten?',
        antwort: 'Der Zinseszins-Effekt entfaltet sich exponentiell — er wird stärker, je länger die Laufzeit und je höher der Zinssatz. Bei 10 Jahren Laufzeit bringt Zinseszins gegenüber einfacher Verzinsung etwa 5–15 % mehr Endkapital. Bei 30 Jahren sind es 70–80 %, bei 40 Jahren über 100 %. Faustregel: Erst ab 10–15 Jahren Anlagedauer wird der Effekt richtig spürbar. Wer früh und regelmäßig anlegt, profitiert am meisten — ein 25-Jähriger mit 200 € pro Monat zu 5 % Rendite hat mit 65 über 300.000 €, ein 35-jähriger Starter unter denselben Bedingungen nur 166.000 €.',
      },
      {
        frage: 'Wie wirkt sich Inflation auf den Zinseszins aus?',
        antwort: 'Inflation reduziert die Kaufkraft Ihres Endkapitals — die nominale Rendite (Bruttozins) ist nicht gleich der realen Rendite (Kaufkraftzuwachs). Beispiel: 3,5 % Zinsen bei 2 % Inflation ergeben nur etwa 1,5 % reale Rendite. Bei langen Laufzeiten zehrt Inflation einen erheblichen Teil der nominellen Erträge auf. Faustregel: Subtrahieren Sie die durchschnittliche Inflationsrate vom Zinssatz, um die reale Rendite zu schätzen. Aktien und Immobilien gelten als bessere Inflationsschutz-Anlagen als Tages- oder Festgeld, sind dafür aber mit höherem Risiko verbunden.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Tagesgeld und Festgeld?',
        antwort: 'Tagesgeld ist täglich verfügbar — Sie können jederzeit Geld abheben oder einzahlen. Der Zinssatz ist variabel und kann sich kurzfristig ändern. Tagesgeld eignet sich für den Notgroschen und Geld, das Sie kurz- bis mittelfristig brauchen könnten. Festgeld bindet Ihr Geld für eine feste Laufzeit (z. B. 6 Monate, 1, 3 oder 5 Jahre). Dafür erhalten Sie meist einen höheren, garantierten Zinssatz. Während der Laufzeit kommen Sie nicht oder nur mit Zinsverlust an Ihr Geld. Festgeld lohnt sich, wenn Sie das Geld nicht akut brauchen und höhere Sicherheit beim Zinssatz möchten.',
      },
    ],
    quellen: [
      { titel: '§ 246 BGB: Gesetzlicher Zinssatz (4 % p. a.)', url: 'https://www.gesetze-im-internet.de/bgb/__246.html' },
      { titel: '§ 247 BGB: Basiszinssatz', url: 'https://www.gesetze-im-internet.de/bgb/__247.html' },
      { titel: 'Deutsche Bundesbank: Aktueller Basiszinssatz', url: 'https://www.bundesbank.de/de/bundesbank/organisation/agb-und-regelungen/basiszinssatz-607820', hinweis: 'Halbjährliche Veröffentlichung gemäß § 247 Abs. 2 BGB' },
      { titel: 'Bronstein, Semendjajew: Taschenbuch der Mathematik', hinweis: 'Standard-Referenz für Zinseszinsformel K_n = K_0 × (1 + p/100)^n' },
    ],
  },
  {
    slug: 'elterngeld-rechner',
    letzteAktualisierung: '2026-12-27',
    quellen: [
      { titel: '§ 1 BEEG: Wer Anspruch hat, Einkommensgrenze (Abs. 8)', url: 'https://www.gesetze-im-internet.de/beeg/__1.html' },
      { titel: '§ 2 BEEG: Höhe des Elterngeldes, Teilzeit (Abs. 3)', url: 'https://www.gesetze-im-internet.de/beeg/__2.html' },
      { titel: '§ 2a BEEG: Geschwisterbonus und Mehrlingszuschlag', url: 'https://www.gesetze-im-internet.de/beeg/__2a.html' },
      { titel: '§ 3 BEEG: Anrechnung von Mutterschaftsgeld auf den Tag genau', url: 'https://www.gesetze-im-internet.de/beeg/__3.html' },
      { titel: '§ 4 BEEG: Bezugsdauer, Partnermonate, Monate mit Mutterschaftsgeld', url: 'https://www.gesetze-im-internet.de/beeg/__4.html' },
      { titel: '§ 4a BEEG: Berechnung von Basiselterngeld und ElterngeldPlus', url: 'https://www.gesetze-im-internet.de/beeg/__4a.html' },
      { titel: '§ 4b BEEG: Partnerschaftsbonus', url: 'https://www.gesetze-im-internet.de/beeg/__4b.html' },
      { titel: '§ 28 BEEG: Welche Regeln für welchen Geburtstag gelten', url: 'https://www.gesetze-im-internet.de/beeg/__28.html' },
      { titel: 'Familienportal: Wie viel Elterngeld kann ich bekommen? (Beispiele mit Teilzeit)', url: 'https://familienportal.de/familienportal/familienleistungen/elterngeld/faq/wie-viel-elterngeld-kann-ich-bekommen--124616' },
      { titel: 'Familienportal: Kann ich Elterngeld und Mutterschaftsleistungen bekommen?', url: 'https://familienportal.de/familienportal/familienleistungen/elterngeld/faq/kann-ich-elterngeld-und-mutterschaftsleistungen-bekommen--124776' },
      { titel: 'Finanzverwaltung NRW: Lohn- und Einkommensersatzleistungen in der Steuererklärung', url: 'https://www.finanzamt.nrw.de/steuerinfos/privatpersonen/arbeitnehmende/lohn-und-einkommensersatzleistungen' },
      { titel: 'Bundesrat, Drucksache 675/26: Entwurf der Elterngeldreform', url: 'https://dserver.bundestag.de/brd/2026/0675-26.pdf' },
    ],
    titel: 'Elterngeld-Rechner',
    beschreibung: 'Elterngeld 2026 berechnen: Basiselterngeld und ElterngeldPlus, auch mit Teilzeit, Geschwisterbonus und Mehrlingszuschlag.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Elterngeld-Rechner 2026 — Höhe & Dauer',
    metaDescription: 'Elterngeld 2026 kostenlos berechnen: Basiselterngeld und ElterngeldPlus im Vergleich, mit Teilzeit, Geschwisterbonus, Mehrlingen und Mutterschaftsgeld.',
    keywords: ['elterngeld rechner', 'elterngeld berechnen', 'elterngeld 2026', 'basiselterngeld', 'elterngeld plus', 'elterngeld teilzeit', 'elterngeldrechner', 'geschwisterbonus'],
    icon: '👶',
    beispiel: `Beispiel: 2.500 € Netto vor der Geburt → 2.500 × 65 % = ${EGT(EG_START.basis.monatlich)} € Basiselterngeld im Monat → ${EGT(EG_START.basis.gesamtEinElternteil)} € in 12 Monaten für einen Elternteil. Mit 2 Partnermonaten sind es ${EGT(EG_START.basis.gesamt)} €, wenn der andere Elternteil ebenfalls 2.500 € netto hatte.`,
    // Leitformat: Varianten und Entscheidung (Basis, Plus, Bonus). Beträge und Beispiele kommen aus
    // lib/berechnungen/elterngeld.ts (EG_… am Anfang dieser Datei). Rechtsstand: BEEG, gelesen am 27.12.2026.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Elterngeld ist und wer es bekommt',
        html: `<p>Elterngeld gleicht einen Teil des Einkommens aus, das nach der Geburt wegfällt, weil Mutter oder Vater das Kind betreut und deshalb nicht oder weniger arbeitet. Geregelt ist es im Bundeselterngeld- und Elternzeitgesetz (BEEG), ausgezahlt wird es von der Elterngeldstelle, die für Ihren Wohnort zuständig ist. Die Höhe richtet sich nach dem eigenen Netto vor der Geburt.</p><p>Anspruch haben <strong>Angestellte, Selbstständige, Beamtinnen und Beamte, Erwerbslose und Studierende</strong>. Voraussetzung ist, dass Sie in Deutschland wohnen, mit dem Kind in einem Haushalt leben, es selbst betreuen und im Monatsdurchschnitt höchstens 32 Wochenstunden arbeiten. Wer vorher nichts verdient hat, bekommt den Mindestbetrag von ${EG_B.basis.mindestens} Euro. Elterngeld gibt es auch für ein Kind, das Sie mit dem Ziel der Adoption aufgenommen haben, und für das Kind Ihres Ehepartners. Können die Eltern ihr Kind wegen schwerer Krankheit, Schwerbehinderung oder Tod nicht betreuen, haben Verwandte bis zum dritten Grad Anspruch. <strong>Pflegeeltern in Vollzeitpflege bekommen kein Elterngeld.</strong> Für Eltern ohne EU-Staatsangehörigkeit kommt es in der Regel zusätzlich auf den Aufenthaltstitel an (§ 1 Abs. 7 BEEG).</p><p>Elterngeld gibt es <strong>ab dem Tag der Geburt</strong>, nicht erst nach dem Mutterschutz. Bekommt die Mutter nach der Geburt Mutterschaftsgeld, wird es angerechnet. Wie lange der Mutterschutz dauert, zeigt der <a href="/arbeit/mutterschutz-rechner">Mutterschutz-Rechner</a>. Etwas anderes ist die Elternzeit: Das ist die Freistellung von der Arbeit, die Sie getrennt beim Arbeitgeber anmelden. Die Fristen dafür rechnet der <a href="/arbeit/elternzeit-rechner">Elternzeit-Rechner</a>.</p><p>Elterngeld ist steuerfrei, unterliegt aber dem <strong>Progressionsvorbehalt</strong>: Es erhöht den Steuersatz auf das übrige Einkommen und kann so zu einer Nachzahlung führen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wie sich die Höhe berechnet',
        html: `<p>Grundlage ist das <strong>durchschnittliche Netto der zwölf Kalendermonate vor dem Monat der Geburt</strong>. Monate mit Mutterschutz, mit Elterngeld für ein älteres Kind oder mit einer Krankheit durch die Schwangerschaft zählen in der Regel nicht mit, dafür rücken frühere Monate nach. Auf dieses Netto wird die Ersatzrate angewendet. Sie beträgt <strong>67 % bei 1.000 bis 1.200 Euro</strong>. Darunter steigt sie um 0,1 Prozentpunkte je 2 Euro bis auf 100 %, darüber sinkt sie genauso schnell bis auf 65 %. Ab 1.240 Euro gilt der niedrigste Satz.</p><p>Dieses „Elterngeld-Netto“ ist <strong>nicht</strong> das Netto vom Lohnzettel. Die Elterngeldstelle zieht vom Brutto ein Zwölftel der Werbungskostenpauschale, die Steuern nach Ihren Lohnsteuermerkmalen und, soweit Sie pflichtversichert sind, feste Sätze für die Sozialversicherung ab: 9 % für Kranken- und Pflegeversicherung, 10 % für die Rente und 2 % für die Arbeitslosenversicherung. <strong>Einmalzahlungen</strong> wie Weihnachts- und Urlaubsgeld oder Boni zählen nicht mit, weil sie lohnsteuerlich „sonstige Bezüge“ sind. Bei Selbstständigen zählt in der Regel der Gewinn des letzten abgeschlossenen Steuerjahres vor der Geburt.</p><p>Basiselterngeld beträgt mindestens ${EG_B.basis.mindestens} und höchstens ${EGT(EG_B.basis.hoechstens)} Euro im Monat (§ 2 BEEG). Den Höchstbetrag erreicht, wer vor der Geburt rund ${EGT(ELTERNGELD_VORGEBURT_DECKEL_2026)} Euro netto oder mehr hatte (1.800 ÷ 0,65). Diese Beträge sind seit der Einführung des Elterngeldes 2007 gleich geblieben.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Elterngeld bei 2.000 € Netto',
        schritte: [
          { label: 'Durchschnittliches Netto der 12 Monate vor der Geburt', formel: '2.000 € / Monat', ergebnis: '2.000 €' },
          { label: 'Ersatzrate ab 1.240 € Netto: Untergrenze 65 %', formel: '2.000 € × 65 %', ergebnis: `${EGT(EG_2000.basis.monatlich)} €` },
          { label: 'Zum Vergleich: 1.000 € Netto', formel: '1.000 € × 67 %', ergebnis: `${EGT(EG(1000).basis.monatlich)} €` },
          { label: 'Unter 1.000 € steigt die Rate: 900 € Netto', formel: '900 € × 72 %', ergebnis: `${EGT(EG(900).basis.monatlich)} €` },
        ],
        fazit: 'Kleine Einkommen werden stärker ersetzt als große: Aus 900 Euro werden 72 %, aus 2.000 Euro 65 %. Ab rund 2.770 Euro Netto bleibt es beim Höchstbetrag. Der genaue Wert hängt von Steuerklasse und Pauschalen ab, die Beispiele sind Orientierungswerte.',
      },
      {
        typ: 'text',
        titel: 'Teilzeit: warum ElterngeldPlus dann oft mehr bringt',
        html: `<p>Wer nach der Geburt weiter verdient, bekommt Elterngeld auf den <strong>Unterschied</strong>: Netto vor der Geburt minus Netto danach, mal Ersatzrate. Vom Netto vorher zählen dabei höchstens ${EGT(ELTERNGELD_VORGEBURT_DECKEL_2026)} Euro (§ 2 Abs. 3 BEEG). Die Ersatzrate selbst richtet sich weiter nach dem Einkommen vor der Geburt. Verdienen Sie danach genauso viel wie vorher, bleibt der Mindestbetrag.</p><p>ElterngeldPlus wird genauso berechnet. Halbiert wird nur die <strong>Obergrenze</strong>: Es darf höchstens halb so hoch sein wie das Basiselterngeld, das Ihnen ohne Einkommen nach der Geburt zustünde (§ 4a Abs. 2 BEEG). Wer nicht arbeitet, stößt immer an diese Grenze und bekommt über die ganze Zeit in beiden Varianten gleich viel. Wer in Teilzeit mindestens die Hälfte seines früheren Nettos verdient (bei bis zu 2.770 Euro vorher), wird davon nicht begrenzt. Dann ist ElterngeldPlus im Monat so hoch wie Basiselterngeld, solange mindestens 300 Euro herauskommen, und läuft doppelt so lange.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Teilzeit: vorher 2.000 €, danach 1.200 € Netto',
        schritte: [
          { label: 'Unterschied zwischen vorher und nachher', formel: '2.000 € − 1.200 €', ergebnis: `${EGT(EG_TEILZEIT.basis.relevantesEinkommen)} €` },
          { label: 'Basiselterngeld im Monat', formel: '800 € × 65 %', ergebnis: `${EGT(EG_TEILZEIT.basis.monatlich)} €` },
          { label: 'Obergrenze für ElterngeldPlus', formel: `${EGT(EG_2000.basis.monatlich)} € ÷ 2`, ergebnis: `${EGT(EG_TEILZEIT.plus.obergrenze)} €` },
          { label: 'ElterngeldPlus im Monat (Obergrenze nicht erreicht)', formel: '800 € × 65 %', ergebnis: `${EGT(EG_TEILZEIT.plus.monatlich)} €` },
          { label: 'Basiselterngeld über 12 Monate', formel: `12 × ${EGT(EG_TEILZEIT.basis.monatlich)} €`, ergebnis: `${EGT(EG_TEILZEIT.basis.gesamtEinElternteil)} €` },
          { label: 'ElterngeldPlus über 24 Monate', formel: `24 × ${EGT(EG_TEILZEIT.plus.monatlich)} €`, ergebnis: `${EGT(EG_TEILZEIT.plus.gesamtEinElternteil)} €` },
        ],
        fazit: `ElterngeldPlus bringt hier doppelt so viel, weil es bei gleichem Monatsbetrag doppelt so lange läuft. Bei nur 500 Euro Netto nach der Geburt greift die Obergrenze: ${EGT(EG_WENIG.plus.monatlich)} Euro ElterngeldPlus gegenüber ${EGT(EG_WENIG.basis.monatlich)} Euro Basiselterngeld im Monat, in der Summe ${EGT(EG_WENIG.plus.gesamtEinElternteil)} gegenüber ${EGT(EG_WENIG.basis.gesamtEinElternteil)} Euro. Beide Fälle rechnet auch das Familienportal des Bundes vor.`,
      },
      {
        typ: 'vergleich',
        titel: 'Basiselterngeld vs. ElterngeldPlus',
        spalteA: 'Basiselterngeld',
        spalteB: 'ElterngeldPlus',
        zeilen: [
          { kriterium: 'Betrag ohne Einkommen nach der Geburt', a: 'voller Satz', b: 'halb so viel' },
          { kriterium: 'Betrag mit Teilzeit', a: 'Ersatzrate vom Unterschied', b: 'genauso, höchstens das halbe Basiselterngeld ohne Teilzeit' },
          { kriterium: 'Mindest- / Höchstbetrag', a: '300 – 1.800 €', b: '150 – 900 €' },
          { kriterium: 'Dauer für einen Elternteil', a: 'bis 12 Monate', b: 'bis 24 Monate' },
          { kriterium: 'Dauer für ein Paar', a: 'bis 14 Monate', b: 'bis 28 Monate' },
          { kriterium: 'Passt am besten', a: 'wenn Sie eine Zeit lang gar nicht arbeiten', b: 'wenn Sie bis 32 Stunden pro Woche arbeiten' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Die drei Varianten im Überblick',
        kopf: ['Variante', 'Monatsbetrag', 'Dauer', 'Bedingung'],
        zeilen: [
          ['Basiselterngeld', '300 – 1.800 €', 'bis 14 Monate (Paar)', 'höchstens 32 Stunden pro Woche'],
          ['ElterngeldPlus', '150 – 900 €', 'bis 28 Monate (Paar)', 'höchstens 32 Stunden pro Woche'],
          ['Partnerschaftsbonus', 'wie ElterngeldPlus', '2 bis 4 Monate zusätzlich je Elternteil', 'beide gleichzeitig 24 bis 32 Stunden pro Woche'],
        ],
        fussnote: 'Die Varianten lassen sich kombinieren. Stand 12/2026, §§ 4–4b BEEG.',
      },
      {
        typ: 'text',
        titel: 'Partnermonate und Partnerschaftsbonus',
        html: `<p>Eltern haben zusammen Anspruch auf zwölf Monate Basiselterngeld. Zwei weitere kommen dazu, die <strong>Partnermonate</strong>, wenn das Einkommen eines Elternteils in mindestens zwei Monaten sinkt. Einer allein kann höchstens zwölf Monate nehmen, und wer Elterngeld bezieht, muss es für mindestens zwei Monate tun. Die vollen 14 Monate bekommen deshalb nur Paare, die sich die Zeit teilen. Alleinerziehende können sie selbst nehmen, wenn ihr Einkommen in zwei Monaten sinkt, ihnen steuerlich der Entlastungsbetrag für Alleinerziehende zusteht und der andere Elternteil nicht mit in der Wohnung lebt (§ 4c BEEG).</p><p>Basiselterngeld gibt es längstens bis zum 14. Lebensmonat, ElterngeldPlus bis zum 32., ab dem 15. aber nur ohne Unterbrechung. <strong>Kommt das Kind zu früh, gibt es mehr Zeit:</strong> Bei einer Geburt mindestens sechs Wochen vor dem Termin sind es 13 statt zwölf Monate Basiselterngeld, bei acht Wochen 14, bei zwölf Wochen 15 und bei 16 Wochen 16, dazu jeweils die Partnermonate.</p><p>Bei Geburten ab dem 1. April 2024 können beide Eltern <strong>Basiselterngeld nur einen Monat lang gleichzeitig</strong> beziehen, und nur in den ersten zwölf Lebensmonaten. Das gilt nicht bei Mehrlingen, bei Kindern, die mindestens sechs Wochen zu früh kamen, und wenn das Kind oder ein Geschwisterkind eine Behinderung hat. ElterngeldPlus dürfen beide gleichzeitig bekommen.</p><p>Arbeiten beide Eltern gleichzeitig 24 bis 32 Wochenstunden, bekommt jeder zusätzliche ElterngeldPlus-Monate, den <strong>Partnerschaftsbonus</strong>: mindestens zwei, höchstens vier, direkt nacheinander. Passt die Arbeitszeit in einem Monat nicht, entfällt der Bonus für diesen Monat. Die übrigen bleiben erhalten, solange mindestens zwei Monate passen. Alleinerziehende können ihn allein nutzen (§§ 4b und 4c BEEG).</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kombination ohne Teilzeit: 10 Monate Basis, 4 Monate Plus',
        schritte: [
          { label: 'Basiselterngeld für 10 Monate', formel: `10 × ${EGT(EG_2000.basis.monatlich)} €`, ergebnis: `${EGT(10 * EG_2000.basis.monatlich)} €` },
          { label: 'Statt 2 Basismonaten: 4 Monate ElterngeldPlus', formel: `4 × ${EGT(EG_2000.plus.monatlich)} €`, ergebnis: `${EGT(4 * EG_2000.plus.monatlich)} €` },
          { label: 'Zusammen', formel: `${EGT(10 * EG_2000.basis.monatlich)} € + ${EGT(4 * EG_2000.plus.monatlich)} €`, ergebnis: `${EGT(10 * EG_2000.basis.monatlich + 4 * EG_2000.plus.monatlich)} €` },
          { label: 'Bezugsdauer insgesamt', formel: '10 + 4 Monate', ergebnis: '14 Monate' },
        ],
        fazit: `Ein Monat Basiselterngeld lässt sich in zwei Monate ElterngeldPlus tauschen. Ohne Einkommen nach der Geburt halbiert sich dabei der Monatsbetrag (${EGT(EG_2000.plus.monatlich)} statt ${EGT(EG_2000.basis.monatlich)} Euro), die Summe bleibt dieselbe wie bei zwölf Monaten Basiselterngeld. Es liegt deshalb nahe, die Basismonate direkt nach der Geburt zu nehmen und die Plus-Monate in die Zeit zu legen, in der ein Elternteil wieder in Teilzeit arbeitet. Dort bringt der Tausch oft auch in der Summe mehr.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Mütter: Die ersten Monate zählen schon mit',
        text: 'Jeder Lebensmonat, in den auch nur ein Tag Mutterschaftsgeld fällt, gilt als Monat mit Basiselterngeld der Mutter (§ 4 Abs. 4 BEEG). Dasselbe gilt für den Zuschuss des Arbeitgebers, die Bezüge von Beamtinnen und das Krankentagegeld privat Versicherter im Mutterschutz. Bei acht Wochen Mutterschutz sind das zwei Lebensmonate, bei zwölf Wochen drei. Kommt das Kind vor dem Termin, hängen die fehlenden Tage hinten am Mutterschutz. Schon wenige Tage genügen dann, und ein weiterer Monat ist verbraucht. Für die Tage nach dem Mutterschutz gibt es noch im selben Lebensmonat anteilig Elterngeld. Schalten Sie im Rechner „Mutterschaftsgeld nach der Geburt“ ein und tragen Sie das Geburtsdatum ein. Die einmalig höchstens 210 Euro vom Bundesamt für Soziale Sicherung werden nicht angerechnet.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mutterschutz: am Termin geboren oder fünf Tage früher',
        schritte: [
          { label: 'Termin und Geburt am 20.05.2026: Mutterschutz endet', formel: '8 Wochen nach der Geburt', ergebnis: `${TAG(EG_AM_TERMIN.resttage!.mutterschutzEnde)}2026` },
          { label: `Rest des zweiten Lebensmonats bis ${TAG(EG_AM_TERMIN.resttage!.lebensmonatEnde)}`, formel: `${EGT(EG_AM_TERMIN.monatlich)} € × ${EG_AM_TERMIN.resttage!.tage} ÷ ${EG_AM_TERMIN.resttage!.tageImLebensmonat} Tage`, ergebnis: `${EGT(EG_AM_TERMIN.resttage!.betrag)} €` },
          { label: 'Auszahlung an die Mutter', formel: `${EG_AM_TERMIN.monateElternteil} × ${EGT(EG_AM_TERMIN.monatlich)} € + ${EGT(EG_AM_TERMIN.resttage!.betrag)} €`, ergebnis: `${EGT(EG_AM_TERMIN.gesamtEinElternteil)} €` },
          { label: 'Geburt schon am 15.05.2026: Mutterschutz endet', formel: '8 Wochen + 5 Tage nach der Geburt', ergebnis: `${TAG(EG_FRUEHER.resttage!.mutterschutzEnde)}2026` },
          { label: `Ein Tag liegt im dritten Lebensmonat, Rest bis ${TAG(EG_FRUEHER.resttage!.lebensmonatEnde)}`, formel: `${EGT(EG_FRUEHER.monatlich)} € × ${EG_FRUEHER.resttage!.tage} ÷ ${EG_FRUEHER.resttage!.tageImLebensmonat} Tage`, ergebnis: `${EGT(EG_FRUEHER.resttage!.betrag)} €` },
          { label: 'Auszahlung an die Mutter', formel: `${EG_FRUEHER.monateElternteil} × ${EGT(EG_FRUEHER.monatlich)} € + ${EGT(EG_FRUEHER.resttage!.betrag)} €`, ergebnis: `${EGT(EG_FRUEHER.gesamtEinElternteil)} €` },
        ],
        fazit: `Beispiel mit 2.500 Euro Netto vor der Geburt. Die Summe ändert sich kaum, die Planung schon: Im zweiten Fall sind ${EG_FRUEHER.mutterschaftsMonate} statt ${EG_AM_TERMIN.mutterschaftsMonate} Lebensmonate der Mutter verbraucht. Der andere Elternteil kann in dieser Zeit in der Regel nur einen Monat lang Basiselterngeld nehmen, ElterngeldPlus auch länger.`,
      },
      {
        typ: 'text',
        titel: 'Zuschläge: Geschwisterbonus und Mehrlinge',
        html: `<p>Lebt noch ein Kind unter drei Jahren im Haushalt, sind es zwei unter sechs oder ist eines mit Behinderung jünger als 14 Jahre, steigt das Elterngeld um 10 %. Mindestens sind es ${EG_B.basis.geschwisterMindestens} Euro, beim ElterngeldPlus ${EGT(EG_B.plus.geschwisterMindestens)} Euro. Dieser <strong>Geschwisterbonus</strong> endet mit dem Monat, in dem das Geschwisterkind zu alt wird (§ 2a BEEG).</p><p>Bei <strong>Mehrlingen</strong> kommen für das zweite und jedes weitere Kind ${EG_B.basis.jeWeiteresKind} Euro im Monat dazu, beim ElterngeldPlus ${EG_B.plus.jeWeiteresKind} Euro. Bei Zwillingen sind das 300 Euro, bei Drillingen 600 Euro. Der Anspruch auf Elterngeld selbst besteht nur einmal, nicht für jedes Kind. Beide Zuschläge gibt es auch zum Mindestbetrag und zusätzlich zum Höchstbetrag, und sie lassen sich kombinieren.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Elterngeld-Antrag',
        punkte: [
          'Geburtsurkunde mit dem Verwendungszweck Elterngeld beim Standesamt besorgen. Vor der Geburt lässt sich der Antrag nicht stellen.',
          'Gehaltsabrechnungen der zwölf Monate vor der Geburt zusammenstellen, bei Selbstständigen den Steuerbescheid.',
          'Mit Teilzeit im Rechner beide Varianten vergleichen und danach entscheiden, wer wann welche Monate nimmt.',
          'Antrag bei der zuständigen Elterngeldstelle in den ersten drei Lebensmonaten stellen, in vielen Bundesländern geht das online. Rückwirkend gibt es Elterngeld höchstens für die letzten drei Lebensmonate.',
          'Bescheinigung der Krankenkasse über das Mutterschaftsgeld und die des Arbeitgebers über den Zuschuss beilegen.',
          'Einkommensgrenze von 175.000 € prüfen: Es zählt das zu versteuernde Einkommen aus dem Kalenderjahr vor der Geburt.',
          'Teilzeit rechtzeitig mit dem Arbeitgeber abstimmen. Das Einkommen danach bestimmt die Höhe des Elterngeldes mit.',
          'Ändert sich die Planung später: Die Aufteilung der Monate lässt sich bis zum Ende des Bezugs ändern, für schon ausgezahlte Monate in der Regel nicht mehr.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Einkommensgrenze 2026: 175.000 €',
        text: `Für Kinder, die ab dem 1. April 2025 geboren sind, gibt es kein Elterngeld, wenn das zu versteuernde Jahreseinkommen über ${EGT(ELTERNGELD_EINKOMMENSGRENZE_2026)} Euro liegt (§ 1 Abs. 8 BEEG). Die Grenze ist für Paare und Alleinerziehende gleich, bei Paaren zählt die Summe beider. Entscheidend ist der Geburtstag, nicht der Monat der Auszahlung: Für Geburten vom 1. April 2024 bis 31. März 2025 liegt die Grenze bei ${EGT(ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024)} Euro. Maßgeblich ist der Steuerbescheid für das Kalenderjahr vor der Geburt.`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Wie genau das Ergebnis ist',
        text: 'Der Rechner nimmt das Netto, das Sie eingeben. Die Elterngeldstelle rechnet mit eigenen Pauschalen und ohne Einmalzahlungen, deshalb kann der Bescheid abweichen. Das Ergebnis ist eine Orientierung für die Höhe und die Wahl der Variante, verbindlich ist der Bescheid der Elterngeldstelle.',
      },
    ],
    faq: [
      {
        frage: 'Wer hat 2026 keinen Elterngeldanspruch mehr?',
        antwort: `Wer mehr als ${EGT(ELTERNGELD_EINKOMMENSGRENZE_2026)} Euro zu versteuerndes Jahreseinkommen hat, bei Paaren zusammengerechnet. Das gilt für alle Kinder, die ab dem 1. April 2025 geboren sind. Für Geburten vom 1. April 2024 bis 31. März 2025 liegt die Grenze bei ${EGT(ELTERNGELD_EINKOMMENSGRENZE_GEBURT_2024)} Euro, auch für Alleinerziehende. Davor waren es 300.000 Euro für Paare und 250.000 Euro für Alleinerziehende. Keinen Anspruch hat außerdem, wer mehr als 32 Stunden pro Woche arbeitet oder nicht mit dem Kind in einem Haushalt lebt.`,
      },
      {
        frage: 'Wie lange bekommt man Elterngeld?',
        antwort: 'Ein Elternteil allein bekommt höchstens zwölf Monate Basiselterngeld, Paare mit den beiden Partnermonaten zusammen 14. Jeder Monat lässt sich in zwei Monate ElterngeldPlus tauschen, das sind dann höchstens 24 beziehungsweise 28 Monate. Arbeiten beide Eltern gleichzeitig 24 bis 32 Stunden pro Woche, kommen je Elternteil zwei bis vier Bonusmonate dazu. Bei Müttern zählt jeder Lebensmonat schon mit, in den ein Tag Mutterschaftsgeld fällt, meist sind das die ersten zwei oder drei.',
      },
      {
        frage: 'Wie hoch ist das Mindestelterngeld?',
        antwort: `Mindestens ${EG_B.basis.mindestens} Euro im Monat als Basiselterngeld und ${EG_B.plus.mindestens} Euro als ElterngeldPlus. Den Mindestbetrag bekommen auch Eltern, die vor der Geburt nichts verdient haben, zum Beispiel Studierende, und Eltern, die nach der Geburt genauso viel verdienen wie vorher.`,
      },
      {
        frage: 'Kann man Elterngeld und Teilzeit kombinieren?',
        antwort: `Ja, bis zu 32 Stunden pro Woche im Monatsdurchschnitt. Das Elterngeld wird dann aus dem Unterschied zwischen dem Netto vor und nach der Geburt berechnet. Bei 2.000 Euro vorher und 1.200 Euro danach sind das ${EGT(EG_TEILZEIT.basis.monatlich)} Euro im Monat. ElterngeldPlus ist hier genauso hoch wie Basiselterngeld, läuft aber doppelt so lange: zusammen ${EGT(EG_TEILZEIT.plus.gesamtEinElternteil)} statt ${EGT(EG_TEILZEIT.basis.gesamtEinElternteil)} Euro.`,
      },
      {
        frage: 'Wann muss ich Elterngeld beantragen?',
        antwort: 'Erst nach der Geburt, dann aber möglichst in den ersten drei Lebensmonaten. Rückwirkend wird Elterngeld höchstens für die letzten drei Lebensmonate vor dem Lebensmonat gezahlt, in dem der Antrag eingeht. Zuständig ist die Elterngeldstelle an Ihrem Wohnort, in vielen Bundesländern geht der Antrag online.',
      },
      {
        frage: 'Wird Elterngeld auf Grundsicherungsgeld (Bürgergeld) angerechnet?',
        antwort: 'Ja. Auf Grundsicherungsgeld (bis 30.06.2026 Bürgergeld), Sozialhilfe und Kinderzuschlag wird Elterngeld als Einkommen angerechnet. Wer vor der Geburt gearbeitet hat, behält davon bis zu 300 Euro im Monat, beim ElterngeldPlus bis zu 150 Euro (§ 10 Abs. 5 BEEG).',
      },
      {
        frage: 'Wie wirkt sich Elterngeld auf die Steuererklärung aus?',
        antwort: 'Elterngeld ist steuerfrei, erhöht aber den Steuersatz auf Ihr übriges Einkommen (Progressionsvorbehalt). Das kann zu einer Nachzahlung führen. Sie tragen es im Hauptvordruck (ESt 1 A) bei den Einkommensersatzleistungen ein, nicht in der Anlage N. Bei mehr als 410 Euro Elterngeld im Jahr müssen Arbeitnehmer eine Steuererklärung abgeben (§ 46 Abs. 2 Nr. 1 EStG).',
      },
      {
        frage: 'Was ändert sich beim Elterngeld ab November 2027?',
        antwort: 'Das ist noch nicht beschlossen. Die Bundesregierung plant neue Regeln für Kinder, die ab dem 1. November 2027 geboren werden: 330 bis 1.900 Euro im Monat, 80 % Ersatz in den ersten vier Monaten jedes Elternteils und 50 % in den übrigen, vier fest reservierte Monate je Elternteil und keinen Partnerschaftsbonus mehr. Der Bundesrat hat am 18. Dezember 2026 Änderungen verlangt, der Bundestag hat noch nicht abgestimmt. Für Kinder, die vorher geboren sind, bleibt es nach dem Entwurf beim heutigen Recht, mit dem auch dieser Rechner rechnet.',
      },
    ],
  },
  {
    slug: 'arbeitslosengeld-rechner',
    letzteAktualisierung: '2026-12-28',
    quellen: [
      { titel: '§ 149 SGB III: Höhe des Arbeitslosengeldes (60/67 %)', url: 'https://www.gesetze-im-internet.de/sgb_3/__149.html' },
      { titel: '§ 142 SGB III: Anwartschaftszeit', url: 'https://www.gesetze-im-internet.de/sgb_3/__142.html' },
      { titel: '§ 147 SGB III: Dauer des Anspruchs (Bezugsdauer-Staffel)', url: 'https://www.gesetze-im-internet.de/sgb_3/__147.html' },
      // W187: vorher „pauschalierter Sozialabzug 21 %“; § 151 (Tages-Bemessungsentgelt) ergänzt
      { titel: '§ 151 SGB III: Bemessungsentgelt (Tagesdurchschnitt im Bemessungszeitraum)', url: 'https://www.gesetze-im-internet.de/sgb_3/__151.html' },
      { titel: '§ 153 SGB III: Leistungsentgelt (Sozialversicherungspauschale 20 %, Lohnsteuer, Soli)', url: 'https://www.gesetze-im-internet.de/sgb_3/__153.html' },
      // 28.12.2026: Pflichten, Sperrzeit, Nebenverdienst und Ruhen im Wortlaut geprüft, Quellen ergänzt
      { titel: '§ 38 SGB III: Rechte und Pflichten der Arbeitsuchenden', url: 'https://www.gesetze-im-internet.de/sgb_3/__38.html', hinweis: 'Meldung drei Monate vor dem Ende, sonst innerhalb von drei Tagen' },
      { titel: '§ 141 SGB III: Arbeitslosmeldung', url: 'https://www.gesetze-im-internet.de/sgb_3/__141.html', hinweis: 'Elektronisch oder persönlich' },
      { titel: '§ 159 SGB III: Ruhen bei Sperrzeit', url: 'https://www.gesetze-im-internet.de/sgb_3/__159.html', hinweis: 'Dauer der Sperrzeiten' },
      { titel: '§ 148 SGB III: Minderung der Anspruchsdauer', url: 'https://www.gesetze-im-internet.de/sgb_3/__148.html' },
      { titel: '§ 155 SGB III: Anrechnung von Nebeneinkommen', url: 'https://www.gesetze-im-internet.de/sgb_3/__155.html' },
      { titel: '§ 158 SGB III: Ruhen bei Entlassungsentschädigung', url: 'https://www.gesetze-im-internet.de/sgb_3/__158.html' },
    ],
    titel: 'Arbeitslosengeld-Rechner',
    beschreibung: 'Arbeitslosengeld I berechnen: Höhe, Dauer und Auszahlungsbetrag basierend auf dem letzten Gehalt.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Arbeitslosengeld-Rechner 2026 — Höhe & Dauer',
    metaDescription: 'Arbeitslosengeld berechnen: ALG-I-Höhe, Bezugsdauer und Auszahlung ✓ 60 %/67 % ✓ Steuerklasse ✓ KI-Erklärung.',
    keywords: ['arbeitslosengeld rechner', 'alg 1 rechner', 'alg i 2026', 'arbeitslosengeld berechnen', 'bezugsdauer alg', 'leistungsentgelt', 'sperrzeit'],
    icon: '💶',
    // W187: vorher „ca. 1.412 € … rund 16.945 €“ (Lib mit SV-Pauschale 21 % und Monat ÷ 30)
    beispiel: '3.500 € Brutto, Steuerklasse I, ohne Kind, 24 Monate Beschäftigung (Alter 40): ca. 1.417 € ALG I/Monat für 12 Monate = rund 17.000 € Gesamtanspruch.',
    // contentBloecke (W19): eigenständiges „Voraussetzungs- & Staffelungs-Leitformat" —
    // dominant tabelle (Bezugsdauer-Staffel § 147) + beispielrechnung + checkliste. Werte
    // gespiegelt aus lib/berechnungen/arbeitslosengeld.ts: Satz 60 %/67 % (§ 149),
    // SV-Pauschale 20 % (§ 153 Abs. 1 S. 2 Nr. 1), Bemessungsdeckel BBG_RV 8.450 €/Monat
    // (2026), Staffel 12→6/16→8/20→10/24→12, ab 50/30→15, ab 55/36→18, ab 58/48→24.
    // W187: vorher Monatsbasis mit 21 % (2.072 € / 1.243,20 € / 1.388,24 €). Jetzt Tagesbasis
    // aus berechneArbeitslosengeld(3000 €, Kl. I): 36.000 ÷ 365 = 98,63 €, SV 19,73 €, LSt 9,63 €,
    // Leistungsentgelt 69,27 €/Tag, 60 % = 41,56 € → 1.246,80 €, 67 % = 46,41 € → 1.392,30 €;
    // Höchstbetrag BBG Kl. III mit Kind 3.621,30 €. § 155-Nebenverdienst (165 €) ist Konfig-Info
    // (Lib modelliert keine Anrechnung — L-35). Rechtsstand: SGB III, Stand 06/2026.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ALG I ist — und der Unterschied zum Grundsicherungsgeld',
        html: `<p>Das <strong>Arbeitslosengeld I (ALG I)</strong> ist eine echte Versicherungsleistung. Wer sozialversicherungspflichtig beschäftigt ist, zahlt über die Arbeitslosenversicherung Beiträge ein und erwirbt damit einen Anspruch — geregelt im Dritten Sozialgesetzbuch (SGB III) und ausgezahlt von der Agentur für Arbeit. Die Höhe richtet sich nach dem früheren Verdienst, nicht nach Bedürftigkeit. Es ist also kein Almosen, sondern eine vorher erworbene Gegenleistung für gezahlte Beiträge.</p><p>Genau das unterscheidet ALG I vom <strong>Grundsicherungsgeld</strong> (SGB II): Das Grundsicherungsgeld ist eine bedarfsorientierte Grundsicherung. Sie wird erst nach einer Vermögensprüfung und unter Anrechnung des Partnereinkommens gezahlt und bemisst sich nach Regelsatz, Miete und Nebenkosten — unabhängig vom letzten Gehalt. ALG I dagegen ist <strong>einkommensabhängig</strong>: Wer mehr verdient hat, bekommt mehr. Erst wenn der ALG-I-Anspruch aufgebraucht ist und keine neue Anwartschaft aufgebaut wurde, folgt das Grundsicherungsgeld.</p><p>Steuerlich ist ALG I <strong>steuerfrei</strong>, unterliegt aber dem <strong>Progressionsvorbehalt</strong>: Es erhöht den Steuersatz auf das übrige Einkommen im selben Kalenderjahr. Wer im Bezugsjahr noch Gehalt bezogen hat oder mit dem Partner zusammen veranlagt wird, sollte deshalb mit einer möglichen Steuernachzahlung rechnen und das bezogene ALG in der Steuererklärung angeben.</p><p>Finanziert wird die Leistung aus dem Beitrag zur Arbeitslosenversicherung, den Arbeitgeber und Arbeitnehmer je zur Hälfte tragen. Schon deshalb ist ALG I keine Sozialhilfe: Es ist ein Anspruch, den man sich über Jahre der Beschäftigung erarbeitet hat. Während des Bezugs bleibt man kranken-, pflege- und rentenversichert — die Agentur für Arbeit übernimmt die Beiträge, sodass keine Lücke in der Sozialversicherung entsteht.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Bezugsdauer nach Versicherungszeit und Alter',
        kopf: ['Versicherungsmonate (in 5 Jahren)', 'Alter', 'Anspruch auf ALG I'],
        zeilen: [
          ['12 Monate', 'jedes Alter', '6 Monate'],
          ['16 Monate', 'jedes Alter', '8 Monate'],
          ['20 Monate', 'jedes Alter', '10 Monate'],
          ['24 Monate', 'unter 50 (Maximum)', '12 Monate'],
          ['30 Monate', 'ab 50 Jahre', '15 Monate'],
          ['36 Monate', 'ab 55 Jahre', '18 Monate'],
          ['48 Monate', 'ab 58 Jahre', '24 Monate'],
        ],
        fussnote: 'Höhere Stufen gelten nur, wenn Versicherungszeit UND Alter erreicht sind. Unter 12 Versicherungsmonaten besteht kein Anspruch. § 147 Abs. 2 SGB III, Stand 06/2026.',
      },
      {
        typ: 'diagramm',
        variante: 'balken',
        titel: 'Bezugsdauer-Staffel im Überblick',
        daten: [
          { label: '12 Mon. versichert', wert: 6, einheit: 'Mon.' },
          { label: '16 Mon. versichert', wert: 8, einheit: 'Mon.' },
          { label: '20 Mon. versichert', wert: 10, einheit: 'Mon.' },
          { label: '24 Mon. versichert', wert: 12, einheit: 'Mon.' },
          { label: '30 Mon. (ab 50)', wert: 15, einheit: 'Mon.' },
          { label: '36 Mon. (ab 55)', wert: 18, einheit: 'Mon.' },
          { label: '48 Mon. (ab 58)', wert: 24, einheit: 'Mon.' },
        ],
        fussnote: 'Anspruchsdauer in Monaten je Stufe, von 6 bis 24 Monaten. Dieselben Werte wie in der Tabelle oben. § 147 Abs. 2 SGB III.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'ALG I bei 3.000 € brutto (ohne Kind)',
        // W187: vorher Monatsbasis mit SV-Pauschale 21 % (3.000 − 630 − 298 = 2.072 € → 1.243,20 €)
        schritte: [
          { label: 'Bemessungsentgelt pro Tag (Jahresentgelt ÷ 365, max. BBG 8.450 €/Monat)', formel: '12 × 3.000 € ÷ 365', ergebnis: '98,63 €' },
          { label: 'minus SV-Pauschale 20 % (§ 153 SGB III)', formel: '98,63 € − 19,73 €', ergebnis: '78,90 €' },
          { label: 'minus Lohnsteuer Steuerklasse I pro Tag (Soli 0 €)', formel: '78,90 € − 9,63 €', ergebnis: '69,27 €' },
          { label: 'Leistungssatz 60 % ohne Kind (§ 149 SGB III)', formel: '69,27 € × 60 %', ergebnis: '41,56 € pro Tag' },
          { label: 'ALG für einen vollen Monat (§ 154 SGB III)', formel: '41,56 € × 30', ergebnis: '1.246,80 €' },
        ],
        fazit: 'Aus 3.000 € brutto werden rund 1.247 € ALG I im Monat. Gerechnet wird pro Kalendertag: Der Tagessatz (41,56 €) wird für jeden vollen Monat mit 30 multipliziert, unabhängig von der echten Monatslänge. Mit mindestens einem Kind steigt der Satz auf 67 % (siehe Beispiel mit Kind weiter unten). Das Leistungsentgelt von 69,27 € pro Tag (2.078,10 € für 30 Tage) ist ein pauschaliertes Netto und weicht vom tatsächlichen Lohn-Netto ab.',
      },
      {
        typ: 'text',
        titel: 'Wer Anspruch hat: die Anwartschaftszeit',
        html: `<p>Der Anspruch auf ALG I setzt eine erfüllte <strong>Anwartschaftszeit</strong> voraus (§ 142 SGB III): mindestens <strong>zwölf Monate</strong> versicherungspflichtige Beschäftigung innerhalb der letzten <strong>30 Monate</strong> vor der Arbeitslosmeldung. Dieser Zeitraum heißt Rahmenfrist. Die zwölf Monate müssen nicht am Stück liegen — auch mehrere kürzere Beschäftigungen werden zusammengezählt, solange sie in die Rahmenfrist fallen.</p><p>Für Menschen mit überwiegend kurzen Befristungen gibt es eine <strong>verkürzte Anwartschaft</strong>: Unter bestimmten Voraussetzungen genügen schon sechs Monate. Neben der Anwartschaft müssen weitere Bedingungen erfüllt sein: Man muss <strong>arbeitslos gemeldet</strong> und der Arbeitsvermittlung verfügbar sein, aktiv eine Beschäftigung suchen und darf nur <strong>weniger als 15 Wochenstunden</strong> arbeiten — wer mehr arbeitet, gilt nicht mehr als arbeitslos.</p><p>Wichtig ist die rechtzeitige Meldung: Man muss sich <strong>spätestens drei Monate vor dem Ende</strong> des Arbeitsverhältnisses arbeitsuchend melden (§ 38 SGB III). Bleiben weniger als drei Monate, haben Sie dafür drei Tage, nachdem Sie vom Ende erfahren haben. Versäumt man das, ruht das ALG eine Woche lang. Davon zu unterscheiden ist die Arbeitslosmeldung: online im Fachportal der Bundesagentur oder persönlich in der Agentur (§ 141 SGB III), spätestens am ersten Tag der Arbeitslosigkeit. Das ALG wird frühestens ab dem Tag dieser Meldung gezahlt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wie die Höhe genau berechnet wird',
        html: `<p>Die Berechnung läuft in vier Schritten ab. Erstens das <strong>Bemessungsentgelt</strong>: Das ist das beitragspflichtige Bruttoentgelt der letzten zwölf Monate, umgerechnet auf den Kalendertag (Jahresentgelt ÷ 365, § 151 SGB III) und gedeckelt auf die Beitragsbemessungsgrenze der Rentenversicherung — 2026 einheitlich <strong>8.450 Euro im Monat</strong> (seit 2025 ohne West/Ost-Trennung). Verdienst oberhalb dieser Grenze erhöht das ALG nicht.</p><p>Zweitens werden vom täglichen Bemessungsentgelt pauschale Abzüge vorgenommen, um das <strong>Leistungsentgelt</strong> (das pauschalierte Netto) zu ermitteln: eine <strong>Sozialversicherungspauschale von 20 %</strong> (§ 153 SGB III), die Lohnsteuer nach der individuellen Steuerklasse und der Solidaritätszuschlag. Kirchensteuer wird nicht abgezogen. Drittens wird dieses Leistungsentgelt mit dem Leistungssatz multipliziert — <strong>60 %</strong> ohne Kind, <strong>67 %</strong> mit Kind. Viertens ergibt der Tagessatz mal 30 den Monatsbetrag.</p><p>Weil die Abzüge pauschaliert sind, weicht das ALG-Netto vom echten Lohn-Netto ab — mal nach oben, mal nach unten. Ein wichtiger Stolperstein ist die <strong>Steuerklasse</strong>: Maßgeblich ist zunächst die Klasse, die am <strong>1. Januar des Anspruchsjahres</strong> eingetragen war. Ändert sie sich später, zählt die neue Klasse ab dem Tag der Änderung. Wechseln Ehepaare die Klassen (etwa von IV/IV auf III/V), gilt das nur, wenn die neuen Klassen zum Verhältnis der beiden Löhne passen oder das ALG dadurch sinkt (§ 153 Abs. 2 und 3 SGB III).</p><p>Durch den BBG-Deckel gibt es auch eine Obergrenze beim ALG: Selbst Spitzenverdiener erreichen 2026 nur rund <strong>3.620 Euro im Monat</strong>, und das nur bei der günstigsten Kombination aus voller Beitragsbemessungsgrenze, Steuerklasse III und dem 67-%-Satz mit Kind. Wer mit einem höheren Betrag rechnet, überschätzt das ALG: Mehr ist rechnerisch nicht möglich. Umgekehrt sorgt die Pauschalierung dafür, dass die Höhe leicht abschätzbar bleibt — sie hängt nur von Bruttoverdienst, Steuerklasse und Kinder-Status ab, nicht von individuellen Freibeträgen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Kind: 67 % statt 60 %',
        // W187: vorher 2.072 € × 67 % = 1.388,24 €, Differenz 145,04 €, „rund 1.740 Euro“
        schritte: [
          { label: 'Leistungsentgelt wie im Beispiel oben', formel: '69,27 € / Tag', ergebnis: '69,27 €' },
          { label: 'Leistungssatz 67 % mit mindestens einem Kind', formel: '69,27 € × 67 % = 46,41 € × 30', ergebnis: '1.392,30 €' },
          { label: 'Differenz zum 60-%-Satz (ohne Kind)', formel: '1.392,30 € − 1.246,80 €', ergebnis: '145,50 €' },
        ],
        fazit: 'Der höhere Satz von 67 % gilt, sobald für mindestens ein Kind ein Kindergeld- oder Kinderfreibetrag-Anspruch besteht — das eigene Kind oder das des Partners genügt. Über 12 Bezugsmonate macht der Kinder-Bonus hier rund 1.750 Euro mehr aus.',
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Sperrzeit bei Eigenkündigung',
        text: 'Eigenkündigung oder Aufhebungsvertrag ohne wichtigen Grund lösen in der Regel eine Sperrzeit von 12 Wochen aus (§ 159 SGB III): In dieser Zeit wird kein ALG gezahlt, und die Bezugsdauer verkürzt sich um mindestens ein Viertel (§ 148 SGB III). Ein wichtiger Grund (z. B. Mobbing, gesundheitliche Gründe, drohende betriebsbedingte Kündigung) kann die Sperrzeit abwenden, muss aber nachgewiesen werden. Vor jeder selbst veranlassten Beendigung des Arbeitsverhältnisses sollten Sie deshalb die Agentur für Arbeit oder eine Beratungsstelle einschalten.',
      },
      {
        typ: 'text',
        titel: 'Sperrzeit vermeiden',
        html: `<p>Die teuerste Falle beim ALG I ist die <strong>Sperrzeit</strong> (§ 159 SGB III). Wer das Arbeitsverhältnis selbst löst — durch Eigenkündigung oder einen Aufhebungsvertrag — ohne einen wichtigen Grund, bekommt in der Regel eine Sperrzeit von <strong>12 Wochen</strong>. In dieser Zeit wird kein ALG gezahlt, und die Anspruchsdauer verkürzt sich um die zwölf Wochen, mindestens aber um <strong>ein Viertel</strong> (§ 148 SGB III). Bei einem Anspruch von zwölf Monaten sind das drei Monate weniger Leistung, bei 24 Monaten sechs.</p><p>Ein <strong>wichtiger Grund</strong> kann die Sperrzeit abwenden: etwa nachgewiesenes Mobbing, gesundheitliche Gründe, eine drohende betriebsbedingte Kündigung (der man durch einen Aufhebungsvertrag mit Abfindung nur zuvorkommt) oder ein Umzug zum Ehepartner. Diese Gründe muss man belegen können. Andere Verstöße kosten weniger: Wer sich zu spät arbeitsuchend meldet oder einen Termin bei der Agentur versäumt, bekommt eine Woche lang kein ALG, bei zu wenigen Bewerbungen sind es zwei Wochen, bei einer abgelehnten Stelle beim ersten Mal drei.</p><p>Der praktische Rat: Vor jeder Eigenkündigung und vor der Unterschrift unter einen Aufhebungsvertrag die Agentur für Arbeit oder eine Beratungsstelle einschalten. Wer über einen Aufhebungsvertrag verhandelt, sollte zusätzlich den Abfindungsrechner und den Kündigungsfrist-Rechner nutzen, um die finanziellen Folgen vorab zu kennen. Zu beachten ist außerdem das <strong>Ruhen des Anspruchs</strong> (§ 158 SGB III): Wird im Aufhebungsvertrag die ordentliche Kündigungsfrist verkürzt und eine Abfindung gezahlt, ruht das ALG längstens bis zu dem Tag, an dem das Arbeitsverhältnis bei Einhaltung der Frist geendet hätte, höchstens ein Jahr. Je kleiner die Abfindung, desto früher kann das Ruhen enden. Sperrzeit und Ruhen sind zwei verschiedene Mechanismen, die im ungünstigsten Fall zusammentreffen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Nach der Kündigung: was sofort zu tun ist',
        punkte: [
          'Spätestens drei Monate vor dem Ende arbeitsuchend melden. Bleibt weniger Zeit: innerhalb von drei Tagen, nachdem Sie vom Ende erfahren haben. Sonst ruht das ALG eine Woche.',
          'Spätestens am ersten Tag der Arbeitslosigkeit arbeitslos melden, online oder persönlich. ALG fließt erst ab dem Tag der Meldung.',
          'Unterlagen zusammenstellen: Arbeitsbescheinigung des Arbeitgebers, Sozialversicherungsnachweise, Personalausweis, Steuer-ID.',
          'Anwartschaftszeit prüfen: mindestens 12 Versicherungsmonate in den letzten 30 Monaten.',
          'Steuerklasse prüfen: Es zählt die vom 1. Januar, spätere Änderungen nur ab dem Tag der Änderung.',
          'Krankenversicherung klären: Während des ALG-Bezugs ist man in der Regel pflichtversichert; die Agentur übernimmt die Beiträge.',
          'Vor einer Eigenkündigung oder einem Aufhebungsvertrag Beratung einholen, um eine Sperrzeit zu vermeiden.',
        ],
      },
      {
        typ: 'text',
        titel: 'Nebenverdienst während ALG I',
        html: `<p>Ein begrenzter Zuverdienst ist während des ALG-I-Bezugs erlaubt, aber an klare Regeln gebunden (§ 155 SGB III). Anrechnungsfrei bleibt ein Nebenverdienst von bis zu <strong>165 Euro im Monat</strong>, gerechnet nach Abzug von Steuern, Sozialabgaben und Werbungskosten. Jeder Euro darüber wird <strong>eins zu eins</strong> vom ALG abgezogen — der Zuverdienst lohnt sich oberhalb der Freigrenze also finanziell kaum.</p><p>Entscheidend ist außerdem der zeitliche Umfang: Die Nebenbeschäftigung darf <strong>weniger als 15 Wochenstunden</strong> betragen. Wer 15 Stunden oder mehr arbeitet, gilt nicht mehr als arbeitslos — dann entfällt der ALG-Anspruch vollständig, nicht nur der überschießende Betrag. Jede Nebentätigkeit muss vorab der Agentur für Arbeit gemeldet werden; wer das versäumt, riskiert eine Rückforderung und unter Umständen einen Bußgeldbescheid.</p><p>Ein Sonderfall ist die <strong>kurzzeitige Beschäftigung</strong> während des Bezugs: Wer einen befristeten Aushilfsjob unter 15 Wochenstunden annimmt, behält den ALG-Anspruch und meldet nur die Stunden und den Verdienst. Hatten Sie den Nebenjob schon vorher, kann mehr frei bleiben: Wer ihn in den letzten 18 Monaten vor dem Anspruch mindestens zwölf Monate lang neben der Hauptstelle ausgeübt hat, darf so viel behalten, wie er in den letzten zwölf Monaten damit im Durchschnitt verdient hat (§ 155 Abs. 2 SGB III). In Zweifelsfällen lohnt sich vorab ein Anruf bei der Agentur, bevor man eine Nebentätigkeit aufnimmt.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'ALG I ist kein Lohn-Netto',
        text: 'Das ALG wird aus einem pauschalierten Netto (Leistungsentgelt) berechnet, nicht aus Ihrem tatsächlichen Auszahlungsbetrag. Dieser Rechner liefert deshalb eine fundierte Orientierung zu Höhe und Bezugsdauer — verbindlich ist allein der Bescheid der Agentur für Arbeit.',
      },
    ],
    faq: [
      { frage: 'Wie hoch ist das Arbeitslosengeld I?', antwort: 'Das ALG I beträgt 60 % des pauschalierten Netto (Leistungsentgelt) bzw. 67 % mit mindestens einem Kind. Grundlage ist das Durchschnittsbrutto der letzten 12 Monate. Bei 3.500 € Brutto und Steuerklasse I ergeben sich etwa 1.417 €/Monat. Nutzen Sie unseren Rechner für Ihren individuellen Wert.' },
      { frage: 'Wie lange bekomme ich ALG I?', antwort: 'Die Bezugsdauer richtet sich nach Beschäftigungsdauer und Alter: 12 Monate Beschäftigung ergeben 6 Monate ALG, 24 Monate Beschäftigung 12 Monate ALG. Ältere Arbeitnehmer erhalten länger: ab 50 Jahre bis zu 15 Monate, ab 55 bis zu 18 Monate, ab 58 sogar bis zu 24 Monate.' },
      { frage: 'Wird eine Abfindung auf das ALG I angerechnet?', antwort: 'Grundsätzlich nicht — solange die ordentliche Kündigungsfrist eingehalten wird. Wird die Kündigungsfrist verkürzt (z. B. im Aufhebungsvertrag), ruht das ALG längstens bis zu dem Tag, an dem das Arbeitsverhältnis bei Einhaltung der Frist geendet hätte, höchstens ein Jahr (§ 158 SGB III). Steuerlich profitieren Abfindungen von der Fünftelregelung.' },
      { frage: 'Was passiert bei Eigenkündigung?', antwort: 'Bei Eigenkündigung oder Aufhebungsvertrag ohne wichtigen Grund verhängt die Arbeitsagentur eine Sperrzeit von 12 Wochen. In dieser Zeit wird kein ALG gezahlt und die Anspruchsdauer verkürzt sich um mindestens ein Viertel. Ein wichtiger Grund (z. B. Mobbing, gesundheitliche Gründe) muss nachgewiesen werden.' },
      { frage: 'Was kommt nach ALG I?', antwort: 'Ist der ALG-Anspruch aufgebraucht, greift das Grundsicherungsgeld (§ 19 SGB II). Anders als das ALG I ist es bedarfsorientiert: Höhe richtet sich nach Regelsatz, Miete und Nebenkosten; Vermögen und Partnereinkommen werden angerechnet. Nutzen Sie unseren Bürgergeld-Rechner für eine Schätzung.' },
      { frage: 'Welche Steuerklasse zählt für die ALG-I-Berechnung?', antwort: 'Zunächst die Steuerklasse, die am **1. Januar des Anspruchsjahres** eingetragen war. Ändert sie sich später, zählt die neue Klasse ab dem Tag der Änderung. Wechseln Ehepaare die Klassen, etwa von IV/IV auf III/V, erkennt die Agentur das nur an, wenn die neuen Klassen zum Verhältnis der beiden Löhne passen oder das ALG dadurch sinkt (§ 153 Abs. 2 und 3 SGB III). Lassen Sie sich vor einem Wechsel von der Agentur beraten.' },
      { frage: 'Darf ich neben dem ALG I etwas dazuverdienen?', antwort: 'Ja, aber nur eingeschränkt. Nach **§ 155 SGB III** bleiben bis zu **165 €/Monat** anrechnungsfrei, gerechnet nach Abzug von Steuern, Sozialabgaben und Werbungskosten. Darüber hinausgehendes Einkommen wird vom ALG abgezogen. Die Nebenbeschäftigung darf außerdem **weniger als 15 Wochenstunden** umfassen — sonst gilt sie als nicht mehr „kurzzeitig" und der ALG-Anspruch entfällt vollständig, weil die Verfügbarkeit nicht mehr gegeben ist. Jede Nebentätigkeit muss vorab der Arbeitsagentur gemeldet werden.' },
    ],
  },
  {
    slug: 'buergergeld-rechner',
    letzteAktualisierung: '2026-10-21',
    quellen: [
      { titel: '§ 20 SGB II: Regelbedarf zur Sicherung des Lebensunterhalts', url: 'https://www.gesetze-im-internet.de/sgb_2/__20.html' },
      { titel: '§ 22 SGB II: Bedarfe für Unterkunft und Heizung', url: 'https://www.gesetze-im-internet.de/sgb_2/__22.html' },
      { titel: '§ 12 SGB II: Zu berücksichtigendes Vermögen', url: 'https://www.gesetze-im-internet.de/sgb_2/__12.html' },
      { titel: '13. SGB II-Änderungsgesetz (Neue Grundsicherung ab 01.07.2026)', url: 'https://www.gesetze-im-internet.de/sgb_2/', hinweis: 'BGBl. 2026 I Nr. 107 v. 22.04.2026 — Umbenennung in Grundsicherungsgeld, Reform der Vermögens-/Sanktions-/Vermittlungsregeln (Vermittlungsvorrang). Regelsatz 2026 unverändert (Besitzschutz § 28a SGB XII).' },
    ],
    titel: 'Bürgergeld-Rechner',
    beschreibung: 'Bürgergeld 2026 berechnen: Aktuelle Regelsätze mit Einkommensanrechnung und Vermögensprüfung.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Bürgergeld-Rechner 2026 — Anspruch berechnen',
    metaDescription: 'Bürgergeld 2026 berechnen ✓ Aktuelle Regelsätze ✓ Mit Einkommen & Vermögen ✓ Für Alleinstehende & Familien. Jetzt prüfen! ✓ Mit KI-Erklärung.',
    keywords: ['bürgergeld rechner', 'bürgergeld 2026', 'bürgergeld berechnen', 'regelsatz 2026', 'bürgergeld anspruch', 'hartz 4 rechner', 'jobcenter'],
    icon: '🏛️',
    // W183: vorher „450 € Warmmiete, 80 € Heizkosten … Bürgergeld/Monat“ — Warmmiete enthält die Heizung schon.
    beispiel: 'Beispiel: Alleinstehend, 450 € Miete inkl. Nebenkosten (ohne Heizung), 80 € Heizkosten → 563 € + 530 € = 1.093 € Grundsicherungsgeld/Monat (bis 30.06.2026 Bürgergeld)',
    // contentBloecke (W19): eigenständiges „Regelbedarf- & Reform-Leitformat" —
    // dominant tabelle (Regelbedarfsstufen) + beispielrechnung (Gesamtbedarf) +
    // vergleich (Bürgergeld H1 bis 30.06.2026 vs. Grundsicherungsgeld H2 ab
    // 01.07.2026) + infobox warnung (Reform). Werte gespiegelt aus
    // lib/berechnungen/buergergeld-parameter.ts (REGELSAETZE_2026: RBS1 563,
    // RBS2 506, RBS3 451, RBS4 471, RBS5 390, RBS6 357; Vermögen H1 Karenz
    // 40.000/15.000, H2 Altersstaffel 5.000–20.000; Einkommensfreibetrag § 11b).
    // Familien-Beispiel via berechneBuergergeld(paar-mit-kindern, 2 Kinder,
    // KdU 1.100 €, Einkommen 1.000 €) = 2.187 € Anspruch. Reform: 13. SGB II-ÄndG
    // (BGBl. 2026 I Nr. 107). Neutral, keine Wertung. Rechtsstand SGB II, Stand 06/2026.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Bürgergeld bzw. Grundsicherungsgeld ist',
        html: `<p>Bürgergeld ist die bedarfsorientierte Grundsicherung nach dem Zweiten Sozialgesetzbuch (SGB II). Es sichert das soziokulturelle Existenzminimum für erwerbsfähige Menschen, die ihren Lebensunterhalt nicht oder nicht vollständig aus eigenem Einkommen und Vermögen decken können — und für die mit ihnen in einer Bedarfsgemeinschaft lebenden Angehörigen. Seit dem 1. Januar 2023 hat das Bürgergeld die frühere Grundsicherung für Arbeitsuchende („Hartz IV") abgelöst.</p><p>Anders als das Arbeitslosengeld I ist Bürgergeld <strong>nicht beitragsfinanziert und nicht einkommensabhängig</strong>: Es kommt nicht darauf an, wie viel man früher verdient oder eingezahlt hat. Maßgeblich ist allein der aktuelle Bedarf — Regelbedarf plus angemessene Kosten für Unterkunft und Heizung — abzüglich des anrechenbaren Einkommens und Vermögens. ALG I dagegen ist eine Versicherungsleistung (SGB III), die sich nach dem letzten Gehalt richtet. Beide Leistungen können nacheinander relevant werden: Wer nach dem Auslaufen des ALG I weiter bedürftig ist, kann Bürgergeld beziehen.</p><p>Anspruch hat, wer das 15. Lebensjahr vollendet hat, die Altersgrenze für die Regelaltersrente noch nicht erreicht hat, <strong>erwerbsfähig</strong> ist (mindestens drei Stunden täglich arbeiten kann), hilfebedürftig ist und seinen gewöhnlichen Aufenthalt in Deutschland hat. Nicht erwerbsfähige Angehörige im selben Haushalt — etwa Kinder — erhalten die Leistung als <strong>Sozialgeld</strong> innerhalb der Bedarfsgemeinschaft. Die Bedarfsgemeinschaft ist der zentrale Begriff: Sie umfasst alle Personen, die zusammen wohnen und gemeinsam wirtschaften; für sie wird der Gesamtbedarf gemeinsam ermittelt und dem gemeinsamen Einkommen gegenübergestellt.</p><p>Zum <strong>1. Juli 2026</strong> wird die Leistung im Zuge des 13. Gesetzes zur Änderung des SGB II in <strong>„Grundsicherungsgeld"</strong> umbenannt. Die Regelsätze ändern sich durch die Reform nicht; geändert werden vor allem die Regeln zu Vermögen, Unterkunftskosten und Sanktionen. Die folgenden Abschnitte bilden beide Phasen sachlich ab.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Bürgergeld bzw. Grundsicherungsgeld 2026 in Zahlen',
        werte: [
          { label: 'Regelsatz Alleinstehende', wert: '563 €', hinweis: 'pro Monat (RBS 1)' },
          { label: 'Regelsatz je Partner', wert: '506 €', hinweis: 'Paar-Bedarfsgemeinschaft (RBS 2)' },
          { label: 'Regelsatz-Anpassung 2026', wert: '0 %', hinweis: 'Nullrunde via Besitzschutz' },
          { label: 'Reform-Stichtag', wert: '01.07.2026', hinweis: 'Umbenennung in Grundsicherungsgeld' },
          { label: 'Einkommens-Grundfreibetrag', wert: '100 €', hinweis: 'anrechnungsfrei (§ 11b SGB II)' },
          { label: 'Vermögen ab 01.07.2026', wert: '5.000–20.000 €', hinweis: 'altersgestaffelt pro Person' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Regelbedarfsstufen 2026',
        kopf: ['Stufe', 'Wer', 'Regelsatz / Monat'],
        zeilen: [
          ['RBS 1', 'Alleinstehende und Alleinerziehende', '563 €'],
          ['RBS 2', 'Paare, je Partner', '506 €'],
          ['RBS 3', 'Erwachsene ohne eigenen Haushalt (z. B. 18–24 J. bei den Eltern)', '451 €'],
          ['RBS 4', 'Jugendliche 14–17 Jahre', '471 €'],
          ['RBS 5', 'Kinder 6–13 Jahre', '390 €'],
          ['RBS 6', 'Kinder 0–5 Jahre', '357 €'],
        ],
        fussnote: 'Nullrunde 2026 über den Besitzschutz nach § 28a SGB XII — der höhere Vorjahreswert bleibt erhalten. Die Beträge gelten vor und nach der Reform unverändert. Kosten für Unterkunft und Heizung kommen separat hinzu. Werte aus zentraler SSOT, Stand 06/2026.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gesamtbedarf einer Familie (Paar + 2 Kinder)',
        schritte: [
          { label: 'Regelbedarf Paar (2 × 506 €)', formel: '2 × 506 €', ergebnis: '1.012 €' },
          { label: 'Regelbedarf 2 Kinder (9 J. + 4 J.)', formel: '390 € + 357 €', ergebnis: '747 €' },
          { label: 'angemessene Unterkunft + Heizung', formel: '950 € + 150 €', ergebnis: '1.100 €' },
          { label: 'Gesamtbedarf', formel: '1.012 € + 747 € + 1.100 €', ergebnis: '2.859 €' },
          { label: 'minus anrechenbares Einkommen (1.000 € − 328 € Freibetrag)', formel: '2.859 € − 672 €', ergebnis: '2.187 €' },
        ],
        fazit: 'Die Familie erhält rund 2.187 € im Monat. Vom Erwerbseinkommen von 1.000 € bleiben über die Freibeträge nach § 11b SGB II 328 € anrechnungsfrei, sodass nur 672 € den Anspruch mindern. Kindergeld würde zusätzlich als Einkommen der Kinder angerechnet (hier zur Vereinfachung ausgeklammert). Maßgeblich ist stets die vom Jobcenter anerkannte Miete: Liegt die tatsächliche Warmmiete über der örtlichen Angemessenheitsgrenze, wird zunächst nur der angemessene Teil übernommen, und der Anspruch fällt entsprechend niedriger aus. Schon dieses Beispiel zeigt, warum eine pauschale Aussage über „die" Höhe des Bürgergeldes nicht möglich ist — sie hängt immer von Haushaltsgröße, Miete, Alter der Kinder und Einkommen ab.',
      },
      {
        typ: 'text',
        titel: 'Was zum Regelsatz dazukommt: Unterkunft, Heizung, Mehrbedarfe',
        html: `<p>Der Regelsatz deckt den laufenden Lebensunterhalt — Ernährung, Kleidung, Strom, Hausrat, Mobilität, Teilhabe. Daneben übernimmt das Jobcenter die <strong>Kosten für Unterkunft und Heizung</strong> (§ 22 SGB II), soweit sie <strong>angemessen</strong> sind. Was als angemessen gilt, legt jedes Jobcenter über örtliche Mietobergrenzen fest; die tatsächlich anerkannte Miete kann deshalb unter der gezahlten Miete liegen.</p><p>Für besondere Lebenslagen gibt es <strong>Mehrbedarfe</strong> (§ 21 SGB II), die prozentual auf den Regelsatz aufgeschlagen werden: für <strong>Alleinerziehende</strong> je nach Zahl und Alter der Kinder 36 % bis maximal 60 %, für <strong>Schwangere</strong> ab der 13. Schwangerschaftswoche 17 %, bei einer <strong>Behinderung</strong> mit Teilhabeleistungen 35 %, dazu Zuschläge für dezentrale Warmwasserbereitung und kostenaufwändige Ernährung aus medizinischen Gründen. Hinzu kommen einmalige Bedarfe, etwa für die Erstausstattung einer Wohnung oder bei Schwangerschaft und Geburt. Während des Bezugs übernimmt das Jobcenter außerdem die Beiträge zur <strong>Kranken- und Pflegeversicherung</strong>, sodass kein Versicherungsschutz verloren geht.</p><p>Für Kinder und Jugendliche gibt es zusätzlich Leistungen für <strong>Bildung und Teilhabe</strong> (das sogenannte Bildungspaket): Zuschüsse für Schulausflüge und mehrtägige Klassenfahrten, ein jährlicher Schulbedarf, Lernförderung, ein Zuschuss zum Mittagessen in Schule oder Kita sowie ein monatlicher Beitrag für Sport-, Kultur- und Freizeitaktivitäten. Diese Leistungen werden gesondert beantragt und sind nicht im Regelsatz enthalten. Wichtig ist die Faustregel: Der Regelsatz ist eine Pauschale, aus der laufende Ausgaben selbst eingeteilt werden müssen — größere oder unabweisbare Sonderbedarfe können dagegen separat geltend gemacht oder als Darlehen gewährt werden.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wie Einkommen und Vermögen angerechnet werden',
        // W183: vorher „erhöhter Freibetrag in Höhe der Minijob-Grenze (2026: 556 Euro)“ — 556 € war 2025.
        html: `<p>Eigenes <strong>Einkommen</strong> wird grundsätzlich auf den Bedarf angerechnet — aber nicht vollständig. Nach § 11b SGB II bleiben vom Erwerbseinkommen Freibeträge anrechnungsfrei: die ersten <strong>100 Euro</strong> pauschal, danach <strong>20 %</strong> des Einkommens zwischen 100 und 520 Euro, <strong>30 %</strong> zwischen 520 und 1.000 Euro und <strong>10 %</strong> zwischen 1.000 und 1.200 Euro (mit Kind bis 1.500 Euro). Für Schüler, Auszubildende, Studierende und Freiwilligendienstleistende unter 25 Jahren bleibt statt der 100 Euro ein Betrag in Höhe der Minijob-Grenze frei (2026: 603 Euro), oberhalb von 520 Euro kommen die 30 % und 10 % hinzu (§ 11b Abs. 2b und Abs. 3 Satz 4 SGB II). Kindergeld zählt als Einkommen des Kindes und mindert dessen Bedarf.</p><p>Auch <strong>Vermögen</strong> wird geprüft, aber erst oberhalb von Freibeträgen. Bis zum 30. Juni 2026 gilt eine <strong>Karenzzeit</strong> im ersten Bezugsjahr mit einem Freibetrag von 40.000 Euro für die erste Person und 15.000 Euro für jede weitere; danach sinken die Freibeträge. Ab dem <strong>1. Juli 2026</strong> entfällt diese Karenzzeit: Mit dem Grundsicherungsgeld gilt von Beginn an ein altersgestaffelter Freibetrag von 5.000 Euro (bis 30 Jahre), 10.000 Euro (ab 31 Jahre), 12.500 Euro (ab 41 Jahre) und 20.000 Euro (ab 51 Jahre) pro Person der Bedarfsgemeinschaft. Selbstgenutztes Wohneigentum in angemessener Größe bleibt geschützt.</p><p>Nicht jedes Einkommen wird angerechnet: Bestimmte Einnahmen bleiben nach § 11a SGB II außer Betracht, etwa das Pflegegeld für die Pflege Angehöriger, Teile des Kindergeldzuschlags oder zweckbestimmte Einnahmen. Ferienjobs von Schülerinnen und Schülern sind innerhalb bestimmter Grenzen vollständig anrechnungsfrei. Liegt das anrechenbare Einkommen über dem Gesamtbedarf, besteht kein Anspruch; liegt es darunter, wird die Differenz gezahlt. Genau dieses Zusammenspiel aus Bedarf, Freibeträgen und Anrechnung macht die Berechnung individuell — zwei Haushalte mit gleichem Brutto können sehr unterschiedliche Ansprüche haben, je nach Miete, Kinderzahl und Erwerbssituation.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Bürgergeld (bis 30.06.2026) vs. Grundsicherungsgeld (ab 01.07.2026)',
        spalteA: 'Bürgergeld',
        spalteB: 'Grundsicherungsgeld',
        zeilen: [
          { kriterium: 'Gültig', a: 'bis 30.06.2026', b: 'ab 01.07.2026' },
          { kriterium: 'Regelsatz Alleinstehende', a: '563 €', b: '563 € (unverändert)' },
          { kriterium: 'Vermögen im 1. Jahr', a: 'Karenz: 40.000 € + 15.000 €/weitere Person', b: 'keine Karenz — Altersstaffel 5.000–20.000 €/Person ab Tag 1' },
          { kriterium: 'Unterkunftskosten', a: 'tatsächliche, angemessene Kosten (§ 22)', b: 'Deckel auf das 1,5-Fache der Angemessenheit ab Tag 1' },
          { kriterium: 'Sanktionen', a: 'gestuft (30 % bei 1. Pflichtverletzung)', b: 'verschärft — bei Totalverweigerung bis 100 % Entzug des Regelbedarfs möglich' },
          { kriterium: 'Förderlogik', a: 'Vorrang für Qualifizierung und Weiterbildung', b: 'Vermittlungsvorrang — Arbeitsaufnahme geht vor Maßnahme' },
          { kriterium: 'Zumutbarkeit für Eltern', a: 'i. d. R. ab dem 3. Geburtstag des Kindes', b: 'ab vollendetem 14. Lebensmonat (bei gesicherter Betreuung)' },
          { kriterium: 'Rechtsgrundlage', a: 'SGB II', b: '13. SGB II-ÄndG (BGBl. 2026 I Nr. 107)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Sanktionen und Mitwirkungspflichten',
        html: `<p>Wer Bürgergeld bezieht, hat <strong>Mitwirkungspflichten</strong>: Termine beim Jobcenter wahrnehmen, vereinbarte Bewerbungen und Eigenbemühungen nachweisen, an Maßnahmen teilnehmen und zumutbare Arbeit annehmen. Diese Pflichten werden in einem Kooperationsplan festgehalten. Kommt man ihnen ohne wichtigen Grund nicht nach, kann das Jobcenter <strong>Leistungsminderungen</strong> aussprechen.</p><p>Mit der Reform werden die Minderungen ab dem 1. Juli 2026 strenger gefasst: Bei der <strong>ersten Pflichtverletzung</strong> wird der Regelbedarf um <strong>30 %</strong> für drei Monate gemindert (rund 168,90 € bei RBS 1). Wer eine zumutbare Arbeit willentlich verweigert, riskiert seit dem 23. April 2026 bis zum <strong>vollständigen Entzug</strong> des Regelbedarfs. Geschützt bleibt eine Restzahlung für Unterkunft und Heizung, die in solchen Fällen direkt an den Vermieter überwiesen werden kann (1-Euro-Schutzregel nach § 31a SGB II). Die Darstellung gibt allein die geltende Rechtslage wieder.</p><p>Gegen eine Leistungsminderung kann man <strong>Widerspruch</strong> einlegen; eine Minderung setzt zudem voraus, dass das Jobcenter zuvor über die Folgen einer Pflichtverletzung belehrt hat und kein <strong>wichtiger Grund</strong> für das Verhalten vorlag. Bei <strong>Meldeversäumnissen</strong> (verpasster Termin ohne Entschuldigung) fällt die Minderung niedriger aus als bei der Verletzung einer im Kooperationsplan festgelegten Pflicht. Wer einen Termin nicht wahrnehmen kann, sollte das Jobcenter vorab informieren — das ist der einfachste Weg, eine Minderung zu vermeiden. Mitwirkung lohnt sich auch finanziell: Wer an Weiterbildungen teilnimmt, kann ein Weiterbildungsgeld erhalten, und für nachhaltige Arbeitsaufnahmen gibt es unter Umständen einen Bonus.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Bürgergeld beantragen: was Sie brauchen',
        punkte: [
          'Antrag beim örtlich zuständigen Jobcenter stellen (persönlich oder online).',
          'Einkommensnachweise aller Mitglieder der Bedarfsgemeinschaft (Gehalt, Rente, Kindergeld, Unterhalt).',
          'Vermögensnachweise: Kontoauszüge der letzten Monate, Sparguthaben, Versicherungen, Fahrzeuge.',
          'Mietvertrag und letzte Betriebskosten-/Heizkostenabrechnung für die Kosten der Unterkunft.',
          'Personaldokumente: Personalausweis, Geburtsurkunden der Kinder, Sozialversicherungsnachweise.',
          'Bedarfsgemeinschaft vollständig angeben — wer zusammen wohnt und wirtschaftet, zählt mit.',
          'Mitwirkungspflichten und Termine ernst nehmen und bei Verhinderung vorab absagen, um Leistungsminderungen zu vermeiden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Reform zum 1. Juli 2026',
        text: 'Zum 1. Juli 2026 wird das Bürgergeld in „Grundsicherungsgeld" umbenannt (13. SGB II-ÄndG, BGBl. 2026 I Nr. 107). Die Regelsätze bleiben unverändert (Alleinstehende 563 €). Geändert werden vor allem: Die Vermögens-Karenzzeit im ersten Bezugsjahr entfällt und wird durch einen altersgestaffelten Freibetrag ersetzt; die Unterkunftskosten werden ab Tag 1 auf das 1,5-Fache der örtlichen Angemessenheit gedeckelt; die Sanktionen bei Pflichtverletzungen werden verschärft (bei anhaltender Totalverweigerung sind Kürzungen bis 100 % möglich). Außerdem gilt wieder ein Vermittlungsvorrang (Arbeitsaufnahme vor Maßnahme), und Erwerbstätigkeit ist Eltern künftig ab dem vollendeten 14. Lebensmonat des Kindes zumutbar (bei gesicherter Betreuung). Wer am 1. Juli 2026 bereits bezieht, muss in der Regel keinen neuen Antrag stellen — laufende Bewilligungen (§ 41 SGB II, meist 12 Monate) laufen weiter. Die Angaben geben die geltende Rechtslage wieder und sind keine Rechtsberatung.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Rechner liefert Orientierung',
        text: 'Der tatsächliche Anspruch hängt vom individuellen Bedarf, vom anrechenbaren Einkommen und Vermögen sowie von den örtlich anerkannten Unterkunftskosten ab. Dieser Rechner liefert eine fundierte Schätzung — verbindlich ist allein der Bescheid Ihres Jobcenters.',
      },
    ],
    faq: [
      {
        frage: 'Wie hoch ist der Bürgergeld-Regelsatz 2026?',
        antwort: 'Der Regelsatz für Alleinstehende beträgt 2026 monatlich 563 Euro. Paare erhalten je 506 Euro pro Person (zusammen 1.012 Euro). Für Kinder gelten je nach Alter eigene Sätze: 357 Euro (0–5 Jahre), 390 Euro (6–13 Jahre), 471 Euro (14–17 Jahre) und 451 Euro (18–24 Jahre im Haushalt).',
      },
      {
        frage: 'Wird die Miete vom Bürgergeld bezahlt?',
        antwort: 'Ja, das Jobcenter übernimmt die tatsächlichen Kosten der Unterkunft (Miete plus Nebenkosten) und Heizung — allerdings nur in angemessener Höhe. Was als angemessen gilt, hängt von Wohnort und Haushaltsgröße ab. Bis zum 30. Juni 2026 galt in den ersten 12 Monaten (Karenzzeit) die tatsächliche Kaltmiete ohne Angemessenheitsprüfung. Seit dem 1. Juli 2026 wird die Bruttokaltmiete in der Karenzzeit nur noch bis zum 1,5-Fachen der örtlichen Angemessenheitsgrenze anerkannt (§ 22 Abs. 1 Satz 5 SGB II n. F.) — bei einem Richtwert von 500 € also bis 750 €. Nach Ablauf der Karenzzeit gilt die reguläre (1,0-fache) Angemessenheitsgrenze; Heizkosten werden ohnehin ab Tag 1 auf Angemessenheit geprüft. Für Bestandsbezieher greift die Deckelung erst mit dem ersten Folgebescheid nach dem 1. Juli 2026 (Bestandsschutz bis zum Ende des laufenden Bewilligungszeitraums).',
      },
      {
        frage: 'Wie viel darf man beim Bürgergeld dazuverdienen?',
        // W183: Satz zu § 11b Abs. 2b SGB II ergänzt (Minijob-Grenze 2026: 603 €).
        antwort: 'Die ersten 100 Euro sind komplett frei. Zwischen 100 und 520 Euro bleiben 20% anrechnungsfrei, zwischen 520 und 1.000 Euro sind es 30%. Von 1.000 bis 1.200 Euro (ohne Kind) bzw. 1.500 Euro (mit Kind) bleiben 10% frei. Einkommen darüber wird voll angerechnet. Für Schüler, Azubis, Studierende und Freiwilligendienstleistende unter 25 Jahren bleiben statt der ersten 100 Euro 603 Euro frei (Minijob-Grenze 2026, § 11b Abs. 2b SGB II); die 30- und 10-Prozent-Stufen gelten zusätzlich.',
      },
      {
        frage: 'Wie viel Vermögen darf man beim Bürgergeld haben?',
        antwort: 'Bis 30. Juni 2026 gilt in der Karenzzeit (erste 12 Monate) ein Freibetrag von 40.000 Euro für die erste Person und 15.000 Euro für jede weitere Person der Bedarfsgemeinschaft; nach Karenzzeit 15.000 Euro pro Person. Ab 1. Juli 2026 (Grundsicherungsgeld) gilt eine Altersstaffel pro Person: 5.000 Euro bis 30 Jahre, 10.000 Euro ab 31, 12.500 Euro ab 41 und 20.000 Euro ab 51 Jahren — ohne Karenzzeit-Differenzierung. Angemessener Hausrat, ein Auto und selbstgenutztes Wohneigentum sind geschützt.',
      },
      {
        frage: 'Heißt das jetzt Grundsicherungsgeld?',
        // W183: vorher „Ja, seit dem 1. Juli 2026 wurde … umbenannt“ (Zeitform).
        antwort: 'Ja. Zum 1. Juli 2026 wurde das Bürgergeld durch das 13. Gesetz zur Änderung des SGB II in Grundsicherungsgeld umbenannt (BGBl. 2026 I Nr. 107 vom 22. April 2026). Inhaltlich ändern sich vor allem das Schonvermögen (altersgestaffelt statt Karenzzeit-Modell), die Unterkunftskosten-Deckelung auf das 1,5-Fache der örtlichen Angemessenheit und die Sanktionsregeln. Die Regelsätze bleiben unverändert (Nullrunde 2026 durch Besitzschutz). Der Begriff „Bürgergeld" bleibt im Sprachgebrauch verbreitet und wird hier weiter genutzt, weil die Suchanfragen noch überwiegend unter diesem Namen laufen.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Bürgergeld und Hartz IV?',
        antwort: 'Das Bürgergeld hat Hartz IV (Arbeitslosengeld II) zum 1. Januar 2023 abgelöst. Die wichtigsten Änderungen: höhere Regelsätze, Karenzzeit von 12 Monaten mit großzügigeren Vermögensfreibeträgen, zunächst ein stärkerer Fokus auf Qualifizierung statt schneller Vermittlung, und ein Kooperationsplan statt der bisherigen Eingliederungsvereinbarung. Seit 1. Juli 2026 heißt die Leistung Grundsicherungsgeld — Regelsätze und Grundstruktur bleiben erhalten, aber Vermögensregeln und Sanktionen wurden reformiert und der Vermittlungsvorrang wieder eingeführt: Die Vermittlung in Arbeit hat nun grundsätzlich Vorrang vor Weiterbildung und Maßnahmen.',
      },
      {
        frage: 'Wie lange bekommt man Bürgergeld?',
        antwort: 'Bürgergeld wird in der Regel für 12 Monate bewilligt und kann dann verlängert werden, solange die Voraussetzungen (Hilfebedürftigkeit, Erwerbsfähigkeit) bestehen. Es gibt keine generelle zeitliche Begrenzung. Vor Ablauf des Bewilligungszeitraums muss ein Weiterbewilligungsantrag gestellt werden.',
      },
    ],
  },
  {
    slug: 'stundenlohn-rechner',
    letzteAktualisierung: '2026-11-25',
    zeigtAuthorBio: true,
    titel: 'Stundenlohnrechner',
    beschreibung: 'Stundenlohn aus Monatsgehalt berechnen oder umgekehrt — mit Mindestlohn-Vergleich und effektivem Stundenlohn.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Stundenlohnrechner — Stundenlohn berechnen',
    metaDescription: 'Stundenlohn berechnen ✓ Aus Monatsgehalt oder umgekehrt ✓ Vergleich mit Mindestlohn ✓ Kostenlos & sofort. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['stundenlohn rechner', 'stundenlohn berechnen', 'gehalt in stundenlohn', 'monatsgehalt berechnen', 'stundenlohnrechner', 'mindestlohn 2026'],
    icon: '🕐',
    beispiel: 'Beispiel: 3.500 € Monatsgehalt / (40 Std × 52 ÷ 12 = 173,33 Std) = 20,19 € Stundenlohn',
    affiliate: { programId: 'lexware', context: 'stundenlohn' },
    // W19-Goldstandard: stundenlohn-rechner auf volle Tiefe (~1.500 W, 10 Bausteine), Leitformat
    // „Vergleich & Einordnung" — 2 Vergleiche + Statistik dominant, KEIN Diagramm. Mindestlohn-Reihe
    // aus lib/berechnungen/mindestlohn.ts (Fünfte MiLoV vom 05.11.2025 nach Beschluss der Mindestlohnkommission vom 27.06.2025; 2026 = 13,90 €,
    // 2027 = 14,60 €). SV-Sätze AN-Anteil 2026 (Stand 06/2026): RV 9,3 % (§ 158 SGB VI), ALV 1,3 %
    // (§ 341 SGB III), KV 7,3 % + ½ Zusatz ⌀ 1,45 % (§ 241/242a SGB V), PV 1,8 % bzw. 2,4 % kinderlos
    // (§ 55 SGB XI). Faktor 4,33 = 52/12. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was der Stundenlohn wirklich aussagt',
        html: `<p>Der Stundenlohn beantwortet eine einfache, aber entscheidende Frage: Wie viel Geld verdienen Sie für eine Stunde Ihrer Arbeitszeit? Anders als das Monatsgehalt, das die dahinterstehende Arbeitszeit verschleiert, macht der Stundenlohn Jobs unmittelbar vergleichbar. 3.500 € bei einer 40-Stunden-Woche und 3.500 € bei einer 35-Stunden-Woche klingen gleich — pro Stunde liegen jedoch Welten dazwischen.</p><p>Berechnet wird der Stundenlohn aus dem Bruttogehalt und den monatlichen Arbeitsstunden. Diese ergeben sich aus den Wochenstunden multipliziert mit dem Faktor <strong>52 ÷ 12 = 4,33…</strong> — dem Durchschnitt von 52 Wochen geteilt durch 12 Monate. Ein Monat hat also im Schnitt gut 4,3 Arbeitswochen, nicht 4; wer mit 4 rechnet, überschätzt den Stundenlohn um rund 8 %. Der Rechner nimmt den Bruch 52 ÷ 12 wie der Gesetzgeber bei der Minijob-Grenze, bei 40 Wochenstunden also 173,33 Stunden im Monat. Kalendergenau sind es 4,348 Wochen (173,92 Stunden), weil ein Jahr 52 Wochen und ein bis zwei Tage hat; mit diesem Faktor rechnen der TVöD und einige Branchen-Mindestlöhne.</p><p>Wichtig ist die Unterscheidung zwischen <strong>brutto und netto</strong>. Der Brutto-Stundenlohn ist die ehrlichste Größe, um Stellenangebote zu vergleichen, weil er unabhängig von der persönlichen Steuersituation ist. Der Netto-Stundenlohn zeigt dagegen, was am Ende tatsächlich auf dem Konto landet — und der hängt stark von Steuerklasse, Kinderzahl und Krankenkasse ab. Wer Angebote vergleicht, sollte immer dieselbe Größe verwenden: brutto mit brutto oder netto mit netto, niemals gemischt.</p><p>Ein konkretes Beispiel zeigt, warum das Monatsgehalt allein trügt: Job A bietet 3.800 € im Monat bei 40 Wochenstunden, Job B 3.400 € bei 32 Stunden. Job A klingt besser — pro Stunde liegt jedoch Job B vorn (3.800 ÷ 173,33 = 21,92 € gegen 3.400 ÷ 138,67 = 24,52 €). Erst der Stundenlohn macht solche Angebote ehrlich vergleichbar. Das gilt besonders beim Wechsel zwischen Vollzeit und Teilzeit, bei unbezahlten Überstunden und über Branchengrenzen hinweg, wo sich Arbeitszeiten und Zusatzleistungen stark unterscheiden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Monatsgehalt in Stundenlohn umrechnen',
        schritte: [
          { label: 'Monatsstunden = Wochenstunden × 52 ÷ 12', formel: '40 × 52 ÷ 12', ergebnis: '173,33 Std.' },
          { label: 'Stundenlohn = Monatsgehalt ÷ Stunden', formel: '3.500 € ÷ 173,33', ergebnis: '20,19 €/Std.' },
        ],
        fazit: 'Dasselbe Gehalt bei 35 Std./Woche: 3.500 € ÷ (35 × 52 ÷ 12 = 151,67) = 23,08 €/Std. Gleiche Zahl auf dem Vertrag, anderer Stundenlohn — genau deshalb ist der Stundenlohn die ehrlichere Vergleichsgröße.',
      },
      {
        typ: 'vergleich',
        titel: 'Brutto- vs. Netto-Stundenlohn',
        spalteA: 'Brutto',
        spalteB: 'Netto (ca.)',
        zeilen: [
          { kriterium: 'Stundenlohn', a: '20,00 €', b: 'rund 13–15 €' },
          { kriterium: 'Monatswert (40 h)', a: '3.464 €', b: 'rund 2.300–2.600 €' },
          { kriterium: 'Was abgezogen wird', a: '—', b: 'Lohnsteuer + Soli, RV 9,3 %, KV 8,75 %, PV 1,8 %, ALV 1,3 %' },
          { kriterium: 'Hängt ab von', a: 'fix', b: 'Steuerklasse, Kinder, KV-Zusatzbeitrag, Bundesland' },
          { kriterium: 'Wofür gut', a: 'Angebote vergleichen', b: 'sehen, was real bleibt' },
        ],
      },
      {
        typ: 'text',
        titel: 'Welche Abzüge den Netto-Stundenlohn senken',
        html: `<p>Vom Brutto-Stundenlohn bleibt netto nur ein Teil übrig, weil zwei Blöcke abgezogen werden: Sozialabgaben und Lohnsteuer. Die <strong>Sozialversicherungsbeiträge</strong> teilen sich Arbeitgeber und Arbeitnehmer grundsätzlich je zur Hälfte. Für Arbeitnehmer fallen 2026 an: Rentenversicherung 9,3 % (von insgesamt 18,6 %), Arbeitslosenversicherung 1,3 % (von 2,6 %), Krankenversicherung 7,3 % plus den halben Zusatzbeitrag von durchschnittlich rund 1,45 % sowie Pflegeversicherung 1,8 %. Kinderlose über 23 Jahre zahlen bei der Pflege einen Zuschlag und kommen auf 2,4 %. In Summe sind das rund 21 % allein an Sozialabgaben.</p><p>Dazu kommt die <strong>Lohnsteuer</strong> samt Solidaritätszuschlag und gegebenenfalls Kirchensteuer. Wie hoch sie ausfällt, hängt von der Steuerklasse, der Kinderzahl und der Höhe des Einkommens ab — und genau deshalb kann derselbe Bruttolohn zu sehr unterschiedlichen Nettobeträgen führen. Eine alleinstehende Person in Steuerklasse I zahlt deutlich mehr als ein Verheirateter in Klasse III mit Kindern. Als grobe Faustregel bleiben vom Brutto-Stundenlohn etwa 60 bis 75 % netto übrig.</p><p>Konkret durchgerechnet: Ein Brutto-Stundenlohn von 20 € ergibt bei 40 Wochenstunden 3.467 € im Monat. Davon gehen rund 754 € Sozialabgaben ab (21,75 % Arbeitnehmer-Anteil, kinderlos), dazu kommt die Lohnsteuer. In Steuerklasse I bleiben so rund 2.315 € netto — das entspricht etwa 13,36 € pro Stunde. Eine verheiratete Person in Steuerklasse III käme bei gleichem Brutto auf rund 2.608 € netto, also etwa 15,05 € pro Stunde. Derselbe Bruttolohn, fast 1,70 € Unterschied pro Stunde — allein durch die Steuerklasse. Wer seinen Netto-Stundenlohn realistisch einschätzen will, kommt um den Blick auf die eigene Steuersituation nicht herum.</p><p>Ein oft übersehener Faktor ist der <strong>Zusatzbeitrag der Krankenkasse</strong>: Er liegt 2026 im Durchschnitt bei rund 2,9 %, schwankt zwischen den einzelnen Kassen aber um mehrere Zehntelprozentpunkte. Da Arbeitnehmer die Hälfte davon tragen, macht ein Kassenwechsel beim Netto-Stundenlohn einen kleinen, aber realen Unterschied. Wer auf jeden Euro schaut, sollte auch diesen Posten im Blick behalten — über ein ganzes Arbeitsjahr summieren sich schon kleine Beitragsunterschiede spürbar.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Vollzeit vs. Teilzeit bei gleichem Stundensatz (18 €/Std.)',
        spalteA: 'Vollzeit (40 h)',
        spalteB: 'Teilzeit (20 h)',
        zeilen: [
          { kriterium: 'Monatsstunden (× 52 ÷ 12)', a: '173,33', b: '86,67' },
          { kriterium: 'Monatsbrutto', a: '3.120 €', b: '1.560 €' },
          { kriterium: 'Stundenlohn', a: '18,00 €', b: '18,00 €' },
          { kriterium: 'Urlaub & Lohnfortzahlung', a: 'voll', b: 'anteilig (pro Stunde gleich)' },
          { kriterium: 'Sozialversicherung', a: 'voll pflichtig', b: 'pflichtig über der Minijob-Grenze (2026: 603 €)' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Mindestlohn-Entwicklung in Deutschland (§ 1 MiLoG)',
        werte: [
          { label: '2024', wert: '12,41 €', hinweis: 'MiLoV 2023' },
          { label: '2025', wert: '12,82 €', hinweis: 'MiLoV 2023, Stufe 2' },
          { label: '2026', wert: '13,90 €', hinweis: 'Fünfte MiLoV' },
          { label: 'ab 2027', wert: '14,60 €', hinweis: 'Fünfte MiLoV, Stufe 2' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Wochenstunden → Monatsstunden (Faktor 52 ÷ 12)',
        kopf: ['Wochenstunden', 'Monatsstunden (× 52 ÷ 12)'],
        zeilen: [
          ['10', '43,33'],
          ['15', '65,00'],
          ['20', '86,67'],
          ['25', '108,33'],
          ['30', '130,00'],
          ['35', '151,67'],
          ['38,5', '166,83'],
          ['40', '173,33'],
        ],
        fussnote: 'Faktor 52 Wochen ÷ 12 Monate = 4,33… (der Rechner nimmt den genauen Bruch). Das Monatsgehalt geteilt durch die Monatsstunden ergibt den Stundenlohn.',
      },
      {
        typ: 'text',
        titel: 'Brutto-Stundenlohn ist nicht gleich Verdienst pro geleisteter Stunde',
        html: `<p>Der berechnete Brutto-Stundenlohn geht von der vertraglich vereinbarten Arbeitszeit aus. Der tatsächliche Verdienst pro <strong>real geleisteter</strong> Stunde kann jedoch deutlich darunter liegen — nämlich dann, wenn Sie mehr Zeit aufwenden, als bezahlt wird.</p><p>Ein Beispiel: Bei einem 40-Stunden-Vertrag mit 3.500 € brutto liegt der rechnerische Stundenlohn bei 20,19 €. Leisten Sie regelmäßig fünf unbezahlte Überstunden pro Woche, arbeiten Sie faktisch 45 Stunden — der reale Stundenlohn sinkt auf 3.500 ÷ (45 × 52 ÷ 12 = 195) = 17,95 €. Aus 20,19 € werden also knapp 18 €, ohne dass sich am Gehalt etwas ändert.</p><p>Auch andere Zeiten drücken den wahren Satz: unbezahlte Pausen, die faktisch Anwesenheit bedeuten, lange Fahrt- oder Rüstzeiten, Rufbereitschaft und ständige Erreichbarkeit nach Feierabend oder Pflicht-Weiterbildung in der Freizeit. Wer seinen echten Stundenlohn kennen will, sollte all diese Zeiten gegen das Gehalt rechnen — nicht nur die vertraglich vereinbarten Stunden.</p><p>Auch der Arbeitsweg zählt: Wer täglich zweimal 30 Minuten unbezahlt pendelt, wendet pro Woche fünf zusätzliche Stunden auf. Beim 40-Stunden-Vertrag mit rechnerisch 20,19 € sinkt der reale Satz dann auf 3.500 ÷ 195 = 17,95 € — die Fahrzeit drückt ihn also genauso wie unbezahlte Überstunden. Noch deutlicher wird es bei der Rufbereitschaft: Wer rund um die Uhr erreichbar sein muss, aber nur die aktiven Einsätze vergütet bekommt, hat einen weit niedrigeren realen Stundenlohn, als der Vertrag vermuten lässt. Vor einer Gehaltsverhandlung lohnt es sich, all diese unbezahlten Zeiten zusammenzurechnen und dem Bruttogehalt gegenüberzustellen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Stundenlohn im Branchenvergleich',
        html: `<p>Wie hoch ein „normaler" Stundenlohn ist, hängt stark von Branche, Qualifikation und Region ab — eine pauschale Antwort gibt es nicht. Als grobe Orientierung lässt sich aber sagen: Im Gastgewerbe und im Einzelhandel bewegen sich viele Löhne nahe am gesetzlichen Mindestlohn, also im unteren Bereich. Handwerkliche Berufe liegen meist etwas darüber, Büro- und Verwaltungstätigkeiten im Mittelfeld.</p><p>Deutlich höhere Stundenlöhne erzielen typischerweise akademische und technische Berufe — etwa in der IT, im Ingenieurwesen oder in der Unternehmensberatung. Hier spielen Spezialisierung, Verantwortung und Fachkräftemangel eine große Rolle. Pflegeberufe haben in den letzten Jahren durch eigene Tarif-Mindestlöhne aufgeholt und liegen je nach Qualifikation inzwischen spürbar über dem allgemeinen Mindestlohn.</p><p>Diese Einordnung ist bewusst qualitativ gehalten: Wer belastbare, aktuelle Zahlen für einen konkreten Beruf sucht, findet sie im Entgeltatlas der Bundesagentur für Arbeit oder in den Verdienststatistiken des Statistischen Bundesamtes (Destatis). Dort lassen sich Medianlöhne nach Beruf, Region und Erfahrung abrufen — eine verlässlichere Grundlage als Pauschalwerte. Für die eigene Einordnung gilt: nicht nur den Stundenlohn betrachten, sondern auch Arbeitszeit, Zusatzleistungen und Lebenshaltungskosten am Arbeitsort mitdenken.</p><p>Auch die Region wirkt stark: In Ballungsräumen und im Süden Deutschlands liegen die Löhne tendenziell höher als in ländlichen oder ostdeutschen Gebieten — was sich aber teilweise mit den höheren Mieten und Lebenshaltungskosten wieder ausgleicht. Ein höherer Stundenlohn am teuren Standort bedeutet also nicht automatisch mehr Kaufkraft. Wer ein Angebot aus einer anderen Region prüft oder über einen Umzug nachdenkt, sollte den Stundenlohn deshalb immer ins Verhältnis zu den dortigen Lebenshaltungskosten setzen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Stundenlohn in der Gehaltsverhandlung nutzen',
        html: `<p>Der Stundenlohn ist ein starkes Argument in der Gehaltsverhandlung, weil er die eigene Leistung messbar macht. Statt allgemein „mehr Gehalt" zu fordern, lässt sich konkret argumentieren: „Mein Stundenlohn liegt bei 19,80 € — der Median für meine Position und Region liegt laut Entgeltatlas bei 23 €." Solche Zahlen sind schwerer beiseitezuwischen als das vage Gefühl, unterbezahlt zu sein, und sie verlagern das Gespräch von der Emotion auf eine sachliche Ebene.</p><p>Auch bei einer angebotenen Arbeitszeitänderung hilft der Stundenlohn als Maßstab: Wird aus einer 40- eine 35-Stunden-Woche, sollte das Monatsgehalt im Verhältnis sinken — der Stundenlohn aber gleich bleiben. Sinkt er, wird die Teilzeit relativ schlechter bezahlt, und genau das ist Verhandlungsspielraum. Umgekehrt lohnt es sich, bei einer Gehaltserhöhung auch unbezahlte Mehrarbeit anzusprechen: Wer faktisch 45 statt 40 Stunden arbeitet, dessen realer Stundenlohn ist längst gesunken — ein sachliches Argument für eine Anpassung nach oben.</p><p>Wichtig bei jedem Vergleich bleibt die saubere Bezugsgröße: brutto mit brutto, dieselbe Wochenstundenzahl als Basis und der Faktor 52 ÷ 12 (rund 4,33) für die Umrechnung. Wer mit konsistenten Zahlen in die Verhandlung geht, wirkt vorbereitet — und das zahlt sich oft schon für sich genommen aus.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was Ihren echten Stundenlohn senkt',
        punkte: [
          'Unbezahlte Überstunden — sie verteilen das Gehalt auf mehr Stunden',
          'Unbezahlte Pausen, die faktisch Anwesenheit bedeuten',
          'Pendelzeit zur Arbeit, die nicht vergütet wird',
          'Rüst- und Vorbereitungszeit vor dem eigentlichen Arbeitsbeginn',
          'Ständige Erreichbarkeit und Rufbereitschaft nach Feierabend',
          'Pflicht-Weiterbildung, die in die Freizeit fällt',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Mindestlohn 2026: 13,90 €',
        text: 'Der gesetzliche Mindestlohn beträgt seit dem 1. Januar 2026 13,90 € pro Zeitstunde (§ 1 MiLoG) und steigt zum 1. Januar 2027 auf 14,60 €. Er gilt für nahezu alle Beschäftigten ab 18 Jahren — unabhängig von Branche und Wochenstundenzahl. Ausgenommen sind unter anderem bestimmte Pflichtpraktika, freiwillige Praktika bis drei Monate, Auszubildende (für sie gilt die Ausbildungsvergütung) und Langzeitarbeitslose in den ersten sechs Monaten einer Beschäftigung.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Minijob-Grenze 2026: 603 €',
        text: 'Wer im Minijob arbeitet, darf 2026 bis zu 603 € im Monat verdienen (7.236 € im Jahr). Diese Geringfügigkeitsgrenze ist seit 2022 an den Mindestlohn gekoppelt: Sie entspricht 10 Wochenstunden zum Mindestlohn und errechnet sich als Mindestlohn × 130 ÷ 3, aufgerundet auf volle Euro (13,90 € × 130 ÷ 3 = 603 €, § 8 Abs. 1a SGB IV). Steigt der Mindestlohn 2027 auf 14,60 €, wächst auch die Minijob-Grenze automatisch mit.',
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich meinen Stundenlohn?',
        antwort: 'Teilen Sie Ihr monatliches Bruttogehalt durch die Anzahl der Arbeitsstunden pro Monat. Bei einer 40-Stunden-Woche sind das 40 × 52 ÷ 12 = 173,33 Stunden. Beispiel: 3.500 € ÷ 173,33 = 20,19 € Stundenlohn.',
      },
      {
        frage: 'Wie hoch ist der Mindestlohn 2026?',
        antwort: 'Der gesetzliche Mindestlohn in Deutschland beträgt seit dem 1. Januar 2026 13,90 Euro pro Stunde (vorher 12,82 € in 2025). Bei einer 40-Stunden-Woche entspricht das einem Monatsbrutto von 2.409,33 Euro (13,90 × 40 × 52 ÷ 12) bzw. einem Jahresbrutto von 28.912 Euro (13,90 × 40 × 52). Zum 1. Januar 2027 steigt er weiter auf 14,60 €.',
      },
      {
        frage: 'Was ist ein guter Stundenlohn in Deutschland?',
        antwort: 'Der durchschnittliche Brutto-Stundenlohn in Deutschland liegt bei etwa 23–25 Euro. Ein "guter" Stundenlohn hängt von Branche, Qualifikation und Region ab. In der IT oder im Ingenieurwesen sind 30–45 Euro üblich, im Handwerk 16–22 Euro. Entscheidend ist auch der Vergleich mit den Lebenshaltungskosten am Wohnort.',
      },
      {
        frage: 'Warum wird mit 4,33 Wochen gerechnet?',
        antwort: 'Ein Jahr hat 52 Wochen, verteilt auf 12 Monate: 52 ÷ 12 = 4,333 Wochen pro Monat. Mit diesem Faktor rechnen auch der Gesetzgeber (Minijob-Grenze nach § 8 Abs. 1a SGB IV: Mindestlohn × 130 ÷ 3) und der Mindestlohn-Rechner des BMAS. Kalendergenau ist es etwas mehr: Ein Jahr hat 52 Wochen und ein bis zwei Tage, im langjährigen Schnitt sind das 4,348 Wochen pro Monat — so rechnen der TVöD und einige Branchen-Mindestlöhne. Bei 3.500 € und 40 Stunden ergibt das 20,12 € statt 20,19 €. Der Rechner nimmt den Bruch 52 ÷ 12; mit dem gerundeten Faktor 4,33 kämen 20,21 € heraus. Die Faustregel 4 Wochen mal 40 = 160 Stunden stimmt nur für einen Februar ohne Schalttag und ergibt 21,88 €.',
      },
      {
        frage: 'Wie rechne ich Teilzeit-Gehalt in Stundenlohn um?',
        antwort: 'Die Formel ist dieselbe wie bei Vollzeit: Stundenlohn = Monatsgehalt ÷ (Wochenstunden × 52 ÷ 12). Bei 20 Stunden Teilzeit und 1.800 € Gehalt: 1.800 ÷ (20 × 52 ÷ 12) = 1.800 ÷ 86,67 = 20,77 € pro Stunde. Der Stundenlohn sollte bei gleicher Tätigkeit unabhängig von der Arbeitszeit identisch sein.',
      },
      {
        frage: 'Was ist der Unterschied zwischen nominalem und effektivem Stundenlohn?',
        antwort: 'Der nominale Stundenlohn rechnet das Monatsgehalt durch alle bezahlten Wochenstunden (40 × 52 ÷ 12 = 173,33 Std./Monat) — das ist der Wert, den unser Rechner standardmäßig liefert. Der effektive Stundenlohn berücksichtigt zusätzlich, dass Sie Urlaub und Feiertage bezahlt bekommen, ohne in dieser Zeit zu arbeiten. Mit den Vorgaben des Rechners — 30 Urlaubstage und 10 Feiertage (2026 fallen bundesweit sieben Feiertage auf Montag bis Freitag, in Ländern mit zusätzlichen Feiertagen bis zu neun; die Vorgabe lässt sich anpassen) — bleiben von 260 Arbeitstagen 220, also gut 15 % weniger. Der effektive Stundenlohn liegt damit rund 18 % höher als der nominale: Aus 20,19 €/Std. nominal werden 23,86 €/Std. effektiv. Diese Sicht ist beim Vergleich mit Freelancern, Honorarkräften oder bei Jobs ohne bezahlten Urlaub wichtig.',
      },
      {
        frage: 'Wie berechne ich den Netto-Stundenlohn?',
        antwort: 'Erst Brutto-Monatsgehalt mit unserem Brutto-Netto-Rechner ins Netto umrechnen (abhängig von Steuerklasse, Bundesland, Kirchenzugehörigkeit, Krankenkassen-Zusatzbeitrag und Kinderzahl), dann Netto-Monatsgehalt durch (Wochenstunden × 52 ÷ 12) teilen. Beispiel: 3.500 € brutto in Steuerklasse I, NRW, ohne Kirche ergeben rund 2.333 € netto. Bei 40 Wochenstunden: 2.333 ÷ 173,33 = 13,46 € Netto-Stundenlohn. Faustregel: Bei mittleren Einkommen liegt der Netto-Stundenlohn etwa 30–45 % unter dem Brutto-Stundenlohn. Bei niedrigen Einkommen nahe dem Mindestlohn ist der Abstand kleiner (rund 20–25 %), bei sehr hohen Einkommen größer.',
      },
      {
        frage: 'Welche Branchen haben höhere Mindestlöhne als den gesetzlichen?',
        antwort: 'Mehrere Branchen haben durch Allgemeinverbindlich-Erklärungen (AVE) eigene Tarif-Mindestlöhne, die über dem gesetzlichen Mindestlohn liegen. Beispiele 2026: Bauhauptgewerbe 15,40 €/Std. (Werker) bzw. 19,90 €/Std. (Fachwerker), Dachdeckerhandwerk 15,60 €/Std. (ungelernt) bzw. 17,40 €/Std. (Geselle), Gerüstbau 14,55 €/Std., Pflegebranche 16,10 €/Std. (Hilfskraft) bis 19,50 €/Std. (Pflegefachkraft Akutpflege), Maler- und Lackiererhandwerk 14,15 €/Std. (Helfer) bzw. 16,15 €/Std. (Geselle), Gebäudereinigung 14,25 €/Std. (Innenreinigung) bzw. 17,65 €/Std. (Glas- und Fassadenreinigung). Auch in der Leiharbeit gelten Branchenzuschläge nach Einsatzbranche. Wer in einer dieser Branchen tätig ist, hat einen tariflichen Anspruch über dem allgemeinen Mindestlohn — auch ohne Tarifbindung des eigenen Arbeitgebers, sofern AVE vorliegt.',
      },
    ],
    quellen: [
      { titel: '§ 1 MiLoG: Mindestlohn (Anspruch auf Mindestentgelt)', url: 'https://www.gesetze-im-internet.de/milog/__1.html' },
      { titel: 'Mindestlohn-Anpassungsverordnung 2026', hinweis: '13,90 €/h ab 01.01.2026, 14,60 €/h ab 01.01.2027 (Stichtag-Switch in lib/berechnungen/mindestlohn.ts)' },
      { titel: 'Arbeitszeitgesetz (ArbZG)', url: 'https://www.gesetze-im-internet.de/arbzg/', hinweis: 'Höchstarbeitszeit, Pausen, Ruhezeiten' },
    ],
  },
  {
    slug: 'sparrechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Sparrechner',
    beschreibung: 'Sparplan berechnen mit Zinseszins: Monatliche Sparrate, Dynamik und Jahr-für-Jahr-Entwicklung.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Sparrechner — Sparplan & Zinseszins berechnen',
    metaDescription: 'Sparplan berechnen ✓ Mit Zinseszins-Effekt ✓ Monatliche Sparrate ✓ Jahr-für-Jahr-Tabelle ✓ Kostenlos. Jetzt Sparziel berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['sparrechner', 'sparplan rechner', 'sparplan berechnen', 'zinseszins rechner', 'etf sparplan rechner', 'sparrate berechnen', 'vermögensaufbau'],
    icon: '🐖',
    // W187: vorher 15.848 € / 3.848 € (Lib verzinste im Modus „jährlich“ alle Monatsraten ein volles Jahr)
    beispiel: 'Beispiel: 100 € monatlich bei 5% Rendite über 10 Jahre → 15.502 € Endkapital (12.000 € eingezahlt + 3.502 € Zinsen inkl. Zinseszins, jährliche Zinsgutschrift)',
    // W19-Goldstandard: sparrechner auf volle Tiefe (16 Bausteine, ~1.560 W), Leitformat
    // „beispielrechnung" (5× dominant) + 1 gestapeltes Diagramm. Fokus RATENSPAREN
    // (monatliche Rate) — disjunkt zu zinsrechner (Einmalanlage). Alle Endkapital-Werte
    // aus lib/berechnungen/sparplan.ts berechnet (monatliche Verzinsung, vorschüssig):
    // 100 €/20 J/3 % = 32.912 €, 100 €/30 J = 58.419 €, 100 €/40 J = 92.837 €,
    // 200 €/20 J = 65.825 €; 50.000 € in 15 J ≈ 220 €/Monat. Beispielzinsen, keine
    // Anlageberatung. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Ratensparen mit Zinseszins — warum Zeit der größte Hebel ist',
        html: `<p>Beim <strong>Ratensparen</strong> zahlen Sie nicht einmalig eine große Summe ein, sondern regelmäßig einen festen Betrag — Monat für Monat. Jede Rate wird verzinst, und die Zinsen werden mitverzinst. So entsteht über die Jahre der <strong>Zinseszins-Effekt</strong>, der aus vielen kleinen Einzahlungen ein beachtliches Vermögen formen kann.</p><p>Der entscheidende Hebel ist dabei nicht die Höhe der Rate, sondern die <strong>Zeit</strong>. Weil das Kapital exponentiell wächst, tragen die frühen Jahre überproportional bei: Jeder Euro, der lange liegt, vermehrt sich am stärksten. In den ersten Jahren stammt der Zuwachs fast nur aus den Einzahlungen — mit zunehmender Laufzeit übernehmen die Zinsen die Führung.</p><p>Dieser Rechner zeigt für jede Kombination aus Sparrate, Laufzeit und Zinssatz, wie viel am Ende zusammenkommt — und welcher Teil aus eigenen Einzahlungen und welcher aus Zinserträgen besteht. Wer stattdessen eine größere Summe einmalig anlegt, nutzt den <a href="/finanzen/zinsrechner">Zinsrechner</a>.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '100 € monatlich über 20 Jahre (bei 3 %)',
        schritte: [
          { label: 'Eigene Einzahlungen', formel: '100 € × 12 × 20', ergebnis: '24.000 €' },
          { label: 'Endkapital bei 3 % p. a.', formel: '100 € mtl., monatlich verzinst', ergebnis: '32.912 €' },
          { label: 'Davon Zinserträge', formel: '32.912 € − 24.000 €', ergebnis: '8.912 €' },
        ],
        fazit: 'Aus 24.000 € eigenen Einzahlungen werden bei 3 % rund 32.912 € — die Zinsen steuern 8.912 € bei, etwa 27 % des Endkapitals. Ein Dauerauftrag über 100 € genügt, um diesen Effekt anzustoßen.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Dieselbe Rate, 30 statt 20 Jahre — der Zinseszins zeigt sich',
        schritte: [
          { label: 'Eigene Einzahlungen', formel: '100 € × 12 × 30', ergebnis: '36.000 €' },
          { label: 'Endkapital bei 3 % p. a.', formel: '100 € mtl., 30 Jahre', ergebnis: '58.419 €' },
          { label: 'Davon Zinserträge', formel: '58.419 € − 36.000 €', ergebnis: '22.419 €' },
        ],
        fazit: 'Zehn Jahre länger sparen — und das Endkapital springt von 32.912 € auf 58.419 €. Obwohl nur 12.000 € mehr eingezahlt werden, wächst der Zinsanteil von 8.912 € auf 22.419 €. Die zusätzlichen Jahre sind die wertvollsten, weil der Zinseszins am längsten wirkt.',
      },
      {
        typ: 'tabelle',
        titel: 'Spardauer-Vergleich: 100 € monatlich bei 3 %',
        kopf: ['Laufzeit', 'Einzahlungen', 'Endkapital (3 %)', 'Zinsanteil'],
        zeilen: [
          ['10 Jahre', '12.000 €', '14.009 €', '14 %'],
          ['20 Jahre', '24.000 €', '32.912 €', '27 %'],
          ['30 Jahre', '36.000 €', '58.419 €', '38 %'],
          ['40 Jahre', '48.000 €', '92.837 €', '48 %'],
        ],
        fussnote: '100 € monatlich bei 3 % p. a., monatliche Verzinsung. Mit jeder Dekade steigt der Anteil der Zinsen am Endkapital — nach 40 Jahren stammt fast die Hälfte aus Zinserträgen.',
      },
      {
        typ: 'text',
        titel: 'Sparrate, Laufzeit, Zins — die drei Stellschrauben',
        html: `<p>Das Ergebnis eines Sparplans hängt von drei Größen ab, die jeder selbst beeinflussen kann: der <strong>Sparrate</strong>, der <strong>Laufzeit</strong> und dem <strong>Zinssatz</strong> (der erwarteten Rendite).</p><p>Die <strong>Sparrate</strong> wirkt linear: Wer doppelt so viel einzahlt, hat bei gleicher Laufzeit am Ende ungefähr doppelt so viel. Die <strong>Laufzeit</strong> dagegen wirkt exponentiell — verlängert man die Zeit, wächst nicht nur die Zahl der Einzahlungen, sondern jeder Beitrag wird auch länger verzinst. Deshalb schlägt zusätzliche Zeit fast immer eine höhere Rate, wenn man die Wahl hat.</p><p>Der <strong>Zinssatz</strong> schließlich entscheidet, wie kräftig der Zinseszins arbeitet. Schon ein bis zwei Prozentpunkte mehr Rendite verändern das Endkapital über lange Zeiträume erheblich — allerdings gehen höhere Renditechancen in der Realität mit höheren Schwankungen einher. Wer plant, sollte alle drei Stellschrauben gemeinsam betrachten, nicht nur die monatliche Rate.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rate verdoppeln oder Laufzeit verdoppeln — was wirkt mehr?',
        schritte: [
          { label: 'Variante A: 200 €/Monat über 20 Jahre', formel: 'Einzahlung 48.000 €', ergebnis: '65.825 €' },
          { label: 'Variante B: 100 €/Monat über 40 Jahre', formel: 'Einzahlung 48.000 €', ergebnis: '92.837 €' },
          { label: 'Vorsprung von Variante B', formel: '92.837 € − 65.825 €', ergebnis: '27.012 €' },
        ],
        fazit: 'Beide Varianten zahlen exakt 48.000 € ein — doch die längere Laufzeit bringt rund 27.000 € mehr. Die Zeit schlägt die höhere Rate deutlich, weil jeder Euro länger Zinseszins sammelt. Wer früh anfängt, braucht weniger Rate für dasselbe Ziel.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Dynamik: Rate jährlich um 3 % erhöhen',
        schritte: [
          { label: 'Ohne Dynamik (100 €/20 J/3 %)', formel: 'feste Rate', ergebnis: '32.912 €' },
          { label: 'Mit 3 % Dynamik pro Jahr', formel: 'Rate 100 € → 175 €', ergebnis: '42.939 €' },
          { label: 'Mehr Endkapital durch Dynamik', formel: '42.939 € − 32.912 €', ergebnis: '10.027 €' },
        ],
        fazit: 'Erhöht man die Rate jährlich um 3 % (z. B. im Takt von Gehaltssteigerungen), wächst das Endkapital von 32.912 € auf 42.939 € — gut 10.000 € mehr. Die Rate steigt dabei nur sanft von anfangs 100 € auf zuletzt rund 175 €.',
      },
      {
        typ: 'diagramm',
        variante: 'gestapelt',
        titel: 'Einzahlungen vs. Zinsertrag über die Zeit',
        gestapelt: [
          { label: 'nach 10 J.', segmente: [{ name: 'Einzahlungen', wert: 12000 }, { name: 'Zinsertrag', wert: 2009 }] },
          { label: 'nach 20 J.', segmente: [{ name: 'Einzahlungen', wert: 24000 }, { name: 'Zinsertrag', wert: 8912 }] },
          { label: 'nach 30 J.', segmente: [{ name: 'Einzahlungen', wert: 36000 }, { name: 'Zinsertrag', wert: 22419 }] },
          { label: 'nach 40 J.', segmente: [{ name: 'Einzahlungen', wert: 48000 }, { name: 'Zinsertrag', wert: 44837 }] },
        ],
        einheit: '€',
        fussnote: 'Sparplan 100 € monatlich bei 3 % p. a. Der linke Balkenabschnitt sind die eigenen Einzahlungen, der rechte die Zinserträge — mit der Zeit verschiebt sich das Verhältnis spürbar zugunsten der Zinsen.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Sparziel rückwärts: 50.000 € in 15 Jahren',
        schritte: [
          { label: 'Sparziel', formel: 'in 15 Jahren', ergebnis: '50.000 €' },
          { label: 'Nötige Monatsrate bei 3 %', formel: 'rückwärts gerechnet', ergebnis: '≈ 220 €' },
          { label: 'Davon eigene Einzahlung', formel: '≈ 220 € × 12 × 15', ergebnis: '≈ 39.600 €' },
          { label: 'Davon Zinsertrag', formel: '50.000 € − 39.600 €', ergebnis: '≈ 10.400 €' },
        ],
        fazit: 'Für 50.000 € in 15 Jahren genügen bei 3 % rund 220 € im Monat — gut 10.400 € davon erarbeiten die Zinsen. Den Rechner kann man auch so nutzen: Zielsumme und Laufzeit vorgeben und die passende Rate einkreisen.',
      },
      {
        typ: 'vergleich',
        titel: 'Ratensparen vs. Einmalanlage',
        spalteA: 'Ratensparen (Sparplan)',
        spalteB: 'Einmalanlage',
        zeilen: [
          { kriterium: 'Einzahlung', a: 'regelmäßig, z. B. monatlich', b: 'einmalig zu Beginn' },
          { kriterium: 'Einstieg', a: 'schon mit kleinen Beträgen', b: 'größere Summe nötig' },
          { kriterium: 'Zinseszins', a: 'wirkt je Rate ab Einzahlung', b: 'wirkt auf die volle Summe ab Tag 1' },
          { kriterium: 'Timing-Risiko', a: 'gestreut (Durchschnittskosteneffekt)', b: 'hängt stärker vom Einstiegszeitpunkt ab' },
          { kriterium: 'Passend für', a: 'laufendes Sparen aus dem Einkommen', b: 'vorhandenes Kapital anlegen → Zinsrechner' },
        ],
      },
      {
        typ: 'text',
        titel: 'Typische Sparziele — vom Notgroschen bis zur Altersvorsorge',
        html: `<p>Ein Sparplan ist immer Mittel zum Zweck — und der Zweck bestimmt Laufzeit und passende Anlageform. Vier typische Ziele:</p><p>Der <strong>Notgroschen</strong> (etwa drei bis sechs Monatsausgaben) gehört sicher und jederzeit verfügbar aufs Tagesgeld — er ist die Grundlage, bevor langfristig gespart wird. Für <strong>mittelfristige Anschaffungen</strong> wie ein Auto oder eine größere Reise (zwei bis fünf Jahre) eignen sich schwankungsarme Anlagen, damit das Geld zum Zeitpunkt verlässlich da ist.</p><p>Beim Aufbau von <strong>Eigenkapital für eine Immobilie</strong> zählt der konkrete Kaufzeitpunkt — je näher er rückt, desto vorsichtiger die Anlage. Die <strong>Altersvorsorge</strong> schließlich ist das langfristigste Ziel: Hier wirkt der Zinseszins über Jahrzehnte am stärksten, und kurzfristige Schwankungen lassen sich aussitzen. Faustregel: Je länger der Zeithorizont, desto mehr Rendite-Chance ist vertretbar — je kürzer, desto wichtiger werden Sicherheit und Verfügbarkeit.</p>`,
      },
      {
        typ: 'text',
        titel: 'Nominal vs. real — die Inflation nicht vergessen',
        html: `<p>Ein Endkapital von 33.000 € klingt nach viel — aber was kann man sich in 20 Jahren tatsächlich dafür leisten? Hier kommt die <strong>Inflation</strong> ins Spiel. Sie senkt die Kaufkraft des Geldes Jahr für Jahr, sodass der <strong>reale</strong> Wert des Ersparten geringer ist als die nominale Zahl auf dem Konto.</p><p>Entscheidend ist deshalb die <strong>reale Rendite</strong> — die Rendite nach Abzug der Inflation. Eine Faustformel hilft: reale Rendite ≈ Zinssatz − Inflationsrate. Bei 3 % Zinsen und 2 % Inflation bleibt real nur rund 1 % echter Vermögenszuwachs. Liegt die Rendite unter der Inflationsrate, schrumpft die Kaufkraft trotz nominaler Gewinne.</p><p>Für langfristige Sparziele lohnt es sich, das Ergebnis zusätzlich inflationsbereinigt zu betrachten. Wie stark die Geldentwertung wirkt, zeigt der <a href="/finanzen/inflationsrechner">Inflationsrechner</a> im Detail.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Realer Wert des Endkapitals (bei 2 % Inflation)',
        schritte: [
          { label: 'Nominales Endkapital (100 €/20 J/3 %)', formel: 'siehe oben', ergebnis: '32.912 €' },
          { label: 'Kaufkraftbereinigung', formel: '32.912 € ÷ 1,02²⁰', ergebnis: '22.150 €' },
          { label: 'Kaufkraftverlust durch Inflation', formel: '32.912 € − 22.150 €', ergebnis: '10.762 €' },
        ],
        fazit: 'In heutiger Kaufkraft sind die 32.912 € nur rund 22.150 € wert — die Inflation kostet über 20 Jahre etwa ein Drittel. Deshalb sollte die erwartete Rendite möglichst über der Inflationsrate liegen.',
      },
      {
        typ: 'tabelle',
        titel: 'Wie der Zinssatz wirkt: 100 € monatlich über 20 Jahre',
        kopf: ['Zinssatz', 'Einzahlungen', 'Endkapital', 'Zinsertrag'],
        zeilen: [
          ['1 %', '24.000 €', '26.578 €', '2.578 €'],
          ['3 %', '24.000 €', '32.912 €', '8.912 €'],
          ['5 %', '24.000 €', '41.275 €', '17.275 €'],
        ],
        fussnote: 'Gleiche Einzahlung von 24.000 €, sehr unterschiedliches Ergebnis: Der Zinsertrag versechsfacht sich von 1 % auf 5 % — bei langer Laufzeit ist der Zinssatz der stärkste Hebel.',
      },
      {
        typ: 'text',
        titel: 'Sicher oder renditestark? Sparformen im Überblick',
        html: `<p>Die Formel des Sparplans ist immer dieselbe — entscheidend ist, <strong>welches Produkt</strong> die Rendite liefert und wie sicher diese ist. Ein paar gängige Bausteine:</p><p><strong>Tagesgeld</strong> ist täglich verfügbar und sehr sicher, bietet aber meist nur niedrige Zinsen. <strong>Festgeld</strong> bindet das Geld für eine feste Laufzeit und zahlt dafür etwas mehr. Der <strong>Banksparplan</strong> kombiniert feste Raten mit garantierten, aber bescheidenen Zinsen. <strong>Fonds- und ETF-Sparpläne</strong> bieten höhere Renditechancen, schwanken dafür im Wert und eignen sich vor allem für lange Zeiträume.</p><p>Eine verbreitete Orientierung: Geld für <strong>kurzfristige Ziele</strong> (unter fünf Jahre) sicher und verfügbar halten, <strong>langfristiges Sparen</strong> stärker renditeorientiert ausrichten und breit streuen. Welche Mischung passt, hängt von Anlagehorizont, Risikobereitschaft und Zielen ab. Dieser Rechner trifft dazu keine Empfehlung — er rechnet nur den gewählten Zinssatz durch und ersetzt keine Anlageberatung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Vermögenswirksame Leistungen & Förderungen nutzen',
        html: `<p>Wer regelmäßig spart, sollte staatliche und betriebliche <strong>Förderungen</strong> nicht liegen lassen — sie wirken wie eine garantierte Zusatzrendite. Am bekanntesten sind die <strong>vermögenswirksamen Leistungen (VL)</strong>: Viele Arbeitgeber zahlen bis zu 40 € im Monat in einen Sparvertrag, oft ungenutzt, weil Beschäftigte sie schlicht nicht beantragen.</p><p>Liegt das Einkommen unter bestimmten Grenzen, kommt zusätzlich die <strong>Arbeitnehmer-Sparzulage</strong> vom Staat hinzu — je nach Anlageform für Bausparen oder Beteiligungssparen (etwa Aktienfonds). Auch die <strong>Wohnungsbauprämie</strong> fördert das Bausparen mit einem Zuschuss auf die eingezahlten Beträge.</p><p>Für die Altersvorsorge gibt es geförderte Wege wie die betriebliche Altersvorsorge per Entgeltumwandlung. Welche Förderung sich lohnt, hängt von Einkommen, Familienstand und Sparziel ab. Wichtig ist vor allem: zuerst prüfen, welche „geschenkten" Beiträge zustehen, bevor man den freien Sparbetrag festlegt — diese Zuschüsse erhöhen die effektive Rendite spürbar.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Sparplan sinnvoll aufsetzen',
        punkte: [
          'Sparziel und Zeithorizont festlegen — wofür und bis wann?',
          'Realistische monatliche Rate wählen, die dauerhaft durchzuhalten ist.',
          'Dauerauftrag direkt nach dem Gehaltseingang einrichten („zuerst sparen").',
          'Erwartete Rendite konservativ ansetzen und die Inflation mitdenken.',
          'Notgroschen (etwa drei Monatsausgaben) auf dem Tagesgeld halten, bevor langfristig gespart wird.',
          'Sparrate bei Gehaltssteigerungen schrittweise erhöhen (Dynamik).',
          'Breit streuen statt auf einen einzelnen Wert zu setzen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Früh starten schlägt hohe Rate',
        text: 'Der wichtigste Hebel beim Ratensparen ist nicht die Höhe der Rate, sondern der frühe Start. Wer 100 € über 40 Jahre spart, kommt bei 3 % auf rund 92.800 € — wer dieselbe Gesamtsumme als 200 € über nur 20 Jahre einzahlt, landet bei rund 65.800 €. Gleicher Einsatz, über 27.000 € Unterschied, allein durch die längere Laufzeit. Lieber heute mit einem kleinen Betrag beginnen als auf den „perfekten" Zeitpunkt mit höherer Rate warten.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Beispielzinsen — keine Anlageberatung',
        text: 'Die hier verwendeten Zinssätze (1 %, 3 %, 5 %) sind reine Rechenannahmen zur Veranschaulichung des Zinseszinses — keine Prognose und keine Renditezusage. Tatsächliche Erträge hängen vom gewählten Produkt ab und schwanken; bei Wertpapieren sind auch Verluste möglich. Steuern (Abgeltungsteuer) und Inflation mindern das reale Ergebnis zusätzlich. Dieser Rechner liefert eine unverbindliche Modellrechnung und ersetzt keine individuelle Anlage- oder Finanzberatung.',
      },
    ],
    faq: [
      {
        frage: 'Wie viel Geld sollte man monatlich sparen?',
        antwort: 'Eine bewährte Faustregel ist die 50-30-20-Regel: 50% des Nettoeinkommens für Fixkosten, 30% für persönliche Ausgaben und 20% sparen. Bei 2.000 Euro Netto wären das 400 Euro monatlich. Wichtig ist, überhaupt anzufangen — auch kleine Beträge wie 50 Euro monatlich summieren sich dank Zinseszins über die Jahre enorm.',
      },
      {
        frage: 'Was bringt ein ETF-Sparplan mit 200 € im Monat?',
        antwort: 'Bei einer durchschnittlichen Rendite von 7% pro Jahr ergibt ein ETF-Sparplan mit 200 € monatlich nach 10 Jahren ca. 34.600 €, nach 20 Jahren ca. 104.000 € und nach 30 Jahren ca. 243.000 €. Die Einzahlungen betragen 72.000 € — der Rest sind Zinseszinsen. Nutzen Sie den Rechner, um Ihre persönlichen Werte durchzuspielen.',
      },
      {
        frage: 'Wie funktioniert der Zinseszins-Effekt?',
        antwort: 'Beim Zinseszins erhalten Sie Zinsen nicht nur auf Ihre Einzahlungen, sondern auch auf die bereits gutgeschriebenen Zinsen. Die Basis wächst jedes Jahr, wodurch die Zinsen exponentiell steigen. Nach 30 Jahren können die Zinserträge die eigenen Einzahlungen um ein Vielfaches übersteigen. Der wichtigste Faktor ist die Zeit — je früher Sie anfangen, desto stärker wirkt der Effekt.',
      },
      {
        frage: 'Welche Rendite ist realistisch?',
        antwort: 'Tagesgeld: 1–3% p.a. Festgeld: 2–4%. Breit gestreute Aktien-ETFs (z. B. MSCI World): historisch ca. 7–8% p.a. vor Inflation (ca. 5–6% real). Immobilien: ca. 3–6%. Beachten Sie: Höhere Renditen gehen mit höherem Risiko einher, und vergangene Renditen garantieren keine zukünftigen Ergebnisse.',
      },
      {
        frage: 'Ab welchem Betrag lohnt sich ein Sparplan?',
        antwort: 'Ein Sparplan lohnt sich ab jedem Betrag — viele Broker und Banken bieten ETF-Sparpläne ab 1 Euro an. Üblich sind Einstiegsbeträge von 25 oder 50 Euro monatlich. Durch den Zinseszins-Effekt summieren sich auch kleine Beträge über lange Zeiträume erheblich. 50 Euro monatlich bei 7% Rendite ergeben nach 30 Jahren über 60.000 Euro.',
      },
    ],
    quellen: [
      { titel: 'Zinseszins beim Ratensparen — Grundlagen', hinweis: 'Allgemeingültige Sparplan-/Zinseszinsformel; Endkapital = Summe der verzinsten Monatsraten. Beispielzinssätze sind Annahmen, keine Anlageberatung.' },
    ],
    affiliate: [
      { programId: 'verivox', context: 'sparplan' },
      { programId: 'cosmosdirekt', context: 'tagesgeld' },
    ],
  },
  {
    slug: 'inflationsrechner',
    letzteAktualisierung: '2026-06-17',
    titel: 'Inflationsrechner',
    beschreibung: 'Kaufkraftverlust und Preisanstieg durch Inflation berechnen — mit Jahr-für-Jahr-Tabelle.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Inflationsrechner — Kaufkraftverlust',
    metaDescription: 'Inflation berechnen ✓ Kaufkraftverlust ermitteln ✓ Preisanstieg über Jahre ✓ Mit Tabelle ✓ Kostenlos. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['inflationsrechner', 'inflation berechnen', 'kaufkraftverlust', 'preisanstieg berechnen', 'inflationsrate', 'kaufkraft rechner', 'geldentwertung'],
    icon: '📉',
    beispiel: 'Beispiel: 1.000 € bei 2% Inflation über 10 Jahre → Kaufkraft sinkt auf 820 € (Verlust: 180 €)',
    // W19-Goldstandard: inflationsrechner auf volle Tiefe (16 Bausteine, ~1.560 W),
    // Leitformat „beispielrechnung" (4× dominant) + 1 Linien-Diagramm. Formeln aus
    // lib/berechnungen/inflation.ts gespiegelt: Kaufkraft = Betrag ÷ (1+i)^n,
    // Preis = Betrag × (1+i)^n. Diagrammwerte im Code aus der Formel berechnet.
    // BEWUSST keine tagesaktuelle Inflationsquote — nur EZB-Ziel ~2 %, VPI/HVPI-Methodik
    // (Destatis) und historische Orientierung. Keine Anlageberatung. erklaerung Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Inflation ist — und wie sie Kaufkraft frisst',
        html: `<p>Inflation bezeichnet den allgemeinen, anhaltenden Anstieg des Preisniveaus für Güter und Dienstleistungen. Die Folge ist <strong>Geldentwertung</strong>: Für denselben Betrag kann man sich mit der Zeit immer weniger leisten — die <strong>Kaufkraft</strong> des Geldes sinkt.</p><p>Gemessen wird die Inflation als jährliche prozentuale Veränderung eines Preisindex. Das Tückische ist ihr <strong>schleichender, exponentieller Charakter</strong>: Auf dem Konto steht nominal weiter dieselbe Summe, doch ihr realer Wert bröckelt Jahr für Jahr. Weil sich der Effekt gewissermaßen verzinst, wirkt schon eine scheinbar kleine Rate über lange Zeiträume erheblich.</p><p>Mathematisch beschreibt eine einfache Formel den Zusammenhang: Der reale Wert eines Betrags nach mehreren Jahren ergibt sich aus Betrag ÷ (1 + Inflationsrate)^Jahre. Umgekehrt lässt sich der künftige Preis als Betrag × (1 + Inflationsrate)^Jahre berechnen. Sinkende Kaufkraft und steigende Preise sind dasselbe Phänomen aus zwei Blickwinkeln — dieser Rechner bildet beide ab.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kaufkraftverlust von 10.000 € über 10 Jahre (bei 2 %)',
        schritte: [
          { label: 'Heutiger Betrag', formel: '10.000 €', ergebnis: '10.000,00 €' },
          { label: 'Realer Wert nach 10 Jahren', formel: '10.000 € ÷ 1,02¹⁰', ergebnis: '8.203,48 €' },
          { label: 'Kaufkraftverlust', formel: '10.000 € − 8.203,48 €', ergebnis: '1.796,52 €' },
        ],
        fazit: 'Bei 2 % Inflation hat unverzinstes Geld nach 10 Jahren rund 18 % seiner Kaufkraft verloren — aus 10.000 € werden real 8.203 €. Nominell steht weiter dieselbe Summe auf dem Konto, leisten kann man sich davon aber spürbar weniger.',
      },
      {
        typ: 'diagramm',
        variante: 'linie',
        titel: 'Kaufkraft von 10.000 € im Zeitverlauf (bei 3 % Inflation)',
        daten: [
          { label: 'heute', wert: 10000, einheit: '€' },
          { label: 'nach 5 J.', wert: Math.round(10000 / Math.pow(1.03, 5)), einheit: '€' },
          { label: 'nach 10 J.', wert: Math.round(10000 / Math.pow(1.03, 10)), einheit: '€' },
          { label: 'nach 15 J.', wert: Math.round(10000 / Math.pow(1.03, 15)), einheit: '€' },
          { label: 'nach 20 J.', wert: Math.round(10000 / Math.pow(1.03, 20)), einheit: '€' },
          { label: 'nach 30 J.', wert: Math.round(10000 / Math.pow(1.03, 30)), einheit: '€' },
        ],
        fussnote: 'Realer Wert = 10.000 € ÷ 1,03^Jahre. Bei 3 % Inflation halbiert sich die Kaufkraft in gut 23 Jahren — aus 10.000 € werden nach 30 Jahren real nur noch rund 4.120 €.',
      },
      {
        typ: 'text',
        titel: 'Nominal vs. real — der entscheidende Unterschied',
        html: `<p>Wer Inflation verstehen will, muss zwei Begriffe trennen: <strong>nominal</strong> und <strong>real</strong>. Der Nominalwert ist die Zahl, die auf dem Konto, dem Preisschild oder der Gehaltsabrechnung steht. Der Realwert berücksichtigt zusätzlich die Kaufkraft — also, was man sich für diese Zahl tatsächlich leisten kann.</p><p>Ein Beispiel macht den Unterschied greifbar: Steigt das Gehalt um 2 %, während die Preise um 3 % zulegen, hat man <strong>nominal mehr, real aber weniger</strong>. Die gefühlte Gehaltserhöhung ist in Wahrheit eine Lohnkürzung. Genauso bei Sparzinsen: 2 % Zinsen bei 3 % Inflation bedeuten real einen Verlust von rund 1 % pro Jahr.</p><p>Für jede langfristige Finanzentscheidung — Altersvorsorge, Sparziel, Kreditrückzahlung — ist deshalb die <strong>reale</strong> Betrachtung entscheidend. Eine Faustformel hilft: Reale Rendite ≈ Nominalzins − Inflationsrate. Nur was über der Inflationsrate liegt, baut echte Kaufkraft auf.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gehalt +2 % bei 3 % Inflation — der reale Verlust',
        schritte: [
          { label: 'Gehalt heute', formel: '50.000 €', ergebnis: '50.000 €' },
          { label: 'Nominal nach Erhöhung (+2 %)', formel: '50.000 € × 1,02', ergebnis: '51.000 €' },
          { label: 'Preisniveau im selben Jahr (+3 %)', formel: 'Inflation 3 %', ergebnis: '× 1,03' },
          { label: 'Realer Wert des neuen Gehalts', formel: '51.000 € ÷ 1,03', ergebnis: '49.514,56 €' },
        ],
        fazit: 'Trotz 2 % mehr auf dem Papier sinkt die Kaufkraft um rund 1 % (−485 €), weil die Preise mit 3 % stärker steigen als das Gehalt. Eine nominale Erhöhung unterhalb der Inflationsrate ist real eine Lohnkürzung.',
      },
      {
        typ: 'tabelle',
        titel: 'Wann halbiert sich die Kaufkraft? (72er-Regel)',
        kopf: ['Inflationsrate', '72er-Regel (72 ÷ Rate)', 'Exakt'],
        zeilen: [
          ['1 %', '72 Jahre', '≈ 70 Jahre'],
          ['2 %', '36 Jahre', '≈ 35 Jahre'],
          ['3 %', '24 Jahre', '≈ 23,4 Jahre'],
          ['5 %', '14,4 Jahre', '≈ 14,2 Jahre'],
          ['7 %', '10,3 Jahre', '≈ 10,2 Jahre'],
          ['10 %', '7,2 Jahre', '≈ 7,3 Jahre'],
        ],
        fussnote: 'Die 72er-Regel schätzt, nach wie vielen Jahren sich die Preise verdoppeln — gleichbedeutend mit einer Halbierung der Kaufkraft. Eine Faustregel, kein exakter Wert.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Was 100 € in 30 Jahren noch wert sind (bei 2 %)',
        schritte: [
          { label: 'Heutiger Wert', formel: '100 €', ergebnis: '100,00 €' },
          { label: 'Kaufkraft nach 30 Jahren', formel: '100 € ÷ 1,02³⁰', ergebnis: '55,21 €' },
          { label: 'Kaufkraftverlust', formel: '100 € − 55,21 €', ergebnis: '44,79 €' },
        ],
        fazit: 'Selbst bei „nur" 2 % Inflation — dem EZB-Ziel — schrumpft die Kaufkraft von 100 € über eine Generation auf rund 55 €. Für die Altersvorsorge heißt das: künftige Beträge immer auf ihre reale Kaufkraft umrechnen.',
      },
      {
        typ: 'text',
        titel: 'Wie Inflation gemessen wird: Warenkorb, VPI & HVPI',
        html: `<p>Die offizielle Inflationsrate in Deutschland ermittelt das <strong>Statistische Bundesamt (Destatis)</strong> über den <strong>Verbraucherpreisindex (VPI)</strong>. Dafür wird monatlich der Preis eines repräsentativen <strong>Warenkorbs</strong> aus rund 650 Güterarten erhoben — von Lebensmitteln über Mieten und Energie bis zu Dienstleistungen wie Friseur oder Versicherung.</p><p>Jede Güterart erhält ein <strong>Gewicht</strong> entsprechend ihrem Anteil an den typischen Haushaltsausgaben (Wägungsschema). Wohnen und Energie wiegen am schwersten, weshalb Preissprünge bei Miete oder Heizung die Gesamtrate stark beeinflussen. Als Basisjahr dient aktuell 2020 = 100.</p><p>Daneben gibt es den <strong>Harmonisierten Verbraucherpreisindex (HVPI)</strong>, der nach einheitlicher EU-Methodik berechnet wird und die Grundlage für die geldpolitischen Entscheidungen der EZB bildet. VPI und HVPI unterscheiden sich leicht in Methodik und Warenkorb, liefern aber ähnliche Größenordnungen. Die jeweils aktuelle Rate veröffentlicht Destatis monatlich.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Was im Warenkorb am schwersten wiegt',
        werte: [
          { label: 'Wohnen & Energie', wert: 'ca. 32 %', hinweis: 'größter Posten: Miete, Strom, Heizung' },
          { label: 'Verkehr', wert: 'ca. 13 %', hinweis: 'Kraftstoff, Fahrzeuge, ÖPNV' },
          { label: 'Nahrungsmittel', wert: 'ca. 12 %', hinweis: 'Lebensmittel & alkoholfreie Getränke' },
          { label: 'Freizeit & Kultur', wert: 'ca. 11 %', hinweis: 'Reisen, Unterhaltung, Sport' },
          { label: 'Warenkorb-Umfang', wert: '≈ 650 Güterarten', hinweis: 'Destatis, Basisjahr 2020 = 100' },
        ],
      },
      {
        typ: 'text',
        titel: 'Deflation & Hyperinflation — warum rund 2 % als ideal gelten',
        html: `<p>Nicht jede Inflation ist schlecht — und ihr Gegenteil ist es ebenso wenig. Die Geldpolitik zielt bewusst auf eine <strong>moderate Inflation von rund 2 %</strong>, weil beide Extreme gefährlich sind.</p><p>Bei <strong>Deflation</strong> sinkt das allgemeine Preisniveau. Was zunächst gut klingt, kann eine Abwärtsspirale auslösen: Verbraucher schieben Käufe auf, weil morgen alles billiger ist, die Nachfrage bricht ein, Unternehmen senken Löhne oder entlassen — und die Preise fallen weiter. Japan kämpfte über Jahrzehnte mit dieser Stagnation.</p><p>Am anderen Ende steht die <strong>Hyperinflation</strong>, bei der Geld rasend schnell wertlos wird. Das historisch bekannteste Beispiel ist Deutschland 1923, als Preise sich teils täglich vervielfachten und Ersparnisse über Nacht verfielen. Eine niedrige, stabile und vor allem <strong>vorhersehbare</strong> Inflation um 2 % gilt deshalb als ideal: Sie lässt Löhne und Preise sich geordnet anpassen, ohne Sparer stark zu enteignen oder die Wirtschaft zu lähmen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Andersherum: Was 100 € heute in 20 Jahren kosten (bei 2,5 %)',
        schritte: [
          { label: 'Heutiger Preis', formel: '100 €', ergebnis: '100,00 €' },
          { label: 'Künftiger Preis nach 20 Jahren', formel: '100 € × 1,025²⁰', ergebnis: '163,86 €' },
          { label: 'Preisanstieg', formel: '163,86 € − 100 €', ergebnis: '63,86 €' },
        ],
        fazit: 'Was heute 100 € kostet, kostet bei 2,5 % Inflation in 20 Jahren rund 164 € — ein Aufschlag von fast 64 %. Kaufkraftverlust (Geld wird weniger wert) und Preisanstieg (Dinge werden teurer) sind zwei Seiten derselben Medaille.',
      },
      {
        typ: 'tabelle',
        titel: 'Inflation in Deutschland — historische Orientierung',
        kopf: ['Phase', 'Ungefähre Größenordnung', 'Einordnung'],
        zeilen: [
          ['1970er (Ölkrisen)', '4–7 % pro Jahr', 'erhöhte Inflation durch Energiepreise'],
          ['1990er–2010er', 'meist 1–2 % pro Jahr', 'Phase niedriger, stabiler Inflation'],
          ['frühe 2020er (Energiekrise)', 'zeitweise über 5 %', 'Energie- und Lieferketten-Schock'],
          ['langfristiger Schnitt', 'rund 2 % pro Jahr', 'entspricht dem EZB-Ziel'],
        ],
        fussnote: 'Grobe Orientierungswerte ohne tagesaktuellen Bezug — die jeweils aktuelle Rate veröffentlicht das Statistische Bundesamt (Destatis). Für Planungen sind 2–3 % pro Jahr ein üblicher Richtwert.',
      },
      {
        typ: 'text',
        titel: 'Inflation und Geldanlage — die reale Rendite zählt',
        html: `<p>Inflation trifft vor allem <strong>unverzinstes oder niedrig verzinstes Geld</strong>: Bargeld, Girokonto und schlecht verzinste Spareinlagen verlieren real Jahr für Jahr an Wert. Wer Vermögen erhalten will, muss eine Rendite erzielen, die <strong>mindestens die Inflationsrate ausgleicht</strong>.</p><p>Grundsätzlich unterscheidet man <strong>Sachwerte</strong> und <strong>Geldwerte</strong>. Sachwerte wie Immobilien, Aktien oder Rohstoffe sind an reale Güter gekoppelt und steigen tendenziell mit dem Preisniveau. Geldwerte wie Sparbuch, Tagesgeld oder klassische Anleihen lauten auf einen festen Nennbetrag und sind dadurch inflationsanfälliger.</p><p>Wichtig: Höhere reale Renditechancen gehen in der Regel mit höheren Schwankungen einher. Welche Mischung passt, hängt von Anlagehorizont, Risikotragfähigkeit und persönlichen Zielen ab. Dieser Rechner zeigt ausschließlich den rechnerischen Kaufkrafteffekt — er ist <strong>keine Anlageberatung</strong>. Für die Verzinsungsseite hilft der <a href="/finanzen/zinsrechner">Zinsrechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wer von Inflation profitiert — und wer verliert',
        html: `<p>Inflation verteilt Vermögen um — meist unbemerkt. Auf der <strong>Verliererseite</strong> stehen vor allem <strong>Sparer und Gläubiger</strong>: Wer Geld auf dem Konto oder in festverzinsten Anlagen hält, sieht dessen Kaufkraft schwinden. Auch Menschen mit festen Einkünften leiden, wenn deren Anpassung hinter der Teuerung zurückbleibt.</p><p>Auf der <strong>Gewinnerseite</strong> stehen <strong>Schuldner</strong>: Wer einen Kredit mit festem Zins abzahlt, profitiert, weil die reale Last der Schuld mit der Zeit sinkt — die zurückzuzahlende Summe bleibt nominal gleich, ist aber weniger wert. Das gilt für private Immobilienkredite ebenso wie für den Staat als größten Schuldner.</p><p>Auch <strong>Sachwertbesitzer</strong> sind tendenziell auf der Gewinnerseite, weil Immobilien, Aktien und Rohstoffe mit dem Preisniveau steigen. Diese Umverteilung erklärt, warum Inflation politisch so sensibel ist: Sie entlastet Schuldner auf Kosten von Sparern — und wirkt wie eine unsichtbare Steuer auf Bargeld.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Sparbuch real: 5.000 € bei 1 % Zins und 3 % Inflation',
        schritte: [
          { label: 'Sparguthaben heute', formel: '5.000 €', ergebnis: '5.000 €' },
          { label: 'Nominal nach 1 Jahr (+1 % Zins)', formel: '5.000 € × 1,01', ergebnis: '5.050 €' },
          { label: 'Reale Kaufkraft (Preise +3 %)', formel: '5.050 € ÷ 1,03', ergebnis: '4.902,91 €' },
          { label: 'Realer Verlust', formel: '5.000 € − 4.902,91 €', ergebnis: '− 97,09 €' },
        ],
        fazit: 'Trotz „Gewinn" von 50 € Zinsen sinkt die Kaufkraft um rund 97 € — die reale Rendite ist negativ (≈ −2 %). Liegt der Zins unter der Inflationsrate, verliert auch verzinstes Guthaben real an Wert.',
      },
      {
        typ: 'vergleich',
        titel: 'Inflationsschutz: Sachwerte vs. Geldwerte (neutrale Einordnung)',
        spalteA: 'Sachwerte',
        spalteB: 'Geldwerte',
        zeilen: [
          { kriterium: 'Beispiele', a: 'Immobilien, Aktien, Rohstoffe', b: 'Tagesgeld, Festgeld, Sparbuch, Anleihen' },
          { kriterium: 'Verhalten bei Inflation', a: 'steigen tendenziell mit dem Preisniveau', b: 'fester Nennbetrag, kaufkraftanfällig' },
          { kriterium: 'Schwankung', a: 'höher (Kursrisiko)', b: 'gering bis keine' },
          { kriterium: 'Verfügbarkeit', a: 'teils eingeschränkt (Immobilien)', b: 'meist hoch (Tagesgeld täglich)' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Kaufkraft im Blick behalten',
        punkte: [
          'Sparziele und Altersvorsorge in realen (inflationsbereinigten) Werten denken, nicht in nominalen Beträgen.',
          'Für langfristige Planungen mit einer Orientierungsrate von 2–3 % pro Jahr rechnen.',
          'Reale Rendite prüfen: Liegt der Zins über oder unter der Inflationsrate?',
          'Größere Bargeldbestände jenseits des Notgroschens kritisch hinterfragen.',
          'Breit streuen statt auf eine einzige Anlageklasse zu setzen.',
          'Die aktuelle Inflationsrate bei Bedarf direkt bei Destatis nachsehen, nicht auf Vorjahreswerte verlassen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Reale Rendite = Nominalzins − Inflation',
        text: 'Eine einfache Faustformel hilft bei jeder Anlageentscheidung: Die reale Rendite entspricht ungefähr dem Nominalzins minus der Inflationsrate. Beispiel: 3 % Zinsen bei 2 % Inflation ergeben rund 1 % realen Vermögenszuwachs. Liegt der Zins unter der Inflationsrate, verlieren Sie trotz „Gewinn" real an Kaufkraft. Erst was über der Inflationsrate liegt, baut echtes Vermögen auf — diese Schwelle sollte der Maßstab beim Vergleich von Sparangeboten sein.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'EZB-Ziel rund 2 % — keine Anlageberatung',
        text: 'Die Europäische Zentralbank strebt mittelfristig eine Inflationsrate von rund 2 % an, weil moderate Inflation als Zeichen einer stabilen Wirtschaft gilt und sowohl Deflation als auch Hyperinflation vermeidet. Die tatsächliche Rate schwankt und wird monatlich vom Statistischen Bundesamt veröffentlicht — dieser Rechner unterstellt keine tagesaktuelle Quote, sondern rechnet mit der von Ihnen gewählten Rate. Die Inhalte sind allgemeine Information und ersetzen keine individuelle Anlage- oder Finanzberatung.',
      },
    ],
    faq: [
      {
        frage: 'Was bedeutet eine Inflationsrate von 2%?',
        antwort: 'Eine Inflationsrate von 2% bedeutet, dass das allgemeine Preisniveau innerhalb eines Jahres um 2% gestiegen ist. Was heute 100 Euro kostet, kostet in einem Jahr 102 Euro. Umgekehrt verliert Ihr Geld 2% an Kaufkraft — für 100 Euro können Sie sich nur noch Waren im heutigen Wert von ca. 98 Euro leisten.',
      },
      {
        frage: 'Wie hoch ist die aktuelle Inflation in Deutschland?',
        antwort: 'Die Inflationsrate in Deutschland hat sich nach den Spitzenwerten von 6,9% (2022) und 5,9% (2023) wieder normalisiert. 2024 lag sie bei rund 2,2%. Die genauen aktuellen Zahlen veröffentlicht das Statistische Bundesamt monatlich. Die EZB strebt langfristig eine Rate von 2% an.',
      },
      {
        frage: 'Wie viel Kaufkraft verliere ich pro Jahr?',
        antwort: 'Bei 2% Inflation verlieren Sie jährlich etwa 2% Kaufkraft auf unverzinstes Geld. Das klingt wenig, summiert sich aber: Nach 10 Jahren sind es ca. 18%, nach 20 Jahren ca. 33% und nach 30 Jahren ca. 45%. Bei 3% Inflation verlieren Sie nach 10 Jahren bereits 26% Kaufkraft.',
      },
      {
        frage: 'Schützt ein Tagesgeldkonto vor Inflation?',
        antwort: 'Nur wenn der Zinssatz über der Inflationsrate liegt. Bei 2% Tagesgeldzins und 3% Inflation verlieren Sie real 1% Kaufkraft pro Jahr. In der Niedrigzinsphase (2015–2021) lag der Tagesgeldzins oft bei 0%, die Inflation aber bei 1–2% — ein garantierter Kaufkraftverlust. Aktuell bieten einige Banken wieder 2–3% Zinsen.',
      },
      {
        frage: 'Was ist die Regel von 72?',
        antwort: 'Die Regel von 72 ist eine Faustregel: Teilen Sie 72 durch die Inflationsrate, um die ungefähre Verdopplungszeit der Preise zu erhalten. Bei 2% Inflation: 72 ÷ 2 = 36 Jahre bis sich die Preise verdoppeln. Bei 3%: 24 Jahre. Bei 6%: 12 Jahre. Umgekehrt halbiert sich die Kaufkraft in derselben Zeitspanne.',
      },
    ],
    quellen: [
      { titel: 'Statistisches Bundesamt (Destatis) — Verbraucherpreisindex (VPI)', url: 'https://www.destatis.de', hinweis: 'amtliche Inflationsmessung in Deutschland, Warenkorb & Wägungsschema' },
      { titel: 'Deutsche Bundesbank / EZB — Preisstabilität', url: 'https://www.bundesbank.de', hinweis: 'mittelfristiges Inflationsziel von rund 2 %' },
    ],
  },
  {
    slug: 'gehaltsvergleich',
    letzteAktualisierung: '2026-10-21',
    titel: 'Gehaltsvergleich',
    beschreibung: 'Vergleichen Sie Ihr Gehalt mit dem Durchschnitt Ihrer Berufsgruppe, Ihres Bundeslandes und Ihrer Altersgruppe.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Gehaltsvergleich 2026 — Wo stehen Sie?',
    metaDescription: 'Gehaltsvergleich 2026: Verdienen Sie mehr oder weniger als der Durchschnitt? Nach Berufsgruppe, Bundesland und Alter vergleichen.',
    keywords: ['gehaltsvergleich', 'gehalt vergleichen', 'durchschnittsgehalt', 'gehaltscheck', 'verdiene ich genug', 'gehaltsrechner', 'gehalt deutschland', 'median gehalt', 'gehalt berufsgruppe', 'gehalt bundesland'],
    icon: '💵',
    // W187: vorher „ca. 46 % … (Median 3.641 €)“ — Median-Basis 3.600 € statt Destatis-Niveau 4.120 €
    beispiel: 'Beispiel: 3.500 € brutto als kaufmännischer Angestellter, 35–44 Jahre, in NRW → Sie verdienen mehr als ca. 32 % der Vergleichsgruppe (Median 4.166 €).',
    // W19-Goldstandard: gehaltsvergleich auf volle Tiefe (16 Bausteine, ~1.560 W), Leitformat
    // „vergleich" (4× dominant). Perzentil-/Median-Logik aus lib/berechnungen/gehaltsvergleich.ts
    // gespiegelt (adjustierterMedian = Median × Bundesland-Faktor × Alters-Faktor; Perzentil via
    // Normalverteilung). Beispielwerte aus der Lib berechnet (W187, Basis 4.120 €: 3.800 €/kaufm/NRW/35-44
    // = P40, Median 4.166 €; 3.200 €/Gesundheit/25-34: Sachsen P71 vs. Bayern P38; 3.500 €/NRW/35-44:
    // Gastronomie P74, IT P10). Median-Werte als
    // Destatis-Orientierung (Verdiensterhebung), KEINE tagesaktuelle Einzelzahl. Keine
    // individuelle Gehaltsberatung. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie man das eigene Gehalt einordnet: Median & Perzentil',
        html: `<p>Die Frage „Verdiene ich genug?" lässt sich nur im <strong>Vergleich</strong> beantworten — und zwar mit der richtigen Bezugsgröße. Ein einzelnes Durchschnittsgehalt sagt wenig aus, weil Gehälter stark nach Beruf, Region und Erfahrung streuen.</p><p>Aussagekräftiger ist das <strong>Perzentil</strong>: Es zeigt, wie viel Prozent einer Vergleichsgruppe weniger verdienen als Sie. Ein Perzentil von 70 bedeutet, dass 70 % weniger und 30 % mehr verdienen. Der <strong>Median</strong> (das 50. Perzentil) markiert die Mitte: Genau die Hälfte verdient mehr, die Hälfte weniger.</p><p>Dieser Rechner ordnet Ihr Bruttogehalt in die Verteilung Ihrer Berufsgruppe ein und gewichtet sie zusätzlich nach Bundesland und Altersgruppe. Das Gehaltsniveau stammt aus der <strong>Verdiensterhebung des Statistischen Bundesamts</strong>: Der Median aller Vollzeitbeschäftigten lag im April 2024 bei 3.978 € brutto im Monat (ohne Sonderzahlungen), fortgeschrieben auf 2025 rechnet der Rechner mit rund 4.120 €. Die Abstufung nach Beruf, Region und Alter ist ein Modell auf dieser Basis — Annäherungswerte, keine tagesaktuellen Einzelzahlen. Das Ergebnis ist eine Orientierung, kein exakter Marktpreis für genau Ihre Stelle.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Median vs. Durchschnitt — warum der Median aussagekräftiger ist',
        spalteA: 'Median (50. Perzentil)',
        spalteB: 'Arithmetischer Durchschnitt',
        zeilen: [
          { kriterium: 'Definition', a: 'Mitte: Hälfte verdient mehr, Hälfte weniger', b: 'Summe aller Gehälter ÷ Anzahl' },
          { kriterium: 'Ausreißer-Empfindlichkeit', a: 'robust — Spitzengehälter verzerren kaum', b: 'wird durch wenige Top-Gehälter nach oben gezogen' },
          { kriterium: 'Typische Lage', a: 'meist niedriger', b: 'meist höher als der Median' },
          { kriterium: 'Aussagekraft', a: 'realistisch für „die Mitte"', b: 'kann zu hoch wirken' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Was die Perzentil-Stufen bedeuten',
        werte: [
          { label: '25. Perzentil', wert: 'unteres Viertel', hinweis: '75 % verdienen mehr — eher unterdurchschnittlich' },
          { label: '50. Perzentil (Median)', wert: 'genau die Mitte', hinweis: 'Hälfte mehr, Hälfte weniger' },
          { label: '75. Perzentil', wert: 'oberes Viertel', hinweis: 'nur 25 % verdienen mehr — überdurchschnittlich' },
          { label: '90. Perzentil', wert: 'Spitzenbereich', hinweis: 'nur 10 % verdienen mehr' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Eigenes Gehalt im Perzentil verorten',
        schritte: [
          { label: 'Eingaben', formel: '3.800 € · kaufm. · NRW · 35–44 J.', ergebnis: '—' },
          // W187: vorher Median 3.400 € × 1,02 × 1,05 = 3.641 €, Perzentil 55, +159 €; P75 4.508 €, P90 5.288 €
          { label: 'Adjustierter Median (Region × Alter)', formel: '3.890 € × 1,02 × 1,05', ergebnis: '4.166 €' },
          { label: 'Einordnung in die Verteilung', formel: '3.800 € vs. Median 4.166 €', ergebnis: 'Perzentil 40' },
          { label: 'Differenz zum Median', formel: '3.800 € − 4.166 €', ergebnis: '−366 € (−8,8 %)' },
        ],
        fazit: 'Mit 3.800 € liegt dieses Beispiel im 40. Perzentil — knapp unter dem Median der Vergleichsgruppe (4.166 €), im unteren Mittelfeld. Zur Einordnung: das 75. Perzentil läge bei rund 5.156 €, das 90. bei 6.046 €.',
      },
      {
        typ: 'text',
        titel: 'Was Gehälter streut: Branche, Region, Erfahrung, Qualifikation',
        html: `<p>Dass zwei Menschen mit gleichem Job sehr unterschiedlich verdienen, hat vor allem vier Gründe:</p><p>Die <strong>Branche</strong> ist der größte Hebel. Zwischen einer gut bezahlten und einer niedrig entlohnten Branche liegen schnell 2.000 € Median-Unterschied pro Monat. Die <strong>Region</strong> wirkt fast ebenso stark: In wirtschaftsstarken West-Bundesländern und Ballungsräumen liegen die Gehälter spürbar über denen strukturschwächerer Regionen — das bekannte Ost-West- und Stadt-Land-Gefälle.</p><p>Die <strong>Berufserfahrung</strong> schlägt sich im Alter nieder: Berufseinsteiger verdienen deutlich weniger, das Gehalt steigt bis etwa Mitte 50 und sinkt danach leicht. Schließlich zählt die <strong>Qualifikation</strong> — Abschluss, Zertifikate, Führungsverantwortung und Spezialisierung verschieben den persönlichen Marktwert nach oben.</p><p>Ein fairer Vergleich berücksichtigt deshalb immer alle vier Dimensionen gleichzeitig. Wer sich nur mit dem bundesweiten Durchschnitt vergleicht, zieht fast zwangsläufig den falschen Schluss.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Branchen im Median-Vergleich (Vollzeit, brutto/Monat)',
        spalteA: 'Eher höhere Mediane',
        spalteB: 'Eher niedrigere Mediane',
        zeilen: [
          // W187: vorher Modellwerte auf Basis 3.600 € (IT 4.800, Logistik 2.900, Ingenieur 4.900, Handwerk 3.000, Recht 4.500, Gastro 2.400, Finanzen 4.200, Vertrieb 3.300)
          { kriterium: 'Technik / IT', a: 'IT & Software ~5.490 €', b: 'Logistik & Transport ~3.320 €' },
          { kriterium: 'Engineering / Bau', a: 'Ingenieurwesen ~5.610 €', b: 'Handwerk & Produktion ~3.430 €' },
          { kriterium: 'Büro / Dienstleistung', a: 'Recht & Steuern ~5.150 €', b: 'Gastronomie & Hotellerie ~2.750 €' },
          { kriterium: 'Finanz / Vertrieb', a: 'Finanzen & Versicherung ~4.810 €', b: 'Vertrieb & Verkauf ~3.780 €' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Region: das Gehaltsgefälle nach Bundesland',
        spalteA: 'Über Bundesschnitt',
        spalteB: 'Unter Bundesschnitt',
        zeilen: [
          { kriterium: 'Spitze / Schlusslicht', a: 'Hamburg +10 %', b: 'Mecklenburg-Vorp. −18 %' },
          { kriterium: 'West stark', a: 'Hessen +9 %, Baden-Württ. +8 %', b: 'Sachsen −17 %, Thüringen −18 %' },
          { kriterium: 'Bayern / NRW', a: 'Bayern +7 %, NRW +2 %', b: 'Sachsen-Anhalt −18 %' },
          { kriterium: 'Muster', a: 'Ballungsräume & West', b: 'ländlich & Ost' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gleiches Gehalt, anderes Perzentil — die Region entscheidet',
        schritte: [
          // W187: vorher Sachsen Median 2.390 € / P86, Bayern 3.082 € / P55 (Basis 3.600 €)
          { label: 'Gleiches Gehalt & Beruf', formel: '3.200 € · Gesundheit · 25–34 J.', ergebnis: '—' },
          { label: 'In Sachsen (Faktor 0,83)', formel: 'Median 2.734 €', ergebnis: 'Perzentil 71' },
          { label: 'In Bayern (Faktor 1,07)', formel: 'Median 3.525 €', ergebnis: 'Perzentil 38' },
        ],
        fazit: 'Dasselbe Bruttogehalt von 3.200 € steht in Sachsen für ein überdurchschnittliches Einkommen (71. Perzentil), in Bayern für das untere Mittelfeld (38.). Der Grund ist das regionale Median-Niveau — wer einen Umzug erwägt, muss Gehalt und Region zusammen denken.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gleiches Gehalt, andere Branche — der stärkste Hebel',
        schritte: [
          // W187: vorher Gastronomie Median 2.570 € / P89, IT 5.141 € / P15 (Basis 3.600 €)
          { label: 'Gleiches Gehalt, Region & Alter', formel: '3.500 € · NRW · 35–44 J.', ergebnis: '—' },
          { label: 'In der Gastronomie (Median 2.945 €)', formel: '3.500 € vs. 2.945 €', ergebnis: 'Perzentil 74' },
          { label: 'In der IT (Median 5.880 €)', formel: '3.500 € vs. 5.880 €', ergebnis: 'Perzentil 10' },
        ],
        fazit: 'Mit 3.500 € gehört man in der Gastronomie fast ins obere Viertel (74. Perzentil), in der IT dagegen zu den unteren zehn Prozent (10.). Dieselbe Zahl, völlig andere Einordnung — die Branche ist der stärkste einzelne Hebel beim Gehalt.',
      },
      {
        typ: 'tabelle',
        titel: 'Einflussfaktoren auf das Gehalt im Überblick',
        kopf: ['Faktor', 'Effekt auf das Gehalt', 'Hinweis'],
        zeilen: [
          // W187: vorher „bis ~2.000 €“ (schon im alten Modell 4.900 − 2.400 = 2.500 €)
          ['Branche', 'sehr stark (bis ~2.900 € Median-Differenz)', 'größter einzelner Hebel'],
          ['Region', 'stark (≈ −18 % bis +10 %)', 'Ost/West- und Stadt/Land-Gefälle'],
          ['Berufserfahrung / Alter', 'mittel bis stark', 'Einstieg −28 %, Höhepunkt 45–54 J.'],
          ['Qualifikation', 'mittel bis stark', 'Abschluss, Zertifikate, Führung'],
          ['Unternehmensgröße', 'mittel', 'Konzerne zahlen meist mehr als KMU'],
          ['Tarifbindung', 'mittel', 'Tarif oft + Sonderzahlungen, weniger AT-Spielraum'],
        ],
        fussnote: 'Alters-Faktoren im Modell: 18–24 J. ≈ 0,72; 25–34 ≈ 0,90; 35–44 ≈ 1,05; 45–54 ≈ 1,10; 55–64 ≈ 1,08. Orientierungswerte aus dem Destatis-Rahmen, keine Garantie für den Einzelfall.',
      },
      {
        typ: 'text',
        titel: 'Unternehmensgröße & Tarifbindung als Gehaltsfaktoren',
        html: `<p>Zwei Faktoren, die der reine Median oft verdeckt, sind <strong>Unternehmensgröße</strong> und <strong>Tarifbindung</strong>. Große Unternehmen und Konzerne zahlen im Schnitt spürbar mehr als kleine Betriebe — für dieselbe Tätigkeit kann der Unterschied mehrere hundert Euro im Monat betragen. Gründe sind höhere Produktivität, stärkere Tarifbindung und mehr Spielraum für Zusatzleistungen.</p><p>Die <strong>Tarifbindung</strong> selbst wirkt zweischneidig: Tariflöhne sind transparent, steigen automatisch mit jeder Tarifrunde und kommen mit verlässlichen Sonderzahlungen. Außertarifliche (AT-)Gehälter liegen beim Grundgehalt oft höher, hängen aber stärker vom Verhandlungsgeschick und von variablen Boni ab.</p><p>Für den Vergleich heißt das: Ein Tarifgehalt und ein AT-Gehalt sind nur bedingt direkt vergleichbar. Wer wechselt, sollte Sonderzahlungen, Erhöhungsautomatik und Arbeitsplatzsicherheit mit einpreisen — nicht nur die nackte Grundgehalts-Zahl.</p>`,
      },
      {
        typ: 'text',
        titel: 'Brutto, netto & der reale Vergleich',
        html: `<p>Gehaltsvergleiche laufen fast immer über das <strong>Bruttogehalt</strong> — so erhebt es auch das Statistische Bundesamt. Wer versehentlich sein Netto eingibt, landet automatisch in einem zu niedrigen Perzentil und unterschätzt die eigene Position. Maßgeblich ist die Brutto-Zeile der Abrechnung, nicht der ausgezahlte Betrag.</p><p>Für den <strong>realen</strong> Vergleich zählt aber mehr als die nackte Zahl. Zwei gleich hohe Bruttogehälter können sich netto unterscheiden — etwa durch Steuerklasse oder Kirchensteuer. Und sie können regional unterschiedlich viel wert sein: 3.500 € in München kaufen weniger als in Leipzig, weil die Lebenshaltungskosten höher liegen.</p><p>Wer ein Jobangebot in einer anderen Region prüft, sollte deshalb Gehalt, Steuerlast und Lebenshaltungskosten zusammen betrachten. Das konkrete Netto liefert der <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>, die Kaufkraft über die Zeit der <a href="/finanzen/inflationsrechner">Inflationsrechner</a>.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Gender Pay Gap & Teilzeit-Effekt (Destatis-Rahmen)',
        werte: [
          { label: 'Gender Pay Gap (unbereinigt)', wert: 'rund 16–18 %', hinweis: 'Differenz im durchschn. Bruttostundenlohn' },
          { label: 'Gender Pay Gap (bereinigt)', wert: 'rund 6 %', hinweis: 'bei vergleichbarer Tätigkeit & Qualifikation' },
          { label: 'Teilzeitquote Frauen', wert: 'deutlich höher', hinweis: 'drückt Monats- und Jahresverdienste' },
          { label: 'Faire Vergleichsbasis', wert: 'Vollzeitäquivalent', hinweis: 'nur so sind Gehälter vergleichbar' },
        ],
      },
      {
        typ: 'text',
        titel: 'Gehaltstransparenz: Was Sie über Ihren Lohn erfahren dürfen',
        html: `<p>Wer das eigene Gehalt einordnen will, hat zunehmend gesetzliche Auskunftsrechte. Das <strong>Entgelttransparenzgesetz (EntgTranspG)</strong> gibt Beschäftigten in Betrieben mit mehr als 200 Mitarbeitenden einen <strong>Auskunftsanspruch</strong>: Sie können erfragen, was Kolleginnen und Kollegen mit gleicher oder gleichwertiger Tätigkeit im Median verdienen — als Vergleichswert für eine Gruppe, nicht als Einzelgehalt.</p><p>Zusätzlich stärkt die <strong>EU-Entgelttransparenzrichtlinie</strong> die Rechte von Beschäftigten und wird derzeit in deutsches Recht umgesetzt — geplant sind unter anderem Gehaltsangaben bereits in Stellenausschreibungen und erweiterte Auskunftspflichten der Arbeitgeber.</p><p>Für den eigenen Gehaltsvergleich heißt das: Neben statistischen Median-Werten lohnt der Blick auf konkrete betriebliche Vergleichszahlen. Beides zusammen — die Marktorientierung dieses Rechners und ein interner Auskunftsanspruch — liefert die beste Grundlage für eine fundierte Gehaltsverhandlung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Tarif vs. außertariflich (AT)',
        spalteA: 'Tarifvertrag',
        spalteB: 'Außertariflich (AT)',
        zeilen: [
          { kriterium: 'Grundgehalt', a: 'feste Stufen, oft etwas niedriger', b: 'frei verhandelt, oft höher' },
          { kriterium: 'Sonderzahlungen', a: 'Urlaubs- und Weihnachtsgeld üblich', b: 'eher variabler Bonus' },
          { kriterium: 'Erhöhungen', a: 'automatisch per Tarifrunde', b: 'individuell verhandelt' },
          { kriterium: 'Transparenz', a: 'klare Eingruppierung', b: 'verhandlungsabhängig, intransparenter' },
        ],
      },
      {
        typ: 'text',
        titel: 'Gesamtvergütung: was über das Grundgehalt hinaus zählt',
        html: `<p>Ein reiner Grundgehalts-Vergleich greift in vielen Branchen zu kurz. Zur <strong>Gesamtvergütung</strong> (Total Compensation) gehören weit mehr Bausteine — und sie können 10 bis 30 % ausmachen.</p><p>Dazu zählen <strong>variable Anteile</strong> wie Bonus, Provision oder Tantieme, die vor allem im Vertrieb, in Banken und im Management ins Gewicht fallen. Hinzu kommen <strong>geldwerte Vorteile</strong>: ein Dienstwagen zur Privatnutzung, Zuschüsse zum Jobticket oder Mittagessen, vergünstigte Aktienpakete und die betriebliche Altersvorsorge per Entgeltumwandlung.</p><p>Auch <strong>Sonderzahlungen</strong> wie Urlaubs- und Weihnachtsgeld — in Tarifbranchen oft ein 13. Monatsgehalt — gehören dazu. Wer zwei Jobangebote vergleicht, sollte deshalb nicht nur auf das Bruttogrundgehalt schauen, sondern alle Bestandteile zusammenrechnen. Ein scheinbar niedrigeres Angebot mit Dienstwagen, gutem Bonus und starker Altersvorsorge kann unterm Strich attraktiver sein als ein höheres Grundgehalt ohne Extras.</p>`,
      },
      {
        typ: 'text',
        titel: 'Mehr verdienen — die wirksamsten Hebel',
        html: `<p>Ein Gehaltsvergleich ist erst der Anfang — entscheidend ist, was man daraus macht. Liegt das eigene Gehalt deutlich unter dem Median der Vergleichsgruppe, ist das ein sachliches Argument für eine <strong>Gehaltsverhandlung</strong>.</p><p>Drei Hebel wirken am stärksten: Der <strong>Jobwechsel</strong> bringt erfahrungsgemäß den größten Sprung, weil das neue Gehalt frei verhandelt statt prozentual fortgeschrieben wird. <strong>Weiterbildung und Spezialisierung</strong> verschieben die Vergleichsgruppe nach oben — wer eine gefragte Qualifikation nachweist, vergleicht sich zu Recht mit einem höheren Median. Und die <strong>Verhandlung selbst</strong> entscheidet: Wer mit konkreten Marktzahlen und Leistungsnachweisen ins Gespräch geht, erzielt im Schnitt mehr als wer nur „ein bisschen mehr" fordert.</p><p>Wichtig bleibt die Gesamtvergütung: Boni, Altersvorsorge, Dienstwagen, Homeoffice und Urlaubstage gehören in die Rechnung. Manchmal ist ein nicht-monetärer Vorteil mehr wert als die nächste Gehaltsstufe.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor der Gehaltsverhandlung',
        punkte: [
          'Eigenes Bruttogehalt als Vollzeitäquivalent ermitteln — nicht das Netto.',
          'Mit der richtigen Vergleichsgruppe matchen: Branche, Region und Altersgruppe.',
          'Eigene Position im Perzentil bestimmen (Median, 75. und 90. Perzentil als Anker).',
          'Marktzahlen schriftlich vorbereiten (Destatis, Entgeltatlas, Stellenanzeigen).',
          'Leistungen und Erfolge der letzten 12 Monate konkret belegen.',
          'Gesamtvergütung einbeziehen: Boni, bAV, Homeoffice, Urlaub, Dienstwagen.',
          'Realistische Zielspanne und ein Mindestziel vorab festlegen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Immer das Brutto-Vollzeitäquivalent vergleichen',
        text: 'Vergleichbar sind Gehälter nur als Brutto-Vollzeitäquivalent. Wer Teilzeit arbeitet, rechnet sein Gehalt zunächst auf eine volle Stelle hoch, bevor er es einordnet — sonst landet man scheinbar in einem viel zu niedrigen Perzentil. Ebenso gehört das Brutto aus der Abrechnung in den Vergleich, nicht der ausgezahlte Netto-Betrag. Und Sondervergütungen wie Boni, Weihnachts- und Urlaubsgeld oder eine Dienstwagen-Privatnutzung zählen zur Gesamtvergütung dazu — ohne sie vergleicht man Äpfel mit Birnen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Orientierungswerte — keine individuelle Gehaltsberatung',
        text: 'Die hier genutzten Median-Werte beruhen auf der Verdiensterhebung des Statistischen Bundesamts und sind Annäherungswerte für Vergleichsgruppen — keine tagesaktuellen Einzelgehälter und keine Zusage für genau Ihre Stelle. Individuelle Faktoren wie Unternehmensgröße, Tarifbindung, Qualifikation, Verhandlungsgeschick und Branchenkonjunktur können den realen Marktwert deutlich verschieben. Dieser Rechner liefert eine statistische Orientierung und ersetzt keine individuelle Gehalts- oder Karriereberatung.',
      },
    ],
    faq: [
      {
        frage: 'Woher stammen die Gehaltsdaten?',
        // W187: vorher „Verdienststrukturerhebung … jährlich aktualisiert“ (Basis war seit 2022/2023 nicht fortgeschrieben)
        antwort: 'Das Gehaltsniveau stammt aus der Verdiensterhebung des Statistischen Bundesamtes (Destatis): Der Median aller Vollzeitbeschäftigten lag im April 2024 bei 3.978 € brutto im Monat ohne Sonderzahlungen. Fortgeschrieben mit der Entwicklung des mittleren Jahresverdienstes bis 2025 (+3,7 %) rechnet der Rechner mit rund 4.120 €. Die Abstufung nach Berufsgruppe, Bundesland und Alter ist ein vereinfachtes Modell auf dieser Basis, denn Mediane in genau dieser Gruppierung veröffentlicht Destatis nicht.',
      },
      {
        frage: 'Was bedeutet das Perzentil genau?',
        antwort: 'Das Perzentil zeigt an, wie viel Prozent der Arbeitnehmer in Ihrer Vergleichsgruppe weniger verdienen als Sie. Ein Perzentil von 70 bedeutet: Sie verdienen mehr als 70% und weniger als 30% Ihrer Vergleichsgruppe.',
      },
      {
        frage: 'Warum unterscheiden sich die Gehälter je nach Bundesland?',
        antwort: 'Die regionalen Unterschiede spiegeln die wirtschaftliche Stärke, die Lebenshaltungskosten und die Branchenstruktur wider. In Ballungsräumen und westdeutschen Bundesländern sind die Gehälter in der Regel höher als in ländlichen und ostdeutschen Regionen.',
      },
      {
        frage: 'Wie genau ist der Gehaltsvergleich?',
        antwort: 'Der Vergleich gibt eine solide Orientierung auf Basis statistischer Durchschnittswerte. Individuelle Faktoren wie Unternehmensgröße, Tarifbindung, Zusatzqualifikationen oder Führungsverantwortung werden nicht berücksichtigt.',
      },
      {
        frage: 'Was kann ich tun wenn mein Gehalt unterdurchschnittlich ist?',
        antwort: 'Nutzen Sie die Daten als Grundlage für ein Gehaltsgespräch mit Ihrem Arbeitgeber. Informieren Sie sich über branchenübliche Gehälter und bereiten Sie Argumente vor (Leistung, Qualifikation, Marktvergleich). Auch ein Jobwechsel oder eine Weiterbildung können das Gehalt deutlich steigern.',
      },
    ],
    quellen: [
      // W187: konkrete Fundstellen der Median-Basis ergänzt
      { titel: 'Destatis: Der Durchschnittsmensch in Deutschland (Pressemitteilung N037, Juli 2025)', url: 'https://www.destatis.de/DE/Presse/Pressemitteilungen/2025/07/PD25_N037_12_62.html', hinweis: 'Median Bruttomonatsverdienst Vollzeit April 2024: 3.978 € ohne Sonderzahlungen' },
      { titel: 'Destatis: Mittlerer Bruttojahresverdienst lag 2025 bei 54 066 Euro (Pressemitteilung 113 vom 01.04.2026)', url: 'https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/04/PD26_113_621.html', hinweis: 'Median Vollzeit inkl. Sonderzahlungen 2025: 54.066 € (2024: 52.159 €) — Fortschreibung +3,66 %' },
      { titel: 'Statistisches Bundesamt (Destatis) — Verdiensterhebung', url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/Verdienste-Branche-Berufe/_inhalt.html', hinweis: 'Verdienste nach Branchen und Berufen (GENESIS 62361)' },
      { titel: 'Entgeltatlas der Bundesagentur für Arbeit', url: 'https://web.arbeitsagentur.de/entgeltatlas', hinweis: 'Median-Entgelte nach Beruf' },
    ],
  },
  {
    slug: 'wahrer-stundenlohn',
    letzteAktualisierung: '2026-12-26',
    titel: 'Wahrer Stundenlohn Rechner',
    beschreibung: 'Was verdienen Sie wirklich pro Stunde? Berechnen Sie Ihren wahren Stundenlohn inklusive Pendelzeit, Fahrtkosten und Überstunden.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Wahrer Stundenlohn — im Beispiel 24 % weniger',
    metaDescription: 'Wahrer Stundenlohn Rechner: Pendeln, Fahrtkosten und unbezahlte Überstunden senken Ihren realen Verdienst, im Beispiel um 24 %. Kostenlos berechnen.',
    keywords: ['wahrer stundenlohn', 'stundenlohn berechnen', 'was verdiene ich wirklich', 'netto stundenlohn', 'stundenlohn mit pendelzeit', 'echter stundenlohn', 'stundenlohn rechner', 'versteckte arbeitskosten', 'realer stundenlohn', 'pendelzeit kosten'],
    icon: '🔍',
    beispiel: 'Beispiel: 3.500 € brutto, 40h/Woche, 60 Min. Pendeln, 100 € Fahrtkosten, 8 € Essen/Tag, 3 h unbezahlte Überstunden, 30 Urlaubstage → offizieller Netto-Stundenlohn 13,46 €, wahrer Stundenlohn 10,27 €.',
    faq: [
      {
        frage: 'Wie wird das Nettogehalt berechnet?',
        antwort: 'Der Rechner nutzt dieselbe Lohnsteuer- und Sozialversicherungsberechnung wie unser Brutto-Netto-Rechner (Programmablaufplan Lohnsteuer 2026) mit festen Annahmen: Steuerklasse 1, keine Kinder, keine Kirchensteuer, gesetzlich versichert mit dem durchschnittlichen Zusatzbeitrag von 2,9 %. Der Arbeitnehmeranteil zur Sozialversicherung beträgt damit 21,75 %, bei 3.500 € brutto bleiben 2.333,25 € netto. Im Übergangsbereich (Midijob, 603,01 bis 2.000 € brutto) rechnet er mit den reduzierten Arbeitnehmerbeiträgen, beim Minijob nur mit dem Rentenbeitrag von 3,6 %. Weicht Ihre Situation ab, zum Beispiel durch Kinder, Kirchensteuer oder eine andere Steuerklasse, rechnen Sie Ihr Netto im Brutto-Netto-Rechner aus.',
      },
      {
        frage: 'Warum ist der wahre Stundenlohn so viel niedriger?',
        antwort: 'Zwei Faktoren wirken zusammen: Erstens erhöht sich die investierte Zeit durch Pendeln und Überstunden, im Standardbeispiel von 173 auf 203 Stunden im Monat (+17 %). Zweitens reduzieren Fahrtkosten, Essen und Kleidung das verfügbare Einkommen, im Beispiel um 248,67 € im Monat. Zusammen senkt das den wahren Stundenlohn im Beispiel um knapp ein Viertel, von 13,46 € auf 10,27 €. Pendeln, Essen und Überstunden zählen dabei nur an echten Arbeitstagen, nicht im Urlaub und nicht an Feiertagen.',
      },
      {
        frage: 'Zählt die Pendelzeit rechtlich als Arbeitszeit?',
        antwort: 'Nein, in Deutschland zählt die Pendelzeit grundsätzlich nicht als Arbeitszeit. Ausnahmen gelten bei Dienstreisen oder wenn der Arbeitgeber den Arbeitsort kurzfristig ändert. Trotzdem ist die Pendelzeit Zeit, die Sie für Ihren Job investieren und die Ihnen für andere Aktivitäten fehlt.',
      },
      {
        frage: 'Wie kann ich meinen wahren Stundenlohn erhöhen?',
        antwort: 'Die effektivsten Hebel sind: Homeoffice-Tage vereinbaren (spart Pendelzeit und Fahrtkosten), Überstunden konsequent erfassen und abbauen, Mittagessen von zu Hause statt Kantine, und bei Gehaltsverhandlungen die versteckten Kosten mit einbeziehen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Der wahre Stundenlohn — mehr als Gehalt ÷ Vertragsstunden',
        html: `<p>Der offizielle Stundenlohn ist schnell berechnet: Nettogehalt geteilt durch die vertraglichen Arbeitsstunden. Diese Zahl blendet aber aus, was ein Job tatsächlich an Zeit und Geld kostet. Der <strong>wahre Stundenlohn</strong> rechnet zwei Dinge gegen: die gesamte Zeit, die wirklich für den Job draufgeht — inklusive Pendeln und unbezahlter Mehrarbeit — und die Kosten, die nur entstehen, weil man arbeiten geht.</p><p>Das Ergebnis liegt fast immer spürbar unter dem offiziellen Wert und ist für viele ein Augenöffner. Die Formel lautet: wahrer Stundenlohn = (Nettogehalt − berufsbedingte Kosten) ÷ (Vertragsstunden + Pendelzeit + unbezahlte Überstunden). Sinn der Rechnung ist nicht, den eigenen Job schlechtzurechnen, sondern zwei Angebote oder Lebenssituationen ehrlich vergleichbar zu machen. Besonders aufschlussreich ist der Blick auf die Zeit: Eine Stunde, die man im Auto oder im Zug verbringt, bringt finanziell nichts, kostet aber Lebenszeit. Der wahre Stundenlohn macht diesen verborgenen Preis sichtbar und in Euro messbar. Die Zahlen auf dieser Seite sind vereinfachte Beispiele und ersetzen keine Steuerberatung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Nomineller vs. wahrer Stundenlohn',
        spalteA: 'Offizieller Stundenlohn',
        spalteB: 'Wahrer Stundenlohn',
        zeilen: [
          { kriterium: 'Einkommensbasis', a: 'Netto (oft sogar nur Brutto)', b: 'Netto minus berufsbedingte Kosten' },
          { kriterium: 'Zeitbasis', a: 'nur Vertragsstunden', b: 'plus Pendeln und unbezahlte Mehrarbeit' },
          { kriterium: 'Berufsbedingte Kosten', a: 'unberücksichtigt', b: 'abgezogen (Fahrt, Essen, Kleidung)' },
          { kriterium: 'Aussagekraft', a: 'schöngerechnet', b: 'realistischer Verdienst je Lebensstunde' },
          { kriterium: 'Im Standardbeispiel', a: '≈ 13,46 €/h', b: '≈ 10,27 €/h' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Brutto-Stundenlohn vs. Netto-Stundenlohn',
        schritte: [
          { label: 'Bruttogehalt', formel: 'monatlich', ergebnis: '3.500 €' },
          { label: 'minus Sozialabgaben (21,75 %)', formel: '3.500 € × 21,75 %', ergebnis: '− 761,25 €' },
          { label: 'minus Lohnsteuer (StKl I)', formel: 'PAP 2026, kein Soli', ergebnis: '− 405,50 €' },
          { label: 'Netto', formel: 'Brutto − SV − Steuer', ergebnis: '2.333,25 €' },
          // W184: vorher „÷ 173 h“ (2.333,25 ÷ 173 = 13,49); der Rechner teilt durch 40 × 52 ÷ 12 = 173,33 h.
          { label: 'Netto-Stundenlohn bei 40 h/Woche', formel: '2.333,25 € ÷ 173,33 h', ergebnis: '≈ 13,46 €' },
        ],
        fazit: 'Schon der Schritt von Brutto zu Netto verändert den Stundenlohn deutlich. Von 3.500 Euro brutto bleiben nach Sozialabgaben (21,75 Prozent Arbeitnehmeranteil) und 405,50 Euro Lohnsteuer in Steuerklasse I ohne Kinder und Kirchensteuer 2.333,25 Euro netto; ein Solidaritätszuschlag fällt bei diesem Gehalt nicht an. Geteilt durch rund 173 Monatsstunden (40 Stunden pro Woche) ergibt das einen Netto-Stundenlohn von etwa 13,46 Euro — der Brutto-Stundenlohn von gut 20 Euro ist also nur die halbe Wahrheit. Die genaue Steuerlast hängt von Steuerklasse, Kirchenzugehörigkeit, Kinderfreibeträgen und Bundesland ab; feste Eurobeträge lassen sich daraus nicht allgemein ableiten. Dieser Netto-Stundenlohn ist aber erst der Ausgangspunkt — der wahre Stundenlohn liegt nochmals darunter, sobald unbezahlte Zeit und berufsbedingte Kosten hinzukommen. Schon hier zeigt sich: Der Brutto-Stundenlohn taugt nicht als Maßstab fürs eigene Budget.',
      },
      {
        typ: 'text',
        titel: 'Unbezahlte Zeit frisst den Stundenlohn',
        html: `<p>Der größte Hebel beim wahren Stundenlohn ist die Zeit. Wer pendelt, investiert täglich Zeit, die weder bezahlt wird noch echte Freizeit ist. Eine halbe Stunde pro Strecke summiert sich auf rund eine Stunde am Tag und damit auf über 200 zusätzliche Stunden im Jahr — bei gleicher Bezahlung. Im Stundenlohn ausgedrückt sinkt der reale Verdienst, weil dieselbe Nettosumme nun auf mehr Stunden verteilt wird.</p><p>Ähnlich wirken <strong>unbezahlte Überstunden</strong>: Wer regelmäßig länger bleibt, ohne dass diese Zeit vergütet oder abgefeiert wird, senkt seinen effektiven Stundenlohn unmittelbar. Auch Mittagspausen, die faktisch der Erreichbarkeit dienen, oder lange Anfahrten zu wechselnden Einsatzorten zählen hierzu. Wichtig ist die ehrliche Erfassung: Nicht jede Minute am Arbeitsplatz ist produktiv, aber jede investierte Stunde gehört in die Rechnung, wenn man wissen will, was eine Stunde Lebenszeit für den Job tatsächlich einbringt. Genau diese Gesamtzeit setzt der Rechner ins Verhältnis zum Netto.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Bezahlte Arbeitszeit vs. unbezahlter Zusatzaufwand',
        spalteA: 'Wird bezahlt',
        spalteB: 'Frisst den Lohn unbemerkt',
        zeilen: [
          { kriterium: 'Zeit', a: 'vertragliche Arbeitsstunden', b: 'Pendeln, unbezahlte Überstunden, Bereitschaft' },
          { kriterium: 'Wege', a: 'Dienstreisen (meist vergütet)', b: 'täglicher Arbeitsweg' },
          { kriterium: 'Geld', a: 'Gehalt, Zulagen', b: 'Sprit, Ticket, Mittagessen, Kleidung' },
          { kriterium: 'Sichtbarkeit', a: 'steht im Vertrag', b: 'taucht nirgends auf' },
          { kriterium: 'Wirkung auf den wahren Lohn', a: 'hebt ihn', b: 'senkt ihn' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit 1 Stunde Pendeln pro Tag',
        schritte: [
          { label: 'Netto (Beispiel)', formel: 'StKl I, 2026', ergebnis: '2.333,25 €' },
          // W184: vorher „40 h × 4,33 = 173 h“; der Rechner rechnet 52 Wochen ÷ 12 Monate.
          { label: 'Vertragsstunden/Monat', formel: '40 h × 52 ÷ 12', ergebnis: '173,33 h' },
          { label: 'Pendelzeit/Monat', formel: '60 Min/Tag × 18,58 Arbeitstage', ergebnis: '+ 18,6 h' },
          { label: 'Gesamtzeit', formel: '173,33 + 18,58', ergebnis: '≈ 192 h' },
          { label: 'Lohn pro echter Stunde', formel: '2.333,25 € ÷ 192 h', ergebnis: '≈ 12,16 €' },
        ],
        fazit: 'Eine Stunde Pendeln am Tag — also je 30 Minuten pro Strecke — addiert über den Monat rund 19 unbezahlte Stunden. Die Gesamtzeit für den Job steigt damit von 173 auf etwa 192 Stunden, während das Netto gleich bleibt. Der Lohn pro tatsächlich investierter Stunde sinkt dadurch von 13,46 auf rund 12,16 Euro, ganz ohne dass Kosten berücksichtigt wären. Wer 45 Minuten pro Strecke fährt, verliert noch mehr. Das macht deutlich, warum Wohnortwahl und Arbeitsweg den realen Verdienst stärker beeinflussen als viele denken: Eine Gehaltserhöhung kann durch einen längeren Pendelweg rechnerisch teilweise aufgezehrt werden. Gerechnet wird mit 223 Arbeitstagen im Jahr, also rund 18,6 im Monat: 5 Tage × 52 Wochen, abzüglich 30 Urlaubstagen (der Standard in den meisten Tarifverträgen; gesetzlich sind es bei einer 5-Tage-Woche mindestens 20) und der 7 bundesweiten Feiertage, die 2026 auf Montag bis Freitag fallen. Im Urlaub und an Feiertagen fährt niemand zur Arbeit — bezahlt sind diese Tage trotzdem.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Unbezahlte Überstunden',
        schritte: [
          { label: 'Gesamtzeit mit Pendeln', formel: 'aus Schritt zuvor', ergebnis: '≈ 192 h' },
          { label: 'Unbezahlte Überstunden', formel: '3 h/Woche × 44,6 Arbeitswochen ÷ 12', ergebnis: '+ 11,15 h' },
          { label: 'Echte Gesamtzeit', formel: '192 + 11,15', ergebnis: '≈ 203 h' },
          { label: 'Lohn pro echter Stunde', formel: '2.333,25 € ÷ 203 h', ergebnis: '≈ 11,49 €' },
        ],
        fazit: 'Kommen drei unbezahlte Überstunden pro Woche hinzu, wächst die echte Monatszeit um weitere rund 11 Stunden auf etwa 203 Stunden — gezählt nur in den 44,6 Wochen, in denen tatsächlich gearbeitet wird. Der Lohn je investierter Stunde fällt damit auf knapp 11,50 Euro — und das immer noch vor Abzug der berufsbedingten Kosten. Unbezahlte Mehrarbeit ist besonders tückisch, weil sie oft schleichend zur Gewohnheit wird und im Gehalt überhaupt nicht auftaucht. Wer regelmäßig zwei Stunden täglich länger bleibt, arbeitet rechnerisch mehr als einen zusätzlichen unbezahlten Arbeitstag pro Woche. Für den ehrlichen Vergleich zweier Stellen ist genau diese unsichtbare Zeit entscheidend: Zwei Jobs mit identischem Gehalt können sich im wahren Stundenlohn erheblich unterscheiden. Die hier genutzten Werte stammen aus dem Standard-Beispiel des Rechners.',
      },
      {
        typ: 'vergleich',
        titel: 'Zwei Jobs, gleiches Brutto, anderer Aufwand',
        spalteA: 'Job A — nah, geregelt',
        spalteB: 'Job B — Pendeln + Mehrarbeit',
        zeilen: [
          { kriterium: 'Bruttogehalt', a: '3.500 €', b: '3.500 €' },
          { kriterium: 'Arbeitsweg', a: '10 Min je Strecke', b: '45 Min je Strecke' },
          { kriterium: 'Unbezahlte Überstunden', a: 'keine', b: '5 h/Woche' },
          { kriterium: 'Echte Wochenzeit', a: '≈ 42 h', b: '≈ 53 h' },
          { kriterium: 'Wahrer Stundenlohn', a: 'deutlich höher', b: 'deutlich niedriger' },
        ],
      },
      {
        typ: 'text',
        titel: 'Berufsbedingte Kosten gegenrechnen',
        html: `<p>Neben der Zeit kostet ein Job auch Geld — und zwar Ausgaben, die ohne den Job gar nicht anfielen. Dazu zählen <strong>Fahrtkosten</strong> (Sprit, Verschleiß, ÖPNV-Ticket), das tägliche <strong>Mittagessen</strong> oder der Coffee-to-go auswärts sowie <strong>Arbeitskleidung</strong> und deren Reinigung. Im Standardbeispiel dieses Rechners sind es knapp 250 Euro im Monat, die das verfügbare Netto schmälern.</p><p>Für den wahren Stundenlohn werden diese Kosten vom Nettogehalt abgezogen, bevor durch die Gesamtstunden geteilt wird. Ein Teil davon lässt sich über die Steuererklärung als Werbungskosten teilweise zurückholen — etwa die Entfernungspauschale für den Arbeitsweg oder Aufwendungen für typische Berufskleidung. Das mindert die Belastung, hebt sie aber selten vollständig auf, weil nur ein Teil erstattet wird und auch nur, soweit die Werbungskosten den Pauschbetrag übersteigen. In der Beispielrechnung bleiben die Kosten daher als realer Abzug stehen. Welche Posten im Einzelfall absetzbar sind, klärt die Steuererklärung — dies ist keine Steuerberatung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Fahrtkosten und Arbeitskleidung abgezogen',
        schritte: [
          { label: 'Netto (Beispiel)', formel: 'StKl I, 2026', ergebnis: '2.333,25 €' },
          { label: 'minus Fahrtkosten', formel: 'Sprit / Ticket', ergebnis: '− 100 €' },
          { label: 'minus Essen auswärts', formel: '8 €/Tag × 18,58', ergebnis: '− 148,67 €' },
          { label: 'Bereinigtes Netto', formel: '2.333,25 − 100 − 148,67', ergebnis: '2.084,58 €' },
          { label: 'Wahrer Stundenlohn', formel: '2.084,58 € ÷ 203 h', ergebnis: '≈ 10,27 €' },
        ],
        fazit: 'Zieht man die berufsbedingten Kosten ab, sinkt das verfügbare Netto im Beispiel von 2.333,25 auf 2.084,58 Euro. Geteilt durch die echte Gesamtzeit von etwa 203 Stunden bleibt ein wahrer Stundenlohn von rund 10,27 Euro — gegenüber 13,46 Euro offiziellem Netto-Stundenlohn ein Minus von knapp einem Viertel. Aus gut 20 Euro Brutto-Stundenlohn ist damit real ein einstelliger Betrag geworden. Genau dieser Wert zeigt, was eine Stunde Lebenszeit für den Job nach allen Abzügen tatsächlich einbringt. Die Einzelposten sind Beispielwerte; mit Arbeitskleidung, höheren Fahrtkosten oder mehr Pendelzeit fällt das Ergebnis noch niedriger aus. Der Rechner oben setzt Ihre eigenen Zahlen ein und vergleicht das Ergebnis zusätzlich mit dem Netto, das ein Job zum Mindestlohn mit gleicher Wochenarbeitszeit je bezahlter Stunde bringt. Im Beispiel liegt der wahre Stundenlohn mit 10,27 Euro nur 36 Cent über den 9,90 Euro eines Mindestlohn-Jobs.',
      },
      {
        typ: 'statistik',
        titel: 'Was den wahren Lohn am stärksten senkt',
        werte: [
          { label: 'Langer Arbeitsweg', wert: 'sehr hoch', hinweis: '45 Min/Strecke = über 300 unbezahlte Std/Jahr' },
          { label: 'Unbezahlte Überstunden', wert: 'hoch', hinweis: 'jede Stunde senkt den Lohn direkt' },
          { label: 'Hohe Fahrtkosten', wert: 'mittel', hinweis: 'Sprit, Verschleiß, ÖPNV-Ticket' },
          { label: 'Auswärts essen', wert: 'mittel', hinweis: 'Kantine, Bäcker, Coffee-to-go summieren sich' },
          { label: 'Teilzeit mit Fixkosten', wert: 'relativ hoch', hinweis: 'feste Wege- und Essenskosten auf weniger Stunden' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Den eigenen wahren Stundenlohn ermitteln',
        punkte: [
          'Vom Brutto zum Netto rechnen — nur das Netto kommt tatsächlich an.',
          'Die tägliche Pendelzeit (hin und zurück) über den Monat aufsummieren.',
          'Regelmäßige unbezahlte Überstunden ehrlich erfassen, nicht schönreden.',
          'Berufsbedingte Kosten zusammentragen: Fahrt, Mittagessen, Arbeitskleidung.',
          'Netto minus diese Kosten durch die echte Gesamtstundenzahl teilen.',
          'Das Ergebnis mit dem offiziellen Stundenlohn und dem Mindestlohn vergleichen.',
          'Bei Jobangeboten beide Stellen mit denselben Annahmen gegenüberstellen.',
          'Absetzbare Posten für die Steuererklärung notieren — sie holen einen Teil zurück.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Jobangebote nach dem wahren Stundenlohn vergleichen',
        text: 'Wer zwischen zwei Stellen wählt, sollte nicht nur die Bruttogehälter nebeneinanderlegen, sondern den wahren Stundenlohn. Eine Stelle mit etwas höherem Gehalt, aber langem Arbeitsweg und viel unbezahlter Mehrarbeit kann real schlechter bezahlt sein als ein nominell niedrigeres Angebot um die Ecke. Rechnen Sie beide Jobs mit denselben Annahmen durch — gleiche Steuerklasse, realistische Pendelzeit, ehrlich geschätzte Überstunden und die jeweiligen berufsbedingten Kosten. Erst dann werden die Angebote vergleichbar. Auch Faktoren wie Homeoffice-Tage, flexible Zeiten oder ein Jobticket fließen über die eingesparte Zeit und Kosten direkt in den wahren Stundenlohn ein. So trifft man eine Entscheidung, die zur eigenen Lebenszeit passt, nicht nur zur Gehaltszeile im Vertrag. Auch ein scheinbar kleiner Unterschied beim Arbeitsweg kann über ein ganzes Berufsleben Tausende Stunden ausmachen — Zeit, die kein Gehalt zurückkauft.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Beispiel-Abzüge — Steuer und SV hängen von den Eckdaten ab',
        text: 'Die Netto- und Steuerwerte auf dieser Seite gelten für Steuerklasse I ohne Kirchensteuer und Kinder, gesetzlich versichert mit durchschnittlichem Zusatzbeitrag, Stand 2026 — sie zeigen das Prinzip des wahren Stundenlohns an einem Beispiel. Ihre tatsächlichen Abzüge hängen von Steuerklasse, Kirchenzugehörigkeit, Kinderfreibeträgen, Bundesland und den genauen Sozialversicherungsbeiträgen ab. Steuersätze und Freibeträge werden zudem jährlich angepasst, sodass sich einzelne Eurobeträge von Jahr zu Jahr verschieben. Für die genaue Netto-Berechnung nutzen Sie einen Brutto-Netto-Rechner mit Ihren persönlichen Angaben. Maßgeblich für den wahren Stundenlohn ist Ihre individuelle Situation; diese Seite liefert eine Orientierung und ersetzt keine Steuerberatung.',
      },
      {
        typ: 'text',
        titel: 'So rechnet dieser Rechner',
        html: `<p><strong>Der Grundgedanke:</strong> Der offizielle Stundenlohn ist Netto geteilt durch die Vertragsstunden. Der <em>wahre</em> Stundenlohn zieht zusätzlich die unbezahlte Zeit (Pendeln, unbezahlte Überstunden) und die berufsbedingten Kosten (Fahrt, Verpflegung, Arbeitskleidung) ab — also den Aufwand, der mit dem Job verbunden ist, aber nicht vergütet wird.</p><p><strong>Netto:</strong> Der Rechner nutzt dieselbe Berechnung wie der Brutto-Netto-Rechner (Programmablaufplan Lohnsteuer 2026) mit festen Annahmen: Steuerklasse I, keine Kinder, keine Kirchensteuer, gesetzlich versichert mit durchschnittlichem Zusatzbeitrag. Weichen Ihre Eckdaten ab, rechnen Sie Ihr Netto dort aus. Das Ergebnis ist ein Denkwerkzeug, keine Lohnabrechnung und keine Steuerberatung.</p><p><strong>Bezugsgrößen 2026:</strong> gesetzlicher Mindestlohn 13,90 €, Grundfreibetrag 12.348 €, 52/12 Wochen für die bezahlten Vertragsstunden. Pendeln, Essen und Überstunden zählen nur an echten Arbeitstagen: Arbeitstage pro Woche × 52, abzüglich Urlaub und der bundesweiten Feiertage, die auf Montag bis Freitag fallen (2026: 7). Landesfeiertage zieht der Rechner nicht ab. Steuer, Sozialabgaben, Mindestlohn und Feiertage stammen immer aus demselben Rechenjahr; auf 2027 wechselt der Rechner, sobald Lohnsteuer und Sozialversicherung 2027 eingepflegt sind. Alle Eingaben — Gehalt, Stunden, Pendelzeit, Kosten, Arbeitstage und Urlaub — sind frei anpassbar; das Ergebnis wird zusätzlich mit dem Netto-Stundenlohn eines Mindestlohn-Jobs bei gleicher Wochenarbeitszeit verglichen.</p>`,
      },
    ],
    quellen: [
      { titel: '§ 1 MiLoV5: Höhe des Mindestlohns', url: 'https://www.gesetze-im-internet.de/milov5/BJNR10C0A0025.html', hinweis: 'Fünfte Mindestlohnanpassungsverordnung: 13,90 € brutto je Zeitstunde seit 01.01.2026, 14,60 € ab 01.01.2027 — der Rechner vergleicht mit dem daraus berechneten Netto je Stunde' },
      { titel: '§ 32a EStG: Einkommensteuertarif', url: 'https://www.gesetze-im-internet.de/estg/__32a.html', hinweis: 'progressiver Tarif und Grundfreibetrag 12.348 € — Grundlage der Lohnsteuer im Netto' },
      { titel: 'BMF: Programmablaufplan für den Lohnsteuerabzug 2026', url: 'https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/programmablaufplan.html', hinweis: 'Verbindliche Berechnungsvorschrift für Lohnsteuer und Solidaritätszuschlag, Grundlage des Nettos' },
      { titel: 'Destatis: Verdienste und Verdienstunterschiede', url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/_inhalt.html', hinweis: 'Verdienststatistik des Statistischen Bundesamts — Einordnung typischer Bruttoeinkommen' },
      { titel: 'Bundesagentur für Arbeit: Entgeltatlas', url: 'https://web.arbeitsagentur.de/entgeltatlas/', hinweis: 'Vergleichsverdienste nach Beruf, Region und Anforderungsniveau' },
    ],
  },
  {
    slug: 'steuererstattung-rechner',
    letzteAktualisierung: '2026-12-25',
    titel: 'Steuererstattungs-Rechner',
    beschreibung: 'Steuererstattung schätzen: Mögliche Rückzahlung vom Finanzamt anhand Ihrer Ausgaben berechnen.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Steuererstattung — Wie viel kommt zurück?',
    metaDescription: 'Steuererstattung schätzen: Pendlerpauschale, Homeoffice, Gewerkschaftsbeitrag, Handwerker und Spenden eintragen und sehen, was zurückkommt.',
    keywords: ['steuererstattung rechner', 'steuererstattung berechnen', 'steuererklärung erstattung', 'steuer zurück bekommen', 'werbungskosten absetzen', 'pendlerpauschale steuer', 'homeoffice pauschale', 'steuerersparnis berechnen', 'steuerrückzahlung', 'lohnsteuer erstattung'],
    icon: '💸',
    // W187: vorher „Werbungskosten 2.390 €, über dem Pauschbetrag 1.160 €. Bei rund 32 % Grenzsteuersatz ≈ 371 €“ (Homeoffice-Tage doppelt, Grenzsatz aus dem Brutto)
    beispiel: 'Beispiel: 40.000 € Brutto (Steuerklasse I), 25 km Pendelweg, 220 Arbeitstage, davon 50 im Homeoffice: 25 km × 170 Pendeltage × 0,38 € = 1.615 € plus 300 € Homeoffice-Pauschale = 1.915 € Werbungskosten, 685 € über dem Pauschbetrag. Bei einem geschätzten zvE von rund 30.700 € (Grenzsteuersatz rund 28 %) ≈ 193 € Erstattung.',
    faq: [
      {
        frage: 'Wie hoch ist die durchschnittliche Steuererstattung?',
        antwort: `Laut Statistischem Bundesamt bekamen Arbeitnehmer für ${STEUERERSTATTUNG_DURCHSCHNITT.steuerjahr} im Schnitt ${STEUERERSTATTUNG_DURCHSCHNITT.erstattung.toLocaleString('de-DE')} € zurück, wenn es eine Erstattung gab. Neuere Zahlen gibt es noch nicht. Von 15,2 Millionen Steuererklärungen führten 13,2 Millionen zu einer Erstattung und 1,8 Millionen zu einer Nachzahlung. Wie viel es bei Ihnen ist, hängt vor allem von den Werbungskosten ab: Wer weit pendelt oder viel im Homeoffice arbeitet, liegt eher über dem Schnitt als jemand, der nur den Pauschbetrag ansetzt.`,
      },
      {
        frage: 'Welche Kosten kann ich von der Steuer absetzen?',
        antwort: `Die wichtigsten Werbungskosten sind die Pendlerpauschale (seit 2026 einheitlich 38 ct/km ab dem ersten Kilometer, ohne eigenes Auto höchstens ${EUR0(PENDLERPAUSCHALE_MAX_OHNE_AUTO)} im Jahr), die Homeoffice-Pauschale (6 €/Tag, max. 1.260 €/Jahr), Arbeitsmittel wie Computer und Schreibtisch, Fortbildung, Fachliteratur, Berufskleidung und Kontoführung (16 € pauschal). Sie wirken nur, soweit sie zusammen über dem Pauschbetrag von 1.230 € liegen. Der Gewerkschaftsbeitrag zählt seit 2026 zusätzlich, also ab dem ersten Euro. Dazu kommen Spenden (bis 20 % des Gesamtbetrags der Einkünfte) und 20 % der Arbeitskosten für haushaltsnahe Dienstleistungen und Handwerker.`,
      },
      {
        frage: 'Wie viel bringen Handwerker und haushaltsnahe Dienstleistungen?',
        antwort: `Beides senkt die Steuer direkt um 20 % der Arbeitskosten, aber mit getrennten Höchstbeträgen (§ 35a EStG). Für Handwerker, etwa Maler, Heizungswartung oder Schornsteinfeger, sind es höchstens ${EUR0(S35A.handwerkerMax)} im Jahr, erreicht bei ${voll35a(S35A.handwerkerMax)} Arbeitskosten. Für haushaltsnahe Dienstleistungen wie Reinigungsfirma, Gartenpflege oder Umzug sind es höchstens ${EUR0(S35A.dienstleistungMax)}, erreicht bei ${voll35a(S35A.dienstleistungMax)}. Material zählt nicht mit. Sie brauchen eine Rechnung und müssen überweisen, bar bezahlte Beträge erkennt das Finanzamt nicht an. Für einen Minijob im eigenen Haushalt gibt es höchstens ${EUR0(S35A.minijobMax)}. Mehr als die Steuer, die Sie zahlen, kommt nicht zurück.`,
      },
      {
        frage: 'Bis wann muss die Steuererklärung abgegeben werden?',
        antwort: 'Pflichtveranlagte (z. B. Steuerklasse III/V) müssen bis 31. Juli des Folgejahres abgeben, mit Steuerberater bis Ende Februar des übernächsten Jahres. Wer freiwillig abgibt, hat 4 Jahre Zeit — die Steuererklärung für 2022 kann noch bis Ende 2026 eingereicht werden.',
      },
      {
        frage: 'Lohnt sich eine Steuererklärung bei Steuerklasse 1?',
        antwort: 'Ja, in den meisten Fällen. Sobald Ihre Werbungskosten über dem Pauschbetrag von 1.230 € liegen, erhalten Sie Geld zurück. Schon ab ca. 15 km Pendelweg (einfach, bei 220 Arbeitstagen) überschreiten Sie diese Grenze. Auch Homeoffice-Tage, Fortbildungen oder haushaltsnahe Dienstleistungen können die Erstattung erhöhen.',
      },
      {
        frage: 'Was ist die Homeoffice-Pauschale und wie hoch ist sie?',
        // W187: Sonderfall § 4 Abs. 5 Satz 1 Nr. 6c Satz 2 EStG ergänzt
        antwort: 'Die Homeoffice-Pauschale beträgt 6 € pro Tag, maximal 1.260 € pro Jahr (210 Tage). Sie können die Pauschale für jeden Tag geltend machen, an dem Sie überwiegend zu Hause gearbeitet und die erste Tätigkeitsstätte nicht aufgesucht haben — unabhängig davon, ob Sie ein separates Arbeitszimmer haben. An Homeoffice-Tagen entfällt deshalb die Pendlerpauschale. Ausnahme: Steht Ihnen dauerhaft kein anderer Arbeitsplatz zur Verfügung (etwa bei Lehrkräften), gibt es die Tagespauschale auch an Tagen, an denen Sie zusätzlich zur Arbeitsstätte fahren (§ 4 Abs. 5 Satz 1 Nr. 6c Satz 2 EStG).',
      },
      {
        frage: 'Steuersoftware oder Steuerberater — was ist besser?',
        antwort: 'Für einfache Steuerfälle (Gehalt, Pendlerpauschale, Homeoffice) reicht eine Steuersoftware oder das kostenlose ELSTER der Finanzverwaltung. Programme wie WISO Steuer oder smartsteuer führen Sie Schritt für Schritt. Ein Steuerberater lohnt sich bei komplexen Fällen; sein Honorar richtet sich nach der Steuerberatervergütungsverordnung. Beispiele sind Vermietung, eine selbstständige Tätigkeit oder ausländische Einkünfte.',
      },
    ],
    affiliate: [
      { programId: 'wiso', context: 'steuererstattung', variant: 'full' },
      { programId: 'smartsteuer', context: 'steuererstattung', variant: 'full' },
      { programId: 'cosmosdirekt', context: 'tagesgeld' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum es eine Steuererstattung gibt',
        html: `<p>Eine <strong>Steuererstattung</strong> entsteht, weil die monatlich vom Arbeitgeber einbehaltene <strong>Lohnsteuer nur eine Vorauszahlung</strong> auf die Einkommensteuer ist. Sie wird pauschal nach Steuerklasse berechnet und kennt die individuellen Ausgaben des Arbeitnehmers nicht. Erst die <strong>Steuererklärung</strong> bringt diese Posten ins Spiel — und weil dadurch das zu versteuernde Einkommen sinkt, war die gezahlte Lohnsteuer oft zu hoch. Die Differenz kommt als Erstattung zurück.</p><p>Die Erstattung ist damit die Brücke zwischen dem, was unterjährig <strong>gezahlt</strong> wurde (Lohnsteuer-Rechner), und dem, was am Ende tatsächlich <strong>geschuldet</strong> ist (Einkommensteuer-Rechner). Dieser Rechner schätzt, wie viel von den eingetragenen Ausgaben — Werbungskosten, Pendlerpauschale, Sonderausgaben, haushaltsnahe Dienstleistungen — als Erstattung zurückfließt. Er ersetzt keine vollständige Steuerberechnung, sondern zeigt den Erstattungs-Effekt der wichtigsten absetzbaren Posten. Wer das vollständige Netto vom Brutto wissen will, nutzt den Brutto-Netto-Rechner; hier geht es ausschließlich um den Teil, der nach Ablauf des Jahres zurückfließen kann. Genau deshalb ist die Erstattung kein „Geschenk" des Staates, sondern die Rückzahlung einer zu hohen Vorauszahlung.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Was bei einem typischen Arbeitnehmer zusammenkommt (50.000 € brutto)',
        schritte: [
          // W187: vorher 25 km × 220 Tage (Homeoffice-Tage doppelt) und 35 % Grenzsatz aus dem Brutto → 865 €
          { label: 'Pendlerpauschale', formel: '25 km × 180 Pendeltage × 0,38 € (220 Arbeitstage, davon 40 Homeoffice)', ergebnis: '1.710 €' },
          { label: 'Homeoffice-Pauschale', formel: '40 Tage × 6 €', ergebnis: '240 €' },
          { label: 'berufliche Ausgaben', formel: 'Arbeitsmittel, Fortbildung', ergebnis: '500 €' },
          { label: 'Werbungskosten gesamt', formel: '1.710 + 240 + 500', ergebnis: '2.450 €' },
          { label: 'über dem Pauschbetrag (1.230 €)', formel: '2.450 − 1.230', ergebnis: '1.220 €' },
          { label: 'Erstattung aus Werbungskosten', formel: 'ESt-Differenz bei zvE ≈ 38.700 € (Grenzsteuersatz rund 31 %)', ergebnis: '378 €' },
          { label: 'haushaltsnahe Dienstleistungen', formel: '1.000 € × 20 %', ergebnis: '200 €' },
          { label: 'Spenden', formel: '(300 € − 36 € Sonderausgaben-Pauschbetrag) × rund 31 %', ergebnis: '81 €' },
          { label: 'geschätzte Erstattung', formel: '378 + 200 + 81', ergebnis: '659 €' },
        ],
        fazit: 'Für 50.000 € Brutto (Steuerklasse I, ohne Kirchensteuer) kommen aus Arbeitsweg, Homeoffice und beruflichen Ausgaben 2.450 € Werbungskosten zusammen; die Pendlerpauschale zählt dabei nur für die 180 Tage, an denen tatsächlich gefahren wird. Davon wirkt nur der Teil über dem Pauschbetrag von 1.230 € zusätzlich — also 1.220 €. Das zu versteuernde Einkommen liegt nach Pauschbeträgen und Vorsorgepauschale bei rund 38.700 €, der Grenzsteuersatz bei rund 31 %; die Einkommensteuer sinkt dadurch um 378 €. Hinzu kommen 200 € für haushaltsnahe Dienstleistungen (20 % direkt von der Steuerschuld) und 81 € aus einer Spende von 300 €, von der nur der Teil über dem Sonderausgaben-Pauschbetrag von 36 € zusätzlich wirkt. Insgesamt schätzt der Rechner rund 659 € Erstattung. Wichtig: Das ist eine Schätzung aus den größten Posten — die genaue Höhe hängt vom Einzelfall ab und ergibt sich erst aus dem Steuerbescheid. Schon dieses Beispiel zeigt das Grundmuster: Der größte Hebel sind die Werbungskosten, sobald sie den Pauschbetrag übersteigen; haushaltsnahe Leistungen wirken zusätzlich und unabhängig vom Steuersatz. Wer keinen einzigen dieser Posten hat, bekommt dagegen nichts über den ohnehin automatischen Pauschbetrag hinaus zurück.',
      },
      {
        typ: 'text',
        titel: 'Der Hebel: Grenzsteuersatz, nicht 100 Prozent',
        html: `<p>Der häufigste Irrtum bei Absetzungen: „Was ich absetze, bekomme ich komplett zurück." Das stimmt nicht. Absetzbare Ausgaben senken das <strong>zu versteuernde Einkommen</strong> — die Erstattung beträgt deshalb nur den <strong>Grenzsteuersatz</strong> des abgesetzten Betrags, nicht 100 Prozent.</p><p>Ein Beispiel: Wer 1.000 € Werbungskosten über dem Pauschbetrag absetzt und einen Grenzsteuersatz von 34 % hat, bekommt rund 340 € zurück — nicht 1.000 €. Der Grenzsteuersatz steigt mit dem Einkommen (von 14 % knapp über dem Grundfreibetrag bis 42 %), weshalb dieselbe Ausgabe bei höherem Einkommen mehr Erstattung bringt. Eine Ausnahme bilden <strong>haushaltsnahe Dienstleistungen und Handwerkerleistungen</strong>: Sie werden mit 20 % der Arbeitskosten direkt von der Steuerschuld abgezogen, unabhängig vom Grenzsteuersatz und jeweils bis zu einem eigenen Höchstbetrag. Wie sich der Tarifverlauf insgesamt entwickelt, zeigt der Steuerprogressions-Rechner. Aus dem gleichen Grund lohnt es sich, absetzbare Ausgaben möglichst in einem Jahr zu bündeln: Wer ohnehin nahe am Pauschbetrag liegt, hebt mit zusätzlichen Posten einen größeren Anteil über die 1.230-Euro-Schwelle — und nur dieser überschießende Teil bringt überhaupt eine Erstattung. Allein der Gewerkschaftsbeitrag ist davon ausgenommen: Er zählt seit 2026 neben dem Pauschbetrag und wirkt deshalb immer in voller Höhe.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Werbungskosten 2.000 € über dem Pauschbetrag (zvE 45.000 €)',
        schritte: [
          { label: 'zu versteuerndes Einkommen', formel: '', ergebnis: '45.000 €' },
          { label: 'Werbungskosten über dem Pauschbetrag', formel: '', ergebnis: '2.000 €' },
          // W187: vorher „≈ 34 %“ / „≈ 680 €“; § 32a EStG 2026 bei 45.000 €: 33,4 %, ESt(45.000) − ESt(43.000) = 661 €
          { label: 'Grenzsteuersatz', formel: 'bei 45.000 €', ergebnis: '≈ 33 %' },
          { label: 'Erstattungseffekt', formel: 'ESt(45.000 €) − ESt(43.000 €)', ergebnis: '≈ 660 €' },
        ],
        fazit: 'Die 2.000 € abgesetzte Werbungskosten sind nicht die Erstattung — sie senken das zu versteuernde Einkommen. Zurück kommt davon ungefähr der Grenzsteuersatz, hier rund 33 %, also etwa 660 €. Bei einem geringeren Einkommen mit nur 20 % Grenzsteuersatz wären es für denselben Betrag nur rund 400 €, bei 42 % entsprechend 840 €. Das erklärt, warum sich identische Ausgaben für Gut- und Geringverdiener unterschiedlich stark auswirken. Der abgesetzte Betrag selbst muss zunächst aus eigener Tasche bezahlt worden sein; die Erstattung ist nur die anteilige Steuerentlastung darauf.',
      },
      {
        typ: 'tabelle',
        titel: 'Häufige erstattungswirksame Posten (Stand 2026)',
        kopf: ['Posten', 'Höhe / Regel', 'Wirkung'],
        zeilen: [
          ['Arbeitnehmer-Pauschbetrag', '1.230 €/Jahr', 'automatisch, ohne Nachweis'],
          ['Pendlerpauschale', `0,38 €/km ab km 1, ohne eigenes Auto max. ${EUR0(PENDLERPAUSCHALE_MAX_OHNE_AUTO)}`, 'Werbungskosten × Grenzsteuersatz'],
          ['Homeoffice-Pauschale', '6 €/Tag, max. 1.260 €', 'Werbungskosten × Grenzsteuersatz'],
          ['Arbeitsmittel, Fortbildung', 'in tatsächlicher Höhe', 'Werbungskosten × Grenzsteuersatz'],
          ['Gewerkschaftsbeitrag', 'in tatsächlicher Höhe, seit 2026', 'zusätzlich zum Pauschbetrag × Grenzsteuersatz'],
          ['Spenden', 'bis 20 % des Gesamtbetrags der Einkünfte', 'Sonderausgaben × Grenzsteuersatz'],
          ['Haushaltsnahe Dienstleistungen', `20 % der Arbeitskosten, max. ${EUR0(S35A.dienstleistungMax)}`, 'direkt von der Steuerschuld'],
          ['Handwerkerleistungen', `20 % der Arbeitskosten, max. ${EUR0(S35A.handwerkerMax)}`, 'direkt von der Steuerschuld'],
          ['Minijob im Haushalt', `20 % der Kosten, max. ${EUR0(S35A.minijobMax)}`, 'direkt von der Steuerschuld'],
        ],
        // W187: Sonderfall § 4 Abs. 5 Satz 1 Nr. 6c Satz 2 EStG ergänzt
        fussnote: 'Stand 2026. Werbungskosten und Sonderausgaben senken das zu versteuernde Einkommen — die Erstattung entspricht dem Grenzsteuersatz des Betrags. Werbungskosten wirken nur, soweit sie über dem Arbeitnehmer-Pauschbetrag von 1.230 € liegen; der Gewerkschaftsbeitrag zählt daneben (§ 9a Satz 3 EStG). Haushaltsnahe Dienstleistungen und Handwerkerleistungen werden direkt von der Steuerschuld abgezogen, jede Gruppe bis zu ihrem eigenen Höchstbetrag, nur mit Rechnung und Überweisung. An Homeoffice-Tagen entfällt die Pendlerpauschale für denselben Tag — beide lassen sich nicht doppelt für einen Kalendertag ansetzen (Ausnahme: dauerhaft kein anderer Arbeitsplatz, § 4 Abs. 5 Satz 1 Nr. 6c Satz 2 EStG).',
      },
      {
        typ: 'statistik',
        titel: 'Steuererstattung in Zahlen (2026)',
        werte: [
          { label: 'Arbeitnehmer-Pauschbetrag', wert: '1.230 €', hinweis: 'wird automatisch abgezogen' },
          { label: 'Pendlerpauschale', wert: '0,38 €/km', hinweis: 'ab dem ersten Kilometer' },
          { label: 'Homeoffice-Pauschale', wert: '6 €/Tag', hinweis: 'maximal 1.260 € im Jahr' },
          { label: 'Ø Erstattung (Destatis)', wert: `${STEUERERSTATTUNG_DURCHSCHNITT.erstattung.toLocaleString('de-DE')} €`, hinweis: `für ${STEUERERSTATTUNG_DURCHSCHNITT.steuerjahr}, wenn es eine Erstattung gab` },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Pendlerpauschale: 30 km Arbeitsweg',
        schritte: [
          { label: 'Entfernung (einfach)', formel: '', ergebnis: '30 km' },
          // W187: vorher „1.278 × 34 % (bei 45.000 €) ≈ 435 €“; ESt(45.000) − ESt(43.722) = 424 €
          { label: 'Arbeitstage mit Fahrt (ohne Homeoffice)', formel: '', ergebnis: '220' },
          { label: 'Pendlerpauschale', formel: '30 × 220 × 0,38 €', ergebnis: '2.508 €' },
          { label: 'über dem Pauschbetrag (1.230 €)', formel: '2.508 − 1.230', ergebnis: '1.278 €' },
          { label: 'Erstattung', formel: '1.278 € bei zvE 45.000 € (rund 33 %)', ergebnis: '≈ 424 €' },
        ],
        fazit: 'Allein der Arbeitsweg von 30 km bringt bei 220 Tagen mit Fahrt 2.508 € Werbungskosten — deutlich mehr als der Pauschbetrag von 1.230 €. Nur der überschießende Teil von 1.278 € wirkt zusätzlich; bei rund 33 % Grenzsteuersatz fließen davon etwa 424 € zurück. Faustregel: Ab etwa 15 km einfacher Strecke übersteigt die Pendlerpauschale bei 220 Tagen bereits den Pauschbetrag, sodass sich die Steuererklärung allein deswegen lohnt. Maßgeblich ist die kürzeste Straßenverbindung; eine längere Strecke zählt nur, wenn sie offensichtlich verkehrsgünstiger und regelmäßig genutzt wird. Für reine Homeoffice-Tage gibt es dagegen keine Pendlerpauschale, sondern die separate Homeoffice-Pauschale.',
      },
      {
        typ: 'text',
        titel: 'Was die Erstattung mindert oder aufhebt',
        html: `<p>Nicht jede Steuererklärung endet mit einer Erstattung — manchmal droht eine <strong>Nachzahlung</strong>. Häufigster Grund ist die Steuerklassen-Kombination <strong>III/V</strong>: Hier wird unterjährig oft zu wenig Lohnsteuer einbehalten, sodass das Finanzamt nachfordert. Auch <strong>Nebeneinkünfte</strong> über 410 € im Jahr (etwa aus Vermietung), mehrere gleichzeitige Arbeitsverhältnisse oder Lohnersatzleistungen können die Erstattung verringern oder in eine Nachzahlung drehen.</p><p>Lohnersatzleistungen wie Eltern- oder Arbeitslosengeld sind zwar steuerfrei, erhöhen aber über den <strong>Progressionsvorbehalt</strong> den Steuersatz auf das übrige Einkommen — das schmälert die Erstattung. Wer in der Kombination III/V veranlagt wird, sollte eine mögliche Nachzahlung von vornherein einplanen; welche Kombination am besten passt, zeigt der Steuerklassen-Vergleich-Rechner. Eine Nachzahlung bedeutet aber nie, dass die Steuererklärung „ein Fehler" war — sie korrigiert nur einen zu niedrigen unterjährigen Abzug. Bei freiwilliger Abgabe gibt es zudem eine Absicherung: Droht wider Erwarten eine Nachzahlung, lässt sich der Antrag in vielen Fällen noch zurücknehmen. Pflichtveranlagte haben diese Möglichkeit nicht — für sie ist die Abgabe verbindlich, unabhängig vom Ergebnis.</p>`,
      },
      {
        typ: 'text',
        titel: 'Pflicht oder freiwillig — und welche Fristen gelten',
        html: `<p>Ob eine Steuererklärung <strong>Pflicht</strong> ist, hängt vom Einzelfall ab: Pflichtveranlagt sind unter anderem Paare mit Steuerklasse III/V, Arbeitnehmer mit Nebeneinkünften über 410 € oder mehreren Arbeitgebern und Bezieher höherer Lohnersatzleistungen. Für sie gilt für das Steuerjahr 2025 die Abgabefrist <strong>31. Juli 2026</strong>; mit Steuerberatung oder Lohnsteuerhilfeverein verlängert sie sich bis Ende Februar 2027.</p><p>Wer nicht verpflichtet ist, gibt <strong>freiwillig</strong> ab — und hat dafür vier Jahre Zeit. Die Erklärung für 2022 kann also noch bis Ende 2026 eingereicht werden. Gerade bei freiwilliger Abgabe lohnt sich der Blick zurück: Wer in den Vorjahren absetzbare Kosten hatte, kann sich die zu viel gezahlte Lohnsteuer rückwirkend zurückholen. Eingereicht wird heute fast vollständig online über ELSTER, das amtliche Portal der Finanzverwaltung. Die Vier-Jahres-Frist läuft jeweils zum Jahresende ab — für 2022 also am 31. Dezember 2026. Wer mehrere Jahre nachholen möchte, sollte die ältesten zuerst angehen, bevor sie verfallen; jedes Jahr wird dabei getrennt veranlagt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was die Erstattung erhöht — diese Belege sammeln',
        punkte: [
          'Werbungskosten über dem Pauschbetrag von 1.230 € — nur der überschießende Teil wirkt zusätzlich.',
          // W187: vorher „Entfernung × Arbeitstage“
          'Pendlerpauschale: volle Entfernungskilometer × Tage mit Fahrt zur Arbeit × 0,38 € (ab dem ersten Kilometer, Stand 2026); Homeoffice-Tage zählen nicht mit.',
          'Homeoffice-Pauschale: 6 € je Tag, bis zu 1.260 € im Jahr.',
          'Arbeitsmittel, Fortbildung, Fachliteratur und Bewerbungskosten in tatsächlicher Höhe.',
          'Gewerkschaftsbeitrag: zählt seit 2026 zusätzlich zum Pauschbetrag, auch wenn die übrigen Werbungskosten darunter bleiben.',
          'Sonderausgaben wie Spenden — wirken mit dem persönlichen Grenzsteuersatz.',
          `Haushaltsnahe Dienstleistungen: 20 % der Arbeitskosten, höchstens ${EUR0(S35A.dienstleistungMax)} im Jahr. Rechnung und Kontoauszug aufheben.`,
          `Handwerkerleistungen: 20 % der Arbeitskosten, höchstens ${EUR0(S35A.handwerkerMax)} im Jahr. Arbeitskosten auf der Rechnung getrennt vom Material ausweisen lassen.`,
          'Außergewöhnliche Belastungen (z. B. Krankheitskosten) oberhalb der zumutbaren Eigenbelastung.',
          'Belege das ganze Jahr über sammeln — auch kleine Beträge summieren sich.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Auch ohne Pflicht lohnt sich die Erklärung oft',
        text: `Viele Arbeitnehmer verschenken Geld, weil sie keine Steuererklärung abgeben. Wer für ${STEUERERSTATTUNG_DURCHSCHNITT.steuerjahr} eine Erstattung bekam, erhielt im Schnitt ${STEUERERSTATTUNG_DURCHSCHNITT.erstattung.toLocaleString('de-DE')} € zurück (Statistisches Bundesamt) — eine Garantie ist das aber nicht, die Höhe hängt komplett vom Einzelfall ab. Besonders lohnend ist die Abgabe bei langem Arbeitsweg, vielen Homeoffice-Tagen, Fortbildungskosten oder haushaltsnahen Dienstleistungen. Da freiwillig Abgebende vier Jahre rückwirkend einreichen können, lässt sich die Erstattung auch für zurückliegende Jahre noch holen. Wer unsicher ist, ob sich der Aufwand lohnt, gibt einfach die größten Posten in diesen Rechner ein. Steuersoftware und das kostenlose ELSTER führen Schritt für Schritt durch die Erklärung und übernehmen viele Angaben, die dem Finanzamt schon vorliegen.`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Schätzung — keine Steuerberatung',
        // W187: vorher „Insbesondere der Grenzsteuersatz ist hier vereinfacht aus dem Bruttoeinkommen abgeleitet …“
        text: 'Dieser Rechner liefert eine grobe Schätzung der möglichen Erstattung auf Basis der wichtigsten absetzbaren Posten und des Einkommensteuertarifs 2026 (Pendlerpauschale 0,38 €/km, Arbeitnehmer-Pauschbetrag 1.230 €). Der tatsächliche Betrag hängt von vielen individuellen Faktoren ab, die hier nicht abgebildet sind — etwa weiteren Einkünften, der genauen Steuerklasse oder dem Familienstand. Es handelt sich um keine verbindliche Berechnung und keine Steuerberatung. Die exakte Erstattung ergibt sich erst aus dem Steuerbescheid. Das zu versteuernde Einkommen schätzt der Rechner aus dem Brutto (Arbeitnehmer- und Sonderausgaben-Pauschbetrag, Vorsorgepauschale wie beim Lohnsteuerabzug); die Erstattung ist die Differenz der Einkommensteuer mit und ohne die eingetragenen Posten, ohne Soli und Kirchensteuer. Bei weiteren Einkünften oder abweichenden Vorsorgeaufwendungen können zvE und Steuersatz abweichen. Die amtliche Berechnung und Abgabe erfolgt über den BMF-Steuerrechner (bmf-steuerrechner.de) und ELSTER; bei komplexen Fällen helfen Steuerberatung oder Lohnsteuerhilfeverein.',
      },
    ],
    quellen: [
      { titel: '§ 9 EStG — Werbungskosten / Entfernungspauschale', url: 'https://www.gesetze-im-internet.de/estg/__9.html', hinweis: 'Werbungskosten, Arbeitnehmer-Pauschbetrag und Entfernungspauschale (0,38 €/km, Stand 2026).' },
      { titel: '§ 4 Abs. 5 Satz 1 Nr. 6c EStG — Tagespauschale (Homeoffice)', url: 'https://www.gesetze-im-internet.de/estg/__4.html', hinweis: '6 € je Homeoffice-Tag ohne Aufsuchen der ersten Tätigkeitsstätte, höchstens 1.260 €; Satz 2: Sonderfall ohne anderen Arbeitsplatz.' },
      { titel: '§ 9a EStG — Pauschbeträge für Werbungskosten', url: 'https://www.gesetze-im-internet.de/estg/__9a.html', hinweis: 'Arbeitnehmer-Pauschbetrag 1.230 €; Satz 3: Gewerkschaftsbeiträge zählen neben dem Pauschbetrag (seit 2026).' },
      { titel: '§ 35a EStG — haushaltsnahe Dienstleistungen und Handwerkerleistungen', url: 'https://www.gesetze-im-internet.de/estg/__35a.html', hinweis: `20 % der Arbeitskosten, höchstens ${EUR0(S35A.dienstleistungMax)} (Abs. 2) und ${EUR0(S35A.handwerkerMax)} (Abs. 3) im Jahr; Rechnung und Überweisung nach Abs. 5.` },
      { titel: '§ 10b EStG — Spenden', url: 'https://www.gesetze-im-internet.de/estg/__10b.html', hinweis: 'Abzug bis 20 % des Gesamtbetrags der Einkünfte, Übertrag des Rests.' },
      { titel: '§ 46 EStG — Veranlagung bei Lohneinkünften', url: 'https://www.gesetze-im-internet.de/estg/__46.html', hinweis: 'Pflicht- und Antragsveranlagung von Arbeitnehmern; Fristen und 410-€-Grenze.' },
      { titel: 'BMF — amtlicher Steuerrechner / ELSTER', url: 'https://www.bmf-steuerrechner.de', hinweis: 'Offizielle Berechnung; Abgabe der Steuererklärung über ELSTER (elster.de).' },
      { titel: 'Statistisches Bundesamt: durchschnittliche Steuererstattung', url: 'https://www.destatis.de/DE/Themen/Staat/Steuern/Lohnsteuer-Einkommensteuer/im-fokus-steuererklaerung.html', hinweis: 'Arbeitnehmer mit Steuererklärung für 2022, Stand 10. Juni 2026.' },
    ],
  },
  {
    slug: 'kreditrechner',
    letzteAktualisierung: '2026-10-20',
    quellen: [
      { titel: '§ 6 PAngV: Effektiver Jahreszins (Pflichtangabe für Verbraucherkredite)', url: 'https://www.gesetze-im-internet.de/pangv_2022/__6.html' },
      { titel: '§ 6a PAngV: Repräsentatives Beispiel (Zweidrittelzins)', url: 'https://www.gesetze-im-internet.de/pangv_2022/__6a.html' },
      { titel: '§§ 491 ff. BGB: Verbraucherdarlehensvertrag', url: 'https://www.gesetze-im-internet.de/bgb/__491.html' },
      { titel: 'Deutsche Bundesbank: MFI-Zinsstatistik (Konsumentenkredite, Neugeschäft)', hinweis: 'Durchschnittszinsen für Ratenkredite, Stand 2026 — bonitätsabhängige Spanne, nur zur Orientierung.' },
    ],
    titel: 'Kreditrechner',
    beschreibung: 'Kreditrate, Gesamtkosten und Tilgungsplan berechnen — für Ratenkredite, Autokredite und Konsumkredite.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Kreditrechner — Rate & Gesamtkosten',
    metaDescription: 'Kreditrate berechnen: Monatsrate, Gesamtkosten und Tilgungsplan für Ihren Kredit ✓ Sondertilgung ✓ Effektiver Jahreszins ✓ KI-Erklärung.',
    keywords: ['kreditrechner', 'kreditrate berechnen', 'tilgungsrechner', 'kredit berechnen', 'annuitätenrechner', 'ratenkreditrechner'],
    icon: '🏦',
    beispiel: '10.000 € Kredit bei 5,9% Sollzins auf 60 Monate → Monatsrate: 192,86 €, Gesamtzins: ca. 1.572 €',
    // contentBloecke (W19): eigenständiges „Kosten-Mechanik-Leitformat" — prägend
    // statistik (Zinsniveau 2026) + ZWEI Tabellen (Tilgungsplan-Auszug + Bonität-
    // Zinsspanne), kein vergleich, kein Diagramm. Beispielwerte aus
    // berechneKredit(20.000 €, 6 % Sollzins, 72 Monate): Rate 331,46 €, Gesamtzins
    // 3.864,96 €, Effektiv 6,17 %; Bonität-Raten (5/7/10 % Soll) ebenfalls aus der Lib.
    // YMYL-Finanz: keine Kreditberatung/Empfehlung, Zinswerte als Spanne mit Stichtag.
    // Rechtsstand: PAngV §§ 6/6a, CCD II ab 20.11.2026, Stand 06/2026.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie ein Ratenkredit funktioniert',
        html: `<p>Ein Ratenkredit (auch Konsumenten- oder Annuitätenkredit) wird in <strong>gleichbleibenden Monatsraten</strong> zurückgezahlt. Jede Rate besteht aus zwei Teilen: einem <strong>Zinsanteil</strong> und einem <strong>Tilgungsanteil</strong>. Der Zins wird immer auf die noch offene Restschuld berechnet — und weil diese Restschuld mit jeder Rate kleiner wird, sinkt der Zinsanteil von Monat zu Monat. Da die Gesamtrate aber konstant bleibt, steigt im Gegenzug der Tilgungsanteil. Man spricht deshalb von einer <strong>Annuität</strong>: gleiche Rate außen, sich verschiebende Zusammensetzung innen.</p><p>Am Anfang der Laufzeit ist die Rate also zinslastig, gegen Ende fast reine Tilgung. Dieses Prinzip erklärt zwei wichtige Effekte: Erstens baut man zu Beginn die Schuld nur langsam ab. Zweitens lohnt sich eine vorzeitige Rückzahlung in den ersten Jahren besonders, weil dann noch viel Zins auf einer hohen Restschuld läuft.</p><p>Drei Größen bestimmen die Rate: die <strong>Kreditsumme</strong>, der <strong>Zinssatz</strong> und die <strong>Laufzeit</strong>. Verändert man eine davon, ändern sich Rate und Gesamtkosten. Eine längere Laufzeit senkt die Monatsrate, erhöht aber die gesamten Zinskosten — ein Zielkonflikt, den der Rechner sichtbar macht. Genau dafür ist er gedacht: verschiedene Kombinationen aus Summe, Zins und Laufzeit durchspielen und die Auswirkungen auf Rate und Gesamtkosten vergleichen.</p><p>Der klassische Ratenkredit ist ein <strong>unbesicherter</strong> Kredit zur freien Verwendung: Anders als bei einer Immobilienfinanzierung dient keine Sicherheit wie ein Grundstück als Pfand, weshalb die Zinsen höher liegen als beim Baukredit. Einen <strong>zweckgebundenen</strong> Kredit (etwa einen Autokredit) gibt es oft günstiger, weil das finanzierte Objekt als Sicherheit dient. Verbraucherkredite unterliegen besonderen Schutzregeln der §§ 491 ff. BGB — dazu gehören ein vorvertragliches Informationsblatt nach europäischem Standard, ein <strong>14-tägiges Widerrufsrecht</strong> und das Recht auf jederzeitige vorzeitige Rückzahlung. Diese Regeln gelten unabhängig davon, bei welcher Bank der Kredit abgeschlossen wird.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kreditzinsen 2026 im Überblick',
        werte: [
          { label: 'Marktdurchschnitt Ratenkredit', wert: '~6–8,5 %', hinweis: 'Effektivzins p.a. (Bundesbank-Neugeschäft)' },
          { label: 'Bonitätsspanne', wert: '3,9–9,9 %', hinweis: 'Top-Bonität bis schwache Bonität' },
          { label: 'EZB-Leitzins', wert: '2,0–2,15 %', hinweis: 'Stand 2026, beeinflusst das Zinsniveau' },
          { label: 'Faustregel Rate', wert: '≤ 35 %', hinweis: 'des verfügbaren Nettoeinkommens (nur Orientierung)' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rate und Gesamtkosten bei 20.000 €',
        schritte: [
          { label: 'Kreditsumme 20.000 €, Sollzins 6 % p.a., Laufzeit 72 Monate', formel: 'Monatszins = 6 % ÷ 12', ergebnis: '0,5 % pro Monat' },
          { label: 'Annuität (Monatsrate) nach der Annuitätenformel', formel: '20.000 € × 0,005 × 1,005^72 ÷ (1,005^72 − 1)', ergebnis: '331,46 €' },
          { label: 'Gesamtkosten über die Laufzeit', formel: '331,46 € × 72', ergebnis: '23.864,96 €' },
          { label: 'Gesamtzins (Kosten des Kredits)', formel: '23.864,96 € − 20.000 €', ergebnis: '3.864,96 €' },
        ],
        fazit: 'Die Monatsrate beträgt 331,46 €, über sechs Jahre fallen rund 3.865 € Zinsen an. Der Sollzins von 6 % entspricht hier einem Effektivzins von 6,17 % (durch die monatliche Verzinsung). Belastbar vergleichbar ist immer nur der Effektivzins — warum, erklärt der übernächste Abschnitt. Zur Einordnung: Bei gleicher Summe und Laufzeit, aber 5 % statt 6 % Sollzins läge die Rate bei rund 322 € und der Gesamtzins bei nur etwa 3.190 € — schon ein Prozentpunkt weniger spart hier über 670 €.',
      },
      {
        typ: 'tabelle',
        titel: 'So entwickelt sich der Tilgungsplan',
        kopf: ['Zeitpunkt', 'Zinsanteil / Monat', 'Tilgungsanteil / Monat', 'Restschuld'],
        zeilen: [
          ['Monat 1', '100,00 €', '231,46 €', '19.768,54 €'],
          ['Monat 12', '86,95 €', '244,51 €', '17.144,84 €'],
          ['Monat 24', '71,87 €', '259,59 €', '14.113,58 €'],
          ['Monat 36', '55,85 €', '275,60 €', '10.895,35 €'],
          ['Monat 48', '38,86 €', '292,60 €', '7.478,64 €'],
          ['Monat 60', '20,81 €', '310,65 €', '3.851,19 €'],
          ['Monat 72', '1,65 €', '329,81 €', '0,00 €'],
        ],
        fussnote: 'Beispiel 20.000 € / 6 % Sollzins / 72 Monate, Monatsrate konstant 331,46 €. Gut sichtbar: Am Anfang ist die Rate zinslastig, am Ende fast reine Tilgung.',
      },
      {
        typ: 'text',
        titel: 'Sollzins, Effektivzins und der Zweidrittelzins',
        html: `<p>Beim Vergleich von Krediten führt kein Weg am Unterschied zwischen Sollzins und Effektivzins vorbei. Der <strong>Sollzins</strong> (auch Nominalzins) ist der reine Zins auf die Kreditsumme. Der <strong>Effektivzins</strong> rechnet zusätzlich alle preisbestimmenden Nebenkosten ein — etwa die Art der Verzinsung und Auszahlung — und ist nach <strong>§ 6 PAngV</strong> die gesetzlich vorgeschriebene Vergleichsgröße. Nur der Effektivzins ist belastbar; vergleichen Sie deshalb immer <strong>Effektiv gegen Effektiv</strong>, nie Sollzins gegen Effektivzins.</p><p>Vorsicht bei beworbenen „ab"-Zinsen: Das sind Tiefstzinsen, die nur Kunden mit Top-Bonität erhalten (oft nur 1–10 % der Antragsteller). Aussagekräftiger ist der <strong>Zweidrittelzins</strong> nach <strong>§ 6a PAngV</strong> — der repräsentative Effektivzins, den mindestens zwei Drittel der Kunden tatsächlich bekommen. Seriöse Anbieter müssen ihn neben dem „ab"-Zins angeben. Wer Angebote vergleicht, sollte deshalb auf den Zweidrittelzins schauen, nicht auf die Lockzahl in der Werbung.</p><p>Ein weiterer Posten, der den effektiven Preis treibt, ist die häufig mitangebotene <strong>Restschuldversicherung</strong> (RSV). Sie soll die Raten bei Arbeitslosigkeit, Krankheit oder Tod absichern, ist aber oft teuer und nicht verpflichtend. Wird ihre Prämie in die Kreditsumme eingerechnet, verteuert das den realen Kreditpreis spürbar — und seit der Rechtsprechung muss sie unter bestimmten Voraussetzungen in den Effektivzins einfließen. Prüfen Sie ein RSV-Angebot deshalb getrennt vom Kredit und rechnen Sie aus, ob der Schutz seinen Preis wert ist. Im Zweifel hilft ein Vergleich des Effektivzinses mit und ohne Versicherung, ergänzt um die Frage, ob bestehende Versicherungen (etwa eine Berufsunfähigkeits- oder Risikolebensversicherung) das gleiche Risiko nicht ohnehin schon abdecken.</p>`,
      },
      {
        typ: 'text',
        titel: 'Bonität und Schufa: was den Zins bestimmt',
        html: `<p>Welchen Zins eine Bank anbietet, hängt vor allem von der <strong>Bonität</strong> ab — also der Einschätzung, wie wahrscheinlich der Kredit zuverlässig zurückgezahlt wird. In sie fließen der Schufa-Score, das regelmäßige Einkommen, die Beschäftigungssituation und bereits bestehende Verpflichtungen ein. Vereinfacht gilt: gute Bonität führt zu Zinsen um die 5 %, schwächere Bonität zu 9 % und mehr. Deshalb ist der individuelle Zins erst nach einer Prüfung bekannt — pauschale Angaben sind immer nur Orientierung.</p><p>Wichtig ist der Unterschied zwischen zwei Anfragearten: Eine <strong>Konditionsanfrage</strong> („Anfrage Kreditkonditionen") ist <strong>Schufa-neutral</strong> — sie taucht nur für Sie selbst auf, beeinflusst den Score nicht und wird nach zwölf Monaten gelöscht. So lassen sich mehrere Angebote gefahrlos einholen. Eine echte <strong>Kreditanfrage</strong> dagegen wird vermerkt und kann den Score kurzfristig beeinflussen. Vergleichen Sie deshalb zuerst über Konditionsanfragen und stellen Sie die verbindliche Kreditanfrage erst beim ausgewählten Angebot.</p><p>Den eigenen Schufa-Score kann man einmal jährlich kostenlos einsehen (Datenkopie nach Art. 15 DSGVO) und vorab prüfen. Häufige Gründe für einen schwächeren Score sind alte, nicht gelöschte Einträge, viele parallel laufende Verträge oder ungenutzte, aber offene Kreditkarten- und Dispolinien. Wer vor einem geplanten Kredit aufräumt — etwa nicht benötigte Konten schließt und offene Forderungen begleicht —, verbessert oft die Ausgangslage. Auch ein zweiter Kreditnehmer mit gutem Einkommen kann die Kondition verbessern. All das ändert nichts an der Grundregel: Der konkrete Zins steht erst nach dem individuellen Angebot der Bank fest, und nur dieses ist verbindlich.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Zinsspanne nach Bonität',
        kopf: ['Bonität', 'typischer Effektivzins', 'Monatsrate (20.000 €, 72 Mon.)', 'Gesamtzins'],
        zeilen: [
          ['gute Bonität', 'rund 5 %', '322 €', '~3.190 €'],
          ['mittlere Bonität', 'rund 7 %', '341 €', '~4.550 €'],
          ['schwächere Bonität', '10 % und mehr', '371 €', '~6.680 €'],
        ],
        fussnote: 'Beispielwerte für 20.000 € über 72 Monate, gerechnet mit dem Kreditrechner — der reale Zins ist individuell. Schon der Unterschied zwischen guter und schwacher Bonität verdoppelt hier die Zinskosten.',
      },
      {
        typ: 'text',
        titel: 'Sondertilgung: schneller schuldenfrei',
        html: `<p>Eine <strong>Sondertilgung</strong> ist eine zusätzliche Zahlung über die reguläre Rate hinaus. Sie wirkt direkt auf die Restschuld — und weil der Zins immer nur auf die verbleibende Restschuld läuft, senkt jede Sondertilgung sowohl die <strong>Restlaufzeit</strong> als auch den <strong>Gesamtzins</strong>. Je früher in der Laufzeit sie erfolgt, desto größer der Effekt, weil dann noch viel Zins auf einer hohen Restschuld liegt.</p><p>Bei Verbraucherkrediten ist die vorzeitige Rückzahlung gesetzlich abgesichert: Kreditnehmer dürfen ihren Kredit jederzeit ganz oder teilweise ablösen. Die Bank darf dafür eine <strong>Vorfälligkeitsentschädigung</strong> verlangen, die jedoch gesetzlich gedeckelt ist (höchstens 1 % der vorzeitig zurückgezahlten Summe, bei Restlaufzeit unter einem Jahr 0,5 %). Viele Ratenkredite erlauben Sondertilgungen sogar kostenlos. Der Kreditrechner zeigt über das Feld „Sondertilgung", wie sich eine monatliche Zusatzzahlung auf Laufzeit und Zinsersparnis auswirkt.</p><p>Ein Rechenbeispiel verdeutlicht den Hebel: Wer beim 20.000-€-Kredit zusätzlich zur Rate monatlich 100 € sondertilgt, ist deutlich früher schuldenfrei und spart spürbar Zinsen, weil die Restschuld schneller sinkt. Wichtig ist nur, die Sondertilgung nicht mit der eigenen Liquidität zu überdehnen — ein Notgroschen sollte erhalten bleiben. Als Faustregel gilt: erst eine kleine Rücklage aufbauen, dann mit dem freien Betrag sondertilgen. Wer unregelmäßig Geld übrig hat (etwa aus Bonus oder Steuererstattung), kann auch jährliche Einmal-Sondertilgungen nutzen, sofern der Vertrag sie zulässt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Kreditabschluss prüfen',
        punkte: [
          'Effektivzins vergleichen — nie den Sollzins, und immer Effektiv gegen Effektiv.',
          '35-%-Faustregel im Blick behalten: Rate möglichst unter 35 % des verfügbaren Nettoeinkommens.',
          'Laufzeit nicht unnötig lang wählen — niedrige Rate bedeutet höhere Gesamtkosten.',
          'Auf kostenlose Sondertilgung und vorzeitige Ablösung achten.',
          'Restschuldversicherung kritisch prüfen: oft teuer und nicht verpflichtend.',
          'Erst über Schufa-neutrale Konditionsanfragen vergleichen, dann verbindlich anfragen.',
          'Gesamtkosten betrachten, nicht nur die Monatsrate.',
          '14-tägiges Widerrufsrecht kennen: Ein Verbraucherkredit kann nach Abschluss ohne Angabe von Gründen widerrufen werden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Lange Laufzeit kostet mehr',
        text: 'Eine niedrige Monatsrate ist verlockend, aber sie erkauft man sich mit deutlich höheren Zinskosten. Beispiel 20.000 € bei 6 % Sollzins: Über 36 Monate beträgt die Rate 608 €, der Gesamtzins aber nur rund 1.900 €. Über 96 Monate sinkt die Rate auf 263 €, der Gesamtzins steigt jedoch auf rund 5.200 € — fast das Dreifache. Wählen Sie die Laufzeit deshalb so kurz, wie es die Haushaltskasse zuverlässig zulässt — und planen Sie einen Puffer für unerwartete Ausgaben ein.',
      },
      {
        typ: 'text',
        titel: 'Ab November 2026: neue Kreditregeln (CCD II)',
        html: `<p>Zum <strong>20. November 2026</strong> tritt die neue EU-Verbraucherkreditrichtlinie <strong>CCD II</strong> (umgesetzt in den §§ 491 ff. BGB) in Kraft. Sie verschärft die <strong>Kreditwürdigkeitsprüfung</strong> und weitet den Verbraucherschutz aus: Erstmals reguliert werden auch <strong>„Buy now, pay later"-Angebote</strong> (BNPL), zinslose 0-%-Finanzierungen und Kleinkredite unter 200 € — Produkte, die bisher weitgehend außerhalb der strengen Kreditregeln lagen. Für Verbraucher bedeutet das mehr Transparenz und klarere Informationspflichten vor dem Abschluss, möglicherweise aber auch etwas gründlichere Prüfungen. Praktisch heißt das: Bei BNPL-Angeboten an der Online-Kasse müssen Anbieter künftig deutlicher auf Kosten und Risiken hinweisen, und auch sehr kleine oder vermeintlich kostenlose Finanzierungen fallen unter die Kreditwürdigkeitsprüfung. Die Grundmechanik eines Ratenkredits — Annuität, Effektivzins, Tilgungsplan — bleibt von der Reform unberührt; der Rechner bildet sie unverändert ab.</p>`,
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich meine monatliche Kreditrate?',
        antwort: 'Die Kreditrate wird nach der Annuitätenformel berechnet: Rate = Kreditsumme × (Monatszins × (1 + Monatszins)^Laufzeit) / ((1 + Monatszins)^Laufzeit - 1). Geben Sie einfach Kreditsumme, Zinssatz und Laufzeit in unseren Rechner ein — die Rate wird sofort berechnet.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Sollzins und Effektivzins?',
        antwort: 'Der Sollzins ist der reine Zinssatz für das geliehene Geld. Der Effektivzins berücksichtigt zusätzlich den Zinseszinseffekt durch monatliche Verrechnung und liegt daher immer etwas höher. Bei Bankangeboten kann der Effektivzins auch weitere Kosten wie Bearbeitungsgebühren enthalten.',
      },
      {
        frage: 'Lohnt sich eine Sondertilgung?',
        antwort: 'Ja, Sondertilgungen lohnen sich fast immer. Jede zusätzliche Tilgung reduziert die Restschuld und damit die Zinsen für alle folgenden Monate. Bei einem 10.000-€-Kredit zu 5,9% auf 60 Monate können schon 50 €/Monat Sondertilgung mehrere hundert Euro Zinsen sparen.',
      },
      {
        frage: 'Wie hoch sind aktuelle Kreditzinsen 2026?',
        antwort: 'Die Kreditzinsen für Ratenkredite liegen 2026 je nach Bonität zwischen 3% und 10% effektiv. Autokredite sind oft günstiger (ab 2,5%), da das Fahrzeug als Sicherheit dient. Ein Kreditvergleich lohnt sich, da die Unterschiede zwischen Anbietern erheblich sein können.',
      },
      {
        frage: 'Kann ich einen Kredit vorzeitig ablösen?',
        antwort: 'Ja, Ratenkredite (Konsumkredite) können nach § 500 BGB jederzeit vorzeitig zurückgezahlt werden. Die Bank darf eine Vorfälligkeitsentschädigung von maximal 1% der Restschuld (bei über 12 Monaten Restlaufzeit) bzw. 0,5% (bei unter 12 Monaten) berechnen.',
      },
      {
        frage: 'Wie viel Kredit kann ich mir leisten?',
        antwort: 'Als Faustregel gilt: Die monatliche Kreditrate sollte maximal 30-35% Ihres verfügbaren Nettoeinkommens (nach Abzug von Miete und festen Ausgaben) betragen. Nutzen Sie unseren Rechner, um verschiedene Kreditsummen und Laufzeiten durchzuspielen und die passende Monatsrate zu finden.',
      },
    ],
  },
  {
    slug: 'etf-sparplanrechner',
    letzteAktualisierung: '2026-06-25',
    titel: 'ETF-Sparplanrechner',
    beschreibung: 'ETF-Sparplan berechnen: Endkapital, Rendite und Vermögensentwicklung für Ihren monatlichen Sparplan simulieren.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'ETF-Sparplanrechner — Rendite berechnen',
    metaDescription: 'ETF-Sparplan berechnen: Endkapital, Rendite und Vermögensentwicklung ✓ Dynamische Sparrate ✓ Nach Steuern ✓ Mit Diagramm ✓ KI-Erklärung.',
    keywords: ['etf sparplanrechner', 'etf sparplan berechnen', 'sparplan rendite rechner', 'etf rechner', 'sparplan rechner', 'etf rendite berechnen', 'vermögensaufbau rechner', 'msci world rechner'],
    icon: '📈',
    beispiel: '200 €/Monat, 20 Jahre, 7 % Rendite → Einzahlungen: 48.000 € → Endkapital: 101.507 € → Gewinn: 53.507 €',
    // W19-Goldstandard: etf-sparplanrechner auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Leitformat „Vermögensentwicklung visuell" — 3 Diagramme dominant (balken/gestapelt/kreis),
    // andere Sequenz als zinsrechner (linie+kreis) und als die beispielrechnung-dominanten
    // Nachbarn sparrechner/inflationsrechner. ALLE Endkapital-/Gewinn-Zahlen aus
    // lib/berechnungen/etf-sparplan.ts reproduziert (effektive Monatsrendite
    // (1+p/100)^(1/12)−1, 200 €/Mt, 7 %, ohne Einmalanlage): 20 J = 101.507 €,
    // 30 J = 233.891 €, 40 J = 494.308 € (Lib-Resolver-Check 25.06.2026). Steuerwerte gegen
    // Primärquelle (Stand 06/2026): Abgeltungsteuer 25 % + 5,5 % Soli = 26,375 % (§ 32d EStG);
    // Teilfreistellung Aktienfonds 30 % (§ 20 InvStG); Sparerpauschbetrag 1.000/2.000 €
    // (§ 20 Abs. 9 EStG); Vorabpauschale § 18 InvStG. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist ein ETF-Sparplan?',
        html: `<p>Ein ETF-Sparplan ist eine automatisierte Geldanlage: Sie investieren regelmäßig — meist monatlich — einen festen Betrag in einen börsengehandelten Indexfonds (Exchange Traded Fund). Ein ETF bildet einen kompletten Aktienindex wie den <strong>MSCI World</strong>, den <strong>S&amp;P 500</strong> oder den <strong>DAX</strong> nach und streut Ihr Geld damit automatisch über hunderte bis tausende Unternehmen und Branchen.</p><p>Das Grundprinzip ist Einfachheit mit System: Statt einzelne Aktien auszuwählen und den richtigen Kaufzeitpunkt zu erraten, kaufen Sie per Dauerauftrag immer denselben Euro-Betrag — unabhängig vom Kursstand. Sparpläne sind bei den meisten Online-Brokern bereits ab 1 € pro Monat und ohne Ausführungsgebühr möglich. Das macht den ETF-Sparplan zum Standard-Werkzeug für den langfristigen Vermögensaufbau, gerade für Einsteiger mit kleinem Budget.</p><p>Dieser Rechner zeigt Ihnen, wie aus regelmäßigen Einzahlungen über die Jahre ein Vermögen wird — wahlweise mit Einmalanlage, dynamisch steigender Sparrate und optionaler Steuerberechnung. So sehen Sie, welcher Anteil Ihres späteren Vermögens aus eigener Einzahlung und welcher aus der Rendite stammt. Wie groß Ihre Lücke zur gesetzlichen Rente ist, schätzt der <a href="/finanzen/rentenrechner">Rentenrechner</a>.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'balken',
        titel: 'Zinseszins-Hebel: 20 vs. 30 vs. 40 Jahre',
        daten: [
          { label: '20 Jahre', wert: 101507, einheit: '€' },
          { label: '30 Jahre', wert: 233891, einheit: '€' },
          { label: '40 Jahre', wert: 494308, einheit: '€' },
        ],
        einheit: '€',
        fussnote: 'Annahme: 200 €/Monat bei 7 % p. a. (effektive Monatsverzinsung), ohne Einmalanlage, vor Steuern und Kosten. Die Einzahlungen wachsen von 48.000 € (20 J.) auf 96.000 € (40 J.) — also aufs Doppelte. Das Endkapital verfünffacht sich dabei nahezu, weil der Zinseszins die späten Jahre überproportional belohnt.',
      },
      {
        typ: 'text',
        titel: 'Der Cost-Average-Effekt',
        html: `<p>Weil Sie beim Sparplan immer denselben Betrag investieren, kaufen Sie bei niedrigen Kursen automatisch mehr Anteile und bei hohen Kursen weniger. Dieser <strong>Cost-Average-Effekt</strong> (Durchschnittskosteneffekt) sorgt dafür, dass Sie über die Zeit einen ausgewogenen Durchschnittspreis zahlen — ohne den perfekten Einstiegszeitpunkt treffen zu müssen.</p><p>Der praktische Nutzen liegt weniger in einer höheren Rendite als in der <strong>Disziplin</strong>: Der Dauerauftrag investiert auch dann weiter, wenn die Kurse fallen und die Nachrichten schlecht sind — also genau in den Phasen, in denen viele Anleger emotional aussteigen. Gerade diese günstig gekauften Anteile tragen später überproportional zum Vermögen bei.</p><p>Zur ehrlichen Einordnung: Bei einer großen Einmalsumme und sehr langem Horizont ist die sofortige Anlage statistisch oft leicht überlegen, weil das Geld früher arbeitet. Für den typischen Sparer, der monatlich aus dem laufenden Einkommen anlegt, ist der Sparplan mit Cost-Average aber der natürliche und nervenschonende Weg; einen klassischen, schwankungsfreien Sparplan rechnet der <a href="/finanzen/sparrechner">Sparrechner</a>. Ein weiterer Vorteil: Der Sparplan verlangt keine Markteinschätzung — Sie müssen weder Höchst- noch Tiefststände erkennen, was selbst Profis langfristig kaum verlässlich gelingt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Historische Renditen: MSCI World, S&P 500, DAX',
        html: `<p>Die erwartete Rendite ist der größte Hebel für das Endergebnis — und zugleich die einzige Größe, die niemand garantieren kann. Als Orientierung dienen langfristige Durchschnittswerte breiter Aktienindizes über die vergangenen 30 bis 50 Jahre (vor Inflation, vor Steuern):</p><p><strong>MSCI World</strong> — rund 7–8 % p. a., investiert in über 1.500 Unternehmen aus 23 Industrieländern und gilt als Standard für weltweite Streuung. <strong>S&amp;P 500</strong> — rund 9–10 % p. a., die 500 größten US-Konzerne, in der Vergangenheit renditestark, aber stark auf den US-Markt konzentriert. <strong>DAX</strong> — rund 7–8 % p. a., die 40 größten deutschen Unternehmen, durch die geringere Streuung schwankungsanfälliger.</p><p>Diese Zahlen sind <strong>Durchschnitte</strong>. In einzelnen Jahren kann die Rendite weit darüber oder deutlich im Minus liegen. Wer konservativ plant, rechnet eher mit 6–7 % und freut sich, wenn es mehr wird — statt sich auf optimistische Werte zu verlassen. Was nach Abzug der Geldentwertung real übrig bleibt, zeigt der <a href="/finanzen/inflationsrechner">Inflationsrechner</a>.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'ETF-Sparplan vs. klassisches Sparen',
        spalteA: 'ETF-Sparplan',
        spalteB: 'Tagesgeld / Sparbuch',
        zeilen: [
          { kriterium: 'Renditechance (langfristig)', a: 'ca. 6–8 % p. a. über den Aktienmarkt', b: 'ca. 1–3 % p. a. über den Zins' },
          { kriterium: 'Schwankung & Risiko', a: 'hoch — zwischenzeitliche Kursverluste möglich', b: 'sehr gering — nominal stabil' },
          { kriterium: 'Kapitalschutz', a: 'kein Schutz vor Kursverlusten', b: 'Einlagensicherung bis 100.000 €' },
          { kriterium: 'Inflationsschutz', a: 'langfristig meist oberhalb der Inflation', b: 'oft unter der Inflation — realer Wertverlust' },
          { kriterium: 'Verfügbarkeit', a: 'börsentäglich verkaufbar', b: 'Tagesgeld täglich, Festgeld gebunden' },
          { kriterium: 'Sinnvoller Horizont', a: 'ab etwa 10–15 Jahren', b: 'kurz- bis mittelfristig, Notgroschen' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Szenarien: Sparrate × Laufzeit (7 % p. a.)',
        kopf: ['Monatliche Sparrate', 'nach 10 Jahren', 'nach 20 Jahren', 'nach 30 Jahren'],
        zeilen: [
          ['100 €', '17.105 €', '50.754 €', '116.945 €'],
          ['200 €', '34.210 €', '101.507 €', '233.891 €'],
          ['300 €', '51.316 €', '152.261 €', '350.836 €'],
          ['500 €', '85.526 €', '253.768 €', '584.726 €'],
        ],
        fussnote: 'Alle Werte bei 7 % p. a. (effektive Monatsverzinsung), ohne Einmalanlage, vor Steuern und Kosten. Gut erkennbar: Eine höhere Sparrate wirkt linear, eine längere Laufzeit dagegen exponentiell — die Spalte „30 Jahre" zieht überproportional davon.',
      },
      {
        typ: 'text',
        titel: 'Zinseszins: warum früh anfangen alles entscheidet',
        html: `<p>Der Zinseszinseffekt ist das mächtigste Werkzeug beim langfristigen Vermögensaufbau: Nicht nur Ihre Einzahlungen erwirtschaften Rendite, sondern auch die bereits erzielten Gewinne werfen wiederum Rendite ab. Dadurch wächst das Kapital nicht gleichmäßig, sondern <strong>exponentiell</strong> — die letzten Jahre vor dem Ziel bringen den mit Abstand größten Zuwachs.</p><p>Wie stark der Hebel ist, zeigt der Laufzeit-Vergleich bei 200 €/Monat und 7 %: Nach 20 Jahren stehen 101.507 € im Depot, nach 30 Jahren bereits 233.891 € und nach 40 Jahren 494.308 €. Die Einzahlungen verdoppeln sich von 20 auf 40 Jahre nur von 48.000 € auf 96.000 € — das Endkapital aber verfünffacht sich nahezu, und fast 400.000 € davon sind reiner Gewinn.</p><p>Die Schlussfolgerung ist eindeutig: Die wichtigste Stellschraube ist nicht die Höhe der Sparrate, sondern der <strong>Zeitpunkt des Beginns</strong>. Jedes Jahr früher wirkt am längsten — verlorene Jahre lassen sich später kaum durch höhere Raten aufholen. Den reinen Zinseszinseffekt einer Einmalanlage ohne Sparrate zeigt der <a href="/finanzen/zinsrechner">Zinsrechner</a>.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'gestapelt',
        titel: 'Einzahlungen vs. Rendite über die Laufzeit',
        gestapelt: [
          { label: '10 Jahre', segmente: [{ name: 'Einzahlungen', wert: 24000 }, { name: 'Rendite', wert: 10210 }] },
          { label: '20 Jahre', segmente: [{ name: 'Einzahlungen', wert: 48000 }, { name: 'Rendite', wert: 53507 }] },
          { label: '30 Jahre', segmente: [{ name: 'Einzahlungen', wert: 72000 }, { name: 'Rendite', wert: 161891 }] },
          { label: '40 Jahre', segmente: [{ name: 'Einzahlungen', wert: 96000 }, { name: 'Rendite', wert: 398308 }] },
        ],
        einheit: '€',
        fussnote: 'Annahme: 200 €/Monat bei 7 % p. a., ohne Einmalanlage. In den ersten Jahren überwiegen die eigenen Einzahlungen; mit zunehmender Laufzeit kippt das Verhältnis. Ab etwa der Mitte der Laufzeit übersteigt die Rendite die eingezahlte Summe deutlich.',
      },
      {
        typ: 'beispielrechnung',
        titel: '200 €/Monat über 30 Jahre — Schritt für Schritt',
        schritte: [
          { label: 'Eingezahlt gesamt', formel: '200 € × 12 Monate × 30 Jahre', ergebnis: '72.000 €' },
          { label: 'Stand nach 10 Jahren', formel: 'Einzahlungen 24.000 € + Rendite', ergebnis: '34.210 €' },
          { label: 'Stand nach 20 Jahren', formel: 'Einzahlungen 48.000 € + Rendite', ergebnis: '101.507 €' },
          { label: 'Stand nach 30 Jahren', formel: 'Einzahlungen 72.000 € + Rendite', ergebnis: '233.891 €' },
        ],
        fazit: 'Aus 72.000 € Einzahlungen werden 233.891 € — ein Gewinn von 161.891 €. Über zwei Drittel des Endkapitals stammen also aus Rendite und Zinseszins, nicht aus eigenem Geld. Wird die Abgeltungsteuer berücksichtigt (Single-Freibetrag 1.000 €), bleiben rund 204.265 € netto.',
      },
      {
        typ: 'text',
        titel: 'Kosten: TER und Depotgebühren',
        html: `<p>Kosten schmälern die Rendite jedes Jahr — und über Jahrzehnte summieren sich selbst kleine Unterschiede zu vierstelligen Beträgen. Die wichtigste Kennzahl ist die <strong>TER</strong> (Total Expense Ratio), die jährlichen Fondskosten. Bei breiten MSCI-World-ETFs liegt sie typischerweise zwischen 0,12 % und 0,20 % pro Jahr — ein Bruchteil dessen, was aktiv gemanagte Fonds mit oft 1,5 bis 2,0 % verlangen. Die TER wird automatisch aus dem Fondsvermögen entnommen und ist im Kursverlauf bereits berücksichtigt.</p><p>Hinzu kommen die <strong>Depotkosten</strong> des Brokers. Achten Sie auf ein Depot ohne Grundgebühr, kostenlose Sparplanausführung und eine breite ETF-Auswahl. Manche Anbieter verlangen pro Ausführung einen Prozentsatz oder Festbetrag — bei kleinen Raten frisst das einen spürbaren Teil der Einzahlung.</p><p>Eine Faustregel: Wer 1 Prozentpunkt jährliche Kosten spart, hat über 30 Jahre am Ende leicht 15–20 % mehr Kapital. Niedrige Kosten sind damit die einzige „garantierte Rendite", die Sie selbst in der Hand haben. Prüfen Sie die TER im Factsheet des ETFs und vergleichen Sie ausschüttende mit thesaurierenden Varianten desselben Index — die Unterschiede sind oft klein, der Kosteneffekt über 30 Jahre aber nicht.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte zum ETF-Sparplan',
        werte: [
          { label: 'Endkapital 200 €/Monat, 30 J., 7 %', wert: '233.891 €', hinweis: '72.000 € eingezahlt, 161.891 € Gewinn' },
          { label: 'Abgeltungsteuer effektiv', wert: '26,375 %', hinweis: '25 % + 5,5 % Soli, § 32d EStG' },
          { label: 'Teilfreistellung Aktienfonds', wert: '30 %', hinweis: 'nur 70 % des Gewinns steuerpflichtig, § 20 InvStG' },
          { label: 'Sparerpauschbetrag', wert: '1.000 €', hinweis: '2.000 € bei Ehegatten, § 20 Abs. 9 EStG' },
          { label: 'TER MSCI-World-ETF', wert: '0,12–0,20 %', hinweis: 'aktiv gemanagte Fonds oft 1,5–2,0 %' },
        ],
      },
      {
        typ: 'text',
        titel: 'Steuern auf ETF-Gewinne: Abgeltungsteuer & Teilfreistellung',
        html: `<p>Gewinne aus ETFs unterliegen in Deutschland der <strong>Abgeltungsteuer</strong> von 25 % zuzüglich 5,5 % Solidaritätszuschlag — effektiv <strong>26,375 %</strong>, bei Kirchenmitgliedschaft etwas mehr. Besteuert werden Kursgewinne und Ausschüttungen, allerdings erst, wenn sie realisiert werden.</p><p>Für Aktienfonds — dazu zählen die meisten breiten Aktien-ETFs mit über 51 % Aktienanteil — gilt die <strong>Teilfreistellung</strong> von 30 %: Nur 70 % des Gewinns sind überhaupt steuerpflichtig (§ 20 InvStG). Zusätzlich bleibt der <strong>Sparerpauschbetrag</strong> von 1.000 € pro Person (2.000 € bei Ehegatten) steuerfrei; per Freistellungsauftrag bei der Depotbank lässt er sich direkt nutzen.</p><p>Ein Rechenbeispiel mit den Zahlen dieses Rechners: Aus 200 €/Monat über 30 Jahre werden 233.891 €, davon 161.891 € Gewinn. Steuerpflichtig sind nach Teilfreistellung 70 %, also 113.324 €, abzüglich 1.000 € Pauschbetrag. Die Steuer beträgt rund 29.625 €, es bleiben etwa <strong>204.265 € netto</strong>. Diese Nach-Steuer-Sicht können Sie oben mit dem Schalter „Nach Steuern" direkt einschalten.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'kreis',
        titel: 'Eingezahlt vs. Gewinn nach 30 Jahren',
        daten: [
          { label: 'Eingezahlt', wert: 72000, einheit: '€' },
          { label: 'Gewinn', wert: 161891, einheit: '€' },
        ],
        einheit: '€',
        fussnote: 'Annahme: 200 €/Monat über 30 Jahre bei 7 % p. a. — Endkapital 233.891 €. Bei dieser Laufzeit übersteigt der reine Renditegewinn die eigenen Einzahlungen schon um mehr als das Doppelte.',
      },
      {
        typ: 'text',
        titel: 'Steuer in der Praxis: Vorabpauschale & Vereinfachung',
        html: `<p>Dieser Rechner ermittelt die Steuer <strong>vereinfacht zum Endzeitpunkt</strong>: Er rechnet so, als fiele die Abgeltungsteuer einmalig beim Verkauf am Ende der Laufzeit an. In der Praxis ist die Besteuerung etwas stärker verteilt.</p><p>Bei <strong>thesaurierenden</strong> ETFs, die Erträge automatisch wieder anlegen, greift jährlich die <strong>Vorabpauschale</strong> (§ 18 InvStG): eine kleine, vorab erhobene Steuer auf einen fiktiven Mindestertrag, der aus dem Basiszins der Bundesbank abgeleitet wird. Sie ist keine Zusatzsteuer — beim späteren Verkauf wird sie voll gegengerechnet und mindert nur den Steuerstundungseffekt. In Verlustjahren fällt sie auf null.</p><p>Für die langfristige Planung ist die Vereinfachung unkritisch: Die Größenordnung des Endkapitals bleibt nahezu gleich, weil über Jahrzehnte ohnehin der Zinseszins dominiert. Wer es genau wissen will, prüft die individuelle Steuerlast anhand der jährlichen Erträgnisaufstellung der Depotbank oder mit dem Steuerberater — gerade bei größeren Beträgen und ausschüttenden Fonds. Ein späterer Broker-Wechsel per Depotübertrag ändert nichts an der Steuerlast, solange die ursprünglichen Anschaffungsdaten korrekt mitübertragen werden.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Worauf Sie beim ETF-Sparplan achten sollten',
        punkte: [
          'Breit streuen: ein weltweiter Index wie MSCI World oder FTSE All-World deckt tausende Unternehmen ab',
          'Auf niedrige Kosten achten: TER unter 0,25 % und kostenlose Sparplanausführung',
          'Depot ohne Grundgebühr wählen — über Jahrzehnte machen kleine Gebühren Tausende Euro Unterschied',
          'Langen Atem behalten: Aktien-ETFs eignen sich für Anlagehorizonte ab etwa 10 bis 15 Jahren',
          'Notgroschen zuerst: rund 3 Monatsausgaben aufs Tagesgeld, bevor der Sparplan startet',
          'Freistellungsauftrag erteilen, damit Erträge bis zum Sparerpauschbetrag steuerfrei bleiben',
          'Sparrate automatisieren und bei Gehaltssteigerungen per Dynamik schrittweise anheben',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Kursrisiko & keine Anlageberatung',
        text: 'Diese Berechnung unterstellt eine gleichmäßige jährliche Rendite. In der Realität schwanken ETF-Kurse stark — einzelne Jahre können deutlich negativ ausfallen, zwischenzeitliche Rückgänge von 30 bis 50 % sind historisch vorgekommen. Die genannten Durchschnittsrenditen (MSCI World ca. 7–8 % p. a.) sind Vergangenheitswerte und keine Garantie für die Zukunft. Der Rechner ist ein Orientierungswerkzeug und stellt ausdrücklich keine Anlageberatung dar. Investieren Sie nur Geld, das Sie über den gesamten Anlagezeitraum voraussichtlich nicht benötigen.',
      },
    ],
    faq: [
      {
        frage: 'Wie viel Geld kann ich mit einem ETF-Sparplan verdienen?',
        antwort: 'Das hängt von Sparrate, Anlagedauer und Rendite ab. Beispiel: Bei 200 € monatlich, 20 Jahren und 7 % Rendite ergibt sich ein Endkapital von ca. 101.507 € — bei nur 48.000 € Eigeneinzahlung. Je länger Sie sparen, desto stärker wirkt der Zinseszinseffekt: Nach 30 Jahren wären es bereits ca. 233.891 €.',
      },
      {
        frage: 'Welche Rendite ist bei ETFs realistisch?',
        antwort: 'Breit gestreute Aktien-ETFs wie der MSCI World haben historisch eine durchschnittliche Rendite von 7–8 % pro Jahr erzielt (vor Inflation und Steuern). In einzelnen Jahren kann die Rendite stark schwanken (-40 % bis +40 %), aber über Zeiträume von 15+ Jahren lag die Rendite historisch immer im positiven Bereich. Vergangene Renditen sind keine Garantie für die Zukunft.',
      },
      {
        frage: 'Wie funktioniert der Zinseszinseffekt beim Sparplan?',
        antwort: 'Beim Zinseszinseffekt erwirtschaften nicht nur Ihre Einzahlungen Rendite, sondern auch die bereits erzielten Gewinne. Das führt zu exponentiellem Wachstum: In den ersten Jahren wächst das Vermögen langsam, in den letzten Jahren dagegen sehr schnell. Deshalb ist die Anlagedauer der wichtigste Faktor — schon 5 Jahre mehr können einen enormen Unterschied machen.',
      },
      {
        frage: 'Wie werden ETF-Gewinne besteuert?',
        antwort: 'ETF-Gewinne unterliegen der Abgeltungssteuer von 26,375 % (inkl. Soli). Für Aktienfonds gilt eine Teilfreistellung von 30 % — nur 70 % der Gewinne werden besteuert. Der Sparerpauschbetrag befreit 1.000 € (Singles) bzw. 2.000 € (Verheiratete) von der Steuer. Steuern fallen beim Verkauf der Anteile an; während der Haltedauer wächst das Kapital steuerfrei.',
      },
      {
        frage: 'Was ist die Teilfreistellung bei Aktienfonds?',
        antwort: 'Die Teilfreistellung ist eine steuerliche Vergünstigung für Investmentfonds. Bei Aktienfonds (mindestens 51 % Aktienanteil, was auf die meisten ETFs zutrifft) werden 30 % der Erträge steuerfrei gestellt. Das bedeutet: Von 10.000 € Gewinn sind nur 7.000 € steuerpflichtig. Die Teilfreistellung soll eine Doppelbesteuerung auf Fondsebene und Anlegerebene verhindern.',
      },
      {
        frage: 'Lohnt sich ein ETF-Sparplan auch mit kleinen Beträgen?',
        antwort: 'Ja, absolut. Viele Broker bieten Sparpläne bereits ab 1 € oder 25 € pro Monat an. Selbst kleine Beträge lohnen sich langfristig: 50 € monatlich über 30 Jahre bei 7 % Rendite ergeben ca. 58.473 € — bei nur 18.000 € Eigeneinzahlung. Entscheidend ist, frühzeitig anzufangen und regelmäßig dabei zu bleiben. Die Sparrate kann jederzeit erhöht werden.',
      },
    ],
    quellen: [
      { titel: '§ 20 EStG: Kapitalerträge & Sparerpauschbetrag (1.000 / 2.000 €)', url: 'https://www.gesetze-im-internet.de/estg/__20.html' },
      { titel: '§ 32d EStG: Abgeltungsteuer (25 % + 5,5 % Soli = 26,375 %)', url: 'https://www.gesetze-im-internet.de/estg/__32d.html' },
      { titel: 'InvStG 2018: Teilfreistellung Aktienfonds & Vorabpauschale (§§ 18, 20)', url: 'https://www.gesetze-im-internet.de/invstg_2018/' },
      { titel: 'Deutsche Bundesbank: Basiszins für die Vorabpauschale', url: 'https://www.bundesbank.de/de/bundesbank/organisation/agb-und-regelungen/basiszinssatz-607820', hinweis: 'Grundlage des fiktiven Mindestertrags nach § 18 InvStG. Historische Index-Renditen: MSCI/S&P/Deutsche Börse, Stand 06/2026.' },
    ],
    affiliate: [
      { programId: 'verivox', context: 'etf' },
      { programId: 'cosmosdirekt', context: 'einmalanlage' },
    ],
  },
  {
    slug: 'rentenrechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Rentenrechner',
    beschreibung: 'Gesetzliche Rente schätzen: Voraussichtliche Monatsrente, Rentenpunkte und Rentenlücke berechnen.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Rentenrechner 2026 — Ges. Rente & Rentenlücke',
    metaDescription: 'Rente berechnen: Voraussichtliche Monatsrente, Rentenpunkte und Rentenlücke ✓ Abschläge bei Frührente ✓ Netto-Schätzung ✓ KI-Erklärung.',
    keywords: ['rentenrechner', 'rente berechnen', 'rentenpunkte berechnen', 'rentenlücke rechner', 'gesetzliche rente rechner', 'rente mit 63', 'monatsrente berechnen', 'rentenanspruch berechnen', 'netto rente rechner', 'altersvorsorge rechner'],
    icon: '👴',
    beispiel: '45 Beitragsjahre als Durchschnittsverdiener = 45 Entgeltpunkte → Brutto-Rente 1.835,55 € (bis 30.06.2026) bzw. 1.913,40 € (ab 01.07.2026, Rentenwert 42,52 €) → Netto ca. 1.610 € (Näherung, Rentenbeginn 2026, kinderlos; mit Kindern ca. 1.619 €).',
    // W187: vorher „Netto ca. 1.594 €“ (Besteuerungsanteil 83 %, KV/PV pauschal 10,85 %, ohne Abzug der Beiträge vom zvE)
    // W19-Goldstandard: rentenrechner auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Leitformat „Tabellen-Nachschlagewerk" — 3 Tabellen dominant (EP→Rente, Rentenwert-
    // Historie, Abschlags-Staffel), grenzt sich vom vergleich-dominanten witwenrente-Rechner ab.
    // ALLE Werte aus lib/berechnungen/rente.ts reproduziert (Lib-Resolver-Check 25.06.2026):
    // EP = min(Brutto, 101.400)/51.944; Rentenwert 40,79 € (bis 30.06.) / 42,52 € (ab 01.07.2026,
    // BMAS 05.03.2026, +4,24 %); Abschlag 0,3 %/Monat, gedeckelt 14,4 %; steuerpfl. Anteil 84 %
    // (Beginn 2026, W187: vorher 83 %); KV/PV Rentner 12,95 % kinderlos (W187: vorher 10,85 %); Netto via
    // ESt-Grundtabelle § 32a 2026 nach Abzug 102 € + 36 € + KV/PV.
    // STICHTAG-DISZIPLIN: Hauptbeispiel in EP, beide Rentenwert-Stände explizit (Build-Konstante).
    // 45 EP: brutto 1.835,55 € / 1.913,40 €; netto ~1.553 € / ~1.610 € (W187, vorher ~1.540 / ~1.594 €).
    // erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie die gesetzliche Rente funktioniert',
        html: `<p>Die gesetzliche Rentenversicherung (GRV) ist für die meisten Menschen das Fundament der Altersvorsorge. Arbeitnehmer und Arbeitgeber zahlen gemeinsam <strong>18,6 %</strong> des Bruttolohns ein — je zur Hälfte. Aus diesen Beiträgen entstehen keine angesparten Guthaben, sondern <strong>Entgeltpunkte</strong>, die bei Rentenbeginn in eine monatliche Zahlung umgerechnet werden (Umlageverfahren).</p><p>Die vollständige Rentenformel lautet: <strong>Monatsrente = Entgeltpunkte × Zugangsfaktor × Rentenwert × Rentenartfaktor</strong>. Für die normale Altersrente ist der Rentenartfaktor 1,0 und — bei Eintritt zur Regelaltersgrenze — auch der Zugangsfaktor 1,0. Dann vereinfacht sich alles zu: Monatsrente = Entgeltpunkte × Rentenwert.</p><p>Damit hängt Ihre spätere Rente an genau zwei Größen, die Sie kennen sollten: an der Zahl der über das Erwerbsleben gesammelten Entgeltpunkte und am aktuellen Rentenwert je Punkt. Beide werden in den folgenden Abschnitten Schritt für Schritt erklärt — inklusive der Abschläge bei vorzeitigem Renteneintritt und einer Netto-Näherung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Entgeltpunkte: die Währung der Rente',
        html: `<p>Entgeltpunkte (umgangssprachlich „Rentenpunkte") sind die Recheneinheit der gesetzlichen Rente. Die Regel ist einfach: Wer in einem Jahr genau den <strong>Durchschnittsverdienst</strong> aller Versicherten erzielt, erhält dafür <strong>1,0 Entgeltpunkt</strong>. 2026 liegt dieser Durchschnitt bei vorläufig 51.944 € Bruttojahresgehalt (§ 69 SGB VI).</p><p>Die Formel lautet entsprechend: <strong>Entgeltpunkte pro Jahr = Bruttojahresgehalt ÷ Durchschnittsentgelt</strong>. Wer 2026 rund 48.000 € verdient (4.000 € im Monat), sammelt 48.000 ÷ 51.944 = 0,92 EP. Das Doppelte des Durchschnitts bringt 2,0 EP — allerdings nur bis zur Beitragsbemessungsgrenze von 101.400 €/Jahr; darüber zählt kein weiterer Verdienst. Mehr als rund <strong>1,95 EP pro Jahr</strong> sind damit nicht möglich.</p><p>Auch ohne Erwerbsarbeit entstehen Punkte: Kindererziehungszeiten bringen bis zu drei Jahre à etwa 1 EP pro Kind, hinzu kommen Zeiten für die Pflege von Angehörigen und bestimmte Ausbildungsabschnitte. Diese Zeiten sollten Sie in Ihrem Versicherungsverlauf prüfen lassen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Entgeltpunkte → monatliche Brutto-Rente',
        kopf: ['Entgeltpunkte', 'Beispiel-Erwerbsbiografie', 'bis 30.06.2026 (40,79 €)', 'ab 01.07.2026 (42,52 €)'],
        zeilen: [
          ['20 EP', '20 Jahre Durchschnittsverdienst', '815,80 €', '850,40 €'],
          ['30 EP', '30 Jahre Durchschnittsverdienst', '1.223,70 €', '1.275,60 €'],
          ['40 EP', '40 Jahre Durchschnittsverdienst', '1.631,60 €', '1.700,80 €'],
          ['45 EP', '45 Jahre Durchschnittsverdienst', '1.835,55 €', '1.913,40 €'],
          ['50 EP', 'lange Erwerbszeit / über Durchschnitt', '2.039,50 €', '2.126,00 €'],
        ],
        fussnote: '1 Entgeltpunkt entspricht einem Jahr mit Durchschnittsverdienst (2026: 51.944 €/Jahr). Brutto-Rente = Entgeltpunkte × Rentenwert. Zum 01.07.2026 steigt der Rentenwert von 40,79 € auf 42,52 € je Punkt (+4,24 %).',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stichtag 01.07.2026: Rentenwert steigt',
        text: 'Zum 01.07.2026 steigt der Rentenwert von 40,79 € auf 42,52 € je Entgeltpunkt — eine Erhöhung um 4,24 % (BMAS-Bekanntgabe vom 05.03.2026). Die Anpassung gilt automatisch für alle Bestands- und Neurenten. Dieser Rechner nutzt den zum Abrechnungszeitpunkt gültigen Wert; in Tabellen und Beispielen sind daher bewusst beide Stände angegeben. Der Rentenwert wird jedes Jahr zum 1. Juli neu festgesetzt und folgt im Wesentlichen der Lohnentwicklung des Vorjahres.',
      },
      {
        typ: 'text',
        titel: 'Der Rentenwert und seine jährliche Anpassung',
        html: `<p>Der zweite Faktor ist der <strong>Rentenwert</strong>: der Euro-Betrag, den ein einzelner Entgeltpunkt als Monatsrente wert ist. Er ist für alle Renten gleich und wird jedes Jahr zum <strong>1. Juli</strong> neu festgesetzt. Maßgeblich ist im Kern die Lohnentwicklung des Vorjahres — steigen die Löhne, steigt auch der Rentenwert.</p><p>Bis zum 30.06.2026 beträgt der Rentenwert <strong>40,79 €</strong>, ab dem <strong>01.07.2026</strong> steigt er auf <strong>42,52 €</strong> — ein Plus von 4,24 %. Für einen Versicherten mit 45 Entgeltpunkten bedeutet das einen Sprung der Brutto-Rente von 1.835,55 € auf 1.913,40 € pro Monat, ganz ohne eigenes Zutun.</p><p>Weil der Rechner mit dem jeweils gültigen Stichtagswert arbeitet, sind in den Tabellen und Beispielen bewusst beide Stände angegeben. So bleibt die Schätzung über den Stichtag hinweg nachvollziehbar — und Sie sehen unmittelbar, wie sich die jährliche Anpassung auf Ihre künftige Rente auswirkt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Rentenwert-Entwicklung seit 2024',
        kopf: ['Gültig ab', 'Rentenwert je EP', 'Anpassung ggü. Vorjahr'],
        zeilen: [
          ['01.07.2024', '39,32 €', '+4,57 %'],
          ['01.07.2025', '40,79 €', '+3,74 %'],
          ['01.07.2026', '42,52 €', '+4,24 %'],
        ],
        fussnote: 'Der Rentenwert wird jährlich zum 1. Juli an die Lohnentwicklung angepasst (§ 68 SGB VI). Quelle: Deutsche Rentenversicherung / BMAS. Der Wert ab 01.07.2026 wurde am 05.03.2026 bekanntgegeben.',
      },
      {
        typ: 'text',
        titel: 'Abschläge bei vorzeitigem Renteneintritt',
        html: `<p>Die <strong>Regelaltersgrenze</strong> liegt für die ab 1964 Geborenen bei <strong>67 Jahren</strong>. Wer früher in Rente geht, zahlt dafür mit einem dauerhaften Abschlag von <strong>0,3 % je Monat</strong> des vorgezogenen Eintritts. Bei vier Jahren früher — der bekannten „Rente mit 63" — sind das 48 Monate × 0,3 % = <strong>14,4 %</strong> weniger Rente, lebenslang und nicht nur bis zum 67. Geburtstag.</p><p>Aus 1.913,40 € Brutto-Rente (45 EP, ab 01.07.2026) werden so 1.637,87 €. Der Abschlag wirkt prozentual und trifft höhere Renten entsprechend stärker. Mehr als 14,4 % werden nie abgezogen, weil ein noch früherer Eintritt rechtlich ausgeschlossen ist.</p><p>Eine wichtige Ausnahme gilt für <strong>besonders langjährig Versicherte</strong> mit 45 anrechenbaren Jahren: Sie können vor 67 abschlagsfrei in Rente gehen. Die maßgebliche Altersgrenze wurde allerdings schrittweise angehoben — für ab 1964 Geborene liegt sie bei 65, nicht mehr bei 63.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Abschläge nach Renteneintrittsalter',
        kopf: ['Renteneintritt', 'Monate vor 67', 'Abschlag', 'Brutto-Rente (45 EP, 42,52 €)'],
        zeilen: [
          ['mit 67 (Regelgrenze)', '0', '0,0 %', '1.913,40 €'],
          ['mit 66', '12', '3,6 %', '1.844,52 €'],
          ['mit 65', '24', '7,2 %', '1.775,64 €'],
          ['mit 64', '36', '10,8 %', '1.706,75 €'],
          ['mit 63', '48', '14,4 %', '1.637,87 €'],
        ],
        fussnote: 'Abschlag 0,3 % je Monat vorzeitigem Eintritt, dauerhaft, gedeckelt bei 14,4 % (§ 77 SGB VI). Werte für 45 Entgeltpunkte beim Rentenwert ab 01.07.2026. Besonders langjährig Versicherte mit 45 Jahren können abschlagsfrei vor 67 gehen (Altersgrenze je nach Jahrgang 63–65).',
      },
      {
        typ: 'text',
        titel: 'Die Rente erhöhen: später gehen, Punkte aufstocken',
        html: `<p>So wie ein früher Eintritt die Rente mindert, kann ein <strong>späterer</strong> sie erhöhen. Wer über die Regelaltersgrenze hinaus arbeitet und weiter Beiträge zahlt, erhält für jeden Monat des Aufschubs einen <strong>Zuschlag von 0,5 %</strong> (also 6 % pro Jahr) — zusätzlich zu den weiter gesammelten Entgeltpunkten. Ein um zwei Jahre verschobener Rentenbeginn bringt so spürbar mehr.</p><p>Auch gezielt aufstocken ist möglich: Ab 50 können Versicherte mit freiwilligen Zahlungen einen absehbaren <strong>Abschlag ausgleichen</strong> (§ 187a SGB VI), und unter bestimmten Voraussetzungen lassen sich weitere Beiträge leisten. Ob sich das lohnt, hängt von der persönlichen Lebenserwartung, der Steuerwirkung und den Renditen alternativer Anlagen ab.</p><p>Seit der Reform des Hinzuverdienstrechts dürfen Altersrentner zudem <strong>unbegrenzt hinzuverdienen</strong>, ohne dass die Rente gekürzt wird. Wer die Regelaltersrente bezieht und nebenbei arbeitet, behält damit beides — ein zusätzliches Argument, den Renteneintritt flexibel zu planen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rentenschätzung Schritt für Schritt (45 EP)',
        schritte: [
          { label: 'Entgeltpunkte sammeln', formel: '45 Jahre × 1,0 EP (Durchschnittsverdienst)', ergebnis: '45 Entgeltpunkte' },
          { label: 'Brutto-Rente = EP × Rentenwert', formel: '45 × 40,79 € bzw. 45 × 42,52 €', ergebnis: '1.835,55 € / 1.913,40 €' },
          // W187: vorher 83 % → 19.057 €, „Einkommensteuer ~112 € + KV/PV 10,85 % ~208 € = −320 €/Monat“, netto 1.594 €
          { label: 'Steuerpflichtiger Anteil 2026', formel: '84 % von 1.913,40 € × 12 Monate', ergebnis: '19.287 €/Jahr steuerpflichtig' },
          { label: 'Kranken- und Pflegeversicherung', formel: '1.913,40 € × 12,95 % (KV 7,3 % + 1,45 %, PV kinderlos 4,2 %)', ergebnis: '−247,79 €/Monat' },
          { label: 'zu versteuerndes Einkommen', formel: '19.287 € − 102 € − 36 € − 12 × 247,79 €', ergebnis: '≈ 16.176 €/Jahr' },
          { label: 'Einkommensteuer', formel: '§ 32a EStG 2026 auf 16.176 € ÷ 12', ergebnis: '−55,75 €/Monat' },
        ],
        fazit: 'Aus 45 Entgeltpunkten ergibt sich ab 01.07.2026 eine Brutto-Rente von 1.913,40 €, netto nach Kranken- und Pflegeversicherung und Steuer rund 1.610 € (Näherung, Rentenbeginn 2026, kinderlos; mit Kindern rund 1.619 €). Vor dem Stichtag (Rentenwert 40,79 €) wären es 1.835,55 € brutto bzw. rund 1.553 € netto. Bei früherem Renteneintritt sind zusätzlich die Abschläge abzuziehen.',
      },
      {
        typ: 'text',
        titel: 'Netto-Rente: Steuern und Sozialabgaben',
        // W187: vorher „83 %“, „KV/PV rund 10,85 %“, „112 € Steuer und 208 € Sozialabgaben … 1.594 €“
        html: `<p>Von der Brutto-Rente bleibt nicht alles übrig. Renten werden <strong>nachgelagert besteuert</strong>: Wer 2026 in Rente geht, muss <strong>84 %</strong> der Rente versteuern (§ 22 Nr. 1 Satz 3 Buchst. a Doppelbuchst. aa EStG); dieser Anteil steigt für jeden späteren Rentenbeginn um 0,5 Prozentpunkte, bis 2058 die vollen 100 % erreicht sind. Auf den steuerpflichtigen Teil wird die normale Einkommensteuer nach der Grundtabelle angewandt — bei kleinen Renten bleibt durch den Grundfreibetrag oft wenig oder gar keine Steuer.</p><p>Hinzu kommen Beiträge zur <strong>Kranken- und Pflegeversicherung</strong> der Rentner: In der Krankenversicherung die Hälfte des allgemeinen Beitragssatzes (7,3 %) plus der halbe Zusatzbeitrag der Kasse (2026 im Schnitt 1,45 %), die Pflegeversicherung trägt der Rentner allein mit 3,6 %, Kinderlose mit 4,2 %. Zusammen sind das rund 12,35 % bzw. 12,95 %, die direkt von der Rente einbehalten werden. Beide Beiträge sind als Sonderausgaben abziehbar und senken die Steuer, ebenso der Werbungskosten-Pauschbetrag von 102 € und der Sonderausgaben-Pauschbetrag von 36 €.</p><p>Für das Beispiel mit 1.913,40 € Brutto (45 EP, Rentenbeginn 2026, kinderlos) ergibt sich nach rund 248 € Kranken- und Pflegeversicherung und rund 56 € Steuer eine Netto-Rente von etwa <strong>1.610 €</strong>. Das ist eine Näherung — der genaue Wert hängt von Ihrer Krankenkasse, weiteren Einkünften und Ihrem persönlichen Steuerstatus ab. Ihre aktuelle Abgabenlast zeigt der <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Die Rentenlücke und wie Sie sie schließen',
        html: `<p>Die gesetzliche Rente ersetzt nur einen Teil des letzten Einkommens. Das sogenannte Rentenniveau liegt bei rund <strong>48 %</strong> des durchschnittlichen Nettoverdienstes — die Differenz zwischen Wunsch-Netto und tatsächlicher Rente ist die <strong>Rentenlücke</strong>. Für viele Haushalte liegt sie bei 500 bis 1.000 € im Monat.</p><p>Diese Lücke lässt sich nur durch zusätzliche Vorsorge schließen, und hier zählt vor allem die Zeit. Ein Beispiel: Um im Ruhestand 500 € monatlich über 20 Jahre zusätzlich zur Verfügung zu haben, braucht es bei 5 % Rendite und 30 Jahren Ansparzeit nur rund 145 € im Monat — bei nur 15 Jahren Ansparzeit dagegen ein Mehrfaches davon.</p><p>Bausteine sind die betriebliche Altersvorsorge (oft mit Arbeitgeberzuschuss), die <a href="/finanzen/riester-rechner">Riester-Rente</a> mit staatlichen Zulagen und der flexible <a href="/finanzen/etf-sparplanrechner">ETF-Sparplan</a>. Wie hoch eine Hinterbliebenenrente ausfällt, zeigt der <a href="/finanzen/witwenrente-rechner">Witwenrenten-Rechner</a>.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'linie',
        titel: 'So wächst die Brutto-Rente mit den Beitragsjahren',
        daten: [
          { label: '10 Beitragsjahre', wert: 425, einheit: '€' },
          { label: '20 Beitragsjahre', wert: 850, einheit: '€' },
          { label: '30 Beitragsjahre', wert: 1276, einheit: '€' },
          { label: '40 Beitragsjahre', wert: 1701, einheit: '€' },
          { label: '45 Beitragsjahre', wert: 1913, einheit: '€' },
        ],
        einheit: '€',
        fussnote: 'Annahme: durchgehend Durchschnittsverdienst (1 EP pro Jahr) beim Rentenwert ab 01.07.2026 (42,52 €). Der Verlauf ist linear — anders als beim ETF-Sparplan gibt es in der gesetzlichen Rente keinen Zinseszins; jedes Beitragsjahr zählt gleich viel.',
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte zur gesetzlichen Rente',
        werte: [
          { label: 'Rentenwert ab 01.07.2026', wert: '42,52 €', hinweis: 'je Entgeltpunkt; bis 30.06.2026: 40,79 €' },
          { label: 'Durchschnittsentgelt 2026', wert: '51.944 €', hinweis: 'Jahresbrutto für 1,0 EP (§ 69 SGB VI)' },
          { label: 'Beitragssatz Rentenversicherung', wert: '18,6 %', hinweis: 'je 9,3 % Arbeitnehmer und Arbeitgeber' },
          { label: 'Maximaler Abschlag Frührente', wert: '14,4 %', hinweis: '48 Monate × 0,3 %, dauerhaft' },
          // W187: vorher 83 % (§ 22 EStG n. F.: Rentenbeginn 2026 → 84 %)
          { label: 'Steuerpflichtiger Anteil 2026', wert: '84 %', hinweis: '+0,5 %-Punkte je späterem Rentenbeginn, 2058: 100 %' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Renteneintritt prüfen',
        punkte: [
          'Renteninformation der DRV lesen — sie kommt jährlich ab 27 und listet Ihre bisherigen Entgeltpunkte',
          'Versicherungsverlauf auf Lücken kontrollieren und fehlende Zeiten (Schule, Studium, Kindererziehung) klären lassen',
          'Kindererziehungszeiten beantragen — pro Kind bis zu 3 Entgeltpunkte (rund 3 Beitragsjahre)',
          'Vorzeitigen Renteneintritt durchrechnen: 0,3 % Abschlag je Monat wirken lebenslang',
          '45 Beitragsjahre erreicht? Dann ist eine abschlagsfreie Rente vor 67 möglich (Altersgrenze je nach Jahrgang 63–65)',
          'Rentenlücke früh schließen — je früher die private Vorsorge startet, desto kleiner die nötige Sparrate',
          'Verbindliche Auskunft nur bei der Deutschen Rentenversicherung einholen, nicht aus Schätzrechnern',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Vereinfachte Schätzung — keine Rentenberatung',
        text: 'Diese Berechnung ist eine vereinfachte Schätzung. Sie unterstellt ein über die Jahre konstantes Gehalt und bildet beitragsfreie oder beitragsgeminderte Zeiten (Arbeitslosigkeit, Teilzeit, Ausbildung) nicht vollständig ab. Auch die Netto-Rente ist eine Näherung: Sie hängt vom Zusatzbeitrag Ihrer Krankenkasse, von weiteren Einkünften und Ihrem Steuerstatus ab. Verbindlich ist allein die Renteninformation bzw. Rentenauskunft der Deutschen Rentenversicherung. Dieser Rechner ersetzt keine Rentenberatung.',
      },
    ],
    faq: [
      {
        frage: 'Wie hoch wird meine Rente voraussichtlich sein?',
        antwort: 'Die Höhe Ihrer Rente hängt von Ihren gesammelten Rentenpunkten ab. Wer das Durchschnittseinkommen verdient, erhält pro Jahr 1 Rentenpunkt. Der Rentenwert pro Punkt liegt 2026 bei 40,79 € (bis 30.06.) und 42,52 € (ab 01.07.). Ein Durchschnittsverdiener mit 45 Beitragsjahren erhält ab Juli 2026 ca. 1.913 € brutto. Ihr individueller Wert hängt von Ihrem Gehalt, Ihren Beitragsjahren und dem Renteneintrittsalter ab.',
      },
      {
        frage: 'Was sind Rentenpunkte?',
        antwort: 'Rentenpunkte (Entgeltpunkte) bestimmen die Höhe Ihrer Rente. Pro Jahr erhalten Sie Punkte im Verhältnis Ihres Einkommens zum Durchschnittseinkommen. Bei 51.944 € brutto/Jahr (Durchschnitt 2026 vorläufig) gibt es genau 1,0 Punkte. Bei 100.000 € gibt es ca. 1,925 Punkte. Die bundeseinheitliche Beitragsbemessungsgrenze 2026 (101.400 €/Jahr) begrenzt die maximal erreichbaren Punkte pro Jahr auf ca. 1,95.',
      },
      {
        frage: 'Kann ich mit 63 in Rente gehen?',
        antwort: 'Ja, aber mit Abschlägen: 0,3% pro Monat vor dem 67. Geburtstag, also 14,4% bei Rente mit 63. Das bedeutet bei 1.500 € Rente ein Minus von 216 € — dauerhaft. Ausnahme: Besonders langjährig Versicherte (mindestens 45 Beitragsjahre) können mit 63 abschlagsfrei in Rente gehen.',
      },
      {
        frage: 'Wie groß ist die durchschnittliche Rentenlücke?',
        antwort: 'Das Rentenniveau liegt bei etwa 48% des letzten Nettoeinkommens. Wer im Berufsleben 2.500 € netto verdient hat, erhält nur ca. 1.200 € Netto-Rente — eine Lücke von 1.300 €. Die durchschnittliche Rentenlücke in Deutschland beträgt 500-1.000 € monatlich und muss durch private Vorsorge geschlossen werden.',
      },
      {
        frage: 'Wie kann ich meine Rentenlücke schließen?',
        antwort: 'Es gibt mehrere Wege: Betriebliche Altersvorsorge (Arbeitgeberzuschuss nutzen), Riester-Rente (staatliche Zulagen), Rürup-Rente (Steuervorteile), privater ETF-Sparplan (flexibel und renditestark). Je früher Sie anfangen, desto weniger müssen Sie monatlich sparen. Beispiel: Für 500 € Rentenlücke brauchen Sie mit 30 Jahren ca. 170 €/Monat, mit 45 Jahren bereits ca. 430 €/Monat.',
      },
      {
        frage: 'Wird meine Rente besteuert?',
        // W187: vorher „2026 sind 83% steuerpflichtig … ca. 10% für Kranken- und Pflegeversicherung … 1.250-1.350 €“
        antwort: 'Ja, Renten werden nachgelagert besteuert. Der steuerpflichtige Anteil hängt vom Jahr des Rentenbeginns ab: 2026 sind 84 % steuerpflichtig, der Anteil steigt für jeden späteren Rentenbeginn um 0,5 Prozentpunkte bis 100 % im Jahr 2058. Zusätzlich fallen rund 12–13 % für Kranken- und Pflegeversicherung an (KV 7,3 % plus halber Zusatzbeitrag, PV 3,6 %, kinderlos 4,2 %). Bei einer Brutto-Rente von 1.500 € und Rentenbeginn 2026 bleiben netto rund 1.300 € übrig.',
      },
    ],
    quellen: [
      { titel: '§ 70 SGB VI: Entgeltpunkte für Beitragszeiten', url: 'https://www.gesetze-im-internet.de/sgb_6/__70.html' },
      { titel: '§ 77 SGB VI: Zugangsfaktor & Abschläge bei vorzeitigem Rentenbeginn', url: 'https://www.gesetze-im-internet.de/sgb_6/__77.html' },
      { titel: 'SVBezGrV 2026: Rechengrößen (Durchschnittsentgelt 51.944 €, BBG 101.400 €)', url: 'https://www.gesetze-im-internet.de/svbezgrv_2026/' },
      { titel: 'Deutsche Rentenversicherung: Rentenwert & Renteninformation', url: 'https://www.deutsche-rentenversicherung.de/', hinweis: 'Rentenwert ab 01.07.2026: 42,52 € (BMAS-Bekanntgabe 05.03.2026, +4,24 %). Verbindlich ist die individuelle Renteninformation der DRV.' },
    ],
    affiliate: [
      { programId: 'wiso', context: 'rente' },
      { programId: 'burdaZahn', context: 'rente', variant: 'compact' },
      { programId: 'cosmosdirekt', context: 'altersvorsorge', variant: 'compact' },
    ],
  },
  {
    slug: 'splitting-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Splitting-Rechner',
    beschreibung: 'Ehegattensplitting berechnen: Steuervorteil durch Zusammenveranlagung im Vergleich zur Einzelveranlagung.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Ehegattensplitting-Rechner — Steuervorteil',
    metaDescription: 'Ehegattensplitting berechnen: Steuervorteil durch Zusammenveranlagung ✓ Einzel vs. Splitting ✓ Steuerklassen-Empfehlung ✓ KI-Erklärung.',
    keywords: ['splitting rechner', 'ehegattensplitting rechner', 'ehegattensplitting berechnen', 'steuervorteil ehe', 'zusammenveranlagung rechner', 'steuerklassen ehepaar', 'splittingtarif', 'steuerklasse 3 5 rechner', 'splitting vorteil', 'steuererklärung ehepaar'],
    icon: '💍',
    beispiel: 'Paar mit zu versteuerndem Einkommen 60.000 € + 20.000 € (2026): Einzelveranlagung 15.803 €, Zusammenveranlagung (Splitting) 14.418 € → Splitting-Vorteil ca. 1.385 €. Bei gleich hohen Einkommen (je 40.000 €) ist der Vorteil 0 €.',
    faq: [
      {
        frage: 'Was ist das Ehegattensplitting?',
        antwort: 'Das Ehegattensplitting ist ein Steuerverfahren für Ehepaare und eingetragene Lebenspartner. Die Einkommen beider Partner werden addiert, halbiert, darauf wird die Einkommensteuer berechnet und das Ergebnis verdoppelt. Durch die progressive Besteuerung zahlt das Paar oft weniger Steuer als bei getrennter Veranlagung.',
      },
      {
        frage: 'Wann lohnt sich das Ehegattensplitting?',
        antwort: 'Der Vorteil ist am größten, wenn die Einkommen der Partner möglichst unterschiedlich sind. Bei gleichen Einkommen gibt es keinen Vorteil. Beispiel: Bei 80.000 € und 0 € kann der Vorteil über 8.000 € betragen. Bei 40.000 € und 40.000 € beträgt er 0 €.',
      },
      {
        frage: 'Welche Steuerklassenkombination ist optimal für Ehepaare?',
        antwort: 'Bei ähnlichen Gehältern ist IV/IV empfehlenswert. Bei deutlichem Gehaltsunterschied (über 60/40) kann III/V monatlich mehr Netto bringen, führt aber oft zu Nachzahlungen. Das Faktorverfahren (IV/IV mit Faktor) ist die genaueste Option und vermeidet Nachzahlungen.',
      },
      {
        frage: 'Lohnt sich das Splitting auch bei gleich hohen Gehältern?',
        antwort: 'Nein. Bei exakt gleichen Einkommen gibt es keinen Splitting-Vorteil, da die Halbierung der Summe genau die Einzeleinkommen ergibt. Erst bei einem Gehaltsunterschied entsteht ein Vorteil durch den Progressionsausgleich.',
      },
      {
        frage: 'Gilt das Ehegattensplitting auch für eingetragene Lebenspartnerschaften?',
        antwort: 'Ja, seit dem BVerfG-Beschluss 2013 und der „Ehe für alle" 2017 haben alle Ehepaare und eingetragenen Lebenspartnerschaften — unabhängig vom Geschlecht — die gleichen steuerlichen Rechte beim Ehegattensplitting.',
      },
      {
        frage: 'Wie wirkt sich die Steuerklassenwahl auf das Elterngeld aus?',
        antwort: 'Das Elterngeld basiert auf dem Nettoeinkommen der letzten 12 Monate vor der Geburt. Wer Elterngeld maximieren möchte, sollte mindestens 7 Monate vor dem Mutterschutz in Steuerklasse III wechseln. Das erhöht das Netto und damit das Elterngeld erheblich.',
      },
      {
        frage: 'Was ist das Faktorverfahren bei Steuerklasse IV/IV?',
        antwort: 'Beim Faktorverfahren wird der voraussichtliche Splitting-Vorteil bereits auf die monatliche Lohnsteuer umgerechnet. Beide Partner behalten Steuerklasse IV, aber mit einem Faktor unter 1, der die Steuerlast senkt. So wird der Splitting-Effekt monatlich berücksichtigt und Nachzahlungen werden vermieden.',
      },
    ],
    affiliate: [
      { programId: 'wiso', context: 'splitting' },
      { programId: 'smartsteuer', context: 'splitting' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was das Ehegattensplitting ist',
        html: `<p>Das <strong>Ehegattensplitting</strong> (§ 32a Abs. 5 EStG) ist das Verfahren, mit dem die Einkommensteuer für zusammenveranlagte Ehegatten und eingetragene Lebenspartner berechnet wird. Der Ablauf: Das <strong>gemeinsame zu versteuernde Einkommen (zvE)</strong> wird halbiert, auf diese Hälfte der normale Grundtarif angewendet und die so ermittelte Steuer anschließend wieder verdoppelt.</p><p>Der Effekt zeigt sich bei unterschiedlich hohen Einkommen: Statt dass der Mehrverdienende voll in die hohen Tarifzonen rutscht und der andere seinen Grundfreibetrag kaum nutzt, werden beide so behandelt, als hätten sie je die Hälfte verdient. Der progressive Tarif wird dadurch „geglättet". Dieser Rechner stellt die Zusammenveranlagung der getrennten Einzelveranlagung gegenüber und zeigt den <strong>Splitting-Vorteil</strong> in Euro. Eingegeben wird das <strong>zu versteuernde Einkommen je Partner</strong> — also das Einkommen nach Werbungskosten, Vorsorgeaufwendungen und Sonderausgaben, wie es im Steuerbescheid steht. Kinderfreibeträge wählt man im Rechner gesondert. Die folgenden Beispiele rechnen genauso und lassen sich mit denselben Eingaben im Rechner nachvollziehen.</p>`,
        // W187: vorher „Eingegeben wird das Bruttojahreseinkommen je Partner; daraus zieht der Rechner zunächst den Arbeitnehmer-Pauschbetrag (1.230 €) und die Sonderausgabenpauschale ab …“ — Rechner auf zvE-Eingabe umgestellt
      },
      {
        typ: 'vergleich',
        titel: 'Einzel- vs. Zusammenveranlagung (Paar mit zvE 60.000 € + 20.000 €)',
        spalteA: 'Einzelveranlagung',
        spalteB: 'Zusammenveranlagung (Splitting)',
        zeilen: [
          { kriterium: 'Steuerbemessung', a: 'jeder Partner getrennt nach Grundtarif', b: 'gemeinsames zvE halbiert, Grundtarif, verdoppelt' },
          { kriterium: 'ESt Partner A (zvE 60.000 €)', a: '14.233 €', b: 'wird zusammengefasst' },
          { kriterium: 'ESt Partner B (zvE 20.000 €)', a: '1.570 €', b: 'wird zusammengefasst' },
          { kriterium: 'Einkommensteuer gesamt', a: '15.803 €', b: '14.418 €' },
          { kriterium: 'Ergebnis', a: 'Summe beider Einzelsteuern', b: '1.385 € weniger Steuer' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Splitting-Vorteil: Paar mit zvE 60.000 € + 20.000 €',
        schritte: [
          { label: 'gemeinsames zvE', formel: '60.000 + 20.000', ergebnis: '80.000 €' },
          { label: 'halbiert', formel: '80.000 ÷ 2', ergebnis: '40.000 €' },
          { label: 'ESt auf 40.000 € (Grundtarif)', formel: '§ 32a EStG', ergebnis: '7.209 €' },
          { label: 'verdoppelt (Splitting-ESt)', formel: '7.209 × 2', ergebnis: '14.418 €' },
          { label: 'Einzelveranlagung zum Vergleich', formel: '14.233 + 1.570', ergebnis: '15.803 €' },
          { label: 'Splitting-Vorteil', formel: '15.803 − 14.418', ergebnis: '1.385 €' },
        ],
        fazit: 'Beim Splitting wird das gemeinsame zvE von 80.000 € halbiert, der Grundtarif auf 40.000 € angewendet (7.209 €) und das Ergebnis verdoppelt — macht 14.418 € Einkommensteuer. Würde jeder Partner einzeln veranlagt, zahlte Partner A auf 60.000 € bereits 14.233 € und Partner B auf 20.000 € weitere 1.570 €, zusammen 15.803 €. Der Splitting-Vorteil beträgt also 1.385 €. Er entsteht, weil der Grundfreibetrag und die niedrigen Tarifzonen des geringer verdienenden Partners durch die Zusammenveranlagung voll genutzt werden, statt teilweise ungenutzt zu bleiben. Solidaritätszuschlag und Kirchensteuer sind hier nicht berücksichtigt; sie würden den Vorteil meist sogar noch etwas erhöhen, weil auch ihre Freigrenzen beim Splitting günstiger greifen. Würde Partner B ebenfalls mehr verdienen, schrumpfte der Vorteil — bei zwei gleich hohen Einkommen verschwindet er ganz. Dieses eine Beispiel zeigt damit bereits die zentrale Regel: Der Splitting-Vorteil ist ein Maß für die Ungleichheit der Einkommen, nicht für deren Höhe.',
      },
      {
        typ: 'statistik',
        titel: 'Ehegattensplitting in Zahlen (2026)',
        werte: [
          { label: 'Grundfreibetrag bei Splitting', wert: '24.696 €', hinweis: 'doppelter Einzel-Grundfreibetrag bei Zusammenveranlagung' },
          { label: 'Vorteil bei gleichem Einkommen', wert: '0 €', hinweis: 'keine Glättung der Progression möglich' },
          { label: 'Beispiel 60.000 € + 20.000 € zvE', wert: '1.385 €', hinweis: 'Vorteil pro Jahr, ohne Soli/Kirchensteuer' },
          { label: 'Beispiel 80.000 € + 0 € zvE', wert: '8.046 €', hinweis: 'Maximum bei Alleinverdiener-Paar' },
        ],
      },
      {
        typ: 'text',
        titel: 'Warum der Vorteil bei ungleichen Einkommen entsteht',
        html: `<p>Der Splitting-Vorteil ist <strong>kein fester Bonus</strong>, sondern hängt allein davon ab, wie <strong>ungleich</strong> die Einkommen der Partner sind. Der Grund liegt in der Progression: Ein Alleinverdiener mit hohem zvE zahlt auf seine obersten Einkommensteile hohe Grenzsteuersätze, während der Grundfreibetrag und die niedrigen Zonen des nicht verdienenden Partners ungenutzt bleiben.</p><p>Das Splitting verteilt das gemeinsame Einkommen rechnerisch auf zwei Schultern. Dadurch sinkt der Anteil, der in den teuren oberen Zonen besteuert wird, und beide Grundfreibeträge kommen voll zur Geltung. Je größer der Einkommensunterschied, desto stärker wirkt diese Glättung — am größten ist der Vorteil, wenn nur ein Partner verdient. Verdienen beide exakt gleich viel, gibt es dagegen nichts zu glätten: Die Halbierung des gemeinsamen zvE ergibt dann genau die beiden Einzeleinkommen, die Zonenzuordnung bleibt identisch, und der Vorteil ist null. Aus dieser Logik folgt auch, dass der Vorteil nicht linear mit dem Einkommensunterschied wächst, sondern dort am stärksten zunimmt, wo der besser verdienende Partner in die steileren Tarifzonen hineinragt und der andere noch unter dem Grundfreibetrag liegt.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Gleiche Einkommen: kein Vorteil (zvE 40.000 € + 40.000 €)',
        spalteA: 'Einzelveranlagung',
        spalteB: 'Zusammenveranlagung (Splitting)',
        zeilen: [
          { kriterium: 'ESt je Partner (zvE 40.000 €)', a: '2 × 7.209 €', b: 'gemeinsames zvE 80.000 €' },
          { kriterium: 'Rechenweg', a: 'jeder einzeln im Grundtarif', b: '80.000 € ÷ 2 = 40.000 € → 7.209 € × 2' },
          { kriterium: 'Einkommensteuer gesamt', a: '14.418 €', b: '14.418 €' },
          { kriterium: 'Splitting-Vorteil', a: 'kein Unterschied', b: '0 €' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Splitting-Vorteil nach Einkommensverteilung (gemeinsames zvE 80.000 €)',
        kopf: ['Verteilung (Partner A + B)', 'Einzelveranlagung gesamt', 'Splitting gesamt', 'Splitting-Vorteil'],
        zeilen: [
          ['40.000 € + 40.000 €', '14.418 €', '14.418 €', '0 €'],
          ['50.000 € + 30.000 €', '14.765 €', '14.418 €', '347 €'],
          ['60.000 € + 20.000 €', '15.803 €', '14.418 €', '1.385 €'],
          ['70.000 € + 10.000 €', '18.264 €', '14.418 €', '3.846 €'],
          ['80.000 € + 0 €', '22.464 €', '14.418 €', '8.046 €'],
        ],
        // W187: vorher „(zvE-Framing, …)“
        fussnote: 'Grundtarif (Einzelveranlagung) nach § 32a EStG 2026, Werte vom Rechner berechnet (Eingabe zvE, ohne Soli/Kirchensteuer). Auffällig: Die Splitting-Steuer ist in allen Zeilen gleich (14.418 €), weil sie nur von der Summe der Einkommen abhängt — nicht von ihrer Verteilung. Die Einzelveranlagung dagegen steigt, je ungleicher die Einkommen werden. Genau diese wachsende Differenz ist der Splitting-Vorteil: null bei gleichem Einkommen, maximal beim Alleinverdiener-Paar. Liegt das gemeinsame zvE höher, fällt auch der Vorteil entsprechend größer aus, solange der Unterschied bestehen bleibt; bei einem gemeinsamen zvE von 100.000 € (alles bei einem Partner) erreicht er bereits rund 9.768 €. Solidaritätszuschlag und Kirchensteuer würden die Beträge zusätzlich leicht verschieben.',
      },
      {
        typ: 'text',
        titel: 'Wer profitiert und welche Voraussetzungen gelten',
        html: `<p>Die Zusammenveranlagung mit Splittingtarif steht <strong>Ehegatten und eingetragenen Lebenspartnern</strong> offen, die nicht dauernd getrennt leben und beide unbeschränkt steuerpflichtig sind (§§ 26, 26b EStG). Es genügt, dass diese Voraussetzungen an mindestens einem Tag des Jahres vorlagen — auch im Jahr der Eheschließung gilt das Splitting bereits für das gesamte Jahr.</p><p>Den größten Vorteil haben Paare mit <strong>stark unterschiedlichen Einkommen</strong> — etwa wenn ein Partner in Elternzeit, Teilzeit oder Rente ist. Bei annähernd gleichen Einkommen bringt das Splitting kaum oder nichts. Wählbar ist außerdem die getrennte Einzelveranlagung; sie lohnt sich nur in Sonderfällen, etwa bei bestimmten Lohnersatzleistungen mit Progressionsvorbehalt oder hohen außergewöhnlichen Belastungen eines Partners. Im Regelfall ist die Zusammenveranlagung für Verheiratete die günstigere Wahl — der Rechner zeigt die Differenz für die eigenen Zahlen konkret an. Das Finanzamt wählt nicht automatisch die beste Variante: In der Steuererklärung wird die Veranlagungsart angekreuzt, und nur die Zusammenveranlagung wendet den Splittingtarif an. Wer nichts angibt, wird im Zweifel zusammen veranlagt, sofern beide Partner zustimmen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Sonderfälle: Heirat, Trennung und Todesjahr',
        html: `<p>Rund um Lebensereignisse gelten besondere Regeln. Im <strong>Jahr der Heirat</strong> kann das Splitting für das gesamte Jahr genutzt werden, selbst wenn die Ehe erst im Dezember geschlossen wurde. Bei einer <strong>Trennung</strong> gilt umgekehrt: Für das Trennungsjahr ist die Zusammenveranlagung noch zulässig, ab dem folgenden Kalenderjahr nicht mehr — maßgeblich ist, ob die Eheleute zu Jahresbeginn noch zusammengelebt haben.</p><p>Ein eigener Fall ist das <strong>Todesjahr</strong>: Stirbt ein Ehepartner, kann für das Sterbejahr noch zusammen veranlagt werden, und im Folgejahr greift unter Voraussetzungen das sogenannte <strong>Gnadensplitting</strong> (Witwensplitting) — der hinterbliebene Partner wird einmalig weiter nach dem Splittingtarif besteuert. Auch ein <strong>Progressionsvorbehalt</strong> kann hineinspielen: Lohnersatzleistungen wie Eltern-, Kranken- oder Arbeitslosengeld sind zwar steuerfrei, erhöhen aber den Steuersatz auf das übrige Einkommen. In solchen Konstellationen kann ausnahmsweise die Einzelveranlagung günstiger sein — diese Sonderfälle bildet der Rechner nicht ab. Bei im Ausland lebenden oder beschränkt steuerpflichtigen Partnern ist die Zusammenveranlagung an zusätzliche Bedingungen geknüpft. Im Zweifel klärt das Finanzamt oder eine Steuerberatung, welche Veranlagung im Einzelfall zulässig und günstig ist.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Jahres-Splitting vs. Steuerklasse III/V',
        spalteA: 'Ehegattensplitting',
        spalteB: 'Steuerklasse III/V',
        zeilen: [
          { kriterium: 'Zeitpunkt', a: 'Jahresveranlagung (Steuererklärung)', b: 'monatlicher Lohnsteuerabzug' },
          { kriterium: 'Wirkung', a: 'bestimmt die endgültige Jahressteuer', b: 'verteilt nur die Vorauszahlung übers Jahr' },
          { kriterium: 'Einfluss auf die Gesamtsteuer', a: 'senkt die tatsächliche Steuer', b: 'keiner — gleicht sich bei der Veranlagung aus' },
          { kriterium: 'Folge bei der Steuererklärung', a: 'führt zur endgültigen, niedrigeren Jahressteuer', b: 'Nachzahlung (III/V) oder Erstattung (IV/IV) möglich' },
          { kriterium: 'Mehr Detail im', a: 'Splitting-Rechner (diese Seite)', b: 'Steuerklassen-Vergleich-Rechner' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Wann sich das Splitting lohnt — und was zu beachten ist',
        punkte: [
          'Splitting gilt nur für Verheiratete und eingetragene Lebenspartner mit Zusammenveranlagung (§§ 26, 26b EStG).',
          'Der Vorteil ist umso größer, je ungleicher die Einkommen sind — bei gleichem Einkommen ist er null.',
          'Maßgeblich ist das gemeinsame zu versteuernde Einkommen (zvE), nicht das Bruttogehalt.',
          'Der Splitting-Vorteil entsteht bei der Jahresveranlagung — unabhängig von der gewählten Steuerklasse.',
          'Auch im Jahr der Heirat gilt das Splitting bereits für das gesamte Jahr.',
          'Getrennte Einzelveranlagung nur in Sonderfällen prüfen (z. B. Lohnersatz mit Progressionsvorbehalt).',
          'Die Veranlagungsart wird in der Steuererklärung aktiv gewählt — der Splittingtarif gilt nur bei Zusammenveranlagung.',
          'Das Ergebnis ist eine Schätzung — maßgeblich ist der Steuerbescheid des Finanzamts.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Orientierung, keine Steuerberatung',
        text: 'Dieser Rechner bildet den Splittingtarif nach § 32a Abs. 5 EStG mit den ab 2026 geltenden Tarifwerten nach (Grundfreibetrag 12.348 €, bei Zusammenveranlagung 24.696 €). Er liefert eine Orientierung über den Splitting-Vorteil, keine verbindliche Steuerfestsetzung und keine Steuerberatung. Die tatsächliche Steuer hängt von vielen individuellen Faktoren ab; Solidaritätszuschlag und Kirchensteuer kommen je nach Fall hinzu, ebenso wirken sich Kinderfreibeträge, Werbungskosten und Sonderausgaben über das zvE aus. Die hier gezeigten Beispielwerte sind auf volle Euro gerundet und ohne Zuschläge gerechnet, damit der reine Splitting-Effekt sichtbar bleibt. Die amtliche, kostenlose Berechnung bietet der BMF-Steuerrechner unter bmf-steuerrechner.de. Für die persönliche Steuererklärung ist eine Steuerberaterin, ein Steuerberater oder ein Lohnsteuerhilfeverein die richtige Adresse — maßgeblich ist immer der Bescheid des Finanzamts.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Der Vorteil entscheidet sich bei der Veranlagung, nicht über die Steuerklasse',
        text: 'Ein häufiges Missverständnis: Die Steuerklasse III/V „bringt" den Splitting-Vorteil nicht. Der Vorteil entsteht ausschließlich bei der Jahresveranlagung durch den Splittingtarif — die Steuerklasse bestimmt nur, wie viel Lohnsteuer monatlich vorab einbehalten wird. Wer III/V wählt, hat unterm Jahr mehr Netto, muss aber oft nachzahlen; wer IV/IV wählt, bekommt eher etwas zurück. Die endgültige Jahressteuer ist in beiden Fällen identisch und entspricht dem Splitting-Ergebnis. Die Steuerklasse beeinflusst lediglich die Liquidität über das Jahr — und sie wirkt sich auf Lohnersatzleistungen wie Elterngeld aus, die am Netto bemessen werden. Welche Steuerklasse fürs monatliche Netto am besten passt, zeigt der Steuerklassen-Vergleich-Rechner.',
      },
    ],
    quellen: [
      { titel: '§ 32a EStG — Einkommensteuertarif (Abs. 5 Splittingverfahren)', url: 'https://www.gesetze-im-internet.de/estg/__32a.html', hinweis: 'Splittingtarif: gemeinsames zvE halbieren, Grundtarif, verdoppeln. Stand 2026.' },
      { titel: '§§ 26, 26b EStG — Veranlagung von Ehegatten', url: 'https://www.gesetze-im-internet.de/estg/__26.html', hinweis: 'Voraussetzungen der Zusammenveranlagung; Wahl zwischen Einzel- und Zusammenveranlagung.' },
      { titel: 'BMF — amtlicher Steuerrechner', url: 'https://www.bmf-steuerrechner.de', hinweis: 'Offizielle, kostenlose Berechnung von Lohn- und Einkommensteuer.' },
    ],
  },
  {
    slug: 'wohngeld-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Wohngeld-Rechner',
    beschreibung: 'Wohngeld berechnen: Prüfen Sie Ihren Anspruch und die voraussichtliche Höhe des Wohngelds nach dem Wohngeld-Plus-Gesetz 2026.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Wohngeld-Rechner 2026 — Anspruch & Höhe',
    metaDescription: 'Wohngeld berechnen: Anspruch und voraussichtliche Höhe nach Wohngeld-Plus-Gesetz 2026 ✓ Mietstufe ✓ Heizkostenpauschale ✓ KI-Erklärung.',
    keywords: ['wohngeld rechner', 'wohngeld berechnen', 'wohngeld 2026', 'wohngeld anspruch', 'wohngeld höhe', 'wohngeld plus', 'wohngeld mietstufe', 'wohngeldantrag', 'mietzuschuss berechnen', 'wohngeld einkommensgrenze'],
    icon: '🏠',
    // W185: vorher „Bereinigtes Einkommen: ca. 1.400 € | Geschätztes Wohngeld: ca. 296 €“ aus der stillgelegten
    // Lib-Pauschale (Brutto × 0,7 ohne Werbungskosten). Nach §§ 14, 16 WoGG: (24.000 − 1.230) × 0,7 ÷ 12 =
    // 1.328,25 €; Anlage 2/3 (2 Pers.: a 0,03, b 3,571E-4, c 3,040E-5), M 718,40 → z4 = 326,79 → 327 €.
    beispiel: '2-Personen-Haushalt, ein Verdiener mit 2.000 € brutto (steuer-, kranken- und rentenversicherungspflichtig), 600 € Bruttokaltmiete, Mietstufe III → Einkommen: (2.000 € − 102,50 € Werbungskostenpauschale) × 70 % = 1.328,25 € | Berücksichtigte Miete: 600 € gedeckelt auf 551 € Höchstbetrag + 24,80 € Klimakomponente = 575,80 €, dazu 142,60 € Heizkostenkomponente = 718,40 € | Wohngeld nach Anlage 2 WoGG: rund 327 €/Monat (Schätzung; genau rechnet der BMWSB-Wohngeldrechner, verbindlich ist der Bescheid der Wohngeldbehörde).', // W187: vorher „551 € (Höchstbetrag) + 142,60 € Heizkosten + 24,80 € Klima“ und „verbindlich ist der BMWSB-Wohngeldrechner“
    faq: [
      {
        frage: 'Habe ich Anspruch auf Wohngeld?',
        antwort: 'Anspruch auf Wohngeld haben Mieter und Eigentümer mit geringem Einkommen, die keine anderen Sozialleistungen (Grundsicherungsgeld, Sozialhilfe, BAföG mit Wohnkosten) beziehen. Die Einkommensgrenze hängt von der Haushaltsgröße und Mietstufe ab. Seit dem Wohngeld-Plus-Gesetz haben deutlich mehr Haushalte Anspruch — prüfen Sie es mit unserem Rechner.',
      },
      {
        // W185: vorher „erhält geschätzt rund 296 € monatlich“ (ohne Werbungskostenabzug); jetzt 327 € bzw. 245 € (20 %).
        frage: 'Wie hoch ist das Wohngeld 2026?',
        antwort: 'Die Höhe hängt von Haushaltsgröße, Einkommen, Miete und Mietstufe ab. Ende 2025 lag der durchschnittliche Wohngeldanspruch laut Statistischem Bundesamt bei 296 € im Monat (rund 1,3 Millionen Haushalte). Ein 2-Personen-Haushalt mit einem Verdiener (2.000 € brutto, steuer-, kranken- und rentenversicherungspflichtig) und 600 € Bruttokaltmiete in Mietstufe III kommt nach der Formel der Anlage 2 WoGG auf rund 327 € monatlich. Fällt keine Einkommensteuer an, sinkt der Pauschalabzug von 30 auf 20 Prozent und das Wohngeld auf rund 245 €. Genau, aber unverbindlich rechnet der Wohngeldrechner des BMWSB; verbindlich ist der Bescheid der Wohngeldbehörde.', // W187: vorher „Verbindlich rechnet der Wohngeldrechner des BMWSB.“
      },
      {
        frage: 'Was ist die Mietstufe und wo finde ich meine?',
        antwort: 'Die Mietstufe (I bis VII) spiegelt das Mietniveau Ihrer Gemeinde wider. Stufe I steht für günstige ländliche Gebiete, Stufe VII für teure Innenstadtlagen (z. B. München). Ihre Mietstufe finden Sie auf der Website des Bundesministeriums für Wohnen (bmwsb.bund.de) oder bei Ihrer Gemeindeverwaltung.',
      },
      {
        frage: 'Kann ich Wohngeld und Grundsicherungsgeld gleichzeitig bekommen?',
        antwort: 'Nein, Wohngeld und Grundsicherungsgeld schließen sich gegenseitig aus. Beim Grundsicherungsgeld sind die Wohnkosten bereits enthalten (Kosten der Unterkunft). Liegt Ihr Einkommen knapp über der Grundsicherungsgeld-Grenze, ist Wohngeld oft die bessere Wahl — weniger Auflagen, keine strenge Vermögensprüfung.',
      },
      {
        frage: 'Wo beantrage ich Wohngeld?',
        antwort: 'Den Antrag stellen Sie bei der Wohngeldstelle Ihrer Stadt- oder Gemeindeverwaltung. Benötigt werden: Personalausweis, Mietvertrag, Einkommensnachweise der letzten 3 Monate und ggf. Nachweise über Freibeträge. Viele Kommunen bieten auch Online-Anträge an.',
      },
      {
        frage: 'Wie lange dauert die Bearbeitung des Wohngeld-Antrags?',
        antwort: 'Die Bearbeitung dauert in der Regel 3 bis 6 Wochen, in Stoßzeiten auch länger. Wichtig: Wohngeld wird ab dem Monat der Antragstellung gezahlt, nicht rückwirkend. Stellen Sie den Antrag daher so früh wie möglich. Der Bewilligungszeitraum beträgt meist 12 Monate.',
      },
    ],
  },
  {
    slug: 'bafoeg-rechner',
    letzteAktualisierung: '2026-11-25',
    titel: 'BAföG-Rechner',
    beschreibung: 'BAföG berechnen: Anspruch und voraussichtliche Höhe der Ausbildungsförderung für Studierende und Schüler.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'BAföG-Rechner 2026 — Anspruch & Höhe',
    metaDescription: 'BAföG berechnen: Anspruch und Höhe für Studium und Schule ✓ Elterneinkommen ✓ Vermögen ✓ Wohnsituation ✓ KI-Erklärung.',
    keywords: ['bafög rechner', 'bafög berechnen', 'bafög 2026', 'bafög anspruch', 'bafög höhe', 'bafög höchstsatz', 'bafög elterneinkommen', 'bafög rückzahlung', 'studenten bafög', 'schüler bafög'],
    icon: '🎓',
    // W187: vorher „… auf ca. 636 €“ (Elternfreibetrag 2.415 €, Pauschale 21,6 % aufs Brutto, ESt ohne Splitting)
    beispiel: 'Student, eigene Wohnung, selbst versichert, Eltern unter Freibetrag → Höchstsatz 992 €/Monat (496 € Zuschuss + 496 € zinsloses Darlehen). Verdienen verheiratete Eltern z. B. 60.000 € brutto (ein Verdiener), sinkt der Betrag durch Anrechnung auf ca. 562 €.',
    faq: [
      {
        frage: 'Wie viel BAföG bekomme ich?',
        antwort: 'Die Höhe hängt von Ausbildungsart, Wohnsituation, eigenem Einkommen/Vermögen und dem Einkommen der Eltern ab. Der Höchstsatz für Studierende in eigener Wohnung liegt bei 992 € (2026, mit KV+PV-Zuschlag). Mit Kinderbetreuungszuschlag steigt er auf 1.152 €. Schüler erhalten maximal 666 € in eigener Wohnung.',
      },
      {
        frage: 'Wie viel dürfen meine Eltern verdienen, damit ich BAföG bekomme?',
        // W187: vorher „ca. 45.000-50.000 € … um ca. 730 € monatlich“
        antwort: 'Die Grenze hängt vom Familienstand und der Zahl der weiteren Kinder ab. Als Faustregel: Bei verheirateten Eltern, die nur für das studierende Kind aufkommen, gibt es den vollen BAföG-Satz bis rund 42.000–43.000 € Bruttojahreseinkommen (Arbeitnehmer, ohne Kirchensteuer). Der monatliche Freibetrag von 2.540 € steigt für jedes weitere Kind, das selbst nicht in einer förderfähigen Ausbildung steht, um 770 €; mit einem solchen Kind liegt die Grenze bei rund 58.000 €.',
      },
      {
        frage: 'Muss ich BAföG zurückzahlen?',
        antwort: 'Studien-BAföG: Ja, zu 50% als zinsloses Darlehen. Die Rückzahlung beginnt 5 Jahre nach Förderungsende mit mindestens 130 €/Monat. Maximum: 10.010 € — egal wie viel Sie erhalten haben. Schüler-BAföG: Nein, es ist ein reiner Zuschuss ohne Rückzahlung.',
      },
      {
        frage: 'Wie viel darf ich neben dem BAföG verdienen?',
        // W187: vorher Freibetrag 330 €, Pauschale 22,5 % — seit 01.01.2026 389 € (§ 23 Abs. 6, BGBl. 2025 I Nr. 279)
        antwort: 'Vom eigenen Einkommen bleiben 2026 nach § 23 BAföG 389 € im Monat anrechnungsfrei. Gerechnet wird dabei nicht mit dem Brutto: Zuerst gehen 102,50 € Werbungskosten-Pauschbetrag (1.230 € im Jahr) und 22,3 % Sozialpauschale ab. Ein Minijob bis 603 € brutto bleibt damit vollständig anrechnungsfrei. Bei höherem Verdienst wird der Teil über dem Freibetrag angerechnet — bei 1.000 € brutto im Monat sind das rund 308 €.',
      },
      {
        frage: 'Wie viel Vermögen darf ich haben?',
        antwort: 'Der Freibetrag liegt bei 15.000 € für unter 30-Jährige und 45.000 € für über 30-Jährige. Vermögen über dem Freibetrag wird auf 12 Monate verteilt und monatlich vom BAföG abgezogen. Zum Vermögen zählen Sparguthaben, Wertpapiere und Sachwerte — nicht jedoch Hausrat und ein angemessenes Auto.',
      },
      {
        frage: 'Gibt es elternunabhängiges BAföG?',
        antwort: 'Ja, in bestimmten Fällen: nach 5 Jahren Erwerbstätigkeit nach dem 18. Lebensjahr, bei Studienbeginn nach dem 30. Geburtstag, nach abgeschlossener Berufsausbildung plus 3 Jahren Berufserfahrung, oder wenn die Eltern nicht erreichbar sind. Dann wird kein Elterneinkommen angerechnet.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was BAföG ist',
        html: `<p>Das <strong>BAföG</strong> (Bundesausbildungsförderungsgesetz) ist eine <strong>einkommensabhängige Ausbildungsförderung</strong> für Studierende und Schüler, deren Familie die Ausbildung nicht allein finanzieren kann. Studierende erhalten es zur <strong>Hälfte als Zuschuss und zur Hälfte als zinsloses Staatsdarlehen</strong>; Schüler-BAföG ist ein reiner Zuschuss ohne Rückzahlung.</p><p>Wie viel man bekommt, ergibt sich aus dem <strong>Bedarf</strong> (je nach Ausbildung und Wohnsituation) abzüglich der <strong>Anrechnung</strong> von eigenem Einkommen, eigenem Vermögen und dem Einkommen der Eltern. Dieser Rechner schätzt den voraussichtlichen Förderbetrag für die eigene Situation. Wichtig zur Abgrenzung: Es geht hier um das Studierenden- und Schüler-BAföG für die <strong>Erstausbildung</strong> — die Förderung von Meister, Techniker oder Fachwirt regelt das separate Aufstiegs-BAföG (AFBG) mit eigenen Sätzen. Auch der Förderzeitraum unterscheidet sich: Studierenden-BAföG läuft über die Regelstudienzeit, das Aufstiegs-BAföG ist an eine konkrete Fortbildungsmaßnahme gebunden. Wer also bereits einen Berufsabschluss hat und sich weiterbildet, ist beim Aufstiegs-BAföG richtig — dieser Rechner bleibt beim klassischen Studium und der schulischen Ausbildung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wie sich der Förderbetrag ergibt',
        html: `<p>Die Rechnung folgt immer demselben Schema: <strong>Gesamtbedarf minus Anrechnung</strong>. Der Bedarf besteht aus dem Grundbedarf, der Wohnpauschale (bei eigener Wohnung) und Zuschlägen für die eigene Kranken- und Pflegeversicherung sowie für Kinder.</p><p>Von diesem Bedarf wird abgezogen, was als zumutbarer Eigenbeitrag gilt: <strong>eigenes Einkommen</strong> über dem Freibetrag, <strong>eigenes Vermögen</strong> über dem Freibetrag (auf zwölf Monate verteilt) und das <strong>anrechenbare Elterneinkommen</strong>. Beim Elterneinkommen werden vom Brutto zunächst der Werbungskosten-Pauschbetrag, eine Sozialpauschale von 22,3 % (höchstens 17.200 € im Jahr je Elternteil) und die Einkommensteuer abgezogen, dann der Elternfreibetrag; von dem, was darüber bleibt, fließen 50 % in die Anrechnung. Bleibt nach allen Abzügen ein Betrag von mindestens 10 € übrig, besteht ein BAföG-Anspruch — andernfalls lohnt der Antrag trotzdem, weil das Amt weitere Faktoren berücksichtigt. Die einzelnen Anrechnungen werden also nacheinander vom Bedarf abgezogen: Erst das eigene Einkommen und Vermögen, dann das Elterneinkommen. Genau diese Reihenfolge bildet der Rechner ab und zeigt für jeden Posten, wie stark er den Anspruch mindert.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Bedarfssätze und Höchstsatz (2026)',
        kopf: ['Situation', 'Betrag/Monat'],
        zeilen: [
          ['Studium, bei den Eltern wohnend', '534 €'],
          ['Studium, eigene Wohnung (Grundbedarf)', '855 €'],
          ['+ KV-/PV-Zuschlag (selbst versichert)', '+ 137 €'],
          ['= Höchstsatz Studium auswärts', '992 €'],
          ['+ Kinderbetreuungszuschlag je Kind', '+ 160 €'],
          ['Schüler, eigene Wohnung (je Schulform)', '666 € / 775 €'],
        ],
        fussnote: 'BAföG-Sätze Stand 2026 (§§ 12, 13, 13a, 14b BAföG; Werte seit 01.08.2024 nach dem 29. BAföG-ÄndG, gelten 2026 unverändert). Der Studien-Grundbedarf von 855 € enthält bereits die Wohnpauschale von 380 € (475 + 380). Der KV-/PV-Zuschlag (102 € + 35 €) kommt hinzu, wenn man sich selbst versichern muss — wer familienversichert ist, bleibt beim Grundbedarf. Mit einem Kind steigt der Höchstsatz auf 1.152 €. Bei schulischer Ausbildung gelten je nach Schulform niedrigere Sätze (276 € bzw. 498 € bei den Eltern, 666 € bzw. 775 € auswärts); Schüler-BAföG ist zudem ein reiner Zuschuss ohne Darlehensanteil.',
      },
      {
        typ: 'statistik',
        titel: 'BAföG-Eckwerte 2026',
        werte: [
          { label: 'Höchstsatz Studium auswärts', wert: '992 €/Mon', hinweis: 'mit KV-/PV-Zuschlag' },
          // W187: vorher 2.415 € / 1.605 € (Stand vor dem 29. BAföGÄndG)
          { label: 'Elternfreibetrag (verheiratet)', wert: '2.540 €/Mon', hinweis: 'sonst je Elternteil 1.690 €' },
          { label: 'Vermögensfreibetrag (unter 30 J.)', wert: '15.000 €', hinweis: 'ab 30 J. 45.000 €' },
          { label: 'Max. Darlehens-Rückzahlung', wert: '10.010 €', hinweis: 'gedeckelt, zinslos' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Höchstsatz: 992 € im Monat',
        schritte: [
          { label: 'Grundbedarf Studium, eigene Wohnung', formel: '475 + 380 Wohnpauschale', ergebnis: '855 €' },
          { label: '+ KV-Zuschlag', formel: 'selbst versichert', ergebnis: '102 €' },
          { label: '+ PV-Zuschlag', formel: '', ergebnis: '35 €' },
          { label: 'Gesamtbedarf', formel: '855 + 102 + 35', ergebnis: '992 €' },
          { label: 'Anrechnung (Eltern unter Freibetrag)', formel: '', ergebnis: '0 €' },
          { label: 'BAföG', formel: '50 % Zuschuss / 50 % Darlehen', ergebnis: '992 €' },
        ],
        fazit: 'Den Höchstsatz von 992 € erhält, wer in einer eigenen Wohnung studiert, sich selbst kranken- und pflegeversichern muss und dessen Eltern mit ihrem Einkommen unter dem Freibetrag liegen. Davon sind 496 € ein Zuschuss, den man nie zurückzahlt, und 496 € ein zinsloses Darlehen. Wer familienversichert ist (in der Regel bis 25 Jahre über die Eltern), erhält statt 992 € den Grundbedarf von 855 €, weil die KV-/PV-Zuschläge entfallen. Der Höchstsatz ist also der Ausgangspunkt, von dem die Anrechnung abgezogen wird. Solange die Eltern mit ihrem Einkommen unter dem Freibetrag bleiben und keine nennenswerten eigenen Einkünfte oder Vermögen vorhanden sind, wird der volle Betrag ausgezahlt — das ist der praktische Regelfall für viele Studienanfänger direkt nach dem Abitur.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Elternanrechnung: verheiratete Eltern, 60.000 € brutto',
        // W187: vorher Netto ≈ 3.126 € (21,6 % aufs Brutto, Grundtarif), Freibetrag 2.415 €, Anrechnung ≈ 356 €, BAföG ≈ 636 €
        schritte: [
          { label: 'Gesamtbedarf (selbst versichert)', formel: '', ergebnis: '992 €' },
          { label: 'Einkünfte der Eltern', formel: '60.000 € − 1.230 € Werbungskosten-Pauschbetrag (2026)', ergebnis: '58.770 €/Jahr' },
          { label: '− Sozialpauschale 22,3 %', formel: '§ 21 Abs. 2 BAföG', ergebnis: '− 13.106 €' },
          { label: '− Einkommensteuer (Splitting, geschätzt)', formel: '', ergebnis: '− 4.860 €' },
          { label: '= Einkommen nach § 21 BAföG', formel: '40.804 € ÷ 12', ergebnis: '≈ 3.400 €/Monat' },
          { label: '− Elternfreibetrag (verheiratet)', formel: '§ 25 Abs. 1 BAföG', ergebnis: '− 2.540 €' },
          { label: 'anrechenbar darüber', formel: '860 € × 50 %', ergebnis: '≈ 430 €' },
          { label: 'BAföG', formel: '992 − 430', ergebnis: '≈ 562 €' },
        ],
        fazit: 'Verdienen verheiratete Eltern zusammen 60.000 € brutto im Jahr (hier ein Hauptverdiener), bleibt nach Werbungskosten-Pauschbetrag, Sozialpauschale und Einkommensteuer ein anrechenbares Einkommen von rund 3.400 € im Monat. Davon zieht das BAföG-Amt den Elternfreibetrag von 2.540 € ab; von den verbleibenden rund 860 € werden 50 % angerechnet, also rund 430 €. Der BAföG-Anspruch sinkt damit von 992 € auf rund 562 €. Je höher das Elterneinkommen, desto stärker die Anrechnung — bei sehr hohen Einkommen entfällt der Anspruch ganz. Genau hier zeigt sich, warum eine pauschale Einkommensgrenze irreführend ist: Ob noch BAföG fließt, hängt nicht nur vom Bruttoeinkommen ab, sondern auch vom Familienstand, der Zahl der Geschwister in Ausbildung und davon, ob man auswärts wohnt. Deshalb lohnt sich die individuelle Berechnung fast immer.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Vermögensanrechnung: 20.000 € Erspartes',
        schritte: [
          { label: 'Gesamtbedarf', formel: 'Höchstsatz', ergebnis: '992 €' },
          { label: 'eigenes Vermögen', formel: '', ergebnis: '20.000 €' },
          { label: '− Vermögensfreibetrag (unter 30 J.)', formel: '§ 29 BAföG', ergebnis: '− 15.000 €' },
          { label: 'anrechenbar, auf 12 Monate', formel: '5.000 ÷ 12', ergebnis: '416,67 €' },
          { label: 'BAföG', formel: '992 − 416,67', ergebnis: '575,33 €' },
        ],
        fazit: 'Auch eigenes Vermögen wird angerechnet — allerdings erst über dem Freibetrag von 15.000 € (unter 30 Jahre; ab 30 sind es 45.000 €). Bei 20.000 € Erspartem sind 5.000 € anrechenbar; verteilt auf den zwölfmonatigen Bewilligungszeitraum sind das 416,67 € pro Monat, die den BAföG-Satz auf 575,33 € drücken. Zum Vermögen zählen Sparguthaben, Wertpapiere und Sachwerte — nicht aber Hausrat und ein angemessenes Auto. Wer kurz vor dem Antrag größere Anschaffungen plant, sollte den Stichtag der Vermögensermittlung kennen. Wichtig: Maßgeblich ist das Vermögen am Tag der Antragstellung. Bewusstes „Armrechnen" durch das Verschenken von Geld an Verwandte kurz vor dem Antrag erkennt das Amt jedoch und rechnet es als sogenanntes verschwendetes Vermögen weiterhin an.',
      },
      {
        typ: 'text',
        titel: 'Elternfreibeträge und Geschwister',
        html: `<p>Das Elterneinkommen wird nicht voll angerechnet, sondern erst oberhalb großzügiger <strong>Freibeträge</strong>. Bei <strong>verheirateten Eltern</strong> bleiben 2.540 € monatliches Einkommen anrechnungsfrei, bei getrennten oder alleinstehenden Eltern je Elternteil 1.690 €. Für jedes weitere <strong>Kind, das selbst nicht in einer förderfähigen Ausbildung steht</strong> (etwa ein jüngeres Schulkind), erhöht sich der Freibetrag um 770 €.</p><p>Solche Kinder wirken sogar doppelt zugunsten des Antragstellers: Sie heben nicht nur den Freibetrag, sondern senken auch die Anrechnungsquote um 5 Prozentpunkte je Kind (ausgehend von 50 %, § 25 Abs. 4 BAföG). Stehen Geschwister dagegen selbst in einer Ausbildung, die nach BAföG oder als Berufsausbildungsbeihilfe gefördert werden kann, wird der auf die Eltern entfallende Anrechnungsbetrag gleichmäßig auf alle diese Kinder aufgeteilt (§ 11 Abs. 4 BAföG). Deshalb haben Familien mit mehreren Kindern in Ausbildung oft auch bei höherem Elterneinkommen noch einen BAföG-Anspruch — es lohnt sich, das durchzurechnen. Maßgeblich ist übrigens das Elterneinkommen des vorletzten Kalenderjahres vor dem Bewilligungszeitraum; ist das Einkommen inzwischen deutlich gesunken (etwa durch Arbeitslosigkeit oder Rente), kann ein Aktualisierungsantrag gestellt werden, damit das aktuelle Einkommen zählt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Eigenes Einkommen, Nebenjob und Rückzahlung',
        html: `<p>Vom eigenen Einkommen bleiben 2026 <strong>389 € im Monat</strong> anrechnungsfrei (§ 23 BAföG) — gerechnet nach Abzug von 102,50 € Werbungskosten-Pauschbetrag und 22,3 % Sozialpauschale. Ein <strong>Minijob bis 603 €</strong> brutto bleibt damit vollständig anrechnungsfrei. Wer ein Kind hat, erhält zusätzlich einen <strong>Kinderbetreuungszuschlag von 160 € je Kind</strong>, der nicht zurückgezahlt werden muss.</p><p>Bei der <strong>Rückzahlung</strong> ist das Studierenden-BAföG besonders fair: Zurückgezahlt wird nur der Darlehensanteil (die Hälfte), und das erst fünf Jahre nach dem Ende der Förderungshöchstdauer, in Raten ab 130 € im Monat. Die <strong>Gesamtrückzahlung ist auf 10.010 € gedeckelt</strong> — egal, wie viel BAföG insgesamt geflossen ist. Wer wenig verdient, kann sich von der Rückzahlung freistellen lassen; bei Zahlung auf einen Schlag gibt es einen Nachlass. Schüler-BAföG muss gar nicht zurückgezahlt werden. Diese Deckelung auf 10.010 € ist der entscheidende Vorteil gegenüber einem normalen Kredit: Selbst wer über mehrere Jahre den Höchstsatz bezieht, zahlt am Ende nie mehr als diese Summe zurück — und das zinsfrei. Damit bleibt BAföG auch für den Darlehensteil deutlich günstiger als jede private Studienfinanzierung.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was den BAföG-Betrag bestimmt',
        punkte: [
          'Die Ausbildungsart: Studium oder Schule (jeweils unterschiedliche Bedarfssätze nach §§ 12/13 BAföG).',
          'Die Wohnsituation: bei den Eltern (534 €) oder eigene Wohnung (855 €, Höchstsatz 992 €).',
          'Eigene Kranken-/Pflegeversicherung: +137 € Zuschlag, wenn nicht familienversichert.',
          // W187: vorher 2.415 / 1.605 €, „Geschwister in Ausbildung … +730 €“, eigenes Einkommen über 330 €
          'Das Elterneinkommen abzüglich Werbungskosten-Pauschbetrag, Sozialpauschale (22,3 %), Steuer und Freibetrag (2.540 / 1.690 €).',
          'Weitere Kinder ohne förderfähige Ausbildung: höherer Freibetrag (+770 €) und niedrigere Anrechnungsquote; Geschwister in förderfähiger Ausbildung teilen sich die Anrechnung.',
          'Eigenes Einkommen über 389 €/Monat nach Pauschalen (2026; ein Minijob bis 603 € bleibt frei) und Vermögen über 15.000 € (unter 30 J.) werden angerechnet.',
          'Elternunabhängiges BAföG: in Sonderfällen zählt nur das eigene Einkommen, nicht das der Eltern.',
          'Das Ergebnis ist eine Schätzung — verbindlich entscheidet das Amt für Ausbildungsförderung.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine BAföG-Beratung',
        text: 'Dieser Rechner schätzt den BAföG-Anspruch mit den seit 01.08.2024 geltenden und 2026 unveränderten Werten (Höchstsatz Studium auswärts 992 €; §§ 11–14a, 21–30 BAföG). Er liefert eine Orientierung und ersetzt keine Sozial- oder BAföG-Beratung. Die tatsächliche Förderung hängt von vielen Einzelheiten ab (genaue Einkommensermittlung, Sonderfälle, elternunabhängige Förderung), die hier vereinfacht abgebildet sind. Maßgeblich ist der Bescheid des Amtes für Ausbildungsförderung bzw. des Studierendenwerks. Auch bei einem rechnerisch niedrigen Anspruch lohnt der Antrag — und er sollte rechtzeitig gestellt werden, weil BAföG erst ab dem Antragsmonat gezahlt wird, nicht rückwirkend. Den Antrag stellt man beim Studierendenwerk (Studium) bzw. beim Amt für Ausbildungsförderung (Schule), zunehmend digital über BAföG Digital. Bei Fragen helfen die BAföG-Beratungen der Studierendenwerke kostenlos weiter.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        // W185: vorher „geplante Erhöhung zum WS 2026/27 … Höchstsatz rund 1.052 € … Stand Mitte 2026“. Das WS 2026/27
        // läuft ohne Erhöhung; Regierungsentwurf 30. BAföGÄndG (BT-Drs. 21/8405, 1. Lesung 15.10.2026, an die
        // Ausschüsse überwiesen): Wohnpauschale 440 € zum SoSe 2027, Bedarfssatz 503 € zum WS 2027/28 (bundestag.de, KW 42).
        titel: 'Ausblick: BAföG-Reform ab 2027 geplant (noch nicht beschlossen)',
        text: 'Ausblick (geplant, noch nicht beschlossen): Der Regierungsentwurf des 30. BAföG-Änderungsgesetzes (BT-Drs. 21/8405, erste Lesung im Bundestag am 15.10.2026) sieht vor, die Wohnpauschale zum Sommersemester 2027 von 380 € auf 440 € und den Bedarfssatz für Studierende zum Wintersemester 2027/28 auf 503 € anzuheben. Für das laufende Wintersemester 2026/27 ändert sich nichts. Verbindlich gilt weiterhin der Höchstsatz von 992 € — dieser Rechner verwendet die aktuell geltenden Werte. Wer plant, sollte die offizielle Ankündigung des Bundesbildungsministeriums abwarten, bevor er mit höheren Sätzen kalkuliert. Sobald eine Erhöhung im Bundesgesetzblatt verkündet ist, werden die Werte in diesem Rechner zeitnah aktualisiert — bis dahin gelten bewusst die niedrigeren, rechtssicheren Beträge.',
      },
    ],
    quellen: [
      { titel: '§ 13 BAföG — Bedarf für Studierende', url: 'https://www.gesetze-im-internet.de/baf_g/__13.html', hinweis: 'Grundbedarf und Wohnpauschale; Höchstsatz Studium auswärts 855 € + Zuschläge. Stand 2026.' },
      { titel: '§ 13a BAföG — Kranken- und Pflegeversicherungszuschlag', url: 'https://www.gesetze-im-internet.de/baf_g/__13a.html', hinweis: 'KV-Zuschlag 102 € + PV-Zuschlag 35 € für selbst Versicherte → Höchstsatz 992 €.' },
      // W187: vorher „2.415 € / 1.605 €“; §§ 21, 23 ergänzt
      { titel: '§ 21 BAföG — Einkommensbegriff', url: 'https://www.gesetze-im-internet.de/baf_g/__21.html', hinweis: 'Einkünfte minus Steuern minus Sozialpauschale 22,3 % (höchstens 17.200 € jährlich).' },
      { titel: '§ 23 BAföG — Freibeträge vom Einkommen des Auszubildenden', url: 'https://www.gesetze-im-internet.de/baf_g/__23.html', hinweis: '389 € monatlich ab 01.01.2026 (Bekanntmachung BGBl. 2025 I Nr. 279; vorher 353 €).' },
      { titel: '§ 25 BAföG — Freibeträge vom Einkommen der Eltern', url: 'https://www.gesetze-im-internet.de/baf_g/__25.html', hinweis: 'Elternfreibeträge 2.540 € (verheiratet) / 1.690 € (je Elternteil sonst), 770 € je Kind ohne förderfähige Ausbildung; Anrechnungsquote (Abs. 4).' },
      { titel: '§ 29 BAföG — Freibeträge vom Vermögen', url: 'https://www.gesetze-im-internet.de/baf_g/__29.html', hinweis: 'Vermögensfreibetrag 15.000 € (unter 30 J.) bzw. 45.000 € (ab 30 J.).' },
      // W185: Beleg für die Ausblick-Box ergänzt.
      { titel: 'Deutscher Bundestag — 30. BAföG-Änderungsgesetz, erste Lesung (KW 42/2026)', url: 'https://www.bundestag.de/dokumente/textarchiv/2026/kw42-de-bafoeg-1223582', hinweis: 'Regierungsentwurf BT-Drs. 21/8405, am 15.10.2026 an die Ausschüsse überwiesen, noch nicht beschlossen.' },
    ],
  },
  {
    slug: 'aufstiegs-bafoeg-rechner',
    letzteAktualisierung: '2026-10-29',
    titel: 'Aufstiegs-BAföG-Rechner',
    beschreibung: 'Aufstiegs-BAföG („Meister-BAföG") berechnen: Zuschuss, Darlehen und Unterhaltsbeitrag für Meister, Techniker, Fachwirt und vergleichbare Aufstiegsfortbildungen.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Aufstiegs-BAföG 2026 — Meister-BAföG',
    metaDescription: 'Aufstiegs-BAföG 2026 berechnen: Zuschuss, Darlehen und Vollzuschuss-Unterhalt für Meister, Techniker, Fachwirt ✓ Erlass-Szenarien ✓ KI-Erklärung.',
    keywords: ['aufstiegs-bafög', 'meister-bafög', 'afbg', 'aufstiegs-bafög rechner', 'meister bafög 2026', 'meister bafög rechner', 'kfw aufstiegs-bafög', 'aufstiegsfortbildungsförderungsgesetz', 'fortbildungsförderung', 'meisterkurs finanzieren'],
    icon: '📜',
    beispiel: 'Meisterkurs Handwerk, Vollzeit, 12.000 € Lehrgangskosten, kein Einkommen, keine Kinder → Maßnahme: 6.000 € Zuschuss + 6.000 € KfW-Darlehen | Unterhaltsbeitrag: 1.019 €/Monat Vollzuschuss | Nach Bestehens-Erlass (50 %) zurückzuzahlen: 3.000 € | Bei Gründung zusätzlich 100 % Rest-Erlass: 0 €.',
    // W19-Goldstandard (YMYL): aufstiegs-bafoeg-rechner auf volle Tiefe (12 Bausteine,
    // ~1.560 W), Leitformat „vergleich" (4× dominant). Rechtsgrundlage AFBG i.d.F.
    // Art. 15 G v. 17.07.2023 (gesetze-im-internet.de/afbg), gegen Primärquellen geprüft
    // (Stand 06/2026): § 12 Maßnahmebeitrag 15.000 € / 50-50; § 10 Unterhalt 1.019 € VZ
    // Vollzuschuss; § 13b Bestehens-/Gründer-Erlass. Werte aus afbg-parameter.ts konsistent.
    // Kabinetts-Reform 07/2024 (18.000 €/60 %/160 €) NICHT in Kraft → nur als geplant erwähnt.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Aufstiegs-BAföG: zwei Bausteine, elternunabhängig, ohne Altersgrenze',
        html: `<p>Das <strong>Aufstiegs-BAföG</strong> nach dem Aufstiegsfortbildungsförderungsgesetz (AFBG) fördert berufliche Aufstiegsfortbildungen — den Weg vom Facharbeiter zum <strong>Meister, Techniker, Fachwirt, Betriebswirt oder staatlich anerkannten Erzieher</strong>. Es besteht aus zwei voneinander unabhängigen Bausteinen: dem <strong>Maßnahmebeitrag</strong> für die Lehrgangs- und Prüfungsgebühren und dem <strong>Unterhaltsbeitrag</strong> für die Lebenshaltung während einer Vollzeit-Fortbildung. Beide Bausteine werden getrennt berechnet und können auch einzeln anfallen.</p><p>Anders als das reguläre BAföG ist die Förderung <strong>elternunabhängig</strong> und kennt <strong>keine Altersgrenze</strong>: Auch wer mit 45 oder 55 Jahren noch den Meister anstrebt, hat Anspruch. Entscheidend ist die Abgrenzung — AFBG fördert ausschließlich die <strong>berufliche Aufstiegsfortbildung</strong> oberhalb des Facharbeiter-Niveaus, also Fortbildungen, die auf einer bereits abgeschlossenen Erstausbildung aufbauen. Ein Studium oder einen Schulabschluss deckt es nicht ab; dafür ist allein das reguläre BAföG zuständig. Förderfähig sind Fortbildungen ab der Niveaustufe 5 des Deutschen Qualifikationsrahmens, sofern noch keine vergleichbare Qualifikation erreicht wurde — auch eine zweite Aufstiegsfortbildung ist damit grundsätzlich möglich. Maßgeblich ist immer ein anerkannter Fortbildungsabschluss, nicht der reine Besuch eines Kurses.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Vollzeit oder Teilzeit: Was wird jeweils gefördert?',
        spalteA: 'Vollzeit-Fortbildung',
        spalteB: 'Teilzeit-Fortbildung',
        zeilen: [
          { kriterium: 'Maßnahmebeitrag', a: 'Lehrgangs- und Prüfungsgebühren bis 15.000 € werden zur Hälfte als Zuschuss und zur Hälfte als Darlehen gefördert', b: 'genau gleich wie bei Vollzeit — die Lehrgangs- und Prüfungsgebühren bis 15.000 € werden in voller Höhe berücksichtigt' },
          { kriterium: 'Unterhaltsbeitrag', a: '1.019 € Grundbedarf je Monat als 100 % Vollzuschuss, zuzüglich der Familienzuschläge', b: 'entfällt vollständig — bei Teilzeit gibt es keinen Anspruch auf den Unterhaltsbeitrag nach § 10 AFBG' },
          { kriterium: 'Lebenssituation', a: 'die Fortbildung ist die Hauptbeschäftigung, eine parallele Vollzeitstelle ist nicht vorgesehen', b: 'die Fortbildung läuft berufsbegleitend neben der Erwerbstätigkeit, häufig abends oder am Wochenende' },
          { kriterium: 'Typischer Fall', a: 'die mehrmonatige Meisterschule am Stück oder das Vollzeit-Technikerjahr an einer Fachschule', b: 'der Standardfall vieler Fachwirt- und Meisterkurse, die sich über ein bis zwei Jahre erstrecken' },
          { kriterium: 'Einkommensanrechnung', a: 'nur für den Unterhaltsbeitrag relevant, der Maßnahmebeitrag bleibt davon unberührt', b: 'spielt keine Rolle, weil ohne Unterhaltsbeitrag gar nichts angerechnet werden kann' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Unterhaltsbeitrag bei Vollzeit: Grundbedarf und Zuschläge',
        kopf: ['Bestandteil', 'Betrag pro Monat', 'Voraussetzung'],
        zeilen: [
          ['Grundbedarf alleinstehend', '1.019 €', '§ 10 AFBG, nur Vollzeit, 100 % Zuschuss'],
          ['Zuschlag Ehe- oder Lebenspartner', '+235 €', 'nicht dauernd getrennt lebend'],
          ['Zuschlag je Kind', '+235 €', 'je kindergeldberechtigtem Kind'],
          // W187: vorher „je Kind unter 14 Jahren“ ohne Einschränkung auf Alleinerziehende
          ['Kinderbetreuungszuschlag', '+150 €', 'nur Alleinerziehende, je Kind unter 14 oder mit Behinderung, auch bei Teilzeit (§ 10 Abs. 3 AFBG)'],
          ['Summe Alleinstehend', '1.019 €', 'ohne weitere Zuschläge'],
          ['Summe Alleinerziehend, 1 Kind unter 14', '1.404 €', '1.019 € + 235 € + 150 €'],
        ],
        fussnote: 'Der Unterhaltsbeitrag ist ein vollständiger Zuschuss und muss nie zurückgezahlt werden. Er wird ausschließlich bei Vollzeit-Maßnahmen gewährt und um eigenes sowie das Einkommen des Partners gemindert. Die Zuschläge gelten zusätzlich zum Grundbedarf und summieren sich, wie die beiden Beispielzeilen zeigen. Der Kinderbetreuungszuschlag ist kein Teil des Unterhaltsbeitrags: Er wird auch bei Teilzeit gezahlt und nicht um Einkommen gemindert. Stand: AFBG 2023, Werte 06/2026.',
      },
      {
        typ: 'vergleich',
        titel: 'Maßnahmebeitrag: Zuschuss-Anteil und KfW-Darlehen',
        spalteA: 'Zuschuss-Anteil (50 %)',
        spalteB: 'KfW-Darlehen (50 %)',
        zeilen: [
          { kriterium: 'Rückzahlung', a: 'wird zu keinem Zeitpunkt zurückgezahlt — der Zuschuss ist ein echtes Geschenk des Staates', b: 'ein zinsgünstiges Darlehen, das erst nach dem Ende der Fortbildung in Raten fällig wird' },
          { kriterium: 'Höhe', a: 'exakt die Hälfte der anerkannten Lehrgangs- und Prüfungsgebühren der Fortbildung', b: 'die andere Hälfte der anerkannten Lehrgangs- und Prüfungsgebühren der Fortbildung' },
          { kriterium: 'Höchstgrenze', a: 'bezogen auf maximal 15.000 € förderfähige Gebühren je Fortbildungsabschnitt', b: 'ebenfalls auf maximal 15.000 € begrenzt, die Auszahlung läuft über die KfW-Bankengruppe' },
          { kriterium: 'Meisterstück-Material', a: 'zusätzlich bis 2.000 € Materialkosten für das Meister- oder Prüfungsstück zu 50 % als Zuschuss', b: 'die übrigen 50 % der Materialkosten bis 2.000 € werden als zinsgünstiges Darlehen gewährt' },
          { kriterium: 'Spätere Reduzierung', a: 'nicht erforderlich — dieser Anteil ist von Anfang an geschenkt', b: 'durch Bestehens- und Gründer-Erlass lässt er sich nachträglich bis auf 0 € reduzieren' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Meisterkurs Vollzeit, 12.000 € Lehrgangskosten',
        schritte: [
          { label: 'Anerkannte Lehrgangskosten (Vollzeit)', formel: '12.000 € (unter dem Deckel von 15.000 €)', ergebnis: '12.000 €' },
          { label: 'Maßnahmebeitrag — Zuschuss-Anteil', formel: '12.000 € × 50 %', ergebnis: '6.000 €' },
          { label: 'Maßnahmebeitrag — KfW-Darlehen', formel: '12.000 € × 50 %', ergebnis: '6.000 €' },
          { label: 'Unterhaltsbeitrag (alleinstehend, Vollzuschuss)', formel: '1.019 € je Monat', ergebnis: '1.019 €/Mon' },
          { label: 'Restdarlehen nach Bestehens-Erlass', formel: '6.000 € − 50 %', ergebnis: '3.000 €' },
          { label: 'Restdarlehen nach Gründer-Erlass', formel: '3.000 € − 100 %', ergebnis: '0 €' },
        ],
        fazit: 'Von den 12.000 € Lehrgangskosten sind 6.000 € bereits durch den Zuschuss-Anteil sofort geschenkt. Wer die Abschlussprüfung besteht, muss vom verbleibenden Darlehen nur noch 3.000 € zurückzahlen — und wer sich anschließend selbständig macht und mindestens drei Jahre einen Betrieb im Haupterwerb führt, zahlt am Ende 0 €. Der Unterhaltsbeitrag von 1.019 € pro Monat bleibt in jedem dieser Fälle als reiner Vollzuschuss erhalten und muss nie zurückgezahlt werden.',
      },
      {
        typ: 'vergleich',
        titel: 'Rückzahlung des 6.000-€-Lehrgangsdarlehens: mit und ohne Erlass',
        spalteA: 'Verbleibendes Darlehen',
        spalteB: 'Rechtsgrundlage und Bedingung',
        zeilen: [
          { kriterium: 'Ohne Erlass', a: '6.000 € bleiben in voller Höhe als Schuld bestehen', b: 'tritt ein, wenn die Prüfung nicht bestanden wird und keine Gründung erfolgt — Tilgung mit mindestens 128 € pro Monat' },
          { kriterium: 'Mit Bestehens-Erlass', a: 'nur noch 3.000 € sind zurückzuzahlen', b: '§ 13b Abs. 1 AFBG — die Hälfte des bei Bestehen noch nicht fälligen Darlehens wird erlassen' },
          { kriterium: 'Mit Bestehens- und Gründer-Erlass', a: '0 € — das Darlehen ist vollständig getilgt', b: '§ 13b Abs. 2 AFBG — Existenzgründung mit mindestens drei Jahren Führung im Haupterwerb' },
          { kriterium: 'Maximale Ersparnis', a: 'bis zu 6.000 € müssen am Ende nicht zurückgezahlt werden', b: 'die beiden Erlass-Joker zusammen können das gesamte Lehrgangsdarlehen tilgen' },
          { kriterium: 'Zinsen bis dahin', a: '0 € fallen in der Anfangsphase an', b: 'während der Fortbildung und der anschließenden 24-monatigen Karenzzeit bleibt alles zins- und tilgungsfrei' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Rückzahlung des Darlehens an die KfW',
        text: 'Den Darlehensteil verwaltet die KfW-Bankengruppe. Während der gesamten Fortbildung und einer anschließenden Karenzzeit von zwei Jahren bleibt das Darlehen zins- und tilgungsfrei — insgesamt höchstens sechs Jahre lang muss nichts gezahlt werden. Erst danach beginnt die Rückzahlung mit einer Mindestrate von 128 € pro Monat, die sich über bis zu zehn Jahre erstrecken kann. Bei geringem eigenem Einkommen lässt sich eine Freistellung von der Rückzahlung beantragen (§ 13a AFBG): Wer unter den maßgeblichen Einkommensgrenzen liegt, muss vorübergehend nicht tilgen, ohne dass deshalb Zinsen auflaufen. Stirbt die geförderte Person, wird das gesamte Restdarlehen automatisch erlassen. Und wer die Abschlussprüfung beim ersten Versuch nicht besteht, kann sie wiederholen und den Bestehens-Erlass nach einem erfolgreichen zweiten Anlauf nachträglich noch in Anspruch nehmen.',
      },
      {
        typ: 'text',
        titel: 'Einkommens- und Vermögensanrechnung beim Unterhaltsbeitrag',
        html: `<p>Der Maßnahmebeitrag ist <strong>einkommens- und vermögensunabhängig</strong> — die Lehrgangskosten werden unabhängig vom Verdienst gefördert. Nur der Unterhaltsbeitrag wird gekürzt, wenn eigenes Einkommen vorhanden ist. Anders als beim regulären BAföG zählt das <strong>Elterneinkommen ausdrücklich nicht</strong>: AFBG ist konzeptionell ein Instrument für bereits Berufstätige, die sich neben oder nach dem Beruf weiterqualifizieren.</p><p>Angerechnet werden nur das eigene Einkommen, das Einkommen des Ehe- oder Lebenspartners sowie das eigene Vermögen. Die monatlichen Freibeträge betragen <strong>603 € für den Antragsteller</strong> (das entspricht der Minijob-Grenze 2026), <strong>850 € für den Partner</strong> und <strong>770 € je kindergeldberechtigtem Kind</strong>. Übersteigende Beträge fließen zu 50 % in die Anrechnung ein, je Kind sinkt diese Quote um 5 Prozentpunkte bis auf null — mit zwei oder mehr Kindern bleibt also ein größerer Teil des Verdienstes anrechnungsfrei. Der <strong>Vermögensfreibetrag</strong> liegt bei 45.000 € plus je 2.300 € für Partner und Kind. Bei mehreren geförderten Auszubildenden in der Familie kann sich der anrechenbare Betrag zusätzlich aufteilen. Prüfen Sie alternativ Ihren Anspruch auf <a href="/finanzen/bafoeg-rechner">reguläres BAföG</a> oder <a href="/finanzen/buergergeld-rechner">Grundsicherungsgeld</a>.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Aufstiegs-BAföG und reguläres BAföG im Vergleich',
        spalteA: 'Aufstiegs-BAföG (AFBG)',
        spalteB: 'Reguläres BAföG',
        zeilen: [
          { kriterium: 'Zweck', a: 'die berufliche Aufstiegsfortbildung zum Meister, Techniker, Fachwirt oder Betriebswirt', b: 'die schulische und akademische Erstausbildung, also Schule, Studium oder erste Berufsausbildung' },
          { kriterium: 'Elterneinkommen', a: 'wird grundsätzlich nicht angerechnet, da AFBG auf Berufstätige zielt', b: 'wird in der Regel angerechnet und mindert den möglichen Förderbetrag' },
          { kriterium: 'Altersgrenze', a: 'es gibt keine Altersgrenze für die Förderung', b: 'es bestehen faktische Grenzen, in der Regel bis 45 Jahre bei Maßnahmebeginn' },
          { kriterium: 'Lehrgangsgebühren', a: 'bis 15.000 € werden gefördert, davon 50 % als reiner Zuschuss', b: 'Lehrgangs- oder Studiengebühren werden überhaupt nicht gefördert' },
          { kriterium: 'Erlass-Joker', a: 'Bestehens-Erlass und Gründer-Erlass können das Darlehen bis auf null senken', b: 'ein vergleichbarer Bestehens- oder Gründer-Erlass existiert nicht' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Antrag auf Aufstiegs-BAföG: Schritt für Schritt',
        punkte: [
          'Antrag beim Amt für Ausbildungsförderung des Bundeslandes stellen — nicht bei der KfW und nicht beim Hochschul-BAföG-Amt.',
          'Den Antrag vor Lehrgangsbeginn einreichen: AFBG wird ab dem Monat der Antragstellung gewährt, nicht rückwirkend.',
          'FormBlatt 1 sowie aktuelle Einkommensnachweise beilegen.',
          'Den Lehrgangs- oder Fortbildungsvertrag des Bildungsträgers vorlegen.',
          'Nachweise über den beruflichen Werdegang (Ausbildung, Berufstätigkeit) beifügen.',
          'Bei Vollzeit zusätzlich Angaben zu Familienstand und Kindern für den Unterhaltsbeitrag machen.',
          'Eine Bearbeitungszeit von 4 bis 12 Wochen je nach Bundesland einplanen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Geplant, aber nicht beschlossen',
        text: 'Eine im Juli 2024 vom Bundeskabinett beschlossene AFBG-Reform sah vor, die Förderhöchstgrenze für Lehrgangskosten von 15.000 € auf 18.000 € anzuheben, den Zuschussanteil beim Maßnahmebeitrag von 50 % auf 60 % zu erhöhen und den Kinderbetreuungszuschlag von 150 € auf 160 € pro Kind zu steigern. Diese Reform hat im weiteren Gesetzgebungsverfahren jedoch keine parlamentarische Mehrheit gefunden und ist nicht in Kraft getreten. Maßgeblich bleibt weiterhin die Fassung des AFBG aus dem Jahr 2023. Drittquellen, die eine Verabschiedung oder ein Inkrafttreten im Lauf des Jahres 2026 in Aussicht stellen, sind durch die amtliche Gesetzeslage nicht gedeckt. Dieser Rechner verwendet deshalb bewusst die aktuell geltenden, rechtssicheren Werte — und wird angepasst, sobald eine Änderung tatsächlich im Bundesgesetzblatt verkündet ist.',
      },
      {
        typ: 'text',
        titel: 'Für wen sich Aufstiegs-BAföG besonders lohnt',
        html: `<p>Den größten Vorteil ziehen <strong>Handwerksmeister mit Gründungsabsicht</strong>: Wer die Meisterprüfung besteht und sich anschließend selbständig macht, indem er mindestens drei Jahre im Haupterwerb einen Betrieb führt, zahlt vom Lehrgangsdarlehen am Ende <strong>nichts zurück</strong> — die gesamte Lehrgangsförderung wird so zum Zuschuss. Aber auch ohne Gründung ist bereits die Hälfte der Lehrgangskosten geschenkt und die andere Hälfte zinsgünstig finanziert, sodass sich die Fortbildung in fast jedem Fall rechnet. Für viele Teilnehmer ist der Meister oder Techniker damit deutlich günstiger als ein vergleichbar teurer privat finanzierter Lehrgang.</p><p>Entscheidend ist der <strong>Zeitpunkt des Antrags</strong>: AFBG wird erst ab dem Monat der Antragstellung gewährt und niemals rückwirkend — stellen Sie den Antrag daher unbedingt vor Lehrgangsbeginn beim zuständigen Amt für Ausbildungsförderung. Auch Lehrgangs- und Prüfungsgebühren, die Sie selbst tragen, können als Fortbildungskosten die Steuerlast senken. Die Fahrten zum Lehrgangsort lassen sich zusätzlich steuerlich als Werbungskosten geltend machen; was dabei über das Jahr zusammenkommt, zeigt Ihnen der <a href="/arbeit/pendlerpauschale-rechner">Pendlerpauschale-Rechner</a>.</p>`,
      },
    ],
    faq: [
      {
        frage: 'Wer bekommt Aufstiegs-BAföG?',
        antwort: 'Alle Teilnehmer an förderfähigen Aufstiegsfortbildungen ab Niveaustufe 5 des Deutschen Qualifikationsrahmens (Meister, Techniker, Fachwirt, Betriebswirt, Erzieher mit staatlicher Anerkennung, Industriemeister u. a.). Voraussetzung ist in der Regel eine abgeschlossene Erstausbildung oder eine mindestens zweijährige einschlägige Berufstätigkeit. Keine Altersgrenze, keine Elterneinkommens-Anrechnung.',
      },
      {
        frage: 'Wie viel Aufstiegs-BAföG kann ich maximal bekommen?',
        antwort: 'Beim Maßnahmebeitrag 15.000 € Lehrgangskosten (7.500 € Zuschuss + 7.500 € Darlehen) plus bis zu 2.000 € Meisterstück-Materialkosten (50/50). Beim Unterhaltsbeitrag als Vollzeit-Alleinstehender 1.019 € pro Monat, mit Familienzuschlägen und Kinderbetreuungszuschlag deutlich mehr. Der Unterhaltsbeitrag ist ein 100 % Vollzuschuss nach § 12 Abs. 2 AFBG — keine Rückzahlung.',
      },
      {
        frage: 'Was ist der Bestehens- und Gründer-Erlass?',
        antwort: 'Bei bestandener Abschlussprüfung werden 50 % des bis dahin nicht fälligen Lehrgangsdarlehens erlassen (§ 13b Abs. 1 AFBG). Zusätzlich kann bei Existenzgründung im Haupterwerb mit mindestens drei Jahren Führung das verbleibende Restdarlehen zu 100 % erlassen werden (§ 13b Abs. 2 AFBG, seit 2020 ohne Mitarbeiter-Pflicht). Im Bestfall zahlen Sie 0 Euro zurück.',
      },
      {
        frage: 'Was ist der Unterschied zum normalen BAföG?',
        antwort: 'Reguläres BAföG ist für Erstausbildungen (Schüler/Studium). Aufstiegs-BAföG ist speziell für berufliche Aufstiegsfortbildungen wie Meister oder Techniker. Wichtige Unterschiede: Keine Elterneinkommens-Anrechnung, keine Altersgrenze, kein Höchstsatz-Limit (abhängig von Lehrgangskosten), zusätzlich Förderung der Lehrgangsgebühren bis 15.000 €, Bestehens- und Gründer-Erlass als besondere Anreize.',
      },
      {
        frage: 'Bekomme ich Aufstiegs-BAföG auch bei Teilzeit-Fortbildung?',
        antwort: 'Ja, aber nur den Maßnahmebeitrag (Lehrgangs- und Prüfungsgebühren). Den Unterhaltsbeitrag nach § 10 AFBG gibt es nur bei Vollzeit-Maßnahmen, weil die Teilzeit-Teilnahme neben einer Erwerbstätigkeit erfolgt. In der Praxis ist die Teilzeit-Variante bei berufsbegleitenden Fortbildungen (z. B. abends/wochenends) der Standardfall.',
      },
      {
        frage: 'Wo beantrage ich Aufstiegs-BAföG?',
        antwort: 'Beim Amt für Ausbildungsförderung Ihres Bundeslandes — nicht bei der KfW und nicht beim BAföG-Amt der Hochschule. Die zuständigen Ämter unterscheiden sich je Bundesland; Kontakte finden Sie auf aufstiegs-bafoeg.de. Der Antrag muss vor Lehrgangsbeginn gestellt werden — rückwirkend wird nicht bewilligt. Bearbeitungszeit: je nach Bundesland 4 bis 12 Wochen.',
      },
    ],
    quellen: [
      { titel: '§ 10 AFBG — Umfang der Förderung (Unterhaltsbeitrag)', url: 'https://www.gesetze-im-internet.de/afbg/__10.html', hinweis: 'Grundbedarf 1.019 €/Monat bei Vollzeit, Zuschläge für Partner/Kind, Kinderbetreuungszuschlag 150 €. Stand 2026.' },
      { titel: '§ 12 AFBG — Maßnahmebeitrag (Lehrgangs- und Prüfungsgebühren)', url: 'https://www.gesetze-im-internet.de/afbg/__12.html', hinweis: 'bis 15.000 € förderfähig, 50 % Zuschuss + 50 % KfW-Darlehen; Unterhaltsbeitrag 100 % Vollzuschuss.' },
      { titel: '§ 13b AFBG — Erlass des Darlehens', url: 'https://www.gesetze-im-internet.de/afbg/__13b.html', hinweis: 'Bestehens-Erlass 50 % (Abs. 1), Gründer-Erlass 100 % des Rests bei Existenzgründung (Abs. 2).' },
      { titel: 'BMBF — Aufstiegs-BAföG (Methodik und Antrag)', url: 'https://www.aufstiegs-bafoeg.de/', hinweis: 'amtliches Info-Portal des Bundesbildungsministeriums; Antragswege und Zuständigkeiten.' },
    ],
  },
  {
    slug: 'kindergeld-rechner',
    letzteAktualisierung: '2026-10-21',
    titel: 'Kindergeld-Rechner',
    beschreibung: 'Kindergeld 2026 berechnen und Günstigerprüfung: Kindergeld oder Kinderfreibetrag — was lohnt sich für Ihr Einkommen?',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Kindergeld 2026 — 259 € & Günstigerprüfung',
    metaDescription: 'Kindergeld 2026: 259 € pro Kind ✓ Günstigerprüfung Kindergeld vs. Kinderfreibetrag ✓ ab wann lohnt sich der Freibetrag ✓ KI-Erklärung.',
    keywords: ['kindergeld rechner', 'kindergeld 2026', 'kindergeld berechnen', 'kinderfreibetrag', 'günstigerprüfung', 'kindergeld höhe', '259 euro kindergeld', 'kinderfreibetrag 2026', 'kindergeld steuer', 'familienkasse'],
    icon: '👶',
    beispiel: 'Familie, zwei Kinder, 60.000 € Brutto, Zusammenveranlagung → Kindergeld: 518 €/Monat = 6.216 €/Jahr | Steuerersparnis Freibetrag: ca. 4.336 € → Kindergeld ist um 1.880 €/Jahr günstiger.',
    // W19-Goldstandard (YMYL): kindergeld-rechner auf volle Tiefe (15 Bausteine, ~1.560 W),
    // Leitformat „Tabellen-Nachschlagewerk" (4 Tabellen dominant). Alle Beträge gegen
    // Primärquelle geprüft (Stand 06/2026): § 66 EStG = 259 €/Monat (2026); § 32 Abs. 6 EStG =
    // 9.756 €/Kind gesamt (6.828 € sächlich + 2.928 € BEA); SSOT KINDERGELD_PRO_KIND_MONAT=259
    // + BEA_ZUSAMMEN_2026=2928 gespiegelt. Günstigerprüfung § 31 EStG. Keine
    // Kindergrundsicherung (nicht eingeführt). Kein Autorenblock. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Kindergeld 2026 — 259 Euro pro Kind und Monat',
        html: `<p>Das Kindergeld ist die zentrale familienpolitische Leistung in Deutschland. Seit dem <strong>1. Januar 2026</strong> beträgt es einheitlich <strong>259 Euro pro Kind und Monat</strong> — unabhängig davon, wie viele Kinder in der Familie leben. Die frühere Staffelung, bei der das dritte und jedes weitere Kind mehr Geld brachte, wurde bereits zum 1. Januar 2023 abgeschafft.</p><p>Gezahlt wird das Kindergeld von der <strong>Familienkasse</strong> der Bundesagentur für Arbeit, in der Regel an den Elternteil, bei dem das Kind lebt. Es ist <strong>einkommensunabhängig</strong>: Ob Geringverdiener oder Spitzenverdiener — jede Familie erhält denselben Betrag pro Kind. Über das Jahr summiert sich das auf <strong>3.108 Euro pro Kind</strong> (12 × 259 €).</p><p>Rechtsgrundlage ist § 66 Abs. 1 EStG. Steuerrechtlich gilt das Kindergeld als Vorausleistung auf den Kinderfreibetrag — welcher der beiden Vorteile am Ende greift, entscheidet das Finanzamt über die Günstigerprüfung.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kindergeld-Historie: Entwicklung pro Kind und Monat',
        kopf: ['Zeitraum', 'Kindergeld pro Kind / Monat', 'Anmerkung'],
        zeilen: [
          ['2021–2022', '219 € (1. Kind)', 'noch nach Kinderzahl gestaffelt'],
          ['Ab 2023', '250 €', 'Einheitsbetrag eingeführt, Staffelung abgeschafft'],
          ['2024', '250 €', 'unverändert'],
          ['2025', '255 €', '+ 5 € Inflationsausgleich'],
          ['Ab 2026', '259 €', '+ 4 € (§ 66 Abs. 1 EStG)'],
        ],
        fussnote: 'Seit 2023 erhält jedes Kind denselben Betrag — die frühere Staffelung nach der Reihenfolge der Kinder ist entfallen. Stand 06/2026.',
      },
      {
        typ: 'tabelle',
        titel: 'Kindergeld nach Kinderzahl (2026)',
        kopf: ['Kinder', 'Pro Monat', 'Pro Jahr'],
        zeilen: [
          ['1 Kind', '259 €', '3.108 €'],
          ['2 Kinder', '518 €', '6.216 €'],
          ['3 Kinder', '777 €', '9.324 €'],
          ['4 Kinder', '1.036 €', '12.432 €'],
          ['5 Kinder', '1.295 €', '15.540 €'],
        ],
        fussnote: 'Einfache Multiplikation: 259 € × Anzahl Kinder. Jedes Kind zählt gleich viel — es gibt keinen Zuschlag mehr für weitere Kinder.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahres-Kindergeld für eine Familie mit zwei Kindern',
        schritte: [
          { label: 'Kindergeld pro Kind und Monat (2026)', formel: '259 €', ergebnis: '259 €' },
          { label: 'Zwei Kinder pro Monat', formel: '259 € × 2', ergebnis: '518 €' },
          { label: 'Auf das Jahr gerechnet', formel: '518 € × 12', ergebnis: '6.216 €' },
        ],
        fazit: 'Eine Familie mit zwei Kindern erhält 2026 monatlich 518 Euro Kindergeld, über das Jahr 6.216 Euro. Pro Kind sind das 3.108 Euro jährlich — steuerfrei und einkommensunabhängig.',
      },
      {
        typ: 'text',
        titel: 'Was sich 2026 ändert — und was bleibt',
        html: `<p>Die wichtigste Änderung zum 1. Januar 2026 ist die Anhebung des Kindergeldes um <strong>4 Euro auf 259 Euro</strong> pro Kind und Monat. Parallel steigt der Kinderfreibetrag, sodass Kindergeld und Freibetrag im gesetzlich verankerten Gleichlauf bleiben. Beide Werte werden regelmäßig an das steuerfrei zu stellende Existenzminimum der Kinder angepasst.</p><p>Häufig kursiert die Annahme, das System werde durch eine <strong>Kindergrundsicherung</strong> ersetzt. Das ist nicht der Fall: Die geplante Zusammenlegung mehrerer Familienleistungen wurde nicht umgesetzt. Es bleibt beim bewährten Nebeneinander von Kindergeld, Kinderfreibetrag und Kinderzuschlag.</p><p>Bestehen bleibt auch der <strong>Kindersofortzuschlag</strong> von 25 Euro pro Monat, der einkommensschwache Familien zusätzlich entlastet und unbefristet weitergezahlt wird. Für die meisten Eltern ändert sich im Alltag also wenig — außer den 4 Euro mehr pro Kind, die die Familienkasse automatisch überweist, ohne dass ein neuer Antrag nötig wäre.</p><p><strong>Ab 2027: Kindergeld teils ohne Antrag.</strong> Nach dem Gesetz zur Einführung eines antragslosen Kindergeldes (BGBl. 2026 I Nr. 307) kann die Familienkasse ab dem 1. Januar 2027 bei Neugeborenen auf den Antrag verzichten: Vergibt das Bundeszentralamt für Steuern dem Kind nach der Geburt eine Steuer-ID, meldet es die Daten der Familienkasse (§ 67 Abs. 2, § 69 EStG). Nach Angaben der Bundesregierung gilt das zunächst ab Frühjahr 2027 für Familien, die bereits Kindergeld beziehen, und ab Ende 2027 auch für erste Kinder. Einen Anspruch auf die Zahlung ohne Antrag haben Eltern nicht; fehlen Daten oder gibt es Zweifel, bleibt es beim Antrag. Die Höhe des Kindergeldes ändert das Gesetz nicht.</p>`,
      },
      {
        typ: 'text',
        titel: 'Günstigerprüfung: Kindergeld oder Kinderfreibetrag?',
        html: `<p>Das Steuerrecht gewährt Eltern zwei Vorteile, die sich gegenseitig ausschließen: das <strong>Kindergeld</strong> oder den <strong>Kinderfreibetrag</strong>. Beide gleichzeitig gibt es nicht. Welcher günstiger ist, ermittelt das Finanzamt automatisch bei der Einkommensteuererklärung — die sogenannte <strong>Günstigerprüfung</strong> nach § 31 EStG.</p><p>Dazu rechnet das Finanzamt Ihre Steuer zweimal: einmal ohne und einmal mit Abzug des Kinderfreibetrags vom zu versteuernden Einkommen. Ist die <strong>Steuerersparnis durch den Freibetrag größer</strong> als das bereits ausgezahlte Kindergeld, wird der Freibetrag angesetzt und das Kindergeld gegengerechnet — Sie erhalten die Differenz erstattet. Ist das <strong>Kindergeld höher</strong> (der Normalfall bei niedrigen und mittleren Einkommen), bleibt es dabei.</p><p>Sie müssen dafür nichts ankreuzen: Die Auszahlung des Kindergeldes läuft ohnehin monatlich über die Familienkasse. Die Günstigerprüfung erfolgt allein über die Steuererklärung, sobald Sie die Anlage Kind ausfüllen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Kinderfreibetrag 2026: Bestandteile (§ 32 Abs. 6 EStG)',
        kopf: ['Bestandteil', 'Pro Elternteil', 'Zusammen (Verheiratete)'],
        zeilen: [
          ['Sächliches Existenzminimum', '3.414 €', '6.828 €'],
          ['BEA-Freibetrag (Betreuung, Erziehung, Ausbildung)', '1.464 €', '2.928 €'],
          ['Kinderfreibetrag gesamt', '4.878 €', '9.756 €'],
        ],
        fussnote: 'Bei Einzelveranlagung steht jedem Elternteil der halbe Freibetrag (4.878 €) zu, bei Zusammenveranlagung der volle Betrag von 9.756 € pro Kind. Der BEA-Freibetrag ist seit 2021 unverändert.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Günstigerprüfung bei hohem Einkommen — Freibetrag gewinnt',
        schritte: [
          { label: 'Kinderfreibetrag pro Kind (Zusammenveranlagung)', formel: '9.756 €', ergebnis: '9.756 €' },
          { label: 'Steuerersparnis bei 42 % Grenzsteuersatz', formel: '9.756 € × 42 %', ergebnis: '≈ 4.098 €' },
          { label: 'Kindergeld 2026 pro Jahr', formel: '259 € × 12', ergebnis: '3.108 €' },
          { label: 'Vorteil des Freibetrags', formel: '4.098 € − 3.108 €', ergebnis: '≈ 990 €' },
        ],
        fazit: 'Bei diesem Einkommen ist der Kinderfreibetrag günstiger. Das Finanzamt wendet ihn an, verrechnet das gezahlte Kindergeld und erstattet die Differenz von rund 990 Euro (zusätzlich sinken Solidaritätszuschlag und Kirchensteuer). Die Grenzsteuersatz-Werte sind illustrativ.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Günstigerprüfung bei mittlerem Einkommen — Kindergeld gewinnt',
        schritte: [
          { label: 'Kinderfreibetrag pro Kind (Zusammenveranlagung)', formel: '9.756 €', ergebnis: '9.756 €' },
          { label: 'Steuerersparnis bei ca. 28 % Grenzsteuersatz', formel: '9.756 € × 28 %', ergebnis: '≈ 2.732 €' },
          { label: 'Kindergeld 2026 pro Jahr', formel: '259 € × 12', ergebnis: '3.108 €' },
          { label: 'Vergleich', formel: '3.108 € > 2.732 €', ergebnis: 'Kindergeld höher' },
        ],
        fazit: 'Hier ist das Kindergeld günstiger (rund 376 Euro mehr als die Steuerersparnis). Es bleibt bei der monatlichen Auszahlung durch die Familienkasse, der Freibetrag wird nicht angewendet. Das ist der Normalfall für die meisten Familien.',
      },
      {
        typ: 'vergleich',
        titel: 'Kindergeld und Kinderfreibetrag im Direktvergleich',
        spalteA: 'Kindergeld',
        spalteB: 'Kinderfreibetrag',
        zeilen: [
          { kriterium: 'Auszahlung', a: 'monatlich von der Familienkasse', b: 'als Steuerersparnis bei der Veranlagung' },
          { kriterium: 'Höhe 2026', a: '259 € / Monat = 3.108 € / Jahr', b: 'bis 9.756 € Abzug vom zu versteuernden Einkommen' },
          { kriterium: 'Wirkung', a: 'fester Betrag, einkommensunabhängig', b: 'wirkt über den persönlichen Grenzsteuersatz' },
          { kriterium: 'Antrag nötig', a: 'ja, einmalig bei der Familienkasse (ab 2027 bei Neugeborenen teils ohne Antrag)', b: 'nein, Finanzamt prüft automatisch' },
          { kriterium: 'Günstig für', a: 'niedrige & mittlere Einkommen', b: 'höhere Einkommen (ab ~80.000 € zvE, verheiratet, 1 Kind)' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Ab welchem Einkommen lohnt der Kinderfreibetrag?',
        kopf: ['Konstellation', 'Voller Freibetrag', 'Ungefähre Schwelle (zvE)'],
        zeilen: [
          ['Verheiratet, 1 Kind', '9.756 € pro Kind', 'ca. 80.000–90.000 €'],
          ['Alleinstehend, 1 Kind', '4.878 € pro Kind', 'ca. 40.000–45.000 €'],
          ['Faustregel', 'Freibetrag × Grenzsteuersatz', '> Kindergeld/Jahr (3.108 €)'],
        ],
        fussnote: 'Richtwerte — die exakte Schwelle hängt von Kirchensteuer, Solidaritätszuschlag und weiteren Abzügen ab. Das Finanzamt rechnet im Einzelfall und wendet automatisch die günstigere Variante an.',
      },
      {
        typ: 'text',
        titel: 'Anspruch und Dauer: bis 18, bei Ausbildung bis 25',
        html: `<p>Kindergeld gibt es <strong>immer bis zum 18. Geburtstag</strong> des Kindes — ohne weitere Voraussetzungen. Danach kann der Anspruch unter bestimmten Bedingungen <strong>bis zum 25. Geburtstag</strong> fortbestehen: solange sich das Kind in einer Schul- oder Berufsausbildung, im Studium oder in einem Freiwilligendienst (FSJ, FÖJ, Bundesfreiwilligendienst) befindet.</p><p>Auch eine Übergangszeit von bis zu vier Monaten zwischen zwei Ausbildungsabschnitten ist abgedeckt, ebenso die Phase der Ausbildungsplatzsuche, wenn das Kind nachweislich ausbildungswillig ist. Als arbeitssuchend gemeldete Kinder werden bis zum 21. Geburtstag berücksichtigt.</p><p>Eine Besonderheit gilt nach einer <strong>abgeschlossenen Erstausbildung</strong>: Hier besteht der Anspruch nur weiter, wenn das Kind nicht mehr als 20 Stunden pro Woche arbeitet (Ausnahmen: Minijob, Ausbildungsdienstverhältnis). Bei einer <strong>Behinderung</strong>, die vor dem 25. Lebensjahr eingetreten ist, wird das Kindergeld unbefristet weitergezahlt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Anspruchsvoraussetzungen im Überblick',
        kopf: ['Situation des Kindes', 'Anspruch', 'Hinweis'],
        zeilen: [
          ['Unter 18 Jahre', 'ja, immer', 'unabhängig von Tätigkeit oder Einkommen'],
          ['18–25, Erstausbildung / Studium', 'ja', 'bis zum 25. Geburtstag'],
          ['18–25, Zweitausbildung', 'ja, eingeschränkt', 'nur bei ≤ 20 h/Woche Erwerbstätigkeit'],
          ['18–25, Ausbildungsplatz-Suche', 'ja', 'wenn nachweislich ausbildungswillig'],
          ['18–21, arbeitssuchend gemeldet', 'ja', 'Meldung bei der Agentur für Arbeit'],
          ['Übergangszeit zwischen Abschnitten', 'ja', 'bis zu 4 Monate'],
          ['Behinderung vor dem 25. LJ', 'unbefristet', 'wenn dadurch kein eigener Unterhalt möglich'],
        ],
        fussnote: 'Maßgeblich ist § 32 Abs. 4 EStG. Für Kinder über 18 muss der Ausbildungs- oder Studiennachweis der Familienkasse vorgelegt werden.',
      },
      {
        typ: 'text',
        titel: 'Sonderfälle: Trennung, Wechselmodell und weitere Leistungen',
        html: `<p>Kindergeld wird stets nur an <strong>eine bezugsberechtigte Person</strong> gezahlt. Leben die Eltern zusammen, bestimmen sie, auf wessen Konto das Geld fließt. Bei <strong>getrennt lebenden Eltern</strong> erhält es derjenige, in dessen Haushalt das Kind überwiegend lebt.</p><p>Beim <strong>Wechselmodell</strong>, bei dem das Kind etwa hälftig bei beiden Eltern wohnt, müssen sich die Eltern auf einen Berechtigten einigen; gelingt das nicht, entscheidet das Familiengericht. Beim Kindesunterhalt wird das Kindergeld <strong>zur Hälfte</strong> auf den Barunterhalt angerechnet (§ 1612b BGB). Auch <strong>Stief-, Pflege- und Adoptivkinder</strong> begründen einen Anspruch, sobald sie im Haushalt leben.</p><p>Neben dem Kindergeld gibt es weitere Familienleistungen: den einkommensabhängigen <strong>Kinderzuschlag</strong> für Geringverdiener, den <strong>Entlastungsbetrag für Alleinerziehende</strong> (4.260 € plus 240 € je weiteres Kind) sowie das <a href="/finanzen/elterngeld-rechner">Elterngeld</a> in den ersten Lebensmonaten.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kindergeld & Kinderfreibetrag auf einen Blick',
        werte: [
          { label: 'Kindergeld pro Kind / Monat', wert: '259 €', hinweis: 'einheitlich, einkommensunabhängig (§ 66 EStG)' },
          { label: 'Kindergeld pro Kind / Jahr', wert: '3.108 €', hinweis: '12 × 259 €' },
          { label: 'Kinderfreibetrag pro Kind', wert: '9.756 €', hinweis: 'Zusammenveranlagung; § 32 Abs. 6 EStG' },
          { label: 'Freibetrag lohnt ab ca.', wert: '80.000–90.000 €', hinweis: 'zu versteuerndes Einkommen, verheiratet, 1 Kind' },
          { label: 'Rückwirkende Auszahlung', wert: 'max. 6 Monate', hinweis: '§ 70 Abs. 1 EStG' },
          { label: 'Anspruchsende', wert: '18 / 25 Jahre', hinweis: 'bei Ausbildung oder Studium bis 25' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Kindergeld beantragen — Schritt für Schritt',
        punkte: [
          'Antrag bei der Familienkasse der Bundesagentur für Arbeit stellen — in der Regel online, schriftlich mit eigenhändiger Unterschrift ebenfalls möglich.',
          'Steuer-Identifikationsnummer von Kind und antragstellendem Elternteil bereithalten.',
          'Geburtsurkunde nur beifügen, wenn das Kind im Ausland geboren wurde oder dort lebt (Kopie, kein Original).',
          'IBAN des Auszahlungskontos angeben.',
          'Bei Kindern über 18: Nachweis über Ausbildung, Studium oder Freiwilligendienst beilegen.',
          'Vorab klären, wer das Kindergeld erhält — nur ein Elternteil ist bezugsberechtigt.',
          'Antrag zeitnah stellen: rückwirkend wird höchstens 6 Monate gezahlt.',
          'Ab 2027 kann die Familienkasse bei Neugeborenen ohne Antrag zahlen — kommt nach der Geburt kein Bescheid, den Antrag selbst stellen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Häufige Fehler beim Kindergeld',
        text: 'Drei Fehler kosten Familien regelmäßig Geld. Erstens die 6-Monats-Frist: Wer den Antrag verschleppt, bekommt rückwirkend höchstens ein halbes Jahr ausgezahlt (§ 70 Abs. 1 EStG) — der Rest verfällt ersatzlos. Zweitens der vergessene Nachweis bei volljährigen Kindern: Wird der Ausbildungs- oder Studiennachweis nicht rechtzeitig nachgereicht, stellt die Familienkasse die Zahlung ein. Drittens die Doppelbezug-Falle bei getrennten Eltern: Beziehen beide Elternteile gleichzeitig Kindergeld für dasselbe Kind, fordert die Familienkasse die Überzahlung später zurück. Klären Sie deshalb vorab eindeutig, wer das Kindergeld erhält, und melden Sie Änderungen (Ausbildungsende, Auszug, Trennung) zeitnah.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Antrag direkt nach der Geburt stellen',
        text: 'Stellen Sie den Kindergeldantrag möglichst kurz nach der Geburt bei der Familienkasse — am einfachsten online. Wichtig: Rückwirkend zahlt die Familienkasse höchstens für die letzten 6 Monate (§ 70 Abs. 1 EStG), wer zu lange wartet, verliert bares Geld. Ab dem 1. Januar 2027 kann die Familienkasse bei Neugeborenen auf den Antrag verzichten (§ 67 Abs. 2 EStG); darüber entscheidet sie selbst. Kommt nach der Geburt kein Bescheid, stellen Sie den Antrag wie bisher.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Keine Steuerberatung — das Finanzamt prüft automatisch',
        text: 'Dieser Rechner liefert eine unverbindliche Orientierung und ersetzt keine Steuerberatung. Sie müssen sich nicht zwischen Kindergeld und Kinderfreibetrag entscheiden: Das Kindergeld wird ohnehin ausgezahlt, und das Finanzamt führt die Günstigerprüfung bei der Steuererklärung automatisch durch. Eine Kindergrundsicherung wird nicht eingeführt — es bleibt beim bewährten System aus Kindergeld und Kinderfreibetrag.',
      },
    ],
    faq: [
      {
        frage: 'Wie hoch ist das Kindergeld 2026?',
        antwort: 'Das Kindergeld beträgt seit dem 1. Januar 2026 einheitlich 259 € pro Kind und Monat (vorher 255 € in 2025) — unabhängig von der Anzahl der Kinder. Bei zwei Kindern sind das 518 €, bei drei Kindern 777 € monatlich. Die frühere Staffelung nach Kinderzahl wurde abgeschafft.',
      },
      {
        frage: 'Kindergeld oder Kinderfreibetrag — was ist besser?',
        antwort: 'Das Finanzamt prüft bei der Steuererklärung automatisch, was für Sie günstiger ist (Günstigerprüfung). Für die meisten Familien ist das Kindergeld günstiger. Ab einem Bruttoeinkommen von etwa 80.000-90.000 € (verheiratet, 1 Kind) kann der Kinderfreibetrag mehr Steuerersparnis bringen als das Kindergeld wert ist.',
      },
      {
        frage: 'Wie hoch ist der Kinderfreibetrag 2026?',
        antwort: 'Der Kinderfreibetrag beträgt 2026 pro Elternteil 3.414 € sächlich plus 1.464 € BEA-Freibetrag, also 4.878 € pro Elternteil und Kind. Bei Zusammenveranlagung wird der volle Freibetrag von 9.756 € pro Kind vom zu versteuernden Einkommen abgezogen.',
      },
      {
        frage: 'Bis wann gibt es Kindergeld?',
        antwort: 'Grundsätzlich bis zum 18. Geburtstag des Kindes. Bei Berufsausbildung, Studium, Freiwilligendienst (FSJ/BFD) oder Arbeitssuche besteht der Anspruch bis zum 25. Geburtstag. Bei Behinderung kann das Kindergeld unbegrenzt weitergezahlt werden, wenn die Behinderung vor dem 25. Lebensjahr eingetreten ist.',
      },
      {
        frage: 'Wie beantrage ich Kindergeld?',
        antwort: 'Kindergeld beantragen Sie bei der Familienkasse der Bundesagentur für Arbeit, in der Regel online; ein schriftlicher Antrag mit eigenhändiger Unterschrift ist weiterhin möglich (§ 67 EStG). Für ein Kind unter 18 Jahren genügen meist die Steuer-ID des Kindes, Ihre eigene Steuer-ID und die IBAN. Eine Kopie der Geburtsurkunde braucht die Familienkasse nur, wenn das Kind im Ausland geboren wurde oder dort lebt. Rückwirkend wird Kindergeld höchstens für 6 Monate gezahlt (§ 70 Abs. 1 EStG) — stellen Sie den Antrag also zeitnah nach der Geburt. Ab dem 1. Januar 2027 kann die Familienkasse bei Neugeborenen auf den Antrag verzichten (§ 67 Abs. 2 EStG); nach Angaben der Bundesregierung zunächst ab Frühjahr 2027 für Familien, die bereits Kindergeld beziehen, ab Ende 2027 auch für erste Kinder.',
      },
      {
        frage: 'Wird Kindergeld bei der Steuer angerechnet?',
        antwort: 'Ja, wenn Sie vom Kinderfreibetrag profitieren. Das Finanzamt berechnet die Steuer mit Kinderfreibetrag und zieht dann das bereits gezahlte Kindergeld von der Steuerersparnis ab. Ist der Freibetrag günstiger, erhalten Sie die Differenz erstattet. Ist das Kindergeld günstiger, bleibt es bei der Auszahlung durch die Familienkasse und der Freibetrag wird nicht angewendet.',
      },
    ],
    quellen: [
      { titel: '§ 66 EStG: Höhe des Kindergeldes', url: 'https://www.gesetze-im-internet.de/estg/__66.html', hinweis: '259 €/Monat pro Kind (2026)' },
      { titel: '§ 32 EStG: Kinderfreibetrag und Berücksichtigung von Kindern', url: 'https://www.gesetze-im-internet.de/estg/__32.html', hinweis: '9.756 €/Kind gesamt (2026); Anspruch bis 18 bzw. 25' },
      { titel: '§ 31 EStG: Familienleistungsausgleich (Günstigerprüfung)', url: 'https://www.gesetze-im-internet.de/estg/__31.html', hinweis: 'automatischer Vergleich Kindergeld vs. Kinderfreibetrag' },
      { titel: '§ 67 EStG: Antrag', url: 'https://www.gesetze-im-internet.de/estg/__67.html', hinweis: 'elektronischer Antrag als Regel, schriftlich mit Unterschrift möglich; ab 01.01.2027 Abs. 2: Verzicht auf den Antrag bei Neugeborenen' },
      { titel: '§ 70 EStG: Festsetzung und Zahlung des Kindergeldes', url: 'https://www.gesetze-im-internet.de/estg/__70.html', hinweis: 'rückwirkende Auszahlung nur für die letzten 6 Monate vor dem Antragsmonat' },
      { titel: 'BGBl. 2026 I Nr. 307: Gesetz zur Einführung eines antragslosen Kindergeldes', url: 'https://www.recht.bund.de/bgbl/1/2026/307/VO.html', hinweis: 'verkündet 20.10.2026, in Kraft 01.01.2027' },
      { titel: 'Familienkasse: Nachweise und Bescheinigungen', url: 'https://www.arbeitsagentur.de/familie-und-kinder/infos-rund-um-kindergeld/nachweise-einreichen', hinweis: 'unter 18 Jahren in der Regel nur die Steuer-IDs; Geburtsurkunde bei Geburt im Ausland' },
    ],
    affiliate: [
      { programId: 'wiso', context: 'kindergeld' },
      { programId: 'cosmosdirekt', context: 'juniorSparplan' },
    ],
  },
  {
    slug: 'pflegegeld-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Pflegegeld-Rechner',
    beschreibung: 'Pflegegeld berechnen: Leistungen der Pflegeversicherung nach Pflegegrad — Pflegegeld, Pflegesachleistung und Kombinationsleistung.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Pflegegeld-Rechner 2026 — Nach Pflegegrad',
    metaDescription: 'Pflegegeld 2026 berechnen: Pflegegeld, Sachleistung und Kombinationsleistung nach Pflegegrad 1-5 ✓ Alle Zusatzleistungen ✓ KI-Erklärung.',
    keywords: ['pflegegeld rechner', 'pflegegeld 2026', 'pflegegrad', 'pflegesachleistung', 'kombinationsleistung', 'pflegeversicherung', 'pflegeheim eigenanteil', 'entlastungsbetrag', 'verhinderungspflege', 'kurzzeitpflege'],
    icon: '🏥',
    beispiel: 'Pflegegrad 3, häusliche Pflege durch Angehörige → 599 € Pflegegeld/Monat + 131 € Entlastungsbetrag = 730 € monatlich | Zusätzlich: gemeinsamer Jahresbetrag bis 3.539 € für Verhinderungs- und Kurzzeitpflege (§ 42a SGB XI).',
    faq: [
      {
        frage: 'Wie hoch ist das Pflegegeld 2026?',
        antwort: 'Das Pflegegeld beträgt 2026 monatlich: Pflegegrad 1: 0 € (nur Entlastungsbetrag), Grad 2: 347 €, Grad 3: 599 €, Grad 4: 800 €, Grad 5: 990 €. Es wird steuerfrei direkt an die pflegebedürftige Person gezahlt, wenn diese zu Hause von Angehörigen gepflegt wird. Zusätzlich erhält jeder Pflegegrad 131 € Entlastungsbetrag.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Pflegegeld und Pflegesachleistung?',
        antwort: 'Pflegegeld wird an die pflegebedürftige Person gezahlt und ist für die Pflege durch Angehörige, Freunde oder Nachbarn gedacht. Pflegesachleistung wird direkt an einen zugelassenen Pflegedienst überwiesen und ist deutlich höher (z. B. Grad 3: 1.497 € statt 599 €). Sie darf nur für professionelle Dienstleistungen verwendet werden, nicht für private Helfer.',
      },
      {
        frage: 'Was ist die Kombinationsleistung?',
        antwort: 'Die Kombinationsleistung ermöglicht es, Pflegegeld und Pflegesachleistung zu kombinieren. Wenn der Pflegedienst beispielsweise 50 % der maximalen Sachleistung ausschöpft, gibt es 50 % des Pflegegelds zusätzlich. So lassen sich Familie und Profi-Pflege flexibel kombinieren. Der Anteil kann alle 6 Monate neu festgelegt werden.',
      },
      {
        frage: 'Wer stellt den Pflegegrad fest?',
        antwort: 'Den Pflegegrad stellt der Medizinische Dienst (MD, früher MDK) im Auftrag der Pflegekasse fest. Bei Privatversicherten übernimmt das Medicproof. Ein Gutachter kommt zur pflegebedürftigen Person nach Hause und bewertet die Selbstständigkeit in 6 Lebensbereichen nach einem Punktesystem (NBA). Das Verfahren dauert nach Antragstellung 25 Arbeitstage. Einen Widerspruch kann man innerhalb eines Monats nach Bescheid einlegen.',
      },
      {
        frage: 'Wird das Pflegegeld auf Grundsicherungsgeld (Bürgergeld) angerechnet?',
        antwort: 'Nein. Pflegegeld ist eine zweckgebundene Leistung der Pflegeversicherung und wird NICHT auf Grundsicherungsgeld, Grundsicherung oder Wohngeld angerechnet. Es bleibt der pflegebedürftigen Person bzw. den Angehörigen in voller Höhe zur Verfügung. Auch bei der Einkommensteuer bleibt Pflegegeld steuerfrei.',
      },
      {
        frage: 'Wie beantrage ich einen höheren Pflegegrad?',
        antwort: 'Formlos per Brief, Telefon oder Online-Formular bei der Pflegekasse der eigenen Krankenkasse. Die Kasse beauftragt den MD mit einer erneuten Begutachtung. Tipp: Führen Sie vorher ein Pflegetagebuch über 1–2 Wochen, in dem Sie alle Hilfen und den zeitlichen Aufwand dokumentieren. Das hilft bei der Begutachtung. Bei Ablehnung haben Sie einen Monat Zeit für einen kostenfreien Widerspruch.',
      },
    ],
    affiliate: [
      { programId: 'burdaZahn', context: 'pflegegeld' },
      { programId: 'cosmosdirekt', context: 'tagesgeld' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Pflegegeld ist',
        html: `<p>Das <strong>Pflegegeld</strong> (§ 37 SGB XI) ist eine Geldleistung der gesetzlichen Pflegeversicherung für Menschen, die <strong>zu Hause</strong> gepflegt werden — nicht von einem Pflegedienst, sondern von <strong>Angehörigen, Freunden oder Nachbarn</strong>. Es wird direkt an die pflegebedürftige Person ausgezahlt und steht zur freien Verfügung, etwa um die pflegenden Angehörigen finanziell anzuerkennen.</p><p>Wie hoch das Pflegegeld ist, hängt allein vom <strong>Pflegegrad</strong> ab (2 bis 5). Pflegegrad 1 erhält <strong>kein Pflegegeld</strong> — dafür aber den Entlastungsbetrag und weitere Leistungen. Die Höhe ist gesetzlich festgelegt und seit der Erhöhung zum 01.01.2025 (Pflegeunterstützungs- und -entlastungsgesetz, +4,5 %) auch 2026 unverändert. Dieser Rechner zeigt, welche Leistung bei welchem Pflegegrad zusteht — Pflegegeld, Pflegesachleistung oder eine Kombination beider. Eingegeben werden der Pflegegrad und die Pflegeform; bei der Kombination zusätzlich der Anteil, den ein Pflegedienst übernimmt. Daraus ergeben sich die monatliche Hauptleistung und die Zusatzleistungen, die jedem Pflegegrad zustehen. Wichtig zur Einordnung: Es geht hier um die Leistungen der Pflegeversicherung nach SGB XI — nicht um Krankengeld oder den Eigenanteil im Pflegeheim, die anderen Regeln folgen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Pflegegeld je Pflegegrad (§ 37 SGB XI, 2026)',
        kopf: ['Pflegegrad', 'Pflegegeld/Monat'],
        zeilen: [
          ['Pflegegrad 1', '0 € (nur Entlastungsbetrag)'],
          ['Pflegegrad 2', '347 €'],
          ['Pflegegrad 3', '599 €'],
          ['Pflegegrad 4', '800 €'],
          ['Pflegegrad 5', '990 €'],
        ],
        fussnote: '§ 37 SGB XI, Stand 2026 (Werte seit 01.01.2025 nach PUEG, +4,5 %; 2026 unverändert). Das Pflegegeld setzt häusliche Pflege durch Privatpersonen voraus und wird steuerfrei an die pflegebedürftige Person gezahlt. Pflegegrad 1 hat keinen Anspruch auf Pflegegeld, wohl aber auf den Entlastungsbetrag von 131 €. Die nächste reguläre Anpassung ist zum 01.01.2028 vorgesehen. Gut erkennbar: Der Abstand zwischen den Pflegegraden wächst nach oben — von Grad 2 auf Grad 5 verdreifacht sich das Pflegegeld nahezu, weil der Pflegeaufwand entsprechend stärker zunimmt.',
      },
      {
        typ: 'text',
        titel: 'Pflegegeld, Sachleistung oder Kombination?',
        html: `<p>In der häuslichen Pflege gibt es drei Wege. Das <strong>Pflegegeld</strong> fließt an die pflegebedürftige Person, wenn Angehörige pflegen. Die <strong>Pflegesachleistung</strong> (§ 36 SGB XI) wird dagegen direkt mit einem zugelassenen <strong>ambulanten Pflegedienst</strong> abgerechnet und ist deutlich höher — sie deckt professionelle Pflege ab.</p><p>Wer beides verbindet, nutzt die <strong>Kombinationsleistung</strong> (§ 38 SGB XI): Der Pflegedienst übernimmt einen Teil, etwa die Körperpflege, und schöpft dafür einen Prozentsatz der Sachleistung aus. Vom Pflegegeld bleibt dann der <strong>entsprechende Restanteil</strong>. Nutzt der Dienst zum Beispiel 50 % der Sachleistung, gibt es noch 50 % des Pflegegelds dazu. So lassen sich professionelle Hilfe und familiäre Pflege flexibel mischen — der gewählte Anteil kann alle sechs Monate angepasst werden. Welche Variante am meisten bringt, hängt davon ab, wie viel professionelle Pflege nötig ist. Wer ausschließlich von Angehörigen gepflegt wird, wählt das reine Pflegegeld; wer vollständig auf einen Dienst setzt, die volle Sachleistung. Die Kombination ist der Mittelweg und in der Praxis der häufigste Fall.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Pflegesachleistung je Pflegegrad (§ 36 SGB XI, 2026)',
        kopf: ['Pflegegrad', 'Pflegesachleistung/Monat'],
        zeilen: [
          ['Pflegegrad 1', '0 €'],
          ['Pflegegrad 2', '796 €'],
          ['Pflegegrad 3', '1.497 €'],
          ['Pflegegrad 4', '1.859 €'],
          ['Pflegegrad 5', '2.299 €'],
        ],
        fussnote: '§ 36 SGB XI, Stand 2026. Die Pflegesachleistung wird direkt mit einem zugelassenen ambulanten Pflegedienst abgerechnet und ist deutlich höher als das Pflegegeld (z. B. Pflegegrad 3: 1.497 € statt 599 €). Nicht ausgeschöpfte Sachleistung kann anteilig als Pflegegeld ausgezahlt werden (Kombinationsleistung). Für reine Privatpflege ohne Dienst gilt nur das niedrigere Pflegegeld. Der deutlich höhere Betrag erklärt sich dadurch, dass damit professionelle Fachkräfte und nicht nur eine Aufwandsentschädigung für Angehörige finanziert werden. Reicht die Sachleistung nicht aus, tragen Pflegebedürftige die Mehrkosten selbst.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kombinationsleistung: Pflegegrad 2, 50 % über den Dienst',
        schritte: [
          { label: 'Pflegegrad 2 — volle Sachleistung', formel: '§ 36 SGB XI', ergebnis: '796 €' },
          { label: 'davon vom Pflegedienst genutzt', formel: '50 %', ergebnis: '398 €' },
          { label: 'volles Pflegegrad-2-Pflegegeld', formel: '§ 37 SGB XI', ergebnis: '347 €' },
          { label: 'verbleibendes Pflegegeld', formel: '50 % von 347 €', ergebnis: '173,50 €' },
          { label: 'Kombinationsleistung gesamt', formel: '398 + 173,50', ergebnis: '571,50 €' },
        ],
        fazit: 'Bei Pflegegrad 2 stehen entweder 347 € Pflegegeld oder 796 € Sachleistung zur Verfügung. Bei der Kombination nutzt der Pflegedienst hier 50 % der Sachleistung (398 €); im Gegenzug bleibt das Pflegegeld zu 50 % erhalten (173,50 €). Zusammen ergibt das 571,50 € — plus den Entlastungsbetrag von 131 €. So wird professionelle Pflege genutzt, ohne ganz auf die Geldleistung für die Angehörigen zu verzichten. Der genutzte Sachleistungsanteil lässt sich halbjährlich neu festlegen, falls sich der Pflegebedarf ändert. Wichtig: Wird die Sachleistung zu 100 % ausgeschöpft, entfällt das Pflegegeld ganz; bei 0 % gibt es das volle Pflegegeld. Dazwischen wird linear anteilig gerechnet — der Rechner zeigt für jeden gewünschten Anteil das passende Ergebnis. In höheren Pflegegraden fällt die Kombination noch deutlicher aus, weil dort die Sachleistung viel höher liegt als das Pflegegeld und sich professionelle Hilfe entsprechend stärker lohnt.',
      },
      {
        typ: 'text',
        titel: 'Zusatzleistungen neben dem Pflegegeld',
        html: `<p>Über das Pflegegeld hinaus gibt es mehrere Leistungen, die viele nicht voll ausschöpfen. Der <strong>Entlastungsbetrag</strong> von <strong>131 € im Monat</strong> (§ 45b SGB XI) steht <strong>allen Pflegegraden — auch Grad 1</strong> — zu und ist zweckgebunden für Alltagshilfen, Betreuung oder Tagespflege.</p><p>Für Verbrauchsmittel wie Einmalhandschuhe und Desinfektion gibt es eine <strong>Pflegehilfsmittel-Pauschale von 42 € monatlich</strong> (§ 40 SGB XI). Für barrierefreie Umbauten — Treppenlift, bodengleiche Dusche — sind einmalig bis zu <strong>4.180 € je Maßnahme</strong> möglich; verschlechtert sich die Pflegesituation, kann erneut beantragt werden. Hinzu kommen ab Pflegegrad 2 die Verhinderungs- und Kurzzeitpflege, die seit Mitte 2025 zu einem gemeinsamen Jahresbetrag zusammengefasst sind (siehe nächste Tabelle). Diese Zusatzleistungen müssen aktiv beantragt werden und verfallen sonst. Gerade der Entlastungsbetrag und die Pflegehilfsmittel werden häufig übersehen — dabei stehen sie jedem Pflegegrad ohne aufwändige Prüfung zu und summieren sich übers Jahr auf vierstellige Beträge. Allein Entlastungsbetrag und Pflegehilfsmittel ergeben zusammen über 2.000 € im Jahr, die vielen Berechtigten entgehen, weil sie nicht abgerufen werden.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Weitere Leistungen: Stationär und Ersatzpflege (2026)',
        kopf: ['Leistung', 'Betrag', 'Rechtsgrundlage'],
        zeilen: [
          ['Vollstationäre Pflege Grad 2', '805 €/Monat', '§ 43 SGB XI'],
          ['Vollstationäre Pflege Grad 3', '1.319 €/Monat', '§ 43 SGB XI'],
          ['Vollstationäre Pflege Grad 4', '1.855 €/Monat', '§ 43 SGB XI'],
          ['Vollstationäre Pflege Grad 5', '2.096 €/Monat', '§ 43 SGB XI'],
          ['Verhinderungs- + Kurzzeitpflege', '3.539 €/Jahr (gemeinsam)', '§ 42a SGB XI'],
        ],
        fussnote: 'Stand 2026. Seit dem 01.07.2025 sind Verhinderungspflege (Ersatz bei Urlaub oder Krankheit der Pflegeperson) und Kurzzeitpflege (vorübergehende vollstationäre Pflege) zu EINEM gemeinsamen Jahresbetrag von 3.539 € zusammengefasst (§ 42a SGB XI) — nicht mehr zwei getrennte Töpfe. Die vollstationären Beträge nach § 43 decken nur einen Teil der Heimkosten; den Rest trägt der einrichtungseinheitliche Eigenanteil, der je nach Einrichtung mehrere Tausend Euro im Monat betragen kann. Ein nach Bezugsdauer gestaffelter Leistungszuschlag mindert diesen Eigenanteil. Pflegegrad 1 erhält für vollstationäre Pflege nur einen Zuschuss von 131 €.',
      },
      {
        typ: 'statistik',
        titel: 'Pflegeleistungen 2026 auf einen Blick',
        werte: [
          { label: 'Pflegegeld Grad 3', wert: '599 €/Mon', hinweis: 'häusliche Pflege durch Angehörige' },
          { label: 'Pflegesachleistung Grad 3', wert: '1.497 €/Mon', hinweis: 'über ambulanten Pflegedienst' },
          { label: 'Entlastungsbetrag', wert: '131 €/Mon', hinweis: 'alle Pflegegrade, auch Grad 1' },
          { label: 'Verhinderungs-/Kurzzeitpflege', wert: '3.539 €/Jahr', hinweis: 'gemeinsamer Topf (§ 42a)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Auszahlung, Steuerfreiheit und Pflegegrad 1',
        html: `<p>Das Pflegegeld wird <strong>steuerfrei</strong> ausgezahlt (§ 3 Nr. 1a EStG) und <strong>nicht auf Grundsicherungsgeld, Grundsicherung oder Wohngeld angerechnet</strong> — es bleibt der pflegebedürftigen Person bzw. den pflegenden Angehörigen voll erhalten. Empfänger ist immer die pflegebedürftige Person selbst; sie entscheidet, wie sie es einsetzt.</p><p>Wer Pflegegeld bezieht, muss in festen Abständen einen <strong>Beratungsbesuch</strong> abrufen (§ 37 Abs. 3 SGB XI): bei Pflegegrad 2 und 3 halbjährlich, bei Grad 4 und 5 vierteljährlich. Er sichert die Qualität der häuslichen Pflege; bleibt er aus, kann das Pflegegeld gekürzt werden. Ein Sonderfall ist <strong>Pflegegrad 1</strong>: Hier gibt es kein Pflegegeld und keine Sachleistung, aber den Entlastungsbetrag von 131 €, die Pflegehilfsmittel-Pauschale und Zuschüsse zur Wohnraumanpassung — ein oft unterschätztes Leistungspaket. Pflegegeld und Sachleistung schließen sich gegenseitig nicht aus, sondern werden über die Kombinationsleistung verzahnt; der Entlastungsbetrag und die übrigen Zusatzleistungen kommen in jedem Fall obendrauf, unabhängig von der gewählten Pflegeform. Pflegebedürftige müssen sich also nicht zwischen Geld- und Sachleistung „entscheiden" und damit auf etwas verzichten — die Kombination erlaubt einen fließenden Übergang, der dem tatsächlichen Bedarf folgt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was die Höhe des Pflegegeldes bestimmt',
        punkte: [
          'Der Pflegegrad (2–5) — Pflegegrad 1 erhält kein Pflegegeld.',
          'Die Pflegeform: Pflegegeld (Angehörige), Sachleistung (Dienst) oder Kombination.',
          'Bei der Kombination: der prozentual vom Pflegedienst genutzte Sachleistungsanteil.',
          'Der Entlastungsbetrag (131 €/Monat) steht zusätzlich allen Pflegegraden zu.',
          'Ab Pflegegrad 2: gemeinsamer Jahresbetrag 3.539 € für Verhinderungs-/Kurzzeitpflege.',
          'Der Beratungsbesuch (§ 37 Abs. 3) muss abgerufen werden, sonst droht eine Kürzung.',
          'Pflegegeld ist steuerfrei und wird nicht auf Grundsicherungsgeld, Grundsicherung oder Wohngeld angerechnet.',
          'Das Ergebnis ist eine Orientierung — verbindlich entscheidet die Pflegekasse.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Sozialberatung',
        text: 'Dieser Rechner bildet die Leistungen der Pflegeversicherung nach SGB XI mit den ab 01.01.2025 geltenden und 2026 unveränderten Beträgen ab (§§ 36, 37, 40, 42a, 43, 45b SGB XI; Erhöhung durch das PUEG, +4,5 %). Er liefert eine Orientierung und ersetzt keine Sozial- oder Pflegeberatung. Die nächste reguläre Anpassung der Beträge ist zum 01.01.2028 vorgesehen. Maßgeblich für den Anspruch sind der von der Pflegekasse festgestellte Pflegegrad und ihr schriftlicher Bescheid; einzelne Leistungen müssen gesondert beantragt werden. Kostenlose, neutrale Beratung bieten die Pflegestützpunkte und die Pflegeberatung nach § 7a SGB XI — sie helfen auch beim Antrag und beim Ausschöpfen aller Leistungen. Bei Privatversicherten gelten die SGB-XI-Beträge sinngemäß; die Abwicklung läuft jedoch über die private Pflegepflichtversicherung und die Beihilfe.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Entlastungsbetrag nicht verfallen lassen',
        text: 'Der Entlastungsbetrag von 131 € im Monat wird von vielen Pflegebedürftigen gar nicht abgerufen — dabei summiert er sich auf bis zu 1.572 € im Jahr und ist damit eine der am leichtesten zugänglichen Leistungen. Er ist zweckgebunden (Alltagsbegleitung, Haushaltshilfe, Tagespflege, anerkannte Angebote zur Unterstützung im Alltag) und wird gegen Rechnung erstattet. Nicht genutzte Beträge verfallen nicht sofort: Sie lassen sich bis zum 30. Juni des Folgejahres nachträglich verwenden. Wer unsicher ist, welche Anbieter anerkannt sind, fragt bei der Pflegekasse oder einem Pflegestützpunkt nach — so geht kein Geld verloren. Auch die Pflegehilfsmittel-Pauschale (42 € im Monat) lässt sich unkompliziert nutzen: Es genügt, einmal eine Bezugsquelle einzurichten, dann kommen die Verbrauchsmittel regelmäßig ins Haus.',
      },
    ],
    quellen: [
      { titel: '§ 37 SGB XI — Pflegegeld', url: 'https://www.gesetze-im-internet.de/sgb_11/__37.html', hinweis: 'Pflegegeld bei häuslicher Pflege durch Privatpersonen; Beratungsbesuch (Abs. 3). Stand 2026.' },
      { titel: '§ 36 SGB XI — Pflegesachleistung', url: 'https://www.gesetze-im-internet.de/sgb_11/__36.html', hinweis: 'Ambulante Pflegesachleistungen je Pflegegrad; Grundlage der Kombinationsleistung.' },
      { titel: '§ 42a SGB XI — Gemeinsamer Jahresbetrag', url: 'https://www.gesetze-im-internet.de/sgb_11/__42a.html', hinweis: 'Verhinderungs- und Kurzzeitpflege seit 01.07.2025 als gemeinsamer Jahresbetrag von 3.539 €.' },
      { titel: '§ 45b SGB XI — Entlastungsbetrag', url: 'https://www.gesetze-im-internet.de/sgb_11/__45b.html', hinweis: 'Entlastungsbetrag 131 €/Monat für alle Pflegegrade, zweckgebunden.' },
    ],
  },
  {
    slug: 'erbschaftsteuer-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Erbschaftsteuer-Rechner',
    beschreibung: 'Erbschaftsteuer und Schenkungsteuer berechnen: Freibetrag, Steuersatz und Steuerlast nach Verwandtschaftsgrad.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Erbschaftsteuer-Rechner 2026 — Freibeträge',
    metaDescription: 'Erbschaftsteuer berechnen: Freibetrag, Steuersatz und Steuerlast nach Verwandtschaftsgrad ✓ Schenkungsteuer ✓ 10-Jahres-Regel ✓ KI-Erklärung.',
    keywords: ['erbschaftsteuer rechner', 'erbschaftssteuer 2026', 'schenkungsteuer rechner', 'erbschaftssteuer freibetrag', 'freibetrag kind', 'freibetrag ehepartner', 'erbschaftsteuer steuerklasse', 'erbschaft berechnen', '10 jahre schenkung', 'familienheim'],
    icon: '🏛️',
    beispiel: 'Kind (bis 5 Jahre) erbt 700.000 € → Freibetrag 400.000 € + 52.000 € Versorgung → 248.000 € steuerpfl. Erwerb → Steuerklasse I, 11 % → ca. 27.280 € Erbschaftsteuer → Netto: 672.720 €. Ein Kind ab 27 Jahren zahlt 33.000 €.',
    faq: [
      {
        frage: 'Wie hoch ist der Freibetrag bei einer Erbschaft?',
        antwort: 'Der Freibetrag hängt vom Verwandtschaftsgrad ab: Ehepartner 500.000 €, Kinder und Enkel (Eltern verstorben) je 400.000 €, andere Enkel 200.000 €, Eltern/Großeltern bei Erbschaft 100.000 €, Geschwister/Nichten/Neffen je 20.000 €, Nicht-Verwandte ebenfalls 20.000 €. Zusätzlich erhalten Ehepartner einen Versorgungsfreibetrag von 256.000 €, Kinder je nach Alter bis 52.000 €.',
      },
      {
        frage: 'Ab welchem Betrag muss man Erbschaftsteuer zahlen?',
        antwort: 'Sobald der Wert der Erbschaft den persönlichen Freibetrag übersteigt. Ein Kind zahlt also erst ab Erbschaften über 400.000 € (plus Versorgungsfreibetrag) Steuer. Geschwister zahlen schon ab 20.000 € über ihrem Freibetrag. Die Steuerklassen und -sätze richten sich nach der Höhe des steuerpflichtigen Erwerbs und dem Verwandtschaftsgrad.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Erbschaftsteuer und Schenkungsteuer?',
        antwort: 'Beide Steuern beruhen auf dem ErbStG und haben fast identische Freibeträge und Steuersätze. Zwei Unterschiede: (1) Bei Schenkungen an Eltern gilt nur der Freibetrag von 20.000 € (statt 100.000 € bei Erbschaft). (2) Den Versorgungsfreibetrag (256.000 € für Ehepartner, bis 52.000 € für Kinder) gibt es nur bei Erbschaften, nicht bei Schenkungen.',
      },
      {
        frage: 'Erneuert sich der Freibetrag bei Schenkungen?',
        antwort: 'Ja, alle 10 Jahre. Das ist der wichtigste Steuertrick: Schenkungen innerhalb von 10 Jahren werden zusammengerechnet, nach Ablauf der Frist steht der volle Freibetrag wieder zur Verfügung. Über 30 Jahre kann man einem Kind so bis zu 1,2 Mio. € steuerfrei schenken (3 × 400.000 €). Bei Ehegatten-Schenkung sogar 1,5 Mio. € (3 × 500.000 €). Die Planung sollte frühzeitig beginnen.',
      },
      {
        frage: 'Ist eine selbstgenutzte Immobilie steuerfrei vererbbar?',
        antwort: 'Ja — mit Einschränkungen. Das Familienheim-Privileg (§ 13 ErbStG) macht eine selbstgenutzte Immobilie für Ehepartner komplett steuerfrei, wenn der Erbe 10 Jahre darin wohnen bleibt. Für Kinder gilt die Steuerfreiheit bis 200 m² Wohnfläche, darüber wird anteilig besteuert. Zieht der Erbe innerhalb von 10 Jahren aus, entfällt die Steuerbefreiung rückwirkend (außer bei Pflegebedürftigkeit).',
      },
      {
        frage: 'Welche Steuerklassen gibt es bei der Erbschaftsteuer?',
        antwort: 'Klasse I: Ehepartner, Kinder, Enkel, Eltern/Großeltern (bei Erbschaft) — Sätze 7–30 %. Klasse II: Geschwister, Nichten, Neffen, Stiefeltern, Schwiegereltern, geschiedene Ehepartner, Eltern (bei Schenkung) — Sätze 15–43 %. Klasse III: Alle anderen, auch nicht verwandte Lebenspartner — Sätze 30–50 %. Je höher die Steuerklasse, desto höher auch der Steuersatz bei gleichem Erwerb.',
      },
    ],
    affiliate: [
      { programId: 'wiso', context: 'erbschaft' },
      { programId: 'cosmosdirekt', context: 'sterbegeld' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was die Erbschaftsteuer ist',
        html: `<p>Die <strong>Erbschaftsteuer</strong> fällt an, wenn jemand durch einen Todesfall Vermögen erbt. Wie viel zu zahlen ist, hängt von zwei Größen ab: dem <strong>Verwandtschaftsgrad</strong> zum Verstorbenen und der <strong>Höhe des Erbes</strong>. Der Verwandtschaftsgrad bestimmt dabei zweierlei — den persönlichen <strong>Freibetrag</strong> (§ 16 ErbStG), bis zu dem nichts gezahlt wird, und die <strong>Steuerklasse</strong> I, II oder III (§ 15 ErbStG), die über den Steuersatz entscheidet.</p><p>Je näher verwandt, desto höher der Freibetrag und desto niedriger der Satz: Ein Ehepartner hat 500.000 € frei und zahlt höchstens 30 %, eine nicht verwandte Person nur 20.000 € frei und mindestens 30 %. Versteuert wird immer nur der Teil <strong>über</strong> dem Freibetrag. Dieser Rechner bildet das Erbschaftsteuergesetz (ErbStG) ab; die eng verwandte Schenkungsteuer für Übertragungen zu Lebzeiten berechnet der Schenkungsteuer-Rechner. Mit der Einkommensteuer hat das nichts zu tun — es ist ein eigenes Gesetz mit eigenem Tarif. Eingegeben werden im Rechner die Erwerbsart, der Wert, der Verwandtschaftsgrad sowie optional Vorschenkungen, ein Hausrat-Freibetrag und eine selbstgenutzte Immobilie; daraus ergibt sich die geschätzte Steuer samt Aufschlüsselung der Freibeträge.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Persönliche Freibeträge nach Verwandtschaft (§ 16 ErbStG)',
        kopf: ['Verwandtschaft', 'Freibetrag (Erbschaft)', 'Steuerklasse'],
        zeilen: [
          ['Ehepartner / eingetr. Lebenspartner', '500.000 €', 'I'],
          ['Kind, Stief-/Adoptivkind', '400.000 €', 'I'],
          ['Enkel (Eltern verstorben)', '400.000 €', 'I'],
          ['Enkel (Eltern leben)', '200.000 €', 'I'],
          ['Eltern / Großeltern (bei Erbschaft)', '100.000 €', 'I'],
          ['Geschwister, Nichte/Neffe, Stiefeltern', '20.000 €', 'II'],
          ['Nicht verwandt / Freund', '20.000 €', 'III'],
        ],
        fussnote: '§ 16 ErbStG, Stand 2026 (unverändert gegenüber 2025). Die Freibeträge gelten je Erbe und je Erbfall. Wichtig: Bei einer Schenkung zu Lebzeiten erhalten Eltern und Großeltern nur 20.000 € statt 100.000 €; die übrigen Freibeträge sind identisch. Schenkungsfreibeträge lassen sich zudem alle zehn Jahre neu nutzen — bei der Erbschaft gilt der Freibetrag dagegen einmalig.',
      },
      {
        typ: 'text',
        titel: 'Die drei Steuerklassen (§ 15 ErbStG)',
        html: `<p>Anders als bei der Lohnsteuer haben die Steuerklassen der Erbschaftsteuer nichts mit dem Familienstand des Erben zu tun, sondern allein mit dem <strong>Verwandtschaftsverhältnis zum Verstorbenen</strong>. Sie entscheiden über den Steuersatz.</p><p><strong>Klasse I</strong> umfasst die engsten Angehörigen: Ehepartner, Kinder, Enkel und — bei einer Erbschaft — auch Eltern und Großeltern. Hier gelten die niedrigsten Sätze (7–30 %). <strong>Klasse II</strong> gilt für Geschwister, Nichten und Neffen, Stief- und Schwiegereltern, den geschiedenen Ehepartner sowie Eltern bei einer Schenkung (15–43 %). <strong>Klasse III</strong> trifft alle übrigen, also nicht verwandte Personen und Freunde, mit den höchsten Sätzen (30–50 %). Derselbe Erbbetrag kann je nach Klasse völlig unterschiedlich besteuert werden — das zeigen die folgenden Beispiele deutlich. Besonders folgenreich ist die Lücke zwischen Klasse I und II: Geschwister oder Nichten und Neffen gelten rechtlich als entfernte Verwandte und zahlen deutlich mehr als die direkte Abstammungslinie. Auch nichteheliche Lebenspartner fallen in Klasse III, solange keine Ehe oder eingetragene Partnerschaft besteht — ein Grund, warum die Eheschließung erbschaftsteuerlich enorme Auswirkungen hat.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Steuersätze nach Wertstufe und Klasse (§ 19 ErbStG)',
        kopf: ['Steuerpflichtiger Erwerb bis', 'Klasse I', 'Klasse II', 'Klasse III'],
        zeilen: [
          ['75.000 €', '7 %', '15 %', '30 %'],
          ['300.000 €', '11 %', '20 %', '30 %'],
          ['600.000 €', '15 %', '25 %', '30 %'],
          ['6.000.000 €', '19 %', '30 %', '30 %'],
          ['13.000.000 €', '23 %', '35 %', '50 %'],
          ['26.000.000 €', '27 %', '40 %', '50 %'],
          ['über 26.000.000 €', '30 %', '43 %', '50 %'],
        ],
        fussnote: '§ 19 ErbStG, Stand 2026. Der Satz gilt auf den gesamten steuerpflichtigen Erwerb (nach Abzug der Freibeträge), nicht stufenweise wie bei der Einkommensteuer. Damit ein kleiner Sprung über eine Stufengrenze nicht zu einem großen Steuersprung führt, begrenzt die Härtefallregel (§ 19 Abs. 3 ErbStG) die Mehrsteuer — siehe Beispiel weiter unten. Klasse II wurde 2010 gespreizt; seither liegen ihre Sätze deutlich über Klasse I.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Erwachsenes Kind erbt 500.000 €',
        schritte: [
          { label: 'Wert der Erbschaft', formel: '', ergebnis: '500.000 €' },
          { label: 'persönlicher Freibetrag (Kind)', formel: '§ 16 ErbStG', ergebnis: '− 400.000 €' },
          { label: 'Versorgungsfreibetrag', formel: 'ab 27 J. entfällt er', ergebnis: '0 €' },
          { label: 'steuerpflichtiger Erwerb', formel: '500.000 − 400.000', ergebnis: '100.000 €' },
          { label: 'Steuerklasse / Satz', formel: 'Klasse I, bis 300.000 €', ergebnis: '11 %' },
          { label: 'Erbschaftsteuer', formel: 'über Härtefall-Funktion', ergebnis: '11.000 €' },
        ],
        fazit: 'Ein erwachsenes Kind (über 27 Jahre) erbt 500.000 €. Nach Abzug des persönlichen Freibetrags von 400.000 € bleiben 100.000 € steuerpflichtig. In Klasse I gilt dafür der Satz von 11 %, macht 11.000 € Erbschaftsteuer — gut 2 % des Gesamterbes. Netto bleiben 489.000 €. Wäre das Kind jünger als 27, käme zusätzlich der Versorgungsfreibetrag nach § 17 ErbStG hinzu und die Steuer fiele niedriger aus (siehe unten). Die Steuer ist hier über die Härtefall-Funktion gerechnet; bei 100.000 € liegt sie noch klar unter der Deckelungsgrenze, sodass der reguläre Satz greift.',
      },
      {
        typ: 'text',
        titel: 'Der Versorgungsfreibetrag (§ 17 ErbStG)',
        // W187: Kürzung beim Kind (§ 17 Abs. 2 Satz 2 ErbStG) ergänzt
        html: `<p>Neben dem persönlichen Freibetrag gibt es bei einer <strong>Erbschaft</strong> (nicht bei einer Schenkung) einen zusätzlichen <strong>Versorgungsfreibetrag</strong> für die engsten Hinterbliebenen. Der überlebende <strong>Ehepartner</strong> erhält 256.000 € extra, <strong>Kinder</strong> einen altersabhängigen Betrag, der mit zunehmendem Alter sinkt.</p><p>Die Staffel reicht von 52.000 € (Kind bis 5 Jahre) über 41.000 € (6–10 J.), 30.700 € (11–15 J.), 20.500 € (16–20 J.) bis 10.300 € (21–26 J., also bis zur Vollendung des 27. Lebensjahres); ab 27 Jahren entfällt der Versorgungsfreibetrag für Kinder ganz. Hintergrund ist der Versorgungsgedanke: Wer früh einen Elternteil verliert, soll stärker entlastet werden. Beim Ehepartner wird der Freibetrag um den Kapitalwert steuerfreier Versorgungsbezüge (etwa einer Witwenrente) gekürzt, beim Kind ebenso (etwa um eine Waisenrente, § 17 Abs. 2 Satz 2 ErbStG) — diese Kürzung bildet der Rechner vereinfacht nicht ab und setzt den vollen Betrag an. In der Praxis bedeutet das: Ein Ehepartner kann zusätzlich zum persönlichen Freibetrag von 500.000 € noch einmal bis zu 256.000 € steuerfrei erhalten, sodass selbst größere Erbschaften oft ganz oder weitgehend steuerfrei bleiben. Wer das genaue Ergebnis braucht, gibt im Rechner bei einem Kind das Alter an — dann greift die exakte Staffel statt des Höchstbetrags.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Geschwister erbt 100.000 € — der Klassenunterschied',
        schritte: [
          { label: 'Wert der Erbschaft', formel: '', ergebnis: '100.000 €' },
          { label: 'persönlicher Freibetrag (Geschwister)', formel: '§ 16 ErbStG', ergebnis: '− 20.000 €' },
          { label: 'steuerpflichtiger Erwerb', formel: '100.000 − 20.000', ergebnis: '80.000 €' },
          { label: 'Steuerklasse / Satz', formel: 'Klasse II, bis 300.000 €', ergebnis: '20 %' },
          { label: 'regulär', formel: '80.000 × 20 %', ergebnis: '16.000 €' },
          { label: 'Erbschaftsteuer (Härtefall gedeckelt)', formel: '§ 19 Abs. 3', ergebnis: '13.750 €' },
        ],
        fazit: 'Erbt ein Geschwister 100.000 €, bleiben nach dem kleinen Freibetrag von 20.000 € ganze 80.000 € steuerpflichtig — in Klasse II zu 20 %. Der reguläre Satz ergäbe 16.000 €, doch weil der Betrag nur knapp über der 75.000-€-Stufe liegt, greift die Härtefallregel und deckelt die Steuer auf 13.750 €. Zum Vergleich: Ein Kind hätte bei 100.000 € dank des 400.000-€-Freibetrags gar keine Steuer gezahlt. Derselbe Betrag, ein anderer Verwandtschaftsgrad — und aus 0 € werden 13.750 €. Das ist der Kern des Klassensystems. Wer kinderlos ist und Geschwister oder Nichten bedenken möchte, sollte diese Belastung früh einplanen — etwa durch gestaffelte Schenkungen oder eine testamentarische Gestaltung.',
      },
      {
        typ: 'text',
        titel: 'Die Härtefallregel (§ 19 Abs. 3 ErbStG)',
        html: `<p>Die Erbschaftsteuer wendet den Satz einer Stufe auf den <strong>gesamten</strong> steuerpflichtigen Erwerb an — nicht stufenweise. Ohne Korrektur würde ein einziger Euro über einer Stufengrenze die Steuer sprunghaft erhöhen. Genau das verhindert die <strong>Härtefallregel</strong>: Sie begrenzt die Mehrsteuer beim knappen Überschreiten einer Grenze.</p><p>Ein Beispiel in Klasse I: Bei 300.000 € steuerpflichtigem Erwerb beträgt die Steuer 33.000 € (11 %). Steigt der Erwerb auf 301.000 €, würde der nächste Satz von 15 % regulär 45.150 € ergeben — ein Sprung von über 12.000 € für 1.000 € mehr. Die Härtefallregel deckelt das: Die Mehrsteuer darf höchstens die Hälfte des überschreitenden Betrags ausmachen, sodass nur rund 33.500 € fällig werden. Der Rechner berücksichtigt diese Deckelung automatisch — eine naive Rechnung „Betrag × Satz" wäre an den Stufengrenzen falsch. Die Regel wirkt nur in einem schmalen Korridor oberhalb jeder Grenze; liegt der Erwerb deutlich in der höheren Stufe, gilt wieder der volle Satz. Praktisch heißt das auch: Es bringt selten etwas, einen Erwerb künstlich knapp unter eine Grenze drücken zu wollen — der Härtefall fängt den Sprung ohnehin ab.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Beispiele: Steuer und Netto je nach Verwandtschaft',
        kopf: ['Fall (Erbschaft 2026)', 'Freibetrag', 'Erbschaftsteuer', 'Netto'],
        zeilen: [
          ['Ehepartner erbt 800.000 €', '756.000 €*', '3.080 €', '796.920 €'],
          ['Kind (über 27) erbt 500.000 €', '400.000 €', '11.000 €', '489.000 €'],
          ['Geschwister erbt 100.000 €', '20.000 €', '13.750 €', '86.250 €'],
          ['Nicht verwandt erbt 100.000 €', '20.000 €', '24.000 €', '76.000 €'],
        ],
        fussnote: 'Werte vom Rechner berechnet, Erbschaft 2026, ohne Hausrat-/Immobilien-Sonderfälle. *Beim Ehepartner enthält der Freibetrag den Versorgungsfreibetrag von 256.000 € (§ 17). Gut sichtbar: Dieselbe Summe wird je nach Verwandtschaft völlig unterschiedlich besteuert — der nicht verwandte Erbe zahlt bei 100.000 € fast das Doppelte des Geschwisters, während ein Kind bei diesem Betrag steuerfrei bliebe. Je größer die Nähe, desto kleiner die Steuer.',
      },
      {
        typ: 'checkliste',
        titel: 'Was die Erbschaftsteuer bestimmt',
        punkte: [
          'Der Verwandtschaftsgrad — er legt Freibetrag (§ 16) und Steuerklasse (§ 15) fest.',
          'Der Wert des Erwerbs — versteuert wird nur der Teil über dem Freibetrag.',
          'Bei Erbschaft zusätzlich der Versorgungsfreibetrag (§ 17): Ehepartner 256.000 €, Kinder altersabhängig.',
          'Vorschenkungen der letzten 10 Jahre werden hinzugerechnet (§ 14 ErbStG).',
          'Der Hausrat-Freibetrag (§ 13): 41.000 € in Klasse I, 12.000 € in Klasse II/III.',
          'Ein selbstgenutztes Familienheim kann für Ehepartner und Kinder steuerfrei bleiben.',
          'An den Stufengrenzen greift die Härtefallregel (§ 19 Abs. 3) — keine naive Satz-Rechnung.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Familienheim und Pflegefreibetrag',
        text: 'Über die persönlichen Freibeträge hinaus gibt es Sonderbefreiungen. Das selbstgenutzte Familienheim kann der Ehepartner komplett steuerfrei erben, wenn er mindestens zehn Jahre darin wohnen bleibt; für Kinder gilt das bis zu einer Wohnfläche von 200 m². Wer den Erblasser unentgeltlich gepflegt hat, kann zudem einen Pflegefreibetrag von bis zu 20.000 € geltend machen (§ 13 ErbStG). Diese Befreiungen sind an Bedingungen geknüpft und werden vom Rechner nur teilweise abgebildet — im Ernstfall lohnt der Blick ins Gesetz oder eine Beratung, weil hier oft fünfstellige Beträge auf dem Spiel stehen. Auch der Hausrat ist begünstigt: In Klasse I bleiben bis zu 41.000 €, in Klasse II und III bis zu 12.000 € steuerfrei (§ 13 ErbStG), zusätzlich zum persönlichen Freibetrag.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Rechtsberatung',
        text: 'Dieser Rechner bildet die Erbschaftsteuer nach §§ 15, 16, 17 und 19 ErbStG mit den 2026 geltenden Werten ab (Freibeträge unverändert gegenüber 2025). Er liefert eine Orientierung und ersetzt keine steuerliche oder rechtliche Beratung. Komplexe Fälle wie Betriebsvermögen, Nießbrauch, die genaue Immobilienbewertung oder die Kürzung des Versorgungsfreibetrags sind nicht abgebildet. Eine Erbschaft muss dem Finanzamt innerhalb von drei Monaten angezeigt werden (§ 30 ErbStG). Eine Reform der Erbschaftsteuer wird politisch immer wieder diskutiert; maßgeblich ist der jeweils aktuelle Gesetzesstand und der Bescheid des Finanzamts. Bei größeren Vermögen helfen Steuerberatung oder Notar.',
      },
    ],
    quellen: [
      { titel: '§ 16 ErbStG — Persönliche Freibeträge', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__16.html', hinweis: 'Freibeträge je Verwandtschaftsgrad (Ehepartner 500.000 € bis nicht verwandt 20.000 €). Stand 2026.' },
      { titel: '§ 15 ErbStG — Steuerklassen', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__15.html', hinweis: 'Einteilung der Erwerber in die Steuerklassen I, II und III.' },
      { titel: '§ 19 ErbStG — Steuersätze', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__19.html', hinweis: 'Tarif 7–50 % nach Wertstufe und Klasse, inkl. Härtefallregel Abs. 3.' },
      { titel: '§ 17 ErbStG — Versorgungsfreibetrag', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__17.html', hinweis: 'Ehegatte 256.000 €, Kinder altersabhängig 10.300–52.000 €; nur bei Erwerb von Todes wegen.' },
    ],
  },
  {
    slug: 'minijob-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Minijob-Rechner',
    beschreibung: 'Minijob-Abgaben berechnen: Verdienst, Abgaben für Arbeitgeber und Arbeitnehmer sowie Übergang zum Midijob.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Minijob-Rechner 2026 — Abgaben & Netto',
    metaDescription: 'Minijob berechnen: Netto-Verdienst, Abgaben Arbeitgeber und Arbeitnehmer ✓ Minijob-Grenze 2026 ✓ Midijob-Übergang ✓ KI-Erklärung.',
    keywords: ['minijob rechner', 'minijob 603 euro', 'minijob grenze 2026', 'minijob abgaben arbeitgeber', 'minijob netto', '520 euro job', '538 euro job', 'midijob rechner', 'minijob rentenversicherung', 'pauschalabgaben minijob'],
    icon: '💶',
    beispiel: `${MJ_GRENZE} € Minijob ${MJ_JAHR} (gewerblich, mit eigenem Rentenbeitrag) → ${MJ2(MJ_VOLL.nettoAN)} € netto · Arbeitgeber zahlt ${MJ2(MJ_VOLL.agGesamtkosten)} € (+${MJ1(MJ_VOLL.agAufschlagProzent)} %) · beim Mindestlohn höchstens ${MJ1(MJ_VOLL.maxStundenProWoche)} Stunden in der Woche.`,
    // Quellen der Rechtsaussagen (gelesen am 28.12.2026): §§ 8, 8a SGB IV; §§ 5, 6, 11, 43, 52, 70, 76b, 163, 168, 172 SGB VI; § 249b
    // SGB V; § 27 SGB III; §§ 35a, 40, 40a EStG; § 1 AAG; § 3 EFZG; §§ 1, 23 KSchG; §§ 17, 22 MiLoG; Minijob-Zentrale;
    // Geringfügigkeits-Richtlinien 2026. Beträge aus lib/berechnungen/minijob.ts, siehe MJ am Dateianfang.
    contentBloecke: [
      {
        typ: 'text',
        titel: `Minijob ${MJ_JAHR}: ${MJ_GRENZE} Euro und die Kopplung an den Mindestlohn`,
        html: `<p>Der Minijob heißt im Gesetz „geringfügige Beschäftigung“ (§ 8 SGB IV). Im Juni 2026 hatten 7,62 Millionen Menschen einen, viele zusätzlich zum Hauptberuf (Bundesagentur für Arbeit). Häufig sind es Studierende, Rentner und Eltern in der Familienphase.</p><p>Seit Oktober 2022 steigt die Verdienstgrenze mit dem Mindestlohn: <strong>Mindestlohn × 130 ÷ 3</strong>, aufgerundet auf volle Euro. Das entspricht zehn Wochenstunden zum Mindestlohn. Bei ${MJ2(MJ_LOHN)} € (seit 01.01.${MJ_JAHR}) sind es <strong>${MJ_GRENZE} € im Monat</strong> und ${MJZ(12 * MJ_GRENZE)} € im Jahr.${MJ_NEU ? ` Zum 1. Januar ${MJ_JAHR + 1} steigt der Mindestlohn auf ${MJ2(getAktuellerMindestlohn(MJ_NEUJAHR))} €, die Grenze damit auf <strong>${MJ_GRENZE_NEU} €</strong>.` : ''}</p><p>Es zählt der Durchschnitt: der Verdienst eines Jahres einschließlich Urlaubs- und Weihnachtsgeld, das sicher gezahlt wird, geteilt durch zwölf. Einzelne Monate dürfen darüber liegen, solange die Jahresgrenze hält. Wer regelmäßig mehr verdient, hat bis 2.000 € einen Midijob.</p>`,
      },
      {
        typ: 'statistik',
        titel: `Eckwerte Minijob ${MJ_JAHR}`,
        werte: [
          { label: `Minijob-Grenze ${MJ_JAHR}`, wert: `${MJ_GRENZE} €/Monat`, hinweis: 'Mindestlohn × 130 ÷ 3 (§ 8 SGB IV)' },
          { label: `Jahresgrenze ${MJ_JAHR}`, wert: `${MJZ(12 * MJ_GRENZE)} €`, hinweis: `12 × ${MJ_GRENZE} €` },
          { label: `Mindestlohn ${MJ_JAHR}`, wert: `${MJ2(MJ_LOHN)} €/h`, hinweis: `seit 01.01.${MJ_JAHR}` },
          { label: 'Max. Arbeitszeit', wert: 'rund 43 Std./Monat', hinweis: 'gut 10 Std./Woche zum Mindestlohn' },
          { label: 'Midijob-Obergrenze', wert: '2.000 €/Monat', hinweis: 'Übergangsbereich § 20 Abs. 2 SGB IV' },
          MJ_NEU
            ? { label: `Grenze ab ${MJ_JAHR + 1}`, wert: `${MJ_GRENZE_NEU} €/Monat`, hinweis: `mit Mindestlohn ${MJ2(getAktuellerMindestlohn(MJ_NEUJAHR))} €` }
            : { label: `Zum Vergleich: Grenze ${MJ_JAHR - 1}`, wert: `${getMinijobGrenzeMonat(new Date(MJ_JAHR - 1, 6, 1))} €/Monat`, hinweis: `mit Mindestlohn ${MJ2(getAktuellerMindestlohn(new Date(MJ_JAHR - 1, 6, 1)))} €` },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Minijob, Midijob und reguläre Beschäftigung im Vergleich',
        kopf: ['Beschäftigung', 'Monatsverdienst', 'Abzüge vom Lohn', 'Besonderheit'],
        zeilen: [
          ['Minijob', `bis zur Grenze (${MJ_GRENZEN})`, 'nur 3,6 % zur Rentenversicherung (Befreiung auf Antrag)', 'Arbeitgeber zahlt Pauschalen'],
          ['Midijob', MJ_MIDI, 'ermäßigte Beiträge, gleitend steigend', 'Übergangsbereich § 20 Abs. 2 SGB IV'],
          ['Reguläre Beschäftigung', 'ab 2.000,01 €', 'volle Beiträge (rund 21 %, ohne Kinder rund 22 %) und Lohnsteuer', 'volle Sozialversicherung'],
        ],
        fussnote: 'Im Minijob trägt der Arbeitgeber die Pauschalabgaben. Im Midijob steigen Ihre Beiträge gleitend bis zum vollen Satz bei 2.000 €.',
      },
      {
        typ: 'text',
        titel: 'Kurzfristige Beschäftigung: die zweite Minijob-Variante',
        html: `<p>Das Gesetz kennt <strong>zwei Arten geringfügiger Beschäftigung</strong>. Der Rechner oben gilt für den Minijob mit Verdienstgrenze (§ 8 Abs. 1 Nr. 1 SGB IV).</p><p>Die <strong>kurzfristige Beschäftigung</strong> (§ 8 Abs. 1 Nr. 2 SGB IV) hat keine Verdienstgrenze. Sie ist im Voraus auf höchstens <strong>drei Monate oder 70 Arbeitstage im Kalenderjahr</strong> begrenzt, in landwirtschaftlichen Betrieben auf 15 Wochen oder 90 Arbeitstage. Typisch sind Ferienjobs, Erntehilfe, Gastronomie und Messen. Wer die Arbeit berufsmäßig ausübt, für wen sie also wirtschaftlich nicht nebensächlich ist, darf dabei höchstens die Minijob-Grenze verdienen (${MJ_GRENZEN} im Monat).</p><p>Beiträge zur Kranken-, Pflege-, Renten- und Arbeitslosenversicherung fallen nicht an, für den Arbeitgeber aber die Umlagen und die Unfallversicherung. Die Lohnsteuer richtet sich nach den persönlichen Merkmalen. Pauschal 25 % sind nur möglich, wenn der Einsatz höchstens 18 zusammenhängende Arbeitstage dauert und im Schnitt höchstens 150 € am Tag und 19 € in der Stunde bringt. Wird jemand unvorhersehbar sofort gebraucht, entfällt die Grenze von 150 €. Für Aushilfen in der Landwirtschaft gibt es einen Satz von 5 % (§ 40a EStG).</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: `${MJ_GRENZE}-Euro-Minijob ${MJ_JAHR} aus Sicht des Minijobbers`,
        schritte: [
          { label: 'Bruttoverdienst', formel: `${MJ_GRENZE} € (${MJ_JAHR})`, ergebnis: `${MJ2(MJ_GRENZE)} €` },
          { label: 'Eigener Rentenbeitrag (3,6 %)', formel: `${MJ_GRENZE} € (${MJ_JAHR}) × 3,6 %`, ergebnis: `− ${MJ2(MJ_VOLL.rvEigenanteil)} €` },
          { label: 'Netto mit eigenem Rentenbeitrag', formel: `${MJ_GRENZE} € (${MJ_JAHR}) − ${MJ2(MJ_VOLL.rvEigenanteil)} €`, ergebnis: `${MJ2(MJ_VOLL.nettoAN)} €` },
          { label: 'Netto bei Befreiung', formel: `${MJ_GRENZE} € (${MJ_JAHR}) − 0 €`, ergebnis: `${MJ2(MJ_GRENZE)} €` },
        ],
        fazit: `Mit eigenem Rentenbeitrag bleiben ${MJ2(MJ_VOLL.nettoAN)} €, bei Befreiung das volle Brutto von ${MJ_GRENZE} € (Grenze ${MJ_JAHR}). Lohnsteuer zahlen Sie nicht, wenn der Arbeitgeber wie üblich die Pauschsteuer von 2 % übernimmt.`,
      },
      {
        typ: 'text',
        titel: 'Wer im Minijob arbeitet: typische Gruppen',
        html: `<p><strong>Studierende</strong> verdienen neben dem Studium dazu, ohne die studentische Krankenversicherung oder das BAföG zu gefährden, solange sie die Minijob-Grenze einhalten (${MJ_GRENZEN} im Monat).</p><p><strong>Rentnerinnen und Rentner</strong> dürfen neben der Altersrente seit 2023 unbegrenzt hinzuverdienen. Wer nach der Regelaltersgrenze eine volle Altersrente bezieht, zahlt im Minijob keinen eigenen Rentenbeitrag, ganz ohne Antrag. Auf diese Freiheit kann man schriftlich verzichten; dann erhöht der Beitrag die Rente (§ 5 Abs. 4 SGB VI).</p><p><strong>Eltern in der Familienphase</strong> bleiben im Berufsleben und behalten die beitragsfreie Familienversicherung, wenn neben dem Minijob kein weiteres nennenswertes Einkommen dazukommt.</p><p><strong>Beschäftigte mit Hauptberuf</strong> dürfen einen Minijob ausüben, ohne dass er mit dem Hauptjob zusammengerechnet wird. Wer den Stundenlohn mit anderen Tätigkeiten vergleichen will, nutzt den <a href="/finanzen/stundenlohn-rechner">Stundenlohn-Rechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Steuer und Abgaben: wer was zahlt',
        html: `<p>Fast alle Abgaben trägt der Arbeitgeber und überweist sie an die Minijob-Zentrale. Vom Lohn geht höchstens der eigene Beitrag zur Rentenversicherung ab. Lohnsteuer zahlen Minijobber nicht, wenn der Arbeitgeber die Pauschsteuer von 2 % übernimmt; das ist üblich, aber nicht Pflicht.</p><p>Bei einem <strong>gewerblichen Minijob</strong> sind es ${MJ_JAHR} höchstens <strong>${MJ1(MJ_VOLL.agAufschlagProzent)} %</strong> zusätzlich zum Lohn: 15 % Rentenversicherung, ${MJZ(MJ_KV)} % Krankenversicherung, 2 % Pauschsteuer und ${MJZ(MJ_UML.gewerblich)} % Umlagen (U1 ${MJZ(MJ_UML.u1)} % für Krankheit, U2 ${MJZ(MJ_UML.u2)} % für Mutterschutz, Insolvenzgeldumlage ${MJZ(MJ_UML.insolvenzgeld)} %). Dazu kommt der Beitrag zur Berufsgenossenschaft.${MJ_KV_AUSBLICK}</p><p>Weniger wird es in zwei Fällen. Die Pauschale zur Krankenversicherung entfällt, wenn der Minijobber <strong>privat versichert</strong> ist, etwa als Beamter. Und die Umlage U1 zahlen nur Arbeitgeber mit <strong>höchstens 30 Beschäftigten</strong> (§ 1 AAG).</p><p>Im <strong>Privathaushalt</strong> sind es rund ${MJ1(MJ_HAUSHALT.agAufschlagProzent)} % (5 % Rentenversicherung, 5 % Krankenversicherung, 2 % Steuer, ${MJZ(MJ_UML.privathaushalt)} % Umlagen, 1,6 % Unfallversicherung). Dafür ist der eigene Rentenbeitrag dort mit 13,6 % höher. Der Haushalt kann 20 % der Kosten, höchstens 510 € im Jahr, von seiner Steuer abziehen (§ 35a EStG).</p><p>Pauschal versteuerter Lohn gehört nicht in die Steuererklärung des Minijobbers.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: `Aus Sicht des Arbeitgebers ${MJ_JAHR}: Pauschalabgaben auf ${MJ_GRENZE} €`,
        schritte: [
          { label: 'Pauschale Rentenversicherung (15 %)', formel: `${MJ_GRENZE} € (${MJ_JAHR}) × 15 %`, ergebnis: `${MJ2(MJ_VOLL.agRentenversicherung)} €` },
          { label: `Pauschale Krankenversicherung (${MJZ(MJ_KV)} %)`, formel: `${MJ_GRENZE} € (${MJ_JAHR}) × ${MJZ(MJ_KV)} %`, ergebnis: `${MJ2(MJ_VOLL.agKrankenversicherung)} €` },
          { label: 'Pauschsteuer (2 %)', formel: `${MJ_GRENZE} € (${MJ_JAHR}) × 2 %`, ergebnis: `${MJ2(MJ_VOLL.agLohnsteuer)} €` },
          { label: `Umlagen U1, U2 und Insolvenzgeld (${MJZ(MJ_UML.gewerblich)} %)`, formel: `${MJ_GRENZE} € (${MJ_JAHR}) × ${MJZ(MJ_UML.u1)} % + × ${MJZ(MJ_UML.u2)} % + × ${MJZ(MJ_UML.insolvenzgeld)} %, je gerundet`, ergebnis: `${MJ2(MJ_VOLL.agUmlagen)} €` },
          { label: 'Kosten des Arbeitgebers', formel: `${MJ_GRENZE} € (${MJ_JAHR}) + ${MJ2(MJ_VOLL.agAbgabenGesamt)} €`, ergebnis: `${MJ2(MJ_VOLL.agGesamtkosten)} €` },
        ],
        fazit: `Ein gewerblicher Minijob mit ${MJ_GRENZE} € kostet den Arbeitgeber (${MJ_JAHR}) ${MJ2(MJ_VOLL.agGesamtkosten)} € im Monat, dazu kommt der Beitrag zur Berufsgenossenschaft. Ist der Minijobber privat versichert, sind es ${MJ2(MJ(MJ_GRENZE, { privatVersichert: true }).agGesamtkosten)} €, im Privathaushalt ${MJ2(MJ_HAUSHALT.agGesamtkosten)} €.`,
      },
      {
        typ: 'statistik',
        titel: 'Pauschalabgaben: gewerblich und Privathaushalt',
        werte: [
          { label: `Gewerblich ${MJ_JAHR}`, wert: `höchstens ${MJ1(MJ_VOLL.agAufschlagProzent)} %`, hinweis: `15 % RV + ${MJZ(MJ_KV)} % KV + 2 % Steuer + ${MJZ(MJ_UML.gewerblich)} % Umlagen` },
          { label: `Privathaushalt ${MJ_JAHR}`, wert: `rund ${MJ1(MJ_HAUSHALT.agAufschlagProzent)} %`, hinweis: `5 % RV + 5 % KV + 2 % Steuer + ${MJZ(MJ_UML.privathaushalt)} % Umlagen + 1,6 % Unfall` },
          { label: `Kosten gewerblich ${MJ_JAHR} (${MJ_GRENZE} €)`, wert: `${MJ2(MJ_VOLL.agGesamtkosten)} €`, hinweis: `+${MJ2(MJ_VOLL.agAbgabenGesamt)} € Pauschalen` },
          { label: 'Minijobber privat versichert', wert: `${MJ2(MJ(MJ_GRENZE, { privatVersichert: true }).agGesamtkosten)} €`, hinweis: `${MJ_JAHR}, ohne Pauschale zur Krankenversicherung` },
          { label: 'Steuerbonus Privathaushalt', wert: '20 %, max. 510 €/Jahr', hinweis: 'haushaltsnahe Beschäftigung, § 35a EStG' },
          { label: 'KV-Pauschale gewerblich ab 2027', wert: `${MJZ(getMinijobKvPauschaleProzent(new Date(2027, 0, 1)))} %`, hinweis: '14,6 % + Ø-Zusatzbeitrag 2,9 % (§ 249b SGB V), bis 2026 13 %' },
        ],
      },
      {
        typ: 'text',
        titel: 'Rentenversicherung im Minijob: eigener Beitrag oder Befreiung',
        html: `<p>Seit 2013 sind Minijobs <strong>rentenversicherungspflichtig</strong>. Der Arbeitgeber zahlt 15 %, der Minijobber stockt mit <strong>3,6 %</strong> auf den vollen Beitrag von 18,6 % auf. Bei ${MJ_GRENZE} € (${MJ_JAHR}) sind das ${MJ2(MJ_VOLL.rvEigenanteil)} € im Monat. Im Privathaushalt zahlt der Arbeitgeber nur 5 %, der eigene Beitrag beträgt dort 13,6 % (${MJ2(MJ_HAUSHALT.rvEigenanteil)} €).</p><p>Der Beitrag wird <strong>mindestens aus 175 €</strong> berechnet (§ 163 Abs. 8 SGB VI): Bei 150 € gewerblich zahlt der Arbeitgeber ${MJ2(MJ(150).agRentenversicherung)} €, der Minijobber ${MJ2(MJ(150).rvEigenanteil)} €. Der Mindestbeitrag gilt nicht, wenn jemand schon anderweitig rentenversicherungspflichtig ist: im Hauptjob, in der Ausbildung, wegen Pflege, Arbeitslosengeld I oder Kindererziehung, oder wenn mehrere Minijobs zusammen mindestens 175 € bringen.</p><p>Auf Antrag <strong>entfällt der eigene Beitrag</strong>. Auch dann entstehen Rentenpunkte, denn für die Pauschale des Arbeitgebers gibt es Zuschläge (§ 76b SGB VI). Bei ${MJ_GRENZE} € sind es ${MJ_VOLL.rentenpunkteBefreit.toLocaleString('de-DE')} Punkte im Jahr statt ${MJ_VOLL.rentenpunkteMitBeitrag.toLocaleString('de-DE')} mit eigenem Beitrag. Der eigene Beitrag kostet also ${MJ2(12 * MJ_VOLL.rvEigenanteil)} € im Jahr und bringt rund ${MJ2(MJ_VOLL.rentenplusEuroMonat)} € mehr Rente im Monat.</p><p>Für den eigenen Beitrag spricht vor allem der <strong>Schutz</strong>. Eine Rente wegen Erwerbsminderung setzt in der Regel drei Jahre Pflichtbeiträge in den letzten fünf Jahren voraus (§ 43 SGB VI), eine medizinische Reha oft sechs Monate in den letzten zwei Jahren (§ 11 SGB VI). Befreite Monate zählen dafür nicht. Auf die Wartezeiten der Altersrente bekommen Befreite für ein Jahr nur drei bis vier Monate angerechnet (§ 52 Abs. 2 SGB VI). Wer diese Zeiten schon im Hauptberuf erfüllt, verliert durch die Befreiung wenig.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Rentenbeitrag und Rentenpunkte im Minijob',
        werte: [
          { label: 'Eigener Beitrag', wert: '3,6 %', hinweis: '18,6 % gesamt − 15 % vom Arbeitgeber' },
          { label: `Eigener Beitrag bei ${MJ_GRENZE} € (${MJ_JAHR})`, wert: `${MJ2(MJ_VOLL.rvEigenanteil)} €/Monat`, hinweis: `${MJ2(12 * MJ_VOLL.rvEigenanteil)} € im Jahr` },
          { label: 'Rentenpunkte im Jahr mit eigenem Beitrag', wert: MJ_VOLL.rentenpunkteMitBeitrag.toLocaleString('de-DE'), hinweis: `${MJ_JAHR}: ${MJZ(12 * MJ_GRENZE)} € ÷ ${MJZ(DURCHSCHNITTSENTGELT_2026)} € Durchschnittsentgelt (§ 69 SGB VI)` },
          { label: 'Rentenpunkte im Jahr, befreit', wert: MJ_VOLL.rentenpunkteBefreit.toLocaleString('de-DE'), hinweis: 'davon 15 ÷ 18,6 (§ 76b SGB VI)' },
          { label: 'Monatsrente aus einem Jahr', wert: `rund ${MJ1(12 * MJ_GRENZE / DURCHSCHNITTSENTGELT_2026 * MJ_RENTENWERT)}0 €`, hinweis: `befreit rund ${MJ1(12 * MJ_GRENZE / DURCHSCHNITTSENTGELT_2026 * MJ_RENTENWERT * 15 / 18.6)}0 €; Rentenwert ${MJ2(MJ_RENTENWERT)} €` },
        ],
      },
      {
        typ: 'text',
        titel: 'Mehrere Jobs und der Sprung über die Grenze',
        html: `<p>Neben einem sozialversicherungspflichtigen <strong>Hauptjob</strong> bleibt <strong>ein</strong> Minijob für sich, der zuerst aufgenommene. Jeder <strong>weitere</strong> wird mit dem Hauptjob zusammengerechnet und ist in Kranken-, Pflege- und Rentenversicherung beitragspflichtig; nur die Arbeitslosenversicherung bleibt frei (§ 27 Abs. 2 SGB III).</p><p>Ohne Hauptjob zählen <strong>mehrere Minijobs</strong> zusammen. Liegt die Summe über der Grenze (${MJ_GRENZEN}), sind alle versicherungspflichtig. Die Pflicht beginnt dann erst mit dem Bescheid der Minijob-Zentrale, außer der Arbeitgeber hat die Klärung vorsätzlich oder grob fahrlässig versäumt (§ 8 Abs. 2 SGB IV). Sagen Sie deshalb jedem Arbeitgeber, welche Jobs Sie noch haben.</p><p>Steigt der Verdienst <strong>auf Dauer über die Grenze</strong>, ist der Job von dem Tag an kein Minijob mehr. Für die Zeit davor bleibt es dabei. Ein <strong>unvorhersehbares Überschreiten</strong>, etwa durch eine Krankheitsvertretung, schadet auch über die Jahresgrenze hinaus nicht: in höchstens zwei Monaten innerhalb eines Zeitjahres und jeweils bis zum Doppelten der Grenze (§ 8 Abs. 1b SGB IV). ${MJ_JAHR} sind so bis zu ${MJZ(14 * MJ_GRENZE)} € im Jahr möglich.</p>`,
      },
      {
        typ: 'text',
        titel: 'Volle Arbeitnehmerrechte im Minijob',
        html: `<p>Minijobber haben <strong>dieselben Rechte</strong> wie andere Beschäftigte, nur anteilig zur Arbeitszeit: den gesetzlichen Mindestlohn (${MJ2(MJ_LOHN)} € seit 01.01.${MJ_JAHR}), bezahlten Urlaub von mindestens vier Wochen im Jahr, Lohn an Feiertagen und Lohn bei Krankheit für bis zu sechs Wochen, sobald der Job vier Wochen besteht (§ 3 EFZG).</p><p>Das Kündigungsschutzgesetz gilt nach sechs Monaten, wenn der Betrieb mehr als zehn Beschäftigte hat (§§ 1, 23 KSchG); die gesetzlichen Kündigungsfristen gelten immer. Auch Mutterschutz und ein Arbeitszeugnis stehen Minijobbern zu. Der Arbeitgeber muss die Arbeitszeit aufzeichnen, im Privathaushalt nicht (§ 17 MiLoG).</p><p>Krankengeld und Arbeitslosengeld gibt es aus dem Minijob nicht. Die Pauschale des Arbeitgebers zur Krankenversicherung begründet keinen Anspruch, und zur Arbeitslosenversicherung zahlt niemand etwas.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Mindestlohn und Minijob-Grenze (2025–2027)',
        kopf: ['Jahr', 'Mindestlohn', 'Minijob-Grenze/Monat', 'Jahresgrenze'],
        zeilen: [2025, 2026, 2027].map(jahr => {
          const tag = new Date(jahr, 6, 1);
          return [String(jahr), `${MJ2(jahr === 2025 ? MINDESTLOHN_2025 : getAktuellerMindestlohn(tag))} €`, `${jahr === 2025 ? 556 : getMinijobGrenzeMonat(tag)} €`, `${MJZ(12 * (jahr === 2025 ? 556 : getMinijobGrenzeMonat(tag)))} €`];
        }),
        fussnote: 'Formel: Mindestlohn × 130 ÷ 3, auf volle Euro aufgerundet (§ 8 Abs. 1a SGB IV). Die Grenzen 2026 und 2027 stehen im Bundesanzeiger vom 20.11.2025.',
      },
      {
        typ: 'statistik',
        titel: 'Midijob: ermäßigte Beiträge im Übergangsbereich',
        werte: [
          { label: 'Übergangsbereich', wert: 'bis 2.000 €', hinweis: `${MJ_MIDI} (§ 20 Abs. 2 SGB IV)` },
          { label: 'Beitrag am unteren Rand', wert: 'nahe 0 %', hinweis: 'ein Cent über der Minijob-Grenze; steigt gleitend' },
          { label: 'Beitrag bei 2.000 €', wert: 'voller Satz (rund 21 %)', hinweis: 'Ende des Übergangsbereichs; ohne Kinder rund 22 %' },
          { label: 'Rentenanspruch', wert: 'volle Entgeltpunkte', hinweis: 'aus dem tatsächlichen Verdienst (§ 70 Abs. 1a SGB VI)' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Minijob und Midijob im Direktvergleich',
        spalteA: `Minijob (${MJ_GRENZEN})`,
        spalteB: `Midijob (${MJ_MIDI})`,
        zeilen: [
          { kriterium: 'Beiträge vom Lohn', a: 'nur 3,6 % zur Rentenversicherung, Befreiung auf Antrag', b: 'ermäßigt, gleitend bis zum vollen Satz' },
          { kriterium: 'Lohnsteuer', a: '2 % Pauschsteuer, zahlt üblicherweise der Arbeitgeber', b: 'nach Steuerklasse, in Klasse I oft 0 €' },
          { kriterium: 'Krankenversicherung', a: 'keine eigene Versicherung durch den Job', b: 'voller Versicherungsschutz' },
          { kriterium: 'Arbeitslosenversicherung', a: 'nicht einbezogen', b: 'einbezogen (Anspruch auf Arbeitslosengeld)' },
          { kriterium: 'Rentenpunkte', a: 'volle Punkte mit eigenem Beitrag, kleinere Zuschläge bei Befreiung', b: 'volle Punkte' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Minijob richtig anmelden',
        punkte: [
          'Arbeitsvertrag schließen: Mindestlohn, Urlaub und Lohnfortzahlung bei Krankheit gelten auch im Minijob.',
          'Der Arbeitgeber meldet den Job bei der Minijob-Zentrale (Knappschaft-Bahn-See) an.',
          'Sozialversicherungsnummer bereithalten.',
          'Entscheiden, ob Sie den eigenen Rentenbeitrag zahlen (Regelfall) oder die Befreiung beantragen, schriftlich oder elektronisch.',
          'Dem Arbeitgeber alle anderen Jobs nennen. Mehrere Minijobs werden zusammengerechnet.',
          'Arbeitszeit aufzeichnen (Pflicht nach § 17 MiLoG, im Privathaushalt nicht).',
          'Im Privathaushalt das Haushaltsscheck-Verfahren der Minijob-Zentrale nutzen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Befreiung von der Rentenversicherung beim Arbeitgeber beantragen',
        text: 'Den Antrag geben Sie schriftlich oder elektronisch Ihrem Arbeitgeber, im Privathaushalt über den Haushaltsscheck. Die Befreiung wirkt ab Beginn des Monats, in dem der Antrag eingeht, wenn der Arbeitgeber ihn rechtzeitig meldet. Sie gilt für alle Minijobs, die Sie gleichzeitig haben. Seit 1. Juli 2026 können Sie sie einmal wieder aufheben lassen; die Versicherungspflicht beginnt dann im Folgemonat und gilt bis zum Ende der Beschäftigung (§ 6 Abs. 1b, 4 und 6 SGB VI).',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Verbindliche Auskunft gibt die Minijob-Zentrale',
        text: 'Dieser Rechner liefert eine unverbindliche Orientierung und ersetzt keine Steuer- oder Sozialversicherungsberatung. Zuständig für Minijobs ist die Minijob-Zentrale der Knappschaft-Bahn-See: Dort werden Anmeldung, Beiträge und Befreiungen verwaltet. Bei Fragen zur Rente hilft die Deutsche Rentenversicherung, bei Steuerfragen ein Lohnsteuerhilfeverein oder die Steuerberatung.',
      },
    ],
    faq: [
      {
        frage: `Wie viel darf ich im Minijob ${MJ_JAHR} verdienen?`,
        antwort: `Im Schnitt ${MJ_GRENZE} € im Monat, also ${MJZ(12 * MJ_GRENZE)} € im Jahr${MJ_NEU ? ` (${MJ_JAHR}; ab ${MJ_JAHR + 1} ${MJ_GRENZE_NEU} € und ${MJZ(12 * MJ_GRENZE_NEU)} €)` : ''}. Die Grenze steigt mit dem Mindestlohn. Einzelne Monate dürfen mehr bringen, solange die Jahresgrenze hält; Urlaubs- und Weihnachtsgeld zählen mit. Unvorhersehbare Mehrarbeit darf sogar darüber hinausgehen, in höchstens zwei Monaten innerhalb eines Jahres und jeweils bis zum Doppelten der Grenze. Wer regelmäßig mehr verdient, hat bis 2.000 € einen Midijob.`,
      },
      {
        frage: 'Welche Abgaben zahlt der Arbeitgeber beim Minijob?',
        antwort: `Bei einem gewerblichen Minijob sind es ${MJ_JAHR} höchstens ${MJ1(MJ_VOLL.agAufschlagProzent)} % des Lohns: 15 % Rentenversicherung, ${MJZ(MJ_KV)} % Krankenversicherung, 2 % Pauschsteuer und ${MJZ(MJ_UML.gewerblich)} % Umlagen (U1, U2, Insolvenzgeld), dazu der Beitrag zur Berufsgenossenschaft. Für privat Versicherte entfällt die Pauschale zur Krankenversicherung, in Betrieben mit mehr als 30 Beschäftigten die Umlage U1.${MJ_KV_AUSBLICK} Im Privathaushalt sind es rund ${MJ1(MJ_HAUSHALT.agAufschlagProzent)} %, darin 1,6 % Unfallversicherung; die Pauschale zur Krankenversicherung bleibt dort bei 5 %.`,
      },
      {
        frage: 'Ist ein Minijob steuerfrei?',
        antwort: 'Für Sie meistens ja. Üblich ist die Pauschsteuer von 2 %, die der Arbeitgeber zahlt; er darf sie allerdings vom Lohn abziehen, wenn das vereinbart ist. Pauschal versteuerter Lohn gehört nicht in Ihre Einkommensteuererklärung, auch nicht neben einem Hauptjob. Rechnet der Arbeitgeber stattdessen nach Ihrer Steuerklasse ab, zählt der Lohn zu Ihren übrigen Einkünften.',
      },
      {
        frage: 'Soll ich mich von der Rentenversicherung befreien lassen?',
        antwort: `Das hängt davon ab, wie Sie sonst abgesichert sind. Der eigene Beitrag beträgt 3,6 %, bei ${MJ_GRENZE} € (Grenze ${MJ_JAHR}) also ${MJ2(MJ_VOLL.rvEigenanteil)} € im Monat. An der späteren Rente ändert er wenig: Auch wer befreit ist, bekommt aus der Pauschale des Arbeitgebers Zuschläge; der eigene Beitrag bringt für ein Jahr rund ${MJ2(MJ_VOLL.rentenplusEuroMonat)} € mehr im Monat. Wichtiger ist der Schutz bei Erwerbsminderung und bei Reha, denn dafür zählen Pflichtbeiträge. Wer sie schon im Hauptjob zahlt, verliert durch die Befreiung wenig. Ist der Minijob Ihre einzige Beschäftigung, spricht viel für den eigenen Beitrag. Seit Juli 2026 lässt sich die Befreiung einmal wieder aufheben.`,
      },
      {
        frage: 'Was passiert, wenn ich die Minijob-Grenze überschreite?',
        antwort: `Drei Fälle. Bleibt das Jahr unter der Jahresgrenze (${MJ_JAHR}: ${MJZ(12 * MJ_GRENZE)} €), schaden einzelne höhere Monate nicht. Liegt es darüber, weil Sie unvorhersehbar mehr arbeiten mussten, etwa als Krankheitsvertretung, bleibt es ein Minijob: in höchstens zwei Monaten innerhalb eines Zeitjahres und jeweils bis zum Doppelten der Grenze, ${MJ_JAHR} also bis ${MJZ(14 * MJ_GRENZE)} € im Jahr. Steigt der Verdienst auf Dauer, sind Sie von diesem Tag an versicherungspflichtig, bis 2.000 € als Midijob. Für die Zeit davor bleibt es beim Minijob.`,
      },
      {
        frage: 'Kann ich mehrere Minijobs haben?',
        antwort: `Ja, aber die Verdienste zählen zusammen. Liegt die Summe über der Minijob-Grenze (${MJ_GRENZEN}), sind alle Jobs sozialversicherungspflichtig. Neben einem sozialversicherungspflichtigen Hauptjob bleibt nur der zuerst aufgenommene Minijob für sich. Jeder weitere wird zum Hauptjob gerechnet und ist in Kranken-, Pflege- und Rentenversicherung beitragspflichtig, in der Arbeitslosenversicherung nicht. Die Minijob-Zentrale gleicht die Meldungen ab.`,
      },
      {
        frage: 'Pauschsteuer oder Abrechnung nach Steuerklasse: Was ist günstiger?',
        antwort: `Der Arbeitgeber wählt zwischen der Pauschsteuer von 2 % und Ihren persönlichen Lohnsteuermerkmalen (§ 40a Abs. 2 EStG). In den Steuerklassen I bis IV fällt bei ${MJ_GRENZE} € im Monat (${MJ_JAHR}) keine Lohnsteuer an, in Klasse V sind es ${MJ2(MJ_LOHNSTEUER(5))} €, in Klasse VI ${MJ2(MJ_LOHNSTEUER(6))} €. In den Klassen I bis IV spart also der Arbeitgeber seine 2 %, Ihr Netto bleibt gleich. Dafür gehört der Lohn dann in Ihre Steuererklärung und zählt zu Ihren übrigen Einkünften. Der Rechner oben zeigt die Pauschsteuer; die Abrechnung nach Steuerklasse zeigt der [Brutto-Netto-Rechner](/finanzen/brutto-netto-rechner).`,
      },
    ],
    quellen: [
      { titel: '§ 8 SGB IV: Geringfügige Beschäftigung', url: 'https://www.gesetze-im-internet.de/sgb_4/__8.html', hinweis: 'Grenze, kurzfristige Beschäftigung, Überschreiten, mehrere Jobs' },
      { titel: '§ 20 SGB IV: Übergangsbereich (Midijob)', url: 'https://www.gesetze-im-internet.de/sgb_4/__20.html', hinweis: `Abs. 2 und 2a: ${MJ_MIDI}` },
      { titel: '§ 6 SGB VI: Befreiung von der Versicherungspflicht', url: 'https://www.gesetze-im-internet.de/sgb_6/__6.html', hinweis: 'Abs. 1b, 4 und 6: Antrag, Beginn, einmalige Aufhebung seit 01.07.2026' },
      { titel: '§ 76b SGB VI: Zuschläge an Entgeltpunkten für befreite Minijobber', url: 'https://www.gesetze-im-internet.de/sgb_6/__76b.html', hinweis: 'Rentenpunkte aus der Pauschale des Arbeitgebers' },
      { titel: '§ 249b SGB V: Beitrag des Arbeitgebers bei geringfügiger Beschäftigung', url: 'https://www.gesetze-im-internet.de/sgb_5/__249b.html', hinweis: 'Pauschale zur Krankenversicherung: 13 % bis 2026, ab 01.01.2027 allgemeiner Beitragssatz plus durchschnittlicher Zusatzbeitrag (GKV-Beitragssatzstabilisierungsgesetz, BGBl. 2026 I Nr. 228)' },
      { titel: '§ 40a EStG: Pauschalierung der Lohnsteuer', url: 'https://www.gesetze-im-internet.de/estg/__40a.html', hinweis: '2 % im Minijob, 25 % und 5 % bei Aushilfen' },
      { titel: 'Minijob-Zentrale (Knappschaft-Bahn-See)', url: 'https://www.minijob-zentrale.de', hinweis: 'Abgaben, Umlagen, Rentenversicherungspflicht; zuständige Meldestelle' },
      { titel: 'Bundesagentur für Arbeit: Arbeitsmarkt im August 2026', url: 'https://www.arbeitsagentur.de/presse/2026-31-arbeitsmarkt-im-august-2026', hinweis: '7,62 Millionen Minijobs im Juni 2026' },
    ],
  },
  {
    slug: 'gehaltserhoehung-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Gehaltserhöhung-Rechner',
    beschreibung: 'Gehaltserhöhung berechnen: Wie viel Netto bleibt von Ihrer Brutto-Erhöhung — mit Steuer- und Abgabeneffekt.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Gehaltserhöhung-Rechner — Netto-Auswirkung',
    metaDescription: 'Gehaltserhöhung berechnen: Wie viel Netto bleibt von Ihrer Brutto-Erhöhung? ✓ Grenzbelastung ✓ Jahreseffekt ✓ Inflationscheck ✓ KI-Erklärung.',
    keywords: ['gehaltserhöhung rechner', 'gehaltserhöhung netto', 'brutto erhöhung netto', 'grenzbelastung gehalt', 'wie viel netto bleibt', 'kalte progression', 'reallohnerhöhung', 'gehaltssprung steuer', 'gehaltserhöhung berechnen', 'gehaltserhöhung wie viel netto'],
    icon: '📈',
    beispiel: '3.500 € → 3.800 €, Steuerklasse I, keine Kirchensteuer → Brutto +300 € → Netto ca. +164 € → Grenzbelastung ca. 45,3 %.',
    faq: [
      {
        frage: 'Wie viel Netto bekomme ich bei einer Gehaltserhöhung von 300 Euro?',
        antwort: 'Das hängt stark von Ihrem Ausgangsgehalt und Ihrer Steuerklasse ab. Bei einem Brutto von 3.500 € und Steuerklasse I bleiben von 300 € Brutto-Erhöhung etwa 160–170 € Netto übrig — der Rest (ca. 130–140 €) geht an Lohnsteuer, Solidaritätszuschlag und Sozialabgaben. Je höher Ihr Ausgangsgehalt, desto höher die Grenzbelastung. Bei 5.000 € Brutto verbleiben von 300 € Erhöhung oft nur noch 150–160 € Netto.',
      },
      {
        frage: 'Warum bleibt so wenig Netto von der Brutto-Erhöhung?',
        antwort: 'Wegen der Grenzbelastung. Das deutsche Steuersystem ist progressiv: Auf jeden zusätzlichen Euro zahlen Sie einen höheren Steuersatz als auf den durchschnittlichen Euro. Bei mittleren Einkommen (40.000–60.000 € brutto/Jahr) liegt die Grenzbelastung inkl. Sozialabgaben bei 40–50 %. Bei höheren Einkommen knapp unter der Beitragsbemessungsgrenze sogar über 50 %. Nur Spitzenverdiener oberhalb der BBG sind leicht entlastet, weil dort keine Sozialabgaben mehr anfallen.',
      },
      {
        frage: 'Was ist die Grenzbelastung?',
        antwort: 'Die Grenzbelastung ist der Steuer- und Abgabensatz, der auf den nächsten verdienten Euro anfällt — anders als die durchschnittliche Abgabenquote auf das gesamte Einkommen. Formel: (Brutto-Erhöhung − Netto-Erhöhung) / Brutto-Erhöhung × 100 %. Für die Frage, wie viel eine Gehaltserhöhung "netto bringt", ist die Grenzbelastung entscheidend. In Deutschland liegt sie für die meisten Arbeitnehmer zwischen 40 % und 55 %.',
      },
      {
        frage: 'Lohnt sich eine Gehaltserhöhung immer?',
        antwort: 'Grundsätzlich ja — auch wenn die Hälfte an den Staat geht, bleibt netto immer ein Plus. Achtung bei bestimmten Schwellen: Wenn Sie durch die Erhöhung Anspruch auf Sozialleistungen (z.B. Wohngeld, Kinderzuschlag, Grundsicherungsgeld/Bürgergeld) verlieren, kann der Netto-Effekt im Extremfall sogar negativ sein. Auch bei Familienversicherten-Einkommensgrenzen oder beim Wechsel in die private Krankenversicherung (JAEG) kann eine Erhöhung unerwartete Nebenwirkungen haben. Mit unserem Rechner sehen Sie den reinen Steuer- und Abgabeneffekt.',
      },
      {
        frage: 'Welche steuerfreien Alternativen gibt es zur Gehaltserhöhung?',
        antwort: 'Viele. Die wichtigsten steuerfreien oder vom Arbeitgeber pauschal versteuerten Benefits: Jobticket/Deutschlandticket (63 €/Monat seit 2026), Essensmarken (bis 7,67 €/Arbeitstag, der Sachbezugswert von 4,57 € wird pauschal versteuert), Kindergarten-Zuschuss (unbegrenzt für nicht-schulpflichtige Kinder), betriebliche Altersvorsorge (2026 steuerfrei bis 676 €/Monat, sozialabgabenfrei bis 338 €), Gesundheitsförderung (600 €/Jahr), Handy-/Laptop-Zuschuss, Sachbezüge bis 50 €/Monat. Weil keine Abgaben anfallen, entspricht z.B. ein Jobticket von 63 € einer Brutto-Erhöhung von rund 100–120 €.',
      },
      {
        frage: 'Was ist die kalte Progression?',
        antwort: 'Die kalte Progression beschreibt den Effekt, dass inflationsbedingte Gehaltserhöhungen real kein Plus bringen, aber steuerlich doch zu einer höheren Belastung führen. Beispiel: Inflation 3 %, Gehaltserhöhung 3 % — real haben Sie keinen Cent mehr Kaufkraft. Trotzdem rutschen Sie im progressiven Steuertarif nach oben und zahlen einen höheren Durchschnittssteuersatz. Die Bundesregierung gleicht die kalte Progression durch jährliche Anpassungen des Grundfreibetrags und der Tarifeckwerte teilweise aus.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was von der Gehaltserhöhung netto übrig bleibt',
        html: `<p>Eine Gehaltserhöhung klingt nach einem klaren Plus — doch auf dem Konto kommt regelmäßig deutlich weniger an, als die Brutto-Zahl verspricht. Der Grund ist die sogenannte <strong>Grenzbelastung</strong>: Auf jeden zusätzlich verdienten Euro fallen Lohnsteuer, gegebenenfalls Solidaritätszuschlag und Kirchensteuer sowie Sozialabgaben an. Bei mittleren Einkommen bleibt von einem Brutto-Plus typischerweise nur etwas mehr als die Hälfte als Netto übrig.</p><p>Wichtig ist die Unterscheidung zwischen dem, was Sie zusätzlich brutto bekommen, und dem, was netto tatsächlich mehr ankommt. Wer eine Erhöhung verhandelt, sollte deshalb nicht nur auf die Brutto-Prozente schauen, sondern auf den Netto-Zuwachs pro Monat — und am besten auch auf den Jahreswert. Dieser Rechner stellt altes und neues Netto direkt gegenüber und weist aus, welcher Anteil der Erhöhung an Steuer und Abgaben geht. Schon kleine Unterschiede bei Steuerklasse, Kinderfreibeträgen oder Kirchensteuer verschieben das Ergebnis spürbar, weshalb ein Blick auf die eigenen Eckdaten mehr hilft als jede pauschale Faustregel. Die Zahlen sind eine Orientierung und ersetzen keine Steuerberatung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Brutto-Plus vs. Netto-Plus',
        spalteA: 'Brutto-Erhöhung',
        spalteB: 'Netto-Erhöhung',
        zeilen: [
          { kriterium: 'Was es bezeichnet', a: 'mehr auf dem Gehaltszettel (vor Abzügen)', b: 'mehr auf dem Konto (nach Abzügen)' },
          { kriterium: 'Wovon abhängig', a: 'Verhandlung mit dem Arbeitgeber', b: 'Steuerklasse, Einkommen, SV, Kirche, Bundesland' },
          { kriterium: 'Anteil bei mittlerem Einkommen', a: '100 %', b: 'oft rund 50–60 %' },
          { kriterium: 'Aussagekraft fürs Budget', a: 'gering — täuscht ein größeres Plus vor', b: 'hoch — das ist das verfügbare Geld' },
          { kriterium: 'Rolle im Gespräch', a: 'nennt der Arbeitgeber zuerst', b: 'die eigentlich relevante Größe' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: '+200 € brutto: was netto ankommt',
        schritte: [
          { label: 'Brutto-Erhöhung', formel: '+200 €/Monat', ergebnis: '+200 €' },
          { label: 'Beispielhafte Grenzbelastung', formel: 'rund 44 %', ergebnis: '≈ 44 %' },
          { label: 'Abgaben auf die Erhöhung', formel: '200 € × 44 %', ergebnis: '≈ 88 €' },
          { label: 'Netto-Zuwachs', formel: '200 € − 88 €', ergebnis: '≈ 112 €' },
        ],
        fazit: 'Von 200 Euro brutto mehr kommen in diesem Beispiel rund 112 Euro netto an — gut die Hälfte. Die zugrunde gelegte Grenzbelastung von etwa 44 Prozent ist ein typischer Wert für ein mittleres Einkommen in Steuerklasse I ohne Kirchensteuer; sie ist kein fester Satz, sondern hängt von Einkommen, Steuerklasse, Bundesland und Kirchenzugehörigkeit ab. Bei höherem Ausgangsgehalt unterhalb der Beitragsbemessungsgrenzen fällt die Grenzbelastung eher höher aus, der Netto-Anteil also kleiner. Wichtig ist die Rechenrichtung: Erst die Abgaben auf den Zuwachs abziehen, dann bleibt der tatsächliche Netto-Effekt. Genau diesen rechnet der Rechner oben mit Ihren echten Eckdaten aus — das Beispiel zeigt nur das Prinzip und ersetzt keine Steuerberatung. Wer mehrere Szenarien durchspielt, erkennt rasch, dass für einen bestimmten Netto-Wunsch ein deutlich höheres Brutto-Ziel nötig sein kann, als zunächst gedacht.',
      },
      {
        typ: 'text',
        titel: 'Progression: warum die Erhöhung stärker besteuert wird',
        html: `<p>Das deutsche Einkommensteuerrecht ist progressiv (§ 32a EStG): Je höher das Einkommen, desto höher der Steuersatz auf den jeweils nächsten Euro. Bis zum Grundfreibetrag bleibt das Einkommen steuerfrei, danach steigt der Satz stufenlos an, bis er im Spitzenbereich bei 42 Prozent liegt. Für eine Gehaltserhöhung zählt nicht der Durchschnittssteuersatz über das gesamte Einkommen, sondern der höhere <strong>Grenzsteuersatz</strong> auf den oberen Teil.</p><p>Deshalb wird gerade der Zuwachs überdurchschnittlich belastet: Die Erhöhung sitzt oben auf dem Einkommen und trifft damit den höchsten persönlichen Steuersatz. Hinzu kommen die Sozialabgaben, die bis zu den jeweiligen Beitragsbemessungsgrenzen voll mitlaufen. In der Summe ergibt sich für viele Arbeitnehmer eine Grenzbelastung von rund 40 bis 50 Prozent. Welche genaue Höhe sich ergibt, hängt von Einkommen, Steuerklasse, Kirchenzugehörigkeit und Bundesland ab — feste Eurobeträge lassen sich daraus nicht pauschal ableiten. Wer wissen will, wie stark der nächste Gehaltssprung belastet wird, schaut deshalb auf den Grenzsteuersatz an der eigenen Einkommensstelle, nicht auf die bereits gezahlte Durchschnittsquote.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Grenz- vs. Durchschnittssteuersatz',
        spalteA: 'Durchschnittssteuersatz',
        spalteB: 'Grenzsteuersatz',
        zeilen: [
          { kriterium: 'Bezieht sich auf', a: 'das gesamte Einkommen', b: 'den nächsten zusätzlichen Euro' },
          { kriterium: 'Relevanz für die Erhöhung', a: 'irreführend zu niedrig', b: 'maßgeblich' },
          { kriterium: 'Beispiel (Single, mittleres Gehalt)', a: 'rund ein Drittel', b: 'rund 40–45 %' },
          { kriterium: 'Wie er sich verhält', a: 'steigt nur langsam', b: 'springt mit dem Einkommen' },
          { kriterium: 'Häufiger Denkfehler', a: '„meine Quote gilt auch für den Zuwachs"', b: 'der Zuwachs wird höher belastet' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Erhöhung über die Beitragsbemessungsgrenze hinaus',
        schritte: [
          { label: 'Teil der Erhöhung unter der BBG', formel: 'Steuer + volle Sozialabgaben', ergebnis: 'höhere Belastung' },
          { label: 'Sozialabgaben-Anteil (AN) darunter', formel: 'rund 20 %', ergebnis: '≈ 20 %' },
          { label: 'Teil oberhalb der BBG', formel: 'nur noch Steuer, keine SV', ergebnis: 'geringere Belastung' },
          { label: 'Folge für die Grenzbelastung', formel: 'fällt im oberen Teil', ergebnis: 'z. B. 48 % → 42 %' },
        ],
        fazit: 'Die Sozialabgaben werden nur bis zur jeweiligen Beitragsbemessungsgrenze (BBG) erhoben — oberhalb fallen für den darüber liegenden Teil des Einkommens keine Beiträge mehr an. Schiebt eine Erhöhung das Gehalt über eine BBG, wird der obere Teil des Zuwachses nur noch mit Lohnsteuer belastet, nicht mehr mit Sozialabgaben. Dadurch kann die Grenzbelastung in diesem Bereich sinken — im Beispiel von rund 48 auf etwa 42 Prozent. Das wirkt zunächst paradox, ist aber die direkte Folge der Beitragsdeckelung. Für die Renten- und Arbeitslosenversicherung gilt eine andere, höhere BBG als für die Kranken- und Pflegeversicherung, weshalb der Effekt gestaffelt eintritt. Für die meisten Arbeitnehmer spielt das keine Rolle, weil ihr Einkommen unter den Grenzen liegt; relevant wird der Effekt erst bei höheren Gehältern nahe oder oberhalb einer BBG. Die genauen Grenzwerte ändern sich jährlich; maßgeblich ist die im jeweiligen Jahr gültige Rechengröße.',
      },
      {
        typ: 'statistik',
        titel: 'Typische Netto-Quote einer Erhöhung (Spanne)',
        werte: [
          { label: 'Midijob-Bereich (603,01–2.000 €)', wert: '~50–69 % netto', hinweis: 'hohe Grenzbelastung, weil die reduzierten Sozialabgaben mit jedem Euro überproportional steigen' },
          { label: 'Mittleres Einkommen', wert: '~50–60 % netto', hinweis: 'Grenzbelastung rund 40–50 %, je nach Steuerklasse und Kirche' },
          { label: 'Höheres Einkommen unter den BBG', wert: '~45–50 % netto', hinweis: 'hohe Grenzbelastung, da alle Abgaben voll mitlaufen' },
          { label: 'Oberhalb der KV/PV-BBG', wert: 'etwas höher', hinweis: 'keine KV/PV-Beiträge mehr auf den Zuwachs' },
          { label: 'Grobe Faustregel', wert: 'rund die Hälfte', hinweis: 'vom Brutto-Plus bleibt netto — als grobe Orientierung, im Einzelfall mehr oder weniger' },
        ],
      },
      {
        typ: 'text',
        titel: 'Brutto-Alternativen: was mehr bringen kann',
        html: `<p>Weil die Grenzbelastung so hoch ist, lohnt sich der Blick auf steuerfreie oder pauschal besteuerte Zusatzleistungen. Anders als beim Bruttogehalt fallen darauf keine oder nur geringe Abgaben an — der zugewendete Betrag kommt also weitgehend ungeschmälert an. Typische Beispiele sind ein Jobticket beziehungsweise Deutschlandticket, ein Essenszuschuss, Zuschüsse zur Kinderbetreuung, betriebliche Altersvorsorge per Entgeltumwandlung, Angebote zur Gesundheitsförderung sowie steuerfreie Sachbezüge im monatlichen Freibetrag.</p><p>Der Effekt ist erheblich: Eine steuerfreie Leistung von 50 Euro entspricht netto oft einer Brutto-Erhöhung von rund 90 bis 100 Euro, weil dort etwa die Hälfte an Steuer und Abgaben verloren ginge. In Gehaltsgesprächen lohnt es sich deshalb, neben dem Grundgehalt auch über solche Bausteine zu sprechen. Die konkreten Höchstbeträge und Voraussetzungen ändern sich allerdings immer wieder — vor einer Zusage gehören sie in die Steuererklärung oder ins Gespräch mit der Lohnbuchhaltung. Steuerfreie Bausteine sind dabei kein vollwertiger Ersatz für mehr Bruttogehalt: Sie sind zweckgebunden und wirken sich oft nicht auf die spätere Rente aus. Dies ist keine Steuerberatung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Gehaltserhöhung vs. steuerfreie Sachbezüge',
        spalteA: 'Brutto-Gehaltserhöhung',
        spalteB: 'Steuerfreier Sachbezug',
        zeilen: [
          { kriterium: 'Abgaben darauf', a: 'Steuer + Sozialabgaben (oft ~50 %)', b: 'keine oder stark reduziert' },
          { kriterium: 'Netto-Wirkung von 50 €', a: 'rund 25–30 € netto', b: 'nahe 50 € Gegenwert' },
          { kriterium: 'Wirkung auf die Rente', a: 'erhöht spätere Rentenansprüche', b: 'meist ohne Rentenwirkung' },
          { kriterium: 'Flexibilität', a: 'frei verwendbar', b: 'zweckgebunden (Ticket, Essen …)' },
          { kriterium: 'Voraussetzungen', a: 'keine besonderen', b: 'gesetzliche Grenzen und Bedingungen' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Reale Kaufkraft nach Inflation',
        schritte: [
          { label: 'Nominale Erhöhung', formel: '+8 % brutto', ergebnis: '+8 %' },
          { label: 'Beispiel-Inflation', formel: 'rund 2,5 %', ergebnis: '≈ 2,5 %' },
          { label: 'Realer Brutto-Zuwachs', formel: '8 % − 2,5 %', ergebnis: '≈ 5,5 %-Punkte' },
          { label: 'Nach Abgaben (Netto)', formel: 'Grenzbelastung mindert zusätzlich', ergebnis: 'real spürbar weniger' },
        ],
        fazit: 'Eine Erhöhung bringt real nur so viel, wie sie die Teuerung übersteigt. Steigt das Gehalt um 8 Prozent, während die Preise um rund 2,5 Prozent zulegen, bleibt ein realer Brutto-Zuwachs von etwa 5,5 Prozentpunkten. Davon geht über die Grenzbelastung noch ein erheblicher Teil an Steuer und Abgaben ab, sodass der reale Netto-Gewinn kleiner ausfällt, als die nominale Prozentzahl vermuten lässt. Aus 8 Prozent auf dem Papier kann real netto leicht ein nur einstelliger, niedriger Zuwachs werden. Steigt das Gehalt nur in Höhe der Inflation, ist der reale Zuwachs null — man spricht dann von der kalten Progression, weil man trotz gleicher Kaufkraft steuerlich etwas höher rutscht. Für eine belastbare Einschätzung lohnt sich deshalb der Blick auf die reale, inflationsbereinigte Veränderung statt nur auf die nominale Prozentzahl. Die hier genutzte Inflationsrate ist ein Beispielwert; der tatsächliche Wert schwankt und sollte für eine eigene Rechnung nachgeschlagen werden.',
      },
      {
        typ: 'checkliste',
        titel: 'Gehaltsverhandlung vorbereiten',
        punkte: [
          'Den gewünschten Netto-Zuwachs pro Monat bestimmen, nicht nur ein Brutto-Prozent.',
          'Mit dem Rechner durchspielen, welches Brutto nötig ist, um das Netto-Ziel zu erreichen.',
          'Eigene Leistungen, Erfolge und Marktwert konkret und belegbar zusammenstellen.',
          'Aktuelle Vergleichsgehälter für Rolle, Branche und Region recherchieren.',
          'Steuerfreie Zusatzleistungen als Alternative oder Ergänzung mitdenken.',
          'Die Inflation einrechnen — eine Erhöhung unter der Teuerung ist real ein Minus.',
          'Einen realistischen Zielkorridor mit Ober- und Untergrenze festlegen.',
          'Den Zeitpunkt klug wählen, etwa nach abgeschlossenen Projekten oder im Jahresgespräch.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Nach dem Netto-Zuwachs fragen, nicht nur nach Brutto-Prozent',
        text: 'In Gehaltsgesprächen wird fast immer über Brutto-Prozente gesprochen — die entscheidende Frage ist aber, wie viel davon netto auf dem Konto ankommt. Rechnen Sie Ihr Ziel deshalb von hinten auf: Legen Sie fest, wie viel Sie monatlich netto mehr haben möchten, und ermitteln Sie mit dem Rechner, welches Brutto dafür nötig ist. Bei hoher Grenzbelastung kann das ein spürbar größeres Brutto-Plus bedeuten, als man zunächst annimmt. Dieselbe Logik hilft beim Abwägen zwischen einer klassischen Erhöhung und steuerfreien Zusatzleistungen: Verglichen wird immer der Netto-Effekt, nicht die Brutto-Zahl. Halten Sie das Netto-Ziel und die dafür nötige Brutto-Höhe am besten schriftlich fest, bevor Sie ins Gespräch gehen — das macht die Forderung konkret und nachvollziehbar. So vermeiden Sie die Enttäuschung, dass von einer scheinbar großzügigen Erhöhung am Ende nur die Hälfte ankommt.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Beispiel-Werte — Ihr Abzug hängt von den Eckdaten ab',
        text: 'Alle Beispielzahlen auf dieser Seite dienen der Veranschaulichung des Prinzips. Wie hoch Ihre Grenzbelastung und damit der Netto-Zuwachs tatsächlich ausfallen, hängt von Ihrem Einkommen, der Steuerklasse, der Kirchenzugehörigkeit, dem Bundesland und Ihren Sozialversicherungsbeiträgen ab. Steuersätze, Freibeträge und Beitragsbemessungsgrenzen werden zudem jährlich angepasst, sodass sich einzelne Eurobeträge von Jahr zu Jahr verschieben. Maßgeblich ist immer die Berechnung oben mit Ihren echten Eckdaten. Im Zweifel geben die Lohnbuchhaltung oder eine steuerberatende Person verbindliche Auskunft. Diese Seite liefert eine Orientierung und ersetzt keine individuelle Steuerberatung.',
      },
    ],
    quellen: [
      {
        titel: '§ 32a EStG: Einkommensteuertarif (Progression)',
        url: 'https://www.gesetze-im-internet.de/estg/__32a.html',
        hinweis: 'Progressiver Tarif — Grundlage für Grenz- und Durchschnittssteuersatz.',
      },
    ],
  },
  {
    slug: 'krankengeld-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Krankengeld-Rechner',
    beschreibung: 'Krankengeld berechnen: Tägliches und monatliches Krankengeld bei Arbeitsunfähigkeit — mit Netto-Vergleich.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Krankengeld-Rechner 2026 — Bei Arbeitsunfähigkeit',
    metaDescription: 'Krankengeld berechnen: Tägliches und monatliches Krankengeld ✓ Netto nach SV-Abzügen ✓ Einkommensverlust ✓ KI-Erklärung.',
    keywords: ['krankengeld rechner', 'krankengeld berechnen', 'krankengeld hoehe', 'krankengeld 70 prozent', 'krankengeld netto', 'krankengeld dauer', 'lohnfortzahlung', 'progressionsvorbehalt krankengeld'],
    icon: '🏥',
    // W183: vorher 66,16 €/Tag, 1.985 €, 365 € (15,5 %) mit 6,15 % Abzug; richtig 12,4 % (RV 9,3 + ALV 1,3 + PV 1,8).
    beispiel: 'Beispiel: 3.500 € Brutto, 2.350 € Netto, mit Kind → Krankengeld 70,50 €/Tag brutto (90-%-Netto-Grenze greift) → 61,76 €/Tag netto (12,4 % Abzug) → ca. 1.853 €/Monat. Das sind rund 497 € (21,2 %) weniger als das normale Nettogehalt.',
    // W19-Goldstandard (YMYL): krankengeld-rechner auf volle Tiefe (12 Bausteine, ~1.560 W),
    // Leitformat „tabelle" (3× dominant). W183: SSOT jetzt lib/berechnungen/krankengeld.ts
    // (verify-krankengeld.ts): KG/Tag = min(70 % Brutto/30 ; 90 % Netto/30) − 12,4 % (mit Kind) /
    // 13,0 % (kinderlos), Abschläge ab dem 2. Kind unter 25. Vorher galt (falsch) 6,15 % / 6,45 %;
    // BBG KV 2026 = 5.812,50 €/Monat deckelt das Brutto. Alle Beispielwerte gegen die Lib
    // nachgerechnet (3.500/2.350 mit Kind → 70,50 €/Tag brutto → 61,76 €/Tag netto → ~1.853 €/Monat,
    // Verlust 497 €/21,2 %). §§ 44/47/48 SGB V; Progressionsvorbehalt § 32b EStG.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Krankengeld: Lohnersatz ab der siebten Krankheitswoche',
        html: `<p>Wer länger erkrankt, erhält nicht unbegrenzt das volle Gehalt. In den ersten <strong>sechs Wochen</strong> (Tag 1 bis Tag 42) zahlt der Arbeitgeber die <strong>Lohnfortzahlung</strong> in Höhe von 100 % des Gehalts. Erst <strong>ab dem 43. Tag</strong> der Arbeitsunfähigkeit springt die <strong>gesetzliche Krankenkasse</strong> mit dem <strong>Krankengeld</strong> ein — einer gesetzlich gedeckelten Lohnersatzleistung nach § 44 SGB V. Voraussetzung ist eine lückenlose ärztliche Arbeitsunfähigkeitsbescheinigung, die heute meist elektronisch (eAU) direkt an die Krankenkasse übermittelt wird.</p><p>Das Krankengeld liegt spürbar unter dem gewohnten Nettogehalt: Es beträgt 70 % des Bruttoentgelts, höchstens aber 90 % des Nettoentgelts, und davon gehen noch Sozialversicherungsbeiträge ab. Diese <strong>Nettolücke</strong> von oft 10 bis 30 Prozent sollte man früh einplanen, vor allem bei laufenden Fixkosten wie Miete oder Kreditraten. Anspruch auf gesetzliches Krankengeld haben nur <strong>gesetzlich Versicherte</strong> mit Krankengeldanspruch — <strong>privat Versicherte</strong> erhalten stattdessen ein im Tarif frei vereinbartes Krankentagegeld, dessen Höhe und Beginn vom jeweiligen PKV-Vertrag abhängen. Auch Selbstständige in der gesetzlichen Versicherung haben nur dann Anspruch, wenn sie ihn ausdrücklich in ihren Beitrag eingeschlossen haben.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Die Phasen der Entgeltsicherung bei Krankheit',
        kopf: ['Zeitraum', 'Wer zahlt', 'Höhe / Leistung'],
        zeilen: [
          ['Tag 1–42 (Woche 1–6)', 'Arbeitgeber', 'Lohnfortzahlung — 100 % des Gehalts (§ 3 EFZG)'],
          ['Ab Tag 43', 'Gesetzliche Krankenkasse', 'Krankengeld — 70 % Brutto, max. 90 % Netto (§ 47 SGB V)'],
          ['Bis max. 78 Wochen (546 Tage)', 'Krankenkasse', 'Höchstbezugsdauer je Krankheit in 3 Jahren (§ 48 SGB V)'],
          ['Nach Aussteuerung', 'Rentenversicherung / Agentur für Arbeit', 'Erwerbsminderungsrente, Arbeitslosengeld oder Grundsicherungsgeld'],
        ],
        fussnote: 'Die sechs Wochen Lohnfortzahlung werden auf die 78 Wochen angerechnet, sodass rechnerisch rund 72 Wochen reines Krankengeld verbleiben. Maßgeblich sind dieselbe Krankheit und der Drei-Jahres-Zeitraum; bei einer neuen, anderen Erkrankung beginnt der Anspruch erneut. Verlängert sich die Arbeitsunfähigkeit nahtlos, muss die Krankschreibung lückenlos fortgeführt werden, sonst kann der Anspruch enden. Stand 2026.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 3.500 € Brutto, 2.350 € Netto, mit Kind',
        schritte: [
          { label: 'Bruttogehalt pro Kalendertag', formel: '3.500 € ÷ 30', ergebnis: '116,67 €' },
          { label: 'Nettogehalt pro Kalendertag', formel: '2.350 € ÷ 30', ergebnis: '78,33 €' },
          { label: '70 % vom Brutto', formel: '116,67 € × 70 %', ergebnis: '81,67 €' },
          { label: '90 % vom Netto (Obergrenze)', formel: '78,33 € × 90 %', ergebnis: '70,50 €' },
          { label: 'Krankengeld brutto = niedrigerer Wert', formel: 'min(81,67 € ; 70,50 €)', ergebnis: '70,50 €/Tag' },
          // W183: vorher 70,50 € × 6,15 % = 4,34 € → 66,16 €/Tag → 1.985 €/Monat.
          { label: 'Abzüge RV + ALV + PV (mit Kind)', formel: '70,50 € × 12,4 % (9,3 + 1,3 + 1,8)', ergebnis: '−8,74 €' },
          { label: 'Krankengeld netto pro Tag', formel: '70,50 € − 8,74 €', ergebnis: '61,76 €/Tag' },
          { label: 'Krankengeld netto pro Monat', formel: '61,76 € × 30', ergebnis: '≈ 1.853 €' },
        ],
        fazit: 'Hier greift die 90-%-Netto-Grenze (70,50 €), weil sie unter der 70-%-Brutto-Grenze (81,67 €) liegt — das ist bei den meisten Beschäftigten der Fall. Nach den Sozialabgaben von 12,4 % bleiben rund 1.853 € pro Monat. Das sind etwa 497 € (21,2 %) weniger als das gewohnte Nettogehalt von 2.350 €. Genau diese monatliche Lücke rechnet der Krankengeld-Rechner für Ihre eigenen Brutto- und Nettowerte aus, sodass Sie den Verdienstausfall vorab einplanen können.',
      },
      {
        typ: 'tabelle',
        titel: 'Krankengeld nach Brutto- und Nettogehalt (mit Kind)',
        kopf: ['Brutto / Monat', 'Typisches Netto', 'Krankengeld netto / Monat', 'Verlust'],
        zeilen: [
          // W183: vorher mit 6,15 % Abzug (Verlust je 15,5 %); jetzt 12,4 %, Verlust je 21,2 %.
          ['2.500 €', '1.780 €', '≈ 1.403 €', '−377 € (21,2 %)'],
          ['3.500 €', '2.350 €', '≈ 1.853 €', '−497 € (21,2 %)'],
          ['4.500 €', '2.880 €', '≈ 2.271 €', '−609 € (21,2 %)'],
          ['5.812,50 € (BBG)', '3.520 €', '≈ 2.775 €', '−745 € (21,2 %)'],
          ['7.000 €', '4.080 €', '≈ 3.217 €', '−863 € (21,2 %)'],
        ],
        fussnote: 'Die Nettowerte sind illustrative Annahmen (Steuerklasse I, ledig) — Ihr tatsächliches Netto bestimmt das Ergebnis, deshalb fragt der Rechner es direkt ab. In der Praxis bindet fast immer die 90-%-Netto-Grenze, sodass das Krankengeld näherungsweise 90 % des Nettos minus Sozialabgaben beträgt. Bruttogehälter über 5.812,50 €/Monat (Beitragsbemessungsgrenze KV 2026) erhöhen die 70-%-Brutto-Grenze nicht mehr — das Krankengeld ist nach oben gedeckelt, die prozentuale Lücke wächst dadurch mit steigendem Einkommen.',
      },
      {
        typ: 'text',
        titel: 'Die 70/90-Regel: zwei Grenzen, der niedrigere Wert zählt',
        // W183: vorher „zusammen rund 6,15 % (mit Kind) bzw. 6,45 % (kinderlos …0,30 Prozentpunkten)“.
        html: `<p>Das Krankengeld kennt <strong>zwei Obergrenzen</strong>, von denen die niedrigere gilt. Die erste: <strong>70 % des Bruttoentgelts</strong>. Die zweite: höchstens <strong>90 % des Nettoentgelts</strong>. Weil das Netto bei den meisten Beschäftigten deutlich weniger als 78 % des Bruttos beträgt, ist die <strong>90-%-Netto-Grenze</strong> in der Praxis fast immer der bindende Wert — sie liegt unter der 70-%-Brutto-Grenze. Grundlage ist das sogenannte Regelentgelt, das durchschnittliche Einkommen vor der Erkrankung; berechnet wird kalendertäglich, indem die Monatswerte durch 30 geteilt und die Tagessätze für die Monatssumme wieder mit 30 multipliziert werden.</p><p>Vom so ermittelten Krankengeld gehen noch <strong>Sozialversicherungsbeiträge</strong> ab — der Versichertenanteil zur <strong>Renten-, Arbeitslosen- und Pflegeversicherung</strong>, zusammen <strong>12,4 %</strong> (mit Kind) bzw. <strong>13,0 %</strong> (kinderlos, wegen des Pflegeversicherungs-Zuschlags von 0,6 Prozentpunkten); ab dem zweiten Kind unter 25 sinkt er um 0,25 Punkte je Kind. Einen eigenen <strong>Krankenversicherungsbeitrag</strong> auf das Krankengeld gibt es dagegen nicht — die Mitgliedschaft bleibt während des Bezugs beitragsfrei erhalten. <strong>Lohnsteuer</strong> fällt ebenfalls nicht an; wohl aber wirkt der Progressionsvorbehalt, der den Steuersatz für die übrigen Einkünfte erhöht. Wichtig: Die 70-%-Brutto-Grenze bezieht sich auf das Brutto bis zur Beitragsbemessungsgrenze — höhere Gehaltsteile bleiben für das Krankengeld unberücksichtigt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Sozialabgaben, die vom Krankengeld abgehen',
        kopf: ['Beitragsart', 'Trägt', 'Anteil vom Krankengeld'],
        zeilen: [
          // W183: vorher 4,65 / 0,65 / 0,85 (+0,30) = 6,15 % / 6,45 % — das war nur die Hälfte des Versichertenanteils.
          ['Rentenversicherung (RV)', 'Versicherter (Hälfte des Beitrags)', '9,3 %'],
          ['Arbeitslosenversicherung (ALV)', 'Versicherter (Hälfte des Beitrags)', '1,3 %'],
          ['Pflegeversicherung (PV)', 'Versicherter (Hälfte des Beitrags)', '1,8 % (+0,6 % kinderlos; ab dem 2. Kind unter 25 je −0,25 %)'],
          ['Krankenversicherung (KV)', '— (beitragsfrei)', 'kein eigener Beitrag auf Krankengeld'],
          ['Summe mit Kind / kinderlos', '', '12,4 % / 13,0 %'],
        ],
        fussnote: 'Beiträge auf das Krankengeld tragen Versicherter und Krankenkasse je zur Hälfte, soweit sie auf die Leistung entfallen (§ 170 Abs. 1 Nr. 2 Buchst. a SGB VI, § 347 Nr. 5 SGB III, § 59 SGB XI); den übrigen Teil zahlt die Krankenkasse allein. Den Zuschlag von 0,6 % für Kinderlose über 23 Jahre trägt der Versicherte allein; ab dem zweiten Kind unter 25 sinkt sein Pflegeanteil um 0,25 Punkte je Kind (§ 55 Abs. 3 SGB XI), mit fünf Kindern auf 0,8 % — zusammen dann 11,4 %. Auf das Krankengeld selbst wird kein Krankenversicherungsbeitrag erhoben, die Mitgliedschaft bleibt beitragsfrei bestehen (§ 224 SGB V). Stand 2026.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Progressionsvorbehalt: steuerfrei, aber nicht folgenlos',
        text: 'Krankengeld ist steuerfrei — es unterliegt jedoch dem Progressionsvorbehalt (§ 32b EStG). Das heißt: Das Finanzamt rechnet das Krankengeld dem zu versteuernden Einkommen rechnerisch hinzu, um Ihren persönlichen Steuersatz zu ermitteln, besteuert es aber nicht direkt. Dieser höhere Steuersatz wird anschließend auf Ihre übrigen steuerpflichtigen Einkünfte angewendet — etwa das Gehalt aus den Monaten vor und nach der Erkrankung. Ergebnis: Es kann zu einer Steuer-Nachzahlung kommen, obwohl das Krankengeld selbst steuerfrei war. Wer im Kalenderjahr mehr als 410 € an Lohnersatzleistungen bezieht, ist außerdem zur Abgabe einer Einkommensteuererklärung verpflichtet. Die Krankenkasse meldet die gezahlten Beträge automatisch an das Finanzamt. Legen Sie bei längerem Bezug am besten von Anfang an einen Teil für die mögliche Nachzahlung zurück, damit sie Sie nicht überrascht.',
      },
      {
        typ: 'vergleich',
        titel: 'Gesetzliches Krankengeld und privates Krankentagegeld',
        spalteA: 'Gesetzlich (GKV)',
        spalteB: 'Privat (PKV)',
        zeilen: [
          { kriterium: 'Leistung', a: 'gesetzliches Krankengeld als Pflichtleistung nach § 47 SGB V', b: 'Krankentagegeld je individuellem Tarif — kein gesetzlicher Anspruch' },
          { kriterium: 'Höhe', a: '70 % Brutto, höchstens 90 % Netto, anschließend minus Sozialabgaben', b: 'frei vereinbarter fester Tagessatz, unabhängig vom tatsächlichen Verdienst' },
          { kriterium: 'Beginn', a: 'gesetzlich einheitlich ab dem 43. Tag der Arbeitsunfähigkeit', b: 'frei vereinbarte Karenzzeit, je nach Tarif ab Tag 15, 29 oder 43' },
          { kriterium: 'Dauer', a: 'höchstens 78 Wochen je Krankheit innerhalb von drei Jahren', b: 'tarifabhängig, oft bis zum Eintritt der Berufsunfähigkeit' },
          { kriterium: 'Voraussetzung', a: 'Pflichtmitgliedschaft mit eingeschlossenem Krankengeldanspruch', b: 'separater Abschluss eines Krankentagegeld-Tarifs erforderlich' },
        ],
      },
      {
        typ: 'text',
        titel: 'Sonderfälle: Minijob, Aussteuerung und krankes Kind',
        html: `<p>Nicht jeder hat Anspruch auf Krankengeld. Bei einem <strong>Minijob</strong> ohne eigene Krankenversicherungspflicht entsteht <strong>kein Krankengeldanspruch</strong> — die geringfügige Beschäftigung begründet keine eigene Mitgliedschaft mit Krankengeld. Auch wer <strong>freiwillig versichert</strong> ist, etwa als Selbstständiger, sollte prüfen, ob der gewählte Tarif den gesetzlichen Krankengeldanspruch überhaupt einschließt oder ob nur ein ermäßigter Beitragssatz ohne Krankengeld gewählt wurde. Bei mehreren Teilzeitjobs zählt für die Bemessung das gesamte versicherungspflichtige Entgelt zusammen.</p><p>Endet der Anspruch nach <strong>78 Wochen</strong> (Aussteuerung), prüft die Krankenkasse die weitere Erwerbsfähigkeit; dann kommen Erwerbsminderungsrente, Arbeitslosengeld oder Grundsicherungsgeld in Betracht — den Übergang sollte man rechtzeitig vor Ablauf der Frist vorbereiten, am besten mit Unterstützung der Krankenkasse oder eines Sozialverbands. Ein eigener Fall ist das <strong>Kinderkrankengeld</strong> nach § 45 SGB V: Es wird gezahlt, wenn ein gesetzlich versichertes <strong>krankes Kind</strong> unter zwölf Jahren betreut werden muss, hat eine andere Höhe (rund 90 % des ausgefallenen Nettoarbeitsentgelts) und ist pro Kind und Jahr auf eine bestimmte Anzahl Tage begrenzt. Es ist klar vom regulären Krankengeld bei eigener Arbeitsunfähigkeit zu unterscheiden, das dieser Rechner abbildet.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was bei längerer Arbeitsunfähigkeit zu tun ist',
        punkte: [
          'Die Arbeitsunfähigkeit lückenlos ärztlich bescheinigen lassen — die elektronische AU (eAU) geht automatisch an die Krankenkasse.',
          'Auf den nahtlosen Übergang zum Krankengeld ab Tag 43 achten; Lücken in der Krankschreibung können den Anspruch gefährden.',
          'Die Höhe des Krankengeldes vorab prüfen und die Nettolücke zum gewohnten Gehalt einplanen.',
          'Mehr als 410 € Lohnersatz im Jahr? Dann ist eine Steuererklärung Pflicht — Rücklage für eine mögliche Nachzahlung bilden.',
          'Bei absehbar langer Erkrankung frühzeitig Reha-Maßnahmen oder eine Erwerbsminderungsrente prüfen, bevor die 78 Wochen ablaufen.',
          'Den Krankengeldanspruch nicht durch eine verspätete Folgebescheinigung gefährden: Die nächste Krankschreibung sollte spätestens am nächsten Werktag nach dem zuletzt bescheinigten Tag erfolgen.',
          'Privat Versicherte: die Höhe und Karenzzeit des Krankentagegeld-Tarifs direkt beim Versicherer erfragen.',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Krankengeld 2026 auf einen Blick',
        werte: [
          { label: 'Höchst-Bemessung (BBG KV)', wert: '5.812,50 €/Mon', hinweis: '69.750 €/Jahr — deckelt das Brutto (2026)' },
          { label: 'Lohnfortzahlung Arbeitgeber', wert: '42 Tage', hinweis: '6 Wochen, 100 % des Gehalts' },
          { label: 'Krankengeld-Höchstdauer', wert: '78 Wochen', hinweis: '546 Tage je Krankheit in 3 Jahren' },
          // W183: vorher 6,15 % / 6,45 % und Nettolücke ~10–30 %.
          { label: 'Abzug vom Krankengeld', wert: '12,4 % / 13,0 %', hinweis: 'RV, ALV und PV mit Kind / kinderlos' },
          { label: 'Typische Nettolücke', wert: '~20–30 %', hinweis: '90 % des Nettos minus Abzüge; über der BBG mehr' },
          { label: 'Steuererklärungs-Pflicht ab', wert: '410 €/Jahr', hinweis: 'Lohnersatz mit Progressionsvorbehalt' },
        ],
      },
      {
        typ: 'text',
        titel: 'Die Nettolücke früh erkennen und vorsorgen',
        html: `<p>Das gesetzliche Krankengeld federt einen längeren Verdienstausfall ab, ersetzt aber nicht das volle Nettogehalt — typischerweise bleibt eine <strong>Lücke von rund 20 bis 30 Prozent</strong>, die mit steigendem Einkommen größer wird, weil das Brutto über der Beitragsbemessungsgrenze nicht mehr zählt. Wer laufende Fixkosten wie Miete oder Kreditraten hat, sollte diese Lücke kennen, bevor der Krankheitsfall eintritt. Eine private <strong>Krankentagegeld-Versicherung</strong> kann die Differenz schließen; für gesetzlich Versicherte mit höherem Einkommen oder für Selbstständige ist sie oft sinnvoll. Sinnvoll ist auch ein finanzieller Puffer von zwei bis drei Monatsausgaben, der den Übergang von der Lohnfortzahlung zum niedrigeren Krankengeld überbrückt.</p><p>Berechnen Sie zunächst Ihr genaues Nettogehalt als Ausgangsbasis mit dem <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a> — dieser Nettowert ist die Grundlage der entscheidenden 90-%-Grenze und bestimmt damit die Höhe Ihres Krankengeldes. Wenn es um Pflegebedürftigkeit statt um eigene Arbeitsunfähigkeit geht, hilft der <a href="/finanzen/pflegegeld-rechner">Pflegegeld-Rechner</a> weiter. Dieser Rechner liefert eine unverbindliche Orientierung und ersetzt keine Sozial- oder Steuerberatung; die verbindliche Höhe Ihres Krankengeldes setzt allein Ihre Krankenkasse fest.</p>`,
      },
    ],
    faq: [
      {
        frage: 'Wie hoch ist das Krankengeld?',
        // W183: vorher 6,15 % / 6,45 %, 1.985 €, 365 €.
        antwort: 'Das Krankengeld beträgt 70 % Ihres Bruttogehalts, maximal aber 90 % des Nettogehalts. Nach Abzug der Beiträge zur Renten-, Arbeitslosen- und Pflegeversicherung (12,4 % mit Kind bzw. 13,0 % kinderlos) bleibt das Netto-Krankengeld. Bei 3.500 € Brutto und 2.350 € Netto ergibt das ungefähr 1.853 €/Monat — also etwa 497 € weniger als das normale Nettogehalt.',
      },
      {
        frage: 'Ab wann bekomme ich Krankengeld?',
        antwort: 'In den ersten 6 Wochen (42 Tage) der Erkrankung erhalten Sie volle Lohnfortzahlung vom Arbeitgeber. Ab Tag 43 zahlt die Krankenkasse Krankengeld. Voraussetzung ist, dass Sie in der gesetzlichen Krankenversicherung pflichtversichert sind und eine ärztliche Arbeitsunfähigkeitsbescheinigung vorliegt.',
      },
      {
        frage: 'Wie lange wird Krankengeld gezahlt?',
        antwort: 'Maximal 78 Wochen (546 Tage) innerhalb von 3 Jahren für dieselbe Krankheit. Die 6 Wochen Lohnfortzahlung werden dabei angerechnet, sodass netto etwa 72 Wochen reines Krankengeld bleiben. Bei einer neuen Erkrankung beginnt der Anspruch erneut.',
      },
      {
        frage: 'Muss ich Krankengeld versteuern?',
        antwort: 'Krankengeld ist steuerfrei, unterliegt aber dem Progressionsvorbehalt. Das bedeutet: Es erhöht Ihren persönlichen Steuersatz, der dann auf Ihre übrigen Einkünfte angewendet wird. Es kann deshalb zu einer Steuer-Nachzahlung kommen. Wer länger Krankengeld bezieht, sollte einen Teil davon zurücklegen.',
      },
      {
        frage: 'Was kommt nach 78 Wochen Krankengeld?',
        antwort: 'Nach Ablauf der 78 Wochen endet der Krankengeldanspruch (Aussteuerung). Je nach Situation kommen dann in Frage: Arbeitslosengeld (wenn Sie wieder arbeitsfähig sind), Erwerbsminderungsrente (wenn nicht) oder Grundsicherungsgeld (als Grundsicherung). Ein Antrag auf Reha-Maßnahmen ist oft der erste Schritt.',
      },
    ],
    quellen: [
      { titel: '§ 44 SGB V — Anspruch auf Krankengeld', url: 'https://www.gesetze-im-internet.de/sgb_5/__44.html', hinweis: 'Krankengeld bei Arbeitsunfähigkeit für gesetzlich Versicherte mit Krankengeldanspruch.' },
      { titel: '§ 47 SGB V — Höhe und Berechnung des Krankengeldes', url: 'https://www.gesetze-im-internet.de/sgb_5/__47.html', hinweis: '70 % des Regelentgelts, höchstens 90 % des Nettoarbeitsentgelts; kalendertägliche Berechnung.' },
      { titel: '§ 48 SGB V — Höchstdauer (78 Wochen)', url: 'https://www.gesetze-im-internet.de/sgb_5/__48.html', hinweis: 'maximal 78 Wochen je Krankheit innerhalb von 3 Jahren; Lohnfortzahlung wird angerechnet.' },
      { titel: 'Bundesregierung — Rechengrößen der Sozialversicherung 2026', url: 'https://www.bundesregierung.de/breg-de/aktuelles/beitragsgemessungsgrenzen-2386514', hinweis: 'Beitragsbemessungsgrenze KV 2026 = 5.812,50 €/Monat (69.750 €/Jahr).' },
      // W183: Rechtsgrundlagen der Abzüge vom Krankengeld ergänzt.
      { titel: '§ 170 SGB VI — Beitragstragung bei Krankengeld', url: 'https://www.gesetze-im-internet.de/sgb_6/__170.html', hinweis: 'Rentenbeiträge je zur Hälfte von Versichertem und Krankenkasse, soweit sie auf die Leistung entfallen (9,3 %).' },
      { titel: '§ 347 SGB III — Beitragstragung bei Leistungsbezug', url: 'https://www.gesetze-im-internet.de/sgb_3/__347.html', hinweis: 'Arbeitslosenversicherung bei Krankengeld je zur Hälfte (1,3 %).' },
      { titel: '§ 59 SGB XI — Beitragstragung Pflegeversicherung', url: 'https://www.gesetze-im-internet.de/sgb_11/__59.html', hinweis: 'Pflegebeitrag je zur Hälfte (1,8 %), Zuschlag für Kinderlose (0,6 %) trägt der Versicherte allein; Abschläge nach § 55 Abs. 3 SGB XI.' },
    ],
    affiliate: [
      { programId: 'burdaZahn', context: 'krankengeld' },
      { programId: 'cosmosdirekt', context: 'berufsunfaehigkeit' },
    ],
  },
  {
    slug: 'gmbh-geschaeftsfuehrer-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'GmbH-Geschäftsführer-Rechner',
    beschreibung: 'Netto-Gehalt des GmbH-Geschäftsführers berechnen: Mit Sozialversicherungsfreiheit, Firmenwagen, PKV und Einkommensteuer.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'GmbH-GF-Rechner — Gehalt netto nach Steuer',
    metaDescription: 'GmbH-Geschäftsführer-Gehalt berechnen ✓ Beherrschend SV-frei ✓ Firmenwagen ✓ PKV ✓ Einkommensteuer 2026 ✓ Mit KI-Erklärung.',
    keywords: ['gmbh geschäftsführer rechner', 'ggf gehalt netto', 'gesellschafter geschäftsführer', 'geschäftsführer brutto netto', 'gmbh gf sv frei', 'firmenwagen 1 prozent regelung', 'gmbh gehalt 2026'],
    icon: '🏢',
    beispiel: 'Beherrschender GGF mit 6.000 € brutto/Monat, PKV-versichert (650 €), SV-frei ≈ 4.067 € netto/Monat nach ESt + PKV. Freiwillig gesetzlich versichert (voller Beitrag, ohne Krankengeld) ≈ 3.712 €. Mit Firmenwagen (Listenpreis 45.000 €, 20 km): +720 € geldwerter Vorteil/Monat.',
    // W19-Goldstandard: gmbh-geschaeftsfuehrer-rechner auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Leitformat „Gestaltungs-Checkliste" — 3 checkliste dominant (beherrschend? · GKV/PKV ·
    // Vergütung gestalten), grenzt sich von afa (vergleich) und gewerbe-/kapitalertragsteuer
    // (beispielrechnung) ab. Anker gegen Component GmbhGfRechner.tsx reproduziert (Resolver-Check
    // 25.06.2026): 6.000 €/M, beherrschend (SV-frei), PKV 650 € → zvE 63.770 €, ESt 15.712 €,
    // Netto ~4.040 €/Monat (Soli 0, da ESt < 20.350 €); Firmenwagen 45.000 €/20 km → 720 €/Monat
    // gwV (Config-beispiel von 540 €/4.200 € auf 720 €/4.040 € korrigiert). § 32a EStG 2026:
    // GFB 12.348 €, 42 % ab 69.878 €. erklaerung bleibt Fallback.
    // W178: Vorsorge ohne 7.000-€-Deckel (Basis-KV/PV voll, § 10 Abs. 1 Nr. 3 EStG) → PKV 650 €:
    // zvE 62.970 €, ESt 15.394 €, Netto 4.067 €. Beherrschend + GKV jetzt mit vollem freiwilligem
    // Beitrag (14,0 % + 2,9 % + PV 4,2 % bis BBG = 1.226 €/Monat) → 3.712 € (vorher 4.451 € ohne KV/PV).
    // Nicht beherrschend, GKV 2,9 %: 3.647 €.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was beim GGF-Gehalt anders ist',
        html: `<p>Das Gehalt eines <strong>GmbH-Geschäftsführers</strong> folgt im Kern denselben Steuerregeln wie ein Angestelltengehalt — mit einer entscheidenden Ausnahme: Je nach Beteiligung an der GmbH kann der Geschäftsführer <strong>sozialversicherungsfrei</strong> sein. Das verändert die Netto-Berechnung grundlegend und macht den GGF-Fall komplexer als einen normalen Lohn.</p><p>Ein <strong>Gesellschafter-Geschäftsführer</strong> (GGF) ist gleichzeitig Eigentümer (ganz oder teilweise) und angestellter Leiter seiner GmbH. Aus dieser Doppelrolle ergeben sich Besonderheiten: bei der Sozialversicherung, bei der Wahl der Krankenversicherung, beim Firmenwagen und bei der Frage, ob Einkommen besser als Gehalt oder als Gewinnausschüttung fließt.</p><p>Dieser Rechner bildet den Gehaltsteil ab und zeigt, was vom vereinbarten Brutto netto übrig bleibt. Für den klassischen Arbeitnehmer-Fall ohne GmbH-Beteiligung nutzen Sie den <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Bin ich beherrschend? Den SV-Status klären',
        punkte: [
          // W187: vorher „Mehr als 50 %“ / „Sperrminorität (Beschlüsse blockierbar)“; BSG 14.03.2018, B 12 KR 13/17 R
          'Mindestens 50 % der Geschäftsanteile? → in der Regel beherrschend und sozialversicherungsfrei',
          'Umfassende Sperrminorität laut Gesellschaftsvertrag (alle Gesellschafterbeschlüsse blockierbar, nicht nur einzelne Themen)? → ebenfalls beherrschend',
          'Weniger als 50 % ohne umfassende Sperrminorität? → sozialversicherungspflichtig wie ein Angestellter',
          'Im Zweifel: Statusfeststellungsverfahren bei der Clearingstelle der DRV Bund beantragen',
          'Der SV-Status entscheidet über Renten-, Arbeitslosen-, Kranken- und Pflegeversicherungspflicht',
          'Bei jeder Änderung der Beteiligung den Status neu prüfen lassen',
        ],
      },
      {
        typ: 'text',
        titel: 'SV-Freiheit: Chance und Risiko zugleich',
        // W187: vorher „wer mehr als 50 % der Geschäftsanteile hält oder durch eine Sperrminorität alle Beschlüsse blockieren kann“
        html: `<p>Als <strong>beherrschender GGF</strong> gilt, wer mindestens 50 % der Geschäftsanteile hält oder über eine umfassende Sperrminorität verfügt, also laut Gesellschaftsvertrag alle Gesellschafterbeschlüsse blockieren kann (BSG, Urteil vom 14.03.2018, B 12 KR 13/17 R); eine nur auf einzelne Themen begrenzte Sperrminorität reicht nicht. Ein solcher Geschäftsführer ist kein abhängig Beschäftigter im Sinne des § 7 SGB IV und damit <strong>sozialversicherungsfrei</strong>: keine Pflichtbeiträge zur Renten-, Arbeitslosen-, Kranken- und Pflegeversicherung.</p><p>Die <strong>Chance</strong>: Renten- und Arbeitslosenversicherung entfallen — beim Angestellten zusammen 10,6 % des Bruttos bis zur Beitragsbemessungsgrenze. Kranken- und Pflegeversicherung muss der GGF dagegen weiter bezahlen, und zwar ohne Arbeitgeberanteil: freiwillig gesetzlich den vollen Beitrag, privat den PKV-Tarif. Wie viel mehr Netto bleibt, entscheidet deshalb vor allem die Krankenversicherung. Bei 6.000 € brutto sind es mit einer PKV für 650 € rund 4.070 € netto, freiwillig gesetzlich versichert rund 3.710 € — ein nicht beherrschender GGF kommt wie ein Angestellter auf rund 3.650 €.</p><p>Die <strong>Kehrseite</strong>: Es entstehen keine Ansprüche auf gesetzliche Rente oder Arbeitslosengeld. Der GGF muss Kranken- und Altersvorsorge selbst organisieren — typischerweise über eine PKV und private oder betriebliche Vorsorge. Wie groß die Versorgungslücke ohne gesetzliche Rente ist, zeigt der <a href="/finanzen/rentenrechner">Rentenrechner</a>.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'SV-Freiheit bedeutet Eigenverantwortung',
        text: 'Die Sozialversicherungsfreiheit des beherrschenden GGF ist Chance und Risiko zugleich. Chance: Renten- und Arbeitslosenversicherungsbeiträge entfallen; mit einer günstigen PKV steigt das Netto spürbar, freiwillig gesetzlich versichert dagegen kaum, weil der volle KV- und PV-Beitrag selbst zu zahlen ist. Risiko: Es entstehen keine Ansprüche auf gesetzliche Rente, Arbeitslosengeld oder Krankengeld. Wer die ersparten Beiträge nicht konsequent in private oder betriebliche Vorsorge umleitet, steht im Alter ohne Absicherung da. Verbindlich ist der SV-Status erst nach einem Statusfeststellungsverfahren bei der Clearingstelle der Deutschen Rentenversicherung.',
      },
      {
        typ: 'text',
        titel: 'Altersvorsorge: die Lücke selbst schließen',
        html: `<p>Weil der beherrschende GGF nicht in die gesetzliche Rentenversicherung einzahlt, muss er seine Altersvorsorge selbst aufbauen — sonst droht im Ruhestand eine erhebliche Lücke. Drei Wege haben sich bewährt.</p><p>Die <strong>Pensionszusage</strong> der GmbH an den Geschäftsführer ist klassisch: Die GmbH bildet Rückstellungen, die den Gewinn mindern, und zahlt später eine Betriebsrente. Sie ist steuerlich attraktiv, aber komplex und bilanziell anspruchsvoll. Einfacher sind eine <strong>Direktversicherung</strong> oder andere Formen der <strong>betrieblichen Altersvorsorge</strong>, ebenso die <strong>Rürup-Rente</strong> mit voll absetzbaren Beiträgen — gerade weil der GGF keine Riester-Förderung erhält.</p><p>Daneben steht der freie <strong>Kapitalaufbau</strong>, etwa über einen breit gestreuten Wertpapier-Sparplan. Wichtig ist allein die Konsequenz: Die durch die SV-Freiheit ersparten Beiträge gehören in die Vorsorge, nicht in den Konsum.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Einkommensteuer-Tarif 2026 (§ 32a EStG)',
        kopf: ['zu versteuerndes Einkommen', 'Grenzsteuersatz', 'Zone'],
        zeilen: [
          ['bis 12.348 €', '0 %', 'Grundfreibetrag'],
          ['12.348–17.799 €', '14 → 24 %', 'Progressionszone 1'],
          ['17.799–69.878 €', '24 → 42 %', 'Progressionszone 2'],
          ['69.878–277.826 €', '42 %', 'Spitzensteuersatz'],
          ['ab 277.826 €', '45 %', 'Reichensteuer'],
        ],
        fussnote: '§ 32a EStG 2026. Hinzu kommen der Solidaritätszuschlag (5,5 % ab einer Einkommensteuer von 20.350 € im Grundtarif) und ggf. 8–9 % Kirchensteuer auf die Einkommensteuer. Ein GGF mit hohem Gehalt erreicht schnell den Spitzensteuersatz.',
      },
      {
        typ: 'beispielrechnung',
        titel: '6.000 € GGF-Gehalt: Netto-Berechnung',
        schritte: [
          { label: 'Jahresbrutto', formel: '6.000 € × 12', ergebnis: '72.000 €' },
          { label: 'PKV-Beitrag', formel: '650 € × 12', ergebnis: '7.800 €' },
          { label: 'zu versteuern (− WK − PKV als Vorsorge)', formel: '72.000 − 1.230 − 7.800', ergebnis: '62.970 €' },
          { label: 'Einkommensteuer (Grundtarif)', formel: '§ 32a EStG 2026', ergebnis: '15.394 €' },
          { label: 'Netto pro Monat', formel: '(72.000 − 15.394 − 7.800) ÷ 12', ergebnis: '≈ 4.067 €' },
        ],
        fazit: 'Als beherrschender, SV-freier GGF bleiben von 6.000 € brutto rund 4.067 € netto pro Monat — bei einer Abgabenquote von rund 32 % (Einkommensteuer + PKV; kein Soli, da die Steuer unter der Freigrenze liegt). Freiwillig gesetzlich versichert wären es rund 3.712 €, weil Kranken- und Pflegeversicherung dann mit vollem Beitrag bis zur Beitragsbemessungsgrenze anfallen (rund 1.226 € im Monat). Ein sozialversicherungspflichtiger Angestellter mit gleichem Brutto käme durch RV/AV/KV/PV auf eine höhere Abgabenquote, hätte dafür aber gesetzliche Renten- und Arbeitslosenansprüche. Mit aktiviertem Firmenwagen (45.000 €, 20 km) käme der geldwerte Vorteil von 720 €/Monat hinzu — er erhöht das zu versteuernde Einkommen und senkt das Netto entsprechend.',
      },
      {
        typ: 'text',
        titel: 'Beherrschend vs. nicht-beherrschend im Netto',
        html: `<p>Der SV-Status macht im Netto einen großen Unterschied. Bei <strong>6.000 € brutto</strong> zahlt ein <strong>nicht-beherrschender</strong> GGF wie ein normaler Angestellter den vollen Arbeitnehmer-Anteil zur Sozialversicherung — Renten-, Arbeitslosen-, Kranken- und Pflegeversicherung zusammen rund 20 % bis zu den Beitragsbemessungsgrenzen.</p><p>Der <strong>beherrschende</strong> GGF spart die Renten- und Arbeitslosenversicherung. Kranken- und Pflegeversicherung zahlt er selbst — in der GKV als freiwilliges Mitglied sogar den vollen Beitrag statt nur des Arbeitnehmeranteils. Spürbar mehr Netto bleibt daher vor allem mit einer günstigen PKV. Der Haken ist nicht sichtbar, aber real: Während der Angestellte mit jedem Beitragsmonat Rentenpunkte und einen Anspruch auf Arbeitslosengeld sammelt, baut der SV-freie GGF <strong>keinerlei gesetzliche Ansprüche</strong> auf.</p><p>Ein fairer Vergleich rechnet die ersparten Beiträge deshalb nicht als reinen Gewinn, sondern als <strong>Eigenvorsorge-Budget</strong>: Wer die ersparten Renten- und Arbeitslosenbeiträge von rund 10,6 % konsequent in eine private oder betriebliche Altersvorsorge steckt, steht am Ende besser da — wer sie verkonsumiert, riskiert eine Versorgungslücke.</p>`,
      },
      {
        typ: 'text',
        titel: 'Netto-Berechnung: Steuer statt Sozialabgaben',
        html: `<p>Die Netto-Berechnung des SV-freien GGF ist im Grunde eine reine <strong>Einkommensteuer-Rechnung</strong>. Auf das zu versteuernde Einkommen — Bruttogehalt plus geldwerte Vorteile, abzüglich Werbungskostenpauschale und abziehbarer Vorsorgeaufwendungen — wird die Einkommensteuer nach dem Grundtarif (§ 32a EStG) berechnet.</p><p>Hinzu kommt der <strong>Solidaritätszuschlag</strong> von 5,5 %, der erst ab einer Einkommensteuer von 20.350 € (Grundtarif) greift — bei höheren GGF-Gehältern also regelmäßig. Kirchenmitglieder zahlen zusätzlich 8 % (Bayern, Baden-Württemberg) bzw. 9 % Kirchensteuer auf die Einkommensteuer.</p><p>Anders als beim Angestellten fehlen die Pflichtbeiträge — dafür trägt der beherrschende GGF seine Kranken- und Pflegeversicherung in voller Höhe selbst, als <strong>PKV-Beitrag</strong> oder als freiwilligen GKV-Beitrag. Der Teil für die Basisabsicherung ist als Sonderausgabe abziehbar (§ 10 Abs. 1 Nr. 3 EStG) und senkt so die Steuerlast; der Rechner setzt den Beitrag vereinfacht voll an.</p>`,
      },
      {
        typ: 'text',
        titel: 'Firmenwagen: die 1-%-Regel',
        // W187: vorher „0,25 % (bis 70.000 € Listenpreis)“; § 52 Abs. 12 Satz 6 EStG: 100.000 € für Anschaffung nach dem 30.06.2025
        html: `<p>Ein beliebter Vergütungsbaustein für Geschäftsführer ist der <strong>Firmenwagen</strong>. Wird er auch privat genutzt, entsteht ein <strong>geldwerter Vorteil</strong>, der wie zusätzliches Gehalt versteuert wird. Die pauschale <strong>1-%-Regel</strong> (§ 8 Abs. 2 EStG) rechnet einfach: 1 % des Bruttolistenpreises pro Monat für die Privatnutzung, plus 0,03 % je Entfernungskilometer für die Fahrten zur Arbeit.</p><p>Beispiel: Bei 45.000 € Listenpreis und 20 km Entfernung sind das 450 € + 270 € = <strong>720 € pro Monat</strong>, die zusätzlich versteuert werden. Wer den Wagen wenig privat nutzt, fährt mit einem <strong>Fahrtenbuch</strong> oft günstiger — dann zählen nur die tatsächlichen Privatfahrten.</p><p>Für <strong>Elektro-Dienstwagen</strong> gilt ein Privileg: Die Bemessung sinkt auf 0,25 % (bis 100.000 € Bruttolistenpreis bei Anschaffung ab 01.07.2025, bei Anschaffung 2024 bis 30.06.2025 bis 70.000 €; § 6 Abs. 1 Nr. 4 Satz 2 Nr. 3 i. V. m. § 52 Abs. 12 EStG) bzw. 0,5 %. Die Anschaffung selbst schreibt die GmbH über die <a href="/finanzen/afa-rechner">AfA</a> ab.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Firmenwagen: geldwerter Vorteil nach Listenpreis',
        kopf: ['Listenpreis', 'gwV pro Monat', 'gwV pro Jahr'],
        zeilen: [
          ['30.000 €', '480 €', '5.760 €'],
          ['45.000 €', '720 €', '8.640 €'],
          ['60.000 €', '960 €', '11.520 €'],
          ['80.000 €', '1.280 €', '15.360 €'],
        ],
        fussnote: '1 % des Listenpreises + 0,03 % × 20 km × Listenpreis pro Monat (Entfernung Wohnung–Arbeit = 20 km). Bei anderer Entfernung ändert sich der km-Anteil. Der geldwerte Vorteil wird zusätzlich zum Gehalt versteuert; E-Dienstwagen werden nur mit 0,25 % bzw. 0,5 % angesetzt.',
      },
      {
        typ: 'vergleich',
        titel: 'GKV vs. PKV für den Geschäftsführer',
        spalteA: 'GKV (gesetzlich)',
        spalteB: 'PKV (privat)',
        zeilen: [
          { kriterium: 'Beitrag', a: 'einkommensabhängig (% vom Einkommen)', b: 'risiko-/altersabhängig (fester Beitrag)' },
          { kriterium: 'Familie', a: 'Kinder/Partner beitragsfrei mitversichert', b: 'jede Person kostet extra' },
          { kriterium: 'Leistungen', a: 'gesetzlicher Standard', b: 'oft umfangreicher, frei wählbar' },
          { kriterium: 'Im Alter', a: 'Beitrag sinkt mit der Rente', b: 'Beitrag steigt tendenziell' },
          { kriterium: 'Rückkehr', a: 'jederzeit möglich', b: 'kaum noch möglich' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'GKV oder PKV? Entscheidungshilfe',
        punkte: [
          'Beherrschender GGF ist SV-frei → freie Wahl zwischen freiwilliger GKV und PKV',
          'PKV: oft bessere Leistungen, Beitragsrückerstattung, im Alter steuerlich absetzbar',
          'PKV-Nachteil: Beiträge steigen mit dem Alter, Rückkehr in die GKV kaum möglich',
          'Familie mit Kindern? GKV-Familienversicherung ist beitragsfrei — PKV kostet je Person extra',
          'Nicht-beherrschender GGF: Wechsel in die PKV erst über der Versicherungspflichtgrenze (77.400 €/Jahr)',
          'PKV-Beitrag realistisch ansetzen (400–1.000 €/Monat) und langfristig kalkulieren',
        ],
      },
      {
        typ: 'text',
        titel: 'Gehalt, Tantieme oder Gewinnausschüttung?',
        html: `<p>Ein GGF kann sein Einkommen aus der GmbH auf mehreren Wegen ziehen. Als <strong>Gehalt</strong> mindert es den Gewinn der GmbH und ist voll einkommensteuerpflichtig. Als <strong>Gewinnausschüttung</strong> unterliegt es der Abgeltungsteuer (25 % plus Soli) oder auf Antrag dem Teileinkünfteverfahren — dafür wurde der Gewinn vorher schon mit Körperschaft- und Gewerbesteuer belastet.</p><p>Welche Mischung optimal ist, hängt vom persönlichen Steuersatz, der Ertragslage der GmbH und der SV-Frage ab. Eine pauschale Antwort gibt es nicht — die Gestaltung gehört in die Hand eines Steuerberaters.</p><p>Wichtig ist die <strong>Angemessenheit</strong>: Überhöhte Bezüge wertet das Finanzamt als verdeckte Gewinnausschüttung und besteuert sie doppelt. Die Höhe der GmbH-Steuerlast — und damit der Spielraum für Ausschüttungen — hängt auch von der <a href="/finanzen/gewerbesteuer-rechner">Gewerbesteuer</a> ab.</p>`,
      },
      {
        typ: 'text',
        titel: 'Angemessenheit: wie hoch darf das Gehalt sein?',
        html: `<p>Beim Gesellschafter-Geschäftsführer prüft das Finanzamt die <strong>Angemessenheit</strong> der Vergütung besonders genau. Ein Gehalt, das ein fremder Dritter in vergleichbarer Position nicht erhalten hätte, wird als <strong>verdeckte Gewinnausschüttung</strong> (vGA) gewertet und doppelt besteuert — bei der GmbH als zugerechneter Gewinn, beim GGF als Kapitaleinkunft.</p><p>Als Orientierung dienen <strong>BBE-Gehaltsstrukturanalysen</strong>: Kleine GmbHs zahlen meist 80.000 bis 150.000 € Jahresgehalt, mittelständische 150.000 bis 300.000 €. Maßgeblich sind Umsatz, Mitarbeiterzahl und Ertragslage — und das Verhältnis von Fixum zu Tantieme: Die Tantieme sollte rund ein Viertel der Gesamtvergütung nicht dauerhaft überschreiten.</p><p>Drei Punkte sichern die Anerkennung ab: ein <strong>schriftlicher</strong> Anstellungsvertrag, eine <strong>klar und im Voraus vereinbarte</strong> Tantiemeregelung und die tatsächliche Durchführung wie vereinbart. Wer hier sauber arbeitet, vermeidet Streit mit dem Finanzamt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vergütung optimal gestalten',
        punkte: [
          'Gehalt schriftlich im Anstellungsvertrag fixieren — sonst droht eine verdeckte Gewinnausschüttung',
          'Angemessenheit beachten: Das Gehalt muss zu Umsatz, Größe und Ertrag der GmbH passen',
          'Fixum und Tantieme klar trennen und die Tantieme an messbare Ziele koppeln',
          'Firmenwagen, bAV und Sachbezüge als steuergünstige Vergütungsbausteine prüfen',
          'Gehalt vs. Gewinnausschüttung gegenrechnen — die optimale Mischung hängt vom Steuersatz ab',
          'Wegen der SV-Freiheit private oder betriebliche Altersvorsorge früh aufbauen',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte GGF-Vergütung 2026',
        werte: [
          { label: 'Grundfreibetrag 2026', wert: '12.348 €', hinweis: '§ 32a EStG, steuerfrei' },
          { label: 'Spitzensteuersatz 42 %', wert: 'ab 69.878 €', hinweis: 'zu versteuerndes Einkommen' },
          { label: 'Firmenwagen 1-%-Regel', wert: '1 % + 0,03 %/km', hinweis: 'vom Bruttolistenpreis, monatlich' },
          { label: 'SV-Ersparnis beherrschend', wert: '10,6 %', hinweis: 'RV + ALV (AN-Anteil) entfallen, KV/PV zahlt er selbst; keine Ansprüche' },
          { label: 'PKV-Wechsel (JAEG)', wert: '77.400 €', hinweis: '6.450 €/Monat, nur nicht-beherrschende GGF' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Vereinfachte Schätzung — keine Steuer- oder Rechtsberatung',
        text: 'Diese Berechnung ist eine vereinfachte Schätzung nach § 32a EStG 2026. Der PKV-Beitrag und die Vorsorgepauschale sind Näherungen; die Pflegepflichtversicherung und individuelle Sonderausgaben sind nur vereinfacht berücksichtigt. In Sachsen zahlt der sozialversicherungspflichtige Geschäftsführer 0,5 Prozentpunkte mehr zur Pflegeversicherung (§ 58 Abs. 3 SGB XI), der beherrschende trägt den Beitrag ohnehin allein. Der sozialversicherungsrechtliche Status ist verbindlich nur über das Statusfeststellungsverfahren der Clearingstelle (DRV Bund) zu klären, steuerliche Gestaltungen nur mit Steuerberater. Dies ist keine Steuer- oder Rechtsberatung.',
      },
    ],
    faq: [
      {
        frage: 'Wann ist ein GmbH-Geschäftsführer sozialversicherungsfrei?',
        // W187: vorher „mehr als 50 % … oder durch eine Sperrminorität Beschlüsse blockieren können“
        antwort: 'Sozialversicherungsfrei sind beherrschende Gesellschafter-Geschäftsführer — also solche, die mindestens 50 % der Geschäftsanteile halten oder über eine umfassende Sperrminorität alle Gesellschafterbeschlüsse blockieren können (BSG, 14.03.2018, B 12 KR 13/17 R); eine auf einzelne Themen begrenzte Sperrminorität genügt nicht. In diesem Fall entfallen die Pflichtbeiträge zur gesetzlichen Renten-, Arbeitslosen-, Kranken- und Pflegeversicherung vollständig. Kranken- und pflegeversichert sein muss er trotzdem — freiwillig gesetzlich mit vollem Beitrag oder privat. Die Feststellung erfolgt durch die Clearingstelle der Deutschen Rentenversicherung Bund.',
      },
      {
        frage: 'Wie funktioniert die 1-%-Regelung beim Firmenwagen?',
        antwort: 'Bei der 1-%-Regelung werden monatlich 1 % des Bruttolistenpreises des Fahrzeugs als geldwerter Vorteil versteuert. Für Fahrten zwischen Wohnung und Arbeitsstätte kommen zusätzlich 0,03 % × Entfernung × Listenpreis hinzu. Beispiel: 45.000 € Listenpreis + 20 km = 720 €/Monat geldwerter Vorteil. Alternative: Fahrtenbuch, das nur die tatsächlichen privaten Fahrten versteuert.',
      },
      {
        frage: 'Lohnt sich die PKV für Geschäftsführer?',
        antwort: 'Für beherrschende GGF ist die PKV oft attraktiv: Sie sind nicht versicherungspflichtig und müssten in der GKV den vollen Beitrag ohne Arbeitgeberanteil tragen. Vorteile: bessere Leistungen, Beitragsrückerstattung, im Alter abziehbare Beiträge. Nachteile: Beiträge steigen im Alter, Rückkehr in GKV ist kaum möglich. Für nicht-beherrschende GGF gilt die Versicherungspflichtgrenze (2026: 77.400 €/Jahr bzw. 6.450 €/Monat) — erst darüber ist der Wechsel in die PKV möglich.',
      },
      {
        frage: 'Was ist eine verdeckte Gewinnausschüttung (vGA)?',
        antwort: 'Eine vGA liegt vor, wenn die GmbH ihrem Gesellschafter Vorteile gewährt, die ein fremder Dritter nicht erhalten hätte — z. B. überhöhtes Gehalt, günstige Darlehen oder privat genutzte Firmenausstattung ohne korrekte Versteuerung. Die Folge: Der Vorteil wird bei der GmbH als Gewinn zugerechnet (Körperschaftsteuer + GewSt) und beim Gesellschafter als Kapitaleinkunft besteuert — effektiv doppelt.',
      },
      {
        frage: 'Wie hoch sollte mein GF-Gehalt sein?',
        antwort: 'Das angemessene Gehalt orientiert sich an Umsatz, Mitarbeiterzahl und Ertragslage der GmbH sowie Branchendaten. BBE-Gehaltsstrukturanalysen dienen als Orientierung: Kleine GmbHs zahlen meist 80.000–150.000 € Jahresgehalt, mittelständische 150.000–300.000 €. Wichtig ist die Schriftform im Anstellungsvertrag und eine klare Trennung zwischen Fixum und Tantieme.',
      },
    ],
    quellen: [
      { titel: '§ 32a EStG: Einkommensteuertarif 2026', url: 'https://www.gesetze-im-internet.de/estg/__32a.html' },
      { titel: '§ 8 EStG: Geldwerter Vorteil Firmenwagen (1-%-Regel)', url: 'https://www.gesetze-im-internet.de/estg/__8.html' },
      { titel: '§ 243 SGB V: Ermäßigter Beitragssatz', url: 'https://www.gesetze-im-internet.de/sgb_5/__243.html', hinweis: '14,0 % für Mitglieder ohne Anspruch auf Krankengeld, etwa freiwillig versicherte beherrschende GGF ohne Wahlerklärung (§ 44 Abs. 2 SGB V).' },
      { titel: '§ 7 SGB IV: Beschäftigung & sozialversicherungsrechtlicher Status', url: 'https://www.gesetze-im-internet.de/sgb_4/__7.html', hinweis: 'Beherrschende Gesellschafter-Geschäftsführer (mindestens 50 % oder umfassende Sperrminorität, BSG 14.03.2018, B 12 KR 13/17 R) sind sozialversicherungsfrei; verbindlich nur per Statusfeststellungsverfahren der DRV-Clearingstelle.' },
    ],
  },
  {
    slug: 'hochrechner',
    letzteAktualisierung: '2026-11-25',
    titel: 'Hochrechner (Gehalt)',
    beschreibung: 'Rechnen Sie Stunden-, Tages-, Wochen-, Monats- oder Jahreslohn ineinander um — inkl. Mindestlohn-Vergleich 2026.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Hochrechner — Stunden-, Monats- & Jahreslohn',
    metaDescription: 'Hochrechner für Gehalt: Stundenlohn, Tageslohn, Monatslohn und Jahreslohn umrechnen ✓ Mindestlohn-Check ✓ Mit KI-Erklärung.',
    keywords: ['hochrechner', 'gehalt hochrechnen', 'stundenlohn monatslohn umrechnen', 'jahreslohn berechnen', 'mindestlohn 2026', 'bruttogehalt hochrechnen'],
    icon: '📈',
    beispiel: 'Beispiel: 20 €/h bei 40 Stunden/Woche → 20 × 40 × 52 = 41.600 € Jahresbrutto = 3.466,67 € Monatsbrutto = 160 € Tageslohn (bei 5 Arbeitstagen).',
    // W19-Goldstandard: hochrechner (Gehalt) auf volle Tiefe (~1.560 W, 14 Bausteine).
    // Leitformat „Rechenbeispiele" — 3 beispielrechnung dominant (eine Eingabe → 5 Perioden ·
    // Jahr→Stunde · Minijob-Grenze), grenzt sich vom vergleich-dominanten stundenlohn-rechner ab.
    // Anker gegen Component HochRechner.tsx reproduziert (Resolver-Check 25.06.2026, 20 €/h,
    // 40 h/Woche, 5 Tage): Jahr 41.600 €, Monat 3.466,67 €, Woche 800 €, Tag 160 €, +43,9 % zum
    // Mindestlohn. STICHTAG-DISZIPLIN: Mindestlohn 13,90 € (2026) = geltend, 14,60 € ab 01.01.2027
    // (5. MiLoV) = Ausblick; getAktuellerMindestlohn() schaltet jahresbasiert. Minijob-Grenze
    // gekoppelt: 603 € (2026) / 633 € (2027). Reine Brutto-Umrechnung. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was macht der Hochrechner?',
        html: `<p>Der <strong>Hochrechner</strong> rechnet einen beliebigen Gehaltswert in alle anderen Zeiträume um. Sie geben ein, was Sie schon kennen — etwa einen Stundenlohn von 20 €, ein Monatsgehalt von 3.500 € oder einen Tagessatz als Freelancer — und sehen sofort, wie viel das pro Stunde, Tag, Woche, Monat und Jahr ergibt.</p><p>Das ist im Alltag überraschend oft nötig, weil Gehälter je nach Kontext unterschiedlich angegeben werden: Stellenanzeigen nennen meist das <strong>Jahresbrutto</strong>, die Zeitarbeit rechnet mit <strong>Stundenlöhnen</strong>, Minijobs mit <strong>Monatsverdienst</strong> und Freelancer mit <strong>Tagessätzen</strong>. Erst in einer gemeinsamen Einheit lassen sich Angebote ehrlich vergleichen.</p><p>Zusätzlich prüft der Rechner, ob Ihr Stundenlohn über oder unter dem gesetzlichen <strong>Mindestlohn</strong> liegt, und zeigt den prozentualen Abstand. Alle Ergebnisse sind Bruttowerte — die Grundlage, um Jobangebote sauber gegeneinanderzustellen.</p>`,
      },
      {
        typ: 'text',
        titel: 'So wird gerechnet: das 52-Wochen-Jahr',
        html: `<p>Grundlage jeder Umrechnung ist die <strong>wöchentliche Arbeitszeit</strong> und das <strong>52-Wochen-Jahr</strong>. Aus den Wochenstunden ergeben sich die Jahresstunden (Stunden/Woche × 52), und mit dem Stundenlohn multipliziert das Jahresbrutto. Der Rechner normalisiert intern immer zuerst auf dieses Jahresbrutto und leitet daraus alle übrigen Zeiträume ab — egal, welchen Wert Sie eingeben.</p><p>Ein häufiges Missverständnis betrifft den Monat: Naheliegend wäre, den Wochenlohn einfach mit 4 zu multiplizieren. Das ist aber zu wenig, denn ein Monat hat im Schnitt <strong>4,33 Wochen</strong> (52 ÷ 12), nicht 4. Korrekt rechnet man deshalb über den Umweg Jahreslohn ÷ 12.</p><p>Der Tageslohn hängt zusätzlich von den <strong>Arbeitstagen pro Woche</strong> ab: Bei einer 5-Tage-Woche sind es 260 Arbeitstage im Jahr, bei einer 6-Tage-Woche 312. Wer dieselbe Jahressumme auf mehr Tage verteilt, kommt rechnerisch auf einen niedrigeren Tagessatz.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wie viele Stunden hat ein Arbeitsjahr wirklich?',
        html: `<p>Rechnerisch hat ein Arbeitsjahr bei 40 Wochenstunden <strong>2.080 Stunden</strong> (40 × 52). Diese Zahl ist die Grundlage der Umrechnung — sie unterstellt aber, dass Sie jede Woche des Jahres durcharbeiten.</p><p>In der Realität arbeiten Sie weniger: Der gesetzliche Mindesturlaub (mindestens 20 Tage bei 5-Tage-Woche, tariflich oft 28–30) und die Feiertage reduzieren die tatsächlich geleisteten Stunden. Je nach Bundesland und Urlaubsanspruch bleiben rund <strong>1.800 bis 1.900</strong> echte Arbeitsstunden übrig.</p><p>Für die Gehaltsumrechnung spielt das keine Rolle, weil Ihr Monatsgehalt unabhängig von Urlaub und Feiertagen gleich bleibt — bezahlt werden die vollen 12 Monate. Wichtig wird die Unterscheidung aber, wenn Sie einen <strong>echten Stundenertrag</strong> ermitteln oder einen Freelancer-Tagessatz kalkulieren wollen: Dann zählen nur die tatsächlich gearbeiteten Stunden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '20 €/Stunde in alle Zeiträume umrechnen',
        schritte: [
          { label: 'Jahresstunden', formel: '40 Std/Woche × 52 Wochen', ergebnis: '2.080 Std/Jahr' },
          { label: 'Jahreslohn', formel: '20 € × 2.080 Std', ergebnis: '41.600 €' },
          { label: 'Monatslohn', formel: '41.600 € ÷ 12', ergebnis: '3.466,67 €' },
          { label: 'Wochenlohn', formel: '41.600 € ÷ 52', ergebnis: '800,00 €' },
          { label: 'Tageslohn', formel: '41.600 € ÷ (5 × 52)', ergebnis: '160,00 €' },
        ],
        fazit: 'Ein Stundenlohn von 20 € entspricht bei einer 40-Stunden-Woche 41.600 € Jahresbrutto. Das liegt 43,9 % über dem Mindestlohn 2026 (13,90 €). Alle Werte sind brutto — vom Monatslohn gehen noch Steuern und Sozialabgaben ab. Entscheidend ist dabei die Wochenarbeitszeit: Verteilt man dieselben 41.600 € auf eine 35-Stunden-Woche, ergibt sich rechnerisch ein höherer Stundenlohn von rund 22,86 €. Bei mehr Wochenstunden sinkt der Stundenwert entsprechend — deshalb sind Jahresangebote ohne Angabe der Stundenzahl nur halb aussagekräftig.',
      },
      {
        typ: 'tabelle',
        titel: 'Stundenlohn → Monat und Jahr (40 Std/Woche)',
        kopf: ['Stundenlohn', 'pro Monat', 'pro Jahr'],
        zeilen: [
          ['13,90 € (Mindestlohn 2026)', '2.409,33 €', '28.912 €'],
          ['14,60 € (Mindestlohn 2027)', '2.530,67 €', '30.368 €'],
          ['15,00 €', '2.600,00 €', '31.200 €'],
          ['20,00 €', '3.466,67 €', '41.600 €'],
          ['25,00 €', '4.333,33 €', '52.000 €'],
          ['30,00 €', '5.200,00 €', '62.400 €'],
          ['40,00 €', '6.933,33 €', '83.200 €'],
        ],
        fussnote: 'Annahme: 40 Stunden/Woche (2.080 Stunden/Jahr), Monat = Jahr ÷ 12. Alle Werte brutto. Bei abweichender Wochenarbeitszeit verschieben sich die Beträge proportional.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Jahresgehalt in Stundenlohn umrechnen',
        schritte: [
          { label: 'Jahresstunden', formel: '40 Std/Woche × 52', ergebnis: '2.080 Std' },
          { label: 'Stundenlohn', formel: '42.000 € ÷ 2.080 Std', ergebnis: '20,19 €/h' },
          { label: 'Monatslohn', formel: '42.000 € ÷ 12', ergebnis: '3.500,00 €' },
          { label: 'Mindestlohn-Abstand (2026)', formel: '(20,19 − 13,90) ÷ 13,90', ergebnis: '+45 %' },
        ],
        fazit: 'Ein Jahresbrutto von 42.000 € bei 40 Stunden/Woche entspricht 20,19 € pro Stunde und 3.500 € im Monat — rund 45 % über dem Mindestlohn. So lassen sich Stellenangebote vergleichen, die mal als Jahres-, mal als Stundenwert ausgeschrieben sind. Praktisch heißt das: Steht in einer Anzeige „42.000 € pro Jahr" und in einer anderen „20 €/h", sind beide Angebote bei gleicher Wochenstundenzahl nahezu gleichwertig — erst die Umrechnung macht das auf einen Blick sichtbar.',
      },
      {
        typ: 'text',
        titel: 'Brutto, nicht netto',
        html: `<p>Ein wichtiger Punkt vorweg: Der Hochrechner liefert ausschließlich <strong>Bruttowerte</strong>. Vom Bruttogehalt gehen noch Lohnsteuer, Solidaritätszuschlag (nur bei hohen Einkommen), gegebenenfalls Kirchensteuer sowie die Sozialabgaben für Renten-, Kranken-, Pflege- und Arbeitslosenversicherung ab.</p><p>Wie viel netto übrig bleibt, hängt stark von der <strong>Steuerklasse</strong>, vom Familienstand, von Kinderfreibeträgen und der Krankenkasse ab. Als grobe Orientierung liegt das Netto je nach Konstellation bei etwa 60 bis 75 % des Brutto — bei niedrigen Einkommen eher höher, bei hohen eher niedriger.</p><p>Für die exakte Netto-Berechnung mit Steuerklasse und Sozialabgaben nutzen Sie den <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>. Der Hochrechner bleibt bewusst auf der Brutto-Ebene, damit Gehaltsangebote unabhängig von der persönlichen Steuersituation vergleichbar bleiben.</p>`,
      },
      {
        typ: 'text',
        titel: 'Was den echten Verdienst erhöht: Sonderzahlungen',
        html: `<p>Der nominale Stundenlohn erzählt nicht die ganze Geschichte. Viele Arbeitsverträge enthalten <strong>Sonderzahlungen</strong>, die das tatsächliche Jahresbrutto spürbar anheben: ein 13. Monatsgehalt, Urlaubsgeld, eine Jahresprämie oder vermögenswirksame Leistungen.</p><p>Ein Beispiel: Wer 3.466 € im Monat verdient und zusätzlich ein volles 13. Gehalt erhält, kommt nicht auf 41.600 €, sondern auf rund 45.066 € im Jahr — das entspricht einem effektiven Stundenlohn von etwa 21,67 € statt 20 €. Solche Zahlungen sollten Sie beim Vergleich zweier Angebote unbedingt mit einrechnen.</p><p>Auch <strong>Zuschläge</strong> für Nacht-, Sonn- und Feiertagsarbeit erhöhen den Verdienst und sind teilweise sogar steuer- und abgabenfrei. Der Hochrechner arbeitet bewusst mit dem reinen Grundlohn; Sonderzahlungen rechnen Sie am besten separat aufs Jahr um und addieren sie hinzu.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Mindestlohn-Stichtag 01.01.2027: 13,90 € → 14,60 €',
        text: 'Der Mindestlohn-Vergleich dieses Rechners nutzt den jeweils geltenden Wert: 13,90 € pro Stunde im Jahr 2026. Zum 1. Januar 2027 steigt der Mindestlohn automatisch auf 14,60 € (Fünfte Mindestlohnanpassungsverordnung) — der Rechner schaltet dann ohne Zutun auf den neuen Wert um. Wer Angebote für 2027 plant, sollte den Stundenlohn bereits am höheren Mindestlohn messen.',
      },
      {
        typ: 'text',
        titel: 'Mindestlohn 2026: 13,90 Euro',
        html: `<p>Seit dem <strong>1. Januar 2026</strong> liegt der gesetzliche Mindestlohn bei <strong>13,90 € pro Stunde</strong> (2025: 12,82 €). Zum <strong>1. Januar 2027</strong> steigt er laut Fünfter Mindestlohnanpassungsverordnung (5. MiLoV) weiter auf <strong>14,60 €</strong>. Der Mindestlohn ist ein Brutto-Stundenlohn und gilt seit 2018 ausnahmslos in allen Branchen.</p><p>Wenige Ausnahmen gibt es dennoch: Langzeitarbeitslose in den ersten sechs Monaten, Auszubildende sowie bestimmte Pflichtpraktika. Branchen-Mindestlöhne — etwa in der Pflege oder im Bau — liegen über dem allgemeinen Mindestlohn, nie darunter.</p><p>An den Mindestlohn gekoppelt ist auch die <strong>Minijob-Grenze</strong>: Sie beträgt 2026 genau 603 € und steigt 2027 auf 633 €. Wie viele Stunden in einem Minijob möglich sind, zeigt der <a href="/finanzen/minijob-rechner">Minijob-Rechner</a>.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Minijob: Wie viele Stunden zum Mindestlohn?',
        schritte: [
          { label: 'Minijob-Grenze 2026', formel: 'Mindestlohn × 130 ÷ 3, aufgerundet', ergebnis: '603 €/Monat' },
          { label: 'Maximale Stunden/Monat (2026)', formel: '603 € ÷ 13,90 €/h', ergebnis: '43,4 Std' },
          { label: 'Maximale Stunden/Woche', formel: '43,4 Std × 12 ÷ 52', ergebnis: '≈ 10 Std' },
        ],
        fazit: 'Die Minijob-Grenze ist an den Mindestlohn gekoppelt: 2026 sind es 603 €/Monat, ab 2027 dann 633 €. Wer zum Mindestlohn arbeitet, darf im Minijob also höchstens rund 43 Stunden pro Monat (gut 10 pro Woche) leisten, ohne die Grenze zu überschreiten. Liegt der Stundenlohn höher, sinkt die mögliche Stundenzahl entsprechend — bei 20 €/h sind im Minijob nur noch gut 30 Stunden im Monat möglich, bevor die 603 € erreicht sind.',
      },
      {
        typ: 'vergleich',
        titel: 'Teilzeit vs. Vollzeit bei 20 €/Stunde',
        spalteA: 'Vollzeit (40 h)',
        spalteB: 'Teilzeit (20 h)',
        zeilen: [
          { kriterium: 'Stunden pro Jahr', a: '2.080 Std', b: '1.040 Std' },
          { kriterium: 'Jahreslohn', a: '41.600 €', b: '20.800 €' },
          { kriterium: 'Monatslohn', a: '3.466,67 €', b: '1.733,33 €' },
          { kriterium: 'Stundenlohn', a: '20,00 €', b: '20,00 €' },
          { kriterium: 'Abstand zum Mindestlohn', a: '+43,9 %', b: '+43,9 %' },
        ],
      },
      {
        typ: 'text',
        titel: 'Teilzeit, Vollzeit und andere Modelle',
        html: `<p>Der Hochrechner bildet beliebige Arbeitszeitmodelle ab. Ob 20, 30 oder 40 Stunden pro Woche, ob 4-, 5- oder 6-Tage-Woche — jede Eingabe fließt in die Umrechnung ein. So sehen Sie unmittelbar, wie sich ein Teilzeitmodell auf Monats- und Jahreslohn auswirkt.</p><p>Wichtig beim Vergleich: Der <strong>Stundenlohn</strong> bleibt bei Teilzeit und Vollzeit gleich, nur die Gesamtsumme ändert sich. Wer bei 20 €/h von 40 auf 20 Wochenstunden reduziert, halbiert sein Jahresbrutto von 41.600 € auf 20.800 € — der Stundenwert von 20 € bleibt identisch. Deshalb sollte man Teilzeitangebote immer über den Stundenlohn vergleichen, nicht über das Monatsgehalt.</p><p>Eine tiefere Einordnung Ihres Stundenlohns — etwa im Verhältnis zu Branche und Region — liefert der <a href="/finanzen/stundenlohn-rechner">Stundenlohn-Rechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Freelancer: Tagessatz ins Jahres-Äquivalent',
        html: `<p>Auch Freelancer und Honorarkräfte profitieren vom Hochrechner: Sie geben Ihren <strong>Tagessatz</strong> ein und erhalten den vergleichbaren Jahres-, Monats- und Stundenwert. Das hilft, ein Honorarangebot gegen eine Festanstellung abzuwägen — etwa wenn ein Tagessatz von 400 € im Raum steht.</p><p>Wichtig ist dabei ein Denkfehler, der oft passiert: Ein hoher Tagessatz ist <strong>nicht</strong> mit einem gleich hohen Angestelltengehalt vergleichbar. Als Selbstständiger tragen Sie Kranken- und Rentenversicherung, Steuern, Ausfallzeiten, Urlaub und Krankheit komplett selbst — und haben in der Regel deutlich weniger als 220 fakturierbare Tage im Jahr.</p><p>Als Faustregel sollten Freelancer <strong>30 bis 50 %</strong> ihres Brutto-Umsatzes als Rücklage für Steuern und Sozialabgaben einplanen. Der hochgerechnete Jahreswert ist also ein Umsatz, kein Nettoeinkommen — ein Tagessatz von 400 € über 220 Tage ergibt 88.000 € Umsatz, aber spürbar weniger in der Tasche.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte rund um Lohn und Arbeitszeit',
        werte: [
          { label: 'Mindestlohn 2026', wert: '13,90 €/h', hinweis: 'ab 01.01.2027: 14,60 €/h (5. MiLoV)' },
          { label: 'Vollzeit-Woche (üblich)', wert: '40 Std', hinweis: 'tariflich oft 35–39 Std' },
          { label: 'Arbeitsstunden/Jahr', wert: '2.080', hinweis: 'bei 40 Std/Woche, vor Urlaub/Feiertagen' },
          { label: 'Minijob-Grenze 2026', wert: '603 €', hinweis: 'an Mindestlohn gekoppelt, 2027: 633 €' },
          { label: 'Wochen pro Monat', wert: '4,33', hinweis: '52 ÷ 12 — daher Monat = Jahr ÷ 12' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Gehaltsangebote richtig vergleichen',
        punkte: [
          'Alle Angebote auf dieselbe Einheit bringen — am besten aufs Jahresbrutto',
          'Wochenarbeitszeit beachten: 35, 38 oder 40 Stunden ändern den Stundenlohn deutlich',
          'Brutto von Netto trennen — Stellenanzeigen nennen fast immer das Brutto',
          'Stundenlohn gegen den Mindestlohn prüfen (2026: 13,90 €, ab 2027: 14,60 €)',
          'Bei Teilzeit den Stundenlohn vergleichen, nicht das Monatsgehalt',
          'Zusatzleistungen einrechnen: 13. Gehalt, Urlaubsgeld und Zuschläge erhöhen das echte Jahresbrutto',
          'Als Freelancer Steuern und Sozialabgaben selbst einplanen (Rücklage 30–50 %)',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Reine Brutto-Umrechnung — kein Netto',
        text: 'Dieser Rechner führt eine reine Brutto-Umrechnung zwischen Zeiträumen durch. Er berücksichtigt keine Steuern, Sozialabgaben, Zuschläge, Urlaubs- oder Weihnachtsgeld. Das tatsächliche Nettoeinkommen hängt von Steuerklasse, Kirchensteuer, Krankenkasse und weiteren Faktoren ab. Die Werte dienen dem Vergleich und der Orientierung und ersetzen keine verbindliche Gehaltsabrechnung.',
      },
    ],
    faq: [
      {
        frage: 'Wie wird ein Jahresgehalt in einen Stundenlohn umgerechnet?',
        antwort: 'Jahresgehalt / (Stunden pro Woche × 52). Beispiel: 42.000 € Jahr bei 40 h/Woche → 42.000 / 2.080 = 20,19 € pro Stunde. Der Rechner macht diese Umrechnung automatisch in beide Richtungen.',
      },
      {
        frage: 'Sind die Werte brutto oder netto?',
        antwort: 'Alle Ergebnisse sind Bruttowerte. Vom Brutto gehen noch Lohnsteuer und Sozialabgaben ab. Das Netto liegt je nach Steuerklasse bei etwa 60–75 % des Brutto. Für die Nettoberechnung nutzen Sie unseren Brutto-Netto-Rechner.',
      },
      {
        frage: 'Wie hoch ist der Mindestlohn 2026?',
        antwort: 'Der gesetzliche Mindestlohn in Deutschland liegt seit dem 1. Januar 2026 bei 13,90 € pro Stunde (vorher 12,82 € in 2025). Zum 1. Januar 2027 steigt er weiter auf 14,60 €. Der Rechner vergleicht Ihren Stundenlohn automatisch mit dieser Grenze.',
      },
      {
        frage: 'Warum hat ein Monat nicht 4 Wochen?',
        antwort: 'Ein Jahr hat 52 Wochen und ein bis zwei Tage, verteilt auf 12 Monate — das sind gut 4,3 Wochen pro Monat. Wir rechnen wie der Gesetzgeber bei der Minijob-Grenze mit 52 Wochen, also 52 ÷ 12 = 4,33 Wochen pro Monat (kalendergenau wären es 4,348). Deshalb rechnen wir Stunde → Monat über den Umweg Jahresstunden / 12, nicht einfach × 4.',
      },
      {
        frage: 'Wie viele Arbeitsstunden hat ein Jahr bei 40 Stunden/Woche?',
        antwort: 'Rein rechnerisch 2.080 Stunden (40 × 52). Tatsächlich arbeiten Sie weniger, weil Urlaub und Feiertage nicht mitgerechnet sind. In der Praxis sind es je nach Bundesland und Urlaubstagen ca. 1.800–1.900 Netto-Arbeitsstunden.',
      },
    ],
    quellen: [
      { titel: 'MiLoG: Mindestlohngesetz', url: 'https://www.gesetze-im-internet.de/milog/' },
      { titel: 'BMAS: Fünfte Mindestlohnanpassungsverordnung (5. MiLoV)', url: 'https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/fuenfte-mindestlohnanpassungsverordnung-milov5.html', hinweis: 'Gesetzlicher Mindestlohn 13,90 €/h ab 01.01.2026, 14,60 €/h ab 01.01.2027.' },
    ],
  },
  {
    slug: 'midijob-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Midijob-Rechner',
    beschreibung: 'Midijob-Abgaben berechnen: Reduzierte Sozialversicherungsbeiträge im Übergangsbereich von 603,01 bis 2.000 Euro.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Midijob-Rechner 2026 — Abgaben & Netto',
    // W183: vorher „603–2.000 €“ — bei 603 € liegt noch ein Minijob vor.
    metaDescription: 'Midijob berechnen: Reduzierte SV-Beiträge im Übergangsbereich 603,01–2.000 € ✓ Netto ✓ Ersparnis ✓ KI-Erklärung.',
    keywords: ['midijob rechner', 'übergangsbereich', 'midijob 2026', 'midijob netto', 'gleitzone', 'beitragspflichtige einnahme', 'faktor f'],
    icon: '💶',
    // W183: vorher „den Differenzbetrag trägt der Arbeitgeber“ — er zahlt bei 1.500 € nur 14,78 € mehr als regulär.
    beispiel: '1.500 € Brutto, Steuerklasse I, kinderlos: BE_gesamt ≈ 1.427 € (Grundlage des Gesamtbeitrags), BE_AN ≈ 1.284 € → AN-SV ca. 280 € → Netto ca. 1.211 € (ca. 46 € Ersparnis gegenüber regulärer Beschäftigung; der Arbeitgeber zahlt mit ca. 332 € nur rund 15 € mehr als regulär (317 €), der Rest kommt aus dem niedrigeren Gesamtbeitrag: 612 € statt 644 €).',
    faq: [
      // W183: vorher „den Differenzbetrag trägt der Arbeitgeber — er zahlt damit mehr als die übliche Hälfte“.
      { frage: 'Was ist ein Midijob?', antwort: 'Ein Midijob (offiziell: Beschäftigung im Übergangsbereich) ist eine sozialversicherungspflichtige Beschäftigung mit einem monatlichen Verdienst zwischen 603,01 und 2.000 Euro. Im Übergangsbereich zahlen Arbeitnehmer reduzierte Sozialversicherungsbeiträge. Der Arbeitgeber trägt mehr als die Hälfte des Gesamtbeitrags und damit etwas mehr als bei einer regulären Stelle; der größere Teil der Ersparnis entsteht aber, weil auch der Gesamtbeitrag aus einer reduzierten Bemessungsgrundlage berechnet wird.' },
      { frage: 'Wie hoch sind die Abgaben im Midijob?', antwort: 'Die Arbeitnehmer-Sozialabgaben werden nicht auf das tatsächliche Brutto, sondern auf eine reduzierte beitragspflichtige Einnahme (BE) berechnet. An der Untergrenze (603,01 €) ist diese Einnahme null, bis 2.000 € steigt sie linear auf das volle Brutto. Kinderlose zahlen zusätzlich den Pflege-Zuschlag von 0,6 %, berechnet auf die höhere Gesamt-Bemessungsgrundlage. Die Lohnsteuer wird normal nach Steuerklasse berechnet.' },
      { frage: 'Was ist der Übergangsbereich?', antwort: 'Der Übergangsbereich — früher Gleitzone genannt — ist ein gesetzlicher Bereich zwischen 603,01 € und 2.000 € monatlichem Verdienst, in dem die Sozialabgaben für Arbeitnehmer schrittweise ansteigen. Er soll verhindern, dass Arbeitnehmer an der Minijob-Grenze einen sprunghaften Netto-Verlust erleiden.' },
      { frage: 'Wie unterscheidet sich der Midijob vom Minijob?', antwort: 'Der Minijob ist ein meist pauschal versteuerter Job mit maximal 603 € Verdienst — ohne Sozialabgaben für den Arbeitnehmer bis auf den Rentenbeitrag von 3,6 %, von dem man sich befreien lassen kann. Der Midijob beginnt bei 603,01 € und ist voll sozialversicherungspflichtig, mit reduzierten Beiträgen im Übergangsbereich. Midijobber sind durch den Job krankenversichert, Minijobber nicht.' },
      { frage: 'Bekomme ich volle Rentenansprüche im Midijob?', antwort: 'Ja. Seit dem 1. Juli 2019 werden die Rentenansprüche aus dem vollen Brutto berechnet, nicht aus der reduzierten beitragspflichtigen Einnahme (§ 70 Abs. 1a SGB VI). Midijobber erwerben also volle Rentenpunkte, obwohl sie reduzierte Beiträge zahlen. Auch Krankengeld und Arbeitslosengeld richten sich nach dem vollen Brutto.' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ein Midijob ist',
        // W183: vorher „Den fehlenden Teil trägt der Arbeitgeber.“
        html: `<p>Ein <strong>Midijob</strong> — offiziell „Beschäftigung im Übergangsbereich" — ist eine voll sozialversicherungspflichtige Stelle mit einem regelmäßigen Monatsverdienst zwischen <strong>603,01 € und 2.000 €</strong> (Stand 2026). Das Besondere: Im Übergangsbereich zahlt der Arbeitnehmer <strong>reduzierte Sozialversicherungsbeiträge</strong>, genießt aber den <strong>vollen Schutz</strong> der Kranken-, Pflege-, Renten- und Arbeitslosenversicherung.</p><p>Der Sinn dahinter ist, den harten Sprung an der Minijob-Grenze abzufedern: Wer knapp über 603 € verdient, soll nicht plötzlich von voller Abgabenlast getroffen werden. Stattdessen steigen die Arbeitnehmer-Beiträge <strong>gleitend</strong> an — von praktisch null an der Untergrenze bis zum vollen Satz bei 2.000 €. Der Arbeitgeber trägt dabei mehr als die Hälfte des Gesamtbeitrags, der seinerseits aus einer reduzierten Bemessungsgrundlage berechnet wird. Dieser Rechner zeigt, wie hoch die reduzierten Beiträge und das Netto bei einem bestimmten Verdienst ausfallen. Die vollständige Lohnabrechnung über alle Verdienste hinweg übernimmt der Brutto-Netto-Rechner. Eingegeben werden der Bruttoverdienst, die Steuerklasse, die Kinderzahl (für den Pflegeversicherungs-Satz) und die Kirchensteuerpflicht; daraus ergeben sich die reduzierten Beiträge, das Netto und die Ersparnis gegenüber einer regulären Stelle.</p>`,
      },
      {
        typ: 'text',
        titel: 'Minijob, Midijob, reguläre Beschäftigung',
        html: `<p>Drei Stufen liegen nebeneinander. Der <strong>Minijob</strong> (bis 603 €) ist für den Arbeitnehmer nahezu abgabenfrei — der Arbeitgeber zahlt Pauschalabgaben, ein eigener Krankenversicherungsschutz entsteht dadurch aber nicht. Der <strong>Midijob</strong> (603,01–2.000 €) ist voll sozialversichert, mit den beschriebenen reduzierten Arbeitnehmer-Beiträgen. Ab <strong>2.000,01 €</strong> beginnt die <strong>reguläre Beschäftigung</strong> mit dem vollen hälftigen Beitragssatz auf den gesamten Lohn.</p><p>Der entscheidende Unterschied zwischen Mini- und Midijob ist der Versicherungsschutz: Während Minijobber sich anderweitig (etwa über die Familienversicherung) krankenversichern müssen, sind Midijobber durch ihren Job eigenständig kranken-, pflege-, renten- und arbeitslosenversichert. Genau diese Schwelle bei 603 € macht den Sprung in den Midijob für viele attraktiv — der Schutz ist da, die Beiträge bleiben zunächst niedrig. Wichtig ist dabei der <strong>regelmäßige</strong> Monatsverdienst: Maßgeblich ist das im Jahresdurchschnitt zu erwartende Entgelt, nicht ein einmaliger Ausreißer. Schwankt der Verdienst, kann eine vorübergehende Überschreitung der 2.000-€-Grenze unschädlich sein, solange das regelmäßige Entgelt im Übergangsbereich bleibt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Brutto 1.300 € (kinderlos, Steuerklasse I)',
        schritte: [
          { label: 'Bruttoverdienst', formel: '', ergebnis: '1.300 €' },
          { label: 'beitragspflichtige Einnahme AN (§ 20 SGB IV)', formel: '', ergebnis: '997,85 €' },
          { label: 'AN-Sozialversicherung', formel: '997,85 × 21,15 % + 1.197,84 × 0,6 %', ergebnis: '218,23 €' },
          { label: 'Lohnsteuer (Klasse I)', formel: 'unter Grundfreibetrag', ergebnis: '0 €' },
          { label: 'Netto', formel: '1.300 − 218,23', ergebnis: '1.081,77 €' },
        ],
        // W183: vorher „Den Differenzbetrag bei den Sozialbeiträgen trägt der Arbeitgeber.“
        fazit: 'Statt auf die vollen 1.300 € werden die Arbeitnehmer-Beiträge nur auf die reduzierte beitragspflichtige Einnahme von 997,85 € berechnet, mit 21,15 %. Nur der Pflege-Zuschlag für Kinderlose (0,6 %) bemisst sich an der höheren Gesamt-Bemessungsgrundlage von 1.197,84 €. Zusammen sind das 218,23 € statt 282,75 € in regulärer Beschäftigung — eine Ersparnis von rund 65 € im Monat. In Steuerklasse I fällt bei diesem Verdienst dank des Grundfreibetrags noch keine Lohnsteuer an, sodass netto 1.081,77 € bleiben. Der Arbeitgeber zahlt 295,64 € statt 274,95 € bei regulärer Beschäftigung, also rund 21 € mehr; der übrige Teil der Ersparnis entfällt, weil auch der Gesamtbeitrag aus der reduzierten Gesamt-Bemessungsgrundlage berechnet wird. Trotz der niedrigeren Beiträge erwirbt der Arbeitnehmer übrigens volle Rentenpunkte auf Basis des Verdienstes von 1.300 € — der Rabatt mindert die Ansprüche nicht.',
      },
      {
        typ: 'tabelle',
        titel: 'AN-Beitrag und Netto im Übergangsbereich (Klasse I, kinderlos)',
        kopf: ['Brutto/Monat', 'beitragspfl. Einnahme AN', 'AN-Sozialversicherung', 'Netto'],
        zeilen: [
          ['700 €', '138,87 €', '32,43 €', '667,57 €'],
          ['1.000 €', '568,36 €', '125,33 €', '874,67 €'],
          ['1.300 €', '997,85 €', '218,23 €', '1.081,77 €'],
          ['1.700 €', '1.570,51 €', '342,11 €', '1.321,31 €'],
          ['2.000 €', '2.000,00 €', '435,00 €', '1.476,84 €'],
        ],
        fussnote: 'Steuerklasse I, kinderlos (21,15 % auf die beitragspflichtige Einnahme AN plus 0,6 % Pflege-Zuschlag auf die Gesamt-Bemessungsgrundlage), ohne Kirchensteuer, Zusatzbeitrag 2,9 %, Stand 2026. Gut sichtbar der gleitende Anstieg: Die beitragspflichtige Einnahme des Arbeitnehmers startet nahe der Untergrenze bei fast null und erreicht erst bei 2.000 € den vollen Bruttobetrag — dort endet der Übergangsbereich und damit der Midijob-Vorteil. Lohnsteuer fällt in Klasse I erst ab gut 1.400 € an (bei 1.700 € etwa 37 €/Monat). Die Ersparnis gegenüber einer regulären Stelle ist nahe der Untergrenze am größten und schrumpft zur Obergrenze hin auf null — bei 1.300 € sind es noch rund 65 €, bei 1.700 € nur noch etwa 28 € im Monat und bei 2.000 € schließlich null. Die Werte gelten für Kinderlose; mit Kindern sinkt der Pflegeversicherungs-Satz und damit auch der absolute Beitrag leicht.',
      },
      {
        typ: 'statistik',
        titel: 'Midijob-Eckwerte 2026',
        werte: [
          { label: 'Untergrenze (Minijob-Grenze + 0,01)', wert: '603,01 €', hinweis: 'an Mindestlohn 13,90 € gekoppelt' },
          { label: 'Obergrenze', wert: '2.000 €', hinweis: 'unverändert seit 2023' },
          { label: 'Faktor F 2026', wert: '0,6619', hinweis: 'jährlich vom BMAS bekannt gegeben' },
          { label: 'AN-SV-Satz (kinderlos)', wert: '21,15 % + 0,6 %', hinweis: 'auf die reduzierte AN-Grundlage, Pflege-Zuschlag auf die Gesamt-Grundlage' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Knapp über der Grenze: 603,01 € (Nulltarif-Effekt)',
        schritte: [
          { label: 'Bruttoverdienst', formel: 'knapp über Minijob-Grenze', ergebnis: '603,01 €' },
          { label: 'beitragspflichtige Einnahme AN', formel: '(2.000 ÷ 1.397) × (603,01 − 603)', ergebnis: '≈ 0,01 €' },
          { label: 'AN-Sozialversicherung', formel: '0,01 × 21,15 % + 399,14 × 0,6 % Pflege-Zuschlag', ergebnis: '≈ 2,39 €' },
          { label: 'Netto (kinderlos)', formel: '', ergebnis: '≈ 600,62 €' },
        ],
        fazit: 'Direkt an der Untergrenze des Übergangsbereichs beginnt die beitragspflichtige Einnahme des Arbeitnehmers bei null — er zahlt also praktisch keine Sozialversicherungsbeiträge, Kinderlose nur den Pflege-Zuschlag von 2,39 €, der sich an der Gesamt-Bemessungsgrundlage bemisst. Trotzdem ist er voll versichert. Das ist der Kern des Übergangsbereichs: Der Wechsel vom Minijob (603 €) in den Midijob (603,01 €) bringt vollen Sozialschutz, ohne dass die Abgaben sprunghaft steigen. Erst mit zunehmendem Verdienst wachsen die Beiträge gleitend an. Den vollen Beitrag zur Sozialversicherung trägt in diesem Bereich fast vollständig der Arbeitgeber. Wer also überlegt, einen Minijob knapp auszuweiten, gewinnt mit dem ersten Cent über 603 € den vollen Versicherungsschutz praktisch zum Nulltarif — ein deutlich besseres Verhältnis als beim Minijob selbst.',
      },
      {
        typ: 'text',
        titel: 'Voller Schutz trotz reduzierter Beiträge',
        html: `<p>Der wohl wichtigste Vorteil des Midijobs: Die niedrigeren Beiträge schmälern die <strong>Ansprüche nicht</strong>. Für die <strong>Rentenpunkte</strong> zählt seit dem 1. Juli 2019 keine der reduzierten Bemessungsgrundlagen, sondern der volle Verdienst (§ 70 Abs. 1a SGB VI). Midijobber sammeln also <strong>volle Rentenanwartschaften</strong>, obwohl sie weniger einzahlen. Das regelt das Gesetz; mit dem höheren Arbeitgeberanteil hat es nichts zu tun.</p><p>Ähnlich bei den übrigen Leistungen: <strong>Krankengeld und Arbeitslosengeld</strong> werden aus dem tatsächlichen Verdienst berechnet, nicht aus der reduzierten Beitragsbasis (§ 47 Abs. 1 SGB V, § 151 Abs. 1 SGB III). Das <strong>Mutterschaftsgeld</strong> richtet sich ohnehin nach dem tatsächlichen Nettolohn der letzten drei Monate (§ 24i SGB V). Wer im Midijob arbeitet, hat damit denselben Versicherungsschutz wie in einer regulären Beschäftigung — nur zu geringeren eigenen Kosten. Diese Konstruktion macht den Übergangsbereich zu einem echten Solidaritätsbonus für niedrige und mittlere Einkommen. Bis Juni 2019 war das anders: In der damaligen Gleitzone führten die reduzierten Beiträge auch zu geringeren Rentenansprüchen, wenn man nicht ausdrücklich darauf verzichtete. Diese Lücke hat der Gesetzgeber bewusst geschlossen, um Geringverdiener nicht doppelt zu benachteiligen. Auch für die Arbeitslosenversicherung gilt das volle Brutto als Bemessungsgrundlage — wer aus einem Midijob heraus arbeitslos wird, erhält Arbeitslosengeld auf Basis seines tatsächlichen Verdienstes, nicht der reduzierten Beitragsbasis.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wer zahlt was? Der Arbeitgeber trägt mehr (Brutto 1.000 €)',
        schritte: [
          { label: 'Gesamtbeitrag SV (AN + AG)', formel: 'je Zweig halber Satz auf BE_gesamt 854,06, gerundet, verdoppelt; dazu 0,6 % Pflege-Zuschlag', ergebnis: '366,38 €' },
          { label: 'davon Arbeitnehmer-Anteil', formel: 'BE_AN 568,36 × 21,15 % + BE_gesamt 854,06 × 0,6 %', ergebnis: '125,33 €' },
          { label: 'davon Arbeitgeber-Anteil', formel: '366,38 − 125,33', ergebnis: '241,05 €' },
        ],
        // W183: vorher „den vollen Gesamtbeitrag … muss trotzdem jemand aufbringen, und das ist der Arbeitgeber“.
        fazit: 'In einer regulären Beschäftigung teilen sich Arbeitnehmer und Arbeitgeber die Sozialbeiträge etwa hälftig. Im Übergangsbereich ist das anders: Bei 1.000 € Brutto trägt der Arbeitnehmer nur 125,33 €, der Arbeitgeber dagegen 241,05 € — fast das Doppelte. Der Grund: Der Gesamtbeitrag wird aus der Gesamt-Bemessungsgrundlage (854,06 €) berechnet, der Arbeitnehmeranteil nur aus der deutlich kleineren BE_AN; den Rest trägt der Arbeitgeber. Gegenüber einer regulären Stelle (211,50 € Arbeitgeberanteil) zahlt er damit 29,55 € mehr. Den größeren Teil der Arbeitnehmer-Ersparnis von 92,17 € deckt der niedrigere Gesamtbeitrag (366,38 € statt 429,00 €). Mit steigendem Verdienst gleicht sich das Verhältnis an: Bei 2.000 € tragen beide Seiten wieder den gleichen halben Beitrag — der besondere Arbeitgeber-Anteil ist dann aufgebraucht. Für den Arbeitgeber ist ein Midijob im unteren Bereich also etwas teurer als ein gleich bezahlter regulärer Job, weil er den AN-Rabatt mitfinanziert; gewollt ist das als Anreiz, solche Stellen überhaupt anzubieten.',
      },
      {
        typ: 'text',
        titel: 'Lohnsteuer — hier gibt es keinen Rabatt',
        html: `<p>Die Reduzierung betrifft nur die <strong>Sozialversicherung</strong>, nicht die <strong>Lohnsteuer</strong>. Diese wird im Midijob ganz normal nach der Steuerklasse berechnet — anders als beim Minijob, der pauschal versteuert werden kann. In <strong>Steuerklasse I</strong> bleibt der Verdienst dank des Grundfreibetrags bis gut 1.400 € monatlich lohnsteuerfrei; darüber fällt moderate Lohnsteuer an.</p><p>Anders sieht es in <strong>Steuerklasse V</strong> aus (etwa beim geringer verdienenden Ehepartner): Dort wird kein Grundfreibetrag berücksichtigt, sodass schon bei niedrigem Verdienst spürbar Lohnsteuer abgezogen wird. Wer den Midijob als Zweitverdienst ausübt, sollte das einplanen. Die genaue Lohnsteuer samt aller Sozialabgaben über das volle Brutto zeigt der Brutto-Netto-Rechner; dieser Rechner konzentriert sich auf den Übergangsbereich-Effekt bei den Sozialbeiträgen. Zu viel einbehaltene Lohnsteuer kann man sich übrigens — wie bei jeder Beschäftigung — über die Steuererklärung zurückholen; der Sozialversicherungs-Rabatt des Midijobs bleibt davon unberührt. Wer mehrere Jobs hat, sollte beachten, dass der zweite Arbeitsplatz in Steuerklasse VI läuft und dort besonders hohe Lohnsteuer anfällt — die sich am Jahresende über die Veranlagung aber wieder ausgleicht.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was beim Midijob zu beachten ist',
        punkte: [
          'Der Übergangsbereich gilt für regelmäßigen Verdienst von 603,01 € bis 2.000 € (Stand 2026).',
          'Die Arbeitnehmer-Beiträge steigen gleitend — an der Untergrenze fast null, bei 2.000 € voll.',
          'Voller SV-Schutz: Kranken-, Pflege-, Renten- und Arbeitslosenversicherung sind aktiv.',
          'Rentenpunkte und Lohnersatzleistungen richten sich nach dem vollen Brutto, nicht nach der reduzierten Basis.',
          // W183: vorher „Den Differenzbetrag bei den Beiträgen trägt der Arbeitgeber.“
          'Der Arbeitgeber trägt mehr als die Hälfte des Gesamtbeitrags, gleicht die Ersparnis des Arbeitnehmers aber nur zum kleineren Teil aus.',
          'Die Lohnsteuer wird normal nach Steuerklasse berechnet — kein Rabatt wie bei der Sozialversicherung.',
          'Maßgeblich ist der regelmäßige Verdienst im Jahresdurchschnitt, nicht ein einzelner Monat.',
          'Unter 603 € gilt der Minijob, über 2.000 € die reguläre Beschäftigung.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Sozialberatung',
        text: 'Dieser Rechner bildet den Übergangsbereich nach § 20 SGB IV mit den 2026 geltenden Werten ab (Untergrenze 603,01 €, Obergrenze 2.000 €, Faktor F 0,6619). Die Beiträge sind über die amtlichen Formeln der beitragspflichtigen Einnahme berechnet: 21,15 % auf die reduzierte Einnahme des Arbeitnehmers, für Kinderlose zusätzlich 0,6 % Pflege-Zuschlag auf die Gesamt-Bemessungsgrundlage; mit Kindern ändert sich der Pflegeanteil. Die Beispiele gelten außerhalb Sachsens; dort sind es 21,65 %, weil Beschäftigte 2,3 % statt 1,8 % zur Pflegeversicherung tragen (§ 58 Abs. 3 SGB XI). Der Rechner berücksichtigt das über die Auswahl des Bundeslands. Das Ergebnis ist eine gerundete Schätzung und ersetzt keine Sozial- oder Steuerberatung. Maßgeblich sind die Abrechnung des Arbeitgebers und die Bescheide der Sozialversicherungsträger. Die Untergrenze ist an den Mindestlohn gekoppelt und steigt zum 01.01.2027 voraussichtlich auf 633,01 € (Minijob-Grenze 633 €), sobald der Mindestlohn auf 14,60 € angehoben wird — die Obergrenze von 2.000 € bleibt davon unberührt.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Der Sprung in den Midijob lohnt sich oft',
        text: 'Der Wechsel vom Minijob in den Midijob lohnt sich oft mehr, als es auf den ersten Blick scheint: Schon ab 603,01 € erhält man vollen Kranken-, Pflege-, Renten- und Arbeitslosenversicherungsschutz, während die eigenen Beiträge nahe der Untergrenze fast bei null liegen. Wer bisher nur einen Minijob hat und aufstocken kann, gewinnt damit eigenständige Sozialansprüche statt einer bloßen Mitversicherung — gerade beim Krankengeld und bei der eigenen Rente ein echter Mehrwert. Erst zur Obergrenze von 2.000 € hin verschwindet der Beitragsvorteil; darüber gilt die volle Abgabenlast. Wer hingegen knapp unter der 2.000-€-Grenze verdient, profitiert kaum noch vom Midijob-Effekt — der größte Vorteil liegt im unteren Drittel des Übergangsbereichs.',
      },
    ],
    quellen: [
      { titel: '§ 20 SGB IV — Übergangsbereich (Midijob)', url: 'https://www.gesetze-im-internet.de/sgb_4/__20.html', hinweis: 'Definition des Übergangsbereichs 603,01–2.000 € und reduzierte beitragspflichtige Einnahme. Stand 2026.' },
      { titel: '§ 8 SGB IV — Geringfügige Beschäftigung', url: 'https://www.gesetze-im-internet.de/sgb_4/__8.html', hinweis: 'Geringfügigkeitsgrenze (Minijob), an den Mindestlohn gekoppelt — Untergrenze des Übergangsbereichs.' },
      { titel: '§ 70 SGB VI — Entgeltpunkte für Beitragszeiten', url: 'https://www.gesetze-im-internet.de/sgb_6/__70.html', hinweis: 'Abs. 1a: Entgeltpunkte im Übergangsbereich aus dem tatsächlichen Arbeitsentgelt (seit 01.07.2019) — volle Rentenanwartschaften trotz reduzierter Beiträge.' },
      { titel: 'Deutsche Rentenversicherung — Übergangsbereich', url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Experten/Arbeitgeber-und-Steuerberater/Gleitzone-Uebergangsbereich/uebergangsbereich_gleitzone.html', hinweis: 'Berechnung von Gesamtbeitrag und Arbeitnehmeranteil; Zuschlag für Kinderlose aus der Gesamt-Bemessungsgrundlage.' },
    ],
  },
  {
    slug: 'witwenrente-rechner',
    letzteAktualisierung: '2026-06-24',
    titel: 'Witwenrente-Rechner',
    beschreibung: 'Witwenrente berechnen: Große und kleine Witwenrente, Einkommensanrechnung und Rentenanspruch.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Witwenrente-Rechner — Höhe & Anrechnung',
    metaDescription: 'Witwenrente kostenlos berechnen: Große und kleine Witwenrente, Freibetrag, Einkommensanrechnung und Sterbevierteljahr mit Rechenweg.',
    keywords: ['witwenrente rechner', 'witwenrente berechnen', 'witwerrente', 'große witwenrente', 'kleine witwenrente', 'witwenrente einkommensanrechnung', 'witwenrente freibetrag', 'sterbevierteljahr', 'witwenrente höhe'],
    icon: '🕊️',
    beispiel: 'Verstorbener: 1.500 €/Monat Rente, Hinterbliebene: 1.800 €/Netto, 0 Kinder, neues Recht → Grundanspruch: 55 % × 1.500 = 825 € | Freibetrag: 26,4 × 40,79 ≈ 1.077 € (bis 30.06.2026; ab 01.07.2026: 26,4 × 42,52 ≈ 1.123 €) | Anrechenbar: 1.800 − 1.077 = 723 € | Abzug: 40 % × 723 = 289 € | Auszahlung: 825 − 289 = 536 €/Monat. Sterbevierteljahr: 3 × 1.500 = 4.500 €.',
    // W19-Goldstandard (YMYL, ZEITKRITISCH): witwenrente-rechner auf volle Tiefe (12 Bausteine,
    // ~1.560 W), Leitformat „vergleich" (3× dominant). SSOT ist die Component
    // WitwenrenteRechner.tsx (keine Lib): groß 55 %/60 %, klein 25 %; Freibetrag 26,4 × RW
    // (+ 5,6 × RW je Kind), Anrechnung 40 % des übersteigenden Nettos (§§ 46/97 SGB VI);
    // Sterbevierteljahr 100 % (§ 67 SGB VI). Rentenwert-Switch 01.07.2026: 40,79 → 42,52 €
    // (getAktuellerRentenwert()). Hauptbeispiel future-proof auf ab-01.07. (554 €), bis-30.06.
    // (536 €) mitgenannt. Alle Werte component-true nachgerechnet. Stale 2024er-Rentenwert
    // (39,32 → FB 1.038 → 520 €) in erklaerung-Rechenbeispiel + faq[2] in diesem Commit auf
    // 2026 korrigiert; beispiel-Feld war bereits korrekt (unverändert).
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Witwenrente: abgeleiteter Anspruch aus der Rente des Verstorbenen',
        html: `<p>Die <strong>Witwen- und Witwerrente</strong> ist eine <strong>Hinterbliebenenrente</strong> der gesetzlichen Rentenversicherung. Sie ersetzt einen Teil des wegfallenden Unterhalts nach dem Tod des Ehe- oder eingetragenen Lebenspartners. Anders als die eigene Altersrente ist sie ein <strong>abgeleiteter Anspruch</strong>: Ihre Höhe richtet sich nach der Rente, die der oder die Verstorbene bezogen hat oder bei voller Erwerbsminderung bezogen hätte — nicht nach den eigenen Beitragsjahren der hinterbliebenen Person. Auch geschiedene Ehepartner können in Sonderfällen eine Erziehungs- oder Geschiedenen-Witwenrente erhalten.</p><p>Voraussetzung ist, dass die Ehe bzw. Lebenspartnerschaft bestand und der verstorbene Partner die <strong>allgemeine Wartezeit von fünf Jahren</strong> erfüllt hatte (bei Arbeitsunfall vorzeitig erfüllt). In der Regel muss die Ehe zudem mindestens ein Jahr bestanden haben, sonst wird eine Versorgungsehe vermutet. Die Rente wird <strong>nicht automatisch</strong> gezahlt, sondern muss bei der Deutschen Rentenversicherung beantragt werden. Wer nach dem 31.12.2001 geheiratet hat, fällt unter das <strong>neue Recht</strong> mit etwas niedrigeren Sätzen — die Details unterscheiden sich je nach Renten-Art deutlich, wie die folgenden Vergleiche zeigen.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Große und kleine Witwenrente im Vergleich',
        spalteA: 'Große Witwenrente',
        spalteB: 'Kleine Witwenrente',
        zeilen: [
          { kriterium: 'Voraussetzung', a: 'die hinterbliebene Person ist mindestens 47 Jahre alt, voll erwerbsgemindert oder erzieht ein Kind unter 18 Jahren', b: 'alle übrigen Fälle, in denen keine dieser Voraussetzungen erfüllt ist' },
          { kriterium: 'Höhe', a: '55 % (neues Recht) bzw. 60 % (altes Recht) der Rente des Verstorbenen', b: '25 % der Rente des Verstorbenen, unabhängig vom Recht' },
          { kriterium: 'Dauer', a: 'unbefristet, solange die Voraussetzungen erfüllt bleiben', b: 'im neuen Recht auf 24 Monate befristet, im alten Recht unbefristet' },
          { kriterium: 'Wechsel', a: 'bleibt bestehen, auch im Anschluss an eine vorherige kleine Witwenrente', b: 'Wechsel in die große Rente möglich, sobald deren Voraussetzungen eintreten (etwa mit 47 Jahren)' },
          { kriterium: 'Einkommensanrechnung', a: 'ja, nach § 97 SGB VI mit dem rentenwertgekoppelten Freibetrag', b: 'ja, nach genau denselben Regeln und Freibeträgen' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Neues und altes Recht: Wer fällt wohin?',
        spalteA: 'Neues Recht',
        spalteB: 'Altes Recht',
        zeilen: [
          { kriterium: 'Stichtag', a: 'Heirat ab dem 01.01.2002 oder beide Partner jünger als Baujahr 1962 — maßgeblich ist der spätere Zeitpunkt', b: 'Heirat vor 2002 und mindestens ein Partner vor 1962 geboren' },
          { kriterium: 'Große Witwenrente', a: '55 % der Rente des Verstorbenen', b: '60 % der Rente des Verstorbenen' },
          { kriterium: 'Kleine Witwenrente', a: 'auf 24 Monate befristet', b: 'unbefristet gezahlt' },
          { kriterium: 'Einkommensanrechnung', a: 'gilt unverändert über den rentenwertgekoppelten Freibetrag', b: 'gilt nach denselben Regeln' },
          { kriterium: 'Sterbevierteljahr', a: 'erste 3 Monate volle Rente des Verstorbenen, anrechnungsfrei', b: 'identisch — erste 3 Monate volle Rente, anrechnungsfrei' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: große Witwenrente, eigenes Netto 1.800 €, kein Kind',
        schritte: [
          { label: 'Grundanspruch (55 % von 1.500 € Rente des Verstorbenen)', formel: '1.500 € × 55 %', ergebnis: '825 €' },
          { label: 'Grundfreibetrag (26,4 × Rentenwert 42,52 €)', formel: '26,4 × 42,52 €', ergebnis: '1.122,53 €' },
          { label: 'Anrechenbares Einkommen', formel: '1.800 € − 1.122,53 €', ergebnis: '677,47 €' },
          { label: 'Abzug (40 % des anrechenbaren Einkommens)', formel: '677,47 € × 40 %', ergebnis: '270,99 €' },
          { label: 'Auszahlung pro Monat (ab 01.07.2026)', formel: '825 € − 270,99 €', ergebnis: '≈ 554 €' },
        ],
        fazit: 'Ab dem 1. Juli 2026 werden hier rund 554 € pro Monat ausgezahlt. Bis zum 30. Juni 2026 gilt der niedrigere Rentenwert 40,79 € (Freibetrag 1.076,86 €), wodurch sich ein etwas kleinerer Freibetrag und damit eine Auszahlung von rund 536 € ergibt. Der höhere Rentenwert ab Juli erhöht den Freibetrag und damit – etwas paradox – netto die Witwenrente, obwohl der Grundanspruch von 825 € unverändert bleibt. Der Rechner verwendet stets den am jeweiligen Tag geltenden Rentenwert und stellt deshalb ab dem 1. Juli 2026 automatisch auf den höheren Betrag um, ohne dass etwas zu tun ist.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Rentenwert steigt zum 1. Juli 2026',
        text: 'Zum 1. Juli 2026 steigt der aktuelle Rentenwert von 40,79 € auf 42,52 € (+4,24 %, Rentenwertbestimmungsverordnung 2026). Das wirkt sich direkt auf die Witwenrente aus, weil der Freibetrag der Einkommensanrechnung an den Rentenwert gekoppelt ist: Er steigt von 26,4 × 40,79 € = 1.076,86 € auf 26,4 × 42,52 € = 1.122,53 € pro Monat. Je Kind erhöht sich der Freibetrag zusätzlich von 5,6 × 40,79 € = 228,42 € auf 5,6 × 42,52 € = 238,11 €. Ein höherer Freibetrag bedeutet weniger anrechenbares Einkommen — und damit eine etwas höhere Auszahlung. Im Beispiel oben steigt die Rente dadurch von rund 536 € (bis 30.06.2026) auf rund 554 € (ab 01.07.2026). Der Grundanspruch von 825 € selbst bleibt unverändert; nur die geringere Anrechnung führt zur höheren Auszahlung. Der Rechner schaltet automatisch auf den jeweils geltenden Stand um.',
      },
      {
        typ: 'tabelle',
        titel: 'Einkommensanrechnung nach eigenem Netto (große Rente, kein Kind, ab 01.07.2026)',
        kopf: ['Eigenes Netto', 'Über Freibetrag (1.122,53 €)', 'Abzug (40 %)', 'Witwenrente / Monat'],
        zeilen: [
          ['0 €', '0 €', '0 €', '825 €'],
          ['1.000 €', '0 € (unter Freibetrag)', '0 €', '825 €'],
          ['1.500 €', '377,47 €', '150,99 €', '≈ 674 €'],
          ['1.800 €', '677,47 €', '270,99 €', '≈ 554 €'],
          ['2.500 €', '1.377,47 €', '550,99 €', '≈ 274 €'],
          ['3.000 €', '1.877,47 €', '750,99 €', '≈ 74 €'],
        ],
        fussnote: 'Solange das eigene Netto unter dem Freibetrag von 1.122,53 € liegt, wird die Witwenrente nicht gekürzt — die ersten beiden Tabellenzeilen zeigen das. Erst darüber werden 40 % des übersteigenden Betrags angerechnet. Bei diesem Beispiel (Grundanspruch 825 €) sinkt die große Witwenrente ab einem eigenen Nettoeinkommen von rund 3.185 € auf null. Mit Kindern verschiebt sich diese Grenze durch den höheren Freibetrag nach oben. Alle Werte mit dem Rentenwert 42,52 € (ab 01.07.2026) berechnet; bis 30.06.2026 fallen die Auszahlungen wegen des kleineren Freibetrags geringfügig niedriger aus.',
      },
      {
        typ: 'text',
        titel: 'Einkommensanrechnung nach § 97 SGB VI',
        html: `<p>Eigenes Einkommen der hinterbliebenen Person wird auf die Witwenrente angerechnet — aber nur, soweit es einen <strong>Freibetrag</strong> übersteigt. Der Grundfreibetrag beträgt das <strong>26,4-Fache des aktuellen Rentenwerts</strong>, je <strong>waisenrentenberechtigtem Kind</strong> unter 18 Jahren kommt das 5,6-Fache hinzu. Vom Einkommen oberhalb des Freibetrags werden <strong>40 Prozent</strong> abgezogen und von der Witwenrente abgesetzt — höchstens jedoch bis auf null. Während des Sterbevierteljahres findet diese Anrechnung noch nicht statt.</p><p>Als anrechenbares Einkommen zählen insbesondere <strong>eigene Renten, Erwerbseinkommen, Lohnersatzleistungen und Vermögenserträge</strong> wie Mieteinnahmen — und zwar als pauschaliertes Netto, das aus dem Brutto über gesetzliche Pauschalen ermittelt wird. <strong>Nicht</strong> angerechnet werden dagegen Kindergeld und der Grundrentenzuschlag. Weil der Freibetrag an den Rentenwert gekoppelt ist, profitieren Hinterbliebene automatisch von jeder Rentenanpassung — steigt der Rentenwert, steigt der Freibetrag und damit die ausgezahlte Rente. Ändert sich das eigene Einkommen dauerhaft, muss das der Rentenversicherung gemeldet werden; sie prüft das anrechenbare Einkommen einmal jährlich neu. Wer die eigene Rente als Teil dieses Einkommens grob schätzen will, kann das mit dem <a href="/finanzen/rentenrechner">Rentenrechner</a> tun.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Sterbevierteljahr: erste 3 Monate volle Rente',
        text: 'In den ersten drei Kalendermonaten nach dem Todesfall — dem sogenannten Sterbevierteljahr nach § 67 SGB VI — wird die volle Rente des Verstorbenen weitergezahlt, also 100 % und ganz ohne Einkommensanrechnung. Bei einer Rente des Verstorbenen von 1.500 € sind das 3 × 1.500 € = 4.500 € für das erste Vierteljahr. Erst ab dem vierten Monat greift die reguläre Berechnung mit 55 % bzw. 25 % und der Einkommensanrechnung — die Auszahlung fällt dann deutlich, was viele Hinterbliebene überrascht. Die Deutsche Rentenversicherung zahlt das Sterbevierteljahr auf Antrag oft als Vorschuss in einer Summe aus, damit die finanzielle Umstellung leichter fällt. Den Vorschuss kann man unmittelbar nach dem Todesfall direkt bei der Rentenstelle oder über eine Niederlassung der Deutschen Post beantragen, noch bevor der eigentliche Rentenantrag vollständig bearbeitet ist.',
      },
      {
        typ: 'vergleich',
        titel: 'Wie Kinder die Auszahlung erhöhen (gleicher Fall, ab 01.07.2026)',
        spalteA: 'Ohne Kind',
        spalteB: 'Mit 2 Kindern unter 18',
        zeilen: [
          { kriterium: 'Grundfreibetrag', a: '1.122,53 € (26,4 × Rentenwert 42,52 €)', b: '1.122,53 € (derselbe Grundfreibetrag)' },
          { kriterium: 'Kinder-Zuschlag', a: 'kein Zuschlag, da kein Kind unter 18', b: '+ 476,22 € (2 × 5,6 × 42,52 € für zwei Kinder)' },
          { kriterium: 'Freibetrag gesamt', a: '1.122,53 €', b: '1.598,75 € — deutlich höher' },
          { kriterium: 'Anrechenbares Einkommen (bei 1.800 € Netto)', a: '677,47 € über dem Freibetrag', b: 'nur 201,25 € über dem Freibetrag' },
          { kriterium: 'Auszahlung / Monat', a: '≈ 554 € nach Anrechnung', b: '≈ 745 € — rund 191 € mehr durch den Kinder-Zuschlag' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Witwenrente beantragen — Schritt für Schritt',
        punkte: [
          'Den Antrag bei der Deutschen Rentenversicherung stellen — die Rente wird nicht automatisch gezahlt.',
          'Den Sterbevierteljahr-Vorschuss frühzeitig beantragen (bei der Rentenstelle oder über die Post), um die ersten Monate finanziell zu überbrücken.',
          'Innerhalb von 12 Monaten nach dem Todesfall beantragen — dann wird rückwirkend ab dem Todestag gezahlt; bei späteren Anträgen höchstens 12 Monate rückwirkend.',
          'Unterlagen bereithalten: Sterbeurkunde, Heiratsurkunde bzw. Lebenspartnerschaftsurkunde, Versicherungsverlauf und Rentenbescheid des Verstorbenen, eigene Einkommensnachweise.',
          'Eigenes Einkommen korrekt angeben — es bestimmt die Anrechnung; dauerhafte Änderungen (z. B. neue Erwerbstätigkeit oder Renteneintritt) der Rentenversicherung melden, da sie das anrechenbare Einkommen jährlich überprüft.',
          'Die Steuerpflicht beachten: Die Witwenrente unterliegt wie die eigene Rente der nachgelagerten Besteuerung mit über die Jahre steigendem Besteuerungsanteil — bei höherem Gesamteinkommen kann eine Steuererklärung erforderlich werden.',
          'Bei Wiederheirat erlischt der Anspruch; stattdessen wird eine Abfindung in Höhe von 24 Monatsrenten gezahlt — diesen Sonderfall vorab einplanen.',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Witwenrente 2026 auf einen Blick',
        werte: [
          { label: 'Große Witwenrente', wert: '55 % / 60 %', hinweis: 'neues / altes Recht der Rente des Verstorbenen (§ 46 SGB VI)' },
          { label: 'Kleine Witwenrente', wert: '25 %', hinweis: 'im neuen Recht auf max. 24 Monate befristet' },
          { label: 'Einkommensanrechnung', wert: '40 %', hinweis: 'des pauschalierten Nettos über dem Freibetrag (§ 97 SGB VI)' },
          { label: 'Grundfreibetrag', wert: '26,4 × Rentenwert', hinweis: '1.076,86 € bis 30.06. / 1.122,53 € ab 01.07.2026' },
          { label: 'Rentenwert 2026', wert: '40,79 € → 42,52 €', hinweis: 'Anpassung zum 01.07.2026 (+4,24 %, § 68 SGB VI)' },
          { label: 'Sterbevierteljahr', wert: '3 Monate', hinweis: 'volle Rente des Verstorbenen, ganz ohne Einkommensanrechnung' },
        ],
      },
      {
        typ: 'text',
        titel: 'Die Witwenrente deckt nur einen Teil — eigene Vorsorge bleibt wichtig',
        html: `<p>Die Witwenrente ersetzt mit 55 % (oder 25 %) der Verstorbenen-Rente nur einen <strong>Teil</strong> des weggefallenen Einkommens, und die Einkommensanrechnung kann sie bei eigenem Verdienst weiter schmälern — bis hin zu null. Gerade bei jüngeren Hinterbliebenen mit eigenem Einkommen bleibt deshalb oft eine spürbare Lücke, zumal die kleine Witwenrente im neuen Recht nach zwei Jahren ohnehin endet. Eine eigene <strong>Altersvorsorge</strong> und eine ausreichende Absicherung gegen den Todesfall (etwa eine Risikolebensversicherung) sind daher wichtig, um nicht allein auf die Hinterbliebenenrente angewiesen zu sein.</p><p>Reicht die Witwenrente nicht aus, kann ergänzend <a href="/finanzen/buergergeld-rechner">Grundsicherung</a> im Alter und bei Erwerbsminderung in Betracht kommen, die nach denselben Regeln berechnet wird. Um Ihr verfügbares Netto als Ausgangsbasis der Anrechnung einzuschätzen, hilft der <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>. Beachten Sie außerdem, dass die Witwenrente wie die eigene Rente der Steuerpflicht unterliegt — je nach übrigem Einkommen kann eine Steuererklärung nötig werden. Dieser Rechner liefert eine unverbindliche Orientierung und ersetzt keine Rechts- oder Rentenberatung; verbindlich ist allein der Bescheid der Deutschen Rentenversicherung.</p>`,
      },
    ],
    faq: [
      { frage: 'Wie hoch ist die Witwenrente?', antwort: 'Die große Witwenrente beträgt 55 % (neues Recht, Heirat ab 2002) bzw. 60 % (altes Recht) der Rente des Verstorbenen. Die kleine Witwenrente beträgt 25 % und ist im neuen Recht auf 24 Monate befristet. In den ersten 3 Monaten nach dem Todesfall wird im Sterbevierteljahr die volle Rente des Verstorbenen gezahlt.' },
      { frage: 'Was ist der Unterschied zwischen großer und kleiner Witwenrente?', antwort: 'Die große Witwenrente wird gezahlt, wenn die hinterbliebene Person mindestens 47 Jahre alt ist, ein Kind unter 18 erzieht oder voll erwerbsgemindert ist. Sie wird unbefristet gezahlt. Die kleine Witwenrente gilt für alle anderen Fälle, beträgt nur 25 % und ist im neuen Recht auf 2 Jahre befristet.' },
      { frage: 'Wie funktioniert die Einkommensanrechnung?', antwort: 'Eigenes Einkommen über dem Freibetrag (ca. 1.123 € plus 238 € pro Kind, Stand ab 01.07.2026) wird zu 40 % auf die Witwenrente angerechnet. Beispiel: Bei 1.800 € Netto und 0 Kindern sind 677 € anrechenbar, davon 40 % = 271 € Abzug. Die Witwenrente wird um diesen Betrag gekürzt, mindestens aber auf 0 €.' },
      { frage: 'Was ist das Sterbevierteljahr?', antwort: 'In den ersten 3 Monaten nach dem Todesfall erhält die Hinterbliebene die volle Rente des Verstorbenen (100 %), ohne Einkommensanrechnung. Das Sterbevierteljahr soll helfen, die finanzielle Umstellung zu bewältigen. Ab dem 4. Monat gelten dann die regulären 55 % bzw. 25 % mit Einkommensanrechnung.' },
      { frage: 'Was passiert bei Wiederheirat?', antwort: 'Bei Wiederheirat erlischt der Anspruch auf die Witwenrente. Als Einmalzahlung werden 24 Monatsrenten als Witwenrentenabfindung gezahlt. Wird die neue Ehe geschieden oder der neue Partner stirbt, kann die frühere Witwenrente als wiederauflebende Rente neu beantragt werden.' },
      { frage: 'Muss ich die Witwenrente beantragen?', antwort: 'Ja, die Witwenrente wird nicht automatisch ausgezahlt. Sie muss bei der Deutschen Rentenversicherung beantragt werden — am besten innerhalb von 12 Monaten nach dem Todesfall, dann wird rückwirkend ab dem Todestag gezahlt. Bei späteren Anträgen gibt es maximal 12 Monate Rückzahlung.' },
    ],
    quellen: [
      { titel: '§ 46 SGB VI — Witwenrente und Witwerrente', url: 'https://www.gesetze-im-internet.de/sgb_6/__46.html', hinweis: 'große Witwenrente 55 % / 60 %, kleine 25 % (24 Monate im neuen Recht); Voraussetzungen.' },
      { titel: '§ 97 SGB VI — Einkommensanrechnung auf Renten wegen Todes', url: 'https://www.gesetze-im-internet.de/sgb_6/__97.html', hinweis: 'Freibetrag 26,4 × Rentenwert (+ 5,6 × je Kind); 40 % des übersteigenden Nettoeinkommens.' },
      { titel: '§ 67 SGB VI — Rentenartfaktoren (Sterbevierteljahr-Kontext)', url: 'https://www.gesetze-im-internet.de/sgb_6/__67.html', hinweis: 'erste 3 Monate volle Rente des Verstorbenen, anrechnungsfrei.' },
      { titel: 'Bundesregierung — Rentenanpassung 2026', url: 'https://www.bundesregierung.de/breg-de/aktuelles/rentenanpassung-2026-2337000', hinweis: 'aktueller Rentenwert steigt zum 01.07.2026 von 40,79 € auf 42,52 € (+4,24 %).' },
    ],
  },
  {
    slug: 'kurzarbeitergeld-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Kurzarbeitergeld-Rechner',
    beschreibung: 'Kurzarbeitergeld berechnen: KuG-Höhe basierend auf Ihrem Gehalt und der Arbeitszeitreduzierung.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Kurzarbeitergeld 2026 — KuG-Höhe & Dauer',
    metaDescription: 'Kurzarbeitergeld kostenlos berechnen: 60 % bzw. 67 % der Nettoentgeltdifferenz — mit Soll-/Ist-Vergleich und Verlustanzeige.',
    keywords: ['kurzarbeitergeld rechner', 'kug rechner', 'kurzarbeitergeld berechnen', 'kurzarbeit rechner', 'nettoentgeltdifferenz', 'kug höhe', 'kurzarbeit 60 prozent', 'kurzarbeit 67 prozent'],
    icon: '⏱️',
    beispiel: 'Soll-Brutto 3.500 €, Ist-Brutto 1.750 € (50 % Kurzarbeit), Steuerklasse I, kein Kind → pauschaliertes Netto 2.388,42 € aus 3.500 € und 1.359,92 € aus 1.760 € (auf 20 € gerundet) → Differenz 1.028,50 € → KuG 60 % = 617,10 €/Monat → Gesamteinkommen 1.942,14 € (echtes Ist-Netto 1.325,04 € plus KuG) statt 2.333,25 €, Verlust 391,11 €.',
    // W19-Goldstandard (YMYL): kurzarbeitergeld-rechner auf volle Tiefe (12 Bausteine,
    // ~1.560 W), Leitformat „beispielrechnung" (3× dominant). SSOT ist die Component
    // W168: SSOT ist lib/berechnungen/kurzarbeitergeld.ts. KuG = Differenz der pauschalierten
    // Nettobeträge × 60 %/67 % (§ 105 SGB III); pauschaliertes Netto = Entgelt (auf 20 € gerundet,
    // § 106 Abs. 1 Satz 5) − 20 % SV-Pauschale − Lohnsteuer − Soli, ohne Kirchensteuer (§ 153 Abs. 1).
    // Vorher 21 % Pauschale (gilt nur bis 2018), Kirchensteuer abgezogen, Soli und Rundung fehlten.
    // Gesamteinkommen = echtes Netto aus dem Ist-Brutto (berechneBruttoNetto, SV-Zone nach dem
    // Soll-Entgelt) + KuG. Beispielwerte StKl I, 2026: pauschal 2.388,42 / 1.359,92, Diff 1.028,50,
    // KuG 617,10, echtes Netto 2.333,25 / 1.325,04, Gesamt 1.942,14, Verlust 391,11.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Kurzarbeitergeld: Lohnersatz statt Kündigung',
        html: `<p>Das <strong>Kurzarbeitergeld (KuG)</strong> ist eine Entgeltersatzleistung der <strong>Agentur für Arbeit</strong> nach § 95 SGB III. Es greift, wenn ein Betrieb wegen eines <strong>erheblichen, vorübergehenden Arbeitsausfalls</strong> — etwa durch Auftragsrückgang, Lieferengpässe oder eine wirtschaftliche Krise — die Arbeitszeit reduzieren muss. Statt zu kündigen, meldet der Arbeitgeber Kurzarbeit an: Die Beschäftigten arbeiten weniger Stunden, erhalten entsprechend weniger Gehalt, und das KuG gleicht einen Teil des Lohnausfalls aus. Der Arbeitsausfall muss vorübergehend und unvermeidbar sein und bei der Agentur angezeigt werden (§§ 95–99 SGB III).</p><p>Der Zweck ist also <strong>Arbeitsplatzsicherung</strong> in der Krise — das Beschäftigungsverhältnis bleibt bestehen, und nach Ende der Kurzarbeit wird normal weitergearbeitet. Darin liegt der entscheidende Unterschied zum <strong>Arbeitslosengeld</strong>, das erst nach einem Jobverlust gezahlt wird. Den Antrag stellt allein der Arbeitgeber bei der Agentur für Arbeit; die Beschäftigten müssen selbst nichts unternehmen und bekommen das KuG zusammen mit dem reduzierten Gehalt über die normale Lohnabrechnung ausgezahlt. Anspruch haben grundsätzlich alle sozialversicherungspflichtig Beschäftigten, deren Arbeitszeit vom Ausfall betroffen ist.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 50 % Kurzarbeit (Steuerklasse I, kein Kind)',
        schritte: [
          { label: 'Pauschaliertes Netto aus 3.500 € Soll-Entgelt', formel: '3.500 € − 20 % SV-Pauschale − Lohnsteuer', ergebnis: '2.388,42 €' },
          { label: 'Pauschaliertes Netto aus dem Ist-Entgelt', formel: '1.750 € → 1.760 € (auf 20 € gerundet) − 20 % − Lohnsteuer', ergebnis: '1.359,92 €' },
          { label: 'Nettoentgeltdifferenz', formel: '2.388,42 € − 1.359,92 €', ergebnis: '1.028,50 €' },
          { label: 'Kurzarbeitergeld (60 % ohne Kind)', formel: '1.028,50 € × 60 %', ergebnis: '617,10 €' },
          { label: 'Gesamteinkommen', formel: '1.325,04 € echtes Netto aus 1.750 € + 617,10 € KuG', ergebnis: '1.942,14 €' },
          { label: 'Verlust gegenüber normalem Netto', formel: '2.333,25 € − 1.942,14 €', ergebnis: '−391,11 € (16,8 %)' },
        ],
        fazit: 'Das KuG bemisst sich an der Differenz zweier pauschalierter Nettobeträge, nicht am Brutto und nicht am eigenen Netto. Bei 50 % Kurzarbeit bleiben rund 1.942 € statt 2.333 € — gut 83 % des gewohnten Nettos. Die 60 % wirken nur auf die Differenz, deshalb fällt der tatsächliche Verlust mit knapp 17 % geringer aus, als die „50 % weniger arbeiten" vermuten lassen. Genau diese Werte zeigt der Rechner für Ihr eigenes Soll- und Ist-Brutto an, sodass Sie den verbleibenden monatlichen Spielraum realistisch einschätzen können.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: '60 % oder 67 %? Es hängt am Kind',
        text: 'Der Prozentsatz auf die Nettoentgeltdifferenz richtet sich danach, ob ein Kind berücksichtigt wird: 60 % ohne Kind, 67 % mit mindestens einem Kind auf der Lohnsteuerkarte (Kinderfreibetrag). Maßgeblich ist der Eintrag auf den elektronischen Lohnsteuerabzugsmerkmalen (ELStAM) — nicht allein das tatsächliche Vorhandensein eines Kindes im Haushalt. Wer ein Kind hat, aber keinen Freibetrag hinterlegt, sollte das vor der Kurzarbeit prüfen. Bei verheirateten Paaren kann der Kinderfreibetrag zwischen beiden Partnern aufgeteilt sein, sodass beide den erhöhten Satz von 67 % erhalten. Die 7 Prozentpunkte Unterschied wirken nur auf die Differenz, machen aber über mehrere Monate Kurzarbeit eine spürbare Summe aus.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Dasselbe Beispiel mit Kind (67 % statt 60 %)',
        schritte: [
          { label: 'Nettoentgeltdifferenz (wie oben, Kinder zählen hier nicht)', formel: '2.388,42 € − 1.359,92 €', ergebnis: '1.028,50 €' },
          { label: 'Kurzarbeitergeld (67 % mit Kind)', formel: '1.028,50 € × 67 %', ergebnis: '689,10 €' },
          { label: 'Gesamteinkommen', formel: '1.333,46 € echtes Netto aus 1.750 € (ohne PV-Zuschlag) + 689,10 € KuG', ergebnis: '2.022,56 €' },
          { label: 'Verlust gegenüber normalem Netto', formel: '2.348,17 € − 2.022,56 €', ergebnis: '−325,61 € (13,9 %)' },
        ],
        fazit: 'Bei identischem Gehalt und Ausfall, aber mit Kind, steigt das KuG von 617,10 € auf 689,10 € — der Verlust sinkt von knapp 17 % auf knapp 14 %. Allein der höhere Satz bringt hier 72 € mehr pro Monat; dazu kommt, dass Eltern keinen Zuschlag zur Pflegeversicherung zahlen. Über zwölf Monate Kurzarbeit summiert sich der Unterschied beim KuG auf 864 €, weshalb ein korrekt hinterlegter Kinderfreibetrag auf der Lohnsteuerkarte hier bares Geld wert ist und vor Beginn der Kurzarbeit geprüft werden sollte.',
      },
      {
        typ: 'tabelle',
        titel: 'Kurzarbeitergeld nach Ausfall-Grad (Soll-Brutto 3.500 €, StKl I, ohne Kind)',
        kopf: ['Arbeitsausfall', 'Ist-Netto', 'KuG (60 %)', 'Gesamteinkommen', 'Verlust'],
        zeilen: [
          ['25 %', '≈ 1.841 €', '305 €', '≈ 2.146 €', '−187 € (8,0 %)'],
          ['50 %', '≈ 1.325 €', '617 €', '≈ 1.942 €', '−391 € (16,8 %)'],
          ['75 %', '≈ 685 €', '1.011 €', '≈ 1.695 €', '−638 € (27,3 %)'],
          ['100 % (Kurzarbeit Null)', '0 €', '1.433 €', '≈ 1.433 €', '−900 € (38,6 %)'],
        ],
        fussnote: 'Je höher der Arbeitsausfall, desto größer die Netto-Entgeltdifferenz und damit das KuG — der prozentuale Einkommensverlust wächst aber überproportional, weil das KuG nur 60 % der Differenz ersetzt. Bei „Kurzarbeit Null" (100 % Ausfall) entfällt das Ist-Netto vollständig, das KuG ersetzt dann 60 % des pauschalierten Soll-Nettos. Ist-Netto ist das echte Netto aus dem reduzierten Brutto; das KuG kommt aus der Differenz der pauschalierten Nettobeträge (20 % SV-Pauschale, Lohnsteuer, Soli; Entgelte auf 20 € gerundet, § 106 und § 153 SGB III). Werte mit der Rechner-Logik berechnet, Stand 2026.',
      },
      {
        typ: 'text',
        titel: 'Wie das pauschalierte Netto bestimmt wird',
        html: `<p>Für das KuG zählt nicht das individuell exakte Netto, sondern ein <strong>pauschaliertes Netto</strong> nach § 153 SGB III. Soll- und Ist-Entgelt werden zuerst auf den nächsten durch 20 teilbaren Euro-Betrag gerundet (§ 106 Abs. 1 SGB III), dann um eine <strong>Sozialversicherungspauschale von 20 %</strong>, die <strong>Lohnsteuer</strong> nach dem Programmablaufplan 2026 und den Solidaritätszuschlag gekürzt. Kirchensteuer und Kinderfreibeträge spielen dabei keine Rolle. Soll- und Ist-Netto entstehen so aus demselben Verfahren, nur mit unterschiedlichem Brutto — das ist der Grund, warum dieser Rechner sowohl das volle Gehalt als auch das reduzierte Gehalt abfragt. Was am Monatsende auf dem Konto ankommt, ist dagegen Ihr echtes Netto aus dem Ist-Entgelt plus das KuG; der Rechner zeigt beides getrennt.</p><p>Weil die Lohnsteuer von der <strong>Steuerklasse</strong> abhängt, beeinflusst diese auch die Höhe des KuG: Eine günstigere Steuerklasse bedeutet ein höheres Netto und damit eine größere Differenz, auf die die 60 bzw. 67 % wirken. Maßgeblich ist die jeweils eingetragene Steuerklasse; die Sonderregeln zum Steuerklassenwechsel, die beim Arbeitslosengeld gelten, sind beim KuG ausdrücklich ausgenommen (§ 106 Abs. 1 Satz 6 SGB III). Aus dem gleichen Grund variiert das KuG zweier Kolleg:innen mit identischem Brutto, wenn sie unterschiedliche Steuerklassen haben. Das eigene Nettogehalt als Ausgangsbasis lässt sich mit dem <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a> bestimmen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Einfluss der Steuerklasse (Soll 3.500 € / Ist 1.750 €, ohne Kind)',
        schritte: [
          { label: 'Steuerklasse I — KuG aus Differenz 1.028,50 €', formel: '1.028,50 € × 60 %', ergebnis: '617,10 €' },
          { label: 'Steuerklasse III — höheres Netto, Differenz 1.277,50 €', formel: '1.277,50 € × 60 %', ergebnis: '766,50 €' },
          { label: 'Steuerklasse V — niedrigeres Netto, Differenz 826,08 €', formel: '826,08 € × 60 %', ergebnis: '495,65 €' },
        ],
        fazit: 'Bei gleichem Brutto und gleichem Ausfall schwankt das KuG je nach Steuerklasse erheblich — von 495,65 € (StKl V) über 617,10 € (StKl I) bis 766,50 € (StKl III). Grund ist die unterschiedlich hohe Lohnsteuer, die das pauschalierte Netto und damit die Differenz verändert. Bei Ehepaaren lohnt deshalb ein Blick auf die Steuerklassen-Kombination. Das KuG selbst ist steuerfrei und wird nicht nachträglich verrechnet; über den Progressionsvorbehalt erhöht es aber den Steuersatz auf die übrigen Einkünfte des Jahres.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Progressionsvorbehalt: steuerfrei, aber nicht folgenlos',
        text: 'Kurzarbeitergeld ist steuerfrei, unterliegt jedoch dem Progressionsvorbehalt (§ 32b EStG): Das Finanzamt rechnet das KuG dem zu versteuernden Einkommen rechnerisch hinzu, um Ihren persönlichen Steuersatz zu bestimmen, besteuert es aber nicht direkt. Dieser höhere Steuersatz gilt dann für Ihre übrigen Einkünfte — etwa das Gehalt vor und nach der Kurzarbeit. Dadurch kann es zu einer Steuer-Nachzahlung kommen, obwohl das KuG selbst steuerfrei war. Der Arbeitgeber bescheinigt das gezahlte KuG in der Lohnsteuerbescheinigung und meldet es an das Finanzamt. Wer im Kalenderjahr mehr als 410 € an Lohnersatzleistungen bezieht, muss zwingend eine Einkommensteuererklärung abgeben. Legen Sie bei längerer Kurzarbeit am besten von Anfang an einen Teil für die mögliche Nachzahlung zurück, damit sie Sie nicht überrascht.',
      },
      {
        typ: 'vergleich',
        titel: 'Kurzarbeitergeld und Arbeitslosengeld I im Vergleich',
        spalteA: 'Kurzarbeitergeld',
        spalteB: 'Arbeitslosengeld I',
        zeilen: [
          { kriterium: 'Beschäftigung', a: 'das Arbeitsverhältnis bleibt während der Kurzarbeit voll bestehen', b: 'das Arbeitsverhältnis ist beendet, die Person ist arbeitslos' },
          { kriterium: 'Auslöser', a: 'vorübergehender, unvermeidbarer Arbeitsausfall im Betrieb', b: 'Verlust des Arbeitsplatzes (Kündigung, Aufhebung, Befristungsende)' },
          { kriterium: 'Höhe', a: '60 % / 67 % der Netto-Entgeltdifferenz (Soll minus Ist)', b: '60 % / 67 % des pauschalierten Vollzeit-Nettos aus dem Bemessungszeitraum' },
          { kriterium: 'Bemessung', a: 'aus Soll-Netto minus Ist-Netto des aktuellen Monats', b: 'aus dem letzten regulären Normalgehalt, nicht dem reduzierten Kurzarbeits-Gehalt (§ 151 SGB III)' },
          { kriterium: 'Antrag', a: 'der Arbeitgeber meldet die Kurzarbeit bei der Agentur an', b: 'die betroffene Person meldet sich selbst arbeitslos und stellt den Antrag' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Kurzarbeit aus Arbeitnehmer-Sicht: worauf achten',
        punkte: [
          'Der Arbeitgeber zeigt den erheblichen Arbeitsausfall bei der Agentur für Arbeit an — als Beschäftigte:r müssen Sie selbst keinen Antrag stellen, sollten aber die Kurzarbeits-Vereinbarung (oft über Betriebsvereinbarung oder Zusatz zum Arbeitsvertrag) kennen.',
          'Die KuG-Abrechnung auf der monatlichen Gehaltsabrechnung prüfen: Soll-Netto, Ist-Netto, Nettoentgeltdifferenz und Prozentsatz (60 oder 67 %) sollten nachvollziehbar ausgewiesen sein.',
          'Den Kind-Eintrag auf den elektronischen Lohnsteuerabzugsmerkmalen kontrollieren — er entscheidet über den Satz von 60 % oder 67 % und sollte vor Beginn der Kurzarbeit korrekt hinterlegt sein.',
          'Eine mögliche Steuer-Nachzahlung durch den Progressionsvorbehalt einplanen, eine Rücklage bilden und die Pflicht zur Steuererklärung ab 410 € Lohnersatz im Jahr beachten.',
          'Bei einem neuen Nebenjob während der Kurzarbeit aufpassen: Er wird voll auf das KuG angerechnet und mindert es; ein bereits vor der Kurzarbeit bestehender Nebenjob bleibt dagegen anrechnungsfrei.',
          'Geförderte Weiterbildung während der Kurzarbeit prüfen (§ 82 SGB III) — bei bestimmten Qualifizierungen gibt es Zuschüsse zusätzlich zum KuG, und die Zeit ist sinnvoll genutzt.',
        ],
      },
      {
        typ: 'statistik',
        titel: 'Kurzarbeitergeld 2026 auf einen Blick',
        werte: [
          { label: 'Satz ohne Kind', wert: '60 %', hinweis: 'der Netto-Entgeltdifferenz nach § 105 SGB III' },
          { label: 'Satz mit Kind', wert: '67 %', hinweis: 'mind. ein Kind auf der Lohnsteuerkarte (ELStAM)' },
          // W183: vorher „Regel-Bezugsdauer bis 12 Monate … (Corona bis 24)“ — 2026 gilt die 4. KugBeV.
          { label: 'Bezugsdauer 2026', wert: 'bis 24 Monate', hinweis: '4. KugBeV, längstens bis 31.12.2026; regulär 12 Monate (§ 104 SGB III)' },
          { label: 'Bemessungsgrundlage', wert: 'Soll-Netto − Ist-Netto', hinweis: 'die Differenz der Nettobeträge, nicht das Brutto' },
          { label: 'Sozialversicherung', wert: 'bleibt bestehen', hinweis: 'Beiträge auf 80 % des Ausfalls trägt der Arbeitgeber allein' },
          { label: 'Steuererklärungs-Pflicht ab', wert: '410 €/Jahr', hinweis: 'Lohnersatz mit Progressionsvorbehalt (§ 32b EStG)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Kurzarbeit federt ab — ersetzt aber nicht das volle Gehalt',
        html: `<p>Kurzarbeitergeld sichert den Arbeitsplatz und einen großen Teil des Einkommens, gleicht den Verdienstausfall aber <strong>nicht vollständig</strong> aus — je nach Ausfall-Grad bleibt eine Lücke von rund 8 bis 39 Prozent. Wer laufende Fixkosten wie Miete oder Kreditraten hat, sollte diese Lücke früh kennen. Ein wichtiger Vorteil bleibt dabei im Hintergrund erhalten: Die <strong>Sozialversicherung</strong> läuft weiter: Für den Ausfall gelten 80 % des Unterschieds zwischen Soll- und Ist-Entgelt als beitragspflichtig, und diese Beiträge zur Kranken-, Pflege- und Rentenversicherung trägt der Arbeitgeber allein (§ 163 Abs. 6 und § 168 Abs. 1 Nr. 1a SGB VI, § 232a Abs. 2 SGB V). Der Krankenversicherungsschutz bleibt bestehen, die <strong>Rentenlücke ist klein</strong> (für 20 % des Ausfalls entstehen keine Rentenpunkte), und auch der spätere Arbeitslosengeld-Anspruch bleibt geschützt.</p><p>Ihr eigenes <a href="/finanzen/brutto-netto-rechner">Nettogehalt</a> zeigt der Brutto-Netto-Rechner; für die Höhe des KuG zählt aber nicht dieses Netto, sondern das pauschalierte. Folgt nach der Kurzarbeit doch eine Kündigung, wird das <a href="/finanzen/arbeitslosengeld-rechner">Arbeitslosengeld</a> aus dem vollen Normalgehalt berechnet, nicht aus dem reduzierten Kurzarbeits-Gehalt (§ 151 SGB III) — Kurzarbeit wird so nicht zum Nachteil. Sinnvoll ist außerdem ein finanzieller Puffer, der die Monate mit reduziertem Einkommen überbrückt. Dieser Rechner liefert eine unverbindliche Orientierung und ersetzt keine Sozial- oder Steuerberatung; verbindlich ist die Abrechnung der Agentur für Arbeit.</p>`,
      },
    ],
    faq: [
      { frage: 'Wie hoch ist das Kurzarbeitergeld?', antwort: 'Das KuG beträgt 60 % der Nettoentgeltdifferenz (Soll-Netto minus Ist-Netto). Mit mindestens einem Kind auf der Lohnsteuerkarte sind es 67 %. Die Berechnung erfolgt pauschaliert nach der KuG-Tabelle der Agentur für Arbeit — maßgeblich ist die Differenz zwischen pauschaliertem Soll-Netto und Ist-Netto.' },
      // W183: vorher „In wirtschaftlichen Ausnahmesituationen (z. B. während Corona) kann … verlängern“ — die Verlängerung gilt 2026 bereits.
      { frage: 'Wie lange wird Kurzarbeitergeld gezahlt?', antwort: 'Die Regelbezugsdauer beträgt 12 Monate (§ 104 SGB III). Für 2026 hat die Bundesregierung sie per Verordnung auf bis zu 24 Monate verlängert: Die Vierte Kurzarbeitergeldbezugsdauerverordnung (4. KugBeV) gilt vom 01.01. bis 31.12.2026, gezahlt wird längstens bis zum 31.12.2026. Ab 2027 gelten wieder 12 Monate, sofern die Bundesregierung nicht erneut verlängert. Nach Ablauf läuft das Arbeitsverhältnis normal weiter oder es folgt regulär ALG I.' },
      { frage: 'Muss ich Kurzarbeitergeld selbst beantragen?', antwort: 'Nein — Kurzarbeit wird vom Arbeitgeber bei der Agentur für Arbeit angemeldet und beantragt. Sie als Beschäftigte müssen nichts tun. Der Arbeitgeber rechnet das KuG zusammen mit dem reduzierten Gehalt ab und zahlt es Ihnen aus. Die Agentur für Arbeit erstattet dem Arbeitgeber den Betrag.' },
      { frage: 'Was passiert mit den Sozialversicherungsbeiträgen?', antwort: 'Der Versicherungsschutz bleibt bestehen. Auf das reduzierte Ist-Entgelt zahlen Sie wie gewohnt Ihren Anteil. Für den Ausfall gelten 80 % des Unterschieds zwischen Soll- und Ist-Entgelt als beitragspflichtig; diese Beiträge zur Kranken-, Pflege- und Rentenversicherung trägt der Arbeitgeber allein (§ 163 Abs. 6 und § 168 Abs. 1 Nr. 1a SGB VI, § 232a Abs. 2 SGB V). Auf das Kurzarbeitergeld selbst fallen keine Abzüge an. Die spätere Rente fällt nur wenig niedriger aus, weil für 20 % des Ausfalls keine Rentenpunkte entstehen.' },
      { frage: 'Bekomme ich nach Kurzarbeit mehr Arbeitslosengeld?', antwort: 'Ja — falls Sie nach Ende der Kurzarbeit doch gekündigt werden und ALG I beantragen, wird das ALG aus Ihrem letzten Normalgehalt berechnet, nicht aus dem reduzierten Kurzarbeits-Gehalt. Das ist in § 151 SGB III geregelt und soll Kurzarbeit nicht zum Nachteil werden lassen.' },
      { frage: 'Kann ich während der Kurzarbeit nebenher arbeiten?', antwort: 'Ein bereits vor der Kurzarbeit bestehender Nebenjob bleibt anrechnungsfrei. Ein neuer Nebenjob während der Kurzarbeit wird dagegen voll auf das KuG angerechnet und mindert es entsprechend. Besser: Nutzen Sie die Zeit für eine geförderte Weiterbildung nach § 82 SGB III.' },
    ],
    quellen: [
      { titel: '§ 95 SGB III — Anspruch auf Kurzarbeitergeld', url: 'https://www.gesetze-im-internet.de/sgb_3/__95.html', hinweis: 'erheblicher, vorübergehender Arbeitsausfall mit Entgeltausfall; betriebliche Voraussetzungen.' },
      { titel: '§ 105 SGB III — Höhe des Kurzarbeitergeldes', url: 'https://www.gesetze-im-internet.de/sgb_3/__105.html', hinweis: '60 % bzw. 67 % der Nettoentgeltdifferenz (Soll-Netto − Ist-Netto).' },
      { titel: '§ 106 SGB III — Nettoentgeltdifferenz', url: 'https://www.gesetze-im-internet.de/sgb_3/__106.html', hinweis: 'Soll- und Ist-Entgelt, Rundung auf 20 €, pauschaliertes Netto nach § 153.' },
      { titel: '§ 153 SGB III — Leistungsentgelt', url: 'https://www.gesetze-im-internet.de/sgb_3/__153.html', hinweis: 'Sozialversicherungspauschale 20 %, Lohnsteuer und Solidaritätszuschlag, keine Kirchensteuer.' },
      { titel: '§ 104 SGB III — Bezugsdauer', url: 'https://www.gesetze-im-internet.de/sgb_3/__104.html', hinweis: 'Regelbezugsdauer bis 12 Monate, per Rechtsverordnung verlängerbar.' },
      // W183: Quelle zur Verlängerung 2026 ergänzt.
      { titel: 'Vierte Kurzarbeitergeldbezugsdauerverordnung (4. KugBeV)', url: 'https://www.gesetze-im-internet.de/kugbev_4/BJNR1520A0025.html', hinweis: 'Bezugsdauer bis zu 24 Monate, längstens bis 31.12.2026 (BGBl. 2025 I Nr. 338).' },
      { titel: '§ 32b EStG — Progressionsvorbehalt', url: 'https://www.gesetze-im-internet.de/estg/__32b.html', hinweis: 'KuG ist steuerfrei, erhöht aber den Steuersatz auf die übrigen Einkünfte.' },
    ],
  },
  {
    slug: 'riester-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Riester-Rechner',
    beschreibung: 'Riester-Rente berechnen: Zulage, Eigenbeitrag, Steuerersparnis und ob sich Riestern für Sie lohnt.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Riester-Rechner 2026 — Zulage & Steuer',
    metaDescription: 'Riester-Rente kostenlos berechnen: Grundzulage, Kinderzulage, optimaler Eigenbeitrag und Steuerersparnis mit Günstigerprüfung.',
    keywords: ['riester rechner', 'riester rente berechnen', 'riester zulage', 'riester eigenbeitrag', 'riester kinderzulage', 'riester steuerersparnis', 'riester lohnt sich', 'günstigerprüfung riester'],
    icon: '📊',
    // W183: vorher mit 35 % Grenzsteuersatz (560 € Steuerersparnis, 85 € Zusatzvorteil) — 35 % passt nicht zu 40.000 €.
    beispiel: 'Alleinstehend, 40.000 € Brutto, 1 Kind (ab 2008), Grenzsteuersatz geschätzt rund 28,5 % → Zulagen: 175 + 300 = 475 € → Mindesteigenbeitrag: 4 % × 40.000 − 475 = 1.125 € → Steuerersparnis: (1.125 + 475) × 28,5 % ≈ 456 € → Günstigerprüfung: 456 < 475 → kein Zusatzvorteil, die Zulage ist günstiger → Gesamtförderung 475 € (Förderquote 42,2 %).',
    // W19-Goldstandard: riester-rechner auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Leitformat „Vergleich & Einordnung" — 3 vergleich-Bausteine dominant (Zulagen vs.
    // Sonderausgabenabzug · Riester 2026 vs. Reform ab 2027 · Riester vs. ETF), grenzt sich
    // von rente (tabelle) und etf (diagramm) ab. ALLE Werte aus lib/berechnungen/riester.ts
    // reproduziert (Lib-Resolver-Check, W183 neu mit schaetzeGrenzsteuersatz2026): A1 40k/0K/≈ 28,4 % →
    // Eigenbeitrag 1.425 €, Förderung 455 €, Quote 32 %; A2 28k/2K/25 % → 345 €, 775 €, 225 %;
    // A3 60k/beide/≈ 25,7 % → 2.050 €, 616 €, 30 % (Mindest-/Höchstbetrag je Person; vorher 35 % → 560 €/39 % und 42 % → 860 €/49 %).
    // Werte 2026: Grundzulage 175 € (§ 84), Kinderzulage 300/185 €
    // (§ 85), Höchstbetrag 2.100 € (§ 10a), Sockel 60 € / 4 % (§ 86 EStG).
    // REFORM-DISZIPLIN: 2026-Werte = geltend (Bestandsschutz), 2027-Werte = geplante
    // Neuregelung (Bundestag 27.03.2026, Umsetzung 01.01.2027) — überall klar getrennt.
    // erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist die Riester-Rente?',
        html: `<p>Die <strong>Riester-Rente</strong> ist eine staatlich geförderte private Altersvorsorge, eingeführt 2002, um das abgesenkte Niveau der gesetzlichen Rente teilweise auszugleichen. Das Besondere ist die <strong>doppelte Förderung</strong> über zwei Kanäle: direkte <strong>Zulagen</strong> vom Staat (Grund- und Kinderzulage) und eine <strong>Steuerersparnis</strong> über den Sonderausgabenabzug.</p><p>Welcher der beiden Wege für Sie günstiger ist, müssen Sie nicht selbst ausrechnen: Das Finanzamt führt automatisch die sogenannte <strong>Günstigerprüfung</strong> durch und gewährt immer die höhere Förderung. Mindestens erhalten Sie die Zulagen; ist Ihr Steuervorteil größer, bekommen Sie die Differenz zusätzlich erstattet.</p><p>Anspruch haben unter anderem sozialversicherungspflichtig Beschäftigte, Beamte, bestimmte Selbstständige und — mittelbar — deren nicht erwerbstätige Ehepartner. Dieser Rechner zeigt für Ihre Situation den optimalen Eigenbeitrag, die Zulagen, die Steuerersparnis und die daraus folgende Förderquote. Die Bescheinigung des Anbieters tragen Sie in die <a href="/finanzen/steuererstattung-rechner">Steuererklärung</a> ein.</p>`,
      },
      {
        typ: 'text',
        titel: 'Grundzulage und Kinderzulage',
        html: `<p>Die <strong>Grundzulage</strong> beträgt <strong>175 € pro Jahr</strong> für jeden Riester-Sparer. Ehepaare, bei denen beide einen eigenen Vertrag haben, erhalten sie zweimal — zusammen 350 €. Hinzu kommt die <strong>Kinderzulage</strong>: <strong>300 €</strong> pro Jahr für jedes ab 2008 geborene Kind und <strong>185 €</strong> für früher geborene. Die Zulage fließt, solange Sie für das Kind Kindergeld beziehen.</p><p>Für junge Sparer gibt es einen Anreiz zum frühen Start: Wer den Vertrag vor dem 25. Geburtstag abschließt, erhält einmalig <strong>200 € Berufseinsteigerbonus</strong>. Alle Zulagen zahlt der Staat direkt auf den Vertrag ein.</p><p>Damit das automatisch läuft, sollten Sie den <strong>Dauerzulagenantrag</strong> stellen — dann beantragt der Anbieter die Zulagen jedes Jahr für Sie, ohne dass Sie aktiv werden müssen. Voraussetzung für die volle Zulage ist allerdings, dass Sie den Mindesteigenbeitrag einzahlen — dazu gleich mehr.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Riester-Zulagen 2026 im Überblick',
        kopf: ['Förderbaustein', 'Betrag 2026', 'Rechtsgrundlage'],
        zeilen: [
          ['Grundzulage (pro Person)', '175 €/Jahr', '§ 84 EStG'],
          ['Kinderzulage (Geburt ab 2008)', '300 €/Jahr', '§ 85 EStG'],
          ['Kinderzulage (Geburt vor 2008)', '185 €/Jahr', '§ 85 EStG'],
          ['Berufseinsteigerbonus (unter 25 J.)', '200 € einmalig', '§ 84 EStG'],
          ['Höchstbetrag (inkl. Zulagen)', '2.100 €/Jahr', '§ 10a EStG'],
          ['Sockelbeitrag (Mindesteigenbeitrag)', '60 €/Jahr', '§ 86 EStG'],
        ],
        fussnote: 'Diese Werte gelten 2026 unverändert; für vor dem 01.01.2027 abgeschlossene Verträge auch darüber hinaus (Bestandsschutz). Für die volle Zulage ist ein Mindesteigenbeitrag von 4 % des Vorjahresbruttos abzüglich Zulagen nötig.',
      },
      {
        typ: 'vergleich',
        titel: 'Zwei Förderwege: Zulagen vs. Steuervorteil',
        spalteA: 'Zulagen',
        spalteB: 'Sonderausgabenabzug',
        zeilen: [
          { kriterium: 'Was', a: 'Grundzulage 175 € + Kinderzulage 300/185 €', b: 'Eigenbeitrag + Zulagen bis 2.100 € absetzbar' },
          { kriterium: 'Wirkung', a: 'feste Euro-Beträge, direkt auf den Vertrag', b: 'Steuerersparnis = Betrag × Grenzsteuersatz' },
          { kriterium: 'Stark bei', a: 'Familien & Geringverdienern', b: 'Gutverdienern mit hohem Steuersatz' },
          { kriterium: 'Antrag', a: 'Zulagenantrag (einmalig als Dauerantrag)', b: 'Anlage AV in der Steuererklärung' },
          { kriterium: 'Günstigerprüfung', a: 'immer mindestens die Zulagen', b: 'Differenz nur, wenn Steuervorteil größer' },
        ],
      },
      {
        typ: 'text',
        titel: 'Mindesteigenbeitrag: 4 % vom Vorjahresbrutto',
        html: `<p>Die Zulagen gibt es nicht geschenkt: Für die <strong>volle Förderung</strong> müssen Sie einen <strong>Mindesteigenbeitrag</strong> einzahlen. Er beträgt <strong>4 % Ihres Vorjahresbruttoeinkommens</strong>, abzüglich der bereits gewährten Zulagen. Nach unten gilt ein <strong>Sockelbetrag von 60 € pro Jahr</strong> (5 € im Monat), nach oben ist der geförderte Beitrag bei einem <strong>Höchstbetrag von 2.100 €</strong> inklusive Zulagen gedeckelt.</p><p>Wer weniger als den Mindesteigenbeitrag einzahlt, bekommt die Zulagen <strong>anteilig gekürzt</strong>: Bei nur der Hälfte des nötigen Beitrags gibt es auch nur die halbe Zulage. Deshalb lohnt es sich, den Beitrag nach jeder Gehaltsänderung zu überprüfen.</p><p>Der <strong>optimale Eigenbeitrag</strong> ist genau der Betrag, der die volle Zulage sichert, ohne unnötig über den geförderten Höchstbetrag hinauszugehen. Dieser Rechner ermittelt ihn automatisch — Sie sehen sofort, wie viel Sie mindestens einzahlen sollten, um keine Förderung zu verschenken.</p>`,
      },
      {
        typ: 'beispielrechnung',
        // W183: vorher mit 35 % (560 €, 39 %); 40.000 € ledig ergibt 2026 rund 28,4 %.
        titel: 'Beispiel: Single, 40.000 €, keine Kinder (≈ 28,4 %)',
        schritte: [
          { label: 'Zulagen', formel: 'Grundzulage 175 € (keine Kinder)', ergebnis: '175 €' },
          { label: 'Optimaler Eigenbeitrag', formel: '4 % × 40.000 € − 175 € Zulage', ergebnis: '1.425 €' },
          { label: 'Sonderausgabenabzug', formel: 'Eigenbeitrag 1.425 € + Zulage 175 €', ergebnis: '1.600 €' },
          { label: 'Steuerersparnis', formel: '1.600 € × 28,4 % Grenzsteuersatz', ergebnis: '455 €' },
          { label: 'Günstigerprüfung', formel: '455 € Steuervorteil > 175 € Zulage', ergebnis: 'Steuerweg gewinnt' },
        ],
        fazit: 'Gesamtförderung 455 € bei 1.425 € Eigenbeitrag — eine Förderquote von 32 %. Für jeden selbst eingezahlten Euro gibt der Staat rund 32 Cent dazu. Bei diesem Single-Haushalt dominiert der Steuervorteil über den Sonderausgabenabzug, nicht die Zulage. Bei einer Familie mit zwei Kindern und niedrigerem Einkommen kehrt sich das Bild um: Dort tragen die Zulagen (775 €) den Großteil, der Eigenbeitrag sinkt auf 345 €, und die Förderquote springt auf über 200 %. Genau diese Spreizung zeigt, warum sich Riester für die einen stark und für die anderen kaum lohnt — entscheidend sind Kinderzahl und Einkommen.',
      },
      {
        typ: 'tabelle',
        titel: 'Für wen lohnt sich Riester? Drei Profile',
        kopf: ['Profil', 'Eigenbeitrag/Jahr', 'Förderung/Jahr', 'Förderquote'],
        zeilen: [
          ['Familie, 28.000 €, 2 Kinder, 25 %', '345 €', '775 €', '225 %'],
          // W183: vorher 35 % → 560 €/39 % und 42 % → 860 €/49 % (Steuersätze passten nicht zum Einkommen).
          ['Single, 40.000 €, 0 Kinder, ≈ 28 %', '1.425 €', '455 €', '32 %'],
          // W183: Paar vorher 1.750 € / 526 € (Mindest- und Höchstbetrag nur einmal fürs Paar); je Person 1.025 € Beitrag, Sonderausgaben 2 × 1.200 €.
          ['Paar (beide), 60.000 €, 0 Kinder, ≈ 26 %', '2.050 €', '616 €', '30 %'],
        ],
        fussnote: 'Optimaler Eigenbeitrag und Gesamtförderung aus diesem Rechner (Werte 2026). Förderquote = Gesamtförderung ÷ Eigenbeitrag. Je mehr Kinder und je geringer das Einkommen, desto höher fällt die Quote aus.',
      },
      {
        typ: 'text',
        titel: 'Für wen sich Riester besonders lohnt',
        html: `<p>Ob sich Riester lohnt, hängt stark von der Lebenssituation ab — die Förderquote macht es sichtbar. <strong>Familien mit Kindern</strong> und <strong>Geringverdiener</strong> profitieren am meisten: Weil die Zulagen feste Beträge sind, sinkt der nötige Eigenbeitrag stark, und die Förderquote kann <strong>über 200 %</strong> erreichen. Eine Familie mit zwei Kindern und 28.000 € Einkommen zahlt nur 345 € selbst und erhält 775 € Förderung.</p><p><strong>Gutverdiener</strong> mit hohem Grenzsteuersatz profitieren weniger über die Zulage, dafür stark über den Steuervorteil: Bei 42 % ist der Sonderausgabenabzug der entscheidende Hebel.</p><p><strong>Weniger attraktiv</strong> ist Riester häufig für Singles mit mittlerem Einkommen ohne Kinder — wegen teils hoher Verwaltungskosten, der vollen Besteuerung der späteren Rente und der eingeschränkten Vererbbarkeit. Hier ist oft ein <a href="/finanzen/etf-sparplanrechner">ETF-Sparplan</a> die flexiblere Wahl.</p>`,
      },
      {
        typ: 'text',
        titel: 'Wohnriester: Förderung fürs Eigenheim',
        html: `<p>Ein Sonderweg ist <strong>Wohnriester</strong> (Eigenheimrente, § 92a EStG): Statt fürs Rentenalter zu sparen, können Sie das geförderte Kapital für <strong>selbstgenutztes Wohneigentum</strong> einsetzen — für Kauf, Bau oder die Tilgung eines Immobiliendarlehens. Zulagen und Steuervorteil fließen dann in die eigene Immobilie statt in einen Sparvertrag.</p><p>Auch hier gilt das Prinzip der nachgelagerten Besteuerung: Die geförderten Beträge werden auf einem <strong>Wohnförderkonto</strong> erfasst und im Rentenalter versteuert — wahlweise jährlich über die Laufzeit verteilt oder einmalig mit einem Abschlag von 30 %. Der Vorteil liegt auf der Hand: Die Förderung senkt unmittelbar die Wohnkosten und beschleunigt die Entschuldung.</p><p>Wohnriester lohnt sich vor allem für Familien mit hohen Kinderzulagen, die ohnehin Wohneigentum anstreben. Wie bei jedem Riester-Produkt sollten Sie aber Kosten und die langfristige Bindung des Kapitals im Blick behalten — eine selbst genutzte Immobilie lässt sich nicht kurzfristig zu Geld machen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Reform der Altersvorsorge: Umsetzung erst 2027',
        text: 'Die private Altersvorsorge wurde reformiert (Bundestag 27.03.2026, Bundesrat 08.05.2026), die Umsetzung erfolgt aber erst zum 01.01.2027. Für 2026 gelten unverändert die bisherigen Werte: 175 € Grundzulage, 300/185 € Kinderzulage, 2.100 € Höchstbetrag, 4 % Mindestbeitrag. Wichtig: Vor dem 01.01.2027 abgeschlossene Verträge genießen Bestandsschutz und laufen mit der bisherigen Förderung weiter. Dieser Rechner bildet die geltende 2026- und Bestandslogik ab.',
      },
      {
        typ: 'vergleich',
        titel: 'Riester 2026 vs. geplante Reform ab 2027',
        spalteA: 'Riester 2026 (geltend)',
        spalteB: 'Reform ab 2027 (geplant)',
        zeilen: [
          { kriterium: 'Grundzulage', a: '175 € pauschal pro Jahr', b: 'beitragsproportional: 0,50 €/€ bis 360 €, dann 0,25 €/€ bis 1.800 € (max. 540 €)' },
          { kriterium: 'Kinderzulage', a: '300 € (ab 2008) / 185 € (davor)', b: 'volle 300 €/Kind ab 25 €/Monat Sparbeitrag' },
          { kriterium: 'Mindestbeitrag', a: '4 % Vorjahresbrutto, Sockel 60 €', b: 'pauschal 120 €/Jahr' },
          { kriterium: 'Berufseinsteiger', a: '200 € einmalig', b: '200 € Bonus (fortgeführt)' },
          { kriterium: 'Produkt', a: 'Garantiepflicht (100 % Beitragserhalt)', b: 'Altersvorsorgedepot ohne Garantiepflicht möglich' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Riester-Rente vs. ETF-Sparplan',
        spalteA: 'Riester-Rente',
        spalteB: 'ETF-Sparplan',
        zeilen: [
          { kriterium: 'Staatliche Förderung', a: 'Zulagen + Steuervorteil', b: 'keine' },
          { kriterium: 'Renditechance', a: 'oft konservativ (Garantie)', b: 'höher, marktabhängig' },
          { kriterium: 'Kosten', a: 'teils hohe Verwaltungskosten', b: 'TER ab 0,1–0,2 %' },
          { kriterium: 'Flexibilität', a: 'gebunden bis zur Rente', b: 'jederzeit verfügbar' },
          { kriterium: 'Besteuerung der Rente', a: 'voll nachgelagert', b: 'nur Gewinn, 30 % Teilfreistellung' },
          { kriterium: 'Vererbbarkeit', a: 'eingeschränkt', b: 'uneingeschränkt' },
        ],
      },
      {
        typ: 'text',
        titel: 'Besteuerung in der Rentenphase und Kritikpunkte',
        html: `<p>Die Förderung in der Ansparphase hat eine Kehrseite: In der Auszahlungsphase wird die Riester-Rente <strong>voll nachgelagert besteuert</strong>. Die in der Ansparzeit steuerlich begünstigten Beiträge und die Zulagen werden also im Alter mit dem dann gültigen persönlichen Steuersatz belastet — der allerdings im Ruhestand meist niedriger liegt als im Erwerbsleben.</p><p>Kritisch gesehen werden vor allem die <strong>Kosten</strong> vieler Verträge: Abschluss- und Verwaltungsgebühren können einen erheblichen Teil der Förderung aufzehren. Auch die <strong>Vererbbarkeit</strong> ist eingeschränkt — stirbt der Sparer in der Ansparphase, geht das Guthaben nur an den Ehepartner förderunschädlich über; andere Erben müssen die erhaltene Förderung zurückzahlen.</p><p>Neben Riester gibt es weitere geförderte Wege: die <strong>Rürup-Rente</strong> (Basisrente, Beiträge voll absetzbar — ideal für Selbstständige) und die <strong>betriebliche Altersvorsorge</strong> mit Arbeitgeberzuschuss. Wie groß Ihre gesamte Versorgungslücke ist, zeigt der <a href="/finanzen/rentenrechner">Rentenrechner</a>.</p>`,
      },
      {
        typ: 'text',
        titel: 'Ruhen lassen, wechseln oder kündigen?',
        html: `<p>Was, wenn sich die Lebenssituation ändert? Ein Riester-Vertrag lässt sich <strong>beitragsfrei stellen</strong> — Sie pausieren die Einzahlungen, das angesparte Guthaben bleibt erhalten und wird weiter verzinst. Das ist etwa in der Elternzeit oder bei vorübergehend knappem Budget sinnvoll; die bereits erhaltene Förderung bleibt unangetastet.</p><p>Auch ein <strong>Anbieterwechsel</strong> ist möglich: Das Guthaben kann förderunschädlich auf einen anderen zertifizierten Riester-Vertrag übertragen werden. Das lohnt sich, wenn ein neuer Anbieter deutlich günstigere Kosten bietet — allerdings können Wechselgebühren anfallen, die man gegenrechnen sollte.</p><p>Anders die <strong>Kündigung mit Auszahlung</strong> vor dem Rentenalter: Sie gilt als <strong>förderschädliche Verwendung</strong> (§ 93 EStG). Sämtliche Zulagen und Steuervorteile müssen zurückgezahlt werden, nur die reinen Einzahlungen samt Erträgen bleiben. Wer aussteigen möchte, fährt deshalb meist besser, den Vertrag ruhen zu lassen, statt ihn zu kündigen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte zur Riester-Förderung 2026',
        werte: [
          { label: 'Grundzulage', wert: '175 €', hinweis: 'pro Person und Jahr (§ 84 EStG)' },
          { label: 'Kinderzulage (ab 2008)', wert: '300 €', hinweis: 'pro Kind/Jahr, solange Kindergeld' },
          { label: 'Höchstbetrag', wert: '2.100 €', hinweis: 'absetzbar inkl. Zulagen (§ 10a EStG)' },
          { label: 'Mindesteigenbeitrag', wert: '4 %', hinweis: 'des Vorjahresbruttos − Zulagen, Sockel 60 €' },
          { label: 'Reform-Umsetzung', wert: '01.01.2027', hinweis: 'Bestandsverträge behalten alte Förderung' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Riester optimal nutzen',
        punkte: [
          'Dauerzulagenantrag stellen — dann werden die Zulagen automatisch jedes Jahr beantragt',
          'Mindesteigenbeitrag (4 % des Vorjahresbruttos − Zulagen) einzahlen, sonst werden Zulagen anteilig gekürzt',
          'Anlage AV in der Steuererklärung ausfüllen — nur so greift der Sonderausgabenabzug',
          'Nach jeder Gehaltsänderung den Eigenbeitrag anpassen, damit die volle Zulage erhalten bleibt',
          'Kinderzulage dem Elternteil zuordnen, das Kindergeld bezieht (Standard Mutter, übertragbar)',
          'Anbieter-Kosten vergleichen — hohe Verwaltungsgebühren schmälern die Förderung spürbar',
          'Vor Abschluss prüfen, ob ETF-Sparplan oder bAV besser passt (Förderquote im Rechner checken)',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Vereinfachte Schätzung — keine Anlageberatung',
        text: 'Diese Berechnung ist eine vereinfachte Schätzung und keine Anlage- oder Steuerberatung. Die verbindliche Günstigerprüfung führt das Finanzamt anhand Ihrer tatsächlichen Verhältnisse durch; der hier genutzte Grenzsteuersatz ist eine Annahme. Verwaltungskosten des Anbieters, die spätere Besteuerung der Rente sowie die Reform ab 2027 sind im Einzelfall zu berücksichtigen. Ob sich ein konkreter Vertrag lohnt, hängt von Ihrer persönlichen Situation ab.',
      },
    ],
    faq: [
      { frage: 'Wie hoch ist die Riester-Zulage?', antwort: 'Die Grundzulage beträgt 175 € pro Jahr. Dazu kommen Kinderzulagen: 300 € pro Kind ab Geburtsjahr 2008, 185 € pro Kind für vor 2008 Geborene. Ehepaare können beide Zulagen getrennt bekommen (2× 175 €). Berufseinsteiger unter 25 erhalten einmalig 200 € Bonus.' },
      { frage: 'Wie viel muss ich bei Riester selbst einzahlen?', antwort: 'Den Mindesteigenbeitrag: 4 Prozent Ihres Vorjahres-Bruttoeinkommens abzüglich der Zulagen. Mindestens aber 60 € pro Jahr (Sockelbetrag), maximal 2.100 € förderfähig. Wer weniger einzahlt, bekommt die Zulagen anteilig gekürzt. Der optimale Eigenbeitrag wird im Rechner automatisch ermittelt.' },
      { frage: 'Was ist die Günstigerprüfung?', antwort: 'Das Finanzamt prüft automatisch, ob die Zulagen oder der Sonderausgabenabzug (Eigenbeitrag + Zulagen, max. 2.100 €, multipliziert mit Ihrem Grenzsteuersatz) günstiger ist. Ist die Steuerersparnis höher als die Zulagen, bekommen Sie die Differenz als zusätzliche Steuererstattung. Sie müssen nur die Anlage AV ausfüllen.' },
      { frage: 'Lohnt sich Riester überhaupt noch?', antwort: 'Für Familien mit Kindern und Geringverdiener meist ja, weil Kinderzulage und geringer Eigenbeitrag eine sehr hohe Förderquote ergeben. Gutverdiener mit 42 % Grenzsteuersatz profitieren stark über den Steuervorteil. Weniger lohnend ist Riester für Singles mit mittlerem Einkommen ohne Kinder — hier ist oft ein ETF-Sparplan die bessere Wahl.' },
      { frage: 'Wie gebe ich Riester in der Steuererklärung an?', antwort: 'In der Anlage AV (Altersvorsorge). Dort tragen Sie die von Ihrem Riester-Anbieter ausgestellte Bescheinigung nach § 10a EStG ein. Das Finanzamt führt dann die Günstigerprüfung automatisch durch. Wichtig: Ohne Anlage AV gibt es nur die Zulagen, aber keinen zusätzlichen Steuervorteil.' },
      { frage: 'Was passiert mit dem Riester-Guthaben bei Tod?', antwort: 'Bei Tod in der Ansparphase geht das Guthaben nur eingeschränkt auf die Erben über: Ehepartner können das Guthaben steuer- und förderunschädlich auf einen eigenen Riester-Vertrag übertragen. Andere Erben erhalten das Guthaben nur abzüglich aller erhaltenen Förderung. Das ist ein häufig kritisierter Punkt an der Riester-Rente.' },
    ],
    quellen: [
      { titel: '§ 10a EStG: Zusätzliche Altersvorsorge (Höchstbetrag 2.100 €, Günstigerprüfung)', url: 'https://www.gesetze-im-internet.de/estg/__10a.html' },
      { titel: '§ 84 EStG: Grundzulage (175 €/Jahr)', url: 'https://www.gesetze-im-internet.de/estg/__84.html' },
      { titel: '§ 85 EStG: Kinderzulage (300 € ab 2008 / 185 € davor)', url: 'https://www.gesetze-im-internet.de/estg/__85.html' },
      { titel: 'BMF: Reform der privaten Altersvorsorge (Bestandsschutz, Umsetzung 01.01.2027)', url: 'https://www.bundesfinanzministerium.de/Content/DE/FAQ/reform-der-privaten-altersvorsorge.html', hinweis: 'Bundestag 27.03.2026, Bundesrat 08.05.2026; 2027er-Werte sind geplante Neuregelung, 2026 gelten unverändert die bisherigen Werte.' },
    ],
    affiliate: [
      { programId: 'verivox', context: 'riester' },
      { programId: 'cosmosdirekt', context: 'altersvorsorge' },
    ],
  },
  {
    slug: 'nettolohn-optimierer',
    letzteAktualisierung: '2026-10-20',
    titel: 'Nettolohn-Optimierer',
    beschreibung: 'Nettolohn optimieren: Vergleich Gehaltserhöhung vs. steuerfreie Sachbezüge — was bringt mehr Netto?',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Nettolohn-Optimierer — Gehalt vs. Sachbezüge',
    metaDescription: 'Nettolohn optimieren: Gehaltserhöhung vs. Sachbezüge wie Jobticket, Essenszuschuss oder BAV kostenlos vergleichen — mit KI-Erklärung.',
    keywords: ['nettolohn optimieren', 'sachbezüge', 'steuerfreie gehaltsextras', 'gehaltserhöhung vs sachbezug', 'jobticket steuerfrei', 'essenszuschuss', 'betriebliche altersvorsorge', '50 euro sachbezug', 'nettolohn maximieren'],
    icon: '💡',
    beispiel: 'Beispiel: 200 € Budget, 3.500 € brutto, StKl I → Brutto-Erhöhung 109,75 € netto bei 242,30 € Arbeitgeberkosten. Essensmarken (15 × 7,67 €, vom Arbeitgeber pauschal versteuert) bringen 115,05 € netto bei 133,13 € Kosten.',
    // W19-Goldstandard: nettolohn-optimierer auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Leitformat „Benefit-Optionsmatrix" — 3 tabelle dominant (Bausteine-Übersicht ·
    // 200-€-Budget-Vergleich AN-Netto/AG-Kosten · Brutto→Netto-Quote), grenzt sich von
    // gehaltserhoehung (vergleich) und steuererstattung (beispielrechnung) ab. Alle Netto-
    // Werte aus berechneBruttoNetto reproduziert (Resolver-Check 25.06.2026, nach W147 neu gemessen, 3.500 €, StKl I):
    // +200 € brutto → +109,75 € netto (Quote ~55 %); AG-Kosten 200 € + 21,15 % AG-SV = 242,30 € (W166, berechneArbeitgeberSvMonat).
    // Bausteine 2026: Sachbezug 50 € (§ 8 Abs. 2 EStG, FREIGRENZE), Jobticket 63 € (§ 3 Nr. 15),
    // Essensmarken 115,05 € (7,67 €/Tag × 15, SvEV 2026; 4,57 €/Tag pauschal 25 % durch AG → AG-Kosten
    // 133,13 €), Internet 50 € (§ 40 Abs. 2, 25 % pauschal AG → 63,18 €), BAV steuerfrei 676 € /
    // SV-frei 338 € (§ 3 Nr. 63 EStG, § 1 Abs. 1 Nr. 9 SvEV; W170, vorher 302 € = Wert 2024).
    // erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum steuerfreie Bausteine die Gehaltserhöhung schlagen',
        // W185: vorher „rund 109 € netto“ — 109,75 € gerundet ist 110 €, so steht es auch an den anderen Stellen der Seite.
        html: `<p>Eine Brutto-Gehaltserhöhung fühlt sich gut an — bis die Abrechnung kommt. Wer in Steuerklasse I rund 3.500 € verdient, hat eine <strong>Grenzbelastung von etwa 45 %</strong> aus Lohnsteuer, Soli und Sozialabgaben. Von 200 € Brutto-Erhöhung bleiben so nur knapp <strong>110 € netto</strong> (109,75 €) übrig; der Rest geht an Finanzamt und Sozialkassen. Zusätzlich zahlt der Arbeitgeber gut 21 % Arbeitgeber-Sozialabgaben obendrauf — das Budget wird doppelt belastet.</p><p>Genau hier setzen <strong>steuerfreie Sachbezüge</strong> an. Zahlt der Arbeitgeber statt Brutto einen steuerfreien oder von ihm pauschal versteuerten Baustein, kommt der Betrag ungeschmälert bei Ihnen an — und der Arbeitgeber spart die Sozialabgaben gleich mit. Ein Deutschlandticket-Zuschuss von 63 € bringt also 63 € netto, nicht etwa die Hälfte.</p><p>Dieser Rechner vergleicht sechs gängige Bausteine parallel und zeigt für Ihr Budget, welcher netto am meisten bringt. Die exakte Abgabenlast Ihres Gehalts liefert der <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Steuerfreie Gehaltsextras 2026 im Überblick',
        kopf: ['Baustein', 'max. pro Monat', 'Rechtsgrundlage', 'Besonderheit'],
        zeilen: [
          ['Sachbezug (Gutschein/Karte)', '50 €', '§ 8 Abs. 2 EStG', 'Freigrenze — bei 50,01 € voll steuerpflichtig'],
          ['Jobticket / Deutschlandticket', '63 €', '§ 3 Nr. 15 EStG', 'voller Ticketpreis steuerfrei (Stand 2026); mindert die Entfernungspauschale'],
          ['Essensmarken', '115,05 €', 'SvEV / R 8.1 LStR / § 40 Abs. 2 EStG', '7,67 €/Tag × 15 Tage (4,57 € + 3,10 €); 4,57 € je Tag pauschal 25 % durch den Arbeitgeber'],
          ['Internet-Pauschale', '50 €', '§ 40 Abs. 2 EStG', 'pauschal 25 % durch den Arbeitgeber'],
          ['BAV-Entgeltumwandlung', '676 € (SV-frei 338 €)', '§ 3 Nr. 63 EStG, § 1 SvEV', 'fließt in die Rente, heute 0 € netto'],
        ],
        fussnote: 'Werte 2026. Alle Bausteine außer der BAV müssen grundsätzlich zusätzlich zum ohnehin geschuldeten Arbeitslohn gewährt werden (§ 8 Abs. 4 EStG). Bei der BAV sind 8 % der Beitragsbemessungsgrenze der Rentenversicherung (101.400 €) steuerfrei, 4 % auch sozialversicherungsfrei. Die 15 Tage bei den Essensmarken sind die Vereinfachungsregel der Lohnsteuer-Richtlinien.',
      },
      {
        typ: 'text',
        titel: 'Der 50-€-Sachbezug und die Freigrenzen-Falle',
        html: `<p>Der <strong>50-€-Sachbezug</strong> nach § 8 Abs. 2 EStG ist die beliebteste Gestaltung: Gutschein, Prepaid- oder Tankkarte bis 50 € im Monat, komplett steuer- und sozialabgabenfrei. Beliebt sind Waren- und Tankgutscheine oder Shopping-Karten.</p><p>Entscheidend ist ein Detail: Es handelt sich um eine <strong>Freigrenze</strong>, nicht um einen Freibetrag. Wird sie auch nur um einen Cent überschritten, ist <strong>der gesamte Betrag</strong> steuerpflichtig — nicht nur der übersteigende Teil. Bei 50,01 € fällt also auf die vollen 50,01 € Steuer an. Zudem muss es eine echte Sachleistung sein; eine reine Geldzahlung erkennt das Finanzamt nicht an.</p><p>Praktischer Nebeneffekt für Minijobber: Ein steuerfreier Sachbezug zählt <strong>nicht</strong> zum Verdienst und sprengt damit nicht die Minijob-Grenze. Wie viel Spielraum dort bleibt, zeigt der <a href="/finanzen/minijob-rechner">Minijob-Rechner</a>.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Freigrenze ist nicht Freibetrag',
        text: 'Die 50-€-Sachbezugsgrenze ist eine Freigrenze, kein Freibetrag — ein gravierender Unterschied. Bleiben Sie exakt bei oder unter 50 €, ist alles steuerfrei. Schon bei 50,01 € wird der gesamte Betrag steuer- und sozialabgabenpflichtig, nicht nur der eine Cent darüber. Achten Sie deshalb darauf, dass Gutscheinwerte die Grenze nie überschreiten, und kombinieren Sie den Sachbezug nicht versehentlich mit anderen Sachzuwendungen, die in denselben Monat fallen.',
      },
      {
        typ: 'beispielrechnung',
        titel: '200-€-Budget: Brutto-Erhöhung vs. Essenszuschuss',
        schritte: [
          { label: 'AG-Budget', formel: 'Arbeitgeber stellt bereit', ergebnis: '200 €/Monat' },
          { label: 'Variante A: Brutto-Erhöhung', formel: 'Netto(3.700 €) − Netto(3.500 €), StKl I', ergebnis: '+109,75 € netto' },
          { label: 'Variante B: Essensmarken', formel: '7,67 € × 15 Tage, für Sie abgabenfrei', ergebnis: '+115,05 € netto' },
          { label: 'AG-Kosten Variante A', formel: '200 € + 21,15 % AG-SV-Anteil', ergebnis: '242,30 €' },
          { label: 'AG-Kosten Variante B', formel: '115,05 € + 25 % Pauschalsteuer auf 68,55 € (15 × 4,57 €) + Soli', ergebnis: '133,13 €' },
        ],
        fazit: 'Bei 200 € Budget bringen die Essensmarken 115,05 € netto — rund 5 € mehr als die Brutto-Erhöhung (109,75 €) — und kosten den Arbeitgeber mit 133,13 € gut die Hälfte. Solche Bausteine gewinnen also auf beiden Seiten: mehr Netto für Sie, weniger Kosten für den Arbeitgeber.',
      },
      {
        typ: 'tabelle',
        titel: '200-€-Budget: was kommt netto an?',
        kopf: ['Option', 'kommt netto an', 'kostet den AG', 'Rang'],
        zeilen: [
          ['Essensmarken', '115,05 €', '133,13 €', '1'],
          ['Brutto-Gehaltserhöhung', '109,75 €', '242,30 €', '2'],
          ['Jobticket 63 €', '63,00 €', '63,00 €', '3'],
          ['Sachbezug 50 €', '50,00 €', '50,00 €', '4'],
          ['Internet-Pauschale 50 €', '50,00 €', '63,18 €', '4'],
          ['BAV (bis 200 €)', '0 € heute', '200,00 €', '–'],
        ],
        fussnote: 'Basis: 3.500 € Monatsbrutto, Steuerklasse I, AG-Budget 200 €. „Kommt netto an" = monatlicher Netto-Zugewinn beim Arbeitnehmer. Bei Essensmarken und Internet-Pauschale trägt der Arbeitgeber 25 % Pauschalsteuer und Soli, ohne Kirchensteuer gerechnet. Die Brutto-Erhöhung bringt weniger Netto als die Essensmarken und kostet den Arbeitgeber fast das Doppelte. BAV fließt in die Altersvorsorge (heute 0 € netto).',
      },
      {
        typ: 'text',
        titel: 'Warum die Brutto-Erhöhung den Arbeitgeber doppelt kostet',
        html: `<p>Der Kostenvorteil steuerfreier Bausteine zeigt sich besonders aus Arbeitgebersicht. Eine <strong>Brutto-Gehaltserhöhung</strong> belastet den Arbeitgeber doppelt: Er zahlt nicht nur die Erhöhung selbst, sondern zusätzlich gut 21 % Arbeitgeber-Sozialabgaben. Aus 200 € Brutto-Erhöhung werden so <strong>242,30 €</strong> echte Kosten — bei denen beim Arbeitnehmer aber nur rund 110 € netto ankommen.</p><p>Ein Baustein ohne Sozialabgaben kennt diesen Aufschlag nicht: 115,05 € Essensmarken kosten den Arbeitgeber mit der Pauschalsteuer 133,13 € — und kommen voll beim Arbeitnehmer an. Für mehr Netto-Wirkung zahlt der Arbeitgeber also deutlich weniger.</p><p>Das macht steuerfreie Extras zu einem starken Argument in der Gehaltsverhandlung: Sie sind für beide Seiten günstiger. Viele Arbeitgeber sind hier flexibler als bei der Bruttoerhöhung, gerade weil sie selbst Sozialabgaben sparen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Brutto-Erhöhung → Netto (3.500 €, Steuerklasse I)',
        kopf: ['Brutto-Erhöhung', 'davon Netto', 'Netto-Quote'],
        zeilen: [
          ['+50 €', '+27,55 €', '55 %'],
          ['+100 €', '+55,00 €', '55 %'],
          ['+200 €', '+109,75 €', '55 %'],
          ['+300 €', '+164,17 €', '55 %'],
          ['+400 €', '+218,34 €', '55 %'],
        ],
        fussnote: 'Basis 3.500 € Monatsbrutto, Steuerklasse I, 2026 (mit der Brutto-Netto-Lib berechnet). Rund 45 % jeder Brutto-Erhöhung gehen in Steuern und Sozialabgaben — ein steuerfreier Baustein von z. B. 110 € entspricht damit etwa 200 € Brutto-Erhöhung.',
      },
      {
        typ: 'text',
        titel: 'Additionalität: zusätzlich zum Lohn, keine Umwandlung',
        html: `<p>Es gibt eine zentrale Spielregel, die fast alle steuerfreien Bausteine teilen: Sie müssen <strong>zusätzlich zum ohnehin geschuldeten Arbeitslohn</strong> gewährt werden (§ 8 Abs. 4 EStG, sogenanntes Additionalitätsprinzip). Eine <strong>Gehaltsumwandlung</strong> — bestehendes Brutto in einen Sachbezug umwidmen — erkennt das Finanzamt seit 2020 nicht mehr an.</p><p>Praktisch heißt das: Die Bausteine eignen sich für die <strong>Gehaltsverhandlung</strong> und für freiwillige Zusatzleistungen, nicht zum Umetikettieren des Bestandsgehalts. Wer 3.500 € verdient, kann nicht einfach 50 € davon zum steuerfreien Sachbezug erklären.</p><p>Die einzige große Ausnahme ist die betriebliche Altersvorsorge: Dort ist die Entgeltumwandlung gesetzlich ausdrücklich erlaubt. Was eine klassische Brutto-Erhöhung im Vergleich bringt, rechnet der <a href="/finanzen/gehaltserhoehung-rechner">Gehaltserhöhung-Rechner</a> durch.</p>`,
      },
      {
        typ: 'text',
        titel: 'Jobticket, Essenszuschuss und Internet im Detail',
        html: `<p>Jeder Baustein hat eigene Regeln. Das <strong>Deutschlandticket</strong> (§ 3 Nr. 15 EStG) ist seit 2026 mit 63 €/Monat voll steuerfrei übernehmbar — der Netto-Zugewinn entspricht exakt dem Ticketpreis; in der Steuererklärung mindert der Zuschuss allerdings die Entfernungspauschale. Der <strong>Essenszuschuss</strong> deckt das Mittagessen an Arbeitstagen: Essensmarken bis 7,67 € pro Tag (Sachbezugswert 4,57 € plus 3,10 €), bei 15 Tagen 115,05 € im Monat, meist über digitale Meal-Voucher. Der Sachbezugswert von 4,57 € je Tag ist steuerpflichtig; der Arbeitgeber versteuert ihn in der Regel pauschal mit 25 %, dann bleibt die Marke für Sie abgabenfrei.</p><p>Die <strong>Internet-Pauschale</strong> (§ 40 Abs. 2 EStG) erlaubt bis zu 50 €/Monat für die berufliche Nutzung des privaten Anschlusses — pauschal mit 25 % durch den Arbeitgeber versteuert, für den Arbeitnehmer ohne Abzug. Sie passt besonders ins Homeoffice.</p><p>Alle drei Bausteine lassen sich <strong>kombinieren</strong>, weil jede Grenze für sich gilt. Deutschlandticket, 50-€-Sachbezug und Essensmarken zusammen ergeben rund 228 € netto im Monat und kosten den Arbeitgeber 246,13 € — kaum mehr als eine Brutto-Erhöhung um 200 € (242,30 €), die nur 109,75 € netto bringt. Für 228 € netto bräuchte es über 400 € Brutto-Erhöhung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Welcher Baustein für welche Situation?',
        html: `<p>Welcher Baustein am meisten bringt, hängt von Ihrer Lebenssituation ab. Wer täglich mit Bus und Bahn pendelt, holt aus dem <strong>Deutschlandticket</strong> den größten Nutzen — 63 € netto, die sonst aus dem versteuerten Einkommen kämen. Im <strong>Homeoffice</strong> passt die Internet-Pauschale, und wer mittags auswärts isst, profitiert vom <strong>Essenszuschuss</strong>.</p><p>Für <strong>Familien</strong> ist der unbegrenzt steuerfreie Kindergarten-Zuschuss oft der größte Hebel. Wer dagegen <strong>langfristig denkt</strong> und seine Steuerlast in die Zukunft verschieben möchte, fährt mit der betrieblichen Altersvorsorge gut — vor allem wegen des gesetzlichen Arbeitgeberzuschusses.</p><p>In der Praxis gewinnt fast immer die <strong>Kombination</strong>: Mehrere kleine steuerfreie Bausteine zusammen schlagen eine einzelne Brutto-Erhöhung deutlich — bei geringeren Kosten für den Arbeitgeber. Genau das macht sie zum oft unterschätzten Hebel in jeder Gehaltsverhandlung.</p>`,
      },
      {
        typ: 'text',
        titel: 'BAV: Vorsorge statt Sofort-Netto',
        html: `<p>Die <strong>betriebliche Altersvorsorge</strong> (BAV) per Entgeltumwandlung ist der Sonderfall unter den Bausteinen. Beiträge sind bis 8 % der Renten-Beitragsbemessungsgrenze steuerfrei — 2026 <strong>676 €/Monat</strong> — und bis 4 % (338 €/Monat) auch sozialabgabenfrei.</p><p>Der entscheidende Unterschied: Heute landet <strong>nichts</strong> zusätzlich in Ihrem Geldbeutel. Das Geld fließt in einen Vorsorgevertrag und wird erst in der Rentenphase ausgezahlt — und dann besteuert. Außerdem mindert die Entgeltumwandlung das sozialversicherungspflichtige Brutto und damit geringfügig die <strong>spätere gesetzliche Rente</strong>.</p><p>Trotzdem ist die BAV oft attraktiv, weil der Arbeitgeber bei Entgeltumwandlung gesetzlich 15 % Zuschuss dazulegen muss (§ 1a Abs. 1a BetrAVG). Sie ist damit kein Werkzeug für mehr Sofort-Netto, sondern für den langfristigen Vermögensaufbau — wer heute jeden Euro braucht, greift eher zu Ticket oder Sachbezug.</p>`,
      },
      {
        typ: 'text',
        titel: 'Weitere steuerfreie Extras',
        html: `<p>Der Rechner vergleicht die sechs gängigsten Bausteine — daneben gibt es weitere steuerfreie Extras, die je nach Situation interessant sind. Der <strong>Kindergarten-Zuschuss</strong> (§ 3 Nr. 33 EStG) ist sogar <strong>unbegrenzt</strong> steuerfrei: Der Arbeitgeber kann die Betreuungskosten für nicht-schulpflichtige Kinder in voller Höhe übernehmen.</p><p>Die <strong>Gesundheitsförderung</strong> (§ 3 Nr. 34 EStG) erlaubt bis zu 600 € pro Jahr für zertifizierte Präventionskurse — etwa Rückenschule oder Stressbewältigung. Hinzu kommen <strong>Erholungsbeihilfen</strong> (pauschal versteuert, 156 € je Arbeitnehmer plus Zuschläge für Ehegatten und Kinder) sowie Zuschüsse zu <strong>Diensthandy und -laptop</strong>, deren private Mitnutzung steuerfrei ist.</p><p>Wie bei allen Bausteinen gilt: Die genauen Voraussetzungen und Grenzen sind im Detail zu prüfen. Eine Kombination mehrerer Extras kann das steuerfreie Gesamtpaket deutlich vergrößern — ein Gespräch mit der Lohnbuchhaltung lohnt sich hier fast immer.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte steuerfreie Bausteine 2026',
        werte: [
          { label: 'Sachbezug-Freigrenze', wert: '50 €', hinweis: 'pro Monat, § 8 Abs. 2 EStG (Freigrenze!)' },
          { label: 'Deutschlandticket', wert: '63 €', hinweis: 'voll steuerfrei, § 3 Nr. 15 EStG (Stand 2026)' },
          { label: 'Essensmarken', wert: '115,05 €', hinweis: '7,67 €/Tag × 15 Tage; 4,57 €/Tag pauschal versteuert' },
          { label: 'BAV steuerfrei', wert: '676 €', hinweis: '8 % der RV-BBG, § 3 Nr. 63 EStG; SV-frei bis 338 €' },
          { label: 'Netto-Quote Brutto-Erhöhung', wert: '~55 %', hinweis: '3.500 € Basis, StKl I — Rest: Steuern/SV' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Voraussetzungen für die Steuerfreiheit',
        punkte: [
          'Leistung wird zusätzlich zum ohnehin geschuldeten Arbeitslohn gewährt (keine Gehaltsumwandlung)',
          'Sachbezug ist echte Sachleistung (Gutschein, Karte) — keine reine Geldzahlung',
          '50-€-Sachbezug-Freigrenze nicht überschreiten — schon 50,01 € macht alles steuerpflichtig',
          'Essenszuschuss nur für tatsächliche Arbeitstage, nicht für Urlaubs- oder Krankheitstage',
          'Jobticket-Zuschuss zusätzlich zum Lohn — sonst keine Steuerfreiheit',
          'Bei BAV den gesetzlichen 15-%-Arbeitgeberzuschuss einfordern (§ 1a Abs. 1a BetrAVG)',
          'Mehrere Bausteine kombinieren — jede Grenze gilt für sich und summiert sich',
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Sofort-Netto vs. BAV',
        spalteA: 'Sofort-Bausteine (Ticket, Essen, Sachbezug)',
        spalteB: 'BAV-Entgeltumwandlung',
        zeilen: [
          { kriterium: 'Heute im Geldbeutel', a: 'voller Betrag netto, sofort', b: '0 € — fließt in die Rente' },
          { kriterium: 'Steuer', a: 'für Sie abgabenfrei, endgültig', b: 'erst in der Rentenphase fällig (gestundet)' },
          { kriterium: 'Rentenwirkung', a: 'keine — zählt nicht für die Rente', b: 'baut zusätzliche Altersvorsorge auf' },
          { kriterium: 'Arbeitgeber', a: 'spart Sozialabgaben', b: 'gesetzlich 15 % Pflichtzuschuss' },
          { kriterium: 'Passt für', a: 'wer heute mehr Netto braucht', b: 'wer langfristig vorsorgen will' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Vereinfachte Schätzung — keine Steuerberatung',
        text: 'Diese Berechnung ist eine vereinfachte Schätzung. Die Netto-Werte hängen von Steuerklasse, Kirchensteuer, Krankenkasse und weiteren Faktoren ab; die genannten Höchstbeträge und Voraussetzungen der Bausteine ändern sich immer wieder. Verbindlich sind allein Ihre Lohnbuchhaltung und gegebenenfalls ein Steuerberater. Steuerfreie Bausteine sind zudem zweckgebunden und meist ohne Wirkung auf die spätere Rente — sie ersetzen eine Brutto-Erhöhung nicht vollständig. Dies ist keine Steuerberatung.',
      },
    ],
    faq: [
      {
        frage: 'Lohnt sich eine Gehaltserhöhung oder Sachbezüge mehr?',
        antwort: 'In den meisten Fällen sind steuerfreie Sachbezüge attraktiver, weil weder Lohnsteuer noch Sozialabgaben anfallen. Von 200 € Brutto-Erhöhung bleiben bei 3.500 € brutto in Steuerklasse I nur rund 110 € netto — ein 63-€-Deutschlandticket (Stand 2026) bringt dagegen 63 € netto ohne Abzug. Der Rechner zeigt für Ihre Situation die optimale Lösung.',
      },
      {
        frage: 'Wie hoch ist die Sachbezugsfreigrenze 2026?',
        antwort: 'Die Freigrenze nach § 8 Abs. 2 EStG liegt bei 50 € pro Monat. Wichtig: Es ist eine Freigrenze, kein Freibetrag — schon ein Cent darüber macht den gesamten Betrag steuer- und sozialabgabenpflichtig. Der Sachbezug darf zudem keine reine Geldleistung sein, sondern muss echte Sachleistung (z. B. Gutschein, Tankkarte, Warenkarte) sein.',
      },
      {
        frage: 'Wie hoch dürfen Essensmarken 2026 sein?',
        antwort: 'Eine Essensmarke darf 2026 bis 7,67 € je Arbeitstag wert sein (amtlicher Sachbezugswert 4,57 € plus 3,10 €). Die 3,10 € sind steuerfrei, die 4,57 € sind geldwerter Vorteil: Der Arbeitgeber versteuert sie meist pauschal mit 25 %, dann bleibt die Marke für Sie abgabenfrei. Bei 15 Arbeitstagen pro Monat sind das 115,05 €; die 15 Tage sind eine Vereinfachungsregel der Lohnsteuer-Richtlinien. Abgewickelt wird das meist über digitale Meal-Voucher-Anbieter — eingelöst werden können die Gutscheine in Restaurants, Supermärkten oder Bäckereien.',
      },
      {
        frage: 'Ist das Deutschlandticket vom Arbeitgeber steuerfrei?',
        antwort: 'Ja. Zuschüsse des Arbeitgebers zum Deutschlandticket (63 €/Monat seit 01.01.2026) sind in voller Höhe steuer- und sozialabgabenfrei — vorausgesetzt, der Zuschuss wird zusätzlich zum ohnehin geschuldeten Arbeitslohn gewährt. In der Steuererklärung mindert er die Entfernungspauschale (§ 3 Nr. 15 Satz 3 EStG). Auch die Monatskarte des ÖPNV in Ihrer Stadt fällt unter die Jobticket-Regelung.',
      },
      {
        frage: 'Lohnt sich BAV als Alternative zur Gehaltserhöhung?',
        antwort: 'Heute sehen Sie 0 € mehr netto — aber die BAV spart in der Ansparphase Steuern und Sozialabgaben. Der Arbeitgeber ist außerdem gesetzlich verpflichtet, bei der Entgeltumwandlung 15 % Zuschuss dazuzulegen. In der Rentenphase werden die Leistungen dann besteuert. Wer langfristig denkt und Steuern stundet, kann mit BAV attraktive Effekte erzielen — wer heute mehr Netto braucht, greift besser zu Jobticket oder Sachbezug.',
      },
      {
        frage: 'Kann ich mein Gehalt einfach in Sachbezüge umwandeln?',
        antwort: 'In der Regel nein. Die steuerlichen Vergünstigungen setzen voraus, dass die Leistung zusätzlich zum ohnehin geschuldeten Arbeitslohn gewährt wird. Eine reine Gehaltsumwandlung erkennt das Finanzamt bei Sachbezug, Jobticket, Essenszuschuss und Internet-Pauschale nicht an. Ausnahme ist die betriebliche Altersvorsorge — dort ist die Entgeltumwandlung gesetzlich ausdrücklich erlaubt.',
      },
    ],
    quellen: [
      { titel: '§ 8 EStG: Sachbezüge & 50-€-Freigrenze (Abs. 2)', url: 'https://www.gesetze-im-internet.de/estg/__8.html' },
      { titel: '§ 3 EStG: Steuerfreie Einnahmen (Nr. 15 Jobticket, Nr. 63 BAV)', url: 'https://www.gesetze-im-internet.de/estg/__3.html' },
      { titel: 'SvEV: Sachbezugswerte 2026 (16. Änderungsverordnung)', url: 'https://www.gesetze-im-internet.de/svev/', hinweis: 'Sachbezugswert Mittagessen 4,57 € (§ 2 Abs. 1 und 6 SvEV); Essensmarken bis 4,57 € + 3,10 € = 7,67 €/Arbeitstag (BMF-Schreiben vom 18.01.2019).' },
      { titel: '§ 40 EStG: Pauschalierung (Abs. 2 Nr. 1 Mahlzeiten, Nr. 5 Internet)', url: 'https://www.gesetze-im-internet.de/estg/__40.html' },
    ],
  },
  {
    slug: 'kapitalertragsteuer-rechner',
    letzteAktualisierung: '2026-06-22',
    titel: 'Kapitalertragsteuer-Rechner',
    beschreibung: 'Abgeltungssteuer auf Zinsen, Dividenden und Kursgewinne berechnen — inkl. Sparerpauschbetrag, Teilfreistellung und Kirchensteuer.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Kapitalertragsteuer-Rechner — Abgeltung 25 %',
    metaDescription: 'Kapitalertragsteuer berechnen: Abgeltungssteuer auf Zinsen, Dividenden und Kursgewinne inkl. Sparerpauschbetrag und Teilfreistellung.',
    keywords: ['kapitalertragsteuer rechner', 'abgeltungssteuer berechnen', 'kapitalertragsteuer 2026', 'sparerpauschbetrag', 'teilfreistellung etf', 'dividenden steuer', 'zinsen steuer', 'kirchensteuer kapitalerträge', 'günstigerprüfung', 'anlage kap'],
    icon: '📈',
    beispiel: 'Beispiel: 3.000 € Dividenden, Single ohne Kirchensteuer, Pauschbetrag 1.000 € noch nicht verbraucht → steuerpflichtig 2.000 € → 500 € Abgeltungssteuer + 27,50 € Soli = 527,50 €. Netto-Ertrag: 2.472,50 €.',
    faq: [
      {
        frage: 'Wie hoch ist die Abgeltungssteuer 2026?',
        antwort: 'Die Abgeltungssteuer beträgt pauschal 25 % auf Kapitalerträge. Dazu kommen 5,5 % Solidaritätszuschlag (bezogen auf die Steuer, nicht auf den Ertrag) und ggf. Kirchensteuer von 8 % (Bayern, Baden-Württemberg) oder 9 % (übrige Bundesländer). Die effektive Gesamtbelastung liegt zwischen 26,38 % (ohne KiSt) und rund 27,99 % (mit 9 % KiSt).',
      },
      {
        frage: 'Wie hoch ist der Sparerpauschbetrag 2026?',
        antwort: 'Der Sparerpauschbetrag beträgt 2026 für Singles 1.000 € und für Ehepaare mit gemeinsamem Freistellungsauftrag 2.000 € pro Jahr. Bis zu dieser Höhe bleiben Kapitalerträge komplett steuerfrei. Voraussetzung: Sie haben bei Ihrer Bank einen Freistellungsauftrag eingereicht.',
      },
      {
        frage: 'Was bedeutet Teilfreistellung bei ETFs?',
        antwort: 'Seit 2018 bleibt bei Investmentfonds ein Teil der Erträge pauschal steuerfrei, um die Vorbelastung auf Fondsebene auszugleichen. Bei Aktien-ETFs (≥ 51 % Aktienquote) sind 30 % der Erträge steuerfrei, bei Mischfonds (≥ 25 %) 15 %. Bei Rentenfonds und Einzelaktien gibt es keine Teilfreistellung.',
      },
      {
        frage: 'Muss ich Kapitalerträge in der Steuererklärung angeben?',
        antwort: 'In der Regel nein — die Bank führt die Abgeltungssteuer automatisch ab. Sie müssen nur dann die Anlage KAP ausfüllen, wenn Sie Erträge aus dem Ausland, aus mehreren Depots mit Verlustbescheinigung haben, die Günstigerprüfung beantragen möchten oder Kirchensteuer nachträglich erklären müssen (Sperrvermerk).',
      },
      {
        frage: 'Was ist die Günstigerprüfung?',
        antwort: 'Bei der Günstigerprüfung prüft das Finanzamt, ob Ihr persönlicher Einkommensteuersatz unter 25 % liegt. Ist das der Fall, werden Kapitalerträge mit dem niedrigeren persönlichen Satz besteuert statt mit der Abgeltungssteuer — die Differenz erhalten Sie erstattet. Lohnt sich v. a. für Studierende, Rentner und Geringverdiener.',
      },
      {
        frage: 'Mindert die Kirchensteuer die Abgeltungssteuer?',
        antwort: 'Ja. Nach § 32d EStG mindert die gezahlte Kirchensteuer die Bemessungsgrundlage der Abgeltungssteuer (sie wirkt wie eine Sonderausgabe). Deshalb liegt die effektive Abgeltungssteuer mit KiSt nicht bei 25 + 2 %, sondern bei rund 24,45 %. Die Gesamtbelastung inkl. Soli und KiSt beträgt etwa 27,82 % (8 % KiSt) bzw. 27,99 % (9 % KiSt).',
      },
    ],
    affiliate: [
      { programId: 'verivox', context: 'kapitalertrag' },
      { programId: 'cosmosdirekt', context: 'tagesgeld' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was die Abgeltungsteuer ist',
        html: `<p>Die <strong>Kapitalertragsteuer</strong> — meist <strong>Abgeltungsteuer</strong> genannt — ist die pauschale Steuer auf Einkünfte aus Kapitalvermögen: Zinsen, Dividenden, Kursgewinne und Fondserträge. Anders als beim progressiven Einkommensteuertarif gilt hier ein <strong>einheitlicher Satz von 25 %</strong> (§ 32d EStG), unabhängig von der Höhe des übrigen Einkommens. Hinzu kommen <strong>5,5 % Solidaritätszuschlag</strong> auf die Steuer und gegebenenfalls Kirchensteuer.</p><p>Den Abzug erledigt in der Regel die <strong>Bank automatisch</strong>: Sie behält die Steuer direkt ein und führt sie ans Finanzamt ab — daher der Name „Abgeltung". Damit ist die Steuer grundsätzlich erledigt, eine Angabe in der Steuererklärung ist meist nicht nötig. Zwei Stellschrauben senken die Belastung spürbar: der <strong>Sparerpauschbetrag</strong> und die <strong>Teilfreistellung</strong> bei Fonds. Beide zeigt dieser Rechner. Mit dem reinen Vermögensaufbau (ETF-Sparplanrechner) hat die Steuerfrage nichts zu tun — hier geht es allein um die Besteuerung der Erträge. Eingegeben werden die Ertragsart, die Höhe der Erträge, der Familienstand (für den Pauschbetrag), die Kirchensteuerpflicht und gegebenenfalls Verluste; daraus ergibt sich die geschätzte Steuer samt effektivem Steuersatz und Netto-Ertrag.</p>`,
      },
      {
        typ: 'text',
        titel: 'Der Sparerpauschbetrag — und der Freistellungsauftrag',
        html: `<p>Jeder Anleger hat einen jährlichen <strong>Sparerpauschbetrag</strong>: <strong>1.000 € für Singles</strong>, <strong>2.000 € für zusammenveranlagte Ehepaare</strong> (Stand 2026). Bis zu dieser Höhe bleiben Kapitalerträge komplett steuerfrei — erst der Teil darüber wird besteuert.</p><p>Damit die Bank die Erträge nicht vorschnell versteuert, braucht sie einen <strong>Freistellungsauftrag</strong>. Ohne ihn führt sie ab dem ersten Euro Abgeltungsteuer ab, und man muss zu viel gezahlte Steuer später über die Anlage KAP zurückholen. Der Pauschbetrag lässt sich auf mehrere Banken aufteilen — in der Summe darf er den Höchstbetrag aber nicht überschreiten, sonst drohen Rückfragen des Finanzamts. Wer mehrere Depots hat, sollte die Aufteilung also im Blick behalten. Der Freistellungsauftrag ist kostenlos und jederzeit änderbar; er gehört zu den einfachsten Steuer-Optimierungen überhaupt. Auch Ehepaare profitieren: Ein gemeinsamer Freistellungsauftrag bündelt beide Pauschbeträge zu 2.000 €, die flexibel über die Depots beider Partner verteilt werden können. Wer den Auftrag vergisst, verliert kein Geld endgültig — die zu viel einbehaltene Steuer lässt sich über die Anlage KAP zurückholen, nur eben mit Verzögerung und Aufwand.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Zinsen: 2.000 € (ledig)',
        schritte: [
          { label: 'Zinserträge', formel: '', ergebnis: '2.000 €' },
          { label: 'Teilfreistellung', formel: 'Zinsen: keine', ergebnis: '0 €' },
          { label: 'Sparerpauschbetrag (ledig)', formel: '', ergebnis: '− 1.000 €' },
          { label: 'steuerpflichtiger Ertrag', formel: '2.000 − 1.000', ergebnis: '1.000 €' },
          { label: 'Abgeltungsteuer', formel: '1.000 × 25 %', ergebnis: '250 €' },
          { label: 'Solidaritätszuschlag', formel: '250 × 5,5 %', ergebnis: '13,75 €' },
          { label: 'Steuer gesamt', formel: '250 + 13,75', ergebnis: '263,75 €' },
        ],
        fazit: 'Bei 2.000 € Zinsen schützt zunächst der Sparerpauschbetrag die ersten 1.000 € — nur die restlichen 1.000 € werden besteuert. Darauf fallen 25 % Abgeltungsteuer (250 €) plus 5,5 % Solidaritätszuschlag (13,75 €) an, zusammen 263,75 €. Netto bleiben 1.736,25 €. Der effektive Steuersatz auf den gesamten Ertrag liegt damit bei nur 13,2 %, weil der halbe Ertrag steuerfrei blieb. Zinsen und Dividenden genießen keine Teilfreistellung — hier wirkt allein der Pauschbetrag. Läge der Ertrag unter 1.000 €, fiele gar keine Steuer an; erst oberhalb des Pauschbetrags beginnt die Besteuerung mit dem vollen Satz von 26,375 %.',
      },
      {
        typ: 'tabelle',
        titel: 'Teilfreistellung je Anlageart (§ 20 InvStG)',
        kopf: ['Anlageart', 'steuerfrei (Teilfreistellung)', 'steuerpflichtig'],
        zeilen: [
          ['Aktienfonds / Aktien-ETF (≥ 51 %)', '30 %', '70 %'],
          ['Mischfonds (≥ 25 % Aktien)', '15 %', '85 %'],
          ['Zinsen, Anleihen', '0 %', '100 %'],
          ['Dividenden (Einzelwerte)', '0 %', '100 %'],
          ['Aktien-Kursgewinne (direkt)', '0 %', '100 %'],
        ],
        fussnote: 'Teilfreistellung für Privatanleger nach § 20 InvStG, Stand 2026. Sie gleicht die Vorbelastung auf Fondsebene aus: Bei Aktienfonds/-ETFs bleiben 30 % der Erträge steuerfrei, bei Mischfonds 15 %. Für direkt gehaltene Aktien, Dividenden und Zinsen gibt es keine Teilfreistellung — sie ist eine Besonderheit der Fonds. Immobilienfonds (60 %/80 %) bildet dieser Rechner nicht ab. Wichtig: Die Teilfreistellung wird vor dem Sparerpauschbetrag abgezogen — erst wird der steuerfreie Anteil herausgerechnet, dann der Pauschbetrag. Diese Reihenfolge entscheidet darüber, wie viel am Ende überhaupt steuerpflichtig bleibt.',
      },
      {
        typ: 'statistik',
        titel: 'Kapitalertragsteuer in Zahlen (2026)',
        werte: [
          { label: 'Abgeltungsteuer', wert: '25 %', hinweis: '+ 5,5 % Soli → effektiv 26,375 %' },
          { label: 'Sparerpauschbetrag', wert: '1.000 / 2.000 €', hinweis: 'ledig / verheiratet, pro Jahr' },
          { label: 'Teilfreistellung Aktien-ETF', wert: '30 %', hinweis: 'Mischfonds 15 %' },
          { label: 'Effektivsatz Aktien-ETF', wert: '≈ 18,5 %', hinweis: 'ohne Pauschbetrag (0,7 × 26,375 %)' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Aktien-ETF: 2.000 € (ledig)',
        schritte: [
          { label: 'ETF-Erträge', formel: '', ergebnis: '2.000 €' },
          { label: 'Teilfreistellung (30 %)', formel: '2.000 × 30 %', ergebnis: '− 600 €' },
          { label: 'nach Teilfreistellung', formel: '2.000 − 600', ergebnis: '1.400 €' },
          { label: 'Sparerpauschbetrag (ledig)', formel: '', ergebnis: '− 1.000 €' },
          { label: 'steuerpflichtiger Ertrag', formel: '1.400 − 1.000', ergebnis: '400 €' },
          { label: 'Steuer (25 % + Soli)', formel: '400 × 26,375 %', ergebnis: '105,50 €' },
        ],
        fazit: 'Bei einem Aktien-ETF bleiben dank der 30-prozentigen Teilfreistellung von 2.000 € Ertrag schon 600 € steuerfrei. Vom Rest ziehen wir den Sparerpauschbetrag von 1.000 € ab — übrig bleiben nur 400 € steuerpflichtig. Darauf fallen 25 % Abgeltungsteuer plus Soli an, zusammen 105,50 €. Netto bleiben 1.894,50 €, der effektive Steuersatz beträgt nur 5,3 %. Genau diese Kombination aus Teilfreistellung und Pauschbetrag macht den Aktien-ETF steuerlich attraktiv — derselbe Ertrag aus Zinsen hätte 263,75 € gekostet, also mehr als das Doppelte. Wäre der Pauschbetrag bereits anderweitig ausgeschöpft, läge die Steuer bei 1.400 € × 26,375 % = 369,25 € — und der effektive Satz bei den oben genannten rund 18,5 %.',
      },
      {
        typ: 'text',
        titel: 'Warum ETF-Erträge effektiv weniger belastet werden',
        html: `<p>Der niedrige effektive Steuersatz im Beispiel entsteht durch zwei Effekte. Erstens den <strong>Sparerpauschbetrag</strong>, der die ersten 1.000 € schützt. Zweitens — und dauerhaft — die <strong>Teilfreistellung</strong>: Bei Aktienfonds und Aktien-ETFs werden nur 70 % der Erträge überhaupt besteuert. Der Grund ist ein Ausgleich: Die Unternehmen im Fonds zahlen bereits Körperschaftsteuer, die Teilfreistellung mildert diese Vorbelastung beim Anleger.</p><p>Ist der Sparerpauschbetrag bereits ausgeschöpft, zeigt sich der reine Teilfreistellungs-Effekt: Statt 26,375 % werden auf Aktien-ETF-Erträge effektiv nur rund <strong>18,5 %</strong> fällig (70 % × 26,375 %). Auf 10.000 € ETF-Gewinn ohne verbleibenden Pauschbetrag sind das etwa 1.846 € statt 2.638 € bei Zinsen. Dieser strukturelle Vorteil gilt unabhängig von der Höhe und ist einer der Gründe, warum breit streuende Aktien-ETFs auch steuerlich beliebt sind. Bei Mischfonds fällt der Effekt mit 15 % Teilfreistellung schwächer aus, bei reinen Renten- oder Geldmarktfonds entfällt er ganz. Maßgeblich ist die tatsächliche Aktienquote des Fonds — sie steht in den Anlagebedingungen und entscheidet, welche Teilfreistellung das Finanzamt anerkennt. Die Bank wendet die passende Quote in der Regel automatisch an, sodass man sich darum nicht selbst kümmern muss.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Mit Kirchensteuer: die ÷ (4 + k)-Formel',
        schritte: [
          { label: 'steuerpflichtiger Ertrag (Zinsen)', formel: '', ergebnis: '1.000 €' },
          { label: 'Abgeltungsteuer mit KiSt 9 %', formel: '1.000 ÷ (4 + 0,09)', ergebnis: '244,50 €' },
          { label: 'Solidaritätszuschlag', formel: '244,50 × 5,5 %', ergebnis: '13,45 €' },
          { label: 'Kirchensteuer', formel: '244,50 × 9 %', ergebnis: '22,00 €' },
          { label: 'Steuer gesamt', formel: '244,50 + 13,45 + 22,00', ergebnis: '279,95 €' },
        ],
        fazit: 'Kirchensteuer auf Kapitalerträge wird nicht einfach obendrauf gerechnet. Weil sie selbst die Bemessungsgrundlage mindert (§ 32d EStG), sinkt die Abgeltungsteuer leicht: Statt 250 € sind es nur 244,50 € (Formel: steuerpflichtiger Ertrag ÷ (4 + Kirchensteuersatz als Dezimalzahl), hier ÷ 4,09). Darauf kommen Soli und Kirchensteuer, zusammen 279,95 €. Eine naive Rechnung „250 € + 9 %" wäre also falsch — der Rechner nutzt die korrekte Formel automatisch. In Bayern und Baden-Württemberg (8 %) fällt die Belastung minimal geringer aus, dort lautet der Teiler 4,08. Unterm Strich erhöht die Kirchensteuer die effektive Gesamtbelastung von 26,375 % auf rund 27,82 % (8 %) bzw. 27,99 % (9 %) — spürbar, aber dank der Abzugsfähigkeit weniger als der nominale Kirchensteuersatz vermuten ließe.',
      },
      {
        typ: 'text',
        titel: 'Verlustverrechnung und Günstigerprüfung',
        html: `<p><strong>Verluste</strong> aus Kapitalanlagen werden mit Gewinnen verrechnet, aber in getrennten „Töpfen": Verluste aus <strong>direkt gehaltenen Aktien</strong> dürfen nur mit Aktien-Kursgewinnen verrechnet werden (§ 20 Abs. 6 EStG), alle übrigen Verluste (ETF, Anleihen u. a.) mit allen anderen Kapitalerträgen. Die Bank führt diese Töpfe automatisch; bei mehreren Depots braucht es eine Verlustbescheinigung (Frist 15. Dezember).</p><p>Die <strong>Günstigerprüfung</strong> lohnt für alle mit niedrigem persönlichem Steuersatz: Wer mit seinem zu versteuernden Einkommen unter etwa 18.000 € (Single) liegt, zahlt regulär weniger als 25 %. Über die Anlage KAP prüft das Finanzamt, ob der persönliche Tarif günstiger ist, und erstattet die Differenz — typisch für Studierende, Rentner und Geringverdiener. Der Antrag kostet nichts und kann nicht zum Nachteil ausfallen: Das Finanzamt wendet automatisch die für den Anleger günstigere Variante an. Ein häufiger Fehler ist, Verlustbescheinigungen über die Jahresgrenze zu verschenken: Wer Depots bei mehreren Banken hat und Verluste übergreifend verrechnen will, muss die Bescheinigung bis zum 15. Dezember beantragen — sonst bleiben die Verluste im jeweiligen Depot gefangen und lassen sich nur dort mit künftigen Gewinnen verrechnen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was die Kapitalertragsteuer bestimmt',
        punkte: [
          'Die Ertragsart — nur Fonds (Aktien-/Mischfonds) genießen die Teilfreistellung.',
          'Der Sparerpauschbetrag: 1.000 € (ledig) / 2.000 € (verheiratet) — per Freistellungsauftrag sichern.',
          'Die Teilfreistellung: 30 % bei Aktien-ETF, 15 % bei Mischfonds, 0 % bei Zinsen/Dividenden/Direktaktien.',
          'Kirchensteuer mindert die Bemessungsgrundlage — Formel steuerpflichtig ÷ (4 + Kirchensteuersatz).',
          'Verluste nur im passenden Topf verrechenbar (Aktien-Topf getrennt, § 20 Abs. 6 EStG).',
          'Bei niedrigem persönlichem Steuersatz die Günstigerprüfung (Anlage KAP) prüfen.',
          'Bei thesaurierenden Fonds die jährliche Vorabpauschale beachten — sie wird beim Verkauf angerechnet.',
          'Effektive Belastung 26,375 % (ohne KiSt) bis ~27,99 % (mit 9 % KiSt) auf den steuerpflichtigen Teil.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Steuer- oder Anlageberatung',
        text: 'Dieser Rechner schätzt die Kapitalertragsteuer nach § 32d EStG und § 20 InvStG mit den 2026 geltenden Werten (Abgeltungsteuer 25 %, Sparerpauschbetrag 1.000/2.000 €, unverändert gegenüber 2025). Er ist eine Orientierung und ersetzt keine Steuer- oder Anlageberatung. Nicht abgebildet sind unter anderem die Vorabpauschale bei thesaurierenden Fonds, ausländische Quellensteuern, Immobilienfonds-Teilfreistellungen und der genaue Ablauf der Günstigerprüfung. Maßgeblich ist der Steuerbescheid des Finanzamts. Wer Kapitalerträge aus dem Ausland oder mehreren Depots hat, sollte die Anlage KAP nutzen; bei größeren Vermögen hilft eine Steuerberatung. Die hier gezeigten Beispielwerte sind nach der Component-Logik des Rechners ermittelt (Reihenfolge: Teilfreistellung, Verlustverrechnung, Sparerpauschbetrag, dann Abgeltungsteuer) und auf den Cent gerundet.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Freistellungsauftrag und Vorabpauschale',
        text: 'Zwei einfache Hebel: Erstens den Freistellungsauftrag über den vollen Sparerpauschbetrag einrichten und sinnvoll auf die Banken verteilen — so bleibt der erste Ertrag steuerfrei, ohne dass man das Geld über die Steuererklärung zurückholen muss; wer mehrere Depots hat, sollte die Aufteilung jährlich überprüfen. Zweitens an die Vorabpauschale denken: Bei thesaurierenden (wiederanlegenden) Fonds zieht die Bank schon während der Haltedauer eine kleine jährliche Steuer auf einen fiktiven Mindestertrag ein. Das ist keine zusätzliche Steuer, sondern eine Vorauszahlung, die beim späteren Verkauf angerechnet wird — der Sparerpauschbetrag deckt sie aber oft vollständig ab. Gerade bei langfristigem ETF-Sparen sorgt die Vorabpauschale dafür, dass nicht die gesamte Steuerlast erst beim Verkauf nach Jahrzehnten anfällt — unterm Strich ändert sich an der Gesamtsteuer dadurch aber nichts.',
      },
    ],
    quellen: [
      { titel: '§ 32d EStG — Gesonderter Steuertarif für Kapitalerträge', url: 'https://www.gesetze-im-internet.de/estg/__32d.html', hinweis: 'Abgeltungsteuer 25 %; Kirchensteuer-Sonderregel (÷ (4 + k)). Stand 2026.' },
      { titel: '§ 20 InvStG — Teilfreistellung', url: 'https://www.gesetze-im-internet.de/invstg_2018/__20.html', hinweis: 'Teilfreistellung für Privatanleger: Aktienfonds 30 %, Mischfonds 15 %.' },
      { titel: '§ 20 EStG — Einkünfte aus Kapitalvermögen', url: 'https://www.gesetze-im-internet.de/estg/__20.html', hinweis: 'Sparerpauschbetrag und Verlustverrechnung (Abs. 6, getrennter Aktien-Topf).' },
    ],
  },
  {
    slug: 'afa-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'AfA-Rechner',
    beschreibung: 'Abschreibung berechnen: Lineare und degressive AfA für Anlagegüter, Immobilien und GWG mit AfA-Plan und Rechenweg.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'AfA-Rechner 2026 — linear & degressiv',
    metaDescription: 'Abschreibung berechnen: Lineare und degressive AfA für Anlagegüter, Immobilien und GWG kostenlos — inklusive AfA-Plan und Rechenweg.',
    keywords: ['afa rechner', 'abschreibung berechnen', 'afa linear', 'afa degressiv', 'gwg abschreibung', 'afa tabelle', 'nutzungsdauer', 'anlagevermögen abschreibung', 'restbuchwert berechnen', 'afa pro rata temporis'],
    icon: '📉',
    beispiel: 'PC für 2.400 € netto, Nutzungsdauer 3 Jahre, linear: 800 €/Jahr bzw. 66,67 €/Monat. Anschaffung am 01.07. → erstes Jahr anteilig 400 € (6/12).',
    // W19-Goldstandard: afa-rechner auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Leitformat „Methoden-Vergleich" — 3 vergleich dominant (linear vs. degressiv · GWG vs.
    // Sammelposten · Booster-Fenster vs. ab 2028), grenzt sich von gewerbesteuer/kapitalertrag
    // (beide beispielrechnung-dominant) ab. Alle AfA-Werte aus lib/berechnungen/afa.ts
    // reproduziert (Resolver-Check 25.06.2026): Maschine 100.000 €/10 J degressiv 30 % →
    // 30.000/21.000/14.700/10.290/7.203 € (J1–5); GWG 800 € Sofort; Sammelposten 1.000 € →
    // 200 €/J × 5. Degressiv § 7 Abs. 2 EStG n.F. (Investitionssofortprogramm, BGBl. I Nr. 161
    // v. 18.07.2025): max. 3× linear/30 %, Fenster 01.07.2025–31.12.2027, ab 2028 nur linear
    // (Lib-Fix 8800688). W183: frühere Fenster 2020–2022 (25 %) und 04–12/2024 (20 %) in der Lib,
    // dazwischen linear; § 7 Abs. 5a jetzt 5 % vom Restwert mit Wechsel zur linearen AfA.
    // erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist AfA — und warum abschreiben?',
        html: `<p><strong>AfA</strong> steht für „Absetzung für Abnutzung" — die steuerliche Abschreibung. Wer ein Wirtschaftsgut kauft, das länger als ein Jahr genutzt wird, darf die Anschaffungskosten nicht sofort komplett als Ausgabe absetzen, sondern verteilt sie über die <strong>Nutzungsdauer</strong>. Jedes Jahr wird ein Teil als Betriebsausgabe oder Werbungskosten abgezogen.</p><p>Der Grund ist die periodengerechte Zuordnung: Eine Maschine, ein Firmenwagen oder ein vermietetes Gebäude verlieren über die Jahre an Wert. Würde man die vollen Kosten im Kaufjahr absetzen, wäre der Gewinn dort künstlich niedrig und in den Folgejahren zu hoch. Die AfA glättet das und bildet den tatsächlichen Werteverzehr ab.</p><p>Geregelt ist alles in <strong>§ 7 EStG</strong>. Die typischen Nutzungsdauern stehen in den AfA-Tabellen des Bundesfinanzministeriums — etwa PC 3 Jahre, Büromöbel 13 Jahre, Pkw 6 Jahre. Dieser Rechner zeigt für jede Methode den vollständigen AfA-Plan mit Restbuchwert — ob für Einzelunternehmer, Freiberufler, Vermieter oder eine GmbH, deren Gewinn auch die <a href="/finanzen/gmbh-geschaeftsfuehrer-rechner">Geschäftsführer-Vergütung</a> beeinflusst.</p>`,
      },
      {
        typ: 'text',
        titel: 'AfA-Tabellen: welche Nutzungsdauer gilt?',
        html: `<p>Die Höhe der jährlichen AfA hängt direkt von der <strong>Nutzungsdauer</strong> ab — und die ist nicht frei wählbar. Maßgeblich sind die <strong>AfA-Tabellen des Bundesfinanzministeriums</strong>, die für nahezu jede Anlageklasse eine betriebsgewöhnliche Nutzungsdauer festlegen. Typische Werte: PC und Notebook 3 Jahre, Smartphone 5 Jahre, Büromöbel 13 Jahre, Pkw 6 Jahre, Maschinen je nach Art 5 bis 20 Jahre.</p><p>Wer die Nutzungsdauer zu kurz ansetzt, schreibt schneller ab, riskiert aber Rückfragen vom Finanzamt; wer zu lang ansetzt, verschenkt jährliches Abschreibungsvolumen. Bei <strong>gebrauchten</strong> Wirtschaftsgütern zählt die <strong>Restnutzungsdauer</strong> ab Kauf, nicht die volle Tabellendauer.</p><p>Eine Besonderheit gilt für Computer-Hardware und Software: Seit 2021 lässt die Finanzverwaltung hier eine Nutzungsdauer von nur <strong>einem Jahr</strong> zu — faktisch eine Sofortabschreibung, unabhängig vom Kaufpreis. Geben Sie im Rechner einfach die passende Nutzungsdauer ein, um den vollständigen AfA-Plan zu erhalten.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Die fünf AfA-Methoden im Überblick',
        kopf: ['Methode', 'Wofür / Grenze', 'Satz', 'Rechtsgrundlage'],
        zeilen: [
          ['Linear', 'Standard, alle abnutzbaren WG', '100 % ÷ Nutzungsdauer', '§ 7 Abs. 1 EStG'],
          // W183: vorher „Anschaffung 2025–2027“ und „5 % linear p. a.“ (§ 7 Abs. 5a ist degressiv vom Restwert).
          ['Degressiv (Booster)', 'bewegliche WG, Anschaffung 07/2025–12/2027', 'max. 3× linear, 30 %', '§ 7 Abs. 2 EStG n.F.'],
          ['GWG-Sofortabschreibung', '≤ 800 € netto, sofort', '100 % im Anschaffungsjahr', '§ 6 Abs. 2 EStG'],
          ['Sammelposten-Pool', '250,01–1.000 € netto', '20 %/Jahr über 5 Jahre', '§ 6 Abs. 2a EStG'],
          ['Degressive AfA Wohngebäude', 'Baubeginn 10/2023–09/2029', '5 % vom Restwert p. a.', '§ 7 Abs. 5a EStG'],
        ],
        fussnote: 'Alle Wertgrenzen netto (vorsteuerabzugsberechtigt); Kleinunternehmer nach § 19 UStG rechnen brutto (800 € netto = 952 € bei 19 %). Die betriebsgewöhnliche Nutzungsdauer entnehmen Sie den AfA-Tabellen des BMF.',
      },
      {
        typ: 'text',
        titel: 'Linear vs. degressiv: der Liquiditätsvorteil',
        html: `<p>Die beiden wichtigsten Methoden für bewegliche Wirtschaftsgüter sind linear und degressiv. Bei der <strong>linearen AfA</strong> (§ 7 Abs. 1 EStG) werden die Kosten gleichmäßig verteilt: 100.000 € über 10 Jahre ergeben jedes Jahr 10.000 €. Einfach und planbar.</p><p>Die <strong>degressive AfA</strong> (§ 7 Abs. 2 EStG) rechnet dagegen mit einem festen Prozentsatz auf den <strong>Restbuchwert</strong>. Dadurch ist die Abschreibung in den ersten Jahren deutlich höher und sinkt mit der Zeit. Das bringt einen <strong>Liquiditätsvorteil</strong>: Mehr Abschreibung früh senkt den steuerpflichtigen Gewinn genau dann, wenn das Wirtschaftsgut neu und teuer war.</p><p>Über die gesamte Nutzungsdauer schreiben beide Methoden denselben Betrag ab — es geht nur um die zeitliche Verteilung. Weil die degressive AfA später unter die lineare fällt, ist ein <strong>Wechsel zur linearen Methode</strong> erlaubt und ab einem bestimmten Jahr vorteilhaft; der Rechner vollzieht ihn automatisch.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Lineare vs. degressive AfA',
        spalteA: 'Lineare AfA',
        spalteB: 'Degressive AfA (Booster)',
        zeilen: [
          { kriterium: 'Berechnungsbasis', a: 'Anschaffungskosten (konstant)', b: 'Restbuchwert (sinkend)' },
          { kriterium: 'Jahresbetrag', a: 'jedes Jahr gleich', b: 'früh hoch, später fallend' },
          { kriterium: 'Satz', a: '100 % ÷ Nutzungsdauer', b: 'max. 3× linear, 30 %' },
          // W183: vorher „nur Anschaffung 2025–2027“ — das Fenster beginnt am 01.07.2025.
          { kriterium: 'Zulässig', a: 'immer', b: 'nur Anschaffung 07/2025–12/2027' },
          { kriterium: 'Vorteil', a: 'einfach und planbar', b: 'früher Liquiditäts- und Steuervorteil' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Maschine 100.000 €: degressiv vs. linear',
        schritte: [
          { label: 'Linearer Satz', formel: '100 % ÷ 10 Jahre', ergebnis: '10 % = 10.000 €/Jahr' },
          { label: 'Degressiver Satz', formel: 'min(3 × 10 %, 30 %)', ergebnis: '30 %' },
          { label: 'Degressiv Jahr 1', formel: '30 % von 100.000 €', ergebnis: '30.000 €' },
          { label: 'Degressiv Jahr 2', formel: '30 % von 70.000 €', ergebnis: '21.000 €' },
          { label: 'Linear Jahr 1 + 2', formel: '2 × 10.000 €', ergebnis: '20.000 €' },
        ],
        fazit: 'Schon in den ersten beiden Jahren bringt die degressive AfA 51.000 € statt 20.000 € — ein Liquiditätsvorteil von 31.000 €, der die Steuerlast früh senkt. Insgesamt schreiben beide Methoden dieselben 100.000 € ab, nur die zeitliche Verteilung unterscheidet sich. Sobald linear günstiger wird, wechselt der Rechner automatisch — bei zehn Jahren Nutzungsdauer lohnt der Wechsel etwa ab dem siebten Jahr, wenn die lineare Restwert-AfA die fallende degressive übersteigt.',
      },
      {
        typ: 'tabelle',
        titel: 'Degressiver AfA-Plan (100.000 €, 30 %)',
        kopf: ['Jahr', 'AfA (30 %)', 'kumuliert', 'Restbuchwert'],
        zeilen: [
          ['1', '30.000 €', '30.000 €', '70.000 €'],
          ['2', '21.000 €', '51.000 €', '49.000 €'],
          ['3', '14.700 €', '65.700 €', '34.300 €'],
          ['4', '10.290 €', '75.990 €', '24.010 €'],
          ['5', '7.203 €', '83.193 €', '16.807 €'],
          ['6', '5.042 €', '88.235 €', '11.765 €'],
        ],
        fussnote: 'Maschine 100.000 € netto, Nutzungsdauer 10 Jahre, ganzjährige Anschaffung 2026, degressiv 30 %. Jede Jahres-AfA = 30 % vom Restbuchwert. Sobald die lineare Restwert-AfA höher ist, wechselt der Rechner automatisch und verteilt den Rest gleichmäßig.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Investitions-Booster: 30 % befristet bis Ende 2027',
        text: 'Das Investitionssofortprogramm („Wachstumsbooster", BGBl. I Nr. 161 vom 18.07.2025) lässt die degressive AfA für bewegliche Wirtschaftsgüter mit bis zu 30 % wieder zu — befristet auf Anschaffungen vom 01.07.2025 bis 31.12.2027. Wer eine größere Investition plant und früh Abschreibungsvolumen heben will, kann sie unter Umständen in dieses Fenster vorziehen. Ab 2028 ist — Stand heute — wieder nur die lineare AfA möglich, sofern der Gesetzgeber nicht verlängert.',
      },
      {
        typ: 'text',
        titel: 'Der Investitions-Booster als aktuelles Kern-Feature',
        // W183: Satz zu den früheren Fenstern (2020–2022, 04–12/2024) ergänzt.
        html: `<p>Die degressive AfA ist kein Dauerrecht — sie wird vom Gesetzgeber gezielt als Konjunkturinstrument ein- und ausgeschaltet. Aktuell gilt das <strong>Investitionssofortprogramm</strong> (Wachstumsbooster, BGBl. I Nr. 161 vom 18.07.2025): Für bewegliche Wirtschaftsgüter des Anlagevermögens, die zwischen dem <strong>1. Juli 2025 und dem 31. Dezember 2027</strong> angeschafft werden, ist die degressive AfA mit bis zu <strong>30 %</strong> (höchstens dem Dreifachen des linearen Satzes) zulässig. Für frühere Anschaffungen gelten die alten Fenster weiter: vom 1. April bis 31. Dezember 2024 höchstens 20 % (das Doppelte), von 2020 bis 2022 höchstens 25 % (das 2,5-Fache). Wer 2023, im ersten Quartal 2024 oder im ersten Halbjahr 2025 angeschafft hat, schreibt linear ab.</p><p>Für Unternehmen ist das ein spürbarer Hebel: Eine Investition, die ohnehin ansteht, kann in dieses Fenster vorgezogen werden, um früh Abschreibungsvolumen und damit eine Steuerstundung zu heben. Das verbessert die Liquidität in der Investitionsphase.</p><p>Nach dem 31.12.2027 ist — Stand heute — wieder nur die lineare AfA möglich. Die niedrigere Steuerlast wirkt sich auch auf die <a href="/finanzen/gewerbesteuer-rechner">Gewerbesteuer</a> aus, weil der Gewerbeertrag durch die höhere Abschreibung sinkt.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'GWG-Sofortabschreibung vs. Sammelposten-Pool',
        spalteA: 'GWG-Sofortabschreibung',
        spalteB: 'Sammelposten-Pool',
        zeilen: [
          { kriterium: 'Wertgrenze (netto)', a: 'bis 800 €', b: '250,01 € bis 1.000 €' },
          { kriterium: 'Abschreibung', a: '100 % sofort im Kaufjahr', b: '20 %/Jahr über 5 Jahre' },
          { kriterium: 'Pro-rata-Regel', a: 'nein — voller Betrag', b: 'nein — voller Jahresbetrag' },
          { kriterium: 'Buchführung', a: 'einzeln, aber sofort abgesetzt', b: 'Sammelposten, kein Einzelnachweis' },
          { kriterium: 'Wahlrecht', a: 'pro Wirtschaftsjahr einheitlich', b: 'pro Wirtschaftsjahr einheitlich' },
        ],
      },
      {
        typ: 'text',
        titel: 'GWG, Sammelposten und die 800-€-Grenze',
        html: `<p>Für günstige Anlagegüter gibt es Vereinfachungen. <strong>Geringwertige Wirtschaftsgüter</strong> (GWG, § 6 Abs. 2 EStG) bis <strong>800 € netto</strong> dürfen im Anschaffungsjahr sofort vollständig abgeschrieben werden — ohne pro-rata, ohne mehrjährigen Plan. 800 € netto entsprechen bei 19 % Umsatzsteuer 952 € brutto.</p><p>Alternativ steht der <strong>Sammelposten-Pool</strong> (§ 6 Abs. 2a EStG) zur Wahl: Güter zwischen 250,01 € und 1.000 € netto wandern in einen Pool, der pauschal mit 20 % pro Jahr über fünf Jahre abgeschrieben wird — unabhängig von der individuellen Nutzungsdauer und ohne Einzel-Anlagenbuchhaltung.</p><p>Wichtig: Beide Wege sind ein <strong>Wahlrecht</strong>, das pro Wirtschaftsjahr einheitlich ausgeübt werden muss. Wer den Sammelposten wählt, muss alle betroffenen Güter des Jahres hineinlegen. Die Wertgrenzen gelten netto; die Umsatzsteuer rechnet der <a href="/finanzen/mwst-rechner">MwSt-Rechner</a> heraus.</p>`,
      },
      {
        typ: 'text',
        titel: 'Pro rata temporis: das erste Jahr ist anteilig',
        html: `<p>Eine Feinheit entscheidet über die Höhe der AfA im ersten Jahr: die <strong>Monatsregel</strong> (pro rata temporis). Im Anschaffungsjahr wird nur zeitanteilig abgeschrieben — für jeden vollen Monat, in dem das Wirtschaftsgut schon zum Betrieb gehörte, ein Zwölftel der Jahres-AfA.</p><p>Ein Beispiel: Wer eine Maschine am <strong>1. Juli</strong> kauft, darf im ersten Jahr nur 6/12 der vollen Jahres-AfA absetzen. Aus 800 € Jahres-AfA werden so 400 €. Die fehlenden sechs Monate werden im Jahr nach Ablauf der Nutzungsdauer nachgeholt — die Abschreibung verschiebt sich also nach hinten, geht aber nicht verloren.</p><p>Ausgenommen von der Monatsregel sind die GWG-Sofortabschreibung und der Sammelposten — dort wird im Anschaffungsjahr immer der volle Betrag angesetzt. Der Rechner berücksichtigt die Monatsregel automatisch über das eingegebene Anschaffungsdatum.</p>`,
      },
      {
        typ: 'text',
        titel: 'Immobilien: die Gebäude-AfA',
        // W183: vorher „für neue Mietwohngebäude … Voraussetzung sind bestimmte Effizienzhaus-Standards“.
        html: `<p>Für Immobilien gelten eigene AfA-Sätze, die nicht über eine Nutzungsdauer-Eingabe, sondern direkt vom Gesetz vorgegeben sind. Für <strong>Bestandsgebäude</strong> sind es <strong>2 %</strong> pro Jahr (Fertigstellung ab 1925) bzw. <strong>2,5 %</strong> für ältere, und <strong>3 %</strong> für neu errichtete Wohngebäude ab Baujahr 2023 (§ 7 Abs. 4 EStG).</p><p>Zusätzlich gibt es die <strong>degressive Gebäude-AfA</strong> für Wohngebäude (§ 7 Abs. 5a EStG), deren Bau nach dem 30. September 2023 und vor dem 1. Oktober 2029 beginnt oder die in diesem Zeitraum gekauft werden: 5 % auf den jeweiligen Restwert, später ist der Wechsel zur linearen AfA erlaubt (Restwert verteilt auf die Restnutzungsdauer). Einen Effizienzhaus-Standard verlangt § 7 Abs. 5a nicht; den setzt nur die Sonder-AfA nach § 7b voraus. Bei 300.000 € Herstellungskosten sind das im ersten vollen Jahr 15.000 €, im zweiten 14.250 €; der Wechsel lohnt sich ab etwa dem 15. Jahr.</p><p>Wichtig bei jeder Immobilien-AfA: Nur das <strong>Gebäude</strong> wird abgeschrieben, nicht Grund und Boden — der Grundstücksanteil muss aus dem Kaufpreis herausgerechnet werden. Vermieter machen die AfA in der Anlage V geltend; sie ist oft der größte Posten der Vermietungsrendite, die der <a href="/finanzen/mietrendite-rechner">Mietrendite-Rechner</a> ausweist.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Degressiv im Booster-Fenster vs. ab 2028',
        // W183: vorher „Anschaffung 2025–2027“.
        spalteA: 'Anschaffung 07/2025–12/2027',
        spalteB: 'Anschaffung ab 2028',
        zeilen: [
          { kriterium: 'Degressive AfA', a: 'zulässig (bis 30 %)', b: 'nicht mehr zulässig' },
          { kriterium: 'Methodenwahl', a: 'degressiv oder linear', b: 'nur noch linear' },
          { kriterium: 'Jahr-1-AfA (100.000 €/10 J)', a: '30.000 € degressiv', b: '10.000 € linear' },
          { kriterium: 'Rechtsgrundlage', a: '§ 7 Abs. 2 EStG n.F.', b: '§ 7 Abs. 1 EStG' },
          { kriterium: 'Planungstipp', a: 'Investition ggf. vorziehen', b: 'auf IAB § 7g EStG prüfen' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte AfA 2026',
        werte: [
          { label: 'Degressiver Höchstsatz', wert: '30 %', hinweis: 'max. 3× linear, § 7 Abs. 2 EStG n.F.' },
          { label: 'Booster-Fenster', wert: '07/2025–12/2027', hinweis: 'danach nur noch lineare AfA' },
          { label: 'GWG-Grenze', wert: '800 €', hinweis: 'netto, Sofortabschreibung (§ 6 Abs. 2)' },
          { label: 'Sammelposten', wert: '250,01–1.000 €', hinweis: '20 %/Jahr über 5 Jahre (§ 6 Abs. 2a)' },
          { label: 'Wohngebäude neu', wert: '3 % linear', hinweis: 'optional 5 % degressiv (§ 7 Abs. 5a)' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'AfA richtig nutzen',
        punkte: [
          'Nutzungsdauer aus der BMF-AfA-Tabelle entnehmen — nicht schätzen',
          'Anschaffungskosten netto ansetzen (Kleinunternehmer nach § 19 UStG: brutto)',
          'Anschaffungsdatum genau erfassen — das erste Jahr wird pro rata temporis (monatsweise) gerechnet',
          // W183: vorher „2025–2027“.
          'Bei beweglichen WG mit Anschaffung 07/2025–12/2027 die degressive AfA prüfen — früher Liquiditätsvorteil',
          'Wechsel degressiv → linear nutzen, sobald linear günstiger wird (Rechner macht es automatisch)',
          'Güter bis 800 € netto sofort abschreiben (GWG) oder einheitlich in den Sammelposten legen',
          'Bei Immobilien den Grundstücksanteil herausrechnen — Grund und Boden wird nicht abgeschrieben',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Vereinfachte Schätzung — keine Steuerberatung',
        text: 'Diese Berechnung ist eine vereinfachte Schätzung. Maßgeblich sind die betriebsgewöhnliche Nutzungsdauer nach den AfA-Tabellen des BMF und Ihre individuellen Verhältnisse. Sonderfälle wie der Investitionsabzugsbetrag (§ 7g EStG), die Sonder-AfA für kleine Betriebe oder besondere Formen der Gebäude-AfA sind nicht vollständig abgebildet. Verbindlich ist allein die steuerliche Beratung bzw. Ihr Finanzamt. Dies ist keine Steuerberatung.',
      },
    ],
    faq: [
      {
        frage: 'Was bedeutet AfA?',
        antwort: 'AfA steht für „Absetzung für Abnutzung" — das ist die steuerliche Bezeichnung für die jährliche Abschreibung eines Wirtschaftsguts. Statt die Anschaffungskosten im Kaufjahr komplett als Ausgabe zu verbuchen, werden sie über die Nutzungsdauer verteilt und jedes Jahr anteilig als Betriebsausgabe oder Werbungskosten abgezogen. Rechtsgrundlage ist § 7 EStG.',
      },
      {
        frage: 'Wann ist lineare und wann degressive AfA sinnvoll?',
        antwort: 'Die lineare AfA verteilt die Kosten gleichmäßig und ist immer zulässig — sie passt zu stabil genutzten Wirtschaftsgütern. Die degressive AfA bringt höhere Abschreibungen in den ersten Jahren und senkt dort die Steuerlast; sinnvoll ist sie, wenn Sie aktuell hohe Gewinne haben, Liquidität brauchen oder das Wirtschaftsgut in den ersten Jahren stark an Wert verliert (z. B. IT-Hardware, Fahrzeuge). Der Wechsel zur linearen Methode ist erlaubt — unser Rechner macht ihn automatisch, sobald linear günstiger wird.',
      },
      {
        frage: 'Was sind GWG und bis zu welchem Betrag darf ich sofort abschreiben?',
        antwort: 'Geringwertige Wirtschaftsgüter (GWG) sind bewegliche, abnutzbare und selbstständig nutzbare Anlagegüter bis 800 € netto (952 € brutto). Sie dürfen im Anschaffungsjahr sofort komplett als Betriebsausgabe abgezogen werden (§ 6 Abs. 2 EStG). Alternativ können Sie für GWG zwischen 250 € und 1.000 € den sogenannten Sammelposten nutzen, der über 5 Jahre abgeschrieben wird — diese Wahl gilt dann einheitlich für alle GWG des Wirtschaftsjahres.',
      },
      {
        frage: 'Wie finde ich die richtige Nutzungsdauer?',
        antwort: 'Die betriebsgewöhnliche Nutzungsdauer entnehmen Sie den AfA-Tabellen des Bundesfinanzministeriums (BMF). Dort sind Anlagegüter nach Branchen und Klassen aufgelistet — z. B. PC 3 Jahre, Büromöbel 13 Jahre, Pkw 6 Jahre, Maschinen je nach Art 5 bis 20 Jahre. Für Immobilien gelten gesetzliche AfA-Sätze (2 %, 2,5 % oder 3 %). Wer zu niedrig ansetzt, riskiert Rückfragen vom Finanzamt; wer zu hoch ansetzt, verschenkt Abschreibung.',
      },
      {
        frage: 'Warum ist die AfA im ersten Jahr oft niedriger?',
        antwort: 'Weil im Jahr der Anschaffung nur anteilig abgeschrieben wird — und zwar pro rata temporis, also monatsweise. Wer eine Maschine am 1. Juli kauft, darf im ersten Jahr nur 6/12 der vollen Jahres-AfA geltend machen. Die fehlenden 6/12 werden im Jahr nach Ablauf der Nutzungsdauer nachgeholt. Unser Rechner berücksichtigt das automatisch über das Anschaffungsdatum.',
      },
      {
        frage: 'Gilt die AfA auch für Vermieter?',
        // W183: vorher „optional 5 % degressiv in den ersten Jahren“ ohne Zeitfenster.
        antwort: 'Ja. Vermieter einer Immobilie können die Gebäude-AfA als Werbungskosten in der Anlage V geltend machen. Für Bestandsgebäude gelten 2 % (Baujahr ab 1925) oder 2,5 % (älter). Für neue Wohngebäude ab Baujahr 2023 sind es 3 % linear; bei Baubeginn zwischen Oktober 2023 und September 2029 wahlweise 5 % vom jeweiligen Restwert (§ 7 Abs. 5a EStG) mit späterem Wechsel zur linearen AfA. Der Grundstücksanteil wird nicht abgeschrieben — er muss aus dem Kaufpreis herausgerechnet werden. Die AfA ist bei vermieteten Immobilien einer der größten steuerlichen Hebel.',
      },
    ],
    quellen: [
      { titel: '§ 7 EStG: AfA (Abs. 1 linear, Abs. 2 degressiv, Abs. 5a Wohngebäude)', url: 'https://www.gesetze-im-internet.de/estg/__7.html' },
      { titel: '§ 6 EStG: GWG & Sammelposten (Abs. 2 / Abs. 2a)', url: 'https://www.gesetze-im-internet.de/estg/__6.html' },
      { titel: 'Bundesfinanzministerium: AfA-Tabellen & Investitionssofortprogramm', url: 'https://www.bundesfinanzministerium.de', hinweis: 'Degressive AfA bis 30 % für bewegliche WG, Anschaffung 01.07.2025–31.12.2027 (BGBl. I Nr. 161 v. 18.07.2025).' },
    ],
    affiliate: [
      { programId: 'lexware', context: 'afa' },
      { programId: 'cosmosdirekt', context: 'wohngebaeude' },
    ],
  },
  {
    slug: 'betriebskosten-rechner',
    letzteAktualisierung: '2026-06-21',
    titel: 'Betriebskosten-Rechner',
    beschreibung: 'Monatliche Betriebskosten für Selbstständige und Gewerbe kalkulieren — mit Break-Even-Analyse.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Betriebskosten-Rechner — Selbstständige',
    metaDescription: 'Betriebskosten-Rechner: Fix- und variable Kosten, Unternehmerlohn und nötigen Stundensatz kostenlos berechnen — für Freelancer, GmbH und UG.',
    keywords: ['betriebskosten rechner', 'betriebskosten berechnen', 'kosten selbstständige', 'fixkosten variable kosten', 'break even analyse', 'unternehmerlohn berechnen', 'stundensatz kalkulation', 'betriebsausgaben'],
    icon: '💼',
    beispiel: 'Beispiel: 1.110 € Fixkosten + 300 € variable Kosten + 3.000 € Unternehmerlohn = 4.410 €/Monat → Stundensatz ≈ 37,80 € (bei 1.400 Std./Jahr)',
    faq: [
      {
        frage: 'Welche Betriebskosten haben Selbstständige?',
        antwort: 'Zu den typischen Betriebskosten zählen Büromiete, Versicherungen (Haftpflicht, Berufsunfähigkeit), Software und Cloud-Dienste, Telefon und Internet, Buchhaltung oder Steuerberater, Fahrtkosten, Marketing und Materialkosten. Hinzu kommt der Unternehmerlohn — also Ihr eigenes Gehalt.',
      },
      {
        frage: 'Wie berechne ich meinen nötigen Stundensatz?',
        antwort: 'Addieren Sie alle monatlichen Kosten (fix + variabel + Unternehmerlohn), multiplizieren Sie mit 12 und teilen Sie durch die fakturierbaren Stunden pro Jahr (ca. 1.400). Das ergibt Ihren Mindeststundensatz netto. Für den Bruttosatz addieren Sie 19 % Umsatzsteuer.',
      },
      {
        frage: 'Was ist der Unternehmerlohn?',
        antwort: 'Der Unternehmerlohn ist das Gehalt, das Sie sich als Selbstständiger selbst zahlen. Er entspricht Ihren privaten Lebenshaltungskosten inklusive Krankenversicherung und Altersvorsorge. Als Faustregel gelten mindestens 2.500–3.500 € pro Monat. In einer GmbH wird das Geschäftsführergehalt als Betriebsausgabe gebucht.',
      },
      {
        frage: 'Was ist der Break-Even-Punkt?',
        antwort: 'Der Break-Even (Gewinnschwelle) ist der Umsatz, ab dem Ihre Einnahmen alle Kosten decken. Jeder Euro darüber ist Gewinn. Liegt Ihr Monatsumsatz dauerhaft unter dem Break-Even, arbeiten Sie mit Verlust und müssen entweder Kosten senken oder Preise erhöhen.',
      },
      {
        frage: 'Wie viele Stunden kann ein Freelancer pro Jahr fakturieren?',
        antwort: 'Realistisch sind ca. 1.400 fakturierbare Stunden pro Jahr. Von 365 Tagen bleiben nach Wochenenden, Feiertagen, Urlaub und Krankheit etwa 220 Arbeitstage. Davon sind circa 6 Stunden täglich tatsächlich auf Kundenprojekte anrechenbar — der Rest geht für Akquise, Buchhaltung und Verwaltung drauf.',
      },
      {
        frage: 'Welche Geschäftsform hat die niedrigsten Betriebskosten?',
        antwort: 'Freelancer und Einzelunternehmer haben in der Regel die niedrigsten laufenden Kosten: keine Bilanzierungspflicht, kein Mindestkapital, geringere Steuerberatungskosten. Eine GmbH verursacht durch Bilanzierungspflicht und höhere Steuerberatungskosten etwa 200–500 € Mehrkosten pro Monat. Dafür bietet sie Haftungsbegrenzung.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was sind betriebliche Betriebskosten?',
        html: `<p>Mit <strong>Betriebskosten</strong> sind hier die laufenden Kosten eines Unternehmens oder Selbstständigen gemeint — also alles, was Monat für Monat anfällt, um den Betrieb am Laufen zu halten: Büro, Versicherungen, Software, Buchhaltung, Material, Marketing und der eigene Lohn. Das ist <strong>nicht zu verwechseln</strong> mit den Wohn-Nebenkosten einer Mietwohnung (Heizung, Wasser, Müll nach Betriebskostenverordnung) — dafür gibt es eigene Rechner in der Kategorie Wohnen.</p><p>Ziel dieses Rechners ist das <strong>Vollkostenbild</strong> eines Betriebs: Was kostet er pro Monat und Jahr wirklich, und welcher Umsatz beziehungsweise Stundensatz ist nötig, um kostendeckend zu arbeiten? Damit geht er über den reinen <strong>Freelancer-Stundensatz-Rechner</strong> hinaus, der nur den Stundensatz im Blick hat — hier steht die komplette Kostenstruktur im Mittelpunkt, aus der sich der Stundensatz erst ergibt. Die Eingaben sind individuell; die hier genannten Spannen dienen nur als Orientierung beim Ausfüllen und ersetzen keine Beratung. Wer mehrere Preismodelle oder Auftragslagen durchspielen will, ändert einfach die Eingaben und sieht sofort, wie sich der nötige Stundensatz verschiebt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Fixkostenarten mit typischen Spannen',
        kopf: ['Fixkosten-Position', 'typ. Bereich €/Monat', 'Hinweis'],
        zeilen: [
          ['Miete / Büro', '0–1.500 €', 'Homeoffice oft 0, Coworking/Studio mehr'],
          ['Versicherungen', '50–400 €', 'Betriebs-/Berufshaftpflicht u. a.'],
          ['Software / Tools', '20–300 €', 'Abos für Buchhaltung, Design, Cloud'],
          ['Telefon / Internet', '30–100 €', 'geschäftlicher Anteil'],
          ['Buchhaltung / Steuerberater', '50–400 €', 'je nach Umfang und Rechtsform'],
          ['Sonstige Fixkosten', '0–300 €', 'Kammerbeiträge, Abos, Leasing'],
        ],
        fussnote: 'Richtwerte für Solo-Selbstständige und kleine Betriebe (Stand 2026); die tatsächlichen Beträge schwanken stark nach Branche, Standort und Rechtsform. Fixkosten fallen unabhängig vom Auftragsvolumen jeden Monat an — sie sind das, was der Betrieb auch ohne einen einzigen Auftrag kostet. Typische Gesamt-Fixkosten eines Freelancers liegen grob zwischen 800 und 1.500 Euro im Monat, bei einer GmbH mit eigenem Büro deutlich darüber. Der Rechner summiert diese sechs Positionen zu den gesamten Fixkosten.',
      },
      {
        typ: 'tabelle',
        titel: 'Variable Kostenarten mit typischen Spannen',
        kopf: ['Variable Position', 'typ. Bereich €/Monat', 'Hinweis'],
        zeilen: [
          ['Material / Wareneinsatz', '0–2.000 €', 'stark branchenabhängig (Handwerk hoch, Beratung null)'],
          ['Fahrtkosten', '0–400 €', 'Sprit, ÖPNV, Bahn zu Kundenterminen'],
          ['Marketing', '0–500 €', 'Website, Anzeigen, Netzwerk-Events'],
        ],
        fussnote: 'Variable Kosten steigen und fallen mit dem Auftragsvolumen und lassen sich schwerer planen als Fixkosten; ein Puffer von 10 bis 20 Prozent ist empfehlenswert. Bei reinen Dienstleistern (Beratung, Text, Design) sind die variablen Kosten oft sehr niedrig, bei Handwerk oder Handel mit hohem Wareneinsatz dagegen der größte Block. Der Rechner addiert Material, Fahrtkosten und Marketing zu den gesamten variablen Kosten. Wer projektbezogen sehr unterschiedliche Materialkosten hat, rechnet am besten mit einem Monatsdurchschnitt.',
      },
      {
        typ: 'text',
        titel: 'Unternehmerlohn — das eigene Gehalt einplanen',
        html: `<p>Der häufigste Fehler in der Kalkulation: den eigenen Lohn vergessen. Der <strong>Unternehmerlohn</strong> ist kein Gewinn, sondern das Gehalt, das Sie sich selbst zahlen — er muss Ihre privaten Lebenshaltungskosten, die Krankenversicherung und die Altersvorsorge decken. In der Vollkostenrechnung gehört er deshalb fest zu den Kosten, genau wie Miete oder Versicherung.</p><p>Wer den Unternehmerlohn weglässt, rechnet sich arm: Der Stundensatz erscheint niedrig, deckt aber nur die Sachkosten und lässt für das eigene Leben nichts übrig. Wichtig ist außerdem, dass der Unternehmerlohn das geplante <strong>Brutto-Eigengehalt</strong> ist — Einkommensteuer und Sozialabgaben gehen davon noch ab. Wer netto 2.000 Euro zum Leben braucht, sollte den Unternehmerlohn entsprechend höher ansetzen. Dieser Rechner behandelt den Unternehmerlohn als eigene Position, sodass sofort sichtbar wird, welchen Anteil er an den Gesamtkosten hat — bei vielen Solo-Selbstständigen ist er der mit Abstand größte Posten. Die saubere Trennung zwischen Unternehmerlohn und Gewinn hilft auch, Preise selbstbewusst zu verhandeln, statt sich über den eigenen Stundensatz kleinzurechnen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Freelancer: vom Kostenbild zum Stundensatz',
        schritte: [
          { label: 'Fixkosten/Monat', formel: '500 + 200 + 100 + 60 + 150 + 100', ergebnis: '1.110 €' },
          { label: 'Variable Kosten/Monat', formel: 'Material 0 + Fahrt 100 + Marketing 200', ergebnis: '300 €' },
          { label: 'Unternehmerlohn/Monat', formel: 'geplantes Eigengehalt', ergebnis: '3.000 €' },
          { label: 'Gesamtkosten/Monat', formel: '1.110 + 300 + 3.000', ergebnis: '4.410 €' },
          { label: 'Nötiger Jahresumsatz (netto)', formel: '4.410 × 12', ergebnis: '52.920 €' },
          { label: 'Nötiger Stundensatz', formel: '52.920 ÷ 1.400 h', ergebnis: '≈ 37,80 €' },
        ],
        fazit: 'Das Beispiel rechnet einen typischen Solo-Freelancer durch: 1.110 Euro Fixkosten, 300 Euro variable Kosten und 3.000 Euro Unternehmerlohn ergeben 4.410 Euro Gesamtkosten pro Monat. Übers Jahr sind das 52.920 Euro, die als Netto-Umsatz hereinkommen müssen — mit 19 Prozent Mehrwertsteuer entspricht das rund 5.248 Euro Brutto-Umsatz pro Monat. Geteilt durch 1.400 fakturierbare Stunden im Jahr ergibt sich ein nötiger Stundensatz von etwa 37,80 Euro netto. Das ist die Untergrenze, um kostendeckend zu arbeiten und den geplanten Lohn zu erreichen — von diesem Lohn gehen Einkommensteuer und Sozialabgaben noch ab. Wer Gewinn erwirtschaften oder Rücklagen bilden will, muss den Stundensatz höher ansetzen. Alle Werte lassen sich im Rechner an die eigene Situation anpassen.',
      },
      {
        typ: 'tabelle',
        titel: 'Nötiger Stundensatz nach Jahreskosten',
        kopf: ['Jahreskosten (netto)', 'Stundensatz netto (÷ 1.400 h)', 'mit 19 % MwSt'],
        zeilen: [
          ['30.000 €', '≈ 21,43 €', '≈ 25,50 €'],
          ['40.000 €', '≈ 28,57 €', '≈ 34,00 €'],
          ['50.000 €', '≈ 35,71 €', '≈ 42,50 €'],
          ['52.920 € (Beispiel)', '≈ 37,80 €', '≈ 44,98 €'],
          ['60.000 €', '≈ 42,86 €', '≈ 51,00 €'],
          ['80.000 €', '≈ 57,14 €', '≈ 68,00 €'],
        ],
        fussnote: 'Nötiger Stundensatz = Jahreskosten ÷ 1.400 fakturierbare Stunden (Annahme des Rechners). Die Netto-Werte sind die Untergrenze zur Kostendeckung; die rechte Spalte zeigt den Betrag inklusive 19 Prozent Mehrwertsteuer, wie er auf der Kundenrechnung steht. Wer weniger als 1.400 Stunden abrechnet, braucht bei gleichen Jahreskosten einen höheren Satz: Bei 1.000 Stunden läge der Netto-Satz für 52.920 Euro Jahreskosten bereits bei rund 52,92 Euro statt 37,80 Euro.',
      },
      {
        typ: 'text',
        titel: 'Fakturierbare Stunden — warum nicht alle Stunden zählen',
        html: `<p>Ein Stundensatz lässt sich nur sinnvoll berechnen, wenn klar ist, wie viele Stunden im Jahr überhaupt <strong>abrechenbar</strong> sind. Ein Angestellter arbeitet rund 1.600 bis 1.700 Stunden im Jahr; bei Selbstständigen ist nur ein Teil davon fakturierbar, also direkt einem zahlenden Kunden zuzuordnen. Akquise, Angebote, Buchhaltung, Weiterbildung, Urlaub und Krankheit lassen sich nicht in Rechnung stellen.</p><p>Dieser Rechner setzt als Annahme <strong>1.400 fakturierbare Stunden pro Jahr</strong> an — das entspricht grob 35 abrechenbaren Stunden in 40 Arbeitswochen. Das ist ein realistischer, aber bewusst gewählter Richtwert, kein gesetzlicher Standard: Je nach Branche, Auslastung und Organisation kann der Wert deutlich darunter oder darüber liegen. Wer nur 1.000 Stunden abrechnet, muss denselben Jahresumsatz auf weniger Stunden verteilen und braucht entsprechend einen höheren Stundensatz. Es lohnt sich, die eigene fakturierbare Quote ehrlich zu schätzen — sie ist der größte Hebel beim Stundensatz und wird von Gründern fast immer zu hoch angesetzt. Auch unbezahlte Gewährleistung, Reisezeiten und Leerlauf zwischen Projekten zählen zu den nicht fakturierbaren Stunden und gehören in die Schätzung.</p>`,
      },
      {
        typ: 'text',
        titel: 'Vom Kostenbild zum nötigen Umsatz',
        html: `<p>Aus den Gesamtkosten ergibt sich direkt der <strong>nötige Umsatz</strong>: Was der Betrieb pro Monat kostet, muss mindestens als Netto-Umsatz hereinkommen, damit er sich trägt. Im Beispiel sind das 4.410 Euro netto im Monat. Dieser Wert ist der <strong>Break-even</strong> — die Schwelle, ab der die Arbeit kostendeckend ist; alles darüber ist Gewinn oder Rücklage.</p><p>Wichtig ist die Unterscheidung zwischen <strong>netto und brutto</strong>: Der nötige Umsatz wird zunächst netto berechnet, also ohne Mehrwertsteuer. Auf Rechnungen an Kunden kommt die Umsatzsteuer obendrauf — bei 19 Prozent entspricht der monatliche Netto-Bedarf von 4.410 Euro einem Brutto-Umsatz von rund 5.248 Euro. Die Mehrwertsteuer ist allerdings ein durchlaufender Posten, den das Unternehmen ans Finanzamt weiterreicht; sie erhöht den eigenen Verdienst nicht. Für die Preisgestaltung zählt deshalb der Netto-Umsatz, für die Rechnung an den Kunden der Brutto-Betrag. Kleinunternehmer ohne Umsatzsteuer-Ausweis rechnen direkt mit den Netto-Werten.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Geschäftsform und Kostenstruktur',
        kopf: ['Geschäftsform', 'Besonderheit der Kostenstruktur', 'Hinweis'],
        zeilen: [
          ['Freelancer / Einzelunternehmen', 'Unternehmerlohn = Privatentnahme, keine Gehaltsabrechnung', 'Einkommensteuer; ggf. Kleinunternehmerregelung'],
          ['UG (haftungsbeschränkt)', 'Geschäftsführergehalt + Rücklagenpflicht (25 % des Gewinns)', 'Körperschaftsteuer; Stammkapital ab 1 €'],
          ['GmbH', 'Geschäftsführergehalt, höhere Buchhaltungs-/Beratungskosten', 'Körperschaftsteuer; Stammkapital 25.000 €'],
        ],
        fussnote: 'Die Kostenlogik dieses Rechners ist für alle drei Formen identisch — er addiert Fix- und variable Kosten plus Unternehmerlohn und leitet daraus den nötigen Umsatz und Stundensatz ab. Die Rechtsform ändert vor allem die steuerliche Behandlung und einzelne Kostenarten (etwa Buchhaltung, Notar, Geschäftsführergehalt), nicht die Grundrechnung. Welche Form steuerlich und haftungsrechtlich passt, klärt eine Steuer- oder Rechtsberatung — das ist nicht Aufgabe dieses Rechners.',
      },
      {
        typ: 'statistik',
        titel: 'Kennzahlen für die Kalkulation',
        werte: [
          { label: 'Fakturierbare Stunden/Jahr (Annahme)', wert: '1.400 h', hinweis: '≈ 35 h × 40 Wochen, Richtwert' },
          { label: 'Typische Fixkosten Freelancer', wert: '≈ 800–1.500 €/Monat', hinweis: 'ohne Unternehmerlohn' },
          { label: 'Unternehmerlohn (Großstadt)', wert: '≈ 2.500–3.500 €/Monat', hinweis: 'Brutto-Eigengehalt, Richtwert' },
          { label: 'MwSt-Aufschlag auf Netto-Umsatz', wert: '19 %', hinweis: 'Regelsteuersatz; ermäßigt 7 % möglich' },
          { label: 'Faustregel Stundensatz', wert: 'Jahreskosten ÷ 1.400', hinweis: 'netto, vor Einkommensteuer' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Vollständige Kostenerfassung — nichts vergessen',
        punkte: [
          'Alle Fixkosten erfassen: Miete, Versicherungen, Software, Telefon, Buchhaltung, Sonstiges.',
          'Variable Kosten einplanen: Material, Fahrtkosten, Marketing — mit Puffer.',
          'Den Unternehmerlohn als feste Position ansetzen, nicht als Restgröße.',
          'Den Unternehmerlohn brutto genug wählen — Steuer und Sozialabgaben gehen davon ab.',
          'Die fakturierbaren Stunden realistisch schätzen, nicht die gesamte Arbeitszeit.',
          'An die Mehrwertsteuer denken: Netto-Umsatz × 1,19 ergibt den Brutto-Umsatz.',
          'Rücklagen für Steuern, Auftragsausfälle und Investitionen zusätzlich einkalkulieren.',
          'Den Stundensatz regelmäßig an gestiegene Kosten anpassen.',
          'Bei Fragen zur Rechtsform und Steuer eine fachliche Beratung hinzuziehen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Unternehmerlohn nicht vergessen, Stunden realistisch ansetzen',
        text: 'Die zwei häufigsten Kalkulationsfehler bei Selbstständigen: den Unternehmerlohn vergessen und die fakturierbaren Stunden zu hoch ansetzen. Wer ohne Eigengehalt rechnet, ermittelt einen Stundensatz, der nur die Sachkosten deckt — vom eigenen Leben bleibt nichts. Und wer mit 1.800 statt realistischer 1.400 oder weniger abrechenbaren Stunden plant, teilt die Jahreskosten auf zu viele Stunden und kommt auf einen zu niedrigen Satz, der in der Praxis nicht trägt. Beide Fehler führen dazu, dass man viel arbeitet und trotzdem nicht über die Runden kommt. Setzen Sie den Unternehmerlohn großzügig und die fakturierbare Quote eher vorsichtig an — lieber einen etwas höheren Stundensatz kalkulieren als sich dauerhaft unter Wert verkaufen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Werte sind Richtwerte — eigene Zahlen einsetzen',
        text: 'Alle Spannen und Annahmen auf dieser Seite sind Richtwerte zur Orientierung (Stand 2026), keine verbindlichen Vorgaben. Die fakturierbaren Stunden (hier 1.400 im Jahr), die Kostenspannen und der Mehrwertsteuersatz lassen sich nicht für jeden Betrieb pauschalisieren — maßgeblich sind immer Ihre eigenen Zahlen, die Sie im Rechner eintragen. Der Rechner liefert ein Vollkostenbild zur Orientierung und ersetzt keine Steuer-, Rechts- oder Unternehmensberatung. Gerade bei der Wahl der Rechtsform, der Mehrwertsteuer-Behandlung und der Altersvorsorge lohnt sich fachliche Beratung. Nutzen Sie das Ergebnis als belastbare Ausgangsbasis für die eigene Planung, nicht als endgültige Zusage.',
      },
    ],
    quellen: [
      { titel: 'Vollkostenkalkulation für Selbstständige (Methodik)', hinweis: 'Gesamtkosten = Fixkosten + variable Kosten + Unternehmerlohn; nötiger Stundensatz = Jahreskosten ÷ 1.400 fakturierbare Stunden; Brutto-Umsatz = Netto-Umsatz × 1,19 (19 % MwSt).' },
      { titel: 'IHK / KfW — Gründungs- und Kalkulationsleitfäden', url: 'https://www.ihk.de', hinweis: 'Hintergrund zur Kostenplanung und Stundensatz-Kalkulation für Gründerinnen und Gründer.' },
    ],
  },
  {
    slug: 'mwst-rueckerstattung-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'MwSt-Rückerstattungs-Rechner',
    // W187: vorher „für Nicht-EU-Touristen“ — maßgeblich ist der Wohnort im Drittlandsgebiet (§ 6 Abs. 3a Nr. 1 UStG)
    beschreibung: 'Tax-Free-Shopping berechnen: MwSt-Erstattung für Reisende mit Wohnsitz außerhalb der EU beim Einkauf in Deutschland.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'MwSt-Rückerstattung — Tax Free Shopping',
    metaDescription: 'MwSt-Rückerstattung berechnen: Erstattungsbetrag, Dienstleister-Gebühren und effektive Ersparnis beim Tax-Free-Shopping in Deutschland. Kostenlos.',
    keywords: ['mwst rückerstattung rechner', 'tax free shopping deutschland', 'mehrwertsteuer erstattung touristen', 'tax refund germany', 'global blue rechner', 'umsatzsteuer rückerstattung', 'tax free rechner'],
    icon: '🧾',
    // W185: vorher „abzgl. Global-Blue-Gebühr (4,70 €) = 75,13 € Erstattung (15,0 % Ersparnis)“ aus dem Modell
    // 3,50 € + 1,5 %. Lib jetzt Richtwert 25 % der MwSt (SRF Kassensturz 03/2025): 500 €/19 %/GB oder Planet →
    // 19,96 € Abzug, 59,87 € (11,97 %); /ohne 79,83 €; 100 € → 11,97 €; 200 € → 23,95 €; 1.000 € → 119,75 €;
    // 2.000 € → 239,50 €.
    beispiel: 'Beispiel: 500 € Einkauf, 19 % MwSt → 79,83 € MwSt-Anteil, abzgl. Global-Blue-Gebühr (Richtwert rund 25 % = 19,96 €) = 59,87 € Erstattung (12,0 % Ersparnis)',
    // W19-Goldstandard: mwst-rueckerstattung-rechner auf volle Tiefe (~1.560 W, 15 Bausteine).
    // Thema = Tax-Free-Shopping (MwSt-Erstattung für Nicht-EU-Touristen), NICHT Unternehmens-USt.
    // Leitformat „Prozess-Checkliste" — 3 checkliste-Bausteine dominant (Berechtigung · Ablauf am
    // Flughafen · Ausschlüsse), grenzt sich von mwst-rechner (tabelle) und steuererstattung
    // (beispielrechnung) ab. ALLE Erstattungswerte aus lib/berechnungen/mwst-rueckerstattung.ts
    // reproduziert (Lib-Resolver-Check 25.06.2026, Gebührenmodell überholt durch W185, siehe oben): 500 €/19 %/GB → 75,13 € (15,0 %); /Planet
    // 74,24 €; /ohne 79,83 € (15,97 %); 1.000 € → 153,77 €; 200 € → 27,95 €; 2.000 € → 311,04 €.
    // YMYL (§ 6 Abs. 3a UStG / Zoll, Stand 2026): Rechnungsbetrag über 50 € (seit 2020), Wohnort im
    // Drittlandsgebiet, Zollstempel Pflicht, Ausfuhr bis Ende des 3. Folgemonats (W187: vorher „pro Händler
    // und Tag“, „binnen 3 Monaten“). erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ist Tax-Free-Shopping?',
        html: `<p><strong>Tax-Free-Shopping</strong> bedeutet: Wer seinen ständigen Wohnsitz außerhalb der EU hat, kann sich beim Einkauf in Deutschland die enthaltene <strong>Mehrwertsteuer</strong> erstatten lassen. Rechtlich handelt es sich um eine steuerfreie <strong>Ausfuhrlieferung</strong> (§ 6 Abs. 3a UStG): Die Ware wird ins Nicht-EU-Ausland gebracht und dort verbraucht, also fällt die deutsche Umsatzsteuer letztlich nicht an.</p><p>Bei 19 % Regelsteuersatz steckt im Bruttopreis ein MwSt-Anteil von rund <strong>15,97 %</strong> — so viel ist maximal erstattungsfähig. Den Einkauf bezahlen Sie zunächst voll inklusive Steuer; die Erstattung erhalten Sie erst nach der Ausreise, sobald der Zoll die Ausfuhr bestätigt hat.</p><p>Wickeln Sie die Erstattung über einen Dienstleister wie Global Blue oder Planet ab, ziehen diese ein Bearbeitungsentgelt ab — laut Verbraucherberichten rund ein Viertel der Mehrwertsteuer. Deshalb liegt die effektive Erstattung meist um 12 % statt der vollen 15,97 %. Dieser Rechner zeigt für Ihren Kaufbetrag, Steuersatz und Anbieter den konkreten Erstattungsbetrag.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Wer ist berechtigt? Voraussetzungen',
        punkte: [
          'Ständiger Wohnsitz außerhalb der EU — die Staatsangehörigkeit ist egal, entscheidend ist der Wohnsitz',
          'Kein Aufenthaltstitel für die EU von mehr als 3 Monaten',
          // W187: vorher „EU-Bürger sind ausgeschlossen — auch mit zusätzlichem Nicht-EU-Pass (Doppelpass)“
          'Auch EU-Bürger sind berechtigt, wenn sie dauerhaft im Drittland wohnen (Wohnsitznachweis); wer in der EU wohnt, ist mit keinem Pass berechtigt',
          'Nordirland zählt umsatzsteuerlich zur EU und ist damit ausgeschlossen',
          'Die Ware verlässt die EU im persönlichen Reisegepäck, unbenutzt und im Originalzustand',
          // W187: vorher „pro Händler und Tag — kleinere Einkäufe beim selben Händler addierbar“
          'Rechnungsbetrag über 50 € brutto (mindestens 50,01 € je Rechnung) — mehrere kleine Belege lassen sich nicht zusammenrechnen',
          'Ausfuhr bis zum Ende des dritten Kalendermonats nach dem Kaufmonat (Kauf im März → Ausfuhr bis 30.06.)',
        ],
      },
      {
        typ: 'text',
        titel: 'Rechenweg: vom Brutto zum MwSt-Anteil',
        html: `<p>Der MwSt-Anteil lässt sich aus jedem Bruttopreis <strong>herausrechnen</strong>. Bei 19 % teilen Sie den Bruttobetrag durch 1,19 und erhalten den Nettopreis; die Differenz ist die enthaltene Mehrwertsteuer. Beispiel: 500 € ÷ 1,19 = 420,17 € netto, also <strong>79,83 € MwSt</strong>. Bei 7 % teilen Sie entsprechend durch 1,07.</p><p>Wichtig ist die Denkrichtung: Die Mehrwertsteuer sind <strong>nicht</strong> 19 % vom Brutto, sondern 19 % vom Netto — bezogen auf den Bruttopreis ergeben sich nur rund 15,97 %. Wie sich Brutto, Netto und Steueranteil allgemein aufschlüsseln, zeigt der <a href="/finanzen/mwst-rechner">Mehrwertsteuer-Rechner</a>; die Brutto-Netto-Logik beim Gehalt rechnet der <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a>.</p><p>Vom MwSt-Anteil geht bei Nutzung eines Dienstleisters noch das Bearbeitungsentgelt ab — eine Fixgebühr plus ein Prozentsatz des MwSt-Anteils. Genau deshalb ist die ausgezahlte Erstattung kleiner als der reine Steueranteil.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 500 € Einkauf, 19 %, Global Blue',
        // W185: vorher Fixgebühr 3,50 € + 1,5 % = 4,70 € → 75,13 € (15,0 %); jetzt Richtwert 25 % der MwSt.
        schritte: [
          { label: 'MwSt-Anteil herausrechnen', formel: '500 € − (500 € ÷ 1,19)', ergebnis: '79,83 €' },
          { label: 'Servicegebühr Global Blue (Richtwert)', formel: '79,83 € × 25 %', ergebnis: '19,96 €' },
          { label: 'Netto-Erstattung', formel: '79,83 € − 19,96 €', ergebnis: '59,87 €' },
        ],
        fazit: 'Von 500 € Einkauf bei 19 % MwSt erhalten Sie über Global Blue nach dem Richtwert rund 59,87 € zurück — eine effektive Ersparnis von 12,0 %. Ohne Dienstleister (direkt beim Händler) wären es die vollen 79,83 € (16,0 %); für Planet gilt derselbe Richtwert. Die genaue Gebühr steht in der Erstattungstabelle auf dem Tax-Free-Formular.',
      },
      {
        typ: 'tabelle',
        titel: 'Erstattung nach Erstattungsweg (500 €, 19 %)',
        kopf: ['Erstattungsweg', 'Gebühr', 'Erstattung', 'Effektiv'],
        zeilen: [
          // W185: vorher Global Blue 4,70 € / 75,13 € / 15,0 % und Planet 5,60 € / 74,24 € / 14,8 % (Fix- plus Prozentgebühr).
          ['Direkt beim Händler', '0,00 €', '79,83 €', '16,0 %'],
          ['Global Blue (Richtwert)', '19,96 €', '59,87 €', '12,0 %'],
          ['Planet (Richtwert)', '19,96 €', '59,87 €', '12,0 %'],
        ],
        fussnote: 'Beispiel: 500 € Einkauf, 19 % MwSt. Die Gebühr der Dienstleister ist ein Richtwert von rund 25 % der MwSt: Laut SRF Kassensturz (März 2025) behielten Global Blue und Planet bei Einkäufen in Deutschland jeweils rund ein Viertel der Mehrwertsteuer ein. Die Anbieter staffeln die Gebühr nach Kaufbetrag; verbindlich ist die Erstattungstabelle auf dem Tax-Free-Formular.',
      },
      {
        typ: 'vergleich',
        titel: 'Global Blue vs. Planet',
        spalteA: 'Global Blue',
        spalteB: 'Planet',
        zeilen: [
          // W185: vorher Fixgebühr ~3,50 / ~4,00 €, Prozentgebühr ~1,5 / ~2,0 %, Erstattung 75,13 / 74,24 €.
          { kriterium: 'Servicegebühr', a: 'Richtwert ~25 % des MwSt-Anteils, nach Betrag gestaffelt', b: 'Richtwert ~25 % des MwSt-Anteils, nach Betrag gestaffelt' },
          { kriterium: 'Erstattung bei 500 €', a: 'rund 60 € (Richtwert)', b: 'rund 60 € (Richtwert)' },
          { kriterium: 'Verbreitung', a: 'Marktführer, Schalter an allen großen Flughäfen', b: 'zweitgrößter Anbieter, viele Flughäfen' },
          { kriterium: 'Auszahlung', a: 'bar, Kreditkarte, Alipay/WeChat', b: 'bar, Kreditkarte' },
        ],
      },
      {
        typ: 'text',
        titel: 'Auszahlung: bar, Kreditkarte oder App',
        html: `<p>Wie Sie die Erstattung erhalten, beeinflusst, wie viel am Ende ankommt. Bei der <strong>Barauszahlung</strong> am Flughafen bekommen Sie das Geld sofort — oft aber zu einem ungünstigen Wechselkurs, wenn in Fremdwährung ausgezahlt wird, und teils mit einer zusätzlichen Bargebühr. Die <strong>Gutschrift auf die Kreditkarte</strong> ist meist günstiger, dauert aber einige Wochen, weil das abgestempelte Formular erst beim Anbieter eingehen muss.</p><p>Daneben bieten Global Blue und Planet zunehmend <strong>digitale Auszahlungen</strong> an — etwa über Alipay oder WeChat Pay für Reisende aus Asien. Diese sind schnell und transparent, aber nicht an jedem Schalter verfügbar.</p><p>Eine Faustregel: Wer auf das Bargeld nicht angewiesen ist, fährt mit der Kreditkartengutschrift oder der App-Auszahlung in der Regel besser, weil der Wechselkurs-Aufschlag der Bar-Schalter entfällt. Prüfen Sie vor der Wahl, welche Optionen Ihr Anbieter am jeweiligen Flughafen anbietet.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Ohne Zollstempel keine Erstattung',
        text: 'Der wichtigste Schritt ist der Zollstempel bei der Ausreise. Suchen Sie am letzten EU-Ausreisepunkt (in der Regel Ihr Abflughafen) VOR dem Check-in die Zollstelle auf und lassen Sie das Tax-Free-Formular abstempeln — die Ware muss dabei unbenutzt und im Originalzustand vorzeigbar sein. Ohne diesen Stempel zahlt kein Dienstleister und kein Händler die Mehrwertsteuer zurück. Reisen Sie über ein anderes EU-Land aus, erfolgt die Abstempelung dort, nicht in Deutschland.',
      },
      {
        typ: 'checkliste',
        titel: 'Ablauf am Flughafen — Schritt für Schritt',
        punkte: [
          'Beim Kauf nach dem Tax-Free-Formular fragen (Global Blue, Planet oder händlereigen) und mit Passdaten ausfüllen',
          'Tax-Free-Einkäufe ins Handgepäck packen — der Zoll kann die Ware sehen wollen',
          'Am Flughafen VOR dem Check-in zum Zoll: Ware, Kassenbon, Formular und Pass vorzeigen',
          'Zoll stempelt das Formular ab (Ausfuhrbestätigung) — ohne Stempel keine Erstattung',
          'Mit dem gestempelten Formular zum Refund-Schalter: Barauszahlung oder Gutschrift auf die Kreditkarte',
          'Genug Zeit einplanen — in der Hauptsaison sind die Schlangen am Zoll lang (30–60 Minuten Puffer)',
        ],
      },
      {
        typ: 'text',
        titel: 'Mindestbetrag 50,01 € und Ausfuhrfrist',
        // W187: vorher „pro Händler und Tag mindestens 50,01 € … Mehrere Einkäufe beim selben Händler am selben Tag dürfen Sie addieren“ und „grob also innerhalb von drei Monaten“
        html: `<p>Zwei formale Hürden entscheiden über den Anspruch. Erstens der <strong>Mindestbetrag</strong>: Seit 2020 muss der Gesamtwert der Lieferung einschließlich Umsatzsteuer <strong>50 € übersteigen</strong>, also mindestens <strong>50,01 € brutto</strong> betragen (§ 6 Abs. 3a Nr. 3 UStG). Maßgeblich ist der Rechnungsbetrag: Mehrere kleine Belege lassen sich nicht zusammenrechnen, auch nicht beim selben Händler am selben Tag — mehrere Artikel auf einer gemeinsamen Rechnung zählen dagegen zusammen. Diese Wertgrenze gilt 2026 unverändert und entfällt erst, wenn das digitale Ausfuhrverfahren in den Echtbetrieb geht — das ist noch nicht der Fall.</p><p>Zweitens die <strong>Frist</strong>: Die Ware muss vor Ablauf des dritten Kalendermonats ausgeführt werden, der auf den Monat des Kaufs folgt (§ 6 Abs. 3a Nr. 2 UStG). Ein Einkauf am 15. März muss also spätestens am 30. Juni die EU verlassen — je nach Kaufdatum sind das gut drei bis knapp vier Monate. Maßgeblich ist das Datum des Zollstempels bei der Ausreise.</p><p>Beide Bedingungen müssen erfüllt sein. Fehlt der Stempel oder wird die Frist überschritten, entfällt die Erstattung vollständig — unabhängig von der Höhe des Einkaufs.</p>`,
      },
      {
        typ: 'text',
        titel: 'Ausreise über mehrere EU-Länder',
        html: `<p>Tax-Free-Shopping ist ein <strong>EU-weites</strong> Verfahren mit nationalen Stempeln. Entscheidend ist: Der Zollstempel wird immer am <strong>letzten EU-Ausreisepunkt</strong> gesetzt, nicht im Kaufland. Wer in Deutschland einkauft, aber über Amsterdam, Paris oder Wien aus der EU ausreist, lässt das Formular dort abstempeln — der niederländische, französische oder österreichische Zoll bestätigt die Ausfuhr auch für die deutsche Ware.</p><p>Das gilt ebenso bei Zugreisen oder Fahrten mit dem Auto über eine EU-Außengrenze: Maßgeblich ist die Grenzzollstelle beim Verlassen der EU. Innerhalb der EU — etwa von Deutschland nach Frankreich — gibt es keinen Stempel, weil keine Ausfuhr aus dem EU-Gebiet stattfindet.</p><p>Für die Erstattung selbst können Sie anschließend einen beliebigen Schalter Ihres Anbieters nutzen oder das gestempelte Formular per Post einsenden — die Auszahlung ist nicht an das Land des Stempels gebunden.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Nicht erstattungsfähig',
        punkte: [
          'Dienstleistungen: Hotelübernachtung, Restaurant, Bahn-, Bus- und Flugtickets',
          'Lebensmittel und Getränke (in Deutschland verbraucht)',
          'Kraftstoff, Fahrzeug-Ersatzteile und sonstige Fahrzeug-Ausrüstung',
          'Bereits gebrauchte oder in der EU verbrauchte Waren',
          'Online-Bestellungen, die ins Nicht-EU-Ausland versendet werden (laufen als steuerfreie Ausfuhrlieferung)',
          'Waren ohne Zollstempel bei der Ausreise — die Ausfuhrbestätigung ist zwingend',
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Erstattung nach Kaufbetrag (19 %, Global Blue)',
        kopf: ['Kaufbetrag (brutto)', 'MwSt-Anteil', 'Erstattung', 'Effektiv'],
        zeilen: [
          // W185: vorher 12,23 / 27,95 / 75,13 / 153,77 / 311,04 € (Modell 3,50 € + 1,5 %); jetzt Richtwert 25 % der MwSt.
          ['100 €', '15,97 €', '11,97 €', '12,0 %'],
          ['200 €', '31,93 €', '23,95 €', '12,0 %'],
          ['500 €', '79,83 €', '59,87 €', '12,0 %'],
          ['1.000 €', '159,66 €', '119,75 €', '12,0 %'],
          ['2.000 €', '319,33 €', '239,50 €', '12,0 %'],
        ],
        fussnote: '19 % MwSt, Erstattung über Global Blue mit dem Richtwert von rund 25 % Abzug. Der Rechner setzt den Abzug proportional an, deshalb bleibt die effektive Erstattung bei 12,0 %. In den echten, nach Kaufbetrag gestaffelten Erstattungstabellen der Anbieter fällt der Abzug bei kleinen Beträgen anteilig oft höher aus.',
      },
      {
        typ: 'text',
        titel: '19 % vs. 7 % Mehrwertsteuersatz',
        html: `<p>In Deutschland gelten zwei Mehrwertsteuersätze, und der Unterschied wirkt sich direkt auf die Erstattung aus. Der <strong>Regelsatz von 19 %</strong> betrifft die typischen Tax-Free-Waren: Elektronik, Kleidung, Schmuck, Uhren, Kosmetik und Designermode. Hier ist die absolute Erstattung am höchsten.</p><p>Der <strong>ermäßigte Satz von 7 %</strong> gilt unter anderem für Bücher und bestimmte Lebensmittel — letztere sind von der Erstattung aber ohnehin ausgeschlossen. Bei 7 % steckt nur ein MwSt-Anteil von rund 6,54 % im Bruttopreis: Aus 500 € werden so vor Gebühren nur 32,71 € statt 79,83 €.</p><p>Für die Erstattung lohnen sich also vor allem hochpreisige Waren zum Regelsatz. Welcher Satz für ein Produkt gilt und wie viel Steuer im Preis steckt, prüfen Sie schnell mit dem <a href="/finanzen/mwst-rechner">Mehrwertsteuer-Rechner</a>.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte Tax-Free-Shopping 2026',
        werte: [
          { label: 'Max. Erstattung bei 19 %', wert: '15,97 %', hinweis: 'im Bruttopreis enthaltener MwSt-Anteil' },
          // W187: vorher „pro Händler und Tag“ / „3 Monate“
          { label: 'Mindestbetrag', wert: '50,01 €', hinweis: 'je Rechnung (brutto, über 50 €), seit 2020' },
          { label: 'Ausfuhrfrist', wert: 'Ende 3. Folgemonat', hinweis: 'Kauf im März → Ausfuhr bis 30.06.' },
          { label: 'Regelsteuersatz', wert: '19 %', hinweis: 'ermäßigt 7 % (z. B. Bücher)' },
          { label: 'Zollstempel', wert: 'Pflicht', hinweis: 'ohne Ausfuhrbestätigung keine Erstattung' },
        ],
      },
      {
        typ: 'text',
        titel: 'Tipps für die maximale Erstattung',
        // W187: vorher „Bündeln Sie Einkäufe bei wenigen Händlern“ (Wertgrenze gilt je Rechnung)
        html: `<p>Mit ein paar Kniffen holen Sie das Maximum heraus. <strong>Bündeln Sie Einkäufe</strong> auf einer Rechnung, um den Mindestbetrag von 50,01 € sicher zu überschreiten — viele kleine Belege unter der Grenze bringen nichts, auch nicht beim selben Händler. <strong>Setzen Sie auf hochpreisige Waren</strong> zum Regelsatz: Bei Elektronik oder Designermode bringt die prozentuale Erstattung absolut am meisten.</p><p>Wo möglich, lohnt die <strong>direkte Händlererstattung</strong>: Erstattet das Geschäft selbst, sparen Sie die Dienstleistergebühr und erhalten die vollen 15,97 %. Große Beträge zahlen sich absolut aus, und in den gestaffelten Erstattungstabellen ist der Abzug bei kleinen Belegen anteilig oft noch höher — nach dem Richtwert bleiben bei 2.000 € Einkauf über Global Blue rund 240 €, bei 100 € rund 12 €.</p><p>Und planen Sie Zeit ein: Der Zoll- und Erstattungsprozess am Flughafen kostet in der Hauptsaison schnell eine halbe bis ganze Stunde extra.</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Fehler — und wie Sie sie vermeiden',
        html: `<p>Die meisten verlorenen Erstattungen haben simple Ursachen. Der häufigste Fehler: die <strong>Ware ins aufgegebene Gepäck</strong> packen. Will der Zoll sie sehen, ist sie dann unerreichbar — gehen Sie deshalb mit den Einkäufen im Handgepäck zum Zoll, bevor Sie einchecken.</p><p>Ebenso teuer: das <strong>Tax-Free-Formular vergessen</strong> oder unvollständig ausfüllen. Ohne korrekt ausgefülltes Formular mit Passdaten und ohne den Original-Kassenbon gibt es keinen Stempel. Auch wer <strong>zu spät am Flughafen</strong> ist und die Zollschlange nicht mehr schafft, verliert den Anspruch — planen Sie den Zollgang bewusst vor dem Check-in ein.</p><p>Und schließlich der Klassiker: der <strong>Wohnsitz</strong>. Entscheidend ist nicht die Staatsangehörigkeit, sondern der ständige Wohnsitz außerhalb der EU. Wer in der EU wohnt, ist auch mit einem ausländischen Pass nicht berechtigt.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Vereinfachte Schätzung — keine Steuerberatung',
        text: 'Diese Berechnung ist eine vereinfachte Schätzung. Die tatsächlichen Gebühren hängen vom Dienstleister, vom Vertrag des Händlers und von der gewählten Auszahlungsart ab (Bargeld, Kreditkarte oder App); Barauszahlungen am Flughafen sind oft teurer. Verbindlich sind allein die Angaben des Zolls und Ihres Erstattungsanbieters. Dies ist keine Steuerberatung.',
      },
    ],
    faq: [
      {
        frage: 'Wie viel MwSt bekomme ich beim Tax-Free-Shopping zurück?',
        antwort: 'Bei 19 % MwSt können Sie maximal 15,97 % des Kaufpreises zurückerhalten (die im Bruttobetrag enthaltene MwSt). Bei Nutzung eines Dienstleisters wie Global Blue oder Planet werden davon Gebühren abgezogen — laut Verbraucherberichten rund ein Viertel der MwSt —, sodass die effektive Erstattung meist um 12 % liegt. Bei 7 % MwSt sind es maximal 6,54 %.',
      },
      {
        frage: 'Was ist der Mindestbetrag für Tax-Free-Shopping?',
        // W187: vorher „pro Händler und pro Tag … Mehrere Einkäufe beim selben Händler am selben Tag können addiert werden“
        antwort: 'Der Rechnungsbetrag muss einschließlich Mehrwertsteuer über 50 € liegen, also mindestens 50,01 € (§ 6 Abs. 3a Nr. 3 UStG). Maßgeblich ist die einzelne Rechnung: Mehrere kleine Belege lassen sich nicht zusammenrechnen, auch nicht beim selben Händler. Kaufen Sie mehrere Artikel, lassen Sie sie auf eine Rechnung schreiben.',
      },
      {
        frage: 'Wer hat Anspruch auf MwSt-Rückerstattung?',
        // W187: vorher „EU-Bürger sind nicht berechtigt, auch nicht mit einem zusätzlichen Nicht-EU-Pass“ — widersprach dem Wohnsitzprinzip
        antwort: 'Alle Personen mit Wohnort außerhalb der EU (Drittlandsgebiet, § 6 Abs. 3a Nr. 1 UStG) — etwa in der Schweiz, in Großbritannien oder den USA. Entscheidend ist der Wohnort, nicht die Staatsangehörigkeit: Auch EU-Bürger, die dauerhaft im Drittland leben, sind berechtigt (Wohnsitznachweis nötig); wer in der EU wohnt, ist dagegen auch mit einem Nicht-EU-Pass nicht berechtigt.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Global Blue und Planet?',
        antwort: 'Beides sind Dienstleister, die die MwSt-Erstattung am Flughafen abwickeln. Global Blue ist der Marktführer mit den meisten Schaltern, Planet (ehem. Premier Tax Free) der zweitgrößte Anbieter. Beide behalten eine nach Kaufbetrag gestaffelte Servicegebühr ein — laut Verbraucherberichten rund ein Viertel der MwSt; der Rechner setzt für beide diesen Richtwert an. Welchen Dienstleister Sie nutzen, hängt davon ab, mit wem der Händler zusammenarbeitet.',
      },
      {
        frage: 'Muss ich die Ware am Flughafen vorzeigen?',
        antwort: 'Ja. Der Zoll kann verlangen, die Ware im unbenutzten Originalzustand zu sehen. Packen Sie Tax-Free-Einkäufe deshalb ins Handgepäck oder gehen Sie vor dem Einchecken zum Zoll. Bei Einkäufen über 10.000 € ist die Vorlage beim Zoll verpflichtend.',
      },
      {
        frage: 'Kann ich die MwSt auch bei Online-Einkäufen zurückbekommen?',
        antwort: 'Nein. Tax-Free-Shopping gilt nur für Einkäufe im stationären Handel in Deutschland. Online-Bestellungen, die ins Nicht-EU-Ausland geliefert werden, werden in der Regel direkt ohne MwSt berechnet (Ausfuhrlieferung). Falls doch MwSt berechnet wurde, müssen Sie sich direkt an den Händler wenden.',
      },
    ],
    quellen: [
      { titel: '§ 6 UStG: Ausfuhrlieferungen (Abs. 3a Wertgrenze 50 €)', url: 'https://www.gesetze-im-internet.de/ustg_1980/__6.html', hinweis: 'Abs. 3a: Wohnort im Drittlandsgebiet, Ausfuhr vor Ablauf des dritten Kalendermonats nach dem Liefermonat, Gesamtwert der Lieferung über 50 €.' },
      // W185: Beleg für den Gebühren-Richtwert ergänzt (vorher ohne Quelle, 3,50 € + 1,5 % bzw. 4,00 € + 2 %).
      { titel: 'SRF Kassensturz: Mehrwertsteuer-Rückerstattung mit happigen Gebühren (19.03.2025)', url: 'https://www.srf.ch/sendungen/kassensturz-espresso/kassensturz/mehrwertsteuer-rueckerstattung-mit-happigen-gebuehren-die-kundschaft-aergert-s', hinweis: 'Einkäufe in Deutschland: Global Blue behielt rund 25 % (399 € MwSt → 297 €), Planet rund 25 % (790 € → 596 €). Grundlage des Richtwerts 25 % der MwSt.' },
      { titel: 'Zoll: Tax-free einkaufen — Verfahren & Voraussetzungen', url: 'https://www.zoll.de/DE/Privatpersonen/Reisen/Reisen-nach-Deutschland-aus-einem-nicht-eu-Staat/Zoll-und-Steuern/Tax-free-einkaufen/tax-free-einkaufen_node.html', hinweis: 'Mindestbetrag 50,01 € je Rechnung, Wohnsitz außerhalb der EU, Zollstempel, Ausfuhr bis Ende des dritten Folgemonats (Stand 2026).' },
    ],
  },
  {
    slug: 'steuerprogression-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Steuerprogression-Rechner',
    beschreibung: 'Steuerprogression visualisieren: Durchschnitts- und Grenzsteuersatz für jedes Einkommen berechnen.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Steuerprogression — Grenz- & Durchschnitt',
    metaDescription: 'Steuerprogression 2026 berechnen: Grenzsteuersatz und Durchschnittssteuersatz für jedes Einkommen — mit Diagramm und KI-Erklärung.',
    keywords: ['steuerprogression', 'grenzsteuersatz rechner', 'durchschnittssteuersatz', 'einkommensteuer tarif', 'steuerprogression rechner', 'steuersatz berechnen', 'progressiver steuertarif', 'einkommensteuer kurve', 'steuertarif 2026'],
    icon: '📊',
    beispiel: 'Zu versteuerndes Einkommen 50.000 €, Einzelveranlagung 2026: ESt 10.548 €, Durchschnittssteuersatz ca. 21,1 %, Grenzsteuersatz ca. 35,1 %.',
    faq: [
      {
        frage: 'Was ist der Unterschied zwischen Grenzsteuersatz und Durchschnittssteuersatz?',
        antwort: 'Der Durchschnittssteuersatz ist die gesamte Steuer geteilt durch das Einkommen — er zeigt Ihre durchschnittliche Belastung. Der Grenzsteuersatz ist der Steuersatz auf den nächsten verdienten Euro — er zeigt, wie viel Steuer eine Gehaltserhöhung kostet. Der Grenzsteuersatz ist immer höher als der Durchschnittssteuersatz.',
      },
      {
        frage: 'Ab welchem Einkommen zahlt man den Spitzensteuersatz?',
        antwort: 'Der Spitzensteuersatz von 42 % greift 2026 ab einem zu versteuernden Einkommen von 69.878 € (Einzelveranlagung). Das entspricht einem Bruttojahresgehalt von ca. 80.000–88.000 € (je nach Abzügen). Bei Zusammenveranlagung verdoppelt sich die Grenze auf ca. 139.756 €.',
      },
      {
        frage: 'Stimmt es, dass man durch eine Gehaltserhöhung weniger Geld hat?',
        antwort: 'Nein, das ist ein verbreiteter Irrtum. Die Steuerprogression gilt nur für den Teil des Einkommens, der in der höheren Zone liegt. Eine Gehaltserhöhung führt nie dazu, dass Sie insgesamt weniger Netto haben. Es kann aber sein, dass von 100 € Erhöhung nur 50–60 € netto ankommen.',
      },
      {
        frage: 'Was ist die Reichensteuer?',
        antwort: 'Die Reichensteuer ist der Höchststeuersatz von 45 % und gilt ab einem zu versteuernden Einkommen von 277.826 € (2026). Sie betrifft nur etwa 1 % der Steuerzahler. Der Zuschlag gegenüber dem Spitzensteuersatz beträgt 3 Prozentpunkte.',
      },
      {
        frage: 'Wie wirkt sich das Ehegattensplitting auf die Progression aus?',
        antwort: 'Beim Splitting wird das gemeinsame Einkommen halbiert und besteuert, dann verdoppelt. Dadurch fallen beide Partner in niedrigere Progressionszonen. Der Vorteil ist am größten, wenn die Einkommen sehr unterschiedlich sind — bei gleich hohen Gehältern gibt es keinen Splitting-Vorteil.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Steuerprogression bedeutet',
        html: `<p>Die deutsche Einkommensteuer ist <strong>progressiv</strong>: Wer mehr verdient, zahlt nicht nur absolut mehr Steuer, sondern auch einen höheren Prozentsatz. Wie stark dieser Anstieg ausfällt, beschreiben zwei Kennzahlen, die ständig verwechselt werden. Der <strong>Durchschnittssteuersatz</strong> ist die gesamte Einkommensteuer geteilt durch das zu versteuernde Einkommen (zvE) — er zeigt die tatsächliche Gesamtbelastung. Der <strong>Grenzsteuersatz</strong> ist dagegen der Satz auf den <strong>nächsten verdienten Euro</strong> — er zeigt, wie stark eine Gehaltserhöhung besteuert wird.</p><p>Dieser Rechner macht beide Sätze über den gesamten Einkommensverlauf sichtbar. Er zeigt bewusst nicht die Gesamtsteuer in Euro — dafür ist der <strong>Einkommensteuer-Rechner</strong> da — und auch nicht den Weg vom Brutto zum Netto inklusive Sozialabgaben, den der <strong>Brutto-Netto-Rechner</strong> abbildet. Hier geht es allein um den <strong>Verlauf der Steuersätze</strong>: Wie schnell steigt die Belastung, und warum liegt der gefühlte „hohe Steuersatz" fast immer deutlich über dem, was man tatsächlich im Schnitt zahlt? Mit dem Schnitt-Begriff aus der Mathematik (Durchschnitt-Rechner) hat das nichts zu tun — gemeint ist hier ausschließlich der steuerliche Durchschnittssatz.</p>`,
      },
      {
        typ: 'diagramm',
        variante: 'linie',
        titel: 'Grenzsteuersatz über das Einkommen (Tarif 2026)',
        daten: [
          { label: '12.348 €', wert: 0, einheit: '%' },
          { label: '15.000 €', wert: 18.9, einheit: '%' },
          { label: '20.000 €', wert: 24.7, einheit: '%' },
          { label: '30.000 €', wert: 28.2, einheit: '%' },
          { label: '40.000 €', wert: 31.7, einheit: '%' },
          { label: '50.000 €', wert: 35.1, einheit: '%' },
          { label: '60.000 €', wert: 38.6, einheit: '%' },
          { label: '70.000 €', wert: 42, einheit: '%' },
          { label: '150.000 €', wert: 42, einheit: '%' },
          { label: '280.000 €', wert: 45, einheit: '%' },
        ],
        fussnote: 'Grenzsteuersatz (Satz auf den jeweils nächsten Euro) für die Einzelveranlagung nach § 32a EStG, Stand 2026, Werte aus dem Tarif berechnet. Oberhalb des Grundfreibetrags von 12.348 € startet er bei 14 %, steigt gleitend an und erreicht ab rund 69.878 € zvE konstant 42 %; die 45 % („Reichensteuer") greifen erst ab 277.826 €. Der Durchschnittssteuersatz verläuft stets darunter — die folgende Tabelle stellt beide direkt gegenüber. Die senkrechte Achse zeigt den Steuersatz in Prozent, die waagerechte das zu versteuernde Einkommen.',
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte des Einkommensteuertarifs 2026',
        werte: [
          { label: 'Grundfreibetrag', wert: '12.348 €', hinweis: 'bis hierhin bleibt das Einkommen steuerfrei' },
          { label: 'Eingangssteuersatz', wert: '14 %', hinweis: 'Grenzsteuersatz direkt über dem Grundfreibetrag' },
          { label: 'Spitzensteuersatz', wert: '42 %', hinweis: 'ab rund 69.878 € zvE (Einzelveranlagung)' },
          { label: '„Reichensteuer"', wert: '45 %', hinweis: 'ab 277.826 € zvE (Einzelveranlagung)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Der große Irrtum: „Mehr verdienen lohnt sich nicht"',
        html: `<p>Der häufigste Steuer-Irrtum lautet: „Wenn ich mehr verdiene und in eine höhere Stufe rutsche, bleibt mir am Ende weniger netto." Das ist falsch. Ein höherer Grenzsteuersatz besteuert <strong>nur den zusätzlichen Euro</strong>, niemals das gesamte Einkommen rückwirkend. Die unteren Einkommensteile bleiben weiterhin niedrig oder gar nicht besteuert — bis zum Grundfreibetrag von 12.348 € (Stand 2026) fällt überhaupt keine Steuer an.</p><p>Anders gesagt: Eine Gehaltserhöhung kann nie dazu führen, dass unterm Strich weniger Netto übrig bleibt. Selbst im Spitzensteuersatz von 42 % bleiben von 100 € zusätzlichem Brutto noch 58 € (vor Sozialabgaben). Die deutsche Einkommensteuer kennt keine harten Sprünge an den Zonengrenzen — der Grenzsteuersatz steigt gleitend, weil die Tarifzonen 2 und 3 als Polynome geformt sind. „In eine höhere Steuerklasse rutschen" gibt es in diesem Sinne gar nicht; gemeint ist meist die Lohnsteuerklasse, die mit der Progression des Jahrestarifs nichts zu tun hat.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '40.000 € vs. 41.000 € — was die 1.000 € mehr kosten',
        schritte: [
          { label: 'ESt bei 40.000 € zvE', formel: '§ 32a EStG, Zone 3', ergebnis: '7.209 €' },
          { label: 'ESt bei 41.000 € zvE', formel: '§ 32a EStG, Zone 3', ergebnis: '7.527 €' },
          { label: 'Mehrsteuer auf die 1.000 €', formel: '7.527 − 7.209', ergebnis: '318 €' },
          { label: 'Grenzsteuersatz in diesem Bereich', formel: '318 ÷ 1.000', ergebnis: '≈ 31,8 %' },
          { label: 'Netto vom Zuwachs', formel: '1.000 − 318', ergebnis: '682 €' },
        ],
        fazit: 'Wer von 40.000 € auf 41.000 € zvE kommt, zahlt auf die zusätzlichen 1.000 € nur 318 € Steuer — das sind rund 31,8 %, der Grenzsteuersatz in diesem Einkommensbereich. Die übrigen 682 € bleiben (vor Sozialabgaben). Der Durchschnittssteuersatz steigt dabei kaum: von 18,0 % auf 18,4 %. Genau das ist die Mechanik der Progression — nur der neue Einkommensteil wird höher besteuert, das bereits versteuerte Einkommen bleibt unberührt. Eine Gehaltserhöhung bringt also immer netto dazu, auch wenn nicht der volle Betrag ankommt. Würde dagegen das gesamte Einkommen plötzlich mit dem höheren Satz besteuert, ergäbe sich an jeder Zonengrenze ein Sprung von mehreren Hundert Euro — genau das verhindert der gleitende Tarif. Die alte Sorge vor dem „Stufensprung" stammt aus Steuersystemen mit echten Stufen; in Deutschland gibt es sie nicht.',
      },
      {
        typ: 'text',
        titel: 'Warum der Durchschnitt immer unter dem Grenzsatz liegt',
        html: `<p>Der Durchschnittssteuersatz liegt <strong>immer</strong> unter dem Grenzsteuersatz — und das ist kein Zufall, sondern eine direkte Folge des progressiven Tarifs. Jeder Euro Einkommen wird so besteuert, als „durchliefe" er nacheinander alle Zonen: Die ersten 12.348 € bleiben steuerfrei, der nächste Bereich wird mit 14 % belastet, der darüber mit höheren Sätzen, und so weiter. Der Grenzsteuersatz gilt nur für die obersten, zuletzt verdienten Euro.</p><p>Der Durchschnitt mittelt dagegen über <em>alle</em> Einkommensteile — auch über den steuerfreien Grundfreibetrag und die niedrig besteuerten unteren Zonen. Deshalb bleibt er zwangsläufig zurück. Bei 50.000 € zvE etwa beträgt der Grenzsteuersatz rund 35 %, der Durchschnitt aber nur etwa 21 %. Erst bei sehr hohen Einkommen nähern sich beide an, weil der konstante Spitzensatz dann den größten Teil des Einkommens dominiert — gleich werden sie jedoch nie, solange ein Grundfreibetrag existiert. Diese Lücke erklärt auch, warum die gefühlte Steuerlast meist überschätzt wird: Im Kopf bleibt der hohe Grenzsteuersatz hängen, gezahlt wird aber der deutlich niedrigere Durchschnitt. Wer wissen will, was er real abführt, sollte deshalb stets auf den Durchschnittssteuersatz schauen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Grenz- und Durchschnittssteuersatz im Vergleich (2026)',
        kopf: ['zu versteuerndes Einkommen', 'Grenzsteuersatz', 'Durchschnittssteuersatz', 'Differenz'],
        zeilen: [
          ['15.000 €', '18,9 %', '2,9 %', '16,0 Pp'],
          ['20.000 €', '24,7 %', '7,9 %', '16,9 Pp'],
          ['30.000 €', '28,2 %', '14,1 %', '14,1 Pp'],
          ['40.000 €', '31,7 %', '18,0 %', '13,6 Pp'],
          ['50.000 €', '35,1 %', '21,1 %', '14,0 Pp'],
          ['70.000 €', '42,0 %', '26,1 %', '15,9 Pp'],
          ['100.000 €', '42,0 %', '30,9 %', '11,1 Pp'],
          ['150.000 €', '42,0 %', '34,6 %', '7,4 Pp'],
        ],
        fussnote: 'Grundtarif (Einzelveranlagung) nach § 32a EStG 2026, Werte vom Rechner berechnet. „Pp" = Prozentpunkte Abstand zwischen Grenz- und Durchschnittssteuersatz. Gut erkennbar: Der Grenzsteuersatz erreicht ab rund 69.878 € seinen konstanten Wert von 42 %, während der Durchschnitt weiter langsam steigt — die Schere zwischen beiden schließt sich erst bei sehr hohen Einkommen. Auffällig ist auch, dass die Differenz im unteren Bereich am größten ist: Bei 20.000 € liegen Grenz- und Durchschnittssatz fast 17 Prozentpunkte auseinander, weil der steuerfreie Grundfreibetrag den Durchschnitt stark drückt, der Grenzsatz aber schon spürbar gestiegen ist. Solidaritätszuschlag und Kirchensteuer sind hier nicht enthalten; bei Zusammenveranlagung fallen beide Sätze auf dasselbe gemeinsame zvE niedriger aus.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gehaltserhöhung: was von 3.000 € brutto bleibt',
        schritte: [
          { label: 'ESt bei 50.000 € zvE', formel: '', ergebnis: '10.548 €' },
          { label: 'ESt bei 53.000 € zvE', formel: '', ergebnis: '11.617 €' },
          { label: 'Mehrsteuer auf 3.000 €', formel: '11.617 − 10.548', ergebnis: '1.069 €' },
          { label: 'effektiv belasteter Anteil', formel: '1.069 ÷ 3.000', ergebnis: '≈ 35,6 %' },
          { label: 'Netto vom Brutto-Plus', formel: '3.000 − 1.069', ergebnis: '1.931 €' },
        ],
        fazit: 'Eine Gehaltserhöhung von 3.000 € (zvE von 50.000 auf 53.000 €) kostet rund 1.069 € zusätzliche Einkommensteuer — etwa 35,6 %, weil dieser Einkommensbereich nahe dem Grenzsteuersatz besteuert wird. Es bleiben 1.931 € (vor Sozialabgaben, Soli und Kirchensteuer). Der Durchschnittssteuersatz steigt dabei nur von 21,1 % auf 21,9 %. Wer abschätzen will, was von einer Erhöhung oder einer Sonderzahlung netto übrig bleibt, sollte deshalb auf den Grenzsteuersatz schauen — nicht auf den Durchschnitt. Sozialversicherungsbeiträge mindern den Zuwachs zusätzlich, solange die Beitragsbemessungsgrenzen nicht überschritten sind; oberhalb dieser Grenzen bleibt vom Brutto-Plus dagegen mehr übrig, weil dann keine weiteren Beiträge anfallen. Derselbe Grenzsteuersatz gilt übrigens auch in die andere Richtung: Wer eine abziehbare Ausgabe wie eine Spende geltend macht, spart genau diesen Prozentsatz an Steuer.',
      },
      {
        typ: 'text',
        titel: 'Solidaritätszuschlag und Kirchensteuer',
        // W187: vorher „etwa 73.000 € zvE“; ESt 2026 liegt erst ab 74.969 € zvE über 20.350 € (§ 32a, § 3 Abs. 3 SolZG).
        html: `<p>Zur Einkommensteuer können zwei Zuschläge hinzukommen, die der Rechner auf Wunsch berücksichtigt. Der <strong>Solidaritätszuschlag</strong> beträgt 5,5 % der Einkommensteuer, fällt aber erst oberhalb einer Freigrenze an: 2026 bei 20.350 € Jahres-ESt (Einzelveranlagung) bzw. 40.700 € bei Zusammenveranlagung. Das entspricht etwa 75.000 € zvE — für rund 90 % der Steuerzahler ist der Soli seit 2021 entfallen. In der anschließenden <strong>Milderungszone</strong> wächst er gleitend in den vollen Satz hinein, statt sprunghaft einzusetzen.</p><p>Die <strong>Kirchensteuer</strong> beträgt 8 % der Einkommensteuer in Bayern und Baden-Württemberg, in den übrigen Bundesländern 9 %. Sie ist im Folgejahr als Sonderausgabe abziehbar. Beide Zuschläge bemessen sich an der Einkommensteuer, nicht direkt am Einkommen — sie verstärken also den progressiven Effekt zusätzlich, ändern aber nichts an der grundsätzlichen Logik von Grenz- und Durchschnittssteuersatz. Wer die reine Einkommensteuer ohne Zuschläge betrachten will, lässt beide Optionen im Rechner einfach deaktiviert.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Grenz- und Durchschnittssteuersatz richtig deuten',
        punkte: [
          'Grenzsteuersatz = Satz auf den nächsten Euro — relevant für Gehaltserhöhung, Sonderzahlung, Überstunden oder das Ausnutzen von Freibeträgen.',
          'Durchschnittssteuersatz = Gesamtsteuer geteilt durch zvE — zeigt die tatsächliche Belastung über das ganze Einkommen.',
          'Der Durchschnitt liegt immer unter dem Grenzsatz — niemals umgekehrt.',
          'Eine Gehaltserhöhung bringt netto immer mehr; es kommt nur nicht der volle Betrag an.',
          'Maßgeblich ist das zu versteuernde Einkommen (zvE), nicht das Bruttogehalt.',
          'Für die Steuerersparnis einer Spende oder Vorsorgeaufwendung den Grenzsteuersatz ansetzen, nicht den Durchschnitt.',
          'Bei Ehepaaren senkt das Splitting den anzuwendenden Tarif, weil es auf das halbierte gemeinsame zvE rechnet.',
          'Den aktuellen Jahresstand beachten — Grundfreibetrag und Zonengrenzen ändern sich nahezu jährlich.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kalte Progression und die Tarifanpassung 2026',
        text: 'Steigt das Gehalt nur im Takt der Inflation, ohne dass die Tarifzonen mitwachsen, rutscht man real in höhere Grenzsteuersätze, obwohl die Kaufkraft gar nicht gestiegen ist — das nennt man „kalte Progression". Um sie auszugleichen, verschiebt der Gesetzgeber die Eckwerte des Tarifs regelmäßig nach oben. Zum Veranlagungsjahr 2026 stieg der Grundfreibetrag von 12.096 € (2025) auf 12.348 €, und auch die übrigen Zonengrenzen wurden angehoben. Dadurch fällt die Steuer auf ein gleich bleibendes reales Einkommen etwas niedriger aus. Wer die Wirkung sehen will, vergleicht denselben zvE-Wert über zwei Jahre: Bei gleichem Einkommen sinkt die Steuer leicht, weil die Zonen weiter oben beginnen. Die Anpassung ist allerdings kein Geschenk, sondern gleicht nur die Geldentwertung aus — wer real mehr verdient, zahlt weiterhin progressiv mehr.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Orientierung, keine Steuerberatung',
        text: 'Dieser Rechner bildet den Einkommensteuertarif nach § 32a EStG mit den ab 2026 geltenden Werten nach (Grundfreibetrag 12.348 €). Er liefert eine Orientierung über den Verlauf von Grenz- und Durchschnittssteuersatz, keine verbindliche Steuerfestsetzung und keine Steuerberatung. Die tatsächliche Steuer hängt von vielen individuellen Faktoren ab, die hier nicht abgebildet werden; Solidaritätszuschlag und Kirchensteuer kommen je nach Fall hinzu, ebenso wirken sich Werbungskosten, Sonderausgaben und Freibeträge erst über das zvE aus. Die amtliche, kostenlose Berechnung bietet der BMF-Steuerrechner unter bmf-steuerrechner.de. Für die persönliche Steuererklärung ist eine Steuerberaterin, ein Steuerberater oder ein Lohnsteuerhilfeverein die richtige Adresse — maßgeblich ist immer der Bescheid des Finanzamts.',
      },
    ],
    quellen: [
      { titel: '§ 32a EStG — Einkommensteuertarif', url: 'https://www.gesetze-im-internet.de/estg/__32a.html', hinweis: 'Progressiver Fünf-Zonen-Tarif mit Grenzsteuersätzen 14 → 42 → 45 %; Grundfreibetrag und Zonengrenzen, Stand 2026.' },
      { titel: '§ 4 SolzG 1995 — Freigrenze Solidaritätszuschlag', url: 'https://www.gesetze-im-internet.de/solzg_1995/__4.html', hinweis: 'Soli 5,5 % der ESt; Freigrenze 20.350 € / 40.700 € (2026) mit Milderungszone.' },
      { titel: 'BMF — amtlicher Steuerrechner', url: 'https://www.bmf-steuerrechner.de', hinweis: 'Offizielle, kostenlose Berechnung von Lohn- und Einkommensteuer.' },
    ],
  },
  {
    slug: 'spenden-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Spenden-Rechner',
    beschreibung: 'Steuerersparnis durch Spenden berechnen: Wie viel bekommen Sie von Ihrer Spende über die Steuererklärung zurück?',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Spenden-Rechner — Steuerersparnis berechnen',
    metaDescription: 'Steuerersparnis durch Spenden berechnen: effektive Kosten, Förderquote und Grenzsteuersatz ermitteln — kostenlos mit KI-Erklärung.',
    keywords: ['spenden rechner', 'spenden steuerersparnis', 'spenden absetzen', 'spendenquittung', 'sonderausgabenabzug', 'spenden steuer', 'spenden von der steuer absetzen', 'steuerersparnis spende', 'spenden steuerlich absetzbar'],
    icon: '🎁',
    beispiel: '500 € Spende bei 50.000 € zvE: Grenzsteuersatz ca. 35 %, ESt-Ersparnis ca. 175 €, effektive Kosten ca. 325 €, Förderquote ca. 35 %.',
    faq: [
      {
        frage: 'Wie viel Steuer spare ich durch eine Spende?',
        antwort: 'Die Ersparnis hängt von Ihrem Grenzsteuersatz ab. Bei einem Grenzsteuersatz von ca. 35 % (rund 50.000 € Einkommen) sparen Sie bei 500 € Spende rund 175 € ESt plus Soli und ggf. Kirchensteuer. Die effektiven Kosten betragen dann nur ca. 325 €.',
      },
      {
        frage: 'Wie viel kann ich maximal als Spende absetzen?',
        antwort: 'Bis zu 20 % des Gesamtbetrags der Einkünfte. Bei 50.000 € Einkommen sind das 10.000 €. Darüber hinausgehende Beträge werden als Spendenvortrag ins Folgejahr übernommen.',
      },
      {
        frage: 'Brauche ich immer eine Spendenquittung?',
        antwort: 'Bei Spenden bis 300 € reicht der Kontoauszug oder Überweisungsbeleg. Ab 300 € benötigen Sie eine formelle Zuwendungsbestätigung der empfangenden Organisation. Diese wird oft automatisch per Post oder E-Mail zugeschickt.',
      },
      {
        frage: 'Kann ich Sachspenden von der Steuer absetzen?',
        antwort: 'Ja, Sachspenden sind absetzbar. Der Wert richtet sich nach dem Zeitwert (Marktwert zum Zeitpunkt der Spende). Bei gebrauchten Gegenständen ist das oft der Gebrauchtpreis auf gängigen Plattformen. Die empfangende Organisation stellt eine Zuwendungsbestätigung mit dem geschätzten Wert aus.',
      },
      {
        frage: 'Werden Spenden bei der Steuererklärung automatisch berücksichtigt?',
        antwort: 'Nein, Sie müssen Ihre Spenden in der Steuererklärung unter Sonderausgaben angeben. Viele Organisationen übermitteln die Daten elektronisch an das Finanzamt — prüfen Sie trotzdem, ob die Beträge korrekt übernommen wurden.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie Spenden die Steuer senken',
        html: `<p>Spenden an gemeinnützige, mildtätige oder kirchliche Organisationen lassen sich in Deutschland als <strong>Sonderausgaben</strong> von der Steuer absetzen (§ 10b EStG). Sie mindern das zu versteuernde Einkommen — und damit die Einkommensteuer. Wie viel man tatsächlich spart, hängt vom persönlichen <strong>Grenzsteuersatz</strong> ab: Je höher das Einkommen, desto größer der Anteil, den der Staat über die Steuerersparnis mitträgt.</p><p>Dieser Rechner ermittelt die individuelle <strong>Steuerersparnis</strong>, die effektiven Kosten der Spende und die <strong>Förderquote</strong> — also den Anteil der Spende, den am Ende das Finanzamt übernimmt. Grundlage ist der Einkommensteuertarif 2026 inklusive Solidaritätszuschlag und, falls gewünscht, Kirchensteuer. Der eigene Grenzsteuersatz ergibt sich aus dem zu versteuernden Einkommen; eine genaue Einordnung liefert der <a href="/finanzen/einkommensteuer-rechner">Einkommensteuer-Rechner</a>. So wird sichtbar, dass eine Spende den Spendenden weniger kostet, als ihr Nennbetrag vermuten lässt — die Differenz übernimmt die Allgemeinheit, weil der Gesetzgeber gemeinnütziges Engagement bewusst belohnt.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Steuerersparnis bei 500 € Spende nach Einkommen',
        kopf: ['zu versteuerndes Einkommen', 'Grenzsteuersatz', 'ESt-Ersparnis', 'effektive Kosten', 'Förderquote'],
        zeilen: [
          ['25.000 €', '~26 %', '~132 €', '~368 €', '~26 %'],
          ['50.000 €', '~35 %', '~175 €', '~325 €', '~35 %'],
          ['70.000 €', '42 %', '~210 €', '~290 €', '42 %'],
          ['300.000 €', '45 %', '~225 €', '~275 €', '45 %'],
        ],
        fussnote: 'Die Werte beziehen sich auf eine Geldspende von 500 € und sind mit dem Einkommensteuertarif 2026 (§ 32a EStG, Grundfreibetrag 12.348 €) gerechnet — ohne Solidaritätszuschlag und Kirchensteuer, die die Ersparnis zusätzlich leicht erhöhen. Der Grenzsteuersatz steigt mit dem Einkommen progressiv an: Wer mehr verdient, bekommt einen größeren Teil der Spende über die Steuer zurück. Weil der Steuersatz innerhalb der 500 € minimal schwankt, sind die Angaben gerundete Näherungswerte. Ab rund 69.878 € zvE greift der konstante Spitzensteuersatz von 42 %, ab 277.826 € der Reichensteuersatz von 45 %. Gut zu sehen ist auch: Derselbe Spendenbetrag entlastet einen Spitzenverdiener stärker als einen Geringverdiener — die Spende kostet jeden aber dieselbe Summe, nur die Rückerstattung über die Steuer fällt unterschiedlich aus.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 500 € Spende bei 50.000 € Einkommen',
        schritte: [
          { label: 'Zu versteuerndes Einkommen', formel: '', ergebnis: '50.000 €' },
          { label: 'Einkommensteuer ohne Spende', formel: 'ESt(50.000)', ergebnis: '≈ 10.548 €' },
          { label: 'zvE nach Spendenabzug', formel: '50.000 − 500', ergebnis: '49.500 €' },
          { label: 'Einkommensteuer mit Spende', formel: 'ESt(49.500)', ergebnis: '≈ 10.373 €' },
          { label: 'ESt-Ersparnis', formel: '10.548 − 10.373', ergebnis: '≈ 175 €' },
          { label: 'Effektive Kosten der Spende', formel: '500 − 175', ergebnis: '≈ 325 €' },
          { label: 'Förderquote', formel: '175 ÷ 500', ergebnis: '≈ 35 %' },
        ],
        fazit: 'Bei 50.000 € zu versteuerndem Einkommen senkt eine Spende von 500 € die Einkommensteuer um rund 175 €. Die Spende kostet den Spendenden damit effektiv nur etwa 325 €, während der Staat über die Steuerersparnis rund 35 % trägt — das ist die Förderquote. Dieser Wert entspricht ziemlich genau dem Grenzsteuersatz bei diesem Einkommen. Hinzu kommen noch der ersparte Solidaritätszuschlag und, bei Kirchenmitgliedschaft, die Kirchensteuer, die die Ersparnis leicht erhöhen und die effektiven Kosten weiter senken. Der Rechner bildet das automatisch ab. Wichtig: Die Förderung ist kein Geschenk, sondern die steuerliche Anerkennung des gemeinnützigen Zwecks — gespart wird nur ein Teil, die Spende selbst bleibt eine echte Ausgabe.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Die 20-Prozent-Höchstgrenze und der Spendenvortrag',
        text: 'Spenden sind bis zu 20 % des Gesamtbetrags der Einkünfte als Sonderausgaben abziehbar (§ 10b Abs. 1 EStG). Bei 50.000 € Einkommen sind das bis zu 10.000 € pro Jahr — eine Grenze, die im Alltag selten erreicht wird. Wer doch mehr spendet, verliert den übersteigenden Betrag nicht: Er wird als zeitlich unbegrenzter Spendenvortrag in die Folgejahre übernommen und dort abgezogen, sobald wieder Spielraum besteht. Das Finanzamt stellt den verbleibenden Vortrag im Steuerbescheid gesondert fest. So bleibt auch eine außergewöhnlich hohe Einzelspende — etwa nach einer Katastrophe oder zugunsten einer Stiftung — über die Jahre vollständig steuerwirksam, nur eben gestreckt über mehrere Veranlagungszeiträume. Für Zuwendungen in den Vermögensstock einer Stiftung gilt darüber hinaus ein gesonderter Höchstbetrag von bis zu einer Million Euro, verteilbar über zehn Jahre — ein Sonderfall, den dieser Rechner nicht abbildet.',
      },
      {
        typ: 'tabelle',
        titel: 'Welcher Nachweis ist nötig?',
        kopf: ['Spendenbetrag', 'Erforderlicher Nachweis', 'Rechtsgrundlage'],
        zeilen: [
          ['bis 300 € je Einzelspende', 'vereinfachter Nachweis: Kontoauszug oder Buchungsbeleg', '§ 50 Abs. 4 EStDV'],
          ['ab 300 €', 'Zuwendungsbestätigung nach amtlichem Muster', '§ 50 Abs. 1 EStDV'],
          ['Katastrophenhilfe (Sonderkonto)', 'vereinfachter Nachweis unabhängig vom Betrag', '§ 50 Abs. 4 EStDV'],
          ['Belege aufbewahren', 'auf Anforderung vorlegen, mind. 1 Jahr nach Bescheid', '§ 50 Abs. 8 EStDV'],
        ],
        fussnote: 'Seit der Belegvorhaltepflicht müssen Spendennachweise der Steuererklärung nicht mehr beigelegt, aber auf Nachfrage des Finanzamts vorgelegt werden. Die 300-€-Grenze gilt je Einzelspende, nicht je Jahr — wer mehrfach unter 300 € an dieselbe Organisation spendet, kommt jeweils mit dem vereinfachten Nachweis aus. Bei Spenden auf eingerichtete Katastrophen-Sonderkonten genügt der vereinfachte Nachweis sogar unabhängig von der Höhe. Viele Organisationen übermitteln die Zuwendungsdaten heute elektronisch direkt ans Finanzamt; ein eigener Beleg sollte trotzdem aufbewahrt werden.',
      },
      {
        typ: 'text',
        titel: 'Was ist absetzbar — und was nicht',
        html: `<p>Abziehbar sind Geld- und Sachspenden an steuerbegünstigte Empfänger: gemeinnützige, mildtätige oder kirchliche Organisationen, Stiftungen sowie bestimmte öffentliche Einrichtungen. Voraussetzung ist die anerkannte Gemeinnützigkeit der Organisation und ein Sitz innerhalb der EU oder des EWR. Die Spende muss freiwillig und ohne Gegenleistung erfolgen.</p><p>Nicht abziehbar sind dagegen direkte <strong>Spenden an Privatpersonen</strong> — auch nicht über Spendenplattformen, wenn das Geld unmittelbar an Einzelne fließt. Ebenso wenig zählen Zuwendungen an Empfänger außerhalb der EU/EWR oder an nicht gemeinnützige Vereine. Auch eine Gegenleistung schließt den Abzug aus: Wer für die „Spende" etwas erhält, etwa eine Eintrittskarte, spendet steuerlich nicht. Wer unsicher ist, prüft vor der Steuererklärung den Status der Organisation und macht die anerkannten Beträge anschließend mit dem <a href="/finanzen/steuererstattung-rechner">Steuererstattungs-Rechner</a> als Teil der Gesamterstattung sichtbar. Auch sogenanntes Crowdfunding ist nur dann abziehbar, wenn das Geld über einen anerkannten gemeinnützigen Träger läuft und eine Zuwendungsbestätigung ausgestellt wird.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Parteispenden folgen Sonderregeln (Stand VZ 2026)',
        text: 'Spenden an politische Parteien werden anders behandelt als normale Spenden — in zwei Stufen. Zuerst greift § 34g EStG: 50 % der Spende werden direkt von der Steuerschuld abgezogen, höchstens 1.650 € (Einzelveranlagung) oder 3.300 € (Zusammenveranlagung) Ermäßigung. Das deckt eine Spende bis 3.300 € bzw. 6.600 € ab. Was darüber liegt, ist nach § 10b Abs. 2 EStG zusätzlich bis 3.300 € bzw. 6.600 € als Sonderausgabe abziehbar. Insgesamt sind damit bis zu 6.600 € (Einzel) oder 13.200 € (Zusammen) begünstigt — gegenüber dem Stand bis 2025 verdoppelte Beträge. Einen Spendenvortrag gibt es bei Parteispenden nicht. Gleichwertig begünstigt sind übrigens Spenden an unabhängige Wählervereinigungen, die nach § 34g Nr. 2 EStG ebenfalls die 50-Prozent-Ermäßigung erhalten, allerdings ohne den zusätzlichen Sonderausgabenabzug der zweiten Stufe. Wichtig: Dieser Rechner bildet den allgemeinen Sonderausgabenabzug nach § 10b Abs. 1 ab, nicht das Parteispenden-Sonderverfahren.',
      },
      {
        typ: 'tabelle',
        titel: 'Sachspenden richtig bewerten',
        kopf: ['Art der Sachspende', 'Anzusetzender Wert', 'Beispiel'],
        zeilen: [
          ['Neuware', 'Einkaufspreis laut Beleg', 'neue Winterjacke, 80 € laut Rechnung'],
          ['Gebrauchter Gegenstand', 'Marktwert / Gebrauchtpreis zum Spendenzeitpunkt', 'gut erhaltenes Sofa, ~150 €'],
          ['Aus dem Betriebsvermögen', 'Buch- oder Teilwert (Entnahmewert)', 'Restposten aus dem Lager'],
        ],
        fussnote: 'Sachspenden sind nach § 10b Abs. 3 EStG mit dem gemeinen Wert (Marktwert) zum Zeitpunkt der Zuwendung anzusetzen. Bei Neuware ist das der Einkaufspreis laut Beleg, bei Gebrauchtem der realistische Gebrauchtpreis, wie er etwa auf gängigen Verkaufsplattformen erzielt würde — nicht der ursprüngliche Neupreis. Die empfangende Organisation stellt eine Zuwendungsbestätigung mit dem geschätzten Wert aus; den Nachweis der Wertermittlung sollte man aufbewahren. Stammt die Sache aus einem Betrieb, gelten besondere Entnahmeregeln. Bei sehr werthaltigen Sachspenden wie Kunst oder Schmuck kann das Finanzamt einen Wertnachweis verlangen; ein Gutachten oder Vergleichsangebote sind dann hilfreich. Im Zweifel hilft eine kurze Rücksprache mit der Organisation oder der Steuerberatung.',
      },
      {
        typ: 'vergleich',
        titel: 'Geldspende, Sachspende oder Mitgliedsbeitrag?',
        spalteA: 'Geld- / Sachspende',
        spalteB: 'Mitgliedsbeitrag',
        zeilen: [
          { kriterium: 'Grundsatz', a: 'an gemeinnützige Zwecke abziehbar', b: 'nur bei bestimmten Zwecken abziehbar' },
          { kriterium: 'Nicht abziehbar', a: '— (sofern Empfänger gemeinnützig)', b: 'Sport, Freizeit, Kultur zur Eigenförderung' },
          { kriterium: 'Bewertung', a: 'Geld nominal, Sache zum Marktwert', b: 'tatsächlich gezahlter Beitrag' },
          { kriterium: 'Nachweis', a: 'Beleg bzw. Zuwendungsbestätigung', b: 'Beitragsbescheinigung des Vereins' },
          { kriterium: 'Gegenleistung', a: 'darf keine vorliegen', b: 'Mitgliedsvorteile können schaden' },
          { kriterium: 'Typisch abziehbar', a: 'Hilfsorganisation, Tierschutz, Kirche', b: 'Förderverein, kulturelle Zwecke ohne Eigennutz' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Spenden steuerlich optimal nutzen',
        punkte: [
          'Vorab prüfen, ob die Organisation als gemeinnützig anerkannt ist — etwa am DZI-Spendensiegel.',
          'Bei jeder Spende den Beleg oder die Zuwendungsbestätigung sichern und geordnet ablegen.',
          'Spenden in der Steuererklärung in der Anlage Sonderausgaben eintragen, sie werden nicht automatisch berücksichtigt.',
          'Bei hohen Beträgen die 20-%-Grenze beachten und den Spendenvortrag fürs Folgejahr einplanen.',
          'Bei Zusammenveranlagung zählen die Spenden beider Partner gemeinsam — das vergrößert den Spielraum.',
          'Mehrere kleinere Spenden eines Jahres bündeln, um den progressiven Tarif besser auszunutzen.',
          'Sachspenden vor der Übergabe fotografieren und den Wert nachvollziehbar dokumentieren.',
          'Bei Parteispenden das Sonderverfahren (§ 34g) beachten — die Förderung läuft dort anders als bei diesem Rechner.',
        ],
      },
      {
        typ: 'text',
        titel: 'Der Grenzsteuersatz entscheidet über die Ersparnis',
        html: `<p>Die Förderquote einer Spende entspricht praktisch dem <strong>Grenzsteuersatz</strong> — also dem Steuersatz auf den zuletzt verdienten Euro. Dieser ergibt sich aus dem zu versteuernden Einkommen: Im progressiven Tarif 2026 steigt er von 14 % an der Eingangsschwelle bis 42 % ab rund 69.878 € und 45 % ab 277.826 €. Wer mehr verdient, bekommt also einen größeren Anteil der Spende über die Steuer zurück — der Spendenbetrag selbst bleibt davon unberührt.</p><p>Weil der Grenzsteuersatz vom Einkommen abhängt, lohnt sich ein Blick auf die eigene Lohnabrechnung: Was vom Brutto netto übrig bleibt und in welcher Tarifzone man liegt, lässt sich mit dem <a href="/finanzen/brutto-netto-rechner">Brutto-Netto-Rechner</a> nachvollziehen. Eine Spende ist und bleibt freiwillig und sollte aus Überzeugung erfolgen — der Steuervorteil ist ein willkommener Nebeneffekt, nicht der eigentliche Zweck. Genau deshalb zeigt der Rechner ehrlich, welcher Teil beim Spendenden verbleibt. Wer regelmäßig spendet, kann mit dieser Transparenz besser planen, wie viel Engagement das eigene Budget verträgt — ohne sich finanziell zu übernehmen.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Orientierungswerte — keine Steuerberatung',
        text: 'Dieser Rechner liefert eine vereinfachte Schätzung der Steuerersparnis auf Basis des Einkommensteuertarifs 2026 (Grundtarif, § 32a EStG). Er berücksichtigt weder weitere Sonderausgaben oder außergewöhnliche Belastungen noch individuelle Progressionseffekte durch andere Einkünfte, und er bildet das Parteispenden-Sonderverfahren nicht ab. Die tatsächliche Ersparnis hängt von Ihrer gesamten steuerlichen Situation ab und kann abweichen. Die genannten Werte und Rechtsstände entsprechen dem Veranlagungszeitraum 2026 und können sich durch Gesetzesänderungen wandeln. Diese Informationen ersetzen keine individuelle Steuerberatung — verbindlich ist allein Ihr Steuerbescheid. Bei größeren Spenden, Sachspenden oder Unsicherheiten lohnt sich die Rücksprache mit einer Steuerberatung oder einem Lohnsteuerhilfeverein. Auch bei Auslandsspenden, Stiftungszuwendungen oder Parteispenden gelten besondere Regeln, die über die hier dargestellte vereinfachte Berechnung hinausgehen.',
      },
    ],
    quellen: [
      { titel: '§ 10b EStG (Steuerbegünstigte Zwecke)', hinweis: 'Spenden bis 20 % des Gesamtbetrags der Einkünfte als Sonderausgaben abziehbar; Überhang unbegrenzt vortragsfähig; Sachspenden zum Marktwert (Abs. 3).' },
      { titel: '§ 50 EStDV (Zuwendungsnachweis)', hinweis: 'Vereinfachter Nachweis bis 300 € je Einzelspende (Kontoauszug/Buchungsbestätigung); ab 300 € Zuwendungsbestätigung nach amtlichem Muster; Belegvorhaltepflicht.' },
      { titel: '§ 34g EStG / Steueränderungsgesetz 2025', hinweis: 'Parteispenden VZ 2026: 50 % Steuerermäßigung bis max. 1.650 €/3.300 €, zusätzlich § 10b Abs. 2 bis 3.300 €/6.600 €; Gesamt 6.600 €/13.200 €; kein Vortrag.' },
      { titel: 'Spenden-Methodik', hinweis: 'Steuerersparnis = ESt(zvE) − ESt(zvE − Spende) + Soli + ggf. KiSt; Tarif § 32a 2026 (Grundfreibetrag 12.348 €). Vereinfachte Schätzung, keine Steuerberatung.' },
    ],
  },
  {
    slug: 'nebenjob-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Nebenjob-Rechner',
    beschreibung: 'Nebenjob-Steuer berechnen: Auswirkung eines Nebenjobs auf Steuern und Sozialversicherung neben dem Hauptjob.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Nebenjob-Rechner 2026 — Steuern & Netto',
    metaDescription: 'Nebenjob-Steuer berechnen: Netto-Zuwachs durch Minijob, Steuerkarte oder selbstständigen Nebenjob ermitteln — kostenlos mit KI-Erklärung.',
    keywords: ['nebenjob rechner', 'nebenjob steuer', 'nebenjob steuern', 'minijob neben hauptjob', 'steuerklasse 6', 'nebenverdienst steuer', 'nebenjob netto', 'zweiter job steuer', 'nebeneinkünfte steuer'],
    icon: '💼',
    beispiel: 'Hauptjob 3.500 € brutto, Nebenjob 450 €: als Minijob 433,80 € netto (nur 3,6 % RV-Eigenanteil). Auf Steuerkarte (Klasse VI) 376,72 € im Monat, nach der Steuererklärung rund 304 €.',
    faq: [
      {
        frage: 'Wie viel darf ich im Nebenjob verdienen, ohne Steuern zu zahlen?',
        antwort: 'Im Minijob bis 603 €/Monat (2026) zahlen Sie keine Steuern, wenn der Arbeitgeber die 2-%-Pauschalsteuer übernimmt; vom Lohn geht nur der RV-Eigenanteil von 3,6 % ab, auf Antrag nicht einmal der. Bei selbstständigen Nebeneinkünften bleiben bis 410 €/Jahr steuerfrei, bis 820 € gilt ein gemilderter Abzug (Härteausgleich, § 46 Abs. 3 und 5 EStG). Auf Steuerkarte (Steuerklasse VI) fällt ab dem ersten Euro Lohnsteuer an.',
      },
      {
        frage: 'Muss ich bei einem Nebenjob eine Steuererklärung abgeben?',
        antwort: 'Für einen pauschal versteuerten Minijob: Nein. Bei einem Job auf Steuerkarte (Steuerklasse VI) oder selbstständigen Nebeneinkünften über 410 €/Jahr: Ja, die Steuererklärung ist Pflicht. Bei Steuerklasse VI folgt bei einem gut bezahlten Hauptjob meist eine Nachzahlung, weil Klasse VI den persönlichen Steuersatz nicht kennt.',
      },
      {
        frage: 'Was ist besser: Minijob oder Nebenjob auf Steuerkarte?',
        antwort: 'Bis 603 € (Minijob-Grenze 2026) ist der Minijob fast immer besser — Sie erhalten 96,4 % netto, mit RV-Befreiung 100 %. Darüber läuft eine Anstellung in der Regel über die Steuerkarte. Kommt für die Tätigkeit auch ein selbstständiger Nebenjob infrage, vergleichen Sie beides: Ohne Sozialabgaben bleibt oft mehr netto.',
      },
      {
        frage: 'Zahle ich im Nebenjob Sozialversicherung?',
        antwort: 'Im Minijob nur den RV-Eigenanteil von 3,6 %; die Versicherungspflicht ist der Normalfall, befreien lassen geht auf Antrag. Ein zweiter Minijob zählt mit dem Hauptjob zusammen: Dann zahlen Sie Beiträge zur Kranken-, Pflege- und Rentenversicherung, nur die Arbeitslosenversicherung bleibt frei (§ 27 Abs. 2 SGB III). Auf Steuerkarte über 603 € (2026) fallen die vollen Beiträge an (für Kinderlose 21,75 %). Für den Übergangsbereich bis 2.000 € und die Beitragsbemessungsgrenze zählen Haupt- und Nebenjob zusammen. Selbstständig: Nein, wenn Sie hauptberuflich angestellt sind — die SV-Pflicht besteht nur im Hauptjob.',
      },
      {
        frage: 'Kann mein Arbeitgeber den Nebenjob verbieten?',
        antwort: 'Grundsätzlich nein. Untersagen darf er ihn nur, wenn berechtigte Interessen dagegenstehen: bei Arbeit für die Konkurrenz, wenn die Leistung im Hauptjob leidet, wenn beide Jobs zusammen die zulässige Arbeitszeit überschreiten oder wenn bezahlte Arbeit im Urlaub der Erholung widerspricht (§ 8 BUrlG). Viele Arbeitsverträge verlangen aber, dass Sie den Nebenjob vorher anzeigen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was ein Nebenjob ist',
        html: `<p>Wer neben dem Hauptberuf etwas dazuverdienen möchte, hat <strong>drei Wege</strong> — und sie unterscheiden sich steuerlich erheblich. Als <strong>Minijob</strong> (2026 bis 603 €/Monat) bleibt der Verdienst steuerfrei; vom Lohn geht nur der RV-Eigenanteil von 3,6 % ab. Auf <strong>Steuerkarte</strong> läuft jeder weitere Job in <strong>Steuerklasse VI</strong> mit hohem Abzug. Und ein <strong>selbstständiger</strong> Nebenjob wird zum übrigen Einkommen hinzugerechnet und mit dem persönlichen Steuersatz belastet.</p><p>Welche Variante netto am meisten übrig lässt, hängt vor allem von der Höhe des Nebenverdienstes ab. Dieser Rechner stellt die Arten gegenüber und zeigt den Netto-Zuwachs neben einem bestehenden Hauptjob. Den Hauptjob rechnet er in Steuerklasse I mit derselben Lohnsteuer-Berechnung wie der Brutto-Netto-Rechner. Anders als beim Midijob geht es hier nicht um einen einzelnen Job im Übergangsbereich, sondern um die <strong>Kombination</strong> aus Haupt- und Nebenbeschäftigung. Eingegeben werden das Hauptjob-Brutto, die Art des Nebenjobs und dessen Verdienst; der Rechner zeigt dann, wie viel vom Nebenverdienst nach Steuern und Sozialabgaben übrig bleibt und wie stark das Haushaltsnetto insgesamt steigt.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Minijob vs. Steuerkarte (Nebenjob 450 €, Hauptjob 3.500 €)',
        spalteA: 'Minijob (2026 bis 603 €)',
        spalteB: 'Steuerkarte (Steuerklasse VI)',
        zeilen: [
          { kriterium: 'Lohnsteuer', a: '0 € (2 % pauschal beim Arbeitgeber)', b: '57,08 € (Klasse VI)' },
          { kriterium: 'Sozialversicherung (AN)', a: '16,20 € (3,6 % RV)', b: '16,20 € (2026 bis 603 € ebenfalls nur RV)' },
          { kriterium: 'Netto vom 450-€-Nebenjob', a: '433,80 €', b: '376,72 €, nach der Steuererklärung rund 304 €' },
          { kriterium: 'Abzüge zusammen', a: '3,6 %', b: '16,3 %, nach der Steuererklärung rund 32 %' },
          { kriterium: 'Voraussetzung', a: 'nur EIN Minijob neben dem Hauptjob', b: 'für jeden weiteren Job' },
        ],
      },
      {
        typ: 'text',
        titel: 'Der Minijob neben dem Hauptjob',
        html: `<p>Der <strong>Minijob</strong> ist der einfachste Nebenverdienst: Bis zur Geringfügigkeitsgrenze von <strong>603 €/Monat</strong> (2026, an den Mindestlohn gekoppelt) fallen für den Arbeitnehmer <strong>keine Steuern</strong> an, wenn der Arbeitgeber die 2-%-Pauschalsteuer zahlt. Als Sozialabgabe bleibt nur der <strong>RV-Eigenanteil von 3,6 %</strong>; aus 450 € werden 433,80 € netto.</p><p>Entscheidend ist die Regel „<strong>nur ein Minijob</strong>" neben dem Hauptjob: Der erste Minijob bleibt steuerfrei, jeder weitere zählt mit dem Hauptjob zusammen. Dann gehen Beiträge zur Kranken-, Pflege- und Rentenversicherung ab, und der Lohn läuft über Steuerklasse VI oder wird vom Arbeitgeber mit 20 % pauschal versteuert (§ 40a Abs. 2a EStG). Auch mehrere Minijobs ohne sozialversicherungspflichtigen Hauptjob werden zusammengezählt — überschreiten sie zusammen 603 € (2026), sind alle beitragspflichtig. Standardmäßig ist der Minijob rentenversicherungspflichtig (3,6 % Eigenanteil); davon kann man sich auf Antrag befreien lassen. Für die Rente zählt dann nur noch der Beitrag des Arbeitgebers (§ 76b SGB VI), das Plus fällt etwas kleiner aus. Der Mindestbeitrag aus 175 €, der sehr kleine Minijobs verteuert, gilt neben einem rentenversicherungspflichtigen Hauptjob nicht. Für den Arbeitgeber ist der Minijob mit pauschalen Abgaben von rund 31 % (2026; ab 2027 steigt die Pauschale zur Krankenversicherung von 13 auf 17,5 %) vergleichsweise teuer — für den Arbeitnehmer ist er dafür die Variante, bei der fast das ganze Brutto ankommt, mit RV-Befreiung sogar alles. Genau das macht ihn als Nebenverdienst so beliebt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Hauptjob 3.500 € + Minijob 450 €',
        schritte: [
          { label: 'Hauptjob brutto', formel: '', ergebnis: '3.500 €' },
          { label: 'Hauptjob netto (Klasse I)', formel: 'wie im Brutto-Netto-Rechner', ergebnis: '2.333,25 €' },
          { label: 'Minijob brutto', formel: 'bis 603 € (2026) pauschal', ergebnis: '450 €' },
          { label: 'Minijob netto', formel: '450 € − 3,6 % RV-Eigenanteil (16,20 €)', ergebnis: '433,80 €' },
          { label: 'Haushaltsnetto gesamt', formel: '2.333,25 + 433,80', ergebnis: '2.767,05 €' },
        ],
        fazit: 'Der Minijob neben dem Hauptjob ist für den Arbeitnehmer steuerfrei; vom 450-€-Nebenverdienst geht nur der RV-Eigenanteil von 16,20 € ab, und es bleiben 433,80 €. Das Haushaltsnetto steigt auf 2.767,05 €. Wichtig: Pro Person bleibt nur EIN Minijob neben dem Hauptjob abgabenarm; ein zweiter wird mit dem Hauptjob zusammengerechnet und ist dann beitragspflichtig. Von der Rentenversicherung kann man sich auf Antrag befreien lassen, dann kommen die vollen 450 € an. Würde derselbe Nebenverdienst über Steuerkarte laufen, blieben im Monat 376,72 € und nach der Steuererklärung rund 304 € — rund 130 € weniger als beim Minijob.',
      },
      {
        typ: 'statistik',
        titel: 'Nebenjob auf einen Blick (2026)',
        werte: [
          { label: 'Minijob-Grenze', wert: '603 €/Monat', hinweis: 'steuerfrei, nur 3,6 % RV-Eigenanteil' },
          { label: 'Steuerklasse VI', wert: 'kein Grundfreibetrag', hinweis: 'Lohnsteuer ab dem ersten Euro' },
          { label: 'Härteausgleich (selbstständig)', wert: '410 €/Jahr', hinweis: 'bis dahin steuerfrei' },
          { label: 'Belastung SK VI (Beispiel)', wert: '≈ 46 %', hinweis: '1.000 € Nebenjob nach der Steuererklärung: 21,75 % SV plus Steuer zum persönlichen Satz' },
        ],
      },
      {
        typ: 'text',
        titel: 'Steuerklasse VI: warum der Abzug so hoch ist',
        html: `<p>Sobald ein zweiter <strong>sozialversicherungspflichtiger</strong> Job dazukommt, läuft er über <strong>Steuerklasse VI</strong>. Deren Besonderheit: Es gibt <strong>keinen Grundfreibetrag und keinen Arbeitnehmer-Pauschbetrag</strong> — Lohnsteuer fällt vom ersten Euro an. Der Grund ist, dass diese Freibeträge bereits beim Hauptjob berücksichtigt werden und nicht doppelt zählen dürfen.</p><p>Über 603 € (2026) kommen die <strong>vollen Sozialversicherungsbeiträge</strong> dazu (für Kinderlose 21,75 %). Die Lohnsteuer in Klasse VI ist dagegen oft <strong>zu niedrig</strong>: Sie kennt den persönlichen Steuersatz aus dem Hauptjob nicht. Bei 3.500 € Hauptjob und 1.000 € Nebenjob behält der Arbeitgeber im Monat 111,75 € Lohnsteuer ein; nach der <strong>Pflicht-Steuererklärung</strong> sind rund 1.600 € im Jahr nachzuzahlen. Unterm Strich gehen vom Nebenjob dann etwa 46 % ab. Steuerklasse VI ist deshalb keine Strafe, sondern nur eine Vorauszahlung; die endgültige Steuer richtet sich nach dem Gesamteinkommen. Wer einen Steuerkarten-Job annimmt, sollte die Nachzahlung einplanen und Geld dafür zurücklegen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Nebenjob-Netto: Minijob vs. Steuerkarte (Hauptjob 3.500 €)',
        kopf: ['Nebenjob brutto', 'als Minijob', 'auf Steuerkarte (SK VI)', 'SK VI nach der Steuererklärung'],
        zeilen: [
          ['450 €', '433,80 €', '376,72 €', '≈ 304 €'],
          ['600 €', '578,40 €', '502,24 €', '≈ 404 €'],
          ['1.000 €', 'nicht möglich (über 603 €, Grenze 2026)', '670,75 €', '≈ 538 €'],
          ['1.500 €', 'nicht möglich (über 603 €, Grenze 2026)', '999,17 €', '≈ 797 €'],
        ],
        fussnote: 'Hauptjob 3.500 €, Steuerklasse I, kinderlos, ohne Kirchensteuer, Stand 2026. Der Minijob ist nur bis 603 € möglich; abgezogen wird nur der RV-Eigenanteil von 3,6 %. Auf Steuerkarte rechnet die Lohnabrechnung Lohnsteuer nach Klasse VI und bis 603 € nur den RV-Anteil, darüber die vollen Sozialabgaben. Die letzte Spalte schätzt den Monatswert nach der Pflicht-Steuererklärung: Der Nebenverdienst wird zum persönlichen Steuersatz besteuert, die Lohnsteuer aus Klasse VI angerechnet. Bei diesem Hauptjob-Gehalt folgt immer eine Nachzahlung.',
      },
      {
        typ: 'vergleich',
        titel: 'Selbstständiger Nebenjob vs. Steuerkarte',
        spalteA: 'Selbstständig (Freelance)',
        spalteB: 'Anstellung (Steuerklasse VI)',
        zeilen: [
          { kriterium: 'Sozialversicherung', a: 'meist keine (Ausnahmen z. B. selbstständige Lehrkräfte)', b: 'über 603 € (2026) volle AN-Beiträge (21,75 %), darunter 3,6 % RV' },
          { kriterium: 'Besteuerung', a: 'persönlicher Steuersatz auf den Gewinn', b: 'im Monat Klasse VI, endgültig persönlicher Steuersatz' },
          { kriterium: 'Netto aus 450 € (Hauptjob 3.500 €)', a: '315,33 €', b: '376,72 €, nach der Steuererklärung ≈ 304 €' },
          { kriterium: 'Netto aus 1.000 €', a: '689,33 €', b: '670,75 €, nach der Steuererklärung ≈ 538 €' },
          { kriterium: 'Steuerfreigrenze', a: '410 €/Jahr Härteausgleich, bis 820 € gemildert', b: 'keine — Steuer ab dem ersten Euro' },
          { kriterium: 'Risiko', a: 'Scheinselbstständigkeit beachten', b: 'Nachzahlung nach der Steuererklärung' },
          { kriterium: 'Pflichten', a: 'Steuererklärung + EÜR', b: 'Steuererklärung (Pflichtveranlagung)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Das Zusammenspiel mit dem Hauptjob',
        html: `<p>An der <strong>Lohnsteuer</strong> des Hauptjobs ändert der Nebenjob nichts, er läuft in seiner Steuerklasse weiter. Bei den <strong>Sozialabgaben</strong> zählen beide Jobs in zwei Fällen zusammen, sobald der Nebenjob über 603 € (2026) liegt. Erstens im <strong>Übergangsbereich</strong>: Verdienen Sie im Hauptjob höchstens 2.000 €, sind die Abzüge dort ermäßigt. Mit dem zweiten Job wird die Ermäßigung kleiner oder entfällt (§ 20 Abs. 2 SGB IV). Bei 1.500 € im Hauptjob und 700 € auf Steuerkarte gehen vom Hauptjob rund 46 € im Monat mehr ab. Zweitens an der <strong>Beitragsbemessungsgrenze</strong>, 2026 in der Kranken- und Pflegeversicherung 5.812,50 € im Monat: Darüber fallen keine Beiträge mehr an, auch wenn erst beide Jobs zusammen so hoch liegen (§ 22 Abs. 2 SGB IV). Der Rechner berücksichtigt beides.</p><p>Was sich immer ändert, ist die <strong>Gesamtbetrachtung</strong> am Jahresende: Alle Einkünfte zusammen bestimmen den persönlichen Steuersatz, und ein Steuerkarten- oder selbstständiger Nebenjob führt meist zu einer Nachzahlung — bei Klasse VI dann, wenn der Hauptjob gut bezahlt ist.</p><p>Wichtig ist die <strong>Zusammenrechnung</strong> mehrerer geringfügiger Jobs: Wer zwei Minijobs neben dem Hauptjob hat, zahlt für den zweiten Steuern und Beiträge. Selbstständige Nebeneinkünfte bis <strong>410 € im Jahr</strong> bleiben dank Härteausgleich steuerfrei, bis 820 € gilt ein gemilderter Abzug (§ 46 Abs. 3 und 5 EStG). Wer regelmäßig dazuverdient, sollte die Steuererklärung von vornherein einplanen und Belege sammeln — gerade bei der selbstständigen Variante lässt sich über Betriebsausgaben die Steuerlast senken. Auch arbeitsrechtlich gibt es Grenzen: Der Hauptarbeitgeber darf einen Nebenjob untersagen, wenn berechtigte Interessen dagegenstehen, etwa Arbeit für die Konkurrenz oder nachlassende Leistung. Häufig verlangt der Arbeitsvertrag, dass Sie ihn vorher anzeigen. Die Arbeitszeiten beider Jobs zählen zusammen (§ 2 Abs. 1 ArbZG): Erlaubt sind acht Stunden je Werktag, bis zu zehn nur, wenn es im Durchschnitt von sechs Monaten oder 24 Wochen bei acht bleibt (§ 3 ArbZG).</p>`,
      },
      {
        typ: 'text',
        titel: 'Häufige Irrtümer beim Nebenjob',
        html: `<p>Drei Missverständnisse halten sich hartnäckig. Erstens: „Ein Minijob ist immer steuerfrei." Das stimmt nur für <strong>einen</strong> Minijob neben dem Hauptjob — jeder weitere zählt mit dem Hauptjob zusammen, dann fallen Steuern und Beiträge an. Zweitens: „Steuerklasse VI bedeutet höhere Steuer." Tatsächlich bestimmt die Klasse nur den Abzug im Monat; die <strong>Jahressteuer</strong> richtet sich nach dem Gesamteinkommen. Oft hält Klasse VI sogar zu wenig zurück, dann folgt mit der Steuererklärung eine Nachzahlung.</p><p>Drittens: „Selbstständig lohnt sich immer mehr." Das gilt zwar oft, weil die Sozialversicherung entfällt — aber nur, solange die Tätigkeit tatsächlich selbstständig ist und nicht in eine <strong>Scheinselbstständigkeit</strong> rutscht. Wer dauerhaft weisungsgebunden für einen Auftraggeber arbeitet, kann nachträglich als Angestellter eingestuft werden, mit Beitragsnachforderungen. Im Zweifel klärt eine Statusfeststellung der Deutschen Rentenversicherung, wie die Tätigkeit einzuordnen ist. Ein vierter Irrtum betrifft die Zahl der Jobs: Mehrere Minijobs nebeneinander sind erlaubt, bleiben aber nicht alle abgabenarm. Ohne Hauptjob zählen sie zusammen: Liegen sie gemeinsam über 603 € (2026), sind alle beitragspflichtig, und die Pauschalsteuer von 2 % ist nicht mehr möglich.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Welche Nebenjob-Art zur eigenen Situation passt',
        punkte: [
          'Bis 603 €/Monat (2026): Minijob — für den Arbeitnehmer steuerfrei, nur 3,6 % RV-Eigenanteil (Befreiung auf Antrag).',
          'Nur EIN steuerfreier Minijob neben dem Hauptjob; weitere zählen mit dem Hauptjob zusammen.',
          'Über 603 € (2026): Steuerkarte (Klasse VI) — Steuer ab dem ersten Euro, volle Sozialabgaben.',
          'Zweiter Minijob neben dem Hauptjob: beitragspflichtig in Kranken-, Pflege- und Rentenversicherung, nicht in der Arbeitslosenversicherung.',
          'Selbstständiger Nebenjob: keine zusätzliche Sozialversicherung, aber Grenzsteuersatz auf die Einkünfte.',
          'Härteausgleich: selbstständige Nebeneinkünfte bis 410 €/Jahr bleiben steuerfrei, bis 820 € gemildert.',
          'Bei Klasse VI und selbstständig ist die Steuererklärung Pflicht (bei VI oft mit Nachzahlung).',
          'Bei selbstständiger Tätigkeit auf echte Selbstständigkeit achten (keine Scheinselbstständigkeit).',
          'Die Lohnsteuer im Hauptjob bleibt gleich. Die Sozialabgaben dort steigen nur, wenn er im Übergangsbereich bis 2.000 € liegt und der Nebenjob beitragspflichtig ist.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Steuerberatung',
        text: 'Dieser Rechner schätzt den Netto-Zuwachs eines Nebenjobs neben einem Hauptjob über der Minijob-Grenze (Steuerklasse I, kinderlos, gesetzlich krankenversichert) mit den 2026 geltenden Werten (Minijob-Grenze 603 €, Sozialversicherungs-Sätze 2026). Für Sachsen rechnet er mit dem höheren Arbeitnehmeranteil zur Pflegeversicherung (2,3 % statt 1,8 %, § 58 Abs. 3 SGB XI); die Beispiele im Text gelten für die anderen Bundesländer. Einen Job auf Steuerkarte bis zur Minijob-Grenze rechnet er als ersten Minijob neben dem Hauptjob. Die Lohnsteuer in Klasse VI folgt dem Programmablaufplan 2026, bis 603 € ohne Teilbetrag für Kranken- und Pflegeversicherung in der Vorsorgepauschale, weil im Minijob kein Arbeitnehmerbeitrag anfällt (BMF-Schreiben vom 14.08.2025); die Nachzahlung aus der Steuererklärung ist eine Schätzung mit dem Grundtarif, Pauschbeträgen und den Vorsorgebeiträgen aus dem Lohn. Das Ergebnis ist eine Orientierung und ersetzt keine Steuerberatung. Maßgeblich sind die Lohnabrechnung und der Steuerbescheid. Wer mehrere Jobs kombiniert, sollte die Auswirkungen mit dem Brutto-Netto-Rechner und gegebenenfalls einer Beratung prüfen. Auch die Beiträge zur Kranken- und Pflegeversicherung können bei der selbstständigen Variante je nach Status abweichen — der Rechner unterstellt hier, dass der Hauptjob die Versicherungspflicht abdeckt.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Ein Minijob ist meist am günstigsten',
        text: 'Für die meisten Arbeitnehmer ist ein Minijob (2026 bis 603 €) der steuerlich günstigste Nebenverdienst — 96,4 % netto, mit RV-Befreiung 100 %, bei minimaler Bürokratie. Wer mehr verdienen will, sollte selbstständige Tätigkeit und Steuerkarte vergleichen: Weil beim selbstständigen Nebenjob die Sozialversicherungsbeiträge entfallen (die Pflicht besteht nur im Hauptjob), bleibt dort trotz höherem Steuersatz oft mehr übrig als in Steuerklasse VI. Im Beispiel mit 1.000 € Nebenverdienst sind es selbstständig rund 689 € netto gegenüber rund 538 € auf Steuerkarte nach der Steuererklärung — gut 150 € im Monat. Ab welchem Punkt sich was lohnt, hängt vom Hauptjob-Einkommen ab — der Rechner zeigt es für die eigenen Zahlen. Eine Faustregel: Bis 603 € fast immer Minijob; darüber selbstständig prüfen, wenn die Tätigkeit das hergibt, sonst Steuerkarte — und die Nachzahlung aus der Steuererklärung einplanen.',
      },
    ],
    quellen: [
      { titel: '§ 8 SGB IV — Geringfügige Beschäftigung (Minijob)', url: 'https://www.gesetze-im-internet.de/sgb_4/__8.html', hinweis: 'Geringfügigkeitsgrenze 603 € (2026), an den Mindestlohn gekoppelt; der erste Minijob neben dem Hauptjob wird nicht zusammengerechnet.' },
      { titel: '§ 20 SGB IV — Übergangsbereich', url: 'https://www.gesetze-im-internet.de/sgb_4/__20.html', hinweis: 'Abs. 2: Bei mehreren Jobs zählt für die Grenze von 2.000 € das gesamte Arbeitsentgelt.' },
      { titel: '§ 22 SGB IV — Zusammentreffen mehrerer Versicherungsverhältnisse', url: 'https://www.gesetze-im-internet.de/sgb_4/__22.html', hinweis: 'Abs. 2: Beiträge aus beiden Jobs zusammen nur bis zur Beitragsbemessungsgrenze.' },
      { titel: '§ 46 EStG — Veranlagung bei Arbeitnehmern', url: 'https://www.gesetze-im-internet.de/estg/__46.html', hinweis: 'Pflichtveranlagung bei mehreren Dienstverhältnissen (Abs. 2 Nr. 2); Härteausgleich für Nebeneinkünfte bis 410 € bzw. 820 € (Abs. 3 und 5).' },
      { titel: '§ 38b EStG — Lohnsteuerklassen', url: 'https://www.gesetze-im-internet.de/estg/__38b.html', hinweis: 'Steuerklasse VI für den zweiten und jeden weiteren Job — ohne Grundfreibetrag.' },
      { titel: '§ 32a EStG — Einkommensteuertarif', url: 'https://www.gesetze-im-internet.de/estg/__32a.html', hinweis: 'Grundlage für die Besteuerung selbstständiger Nebeneinkünfte zum persönlichen Steuersatz.' },
    ],
  },
  {
    slug: 'schenkungssteuer-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Schenkungssteuer-Rechner',
    beschreibung: 'Schenkungssteuer berechnen: Freibeträge, Steuerklassen und 10-Jahres-Regel bei Schenkungen an Verwandte.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Schenkungssteuer-Rechner — Freibeträge',
    metaDescription: 'Schenkungssteuer kostenlos berechnen: Freibeträge nach Verwandtschaftsgrad, Steuerklasse und 10-Jahres-Regel — mit KI-Erklärung.',
    keywords: ['schenkungssteuer rechner', 'schenkungssteuer berechnen', 'schenkungssteuer freibetrag', 'schenkung freibetrag', 'schenkungssteuer steuerklasse', 'freibetrag schenkung kind', 'schenkung 10 jahre', 'kettenschenkung', 'schenkungssteuer tabelle'],
    icon: '🎁',
    beispiel: 'Schenkung 250.000 € an Kind: Freibetrag 400.000 € → steuerfrei. Schenkung 250.000 € an Neffe: Freibetrag 20.000 €, steuerpflichtiger Erwerb 230.000 €, Steuerklasse II, Steuersatz 20 % → 46.000 € Schenkungssteuer.',
    faq: [
      {
        frage: 'Wie hoch ist der Freibetrag bei einer Schenkung an mein Kind?',
        antwort: 'Der persönliche Freibetrag bei einer Schenkung an ein Kind (inkl. Stief- und Adoptivkind) beträgt 400.000 €. Dieser Freibetrag kann alle 10 Jahre erneut genutzt werden. Über 30 Jahre können Sie also bis zu 1,2 Mio. € pro Kind steuerfrei übertragen.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Schenkungssteuer und Erbschaftsteuer?',
        antwort: 'Beide Steuern verwenden dieselben Freibeträge, Steuerklassen und Steuersätze. Der entscheidende Unterschied: Bei Schenkungen erneuern sich die Freibeträge alle 10 Jahre, bei einer Erbschaft stehen sie nur einmal zur Verfügung. Außerdem werden Eltern bei Schenkungen in Steuerklasse II (20.000 € Freibetrag) statt I (100.000 €) eingestuft.',
      },
      {
        frage: 'Muss ich eine Schenkung dem Finanzamt melden?',
        antwort: 'Ja, nach § 30 ErbStG müssen sowohl Schenker als auch Beschenkter jede Schenkung innerhalb von drei Monaten beim Finanzamt anzeigen — auch wenn aufgrund des Freibetrags keine Steuer anfällt. Bei notariellen Schenkungen (z. B. Immobilien) übernimmt der Notar die Meldung.',
      },
      {
        frage: 'Kann ich den Freibetrag alle 10 Jahre erneut nutzen?',
        antwort: 'Ja, die persönlichen Freibeträge erneuern sich alle 10 Jahre vollständig. Das ist der große Vorteil der Schenkung gegenüber der Erbschaft. Beispiel: Sie können Ihrem Kind alle 10 Jahre 400.000 € steuerfrei schenken.',
      },
      {
        frage: 'Wird die Schenkungssteuer auf den Schenker oder den Beschenkten erhoben?',
        antwort: 'Steuerschuldner ist grundsätzlich der Beschenkte. Schenker und Beschenkter haften aber als Gesamtschuldner — das Finanzamt kann die Steuer von beiden fordern. In der Praxis wird die Steuer meist vom Beschenkten gezahlt. Übernimmt der Schenker die Steuer, gilt das als zusätzliche Schenkung.',
      },
      {
        frage: 'Wie wird eine Immobilie bei der Schenkungssteuer bewertet?',
        antwort: 'Das Finanzamt bewertet Immobilien nach dem Bewertungsgesetz (BewG) — entweder im Vergleichswertverfahren, Ertragswertverfahren oder Sachwertverfahren. Der ermittelte Wert liegt oft unter dem tatsächlichen Marktwert. Sie können ein eigenes Gutachten vorlegen, wenn der Finanzamtswert zu hoch ausfällt.',
      },
    ],
    affiliate: [
      { programId: 'wiso', context: 'schenkungssteuer' },
      { programId: 'cosmosdirekt', context: 'tagesgeld' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was die Schenkungsteuer ist',
        html: `<p>Die <strong>Schenkungsteuer</strong> fällt an, wenn Vermögen <strong>zu Lebzeiten</strong> unentgeltlich übertragen wird. Sie beruht auf demselben Gesetz wie die Erbschaftsteuer (ErbStG) und nutzt dieselben Freibeträge, Steuerklassen und Steuersätze. Der entscheidende Unterschied: Bei einer Schenkung lassen sich die persönlichen Freibeträge <strong>alle zehn Jahre erneut</strong> ausschöpfen — das macht die Schenkung zum wichtigsten Werkzeug der Vermögensübertragung.</p><p>Wie viel Steuer anfällt, hängt vom <strong>Verwandtschaftsgrad</strong> zum Schenker und vom <strong>Wert</strong> der Schenkung ab. Versteuert wird nur der Teil über dem Freibetrag. Anders als bei der Erbschaft gibt es bei der Schenkung <strong>keinen Versorgungsfreibetrag</strong>, und Eltern bzw. Großeltern werden ungünstiger eingestuft (dazu gleich mehr). Die Berechnung deckt sich im Kern mit dem Erbschaftsteuer-Rechner — nur die schenkungsspezifischen Besonderheiten unterscheiden sich. Mit der Einkommensteuer hat beides nichts zu tun. Eingegeben werden im Rechner der Schenkungswert, der Verwandtschaftsgrad, in den letzten zehn Jahren bereits genutzte Freibeträge und ein möglicher Hausrat-Freibetrag; daraus ergibt sich die geschätzte Steuer samt effektivem Steuersatz.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Schenkung vs. Erbschaft — die drei Unterschiede',
        spalteA: 'Schenkung (zu Lebzeiten)',
        spalteB: 'Erbschaft (von Todes wegen)',
        zeilen: [
          { kriterium: 'Freibetrag Eltern / Großeltern', a: '20.000 € (Klasse II)', b: '100.000 € (Klasse I)' },
          { kriterium: 'Versorgungsfreibetrag (§ 17)', a: 'nein', b: 'ja (Ehegatte 256.000 €, Kinder bis 52.000 €)' },
          { kriterium: 'Freibetrag wiederholbar', a: 'alle 10 Jahre neu (§ 14)', b: 'einmalig' },
          { kriterium: 'Freibeträge, Klassen, Sätze', a: 'identisch (§§ 15/16/19 ErbStG)', b: 'identisch (§§ 15/16/19 ErbStG)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Die 10-Jahres-Regel (§ 14 ErbStG)',
        html: `<p>Das Herzstück der Schenkungsteuer ist die <strong>10-Jahres-Regel</strong>: Der persönliche Freibetrag steht nicht nur einmal im Leben zur Verfügung, sondern <strong>erneuert sich alle zehn Jahre vollständig</strong>. Schenkungen innerhalb eines Zehnjahreszeitraums werden zusammengerechnet (§ 14 ErbStG); ist der Zeitraum verstrichen, beginnt der Freibetrag wieder bei null.</p><p>Daraus ergibt sich die zentrale Gestaltungsmöglichkeit: Wer sein Vermögen frühzeitig und in Etappen überträgt, kann große Summen steuerfrei weitergeben. Ein Kind kann von einem Elternteil alle zehn Jahre 400.000 € steuerfrei erhalten — über dreißig Jahre also bis zu 1,2 Mio. €. Schenken beide Elternteile, verdoppelt sich der Betrag. Wichtig ist die Zehnjahresfrist ab dem Tag der jeweiligen Schenkung: Wer zu schnell hintereinander schenkt, überschreitet den Freibetrag, weil die Beträge addiert werden. Der Rechner berücksichtigt bereits genutzte Freibeträge der letzten zehn Jahre über ein eigenes Eingabefeld. Ein verbreiteter Irrtum dabei: Die Frist läuft nicht ab dem Jahreswechsel, sondern taggenau ab der jeweiligen Schenkung — eine Übertragung am 1. März 2026 ist erst am 2. März 2036 wieder vollständig „frei". Wer plant, sollte den Abstand also großzügig wählen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Was überhaupt als Schenkung gilt',
        html: `<p>Nicht nur Geldgeschenke lösen Schenkungsteuer aus. Als Schenkung gilt jede <strong>unentgeltliche Zuwendung</strong>, die den Beschenkten bereichert — dazu zählen Immobilien, Wertpapiere, Unternehmensanteile und wertvolle Gegenstände, aber auch die Übernahme von Schulden oder ein <strong>zinsloses Darlehen</strong>, bei dem der ersparte Zins als Schenkung gewertet wird.</p><p>Steuerfrei bleiben dagegen <strong>Gelegenheitsgeschenke</strong> im üblichen Rahmen — etwa zu Geburtstag oder Hochzeit —, solange sie angemessen sind. Auch Unterhaltszahlungen und die Kosten einer angemessenen Ausbildung lösen keine Schenkungsteuer aus. Schwieriger wird es bei gemischten Schenkungen: Wird etwa eine Immobilie bewusst unter Wert verkauft, gilt die Differenz zwischen Verkehrswert und Kaufpreis als Schenkung. In all diesen Fällen kommt es auf den vom Finanzamt ermittelten Wert an — dieser Rechner geht vom bereits bestimmten Schenkungswert aus.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kind: 400.000 € geschenkt — steuerfrei',
        schritte: [
          { label: 'Schenkungswert', formel: '', ergebnis: '400.000 €' },
          { label: 'persönlicher Freibetrag (Kind)', formel: '§ 16 ErbStG', ergebnis: '− 400.000 €' },
          { label: 'bereits genutzt (10 Jahre)', formel: '', ergebnis: '0 €' },
          { label: 'steuerpflichtiger Erwerb', formel: '400.000 − 400.000', ergebnis: '0 €' },
          { label: 'Schenkungsteuer', formel: '', ergebnis: '0 €' },
        ],
        fazit: 'Schenkt ein Elternteil seinem Kind 400.000 €, deckt der persönliche Freibetrag den vollen Betrag ab — es fällt keine Schenkungsteuer an. Genau dieser Freibetrag steht nach Ablauf von zehn Jahren erneut zur Verfügung. Wer rechtzeitig plant, kann über mehrere Jahrzehnte hinweg ein Vielfaches steuerfrei übertragen. Voraussetzung ist, dass in den vorangegangenen zehn Jahren keine weiteren Schenkungen den Freibetrag bereits aufgebraucht haben. Trotz Steuerfreiheit muss die Schenkung dem Finanzamt angezeigt werden — die Anzeigepflicht entfällt nicht dadurch, dass keine Steuer anfällt.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kind: 500.000 € geschenkt (kein Vorbetrag)',
        schritte: [
          { label: 'Schenkungswert', formel: '', ergebnis: '500.000 €' },
          { label: 'persönlicher Freibetrag (Kind)', formel: '§ 16 ErbStG', ergebnis: '− 400.000 €' },
          { label: 'steuerpflichtiger Erwerb', formel: '500.000 − 400.000', ergebnis: '100.000 €' },
          { label: 'Steuerklasse / Satz', formel: 'Klasse I, bis 300.000 €', ergebnis: '11 %' },
          { label: 'Schenkungsteuer', formel: 'über Härtefall-Funktion', ergebnis: '11.000 €' },
        ],
        fazit: 'Werden in einem Zug 500.000 € geschenkt, übersteigt der Betrag den Freibetrag um 100.000 €. Darauf fallen in Klasse I 11 % an, also 11.000 € Schenkungsteuer — ein effektiver Satz von nur 2,2 % auf die Gesamtsumme, weil der große Freibetrag den Löwenanteil schützt. Hätte man stattdessen zunächst 400.000 € geschenkt und die restlichen 100.000 € erst nach Ablauf von zehn Jahren, wären beide Teilschenkungen steuerfrei geblieben. Genau hier liegt der Hebel der zeitlichen Staffelung. Wer also keine Eile hat, spart durch bloßes Abwarten der Zehnjahresfrist die gesamte Steuer — bei dringendem Bedarf kann die einmalige Zahlung von 11.000 € aber durchaus der bequemere Weg sein.',
      },
      {
        typ: 'vergleich',
        titel: '800.000 € an ein Kind: auf einmal oder gestaffelt?',
        spalteA: 'Einmal 800.000 €',
        spalteB: 'Gestaffelt 2 × 400.000 € (>10 Jahre Abstand)',
        zeilen: [
          { kriterium: 'genutzter Freibetrag', a: '400.000 € (einmal)', b: '2 × 400.000 € (zwei Zeiträume)' },
          { kriterium: 'steuerpflichtiger Erwerb', a: '400.000 €', b: '0 €' },
          { kriterium: 'Steuersatz (Klasse I)', a: '15 %', b: '—' },
          { kriterium: 'Schenkungsteuer', a: '60.000 €', b: '0 €' },
          { kriterium: 'Netto beim Kind', a: '740.000 €', b: '800.000 €' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Bereits genutzter Freibetrag wirkt nach',
        schritte: [
          { label: 'neue Schenkung an Kind', formel: '', ergebnis: '500.000 €' },
          { label: 'voller Freibetrag', formel: '§ 16 ErbStG', ergebnis: '400.000 €' },
          { label: 'vor 5 Jahren bereits geschenkt', formel: '', ergebnis: '− 200.000 €' },
          { label: 'noch verfügbarer Freibetrag', formel: '400.000 − 200.000', ergebnis: '200.000 €' },
          { label: 'steuerpflichtiger Erwerb', formel: '500.000 − 200.000', ergebnis: '300.000 €' },
          { label: 'Schenkungsteuer', formel: 'Klasse I, 11 %', ergebnis: '33.000 €' },
        ],
        fazit: 'Hat dasselbe Kind vor fünf Jahren bereits 200.000 € erhalten, ist der Freibetrag noch nicht erneuert — es stehen nur die restlichen 200.000 € zur Verfügung. Von einer neuen Schenkung über 500.000 € bleiben daher 300.000 € steuerpflichtig, die Schenkungsteuer steigt auf 33.000 €. Hätte man die zweite Schenkung bis nach Ablauf der Zehnjahresfrist aufgeschoben, stünde der volle Freibetrag wieder bereit. Das zeigt, wie wichtig der zeitliche Abstand zwischen Schenkungen ist — der Rechner bildet das über das Feld „bereits genutzte Freibeträge" ab. Wer plant, größere Beträge in Etappen zu übertragen, sollte deshalb genau festhalten, wann welche Schenkung erfolgt ist, um die Zehnjahresfristen sauber auseinanderzuhalten.',
      },
      {
        typ: 'tabelle',
        titel: 'Freibeträge und Steuerklassen bei Schenkungen (§§ 16, 15 ErbStG)',
        kopf: ['Verwandtschaft', 'Freibetrag', 'Steuerklasse'],
        zeilen: [
          ['Ehepartner / eingetr. Lebenspartner', '500.000 €', 'I'],
          ['Kind, Stief-/Adoptivkind', '400.000 €', 'I'],
          ['Enkel (Eltern verstorben)', '400.000 €', 'I'],
          ['Enkel (Eltern leben)', '200.000 €', 'I'],
          ['Elternteil / Großelternteil', '20.000 €', 'II'],
          ['Geschwister, Nichte/Neffe, Stiefeltern', '20.000 €', 'II'],
          ['Nicht verwandt', '20.000 €', 'III'],
        ],
        fussnote: 'Stand 2026. Achtung — der Unterschied zur Erbschaft: Eltern und Großeltern erhalten bei einer Schenkung nur 20.000 € (Klasse II), bei einer Erbschaft dagegen 100.000 € (Klasse I). Einen Versorgungsfreibetrag gibt es bei Schenkungen nicht. Alle übrigen Freibeträge sind mit der Erbschaft identisch — nur eben alle zehn Jahre neu nutzbar. Zusätzlich gilt der Hausrat-Freibetrag (§ 13): 41.000 € in Klasse I, 12.000 € in Klasse II/III.',
      },
      {
        typ: 'statistik',
        titel: 'Schenkungsteuer in Zahlen (2026)',
        werte: [
          { label: 'Freibetrag Kind', wert: '400.000 €', hinweis: 'alle 10 Jahre erneut nutzbar' },
          { label: 'Freibetrag Ehepartner', wert: '500.000 €', hinweis: 'plus Hausrat-Freibetrag § 13' },
          { label: 'Freibetrag Eltern (Schenkung)', wert: '20.000 €', hinweis: 'bei Erbschaft dagegen 100.000 €' },
          { label: 'Anzeigefrist ans Finanzamt', wert: '3 Monate', hinweis: 'auch wenn keine Steuer anfällt (§ 30)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Schenkung als Nachlassplanung — und die Anzeigepflicht',
        html: `<p>Die Schenkung ist das wirksamste Mittel, um späteres Erbe und damit Erbschaftsteuer zu senken. Wer Vermögen frühzeitig und gestaffelt überträgt, nutzt die Freibeträge mehrfach und verteilt die Last über die Jahre. Besonders bei <strong>Immobilien</strong> ist die Schenkung beliebt: Maßgeblich ist der vom Finanzamt nach dem Bewertungsgesetz ermittelte Wert, oft kombiniert mit einem <strong>Nießbrauch</strong>, bei dem sich der Schenker ein lebenslanges Wohn- oder Nutzungsrecht vorbehält.</p><p>Unabhängig von der Höhe gilt eine <strong>Anzeigepflicht</strong>: Jede Schenkung muss dem Finanzamt innerhalb von drei Monaten gemeldet werden (§ 30 ErbStG) — auch wenn durch den Freibetrag keine Steuer anfällt. Schenker und Beschenkter sind dazu verpflichtet; bei notariell beurkundeten Schenkungen übernimmt der Notar die Meldung. Wer die Anzeige unterlässt, riskiert Nachteile. Bei größeren Vermögen oder Immobilien lohnt sich fast immer eine fachkundige Beratung durch Steuerberater oder Notar. Zu bedenken ist außerdem: Eine Schenkung ist endgültig — anders als ein Testament lässt sie sich später nicht einfach widerrufen. Wer Vermögen überträgt, sollte daher auch die eigene Absicherung im Blick behalten und nicht mehr verschenken, als langfristig entbehrlich ist.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was die Schenkungsteuer bestimmt',
        punkte: [
          'Der Verwandtschaftsgrad — er legt Freibetrag und Steuerklasse fest.',
          'Der Wert der Schenkung — versteuert wird nur der Teil über dem Freibetrag.',
          'Bereits genutzte Freibeträge der letzten 10 Jahre verringern den verfügbaren Betrag (§ 14).',
          'Eltern/Großeltern: nur 20.000 € (Klasse II) — anders als bei der Erbschaft.',
          'Kein Versorgungsfreibetrag — den gibt es nur bei Erwerb von Todes wegen.',
          'Der Hausrat-Freibetrag (§ 13): 41.000 € in Klasse I, 12.000 € in Klasse II/III.',
          'Auch Sachwerte, Immobilien und zinslose Darlehen können Schenkungsteuer auslösen.',
          'Anzeigepflicht ans Finanzamt innerhalb von drei Monaten — auch ohne fällige Steuer.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Rechtsberatung',
        text: 'Dieser Rechner bildet die Schenkungsteuer nach §§ 14, 16 und 19 ErbStG mit den 2026 geltenden Werten ab (Freibeträge unverändert gegenüber 2025). Er liefert eine Orientierung und ersetzt keine steuerliche oder rechtliche Beratung. Komplexe Fälle wie Betriebsvermögen, Nießbrauch, mittelbare Grundstücksschenkungen oder die genaue Immobilienbewertung sind nicht abgebildet. Jede Schenkung ist dem Finanzamt innerhalb von drei Monaten anzuzeigen (§ 30 ErbStG). Maßgeblich ist der jeweils aktuelle Gesetzesstand und der Bescheid des Finanzamts; bei größeren Übertragungen helfen Steuerberatung oder Notar. Die hier gezeigten Beispielwerte sind über dieselbe Tarif- und Härtefall-Logik wie beim Erbschaftsteuer-Rechner ermittelt und auf volle Euro gerundet.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Früh und gestaffelt schenken',
        text: 'Der größte Hebel der Schenkungsteuer ist die Zeit. Weil sich die Freibeträge alle zehn Jahre erneuern, kann eine frühzeitige, über mehrere Etappen verteilte Übertragung die Steuer erheblich senken oder ganz vermeiden — ohne dass man das Vermögen vollständig aus der Hand geben muss, etwa über einen vorbehaltenen Nießbrauch. Pauschale Versprechen verbieten sich allerdings: Ob und wie viel sich sparen lässt, hängt vom Einzelfall ab, und Schenkungen sind grundsätzlich nicht ohne Weiteres widerrufbar. Wer größere Summen plant, sollte die Staffelung mit fachlicher Beratung aufsetzen, statt allein auf eine Faustregel zu vertrauen. Dieser Rechner hilft dabei, die Größenordnung der Steuer für verschiedene Szenarien schnell durchzuspielen.',
      },
    ],
    quellen: [
      { titel: '§ 16 ErbStG — Persönliche Freibeträge', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__16.html', hinweis: 'Freibeträge je Verwandtschaftsgrad; bei Schenkung Eltern/Großeltern nur 20.000 €. Stand 2026.' },
      { titel: '§ 14 ErbStG — Berücksichtigung früherer Erwerbe', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__14.html', hinweis: 'Zusammenrechnung von Schenkungen innerhalb von zehn Jahren; Grundlage der 10-Jahres-Regel.' },
      { titel: '§ 19 ErbStG — Steuersätze', url: 'https://www.gesetze-im-internet.de/erbstg_1974/__19.html', hinweis: 'Tarif 7–50 % nach Wertstufe und Klasse, inkl. Härtefallregel Abs. 3.' },
    ],
  },
  {
    slug: 'gewerbesteuer-rechner',
    letzteAktualisierung: '2026-06-22',
    titel: 'Gewerbesteuer-Rechner',
    beschreibung: 'Gewerbesteuer berechnen: Hebesatz, Steuermessbetrag, Freibetrag und ESt-Anrechnung für Gewerbetreibende.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Gewerbesteuer-Rechner — Hebesatz & ESt',
    metaDescription: 'Gewerbesteuer kostenlos berechnen: Hebesatz, Freibetrag, Steuermessbetrag und ESt-Anrechnung für Einzel- und Kapitalgesellschaften — mit KI-Erklärung.',
    keywords: ['gewerbesteuer rechner', 'gewerbesteuer berechnen', 'gewerbesteuer hebesatz', 'gewerbesteuer freibetrag', 'steuermessbetrag', 'gewerbesteuer anrechnung', 'gewerbesteuer einzelunternehmen', 'gewerbesteuer gmbh', 'gewerbesteuer 2026'],
    icon: '🏭',
    beispiel: 'Einzelunternehmer, 80.000 € Gewinn, Hebesatz 400 %: Gewerbeertrag 55.500 € (nach Freibetrag), Steuermessbetrag 1.942,50 €, Gewerbesteuer 7.770 €, ESt-Anrechnung 7.770 € → effektive Belastung 0 €.',
    faq: [
      {
        frage: 'Wer muss Gewerbesteuer zahlen?',
        antwort: 'Alle Gewerbetreibenden: Einzelunternehmer, Personengesellschaften (OHG, KG) und Kapitalgesellschaften (GmbH, AG, UG). Freiberufler wie Ärzte, Rechtsanwälte, Architekten oder Journalisten sind von der Gewerbesteuer befreit. Entscheidend ist die Einstufung durch das Finanzamt.',
      },
      {
        frage: 'Wie hoch ist der Gewerbesteuer-Freibetrag?',
        antwort: 'Der Freibetrag beträgt 24.500 € und gilt nur für Einzelunternehmen und Personengesellschaften. Kapitalgesellschaften (GmbH, AG) haben keinen Freibetrag und zahlen ab dem ersten Euro Gewerbeertrag.',
      },
      {
        frage: 'Was ist der Hebesatz und wo finde ich ihn?',
        antwort: 'Der Hebesatz ist ein Prozentsatz, den jede Gemeinde selbst festlegt (mindestens 200 %). Er wird mit dem Steuermessbetrag multipliziert und bestimmt die endgültige Gewerbesteuer. Den Hebesatz finden Sie auf der Website Ihrer Gemeinde, beim Gewerbeamt oder auf der IHK-Website.',
      },
      {
        frage: 'Wird die Gewerbesteuer auf die Einkommensteuer angerechnet?',
        antwort: 'Ja, aber nur bei Einzelunternehmern und Personengesellschaftern. Die Anrechnung beträgt das 4,0-Fache des Steuermessbetrags (§ 35 EStG). Bei Hebesätzen bis 400 % wird die Gewerbesteuer dadurch praktisch neutralisiert. Kapitalgesellschaften haben keine ESt-Anrechnung.',
      },
      {
        frage: 'Zahlen Freiberufler Gewerbesteuer?',
        antwort: 'Nein, Freiberufler (§ 18 EStG) sind von der Gewerbesteuer befreit. Dazu gehören u. a. Ärzte, Rechtsanwälte, Steuerberater, Ingenieure, Architekten, Journalisten und Künstler. Die Abgrenzung zum Gewerbe ist aber nicht immer eindeutig — im Zweifel prüft das Finanzamt.',
      },
      {
        frage: 'Wie hoch ist der durchschnittliche Hebesatz in Deutschland?',
        antwort: 'Der bundesweite Durchschnitt liegt bei etwa 400 %. In Großstädten wie München (490 %), Frankfurt (460 %) oder Berlin (410 %) ist er höher. Ländliche Gemeinden liegen oft bei 300–350 %. Einige kleine Gemeinden bieten den Mindesthebesatz von 200 %.',
      },
    ],
    affiliate: [
      { programId: 'lexware', context: 'gewerbesteuer' },
      { programId: 'wiso', context: 'gewerbesteuer' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was die Gewerbesteuer ist',
        html: `<p>Die <strong>Gewerbesteuer</strong> ist eine kommunale Steuer auf den Ertrag von Gewerbebetrieben und die wichtigste eigene Einnahmequelle der Gemeinden. Erhoben wird sie von der Gemeinde, in der das Unternehmen seinen Sitz hat — und genau deshalb fällt sie je nach Standort sehr unterschiedlich aus: Über den <strong>Hebesatz</strong> bestimmt jede Gemeinde selbst, wie hoch die Belastung ist.</p><p>Steuerpflichtig sind alle <strong>Gewerbebetriebe</strong> — Einzelunternehmer, Personengesellschaften (OHG, KG, gewerbliche GbR) und Kapitalgesellschaften (GmbH, AG, UG). <strong>Freiberufler</strong> wie Ärzte, Anwälte, Ingenieure oder Journalisten sind dagegen befreit, ebenso die Land- und Forstwirtschaft. Wie hoch die Gewerbesteuer ausfällt, hängt von drei Größen ab: dem Gewinn, der Rechtsform (wegen Freibetrag und Anrechnung) und dem Hebesatz der Gemeinde. Dieser Rechner bildet das Gewerbesteuergesetz (GewStG) ab — mit der Einkommensteuer hat die Gewerbesteuer vor allem über die Anrechnung zu tun. Eingegeben werden Gewinn, Rechtsform, Hebesatz sowie optionale Hinzurechnungen und Kürzungen; daraus ergibt sich die Gewerbesteuer und — bei Personengesellschaften — die effektive Belastung nach Anrechnung. Die Abgrenzung zwischen Gewerbe und freiem Beruf trifft im Zweifel das Finanzamt.</p>`,
      },
      {
        typ: 'text',
        titel: 'Die Berechnungskette Schritt für Schritt',
        html: `<p>Die Gewerbesteuer entsteht in einer festen Kette. Ausgangspunkt ist der <strong>Gewinn</strong> des Betriebs. Dazu kommen bestimmte <strong>Hinzurechnungen</strong> (§ 8 GewStG), abgezogen werden <strong>Kürzungen</strong> (§ 9 GewStG) und — nur bei Personengesellschaften — der <strong>Freibetrag von 24.500 €</strong>. Das Ergebnis ist der Gewerbeertrag.</p><p>Dieser Gewerbeertrag wird auf volle 100 € abgerundet und mit der bundeseinheitlichen <strong>Steuermesszahl von 3,5 %</strong> multipliziert — das ergibt den <strong>Steuermessbetrag</strong>. Erst im letzten Schritt multipliziert die Gemeinde diesen Messbetrag mit ihrem <strong>Hebesatz</strong>: Bei einem Hebesatz von 400 % wird der Messbetrag also vervierfacht. Das Finanzamt setzt dabei den Messbetrag fest, die Gemeinde erlässt den eigentlichen Gewerbesteuerbescheid. Die folgenden Beispiele rechnen diese Kette für verschiedene Rechtsformen und Hebesätze durch. Wichtig ist die Reihenfolge: Der Freibetrag wird vom Gewerbeertrag abgezogen, bevor die Messzahl greift — und der Hebesatz kommt ganz zum Schluss. Diese feste Abfolge ist gesetzlich vorgegeben und in jeder Gemeinde gleich; nur der Hebesatz unterscheidet sich. Die Abrundung auf volle 100 € und die Messzahl von 3,5 % gelten bundesweit einheitlich — Spielraum hat allein die Kommune über ihren Hebesatz.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Personengesellschaft: 80.000 € Gewinn, Hebesatz 400 %',
        schritte: [
          { label: 'Gewinn', formel: '', ergebnis: '80.000 €' },
          { label: 'Freibetrag (Personengesellschaft)', formel: '§ 11 GewStG', ergebnis: '− 24.500 €' },
          { label: 'Gewerbeertrag (auf 100 € abgerundet)', formel: '', ergebnis: '55.500 €' },
          { label: 'Steuermessbetrag', formel: '55.500 × 3,5 %', ergebnis: '1.942,50 €' },
          { label: 'Gewerbesteuer', formel: '1.942,50 × 400 %', ergebnis: '7.770 €' },
        ],
        fazit: 'Vom Gewinn (80.000 €) zieht eine Personengesellschaft zunächst den Freibetrag von 24.500 € ab — bleiben 55.500 € Gewerbeertrag. Mal der Steuermesszahl von 3,5 % ergibt das den Steuermessbetrag von 1.942,50 €. Diesen multipliziert die Gemeinde mit ihrem Hebesatz von 400 %, macht 7.770 € Gewerbesteuer. Das wirkt zunächst nach einer spürbaren Belastung — doch für Personengesellschaften ist die Rechnung damit noch nicht zu Ende: Es folgt die Anrechnung auf die Einkommensteuer. Genau diese 7.770 € sind die Gewerbesteuer, die ans örtliche Gewerbeamt fließt; was davon den Unternehmer wirtschaftlich trifft, zeigt erst der nächste Schritt mit der Anrechnung auf die Einkommensteuer.',
      },
      {
        typ: 'text',
        titel: 'Die Anrechnung auf die Einkommensteuer (§ 35 EStG)',
        html: `<p>Hier liegt die entscheidende Entlastung für <strong>Einzelunternehmer und Personengesellschafter</strong>: Die gezahlte Gewerbesteuer wird pauschal auf ihre <strong>Einkommensteuer angerechnet</strong>. Der Anrechnungsbetrag beträgt das <strong>4,0-Fache des Steuermessbetrags</strong> (§ 35 EStG) — gedeckelt auf die tatsächlich gezahlte Gewerbesteuer.</p><p>Das 4,0-Fache entspricht genau einem Hebesatz von 400 %. Die Folge: Bis zu einem Hebesatz von <strong>400 % wird die Gewerbesteuer praktisch vollständig neutralisiert</strong> — sie wird eins zu eins von der Einkommensteuer abgezogen. Erst bei höheren Hebesätzen bleibt eine echte Zusatzbelastung übrig, nämlich der Teil oberhalb der 400-%-Schwelle. Für viele Personengesellschaften ist die Gewerbesteuer damit eine weitgehend „durchlaufende" Steuer. Für <strong>Kapitalgesellschaften</strong> (GmbH, AG) gilt diese Anrechnung allerdings nicht — sie tragen die Gewerbesteuer in voller Höhe. Voraussetzung für die volle Wirkung der Anrechnung ist außerdem, dass die persönliche Einkommensteuer hoch genug ist; bei sehr geringer ESt kann ein Teil der Anrechnung ins Leere laufen. In der Praxis ist das aber selten, weil ein gewerblicher Gewinn in dieser Größenordnung ohnehin eine entsprechende Einkommensteuer auslöst.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Dieselbe Personengesellschaft inklusive Anrechnung',
        schritte: [
          { label: 'Gewerbesteuer (siehe oben)', formel: '', ergebnis: '7.770 €' },
          { label: 'ESt-Anrechnung', formel: '1.942,50 × 4,0', ergebnis: '7.770 €' },
          { label: 'effektive Belastung', formel: '7.770 − 7.770', ergebnis: '0 €' },
        ],
        fazit: 'Die Anrechnung beträgt das 4,0-Fache des Steuermessbetrags: 1.942,50 € × 4,0 = 7.770 € — exakt so viel wie die gezahlte Gewerbesteuer. Sie wird vollständig von der Einkommensteuer des Unternehmers abgezogen, sodass die effektive Belastung durch die Gewerbesteuer bei einem Hebesatz von 400 % bei null liegt. Voraussetzung ist, dass die Einkommensteuer hoch genug ist, um die Anrechnung aufzunehmen. Läge der Hebesatz höher, etwa bei 490 %, bliebe der über 400 % hinausgehende Teil als echte Belastung bestehen (hier rund 1.748 €). Für die Personengesellschaft ist die Gewerbesteuer bis 400 % also eine reine Liquiditätsfrage: Sie wird zunächst gezahlt und über die Einkommensteuererklärung wieder zurückgeholt — wirtschaftlich bleibt nichts hängen. Diese Konstruktion soll die Doppelbelastung mit Gewerbe- und Einkommensteuer vermeiden, die Einzelunternehmer und Personengesellschafter sonst träfe.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kapitalgesellschaft (GmbH): 80.000 € Gewinn, Hebesatz 400 %',
        schritte: [
          { label: 'Gewinn', formel: '', ergebnis: '80.000 €' },
          { label: 'Freibetrag', formel: 'GmbH: keiner', ergebnis: '0 €' },
          { label: 'Gewerbeertrag', formel: '', ergebnis: '80.000 €' },
          { label: 'Steuermessbetrag', formel: '80.000 × 3,5 %', ergebnis: '2.800 €' },
          { label: 'Gewerbesteuer', formel: '2.800 × 400 %', ergebnis: '11.200 €' },
          { label: 'ESt-Anrechnung', formel: 'entfällt', ergebnis: '0 €' },
        ],
        fazit: 'Eine GmbH zahlt bei gleichem Gewinn deutlich mehr: Sie hat keinen Freibetrag (voller Gewerbeertrag 80.000 €) und keine Anrechnung. Der Steuermessbetrag von 2.800 € ergibt bei 400 % Hebesatz 11.200 € Gewerbesteuer — und die bleiben in voller Höhe. Während die Personengesellschaft effektiv 0 € trägt, sind es bei der GmbH 11.200 € (14 % des Gewinns). Die Gewerbesteuer ist dabei seit 2008 nicht mehr als Betriebsausgabe abziehbar (§ 4 Abs. 5b EStG), mindert die Bemessungsgrundlage also nicht. Die Rechtsform entscheidet hier über eine erhebliche Differenz. Für die Gesamtbetrachtung einer GmbH kommt allerdings hinzu, dass deren Gewinn nur mit Körperschaftsteuer (15 %) statt mit dem persönlichen Einkommensteuertarif belastet wird — der direkte Vergleich der Rechtsformen ist deshalb komplexer als die reine Gewerbesteuer.',
      },
      {
        typ: 'tabelle',
        titel: 'Gewerbesteuer nach Hebesatz (Gewinn 80.000 €)',
        kopf: ['Hebesatz', 'Personengesellschaft (effektiv)', 'Kapitalgesellschaft (GmbH)'],
        zeilen: [
          ['300 %', '0 €', '8.400 €'],
          ['400 %', '0 €', '11.200 €'],
          ['490 %', '1.748 €', '13.720 €'],
        ],
        fussnote: 'Beispielgewinn 80.000 €, ohne Hinzurechnungen/Kürzungen, Stand 2026. Personengesellschaft: effektive Belastung NACH § 35-Anrechnung — bis Hebesatz 400 % null, darüber nur der überschießende Teil. Kapitalgesellschaft: volle Gewerbesteuer ohne Freibetrag und ohne Anrechnung. Der Hebesatz ist gemeindeabhängig (gesetzliches Minimum 200 %, Durchschnitt rund 400 %, Großstädte oft 450–490 %) und sollte für den eigenen Standort geprüft werden. Auffällig: Für die Personengesellschaft bleibt die effektive Belastung bis 400 % konstant bei null und steigt erst darüber, während die GmbH bei jedem Prozentpunkt Hebesatz mehr zahlt. Genau diese Lücke macht den Standort für Kapitalgesellschaften besonders relevant.',
      },
      {
        typ: 'statistik',
        titel: 'Gewerbesteuer in Zahlen (2026)',
        werte: [
          { label: 'Steuermesszahl', wert: '3,5 %', hinweis: 'bundeseinheitlich (§ 11 GewStG)' },
          { label: 'Freibetrag', wert: '24.500 €', hinweis: 'nur Personengesellschaft/Einzelunternehmen' },
          { label: 'Hebesatz (Minimum / Ø)', wert: '200 % / ~400 %', hinweis: 'gemeindeabhängig' },
          { label: '§ 35-Anrechnungsfaktor', wert: '4,0 ×', hinweis: 'Messbetrag; neutral bis Hebesatz 400 %' },
        ],
      },
      {
        typ: 'text',
        titel: 'Freibetrag, Hinzurechnungen und Kürzungen',
        html: `<p>Drei Größen formen den Gewerbeertrag. Der <strong>Freibetrag von 24.500 €</strong> steht nur Einzelunternehmen und Personengesellschaften zu — Kapitalgesellschaften zahlen ab dem ersten Euro. Grund ist die unterschiedliche Systematik: Bei Personengesellschaften unterliegt der Gewinn zusätzlich der Einkommensteuer des Inhabers, Freibetrag und Anrechnung gleichen das aus.</p><p><strong>Hinzurechnungen</strong> (§ 8 GewStG) erhöhen den Gewerbeertrag wieder um bestimmte Aufwendungen, die den Gewinn gemindert haben — etwa 25 % der Finanzierungszinsen sowie Anteile von Mieten und Pachten, jeweils nach einem Freibetrag von 200.000 €. Umgekehrt senken <strong>Kürzungen</strong> (§ 9 GewStG) den Ertrag, zum Beispiel um 1,2 % des Einheitswerts eigener Grundstücke. Diese Posten kann der Rechner als Summe berücksichtigen; die genaue Ermittlung im Einzelfall übernimmt die Steuerberatung. Die Gewerbesteuer selbst ist seit 2008 nicht mehr als Betriebsausgabe abziehbar (§ 4 Abs. 5b EStG). Gerade die Hinzurechnungen sorgen dafür, dass auch Betriebe mit hohem Fremdkapital oder teuren Mieten Gewerbesteuer zahlen, selbst wenn ihr Gewinn niedrig ist — ein häufig unterschätzter Effekt bei filial- oder anlagenintensiven Unternehmen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was die Gewerbesteuer bestimmt',
        punkte: [
          'Die Rechtsform — Freibetrag (24.500 €) und § 35-Anrechnung gibt es nur für Personengesellschaften/Einzelunternehmen.',
          'Der Gewinn als Ausgangsgröße, korrigiert um Hinzurechnungen (§ 8) und Kürzungen (§ 9).',
          'Die bundeseinheitliche Steuermesszahl von 3,5 % auf den (abgerundeten) Gewerbeertrag.',
          'Der gemeindeabhängige Hebesatz — Minimum 200 %, Durchschnitt rund 400 %.',
          'Bei Personengesellschaften: Die § 35-Anrechnung neutralisiert die Steuer bis Hebesatz 400 %.',
          'Freiberufler sowie Land- und Forstwirtschaft sind von der Gewerbesteuer befreit.',
          'Hinzurechnungen (Zinsen, Mieten) können auch bei niedrigem Gewinn Gewerbesteuer auslösen.',
          'Das Ergebnis ist eine Schätzung — den genauen Hebesatz bei der Gemeinde oder beim Gewerbeamt prüfen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Steuerberatung',
        text: 'Dieser Rechner bildet die Gewerbesteuer nach § 11 GewStG und § 35 EStG mit den 2026 geltenden Werten ab (Freibetrag 24.500 €, Steuermesszahl 3,5 %). Er liefert eine Orientierung und ersetzt keine Steuerberatung. Der Hebesatz variiert von Gemeinde zu Gemeinde erheblich (gesetzliches Minimum 200 %) und muss für den eigenen Standort selbst geprüft werden. Hinzurechnungen und Kürzungen sind hier nur als Summe abbildbar — ihre genaue Ermittlung ist komplex und folgt einem eigenen Katalog (§§ 8, 9 GewStG). Maßgeblich sind der Messbescheid des Finanzamts und der Gewerbesteuerbescheid der Gemeinde. Bei der konkreten Gestaltung — etwa Rechtsformwahl oder Standortfrage — hilft eine Steuerberatung. Die hier gezeigten Beispielwerte sind über die Berechnungslogik des Rechners ermittelt (Gewinn → Freibetrag → Messzahl → Hebesatz → § 35-Anrechnung) und auf ganze Euro gerundet; reale Bescheide können durch Hinzurechnungen und Kürzungen abweichen.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Hebesatz und Rechtsform als Stellschrauben',
        text: 'Für Einzelunternehmer und Personengesellschaften ist die Gewerbesteuer dank der § 35-Anrechnung bei Hebesätzen bis 400 % oft kaum spürbar — sie wird nahezu vollständig auf die Einkommensteuer angerechnet. Wirklich ins Gewicht fällt sie erst bei hohen Hebesätzen über 400 %, wie sie viele Großstädte verlangen — und auch dann nur mit dem Teil oberhalb der 400-%-Schwelle. Wer ortsungebunden gründet, kann den Hebesatz daher in die Standortwahl einbeziehen: Zwischen einer Gemeinde mit 250 % und einer mit 490 % liegen bei gleichem Gewinn schnell vierstellige Beträge pro Jahr. Für Kapitalgesellschaften ohne Anrechnung wiegt der Standort sogar noch schwerer. Wichtig bleibt aber: Der Sitz muss der tatsächlichen Geschäftstätigkeit entsprechen — eine reine Briefkastenadresse in einer Niedrig-Hebesatz-Gemeinde erkennt das Finanzamt nicht an.',
      },
    ],
    quellen: [
      { titel: '§ 11 GewStG — Steuermesszahl und Steuermessbetrag', url: 'https://www.gesetze-im-internet.de/gewstg/__11.html', hinweis: 'Steuermesszahl 3,5 %; Freibetrag 24.500 € für Personengesellschaften/Einzelunternehmen. Stand 2026.' },
      { titel: '§ 35 EStG — Steuerermäßigung bei Einkünften aus Gewerbebetrieb', url: 'https://www.gesetze-im-internet.de/estg/__35.html', hinweis: 'Anrechnung der Gewerbesteuer auf die Einkommensteuer (4,0-Faches des Messbetrags).' },
      { titel: '§ 16 GewStG — Hebesatz', url: 'https://www.gesetze-im-internet.de/gewstg/__16.html', hinweis: 'Festsetzung des Hebesatzes durch die Gemeinde; gesetzliches Minimum 200 %.' },
    ],
  },
  {
    slug: 'einkommensteuer-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Einkommensteuer-Rechner',
    beschreibung: 'Einkommensteuer berechnen: Grundtabelle, Splitting, Soli, Kirchensteuer und Grenzsteuersatz nach § 32a EStG.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Einkommensteuer-Rechner 2026 — § 32a EStG',
    metaDescription: 'Einkommensteuer 2026 kostenlos berechnen: Grundtabelle oder Splitting, Soli, Kirchensteuer, Grenz- und Durchschnittssteuersatz — mit KI-Erklärung.',
    keywords: ['einkommensteuer rechner', 'einkommensteuer berechnen', 'est rechner', '32a estg', 'einkommensteuer 2026', 'einkommensteuer tabelle', 'grenzsteuersatz rechner', 'durchschnittssteuersatz', 'einkommensteuer splitting', 'grundtabelle'],
    icon: '📋',
    // W187: vorher „Mit Splitting (Paar mit zvE 50k): nur 5.700 € — Splitting-Vorteil ca. 4.848 €“ ohne Bedingung; 4.848 € gilt nur für Alleinverdiener
    beispiel: '50.000 € zvE, Einzelveranlagung 2026: Einkommensteuer 10.548 €, Grenzsteuersatz ca. 35,1 %, Durchschnittssteuersatz 21,1 %. Mit Splitting (Paar mit gemeinsamem zvE 50.000 €): 5.700 € — Splitting-Vorteil 4.848 € bei Alleinverdiener (ein Partner verdient die 50.000 € allein); verdienen beide je 25.000 €, ist der Vorteil 0 €.',
    faq: [
      {
        frage: 'Wie hoch ist der Grundfreibetrag 2026?',
        antwort: 'Der Grundfreibetrag beträgt 2026 12.348 € für Alleinstehende und 24.696 € für Verheiratete mit Zusammenveranlagung. Einkommen bis zu diesem Betrag bleibt steuerfrei — es sichert das steuerliche Existenzminimum.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Grenz- und Durchschnittssteuersatz?',
        antwort: 'Der Grenzsteuersatz gibt an, wie stark der nächste verdiente Euro besteuert wird — relevant für Gehaltserhöhungen oder Sonderzahlungen. Der Durchschnittssteuersatz ist die Gesamtsteuer geteilt durch das zvE und zeigt die tatsächliche Belastung. Bei 50.000 € zvE beträgt der Grenzsteuersatz ca. 35,1 %, der Durchschnittssteuersatz ca. 21,1 %.',
      },
      {
        frage: 'Wie funktioniert das Splittingverfahren?',
        antwort: 'Bei Zusammenveranlagung wird das gemeinsame zu versteuernde Einkommen der Ehepartner halbiert, die Einkommensteuer auf die Hälfte berechnet und das Ergebnis verdoppelt. Dadurch wird der progressive Tarif „geglättet". Der Splittingvorteil ist am größten bei großen Gehaltsunterschieden — bei gleich hohen Einkommen gibt es keinen Vorteil.',
      },
      {
        frage: 'Wann fällt der Solidaritätszuschlag an?',
        // W187: vorher „etwa 73.000 € zvE“ (ESt(73.000) = 19.524 €)
        antwort: 'Der Soli beträgt 5,5 % der Einkommensteuer, aber erst, wenn die Jahres-ESt 20.350 € (2026, Einzelveranlagung) bzw. 40.700 € (Splitting) übersteigt. Das entspricht etwa 75.000 € zvE bei Einzelveranlagung (die Einkommensteuer erreicht 20.350 € bei 74.966 € zvE). Für ca. 90 % der Steuerzahler ist der Soli seit 2021 abgeschafft.',
      },
      {
        frage: 'Was ist das zu versteuernde Einkommen (zvE)?',
        antwort: 'Das zvE ist die Basis für die Einkommensteuer. Es entsteht nach Abzug von Werbungskosten, Sonderausgaben, außergewöhnlichen Belastungen und Freibeträgen vom Gesamteinkommen. Es ist also deutlich niedriger als das Bruttogehalt. Im Elster-Bescheid finden Sie den Wert unter „zu versteuerndes Einkommen".',
      },
      {
        frage: 'Wie hoch ist der Spitzensteuersatz 2026?',
        // W187: vorher 66.761 € / 133.522 € (Tarif 2024); § 32a Abs. 1 Nr. 4 EStG ab VZ 2026: ab 69.879 €
        antwort: 'Der Spitzensteuersatz von 42 % gilt ab einem zvE von 69.879 € (Einzelveranlagung) bzw. 139.758 € (Splitting). Ab 277.826 € (Einzelveranlagung) bzw. 555.652 € (Splitting) greift zusätzlich die sogenannte „Reichensteuer" mit 45 %.',
      },
    ],
    affiliate: [
      { programId: 'wiso', context: 'einkommensteuer' },
      { programId: 'smartsteuer', context: 'einkommensteuer' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was das zu versteuernde Einkommen ist',
        html: `<p>Die Einkommensteuer bemisst sich nicht am Bruttoeinkommen, sondern am <strong>zu versteuernden Einkommen (zvE)</strong> — also dem, was nach Abzug von Werbungskosten, Sonderausgaben, außergewöhnlichen Belastungen und Freibeträgen übrig bleibt. Dieser Rechner setzt direkt am zvE an und wendet darauf den <strong>Einkommensteuertarif nach § 32a EStG</strong> an, um die Jahres-Einkommensteuer zu ermitteln.</p><p>Der Tarif ist <strong>progressiv</strong> und in fünf Zonen aufgebaut. Bis zum <strong>Grundfreibetrag von 12.348 Euro</strong> (Stand 2026) fällt gar keine Steuer an — diese erste Zone ist die Nullzone. Darüber steigt der Steuersatz: zunächst der Eingangssteuersatz von 14 Prozent, der innerhalb der nächsten Zonen bis auf 42 Prozent klettert, und für sehr hohe Einkommen schließlich 45 Prozent. Wichtig dabei: Der höhere Satz gilt immer nur für den Teil des Einkommens in der jeweiligen Zone, nicht rückwirkend für alles. Eingegeben wird also das fertige zvE; ob man zusätzlich Solidaritätszuschlag und Kirchensteuer berücksichtigt und ob einzeln oder mit Ehegattensplitting veranlagt wird, lässt sich im Rechner einstellen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Die fünf Tarifzonen 2026 (§ 32a EStG)',
        kopf: ['Zone', 'zvE-Bereich', 'Grenzsteuersatz'],
        zeilen: [
          ['1 — Nullzone', 'bis 12.348 €', '0 %'],
          ['2 — Progressionszone I', '12.349 – 17.799 €', '14 → 24 %'],
          ['3 — Progressionszone II', '17.800 – 69.878 €', '24 → 42 %'],
          ['4 — Proportionalzone', '69.879 – 277.825 €', '42 %'],
          ['5 — „Reichensteuer"', 'ab 277.826 €', '45 %'],
        ],
        fussnote: 'Tarifzonen für das zu versteuernde Einkommen nach § 32a EStG, Stand 2026 (Grundfreibetrag 12.348 €), exakt wie im Rechner hinterlegt. „Grenzsteuersatz" meint den Satz auf den jeweils nächsten Euro: In den Zonen 2 und 3 steigt er gleitend an, in Zone 4 bleibt er konstant bei 42 Prozent. Maßgeblich für die eigene Steuer ist die amtliche Berechnung des Finanzamts; dieser Rechner bildet den Tarif nach. Die Zonengrenzen werden regelmäßig an die Inflation angepasst (zuletzt der Grundfreibetrag von 12.096 € in 2025 auf 12.348 € in 2026), weshalb es auf den jeweils aktuellen Jahresstand ankommt.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Einkommensteuer für 40.000 € zvE (Zone 3)',
        schritte: [
          { label: 'zu versteuerndes Einkommen', formel: '', ergebnis: '40.000 €' },
          { label: 'Zone', formel: '17.800 – 69.878 €', ergebnis: 'Zone 3' },
          { label: 'Zwischenwert z', formel: '(40.000 − 17.799) ÷ 10.000', ergebnis: '2,2201' },
          { label: 'Tarifformel', formel: '(173,10 · z + 2.397) · z + 1.034,87', ergebnis: '' },
          { label: 'Einkommensteuer', formel: 'abgerundet auf volle Euro', ergebnis: '7.209 €' },
        ],
        // W187: vorher „rund 35 Prozent“ (40.000 € zvE: 31,7 %)
        fazit: 'Ein zu versteuerndes Einkommen von 40.000 Euro fällt in Zone 3. Der Tarif rechnet hier mit einem Polynom: Aus der Differenz zum Zonenbeginn (40.000 − 17.799 = 22.201) wird der Zwischenwert z = 2,2201 gebildet und in die Formel (173,10 · z + 2.397) · z + 1.034,87 eingesetzt. Das ergibt rund 7.210 Euro, abgerundet auf volle Euro 7.209 Euro Einkommensteuer. Das entspricht einem Durchschnittssteuersatz von etwa 18 Prozent — deutlich weniger als der Grenzsteuersatz, der an dieser Stelle bereits bei rund 32 Prozent liegt. Genau diese Lücke zwischen Durchschnitt und Grenze ist der Kern der Progression. Die Polynom-Koeffizienten der Zonen 2 und 3 sind im Gesetz so gewählt, dass der Grenzsteuersatz gleitend ansteigt — anders als bei einem Stufentarif gibt es also keine harten Sprünge an den Zonengrenzen.',
      },
      {
        typ: 'text',
        titel: 'Grenzsteuersatz und Durchschnittssteuersatz',
        // W187: vorher „Grenzsatz aber bei rund 35 Prozent“ (40.000 € zvE: 31,7 %)
        html: `<p>Zwei Sätze werden oft verwechselt. Der <strong>Durchschnittssteuersatz</strong> ist die gesamte Steuer geteilt durch das zvE — er sagt, welcher Anteil des Einkommens insgesamt als Steuer abfließt. Der <strong>Grenzsteuersatz</strong> dagegen ist der Satz auf den <strong>nächsten verdienten Euro</strong>. Im Beispiel der 40.000 Euro liegt der Durchschnitt bei 18 Prozent, der Grenzsatz aber bei rund 32 Prozent.</p><p>Diese Unterscheidung räumt mit einem verbreiteten Irrtum auf: Eine Gehaltserhöhung wird nie so besteuert, dass netto weniger übrig bleibt. Versteuert wird zusätzliches Einkommen mit dem Grenzsteuersatz, also nur der draufkommende Teil — der Rest bleibt unberührt. Wie sich Grenz- und Durchschnittssatz über den gesamten Einkommensverlauf entwickeln, zeigt im Detail der <strong>Steuerprogressions-Rechner</strong>; dieser hier konzentriert sich auf die Jahres-Einkommensteuer selbst. Der Eingangssteuersatz von 14 Prozent gilt direkt oberhalb des Grundfreibetrags, der höchste Grenzsteuersatz von 45 Prozent erst für Einkommensteile über 277.825 Euro — dazwischen liegt ein langer, gleitender Anstieg.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Einkommensteuer für 90.000 € zvE (Zone 4)',
        schritte: [
          { label: 'zu versteuerndes Einkommen', formel: '', ergebnis: '90.000 €' },
          { label: 'Zone', formel: '69.879 – 277.825 €', ergebnis: 'Zone 4 (42 %)' },
          { label: 'Tarifformel', formel: '0,42 · 90.000 − 11.135,63', ergebnis: '' },
          { label: 'Einkommensteuer', formel: 'abgerundet', ergebnis: '26.664 €' },
          { label: 'Durchschnittssteuersatz', formel: '26.664 ÷ 90.000', ergebnis: '≈ 29,6 %' },
        ],
        fazit: 'Ab einem zvE von 69.879 Euro gilt der Spitzensteuersatz von 42 Prozent auf jeden weiteren Euro — die Zone 4 ist deshalb eine einfache Gerade: Einkommensteuer = 0,42 × zvE − 11.135,63. Für 90.000 Euro ergibt das 26.664 Euro. Obwohl der Grenzsteuersatz hier bereits 42 Prozent beträgt, liegt der Durchschnittssteuersatz mit rund 29,6 Prozent klar darunter — weil die niedrigeren Zonen darunter weiterhin mit ihren geringeren Sätzen mitgerechnet werden. Erst bei sehr hohen Einkommen ab 277.826 Euro greift die fünfte Zone mit 45 Prozent, umgangssprachlich „Reichensteuer" genannt. Dass Zone 4 eine Gerade ist, macht die Rechnung dort besonders einfach — der konstante Faktor 11.135,63 verrechnet rückwirkend die niedrigeren Sätze der darunterliegenden Zonen.',
      },
      {
        typ: 'text',
        titel: 'Vom Bruttoeinkommen zum zvE',
        html: `<p>Dieser Rechner beginnt beim zu versteuernden Einkommen — doch wie kommt man dorthin? Vom <strong>Bruttoeinkommen</strong> werden zunächst die <strong>Werbungskosten</strong> abgezogen, mindestens aber der Arbeitnehmer-Pauschbetrag von <strong>1.230 Euro</strong> (§ 9a EStG). Dann folgen <strong>Sonderausgaben</strong> (etwa Vorsorgeaufwendungen, mindestens die Pauschale von 36 Euro nach § 10c EStG), außergewöhnliche Belastungen und gegebenenfalls Freibeträge.</p><p>Was übrig bleibt, ist das zvE — die Bemessungsgrundlage für den Tarif. Bei Arbeitnehmern kommen im Alltag noch die <strong>Sozialversicherungsbeiträge</strong> hinzu, die der Arbeitgeber direkt abführt; das berücksichtigt dieser reine Tarif-Rechner bewusst nicht. Wer vom Brutto-Monatslohn auf das tatsächliche Netto inklusive Sozialabgaben kommen möchte, ist beim <strong>Brutto-Netto-Rechner</strong> besser aufgehoben. Dieser Rechner zeigt isoliert, was der Einkommensteuertarif aus einem gegebenen zvE macht — nicht mehr und nicht weniger. Das macht ihn vor allem nützlich, wenn das zvE bereits feststeht (etwa aus dem letzten Steuerbescheid) und man die Steuerwirkung einer Änderung schnell überschlagen möchte.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Beispiel: zvE und zugehörige Einkommensteuer 2026',
        kopf: ['zu versteuerndes Einkommen', 'Einkommensteuer', 'Durchschnittssatz'],
        zeilen: [
          ['15.000 €', '435 €', '2,9 %'],
          // W187: vorher 7,8 % (1.570 ÷ 20.000 = 7,85 % → 7,9 %)
          ['20.000 €', '1.570 €', '7,9 %'],
          ['30.000 €', '4.217 €', '14,1 %'],
          ['40.000 €', '7.209 €', '18,0 %'],
          ['60.000 €', '14.233 €', '23,7 %'],
          ['90.000 €', '26.664 €', '29,6 %'],
          ['150.000 €', '51.864 €', '34,6 %'],
        ],
        fussnote: 'Grundtarif (Einzelveranlagung) nach § 32a EStG 2026, Werte vom Rechner berechnet und auf volle Euro abgerundet. Gut erkennbar: Der Durchschnittssteuersatz steigt mit dem Einkommen kontinuierlich an, bleibt aber stets deutlich unter dem Grenzsteuersatz. Solidaritätszuschlag und Kirchensteuer sind hier nicht enthalten; der Soli fällt erst oberhalb der Freigrenze an. Maßgeblich ist immer der Steuerbescheid des Finanzamts. Beim Ehegattensplitting fällt die Steuer auf dasselbe gemeinsame zvE niedriger aus, weil der Tarif dort auf das halbierte Einkommen angewendet wird.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Splitting für Ehepaare (zvE 80.000 €)',
        schritte: [
          { label: 'gemeinsames zvE', formel: '', ergebnis: '80.000 €' },
          { label: 'halbiert', formel: '80.000 ÷ 2', ergebnis: '40.000 €' },
          { label: 'ESt auf 40.000 €', formel: '', ergebnis: '7.209 €' },
          { label: 'verdoppelt (Splitting)', formel: '7.209 × 2', ergebnis: '14.418 €' },
          { label: 'zum Vergleich: einzeln auf 80.000 €', formel: '', ergebnis: '22.464 €' },
        ],
        fazit: 'Bei zusammenveranlagten Ehepaaren und eingetragenen Lebenspartnerschaften gilt das Ehegattensplitting: Das gemeinsame zvE wird halbiert, auf die Hälfte der Tarif angewendet und das Ergebnis verdoppelt. Bei 80.000 Euro gemeinsamem zvE rechnet man also die Steuer auf 40.000 Euro (7.209 Euro) und verdoppelt sie zu 14.418 Euro. Müsste eine einzelne Person dieselben 80.000 Euro allein versteuern, wären es 22.464 Euro — der Splittingvorteil beträgt hier also rund 8.000 Euro. Er ist umso größer, je unterschiedlicher die Einkommen der Partner sind. Verdienen beide gleich viel, bringt das Splitting dagegen keinen Vorteil, weil die Halbierung dann nichts an der Zonenzuordnung ändert. Die Details und Sonderfälle rechnet der Splitting-Rechner aus.',
      },
      {
        typ: 'text',
        titel: 'Was den Tarif beeinflusst',
        html: `<p>Für die reine Einkommensteuer zählt am Ende nur eine Größe: das <strong>zu versteuernde Einkommen</strong>. Alles, was dieses zvE senkt, senkt auch die Steuer — höhere Werbungskosten, abziehbare Sonderausgaben wie Altersvorsorge- oder Spendenbeiträge, außergewöhnliche Belastungen oder Freibeträge etwa für Kinder. Alles, was es erhöht, treibt die Steuer nach oben, wegen der Progression in den oberen Zonen sogar überproportional.</p><p>Neben dem Tarif selbst kommen je nach Fall noch <strong>Zuschläge</strong> hinzu: der Solidaritätszuschlag (nur oberhalb einer Freigrenze) und die Kirchensteuer (8 oder 9 Prozent der Einkommensteuer, je nach Bundesland). Diese sind nicht Teil des Grundtarifs, erhöhen aber die Gesamtbelastung. Der Veranlagungsstatus — einzeln oder mit Ehegattensplitting — entscheidet zusätzlich, wie der Tarif angewendet wird. Wer seine konkrete Steuer verbindlich wissen will, nutzt den amtlichen Rechner oder eine Steuerberatung. Spürbar entlasten lässt sich das zvE vor allem durch tatsächlich höhere Werbungskosten oder Vorsorgeaufwendungen, die über die Pauschbeträge hinausgehen — hier lohnt sich das Sammeln von Belegen für die Steuererklärung.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was ins zu versteuernde Einkommen einfließt',
        punkte: [
          'Alle steuerpflichtigen Einkünfte (Arbeit, Selbstständigkeit, Vermietung, Kapital nach Sparer-Pauschbetrag).',
          'Werbungskosten abziehen — mindestens den Pauschbetrag von 1.230 € (§ 9a EStG).',
          'Sonderausgaben berücksichtigen (Vorsorge, Spenden u. a.), mindestens 36 € Pauschale.',
          'Außergewöhnliche Belastungen und Freibeträge (z. B. Kinderfreibeträge) prüfen.',
          'Den Veranlagungsstatus wählen: einzeln oder Ehegattensplitting.',
          'Den aktuellen Jahresstand beachten — Grundfreibetrag und Zonengrenzen ändern sich jährlich.',
          'Das Ergebnis als Schätzung verstehen — der Steuerbescheid des Finanzamts ist maßgeblich.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Steuerberatung',
        text: 'Die Berechnung beruht auf dem Einkommensteuertarif § 32a EStG mit den ab 2026 geltenden Werten (Grundfreibetrag 12.348 Euro). Sie liefert eine Orientierung, keine verbindliche Steuerfestsetzung und keine Steuerberatung. Tatsächlich hängt die Steuer von vielen individuellen Faktoren ab, die hier nicht abgebildet sind; Solidaritätszuschlag und Kirchensteuer kommen je nach Fall hinzu. Die amtliche, kostenlose Berechnung bietet der BMF-Steuerrechner unter bmf-steuerrechner.de. Für die persönliche Steuererklärung und steuerliche Gestaltung ist eine Steuerberaterin, ein Steuerberater oder ein Lohnsteuerhilfeverein die richtige Adresse. Maßgeblich ist am Ende immer der Bescheid des Finanzamts.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Nur der Teil über dem Grundfreibetrag zählt',
        text: 'Eine beruhigende Klarstellung gegen einen häufigen Irrtum: Es wird nie das gesamte Einkommen mit dem höchsten Satz besteuert. Bis zum Grundfreibetrag (12.348 Euro) bleibt alles steuerfrei, und jede höhere Tarifzone gilt nur für den Einkommensteil, der in sie hineinreicht. Eine Gehaltserhöhung wird deshalb immer nur mit dem Grenzsteuersatz auf den zusätzlichen Betrag belastet — unterm Strich bleibt von jedem Euro mehr also stets ein spürbarer Teil übrig. Der Schritt in eine höhere Tarifzone kostet niemals netto Geld: Selbst im Spitzensatz nimmt die Einkommensteuer von einem zusätzlichen Euro zvE höchstens 42 Cent (ab 277.826 €: 45 Cent). Mit Solidaritätszuschlag — in seiner Milderungszone zwischen rund 75.000 und 117.000 € zvE 11,9 % der Mehrsteuer —, Kirchensteuer und bei Arbeitnehmern Sozialabgaben kann die Belastung des zusätzlichen Euros aber bei rund der Hälfte oder darüber liegen.',
        // W187: vorher „von einem Bruttozuwachs bleibt selbst im Spitzensatz noch deutlich mehr als die Hälfte übrig“ (Soli-Milderungszone 42 % × 1,119 ≈ 47 %, mit 9 % KiSt ≈ 51 %)
      },
    ],
    quellen: [
      { titel: '§ 32a EStG — Einkommensteuertarif', url: 'https://www.gesetze-im-internet.de/estg/__32a.html', hinweis: 'Gesetzlicher Tarif mit fünf Zonen; Grundfreibetrag und Zonengrenzen, Stand 2026.' },
      { titel: '§ 9a EStG — Arbeitnehmer-Pauschbetrag', url: 'https://www.gesetze-im-internet.de/estg/__9a.html', hinweis: 'Werbungskosten-Pauschbetrag 1.230 € pro Jahr.' },
      { titel: 'BMF — amtlicher Steuerrechner', url: 'https://www.bmf-steuerrechner.de', hinweis: 'Offizielle, kostenlose Berechnung von Lohn- und Einkommensteuer.' },
    ],
  },
  {
    slug: 'steuerklassen-vergleich-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Steuerklassen-Vergleich-Rechner',
    beschreibung: 'III/V, IV/IV oder IV/IV mit Faktor: Netto im Monat und die Nachzahlung oder Erstattung bei der Steuererklärung im Vergleich.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Steuerklassenvergleich 2026 — III/V vs. IV/IV',
    metaDescription: 'Steuerklassen für Ehepaare kostenlos vergleichen: III/V, IV/IV und IV/IV mit Faktor. Mit Netto im Monat und Nachzahlung bei der Steuererklärung.',
    keywords: ['steuerklassen vergleich', 'steuerklasse 3 5', 'steuerklasse 4 4 faktor', 'steuerklasse ehepaar', 'faktorverfahren', 'steuerklasse wechseln', 'steuerklasse optimieren', 'beste steuerklasse ehepaar', 'iii v oder iv iv'],
    icon: '⚖️',
    // Zahlen aus der Lib (PAP 2026, kinderlos, außerhalb Sachsens), geprüft in scripts/verify-beispielwerte.ts.
    beispiel: 'Paar mit 50.000 € + 25.000 € Brutto/Jahr (2026, ohne Kirchensteuer, ohne Kinder): III/V ergibt ca. 4.331 € Haushaltsnetto/Monat, aber rund 973 € Nachzahlung bei der Veranlagung. IV/IV mit Faktor (0,957): ca. 4.250 €/Monat, der Ausgleich am Jahresende liegt bei rund 1 €. IV/IV ohne Faktor: ca. 4.221 €/Monat und rund 345 € Erstattung. Die Jahressteuer (7.694 €) ist in allen Fällen gleich.',
    faq: [
      {
        frage: 'Welche Steuerklassen-Kombination ist für uns am besten?',
        antwort: 'Auf das Jahr gesehen keine: Die Einkommensteuer ist in jeder Kombination gleich, es geht nur um das Geld im Monat. Bei zusammen 50.000 bis 140.000 € brutto bringt bis etwa 60:40 IV/IV mit Faktor am meisten, bei größerem Abstand III/V. Bei zusammen 160.000 € und mehr liegt III/V schon bei fast gleichen Gehältern vorn. Das höhere Monatsnetto bei III/V holt sich das Finanzamt aber meist als Nachzahlung zurück. Wer am Jahresende keinen Ausgleich will, nimmt IV/IV mit Faktor, egal wie weit die Gehälter auseinanderliegen.',
      },
      {
        frage: 'Was ist das Faktorverfahren (IV/IV mit Faktor)?',
        antwort: 'Beide Partner sind in Klasse IV, ihre Lohnsteuer wird aber mit einem Faktor unter 1 multipliziert (voraussichtliche Splittingsteuer ÷ Summe der Lohnsteuer in IV/IV, auf drei Nachkommastellen abgeschnitten, § 39f EStG). Die einbehaltene Lohnsteuer entspricht dann fast genau der Jahressteuer, Nachzahlung oder Erstattung bleiben klein. Den Faktor beantragen beide zusammen beim Finanzamt. Er gilt bis zum Ende des folgenden Jahres und muss danach neu beantragt werden. Wie bei III/V ist die Steuererklärung Pflicht (§ 46 Abs. 2 Nr. 3a EStG). Hat nur einer Arbeitslohn, gibt es keinen Faktor.',
      },
      {
        frage: 'Hat die Steuerklasse Einfluss auf Elterngeld, Arbeitslosengeld und Krankengeld?',
        antwort: 'Ja, aber jede Leistung hat eigene Regeln. Elterngeld: Es zählt die Klasse, die im Bemessungszeitraum am längsten gegolten hat (§ 2c Abs. 3 BEEG). Das sind meist die zwölf Monate vor dem Mutterschutz, daher die Faustregel „sieben Monate vorher wechseln“. Arbeitslosengeld: Es zählt die Klasse vom 1. Januar des Jahres, in dem der Anspruch entsteht. Ein Tausch danach zählt nur, wenn die neuen Klassen zum Verhältnis der Löhne passen oder das Arbeitslosengeld senken (§ 153 Abs. 2 und 3 SGB III). Krankengeld: höchstens 90 % des Nettos aus dem letzten abgerechneten Monat vor der Krankheit (§ 47 SGB V). Kurzarbeitergeld: die Klasse im jeweiligen Monat.',
      },
      {
        frage: 'Wie oft kann man die Steuerklasse wechseln?',
        antwort: 'So oft Sie wollen, seit 2020 auch mehrmals im Jahr. Den „Antrag auf Steuerklassenwechsel bei Ehegatten/Lebenspartnern“ stellen beide zusammen beim Finanzamt, auf dem amtlichen Vordruck oder online über Mein ELSTER. Für den Weg zurück von III/V zu IV/IV genügt der Antrag eines Partners (§ 38b Abs. 3 EStG). Die neue Klasse gilt ab dem Monat nach dem Antrag. Soll sie noch im laufenden Jahr gelten, muss der Antrag bis zum 30. November gestellt sein (§ 39 Abs. 6 EStG).',
      },
      {
        frage: 'Welche Steuerklasse bei großem Gehaltsunterschied?',
        antwort: 'Im Monat bringt III/V dann am meisten. Beispiel 80.000 € und 20.000 € brutto (2026, kinderlos): mit III/V zusammen 5.669 € netto im Monat, mit IV/IV und Faktor 5.487 €. Dafür kommt bei III/V eine Nachzahlung von rund 2.194 €, beim Faktor sind es rund 4 €. Übers Jahr bleibt also dasselbe. III/V passt, wenn Sie das Geld im Monat brauchen und die Nachzahlung zurücklegen können.',
      },
      {
        frage: 'Muss ich bei III/V eine Steuererklärung abgeben?',
        antwort: 'Ja. Bei III/V ist sie Pflicht, wenn beide im selben Jahr Arbeitslohn hatten, ebenso bei IV/IV mit Faktor (§ 46 Abs. 2 Nr. 3a EStG). Bei IV/IV ohne Faktor ist sie nur in bestimmten Fällen Pflicht, lohnt sich aber oft, weil meist eine Erstattung herauskommt. Ist die Nachzahlung hoch, kann das Finanzamt für das nächste Jahr vierteljährliche Vorauszahlungen festsetzen, ab 400 € im Jahr (§ 37 Abs. 5 EStG).',
      },
      {
        frage: 'Werden die Steuerklassen III und V abgeschafft?',
        antwort: 'Beschlossen ist das nicht. Nach einem Referentenentwurf des Bundesfinanzministeriums vom 10. November 2026 sollen die Klassen III und V zum 1. Januar 2030 in die Klasse IV mit Faktor übergehen. Das Ministerium hat den Entwurf noch nicht veröffentlicht; der Inhalt ist aus einer Zusammenfassung der Wirtschaftsprüfer von KPMG bekannt (Stand Dezember 2026). Kabinett, Bundestag und Bundesrat müssten noch zustimmen, und 2024 wurde dasselbe Vorhaben auf diesem Weg gestrichen. Bis dahin gelten III und V unverändert. An der Höhe der Jahressteuer würde sich dadurch nichts ändern.',
      },
    ],
    affiliate: { programId: 'wiso', context: 'steuerklassen' },
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was Steuerklassen sind und wofür sie dienen',
        html: `<p>Die <strong>Steuerklasse</strong> (Lohnsteuerklasse, § 38b EStG) steuert nur eines: <strong>wie viel Lohnsteuer der Arbeitgeber Monat für Monat vom Bruttolohn einbehält</strong>. Sie ist eine Vorauszahlung auf die Einkommensteuer — nicht die Steuer selbst. Es gibt sechs Klassen (I bis VI), die sich nach Familienstand und Zahl der Beschäftigungen richten.</p><p>Für Arbeitnehmer ohne Besonderheiten gilt Klasse I, für Alleinerziehende II, für Verheiratete die Kombinationen III/V oder IV/IV, und Klasse VI greift für den zweiten Job. Für Ehepaare und eingetragene Lebenspartner ist die Wahl zwischen den Kombinationen <strong>III/V</strong>, <strong>V/III</strong>, <strong>IV/IV</strong> und <strong>IV/IV mit Faktor</strong> relevant — genau diese vergleicht der Rechner. Eingegeben werden die beiden Bruttojahresgehälter; daraus berechnet der Rechner für jede Kombination das monatliche Haushaltsnetto und die Nachzahlung oder Erstattung, die bei der Steuererklärung folgt.</p><p>Entscheidend ist dabei: Die Klasse verschiebt nur den Zeitpunkt der Zahlung über das Jahr, nicht die Höhe der am Ende geschuldeten Steuer. Wer das verinnerlicht, vermeidet den verbreitetsten Steuer-Irrtum überhaupt — dass sich mit der richtigen Klasse „Steuern sparen" ließe.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Wichtig: Klassenwahl ist Liquidität, keine Steuerersparnis',
        text: 'Vorweg das Wichtigste: Die Steuerklasse ändert nicht, wie viel Steuer Sie insgesamt zahlen — sie verteilt nur den Lohnsteuerabzug über das Jahr. Die endgültige Jahressteuer steht erst bei der Veranlagung fest und ist für ein Ehepaar immer der Splittingbetrag, unabhängig von der gewählten Klassenkombination. Wer durch III/V monatlich mehr Netto hat, zahlt die Differenz meist als Nachzahlung zurück; wer zu viel einbehalten lässt, bekommt sie erstattet. Eine Steuerersparnis durch die richtige Klassenwahl gibt es also nicht — wohl aber einen Unterschied bei der monatlichen Liquidität und bei Lohnersatzleistungen wie dem Elterngeld. Diesen Unterschied sollte man kennen, bevor man sich vom „höchsten Netto" einer Kombination blenden lässt.',
      },
      {
        typ: 'vergleich',
        titel: 'III/V vs. IV/IV mit Faktor (Paar 50.000 € + 25.000 € brutto)',
        spalteA: 'III/V',
        spalteB: 'IV/IV mit Faktor',
        zeilen: [
          { kriterium: 'Netto Hauptverdiener (50.000 €)', a: '≈ 3.026 €/Mon', b: '≈ 2.719 €/Mon' },
          { kriterium: 'Netto Zweitverdiener (25.000 €)', a: '≈ 1.304 €/Mon', b: '≈ 1.530 €/Mon' },
          { kriterium: 'Haushaltsnetto gesamt', a: '≈ 4.331 €/Mon', b: '≈ 4.250 €/Mon' },
          { kriterium: 'Bei der Veranlagung', a: 'rund 973 € Nachzahlung', b: 'rund 1 € Nachzahlung' },
          { kriterium: 'Steuererklärung', a: 'Pflicht (§ 46 EStG)', b: 'Pflicht (§ 46 EStG)' },
        ],
      },
      {
        typ: 'text',
        titel: 'Wann III/V sinnvoll ist — und das Nachzahlungsrisiko',
        html: `<p>Die Kombination <strong>III/V</strong> lohnt sich, wenn die Einkommen <strong>stark unterschiedlich</strong> sind — als Faustregel ab einem Verhältnis von etwa 60:40. Der Hauptverdiener wählt Klasse III (doppelter Grundfreibetrag, niedriger Abzug), der andere Klasse V (ohne Grundfreibetrag, hoher Abzug). Das Ergebnis ist spürbar mehr monatliches Haushaltsnetto. Verdient der zweite Partner mehr, gilt spiegelbildlich die Variante V/III.</p><p>Der Haken: Bei III/V wird über das Jahr oft <strong>zu wenig Lohnsteuer</strong> einbehalten, sodass bei der Steuererklärung eine <strong>Nachzahlung</strong> droht. Deshalb ist die Steuererklärung bei III/V verpflichtend (§ 46 Abs. 2 Nr. 3a EStG). Ist die Nachzahlung hoch, kann das Finanzamt außerdem <strong>Vorauszahlungen</strong> für das nächste Jahr festsetzen, ab 400 € im Jahr (§ 37 Abs. 5 EStG). Dann ist der monatliche Vorteil weg. Wer die Nachzahlung vermeiden und trotzdem fair verteilen möchte, ist mit dem Faktorverfahren besser bedient. Der Partner in Klasse V empfindet seinen hohen Abzug zudem oft als demotivierend, obwohl er rechnerisch nur die Vorauszahlung des Paares trägt. Wichtig außerdem: Bei Lohnersatzleistungen wie dem Elterngeld wirkt die Klasse auf die Höhe der Leistung, mit eigenen Regeln je Leistung (siehe unten).</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'IV/IV ohne Faktor vs. IV/IV mit Faktor',
        spalteA: 'IV/IV (ohne Faktor)',
        spalteB: 'IV/IV mit Faktor',
        zeilen: [
          { kriterium: 'Lohnsteuer je Partner', a: 'wie eine alleinstehende Person (Grundtarif)', b: 'mit einem Faktor unter 1 anteilig gesenkt' },
          { kriterium: 'Splittingvorteil wirkt', a: 'erst bei der Veranlagung', b: 'bereits monatlich' },
          { kriterium: 'Ergebnis am Jahresende', a: 'meist eine Erstattung', b: 'fast genau, kaum Ausgleich' },
          { kriterium: 'Beantragung', a: 'Standard, nichts zu tun', b: 'beide beim Finanzamt, gilt bis Ende des Folgejahres' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Die sechs Steuerklassen im Überblick (§ 38b EStG)',
        kopf: ['Klasse', 'Für wen', 'Grundfreibetrag'],
        zeilen: [
          ['I', 'Ledige, Geschiedene, dauernd getrennt Lebende; Verwitwete ab dem zweiten Jahr nach dem Todesjahr', 'einfach'],
          ['II', 'Alleinerziehende (mit Entlastungsbetrag)', 'einfach + Entlastung'],
          ['III', 'Verheiratete, wenn der Partner V hat; Verwitwete bis zum Ende des Jahres nach dem Todesjahr', 'doppelt'],
          ['IV', 'Verheiratete ohne Antrag auf III/V', 'je einfach'],
          ['V', 'Partner eines III-Verdieners', 'keiner'],
          ['VI', 'Zweit- und Nebenjob', 'keiner'],
        ],
        fussnote: 'Lohnsteuerklassen nach § 38b EStG. Die Steuerklasse bestimmt nur den monatlichen Lohnsteuerabzug, nicht die endgültige Jahressteuer. Der Rechner vergleicht für Ehepaare die Kombinationen III/V, V/III, IV/IV und IV/IV mit Faktor; die Klassen I, II und VI sind hier nur zur Einordnung aufgeführt. Alleinerziehende erhalten in Klasse II zusätzlich den Entlastungsbetrag. Klasse VI fällt für jede zweite und weitere Beschäftigung an und hat den höchsten Abzug, weil dort kein Grundfreibetrag berücksichtigt wird. Verheiratete starten nach der Eheschließung automatisch in der Kombination IV/IV und können anschließend zu III/V oder zum Faktorverfahren wechseln.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Paar 50.000 € + 25.000 € brutto: III/V vs. IV/IV mit Faktor',
        schritte: [
          { label: 'Haushaltsnetto III/V', formel: 'Lohnsteuer nach PAP 2026', ergebnis: '≈ 4.331 €/Mon' },
          { label: 'Haushaltsnetto IV/IV mit Faktor', formel: 'Faktor 0,957', ergebnis: '≈ 4.250 €/Mon' },
          { label: 'monatlicher Unterschied', formel: '4.331 − 4.250', ergebnis: '≈ 81 €/Mon' },
          { label: 'III/V: übers Jahr zu wenig einbehalten', formel: 'Nachzahlung bei Veranlagung', ergebnis: 'rund 973 €' },
          { label: 'Jahressteuer (Splitting) — in beiden Fällen', formel: 'fix', ergebnis: '7.694 €' },
        ],
        fazit: 'III/V bringt diesem Paar rund 81 € mehr Haushaltsnetto pro Monat — über das Jahr also etwa 972 €. Genau diese Summe holt sich das Finanzamt aber als Nachzahlung von rund 973 € zurück, weil bei III/V zu wenig Lohnsteuer einbehalten wurde. Unterm Strich bleibt das Gleiche: Die Jahressteuer beträgt in jeder Variante 7.694 €. IV/IV mit Faktor verteilt die Last über den Faktor 0,957 gleichmäßig und trifft die Jahressteuer fast genau — es bleibt rund 1 € Nachzahlung, weil der Faktor auf drei Nachkommastellen abgeschnitten wird. Die Klassenwahl ist hier also eine Frage des Zahlungs-Zeitpunkts und der Lohnersatz-Bemessung, nicht der Steuerhöhe. Die Lohnsteuer rechnet der Rechner nach dem amtlichen Programmablaufplan 2026; die Jahressteuer ist der Splittingtarif mit Pauschbeträgen und Vorsorgepauschale, wie ihn auch das Finanzamt für den Faktor ansetzt. Wer Wert auf möglichst gleichmäßige Monatsbeträge ohne Nachzahlung legt, wählt das Faktorverfahren; wer kurzfristig mehr Liquidität braucht, kann III/V nutzen und die Nachzahlung zurücklegen.',
      },
      {
        typ: 'statistik',
        titel: 'Steuerklassenwahl in Zahlen (Beispiel 50.000 € + 25.000 €)',
        werte: [
          { label: 'Höchstes Monatsnetto', wert: 'III/V', hinweis: 'zusammen ≈ 4.331 € im Monat' },
          { label: 'Faktor bei IV/IV mit Faktor', wert: '0,957', hinweis: 'senkt die Lohnsteuer anteilig' },
          { label: 'III/V: Ausgleich bei Veranlagung', wert: '≈ 973 € Nachzahlung', hinweis: 'der monatliche Vorteil wird ausgeglichen' },
          { label: 'Jahressteuer (alle Varianten)', wert: '7.694 €', hinweis: 'identisch — die Klassenwahl ändert sie nicht' },
        ],
      },
      {
        typ: 'text',
        titel: 'Steuerklasse wechseln und das Faktorverfahren',
        html: `<p>Seit 2020 können Ehepaare die <strong>Steuerklasse beliebig oft im Jahr wechseln</strong> (früher nur einmal jährlich). Den Antrag stellen beide zusammen beim Finanzamt, auf dem amtlichen Vordruck oder online über Mein ELSTER; für den Weg zurück von III/V zu IV/IV genügt einer (§ 38b Abs. 3 EStG). Die neue Klasse gilt ab dem Folgemonat, für das laufende Jahr ist am 30. November Schluss (§ 39 Abs. 6 EStG). Ein Wechsel ändert nie die Jahressteuer, sondern nur die monatliche Verteilung — und die Höhe einkommensabhängiger Lohnersatzleistungen.</p><p>Das <strong>Faktorverfahren</strong> (IV/IV mit Faktor, § 39f EStG) ist die gerechteste Variante: Beide Partner bleiben in Klasse IV, ihre Lohnsteuer wird aber mit einem Faktor unter 1 multipliziert, der den Splittingvorteil bereits monatlich berücksichtigt. Dadurch entspricht die einbehaltene Lohnsteuer fast genau der späteren Jahressteuer — Nachzahlungen oder hohe Erstattungen entfallen. Beide beantragen den Faktor beim Finanzamt. Er gilt bis zum Ende des Jahres, das auf das erste Jahr folgt (§ 39f Abs. 1 Satz 9 EStG), danach ist ein neuer Antrag nötig. Er verteilt die Last fairer auf beide Einkommen als das oft als unausgewogen empfundene III/V-Modell. Ein Wechsel lohnt sich besonders, wenn sich die Einkommen deutlich verschieben — etwa nach einer Gehaltserhöhung, dem Wiedereinstieg nach der Elternzeit oder dem Übergang in Teilzeit. Steht eine solche Veränderung an, sollte man die Kombination neu durchrechnen, statt die einmal gewählte Klasse einfach beizubehalten.</p>`,
      },
      {
        typ: 'text',
        titel: 'Steuerklasse und Lohnersatzleistungen',
        html: `<p>Bei <strong>Lohnersatzleistungen</strong> macht die Klasse einen Unterschied, den später keine Steuererklärung ausgleicht, denn sie hängen am Netto. Welcher Zeitpunkt zählt, ist je Leistung anders geregelt:</p><p><strong>Elterngeld:</strong> Es zählt die Klasse, die im Bemessungszeitraum am längsten gegolten hat (§ 2c Abs. 3 BEEG; Bundessozialgericht, 28.03.2019, B 10 EG 8/17 R). Das sind meist die zwölf Monate vor dem Mutterschutz. Gilt die neue Klasse in mindestens sieben dieser Monate, liegen Sie auf der sicheren Seite. Für den Partner mit 25.000 € brutto aus dem Beispiel oben bringt III statt V rund 200 € mehr Elterngeld im Monat.</p><p><strong>Arbeitslosengeld:</strong> Es zählt die Klasse vom 1. Januar des Jahres, in dem der Anspruch entsteht. Tauschen Eheleute danach, zählt das nur, wenn die neuen Klassen zum Verhältnis der Löhne passen oder das Arbeitslosengeld senken (§ 153 Abs. 2 und 3 SGB III).</p><p><strong>Krankengeld:</strong> 70 % des Bruttos, höchstens 90 % des Nettos aus dem letzten abgerechneten Monat vor der Krankheit (§ 47 SGB V).</p><p><strong>Kurzarbeitergeld:</strong> Es zählt die Klasse in dem Monat, für den es gezahlt wird (§ 106 SGB III).</p><p><strong>Zuschuss des Arbeitgebers zum Mutterschaftsgeld:</strong> Grundlage ist das Netto der letzten drei abgerechneten Monate vor der Schutzfrist (§ 20 MuSchG). Einen Wechsel, der nur diesen Zuschuss erhöhen soll, muss der Arbeitgeber nicht gelten lassen (Bundesarbeitsgericht, 18.09.1991, 5 AZR 581/90).</p><p>Beim Elterngeld ist der gezielte Wechsel erlaubt (Bundessozialgericht, 25.06.2009, B 10 EG 3/08 R). Rechnen Sie dabei das ganze Paar: Der Partner, der dafür in Klasse V geht, hat in diesen Monaten weniger Netto, das gleicht erst die Steuererklärung aus.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Welche Kombination passt zur eigenen Situation?',
        punkte: [
          'Ähnliche Einkommen (bis etwa 60:40): IV/IV, mit Faktor bleibt kaum ein Ausgleich.',
          'Größerer Unterschied, ohne Nachzahlung: IV/IV mit Faktor.',
          'Größerer Unterschied (ab etwa 60:40) oder Alleinverdiener, möglichst viel Netto im Monat: III/V.',
          'Verdient ein Partner nur in einem pauschal versteuerten Minijob: diesen Lohn mit 0 € eingeben (§ 40a Abs. 2 EStG).',
          'III/V bedeutet Pflicht zur Steuererklärung und oft eine Nachzahlung — eine Rücklage einplanen.',
          'Vor Elterngeld den Wechsel früh beantragen; bei Arbeitslosengeld, Krankengeld und Kurzarbeit gelten andere Stichtage.',
          'Die Klassenwahl ändert nie die Jahressteuer — nur die monatliche Liquidität und den Ausgleich am Jahresende.',
          'Die Lohnsteuer folgt dem amtlichen Programmablaufplan 2026; die endgültige Steuer hängt von den Angaben in der Steuererklärung ab.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'III/V bringt Liquidität, das Faktorverfahren bringt Ruhe',
        text: 'Wer das monatlich höchste Netto sucht, landet bei größerem Gehaltsabstand bei III/V. Eine Empfehlung ist das nicht, nur die Kombination mit dem meisten Geld im laufenden Jahr. Aber Vorsicht: III/V verpflichtet zur Steuererklärung und führt häufig zu einer Nachzahlung, die den monatlichen Vorteil wieder aufzehrt. Wer Überraschungen am Jahresende vermeiden will, fährt mit dem Faktorverfahren (IV/IV mit Faktor) besser: Es verteilt die Last gerecht auf beide Einkommen und trifft die Jahressteuer fast punktgenau. Einen bleibenden Vorteil bringt die Klasse III nur dem Partner, der danach Elterngeld oder eine andere Lohnersatzleistung bezieht. Wer dagegen einfach nur sein Geld gleichmäßig über das Jahr verteilt haben möchte, ohne sich um Nachzahlungen zu sorgen, wählt das Faktorverfahren und ist damit auf der sicheren Seite.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Steuerberatung',
        text: 'Dieser Rechner berechnet den monatlichen Lohnsteuerabzug nach dem amtlichen Programmablaufplan 2026 (Grundfreibetrag 12.348 €, Sozialversicherungs-Sätze 2026) und den Faktor nach § 39f EStG. Er nimmt an, dass beide Partner gesetzlich versichert sind (durchschnittlicher Zusatzbeitrag 2,9 %) und die Angaben zu Kindern für beide gelten. In der Pflegeversicherung rechnet er bei Kinderlosen den Zuschlag von 0,6 %, bei Arbeitsort Sachsen den höheren Arbeitnehmeranteil (2,3 % statt 1,8 %, § 58 Abs. 3 SGB XI); die Beispiele hier gelten kinderlos und außerhalb Sachsens. Ein anderer Zusatzbeitrag, private Krankenversicherung, Freibeträge oder weitere Einkünfte verändern die Werte; die Beispielwerte dienen der Einordnung, nicht der centgenauen Planung. Die Ergebnisse sind eine Orientierung, keine verbindliche Steuerfestsetzung und keine Steuerberatung. Die amtliche, kostenlose Berechnung bietet der BMF-Steuerrechner unter bmf-steuerrechner.de. Maßgeblich für die endgültige Steuer ist immer der Bescheid des Finanzamts; bei Fragen helfen Steuerberatung oder Lohnsteuerhilfeverein.',
      },
    ],
    quellen: [
      { titel: '§ 38b EStG — Lohnsteuerklassen', url: 'https://www.gesetze-im-internet.de/estg/__38b.html', hinweis: 'Definition der sechs Steuerklassen I–VI und ihre Zuordnung. Stand 2026.' },
      { titel: '§ 39f EStG — Faktorverfahren', url: 'https://www.gesetze-im-internet.de/estg/__39f.html', hinweis: 'IV/IV mit Faktor: Berechnung, Geltung bis zum Ende des Folgejahres, nur mit zwei Arbeitslöhnen.' },
      { titel: '§ 39 EStG — Lohnsteuerabzugsmerkmale', url: 'https://www.gesetze-im-internet.de/estg/__39.html', hinweis: 'Absatz 6: Wechsel im laufenden Jahr, Wirkung ab dem Folgemonat, Frist 30. November.' },
      { titel: '§ 46 EStG — Pflicht zur Steuererklärung', url: 'https://www.gesetze-im-internet.de/estg/__46.html', hinweis: 'Absatz 2 Nummer 3a: bei III/V und beim Faktorverfahren.' },
      { titel: '§ 37 EStG — Vorauszahlungen', url: 'https://www.gesetze-im-internet.de/estg/__37.html', hinweis: 'Absatz 5: ab 400 € im Jahr und 100 € je Vierteljahr.' },
      { titel: '§ 2c BEEG — Elterngeld und Steuerklasse', url: 'https://www.gesetze-im-internet.de/beeg/__2c.html', hinweis: 'Absatz 3: Es zählt die Klasse, die im Bemessungszeitraum überwogen hat.' },
      { titel: '§ 153 SGB III — Leistungsentgelt', url: 'https://www.gesetze-im-internet.de/sgb_3/__153.html', hinweis: 'Absätze 2 und 3: Klasse vom Jahresanfang, Tausch zwischen Ehegatten.' },
      { titel: '§ 47 SGB V — Höhe des Krankengelds', url: 'https://www.gesetze-im-internet.de/sgb_5/__47.html', hinweis: '70 % des Bruttos, höchstens 90 % des Nettos.' },
      { titel: '§ 58 SGB XI — Tragung der Beiträge', url: 'https://www.gesetze-im-internet.de/sgb_11/__58.html', hinweis: 'Absatz 3: höherer Arbeitnehmeranteil in Sachsen.' },
      { titel: 'KPMG — Referentenentwurf Steuervereinfachungsgesetz 2027', url: 'https://kpmg.com/de/de/themen/2026/11/stvereinfg2027.html', hinweis: 'Zusammenfassung des Entwurfs vom 10.11.2026, vom Ministerium noch nicht veröffentlicht.' },
      { titel: 'BMF — amtlicher Steuerrechner', url: 'https://www.bmf-steuerrechner.de', hinweis: 'Offizielle, kostenlose Berechnung von Lohn- und Einkommensteuer.' },
    ],
  },
  {
    slug: 'pfaendungsrechner',
    letzteAktualisierung: '2026-06-22',
    titel: 'Pfändungsrechner',
    beschreibung: 'Pfändungsfreies Einkommen berechnen: Freibetrag nach § 850c ZPO, Erhöhung bei Unterhaltspflichten, P-Konto.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Pfändungsrechner 2026 — § 850c ZPO Freibetrag',
    metaDescription: 'Pfändungsfreies Einkommen kostenlos berechnen: Pfändungstabelle nach § 850c ZPO, Freibeträge bei Unterhaltspflichten und P-Konto — mit KI-Erklärung.',
    keywords: ['pfändungsrechner', 'pfändungsfreibetrag', 'pfändungstabelle 2026', '850c zpo', 'pfändungsfreigrenze', 'p-konto freibetrag', 'lohnpfändung', 'unterhaltspflicht pfändung', 'gehaltspfändung rechner'],
    icon: '⚖️',
    beispiel: 'Netto 2.500 €/Monat, keine Unterhaltspflicht, ab 01.07.2026 (Freibetrag 1.587,40 €): Pfändungsquote 70 % → ca. 638,82 € pfändbar, 1.861,18 € pfändungsfrei. Bis 30.06.2026 (Freibetrag 1.555,00 €): 661,50 € pfändbar.',
    faq: [
      {
        frage: 'Wie hoch ist die Pfändungsfreigrenze 2026?',
        antwort: 'Der Grundfreibetrag für einen alleinstehenden Schuldner ohne Unterhaltspflichten beträgt bis 30.06.2026 monatlich 1.555,00 € (BGBl. 2025). Ab dem 01.07.2026 steigt er auf 1.587,40 € (BGBl. 2026 I Nr. 80 vom 26.03.2026) — die Anpassung ist bereits amtlich verkündet und gilt bis 30.06.2028.',
      },
      {
        frage: 'Wie wirken sich Unterhaltspflichten auf die Pfändungsfreigrenze aus?',
        antwort: 'Bis 30.06.2026 erhöht sich der Freibetrag für die 1. unterhaltsberechtigte Person um 585,23 € und für jede weitere um 326,04 €. Ab 01.07.2026 sind es 597,42 € bzw. 332,83 €. Zusätzlich sinkt die Pfändungsquote oberhalb des Freibetrags: 70 % (0 Unterhalt) → 50 % (1) → 40 % (2) → 30 % (3) → 20 % (4) → 10 % (5+).',
      },
      {
        frage: 'Was ist ein P-Konto und wie schützt es mein Einkommen?',
        antwort: 'Ein P-Konto (Pfändungsschutzkonto, § 850k ZPO) ist ein normales Girokonto, das durch Umwandlung den Pfändungsschutz automatisch aktiviert. Auf einem P-Konto bleiben monatlich der gesetzliche Grundfreibetrag geschützt — bis 30.06.2026 1.555,00 €, ab 01.07.2026 dann 1.587,40 €. Jeder hat das Recht auf ein P-Konto, die Umwandlung ist kostenlos. Höhere Freibeträge brauchen eine P-Konto-Bescheinigung.',
      },
      {
        frage: 'Wird Kindergeld bei der Pfändung berücksichtigt?',
        antwort: 'Kindergeld ist grundsätzlich pfändungsfrei und erhöht nicht das pfändbare Einkommen. Auf einem P-Konto muss das Kindergeld aber mit einer Bescheinigung angemeldet werden, damit es zusätzlich zum Grundfreibetrag geschützt bleibt. Bescheinigungen gibt es bei der Familienkasse oder Schuldnerberatung.',
      },
      {
        frage: 'Wann wird die Pfändungstabelle aktualisiert?',
        antwort: 'Die Pfändungstabelle wird alle zwei Jahre zum 1. Juli angepasst (§ 850c Abs. 4 ZPO, gekoppelt an den Grundfreibetrag nach § 32a EStG). Die aktuellen Werte gelten seit 01.07.2025. Zum 01.07.2026 greift die nächste Anpassung (BGBl. 2026 I Nr. 80 vom 26.03.2026, Erhöhung um ca. 2,1 %), die bis 30.06.2028 gilt. Die übernächste Anpassung folgt zum 01.07.2028.',
      },
      {
        frage: 'Was passiert bei hohem Einkommen über der Vollpfändungsgrenze?',
        antwort: 'Die Vollpfändungsgrenze liegt bis 30.06.2026 bei ca. 4.771 € monatlich (0 Unterhaltspflichten), ab 01.07.2026 bei ca. 4.866 €. Oberhalb dieser Grenze greift die Staffelung nicht mehr — der Betrag darüber ist zu 100 % pfändbar. Die Grenze erhöht sich um die Unterhaltspauschalen. Das verhindert, dass Spitzenverdiener die Pfändungsquote nutzen, um große Beträge zu schützen.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was bei einer Lohnpfändung geschützt ist',
        html: `<p>Wer Schulden nicht begleicht, muss mit einer <strong>Lohnpfändung</strong> rechnen: Ein Gläubiger lässt sich einen Teil des Gehalts direkt vom Arbeitgeber überweisen. Doch der Gesetzgeber schützt das <strong>Existenzminimum</strong> — ein Grundbetrag des Nettoeinkommens bleibt immer unpfändbar (§ 850c ZPO). Erst was darüber liegt, ist überhaupt pfändbar, und auch das nur gestaffelt.</p><p>Wie hoch der geschützte Betrag ist, hängt von zwei Dingen ab: dem <strong>Nettoeinkommen</strong> und der Zahl der <strong>Unterhaltspflichten</strong> (Ehepartner, Kinder). Je mehr Personen der Schuldner versorgt, desto höher der Freibetrag und desto weniger ist pfändbar. Dieser Rechner zeigt, wie viel vom Netto geschützt bleibt und wie viel der Gläubiger erhält. Wichtig: Es geht hier ausschließlich um den Pfändungsschutz nach der Zivilprozessordnung — nicht um Steuern oder Sozialabgaben, die der Brutto-Netto-Rechner abdeckt. Eingegeben werden das monatliche Netto und die Zahl der Unterhaltspflichten; der Rechner ermittelt daraus den pfändungsfreien und den pfändbaren Anteil und schaltet automatisch zum Stichtag 01.07.2026 auf die neue Tabelle um.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Neue Pfändungstabelle ab 1. Juli 2026',
        text: 'Zum 1. Juli 2026 ändern sich die Pfändungsfreigrenzen (Anpassung alle zwei Jahre nach § 850c Abs. 4 ZPO). Der Grundfreibetrag für einen Alleinstehenden ohne Unterhaltspflichten steigt von 1.555,00 € auf 1.587,40 € monatlich (Pfändungsfreigrenzenbekanntmachung 2026, BGBl. 2026 I Nr. 80). Bis einschließlich 30.06.2026 gilt der niedrigere Wert, ab 01.07.2026 der höhere — entsprechend sinkt der pfändbare Betrag ab Juli leicht. Dieser Rechner schaltet automatisch zum Stichtag um; die folgenden Beispiele beziehen sich, soweit nicht anders angegeben, auf den ab 01.07.2026 geltenden Stand. Wer also vor und nach dem Stichtag rechnet, erhält bewusst leicht unterschiedliche Werte — das ist kein Fehler, sondern der gesetzliche Wechsel.',
      },
      {
        typ: 'tabelle',
        titel: 'Pfändungsfreibeträge — Stichtagsvergleich',
        kopf: ['Posten (monatlich)', 'bis 30.06.2026', 'ab 01.07.2026'],
        zeilen: [
          ['Grundfreibetrag (ohne Unterhalt)', '1.555,00 €', '1.587,40 €'],
          ['Zuschlag 1. Unterhaltspflicht', '585,23 €', '597,42 €'],
          ['Je weitere Person (2.–5.)', '326,04 €', '332,83 €'],
          ['Vollpfändungsgrenze (Alleinstehend)', '≈ 4.771,49 €', '≈ 4.866,30 €'],
        ],
        fussnote: '§ 850c ZPO, Pfändungsfreigrenzenbekanntmachung 2026 (BGBl. 2026 I Nr. 80 v. 26.03.2026). Die Anpassung um rund 2,1 % gleicht die Inflation der letzten zwei Jahre aus und ist an den Grundfreibetrag der Einkommensteuer gekoppelt. Die ab 01.07.2026 geltenden Werte gelten bis 30.06.2028. Oberhalb der Vollpfändungsgrenze ist das gesamte darüberliegende Einkommen voll pfändbar. Maßgeblich für die Tabelle ist der Zeitpunkt der jeweiligen Lohnzahlung: Gehälter für Juli 2026 und später werden bereits nach den höheren Freibeträgen berechnet, frühere nach den niedrigeren.',
      },
      {
        typ: 'text',
        titel: 'Wie der pfändbare Betrag ansteigt',
        html: `<p>Oberhalb des Freibetrags wird <strong>nicht alles</strong> gepfändet, sondern nur ein gestaffelter Anteil — die <strong>Pfändungsquote</strong> nach § 850c Abs. 3 ZPO. Sie hängt von den Unterhaltspflichten ab: Ohne Unterhaltspflicht sind 70 % des über dem Freibetrag liegenden Betrags pfändbar, mit 1 Unterhaltspflicht 50 %, mit 2 noch 40 %, dann 30 / 20 / 10 % bis zu 5 Pflichten.</p><p>Die amtliche Tabelle rundet das Netto dabei auf die nächstniedrigere <strong>10-Euro-Stufe</strong> ab. Je mehr Personen jemand unterhält, desto höher ist also nicht nur der Freibetrag, sondern desto geringer auch die Quote auf den Rest — Unterhaltspflichten wirken doppelt zugunsten des Schuldners. Erst oberhalb der Vollpfändungsgrenze (gut 4.800 € ab 01.07.2026) entfällt die Staffelung, und alles Weitere ist voll pfändbar. Diese Kombination aus festem Freibetrag und gestaffelter Quote sorgt dafür, dass von einer Gehaltserhöhung dem Schuldner immer ein Teil bleibt — die Pfändung schöpft nie das gesamte Mehr ab. Das soll den Anreiz erhalten, trotz Pfändung erwerbstätig zu bleiben.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Pfändungsfreibetrag je Unterhaltspflicht (ab 01.07.2026)',
        kopf: ['Unterhaltspflichten', 'Freibetrag/Monat', 'Pfändungsquote auf den Rest'],
        zeilen: [
          ['keine', '1.587,40 €', '70 %'],
          ['1 Person', '2.184,82 €', '50 %'],
          ['2 Personen', '2.517,65 €', '40 %'],
          ['3 Personen', '2.850,48 €', '30 %'],
          ['4 Personen', '3.183,31 €', '20 %'],
          ['5 und mehr', '3.516,14 €', '10 %'],
        ],
        fussnote: 'Werte ab 01.07.2026 (§ 850c ZPO). Der Freibetrag setzt sich zusammen aus dem Grundbetrag 1.587,40 € plus 597,42 € für die erste und je 332,83 € für die zweite bis fünfte unterhaltsberechtigte Person. Gleichzeitig sinkt die Pfändungsquote auf den über dem Freibetrag liegenden Teil. Maßgeblich ist, wem der Schuldner gesetzlich zum Unterhalt verpflichtet ist — das stellt im Streitfall das Vollstreckungsgericht fest.',
      },
      {
        typ: 'statistik',
        titel: 'Pfändungsschutz 2026 auf einen Blick',
        werte: [
          { label: 'Grundfreibetrag ab 01.07.2026', wert: '1.587,40 €', hinweis: 'bis 30.06.2026: 1.555,00 €' },
          { label: 'Zuschlag 1. Unterhaltspflicht', wert: '597,42 €', hinweis: 'je weitere Person 332,83 €' },
          { label: 'Pfändungsquote (ohne Unterhalt)', wert: '70 %', hinweis: 'auf den Betrag über dem Freibetrag' },
          { label: 'Vollpfändungsgrenze', wert: '≈ 4.866 €', hinweis: 'darüber ist alles pfändbar' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Netto 2.000 €, keine Unterhaltspflicht (ab 01.07.2026)',
        schritte: [
          { label: 'Nettoeinkommen', formel: '', ergebnis: '2.000 €' },
          { label: 'Grundfreibetrag', formel: 'ab 01.07.2026', ergebnis: '− 1.587,40 €' },
          { label: 'Betrag über dem Freibetrag', formel: '2.000 − 1.587,40', ergebnis: '412,60 €' },
          { label: 'pfändbar (Quote 70 %)', formel: '412,60 × 70 %', ergebnis: '288,82 €' },
          { label: 'pfändungsfrei', formel: '2.000 − 288,82', ergebnis: '1.711,18 €' },
        ],
        fazit: 'Bei 2.000 € Netto ohne Unterhaltspflichten bleibt der Grundfreibetrag von 1.587,40 € (ab 01.07.2026) in jedem Fall geschützt. Vom Rest — 412,60 € — sind 70 % pfändbar, also 288,82 €. Dem Schuldner verbleiben 1.711,18 €. Bis zum 30.06.2026 wäre der Freibetrag mit 1.555 € niedriger und der pfändbare Betrag entsprechend höher (311,50 €); die Erhöhung ab Juli entlastet also leicht. Die Pfändung läuft automatisch über den Arbeitgeber, der den pfändbaren Teil direkt an den Gläubiger abführt. Der Schuldner muss dafür nichts veranlassen — er erhält schlicht ein um den pfändbaren Betrag gekürztes Gehalt, bis die Schuld getilgt ist.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Netto 2.000 €, 1 Unterhaltspflicht (ab 01.07.2026)',
        schritte: [
          { label: 'Nettoeinkommen', formel: '', ergebnis: '2.000 €' },
          { label: 'Grundfreibetrag', formel: '', ergebnis: '1.587,40 €' },
          { label: '+ Zuschlag 1. Unterhaltspflicht', formel: '', ergebnis: '+ 597,42 €' },
          { label: 'Freibetrag gesamt', formel: '1.587,40 + 597,42', ergebnis: '2.184,82 €' },
          { label: 'pfändbar', formel: 'Netto unter Freibetrag', ergebnis: '0 €' },
        ],
        fazit: 'Schon eine einzige Unterhaltspflicht hebt den Freibetrag auf 2.184,82 € — das liegt über dem Nettoeinkommen von 2.000 €. Damit ist der gesamte Lohn pfändungsfrei, der Gläubiger erhält nichts. Das zeigt, wie stark Unterhaltspflichten wirken: Wer für Partner oder Kinder sorgt, ist deutlich besser geschützt. Erst ab einem Netto über 2.184,82 € würde bei einer Unterhaltspflicht überhaupt etwas pfändbar — und dann nur zu 50 % statt 70 %. Unterhaltspflichten müssen dem Arbeitgeber bzw. Gericht nachgewiesen werden. Zählt man weitere Kinder hinzu, steigt der Freibetrag um je 332,83 € weiter, sodass Familien mit mehreren Unterhaltsberechtigten erst bei deutlich höheren Einkommen überhaupt von einer Pfändung betroffen sind.',
      },
      {
        typ: 'tabelle',
        titel: 'Pfändbarer Betrag nach Nettoeinkommen (ab 01.07.2026)',
        kopf: ['Netto/Monat', 'pfändbar (0 Unterhalt)', 'pfändbar (1 Unterhalt)'],
        zeilen: [
          ['1.600 €', '8,82 €', '0 €'],
          ['2.000 €', '288,82 €', '0 €'],
          ['2.500 €', '638,82 €', '157,59 €'],
          ['3.000 €', '988,82 €', '407,59 €'],
        ],
        fussnote: 'Monatlich pfändbarer Betrag nach § 850c ZPO, Stand ab 01.07.2026 (Grundfreibetrag 1.587,40 €). Ohne Unterhaltspflicht greift die Pfändung knapp oberhalb von 1.587 €; mit einer Unterhaltspflicht (Freibetrag 2.184,82 €) erst ab gut 2.185 € — bei 2.000 € bleibt dann alles frei. Die Werte sind über die amtliche 10-Euro-Stufen-Logik berechnet. Bis 30.06.2026 fallen die pfändbaren Beträge wegen des niedrigeren Freibetrags etwas höher aus. Ablesbar ist hier auch der Effekt der Quote: Ohne Unterhalt steigt der pfändbare Betrag mit 70 % je zusätzlichem Euro über dem Freibetrag, mit einer Unterhaltspflicht nur mit 50 % — bei gleichem Netto bleibt dem Schuldner mit Familie also deutlich mehr.',
      },
      {
        typ: 'text',
        titel: 'Was als Netto zählt — und was unpfändbar ist',
        html: `<p>Grundlage der Pfändung ist das <strong>Nettoeinkommen</strong>, allerdings bereinigt um bestimmte unpfändbare Bestandteile. Mehrere Lohnbestandteile sind ganz oder teilweise geschützt (§ 850a ZPO): <strong>Urlaubsgeld</strong> ist komplett pfändungsfrei, <strong>Weihnachtsgeld</strong> bis zu einem halben Monatslohn (höchstens bis zu einem gesetzlich festgelegten Betrag), <strong>Überstundenvergütung</strong> zur Hälfte.</p><p>Auch zweckgebundene Leistungen wie <strong>Erschwernis-, Gefahren- und Schmutzzulagen</strong> bleiben in üblichem Umfang unberücksichtigt. Sozialleistungen wie Kindergeld oder Elterngeld sind ebenfalls geschützt, müssen beim Pfändungsschutzkonto aber gesondert angemeldet werden. Diese Bestandteile werden vom Einkommen abgezogen, bevor Freibetrag und Quote greifen — der Rechner geht vereinfacht vom bereits bereinigten Netto aus. Im Einzelfall lohnt eine genaue Prüfung, weil sich der pfändbare Betrag dadurch spürbar verringern kann. Wer also unsicher ist, welcher Betrag tatsächlich zugrunde gelegt wird, sollte die Lohnabrechnung mit einer Schuldnerberatung durchgehen — gerade Zulagen und Sonderzahlungen werden in der Praxis oft falsch einbezogen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Das Pfändungsschutzkonto (P-Konto)',
        html: `<p>Wird nicht der Lohn, sondern das <strong>Konto</strong> gepfändet, droht der Verlust des gesamten Guthabens. Schutz bietet das <strong>Pfändungsschutzkonto (P-Konto)</strong> nach § 850k ZPO: Jeder hat das Recht, sein Girokonto kostenlos und ohne Begründung in ein P-Konto umzuwandeln.</p><p>Auf dem P-Konto bleibt automatisch der monatliche Grundfreibetrag geschützt — ab 01.07.2026 also 1.587,40 € (zuvor 1.555 €) für Alleinstehende ohne Unterhaltspflichten. <strong>Höhere Freibeträge</strong> — etwa durch Unterhaltspflichten, Kindergeld oder Sozialleistungen — müssen mit einer <strong>P-Konto-Bescheinigung</strong> nachgewiesen werden, die Schuldnerberatungsstellen, Arbeitgeber oder das Jobcenter ausstellen. Wer mit einer Pfändung rechnet, sollte das Konto frühzeitig umstellen, denn der Schutz wirkt erst ab der Umwandlung. Bei Überschuldung ist eine anerkannte Schuldnerberatung die wichtigste Anlaufstelle — sie ist meist kostenlos. Ein P-Konto darf jeder nur einmal führen; die Bank meldet es an die Auskunfteien, damit kein doppelter Schutz entsteht. Nicht verbrauchtes Guthaben kann zudem begrenzt in den Folgemonat übertragen werden, sodass Rücklagen für größere Ausgaben nicht sofort verloren gehen.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was den pfändungsfreien Betrag bestimmt',
        punkte: [
          'Das Nettoeinkommen — bereinigt um unpfändbare Bestandteile (Urlaubsgeld, halbes Weihnachtsgeld u. a.).',
          'Die Zahl der Unterhaltspflichten — jede erhöht den Freibetrag und senkt die Pfändungsquote.',
          'Der Stichtag: bis 30.06.2026 Grundfreibetrag 1.555 €, ab 01.07.2026 1.587,40 €.',
          'Die Pfändungsquote auf den Betrag über dem Freibetrag: 70 % (ohne Unterhalt) bis 10 % (5 Pflichten).',
          'Die Vollpfändungsgrenze (gut 4.866 € ab 01.07.2026) — darüber ist alles pfändbar.',
          'Bei Kontopfändung schützt das P-Konto (§ 850k ZPO) — frühzeitig umwandeln.',
          'Unpfändbare Bestandteile (Urlaubsgeld, halbes Weihnachtsgeld) werden vorab abgezogen.',
          'Das Ergebnis ist eine Schätzung — bei Überschuldung hilft eine Schuldnerberatung.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Stand 2026 — Schätzung, keine Rechtsberatung',
        text: 'Dieser Rechner bildet den Pfändungsschutz nach § 850c ZPO mit den aktuellen Pfändungsfreigrenzen ab und schaltet zum 01.07.2026 automatisch auf die neuen Werte um (Grundfreibetrag 1.587,40 €, BGBl. 2026 I Nr. 80). Er liefert eine Orientierung und ersetzt keine Rechtsberatung. Die genaue Pfändung hängt von der amtlichen Tabelle, unpfändbaren Lohnbestandteilen und dem Einzelfall ab; maßgeblich ist die Berechnung des Arbeitgebers bzw. des Vollstreckungsgerichts. Wer von Pfändung oder Überschuldung betroffen ist, sollte sich an eine anerkannte Schuldnerberatung wenden — diese Hilfe ist in der Regel kostenlos und unterstützt auch bei P-Konto und Freibeträgen. Die hier gezeigten Beispielwerte sind über die Berechnungslogik des Rechners ermittelt und gerundet; bei Sonderfällen wie mehreren Pfändungen oder unpfändbaren Lohnbestandteilen kann der tatsächlich pfändbare Betrag abweichen.',
      },
    ],
    quellen: [
      { titel: '§ 850c ZPO — Pfändungsgrenzen für Arbeitseinkommen', url: 'https://www.gesetze-im-internet.de/zpo/__850c.html', hinweis: 'Pfändungsfreigrenzen, Erhöhung je Unterhaltspflicht und Pauschalquoten; Anpassung alle zwei Jahre. Stand 2026.' },
      { titel: '§ 850a ZPO — Unpfändbare Bezüge', url: 'https://www.gesetze-im-internet.de/zpo/__850a.html', hinweis: 'Ganz oder teilweise unpfändbare Lohnbestandteile (Urlaubsgeld, Weihnachtsgeld, Überstunden u. a.).' },
      { titel: '§ 850k ZPO — Pfändungsschutzkonto (P-Konto)', url: 'https://www.gesetze-im-internet.de/zpo/__850k.html', hinweis: 'Schutz des Kontoguthabens bis zum Freibetrag; Recht auf Umwandlung des Girokontos.' },
    ],
  },
  {
    slug: 'lohnsteuer-rechner',
    letzteAktualisierung: '2026-12-28',
    titel: 'Lohnsteuer-Rechner',
    beschreibung: 'Lohnsteuer berechnen: Steuerklasse I–VI, Bundesland, Kirchensteuer, Kinderfreibeträge — monatlich oder jährlich.',
    kategorie: 'Finanzen',
    kategorieSlug: 'finanzen',
    metaTitle: 'Lohnsteuer-Rechner 2026 — LSt, Soli, KiSt',
    metaDescription: 'Lohnsteuer 2026 kostenlos berechnen: alle Steuerklassen I–VI, Soli mit Freigrenze, Kirchensteuer und Vergleichstabelle — mit KI-Erklärung.',
    keywords: ['lohnsteuer rechner', 'lohnsteuer berechnen', 'lohnsteuer 2026', 'lohnsteuer steuerklasse', 'lohnsteuer tabelle 2026', 'pap 2026', 'lohnsteuer monatlich', 'lohnsteuer jahrestabelle', 'lohnsteuer rechner brutto', 'lohnsteuer klasse 1'],
    icon: '💷',
    beispiel: '3.500 € Brutto/Monat, Klasse I, kinderlos, ohne Kirchensteuer (2026): Lohnsteuer ca. 406 €/Monat, Soli 0 € (unter Freigrenze). Gleicher Lohn in Klasse VI: ca. 822 €/Monat — deutlich mehr, weil dort kein Grundfreibetrag gilt.',
    faq: [
      {
        frage: 'Was ist der Unterschied zwischen Lohnsteuer und Einkommensteuer?',
        antwort: 'Beides ist dieselbe Steuer, nur unterschiedlich erhoben: Die Lohnsteuer wird vom Arbeitgeber monatlich einbehalten (Vorauszahlung). Die Einkommensteuer wird am Jahresende über die Steuererklärung final abgerechnet. Bei Arbeitnehmern wird die gezahlte Lohnsteuer auf die endgültige Einkommensteuer angerechnet — je nach Ergebnis gibt es Erstattung oder Nachzahlung.',
      },
      {
        frage: 'Welche Steuerklasse habe ich?',
        antwort: 'Klasse I: ledig, geschieden, verwitwet. Klasse II: alleinerziehend (mit Kind im Haushalt, muss beantragt werden). Klasse III: verheiratet mit höherem Einkommen (Partner in V). Klasse IV: verheiratet mit ähnlichem Einkommen. Klasse V: verheiratet mit niedrigerem Einkommen (Partner in III). Klasse VI: Zweit- oder Nebenjob.',
      },
      {
        frage: 'Kann ich einen Freibetrag eintragen lassen?',
        antwort: 'Ja, mit dem „Antrag auf Lohnsteuer-Ermäßigung" beim Finanzamt (online über Elster). Der Freibetrag wird monatlich bei der Lohnsteuer berücksichtigt — Sie haben sofort mehr Netto. Typische Gründe: hohe Pendlerpauschale, Kinderbetreuungskosten, Unterhaltszahlungen, Behinderten-Pauschbetrag. Der Freibetrag gilt bis zu zwei Jahre.',
      },
      {
        frage: 'Warum zahle ich in Steuerklasse V so viel Lohnsteuer?',
        antwort: 'In Klasse V wird KEIN Grundfreibetrag gewährt — der steht dem Partner in Klasse III zu. Dadurch wird auf jeden verdienten Euro Lohnsteuer fällig. Der Sinn: Die Gesamtbelastung des Ehepaars bleibt gleich, nur anders auf die Partner verteilt. Am Jahresende gleicht sich das über die Steuererklärung meist aus — oft mit einer Erstattung für den Partner in V.',
      },
      {
        frage: 'Wird die Lohnsteuer bei der Steuererklärung verrechnet?',
        antwort: 'Ja, die im Jahr gezahlte Lohnsteuer wird auf die Jahres-Einkommensteuer angerechnet. Stimmt die Lohnsteuer mit der Jahressteuer überein: keine Nachzahlung/Erstattung. Wurde zu viel einbehalten (z. B. wegen Werbungskosten, außergewöhnlicher Belastungen): Erstattung. Wurde zu wenig einbehalten (z. B. Nebeneinkünfte, Klasse III/V): Nachzahlung.',
      },
      {
        frage: 'Wie hoch ist der Grundfreibetrag 2026?',
        antwort: 'Der Grundfreibetrag 2026 beträgt 12.348 € (2025 waren es 12.096 €). Bis zu diesem Jahresbetrag fällt keine Einkommensteuer an (in Klasse I, II, IV). In Klasse III ist der Grundfreibetrag verdoppelt (24.696 €, Splitting). Klasse V und VI haben keinen Grundfreibetrag.',
      },
    ],
    affiliate: { programId: 'wiso', context: 'lohnsteuer' },
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was die Lohnsteuer ist',
        html: `<p>Die <strong>Lohnsteuer</strong> ist keine eigene Steuer, sondern die <strong>monatliche Vorauszahlung auf die Einkommensteuer</strong> bei Arbeitnehmern. Der Arbeitgeber behält sie direkt vom Bruttolohn ein und führt sie ans Finanzamt ab (§ 38 EStG). Wie hoch der Abzug ausfällt, hängt vor allem von der <strong>Steuerklasse</strong>, der Lohnhöhe und eingetragenen Freibeträgen ab.</p><p>Berechnet wird sie nach dem amtlichen <strong>Programmablaufplan (PAP)</strong> des Bundesfinanzministeriums, der jährlich aktualisiert wird und auf dem Einkommensteuertarif § 32a EStG aufsetzt. Dieser Rechner bildet den PAP 2026 nach und zeigt Lohnsteuer, Solidaritätszuschlag und Kirchensteuer pro Monat. Wichtig zur Einordnung: Die Lohnsteuer ist nur der Steueranteil — das tatsächliche Netto ergibt sich erst nach Abzug der Sozialversicherungsbeiträge, wofür der Brutto-Netto-Rechner zuständig ist. Mit dem reinen Stundenlohn (Stundenlohn-Rechner) hat sie nichts zu tun. Wer also wissen will, was am Monatsende auf dem Konto landet, braucht beide Größen; dieser Rechner beantwortet gezielt die Teilfrage „Wie viel Steuer zieht der Arbeitgeber vom Lohn ab?" — und zwar getrennt nach Steuerklasse.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Lohnsteuer nach Bruttomonatslohn (Steuerklasse I, 2026)',
        kopf: ['Bruttolohn / Monat', 'Lohnsteuer / Monat', 'Solidaritätszuschlag'],
        zeilen: [
          ['2.000 €', '88 €', '0 €'],
          ['2.500 €', '187 €', '0 €'],
          ['3.000 €', '293 €', '0 €'],
          ['3.500 €', '406 €', '0 €'],
          ['4.000 €', '525 €', '0 €'],
          ['5.000 €', '782 €', '0 €'],
          ['6.000 €', '1.074 €', '0 €'],
        ],
        fussnote: 'Steuerklasse I (ledig, kinderlos), ohne Kirchensteuer und ohne eingetragenen Freibetrag, nach dem amtlichen Programmablaufplan 2026. Der Solidaritätszuschlag bleibt in allen Zeilen bei 0 €, weil die Jahres-Lohnsteuer unter der Soli-Freigrenze von 20.350 € liegt; erst bei deutlich höheren Gehältern fällt Solidaritätszuschlag an. Die Werte sind der reine Steuerabzug — Sozialversicherungsbeiträge sind hier nicht enthalten. Gut erkennbar ist die Progression: Von 2.000 auf 3.000 € verdoppelt sich der Lohn nicht, die Lohnsteuer steigt aber von 88 auf 293 € überproportional, weil höhere Einkommensteile mit höheren Sätzen belastet werden.',
      },
      {
        typ: 'text',
        titel: 'Wie die Steuerklasse den Abzug beeinflusst',
        html: `<p>Die <strong>Steuerklasse (I–VI)</strong> entscheidet, welche Freibeträge bereits beim monatlichen Abzug berücksichtigt werden — und damit, wie viel Lohnsteuer einbehalten wird. Sie ändert aber <strong>nicht die Jahressteuer</strong>; die steht erst bei der Veranlagung fest.</p><p><strong>Klasse I</strong> gilt für Ledige, <strong>II</strong> für Alleinerziehende (mit Entlastungsbetrag), <strong>III</strong> für den höher verdienenden Ehepartner (doppelter Grundfreibetrag, niedrigster Abzug), <strong>IV</strong> für Verheiratete mit ähnlichem Einkommen, <strong>V</strong> für den geringer verdienenden Partner (kein Grundfreibetrag, höchster Abzug unter den Paar-Klassen) und <strong>VI</strong> für jeden zweiten Job. Wie stark sich das auswirkt, zeigt die folgende Tabelle: Bei gleichem Bruttolohn schwankt die Lohnsteuer je nach Klasse erheblich. Für die Wahl der besten Kombination bei Ehepaaren gibt es den Steuerklassen-Vergleich-Rechner. Wichtig bleibt: Der höhere oder niedrigere Abzug in einer Klasse ist nur eine Frage der unterjährigen Verteilung — am Jahresende rechnet das Finanzamt die tatsächlich geschuldete Steuer aus und gleicht zu viel oder zu wenig Gezahltes über Erstattung oder Nachzahlung wieder aus.</p>`,

      },
      {
        typ: 'tabelle',
        titel: 'Gleicher Lohn (4.000 €/Monat), verschiedene Steuerklassen',
        kopf: ['Steuerklasse', 'Lohnsteuer / Monat'],
        zeilen: [
          ['I — ledig', '525 €'],
          ['II — alleinerziehend', '418 €'],
          ['III — Ehe, Hauptverdiener', '202 €'],
          ['IV — Ehe, ähnliches Einkommen', '525 €'],
          ['V — Ehe, Zweitverdiener', '945 €'],
          ['VI — Zweit-/Nebenjob', '989 €'],
        ],
        fussnote: 'Bruttomonatslohn 4.000 €, kinderlos, ohne Kirchensteuer und Freibetrag, PAP 2026. Gut sichtbar: Klasse III hat den niedrigsten Abzug (doppelter Grundfreibetrag), Klasse V und VI den höchsten (kein Grundfreibetrag). Klasse I und IV sind identisch, weil IV pro Partner wie I behandelt wird. Die Summe der Lohnsteuer eines Ehepaars in III/V entspricht dabei nicht der Jahressteuer — diese wird erst bei der Veranlagung über den Splittingtarif ermittelt. Der scheinbar günstige Abzug in Klasse III darf deshalb nicht mit einer echten Steuerersparnis verwechselt werden; er bedeutet nur, dass der Partner in Klasse V umso mehr trägt.',
      },
      {
        typ: 'tabelle',
        titel: 'Lohnsteuer nach Klasse und Lohnhöhe (I / III / V)',
        kopf: ['Bruttolohn / Monat', 'Klasse I', 'Klasse III', 'Klasse V'],
        zeilen: [
          ['2.500 €', '187 €', '0 €', '466 €'],
          ['3.500 €', '406 €', '110 €', '779 €'],
          ['4.500 €', '650 €', '300 €', '1.113 €'],
          ['5.500 €', '921 €', '507 €', '1.448 €'],
        ],
        fussnote: 'Monatliche Lohnsteuer nach PAP 2026, kinderlos, ohne Kirchensteuer und Freibetrag. Klasse III (höher verdienender Ehepartner) zahlt durchgehend am wenigsten, Klasse V (geringer verdienender Partner) am meisten — gemeinsam tragen beide die Steuer des Paares, nur anders verteilt. Bei 2.500 € fällt in Klasse III noch gar keine Lohnsteuer an, weil der doppelte Grundfreibetrag greift. Diese Tabelle dient als schnelles Nachschlagewerk: Den eigenen Bruttolohn in der Zeile suchen und in der Spalte der eigenen Steuerklasse den ungefähren monatlichen Steuerabzug ablesen. Zwischenwerte lassen sich grob interpolieren.',
      },
      {
        typ: 'beispielrechnung',
        titel: '4.000 €/Monat in Steuerklasse I',
        schritte: [
          { label: 'Bruttomonatslohn', formel: '', ergebnis: '4.000 €' },
          { label: 'Bruttojahreslohn', formel: '4.000 × 12', ergebnis: '48.000 €' },
          { label: 'Lohnsteuer / Jahr (PAP 2026)', formel: 'Klasse I, kinderlos', ergebnis: '6.294 €' },
          { label: 'Lohnsteuer / Monat', formel: '6.294 ÷ 12', ergebnis: '524,50 €' },
          { label: 'Solidaritätszuschlag', formel: 'unter Freigrenze 20.350 €', ergebnis: '0 €' },
        ],
        fazit: 'Für 4.000 € brutto im Monat (48.000 € im Jahr) behält der Arbeitgeber in Klasse I (kinderlos) rund 525 € Lohnsteuer monatlich ein. Der Programmablaufplan zieht dabei intern bereits den Arbeitnehmer-Pauschbetrag (1.230 €), die Sonderausgabenpauschale und eine Vorsorgepauschale für Kranken-, Pflege- und Rentenversicherung ab — bei Kinderlosen einschließlich des Beitragszuschlags zur Pflegeversicherung —, bevor der Tarif greift. Solidaritätszuschlag fällt nicht an, weil die Jahres-Lohnsteuer (6.294 €) deutlich unter der Freigrenze von 20.350 € liegt. Wichtig: Das ist nur der Steueranteil — vom Brutto gehen zusätzlich die Sozialversicherungsbeiträge ab. Das vollständige Netto zeigt der Brutto-Netto-Rechner. Alle Werte folgen dem amtlichen PAP 2026. Wäre derselbe Lohn in Klasse VI zu versteuern (etwa als Zweitjob), läge die Lohnsteuer mit rund 989 € fast doppelt so hoch — weil dort kein Grundfreibetrag und keine weiteren Pauschalen berücksichtigt werden. Das zeigt, wie stark allein die Steuerklasse den monatlichen Abzug verschiebt, obwohl die Jahressteuer am Ende dieselbe bleibt.',
      },
      {
        typ: 'statistik',
        titel: 'Lohnsteuer-Eckwerte 2026',
        werte: [
          { label: 'Grundfreibetrag (Klasse I/II/IV)', wert: '12.348 €', hinweis: 'bis hierhin fällt keine Lohnsteuer an' },
          { label: 'Arbeitnehmer-Pauschbetrag', wert: '1.230 €', hinweis: 'im PAP automatisch berücksichtigt' },
          { label: 'Soli-Freigrenze (Jahres-LSt)', wert: '20.350 €', hinweis: '40.700 € in Klasse III (Splitting)' },
          { label: 'Kirchensteuersatz', wert: '8 % / 9 %', hinweis: 'Bayern und Baden-Württemberg 8 %, sonst 9 %' },
        ],
      },
      {
        typ: 'text',
        titel: 'Lohnsteuer im Gesamtbild',
        html: `<p><strong>Lohnsteuer und Einkommensteuer</strong> sind nicht zwei Steuern, sondern zwei Erhebungsformen derselben Steuer. Die Lohnsteuer ist die unterjährige Vorauszahlung, die der Arbeitgeber monatlich abführt; die Einkommensteuer ist die endgültige Abrechnung über die Steuererklärung. Am Jahresende wird die gezahlte Lohnsteuer auf die Jahressteuer angerechnet — daraus ergibt sich eine Erstattung oder Nachzahlung. Die Jahres-Einkommensteuer auf das zu versteuernde Einkommen berechnet der Einkommensteuer-Rechner.</p><p>Außerdem ist die Lohnsteuer nur <strong>ein Teil der monatlichen Abzüge</strong>. Vom Bruttolohn gehen zusätzlich die <strong>Sozialversicherungsbeiträge</strong> ab — Kranken-, Pflege-, Renten- und Arbeitslosenversicherung. Erst nach Steuer und Sozialabgaben bleibt das Netto übrig. Dieser Rechner zeigt bewusst nur den Steueranteil; die vollständige Rechnung vom Brutto zum Netto übernimmt der Brutto-Netto-Rechner. Diese Trennung ist gewollt: Wer nur die steuerliche Wirkung einer Steuerklasse oder eines Freibetrags verstehen will, sieht sie hier isoliert, ohne dass die Sozialabgaben das Bild überlagern. So lässt sich etwa nachvollziehen, warum ein Wechsel von Klasse V in III den Steuerabzug stark senkt, während die Sozialabgaben davon völlig unberührt bleiben — sie richten sich allein nach dem Bruttolohn, nicht nach der Steuerklasse.</p>`,
      },
      {
        typ: 'text',
        titel: 'Freibetrag eintragen lassen — sofort mehr Netto',
        html: `<p>Wer hohe abziehbare Aufwendungen hat, muss nicht bis zur Steuererklärung warten: Mit einem <strong>Lohnsteuerfreibetrag</strong> wird der Betrag schon beim monatlichen Abzug berücksichtigt, sodass sofort mehr Netto übrig bleibt. Beantragt wird er mit dem „Antrag auf Lohnsteuer-Ermäßigung" beim Finanzamt (online über Elster); er gilt bis zu zwei Jahre.</p><p>Typische Gründe sind eine <strong>Pendlerpauschale über 1.230 € im Jahr</strong> (ab etwa 15 km einfacher Strecke), ein Behinderten-Pauschbetrag, Unterhaltsleistungen oder Kinderbetreuungskosten. Der eingetragene Freibetrag senkt die Bemessungsgrundlage für die Lohnsteuer und damit den monatlichen Abzug — die Gesamtsteuer ändert sich dadurch nicht, nur ihre Verteilung über das Jahr. Wer keinen Freibetrag einträgt, bekommt zu viel gezahlte Lohnsteuer später über die Steuererklärung zurück. Der Vorteil eines eingetragenen Freibetrags ist also vor allem die frühere Liquidität: Das Geld steht Monat für Monat zur Verfügung, statt erst als Erstattung im Folgejahr. Umgekehrt ist ein Freibetrag kein Geschenk — er nimmt die spätere Erstattung nur vorweg. Wer dagegen einen Freibetrag zu hoch ansetzt, riskiert eine Nachzahlung; das Finanzamt prüft die Angaben daher und verlangt belastbare Nachweise.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Was den Lohnsteuerabzug bestimmt',
        punkte: [
          'Die Steuerklasse (I–VI) — sie entscheidet über die berücksichtigten Freibeträge.',
          'Die Höhe des Bruttolohns — je höher, desto progressiv höher der Abzug.',
          'Eingetragene Freibeträge (Pendlerpauschale, Behinderung u. a.) senken den Abzug sofort.',
          'Die Kirchensteuerpflicht — 8 % (Bayern, Baden-Württemberg) oder 9 % der Lohnsteuer.',
          'Die Vorsorgepauschale für Kranken-, Pflege- und Rentenversicherung (im PAP enthalten).',
          'Der Solidaritätszuschlag — nur oberhalb der Freigrenze von 20.350 € Jahres-Lohnsteuer.',
          'Der Krankenkassen-Zusatzbeitrag und die Kinderzahl beeinflussen die Vorsorgepauschale und damit den Abzug leicht.',
          'Nicht für die Jahressteuer relevant: Die Klassenwahl verschiebt nur den Zahlungszeitpunkt.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Werte nach amtlichem PAP 2026 — Schätzung, keine Steuerberatung',
        text: 'Dieser Rechner berechnet die Lohnsteuer nach dem amtlichen Programmablaufplan (PAP) 2026 des Bundesfinanzministeriums — demselben Algorithmus, den auch Lohnabrechnungsprogramme verwenden (Grundfreibetrag 12.348 €). Die Ergebnisse sind eine sehr genaue Orientierung; im Einzelfall können Abweichungen durch den individuellen Krankenkassen-Zusatzbeitrag, eine private Krankenversicherung oder weitere Faktoren entstehen. Es handelt sich um keine verbindliche Steuerfestsetzung und keine Steuerberatung. Die amtliche, kostenlose Berechnung bietet der BMF-Steuerrechner unter bmf-steuerrechner.de. Maßgeblich für die endgültige Steuer ist die Veranlagung durch das Finanzamt. Die hier gezeigten Beispielwerte sind auf volle Euro gerundet und gehen vom häufigsten Fall aus (gesetzlich versichert, Zusatzbeitrag rund 2,9 %, keine Kinder beim Pflegeversicherungs-Satz, Arbeitsort außerhalb Sachsens); abweichende Konstellationen verschieben den Abzug leicht. In Sachsen ist der Pflegebeitrag der Beschäftigten höher (§ 58 Abs. 3 SGB XI), dadurch steigt die Vorsorgepauschale und die Lohnsteuer sinkt um ein paar Euro im Monat.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Zu viel gezahlte Lohnsteuer gibt es zurück',
        text: 'Zu viel einbehaltene Lohnsteuer ist nicht verloren: Wer Werbungskosten über dem Pauschbetrag, Sonderausgaben oder außergewöhnliche Belastungen hatte, bekommt den zu viel gezahlten Anteil über die Steuererklärung zurück — im Schnitt mehrere Hundert Euro. Besonders bei Steuerklasse V oder einem unterjährigen Jobwechsel lohnt sich die Erklärung fast immer. Wie hoch die Erstattung ausfallen könnte, schätzt der Steuererstattungs-Rechner. Die Abgabe lohnt sich auch freiwillig: Bis zu vier Jahre rückwirkend kann eine Steuererklärung noch eingereicht werden. Wer dagegen einen eingetragenen Freibetrag nutzt, hat das Geld bereits unterjährig erhalten und bekommt entsprechend weniger zurück — beides führt zum gleichen Jahresergebnis, nur zu unterschiedlichen Zeitpunkten.',
      },
    ],
    quellen: [
      { titel: '§ 39b EStG — Durchführung des Lohnsteuerabzugs', url: 'https://www.gesetze-im-internet.de/estg/__39b.html', hinweis: 'Berechnung der Lohnsteuer nach dem Programmablaufplan; Steuerklassen-Tarif. Stand 2026.' },
      { titel: '§ 38 EStG — Erhebung der Lohnsteuer', url: 'https://www.gesetze-im-internet.de/estg/__38.html', hinweis: 'Lohnsteuer als Vorauszahlung; Einbehalt und Abführung durch den Arbeitgeber.' },
      { titel: 'BMF — amtlicher Steuerrechner', url: 'https://www.bmf-steuerrechner.de', hinweis: 'Offizielle, kostenlose Berechnung von Lohn- und Einkommensteuer nach dem PAP.' },
    ],
  },
];
