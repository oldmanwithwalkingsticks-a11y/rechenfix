import type { RechnerConfig } from './types';
import { SPRITPREISE_REFERENZ } from '@/lib/berechnungen/spritpreise-parameter';
import { STROMPREIS_2026 } from '@/lib/berechnungen/strompreis';
import { restwertFaktor, wertverlustRate, type WertverlustTyp } from '@/lib/berechnungen/wertverlust-auto';
import { berechneAutokosten } from '@/lib/berechnungen/autokosten';
import { ADAC_AUTOKOSTEN, ADAC_GEBRAUCHT } from '@/lib/berechnungen/adac-autokosten';
import { ELEKTRO_BEFREIUNG, SOCKEL_PRO_100CCM } from '@/lib/berechnungen/kfz-steuer-parameter';
import {
  berechneEautoFoerderung,
  eautoEinkommensgrenze,
  eautoFoerderBetraege,
  eautoStufeAb,
  EAUTO_FOERDER_STUFEN,
  EAUTO_EINKOMMENSGRENZE_BASIS,
  EAUTO_EINKOMMENSGRENZE_JE_KIND,
  EAUTO_EINKOMMENSGRENZE_HOECHSTENS,
  EAUTO_PHEV_CO2_HOECHSTENS,
  EAUTO_PHEV_REICHWEITE_MINDESTENS,
  EAUTO_ZULASSUNG_AB,
  EAUTO_BEV_ZULASSUNG_BIS,
  EAUTO_PHEV_ZULASSUNG_BIS,
  EAUTO_RICHTLINIE_VOM,
  EAUTO_RICHTLINIE_BIS,
  EAUTO_ANTRAGSFRIST_MONATE,
  EAUTO_MINDESTHALTEDAUER_MONATE,
  type EautoFahrzeugart,
  type EautoFoerderEingabe,
} from '@/lib/berechnungen/eauto-foerderung';
import {
  berechneEautoVerbrenner,
  evStandardEingabe,
  gleichstandText,
  kfzSteuerRichtwert,
  restwertRichtwert,
  EV_STANDARD,
  THG_ANGEBOTE_2027,
  VERGLEICHSWAGEN,
  type EautoVerbrennerErgebnis,
} from '@/lib/berechnungen/eauto-verbrenner';
import { LADEPREISE } from '@/lib/berechnungen/ladepreise-parameter';
import { berechneEautoReichweite, FAHRPROFIL_FAKTOR, KLIMA_FAKTOR, TEMP_FAKTOR } from '@/lib/berechnungen/eauto-reichweite';
import { ALLTAG_MEHRVERBRAUCH, ALLTAG_QUELLE, alltagsverbrauch, AUTOBAHN_AUFSCHLAG, reichweitenverlust, VERBRAUCH_EINFLUSS, VERBRAUCH_QUELLEN } from '@/lib/berechnungen/alltagsverbrauch';
import { LEASINGFAKTOR_MARKT, LEASINGFAKTOR_SKALA } from '@/lib/berechnungen/leasingfaktor';
import { bremswegPhysik, FAHRBAHNEN, FAUSTFORMEL_A_NORMAL, faustformelWege, type FahrbahnId } from '@/lib/berechnungen/bremsweg';
import {
  berechneTaxi, getAktivePhase, getNaechstePhase, taxiSpannen, TARIFE_STAND, TAXI_STAEDTE, type TaxiTarifPhase,
} from '@/lib/berechnungen/taxi';

// Lokale Helfer für deutsche Zahlformatierung in den W19-Content-Bausteinen
// (Komma als Dezimaltrenner). Nur in diesem Modul verwendet.
const eur = (n: number, dezimal = 2) => n.toFixed(dezimal).replace('.', ',');
const datumDe = (iso: string) => iso.split('-').reverse().join('.');
const eurT = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Reichweiten-Rechner: Beispiel Winter, Autobahn, Heizung aus dem Rechenkern (vorher „≈ 215 km“, der Rechner zeigt 214).
const RW = berechneEautoReichweite({ akku: 60, wltp: 400, profil: 'autobahn', temp: '0bis10', klima: true, fahrstil: 'normal', strompreis: 0 })!;
const RW_KM = Math.round(RW.realReichweite);
const rwMinus = (faktor: number) => Math.round((1 - faktor) * 100); // Reichweite, die der Faktor kostet, in Prozent
const RW_AUTOBAHN_PLUS = Math.round((FAHRPROFIL_FAKTOR.stadt / FAHRPROFIL_FAKTOR.autobahn - 1) * 100); // Mehrverbrauch gegenüber der Stadt

// Verbrenner im Alltag: Mehrverbrauch gegenüber der Herstellerangabe, Beispiel 50-Liter-Tank und 6,5 L/100 km.
const MV_BENZIN = eur(ALLTAG_MEHRVERBRAUCH.benzin, 0);
const MV_DIESEL = eur(ALLTAG_MEHRVERBRAUCH.diesel, 0);
const MV_MINUS = `${eur(reichweitenverlust('diesel'), 0)} bis ${eur(reichweitenverlust('benzin'), 0)} %`;
const MV_65 = alltagsverbrauch(6.5, 'benzin');

// Bremsweg-Rechner: „halber Tacho“ sind v ÷ 2 Meter bei v ÷ 3,6 Metern pro Sekunde, also bei jedem Tempo 1,8 Sekunden.
const HALBER_TACHO_SEKUNDEN = eur(3.6 / 2, 1);
// Nässe, Schnee, Eis: Bremsweg bei 50 km/h und Vielfaches gegenüber trockener Fahrbahn, wie der Rechner physikalisch rechnet.
const bwA = (id: FahrbahnId) => FAHRBAHNEN.find((f) => f.id === id)!.a;
const bw50 = (id: FahrbahnId) => eur(bremswegPhysik(50, bwA(id)), 1);
const bwMal = (id: FahrbahnId) => eur(bwA('trocken') / bwA(id), 1);

// Leasingfaktor-Rechner: Durchschnitte und Skala von LeasingMarkt.de
const LF = LEASINGFAKTOR_MARKT;
const [LF_TOP, LF_SEHR_GUT, LF_GUT, LF_OKAY, LF_TEUER] = LEASINGFAKTOR_SKALA;

// Spritpreise: ADAC-Bundesschnitt, Stand laut SPRITPREISE_REFERENZ.stand
const STAND_DE = datumDe(SPRITPREISE_REFERENZ.stand);
// Haushaltsstrompreis in €/kWh aus der zentralen SSOT (dort in ct gefuehrt).
const STROM = STROMPREIS_2026.durchschnitt_bdew / 100;

// W185: Beispiel des spritkosten-rechner (250 km, 7,5 l/100 km) rechnet mit dem
// SSOT-Preis, mit dem auch der Rechner startet (vorher fest 1,65 €/l → 30,94 €).
// Rundung wie berechneSpritkosten (Math.round auf Cent).
const SK_KOSTEN = Math.round((250 / 100) * 7.5 * SPRITPREISE_REFERENZ.superE10 * 100) / 100;
// Energiekosten-Vorteil E-Auto (18 kWh) gegen Benziner (7 l) bei 15.000 km im Jahr; daraus die
// Jahre, bis ein Mehrpreis von 5.000 bzw. 10.000 € ausgeglichen ist.
const SK_EV_VORTEIL = 150 * (7 * SPRITPREISE_REFERENZ.superE10 - 18 * STROM);
const SK_EV_JAHRE = (mehrpreis: number) => Math.round(mehrpreis / SK_EV_VORTEIL);

// spritkosten-rechner, FAQ Diesel oder Benziner: 15.000 km im Jahr, 6 statt 7 L/100 km. Dagegen steht der Hubraumanteil der
// Kfz-Steuer bei 2,0 Litern (20 angefangene 100 cm³). Kippen die Preise, sagt der Satz es selbst.
const SK_DIESEL = 150 * (7 * SPRITPREISE_REFERENZ.superE10 - 6 * SPRITPREISE_REFERENZ.diesel);
const SK_DIESEL_STEUER = 20 * (SOCKEL_PRO_100CCM.diesel - SOCKEL_PRO_100CCM.benzin);
const SK_DIESEL_AB = Math.round((15 * SK_DIESEL_STEUER) / SK_DIESEL) * 1000;
const SK_DIESEL_SATZ = SK_DIESEL > 0
  ? `Bei 15.000 km im Jahr, 6 statt 7 Litern auf 100 km und den aktuellen Preisen spart der Diesel rund ${Math.round(SK_DIESEL)} € Sprit im Jahr. Der Hubraumanteil der Kfz-Steuer ist bei 2,0 Litern aber um ${SK_DIESEL_STEUER} € höher. Allein das gleicht der Diesel erst ab rund ${eurT(SK_DIESEL_AB)} km im Jahr aus, ein höherer Kaufpreis kommt noch dazu.`
  : 'Bei den aktuellen Preisen gleicht der niedrigere Verbrauch den höheren Literpreis nicht aus: Bei 6 statt 7 Litern auf 100 km spart der Diesel beim Sprit nichts, die Kfz-Steuer ist trotzdem höher.';
const VE = VERBRAUCH_EINFLUSS;
const SK_TAGESSPANNE = 0.13; // € je Liter zwischen teuerster und günstigster Stunde, Schnitt 2025 (ADAC, Quelle „Wann ist Tanken am günstigsten?“)

// Ganze Euro mit deutschem Tausenderpunkt. Bewusst ohne toLocaleString:
// bei knapper ICU-Ausstattung faellt das auf englische Trennzeichen zurueck.

// Beispielfahrzeug des autokosten-rechner = seine Startwerte (25.000 €, 5 Jahre, 15.000 km/Jahr,
// 7 l/100 km Benzin zum SSOT-Spritpreis, 80 €/Monat Versicherung, 150 € Steuer, 600 € Wartung,
// 400 € Reifen, 120 € TÜV alle 2 Jahre, 15 €/Monat Pflege), gerechnet mit der Rechner-Lib.
// W182: vorher eigene Annahmen (Wartung 650 €, Parken 540 €, Steuer+TÜV 185 €) mit 6.599,50 € statt
// der 6.614 € des Rechners bei 1,75 €/l; der Rechner startete wegen eines useEffect ebenfalls mit 1,75 €.
const akErgebnis = (km: number) => berechneAutokosten({
  kaufpreis: 25000, fahrzeugAlter: 0, haltedauer: 5, finanzierung: 'bar', monatlicheRate: 350,
  versicherungMonat: 80, kfzSteuerJahr: 150, fahrleistungJahr: km, verbrauch: 7, antrieb: 'benzin',
  kraftstoffpreis: SPRITPREISE_REFERENZ.superE10, wartungJahr: 600, reifenJahr: 400, tuevZweiJahre: 120,
  parkkostenMonat: 0, waschanlagePflegeMonat: 15,
})!;
const akJahr = (km: number) => akErgebnis(km).gesamtJahr;
const AK = akErgebnis(15000);
const AK_GESAMT = AK.gesamtJahr;
const akBlock = (label: string) => AK.kostenBloecke.find((b) => b.label === label)?.jahr ?? 0;
const akAnteil = (n: number) => Math.round((n / AK_GESAMT) * 100);
// Fixkosten des Beispiels: genau die Posten, die der Text aufzählt (Stellplatz im Beispiel 0 €).
const AK_FIX = ['Wertverlust', 'Versicherung', 'Kfz-Steuer', 'TÜV / HU+AU'].reduce((s, l) => s + akBlock(l), 0);
const AK_VARIABEL = AK_GESAMT - AK_FIX;
// Restwerte des 25.000-€-Beispiels und die Jahresraten aus lib/berechnungen/wertverlust-auto.ts, nichts getippt.
const akRest = (jahre: number, typ: WertverlustTyp = 'verbrenner') => `${eurT(25_000 * restwertFaktor(jahre, typ))} €`;
const akRestAnteil = (jahre: number, typ: WertverlustTyp = 'verbrenner') => Math.round(restwertFaktor(jahre, typ) * 100);
const akRate = (jahr: number, typ: WertverlustTyp = 'verbrenner') => Math.round(wertverlustRate(jahr - 1, typ) * 100);
// Vergleichswerte des ADAC (lib/berechnungen/adac-autokosten.ts): Neuwagen, fünf Jahre, 15.000 km im Jahr, mit Wertverlust.
const ADAC_GOLF = ADAC_AUTOKOSTEN.golf;
const ADAC_MIN = ADAC_AUTOKOSTEN.guenstigstes;
const ADAC_GOLF_WV = Math.round((ADAC_GOLF.wertverlustMonat / ADAC_GOLF.monat) * 100);

// Taxi-Rechner: Tarife, Spannen und Stadt-Vergleich aus lib/berechnungen/taxi.ts, nichts getippt. Beschlossene Tarife
// stehen mit Datum daneben, damit der Vergleich auch zwischen Stichtag und nächstem Build stimmt.
const TX_HEUTE = new Date();
const TX_STAND = datumDe(TARIFE_STAND);
const TX_SPANNEN = taxiSpannen(TX_HEUTE);
const txSpanne = ([von, bis]: [number, number], dezimal = 2) => `${eur(von, dezimal)}–${eur(bis, dezimal)}`;
const txKurz = (p: TaxiTarifPhase) => `${eur(p.grundTag)} € + ${eur(p.stufen[0].preisTag)} €/km`;
const txStaffel = (p: TaxiTarifPhase) => p.stufen.length === 1
  ? 'ein Preis für alle Kilometer'
  : p.stufen.slice(1).map((s) => `ab ${s.abKm} km ${eur(s.preisTag)} €/km`).join(', ');
const TX_VERGLEICH = TAXI_STAEDTE
  .map((stadt) => ({ stadt, phase: getAktivePhase(stadt, TX_HEUTE), naechste: getNaechstePhase(stadt, TX_HEUTE) }))
  .sort((x, y) => x.phase.grundTag - y.phase.grundTag)
  .map(({ stadt, phase, naechste }) => ({
    label: stadt.name,
    wert: txKurz(phase),
    hinweis: `${txStaffel(phase)}; 10 km kosten ${eur(berechneTaxi(stadt.id, 10, false, 0, TX_HEUTE)!.fahrpreis)} €`
      + (naechste ? `. Ab ${datumDe(naechste.gueltigAb)}: ${txKurz(naechste)}` : ''),
  }));
// Hamburg nennt für 10 km nach dem Tarif ab 01.02.2027 rund 36,66 € (Pressemitteilung vom 15.12.2026).
const TX_HAMBURG_10KM = 36.66;
const TX_HAMBURG_OHNE_WARTEN = berechneTaxi('hamburg', 10, false, 0, new Date('2027-02-01T12:00:00'))!.fahrpreis;

// E-Auto-Förderrechner: Beträge, Grenzen, Zeiträume und alle Beispielergebnisse aus
// lib/berechnungen/eauto-foerderung.ts (Förderrichtlinie vom 19.05.2026), nichts getippt.
const efBetraege = (art: EautoFahrzeugart) =>
  EAUTO_FOERDER_STUFEN.flatMap((s) => eautoFoerderBetraege(s, art)).filter((b): b is number => b !== null);
const EF_BEV_MAX = Math.max(...efBetraege('bev'));
const EF_BEV_MIN = Math.min(...efBetraege('bev'));
const EF_PHEV_MAX = Math.max(...efBetraege('phev'));
const EF_PHEV_MIN = Math.min(...efBetraege('phev'));
// Abstand je Kind und Abstand Plug-in-Hybrid zu reinem E-Auto, in der ersten Stufe abgelesen;
// gilt laut Tabelle in jeder Zelle (scripts/verify-eauto-foerderung.ts prüft die ganze Tabelle).
const EF_KIND_PLUS = EAUTO_FOERDER_STUFEN[0].bev[1]! - EAUTO_FOERDER_STUFEN[0].bev[0]!;
const EF_PHEV_ABSTAND = EAUTO_FOERDER_STUFEN[0].bev[0]! - EAUTO_FOERDER_STUFEN[0].phev[0]!;
const EF_STUFE1_BIS = EAUTO_FOERDER_STUFEN[0].bisEinkommen;
const EF_LETZTE_BIS = EAUTO_FOERDER_STUFEN[EAUTO_FOERDER_STUFEN.length - 1].bisEinkommen;
// Euro mit Tausenderpunkt; Durchschnitte, die auf 50 Cent enden, mit zwei Nachkommastellen.
const efEur = (n: number) =>
  Number.isInteger(n) ? eurT(n) : `${eurT(Math.trunc(n))},${String(Math.round((n % 1) * 100)).padStart(2, '0')}`;
const efStufe = (i: number) => `${eurT(eautoStufeAb(i))} bis ${eurT(EAUTO_FOERDER_STUFEN[i].bisEinkommen)} €`;
const efTabelle = (art: EautoFahrzeugart) =>
  EAUTO_FOERDER_STUFEN.map((s, i) => [
    efStufe(i),
    ...eautoFoerderBetraege(s, art).map((b) => (b === null ? 'nicht förderfähig' : `${eurT(b)} €`)),
  ]);
const efRechne = (e: Partial<EautoFoerderEingabe>) =>
  berechneEautoFoerderung({
    fahrzeugart: 'bev', phevBedingungErfuellt: true, haushalt: 'allein',
    bescheidePerson1: [0, 0], bescheidePerson2: [0, 0], kinder: 0, ...e,
  });
const efJahr = (iso: string) => iso.slice(0, 4);
const efDatum = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
// Beispiel 1 = Startwerte des Rechners (gemeinsam veranlagt, 58.000 € und 54.000 €, ein Kind)
const EF_B1_BESCHEIDE: [number, number] = [58_000, 54_000];
const EF_B1 = efRechne({ haushalt: 'gemeinsam', bescheidePerson1: EF_B1_BESCHEIDE, kinder: 1 });
const EF_B1_PHEV = efRechne({ haushalt: 'gemeinsam', bescheidePerson1: EF_B1_BESCHEIDE, kinder: 1, fahrzeugart: 'phev' });
// Beispiel 2: Paar mit je eigenen Bescheiden, zwei Kinder (und zum Vergleich ein Kind)
const EF_B2_P1: [number, number] = [47_000, 49_000];
const EF_B2_P2: [number, number] = [36_000, 40_000];
const EF_B2 = efRechne({ haushalt: 'getrennt', bescheidePerson1: EF_B2_P1, bescheidePerson2: EF_B2_P2, kinder: 2 });
const EF_B2_EIN_KIND = efRechne({ haushalt: 'getrennt', bescheidePerson1: EF_B2_P1, bescheidePerson2: EF_B2_P2, kinder: 1 });
// Beispiel 3: allein, Plug-in-Hybrid, ohne Kind
const EF_B3_BESCHEIDE: [number, number] = [42_000, 44_000];
const EF_B3 = efRechne({ fahrzeugart: 'phev', bescheidePerson1: EF_B3_BESCHEIDE });
// Kinder heben die Grenze: 82.000 € ohne Kind und mit einem Kind
const EF_K_BESCHEIDE: [number, number] = [82_000, 82_000];
const EF_K0 = efRechne({ bescheidePerson1: EF_K_BESCHEIDE, kinder: 0 });
const EF_K1 = efRechne({ bescheidePerson1: EF_K_BESCHEIDE, kinder: 1 });
// Grenzfall Durchschnitt mit 50 Cent
const EF_GF_BESCHEIDE: [number, number] = [EF_STUFE1_BIS, EF_STUFE1_BIS + 1];
const EF_GF = efRechne({ bescheidePerson1: EF_GF_BESCHEIDE });
const EF_GF_UNTEN = efRechne({ bescheidePerson1: [EF_STUFE1_BIS, EF_STUFE1_BIS] });
// Fristen bei Erstzulassung am 15.03.2026
const EF_FRIST_ZULASSUNG = '2026-03-15';
const EF_FRIST = efRechne({ haushalt: 'gemeinsam', bescheidePerson1: EF_B1_BESCHEIDE, kinder: 1, erstzulassung: EF_FRIST_ZULASSUNG });

// E-Auto-oder-Verbrenner-Rechner: jede Zahl der Beispiele aus lib/berechnungen/eauto-verbrenner.ts. Ändern sich Sprit-
// oder Strompreis, ändern sich die Beträge mit; Sätze, deren Aussage dabei kippen könnte, baut evAbstand().
const ev = (abweichung: Parameters<typeof evStandardEingabe>[0] = {}) => berechneEautoVerbrenner(evStandardEingabe(abweichung))!;
const EVS = EV_STANDARD;
const EV_B = ev(); // Startwerte: zwei Kompaktwagen, ohne Förderung
const EV_E = evStandardEingabe();
const EV_KM = EVS.fahrleistungJahr * EVS.haltedauer;
const evAbstand = (r: EautoVerbrennerErgebnis) =>
  r.vorteilEauto === 0 ? 'beide gleich' : `${r.vorteilEauto > 0 ? 'E-Auto' : 'Verbrenner'} um ${eurT(Math.abs(r.vorteilEauto))} €`;
const evSatz = (r: EautoVerbrennerErgebnis, zusatz = '') =>
  r.vorteilEauto === 0
    ? 'Beide kosten gleich viel.'
    : `${r.vorteilEauto > 0 ? 'Das E-Auto' : 'Der Verbrenner'} ist${zusatz} um ${eurT(Math.abs(r.vorteilEauto))} € günstiger.`;
const evGleich = (r: EautoVerbrennerErgebnis) => {
  const g = r.gleichstand;
  if (g.art === 'immer') return 'bei jeder Fahrleistung';
  if (g.art === 'nie') return 'nie';
  if (g.art === 'bis') return `nur bis ${eurT(g.km)} km`;
  return g.km > 100_000 ? 'bei keiner üblichen Fahrleistung' : `ab ${eurT(g.km)} km`;
};
// Kleinster und größter Zuschuss für ein reines E-Auto (EF_BEV_MIN, EF_BEV_MAX) als Rechenfälle
const EV_F_MIN = ev({ eauto: { foerderung: EF_BEV_MIN } });
const EV_F_MAX = ev({ eauto: { foerderung: EF_BEV_MAX } });
const EV_UNTERWEGS = ev({ eauto: { anteilZuhause: 0, wallbox: 0 } });
const EV_SOLAR = ev({ eauto: { preisZuhause: LADEPREISE.pvEigen } });
const EV_DIESEL = ev({ kraftstoff: 'diesel' });
const EV_REST_PLUS = ev({ eauto: { restwertProzent: EV_E.eauto.restwertProzent + 5 } });
const evZeile = (fall: string, r: EautoVerbrennerErgebnis) => [
  fall, `${eurT(r.eauto.gesamt)} €`, `${eurT(r.verbrenner.gesamt)} €`, evAbstand(r), evGleich(r),
];
// Ein Aufschlag von 20 Cent je Liter, gerechnet über Menge × Preis
const EV_LITER = (EV_KM / 100) * EVS.verbrenner.benzin.verbrauch;
const EV_KWH = (EV_KM / 100) * EVS.eauto.verbrauch;
const evCt = (n: number) => (Math.abs(n * 100 - Math.round(n * 100)) < 0.05 ? String(Math.round(n * 100)) : eur(n * 100, 1)); // 37 oder 42,6
const evLangeHalten = ev({ haltedauer: 8 });
// Kosten ohne Energie und Energie-Ersparnis je Kilometer Jahresfahrleistung über die Haltedauer (Kilometer-Schwelle)
const EV_FEST_E = EV_B.eauto.gesamt - EV_B.eauto.energie;
const EV_FEST_V = EV_B.verbrenner.gesamt - EV_B.verbrenner.energie;
const EV_SPART_JE_KM = ((EV_B.verbrenner.energieJe100km - EV_B.eauto.energieJe100km) / 100) * EVS.haltedauer;

export const autoRechner: RechnerConfig[] = [
  {
    slug: 'spritkosten-rechner',
    letzteAktualisierung: '2026-12-27',
    zeigtAuthorBio: true,
    titel: 'Spritkostenrechner',
    beschreibung: 'Spritkosten und Fahrtkosten berechnen: Benzinverbrauch, Kosten pro Kilometer und Gesamtkosten für jede Strecke.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Spritkostenrechner 2026 — Benzin & Diesel',
    metaDescription: 'Spritkosten berechnen: Benzinkosten und Fahrtkosten sofort ermitteln — mit Hin- und Rückfahrt, Kosten pro km und KI-Erklärung. Kostenlos.',
    keywords: ['spritkostenrechner', 'spritkosten berechnen', 'fahrtkosten rechner', 'benzinkosten', 'kosten pro km', 'tankkosten berechnen'],
    icon: '⛽',
    // W185: vorher fest 1,65 €/L = 30,94 €; jetzt SSOT-Preis (SPRITPREISE_REFERENZ.superE10).
    beispiel: `Beispiel: 250 km bei 7,5 L/100km und ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L = (250 ÷ 100) × 7,5 × ${eur(SPRITPREISE_REFERENZ.superE10, 3)} = ${eur(SK_KOSTEN)} €`,
    // W19-Pilot → Goldstandard (~1.500 W): Modulare Content-Bausteine. Benzin/Diesel-Werte
    // aus SPRITPREISE_REFERENZ (ADAC-Bundesschnitt, Stand laut SPRITPREISE_REFERENZ.stand) zur Build-Zeit eingesetzt.
    // Strom-Vergleich: Haushaltsstrompreis aus STROMPREIS_2026.durchschnitt_bdew
    // (BDEW, Stand in STROMPREIS_META), Verbrauchsannahme ~18 kWh/100km. Nicht hartkodieren.
    // — im Text als Annahme gekennzeichnet, reine Energiekosten ohne Anschaffung/Steuer/Wartung.
    // erklaerung bleibt als Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was kostet eine Fahrt wirklich?',
        html: `<p>Der Spritkostenrechner zeigt in Sekunden, was eine Strecke tatsächlich kostet — egal ob Urlaubsreise, täglicher Arbeitsweg oder Reisekostenabrechnung. Sie geben Entfernung, Durchschnittsverbrauch und den aktuellen Spritpreis ein, optional erweitert auf Hin- und Rückfahrt.</p><p>Sofort erhalten Sie die Gesamtkosten, den Verbrauch in Litern und die Kosten pro Kilometer. Der größte Hebel für ein realistisches Ergebnis ist Ihr <strong>tatsächlicher</strong> Verbrauch: Nach Messungen der EU-Kommission verbrauchten Benziner der Zulassung ${ALLTAG_MEHRVERBRAUCH.zulassung} im Schnitt ${MV_BENZIN} % mehr, als der Hersteller nach WLTP angibt, Diesel ${MV_DIESEL} %. Wer den Bordcomputer-Langzeitwert oder zwei bis drei eigene Tankfüllungen mittelt, rechnet deutlich genauer.</p><p>Warum die Herstellerangabe so oft danebenliegt, hat mehrere Gründe. Der WLTP-Normzyklus wird unter standardisierten Laborbedingungen ermittelt; reale Fahrten weichen davon ab. <strong>Stadtverkehr</strong> mit ständigem Anfahren treibt den Verbrauch nach oben, schnelle <strong>Autobahnfahrt</strong> ebenfalls, während gleichmäßige Landstraßenfahrt am sparsamsten ist. Dazu kommen <strong>Beladung</strong>, Dachträger und die <strong>Jahreszeit</strong>: Im Winter erhöhen kalter Motor, Sitzheizung und höherer Rollwiderstand den Verbrauch spürbar. Der eigene Bordcomputer-Langzeitwert bildet all das bereits ab und ist deshalb die beste Eingabe für den Rechner.</p>`,
      },
      {
        typ: 'text',
        titel: 'Was den Spritverbrauch in der Praxis beeinflusst',
        html: `<p>Der Verbrauch ist keine feste Zahl, sondern hängt von vielen Faktoren ab — die meisten davon kann man beeinflussen.</p><p><strong>Fahrweise:</strong> Wer vorausschauend fährt, früh hochschaltet und unnötigen Ballast weglässt, braucht laut ADAC bis zu ${VE.fahrweise} % weniger. <strong>Kurzstrecke und Kaltstart:</strong> Direkt nach dem Start verbraucht ein Auto laut Umweltbundesamt umgerechnet rund ${VE.kaltstartLiter} L/100km, erst nach einigen Kilometern sinkt der Wert auf das übliche Maß. <strong>Reifendruck:</strong> 0,5 bar zu wenig kosten rund ${VE.reifen05bar} % mehr Sprit.</p><p><strong>Klimaanlage und Heizung:</strong> Die Klimaanlage kostet je nach Außentemperatur ${eur(VE.klima[0], 1)} bis ${eur(VE.klima[1], 1)} L/100km. <strong>Dachbox und Ballast:</strong> Eine Dachbox kostete im ADAC-Test bei 130 km/h im Schnitt ${VE.dachbox.prozent} % oder rund ${VE.dachbox.liter} L/100km, 100 kg Zuladung kosten bis zu ${eur(VE.zuladung100kg, 1)} L/100km. <strong>Geschwindigkeit:</strong> Der Luftwiderstand steigt mit dem Quadrat der Geschwindigkeit — wer auf der Autobahn von 130 auf 160 km/h beschleunigt, erhöht den Verbrauch überproportional. Mit 100 statt 120 km/h sind es laut Umweltbundesamt rund ${VE.tempo100} % weniger.</p>`,
      },
      {
        typ: 'text',
        titel: 'Die Formel — und worauf der Rechner basiert',
        html: `<p>Hinter dem Rechner steht eine einfache Formel: Spritkosten = (Strecke ÷ 100) × Verbrauch × Preis. Die Strecke wird durch 100 geteilt, weil der Verbrauch auf 100 Kilometer bezogen ist; das Ergebnis mal Verbrauch ergibt die getankten Liter, mal Literpreis die Kosten.</p><p>Drei Eingaben bestimmen also das Ergebnis — und jede sollte realistisch gewählt sein. Bei der <strong>Strecke</strong> lohnt der Blick auf die tatsächlich gefahrene Distanz statt der Luftlinie; Umwege, Staus und Parkplatzsuche kommen in der Praxis hinzu. Über den Schalter für <strong>Hin- und Rückfahrt</strong> verdoppelt der Rechner die Strecke automatisch.</p><p>Besonders nützlich ist der ausgewiesene Wert <strong>Kosten pro Kilometer</strong>. Er macht Fahrten unterschiedlicher Länge vergleichbar und ist die Basis für Reisekostenabrechnungen oder den Vergleich mit Bahn, Mietwagen oder Carsharing. Wer regelmäßig dienstlich fährt, kann so schnell prüfen, ob die übliche Kilometerpauschale die realen Kosten überhaupt deckt.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Aktuelle Spritpreise (ADAC-Bundesschnitt)',
        werte: [
          { label: 'Super E10', wert: `${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L`, hinweis: SPRITPREISE_REFERENZ.tankrabattHinweis },
          { label: 'Diesel', wert: `${eur(SPRITPREISE_REFERENZ.diesel, 3)} €/L`, hinweis: SPRITPREISE_REFERENZ.tankrabattHinweis },
          { label: 'Stand', wert: STAND_DE, hinweis: `Quelle: ${SPRITPREISE_REFERENZ.quelle}` },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Köln–München (575 km)',
        schritte: [
          { label: 'Strecke durch 100 teilen', formel: '575 km ÷ 100', ergebnis: '5,75' },
          { label: 'mal Verbrauch (Diesel, 7,0 L/100km)', formel: '5,75 × 7,0 L', ergebnis: '40,25 L' },
          { label: 'mal Dieselpreis', formel: `40,25 L × ${eur(SPRITPREISE_REFERENZ.diesel, 3)} €/L`, ergebnis: `${eur(5.75 * 7.0 * SPRITPREISE_REFERENZ.diesel)} €` },
        ],
        fazit: `Einfache Fahrt rund ${eur(5.75 * 7.0 * SPRITPREISE_REFERENZ.diesel, 0)} €, hin und zurück etwa ${eur(5.75 * 7.0 * SPRITPREISE_REFERENZ.diesel * 2, 0)} €. Kosten pro Kilometer: ${eur((5.75 * 7.0 * SPRITPREISE_REFERENZ.diesel) / 575)} €.`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Jährliche Pendlerkosten',
        schritte: [
          { label: 'Jahresfahrleistung (30 km × 2 × 220 Tage)', formel: '30 × 2 × 220', ergebnis: '13.200 km' },
          { label: 'Spritverbrauch (7 L/100km)', formel: '132 × 7 L', ergebnis: '924 L' },
          { label: 'mal Super E10', formel: `924 L × ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L`, ergebnis: `${eurT(132 * 7 * SPRITPREISE_REFERENZ.superE10)} €` },
        ],
        fazit: `Rund ${eurT(132 * 7 * SPRITPREISE_REFERENZ.superE10)} € Spritkosten pro Jahr allein fürs Pendeln (30 km einfache Strecke, Benziner). Die Entfernungspauschale — 2026 einheitlich 0,38 €/km ab dem 1. Kilometer für die einfache Strecke — federt einen Teil davon steuerlich ab; die Details klärt die Steuererklärung.`,
      },
      {
        typ: 'tabelle',
        titel: 'Durchschnittsverbrauch nach Fahrzeugklasse',
        kopf: ['Klasse', 'Benzin (L/100km)', 'Diesel (L/100km)', 'Beispielmodelle'],
        zeilen: [
          ['Kleinwagen', '5,0–6,5', '4,0–5,0', 'VW Polo, Opel Corsa'],
          ['Kompaktklasse', '6,0–7,5', '4,5–5,5', 'VW Golf, Ford Focus'],
          ['Mittelklasse', '7,0–9,0', '5,0–6,5', 'BMW 3er, Mercedes C-Klasse'],
          ['SUV', '8,0–11,0', '6,0–8,0', 'VW Tiguan, BMW X3'],
          ['Van/Transporter', '9,0–13,0', '7,0–9,0', 'VW Sharan, Mercedes Sprinter'],
        ],
        fussnote: `Richtwerte, der reale Verbrauch hängt stark von Fahrweise, Beladung und Streckenprofil ab. Zum Vergleich: Im Schnitt aller Pkw waren es ${VE.flotte.jahr} bei Benzinern ${eur(VE.flotte.benzin, 1)} und bei Dieseln ${eur(VE.flotte.diesel, 1)} L/100km (Kraftfahrt-Bundesamt).`,
      },
      {
        typ: 'diagramm',
        variante: 'balken',
        titel: 'Monatliche Spritkosten bei 1.000 km/Monat (Super E10)',
        daten: [
          { label: 'Kleinwagen', wert: Math.round(5.5 * 10 * SPRITPREISE_REFERENZ.superE10), einheit: '€' },
          { label: 'Kompaktklasse', wert: Math.round(6.75 * 10 * SPRITPREISE_REFERENZ.superE10), einheit: '€' },
          { label: 'Mittelklasse', wert: Math.round(8.0 * 10 * SPRITPREISE_REFERENZ.superE10), einheit: '€' },
          { label: 'SUV', wert: Math.round(9.5 * 10 * SPRITPREISE_REFERENZ.superE10), einheit: '€' },
        ],
        fussnote: `Annahme: 1.000 km/Monat, Super E10 ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L (ADAC, Stand ${STAND_DE}). Reale Kosten variieren mit Fahrweise und Tagespreis.`,
      },
      {
        typ: 'text',
        titel: 'Benzin, Diesel oder Elektro — die Kosten pro 100 km',
        html: `<p>Wie viel kostet die Energie für 100 Kilometer — unabhängig von Anschaffung, Steuer und Wartung? Ein grober Vergleich auf Basis der aktuellen Preise zeigt die Größenordnung.</p><p>Ein <strong>Benziner</strong> mit 7 Litern Super E10 auf 100 km kommt bei ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L auf rund ${eur(7 * SPRITPREISE_REFERENZ.superE10)} € pro 100 km. Ein <strong>Diesel</strong> mit 6 Litern auf 100 km liegt bei ${eur(SPRITPREISE_REFERENZ.diesel, 3)} €/L bei etwa ${eur(6 * SPRITPREISE_REFERENZ.diesel)} €. Ein <strong>Elektroauto</strong> mit einem angenommenen Verbrauch von 18 kWh/100 km kostet bei einem Haushaltsstrompreis von rund ${eur(STROM)} €/kWh etwa ${eur(18 * STROM)} € pro 100 km — wer zu Hause mit einem günstigeren Tarif oder eigenem Solarstrom lädt, fährt noch günstiger, beim teuren Schnellladen unterwegs dagegen deutlich teurer.</p><p>Wichtig zur Einordnung: Das ist ein <strong>reiner Energiekosten-Vergleich</strong>. Anschaffungspreis, Wertverlust, Kfz-Steuer, Versicherung und Wartung sind hier nicht enthalten und können das Gesamtbild stark verschieben. Der Vergleich ersetzt also keine Kaufentscheidung, zeigt aber den laufenden Energiekosten-Unterschied bei heutigen Preisen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Spritkosten über das Jahr — die größere Rechnung',
        html: `<p>Eine einzelne Fahrt wirkt überschaubar — über ein ganzes Jahr summieren sich die Spritkosten aber zu einem der größten variablen Posten beim Autofahren. Bei 15.000 km im Jahr und 7 Litern Super E10 auf 100 km kommt ein Benziner bei ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L auf etwa ${eurT(150 * 7 * SPRITPREISE_REFERENZ.superE10)} € pro Jahr. Ein vergleichbarer Diesel mit 6 Litern liegt bei ${eur(SPRITPREISE_REFERENZ.diesel, 3)} €/L bei rund ${eurT(150 * 6 * SPRITPREISE_REFERENZ.diesel)} €.</p><p>Diese Jahresbetrachtung macht klar, warum schon kleine Unterschiede ins Gewicht fallen: Ein Liter Mehrverbrauch auf 100 km bedeutet bei 15.000 km rund 150 zusätzliche Liter im Jahr — beim aktuellen Preis also gut ${eur(150 * SPRITPREISE_REFERENZ.superE10, 0)} € extra. Wer Fahrzeuge vergleicht oder über einen Wechsel nachdenkt, sollte deshalb nicht die einzelne Tankfüllung, sondern die Jahreskosten betrachten.</p><p>Der oft diskutierte Diesel-Vorteil entsteht genau hier: Der niedrigere Verbrauch macht sich vor allem bei hoher Fahrleistung bemerkbar. Auf den Literpreis kann man sich dabei allerdings nicht mehr verlassen — trotz rund 18 Cent niedrigerer Energiesteuer liegt Diesel derzeit über dem Preis für Super E10. Höhere Anschaffung, Kfz-Steuer und Wartung können den Vorteil bei Wenigfahrern allerdings aufzehren — die reine Spritrechnung ist nur ein Teil des Gesamtbildes.</p><p>Für einen vollständigen Kostenüberblick gehört zur Spritrechnung deshalb der Blick auf die weiteren Posten: Wertverlust, Versicherung, Kfz-Steuer, Wartung und Reparaturen machen über das Jahr oft mehr aus als der Sprit selbst. Der Spritkostenrechner deckt den variabelsten und am leichtesten beeinflussbaren Teil ab — die übrigen laufenden Kosten lassen sich mit einem Autokosten-Rechner ergänzen.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Kurzstrecke vs. Langstrecke',
        spalteA: 'Kurzstrecke (< 5 km)',
        spalteB: 'Langstrecke (> 20 km)',
        zeilen: [
          { kriterium: 'Verbrauch', a: 'deutlich höher (Kaltlauf)', b: 'niedriger (Betriebstemperatur erreicht)' },
          { kriterium: 'Motorverschleiß', a: 'erhöht (Kondenswasser, Kaltstart)', b: 'gering' },
          { kriterium: 'Kaltstart-Anteil', a: 'prägt die gesamte Fahrt', b: 'fällt kaum ins Gewicht' },
          { kriterium: 'Empfehlung', a: 'Rad oder ÖPNV prüfen', b: 'mit der Bahn vergleichen, zu mehreren fahren' },
        ],
      },
      {
        typ: 'text',
        titel: 'Spritpreise verstehen: Tagesschwankung & Zusammensetzung',
        html: `<p>Wer aufmerksam tankt, bemerkt: Der Preis an derselben Tankstelle schwankt im Tagesverlauf erheblich. Vom 1. April bis zum 31. Dezember 2026 dürfen Tankstellen ihre Preise nur einmal am Tag erhöhen, um 12 Uhr mittags. Solange das gilt, ist Sprit <strong>kurz vor 12 Uhr am günstigsten</strong> und direkt danach am teuersten: Im Mai 2026 stieg Super E10 mittags im Schnitt um 14,6 Cent je Liter, Diesel um 18,4 Cent (ADAC). Zum Jahreswechsel 2026/2027 fällt die 12-Uhr-Regel weg. Im Jahr 2025, noch ohne sie, lagen die Preise morgens zwischen 7 und 8 Uhr am höchsten und <strong>abends zwischen 19 und 20 Uhr am niedrigsten</strong>, mit rund 13 Cent Unterschied. Über ein Jahr summiert sich das bei regelmäßigem Tanken zu einem dreistelligen Betrag.</p><p>Auch die <strong>Zusammensetzung</strong> des Literpreises ist aufschlussreich. Nur ein Teil entfällt auf den eigentlichen Produktpreis für den Kraftstoff. Hinzu kommen feste Steuern und Abgaben: die Energiesteuer, der CO₂-Preis und obendrauf die Mehrwertsteuer von 19 %, die auch auf die anderen Bestandteile erhoben wird. Steuern und Abgaben machen damit einen erheblichen Anteil des Preises an der Zapfsäule aus.</p><p>Eine Besonderheit gilt 2026: Die Energiesteuer auf Benzin und Diesel ist zweimal befristet gesenkt worden, vom 1. Mai bis 30. Juni und erneut vom 1. Oktober bis 31. Dezember 2026, jeweils um 14,04 Cent je Liter, mit Mehrwertsteuer rund 16,7 Cent. Ob die hier genannten ADAC-Referenzwerte die Senkung enthalten, zeigt ihr Stand-Datum: Werte aus diesen Zeiträumen enthalten sie, Werte dazwischen nicht. Tagesaktuelle Preise zeigen Tank-Apps wie Tankerkönig oder der ADAC-Spritpreismonitor.</p>`,
      },
      {
        typ: 'text',
        titel: 'Tanken an der Autobahn und im Ausland',
        html: `<p>Wo man tankt, macht oft mehr aus als die Uhrzeit. <strong>Autobahn-Tankstellen</strong> waren im ADAC-Vergleich vom ${AUTOBAHN_AUFSCHLAG.erhebung} im Schnitt rund ${AUTOBAHN_AUFSCHLAG.schnitt} Cent je Liter teurer als Tankstellen abseits der Autobahn, je nach Bundesland ${AUTOBAHN_AUFSCHLAG.von} bis ${AUTOBAHN_AUFSCHLAG.bis} Cent. Bei 50 Litern sind das im Schnitt ${eur(AUTOBAHN_AUFSCHLAG.schnitt / 2)} €. Wer es einrichten kann, tankt an einer Abfahrt im Ort statt an der Raststätte.</p><p>Auch <strong>im Ausland</strong> unterscheiden sich die Preise erheblich, weil Steuern und Abgaben von Land zu Land variieren. In manchen Nachbarländern ist Sprit spürbar günstiger, in anderen teurer als in Deutschland. Für Grenzregionen und auf Urlaubsfahrten kann sich der Blick auf die dortigen Preise lohnen — viele Tank-Apps zeigen auch ausländische Tankstellen an.</p><p>In jedem Fall gilt: Zeitpunkt und Standort machen beim Tankpreis mehr aus als die Marke. Noch mehr bringt, weniger zu verbrauchen: ${VE.fahrweise} % weniger Verbrauch sind bei 15.000 km im Jahr und 7 L/100km rund ${eurT(150 * 7 * SPRITPREISE_REFERENZ.superE10 * VE.fahrweise / 100)} €, die günstigste Tageszeit brachte 2025 rund ${Math.round(150 * 7 * SK_TAGESSPANNE)} €.</p>`,
      },
      {
        typ: 'checkliste',
        titel: '7 Tipps zum Spritsparen',
        punkte: [
          'Zur günstigsten Uhrzeit tanken — bis 31.12.2026 kurz vor 12 Uhr, weil Tankstellen nur mittags erhöhen dürfen; ohne diese Regel lag das Tagestief zuletzt abends zwischen 19 und 20 Uhr (ADAC).',
          `Reifendruck alle vier Wochen prüfen — 0,5 bar zu wenig kosten rund ${VE.reifen05bar} % mehr Sprit.`,
          `Ballast und Dachbox entfernen, wenn nicht gebraucht — 100 kg kosten bis zu ${eur(VE.zuladung100kg, 1)} L/100km, eine Dachbox bei 130 km/h rund ${VE.dachbox.liter} L.`,
          'Vorausschauend fahren — gleichmäßiges Tempo statt ständigem Bremsen und Beschleunigen.',
          `Früh hochschalten — bei rund ${eurT(VE.hochschalten)} U/min in den nächsten Gang.`,
          `Klimaanlage gezielt einsetzen — sie kostet ${eur(VE.klima[0], 1)} bis ${eur(VE.klima[1], 1)} L/100km; bei milden Temperaturen reicht oft die Lüftung.`,
          'Tank-Apps nutzen — Dienste wie Tankerkönig oder der ADAC-Spritpreismonitor zeigen die günstigste Tankstelle in der Nähe.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Stand & Quelle',
        text: `Spritpreise schwanken täglich. Die hier genannten Referenzwerte sind ADAC-Bundesschnitt, Stand ${STAND_DE}. Aktuelle Tagespreise finden Sie beim ADAC oder über eine Tank-App.`,
      },
    ],
    faq: [
      {
        frage: 'Wie berechne ich die Spritkosten für eine Strecke?',
        antwort: `Teilen Sie die Strecke in Kilometern durch 100, multiplizieren Sie mit dem Verbrauch (L/100km) und dann mit dem Spritpreis pro Liter. Formel: (Strecke ÷ 100) × Verbrauch × Preis. Beispiel: 200 km, 7 L/100km, ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L = ${eur(2 * 7 * SPRITPREISE_REFERENZ.superE10)} €.`,
      },
      {
        frage: 'Wie hoch sind die Spritkosten pro Kilometer?',
        antwort: `Die Spritkosten pro Kilometer hängen vom Verbrauch und Spritpreis ab. Bei 7 L/100km und ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L liegen die reinen Spritkosten bei ca. ${eur(7 * SPRITPREISE_REFERENZ.superE10 / 100)} € pro Kilometer. Mit Wertverlust, Versicherung, Steuer und Werkstatt ist es ein Mehrfaches: Der ADAC kommt für einen Neuwagen bei fünf Jahren Haltedauer und 15.000 km im Jahr auf ${eur(ADAC_AUTOKOSTEN.guenstigstes.centProKm / 100)} € pro Kilometer für das günstigste Modell und ${eur(ADAC_AUTOKOSTEN.golf.centProKm / 100)} € für einen VW Golf (Stand ${ADAC_AUTOKOSTEN.stand}).`,
      },
      {
        frage: 'Was ist ein normaler Benzinverbrauch?',
        antwort: `Ein normaler Benzinverbrauch liegt bei Kleinwagen bei 5–6,5 L/100km, bei Kompaktwagen bei 6–7,5 L/100km und bei SUVs bei 8–11 L/100km. Diesel verbrauchen in der Regel 1–2 Liter weniger. Im Alltag verbrauchen Autos mehr, als der Hersteller angibt: Benziner im Schnitt ${MV_BENZIN} %, Diesel ${MV_DIESEL} % (EU-Kommission, Zulassung ${ALLTAG_MEHRVERBRAUCH.zulassung}).`,
      },
      {
        frage: 'Wie kann ich meinen tatsächlichen Verbrauch ermitteln?',
        antwort: 'Tanken Sie Ihr Auto voll, notieren Sie den Kilometerstand, fahren Sie normal und tanken Sie beim nächsten Mal wieder voll. Teilen Sie die getankten Liter durch die gefahrenen Kilometer und multiplizieren Sie mit 100. Alternativ zeigt der Bordcomputer den Durchschnittsverbrauch an.',
      },
      {
        frage: 'Lohnt sich ein Diesel oder Benziner mehr?',
        antwort: `Ein Diesel lohnt sich nur bei hoher Fahrleistung. Der Verbrauch ist niedriger, der Literpreis spricht derzeit aber nicht für ihn: Er liegt trotz niedrigerer Energiesteuer über dem von Super E10. ${SK_DIESEL_SATZ}`,
      },
      {
        frage: 'Wie wirken sich Spritpreis-Schwankungen auf die Jahreskosten aus?',
        antwort: `Bei 15.000 km im Jahr und 7,0 L/100km tankt man rund 1.050 Liter. Steigt der Preis um 20 Cent je Liter, kostet das 210 € mehr im Jahr, bei 30.000 km und 9 L/100km schon 540 €. Auch die Tageszeit zählt: 2025 lagen zwischen der teuersten und der günstigsten Stunde des Tages im Schnitt rund ${Math.round(SK_TAGESSPANNE * 100)} Cent (ADAC), bei 1.050 Litern sind das bis zu ${Math.round(1050 * SK_TAGESSPANNE)} € im Jahr. Sinnvolle Praxis: Vergleichs-Apps wie Tankerkönig oder ADAC-Spritpreismonitor nutzen, zur günstigsten Uhrzeit tanken (bis Ende 2026 kurz vor 12 Uhr, ohne die 12-Uhr-Regel abends), kein Dauer-Stammtanken nur bei einer Marke.`,
      },
      {
        frage: 'Wie viel mehr verbraucht man mit Dachbox oder Anhänger?',
        antwort: `Eine Dachbox kostete im ADAC-Test bei 130 km/h im Schnitt ${VE.dachbox.prozent} % oder rund ${VE.dachbox.liter} L/100km. Bei Fahrrädern kommt es auf den Träger an: Auf der Anhängerkupplung waren es bei 130 km/h höchstens ${eur(VE.radtraeger.kupplung, 1)} %, auf dem Dach ${eur(VE.radtraeger.dach, 1)} % und an der Heckklappe ${eur(VE.radtraeger.heckklappe, 1)} %. Mit Wohnwagen brauchten Zugwagen in Tests aus den Jahren 2020 bis 2022 im Schnitt ${VE.wohnwagen.diesel} % (Diesel) und ${VE.wohnwagen.benzin} % (Benziner) mehr (promobil). Auf 2.000 km Reise sind das bei einem Benziner mit 7 L/100km rund ${eur(20 * VE.dachbox.liter * SPRITPREISE_REFERENZ.superE10, 0)} € mehr mit Dachbox und rund ${eur(20 * 7 * VE.wohnwagen.benzin / 100 * SPRITPREISE_REFERENZ.superE10, 0)} € mehr mit Wohnwagen.`,
      },
      {
        frage: 'Lohnt der Wechsel zum E-Auto bei meinem Verbrauchsprofil?',
        antwort: `Auf 100 km gerechnet: ein Mittelklasse-Benziner mit 7 L/100km bei ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/L kostet ${eur(7 * SPRITPREISE_REFERENZ.superE10)} € Sprit; ein vergleichbares E-Auto mit 18 kWh/100km bei ${eur(STROM)} €/kWh Haushaltsstrom kostet ${eur(18 * STROM)} € — Differenz etwa ${eur(7 * SPRITPREISE_REFERENZ.superE10 - 18 * STROM)} € pro 100 km. Bei 15.000 km/Jahr sind das rund ${eurT(SK_EV_VORTEIL)} € Energiekosten-Ersparnis pro Jahr. Angenommen, das E-Auto kostet 5.000 € mehr als der Verbrenner: Dann ist der Aufpreis allein über die Energie nach rund ${SK_EV_JAHRE(5000)} Jahren wieder drin, bei 10.000 € nach rund ${SK_EV_JAHRE(10000)}. Wer viel unterwegs schnell lädt, zahlt rund ${eur(LADEPREISE.dcSchnell)} €/kWh, also ${eur(18 * LADEPREISE.dcSchnell)} € auf 100 km; der Vorteil ist dann ${18 * LADEPREISE.dcSchnell < 7 * SPRITPREISE_REFERENZ.superE10 ? 'fast weg' : 'weg'}. Kaufpreis, Wertverlust, Steuer und Förderung vergleicht der Rechner „E-Auto oder Verbrenner“.`,
      },
    ],
    quellen: [
      { titel: 'Statistisches Bundesamt: Preisstatistiken', url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/_inhalt.html', hinweis: 'Verbraucherpreisindex inkl. Erzeugerpreise für Mineralölprodukte (Tabelle 61111)' },
      { titel: 'Energiesteuergesetz (EnergieStG)', url: 'https://www.gesetze-im-internet.de/energiestg/', hinweis: 'Steueranteil im Kraftstoffpreis (Energiesteuer regulär: Benzin 65,45 ct/L, Diesel 47,04 ct/L; vom 01.10. bis 31.12.2026 nach § 68 EnergieStG: 51,41 bzw. 33,00 ct/L)' },
      { titel: 'ADAC: Aktueller Spritpreis', url: SPRITPREISE_REFERENZ.quelleUrl, hinweis: `Bundesschnitt für Super E10 und Diesel, Stand ${STAND_DE}` },
      { titel: 'ADAC: Wann ist Tanken am günstigsten?', url: 'https://www.adac.de/verkehr/tanken-kraftstoff-antrieb/tipps-zum-tanken/spritpreise-tagesverlauf/', hinweis: 'Tagesverlauf der Preise mit und ohne 12-Uhr-Regel, Auswertung von mehr als 14.000 Tankstellen (Stand 10.12.2026)' },
      ALLTAG_QUELLE,
      ...VERBRAUCH_QUELLEN,
      { titel: 'ADAC: Autokostenübersicht', url: ADAC_AUTOKOSTEN.url, hinweis: `Kosten pro Kilometer mit Wertverlust, Stand ${ADAC_AUTOKOSTEN.stand}` },
    ],
    affiliate: [
      { programId: 'check24', context: 'spritkosten', variant: 'compact' },
      { programId: 'hotelde', context: 'spritkosten', variant: 'compact' },
    ],
  },
  {
    slug: 'kw-ps-umrechner',
    letzteAktualisierung: '2026-12-23',
    titel: 'KW-PS-Umrechner',
    beschreibung: 'KW in PS umrechnen und umgekehrt: Sofort-Ergebnis mit Umrechnungstabelle für gängige Fahrzeuge.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'KW in PS umrechnen — Rechner & Tabelle',
    metaDescription: 'KW in PS umrechnen und umgekehrt ✓ Sofort-Ergebnis ✓ Mit Umrechnungstabelle ✓ Kostenlos. Jetzt berechnen! ✓ Mit KI-Erklärung.',
    keywords: ['kw in ps', 'ps in kw', 'kw ps umrechner', 'kilowatt ps', 'ps umrechnen', 'kw umrechnen'],
    icon: '🏎️',
    // W187: vorher „150 PS × 0,73550 = 110,33 kW“ (gerundeter Faktor)
    beispiel: 'Beispiel: 100 kW × 1,35962 = 135,96 PS | 150 PS × 0,73549875 = 110,32 kW',
    faq: [
      {
        frage: 'Wie rechne ich kW in PS um?',
        antwort: 'Multiplizieren Sie den kW-Wert mit 1,35962. Beispiel: 100 kW × 1,35962 = 135,96 PS. Als Faustregel: kW × 1,36 ≈ PS.',
      },
      {
        frage: 'Wie rechne ich PS in kW um?',
        // W187: vorher „0,73550 … = 110,33 kW“
        antwort: 'Multiplizieren Sie den PS-Wert mit 0,73549875 (1 PS = 735,49875 Watt). Beispiel: 150 PS × 0,73549875 = 110,32 kW. Als Faustregel: PS × 0,74 ≈ kW.',
      },
      {
        frage: 'Warum gibt es KW und PS?',
        antwort: 'PS (Pferdestärke) wurde im 18. Jahrhundert eingeführt, um Dampfmaschinenleistung mit Pferden zu vergleichen. kW (Kilowatt) ist die moderne SI-Einheit. Seit 2010 ist kW in der EU die offizielle Einheit, PS wird aber im Alltag weiterhin verwendet.',
      },
      {
        frage: 'Wo finde ich die kW-Angabe meines Autos?',
        antwort: 'Die Leistung in kW finden Sie in Ihrer Zulassungsbescheinigung Teil I (Fahrzeugschein) im Feld P.2. Dort steht die Nennleistung in kW. Auch im Fahrzeugbrief und in den technischen Daten des Herstellers ist der Wert angegeben.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'kW und PS — warum es zwei Einheiten gibt',
        html: `<p>Sowohl Kilowatt (kW) als auch Pferdestärke (PS) messen dasselbe: die <strong>Leistung</strong> eines Motors, also die pro Zeit verrichtete Arbeit. Dass es zwei Einheiten gibt, ist historisch bedingt. Die <strong>Pferdestärke</strong> stammt aus der Frühzeit der Dampfmaschine — sie sollte die Maschinenleistung anschaulich mit der Zugkraft von Pferden vergleichbar machen. Eine metrische PS ist die Leistung, um 75 kg in einer Sekunde einen Meter zu heben.</p><p>Das <strong>Kilowatt</strong> dagegen ist die moderne, international gültige Einheit aus dem SI-Einheitensystem (1 kW = 1.000 Watt). Im Automobilbereich haben sich beide gehalten: Im Alltag, in der Werbung und im Gespräch dominiert PS, in Fahrzeugpapieren und technischen Daten steht kW. Hersteller geben deshalb meist beides an, etwa „150 kW (204 PS)". Die Umrechnung ist eine reine Multiplikation mit einem festen Faktor — dieser Rechner nimmt sie in beide Richtungen ab und zeigt zusätzlich eine Umrechnungstabelle für gängige Leistungswerte. kW und PS sind dabei exakt ineinander überführbar; welche Zahl „größer klingt", sagt nichts über die Leistung — 150 kW und 204 PS bezeichnen denselben Motor.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Schnellumrechnung kW → PS',
        kopf: ['Leistung (kW)', 'entspricht (PS)'],
        zeilen: [
          ['50 kW', '68 PS'],
          ['75 kW', '102 PS'],
          ['100 kW', '136 PS'],
          ['150 kW', '204 PS'],
          ['200 kW', '272 PS'],
        ],
        // W187: vorher „mit dem exakten Faktor 1 kW = 1,35962 PS“ — 1,35962 ist gerundet
        fussnote: 'Gerechnet mit 1 kW = 1 ÷ 0,73549875 PS ≈ 1,35962 PS (gerundet auf ganze PS). Beispiel ohne Rundung: 50 kW = 67,98 PS, 100 kW = 135,96 PS. Der Rechner gibt das Ergebnis auf zwei Nachkommastellen aus.',
      },
      {
        typ: 'beispielrechnung',
        titel: '110 kW in PS umrechnen',
        schritte: [
          { label: 'kW-Wert mit dem Faktor multiplizieren', formel: '110 kW × 1,35962', ergebnis: '149,56 PS' },
          { label: 'Im Alltag gerundet', formel: '≈', ergebnis: 'rund 150 PS' },
          { label: 'Kopfrechen-Faustregel (× 1,36)', formel: '110 × 1,36', ergebnis: '149,6 ≈ 150 PS' },
        ],
        fazit: '110 kW entsprechen exakt 149,56 PS, also gerundet rund 150 PS — eine sehr häufige Leistungsstufe bei Kombis und Mittelklassewagen. Die Kopfrechen-Faustregel „kW × 1,36" liefert mit 149,6 praktisch denselben Wert; der Unterschied zum exakten Faktor liegt im Bereich von Bruchteilen eines PS und spielt im Alltag keine Rolle. Wer die genaue Zahl für Papiere braucht, nutzt den vollen Faktor 1,35962. Anschaulich wird der Zusammenhang über Watt: 110 kW sind 110.000 Watt, und weil eine metrische PS gut 735 Watt entspricht, ergeben sich daraus eben rund 150 PS. Die Umrechnung ist also kein willkürlicher Faktor, sondern folgt direkt aus den beiden Definitionen — deshalb gilt sie weltweit unverändert.',
      },
      {
        typ: 'tabelle',
        titel: 'Schnellumrechnung PS → kW',
        kopf: ['Leistung (PS)', 'entspricht (kW)'],
        zeilen: [
          ['75 PS', '55,16 kW'],
          ['100 PS', '73,55 kW'],
          ['150 PS', '110,32 kW'], // W187: vorher 110,33 kW (Faktor 0,73550)
          ['200 PS', '147,10 kW'],
          ['300 PS', '220,65 kW'],
        ],
        fussnote: 'Gerechnet mit 1 PS = 0,73549875 kW (metrische PS nach DIN 66036: 735,49875 Watt). Die Gegenrichtung zur oberen Tabelle: kW × 1,35962 ergibt PS, PS × 0,73549875 ergibt kW. Beide Faktoren sind das Kehrwert-Paar derselben Umrechnung.',
      },
      {
        typ: 'beispielrechnung',
        titel: '150 PS in kW umrechnen',
        schritte: [
          // W187: vorher „150 PS × 0,73550 = 110,33 kW“
          { label: 'PS-Wert mit dem Faktor multiplizieren', formel: '150 PS × 0,73549875', ergebnis: '110,32 kW' },
          { label: 'Gegenprobe (zurück in PS)', formel: '110,32 × 1,35962', ergebnis: '≈ 150 PS' },
          { label: 'Kopfrechen-Faustregel (× 0,74)', formel: '150 × 0,74', ergebnis: '111 ≈ 110 kW' },
        ],
        fazit: 'Ein mit 150 PS beworbenes Auto leistet 110,32 kW — der Wert, der so auch im Fahrzeugschein stehen würde. Die Gegenprobe zeigt, dass die Umrechnung in beide Richtungen aufgeht. Die Faustregel „PS × 0,74" kommt mit 111 kW nah heran. Wichtig ist nur, nicht versehentlich den falschen Faktor zu nehmen: kW werden größer gerechnet (× 1,36), PS kleiner (× 0,74). Wer unsicher ist, prüft das Ergebnis grob im Kopf: PS ist immer die größere Zahl, kW die kleinere. Kommt bei einer PS-zu-kW-Umrechnung ein größerer Wert heraus als der Ausgangswert, wurde der falsche Faktor verwendet. So ein schneller Plausibilitäts-Check fängt die häufigsten Vertauschungs-Fehler ab.',
      },
      {
        typ: 'text',
        titel: 'Welche Einheit gilt offiziell?',
        html: `<p>Gesetzlich ist die Sache eindeutig: Das <strong>Kilowatt ist die offizielle SI-Einheit</strong> für Leistung und damit die maßgebliche Größe in Fahrzeugpapieren, Typgenehmigungen und technischen Datenblättern. Die <strong>Pferdestärke</strong> darf nach dem Einheitengesetz nur noch <strong>ergänzend</strong> angegeben werden — also zusätzlich zum kW-Wert, nicht an seiner Stelle.</p><p>Die PS, die im Autobereich gemeint ist, ist die <strong>metrische Pferdestärke</strong> nach <strong>DIN 66036</strong>: 1 PS = 735,49875 W ≈ 0,7355 kW. Sie ist von der älteren, leistungsbezogenen Definition abgeleitet und in Deutschland, Italien, Japan und weiteren Ländern verbreitet. In der EU wurde die kW-Angabe schrittweise verbindlich; PS blieb als Zusatzangabe erlaubt, weil sie den Verbrauchern vertraut ist. Für rechtliche und technische Zwecke zählt also immer der kW-Wert — die PS-Zahl ist die populäre Übersetzung daneben. Genau deshalb braucht man die Umrechnung so oft. Historisch war der Übergang fließend: Lange standen beide Einheiten gleichberechtigt nebeneinander, bevor die kW-Angabe verbindlich wurde und die PS in die Klammer rückte. Für Verbraucher hat sich im Sprachgebrauch wenig geändert — die meisten denken nach wie vor in PS.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Typische Leistung nach Fahrzeugklasse (Orientierung)',
        kopf: ['Fahrzeugklasse', 'Leistung (kW)', 'Leistung (PS)'],
        zeilen: [
          ['Kleinwagen', '40–70 kW', '54–95 PS'],
          ['Kompaktklasse', '70–110 kW', '95–150 PS'],
          ['Mittelklasse', '110–150 kW', '150–204 PS'],
          ['SUV / Oberklasse', '150–250 kW', '204–340 PS'],
          ['Sportwagen', 'ab 250 kW', 'ab 340 PS'],
        ],
        fussnote: 'Grobe Orientierungswerte — die tatsächliche Motorisierung variiert je nach Modell und Ausstattung stark. Bei Elektroautos wird die Leistung von Haus aus in kW angegeben; ein kompakter Stromer mit 150 kW leistet umgerechnet rund 204 PS. Die Grenzen zwischen den Klassen sind fließend: Dieselbe Baureihe wird oft in mehreren Leistungsstufen angeboten, vom sparsamen Einstiegsmotor bis zur sportlichen Topvariante.',
      },
      {
        typ: 'tabelle',
        titel: 'Faustregel oder exakter Faktor?',
        kopf: ['kW', 'Faustregel (× 1,36)', 'Exakt (× 1,35962)'],
        zeilen: [
          ['100 kW', '136 PS', '135,96 PS'],
          ['150 kW', '204 PS', '203,94 PS'],
          ['200 kW', '272 PS', '271,92 PS'],
        ],
        fussnote: 'Die einfache Faustregel × 1,36 weicht vom exakten Faktor nur um Hundertstel eines PS ab — für jede Kopfrechnung völlig ausreichend. Der Rechner verwendet intern den exakten Kehrwert 1 ÷ 0,73549875 (≈ 1,35962), sodass das Ergebnis auch für Papiere stimmt.',
      },
      {
        typ: 'text',
        titel: 'PS und kW im Fahrzeugschein (Feld P.2)',
        html: `<p>Wer den kW-Wert seines Autos sucht, findet ihn in der <strong>Zulassungsbescheinigung Teil I</strong> (umgangssprachlich Fahrzeugschein) im <strong>Feld P.2</strong> — dort steht die <strong>Nennleistung in Kilowatt</strong>. Das benachbarte Feld P.4 nennt die zugehörige Drehzahl, P.1 den Hubraum. Eine PS-Angabe sucht man im Schein vergeblich; sie wird dort grundsätzlich nicht eingetragen.</p><p>Will man die vertraute PS-Zahl wissen, muss man den kW-Wert aus P.2 also selbst umrechnen — einfach mit 1,35962 multiplizieren. Das ist genau der häufigste Anwendungsfall dieses Rechners: Man liest im Schein zum Beispiel 81 kW ab und möchte wissen, dass das rund 110 PS sind. Auch für Versicherung, Verkaufsanzeigen oder den Vergleich zweier Fahrzeuge ist der kW-Wert die verlässliche Ausgangsgröße, weil er amtlich dokumentiert ist — die PS-Zahl ergibt sich daraus eindeutig. Bei Verkaufsanzeigen lohnt der Gegencheck: Passt die genannte PS-Zahl zum kW-Wert im Schein? Stimmen beide nicht überein, ist entweder eine Angabe falsch oder es handelt sich um eine andere Motorvariante — eingetragen ist im Schein stets der amtlich genehmigte Wert.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Aus dem Fahrzeugschein: kW ablesen, PS bestimmen',
        schritte: [
          { label: 'Feld P.2 im Fahrzeugschein ablesen', formel: 'Nennleistung = 81 kW', ergebnis: '81 kW' },
          { label: 'In PS umrechnen', formel: '81 × 1,35962', ergebnis: '110,13 PS' },
          { label: 'Gerundet für den Alltag', formel: '≈', ergebnis: 'rund 110 PS' },
        ],
        fazit: 'Steht im Feld P.2 eine Nennleistung von 81 kW, entspricht das 110,13 PS — also rund 110 PS, eine typische Kompaktwagen-Motorisierung. Im Schein selbst taucht diese PS-Zahl nie auf; sie muss immer aus dem kW-Wert berechnet werden. Genau deshalb ist der kW-Wert die amtliche, verlässliche Größe und die PS-Zahl nur die populäre Übersetzung. Wer ein Auto kauft, sollte sich an der kW-Angabe im Schein orientieren. Praktisch heißt das: Bei einer Probefahrt oder Besichtigung lohnt der Blick ins Feld P.2 und ein kurzer Abgleich mit der Anzeige. Auch für die Kfz-Versicherung, die die Leistung als Tarifmerkmal nutzt, ist der kW-Wert die verbindliche Grundlage — die PS-Zahl daneben dient nur der Anschaulichkeit.',
      },
      {
        typ: 'statistik',
        titel: 'Durchschnittsleistung von Neuwagen in Deutschland',
        werte: [
          { label: 'Durchschnitt Neuwagen (2024)', wert: '~110 kW', hinweis: 'rund 150 PS (KBA / Statista)' },
          { label: 'Zum Vergleich 1990', wert: '~55 kW', hinweis: 'etwa halb so viel' },
          { label: 'Anteil über 200 PS (147 kW)', wert: '~18 %', hinweis: 'gestiegen, vor allem SUV und Premium' },
          { label: 'Charakter der Werte', wert: 'Orientierung', hinweis: 'Größenordnung, variiert nach Quelle und Jahr' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Leistungsangaben richtig lesen',
        punkte: [
          'Im Fahrzeugschein die Nennleistung in kW aus Feld P.2 ablesen — die amtliche Ausgangsgröße.',
          'kW in PS: Wert × 1,35962 (Kopfrechnung: × 1,36).',
          'PS in kW: Wert × 0,73549875 (Kopfrechnung: × 0,74).', // W187: vorher × 0,73550
          'Bei Verkaufsanzeigen prüfen, ob die genannte PS-Zahl zum kW-Wert passt.',
          'Bei Elektroautos ist die kW-Angabe ohnehin der Standard — PS nur die Übersetzung.',
          'Auf die richtige Richtung achten: kW-Zahl wird größer (× 1,36), PS-Zahl kleiner (× 0,74).',
          'Bei sehr genauen Angaben (z. B. aus US-Quellen) prüfen, ob „hp" oder metrische PS gemeint sind.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Faustregel für den Kopf: kW × 1,36 ≈ PS',
        text: 'Für eine schnelle Abschätzung ohne Rechner genügt: kW-Wert mal 1,36 ergibt ungefähr die PS-Zahl, PS-Wert mal 0,74 ungefähr die kW-Zahl. Aus 100 kW werden so im Kopf rund 136 PS, aus 150 PS rund 111 kW. Die Abweichung vom exakten Faktor liegt bei weit unter einem Prozent — für den Alltag, das Lesen von Anzeigen oder das Vergleichen zweier Autos ist das mehr als genau genug. Nur wenn der Wert exakt für ein Dokument stimmen muss, lohnt der volle Faktor 1,35962 beziehungsweise 0,73549875, den dieser Rechner verwendet. Noch gröber, aber für den Überschlag oft genug: kW etwa um die Hälfte erhöhen ergibt knapp zu viel PS, ein Drittel draufrechnen knapp zu wenig — die 1,36 liegen genau dazwischen. Wer die Tabelle oben einmal überflogen hat, hat die wichtigsten Stufen ohnehin schnell im Kopf.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Metrische PS ist nicht dasselbe wie angloamerikanische hp',
        text: 'Im deutschsprachigen Raum meint „PS" immer die metrische Pferdestärke (1 PS = 0,7355 kW). Die englische Einheit „horsepower" (hp), oft in US-amerikanischen oder britischen Angaben, ist geringfügig größer: 1 hp entspricht etwa 1,0139 PS oder rund 0,7457 kW. Bei den meisten Alltagsvergleichen ist der Unterschied vernachlässigbar, kann aber bei genauen technischen Angaben oder beim Import von Fahrzeugen ins Gewicht fallen — 300 hp sind etwa 304 PS, nicht 300. Wer Datenblätter aus dem englischsprachigen Raum liest, sollte deshalb auf die Einheit achten. Dieser Rechner arbeitet mit der metrischen PS.',
      },
    ],
    quellen: [
      {
        titel: 'DIN 66036 / Einheitengesetz — kW und PS',
        hinweis: 'kW ist die gesetzliche SI-Einheit für Leistung; 1 PS = 0,7355 kW (metrische Pferdestärke). PS ist nur ergänzend zulässig.',
      },
      {
        titel: 'KBA — Fahrzeugzulassungen und Motorisierung',
        url: 'https://www.kba.de',
        hinweis: 'Leistungsdaten neu zugelassener Pkw in Deutschland (Orientierungswerte).',
      },
    ],
  },
  {
    slug: 'kfz-steuer-rechner',
    letzteAktualisierung: '2026-12-23',
    titel: 'Kfz-Steuer-Rechner',
    beschreibung: 'Kfz-Steuer 2026 berechnen: Für Benziner, Diesel, Elektro und Hybrid. Mit Aufschlüsselung nach Hubraum und CO₂.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Kfz-Steuer-Rechner 2026 — Steuer berechnen',
    metaDescription: 'Kfz-Steuer 2026 berechnen ✓ Benzin, Diesel & Elektro ✓ Nach WLTP ✓ Kostenlos & aktuell. Jetzt Ihre Kfz-Steuer ermitteln! ✓ Mit KI-Erklärung.',
    keywords: ['kfz steuer rechner', 'kfz steuer berechnen', 'kfz steuer 2026', 'autosteuer', 'kraftfahrzeugsteuer', 'co2 steuer auto'],
    icon: '🚙',
    // W187: Erstzulassungs-Zeitraum ergänzt; 2009–2020 rechnet linear nach § 9 Abs. 1 Nr. 2 Buchst. b KraftStG
    beispiel: 'Beispiel (Erstzulassung ab 2021): 1.498 ccm Benziner, 128 g/km CO₂ → Sockel: 15 × 2,00 € = 30 € + CO₂: (20 × 2,00 €) + (13 × 2,20 €) = 40 € + 28,60 € = 68,60 € → Jahressteuer 98,60 €. Derselbe Wagen mit Erstzulassung 2015: 30 € + 33 g × 2,00 € = 96 €.',
    // W19-Goldstandard (YMYL): kfz-steuer-rechner auf volle Tiefe (15 Bausteine, ~1.560 W),
    // Leitformat „beispielrechnung" (5× dominant). SSOT aus kfz-steuer-parameter.ts +
    // kfz-steuer.ts gespiegelt: Sockel 2,00 €/100 ccm Benzin / 9,50 € Diesel (§ 9 Abs. 1
    // Nr. 2 Buchst. b/c — W187: vorher „Nr. 2a/2b“), CO₂-Staffel ab 95 g/km progressiv 2,00→4,00 €/g (§ 9 Abs. 1 Nr. 2 Buchst. c, ab
    // 01.01.2021), E-Befreiung 10 J / max 31.12.2035 (§ 3d, 8. KraftStÄndG 04.12.2025).
    // Beispiele lib-exakt (Benziner 1.400/120 = 79 €; Diesel 2.000/140 = 286,50 €; SUV
    // 2.500/200 = 330 €). Keine Steuerberatung. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie sich die Kfz-Steuer zusammensetzt (Hubraum + CO₂)',
        html: `<p>Die <strong>Kraftfahrzeugsteuer</strong> zahlt jeder Fahrzeughalter jährlich an das Hauptzollamt. Für Pkw mit Erstzulassung ab dem 1. Juli 2009 setzt sie sich aus <strong>zwei Bausteinen</strong> zusammen — einem Hubraum-Anteil und einem CO₂-Anteil (§ 9 KraftStG).</p><p>Der <strong>Sockelbetrag</strong> richtet sich nach dem <strong>Hubraum</strong>: Für jede angefangenen 100 ccm fallen bei Benzinern 2,00 € an, bei Dieseln 9,50 €. Der höhere Diesel-Satz gleicht den niedrigeren Energiesteuersatz auf Dieselkraftstoff aus.</p><p>Hinzu kommt die <strong>CO₂-Komponente</strong>. Bei Erstzulassung ab 2021 sind die ersten <strong>95 g/km</strong> frei; jedes Gramm darüber wird <strong>progressiv</strong> besteuert — je höher der Ausstoß, desto höher der Satz pro Gramm. Bei Erstzulassung vom 01.07.2009 bis 31.12.2020 kostet jedes Gramm über der Grenze einheitlich 2 € (Grenze 120 g/km bis 2011, 110 g/km 2012–2013, 95 g/km ab 2014). Beide Bausteine zusammen ergeben die Jahressteuer. Maßgeblich sind die Werte aus dem Fahrzeugschein (Hubraum und WLTP-CO₂). Dieser Rechner schlüsselt beide Anteile getrennt auf, sodass nachvollziehbar bleibt, woher die Steuer kommt.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Benziner 1.400 ccm, 120 g/km',
        schritte: [
          { label: 'Sockel: Hubraum aufgerundet', formel: '1.400 ccm = 14 × 2,00 €', ergebnis: '28,00 €' },
          { label: 'CO₂ 95 → 115 g (20 g × 2,00 €)', formel: '20 × 2,00 €', ergebnis: '40,00 €' },
          { label: 'CO₂ 115 → 120 g (5 g × 2,20 €)', formel: '5 × 2,20 €', ergebnis: '11,00 €' },
          { label: 'Jahressteuer', formel: '28 + 40 + 11', ergebnis: '79,00 €' },
        ],
        fazit: 'Ein Benziner mit 1,4 Litern Hubraum und 120 g/km CO₂ kostet 79 € Kfz-Steuer im Jahr — rund 6,58 € im Monat. Gut zwei Drittel entfallen auf den CO₂-Anteil, weil der Wert deutlich über dem Freibetrag von 95 g/km liegt.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Angefangene 100 ccm — die Aufrundungs-Schwelle',
        schritte: [
          { label: 'Hubraum 1.598 ccm', formel: 'aufgerundet auf 1.600 ccm', ergebnis: '16 × 100 ccm' },
          { label: 'Hubraum 1.601 ccm', formel: 'aufgerundet auf 1.700 ccm', ergebnis: '17 × 100 ccm' },
          { label: 'Sockel-Mehrkosten (Benzin)', formel: '17 × 2 € − 16 × 2 €', ergebnis: '+2,00 €/Jahr' },
        ],
        fazit: 'Schon ein einziger Kubikzentimeter über einer 100-ccm-Grenze zählt als angefangene 100 ccm und kostet eine volle Stufe mehr — beim Benziner 2,00 €, beim Diesel sogar 9,50 € im Jahr. Beim Hubraum-Vergleich kann diese Aufrundung den Ausschlag geben.',
      },
      {
        typ: 'tabelle',
        titel: 'CO₂-Staffel ab 01.01.2021 (§ 9 Abs. 1 Nr. 2c KraftStG)',
        kopf: ['CO₂-Bereich (g/km)', '€ je g in dieser Stufe'],
        zeilen: [
          ['bis 95', '0,00 € (steuerfrei)'],
          ['über 95 bis 115', '2,00 €'],
          ['über 115 bis 135', '2,20 €'],
          ['über 135 bis 155', '2,50 €'],
          ['über 155 bis 175', '2,90 €'],
          ['über 175 bis 195', '3,40 €'],
          ['über 195', '4,00 €'],
        ],
        fussnote: 'Progressive Staffel: Jeder Satz gilt nur für das Gramm-Delta innerhalb seiner Stufe (wie die Zonen beim Einkommensteuertarif), nicht pauschal auf den gesamten CO₂-Wert. Beispiel 120 g/km: 20 g × 2,00 € + 5 g × 2,20 € = 51 € CO₂-Anteil — nicht etwa 120 × 2,00 €. Gilt für Erstzulassung ab 01.01.2021.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Diesel 2.000 ccm, 140 g/km',
        schritte: [
          { label: 'Sockel: 2.000 ccm = 20 × 9,50 €', formel: '20 × 9,50 €', ergebnis: '190,00 €' },
          { label: 'CO₂ bis 135 g (Stufen 2,00 € + 2,20 €)', formel: '40 € + 44 €', ergebnis: '84,00 €' },
          { label: 'CO₂ 135 → 140 g (5 g × 2,50 €)', formel: '5 × 2,50 €', ergebnis: '12,50 €' },
          { label: 'Jahressteuer', formel: '190 + 84 + 12,50', ergebnis: '286,50 €' },
        ],
        fazit: 'Der Diesel kostet 286,50 € im Jahr — deutlich mehr als ein vergleichbarer Benziner. Der Grund ist der hohe Hubraum-Sockel von 190 €: 9,50 € je 100 ccm gegenüber 2,00 € beim Benziner.',
      },
      {
        typ: 'text',
        titel: 'Benzin vs. Diesel — warum Diesel mehr Steuer zahlt',
        html: `<p>Auf den ersten Blick wirkt es unfair: Ein Diesel zahlt beim Hubraum-Sockel mit <strong>9,50 € je 100 ccm</strong> fast das Fünffache eines Benziners (2,00 €). Der Grund liegt aber nicht im Auto, sondern an der Zapfsäule.</p><p>Dieselkraftstoff wird über die <strong>Energiesteuer</strong> deutlich geringer belastet als Benzin — pro Liter rund 18 Cent weniger. Diesen Vorteil holt der Staat über die höhere Kfz-Steuer teilweise zurück. Unterm Strich sollen Diesel- und Benzinfahrer ähnlich belastet werden; ab welcher Fahrleistung sich ein Diesel lohnt, hängt vom Einzelfall ab.</p><p>Bei der <strong>CO₂-Komponente</strong> gibt es dagegen keinen Unterschied: Hier gilt für beide dieselbe Staffel. Moderne Diesel stoßen oft etwas weniger CO₂ aus als vergleichbare Benziner, was den höheren Sockel ein Stück weit ausgleicht. In der Summe bleibt der Diesel bei gleicher Hubraumgröße aber meist teurer in der Steuer.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Benziner vs. Diesel (gleiche Klasse)',
        spalteA: 'Benziner',
        spalteB: 'Diesel',
        zeilen: [
          { kriterium: 'Hubraum-Sockel', a: '2,00 € / 100 ccm', b: '9,50 € / 100 ccm' },
          { kriterium: 'CO₂-Aufschlag', a: 'gleiche Staffel', b: 'gleiche Staffel' },
          { kriterium: 'Beispiel 1.600 ccm, 130 g/km', a: '105 € / Jahr', b: '225 € / Jahr' },
          { kriterium: 'Tendenz', a: 'niedriger Sockel', b: 'hoher Sockel, oft weniger CO₂' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kleinwagen vs. SUV — der CO₂-Effekt',
        schritte: [
          { label: 'Kleinwagen-Benziner 1.000 ccm, 100 g/km', formel: '20 € Sockel + 10 € CO₂', ergebnis: '30,00 €' },
          { label: 'SUV-Benziner 2.500 ccm, 200 g/km', formel: '50 € Sockel + 280 € CO₂', ergebnis: '330,00 €' },
          { label: 'Unterschied pro Jahr', formel: '330 − 30', ergebnis: '300,00 €' },
        ],
        fazit: 'Gleicher Antrieb, elffacher Steuerbetrag: Der SUV zahlt 330 € statt 30 €. Den Großteil macht die progressive CO₂-Staffel aus — bei 200 g/km greifen bereits die teuersten Stufen (bis 4,00 € je Gramm).',
      },
      {
        typ: 'text',
        titel: 'E-Autos & Hybride — Befreiung bis 2035',
        html: `<p>Reine <strong>Elektroautos</strong> sind von der Kfz-Steuer <strong>befreit</strong>. Wer ein E-Auto mit Erstzulassung im Zeitraum 18.05.2011 bis 31.12.2030 anmeldet, zahlt <strong>10 Jahre lang keine</strong> Kfz-Steuer — längstens jedoch bis zum <strong>31.12.2035</strong> (§ 3d KraftStG in der Fassung des 8. KraftStÄndG vom 04.12.2025).</p><p>Wichtig: Die Frist ist an die <strong>Erstzulassung</strong> gekoppelt, nicht an den Halter. Wer ein gebrauchtes E-Auto kauft, übernimmt die Restlaufzeit der Befreiung. Nach Ablauf wird das E-Auto nach dem zulässigen Gesamtgewicht besteuert, um 50 % ermäßigt (§ 9 Abs. 1 Nr. 3 i. V. m. Abs. 2 KraftStG).</p><p><strong>Plug-in-Hybride</strong> profitieren <strong>nicht</strong> von dieser Befreiung: Sie haben einen Verbrennungsmotor und werden wie Benziner nach Hubraum und CO₂ besteuert. Wegen ihres oft niedrigen offiziellen CO₂-Werts fällt die Steuer aber häufig moderat aus — der reale Verbrauch kann davon allerdings deutlich abweichen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Steuerfreie & ermäßigte Fälle im Überblick',
        kopf: ['Fahrzeug / Antrieb', 'Status', 'Bis wann / Hinweis'],
        zeilen: [
          ['Reines E-Auto (Erstzul. bis 31.12.2030)', 'steuerbefreit', '10 Jahre, längstens bis 31.12.2035'],
          ['Plug-in-Hybrid', 'steuerpflichtig', 'wie Benziner (Hubraum + CO₂)'],
          ['Oldtimer mit H-Kennzeichen (Pkw)', 'Pauschalsteuer', '191,73 € / Jahr (§ 9 Abs. 4)'],
          ['Schwerbehinderung (Merkzeichen)', 'Befreiung / Ermäßigung', '100 % (aG, H, Bl) bzw. 50 % (G/Gl)'],
          ['Wohnmobil', 'eigene Bemessung', 'nach Gewicht + Schadstoffklasse'],
        ],
        fussnote: 'Die Befreiung bei Schwerbehinderung setzt einen entsprechenden Ausweis mit Merkzeichen voraus und ist zu beantragen. Stand 06/2026.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Sonderfälle: Oldtimer & Wohnmobil',
        schritte: [
          { label: 'Oldtimer mit H-Kennzeichen (Pkw)', formel: 'Pauschalsteuer § 9 Abs. 4', ergebnis: '191,73 € / Jahr' },
          { label: 'Wohnmobil', formel: 'nach zul. Gesamtgewicht + Schadstoffklasse', ergebnis: 'gestaffelt, gedeckelt' },
        ],
        fazit: 'Manche Fahrzeuge folgen einer eigenen Logik: Oldtimer mit H-Kennzeichen zahlen pauschal 191,73 € im Jahr (Pkw), unabhängig von Hubraum und CO₂. Wohnmobile werden nach zulässigem Gesamtgewicht und Schadstoffklasse besteuert, nicht nach dem Hubraum-CO₂-Modell.',
      },
      {
        typ: 'text',
        titel: 'Erstzulassung & weitere Faktoren',
        html: `<p>Welches Steuermodell gilt, hängt vom <strong>Datum der Erstzulassung</strong> ab. Pkw ab dem 01.07.2009 fallen unter das Hubraum-plus-CO₂-Modell. Für die <strong>CO₂-Komponente</strong> gibt es einen Schnitt zum <strong>01.01.2021</strong>: Für Erstzulassungen vom 01.07.2009 bis 31.12.2020 gilt weiterhin ein linearer Satz von 2 € je Gramm über 120 g/km (Erstzulassung bis 2011), 110 g/km (2012–2013) bzw. 95 g/km (ab 2014) — § 9 Abs. 1 Nr. 2 Buchst. b KraftStG. Seit 2021 gilt die hier gezeigte, progressiv gespreizte Staffel nach Buchst. c. Der Rechner fragt deshalb den Zulassungszeitraum und bei 2009–2020 das Jahr ab.</p><p>Pkw mit Erstzulassung <strong>vor dem 01.07.2009</strong> werden rein nach Hubraum und <strong>Schadstoffklasse</strong> besteuert — ohne CO₂-Komponente, dafür mit deutlich höheren Hubraumsätzen, besonders ohne grüne Plakette.</p><p>Den maßgeblichen CO₂-Wert finden Sie im <strong>Fahrzeugschein</strong> (Zulassungsbescheinigung Teil I), den Hubraum ebenfalls. Seit 2018 gelten die nach dem realitätsnäheren <strong>WLTP</strong>-Verfahren gemessenen Werte, die meist etwas höher liegen als die alten NEFZ-Werte — und damit auch die Steuer leicht erhöhen. Ein Halterwechsel ändert die Steuer nicht; sie bleibt an das Fahrzeug und seine technischen Werte gebunden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'E-Auto: wann endet die Steuerbefreiung?',
        schritte: [
          { label: 'Erstzulassung E-Auto', formel: '15.03.2024', ergebnis: '15.03.2024' },
          { label: '+ 10 Jahre Befreiung (§ 3d)', formel: '15.03.2024 + 10 Jahre', ergebnis: '15.03.2034' },
          { label: 'Maximal-Cap', formel: 'längstens 31.12.2035', ergebnis: 'greift hier nicht' },
        ],
        fazit: 'Ein 2024 zugelassenes E-Auto bleibt bis zum 15.03.2034 steuerfrei — die 10-Jahres-Frist endet vor dem gesetzlichen Maximal-Cap (31.12.2035). Wäre das Auto erst 2029 zugelassen worden, würde der Cap greifen: dann nur noch bis Ende 2035.',
      },
      {
        typ: 'text',
        titel: 'Wofür die Kfz-Steuer da ist — und wie sie eingezogen wird',
        html: `<p>Die Kfz-Steuer ist eine <strong>Bundessteuer</strong> und fließt vollständig in den Bundeshaushalt; verwaltet und eingezogen wird sie seit 2014 von der <strong>Zollverwaltung</strong> (Hauptzollamt), nicht mehr von den Finanzämtern. Sie entsteht automatisch mit der Zulassung und endet mit der Abmeldung des Fahrzeugs.</p><p>Der Einzug läuft per <strong>SEPA-Lastschrift</strong> — ohne gültiges Mandat wird ein Fahrzeug gar nicht erst zugelassen. Standard ist die <strong>jährliche</strong> Zahlung im Voraus. Auf Antrag ist Halbjahres- (3 % Zuschlag) oder ab 500 € Jahressteuer Vierteljahreszahlung (6 % Zuschlag) möglich; eine monatliche Zahlung gibt es nicht.</p><p>Wird das Auto <strong>abgemeldet</strong>, erstattet der Zoll die zu viel gezahlte Steuer <strong>taggenau</strong> zurück. Wer sein Fahrzeug verkauft, sollte die Ab- bzw. Ummeldung zeitnah veranlassen, damit die Steuerpflicht sauber auf den neuen Halter übergeht.</p>`,
      },
      {
        typ: 'text',
        titel: 'Kfz-Steuer beim Autokauf mitdenken',
        html: `<p>Die Kfz-Steuer ist nur ein kleiner Teil der <strong>Gesamtkosten</strong> eines Autos — neben Sprit, Versicherung, Wertverlust und Wartung —, lässt sich aber leicht im Voraus abschätzen und über die Haltedauer hochrechnen. Bei einem Verbrenner summieren sich 200 € Jahressteuer über zehn Jahre auf 2.000 €.</p><p>Weil die <strong>CO₂-Staffel progressiv</strong> ist, machen sich sparsame Motorisierungen besonders bemerkbar: Wer beim Neuwagen eine Variante mit spürbar weniger CO₂ wählt, spart nicht nur Sprit, sondern Jahr für Jahr auch Steuer. Schon zwanzig Gramm weniger können in den oberen Stufen 50 € und mehr pro Jahr ausmachen.</p><p>Auch beim <strong>Gebrauchtwagen</strong> lohnt der Blick in den Fahrzeugschein vor dem Kauf: Ein durstiger Großmotor oder ein alter Diesel ohne grüne Plakette kann überraschend teuer in der Steuer sein. Reine E-Autos sind dagegen über die Restlaufzeit der Befreiung steuerfrei — ein zusätzlicher Kostenvorteil, der sich beziffern lässt.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Kfz-Steuer richtig einschätzen',
        punkte: [
          'Hubraum (Feld P.1) und CO₂-Wert nach WLTP (Feld V.7) aus dem Fahrzeugschein ablesen.',
          'Antriebsart bestimmen: Benziner, Diesel, Hybrid oder reines E-Auto.',
          'Bei Diesel den höheren Sockel (9,50 € je 100 ccm) einkalkulieren.',
          // W187: Zeitraum 2009–2020 ergänzt
          'CO₂-Wert über 95 g/km? Dann kommt bei Erstzulassung ab 2021 die progressive Komponente dazu, bei 2009–2020 linear 2 € je g über 120/110/95 g/km.',
          'E-Auto: Erstzulassungsdatum prüfen — Befreiung 10 Jahre, längstens bis 31.12.2035.',
          'Erstzulassung vor 01.07.2009? Dann gilt das ältere, hubraum-/schadstoffbasierte Modell.',
          'Sonderfälle (Oldtimer-H, Wohnmobil, Schwerbehinderung) gesondert prüfen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'CO₂-Wert steht im Fahrzeugschein (Feld V.7)',
        text: 'Den für die Steuer maßgeblichen CO₂-Wert finden Sie in der Zulassungsbescheinigung Teil I (dem „Fahrzeugschein") im Feld V.7 — angegeben in g/km nach dem WLTP-Verfahren. Den Hubraum entnehmen Sie dem Feld P.1 (in cm³). Mit diesen beiden Werten und der Antriebsart lässt sich die Jahressteuer vollständig berechnen. Bei älteren Scheinen oder Importfahrzeugen können die Felder abweichen — im Zweifel hilft die Zulassungsstelle oder das Hauptzollamt weiter.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        // W187: vorher „Dieser Rechner bildet das aktuelle Hubraum-CO₂-Modell ab. Für Pkw mit Erstzulassung vor dem 01.01.2021 galt eine andere (niedrigere) CO₂-Staffel …“ — der Rechner rechnet 2009–2020 jetzt nach § 9 Abs. 1 Nr. 2 Buchst. b
        titel: 'Drei Zulassungszeiträume; keine Steuerberatung',
        text: 'Der Rechner unterscheidet drei Zeiträume der Erstzulassung: ab 01.01.2021 (progressive CO₂-Staffel), 01.07.2009 bis 31.12.2020 (2 € je Gramm über 120, 110 oder 95 g/km je nach Zulassungsjahr) und vor dem 01.07.2009 (nur Hubraum, vereinfacht mit Schadstoffklasse Euro 4 oder besser). Bei älteren Fahrzeugen mit schlechterer Schadstoffklasse kann die tatsächliche Steuer höher sein. Maßgeblich ist immer der Steuerbescheid des Hauptzollamts. Die Berechnung ist eine unverbindliche Orientierung und ersetzt keine Steuerberatung.',
      },
    ],
    faq: [
      {
        frage: 'Wie hoch ist die Kfz-Steuer für mein Auto?',
        antwort: 'Die Kfz-Steuer hängt von Hubraum, CO₂-Ausstoß und Antriebsart ab. Ein typischer Kompaktwagen (1.500 ccm Benziner, 128 g/km) zahlt ca. 100 € pro Jahr. Diesel sind wegen des höheren Sockelsatzes (9,50 € statt 2 € pro 100 ccm) deutlich teurer. Nutzen Sie unseren Rechner für eine genaue Berechnung.',
      },
      {
        frage: 'Warum ist die Kfz-Steuer für Diesel teurer?',
        antwort: 'Diesel-Pkw zahlen einen höheren Sockelbetrag (9,50 € statt 2,00 € pro angefangene 100 ccm). Dies gleicht den niedrigeren Energiesteuersatz auf Dieselkraftstoff (ca. 18 Cent/Liter weniger als Benzin) aus. Ob sich das rechnet, hängt an der Fahrleistung — und am Literpreis, der derzeit über dem von Super E10 liegt.',
      },
      {
        frage: 'Sind Elektroautos steuerfrei?',
        antwort: 'Ja, reine Elektroautos mit Erstzulassung im Zeitraum 18.05.2011 bis 31.12.2030 sind nach § 3d KraftStG für 10 Jahre von der Kfz-Steuer befreit, längstens jedoch bis 31.12.2035. Plug-in-Hybride sind davon ausgenommen und werden regulär nach Hubraum und CO₂ besteuert.',
      },
      {
        frage: 'Wo finde ich den CO₂-Wert meines Autos?',
        antwort: 'Den CO₂-Ausstoß (WLTP) finden Sie in der Zulassungsbescheinigung Teil I im Feld V.7, im COC-Dokument (Certificate of Conformity) oder in den technischen Daten des Herstellers. Ältere Fahrzeuge haben oft nur NEFZ-Werte.',
      },
      {
        frage: 'Was ist der Unterschied zwischen WLTP und NEFZ?',
        antwort: 'WLTP (seit 2018) ist das neue, realistischere Messverfahren für Verbrauch und CO₂. Die Werte liegen ca. 20% höher als beim alten NEFZ-Verfahren. Für die Kfz-Steuer werden seit 2018 die WLTP-Werte herangezogen.',
      },
      {
        frage: 'Kann ich die Kfz-Steuer monatlich zahlen?',
        antwort: 'Nein, die Kfz-Steuer wird standardmäßig jährlich per SEPA-Lastschrift eingezogen. Halbjährliche Zahlung ist möglich (3% Zuschlag), vierteljährlich ab 500 € Jahressteuer (6% Zuschlag). Monatliche Zahlung gibt es nicht.',
      },
    ],
    quellen: [
      { titel: '§ 9 KraftStG: Steuersätze (Hubraum + CO₂)', url: 'https://www.gesetze-im-internet.de/kraftstg/__9.html', hinweis: 'Sockel 2,00/9,50 € je 100 ccm; Erstzulassung 01.07.2009–31.12.2020: 2 € je g über 120/110/95 g/km (Abs. 1 Nr. 2 Buchst. b); ab 2021: CO₂-Staffel ab 95 g/km (Buchst. c); E-Autos nach Gewicht, Abs. 1 Nr. 3 i. V. m. Abs. 2' },
      { titel: '§ 3d KraftStG: Steuerbefreiung Elektrofahrzeuge', url: 'https://www.gesetze-im-internet.de/kraftstg/__3d.html', hinweis: '10 Jahre, längstens bis 31.12.2035 (8. KraftStÄndG v. 04.12.2025)' },
    ],
    affiliate: [
      { programId: 'check24', context: 'kfz-steuer' },
      { programId: 'wiso', context: 'kfz-steuer', variant: 'compact' },
    ],
  },
  {
    slug: 'bussgeldrechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Bußgeldrechner',
    beschreibung: 'Bußgeld, Punkte und Fahrverbot für Verkehrsverstöße berechnen — basierend auf dem aktuellen Bußgeldkatalog 2026.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Bußgeldrechner — Punkte & Fahrverbot (StVO)',
    metaDescription: 'Bußgeld berechnen: Geschwindigkeit, Rotlicht, Abstand, Handy, Alkohol ✓ Aktueller Bußgeldkatalog ✓ Punkte & Fahrverbot ✓ KI-Erklärung.',
    keywords: ['bußgeldrechner', 'bußgeld berechnen', 'bußgeldkatalog 2026', 'geschwindigkeitsüberschreitung', 'punkte flensburg', 'fahrverbot', 'blitzer strafe', 'rotlichtverstoß', 'bußgeld geschwindigkeit', 'verkehrsverstoß strafe'],
    icon: '🚨',
    // W187: vorher „…, 1 Monat Fahrverbot (bei Wiederholungstäter)“ — klarer: für Ersttäter kein Regelfahrverbot
    beispiel: 'Beispiel: 26 km/h zu schnell innerorts (PKW) → 180 € Bußgeld, 1 Punkt in Flensburg, kein Regelfahrverbot (1 Monat nur bei Wiederholung binnen eines Jahres, § 4 Abs. 2 S. 2 BKatV).',
    faq: [
      {
        frage: 'Wie viel kostet eine Geschwindigkeitsüberschreitung?',
        antwort: 'Die Kosten hängen von der Höhe der Überschreitung und dem Ort ab. Innerorts: bis 10 km/h = 30 €, 16–20 km/h = 70 €, 21–25 km/h = 115 € + 1 Punkt, 26–30 km/h = 180 € + 1 Punkt + ggf. Fahrverbot, 31–40 km/h = 260 € + 2 Punkte + 1 Monat Fahrverbot. Außerorts sind die Strafen etwas geringer.',
      },
      {
        frage: 'Ab wie viel km/h zu schnell gibt es Punkte?',
        antwort: 'Ab 21 km/h zu schnell gibt es 1 Punkt in Flensburg — sowohl innerorts als auch außerorts. Ab 31 km/h zu schnell innerorts bzw. 41 km/h außerorts gibt es 2 Punkte. Unter 21 km/h Überschreitung drohen nur Verwarngelder ohne Punkte.',
      },
      {
        frage: 'Wann droht ein Fahrverbot?',
        antwort: 'Ein Fahrverbot droht bei: Geschwindigkeit ab 31 km/h zu schnell innerorts (1 Monat) bzw. ab 41 km/h außerorts, qualifiziertem Rotlichtverstoß (über 1 Sekunde rot), Alkohol ab 0,5 ‰, Handy am Steuer mit Gefährdung, und schwerem Abstandsverstoß. Bei 26–30 km/h zu schnell droht ein Fahrverbot nur bei Wiederholungstätern.',
      },
      {
        frage: 'Kann ich Einspruch gegen einen Bußgeldbescheid einlegen?',
        antwort: 'Ja, innerhalb von 14 Tagen nach Zustellung können Sie Einspruch einlegen. Etwa 30 % der Bußgeldbescheide enthalten Fehler. Typische Gründe: fehlerhafte Messung, falsche Fahreridentifizierung, Formfehler, fehlende Eichung des Messgeräts. Eine Verkehrsrechtsschutzversicherung übernimmt die Anwaltskosten.',
      },
      {
        frage: 'Wie viele Punkte darf ich in Flensburg haben?',
        antwort: 'Bei 8 Punkten wird die Fahrerlaubnis entzogen. Das Punktesystem: 1–3 Punkte = Vormerkung, 4–5 Punkte = Ermahnung (Punktestand wird mitgeteilt), 6–7 Punkte = Verwarnung (letzte Warnung), 8 Punkte = Entzug der Fahrerlaubnis. Durch ein Fahreignungsseminar kann 1 Punkt abgebaut werden (max. einmal in 5 Jahren, nur bei max. 5 Punkten).',
      },
      {
        frage: 'Was passiert bei einem Rotlichtverstoß?',
        antwort: 'Bei einem einfachen Rotlichtverstoß (unter 1 Sekunde rot): 90 € + 1 Punkt. Bei einem qualifizierten Rotlichtverstoß (über 1 Sekunde rot): 200 € + 2 Punkte + 1 Monat Fahrverbot. Mit Gefährdung: 320 € + 2 Punkte + 1 Monat Fahrverbot. Mit Sachbeschädigung: 360 € + 2 Punkte + 1 Monat Fahrverbot.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Der Bußgeldkatalog — wie Strafen festgelegt werden',
        html: `<p>In Deutschland werden Verkehrsverstöße nicht individuell, sondern nach einem bundesweit einheitlichen <strong>Bußgeldkatalog</strong> (Bußgeldkatalog-Verordnung, BKatV) geahndet. Er ordnet jedem Verstoß eine feste Geldbuße zu — bei schwereren Verstößen zusätzlich <strong>Punkte im Fahreignungsregister</strong> in Flensburg und gegebenenfalls ein <strong>Fahrverbot</strong>. Die hier genannten Werte entsprechen dem Katalog seit der Novelle von 2021, mit der die Bußgelder für Geschwindigkeitsverstöße deutlich angehoben wurden.</p><p>Die Höhe richtet sich nach <strong>Verstoßart und Schwere</strong>: Bei Geschwindigkeit zählt, um wie viele km/h zu schnell gefahren wurde und ob inner- oder außerorts. Innerorts wird strenger geahndet als außerorts, weil dort mehr Fußgänger und Radfahrer gefährdet sind. Wichtig: Bei Messungen wird vorab ein <strong>Toleranzabzug</strong> vorgenommen (meist 3 km/h bis Tempo 100, darüber 3 %). Dieser Rechner geht von der bereits bereinigten Überschreitung aus. Maßgeblich bleibt immer der amtliche Bußgeldbescheid — die Katalogwerte sind Orientierung, keine Rechtsberatung.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Geschwindigkeit innerorts (PKW)',
        kopf: ['km/h zu schnell', 'Bußgeld', 'Punkte', 'Fahrverbot'],
        zeilen: [
          ['bis 10', '30 €', '—', '—'],
          ['11–15', '50 €', '—', '—'],
          ['16–20', '70 €', '—', '—'],
          ['21–25', '115 €', '1', '—'],
          ['26–30', '180 €', '1', 'nur bei Wiederholung'],
          ['31–40', '260 €', '2', '1 Monat'],
          ['41–50', '400 €', '2', '1 Monat'],
          ['51–60', '560 €', '2', '2 Monate'],
          ['61–70', '700 €', '2', '3 Monate'],
          ['über 70', '800 €', '2', '3 Monate'],
        ],
        // W187: vorher „(zweimal mit mindestens 26 km/h innerhalb von 12 Monaten)“ — präzisiert nach § 4 Abs. 2 S. 2 BKatV
        fussnote: 'Werte für PKW nach Bußgeldkatalog (Novelle 2021). Die Angabe „km/h zu schnell" bezieht sich auf die Überschreitung nach Toleranzabzug, nicht auf die gemessene Geschwindigkeit. Bei 26–30 km/h droht das Fahrverbot nur für Wiederholungstäter: wer innerhalb eines Jahres nach Rechtskraft einer Ahndung wegen mindestens 26 km/h erneut mindestens 26 km/h zu schnell ist (§ 4 Abs. 2 Satz 2 BKatV). Für LKW und Busse liegen die Bußgelder rund 30 % höher. Punkte und Fahrverbot kommen jeweils zusätzlich zum Bußgeld.',
      },
      {
        typ: 'tabelle',
        titel: 'Geschwindigkeit außerorts (PKW)',
        kopf: ['km/h zu schnell', 'Bußgeld', 'Punkte'],
        zeilen: [
          ['bis 10', '20 €', '—'],
          ['11–15', '40 €', '—'],
          ['16–20', '60 €', '—'],
          ['21–25', '100 €', '1'],
          ['26–30', '150 €', '1'],
          ['31–40', '200 €', '1'],
          ['41–50', '320 €', '2'],
          ['51–60', '480 €', '2'],
          ['61–70', '600 €', '2'],
          ['über 70', '700 €', '2'],
        ],
        fussnote: 'Außerorts wird milder geahndet als innerorts, weil dort weniger Fußgänger und Radfahrer gefährdet sind. Ein Fahrverbot droht hier erst ab 41 km/h zu schnell (1 Monat), ab 61 km/h sind es 2 Monate, über 70 km/h 3 Monate; bei 26–40 km/h nur für Wiederholungstäter. Auch außerorts gilt: Punkte ab 21 km/h, ein zweiter Punkt ab 41 km/h. Der Toleranzabzug (3 km/h bis Tempo 100, darüber 3 %) ist bereits eingerechnet.',
      },
      {
        typ: 'beispielrechnung',
        titel: '25 km/h innerorts zu schnell',
        schritte: [
          { label: 'Verstoß einordnen (innerorts, PKW)', formel: '25 km/h zu schnell', ergebnis: 'Stufe „21–25 km/h"' },
          { label: 'Bußgeld laut Katalog', formel: 'Stufe bis 25 km/h', ergebnis: '115 €' },
          { label: 'Punkte in Flensburg', formel: 'ab 21 km/h zu schnell', ergebnis: '1 Punkt' },
        ],
        fazit: 'Wer innerorts 25 km/h zu schnell gemessen wird (nach Toleranzabzug), zahlt 115 € und bekommt 1 Punkt in Flensburg — ein Fahrverbot fällt hier noch nicht an. Bemerkenswert ist der Sprung an der nächsten Stufengrenze: Bei 26 km/h zu schnell steigt das Bußgeld auf 180 €, weil dann die nächsthöhere Katalogstufe greift. Ein einziger Stundenkilometer mehr kostet hier also 65 € zusätzlich. Genau deshalb lohnt der Blick auf den Toleranzabzug (innerorts 3 km/h bis Tempo 100, darüber 3 %): Er entscheidet mitunter über die Stufe. Zur Einordnung: Dieselbe Überschreitung außerorts kostet nur 100 € statt 115 €. Punkte fallen in beiden Fällen ab 21 km/h an. Maßgeblich bleibt der Bescheid; dies ist keine Rechtsberatung.',
      },
      {
        typ: 'text',
        titel: 'Punkte in Flensburg & das Fahreignungsregister',
        html: `<p>Schwerere Verstöße werden zusätzlich zum Bußgeld mit <strong>Punkten</strong> im Fahreignungsregister (FAER) beim Kraftfahrt-Bundesamt in Flensburg geahndet. Je nach Schwere gibt es <strong>1, 2 oder 3 Punkte</strong> pro Verstoß: 1 Punkt für gewöhnliche Ordnungswidrigkeiten (z. B. ab 21 km/h zu schnell), 2 Punkte für grobe Verstöße mit Fahrverbot, 3 Punkte für Straftaten.</p><p>Der Punktestand löst gestaffelte Maßnahmen aus: Bei <strong>1–3 Punkten</strong> erfolgt eine Vormerkung, bei <strong>4–5 Punkten</strong> eine kostenpflichtige Ermahnung, bei <strong>6–7 Punkten</strong> eine Verwarnung — und bei <strong>8 Punkten</strong> wird die Fahrerlaubnis entzogen. Punkte verfallen einzeln nach 2,5 Jahren (1 Punkt), 5 Jahren (2 Punkte) oder 10 Jahren (Straftaten). Einmal in fünf Jahren lässt sich durch ein freiwilliges Fahreignungsseminar 1 Punkt abbauen — allerdings nur bei höchstens 5 Punkten. Wer kurz vor dem Entzug steht, kann Punkte also nicht mehr per Seminar abbauen.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Weitere Verstöße (PKW)',
        kopf: ['Verstoß', 'Bußgeld', 'Punkte', 'Fahrverbot'],
        zeilen: [
          ['Rotlicht (unter 1 Sek)', '90 €', '1', '—'],
          ['Rotlicht (über 1 Sek)', '200 €', '2', '1 Monat'],
          ['Rotlicht mit Gefährdung', '320 €', '2', '1 Monat'],
          ['Handy am Steuer', '100 €', '1', '—'],
          ['Handy mit Gefährdung', '150 €', '2', '1 Monat'],
          ['Abstand < 5/10 (über 80 km/h)', '75 €', '1', '—'],
          ['Abstand < 3/10 (über 80 km/h)', '160 €', '2', '1 Monat'],
          ['Abstand < 1/10 (über 80 km/h)', '320 €', '2', '3 Monate'],
          ['Alkohol 0,5–1,09 ‰ (erstmalig)', '500 €', '2', '1 Monat'],
        ],
        fussnote: 'Abstandswerte gelten bei einer Geschwindigkeit über 80 km/h; darunter fallen die Bußgelder deutlich geringer aus. Die Bruchangaben („< 5/10") beziehen sich auf den Abstand im Verhältnis zum halben Tachowert in Metern. Beim Handy zählt jede Nutzung mit Aufnehmen oder Halten des Geräts, auch an der roten Ampel bei laufendem Motor. Ab 1,1 ‰ ist Alkohol am Steuer keine Ordnungswidrigkeit mehr, sondern eine Straftat mit Entzug der Fahrerlaubnis und in der Regel MPU. Bei wiederholtem Alkoholverstoß (0,5–1,09 ‰) steigt das Bußgeld auf 1.000 € beim zweiten und 1.500 € beim dritten Mal. Für LKW und Busse gelten erhöhte Sätze.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rotlichtverstoß über 1 Sekunde mit Gefährdung',
        schritte: [
          { label: 'Verstoß einordnen', formel: 'Rotlicht > 1 Sek, mit Gefährdung', ergebnis: 'qualifiziert + Gefährdung' },
          { label: 'Bußgeld laut Katalog', formel: 'Stufe „mit Gefährdung"', ergebnis: '320 €' },
          { label: 'Punkte und Fahrverbot', formel: '2 Punkte + 1 Monat', ergebnis: '320 € · 2 P · 1 Monat' },
        ],
        fazit: 'Entscheidend beim Rotlichtverstoß ist die Rotphase: War die Ampel beim Überfahren weniger als 1 Sekunde rot, gilt es als einfacher Verstoß (90 € + 1 Punkt). Ab 1 Sekunde Rot spricht man vom qualifizierten Rotlichtverstoß — 200 € + 2 Punkte + 1 Monat Fahrverbot. Kommt eine konkrete Gefährdung hinzu, steigt das Bußgeld auf 320 €, bei Sachbeschädigung auf 360 € (jeweils 2 Punkte, 1 Monat Fahrverbot). Die 1-Sekunden-Grenze wird technisch über die Ampelschaltung erfasst und ist der häufigste Streitpunkt im Einspruch. Gemessen wird die Zeit zwischen dem Umschalten auf Rot und dem Überfahren der Haltelinie — wenige Zehntelsekunden entscheiden hier über die doppelte Punktzahl und ein Fahrverbot. Maßgeblich ist der Bescheid; dies ist keine Rechtsberatung.',
      },
      {
        typ: 'text',
        titel: 'Ab wann ein Fahrverbot droht',
        html: `<p>Ein <strong>Fahrverbot</strong> ist die zeitweise Untersagung, ein Fahrzeug zu führen — in der Regel <strong>1 bis 3 Monate</strong>. Anders als beim Entzug der Fahrerlaubnis bekommt man den Führerschein danach automatisch zurück. Bei Geschwindigkeit droht es innerorts ab <strong>31 km/h</strong> zu schnell, außerorts ab <strong>41 km/h</strong> (jeweils zunächst 1 Monat); bei sehr hohen Überschreitungen steigt es auf 2 oder 3 Monate.</p><p>Auch andere Verstöße führen zum Fahrverbot: ein qualifizierter <strong>Rotlichtverstoß</strong> (über 1 Sekunde Rot), <strong>Alkohol ab 0,5 ‰</strong>, Handy am Steuer mit Gefährdung oder ein schwerer Abstandsverstoß. Bei 26–30 km/h zu schnell droht das Fahrverbot nur für <strong>Wiederholungstäter</strong> (zweimal innerhalb von 12 Monaten). Eine Sonderstellung hat Alkohol ab <strong>1,1 ‰</strong>: Das ist keine Ordnungswidrigkeit mehr, sondern eine Straftat mit Entzug der Fahrerlaubnis und meist MPU — kein bloßes Fahrverbot, sondern eine deutlich härtere Folge mit Sperrfrist.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Das Punktesystem auf einen Blick',
        werte: [
          { label: '1–3 Punkte', wert: 'Vormerkung', hinweis: 'keine direkte Maßnahme, der Verstoß wird aber registriert' },
          { label: '4–5 Punkte', wert: 'Ermahnung', hinweis: 'schriftlich und kostenpflichtig; Punkteabbau per Seminar noch möglich' },
          { label: '6–7 Punkte', wert: 'Verwarnung', hinweis: 'die letzte Warnstufe vor dem Entzug der Fahrerlaubnis' },
          { label: '8 Punkte', wert: 'Entzug der Fahrerlaubnis', hinweis: 'Neuerteilung erst nach einer Sperrfrist von mindestens 6 Monaten, in der Regel mit MPU' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Sonderregeln in der Probezeit',
        kopf: ['Sachverhalt', 'Einordnung', 'Folge'],
        zeilen: [
          ['Geschwindigkeit ab 21 km/h, Rotlicht, Alkohol', 'A-Verstoß (schwer)', 'Aufbauseminar + Probezeit um 2 Jahre verlängert'],
          ['Handy am Steuer, abgefahrene Reifen', 'B-Verstoß (leichter)', 'erst zwei B-Verstöße lösen die Folge aus'],
          ['1 A-Verstoß oder 2 B-Verstöße', 'erste Stufe', 'Aufbauseminar + Probezeitverlängerung'],
          ['weiterer Verstoß danach', 'zweite Stufe', 'Verwarnung + Empfehlung verkehrspsychologischer Beratung'],
          ['Alkohol in der Probezeit / unter 21', '0,0-‰-Grenze', '250 € + 1 Punkt + Aufbauseminar'],
        ],
        fussnote: 'In der zweijährigen Probezeit und für Fahrende unter 21 Jahren gilt die absolute 0,0-Promille-Grenze. Ein einziger A-Verstoß oder zwei B-Verstöße lösen bereits ein verpflichtendes Aufbauseminar aus und verlängern die Probezeit um zwei Jahre. Wer danach erneut auffällt, erhält eine Verwarnung und die Empfehlung einer verkehrspsychologischen Beratung; bei weiterer Auffälligkeit droht der Entzug. Die Folgen treffen Fahranfänger also deutlich härter als erfahrene Fahrer. Werte aus dem Bußgeldkatalog — maßgeblich bleibt der amtliche Bescheid.',
      },
      {
        typ: 'checkliste',
        titel: 'Bußgeldbescheid prüfen — Schritt für Schritt',
        punkte: [
          'Zustelldatum notieren: Die Einspruchsfrist beträgt 2 Wochen (14 Tage) ab Zustellung.',
          'Persönliche Daten sowie Fahrzeug- und Kennzeichenangaben auf Richtigkeit prüfen.',
          'Tatvorwurf, Ort, Zeit und gemessene Überschreitung mit dem tatsächlichen Geschehen abgleichen.',
          'Messverfahren und Eichung des Messgeräts hinterfragen (liegt ein gültiger Eichschein vor?).',
          'Toleranzabzug prüfen: Wurde er korrekt vom gemessenen Wert abgezogen?',
          'Bei Bußgeld ab etwa 200 €, Punkten oder Fahrverbot einen Anwalt für Verkehrsrecht hinzuziehen.',
          'Verkehrsrechtsschutz prüfen — sie übernimmt in der Regel die Anwaltskosten.',
          'Im Zweifel fristwahrend Einspruch einlegen; die Frist verlängert sich nicht.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Orientierung — keine Rechtsberatung',
        text: 'Die Werte in diesem Rechner und in den Tabellen geben den bundesweiten Bußgeldkatalog wieder und dienen der groben Orientierung. Maßgeblich für Ihren konkreten Fall ist allein der amtliche Bußgeldbescheid der Behörde — er kann durch besondere Umstände (Voreintragungen, Gefährdung, Tateinheit oder regionale Praxis) abweichen. Der Bußgeldkatalog wird zudem von Zeit zu Zeit geändert; die hier genannten Sätze gelten nach der Novelle von 2021. Diese Seite ersetzt keine Rechtsberatung. Bei Punkten, Fahrverbot, hohem Bußgeld oder einer drohenden Straftat (etwa Alkohol ab 1,1 ‰) sollten Sie anwaltlichen Rat einholen, statt sich allein auf Katalogwerte zu verlassen.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Einspruchsfrist: 2 Wochen ab Zustellung',
        text: 'Gegen einen Bußgeldbescheid können Sie innerhalb von zwei Wochen (14 Tagen) ab Zustellung Einspruch einlegen — diese Frist ist knapp und verlängert sich nicht. Entscheidend ist das Zustelldatum, nicht das Datum des Bescheids. Ein erheblicher Teil der Bescheide ist erfahrungsgemäß angreifbar: falsche Messwerte, nicht geeichte Geräte, Verwechslung des Fahrers oder Formfehler. Wer Zweifel hat, sollte fristwahrend Einspruch einlegen und den Bescheid prüfen lassen — eine Verkehrsrechtsschutzversicherung übernimmt dabei meist die Anwaltskosten. Wird die Frist versäumt, wird der Bescheid rechtskräftig und das Bußgeld fällig.',
      },
    ],
    quellen: [
      {
        titel: 'Bußgeldkatalog-Verordnung (BKatV)',
        url: 'https://www.gesetze-im-internet.de/stvg/',
        hinweis: 'Bußgelder, Punkte und Fahrverbote im bundesweiten Katalog',
      },
      {
        titel: 'Kraftfahrt-Bundesamt — Fahreignungsregister',
        url: 'https://www.kba.de',
        hinweis: 'Punktesystem in Flensburg (FAER)',
      },
    ],
  },
  {
    slug: 'autokosten-rechner',
    letzteAktualisierung: '2026-12-24',
    titel: 'Autokosten-Rechner',
    beschreibung: 'Autokosten berechnen: Monatliche und jährliche Gesamtkosten Ihres Autos — von Versicherung über Sprit bis Wertverlust.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Autokosten-Rechner — Monatliche Kosten',
    metaDescription: 'Autokosten berechnen: Wertverlust, Sprit oder Strom, Versicherung, Steuer und Wartung pro Monat und pro Kilometer. Kostenlos, mit KI-Erklärung.',
    keywords: ['autokosten rechner', 'autokosten berechnen', 'was kostet ein auto im monat', 'autokosten pro km', 'kosten auto pro monat', 'wertverlust auto', 'unterhaltskosten auto', 'kfz kosten rechner', 'auto gesamtkosten', 'kosten pro kilometer'],
    icon: '🚗',
    beispiel: `Neuwagen 25.000 €, 5 Jahre Haltedauer, 15.000 km/Jahr, 7 l/100 km Benzin (${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l) → Wertverlust ${eurT(akBlock('Wertverlust') / 12)} €/Mon. | Sprit ${eurT(akBlock('Kraftstoff') / 12)} €/Mon. | Versicherung 80 €/Mon. | Gesamt ca. ${eurT(AK.gesamtMonat)} €/Monat = ${eur(AK.kostenProKm)} €/km.`,
    faq: [
      {
        frage: 'Wie viel kostet ein Auto im Monat?',
        antwort: `Das hängt vor allem davon ab, ob das Auto neu oder gebraucht ist. Der ADAC hat im ${ADAC_AUTOKOSTEN.stand} die Kosten von ${eurT(ADAC_AUTOKOSTEN.modelle)} Neuwagen berechnet, über fünf Jahre, 15.000 km im Jahr und mit Wertverlust. Ein ${ADAC_GOLF.name} kommt auf ${ADAC_GOLF.monat} € im Monat, das günstigste Modell, ein ${ADAC_MIN.name}, auf ${ADAC_MIN.monat} €. Weniger als 600 € kosten nur ${ADAC_AUTOKOSTEN.unter600} Modelle. Gebrauchte sind günstiger: Für einen drei Jahre alten ${ADAC_GEBRAUCHT.name} kam der ADAC (${ADAC_GEBRAUCHT.stand}) auf ${ADAC_GEBRAUCHT.monat} € im Monat, dort aber ohne Wertverlust.`,
      },
      {
        frage: 'Was sind die größten Kostenfaktoren beim Auto?',
        antwort: `Meist der Wertverlust. Beim Beispielfahrzeug sind es ${akAnteil(akBlock('Wertverlust'))} % der Kosten, danach kommen Kraftstoff (${akAnteil(akBlock('Kraftstoff'))} %), Wartung und Reifen (${akAnteil(akBlock('Wartung & Reifen'))} %) und Versicherung (${akAnteil(akBlock('Versicherung'))} %). Viele unterschätzen den Wertverlust: Ein Neuwagen für 30.000 € verliert im ersten Jahr rund ${eurT(30_000 * wertverlustRate(0, 'verbrenner'))} €, das sind ${eurT(30_000 * wertverlustRate(0, 'verbrenner') / 12)} € im Monat.`,
      },
      {
        frage: 'Wie berechne ich die Kosten pro Kilometer?',
        antwort: `Teilen Sie die jährlichen Gesamtkosten (inkl. Wertverlust, Sprit, Versicherung, Steuer, Wartung) durch die jährliche Fahrleistung. Beispiel: 7.000 € Jahreskosten ÷ 15.000 km = 0,47 €/km. Zum Vergleich: Für einen neuen ${ADAC_GOLF.name} nennt der ADAC ${eur(ADAC_GOLF.centProKm / 100)} €/km (${ADAC_AUTOKOSTEN.stand}).`,
      },
      {
        frage: 'Ist ein Elektroauto günstiger als ein Benziner?',
        antwort: `Bei Energie, Wartung und Steuer meistens ja, bei Kaufpreis und Wertverlust meistens nein. Zu Hause geladener Strom kostet mit den Startwerten rund ${eur(18 * STROM)} € auf 100 km, Benzin ${eur(7 * SPRITPREISE_REFERENZ.superE10)} €. E-Autos mit Erstzulassung bis ${efDatum(ELEKTRO_BEFREIUNG.erstzulassungBis)} zahlen zehn Jahre keine Kfz-Steuer, längstens bis ${efDatum(ELEKTRO_BEFREIUNG.maxBefreiungBis)}. Dafür verlieren sie schneller an Wert. Ab welcher Fahrleistung sich das E-Auto insgesamt lohnt, zeigt der E-Auto-oder-Verbrenner-Rechner.`,
      },
      {
        frage: 'Wie kann ich meine Autokosten senken?',
        antwort: 'Am meisten bewirkt die Wahl des Autos: Ein Gebrauchter hat den steilsten Wertverlust schon hinter sich. Danach lohnt der Blick auf die Kfz-Versicherung, ein Wechsel kann laut Verbraucherzentrale mehrere hundert Euro sparen. Wer vorausschauend fährt und Ballast ausräumt, verbraucht laut ADAC bis zu 20 Prozent weniger Kraftstoff. Dazu kommen der richtige Reifendruck, eine freie Werkstatt und Apps, die die Spritpreise vergleichen.',
      },
      {
        frage: 'Wie hoch ist der Wertverlust bei einem Neuwagen?',
        antwort: `Der Rechner nutzt eine Durchschnittskurve. Ein neuer Benziner oder Diesel verliert danach im 1. Jahr ${akRate(1)} %, im 2. Jahr ${akRate(2)} %, im 3. Jahr ${akRate(3)} %, im 4. Jahr ${akRate(4)} %, im 5. Jahr ${akRate(5)} % und später ${akRate(6)} % im Jahr. Nach 5 Jahren sind noch ${akRestAnteil(5)} % übrig, bei 25.000 € also ${akRest(5)}. E-Autos verlieren schneller: Nach 5 Jahren bleiben ${akRestAnteil(5, 'elektro')} %, bei 25.000 € also ${akRest(5, 'elektro')}.`,
      },
      {
        frage: 'Lohnt sich ein eigenes Auto oder ist Carsharing günstiger?',
        antwort: 'Das Umweltbundesamt nennt 12.500 km im Jahr als Richtwert: Wer weniger fährt, kommt mit Carsharing häufig günstiger weg. In der Stadt lässt es sich mit Bus und Bahn verbinden (Deutschlandticket 63 €/Monat seit 2026). Auf dem Land ohne ÖPNV ist das eigene Auto praktisch alternativlos.',
      },
    ],
    quellen: [
      { titel: 'ADAC: Autokostenübersicht Herbst/Winter 2026', url: ADAC_AUTOKOSTEN.url, hinweis: `Kosten von ${eurT(ADAC_AUTOKOSTEN.modelle)} Neuwagen im Monat und je Kilometer, Stand ${ADAC_AUTOKOSTEN.stand}` },
      { titel: 'ADAC: Gebraucht und günstig', url: ADAC_GEBRAUCHT.url, hinweis: 'Unterhaltskosten drei Jahre alter Autos, ohne Wertverlust, 19.03.2026' },
      { titel: 'ADAC: Tipps zum Spritsparen', url: 'https://www.adac.de/verkehr/tanken-kraftstoff-antrieb/tipps-zum-tanken/sprit-sparen-tipps/', hinweis: 'bis zu 20 Prozent weniger Kraftstoff' },
      { titel: 'DAT: Der Gebrauchtwagenmarkt im Oktober 2026', url: 'https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/', hinweis: 'Restwerte drei Jahre alter Pkw; danach ist die Wertverlustkurve abgeglichen, Stand 06.11.2026' },
      { titel: 'Umweltbundesamt: Carsharing nutzen', url: 'https://www.umweltbundesamt.de/umwelttipps-fuer-den-alltag/mobilitaet/carsharing-nutzen', hinweis: 'Richtwert 12.500 km im Jahr, Stand 10.07.2026' },
      { titel: 'Verbraucherzentrale: Kfz-Versicherung', url: 'https://www.verbraucherzentrale.de/haftpflicht-und-kasko', hinweis: 'Ersparnis beim Wechsel, Kündigung bis zum 30. November' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'TCO: die wahren Kosten eines Autos',
        html: `<p>Die meisten Autofahrer kennen ihre Tankrechnung und die Versicherungsprämie — aber nicht die <strong>Gesamtbetriebskosten</strong> (englisch Total Cost of Ownership, TCO). Genau die entscheiden, was ein Auto wirklich kostet. Für einen neuen ${ADAC_GOLF.name} setzt der ADAC <strong>${ADAC_GOLF.monat} Euro im Monat</strong> an (${ADAC_AUTOKOSTEN.stand}, fünf Jahre, 15.000 km im Jahr), und der größte Posten ist meist unsichtbar: der Wertverlust.</p><p>Der Rechner addiert alle Kostenblöcke zur Jahres- und Monatssumme und teilt sie auf die Fahrleistung um — das ergibt die aussagekräftigste Kennzahl, die <strong>Kosten pro Kilometer</strong>. Sechs Gruppen fließen ein: Wertverlust (oder Finanzierungsrate), Kraftstoff, Versicherung, Kfz-Steuer, Wartung mit Reifen und TÜV sowie sonstige Kosten wie Parken und Pflege. Erst diese Vollkostenrechnung macht verschiedene Fahrzeuge und auch die Alternative zum eigenen Auto fair vergleichbar. Die folgenden Beispiele rechnen mit einem Neuwagen für 25.000 Euro, 15.000 km im Jahr und 7 l/100 km Benzin zu ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l. Alle Werte lassen sich im Rechner durch die eigenen ersetzen — das Beispiel dient nur als Orientierung für die Größenordnung der einzelnen Posten.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kostenblöcke eines Beispielfahrzeugs (25.000 €, 15.000 km/Jahr)',
        werte: [
          { label: 'Wertverlust', wert: `${eurT(akBlock('Wertverlust'))} €/Jahr`, hinweis: `${akAnteil(akBlock('Wertverlust'))} % — der größte Posten` },
          { label: 'Kraftstoff', wert: `${eurT(akBlock('Kraftstoff'))} €/Jahr`, hinweis: `${akAnteil(akBlock('Kraftstoff'))} % — 7 l/100 km zu ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l` },
          { label: 'Versicherung', wert: `${eurT(akBlock('Versicherung'))} €/Jahr`, hinweis: `${akAnteil(akBlock('Versicherung'))} % — Haftpflicht plus Kasko, je nach SF-Klasse` },
          { label: 'Wartung & Reifen', wert: `${eurT(akBlock('Wartung & Reifen'))} €/Jahr`, hinweis: `${akAnteil(akBlock('Wartung & Reifen'))} % — Inspektion, Verschleiß, Reifenwechsel` },
          { label: 'Pflege', wert: `${eurT(akBlock('Parken & Pflege'))} €/Jahr`, hinweis: `${akAnteil(akBlock('Parken & Pflege'))} % — Waschanlage und Pflege (ohne Stellplatzmiete)` },
          { label: 'Kfz-Steuer & TÜV', wert: `${eurT(akBlock('Kfz-Steuer') + akBlock('TÜV / HU+AU'))} €/Jahr`, hinweis: `${akAnteil(akBlock('Kfz-Steuer') + akBlock('TÜV / HU+AU'))} % — gesetzlich, kaum beeinflussbar` },
          { label: 'Gesamt', wert: `${eurT(AK_GESAMT)} €/Jahr`, hinweis: `≈ ${eurT(AK_GESAMT / 12)} €/Monat = ${eur(AK_GESAMT / 15000)} €/km bei 15.000 km Jahresfahrleistung` },
        ],
      },
      {
        typ: 'text',
        titel: 'Wertverlust — der größte und stillste Posten',
        html: `<p>Der <strong>Wertverlust</strong> ist bei den meisten Autos der größte einzelne Kostenfaktor. Im Beispiel oben sind es ${akAnteil(akBlock('Wertverlust'))} Prozent der Gesamtkosten, beim ${ADAC_GOLF.name} rechnet der ADAC mit ${ADAC_GOLF_WV} Prozent. Er tut nicht weh, weil kein Geld vom Konto abgeht; trotzdem ist er real und schlägt beim Verkauf voll durch. Ein neuer Benziner oder Diesel verliert im <strong>ersten Jahr rund ${akRate(1)} Prozent</strong> seines Werts, im zweiten ${akRate(2)}, im dritten ${akRate(3)} und ab dem sechsten Jahr noch rund ${akRate(6)} Prozent im Jahr. E-Autos verlieren schneller, im ersten Jahr rund ${akRate(1, 'elektro')} Prozent. Der Rechner setzt deshalb je nach Antrieb und Alter des Autos eine andere Rate an; die ganze Kurve zeigt der <a href="/auto/wertverlust-auto-rechner">Wertverlust-Rechner</a>.</p><p>Daraus folgt eine einfache Spar-Logik: Den steilsten Wertverlust trägt der Erstkäufer. Wer einen zwei bis vier Jahre alten <strong>Gebrauchtwagen</strong> kauft, überspringt genau diese teuerste Phase und bekommt das beste Verhältnis aus geringem Wertverlust und noch hoher Zuverlässigkeit. Auch die Haltedauer wirkt: Je länger man ein Auto fährt, desto stärker verteilt sich der einmalige Wertverlust auf viele Jahre — ein Auto acht statt fünf Jahre zu fahren senkt den jährlichen Wertverlust deutlich. Bei einer Finanzierung tritt an die Stelle des Wertverlusts die monatliche Rate als Belastung — der Rechner setzt dann die Rate an, damit die Anschaffung nicht doppelt gezählt wird.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Restwert eines 25.000-€-Neuwagens nach Haltedauer (Benziner oder Diesel)',
        werte: [
          { label: 'Nach 1 Jahr', wert: akRest(1), hinweis: `${akRestAnteil(1)} % — allein im ersten Jahr −${akRate(1)} %` },
          { label: 'Nach 3 Jahren', wert: akRest(3), hinweis: `${akRestAnteil(3)} % — Ende der steilsten Phase, idealer Gebrauchtkauf-Zeitpunkt` },
          { label: 'Nach 5 Jahren', wert: akRest(5), hinweis: `${akRestAnteil(5)} % — rund die Hälfte des Neupreises ist weg` },
          { label: 'Nach 8 Jahren', wert: akRest(8), hinweis: `${akRestAnteil(8)} % — ab dem sechsten Jahr noch rund ${akRate(6)} % Verlust im Jahr` },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kosten pro Kilometer berechnen',
        schritte: [
          { label: 'Alle Kostenblöcke zur Jahressumme addieren', formel: 'Wertverlust + laufende Kosten', ergebnis: `${eurT(AK_GESAMT)} €/Jahr` },
          { label: 'Auf die Fahrleistung umlegen', formel: `${eurT(AK_GESAMT)} € ÷ 15.000 km`, ergebnis: `${eur(AK_GESAMT / 15000)} €/km` },
          { label: 'Auf den Tag umlegen', formel: `${eurT(AK_GESAMT)} € ÷ 365`, ergebnis: `${eur(AK_GESAMT / 365)} €/Tag` },
          { label: 'Auf den Monat umlegen', formel: `${eurT(AK_GESAMT)} € ÷ 12`, ergebnis: `${eur(AK_GESAMT / 12)} €/Monat` },
        ],
        fazit: `Das Beispielfahrzeug kostet rund ${eur(AK.kostenProKm)} € pro gefahrenem Kilometer, etwa ${eurT(AK_GESAMT / 365)} € pro Tag oder ${eurT(AK.gesamtMonat)} € im Monat. Der Kilometersatz ist das fairste Vergleichsmaß, weil er Anschaffung und laufende Kosten zusammenfasst. Der ADAC kommt für einen neuen ${ADAC_GOLF.name} auf ${eur(ADAC_GOLF.centProKm / 100)} €/km, für das günstigste von ${eurT(ADAC_AUTOKOSTEN.modelle)} Modellen, einen ${ADAC_MIN.name}, auf ${eur(ADAC_MIN.centProKm / 100)} €/km (${ADAC_AUTOKOSTEN.stand}). Wer deutlich darüber liegt, fährt entweder wenig oder ein teures Fahrzeug. Zum Vergleich: Die steuerliche Entfernungspauschale von 0,38 € je Entfernungskilometer (seit 2026 ab dem ersten Kilometer) gilt nur für die einfache Strecke, umgerechnet also rund 0,19 € je gefahrenem Kilometer — sie deckt die realen Vollkosten bei Weitem nicht ab. Ein gutes Argument, die eigenen Kosten einmal ehrlich durchzurechnen.`,
      },
      {
        typ: 'tabelle',
        titel: 'Energiekosten nach Antriebsart (typische Werte)',
        kopf: ['Antrieb', 'Typischer Verbrauch', 'Energiepreis', 'Energiekosten/100 km'],
        zeilen: [
          ['Benzin', '7 l/100 km', `${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l`, `${eur(7 * SPRITPREISE_REFERENZ.superE10)} €`],
          ['Diesel', '5,5 l/100 km', `${eur(SPRITPREISE_REFERENZ.diesel, 3)} €/l`, `${eur(5.5 * SPRITPREISE_REFERENZ.diesel)} €`],
          ['Elektro', '18 kWh/100 km', `${eur(STROM)} €/kWh`, `${eur(18 * STROM)} €`],
          ['Hybrid', '5 l/100 km', `${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l`, `${eur(5 * SPRITPREISE_REFERENZ.superE10)} €`],
        ],
        fussnote: `Energiepreise als Standardwerte des Rechners (Benzin ${eur(SPRITPREISE_REFERENZ.superE10, 3)} €/l, Diesel ${eur(SPRITPREISE_REFERENZ.diesel, 3)} €/l, Strom ${eur(STROM)} €/kWh); der Verbrauch ist ein typischer Beispielwert und im Rechner frei einstellbar. Die Tabelle zeigt nur die Energiekosten, nicht die Gesamtkosten — Diesel und Elektro haben oft höhere Anschaffung bzw. Steuer/Versicherung, die sich erst über die Fahrleistung rechnen. Beim Elektroauto hängt der Preis pro 100 km zudem stark davon ab, ob zu Hause günstig oder unterwegs am teuren Schnelllader geladen wird — die Spanne ist hier größer als bei Benzin oder Diesel.`,
      },
      {
        typ: 'statistik',
        titel: 'Fixkosten gegen variable Kosten (Beispielfahrzeug)',
        werte: [
          { label: 'Fixkosten', wert: `${eurT(AK_FIX)} €/Jahr`, hinweis: `${akAnteil(AK_FIX)} % — fallen an, ob man fährt oder nicht: Wertverlust, Versicherung, Kfz-Steuer, TÜV-Anteil (Stellplatz im Beispiel 0 €)` },
          { label: 'Variable Kosten', wert: `${eurT(AK_VARIABEL)} €/Jahr`, hinweis: `${100 - akAnteil(AK_FIX)} % — hängen an der Nutzung: Kraftstoff, Wartung, Reifen und Pflege` },
        ],
      },
      {
        typ: 'text',
        titel: 'Fixkosten: unabhängig von der Fahrleistung',
        html: `<p>Ein entscheidender Punkt für die Wirtschaftlichkeit: Ein großer Teil der Autokosten ist <strong>fix</strong> — er fällt an, egal ob das Auto bewegt wird oder in der Garage steht. Wertverlust, Versicherung, Kfz-Steuer, der TÜV-Anteil und die Stellplatzmiete laufen weiter. Im Beispiel sind das rund ${akAnteil(AK_FIX)} Prozent der Gesamtkosten. Nur die <strong>variablen Kosten</strong> — Kraftstoff sowie verschleißabhängige Wartung und Reifen — hängen direkt an den gefahrenen Kilometern.</p><p>Diese Aufteilung erklärt ein scheinbares Paradox: <strong>Wenigfahrer zahlen pro Kilometer am meisten</strong>. Wer nur 5.000 km im Jahr fährt, verteilt dieselben Fixkosten auf wenige Kilometer — der Kilometersatz steigt stark. Genau hier wird Carsharing interessant: Das Umweltbundesamt nennt 12.500 km im Jahr als Richtwert, darunter ist es häufig günstiger als ein eigenes Auto, vor allem in der Stadt mit dem Deutschlandticket dazu. Auf dem Land ohne ÖPNV-Anbindung ändert sich diese Rechnung, weil das Auto dort oft alternativlos ist und der Zeitgewinn zusätzlich zählt. Auch der Zweitwagen lohnt sich finanziell selten, wenn er nur wenige tausend Kilometer im Jahr bewegt wird.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Vielfahrer gegen Wenigfahrer: derselbe Wagen, anderer Kilometersatz',
        schritte: [
          { label: 'Wenigfahrer (5.000 km/Jahr)', formel: `${eurT(akJahr(5000))} € ÷ 5.000 km`, ergebnis: `${eur(akJahr(5000) / 5000)} €/km` },
          { label: 'Beispielfahrzeug (15.000 km/Jahr)', formel: `${eurT(AK_GESAMT)} € ÷ 15.000 km`, ergebnis: `${eur(AK_GESAMT / 15000)} €/km` },
          { label: 'Vielfahrer (20.000 km/Jahr)', formel: `${eurT(akJahr(20000))} € ÷ 20.000 km`, ergebnis: `${eur(akJahr(20000) / 20000)} €/km` },
        ],
        fazit: `Es ist dasselbe Auto — nur die Fahrleistung ändert sich. Beim Wenigfahrer kostet der Kilometer mit ${eur(akJahr(5000) / 5000)} € fast das Dreifache des Vielfahrers (${eur(akJahr(20000) / 20000)} €), weil sich die hohen Fixkosten auf viel weniger Kilometer verteilen. Die Jahressumme steigt mit den Kilometern nur moderat (von ${eurT(akJahr(5000))} auf ${eurT(akJahr(20000))} €), weil allein der variable Kraftstoffanteil mitwächst. Wer ein Auto kaum nutzt, sollte den Kilometersatz ehrlich kalkulieren. Genau dieser Effekt erklärt auch, warum sich ein teurer Diesel oder ein Elektroauto mit höherer Anschaffung erst ab vielen Kilometern lohnt: Der niedrigere Energiepreis pro Kilometer muss erst die höheren Fixkosten wieder einspielen.`,
      },
      {
        typ: 'tabelle',
        titel: 'Kostenposten-Übersicht: Höhe im Beispiel und Stellschrauben',
        kopf: ['Kostenposten', 'Beispiel im Jahr', 'Beeinflussbar?'],
        zeilen: [
          ['Wertverlust', `${eurT(akBlock('Wertverlust'))} €`, 'bedingt — Modellwahl, Haltedauer, Gebrauchtkauf'],
          ['Kraftstoff / Strom', `${eurT(akBlock('Kraftstoff'))} €`, 'ja — Antrieb, Fahrweise, Tankstellenwahl'],
          ['Versicherung', `${eurT(akBlock('Versicherung'))} €`, 'ja — Tarifvergleich, SF-Klasse, Selbstbeteiligung'],
          ['Wartung & Reifen', `${eurT(akBlock('Wartung & Reifen'))} €`, 'bedingt — freie statt Vertragswerkstatt'],
          ['Parken & Pflege', `${eurT(akBlock('Parken & Pflege'))} €`, 'ja — Stellplatz, Eigenpflege'],
          ['Kfz-Steuer', `${eurT(akBlock('Kfz-Steuer'))} €`, 'nein — gesetzlich nach Hubraum/CO₂'],
          ['TÜV / HU+AU', `${eurT(akBlock('TÜV / HU+AU'))} €`, 'nein — Pflicht alle zwei Jahre'],
        ],
        fussnote: 'Beträge des Beispielfahrzeugs, ohne Stellplatzmiete; die tatsächliche Höhe hängt stark von Modell, Region und Fahrprofil ab. Die größten Stellschrauben sind die Modell- bzw. Gebrauchtwahl (Wertverlust) und der jährliche Versicherungsvergleich. Die gesetzlich fixen Posten — Kfz-Steuer und TÜV — sind klein und kaum beeinflussbar; den Hebel hat man bei den großen Blöcken Wertverlust, Kraftstoff und Versicherung.',
      },
      {
        typ: 'checkliste',
        titel: 'Autokosten realistisch kalkulieren',
        punkte: [
          'Den Wertverlust immer mitrechnen — er ist meist größer als die Spritkosten, auch wenn er nicht auffällt.',
          'Mit Vollkosten pro Kilometer rechnen, nicht nur mit dem Tankpreis: Versicherung, Steuer, Wartung und Wertverlust gehören dazu.',
          'Die eigene Fahrleistung ehrlich schätzen — sie entscheidet über den Kilometersatz und damit über die Carsharing-Grenze.',
          'Versicherung jährlich vergleichen; ein Wechsel kann mehrere hundert Euro sparen. Die meisten Verträge lassen sich bis zum 30. November kündigen, nach einer Beitragserhöhung noch einen Monat ab der Mitteilung (Sonderkündigungsrecht).',
          'Beim Antrieb die Gesamtkosten betrachten, nicht nur den Energiepreis: Diesel und Elektro rechnen sich erst ab höherer Fahrleistung.',
          'Bei Finanzierung oder Leasing die Rate statt des Wertverlusts ansetzen — sonst zählt man die Anschaffung doppelt.',
          'Reifen, TÜV und größere Inspektionen als jährlichen Durchschnitt ansetzen, auch wenn sie nur alle ein bis zwei Jahre anfallen.',
          'Den Restwert nicht zu optimistisch schätzen — gerade bei beliebten Modellen verleitet der hohe Wiederverkaufswert dazu, den Wertverlust zu unterschätzen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Kosten pro Kilometer schlagen die Monatsrate',
        text: 'Wer Fahrzeuge oder die Alternative zum eigenen Auto vergleicht, sollte auf die Kosten pro Kilometer schauen, nicht auf die monatliche Rate. Eine niedrige Leasingrate sagt nichts über die Gesamtkosten, weil Sprit, Versicherung, Wartung und Mehrkilometer außen vor bleiben. Der Vollkosten-Kilometersatz dagegen fasst alles zusammen und macht ein sparsames Wenigfahrer-Auto und einen genutzten Vielfahrer-Wagen direkt vergleichbar — auch gegenüber Carsharing, das meist mit einem Kilometer- plus Zeitpreis abrechnet. Faustformel für den Schnellvergleich: Jahreskosten geteilt durch Jahreskilometer ergibt den eigenen Kilometersatz — liegt er über dem, was Carsharing oder ein Mietwagen für die gleiche Strecke kostet, lohnt sich das eigene Auto bei dieser Nutzung kaum. Auch beim Vergleich zweier Fahrzeuge ist der Kilometersatz ehrlicher als der Listenpreis: Ein günstiger Wagen mit hohem Verbrauch und schlechtem Wiederverkaufswert kann pro Kilometer teurer sein als ein teureres, sparsames Modell.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Referenzwerte sind Marktdurchschnitte — eigene Zahlen einsetzen',
        text: 'Die hier gezeigten Beträge beruhen auf einem Beispielfahrzeug und typischen Marktdurchschnitten. Versicherungsprämie, Kfz-Steuer, Wartungskosten und vor allem der Wertverlust hängen stark vom konkreten Modell, der Region und dem Fahrprofil ab. Setzen Sie im Rechner Ihre eigenen Werte ein — Kaufpreis, Versicherungsbeitrag aus der Police, Steuer aus dem Bescheid und die realistische Jahresfahrleistung —, dann wird aus der Überschlagsrechnung eine belastbare Kalkulation für genau Ihr Auto. Den Restwert nach der geplanten Haltedauer schätzt der Rechner aus typischen Wertverlustkurven; wer einen konkreten Wiederverkaufswert kennt (etwa aus einer Händler- oder Online-Bewertung), kann den Wertverlust damit noch genauer einordnen.',
      },
    ],
  },
  {
    slug: 'leasing-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Leasing-Rechner',
    beschreibung: 'Leasing berechnen: Leasingrate, Gesamtkosten und Vergleich Leasing vs. Finanzierung für Ihr Wunschfahrzeug.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Leasing-Rechner — Rate & Gesamtkosten',
    metaDescription: 'Leasing berechnen: Leasingrate, Gesamtkosten und Vergleich mit Finanzierung ✓ Leasingfaktor ✓ Kilometerrisiko ✓ KI-Erklärung.',
    keywords: ['leasing rechner', 'leasingrate berechnen', 'leasingfaktor', 'leasing vs finanzierung', 'auto leasing', 'leasing gesamtkosten', 'mehrkilometer leasing', 'leasing kosten'],
    icon: '🚘',
    beispiel: 'Beispiel: 35.000 € Bruttolistenpreis, Leasingfaktor 0,85, 36 Monate → Rate 297,50 € (brutto, inkl. MwSt). Gesamtkosten ohne Anzahlung 10.710 €.',
    faq: [
      {
        frage: 'Wie berechne ich meine Leasingrate?',
        antwort: 'Die Standard-Formel lautet: Bruttolistenpreis × Leasingfaktor ÷ 100 = monatliche Rate. Beim Privatleasing sind Listenpreis und Rate beide brutto, es kommt also keine Mehrwertsteuer mehr hinzu (bei Gewerbeangeboten beide netto). Beispiel: 35.000 € × 0,85 ÷ 100 = 297,50 € im Monat. Eine Anzahlung zieht der Rechner vereinfacht vom Listenpreis ab; Angebote mit Anzahlung vergleicht man besser über den Gesamtkostenfaktor. Unser Rechner zeigt auch die Gesamtkosten.',
      },
      {
        frage: 'Was ist ein guter Leasingfaktor?',
        antwort: 'Ein Leasingfaktor unter 0,8 gilt als sehr attraktiv, Werte zwischen 0,8 und 1,0 sind marktüblich. Alles über 1,2 ist tendenziell teuer. Hersteller-Aktionen (etwa bei Auslaufmodellen) können den Faktor auf 0,3 bis 0,5 drücken — hier lohnen sich Vergleiche wirklich.',
      },
      {
        frage: 'Ist Leasing günstiger als Finanzierung?',
        antwort: 'Das hängt stark vom Einzelfall ab. Leasing hat oft niedrigere Monatsraten, aber das Auto gehört Ihnen am Ende nicht. Eine Finanzierung ist teurer pro Monat, aber Sie behalten einen Restwert. Rechnen Sie immer die effektiven Kosten (Finanzierungs-Gesamtkosten − Restwert) gegen die Leasing-Gesamtkosten. Unser Vergleichstool macht genau das.',
      },
      {
        frage: 'Was passiert bei mehr Kilometern als vereinbart?',
        antwort: 'Für jeden Mehrkilometer zahlen Sie einen Aufpreis laut Leasingvertrag — typisch 5 bis 15 Cent pro km. Bei einem Satz von 10 ct/km und 5.000 km Mehrleistung pro Jahr auf 3 Jahre sind das 1.500 € Nachzahlung am Laufzeitende. Minderkilometer werden oft zu einem niedrigeren Satz erstattet.',
      },
      {
        frage: 'Kann ich Leasing von der Steuer absetzen?',
        antwort: 'Als Selbstständiger oder Unternehmer können Sie Leasingraten voll als Betriebsausgaben absetzen. Die enthaltene Mehrwertsteuer ist vorsteuerabzugsberechtigt. Bei privater Mitnutzung gilt die 1-%-Regelung oder ein Fahrtenbuch. Privatpersonen können Leasingraten nicht steuerlich geltend machen — außer bei beruflicher Nutzung im Rahmen der Pendlerpauschale.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie Leasing funktioniert — Rate, Anzahlung, Restwert',
        html: `<p><strong>Leasing</strong> ist eine zeitlich befristete Nutzungsüberlassung: Sie zahlen eine monatliche Rate dafür, ein Fahrzeug über eine vereinbarte Laufzeit zu fahren — Eigentümer bleibt die Leasinggesellschaft. Am Ende geben Sie den Wagen in der Regel zurück. Drei Größen bestimmen die Kosten: die <strong>Anzahlung</strong> (auch Leasingsonderzahlung), die <strong>monatliche Rate</strong> und die <strong>Laufzeit</strong>, meist 24 bis 48 Monate.</p><p>Wirtschaftlich zahlen Sie über die Raten vor allem den <strong>Wertverlust</strong> des Fahrzeugs während Ihrer Nutzungszeit, dazu Zinsen und Marge der Leasinggesellschaft — nicht den vollen Kaufpreis. Deshalb sind die Monatsraten oft niedriger als bei einer Finanzierung. Eine höhere Anzahlung senkt die Rate, erhöht aber die anfängliche Kapitalbindung. Wichtig für den Kostenüberblick ist nicht die Rate allein, sondern die Summe aus Anzahlung und allen Raten über die gesamte Laufzeit — die effektiven Gesamtkosten. Genau diese weist der Rechner aus. Anders als beim Kauf bauen Sie über die Raten keinen Gegenwert auf, der Ihnen am Ende bleibt; Sie bezahlen die Nutzung auf Zeit.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kostenbestandteile eines Leasingvertrags (Beispielaufteilung)',
        werte: [
          { label: 'Anzahlung (Leasingsonderzahlung)', wert: '3.000 €', hinweis: 'einmalig zu Vertragsbeginn — senkt die Monatsrate, bindet aber sofort Kapital' },
          { label: 'Summe der Leasingraten', wert: '10.764 €', hinweis: '36 Monatsraten zu je 299 € über die Laufzeit' },
          { label: 'Schlussrate / Restzahlung', wert: '0 €', hinweis: 'beim Kilometerleasing keine; beim Restwertleasing möglich, wenn der Restwert unterschritten wird' },
          { label: 'Effektive Gesamtkosten', wert: '13.764 €', hinweis: 'Anzahlung + alle Raten (+ ggf. Schlussrate) — die entscheidende Vergleichszahl' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Gesamtkosten über 36 Monate',
        schritte: [
          { label: 'Anzahlung (Sonderzahlung)', formel: '3.000 €', ergebnis: '3.000 €' },
          { label: 'Raten über die Laufzeit', formel: '299 € × 36 Monate', ergebnis: '10.764 €' },
          { label: 'Gesamtkosten = Anzahlung + Raten', formel: '3.000 € + 10.764 €', ergebnis: '13.764 €' },
        ],
        fazit: 'Für einen Vertrag mit 3.000 € Anzahlung, 299 € Monatsrate und 36 Monaten Laufzeit summieren sich die effektiven Gesamtkosten auf 13.764 €. Auf die Laufzeit umgelegt entspricht das einer monatlichen Belastung von rund 382 € — also spürbar mehr als die reine Monatsrate suggeriert, weil die Anzahlung mitgerechnet werden muss. Am Ende gehört das Fahrzeug Ihnen nicht; die 13.764 € sind reine Nutzungskosten für die drei Jahre. Genau deshalb ist die Summe aus Anzahlung und allen Raten die richtige Kennzahl für den Vergleich — nicht die Monatsrate isoliert. Eine eventuelle Schlussrate beim Restwertleasing käme noch obendrauf. Ein zweites Angebot ohne Anzahlung, aber mit höherer Rate (zum Beispiel 380 € × 36), läge mit 13.680 € fast gleichauf — erst die Gesamtkosten zeigen, welches Angebot tatsächlich günstiger ist. Wer die Anzahlung anderweitig anlegen könnte, sollte deren entgangene Rendite gedanklich mit einrechnen.',
      },
      {
        typ: 'text',
        titel: 'Der Leasingfaktor — Angebote vergleichbar machen',
        html: `<p>Leasingangebote unterscheiden sich in Preis, Laufzeit, Anzahlung und Kilometern — ein direkter Ratenvergleich führt deshalb leicht in die Irre. Der <strong>Leasingfaktor</strong> schafft eine gemeinsame Bezugsgröße. Er setzt die monatliche Rate ins Verhältnis zum Listenpreis: <strong>Leasingfaktor = Monatsrate ÷ Listenpreis × 100</strong>. Ein Faktor von 1,0 bedeutet, dass die Monatsrate genau 1 % des Listenpreises beträgt.</p><p>Der Vorteil: Ein Faktor von 0,9 bei einem 25.000-€-Kleinwagen und bei einer 60.000-€-Limousine beschreibt dieselbe Preiswürdigkeit relativ zum Fahrzeugwert. So lassen sich Angebote unterschiedlicher Klassen vergleichen. Die Einschränkung: Der Faktor ist nur dann fair, wenn <strong>Laufzeit, Inklusivkilometer und Anzahlung gleich</strong> sind. Ein scheinbar niedriger Faktor mit hoher Anzahlung oder wenigen Inklusivkilometern kann am Ende teurer sein. Achten Sie außerdem darauf, ob der Faktor auf die Brutto- oder die Netto-Rate gerechnet ist — beide Basen sind im Umlauf und führen zu unterschiedlichen Werten. Als grobe Einordnung dient die Faustregel, dass ein Faktor um 1,0 marktüblich ist; Sonderaktionen können ihn deutlich darunter drücken.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Leasingfaktor einordnen (neutrale Orientierung)',
        werte: [
          { label: 'unter 0,5', wert: 'sehr selten', hinweis: 'meist nur bei Hersteller-Sonderaktionen oder Auslaufmodellen' },
          { label: '0,5 bis 0,8', wert: 'günstig', hinweis: 'überdurchschnittlich attraktiv relativ zum Fahrzeugwert' },
          { label: '0,8 bis 1,0', wert: 'marktüblich', hinweis: 'der häufigste Bereich bei regulären Neuwagen-Angeboten' },
          { label: 'über 1,2', wert: 'tendenziell teuer', hinweis: 'genauer prüfen, welche Leistungen (Wartung, Versicherung) enthalten sind und ob kurze Laufzeit oder hohe Kilometerleistung den Wert treiben' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Leasingfaktor berechnen',
        schritte: [
          { label: 'Monatsrate und Listenpreis', formel: 'Rate 350 €, Listenpreis 35.000 €', ergebnis: 'gegeben' },
          { label: 'Faktor = Rate ÷ Listenpreis × 100', formel: '350 ÷ 35.000 × 100', ergebnis: '1,0' },
          { label: 'Gegenprobe: günstigeres Angebot', formel: '280 ÷ 35.000 × 100', ergebnis: '0,8' },
        ],
        fazit: 'Eine Rate von 350 € auf einen Listenpreis von 35.000 € ergibt einen Leasingfaktor von 1,0 — die Rate ist also genau 1 % des Listenpreises. Ein zweites Angebot mit 280 € Rate für dasselbe Fahrzeug käme auf 0,8 und wäre relativ zum Wert günstiger. Der Faktor macht damit Angebote unterschiedlicher Preisklassen direkt vergleichbar. Entscheidend bleibt aber: Vergleichen Sie nur Angebote mit gleicher Laufzeit, gleichen Inklusivkilometern und gleicher Anzahlung. Ein niedriger Faktor allein sagt noch nichts über die effektiven Gesamtkosten — die ergeben sich erst aus Anzahlung plus aller Raten über die Laufzeit. Vorsicht ist geboten, wenn ein sehr niedriger Faktor mit einer hohen Anzahlung erkauft wird: Die Anzahlung senkt die Rate und damit den Faktor, ohne dass das Angebot insgesamt günstiger sein muss. Manche Anbieter werben mit dem Netto-Faktor, andere mit dem Brutto-Faktor — fragen Sie im Zweifel nach, welche Basis dem ausgewiesenen Wert zugrunde liegt.',
      },
      {
        typ: 'tabelle',
        titel: 'Kilometerleasing vs. Restwertleasing',
        kopf: ['Merkmal', 'Kilometerleasing', 'Restwertleasing'],
        zeilen: [
          ['Abrechnungsbasis', 'gefahrene Kilometer', 'tatsächlicher Restwert bei Rückgabe'],
          ['Risiko am Laufzeitende', 'kalkulierbar (Mehr-/Minderkilometer)', 'schwer kalkulierbar (Marktwert-Risiko)'],
          ['Mögliche Nachzahlung', 'Aufpreis pro Mehrkilometer (Cent-Satz)', 'Differenz, wenn der kalkulierte Restwert unterschritten wird'],
          ['Eignung', 'wenn die Fahrleistung gut schätzbar ist', 'eher für erfahrene oder gewerbliche Nutzer'],
          ['Verbreitung im Privatleasing', 'Standardmodell', 'seltener, das Wertrisiko liegt beim Leasingnehmer'],
        ],
        fussnote: 'Kilometerleasing ist für Privatkunden meist transparenter, weil das Risiko an einen vereinbarten Cent-Satz pro Kilometer gekoppelt ist und damit vorab kalkulierbar bleibt. Beim Restwertleasing trägt der Leasingnehmer das Risiko, dass das Fahrzeug bei Rückgabe weniger wert ist als bei Vertragsschluss kalkuliert — fällt der Gebrauchtwagenmarkt, kann eine Nachzahlung fällig werden, die zu Vertragsbeginn nicht absehbar war. Im Privatkundengeschäft ist deshalb das Kilometerleasing das verbreitete Standardmodell. Welches Modell im Einzelfall passt, hängt von der eigenen Risikobereitschaft und der Planbarkeit der Fahrleistung ab — das ist eine Einordnung, keine Empfehlung.',
      },
      {
        typ: 'text',
        titel: 'Versteckte Kosten: Minderkilometer, Schäden, Überführung',
        html: `<p>Die Monatsrate ist nicht der einzige Kostenfaktor. Mehrere Posten tauchen erst im Kleingedruckten oder am Ende der Laufzeit auf. Der wichtigste ist das <strong>Kilometerrisiko</strong>: Fast jeder Vertrag vereinbart eine jährliche Fahrleistung. Für jeden <strong>Mehrkilometer</strong> zahlen Sie einen Aufpreis — typisch 5 bis 15 Cent pro km. 5.000 Mehrkilometer pro Jahr über drei Jahre bei 10 ct/km ergeben bereits 1.500 € Nachzahlung. <strong>Minderkilometer</strong> werden oft erstattet, aber meist zu einem niedrigeren Satz.</p><p>Hinzu kommen <strong>Überführungs- und Zulassungskosten</strong> zu Vertragsbeginn, die selten in der Rate stecken, sowie mögliche <strong>Bereitstellungsgebühren</strong>. Bei der Rückgabe prüft der Leasinggeber den Zustand: Normale Gebrauchsspuren sind akzeptiert, darüber hinausgehende <strong>Schäden</strong> werden nach Schadenkatalog oder Gutachten berechnet. Auch Wartung, Inspektion und Reifen können je nach Vertrag Ihre Sache sein. Für einen realistischen Kostenvergleich sollten diese Posten von Anfang an mitgedacht werden — sonst wirkt ein Angebot günstiger, als es am Ende ist.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Leasing vs. Kauf (Finanzierung / Barkauf)',
        spalteA: 'Leasing',
        spalteB: 'Kauf (Finanzierung / Barkauf)',
        zeilen: [
          { kriterium: 'Eigentum am Ende', a: 'nein — Rückgabe an den Leasinggeber', b: 'ja — das Fahrzeug gehört Ihnen' },
          { kriterium: 'Monatliche Belastung', a: 'meist niedriger', b: 'höher (Finanzierung) bzw. einmalig hoch (Barkauf)' },
          { kriterium: 'Wertverlust-Risiko', a: 'trägt der Leasinggeber (beim Kilometerleasing)', b: 'trägt der Eigentümer' },
          { kriterium: 'Flexibilität', a: 'alle 2–4 Jahre neues Fahrzeug', b: 'frei verkauf- und nutzbar, kein Laufzeitende' },
          { kriterium: 'Kapitalbindung', a: 'gering — nur die Anzahlung', b: 'hoch (Barkauf) bzw. Zinskosten (Finanzierung)' },
          { kriterium: 'Planungssicherheit', a: 'feste Rate, kalkulierbarer Wertverlust', b: 'Restwert bei Verkauf marktabhängig und ungewiss' },
          { kriterium: 'Kilometer-Bindung', a: 'an die vereinbarte Fahrleistung gebunden', b: 'keine Kilometergrenze' },
          { kriterium: 'Steuer (Gewerbe)', a: 'Raten als Betriebsausgabe absetzbar', b: 'Abschreibung über die Nutzungsdauer' },
        ],
      },
      {
        typ: 'statistik',
        titel: 'Was am Ende der Laufzeit passiert (Rückgabe-Szenarien)',
        werte: [
          { label: 'Fahrzeug zurückgeben', wert: 'Standardfall', hinweis: 'Zustandsprüfung bei Rückgabe — normale Gebrauchsspuren sind vertraglich akzeptiert' },
          { label: 'Minderkilometer gefahren', wert: 'oft Teilerstattung', hinweis: 'meist zu einem niedrigeren Satz als der Mehrkilometer-Aufpreis' },
          { label: 'Mehrkilometer gefahren', wert: 'Nachzahlung', hinweis: 'pro Kilometer laut Vertrag, typisch 5 bis 15 Cent' },
          { label: 'Schäden über Gebrauchsspuren', wert: 'Kosten möglich', hinweis: 'Minderwert nach Gutachten oder Schadenkatalog des Leasinggebers' },
          { label: 'Übernahme zum Restwert', wert: 'teils möglich', hinweis: 'nur wenn vertraglich vorgesehen — ein Kaufrecht besteht beim Leasing nicht automatisch und muss vorab vereinbart sein' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Leasingangebot prüfen — worauf achten',
        punkte: [
          'Effektive Gesamtkosten rechnen: Anzahlung + alle Raten + mögliche Schlussrate — nicht nur die Monatsrate vergleichen.',
          'Leasingfaktor nur zwischen Angeboten mit gleicher Laufzeit, Kilometerleistung und Anzahlung vergleichen.',
          'Inklusivkilometer realistisch wählen — eher etwas großzügiger, um eine Mehrkilometer-Nachzahlung zu vermeiden.',
          'Mehr- und Minderkilometer-Sätze im Vertrag prüfen (Cent pro km, beide Sätze sind oft unterschiedlich hoch).',
          'Überführungs-, Zulassungs- und Bereitstellungskosten erfragen — sie stehen meist nicht in der Monatsrate.',
          'Pflichten zu Wartung, Inspektion und Reifen klären (Full-Service-Leasing vs. reines Finanzleasing).',
          'Rückgabebedingungen und Schadenkatalog lesen: Was gilt als normale Gebrauchsspur, was wird berechnet?',
          'Versicherung (eine GAP-Deckung wird oft empfohlen) sowie Kündigungs- und Sonderkündigungsregeln prüfen.',
          'Bei Restwertleasing klären, wer das Wertrisiko trägt und wie der kalkulierte Restwert zustande kommt.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Leasingfaktor unter etwa 1,0 gilt als attraktiv',
        text: 'Der Leasingfaktor macht Angebote unterschiedlicher Preisklassen vergleichbar, indem er die Monatsrate ins Verhältnis zum Listenpreis setzt. Als grobe Orientierung gilt ein Faktor unter etwa 1,0 als attraktiv, unter 0,8 als günstig. Aussagekräftig ist der Wert aber nur, wenn Laufzeit, Inklusivkilometer und Anzahlung der verglichenen Angebote gleich sind — sonst vergleichen Sie Äpfel mit Birnen. Ein niedriger Faktor allein macht ein Angebot nicht automatisch passend: Entscheidend sind die effektiven Gesamtkosten über die gesamte Laufzeit. Beachten Sie auch, was im Faktor steckt: Ein etwas höherer Faktor bei einem Full-Service-Leasing mit Wartung, Verschleißreparaturen und Reifen kann unterm Strich günstiger sein als ein niedriger Faktor beim reinen Finanzleasing, bei dem diese Posten extra anfallen. Dies ist eine allgemeine Orientierung und keine Finanzberatung.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Orientierung — keine Finanzberatung',
        text: 'Dieser Rechner und die Erläuterungen liefern eine sachliche Orientierung über die Kostenstruktur von Leasingverträgen, ersetzen aber keine individuelle Finanz- oder Steuerberatung. Ob Leasing, Finanzierung oder Barkauf in Ihrer Situation sinnvoll ist, hängt von Faktoren ab, die ein allgemeiner Rechner nicht kennt: Ihrer Liquidität, Fahrleistung, steuerlichen Situation und persönlichen Präferenz für Eigentum oder Flexibilität. Die hier genannten Beispielwerte und Faktor-Bereiche sind Orientierungsgrößen und keine Zusicherung konkreter Konditionen — Ihr tatsächliches Angebot hängt von Modell, Bonität, Laufzeit und aktuellen Aktionen ab. Lesen Sie den konkreten Leasingvertrag vor der Unterschrift genau — besonders die Klauseln zu Kilometern, Rückgabezustand, Nebenkosten und Kündigung. Bei steuerlichen Fragen (Betriebsausgaben, Vorsteuer, 1-%-Regelung) hilft eine Steuerberaterin oder ein Steuerberater weiter.',
      },
    ],
    quellen: [
      {
        titel: 'Leasing — Kosten & Leasingfaktor',
        hinweis: 'Gesamtkosten = Anzahlung + Raten (+ Schlussrate); Leasingfaktor = Monatsrate / Listenpreis × 100. Orientierung, keine Finanzberatung.',
      },
    ],
  },
  {
    slug: 'fuehrerschein-rechner',
    letzteAktualisierung: '2026-10-20',
    titel: 'Führerscheinkosten-Rechner',
    beschreibung: 'Führerscheinkosten berechnen: Gesamtkosten für Klasse B mit Fahrstunden, Prüfungsgebühren und Sehtest.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Führerscheinkosten-Rechner — Alle Kosten',
    metaDescription: 'Führerscheinkosten Klasse B berechnen: Fahrstunden, Prüfungen und Nebenkosten nach Region — kostenlose Gesamtkosten-Schätzung mit KI-Erklärung.',
    keywords: ['führerscheinkosten', 'führerschein kosten', 'was kostet ein führerschein', 'führerschein klasse b', 'fahrschule kosten', 'fahrstunden preis', 'führerschein rechner', 'führerscheinprüfung kosten'],
    icon: '🚗',
    // W187: vorher Prüfungsgebühren 23 € + 117 € = ca. 3.087 € (alte GebOSt-Sätze 22,49 / 116,93 €)
    beispiel: 'Beispiel (Vorort, 25 Übungsstunden, Erstversuche bestanden): 425 € + 12 × 82,50 € + 25 × 55 € + 157 € + 25 € + 130 € = ca. 3.102 €',
    faq: [
      {
        frage: 'Was kostet der Führerschein Klasse B 2026 im Durchschnitt?',
        antwort: 'In Deutschland liegt der Durchschnitt aktuell bei 2.500 bis 4.500 Euro, in Großstädten auch darüber. Die Gesamtkosten hängen stark von der Region (Fahrstundenpreis 45–65 €), der Anzahl der Übungsstunden (Durchschnitt 25) und davon ab, ob Sie die Prüfungen beim ersten Versuch bestehen.',
      },
      {
        frage: 'Wie viele Fahrstunden braucht man für den Führerschein?',
        antwort: 'Pflicht sind die 12 Sonderfahrten (5 Überland, 4 Autobahn, 3 Nacht). Dazu kommen durchschnittlich 20 bis 35 Übungsfahrstunden — abhängig vom Talent und der Fahrpraxis. Wer regelmäßig fährt, braucht weniger Stunden als Fahrschüler mit großen Pausen zwischen den Terminen.',
      },
      {
        frage: 'Was kostet eine Prüfung beim Führerschein?',
        antwort: 'Die Theorieprüfung kostet 24,99 € (TÜV/DEKRA-Gebühr), die Praxisprüfung der Klasse B 129,83 € — jeweils inklusive Umsatzsteuer nach der Gebührenordnung (GebOSt). Jede Wiederholung kostet nochmals den vollen Betrag. Dazu kommen meist einige zusätzliche Übungsstunden zur Vorbereitung auf den zweiten Versuch.',
      },
      {
        frage: 'Kann man am Führerschein sparen?',
        antwort: 'Ja. Die größten Hebel: Theorie gründlich vorbereiten (Apps, Online-Tests), regelmäßig fahren statt große Pausen, Fahrschulen vergleichen und auf Paketpreise achten. Intensivkurse in ländlichen Regionen können bis zu 30 % günstiger sein als in Großstädten.',
      },
      {
        frage: 'Kann ich den Führerschein von der Steuer absetzen?',
        antwort: 'Den PKW-Führerschein (Klasse B) in der Regel nicht — er zählt zur privaten Lebensführung. Ausnahme: Wenn der Führerschein berufliche Voraussetzung ist (z. B. Polizei, Außendienst), können Kosten als Werbungskosten geltend gemacht werden. LKW- und Bus-Führerscheine sind häufig absetzbar.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Woraus sich Führerscheinkosten zusammensetzen',
        html: `<p>Der Führerschein der Klasse B (Pkw) ist für viele die erste große Anschaffung — und teurer, als die meisten erwarten. Die Gesamtkosten setzen sich aus mehreren Blöcken zusammen: der <strong>Grundgebühr</strong> der Fahrschule für Anmeldung und Theorieunterricht, den <strong>Fahrstunden</strong> (Übungs- und Pflichtfahrten), den <strong>Prüfungsgebühren</strong> für Theorie und Praxis sowie diversen <strong>Nebenkosten</strong> wie Sehtest, Erste-Hilfe-Kurs, Lehrmaterial und Behördenantrag.</p><p>Wie hoch die Rechnung am Ende ausfällt, hängt vor allem von zwei Faktoren ab: der <strong>Region</strong> und der <strong>Zahl der benötigten Fahrstunden</strong>. In Großstädten kostet eine Fahrstunde deutlich mehr als auf dem Land, und wer mehr Übung braucht, zahlt entsprechend mehr. Bundesweit liegen die Gesamtkosten 2026 meist zwischen 2.500 und 4.500 Euro, im Schnitt bei rund 3.400 Euro — in teuren Regionen auch darüber. Dieser Rechner schätzt die Kosten anhand Ihrer Region, der Übungsstundenzahl und der Prüfungsversuche; alle Werte lassen sich anpassen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Der Ablauf der Ausbildung — wann welche Kosten anfallen',
        html: `<p>Der Weg zum Führerschein folgt einem festen Ablauf, der erklärt, wann welche Kosten entstehen. Am Anfang stehen die <strong>Anmeldung</strong> bei der Fahrschule und der Antrag bei der Führerscheinstelle, für den Sehtest, Erste-Hilfe-Kurs und Passbilder nötig sind. Parallel beginnt der <strong>Theorieunterricht</strong> mit 14 Pflicht-Doppelstunden zu je 90 Minuten — 12 zum Grundstoff und 2 zum Zusatzstoff der Klasse B.</p><p>Nach bestandener <strong>Theorieprüfung</strong> folgt der praktische Teil: zunächst die regulären <strong>Übungsfahrten</strong>, deren Zahl individuell ist, dann die <strong>12 Pflicht-Sonderfahrten</strong> über Land, auf der Autobahn und bei Nacht. Erst wenn der Fahrlehrer die Prüfungsreife bestätigt, geht es zur <strong>praktischen Prüfung</strong>. Jeder dieser Schritte ist mit Kosten verbunden, die sich über mehrere Wochen oder Monate verteilen — der Führerschein ist also keine einmalige Zahlung, sondern eine Folge von Posten. Wer den Ablauf kennt, kann die Ausgaben über die Zeit planen und finanzielle Engpässe vermeiden.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Alle Kostenposten der Klasse B',
        punkte: [
          'Grundgebühr der Fahrschule (Anmeldung, Verwaltung, Theorieunterricht).',
          'Lehrmaterial: Theoriebögen, Lehrbuch oder Lern-App.',
          'Sehtest beim Optiker oder Arzt.',
          'Erste-Hilfe-Kurs (einmalig, gilt unbefristet).',
          'Passbilder und Antragsgebühr bei der Führerscheinstelle.',
          'Übungsfahrstunden — die Zahl ist individuell, im Schnitt 25 bis 35.',
          '12 Pflicht-Sonderfahrten: 5 Überland, 4 Autobahn, 3 Nacht (je rund 1,5× Stundenpreis).',
          // W187: vorher 22,49 € / 116,93 €
          'Gebühr für die theoretische Prüfung (24,99 €).',
          'Gebühr für die praktische Prüfung (129,83 €).',
          'Puffer für eventuelle Wiederholungsprüfungen und Zusatzstunden.',
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Kostenposten mit Richtpreisen 2026',
        kopf: ['Position', 'ca. Kosten 2026', 'Anmerkung'],
        zeilen: [
          ['Grundgebühr Fahrschule', '350–500 €', 'Verwaltung, Theorieunterricht'],
          ['Übungsfahrstunde (45 Min)', '45–100 €', 'regional sehr unterschiedlich'],
          ['Pflicht-Sonderfahrten (12)', '~1,5× Stundenpreis', '5 Überland, 4 Autobahn, 3 Nacht'],
          ['Sehtest', '6–15 €', 'beim Optiker oder Arzt'],
          ['Erste-Hilfe-Kurs', '20–85 €', 'einmalig, gilt unbefristet'],
          ['Lehrmaterial / Lern-App', '60–80 €', 'Theoriebögen und App'],
          ['Antrag, Passbild, Nachweise', '100–200 €', 'Behörde plus Unterlagen'],
          // W187: vorher 22,49 € / 116,93 €
          ['Theorieprüfung (TÜV/DEKRA)', '24,99 €', 'amtlich, bundeseinheitlich'],
          ['Praxisprüfung (TÜV/DEKRA)', '129,83 €', 'amtlich, bundeseinheitlich'],
        ],
        fussnote: 'Richtwerte für die Klasse B, Stand 2026 (Quellen: ADAC, Statistisches Bundesamt). Die Beträge schwanken regional erheblich — der größte Hebel ist der Fahrstundenpreis. Die Prüfungsgebühren von TÜV und DEKRA sind dagegen bundesweit einheitlich nach der Gebührenordnung festgelegt (Theorie 24,99 €, Praxis 129,83 € inklusive 19 % Umsatzsteuer; netto 21,00 € bzw. 109,10 €). Der Rechner oben setzt für die Nebenkosten konkrete Standardwerte an (Sehtest 7 €, Erste-Hilfe-Kurs 40 €, Passbilder 15 €, Antragsgebühr 45 €, Lehrmaterial 50 €); je nach Anbieter kann das abweichen.',
      },
      {
        typ: 'text',
        titel: 'Warum die Fahrstunden der größte Block sind',
        html: `<p>Mit Abstand der größte Kostenblock sind die <strong>Fahrstunden</strong> — je nach Fall 65 bis 75 Prozent der Gesamtkosten. Das liegt an zwei Dingen: am Stundenpreis und an der Stundenzahl. Eine Übungsfahrstunde (45 Minuten) kostet regional zwischen 45 und 100 Euro. Hinzu kommen die <strong>12 Pflicht-Sonderfahrten</strong> — fünf Überland-, vier Autobahn- und drei Nachtfahrten — die meist das 1,5-Fache einer normalen Stunde kosten, weil sie länger dauern.</p><p>Die Zahl der nötigen Übungsstunden ist <strong>individuell</strong> und gesetzlich nicht festgelegt: Manche sind nach 20 Stunden prüfungsreif, andere brauchen 40 oder mehr. Im Schnitt liegen Fahrschüler bei 25 bis 35 Übungsstunden zusätzlich zu den Pflichtfahrten. Genau hier entscheidet sich der Endpreis — jede zusätzliche Stunde schlägt direkt durch. Wer gut vorbereitet in die Stunden geht, regelmäßig fährt und zwischen den Terminen übt (etwa über das Begleitete Fahren ab 17), kommt oft mit weniger Stunden aus und spart spürbar.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispielkalkulation Klasse B (Vorort, 25 Übungsstunden)',
        schritte: [
          { label: 'Grundgebühr Fahrschule', formel: '', ergebnis: '425 €' },
          { label: 'Pflichtfahrstunden', formel: '12 × (55 € × 1,5)', ergebnis: '990 €' },
          { label: 'Übungsfahrstunden', formel: '25 × 55 €', ergebnis: '1.375 €' },
          { label: 'Nebenkosten (Sehtest, EH-Kurs, Antrag …)', formel: '', ergebnis: '157 €' },
          // W187: vorher 22,49 + 116,93 ≈ 139 €, Gesamt ≈ 3.086 €
          { label: 'Prüfungsgebühren (Theorie + Praxis)', formel: '24,99 + 129,83', ergebnis: '≈ 155 €' },
          { label: 'Gesamtkosten', formel: '', ergebnis: '≈ 3.102 €' },
        ],
        fazit: 'Das Beispiel rechnet einen Standardfall in einer Vorort-Fahrschule durch: 55 Euro je Fahrstunde, 425 Euro Grundgebühr und 25 Übungsstunden zusätzlich zu den 12 Pflicht-Sonderfahrten. Die Pflichtfahrten kosten das 1,5-Fache einer normalen Stunde, weil Überland-, Autobahn- und Nachtfahrten länger dauern. Unterm Strich ergeben sich rund 3.102 Euro. Allein die Fahrstunden (Pflicht plus Übung) machen mit etwa 2.365 Euro über drei Viertel der Gesamtkosten aus. In einer günstigen ländlichen Fahrschule mit weniger Stunden liegt der Gesamtpreis eher bei rund 2.350 Euro, in einer teuren Großstadt-Fahrschule mit vielen Stunden schnell bei 4.250 Euro und mehr. Die Prüfungsgebühren von zusammen rund 155 Euro sind dagegen bundesweit einheitlich.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Teurer Fall: Großstadt mit Wiederholung der Praxisprüfung',
        schritte: [
          { label: 'Grundgebühr (Stadt)', formel: '', ergebnis: '500 €' },
          { label: 'Pflichtfahrstunden', formel: '12 × (65 € × 1,5)', ergebnis: '1.170 €' },
          { label: 'Übungsfahrstunden', formel: '35 × 65 €', ergebnis: '2.275 €' },
          { label: 'Nebenkosten', formel: '', ergebnis: '157 €' },
          // W187: vorher Theorie ≈ 22 €, Praxis 116,93 × 2 ≈ 234 €, Gesamt ≈ 4.358 €
          { label: 'Theorieprüfung', formel: 'im 1. Versuch bestanden', ergebnis: '≈ 25 €' },
          { label: 'Praxisprüfung (mit 1 Wiederholung)', formel: '129,83 × 2', ergebnis: '≈ 260 €' },
          { label: 'Gesamtkosten', formel: '', ergebnis: '≈ 4.387 €' },
        ],
        fazit: 'Der teure Fall zeigt, wie schnell die Kosten steigen: eine Großstadt-Fahrschule mit 65 Euro je Stunde, 35 Übungsstunden und einer durchgefallenen Praxisprüfung. Schon die doppelte Praxisgebühr (rund 260 statt 130 Euro) und die hohe Stundenzahl treiben die Summe auf etwa 4.387 Euro. In der Praxis kommen nach einer nicht bestandenen Prüfung meist noch zusätzliche Übungsstunden zur Vorbereitung hinzu, die der Rechner nicht automatisch ansetzt — real liegt der Betrag dann oft noch höher. Das unterstreicht, warum sich gründliche Vorbereitung lohnt: Jede vermiedene Wiederholung und jede eingesparte Fahrstunde wirkt sich direkt auf den Endpreis aus. Über den Region- und Stundenregler lässt sich das eigene Szenario im Rechner durchspielen.',
      },
      {
        typ: 'tabelle',
        titel: 'Andere Führerscheinklassen zur Einordnung',
        kopf: ['Klasse', 'Fahrzeug', 'ca. Kosten 2026 (Orientierung)'],
        zeilen: [
          ['AM', 'Mofa/Roller bis 45 km/h', '700–1.300 €'],
          ['A1', 'Leichtkraftrad 125 cm³', '1.200–2.000 €'],
          ['A2', 'Motorrad bis 35 kW', '1.500–2.600 €'],
          ['A', 'Motorrad unbegrenzt', '1.800–3.500 €'],
          ['B', 'Pkw bis 3,5 t', '2.500–4.500 €'],
          ['BE', 'Pkw mit schwerem Anhänger', '+ 700–1.500 € (Aufbau auf B)'],
        ],
        fussnote: 'Grobe Orientierungswerte (Stand 2026, Quelle ADAC); die tatsächlichen Kosten hängen stark von Vorerfahrung, Region und Stundenzahl ab. Bei den Motorrad-Klassen sind Aufstiege (etwa A2 auf A nach zwei Jahren) oft günstiger als der direkte Erwerb. Die Klasse BE setzt eine bestehende Klasse B voraus und kostet nur den Aufbau. Dieser Rechner kalkuliert ausschließlich die Klasse B; die übrigen Klassen sind hier nur zur Einordnung aufgeführt.',
      },
      {
        typ: 'text',
        titel: 'Was die Kosten in die Höhe treibt',
        html: `<p>Über den Grundpreis hinaus gibt es typische <strong>Kostentreiber</strong>. Der größte sind <strong>zusätzliche Fahrstunden</strong>: Wer länger braucht, bis die Prüfungsreife erreicht ist, zahlt für jede weitere Stunde den vollen Satz. Ebenso teuer sind <strong>nicht bestandene Prüfungen</strong> — jede Wiederholung kostet die Prüfungsgebühr erneut, dazu meist mehrere zusätzliche Fahrstunden zur Vorbereitung.</p><p>Auch lange <strong>Pausen</strong> in der Ausbildung treiben den Preis: Wer monatelang nicht fährt, verlernt Routine und braucht danach mehr Stunden. Ein hoher <strong>Fahrstundenpreis</strong> in teuren Ballungsräumen wirkt sich über die gesamte Ausbildung aus. Und schließlich summieren sich <strong>verschobene oder nicht rechtzeitig abgesagte Termine</strong>, für die viele Fahrschulen eine Ausfallgebühr verlangen. Wer diese Treiber kennt, kann gegensteuern: kompakt und regelmäßig fahren, sich gründlich auf die Prüfungen vorbereiten und Termine zuverlässig wahrnehmen. So bleibt der Führerschein im kalkulierten Rahmen.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Kennzahlen rund um den Führerschein',
        werte: [
          { label: 'Ø Gesamtkosten Klasse B 2026', wert: '≈ 3.400 €', hinweis: 'bundesweiter Richtwert, regional stark variabel' },
          { label: 'Typische Spanne', wert: '2.500–4.500 €', hinweis: 'in teuren Großstädten bis 6.000 €' },
          { label: 'Anteil der Fahrstunden', wert: '≈ 65–75 %', hinweis: 'größter Kostenblock' },
          { label: 'Pflicht-Sonderfahrten', wert: '12', hinweis: '5 Überland, 4 Autobahn, 3 Nacht' },
          { label: 'Neue Klasse-B-Führerscheine/Jahr', wert: 'rund 850.000', hinweis: 'Größenordnung in Deutschland' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Spartipps für den Führerschein',
        punkte: [
          'Mehrere Fahrschulen vergleichen — vor allem den Fahrstundenpreis und die Grundgebühr.',
          'Auf versteckte Kosten achten: Preise für Sonderfahrten und Ausfallgebühren erfragen.',
          'Die Theorie gründlich lernen, um die Prüfung im ersten Versuch zu bestehen.',
          'Regelmäßig und kompakt fahren, statt lange Pausen einzulegen.',
          'Vor jeder Fahrstunde gut vorbereitet und ausgeruht erscheinen.',
          'Begleitetes Fahren ab 17 nutzen, um Routine günstig aufzubauen.',
          'In günstigeren ländlichen Regionen oder per Intensivkurs Kosten senken.',
          'Termine zuverlässig wahrnehmen, um Ausfallgebühren zu vermeiden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Kostenreform frühestens 2027',
        text: 'Der Bund hat eine Reform zur Senkung der Führerscheinkosten angekündigt — etwa durch mehr Digitalisierung in der Theorie und flexiblere Ausbildungsregeln. Diese Maßnahmen greifen nach derzeitigem Stand (Frühjahr 2026) frühestens Anfang 2027. Für 2026 bleiben die Preise auf hohem Niveau; die hier genannten Spannen gelten unverändert. Lassen Sie sich von Ankündigungen nicht zum Aufschieben verleiten, wenn Sie den Führerschein jetzt brauchen — ob und wie stark die Reform die Kosten tatsächlich senkt, ist noch offen. Die Werte auf dieser Seite geben den Stand 2026 wieder und werden bei Inkrafttreten einer Reform aktualisiert. Wer mit dem Beginn der Ausbildung wartet, riskiert zudem, dass die Preise durch die allgemeine Kostenentwicklung weiter steigen.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Eigene regionale Preise einsetzen und puffern',
        text: 'Führerscheinkosten sind regional sehr unterschiedlich — der wichtigste Schritt ist deshalb, die tatsächlichen Preise Ihrer Fahrschule einzusetzen: den Fahrstundenpreis, die Grundgebühr und die Kosten der Sonderfahrten. Fragen Sie vor der Anmeldung konkret nach und holen Sie zwei bis drei Angebote ein. Planen Sie außerdem einen Puffer von 500 bis 1.000 Euro ein: Kaum jemand kommt exakt mit der geplanten Stundenzahl aus, und eine Wiederholungsprüfung ist keine Seltenheit. Wer mit Reserve kalkuliert, erlebt am Ende keine böse Überraschung. Ein Wechsel der Fahrschule während der Ausbildung ist zwar möglich, lohnt sich aber selten, weil oft eine neue Grundgebühr anfällt. Der Rechner zeigt für Ihre Region und Stundenzahl eine realistische Gesamtsumme als Planungsgrundlage.',
      },
    ],
    quellen: [
      { titel: 'ADAC — Führerschein-Kosten Klasse B', url: 'https://www.adac.de', hinweis: 'Kostenübersicht und regionale Spannen (Stand 2026).' },
      { titel: 'Statistisches Bundesamt (Destatis) — Fahrschulen und Preise', url: 'https://www.destatis.de', hinweis: 'Preisentwicklung und Erteilungszahlen.' },
      { titel: 'Methodik & amtliche Prüfungsgebühren', hinweis: 'Gesamtkosten = Grundgebühr + Fahrstunden (Übung + 12 Sonderfahrten à 1,5× Stundenpreis) + Nebenkosten + Prüfungsgebühren. Theorie 24,99 € und Praxis 129,83 € sind bundeseinheitlich nach der Gebührenordnung (GebOSt), Stand 2026.' },
      // W187: Primärquelle der Prüfungsgebühren ergänzt; vorher 22,49 € / 116,93 €
      { titel: 'GebOSt Anlage, Nr. 401 und 402 — Prüfungsgebühren Fahrerlaubnis', url: 'https://www.gesetze-im-internet.de/stgebo_2011/anlage.html', hinweis: 'Theorie 11,10 € + 9,90 € Prüfung am PC = 21,00 €, Praxis Klasse B 109,10 €; TÜV/DEKRA berechnen zusätzlich 19 % USt → 24,99 € / 129,83 €.' },
    ],
  },
  {
    slug: 'reichweiten-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Reichweiten-Rechner (E-Auto)',
    beschreibung: 'Realistische E-Auto-Reichweite berechnen — abhängig von Temperatur, Fahrprofil und Verbrauch.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'E-Auto Reichweiten-Rechner — Realistisch berechnen',
    metaDescription: 'E-Auto-Reichweite realistisch berechnen: Winter, Autobahn und Heizung mindern die WLTP-Reichweite. Mit Verbrauch & Ladekosten.',
    keywords: ['e-auto reichweite rechner', 'wltp reichweite real', 'elektroauto verbrauch', 'e-auto winter reichweite', 'kwh pro 100 km', 'ladekosten rechner', 'e-auto autobahn reichweite', 'reichweite tesla', 'e-auto stromverbrauch'],
    icon: '🔋',
    beispiel: `Beispiel: 60 kWh Akku, 400 km WLTP → 15 kWh/100 km WLTP. Autobahn × 0,70, Winter 0–10 °C × 0,85, Heizung an × 0,90 → Realverbrauch 28 kWh/100 km, Realreichweite ${RW_KM} km.`,
    // W19-Goldstandard: reichweiten-rechner auf volle Tiefe (15 Bausteine, ~1.560 W), Leitformat
    // „vergleich" 3× dominant. Fokus REICHWEITE/Energie — disjunkt zu autokosten/spritkosten/
    // kfz-steuer. Rechner ist E-Auto-spezialisiert (WLTP-Korrektur nach Fahrprofil/Temperatur/
    // Klima); Verbrenner-Seite nur als allgemeines Rechenprinzip/Vergleich (universelle Arithmetik
    // Tank ÷ Verbrauch × 100), NICHT als Rechner-Output. E-Auto-Beispiel lib-konsistent: 60 kWh,
    // WLTP 15 kWh/100km, Faktoren 0,70×0,85×0,90 → Realverbrauch 28 → 214 km (= beispiel-Feld, aus RW).
    // KEINE festen Modell-/Akkudaten — nur Segment-Spannen. erklaerung bleibt Fallback.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Reichweite berechnen — Verbrenner vs. E-Auto',
        html: `<p>Die Grundformel für die Reichweite ist bei beiden Antrieben gleich — nur die Einheiten unterscheiden sich. Sie teilen den <strong>Energievorrat</strong> durch den <strong>Verbrauch</strong> und multiplizieren mit 100.</p><p>Beim <strong>Verbrenner</strong> ist der Energievorrat das <strong>Tankvolumen</strong> in Litern, der Verbrauch wird in Litern pro 100 km angegeben: Reichweite = Tank ÷ Verbrauch × 100. Beim <strong>E-Auto</strong> tritt der <strong>Akku</strong> in Kilowattstunden (kWh) an die Stelle des Tanks, der Verbrauch wird in kWh/100 km gemessen — die Rechnung bleibt dieselbe.</p><p>Beide kommen im Alltag nicht so weit, wie die Herstellerangabe verspricht. <strong>Verbrenner</strong> der Zulassung ${ALLTAG_MEHRVERBRAUCH.zulassung} verbrauchten nach Messungen der EU-Kommission im Schnitt ${MV_BENZIN} % (Benziner) und ${MV_DIESEL} % (Diesel) mehr als angegeben, ihre Reichweite liegt also ${MV_MINUS} darunter. Beim <strong>E-Auto</strong> schwankt der Abstand stärker: Bei Kälte und auf der Autobahn liegt die reale Reichweite oft weit unter dem WLTP-Wert. Dieser Rechner ist deshalb auf die realistische E-Auto-Reichweite spezialisiert: Er korrigiert den WLTP-Wert nach Fahrprofil, Temperatur und Heizung.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Rechenweg: Verbrenner vs. E-Auto',
        spalteA: 'Verbrenner',
        spalteB: 'E-Auto',
        zeilen: [
          { kriterium: 'Energiespeicher', a: 'Tank in Litern', b: 'Akku in kWh' },
          { kriterium: 'Verbrauch', a: 'Liter / 100 km', b: 'kWh / 100 km' },
          { kriterium: 'Reichweite', a: 'Tank ÷ Verbrauch × 100', b: 'Akku ÷ Verbrauch × 100' },
          { kriterium: 'Real vs. Angabe', a: `im Schnitt ${MV_MINUS} weniger`, b: 'je nach Kälte und Tempo, oft deutlich unter WLTP' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Benziner: 50-Liter-Tank, 6,5 L/100 km',
        schritte: [
          { label: 'Tankvolumen', formel: '50 L', ergebnis: '50 L' },
          { label: 'Verbrauch', formel: '6,5 L/100 km', ergebnis: '6,5 L' },
          { label: 'Reichweite', formel: '50 ÷ 6,5 × 100', ergebnis: '≈ 769 km' },
        ],
        fazit: `Ein voller 50-Liter-Tank reicht bei 6,5 L/100 km für rund 769 km. Das stimmt, wenn 6,5 L Ihr tatsächlicher Verbrauch sind. Stehen sie nur im Datenblatt, werden daraus im Alltag im Schnitt rund ${eur(MV_65, 1)} L, und der Tank reicht für etwa ${Math.round(50 / MV_65 * 100)} km. Kälte kostet einen Verbrenner weniger Reichweite als ein E-Auto, weil die Abwärme des Motors zum Heizen genügt.`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'E-Auto: 60-kWh-Akku, 18 kWh/100 km',
        schritte: [
          { label: 'Nutzbarer Akku', formel: '60 kWh', ergebnis: '60 kWh' },
          { label: 'Verbrauch', formel: '18 kWh/100 km', ergebnis: '18 kWh' },
          { label: 'Rechnerische Reichweite', formel: '60 ÷ 18 × 100', ergebnis: '≈ 333 km' },
        ],
        fazit: 'Mit 18 kWh/100 km kommt ein 60-kWh-Akku rechnerisch rund 333 km weit. Das ist aber ein Idealwert: Auf der Autobahn oder im Winter steigt der Verbrauch deutlich — wie stark, zeigt die realistische Rechnung weiter unten.',
      },
      {
        typ: 'text',
        titel: 'Akku-Größe vs. Effizienz — was wirklich zählt',
        html: `<p>Beim Reichweiten-Vergleich schaut man zuerst auf die <strong>Akku-Größe</strong> in kWh — doch ein großer Akku ist nicht automatisch die beste Lösung. Genauso wichtig ist die <strong>Effizienz</strong>, also der Verbrauch in kWh/100 km.</p><p>Ein sparsames Auto mit 60 kWh und 15 kWh/100 km kommt rechnerisch 400 km weit — genauso wie ein durstigeres mit 80 kWh und 20 kWh/100 km, das aber mehr <strong>Gewicht, Ladezeit und Kosten</strong> mitbringt. Effizienz schlägt also reine Akkugröße: Sie spart bei jeder Fahrt Strom und verkürzt die Ladestopps.</p><p>Effizienz hängt von <strong>Aerodynamik, Gewicht, Antriebstechnik und Reifen</strong> ab. Kompakte, windschlüpfige Fahrzeuge mit Wärmepumpe sind im Winter klar im Vorteil. Ein sehr großer Akku lohnt vor allem für regelmäßige Langstrecke; für den Alltag ist ein effizientes Auto mit mittlerem Akku oft die rundere — und günstigere — Wahl. Der Verbrauch entscheidet, nicht nur die Kilowattstunden auf dem Datenblatt.</p>`,
      },
      {
        typ: 'text',
        titel: 'WLTP vs. Realreichweite — warum die Differenz',
        html: `<p>Die Herstellerangabe zur Reichweite beruht auf dem <strong>WLTP</strong>-Zyklus (Worldwide Harmonised Light Vehicles Test Procedure) — einem genormten Labortest mit moderaten Temperaturen, definierten Geschwindigkeiten und ohne Klimaanlage. Das macht Fahrzeuge vergleichbar, bildet den Alltag aber nur eingeschränkt ab.</p><p>Im echten Verkehr kommen Faktoren hinzu, die der Test nicht erfasst: hohe <strong>Autobahn-Geschwindigkeiten</strong>, <strong>Kälte</strong>, eine laufende <strong>Heizung</strong>, Steigungen, Zuladung. Jeder dieser Faktoren erhöht den Verbrauch und senkt damit die Reichweite. Die WLTP-Angabe ist deshalb ein <strong>Bestwert</strong>, kein Alltagswert.</p><p>Als grobe Orientierung gilt: Im <strong>Sommer</strong> erreichen E-Autos rund 80–100 % der WLTP-Reichweite, im <strong>Winter</strong> eher 60–80 %, und auf der <strong>Autobahn bei Kälte</strong> kann es auf gut die Hälfte fallen. Verbrenner schwanken weniger, weil ihre Abwärme das Heizen übernimmt; im Schnitt verbrauchen aber auch sie ${MV_DIESEL} bis ${MV_BENZIN} % mehr als angegeben. Genau diese Abschläge bildet der Rechner ab.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'WLTP vs. real: günstige vs. ungünstige Bedingungen',
        spalteA: 'Günstige Bedingungen',
        spalteB: 'Ungünstige Bedingungen',
        zeilen: [
          { kriterium: 'Tempo', a: 'Stadt/Landstraße (50–80 km/h)', b: 'Autobahn (120–130 km/h)' },
          { kriterium: 'Temperatur', a: 'mild (~20 °C)', b: 'Kälte (unter 0 °C)' },
          { kriterium: 'Heizung/Klima', a: 'aus oder Wärmepumpe', b: 'Widerstandsheizung an' },
          { kriterium: 'Reichweite', a: '~90–100 % WLTP', b: '~50–70 % WLTP' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Was die Reichweite beeinflusst',
        kopf: ['Faktor', 'Effekt auf die Reichweite', 'Betrifft'],
        zeilen: [
          ['Hohes Tempo (Autobahn)', '−20 bis −30 %', 'beide, E-Auto stärker'],
          ['Kälte (unter 0 °C)', '−15 bis −30 %', 'v. a. E-Auto (Akku + Heizung)'],
          ['Heizung (Widerstand)', '−10 bis −20 %', 'E-Auto'],
          ['Wärmepumpe statt Heizstab', '+5 bis +10 %', 'E-Auto'],
          ['Beladung / Dachbox / Anhänger', '−5 bis −50 %', 'beide'],
          ['Eco-Modus / ruhige Fahrweise', '+10 bis +15 %', 'beide'],
        ],
        fussnote: 'Richtwerte; die Effekte überlagern sich multiplikativ. Beispiel: Autobahn (× 0,70) und Winter mit Heizung (× 0,85 × 0,90) ergeben zusammen nur noch rund 54 % der WLTP-Reichweite. Beim E-Auto schlagen Kälte und Autobahn besonders durch, weil keine Motorabwärme zum Heizen zur Verfügung steht.',
      },
      {
        typ: 'text',
        titel: 'Was die E-Auto-Reichweite besonders drückt',
        html: `<p>Zwei Faktoren setzen E-Autos überproportional zu: <strong>Kälte</strong> und <strong>Autobahn</strong>.</p><p>Bei <strong>Kälte</strong> wirkt ein Doppeleffekt. Erstens arbeitet die Akkuchemie langsamer — ein kalter Akku gibt weniger Energie ab. Zweitens braucht die <strong>Heizung</strong> viel Strom, denn anders als ein Verbrenner hat ein E-Auto keine Motorabwärme, mit der sich der Innenraum „nebenbei" heizen ließe. Eine klassische Widerstandsheizung zieht mehrere Kilowatt; eine Wärmepumpe mildert das deutlich.</p><p>Auf der <strong>Autobahn</strong> schlägt die Physik zu: Der Luftwiderstand wächst im <strong>Quadrat zur Geschwindigkeit</strong>. Tempo 130 verbraucht weit mehr als Tempo 100 — und weil bei konstant hoher Geschwindigkeit kaum rekuperiert wird, fehlt der Stadt-Vorteil der Energierückgewinnung. Kommen Kälte und Autobahn zusammen, summieren sich die Effekte. Wer im Winter eine längere Autobahnfahrt plant, sollte die Reichweite konservativ ansetzen und Ladestopps fest einplanen.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Wärmepumpe vs. Widerstandsheizung',
        spalteA: 'Wärmepumpe',
        spalteB: 'Widerstandsheizung',
        zeilen: [
          { kriterium: 'Stromverbrauch Heizung', a: 'gering (~1 kWh/100 km)', b: 'hoch (3–5 kWh/100 km)' },
          { kriterium: 'Winter-Reichweite', a: 'deutlich besser', b: 'spürbar schlechter' },
          { kriterium: 'Prinzip', a: 'verschiebt Wärme aus der Umgebung', b: 'erzeugt Wärme aus Strom (Heizstab)' },
          { kriterium: 'Lohnt sich für', a: 'kalte Regionen, Vielfahrer', b: 'milde Nutzung, Aufpreis-Verzicht' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Stadt vs. Autobahn — beide Antriebe',
        spalteA: 'Stadt / Landstraße',
        spalteB: 'Autobahn (130)',
        zeilen: [
          { kriterium: 'E-Auto-Verbrauch', a: 'niedrig (Rekuperation)', b: 'hoch (Luftwiderstand)' },
          { kriterium: 'Verbrenner-Verbrauch', a: 'eher höher (Anfahren, Leerlauf)', b: 'relativ moderat' },
          { kriterium: 'Effizienter ist hier', a: 'E-Auto', b: 'Verbrenner vergleichsweise' },
          { kriterium: 'Grund', a: 'Bremsenergie zurück in den Akku', b: 'Windwiderstand steigt im Quadrat zum Tempo' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Realistische E-Auto-Reichweite (Winter, Autobahn)',
        schritte: [
          { label: 'WLTP-Verbrauch (60 kWh, 400 km WLTP)', formel: '60 ÷ 400 × 100', ergebnis: '15 kWh/100 km' },
          { label: 'Autobahn × Winter × Heizung', formel: '× 0,70 × 0,85 × 0,90', ergebnis: 'Faktor 0,54' },
          { label: 'Realverbrauch', formel: '15 ÷ 0,54', ergebnis: '≈ 28 kWh/100 km' },
          { label: 'Realreichweite', formel: '60 ÷ 28 × 100', ergebnis: `≈ ${RW_KM} km` },
        ],
        fazit: `Aus 400 km WLTP werden unter Winter-Autobahn-Bedingungen real nur rund ${RW_KM} km — knapp die Hälfte geht verloren. Die Faktoren wirken auf den Verbrauch und multiplizieren sich. Genau so rechnet dieser Rechner aus Ihrem WLTP-Wert die Alltagsreichweite.`,
      },
      {
        typ: 'statistik',
        titel: 'Typische Reichweiten-Spannen nach Segment',
        werte: [
          { label: 'Kleinwagen', wert: 'Akku ~40 kWh', hinweis: 'real ~200–280 km' },
          { label: 'Kompaktklasse', wert: 'Akku ~60 kWh', hinweis: 'real ~300–380 km' },
          { label: 'SUV / Mittelklasse', wert: 'Akku ~75–85 kWh', hinweis: 'real ~350–450 km' },
          { label: 'Oberklasse / Langstrecke', wert: 'Akku ~90–100 kWh', hinweis: 'real ~450–550 km' },
          { label: 'Verbrenner (~50-L-Tank)', wert: '~700–900 km', hinweis: 'je nach Verbrauch' },
        ],
      },
      {
        typ: 'text',
        titel: 'Reichweitenangst — wie real ist das Problem?',
        html: `<p>Die Sorge, mit leerem Akku liegen zu bleiben, hat einen eigenen Namen: <strong>Reichweitenangst</strong>. In der Praxis ist sie meist größer als das tatsächliche Risiko. Der durchschnittliche Pkw in Deutschland fährt rund <strong>40 km pro Tag</strong> — ein Bruchteil selbst kleiner E-Auto-Reichweiten.</p><p>Entscheidend ist weniger die maximale Reichweite als die <strong>Lademöglichkeit</strong>. Wer zu Hause oder am Arbeitsplatz laden kann, beginnt jeden Tag „vollgetankt" und braucht öffentliche Lader fast nie. Eng wird es vor allem auf <strong>Langstrecke</strong> und ohne eigene Wallbox.</p><p>Das öffentliche <strong>Schnellladenetz</strong> ist in den letzten Jahren stark gewachsen; an Autobahnen steht inzwischen meist in kurzen Abständen ein Lader. Mit etwas Planung — Ladestopps grob entlang der Route, realistische statt WLTP-Reichweite — verliert die Langstrecke viel von ihrem Schrecken. Hilfreich ist, die ersten Fahrten bewusst zu beobachten: Nach wenigen Wochen hat man ein verlässliches Gefühl für die eigene Alltagsreichweite.</p>`,
      },
      {
        typ: 'text',
        titel: 'E-Auto laden & Reichweite im Alltag',
        html: `<p>Im Alltag relativiert sich die Reichweiten-Sorge oft: Die meisten Fahrten sind kurz, und wer zu Hause oder am Arbeitsplatz laden kann, startet täglich mit „vollem Tank". Für den entspannten Betrieb empfehlen Hersteller, den Akku im Bereich <strong>20 bis 80 %</strong> zu halten — das schont die Zellen und verzögert die Alterung.</p><p>Genau in diesem Fenster lädt das Auto auch am <strong>schnellsten</strong>: Zwischen rund 10 und 80 % nimmt der Akku am DC-Schnelllader die höchste Leistung auf, darüber drosselt er deutlich. Auf Langstrecke ist es deshalb effizienter, zweimal kurz von 10 auf 80 % zu laden, als einmal lange bis 100 %.</p><p>Für die <strong>Planung</strong> heißt das: nicht mit der vollen WLTP-Reichweite kalkulieren, sondern mit einem realistischen Wert samt Puffer — gerade im Winter. Wer Ladestopps grob einplant und die ersten Fahrten beobachtet, bekommt schnell ein verlässliches Gefühl für die eigene Alltagsreichweite.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Reichweite realistisch planen',
        punkte: [
          'Mit realistischer Reichweite planen, nicht mit dem WLTP-Bestwert.',
          'Winter-Abschlag einkalkulieren: grob 70–80 % der Sommer-Reichweite.',
          'Auf der Autobahn die Reichweite deutlich niedriger ansetzen als in der Stadt.',
          'Reserve einplanen — nicht erst bei 0 % einen Lader suchen.',
          'Ladestopps auf Langstrecke vorab grob festlegen (10–80-%-Fenster nutzen).',
          'Wärmepumpe, Eco-Modus und Vorheizen am Stecker nutzen.',
          'Beim Verbrenner: Tankvolumen und realen Verbrauch für die Reichweite verwenden.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Beim E-Auto 10–80 % laden ist am effizientesten',
        text: 'Für Akku-Gesundheit und Tempo gilt im Alltag die 20-bis-80-Prozent-Regel: In diesem Fenster altert der Akku am langsamsten, und am Schnelllader lädt er zwischen rund 10 und 80 % am zügigsten — darüber drosselt die Ladeleistung stark. Auf Langstrecke sind zwei kurze Stopps von 10 auf 80 % oft schneller als ein langer bis 100 %. Den vollen Akku (100 %) heben Sie sich für Tage mit langer Strecke auf und nutzen ihn dann zeitnah, statt das Auto voll geladen lange stehen zu lassen.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Werte sind Orientierung — Fahrprofil entscheidet',
        text: 'Die hier genannten Reichweiten, Verbräuche und Abschläge sind Richtwerte zur Orientierung. Die reale Reichweite hängt stark vom individuellen Fahrprofil ab — Geschwindigkeit, Temperatur, Topografie, Zuladung, Reifen und Fahrstil wirken zusammen und können das Ergebnis um ein Drittel oder mehr verschieben. Konkrete Modell- und Akkudaten ändern sich zudem laufend mit neuen Fahrzeuggenerationen. Tragen Sie für ein belastbares Ergebnis die Werte Ihres eigenen Fahrzeugs ein. Dieser Rechner liefert eine fundierte Schätzung, keine Garantie für die im Einzelfall erreichbare Reichweite.',
      },
    ],
    faq: [
      {
        frage: 'Warum erreiche ich die WLTP-Reichweite nie?',
        antwort: 'Die WLTP-Norm wird unter optimalen Bedingungen gemessen: rund 23 °C, moderate Geschwindigkeit, keine Heizung, kein Stau. Im Alltag kommen Klima, höhere Geschwindigkeiten und Temperatur-Extreme hinzu — die tatsächliche Reichweite liegt daher meist 15 bis 30 % unter dem WLTP-Wert. Rechnen Sie mit 80 % WLTP im Sommer und 60–70 % im Winter.',
      },
      {
        frage: 'Wie stark sinkt die Reichweite im Winter?',
        antwort: `Der Rechner setzt zwischen 0 und 10 °C ${Math.round(TEMP_FAKTOR['0bis10'] * 100)} % der Reichweite bei mildem Wetter an, unter 0 °C ${Math.round(TEMP_FAKTOR.unter0 * 100)} %. Eine eingeschaltete Heizung kostet weitere ${rwMinus(KLIMA_FAKTOR)} %. Die Hauptursachen: langsamere Akkuchemie bei Kälte, höherer Heizbedarf, Rollwiderstand durch Winterreifen. Fahrzeuge mit Wärmepumpe kommen deutlich besser durch den Winter als Modelle mit reiner Widerstandsheizung.`,
      },
      {
        frage: 'Was ist die Rekuperation?',
        antwort: 'Beim Bremsen und Bergabfahren wandelt der E-Motor einen Teil der Bewegungsenergie in Strom zurück und speist ihn in den Akku. Im Stadtverkehr mit vielen Brems- und Anfahrvorgängen lassen sich dadurch 15–25 % Reichweite zurückgewinnen. Auf der Autobahn ist der Effekt klein, weil kaum gebremst wird — deshalb ist Stadt für E-Autos effizienter als Autobahn.',
      },
      {
        frage: 'Lohnt sich ein E-Auto bei Vielfahrern?',
        antwort: 'Je mehr Kilometer, desto deutlicher der Kostenvorteil — vorausgesetzt, Sie laden überwiegend zu Hause oder im Betrieb. Bei 20.000 km/Jahr sparen Sie gegenüber einem Verbrenner leicht 800–1.200 € pro Jahr an Energiekosten. Bei ausschließlicher Nutzung öffentlicher Schnelllader relativiert sich der Vorteil deutlich, weil DC-Strom teilweise 60–80 ct/kWh kostet.',
      },
      {
        frage: 'Wie oft sollte ich auf 100 % laden?',
        antwort: 'Im Alltag empfehlen Hersteller, den Akku zwischen 20 und 80 % zu halten — das schont die Zellen und verzögert die kalendarische Alterung. Für lange Strecken dürfen Sie selbstverständlich auf 100 % laden, sollten den vollen Akku dann aber zeitnah nutzen. Regelmäßiges Tiefentladen (<10 %) ist dagegen ungünstig.',
      },
      {
        frage: 'Wie groß sollte der Akku sein?',
        antwort: 'Für reine Pendler reichen 40–50 kWh völlig aus (200–300 km real). Wer regelmäßig Langstrecken fährt, sollte 70 kWh aufwärts anpeilen — bessere Realreichweite, weniger Ladestopps. Riesige 100-kWh-Akkus haben Nachteile: höheres Gewicht, höhere Anschaffungskosten, längere Ladezeit zu Hause. Die beste Wahl richtet sich nach Ihrem 95-%-Fahrprofil, nicht nach seltenen Langstrecken-Ausnahmen.',
      },
      {
        frage: 'Warum berücksichtigt der Rechner nicht die Anzahl der Mitfahrer?',
        antwort: 'Das Gewicht zusätzlicher Personen wirkt sich auf den Energieverbrauch eines E-Autos nur geringfügig aus — auf der Autobahn etwa ein bis zwei Prozent pro Person. Geschwindigkeit, Temperatur, Klimaanlage und Fahrstil haben einen deutlich größeren Effekt und sind deshalb als Eingaben vorgesehen. Auch der ADAC-Reichweiten-Rechner verzichtet aus demselben Grund auf eine Mitfahrer-Eingabe.',
      },
      {
        frage: 'Was bedeutet ein „sparsamer" Fahrstil konkret?',
        antwort: 'Sparsam fährt, wer vorausschauend rollt statt zu bremsen, frühzeitig vom Gas geht und die Rekuperation konsequent nutzt. Konstante Geschwindigkeiten und sanftes Beschleunigen senken den Verbrauch um rund 12 Prozent gegenüber einer durchschnittlichen Fahrweise. Sportliches Fahren mit häufigen Beschleunigungen und späten Bremsmanövern liegt rund 15 Prozent über dem Normalwert.',
      },
      {
        frage: 'Welche Faktoren wirken am stärksten auf die reale Reichweite?',
        antwort: `Den größten Einfluss haben Fahrprofil und Außentemperatur. Auf der Autobahn rechnet der Rechner mit ${RW_AUTOBAHN_PLUS} Prozent mehr Verbrauch als in der Stadt. Unter 0 °C sinkt die Reichweite um ${rwMinus(TEMP_FAKTOR.unter0)} Prozent, die Heizung kostet weitere ${rwMinus(KLIMA_FAKTOR)}. Klimaanlage und Fahrstil verändern die Reichweite jeweils um rund 10 bis 15 Prozent. Mitfahrer-Gewicht und Straßenbelag wirken dagegen nur im einstelligen Prozentbereich und sind deshalb keine eigenen Eingaben.`,
      },
    ],
    quellen: [
      ALLTAG_QUELLE,
      { titel: 'WLTP — Messverfahren (Hintergrund)', hinweis: 'WLTP ist ein genormter Laborzyklus; die Realreichweite liegt je nach Tempo, Temperatur und Heizung darunter.' },
      { titel: 'ADAC — Reichweite & Verbrauch (Realtests)', url: 'https://www.adac.de', hinweis: 'Realverbrauch- und Reichweiten-Tests als Orientierung' },
    ],
  },
  {
    slug: 'fahrrad-rahmengroesse-rechner',
    letzteAktualisierung: '2026-06-27',
    titel: 'Fahrrad-Rahmengröße-Rechner',
    beschreibung: 'Optimale Fahrrad-Rahmengröße berechnen: Nach Körpergröße und Schrittlänge — für Rennrad, MTB, City und E-Bike.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Fahrradrahmen-Rechner — Passende Rahmenhöhe',
    metaDescription: 'Fahrrad-Rahmengröße kostenlos berechnen — nach Körpergröße und Schrittlänge für City, Rennrad, MTB und E-Bike. Mit Größentabelle.',
    keywords: ['fahrrad rahmengröße', 'rahmenhöhe berechnen', 'fahrradgröße rechner', 'schrittlänge fahrrad', 'rennrad rahmengröße', 'mtb rahmengröße', 'e-bike rahmenhöhe'],
    icon: '🚲',
    beispiel: '178 cm, Schrittlänge 84 cm, City: 84 × 0,66 = 55,4 cm (Größe L). MTB: 84 × 0,574 = 48,2 cm (Größe L).',
    faq: [
      {
        frage: 'Wie messe ich meine Schrittlänge?',
        antwort: 'Barfuß mit dem Rücken an die Wand stellen. Ein Buch fest waagerecht zwischen die Beine klemmen (wie ein Sattel). Den Abstand vom Boden bis zur Oberkante des Buches messen. Zwei Messungen durchführen und den Mittelwert nehmen. Bei 178 cm Körpergröße liegt die Schrittlänge typischerweise bei 82–86 cm.',
      },
      {
        frage: 'Was ist besser — nach Körpergröße oder Schrittlänge?',
        antwort: 'Die Schrittlänge ist deutlich genauer. Zwei Menschen mit 178 cm können Schrittlängen von 80 bis 88 cm haben — das macht 5 cm Unterschied bei der Rahmenhöhe. Wenn möglich, immer die Schrittlänge messen. Die Berechnung nach Körpergröße ist nur ein Notbehelf.',
      },
      {
        frage: 'Soll ich bei Zwischengrößen eher größer oder kleiner wählen?',
        antwort: 'Im Zweifel den kleineren Rahmen wählen. Ein zu kleiner Rahmen lässt sich mit höherem Sattel und längerem Vorbau anpassen. Ein zu großer Rahmen kann nicht kleiner gemacht werden. Sportliche Fahrer tendieren eher zum kleineren, komfortorientierte zum größeren Rahmen.',
      },
      {
        frage: 'Warum ist der MTB-Rahmen kleiner als der City-Rahmen?',
        antwort: 'Mountainbikes brauchen mehr Bewegungsfreiheit für Abfahrten, Sprünge und technisches Gelände. Ein kompakterer Rahmen ermöglicht schnelleres Reagieren und einen tieferen Schwerpunkt. Deshalb liegt der Faktor bei 0,574 statt 0,66 — das ergibt bei gleicher Schrittlänge einen ca. 8 cm kleineren Rahmen.',
      },
      {
        frage: 'Gelten die Werte auch für Kinderfahrräder?',
        antwort: 'Nein — Kinderfahrräder werden nach Radgröße (12 bis 26 Zoll) statt nach Rahmenhöhe gewählt. Als Faustregel: 95–110 cm → 16 Zoll, 110–125 cm → 20 Zoll, 125–140 cm → 24 Zoll, ab 140 cm → 26 Zoll oder Erwachsenenrad in XS.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum die richtige Rahmengröße zählt',
        html: `<p>Die <strong>Rahmenhöhe</strong> ist das wichtigste Maß beim Fahrradkauf — und das einzige, das sich später nicht mehr ändern lässt. Sattel, Lenker und Vorbau können feinjustiert werden, der Rahmen selbst nicht. Ein zu großer Rahmen zwingt zu Überstreckung und belastet Nacken und Rücken; ein zu kleiner erzwingt eine gebeugte Haltung und kann die Knie überlasten. Die passende Größe bedeutet dagegen komfortables, kraftsparendes und gelenkschonendes Fahren.</p><p>Dieser Rechner bestimmt die ideale Rahmenhöhe aus Körpergröße, Schrittlänge und Fahrradtyp — in Zentimetern, in Zoll und als Buchstabengröße von XS bis XXL, jeweils mit einem Toleranzbereich von ±2 cm. Das Ergebnis ist eine fundierte Vorauswahl, die die Probefahrt nicht ersetzt, aber den Suchbereich stark eingrenzt. Wer wissen möchte, wie viel das regelmäßige Radfahren an Energie umsetzt, findet das im <a href="/sport/kalorienverbrauch-rechner">Kalorienverbrauch-Rechner</a> — ein gutes Argument, das richtig sitzende Rad auch oft zu nutzen. Denn ein unbequemes Rad bleibt schnell im Keller stehen, während ein passendes zum Alltagsbegleiter wird.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Körpergröße und passende City-Rahmengröße',
        kopf: ['Körpergröße', 'Schrittlänge (ca.)', 'Rahmenhöhe', 'Größe'],
        zeilen: [
          ['160 cm', '~75 cm', '49,5 cm', 'S'],
          ['170 cm', '~80 cm', '52,8 cm', 'M'],
          ['178 cm', '~84 cm', '55,4 cm', 'L'],
          ['185 cm', '~87 cm', '57,4 cm', 'L'],
          ['195 cm', '~92 cm', '60,7 cm', 'XL'],
        ],
        fussnote: 'Die Tabelle gilt für City-, Trekking- und E-Bikes (Faktor 0,66) und nutzt die geschätzte Schrittlänge (Körpergröße × 0,47). Sie zeigt die typische Tendenz, ersetzt aber nicht die eigene Messung: Bei gleicher Körpergröße kann die tatsächliche Schrittlänge mehrere Zentimeter abweichen und damit die Rahmenhöhe und sogar die Buchstabengröße verschieben. Für Rennrad (Faktor 0,665) liegen die Werte minimal höher, für das Mountainbike (0,574) deutlich niedriger. Auffällig ist zudem, dass die Buchstabengröße nicht linear mit der Körpergröße wächst: Rund um 178 cm wechselt sie von M auf L, weshalb gerade hier die genaue Messung über die richtige Wahl entscheidet. Wer es genau wissen will, misst die Schrittlänge und gibt sie im Rechner ein.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Rahmenhöhe bei 84 cm Schrittlänge',
        schritte: [
          { label: 'Körpergröße', formel: '', ergebnis: '178 cm' },
          { label: 'Schrittlänge (gemessen)', formel: '', ergebnis: '84 cm' },
          { label: 'City/Trekking', formel: '84 × 0,66', ergebnis: '55,4 cm (Größe L)' },
          { label: 'City in Zoll', formel: '55,4 ÷ 2,54', ergebnis: '21,8 Zoll' },
          { label: 'Mountainbike', formel: '84 × 0,574', ergebnis: '48,2 cm (Größe L)' },
          { label: 'Toleranzbereich City', formel: '55,4 ± 2', ergebnis: '53,4–57,4 cm' },
        ],
        fazit: 'Bei 84 cm Schrittlänge ergibt sich für ein City-Rad eine Rahmenhöhe von 55,4 cm — das entspricht 21,8 Zoll und der Buchstabengröße L. Für ein Mountainbike führt derselbe Wert mit dem kleineren Faktor 0,574 auf 48,2 cm, ebenfalls Größe L, aber nach der eigenen MTB-Skala. Dass die cm-Werte so unterschiedlich sind und trotzdem beide „L" heißen, liegt an den getrennten Größentabellen je Radtyp. Der Toleranzbereich von ±2 cm zeigt, dass auch ein Rahmen zwischen 53,4 und 57,4 cm noch gut passt — die Feinabstimmung übernimmt dann die Sitzposition. Die echte Messung der Schrittlänge bleibt dabei verlässlicher als die Schätzung aus der Körpergröße.',
      },
      {
        typ: 'tabelle',
        titel: 'Faktoren und Zoll-Umrechnung je Radtyp',
        kopf: ['Radtyp', 'Faktor', 'Rahmenhöhe bei 84 cm', 'in Zoll'],
        zeilen: [
          ['City / Trekking', '0,66', '55,4 cm', '21,8″'],
          ['E-Bike', '0,66', '55,4 cm', '21,8″'],
          ['Rennrad', '0,665', '55,9 cm', '22,0″'],
          ['Mountainbike', '0,574', '48,2 cm', '19,0″'],
        ],
        fussnote: 'Jeder Radtyp hat eine andere Geometrie und damit einen eigenen Umrechnungsfaktor. City, Trekking und E-Bike teilen sich den Faktor 0,66 — der Motor ändert nichts an der idealen Rahmenhöhe. Das Rennrad liegt mit 0,665 wegen der gestreckten, sportlichen Sitzposition minimal höher. Das Mountainbike fällt mit 0,574 deutlich kleiner aus, weil es im Gelände mehr Überstandshöhe und Bewegungsfreiheit braucht. Die Zoll-Angabe entsteht durch Teilen der Zentimeter durch 2,54 und ist vor allem bei MTB und E-Bike gebräuchlich.',
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'So messen Sie die Schrittlänge richtig',
        text: 'Die Schrittlänge (Innenbeinlänge) ist der entscheidende Wert — genauer als die Körpergröße, weil sie das Verhältnis von Beinen zu Oberkörper erfasst. So messen Sie korrekt: Stellen Sie sich barfuß mit dem Rücken an eine Wand, die Füße etwa hüftbreit auseinander. Klemmen Sie ein Buch oder eine Wasserwaage waagerecht zwischen die Beine und drücken Sie es fest nach oben in den Schritt, so wie ein Sattel anliegen würde. Messen Sie nun den Abstand vom Boden bis zur Oberkante des Buches. Am besten zweimal messen und den Mittelwert nehmen. Geben Sie diesen Wert im Rechner ein. Nur wenn keine Messung vorliegt, schätzt der Rechner die Schrittlänge als Körpergröße × 0,47 — ein guter Durchschnitt, aber die eigene Messung ist immer besser. Tragen Sie beim Messen keine dicken Socken und drücken Sie das Buch wirklich fest nach oben, sonst fällt der Wert zu niedrig aus. Schon ein bis zwei Zentimeter Messfehler können die empfohlene Rahmengröße verschieben.',
      },
      {
        typ: 'vergleich',
        titel: 'Zentimeter, Zoll oder Buchstabe?',
        spalteA: 'cm-Angabe',
        spalteB: 'Zoll-Angabe',
        zeilen: [
          { kriterium: 'Typisch bei', a: 'Diamantrahmen, City, Rennrad', b: 'Mountainbike, oft E-Bike' },
          { kriterium: 'Bedeutung', a: 'Länge des Sitzrohrs in cm', b: 'dieselbe Höhe, geteilt durch 2,54' },
          { kriterium: 'Beispiel', a: '55,4 cm', b: '21,8 Zoll' },
          { kriterium: 'Buchstabengröße', a: 'XS–XXL, an cm gekoppelt', b: 'XS–XXL, eigene MTB-Skala' },
          { kriterium: 'Vorsicht', a: 'Herstellermaße variieren leicht', b: 'Skala je Radtyp unterschiedlich' },
          { kriterium: 'Umrechnung', a: 'cm × 1/2,54 ergibt Zoll', b: 'Zoll × 2,54 ergibt cm' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Buchstabengrößen XS bis XXL nach Radtyp',
        kopf: ['Größe', 'City / Rennrad / E-Bike', 'Mountainbike'],
        zeilen: [
          ['XS', 'unter 47 cm', 'unter 38 cm'],
          ['S', '47–50 cm', '38–41 cm'],
          ['M', '51–54 cm', '42–46 cm'],
          ['L', '55–58 cm', '47–51 cm'],
          ['XL', '59–62 cm', '52–55 cm'],
          ['XXL', 'ab 63 cm', 'ab 56 cm'],
        ],
        fussnote: 'Die Buchstabengrößen sind je Radtyp an unterschiedliche Zentimeter-Bereiche gekoppelt — dieselbe Rahmenhöhe heißt beim Mountainbike anders als beim City-Rad. Ein Rahmen von 48 cm ist beim MTB bereits ein „L", beim City-Rad noch ein „S". Das erklärt, warum die Buchstabengröße allein wenig aussagt, solange man den Radtyp nicht kennt. Die hier genannten Bereiche entsprechen der im Rechner hinterlegten Logik; einzelne Hersteller setzen die Grenzen leicht anders. Im Zweifel gilt immer die Größentabelle des konkreten Modells.',
      },
      {
        typ: 'text',
        titel: 'Warum Schrittlänge schlägt Körpergröße',
        html: `<p>Zwei Menschen können exakt gleich groß sein und trotzdem verschiedene Rahmen brauchen. Der Grund ist das individuelle Verhältnis von Bein- zu Oberkörperlänge: Bei 178 cm Körpergröße reicht die Schrittlänge realistisch von etwa 80 bis 88 cm — das sind über die Faktoren gerechnet rund 5 cm Unterschied bei der Rahmenhöhe und damit oft eine ganze Konfektionsgröße. Deshalb ist die gemessene Schrittlänge der verlässliche Wert, die Körpergröße nur ein Notbehelf.</p><p>Aus der Schrittlänge lässt sich übrigens auch die <strong>Sattelhöhe</strong> grob ableiten: Nach der bekannten LeMond-Formel ist sie etwa Schrittlänge × 0,885, gemessen von der Tretlagermitte bis zur Satteloberkante — bei 84 cm also rund 74 cm. Rahmenhöhe und Sattelhöhe sind also zwei verschiedene Maße. Wer Rahmenhöhen zwischen cm und Zoll umrechnen möchte, kann dafür den <a href="/mathe/einheiten-umrechner">Einheiten-Umrechner</a> nutzen. Wichtig ist nur, Rahmen- und Sattelhöhe nicht zu verwechseln: Die eine bestimmt der Hersteller, die andere stellen Sie selbst am Sattelstützrohr ein.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Fahrradkauf — die wichtigsten Schritte',
        punkte: [
          'Die Schrittlänge barfuß messen statt aus der Körpergröße zu schätzen.',
          'Den Radtyp und den Einsatzzweck festlegen — City, Trekking, Rennrad, MTB oder E-Bike.',
          'Mit dem passenden Faktor die Rahmenhöhe in cm und Zoll bestimmen.',
          'Die konkrete Größentabelle des gewünschten Herstellers prüfen, da Geometrien abweichen.',
          'Eine Probefahrt machen und dabei auch die nächstkleinere und nächstgrößere Größe testen.',
          'Den Toleranzbereich von ±2 cm einkalkulieren — exakte Treffer sind selten nötig.',
          'Bei dauerhaft genutzten Rädern ein professionelles Bike-Fitting erwägen.',
          'Sattelhöhe und Vorbau nach dem Kauf an die eigene Bein- und Oberkörperlänge anpassen lassen.',
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Kleinere und größere Fahrer im Vergleich',
        schritte: [
          { label: 'Fahrer A — Körpergröße', formel: '', ergebnis: '165 cm' },
          { label: 'Schrittlänge geschätzt', formel: '165 × 0,47', ergebnis: '~78 cm' },
          { label: 'City-Rahmenhöhe', formel: '78 × 0,66', ergebnis: '51,5 cm (Größe M)' },
          { label: 'Fahrer B — Körpergröße', formel: '', ergebnis: '190 cm' },
          { label: 'Schrittlänge geschätzt', formel: '190 × 0,47', ergebnis: '~89 cm' },
          { label: 'City-Rahmenhöhe', formel: '89 × 0,66', ergebnis: '58,7 cm (Größe L)' },
        ],
        fazit: 'Die beiden Beispiele zeigen die Spannweite: Ein 165 cm großer Fahrer landet bei rund 51,5 cm Rahmenhöhe (Größe M), ein 190 cm großer bei 58,7 cm (Größe L) — gerechnet jeweils über die aus der Körpergröße geschätzte Schrittlänge. Schon diese 25 cm Körpergröße-Unterschied bedeuten gut 7 cm Differenz bei der Rahmenhöhe und überspannen mehrere Konfektionsgrößen. Genau deshalb gibt es Rahmen in feinen Abstufungen. Wer zwischen zwei Größen liegt, wählt im Zweifel die kleinere: Ein etwas zu kleiner Rahmen lässt sich über Sattel und Vorbau anpassen, ein zu großer nicht. Mit der echten, gemessenen Schrittlänge statt der Schätzung wird das Ergebnis noch treffsicherer.',
      },
      {
        typ: 'text',
        titel: 'Feinjustierung und die richtige Nutzung',
        html: `<p>Kleine Abweichungen von der idealen Rahmenhöhe gleicht die <strong>Sitzposition</strong> aus: Über Sattelhöhe und -position, Vorbaulänge und Lenkerhöhe lässt sich das Rad in einem gewissen Rahmen an Arm- und Oberkörperlänge anpassen. Deshalb ist der Toleranzbereich von ±2 cm unkritisch. Wer zwischen einem klassischen Diamantrahmen und einem tiefen Einstieg (oft als Damen- oder Unisex-Rahmen bezeichnet) schwankt, entscheidet nach Komfort und Beweglichkeit, nicht nach Geschlecht — die Rahmenhöhe selbst bleibt gleich.</p><p>Ein gut sitzendes Rad wird auch häufiger gefahren, und das macht sich bezahlt: Wer kurze Strecken mit dem Rad statt mit dem Auto zurücklegt, spart Sprit und Parkkosten. Wie viel das Auto auf denselben Wegen kosten würde, zeigt der <a href="/auto/spritkosten-rechner">Spritkosten-Rechner</a> — oft ein überzeugendes Argument fürs Rad, sobald es einmal richtig passt und komfortabel rollt. Gerade bei Strecken unter fünf Kilometern ist das Rad im Stadtverkehr häufig sogar schneller am Ziel als das Auto, Parkplatzsuche inklusive.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Orientierungswert, keine Kaufberatung',
        text: 'Dieser Rechner liefert eine rechnerische Orientierung für die Rahmengröße auf Basis bewährter Faktoren. Er ersetzt keine Fachberatung und kein professionelles Bike-Fitting. Hersteller-Geometrien unterscheiden sich teils deutlich — selbe Buchstabengröße kann bei zwei Marken eine andere Rahmenhöhe bedeuten, weshalb immer die Größentabelle des konkreten Modells gilt. Auch persönliche Faktoren wie Beweglichkeit, Arm- und Oberkörperlänge, Vorerkrankungen und der bevorzugte Fahrstil beeinflussen die ideale Größe und lassen sich nicht in eine einzige Formel pressen. Nutzen Sie das Ergebnis als Vorauswahl und bestätigen Sie es durch eine Probefahrt im Fachhandel. Testen Sie dabei ruhig auch die nächstkleinere und nächstgrößere Größe — oft entscheidet erst das Fahrgefühl. Bei Beschwerden oder Unsicherheit hilft eine professionelle Sitzpositionsanalyse weiter.',
      },
    ],
    quellen: [
      { titel: 'Rahmenhöhen-Berechnung (Schrittlängen-Methode)', hinweis: 'Rahmenhöhe = Schrittlänge × Faktor: City/Trekking 0,66, Rennrad 0,665, Mountainbike 0,574, E-Bike 0,66.' },
      { titel: 'Schrittlängen-Schätzung & Maßeinheiten', hinweis: 'Schrittlänge ≈ Körpergröße × 0,47; Umrechnung Rahmenhöhe cm ÷ 2,54 = Zoll; Toleranz ±2 cm typisch.' },
      { titel: 'Rahmengrößen-Methodik', hinweis: 'Buchstabengrößen (XS–XXL) typabhängig; MTB-Skala weicht von City/Rennrad ab. Hersteller-Geometrien variieren — Probefahrt empfohlen. Orientierungswerte, keine Kaufberatung.' },
    ],
  },
  {
    slug: 'taxi-rechner',
    letzteAktualisierung: '2026-12-24',
    titel: 'Taxi-Kosten-Rechner',
    beschreibung: 'Taxikosten schätzen: Fahrpreis nach Strecke, Tarif und Stadt.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Taxi-Rechner 2026 — Taxipreis deutschlandweit',
    metaDescription: 'Taxikosten kostenlos berechnen — Fahrpreis nach Strecke, Stadt und Wartezeit. Für Berlin, München, Hamburg und 4 weitere Großstädte.',
    keywords: ['taxi rechner', 'taxikosten berechnen', 'taxi preis', 'taxi tarif', 'taxifahrt kosten', 'taxi berlin', 'taxi münchen'],
    icon: '🚕',
    beispiel: 'Berlin, 10 km: 4,30 € + 3 × 2,80 € + 4 × 2,60 € + 3 × 2,10 € = 4,30 + 8,40 + 10,40 + 6,30 = 29,40 €. Mit 10 % Trinkgeld: 32,34 €.',
    faq: [
      {
        frage: 'Wie genau ist die Kostenberechnung?',
        antwort: `Der Rechner nutzt die amtlichen Taxitarife der sieben Städte (Stand ${TX_STAND}). Am stärksten weicht der Preis durch Wartezeit ab, denn an Ampeln und im Stau läuft der Zeittarif weiter. Die Stadt Hamburg rechnet für 10 km nach ihrem Tarif ab Februar 2027 mit rund ${eur(TX_HAMBURG_10KM)} €; ohne Wartezeit kommt der Rechner dort auf ${eur(TX_HAMBURG_OHNE_WARTEN)} €. Tragen Sie für Fahrten in der Stadt deshalb einige Minuten Wartezeit ein. Umwege und Zuschläge, etwa für ein Großraumtaxi, kommen noch dazu.`,
      },
      {
        frage: 'Gibt es einen Nachttarif?',
        antwort: 'In den sieben verifizierten Großstädten (Berlin, Hamburg, München, Köln, Frankfurt, Stuttgart, Düsseldorf) gilt ein Einheitstarif rund um die Uhr — keine der sieben Städte erhebt einen Nacht-Zuschlag auf Grund- oder Kilometerpreis. Der Tag/Nacht-Umschalter im Rechner ändert das Ergebnis für diese Städte also nicht. Nur der Preset "Durchschnitt Deutschland" führt synthetische Nacht-Aufschläge als Orientierung für kleinere Kommunen — dort können örtliche Taxenordnungen einen Nachttarif vorsehen.',
      },
      {
        frage: 'Wie viel Trinkgeld gibt man im Taxi?',
        antwort: '5–10 % sind in Deutschland üblich. Bei kurzen Fahrten rundet man auf den nächsten vollen Euro auf. Bei einem Fahrpreis von 12,80 € gibt man typischerweise 14 € (ca. 9 % Trinkgeld). Trinkgeld ist freiwillig, wird aber erwartet — besonders bei Gepäckhilfe oder netter Unterhaltung.',
      },
      {
        frage: 'Warum sind die km-Preise gestaffelt?',
        antwort: 'Die ersten Kilometer kosten mehr, weil das Taxi im Stadtverkehr (Ampeln, Kreuzungen) langsamer fährt und mehr Treibstoff verbraucht. Ab einer gewissen Distanz fährt das Taxi meist auf Hauptstraßen oder Autobahnen — schneller und effizienter, deshalb günstiger pro Kilometer.',
      },
      {
        frage: 'Wann lohnt sich ein Taxi gegenüber dem eigenen Auto?',
        antwort: `Wenn Sie nur selten ein Auto brauchen und sonst mit Bus und Bahn fahren. Ein eigenes Auto kostet auch im Stand Geld: Beim Beispielfahrzeug des Autokosten-Rechners (Neuwagen für 25.000 €) sind es ${eurT(AK_FIX)} € Fixkosten im Jahr für Wertverlust, Versicherung, Steuer und TÜV, also ${eurT(AK_FIX / 12)} € im Monat, ohne einen Kilometer zu fahren. Dafür können Sie einige Male im Monat Taxi fahren. Mit Ihren Zahlen rechnen Sie es im Autokosten-Rechner nach.`,
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wie sich der Taxipreis zusammensetzt',
        html: `<p>Der Preis einer Taxifahrt entsteht aus drei Bausteinen, die der Taxameter automatisch zusammenrechnet. Erstens der <strong>Grundpreis</strong> (auch Antritts- oder Einstiegspreis): ein fester Betrag, der einmal pro Fahrt anfällt, unabhängig von der Strecke. Zweitens der <strong>Kilometerpreis</strong>, der mit jedem gefahrenen Kilometer addiert wird und in vielen Städten gestaffelt ist — die ersten Kilometer kosten mehr, längere Strecken etwas weniger. Drittens die <strong>Wartezeit</strong>, die im Stau oder an roten Ampeln pro Minute berechnet wird.</p><p>Die Formel lautet also: Fahrpreis = Grundpreis + (Kilometer × Kilometerpreis) + Wartezeit. Hinzu kommen je nach Stadt mögliche Zuschläge, etwa für ein Großraumtaxi oder sperriges Gepäck. Dieser Rechner bildet die Bausteine mit hinterlegten Beispieltarifen ab und zeigt den Rechenweg. Die Werte sind Orientierung — der tatsächliche Preis richtet sich nach dem örtlich gültigen Tarif, der von Stadt zu Stadt verschieden ist. Im Ergebnis sieht man nicht nur den Gesamtpreis, sondern auch, wie er sich auf Grundpreis, Strecke und Wartezeit verteilt.</p>`,
      },
      {
        typ: 'statistik',
        titel: `Tarifbestandteile — Spannen in den sieben Großstädten (Stand ${TX_STAND})`,
        werte: [
          { label: 'Grundpreis (Antritt)', wert: `${txSpanne(TX_SPANNEN.grund)} €`, hinweis: 'einmal pro Fahrt, streckenunabhängig' },
          { label: 'Kilometerpreis', wert: `${txSpanne(TX_SPANNEN.km)} €/km`, hinweis: 'oft gestaffelt, sinkt mit der Distanz' },
          { label: 'Wartezeit / Standzeit', wert: `${txSpanne(TX_SPANNEN.warteMinute)} €/Min`, hinweis: 'bei Stau und Ampelhalt' },
          { label: 'Zuschlag Großraumtaxi', wert: `${txSpanne(TX_SPANNEN.grossraum, 0)} €`, hinweis: 'meist ab dem fünften Fahrgast' },
          { label: 'Trinkgeld (freiwillig)', wert: '≈ 5–10 %', hinweis: 'üblich beim Aufrunden, aber keine Pflicht' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: '8-km-Fahrt (Beispieltarif)',
        schritte: [
          { label: 'Grundpreis (Beispieltarif)', formel: 'einmal pro Fahrt', ergebnis: '4,00 €' },
          { label: 'Kilometerpreis', formel: '8 km × 2,50 €', ergebnis: '20,00 €' },
          { label: 'Fahrpreis', formel: '4,00 € + 20,00 €', ergebnis: '24,00 €' },
        ],
        fazit: 'Mit einem Beispieltarif von 4,00 Euro Grundpreis und 2,50 Euro je Kilometer kostet eine 8-Kilometer-Fahrt rund 24 Euro — ohne Wartezeit und Zuschläge. Der Grundpreis fällt nur einmal an, der Kilometerpreis summiert sich mit der Strecke. In Städten mit gestaffeltem Tarif wäre die Rechnung etwas günstiger, weil die hinteren Kilometer weniger kosten; dann gilt für die ersten Kilometer ein höherer und ab einer bestimmten Grenze ein niedrigerer Satz. Die hier genutzten 4,00 und 2,50 Euro sind bewusst runde Orientierungswerte — die tatsächlichen Sätze unterscheiden sich je nach Stadt und sind in der jeweiligen Taxenordnung festgelegt. Der Rechner oben nutzt die hinterlegten Beispieltarife der einzelnen Städte. So lässt sich vor der Fahrt grob abschätzen, was am Ende auf dem Display steht.',
      },
      {
        typ: 'text',
        titel: 'Warum Taxitarife kommunal verschieden sind (§ 51 PBefG)',
        html: `<p>Anders als bei Bahn oder Fernbus gibt es in Deutschland keinen bundeseinheitlichen Taxitarif. Die Höhe der Beförderungsentgelte legt nach <strong>§ 51 Personenbeförderungsgesetz (PBefG)</strong> die jeweils zuständige Kommune fest — meist die Stadt oder der Landkreis per Taxitarif- oder Taxenordnung. Deshalb kostet dieselbe Strecke in einer Stadt spürbar mehr oder weniger als in der nächsten.</p><p>Die Tarife werden in regelmäßigen Abständen angepasst, etwa wenn Kraftstoff-, Personal- oder Versicherungskosten steigen. Eine Stadt kann den Grundpreis erhöhen, eine andere den Kilometerpreis oder die Staffelung ändern. Genau deshalb sind alle Zahlen in diesem Rechner ausdrücklich <strong>Beispiel- und Orientierungstarife</strong> mit Quellenstand — maßgeblich ist immer die aktuell gültige Taxenordnung am Ort der Fahrt. Ist eine Änderung schon beschlossen, steht sie im Stadt-Vergleich mit ihrem Datum dabei, und der Rechner stellt an diesem Tag von selbst um. Wer es genau wissen will, findet die geltenden Sätze auf den Seiten der Stadt oder erfragt sie direkt beim Taxiunternehmen. Auch innerhalb einer Stadt können Sonderregeln für Kurzstrecken oder Festpreise gelten. Manche Kommunen veröffentlichen ihre Taxenordnung online, andere nur im Amtsblatt; im Zweifel hilft ein kurzer Anruf bei der Stadt oder der örtlichen Taxizentrale weiter.</p>`,
      },
      {
        typ: 'statistik',
        titel: `Stadt-Vergleich — amtliche Tarife (Stand ${TX_STAND})`,
        werte: TX_VERGLEICH,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Wartezeit im Stau',
        schritte: [
          { label: 'Grundpreis (Beispieltarif)', formel: 'einmal pro Fahrt', ergebnis: '4,00 €' },
          { label: 'Strecke', formel: '8 km × 2,50 €', ergebnis: '20,00 €' },
          { label: 'Wartezeit', formel: '10 Min × 0,60 €', ergebnis: '6,00 €' },
          { label: 'Fahrpreis', formel: '4,00 + 20,00 + 6,00', ergebnis: '30,00 €' },
        ],
        fazit: `Steht das Taxi im Stau oder an roten Ampeln, läuft der Taxameter weiter — allerdings nicht über den Kilometer-, sondern über den Wartezeitpreis. Bei einem Beispielsatz von 0,60 Euro je Minute kosten 10 Minuten Wartezeit 6 Euro, die zum Fahrpreis hinzukommen. Aus der 24-Euro-Fahrt werden so 30 Euro. Der Wartezeitpreis greift immer dann, wenn die Geschwindigkeit unter einen bestimmten Wert fällt; das Taxameter schaltet automatisch zwischen Fahr- und Wartetarif um. Deshalb kann dieselbe Strecke zur Hauptverkehrszeit deutlich teurer sein als nachts bei freier Fahrt. Wer Zeitdruck und Stau vermeiden kann, spart also nicht nur Nerven, sondern auch Geld. Die Minutensätze liegen in den sieben Großstädten zwischen ${eur(TX_SPANNEN.warteMinute[0])} und ${eur(TX_SPANNEN.warteMinute[1])} Euro. Bei einer telefonischen Bestellung mit Anfahrt kann zudem bereits vor dem Einsteigen etwas Wartezeit auflaufen.`,
      },
      {
        typ: 'tabelle',
        titel: 'Tag- vs. Nachttarif (Beispiel)',
        kopf: ['Bestandteil', 'Tag', 'Nacht (Beispiel)'],
        zeilen: [
          ['Grundpreis (Beispiel-Durchschnitt)', '4,20 €', '4,60 €'],
          ['km-Preis bis 7 km', '2,50 €', '2,70 €'],
          ['km-Preis ab 7 km', '2,20 €', '2,40 €'],
          ['Wartezeit je Minute', '0,55 €', '0,55 €'],
          ['7 verifizierte Großstädte', 'Einheitstarif', 'kein Nachtzuschlag'],
        ],
        fussnote: 'Die Tag-/Nacht-Werte stammen aus einem synthetischen Durchschnittstarif für kleinere Kommunen und dienen nur der Veranschaulichung. In allen sieben hier hinterlegten Großstädten (Berlin, Hamburg, München, Köln, Frankfurt, Stuttgart, Düsseldorf) gilt rund um die Uhr ein Einheitstarif ohne Nachtzuschlag. Ob und wie stark Tag und Nacht abweichen, regelt allein die örtliche Taxenordnung — eine bundesweite Nacht-Regel gibt es nicht.',
      },
      {
        typ: 'statistik',
        titel: 'Was typische Strecken kosten (Beispieltarif)',
        werte: [
          { label: '2 km (Kurzstrecke)', wert: '≈ 9 €', hinweis: 'Beispieltarif 4 € Grundpreis + 2,50 €/km' },
          { label: '5 km (Stadtfahrt)', wert: '≈ 16,50 €' },
          { label: '8 km (quer durch die Stadt)', wert: '≈ 24 €' },
          { label: '15 km (Vorort)', wert: '≈ 41,50 €' },
          { label: '25 km (Flughafen-Umland)', wert: '≈ 66,50 €', hinweis: 'ohne Zuschläge und Wartezeit; lokal teils Pauschalen' },
        ],
      },
      {
        typ: 'text',
        titel: 'Zuschläge: Gepäck, Großraum, Feiertag',
        html: `<p>Neben Grundpreis, Kilometer- und Wartezeitpreis sehen viele Taxenordnungen <strong>Zuschläge</strong> vor — auch diese sind kommunal geregelt und nicht überall gleich. Am verbreitetsten ist der <strong>Großraumtaxi-Zuschlag</strong> für Fahrten mit mehr Fahrgästen oder viel Gepäck; er liegt in den sieben Großstädten zwischen ${eur(TX_SPANNEN.grossraum[0], 0)} und ${eur(TX_SPANNEN.grossraum[1], 0)} Euro. Fällig wird er meist ab dem fünften Fahrgast.</p><p>Weitere mögliche Zuschläge betreffen sperriges Gepäck, die Mitnahme von Tieren oder Sonderfahrten zum Flughafen oder zur Messe — einige Städte kennen dafür feste Pauschalen, andere verzichten ganz auf solche Aufschläge. Einen bundesweit einheitlichen Feiertags- oder Nachtzuschlag gibt es nicht; in den meisten großen Städten gilt rund um die Uhr ein Einheitstarif ohne Nachtaufschlag, während kleinere Kommunen abweichen können. Welche Zuschläge konkret anfallen, steht in der örtlichen Taxenordnung. Bei Unsicherheit lohnt es sich, vor Fahrtantritt kurz nachzufragen — gerade bei Gepäck oder größeren Gruppen. Pauschalen für feste Strecken wie Flughafen oder Messe können dabei günstiger sein als der Taxameter-Preis mit allen Einzelzuschlägen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Flughafentransfer mit Zuschlägen',
        schritte: [
          { label: 'Grundpreis (Beispieltarif)', formel: 'einmal pro Fahrt', ergebnis: '4,00 €' },
          { label: 'Strecke', formel: '18 km × 2,50 €', ergebnis: '45,00 €' },
          { label: 'Großraumtaxi-Zuschlag', formel: 'viel Gepäck', ergebnis: '8,00 €' },
          { label: 'Flughafen-Sonderzuschlag', formel: 'je nach Stadt', ergebnis: '2,00 €' },
          { label: 'Gesamtpreis', formel: '4 + 45 + 8 + 2', ergebnis: '59,00 €' },
        ],
        fazit: 'Ein Flughafentransfer kombiniert eine längere Strecke mit möglichen Zuschlägen. Bei 18 Kilometern, einem Großraumtaxi für das Gepäck und einem stadtabhängigen Flughafenzuschlag kommen im Beispiel rund 59 Euro zusammen. Wichtig: Sowohl der Großraumzuschlag als auch ein Flughafen-Sonderzuschlag sind kommunal geregelt — manche Städte erheben sie, andere gar nicht, und einige bieten stattdessen feste Messe- oder Flughafenpauschalen an. Gerade bei kalkulierbaren Strecken wie zum Flughafen lohnt sich daher die Frage nach einem Festpreis: Viele Taxiunternehmen bieten ihn auf Vorbestellung an, oft innerhalb eines gesetzlich erlaubten Tarifkorridors. So weiß man den Preis vorher und ist gegen Stau-Aufschläge abgesichert. Wer mit Gepäck und festem Ziel unterwegs ist, fährt mit einer vorab vereinbarten Pauschale daher oft entspannter. Die genauen Zuschläge stehen in der örtlichen Taxenordnung.',
      },
      {
        typ: 'vergleich',
        titel: 'Taxi vs. Ridesharing',
        spalteA: 'Taxi',
        spalteB: 'Ridesharing / Mietwagen-App',
        zeilen: [
          { kriterium: 'Preisbildung', a: 'fester kommunaler Tarif (Taxameter)', b: 'dynamisch, nachfrageabhängig' },
          { kriterium: 'Preis bei hoher Nachfrage', a: 'bleibt gleich', b: 'kann deutlich steigen (Surge)' },
          { kriterium: 'Heranwinken auf der Straße', a: 'möglich', b: 'nur per App buchbar' },
          { kriterium: 'Beförderungspflicht', a: 'ja (im Pflichtfahrgebiet)', b: 'nein' },
          { kriterium: 'Preis vorab bekannt', a: 'meist erst am Ende (außer Festpreis)', b: 'in der Regel vorab angezeigt' },
        ],
      },
      {
        typ: 'checkliste',
        titel: 'Taxikosten vorab einschätzen',
        punkte: [
          'Vor der Fahrt die ungefähre Strecke kennen — der Kilometerpreis macht den größten Teil aus.',
          'Den örtlichen Tarif prüfen: Grundpreis, Kilometerpreis und Wartezeit stehen in der Taxenordnung.',
          'Bei längeren oder planbaren Strecken nach einem Festpreis fragen.',
          'Großraumtaxi nur bestellen, wenn es wirklich nötig ist — es kostet Zuschlag.',
          'Stoßzeiten meiden, wenn möglich: Wartezeit im Stau erhöht den Preis.',
          'Mögliche Zuschläge für Gepäck, Tiere oder Flughafen vorab erfragen.',
          'Bei Kurzstrecken nach einer eventuellen Pauschale fragen (nur bei Heranwinken).',
          'Trinkgeld einplanen — üblich sind rund 5 bis 10 Prozent, es ist aber freiwillig.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Festpreis bei längeren Strecken erfragen',
        text: 'Bei planbaren Fahrten — etwa zum Flughafen, zur Messe oder über eine längere Strecke — lohnt sich die Frage nach einem Festpreis. Viele Taxenordnungen erlauben Festpreise innerhalb eines Tarifkorridors: In Köln und Düsseldorf dürfen sie bis zu 20 Prozent über oder unter dem Taxameter-Preis liegen, in München bis zu 30 Prozent darüber und 10 Prozent darunter. In Hamburg gilt der Korridor von 20 Prozent ab dem 1. Februar 2027 dauerhaft. Der Vorteil: Man kennt den Endbetrag vor Fahrtantritt und ist gegen unerwartete Aufschläge durch Stau oder Umwege abgesichert. Festpreise gelten in der Regel nur bei Vorbestellung, nicht beim spontanen Heranwinken auf der Straße. Es lohnt sich, beim Bestellen direkt nach der Option zu fragen und den vereinbarten Preis bestätigen zu lassen. Bei freier Fahrt ohne Stau kann der Taxameter-Preis am Ende aber auch günstiger ausfallen als ein Festpreis.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Tarife sind kommunal und ändern sich',
        text: `Alle in diesem Rechner genannten Tarife sind Beispiel- und Orientierungswerte mit Quellenstand, keine bundesweit gültigen Preise. Die Höhe der Beförderungsentgelte legt nach § 51 PBefG jede Kommune selbst fest, und die Sätze werden regelmäßig angepasst. Maßgeblich für Ihre Fahrt ist immer der zum Fahrtzeitpunkt gültige örtliche Tarif laut Taxenordnung der jeweiligen Stadt oder des Landkreises. Die hinterlegten Stadtwerte werden halbjährlich mit den Taxitarifen der Städte abgeglichen, zuletzt am ${TX_STAND}, können dazwischen aber überholt sein. Im Zweifel geben die Stadtverwaltung oder das Taxiunternehmen verbindliche Auskunft. Eine kurze Rückfrage vor Fahrtantritt schafft Klarheit über Tarif und mögliche Zuschläge. Dieser Rechner liefert eine Orientierung, keine Preisgarantie.`,
      },
    ],
    quellen: [
      { titel: '§ 51 PBefG: Beförderungsentgelte und -bedingungen im Taxenverkehr', url: 'https://www.gesetze-im-internet.de/pbefg/__51.html', hinweis: 'kommunale Tarifhoheit — Festsetzung durch Stadt/Landkreis' },
      ...TAXI_STAEDTE.map((stadt) => ({
        titel: `Taxitarif ${stadt.name}`,
        url: stadt.quelleUrl,
        hinweis: `${stadt.quelle}, gültig seit ${datumDe(getAktivePhase(stadt, TX_HEUTE).gueltigAb)}`,
      })),
      { titel: 'Stadt Hamburg: Mobilität fair gestalten und verlässlich finanzieren', url: 'https://www.hamburg.de/politik-und-verwaltung/behoerden/bvm/aktuelles/pressemeldungen/mobilitaet-fair-gestalten-und-verlaesslich-finanzieren-1260776', hinweis: 'neuer Hamburger Tarif ab 01.02.2027 und Preis für 10 km im Städtevergleich, 15.12.2026' },
    ],
  },
  {
    slug: 'firmenwagen-rechner',
    letzteAktualisierung: '2026-06-20',
    titel: 'Firmenwagenrechner',
    beschreibung: 'Firmenwagen-Steuer berechnen: Geldwerter Vorteil nach 1%-Regel für Verbrenner, Hybrid und Elektroauto.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Firmenwagenrechner — Vorteil nach 1 %-Regel',
    metaDescription: 'Firmenwagen berechnen: 1 %-Regel, 0,25 % E-Auto-Vorteil und Arbeitsweg ✓ Verbrenner/Hybrid/Elektro ✓ KI-Erklärung.',
    keywords: ['firmenwagen-rechner', 'firmenwagenrechner', '1 prozent regel', 'geldwerter vorteil', 'dienstwagen rechner', 'e-auto firmenwagen', '0 25 prozent regel', 'firmenwagen steuer'],
    icon: '🚗',
    beispiel: 'Bruttolistenpreis 45.000 €, Verbrenner, 20 km Arbeitsweg, keine Zuzahlung: Privatnutzung 450 € + Arbeitsweg 270 € = 720 € GWV/Monat → Steuer bei 35 % Grenzsteuersatz ca. 252 €/Monat.',
    faq: [
      { frage: 'Wie wird der Firmenwagen versteuert?', antwort: 'Für die private Nutzung wird monatlich 1 % des Bruttolistenpreises als geldwerter Vorteil versteuert (Verbrenner). Bei Plug-in-Hybriden und E-Autos über 100.000 € gilt 0,5 %, bei reinen E-Autos bis 100.000 € nur 0,25 % (Schwelle seit 01.07.2025 von 70.000 € angehoben). Dazu kommen 0,03 % je Kilometer Arbeitsweg (pauschal) oder 0,002 % je Kilometer und tatsächliche Fahrt (Einzelbewertung).' },
      { frage: 'Was ist die 1 %-Regel?', antwort: 'Die 1 %-Regel ist die pauschale Methode zur Besteuerung der privaten Nutzung eines Firmenwagens. Jeden Monat wird 1 % des Bruttolistenpreises (inkl. Sonderausstattung) als geldwerter Vorteil versteuert — unabhängig von der tatsächlichen Privatnutzung. Das ist einfach, aber nicht immer günstig.' },
      { frage: 'Wie profitiere ich vom E-Auto-Vorteil?', antwort: 'Für reine Elektroautos mit einem Bruttolistenpreis bis 100.000 € gilt nur 0,25 % statt 1 % — das ist ein Viertel der regulären Steuerlast (Schwelle seit 01.07.2025 von 70.000 € angehoben). Bei einem 40.000-Euro-E-Auto beträgt der GWV also nur 100 €/Monat statt 400 €. Das spart je nach Grenzsteuersatz 100–150 € Lohnsteuer pro Monat.' },
      { frage: 'Lohnt sich ein Fahrtenbuch?', antwort: 'Ein Fahrtenbuch lohnt sich bei geringer Privatnutzung (< 30 %) und teuren Fahrzeugen. Sie dokumentieren jede Fahrt lückenlos und versteuern am Jahresende nur den tatsächlichen Privatanteil der realen Kosten. Aber: Das Fahrtenbuch muss vollständig sein — Lücken führen dazu, dass das Finanzamt die 1 %-Regel anwendet.' },
      { frage: 'Kann ich die Einzelbewertung nutzen?', antwort: 'Ja — die Einzelbewertung (0,002 % × km × Fahrten) lohnt sich, wenn Sie weniger als 15 Tage pro Monat ins Büro fahren, z. B. bei Homeoffice oder Außendienst. Statt der pauschalen 0,03 % wird der Arbeitsweg dann nur mit den tatsächlichen Fahrten angesetzt. Dokumentation pflicht.' },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Firmenwagen versteuern — der geldwerte Vorteil',
        html: `<p>Wer einen <strong>Firmenwagen</strong> auch privat nutzen darf, hat dadurch einen <strong>geldwerten Vorteil</strong> — und der muss als Teil des Einkommens versteuert werden. Die gängigste Methode ist die <strong>1-%-Regel</strong>: Pro Monat wird 1 % des <strong>Bruttolistenpreises (BLP)</strong> als Vorteil angesetzt, unabhängig davon, wie viel man privat fährt.</p><p>Maßgeblich ist der <strong>inländische Listenpreis zum Zeitpunkt der Erstzulassung</strong> inklusive Sonderausstattung und Mehrwertsteuer — nicht der tatsächliche Kaufpreis. Rabatte oder ein Gebrauchtkauf ändern daran nichts. Für <strong>Elektro- und Hybridfahrzeuge</strong> gelten reduzierte Sätze, um die E-Mobilität zu fördern. Kommt der Arbeitsweg hinzu, wird ein <strong>Zuschlag</strong> fällig. Dieser Rechner ermittelt den geldwerten Vorteil je Antriebsart und schätzt die monatliche Steuerlast über Ihren Grenzsteuersatz — als Orientierung, nicht als Steuerberatung. Wichtig zu verstehen: Der geldwerte Vorteil ist kein Betrag, den man bar zahlt, sondern ein fiktives Zusatzeinkommen. Versteuert wird er wie normaler Lohn, sodass die echte Belastung nur die darauf entfallende Steuer ist — nicht der volle Vorteilsbetrag. Wer den Firmenwagen rein dienstlich nutzt und das per Fahrtenbuch nachweist, kann die Versteuerung sogar ganz vermeiden.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: '1-%-Regel beim Verbrenner (40.000 € BLP)',
        schritte: [
          { label: '1-%-Regel auf den Bruttolistenpreis', formel: '40.000 € × 1 %', ergebnis: '400 €/Monat' },
          { label: 'Geldwerter Vorteil pro Jahr', formel: '400 € × 12', ergebnis: '4.800 €' },
        ],
        fazit: 'Beim Verbrenner werden pro Monat 1 % des Bruttolistenpreises als geldwerter Vorteil angesetzt — bei 40.000 € BLP also 400 €, über das Jahr 4.800 €. Dieser Betrag wird dem zu versteuernden Einkommen zugerechnet; die tatsächliche Belastung ist die darauf anfallende Steuer (siehe Beispiel zum Grenzsteuersatz). Wichtig: Maßgeblich ist der Listenpreis zur Erstzulassung inklusive Sonderausstattung, nicht der reale Kaufpreis. Wer den Wagen auch für den Arbeitsweg nutzt, zahlt zusätzlich einen Wegezuschlag. Die 1-%-Regel ist bewusst einfach gehalten — sie verlangt keine Aufzeichnungen, setzt den Vorteil aber pauschal an, unabhängig davon, ob man täglich oder nur selten privat fährt.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'E-Auto mit 0,25 % bei 85.000 € BLP',
        schritte: [
          { label: 'E-Auto (BLP ≤ 100.000 €): 0,25 %', formel: '85.000 € × 0,25 %', ergebnis: '212,50 €/Monat' },
          { label: 'Verbrenner zum Vergleich: 1 %', formel: '85.000 € × 1 %', ergebnis: '850 €/Monat' },
          { label: 'Unterschied beim geldwerten Vorteil', formel: '850 € − 212,50 €', ergebnis: '637,50 €/Monat' },
        ],
        fazit: 'Für ein reines Elektroauto bis 100.000 € Bruttolistenpreis gilt nur 0,25 % — ein Viertel des Verbrenner-Satzes. Bei 85.000 € sind das 212,50 € geldwerter Vorteil pro Monat statt 850 € beim vergleichbaren Verbrenner. Die Differenz von 637,50 € pro Monat senkt das zu versteuernde Einkommen entsprechend und spart je nach Grenzsteuersatz spürbar Steuer. Genau dieser Vorteil macht E-Autos als Dienstwagen so attraktiv. Plug-in-Hybride liegen mit 0,5 % dazwischen, sofern sie die CO₂- oder Reichweiten-Bedingung erfüllen.',
      },
      {
        typ: 'tabelle',
        titel: 'Versteuerungssätze nach Antriebsart',
        kopf: ['Antrieb', 'Satz (Privat/Monat)', 'Bedingung'],
        zeilen: [
          ['Verbrenner', '1 % des BLP', 'Standard'],
          ['Plug-in-Hybrid', '0,5 % des BLP', 'CO₂ ≤ 50 g/km ODER E-Reichweite ≥ 80 km'],
          ['Reines E-Auto, BLP ≤ 100.000 €', '0,25 % des BLP', 'seit 01.07.2025'],
          ['Reines E-Auto, BLP > 100.000 €', '0,5 % des BLP', '0,25-%-Vorteil entfällt'],
        ],
        fussnote: 'Der Satz wird monatlich auf den vollen Bruttolistenpreis (BLP) angewendet. Beim Arbeitsweg-Zuschlag wirkt derselbe Antriebs-Faktor (ein E-Auto ≤ 100.000 € zahlt auch hier nur ein Viertel). Erfüllt ein Hybrid die Bedingung nicht, fällt er auf die 1-%-Regel zurück. Maßgeblich ist immer der Listenpreis zur Erstzulassung. Die Sätze gelten bundeseinheitlich; regionale Unterschiede gibt es bei der Firmenwagenbesteuerung nicht, anders als etwa bei der Kfz-Steuer oder den Stromnetzentgelten.',
      },
      {
        typ: 'text',
        titel: 'Die 100.000-€-Schwelle bei E-Autos (seit 07/2025)',
        html: `<p>Reine <strong>Elektroautos</strong> als Firmenwagen sind steuerlich besonders begünstigt: Statt 1 % wird nur <strong>0,25 %</strong> des Bruttolistenpreises pro Monat angesetzt — ein Viertel der regulären Last. Diese Vergünstigung ist aber an eine <strong>Preisgrenze</strong> geknüpft.</p><p>Seit dem <strong>1. Juli 2025</strong> liegt diese Grenze bei <strong>100.000 €</strong> Bruttolistenpreis (zuvor 70.000 €, angehoben durch das sogenannte Wachstumsbooster-Gesetz). Kostet das E-Auto bis einschließlich 100.000 €, gilt der 0,25-%-Satz; liegt der BLP darüber, fällt die Begünstigung weg und es werden <strong>0,5 %</strong> fällig — und zwar auf den <strong>vollen</strong> Listenpreis, nicht nur auf den übersteigenden Teil. Die Schwelle ist also eine harte Kante: Ein Fahrzeug knapp über 100.000 € wird doppelt so hoch versteuert wie eines knapp darunter. Für Plug-in-Hybride gilt diese Schwelle nicht — sie liegen ohnehin bei 0,5 %. Bei der Konfiguration eines E-Dienstwagens lohnt es sich daher, den Bruttolistenpreis im Blick zu behalten: Schon einzelne Ausstattungspakete können den Wagen über die Grenze heben und den Vorteil halbieren. Ein E-Auto über 100.000 € bleibt mit 0,5 % aber immer noch günstiger als ein gleich teurer Verbrenner mit 1 %.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'E-Auto knapp über 100.000 € — warum 0,5 % greift',
        schritte: [
          { label: 'BLP 100.000 € (Schwelle): 0,25 %', formel: '100.000 € × 0,25 %', ergebnis: '250 €/Monat' },
          { label: 'BLP 101.000 € (über Schwelle): 0,5 %', formel: '101.000 € × 0,5 %', ergebnis: '505 €/Monat' },
          { label: 'Sprung an der Schwelle', formel: '505 € − 250 €', ergebnis: '+255 €/Monat' },
        ],
        fazit: 'Die 100.000-€-Grenze ist eine harte Schwelle: Bis einschließlich 100.000 € gelten 0,25 %, darüber 0,5 % — und zwar auf den vollen Bruttolistenpreis, nicht nur auf den übersteigenden Teil. Schon 1.000 € mehr lassen den geldwerten Vorteil von 250 € auf 505 € pro Monat springen, also mehr als das Doppelte. Deshalb lohnt der Blick auf den konfigurierten BLP: Ein paar Ausstattungs-Extras, die das Fahrzeug über 100.000 € heben, können die Steuerbasis verdoppeln. Wer knapp darunter bleibt, sichert sich den 0,25-%-Satz.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Arbeitsweg-Zuschlag (0,03 % × 20 km)',
        schritte: [
          { label: 'Pauschal-Formel (Verbrenner)', formel: '0,03 % × BLP × Entfernung-km', ergebnis: 'pro Monat' },
          { label: '40.000 € × 0,03 % × 20 km', formel: '40.000 × 0,0003 × 20', ergebnis: '240 €/Monat' },
          { label: 'Beim E-Auto ≤ 100k (× 0,25)', formel: '240 € × 0,25', ergebnis: '60 €/Monat' },
        ],
        fazit: 'Wird der Wagen auch für den Weg zur Arbeit genutzt, kommt ein Zuschlag obendrauf: pauschal 0,03 % des BLP je Entfernungskilometer und Monat. Für 40.000 € und 20 km einfache Strecke sind das 240 € zusätzlich zum 1-%-Wert (Verbrenner). Der reduzierte E-Auto-Faktor wirkt auch hier — ein E-Auto bis 100.000 € zahlt nur ein Viertel, also 60 €. Alternativ rechnet die Einzelbewertung (0,002 % je tatsächlicher Fahrt) den Arbeitsweg nur für die wirklich gefahrenen Tage an — günstig bei Homeoffice oder Außendienst mit wenigen Bürotagen. Faustregel: Wer an weniger als 15 Tagen im Monat ins Büro fährt, ist mit der Einzelbewertung meist besser dran, muss die Fahrten dann aber dokumentieren. Die Pauschale unterstellt dagegen 15 Fahrten pro Monat fix.',
      },
      {
        typ: 'text',
        titel: '1-%-Regel vs. Fahrtenbuch — wann was lohnt',
        html: `<p>Die <strong>1-%-Regel</strong> ist die einfachste Methode: Sie verlangt keine Aufzeichnungen, setzt aber pauschal einen Vorteil an — egal, ob man den Wagen täglich oder nur selten privat nutzt. Wer wenig privat fährt, zahlt damit oft mehr als nötig.</p><p>Die Alternative ist das <strong>Fahrtenbuch</strong>: Hier werden alle Fahrten lückenlos dokumentiert, und versteuert wird nur der <strong>tatsächliche Privatanteil</strong> an den realen Fahrzeugkosten. Das lohnt sich vor allem bei <strong>geringer Privatnutzung</strong> und hohem Geschäftsanteil — oder bei sehr teuren Fahrzeugen, bei denen 1 % des Listenpreises hoch ausfällt. Der Preis dafür ist der <strong>Aufwand</strong>: Das Fahrtenbuch muss zeitnah, vollständig und manipulationssicher geführt werden; Lücken führen dazu, dass das Finanzamt es verwirft und doch die 1-%-Regel ansetzt. Ein Wechsel der Methode ist meist nur zum Jahreswechsel oder beim Fahrzeugwechsel möglich. Welche Methode günstiger ist, hängt vom Einzelfall ab. Als grobe Daumenregel gilt: Wer den Wagen überwiegend dienstlich bewegt, spart eher mit dem Fahrtenbuch; bei hoher Privatnutzung ist die 1-%-Regel meist günstiger. Im Zweifel rechnet man beide Varianten für ein typisches Jahr durch und vergleicht.</p>`,
      },
      {
        typ: 'vergleich',
        titel: '1-%-Regel (Pauschale) vs. Fahrtenbuch',
        spalteA: '1-%-Regel (Pauschale)',
        spalteB: 'Fahrtenbuch',
        zeilen: [
          { kriterium: 'Aufwand', a: 'gering — keine Aufzeichnung nötig', b: 'hoch — jede Fahrt lückenlos dokumentieren' },
          { kriterium: 'Berechnung', a: 'pauschal % vom Listenpreis', b: 'tatsächliche Kosten × Privatanteil' },
          { kriterium: 'Lohnt bei', a: 'hoher Privatnutzung', b: 'geringer Privatnutzung, hohem Geschäftsanteil' },
          { kriterium: 'Wechsel', a: 'jederzeit zur Pauschale möglich', b: 'meist nur zum Jahres- oder Fahrzeugwechsel' },
          { kriterium: 'Risiko', a: 'bei wenig Privatfahrten teuer', b: 'Lücken → Finanzamt verwirft das Buch' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Netto-Belastung bei 35 % Grenzsteuersatz',
        schritte: [
          { label: 'Geldwerter Vorteil (privat + Arbeitsweg)', formel: '400 € + 240 €', ergebnis: '640 €/Monat' },
          { label: 'Steuerlast bei 35 % Grenzsteuersatz', formel: '640 € × 35 %', ergebnis: '224 €/Monat' },
          { label: 'Pro Jahr', formel: '224 € × 12', ergebnis: '2.688 €' },
        ],
        fazit: 'Der geldwerte Vorteil wird nicht bar bezahlt — er wird dem zu versteuernden Einkommen zugerechnet, sodass die echte Belastung die zusätzliche Steuer darauf ist. Bei einem Verbrenner mit 640 € monatlichem Vorteil (1-%-Wert plus Arbeitsweg) und einem Grenzsteuersatz von 35 % sind das rund 224 € pro Monat, also etwa 2.688 € im Jahr. Diese vereinfachte Schätzung nutzt nur den Grenzsteuersatz; Kirchensteuer und Solidaritätszuschlag kommen je nach Situation hinzu, und das tatsächliche Ergebnis hängt von der gesamten Veranlagung ab. Keine Steuerberatung.',
      },
      {
        typ: 'checkliste',
        titel: 'Firmenwagen steuerlich richtig behandeln',
        punkte: [
          'Den Bruttolistenpreis zur Erstzulassung ermitteln (Neupreis inkl. Sonderausstattung + USt).',
          'Antriebsart korrekt einordnen: Verbrenner, Plug-in-Hybrid oder reines E-Auto.',
          'Bei E-Autos den BLP gegen die 100.000-€-Schwelle prüfen (0,25 % vs. 0,5 %).',
          'Bei Hybriden die Bedingung prüfen: CO₂ ≤ 50 g/km oder E-Reichweite ≥ 80 km.',
          'Den Arbeitsweg-Zuschlag wählen: Pauschale 0,03 % oder Einzelbewertung 0,002 %.',
          'Eigene Zuzahlungen mindern den geldwerten Vorteil — Belege aufheben.',
          'Bei geringer Privatnutzung das Fahrtenbuch als Alternative durchrechnen.',
          'Bei Sonderfällen (Selbstständige, Umsatzsteuer) steuerlichen Rat einholen.',
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Den BLP zur Erstzulassung dokumentieren — auch bei Gebrauchtwagen',
        text: 'Für die 1-%-Regel zählt immer der inländische Bruttolistenpreis (BLP) zum Zeitpunkt der Erstzulassung — also der ursprüngliche Neupreis inklusive Sonderausstattung und Mehrwertsteuer, auf volle Hundert Euro abgerundet. Das gilt auch dann, wenn der Wagen gebraucht oder mit hohem Rabatt gekauft wurde: Der tatsächliche Kaufpreis spielt keine Rolle. Wer einen jungen Gebrauchten als Firmenwagen fährt, sollte den damaligen Listenpreis samt Ausstattung dokumentieren (etwa über die Fahrzeugpapiere oder eine Herstellerauskunft), weil das Finanzamt diesen Wert ansetzt. Werkseitig verbaute Sonderausstattung erhöht den BLP; nachträglich eingebautes Zubehör in der Regel nicht. Gerade bei einem E-Auto nahe der 100.000-€-Grenze ist die saubere Ermittlung des BLP entscheidend, weil schon wenige Euro über der Schwelle den Satz von 0,25 % auf 0,5 % verdoppeln. Im Zweifel hilft eine schriftliche Herstellerauskunft als Beleg gegenüber dem Finanzamt.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Keine Steuerberatung — Sonderfälle weichen ab',
        text: 'Dieser Rechner schätzt den geldwerten Vorteil und die ungefähre Steuerlast nach der 1-%-Regel und ersetzt keine steuerliche Beratung. Die Steuerlast wird hier vereinfacht nur mit dem persönlichen Grenzsteuersatz berechnet — Kirchensteuer und Solidaritätszuschlag kommen je nach Situation hinzu, und das tatsächliche Ergebnis hängt von der gesamten Veranlagung ab. Für Selbstständige und Unternehmer gelten zusätzlich umsatzsteuerliche Regeln und die Unterscheidung zwischen Betriebs- und Privatvermögen. Auch die Fahrtenbuchmethode, Zuzahlungen, Garagenkosten oder die Behandlung von Lademöglichkeiten beim E-Auto können das Bild verändern. Bei konkreten Fragen hilft eine Steuerberaterin oder ein Steuerberater.',
      },
    ],
    quellen: [
      {
        titel: '§ 6 Abs. 1 Nr. 4 EStG: Firmenwagenbesteuerung',
        url: 'https://www.gesetze-im-internet.de/estg/__6.html',
        hinweis: '1 % / 0,5 % / 0,25 %, E-Auto-Schwelle 100.000 € (seit 07/2025).',
      },
      {
        titel: '§ 8 EStG: geldwerter Vorteil & Arbeitsweg',
        url: 'https://www.gesetze-im-internet.de/estg/__8.html',
        hinweis: '0,03-%- bzw. 0,002-%-Zuschlag für den Arbeitsweg.',
      },
    ],
  },
  {
    slug: 'bremsweg-rechner',
    letzteAktualisierung: '2026-12-26',
    titel: 'Bremsweg-Rechner',
    beschreibung: 'Reaktionsweg, Bremsweg und Anhalteweg berechnen — wahlweise nach den Fahrschul-Faustformeln oder physikalisch mit Fahrbahnzustand und Reaktionszeit.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Bremsweg-Rechner — Anhalteweg & Reaktionsweg',
    metaDescription: 'Bremsweg, Reaktionsweg und Anhalteweg berechnen — mit den Fahrschul-Faustformeln für die Theorieprüfung oder physikalisch für Nässe, Schnee und Eis.',
    keywords: ['bremsweg berechnen', 'anhalteweg formel', 'reaktionsweg', 'gefahrenbremsung', 'bremsweg faustformel', 'bremsweg rechner', 'anhalteweg berechnen'],
    icon: '🛑',
    beispiel: '50 km/h nach Faustformel: 15 m Reaktion + 25 m Bremsweg = 40 m Anhalteweg. Physikalisch auf nasser Fahrbahn (6 m/s², 1 s Reaktion): 13,9 m + 16,1 m = 30 m.',
    faq: [
      {
        frage: 'Wie berechnet man den Bremsweg?',
        antwort: 'Mit der Faustformel Bremsweg = (Geschwindigkeit ÷ 10) × (Geschwindigkeit ÷ 10). Bei 50 km/h sind das (50 ÷ 10)² = 5 × 5 = 25 Meter, bei 100 km/h schon 100 Meter. Der Bremsweg wächst im Quadrat zur Geschwindigkeit — deshalb verlängert er sich bei doppeltem Tempo auf das Vierfache.',
      },
      {
        frage: 'Was ist der Unterschied zwischen Bremsweg und Anhalteweg?',
        antwort: 'Der Bremsweg ist nur die Strecke vom Betätigen der Bremse bis zum Stillstand. Der Anhalteweg umfasst zusätzlich den Reaktionsweg — die Strecke, die das Fahrzeug zurücklegt, während der Fahrer die Gefahr erkennt und den Fuß zur Bremse bewegt (etwa 1 Sekunde). Anhalteweg = Reaktionsweg + Bremsweg.',
      },
      {
        frage: 'Wie funktioniert die Gefahrenbremsung?',
        antwort: 'Bei einer Gefahrenbremsung (Vollbremsung) tritt man das Bremspedal so kräftig wie möglich durch. Der Bremsweg halbiert sich dadurch gegenüber einer normalen Bremsung: Formel Bremsweg ÷ 2. Bei 100 km/h sinkt der Bremsweg so von 100 auf 50 Meter. Moderne Autos mit ABS bleiben dabei lenkbar.',
      },
      {
        frage: 'Wie lang ist der Bremsweg bei Nässe oder Schnee?',
        antwort: `Der Rechner setzt bei Nässe das ${bwMal('nass')}-Fache des Bremswegs auf trockener Straße an, auf Schnee das ${bwMal('schnee')}-Fache und auf Eis das ${bwMal('eis')}-Fache. Bei 50 km/h und voller Bremsung sind das ${bw50('nass')} m bei Nässe, ${bw50('schnee')} m auf Schnee und ${bw50('eis')} m auf Eis, gegenüber ${bw50('trocken')} m auf trockener Fahrbahn. Die Faustformel für normales Bremsen ergibt ${faustformelWege(50).bremsNormal} m, für Schnee und Eis ist sie also zu kurz. Mit der Auswahl „Physikalisch“ rechnen Sie jedes Tempo nach. Wie stark ein Auto wirklich bremst, hängt auch von Reifen und Belag ab.`,
      },
      {
        frage: 'Was bedeutet die Regel „halber Tacho"?',
        antwort: `Der Sicherheitsabstand außerorts sollte in Metern etwa dem halben Tachowert entsprechen: bei 100 km/h also rund 50 Meter. Das sind bei jedem Tempo ${HALBER_TACHO_SEKUNDEN} Sekunden Fahrzeit, denn bei 100 km/h legt das Auto 27,8 Meter pro Sekunde zurück. Der Abstand reicht damit für den Reaktionsweg von etwa einer Sekunde und lässt eine Reserve, falls der Vordermann stärker bremst. Innerorts gilt als grober Richtwert mindestens der Reaktionsweg als Abstand zum Vordermann.`,
      },
      {
        frage: 'Sind die Faustformeln exakt?',
        antwort: 'Nein, sie sind bewusst vereinfachte Merkhilfen für die Theorieprüfung. Der reale Bremsweg hängt von Fahrbahnzustand, Reifen, Bremsen, Beladung, Gefälle und der individuellen Reaktionszeit ab. Die Formeln vermitteln aber sehr gut das Gefühl dafür, wie stark die Geschwindigkeit den Anhalteweg bestimmt.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Reaktionsweg, Bremsweg, Anhalteweg — was bei einer Gefahr passiert',
        html: `<p>Wenn vor Ihnen plötzlich ein Kind auf die Straße läuft, vergeht bis zum Stillstand mehr, als man denkt. Der Ablauf zerfällt in drei Abschnitte. Zuerst der <strong>Reaktionsweg</strong>: die Strecke, die das Auto zurücklegt, während Sie die Gefahr <em>erkennen</em> und den Fuß vom Gas auf die Bremse bewegen. Das dauert beim aufmerksamen Fahrer rund eine Sekunde — bei 50 km/h sind das schon 15 Meter, in denen das Auto noch ungebremst weiterfährt.</p><p>Dann folgt der <strong>Bremsweg</strong>: die Strecke vom ersten Bremsdruck bis zum völligen Stillstand. Beide zusammen ergeben den <strong>Anhalteweg</strong> — die gesamte Strecke von der Gefahrenerkennung bis zum Stehen. Genau diese Summe entscheidet, ob das Auto rechtzeitig zum Stehen kommt oder ob es zum Unfall kommt. Der Bremsweg-Rechner zeigt alle drei Größen plus die verkürzte <strong>Gefahrenbremsung</strong>, damit Sie ein Gefühl für die echten Distanzen bekommen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 50 km/h innerorts',
        schritte: [
          { label: 'Reaktionsweg', formel: '(50 ÷ 10) × 3', ergebnis: '15 m' },
          { label: 'Bremsweg (normal)', formel: '(50 ÷ 10)² = 5 × 5', ergebnis: '25 m' },
          { label: 'Anhalteweg (normal)', formel: '15 m + 25 m', ergebnis: '40 m' },
          { label: 'Anhalteweg (Gefahrenbremsung)', formel: '15 m + 12,5 m', ergebnis: '27,5 m' },
        ],
        fazit: 'Bei Tempo 50 innerorts braucht ein Auto rund 40 Meter, bis es steht — bei einer Vollbremsung immer noch 27,5 Meter. Der volle Anhalteweg entspricht rund zehn Pkw-Längen. Allein der Reaktionsweg von 15 Metern zeigt, warum schon eine Sekunde Unaufmerksamkeit über einen Unfall entscheiden kann. Wer innerorts 60 statt 50 fährt, verlängert den Anhalteweg bereits deutlich, weil der Bremsweg im Quadrat mitwächst. Umgekehrt zeigt die Rechnung, warum Tempo-30-Zonen vor Schulen und Kindergärten so wirksam sind: Bei 30 km/h steht das Auto schon nach 18 Metern, während es bei 50 km/h an derselben Stelle noch mit voller Wucht unterwegs wäre. Genau in diesem Bereich zwischen Reaktion und Stillstand entscheidet sich, ob eine Situation glimpflich ausgeht.',
      },
      {
        typ: 'tabelle',
        titel: 'Wege nach Geschwindigkeit',
        kopf: ['Tempo', 'Reaktionsweg', 'Bremsweg', 'Anhalteweg'],
        zeilen: [
          ['30 km/h', '9 m', '9 m', '18 m'],
          ['50 km/h', '15 m', '25 m', '40 m'],
          ['70 km/h', '21 m', '49 m', '70 m'],
          ['100 km/h', '30 m', '100 m', '130 m'],
          ['120 km/h', '36 m', '144 m', '180 m'],
          ['200 km/h', '60 m', '400 m', '460 m'],
        ],
        fussnote: `Berechnet mit den Faustformeln für trockene Fahrbahn und gute Reifen. Man erkennt gut, wie der Bremsweg im Vergleich zum Reaktionsweg davonzieht: Bei 30 km/h sind beide noch gleich (9 m), bei 200 km/h ist der Bremsweg (400 m) fast siebenmal so lang wie der Reaktionsweg (60 m). Ein Blick auf die Sprünge lohnt sich: Von 100 auf 120 km/h wächst der Anhalteweg um 50 Meter, von 120 auf 200 km/h sogar um 280 Meter. Auf Schnee und Eis reichen diese Werte nicht: Dort ist der Bremsweg rund ${bwMal('schnee')}- bis ${bwMal('eis')}-mal so lang wie bei voller Bremsung auf trockener Straße.`,
      },
      {
        typ: 'text',
        titel: 'Warum der Bremsweg im Quadrat wächst',
        html: `<p>Der wichtigste Merksatz zum Bremsweg lautet: <strong>Doppelte Geschwindigkeit bedeutet vierfachen Bremsweg</strong> — nicht doppelten. Der Grund liegt in der Physik. Die Bewegungsenergie eines Fahrzeugs steigt mit dem Quadrat der Geschwindigkeit, und genau diese Energie muss die Bremse in Wärme umwandeln. Doppelt so schnell heißt viermal so viel Energie, also viermal so langer Bremsweg.</p><p>In der Faustformel steckt das im „hoch zwei": (v ÷ 10)². Von 50 auf 100 km/h steigt der Bremsweg von 25 auf 100 Meter — eine Vervierfachung. Der <strong>Reaktionsweg</strong> dagegen wächst nur <em>linear</em>, weil er allein von der Zeit abhängt, die der Fahrer zum Reagieren braucht: Bei doppeltem Tempo legt das Auto in derselben Reaktionssekunde die doppelte Strecke zurück, nicht die vierfache. Dieser Unterschied — linear beim Reagieren, quadratisch beim Bremsen — erklärt, warum schon wenig mehr Tempo den Anhalteweg überproportional verlängert.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Gefahrenbremsung bei 100 km/h',
        schritte: [
          { label: 'Reaktionsweg', formel: '(100 ÷ 10) × 3', ergebnis: '30 m' },
          { label: 'Bremsweg (normal)', formel: '(100 ÷ 10)²', ergebnis: '100 m' },
          { label: 'Bremsweg (Gefahrenbremsung)', formel: '100 ÷ 2', ergebnis: '50 m' },
          { label: 'Anhalteweg (Gefahrenbremsung)', formel: '30 m + 50 m', ergebnis: '80 m' },
        ],
        fazit: 'Bei 100 km/h auf der Landstraße beträgt der normale Anhalteweg 130 Meter. Eine beherzte Vollbremsung halbiert den Bremsweg von 100 auf 50 Meter und verkürzt den Anhalteweg auf 80 Meter — ein Gewinn von 50 Metern, der über Leben und Tod entscheiden kann. Wichtig: Der Reaktionsweg von 30 Metern bleibt gleich, denn die Gefahrenbremsung wirkt erst, nachdem der Fuß auf der Bremse ist. Bei modernen Autos mit ABS bleibt das Fahrzeug trotz Vollbremsung lenkbar, sodass man einem Hindernis notfalls ausweichen kann, statt die Räder zu blockieren. Im Ernstfall gilt deshalb: das Bremspedal ohne Zögern voll durchtreten und getreten halten — viele Fahrer bremsen aus Angst zu zaghaft und verschenken genau die Meter, auf die es ankommt.',
      },
      {
        typ: 'tabelle',
        titel: 'Formel-Übersicht für die Theorieprüfung',
        kopf: ['Größe', 'Faustformel', 'Beispiel bei 50 km/h'],
        zeilen: [
          ['Reaktionsweg', '(v ÷ 10) × 3', '15 m'],
          ['Bremsweg (normal)', '(v ÷ 10) × (v ÷ 10)', '25 m'],
          ['Bremsweg (Gefahr)', 'Bremsweg ÷ 2', '12,5 m'],
          ['Anhalteweg (normal)', 'Reaktionsweg + Bremsweg', '40 m'],
          ['Anhalteweg (Gefahr)', 'Reaktionsweg + Bremsweg ÷ 2', '27,5 m'],
        ],
        fussnote: 'Diese fünf Formeln decken alle Bremsweg-Aufgaben der Theorieprüfung ab. Das „v" steht für die Geschwindigkeit in km/h. Praktischer Merktrick: Zuerst v ÷ 10 rechnen (bei 50 also 5), dann diese Zahl für den Reaktionsweg mit 3 multiplizieren und für den Bremsweg mit sich selbst. Wer diese beiden Schritte beherrscht, hat alle Varianten im Griff. In der Prüfung wird gern nach der Gefahrenbremsung gefragt — dann einfach den normalen Bremsweg ausrechnen und halbieren. Und der beliebteste Merksatz zum Ankreuzen lautet: Bei doppelter Geschwindigkeit vervierfacht sich der Bremsweg, während sich der Reaktionsweg nur verdoppelt.',
      },
      {
        typ: 'statistik',
        titel: 'Geschwindigkeit & Abstand in Zahlen',
        werte: [
          { label: 'Reaktionszeit (aufmerksam)', wert: '≈ 1 Sek', hinweis: 'entspricht bei 50 km/h rund 15 m Reaktionsweg' },
          { label: 'Sicherheitsabstand außerorts', wert: 'halber Tacho', hinweis: `bei 100 km/h rund 50 m, bei jedem Tempo ${HALBER_TACHO_SEKUNDEN} Sekunden Fahrzeit` },
          { label: 'Anhalteweg bei 50 km/h', wert: '40 m', hinweis: 'rund zehn Pkw-Längen' },
          { label: 'Bremsweg-Faktor bei 2× Tempo', wert: '4×', hinweis: 'der Bremsweg wächst im Quadrat, der Reaktionsweg nur linear' },
          { label: 'Bremsweg auf Schnee und Eis', wert: `${bwMal('schnee')}× und ${bwMal('eis')}×`, hinweis: 'gegenüber trockener Fahrbahn bei voller Bremsung, wie im Rechner angesetzt' },
          { label: 'Ungebremste Strecke pro Extra-Sekunde bei 100 km/h', wert: '≈ 28 m', hinweis: 'so viel legt das Auto pro Sekunde Reaktionsverzögerung zurück' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Nässe, Schnee und schlechte Reifen',
        text: `Die Faustformeln gelten für eine trockene Fahrbahn und gute Reifen — beides ist längst nicht immer gegeben. Bei nasser Straße verlängert sich der Bremsweg spürbar, weil die Reifen weniger Grip haben und Aquaplaning drohen kann. Bei Schnee und Eis wird es dramatisch: Der Rechner setzt auf Schnee das ${bwMal('schnee')}-Fache und auf Eis das ${bwMal('eis')}-Fache des Bremswegs auf trockener Straße an. Auch abgefahrene Reifen mit zu geringer Profiltiefe, eine hohe Beladung, ein Gefälle, verschlissene Bremsen und eine verlängerte Reaktionszeit durch Müdigkeit, Ablenkung oder Alkohol verschlechtern die Werte erheblich — oft mehrere Faktoren gleichzeitig. Die Faustformeln bilden das nicht ab. Für Nässe, Schnee und Eis wählen Sie im Rechner die Ansicht „Physikalisch“. Passen Sie Geschwindigkeit und Sicherheitsabstand an die tatsächlichen Verhältnisse an; im Zweifel gilt: langsamer fahren und mehr Abstand halten.`,
      },
      {
        typ: 'text',
        titel: 'Die Reaktionszeit im Detail',
        html: `<p>Der Reaktionsweg beruht auf der Annahme einer <strong>Reaktionszeit von rund einer Sekunde</strong>. Das ist ein guter Wert für einen ausgeruhten, aufmerksamen Fahrer bei Tag. Tatsächlich setzt sich diese Sekunde aus mehreren Phasen zusammen: die Gefahr wahrnehmen, sie als gefährlich erkennen, die Entscheidung zum Bremsen treffen und schließlich den Fuß vom Gas auf die Bremse bewegen. Im Rechner können Sie sie unter „Physikalisch“ selbst einstellen.</p><p>Unter schlechteren Bedingungen wird diese Zeit deutlich länger — und mit ihr der Reaktionsweg. <strong>Müdigkeit</strong>, <strong>Ablenkung</strong> (etwa durch das Handy), <strong>Alkohol</strong> oder bestimmte <strong>Medikamente</strong> können die Reaktionszeit auf zwei Sekunden und mehr verlängern. Bei 100 km/h bedeutet jede zusätzliche Sekunde weitere rund 28 Meter ungebremste Fahrt. Das zeigt, warum Ablenkung am Steuer so gefährlich ist: Sie verlängert nicht den Bremsweg, sondern den Reaktionsweg — und der beginnt, bevor überhaupt gebremst wird. Wer die Bußgeldfolgen von Handy am Steuer oder Tempoverstößen wissen will, findet sie im <a href="/auto/bussgeldrechner">Bußgeldrechner</a>.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Sicher unterwegs',
        punkte: [
          'Geschwindigkeit an Straße, Wetter und Sicht anpassen — nicht nur ans erlaubte Tempo, sondern an die tatsächlichen Bedingungen',
          'Sicherheitsabstand halten: außerorts etwa halber Tacho in Metern, innerorts mindestens den Reaktionsweg',
          'Vorausschauend fahren und Gefahren früh erkennen — je früher man reagiert, desto kürzer der zurückgelegte Reaktionsweg',
          'Reifen (Profiltiefe, Luftdruck) und Bremsen regelmäßig prüfen, im Winter auf Winterreifen wechseln',
          'Bei Nässe, Schnee, Nebel oder Dunkelheit deutlich langsamer fahren und den Abstand vergrößern',
          'Nicht ablenken lassen — Handy weg, ausgeruht fahren und im Ernstfall entschlossen voll bremsen',
        ],
      },
      {
        typ: 'text',
        titel: 'Grenzen der Faustformel',
        html: `<p>So praktisch die Faustformeln für die Theorieprüfung sind — sie bleiben <strong>vereinfachte Merkhilfen</strong>, keine exakte Physik. Sie unterstellen eine feste Reaktionszeit von einer Sekunde und eine eher sanfte Bremsung mit ${eur(FAUSTFORMEL_A_NORMAL, 1)} m/s². Eine Vollbremsung auf trockener Straße ist mit rund ${bwA('trocken')} m/s² etwa doppelt so stark. Die Realität weicht in beide Richtungen ab: Ein modernes Auto mit guten Reifen und Bremsen kann kürzer zum Stehen kommen, auf Schnee oder Eis braucht jedes Auto deutlich länger.</p><p>Faktoren wie <strong>Fahrbahnbelag</strong>, <strong>Reifenmischung und Profiltiefe</strong>, <strong>Gefälle</strong>, <strong>Beladung</strong>, <strong>Bremsentemperatur</strong> und der individuelle Fahrer erfasst die Formel nicht. Deshalb sollte man die berechneten Werte nie als Garantie lesen, sondern als groben Rahmen — und im Zweifel großzügiger kalkulieren. Der eigentliche Wert der Formeln liegt nicht in der Nachkomma-Genauigkeit, sondern im Verständnis für die Größenordnungen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Im Zweifel Fuß vom Gas',
        html: `<p>Die Bremsweg-Formeln haben einen Zweck, der über die Prüfung hinausgeht: Sie <strong>schärfen das Gefühl dafür, wie stark das Tempo den Anhalteweg bestimmt</strong>. Wer einmal verinnerlicht hat, dass aus 50 km/h ein Anhalteweg von 40 Metern wird und aus 100 km/h gleich 130 Meter, fährt aufmerksamer — besonders dort, wo mit Fußgängern, Kindern oder Radfahrern zu rechnen ist.</p><p>Als Merkregeln bleiben: <strong>Reaktionsweg mal drei</strong>, <strong>Bremsweg im Quadrat</strong>, <strong>doppeltes Tempo gleich vierfacher Bremsweg</strong>. Und die wichtigste Konsequenz daraus: Bei schlechter Sicht, nasser oder verschneiter Fahrbahn und im Zweifel immer den Fuß vom Gas. Ein paar km/h weniger verkürzen den Anhalteweg überproportional — und genau diese Meter entscheiden im Ernstfall. Wie weit man mit einer Tankfüllung oder Akkuladung überhaupt kommt, zeigt der <a href="/auto/reichweiten-rechner">Reichweiten-Rechner</a>.</p>`,
      },
    ],
    quellen: [
      { titel: 'ADAC / TÜV NORD — Brems- und Anhalteweg (Faustformeln)', hinweis: 'Reaktionsweg = (v÷10)×3; Bremsweg = (v÷10)²; Gefahrenbremsung halbiert den Bremsweg; Anhalteweg = Reaktions- + Bremsweg. Vereinfachte Merkhilfen, keine exakten Werte.' },
      { titel: 'Bremsverzögerung nach Fahrbahnzustand', url: 'https://www.rechner.club/weg-zeit-geschwindigkeit/bremsweg-berechnen', hinweis: `Übliche Bereiche: 7 bis 9 m/s² trocken, 5 bis 7 bei Regen, 1 bis 3 auf Schnee und Eis. Der Rechner nimmt ${FAHRBAHNEN.map((f) => eur(f.a, 1)).join(' / ')} m/s² für trocken, nass, Schnee und Eis.` },
    ],
  },
  {
    slug: 'reifengroesse-rechner',
    letzteAktualisierung: '2026-12-23',
    titel: 'Reifengrößen-Rechner',
    beschreibung: 'Reifenbezeichnung entschlüsseln: Außendurchmesser, Abrollumfang und Tacho-Abweichung beim Wechsel auf eine andere Größe berechnen.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Reifengrößen-Rechner — Abrollumfang & Tacho',
    metaDescription: 'Reifengröße wie 205/55 R16 entschlüsseln: Außendurchmesser, Abrollumfang und Tacho-Abweichung beim Reifenwechsel berechnen. Kostenlos.',
    keywords: ['reifengröße berechnen', 'abrollumfang', 'tachoabweichung reifen', 'reifen umrechnen', '205 55 r16 bedeutung', 'reifengrößen rechner', 'reifen außendurchmesser'],
    icon: '🛞',
    beispiel: '205/55 R16: Flanke 112,75 mm, Außendurchmesser 631,9 mm, Abrollumfang ≈ 1.926 mm.',
    faq: [
      {
        frage: 'Was bedeutet 205/55 R16?',
        antwort: '205 ist die Reifenbreite in Millimetern, 55 der Querschnitt in Prozent der Breite (die Flanke ist also 55 % von 205 mm = 112,75 mm hoch), R steht für Radialbauweise und 16 für den Felgendurchmesser in Zoll. Oft folgen noch Last- und Geschwindigkeitsindex, etwa 91V — 91 für die Tragfähigkeit, V für bis zu 240 km/h.',
      },
      {
        frage: 'Wie berechnet man den Abrollumfang?',
        antwort: 'Zuerst den Außendurchmesser: Zoll × 25,4 + 2 × Flankenhöhe, wobei die Flankenhöhe = Breite × Querschnitt ÷ 100 ist. Bei 205/55 R16 sind das 16 × 25,4 + 2 × 112,75 = 631,9 mm. Der geometrische Umfang ist π × Durchmesser ≈ 1.985 mm; der dynamische Abrollumfang liegt durch das Einwalken unter Last rund 3 % darunter, also etwa 1.926 mm.',
      },
      {
        frage: 'Wie viel Abweichung ist beim Reifenwechsel erlaubt?',
        antwort: 'Als technische Faustregel gilt eine Abweichung des Abrollumfangs von höchstens rund ±2 %. Verbindlich ist aber allein, ob die Größe im Fahrzeugschein/CoC eingetragen ist oder eine Reifenfreigabe bzw. ABE vorliegt. Ist das nicht der Fall, muss die Größe bei TÜV oder DEKRA eingetragen werden — sonst drohen Probleme mit Betriebserlaubnis und Versicherung.',
      },
      {
        frage: 'Warum zeigt der Tacho nach dem Reifenwechsel falsch an?',
        antwort: 'Ein größerer Außendurchmesser legt pro Radumdrehung mehr Strecke zurück — der Tacho zählt aber Umdrehungen und zeigt dadurch weniger an, als Sie real fahren. Das ist unzulässig, weil der Tacho nie zu wenig anzeigen darf. Ein kleinerer Reifen lässt den Tacho dagegen mehr anzeigen (vorauseilen), was erlaubt ist. Gesetzlich zulässig sind höchstens +10 % + 4 km/h Voreilung.',
      },
      {
        frage: 'Was ist der Unterschied zwischen breiten und schmalen Reifen?',
        antwort: 'Breitere Reifen bieten auf trockener Straße mehr Grip und Seitenhalt, verbrauchen aber tendenziell mehr, sind anfälliger für Aquaplaning und oft teurer. Schmalere Reifen rollen leichter, verdrängen Wasser besser und bieten im Winter mehr Traktion im Schnee — deshalb sind Winterreifen häufig eine Nummer schmaler eingetragen.',
      },
      {
        frage: 'Ersetzt der Rechner eine Reifenfreigabe?',
        antwort: 'Nein. Der Rechner liefert technische Näherungswerte zu Durchmesser, Abrollumfang und Tacho-Abweichung, aber keine Zulassung. Ob eine Größe an Ihrem Fahrzeug erlaubt ist, entscheidet der Fahrzeugschein/CoC oder eine Reifenfreigabe/ABE. Zusätzlich müssen Freigängigkeit, Felgenmaulweite und Einpresstiefe passen. Im Zweifel klärt das ein Fachbetrieb oder die Prüforganisation.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Die Reifenbezeichnung entschlüsselt',
        html: `<p>Auf jeder Reifenflanke steht eine Kombination wie <strong>205/55 R16 91V</strong> — und jede Angabe hat eine feste Bedeutung. Die <strong>205</strong> ist die Reifenbreite in Millimetern, gemessen von Flanke zu Flanke. Die <strong>55</strong> ist der Querschnitt (das Höhen-Breiten-Verhältnis) in Prozent: Die Flanke ist 55 % der Breite hoch, hier also 112,75 mm. Ein niedrigerer Querschnitt bedeutet eine flachere, sportlichere Flanke.</p><p>Das <strong>R</strong> steht für die <strong>Radialbauweise</strong>, die bei modernen Pkw-Reifen Standard ist. Die <strong>16</strong> ist der Felgendurchmesser in Zoll — der Reifen passt also auf eine 16-Zoll-Felge. Häufig folgen noch zwei Angaben: der <strong>Lastindex</strong> (hier 91, steht für die maximale Tragfähigkeit je Reifen) und der <strong>Geschwindigkeitsindex</strong> als Buchstabe (V für bis zu 240 km/h). Wer diese Systematik einmal verstanden hat, liest jede Reifengröße mühelos — und erkennt sofort, worin sich zwei Größen unterscheiden.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Reifenbezeichnung Teil für Teil (Beispiel 205/55 R16 91V)',
        kopf: ['Angabe', 'Bedeutung', 'Beispielwert'],
        zeilen: [
          ['205', 'Reifenbreite in Millimetern', '205 mm'],
          ['55', 'Querschnitt (Flankenhöhe in % der Breite)', '55 % → 112,75 mm'],
          ['R', 'Bauart: Radialreifen', 'Radial'],
          ['16', 'Felgendurchmesser in Zoll', '16 Zoll = 406,4 mm'],
          ['91', 'Lastindex (Tragfähigkeit je Reifen)', '91 → 615 kg'],
          ['V', 'Geschwindigkeitsindex', 'V → bis 240 km/h'],
        ],
        fussnote: 'Last- und Geschwindigkeitsindex müssen mindestens den Vorgaben im Fahrzeugschein entsprechen — ein niedrigerer Index ist nicht zulässig, ein höherer erlaubt. Der Lastindex 91 steht laut ETRTO-Tabelle für 615 kg pro Reifen; der Geschwindigkeitsindex V für 240 km/h. Beide Werte finden sich in den Fahrzeugpapieren und auf der Reifenflanke. Weitere gängige Geschwindigkeitsindizes sind T (190 km/h), H (210 km/h) und W (270 km/h) — bei Winterreifen darf der Index niedriger sein als im Schein, wenn ein Aufkleber im Sichtfeld an die reduzierte Höchstgeschwindigkeit erinnert.',
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Außendurchmesser von 205/55 R16',
        schritte: [
          { label: 'Flankenhöhe', formel: '205 × 55 ÷ 100', ergebnis: '112,75 mm' },
          { label: 'Felgendurchmesser', formel: '16 × 25,4', ergebnis: '406,4 mm' },
          { label: 'Außendurchmesser', formel: '406,4 + 2 × 112,75', ergebnis: '631,9 mm' },
          { label: 'Abrollumfang (dynamisch)', formel: 'π × 631,9 × 0,97', ergebnis: '≈ 1.926 mm' },
        ],
        fazit: 'Der Reifen 205/55 R16 hat einen Außendurchmesser von 631,9 mm. Der geometrische Umfang beträgt π × 631,9 ≈ 1.985 mm; weil der Reifen unter Last leicht einwalkt, liegt der reale Abrollumfang mit dem Faktor 0,97 rund 3 % niedriger, also bei etwa 1.926 mm. Genau dieser Abrollumfang ist die Grundlage für die Tacho- und Kilometerzähler-Kalibrierung. Ändert er sich beim Reifenwechsel, weichen Tacho und Kilometerstand entsprechend ab. Ein Rechenbeispiel dazu: Bei einem Abrollumfang von 1.926 mm dreht sich das Rad auf einem Kilometer rund 519 Mal. Wächst der Umfang durch einen größeren Reifen, sinkt die Zahl der Umdrehungen pro Kilometer — und weil das Steuergerät weiter mit dem alten Wert rechnet, zeigt der Kilometerzähler nach einer echten Fahrt von 100 km etwas weniger an, als tatsächlich gefahren wurde.',
      },
      {
        typ: 'text',
        titel: 'Abrollumfang vs. geometrischer Umfang',
        html: `<p>Man muss zwei Umfänge unterscheiden. Der <strong>geometrische Umfang</strong> ist die reine Kreisrechnung: π × Außendurchmesser. Der <strong>dynamische Abrollumfang</strong> ist die Strecke, die der Reifen tatsächlich pro Umdrehung auf der Straße zurücklegt — und die ist etwas kürzer. Der Grund ist das <strong>Einwalken</strong>: Unter dem Gewicht des Fahrzeugs wird der Reifen im Aufstandsbereich leicht plattgedrückt, sein wirksamer Radius sinkt. Als Näherung rechnet man mit rund <strong>3 % weniger</strong> (Faktor 0,97).</p><p>Dieser Abrollumfang ist die Bezugsgröße für <strong>Tacho, Kilometerzähler und ABS</strong>. Das Steuergerät zählt die Radumdrehungen und rechnet sie über den hinterlegten Abrollumfang in Geschwindigkeit und Strecke um. Ändert ein anderer Reifen den Abrollumfang, ohne dass das System neu kalibriert wird, weichen Tacho- und Kilometeranzeige ab. Deshalb ist der Abrollumfang — nicht die Breite oder der Zollwert allein — die entscheidende Größe beim Reifenwechsel.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Wechsel 205/55 R16 → 215/55 R16',
        schritte: [
          { label: 'Durchmesser alt (205/55 R16)', formel: '16 × 25,4 + 2 × 112,75', ergebnis: '631,9 mm' },
          { label: 'Durchmesser neu (215/55 R16)', formel: '16 × 25,4 + 2 × 118,25', ergebnis: '642,9 mm' },
          { label: 'Abweichung', formel: '(642,9 ÷ 631,9 − 1) × 100', ergebnis: '+1,7 %' },
          { label: 'Tacho bei real 100 km/h', formel: '100 × 631,9 ÷ 642,9', ergebnis: '≈ 98,3 km/h' },
        ],
        fazit: 'Von 205 auf 215 mm Breite bei gleichem Querschnitt (55 %) und Zoll (16) wächst der Durchmesser um 1,7 % auf 642,9 mm. Das liegt zwar innerhalb der ±2-%-Faustregel, hat aber einen kritischen Effekt: Der größere Reifen lässt den Tacho <em>nacheilen</em> — bei real 100 km/h zeigt er nur noch rund 98,3 km/h an. Das ist unzulässig, weil der Tacho nie weniger anzeigen darf als die reale Geschwindigkeit. Solche Größen brauchen zwingend eine Eintragung oder Freigabe, auch wenn die reine Prozentabweichung klein wirkt. Umgekehrt gilt: Ein etwas kleinerer Reifen als das Original lässt den Tacho vorauseilen — er zeigt dann mehr an, als man real fährt. Das ist erlaubt, solange die Voreilung im gesetzlichen Rahmen bleibt, und ist der Grund, warum viele Winterreifen bewusst eine Nummer kleiner gewählt werden dürfen, ohne dass der Tacho zum Problem wird.',
      },
      {
        typ: 'tabelle',
        titel: 'Größenvergleich zur Referenz 205/55 R16',
        kopf: ['Größe', 'Außendurchmesser', 'Abweichung'],
        zeilen: [
          ['195/65 R15', '634,5 mm', '+0,4 %'],
          ['205/55 R16 (Referenz)', '631,9 mm', '0,0 %'],
          ['225/45 R17', '634,3 mm', '+0,4 %'],
          ['215/55 R16', '642,9 mm', '+1,7 %'],
          ['225/50 R17', '656,8 mm', '+3,9 %'],
          ['235/45 R18', '668,7 mm', '+5,8 %'],
        ],
        fussnote: 'Die ersten Größen liegen mit unter ±0,5 % sehr nah an der Referenz — das ist der Sinn hinter dem „Plus-Sizing", bei dem man auf eine größere Felge mit flacherem Querschnitt wechselt und den Außendurchmesser nahezu konstant hält. Die letzten beiden Zeilen zeigen dagegen deutliche Abweichungen von fast 4 bzw. 6 %: Solche Größen ändern den Abrollumfang spürbar und sind ohne Eintragung tabu. Man erkennt außerdem die Grundregel des Plus-Sizings: Steigt der Zollwert um eins, muss der Querschnitt um rund zehn Prozentpunkte sinken (etwa von 55 auf 45), damit der Außendurchmesser gleich bleibt. Wer nur die Felge größer wählt, ohne den Querschnitt anzupassen, landet schnell weit außerhalb der Toleranz.',
      },
      {
        typ: 'statistik',
        titel: 'Reifenmaße in Zahlen',
        werte: [
          { label: '1 Zoll', wert: '25,4 mm', hinweis: 'Umrechnung des Felgendurchmessers' },
          { label: 'Einwalk-Faktor', wert: '0,97', hinweis: 'dynamischer Abrollumfang ≈ 3 % unter dem geometrischen' },
          { label: 'Technische Toleranz', wert: '≈ ±2 %', hinweis: 'Faustregel für den Abrollumfang beim Reifenwechsel' },
          { label: 'Zulässige Tacho-Voreilung', wert: '+10 % + 4 km/h', hinweis: 'Tacho darf mehr, aber nie weniger anzeigen' },
          { label: 'Mindest-Profiltiefe (gesetzlich)', wert: '1,6 mm', hinweis: 'empfohlen: Sommer ab 3 mm, Winter ab 4 mm wechseln' },
        ],
      },
      {
        typ: 'vergleich',
        titel: 'Breiter vs. schmaler Reifen',
        spalteA: 'Breiter Reifen',
        spalteB: 'Schmaler Reifen',
        zeilen: [
          { kriterium: 'Grip (trocken)', a: 'höher, mehr Seitenhalt', b: 'geringer' },
          { kriterium: 'Aquaplaning', a: 'anfälliger', b: 'weniger anfällig' },
          { kriterium: 'Traktion im Schnee', a: 'schlechter', b: 'besser (drückt sich durch)' },
          { kriterium: 'Rollwiderstand / Verbrauch', a: 'höher', b: 'niedriger' },
          { kriterium: 'Komfort & Geräusch', a: 'sportlicher, oft lauter', b: 'komfortabler, leiser' },
          { kriterium: 'Preis', a: 'meist teurer', b: 'meist günstiger' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'warnung',
        titel: 'Zulassung & Tacho — verbindlich ist der Fahrzeugschein',
        text: 'Der Rechner liefert technische Näherungswerte, aber keine Zulassung. Verbindlich ist allein, ob die Reifengröße im Fahrzeugschein (Teil I der Zulassungsbescheinigung) bzw. im CoC-Dokument eingetragen ist oder eine gültige Reifenfreigabe bzw. Allgemeine Betriebserlaubnis (ABE) vorliegt. Ist die Größe nicht abgedeckt, muss sie vor der Nutzung bei TÜV oder DEKRA eingetragen werden. Besonders wichtig ist die Tacho-Regel: Der Tacho darf nie weniger anzeigen als die reale Geschwindigkeit — zulässig ist nur eine Voreilung von höchstens 10 Prozent plus 4 km/h. Ein größerer Reifen lässt den Tacho nacheilen und ist damit unzulässig, selbst wenn die Prozentabweichung klein erscheint. Eine falsche oder nicht freigegebene Größe kann die Betriebserlaubnis erlöschen lassen und den Versicherungsschutz gefährden. Freigängigkeit im Radkasten, Felgenmaulweite und Einpresstiefe (ET) sind zusätzlich zu prüfen und vom reinen Größenvergleich nicht abgedeckt. Alle Angaben ohne Gewähr.',
      },
      {
        typ: 'text',
        titel: 'Toleranz in der Praxis',
        html: `<p>In der Praxis hat sich als technische Faustregel eine Abweichung des <strong>Abrollumfangs von höchstens rund ±2 %</strong> etabliert. Innerhalb dieses Bereichs bleiben Tacho-Fehler und Auswirkungen auf Fahrwerk und Kraftübertragung klein. Sie ersetzt aber keine rechtliche Freigabe — die kommt immer aus dem Fahrzeugschein oder einer Reifenfreigabe.</p><p>Neben dem Durchmesser sind beim Wechsel weitere Maße entscheidend, die der reine Größenrechner nicht erfasst. Die <strong>Freigängigkeit</strong> im Radkasten muss auch bei vollem Lenkeinschlag und Einfedern gewährleistet sein — ein breiterer Reifen kann sonst schleifen. Die <strong>Felgenmaulweite</strong> muss zur Reifenbreite passen, und die <strong>Einpresstiefe (ET)</strong> bestimmt, wie weit das Rad nach außen steht. Auch Last- und Geschwindigkeitsindex dürfen die Vorgaben des Fahrzeugscheins nicht unterschreiten. Wer eine abweichende Größe fahren will, sollte diese Punkte gemeinsam mit einem Fachbetrieb oder der Prüforganisation abklären.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Vor dem Reifenwechsel prüfen',
        punkte: [
          'Fahrzeugschein/CoC prüfen: Ist die gewünschte Größe dort eingetragen und für die Jahreszeit passend?',
          'Falls nicht: Reifenfreigabe oder ABE des Herstellers suchen, sonst Eintragung bei TÜV/DEKRA einplanen',
          'Durchmesser-/Abrollumfang-Abweichung mit dem Rechner prüfen — Faustregel höchstens rund ±2 %',
          'Tacho-Regel beachten: Ein größerer Reifen darf den Tacho nicht nacheilen lassen (nie zu wenig anzeigen)',
          'Last- und Geschwindigkeitsindex mindestens so hoch wie im Fahrzeugschein wählen, niedriger ist unzulässig',
          'Freigängigkeit im Radkasten, Felgenmaulweite und Einpresstiefe prüfen — im Zweifel den Fachbetrieb fragen',
        ],
      },
      {
        typ: 'text',
        titel: 'Sommer, Winter und unterschiedliche Größen',
        html: `<p>Viele Fahrzeuge haben im Fahrzeugschein <strong>mehrere Reifengrößen</strong> eingetragen — oft eine breitere für den Sommer und eine schmalere für den Winter. Das ist kein Zufall: <strong>Winterreifen</strong> werden häufig eine Nummer schmaler gefahren, weil ein schmalerer Reifen sich bei Schnee besser durch die Fahrbahn drückt und dadurch mehr Traktion aufbaut. Ein 195er-Winterreifen kann auf Schnee überlegen sein, wo ein breiter 225er nur aufschwimmt.</p><p>Achten Sie im Winter zusätzlich auf die Kennzeichnung: Das <strong>Alpine-Symbol</strong> (Berg mit Schneeflocke, „3PMSF") ist seit der Winterreifenpflicht maßgeblich; die alte <strong>M+S</strong>-Kennung allein reicht bei neuen Reifen nicht mehr aus. Prüfen Sie vor dem Kauf, welche der eingetragenen Größen zur Jahreszeit passt — und dass Sommer- wie Winterausführung jeweils im Fahrzeugschein stehen oder freigegeben sind. Wie stark unterschiedliche Reifen den Verbrauch beeinflussen, lässt sich grob mit dem <a href="/auto/spritkosten-rechner">Spritkosten-Rechner</a> gegenrechnen.</p>`,
      },
      {
        typ: 'text',
        titel: 'Der Rechner zeigt die Technik, der Schein entscheidet',
        html: `<p>Der Reifengrößen-Rechner ist ein <strong>technisches Werkzeug</strong>: Er entschlüsselt die Bezeichnung, berechnet Durchmesser und Abrollumfang und zeigt, wie stark eine andere Größe abweicht und den Tacho verstellt. Damit lässt sich vor dem Kauf schnell einschätzen, ob eine Wunschgröße überhaupt in die Nähe der Originalbereifung kommt oder weit daneben liegt.</p><p>Die <strong>rechtliche Freigabe</strong> ersetzt er aber nicht. Ob eine Größe an Ihrem Auto erlaubt ist, steht im Fahrzeugschein/CoC oder ergibt sich aus einer Reifenfreigabe bzw. ABE — und praktische Punkte wie Freigängigkeit und Einpresstiefe müssen zusätzlich passen. Als Merkregel bleibt: <strong>höchstens rund ±2 % Abrollumfang</strong>, der <strong>Tacho darf nie zu wenig anzeigen</strong>, und im Zweifel klärt der Fachbetrieb oder die Prüforganisation. Die Bremswege bei verschiedenen Tempi zeigt ergänzend der <a href="/auto/bremsweg-rechner">Bremsweg-Rechner</a>.</p>`,
      },
    ],
    quellen: [
      { titel: 'Reifenmaß-Formel (europ. Norm / ECE R30)', hinweis: 'Außendurchmesser = Zoll × 25,4 + 2 × (Breite × Querschnitt ÷ 100); Abrollumfang = π × Ø, dynamisch ca. 3 % weniger (Faktor 0,97).' },
      { titel: 'Tachoabweichung & Zulässigkeit (StVZO)', hinweis: 'Tacho darf nie weniger als die reale Geschwindigkeit anzeigen, max. +10 % + 4 km/h. Verbindlich ist die Eintragung im Fahrzeugschein/CoC; technische Toleranz ca. ±2 % Abrollumfang.' },
    ],
  },
  {
    slug: 'leasingfaktor-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Leasingfaktor-Rechner',
    beschreibung: 'Leasingfaktor aus Rate und Bruttolistenpreis berechnen und Angebote unabhängig vom Fahrzeugpreis vergleichen — inklusive Gesamtkostenfaktor.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Leasingfaktor-Rechner — Angebote vergleichen',
    metaDescription: 'Leasingfaktor aus Rate und Bruttolistenpreis berechnen, Angebote als gut oder teuer einordnen — mit Gesamtkostenfaktor bei Anzahlung. Kostenlos.',
    keywords: ['leasingfaktor berechnen', 'guter leasingfaktor', 'leasing vergleichen', 'gesamtkostenfaktor', 'leasingfaktor formel', 'leasingfaktor rechner', 'leasing angebot bewerten'],
    icon: '📊',
    beispiel: '250 € Rate bei 40.000 € Bruttolistenpreis: (250 ÷ 40.000) × 100 = Leasingfaktor 0,63.',
    faq: [
      {
        frage: 'Was ist ein guter Leasingfaktor?',
        antwort: `Nach der Skala von LeasingMarkt.de ist ein Faktor ${LF_TOP.bereich} ein Top-Angebot, 0,50 bis 0,69 sehr gut, 0,70 bis 0,89 gut und 0,90 bis 1,00 okay. Über 1,00 wird es eher teuer. Zum Vergleich: ${LF.jahr} lag der Durchschnitt dort bei ${eur(LF.gesamt)}, bei privaten Anfragen bei ${eur(LF.privat)}. Die Grenzen sind Faustregeln für private Brutto-Angebote. Der ADAC zieht sie großzügiger und nennt einen Faktor bis 1,2 noch gut.`,
      },
      {
        frage: 'Wie berechnet man den Leasingfaktor?',
        antwort: 'Leasingfaktor = (monatliche Rate ÷ Bruttolistenpreis) × 100. Bei 250 € Rate und 40.000 € Listenpreis sind das (250 ÷ 40.000) × 100 = 0,63. Wichtig ist, immer die Brutto-Rate durch den Bruttolistenpreis zu teilen (oder Netto durch Netto) — beides nicht zu vermischen. Der Angebotspreis mit Rabatt zählt nicht, sondern der Listenpreis.',
      },
      {
        frage: 'Was ist der Gesamtkostenfaktor?',
        antwort: 'Der Gesamtkostenfaktor berücksichtigt eine Anzahlung (Leasingsonderzahlung), indem er sie auf die Laufzeit verteilt: ((Rate + Anzahlung ÷ Laufzeit) ÷ Bruttolistenpreis) × 100. Nur so lassen sich Angebote mit und ohne Anzahlung fair vergleichen. Ein Angebot mit niedriger Rate, aber hoher Anzahlung kann in Wahrheit teurer sein — das zeigt erst der Gesamtkostenfaktor.',
      },
      {
        frage: 'Brutto oder Netto rechnen?',
        antwort: 'Für Privatpersonen gilt: Brutto-Rate durch Bruttolistenpreis, beides inklusive Mehrwertsteuer. Gewerbetreibende, die die Vorsteuer ziehen, rechnen mit Netto-Werten. Entscheidend ist, dass Zähler und Nenner konsistent sind — Brutto-Rate durch Netto-Preis (oder umgekehrt) verzerrt den Faktor deutlich und macht den Vergleich wertlos.',
      },
      {
        frage: 'Was sagt der Leasingfaktor nicht aus?',
        antwort: 'Der Faktor enthält keine Nebenkosten wie Überführung, Zulassung, Wartung, Versicherung und Reifen — und vor allem nicht die enthaltene Kilometerleistung und den Restwert. Zwei Angebote mit gleichem Faktor können sehr unterschiedlich viele Freikilometer bieten. Der Faktor ist ein starker erster Filter, ersetzt aber nicht den Blick auf die Gesamtkosten.',
      },
      {
        frage: 'Warum ändert sich der Leasingfaktor über die Zeit?',
        antwort: 'Der Faktor hängt von Faktoren ab, die nichts mit dem einzelnen Auto zu tun haben: dem allgemeinen Zinsniveau, der Restwertannahme des Leasinggebers, laufenden Herstelleraktionen und dem Modellzyklus. Steigen die Zinsen, steigen tendenziell auch die Leasingfaktoren. Auslaufmodelle oder Aktionsfahrzeuge haben oft besonders niedrige Faktoren.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was der Leasingfaktor ist — und warum er so praktisch ist',
        html: `<p>Wer Leasingangebote vergleicht, steht vor einem Problem: Eine Monatsrate von 250 € sagt für sich genommen wenig aus — für einen Kleinwagen kann sie teuer, für eine Oberklasse-Limousine ein Schnäppchen sein. Genau hier setzt der <strong>Leasingfaktor</strong> an. Er setzt die Rate ins Verhältnis zum <strong>Bruttolistenpreis</strong> des Fahrzeugs und macht Angebote dadurch <em>unabhängig vom Fahrzeugpreis</em> vergleichbar.</p><p>Die Kennzahl ist bewusst einfach gehalten: <strong>Leasingfaktor = (monatliche Rate ÷ Bruttolistenpreis) × 100</strong>. Das Ergebnis ist eine kleine Zahl, meist zwischen 0,4 und 1,2. Sie beantwortet die Frage: Wie viel Prozent des Listenpreises zahle ich jeden Monat? Ein Faktor von 0,63 heißt, dass die Monatsrate 0,63 % des Neupreises beträgt. Weil sich der Preis herauskürzt, lassen sich damit ein 15.000-€-Kleinwagen und eine 80.000-€-Limousine direkt gegeneinander stellen — der niedrigere Faktor markiert das relativ günstigere Angebot.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Leasingfaktor in Zahlen',
        werte: [
          { label: `Durchschnitt ${LF.jahr}`, wert: eur(LF.gesamt), hinweis: `LeasingMarkt.de ${LF.jahr}; privat ${eur(LF.privat)}, gewerblich ${eur(LF.gewerbe)}` },
          { label: 'Top-Angebot', wert: 'unter 0,5', hinweis: 'oft Aktions- oder Auslaufmodelle' },
          { label: 'Grenze „eher teuer"', wert: 'über 1,0', hinweis: 'Rate übersteigt 1 % des Listenpreises pro Monat' },
          { label: 'Übliche Laufzeit', wert: '24–48 Mon', hinweis: 'kürzere Laufzeit = meist höherer Faktor' },
          { label: 'Nicht enthalten', wert: 'Nebenkosten, km, Restwert', hinweis: 'der Faktor ist nur die halbe Wahrheit' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Leasingfaktor berechnen',
        schritte: [
          { label: 'Monatliche Rate', formel: 'Angebot', ergebnis: '250 €' },
          { label: 'Bruttolistenpreis', formel: 'Listenpreis inkl. Ausstattung', ergebnis: '40.000 €' },
          { label: 'Leasingfaktor', formel: '(250 ÷ 40.000) × 100', ergebnis: '0,63' },
          { label: 'Einordnung', formel: 'Bewertungsskala', ergebnis: 'sehr gut, etwa Durchschnitt' },
        ],
        fazit: 'Bei 250 € Rate und 40.000 € Listenpreis ergibt sich ein Leasingfaktor von 0,63 — etwa der Durchschnitt auf LeasingMarkt.de und damit ein solides Angebot. Zum Vergleich: Eine Rate von 400 € beim selben Preis führt zu einem Faktor von 1,00 (okay, die Grenze zu „eher teuer“), eine Rate von 179 € bei 34.500 € zu 0,52 (sehr gut). Die Faustregel: Alles unter 0,5 ist ein Top-Angebot, über 1,0 wird es teuer. So lässt sich in wenigen Sekunden einschätzen, ob ein Angebot marktüblich, günstig oder überteuert ist. Praktisch ist das vor allem beim Durchforsten vieler Angebote: Statt jede Rate einzeln zum jeweiligen Fahrzeugpreis ins Verhältnis zu setzen, reicht ein Blick auf die eine Zahl. Wer mehrere Fahrzeuge in die engere Wahl genommen hat, sortiert sie mit dem Faktor in Sekunden nach ihrer relativen Attraktivität und spart sich das mühsame Kopfrechnen.',
      },
      {
        typ: 'tabelle',
        titel: 'Bewertungsskala (Privat, brutto)',
        kopf: ['Leasingfaktor', 'Einordnung', 'Bedeutung'],
        zeilen: [
          [LF_TOP.bereich, 'Top-Angebot', 'selten, oft Aktion'],
          [LF_SEHR_GUT.bereich, 'sehr gut', 'hier liegt der Durchschnitt'],
          [LF_GUT.bereich, 'gut', 'über dem Durchschnitt, aber noch fair'],
          [LF_OKAY.bereich, 'okay', 'akzeptabel, aber kein Schnäppchen'],
          [LF_TEUER.bereich, 'eher teuer', 'genauer hinschauen'],
        ],
        fussnote: `Skala von LeasingMarkt.de für private Brutto-Angebote; der Durchschnitt lag dort ${LF.jahr} bei ${eur(LF.gesamt)}. Die Schwellen sind keine festen Grenzen — ein leicht höherer Faktor kann durch besonders viele Freikilometer oder eine kurze Laufzeit gerechtfertigt sein. Für Gewerbekunden mit Vorsteuerabzug gelten Netto-Werte: Rate und Listenpreis müssen beide ohne Mehrwertsteuer angesetzt werden. Wer Brutto- und Netto-Angebote nebeneinanderlegt, bringt sie zuerst auf dieselbe Basis.`,
      },
      {
        typ: 'text',
        titel: 'Warum der Faktor Angebote „nackt" macht',
        html: `<p>Der eigentliche Wert des Leasingfaktors liegt darin, dass er den Fahrzeugpreis aus der Gleichung nimmt. Ein Beispiel macht das anschaulich: Ein <strong>Kleinwagen</strong> mit 150 € Rate bei 15.000 € Listenpreis hat einen Faktor von 1,0. Eine <strong>Oberklasse-Limousine</strong> mit 600 € Rate bei 80.000 € kommt auf 0,75. Obwohl die Limousine viermal so teuer in der Rate ist, ist sie <em>relativ betrachtet</em> das bessere Leasingangebot — pro Euro Fahrzeugwert zahlt man weniger.</p><p>Wie hoch der Faktor ausfällt, hängt stark vom <strong>Restwert</strong> ab, den der Leasinggeber ansetzt: Je mehr das Auto am Ende noch wert ist, desto weniger müssen die Raten decken. Von der Preisklasse lässt sich darauf nicht schließen. In den Prognosen von JD Power Schwacke für 2026 behält der beste Kleinwagen nach drei Jahren 61,9 % seines Listenpreises, das beste Modell der Oberklasse 54,5 %. Der Faktor entlarvt genau solche Unterschiede — er zeigt, welches Angebot im Verhältnis wirklich günstig ist, statt sich von der absoluten Ratenhöhe blenden zu lassen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: Gesamtkostenfaktor mit Anzahlung',
        schritte: [
          { label: 'Monatliche Rate', formel: 'Angebot', ergebnis: '250 €' },
          { label: 'Anzahlung auf Laufzeit verteilt', formel: '5.000 € ÷ 36 Monate', ergebnis: '138,9 €/Monat' },
          { label: 'Effektive Monatsbelastung', formel: '250 € + 138,9 €', ergebnis: '388,9 €' },
          { label: 'Gesamtkostenfaktor', formel: '(388,9 ÷ 33.850) × 100', ergebnis: '1,15' },
        ],
        fazit: 'Ein Angebot mit 250 € Rate, 5.000 € Anzahlung und 36 Monaten Laufzeit bei 33.850 € Listenpreis sieht mit einem reinen Leasingfaktor von 0,74 attraktiv aus. Rechnet man die Anzahlung aber ein, springt der Gesamtkostenfaktor auf 1,15 — das Angebot ist in Wahrheit teuer. Die niedrige Monatsrate ist durch die hohe Sonderzahlung erkauft. Genau deshalb ist bei jeder Anzahlung der Gesamtkostenfaktor die maßgebliche Zahl, nicht der reine Leasingfaktor. Wer nur auf die Monatsrate schaut, tappt hier in die Falle. Umgekehrt kann eine Anzahlung sinnvoll sein, wenn man die Liquidität ohnehin hat und der Gesamtkostenfaktor niedrig bleibt — sie senkt dann die monatliche Belastung, ohne das Angebot insgesamt zu verteuern. Entscheidend ist allein, dass man beide Angebote über den Gesamtkostenfaktor auf denselben Nenner bringt, bevor man vergleicht.',
      },
      {
        typ: 'tabelle',
        titel: `Durchschnittliche Faktoren nach Antrieb (${LF.jahr})`,
        kopf: ['Antrieb', 'Durchschnitt', 'Einordnung nach der Skala'],
        zeilen: [
          ['Benziner', eur(LF.antrieb.benzin), 'sehr gut'],
          ['Elektro', eur(LF.antrieb.elektro), 'sehr gut'],
          ['Diesel', eur(LF.antrieb.diesel), 'sehr gut'],
          ['Hybrid', eur(LF.antrieb.hybrid), 'sehr gut, knapp unter der Grenze zu „gut“'],
        ],
        fussnote: `Durchschnitte der angefragten Fahrzeuge auf LeasingMarkt.de im Jahr ${LF.jahr}. Der einzelne Faktor hängt stark von Laufzeit, Kilometerleistung, Anzahlung und laufenden Herstelleraktionen ab. Liegt Ihr Angebot deutlich über dem Durchschnitt, sehen Sie genauer hin: Sind Freikilometer, Laufzeit und Anzahlung wirklich vergleichbar? Auch die Marke spielt eine Rolle: Hersteller mit eigener Leasingbank und starken Rabatten zeigen im selben Segment oft niedrigere Faktoren. Die Tabelle ersetzt keinen Angebotsvergleich, sie hilft beim Einordnen.`,
      },
      {
        typ: 'vergleich',
        titel: 'Zwei Angebote, gleiche Rate — der Faktor täuscht',
        spalteA: 'Angebot A (ohne Anzahlung)',
        spalteB: 'Angebot B (5.000 € Anzahlung)',
        zeilen: [
          { kriterium: 'Monatsrate', a: '250 €', b: '250 €' },
          { kriterium: 'Anzahlung', a: '0 €', b: '5.000 €' },
          { kriterium: 'Reiner Leasingfaktor', a: '0,74', b: '0,74' },
          { kriterium: 'Effektive Belastung/Monat', a: '250 €', b: '≈ 389 €' },
          { kriterium: 'Gesamtkostenfaktor', a: '0,74', b: '1,15' },
          { kriterium: 'Ergebnis', a: 'gut, etwas über dem Durchschnitt', b: 'teuer trotz gleicher Rate' },
        ],
      },
      {
        typ: 'text',
        titel: 'Wenn die niedrige Rate erkauft ist',
        html: `<p>Eine der häufigsten Fallen beim Leasing ist die <strong>Sonderzahlung</strong>. Händler werben gern mit einer besonders niedrigen Monatsrate — die aber nur zustande kommt, weil zu Vertragsbeginn eine hohe Anzahlung fällig wird. Der reine Leasingfaktor sieht dann verlockend aus, verschweigt aber, dass Sie bereits mehrere tausend Euro vorab gezahlt haben.</p><p>Die Lösung ist der <strong>Gesamtkostenfaktor</strong>: Er verteilt die Anzahlung rechnerisch auf die Laufzeit und addiert sie zur Monatsrate, bevor er durch den Listenpreis teilt. So wird die Sonderzahlung sichtbar. Im Beispiel oben verwandelt sie einen scheinbar guten Faktor von 0,74 in einen teuren von 1,15. Als Regel gilt deshalb: <strong>Sobald eine Anzahlung im Spiel ist, zählt nur der Gesamtkostenfaktor.</strong> Wer zwei Angebote vergleicht, sollte sie außerdem auf dieselbe Laufzeit und dieselbe Kilometerleistung bringen — sonst vergleicht man Äpfel mit Birnen. Die vollständige Rate mit Restwert und Zinsanteil zeigt ergänzend der <a href="/auto/leasing-rechner">Leasing-Rechner</a>.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Was der Leasingfaktor nicht enthält',
        text: 'Der Leasingfaktor ist ein starker erster Filter, aber er erfasst nur die Rate im Verhältnis zum Listenpreis — vieles andere bleibt außen vor. Nicht enthalten sind die Nebenkosten wie Überführung und Zulassung, die laufenden Kosten für Wartung, Versicherung und Reifen sowie mögliche Kosten für Winterräder. Vor allem aber sagt der Faktor nichts über die enthaltene Kilometerleistung und den Restwert aus. Zwei Angebote mit identischem Leasingfaktor können völlig unterschiedlich sein: Das eine erlaubt 10.000 km im Jahr, das andere 20.000 — bei Mehrkilometern zahlen Sie am Ende kräftig nach. Auch die Laufzeit, die Höhe der Schlussrate beim Restwertleasing und die Konditionen für Rückgabe oder Übernahme gehören zum Gesamtbild. Nutzen Sie den Faktor deshalb, um Angebote grob zu sortieren und teure Ausreißer zu erkennen — die endgültige Entscheidung sollte aber immer auf den vollständigen Vertragskonditionen beruhen, nicht auf einer einzigen Kennzahl. Der Faktor ist eine Orientierung, keine Finanzberatung.',
      },
      {
        typ: 'checkliste',
        titel: 'Angebote fair vergleichen',
        punkte: [
          'Brutto durch Brutto teilen (privat) oder Netto durch Netto (Gewerbe) — niemals mischen',
          'Immer den Bruttolistenpreis nehmen, nicht den rabattierten Angebotspreis',
          'Bei Anzahlung den Gesamtkostenfaktor rechnen, nicht den reinen Leasingfaktor',
          'Angebote auf gleiche Laufzeit und gleiche Jahreskilometer bringen',
          'Nebenkosten (Überführung, Zulassung, Wartung, Versicherung, Reifen) separat auflisten und prüfen',
          'Freikilometer und Mehrkilometer-Preis vergleichen — sie entscheiden oft über die realen Kosten',
          'Bei Restwertleasing die Schlussrate und das Rückgabe-Risiko in die Bewertung einbeziehen',
        ],
      },
      {
        typ: 'text',
        titel: 'Was den Faktor beeinflusst, ohne dass sich das Auto ändert',
        html: `<p>Ein und dasselbe Fahrzeug kann zu unterschiedlichen Zeitpunkten sehr verschiedene Leasingfaktoren haben — ganz ohne dass sich am Auto etwas ändert. Der wichtigste Hebel ist das <strong>Zinsniveau</strong>: Leasing ist im Kern eine Finanzierung, und steigende Zinsen treiben die Faktoren nach oben. Ebenso entscheidend ist die <strong>Restwertannahme</strong> des Leasinggebers — je höher der erwartete Restwert, desto niedriger kann die Rate ausfallen.</p><p>Hinzu kommen <strong>Herstelleraktionen</strong> und der <strong>Modellzyklus</strong>. Kurz vor einem Modellwechsel oder bei Auslaufmodellen werden oft aggressive Leasingfaktoren angeboten, um Lagerbestände zu räumen — hier finden sich die Top-Werte unter 0,5. Auch die gewählte <strong>Laufzeit</strong> und <strong>Kilometerleistung</strong> verändern den Faktor: Kürzere Laufzeiten erhöhen ihn tendenziell, weil sich der Wertverlust auf weniger Monate verteilt. Wer den Faktor richtig einordnen will, sollte diese Rahmenbedingungen mitdenken — ein „schlechter" Faktor kann schlicht an einem hohen Zinsumfeld liegen, ein „guter" an einer Sonderaktion.</p>`,
      },
      {
        typ: 'text',
        titel: 'Ein starker erster Filter — mehr nicht',
        html: `<p>Der Leasingfaktor ist das beste Werkzeug, um Angebote schnell zu sortieren: Er macht Fahrzeuge unterschiedlicher Preisklassen vergleichbar, entlarvt überteuerte Raten und zeigt mit einer einzigen Zahl, wo ein Angebot im Markt steht. Als <strong>erster Filter</strong> ist er kaum zu schlagen — wer mehrere Angebote vor sich hat, findet damit in Sekunden die aussichtsreichen Kandidaten.</p><p>Er ersetzt aber nicht die <strong>Gesamtkostenrechnung</strong>. Zwei Angebote mit gleichem Faktor können sich in Kilometerleistung, Nebenkosten und Vertragsbedingungen stark unterscheiden. Als Merkregeln bleiben: <strong>im Durchschnitt rund ${eur(LF.gesamt, 1)}</strong>, unter 0,5 ist top, über 1,0 wird teuer, und <strong>bei Anzahlung immer den Gesamtkostenfaktor</strong> nehmen. Nutzen Sie den Faktor, um die Spreu vom Weizen zu trennen — und rechnen Sie beim Favoriten dann die vollständigen Kosten durch, etwa mit dem <a href="/auto/autokosten-rechner">Autokosten-Rechner</a>. So wird aus einer schnellen Kennzahl eine fundierte Entscheidung.</p>`,
      },
    ],
    quellen: [
      { titel: 'Leasingfaktor-Formel', hinweis: 'Leasingfaktor = (monatliche Rate ÷ Bruttolistenpreis) × 100.' },
      { titel: `LeasingMarkt.de: Leasing-Rückspiegel ${LF.jahr}`, url: LF.quelle, hinweis: 'Durchschnittliche Leasingfaktoren gesamt, privat, gewerblich und nach Antrieb (angefragte Fahrzeuge).' },
      { titel: 'LeasingMarkt.de: Was ist ein guter Leasingfaktor?', url: LF.quelleSkala, hinweis: 'Bewertungsskala. Andere Anbieter und der ADAC ziehen die Grenzen anders.' },
      { titel: 'AUTO BILD und JD Power Schwacke: Wertmeister 2026', url: 'https://www.autobild.de/artikel/wertmeister-2026-28853349.html', hinweis: 'Restwertprognosen nach drei Jahren und 60.000 km, je Klasse das beste Modell: Kleinwagen 61,9 %, Oberklasse 54,5 % (15.10.2026)' },
      { titel: 'Gesamtkostenfaktor bei Anzahlung', hinweis: '((Rate + Sonderzahlung ÷ Laufzeit) ÷ Bruttolistenpreis) × 100. Nur so sind Angebote mit Anzahlung fair vergleichbar. Nebenkosten und Kilometer bleiben außen vor.' },
    ],
  },
  {
    slug: 'wertverlust-auto-rechner',
    letzteAktualisierung: '2026-12-27',
    titel: 'Wertverlust-Rechner (Auto)',
    beschreibung: 'Restwert und Wertverlust eines Autos nach Jahren schätzen — degressiv nach typischen Marktkurven, je nach Fahrzeugtyp.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'Wertverlust-Rechner Auto — Restwert nach Jahren',
    metaDescription: 'Wertverlust und Restwert eines Autos nach Jahren schätzen: degressive Marktkurve nach Fahrzeugtyp (Verbrenner, wertstabil, Elektro). Kostenlos.',
    keywords: ['wertverlust auto berechnen', 'restwert auto', 'auto abschreibung', 'wertverlust neuwagen', 'restwert nach jahren', 'wertverlust rechner auto', 'auto wertverlust tabelle'],
    icon: '📉',
    beispiel: '30.000 € Verbrenner nach 3 Jahren: 30.000 × 0,76 × 0,87 × 0,90 = 17.852 € Restwert (40,5 % Verlust).',
    faq: [
      {
        frage: 'Wie viel Wert verliert ein Auto im ersten Jahr?',
        antwort: 'Bei einem typischen Volumen-Verbrenner rund 24 %, bei besonders wertstabilen Modellen etwa 20 % und bei Volumen-Elektroautos rund 32 %. Der erste Jahresverlust ist mit Abstand der größte — schon das Zulassen macht aus dem Neuwagen einen Gebrauchten, und der „Neu"-Aufpreis entfällt sofort.',
      },
      {
        frage: 'Wie berechnet man den Restwert?',
        antwort: 'Der Restwert ergibt sich, indem der Neupreis Jahr für Jahr mit dem verbleibenden Anteil multipliziert wird: Restwert = Neupreis × (1 − Rate Jahr 1) × (1 − Rate Jahr 2) × … Bei 30.000 € Verbrenner sind das 30.000 × 0,76 × 0,87 × 0,90 = 17.852 € nach 3 Jahren. Das ist eine degressive, keine lineare Abschreibung.',
      },
      {
        frage: 'Warum verliert ein Auto degressiv an Wert?',
        antwort: 'Weil der größte Wertsprung sofort bei der Erstzulassung passiert: Der Aufpreis für „fabrikneu" ist weg, sobald das Auto zugelassen ist. Danach zählen Alter, Laufleistung und Modellzyklus, deren Einfluss von Jahr zu Jahr abnimmt. Ein drei Jahre altes Auto verliert prozentual viel weniger als ein neues — deshalb ist ein junger Gebrauchter oft das wirtschaftlichste Fahrzeug.',
      },
      {
        frage: 'Verlieren Elektroautos anders an Wert?',
        antwort: 'Aktuell verlieren Volumen-Elektroautos im ersten Jahr tendenziell steiler als vergleichbare Verbrenner — ein Grund ist der schnelle technische Fortschritt bei Batterien und Reichweite. Die staatliche Prämie für neue E-Autos zeigte sich bei den Restwerten laut DAT im Herbst 2026 noch nicht. Nach Zahlen der Deutschen Automobil Treuhand (DAT) erzielten drei Jahre alte E-Autos im Oktober 2026 noch 49,5 % ihres Listenneupreises, Benziner 57,9 % und Diesel 56,7 %. Mit zunehmendem Alter gleicht sich die Kurve an, und bei gefragten Modellen mit guter Batterie kann der Restwert stabil sein. Der Markt ist in Bewegung: Die Restwerte der E-Autos stiegen 2026, die der Verbrenner sanken.',
      },
      {
        frage: 'Wie genau ist die Schätzung?',
        antwort: 'Sie liefert einen Durchschnitts-Richtwert auf Basis typischer Marktkurven, keine individuelle Fahrzeugbewertung. Der reale Restwert hängt von Marke, Modell, Laufleistung, Zustand, Ausstattung, Farbe und regionaler Nachfrage ab und kann deutlich abweichen. Für belastbare Zahlen eignen sich eine DAT-Bewertung, ein Kfz-Gutachten oder ein Live-Marktvergleich auf mobile.de oder AutoScout24.',
      },
      {
        frage: 'Wie kann ich den Wertverlust gering halten?',
        antwort: 'Durch einen gepflegten Zustand, ein lückenloses Scheckheft, eine moderate Laufleistung sowie gefragte Ausstattung und Farbe. Auch der Verkaufszeitpunkt zählt: vor einem anstehenden TÜV oder einem Modellwechsel verkaufen. Wirtschaftlich am wirksamsten ist aber, gar nicht erst neu zu kaufen — ein zwei bis drei Jahre alter Gebrauchter hat den steilsten Wertverlust bereits hinter sich.',
      },
    ],
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Warum Autos so schnell an Wert verlieren',
        html: `<p>Ein Neuwagen ist eine der wenigen großen Anschaffungen, die schon in dem Moment an Wert verliert, in dem man sie nutzt. Der Grund liegt im <strong>„Neu"-Aufpreis</strong>: Ein fabrikneues, unzugelassenes Auto ist am Markt mehr wert als ein identisches, das bereits einen Halter hatte. Mit der <strong>Erstzulassung</strong> entfällt dieser Aufpreis schlagartig — aus dem Neuwagen wird ein Gebrauchter, noch bevor er nennenswert gefahren ist.</p><p>Danach bestimmen <strong>Alter</strong>, <strong>Laufleistung</strong> und der <strong>Modellzyklus</strong> den weiteren Verlauf. Jedes Jahr, jeder Kilometer und jedes Facelift des Nachfolgemodells drücken den Wert weiter — allerdings mit abnehmender Wucht. Der Wertverlust-Rechner bildet diese typische Kurve nach und zeigt, was von Ihrem Neupreis nach einer bestimmten Zeit im Schnitt übrig bleibt. So lässt sich abschätzen, wie teuer die ersten Jahre wirklich sind und wann ein Auto seinen steilsten Wertverlust hinter sich hat.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Verbrenner vs. Elektro (Volumensegment)',
        spalteA: 'Verbrenner (Volumen)',
        spalteB: 'Elektro (Volumen)',
        zeilen: [
          { kriterium: 'Verlust 1. Jahr', a: '≈ 24 %', b: '≈ 32 %' },
          { kriterium: 'Verlust nach 3 Jahren', a: '≈ 40,5 %', b: '≈ 50,3 %' },
          { kriterium: 'Restwert 3 J (30.000 €)', a: '17.852 €', b: '14.908 €' },
          { kriterium: 'Haupttreiber', a: 'Alter, Laufleistung, Modellwechsel', b: 'schneller Fortschritt bei Batterie und Reichweite' },
          { kriterium: 'Restwerte im Jahr 2026 (DAT)', a: 'gesunken', b: 'gestiegen' },
          { kriterium: 'Gebrauchtnachfrage', a: 'breit etabliert', b: 'wachsend, modellabhängig' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: 30.000 € Verbrenner nach 3 Jahren',
        schritte: [
          { label: 'Jahr 1 (−24 %)', formel: '30.000 × 0,76', ergebnis: '22.800 €' },
          { label: 'Jahr 2 (−13 %)', formel: '22.800 × 0,87', ergebnis: '19.836 €' },
          { label: 'Jahr 3 (−10 %)', formel: '19.836 × 0,90', ergebnis: '17.852 €' },
          { label: 'Wertverlust gesamt', formel: '30.000 − 17.852', ergebnis: '12.148 € (40,5 %)' },
        ],
        fazit: 'Ein Volumen-Verbrenner für 30.000 € ist nach drei Jahren im Schnitt noch rund 17.852 € wert — ein Wertverlust von 12.148 € oder 40,5 %. Gut die Hälfte davon (7.200 €) fällt schon im ersten Jahr an. Genau deshalb sind die ersten Jahre die teuersten: Wer ein Auto neu kauft und nach drei Jahren wieder verkauft, verliert im Schnitt über 4.000 € pro Jahr allein durch den Wertverlust — meist mehr als für Sprit und Versicherung zusammen. Ein junger Gebrauchter überspringt genau diese teuerste Phase. Rechnet man den Wertverlust auf den Kilometer um, kommen bei 15.000 km im Jahr rund 27 Cent pro Kilometer allein für den Wertverlust zusammen — ein Betrag, den viele bei der Kostenrechnung schlicht übersehen, weil er nie als Rechnung auf dem Tisch liegt.',
      },
      {
        typ: 'tabelle',
        titel: 'Restwert nach Jahren (Verbrenner, 30.000 €)',
        kopf: ['Alter', 'Restwert', 'Wertverlust'],
        zeilen: [
          ['1 Jahr', '22.800 €', '24,0 %'],
          ['2 Jahre', '19.836 €', '33,9 %'],
          ['3 Jahre', '17.852 €', '40,5 %'],
          ['5 Jahre', '14.946 €', '50,2 %'],
          ['8 Jahre', '12.022 €', '59,9 %'],
          ['10 Jahre', '10.398 €', '65,3 %'],
        ],
        fussnote: 'Degressive Durchschnittskurve für einen Volumen-Verbrenner. Gut zu erkennen: Der Verlust im ersten Jahr (7.200 €) ist größer als in den Jahren 2 und 3 zusammen (4.948 €). Nach fünf Jahren ist etwa die Hälfte des Neuwerts weg, nach zehn Jahren rund zwei Drittel. Danach flacht die Kurve weiter ab. Reale Werte hängen stark vom Modell ab. Nach zehn Jahren kostet ein weiteres Jahr nur noch gut 700 €. Genau diese Verschiebung von großen zu kleinen Jahresverlusten macht ältere Fahrzeuge im Unterhalt so berechenbar.',
      },
      {
        typ: 'text',
        titel: 'Degressiv statt linear — der entscheidende Unterschied',
        html: `<p>Viele stellen sich den Wertverlust falsch vor: als gleichmäßige Abnahme, jedes Jahr derselbe Betrag. Tatsächlich verläuft er <strong>degressiv</strong> — im ersten Jahr am stärksten, danach mit abnehmender Rate. Ein Volumen-Verbrenner verliert im ersten Jahr rund 24 %, im zweiten nur noch 13 %, im dritten 10 % und pendelt sich später bei etwa 7 % pro Jahr ein. Die Kurve fällt also anfangs steil und flacht dann ab.</p><p>Dieser Unterschied ist praktisch bedeutsam. Wer <strong>linear</strong> rechnet (etwa „10 % pro Jahr"), überschätzt den Wert junger Autos massiv und unterschätzt den Wert älterer. Ein Auto ist nach einem Jahr eben nicht 10 %, sondern rund ein Viertel weniger wert. Umgekehrt verliert ein zehn Jahre altes Auto in Euro nur noch wenig — von einem niedrigen Restwert kann nicht mehr viel abbröckeln. Genau deshalb ist der <strong>junge Gebrauchte</strong> so beliebt: Er hat den teuersten Teil der Kurve schon hinter sich, ist technisch aber noch nahezu neuwertig. Der Rechner bildet diese Staffelung ab, statt mit einem falschen Durchschnitt zu rechnen.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Beispiel: gefragtes Modell mit milderer Kurve, 35.000 €',
        schritte: [
          { label: 'Jahr 1 (−22 %)', formel: '35.000 × 0,78', ergebnis: '27.300 €' },
          { label: 'Jahr 2 (−11 %)', formel: '27.300 × 0,89', ergebnis: '24.297 €' },
          { label: 'Jahr 3 (−9 %)', formel: '24.297 × 0,91', ergebnis: '≈ 22.110 €' },
          { label: 'Restwert nach 3 Jahren', formel: '35.000 × 0,78 × 0,89 × 0,91', ergebnis: '≈ 22.110 €' },
        ],
        fazit: 'Angenommen, ein gefragtes Modell verliert langsamer als der Durchschnitt (22 / 11 / 9 %): 35.000 € Neupreis ergeben dann nach drei Jahren rund 22.110 € Restwert, also etwa 37 % Verlust. Die Raten sind eine Annahme; im Schnitt aller Benziner blieben laut DAT im Oktober 2026 nur 57,9 % des Listenpreises. Der Vergleich zeigt: Schon wenige Prozentpunkte pro Jahr entscheiden über mehrere tausend Euro Restwert. Wertstabile Modelle mit hoher Nachfrage sind deshalb langfristig oft günstiger, auch wenn sie in der Anschaffung mehr kosten. Beim Neuwagenkauf lohnt es sich daher, nicht nur auf den Listenpreis und den Rabatt zu schauen, sondern auch auf die erwartete Wertstabilität — ein günstiger Kaufpreis nützt wenig, wenn das Modell überdurchschnittlich schnell an Wert verliert und beim Wiederverkauf enttäuscht.',
      },
      {
        typ: 'tabelle',
        titel: 'Fahrzeugtyp im Vergleich (30.000 €, nach 3 Jahren)',
        kopf: ['Fahrzeugtyp', 'Restwert', 'Wertverlust'],
        zeilen: [
          ['Besonders wertstabiles Modell', '19.438 €', '35,2 %'],
          ['Verbrenner (Volumen)', '17.852 €', '40,5 %'],
          ['Elektro (Volumen)', '14.908 €', '50,3 %'],
        ],
        fussnote: 'Bei identischem Neupreis von 30.000 € nach drei Jahren. Volumen-Elektroautos verlieren aktuell am meisten. Die obere Zeile gilt nur für wenige Modelle: In den Prognosen von JD Power Schwacke für 2026 kamen nach drei Jahren die Mercedes G-Klasse auf 69,5 %, der Dacia Jogger auf 65,2 % und der Porsche 911 auf 64,9 %. Ein hoher Preis allein macht ein Auto nicht wertstabil: Das beste Modell der Oberklasse lag bei 54,5 %, der beste Kleinwagen bei 61,9 %. Der Abstand von rund 15 Prozentpunkten zwischen bestem und schwächstem Typ entspricht rund 4.500 € — ein Grund, den Fahrzeugtyp und das konkrete Modell bei der Kaufentscheidung mitzudenken. Bei teureren Fahrzeugen fällt dieser Prozentunterschied in absoluten Euro noch deutlich stärker ins Gewicht, weshalb sich gerade im Oberklasse-Segment der Blick auf die Wertstabilität besonders lohnt.',
      },
      {
        typ: 'statistik',
        titel: 'Wertverlust in Zahlen',
        werte: [
          { label: 'Verlust 1. Jahr (Verbrenner)', wert: '≈ 24 %', hinweis: 'der mit Abstand größte Einzelsprung' },
          { label: 'Restwert nach 3 Jahren', wert: '49,5–69,5 %', hinweis: 'vom Schnitt der E-Autos (DAT) bis zum wertstabilsten Modell (Schwacke)' },
          { label: 'Restwert nach 5 Jahren', wert: '≈ 50 %', hinweis: 'grob die Hälfte des Neuwerts (Volumen-Verbrenner)' },
          { label: 'Jährlicher Verlust ab Jahr 6', wert: '≈ 6–8 %', hinweis: 'die Kurve flacht deutlich ab' },
          { label: 'Wertverlust vs. Spritkosten', wert: 'meist höher', hinweis: 'in den ersten Jahren der größte Kostenblock' },
        ],
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Was den realen Wert verschiebt',
        text: 'Die Rechnerkurve ist ein Durchschnitts-Anhaltswert — der reale Restwert Ihres Autos kann davon deutlich abweichen, in beide Richtungen. Die größten Faktoren: Marke und Modell (selbst zwischen den besten Modellen der einzelnen Klassen liegen in den Prognosen für 2026 nach drei Jahren 15 Prozentpunkte: 54,5 % in der Oberklasse, 69,5 % bei der G-Klasse), die Laufleistung (überdurchschnittliche Kilometer drücken den Wert spürbar), der Zustand samt lückenlosem Scheckheft, die Ausstattung (gefragte Extras wie Automatik, Anhängerkupplung oder Assistenzsysteme halten den Wert, exotische Sonderwünsche kaum), die Farbe (neutrale Töne wie Schwarz, Weiß, Grau und Silber verkaufen sich besser als auffällige) und die regionale Nachfrage. Auch der Kraftstoff bzw. Antrieb spielt eine Rolle, weil sich Marktpräferenzen verschieben. Der Rechner kann diese individuellen Merkmale nicht kennen — er liefert die typische Kurve für den gewählten Fahrzeugtyp. Für eine belastbare Einschätzung eines konkreten Fahrzeugs sind eine DAT-Bewertung, ein Kfz-Gutachten oder ein Live-Marktvergleich auf Portalen wie mobile.de und AutoScout24 die bessere Quelle. Alle Angaben ohne Gewähr und keine Finanzberatung.',
      },
      {
        typ: 'text',
        titel: 'Wertverlust gering halten',
        html: `<p>Den Wertverlust kann man nicht abschalten, aber bremsen. Der größte Hebel ist die <strong>Kaufentscheidung</strong>: Ein zwei bis drei Jahre alter <strong>Jahres- oder Gebrauchtwagen</strong> hat den steilsten Teil der Kurve schon hinter sich und ist technisch meist noch nahezu neuwertig — das beste Verhältnis aus geringem weiterem Wertverlust und hoher Zuverlässigkeit.</p><p>Wer neu kauft oder den Wert eines vorhandenen Autos erhalten will, achtet auf ein paar Punkte: ein <strong>lückenloses Scheckheft</strong> und regelmäßige Wartung, einen <strong>gepflegten Zustand</strong> ohne Kratzer und Raucherspuren, eine <strong>moderate Laufleistung</strong>, gefragte <strong>Ausstattung</strong> und eine neutrale <strong>Farbe</strong>. Auch der <strong>Verkaufszeitpunkt</strong> zählt: vor einer teuren TÜV-Fälligkeit oder einem anstehenden Modellwechsel verkauft es sich besser. Und schließlich lohnt ein <strong>Marktvergleich</strong> vor dem Verkauf, um den realistischen Preis zu treffen. Wie sich der Wertverlust in die Gesamtkosten einordnet, zeigt der <a href="/auto/autokosten-rechner">Autokosten-Rechner</a>.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Wert erhalten & klug kaufen',
        punkte: [
          'Jahres- oder Gebrauchtwagen (2–3 Jahre) statt Neuwagen erwägen — der steilste Verlust ist dann vorbei',
          'Scheckheft lückenlos führen und Wartungen dokumentieren',
          'Laufleistung im Blick behalten — überdurchschnittliche Kilometer drücken den Wert',
          'Gefragte Ausstattung und neutrale Farbe bevorzugen, exotische Sonderwünsche meiden',
          'Vor teurer TÜV-Fälligkeit oder anstehendem Modellwechsel verkaufen — beides drückt den Wiederverkaufswert',
          'Vor dem Verkauf einen Marktvergleich (mobile.de, AutoScout24) oder eine DAT-Bewertung nutzen, um den realistischen Preis zu treffen',
        ],
      },
      {
        typ: 'text',
        titel: 'Grenzen der Schätzung',
        html: `<p>So nützlich die typische Wertverlustkurve ist — sie bleibt eine <strong>Durchschnittsrechnung</strong>. Der Rechner kennt weder Marke und Modell noch Zustand, Laufleistung oder Ausstattung Ihres konkreten Autos. Er unterstellt eine mittlere Kilometerleistung und einen normalen Zustand und zeigt, wie sich ein <em>typisches</em> Fahrzeug des gewählten Typs entwickelt. Zwei Autos mit gleichem Neupreis und Alter können am Markt trotzdem mehrere tausend Euro auseinanderliegen.</p><p>Für die grobe Orientierung — „Was ist mein Auto ungefähr noch wert?" oder „Wie teuer sind die ersten Jahre wirklich?" — ist das genau richtig. Für eine <strong>belastbare Zahl</strong>, etwa beim Verkauf, bei einem Schadensfall oder vor einer Finanzierung, führt aber kein Weg an einer individuellen Bewertung vorbei: eine <strong>DAT- oder Schwacke-Bewertung</strong>, ein <strong>Kfz-Gutachten</strong> oder ein <strong>Live-Marktvergleich</strong> gleichartiger Angebote. Diese berücksichtigen die konkreten Merkmale, die der Durchschnitt zwangsläufig ausblendet.</p>`,
      },
      {
        typ: 'text',
        titel: 'Die Kurve zeigt die Richtung, der Markt den Preis',
        html: `<p>Der Wertverlust-Rechner macht sichtbar, was sonst schleichend passiert: Ein Auto verliert die meiste Substanz in den ersten Jahren, und dieser Verlust ist oft der größte Posten der Autokosten — größer als Sprit, Versicherung oder Wartung. Wer das im Blick hat, trifft bessere Entscheidungen: beim Neu- oder Gebrauchtkauf, bei der Haltedauer und beim Verkaufszeitpunkt.</p><p>Als Merkregeln bleiben: <strong>Das erste Jahr ist das teuerste</strong> (rund ein Viertel Verlust), <strong>der Wertverlust ist degressiv</strong> (später immer flacher), und <strong>der junge Gebrauchte</strong> ist meist die wirtschaftlichste Wahl. Der Rechner zeigt die typische Richtung — der tatsächliche Preis entscheidet sich aber immer am Markt, an Angebot und Nachfrage für genau Ihr Modell. Wie stark der Wertverlust neben den laufenden Kosten ins Gewicht fällt, lässt sich mit dem <a href="/auto/leasingfaktor-rechner">Leasingfaktor-Rechner</a> und der Gesamtkostenbetrachtung gegenrechnen.</p>`,
      },
    ],
    quellen: [
      { titel: 'DAT: Der Gebrauchtwagenmarkt im Oktober 2026', url: 'https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/', hinweis: 'Restwerte drei Jahre alter Pkw mit 60.000 km in Prozent des Listenneupreises: E-Autos 49,5, Benziner 57,9, Diesel 56,7; Stand 06.11.2026' },
      { titel: 'AUTO BILD und JD Power Schwacke: Wertmeister 2026', url: 'https://www.autobild.de/artikel/wertmeister-2026-28853349.html', hinweis: 'Restwertprognosen nach drei Jahren und 60.000 km, je Klasse das beste Modell: Kleinwagen 61,9 %, Oberklasse 54,5 % (15.10.2026)' },
      { titel: 'Eigene Rechenkurve', hinweis: 'Die Jahresraten sind Annahmen, ausgerichtet an den DAT-Restwerten nach drei Jahren: 59,5 % (Verbrenner) und 49,7 % (E-Auto) in der Kurve gegen 57,9 % (Benziner), 56,7 % (Diesel) und 49,5 % (E-Auto) am Markt.' },
      { titel: 'Restwert-Formel (degressive Abschreibung)', hinweis: 'Restwert = Neupreis × Produkt der jährlichen (1 − Wertverlustrate); Raten degressiv gestaffelt. Reale Werte hängen von Modell, Laufleistung, Zustand und Nachfrage ab.' },
    ],
  },
  {
    slug: 'eauto-foerderung-rechner',
    letzteAktualisierung: '2026-12-22',
    titel: 'E-Auto-Förderrechner',
    beschreibung: 'E-Auto-Förderung 2026 berechnen: Zuschuss nach zu versteuerndem Haushaltseinkommen und Kindern, für E-Autos und Plug-in-Hybride, mit Antragsfrist.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'E-Auto-Förderung 2026 — Rechner für Ihren Zuschuss',
    metaDescription: 'E-Auto-Förderung 2026 berechnen: Zuschuss bis 6.000 € nach Haushaltseinkommen und Kindern, für E-Autos und Plug-in-Hybride, mit Fristen. Kostenlos.',
    keywords: ['e auto förderung rechner', 'e-auto-förderung 2026', 'e auto prämie berechnen', 'elektroauto förderung einkommen', 'e auto förderung tabelle', 'plug-in-hybrid förderung', 'bafa e-auto förderung'],
    icon: '🔌',
    beispiel: `Beispiel: Paar, gemeinsam veranlagt, zu versteuerndes Einkommen ${eurT(EF_B1_BESCHEIDE[0])} € und ${eurT(EF_B1_BESCHEIDE[1])} € in den beiden letzten Bescheiden, ein Kind unter 18, reines E-Auto → Durchschnitt ${efEur(EF_B1.haushaltsEinkommen)} € → Stufe ${efStufe(EF_B1.stufeIndex!)} → ${eurT(EF_B1.foerderung)} € Förderung.`,
    // Leitformat: Stufen-Nachschlagewerk mit Beispielrechnungen. Zwei Tabellen (Nr. 6 der
    // Förderrichtlinie vom 19.05.2026), Eckwerte, Vergleich der Antriebe, vier Beispiele, Antrags-
    // Checkliste. Kein Diagramm. Alle Zahlen aus lib/berechnungen/eauto-foerderung.ts.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Wer die E-Auto-Förderung bekommt',
        html: `<p>Seit dem ${datumDe(EAUTO_RICHTLINIE_VOM)} gilt die <strong>Förderrichtlinie zur sozial gestaffelten E-Auto-Förderung</strong> des Bundesumweltministeriums (BMUKN). Sie zahlt Privatpersonen einen <strong>nicht rückzahlbaren Zuschuss</strong>, wenn sie ein neues Elektroauto kaufen oder leasen. Über die Anträge entscheidet das Bundesamt für Wirtschaft und Ausfuhrkontrolle (BAFA). Die Förderung gilt rückwirkend für Neuwagen mit Erstzulassung ab dem ${datumDe(EAUTO_ZULASSUNG_AB)}.</p><p>Antragsberechtigt ist, wer volljährig ist, seinen Hauptwohnsitz in Deutschland hat und auf wen das Fahrzeug zugelassen ist. Gefördert wird ein <strong>Neufahrzeug der Klasse M1</strong>, also ein Pkw, der zuvor weder in Deutschland noch anderswo zugelassen war und zum <strong>Privatvermögen</strong> gehört. In welchem Land der Europäischen Union der Wagen gekauft wurde, spielt keine Rolle. Firmenwagen im Betriebsvermögen und Gebrauchtwagen sind ausgeschlossen.</p><p>Die Förderung gibt es <strong>je Person nur einmal</strong> und für jedes Fahrzeug nur einmal. Ausgeschlossen ist außerdem, über dessen Vermögen ein Insolvenzverfahren beantragt oder eröffnet wurde oder wer eine Vermögensauskunft abgegeben hat oder abgeben muss. Die Höhe ist ein <strong>Festbetrag</strong>: Sie hängt nicht vom Kaufpreis ab, und eine Obergrenze für den Listenpreis gibt es nicht. Es kommt allein auf drei Dinge an: die Antriebsart, das zu versteuernde Haushaltseinkommen und die Zahl der Kinder unter 18.</p>`,
      },
      {
        typ: 'statistik',
        titel: 'Eckwerte der Förderrichtlinie',
        werte: [
          { label: 'Reines E-Auto', wert: `${eurT(EF_BEV_MIN)} bis ${eurT(EF_BEV_MAX)} €`, hinweis: `Erstzulassung bis ${datumDe(EAUTO_BEV_ZULASSUNG_BIS)}` },
          { label: 'Plug-in-Hybrid, Range-Extender', wert: `${eurT(EF_PHEV_MIN)} bis ${eurT(EF_PHEV_MAX)} €`, hinweis: `Erstzulassung bis ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)}` },
          { label: 'Einkommensgrenze', wert: `${eurT(EAUTO_EINKOMMENSGRENZE_BASIS)} bis ${eurT(EAUTO_EINKOMMENSGRENZE_HOECHSTENS)} €`, hinweis: 'zu versteuerndes Haushaltseinkommen, je nach Kinderzahl' },
          { label: 'Antragsfrist', wert: `${EAUTO_ANTRAGSFRIST_MONATE} Monate`, hinweis: 'ab der Zulassung' },
          { label: 'Mindesthaltedauer', wert: `${EAUTO_MINDESTHALTEDAUER_MONATE} Monate`, hinweis: 'auf Sie zugelassen, im Privatvermögen' },
        ],
      },
      {
        typ: 'tabelle',
        titel: 'Förderbeträge für reine E-Autos und Brennstoffzellenautos',
        kopf: ['Zu versteuerndes Haushaltseinkommen', 'ohne Kind', '1 Kind', '2 oder mehr Kinder'],
        zeilen: efTabelle('bev'),
        fussnote: `Nr. 6 der Förderrichtlinie vom ${datumDe(EAUTO_RICHTLINIE_VOM)}, Erstzulassung ${datumDe(EAUTO_ZULASSUNG_AB)} bis ${datumDe(EAUTO_BEV_ZULASSUNG_BIS)}. Über ${eurT(EF_LETZTE_BIS)} € gibt es keine Förderung. Es zählen Kinder unter 18 mit Kindergeld, die im Haushalt leben.`,
      },
      {
        typ: 'text',
        titel: 'Das zu versteuernde Haushaltseinkommen, nicht das Brutto',
        html: `<p>Die Förderstufe richtet sich nach dem <strong>zu versteuernden Haushaltsjahreseinkommen</strong>. Gemeint ist das zu versteuernde Einkommen im Sinne von § 2 Abs. 5 Satz 1 EStG, wie es im Einkommensteuerbescheid des Finanzamts steht. Es liegt meist deutlich unter dem Bruttogehalt, weil Werbungskosten, Vorsorgeaufwendungen und weitere Abzüge schon herausgerechnet sind. Wer sein Brutto in den Rechner tippt, bekommt deshalb leicht eine zu niedrige Förderung oder gar keine angezeigt.</p><p>Für jede Person, die zum Haushaltseinkommen beiträgt, zählt der <strong>Durchschnitt der beiden aktuellsten Bescheide</strong>. Sie müssen für zwei aufeinanderfolgende Steuerjahre gelten, die beim Antrag höchstens drei Jahre zurückliegen; entscheidend ist das Steuerjahr, nicht das Datum des Bescheids. Die Durchschnitte werden addiert. Zum Haushalt gehören die antragstellende Person und ihr Ehe- oder eingetragener Lebenspartner oder der Partner aus einer eheähnlichen Gemeinschaft, wenn er zum Zeitpunkt des Antrags mit im Haushalt lebt. Bei zwei Volljährigen mit gemeinsamem Hauptwohnsitz vermutet die Richtlinie eine solche Gemeinschaft, es sei denn, beide erklären glaubhaft, dass sie dauerhaft getrennt wirtschaften. Erwerbstätige Kinder, die im Haushalt wohnen, zählen nicht mit.</p><p>Wer gemeinsam veranlagt wird, braucht für diese Jahre nur den <strong>gemeinsamen Bescheid</strong>, der das Einkommen beider Partner schon enthält. Der Rechner fragt deshalb zuerst, wie Ihre Bescheide aussehen: allein, als Paar gemeinsam veranlagt oder als Paar mit je eigenen Bescheiden. Paare ohne Trauschein haben fast immer zwei eigene Bescheide; dann zählt die Summe der beiden Durchschnitte.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Familie mit einem Kind, gemeinsam veranlagt',
        schritte: [
          { label: 'Durchschnitt der zwei gemeinsamen Bescheide', formel: `(${eurT(EF_B1_BESCHEIDE[0])} € + ${eurT(EF_B1_BESCHEIDE[1])} €) ÷ 2`, ergebnis: `${efEur(EF_B1.haushaltsEinkommen)} €` },
          { label: 'Einkommensstufe', formel: `${efEur(EF_B1.haushaltsEinkommen)} € liegt in der Stufe`, ergebnis: efStufe(EF_B1.stufeIndex!) },
          { label: 'Einkommensgrenze mit einem Kind', formel: `${eurT(EAUTO_EINKOMMENSGRENZE_BASIS)} € + ${eurT(EAUTO_EINKOMMENSGRENZE_JE_KIND)} €`, ergebnis: `${eurT(eautoEinkommensgrenze(1))} €` },
          { label: 'Förderung für ein reines E-Auto', formel: 'Tabelle, Spalte „1 Kind“', ergebnis: `${eurT(EF_B1.foerderung)} €` },
        ],
        fazit: `Die Familie bekommt voraussichtlich ${eurT(EF_B1.foerderung)} €. Das sind die Startwerte des Rechners. Mit einem förderfähigen Plug-in-Hybrid wären es ${eurT(EF_B1_PHEV.foerderung)} €.`,
      },
      {
        typ: 'text',
        titel: 'Kinder: was sie an der Förderung ändern',
        html: `<p>Als <strong>förderrelevant</strong> zählt ein Kind, das im Haushalt lebt, für das Anspruch auf Kindergeld besteht und das am Tag der Erstzulassung des Autos noch nicht 18 Jahre alt ist. Nachgewiesen wird das mit dem Kindergeldnachweis der Familienkasse, nach Angaben des BAFA auch mit einer erweiterten Meldebescheinigung. Leben die Eltern getrennt, zählt das Kind in dem Haushalt, dem das Kindergeld zugeordnet ist. Ältere Kinder zählen nicht, auch wenn für sie noch Kindergeld fließt.</p><p>Kinder wirken doppelt. Erstens steigt der Betrag: Bei gleichem Einkommen kommen je Kind ${eurT(EF_KIND_PLUS)} € dazu, berücksichtigt werden höchstens zwei Kinder. Zweitens steigt die <strong>Einkommensgrenze</strong>: Sie liegt bei ${eurT(EAUTO_EINKOMMENSGRENZE_BASIS)} € und erhöht sich je Kind um ${eurT(EAUTO_EINKOMMENSGRENZE_JE_KIND)} €, höchstens auf ${eurT(EAUTO_EINKOMMENSGRENZE_HOECHSTENS)} €. Ein Haushalt ohne Kind mit ${eurT(EF_K0.haushaltsEinkommen)} € zu versteuerndem Einkommen geht deshalb leer aus, derselbe Haushalt mit einem Kind bekommt für ein reines E-Auto ${eurT(EF_K1.foerderung)} €.</p><p>Ein drittes Kind erhöht weder den Betrag noch die Grenze. Deshalb bietet der Rechner nur „keine“, „1 Kind“ und „2 oder mehr“ an. Maßgeblich ist der Tag der Erstzulassung: Wird ein Kind kurz davor 18, zählt es nicht mehr.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: 'Paar ohne Trauschein, je eigene Bescheide, zwei Kinder',
        schritte: [
          { label: 'Durchschnitt Person 1', formel: `(${eurT(EF_B2_P1[0])} € + ${eurT(EF_B2_P1[1])} €) ÷ 2`, ergebnis: `${efEur(EF_B2.durchschnittPerson1)} €` },
          { label: 'Durchschnitt Person 2', formel: `(${eurT(EF_B2_P2[0])} € + ${eurT(EF_B2_P2[1])} €) ÷ 2`, ergebnis: `${efEur(EF_B2.durchschnittPerson2)} €` },
          { label: 'Haushaltseinkommen', formel: `${efEur(EF_B2.durchschnittPerson1)} € + ${efEur(EF_B2.durchschnittPerson2)} €`, ergebnis: `${efEur(EF_B2.haushaltsEinkommen)} €` },
          { label: 'Einkommensgrenze mit zwei Kindern', formel: `${eurT(EAUTO_EINKOMMENSGRENZE_BASIS)} € + 2 × ${eurT(EAUTO_EINKOMMENSGRENZE_JE_KIND)} €`, ergebnis: `${eurT(eautoEinkommensgrenze(2))} €` },
          { label: 'Förderung für ein reines E-Auto', formel: `Stufe ${efStufe(EF_B2.stufeIndex!)}, Spalte „2 oder mehr“`, ergebnis: `${eurT(EF_B2.foerderung)} €` },
        ],
        fazit: `Mit zwei Kindern liegt der Haushalt unter der Grenze von ${eurT(eautoEinkommensgrenze(2))} € und bekommt ${eurT(EF_B2.foerderung)} €. Mit nur einem Kind läge die Grenze bei ${eurT(eautoEinkommensgrenze(1))} €, und es gäbe ${EF_B2_EIN_KIND.foerderfaehig ? eurT(EF_B2_EIN_KIND.foerderung) + ' €' : 'nichts'}.`,
      },
      {
        typ: 'tabelle',
        titel: 'Förderbeträge für Plug-in-Hybride und Range-Extender',
        kopf: ['Zu versteuerndes Haushaltseinkommen', 'ohne Kind', '1 Kind', '2 oder mehr Kinder'],
        zeilen: efTabelle('phev'),
        fussnote: `Nr. 6 der Förderrichtlinie vom ${datumDe(EAUTO_RICHTLINIE_VOM)}, Erstzulassung ${datumDe(EAUTO_ZULASSUNG_AB)} bis ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)}, nur mit höchstens ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ oder mindestens ${EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrischer Reichweite.`,
      },
      {
        typ: 'text',
        titel: 'Plug-in-Hybride und Range-Extender: weniger Geld, kürzere Frist',
        html: `<p>Brennstoffzellenautos fördert die Richtlinie zu denselben Sätzen wie reine Batterie-Elektroautos. Auch jedes Auto, das nach WLTP 0 g/km CO₂ ausstößt, steht einem reinen E-Auto gleich, gleich welchen Antriebs. Plug-in-Hybride und Elektroautos mit Reichweitenverlängerer (Range-Extender) bekommen dagegen in jeder Zelle der Tabelle ${eurT(EF_PHEV_ABSTAND)} € weniger.</p><p>Gefördert werden sie außerdem nur, wenn sie <strong>höchstens ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂</strong> ausstoßen (WLTP, gewichtet kombiniert, Nr. 49.4 der EU-Konformitätsbescheinigung) <strong>oder mindestens ${EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrisch</strong> fahren (Reichweite innerorts, EAER city, Nr. 49.5). Liegt der CO₂-Wert über ${EAUTO_PHEV_CO2_HOECHSTENS} g/km, gehört die Konformitätsbescheinigung zum Antrag, um die Reichweite zu belegen.</p><p>Der wichtigste Unterschied ist die Frist. Plug-in-Hybride und Range-Extender werden nur bei einer Erstzulassung <strong>bis zum ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)}</strong> gefördert, reine E-Autos bis zum ${datumDe(EAUTO_BEV_ZULASSUNG_BIS)}. Für spätere Plug-in-Hybride prüft die Bundesregierung, ob sich die Förderung stärker am CO₂-Ausstoß im echten Fahrbetrieb ausrichten lässt, und will das gesondert bekanntgeben. Beschlossen ist dazu noch nichts: Wer einen Plug-in-Hybrid bestellt, der erst ab Juli ${efJahr(EAUTO_PHEV_ZULASSUNG_BIS)} zugelassen wird, kann mit der heutigen Förderung nicht rechnen.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Reines E-Auto und Plug-in-Hybrid im Vergleich',
        spalteA: 'Reines E-Auto oder Brennstoffzelle',
        spalteB: 'Plug-in-Hybrid oder Range-Extender',
        zeilen: [
          { kriterium: 'Förderung', a: `${eurT(EF_BEV_MIN)} bis ${eurT(EF_BEV_MAX)} €`, b: `${eurT(EF_PHEV_MIN)} bis ${eurT(EF_PHEV_MAX)} €` },
          { kriterium: 'Erstzulassung', a: `${datumDe(EAUTO_ZULASSUNG_AB)} bis ${datumDe(EAUTO_BEV_ZULASSUNG_BIS)}`, b: `${datumDe(EAUTO_ZULASSUNG_AB)} bis ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)}` },
          { kriterium: 'Technische Bedingung', a: 'keine', b: `höchstens ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ oder mindestens ${EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrisch` },
          { kriterium: 'Kfz-Steuer', a: `befreit bei Erstzulassung bis ${efDatum(ELEKTRO_BEFREIUNG.erstzulassungBis)}, längstens bis ${efDatum(ELEKTRO_BEFREIUNG.maxBefreiungBis)}`, b: 'steuerpflichtig nach Hubraum und CO₂' },
        ],
      },
      {
        typ: 'beispielrechnung',
        titel: 'Alleinstehend, Plug-in-Hybrid',
        schritte: [
          { label: 'Durchschnitt der zwei Bescheide', formel: `(${eurT(EF_B3_BESCHEIDE[0])} € + ${eurT(EF_B3_BESCHEIDE[1])} €) ÷ 2`, ergebnis: `${efEur(EF_B3.haushaltsEinkommen)} €` },
          { label: 'Einkommensstufe', formel: `${efEur(EF_B3.haushaltsEinkommen)} € liegt in der Stufe`, ergebnis: efStufe(EF_B3.stufeIndex!) },
          { label: 'Förderung Plug-in-Hybrid, ohne Kind', formel: 'Plug-in-Tabelle, Spalte „ohne Kind“', ergebnis: `${eurT(EF_B3.foerderung)} €` },
          { label: 'Zum Vergleich: reines E-Auto', formel: 'E-Auto-Tabelle, Spalte „ohne Kind“', ergebnis: `${eurT(EF_B3.betragAlsBev!)} €` },
        ],
        fazit: `Der Plug-in-Hybrid bringt ${eurT(EF_B3.foerderung)} €, ein reines E-Auto ${eurT(EF_B3.betragAlsBev! - EF_B3.foerderung)} € mehr. Voraussetzung sind eine Erstzulassung bis zum ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)} und höchstens ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ oder mindestens ${EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrische Reichweite.`,
      },
      {
        typ: 'text',
        titel: 'Antrag, Fristen und Mindesthaltedauer',
        html: `<p>Der Antrag ist erst möglich, wenn das Auto <strong>zugelassen</strong> ist, und muss <strong>spätestens ${EAUTO_ANTRAGSFRIST_MONATE} Monate nach der Zulassung</strong> gestellt werden. Er läuft ausschließlich online über das Formular auf foerderzentrale.gov.de, angemeldet mit einem <strong>BundID-Konto</strong>. Das Konto muss mit dem Online-Ausweis oder einem ELSTER-Zertifikat eingerichtet sein; Benutzername und Passwort allein genügen nicht. Sie können eine andere Person oder das Autohaus bevollmächtigen, den Antrag für Sie zu stellen.</p><p>Zum Antrag gehören die beiden aktuellsten Einkommensteuerbescheide jeder Person, die zum Haushaltseinkommen beiträgt, bei Kindern der Kindergeldnachweis und bei Plug-in-Hybriden mit mehr als ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ die EU-Konformitätsbescheinigung. Unterlagen in anderen Sprachen brauchen eine Übersetzung durch einen staatlich geprüften, öffentlich bestellten oder beeidigten Übersetzer. Das BAFA bearbeitet die Anträge in der Reihenfolge, in der sie vollständig eingehen, und zahlt nach positiver Prüfung auf Ihr Konto aus.</p><p>Danach gilt eine <strong>Mindesthaltedauer von ${EAUTO_MINDESTHALTEDAUER_MONATE} Monaten</strong>: So lange muss das Auto in Deutschland auf Sie zugelassen bleiben und darf nicht ins Betriebsvermögen wandern. Das BAFA prüft das über das Zentrale Fahrzeugregister des Kraftfahrt-Bundesamts. Wer früher verkauft oder abmeldet, muss das melden; über eine anteilige oder vollständige Rückforderung entscheidet die Behörde nach ihrem Ermessen. Wird der Kauf- oder Leasingvertrag wegen eines Mangels rückabgewickelt, bleibt die Förderung, wenn innerhalb von sechs Monaten ein gleichwertiges förderfähiges Ersatzfahrzeug zugelassen wird; die Mindesthaltedauer verlängert sich dann um die Zeit dazwischen. Alle Unterlagen müssen Sie mindestens fünf Jahre aufbewahren.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: `Fristen bei Erstzulassung am ${datumDe(EF_FRIST_ZULASSUNG)}`,
        schritte: [
          { label: 'Erstzulassung', formel: 'ab diesem Tag ist der Antrag möglich', ergebnis: datumDe(EF_FRIST_ZULASSUNG) },
          { label: 'Antrag spätestens', formel: `Zulassung + ${EAUTO_ANTRAGSFRIST_MONATE} Monate`, ergebnis: datumDe(EF_FRIST.antragBis!) },
          { label: 'Mindestens auf Sie zugelassen bis', formel: `Zulassung + ${EAUTO_MINDESTHALTEDAUER_MONATE} Monate`, ergebnis: datumDe(EF_FRIST.haltenBis!) },
        ],
        fazit: `Wer am ${datumDe(EF_FRIST_ZULASSUNG)} zugelassen hat, muss bis zum ${datumDe(EF_FRIST.antragBis!)} beantragen und den Wagen mindestens bis zum ${datumDe(EF_FRIST.haltenBis!)} auf sich zugelassen lassen. Weil das BAFA in der Reihenfolge des vollständigen Eingangs arbeitet und die Mittel begrenzt sind, lohnt sich ein Antrag kurz nach der Zulassung.`,
      },
      {
        typ: 'text',
        titel: 'Kauf, Leasing und was nicht gefördert wird',
        html: `<p><strong>Leasing</strong> wird genauso gefördert wie ein Kauf, zu denselben Beträgen. Voraussetzung ist auch hier, dass das Fahrzeug auf Sie zugelassen ist; der Zuschuss wird dann auf Ihr Konto gezahlt. Eine Mindestlaufzeit für den Leasingvertrag nennt die Richtlinie nicht, die Mindesthaltedauer von ${EAUTO_MINDESTHALTEDAUER_MONATE} Monaten gilt aber auch beim Leasing. Wer einen kürzeren Vertrag abschließt, sollte das vorher bedenken.</p><p>Nicht gefördert werden <strong>Gebrauchtwagen</strong> und Fahrzeuge im Betriebsvermögen. Auch <strong>Vorführwagen und Autos mit Tageszulassung</strong> gehen leer aus, weil sie schon einmal zugelassen waren. Fragen Sie bei einem auffällig günstigen Neuwagen deshalb vor dem Kauf nach, ob er schon eine Tageszulassung hat. Ein Auto, das in einem anderen EU-Staat schon mit staatlichem Geld gefördert wurde, ist ausgeschlossen. Zuschüsse anderer öffentlicher Geldgeber, etwa von Ländern oder Kommunen, dürfen nur dazukommen, wenn deren Fördergeber eine Verwaltungsvereinbarung mit dem Bundesumweltministerium geschlossen hat.</p><p>Einen <strong>Rechtsanspruch</strong> auf die Förderung gibt es nicht. Die Richtlinie tritt am ${datumDe(EAUTO_RICHTLINIE_BIS)} außer Kraft; sind die Mittel aus dem Klima- und Transformationsfonds vorher ausgeschöpft, kann das BAFA einen Förderstopp aussprechen. Der Rechner zeigt deshalb eine voraussichtliche Förderung nach den Regeln, wie sie seit dem ${datumDe(EAUTO_RICHTLINIE_VOM)} gelten. Ob und wie viel Sie bekommen, steht erst im Bescheid des BAFA.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'Der Antrag Schritt für Schritt',
        punkte: [
          'Neuwagen auf sich zulassen und im Privatvermögen halten; vorher ist kein Antrag möglich.',
          'BundID-Konto mit Online-Ausweis oder ELSTER-Zertifikat einrichten; Benutzername und Passwort allein genügen nicht.',
          'Die beiden aktuellsten Einkommensteuerbescheide für zwei aufeinanderfolgende Steuerjahre bereitlegen, für sich und den Partner oder die Partnerin; fehlt einer, die Steuererklärung nachreichen.',
          'Bei Kindern unter 18 den Kindergeldnachweis der Familienkasse oder eine erweiterte Meldebescheinigung bereitlegen.',
          `Bei Plug-in-Hybriden mit mehr als ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ die EU-Konformitätsbescheinigung mit der Reichweite innerorts beifügen.`,
          `Antrag auf foerderzentrale.gov.de stellen, spätestens ${EAUTO_ANTRAGSFRIST_MONATE} Monate nach der Zulassung.`,
          `Das Auto mindestens ${EAUTO_MINDESTHALTEDAUER_MONATE} Monate auf sich zugelassen lassen und die Unterlagen fünf Jahre aufbewahren.`,
        ],
      },
      {
        typ: 'infobox',
        variante: 'tipp',
        titel: 'Wo das zu versteuernde Einkommen steht',
        text: 'Im Einkommensteuerbescheid steht das zu versteuernde Einkommen in der Berechnung der Steuer, meist genau unter dieser Bezeichnung. Bei gemeinsamer Veranlagung ist es der gemeinsame Betrag beider Partner. Ohne zwei aufeinanderfolgende Bescheide gibt es keine Förderung; Rentenbescheide, Lohnsteuerbescheinigungen und Bescheiddaten aus Elster erkennt das BAFA nicht an. Wer bisher keine Steuererklärung abgeben musste, kann sie freiwillig nachreichen und bekommt dann einen Bescheid.',
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Grenzfall: Durchschnitt mit 50 Cent',
        text: `Zwei Bescheide mit ${eurT(EF_GF_BESCHEIDE[0])} € und ${eurT(EF_GF_BESCHEIDE[1])} € ergeben im Durchschnitt ${efEur(EF_GF.haushaltsEinkommen)} €. Das liegt über der ersten Stufe (bis ${eurT(EF_STUFE1_BIS)} €), aber vor dem Beginn der zweiten (ab ${eurT(eautoStufeAb(1))} €). Der Rechner ordnet solche Werte der höheren Stufe zu, ohne Kind also ${eurT(EF_GF.foerderung)} € statt ${eurT(EF_GF_UNTEN.foerderung)} €. Die Richtlinie regelt diesen Fall nicht ausdrücklich; verbindlich entscheidet das BAFA. Die Berechnung ist eine unverbindliche Orientierung und keine Rechts- oder Steuerberatung.`,
      },
    ],
    faq: [
      {
        frage: 'Wie hoch ist die E-Auto-Förderung 2026?',
        antwort: `Für ein reines E-Auto gibt es ${eurT(EF_BEV_MIN)} bis ${eurT(EF_BEV_MAX)} €, für einen Plug-in-Hybrid oder Range-Extender ${eurT(EF_PHEV_MIN)} bis ${eurT(EF_PHEV_MAX)} €. Wie viel es genau ist, hängt vom zu versteuernden Haushaltseinkommen und der Zahl der Kinder unter 18 ab. Den Höchstbetrag bekommen Haushalte bis ${eurT(EF_STUFE1_BIS)} € mit zwei oder mehr Kindern. Über ${eurT(EF_LETZTE_BIS)} € gibt es keine Förderung.`,
      },
      {
        frage: 'Zählt das Bruttoeinkommen oder das zu versteuernde Einkommen?',
        antwort: 'Es zählt das zu versteuernde Einkommen aus den Einkommensteuerbescheiden, nicht das Brutto. Für jede Person im Haushalt wird der Durchschnitt der beiden aktuellsten Bescheide gebildet, für zwei aufeinanderfolgende Steuerjahre, die höchstens drei Jahre zurückliegen; die Durchschnitte werden addiert. Bei gemeinsamer Veranlagung genügt der gemeinsame Bescheid. Das zu versteuernde Einkommen liegt meist deutlich unter dem Bruttogehalt.',
      },
      {
        frage: 'Wird auch Leasing gefördert?',
        antwort: `Ja. Leasing wird zu denselben Beträgen gefördert wie ein Kauf, wenn das Fahrzeug auf Sie zugelassen ist. Auch beim Leasing gilt die Mindesthaltedauer von ${EAUTO_MINDESTHALTEDAUER_MONATE} Monaten; eine Mindestlaufzeit für den Vertrag nennt die Richtlinie nicht.`,
      },
      {
        frage: 'Gibt es die Förderung auch für Gebrauchtwagen?',
        antwort: 'Nein. Gefördert werden nur Neufahrzeuge, die vorher weder in Deutschland noch anderswo zugelassen waren und zum Privatvermögen gehören. Deshalb sind auch Vorführwagen und Autos mit Tageszulassung ausgeschlossen, ebenso Firmenwagen im Betriebsvermögen.',
      },
      {
        frage: 'Bis wann muss ich den Antrag stellen?',
        antwort: `Frühestens nach der Zulassung, spätestens ${EAUTO_ANTRAGSFRIST_MONATE} Monate danach. Der Antrag läuft online über foerderzentrale.gov.de mit einem BundID-Konto, das mit Online-Ausweis oder ELSTER-Zertifikat eingerichtet ist. Das BAFA bearbeitet die Anträge in der Reihenfolge, in der sie vollständig eingehen. Einen Rechtsanspruch gibt es nicht: Die Richtlinie gilt bis zum ${datumDe(EAUTO_RICHTLINIE_BIS)}, sind die Mittel vorher ausgeschöpft, kann das BAFA einen Förderstopp aussprechen. Wenn Sie im Rechner das Datum der Erstzulassung eintragen, zeigt er den letzten Tag der Frist.`,
      },
      {
        frage: `Was passiert, wenn ich das Auto vor Ablauf von ${EAUTO_MINDESTHALTEDAUER_MONATE} Monaten verkaufe?`,
        antwort: 'Eine kürzere Haltedauer müssen Sie dem BAFA melden. Die Behörde entscheidet nach ihrem Ermessen, ob sie die Förderung anteilig oder vollständig zurückfordert. Wird der Vertrag wegen eines Mangels rückabgewickelt, bleibt die Förderung, wenn innerhalb von sechs Monaten ein gleichwertiges förderfähiges Ersatzfahrzeug zugelassen wird; die Mindesthaltedauer verlängert sich um die Zeit dazwischen.',
      },
      {
        frage: 'Welche Plug-in-Hybride werden gefördert?',
        antwort: `Plug-in-Hybride und Range-Extender mit höchstens ${EAUTO_PHEV_CO2_HOECHSTENS} g/km CO₂ oder mindestens ${EAUTO_PHEV_REICHWEITE_MINDESTENS} km elektrischer Reichweite innerorts laut EU-Konformitätsbescheinigung, und nur bei einer Erstzulassung bis zum ${datumDe(EAUTO_PHEV_ZULASSUNG_BIS)}. Sie bekommen in jeder Stufe ${eurT(EF_PHEV_ABSTAND)} € weniger als ein reines E-Auto.`,
      },
      {
        frage: 'Bekomme ich die E-Auto-Förderung ohne Steuerbescheid?',
        antwort: 'Nein. Das BAFA verlangt von jeder Person, deren Einkommen zählt, die Einkommensteuerbescheide für zwei aufeinanderfolgende Steuerjahre. Rentenbescheide, Lohnsteuerbescheinigungen und Bescheiddaten aus Elster erkennt es nicht an. Wer keine Steuererklärung abgeben muss, etwa im Ruhestand, kann sie freiwillig nachreichen und bekommt dann einen Bescheid. Auch ein Bescheid über 0 € zu versteuerndes Einkommen zählt.',
      },
    ],
    quellen: [
      { titel: 'Förderrichtlinie E-Auto-Förderung vom 19.05.2026 (BMUKN)', url: 'https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Foerderprogramme/foerderrichtlinie_e-auto_foerderung_bf.pdf', hinweis: 'Nr. 2 Haushaltseinkommen und Kinder, Nr. 3 Plug-in-Hybride, Nr. 4 Einkommensgrenze, Nr. 5 Mindesthaltedauer, Nr. 6 Förderbeträge, Nr. 8.1 Antrag, Nr. 9 Geltungsdauer' },
      { titel: 'BAFA: Häufige Fragen zur E-Auto-Förderung', url: 'https://www.bafa.de/DE/Energie/Energieeffizienz/E-Auto_Foerderung_2026/Haeufige_Fragen/Haeufige_Fragen_node.html', hinweis: 'Nachweise und Steuerjahre, BundID, Tageszulassungen und Vorführwagen, Ersatzfahrzeug; abgerufen am 22.12.2026' },
      { titel: 'Förderzentrale Deutschland: Antrag auf E-Auto-Förderung', url: 'https://foerderzentrale.gov.de', hinweis: 'Online-Antrag mit BundID; Bewilligungsbehörde ist das BAFA' },
      { titel: '§ 2 EStG: zu versteuerndes Einkommen', url: 'https://www.gesetze-im-internet.de/estg/__2.html', hinweis: 'Abs. 5 Satz 1, maßgeblich nach Nr. 2 Buchst. k der Richtlinie' },
    ],
    affiliate: { programId: 'check24', context: 'eauto' },
  },
  {
    slug: 'eauto-verbrenner-rechner',
    letzteAktualisierung: '2026-12-24',
    titel: 'E-Auto-oder-Verbrenner-Rechner',
    beschreibung: 'E-Auto oder Verbrenner: Kosten beider Autos über die Haltedauer vergleichen, mit Wertverlust, Strom, Sprit, Wallbox und Förderung.',
    kategorie: 'Auto & Verkehr',
    kategorieSlug: 'auto',
    metaTitle: 'E-Auto oder Verbrenner? Kosten im Vergleich berechnen',
    metaDescription: 'E-Auto oder Verbrenner: Kosten mit Wertverlust, Strom, Sprit und Förderung vergleichen. Ab wie vielen km lohnt sich das E-Auto? Kostenlos.',
    keywords: ['e auto oder verbrenner rechner', 'e auto vs verbrenner', 'lohnt sich ein e auto', 'ab wann lohnt sich ein e auto', 'elektroauto kostenvergleich', 'e auto kosten rechner', 'e auto benziner vergleich'],
    icon: '⚖️',
    beispiel: `Beispiel: E-Auto für ${eurT(EVS.eauto.kaufpreis)} €, Benziner für ${eurT(EVS.verbrenner.benzin.kaufpreis)} €, ${eurT(EVS.fahrleistungJahr)} km im Jahr, ${EVS.haltedauer} Jahre, ohne Förderung → E-Auto ${eurT(EV_B.eauto.gesamt)} €, Benziner ${eurT(EV_B.verbrenner.gesamt)} € → ${evSatz(EV_B)}`,
    // Leitformat: Szenarien im Vergleich. Zwei Szenarien-Tabellen, gestapeltes Diagramm, eine Beispielrechnung,
    // Gegenüberstellung der Posten. Kein Statistik-Baustein. Alle Ergebniszahlen aus lib/berechnungen/eauto-verbrenner.ts.
    contentBloecke: [
      {
        typ: 'text',
        titel: 'Was im Vergleich zählt',
        html: `<p>Ob ein E-Auto günstiger ist als ein Benziner oder Diesel, entscheidet nicht der Preis an der Ladesäule allein. Über die ganze Haltedauer zählen vier Blöcke: der <strong>Wertverlust</strong>, also Kaufpreis minus Verkaufserlös, die <strong>Energie</strong>, die <strong>festen Kosten</strong> für Versicherung und Steuer und die <strong>Wartung</strong>. Beim E-Auto kommt oft eine Wallbox dazu, dafür kann die staatliche Förderung einen Teil des Kaufpreises ersetzen.</p><p>Der Rechner stellt beide Autos Posten für Posten nebeneinander und zeigt zwei Schwellen: ab wie vielen Kilometern im Jahr sich das E-Auto lohnt und wie viel es höchstens kosten dürfte, damit beide gleichauf liegen. Vorgegeben sind zwei neue Kompaktwagen, alle Felder lassen sich ändern. Tragen Sie die Zahlen <strong>Ihrer</strong> beiden Kandidaten ein, denn zwischen einzelnen Modellen liegen oft mehrere tausend Euro.</p>`,
      },
      {
        typ: 'beispielrechnung',
        titel: `Zwei Kompaktwagen, ${EVS.haltedauer} Jahre, ${eurT(EVS.fahrleistungJahr)} km im Jahr`,
        schritte: [
          { label: 'E-Auto: Wertverlust', formel: `${eurT(EVS.eauto.kaufpreis)} € × ${100 - EV_E.eauto.restwertProzent} %`, ergebnis: `${eurT(EV_B.eauto.wertverlust)} €` },
          { label: 'E-Auto: Strom', formel: `${eurT(EV_KWH)} kWh × ${eur(EV_B.strompreisMittel, 3)} €`, ergebnis: `${eurT(EV_B.eauto.energie)} €` },
          { label: 'E-Auto: Wallbox, Versicherung, Wartung', formel: `${eurT(EV_B.eauto.wallbox)} € + ${eurT(EV_B.eauto.versicherung)} € + ${eurT(EV_B.eauto.wartung)} €`, ergebnis: `${eurT(EV_B.eauto.wallbox + EV_B.eauto.versicherung + EV_B.eauto.wartung)} €` },
          { label: 'E-Auto zusammen', formel: `${eurT(EV_B.eauto.wertverlust)} € + ${eurT(EV_B.eauto.energie)} € + ${eurT(EV_B.eauto.wallbox + EV_B.eauto.versicherung + EV_B.eauto.wartung)} €`, ergebnis: `${eurT(EV_B.eauto.gesamt)} €` },
          { label: 'Benziner: Wertverlust', formel: `${eurT(EVS.verbrenner.benzin.kaufpreis)} € × ${100 - EV_E.verbrenner.restwertProzent} %`, ergebnis: `${eurT(EV_B.verbrenner.wertverlust)} €` },
          { label: 'Benziner: Sprit', formel: `${eurT(EV_LITER)} l × ${eur(EVS.verbrenner.benzin.preisLiter, 3)} €`, ergebnis: `${eurT(EV_B.verbrenner.energie)} €` },
          { label: 'Benziner: Versicherung, Wartung, Steuer', formel: `${eurT(EV_B.verbrenner.versicherung)} € + ${eurT(EV_B.verbrenner.wartung)} € + ${eurT(EV_B.verbrenner.kfzSteuer)} €`, ergebnis: `${eurT(EV_B.verbrenner.versicherung + EV_B.verbrenner.wartung + EV_B.verbrenner.kfzSteuer)} €` },
          { label: 'Benziner zusammen', formel: `${eurT(EV_B.verbrenner.wertverlust)} € + ${eurT(EV_B.verbrenner.energie)} € + ${eurT(EV_B.verbrenner.versicherung + EV_B.verbrenner.wartung + EV_B.verbrenner.kfzSteuer)} €`, ergebnis: `${eurT(EV_B.verbrenner.gesamt)} €` },
        ],
        fazit: `Das sind die Startwerte des Rechners, ohne Förderung. ${evSatz(EV_B, ` über ${EVS.haltedauer} Jahre`)} Das sind ${eurT(Math.abs(EV_B.vorteilEautoMonat))} € im Monat. Mit dem kleinsten Zuschuss für ein reines E-Auto, ${eurT(EF_BEV_MIN)} €, sieht es anders aus: ${evSatz(EV_F_MIN)}`,
      },
      {
        typ: 'diagramm',
        titel: `Woraus sich die Kosten zusammensetzen (${EVS.haltedauer} Jahre, ${eurT(EV_KM)} km)`,
        variante: 'gestapelt',
        gestapelt: [
          { label: 'E-Auto', r: EV_B.eauto },
          { label: 'E-Auto gefördert', r: EV_F_MIN.eauto },
          { label: 'Benziner', r: EV_B.verbrenner },
          { label: 'Diesel', r: EV_DIESEL.verbrenner },
        ].map(({ label, r }) => ({
          label,
          segmente: [
            { name: 'Wertverlust und Wallbox, abzüglich Förderung', wert: r.wertverlust + r.wallbox + r.foerderung },
            { name: 'Strom oder Sprit', wert: r.energie },
            { name: 'Versicherung, Wartung, Steuer', wert: r.versicherung + r.wartung + r.kfzSteuer },
          ],
        })),
        einheit: '€',
        fussnote: `Startwerte des Rechners. „Gefördert“: mit ${eurT(EF_BEV_MIN)} € Zuschuss. Diesel: ${eurT(EVS.verbrenner.diesel.kaufpreis)} € Kaufpreis, ${eur(EVS.verbrenner.diesel.verbrauch, 1)} l/100 km. Spritpreise: ADAC-Bundesschnitt, Stand ${STAND_DE}.`,
      },
      {
        typ: 'text',
        titel: 'Ab wie vielen Kilometern sich das E-Auto lohnt',
        html: `<p>Auf 100 Kilometern kostet der Strom im Beispiel <strong>${eur(EV_B.eauto.energieJe100km)} €</strong>, der Sprit <strong>${eur(EV_B.verbrenner.energieJe100km)} €</strong>. Diese Ersparnis muss den höheren Wertverlust und die Wallbox wieder hereinholen. Deshalb gibt es keine allgemeine Antwort auf die Frage, ab wann sich ein E-Auto lohnt: Je mehr Sie fahren, desto eher kippt die Rechnung zu seinen Gunsten.</p><p>${gleichstandText(EV_B.gleichstand)} So ist es mit den Startwerten und ohne Förderung. Mit ${eurT(EF_BEV_MIN)} € Zuschuss gilt: ${gleichstandText(EV_F_MIN.gleichstand)} Auch eine längere Haltedauer hilft dem E-Auto, weil der Wertverlust in den ersten Jahren am größten ist und sich die Wallbox auf mehr Jahre verteilt. Mit 8 statt ${EVS.haltedauer} Jahren und ohne Zuschuss: ${gleichstandText(evLangeHalten.gleichstand)}</p>`,
      },
      {
        typ: 'text',
        titel: 'So entstehen die beiden Schwellen',
        html: `<p>Für die <strong>Kilometer-Schwelle</strong> trennt der Rechner alles, was unabhängig von der Strecke anfällt, von der Energie. Ohne Strom kostet das E-Auto im Beispiel ${eurT(EV_FEST_E)} €, der Benziner ohne Sprit ${eurT(EV_FEST_V)} €, ein Unterschied von ${eurT(EV_FEST_E - EV_FEST_V)} €. Jeder Kilometer, den Sie im Jahr fahren, spart über ${EVS.haltedauer} Jahre rund ${evCt(EV_SPART_JE_KM)} Cent Energie. Der Unterschied, geteilt durch diese Ersparnis, ergibt die Schwelle.</p><p>Die zweite Schwelle ist der <strong>Kaufpreis</strong>, bei dem beide Autos gleich viel kosten. Im Beispiel liegt er bei rund ${eurT(EV_B.kaufpreisGleichstand ?? 0)} € für das E-Auto, bei ${eurT(EVS.fahrleistungJahr)} km im Jahr und ohne Förderung. Diese Zahl hilft bei der Verhandlung und beim Blick auf Vorführwagen oder Tageszulassungen. Sie setzt voraus, dass der Restwert in Prozent gleich bleibt. Mit einem hohen Rabatt sinkt der Verlust in Euro meist noch stärker, weil sich der spätere Marktpreis nicht nach Ihrem Rabatt richtet.</p>`,
      },
      {
        typ: 'tabelle',
        titel: 'Vergleich nach Fahrleistung',
        kopf: ['km im Jahr', 'E-Auto', 'Benziner', 'Günstiger ohne Förderung', `Günstiger mit ${eurT(EF_BEV_MIN)} € Förderung`],
        zeilen: [5_000, 10_000, 15_000, 20_000, 30_000].map((k) => {
          const ohne = ev({ fahrleistungJahr: k });
          const mit = ev({ fahrleistungJahr: k, eauto: { foerderung: EF_BEV_MIN } });
          return [eurT(k), `${eurT(ohne.eauto.gesamt)} €`, `${eurT(ohne.verbrenner.gesamt)} €`, evAbstand(ohne), evAbstand(mit)];
        }),
        fussnote: `Kosten über ${EVS.haltedauer} Jahre mit den Startwerten des Rechners. Der Restwert ist in jeder Zeile gleich; in Wirklichkeit sinkt er bei beiden Autos mit den Kilometern.`,
      },
      {
        typ: 'text',
        titel: 'Wo Sie laden, entscheidet mit',
        html: `<p>Haushaltsstrom kostet im Schnitt rund ${evCt(LADEPREISE.wallbox)} Cent je Kilowattstunde, öffentliches Laden mit Wechselstrom rund ${evCt(LADEPREISE.oeffentlichAC)} und Schnellladen rund ${evCt(LADEPREISE.dcSchnell)} Cent. Wer eine eigene Solaranlage hat, kommt auf etwa ${evCt(LADEPREISE.pvEigen)} Cent. Der Rechner mischt den Preis zu Hause und den Preis unterwegs nach dem Anteil, den Sie angeben. Mit ${EVS.eauto.anteilZuhause} % zu Hause ergibt das ${evCt(EV_B.strompreisMittel)} Cent.</p><p>Rechnen Sie beim Verbrauch die <strong>Ladeverluste</strong> mit ein, denn bezahlt wird der Strom aus dem Netz und nicht der Strom im Akku. Der ADAC maß im August 2026 an fünf Modellen 5,1 bis 7,0 % Verlust an einer Wallbox mit 11 kW und 12,7 bis 24,2 % an der Haushaltssteckdose. Der Bordcomputer zeigt diese Verluste nicht an. Was eine Ladung genau kostet, rechnet der <a href="/technik/eauto-ladekosten-rechner">E-Auto-Ladekosten-Rechner</a> aus.</p>`,
      },
      {
        typ: 'tabelle',
        titel: `Sechs Fälle bei ${eurT(EVS.fahrleistungJahr)} km im Jahr`,
        kopf: ['Fall', 'E-Auto', 'Verbrenner', 'Günstiger', 'E-Auto lohnt sich'],
        zeilen: [
          evZeile('Startwerte, ohne Förderung', EV_B),
          evZeile(`mit ${eurT(EF_BEV_MIN)} € Förderung`, EV_F_MIN),
          evZeile(`mit ${eurT(EF_BEV_MAX)} € Förderung`, EV_F_MAX),
          evZeile('nur unterwegs geladen, ohne Wallbox', EV_UNTERWEGS),
          evZeile('zu Hause mit eigenem Solarstrom', EV_SOLAR),
          evZeile('gegen einen Diesel', EV_DIESEL),
        ],
        fussnote: `Jede Zeile ändert nur das Genannte, sonst gelten die Startwerte über ${EVS.haltedauer} Jahre. „Lohnt sich“ meint die Fahrleistung im Jahr. Förderbeträge nach der Richtlinie vom ${datumDe(EAUTO_RICHTLINIE_VOM)}.`,
      },
      {
        typ: 'text',
        titel: 'Der Restwert ist die größte Unbekannte',
        html: `<p>Kein Posten wiegt schwerer als der Wertverlust, und keiner ist unsicherer. Die Deutsche Automobil Treuhand (DAT) nannte Anfang November 2026 für drei Jahre alte Autos mit 60.000 Kilometern diese Restwerte: <strong>49,5 %</strong> des früheren Listenpreises bei E-Autos, <strong>57,9 %</strong> bei Benzinern und <strong>56,7 %</strong> bei Dieseln. Die Werte der E-Autos stiegen zuletzt, die der Verbrenner sanken.</p><p>Der Rechner schlägt nach ${EVS.haltedauer} Jahren ${restwertRichtwert(EVS.haltedauer, 'elektro')} % für das E-Auto und ${restwertRichtwert(EVS.haltedauer, 'verbrenner')} % für den Verbrenner vor. Es sind dieselben Kurven wie im <a href="/auto/wertverlust-auto-rechner">Wertverlust-Rechner</a>. Wie empfindlich das Ergebnis reagiert, zeigt ein Versuch: Bringt das E-Auto am Ende fünf Prozentpunkte mehr, also ${EV_E.eauto.restwertProzent + 5} statt ${EV_E.eauto.restwertProzent} %, sinken seine Kosten um ${eurT(EV_B.eauto.gesamt - EV_REST_PLUS.eauto.gesamt)} €. Sehen Sie deshalb nach, was Ihr Wunschmodell gebraucht kostet, und tragen Sie den Restwert selbst ein.</p>`,
      },
      {
        typ: 'vergleich',
        titel: 'Wo das E-Auto spart und wo es mehr kostet',
        spalteA: 'E-Auto',
        spalteB: 'Verbrenner',
        zeilen: [
          { kriterium: 'Anschaffung', a: 'meist teurer, Förderung möglich', b: 'meist günstiger' },
          { kriterium: 'Energie auf 100 km', a: `${eur(EV_B.eauto.energieJe100km)} € im Beispiel`, b: `${eur(EV_B.verbrenner.energieJe100km)} € im Beispiel` },
          { kriterium: 'Kfz-Steuer', a: `steuerfrei, längstens bis ${efDatum(ELEKTRO_BEFREIUNG.maxBefreiungBis)}`, b: `${eurT(kfzSteuerRichtwert('benzin'))} € im Jahr (${eurT(VERGLEICHSWAGEN.benzin.hubraum)} ccm, ${VERGLEICHSWAGEN.benzin.co2} g/km)` },
          { kriterium: 'Inspektion', a: 'im Schnitt rund ein Drittel günstiger (ADAC, 2026)', b: 'mit Ölwechsel, Zündkerzen und Abgasanlage' },
          { kriterium: 'Reifen', a: 'höherer Verschleiß durch Gewicht und Drehmoment', b: 'meist geringerer Verschleiß' },
          { kriterium: 'Versicherung', a: 'je nach Tarif teurer oder günstiger', b: 'je nach Tarif teurer oder günstiger' },
          { kriterium: 'Restwert nach drei Jahren', a: '49,5 % (DAT, Oktober 2026)', b: '57,9 % Benziner, 56,7 % Diesel' },
        ],
      },
      {
        typ: 'text',
        titel: 'Was die Förderung ändert',
        html: `<p>Für neue, privat gekaufte oder geleaste E-Autos gibt es seit 2026 einen Zuschuss von <strong>${eurT(EF_BEV_MIN)} bis ${eurT(EF_BEV_MAX)} €</strong>. Die Höhe hängt vom zu versteuernden Haushaltseinkommen und von der Zahl der Kinder unter 18 ab. Ohne Kinder liegt die Einkommensgrenze bei ${eurT(EAUTO_EINKOMMENSGRENZE_BASIS)} €, mit zwei Kindern bei ${eurT(EAUTO_EINKOMMENSGRENZE_HOECHSTENS)} €. Wählen Sie im Rechner Ihre Stufe aus, dann zieht er den Betrag ab.</p><p>Der Zuschuss mindert die Kosten eins zu eins. Er setzt voraus, dass das Auto mindestens ${EAUTO_MINDESTHALTEDAUER_MONATE} Monate auf Sie zugelassen bleibt. Einen Rechtsanspruch gibt es nicht. Welche Bescheide Sie brauchen und bis wann der Antrag gestellt sein muss, steht beim <a href="/auto/eauto-foerderung-rechner">E-Auto-Förderrechner</a>.</p>`,
      },
      {
        typ: 'infobox',
        variante: 'hinweis',
        titel: 'Preise für Sprit und Strom ändern sich',
        text: `Der Rechner setzt für die ganze Haltedauer die Preise an, die Sie eintragen. Vorgegeben sind ${eur(EVS.verbrenner.benzin.preisLiter, 3)} € je Liter Super E10 und ${eur(EVS.verbrenner.diesel.preisLiter, 3)} € je Liter Diesel (ADAC, Stand ${STAND_DE}). Zum Einordnen: Kostet der Liter im Schnitt 20 Cent mehr, wird der Benziner im Beispiel um ${eurT(EV_LITER * 0.2)} € teurer. Kostet die Kilowattstunde 5 Cent mehr, wird das E-Auto um ${eurT(EV_KWH * 0.05)} € teurer. Rechnen Sie deshalb einmal vorsichtig und einmal mit hohen Spritpreisen.`,
      },
      {
        typ: 'text',
        titel: 'Zum Vergleich: So rechnet der ADAC',
        html: `<p>Der ADAC vergleicht zweimal im Jahr E-Autos mit ähnlichen Benzinern und Dieseln, ebenfalls über fünf Jahre und 15.000 Kilometer im Jahr und ohne Förderung. In der Ausgabe vom Oktober 2026 kostet ein VW ID.3 Neo mit 50-kWh-Akku bei 45 Cent je Kilowattstunde <strong>60,1 Cent je Kilometer</strong>, ein Golf 1.5 TSI Trend <strong>56,4 Cent</strong>. Bei 30.000 Kilometern im Jahr dreht sich das Bild: 39,2 gegen 39,6 Cent.</p><p>Es gibt auch Paare, bei denen das E-Auto vorn liegt: Der Opel Astra Electric kommt bei 45 Cent auf 57,2 Cent je Kilometer, der Astra mit Benzinmotor auf 60,8. Der ADAC setzt andere Preise an als dieser Rechner, zuletzt 2,23 € je Liter Super, und rechnet ohne Wallbox. Direkt vergleichbar sind die Beträge deshalb nicht. Die Richtung ist dieselbe: Es kommt auf das Modellpaar, den Ladepreis und die Kilometer an.</p>`,
      },
      {
        typ: 'checkliste',
        titel: 'So rechnen Sie mit Ihren eigenen Zahlen',
        punkte: [
          'Zwei Autos vergleichen, die für Sie wirklich in Frage kommen, mit ähnlicher Größe, Leistung und Ausstattung',
          'Den Preis eintragen, den der Händler nennt, nicht den Listenpreis; Rabatte unterscheiden sich je nach Marke deutlich',
          'Realistische Verbräuche ansetzen: Die Werksangaben nach WLTP werden im Alltag oft überschritten',
          'Zwei Versicherungsangebote mit gleichem Schutz einholen, denn die Tarife unterscheiden sich je Modell stark',
          'Den Wallbox-Preis auf 0 setzen, wenn schon eine vorhanden ist oder Sie nur unterwegs laden',
          'Die Grundgebühr eines Ladetarifs zu den Wartungskosten des E-Autos rechnen, denn im Preis je Kilowattstunde fehlt sie',
          'Den Restwert an Gebrauchtwagenangeboten für dasselbe Modell prüfen und einmal fünf Punkte höher und tiefer rechnen',
        ],
      },
      {
        typ: 'text',
        titel: 'Was der Rechner nicht berücksichtigt',
        html: `<p>Zinsen fehlen in der Rechnung. Wer den Kaufpreis finanziert, sollte die Kreditkosten beider Angebote dazurechnen, etwa mit dem <a href="/finanzen/kreditrechner">Kreditrechner</a>. Auch künftige Änderungen bei CO₂-Preis, Energiesteuern und Strompreis sind offen. Nach dem Ende der Steuerbefreiung, spätestens ab ${ELEKTRO_BEFREIUNG.maxBefreiungBis.getFullYear() + 1}, wird für E-Autos Kfz-Steuer nach dem Gewicht fällig; das betrifft nur lange Haltedauern.</p><p>Plug-in-Hybride passen nicht in das Schema, weil ihre Kosten vor allem davon abhängen, wie oft sie geladen werden. Und nicht alles lässt sich in Euro fassen: Reichweite, Ladezeit auf der Langstrecke, Fahrgefühl und der CO₂-Ausstoß gehören zur Entscheidung, stehen hier aber nicht in der Tabelle. Das Ergebnis ist eine Schätzung mit Ihren Annahmen und keine Kaufberatung.</p>`,
      },
    ],
    faq: [
      {
        frage: 'Ab wann lohnt sich ein E-Auto?',
        antwort: `Wenn die Ersparnis beim Laden den höheren Wertverlust und die Wallbox ausgleicht. Mit den Startwerten des Rechners gilt ohne Förderung: ${gleichstandText(EV_B.gleichstand)} Mit ${eurT(EF_BEV_MIN)} € Förderung: ${gleichstandText(EV_F_MIN.gleichstand)} Andere Kaufpreise, Ladepreise oder Restwerte verschieben diese Schwelle deutlich, deshalb lohnt sich die Rechnung mit den eigenen Zahlen.`,
      },
      {
        frage: 'Ist ein E-Auto günstiger als ein Verbrenner?',
        antwort: `Bei Energie, Wartung und Steuer meistens ja, bei Anschaffung und Wertverlust meistens nein. Im Beispiel mit zwei Kompaktwagen, ${eurT(EVS.fahrleistungJahr)} km im Jahr und ${EVS.haltedauer} Jahren Haltedauer kostet das E-Auto ohne Förderung ${eurT(EV_B.eauto.gesamt)} € und der Benziner ${eurT(EV_B.verbrenner.gesamt)} €. Mit ${eurT(EF_BEV_MIN)} € Förderung sind es beim E-Auto ${eurT(EV_F_MIN.eauto.gesamt)} €.`,
      },
      {
        frage: 'Was kosten 100 km mit Strom und mit Benzin?',
        antwort: `Bei ${EVS.eauto.verbrauch} kWh und ${evCt(EV_B.strompreisMittel)} Cent je Kilowattstunde ${eur(EV_B.eauto.energieJe100km)} €, bei ${eur(EVS.verbrenner.benzin.verbrauch, 1)} Litern Super E10 zu ${eur(EVS.verbrenner.benzin.preisLiter, 3)} € ${eur(EV_B.verbrenner.energieJe100km)} €. Wer nur zu Hause zum Haushaltstarif von ${evCt(LADEPREISE.wallbox)} Cent lädt, zahlt ${eur(EVS.eauto.verbrauch * LADEPREISE.wallbox)} €, wer nur an Schnellladern für ${evCt(LADEPREISE.dcSchnell)} Cent lädt, ${eur(EVS.eauto.verbrauch * LADEPREISE.dcSchnell)} €.`,
      },
      {
        frage: 'Lohnt sich ein E-Auto ohne eigene Lademöglichkeit?',
        antwort: `Das ist finanziell der ungünstigste Fall. Wer ausschließlich unterwegs für ${evCt(LADEPREISE.dcSchnell)} Cent je Kilowattstunde lädt, zahlt im Beispiel ${eur(EV_UNTERWEGS.eauto.energieJe100km)} € auf 100 km, der Benziner ${eur(EV_B.verbrenner.energieJe100km)} €. Damit schrumpft der wichtigste Vorteil des E-Autos, dafür entfällt die Wallbox. Unterm Strich gilt im Beispiel: ${evSatz(EV_UNTERWEGS, ` über ${EVS.haltedauer} Jahre`)} Mit einem günstigeren Ladetarif oder Laden beim Arbeitgeber sieht es besser aus.`,
      },
      {
        frage: 'Verliert ein E-Auto schneller an Wert als ein Verbrenner?',
        antwort: 'Im Durchschnitt ja. Nach Zahlen der DAT vom November 2026 erzielten drei Jahre alte E-Autos noch 49,5 % ihres Listenneupreises, Benziner 57,9 % und Diesel 56,7 %. Der Abstand wurde 2026 kleiner. Einzelne Modelle weichen stark ab, deshalb können Sie den Restwert im Rechner für beide Autos selbst eintragen.',
      },
      {
        frage: 'Sind Versicherung und Wartung beim E-Auto günstiger?',
        antwort: 'Bei der Wartung meistens ja: Nach einer Stichprobe des ADAC vom Februar 2026 kostet die Inspektion im Schnitt rund ein Drittel weniger, nur bei einer von fünf Marken war sie teurer. Dafür nutzen sich die Reifen oft schneller ab. Bei der Versicherung gibt es keinen klaren Vorteil mehr. Verivox fand im Januar 2026 rund 40 % der Vollkaskotarife für E-Autos teurer als für vergleichbare Verbrenner und 35 % günstiger.',
      },
      {
        frage: 'Muss ich für ein E-Auto Kfz-Steuer zahlen?',
        antwort: `Bei einer Erstzulassung bis zum ${efDatum(ELEKTRO_BEFREIUNG.erstzulassungBis)} zunächst nicht. Die Befreiung gilt ${ELEKTRO_BEFREIUNG.befreiungsdauerJahre} Jahre ab der Erstzulassung, längstens bis zum ${efDatum(ELEKTRO_BEFREIUNG.maxBefreiungBis)} (§ 3d KraftStG). Für den Benziner aus dem Beispiel mit ${eurT(VERGLEICHSWAGEN.benzin.hubraum)} ccm und ${VERGLEICHSWAGEN.benzin.co2} g/km CO₂ sind ${eurT(kfzSteuerRichtwert('benzin'))} € im Jahr fällig, für den Diesel mit ${eurT(VERGLEICHSWAGEN.diesel.hubraum)} ccm und ${VERGLEICHSWAGEN.diesel.co2} g/km ${eurT(kfzSteuerRichtwert('diesel'))} €.`,
      },
      {
        frage: 'Kann ich damit auch Gebrauchtwagen oder Leasing vergleichen?',
        antwort: `Gebrauchtwagen ja: Tragen Sie Kaufpreis und Restwert selbst ein, denn die Richtwerte gelten für Neuwagen, und lassen Sie die Förderung weg. Für Leasing ist der Rechner nicht gebaut, weil dort statt des Wertverlusts die Rate zählt. Eine THG-Prämie können Sie beim E-Auto eintragen, ob neu oder gebraucht; für 2027 boten Vermittler im ${THG_ANGEBOTE_2027.stand} rund ${THG_ANGEBOTE_2027.von} bis ${THG_ANGEBOTE_2027.bis} €.`,
      },
    ],
    quellen: [
      { titel: 'ADAC: Kostenvergleich Elektroauto, Plug-in-Hybrid, Benziner, Diesel', url: 'https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/autokosten/elektroauto-kostenvergleich/', hinweis: 'Stand Oktober 2026; Einzelwerte aus der Tabelle für 45 Cent je Kilowattstunde' },
      { titel: 'DAT: Der Gebrauchtwagenmarkt im Oktober 2026', url: 'https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/', hinweis: 'Restwerte drei Jahre alter Pkw mit 60.000 km, Stand 06.11.2026' },
      { titel: 'ADAC: Inspektionskosten von E-Autos und Verbrennern', url: 'https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/autokosten/inspektionskosten-e-auto-verbrenner/', hinweis: 'Stichprobe mit 94 Kostenvoranschlägen von fünf Marken, 03.02.2026' },
      { titel: 'ADAC: Was eine Wallbox mit Installation kostet', url: 'https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/laden/wallbox-kosten/', hinweis: 'Rund 1.200 bis 3.500 € im Einfamilienhaus, Stand 18.11.2026' },
      { titel: 'ADAC: Ladeverluste beim Elektroauto', url: 'https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/laden/ladeverluste-elektroauto-studie/', hinweis: 'Messung vom August 2026 an fünf Modellen' },
      { titel: 'Förderrichtlinie E-Auto-Förderung vom 19.05.2026 (BMUKN)', url: 'https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Foerderprogramme/foerderrichtlinie_e-auto_foerderung_bf.pdf', hinweis: 'Nr. 5 Mindesthaltedauer, Nr. 6 Förderbeträge' },
      { titel: '§ 3d KraftStG: Steuerbefreiung für Elektrofahrzeuge', url: 'https://www.gesetze-im-internet.de/kraftstg/__3d.html' },
      { titel: 'Verivox: Kfz-Versicherung für E-Autos', url: 'https://www.verivox.de/kfz-versicherung/nachrichten/schnaeppchen-ade-haelfte-der-versicherungstarife-ist-fuer-e-autos-teurer-als-fuer-verbrenner-1121443/', hinweis: 'Modellrechnungen, Januar 2026' },
    ],
    // Die Autokredit-Anzeige steht in der Komponente (Kreditwerbung nie in der Config, verify-kreditwerbung).
    affiliate: { programId: 'check24', context: 'eauto', variant: 'compact' },
  },
];
