# Änderungshistorie Rechtstexte — rechenfix.de

Jede Änderung an einem Rechtstext wird hier eingetragen — auch die von Susanne Recht selbstständig ausgerollten. Abgleich beim Quartalslauf:

```bash
git log --oneline --grep='^recht:'
```

Lücken zwischen Commits und diesem Protokoll bedeuten, dass am Verfahren vorbei geändert wurde.

Ablageort ist bewusst das Repo und nicht der Skill-Ordner: Skills liegen schreibgeschützt und werden beim Update ersetzt.

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 16.08.2026 | `/ueber-uns` | Zwei Verweise „§ 5 TMG" durch „§ 5 DDG" ersetzt. Das TMG wurde am 14.05.2024 durch das Digitale-Dienste-Gesetz abgelöst; die Impressumspflicht steht seither in § 5 DDG. Die Impressumsseite selbst war bereits korrekt. | A | Digitale-Dienste-Gesetz § 5, `https://www.gesetze-im-internet.de/ddg/` | `320f332` |
| 16.08.2026 | `/impressum` | Sichtbares Stand-Datum „16. August 2026" ergänzt, Darstellung von `/datenschutz` übernommen (gleiche Klassen, gleiche Position). Vorher trug die Seite kein Datum. | A | Susanne Recht, Erstbefund Scan 16.08.2026 | `f4c5e5a` |
| 16.08.2026 | `/barrierefreiheit` | Stand-Datum „Mai 2026" ergänzt, ohne Tagesangabe. Das Datum bezeichnet den Zeitpunkt der letzten Barrierefreiheitsprüfung, nicht der letzten Dateiänderung; der genaue Tag ist nicht mehr feststellbar. Ein erfundener Tag wäre präziser formuliert und weniger wahr. Formatvorbild: `/nutzungsbedingungen` („Stand: Juli 2026"). | A | Auskunft des Betreibers, Prüfung im Mai 2026 | `fe6e142` |
| 19.08.2026 | `/datenschutz` | **Welle 110c.** Abschnitt 2: Zweck der serverseitigen Nutzungsstatistik um „PDF-Downloads, KI-Nutzung“ ergänzt. Abschnitt 8a: Ereignisart „Nutzung der KI-Funktionen“ aufgenommen — gespeichert werden Bezeichnung der Funktion, Bezeichnung des Rechners, ob die Anfrage erfolgreich war, und der Zeitstempel, ausdrücklich nicht Eingaben, Frage und Antwort; Verweis auf Abschnitt 9. Sichtbares Stand-Datum blieb „17. August 2026“ und rückte erst am 22.08.2026 mit Welle R8 — drei Tage lang trug die Seite ein zu frühes Datum, heute ohne Folge. **Nachtrag vom 02.11.2026:** Der Commit trägt kein `recht:`-Präfix und stand bis dahin nicht im Protokoll; gefunden bei der Vollprüfung Q4/2026 (Punkt 1), am 02.11.2026 durch vollständige Durchsicht dieser Datei bestätigt (kein Eintrag unter anderem Wortlaut, kein Eintrag vom 19.08.2026). | A | Diff von `8692dae` (zwei Zeilen in `app/datenschutz/page.tsx`); Ereigniserfassung der KI-Funktionen aus Welle 110 | `8692dae` |
| 22.08.2026 | `/impressum` | Abschnitt „Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV" ergänzt (Karsten Kautz, Dülkener Straße 35, 47804 Krefeld), eingefügt zwischen Umsatzsteuer-ID und Verbraucherstreitbeilegung im Aufbau der Nachbarabschnitte. Sichtbares Stand-Datum von „16. August 2026" auf „22. August 2026" gehoben. Kein anderer Abschnitt berührt. Grund: Der Blog kann journalistisch-redaktionell gestaltete Inhalte enthalten; Entscheidung des Betreibers vom 21.08.2026, die Angabe aufzunehmen, statt die Abgrenzung offenzuhalten. | A | § 18 Abs. 2 MStV; keine Behördenauskunft, keine Abmahnung zugrunde liegend | `08c45af` |
| 22.08.2026 | `/datenschutz` | **Welle R8.** Abschnitt 9: Anfragenzähler zutreffend beschrieben — Schlüssel ist ein mit geheimem Schlüssel gebildeter Prüfwert über die IP-Adresse, nicht „je Gerät"; der zweite Zähler der KI-Erklärungen (Minutenfenster, Prozessspeicher) ergänzt; ausdrücklich festgehalten, dass auf dem Endgerät nichts gespeichert oder ausgelesen wird; Folge der IP-Schlüsselung benannt (geteiltes Kontingent, Neubeginn bei IP-Wechsel); Rechtsgrundlage Art. 6 Abs. 1 lit. f DSGVO ergänzt. Abschnitt 2: Zweck „Begrenzung missbräuchlicher Nutzung" in die Übersicht aufgenommen. Abschnitt 8a: Querverweis auf Abschnitt 9 gesetzt. Stand-Datum auf 22. August 2026. | B | Codestand `/api/ki-rechner` und `/api/explain`, verifiziert 22.08.2026 (Salz seit `3d2ca22`); Art. 5 Abs. 1 lit. a, Art. 12 Abs. 1, Art. 13 Abs. 1 lit. c und Abs. 2 lit. a, Art. 6 Abs. 1 lit. f DSGVO | `62b7e77`, `1af3f4d`, `3c6ad22`, `e719fb5` |
| 28.08.2026 | `/impressum` | Abschnitt „Verbraucherstreitbeilegung / Universalschlichtungsstelle" ersatzlos entfernt. Er erklärte die Teilnahme an einem Streitbeilegungsverfahren vor der Universalschlichtungsstelle des Zentrums für Schlichtung e.V., Straßburger Straße 8, 77694 Kehl am Rhein, samt Link auf verbraucher-schlichter.de. Kein Ersatztext; der folgende Abschnitt „Hinweis zu Affiliate-Links" rückt auf und bleibt unverändert. Sichtbares Stand-Datum von „22. August 2026" auf „28. August 2026". Kein anderer Abschnitt und keine andere Datei berührt. **Anmerkung zur Begründung:** Der Commit-Betreff nennt als Grund, § 36 Abs. 1 Nr. 1 VSBG greife mangels Verbraucherverträgen nicht. Der Wortlaut trägt das nicht — Absatz 1 knüpft an „ein Unternehmer, der eine Webseite unterhält oder Allgemeine Geschäftsbedingungen verwendet", nicht an den Abschluss von Verbraucherverträgen. Tragend ist stattdessen **§ 36 Abs. 3 VSBG**: Von der Pflicht nach Absatz 1 Nummer 1 ausgenommen ist, wer am 31. Dezember des Vorjahres zehn oder weniger Personen beschäftigt hat. Absatz 1 Nummer 2 greift nach der Entfernung ohnehin nicht mehr, weil weder eine Selbstverpflichtung noch eine gesetzliche Teilnahmepflicht besteht. Das Ergebnis ist in beiden Lesarten dasselbe; festgehalten wird die Abweichung, damit sie beim Quartalslauf nicht als geprüfte Begründung weitergelesen wird. | B | § 36 VSBG im Wortlaut, abgerufen 28.08.2026, `https://www.gesetze-im-internet.de/vsbg/__36.html` (HTTP 200); Beschäftigtenzahl nach Betreiberangabe; Entscheidung des Betreibers vom 28.08.2026 | `f0ca18d` |
| 04.09.2026 | `/datenschutz` | **Welle 133.** Abschnitt 11: Postfachanbieter **Hostinger International Ltd.** (61 Lordou Vironos str., 6023 Larnaca, Zypern) ergänzt, mit EU-Speicherung der Nachrichten, dem Unterauftragnehmer **Proofpoint, Inc.** (USA) — technische Begleitdaten regelmäßig, voller Nachrichteninhalt einschließlich Anhängen erst bei ausdrücklicher Verdachtsmeldung — und dem Verweis auf Anhang 3 des Auftragsverarbeitungsvertrags; dazu eine eigene Drittland-Hinweisbox (Art. 45 DSGVO über das EU-US Data Privacy Framework, im Übrigen Standardvertragsklauseln nach Art. 46 Abs. 2 lit. c DSGVO). Abschnitt 5: Standardvertragsklauseln als Rückfallweg neben dem Angemessenheitsbeschluss ergänzt — sie sind über Schedule 3 des Vercel-DPA vertraglich bereits Bestandteil, standen aber nicht im Text. Stand-Datum auf 4. September 2026. Abschnitt 9 (KI-Funktionen) und der Resend-Absatz unberührt. **Anlass war eine Lücke, kein Fehler im Bestehenden:** Die Erklärung nannte bisher keinen Postfachanbieter — `grep -ri "hostinger"` über das Repo lieferte genau einen Treffer, und der lag in `lib/termine.ts`. Wer an `info@rechenfix.de` schrieb, dessen Nachricht lag damit bei einem Auftragsverarbeiter, der in der Erklärung nicht vorkam (Art. 13 Abs. 1 lit. e, wegen des US-Unterauftragnehmers auch lit. f). | B | Support-Auskunft Hostinger vom 04.09.2026; Hostinger-DPA Fassung 18.08.2026, Abschnitte 1, 6.3, 9.1 und Anhang 3, `https://www.hostinger.com/legal/dpa`; Vercel-DPA Fassung 17.03.2026, wirksam 31.03.2026, Schedule 3, `https://vercel.com/legal/dpa` | `79df0e4`, `97d490c`, `d6002b0` |
| 06.09.2026 | `/impressum` | Wirtschafts-Identifikationsnummer **DE293513316-00001** nach § 139 c AO ergänzt, unmittelbar nach der Umsatzsteuer-Identifikationsnummer im selben Abschnitt; Formulierung und Auszeichnung nach der Form der Nachbarzeile (Gesetz ausgeschrieben, Leerzeichen vor dem Buchstabenzusatz). Sichtbares Stand-Datum von „28. August 2026" auf „6. September 2026". Kein anderer Abschnitt und keine andere Rechtsseite berührt; strukturierte Daten unangetastet (`vatID`/`taxID` kommen im Repo nicht vor). **Die Angabe ist freiwillig:** § 5 Abs. 1 Nr. 6 DDG verlangt die USt-IdNr. **oder** die W-IdNr., und die USt-IdNr. stand bereits im Impressum. Die Ergänzung erfolgt auf ausdrückliche Entscheidung des Betreibers vom 06.09.2026, **nicht zur Erfüllung einer Pflicht** — wer hier später eine Pflicht hineinliest, liest falsch. **Zur Vorgeschichte:** Der Punkt lief seit dem 03.09.2026 als offener Posten „wartet auf Bestätigung", weil ein Zuteilungsschreiben erwartet wurde. Ein solches ergeht konstruktionsbedingt nicht: Wurde die USt-IdNr. vor Einführung der W-IdNr. vergeben, erfolgt die Zuteilung durch öffentliche Bekanntmachung des BMF, wonach die USt-IdNr. zugleich als W-IdNr. zu verwenden ist — ergänzt um ein fünfstelliges Unterscheidungsmerkmal. Die am 03.09.2026 in Susannes Referenzdatei als *Erwartung* geführte Ableitung hat sich damit bestätigt; sie war zu Recht nicht ins Impressum übernommen worden, solange sie unbelegt war. | A | § 139c AO; § 5 Abs. 1 Nr. 6 DDG; Darstellungen des Bundeszentralamts für Steuern und des Bayerischen Landesamts für Steuern, gelesen 06.09.2026; Wert vom Betreiber am 06.09.2026 bestätigt | `92c46bf` |
| 10.09.2026 | `/datenschutz` | Firmierung des Versanddienstleisters in Abschnitt 11 berichtigt: **Plus Five Five, Inc.** (2261 Market Street #5039, San Francisco, CA 94114, USA) statt der bisher genannten „Resend, Inc.". Zwei Fundstellen — die Nennung im Absatz zum Formularversand und der Drittland-Hinweis. Der **Dienstname „Resend" bleibt stehen**, damit wiedererkennbar bleibt, was der Nutzer im eigenen Postfach sieht; die Anschrift folgt der Form der Nachbarangaben (Gesellschaft, Anschrift in Klammern — wie Vercel Inc., Awin AG, Hostinger International Ltd.). Sichtbares Stand-Datum von „4. September 2026" auf „10. September 2026". Kein anderer Abschnitt, keine andere Rechtsseite, kein Programmcode berührt — Paketname, Importe und `RESEND_API_KEY` bleiben, der Dienst heißt tatsächlich so; falsch war allein die **Gesellschaft**. **Die Übermittlungsgrundlage ist bewusst unverändert geblieben:** weiterhin Standardvertragsklauseln nach Art. 46 Abs. 2 lit. c DSGVO. Ob vorrangig der Angemessenheitsbeschluss zum EU-US Data Privacy Framework greift, ist **offen** — der Teilnehmereintrag Nr. 8907 existiert, sein aktueller Status war am 09.09.2026 nicht lesbar, weil die DPF-Liste als JavaScript-Anwendung ausgeliefert wird. Solange das ungeklärt ist, wird an der Grundlage nichts geschrieben; bestätigt sich die Zertifizierung später, ist das für Vercel bereits vorhandene Muster zu übernehmen (Art. 45 als Grundlage, Standardvertragsklauseln zusätzlich als Rückfallweg). **Kein Eintrag unter `/aktualisierungen`:** Diese Seite führt ausschließlich Nutzer-Feedback zu Rechnern aus `lib/feedback-log.ts`, keine Rechtstextänderungen. **Nicht angefasst:** die Anschrift von Anthropic PBC — die Seite nennt 500 Howard Street, das Verarbeitungsverzeichnis 548 Market St, PMB 90375; welche zutrifft, ist ungeklärt und wird gesondert verfolgt. | A | Nutzungsbedingungen und Data Processing Addendum von Resend (dort zeichnet Plus Five Five, Inc. als Datenimporteurin) sowie Teilnehmereintrag Nr. 8907 der Data-Privacy-Framework-Liste, lautend auf PLUS FIVE FIVE — alle drei gelesen 09.09.2026; Art. 13 Abs. 1 lit. e DSGVO | `725737b` |
| 11.09.2026 | `/datenschutz` | Abschnitt 11: Resend-Hinweisbox auf **Art. 45 DSGVO über das EU-US Data Privacy Framework** umgestellt, Standardvertragsklauseln nach Art. 46 Abs. 2 lit. c zusätzlich als Rückfallweg — nach dem Vercel-Muster aus Abschnitt 5, gleicher Aufbau, gleicher Link auf dataprivacyframework.gov. **Damit ist die im Eintrag vom 10.09.2026 offen gelassene Frage beantwortet:** Der DPF-Status des Teilnehmereintrags Nr. 8907 war dort nicht lesbar und ist es am 11.09.2026 gewesen. Der Satz „Es gelten dieselben Einschränkungen wie im Abschnitt zu den KI-Funktionen beschrieben." ist **entfallen** — er verweist auf die Einschränkungen einer Übermittlung allein auf Standardvertragsklauseln und passt zu einer DPF-gestützten Übermittlung nicht; die Vercel-Box trägt ihn aus demselben Grund nicht. Abschnitt 8a: Standortangabe zu Upstash von „Frankfurt/Irland" auf **„Frankfurt am Main"** berichtigt, weil keine Lesekopie in Irland besteht. **Über die Vorlage hinaus ist dieselbe Berichtigung in Abschnitt 8** (Affiliate-Klickdaten) vorgenommen worden: [lib/redis.ts](../../lib/redis.ts) führt genau einen Redis-Client, beide Sätze beschreiben also dieselbe Datenbank — eine als falsch erkannte Aussage an der zweiten Stelle stehen zu lassen, wäre nicht vertretbar gewesen. Sichtbares Stand-Datum von „10. September 2026" auf „11. September 2026". **Ausdrücklich unberührt: Abschnitt 9 und die Anthropic-Anschrift.** Welche Gesellschaft dort Vertragspartnerin ist, ist offen — Commercial Terms und Quittungen nennen verschiedene; Anfrage an privacy@anthropic.com vom 11.09.2026, Wiedervorlage 25.09.2026 als `anthropic-vertragspartnerin` in [lib/termine.ts](../../lib/termine.ts). | A | DPF-Teilnehmereintrag Nr. 8907 (PLUS FIVE FIVE, 2261 Market Street #5039, San Francisco, CA 94114), gelesen 11.09.2026: EU-U.S. DPF „Active – Re-certification under Review", UK Extension ebenso, Erstzertifizierung 20.02.2025, nächste Fälligkeit 03.03.2027, abgedeckt Non-HR-Daten; Vercel-Konsole, Store `rechenfix-stats`, Upstash-ID `e5991d1a-e12a-49f7-bb13-4888b1d786c6`, Primary Region `fra1`, Read Regions leer, gelesen 11.09.2026; Art. 13 Abs. 1 lit. e und f DSGVO | `4c09844` |
| 11.09.2026 | `/datenschutz` | **Abschnitt 9: Empfänger und Übermittlungskette berichtigt.** Dienstleister ist die **Anthropic Ireland, Limited** (6th Floor, South Bank House, Barrow Street, Dublin 4, D04 TR29, Irland) statt der bisher genannten Anthropic PBC, 500 Howard Street — nach den Commercial Terms ist „Anthropic" für Kunden mit Sitz im EWR die irische Gesellschaft, und sie ist damit die Auftragsverarbeiterin. Die Hinweisbox behält die Überschrift „Datenübermittlung in die USA", beschreibt die Übermittlung aber nicht mehr als unmittelbare Übermittlung an die US-Gesellschaft, sondern als **Zugriff verbundener Unternehmen, darunter die Anthropic, PBC** — weiterhin auf Grundlage der Standardvertragsklauseln nach Art. 46 Abs. 2 lit. c DSGVO. **Der Hinweis auf das Restrisiko bleibt wörtlich:** Die Anthropic, PBC ist nicht im Data Privacy Framework zertifiziert, ein Behördenzugriff bleibt also nicht in jedem Fall auszuschließen. **Damit ist die im Eintrag vom 10.09.2026 offen gelassene Anschriftenfrage erledigt** — dort standen 500 Howard Street (Seite) gegen 548 Market St (Verarbeitungsverzeichnis). Beide betrafen die **falsche Gesellschaft**, weshalb keine von beiden zu übernehmen war. Der Einmaltermin `anthropic-vertragspartnerin` ist als erledigt aus [lib/termine.ts](../../lib/termine.ts) entfernt (19 → 18 Kennungen); erledigte Einmaltermine blieben sonst dauerhaft als überfällig stehen. Stand-Datum unverändert 11. September 2026, am selben Tag bereits gesetzt. **Ausdrücklich unberührt: [/ki-transparenz](../../app/ki-transparenz/page.tsx)** mit „Claude (Anthropic PBC, USA)" — die Seite benennt nach der KI-Verordnung das eingesetzte KI-System und dessen **Anbieter**, nicht den Empfänger personenbezogener Daten; Anbieter des Modells ist die Anthropic, PBC, die Angabe bleibt richtig. | B | Commercial Terms of Service, in Kraft seit 17.06.2025, Begriffsbestimmung „Anthropic"; Data Processing Addendum, in Kraft seit 24.02.2025, Schedule 1 Teil A.2 (Standardvertragsklauseln Modul 2 und Modul 3); schriftliche Antwort von Anthropic vom 11.09.2026, 01:09 Uhr MESZ, von support@mail.anthropic.com — nach Tempo (79 Sekunden nach Versand) und Quellenangabe eine **automatisierte Support-Antwort**, deshalb als Bestätigung geführt, nicht als alleinige Grundlage; unbeantwortet blieb dort, warum die Quittungen von der Anthropic, PBC kommen. **Die Unterauftragnehmer-Seite `anthropic.com/subprocessors` war am 11.09.2026 nicht auswertbar** (HTTP 200, 5.980 B, Titel „Anthropic Trust Center", 22 Zeichen sichtbarer Text — reine JavaScript-Anwendung; weder „Affiliate" noch „Anthropic, PBC" noch „Anthropic Ireland" im ausgelieferten Quelltext). Art. 13 Abs. 1 lit. e und f DSGVO | `7eb2855` |
| 18.09.2026 | `/datenschutz` | Abschnitt E-Mail-Kontakt: Hostingers Unterauftragnehmer für den E-Mail-Betrieb waren unvollständig genannt — der Text führte allein die Proofpoint, Inc. (USA). Auf Nachfrage des Betreibers hat Hostingers Compliance-Team am 18.09.2026 schriftlich **drei** benannt: Proofpoint, Inc. (USA, Spam- und Schadsoftwareschutz), **Cloudflare, Inc.** (USA, vorgelagerte Schicht zwischen Nutzern und Hostingers Servern) und **MailChannels Corporation** (Kanada, Zustellung ausgehender Nachrichten samt Spam-Prüfung). Die beiden letzten fehlten vollständig. Das ist eine Lücke nach Art. 13 Abs. 1 lit. e DSGVO, und sie bestand hier ebenso wie auf wuerdezeit.de — der Absatz ist zwischen beiden Seiten wörtlich gleich, weshalb derselbe Fehler an zwei Stellen stand und an zwei Stellen berichtigt wurde. Jetzt alle drei mit ihrer jeweiligen Rolle als Liste, mit dem Datum der Auskunft im sichtbaren Text — eine Nennung ohne Stand altert unbemerkt. Der Drittland-Absatz ist entsprechend aufgeteilt: EU-US Data Privacy Framework für die beiden US-Gesellschaften, eigener Angemessenheitsbeschluss für Kanada (Entscheidung 2002/2/EG, beschränkt auf privatwirtschaftliche Organisationen unter PIPEDA), Standardvertragsklauseln nur noch für das, was darüber hinausgeht. Bewusst NICHT behauptet wird, dass die einzelnen Gesellschaften auf der DPF-Liste stehen: Cloudflare erklärt seine Zertifizierung selbst (trust-hub/gdpr, gelesen 18.09.2026), bei Proofpoint war das auf der Vertrauensseite nicht auffindbar, und die DPF-Liste selbst ist eine JavaScript-Anwendung, die sich aus dieser Umgebung nicht abrufen lässt. Der Text nennt deshalb die Grundlage der Übermittlung, nicht den Zertifizierungsstatus einzelner Firmen. | A | Schriftliche Auskunft Hostinger Compliance Team vom 18.09.2026, vom Betreiber vorgelegt; cloudflare.com/trust-hub/gdpr (gelesen 18.09.2026); Art. 13 Abs. 1 lit. e, Art. 45, Art. 46 Abs. 2 lit. c DSGVO; Entscheidung 2002/2/EG | siehe Commit dieses Laufs |
| 22.09.2026 | `/datenschutz` | **Welle 142.** Abschnitt Affiliate-Links: Die Liste nach „Wir arbeiten derzeit mit folgenden Partnerprogrammen (über das Awin-Netzwerk)“ nennt jetzt **vierzehn** Programme statt sieben — ergänzt burda-vergleicht, CosmosDirekt, GymBeam, HanseMerkur, hotel.de, Nature's Way und smava; alphabetisch nach angezeigtem Namen. Jeder Eintrag trägt `data-programm` mit dem Schlüssel aus `AFFILIATE_PROGRAMS`. Sichtbares Stand-Datum von „18. September 2026“ auf „22. September 2026“. Kein anderer Satz des Abschnitts berührt, insbesondere nicht die Nennung der Awin AG als Vermittlerin. **Berichtigt wird eine unzutreffende Tatsachenangabe**, nicht eine fehlende Pflichtangabe — ob die Aufzählung Pflicht ist, wird hier nicht behauptet. **Warum sie so lange falsch stand:** Die Dienste-Wache führt Awin als einen Dienst; die Zahl der Programme dahinter ist für sie unsichtbar. Seit dieser Welle hält der Prebuild-Guard `scripts/check-affiliate-partnerliste.mjs` Liste und Code deckungsgleich — ein neues Programm bricht den Build, bis diese Liste nachgezogen ist. | A | Codestand `components/AffiliateBox.tsx` an `f3a27a2`, 14 Schlüssel in `AFFILIATE_PROGRAMS`, gemessen 22.09.2026; Guard-Lauf nach der Änderung Exit 0, Gegenprobe ohne GymBeam Exit 1 | `11f7faa` |
| 26.09.2026 | `/ki-transparenz` | **Welle 151.** Tabelle „Wo KI eingesetzt wird“: Funktion „Videos im Blog“ → „Videos im Blog und ihre Vorschaubilder“; System „Kling AI 3.0 (Kuaishou Technology, China)“ → „Kling AI 3.0 und Kling AI 3.0 Omni (Kuaishou Technology, China)“; Beschreibung um den Satz „Das Vorschaubild eines Videos ist dessen erstes Einzelbild.“ ergänzt. Sichtbares Stand-Datum von „19. August 2026“ auf „26. September 2026“. Keine andere Zeile und kein anderer Satz berührt. **Berichtigt wird eine unzutreffende Tatsachenangabe** — die Seite nannte einen der eingesetzten Generatoren nicht; eine Pflicht zur Nennung des Modells wird hier nicht behauptet. Die beiden Omni-Medien sind seit 22.09.2026 im Inventar und live (W140a, `05cfc16`), die Lücke bestand also vier Tage. **Eine Zeile, nicht zwei:** Von den 11 Vorschaubildern im Inventar sind 10 als Kling AI 3.0 geführt und eines als Omni; jedes ist das erste Einzelbild seines Videos und trägt dessen Generator. Eine eigene Zeile nur für Omni-Vorschaubilder wäre für zehn Bilder falsch gewesen. Seit dieser Welle hält der Prebuild-Guard `scripts/check-ki-generatoren.mjs` das Inventar gegen die Seite — ein neuer Generator bricht den Build, bis diese Tabelle ihn nennt. | A | `public/ki-medien/inventar.json`, `_stand` 23.09.2026: 2 Medien Kling AI 3.0 Omni (`/blog/bankjahr.mp4`, `/blog/bankjahr-video-standbild.jpg`), 11 Vorschaubilder (`*-video-standbild.jpg`), davon 10 Kling AI 3.0; Befund des Tageslaufs von Peter Ki und Susanne Recht vom 26.09.2026; Guard-Lauf gegen die Seite an HEAD Exit 1 („Kling AI 3.0 Omni“), nach der Änderung Exit 0 | `98c62bf` |
| 02.10.2026 | `/nutzungsbedingungen` | Haftungsausschluss eingeschränkt: Haftung für Vorsatz, grobe Fahrlässigkeit und für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit ausgenommen. Sichtbares Stand-Datum von „Juli 2026" auf „Oktober 2026". Nachtrag vom 02.11.2026; der Commit trägt kein `recht:`-Präfix und stand bis dahin nicht im Protokoll. | A | § 309 Nr. 7 BGB (rechtslage-de.md Abschnitt 6); Ausrolltag belegt am Produktions-Deployment vom 02.10.2026 12:45:44 UTC | `b0d0072` |
| 18.10.2026 | `/datenschutz` | **Welle 160.** Abschnitt Affiliate-Links und Werbung: **ROCKBROS** (Fahrräder, Radbekleidung und Fahrradzubehör) in die Partnerliste aufgenommen, mit `data-programm="rockbros"`; die Liste nennt jetzt **fünfzehn** Programme. Sichtbares Stand-Datum von „22. September 2026“ auf den Commit-Tag. Kein anderer Satz des Abschnitts berührt. | A | Codestand `components/AffiliateBox.tsx` an `3ebf617`, 15 Schlüssel in `AFFILIATE_PROGRAMS`; Guard Exit 0, Gegenprobe ohne ROCKBROS Exit 1 | `a58f3e0` |
| 31.10.2026 | `/nutzungsbedingungen` | Abschnitt 3 am Ende um einen eigenen Absatz ergänzt: „Die Haftung nach dem Produkthaftungsgesetz bleibt unberührt." Der bestehende Vorbehalt für Vorsatz, grobe Fahrlässigkeit und Personenschäden bleibt unverändert daneben. Sichtbares Stand-Datum unverändert „Oktober 2026" — richtig, weil der Ausrolltag der 31.10.2026 ist. Nachtrag vom 02.11.2026; der Commit trägt kein `recht:`-Präfix. | A | Gesetz über die Haftung für fehlerhafte Produkte, Art. 1 des Gesetzes vom 22.10.2026, BGBl. 2026 I Nr. 321, in Kraft am 09.12.2026; §§ 2 Abs. 1 Nr. 3 und 18 ProdHaftG, gemessen am 31.10.2026 am Regelungstext https://www.recht.bund.de/bgbl/1/2026/321/regelungstext.pdf?__blob=publicationFile&v=1 (HTTP 200, 330.568 B); Ausrolltag belegt am Produktions-Deployment vom 31.10.2026 21:39:33 UTC (READY 21:41 UTC). Die Stufe-B-Vorfrage, ob der Rechner ein Produkt im Sinne des § 2 Abs. 1 Nr. 3 ist, bleibt offen; der Satz entscheidet sie nicht. | `54f0b11` |
| 03.11.2026 | `/datenschutz` | **Welle 201, nur Darstellung und Bedienung.** Die vier Links im Fließtext (in Abschnitt 7a zweimal „Offline-Nutzung“ und einmal „Prozentrechner“, in Abschnitt 13 „Offline-Nutzung“) sind dauerhaft unterstrichen statt erst beim Überfahren (`underline underline-offset-2` statt `hover:underline`); vorher waren sie nur an der Farbe zu erkennen (WCAG 1.4.1). Die Tabelle in Abschnitt 7.1 ist per Tastatur erreichbar (`tabIndex={0}`, `role="region"`, `aria-label="7.1 Was im Einzelnen gespeichert wird"`); in der Handyansicht scrollt sie waagerecht. Wortlaut und sichtbares Stand-Datum „18. Oktober 2026“ unverändert. | A | axe-core 4.11.2 über alle 258 Seiten der Sitemap: `link-in-text-block` auf `/datenschutz` (live 02.11.2026), `scrollable-region-focusable` in der Handyansicht (lokal 03.11.2026); Bericht `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md` | dieser Commit |
| 03.11.2026 | `/ki-transparenz` | **Welle 201, nur Bedienung.** Die Tabelle „Wo KI eingesetzt wird“ ist per Tastatur erreichbar (`tabIndex={0}`, `role="region"`, `aria-label="Wo KI eingesetzt wird"`). Wortlaut und sichtbares Stand-Datum „26. September 2026“ unverändert. | A | wie oben, `scrollable-region-focusable` in der Handyansicht | dieser Commit |
| 04.11.2026 | `/barrierefreiheit` | **Welle 202.** Text neu auf Grundlage der Messung vom 04.11.2026: axe-core 4.11.2 über alle 258 Seiten der Sitemap, Desktop hell und dunkel und Handy (774 Messungen), kein Verstoß gegen die Regeln der WCAG 2.1 A und AA, kein Eingabefeld ohne verknüpfte Beschriftung. Sichtbares Stand-Datum von „Mai 2026“ auf „4. November 2026“ (Tag der Messung und der Überarbeitung). Entfernt: die Lighthouse-Werte und die Stichprobe vom April 2026 als aktueller Stand (sie stehen nur noch als Vorgeschichte im Abschnitt „Erstellung“) und die „manuelle Prüfung mit Screenreadern“, für die kein Beleg vorliegt; stattdessen der ausdrückliche Satz, dass für diese Fassung keine Screenreader-Prüfung stattfand. Maßnahmenliste: „sicherzustellen“ gestrichen (keine Zusage), Überschriften ohne übersprungene Ebenen (behoben in Welle 202), Felder, Schalter, Links, scrollbare Tabellen (Welle 201), Taschenrechner per Tastatur und automatischer Test bei jeder Änderung ergänzt. „Wissenschaftlicher Taschenrechner“ aus „Nicht barrierefreie Inhalte“ gestrichen: Welle 202 lässt Enter auf einer fokussierten Taste die Taste auslösen statt zu rechnen, benennt die Zeichen-Tasten und setzt das Ergebnis in einen aria-live-Bereich. Einleitung, Freiwilligkeit, Kleinstunternehmen und Feedback unverändert. | A | Messbericht `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md`, Messung 4 (live 04.11.2026) und Messung 5 (lokal, Stand der Welle 202, mit den Regeln für gute Praxis) | dieser Commit |
| 26.11.2026 | `/barrierefreiheit` | **Welle 216.** Text auf Grundlage der Messung vom 26.11.2026 (Messung 8, live auf `2139cb7`): axe-core 4.11.2 über alle 258 Seiten, Desktop hell und dunkel und Handy (774 Messungen), kein Verstoß gegen die Regeln der WCAG 2.1 A und AA, kein Eingabefeld ohne verknüpfte Beschriftung; dazu jede Seite bei 320, 360 und 375 Pixel Breite, keine breiter als der Bildschirm. Sichtbares Stand-Datum, „überarbeitet am“ und „Ergebnis der Messung vom“ von „4. November 2026“ auf „26. November 2026“ (Tag der Messung und der Überarbeitung). „Stand der Vereinbarkeit“: Satz zur Seitenbreite ergänzt. Maßnahmen: Auswahlknöpfe wie Schnellwahlen und Kacheln geben an, ob sie gewählt sind (Welle 213; vorher sagte der Text nur, Auswahlgruppen seien Radio-Buttons, für 105 Knöpfe traf das nicht zu); „Responsives Design für alle Bildschirmgrößen“ ersetzt durch die gemessene Aussage zu 320 Pixel (Welle 211); automatischer Test nennt auch Auswahlknöpfe (Prüfregel 9, Welle 213). „Erstellung“: Messverfahren der Seitenbreite und eine Ergebniszeile ergänzt; Vorgeschichte um die 25 Seiten bei 320 Pixel und die 105 Auswahlknöpfe bis zum 26.11.2026 ergänzt. Einleitung, Freiwilligkeit, Kleinstunternehmen, nicht barrierefreie Inhalte und Feedback unverändert. | A | Messbericht `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md`, Messung 8 (live 26.11.2026, axe und Seitenbreite); Welle-Historie 211 bis 213 | dieser Commit |
| 30.11.2026 | `/ki-transparenz` | **Welle 220, nachgetragen am 30.11.2026.** Tabelle „Wo KI eingesetzt wird“, Zeile „Videos im Blog und ihre Vorschaubilder“: System „Kling AI 3.0 und Kling AI 3.0 Omni (Kuaishou Technology, China)“ → „Kling AI 3.0, Kling AI 3.0 Omni und Kling AI 4.0 (Kuaishou Technology, China)“. Sichtbares Stand-Datum von „26. September 2026“ auf „30. November 2026“. Keine andere Zeile und kein anderer Satz berührt. Anlass: zwei Medien mit Kling AI 4.0 im Inventar (`/blog/brueckentage.mp4`, `/blog/brueckentage-video-standbild.jpg`, Blogartikel 22 „Warum Brückentage keinen einzigen Urlaubstag sparen“); `check-ki-generatoren.mjs` erzwingt die Nennung jedes Generators. **Am Verfahren vorbei:** Die Seite wurde im Inhalts-Commit `6df6411` geändert, ohne `recht:`-Präfix und ohne Zeile hier; gefunden von Susanne Recht im Tageslauf vom 30.11.2026 (Fund 2). Der Commit wird nicht umgeschrieben; diese Zeile kommt mit einem eigenen `recht:`-Commit. Mit dem Nachtrag kommt `scripts/check-rechtstexte-stand.mjs` in den prebuild: Er bricht den Build ab, wenn das sichtbare Stand-Datum einer Rechtsseite keine Zeile in dieser Tabelle hat. | A | Susanne Recht, Tageslauf rechenfix.de 30.11.2026 (Fund 1 und 2); Inventar `public/ki-medien/inventar.json` (Stand 30.11.2026, 57 Medien) | `6df6411` (Änderung); Nachtrag: dieser Commit |
| 30.11.2026 | `/datenschutz` | Ratenbegrenzung in Redis und Schutz des Verwaltungsbereichs, sechs Stellen: Übersicht (Abschnitt 2) um Feedback-Feld und Anmeldung zum Verwaltungsbereich ergänzt; Abschnitt 5 neuer Absatz „Schutz des Verwaltungsbereichs“ (Fehlversuche je Internetanschluss als Prüfwert, höchstens 15 Minuten); Abschnitt 8a Verweis auf die Abschnitte 9, 11 und 5; Abschnitt 9: Zählerstand der KI-Erklärungen jetzt wie beim KI-Rechner höchstens eine Stunde in Upstash statt eine Minute im Arbeitsspeicher; Abschnitt 11 neuer Absatz zur Begrenzung des Feedback-Felds; Stand-Datum auf 30. November 2026. Anlass: Sicherheits-Commit unmittelbar davor (Paul Z10, M6). Bis dahin speicherte die Admin-Anmeldung Fehlversuche seit dem 16.08.2026 (d978a62) mit der IP-Adresse im Klartext, 15 Minuten; die Erklärung nannte das nicht. | B | Build-Prompt 28.11.2026; Gegenprobe Code-Claude 28.11.2026; Entwurf Susanne 27.11.2026; Betreiberentscheidungen 27. und 28.11.2026; Art. 6 Abs. 1 lit. f, Art. 13 Abs. 1 lit. c DSGVO | dieser Commit |
| 21.12.2026 | `/ki-transparenz` | Tabelle „Wo KI eingesetzt wird“, Zeile „Videos im Blog und ihre Vorschaubilder“, Spalte „Was dabei passiert“: Der Satz „Das Vorschaubild eines Videos ist dessen erstes Einzelbild.“ ist ersetzt durch „Einige Videos hat Kling AI aus einem Bild von Gemini 3 Pro Image als Startbild erzeugt; das steht am jeweiligen Video. Das Vorschaubild eines Videos ist dessen erstes Einzelbild, bei einigen älteren Videos das Titelbild, aus dem es entstanden ist.“ Sichtbares Stand-Datum von „30. November 2026“ auf „21. Dezember 2026“. Keine andere Zeile und kein anderer Satz berührt. **Berichtigt wird eine unvollständige Herkunftsangabe:** Zwölf Videos sind aus einem Bild von Gemini 3 Pro Image erzeugt. Mit Kling AI 3.0 sieben aus dem Titelbild ihres Artikels (`cups`, `bmi`, `kalorien`, `schuhgroessen`, `datenmengen`, `euro-dmark`, `pferdestaerke-muehlenpferd`; dort ist das Titelbild auch das Vorschaubild), drei aus einem früheren Gemini-Standbild (`meter`, `bildschirm`, `blutdruck`) und `monatsstunden`; mit Kling AI 4.0 `brueckentage`. Seite, Badge, JSON-LD und XMP nannten dafür nur Kling. Badge, JSON-LD und XMP der zwölf Videos und ihrer fünf Standbilder sind im Commit davor nachgezogen. **Anlass:** Neufassung der Generative AI Prohibited Use Policy von Google, gültig ab 05.01.2027; Ziff. 4.5 lautet dann nur noch „Misrepresenting the provenance of generated content.“, ohne Täuschungsabsicht; Gemini 3 Pro Image wird über Kling bezogen (Kling ToS Ziff. 10.2). Entscheidung Karsten vom 21.12.2026 (Peter, Stufe B). | A | Messung in der Chat-Sitzung vom 21.12.2026 an den ausgelieferten Dateien: SSIM des ersten Einzelbilds gegen das Titelbild 0,88 bis 0,95 bei den sieben (Gegenprobe `meter` 0,36, `bremsweg` 0,09), gegen das frühere Gemini-Standbild (2752 × 1536, GENERATOREN-Stand `412aa86`, `97820c1`, `70140b9`) 0,85 bis 0,96 bei `meter`, `bildschirm`, `blutdruck`; die Startbilder von `monatsstunden` und `brueckentage` in Klings Verlauf als Nano Banana Pro (Gemini 3 Pro Image), Bildschirmfotos von Karsten vom 21.12.2026, SSIM gegen das erste Einzelbild je 0,97; `https://policies.google.com/terms/generative-ai/use-policy/update` | dieser Commit |
| 22.12.2026 | `/datenschutz` | **Welle 225.** Zählung der Seitenaufrufe neu beschrieben, sechs Stellen: Übersicht (Abschnitt 2) und Rechtsgrundlagen (Abschnitt 3) „Zählung der Seitenaufrufe“ statt „anonyme Reichweitenmessung“; Abschnitt 6 mit neuem Titel und neuem Text; Abschnitt 7 „die auf Ihrem Endgerät etwas speichern oder dort Gespeichertes auslesen“ statt „die auf Ihr Endgerät zugreifen“; Fußnote der Tabelle 7.1 ohne „cookielos“; Stand-Datum von „30. November 2026“ auf „22. Dezember 2026“. **Berichtigt wird eine falsche Begründung** (seit `09c0cd2` vom 19.05.2026): „Da keine personenbezogenen Daten verarbeitet werden, ist eine Einwilligung nach § 25 TDDDG nicht erforderlich.“ § 25 TDDDG gilt unabhängig vom Personenbezug; die Abschnitte 3 und 7a derselben Seite sagten das schon. **Dazu ist die Technik geändert** (Commit davor): Das Skript von Vercel las bei jedem Aufruf den Eintrag `__va_attribution` im lokalen Speicher, die Seite davor und Browserdaten; „cookielos (belegt)“ in Zeile R2.2 traf Cookies, nicht den Speicher. Seit Welle 225 meldet ein eigenes Skript allein die Adresse der Seite. Gestrichen sind „Verweildauer“ und „Referrer“ (wird nicht mehr oder wurde nie erfasst), „Standort (Land)“ heißt nach der Doku von Vercel „Land, Region, Stadt“. „Nach unserer Auffassung“ steht bewusst da: Der BGH lässt offen, ob Reichweitenmessung unter § 25 Abs. 2 Nr. 2 TDDDG fällt (Rn. 100), und die EDSA-Leitlinien 2/2023 fassen in Rn. 33 auch Skripte weit, die den Browser Informationen senden lassen. Umstellung und Berichtigung der Abschnitte 6 und 7 von Karsten am 22.12.2026 beauftragt („Ja, umstellen“). | B | BGH, Urteil vom 17.12.2026, I ZR 5/26, Rn. 79 f., 95, 100, 101 (Volltext gelesen am 22.12.2026); DSK, OH Digitale Dienste 1.2, Rn. 24, 26, 88, 90; EDSA-Leitlinien 2/2023, Fassung 2.0, Rn. 33, 39, 56; `https://vercel.com/docs/analytics` und `/docs/analytics/privacy-policy` (abgerufen 22.12.2026); Messung am ausgelieferten Skript 0.1.3 (4.518 B) am 22.12.2026; `scripts/verify-reichweitenmessung.ts` | dieser Commit |
| 22.12.2026 | `/datenschutz` | **Welle 226.** Abschnitt 8a, drei Stellen. (1) Rechner-Feedback vollständig: Ergänzt sind die Zahl der Eingaben vor dem Klick, die Sekunden seit dem Aufruf der Seite und nach „Daumen runter“ der gewählte Grund. **Berichtigt wird eine unvollständige Angabe:** Diese Werte speichert `/api/track` seit dem 02.09.2026 (Welle 129, `95fef3e`), der Text nannte sie bis heute nicht. (2) „Wir speichern dabei keine IP-Adressen …“ statt „Wir erfassen dabei“: Beim Abruf erhält der Server beides, in die Statistik kommt nichts davon. (3) Letzter Satz: „Da keine personenbezogenen Daten verarbeitet werden, ist eine Einwilligung nicht erforderlich.“ ist ersetzt; § 25 TDDDG gilt unabhängig vom Personenbezug, der Text stützt sich jetzt darauf, dass nichts gespeichert und nichts ausgelesen wird, „nach unserer Auffassung“ wie in Abschnitt 6. **Dazu ist die Technik geändert** (Commit davor): Der Feedback-Knopf las für die Geräteklasse die Fensterbreite aus; das entfällt auf Entscheidung von Karsten vom 22.12.2026 („Weglassen“). Ältere Einträge enthalten die Geräteklasse noch, bis sie überschrieben werden. Stand-Datum unverändert „22. Dezember 2026“, zweite Änderung desselben Tages. Berichtigung von Karsten am 22.12.2026 beauftragt („Ja, berichtigen“). | B | BGH, Urteil vom 17.12.2026, I ZR 5/26, Rn. 80 und 101; DSK, OH Digitale Dienste 1.2, Rn. 24 und 26; `app/api/track/route.ts`, `components/ui/FeedbackButtons.tsx`; `scripts/verify-nutzungsstatistik.ts` | dieser Commit |

## Welle R2 — geplant, Freigabe erteilt 16.08.2026

Entscheidung des Betreibers: AdSense ruht bis ca. 01/2027, alles nicht Benötigte kommt raus. Absicherung gegen das Vergessen ist **nicht** eine Wiedervorlage, sondern die tägliche Dienste-Wache — sie schlägt Alarm, sobald AdSense-Ladecode wieder auf der Seite liegt, an welchem Tag auch immer.

| Nr. | Gegenstand | Stufe |
|---|---|---|
| R2.1 | AdSense-Ladecode entfernen (Meta-Tag `google-adsense-account`, `adsbygoogle` in zwei Bündeln, Publisher-ID). Komponente und ID vorher nach `docs/rechtstexte/adsense-rueckbau-2026-08.md` sichern. | A |
| R2.2 | Consent-Banner entfernt — ohne AdSense bleibt keine einwilligungspflichtige Verarbeitung. Vercel Analytics cookielos (belegt), Dark-Mode-Einstellung nach § 25 Abs. 2 Nr. 2 TDDDG ausgenommen. | A |
| R2.3 | Datenschutzerklärung: Abschnitt 8 und AdSense-Eintrag in Abschnitt 2 entfernen, Abschnitt 7 durch zutreffende Cookie-Aussage ersetzen, Stand-Datum setzen. | A |
| R2.4 | Diese Änderungshistorie unter `docs/rechtstexte/` ins Repo. | A |

**Abnahme:** `python3 scripts/dienste-wache.py` meldet für `google_adsense` nichts mehr, Rückgabewert `0`.

**Rückkehr im Januar:** Erst Registry auf `aktiv` und Texte zurück, dann deployen. Umgekehrte Reihenfolge erzeugt am Folgetag einen berechtigten Alarm.

## Offene Punkte

| Aufgenommen | Seite | Punkt | Stufe |
|---|---|---|---|
| 16.08.2026 | `/nutzungsbedingungen` | Stand-Datum ohne Tagesangabe („Juli 2026"). Kein Mangel, sondern Formatentscheidung — nur zu ändern, wenn projektweit auf Tagesgenauigkeit vereinheitlicht wird. | B |
| 16.08.2026 | `/datenschutz` | ~~Scan findet keine externen Einbindungen~~ — **zurückgezogen am 16.08.2026.** Der Scan sieht nur `src`-Attribute im ausgelieferten HTML. Vercel Analytics, Google AdSense, Upstash Redis und Affiliate-Links werden clientseitig nachgeladen und sind statisch unsichtbar. Ein Satz „lädt nichts von Dritten" wäre falsch gewesen. Kein Handlungsbedarf am Text. | — |
| 16.08.2026 | alle | ~~Browserprüfung § 25 TDDDG~~ — **erledigt am 16.08.2026.** Ergebnis unten unter „Browserprüfung". | — |
| 16.08.2026 | ~~`/datenschutz` Abschnitt 8~~ | **überholt durch Welle R2** — statt Ruhend-Kennzeichnung wird entfernt. Ursprünglich: Google AdSense ruht (Wiederaufnahme geplant ~01/2027, nach Reichweitenaufbau). Der Abschnitt beschreibt damit eine Verarbeitung, die derzeit nicht stattfindet. Empfehlung: Abschnitt **behalten** und als ruhend kennzeichnen, statt ihn zu streichen — das Risiko ist asymmetrisch. Ein vorhandener Abschnitt für eine ruhende Verarbeitung ist ein Transparenzmangel; ein fehlender Abschnitt bei laufender Verarbeitung ist ein Verstoß gegen Art. 13 DSGVO. Einleitungssatz entworfen, Freigabe offen. | B |
| 16.08.2026 | ~~Consent-Banner~~ | **erledigt/überholt.** Prüfung ergab: Kategorie „Werbung (Google AdSense)" vorhanden, Ablehnung gleichrangig auf erster Ebene, Werbeschalter standardmäßig aus. Rückbau in R2.2. Offen als reine Gestaltungsfrage: „Alle akzeptieren" blau vs. „Nur notwendige" grau — entfällt mit dem Banner. | — |
| 16.08.2026 | ~~`/datenschutz` Abschnitt 2~~ | **überholt durch R2.3** — AdSense-Eintrag wird entfernt statt gekennzeichnet. | — |
| 16.08.2026 | `/datenschutz` | **Vorbereitend:** Sobald YouTube-Videos auf der Seite **eingebettet** werden (nicht nur verlinkt), entsteht eine echte Drittanbieter-Einbindung mit Einwilligungspflicht nach § 25 TDDDG. Abschnitt 11 deckt heute nur die Kanal-Verlinkung ab. Vor dem ersten Embed vorbereiten, nicht nachschieben. | B |
| 16.08.2026 | alle | ~~Browserprüfung auf JavaScript-gesetzte Cookies und Verbindungen nach Interaktion steht aus. Statische Analyse sieht das nicht.~~ — **erledigt am 21.08.2026.** Ohne Interaktion bleiben Cookies, Local und Session Storage leer; erst die Nutzerhandlung legt die Darstellungseinstellung im Local Storage ab. Deckt sich mit Abschnitt 7.1 der Datenschutzerklärung, keine Textfolge. Ergebnis im Wortlaut in Susannes Registry unter `browserpruefung`. | — |
| 16.08.2026 | `/barrierefreiheit` | BFSG-Kleinstunternehmenausnahme (§ 3 Abs. 3 BFSG: unter 10 Beschäftigte **und** höchstens 2 Mio. € Umsatz) greift voraussichtlich. Dann besteht keine Pflicht zur Barrierefreiheit und keine zur Erklärung. Die vorhandene Erklärung liest sich derzeit wie eine Pflichterklärung; ein Zusatz „geben wir freiwillig ab" nimmt Angriffsfläche, ohne etwas zu kosten. | B |

## Sichtprüfung

| Datum | Seite | Geprüft durch | Ergebnis |
|---|---|---|---|
| 16.08.2026 | `/impressum`, `/barrierefreiheit` | Karsten, Inkognito-Browser | **erledigt — geprüft am 17.08.2026** — Datum sichtbar? Dark Mode lesbar? Position wie `/datenschutz`? |
| 17.08.2026 | Stand-Daten nach R1 | Karsten | **bestanden** — Stand-Datum auf `/impressum` sichtbar, im Dark Mode lesbar, Position wie auf `/datenschutz`. |
| 16.08.2026 | Opt-in-Speicherung nach R3 | Karsten, Inkognito + Application-Tab | **bestanden.** Startseite ohne Banner und ohne Dialog. Prozentrechner ohne Schalter benutzt → kein `rechenfix_prozent_history`, Verlauf nur im Arbeitsspeicher. Schalter an → Verlauf und Einwilligungskennzeichen vorhanden. Schalter aus → **beide** entfernt, kehren nach Neuladen nicht zurück. Einzige Abweichung: `rechenfix-theme` wird bereits beim Seitenaufruf ohne Nutzerwahl geschrieben — behoben mit R4. |
| 16.08.2026 | Theme-Speicherung nach R4 | Karsten, Inkognito + Application-Tab | **erledigt — siehe Eintrag vom 17.08.2026** — (1) Startseite laden, nichts anklicken → Local Storage leer? (2) System auf dunkel, laden → dunkle Darstellung, weiterhin kein Eintrag? (3) Umschalter betätigen → Eintrag erscheint? (4) Neu laden → gewählte Darstellung bleibt, kein Umspringen? |
| 16.08.2026 | Admin-Anmeldung nach S1 | Karsten, Application-Tab | **erledigt — siehe Eintrag vom 17.08.2026** — Session storage leer, unter Cookies ein `rf_admin_session` mit gesetztem `HttpOnly`-Häkchen? |
| 17.08.2026 | Freiwilligkeit und § 25 nach R5 | Karsten, Browser | **erledigt — siehe Einträge vom 17.08.2026** — Barrierefreiheitsseite: Einleitung sichtbar, Stand weiterhin Mai 2026? Datenschutzerklärung: 7a und 7b mit derselben Rechtsgrundlage und demselben Aufbau? |
| 17.08.2026 | Bestandstext nach R5.4 | Karsten, Browser | **erledigt — siehe Eintrag vom 17.08.2026** — Barrierefreiheitsseite: Geltungsklausel ohne Rechtsverweis, Abschnitt „Stand der Vereinbarkeit" mit Messdatum und Reichweiten-Hinweis, kein „weitgehend" mehr, Stand weiterhin Mai 2026? |
| 17.08.2026 | `/barrierefreiheit` nach R5.4 und R6 | Karsten | **bestanden** — Text liest sich nach dem Ersatz der drei Stellen schlüssig. |
| 17.08.2026 | S1, Admin-Anmeldung | Karsten, Application- und Console-Tab | **bestanden** — `rf_admin_session` mit `HttpOnly`, `Secure` und `SameSite=Strict`; Wert ist ein signiertes Zufallskennzeichen, kein Kennwort. Session storage leer, `rf_admin_stats_token` nicht mehr vorhanden. Gegenprobe: `document.cookie` liefert einen leeren String. Zusätzlich belegt: `/api/stats` antwortet ohne Sitzung mit 401. |
| 17.08.2026 | Theme-Speicherung nach R4 | Karsten, Inkognito + Application-Tab | **bestanden** — nach dem ersten Aufruf ohne Nutzeraktion bleibt der Local storage leer; `rechenfix-theme` entsteht erst durch Betätigen des Umschalters. |
| 17.08.2026 | `/datenschutz` 7a und 7b nach R5 | Karsten | **bestanden** — beide Abschnitte tragen dieselbe Rechtsgrundlage und denselben Aufbau. |
| 17.08.2026 | Ereigniserfassung nach R7 | Karsten, Browser | **erledigt — geprüft am 17.08.2026** — Datenschutzerklärung Abschnitt 8a: vier Ereignisarten aufgeführt (Zähler, Klicks, Feedback, PDF), Freitext-Satz verweist auf Abschnitt 11, Zusage beginnt mit „Für diese Nutzungsstatistik gilt"? Abschnitt 11 nennt den User-Agent? |
| 17.08.2026 | `/datenschutz` 8, 8a und 11 nach R7 | Karsten | **bestanden** — die drei Abschnitte sind untereinander stimmig, die Verweise stimmen, kein Vorgang wird doppelt mit abweichenden Angaben beschrieben. |
| 16.08.2026 | Startseite, vor Einwilligung | Karsten, Netzwerk-Tab + Application-Tab | **bestanden.** 66 Requests, ausschließlich gegen `www.rechenfix.de`. Keine Verbindung zu Google, doubleclick, googlesyndication oder awin. Schriftart lokal ausgeliefert, keine Google Fonts. Local Storage enthält allein `rechenfix-theme` (Dark-Mode-Schalter). Vercel Analytics läuft first-party über `script.js` + `view`; im Code ist das Cookie an `enableCookie` gebunden und nicht gesetzt. Damit kein Speichern/Auslesen im Endgerät → § 25 Abs. 1 TDDDG nicht eröffnet; serverseitige Verarbeitung über Art. 6 Abs. 1 lit. f DSGVO, wie in Abschnitt 6 beschrieben. **Offene Rechtsfrage, bewusst nicht entschieden:** Ob das Auslesen von Browsereigenschaften (`userAgent`, `navigator.webdriver`) bereits Gerätezugriff darstellt, wird uneinheitlich beurteilt. Ein Fingerprint entsteht hier nicht. |

## Welle R2 — ausgerollt 16.08.2026

Die Planungstabelle oben ist der Stand **vor** der Umsetzung und wurde bewusst nicht nachträglich
geändert. Was tatsächlich ausgerollt wurde, steht hier.

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 16.08.2026 | seitenweit | AdSense-Ladecode vollständig entfernt: Meta-Tag `google-adsense-account`, die Komponenten `AdSlot` und `ConsentScripts`, die Konfiguration `lib/adsense-config.ts`, 13 Anzeigenplätze in 5 Dateien und zwei tote Print-Selektoren. Publisher-ID kam in keiner Umgebungsvariablen und keiner Konfigurationsdatei vor; die Sicherheitsrichtlinie enthält nur `frame-ancestors` und blieb unberührt. Sicherung in `adsense-rueckbau-2026-08.md`. | A | Entscheidung des Betreibers, AdSense ruht bis ca. 01/2027 | `2cbc174` |
| 16.08.2026 | Consent-Banner | **Nur** die Werbe-Kategorie entfernt, Banner zunächst behalten. Grund: die STOP-Bedingung von R2.2 hat gegriffen — siehe Abweichung unten. | A | Susanne Recht R2, STOP-Bedingung Korrektur 2 | `234ee40` |
| 16.08.2026 | `/datenschutz` | Abschnitt 8 (Google AdSense) gestrichen, Nummerierung nachgezogen (kein Anker und keine `id` verwies auf die Nummern), interner Verweis auf den Affiliate-Abschnitt angepasst. AdSense-Eintrag in Abschnitt 2, Nennung in den Rechtsgrundlagen und Werbe-Zeile der Cookie-Tabelle entfernt. Stand-Datum gesetzt. | A | Wegfall der beschriebenen Verarbeitung | `0f6fff1` |
| 16.08.2026 | `docs/rechtstexte/` | Verzeichnis angelegt, Rückbauvorlage `adsense-rueckbau-2026-08.md` mit Publisher-ID, Komponentencode und allen Einbindungsorten. | A | Susanne Recht R2, Korrektur 4 | `a88ca52` |
| 16.08.2026 | `/impressum`, `/nutzungsbedingungen`, `/qualitaet`, Startseite | **Über den Wellen-Auftrag hinaus.** Vier Seiten behaupteten weiterhin Werbeausspielung über Google AdSense bzw. im Banner einzeln steuerbare Marketing-Cookies. Beides traf nach dem Rückbau nicht mehr zu. Nur die betroffenen Sätze geändert. | A | Folge des Rückbaus, Befund beim Ausrollen | `c34f0a9` |

**Abweichung von der Planung — STOP-Bedingung R2.2 hat gegriffen.** Der vollständige Bannerrückbau
wurde nicht ausgeführt. `components/rechner/Prozentrechner.tsx` legte einen Rechenverlauf
automatisch bei jeder Berechnung dauerhaft im Browser ab, ohne Zutun des Nutzers und ohne
Erwähnung in der Datenschutzerklärung. Damit war die Prämisse „ohne AdSense bleibt keine
einwilligungspflichtige Verarbeitung" nicht mehr tragfähig. Der vorgesehene Ersatztext für
Abschnitt 7 wurde deshalb ebenfalls nicht eingesetzt — er hätte behauptet, es werde allein die
Darstellungseinstellung gespeichert. Auflösung in Welle R3.

**Abnahme R2 eingeschränkt.** `scripts/dienste-wache.py` und `assets/websites.json` liegen nicht im
Repo; die Registry-Umstellung und der Wächterlauf konnten nicht vom Repo aus erfolgen. Ersatzweise
lief `scripts/check-drittanbieter.mjs` (Rückgabewert `0`, 390 Dateien, keine ungegateten
Fremdskripte). Die Prüfzeile `grep -rc "adsbygoogle\|ca-pub-" .next/` liefert nicht `0`, sondern
Treffer im Webpack-Zwischenspeicher, der nicht ausgeliefert wird; im ausgelieferten Build
(`.next/server`, `.next/static`) sind es `0`.

## Welle R3 — ausgerollt 16.08.2026

Entscheidung des Betreibers: Der Rechenverlauf wird auf Opt-in umgestellt, damit die Speicherung
nach § 25 Abs. 2 Nr. 2 TDDDG ausgenommen ist. Erst dann entfällt der Banner.

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 16.08.2026 | `docs/rechtstexte/` | Vollständiges Speicherinventar aller Endgerät-Speicherungen erhoben (`speicherinventar-2026-08.md`). Sechs Fundstellen, davon genau ein automatischer Schreiber. Keine Middleware, keine serverseitigen Cookies, kein IndexedDB. | A | Volltextsuche über `app/`, `components/`, `lib/`, `hooks/` | `c6068da` |
| 16.08.2026 | Prozentrechner | Rechenverlauf auf Opt-in umgestellt. Neuer gemeinsamer Hook `hooks/useOptInStorage.ts` statt Einzellösung, damit der nächste Rechner nicht wieder direkt auf den Speicher schreibt. Standard aus; Abschalten löscht Kennzeichen, Daten und Anzeige; Altbestände ohne Einwilligungskennzeichen werden beim ersten Laden gelöscht. Ohne Schalter besteht der Verlauf nur im Arbeitsspeicher der Sitzung. | A | § 25 Abs. 2 Nr. 2 TDDDG | `220378c` |
| 16.08.2026 | `/datenschutz` | Abschnitt 7 ersetzt: Tabelle jetzt nach Auslösung statt nach Cookie-Kategorie, jede Zeile durch das Speicherinventar gedeckt. Neuer Abschnitt 7b zum Rechenverlauf im Aufbau von 7a. Abschnitt 13 nennt statt des Banners die einzelnen Schalter. Banner-Erwähnungen in Abschnitt 2 und 3 entfernt. | A | Speicherinventar `speicherinventar-2026-08.md` | `570e7f8` |
| 16.08.2026 | seitenweit | Consent-Banner entfernt: Banner, Einstellungsdialog, Provider und Footer-Link. Einziger externer Konsument war der Footer-Link; nichts hat den Einwilligungszustand ausgelesen, um eine Funktion zu schalten. Neue Komponente `EinwilligungsspeicherAufraeumen` löscht den gegenstandslosen Schlüssel `cookie-consent` beim ersten Laden aus dem Browser der Besucher. | A | Wegfall jeder einwilligungspflichtigen Verarbeitung | `85eacbf` |

**Abweichung — Abschnitt 7, Wortlaut.** Der vorgesehene Halbsatz „Diese Website setzt keine
einwilligungspflichtigen Cookies ein" wurde **nicht** übernommen. Abschnitt 7a führt den
Offline-Schalter seit Welle 69 als Einwilligung nach **§ 25 Abs. 1** TDDDG, nicht als Ausnahme nach
Absatz 2. Der Satz wäre also durch keine Zeile der Tabelle gedeckt gewesen. Nach der Vorrangregel
der Welle („Deckt er sie nicht, wird der Satz geändert, nicht die Tabelle") wurde der Satz
geändert und 7a unangetastet gelassen. Der Bannerrückbau bleibt davon unberührt: Die Einwilligung
für die Offline-Nutzung wird im Feature selbst eingeholt, nicht über einen Banner.

**Offene Rechtsfrage daraus:** Offline-Schalter und Verlaufsschalter sind bauartgleich, werden aber
unterschiedlich begründet (§ 25 Abs. 1 gegen § 25 Abs. 2 Nr. 2). Eine der beiden Einordnungen
sollte angeglichen werden — das ist eine Bewertung, keine Umsetzungsfrage.

## Welle R4 — ausgerollt 16.08.2026

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 16.08.2026 | Theme-Provider | `rechenfix-theme` wurde beim Seitenaufruf automatisch geschrieben, auch ohne Nutzerwahl. Umgestellt auf Speichern erst bei aktiver Betätigung des Umschalters; ohne Wahl gilt `prefers-color-scheme`. Vorhandene Einträge bleiben bewusst stehen — dort ist keine unrechtmäßige Speicherung zu bereinigen, und Löschen würde die Einstellung der Nutzer zurücksetzen. Damit trifft die Aussage in Abschnitt 7 („ausschließlich, was Sie selbst einschalten") wieder zu. | A | Browserprüfung Karsten, 16.08.2026 | `04be477` |
| 16.08.2026 | `docs/rechtstexte/` | Speicherinventar korrigiert und fortgeschrieben: Zeile 1 war in der Erst-Erhebung fälschlich als „vom Nutzer ausgelöst" eingestuft; tatsächlich waren es zwei automatische Schreiber, nicht einer. Zusätzlich der durch Welle S1 abgelöste Schlüssel `rf_admin_stats_token` nachgezogen. | A | eigene Nachprüfung nach dem R4-Befund | `<dieser Commit>` |

**Fehler in der eigenen Erhebung, offen protokolliert.** Die R3.0-Erhebung hat `rechenfix-theme`
als vom Nutzer ausgelöst eingestuft. Das war falsch: Das `setItem` stand in einem Effekt ohne
Bedingung und lief damit bei jedem Einhängen der Komponente. Die statische Suche nach `setItem`
findet die Zeile, beantwortet aber nicht, **wodurch** sie ausgelöst wird — und genau das ist für
§ 25 TDDDG die entscheidende Frage. Aufgefallen ist es erst in der Browserprüfung.

Auf den Ablauf von R3 wirkt sich der Fehler nicht aus: `rechenfix-theme` war in der
STOP-Bedingung namentlich ausgenommen, sie hätte also auch bei richtiger Einstufung nicht
ausgelöst. Die Aussage „genau ein automatischer Schreiber" war trotzdem unrichtig und ist im
Speicherinventar als Korrektur mit Datum vermerkt.

**Zur Erwartung im R4-Auftrag, die sich nicht bestätigt hat:** Der Prompt nahm an, es werde „beim
Laden immer `light` geschrieben", weshalb Besucher mit dunkel eingestelltem Betriebssystem die
helle Darstellung erhielten. Das trifft so nicht zu — der Provider las `prefers-color-scheme`
bereits und schrieb den passenden Wert. Der tatsächliche Schaden war ein anderer: Der ungefragt
geschriebene Wert **friert die Einstellung ein**. Wer die Seite einmal mit hellem System besucht
und danach das System auf dunkel stellt, bekam weiterhin hell, weil der gespeicherte Wert die
Systemeinstellung überstimmt. Genau das ist mit R4.1 behoben.

## Welle R5 — ausgerollt 17.08.2026

Beide Korrekturen sind **Stufe B**: Sie beruhen auf Bewertung, nicht auf Gesetzeswortlaut.
Freigabe durch Karsten am 17.08.2026; die Formulierungen waren abgestimmt und wurden übernommen.

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 17.08.2026 | `/barrierefreiheit` | Einleitung ergänzt: Erklärung wird freiwillig abgegeben. Kein Vertragsschluss über Waren oder Dienstleistungen auf der Seite; zusätzlich Kleinstunternehmen nach § 3 Abs. 3 BFSG. Konformität wird ausdrücklich nicht behauptet, sondern Orientierung an EN 301 549 / WCAG 2.1 AA. Stand-Datum unverändert Mai 2026, da keine neue Prüfung stattfand. | B | § 3 Abs. 3 BFSG; Anwendungsbereich BFSG (Dienstleistungen im elektronischen Geschäftsverkehr) | `2e02dc6` |
| 17.08.2026 | `/datenschutz` 7b | Rechenverlauf von § 25 Abs. 2 Nr. 2 auf § 25 Abs. 1 TDDDG umgestellt, Angleichung an 7a. Beide Funktionen sind baugleich (nutzergesetzter Schalter, Löschung bei Widerruf); die Einwilligungslösung ist die risikoärmere von zwei vertretbaren Einordnungen. Dark-Mode bleibt bei Abs. 2 Nr. 2. Mitgezogen: Tabelle in Abschnitt 7, Rechtsgrundlagen-Hinweis in Abschnitt 3, Kopfkommentare in `useOptInStorage`, `Prozentrechner` und `ThemeProvider`. Stand-Datum 17. August 2026. | B | Bewertung, freigegeben durch Karsten am 17.08.2026 | `43fc88d` |
| 17.08.2026 | `docs/rechtstexte/` | Speicherinventar nachgezogen: Rechtsgrundlage des Rechenverlaufs auf § 25 Abs. 1, offene Einordnungsfrage als entschieden geschlossen. | B | — | `<dieser Commit>` |

### Gemeldet, nicht geändert — Bestandstext der Barrierefreiheitserklärung

Drei Stellen stehen im Spannungsverhältnis zur neuen Freiwilligkeit. Der Auftrag verlangte
ausdrücklich, sie zu melden statt eigenmächtig zu streichen:

1. **Geltungsklausel, erster Absatz nach der Einleitung:** „Sie wird im Sinne der
   Barrierefreie-Informationstechnik-Verordnung (BITV 2.0) und des
   Barrierefreiheitsstärkungsgesetzes (BFSG) bereitgestellt." Das liest sich als Rechtsgrundlage
   der Erklärung und steht damit neben dem Satz, eine gesetzliche Verpflichtung bestehe nicht.
   Hinzu kommt: Die **BITV 2.0 gilt für öffentliche Stellen**, nicht für ein privates Angebot —
   der Verweis war schon vor R5 unpassend.
2. **Abschnitt „Stand der Vereinbarkeit":** „…dass sie die Anforderungen der WCAG 2.1 auf
   Konformitätsstufe AA **weitgehend erfüllt**."
3. **Ebenda:** „Die Website **erfüllt** die automatisiert prüfbaren Anforderungen der WCAG 2.1 AA
   **vollständig**" (Lighthouse-Ø 100/100, axe 0 Findings, Stichprobe April 2026).

Nummer 2 und 3 sind Konformitätsaussagen. Das Abnahmekriterium der Welle — „keine Stelle im Text
behauptet Konformität mit EN 301 549 oder WCAG" — war damit **nicht erfüllt**, und zwar allein
durch das Voranstellen der Einleitung auch nicht erfüllbar.

> **Erledigt mit R5.4 am 17.08.2026.** Die Abnahmezeile war zu grob gefasst und wurde korrigiert auf
> „keine **unbelegte** Konformitätsaussage": Eine gemessene, datierte und in ihrer Reichweite
> begrenzte Aussage ist für den Leser mehr wert als Schweigen. Stelle 1 und 2 entfernt, Stelle 3
> behalten und eingeordnet. Siehe Block R5.4 unten.

## Welle R5.4 — ausgerollt 17.08.2026

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 17.08.2026 | `/barrierefreiheit` | Drei Bestandstext-Stellen bereinigt: Verweis auf BITV 2.0 entfernt (gilt für öffentliche Stellen, nicht für private Angebote), BFSG nicht länger als Grundlage der Bereitstellung genannt, unbestimmte Aussage „erfüllt weitgehend" gestrichen. Die gemessene Aussage zu automatisiert prüfbaren Kriterien bleibt, ergänzt um Messdatum, Werkzeuge und den Hinweis auf die begrenzte Reichweite automatisierter Prüfung. Stand unverändert Mai 2026. | B | § 1 BITV 2.0 (Anwendungsbereich öffentliche Stellen); Messung April 2026 | `<dieser Commit>` |

**Messwerte gegengeprüft.** Die im neuen Text genannten Werte stimmen mit dem Detailabschnitt
„Erstellung dieser Erklärung" derselben Seite überein: Sweep am 18. April 2026, durchschnittlicher
Lighthouse-Accessibility-Score 100/100 (Mobile und Desktop), axe DevTools 0 Findings. Keine
Abweichung, nichts angepasst.

**Drei Daten auf einer Seite — bewusst und nicht widersprüchlich.** Die Erklärung wurde am
16.04.2026 erstellt, zuletzt am 18.04.2026 gemessen, und trägt den Stand Mai 2026. Das Stand-Datum
bezeichnet die letzte inhaltliche Überprüfung der Erklärung, nicht den Messzeitpunkt und nicht den
Tag der letzten Textänderung.

**Beobachtung, nicht geändert:** Der Detailabschnitt nennt die Stichprobe „19 Rechner aus allen
9 Kategorien". Zum Messzeitpunkt traf das zu; seit Juni 2026 gibt es eine zehnte Kategorie
(Technik). Die Messung deckt damit 9 der heute 10 Kategorien ab. Die Angabe ist durch die
ausgeschriebene Zahl und das Datum selbstbegrenzend und bleibt richtig — für die nächste Prüfung
ist der Zuschnitt aber nachzuziehen.

> **Aufgegriffen mit R6 am 17.08.2026.** Siehe Block unten.

## Welle R6 — ausgerollt 17.08.2026

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 17.08.2026 | `/barrierefreiheit` | Stichprobenangabe von „alle 9 Kategorien" auf „die damals bestehenden 9 Kategorien" umgestellt. Seit Juni 2026 existiert eine zehnte Kategorie (Technik); die Angabe wurde dadurch zwar nicht unrichtig, aber zunehmend missverständlich. Die neue Fassung ist an den Messzeitpunkt gebunden und kann nur veralten, nicht falsch werden. Zahlen und Messdatum unverändert. | A | Kategorienbestand der Website, Vergleich April/August 2026 | `<dieser Commit>` |

**Warum die Konstruktion so gewählt ist — nicht „vereinfachen".** Der Satz bindet die
Kategorienzahl an den Messzeitpunkt. Damit kann er nie unrichtig werden, sondern nur veralten — und
ein veraltetes Datum sieht man sofort, eine veraltete Zahl nicht. Der Text macht seine eigene
Alterung sichtbar, statt sie zu verstecken. Wer die Angabe später wieder zu „allen Kategorien"
glättet, stellt genau den stillen Drift wieder her, der hier beseitigt wurde.

**Bewusst nicht nachgemessen.** Die zehnte Kategorie wird beim nächsten Prüflauf mitgemessen, nicht
heute nachgetragen — sonst behauptete der Text eine Messung, die nicht stattgefunden hat. Eintrag
dazu unter „Nächste Termine".

**Formatabweichung, bewusst:** Der Ersatzwortlaut schreibt das Datum als `18.04.2026`. Im Text
steht weiterhin `18. April 2026`, weil die Seite durchgehend die ausgeschriebene Form verwendet
(„16. April 2026", „Mai 2026"). Der Datumswert ist unverändert; bindend war laut Auftrag der Sinn,
nicht die Zeichenkette.

## Welle R7 — ausgerollt 17.08.2026

Gegenprobe der Datenschutzerklärung gegen `/api/track` und `/api/feedback`. Stufe A durchgehend:
jede Korrektur folgt aus einem Codebefund, keine aus Auslegung. Alle fünf Punkte in einem Commit,
weil sie denselben Abschnitt betreffen und einzeln einen widersprüchlichen Zwischenstand ergäben.

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 17.08.2026 | `/datenschutz` 8a | Unrichtige Aussage korrigiert: Der Freitext bei negativem Feedback wird nicht in der Nutzungsstatistik gespeichert, sondern per E-Mail versandt. | A | `FeedbackButtons.tsx:64`, `api/feedback/route.ts` | `3dca24e` |
| 17.08.2026 | `/datenschutz` 8a | Zusage „keine IP-Adressen, keine User-Agents" ausdrücklich auf die Nutzungsstatistik begrenzt, Verweis auf Abschnitt 11 ergänzt. Die Zusage war für ihren Gegenstand zutreffend, wurde ohne Begrenzung aber als Aussage über die gesamte Website lesbar. | A | Gegenprobe Text gegen `/api/feedback` | `3dca24e` |
| 17.08.2026 | `/datenschutz` 11 | User-Agent als übermittelte Angabe ergänzt, mit Zweck und Rechtsgrundlage Art. 6 Abs. 1 lit. f DSGVO. | A | `api/feedback/route.ts:19,34` | `3dca24e` |
| 17.08.2026 | `/datenschutz` 8a und 8 | Kontextfeld `c` (max. 100 Zeichen) in beide Feldaufzählungen aufgenommen. | A | `api/track/route.ts:50` | `3dca24e` |
| 17.08.2026 | `/datenschutz` 8a | PDF-Download als vierte Ereignisart aufgenommen. War in der gesamten Erklärung nicht beschrieben. | A | `ErgebnisAktionen.tsx:222`, `KEYS.pdfs` | `3dca24e` |

**Zu R7.3 — die Alternative wurde nicht gewählt.** Der User-Agent hätte auch aus dem Mailversand
entfernt werden können, statt ihn zu beschreiben. Umgesetzt ist die Beschreibung, entsprechend der
Empfehlung im Auftrag: Ein Fehlerbericht ohne Browserangabe ist für die Fehlersuche meist wertlos.
Die Entfernung bleibt jederzeit möglich und wäre datensparsamer.

**Zu R7.4 — Prüfergebnis.** In `c` landen ausschließlich entwicklerseitig gesetzte Slugs aus einer
festen Menge: entweder als Literal im JSX (`context="strom"`) oder aus `config.affiliate.context`
in `lib/rechner-config/`. Es gibt keinen Pfad, über den Nutzereingaben dorthin gelangen. Die
Beschreibung „Kontext der angeklickten Fläche" trifft damit zu; der Fall „melden statt beschreiben"
ist nicht eingetreten.

### Zwei Abweichungen von der Vorlage, beide aus dem Code belegt

1. **PDF-Ereignis: Bezeichnung statt Pfad.** Der Auftrag nannte „Seitenpfad und Zeitstempel". Beim
   Feedback trifft das zu (`FeedbackButtons.tsx:166` sendet `window.location.pathname`), beim PDF
   nicht: `ErgebnisAktionen.tsx:222` sendet `rechner: titel`, also den Seitentitel; zwei Rechner
   senden stattdessen einen festen Slug. Im Text steht deshalb „die Bezeichnung des Rechners".
2. **Abschnitt 8 mitgezogen.** Der Auftrag verlangte das Kontextfeld nur für 8a. Abschnitt 8 führt
   dieselben Klickfelder in Kurzform; ohne Mitziehen stünden zwei Aufzählungen desselben Vorgangs
   mit unterschiedlichem Feldbestand nebeneinander.

### R7.2 STOP-Bedingung — weitere Zusagen dieser Bauart, gemeldet und nicht geändert

Gesucht wurde nach Zusagen der Form „wir erfassen keine …" / „es werden keine … übermittelt" ohne
erkennbare Begrenzung auf ihren Gegenstand. Gefunden wurden fünf weitere Stellen. **Alle fünf
tragen ihren Gegenstand im unmittelbar vorangehenden Satz und sind dort zutreffend** — keine ist
ein Fall wie der in 8a, wo ein Gegenbeispiel an anderer Stelle existierte. Nichts geändert:

| Abschnitt | Zusage | Warum begrenzt |
|---|---|---|
| 6 Vercel Analytics | „IP-Adressen werden nicht gespeichert … kein Tracking über Geräte oder Sitzungen hinweg" | Satzsubjekt ist ausdrücklich „Die Messung" |
| 7a Offline-Nutzung | „keine Analyse … keine Kennungen … keine Daten an uns oder an Dritte übermittelt" | steht in 7a.1 unter der Überschrift „Was gespeichert wird", bezogen auf den Zwischenspeicher |
| 7b Rechenverlauf | wortgleich zu 7a | ebenso, bezogen auf den Verlauf |
| 8 Affiliate | „keine IP-Adressen, keine User-Agents und keine sonstigen personenbezogenen Daten gespeichert" | bezieht sich auf den vorangehenden Halbsatz „Klickdaten … auf unserem Server" |
| 9 KI-Funktionen | „Ihre Eingaben werden von uns nicht gespeichert" | „von uns" grenzt gegen den Auftragsverarbeiter ab; der Folgesatz nennt den Anfragezähler als Ausnahme |

Die Zeile in Abschnitt 8 ist die grenzwertigste: Sie steht demselben Vorgang wie 8a gegenüber und
ist gleich formuliert, aber ohne den Zusatz „Für diese Nutzungsstatistik gilt". Sie ist durch den
Satzanfang gebunden und deshalb nicht unrichtig — eine Angleichung an die Formulierung in 8a wäre
dennoch eine Verbesserung. Entscheidung liegt bei dir.

> **Entschieden am 17.08.2026.** Ergänzt wurde allein der Verweis auf Abschnitt 11, den 8a bereits
> trägt. Die Bindung durch den Satzanfang bleibt unverändert, die Zusage selbst wurde nicht
> umformuliert und keine neue Begrenzung eingezogen. Siehe Block R7.6.

## Welle R7.6 — ausgerollt 17.08.2026

| Datum | Seite | Änderung | Stufe | Belegquelle | Commit |
|---|---|---|---|---|---|
| 17.08.2026 | `/datenschutz` 8 | Die Zusage „Es werden keine IP-Adressen, keine User-Agents und keine sonstigen personenbezogenen Daten gespeichert" um denselben Verweis auf Abschnitt 11 ergänzt, den 8a seit R7.2 trägt. Reine Einfügung eines Satzes an derselben relativen Position wie in 8a — die Zusage selbst und ihre Bindung durch den Satzanfang blieben unverändert. | A | Angleichung an 8a | `<dieser Commit>` |

**Grund.** Abschnitt 8 und Abschnitt 8a beschreiben **dieselben Klickdaten**. Zwei unterschiedlich
gebaute Zusagen über denselben Vorgang driften auseinander, sobald eine davon geändert wird — nach
R7.2 trug 8a den Verweis, 8 nicht. Beide tragen ihn jetzt.

## Sicherheit

Getrennt von den Rechtstext-Einträgen geführt. Commit-Präfix `sec:`, damit
`git log --grep='^recht:'` sauber gegen die Rechtstext-Historie abgleichbar bleibt.
Diese Änderungen berühren Art. 32 DSGVO (Sicherheit der Verarbeitung), nicht Art. 13 —
sie gehören deshalb in den Code, nicht in die Datenschutzerklärung.

| Datum | Gegenstand | Änderung | Commit |
|---|---|---|---|
| 16.08.2026 | Admin-Anmeldung | Kennwort lag im Klartext im Sitzungsspeicher und ging bei jedem Abruf als `Authorization: Bearer` mit — über jede XSS-Lücke auslesbar. Jetzt einmalige serverseitige Prüfung in konstanter Zeit gegen `ADMIN_STATS_PASSWORD`, danach ein signiertes, nach 8 Stunden ablaufendes Sitzungskennzeichen im `HttpOnly`-Cookie. Der Cookie-Wert ist nie das Kennwort. Der alte Klartextwert wird beim Laden aus bestehenden Sitzungen entfernt. | `ff5d675` |
| 16.08.2026 | `/api/monthly-report` | War **ohne jede Prüfung** erreichbar: Ein beliebiger Aufruf von außen konnte eine E-Mail mit frei wählbarem CSV-Anhang über die verifizierte Absenderadresse `feedback@rechenfix.de` verschicken. Anmeldeprüfung ergänzt. Nebenbefund aus S1.2, nicht Teil des ursprünglichen Auftrags. | `97e7e48` |
| 16.08.2026 | Admin-Anmeldung | Ratenbegrenzung: fünf Fehlversuche je Adresse, danach 15 Minuten Sperre (HTTP 429). Gezählt wird ausschließlich die Anzahl, nie die Eingabe. Fällt der Zähler aus, bleibt die Anmeldung möglich — eine ausgefallene Ratenbegrenzung darf den Betreiber nicht aussperren. | `d978a62` |

**Untersuchungsergebnis S1.0 — die STOP-Bedingung hat nicht gegriffen.** Das Kennwort wurde bereits
vor S1 **serverseitig** geprüft (`/api/stats`, `/api/social-status` gegen `process.env`), nie im
Browser verglichen. `ADMIN_STATS_PASSWORD` trägt **kein** `NEXT_PUBLIC_`-Präfix und lag damit nie
im ausgelieferten JavaScript. Es ist folglich **nicht** öffentlich bekannt geworden und muss nicht
gewechselt werden. Das Risiko lag allein in der Klartext-Ablage im Browser des Betreibers.

### Welle S2 — `ADMIN_PASSWORD` aus den URL-Parametern (begonnen 18.08.2026)

**Sachverhalt.** `ADMIN_PASSWORD` wurde auf drei Routen als Query-Parameter `?admin=` übergeben und
landete damit in Zugriffs- und Server-Logs, in Referrer-Headern und im Browserverlauf. Der Wert ist
**als kompromittiert zu behandeln** und nach Abschluss von S2.3 zu wechseln.

| Datum | Gegenstand | Änderung | Commit |
|---|---|---|---|
| 18.08.2026 | S2.1 — drei Routen | Beide Wege gelten gleichzeitig, nichts entfernt. Cron-Routen akzeptieren zusätzlich den Kopf `X-Admin-Password`, `/api/tiktok/auth` zusätzlich das `rf_admin_session`-Cookie aus S1. Jeder Treffer über den alten Weg wird protokolliert — nur Route und Zeitpunkt, nie der Wert. Vergleich in konstanter Zeit über gehashte Puffer. | `acc0cef` |
| 28.08.2026 | S2.3 — beide Cron-Routen | Der Query-Weg `?admin=` ist ersatzlos entfernt, mit ihm der Übergangskommentar aus S2.1 und die Protokollzeile. Es bleibt der Kopf `X-Admin-Password`. `/api/tiktok/auth` ist ausgenommen: Der Aufruf dort ist eine Adresszeilen-Navigation, die keinen eigenen Kopf setzen kann; maßgeblich ist das `rf_admin_session`-Cookie aus S1. Unverändert bleiben die `CRON_SECRET`-Prüfung als erster Schritt jedes Aufrufs und deren Vergleichsstelle. | `e2d7d52` |
| 29.08.2026 | S3 — alle drei Cron-Routen | Der Vergleich des `CRON_SECRET` läuft nicht mehr über `!==`, sondern über den neuen, zweckgebundenen Prüfer `pruefeCronGeheimnis` in `lib/admin-session.ts`; er kapselt die Bearer-Zerlegung und vergleicht das Geheimnis in konstanter Zeit. Das Primitiv `vergleicheGeheimnis` bleibt bewusst dateiprivat — alle exportierten Funktionen dieser Datei sind zweckgebundene Prüfer, ein `export` hätte ein beliebig falsch anwendbares Werkzeug öffentlich gemacht. Statuscode, Antwortkörper, `cronSecret`-Beschaffung und der 500-Guard sind unangetastet. | `dde8fd0` |

**Belegstand S3 — so eng wie geprüft.** Vorbedingung war, dass alle drei Routen nach S2.3 wieder
gelaufen sind; neu gemessen und nicht aus dem Auftrag übernommen, je auf dem Deployment
`dpl_9tVMi6iskpFyEUWJTGMC6aDw7aHH`: `/api/cron/social-post` 28.08. 17:00:34,
`/api/cron/social-post-tiktok` 29.08. 05:01:34, `/api/cron/health-check` 29.08. 06:00:35 — alle
drei mit **200**. **Die Annahmemenge ist unverändert**, festgemacht daran, dass das Präfix aus
`Bearer` und einem Leerzeichen exakt verlangt bleibt (Groß- und Kleinschreibung beachtet, kein
`trim`, kein `toLowerCase`) und `vergleicheGeheimnis` über gehashte Puffer genau dann wahr liefert,
wenn die Zeichenketten gleich sind. Eine bewusste Verengung bleibt: Bei leerem `CRON_SECRET` gibt
der Prüfer `false` — früher wäre ein Kopf, der genau aus `Bearer` samt Leerzeichen besteht, dann
angenommen worden. Der 500-Guard greift vorher, der Fall ist unerreichbar. **Ein Testaufruf mit
`Authorization: Bearer …` wurde nicht unternommen** — er bräuchte das Geheimnis. Belegt ist die
Änderung erst, wenn alle drei Routen erneut mit 200 gelaufen sind: 29.08. 17:00, 30.08. 05:00 und
30.08. 06:00 UTC. **S2.4 bleibt offen** und erfolgt von Hand.

**Belegstand S2.3 — so eng wie geprüft.** In den Runtime-Logs erscheint die Marke `[S2] alter Weg
benutzt` über drei Tage null Mal. Das Instrument wurde gegengeprüft, weil ein leeres Ergebnis sonst
nicht von einem stillen Fehlschlag zu unterscheiden ist: dieselbe Abfrageform mit `/api/cron/`
liefert im selben Fenster 3 + 3 + 3 Treffer. **Die volle Zeitspanne seit `acc0cef` (18.08.2026) ist
nicht belegt** — die Logs reichen über diesen Weg nicht weiter zurück als drei Tage. Die
geschriebene Auslösebedingung (mindestens 24 Stunden ohne Protokollzeile) verlangt sie nicht; dass
in den ungeprüften Tagen niemand den alten Weg benutzt hat, ist damit aber nicht gezeigt. **S2.4
bleibt offen** und wird von Hand ausgeführt.

**Untersuchungsergebnis S2.0 — die Ausgangslage war günstiger als angenommen.** Der Auftrag ging
davon aus, dass der tägliche Cron über `?admin=` läuft. Das trifft nicht zu:

- **`vercel.json` enthält keinen einzigen `?admin=`-Parameter.** Die drei Cron-Pfade sind nackt.
- **Beide Cron-Routen verlangen bereits als ersten Schritt `Authorization: Bearer ${CRON_SECRET}`**,
  und zwar für jeden Aufruf. Vercel setzt diesen Kopf beim Cron-Trigger automatisch.
- Der Query-Parameter ist ausschließlich ein **zweiter Faktor für `?test=true` in Production**, also
  für manuelle Dry-Runs durch den Betreiber. Der planmäßige Cron hat ihn nie benutzt.

Damit war das Kennwort nie Teil des automatisierten Ablaufs. In Logs gelangt ist es nur, soweit
manuelle Testaufrufe stattgefunden haben — die Einstufung als kompromittiert bleibt davon
unberührt, der Umfang ist aber deutlich kleiner.

**STOP-Bedingung nicht eingetreten.** `/api/tiktok/auth` ist der OAuth-**Start**, nicht der
Rücksprung: Die Route baut die Authorize-URL, legt den `state` in ein kurzlebiges Cookie und
leitet mit 302 zu TikTok weiter. Der Rücksprung läuft über `/api/tiktok/callback`, das
`ADMIN_PASSWORD` nicht verwendet. Ein `state`-Einmalkennzeichen existiert dort bereits.

**Zwei Abweichungen vom Auftrag, beide erzwungen**

1. **Der Kopf heißt `X-Admin-Password`, nicht `Authorization`.** Auf den Cron-Routen ist
   `Authorization` bereits durch `CRON_SECRET` belegt; ein zweites Geheimnis passt dort nicht hinein.
2. **`/api/tiktok/auth` bekommt keinen Kopf, sondern das Sitzungscookie.** Der Aufruf ist eine
   Adresszeilen-Navigation im Browser — dabei lässt sich kein eigener Kopf setzen. Das war im
   Auftrag als naheliegende Lösung bereits vorgezeichnet.

**Beobachtung, nicht geändert:** Der Vergleich des `CRON_SECRET` erfolgt auf beiden Cron-Routen mit
einem gewöhnlichen Zeichenkettenvergleich (`authHeader !== \`Bearer ${cronSecret}\``), nicht in
konstanter Zeit. Das ist dieselbe Schwäche, die S1 beim Admin-Kennwort behoben hat. Bewusst nicht
mitgeändert, weil jeder Eingriff an dieser Stelle den täglichen Cron trifft und die Welle
ausdrücklich stufenweise angelegt ist. Gehört in eine eigene, ebenso gestufte Runde.

### Offener Punkt aus S1.0, nicht behoben

Ein **zweites** Kennwort, `ADMIN_PASSWORD`, wird auf drei Routen als **URL-Parameter**
`?admin=<Wert>` übergeben: `/api/cron/social-post`, `/api/cron/social-post-tiktok` und
`/api/tiktok/auth`. Query-Parameter landen in Server- und Zugriffs-Logs, bei Vercel wie bei jedem
zwischengeschalteten Dienst. Das ist derselbe Fehlertyp wie der behobene, betrifft aber eine andere
Zugangskennung und die laufende Social-Pipeline. Bewusst **nicht** in S1 mitgeändert, weil ein
Eingriff dort den täglichen Post-Cron treffen kann. Gehört in eine eigene Welle: Übergabe im
`Authorization`-Kopf statt in der Adresse, danach Kennwortwechsel — dieses hier ist durch die Logs
als kompromittiert zu behandeln.

> **Aufgegriffen mit Welle S2 am 18.08.2026.** Stufe S2.1 steht, siehe Block oben. Der Punkt bleibt
> offen, bis S2.3 den alten Weg entfernt und S2.4 das Kennwort gewechselt hat.

## Nächste Termine

- **offen, von Hand durch Karsten** — S2.4: `ADMIN_PASSWORD` in den Vercel-Umgebungsvariablen
  wechseln. Der Wert ist durch die Logs als kompromittiert zu behandeln. S2.3 ist am 28.08.2026
  ausgeführt (`e2d7d52`), die zwingende Reihenfolge damit gewahrt: Der alte Weg ist weg, ein
  Wechsel sperrt niemanden mehr aus. Zu beachten — `/api/tiktok/auth` nimmt `?admin=` weiterhin an
  und gilt dort begründet; nach dem Wechsel zählt auch dort der neue Wert.
- **vierteljährlich ab 01.12.2026** — Angemessenheitsbeschluss zum EU-US Data Privacy Framework
  prüfen. Fällt er, sind die Abschnitte 5, 6 und 11 der Datenschutzerklärung noch am selben Tag
  auf Art. 46 Abs. 2 lit. c DSGVO umzustellen; die Standardvertragsklauseln liegen bei Vercel und
  Hostinger vertraglich bereits vor. Geführt wird der Termin als `dpf-angemessenheit` in
  [lib/termine.ts](../../lib/termine.ts) — **hier nicht zweitpflegen**, sonst nennen zwei Kanäle
  verschiedene Daten.
- **halbjährlich ab 04.03.2027** — Anhang 3 des Hostinger-Auftragsverarbeitungsvertrags gegen den
  geführten Stand vom 04.09.2026 abgleichen (AWS EMEA, Google Cloud EMEA, Cloudflare, MailChannels,
  Proofpoint, Anthropic Ireland, spectra tech). Nach Abschnitt 6.3 des Vertrags werden neue
  Unterauftragnehmer dort ergänzt, mit zehn Tagen Widerspruchsfrist; Zugänge außerhalb der EU
  berühren Abschnitt 11. Geführt als `hostinger-unterauftragnehmer` in
  [lib/termine.ts](../../lib/termine.ts) — ebenfalls nicht zweitpflegen.

- **täglich** — Dienste-Wache (`scripts/dienste-wache.py`). Ersetzt die Wiedervorlage für die AdSense-Rückkehr: Sie erinnert nicht an ein Datum, sie merkt, dass etwas passiert ist.
- **~01/2027** — AdSense-Wiederaufnahme: Registry auf `aktiv`, Abschnitte 2, 7, 8 und **die gesamte Einwilligungsmechanik** zurück, Stand-Datum setzen — **vor** der Freischaltung. Der Banner existiert seit R3.3 nicht mehr und muss neu gebaut werden, nicht nur wieder eingebunden; AdSense ist einwilligungspflichtig. Die Dienste-Wache meldet zwar den Ladecode, prüft aber **nicht**, ob ein Banner vorhanden ist. Vorlage: `docs/rechtstexte/adsense-rueckbau-2026-08.md`.
- **02.12.2026** — Ende der Übergangsfrist Art. 50 Abs. 2 KI-VO (maschinenlesbare Kennzeichnung, Bestandssysteme)
- **01.11.2026** — Vollprüfung Q4/2026 gelaufen, Protokoll in
  `docs/audit-arbeitspapiere/susanne-vollpruefung-2026-q4.md`. Statt die Barrierefreiheits-Stichprobe
  um die Kategorie Technik zu erweitern, wird die ganze Sitemap mit axe-core gemessen (WCAG 2.1 A und
  AA, hell und dunkel; begonnen am 02.11.2026). Schon die ersten Seiten zeigen Verstöße der Regel
  `link-in-text-block`: Links im Fließtext sind nur durch die Farbe vom umgebenden Text zu
  unterscheiden (WCAG 1.4.1; Kontrast zum Text 1,53 : 1 hell und 1,72 : 1 dunkel, axe verlangt 3 : 1
  oder eine andere Auszeichnung wie eine Unterstreichung). Behebung in Welle 201 (03.11.2026): Beschriftung aller
  Eingabefelder, Schalter, Auswahlfeld, Links im Fließtext, scrollbare Tabellen; Messbericht
  `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md`. Neuer Text von `/barrierefreiheit` mit Welle 202
  (04.11.2026) auf Grundlage der Live-Messung vom 04.11.2026; dieselbe Welle behebt die Funde der Regeln für gute Praxis
  (Überschriften h1 → h3 auf 80 Seiten, zweites `<main>`, doppelte Bereichsnamen, leere Tabellenköpfe).
- **01.02.2027** — nächste Vollprüfung (Quartalslauf), am 02.02.2027 Peters Quartalsschau. Dabei die axe-Messung über die
  ganze Sitemap nach dem Verfahren im Messbericht `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md` wiederholen
  und das Stand-Datum von `/barrierefreiheit` nur mit neuer Messung ändern.
- **01.01.2027** — Beschäftigtenzahl zum 31.12.2026 prüfen (§ 36 VSBG, BFSG-Kleinstunternehmen)
