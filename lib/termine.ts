/**
 * Termin-SSOT für Karstens eigene Seiten.
 *
 * Seit 17.09.2026 nicht mehr nur für rechenfix.de: Das Feld `projekt`
 * kennzeichnet Einträge, die eine andere Domain betreffen. Der Versand bleibt
 * unverändert der rechenfix-Cron — WürdeZeit hat keinen eigenen, und ein
 * zweiter Mailweg wäre eine zweite Stelle, die unbemerkt ausfallen kann.
 *
 * Bewusst in `lib/` und NICHT in `docs/`: `vercel.json` überspringt Deploys,
 * bei denen nur `docs/**` oder `*.md` geändert wurde. Eine Terminänderung in
 * `docs/` würde nie deployt — der Cron liefe mit veralteten Daten weiter.
 *
 * Gelesen von:
 *   - app/api/cron/health-check/route.ts  (tägliche Mail 06 UTC)
 *   - scripts/check-termine.mjs           (Warnung im Prebuild, kein Gate)
 *   - scripts/verify-termine.ts           (Prüfung im Prebuild: Fälle und Parität)
 *
 * ACHTUNG bei Änderungen an `naechstesVorkommen`: Die Monatskappung existiert
 * bewusst zweimal — hier und in scripts/check-termine.mjs, weil das Skript
 * reines Node ist und diese Datei nicht importieren kann. Wer eine Seite
 * ändert, muss an die andere denken, sonst nennen Mail und Build-Log
 * verschiedene Daten. Die Quittungslogik (`offenesVorkommen`,
 * `QUITTUNGSPFLICHT_AB`) existiert ebenfalls in beiden Dateien;
 * `scripts/verify-termine.ts` prüft im Prebuild, dass beide dieselbe Lage liefern.
 *
 * Pflegeregel:
 *   - `wiederholungMonate` gesetzt  → wiederkehrender Termin. Jedes Vorkommen ab
 *     QUITTUNGSPFLICHT_AB wird quittiert (`quittiertVorkommen`, `quittiertAm`,
 *     `quittungVermerk`). Bis dahin bleibt es stehen, nach seinem Tag als
 *     ÜBERFÄLLIG; erst die Quittung lässt das nächste Vorkommen nachrücken.
 *     Vorzeitig quittieren ist erlaubt und beendet den Vorlauf. Vorkommen vor
 *     QUITTUNGSPFLICHT_AB sind nicht erfasst.
 *   - `wiederholungMonate` fehlt    → Einmaltermin. Bleibt nach Ablauf dauerhaft
 *     als ÜBERFÄLLIG in der Mail stehen, bis der Eintrag entfernt oder das Datum
 *     bewusst verschoben wird. Genau so gewollt: rechtliche Fristen und
 *     Vertragsabläufe sollen nerven, bis jemand handelt.
 */

export type Terminbereich = 'Recht' | 'Betrieb' | 'Gesetzeswerte' | 'Inhalt';

/** Welche Seite der Termin betrifft. Fehlt das Feld, ist rechenfix.de gemeint. */
export type Terminprojekt = 'rechenfix.de' | 'wuerdezeit.de' | 'diekonkursmasse.de';

export interface Termin {
  /** Stabile Kennung, kleingeschrieben, Bindestriche. */
  id: string;
  /** Kurzer Titel für die Mailzeile. */
  titel: string;
  /** ISO YYYY-MM-DD. Bei wiederkehrenden Terminen ein beliebiges Vorkommen. */
  datum: string;
  /** Wie viele Tage vorher erinnert wird. */
  vorlaufTage: number;
  /** 12 = jährlich, 24 = zweijährlich, 3 = quartalsweise, 1 = monatlich. Fehlt = einmalig. */
  wiederholungMonate?: number;
  bereich: Terminbereich;
  /** Betroffene Seite. Fehlt = rechenfix.de. */
  projekt?: Terminprojekt;
  /** Die konkrete Handlung — nicht das Thema, sondern was zu tun ist. */
  was: string;
  /** Wo das Verfahren beschrieben steht. */
  quelle?: string;
  /**
   * Nur wiederkehrende Termine: das zuletzt erledigte Vorkommen (ISO). Alle
   * Vorkommen bis einschließlich dieses Tages gelten als erledigt. Muss ein
   * tatsächliches Vorkommen sein (Monatskappung beachten).
   */
  quittiertVorkommen?: string;
  /** Tag der Erledigung (ISO). */
  quittiertAm?: string;
  /** Ein Satz: was getan wurde, mit Beleg (Commit, Fundstelle). Keine geschweiften Klammern, kein Apostroph. */
  quittungVermerk?: string;
}

/**
 * Ab diesem Tag muss jedes Vorkommen eines wiederkehrenden Termins quittiert
 * werden. Frühere Vorkommen sind nicht erfasst — ob sie erledigt wurden, sagt
 * diese Datei nicht. Wird von scripts/check-termine.mjs per Regex gelesen:
 * Schreibweise nicht ändern.
 */
export const QUITTUNGSPFLICHT_AB = '2026-10-06';

