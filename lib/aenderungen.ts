/**
 * Öffentliches Änderungsprotokoll: was sich an den Rechnern geändert hat (/aktualisierungen).
 *
 * Konsumiert von app/aktualisierungen/page.tsx, components/StandHinweis.tsx (Link am „Aktualisiert am“-Datum jeder
 * Rechnerseite) und app/sitemap.ts. Nutzerwünsche stehen weiter in lib/feedback-log.ts; die Seite zeigt beide.
 *
 * REGEL: Setzt eine Änderung `letzteAktualisierung` eines Rechners neu, bekommt sie hier einen Eintrag mit demselben
 * Datum und dem Slug des Rechners. scripts/verify-aenderungen.ts prüft das für jeden Rechner.
 *
 * Was hineingehört: neue Gesetze und Werte, neue Rechner, Verbesserungen, die man bemerkt, und eigene Fehler, wenn ein
 * angezeigtes Ergebnis oder eine Aussage falsch war (Karstens Entscheidung vom 23.12.2026). Was nicht hineingehört:
 * Technik, Gestaltung ohne Folge für die Bedienung, interne Bezeichnungen. Geschrieben für Leser, die keine Welle kennen:
 * erst was falsch oder anders ist, dann ein Beispiel mit Zahlen.
 *
 * Reihenfolge: neueste zuerst. Mehrere Tage: `von` bis `datum`.
 */

export type AenderungsArt = 'gesetz' | 'korrektur' | 'neu' | 'verbesserung';

export type Aenderung = {
  /** ISO JJJJ-MM-TT; bei mehreren Tagen der letzte. */
  datum: string;
  /** ISO, erster Tag, wenn sich die Änderung über mehrere Tage zog. */
  von?: string;
  art: AenderungsArt;
  titel: string;
  text: string;
  /** Einzelne Änderungen je Rechner, wenn ein Eintrag mehrere bündelt. */
  punkte?: { rechner: string[]; text: string }[];
  /** Slugs der betroffenen Rechner (die aus `punkte` kommen von selbst dazu). */
  rechner?: string[];
  /** Betroffene Seiten, die keine Rechner sind, z. B. die Gehaltsseiten. */
  seiten?: { titel: string; pfad: string }[];
  /** Betrifft alle Rechner, die es an dem Tag gab. */
  alleRechner?: true;
  quellen?: { titel: string; url: string }[];
};

export const START_DATUM = '2026-04-03';

const GII = 'https://www.gesetze-im-internet.de';

