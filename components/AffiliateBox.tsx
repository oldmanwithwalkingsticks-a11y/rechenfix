'use client';

import { useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { KREDIT_WARNHINWEIS, istKreditwerbung } from '@/lib/kreditwerbung';

// --- Affiliate-Programm-Daten ---

export const AFFILIATE_PROGRAMS = {
  wiso: {
    name: 'WISO Steuer',
    tagline: 'Software für die Steuererklärung: am PC, Mac, Smartphone und im Browser',
    cta: 'WISO Steuer ansehen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=17387&awinaffid=2843240',
    deeplink: 'https://www.buhl.de/produkte/wiso-steuer/',
    icon: '📊',
    color: '#0066CC',
  },
  smartsteuer: {
    name: 'smartsteuer',
    tagline: 'Online-Steuererklärung im Browser, ohne Installation',
    cta: 'smartsteuer testen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=15043&awinaffid=2843240',
    deeplink: 'https://steuererklaerung.smartsteuer.de/',
    icon: '⚡',
    color: '#007A3C',
  },
  lexware: {
    name: 'Lexware Office',
    tagline: 'Rechnungen und Buchhaltung für Selbstständige und kleine Unternehmen',
    cta: 'Lexware Office testen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=13787&awinaffid=2843240',
    deeplink: 'https://www.lexware.de/buchhaltungssoftware/',
    icon: '💼',
    color: '#003399',
  },
  check24: {
    name: 'CHECK24',
    tagline: 'Strom, Gas und Versicherungen vergleichen',
    cta: 'Jetzt vergleichen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=9364&awinaffid=2843240',
    deeplink: '',
    icon: '🔍',
    color: '#003E7E',
  },
  congstar: {
    name: 'congstar',
    tagline: 'Handytarife mit Vertrag oder als Prepaid',
    cta: 'Tarife ansehen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=11938&awinaffid=2843240',
    deeplink: 'https://www.congstar.de/handytarife/',
    icon: '📱',
    color: '#B54700',
  },
  'ks-auxilia': {
    name: 'KS Auxilia Rechtsschutz',
    tagline: 'Rechtsschutzversicherung für Privatleben, Beruf, Verkehr und Wohnen',
    cta: 'Rechtsschutz anfragen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=108114&awinaffid=2843240',
    deeplink: '',
    icon: '⚖️',
    color: '#B22222',
  },
  hotelde: {
    name: 'hotel.de',
    tagline: 'Hotels in Deutschland und weltweit suchen und buchen',
    cta: 'Hotels vergleichen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=16018&awinaffid=2843240',
    deeplink: 'https://www.hotel.de/',
    icon: '🏨',
    color: '#C8102E',
  },
  burdaZahn: {
    name: 'Zahnzusatzversicherung',
    tagline: 'Zahnzusatzversicherungen vergleichen und ein Angebot anfordern',
    cta: 'Tarife vergleichen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=121064&awinaffid=2843240',
    deeplink: 'https://zahn.burda-vergleicht.de/campaign_600.html',
    icon: '🦷',
    color: '#0F766E', // W188: vorher #0D9488 (teal-600, weißer Text darauf 3,7:1), jetzt teal-700 (5,5:1)
  },
  verivox: {
    name: 'Verivox',
    tagline: 'Depots für Aktien, ETFs und Fonds vergleichen',
    cta: 'Depots vergleichen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=14797&awinaffid=2843240',
    deeplink: 'https://www.verivox.de/depot/',
    icon: '📊',
    color: '#1D4ED8',
  },
  naturesway: {
    name: "Nature's Way",
    tagline: 'Nahrungsergänzungsmittel mit Vitaminen, Mineralstoffen und Pflanzenstoffen',
    cta: 'Produkte entdecken',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=47173&awinaffid=2843240',
    deeplink: 'https://www.naturesway.de/collections/all',
    icon: '🌿',
    color: '#1F6B42',
  },
  cosmosdirekt: {
    name: 'CosmosDirekt',
    tagline: 'Versicherungen und Geldanlage direkt beim Versicherer',
    cta: 'CosmosDirekt ansehen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=11893&awinaffid=2843240',
    deeplink: '',
    icon: '🛡️',
    color: '#0D6EFD',
  },
  smava: {
    name: 'smava',
    tagline: 'Kredite verschiedener Banken vergleichen und SCHUFA-neutral anfragen',
    cta: 'Kredite vergleichen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=9351&awinaffid=2843240',
    deeplink: '',
    icon: '🏦',
    color: '#E30613',
  },
  hansemerkur: {
    name: 'HanseMerkur',
    tagline: 'Versicherungen für Reise, Gesundheit und Vorsorge',
    cta: 'HanseMerkur ansehen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=11705&awinaffid=2843240',
    deeplink: '',
    icon: '⛵',
    color: '#005CA9',
  },
  gymbeam: {
    name: 'GymBeam',
    tagline: 'Sporternährung, Lebensmittel und Trainingszubehör — mit Filtern für vegan, laktosefrei und glutenfrei',
    cta: 'Sortiment ansehen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=127679&awinaffid=2843240',
    deeplink: 'https://gymbeam.de/proteine',
    icon: '🏋️',
    color: '#C2410C',
  },
  rockbros: {
    name: 'ROCKBROS',
    tagline: 'Fahrräder, Helme, Radbekleidung und Fahrradzubehör',
    cta: 'Sortiment ansehen',
    baseUrl: 'https://www.awin1.com/cread.php?awinmid=122456&awinaffid=2843240',
    deeplink: 'https://rockbrosbike.de/',
    icon: '🚴',
    color: '#B91C1C',
  },
} as const;

export type ProgramId = keyof typeof AFFILIATE_PROGRAMS;

// --- Kontextuelle Beschreibungen ---
//
// Der Text sagt, was der Partner anbietet, und sonst nichts: keine Preise, Zinsen, Ersparnisse, Testurteile oder
// Versprechen. Solche Angaben ändern sich beim Partner, ohne dass es hier jemand merkt. Am 24.12.2026 stimmten unter
// anderem „bis zu 850 €“, „ab 5 €/Monat“ und „ohne Mindesteinlage“ nicht mehr. scripts/verify-affiliate-texte.ts prüft
// das und verlangt für jede Platzierung einen eigenen Text.

export const CONTEXT_TEXTS: Partial<Record<ProgramId, Record<string, string>>> = {
  wiso: {
    'brutto-netto': 'Mit der Steuererklärung können Sie zu viel gezahlte Lohnsteuer zurückholen.',
    'lohnsteuer': 'Mit der Steuererklärung können Sie zu viel gezahlte Lohnsteuer zurückholen.',
    'steuerklassen': 'Die Steuerklasse bestimmt nur den monatlichen Abzug. Abgerechnet wird mit der Steuererklärung.',
    'einkommensteuer': 'Werbungskosten, Sonderausgaben und Freibeträge geben Sie in der Steuererklärung an.',
    'steuerprogression': 'Werbungskosten und Sonderausgaben mindern das zu versteuernde Einkommen. Angegeben werden sie in der Steuererklärung.',
    'gehaltserhoehung': 'Mit dem Gehalt steigt meist auch der Steuersatz. Werbungskosten und Sonderausgaben zählen in der Steuererklärung.',
    'kfz-steuer': 'Beiträge zur Kfz-Haftpflicht gehören als Vorsorgeaufwendungen in die Steuererklärung.',
    'firmenwagen': 'Auch mit Firmenwagen zählt die Entfernungspauschale in der Steuererklärung zu den Werbungskosten.',
    'pendlerpauschale': 'Die Entfernungspauschale beantragen Sie mit der Steuererklärung in der Anlage N.',
    'teilzeit': 'Auch in Teilzeit zählen Fahrten zur Arbeit, Arbeitsmittel und Homeoffice-Tage in der Steuererklärung.',
    'nettolohn': 'Arbeitsmittel, Fortbildungen und Fahrten zur Arbeit zählen in der Steuererklärung zu den Werbungskosten.',
    'nebenjob': 'Wer bei mehreren Arbeitgebern zugleich arbeitet, muss meist eine Steuererklärung abgeben. Pauschal versteuerte Minijobs zählen nicht dazu.',
    'abfindung': 'Die Fünftelregelung für Abfindungen gibt es nur noch über die Steuererklärung.',
    'steuererstattung': 'Füllt Angaben per Steuer-Abruf vor und zeigt die voraussichtliche Erstattung schon vor der Abgabe.',
    'splitting': 'In der Steuererklärung wählen Ehepaare zwischen Zusammen- und Einzelveranlagung.',
    'kindergeld': 'Kindergeld oder Kinderfreibetrag? Das prüft das Finanzamt mit der Steuererklärung. Die Angaben gehören in die Anlage Kind.',
    'mutterschutz': 'Mutterschafts- und Elterngeld sind steuerfrei, können aber den Steuersatz erhöhen. Sie gehören in die Steuererklärung.',
    'rente': 'Beiträge zu Riester- und Rürup-Verträgen gehören als Sonderausgaben in die Steuererklärung.',
    'spenden': 'Spenden gehören als Sonderausgaben in die Steuererklärung.',
    'grunderwerbsteuer': 'Bei vermieteten Immobilien zählt die Grunderwerbsteuer zu den Anschaffungskosten und wird mit dem Gebäude abgeschrieben.',
    'grundsteuer': 'Die Grundsteuer einer vermieteten Immobilie gehört als Werbungskosten in die Anlage V der Steuererklärung.',
    'gewerbesteuer': 'Für Selbstständige: auch mit Gewerbesteuer- und Umsatzsteuererklärung.',
    'erbschaft': 'Zinsen und Mieten aus geerbtem Vermögen gehören in die Einkommensteuererklärung. Eine Erbschaftsteuererklärung ist nicht enthalten.',
    'schenkungssteuer': 'Zinsen und Mieten aus geschenktem Vermögen gehören in die Einkommensteuererklärung. Eine Schenkungsteuererklärung ist nicht enthalten.',
  },
  smartsteuer: {
    'brutto-netto': 'Online-Steuererklärung: Zu viel gezahlte Lohnsteuer können Sie damit zurückholen.',
    'einkommensteuer': 'Einkommensteuererklärung online ausfüllen und abgeben.',
    'steuererstattung': 'Steuererklärung online im Browser ausfüllen und abgeben, ohne Installation.',
    'splitting': 'Gemeinsame Steuererklärung für Ehepaare online ausfüllen und abgeben.',
  },
  lexware: {
    'mwst': 'Für Selbstständige: Umsatzsteuervoranmeldung aus den Buchungen erstellen und per ELSTER senden.',
    'stundenlohn': 'Für Selbstständige: Angebote und Rechnungen schreiben, Belege erfassen.',
    'arbeitszeitrechner': 'Für Selbstständige: Projektzeiten über Erweiterungen erfassen, Rechnungen schreiben, Belege verbuchen.',
    'ueberstunden': 'Für Arbeitgeber: Lohnabrechnung, Rechnungen und Buchhaltung.',
    'freelancer': 'Angebote, Rechnungen und Buchhaltung für Freelancer.',
    'skonto': 'Für Selbstständige: Rechnungen schreiben und offene Posten im Blick behalten.',
    'gmbh': 'Rechnungen und Buchhaltung für die GmbH, Lohnabrechnung als Zusatzmodul.',
    'afa': 'Für Selbstständige: Anlagenverwaltung mit Abschreibungen, Rechnungen und Buchhaltung.',
    'betriebskosten': 'Für Selbstständige: Einnahmen und Ausgaben verbuchen, die EÜR entsteht aus den Buchungen.',
    'gewerbesteuer': 'Für Selbstständige und kleine Unternehmen: Rechnungen, Belege und Buchhaltung.',
  },
  check24: {
    'strom': 'Stromtarife für Ihren Verbrauch und Ihre Postleitzahl vergleichen.',
    'stromvergleich': 'Stromtarife für Ihren Verbrauch und Ihre Postleitzahl vergleichen.',
    'energiekosten': 'Stromtarife für Ihren Verbrauch und Ihre Postleitzahl vergleichen.',
    'umzug': 'Strom für die neue Wohnung: Tarife für Ihre neue Postleitzahl vergleichen.',
    'waermepumpe': 'Stromtarife für Ihren Verbrauch mit Wärmepumpe vergleichen.',
    'photovoltaik': 'Stromtarife vergleichen: für den Strom, den Sie weiter aus dem Netz beziehen.',
    'balkonsolar': 'Stromtarife vergleichen: für den Strom, den Sie weiter aus dem Netz beziehen.',
    'heizkosten': 'Gastarife für Ihren Verbrauch und Ihre Postleitzahl vergleichen.',
    'nebenkosten': 'Sie haben einen eigenen Gasvertrag? Gastarife für Ihre Postleitzahl vergleichen.',
    'kfz-steuer': 'Kfz-Versicherung vergleichen: Haftpflicht, Teilkasko und Vollkasko.',
    'spritkosten': 'Kfz-Versicherung vergleichen: Haftpflicht, Teilkasko und Vollkasko.',
    'autokosten': 'Kfz-Versicherung vergleichen: Haftpflicht, Teilkasko und Vollkasko.',
    'eauto': 'Kfz-Versicherung für Ihr E-Auto vergleichen: Haftpflicht, Teilkasko und Vollkasko.',
    'kredit': 'Ratenkredite verschiedener Banken vergleichen.',
    'leasing': 'Kaufen statt leasen? Ratenkredite verschiedener Banken vergleichen.',
  },
  congstar: {
    'handykosten': 'Handytarife mit Vertrag oder als Prepaid.',
  },
  verivox: {
    'etf': 'Depots für einen ETF-Sparplan vergleichen.',
    'rente': 'Depots für die private Altersvorsorge vergleichen.',
    'sparplan': 'Depots für einen Wertpapier-Sparplan vergleichen.',
    'riester': 'Depots für die private Altersvorsorge vergleichen.',
    'kapitalertrag': 'Depots für Aktien, ETFs und Fonds vergleichen.',
  },
  naturesway: {
    'kalorien': 'Nahrungsergänzungsmittel mit Vitaminen und Mineralstoffen. Sie ersetzen keine ausgewogene Ernährung.',
  },
  hotelde: {
    'urlaubstage': 'Urlaub geplant? Hotels in Deutschland und weltweit suchen und buchen.',
    'countdown': 'Reise in Sicht? Hotels am Zielort suchen und buchen.',
    'spritkosten': 'Lange Strecke geplant? Hotels für eine Übernachtung unterwegs suchen und buchen.',
  },
  burdaZahn: {
    'pflegegeld': 'Zahnersatz zahlt die gesetzliche Krankenkasse nur zum Teil. Zahnzusatzversicherungen im Vergleich.',
    'krankengeld': 'Zahnersatz zahlt die gesetzliche Krankenkasse nur zum Teil. Zahnzusatzversicherungen im Vergleich.',
    'rente': 'Zahnersatz zahlt die gesetzliche Krankenkasse nur zum Teil. Zahnzusatzversicherungen im Vergleich.',
    'raucher': 'Rauchen erhöht das Risiko für Parodontitis. Zahnzusatzversicherungen im Vergleich.',
    'schlaf': 'Zähneknirschen im Schlaf kann Zähne und Zahnersatz schädigen. Zahnzusatzversicherungen im Vergleich.',
  },
  'ks-auxilia': {
    'rechtsschutz': 'Rechtsschutz für Privatleben, Beruf, Verkehr und Wohnen. Versichert sind künftige Streitfälle, nicht laufende.',
    'kuendigung': 'Rechtsschutz für künftige Streitfälle im Arbeitsrecht, erst nach einer Wartezeit. Eine Kündigung, die schon ausgesprochen ist, ist nicht versichert.',
    'abfindung': 'Rechtsschutz für künftige Streitfälle im Arbeitsrecht, erst nach einer Wartezeit. Eine Kündigung, die schon ausgesprochen ist, ist nicht versichert.',
    'urlaubstage': 'Rechtsschutz für künftige Streitfälle mit dem Arbeitgeber, erst nach einer Wartezeit.',
    'ueberstunden': 'Rechtsschutz für künftige Streitfälle mit dem Arbeitgeber, erst nach einer Wartezeit.',
    'bussgeld': 'Verkehrsrechtsschutz für künftige Bußgeldverfahren, bei denen Punkte drohen. Ein Bescheid, den Sie schon haben, ist nicht versichert.',
    'mietpreisbremse': 'Mietrechtsschutz für künftige Streitfälle mit dem Vermieter, erst nach einer Wartezeit.',
    'scheidung': 'Rechtsschutz für künftige Streitfälle. In Familiensachen zahlt er eine Beratung bis zu einem Höchstbetrag, nicht das ganze Verfahren.',
    'zugewinn': 'Rechtsschutz für künftige Streitfälle. In Familiensachen zahlt er eine Beratung bis zu einem Höchstbetrag, nicht das ganze Verfahren.',
    'ehegattenunterhalt': 'Rechtsschutz für künftige Streitfälle. In Familiensachen zahlt er eine Beratung bis zu einem Höchstbetrag, nicht das ganze Verfahren.',
    'unterhalt': 'Rechtsschutz für künftige Streitfälle. In Familiensachen zahlt er eine Beratung bis zu einem Höchstbetrag, nicht das ganze Verfahren.',
  },
  cosmosdirekt: {
    'tagesgeld': 'Tagesgeldkonto. Den aktuellen Zinssatz und die Bedingungen nennt der Anbieter auf seiner Seite.',
    'altersvorsorge': 'FlexInvest: fondsgebundene private Rentenversicherung. Der Wert der Fonds kann schwanken.',
    'sparplan': 'FlexInvest mit monatlichem Beitrag: eine fondsgebundene Rentenversicherung. Der Wert der Fonds kann schwanken.',
    'einmalanlage': 'FlexInvest mit einmaligem Beitrag: eine fondsgebundene Rentenversicherung. Der Wert der Fonds kann schwanken.',
    'juniorSparplan': 'FlexInvest Junior-Sparplan: eine fondsgebundene Rentenversicherung für Kinder. Der Wert der Fonds kann schwanken.',
    'risikolebensversicherung': 'Risikolebensversicherung: Auszahlung an die Hinterbliebenen, wenn Sie während der Laufzeit sterben.',
    'berufsunfaehigkeit': 'Berufsunfähigkeitsversicherung: monatliche Rente, wenn Sie Ihren Beruf nicht mehr ausüben können.',
    'sterbegeld': 'Sterbegeldversicherung: Auszahlung im Todesfall, etwa für die Bestattung.',
    'hausrat': 'Hausratversicherung: Schutz etwa bei Einbruch, Feuer und Leitungswasser.',
    'wohngebaeude': 'Wohngebäudeversicherung: Schutz etwa bei Feuer, Sturm und Leitungswasser.',
    'bauherrenhaftpflicht': 'Bauherren-Haftpflicht: für Schäden, die Dritten durch Ihre Baustelle entstehen.',
    'tierhalterhaftpflicht': 'Tierhalter-Haftpflicht: für Schäden, die Ihr Hund anrichtet. In mehreren Bundesländern ist sie Pflicht.',
    'reiseruecktritt': 'Reiserücktrittsversicherung: für Stornokosten, wenn Sie etwa wegen einer Krankheit nicht reisen können.',
  },
  smava: {
    'autokredit': 'Autokredit über smava vergleichen und SCHUFA-neutral anfragen.',
  },
  hansemerkur: {
    'reisekranken': 'Reisekrankenversicherung für Behandlungen im Ausland.',
    'urlaub': 'Reiseversicherungen für den Urlaub, etwa mit Reiserücktritt und Auslandskrankenschutz.',
    'zahnzusatz': 'Zahnzusatzversicherung: Zuschuss zu Zahnersatz und Zahnbehandlung.',
  },
  gymbeam: {
    'protein': 'Proteinpulver aus Molke oder pflanzlichen Quellen — auch vegan und laktosefrei, nach Geschmack und Marke filterbar.',
    'ffmi': 'Kreatin in verschiedenen Formen, darunter Monohydrat und Creapure®.',
    '1rm': 'Trainingszubehör für schwere Sätze — Gewichthebergürtel, Zughilfen und Bandagen.',
    'makros': 'Lebensmittel für die eigene Makroverteilung — von Haferflocken und Reis bis Hülsenfrüchte und Nussbutter.',
    'kalorienbedarf': 'Lebensmittel für den Alltag — Haferflocken, Reis, Hülsenfrüchte, Nussbutter und mehr.',
    'grundumsatz': 'Lebensmittel für den Alltag — Haferflocken, Reis, Hülsenfrüchte, Nussbutter und mehr.',
    'kalorienverbrauch': 'Trinkflaschen für Training und Alltag.',
  },
  rockbros: {
    'rahmen-rennrad': 'Rennräder für Straße und Training — die berechnete Rahmenhöhe vor dem Kauf mit der Größentabelle des jeweiligen Modells abgleichen.',
    'rahmen-mtb': 'Mountainbikes für Gelände und Alltag — die berechnete Rahmenhöhe vor dem Kauf mit der Größentabelle des jeweiligen Modells abgleichen.',
    'rahmen-helm': 'Fahrradhelme für Stadt und Tour — beim Helm entscheidet der Kopfumfang, nicht die Rahmenhöhe.',
    'ftp': 'Radbekleidung für Training und lange Ausfahrten — Trikots, Radhosen, Handschuhe und Brillen.',
  },
};

// --- Kontextspezifische Deeplinks ---
//
// Ob die Zielseiten noch da sind, prüft scripts/pruefe-affiliate-ziele.ts (Termin awin-programme, monatlich). Es ruft
// die Seiten der Partner direkt auf, nicht über Awin.

export const CONTEXT_DEEPLINKS: Partial<Record<ProgramId, Record<string, string>>> = {
  check24: {
    'kfz-steuer': 'https://www.check24.net/kfz-versicherung/',
    'spritkosten': 'https://www.check24.net/kfz-versicherung/',
    'strom': 'https://www.check24.net/stromanbieter-wechseln/',
    'stromvergleich': 'https://www.check24.net/stromanbieter-wechseln/',
    'nebenkosten': 'https://www.check24.net/gasvergleich/',
    'heizkosten': 'https://www.check24.net/gasvergleich/',
    'kredit': 'https://www.check24.net/kredit/',
    'autokosten': 'https://www.check24.net/kfz-versicherung/',
    'waermepumpe': 'https://www.check24.net/stromanbieter-wechseln/',
    'leasing': 'https://www.check24.net/kredit/',
    'photovoltaik': 'https://www.check24.net/stromanbieter-wechseln/',
    'balkonsolar': 'https://www.check24.net/stromanbieter-wechseln/',
    'eauto': 'https://www.check24.net/kfz-versicherung/',
    'energiekosten': 'https://www.check24.net/stromanbieter-wechseln/',
    'umzug': 'https://www.check24.net/stromanbieter-wechseln/',
    'default': 'https://www.check24.net/',
  },
  verivox: {
    'kapitalertrag': 'https://www.verivox.de/depot/',
    'default': 'https://www.verivox.de/depot/',
  },
  cosmosdirekt: {
    'tagesgeld': 'https://www.cosmosdirekt.de/geldanlage/tagesgeld/',
    'altersvorsorge': 'https://www.cosmosdirekt.de/flexinvest-altersvorsorge/',
    'sparplan': 'https://www.cosmosdirekt.de/flexinvest/',
    'einmalanlage': 'https://www.cosmosdirekt.de/flexinvest-einmalanlage/',
    'juniorSparplan': 'https://www.cosmosdirekt.de/flexinvest-junior-sparplan/',
    'risikolebensversicherung': 'https://www.cosmosdirekt.de/risikolebensversicherung/',
    'berufsunfaehigkeit': 'https://www.cosmosdirekt.de/berufsunfaehigkeitsversicherung/',
    'sterbegeld': 'https://www.cosmosdirekt.de/sterbegeldversicherung/',
    'hausrat': 'https://www.cosmosdirekt.de/hausratversicherung/',
    'wohngebaeude': 'https://www.cosmosdirekt.de/wohngebaeudeversicherung/',
    'bauherrenhaftpflicht': 'https://www.cosmosdirekt.de/bauherrenhaftpflicht/',
    'tierhalterhaftpflicht': 'https://www.cosmosdirekt.de/tierhalterhaftpflicht/',
    'reiseruecktritt': 'https://www.cosmosdirekt.de/reiseruecktrittsversicherung/',
    'default': 'https://www.cosmosdirekt.de/',
  },
  // smava ohne eigenes Ziel: Der einfache Awin-Link führt auf das Vergleichsformular (Karsten, 24.12.2026).
  hansemerkur: {
    'reisekranken': 'https://www.hansemerkur.de/reisekrankenversicherung',
    'urlaub': 'https://www.hansemerkur.de/reiseversicherungen',
    'zahnzusatz': 'https://www.hansemerkur.de/zahnzusatzversicherung',
    'default': 'https://www.hansemerkur.de/',
  },
  gymbeam: {
    'protein': 'https://gymbeam.de/proteine',
    'ffmi': 'https://gymbeam.de/kreatin',
    '1rm': 'https://gymbeam.de/trainingszubehor',
    'makros': 'https://gymbeam.de/gesunde-lebensmittel',
    'kalorienbedarf': 'https://gymbeam.de/gesunde-lebensmittel',
    'grundumsatz': 'https://gymbeam.de/gesunde-lebensmittel',
    'kalorienverbrauch': 'https://gymbeam.de/sportflaschen',
    'default': 'https://gymbeam.de/proteine',
  },
  rockbros: {
    'rahmen-rennrad': 'https://rockbrosbike.de/collections/rennrad',
    'rahmen-mtb': 'https://rockbrosbike.de/collections/mtb',
    'rahmen-helm': 'https://rockbrosbike.de/collections/fahrradhelme',
    'ftp': 'https://rockbrosbike.de/collections/bekleidung',
    'default': 'https://rockbrosbike.de/',
  },
};

// --- Hilfsfunktionen ---

function buildAwinUrl(program: typeof AFFILIATE_PROGRAMS[ProgramId], clickref: string, deeplink?: string): string {
  let url = `${program.baseUrl}&clickref=${encodeURIComponent(clickref)}`;

  const dl = deeplink || program.deeplink;
  if (dl) {
    url += `&ued=${encodeURIComponent(dl)}`;
  }

  return url;
}

function getDescription(programId: ProgramId, context?: string): string {
  const program = AFFILIATE_PROGRAMS[programId];
  if (context && CONTEXT_TEXTS[programId]?.[context]) {
    return CONTEXT_TEXTS[programId]![context];
  }
  return program.tagline;
}

// --- Komponente ---

interface AffiliateBoxProps {
  programId: ProgramId;
  context?: string;
  variant?: 'compact' | 'full';
}

export function AffiliateBox({ programId, context, variant = 'full' }: AffiliateBoxProps) {
  const program = AFFILIATE_PROGRAMS[programId];
  const description = getDescription(programId, context);
  const pathname = usePathname();

  const clickref = useMemo(() => {
    return `https://www.rechenfix.de${pathname}`;
  }, [pathname]);

  const contextDeeplink = context
    ? (CONTEXT_DEEPLINKS[programId]?.[context] || CONTEXT_DEEPLINKS[programId]?.['default'])
    : CONTEXT_DEEPLINKS[programId]?.['default'];
  const url = buildAwinUrl(program, clickref, contextDeeplink);
  // Anhang Nr. 23e UWG: Das Ziel wird wie in buildAwinUrl aufgelöst; die
  // einzelne Platzierung kann den Warnhinweis nicht abschalten.
  const kreditwerbung = istKreditwerbung(programId, contextDeeplink || program.deeplink);

  const handleClick = useCallback(() => {
    // Fire-and-forget Tracking — keine personenbezogenen Daten
    try {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'click',
          programId,
          context: context || '',
          rechner: window.location.pathname,
        }),
        keepalive: true,
      }).catch(() => { /* ignore */ });
    } catch { /* ignore */ }
  }, [programId, context]);

  if (variant === 'compact') {
    return (
      <div
        className="mt-6 mb-6 relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden print:hidden"
        style={{ borderLeftWidth: '4px', borderLeftColor: program.color }}
      >
        <span className="absolute top-2 right-3 text-[11px] text-gray-600 dark:text-gray-400 font-medium">
          Anzeige
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleClick}
          className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:pr-20 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-200"
        >
          <span className="text-xl flex-shrink-0" role="img" aria-hidden="true">
            {program.icon}
          </span>
          <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 flex-shrink-0">
            {program.name}
          </span>
          {/* Auf dem Handy eine eigene Zeile: Ohne den Text steht dort nur der Partnername, nicht, worum es geht. */}
          <span className="w-full sm:w-auto sm:min-w-0 text-sm text-gray-600 dark:text-gray-400">
            {description}
          </span>
          {/* W188: Partnerfarbe nur im hellen Modus; auf dark:bg-gray-800 hätten die dunklen Markenfarben 1,4–3,9:1 */}
          <span className="ml-auto flex-shrink-0 text-sm font-medium whitespace-nowrap text-[color:var(--marke)] dark:text-gray-100"
            style={{ ['--marke' as string]: program.color }}
          >
            {program.cta} →
          </span>
        </a>
        {kreditwerbung && (
          <p data-kreditwarnung className="px-4 pb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">
            {KREDIT_WARNHINWEIS}
          </p>
        )}
      </div>
    );
  }

  // variant === 'full'
  return (
    <div
      className="mt-6 mb-6 relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 print:hidden"
      style={{ borderLeftWidth: '4px', borderLeftColor: program.color }}
    >
      <span className="absolute top-3 right-4 text-[11px] text-gray-600 dark:text-gray-400 font-medium">
        Anzeige
      </span>
      {/* Unter 640 px steht „Anzeige“ über der Kopfzeile, sonst liegt es bei langen Partnernamen auf dem Namen. */}
      <div className="p-4 pt-8 sm:pt-4">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl" role="img" aria-hidden="true">
            {program.icon}
          </span>
          <span className="font-bold text-gray-900 dark:text-gray-100">
            {program.name}
          </span>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 sm:pr-12">
          {description}
        </p>
        {kreditwerbung && (
          <p data-kreditwarnung className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
            {KREDIT_WARNHINWEIS}
          </p>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
          style={{ backgroundColor: program.color }}
        >
          {program.cta}
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  );
}