export const TERMINE: Termin[] = [
  {
    id: 'wz-umlaut-domain',
    titel: 'WürdeZeit: prüfen, ob würdezeit.de mit Umlaut frei geworden ist',
    datum: '2026-12-22',
    vorlaufTage: 7,
    wiederholungMonate: 3,
    bereich: 'Betrieb',
    projekt: 'wuerdezeit.de',
    was: 'Abfrage bei DENIC für xn--wrdezeit-65a.de — das ist die Punycode-Form von würdezeit.de. Ohne Browser: whois.denic.de Port 43, Anfrage "-T dn,ace xn--wrdezeit-65a.de". Status "free" heißt frei, "connect" heißt vergeben. Wird sie frei: sofort registrieren und per Weiterleitung auf www.wuerdezeit.de legen, kein eigener Inhalt. Stand 22.09.2026: connect, Strato-Nameserver, HTTP 200 mit Strato-Platzhalter ohne Inhalt, zuletzt geändert 28.08.2026 — also eine frische Registrierung, die noch nichts trägt. ACHTUNG beim Nachmessen: xn--wrdezeit-r4a.de ist NICHT diese Domain, sondern wrdezöeit.de. An dieser Verwechslung sind am 22.09.2026 drei Messungen gescheitert.',
    quelle: 'docs/youtube-verweise.md im WuerdeZeit-Repo, Abschnitt zur Umlaut-Domain',
    quittiertVorkommen: '2026-12-22',
    quittiertAm: '2026-12-21',
    quittungVermerk: 'Karsten am 21.12.2026: würdezeit.de (xn--wrdezeit-65a.de) weiterhin vergeben, einen Tag vor dem Termin. Aus der Chat-Sitzung war DENIC nicht erreichbar; der Wert ist Karstens eigene Abfrage.',
  },
  {
    id: 'wz-formular-loeschlauf',
    titel: 'WürdeZeit: Nachrichten aus dem Kontaktformular löschen',
    datum: '2026-10-20',
    vorlaufTage: 3,
    wiederholungMonate: 1,
    bereich: 'Recht',
    projekt: 'wuerdezeit.de',
    was: 'Ordner „Formular“ im Postfach info@wuerdezeit.de öffnen und zwei Sorten löschen: erledigte Anliegen, und Nachrichten OHNE Antwortadresse, die älter als ZWEI Monate sind. Zugesagt ist in Abschnitt 9 der Datenschutzerklärung: erledigte Anliegen sofort, ohne Antwortadresse spätestens nach drei Monaten. Das ist eine Zusage an den Absender, keine Absichtserklärung. Der Lauf löscht schon ab zwei Monaten, weil er nur einmal im Monat stattfindet: Eine Nachricht, die am Lauftag knapp unter der Grenze liegt, wartet bis zum nächsten Lauf, bei einer Grenze von drei Monaten würde sie fast vier Monate alt (Regel geändert am 18.12.2026). MONATLICH und nicht quartalsweise, weil die Zusage drei Monate lautet: Bei einem Quartalsrhythmus käme eine Nachricht, die einen Tag nach dem Termin eingeht, erst beim übernächsten Lauf dran — nach bis zu sechs Monaten. Die zugesagte Frist und der Rhythmus, der sie einhält, sind zwei verschiedene Zahlen, und die zweite muss kleiner sein. Der Lauf dauert eine halbe Minute, solange die Postfachregel greift; greift sie nicht mehr, ist DAS der eigentliche Befund und nicht die Arbeit.',
    quelle: 'app/datenschutz/page.tsx (WürdeZeit), Abschnitt 9; docs/kontaktformular/spezifikation.md Abschnitt 5',
    quittiertVorkommen: '2026-12-20',
    quittiertAm: '2026-12-18',
    quittungVermerk: 'Karsten am 18.12.2026: Löschlauf im Ordner Formular des Postfachs info@wuerdezeit.de erledigt, zwei Tage vor dem Termin, erstmals mit der Regel zwei Monate (ohne Antwortadresse alles bis einschließlich 20.10.2026).',
  },
  // Ablaufdaten der vier Domains laut hPanel von Hostinger, von Karsten am 22.12.2026 abgelesen.
  {
    id: 'domain-rechenfix',
    titel: 'Domain rechenfix.de läuft aus',
    datum: '2028-01-01',
    vorlaufTage: 30,
    bereich: 'Betrieb',
    was: 'Seit dem 22.12.2026 bei Hostinger (vorher checkdomain). Im hPanel prüfen, ob die automatische Verlängerung eingeschaltet ist und das Zahlungsmittel noch gilt; sonst von Hand verlängern. Bewusst KEIN wiederkehrender Termin: Nach der Verlängerung das Datum hier von Hand auf den neuen Ablauf setzen. Ein automatisch weiterrollender Eintrag würde sich selbst beruhigen, ohne dass verlängert wurde.',
  },
  {
    id: 'wz-domain-ablauf',
    titel: 'WürdeZeit: Domain wuerdezeit.de läuft aus',
    datum: '2027-05-01',
    vorlaufTage: 30,
    bereich: 'Betrieb',
    projekt: 'wuerdezeit.de',
    was: 'Im hPanel von Hostinger prüfen, ob die automatische Verlängerung eingeschaltet ist und das Zahlungsmittel noch gilt; sonst von Hand verlängern. Bewusst KEIN wiederkehrender Termin: Nach der Verlängerung das Datum hier von Hand auf den neuen Ablauf setzen.',
  },
  {
    id: 'km-domain-ablauf',
    titel: 'Die Konkursmasse: Domain diekonkursmasse.de läuft aus',
    datum: '2027-10-01',
    vorlaufTage: 30,
    bereich: 'Betrieb',
    projekt: 'diekonkursmasse.de',
    was: 'Im hPanel von Hostinger prüfen, ob die automatische Verlängerung eingeschaltet ist und das Zahlungsmittel noch gilt; sonst von Hand verlängern. Bewusst KEIN wiederkehrender Termin: Nach der Verlängerung das Datum hier von Hand auf den neuen Ablauf setzen.',
  },
  {
    id: 'domain-vierte',
    titel: 'Vierte Domain im Hostinger-Konto läuft aus',
    datum: '2027-12-01',
    vorlaufTage: 30,
    bereich: 'Betrieb',
    was: 'Die vierte Domain im hPanel, hier ohne Namen, weil dieses Repo öffentlich ist. Prüfen, ob die automatische Verlängerung eingeschaltet ist und das Zahlungsmittel noch gilt; sonst von Hand verlängern. Bewusst KEIN wiederkehrender Termin: Nach der Verlängerung das Datum hier von Hand auf den neuen Ablauf setzen.',
  },
  {
    id: 'postfach-hostinger',
    titel: 'E-Mail-Postfach @rechenfix.de läuft aus',
    datum: '2027-04-03',
    vorlaufTage: 30,
    bereich: 'Betrieb',
    was: 'Hostinger-Vertrag für das Postfach verlängern. Ohne Postfach fallen auch der Absender feedback@rechenfix.de und damit Health-Check- und Feedback-Mails aus. Ebenfalls Einmaltermin — nach Verlängerung von Hand fortschreiben.',
  },
  {
    id: 'vercel-kostenkontrolle',
    titel: 'Vercel-Pro: Verbrauch und Rechnung sichten',
    datum: '2026-11-27',
    vorlaufTage: 3,
    wiederholungMonate: 3,
    bereich: 'Betrieb',
    was: 'Abrechnung läuft automatisch am 30. jedes Monats. Vierteljährlich statt monatlich erinnert, weil die Abbuchung selbst keine Handlung erfordert — geprüft werden Verbrauch, Rechnungshöhe und ob der Tarif noch passt. Seit der 30-Tage-Aufbewahrung (23.10.2026) unter Usage zusätzlich auf Zeilen für Deployment Storage und Functions Storage achten (0,10 $ pro GB und Monat je Speicherart laut Vercel-Mail vom 10.10.2026); am 26.10.2026 gab es noch keine.',
    quittiertVorkommen: '2026-11-27',
    quittiertAm: '2026-11-27',
    quittungVermerk: 'Karsten am 27.11.2026 im Vercel-Dashboard, Pro Plan Usage, Abrechnungszyklus 30.10. bis 30.11.2026: Infrastruktur 3,51 $, vollständig vom Guthaben (20 $) gedeckt, Rechnung 20,00 $ (Pro-Lizenz). Größte Posten Observability Events 1,21 $, Fast Origin Transfer 0,59 $, ISR Reads 0,49 $, Fluid Active CPU 0,45 $. Keine Zeile für Deployment Storage oder Functions Storage. Firewall Rate Limit Requests 27 zu 0,00 $ (Regel Kontaktformular-Obergrenze bei wuerdezeit seit 26.11.2026). Fast Data Transfer 18 GB von 1 TB, CDN Requests 856,83 Tsd. von 10 Mio. Keine Alerts in den letzten drei Tagen. Vergleich 26.10.2026: 2,73 $.',
  },
  {
    id: 'awin-programme',
    titel: 'AWIN-Programme auf Aktivität prüfen',
    datum: '2026-09-01',
    vorlaufTage: 2,
    wiederholungMonate: 1,
    bereich: 'Betrieb',
    was: 'Im AWIN-Konto (Publisher-ID 2843240) nachsehen, welche der Programme aus AFFILIATE_PROGRAMS noch aktiv sind (Stand 02.11.2026: 15 Schlüssel). Beendete oder ausgelaufene Programme aus components/AffiliateBox.tsx entfernen, sonst zeigen Werbemittel ins Leere. Danach die Zielseiten prüfen: npx tsx scripts/pruefe-affiliate-ziele.ts (am 24.12.2026 waren zwei tot: check24.net/strom/ und kreditvergleich.smava.de, betroffen sechs Rechner). Bewusst monatlich statt fristgebunden: Die Programme haben keine im Repo hinterlegte Laufzeit, ein Ablaufdatum gibt es nicht.',
    quelle: 'components/AffiliateBox.tsx, Konstante AFFILIATE_PROGRAMS',
    quittiertVorkommen: '2026-12-01',
    quittiertAm: '2026-12-02',
    quittungVermerk: 'Karsten am 02.12.2026: alle 15 Programme im AWIN-Konto aktiv; AFFILIATE_PROGRAMS führt 15 Schlüssel, components/AffiliateBox.tsx bleibt unverändert.',
  },
  {
    id: 'steuererstattung-durchschnitt',
    titel: 'Durchschnittliche Steuererstattung: neues Steuerjahr bei Destatis',
    datum: '2027-06-14',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    was: 'Destatis veröffentlicht im Juni das nächste Steuerjahr. STEUERERSTATTUNG_DURCHSCHNITT in lib/berechnungen/steuererstattung.ts anpassen, dazu in der FAQ des Steuererstattungs-Rechners (lib/rechner-config/finanzen.ts) die drei Millionenzahlen und den Stand in den Quellen.',
    quelle: 'https://www.destatis.de/DE/Themen/Staat/Steuern/Lohnsteuer-Einkommensteuer/im-fokus-steuererklaerung.html',
  },
  {
    id: 'anthropic-key-vorlauf',
    titel: 'Anthropic-API-Schlüssel: Rotation vorbereiten',
    datum: '2027-06-23',
    vorlaufTage: 3,
    bereich: 'Betrieb',
    was: 'Reihenfolge zwingend: neuen Schlüssel anlegen, ANTHROPIC_API_KEY in Vercel ersetzen, über einen Commit mit Code-Änderung deployen (ein Redeploy desselben Commits bricht das ignoreCommand in vercel.json ab), KI-Erklärung testen, den alten Schlüssel erst deaktivieren und nach erneutem Test löschen. Danach beide Anthropic-Termine auf das Ablaufdatum des neuen Schlüssels setzen; die Laufzeit wird beim Anlegen gewählt und steht in der Konsole unter API keys. Einmaltermin: umdatieren, nicht entfernen. Letzte Rotation: 25.10.2026, Schlüssel gültig bis 30.06.2027, wirksam seit dem Deployment von bbaccc2, live geprüft am 25.10.2026.',
    quelle: 'https://platform.claude.com/settings/keys',
  },
  {
    id: 'anthropic-key-ablauf',
    titel: 'Anthropic-API-Schlüssel läuft ab',
    datum: '2027-06-30',
    vorlaufTage: 7,
    bereich: 'Betrieb',
    was: 'Harter Ablauf des am 25.10.2026 angelegten Schlüssels. Ist die Rotation nicht erfolgt, fallen KI-Erklärung und KI-Rechner aus. Einmaltermin: nach der Rotation auf das Ablaufdatum des neuen Schlüssels setzen, nicht entfernen.',
    quelle: 'https://platform.claude.com/settings/keys',
  },
  {
    id: 'security-txt-erneuern',
    titel: 'security.txt: Ablaufdatum (Expires) um ein Jahr verlängern',
    datum: '2027-10-26',
    vorlaufTage: 7,
    bereich: 'Betrieb',
    was: 'security.txt auf rechenfix.de, wuerdezeit.de und diekonkursmasse.de läuft am 26.11.2027 ab (Expires). Je Repo Expires um ein Jahr verlängern, ausliefern, mit curl prüfen; danach diesen Termin auf das neue Datum minus einen Monat setzen. Läuft eine Datei ab, meldet Paul Z05 wieder.',
    quelle: 'public/.well-known/security.txt (RFC 9116, Expires); Paul Sicher Z05',
  },
  {
    id: 'sv-rechengroessen',
    titel: 'SV-Rechengrößenverordnung Folgejahr',
    datum: '2026-10-01',
    vorlaufTage: 14,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    was: 'Neue BBG-Werte (RV und KV/PV, Monat und Jahr) sowie Durchschnittsentgelt beobachten, Switch auf 01.01. vorbereiten.',
    quelle: 'docs/jahreswerte-kalender.md, Dezember-Audit Punkt 3',
    quittiertVorkommen: '2026-10-01',
    quittiertAm: '2026-10-01',
    quittungVermerk: 'Referentenentwurf gesichtet; Folgearbeit als Einmaltermin sv-rechengroessen-2027-verfahren (15.10.2026) angelegt, Commit 78a84c7.',
  },
  {
    id: 'sv-rechengroessen-2027-verfahren',
    titel: 'SV-Rechengrößen 2027: Verfahren verfolgen',
    datum: '2026-12-31',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Stand 15.10.2026: Kabinettsbeschluss vom 07.10.2026 (BMAS-Pressemitteilung vom selben Tag); Zustimmung des Bundesrats und Verkündung stehen aus. Kabinettswerte 2027, noch nicht verkündet: BBG allgemeine RV und AV 8.850 € im Monat (106.200 € im Jahr), knappschaftliche RV 10.900 € (130.800 €), BBG KV 6.375 € (76.500 €), JAEG nach § 6 Abs. 6 SGB V 7.012,50 € (84.150 €), JAEG nach § 6 Abs. 7 SGB V 6.075 € (72.900 €), Bezugsgröße 4.130 € (49.560 €), vorläufiges Durchschnittsentgelt 53.452 €. Werte erst aus der verkündeten Verordnung übernehmen. BBG Pflegeversicherung 2027: Folgt sie nach § 55 Abs. 2 SGB XI der JAEG nach § 6 Abs. 7 SGB V, liegt sie bei 72.900 € und damit 3.600 € unter der BBG KV (§ 223 Abs. 4 SGB V, BGBl. 2026 I Nr. 228). Die BMAS-Mitteilung nennt keine eigene BBG PV. Vor der Übernahme an der Verordnung oder ihrer Begründung bestätigen und dann klären, ob brutto-netto.ts getrennte Grenzen für KV und PV braucht. Nachsehen, ob der Bundesrat zugestimmt hat und die Verordnung verkündet ist; wenn nicht, um eine Woche verschieben. Einmaltermin: nach Übernahme der Werte entfernen. Stand 23.11.2026: Der Bundesrat hat am 20.11.2026 zugestimmt (Pressemeldung der Deutschen Rentenversicherung und Meldung der Bundesregierung, beide vom 20.11.2026). Verkündet ist die Verordnung noch nicht: Bundesgesetzblatt Teil I am 23.11.2026 gelesen bis Nr. 348 vom 23.11.2026, Nr. 349 HTTP 404. Die Bundesregierung nennt für RV, knappschaftliche RV, KV, Versicherungspflichtgrenze und vorläufiges Durchschnittsentgelt dieselben Werte wie oben. DRV und Bundesregierung nennen eine gemeinsame Beitragsbemessungsgrenze für die gesetzliche Kranken- und Pflegeversicherung von 6.375 €; das sind Pressemeldungen, nicht die Verordnung, die PV-Frage oben bleibt bis zur Verkündung offen. Termin auf 30.11.2026 verschoben. Stand 25.11.2026 (Welle 206): Der Verordnungstext (BR-Drs. 576/26) nennt keine BBG der Pflegeversicherung; § 3 setzt die BBG KV auf 76.500 € (6.375 €), § 2 Abs. 3 die neue JAEG nach § 6 Abs. 8 SGB V auf 80.550 € (6.712,50 €). Das GKV-Beitragssatzstabilisierungsgesetz ändert § 55 SGB XI nicht. Die Kopplung der BBG PV an die BBG KV steht im Entwurf des Pflegeneuordnungsgesetzes (Termin pnog-2027-pflegeversicherung): Ohne dieses Gesetz bleibt es bei 72.900 €. Stand 30.11.2026: weiter nicht verkündet. Bundesgesetzblatt Teil I gelesen bis Nr. 358 vom 26.11.2026, Nr. 359 noch nicht vorhanden (Peter Tageslauf 30.11.2026, QP01); Nr. 357, die dort nicht lesbar war, ist laut Suchindex von recht.bund.de die Achtzehnte Verordnung zur Änderung der Hundertneunundachtzigsten Durchführungsverordnung zur Luftverkehrs-Ordnung (Regionalflughafen Magdeburg/City); Nr. 344 bis 348 waren am 23.11.2026 gelesen. Betriebs-Berater vom 25.11.2026: „Sie wurde von der Bundesregierung beschlossen und kann nun von ihr verkündet werden.“ Termin auf 07.12.2026 verschoben. Stand 08.12.2026: weiter nicht verkündet. Bundesgesetzblatt Teil I am 08.12.2026 in der Chat-Sitzung lückenlos gelesen von Nr. 359 bis Nr. 369 (02. bis 08.12.2026), Nr. 370 HTTP 404; keine dieser elf Ausgaben ist die Rechengrößenverordnung. Haufe (Gesetzesradar, ohne Seitendatum) führt die Veröffentlichung im BGBl. I weiter als „noch nicht veröffentlicht“. Die TK-Seite zu den Rechengrößen 2027 nennt in ihrer Seitenbeschreibung eine Veröffentlichung im Bundesgesetzblatt am 29.10.2026; das widerspricht der Zustimmung des Bundesrats vom 20.11.2026 und den gelesenen Ausgaben und wird nicht übernommen. Termin auf 14.12.2026 verschoben. Stand 15.12.2026: weiter nicht verkündet. Die Liste des Bundesgesetzblatts Teil I auf recht.bund.de (am 15.12.2026 gelesen) führt als neueste Ausgabe Nr. 376 vom 14.12.2026; keine der Ausgaben Nr. 370 bis 376 (10. bis 14.12.2026) ist die Rechengrößenverordnung. Titel nach der Liste: Nr. 370 Nachhaltigkeit von Biomasse (Umsetzung der Richtlinie (EU) 2023/2413), Nr. 371 Frühstartrente, Nr. 372 Digitale Identitätengesetz, Nr. 373 Bundesaufsichtsamt für Flugsicherung, Nr. 374 Übertragung von Ermächtigungen nach dem Luftverkehrsgesetz, Nr. 375 Bekanntmachung der Beitragssätze in der allgemeinen und der knappschaftlichen Rentenversicherung für das Jahr 2027 (Inhalt nicht gelesen), Nr. 376 Mindestunterhaltsverordnung. Haufe (Gesetzesradar) führt die Veröffentlichung im BGBl. I weiter als „noch nicht veröffentlicht“. Termin auf 21.12.2026 verschoben. Stand 18.12.2026: verkündet. Sozialversicherungsrechengrößen-Verordnung 2027, BGBl. 2026 I Nr. 387 vom 18.12.2026, Regelungstext gelesen. Alle oben genannten Werte sind bestätigt: BBG allgemeine RV und AV 8.850 € im Monat (106.200 € im Jahr), knappschaftliche RV 10.900 € (130.800 €), BBG KV 6.375 € (76.500 €), JAEG nach § 6 Abs. 6 SGB V 7.012,50 € (84.150 €), nach Abs. 7 6.075 € (72.900 €), nach Abs. 8 6.712,50 € (80.550 €), Bezugsgröße 4.130 € (49.560 €), vorläufiges Durchschnittsentgelt 2027 53.452 €, endgültiges Durchschnittsentgelt 2025 49.147 €. Eine BBG der Pflegeversicherung nennt die Verordnung nicht; sie folgt aus dem Pflegeneuordnungsgesetz (6.375 € ab dessen Verkündung, sonst 6.075 €, Termin pnog-2027-pflegeversicherung). Offen ist nur noch die Übernahme in den Code, zusammen mit Termin midijob-parameter-2027. Termin auf 28.12.2026 verschoben. Stand 28.12.2026: unverändert verkündet (BGBl. 2026 I Nr. 387). Im Code (rechenfix ee9ee7f, 28.12.2026) steht SV_RECHENSTAND noch auf dem 01.07.2026. Die Übernahme gehört zur vorbereiteten Jahreswechsel-Welle; deren Prüfung, ob sie starten kann, ist auf den 29.12.2026 vorgezogen (rechenfix-Chat). Die Werte müssen vor dem 01.01.2027 live sein, auch wenn das Pflegeneuordnungsgesetz dann noch nicht verkündet ist; für die Pflegeversicherung gilt in dem Fall bis zur Verkündung der geltende § 55 SGB XI (Termin pnog-2027-pflegeversicherung). Termin auf 31.12.2026 verschoben.',
    quelle: 'docs/jahreswerte-kalender.md, Dezember-Audit Punkt 3',
  },
  {
    id: 'lohnsteuer-pap',
    titel: 'Lohnsteuer-Programmablaufplan Folgejahr',
    datum: '2026-10-15',
    vorlaufTage: 14,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    was: 'ITZBund-XML herunterladen, SHA256 und Abrufdatum eintragen, neue _lohnsteuer-pap-JAHR.ts ableiten, Stützpunkte erweitern.',
    quelle: 'docs/jahreswerte-kalender.md, Dezember-Audit Punkt 9',
    quittiertVorkommen: '2026-10-15',
    quittiertAm: '2026-10-15',
    quittungVermerk: 'Entwürfe der PAP 2027 gesichtet (BMF-Schreiben vom 08.10.2026, IV C 5 - S 2361/00025/017/004, nicht verbindlich); der BMF-Steuerrechner führt am 15.10.2026 als neuestes Jahr 2026, eine XML für 2027 fehlt. Folgearbeit als Einmaltermin lohnsteuer-pap-2027-endfassung (16.11.2026) angelegt.',
  },
  {
    id: 'lohnsteuer-pap-2027-endfassung',
    titel: 'Lohnsteuer-PAP 2027: Endfassung und XML',
    datum: '2027-01-11',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Stand 15.10.2026: Vom PAP 2027 liegen nur Entwürfe vor (BMF-Schreiben vom 08.10.2026, IV C 5 - S 2361/00025/017/004, nicht verbindlich, Endfassung ohne Datum angekündigt); der BMF-Steuerrechner führt als neuestes Jahr 2026. Die Endfassung für 2026 erschien am 12.11.2025. Nachsehen, ob Endfassung und XML-Pseudocode für 2027 veröffentlicht sind. Wenn ja: Verfahren nach Dezember-Audit Punkt 9 (XML laden, SHA256 und Abrufdatum in docs/referenzen/itzbund-README.md, lib/berechnungen/_lohnsteuer-pap-2027.ts ableiten, Jahres-Switch in lohnsteuer.ts, Stützpunkte in scripts/verify-lohnsteuer-pap.ts). Wenn nein: um eine Woche verschieben. Einmaltermin: nach Erledigung entfernen. Stand 16.11.2026: keine Endfassung. Die BMF-Seite Programmablaufplan zeigte am 16.11.2026 keine Endfassung 2027, die Fachmeldungen (Haufe vom 14.10.2026, DATEV, lohn-info.de) führen nur die Entwürfe vom 08.10.2026; Termin auf 23.11.2026 verschoben. Stand 23.11.2026: keine Endfassung belegt. Haufe (14.10.2026), DATEV, lohn-info.de und Personal Experts (19.11.2026) führen nur die Entwürfe vom 08.10.2026; Haufe: „Die verbindlichen Programmablaufpläne werden zu einem späteren Zeitpunkt bekannt gemacht.“ BMF-Seite und BMF-Steuerrechner waren aus der Chat-Sitzung nicht erreichbar. Termin auf 30.11.2026 verschoben. Stand 30.11.2026: keine Endfassung. Die BMF-Themenseite Programmablaufplan (am 30.11.2026 über das Abrufwerkzeug gelesen) führt als neuesten Eintrag die Entwürfe vom 08.10.2026, darunter die Endfassung 2026 vom 12.11.2025; Haufe vom 24.11.2026: „Die verbindlichen Programmablaufpläne werden zu einem späteren Zeitpunkt bekannt gemacht.“ Das Einkommensteuerreformgesetz 2027 ist laut lohn-info.de noch nicht beschlossen (Termin estreformg-2027). Termin auf 07.12.2026 verschoben. Stand 08.12.2026: keine Endfassung. Das BMF hat am 04.12.2026 stattdessen eine Übergangsregelung herausgegeben (Schreiben IV C 5 - S 2361/00025/017/034, koordinierter Ländererlass, „Berechnung bzw. Ermittlung der Lohnsteuer ab Januar 2027“): Wegen des laufenden Gesetzgebungsverfahrens zum Einkommensteuerreformgesetz 2027 berechnen Arbeitgeber die Lohnsteuer bis zu einem noch zu bestimmenden Zeitpunkt nach der Bekanntmachung der Programmablaufpläne 2027 nach den Programmablaufplänen 2026 vom 12.11.2025 (BStBl I S. 1948); danach ist der Lohnsteuerabzug in der Regel zu korrigieren (§ 41c EStG). Inhalt nach der Wiedergabe auf anwey.de vom 04.12.2026; das BMF-PDF selbst war aus der Chat-Sitzung nicht lesbar. bbh-fortbildungen vom 03.12.2026 führt weiter nur die Entwürfe vom 08.10.2026. Die Endfassung hängt damit am Einkommensteuerreformgesetz 2027 (Termin estreformg-2027). lohnsteuer.ts ruft berechneLohnsteuerPAP2026 ohne Stichtag auf (Stand 32a5d40) und rechnet im Januar 2027 damit so wie die Lohnabrechnung nach der Übergangsregelung. Termin auf 14.12.2026 verschoben. Stand 15.12.2026: keine Endfassung. Personal Experts vom 14.12.2026: Der endgültige PAP 2027 „wurde … nach wie vor noch nicht veröffentlicht“. Haufe (27.11.2026): Die verbindlichen Programmablaufpläne werden nach Verabschiedung des Einkommensteuerreformgesetzes bekannt gemacht. Das Einkommensteuerreformgesetz 2027 steht nicht auf der Tagesordnung der letzten Bundesratssitzung 2026 (1071. Sitzung am 18.12.2026, Tagesordnung Stand 11.12.2026, 66 Punkte). Das BMF-Schreiben vom 04.12.2026 war aus der Chat-Sitzung weiter nicht lesbar. Termin auf 21.12.2026 verschoben. Stand 18.12.2026: keine Endfassung. Sie hängt am Einkommensteuerreformgesetz 2027, das 2026 nicht mehr beschlossen wird (Termin estreformg-2027). Bis dahin gilt die Übergangsregelung des BMF vom 04.12.2026: Lohnsteuer ab Januar 2027 nach den Programmablaufplänen 2026. Laut lohn-info.de (am 18.12.2026 gelesen) hat das BMF die Entwürfe vom 08.10.2026 aus seinem Angebot genommen. Termin auf 11.01.2027 verschoben.',
    quelle: 'docs/jahreswerte-kalender.md, Dezember-Audit Punkt 9',
  },
  {
    id: 'wohngeld-dynamisierung',
    titel: 'Wohngeld-Dynamisierung',
    datum: '2026-10-01',
    vorlaufTage: 21,
    wiederholungMonate: 24,
    bereich: 'Gesetzeswerte',
    was: 'Zweijährliche Fortschreibung zum 01.01. Höchstbeträge Anlage 1 WoGG, Koeffizienten, Freibeträge § 17, Heiz- und Klimakomponente.',
    quelle: 'docs/jahreswerte-kalender.md, Abschnitt Wohngeld-Dynamisierung',
    quittiertVorkommen: '2026-10-01',
    quittiertAm: '2026-10-01',
    quittungVermerk: 'Keine Fortschreibung zum 01.01.2027 (BT-Drs. 21/8284); Folgearbeit als Einmaltermin wohngeld-2027-gesetzgebung (02.11.2026), Commit 78a84c7.',
  },
  {
    id: 'wohngeld-2027-gesetzgebung',
    titel: 'Wohngeld 2027: Gesetzgebung verfolgen',
    datum: '2026-12-31',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Keine Fortschreibung zum 01.01.2027 geplant. Der Entwurf des Gesetzes zur Vereinfachung und Fortentwicklung des Wohngeldgesetzes (BT-Drs. 21/8284 vom 30.09.2026) setzt sie aus (§ 43 Abs. 11 neu), halbiert die dauerhafte Heizkostenkomponente, ändert Parameter c und die Mietenstufen; Inkrafttreten 01.01.2027 geplant. Bei Verkündung Rechner und Texte nachziehen. Wird nichts verkündet, gelten die Werte 2025 weiter. Stellen im Code, die bei Verkündung nachzuziehen sind: app/finanzen/wohngeld-rechner/page.tsx Z. 157–158 (‚alle zwei Jahre dynamisiert …‘) und Z. 275 (‚Dynamisierungsverordnung vom 21.10.2024‘), lib/berechnungen/wohngeld.ts Z. 65 (Kommentar). Zeilen Stand 01.10.2026. Stand 02.11.2026: nicht verkündet (BGBl. I bis Nr. 327 ohne Wohngeldgesetz, Peter Tageslauf 02.11.2026, QP01); Termin auf 16.11.2026 verschoben. Stand 16.11.2026: nicht verkündet. Der Bundestag hat nach der ersten Lesung (08.10.2026) und der Anhörung im Ausschuss (04.11.2026) noch nicht in zweiter und dritter Lesung beraten (Textarchiv des Bundestags, Stand 15.11.2026), vom Bundesrat liegt nur die Stellungnahme im ersten Durchgang vor (25.09.2026, BR-Drs. 474/26 B); Termin auf 30.11.2026 verschoben. Stand 30.11.2026: weiter nicht beschlossen und nicht verkündet. Die Kurzmeldung hib 768/2026 des Bundestags (Ausdruck mit Stand 29.11.2026) nennt keine zweite und dritte Lesung. Nur eine Sekundärquelle (buerger-geld.org, 19.11.2026) meldet eine Einigung von Union und SPD vom 11.11.2026, die Kürzungen zurückzunehmen und die Anpassung zum 01.01.2027 trotzdem auszusetzen, mit dem Satz „Gesetzlich umgesetzt ist die Einigung noch nicht.“; ob Heizkostenkomponente, Parameter c und Mietenstufen dabei bleiben, sagt sie nicht. Zustimmungsgesetz; letzte Sitzung des Bundesrats 2026 am 18.12.2026 (Termin pnog-2027-pflegeversicherung). Ab jetzt wöchentlich; Termin auf 07.12.2026 verschoben. Stand 08.12.2026: nicht beschlossen. Die Amtliche Tagesordnung des Bundestags (Sitzungen 114 bis 116, Stand 07.12.2026, 14.45 Uhr) führt die zweite und dritte Beratung des Entwurfs am Freitag, 11.12.2026 (116. Sitzung, TOP 26 a, verbundene Beratung, 30 Minuten), mit Beschlussempfehlung und Bericht des Ausschusses für Wohnen, Stadtentwicklung, Bauwesen und Kommunen; deren Drucksachennummer steht dort noch offen (21/…). gegen-hartz.de vom 07.12.2026: Die Koalition habe sich auf Nachbesserungen verständigt, die Anpassung zum 01.01.2027 solle weiterhin ausfallen. Was sich gegenüber BT-Drs. 21/8284 ändert, steht erst mit der Drucksache der Beschlussempfehlung fest. Danach zweiter Durchgang im Bundesrat (letzte Sitzung 2026 am 18.12.2026). Termin auf 14.12.2026 verschoben; dann die Beschlussempfehlung und das Ergebnis der Abstimmung lesen. Stand 15.12.2026: Der Bundestag hat das Gesetz am 11.12.2026 in der Ausschussfassung beschlossen (Beschlussempfehlung BT-Drs. 21/9694 vom 09.12.2026, Vorabfassung; CDU/CSU und SPD dafür, AfD, Grüne und Linke dagegen; Textarchiv des Bundestags). Nach der Synopse der Beschlussempfehlung: Die Fortschreibung zum 01.01.2027 bleibt ausgesetzt (§ 43 Abs. 11 unverändert: „Abweichend von Absatz 1 findet keine Fortschreibung zum 1. Januar 2027 statt.“). Die Halbierung der Heizkostenkomponente entfällt (§ 12 Abs. 6; Bericht: „bleibt die Heizkostenkomponente in ihrer jetzigen Form erhalten“). Anlage 2 wird nicht ersetzt (Bericht: „Die Wohngeldformel beziehungsweise der Wert ‚c‘ wird nicht geändert.“). Aus dem Entwurf übernommen sind dagegen die neue Anlage 1 (Höchstbeträge; die Klimakomponente wird in sie integriert, § 12 Abs. 7 entfällt), § 12 Abs. 5 (laut Bericht redaktionell) und die neue Mietenstufen-Liste der Wohngeldverordnung (Art. 2), dort zusätzlich Kreis Landsberg am Lech von V auf IV. Inkrafttreten 01.01.2027. Eingangsformel „mit Zustimmung des Bundesrates“; zweiter Durchgang im Bundesrat am 18.12.2026 (1071. Sitzung, TOP 61, BR-Drs. 738/26). Bei Verkündung vor dem 01.01.2027 in lib/berechnungen/wohngeld.ts prüfen, ob die neuen Höchstbeträge der Anlage 1 gleich HOECHSTBETRAEGE_WOGG_2026 plus KLIMAKOMPONENTE sind, und die Texte des Rechners zur Dynamisierung und zu den Mietenstufen gegen das Gesetz halten; HEIZKOSTENPAUSCHALE bleibt. Termin auf 21.12.2026 verschoben; dann den Beschluss des Bundesrats und die Verkündung lesen. Stand 18.12.2026: Der Bundesrat hat am 18.12.2026 zugestimmt (1071. Sitzung, TOP 61, BR-Drs. 738/26; nach buerger-geld.org vom 18.12.2026, auf den Seiten des Bundesrats stand das Ergebnis beim Abruf noch nicht). Noch nicht verkündet. Bundesgesetzblatt Teil I am 18.12.2026 gegen 23 Uhr: neueste Ausgabe Nr. 389, Nr. 390 HTTP 404. Der Gesetzesbeschluss bestätigt: Inkrafttreten 01.01.2027 (Art. 3), keine Fortschreibung zum 01.01.2027 (§ 43 Abs. 11). Termin auf 28.12.2026 verschoben; ist das Gesetz dann verkündet, die oben genannten Prüfungen an Anlage 1 und an der Mietenstufen-Liste machen und die Änderungen vor dem 01.01.2027 live haben. Stand 28.12.2026: verkündet. Gesetz zur Vereinfachung und Fortentwicklung des Wohngeldgesetzes, BGBl. 2026 I Nr. 423 vom 23.12.2026; laut der geplanten Prüfung der Jahreswechsel-Welle (rechenfix-Chat, 23.12.2026) gegen die Welle geprüft. Im Code (rechenfix ee9ee7f, 28.12.2026) gibt es nur HOECHSTBETRAEGE_WOGG_2026 und KLIMAKOMPONENTE, nichts für 2027. Die Übernahme gehört zur vorbereiteten Jahreswechsel-Welle; deren Prüfung, ob sie starten kann, ist auf den 29.12.2026 vorgezogen (rechenfix-Chat). Die Prüfungen an Anlage 1 und an der Mietenstufen-Liste und die Texte des Rechners müssen vor dem 01.01.2027 live sein, auch wenn die Welle wegen des Pflegeneuordnungsgesetzes noch wartet. Termin auf 31.12.2026 verschoben.',
    quelle: 'BT-Drs. 21/8284 vom 30.09.2026; docs/jahreswerte-kalender.md, Abschnitt Wohngeld-Dynamisierung',
  },
  {
    id: 'audit-dezember',
    titel: 'Dezember-Audit Jahreswerte',
    datum: '2026-12-10',
    vorlaufTage: 10,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    was: 'Zehn-Punkte-Checkliste für die 01.01.-Wechsel abarbeiten und Letzter-Check-Daten fortschreiben.',
    quelle: 'docs/jahreswerte-kalender.md, Dezember-Audit',
    quittiertVorkommen: '2026-12-10',
    quittiertAm: '2026-12-10',
    quittungVermerk: 'Dezember-Audit 2026 am 10.12.2026 in der Chat-Sitzung, Stand d9e6d4c: Punkt 4 erledigt, Mindestlohn 14,60 € und Minijob-Grenze 633 € schalten zum 01.01.2027 automatisch; Punkt 5 erledigt ohne Änderung, § 24a EStG (gesetze-im-internet.de, am 10.12.2026 gelesen) nennt für 2027 12,4 Prozent und höchstens 589 €, und genau diese Werte führen TAB4 und TAB5 in lib/berechnungen/_lohnsteuer-pap-2026.ts schon; Punkt 6 erledigt ohne Änderung, § 9 Abs. 1 Satz 3 Nr. 4 EStG (ebenso gelesen) nennt 0,38 € je vollen Kilometer ohne Befristung, wie PENDLERPAUSCHALE_SATZ_2026 in pendlerpauschale.ts. Offen mit eigenem Einmaltermin: Punkte 1, 2 und 9 am Einkommensteuerreformgesetz 2027, nicht beschlossen (estreformg-2027, lohnsteuer-pap-2027-endfassung), Punkt 3 (sv-rechengroessen-2027-verfahren), Punkt 7 (pnog-2027-pflegeversicherung), Punkt 8 (midijob-parameter-2027), Punkt 10 (minijob-texte-2027 neu, dazu midijob-parameter-2027 und estreformg-2027).',
  },
  {
    id: 'switch-wirksamkeit-2027',
    titel: 'Stichtag-Switches 01.01.2027 nachprüfen',
    datum: '2027-01-02',
    vorlaufTage: 3,
    bereich: 'Gesetzeswerte',
    was: 'Mindestlohn 14,60 € und Minijob-Grenze 633 € sind als automatischer Switch vorbereitet (Mindestlohn- und Minijob-Rechner), seit Welle 206 auch die KV-Pauschale des gewerblichen Minijobs (17,5 statt 13 Prozent; Minijob-Rechner mit 633 € gewerblich: Zeile „Pauschale Krankenversicherung (17,5 %)“, 110,78 €). Am Stichtag live gegenprüfen, dass sie tatsächlich greifen. Die Rechnerseiten sind statisch gebaut: Bis zum ersten Deploy nach dem 01.01.2027 liefert das HTML noch Grenze 603 €, Mindestlohn 13,90 € und KV-Pauschale 13 Prozent aus, erst der Browser rechnet um, und React meldet dabei einen Hydration-Fehler (Nr. 418, gemessen in Welle 207 mit auf den 01.01.2027 gestellter Uhr). Deshalb am 01.01.2027 einen Production-Deploy auslösen (Deploy-Hook oder Redeploy in Vercel) und im Seitenquelltext von /finanzen/minijob-rechner nachsehen, dass die Schnellwahl „633 € (Grenze)“ zeigt. Brutto-Netto-, Midijob-, Nebenjob-, Nettolohn-Optimierer- und Wahrer-Stundenlohn-Rechner rechnen dagegen bewusst mit dem Stand 2026, bis der Termin midijob-parameter-2027 erledigt ist (SV_RECHENSTAND in lib/berechnungen/brutto-netto.ts). Danach in lib/aenderungen.ts den Punkt „Mindestlohn 14,60 €, Minijob-Grenze 633 €“ aus AUSBLICK streichen und als Eintrag vom 01.01.2027 ins Protokoll schreiben; er ist auf /aktualisierungen seit dem Stichtag unsichtbar. Die übrigen Punkte in AUSBLICK beim jeweiligen Termin genauso umziehen.',
    quelle: 'lib/berechnungen/mindestlohn.ts',
  },
  {
    id: 'midijob-parameter-2027',
    titel: 'Midijob 2027: Faktor F und SV-Rechenstand umstellen',
    datum: '2026-12-31',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Faktor F 2027 aus der BMAS-Bekanntmachung im Bundesanzeiger übernehmen (bekannt zu geben bis 31.12.2026). Ab 01.01.2027 gilt eine neue Formel: § 20 Abs. 2a Satz 2 SGB IV in der Fassung von Art. 2 Nr. 1 GKV-Beitragssatzstabilisierungsgesetz (BGBl. 2026 I Nr. 228) teilt nicht mehr 28 Prozent (13 Prozent KV-Pauschale und 15 Prozent RV-Pauschale), sondern den allgemeinen Beitragssatz der KV (14,6 Prozent) plus den durchschnittlichen Zusatzbeitragssatz (2027: 2,9 Prozent) plus 15 Prozent durch den Gesamtsozialversicherungsbeitragssatz. Mit den Sätzen 2027 (KV 14,6 und 2,9, RV 18,6, AV 2,6, PV 3,6, zusammen 42,3 Prozent) ergibt das 32,5 geteilt durch 42,3 = 0,7683 statt 0,6619 (Herleitung in lib/berechnungen/midijob-parameter.ts, Welle 206); die Bekanntmachung muss diesen Wert bestätigen. In lib/berechnungen/midijob-parameter.ts den Bucket MIDIJOB_2027 anlegen (G 633, OG 2.000, F aus der Bekanntmachung, gueltigAb 2027-01-01) und getAktuelleMidijobParameter auf die Jahreskaskade umstellen; scripts/verify-midijob-p1.ts ruft getAktuelleMidijobParameter und die BE-Formeln ohne Stichtag auf und muss dabei auf 2026 festgelegt oder für beide Jahre geschrieben werden. Erst wenn auch BBG 2027 (Termin sv-rechengroessen-2027-verfahren), Pflegeversicherung 2027 (Termin pnog-2027-pflegeversicherung) und Lohnsteuer-PAP 2027 (Termin lohnsteuer-pap-2027-endfassung, hängt am Einkommensteuerreformgesetz 2027, Termin estreformg-2027) übernommen sind, SV_RECHENSTAND in lib/berechnungen/brutto-netto.ts auf 2027 setzen, damit Minijob-Grenze, Faktor F und Beitragssätze aus demselben Jahr stammen. Die KV-Pauschale des Minijobs im Arbeitgeberanteil (berechneArbeitgeberSvMonat) folgt SV_RECHENSTAND schon über getMinijobKvPauschaleProzent in lib/berechnungen/sv-parameter.ts (2027: 17,5 Prozent). Danach die Texte im Midijob-Block von lib/rechner-config/finanzen.ts (Faktor F 2026, Beispiele) nachziehen. Mit SV_RECHENSTAND wechselt auch der Nebenjob-Rechner (lib/berechnungen/nebenjob.ts) auf die Minijob-Grenze 2027 (633 €): im Block nebenjob-rechner die Stellen mit „603 €“ und „2026“ (seit Welle 210 mit Jahr) und die Tabelle „Nebenjob-Netto: Minijob vs. Steuerkarte“ auf den neuen Rechenstand bringen. Mit SV_RECHENSTAND wechselt auch der Wahrer-Stundenlohn-Rechner auf Feiertage und Mindestlohn 2027 (2027: 5 bundesweite Feiertage von Montag bis Freitag, 225 Arbeitstage bei den Startwerten): im Block wahrer-stundenlohn von lib/rechner-config/finanzen.ts alle Beispielwerte (223 Tage, 18,58 im Monat, 10,27 €, 9,90 €, 0,36 €, 7.786,91 €, Bezugsgrößen 2026) und in lib/social/captions.json den Eintrag wahrer-stundenlohn mit berechneWahrenStundenlohn neu rechnen, danach Bilder und Video nach CLAUDE.md (Social-Post-Bilder). Ist F am 21.12. noch nicht bekannt gegeben, um eine Woche verschieben. Einmaltermin: nach Erledigung entfernen. Stand 18.12.2026: Faktor F 2027 noch nicht bekannt gegeben; die AOK (Stand 18.12.2026) nennt ihn „voraussichtlich 0,7683“, lohn-info.de leitet denselben Wert her. Die BBG 2027 ist verkündet (Termin sv-rechengroessen-2027-verfahren), die Pflegeversicherung 2027 beschlossen (Termin pnog-2027-pflegeversicherung). Geändert ist die Reihenfolge: Der Umstieg wartet nicht mehr auf den Lohnsteuer-PAP 2027. Nach der Übergangsregelung des BMF vom 04.12.2026 rechnen Arbeitgeber ab Januar 2027 mit den Beitragswerten 2027 und der Lohnsteuer nach den PAP 2026. Sobald Faktor F und Pflegeneuordnungsgesetz bekannt gemacht sind, SV_RECHENSTAND und die Beitragswerte (BBG, Zuschlag für Kinderlose, Zusatzbeitrag 2,9 Prozent) auf 2027 stellen, möglichst vor dem 01.01.2027; _lohnsteuer-pap-2026.ts behält dabei seine eigenen Werte 2026 (BBG 101.400 und 69.750 €, Zuschlag 0,6). Die Rechner nennen dann beides: Beiträge 2027, Lohnsteuer vorläufig nach dem PAP 2026. Termin auf 28.12.2026 verschoben. Stand 28.12.2026: Bekanntmachung gelesen. BMAS, Bekanntmachung des Gesamtsozialversicherungsbeitragssatzes und des Faktors F für das Jahr 2027 vom 30.11.2026, BAnz AT 21.12.2026 B5: Gesamtsozialversicherungsbeitragssatz 42,3 Prozent, Faktor F 0,6619; er ergebe sich, „indem der Wert 28 Prozent durch den Gesamtsozialversicherungsbeitragssatz für das Jahr 2027 geteilt“ wird. Das ist die bis 31.12.2026 geltende Formel. Ab 01.01.2027 gilt § 20 Abs. 2a Satz 2 SGB IV in der Fassung von Art. 2 Nr. 1 GKV-Beitragssatzstabilisierungsgesetz (BGBl. 2026 I Nr. 228, in Kraft am 01.01.2027 nach dessen Inkrafttretensartikel Abs. 2; am 28.12.2026 gelesen): allgemeiner Beitragssatz nach § 241 SGB V plus durchschnittlicher Zusatzbeitragssatz nach § 242a SGB V plus Prozentsatz nach § 168 Abs. 1 Nr. 1b SGB VI, geteilt durch den Gesamtsozialversicherungsbeitragssatz, also 32,5 geteilt durch 42,3 = 0,7683. Eine Berichtigung stand bis zur Ausgabe vom 24.12.2026 nicht im Bundesanzeiger (Ausgaben vom 22., 23. und 24.12.2026 gelesen). Empfehlung der Chat-Sitzung: mit 0,7683 nach dem Gesetz rechnen und die abweichende Bekanntmachung hier vermerkt lassen; erscheint eine Berichtigung auf 0,7683, nur die Fundstelle nachtragen, bleibt es bei 0,6619, neu entscheiden. Im Code (rechenfix ee9ee7f, 28.12.2026) gibt es nur MIDIJOB_2026, SV_RECHENSTAND steht auf dem 01.07.2026. Die Übernahme gehört zur vorbereiteten Jahreswechsel-Welle; deren Prüfung, ob sie starten kann, ist auf den 29.12.2026 vorgezogen (rechenfix-Chat). Termin auf 31.12.2026 verschoben.',
    quelle: 'Welle 166; Welle 206 (neue Formel für F)',
  },
  {
    id: 'pnog-2027-pflegeversicherung',
    titel: 'Pflegeneuordnungsgesetz: Beiträge 2027 und Leistungen prüfen',
    datum: '2026-12-31',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Regierungsentwurf vom 30.09.2026 (BT-Drs. 21/8869), erste Lesung 05.11.2026, Anhörung im Gesundheitsausschuss 25.11.2026; zweite und dritte Lesung für den 11.12.2026 und der Bundesrat für den 18.12.2026 geplant (Fachpresse, Stand 22.11.2026). Nachsehen, ob das Gesetz verkündet ist. Laut Entwurf ab 01.01.2027: Beitragszuschlag für Kinderlose 0,9 statt 0,6 Prozentpunkte (trägt der Arbeitnehmer allein, der Arbeitgeberanteil bleibt 1,8 Prozent), Beitragsbemessungsgrenze der Pflegeversicherung gleich der der Krankenversicherung (2027: 6.375 Euro im Monat; nach dem geltenden § 55 Abs. 2 SGB XI wären es 6.075 Euro, siehe Termin sv-rechengroessen-2027-verfahren), Beitragssatz unverändert 3,6 Prozent, Pflichtbeitrag für Minijobs erst ab 2028. Bei Verkündung: lib/berechnungen/pflegeversicherung.ts (ZUSCHLAG_KINDERLOS, pvAnteilAnVorsorge2026) und die BBG in brutto-netto.ts für den Rechenstand 2027 vorbereiten (Termin midijob-parameter-2027) und den Pflegegeld-Rechner (lib/berechnungen/pflegegeld.ts) mit den Leistungsbeträgen 2027 des Gesetzes vergleichen. Nicht verkündet: um eine Woche verschieben. Einmaltermin: nach Erledigung entfernen. Stand 18.12.2026: beschlossen, noch nicht verkündet. Der Bundestag hat das Gesetz am 11.12.2026 beschlossen, der Bundesrat hat es am 18.12.2026 passieren lassen (1071. Sitzung, TOP 50, BR-Drs. 727/26; Seite des Bundesrats zu TOP 50). Bundesgesetzblatt Teil I am 18.12.2026 gegen 23 Uhr: neueste Ausgabe Nr. 389, Nr. 390 HTTP 404. Der Gesetzesbeschluss bestätigt für § 55 SGB XI die Werte des Entwurfs (Art. 1 Nr. 47, in Kraft am 01.01.2027): Beitragssatz 3,6 Prozent, Beitragsbemessungsgrenze nach § 223 Abs. 4 SGB V (2027: 6.375 € im Monat), Zuschlag für Kinderlose 0,9 Prozentpunkte. Das Pflegegeld bleibt 2027 unverändert, die neuen Beträge nach § 37 Abs. 1 SGB XI (356, 608, 809 und 999 € für die Pflegegrade 2 bis 5, Art. 2 Nr. 6a) gelten ab 01.01.2028; der Arbeitgeberbeitrag für Minijobs (§ 59b SGB XI, Art. 2 Nr. 12) gilt ebenfalls erst ab 2028. Zum 01.01.2027 ändern sich dagegen zwei Angaben des Pflegegeld-Rechners (ENTLASTUNGSBETRAG und VERHINDERUNGSPFLEGE_MAX in lib/berechnungen/pflegegeld.ts): Laut buerger-geld.org vom 18.12.2026 beträgt der Entlastungsbetrag in den Pflegegraden 2 bis 5 bis zu 393 € je Quartal statt 131 € im Monat, und für die Verhinderungspflege gelten innerhalb des Überbrückungsbetrags von 3.539 € Höchstbeträge je Pflegegrad (1.100, 1.650, 2.375 und 3.000 € im Jahr). Diese Beträge und KURZZEITPFLEGE_MAX vor der Übernahme am Gesetz lesen. Termin auf 28.12.2026 verschoben; ist das Gesetz dann verkündet, müssen Beiträge und Pflegegeld-Rechner vor dem 01.01.2027 live sein. Stand 28.12.2026: weiter nicht verkündet. Bundesgesetzblatt Teil I am 28.12.2026 gelesen bis Nr. 431 vom 28.12.2026, Nr. 432 HTTP 404. Keine der Ausgaben Nr. 388 bis 431 ist das Pflegeneuordnungsgesetz. Die Übernahme gehört zur vorbereiteten Jahreswechsel-Welle; deren Prüfung, ob sie starten kann, ist auf den 29.12.2026 vorgezogen (rechenfix-Chat). Ist das Gesetz am 31.12.2026 nicht verkündet, gilt ab 01.01.2027 bis zur Verkündung der geltende § 55 SGB XI (Beitragsbemessungsgrenze 6.075 € statt 6.375 €, Zuschlag für Kinderlose 0,6 statt 0,9 Prozentpunkte, siehe oben); dann entscheiden, ob die übrigen Teile der Welle ohne die Pflege-Teile starten. Termin auf 31.12.2026 verschoben.',
    quelle: 'BT-Drs. 21/8869; Welle 206',
  },
  {
    id: 'minijob-umlagen-2027',
    titel: 'Minijob: Umlagesätze 2027 prüfen',
    datum: '2026-12-31',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Die Minijob-Zentrale gibt die Umlagesätze des Folgejahres im Dezember bekannt (für 2026 am 16.12.2025). In lib/berechnungen/minijob.ts stehen U1 0,8 Prozent, U2 0,22 Prozent und Insolvenzgeldumlage 0,15 Prozent (Stand 2026); der Minijob-Rechner rechnet sie ab 01.01.2027 unverändert weiter. Ändert sich ein Satz zum 01.01.2027: als Stichtag-Switch einbauen wie die KV-Pauschale (getMinijobKvPauschaleProzent in lib/berechnungen/sv-parameter.ts, Welle 206) und die Umlagen-Texte im Block minijob-rechner von lib/rechner-config/finanzen.ts (1,17 Prozent gewerblich, 1,02 Prozent Privathaushalt) mit Jahr versehen. Bleiben alle gleich: Termin entfernen. Einmaltermin. Stand 17.12.2026: nicht bekannt gegeben. Das Magazin der Minijob-Zentrale (gespeicherte Fassung vom 17.12.2026) führt als neuesten Beitrag den vom 11.12.2026 und keinen zu den Umlagen 2027; Ratgeber im Dezember melden die Sätze 2027 als noch nicht veröffentlicht. Haufe erwartet U1 und U2 unverändert, nennt dafür aber keinen Beschluss und keine Bekanntmachung. Die Stellungnahme der Minijob-Zentrale zum Referentenentwurf des Einkommensteuerreformgesetzes 2027 (August 2026) rechnet für 2027 mit 0,8, 0,22 und 0,15 Prozent; das ist eine Planungstabelle, keine Bekanntgabe. Eine Verordnung mit abweichendem Satz der Insolvenzgeldumlage für 2027 ist nicht veröffentlicht; ohne sie gilt der gesetzliche Satz von 0,15 Prozent (§ 360 SGB III) weiter. Termin auf 21.12.2026 verschoben; ist bis dahin nichts bekannt gegeben, um eine Woche verschieben. Stand 18.12.2026: Die Insolvenzgeldumlage sinkt zum 01.01.2027 voraussichtlich von 0,15 auf 0,12 Prozent. Der Bundestag hat das am 10.12.2026 mit dem Gesetz zur Modernisierung und Digitalisierung der Arbeitsförderung beschlossen (BT-Drs. 21/9678, BR-Drs. 724/26, Bundesrat am 18.12.2026, TOP 47; Ergebnis beim Abruf nicht gefunden). Das Magazin der Minijob-Zentrale vom 18.12.2026 nennt 0,12 Prozent unter dem Vorbehalt der Verkündung, die AOK (Stand 18.12.2026) führt für 2027 U1 0,8, U2 0,22 und Insolvenzgeldumlage 0,12 Prozent. Bundesgesetzblatt Teil I am 18.12.2026 gegen 23 Uhr: neueste Ausgabe Nr. 389, Nr. 390 HTTP 404. Nach der Verkündung und vor dem 01.01.2027 in lib/berechnungen/minijob.ts INSOLVENZGELDUMLAGE_2026 als Stichtag-Switch bauen (2027: 0,12 Prozent, Umlagen gewerblich zusammen 1,14 statt 1,17 Prozent, Privathaushalt unverändert 1,02). Wird das Gesetz 2026 nicht verkündet, gelten 0,15 Prozent weiter (§ 360 SGB III). Termin auf 28.12.2026 verschoben. Stand 28.12.2026: verkündet. Gesetz zur Modernisierung und Digitalisierung der Arbeitsförderung vom 21.12.2026, BGBl. 2026 I Nr. 411 vom 22.12.2026, Regelungstext gelesen: Art. 1 Nr. 49a setzt in § 360 SGB III 0,12 statt 0,15 Prozent, in Kraft am 01.01.2027 (Art. 12 Abs. 1); Art. 2 Nr. 1b setzt den Satz zum 01.01.2028 wieder auf 0,15 Prozent (Art. 12 Abs. 7). Die Senkung gilt also nur für 2027. U1 und U2: laut Haufe (Seite ohne Datum) 2027 unverändert 0,8 und 0,22 Prozent; eine Bekanntmachung der Minijob-Zentrale ist nicht gelesen. Im Code (rechenfix ee9ee7f, 28.12.2026) steht INSOLVENZGELDUMLAGE_2026 mit 0,15 Prozent fest. Vor dem 01.01.2027 als Stichtag-Switch bauen: 0,12 Prozent für 2027, ab 2028 wieder 0,15 Prozent. Termin auf 31.12.2026 verschoben.',
    quelle: 'lib/berechnungen/minijob.ts (Welle 167)',
  },
  {
    id: 'minijob-texte-2027',
    titel: 'Minijob-Rechner: Texte mit Minijob-Grenze und Pauschalen auf 2027',
    datum: '2027-01-04',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Dezember-Audit Punkt 10. Der Minijob-Rechner rechnet zum Tagesdatum und zeigt ab 01.01.2027 die Minijob-Grenze 633 € und die KV-Pauschale 17,5 Prozent, seine Texte nicht: Karolas Register (karola.py register . --alle, KV04) führt am Stand d9e6d4c im Block minijob-rechner von lib/rechner-config/finanzen.ts 14 Stellen mit 603 € ohne Jahr (Zeilen 3750 bis 3919: Kennzahlen, beide Beispielrechnungen mit 13 Prozent KV-Pauschale und 1,17 Prozent Umlagen, Eigenanteil, eine FAQ-Antwort). Vor dem 01.01.2027 an jeder Stelle das Jahr 2026 dazuschreiben oder den Wert aus der Lib einsetzen; nach dem 01.01.2027 die Beispiele auf 2027 heben (633 €, 17,5 Prozent, Umlagen nach Termin minijob-umlagen-2027, Pauschsteuer nach Termin estreformg-2027). Zusammen mit minijob-umlagen-2027 in einer Welle. Die fünf übrigen Stellen aus KV04 (Blöcke midijob-rechner und nebenjob-rechner) folgen SV_RECHENSTAND und gehören zu Termin midijob-parameter-2027. Einmaltermin: nach Erledigung entfernen. Stand 17.12.2026: Der Teil vor dem 01.01.2027 ist mit dem Commit erledigt, der diesen Satz einführt. Die 14 Stellen aus KV04 im Block minijob-rechner tragen das Jahr 2026 jetzt in derselben Zeile (Kennzahlen Minijob-Grenze und Jahresgrenze, die neun Formeln der beiden Beispielrechnungen, das Fazit der Arbeitnehmer-Rechnung, die Kennzahl Eigenanteil und die FAQ-Antwort zur RV-Befreiung), dazu die Überschrift der Arbeitnehmer-Rechnung; Karolas Register zählt im Block danach keine Stelle mehr. Offen ist der zweite Teil: die Beispiele auf 2027 heben (633 €, 17,5 Prozent, Umlagen nach Termin minijob-umlagen-2027, Pauschsteuer nach Termin estreformg-2027), jede Stelle mit dem Jahr 2027 in derselben Zeile, danach Abnahme durch Karola. Termin auf 04.01.2027 verschoben.',
    quelle: 'docs/jahreswerte-kalender.md, Dezember-Audit Punkt 10; Karola register KV04',
  },
  {
    id: 'minijob-kv-pauschale-folgejahr',
    titel: 'Minijob: KV-Pauschale des Folgejahres eintragen',
    datum: '2027-11-05',
    vorlaufTage: 5,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    was: 'Seit 01.01.2027 ist die Pauschale des Arbeitgebers zur Krankenversicherung im gewerblichen Minijob der allgemeine Beitragssatz (14,6 Prozent) plus der durchschnittliche Zusatzbeitragssatz des Jahres (§ 249b Satz 1 SGB V). Das BMG gibt den Zusatzbeitragssatz des Folgejahres bis zum 1. November im Bundesanzeiger bekannt (§ 242a Abs. 2 SGB V). In lib/berechnungen/sv-parameter.ts die Konstante für das Folgejahr anlegen (Muster KV_ZUSATZBEITRAG_VOLL_DURCHSCHNITT_2027_PROZENT) und getMinijobKvPauschaleProzent um den Stichtag 01.01. des Folgejahres erweitern; ohne Eintrag rechnet die Funktion weiter mit dem Satz 2027 (17,5 Prozent). Danach die Texte im Block minijob-rechner von lib/rechner-config/finanzen.ts (17,5 Prozent, 110,78 € bei 633 €), den Satz zur Krankenversicherung im Block nebenjob-rechner und scripts/verify-stichtag-2027.ts nach dem Muster für das neue Jahr nachziehen. Der Zusatzbeitragssatz geht auch in Faktor F ein (Dezember-Audit Punkt 8).',
    quelle: '§ 242a Abs. 2 und § 249b SGB V; Karola-Bericht minijob-rechner vom 25.11.2026 (B3); Welle 207',
  },
  {
    id: 'estreformg-2027',
    titel: 'Einkommensteuerreformgesetz 2027 verfolgen',
    datum: '2027-01-11',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    was: 'Regierungsentwurf vom 02.09.2026 (BT-Drs. 21/8235), erste Lesung 08.10.2026, Stellungnahme des Bundesrats 16.10.2026; die zweite und dritte Lesung war am 03.11.2026 noch nicht angesetzt. Laut Entwurf ab 2027 unter anderem ein neuer Einkommensteuertarif, ein höherer Arbeitnehmer-Pauschbetrag und eine Pauschsteuer im Minijob von 5 statt 2 Prozent (§ 40a Abs. 2 EStG). Nachsehen, ob das Gesetz verkündet ist. Wenn ja: Lohnsteuer-PAP 2027 (Termin lohnsteuer-pap-2027-endfassung), Einkommensteuer- und Werbungskosten-Werte nach dem Dezember-Audit, die Pauschsteuer in lib/berechnungen/minijob.ts (fest 2 Prozent; als Stichtag-Switch wie die KV-Pauschale) und die Texte im Block minijob-rechner von lib/rechner-config/finanzen.ts nachziehen. Wenn nein: um eine Woche verschieben. Einmaltermin: nach Erledigung entfernen. Stand 10.12.2026 (Dezember-Audit): nicht beschlossen. Die Amtliche Tagesordnung des Bundestags für die Sitzungen 114 bis 116 (09. bis 11.12.2026, Stand 08.12.2026, 20.45 Uhr) führt das Gesetz nicht; bundestakt.de nennt mit DIP-Stand 03.11.2026 als letzten Schritt die Unterrichtung BT-Drs. 21/8823 vom 28.10.2026 (Stellungnahme des Bundesrats und Gegenäußerung), eine Beschlussempfehlung des Finanzausschusses gibt es dort nicht. Das Gesetz trägt auch Dezember-Audit Punkt 2: laut Entwurf (NWB vom 29.10.2026, BDO vom 02.10.2026) ab 01.01.2027 Kindergeld 267 statt 259 € im Monat und Kinderfreibetrag für das sächliche Existenzminimum 3.564 statt 3.414 € je Elternteil (7.128 € zusammen), BEA-Freibetrag unverändert 2.928 €; dazu Grundfreibetrag 12.564 € und Arbeitnehmer-Pauschbetrag 1.430 €. Bei Verkündung zusätzlich lib/berechnungen/kindergeld.ts (KINDERGELD_PRO_KIND_MONAT, KIFB_SAECHLICH_ZUSAMMEN_2026) als Stichtag-Switch nachziehen und die Textstellen nach Dezember-Audit Punkt 10 behandeln: Karolas Register (karola.py register . --alle, KV06) führt am Stand d9e6d4c 89 Einträge mit Jahreswerten 2026, darunter Arbeitnehmer-Pauschbetrag 1.230 € (14), Kinderfreibetrag (12), Zonengrenzen (11), Grundfreibetrag (9), Reichensteuer-Grenze (7) und Soli-Freigrenze (5). Stand 18.12.2026: nicht beschlossen und 2026 nicht mehr zu erwarten. Zweite und dritte Lesung haben nicht stattgefunden, das Gesetz stand nicht auf der Tagesordnung des Bundesrats am 18.12.2026 (1071. Sitzung). vollbesteuert.de, Stand 17.12.2026, gibt die Unionsfraktion vom 15.12.2026 wieder: „nicht mehr in diesem Jahr“. Zum 01.01.2027 bleiben damit Einkommensteuertarif, Grundfreibetrag, Kindergeld, Kinderfreibetrag, Arbeitnehmer-Pauschbetrag und die Pauschsteuer von 2 Prozent im Minijob auf dem Stand 2026; ob das Gesetz später rückwirkend gilt, steht erst mit dem Beschluss fest. Termin auf 11.01.2027 verschoben.',
    quelle: 'BT-Drs. 21/8235; Welle 206',
  },
  {
    id: 'audit-juni',
    titel: 'Juni-Audit Jahreswerte',
    datum: '2027-06-01',
    vorlaufTage: 10,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    was: 'Rentenwert, Pfändungsfreigrenzen (zweijährlich, nächste 01.07.2028), Witwenrente-Freibetrag, Krankengeld-Höchstsatz.',
    quelle: 'docs/jahreswerte-kalender.md, Juni-Audit',
  },
  {
    id: 'audit-august-bafoeg',
    titel: 'August-Audit BAföG und AFBG',
    datum: '2027-08-01',
    vorlaufTage: 10,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    was: 'Bedarfssätze, Wohnpauschalen, KV/PV-Zuschläge zum Wintersemester; AFBG-Sätze meist gleichzeitig.',
    quelle: 'docs/jahreswerte-kalender.md, August-Audit',
  },
  {
    id: 'eeg-2027-genehmigung',
    titel: 'EEG 2027: Verkündung, EU-Genehmigung und Sätze der Bundesnetzagentur prüfen',
    datum: '2027-01-04',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Stand 22.12.2026: Bundestag (10.12.) und Bundesrat (18.12.) haben das EEG 2027 beschlossen, im Bundesgesetzblatt stand es noch nicht, die Genehmigung der EU-Kommission (§ 104) fehlte. Prüfen: 1. Verkündung auf recht.bund.de, Fundstelle in lib/berechnungen/eeg-einspeiseverguetung.ts und in die Quellen des Photovoltaik-Rechners. 2. Genehmigung im Bundesanzeiger; ist sie da, den Hinweis unter der Auswahl „Inbetriebnahme“ (PhotovoltaikRechner.tsx), die FAQ zur Einspeisevergütung, die Infobox zur Rechtslage (lib/rechner-config/wohnen.ts) und den Satz zur EU-Kommission im Social-Text (lib/social/captions.json, photovoltaik-rechner, zweimal) anpassen. 3. Fördersätze der Bundesnetzagentur ab 01.01.2027: 7,0 ct unter 20 kW bestätigt? Gibt es noch einen höheren Satz für Volleinspeisung (§ 48 Abs. 2a ist im Beschluss nicht ausdrücklich gestrichen)? Fehlt die Genehmigung noch, das Datum hier bewusst weiterschieben.',
    quelle: 'BR-Drs. 735/26; lib/berechnungen/eeg-einspeiseverguetung.ts, EEG_2027',
  },
  {
    id: 'stromverbrauch-haushalte',
    titel: 'Stromverbrauch nach Haushaltsgröße: neue Ausgabe der BDEW-Studie',
    datum: '2027-05-24',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'Die BDEW-Studie „Stromverbrauch im Haushalt“ erschien zuletzt im Mai 2026 (Haushalte 2025). Gibt es eine neue Ausgabe, HAUSHALTSVERBRAUCH, HAUSHALTSVERBRAUCH_ALLE, VERBRAUCHSANTEILE und VERBRAUCH_WOHNFORM in lib/berechnungen/stromverbrauch.ts anpassen (die Wohnform steht in der Langfassung), dazu die Jahre in den Texten der beiden Stromrechner (lib/rechner-config/wohnen.ts) und die Sollwerte in scripts/verify-stromverbrauch.ts.',
    quelle: 'https://www.bdew.de/energie/stromverbrauch-haushalt-studie/',
  },
  {
    id: 'smard-einzelhandel-strom',
    titel: 'Wechselersparnis beim Strom: neue Zahlen der Bundesnetzagentur',
    datum: '2027-11-01',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'Die Bundesnetzagentur veröffentlicht Ende Oktober auf SMARD die Einzelhandelsdaten Strom und Gas. STROMWECHSEL_BNETZA in lib/berechnungen/strompreis.ts anpassen (Preise am 1. April, Vorteil der Wechsler, Stichtag, Zeitraum), dazu die Sollwerte in scripts/verify-stromverbrauch.ts.',
    quelle: 'https://www.smard.de/page/home/topic-article/444/221452/einzelhandelsdaten-strom-und-gas',
  },
  {
    id: 'handwerkerbonus-2027',
    titel: 'Handwerkerbonus: 15 statt 20 Prozent, falls die Steuerreform kommt',
    datum: '2027-01-11',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Gehört zum Termin estreformg-2027. Der Entwurf des Einkommensteuerreformgesetzes 2027 (BT-Drs. 21/8235) senkt die Steuerermäßigung für Handwerkerleistungen (§ 35a Abs. 3 EStG) ab dem Veranlagungszeitraum 2027 von 20 auf 15 Prozent und den Höchstbetrag von 1.200 auf 900 €; haushaltsnahe Dienstleistungen und Minijob im Haushalt bleiben. Stand 25.12.2026: nicht beschlossen. Bei Verkündung STEUERERMAESSIGUNG_35A in lib/berechnungen/steuererstattung.ts um einen eigenen Satz für Handwerker und das Steuerjahr ergänzen, dazu die Texte im Steuererstattungs- und im Umzugskosten-Rechner (dort stehen 20 Prozent für beide Gruppen) und scripts/verify-steuererstattung.ts. Bis dahin zusammen mit estreformg-2027 verschieben. Einmaltermin: nach Erledigung entfernen.',
    quelle: 'https://www.gesetze-im-internet.de/estg/__35a.html',
  },
  {
    id: 'monitoringbericht-strom',
    titel: 'Ökostrompreis: neuer Monitoringbericht Energie',
    datum: '2027-12-01',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'Bundesnetzagentur und Bundeskartellamt veröffentlichen Ende November den Monitoringbericht Energie. OEKOSTROM_BNETZA in lib/berechnungen/strompreis.ts anpassen (Ökostrom, alle Verträge, Anteil der Haushalte, Adresse des PDF), dazu die Seitenzahl in den Quellen des Stromvergleich-Rechners und die Sollwerte in scripts/verify-stromverbrauch.ts. Stichtag und Grundversorgung im selben Satz kommen aus STROMWECHSEL_BNETZA (Termin smard-einzelhandel-strom).',
    quelle: 'https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf',
  },
  {
    id: 'umzugspreise',
    titel: 'Umzugskosten-Rechner: Preise mit den Quellen abgleichen',
    datum: '2027-11-15',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'Die Seiten aus UMZUG_QUELLEN in lib/berechnungen/umzugskosten.ts öffnen und UMZUG_VERGLEICH nachziehen, dazu die Aufpreise in ZUSATZ_PREISE.veroeffentlicht. Liegt die Mitte des Rechners bei einem Eintrag der Sparkasse nicht mehr in der Spanne, FIRMA_PREISE anpassen; scripts/verify-umzugskosten.ts prüft das. Dann Wagenmiete und freie Kilometer (lkwvermietung.de), Nachsendeauftrag (deutschepost.de), Kfz-Ummeldung (ADAC) und den Mautsatz (Anlage 1 BFStrMG, kleinste Klasse über 3,5 t, Euro VI, CO₂-Klasse 1). UMZUG_STAND setzen, die Tagesangaben im Text (Fußnote der Vergleichstabelle, Kasten „Richtwerte und Stand“, Quellen) in lib/rechner-config/alltag.ts mitziehen, dazu den Social-Text.',
    quelle: 'https://www.sparkasse.de/pk/ratgeber/wohnen/zu-hause/umzugskosten.html',
  },
  {
    id: 'umzugspauschale',
    titel: 'Umzugspauschale: neues BMF-Schreiben?',
    datum: '2027-03-15',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'UMZUGSPAUSCHALE in lib/berechnungen/umzugskosten.ts (964, 643, 193 und 1.286 €) gilt seit dem 01.03.2024. Die Beträge hängen am Endgrundgehalt der Besoldungsgruppe A 13 und steigen mit der Bundesbesoldung, bekannt gegeben durch ein BMF-Schreiben. Im Lohnsteuer-Handbuch des neuen Jahres (Anhang 29 IV) nachsehen. Bei neuen Beträgen die Konstante, das Datum 01.03.2024, „auch 2026“ und „Stand 2026“ in den Texten des Umzugskosten-Rechners (lib/rechner-config/alltag.ts) ändern.',
    quelle: 'https://esth.bundesfinanzministerium.de/lsth/2026/B-Anhaenge/Anhang-29/IV/inhalt.html',
  },
  {
    id: 'heizpreise-oel-pellets',
    titel: 'Heizöl und Pellets: Jahresmittel nachziehen',
    datum: '2027-07-05',
    vorlaufTage: 0,
    wiederholungMonate: 6,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'HEIZOEL_2026 und PELLETS_2026 in lib/berechnungen/heizpreise.ts gegen die Quellen prüfen: Weekly Oil Bulletin der EU-Kommission (Historie als XLSX, Heizöl Deutschland mit Steuern, € je 1.000 l) und depi.de (6 t). Im Juli das Mittel der letzten zwölf Monate mit dem Rechenwert vergleichen und ab 10 % Abweichung umstellen, im Januar das Mittel des abgelaufenen Jahres einsetzen. „2026“ steht in den Namen der Konstanten, in preisHinweis(), in den Texten beider Rechner (lib/rechner-config/wohnen.ts), in den Meta-Beschreibungen und im Social-Text. Danach verify-heizpreise.ts und die Kacheln.',
    quelle: 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en',
  },
  {
    id: 'heizpreise-monitoringbericht',
    titel: 'Gas-, Heizstrom- und Fernwärmepreise aus der neuen Ausgabe übernehmen',
    datum: '2027-12-01',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'Ende November erscheint der Monitoringbericht Energie. PREISE_BNETZA in lib/berechnungen/heizpreise.ts (Gas Haushalte, Wärmepumpe mit getrennter und gemeinsamer Messung, Nachtspeicher) und waermepumpen_tarif in lib/berechnungen/strompreis.ts anpassen, dazu FERNWAERME_AGFW (Preisübersicht der AGFW, Juli) und GAS_NEUVERTRAG (BDEW-Gaspreisanalyse). Stichtag mitziehen, Sollwerte in verify-heizpreise.ts und verify-wohnen-p1.ts neu rechnen, Social-Texte und Kacheln beider Rechner.',
    quelle: 'https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf',
  },
  {
    id: 'heizdaten-kww',
    titel: 'Heizrechner: Technikkatalog, Gebäudereport und Strommix prüfen',
    datum: '2027-09-15',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'In lib/berechnungen/heizpreise.ts abgleichen: NUTZUNGSGRAD, JAZ_PLANUNG, WARTUNG_NETTO, VERBRAUCH_BAUJAHR, GASHEIZUNG_NETTO und die Erdwärmepumpe mit der neuen Fassung des KWW-Technikkatalogs (Tabellen 2, 4, 5, 9, 10, 12, 40 und 54), WAERMEVERBRAUCH mit dem dena-Gebäudereport, WP_ANGEBOTE mit der Verbraucherzentrale Rheinland-Pfalz und JAZ_GEMESSEN mit dem Fraunhofer ISE. STROMMIX_CO2 in lib/berechnungen/strompreis.ts mit dem Umweltbundesamt (neuer Wert jeweils im Frühjahr); er steht auch im Photovoltaik- und im Balkonkraftwerk-Rechner.',
    quelle: 'https://www.kww-halle.de/angebote/infothek/detail/kww-technikkatalog-waermeplanung-begleitdokument',
  },
  {
    id: 'co2-preis-2028',
    titel: 'CO₂-Preis ab 2028 in die Heizrechner übernehmen',
    datum: '2027-12-01',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: '§ 10 Abs. 2 BEHG nennt den Korridor von 55 bis 65 € nur für 2026 und 2027. Nachsehen, was ab 01.01.2028 gilt (Verlängerung oder europäischer Handel für Gebäude und Verkehr), CO2_PREIS in lib/berechnungen/heizpreise.ts anpassen und die Absätze „Heizung tauschen“ (Heizkostenrechner) und „Was die Rechnung in den nächsten Jahren verschiebt“ (Wärmepumpen-Rechner) in lib/rechner-config/wohnen.ts. Danach den Eintrag entfernen.',
    quelle: 'https://www.gesetze-im-internet.de/behg/__10.html',
  },
  {
    id: 'strompreis-2027',
    titel: 'Strompreise nach der Stromsteuersenkung nachziehen',
    datum: '2027-01-18',
    vorlaufTage: 5,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Seit 01.01.2027 beträgt die Stromsteuer 0,1 statt 2,05 ct/kWh (§ 16 Abs. 2 StromStG), mit Mehrwertsteuer rund 2,3 ct weniger. In lib/berechnungen/strompreis.ts alle vier Werte neu belegen (BDEW-Strompreisanalyse, Ausgabe Januar 2027; Verivox für Neukunden und Grundversorgung), dazu STROMPREIS_META. In lib/rechner-config/wohnen.ts beim Stromkosten-Rechner im Abschnitt „Was den Strompreis beeinflusst“ die Anteile 59 und 41 Prozent, die Preise vom Dezember 2026 und den Satz „Die Preise auf dieser Seite haben noch den Stand 2026“ ersetzen, ebenso „rund 41 %“ in der Fußnote zur Preis-Tabelle beim Stromvergleich-Rechner. Die Sollwerte mit Preis in scripts/verify-stromverbrauch.ts (Wechsel, Photovoltaik) nachziehen. In lib/social/captions.json die Einträge mit Strompreis neu rechnen (photovoltaik, stromkosten, stromvergleich, energiekosten, heizkosten, poolkosten, eauto-ladekosten, stromverbrauch-geraete), danach Bilder und Videos nach CLAUDE.md. Danach Karola für alle Rechner mit Strompreis.',
    quelle: 'BGBl. 2026 I Nr. 393 vom 21.12.2026, Art. 15 und 17',
  },
  {
    id: 'tankrabatt-ende-2026',
    titel: 'Tankrabatt endet: Hinweis und Preise nachziehen',
    datum: '2027-01-02',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Die Senkung nach § 68 EnergieStG endet am 31.12.2026. Ab 01.01.2027 gelten wieder die Sätze des § 2 Abs. 1 EnergieStG (Benzin 654,50 €, Diesel 470,40 € je 1.000 l). tankrabattHinweis neu fassen oder entfernen, Preise mit dem ersten ADAC-Bundesschnitt nach dem 01.01.2027 aktualisieren. Außerdem auf /auto/spritkosten-rechner nachziehen (lib/rechner-config/auto.ts): im Block „Spritpreise verstehen: Tagesschwankung & Zusammensetzung“ den Absatz ‚Eine Besonderheit gilt 2026 …‘ und den ersten Absatz zur 12-Uhr-Regel, die Checkliste ‚Zur günstigsten Uhrzeit tanken‘, die FAQ zu den Spritpreis-Schwankungen und den quellen-Eintrag „Energiesteuergesetz (EnergieStG)“. Die 12-Uhr-Regel endet zum Jahreswechsel (Bundesrat 18.12.2026); den neuen Tagesverlauf beim ADAC nachlesen. Ab 06.01.2027 sollen Höchstpreise gelten (Spritpreisdeckel, zunächst bis Ende April 2027): entscheiden, ob die Seite ihn nennt. Stand 28.12.2026: Beides ist verkündet. Das Kraftstoffpreisanpassungsgesetz (12-Uhr-Regel, BGBl. 2026 I Nr. 82) tritt mit Ablauf des 31.12.2026 außer Kraft (Art. 11 des Gesetzes vom 21.12.2026, BGBl. 2026 I Nr. 412). Die Kraftstoffhöchstpreisverordnung (KHPV, BGBl. 2026 I Nr. 431 vom 28.12.2026, auf Grund des Kraftstoffhöchstpreisgesetzes, Art. 10 desselben Gesetzes) tritt am 01.01.2027 in Kraft und mit Ablauf des 30.04.2027 außer Kraft (§§ 7, 8). Die Markttransparenzstelle für Kraftstoffe ermittelt montags bis freitags Höchstpreise je Liter für Super E5, Super E10 und Diesel und veröffentlicht sie beim Bundeskartellamt, für Autobahntankstellen jeweils 0,35 € je Liter mehr. Ein Höchstpreis gilt ab 12 Uhr des Folgetags, wenn seit der Veröffentlichung mindestens 20 Stunden vergangen sind, sonst ab 12 Uhr des zweiten Tags (§ 3); Länder können abweichende Höchstpreise festlegen (§ 5). Wann die ersten Höchstpreise gelten, hängt an ihrer ersten Veröffentlichung; der 06.01.2027 steht nicht in der Verordnung. Beim Aktualisieren der Preise in spritpreise-parameter.ts und im Text zur besten Tankzeit berücksichtigen, dass von Januar bis April Höchstpreise gelten.',
    quelle: '§ 68 EnergieStG (gesetze-im-internet.de, abgerufen 01.10.2026); Änderungsgesetz laut Chat-Recherche BGBl. 2026 I Nr. 275 vom 30.09.2026 (Art. 11: § 68 EnergieStG für 01.10. bis 31.12.2026, in Kraft nach Art. 13 Abs. 4; am 28.12.2026 auf recht.bund.de gelesen); Ende der 12-Uhr-Regel und Kraftstoffhöchstpreisgesetz: BGBl. 2026 I Nr. 412, Art. 10 und 11; KHPV: BGBl. 2026 I Nr. 431',
  },
  {
    id: 'tabaksteuer-2027-raucher-rechner',
    titel: 'Tabaksteuer Stufe 2027: Raucher-Rechner nachziehen',
    datum: '2027-01-04',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Seit 01.01.2027 gilt die erste Stufe der Tabaksteuererhöhung (Zigaretten 14,34 Cent je Stück plus 21,05 Prozent des Kleinverkaufspreises). Auf /gesundheit/raucher-rechner die beiden FAQ zum Schachtelpreis und zu den Jahresausgaben auf einen amtlich belegten Durchschnittspreis 2027 umstellen, sobald BMF oder Destatis ihn nennen; bis dahin bleibt der Stand 2026 im Text. Außerdem prüfen: Standardwert preisProPackung in components/rechner/RaucherRechner.tsx, das beispiel-Feld in lib/rechner-config/gesundheit.ts und die Beschreibung von preisProPackung in lib/ki-rechner/tools.ts.',
    quelle: 'Drucksache 21/8605 (Beschlussempfehlung Finanzausschuss, 14.10.2026), Bundestag-Beschluss vom 15.10.2026; Welle 161',
  },
  {
    id: 'verarbeitungsverzeichnis-durchsicht',
    titel: 'Verarbeitungsverzeichnis durchsehen',
    datum: '2027-02-18',
    vorlaufTage: 14,
    wiederholungMonate: 6,
    bereich: 'Recht',
    was: 'VT-13 gegen den tatsächlichen Dienstleisterbestand abgleichen: Zugänge, Abgänge, Drittlandtransfers, AVV-Stand.',
    quelle: 'Fassung 18.08.2026, lokal bei Karsten als .docx',
  },
  {
    id: 'dpf-angemessenheit',
    titel: 'Angemessenheitsbeschluss Data Privacy Framework prüfen',
    datum: '2026-09-24',
    vorlaufTage: 7,
    wiederholungMonate: 3,
    bereich: 'Recht',
    was: 'Nachsehen, ob der Angemessenheitsbeschluss der EU-Kommission vom 10.07.2023 zum EU-US Data Privacy Framework noch in Kraft ist. Anlass: Der US Supreme Court hat am 29.06.2026 in Trump v. Slaughter die Unabhängigkeit der FTC verneint; der EDSA hat die Kommission am 31.07.2026 zur Prüfung der Folgen aufgefordert. Fällt der Beschluss, müssen die Abschnitte 5, 6 und 11 der Datenschutzerklärung noch am selben Tag auf Art. 46 Abs. 2 lit. c DSGVO umgestellt werden — die Standardvertragsklauseln liegen bei Vercel, Hostinger und Plus Five Five, Inc. (Resend) vertraglich bereits vor. Zusätzlich bei jedem Durchlauf den Listenstatus der beiden US-Unterauftragnehmer von Hostinger prüfen: Cloudflare, Inc. stand am 05.10.2026 auf Active mit dem Unterstatus Re-certification under Review, nächste Fälligkeit 15.09.2027; Proofpoint, Inc. am selben Tag unverändert, nächste Fälligkeit 24.04.2027. Ebenso den Listenstatus von Plus Five Five, Inc. (Resend, Teilnehmer Nr. 8907) prüfen: am 11.09.2026 Active mit dem Unterstatus Re-certification under Review, nächste Fälligkeit 03.03.2027. Deshalb liegt der erste Durchlauf auf dem 24.09.2026 und nicht im Dezember.',
    quelle: 'app/datenschutz/page.tsx, Abschnitte 5, 6 und 11',
    quittiertVorkommen: '2026-12-24',
    quittiertAm: '2026-12-21',
    quittungVermerk: 'Am 21.12.2026 gelesen: Durchführungsbeschluss (EU) 2023/1795 laut EUR-Lex in Kraft, die USA stehen weiter in der Liste der Kommission; das Rechtsmittel Latombe (C-703/25 P) ist anhängig, ohne bekannten Termin; die Kommission prüft die Folgen von Trump v. Slaughter, ohne eine Änderung vorzuschlagen. Teilnehmerliste: Cloudflare Active, Fälligkeit 15.09.2027, der Unterstatus Re-certification under Review steht nicht mehr da; Proofpoint Active – Re-certification under Review, 24.04.2027; Resend (Plus Five Five) Active – Re-certification under Review, 03.03.2027. Keine Folge für die Datenschutzerklärung.',
  },
  {
    id: 'hostinger-unterauftragnehmer',
    titel: 'Unterauftragnehmer von Hostinger abgleichen',
    datum: '2027-03-04',
    vorlaufTage: 14,
    wiederholungMonate: 6,
    bereich: 'Recht',
    was: 'Anhang 3 des Hostinger-Auftragsverarbeitungsvertrags gegen den geführten Stand vom 04.09.2026 prüfen: AWS EMEA, Google Cloud EMEA, Cloudflare, MailChannels, Proofpoint, Anthropic Ireland, spectra tech. Nach Abschnitt 6.3 des Vertrags werden neue Unterauftragnehmer dort ergänzt, mit zehn Tagen Widerspruchsfrist. Zugänge außerhalb der EU können Abschnitt 11 der Datenschutzerklärung berühren.',
    quelle: 'https://www.hostinger.com/legal/dpa, Anhang 3',
  },
  {
    id: 'beg-degression',
    titel: 'BEG-Heizungsförderung: halbjährliche Kürzung übernehmen',
    datum: '2027-02-01',
    vorlaufTage: 21,
    wiederholungMonate: 6,
    bereich: 'Gesetzeswerte',
    was: 'Für Anträge ab diesem Tag sinken die förderfähigen Kosten der ersten Wohneinheit um 750 € (ab 01.02.2027: 28.000 → 27.250 €, halbjährlich weiter bis 22.000 € Ende 2030) und der Klimageschwindigkeitsbonus um 4 Punkte (ab 01.02.2027: 16 → 12 %, ab 01.08.2028 entfällt er). Vorher bei der KfW (Heizungsförderung, Zuschuss 458) prüfen, ob die Stufe so gilt. Dann in lib/berechnungen/beg-foerderung.ts die Werte nach Antragsdatum staffeln, den Wärmepumpen-Rechner und die Texte in lib/rechner-config/wohnen.ts mitziehen, verify-wohnen-p1 ergänzen. Nach der letzten Stufe (01.08.2030) den Termin löschen.',
    quelle: 'Welle 182 (Kopfkommentar lib/berechnungen/beg-foerderung.ts); BEG-Reform für Anträge ab 21.07.2026, Zusammenfassung oekozentrum.nrw vom 06.08.2026',
  },
  {
    id: 'streaming-preise',
    titel: 'Streaming-Kosten-Rechner: Preise der Dienste prüfen',
    datum: '2027-01-20',
    vorlaufTage: 7,
    wiederholungMonate: 3,
    bereich: 'Inhalt',
    was: 'Die Preise in lib/berechnungen/streaming-kosten.ts mit den Preisseiten der Anbieter vergleichen (Stand 20.10.2026, Welle 182). Spotify hat in den Niederlanden bereits erhöht, eine Preisrunde in Deutschland ist wahrscheinlich. Bei Änderungen Preise und Stand-Kommentar anpassen und die Einträge streaming-kosten-rechner und abo-rechner in lib/social/captions.json neu rechnen, danach Bilder nach CLAUDE.md. Abo-, Kaffee- und Lieferservice-Rechner lesen dieselbe Liste, ihre Texte rechnen sich selbst. Dabei zwei weitere Preise prüfen: ChatGPT Plus (CHATGPT_PLUS in lib/berechnungen/abo.ts) und Uber One (LIEFERPASS in lib/berechnungen/lieferservice.ts), jeweils mit neuem Stand.',
    quelle: 'Welle 182',
  },
  {
    id: 'mietrechtsreform-2027',
    titel: 'Mietrechtsreform: Bundesrat und Verkündung prüfen',
    datum: '2027-01-29',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Der Bundestag hat das Gesetz am 17.12.2026 beschlossen (BT-Drs. 21/9936), der Bundesrat berät frühestens am 29.01.2027. Prüfen: Hat der Bundesrat zugestimmt, und steht es im Bundesgesetzblatt (recht.bund.de)? Danach in zwei Schritten umstellen. 1. Am Tag nach der Verkündung gilt § 557b Abs. 4 BGB (Indexmiete: über 3 % im Jahr zählt nur die Hälfte, in Gebieten mit 15 % Kappungsgrenze): in lib/berechnungen/indexmiete.ts mit einer Frage nach dem Gebiet einbauen, die Texte des Indexmiete-Rechners umschreiben (auch „keine Kappungsgrenze“ und „in voller Höhe“). 2. Am ersten Tag des vierten Monats nach der Verkündung gelten Möbelzuschlag (§ 556d Abs. 1a, § 556g Abs. 1b) und Kurzzeitmiete (§ 549 Abs. 2 Nr. 1): Mietpreisbremse-Rechner (FAQ, Ausnahmentabelle, Infobox „Mietrechtsreform“, Auswahl „Ausnahme?“) und Mietrechner (FAQ zur Mietpreisbremse). Der Stand steht für alle drei in lib/mietrechtsreform.ts, dazu der Eintrag in AUSBLICK (lib/aenderungen.ts). Noch nicht verkündet: Datum hier und in lib/mietrechtsreform.ts weiterschieben.',
    quelle: 'https://dserver.bundestag.de/btd/21/099/2109936.pdf',
  },
  {
    id: 'steuerklassen-2030',
    titel: 'Steuerklassen III und V: Stand des Entwurfs prüfen',
    datum: '2027-02-15',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Der Referentenentwurf für das Steuervereinfachungsgesetz 2027 (BMF, 10.11.2026) will die Klassen III und V zum 01.01.2030 in die Klasse IV mit Faktor überführen. Prüfen: Hat das Kabinett beschlossen, liegt der Entwurf im Bundestag, ist er verkündet? Den Stand in zwei Blogartikeln nachziehen und dort `aktualisiert` in meta.ts neu setzen: warum-steuerklasse-3-keine-steuern-spart (Abschnitt „2030 ist Schluss“, „Der Stand im Dezember 2026“, Quelle KPMG gegen die amtliche tauschen, sobald es eine gibt) und warum-kinder-die-lohnsteuer-nicht-senken (Abschnitt „Was 2027 kommen soll“), dazu die FAQ „Werden die Steuerklassen III und V abgeschafft?“ im Steuerklassen-Vergleich-Rechner (finanzen.ts). Noch offen: Termin um drei Monate verschieben.',
    quelle: 'https://kpmg.com/de/de/themen/2026/11/stvereinfg2027.html',
  },
  {
    id: 'elterngeld-reform-2027',
    titel: 'Elterngeld-Reform: Stand im Bundestag prüfen',
    datum: '2027-01-18',
    vorlaufTage: 0,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Die Reform des Elterngeldes liegt im Bundestag (BT-Drs. 21/9748, gleich BR-Drs. 675/26), der Bundesrat hat am 18.12.2026 Änderungen verlangt, die erste Lesung ist nach Presseangaben für den 14.01.2027 vorgesehen. Prüfen, ob das Gesetz beschlossen und verkündet ist. Geplant für Geburten ab 01.11.2027: 330 bis 1.900 €, 80 % in den ersten vier Monaten je Elternteil und 50 % danach, vier reservierte Monate je Elternteil und sechs freie, kein Partnerschaftsbonus, Kalenderjahr vor der Geburt als Grundlage; dazu Änderungen im Mutterschutzgesetz. Verkündet: elterngeld-rechner, elternzeit-rechner und mutterschutz-rechner nach dem Geburtstag umstellen. Noch offen: den Stand in der FAQ „Was ändert sich beim Elterngeld ab November 2027?“ und in AUSBLICK (lib/aenderungen.ts) nachziehen und den Termin um zwei Monate verschieben.',
    quelle: 'https://dserver.bundestag.de/brd/2026/0675-26.pdf',
  },
  {
    id: 'leasing-rueckspiegel',
    titel: 'Leasingfaktor-Rechner: neue Durchschnitte von LeasingMarkt.de',
    datum: '2027-02-15',
    vorlaufTage: 0,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    projekt: 'rechenfix.de',
    was: 'LeasingMarkt.de veröffentlicht jedes Jahr einen Leasing-Rückspiegel für das Vorjahr. Jahr, Durchschnitte (gesamt, privat, gewerblich, je Antrieb) und Adresse in LEASINGFAKTOR_MARKT (lib/berechnungen/leasingfaktor.ts) übernehmen und die Bewertungsskala auf der Ratgeberseite vergleichen. Die Texte des Rechners lesen die Werte von dort; in der Tabelle nach Antrieb die Spalte „Einordnung“ prüfen.',
    quelle: 'https://www.leasingmarkt.de/magazin/leasing/leasingfaktor',
  },
  {
    id: 'kindergeld-antragslos',
    titel: 'Kindergeld-Rechner: Start des Kindergelds ohne Antrag prüfen',
    datum: '2027-03-01',
    vorlaufTage: 14,
    bereich: 'Inhalt',
    was: 'Seit 01.01.2027 kann die Familienkasse bei Neugeborenen auf den Antrag verzichten (§ 67 Abs. 2 EStG, BGBl. 2026 I Nr. 307). Laut Bundesregierung ab Frühjahr 2027 für Familien, die bereits Kindergeld beziehen, ab Ende 2027 auch für erste Kinder. Auf arbeitsagentur.de nachsehen, ob und für wen das Verfahren läuft, und die Texte des Kindergeld-Rechners in lib/rechner-config/finanzen.ts nachziehen (Abschnitt „Was sich 2026 ändert“, Direktvergleich „Antrag nötig“, Checkliste, Tipp-Box, FAQ „Wie beantrage ich Kindergeld?“). Danach den Eintrag entfernen oder auf den Start für erste Kinder verschieben.',
    quelle: 'Welle 195; BGBl. 2026 I Nr. 307 (Art. 4: Inkrafttreten 01.01.2027); bundesregierung.de, „Kindergeld ohne Antrag“ vom 25.09.2026',
  },
  {
    id: 'crawl-rsc-nachmessung',
    titel: 'Search Console: Wirkung der robots.txt-Sperre für ?_rsc= nachmessen',
    datum: '2027-02-01',
    vorlaufTage: 7,
    bereich: 'Betrieb',
    was: 'In der Search Console ablesen und mit dem Stand vom 17.12.2026 vergleichen (Kopfkommentar in app/robots.ts). Einstellungen, Crawling-Statistik, letzte 90 Tage: Anteil „Anderer Dateityp“ (vorher 44 %, fast nur ?_rsc=-Adressen), Anteil HTML (vorher 8 %), Zweck „Erkennung“ (vorher 0 %). Indexierung, Seiten: indexiert (vorher 69), „Gefunden – zurzeit nicht indexiert“ (vorher 127, darunter alle Blogartikel). Erscheint dort der Grund „Durch robots.txt-Datei blockiert“ mit ?_rsc=-Adressen, ist das die gewollte Folge. Zeigt die Statistik wieder Abrufe zur „Erkennung“ und sind die Blogartikel abgerufen, können wieder neue Rechner kommen (Entscheidung vom 17.12.2026: keine neuen Rechner, solange Google keine neuen Seiten abruft). Einmaltermin: nach der Messung entfernen.',
    quelle: 'app/robots.ts (Kopfkommentar); Search Console, Crawling-Statistik und Bericht Seiten',
  },
  {
    id: 'eeg-2027-absenkung',
    titel: 'EEG: Einspeisevergütung sinkt zum 01.08.2027',
    datum: '2027-08-01',
    vorlaufTage: 30,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Für Inbetriebnahmen ab 01.08.2027 sinkt der anzulegende Wert um 1 Prozent, danach alle sechs Monate (§ 49 EEG 2027). Den Satz der Bundesnetzagentur als neuen Stichtag in lib/berechnungen/eeg-einspeiseverguetung.ts eintragen, die Auswahl „Inbetriebnahme“ im Photovoltaik-Rechner und die Tabelle „Einspeisevergütung nach Inbetriebnahme und Anlagengröße“ (lib/rechner-config/wohnen.ts) ergänzen. In lib/social/captions.json den Eintrag photovoltaik-rechner mit dem Rechner neu rechnen (8 kWp, 6.800 kWh, 10.400 €), danach Bilder und Video nach CLAUDE.md. Danach diesen Termin auf den 01.02.2028 setzen.',
    quelle: 'BR-Drs. 735/26, § 49 EEG 2027',
  },
  {
    id: 'eauto-foerderung-phev-2027',
    titel: 'E-Auto-Förderung: Regel für Plug-in-Hybride ab 01.07.2027 prüfen',
    datum: '2027-06-01',
    vorlaufTage: 14,
    bereich: 'Gesetzeswerte',
    was: 'Nachsehen, ob BMUKN oder BAFA einen Förderaufruf oder eine geänderte Förderrichtlinie für Plug-in-Hybride und Range-Extender mit Erstzulassung ab 01.07.2027 veröffentlicht haben (Nr. 6 der Richtlinie vom 19.05.2026). Wenn ja: EAUTO_PHEV_ZULASSUNG_BIS und die Plug-in-Beträge in lib/berechnungen/eauto-foerderung.ts, die Texte des eauto-foerderung-rechner in lib/rechner-config/auto.ts und scripts/verify-eauto-foerderung.ts nachziehen. Wenn nein: Der Rechner zeigt ab 01.07.2027 zugelassene Plug-in-Hybride schon als nicht förderfähig; Termin entfernen. Einmaltermin.',
    quelle: 'Förderrichtlinie E-Auto-Förderung vom 19.05.2026, Nr. 6 (bundesumweltministerium.de); lib/berechnungen/eauto-foerderung.ts',
  },
  {
    id: 'eauto-foerderung-richtlinie',
    titel: 'E-Auto-Förderung: Richtlinie und Förderstopp prüfen',
    datum: '2027-03-15',
    vorlaufTage: 7,
    wiederholungMonate: 3,
    bereich: 'Gesetzeswerte',
    was: 'Auf bafa.de und bundesumweltministerium.de nachsehen, ob die Förderrichtlinie vom 19.05.2026 geändert wurde, das BAFA einen Förderstopp ausgesprochen hat (Nr. 9) oder seine Häufigen Fragen anders antworten als am 22.12.2026 (Nachweise und Steuerjahre, BundID, Tageszulassungen, Ersatzfahrzeug). Bei einer Änderung Beträge, Grenzen und Zeiträume in lib/berechnungen/eauto-foerderung.ts, die Texte des eauto-foerderung-rechner in lib/rechner-config/auto.ts und scripts/verify-eauto-foerderung.ts nachziehen; bei einem Förderstopp einen deutlichen Hinweis in Rechner und Texten ergänzen. Danach quittieren.',
    quelle: 'Förderrichtlinie E-Auto-Förderung vom 19.05.2026 (bundesumweltministerium.de), BAFA E-Auto-Förderung; lib/berechnungen/eauto-foerderung.ts',
  },
  {
    id: 'eauto-verbrenner-annahmen',
    titel: 'E-Auto oder Verbrenner: Annahmen und Restwerte prüfen',
    datum: '2027-06-14',
    vorlaufTage: 7,
    wiederholungMonate: 6,
    bereich: 'Inhalt',
    was: 'Restwerte dreijähriger Pkw bei der DAT nachsehen (dat.de, monatliche Meldung zum Gebrauchtwagenmarkt) und mit dem Kopfkommentar in lib/berechnungen/wertverlust-auto.ts vergleichen. Weichen E-Auto oder Verbrenner um mehr als drei Prozentpunkte ab, die Raten dort, scripts/verify-eauto-verbrenner.ts, scripts/verify-autokosten.ts, die Texte des wertverlust-auto-rechner in lib/rechner-config/auto.ts (Beispiele dort mit festen Zahlen) und den Social-Text des autokosten-rechner nachziehen. Im selben Zug die Startwerte EV_STANDARD in lib/berechnungen/eauto-verbrenner.ts gegen den ADAC-Kostenvergleich halten (Kaufpreise, Wartung, Wallbox) und THG_ANGEBOTE_2027 auf das nächste Jahr stellen. Die Absätze mit ADAC-, DAT- und Verivox-Zahlen im eauto-verbrenner-rechner nennen ihren Stand und bleiben bis dahin richtig.',
    quelle: 'dat.de, adac.de (Kostenvergleich Elektroauto, Wallbox-Kosten); lib/berechnungen/wertverlust-auto.ts, lib/berechnungen/eauto-verbrenner.ts',
  },
  {
    id: 'adac-autokosten-uebersicht',
    titel: 'ADAC Autokostenübersicht: neue Ausgabe übernehmen',
    datum: '2027-05-03',
    vorlaufTage: 7,
    wiederholungMonate: 6,
    bereich: 'Inhalt',
    was: 'Der ADAC gibt die Übersicht im Frühjahr (April) und im Herbst (Oktober) neu heraus. In lib/berechnungen/adac-autokosten.ts Stand, günstigstes Modell, VW Golf (gleiche Ausstattung oder ihr Nachfolger), Zahl der Modelle und Zahl der Modelle unter 600 € im Monat übernehmen, dazu die Meldung zu Gebrauchtwagen, falls es eine neue gibt. Texte im autokosten-rechner und im reisekosten-rechner ziehen von selbst nach; im Titel der Quelle steht die Ausgabe fest (lib/rechner-config/auto.ts). scripts/verify-autokosten.ts prüft, dass Monatswert und Cent je Kilometer zusammenpassen.',
    quelle: 'https://assets.adac.de/Autodatenbank/Autokosten/autokostenuebersicht.pdf',
  },
  {
    id: 'autobahn-spritpreise',
    titel: 'Spritkosten: Preisabstand der Autobahntankstellen übernehmen',
    datum: '2027-07-12',
    vorlaufTage: 7,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    was: 'Der ADAC vergleicht im Sommer die Preise an Autobahntankstellen mit denen abseits der Autobahn (zuletzt 07.07.2026: im Schnitt 33 Cent je Liter, je nach Bundesland 17 bis 43). In lib/berechnungen/alltagsverbrauch.ts AUTOBAHN_AUFSCHLAG und die Quelle in VERBRAUCH_QUELLEN übernehmen, der Text im spritkosten-rechner zieht nach. Dabei nachsehen, ob es zu den übrigen Werten dort (VERBRAUCH_EINFLUSS: Dachbox, Fahrradträger, Wohnwagen, Durchschnittsverbrauch) neuere Tests gibt.',
    quelle: 'https://presse.adac.de/meldungen/adac-ev/verkehr/autobahntankstellen-im-schnitt-um-33-cent-je-liter-teurer.html',
  },
  {
    id: 'taxitarife',
    titel: 'Taxitarife der sieben Städte mit den Verordnungen abgleichen',
    datum: '2027-04-26',
    vorlaufTage: 7,
    wiederholungMonate: 6,
    bereich: 'Gesetzeswerte',
    was: 'Je Stadt die Quelle aus lib/berechnungen/taxi.ts öffnen und Grundpreis, Kilometerpreise mit Grenzen, Wartezeit, Großraumzuschlag und Festpreise vergleichen; beschlossene Änderungen gleich als eigene Phase mit Stichtag eintragen. Danach TARIFE_STAND auf den Prüftag setzen. Schon eingetragen: Hamburg ab 01.02.2027, Köln ab 01.03.2027. Beantragt war im November 2026 in Stuttgart ein Tarifkorridor ohne neue Preise. Texte und Stadt-Vergleich im taxi-rechner ziehen von selbst nach, der Social-Text rechnet mit Berlin. scripts/verify-taxi-smoke.ts erweitern.',
    quelle: 'lib/berechnungen/taxi.ts, Feld quelleUrl je Stadt',
  },
  {
    id: 'tourismusanalyse',
    titel: 'Deutsche Tourismusanalyse: neue Ausgabe übernehmen',
    datum: '2027-02-15',
    vorlaufTage: 7,
    wiederholungMonate: 12,
    bereich: 'Inhalt',
    was: 'Die Stiftung für Zukunftsfragen veröffentlicht die Analyse Anfang Februar. Im reisekosten-rechner (lib/rechner-config/alltag.ts) Kosten pro Person und je Ziel, Tageskosten, Reisedauer, Anteile, die Quellenangaben mit der Nummer der Ausgabe und das Sparbeispiel (rund 135 € im Monat) nachziehen; dabei den Super Sparpreis der Bahn und die Versicherungsbeiträge prüfen.',
    quelle: 'https://www.stiftungfuerzukunftsfragen.de/',
  },
  {
    id: 'stromsteuer-befristung-2027',
    titel: 'Stromsteuer: Senkung auf 0,1 ct endet am 31.12.2027',
    datum: '2027-12-01',
    vorlaufTage: 14,
    bereich: 'Gesetzeswerte',
    projekt: 'rechenfix.de',
    was: 'Prüfen, ob der Gesetzgeber § 16 StromStG verlängert hat. Wenn nicht, gelten ab 01.01.2028 wieder 2,05 ct/kWh. STROMSTEUER in lib/berechnungen/strompreis.ts und die Texte im Stromkosten- und im Stromvergleich-Rechner (lib/rechner-config/wohnen.ts) anpassen.',
    quelle: 'BGBl. 2026 I Nr. 393 vom 21.12.2026, Art. 15',
  },
];