export const AENDERUNGEN: Aenderung[] = [
  // ── Dezember 2026 ──────────────────────────────────────────────────────────────────────────────
  {
    datum: '2026-12-30',
    art: 'korrektur',
    titel: 'Seiten zu 2.000 bis 5.000 € brutto: Berufe, Mieten und Familienbeispiele neu berechnet',
    text:
      'Die Netto-Beträge in den Tabellen stimmten bis auf Steuerklasse 2: Sie stand ohne Kind da, obwohl es sie nur mit Kind gibt. ' +
      'Bei 3.000 € brutto sind es 2.162,09 € statt 2.148,75 €, zum Mindestlohn 1.814,92 € statt 1.803,89 €. In den Texten darunter ' +
      'war mehr falsch: Der Freibetrag neben der Grundsicherung beträgt mit Kind 378 € statt 398 €. 3.500 € galten als ' +
      'Spitzengehalt im Osten, weil Monats- und Jahreswerte verwechselt waren. Die Grenze für die private Krankenversicherung ' +
      'stand mit 7.366 statt 6.450 € im Monat da, die Förderung im Altersvorsorgedepot mit 20 statt 50 Cent je Euro. Gehälter ' +
      'je Beruf, Mieten und der Vergleich mit Österreich und der Schweiz hatten keine Quelle. Jetzt kommt jeder Betrag aus der ' +
      'Rechnung oder aus einer genannten Statistik. Neu sind Teilzeit, Gehaltserhöhung und was in Großstädten nach der Miete bleibt.',
    seiten: [
      { titel: '2.000 €', pfad: '/finanzen/2000-euro-brutto-netto' },
      { titel: '2.500 €', pfad: '/finanzen/2500-euro-brutto-netto' },
      { titel: '3.000 €', pfad: '/finanzen/3000-euro-brutto-netto' },
      { titel: '3.500 €', pfad: '/finanzen/3500-euro-brutto-netto' },
      { titel: '4.000 €', pfad: '/finanzen/4000-euro-brutto-netto' },
      { titel: '5.000 €', pfad: '/finanzen/5000-euro-brutto-netto' },
      { titel: 'Mindestlohn netto', pfad: '/finanzen/mindestlohn-netto' },
    ],
    quellen: [
      { titel: 'Statistisches Bundesamt: Verteilung der Bruttomonatsverdienste, April 2025', url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/_Grafik/_Interaktiv/verteilung-bruttomonatsverdienste-vollzeitbeschaeftigung.html' },
      { titel: 'Bundesagentur für Arbeit: Entgeltatlas', url: 'https://web.arbeitsagentur.de/entgeltatlas/' },
      { titel: '§ 11b SGB II: Absetzbeträge', url: `${GII}/sgb_2/__11b.html` },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Brutto-Netto-Rechner: privat Versicherte, Beamte und Eltern erwachsener Kinder',
    text:
      'Für die meisten gesetzlich Versicherten stimmte das Netto. Falsch war es für vier Gruppen: Privat Versicherten und Beamten ' +
      'zog der Rechner einen Beitrag zur gesetzlichen Pflegeversicherung ab, Beamten auch die Arbeitslosenversicherung. Den ' +
      'Zuschlag für Kinderlose zahlten bei ihm auch Eltern erwachsener Kinder und Versicherte unter 23.',
    punkte: [
      { rechner: ['brutto-netto-rechner'], text: 'Alle Kinder über 25, 3.500 €: 2.348,17 € netto statt 2.333,25 €. Die Auswahl unterscheidet jetzt „Keine Kinder“, „Keine Kinder, ich bin unter 23“ und „Nur Kinder ab 25“.' },
      { rechner: ['brutto-netto-rechner'], text: 'Privat versichert: kein Beitrag zur gesetzlichen Pflegeversicherung mehr (bei 7.000 € waren es 139,50 €). Sie tragen den vollen Beitrag ein, den Zuschuss des Arbeitgebers rechnet der Rechner selbst.' },
      { rechner: ['brutto-netto-rechner'], text: 'Beamte mit 5.000 € und 300 € Beitrag: 3.667,00 € statt 3.482,00 €. Wer in einem Versorgungswerk ist, rechnet als Angestellter; vorher fehlte dann der Beitrag.' },
      { rechner: ['brutto-netto-rechner'], text: 'Berichtigt: Kirchensteuer bei 3.500 € in Steuerklasse 1 (32 bis 36 € im Monat statt „25–40 €“; einen Teil gibt es über die Steuererklärung zurück), Steuerklasse 5, betriebliche Altersvorsorge, Jobticket und ab wann eine private Krankenversicherung möglich ist.' },
    ],
    quellen: [
      { titel: '§ 55 SGB XI: Zuschlag für Kinderlose', url: `${GII}/sgb_11/__55.html` },
      { titel: '§ 257 SGB V: Beitragszuschüsse für Beschäftigte', url: `${GII}/sgb_5/__257.html` },
      { titel: '§ 39b EStG: Einbehaltung der Lohnsteuer', url: `${GII}/estg/__39b.html` },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Minijob-Rechner: Rentenpunkte auch bei Befreiung',
    text:
      'Wer sich von der Rentenversicherung befreien lässt, bekam im Rechner „0 Rentenpunkte“. Tatsächlich gibt es Zuschläge aus der ' +
      'Pauschale des Arbeitgebers: bei 603 € im Monat 0,112 Punkte im Jahr, mit eigenem Beitrag 0,139. Netto und Kosten des ' +
      'Arbeitgebers stimmten.',
    punkte: [
      { rechner: ['minijob-rechner'], text: 'Unter 175 € zählt für die Rente der Mindestbeitrag: bei 100 € 0,040 statt 0,023 Punkte im Jahr.' },
      { rechner: ['minijob-rechner'], text: 'Neu wählbar: privat versicherte Minijobber (603 € kosten den Arbeitgeber 712,56 € statt 790,95 €), Betriebe mit mehr als 30 Beschäftigten, volle Altersrente nach der Regelaltersgrenze und kein Mindestbeitrag neben einem Hauptjob.' },
      { rechner: ['minijob-rechner'], text: 'Berichtigt: Die Befreiung wirkt ab Beginn des Monats, in dem der Antrag eingeht, und lässt sich seit Juli 2026 einmal aufheben. Steigt der Verdienst auf Dauer über die Grenze, beginnt die Versicherungspflicht an diesem Tag, nicht rückwirkend.' },
      { rechner: ['minijob-rechner'], text: 'Berichtigt: Unvorhersehbare Mehrarbeit darf auch die Jahresgrenze überschreiten, 2026 bis 8.442 €. Kurzfristige Jobs sind in der Landwirtschaft bis zu 15 Wochen oder 90 Arbeitstage möglich.' },
      { rechner: ['minijob-rechner'], text: 'Die höchste Stundenzahl wird abgerundet. Vorher meldete der Rechner bei genau diesem Wert manchmal „unter Mindestlohn“.' },
    ],
    quellen: [
      { titel: '§ 76b SGB VI: Zuschläge an Entgeltpunkten', url: `${GII}/sgb_6/__76b.html` },
      { titel: '§ 6 SGB VI: Befreiung von der Versicherungspflicht', url: `${GII}/sgb_6/__6.html` },
      { titel: '§ 8 SGB IV: Geringfügige Beschäftigung', url: `${GII}/sgb_4/__8.html` },
      { titel: '§ 249b SGB V: Beitrag des Arbeitgebers', url: `${GII}/sgb_5/__249b.html` },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Nebenjob-Rechner: Sozialabgaben beider Jobs zusammengerechnet',
    text:
      'Der Rechner nannte Steuern und Sozialabgaben zusammen „Steuerbelastung“ und zeigte beim Minijob 3,6 %, obwohl dort keine ' +
      'Steuer anfällt. Jetzt heißt der Wert „Abzüge vom Nebenjob“, und die Abzüge nach der Steuererklärung stehen dabei. Außerdem ' +
      'berechnete er die Sozialabgaben, als gäbe es den Hauptjob nicht.',
    punkte: [
      { rechner: ['nebenjob-rechner'], text: 'Minijob unter 175 €: Der Mindestbeitrag zur Rentenversicherung gilt neben einem rentenversicherungspflichtigen Hauptjob nicht. Von 100 € gehen 3,60 € ab statt 17,55 €.' },
      { rechner: ['nebenjob-rechner'], text: 'Hauptjob bis 2.000 € und Job auf Steuerkarte: Für die ermäßigten Beiträge zählen beide zusammen. Bei 1.000 € und 700 € sind es 216,78 € Sozialabgaben statt 152,25 €.' },
      { rechner: ['nebenjob-rechner'], text: 'Hohe Gehälter: Beiträge fallen nur bis zur Beitragsbemessungsgrenze an. Bei 7.000 € und 1.000 € sind es 106,00 € statt 217,50 €.' },
      { rechner: ['nebenjob-rechner'], text: 'Neu: Hinweis, wenn der Hauptjob selbst ein Minijob ist. Berichtigt: die Regeln zum zweiten Minijob, zur Arbeitszeit und dazu, wann der Arbeitgeber einen Nebenjob untersagen darf.' },
      { rechner: ['brutto-netto-rechner'], text: 'Minijob in Steuerklasse 6 unter 175 €: ohne den Mindestbeitrag. Beim Weihnachtsgeld gehört die Beschriftung „Höhe“ jetzt zum richtigen Feld.' },
      { rechner: ['brutto-netto-rechner'], text: 'Der Zusatzbeitrag der Krankenkasse wird als voller Satz eingetragen. Vorher stand am Feld „AN-Anteil“; wer deshalb nur die Hälfte eintrug, bekam ein zu hohes Netto. Berichtigt sind auch die Spanne der Zusatzbeiträge und die Erklärung zu den Steuerklassen 3 und 5.' },
    ],
    quellen: [
      { titel: '§ 20 SGB IV: Übergangsbereich', url: `${GII}/sgb_4/__20.html` },
      { titel: '§ 22 SGB IV: Beiträge bei mehreren Beschäftigungen', url: `${GII}/sgb_4/__22.html` },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Netto in Sachsen: Pflegeversicherung richtiggestellt',
    text:
      'Wer in Sachsen arbeitet, zahlt 2,3 % statt 1,8 % zur Pflegeversicherung, weil dort der Buß- und Bettag Feiertag geblieben ist. ' +
      'Zehn Rechner boten Sachsen zur Auswahl an, rechneten aber mit dem Satz der anderen Länder. Bei 3.500 € brutto in ' +
      'Steuerklasse 1 bleiben 2.320,84 € statt 2.333,25 €.',
    punkte: [
      { rechner: ['brutto-netto-rechner', 'gehaltserhoehung-rechner', 'teilzeit-rechner', 'ueberstunden-rechner'], text: 'Das Netto berücksichtigt Sachsen, auch bei der Lohnsteuer.' },
      { rechner: ['nebenjob-rechner', 'midijob-rechner', 'gmbh-geschaeftsfuehrer-rechner'], text: 'Das Bundesland lässt sich jetzt auch ohne Kirchensteuer wählen.' },
      { rechner: ['lohnsteuer-rechner'], text: 'In Sachsen ist die Lohnsteuer etwas niedriger, weil der höhere Pflegebeitrag mitzählt: 400,41 € statt 405,50 € bei 3.500 €.' },
      { rechner: ['kurzarbeitergeld-rechner'], text: 'Das Netto mit und ohne Kurzarbeit berücksichtigt Sachsen. Das Kurzarbeitergeld selbst ändert sich nicht.' },
      { rechner: ['brutto-netto-rechner'], text: 'Bei einzelnen Gehältern lag das Netto ein oder zwei Cent zu hoch, weil ein halber Cent beim Beitrag nicht aufgerundet wurde. In der Brutto-Netto-Tabelle begann der Spitzensteuersatz bei 66.761 statt 69.879 €.' },
    ],
    quellen: [{ titel: '§ 58 SGB XI: Tragung der Beiträge', url: `${GII}/sgb_11/__58.html` }],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Steuerklassen-Vergleich: Nachzahlung sichtbar, Regeln berichtigt',
    text:
      'Der Rechner nannte die Kombination mit dem höchsten Monatsnetto „empfohlen“ und zeigte nicht, was bei der Steuererklärung ' +
      'nachkommt. Jetzt steht zu jeder Kombination die Nachzahlung oder Erstattung dabei, und IV/IV ohne Faktor ist als eigene Zeile da.',
    punkte: [
      { rechner: ['steuerklassen-vergleich-rechner'], text: 'Bei gleichen Gehältern empfahl er manchmal „IV/IV mit Faktor“. Einen Faktor gibt es dann nicht; die Zeile entfällt.' },
      { rechner: ['steuerklassen-vergleich-rechner'], text: 'Elterngeld, Arbeitslosengeld, Krankengeld und Kurzarbeitergeld haben eigene Stichtage. Vorher stand dort für alle dieselbe Regel.' },
      { rechner: ['steuerklassen-vergleich-rechner'], text: 'Der Wechsel braucht den amtlichen Vordruck oder Mein ELSTER, nicht nur ein formloses Schreiben. Der Faktor gilt bis zum Ende des Folgejahres.' },
      { rechner: ['steuerklassen-vergleich-rechner'], text: 'Neu: eigene Angabe zu Kindern in der Pflegeversicherung, Hinweis bei Minijobs, Rechnung für Sachsen.' },
    ],
    quellen: [
      { titel: '§ 39f EStG: Faktorverfahren', url: `${GII}/estg/__39f.html` },
      { titel: '§ 39 EStG: Lohnsteuerabzugsmerkmale', url: `${GII}/estg/__39.html` },
      { titel: '§ 153 SGB III: Leistungsentgelt', url: `${GII}/sgb_3/__153.html` },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'verbesserung',
    titel: 'Kündigungsfrist-Rechner: Wochenenden und halbe Monate',
    text:
      'Fällt der letzte Tag für die Klage oder für die Meldung innerhalb von drei Tagen auf ein Wochenende oder einen Feiertag, ' +
      'genügt der nächste Werktag. Das steht jetzt dabei. Und wer bei der Frist aus dem Vertrag „2,5“ einträgt, bekommt einen ' +
      'Hinweis; vorher rechnete der Rechner mit 2.',
    rechner: ['kuendigungsfrist-rechner'],
    quellen: [
      { titel: '§ 222 ZPO: Fristberechnung', url: `${GII}/zpo/__222.html` },
      { titel: '§ 26 SGB X: Fristen und Termine', url: `${GII}/sgb_10/__26.html` },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Kündigungsfrist-Rechner: Vertrag, Meldefrist und Hinweise richtiggestellt',
    text:
      'Das berechnete Ende stimmte, einige Aussagen daneben nicht. Der Text erlaubte im Vertrag längere Fristen nur für ' +
      'Arbeitnehmer; das Gesetz verbietet genau das. Neu ist: Der Rechner nimmt auch Fristen wie „sechs Wochen zum ' +
      'Quartalsende“ aus dem Vertrag und prüft, ob sie der gesetzlichen Frist vorgehen.',
    punkte: [
      { rechner: ['kuendigungsfrist-rechner'], text: 'Arbeitsuchend melden müssen Sie sich spätestens drei Monate vor dem Ende. Die drei Tage gelten nur, wenn weniger Zeit bleibt. Der Rechner nennt jetzt das Datum, bei einer Kündigung durch den Arbeitgeber auch den letzten Tag für eine Klage.' },
      { rechner: ['kuendigungsfrist-rechner'], text: 'Der Hinweis auf den Kündigungsschutz kam erst nach sieben Monaten. Nach dem Gesetz genügt es, dass das Arbeitsverhältnis länger als sechs Monate besteht.' },
      { rechner: ['kuendigungsfrist-rechner'], text: 'Ging die Kündigung vor dem ersten Arbeitstag zu, stand dort eine falsche Betriebszugehörigkeit. Jetzt heißt es „noch nicht begonnen“.' },
      { rechner: ['kuendigungsfrist-rechner'], text: 'Fehlt ein Datum, steht dort jetzt, welche Angabe fehlt. Vorher verschwand das Ergebnis ohne Erklärung. Dasselbe gilt für alle anderen Rechner mit Datum oder Uhrzeit.' },
    ],
    quellen: [
      { titel: '§ 622 BGB: Kündigungsfristen bei Arbeitsverhältnissen', url: `${GII}/bgb/__622.html` },
      { titel: '§ 1 KSchG: Sozial ungerechtfertigte Kündigungen', url: `${GII}/kschg/__1.html` },
      { titel: 'Bundesarbeitsgericht, 29.01.2015, 2 AZR 280/14: vertragliche gegen gesetzliche Frist', url: 'https://www.bundesarbeitsgericht.de/entscheidung/2-azr-280-14/' },
    ],
  },
  {
    datum: '2026-12-28',
    art: 'korrektur',
    titel: 'Arbeitslosengeld: Meldung, Steuerklasse und Nebenjob richtig erklärt',
    text:
      'Die berechneten Beträge stimmten, im Text standen mehrere Regeln falsch. Arbeitslos melden können Sie sich auch online, ' +
      'nicht nur persönlich. Wer sich zu spät arbeitsuchend meldet, bekommt eine Woche lang kein Arbeitslosengeld, nicht bis zu drei Wochen.',
    punkte: [
      { rechner: ['arbeitslosengeld-rechner'], text: 'Eine geänderte Steuerklasse zählt ab dem Tag der Änderung, bei Ehepaaren unter Bedingungen. Der Text sagte, sie wirke erst bei einem späteren Anspruch.' },
      { rechner: ['arbeitslosengeld-rechner'], text: 'Für einen höheren Freibetrag muss der Nebenjob in den letzten 18 Monaten mindestens zwölf Monate lang gelaufen sein, nicht 18.' },
      { rechner: ['arbeitslosengeld-rechner'], text: 'Eine Sperrzeit von zwölf Wochen kürzt die Bezugsdauer um mindestens ein Viertel, nicht um höchstens ein Viertel.' },
    ],
    quellen: [
      { titel: '§ 38 SGB III: Rechte und Pflichten der Arbeitsuchenden', url: `${GII}/sgb_3/__38.html` },
      { titel: '§ 153 SGB III: Leistungsentgelt', url: `${GII}/sgb_3/__153.html` },
      { titel: '§ 159 SGB III: Ruhen bei Sperrzeit', url: `${GII}/sgb_3/__159.html` },
    ],
  },
  {
    datum: '2026-12-27',
    art: 'korrektur',
    titel: 'Elterngeld: Monate mit Mutterschaftsgeld auf den Tag genau',
    text:
      'Mit Mutterschaftsgeld nahm der Rechner immer an, dass zwei Lebensmonate verbraucht sind, bei Mehrlingen drei. Nach dem ' +
      'Gesetz genügt ein einziger Tag, damit der ganze Monat zählt. Kommt das Kind fünf Tage vor dem Termin, sind es oft drei ' +
      'Monate. Das ist wichtig, wenn der andere Elternteil seine Monate plant.',
    punkte: [
      { rechner: ['elterngeld-rechner'], text: 'Mit dem Geburtsdatum rechnet der Rechner jetzt taggenau. Für die Tage nach dem Mutterschutz kommt anteilig Elterngeld dazu, bei 2.500 € Netto und Geburt am 20. Mai 2026 sind das 216,67 €.' },
      { rechner: ['elterngeld-rechner'], text: 'Kam das Kind mindestens sechs Wochen zu früh, gibt es mehr Monate Basiselterngeld. Sie zählen mit, sobald Geburt und errechneter Termin eingetragen sind.' },
    ],
    quellen: [
      { titel: '§ 3 BEEG: Anrechnung von anderen Einnahmen', url: `${GII}/beeg/__3.html` },
      { titel: '§ 4 BEEG: Bezugsdauer, Anspruchsumfang', url: `${GII}/beeg/__4.html` },
      { titel: 'Familienportal: Kann ich Elterngeld und Mutterschaftsleistungen bekommen?', url: 'https://familienportal.de/familienportal/familienleistungen/elterngeld/faq/kann-ich-elterngeld-und-mutterschaftsleistungen-bekommen--124776' },
    ],
  },
  {
    datum: '2026-12-27',
    art: 'korrektur',
    titel: 'Elterngeld: ElterngeldPlus bei Teilzeit war zu niedrig',
    text:
      'Wer nach der Geburt in Teilzeit arbeitet, sah für ElterngeldPlus zu wenig, zum Teil nur die Hälfte. Bei 2.000 € Netto ' +
      'vorher und 1.200 € danach zeigte der Rechner 260 € im Monat, richtig sind 520 €. Wer damit geplant hat, sollte neu ' +
      'rechnen. Halbiert wird nach dem Gesetz nur die Obergrenze, nicht der Betrag.',
    punkte: [
      { rechner: ['elterngeld-rechner'], text: 'Bei Drillingen und Vierlingen zählte nur ein Kind für den Mehrlingszuschlag. Richtig sind 300 € im Monat für jedes weitere Kind, bei Drillingen also 600 €.' },
      { rechner: ['elterngeld-rechner'], text: 'Neu ist der Schalter für Mütter mit Mutterschaftsgeld. Die ersten Lebensmonate zählen bei ihnen schon mit, von zwölf Monaten werden deshalb rund zehn ausgezahlt.' },
      { rechner: ['elterngeld-rechner'], text: 'Die Einkommensgrenze von 175.000 € gilt für Kinder, die ab dem 1. April 2025 geboren sind. Im Jahr davor waren es 200.000 €, auch für Alleinerziehende. Dort stand 150.000 €.' },
      { rechner: ['elterngeld-rechner'], text: 'Auch in den Texten stand Falsches: Pflegeeltern bekommen kein Elterngeld, der Partnerschaftsbonus läuft zwei bis vier Monate, und in der Steuererklärung gehört Elterngeld in den Hauptvordruck.' },
    ],
    quellen: [
      { titel: '§ 4a BEEG: Berechnung von Basiselterngeld und ElterngeldPlus', url: `${GII}/beeg/__4a.html` },
      { titel: '§ 2a BEEG: Geschwisterbonus und Mehrlingszuschlag', url: `${GII}/beeg/__2a.html` },
      { titel: '§ 28 BEEG: Übergangsvorschrift', url: `${GII}/beeg/__28.html` },
      { titel: 'Familienportal: Wie viel Elterngeld kann ich bekommen?', url: 'https://familienportal.de/familienportal/familienleistungen/elterngeld/faq/wie-viel-elterngeld-kann-ich-bekommen--124616' },
    ],
  },
  {
    datum: '2026-12-27',
    art: 'korrektur',
    titel: 'Elternzeit und Mutterschutz rechneten in vier Fällen falsch, Spritkosten und Wertverlust mit Quellen',
    text:
      'Der Elternzeit-Rechner zog den Mutterschutz nicht vom Anspruch der Mutter ab. Der Mutterschutz-Rechner lag bei einer ' +
      'Geburt vor dem Termin, bei privat Versicherten und im Minijob falsch. Wer in den letzten Monaten damit geplant hat, ' +
      'sollte neu rechnen.',
    punkte: [
      { rechner: ['elternzeit-rechner'], text: 'Der Mutterschutz nach der Geburt zählt zu den 36 Monaten der Mutter. Nach zwölf Monaten Elternzeit bleiben ihr rund 22 Monate, angezeigt wurden 24. Zeiten, die es nicht gibt, nimmt der Rechner nicht mehr an, zum Beispiel nach dem 8. Geburtstag oder mehr als 24 Monate nach dem 3. Geburtstag.' },
      { rechner: ['elternzeit-rechner'], text: 'Zwölf Wochen Mutterschutz und eine Geburt vor dem errechneten Termin lassen sich jetzt angeben.' },
      { rechner: ['mutterschutz-rechner'], text: 'Kommt das Kind vor dem Termin, werden die ausgefallenen Tage hinten angehängt, auch wenn es keine Frühgeburt ist. Vier Tage früher heißt 60 statt 56 Tage nach der Geburt. Der Rechner tat das nur bei Frühgeburten.' },
      { rechner: ['mutterschutz-rechner'], text: 'Privat Versicherten zeigte der Rechner das volle Netto. Der Arbeitgeber zahlt aber nur das Netto abzüglich 13 € am Tag, dazu kommen einmalig höchstens 210 €. Bei 2.500 € Netto sind es 2.110 € im Monat.' },
      { rechner: ['mutterschutz-rechner'], text: 'Auch im Minijob zahlt der Arbeitgeber einen Zuschuss, wenn das Netto über 390 € im Monat liegt. Der Rechner zeigte keinen.' },
      { rechner: ['spritkosten-rechner'], text: 'Werte ohne Quelle sind durch gemessene ersetzt. Autobahntankstellen sind im Schnitt 33 Cent je Liter teurer, nicht 15 bis 25. Fahrräder an der Heckklappe kosten mehr Sprit als eine Dachbox, dort stand das Gegenteil.' },
      { rechner: ['wertverlust-auto-rechner'], text: 'Als Grund für den schnelleren Wertverlust von E-Autos stand noch das Ende der Förderung. Seit 2026 gibt es wieder eine, und die Restwerte der E-Autos sind gestiegen.' },
    ],
    quellen: [
      { titel: '§ 15 BEEG: Anspruch auf Elternzeit', url: `${GII}/beeg/__15.html` },
      { titel: '§ 3 MuSchG: Schutzfristen vor und nach der Entbindung', url: `${GII}/muschg_2018/__3.html` },
      { titel: '§ 20 MuSchG: Zuschuss zum Mutterschaftsgeld', url: `${GII}/muschg_2018/__20.html` },
      { titel: 'ADAC: Autobahntankstellen im Schnitt um 33 Cent je Liter teurer', url: 'https://presse.adac.de/meldungen/adac-ev/verkehr/autobahntankstellen-im-schnitt-um-33-cent-je-liter-teurer.html' },
      { titel: 'ADAC: Fahrradträger im Vergleich', url: 'https://www.adac.de/rund-ums-fahrzeug/ausstattung-technik-zubehoer/zubehoer/fahrradtraeger/' },
    ],
  },
  {
    datum: '2026-12-27',
    art: 'korrektur',
    titel: 'Elf Rechner: Aussagen zu Urlaub, Miete, Teilzeit und Autos berichtigt',
    text:
      'Bei einer eigenen Nachprüfung sind falsche Aussagen in den Texten aufgefallen. Zwei Stellen betreffen auch die Anzeige: ' +
      'Der Mietpreisbremse-Rechner nannte in manchen Fällen eine Höchstmiete, die nicht gilt, und der Wertverlust-Rechner ' +
      'behandelte jedes Premiumauto und jeden SUV als besonders wertstabil.',
    punkte: [
      { rechner: ['urlaubstage-rechner'], text: 'Wer während des Jahres von Vollzeit auf weniger Arbeitstage wechselt, behält den bis dahin erworbenen Urlaub ungekürzt. Dort stand, er sei umzurechnen. Bei 30 Tagen und einem Wechsel von fünf auf drei Tage zum 1. Juli sind es 24 Tage.' },
      { rechner: ['mietrechner'], text: 'Eine Staffelmiete muss jede Erhöhung in Euro nennen, „+3 %“ genügt nicht. Die Mietpreisbremse gilt für jede Staffel, nicht nur für die Miete zu Beginn. Bei einer Nebenkostenpauschale gibt es keine Nachzahlung.' },
      { rechner: ['mietpreisbremse-rechner'], text: 'Bei Neubau und anderen Ausnahmen zeigte die Aufschlüsselung trotzdem eine Höchstmiete und eine Differenz. Jetzt steht dort, dass die Grenze nicht gilt.' },
      { rechner: ['teilzeit-rechner', 'elternzeit-rechner'], text: 'Der Anspruch auf Teilzeit gilt ab mehr als 15 Beschäftigten beim Arbeitgeber, nicht im einzelnen Betrieb. Wer in der Elternzeit bei einem anderen Arbeitgeber arbeiten will, braucht die Zustimmung des eigenen.' },
      { rechner: ['reichweiten-rechner', 'spritkosten-rechner'], text: 'Verbrenner brauchen im Alltag im Schnitt 17 bis 21 % mehr als vom Hersteller angegeben, so Messungen der EU-Kommission. Auf der einen Seite stand „meist nah am Normwert“, auf der anderen 15 bis 30 % ohne Quelle.' },
      { rechner: ['leasingfaktor-rechner', 'wertverlust-auto-rechner'], text: 'Teure Autos galten als wertstabiler, Kleinwagen als weniger wertstabil. Prognosen von JD Power Schwacke zeigen das nicht. Die Auswahl „Premium / SUV“ heißt jetzt „Besonders wertstabiles Modell“ und passt nur für wenige Autos.' },
      { rechner: ['protein-rechner'], text: 'Als sicher nennt die europäische Behörde EFSA rund 1,7 g je kg Körpergewicht am Tag, nicht 1,6.' },
      { rechner: ['kaffee-kosten-rechner'], text: 'Zwei Tassen Café to go am Tag kosten in 30 Jahren rund 77.000 €, im Text standen 76.000.' },
    ],
    quellen: [
      { titel: 'Bundesarbeitsgericht, 10.02.2015, 9 AZR 53/14 (F)', url: 'https://www.bundesarbeitsgericht.de/wp-content/uploads/2021/01/9-AZR-53-14--F.pdf' },
      { titel: '§ 557a BGB: Staffelmiete', url: `${GII}/bgb/__557a.html` },
      { titel: '§ 8 TzBfG: Anspruch auf Teilzeit', url: `${GII}/tzbfg/__8.html` },
      { titel: 'EU-Kommission: Verbrauch von Pkw im Alltag', url: 'https://climate.ec.europa.eu/news-other-reads/news/publication-real-world-co2-emissions-and-fuel-consumption-cars-and-vans-collected-2022-2024-07-26_en' },
    ],
  },
  {
    datum: '2026-12-26',
    art: 'korrektur',
    titel: 'Zwölf Rechner: Urlaub, Miete, Preise und Vergleiche berichtigt',
    text:
      'Bei einer eigenen Prüfung sind falsche Aussagen und veraltete Beträge aufgefallen. Betroffen waren vor allem die Rundung ' +
      'von Urlaubstagen und die Ausnahmen von der Mietpreisbremse. Beispiele in den Texten kommen jetzt aus derselben Rechnung ' +
      'wie das Ergebnis.',
    punkte: [
      { rechner: ['urlaubstage-rechner', 'teilzeit-rechner'], text: 'Halbe Urlaubstage wurden immer aufgerundet. Das gilt nur im Eintritts- oder Austrittsjahr, wenn es Zwölftel gibt. 28 Urlaubstage bei einer 3-Tage-Woche sind 16,8 Tage, nicht 17.' },
      { rechner: ['teilzeit-rechner'], text: 'Sechs Arbeitstage in Teilzeit bei fünf in Vollzeit lassen sich jetzt berechnen, vorher verschwand das Ergebnis ohne Hinweis. Brückenteilzeit gibt es erst bei mehr als 45 Beschäftigten, nicht ab 45.' },
      { rechner: ['mietpreisbremse-rechner', 'mietrechner'], text: 'Möblierte Wohnungen fallen unter die Mietpreisbremse, dort stand das Gegenteil. War die Vormiete schon höher, rechnet der Mietpreisbremse-Rechner jetzt mit ihr als Obergrenze.' },
      { rechner: ['mietpreisbremse-rechner', 'mietrechner', 'indexmiete-rechner'], text: 'Die Mietrechtsreform hat der Bundestag am 17. Dezember 2026 beschlossen, in Kraft ist sie noch nicht. Die Seiten sagen, was sich ändern soll.' },
      { rechner: ['indexmiete-rechner'], text: 'Für eine neue Heizung nach dem Gebäudeenergiegesetz darf eine Indexmiete nicht zusätzlich steigen, das fehlte im Text.' },
      { rechner: ['mietrechner'], text: 'Die Mieten je Quadratmeter haben jetzt eine Quelle. Für das Wohngeld zählt nicht die Vergleichsmiete, dort gelten Höchstbeträge nach der Mietenstufe der Gemeinde.' },
      { rechner: ['abo-rechner'], text: 'Netflix stand mit 14 statt 15,99 €, Spotify mit 12 statt 12,99 € und ChatGPT Plus mit 20 statt 22,99 € in der Auswahl.' },
      { rechner: ['kaffee-kosten-rechner'], text: 'Ein Vollautomat für 300 € ist gegenüber zwei Tassen Café to go am Tag nach etwa 1,5 Monaten bezahlt, nicht nach 2 bis 3.' },
      { rechner: ['lieferservice-rechner'], text: 'Ein Lieferpass für 4,99 € im Monat lohnt sich schon ab zwei Bestellungen im Monat, nicht erst ab 4 bis 5. Die Angabe „50–70 € im Monat laut Studien“ hatte keine Quelle und ist weg.' },
      { rechner: ['protein-rechner'], text: 'Der Rechner nannte bis zu 2,3 g je kg Körpergewicht und hielt 2,5 g für unbedenklich. Jetzt endet er bei 2,0 g, dem oberen Wert der Deutschen Gesellschaft für Ernährung für Sport.' },
      { rechner: ['reichweiten-rechner'], text: 'Auf der Autobahn rechnet er mit 50 % mehr Verbrauch als in der Stadt. Im Text standen 25 %.' },
      { rechner: ['bremsweg-rechner'], text: 'Der Abstand „halber Tacho“ entspricht 1,8 Sekunden Fahrzeit, nicht 1,5. Auf Eis ist der Bremsweg gut fünfmal so lang wie auf trockener Straße, im Text stand das Dreifache.' },
      { rechner: ['leasingfaktor-rechner'], text: 'Statt eines „Branchenschnitts“ ohne Quelle stehen dort die Durchschnitte von LeasingMarkt.de für 2025: 0,62 insgesamt, 0,61 bei privaten Anfragen.' },
    ],
    quellen: [
      { titel: '§ 5 BUrlG: Teilurlaub', url: `${GII}/burlg/__5.html` },
      { titel: 'Bundesarbeitsgericht, 08.05.2018, 9 AZR 578/17', url: 'https://www.bundesarbeitsgericht.de/entscheidung/9-azr-578-17/' },
      { titel: '§ 549 BGB: Ausnahmen für Wohnraum', url: `${GII}/bgb/__549.html` },
      { titel: 'Bundestag: Mietrechtsreform (BT-Drs. 21/9936)', url: 'https://dserver.bundestag.de/btd/21/099/2109936.pdf' },
    ],
  },
  {
    datum: '2026-12-26',
    art: 'korrektur',
    titel: 'Eingaben mit Komma, Tausenderpunkt und Bruch richtig gelesen',
    text:
      'Einige Rechner haben Zahlen falsch gelesen oder in der Anzeige gerundet. Jetzt rechnet und zeigt jeder Rechner die ' +
      'Zahl, die im Feld steht. Lässt sich eine Eingabe nicht lesen, steht das dabei.',
    punkte: [
      { rechner: ['abo-rechner'], text: 'Wer einen Betrag auf 9,99 € änderte, bekam 999 € gerechnet. Außerdem stammen Durchschnittswerte wie 62 € im Monat jetzt aus benannten Studien.' },
      { rechner: ['durchschnitt-rechner'], text: 'Kommazahlen im Textfeld wurden zerlegt: Aus 1,7; 2,3; 3,0 wurden sechs Werte und der Durchschnitt 2,67 statt 2,33.' },
      { rechner: ['rezept-umrechner'], text: '1.500 g galten als 1,5 g. Brüche wie 1/2 und 1 1/2 liest er jetzt auch, und kleine Mengen wie ein Viertel Teelöffel rundet er nicht mehr auf das Doppelte.' },
      { rechner: ['zufallszahl-generator'], text: 'Mit dem Minimum 0 kam nie eine 0, und ein Maximum wie 1.000 mit Tausenderpunkt galt als 1.' },
      { rechner: ['abfindungsrechner'], text: '7,6 Jahre Betriebszugehörigkeit zählten als 7. Nach § 1a KSchG sind es 8, weil mehr als sechs Monate ein volles Jahr sind.' },
      { rechner: ['urlaubstage-rechner', 'teilzeit-rechner'], text: 'Halbe Urlaubstage fielen weg: 27,5 zählten als 27.' },
      { rechner: ['leasingfaktor-rechner', 'bremsweg-rechner'], text: 'Der Rechenweg zeigte gerundete Eingaben, zum Beispiel 250 statt 249,99 €. Das Ergebnis stimmte.' },
      { rechner: ['mietpreisbremse-rechner'], text: 'Aus 72,5 m² wurden in der Beschriftung 73 m². Der Hinweis zu Orten ohne Mietpreisbremse unterscheidet jetzt Mietpreisüberhöhung (Ordnungswidrigkeit) und Mietwucher (strafbar).' },
      { rechner: ['reichweiten-rechner', 'protein-rechner'], text: 'Akkugröße und Körpergewicht standen gerundet im Ergebnis.' },
      { rechner: ['kaffee-kosten-rechner'], text: 'Kaffeeverbrauch nach dem Deutschen Kaffeeverband für 2025: rund 161 Liter pro Kopf. Vorher standen dort 164 und 168 Liter.' },
      { rechner: ['lieferservice-rechner'], text: 'Ein leeres Feld für den Bestellwert führt jetzt zu einem Hinweis statt zu einem Ergebnis.' },
    ],
  },
  {
    datum: '2026-12-26',
    art: 'korrektur',
    titel: 'Leeres Feld: Hinweis statt falschem Ergebnis',
    text:
      'Wer ein Eingabefeld leerte, bekam in 115 Rechnern ein Ergebnis, das mit 0 gerechnet war. In 99 Rechnern verschwand ' +
      'es ohne Erklärung. Jetzt steht dort, welche Angabe noch fehlt. Freiwillige Felder dürfen leer bleiben. Sind alle ' +
      'Felder ausgefüllt, ändert sich an den Ergebnissen sonst nichts.',
    punkte: [
      { rechner: ['mietpreisbremse-rechner'], text: 'Ohne Wohnfläche stand dort „Ihre Miete ist zulässig“.' },
      { rechner: ['laminat-rechner'], text: 'Ohne Paketgröße zeigte er „Infinity Pakete“.' },
      { rechner: ['fliesenbedarf-rechner'], text: 'Ohne Fliesenpreis nannte er Kleber und Fugenmasse „Materialkosten gesamt“. Jetzt steht dabei, dass die Fliesen fehlen.' },
      { rechner: ['wahrer-stundenlohn'], text: 'Ein Bruttogehalt mit Tausenderpunkt wie 3.500 las er als 3,50 €.' },
      { rechner: ['afa-rechner'], text: 'Ohne Nutzungsdauer schrieb er den ganzen Betrag im ersten Jahr ab.' },
      { rechner: ['indexmiete-rechner'], text: 'Ohne Datum der letzten Anpassung stand dort „erst ab Invalid Date möglich“.' },
      { rechner: ['zugewinnausgleich-rechner'], text: 'Ohne Heiratsjahr stand dort „VPI für Jahr NaN nicht verfügbar“.' },
      { rechner: ['bruchrechner'], text: 'Ein leerer Zähler zählte als 0.' },
      { rechner: ['durchschnitt-rechner'], text: 'Beim gewichteten Mittel zählte eine Zeile ohne Wert als 0 und veränderte das Ergebnis.' },
    ],
    alleRechner: true,
  },
  {
    datum: '2026-12-26',
    art: 'verbesserung',
    titel: 'Stromverbrauch in Wohnung und Haus jetzt aus der BDEW-Studie',
    text:
      'Die Werte für Wohnung und Haus stammen jetzt aus derselben Studie wie der Durchschnitt darüber, so passen beide Tabellen ' +
      'zusammen. Zwei Personen brauchen in der Wohnung im Schnitt 1.993 kWh im Jahr, im Einfamilienhaus 2.817 kWh. Mit ' +
      'elektrischem Warmwasser sind es 2.630 und 3.337 kWh. Am Rechenweg und an Ihrem Ergebnis ändert sich nichts.',
    punkte: [
      { rechner: ['stromkosten-rechner'], text: 'Tabelle „Wohnung oder Haus“, FAQ zum Haushalt mit zwei Personen und der Absatz zum Stromsparen. Eine eigene Zeile für fünf Personen gibt es nicht mehr, die Studie fasst vier und mehr Personen zusammen.' },
      { rechner: ['stromvergleich-rechner'], text: 'FAQ zum durchschnittlichen Haushalt.' },
    ],
    quellen: [
      { titel: 'BDEW: Stromverbrauch im Haushalt 2025 (Langfassung)', url: 'https://www.bdew.de/media/documents/BDEW_Stromverbrauchsanalyse_20260520_Langfassung_FINAL_Y5imF1o.pdf' },
    ],
  },
  {
    datum: '2026-12-25',
    art: 'korrektur',
    titel: 'Wärmepumpe und Heizkosten: Preise mit Quellen, gleiche Wärme im Vergleich',
    text:
      'Beide Rechner arbeiteten mit Preisen und Verbräuchen ohne Quelle. Im Wärmepumpen-Rechner kostete Heizöl 11 ct/kWh, im ' +
      'Heizkostenrechner 13, dazu galt jede eingekaufte Kilowattstunde Gas oder Öl als Wärme, als hätte ein Kessel keine ' +
      'Verluste. Jetzt stammen die Preise aus dem Monitoringbericht der Bundesnetzagentur, von der EU-Kommission, dem ' +
      'Pelletinstitut und der AGFW, und die Verluste sind eingerechnet. Wer bisher 2.000 € Gas im Jahr bezahlt, spart mit ' +
      'den Startwerten 764 statt 544 € im Jahr. Weil eine Wärmepumpe nach ausgewerteten Angeboten im Mittel eher 35.000 als ' +
      '30.000 € kostet, dauert es mit 30 % Förderung trotzdem rund 35 Jahre, bis sie bezahlt ist.',
    punkte: [
      { rechner: ['waermepumpen-rechner'], text: 'Bei Öl, Nachtspeicher und Fernwärme fiel Ihre eingetragene Jahresrechnung für die Wärmepumpe unter den Tisch, der Rechner nahm eine Schätzung. Jetzt zählt sie, und Sie können den Preis Ihrer Heizung, die Jahresarbeitszahl und die Wartung selbst eintragen.' },
      { rechner: ['waermepumpen-rechner'], text: 'Zur Förderung standen drei falsche Angaben da: Der Vertrag wird vor dem Antrag geschlossen, aber mit einer Bedingung für die Zusage. Die Jahresarbeitszahl muss für jede Wärmepumpe mindestens 3,0 sein, nicht 3,8 bei Erdwärme. Der Klimageschwindigkeitsbonus sinkt ab Februar 2027 und bleibt nicht bis Ende 2028 bei 20 %.' },
      { rechner: ['heizkosten-rechner'], text: 'Die Vergleichstabelle nutzte feste Werte, egal was Sie eintrugen. Jetzt rechnet sie Ihren Verbrauch auf die anderen Heizungen um. Fernwärme kostet im Schnitt 15,6 statt 14 ct/kWh, Strom für Wärmepumpen 26 statt 28 ct. Ist der Verbrauch unbekannt, hilft ein Schätzwert nach Baujahr.' },
      { rechner: ['photovoltaik-rechner', 'balkon-solar-rechner'], text: 'Die eingesparte Menge CO₂ rechnet jetzt mit 344 statt 380 g je Kilowattstunde, dem Wert des deutschen Strommix 2025.' },
    ],
    quellen: [
      { titel: 'Bundesnetzagentur: Monitoringbericht Energie 2026', url: 'https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf' },
      { titel: 'Fraunhofer ISE: Wärmepumpen im Bestand', url: 'https://www.ise.fraunhofer.de/de/forschungsprojekte/wp-qs-im-bestand.html' },
      { titel: 'dena: KWW-Technikkatalog Wärmeplanung 2026', url: 'https://www.kww-halle.de/angebote/infothek/detail/kww-technikkatalog-waermeplanung-begleitdokument' },
      { titel: 'Umweltbundesamt: Strommix 2025', url: 'https://www.umweltbundesamt.de/themen/klima-energie/energieversorgung/strom-waermeversorgung-in-zahlen' },
    ],
  },
  {
    datum: '2026-12-25',
    art: 'korrektur',
    titel: 'Umzugskosten: Umzugsfirma war zu teuer geschätzt',
    text:
      'Der Rechner nahm für die Umzugsfirma 25 bis 45 € je m² an, ohne Quelle. Ab 60 m² lag das über den Durchschnittswerten ' +
      'der Sparkasse, bei 120 m² in der Stadt um die Hälfte. Dazu sprang der Preis: Vom 2. in ein 1. OG kosteten 100 m² über ' +
      '500 km 4.025 €, über 501 km 5.175 €. Jetzt rechnet er mit Grundpreis, Wohnfläche, Kilometern und Treppen und zeigt eine ' +
      'Spanne. Für 60 m² über 50 km sind das 950 bis 1.590 €, vorher standen 1.725 € da. Der Vergleich mit veröffentlichten ' +
      'Preisen steht auf der Seite.',
    punkte: [
      { rechner: ['umzugskosten-rechner'], text: 'Selbstumzug: Bei zwei Fuhren zählte der Rechner die Kilometer nur für eine. Jetzt stimmen Fuhren, Miettage, Mehrkilometer, Diesel und Lkw-Maut, und Sie wählen Ihren Führerschein.' },
      { rechner: ['umzugskosten-rechner'], text: 'Die Pauschale von 964 € für einen beruflichen Umzug gilt nur, wenn Sie vorher und nachher eine eigene Wohnung haben, sonst sind es 193 €. Die 643 € gibt es für Ehepartner und ledige Kinder, nicht für jede Person im Haushalt.' },
      { rechner: ['umzugskosten-rechner'], text: 'Der Nachsendeauftrag kostet 31,90 €, nicht 30 €.' },
    ],
    quellen: [
      { titel: 'Sparkasse: Umzugskosten', url: 'https://www.sparkasse.de/pk/ratgeber/wohnen/zu-hause/umzugskosten.html' },
      { titel: '§ 10 BUKG: Pauschale für sonstige Umzugsauslagen', url: `${GII}/bukg_1990/__10.html` },
      { titel: 'Deutsche Post: Nachsendeservice', url: 'https://www.deutschepost.de/de/n/nachsendeservice.html' },
    ],
  },
  {
    datum: '2026-12-25',
    art: 'korrektur',
    titel: 'Steuererstattung: Handwerker und Gewerkschaftsbeitrag falsch gerechnet',
    text:
      'Handwerkerkosten liefen zusammen mit Putzhilfe und Gartenpflege bis 4.000 € Abzug. Das Gesetz erlaubt für Handwerker ' +
      'höchstens 1.200 € im Jahr: Bei 10.000 € Arbeitskosten standen 2.000 € da. Der Gewerkschaftsbeitrag zählt seit 2026 ' +
      'zusätzlich zum Pauschbetrag von 1.230 €, der Rechner hatte ihn damit verrechnet. Bei 40.000 € Brutto und 400 € Beitrag ' +
      'fehlten dadurch bis zu 113 €. Beides hat jetzt ein eigenes Feld.',
    punkte: [
      { rechner: ['steuererstattung-rechner'], text: 'Spenden zählen höchstens bis 20 % des Gesamtbetrags der Einkünfte. Vorher rechnete der Rechner ohne Grenze.' },
      { rechner: ['pendlerpauschale-rechner', 'steuererstattung-rechner'], text: 'Ohne eigenes Auto sind höchstens 4.500 € Pendlerpauschale im Jahr absetzbar. Das stand nur im Text, jetzt warnen beide Rechner ab diesem Betrag.' },
      { rechner: ['umzugskosten-rechner'], text: 'Handwerker und Umzugsfirma teilen sich keinen Höchstbetrag: Für die Umzugsfirma gelten 4.000 €, für Handwerker eigene 1.200 €.' },
      { rechner: ['stromvergleich-rechner'], text: 'Der Schalter „Ökostrom bevorzugt“ ist weg. Er schlug ohne Beleg 2 ct/kWh auf. Laut Bundesnetzagentur kostete Ökostrom im April 2026 im Schnitt 37,31 ct/kWh, alle Verträge zusammen 37,96 ct.' },
    ],
    quellen: [
      { titel: '§ 35a EStG: Handwerker und haushaltsnahe Dienstleistungen', url: `${GII}/estg/__35a.html` },
      { titel: '§ 9a EStG: Gewerkschaftsbeiträge neben dem Pauschbetrag', url: `${GII}/estg/__9a.html` },
      { titel: '§ 10b EStG: Spenden', url: `${GII}/estg/__10b.html` },
      { titel: 'Bundesnetzagentur: Monitoringbericht Energie 2026', url: 'https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf' },
    ],
  },
  {
    datum: '2026-12-25',
    art: 'korrektur',
    titel: 'Stromrechner: Durchschnittsverbrauch jetzt einheitlich und mit Quelle',
    text:
      'Für einen Haushalt mit vier Personen standen im Stromkosten-Rechner 4.250 und 4.500 kWh auf derselben Seite, beide ' +
      'ohne Quelle. Jetzt nennen beide Stromrechner den Durchschnitt der BDEW-Studie: 4.175 kWh bei vier und mehr Personen, ' +
      '2.551 kWh bei zwei. Neu ist eine Tabelle, die Wohnung und Haus unterscheidet. Ihr eigenes Ergebnis ändert sich nicht, ' +
      'solange Sie Ihren Verbrauch selbst eintragen.',
    punkte: [
      { rechner: ['stromkosten-rechner'], text: 'Für zwei Personen in einer Wohnung standen 2.500 kWh da. Laut Stromspiegel sind es 1.900 kWh, mit elektrischem Warmwasser 2.500 kWh. Die Ersparnis durch einen Wallbox-Tarif war falsch gerechnet, der Satz ist ersetzt.' },
      { rechner: ['stromvergleich-rechner'], text: 'Als Ersparnis durch einen Wechsel standen ohne Quelle 100 bis 300 € im Jahr da. Laut Bundesnetzagentur sind es im Schnitt rund 90 €, aus der Grundversorgung heraus rund 153 €. Die Kündigungsfrist beträgt bei Verträgen seit März 2022 höchstens einen Monat, nicht sechs Wochen.' },
      { rechner: ['steuererstattung-rechner'], text: 'An zwei Stellen stand als durchschnittliche Erstattung noch „rund 1.000 €“ statt 1.240 €.' },
    ],
    quellen: [
      { titel: 'BDEW: Stromverbrauch im Haushalt 2025', url: 'https://www.bdew.de/media/documents/BDEW_Stromverbrauchsanalyse_20260520_Kurzfassung_FINAL_T09F4Rr.pdf' },
      { titel: 'co2online: Stromspiegel', url: 'https://www.co2online.de/energie-sparen/strom-sparen/strom-sparen-stromspartipps/stromverbrauch-im-haushalt/' },
      { titel: 'Bundesnetzagentur (SMARD): Einzelhandelsdaten Strom und Gas', url: 'https://www.smard.de/page/home/topic-article/444/221452/einzelhandelsdaten-strom-und-gas' },
    ],
  },
  {
    datum: '2026-12-24',
    art: 'korrektur',
    titel: 'Steuererstattungs-Rechner: Der Durchschnitt war veraltet',
    text:
      'Als durchschnittliche Erstattung standen 1.063 € da, der Wert für 2020. Für 2022, das jüngste ausgewertete Jahr, ' +
      'nennt das Statistische Bundesamt 1.240 €. Der Rechner verglich Ihr Ergebnis mit dem alten Wert. An der Berechnung ' +
      'ändert sich nichts.',
    punkte: [
      { rechner: ['steuererstattung-rechner'], text: 'Für Pendler waren ohne Quelle 1.500 bis 3.000 € genannt. Der Satz ist gestrichen.' },
      { rechner: ['stromkosten-rechner'], text: 'Neben dem Verweis auf den Stromvergleich standen „bis zu 500 €“ Ersparnis, ebenfalls ohne Quelle. Die Zahl ist gestrichen.' },
    ],
    quellen: [{ titel: 'Statistisches Bundesamt: durchschnittliche Steuererstattung', url: 'https://www.destatis.de/DE/Themen/Staat/Steuern/Lohnsteuer-Einkommensteuer/im-fokus-steuererklaerung.html' }],
  },
  {
    datum: '2026-12-24',
    art: 'korrektur',
    titel: 'Taxi-Rechner: München rechnete seit Juli mit dem alten Tarif',
    text:
      'In München kostet der Kilometer seit dem 1. Juli 2026 ab sieben Kilometern 2,50 statt 2,70 €. Der Rechner nahm ' +
      'weiter durchgehend 2,70 € und lag bei 10 km mit 32,90 € um 60 Cent zu hoch. Neu hinterlegt ist auch der Hamburger ' +
      'Tarif ab dem 1. Februar 2027: Grundpreis 4,80 € und 2,80 € je Kilometer, ab neun Kilometern 2,10 €. Der Rechner ' +
      'stellt an dem Tag von selbst um.',
    punkte: [
      { rechner: ['taxi-rechner'], text: 'Der Zuschlag für ein Großraumtaxi war mit 6 bis 9 € angegeben, München verlangt 10 €. Der Stadt-Vergleich nennt jetzt auch beschlossene Tarife, etwa Köln ab dem 1. März 2027.' },
      { rechner: ['reisekosten-rechner'], text: 'In der Rechnung zur Autoanreise standen noch einmal 30 bis 60 Cent je Kilometer, angeblich laut ADAC. Auch dort stehen jetzt die ADAC-Werte, 56 und 38 Cent.' },
      { rechner: ['reisekosten-rechner'], text: 'Die Tageskosten je Reiseziel hatten keine Quelle, Südeuropa war mit 60 bis 120 € zu günstig. Laut Tourismusanalyse waren es 2025 mit Anreise 143 € in Spanien und 147 € in Griechenland.' },
      { rechner: ['autokosten-rechner', 'spritkosten-rechner'], text: '15.000 km im Jahr waren als Durchschnitt bezeichnet. Es ist ein Beispiel: Ein Auto fuhr 2025 laut Kraftfahrt-Bundesamt im Schnitt 10.616 km.' },
    ],
    quellen: [
      { titel: 'Landeshauptstadt München: Taxitarifordnung, Stand 01.07.2026', url: 'https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410.pdf' },
      { titel: 'Stadt Hamburg: neuer Taxitarif ab Februar 2027', url: 'https://www.hamburg.de/politik-und-verwaltung/behoerden/bvm/die-themen-der-behoerde/fuer-taxi-fahrgaeste/taxi-fahrpreise-410302' },
      { titel: 'Stiftung für Zukunftsfragen: Tourismusanalyse 2026', url: 'https://www.stiftungfuerzukunftsfragen.de/42-deutsche-tourismusanalyse-2026/' },
      { titel: 'Kraftfahrt-Bundesamt: Inländerfahrleistung 2025', url: 'https://www.kba.de/DE/Statistik/Kraftverkehr/VerkehrKilometer/vk_inlaenderfahrleistung/2025/2025_vk_kurzbericht.html' },
    ],
  },
  {
    datum: '2026-12-24',
    art: 'korrektur',
    titel: 'Autokosten-Rechner: Der Vergleich mit dem ADAC war falsch',
    text:
      'Der Rechner schrieb, ein Kompaktwagen koste laut ADAC im Schnitt 400 bis 600 € im Monat, und verglich jedes Ergebnis ' +
      'mit 500 €. Das sagt der ADAC nicht: Ein neuer VW Golf 1.5 TSI Trend kommt dort auf 705 € im Monat. Jetzt stehen ' +
      'einzelne ADAC-Werte mit Stand da. An der Berechnung ändert sich nichts.',
    punkte: [
      { rechner: ['autokosten-rechner'], text: 'Ab wann Carsharing günstiger ist, stand ohne Quelle da (10.000 bis 12.000 km im Jahr). Das Umweltbundesamt nennt 12.500 km.' },
      { rechner: ['autokosten-rechner'], text: 'Kündigungsfrist und Sonderkündigungsrecht der Kfz-Versicherung waren verwechselt: Der 30. November ist der normale Stichtag, nach einer Beitragserhöhung bleibt ein Monat ab der Mitteilung.' },
      { rechner: ['reisekosten-rechner'], text: 'Für die Vollkosten eines Autos standen 30 bis 60 Cent je Kilometer, angeblich laut ADAC. Dort sind es 56 Cent für einen neuen Golf und 38 Cent für das günstigste Modell.' },
      { rechner: ['taxi-rechner'], text: 'Für ein stehendes Auto waren 300 bis 600 € im Monat genannt. Jetzt stehen dort die Fixkosten aus dem Autokosten-Rechner, im Beispiel 307 €.' },
    ],
    quellen: [
      { titel: 'ADAC: Autokostenübersicht Herbst/Winter 2026', url: 'https://assets.adac.de/Autodatenbank/Autokosten/autokostenuebersicht.pdf' },
      { titel: 'Umweltbundesamt: Carsharing nutzen', url: 'https://www.umweltbundesamt.de/umwelttipps-fuer-den-alltag/mobilitaet/carsharing-nutzen' },
    ],
  },
  {
    datum: '2026-12-24',
    art: 'korrektur',
    titel: 'Autokosten-Rechner: Wertverlust nach Alter und Antrieb',
    text:
      'Der Wertverlust war zu niedrig, vor allem bei E-Autos und jungen Gebrauchtwagen. Ein neues E-Auto für 34.000 € ' +
      'verliert in fünf Jahren 20.162 statt 16.503 €. Bei einem einjährigen Benziner für 20.000 € sind es in drei Jahren ' +
      '5.749 statt 3.388 €. Autokosten- und Wertverlust-Rechner rechnen jetzt mit derselben Kurve.',
    punkte: [
      { rechner: ['autokosten-rechner'], text: 'Ein E-Auto startet mit 0 statt 150 € Kfz-Steuer.' },
      { rechner: ['autokosten-rechner'], text: 'Für den Anteil der Fixkosten standen im Text zwei verschiedene Werte (54 und 62 Prozent), richtig sind 54.' },
      { rechner: ['wertverlust-auto-rechner'], text: 'Ein Beispiel berief sich auf Angaben der DAT, die es so nicht gibt. Es ist jetzt als Annahme gekennzeichnet.' },
    ],
    quellen: [{ titel: 'DAT: Der Gebrauchtwagenmarkt im Oktober 2026', url: 'https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/' }],
  },
  {
    datum: '2026-12-24',
    art: 'neu',
    titel: 'E-Auto oder Verbrenner: neuer Kostenvergleich',
    text:
      'Vergleicht zwei Autos über die Haltedauer: Wertverlust, Strom oder Sprit, Versicherung, Wartung, Steuer, Wallbox und ' +
      'Förderung. Dazu, ab wie vielen Kilometern im Jahr sich das E-Auto lohnt.',
    rechner: ['eauto-verbrenner-rechner'],
  },
  {
    datum: '2026-12-24',
    art: 'korrektur',
    titel: 'Wertverlust-Rechner: E-Autos verlieren mehr als gerechnet',
    text:
      'Für E-Autos zeigte der Rechner einen zu hohen Restwert. Nach drei Jahren blieben von 30.000 € noch 16.073 €, richtig ' +
      'sind nach aktuellen Marktdaten 14.908 €. Benziner und Diesel sind unverändert.',
    rechner: ['wertverlust-auto-rechner'],
    quellen: [{ titel: 'DAT: Der Gebrauchtwagenmarkt im Oktober 2026', url: 'https://www.dat.de/news/der-gebrauchtwagenmarkt-im-oktober-2026/' }],
  },
  {
    datum: '2026-12-24',
    art: 'verbesserung',
    titel: 'Verweise in den Texten sind als Links zu erkennen',
    text:
      'In den Texten unter den Rechnern sahen Verweise auf andere Rechner aus wie gewöhnlicher Text. ' +
      'Jetzt sind sie blau und unterstrichen.',
    alleRechner: true,
  },
  {
    datum: '2026-12-23',
    art: 'verbesserung',
    titel: 'Änderungen je Rechner nachlesen',
    text:
      'Neben dem Datum „Aktualisiert am“ steht jetzt auf jeder Rechnerseite ein Link zu den Änderungen dieses Rechners. ' +
      'Vorher standen auf dieser Seite nur Nutzerwünsche.',
    alleRechner: true,
  },
  {
    datum: '2026-12-23',
    art: 'gesetz',
    titel: 'Stromsteuer 2027: 0,1 statt 2,05 ct/kWh',
    text:
      'Von Januar bis Dezember 2027 gilt eine gesenkte Stromsteuer. Beide Rechner nennen sie jetzt und sagen, was sie ' +
      'ausmacht: mit Mehrwertsteuer rund 2,3 Cent je Kilowattstunde, bei 3.500 kWh etwa 81 € im Jahr.',
    rechner: ['stromkosten-rechner', 'stromvergleich-rechner'],
    quellen: [{ titel: 'Haushaltsbegleitgesetz 2027, BGBl. 2026 I Nr. 393', url: 'https://www.recht.bund.de/bgbl/1/2026/393/VO.html' }],
  },
  {
    datum: '2026-12-23',
    art: 'gesetz',
    titel: 'EEG 2027: neue Einspeisevergütung für Photovoltaik',
    text:
      'Der Photovoltaik-Rechner fragt jetzt, wann die Anlage in Betrieb geht. Für neue Dachanlagen ab Januar 2027 rechnet ' +
      'er mit 7,0 ct/kWh, wenn sie kleiner als 20 kWp sind. Ab 20 kWp gibt es keine feste Vergütung mehr. Die Genehmigung ' +
      'der EU-Kommission stand am 22. Dezember 2026 noch aus.',
    rechner: ['photovoltaik-rechner'],
    quellen: [{ titel: 'EEG 2027, Gesetzesbeschluss, BR-Drs. 735/26', url: 'https://dserver.bundestag.de/brd/2026/0735-26.pdf' }],
  },
  {
    datum: '2026-12-23',
    art: 'korrektur',
    titel: 'Rechenwege gehen auch mit Nachkommastellen auf',
    text:
      'In 33 Rechnern zeigte der Rechenweg gerundete Zahlen, obwohl mit den genauen gerechnet wurde. Beim ' +
      'E-Auto-Ladekosten-Rechner stand bei 21,5 kWh „22 kWh × 0,65 € = 13,98 €“. Die Ergebnisse stimmten, die gezeigte ' +
      'Rechnung nicht.',
    rechner: [
      'akku-ladezeit-rechner', 'aufloesung-seitenverhaeltnis-rechner', 'bildschirmgroesse-ppi-rechner', 'download-rechner',
      'dpi-druck-rechner', 'eauto-ladekosten-rechner', 'eauto-ladezeit-rechner', '1rm-rechner', 'ffmi-rechner',
      'ftp-rechner', 'grundumsatz-rechner', 'internetgeschwindigkeit-rechner', 'kalorienbedarf-rechner',
      'kalorienverbrauch-rechner', 'kfz-steuer-rechner', 'kw-ps-umrechner', 'laufband-steigung-rechner',
      'makronaehrstoffe-rechner', 'megapixel-rechner', 'netzteil-watt-rechner', 'powerbank-rechner',
      'reifengroesse-rechner', 'reis-wasser-rechner', 'schritte-kilometer-rechner', 'schwimm-pace-rechner',
      'stromverbrauch-geraete-rechner', 'trinkmenge-rechner', 'umzugskosten-rechner', 'usv-laufzeit-rechner',
      'video-dateigroesse-rechner', 'vo2max-rechner', 'wertverlust-auto-rechner', 'beton-rechner',
    ],
  },
  {
    datum: '2026-12-23',
    art: 'korrektur',
    titel: 'Baufinanzierung: falscher Verweis entfernt',
    text:
      'Der Text versprach, der Mietrechner zeige, ob sich Kaufen gegenüber Mieten lohnt. Das rechnet er nicht. Der ' +
      'Halbsatz ist gestrichen.',
    rechner: ['baufinanzierung-rechner'],
  },
  {
    datum: '2026-12-23',
    art: 'verbesserung',
    titel: 'Eingabefelder eindeutig beschriftet',
    text:
      'Ab dem zweiten Gerät im Energiekosten-Rechner und bei den Prüfungsnoten im Abi-Rechner führte die Beschriftung zum ' +
      'ersten Feld. Screenreader lesen jetzt an jedem Feld die richtige vor.',
    rechner: ['energiekosten-rechner', 'abi-rechner'],
  },
  {
    datum: '2026-12-22',
    art: 'gesetz',
    titel: 'Neue Werte: Spritpreise, Strompreis, Verbraucherpreisindex',
    text:
      'Super E10 kostet im Bundesschnitt 1,842 €, Diesel 2,056 € je Liter (ADAC, 16. Dezember 2026). Haushaltsstrom liegt ' +
      'im Mittel bei 37,3 ct/kWh (BDEW, Oktober 2026). Der Verbraucherpreisindex steht für November 2026 bei 125,9 (Destatis).',
    rechner: [
      'spritkosten-rechner', 'autokosten-rechner', 'reichweiten-rechner', 'reisekosten-rechner', 'eauto-ladekosten-rechner',
      'stromverbrauch-geraete-rechner', 'poolkosten-rechner', 'energiekosten-rechner', 'stromkosten-rechner',
      'photovoltaik-rechner', 'indexmiete-rechner', 'zugewinnausgleich-rechner',
    ],
    quellen: [{ titel: 'Destatis: Verbraucherpreisindex', url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Verbraucherpreisindex/_inhalt.html' }],
  },
  {
    datum: '2026-12-22',
    art: 'korrektur',
    titel: 'Texte, die an alten Preisen hingen',
    text: 'Beim Umstellen der Preise fielen Sätze auf, die schon vorher nicht mehr stimmten.',
    punkte: [
      { rechner: ['spritkosten-rechner'], text: 'Der Abschnitt zur besten Tankzeit war überholt. Von April bis Dezember 2026 dürfen Tankstellen nur um 12 Uhr erhöhen, deshalb ist Sprit kurz vorher am günstigsten.' },
      { rechner: ['autokosten-rechner'], text: 'Der Fixkostenanteil im Beispiel beträgt 54 statt 62 Prozent. Das Elektroauto startet mit 0,37 statt 0,35 € je kWh.' },
      { rechner: ['stromkosten-rechner'], text: 'Eine Antwort zählte den Grundpreis doppelt.' },
      { rechner: ['zugewinnausgleich-rechner'], text: 'Das Beispiel wich um 1 € vom Rechner ab, weil es mit gerundeten Zwischenwerten rechnete.' },
    ],
    quellen: [{ titel: 'ADAC: Wann ist Tanken am günstigsten?', url: 'https://www.adac.de/verkehr/tanken-kraftstoff-antrieb/tipps-zum-tanken/spritpreise-tagesverlauf/' }],
  },
  {
    datum: '2026-12-22',
    art: 'neu',
    titel: 'E-Auto-Förderrechner',
    text:
      'Berechnet den Zuschuss für neue Elektroautos und Plug-in-Hybride nach Haushaltseinkommen und Kinderzahl, dazu ' +
      'Antragsfrist und Haltedauer.',
    rechner: ['eauto-foerderung-rechner'],
    quellen: [{ titel: 'Förderrichtlinie vom 19.05.2026 (BMUKN)', url: 'https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Foerderprogramme/foerderrichtlinie_e-auto_foerderung_bf.pdf' }],
  },
  {
    datum: '2026-12-22',
    art: 'korrektur',
    titel: 'E-Auto-Förderrechner: leeres Feld zählte als 0 €',
    text:
      'Am Tag des Starts zeigte der Rechner eine zu hohe Förderung, wenn nur ein Steuerbescheid eingetragen war: Das leere ' +
      'Feld galt als Einkommen von 0 €. Jetzt bittet er um beide Bescheide.',
    rechner: ['eauto-foerderung-rechner'],
    quellen: [{ titel: 'BAFA: Häufige Fragen zur E-Auto-Förderung', url: 'https://www.bafa.de/DE/Energie/Energieeffizienz/E-Auto_Foerderung_2026/Haeufige_Fragen/Haeufige_Fragen_node.html' }],
  },
  {
    datum: '2026-12-17',
    art: 'verbesserung',
    titel: 'Minijob-Rechner: Grenzen mit Jahreszahl',
    text:
      'Die Grenze von 603 € steht jetzt an jeder Stelle mit dem Jahr 2026. Ab Januar 2027 sind es 633 €.',
    rechner: ['minijob-rechner'],
  },

  // ── November 2026 ──────────────────────────────────────────────────────────────────────────────
  {
    datum: '2026-11-29',
    art: 'korrektur',
    titel: 'Arbeitstage-Rechner: Brückentage und Feiertage',
    text:
      'Zu Weihnachten 2026 standen dort „mit 3 Urlaubstagen über 8 freie Tage“. Richtig sind höchstens 6 am Stück; mit 4 ' +
      'Urlaubstagen werden es 10. Brandenburg hat 12 statt 10 gesetzliche Feiertage, weil Ostersonntag und Pfingstsonntag ' +
      'dort im Gesetz stehen. Neu ist die Antwort auf die Frage, wie viele Arbeitstage 2027 hat: 253 bis 256, je nach Land.',
    rechner: ['arbeitstage-rechner'],
  },
  {
    datum: '2026-11-28',
    art: 'verbesserung',
    titel: 'Bruchrechner: Eingabe am Handy erklärt',
    text:
      'Am Handy hat die Zahlentastatur keinen Schrägstrich. Die Anleitung sagt jetzt, dass Zähler und Nenner dort einzeln ' +
      'eingetragen werden.',
    rechner: ['bruchrechner'],
  },
  {
    datum: '2026-11-25',
    art: 'gesetz',
    titel: 'Minijob ab 2027: höhere Pauschale zur Krankenversicherung',
    text:
      'Arbeitgeber zahlen für gewerbliche Minijobs ab dem 1. Januar 2027 17,5 statt 13 Prozent. Der Rechner stellt am ' +
      'Stichtag um.',
    rechner: ['minijob-rechner'],
    quellen: [{ titel: '§ 249b SGB V', url: `${GII}/sgb_5/__249b.html` }],
  },
  {
    datum: '2026-11-25',
    art: 'korrektur',
    titel: 'Minijob-Rechner: über der Grenze ist es kein Minijob',
    text:
      'Oberhalb von 603 € rechnete er mit den Pauschalen des Minijobs weiter. Bei 1.500 € zeigte er dadurch ein Netto in ' +
      'Höhe des Bruttos. Jetzt verweist er dort auf den Midijob-Rechner.',
    rechner: ['minijob-rechner'],
  },
  {
    datum: '2026-11-25',
    art: 'verbesserung',
    titel: 'Minijob-Grenze mit Jahreszahl in fünf weiteren Rechnern',
    text: 'Wo 603 € steht, steht jetzt auch 2026 dabei, damit der Satz nach dem Jahreswechsel nicht falsch wird.',
    rechner: ['nebenjob-rechner', 'hochrechner', 'stundenlohn-rechner', 'bafoeg-rechner', 'teilzeit-rechner'],
  },
  {
    datum: '2026-11-25',
    art: 'verbesserung',
    titel: 'Keine Seite breiter als das Handy',
    text: 'Auf schmalen Bildschirmen musste man einige Seiten seitlich schieben. Seither passt jede Seite ab 320 Pixel Breite.',
    alleRechner: true,
  },
  {
    datum: '2026-11-04',
    von: '2026-11-03',
    art: 'verbesserung',
    titel: 'Barrierefreiheit: Felder, Schalter und Tabellen',
    text:
      '321 Eingabefelder auf 207 Seiten hatten keine Beschriftung, die ein Screenreader vorlesen kann. Das ist behoben. ' +
      'Schalter sagen jetzt ihren Zustand an, breite Tabellen lassen sich mit der Tastatur bedienen.',
    alleRechner: true,
  },

  // ── Oktober 2026 ───────────────────────────────────────────────────────────────────────────────
  {
    datum: '2026-10-29',
    art: 'gesetz',
    titel: 'Vorbereitet auf den 1. Januar 2027',
    text:
      'Mindestlohn und Minijob-Grenze wechseln in diesen Rechnern am Stichtag von selbst. Ohne die Änderung hätte der ' +
      'Stundenlohn-Rechner 14,00 € im Januar 2027 noch als „über dem Mindestlohn“ eingeordnet, obwohl dann 14,60 € gelten.',
    rechner: ['stundenlohn-rechner', 'hochrechner', 'minijob-rechner', 'nebenjob-rechner', 'bafoeg-rechner', 'aufstiegs-bafoeg-rechner', 'brutto-netto-rechner'],
    quellen: [{ titel: 'Fünfte Mindestlohnanpassungsverordnung', url: `${GII}/milov5/BJNR10C0A0025.html` }],
  },
  {
    datum: '2026-10-29',
    art: 'korrektur',
    titel: 'Ein Monat hat 4,333 Wochen, nicht 4,33',
    text:
      'Mehrere Beispiele rechneten mit 4,33 Wochen im Monat, die Rechner mit 52 ÷ 12. Beide gehen jetzt gleich vor. Der ' +
      'Energiekosten-Rechner teilt die Jahreskosten durch zwölf, statt die Wochenkosten mal 4,33 zu nehmen.',
    rechner: ['ueberstunden-rechner', 'streaming-kosten-rechner', 'energiekosten-rechner'],
  },
  {
    datum: '2026-10-27',
    art: 'korrektur',
    titel: 'Netto pro Stunde: 173,33 statt 160 Monatsstunden',
    text:
      'Der Brutto-Netto-Rechner zählte vier Wochen je Monat, bei 40 Wochenstunden also 160. Richtig sind ' +
      '40 × 52 ÷ 12 = 173,33. Bei 3.500 € brutto zeigt er jetzt 13,46 € netto pro Stunde, vorher waren es 14,58 €. Betroffen ' +
      'waren auch der Mindestlohn-Hinweis im selben Rechner und die Seite „Mindestlohn netto“.',
    rechner: ['brutto-netto-rechner'],
  },
  {
    datum: '2026-10-21',
    art: 'gesetz',
    titel: 'Kindergeld ohne Antrag ab 2027',
    text:
      'Ab 2027 kann die Familienkasse nach einer Geburt auf den Antrag verzichten. Der Text sagt, für wen das zuerst gilt. ' +
      'Berichtigt: Der elektronische Antrag ist der Regelfall, eine Geburtsurkunde wird nur bei Auslandsbezug gebraucht.',
    rechner: ['kindergeld-rechner'],
    quellen: [{ titel: 'Gesetz zum Kindergeld ohne Antrag, BGBl. 2026 I Nr. 307', url: 'https://www.recht.bund.de/bgbl/1/2026/307/VO.html' }],
  },
  {
    datum: '2026-10-21',
    art: 'korrektur',
    titel: 'Fristen und Kalenderdaten: teils einen Tag daneben',
    text: 'Zeitumstellung und Monatsenden verschoben einzelne Daten. Diese Rechner waren betroffen:',
    punkte: [
      { rechner: ['kuendigungsfrist-rechner'], text: 'Bei Zugang am 17. September 2026 nannte er für Arbeitnehmer den 31. statt den 15. Oktober. Entscheidend ist außerdem die Betriebszugehörigkeit beim Zugang der Kündigung, nicht am Ende der Frist.' },
      { rechner: ['elternzeit-rechner'], text: 'Der Beginn der Elternzeit und die Anmeldefrist lagen über die Zeitumstellung hinweg einen Tag zu früh.' },
      { rechner: ['zyklusrechner'], text: 'Im Kalender fehlte die Markierung am ersten Perioden- und am ersten fruchtbaren Tag.' },
      { rechner: ['geburtstag-rechner'], text: 'Der 10.000. Lebenstag lag bei manchen Geburtsdaten einen Tag zu früh.' },
      { rechner: ['arbeitstage-rechner'], text: 'Für Oktober 2026 zählte er in Nordrhein-Westfalen 21 statt 22 Arbeitstage.' },
      { rechner: ['buergergeld-rechner'], text: 'Der Juli 2026 zählte noch als Bürgergeld statt als Grundsicherungsgeld.' },
      { rechner: ['gefrierdauer-rechner'], text: 'Bei Lagerzeiten unter einem Monat stand als Haltbarkeitsdatum der Einfriertag.' },
    ],
    quellen: [{ titel: '§ 622 BGB', url: `${GII}/bgb/__622.html` }],
  },
  {
    datum: '2026-10-21',
    art: 'verbesserung',
    titel: 'Gehaltsvergleich und Kaffee-Wasser-Rechner',
    text: 'Zwei kleinere Änderungen:',
    punkte: [
      { rechner: ['gehaltsvergleich'], text: 'Das Ergebnis heißt jetzt „mehr als … Prozent“ der Vergleichsgruppe und lässt sich nicht mehr falsch herum lesen.' },
      { rechner: ['kaffee-wasser-rechner'], text: 'Beim Wechsel der Rechenrichtung übernimmt er das letzte Ergebnis als Eingabe.' },
    ],
  },
  {
    datum: '2026-10-21',
    art: 'verbesserung',
    titel: 'Besser lesbar im hellen und dunklen Modus',
    text: 'Schrift und Farbflächen erreichen auf allen Seiten den Kontrast der Richtlinie WCAG 2.1 AA.',
    alleRechner: true,
  },
  {
    datum: '2026-10-20',
    art: 'korrektur',
    titel: 'Alle Beispiele nachgerechnet: Steuern',
    text:
      'Im Oktober 2026 haben wir die Beispiele zu allen 206 Rechnern nachgerechnet und mit Gesetzen und Quellen verglichen. ' +
      'Dabei fielen Fehler auf, die wir in diesen Tagen behoben haben. Bei den Steuerrechnern:',
    punkte: [
      { rechner: ['steuerklassen-vergleich-rechner'], text: 'Er rechnet nach dem amtlichen Programmablaufplan 2026. Bei 55.000 und 35.000 € beträgt die Jahressteuer 11.140 statt 13.374 €.' },
      { rechner: ['riester-rechner'], text: 'Der Steuersatz folgt aus dem Einkommen, statt fest 35 Prozent zu betragen. Mindest- und Höchstbetrag gelten bei Paaren je Person.' },
      { rechner: ['afa-rechner'], text: 'Die degressive Abschreibung ist nur noch in den Zeiträumen wählbar, die das Gesetz nennt.' },
      { rechner: ['spenden-rechner'], text: 'Er zeigte bei den Startwerten 100 Prozent Grenzsteuersatz, richtig sind 35 Prozent. Die Ersparnis stimmte.' },
      { rechner: ['gmbh-geschaeftsfuehrer-rechner'], text: 'Für beherrschende Geschäftsführer in der gesetzlichen Krankenversicherung fehlten die Beiträge. Das Netto im Startbeispiel sinkt von 4.451 auf 3.712 €.' },
      { rechner: ['erbschaftsteuer-rechner'], text: 'Ohne Altersangabe setzte er für Kinder den höchsten Versorgungsfreibetrag an. Bei 500.000 € zeigte er 3.360 statt 11.000 € Steuer.' },
      { rechner: ['schenkungssteuer-rechner'], text: 'Der Erwerb wird auf volle 100 € abgerundet, wie es das Gesetz vorsieht.' },
      { rechner: ['steuererstattung-rechner', 'pendlerpauschale-rechner'], text: 'Werbungskosten wirken nur, soweit sie über dem Pauschbetrag von 1.230 € liegen. Vorher war die Ersparnis zu hoch.' },
      { rechner: ['splitting-rechner'], text: 'Gefragt ist jetzt das zu versteuernde Einkommen je Partner. Vorher fragte er nach dem Brutto und zog davon nur 1.266 € ab.' },
      { rechner: ['einkommensteuer-rechner', 'steuerprogression-rechner'], text: 'Texte zu Solidaritätszuschlag und Spitzensteuersatz auf die Werte 2026 berichtigt.' },
      { rechner: ['mwst-rueckerstattung-rechner'], text: 'Die Auszahlung für Touristen war zu hoch angesetzt. Als Richtwert gelten 25 Prozent der Mehrwertsteuer.' },
    ],
  },
  {
    datum: '2026-10-20',
    art: 'korrektur',
    titel: 'Alle Beispiele nachgerechnet: Arbeit, Familie und Sozialleistungen',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['krankengeld-rechner'], text: 'Er zog zu wenig Sozialabgaben ab. Bei 3.500 € brutto und einem Kind sind es 1.853 statt 1.985 € im Monat.' },
      { rechner: ['arbeitslosengeld-rechner'], text: 'Tagesentgelt und Abzüge folgen jetzt dem Gesetz. Kirchensteuer wird nicht mehr abgezogen.' },
      { rechner: ['kurzarbeitergeld-rechner'], text: 'Im Jahr 2026 kann Kurzarbeitergeld bis zu 24 Monate laufen, nicht nur 12.' },
      { rechner: ['midijob-rechner'], text: 'Der Text überschätzte den Mehrbetrag des Arbeitgebers. Bei 1.500 € sind es 14,78 €.' },
      { rechner: ['rentenrechner'], text: 'Besteuerungsanteil 2026 von 84 Prozent, dazu Kranken- und Pflegebeiträge der Rentner.' },
      { rechner: ['elterngeld-rechner'], text: 'Die Gesamtsumme zählte 14 Monate, auch wenn nur ein Elternteil Elterngeld bezieht. Das sind höchstens 12.' },
      { rechner: ['mutterschutz-rechner'], text: 'Der Tag der Geburt fehlte. Die Schutzfrist dauert im Regelfall 99 statt 98 Tage.' },
      { rechner: ['urlaubstage-rechner'], text: 'Wer nach der Wartezeit von sechs Monaten im selben Jahr noch da ist, bekommt den vollen Urlaub. Vorher kürzte der Rechner auch dann. Bei einer Sechs-Tage-Woche sind es mindestens 24 Tage.' },
      { rechner: ['elternzeit-rechner'], text: 'Kündigungsschutz ab dem dritten Geburtstag 14 statt 8 Wochen vor Beginn. Anträge gehen für Geburten ab Mai 2025 in Textform.' },
      { rechner: ['buergergeld-rechner'], text: 'Für Auszubildende unter 25 gilt der Freibetrag von 603 € plus Anteile darüber. Bei 800 € Verdienst sind es 980 statt 849 €.' },
      { rechner: ['unterhaltsrechner', 'ehegattenunterhalt-rechner'], text: 'Der Zahlbetrag wird nicht mehr ein zweites Mal aufgerundet: 512,50 statt 513 €. Das Beispiel zum Ehegattenunterhalt nutzt die richtige Einkommensgruppe.' },
      { rechner: ['scheidungskosten-rechner'], text: 'Eine Einigungsgebühr fällt für die Scheidung selbst nicht an und ist entfernt. Der Versorgungsausgleich zählt je Anrecht.' },
      { rechner: ['wohngeld-rechner'], text: 'Beispiele nach den Tabellen des Wohngeldgesetzes neu gerechnet.' },
      { rechner: ['pflegegeld-rechner'], text: 'Verhinderungs- und Kurzzeitpflege teilen sich einen Jahresbetrag von 3.539 €. Er stand dort zweimal.' },
      { rechner: ['bafoeg-rechner', 'aufstiegs-bafoeg-rechner'], text: 'Freibeträge der Eltern und Sozialpauschale auf den geltenden Stand gebracht.' },
      { rechner: ['freelancer-stundensatz-rechner'], text: 'Das Beispiel nutzt die Arbeitstage 2026: 1.278 Stunden und 52,98 € statt 1.200 Stunden und 56,43 €.' },
      { rechner: ['nettolohn-optimierer'], text: 'Ein Netto-Beispiel um knapp einen Euro berichtigt.' },
      { rechner: ['wahrer-stundenlohn'], text: 'Der Rechenweg nennt 173,33 und 203,07 Stunden, statt sie zu runden.' },
      { rechner: ['gehaltsvergleich'], text: 'Die Einordnung in Prozent war falsch berechnet, und der mittlere Verdienst ist aktualisiert.' },
    ],
  },
  {
    datum: '2026-10-20',
    art: 'korrektur',
    titel: 'Alle Beispiele nachgerechnet: Geld, Wohnen und Energie',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['stromvergleich-rechner', 'stromkosten-rechner'], text: 'Der Grundpreis war in den Vergleichspreisen doppelt enthalten.' },
      { rechner: ['photovoltaik-rechner'], text: 'Mit Speicher zeigte er mehr Eigenverbrauch, als der Haushalt überhaupt an Strom braucht. Einspeisesätze ab August 2026 nach der Bundesnetzagentur.' },
      { rechner: ['mietpreisbremse-rechner'], text: 'Wer innerhalb von 30 Monaten nach Mietbeginn rügt, bekommt zu viel gezahlte Miete ab Mietbeginn zurück. Vorher stand dort: erst ab der Rüge.' },
      { rechner: ['grundsteuer-rechner'], text: 'Das Bundesmodell rechnet jetzt nach den Vorschriften des Bewertungsgesetzes, mit Land, Mietniveau und Miteigentumsanteil.' },
      { rechner: ['nebenkosten-rechner'], text: 'Vergleichswerte aus dem Betriebskostenspiegel 2024: 2,67 € je Quadratmeter, mit allen Posten 3,68 €.' },
      { rechner: ['beton-rechner'], text: 'Lieferbeton war viel zu billig angesetzt: Eine kleine Platte kostet mit Mindermengenzuschlag rund 423 statt 99 €.' },
      { rechner: ['indexmiete-rechner', 'zugewinnausgleich-rechner'], text: 'Die Jahreswerte des Verbraucherpreisindex waren bis auf 2020 falsch und stammen jetzt aus der amtlichen Reihe.' },
      { rechner: ['baufinanzierung-rechner', 'poolkosten-rechner', 'dachflaechen-rechner', 'balkon-solar-rechner'], text: 'Beispielwerte neu gerechnet.' },
      { rechner: ['zinsrechner'], text: 'Das Kapital wurde jedes Jahr auf den Cent gerundet. Das machte im Startbeispiel einen Cent aus.' },
      { rechner: ['sparrechner', 'kreditrechner'], text: 'Beispiele neu gerechnet. Der Kredit im Beispiel kostet 192,86 statt 192,80 € im Monat.' },
    ],
    quellen: [{ titel: '§ 556g BGB', url: `${GII}/bgb/__556g.html` }],
  },
  {
    datum: '2026-10-20',
    art: 'gesetz',
    titel: 'Heizungsförderung: Bedingungen für Anträge ab 21. Juli 2026',
    text:
      'Förderfähig sind 28.000 statt 30.000 €, der Bonus für schnellen Umstieg beträgt 16 statt 20 Prozent, der ' +
      'Effizienzbonus entfällt, und der Einkommensbonus ist gestaffelt.',
    rechner: ['waermepumpen-rechner', 'heizkosten-rechner'],
  },
  {
    datum: '2026-10-20',
    art: 'korrektur',
    titel: 'Alle Beispiele nachgerechnet: Auto, Alltag und Technik',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['leasing-rechner'], text: 'Er schlug auf eine Rate, die die Mehrwertsteuer schon enthält, noch einmal 19 Prozent auf: 354,03 statt 297,50 €.' },
      { rechner: ['autokosten-rechner'], text: 'Er startete mit einem alten Spritpreis von 1,75 € je Liter.' },
      { rechner: ['kfz-steuer-rechner'], text: 'Für Autos mit Erstzulassung von Juli 2009 bis 2020 gelten eigene CO₂-Schwellen. Vorher rechnete er sie wie Neuwagen.' },
      { rechner: ['bussgeldrechner'], text: 'Eigene Tabelle für Lkw. Ein Fahrverbot droht bei leichteren Verstößen nur im Wiederholungsfall.' },
      { rechner: ['fuehrerschein-rechner'], text: 'Prüfungsgebühren auf 24,99 und 129,83 € aktualisiert.' },
      { rechner: ['kw-ps-umrechner'], text: 'Umrechnung mit dem genauen Faktor.' },
      { rechner: ['uhrzeitrechner'], text: 'Die Sommerzeit fehlte. Um 12 Uhr in Berlin ist es im Oktober in Tokio 19 Uhr, nicht 20 Uhr.' },
      { rechner: ['handykosten-rechner'], text: 'Bei monatlich kündbaren Verträgen zählte er das Gerät zwölfmal: 7.320 statt 720 € im Jahr.' },
      { rechner: ['streaming-kosten-rechner'], text: 'Preise der Anbieter auf Oktober 2026 aktualisiert.' },
      { rechner: ['waehrungsrechner'], text: 'Referenzkurse der EZB vom 19. Oktober 2026. Lew und Rubel sind entfallen.' },
      { rechner: ['schuhgroessen-rechner'], text: 'Eine gemeinsame Tabelle für die Zuordnung von EU-, UK-Größe und Zentimetern statt zweier, die sich widersprachen.' },
      { rechner: ['lebenszeit-rechner'], text: 'Lebenserwartung nach der Sterbetafel 2023/2025: Männer 78,8, Frauen 83,4 Jahre.' },
      { rechner: ['dm-euro-rechner'], text: 'Wer beim Umrechnen einfach halbiert, liegt 2,2 Prozent zu niedrig, nicht 2,3 Prozent.' },
      { rechner: ['tagerechner'], text: 'Der Umschalter sagt jetzt genau, welcher Tag nicht mitzählt.' },
      { rechner: ['einheiten-umrechner'], text: 'Ein Acre ist kein Morgen. Die Beschriftung ist berichtigt.' },
      { rechner: ['zufallszahl-generator'], text: 'Passwörter entstehen jetzt mit dem sicheren Zufallsgenerator des Browsers.' },
      { rechner: ['aufloesung-seitenverhaeltnis-rechner', 'powerbank-rechner', 'binaer-rechner', 'gleichungsrechner', 'potenz-rechner', 'primzahl-rechner'], text: 'Fachliche Ungenauigkeiten in Texten und Rechenwegen berichtigt.' },
      { rechner: ['usv-laufzeit-rechner'], text: 'Die Laufzeit ist jetzt als rechnerischer Höchstwert gekennzeichnet.' },
    ],
  },
  {
    datum: '2026-10-20',
    art: 'korrektur',
    titel: 'Alle Beispiele nachgerechnet: Gesundheit, Sport und Kochen',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['ssw-rechner', 'geburtstermin-rechner'], text: 'Über die Zeitumstellung hinweg fehlte ein Tag.' },
      { rechner: ['alkohol-abbau-rechner'], text: 'Der höchste Promillewert war um ein Zehntel zu niedrig, die Zeit bis null dadurch zu kurz. Er rechnet jetzt wie der Promillerechner.' },
      { rechner: ['alkoholgehalt-rechner'], text: 'Ein Standardglas hat 10 g Alkohol. Das entspricht 0,25 l Bier, nicht 0,33 l.' },
      { rechner: ['wasserbedarf-rechner', 'trinkmenge-rechner'], text: 'Der Gesamtbedarf stand dort als Trinkmenge. Beides ist jetzt getrennt: bei 75 kg 2,6 l insgesamt, davon 1,4 l aus Getränken.' },
      { rechner: ['whr-rechner'], text: 'Der Grenzwert der WHO für Männer liegt bei 0,90, nicht bei 1,00.' },
      { rechner: ['koerperfett-rechner', 'ffmi-rechner', 'idealgewicht-rechner', 'kalorienrechner'], text: 'Einordnung und Beispielwerte berichtigt.' },
      { rechner: ['schwangerschaft-gewicht-rechner'], text: 'Hinweis zu Zwillingen berichtigt.' },
      { rechner: ['sonnenschutz-rechner'], text: 'Die Zeiten beziehen sich auf UV-Index 8. Als Untergrenze gilt Lichtschutzfaktor 30.' },
      { rechner: ['schritte-rechner', 'schritte-kilometer-rechner'], text: 'Der Kalorienverbrauch war zu hoch: 8.000 Schritte sind im Beispiel 331 statt 392 kcal.' },
      { rechner: ['herzfrequenz-zonen-rechner'], text: 'Die meisten Gramm Fett pro Stunde verbrennt man bei mittlerem Tempo, nicht in den höchsten Zonen.' },
      { rechner: ['laufband-steigung-rechner'], text: 'Zwei Modelle widersprachen sich. Jetzt gilt die Laufgleichung des American College of Sports Medicine.' },
      { rechner: ['backzeit-rechner'], text: 'Beim Wechsel auf Umluft verlängerte er die Backzeit von 45 auf 57 Minuten. Sie bleibt gleich, wenn die Temperatur um 20 Grad sinkt.' },
      { rechner: ['backform-umrechner'], text: 'Kastenformen rechnet er über das Volumen, vorher blieb die Höhe unbeachtet.' },
      { rechner: ['zucker-umrechner'], text: 'Mengen für Ahornsirup, Honig und Agavendicksaft berichtigt.' },
      { rechner: ['kochzeit-rechner', 'naehrwert-rechner'], text: 'Einzelne Richtwerte und Beispielzahlen berichtigt.' },
    ],
  },
  {
    datum: '2026-10-19',
    art: 'korrektur',
    titel: 'Minijob und Midijob im Brutto-Netto-Rechner',
    text:
      'Bei einem Minijob mit 500 € zog der Rechner 108,75 € ab. Richtig sind 18,00 €, nur der Eigenanteil zur Rente. Im ' +
      'Übergangsbereich bis 2.000 € gelten gesenkte Beiträge: Bei 1.000 € bleiben 874,67 statt 782,00 €.',
    rechner: ['brutto-netto-rechner', 'midijob-rechner'],
    quellen: [{ titel: '§ 20 SGB IV', url: `${GII}/sgb_4/__20.html` }],
  },
  {
    datum: '2026-10-19',
    art: 'korrektur',
    titel: 'Minijob-Rechner: Privathaushalt und kleine Verdienste',
    text:
      'Im Privathaushalt trägt der Minijobber 13,6 Prozent zur Rente. Bei 603 € sind das 82,01 € statt 21,71 €. Unter 175 € ' +
      'Verdienst gilt ein Mindestbeitrag.',
    rechner: ['minijob-rechner'],
  },
  {
    datum: '2026-10-19',
    art: 'korrektur',
    titel: 'Nebenjob-Rechner neu gerechnet',
    text:
      'Im Minijob fehlte der Eigenanteil zur Rente: Von 450 € bleiben 433,80 €. In Steuerklasse VI schätzte er pauschal und ' +
      'zeigte 245,70 €. Mit der richtigen Lohnsteuer bleiben rund 377 €, dafür folgt oft eine Nachzahlung mit der Steuererklärung.',
    rechner: ['nebenjob-rechner'],
  },
  {
    datum: '2026-10-19',
    art: 'korrektur',
    titel: 'Kurzarbeitergeld nach dem Gesetzestext',
    text:
      'Er rechnete mit 21 statt 20 Prozent Sozialpauschale und zog Kirchensteuer ab. Im Beispiel mit 3.500 € und halber ' +
      'Arbeitszeit sind es 617,10 statt 610 €.',
    rechner: ['kurzarbeitergeld-rechner'],
    quellen: [{ titel: '§ 106 SGB III', url: `${GII}/sgb_3/__106.html` }],
  },
  {
    datum: '2026-10-19',
    art: 'korrektur',
    titel: 'Wahrer Stundenlohn: richtiges Netto, echte Arbeitstage',
    text:
      'Das Netto kam aus einer eigenen Schätzung, 2.197,69 statt 2.333,25 € bei 3.500 € brutto. Fahrt- und Essenskosten ' +
      'zählten außerdem auch an Urlaubs- und Feiertagen.',
    rechner: ['wahrer-stundenlohn'],
  },
  {
    datum: '2026-10-19',
    art: 'gesetz',
    titel: 'Betriebliche Altersvorsorge: Grenzen 2026',
    text:
      'Steuerfrei sind 676 €, frei von Sozialabgaben 338 € im Monat. Vorher stand dort die Grenze von 2024 (302 €).',
    rechner: ['nettolohn-optimierer', 'gehaltserhoehung-rechner'],
  },
  {
    datum: '2026-10-19',
    art: 'gesetz',
    titel: 'Raucher-Rechner: Schachtelpreis 2026',
    text: 'Eine Schachtel kostet im Schnitt 8,05 €, rund die Hälfte davon ist Tabaksteuer.',
    rechner: ['raucher-rechner'],
  },
  {
    datum: '2026-10-01',
    art: 'gesetz',
    titel: 'Energiesteuer auf Sprit bis Jahresende gesenkt',
    text:
      'Vom 1. Oktober bis 31. Dezember 2026 gelten 51,41 Cent je Liter Benzin und 33,00 Cent je Liter Diesel. Berichtigt: ' +
      'Der Text behauptete noch, die erste Senkung vom Mai laufe weiter. Sie endete am 30. Juni.',
    rechner: ['spritkosten-rechner'],
    quellen: [{ titel: 'Energiesteuergesetz', url: `${GII}/energiestg/` }],
  },

  // ── Juli bis September 2026 ────────────────────────────────────────────────────────────────────
  {
    datum: '2026-09-30',
    art: 'korrektur',
    titel: 'Bruchrechner rechnet exakt',
    text:
      'Bei sehr großen Zählern und Nennern gingen Stellen verloren, im Extremfall stand als Ergebnis 0. Jetzt rechnet er mit ' +
      'beliebig großen ganzen Zahlen. Ein gerundeter Dezimalwert steht mit ≈ statt mit =.',
    rechner: ['bruchrechner'],
  },
  {
    datum: '2026-09-23',
    art: 'korrektur',
    titel: 'Brutto-Netto-Rechner: Soli und Kirchensteuer',
    text:
      'Beide kamen aus einer Kurzformel statt aus dem amtlichen Programmablaufplan. Bei 8.000 € in Steuerklasse I zog er ' +
      '100,37 € Solidaritätszuschlag ab statt 13,62 €. Bei 4.500 € in Klasse IV mit zwei Kindern waren es 59,63 € ' +
      'Kirchensteuer statt 37,11 €.',
    rechner: ['brutto-netto-rechner', 'lohnsteuer-rechner', 'nettolohn-optimierer', 'gehaltserhoehung-rechner'],
    quellen: [{ titel: 'BMF: Programmablaufplan Lohnsteuer', url: 'https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/programmablaufplan.html' }],
  },
  {
    datum: '2026-09-02',
    art: 'verbesserung',
    titel: 'Zeitwert-Rechner kann Fahrzeuge',
    text:
      'In der Auswahl fehlte das Auto, obwohl die meisten danach suchen. Die Nutzungsdauern stammen jetzt aus der amtlichen ' +
      'Abschreibungstabelle.',
    rechner: ['zeitwert-rechner'],
  },
  {
    datum: '2026-08-13',
    von: '2026-08-12',
    art: 'gesetz',
    titel: 'Energiepreise aus einer gemeinsamen Quelle',
    text:
      'Sprit- und Strompreise stehen für alle Rechner an einer Stelle. Vorher konnten zwei Seiten verschiedene Preise ' +
      'nennen, und ein Teil war veraltet.',
    rechner: ['spritkosten-rechner', 'autokosten-rechner', 'reisekosten-rechner', 'eauto-ladekosten-rechner', 'stromverbrauch-geraete-rechner'],
  },
  {
    datum: '2026-08-12',
    art: 'verbesserung',
    titel: 'Bremsweg-Rechner mit physikalischer Ansicht',
    text: 'Neben der Faustformel rechnet er jetzt mit Fahrbahn und Reaktionszeit.',
    rechner: ['bremsweg-rechner'],
  },
  {
    datum: '2026-08-09',
    art: 'verbesserung',
    titel: 'Rechner ohne Internet nutzen',
    text: 'Wer möchte, speichert die Rechner im Browser und nutzt sie offline. Das ist freiwillig und lässt sich wieder abschalten.',
    alleRechner: true,
  },
  {
    datum: '2026-07-31',
    art: 'verbesserung',
    titel: 'DM-Euro-Rechner: 21 Währungen',
    text: 'Neben der D-Mark rechnet er die früheren Währungen der anderen Euro-Länder um, mit den festgelegten Kursen.',
    rechner: ['dm-euro-rechner'],
  },
  {
    datum: '2026-07-28',
    art: 'korrektur',
    titel: 'Schuhgrößen: Fußlänge und Leistenlänge verwechselt',
    text: 'Die Formel für die Fußlänge addierte zwei Größen, statt sie abzuziehen. Sie folgt jetzt der Norm ISO 19407.',
    rechner: ['schuhgroessen-rechner'],
  },
  {
    datum: '2026-07-23',
    art: 'verbesserung',
    titel: 'KI-Rechner rechnet mit den Formeln der Seite',
    text:
      'Wer seine Frage in Worten stellt, bekommt ein Ergebnis aus denselben Berechnungen wie in den Rechnern. Vorher ' +
      'rechnete die KI frei.',
  },
  {
    datum: '2026-07-22',
    art: 'verbesserung',
    titel: 'Ergebnisse als PDF speichern',
    text: 'Unter fast jedem Ergebnis gibt es einen Knopf, der Eingaben und Ergebnis als PDF ablegt.',
    alleRechner: true,
  },
  {
    datum: '2026-07-06',
    art: 'korrektur',
    titel: 'Wohngeld: Zuschlag für Heizkosten zu niedrig',
    text:
      'Die Seite nannte für eine Person 23,80 € im Monat. Nach dem Wohngeldgesetz sind es 110,40 €, bei fünf Personen ' +
      '225,40 € statt 51,00 €.',
    rechner: ['wohngeld-rechner'],
    quellen: [{ titel: '§ 12 WoGG', url: `${GII}/wogg/__12.html` }],
  },
  {
    datum: '2026-07-02',
    von: '2026-07-01',
    art: 'neu',
    titel: 'Sieben neue Rechner: Auto und Kochen',
    text: 'Bremsweg, Reifengröße, Leasingfaktor und Wertverlust, dazu Reis, Kaffee und die Garzeit von Fleisch.',
    rechner: [
      'bremsweg-rechner', 'reifengroesse-rechner', 'leasingfaktor-rechner', 'wertverlust-auto-rechner', 'reis-wasser-rechner',
      'kaffee-wasser-rechner', 'fleisch-garzeit-rechner',
    ],
  },
  {
    datum: '2026-07-01',
    art: 'gesetz',
    titel: 'Neue Werte zum 1. Juli 2026',
    text:
      'Ein Rentenpunkt ist 42,52 € wert (vorher 40,79 €). Bis 1.587,40 € netto im Monat ist Arbeitseinkommen vor Pfändung ' +
      'geschützt (vorher 1.555,00 €). Aus dem Bürgergeld wird das Grundsicherungsgeld, mit Freibeträgen für Vermögen nach Alter.',
    rechner: ['rentenrechner', 'witwenrente-rechner', 'pfaendungsrechner', 'buergergeld-rechner'],
    quellen: [
      { titel: '§ 850c ZPO', url: `${GII}/zpo/__850c.html` },
      { titel: '§ 12 SGB II', url: `${GII}/sgb_2/__12.html` },
    ],
  },
  {
    datum: '2026-07-01',
    von: '2026-06-30',
    art: 'neu',
    titel: 'Zwanzig neue Rechner: Technik und Sport',
    text: 'Je zehn Rechner für Technik und Sport, vom Download bis zum E-Auto-Laden und vom Grundumsatz bis zur Schwimmzeit.',
    rechner: [
      'download-rechner', 'akku-ladezeit-rechner', 'powerbank-rechner', 'aufloesung-seitenverhaeltnis-rechner', 'dpi-druck-rechner',
      'video-dateigroesse-rechner', 'netzteil-watt-rechner', 'usv-laufzeit-rechner', 'eauto-ladezeit-rechner', 'eauto-ladekosten-rechner',
      'vdot-rechner', 'laufband-steigung-rechner', 'ftp-rechner', 'schwimm-pace-rechner', 'schritte-kilometer-rechner', 'ffmi-rechner',
      'grundumsatz-rechner', 'kalorienbedarf-rechner', 'makronaehrstoffe-rechner', 'trinkmenge-rechner',
    ],
  },

  // ── Mai und Juni 2026 ──────────────────────────────────────────────────────────────────────────
  {
    datum: '2026-06-30',
    von: '2026-06-10',
    art: 'verbesserung',
    titel: 'Neue Erklärtexte mit Beispielen und Quellen',
    text:
      'Jeder der damals 178 Rechner bekam einen neuen Text mit nachgerechnetem Beispiel, häufigen Fragen und ' +
      'Quellenangaben. Dabei fielen einzelne falsche oder veraltete Werte auf, die eigene Einträge haben.',
    alleRechner: true,
  },
  {
    datum: '2026-06-26',
    art: 'korrektur',
    titel: 'Abi-Rechner: Note nach der amtlichen Formel',
    text:
      'Die Durchschnittsnote wird auf eine Stelle abgeschnitten, nicht gerundet. Eine 1,0 gibt es ab 823 Punkten. Vorher ' +
      'zeigte er dort 1,09.',
    rechner: ['abi-rechner'],
  },
  {
    datum: '2026-06-25',
    art: 'gesetz',
    titel: 'Degressive Abschreibung wieder möglich',
    text:
      'Für Anschaffungen von Juli 2025 bis Ende 2027 sind bis zu 30 Prozent im Jahr erlaubt. Der Rechner hatte sie ab 2026 ' +
      'gesperrt.',
    rechner: ['afa-rechner'],
    quellen: [{ titel: '§ 7 EStG', url: `${GII}/estg/__7.html` }],
  },
  {
    datum: '2026-06-25',
    art: 'gesetz',
    titel: 'Essenszuschuss 2026',
    text: 'Steuerfrei sind 7,67 € je Arbeitstag, bei 15 Tagen 115,05 € im Monat. Vorher rechneten beide Rechner mit alten Werten.',
    rechner: ['nettolohn-optimierer', 'gehaltserhoehung-rechner'],
  },
  {
    datum: '2026-06-23',
    art: 'korrektur',
    titel: 'Pflegegeld: Beträge waren veraltet',
    text:
      'Seit Januar 2025 sind die Leistungen 4,5 Prozent höher. Der Rechner zeigte noch die alten, bei Pflegegrad 2 zum ' +
      'Beispiel 332 statt 347 € im Monat.',
    rechner: ['pflegegeld-rechner'],
    quellen: [{ titel: '§ 37 SGB XI', url: `${GII}/sgb_11/__37.html` }],
  },
  {
    datum: '2026-06-22',
    art: 'korrektur',
    titel: 'Einkommensteuer: Beispiel berichtigt',
    text: 'Bei 50.000 € zu versteuerndem Einkommen sind es 10.548 € Einkommensteuer, nicht 9.758 €. Der Rechner selbst rechnete richtig.',
    rechner: ['einkommensteuer-rechner'],
    quellen: [{ titel: '§ 32a EStG', url: `${GII}/estg/__32a.html` }],
  },
  {
    datum: '2026-06-20',
    art: 'korrektur',
    titel: 'Firmenwagen: Preisgrenze für E-Autos bei 100.000 €',
    text:
      'Reine Elektroautos ab Juli 2025 versteuert man bis 100.000 € Listenpreis mit 0,25 Prozent. Der Rechner zog die Grenze ' +
      'noch bei 70.000 €. Bei 85.000 € war der angesetzte Vorteil deshalb doppelt so hoch wie richtig.',
    rechner: ['firmenwagen-rechner'],
    quellen: [{ titel: '§ 6 EStG', url: `${GII}/estg/__6.html` }],
  },
  {
    datum: '2026-06-19',
    art: 'neu',
    titel: 'Neue Kategorie Technik und drei Sportrechner',
    text: 'Internetgeschwindigkeit, Datenmengen, Megapixel, Stromverbrauch und Bildschirmgröße, dazu Kalorienverbrauch, VO2max und Maximalkraft.',
    rechner: [
      'internetgeschwindigkeit-rechner', 'datenmengen-umrechner', 'megapixel-rechner', 'stromverbrauch-geraete-rechner',
      'bildschirmgroesse-ppi-rechner', 'kalorienverbrauch-rechner', 'vo2max-rechner', '1rm-rechner',
    ],
  },
  {
    datum: '2026-06-18',
    art: 'korrektur',
    titel: 'Pendlerpauschale: nur volle Kilometer',
    text:
      'Angefangene Kilometer zählen nicht mit. 24,7 km gelten als 24, der Rechner rundete auf 25. Bei 220 Tagen waren das ' +
      '2.090,00 statt 2.006,40 €.',
    rechner: ['pendlerpauschale-rechner'],
    quellen: [{ titel: '§ 9 EStG', url: `${GII}/estg/__9.html` }],
  },
  {
    datum: '2026-06-17',
    art: 'gesetz',
    titel: 'Vom Bürgergeld zum Grundsicherungsgeld',
    text:
      'Der Text erklärt, was sich ab dem 1. Juli 2026 ändert: Vermittlung in Arbeit geht wieder vor, Sanktionen werden ' +
      'strenger, bestehende Bewilligungen laufen weiter.',
    rechner: ['buergergeld-rechner'],
    quellen: [{ titel: 'SGB II', url: `${GII}/sgb_2/` }],
  },
  {
    datum: '2026-06-11',
    art: 'korrektur',
    titel: 'Minijob-Grenze: 603 statt 602 €',
    text: 'Das Gesetz schreibt vor, auf volle Euro aufzurunden. Der Rechner rundete kaufmännisch.',
    rechner: ['minijob-rechner', 'midijob-rechner'],
    quellen: [{ titel: '§ 8 SGB IV', url: `${GII}/sgb_4/__8.html` }],
  },
  {
    datum: '2026-05-21',
    art: 'verbesserung',
    titel: 'Jede Rechnerseite nennt ihr Datum',
    text: 'Seither steht über jedem Rechner, wann er zuletzt aktualisiert wurde.',
    alleRechner: true,
  },
  {
    datum: '2026-05-08',
    art: 'korrektur',
    titel: 'Texte zu Soli und Steuertarif auf dem Stand 2026',
    text: 'Zwei Erklärtexte nannten noch die Soli-Freigrenze von 2024 und die Tarifzonen von 2025. Die Rechner nutzten schon die neuen Werte.',
    rechner: ['brutto-netto-rechner', 'einkommensteuer-rechner'],
  },
  {
    datum: '2026-05-04',
    art: 'korrektur',
    titel: 'Arbeitslosengeld: Steuerklassen V und VI',
    text: 'Die Lohnsteuer in diesen Klassen war nur geschätzt. Sie folgt jetzt dem amtlichen Programmablaufplan.',
    rechner: ['arbeitslosengeld-rechner'],
  },

  // ── April 2026 ─────────────────────────────────────────────────────────────────────────────────
  {
    datum: '2026-04-28',
    art: 'gesetz',
    titel: 'Mobilitätsprämie für Geringverdiener',
    text: 'Wer keine Einkommensteuer zahlt, kann ab dem 21. Kilometer eine Prämie bekommen. Der Text erklärt, wie.',
    rechner: ['pendlerpauschale-rechner'],
  },
  {
    datum: '2026-04-26',
    art: 'korrektur',
    titel: 'Zugewinnausgleich: Anfangsvermögen wird hochgerechnet',
    text:
      'Das Vermögen bei der Heirat zählt mit dem Kaufkraftverlust bis heute. Ohne diese Anpassung war der Ausgleich bei ' +
      'langen Ehen zu hoch.',
    rechner: ['zugewinnausgleich-rechner'],
  },
  {
    datum: '2026-04-26',
    art: 'korrektur',
    titel: 'Scheidungskosten: Anwaltsgebühren zu niedrig',
    text:
      'Die Anwaltskosten kamen aus der Tabelle für Gerichtskosten und waren rund 50 Prozent zu niedrig. Dazu gelten die ' +
      'Gebühren seit Juni 2025.',
    rechner: ['scheidungskosten-rechner'],
    quellen: [{ titel: '§ 13 RVG', url: `${GII}/rvg/__13.html` }],
  },
  {
    datum: '2026-04-26',
    art: 'korrektur',
    titel: 'Unterhalt: Selbstbehalt und Elternunterhalt',
    text:
      'Beim Ehegattenunterhalt hängt der Selbstbehalt davon ab, ob der Zahlende arbeitet (1.600 €) oder nicht (1.475 €). ' +
      'Der Rechner unterschied stattdessen nach Trennung und Scheidung. Für Eltern zahlen Kinder nur, wenn sie mehr als ' +
      '100.000 € brutto im Jahr verdienen.',
    rechner: ['ehegattenunterhalt-rechner', 'unterhaltsrechner'],
    quellen: [{ titel: '§ 94 SGB XII', url: `${GII}/sgb_12/__94.html` }],
  },
  {
    datum: '2026-04-26',
    art: 'gesetz',
    titel: 'Mutterschutz nach einer Fehlgeburt',
    text: 'Seit Juni 2025 gibt es ab der 13. Schwangerschaftswoche eine Schutzfrist von zwei, sechs oder acht Wochen. Sie ist ergänzt.',
    rechner: ['mutterschutz-rechner'],
    quellen: [{ titel: '§ 3 MuSchG', url: `${GII}/muschg_2018/__3.html` }],
  },
  {
    datum: '2026-04-25',
    art: 'korrektur',
    titel: 'Solarstrom: veraltete Sätze und Leistungsgrenze',
    text: 'Zwei Rechner waren betroffen:',
    punkte: [
      { rechner: ['photovoltaik-rechner'], text: 'Er rechnete mit der Einspeisevergütung von 2024, 8,03 statt 7,78 ct/kWh.' },
      { rechner: ['balkon-solar-rechner'], text: 'Mehr als 800 Watt sind bei Steckersolar nicht erlaubt, der Rechner nahm jede Leistung an. Den Ertrag an Nordbalkonen schätzte er um ein Drittel zu niedrig.' },
    ],
  },
  {
    datum: '2026-04-24',
    art: 'gesetz',
    titel: 'Taxitarife aus den Verordnungen der Städte',
    text: 'Für sieben Großstädte gelten jetzt die amtlichen Tarife. Der neue Kölner Tarif gilt seit dem 1. Juni 2026, der Rechner stellte an dem Tag von selbst um.',
    rechner: ['taxi-rechner'],
  },
  {
    datum: '2026-04-24',
    art: 'verbesserung',
    titel: 'Mehr Vorsicht bei Gesundheitswerten',
    text:
      'Der Kalorienrechner empfiehlt nie weniger als den Grundumsatz. Der BMI-Rechner ordnet unter 18 Jahren nicht mehr ein, ' +
      'weil die Grenzwerte nur für Erwachsene gelten.',
    rechner: ['kalorienrechner', 'bmi-rechner'],
  },
  {
    datum: '2026-04-23',
    art: 'korrektur',
    titel: 'Kfz-Steuer: CO₂-Stufen und Elektroautos',
    text:
      'Die Stufen für den CO₂-Ausstoß wichen vom Gesetz ab und machten viele Autos rund 15 bis 60 € im Jahr zu teuer. Die ' +
      'Befreiung für Elektroautos endet spätestens Ende 2035.',
    rechner: ['kfz-steuer-rechner'],
    quellen: [{ titel: '§ 9 KraftStG', url: `${GII}/kraftstg/__9.html` }, { titel: '§ 3d KraftStG', url: `${GII}/kraftstg/__3d.html` }],
  },
  {
    datum: '2026-04-22',
    von: '2026-04-21',
    art: 'korrektur',
    titel: 'Sozialleistungen nach den geltenden Tabellen',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['bafoeg-rechner'], text: 'Der Höchstsatz beträgt 992 €. Der Rechner zeigte 1.056 €.' },
      { rechner: ['wohngeld-rechner'], text: 'Höchstbeträge der Miete und weitere Werte stammten zum Teil von 2023.' },
      { rechner: ['pfaendungsrechner'], text: 'Er rundet das Netto auf volle 10 € ab, wie die amtliche Tabelle.' },
    ],
    quellen: [{ titel: '§ 850c ZPO', url: `${GII}/zpo/__850c.html` }],
  },
  {
    datum: '2026-04-22',
    art: 'neu',
    titel: 'Aufstiegs-BAföG-Rechner',
    text: 'Förderung für Meister, Techniker und Fachwirte.',
    rechner: ['aufstiegs-bafoeg-rechner'],
  },
  {
    datum: '2026-04-21',
    art: 'korrektur',
    titel: 'Steuern: vier Berechnungen berichtigt',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['lohnsteuer-rechner', 'brutto-netto-rechner'], text: 'In Klasse V war die Lohnsteuer bei kleinen Gehältern doppelt so hoch wie richtig, in Klasse VI viel zu niedrig. Bei 1.500 € sind es 153,50 € und 178,41 €.' },
      { rechner: ['erbschaftsteuer-rechner', 'schenkungssteuer-rechner'], text: 'Kurz über einer Tarifstufe begrenzt das Gesetz den Anstieg. Bei 300.001 € sind es rund 33.000 statt 45.000 €.' },
      { rechner: ['firmenwagen-rechner'], text: 'Plug-in-Hybride bekommen den halben Satz nur, wenn sie die Bedingungen für CO₂-Ausstoß oder Reichweite erfüllen.' },
    ],
    quellen: [{ titel: '§ 19 ErbStG', url: `${GII}/erbstg_1974/__19.html` }],
  },
  {
    datum: '2026-04-20',
    art: 'korrektur',
    titel: 'Elterngeld: Einkommensgrenze und Teilzeit',
    text:
      'Über 175.000 € zu versteuerndem Einkommen gibt es kein Elterngeld. Das prüfte der Rechner nicht. Bei Teilzeit nach der ' +
      'Geburt war das Ergebnis zu hoch: 975 statt 825,50 € bei 3.000 € vorher und 1.500 € danach.',
    rechner: ['elterngeld-rechner'],
  },
  {
    datum: '2026-04-20',
    art: 'korrektur',
    titel: 'Arbeitsrecht und Minijob',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['minijob-rechner'], text: 'Die Rentenpunkte waren rund 13 Prozent zu hoch.' },
      { rechner: ['urlaubstage-rechner', 'teilzeit-rechner'], text: 'Halbe Urlaubstage werden aufgerundet, wie es das Gesetz vorsieht.' },
      { rechner: ['midijob-rechner'], text: 'Beiträge, Lohnsteuer und Solidaritätszuschlag folgen den Regeln des Übergangsbereichs.' },
    ],
  },
  {
    datum: '2026-04-19',
    art: 'korrektur',
    titel: 'Steuerrechner auf dem Stand 2026',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['pendlerpauschale-rechner', 'steuererstattung-rechner'], text: 'Seit 2026 gelten 0,38 € ab dem ersten Kilometer. Beide rechneten noch mit 0,30 € für die ersten 20.' },
      { rechner: ['kindergeld-rechner'], text: 'Der Kinderfreibetrag beträgt für beide Eltern 9.756 €. Hinterlegt waren 15.612 €, deshalb empfahl er zu oft den Freibetrag.' },
      { rechner: ['abfindungsrechner'], text: 'Er rechnete mit Faktoren je Steuerklasse, die es im Gesetz nicht gibt.' },
      { rechner: ['gmbh-geschaeftsfuehrer-rechner', 'spenden-rechner', 'nebenjob-rechner'], text: 'Der Solidaritätszuschlag steigt oberhalb der Freigrenze langsam an. Vorher war er sofort in voller Höhe abgezogen.' },
      { rechner: ['witwenrente-rechner'], text: 'Der Rentenwert war der von 2024.' },
    ],
    quellen: [{ titel: '§ 9 EStG', url: `${GII}/estg/__9.html` }, { titel: '§ 32 EStG', url: `${GII}/estg/__32.html` }],
  },
  {
    datum: '2026-04-18',
    art: 'gesetz',
    titel: 'Steuertarif, Beiträge und Mindestlohn 2026',
    text:
      'Mehrere Rechner nutzten zum Start noch Werte aus 2024 und 2025. Seither gelten der Steuertarif 2026, die ' +
      'Beitragssätze und Bemessungsgrenzen 2026, 259 € Kindergeld und 13,90 € Mindestlohn. Das Netto bei 3.500 € in ' +
      'Klasse I stimmt auf den Cent mit dem Rechner des Bundesfinanzministeriums überein: 2.333,25 €.',
    rechner: [
      'brutto-netto-rechner', 'lohnsteuer-rechner', 'einkommensteuer-rechner', 'steuerklassen-vergleich-rechner', 'splitting-rechner',
      'steuerprogression-rechner', 'arbeitslosengeld-rechner', 'kurzarbeitergeld-rechner', 'midijob-rechner', 'minijob-rechner',
      'gmbh-geschaeftsfuehrer-rechner', 'stundenlohn-rechner', 'hochrechner', 'kindergeld-rechner',
    ],
    quellen: [{ titel: '§ 32a EStG', url: `${GII}/estg/__32a.html` }],
  },
  {
    datum: '2026-04-18',
    art: 'korrektur',
    titel: 'Rente, Unterhalt und Pflegebeitrag',
    text: 'Behoben wurden:',
    punkte: [
      { rechner: ['rentenrechner'], text: 'Der Rentenwert war veraltet, die Renten deshalb rund 3,6 Prozent zu niedrig.' },
      { rechner: ['unterhaltsrechner'], text: 'Er nennt die Beträge der Düsseldorfer Tabelle 2026. Vorher standen dort die von 2025.' },
      { rechner: ['brutto-netto-rechner'], text: 'Wer zwei oder mehr Kinder unter 25 hat, zahlt weniger zur Pflegeversicherung. Der Abschlag fehlte.' },
    ],
  },
  {
    datum: '2026-04-17',
    von: START_DATUM,
    art: 'neu',
    titel: 'Start von Rechenfix',
    text:
      'Die Seite ging am 3. April 2026 online. In den ersten zwei Wochen kamen 170 Rechner in neun Kategorien zusammen, von ' +
      'Finanzen über Wohnen bis Kochen und Sport.',
    alleRechner: true,
  },
];

/**
 * Was als Nächstes kommt: beschlossene Änderungen mit Stichtag und offene Vorhaben des Gesetzgebers.
 *
 * Ist der Stichtag da, verschwindet der Punkt von selbst (die Seite vergleicht im Browser mit dem heutigen Tag). Wer den
 * Wert in den Rechnern umstellt, schreibt dafür oben einen Eintrag und löscht den Punkt hier.
 */
export type Ausblick = {
  /** ISO, erster Tag der Geltung. Fehlt er, ist noch nichts beschlossen. */
  ab?: string;
  titel: string;
  text: string;
  rechner: string[];
};

export const AUSBLICK: Ausblick[] = [
  {
    ab: '2027-01-01',
    titel: 'Mindestlohn 14,60 €, Minijob-Grenze 633 €',
    text: 'Stundenlohn- und Minijob-Rechner stellen am Stichtag von selbst um, auch auf die höhere Pauschale zur Krankenversicherung.',
    rechner: ['stundenlohn-rechner', 'minijob-rechner'],
  },
  {
    ab: '2027-01-01',
    titel: 'Neue Beitragsgrenzen in der Sozialversicherung',
    text:
      'Beiträge zur Krankenversicherung fallen dann bis 6.375 € im Monat an, zur Rentenversicherung bis 8.850 €. Netto, ' +
      'Midijob und alles, was darauf aufbaut, stellen wir zum Jahreswechsel um.',
    rechner: ['brutto-netto-rechner', 'midijob-rechner'],
  },
  {
    ab: '2027-01-01',
    titel: 'Wohngeld: neue Regeln',
    text: 'Bundestag und Bundesrat haben zugestimmt. Sobald das Gesetz verkündet ist, stellen wir die Seite um.',
    rechner: ['wohngeld-rechner'],
  },
  {
    ab: '2027-01-01',
    titel: 'Sprit: Die gesenkte Energiesteuer läuft aus',
    text: 'Danach übernehmen wir die neuen Durchschnittspreise des ADAC.',
    rechner: ['spritkosten-rechner'],
  },
  {
    ab: '2027-02-01',
    titel: 'Heizungsförderung sinkt',
    text: 'Förderfähig sind dann 27.250 statt 28.000 €, der Bonus für schnellen Umstieg beträgt 12 statt 16 Prozent.',
    rechner: ['waermepumpen-rechner'],
  },
  {
    titel: 'Mietrechtsreform: Indexmiete, Möbelzuschlag, Kurzzeitmiete',
    text: 'Der Bundestag hat zugestimmt, der Bundesrat berät frühestens am 29. Januar 2027. Sobald das Gesetz gilt, stellen wir die Rechner um.',
    rechner: ['indexmiete-rechner', 'mietpreisbremse-rechner'],
  },
  {
    titel: 'Elterngeld-Reform',
    text: 'Für Kinder ab dem 1. November 2027 plant die Bundesregierung 330 bis 1.900 € im Monat und eine neue Aufteilung der Monate. Der Bundestag hat noch nicht abgestimmt.',
    rechner: ['elterngeld-rechner'],
  },
  {
    titel: 'Reform der Einkommensteuer',
    text: 'Der Bundestag hat noch nicht abgestimmt. Bis dahin gelten Tarif und Freibeträge von 2026 weiter.',
    rechner: ['einkommensteuer-rechner', 'brutto-netto-rechner'],
  },
];

/** Alle Slugs eines Eintrags: die eigenen und die seiner Punkte. */
export function slugsVon(e: Aenderung): string[] {
  return [...new Set([...(e.rechner ?? []), ...(e.punkte ?? []).flatMap(p => p.rechner)])];
}

/** Erster Tag je Rechner, der nach dem Start dazukam (aus den Einträgen der Art „neu“). */
export function neuSeit(): Record<string, string> {
  const seit: Record<string, string> = {};
  for (const e of AENDERUNGEN) {
    if (e.art !== 'neu' || e.alleRechner) continue;
    for (const s of slugsVon(e)) seit[s] = e.von ?? e.datum;
  }
  return seit;
}

/** Jüngstes Datum im Protokoll (Sitemap, dateModified). */
export function letzteAenderung(): string {
  return AENDERUNGEN.reduce((neueste, e) => (e.datum > neueste ? e.datum : neueste), START_DATUM);
}