/** Normiert auf UTC-Tagesbeginn, damit Zeitzonen keine Off-by-one erzeugen. */
function tagesbeginn(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getTime();
}

/**
 * Nächstes Vorkommen. Einmaltermine liefern ihr Datum unverändert zurück —
 * auch wenn es lange vorbei ist.
 *
 * Der Monatswechsel wird bewusst NICHT über `setUTCMonth` auf dem Datum selbst
 * gemacht: bei Tagen > 28 rechnet JavaScript still in den Folgemonat über
 * (30.01. + 1 Monat = 02.03.), und der Termin driftet danach dauerhaft. Statt-
 * dessen wird Jahr/Monat separat fortgezählt und der Tag auf das Monatsende
 * gekappt. Ein am 30. verankerter Monatstermin fällt im Februar also auf den
 * 28. bzw. 29. und im Folgemonat wieder auf den 30.
 */
export function naechstesVorkommen(termin: Termin, heuteIso: string): string {
  if (!termin.wiederholungMonate) return termin.datum;

  const start = new Date(`${termin.datum}T00:00:00Z`);
  const ankerTag = start.getUTCDate();
  const heute = tagesbeginn(heuteIso);

  let jahr = start.getUTCFullYear();
  let monat = start.getUTCMonth();

  const bauen = (): { iso: string; zeit: number } => {
    const letzterTag = new Date(Date.UTC(jahr, monat + 1, 0)).getUTCDate();
    const tag = Math.min(ankerTag, letzterTag);
    const d = new Date(Date.UTC(jahr, monat, tag));
    return { iso: d.toISOString().slice(0, 10), zeit: d.getTime() };
  };

  let aktuell = bauen();
  let schutz = 0;
  while (aktuell.zeit < heute && schutz < 600) {
    monat += termin.wiederholungMonate;
    jahr += Math.floor(monat / 12);
    monat = ((monat % 12) + 12) % 12;
    aktuell = bauen();
    schutz++;
  }
  return aktuell.iso;
}

/**
 * Das Vorkommen, das als nächstes erledigt werden muss. Einmaltermine: ihr
 * Datum. Wiederkehrende: das erste Vorkommen ab QUITTUNGSPFLICHT_AB, das nach
 * `quittiertVorkommen` liegt. Hängt bewusst nicht vom heutigen Tag ab — ein
 * nicht quittiertes Vorkommen bleibt stehen, auch wenn es vorbei ist.
 */
export function offenesVorkommen(termin: Termin): string {
  if (!termin.wiederholungMonate) return termin.datum;
  let grenze = QUITTUNGSPFLICHT_AB;
  if (termin.quittiertVorkommen) {
    const tagDanach = new Date(tagesbeginn(termin.quittiertVorkommen) + 86400000)
      .toISOString()
      .slice(0, 10);
    if (tagDanach > grenze) grenze = tagDanach;
  }
  return naechstesVorkommen(termin, grenze);
}

export interface Terminlage {
  ueberfaellig: { termin: Termin; datum: string; tage: number; unquittiert: boolean }[];
  faellig: { termin: Termin; datum: string; tage: number }[];
}

/**
 * `ueberfaellig`: Datum liegt vor heute (Einmaltermine nach Ablauf, wiederkehrende ab QUITTUNGSPFLICHT_AB bis zur Quittung).
 * `faellig`:      Datum liegt innerhalb des Vorlauffensters.
 * Alles Weitere wird bewusst nicht gemeldet — die Mail soll kurz bleiben.
 */
export function getTerminlage(heuteIso: string, termine: Termin[] = TERMINE): Terminlage {
  const heute = tagesbeginn(heuteIso);
  const ueberfaellig: Terminlage['ueberfaellig'] = [];
  const faellig: Terminlage['faellig'] = [];

  for (const termin of termine) {
    const datum = offenesVorkommen(termin);
    const tage = Math.round((tagesbeginn(datum) - heute) / 86400000);
    if (tage < 0) ueberfaellig.push({ termin, datum, tage, unquittiert: !!termin.wiederholungMonate });
    else if (tage <= termin.vorlaufTage) faellig.push({ termin, datum, tage });
  }

  ueberfaellig.sort((a, b) => a.tage - b.tage);
  faellig.sort((a, b) => a.tage - b.tage);
  return { ueberfaellig, faellig };
}
