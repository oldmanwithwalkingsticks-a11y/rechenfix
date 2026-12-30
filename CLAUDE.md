# CLAUDE.md — Rechenfix.de Projektregeln

## Pflicht bei JEDEM neuen Rechner
1. Lies ZUERST `/mnt/skills/user/rechner-builder/SKILL.md` und befolge alle Steps (seit v4: 1 bis 15)
2. ALLE URLs müssen `https://www.rechenfix.de/` verwenden (MIT www!)
3. Sitemap, Canonical und OpenGraph: IMMER mit www
4. Sidebar-Count der Kategorie nach neuem Rechner erhöhen
5. Live-Berechnung ohne Submit-Button
6. Default-Werte für alle Eingabefelder
7. Input-Felder min. 48px Höhe
8. Fertig ist ein Rechner erst, wenn Karola Rechner (Skill `karola-rechner`) ihn nach dem Deploy abgenommen hat: Urteil „abnahmefähig“. Ihre Prüfskripte laufen schon vor dem Commit (rechner-builder Step 11b, Teil 2). Dasselbe gilt für jede Welle, die Rechenkern, Texte oder Komponente eines Rechners ändert. Ausgenommen sind Wellen, die an Rechner-Komponenten nur Barrierefreiheits-Attribute (`id`, `htmlFor`, `aria-*`, `role`, `type="button"`, `tabIndex`), Linkklassen, Überschriften-Ebenen, Texte nur für Screenreader (`sr-only`) oder die Tastaturbedienung ändern, ohne Rechenweg und angezeigte Zahlen zu berühren: Dort ersetzt die axe-Messung über alle Seiten die Abnahme, bei Tastaturbedienung zusätzlich eine Funktionsprobe per Tastatur; `verify:alle` läuft wie immer vor dem Commit (Wellen 201 und 202).
9. **Änderungsprotokoll (seit Dezember 2026):** Wer an einem Rechner etwas ändert, das Nutzer merken — neuer Wert, neues Gesetz, falsches Ergebnis oder falsche Aussage, neue Funktion —, setzt `letzteAktualisierung` auf das Datum der Welle und schreibt mit demselben Datum einen Eintrag in [lib/aenderungen.ts](lib/aenderungen.ts); ein neuer Rechner bekommt einen Eintrag der Art `neu`. Die Einträge stehen öffentlich auf `/aktualisierungen`, jede Rechnerseite verlinkt dorthin („Was wurde geändert?“). Geschrieben für Nutzer: was war falsch oder ist anders, mit einem Beispiel in Zahlen, ohne Wellennummern und interne Namen. Eigene Fehler gehören hinein, wenn ein Ergebnis oder eine Aussage falsch war. Kommende Gesetzesänderungen stehen dort unter `AUSBLICK` und ziehen beim Umstellen ins Protokoll um. Nutzerwünsche bleiben in `lib/feedback-log.ts`. `scripts/verify-aenderungen.ts` ist rot, wenn ein Datum ohne Eintrag dasteht oder ein Eintrag das Datum nicht mitgezogen hat.
10. **Leere Felder (seit Dezember 2026):** `parseDeutscheZahl('')` ist 0, ein geleertes Feld rechnet also still mit 0 weiter. Deshalb stehen die Pflichtfelder jedes Rechners in `fehlendeFelder(…)` ([lib/pflichtfelder.ts](lib/pflichtfelder.ts)) direkt vor dem `return`, und alles Gerechnete samt Kopieren, Teilen und „Fix erklärt“ steht in `<ErgebnisBereich fehlend={fehlend}>` ([components/ui/ErgebnisBereich.tsx](components/ui/ErgebnisBereich.tsx)). Der zeigt sonst „Noch kein Ergebnis. Bitte ausfüllen: …“. Pflicht ist jedes Feld, ohne das das Ergebnis falsch wäre; ein freiwilliges Feld kommt mit Grund nach `FREIWILLIG` in `scripts/verify-leere-felder.ts`, und eine Zeile, die daraus gerechnet ist, entfällt ohne Angabe (kein „0,00 €“ für einen fehlenden Preis). Datums- und Uhrzeitfelder stehen ebenso darin, mit der Regel `'datum'` oder `'zeit'`; setzt erst ein `useEffect` den Startwert, steht `mounted &&` davor, sonst blitzt der Hinweis beim Laden auf. Das Prüfskript leert jedes vorbelegte Zahlen-, Datums- und Uhrzeitfeld jedes Rechners in jeder Betriebsart.
11. **Text und Rechner aus einer Rechnung (seit Dezember 2026):** Nennt ein Text eine Zahl, die der Rechner auch ausgibt oder voraussetzt (Beispielergebnis, Faktor, Vorgabe, Anbieterpreis, Schwelle), kommt sie aus dem Rechenkern: in `lib/rechner-config/*.ts` oben als Konstante aus der Lib, im Text interpoliert. Durchschnitte und „laut Studien“ nur mit benannter Quelle; ohne Quelle heißt der Wert Beispielwert oder Annahme. `scripts/verify-beispielwerte.ts` prüft die Stellen, an denen Text und Rechner auseinanderliefen. Aussagen ohne Zahl findet kein Skript: Wer `letzteAktualisierung` einer Seite setzt, liest vorher die ganze Seite, jede Rechtsaussage gegen den Paragrafen und jede Aussage über die Rechnung gegen den Rechner. Bis Dezember 2026 stand auf der Elternzeit-Seite „wird vollständig angerechnet“, der Rechner zog nichts ab, und das Prüfskript hatte den falschen Wert als Sollwert. Sollwerte in `scripts/verify-*.ts` kommen deshalb aus dem Gesetz oder der Quelle, nie aus der Ausgabe der Lib. Wer eine Rechtsaussage in einem Rechner berichtigt, sucht dieselbe Aussage auch in den Blogartikeln und ihren Grafiken (`git grep` in `app/blog` und `components/blog`): Beim Arbeitslosengeld blieb der Artikel zu Steuerklasse 3 falsch, als der Rechner schon stimmte. Ändert sich eine Aussage in einem Artikel, bekommt dessen `meta.ts` das Feld `aktualisiert`, und ein Satz am Ende sagt, was berichtigt wurde.

## Affiliate-System
- Komponente: `components/AffiliateBox.tsx` (NICHT `src/components/...` — Pfad seit jeher unter `components/`)
- Max. 2–4 AffiliateBoxen pro Rechner; ab der 4. Box `variant="compact"` (Beispiel: RentenRechner mit 4 Boxen)
- "Anzeige"-Label Pflicht (deutsche Werbekennzeichnung)
- `rel="noopener noreferrer sponsored"` auf allen Affiliate-Links
- clickref = volle Seiten-URL via `usePathname()` Hook (NICHT window.location!)

## CHECK24-Affiliate: WICHTIG
- Deeplinks gehen auf **check24.net** (NICHT check24.de!)
- Nur 4 Deeplinks in Benutzung: /stromanbieter-wechseln/, /gasvergleich/, /kfz-versicherung/, /kredit/ (`/strom/` und `/gas/` liefern 404, gemessen 24.12.2026)
- NICHT verfügbar: /baufinanzierung/, /umzug/, /depot/, /altersvorsorge/

## Affiliate-Programme (Awin)
| Programm | awinmid | Deeplink-Domain |
|----------|---------|-----------------|
| WISO Steuer | 17387 | buhl.de |
| smartsteuer | 15043 | steuererklaerung.smartsteuer.de |
| Lexware Office | 13787 | lexware.de |
| CHECK24 | 9364 | check24.net |
| congstar | 11938 | congstar.de |
| KS Auxilia | 108114 | keine Deeplinks |
| Verivox | 14797 | verivox.de |
| hotel.de | 16018 | hotel.de |
| burda-vergleicht (Zahnzusatz) | 121064 | zahn.burda-vergleicht.de |
| Nature's Way | 47173 | naturesway.de |
| **CosmosDirekt** (neu, Prompt 145, 25.04.2026) | **11893** | cosmosdirekt.de — 13 Produkt-Deeplinks (Tagesgeld, Altersvorsorge, Sparplan, Einmalanlage, Junior, Risikoleben, BU, Sterbegeld, Hausrat, Wohngebäude, Bauherrenhaftpflicht, Tierhalter, Reiserücktritt) |
| smava | 9351 | einfacher Awin-Link ohne Ziel, führt auf das Vergleichsformular (Karsten, 24.12.2026; mit `kreditvergleich.smava.de/` als Ziel 404) |
| HanseMerkur | 11705 | hansemerkur.de |
| GymBeam DE (Welle 141) | 127679 | gymbeam.de — 5 Kategorie-Deeplinks, keine Produktseiten |
| ROCKBROS (Welle 160) | 122456 | rockbrosbike.de — 4 Kollektions-Deeplinks, keine Produktseiten |

## Amazon Partner-Programm — entfernt (W14 Track B, 19.05.2026)

Auf rechenfix gibt es kein Amazon-Affiliate mehr. W14 Track B hat am 19.05.2026 alles entfernt
(Commits `3db040c`, `9b1ff48`, `a111434`): die Komponente `AmazonBox`, den Helfer `lib/amazon-link.ts`
mit dem Tag `rechenfix-21`, den Pflichthinweis im Footer, Abschnitt 9b der Datenschutzerklärung und den
Amazon-Text im Cookie-Banner. Damit gibt es auch keine Frist des Partnerprogramms mehr. Die Einträge
122-amazon und 122-doku-sync im Prompt-Verzeichnis beschreiben den Stand vom April 2026. Einzelheiten:
`docs/audit-arbeitspapiere/welle-status-historie.md`, Block „W14 Track B“.

## Affiliate-Platzierungs-Regel (Stand April 2026, Prompt 106)
Affiliate ist erlaubt, wenn **thematischer Match** zum Rechner besteht. Entscheidung pro Rechner, nicht pauschal pro Kategorie.
- ✅ Zahnzusatz auf Gesundheits-Rechnern mit thematischer Brücke (Raucher → Parodontitis, Schlaf → Bruxismus) — erlaubt
- ❌ Finanzwerbung (Kredit, Steuer-Software, Versicherung) auf Gesundheits-Rechnern — verboten
- ❌ Mathe/Schule bleibt komplett ohne Affiliate (kein Kaufintent bei Schul-/Studium-Traffic)
- **Bei jedem neuen Rechner prüfen, ob ein Awin-Programm passt** (Karsten, 24.12.2026). Das Ergebnis steht im Wellen-Prompt und im Bericht, auch wenn keins passt.
- Max. 2–4 AffiliateBoxen pro Rechner, erste `full`, weitere `compact`
- **Anzeigentexte sagen, was der Partner anbietet, und sonst nichts:** keine Zahlen, Preise, Zinsen, Ersparnisse, Testurteile oder Versprechen. Bei Versicherungen gehört dazu, was nicht versichert ist (laufende Streitfälle, Scheidungsverfahren). Jede Platzierung braucht einen eigenen Text in `CONTEXT_TEXTS`. `scripts/verify-affiliate-texte.ts` prüft das; die Zielseiten prüft `npx tsx scripts/pruefe-affiliate-ziele.ts` (monatlich, Termin `awin-programme`).
- Pflege zentral in `components/AffiliateBox.tsx` (Programme + `CONTEXT_TEXTS` + `CONTEXT_DEEPLINKS`), Platzierung pro Rechner-Komponente als JSX nach `AiExplain`/`ErgebnisAktionen`
- **Kreditwerbung** (smava, CHECK24 mit Ziel `/kredit`) trägt ab Welle 157 den Warnhinweis nach Anhang Nr. 23e UWG. Die Komponente setzt ihn über `istKreditwerbung` in `lib/kreditwerbung.ts`; `scripts/verify-kreditwerbung.ts` prüft es im Prebuild.
- **Text und Ziel** einer Platzierung müssen übereinstimmen. Kein Baufinanzierungs- oder Umschuldungstext auf ein Ratenkredit-Ziel; keine Kreditwerbung auf Spar- und Anlagerechnern.
- **Kreditplatzierungen** stehen in der Rechner-Komponente, nicht in `lib/rechner-config/`, und ihr `rechnerName` steht in `KREDIT_RECHNER`.

**Neue Partner (April 2026, Prompt 106):** hotel.de (MID 16018), burda-Zahnzusatz (MID 121064), eventfloss-berlin (MID 27722). Vollständige MID-Tabelle und Platzierungs-Zuordnung pro Rechner: siehe [rechenfix-projekt-referenz.md](rechenfix-projekt-referenz.md) → Abschnitt „Affiliate-System".

## Tech Stack
- Next.js 16 (App Router, Build mit `--webpack`; seit Welle 155), React 19, TypeScript, Tailwind CSS
- Next.js 16: Vor jeder Änderung an Next-Code AGENTS.md lesen; der Block dort wird von next dev verwaltet und verweist auf die Doku unter node_modules/next/dist/docs.
- Vercel Hosting
- Anthropic Claude API für "Fix erklärt"

## Projekt-Status (Stand 20.06.2026)

- **206 eigenständige Rechner in 10 Kategorien** (Alltag 24, Finanzen 45, Gesundheit 17, Auto & Verkehr 15, Wohnen & Energie 25, Mathe & Schule 18, Arbeit & Recht 17, Kochen & Ernährung 15, Sport & Fitness 15, Technik 15). **Gemessen 31.08.2026** aus `lib/rechner-config/<kategorie>.ts`, je Datei mit `grep -cE '^\s*slug:'` und gegengeprüft über `^\s*kategorieSlug:` — Vorsicht: `slug:` steht auf vier Leerzeichen, ein Muster mit fest zwei Leerzeichen liefert null Treffer und sieht aus wie ein Befund. Diese Zahlen sind handgepflegte Aggregate über eine generierte Struktur; sie altern mit jedem neuen Rechner und werden beim nächsten Bestandslauf neu gemessen, nicht fortgeschrieben. **Historisch:** Am 19.06.2026 (Welle 19) kam die **10. Kategorie „Technik"** dazu (`kategorieSlug: 'technik'`, Icon 💻), damals mit 5 Rechnern (internetgeschwindigkeit, datenmengen-umrechner, megapixel, stromverbrauch-geraete, bildschirmgroesse-ppi), und Sport wuchs von 2 auf 5 — beide sind seither weiter gewachsen. Frühere Verschiebung 26.04.2026 (Prompt 149a): arbeitslosengeld-rechner aus Arbeit nach Finanzen migriert (SSOT-Konsistenz pro Kategorie-Datei).
- **Welle 19 (Goldstandard-Content):** Migration der Rechner auf modulare `contentBloecke` (≥11 Bausteine, ~1.500–1.560 W, eigenes Leitformat pro Rechner, `config.quellen`, KEIN `text`-Block >170 W). Stand 21.06.2026: **93 Rechner** im contentBloecke-Goldstandard-Set (gemessen via `scripts/check-contentbloecke-struktur.mjs`; Tranchen bis t69 abgeschlossen). Details + Tranchen-Historie in [docs/audit-arbeitspapiere/welle-status-historie.md](docs/audit-arbeitspapiere/welle-status-historie.md). Block-Granularität + Self-Check: siehe [SKILL.md](.claude/skills/rechner-builder/SKILL.md) Abschnitt „Block-Granularität".
- **254 URLs** in der Sitemap, gemessen 31.08.2026 (`https://www.rechenfix.de/sitemap.xml`, HTTP 200, 45.253 B, 254 `<loc>`). Die Zerlegung folgt den Blöcken in [app/sitemap.ts](app/sitemap.ts) — ändert sich dort etwas, fällt die Abweichung am Block auf und nicht erst an der Summe: `staticPages` 3 (Root, `/aktualisierungen`, `/ki-rechner`) + `longTailPages` 6 (`/finanzen/2000-euro-brutto-netto` bis `/5000-euro-brutto-netto`) + `sonderseiten` 2 (`brutto-netto-tabelle`, `mindestlohn-netto`) + `kategoriePages` 10 + `metaPages` 9 (über uns, qualität, feedback, barrierefreiheit, impressum, datenschutz, ki-transparenz, nutzungsbedingungen, offline-nutzung) + `blogUebersicht` 1 + `blogArtikel` 17 + `rechnerPages` 206 = 254. Bewusst draußen: `/admin/affiliate-stats` (intern), `/social` (noindex Bio-Hub) und der Gerüstartikel `beispiel-artikel` (in `blogArtikel` herausgefiltert). **`/ki-rechner` steht seit 22.08.2026 drin** — der frühere Ausschluss (noindex, W15A.4) trifft nicht mehr zu. Rechner und Kategorien zieht der Generator dynamisch aus `lib/rechner-config/`; eine neue Kategorie-Datei wird automatisch erfasst.
- **robots.txt** ([app/robots.ts](app/robots.ts)) sperrt nur die Vorabdaten von Next.js (`?_rsc=`, Anteil an allen Abrufen des Googlebots am 17.12.2026 44 %), keine Seite. `scripts/verify-robots.ts` (läuft mit `verify:alle`) wertet die Regeln nach Googles Spezifikation aus und prüft jede Adresse der Sitemap auf erlaubt; eine neue Sperre, die eine Seite trifft, ist dort rot.
- **Welle-Status:** Welle 1 ✅ komplett (April 2026); Welle 2 ✅ KOMPLETT 26.04.2026; Welle 3 ✅ KOMPLETT 30.04.2026 (Validation-Sweep 7/7 + 9/10 Backlog-Items, 152c Pendlerpauschalen-SSOT geparkt bis 45-Cent-Reform-BGBl); **Welle 4 ✅ KOMPLETT 04.05.2026** (Verify-Coverage-Backfill, 6 Module M0–M5, 51 ABGEDECKT-Slugs, ~14 h, Lehren L-32 bis L-36); **Welle 5 ✅ KOMPLETT 04.05.2026** (10 Items: Track-B 4 Drift-Fixes B1–B4 + Track-A-Block-C 3 Wohnen-Lib-Extraktionen C1–C3 + Track-A-Tail 3 Steuer-Lib-Extraktionen D1–D3, ~10,25 h vs. 24,5 h Scoping = Faktor 2,4× schneller, Coverage 51→57, Lehren L-37 + L-38 etabliert, 36 L-35-Diskrepanzen dokumentiert als Welle-7-Sammelblock-Kandidat); **Welle 6 LAUFEND seit 04.05.2026** — Single-Item-Welle, W6.1 berechneESt2026 → TARIF_2026-Konsumption (schließt B4-technische-Schuld), Scoping `f5cbde8`, ~60–90 Min Aufwand-Erwartung. Vollständige Welle-Historie + Welle-Backlogs mit Detailspecs: [docs/audit-arbeitspapiere/welle-status-historie.md](https://github.com/oldmanwithwalkingsticks-a11y/rechenfix/blob/main/docs/audit-arbeitspapiere/welle-status-historie.md).
- **AffiliateBox-Aufrufe:** 116 in 72 Dateien (Stand 30.04.2026 nach M5-Validation-Sweep — 1 Box aus MwStRueckerstattungRechner entfernt, Import-Cleanup leerte 1 Datei), 12 Programme inkl. CosmosDirekt (seit 25.04.2026, Prompt 145)
- **AdSense:** Script live seit 20.04.2026, Publisher-ID `pub-1389746597486587`. Erste Prüfung 27.04.2026 negativ („Minderwertige Inhalte"); Root Cause: `<LazySection>`-Wrapper machte Erklärtext + FAQ im SSR unsichtbar. Drei-Maßnahmen-Sprint 154+155+156 (28.04.2026): LazySection-Removal, /ueber-uns ausgebaut, /qualitaet neu. Re-Review-Anfrage steht aus (Karsten triggert nach Vercel-Deploy). Prompts 68 (Google CMP) und 85 (next/script) bleiben parkend bis Approval.
- **Domain:** `https://www.rechenfix.de` (immer mit www, 308-Redirect von nicht-www)
- **Stack:** Next.js 16 App Router (`--webpack`), React 19, Tailwind, TypeScript, Vercel
- **Smoketest v3.1** mit 9 Checks (C1–C9) als Regressions-Sweep über alle Rechner-URLs, Pflicht nach jeder Änderung
- **Workflow-Tools (seit 20.04.2026):** Claude-in-Chrome Extension (Live-HTML-Inspektion, „Ask before acting") und Vercel-MCP-Connector (`https://mcp.vercel.com`, Deploy-Status, Logs)

## Config-Struktur
- Configs liegen aufgeteilt unter `lib/rechner-config/<kategorie>.ts` (`alltag.ts`, `finanzen.ts`, `gesundheit.ts`, `auto.ts`, `wohnen.ts`, `mathe.ts`, `arbeit.ts`, `kochen.ts`, `sport.ts`, `technik.ts`). Die alte Single-File `rechner-config.ts` existiert nicht mehr. Bei NEUER Kategorie: Config-Datei anlegen, in `index.ts` registrieren (Import + Spread ins `rechner`-Array + Objekt im `kategorien`-Array mit `einleitung`), Farbe in `lib/social/kategorie-farben.json` ergänzen (`verify-kategorie-slugs.ts` muss grün bleiben) und die hartkodierten Kategorie-Listen in `scripts/check-contentbloecke-wortzahl.mjs`, `scripts/check-contentbloecke-struktur.mjs` sowie `scripts/slug-drift-scan.mjs` (KATEGORIEN **und** PATTERN-Regex) nachziehen.
- **Neuer Rechner = Config-Slug + RechnerLoader-Eintrag + Component-File, immer alle drei.** Ein Config-Eintrag ohne passenden `components/rechner/RechnerLoader.tsx`-Eintrag (und zugehöriges Component-File) rendert eine **leere Rechner-Box** — der `slug-drift-scan` prüft diese Kopplung NICHT (er prüft nur hartkodierte Pfad-Strings). Slugs mit führender Ziffer (z. B. `1rm-rechner`) sind unproblematisch, weil Slugs nur als String-Keys/-Values genutzt werden; das Component-File trägt dann einen ausgeschriebenen Namen (`EinRmRechner.tsx`).
- Jeder Rechner-Eintrag hat u. a. `metaDescription`. `openGraph.description` wird automatisch daraus abgeleitet — NICHT doppelt pflegen.
- Dynamische Route: ALLE Rechner laufen über `app/[kategorie]/[rechner]/page.tsx`. Es gibt KEINE einzelnen `page.tsx` pro Rechner. Wer nach `app/alltag/prozentrechner/page.tsx` sucht, sucht falsch.

## QA-Regeln für neue Rechner
- `metaDescription` MUSS ≤155 Zeichen sein (Google schneidet sonst ab). Länge vor Commit mit `node -e "console.log('...'.length)"` prüfen.
- KEIN Suffix `✓ Kostenlos. ✓ Mit KI-Erklärung.` — "kostenlos" natürlich in den Satz einflechten.
- `<AiExplain>`-Component ist Pflicht, wird innerhalb der Rechner-Komponente nach `<ErgebnisAktionen>` gerendert und rendert nur, wenn der `ergebnis`-State gefüllt ist.
- Smoke-Test-Script v2.1 existiert als Browser-Console-Script und sollte nach jedem Deploy über die betroffenen Routen laufen.

## Häufige Fehler vermeiden
- URLs ohne www in Sitemap/Canonical
- CHECK24-Links auf check24.de statt check24.net
- Fehlender "Fix erklärt" Button (AiExplain-Komponente)
- SEO-Text unter 600 Wörter
- FAQ unter 5 Fragen
- Schema.org vergessen (WebApplication + FAQPage + BreadcrumbList)
- `metaDescription` > 155 Zeichen
- Auszeichnung in Texten, die die Seite als reinen Text ausgibt: `**fett**`, `[Text](/pfad)`, `<strong>` und `&ldquo;` stehen dann wörtlich da, bei einer FAQ auch im Schema. HTML nimmt nur `html` im Baustein `text`, Markdown-Links nur `einleitung` einer Kategorie; FAQ, `fazit`, Tabellen, Kacheln, Checklisten und Infoboxen sind reiner Text (zehn Seiten bis 12/2026; Prüfskript `verify-klartext`)
- Beträge auf den Gehaltsseiten (`app/finanzen/…-euro-brutto-netto`) tippen statt rechnen, Monats- und Jahresverdienste vergleichen oder Gehälter je Beruf ohne Quelle nennen — Beträge aus `gehaltsseite.ts`, Vergleichswerte mit Quelle aus `verdienststatistik.ts` (sechs Seiten bis 12/2026; Prüfskript `verify-gehaltsseiten`)
- Nach falscher Datei suchen: Rechner-Metadaten liegen in `lib/rechner-config/<kategorie>.ts`, nicht in `app/<kategorie>/<rechner>/page.tsx`.
- Custom-Toggle-Buttons statt `<RadioToggleGroup>`
- Custom-Button-Tabs statt `<TabGroup>`
- Selects ohne sichtbares `<label>`
- Feste `id` in einer Liste aus `.map(…)` — ab zwei Einträgen steht sie doppelt auf der Seite, und die zweite Beschriftung führt ins erste Feld; `id` je Zeile bilden (Energiekosten- und Abi-Rechner bis 12/2026; Prüfskript `verify-barrierefreiheit`, Regel 10)
- Dieselbe feste `id` zweimal in einer Datei, etwa nach dem Kopieren eines Feldes — die Beschriftung gehört dann zum falschen Feld (Brutto-Netto-Rechner bis 12/2026; Prüfskript `verify-barrierefreiheit`, Regel 11)
- Steuern und Sozialabgaben zusammen „Steuerbelastung“ nennen — richtig ist „Abzüge“. Bei zwei Jobs zählen für den Übergangsbereich und die Beitragsbemessungsgrenze beide zusammen (§ 20 Abs. 2, § 22 Abs. 2 SGB IV; Nebenjob-Rechner bis 12/2026, Prüfskript `verify-nebenjob`)
- Eingabe im Rechenweg gerundet zeigen („22 kWh × 0,65 € = 13,98 €“ bei 21,5 kWh) — `formatEingabe` aus `lib/zahlenformat.ts` nehmen, nicht den eigenen `fmt0`; das gilt auch für Eingaben mit Maßeinheit in Beschriftungen („Max. Kaltmiete (73 m²)“ bei 72,5 m²) (Prüfskript `verify-rechenweg`)
- Zahleneingaben selbst lesen (`parseFloat(x.replace(',', '.'))`, `parseInt(x)`, `Number(x)`): „1.500“ wird 1,5 oder 1, „27,5“ wird 27. Zahlenfelder sind `<NummerEingabe>` mit Text im Zustand, nie mit der Zahl (sonst wird aus „9,99“ beim Tippen 999), gelesen mit `parseDeutscheZahl`, ganze Zahlen mit `parseGanzeZahl`, freie Textfelder mit `leseZahl`; was sich nicht lesen lässt, nennt der Rechner (Prüfskript `verify-zahleneingaben`)
- `<label>` ohne `htmlFor` oder Eingabefeld ohne `id` — ein Platzhalter wie „z. B. 75“ ist keine Beschriftung, auch wenn axe ihn als Namen gelten lässt (Welle 201; Prüfskript `verify-barrierefreiheit`)
- `text-gray-400` oder `text-gray-500` als Sekundärtextfarbe auf weißem Grund (seit Welle 188 auch `-500`; Prüfskript `verify-textfarben`)
- Ergebnis-Updates ohne aria-live-Region
- Erklärtext, FAQ, Disclaimer oder andere Crawler-relevante Text-Sektionen in client-only Lazy-Wrappern (`<LazySection>`, `IntersectionObserver`-gated Render) — bei SSR liefern solche Wrapper nur einen leeren Placeholder, AdSense-Crawler bewertet die Seite als „thin content" (Lehre 25 / Vorfall 27.04.2026, Sprint 154+155+156)
- `new Date()` auf Modul-Ebene in `'use client'`-Components für Year-Dropdowns o. Ä. — Hydration-Mismatch-Risiko, statische Range bevorzugen (Lehre 24)
- **Gerade ASCII-Quotes `"`/`'` als sichtbarer JSX-Text** in `components/rechner/*.tsx` — die ESLint-Regel `react/no-unescaped-entities` bricht den Vercel-Build, läuft aber NICHT bei `tsc --noEmit`. Seit Welle 155 (Next.js 16) lintet `next build` nicht mehr; die Regel greift über `npm run lint` am Ende der `prebuild`-Kette, also bei jedem `npm run build` lokal wie auf Vercel (vorher nur in der Lint-Phase von `next build`, Vorfall: lokal grün, Vercel rot). Immer typografische Anführungszeichen („…", ') im sichtbaren Text. Attribut-Strings (`className="…"`) und `{}`-Ausdrücke sind exempt. Prüf-Grep vor Push: `grep -nE '>[^<{]*"[^<]*<' components/rechner/<Datei>.tsx`. JSX-Analog zur Backtick-Falle (Lehre 17, nur Config-Template-Literals). Vorfall 19.06.2026: internetgeschwindigkeit-rechner (L-W19.JSX, Memory `feedback_jsx_unescaped_quotes.md`).

## Accessibility (WCAG 2.1 AA)

rechenfix orientiert sich an WCAG 2.1 AA. Gemessen wird mit axe-core über alle Seiten der Sitemap, Desktop hell und dunkel und Handy; zuletzt am 26.11.2026 (Messung 8, Grundlage des Textes von `/barrierefreiheit`) live auf 258 Seiten kein Verstoß gegen die Regeln der Stufen A und AA und bei 320, 360 und 375 px keine Seite zu breit (Messbericht `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md`). Lighthouse ist kein Maßstab mehr: Die Stichprobe vom April 2026 mit 100/100 übersah unbeschriftete Felder und Links, die nur an der Farbe zu erkennen waren.

### Farb-Regeln
- Text auf weiß: min. `text-gray-600`, NIE `-500`, `-400` oder `-300` — auch nicht für kleine Zusatz- und Hinweiszeilen (`-500` hat auf `bg-gray-100` nur 4,2:1). Immer mit Dark-Variante, meist `text-gray-600 dark:text-gray-400`. Ausnahme: rein dekorative Zeichen (Trennpunkt, Pfeil, Stern); die zulässigen stehen in `scripts/verify-textfarben.ts`. SVG-Grafiken: grauer Text nur mit `fill="#9ca3af"`, `app/globals.css` macht ihn im hellen Modus zu gray-600 (Welle 188).
- Flächen mit weißem Text (Buttons, Plaketten, Balken): `bg-red-600`, `bg-blue-600`, `bg-primary-500`; bei Grün, Orange, Amber, Gelb und Teal erst `-700` (`bg-green-700`, `bg-orange-700`, `bg-amber-700`/`bg-accent-700`, `bg-yellow-700`, `bg-teal-700`), die `-600`-Stufen haben mit Weiß nur 2,9–3,7:1 (Welle 188)
- Farbige Beträge und Hinweise: `text-red-700`, `text-green-700`, `text-orange-700`, `text-amber-700`, `text-yellow-800` (die `-600`-Stufen fallen auf Weiß oder auf ihrer eigenen `-50`-Tönung unter 4,5:1); keine Deckkraft-Varianten wie `text-amber-700/70` für Text
- Dark Mode: jede helle Textfarbe mit `dark:`-Variante; Grau mindestens `dark:text-gray-400`, auf `dark:bg-gray-700` und dunkel getönten Karten (`dark:bg-gray-600/50`, `dark:bg-*-500/20`) `dark:text-gray-300`; nie `dark:text-gray-500`/`-600`; Rot `dark:text-red-300`, Primär `dark:text-primary-400`. Komponenten ohne Dark-Varianten (z. B. `GefrierdauerRechner`) bleiben ganz hell, dort keine `dark:text-` ergänzen
- Gegenprobe: axe-Regel `color-contrast` über alle Seiten, hell und dunkel; Ergebnis Welle 188: 0 Verstöße

### A11y-Komponenten
- `<RadioToggleGroup>` (`components/ui/RadioToggleGroup.tsx`) — Werte-Auswahl mit 2–4 Optionen (native Radio-Inputs + Fieldset/Legend)
- `<TabGroup>` (`components/ui/TabGroup.tsx`) — Panel-Umschaltung (WAI-ARIA Tabs Pattern mit Roving Tabindex)
- Skip-Link im Root-Layout (`app/layout.tsx`, `href="#main-content"`)
- aria-live-Ergebnis-Pattern in `ErgebnisAktionen` (debounced, 750 ms)
- `<AiExplain>` Disclosure: `aria-expanded`, `aria-controls`, Fokus-Lenkung auf Panel + zurück zum Button

### Formularfelder, Schalter, Links, Tabellen (seit Welle 201, ergänzt in Welle 202)
- Jedes Eingabefeld (`NummerEingabe`, `input`, `select`, `textarea`) ist programmatisch beschriftet: sichtbares `<label htmlFor="…">` und dieselbe `id` am Feld, Schema `<rechner>-<feld>` (z. B. `bmi-gewicht`). Felder ohne eigenes Label — Zeilen in Listen, Felder unter Schnellwahl-Knöpfen, Freitextfelder — bekommen `aria-label`; Felder unter einer Schritt-Überschrift (`<h2><span>1</span> Titel</h2>`) `aria-label` mit deren Text. `NummerEingabe` reicht `id`, `aria-label` und `aria-labelledby` an das `<input>` durch.
- Komponenten, die mehrfach auf einer Seite stehen können oder in `.map()` rendern, nehmen `useId()` oder eine `aria-label` je Zeile, nie eine feste `id`.
- Schalter (runder Knopf mit Kreis): `type="button" role="switch" aria-checked={zustand} aria-label="…"`. Für Werte-Auswahl weiter `<RadioToggleGroup>`.
- Links im Fließtext: `text-primary-600 dark:text-primary-400 underline underline-offset-2`. Nie nur die Farbe (WCAG 1.4.1; axe `link-in-text-block`: Kontrast zum Text 1,53 : 1 hell, 1,72 : 1 dunkel). In Textbausteinen der Configs (`typ: 'text'`) setzt der `ContentBlockRenderer` diese Klassen für jedes `<a href>`; dort keine eigene Klasse schreiben. Vor dem E-Auto-oder-Verbrenner-Rechner fehlten sie: 266 Verweise auf andere Rechner sahen aus wie Fließtext, und axe meldet einen Link ganz ohne Auszeichnung nicht.
- Waagerecht scrollbare Bereiche: `<div className="overflow-x-auto" tabIndex={0} role="region" aria-label="…">` (WCAG 2.1.1). In der Handyansicht (390 px) scrollen fast alle Tabellen.
- Der Name eines scrollbaren Bereichs sagt, was er zeigt (meist die Überschrift darüber), nie nur „Tabelle“, und kommt auf einer Seite nur einmal vor. Steht dieselbe Tabelle als Baustein in der Config und in der Rechner-Komponente, heißt die in der Komponente „Rechner: …“ (axe `landmark-unique`, Welle 202).
- Tabellenkopf nie leer: Über einer Spalte mit Zeilenbeschriftungen steht `<th><span className="sr-only">Posten</span></th>` o. Ä. (axe `empty-table-header`).
- Genau ein `<main>`, im Root-Layout. Seiten nutzen `div`, `article` oder `section`. Kästen im Fließtext (`KarstenSagt`) sind `<div role="note">`, kein `<aside>`: Ein `<aside>` in `<main>` ist eine eigene Landmarke (axe `landmark-*`, Welle 202).
- Tasten-Raster wie im wissenschaftlichen Taschenrechner: native `<button type="button">`; ein globaler `keydown`-Handler lässt Enter und Leertaste auf einem fokussierten Knopf durch (sonst rechnet Enter, statt die Taste auszulösen); Tasten mit Zeichen als Beschriftung (√, ÷, ←) tragen `aria-label` mit gesprochenem Namen; das Ergebnis steht in einer `aria-live`-Region.
- Gegenprobe: `npx tsx scripts/verify-barrierefreiheit.ts` (läuft in `verify:alle`) und axe über alle Seiten der Sitemap mit den Regeln der WCAG 2.1 A/AA und `best-practice`, hell, dunkel und Handy: `node scripts/messung-barrierefreiheit.mjs` (seit Welle 204; live, mit Tastaturprobe des Taschenrechners, Rückgabewert 0 = kein Verstoß); Messbericht `docs/audit-arbeitspapiere/barrierefreiheit-axe-2026-11.md`.
- Umbruch bei 320 px (WCAG 1.4.10, prüft axe nicht): `node scripts/messung-seitenbreite.mjs` (seit Welle 212) misst jede Seite der Sitemap bei 320, 360 und 375 px; zu breit ist eine Seite, deren `scrollWidth` die Fensterbreite übersteigt, dazu zählt Text, der rechts über den Rand ragt, ohne in einem eigenen Scrollbereich zu liegen. Rückgabewert 0 = keine Abweichung; live seit Welle 211 auf allen 258 Seiten 0. Gemessen wird der Zustand nach dem Laden; was erst nach einer Eingabe erscheint, prüft die Funktionsprobe der Welle.

### Headings
H1 → H2 → H3 ohne Sprünge. Section-Titel sind H2, nicht H3. Die Baustein-Titel im `ContentBlockRenderer` sind h2 (bis Welle 202 h3: Sprung von h1 auf h3 auf 80 Seiten). Gegenprobe axe `heading-order`.

### Vor Deploy
`verify:alle` grün (enthält `verify-barrierefreiheit`). Neue Seite, neuer Baustein-Typ oder neue Komponente: axe-Messung dieser Seite mit WCAG 2.1 A/AA und `best-practice`, hell, dunkel und Handy, ohne Verstoß — `node scripts/messung-barrierefreiheit.mjs --basis http://localhost:3000 --pfad /neue-seite` gegen `npm run start`, Rückgabewert 0, und ebenso `node scripts/messung-seitenbreite.mjs --basis http://localhost:3000 --pfad /neue-seite`. Beide Skripte brauchen Playwright, das bewusst nicht in package.json steht; wie man es ohne Änderung an package.json bekommt, steht im Kopf der Skripte.

### Barrierefreiheitserklärung
`/barrierefreiheit` wird gepflegt. Bei strukturellen A11y-Änderungen prüfen, ob Inhalte aktualisiert werden müssen. Das Stand-Datum ist der Tag der Messung über die ganze Sitemap, auf die sich der Text stützt; ein Lauf, der den Text nur bestätigt, rückt es nicht (so Messung 7 vom 06.11.2026, Probelauf des Skripts). Zahlen im Text sind an diesen Tag gebunden („alle 258 Seiten, die die Sitemap am … enthielt“) und stehen im Messbericht. Jede Änderung als `recht:`-Commit mit Zeile in `docs/rechtstexte/aenderungshistorie.md`.

## SSOT-Patterns (bewährt, seit April-Audit 2026)

Wiederkehrende Muster, die bei neuen oder zu refactorenden Rechnern als Kopiervorlage dienen:

### Splittingtarif-Toggle
Wenn ein Rechner Nutzer mit möglicher Zusammenveranlagung erreicht (GF, Freiberufler, Arbeitnehmer):
- State `splitting: boolean`, Default `false` (Grundtarif)
- UI: Radio-Buttons "Ledig / getrennt veranlagt" vs. "Verheiratet, Zusammenveranlagung"
- ESt: `splitting ? 2 * berechneEStGrund(zvE / 2, 2026) : berechneEStGrund(zvE, 2026)`
- Soli: `berechneSoli(est, splitting, 2026)` — der zweite Parameter greift die Splittingtarif-Freigrenze 40.700 € ab

Referenz-Implementation: [components/rechner/GmbhGfRechner.tsx](components/rechner/GmbhGfRechner.tsx) (seit Prompt 99b)

### Bundesland-Dropdown für KiSt und Pflegeversicherung
**Sachsen (seit Dezember 2026):** Beschäftigte zahlen dort 0,5 Prozentpunkte mehr zur Pflegeversicherung (§ 58 Abs. 3 SGB XI). Jeder Rechner mit Netto oder Lohnsteuer reicht das gewählte Bundesland an die Lib durch (`berechneBruttoNetto({ bundesland })`, `berechneArbeitgeberSvMonat(…, bundesland)`, `VorsorgeParams.pvSachsen`), zeigt die Auswahl auch ohne Kirchensteuer und darunter `<SachsenHinweis bundesland={…} />`. Nie `bundesland: ''` übergeben, wenn es eine Auswahl gibt. Prüfung: `scripts/verify-sachsen.ts`.

Jeder Rechner mit KiSt-Anzeige braucht Bundesland-Input:
- State `bundesland: Bundesland`, Default `'Nordrhein-Westfalen'`
- 16-Länder-Dropdown, erscheint konditional nur wenn Kirche=Ja
- `berechneKirchensteuerByBundesland(est, bundesland)` ersetzt hartkodierte `est * 0.09`
- Label-Dynamisierung: `Ja (${kistSatzProzent} %)` statt fix "Ja (9 %)"

Referenz-Implementation: [components/rechner/GmbhGfRechner.tsx](components/rechner/GmbhGfRechner.tsx), [components/rechner/SteuerprogressionsRechner.tsx](components/rechner/SteuerprogressionsRechner.tsx)

### Differenz-Methode für Steuer-/Soli-Ersparnis
Bei Rechnern, die Steuerersparnis durch Absetzungen prognostizieren (Spenden, Werbungskosten, Altersvorsorge):
- **Nicht:** `steuerersparnisSoli = estErsparnis * 0.055` (ignoriert Freigrenze, überschätzt an der Schwelle)
- **Sondern:** `soliVoll = berechneSoli(estVoll, ...) - soliNachAbzug = berechneSoli(estNachAbzug, ...)`
- Funktioniert analog für KiSt: `berechneKirchensteuerByBundesland(estVoll, bundesland) - berechneKirchensteuerByBundesland(estNachAbzug, bundesland)`

Referenz-Implementation: [lib/berechnungen/spenden.ts](lib/berechnungen/spenden.ts) (seit Prompt 100)

### Berechnungs-interne Helfer in `_helpers.ts`
Helfer, die nur innerhalb der `lib/berechnungen/`-Schicht benötigt werden (Rundungen, kalendarische Durchschnitte, Formel-Bausteine) wandern in [lib/berechnungen/_helpers.ts](lib/berechnungen/_helpers.ts). Der Unterstrich-Prefix signalisiert: privates Modul, keine direkten Imports aus Rechner-Komponenten. Die Datei enthält `rundeTeilurlaub` (§ 5 Abs. 2 BUrlG, nur Teilurlaub im Eintritts- oder Austrittsjahr) und `urlaubstageGenau` (alle anderen Urlaubstage: Bruchteile bleiben stehen, BAG 9 AZR 200/17 und 9 AZR 578/17; bis Dezember 2026 rundete `rundeBuRlGKonform` beides auf), `WOCHEN_PRO_MONAT` (52/12), seit Welle 196 `VOLLZEIT_WOCHENSTUNDEN` (40) und `VOLLZEIT_STUNDEN_MONAT` (40 × 52 ÷ 12 = 173,33). rechenfix rechnet Monatsstunden mit 52 ÷ 12 wie § 8 Abs. 1a SGB IV und der BMAS-Mindestlohnrechner; nie mit 160 (4 × 40), das nur für einen Februar ohne Schalttag stimmt. Kalendergenaue Werte (4,348 Wochen = 173,92 Stunden, 2026 genau 174) nur als ausdrücklich benannten Vergleich nennen, nie als Rechengrundlage (Welle 197); `scripts/verify-monatsstunden.ts` sucht nach den alten Mustern. Rechner-Komponenten importieren über die jeweilige Domain-Lib (z. B. `teilzeit.ts`, `urlaubstage.ts`, `stundenlohn.ts`, für die Vollzeit-Konstanten `mindestlohn.ts`).

### Underscore-Lib-Helper-Konvention (A-07, Welle 4 M0)
**Underscore-Prefix-Konvention für Lib-Helper.** Lib-Files unter `lib/berechnungen/` mit `_`-Prefix (z. B. `_helpers.ts`, `_lohnsteuer-pap-2026.ts`) sind nicht-zu-verifizierende Helper — Utility-Funktionen, Konstanten-Tabellen, intern verwendete PAP-Programme ohne eigene Berechnungslogik. Welle-4-Coverage-Bilanz und künftige Inventur-Sweeps filtern sie über [scripts/welle4-overrides.ts](scripts/welle4-overrides.ts) (Funktion `isUnderscoreLibHelper`) aus dem Verify-Scope aus. Konvention etabliert in Welle 4 M0 (03.05.2026).

### Individuelle Pauschalen als Eingabefeld
Pauschal-Werte mit hoher individueller Variation (PKV-Beitrag, Nebenjob-Netto) sollten als Eingabefeld realisiert werden:
- State mit realistischem Default (z. B. `'650'` für PKV)
- Hint-Text zur Bandbreite
- Min/Max plausibel, step passend

Referenz-Implementation: PKV-Beitrag in [components/rechner/GmbhGfRechner.tsx](components/rechner/GmbhGfRechner.tsx) (seit Prompt 99c)

## UI-Regeln für Rechner-Kacheln (Prompt 96/96a)

- **Keine `transform`/`scale`/`translate`-Hover-Effekte auf Karten-artigen Elementen.** Der Browser promotet transformierte Elemente auf eine Compositor-Ebene und rendert Text dort mit Subpixel-Antialiasing → sichtbarer Text-Blur während der Transition. Auch `translateY(-2px)` ist betroffen.
- **Nur Shadow-Animation für Elevation-Effekte.** Der "Anheben"-Eindruck entsteht allein durch einen verstärkten Schatten — das Auge liest größeren Schatten als "höher schwebend", ohne dass sich Pixel bewegen müssen.
- Hover-Effekte müssen `:focus-visible` mit abdecken (Tastatur-A11y).
- Die zentrale `.card`-Utility-Klasse in `app/globals.css` ist die Referenz-Implementierung: transition nur auf `box-shadow` + `border-color`, identischer Effekt für `:hover` und `:focus-visible`.
- `prefers-reduced-motion: reduce` nicht mehr nötig, sobald kein Transform beteiligt ist (Schatten sind kein Bewegungsreiz).

## Zentrale Libs (SSOT)

Alle jahresabhängigen und gesetzlich definierten Werte liegen in `lib/berechnungen/`. Rechner, Komponenten und Config-Dateien MÜSSEN von dort importieren — niemals Werte lokal hartcodieren, wenn eine zentrale Konstante existiert.

| Lib | Zweck | Wichtigste Exports |
|---|---|---|
| `einkommensteuer.ts` | § 32a EStG 2024/2025/2026, Soli-Freigrenzen | `berechneEStGrund(zvE, jahr)`, `PARAMS[jahr]` |
| `lohnsteuer.ts` | Delegate-Wrapper auf Voll-PAP; `berechneVorsorgepauschale2026` (§ 39b Abs. 4 EStG) bleibt als Export | `berechneLohnsteuerJahr(brutto, steuerklasse, jahr, vorsorge?)`, `berechneLohnsteuer(...)`, `berechneVorsorgepauschale2026` |
| `_lohnsteuer-pap-2026.ts` **(neu, Prompt 118)** | Voll-PAP § 39b EStG via 1:1-Port des offiziellen ITZBund-XML-Pseudocodes. BigDecimal via `decimal.js`. Δ=0 € an allen 20 BMF-Stützpunkten. | `LohnsteuerPAP2026` (Klasse), `berechneLohnsteuerPAP2026(params)` |
| `brutto-netto.ts` | BBG KV/PV/RV, Gesamtberechnung Netto. Privat Versicherte: volle Beiträge übergeben, die Lib zieht den Arbeitgeberzuschuss ab (`kvPrivatBeitrag`, `pflegePrivatBeitrag`, `privatBasisbeitrag`); Beamte `status: 'beamte'`; kein Kinderlosenzuschlag für unter 23-Jährige und Eltern erwachsener Kinder: `ohneKinderlosenzuschlag` | `BBG_KV_MONAT`, `BBG_RV_MONAT`, `berechneBruttoNetto(...)`, `arbeitgeberzuschussPrivat(...)` |
| `sv-parameter.ts` | GKV-Zusatzbeitrag Ø, JAEG | `KV_ZUSATZBEITRAG_AN_DURCHSCHNITT_2026`, `JAEG_2026_JAHR`, `JAEG_2026_MONAT` |
| `kindergeld.ts` | Kindergeld + Günstigerprüfung | `KINDERGELD_2026`, `berechneKindergeld(...)` |
| `duesseldorfer-tabelle.ts` | Unterhalt, Mindestbedarf DT 2026 | Mindestbedarfsätze, `KINDERGELD_2026`, `KINDERGELD_HAELFTIG_2026` |
| `pflegeversicherung.ts` | PV-Kinderabschlag SGB XI § 55 | Staffel 1,55 / 1,30 / 1,05 / 0,80 % |
| `mindestlohn.ts` **(neu, 04/2026)** | § 1 MiLoG mit Stichtag-Switch | `MINDESTLOHN`, `getAktuellerMindestlohn(stichtag)`, `MINIJOB_GRENZE_MONAT` |
| `rente.ts` **(erweitert, 04/2026)** | Aktueller Rentenwert § 68 SGB VI | `RENTENWERT`, `getAktuellerRentenwert(stichtag)` |
| `pfaendung.ts` **(erweitert, 04/2026)** | § 850c ZPO mit Stichtag-Switch | `getAktuellePfaendungsParameter(stichtag)`, `PFAENDUNG_2025`, `PFAENDUNG_2026` |
| `minijob.ts`, `midijob.ts` | Geringfügigkeitsgrenze, Übergangsbereich, Umlagen, Rentenpunkte im Minijob (§§ 70, 76b SGB VI). Die Texte des Minijob-Rechners (Block `minijob-rechner` in `finanzen.ts`) nehmen Beträge und Jahr aus der Lib zum `SV_RECHENSTAND` | aus `mindestlohn.ts` abgeleitet, `getMinijobUmlagenProzent(...)` |
| `kurzarbeitergeld.ts` **(neu, Welle 168)** | §§ 105, 106, 153 SGB III: pauschaliertes Netto (20 % SV-Pauschale, Lohnsteuer, Soli, keine Kirchensteuer, Entgelte auf 20 € gerundet), echtes Netto über `berechneBruttoNetto` mit `regelEntgeltMonat` = Soll-Entgelt | `berechneKurzarbeitergeld(...)`, `pauschaliertesNettoKug(entgelt, sk)`, `rundeKugEntgelt`, `KUG_SV_PAUSCHALE` |
| `midijob-uebergang.ts` **(neu, Prompt 115a)** | § 20 Abs. 2a SGB IV BE-Formel Midijob | `berechneBemessungsgrundlageAN`, `MIDIJOB_OBERGRENZE_MONAT`, `FAKTOR_F_2026`, `getMidijobUntergrenze` |
| `steuerprogression.ts` | Grenz-/Durchschnittssteuersatz | nutzt `einkommensteuer.ts` |
| `kfz-steuer.ts`, `balkon-solar.ts`, `waermepumpe.ts` | Domänen-spezifisch | |
| `kfz-steuer-parameter.ts` **(neu, Prompt 131, Welle 2 Stufe 1)** | SSOT KraftStG: § 9 Abs. 1 Nr. 2c CO₂-Staffel + § 3d Elektro-Befreiung | `CO2_STAFFEL_KRAFTSTG_9_NR2C` (7-stufig progressiv 2,00/2,20/2,50/2,90/3,40/4,00 €/g), `ELEKTRO_BEFREIUNG`, `berechneCO2Komponente`, `berechneElektroBefreiungsende`, `SOCKEL_PRO_100CCM` |
| `eauto-foerderung.ts` **(neu, 22.12.2026)** | E-Auto-Förderung für Privatpersonen nach der Förderrichtlinie des BMUKN vom 19.05.2026: Beträge je Einkommensstufe und Kinderzahl (Nr. 6), Einkommensgrenze (Nr. 4), Bedingung für Plug-in-Hybride (Nr. 3), Zulassungszeiträume, Antragsfrist und Mindesthaltedauer. Konsumiert vom `eauto-foerderung-rechner` und vom `eauto-verbrenner-rechner` (Beträge nach Stufe und Kinderzahl). Prüfskript `scripts/verify-eauto-foerderung.ts`. | `EAUTO_FOERDER_STUFEN`, `eautoEinkommensgrenze`, `eautoFoerderBetrag`, `berechneEautoFoerderung`, `EAUTO_PHEV_ZULASSUNG_BIS` |
| `eauto-verbrenner.ts` **(neu, 23.12.2026)** | Kosten eines E-Autos und eines Verbrenners über die Haltedauer, Gleichstand in km pro Jahr und beim Kaufpreis; Startwerte mit Herkunft. Jeder Posten auf volle Euro gerundet, Summe aus den gerundeten Posten. Konsumiert vom `eauto-verbrenner-rechner`. Prüfskript `scripts/verify-eauto-verbrenner.ts`. | `berechneEautoVerbrenner`, `evStandardEingabe`, `EV_STANDARD`, `gleichstandText`, `restwertRichtwert` |
| `wertverlust-auto.ts` **(neu, 23.12.2026)** | Wertverlust von Pkw nach Alter, drei Typen, an DAT-Restwerten abgeglichen. Konsumiert vom `wertverlust-auto-rechner`, vom `eauto-verbrenner-rechner` und von `autokosten.ts` (nach Antrieb und Alter). Prüfskripte `verify-eauto-verbrenner.ts` und `verify-autokosten.ts`. | `WERTVERLUST_RATEN`, `restwertFaktor`, `restwertFaktorAbAlter`, `wertverlustRate` |
| `alltagsverbrauch.ts` **(neu, Dezember 2026)** | Mehrverbrauch von Verbrennern im Alltag gegenüber der Herstellerangabe (EU-Kommission, Zulassung 2022: Benziner +21,1 %, Diesel +17,1 %) samt Quellenangabe. Konsumiert von den Texten des `reichweiten-rechner` und des `spritkosten-rechner`; vorher standen dort drei verschiedene Werte ohne Quelle. Dazu `VERBRAUCH_EINFLUSS` (Klimaanlage, Dachbox, Fahrradträger, Wohnwagen, Tempo) und `AUTOBAHN_AUFSCHLAG` mit Quellen für den `spritkosten-rechner`, jährlicher Termin `autobahn-spritpreise`. |
| `mutterschutz.ts` → `schutzfristNachGeburt` | Letzter Tag der Schutzfrist nach der Geburt (§ 3 Abs. 2 MuSchG): acht oder zwölf Wochen, dazu bei jeder Geburt vor dem Termin die ausgefallenen Tage, höchstens 42. Konsumiert vom `mutterschutz-rechner` und vom `elternzeit-rechner`, dort zählt der Mutterschutz zu den 36 Monaten der Mutter (§ 15 Abs. 2 BEEG). |
| `elterngeld.ts` | Elterngeld nach §§ 2, 2a, 4 und 4a BEEG: Beträge, Monate, Einkommensgrenzen je Geburtstag, `berechneVergleich`. ElterngeldPlus wird wie Basiselterngeld gerechnet, halbiert ist nur die Obergrenze (bis 12/2026 halbierte die Lib den Betrag). Monate mit Mutterschaftsgeld zählen angefangen ganz (`monateMitMutterschaftsgeld`, Ende der Schutzfrist aus `mutterschutz.ts`). Die Beispiele auf der Seite kommen aus der Lib, `verify-elterngeld.ts` rechnet gegen das Familienportal. |
| `adac-autokosten.ts` **(neu, 24.12.2026)** | Vergleichswerte des ADAC, was ein Auto kostet: Neuwagen im Monat und je Kilometer (Autokostenübersicht, Ausgabe Herbst/Winter 2026), dazu ein Gebrauchtwagen ohne Wertverlust. Konsumiert vom `autokosten-rechner` und vom `reisekosten-rechner`. Keine Durchschnitte ohne Quelle daneben schreiben. Prüfskript `verify-autokosten.ts`; Termin `adac-autokosten-uebersicht`, halbjährlich. |
| `taxi.ts` | Taxitarife von sieben Großstädten nach den Verordnungen der Städte, je Stadt mit Phasen und Stichtag; beschlossene Tarife stehen schon vorher drin (Hamburg ab 01.02.2027, Köln ab 01.03.2027). Konsumiert vom `taxi-rechner`, auch von seinen Texten (Spannen, Stadt-Vergleich, Quellen in `auto.ts`). Pflege über den Termin `taxitarife` | `berechneTaxi(...)`, `getAktivePhase(...)`, `getNaechstePhase(...)`, `taxiSpannen(...)`, `TAXI_STAEDTE`, `TARIFE_STAND` |
| `strompreis.ts` **(neu, Prompt 147, Welle 2 Stufe 3 Wohnen)** | Strompreis-SSOT mit 4 Profilen: BDEW-Mittel, Festpreis-Neukundentarif, Worst-Case Grundversorgung, Wärmepumpen-Spezialtarif. Konsumiert von 8 Wohnen-Rechnern, heizkosten-Lib und autokosten-Lib. Stand und genauer BDEW-Wert stehen in `STROMPREIS_META`; Texte in `wohnen.ts` lesen sie von dort. `STROMSTEUER`: 2,05 ct/kWh, für 2027 befristet 0,1 ct (§ 16 Abs. 2 StromStG). | `STROMPREIS_2026` (durchschnitt_bdew=37, neukunden_festpreis=33, grundversorgung=40, waermepumpen_tarif=26 ct/kWh), `STROMMIX_CO2` (Umweltbundesamt), `STROMPREIS_META` (stand, durchschnittGenau, geprueft), `getStrompreis(profil?)`, `STROMWECHSEL_BNETZA` (Ersparnis durch einen Wechsel laut Bundesnetzagentur, 3.500 kWh) |
| `stromverbrauch.ts` **(neu, 25.12.2026)** | Verbrauch je Haushaltsgröße für Stromkosten- und Stromvergleich-Rechner und die KI-Anweisungen. Durchschnitt nach BDEW (Haushalte 2025), Wohnung und Haus aus derselben Studie. Für neue Werte Quellen nehmen, die eine Verwendung mit Quellenangabe erlauben. Keine eigenen Listen „n Personen = x kWh“ in Komponenten, Configs oder `route.ts`; `scripts/verify-stromverbrauch.ts` prüft das. | `HAUSHALTSVERBRAUCH` (durchschnitt, richtwert), `HAUSHALTSVERBRAUCH_ALLE`, `VERBRAUCHSANTEILE`, `VERBRAUCH_WOHNFORM`, `verbrauchFuerKi()` |
| `heizpreise.ts` **(neu, Dezember 2026)** | Heizen: Durchschnittspreise 2026 für Gas, Heizöl, Fernwärme, Pellets, Nachtspeicher- und Wärmepumpenstrom mit Quelle und letztem Stand, Nutzungsgrade, gemessene und geplante Jahresarbeitszahlen, Wartung, CO₂ je kWh, Verbrauch nach Baujahr, Angebotspreise für Wärmepumpen, CO₂-Preis. Konsumiert von `heizkosten.ts`, `waermepumpe.ts`, beiden Komponenten, ihren Texten in `wohnen.ts`, `route.ts` und dem KI-Rechner. Vergleiche zwischen Heizungen immer über `gleicheWaerme(...)`. Keine Heizpreise tippen. **Heizspiegel-Tabellen von co2online nicht übernehmen** (gewerbliche Nutzung nur mit Genehmigung). Prüfskript `verify-heizpreise.ts`; Termine `heizpreise-oel-pellets`, `heizpreise-monitoringbericht`, `heizdaten-kww`, `co2-preis-2028`. | `HEIZPREIS`, `HEIZPREIS_ZULETZT`, `preisHinweis(...)`, `NUTZUNGSGRAD`, `gleicheWaerme(...)`, `JAZ_GEMESSEN`, `JAZ_PLANUNG`, `wartungJahr(...)`, `CO2_JE_KWH`, `VERBRAUCH_BAUJAHR`, `WP_ANGEBOTE`, `HEIZ_QUELLEN` |
| `gehaltsseite.ts` **(neu, Dezember 2026)** | Rechnungen der Gehaltsseiten: `gehalt()` (Netto wie im Brutto-Netto-Rechner, wahlweise mit Kind und in Sachsen), Miete und Rest in einer Stadt, Familie mit einem Gehalt, Wohngeld, zwei Gehälter 4/4 oder 3/5, Gehaltserhöhung, Teilzeit, Erwerbsfreibetrag (§ 11b SGB II), Betriebsrente, Altersvorsorgedepot, Mindestlohn-Wochenstunden |
| `verdienststatistik.ts` **(neu, Dezember 2026)** | Vergleichswerte mit Quelle und Stand: Verteilung der Bruttomonatsverdienste (Destatis), Verdienste je Beruf (Entgeltatlas), Angebotsmieten der 14 größten Großstädte (BBSR), Nebenkosten (Mieterbund), Konsumausgaben (Destatis). Termin `gehaltsseiten-vergleichswerte` |
| `umzugskosten.ts` **(neu geschrieben, Dezember 2026)** | Umzugsfirma als Spanne (Grundpreis, m², km, Etagen ohne Aufzug), abgeglichen mit veröffentlichten Preisen; Selbstumzug mit Fahrzeug nach Fläche und Führerschein, Fuhren, Miettagen, Diesel aus `spritpreise-parameter.ts` und Lkw-Maut. Dazu die Pauschale für sonstige Umzugsauslagen (§ 10 BUKG), Nachsendeauftrag, Kfz-Ummeldung, Haftung nach § 451e HGB. Konsumiert vom `umzugskosten-rechner`, auch von seinen Texten in `alltag.ts`. Keine Umzugspreise in Komponente oder Config tippen. Prüfskript `verify-umzugskosten.ts`, Termine `umzugspreise` und `umzugspauschale`. | `berechneUmzugskosten(...)`, `FIRMA_PREISE`, `ZUSATZ_PREISE`, `UMZUG_FAHRZEUGE`, `SELBST_PREISE`, `MAUT_JE_KM`, `UMZUGSPAUSCHALE`, `NACHSENDEAUFTRAG`, `UMZUG_VERGLEICH` |
| `steuererstattung.ts` **(Grenzen seit 25.12.2026)** | `STEUERERMAESSIGUNG_35A` (§ 35a EStG): 20 % der Arbeitskosten, **getrennte** Höchstbeträge für haushaltsnahe Dienstleistungen (4.000 €), Handwerker (1.200 €) und Minijob im Haushalt (510 €). Gewerkschaftsbeiträge zählen seit 2026 **neben** dem Arbeitnehmer-Pauschbetrag (§ 9a Satz 3 EStG). Dazu `SPENDEN_HOECHSTSATZ` in `spenden.ts` (§ 10b EStG) und `PENDLERPAUSCHALE_MAX_OHNE_AUTO` in `pendlerpauschale.ts` (§ 9 EStG). Texte lesen die Beträge von dort | `STEUERERMAESSIGUNG_35A`, `STEUERERSTATTUNG_DURCHSCHNITT`, `berechneSteuererstattung(...)` |
| `eeg-einspeiseverguetung.ts` **(Prompt 147, Neuordnung Dezember 2026)** | Einspeisevergütung nach dem Tag der Inbetriebnahme. Ab 01.01.2027 EEG 2027 (`EEG_2027`): 7,0 ct/kWh für Dachanlagen unter 20 kWp, darüber keine feste Vergütung (anzulegender Wert 6,2 ct in der Direktvermarktung). Bis 31.12.2026 EEG 2023 nach Leistungsstufen, zuletzt 7,70/12,22 ct bis 10 kWp. Offen: Genehmigung der EU-Kommission (Termin `eeg-2027-genehmigung`), Absenkung ab 01.08.2027 (Termin `eeg-2027-absenkung`). | `getMischVerguetung(kwp, modus, stichtag)`, `EEG_2027`, `istEeg2027(stichtag)`; `getEegSatz(stichtag)` nur für Stichtage bis 31.12.2026, wirft danach |
| `beg-foerderung.ts` **(neu, Prompt 147)** | KfW 458 Förderquoten Heizungstausch, Konditionen ab 21.07.2026: Grundförderung 30 %, Klimageschwindigkeit 16 %, Einkommen 40/30/10 % bis 30.000/40.000/50.000 € zvE, Cap 70 % oder 80 %, max. förderfähige Kosten 28.000 €/1. WE; Kürzung ab 01.02.2027 (Termin `beg-degression`) | `BEG_FOERDERUNG_2026`, `berechneBegFoerderquote(boni)`, `berechneBegZuschuss(invest, boni, wohneinheiten)`, `BEG_LAUTSTAERKE_HINWEIS_2026` |
| `vpi.ts` **(neu Prompt 147, erweitert Prompt 149b — Welle 2 Stufe 3 Arbeit)** | Verbraucherpreisindex Destatis Lange Reihe (Tabelle 61111-0001, Basisjahr 2020 = 100). Werte 1995–2025 + aktueller Monatsstand. Für § 1376 BGB Indexierung im Zugewinnausgleich-Rechner. | `VPI_AKTUELL`, `VPI_JAHRESDURCHSCHNITTE`, `getVpi(jahr)` (Fallback auf VPI_AKTUELL für laufendes Jahr, Throw bei Out-of-Range), **`indexiereVermoegen(betrag, jahrAnfang, jahrEnde)`** als § 1376 BGB-konformer Helper (BFH BFHE 217, 248) |
| `pv-ertragsmodell.ts` **(neu, Prompt 147c)** | Mertens-Faktoren für PV-Ertragsschätzung (Performance Ratio 0,85 nach VDI 6002 / IEC 61724 implizit im Basiswert eingebacken). 8 Ausrichtungs- × 5 Neigungsstufen. Konsumiert von photovoltaik- und dachflaechen-Rechner. | `PV_BASIS_ERTRAG_KWH_KWP = 850`, `AUSRICHTUNGS_FAKTOR` (Süd 1,00 / SO/SW 0,95 / Ost/West 0,85 / NO/NW 0,72 / Nord 0,65), `NEIGUNGS_FAKTOR` (0–15° 0,87 / 15–25° 0,94 / 25–35° 1,00 / 35–45° 0,97 / 45°+ 0,91), `berechnePvErtrag({kwp, ausrichtung, neigung})`, `berechneSpezifischenErtrag(ausrichtung, neigung)` |
| `feiertage.ts` **(neu, Prompt 152b, Welle 3)** | Deutsche gesetzliche Feiertage pro Jahr und Bundesland. Spencer-Variante der Gauß-Osterformel (gültig 1583–4099). Konsumiert von ArbeitstageRechner und freelancer-stundensatz. Modellierungs-Vereinfachungen (BY Mariä HF pauschal, kein Augsburger Friedensfest, Fronleichnam nur in 6 BL-weiten Ländern) im File-Header dokumentiert. | `berechneOstersonntag(jahr)`, `getFeiertage(jahr, bl)`, `istFeiertag(datum, bl)`, `anzahlFeiertage(jahr, bl, opts)`, `anzahlBundesweiterFeiertageMoBisFr(jahr)`, `Bundesland`, `Feiertag` |
| `bmi.ts` **(erweitert, Prompt 141)** | WHO-BMI-Kategorien + Alters-adjustierter Optimalbereich (NRC 1989) | `bmiKategorien` (SSOT seit 143, auch von SchwangerschaftGewichtRechner konsumiert), `getOptimalerBereich(alter)` (SSOT seit 143, auch von idealgewicht.ts konsumiert), `BMI_ADULT_MIN_AGE = 18` (Erwachsenen-Gating, Prompt 141) |
| `schwangerschaft.ts` **(neu, Prompt 143)** | Voll-Fusion aus früheren `geburtstermin.ts` + `ssw.ts` (beide gelöscht); Naegele-Regel + erweiterte Naegele für Zykluslänge ≠ 28; SSW-Berechnung; Trimester; Meilensteine | `parseDatum(s)` (zeitzonen-sicher mit `+'T00:00:00'`), `berechneGeburtstermin(eingabe)` (SSW ab LMP+Zyklus-Korrektur), `berechneSsw(eingabe)` (SSW ab reinem LMP, gynäkol. Standard), `defaultPeriodeDatum`, `defaultTerminDatum`, `Methode`, `SswMethode`, `Meilenstein` — Divergenz der SSW-Semantik bewusst erhalten |
| `kalorien.ts` **(erweitert, Prompt 141)** | Mifflin-St Jeor mit Eating-Disorder-Floor | `berechneKalorien(...)` mit `zielKalorien = Math.max(zielKalorienRoh, grundumsatz)` und neuem Flag `zielGeklammertAufGrundumsatz` |
| `erbschaftsteuer.ts` **(erweitert, Prompts 115c+116)** | § 19 ErbStG inkl. Abs. 3 Härtefall + § 14-Kumulation bei Vorschenkungen + § 13 Hausrat-FB | `berechneErbStMitHaertefall(stpflErwerb, klasse)`, `ERBST_TARIF_STUFEN`, `Steuerklasse`, `berechneErbschaftsteuer` (nutzt § 14 + Hausrat) |
| `schenkungssteuer.ts` | § 16 ErbStG persönliche Freibeträge, § 13 Hausrat-FB | `berechneSchenkungssteuer(...)` (importiert Härtefall aus `erbschaftsteuer.ts`) |
| `bafoeg-parameter.ts` **(neu, Prompt 121)** | SSOT für BAföG § 13/13a/14b/23/25/29/51 mit Stichtag-Switch-Skeleton (single-bucket `BAFOEG_AB_2024_08_01`, Platz für WS 2026/27) | `getAktuelleBafoegParameter(stichtag)`, `getAnrechnungsquote(geschwister, params)`, `BafoegParameter`, `BAFOEG_AB_2024_08_01` |
| `buergergeld-parameter.ts` **(neu, Prompt 121; H2 befüllt seit Prompt 129)** | SSOT für Bürgergeld/Grundsicherungsgeld § 20 ff. SGB II mit Stichtag-Switch H1/H2. H2-Bucket (ab 01.07.2026, 13. SGB II-ÄndG, BGBl. 2026 I Nr. 107 v. 16.04.2026) enthält Union-Type `VermoegenParameter` mit altersgestaffelter Schonvermögens-Staffel (5.000/10.000/12.500/20.000 € pro Person), Bezeichnung „Grundsicherungsgeld"; Regelsätze identisch zu H1. | `getAktuelleBuergergeldParameter(stichtag)`, `getSchonvermoegenProPerson(alterJahre, staffeln)`, `BuergergeldParameter`, `BUERGERGELD_2026_H1`, `BUERGERGELD_2026_H2` |
| `buergergeld.ts` **(erweitert, Prompt 121)** | Gesamtberechnung + Mehrbedarfe § 21 SGB II (alle 6 Tatbestände inkl. Alleinerziehend-Kombinations-Logik max(Nr.1/Nr.2) mit 60 %-Deckel) | `berechneBuergergeld(...)`, `berechneMehrbedarfe(eingabe, params)`, `MehrbedarfEingabe` |
| `wohngeld.ts` **(Explainer-Mode seit 120d)** | **Lib vorübergehend nicht voll-produktiv** — `/finanzen/wohngeld-rechner` läuft als Explainer-Seite. Bekannter Architektur-Bug bei §§ 14–16 WoGG Pro-Person-Behandlung (Refactoring Prompt 120c geplant für Juni 2026 gemeinsam mit Bürgergeld-Reform) | `HOECHSTBETRAEGE_WOGG_2026`, `ZUSCHLAG_PRO_PERSON_WOGG_2026` (für Explainer-Tabelle) |

**Verboten:** Eigene ESt-, LSt-, SV-, Kindergeld-, Pfändungs- oder Mindestlohn-Formeln in Komponenten oder Rechnern. Immer die zentrale Lib importieren. Diese Regel ergab sich aus Sprint 1 (April 2026) und wurde im Jahresaudit 2026 (Prompts 86–91) nochmal bestätigt, als in fünf Rechnern Formel-Duplikate mit 1–2 Jahre veralteten Werten gefunden wurden.

**Konkret verbotenes Muster (Prompt 115b2, April 2026):**

- Eigene Lohnsteuer-Formeln für Kl. V/VI — nur `berechneLohnsteuerJahr` aus `lohnsteuer.ts` verwenden. Die Kl. V/VI-Behandlung dort ist aktuell empirisch kalibriert (Lookup-Tabellen `LST_LOOKUP_V_2026` / `LST_LOOKUP_VI_2026`) mit Δ=0 an 20 BMF-Stützpunkten, ±5 € Toleranz dazwischen. Änderungen an den Lookup-Tabellen erfordern Re-Verifikation gegen bmf-steuerrechner.de an allen 20 Stützpunkten über [scripts/verify-lohnsteuer-vvi.ts](scripts/verify-lohnsteuer-vvi.ts). Voll-PAP-Implementation (§ 39b Abs. 2 Satz 7 EStG) bleibt offen als Wochenend-Refactor.

**Konkret verbotene Muster (Audit-Welle 1, Prompts 94–95):**

- Eigene ESt-/LSt-Tariftabellen (Zonen, Grundfreibetrag, Progressionsformeln) — immer `berechneEStGrund(zvE, jahr)` aus `einkommensteuer.ts`
- Eigene Soli-Berechnungen (insb. harte Schwellen wie `est > 20350 ? est * 0.055 : 0`) — immer `berechneSoli(est, splittingtarif, jahr)` mit Milderungszone
- Eigene Kirchensteuer-Logik — immer `berechneKirchensteuerByBundesland(est, bundesland)` (8 % BY/BW, 9 % sonst)
- Eigene Rentenwert-Konstanten wie `RENTENWERT_2026 = 40.79` — immer `getAktuellerRentenwert()` aus `rente.ts` mit Stichtag-Switch
- Eigene BBG-Werte (`const BBG_MONAT = 5812.5`) — immer `BBG_KV_MONAT` / `BBG_RV_MONAT` aus `brutto-netto.ts`
- Eigene Kinderfreibetrag-Werte — immer `KIFB_GESAMT_ZUSAMMEN_2026` (9.756 €) / `KIFB_GESAMT_EINZEL_2026` (4.878 €) aus `kindergeld.ts`
- Eigene Steuerklassen-Faktor-Arrays für Fünftelregelung o.ä. — **§ 34 EStG kennt keinen solchen Faktor.** Die Fünftelregelung wirkt auf zvE, die Steuerklasse spielt bei der ESt-Veranlagung keine Rolle. Bei verheiratet → Splittingtarif (`berechneEStGrund(zvE/2) × 2`), sonst Grundtarif. Mehr nicht.

Jede Verletzung dieser Regeln ist ein P1-Bug wie die im April 2026 gefundenen. Vor jedem Commit greppen:
```bash
grep -E "12348|17799|69878|40\.79|42\.52|9756|6828|2928|259|0\.38|5812\.50|8450|51944|13\.90" lib/berechnungen/<neue-lib>.ts
```
Treffer = Refactor auf zentrale Lib-Imports, bevor der PR aufmacht.

Zusätzlich bei ErbSt-/SchenkSt-nahen Rechnern: niemals `{ bis: 75000 / 300000 / 600000 ... }`-Tarif-Tabellen oder eigene Härtefall-Formeln (§ 19 Abs. 3 ErbStG) anlegen — stattdessen `ERBST_TARIF_STUFEN` und `berechneErbStMitHaertefall(stpflErwerb, klasse)` aus `erbschaftsteuer.ts` konsumieren. Die SchenkSt-Lib macht das seit Prompt 115c vor.

Die drei **Tarif-Rechner** (Brutto-Netto, Lohnsteuer, Einkommensteuer) sind eine Gruppe mit geteilter Berechnungslogik. Änderungen an zentralen Parametern wirken automatisch auf alle drei.

## Stichtag-Switch-Pattern

Für Werte, die sich unterjährig ändern (Rentenanpassung zum 01.07., Pfändungstabelle zum 01.07., Mindestlohn zum 01.01.), wird das folgende Pattern genutzt:

```ts
export const WERT_BIS_STICHTAG = 1234.56;
export const WERT_AB_STICHTAG  = 1345.67;

export function getAktuellerWert(stichtag: Date = new Date()): number {
  const switchDatum = new Date(2026, 6, 1); // 01.07.2026 (Monat 0-indexiert!)
  return stichtag >= switchDatum ? WERT_AB_STICHTAG : WERT_BIS_STICHTAG;
}

// Backwards-Compat: bestehende Konsumenten bekommen tagesaktuellen Wert
export const WERT = getAktuellerWert();
```

**Gründe für dieses Pattern:**
- Neuer Wert kann Wochen vor Inkrafttreten vorab eingepflegt werden (keine Jahreswechsel-Panik).
- Rechner kann über optionalen Stichtag-Parameter "Heute" vs. "Nach Switch" anzeigen.
- Unit-Tests möglich (Stichtag injizierbar).
- Kein "aktiver Bug seit X Monaten"-Szenario, weil der Switch deterministisch greift.

**Aktuell mit Stichtag-Switch:** `mindestlohn.ts` (01.01.2027), `rente.ts` (01.07.2026), `pfaendung.ts` (01.07.2026), `bafoeg-parameter.ts` (single-bucket, Skeleton für WS 2026/27), `buergergeld-parameter.ts` (H1/H2 zum 01.07.2026), `eeg-einspeiseverguetung.ts` (EEG 2023 bis 31.12.2026, EEG 2027 ab 01.01.2027; der Photovoltaik-Rechner fragt die Inbetriebnahme ab, statt das heutige Datum zu nehmen).

**Regel:** Bei jedem neuen unterjährigen Wechsel dieses Pattern anwenden — nicht einen nackten Kommentar "// TODO: Wert zum 01.07. ändern" hinterlegen.

### Kalenderdaten in Ortszeit (seit Welle 189)

Datumsfelder liefern `YYYY-MM-DD`. `new Date('2026-07-01')` ist UTC-Mitternacht, in Deutschland 01:00 bzw. 02:00 Uhr. Vergleiche mit lokaler Mitternacht (Stichtage `new Date(j, m, t)`, Kalenderzellen, der 15. und der Monatsletzte) kippen dann um einen Tag, und das nur in deutscher Zeit, nicht auf Vercel oder in der CI (UTC).

- Parsen nur mit `parseIsoLokal` aus `lib/datum-lokal.ts`, ausgeben mit `isoLokal`. Nie `toISOString()` für ein Kalenderdatum (Startwerte, Feldwerte, Vergleiche).
- Stichtage und `gueltigAb` als `new Date(j, m, t)`.
- Monate addieren mit `addMonateLokal` (Monatsende gekappt, § 188 Abs. 3 BGB), den letzten Tag einer Monatsfrist mit `fristEndeMonate` bestimmen. Nie `setMonth` auf einem Kalenderdatum: 31.05. + 1 Monat wird sonst der 01.07.
- Tage über den Kalender addieren (`new Date(j, m, t + n)`), nicht über `n × 86.400.000 ms`: über die Zeitumstellung landet das auf 23:00 Uhr des Vortags.
- Prüfskripte zu Datumsrechnern auch mit `TZ=Europe/Berlin` laufen lassen; neue Fälle gehören in `scripts/verify-datum-zeitzone.ts`, das die Zeitzone selbst setzt.
- Seit Welle 191 auch westlich von UTC: Dort ist `new Date('2026-07-01')` noch der 30.06. Kein `new Date('JJJJ-MM-TT')` im Seitencode (`lib/`, `components/`, `app/` ohne `app/api`), auch nicht für Konstanten und nicht in Prüfskripten als Eingabe; `verify-datum-zeitzone` sucht danach. Die CI (`.github/workflows/pruefskripte.yml`) rechnet `verify:alle` in `Europe/Berlin`, `UTC` und `America/New_York`.

### SSOT-Parameter-Lib-Muster (seit Prompt 121)

Parameter-Libs folgen einem einheitlichen Muster: **Typ-Interface + ein Bucket pro Stichtag + `getAktuelle…Parameter(stichtag)`-Getter**. Dieses Muster existiert für `mindestlohn.ts`, `rente.ts`, `pfaendung.ts`, `bafoeg-parameter.ts`, `buergergeld-parameter.ts`. Bei jedem neuen rechtsstands-abhängigen Parameter-Set wird das Muster angewendet.

```ts
export interface XxxParameter {
  regelsaetze: { alleinstehend: number; /* ... */ };
  freibetraege: { /* ... */ };
  quelle: string;
  gueltigAb: Date;
}

export const XXX_AB_YYYY_MM_DD: XxxParameter = { /* ... */ };

export function getAktuelleXxxParameter(stichtag: Date = new Date()): XxxParameter {
  const switchDatum = new Date(2026, 6, 1); // 01.07.2026
  return stichtag >= switchDatum ? XXX_AB_2026_07_01 : XXX_AB_2024_08_01;
}
```

**Import-Regel:** Rechner und andere Libs **importieren ausschließlich über den Getter** `getAktuelleXxxParameter()`, niemals direkt aus den Bucket-Konstanten. Damit bleibt der Stichtag-Switch deterministisch und testbar, und das Austauschen von Buckets erfordert keine Suche/Ersetzen im Repo.

## Aktueller Rechtsstand (Stand April 2026)

| Parameter | Wert | Stichtag nächste Änderung | Zentrale Lib | Rechtsgrundlage |
|---|---|---|---|---|
| Grundfreibetrag ESt | 12.348 € | vermutlich 01.01.2027 | `einkommensteuer.ts` (Konstante `GRUNDFREIBETRAG_2026` seit Prompt 101) | § 32a EStG |
| ESt-Zonengrenzen | 17.799 / 69.878 / 277.826 € | 01.01.2027 | `einkommensteuer.ts` | § 32a EStG |
| Soli-Freigrenze Grundtarif | 20.350 € | offen | `einkommensteuer.ts` | § 4 SolzG |
| Soli-Freigrenze Splittingtarif | 40.700 € | offen | `einkommensteuer.ts` | § 4 SolzG |
| Soli-Milderungsgrenze | 37.838 € (Grundtarif × 1,859375) | offen | `einkommensteuer.ts` | § 4 SolzG |
| Werbungskostenpauschale | 1.230 € **pro Partner!** (zentrale Konstante seit Prompt 99c) | offen | `einkommensteuer.ts` (`WK_PAUSCHALE_AN_2026`) | § 9a EStG |
| SV-Sätze AN (zentrale Konstanten) | KV 7,3 % / RV 9,3 % / AV 1,3 % | selten | `brutto-netto.ts` (`KV_BASISSATZ_AN_2026`, `RV_SATZ_AN_2026`, `AV_SATZ_AN_2026`) | §§ 241/158 SGB V/VI, § 341 SGB III |
| Sonderausgabenpauschale | 36 € **pro Partner** | offen | — (in Rechnern inline) | § 10c EStG |
| Kindergeld | 259 € / Kind / Monat | offen | `kindergeld.ts` | § 66 EStG |
| Kinderfreibetrag sächlich (zusammen) | 6.828 € | vermutlich 01.01.2027 | `kindergeld.ts` | § 32 Abs. 6 EStG |
| BEA-Freibetrag (zusammen) | 2.928 € (seit 2021 unverändert) | keine bekannt | `kindergeld.ts` | § 32 Abs. 6 EStG |
| Kinderfreibetrag gesamt (zusammen) | **9.756 €** | vermutlich 01.01.2027 | `kindergeld.ts` als `KIFB_GESAMT_ZUSAMMEN_2026` | § 32 Abs. 6 EStG |
| Kinderfreibetrag gesamt (einzeln, pro Elternteil) | **4.878 €** | vermutlich 01.01.2027 | `kindergeld.ts` als `KIFB_GESAMT_EINZEL_2026` | § 32 Abs. 6 EStG |
| Mindestlohn | 13,90 €/h (ab 01.01.2027: 14,60 €) | **01.01.2027 Switch automatisch** | `mindestlohn.ts` | MiLoG |
| Minijob-Grenze | 603 € / Monat (Jahr: 7.236 €) | 01.01.2027 auf 633 € | `mindestlohn.ts` | § 8 SGB IV |
| Midijob-Untergrenze | 603,01 € / Monat | 01.01.2027 mit Bucket `MIDIJOB_2027` (Termin `midijob-parameter-2027`) | `midijob-parameter.ts` (`geringfuegigkeitsgrenzeG`), abgeleitet in `midijob-uebergang.ts` (`getMidijobUntergrenze`). Brutto-Netto, Midijob und Nettolohn-Optimierer rechnen zum Stichtag `SV_RECHENSTAND` (`brutto-netto.ts`, W166) | § 20 Abs. 2 SGB IV |
| Midijob-Obergrenze | 2.000 €/Monat | keine (seit 01.01.2023) | `midijob-uebergang.ts` (`MIDIJOB_OBERGRENZE_MONAT`) | § 20 Abs. 2 SGB IV |
| Midijob F-Faktor | **0,6619** (2026, jährlich neu) | 01.01.2027 | `midijob-parameter.ts` (`MIDIJOB_2026.faktorF` seit Prompt 125a) + Re-Export aus `midijob-uebergang.ts` | § 20 Abs. 2a SGB IV |
| BBG KV/PV | 5.812,50 € / Monat (69.750 € / Jahr) | 01.01.2027 | `brutto-netto.ts` als `BBG_KV_MONAT` | SV-RechengrößenVO 2026 |
| BBG RV (einheitlich) | 8.450 € / Monat (101.400 € / Jahr) | 01.01.2027 | `brutto-netto.ts` als `BBG_RV_MONAT` | SV-RechengrößenVO 2026 |
| JAEG / Versicherungspflichtgrenze | 77.400 € / Jahr (6.450 € / Monat) | 01.01.2027 | `sv-parameter.ts` als `JAEG_2026_*` | BMG |
| GKV allgemeiner Beitragssatz | 14,6 % | offen | `sv-parameter.ts` | § 241 SGB V |
| GKV-Zusatzbeitrag Ø | 2,9 % (AN-Anteil 1,45 %) | offen | `sv-parameter.ts` | § 242a SGB V |
| PV-Beitrag AN-Anteil | 1,8 % (Standard) / 2,4 % (kinderlos >23), in Sachsen je 0,5 Punkte mehr | offen | `pflegeversicherung.ts` | § 55 SGB XI |
| PV-Kinderabschlag ab Kind 2 | 1,55 / 1,30 / 1,05 / 0,80 % | offen | `pflegeversicherung.ts` | § 55 Abs. 3 SGB XI (PUEG 2023) |
| Rentenwert | 40,79 € (ab 01.07.2026: 42,52 €) | **01.07.2026 Switch automatisch** | `rente.ts` als `getAktuellerRentenwert()` | § 68 SGB VI, BMAS 05.03.2026 |
| Durchschnittsentgelt | 51.944 € (vorläufig) | 01.01.2027 | `rente.ts` (`DURCHSCHNITTSENTGELT_2026`) | § 69 SGB VI + Anlage 1 |
| Elterngeld-Einkommensgrenze | 175.000 € zvE (Paare + Alleinerziehende einheitlich) | offen | `elterngeld.ts` (`ELTERNGELD_EINKOMMENSGRENZE_2026`) | § 1 Abs. 8 BEEG |
| Elterngeld-Vor-Geburt-Deckel | 2.770 €/Monat | offen | `elterngeld.ts` (`ELTERNGELD_VORGEBURT_DECKEL_2026`) | § 2 Abs. 3 BEEG |
| Witwenrente-Grundfreibetrag-Faktor | 26,4 × Rentenwert (Kind: +5,6 × Rentenwert) | bleibt | Formel inline, Rentenwert aus `rente.ts` | § 97 SGB VI + Anlage 1 |
| Pfändungs-Grundfreibetrag | 1.555,00 € (ab 01.07.2026: 1.587,40 €) | **01.07.2026 Switch automatisch** | `pfaendung.ts` | § 850c ZPO, BGBl. 2026 I Nr. 80 |
| Pendlerpauschale | **einheitlich 0,38 €/km ab 1. km** (seit 01.01.2026) | keine bekannt | `pendlerpauschale.ts` als `PENDLERPAUSCHALE_SATZ_2026` | § 9 Abs. 1 Nr. 4 EStG i.d.F. StÄndG 2025 |
| Pendlerpauschale-Höchstbetrag (Nicht-PKW) | 4.500 € / Jahr | keine | `pendlerpauschale.ts` | § 9 Abs. 1 Nr. 4 Satz 2 EStG |
| Homeoffice-Pauschale | 6 € / Tag, max. 210 Tage | offen | `pendlerpauschale.ts` | § 4 Abs. 5 Nr. 6c EStG |
| Unterhalt DT 2026 Mindestbedarf | 486 / 558 / 653 / 698 € | 01.01.2027 | `duesseldorfer-tabelle.ts` | Düsseldorfer Tabelle |
| Deutschlandticket | 63 €/Monat | offen | Inline | seit 01.01.2026 |
| LSt-PAP § 39b EStG | jährlicher ITZBund-Programmablaufplan 2026 | jährlich zum 01.01. | `_lohnsteuer-pap-2026.ts` (Voll-PAP-Port seit Prompt 118) | § 39b EStG + BMF/ITZBund-Referenz |
| BAföG-Höchstsatz | 992 € Studium auswärts bis 30 J. (475 + 380 + 102 + 35) | ggf. 01.08.2026 (KoaV-Plan 440 € Wohnpauschale, noch nicht verabschiedet) | `bafoeg-parameter.ts` **(neu SSOT, Prompt 121)** via `getAktuelleBafoegParameter()` | § 13, § 13a BAföG + 29. BAföG-ÄndG v. 01.08.2024 |
| BAföG Elternfreibetrag | 2.415 € verheiratet / 1.605 € alleinstehend + 730 €/Geschwister | offen | `bafoeg-parameter.ts` (`freibetraege.elternVerheiratet`/`elternAlleinstehend`/`proGeschwister`) | § 25 Abs. 1 + Abs. 3 BAföG |
| BAföG Anrechnungsquote | 0,50 − 0,05 × Geschwister (min 0, max 0,50) — Antragsteller zählt NICHT mit | offen | `bafoeg-parameter.ts` via `getAnrechnungsquote(geschwister)` | § 25 Abs. 6 S. 1 BAföG + BMBF-FAQ |
| Bürgergeld Regelsatz Alleinstehend | 563 €/Monat (Nullrunde 2026, Anpassung 2027) | 01.01.2027 | `buergergeld-parameter.ts` **(neu SSOT, Prompt 121)** via `getAktuelleBuergergeldParameter()` | § 20 SGB II + Regelbedarfsstufen-Fortschreibung |
| Bürgergeld Regelsatz Partner | 506 €/Monat (RSS2) | 01.01.2027 | `buergergeld-parameter.ts` | § 20 SGB II RSS2 |
| Bürgergeld Regelsatz Kinder | 471 / 390 / 357 € je nach Alter (RSS3/4/5/6) | 01.01.2027 | `buergergeld-parameter.ts` | § 20 SGB II RSS3–6 |
| Bürgergeld Mehrbedarfe § 21 SGB II | Schwangerschaft 17 %, Alleinerz. max(36 %, 12%×Kind) Deckel 60 %, Behinderung 35 %, kostenaufw. Ernährung/atyp. €-Betrag, Warmwasser 2,3/1,4/1,2/0,8 % altersabh. | offen | `buergergeld.ts` (`berechneMehrbedarfe`) + `buergergeld-parameter.ts` | § 21 Abs. 2–7 SGB II |
| Bürgergeld H2 „Grundsicherungsgeld" (ab 01.07.2026) | **Befüllt seit Prompt 129** — altersgestaffelte Schonvermögens-Staffel (siehe eigene Zeile unten); Regelsätze identisch zu H1 (Reform ändert § 20 SGB II nicht); neue Bezeichnung „Grundsicherungsgeld"; Sanktions-Stufe 1 bereits seit 23.04.2026 in Kraft (§ 31a SGB II n.F., Rechner bildet Sanktionen nicht ab) | **01.07.2026 Switch aktiv** | `buergergeld-parameter.ts` (`BUERGERGELD_2026_H2`) | 13. SGB II-ÄndG, BGBl. 2026 I Nr. 107 v. 16.04.2026 |
| Schonvermögen § 12 Abs. 2 SGB II n.F. (Grundsicherungsgeld) | Altersgestaffelte Freibeträge pro Person der Bedarfsgemeinschaft: bis Vollendung 30. LJ = 5.000 €; ab 31. LJ = 10.000 €; ab 41. LJ = 12.500 €; ab 51. LJ = 20.000 €. Erhöhter Freibetrag gilt ab Beginn des Monats, in dem Altersgrenze erreicht wird. | selten | `buergergeld-parameter.ts` (Union-Type `VermoegenParameter` mit Discriminator `modus='alter_gestaffelt'` ab H2-Bucket) | § 12 Abs. 2 SGB II n.F. (13. SGB II-ÄndG, BT-Drs. 21/3541) |
| Wohneigentum-Karenzschutz § 12 Abs. 1 S. 3 SGB II n.F. | Während Karenzzeit (erstes Bezugsjahr, § 22 Abs. 1 S. 2 SGB II) bleibt selbstgenutztes Hausgrundstück / selbstgenutzte Eigentumswohnung **unabhängig von Größe** als Schonvermögen | bleibt | BuergergeldRechner-UI-Hinweistext (Rechner nimmt kein Wohneigentums-Input entgegen — nur Erklärung) | § 12 Abs. 1 S. 3 SGB II n.F. |
| KdU-Karenz 1,5-Fache-Cap § 22 Abs. 1 SGB II n.F. | In der Karenzzeit werden Unterkunftskosten auf das 1,5-Fache der örtlichen Angemessenheitsgrenze gedeckelt; Ausnahme für Bedarfsgemeinschaften mit Kindern | 01.07.2026 | **Nicht in Rechner-Scope** — Bürgergeld-Rechner hat keine Angemessenheitsgrenze als Parameter. Dokumentiert in Erklärtext + Abschluss-Bericht Prompt 129. Spätere Integration bei Prompt 120c (Wohngeld-Lib-Refactor, Juni 2026) denkbar. | § 22 Abs. 1 SGB II n.F. |
| Wohngeld Höchstbeträge | 35-Zellen-Matrix 5 P × 7 Mietstufen nach Anlage 1 WoGG | 01.01.2027 (nächste 2-J-Dynamisierung) | `wohngeld.ts` (`HOECHSTBETRAEGE_WOGG_2026`, `ZUSCHLAG_PRO_PERSON_WOGG_2026` exportiert seit 120d) | § 12 WoGG + Zweite Verordnung z. Fortschreibung v. 21.10.2024 |
| Wohngeld-Rechner | **Explainer-Seite seit Prompt 120d** (Lib hat Architektur-Bug bei §§ 14–16 pro Person). Statische Route `app/finanzen/wohngeld-rechner/page.tsx` mit Hinweis-Banner auf BMWSB-Rechner | Juni 2026 (Prompt 120c Lib-Refactoring gebündelt mit Bürgergeld-Reform) | `app/finanzen/wohngeld-rechner/page.tsx` + `wohngeld.ts` (unberührt) | — |
| Pfändung § 850c ZPO Tabelle | amtliche 10-€-Stufen-Tabelle via Netto-Abrundung; Stichtag-Switch PFAENDUNG_2025/2026 | 01.07.2028 (2-J-Rhythmus § 850c Abs. 4) | `pfaendung.ts` (seit Prompt 120 mit Stufen-Abrundung) | § 850c ZPO + BGBl. 2025 I Nr. 110 + BGBl. 2026 I Nr. 80 |
| ErbSt-Tarifstufen § 19 ErbStG | 75k/300k/600k/6M/13M/26M mit Kl. I/II/III-Sätzen | selten | `erbschaftsteuer.ts` (`ERBST_TARIF_STUFEN` + `berechneErbStMitHaertefall` seit Prompt 115c) | § 19 ErbStG inkl. Abs. 3 Härtefall |
| AfA degressiv bewegliche WG | **ausgelaufen zum 31.12.2025** (Fallback auf linear für Anschaffungen ab 01.01.2026) | — | `AfaRechner.tsx` (Gate `startJahr >= 2026`) | § 7 Abs. 2 EStG n.F. (Wachstumschancengesetz) |
| Plug-in-Hybrid 0,5 %-Bedingungen | CO₂ ≤ 50 g/km **oder** E-Reichweite ≥ 80 km (eine Bedingung reicht) | 01.01.2031 (Ende der Begünstigung) | `FirmenwagenRechner.tsx` (`HYBRID_CO2_GRENZE_G_KM`, `HYBRID_REICHWEITE_MIN_KM`) | § 6 Abs. 1 Nr. 4 S. 2 Nr. 5 EStG (ab 01.01.2025) |
| Wohngebäude-Sonder-AfA § 7 Abs. 5a EStG | 5 % linear p. a., Bauantrag 01.10.2023 bis 30.09.2029 | 30.09.2029 | `AfaRechner.tsx` (Methode `'wohngebaeude-5'`) | § 7 Abs. 5a EStG |
| Degressive AfA Maximalsatz | 20 % (bis 31.12.2025); ab 01.01.2026 nicht mehr zulässig | — | `AfaRechner.tsx` (Math.min-Clamp, Label) | § 7 Abs. 2 EStG n.F. (Wachstumschancengesetz) |
| AfA Sammelposten-Pool § 6 Abs. 2a EStG | 20 % p. a. linear, 5 Jahre, WG 250,01 € bis 1.000 € netto | offen | `AfaRechner.tsx` (Methode `'sammelposten'`) | § 6 Abs. 2a EStG |
| ErbSt Versorgungs-FB Kinder § 17 Abs. 2 ErbStG | Staffel 52k/41k/30,7k/20,5k/10,3k/0 € je nach Alter | selten | `erbschaftsteuer.ts` (`versorgungsfbKind`) | § 17 Abs. 2 ErbStG |
| Kfz-Steuer CO₂-Staffel § 9 Abs. 1 Nr. 2c KraftStG | progressiv 95/115/135/155/175/195 g/km mit 2,00/2,20/2,50/2,90/3,40/4,00 €/g | selten (letzte Anpassung 01.01.2021) | `kfz-steuer-parameter.ts` (`CO2_STAFFEL_KRAFTSTG_9_NR2C` + `berechneCO2Komponente`) | § 9 Abs. 1 Nr. 2c KraftStG |
| Kfz-Steuer Elektro-Befreiung § 3d KraftStG | 10 Jahre ab Erstzulassung, längstens **31.12.2035**; Zulassungsfenster 18.05.2011 – 31.12.2030 | 31.12.2030 (Zulassungs-Ende) bzw. 31.12.2035 (Max-Cap) | `kfz-steuer-parameter.ts` (`ELEKTRO_BEFREIUNG` + `berechneElektroBefreiungsende`) | § 3d KraftStG i.d.F. 8. KraftStÄndG (BT 04.12.2025, Drs. 21/2672) |
| E-Auto-Förderung (Förderrichtlinie vom 19.05.2026) | reines E-Auto 3.000 bis 6.000 €, Plug-in-Hybrid 1.500 bis 4.500 € nach zu versteuerndem Haushaltseinkommen und Kindern; Grenze 80.000 € + 5.000 € je Kind, höchstens 90.000 € | 30.06.2027 (Ende für Plug-in-Hybride), 31.12.2029 (Ende der Richtlinie); Förderstopp möglich | `eauto-foerderung.ts` (`EAUTO_FOERDER_STUFEN` + `berechneEautoFoerderung`); Termine `eauto-foerderung-phev-2027` und `eauto-foerderung-richtlinie` | Richtlinie zur sozial gestaffelten Förderung der Anschaffung von elektrisch betriebenen Fahrzeugen vom 19.05.2026, Nr. 3, 4, 6 |
| Mobilitätsprämie § 101 EStG | 14 % der Pauschalen ab km 21 für Stpfl. unter Grundfreibetrag (12.348 €) — unbefristet seit StÄndG 2025 | offen | inline (`PendlerpauschaleRechner` Erklärtext, P3-1 Welle 2 Stufe 3 Arbeit) | StÄndG 2025, BGBl. I 2025 Nr. 363 |
| Mutterschutz Fehlgeburt-Schutzfristen | gestaffelt: ab 13. SSW 2 Wo, ab 17. SSW 6 Wo, ab 20. SSW 8 Wo | 01.01.2026 (Muster 9 bundeseinheitlich) | inline (`MutterschutzRechner`) | Mutterschutzanpassungsgesetz BGBl. 2025 I Nr. 59 v. 24.02.2025, gültig ab 01.06.2025 |
| Fünftelregelung § 34 EStG | nur via Steuererklärung (nicht mehr automatisch via AG-Lohnsteuerabzug) | bleibt | inline (`AbfindungsRechner`) | Wachstumschancengesetz 27.03.2024, gültig ab 01.01.2025 |
| ALG-I BBG (Rechengröße) | 8.450 €/Mon bundeseinheitlich (West/Ost-Trennung aufgehoben) | 01.01.2027 | `brutto-netto.ts` (`BBG_RV_MONAT`) | SV-Rechengrößen-VO 2026 |
| KostBRÄG 2025 RVG/FamGKG-Tabellen | ~+6 % gegenüber Vor-2025-Werten | bleibt | inline (`ScheidungskostenRechner` — aktualisiert in Prompt 149d, 26.04.2026) | KostBRÄG 04.06.2025, gültig ab 01.06.2025 |
| § 19 UStG Kleinunternehmer | Vorjahr ≤ 25.000 € **und** laufendes Jahr ≤ 100.000 € (keine USt-Pflicht) | offen | inline (`MwStRueckerstattungRechner` etc.) | Wachstumschancengesetz, gültig ab 01.01.2025 |
| Gastronomie-USt (Speisen) | **7 % ab 01.01.2026** — Restaurant-/Verpflegungsdienstleistungen einheitlich (vor Ort, to-go, Lieferung, Hotel-Frühstück-Speisen); **Getränke bleiben 19 %**. Ersetzt den Stand „19 % vor Ort seit 01.01.2024" (war 2024/25 korrekt) | keine bekannt | inline (`mwst-rechner` contentBloecke + erklaerung) | § 12 Abs. 2 Nr. 15 UStG i.d.F. Steueränderungsgesetz 2025, BGBl. I Nr. 363 (BR-Zustimmung 19.12.2025); ZDH/Bundesregierung, Stand 06/2026 |
| Mietpreisbremse | bis **31.12.2029** verlängert (Streichung 5-J-Frist + Außerkrafttreten verschoben von 31.12.2025) | 31.12.2029 | inline (`wohnen.ts` `mietpreisbremse-rechner` erklaerung+FAQ) | Gesetz zur Änderung der Regelungen über die zulässige Miethöhe bei Mietbeginn — BT-Drs. 21/322 i.d.F. 21/631 (BT 26.06.2025, BR 11.07.2025) |
| Düsseldorfer Tabelle 2026 SB Ehegatten | erwerbstätig 1.600 € / nicht erwerbstätig 1.475 € (gilt für Trennungsunterhalt UND nachehelich gleichermaßen — Achse Erwerbstätigkeit, NICHT Trennungsphase) | 01.01.2027 | inline (`EhegattenunterhaltRechner` + `arbeit.ts` `ehegattenunterhalt-rechner`) | Düsseldorfer Tabelle 2026, OLG Düsseldorf |
| § 1376 BGB Indexierung Anfangsvermögen | indexiertes AV = AV × VPI(Endstichtag) / VPI(Heirat) — und privilegierter Erwerb mit VPI zum Erwerbsdatum | unverändert | `vpi.ts` (`indexiereVermoegen`, `getVpi`), konsumiert von `ZugewinnausgleichRechner` | § 1376 BGB + ständige Rechtsprechung BFH BFHE 217, 248; BGH FamRZ 2002, 606 |
| BAG Arbeitszeiterfassung | objektive, verlässliche, zugängliche Zeiterfassung Pflicht aus § 3 Abs. 2 Nr. 1 ArbSchG (kein eigenes Gesetz) | bleibt | inline | BAG 1 ABR 22/21 v. 13.09.2022 + EuGH C-55/18 (CCOO) |
| BAG Zugangsbeweis Einwurfeinschreiben | Online-Sendungsstatus reicht nicht — nur Auslieferungsbeleg | bleibt | inline (Welle 2 Stufe 3 Arbeit Audit P3-A2-5) | BAG 2 AZR 68/24 v. 30.01.2025 |
| EuGH Kücükdeveci | Beschäftigungszeit vor Vollendung 25. LJ MITzählen entgegen § 622 Abs. 2 S. 2 BGB | unverändert | inline (`KuendigungsfristRechner` — Welle 2 Stufe 3 Arbeit Audit P3-A2-1) | EuGH C-555/07 v. 19.01.2010 |

**Stichtag-Switch automatisch:** Die fett markierten Parameter (Rentenwert 01.07.2026, Mindestlohn 01.01.2027, Pfändung 01.07.2026, Bürgergeld H2 01.07.2026, EEG-Schalter 01.08.2026) wechseln ohne Deploy durch das Stichtag-Switch-Pattern in den Libs. Nach den Stichtagen nur Spot-Check. Der H2-Bucket für Grundsicherungsgeld ist seit Prompt 129 mit den verabschiedeten § 12 Abs. 2-Werten befüllt (13. SGB II-ÄndG, BGBl. 2026 I Nr. 107 v. 16.04.2026); Regelsätze bleiben identisch zu H1, weil die Reform § 20 SGB II nicht anfasst. Mietpreisbremse-Verlängerung wirkt über `mietpreisbremse-rechner` Erklärtext+FAQ, kein Code-Stichtag-Switch nötig (Verlängerung ändert keine Berechnungslogik).

## Tarif-Parameter 2026 (Referenzwerte)

### Einkommensteuer-Tarif §32a EStG 2026 (gem. StÄndG 2024)

**SSOT in der Lib:** `TARIF_2026` in `lib/berechnungen/einkommensteuer.ts` (etabliert in Welle-5-B4, Z. 70–89). Werte hier aus der Lib zitiert (L-37-Pflicht).

- Grundfreibetrag (`gfb`): **12.348 €** (Single) / **24.696 €** (Splitting, Verheiratete)
- Zone 1: 0 % (bis Grundfreibetrag)
- Zone 2: 14 → 24 % progressiv (12.348 → **17.799 €**), Polynom-Koeffizienten `z2_a = 914,51`, `z2_b = 1.400`
- Zone 3: 24 → 42 % progressiv (**17.799 → 69.878 €**), Polynom-Koeffizienten `z3_a = 173,10`, `z3_b = 2.397`, `z3_c = 1.034,87`
- Zone 4: 42 % linear (**69.878 → 277.825 €**), `z4_m = 0,42`, `z4_b = 11.135,63`
- Zone 5: 45 % linear (ab 277.825 €), `z5_m = 0,45`, `z5_b = 19.470,38`

**Werte-Drift-Hinweis:** Vor B4 standen hier 17.443 / 68.481 als Zone-Grenzen — das sind die **2025er**-Werte (sichtbar in `berechneESt2025` Z. 95/99). B4-Pre-Phase hat den Drift gefangen, korrigiert auf 2026er-Werte aus `berechneESt2026` Z. 70–89. **L-37-Anker.**

### Sozialversicherung 2026 (AN-Anteile, bundeseinheitlich)
- RV: 9,3 % (BBG 101.400 €/Jahr)
- AV: 1,3 % (BBG 101.400 €/Jahr)
- KV allgemein: 7,3 % + Ø-Zusatzbeitrag 1,45 % = 8,75 % (BBG 69.750 €/Jahr)
- PV Standard: 1,8 %
- PV Kinderlos >23: 2,4 % (+0,6 %-Punkte)
- PV-Abschlag Kinder 2–5: je −0,25 %-Punkte → 1,55 % / 1,30 % / 1,05 % / 0,80 %
- PV ab 6 Kindern: 0,80 % (Kappung)

### Soli-Freigrenzen 2026
- Grundtarif: 20.350 € ESt
- Splittingtarif: 40.700 € ESt
- Milderungszone: 11,9 % auf ESt-Differenz, Obergrenze × 1,859375 der Freigrenze

## Methodische Lehre Lookup → Voll-PAP (Prompt 115b2 → 118)

**Abgeschlossen am 2026-04-21 (Prompt 118):** Die empirischen Lookup-Tabellen aus 115b2 (`LST_LOOKUP_V_2026`, `LST_LOOKUP_VI_2026`) wurden durch einen 1:1-Port des offiziellen ITZBund-XML-Pseudocodes abgelöst. Δ = 0,00 € an allen 20 BMF-Stützpunkten, algorithmisch identisch zum bmf-steuerrechner.de-Webrechner. Archiv der Lookups unter [lib/berechnungen/_lookup-archiv/lohnsteuer-lookup-2026.ts.txt](lib/berechnungen/_lookup-archiv/lohnsteuer-lookup-2026.ts.txt).

Der ursprüngliche Kl. V/VI-LSt-Bug in `berechneLohnsteuerJahr` war strukturell seit der ursprünglichen Implementation vorhanden — selbst-erfundene Näherungen mit Code-Kommentar „Stark vereinfachte Approximation nach PAP". Er hat alle bisherigen Audit-Sprints überlebt, weil Testfälle sich auf Kl. I und IV konzentrierten.

**Regel für künftige LSt-Audits:** bei jedem Rechner, der `berechneLohnsteuerJahr` konsumiert, MINDESTENS je einen Testfall in Kl. V UND Kl. VI durchrechnen — bei Niedriglohn-Bruttos (800–1.500 €) UND bei Mittellohn (3.000–4.000 €). Niedriglohn deckt Grundfreibetrag- und PAP-Mindestregelungen ab; Mittellohn die Zonen-Übergänge.

**Regel zu empirischen Lookup-Lösungen (historisch):** Lookups als Zwischenlösung sind legitim, wenn eine Voll-Implementation nicht sofort machbar ist. Voraussetzung: UI-Hinweis auf Toleranz, dokumentierte Tech-Schuld, und ein konkret eingeplanter Ablöse-Prompt (siehe 115b2 → 118 als erfolgreicher Präzedenzfall).

**Regel für Voll-PAP-Ports:** Der XML-Pseudocode vom ITZBund ist die maßgebliche Quelle (nicht PDF, nicht Java). Jährlicher Update-Prozess in `docs/referenzen/itzbund-README.md`. Dezember-Audit-Checkliste in `docs/jahreswerte-kalender.md` Punkt 9.

## Verify-Script-Anti-Pattern (Prompt 120a, April 2026)

**Regel:** Jeder Verify-Test MUSS gegen eine Quelle **außerhalb der getesteten Lib** prüfen. Zirkulärer Vergleich Lib-gegen-Lib ist wertlos und fängt keine Formel-/Algorithmus-Bugs.

Gelernt aus Prompt 120 → 120a: `verify-wohngeld-p1.ts` lief 41/41 grün, weil die Formel-Tests Lib-Werte gegen Lib-Werte verglichen. Erst der User-Cross-Check gegen den BMWSB-Wohngeldrechner offenbarte Δ = +46 €/Monat (~21 %). Die Lib-Koeffizienten waren seit 2022 nicht aktualisiert, das Verify-Script konnte das nicht erkennen.

**Zulässige externe Referenzen:**
- Rechtsquellen (Gesetzestext-Konstanten, BGBl-Anlagen, amtliche Tabellen)
- Offizielle Referenz-Rechner mit Oracle-Charakter (BMF-Steuerrechner, BMWSB-Wohngeldrechner, BA-Bürgergeldrechner etc.)
- Manuelle Gesetzes-Nachrechnung mit §-Referenz im Kommentar — schwächer als Oracle, aber stärker als zirkulär

**Verboten:** Testfälle, deren Soll-Werte aus dem zu testenden Lib-Output selbst abgeleitet wurden („Erwarter Wert = was der Code aktuell produziert").

**Anti-Pattern auch dokumentiert:** Wohngeld-Koeffizienten ausschließlich gegen § 19 WoGG Anlage 2 oder kalibriert gegen BMWSB-Rechner — keine „vereinfachten Schätzwerte" pauschal übernehmen.

## Anti-Pattern: Schätzungen in Commit-Messages (Prompt 125a-fix, 22.04.2026)

**Regel:** Wenn eine Commit-Message oder ein Audit-Bericht eine Näherung oder ein Restrisiko mit einer Zahl-Spannbreite beziffert („~0,3 €-Bereich", „im Cent-Bereich", „minimal"), MUSS diese Spannbreite aus einem konkreten durchgerechneten Testfall stammen — nicht aus dem Gedächtnis oder Bauchgefühl.

Gelernt aus Prompt 125a → 125a-fix: Die 125a-Commit-Message hatte eine verdoppelte Kinderlos-Zuschlag-Konstante als „Präzisionsverlust im 0,3 €-Bereich bei Max-Midijob — nicht priorisiert" dokumentiert. Tatsächlicher Impact: bis **12 €/Monat** bei Max-Midijob, ~100 €/Jahr Jahres-Überhöhung des AG-Anteils. Fehlschätzung um Faktor 25–40.

**Folgen einer zu kleinen Schätzung:**
- Der Fix wird de-priorisiert und bleibt unbeachtet im Code
- Der Audit-Bericht akzeptiert den „kleinen Fehler" als gegeben
- Erst ein User-Cross-Check (hier: Karsten prüft AN-SV-Wert und lokalisiert den AG-Bug) offenbart die tatsächliche Größenordnung

**Zulässige Formulierungen für Näherungen:**
- „~5 €/Monat bei AE = 1.500 €, ~12 €/Monat bei Max-Midijob" (konkret + durchgerechnet)
- „Nicht quantifiziert, Impact-Schätzung in Folge-Prompt" (explizit als offen markiert)
- „Δ = 0 bei Testfall X, Y, Z" (negative Feststellung mit belegter Toleranz)

**Verboten:**
- „im 0,3-€-Bereich" ohne Rechnung
- „minimal", „unerheblich", „vernachlässigbar" ohne Beleg

Bei Unsicherheit → mindestens zwei Extremwert-Testfälle durchrechnen (z. B. UG und OG bei Midijob) und die beiden €-Werte beide nennen. Das verhindert Größenordnungs-Fehler wie 125a.

## Gelernte Regeln (Sprint 1, April 2026)

**Welle-3-Konsolidierungs-Index (Lehren 23–29, 27.–28.04.2026):**

| # | Kurz | Quelle |
|---|---|---|
| 23 | Stichtag-Konstante vs. dynamischer Default in Lib-Konstanten | 152b |
| 24 | Hydration-safe statische Year-Dropdowns (kein `new Date()` im Modul-Scope von `'use client'`) | 152b |
| 25 | Lazy-Loading-Verbot für Content-Sektionen (Erklärtext, FAQ, Disclaimer eager im SSR) | 154 |
| 26 | Klassen-Migration bei Wrapper-Removal (`className`-Prop auf direkte Kinder, nicht ersatzlos streichen) | 154 |
| 27 | E-E-A-T-Substanz aus interner Doku auf öffentliche Quality-Page übertragen | 155+156 |
| 28 | Audit-Cluster nach Memory-Priorität abarbeiten (Memory-Backlog ist Scope-Definition) | 151 |
| 29 | UI-Toggle als Folge-Commit muss Konfig-Refresh des Workaround-Hinweises atomisch mitnehmen | 150e |

Volltext der Lehren 23–29 unten in dieser Liste; Volltext der Welle-3-Sprints + Sub-Commits in [docs/audit-arbeitspapiere/welle-status-historie.md](docs/audit-arbeitspapiere/welle-status-historie.md). Welle-2-Lehren (19–22) sind in der Liste vorhanden, Welle-1-Lehren (1–17) ebenfalls.

1. **Input-Clamping**: HTML `min`/`max` reicht nicht. React-onChange-Handler muss aktiv klammern. Controlled component mit `value={state}`, nicht `defaultValue`. (Smoketest C3)

2. **Kinderfreibeträge ≠ Kinder unter 25**: Zwei getrennte Konzepte.
   - Kinderfreibeträge (§ 32 EStG): für Soli-Bemessung und ESt-Günstigerprüfung
   - Berücksichtigungsfähige Kinder unter 25 (§ 55 Abs. 3 SGB XI): für PV-Beitragsabschlag
   - Nie als gemeinsames Feld, immer zwei getrennte Inputs

3. **Smoketest v3 ist Pflicht** nach jedem Eingriff — auch bei scheinbar isolierten Änderungen. Der AdSense-`data-nscript`-Warning ist bekannter Noise (Fix parkt bis AdSense-Freigabe), alle anderen Warnings/Errors sind ernst zu nehmen.

4. **Live-Audits per web_fetch sind nicht Ground Truth**. Bei widersprüchlichen Befunden immer Inkognito-Browser-Check als maßgeblich nehmen.

5. **Referenz für Finanz-Rechner**: BMF-Steuerrechner (`bmf-steuerrechner.de/ekst/`) ist die amtliche Quelle für Lohn- und Einkommensteuer-Berechnungen.

6. **Lokaler Build-Check: immer `npm run build`, nie nur `npx next build`** (Prompt 104, April 2026). Das Repo hat einen `prebuild`-Hook, der `scripts/generate-client-data.ts` ausführt und `lib/rechner-config/client-data.ts` regeneriert. `npx next build` überspringt den Hook, wodurch sich Inkonsistenzen zwischen dem commited `client-data.ts` und dem aktuellen Stand in `lib/rechner-config/index.ts` lokal nicht zeigen — aber Vercel schlägt Alarm (`npm run build` dort). Folge: TS-Fehler im Vercel-Build für einen vorherigen Commit, der lokal grün war. Konkret passiert bei neuen Feldern in `KategorieConfig`/`RechnerConfig`, die im Generator-Inline-Interface nicht mit-ergänzt wurden. Fix-Pattern: Generator mappt explizit „light" Felder, Interface in der generierten Datei passt dazu.

7. **Audit-Methodik — Zahlen-Erwartungen nie aus dem Gedächtnis** (Lehren 22.04.2026): Wenn Prompts Soll-Werte nennen (Testfall-Erwartungen, FAQ-Faustregeln, BAföG-Beispielwerte), diese **nicht** ungeprüft übernehmen. Stattdessen aus Rechtsquelle (Gesetzestext, BGBl., Amtliche Tabelle) oder externem Oracle (BMBF-BAföG-Rechner, BMWSB-Wohngeldrechner, BA-Bürgergeldrechner, BMF-Steuerrechner) herleiten. Mehrfach-Vorfälle am 22.04.: FAQ-Faustregel zu Einkommensgrenzen, 3-Monats-Rückwirkungs-Annahme Wohngeld, BAföG-Schätzwert 600 €, BAföG-Geschwister-Quoten-Schnellschuss (0,45 → korrekt 0,50 bei 0 Geschwistern nach § 25 Abs. 6 + BMBF-FAQ). **Regel:** Jede Zahl im Prompt vor Übernahme gegen externe Quelle cross-checken — „sieht plausibel aus" ist nicht genug.

8. **UI-Labels müssen rechtliche Tatbestände korrekt abbilden** (Lehre 22.04.2026 aus Prompt 121 → 121-fix): Keine impliziten Auto-Aktivierungen von Mehrbedarfen/Freibeträgen/Tarifen, die rechtliche Voraussetzungen haben. Beispiel Alleinerziehenden-Mehrbedarf § 21 Abs. 3 SGB II: war in 121 pauschal „bei Kind im Haushalt" getriggert, musste in 121-fix auf explizite Checkbox mit Wechselmodell-Hinweis umgestellt werden (§ 21 Abs. 3 verlangt **alleinige Pflege und Erziehung**). Pattern: Bei Tatbeständen mit Rechtsvoraussetzung immer bewusste User-Bestätigung einfordern, nicht aus Kontext raten.

9. **Statische Routes mit eigener `page.tsx` müssen Kategorie-Sidebar explizit rendern** (Lehre 22.04.2026 aus Prompt 120d → 120d-sidebar): Dynamische Rechner-Route `app/[kategorie]/[rechner]/page.tsx` rendert die Sidebar inline. Statische Overrides (aktuell nur `/finanzen/wohngeld-rechner`) fallen ohne explizite Integration raus und zeigen kein Kategorie-Menü → UX-Bruch + fehlende interne Verlinkung. Pattern: Sidebar-Code aus der dynamischen Route 1:1 übernehmen, `AKTUELLER_SLUG` als Aktiv-Markierung setzen. Prompts für neue statische Routes müssen **explizit** „inkl. Kategorie-Sidebar" nennen — „passt optisch zu anderen Rechnern" reicht nicht.

10. **URL + Kategorie gegen SSOT verifizieren** (Lehre 23.04.2026 aus Prompt 126): Vor jeder Audit-Session, Umsetzung oder Folge-Prompt, der einen bestehenden Rechner betrifft, ist [`lib/rechner-config/<kategorie>.ts`](lib/rechner-config/) die **Single Source of Truth** für Slug und Kategorie. URL-Pfade **niemals** ungeprüft aus älteren Audit-Arbeitspapieren, früheren Prompts, Memory-Einträgen oder aus einer Erwartung basierend auf dem Rechnernamen übernehmen — immer kurz greppen (`grep -n "slug: '" lib/rechner-config/<kategorie>.ts`). Weicht Audit-Doku vom Live-Code ab: **im Bericht dokumentieren**, nicht stillschweigend korrigieren, und die Abweichung in der Rückmeldung an den User erwähnen. **Hintergrund:** In Welle 1 Stufe 4a hatten Prompt 125b und die Audit-Papiere 115c/116/117 den Firmenwagen-Slug als `/auto/firmenwagen-rechner` angenommen, während der Rechner tatsächlich unter `/finanzen/firmenwagenrechner` lief. Nur durch Zufall wurde später genau dieser falsche Pfad zum Migrationsziel (Prompt 126) — das Schließen der Lücke ersetzt keine Audit-Methodik. **Auto-Schutz seit 132.6:** [scripts/slug-drift-scan.mjs](scripts/slug-drift-scan.mjs) als Prebuild-Hook bricht den Build bei nicht-whitelisted Slug-Drifts ab.

11. **Claudes Memory ist keine Primärquelle bei Rechtsstand** (Lehre 23.04.2026 aus Prompts 130–131): Die Memory kennt Gesetzgebung nur bis zum Knowledge-Cutoff (Januar 2026). Gesetzesänderungen in späten 2025 / frühen 2026 (z. B. 8. KraftStÄndG vom 04.12.2025, 13. SGB II-ÄndG vom 16.04.2026) können in der Memory fehlen oder als veraltete Fassung hängen bleiben. **Konkreter Vorfall:** In Prompt 131-Review wollte Claude den Kfz-Befund „Elektro-Befreiung bis 31.12.2035" als falsch markieren — Memory erinnerte nur „bis 31.12.2030" (alte Fassung). Primärquellen-Check gegen gesetze-im-internet.de bestätigte Claude Codes Version. **Regel:** Bei vermeintlichen Unstimmigkeiten in Rechtsstand-Parametern immer Primärquelle befragen, bevor man „korrigiert" — auch wenn Claudes interne Erwartung sicher wirkt. Besonders kritisch bei Zahlen, die nach Knowledge-Cutoff neu gesetzt wurden.

12. **Welle-2-Audit-Methodik — 4-Punkt statt 7-Punkt** (Lehre 23.04.2026 aus Prompt 130): Für Audits bestehender Rechner ist die Welle-1-7-Punkt-Methodik (Clamping, Barrierefreiheit, Copy-Button, Smoketest, Formel, Edge Cases, SSOT) zu umfangreich — die Infrastruktur-Punkte (a11y, Smoketest, Clipboard, SEO-Title, Sidebar) sind projektweit stabilisiert. Welle 2 nutzt 4-Punkt-Audit: **(1) Formel/Rechtsquelle** (gegen Primärquelle verifizieren), **(2) Input-Validierung**, **(3) Edge Cases**, **(4) SSOT-Verwendung**. Ablauf: Audit-Prompt ohne Code-Fix → Bericht unter `docs/audit-arbeitspapiere/` → Folge-Prompts für P1-Eskalation, Polish-Batch, UX-Extras. Infrastruktur-Punkte nur erwähnen, wenn im Einzelfall Regressionen auffallen.

13. **Commits und Berichte verweisen auf Detail-Abschnitt, nicht Highlight/Summary** (Lehre aus Prompt 125b → 131-Review-Muster): Wenn ein Audit-Bericht Findings hat, sollten Folge-Commits auf die Detail-Fundstelle verweisen (Datei:Zeile oder Abschnittstitel), nicht auf die Executive Summary. Summary-Paraphrasen können fehlerhaft oder inkonsistent zum Detail sein (vgl. UND/ODER-Slip in Welle 1 Stufe 4a, 5-vs-6-P2-Zählfehler in Welle 2 Stufe 1). Der Detail-Abschnitt enthält die Primärquellen-Referenz und ist die maßgebliche Quelle — Summary ist Lesehilfe, nicht Beweis.

14. **Slug-Kategorie-Intuition verführt zu falschen Pfaden** (Lehre aus Prompt 132.5 — 22 Drifts systemweit gefunden): Display-Name-Erwartung führt zu falscher Kategorie-Zuordnung beim hartkodierten Verlinken. Häufigste Muster: `promillerechner` wird unter `/gesundheit/` oder `/alltag/` erwartet, liegt aber in `/arbeit/`. `stundenlohn-rechner` wird unter `/arbeit/` erwartet, liegt aber in `/finanzen/`. `einheiten-umrechner` wird unter `/alltag/` erwartet, liegt aber in `/mathe/`. Lehre: Display-Name signalisiert **nicht** Kategorie — immer SSOT greppen. Auto-Schutz durch Slug-Drift-Scan (132.6) fängt neue Drifts auf, aber der Review-Schutz ist billiger als ein Build-Break.

15. **Casing-Konsistenz Component-Datei vs. Import** (Lehre 25.04.2026 aus Prompt 145b → Commit 7dd9934): Lokales Windows-NTFS ist case-insensitive, **Vercel/Linux-Filesystem ist case-sensitive**. Wenn die Component-Datei lokal `MwStRueckerstattungRechner.tsx` heißt, aber git die Datei als `MwstRueckerstattungRechner.tsx` (kleines st) trackt, läuft der Build lokal grün und scheitert auf Vercel mit `Module not found`. **Entdeckung erst bei der nächsten Edit am File** (TypeScript `forceConsistentCasingInFileNames` greift nur, wenn der Import-Pfad neu aufgelöst wird). **Fix-Pattern:** Zwei-Schritt-`git mv` für case-only-Rename, weil case-only-Renames auf Windows nicht atomar sind:
    ```bash
    git mv File.tsx File_temp.tsx
    git mv File_temp.tsx FILE.tsx
    ```
    **Vor jedem Edit an Component-Dateien:** mit `git ls-files | grep -i <name>` prüfen, ob das git-getrackte Casing zum lokalen Filesystem passt — Diskrepanzen sofort fixen, bevor sie sich in einem Folgeprompt rächen.

16. **Welle-2-Audit-Pattern: Verify-Scripts pro Stufe + externe Quellen** (Lehre 25.04.2026 aus Welle 2 Stufe 2 Gesundheit, Prompts 140–144b): Pro Welle-2-Stufe entstehen **stufenspezifische Verify-Scripts** (`scripts/verify-<kategorie>-p1.ts`, `-p2.ts`, `-p3.ts`), die jeweils die P1-/P2-/P3-Findings des Audit-Berichts absichern. Alle Tests müssen gegen **externe Primärquellen** prüfen (WHO-Fact-Sheet, ESH-Leitlinie, DGE-Referenzwerte, IOM 2009, BGBl, BMF-Steuerrechner) — niemals zirkulär gegen die getestete Lib (Lehre #17 aus Welle-1-Stufe-4b/Prompt 120a). Beispiel-Stufe Gesundheit: 21 Tests (7+6+8) gegen externe Quellen; pro Folge-Prompt (141 P1-Fix, 142 P2-Label, 143 P2-SSOT, 144 P3-Polish, 144b Feature) wird das relevante Script grün gehalten und die anderen als Regressions-Check mitgelaufen.

17. **Backtick-Falle in Template-Literal-Erklärtexten** (Lehre 26.04.2026 aus Prompt 149b): Die `formel`/`beispiel`/`erklaerung`/`faq`-Felder in `lib/rechner-config/<kat>.ts` sind selbst Template-Literals mit Backticks. Inline-Code-Backticks darin (z. B. `` `getVpi(jahr)` `` mitten im Erklärtext) schließen das umgebende Template-Literal vorzeitig → esbuild-Fehler `ERROR: Expected "}" but found "..."` beim Build. **Lösung:** Klartext oder typografische Apostrophe verwenden, statt Inline-Code. Bei zwingend benötigtem Monospace-Code: ggf. Feld vom Template-Literal `\`…\`` auf normalen String `'…'` umstellen — dann sind Backticks im Inhalt erlaubt. In der Praxis ist Klartext meist ausreichend, weil der Browser-Renderer ohnehin keine Backtick-zu-Code-Konvertierung macht.

18. **Süddeutsche Leitlinien als regionale Variante** (Lehre 25.04.2026 aus Welle 2 Stufe 3 Arbeit Audit P2-A10-1): Bei rechtssensitiven Rechnern mit OLG-Bezirks-Varianten (z. B. Süd-OLG Karlsruhe/München/Stuttgart/Bamberg/Nürnberg/Zweibrücken nutzen 45 % statt 3/7 = 42,86 % im Ehegattenunterhalt) ist regionaler Kontext ein Audit-Punkt. Bundesweite Pauschal-Berechnung kann für ⅓ Deutschlands rechnerisch falsch sein. **Empfehlung:** OLG-Region als optionale Eingabe (Default „bundesweit/3-7-Methode"), Hinweis im Erklärtext + FAQ. Bei Karlsruhe-Standort (Karstens Standort): Süd-OLG-Hinweis explizit in Beispielrechnungen.

19. **Audit-Bundle-Pattern via konsolidierte Markdown-Datei** (Lehre 26.04.2026 aus Welle 2 Stufe 3 Arbeit Block B Audit-Eingabe): Bei Audits mit vielen Files (>5) ist ein vorgeneriertes Bundle in `docs/audit-bundles/<thema>.md` mit allen relevanten Datei-Inhalten als Code-Blöcke effizienter als URL-Listen pro Datei. **Eine** `web_fetch`-URL → **alle** Files in einem Aufruf. Pflicht-Parameter bei Bundles über 100 KB: `text_content_token_limit: 300000` — Default reicht nicht und schneidet ohne sichtbare Warnung mitten im Inhalt ab. Generator-Skript unter `scripts/build-audit-bundle.ts` (npm run audit:bundle <name>) mit Bundle-Header (Generierungs-Datum, Datei-Liste mit Größen) und Bundle-Definitionen in `scripts/audit-bundles.ts`. Lib-Audit kann **nachgelagert** als Folge-Bundle abgehängt werden, wenn die Component+Konfig+Beispiel-Trio Konsistenz erlaubt — Beispiel-Werte aus dem Konfig-`beispiel`-Feld manuell nachrechnen reicht oft für indirekte Lib-Verifikation. Erste Anwendung: Block-B-Bundle mit 13 Files (149,4 KB), zweimal gefetched mit 300k-Limit, vollständig im Audit verarbeitet.

20. **Bei Begriffs-Korrekturen in Components grundsätzlich `grep -n` statt visuellem Scan** (Lehre 26.04.2026 aus Welle 2 Stufe 3 Arbeit Block B Patch-Application 153b → 153b-fix): Beim 153b-Patch (Werktage → Wochentage in `ArbeitstageRechner.tsx`) wurde eine zweite Stelle erst beim Apply gefunden: der `AiExplain`-`ergebnis`-Object-Key (Z. 229). Das Original-Audit hatte nur User-sichtbare UI-Texte (Result-Box-Label) erfasst. **Konsequenz:** Bei Begriffs-Korrekturen in Components vor dem Patch-Erstellen `grep -n '<begriff>' components/rechner/<Component>.tsx` über alle Vorkommen laufen lassen, statt nur visuell durchscannen. Treffer prüfen in: interne Object-Keys (`AiExplain`, `ErgebnisAktionen`), JSX-Strings, Schema.org-Felder, Meta-Tags, OpenGraph-Beschreibungen, ARIA-Labels. Audit-Berichte sollten alle Treffer als Sub-Items aufführen, nicht nur die offensichtlichsten zwei oder drei. Nachgelagertes 153b-fix war 30 Sekunden Arbeit — der Verlust war Zeit für Re-Build und Re-Deploy, nicht der Code-Edit.

21. **Wert-Recherche extern eindeutiger Werte direkt durch Claude + URL-Permission-Workflow** (Lehre 26.04.2026 aus Prompt 148c Mieterbund-Recherche und Block-B-Audit-Bundle-Workflow): Bei Werten, die durch Web-Suche eindeutig recherchierbar sind (Mieterbund Betriebskostenspiegel, BMF-Tabellen, Destatis-Veröffentlichungen, BDEW-Statistiken, Bundesnetzagentur-Festlegungen, Stiftung Warentest), kann Claude die Recherche direkt durchführen statt Wartepausen einzulegen. **Pflicht-Disziplin:** (1) Aktualität-Hinweis im Quellen-Verweis (welcher Stand, wann veröffentlicht), (2) zwei unabhängige Sekundärquellen für Konsistenz-Check, (3) Repo-Stand vor Patch-Generierung lesen. **URL-Permission-Workflow:** `web_fetch`-Permissions blockieren Pattern-Konstruktion auf URLs ohne User-Klartext-Freigabe — wenn Claude Repo-Pfade per Pattern braucht (z. B. `raw.githubusercontent.com/.../lib/rechner-config/X.ts`), muss Karsten die URL als Klartext im Chat pasten; Screenshot-OCR aus Bildern zählt nicht als Permission-Quelle. **Auto-Link-Artefakte vermeiden:** Bei Domain-Nennungen in Patch-Specs (biallo.de, kampmeyer.com, destatis.de) die UI-Markdown-Auto-Linkifizierung beachten — am sichersten als Klartext im Code-Block schreiben, beim finalen Reread gezielt nach `](http://` und `](https://` suchen. Konkret: Mieterbund Betriebskostenspiegel 2023 (2,51 EUR/qm Durchschnitt, bis 3,15 EUR/qm voll, +10 % gegenüber Vorjahr) wurde in 148c durch Claude direkt recherchiert (biallo.de Aug 2025 + kampmeyer.com Okt 2025 als zwei konsistente Sekundärquellen).

22. **Deterministischer vs. dynamischer Default bei Lib-Konstanten** (Lehre 27.04.2026 aus Prompt 152b-3 — feiertage.ts SSOT): Bei mathematisch-deterministischen Werten (Feiertage pro Jahr, kalendarische Berechnungen) ist `new Date().getFullYear()` als Default angemessen — anders als bei rechtlichen Stichtagen (`mindestlohn.ts`, `rente.ts`, `pfaendung.ts`), wo ein expliziter Switch über `getAktuelle…Parameter(stichtag)` zur Quelle gehört. **Daumenregel:** Stichtag-Konstante immer dann, wenn der Wert sich an einem konkreten Datum durch externe (legislative) Entscheidung ändert; dynamischer Lookup, wenn der Wert eine reine Funktion des Jahres ist (Ostersonntag-Spencer, Wochentag-Verteilung).

23. **Hydration-Safe Jahr-Dropdowns: statische Range im Modul-Scope** (Lehre 27.04.2026 aus Prompt 152b-2 — `ArbeitstageRechner.tsx`): Statische Range im Modul-Scope (`const JAHR_OPTIONEN = ['2024','2025',…,'2030']`) ist hydration-sicher. `new Date()` auf Modul-Ebene in `'use client'`-Components riskiert Mismatch zwischen SSR-Build und Client-Render (gegen 23:59 Server-Build / 00:01 Client-Hydration über Jahresgrenze). **Trade-off:** alle 4–7 Jahre ein Wartungs-Bump nötig. Akzeptabel für Dropdowns; nicht-akzeptabel für berechnungsrelevante Werte (siehe Lehre 23). Den Bump als TODO im jahreswerte-kalender.md festhalten, nicht im Code.

24. **Lazy-Loading vs. AdSense-Crawler-Sichtbarkeit** (Lehre 27.04.2026 aus Prompt 154 — AdSense-Ablehnung „Minderwertige Inhalte"): Content-relevante Sektionen (Erklärtext, FAQ, Disclaimer, Quellenangaben) NIEMALS in client-only Lazy-Wrappers verpacken. **Trigger:** Curl-Stichprobe auf `/finanzen/brutto-netto-rechner` ergab 5.497 Zeichen sichtbaren Text bei 140 KB HTML — der `<LazySection>`-Wrapper rendert bei SSR nur ein leeres Placeholder-`<div>`, Children erscheinen erst nach Hydration + IntersectionObserver. Der AdSense-Crawler hat Erklärtext (3–5 K Zeichen/Rechner) + FAQ deshalb nie gesehen. **Faustregel:** Lazy-Loading ist legitim für Bilder, Iframes, schwere Components mit Interactivity-Cost — aber NICHT für statischen Text-Content, der von Crawlern bewertet werden soll. SSR-Sichtbarkeit ist ein nicht verhandelbares Anforderungs-Kriterium für Content-Sektionen, das vor jeder Performance-Optimierung Vorrang hat.

25. **Klassen-Migration bei Wrapper-Removal** (Lehre 27.04.2026 aus Prompt 154 — `<LazySection className="no-print">`): Beim Entfernen einer Wrapper-Komponente, die nur ein `className`-Prop weitergibt (hier: `no-print`), Klasse auf alle direkt umschlossenen Kinder migrieren — nicht ersatzlos streichen. Sonst ändert sich Druck-Verhalten / Print-Layout / a11y-Sichtbarkeit unbeabsichtigt. Konkret in 154: Erklärtext + FAQ sollen weiterhin nicht in der Druckansicht erscheinen (Druckversion ist Berechnungs-Beleg, mehrseitiger Erklärtext-Druck wäre Anti-Pattern) — `no-print` deshalb auf beide `<section>`-Elemente einzeln migriert.

26. **E-E-A-T-Substanz aus interner Doku auf öffentliche Quality-Page übertragen** (Lehre 28.04.2026 aus Prompts 155+156 — E-E-A-T-Sprint nach AdSense-Ablehnung): Trust-Signale für AdSense / YMYL erfordern öffentlich sichtbare Darstellung des Audit-Workflows, der Primärquellen und der Stichtag-Logik. Die Substanz war bei Rechenfix bereits in der Audit-Methodik vorhanden, aber nur intern (in `welle-status-historie.md`, in `CLAUDE.md`, in den Verify-Skripten) dokumentiert. Auf eine öffentliche `/qualitaet`-Seite übertragen: kein neuer Audit-Aufwand, nur Sichtbar-Machen. Empfehlung für künftige Sites: Audit-Workflow von Anfang an mit öffentlicher Doku-Spur planen. **Quotient interne/öffentliche Doku** ist ein Trust-Signal-Risiko, das man früh mitdenken sollte.

27. **Audit-Cluster nach Memory-Priorität abarbeiten** (Lehre 28.04.2026 aus Prompt 151 — P3-Sammelbatch Block A): Wenn ein Audit-Bericht mehr P3-Items enthält als der Memory-Backlog priorisiert (in 151: 42 P3-Items im Audit, 17 davon im Memory priorisiert), gilt die Memory-Auswahl als Scope-Definition für den Sammelbatch. Nicht-priorisierte Items (im Audit-Bericht) bleiben als „Sammelrest" im Backlog für eine spätere Welle. **Vorteil:** Kein Scope-Creep beim Sammelbatch, klare Soll-Erwartung bei Pre-Check und Commit-Anzahl, atomare Cluster sauber abgegrenzt. **Pflicht-Disziplin:** Im Doku-Sync den Sammelrest explizit auflisten (welche Items, welche Cluster) und einen Trigger zum Aufgreifen markieren — nicht stillschweigend „nicht erledigt".

28. **UI-Toggle als Folge-Commit zum Konfigtext-Hinweis** (Lehre 28.04.2026 aus Prompt 150e — Süd-OLG-UI-Toggle ehegattenunterhalt): Bei rechtssensitiven Rechnern mit regionaler/methodischer Differenzierung kann ein Hinweistext-Patch (wie 150d „multiplizieren Sie näherungsweise mit Faktor 1,05") als pragmatischer Erststand sinnvoll sein, wenn der Audit-Befund konservativ als P2 eingestuft ist. Der Folge-UI-Toggle (150e) hebt das auf das funktional vollständige Niveau — dabei MUSS der ursprüngliche Workaround-Hinweis aktiv ersetzt werden, sonst stehen widersprüchliche Anweisungen nebeneinander („manuell × 1,05" vs. „Toggle nutzen"). **Pflicht beim Score-Hop:** Nach jedem Audit-Score-Hop von P2/Konfigtext zu P1/UI-Toggle gehört der Konfig-Refresh zum selben atomic Commit — nicht in einem späteren Folge-Commit, weil sonst der Live-Stand zwischenzeitlich widersprüchlich ist.

29. **Konsumenten-Sweep nach SSOT-Refactor verbindlich** (Lehre 29.04.2026 aus Validation-Sweep M3 SSOT-Konsumption): SSOT-Refactor-Sprints (Beispiele: Prompt 120 BAföG, Prompt 94a Kindergeld, Prompt 147 Strompreis) müssen die Konsumenten-Texte (config `erklaerung`/`faq`/`beispiel` + Component-Defaults) explizit in den Scope aufnehmen. Die Berechnung wird gefixt, aber die beschreibenden Texte bleiben pre-Refactor — Drift-Quelle Nr. 1 in der M3-Auswertung (14 von 14 Drifts in 3 Clustern stammten aus diesem Pattern). **Pflicht-Disziplin:** Bei jedem künftigen SSOT-Wert-Update eine Konsumenten-Greppung als Pflicht-Schritt im Refactor-Prompt aufnehmen — nicht als optionalen Folge-Sweep. Pattern durch M6 FAQ-Drift erneut bestätigt (DT-Mindestbedarf 482→486 + 4. Altersstufe ergänzt).

30. **Kindergeld-Dekompositionstexte: ET- vs. zusammen-Bezug nie mischen** (Lehre 29.04.2026 aus Validation-Sweep M3 Cluster B Kifb): Bei Kindergeld-/Kinderfreibetrag-Dekompositions-Erklärtexten gilt zwei klar getrennte Bezugssysteme (pro Elternteil vs. zusammen) niemals zu mischen. Die fehlerhafte Dekomposition `4.878 + 2.928 = 7.806` in finanzen.ts:1391 entstand durch Vermischung von `KIFB_GESAMT_EINZEL` (pro ET) mit `BEA_ZUSAMMEN` (zusammen). **Pflicht-Disziplin:** Bei Dekompositionen immer beide Bezugssysteme parallel ausweisen (sächlich/BEA × ET/zusammen → 4 Werte als Tabelle), niemals nur eines. Korrekte Form: pro ET 3.414 (sächlich) + 1.464 (BEA) = 4.878; zusammen 6.828 + 2.928 = 9.756. Faktor-2-Beziehung muss konsistent bleiben.

31. **Pre-1a-Konsumenten-Sweep vor Verify-Coverage-Bilanz** (Lehre 03.05.2026 aus Welle-4 M0 → M0b, Generalisierung von L-30): Ein existierendes `verify-X.ts` plus eine `lib/berechnungen/X.ts` impliziert NICHT, dass der zugehörige Rechner-Slug die Lib auch konsumiert. Component-Inline-Logik bei vorhandener Lib ist ein Schatten-Verify-Pattern: die Lib funktioniert isoliert, wird aber von keinem Component-File importiert, der Slug zeigt damit Inline-Berechnungslogik statt SSOT-Konsum. Coverage-Bilanzen müssen die Konsum-Kette `Lib → Component → Slug` end-to-end prüfen, nicht nur das Lib-Verify-Pattern. **Methodische Falle dabei:** Multi-Line-Import-Detection erfordert ein `from ['"]…lib/berechnungen/…['"]`-Regex; ein single-line `^import .* from`-Pattern übersieht alle Multi-Line-`import { … } from '…'`-Imports und produziert falsch-negative Schatten-Verify-Befunde (M0-Vorfall AfbgRechner: `import {\n  berechneAfbg, …\n} from '@/lib/berechnungen/afbg'` Z. 4–8 wurde übersehen, M0-Bilanz fälschlich um 1 Slug zu niedrig bilanziert). **Pflicht-Disziplin:** Coverage-Sweeps mit `from '…'`-Regex statt `^import`-Regex. Etabliert in Welle 4 M0b, ausgelöst durch AfbgRechner-Befund (Repo-weit jedoch 0 echte Schatten-Verify-Fälle — die Lehre ist präventiv für künftige Sweeps).

32. **TestCase-Helper-Type für Mixed-Type-Tests in Verify-Scripts** (Lehre 03.05.2026 aus Welle-4 M1b kindergeld-Hotfix + M1c inflation-Wiederholung): Verify-Scripts mit `cases: TestCase[]`-Pattern können Mixed-Type-Felder (z. B. `actual: number | null` vs. `expected: object | null`) zu TypeScript-Fehlern in der Vergleichs-Schleife führen, wenn der TestCase-Type strikt typisiert ist. Zwei Lösungen: **(a) Type-Variant** — TestCase-Helper-Type macht `null` direkt vergleichbar (`actual: T | null; expected: T | null` plus null-aware-Vergleich in der Auswertungs-Schleife); **(b) Boolean-Wrapper-Variant** — Tests verwenden Helper wie `const isNull = (v: unknown): number => v === null ? 1 : 0;` und vergleichen `actual: isNull(result), expected: 1` für Null-Erwartung bzw. `expected: 0` für Nicht-Null. **Pflicht-Disziplin:** Bei neuen Verify-Scripts mit Funktionen, die `T | null` zurückgeben, eine der beiden Varianten von Anfang an einplanen — der TS-Build-Fehler tritt erst beim Prebuild-Hook auf (`npm run build`) und kostet Re-Run-Zeit. M1b kindergeld nutzte (b) als Hotfix, M1c inflation nutzte (b) als robustere Erst-Konstruktion mit `isNull`-Helper. Beide Varianten gleichwertig, (b) ist debug-freundlicher (Counter-Wert sichtbar im Output), (a) ist semantisch näher am Test-Intent. Etabliert in Welle 4 M1b → M1c.

33. **Sanity-Check vor Lib-Drift-Behauptung in Verify-Scripts** (Lehre 03.05.2026 aus Welle-4 M1c inflation A-04 + M2a kuendigungsfrist UTC-Shift + M2c arbeitslosengeld B-02/B-04/E-02): Wenn ein Verify-Case fehlschlägt, **vor** Drift-Behauptung gegen unabhängige Hand-Rechnung oder Cross-Tool-Berechnung sanity-checken (Taschenrechner, externer Online-Rechner, Excel, BA-Original-PDF, Destatis-Reihen-Lookup, andere unabhängig verifizierte Lib-Funktion). **Test-Konstruktions-Fehler in der Erwartung sind häufiger als Lib-Drifts** — besonders bei Compound-Formeln, Steuer-Tabellen-Werten, Datums-Berechnungen mit Zeitzone und Tabellen-Lookup-Logik mit Stufen-Fallbacks. Konkrete Beispiele aus Welle-4: M1c inflation A-04 (Hand-Rechnung 5000/1.02^50 off-by-0,10 €, Lib mathematisch korrekt); M2a kuendigungsfrist (10 Datums-Tests genau 1 Tag früher durch `toISOString().slice(0,10)`-UTC-Shift in CEST/CET, Fix via `isoDateLocal`-Helper); M2c arbeitslosengeld B-02/B-04 (Tabellen-Stufenfehlschlag-Logik in Hand-Erwartung off — höhere Stufen fallen auf NIEDRIGERE Stufen, nicht auf Standard-Pfad zurück) + E-02 (Zone-2-Formel-Floating-Precision Δ 0,067 €, Fix via `berechneEStGrund`-Cross-Computation aus unabhängig verifizierter Lib). **Pflicht-Disziplin:** Vor jeder „Lib hat Drift"-Behauptung mindestens ein Sanity-Check gegen eine zweite unabhängige Quelle. Bei Cross-Computation aus einer anderen Lib zählt diese als „unabhängig", solange die Quell-Lib durch ein eigenes Verify-Script abgedeckt ist (nicht zirkulär gegen die getestete Lib selbst). Etabliert in Welle 4 M1c, durch M2a + M2c bestätigt.

34. **Lib-Realität schlägt Prompt-/Konfig-Erklärtext beim Verify-Schreiben** (Lehre 03.05.2026 aus Welle-4 M2a pendlerpauschale + kuendigungsfrist + M2b mutterschutz + elternzeit + M2c arbeitslosengeld): Beim Schreiben von Verify-Scripts dürfen Test-Cases nicht aus Prompt-Annahmen, Memory-Hinweisen oder Konfig-Erklärtexten abgeleitet werden, sondern ausschließlich aus der gelesenen **Lib-Realität** (exportierte Funktionen, Konstanten, Code-Pfade). Konfig-Texte in `lib/rechner-config/` (`formel`/`erklaerung`/`faq`) sind UI-Doku, keine Lib-Spezifikation. **Konkrete Diskrepanzen aus M2:** (a) Welle-3-Item-157 hat § 169 SGB IX, § 113 InsO, § 4 KSchG, EuGH Kücükdeveci, Mobilitätsprämie § 101 EStG als Norm-Zitate in den `kuendigungsfrist`/`pendlerpauschale`-Konfigs gepflegt; die Libs modellieren sie aber nicht — Tests dürfen sie nicht erwarten. (b) `pendlerpauschale.ts` verwendet bereits einheitlich 0,38 €/km (StÄndG 2025), nicht die alte Pre-Reform-Staffel 30/38 — Pre-Scoping-Annahme war veraltet. (c) `mutterschutz.ts` modelliert keine Fehlgeburt-Schutzfristen-Staffel (nur Komponenten-Erklärtext) und behandelt Behinderung wie Frühgeburt/Mehrlinge mit 12 Wo, kein +4-Wo-Sondermodell. (d) `elternzeit.ts` modelliert nicht § 17 Abs. 1 Urlaubskürzung, nicht § 17 Abs. 2 Übertragung explizit (zwei Phasen P1/P2 ohne Übertragungs-Logik), nicht § 15 Abs. 4 32-h-Korridor. (e) `arbeitslosengeld.ts` modelliert nicht § 155 Nebeneinkommen-Schwelle, nutzt für V/VI-Lohnsteuer eine grobe Approximation ×1,15 (echter PAP ~1,4–1,6) und KiSt pauschal 9 % ohne BY/BW-Sonderfall. **Pflicht-Disziplin:** Im Verify-Script-JSDoc-Header explizit die nicht-modellierten Tatbestände dokumentieren („Lib modelliert NICHT: …"); im Modul-Bullet die L-35-Diskrepanzen als Liste sammeln. Diskrepanzen werden als „Lib-Modelliert weniger als Konfig erklärt" akzeptiert — KEIN Bug-Fix-Sprint im Verify-Modul. Etabliert in Welle 4 M2a, durch M2b + M2c bestätigt. Generalisierung von L-32 + L-30 auf den Test-Case-Definitions-Schritt.

35. **Cross-Lib-Computation in Test-Erwartungen statt Hand-Rechnung bei verketteten Berechnungen** (Lehre 04.05.2026 aus Welle-4 M2c arbeitslosengeld E-02-Hotfix + M3a unterhalt-component): Wenn ein Verify-Script Lib A testet, deren Berechnung intern Lib B aufruft (die durch eigenes `verify-B.ts` bereits abgedeckt ist), dürfen die Erwartungswerte aus Lib B's verifizierten Funktionen gezogen werden, statt sie hand-zurechnen. Vermeidet Floating-Precision-Drifts in der Test-Konstruktion und nutzt die transitive Verifikations-Kette aus. **Beispiele:** M2c arbeitslosengeld E-02 Zone-2-Test (Δ 0,067 €) — manuelle Hand-Rechnung der Zone-2-Formel produzierte 325,787 € ESt, Lib gab 325,001 € (mathematisch korrekt nach exakter Formel-Implementation); Fix durch Cross-Computation: `expectedLstJahr = berechneEStGrund(14_400, 2026)` aus dem bereits via `verify-tarif-2026.ts` verifizierten `lohnsteuer.ts`/`einkommensteuer.ts` ziehen statt hand-zurechnen. M3a unterhalt-component bestätigt DT-Lib-Konsumption durch Component (Cross-Lib-Computation auf Component-Ebene als Frühwarn-System für Refactor-Drifts: 8 Tests verifizieren die DT-Lib-Imports). **L-36 ist die Strukturmuster-Schwester von L-34:** L-34 sagt „Sanity-Check vor Drift-Behauptung", L-36 sagt „Bei verketteten Libs gleich strukturell gegen die innere Lib testen statt Hand-Rechnung". **Pflicht-Disziplin:** Bei jedem neuen Verify-Script auf verkettete Lib-Aufrufe achten und Erwartungs-Cross-Computation einplanen; das vermeidet vorhersehbare Drift-Stürme bei komplexen Formel-Ketten. **Voraussetzung:** Die innere Lib muss durch eigenes Verify-Script abgedeckt sein (sonst entsteht zirkuläres Vertrauen — vgl. Lehre 22 zu Wert-Recherche-Disziplin). Etabliert in Welle-4 M2c (Commit `8af742c`), durch M3a verstärkt (`7fafdcf`).

36. **SSOT-Werte-Lookup vor Scoping-Schreiben** (Lehre 04.05.2026 aus Welle-5-Track-B B4-Pre-Phase-S2-Befund): Beim Schreiben von Scoping-Dokumenten dürfen Tarif-, Konstanten-, Schwellen- oder Stichtags-Werte nicht aus Memory rekonstruiert werden, sondern müssen explizit aus der Lib gelesen werden. **Konkretes Beispiel:** `welle5-track-b-scoping.md` Modul B4 nahm Zone-Grenzen 17.443 / 68.481 / 277.825 für die § 32a EStG 2026-Tarif-Zonen an — tatsächlich sind 17.443 / 68.481 die **2025er**-Werte (sichtbar in `berechneESt2025` Z. 95/99 in `lib/berechnungen/einkommensteuer.ts`). Korrekte 2026er-Werte standen in `berechneESt2026` Z. 70–89 (`z2_ende=17799`, `z3_ende=69878`, `z4_ende=277825`). Pre-Phase-S2-STOP fing die Drift, kostete aber ~10 Min Korrektur-Aufwand. **Pflicht-Disziplin:** Beim Scoping-Schreiben werden Werte explizit aus der Lib gegrep't und im Scoping mit Quellen-Zeile zitiert (z. B. `berechneESt2026` Z. 70–89). **Generalisierung:** L-32 (Multi-Line-Konsumenten-Sweep auf Verify-Coverage-Ebene) und L-35 (Lib-Realität schlägt Konfig-Erklärtext auf Verify-Cases-Ebene) werden durch L-37 auf den **Pre-Scoping-Schritt** ausgedehnt — drei Stufen der Audit-Pipeline (Scoping → Verify-Coverage → Verify-Cases) verlangen jetzt einheitlich Lib-Realität-Lookup statt Memory. **Pflicht in künftigen Scoping-Sprints:** vor jedem Werte-Soll-Patch ein SSOT-Lookup-Schritt im Pre-Phase-Plan, der die Werte explizit aus der Lib zitiert. Etabliert in Welle 5 Track-B B4, durch Pre-Phase-Befund S2 (B4-Code-Run vom 04.05.26).

37. **User-Eingabe-Pattern für externe Werte in Track-A-Slugs** (Lehre 04.05.2026, etabliert in Welle 5 Track-A-Closure nach sechs Datenpunkten Block-C + Tail): Bei Welle-2-Lib-Extraktionen aus Bestand-Components ist die Default-Erwartung, dass externe Marktwerte (Mietspiegel-Sätze, Hebesätze, Bodenrichtwerte, Marktzinssätze, Listenpreise, AfA-Nutzungsdauern, Vorjahres-Brutto, Pfandbrief-Renditen, Grenzsteuersätze) als User-Eingabe-Felder mit Hint-Text auf Primärquelle modelliert sind, **nicht** als statische Lib-Tabellen. **Konkrete Datenpunkte:** C1 Mietspiegel-€/m² User-Eingabe; C2 Hebesatz Default 500 % / Bodenrichtwert Default 200 €/m² User-Eingabe; C3 Pfandbrief-/Markt-Rendite User-Eingabe; D1 Listenpreis User-Eingabe; D2 Nutzungsdauer-Jahre User-Eingabe; D3 Vorjahres-Brutto + Grenzsteuersatz User-Eingabe (6/6 Bestätigungs-Datenpunkte). **Begründung:** rechenfix ist ein Schätz-Rechner für Selbst-Anwender, externe Werte sind drift-anfällig und marktbewegt — statische Tabellen wären Wartungs-Last. **Pflicht-Anwendung:** in künftigen Track-A-artigen Lib-Extraktionen Pre-Phase-Default-Erwartung User-Eingabe-Pattern; Statiktabellen nur als bewusste Ausnahme mit fachlicher Begründung (z. B. AfA-BMF-Tabellen-Default-Liste mit User-Override wäre legitim, volle Tabelle wäre Scope-Erweiterung). **Generalisierung:** L-37 + C1-Lehre + L-38 sind drei Pre-Phase-Pflichten für Welle-2-Lib-Extraktionen: L-37 (SSOT-Werte aus Lib lesen), C1-Lehre (Lib-Funktions-Boundary aus Bestand-Component klären), L-38 (User-Eingabe-Pattern als Default-Architektur). Etabliert in Welle 5 Track-A-Closure (04.05.26).

## Drei Pre-Phase-Pflichten für Welle-2-artige Lib-Extraktionen (etabliert nach Welle 5)

Bei Welle-2-artigen Sprints (Inline-Component-Logik in neue Lib extrahieren) gelten **drei Pre-Phase-Pflichten**, die zusammen das Risiko von Memory-Drift und Scope-Inflation eliminieren:

1. **L-37 — SSOT-Werte aus Lib lesen, nicht aus Memory rekonstruieren.** Beim Schreiben des Scoping-Dokuments und vor jedem Werte-Soll-Patch werden Tarif-, Konstanten-, Schwellen- und Stichtagswerte explizit aus der Lib gegrep't und mit Quellen-Zeile zitiert. **Anker:** B4-Pre-Phase-S2-Befund (2025er-vs-2026er-Tarif-Zonen).

2. **C1-Lehre — Lib-Funktions-Boundary aus Bestand-Component klären, nicht aus Norm-Erklärtexten ableiten.** In der Pre-Phase wird **vorab** geklärt, welche Methoden/Sondertatbestände/Bewertungs-Modelle die Component konkret implementiert. Nicht-modellierte Tatbestände werden als L-35-Diskrepanzen dokumentiert, nicht in der Lib-Extraktion ergänzt. **Anker:** C1-§559 (Modernisierungszuschlag in Konfig-Erklärtext, aber nicht in Component) — bestätigt durch C2 (3/6 BL-Modelle), C3 (1/2 BGH-Methoden), D1 (5/7 Methoden), D2 (5/5 Methoden), D3 (9/13 Förderkomponenten).

3. **L-38 — User-Eingabe-Default für externe Werte.** Default-Erwartung in der Pre-Phase: externe Marktwerte (Mietspiegel, Hebesätze, Bodenrichtwerte, Marktzinssätze, Listenpreise, AfA-Nutzungsdauern, Vorjahres-Brutto, Pfandbrief-Renditen, Grenzsteuersätze) sind als User-Eingabe-Felder mit Hint-Text auf Primärquelle modelliert. Statiktabellen sind bewusste Ausnahme mit fachlicher Begründung, nicht der Standard. **Anker:** 6/6 Bestätigungs-Datenpunkte aus Welle-5-Block-C+Tail.

**Reihenfolge in Pre-Phase:** L-37 zuerst (SSOT-Werte verifizieren) → C1-Lehre als zweites (Boundary klären) → L-38 als drittes (User-Eingabe-Pattern verifizieren). **Pflicht-Übergabe-Inhalt** pro Welle-2-Sprint: L-37-Werte-Tabelle + Methoden-/Komponenten-Bilanz + Pattern-Bestätigung.

**Welle-5-Aufwand-Datenpunkt:** Welle-2-Lib-Extraktionen brauchen real ~Faktor 3 weniger Aufwand als naiv-pessimistische Norm-Komplettmodellierung-Schätzungen (Block-C 200 Min vs. 600 Min Scoping, Tail 225 Min vs. 600 Min Scoping). Track-B-artige Drift-Fixes liegen bei Faktor ~1,2× (Welle-5-Track-B 3 h vs. 3,5 h Scoping). Refactor-only-Lib-internes-Item (z. B. Welle 6 W6.1) zwischen ~1,5× erwartbar.

## Unterhaltsrechner — Parameter 2026

**Zentrale Konstanten in `lib/berechnungen/duesseldorfer-tabelle.ts`:**
- Mindestbedarf 2026: 486 / 558 / 653 / 698 € (Altersstufen 0–5 / 6–11 / 12–17 / 18+)
- Kindergeld 2026: **259 €** (hälftig **129,50 €** exakt — nicht vorher runden!)
- Einkommensgruppen: 15 Stufen, Basis bis 2.100 € (100 %), Spitze ab 9.701 € (170 %)
- Selbstbehalt Kindesunterhalt (unverändert 2025→2026): 1.450 € erwerbstätig / 1.200 € nicht erwerbstätig / 1.750 € nicht-privilegiert
- Selbstbehalt Elternunterhalt NEU 2026 (BGH XII ZB 6/24): 2.650 € Kind / 2.120 € Ehegatte, 70 % des Mehreinkommens anrechnungsfrei
- Rundung: Tabellenwert und Zahlbetrag via `Math.ceil` auf volle Euro (DT-Regel), Elternunterhalt via `Math.floor` (zugunsten des Pflichtigen)

**Logik-Invarianten:**
- Volljähriges Kind (18+): einheitlicher Tabellenwert 698 €, unabhängig von Alter 18 oder 30. Der Erstausbildungs-Status ändert NUR die Kindergeld-Berechtigung, nicht den Tabellenwert.
- Höherstufung bei Kinderzahl ≠ 2: Opt-in, Default aus. +1 Gruppe bei 1 Kind, −1 Gruppe bei 3+ Kindern.
- Testfälle dokumentiert in `scripts/verify-unterhalt-2026.ts` (T1–T7, alle cent-genau).

**Rechtsquellen:**
- DT 2026: OLG Düsseldorf, gültig ab 01.01.2026
- Kindergeld: § 66 EStG
- Mindestunterhalt: § 1612a BGB + Mindestunterhaltsverordnung
- Elternunterhalt: BGH XII ZB 6/24 v. 23.10.2024

## Architektur-Regeln

### G14 — Ein Footer, dynamische Zahlen (Prompt 107b)
Genau eine Footer-Komponente site-weit: [components/layout/Footer.tsx](components/layout/Footer.tsx), ausschließlich vom Root-Layout ([app/layout.tsx](app/layout.tsx)) gerendert. Rechner- und Kategorie-Zahlen werden dynamisch aus [lib/rechner-config/client-data.ts](lib/rechner-config/client-data.ts) berechnet — nie hartcodiert.

Lint-Guard: `npm run lint:footer` ([scripts/check-footer.mjs](scripts/check-footer.mjs)) prüft beides:
- `footer-uniqueness`: genau 1 Footer-Datei in `{app,components}/**/*Footer*.{ts,tsx}` (ohne `.test.`, `.stories.`, `.d.ts`)
- `footer-hardcoded-count`: Footer-Content enthält kein Muster `<Zahl> Rechner in <Zahl> Kategorien`

Vollständige Guard-Tabelle (G1–G14) liegt in [.claude/skills/rechner-builder/SKILL.md](.claude/skills/rechner-builder/SKILL.md) Abschnitt „Qualitäts-Guards".

### CI-Hooks (prebuild)

Das `prebuild`-Script in [package.json](package.json) kettet folgende Checks, bevor der Next.js-Build startet:

1. `node scripts/check-footer.mjs` — Footer-Guards (G14)
2. `node scripts/check-jahreswerte.mjs` — Jahreswerte-Guards (Sprint 1.5, contextKeywords-basiert)
3. `node scripts/slug-drift-scan.mjs` — Slug-Drift-Guard (Prompt 132.6, um Meta-Routen-Check erweitert in Validation-Sweep M4): prüft die gesamte Codebase gegen (a) SSOT-Slugs aus `lib/rechner-config/*.ts` für `/<kategorie>/<slug>`-Pfade; (b) `META_ROUTES`-Set für Single-/Two-Segment-Top-Level-Cross-Links (`/qualitaet`, `/admin/affiliate-stats` etc.). Schlägt fehl, wenn ein Pfad weder in SSOT/META_ROUTES noch in einer statischen Route existiert und nicht explizit whitelisted ist. Ad-hoc via `npm run lint:slugs` oder mit `VERBOSE=1` für Status-Zeile auch bei Grün.
4. `npx tsx scripts/generate-client-data.ts` — Client-Data-Generation

Reihenfolge ist bewusst fail-fast: Schlägt ein Lint-Check fehl, wird die teurere Client-Data-Generation gar nicht erst gestartet. Greift lokal bei `npm run build` **und** auf Vercel bei jedem Deploy. Fehler blockieren den Build — kaputte Footer, veraltete Jahreswerte oder tote Slug-Links erreichen nie die Produktion.

**Rechtstexte (seit 30.11.2026):** Wer `/impressum`, `/datenschutz`, `/nutzungsbedingungen`, `/barrierefreiheit` oder `/ki-transparenz` ändert, macht dafür einen eigenen Commit mit `recht:`-Präfix und trägt eine Zeile in die erste Tabelle von `docs/rechtstexte/aenderungshistorie.md` ein (Datum = sichtbares Stand-Datum, Seite in Backticks) — auch mitten in einer Welle und auch dann, wenn ein anderer Guard die Änderung erzwingt (etwa `check-ki-generatoren.mjs` bei einem neuen Generator). `scripts/check-rechtstexte-stand.mjs` bricht den Build ab, wenn das Stand-Datum einer dieser Seiten keine Zeile mit Seite und Datum hat. Anlass: Welle 220 (`6df6411`) rückte das Stand-Datum von `/ki-transparenz` ohne beides; Susanne Recht fand es am selben Tag. Änderungen ohne neues Stand-Datum fängt der Guard nicht; für sie gilt die Regel genauso.

#### Vercel `ignoreCommand` — Doku-only-Pushes überspringen den Build (CPU-Spar)

`vercel.json` enthält einen `ignoreCommand`, der reine Doku-Pushes (nur `docs/**`, `*.md`, `.github/**`) vom Build ausschließt. **Wichtig (Lehre 14.06.2026):** Der Guard difft seit dem Fix gegen **`VERCEL_GIT_PREVIOUS_SHA`** (= letzter *erfolgreich deployter* Commit auf dem Branch), NICHT mehr nur gegen `HEAD^..HEAD`. Grund: Bei der Sub-Wellen-Konvention (Commit 1 Content, Commit 2 Doku) war die Branch-Spitze immer ein `docs`-Commit; die alte `HEAD^..HEAD`-Prüfung sah dann nur Doku und übersprang den Build **trotz Content im darunterliegenden Commit** — fünf W19-Goldstandard-Rechner (t06–t10) lagen so unbemerkt unbebaut auf `main`. Die Range-Prüfung gegen den letzten Deploy fängt jeden Content-Anteil im gesamten Push (und über mehrere übersprungene Deploys hinweg). Fällt `VERCEL_GIT_PREVIOUS_SHA` weg (erster Deploy / nicht exponiert), baut der Guard sicherheitshalber (`exit 1`). **Folge:** Content+Doku dürfen weiter getrennt committet werden; reine Doku-Syncs überspringen den Build weiterhin korrekt.

**Getrennt committen heißt nicht getrennt pushen (gemessen 06.09.2026).** Code- und Historie-Commit gehören in **einen** Push. Vercel legt eine Deployment **je Push** an, nicht je Commit, und der `ignoreCommand` vergleicht gegen den zuletzt ausgelieferten Stand, nicht gegen `HEAD^`. Die Deployment trägt deshalb den SHA des **Kopf**-Commits — bei dieser Konvention also den des Historie-Commits, obwohl der Code im vorangehenden Commit steht. Gemessen am Push `aaa6414..89e73a1`: genau eine Deployment, SHA `89e73a1`, Zustand READY; `92c46bf` mit der eigentlichen Code-Änderung hat nie eine eigene Deployment erhalten. Eine Commit-Nachricht, die behauptet, „der Code-Commit deployt", beschreibt die Mechanik falsch — gebaut wurde, weil `app/impressum/page.tsx` im Diff des **gesamten Pushes** lag. Wird der Historie-Commit dagegen **allein nachgeschoben**, nachdem der Code-Commit bereits ausgeliefert ist, ist sein Diff docs-only und der Build wird übersprungen; die Code-Änderung erreicht das Netz nicht. Genau das ist bei `0803d16` passiert (Deployment CANCELED) und war der Anlass für die `public/**`-Ergänzung in `194ed7a`.

#### Whitelist-Regel für `slug-drift-scan.mjs`

Neue Einträge in `WHITELIST` (Rechner-Drifts) **und** `META_WHITELIST` (Meta-Routen-Drifts, M4) des Drift-Scans erfordern **explizites Karsten-OK** und einen Kommentar pro Eintrag (warum bewusste Ausnahme, welcher historische Kontext). Ohne Karsten-OK bitte stattdessen den Drift fixen. Hintergrund: Jeder Whitelist-Eintrag friert eine Drift-Ausnahme permanent ein und schwächt den Schutzmechanismus. Aktuell 6 Einträge gesamt (4 × WHITELIST: 3 dokumentierte historische Referenzen + 1 Regex-False-Positive bei Shortform-Notation; 2 × META_WHITELIST: Pattern-Beispiel `[text](/pfad)` im Markdown-Renderer-Code-Kommentar + Self-Reference auf dieses Pattern in CLAUDE.md selbst — siehe Script-Kommentare).

#### Meta-Routen-Pflege bei neuer statischer Route (M4)

Bei jeder neuen statischen Route unter `app/<route>/page.tsx` (oder `app/<route>/<sub>/page.tsx`) muss der Eintrag in `META_ROUTES` (`scripts/slug-drift-scan.mjs`) ergänzt werden — sonst bricht der Build, sobald die Route irgendwo intern verlinkt wird. Format: Pfad ohne führenden Slash, Single- oder Two-Segment-Strings (Exact-Match, kein Prefix-Wildcard). Pflege-Disziplin analog zur SSOT-Slug-Pflege in `lib/rechner-config/*.ts`.

### Prüfskripte: `npm run verify:alle` und GitHub Actions (seit Welle 186)

- `npm run verify:alle` (`scripts/verify-alle.mjs`) führt alle `scripts/verify-*.ts` aus, bis zu vier parallel, Exit 1 bei Rot. `prebuild` startet nur wenige davon; bis Welle 186 liefen die übrigen nur von Hand, und zehn waren über Monate unbemerkt rot.
- **Pflicht:** Vor jedem Commit, der Rechenlogik (`lib/`), Rechner-Komponenten, Rechner-Texte (`lib/rechner-config/`) oder Prüfskripte ändert, muss `npm run verify:alle` grün sein. Das gilt auch für Einzeländerungen außerhalb einer Welle, etwa einen neuen VPI-Monatswert.
- **GitHub Actions** (`.github/workflows/pruefskripte.yml`): `verify:alle` läuft bei jedem Push auf `main` (außer reinen Doku-Änderungen) und täglich um 04:17 UTC, je einmal mit `TZ=Europe/Berlin` und `TZ=UTC`. Der tägliche Lauf fängt Stichtage, an denen sich ein Wert ohne Code-Änderung ändert. Ein roter Lauf blockiert kein Deploy; GitHub meldet ihn per E-Mail an Karsten. Ein roter Lauf hat Vorrang vor neuer Arbeit.
- `tsx` ist feste devDependency mit exakter Version. `verify-alle.mjs` startet ihn aus `node_modules` und bricht mit einem Hinweis ab, wenn er fehlt; `npx tsx` im `prebuild` nimmt dieselbe Version, statt bei jedem Build die neueste zu laden. Ein Update von `tsx` ist eine eigene Änderung mit `npm install --save-dev --save-exact tsx@<Version>` und anschließendem `verify:alle`.

## Architektur-Notes (dokumentierte technische Schulden)

### Zirkulärer Import brutto-netto ↔ lohnsteuer
**Status:** bekannt, seit Prompt 101. BBG-Werte in [lib/berechnungen/lohnsteuer.ts](lib/berechnungen/lohnsteuer.ts) bleiben inline (`101400` / `69750`), weil ein direkter Import aus `brutto-netto.ts` einen Zyklus erzeugen würde — `brutto-netto.ts` konsumiert bereits `berechneLohnsteuerJahr` aus `lohnsteuer.ts`.

**Saubere Lösung (nicht umgesetzt):** BBG-Konstanten in eine eigene Datei `lib/berechnungen/bbg.ts` auslagern, aus der sowohl `brutto-netto.ts` als auch `lohnsteuer.ts` konsumieren. Breche die Abhängigkeitskette an der richtigen Stelle.

**Warum nicht jetzt:** Architektur-Change würde mehrere Dateien berühren und müsste über einen dedizierten Refactor-Prompt laufen. Kandidat für Ausführung, wenn die nächste BBG-Änderung ansteht (vermutlich 01.01.2027).

**Workaround bis dahin:** Beim jährlichen Audit (Dezember) **beide Stellen** synchron aktualisieren. Im [docs/jahreswerte-kalender.md](docs/jahreswerte-kalender.md) als "BBG hat Doppel-Pflege"-Eintrag dokumentieren.

## Gesperrte Prompts (Stand April 2026)

Folgende Prompts **dürfen nicht ausgeführt werden**, bis AdSense-Freigabe erfolgt:

- **Prompt 68** (Google CMP + Consent Mode v2) — CookieBanner.tsx bleibt bis dahin als primäres Consent-Tool
- **Prompt 85** (AdSense-Script ohne `data-nscript`-Warning) — Script-Loader-Änderung könnte AdSense-Review beeinträchtigen

Reihenfolge nach Freigabe: erst 85 (Warning wegräumen), dann 68 (CMP dazu).

## Prompt-Verzeichnis (Stand: Batch 41)
- **70a–70d** — Meta-Description Kürzung (Alltag, Arbeit/Auto, Finanzen, Gesundheit/Mathe) ✅
- **71a/71b** — entfallen
- **72** — Live-Verifikation aller 16 gekürzten Meta-Descriptions ✅
- **73** — Meta-Description `/ueber-uns` gekürzt ✅
- **74** — CLAUDE.md aktualisiert ✅
- **78a** — Accessibility: Farbkontraste WCAG 2.1 AA ✅
- **78b** — Accessibility: Heading-Hierarchie ✅
- **78c** — Accessibility: Select-Labels (htmlFor) ✅
- **78d** — Accessibility: Skip-Link ✅
- **78e** — Accessibility: aria-live-Region für Live-Ergebnisse ✅
- **78f** — Accessibility: RadioToggleGroup (Custom-Toggles → native Radios) ✅
- **78g** — Accessibility: Barrierefreiheitserklärung `/barrierefreiheit` ✅
- **78g-hotfix** — Schlichtungsverfahren aus BfE entfernt ✅
- **78h** — Accessibility: TabGroup (WAI-ARIA Tabs Pattern) ✅
- **78i** — Dokumentations-Update nach A11y-Offensive ✅
- **78j** — Accessibility: Fokus-Lenkung "Fix erklärt" Disclosure ✅
- **Batch 39** — Kochen: Pizzateig-Rechner + Brotback-Rechner (Bäckerprozente) ✅
- **Batch 40** — Kochen: Alkoholgehalt-Rechner + Nährwert-Rechner ✅
- **Batch 41** — Kochen: Zucker-Umrechner + Gefrierdauer-Rechner ✅
- **86** — Jahresparameter-Audit 2026 (Grep-basiert, Report `docs/jahresparameter-audit-2026-04.md`) ✅
- **87** — Bug-Fix-Batch 1–8: 4 Sekundär-Rechner auf zentrale Libs, Soli-Freigrenze in `kindergeld.ts`, Rentenwert-Stichtag-Switch ✅
- **88** — Mindestlohn 12,82 → 13,90 €, neue SSOT `mindestlohn.ts` mit 2027-Switch auf 14,60 € ✅
- **89** — Kindergeld 255 → 259 € Metadaten-Batch (13 Stellen) ✅
- **90** — Hilfetext-Batch H1/H3/H5/H9–H12 (BBG, JAEG 77.400 €, Zusatzbeitrag 2,9 %, D-Ticket 63 €, Zigaretten 2026) ✅
- **91** — Pfändungstabelle 01.07.2026 vorab via Stichtag-Switch (BGBl. 2026 I Nr. 80) ✅
- **92** — Doku-Sync CLAUDE.md / Projekt-Referenz / SKILL.md nach Audit 2026 ✅
- **93** — RentenRechner UX: Rentenwert prominent + Stichtag-Callout 01.07.2026 ✅
- **94** — SSOT Steuer-Rechner: Splitting/Kindergeld/Abfindung auf zentrale Libs; erfundener Steuerklassen-Faktor in abfindung.ts gelöscht; Soli-Milderungszone zentral ✅
- **94a** — Stufe-1-Bugfixes: Pendlerpauschale einheitlich 0,38 €/km (Reform 2026), Kifb von erfundenen 15.612 € auf korrekte 9.756 €, Splitting WK+SA pro Partner ✅
- **95** — Stufe-2 SV-Bugfixes: Witwenrente-Rentenwert 39,32→`getAktuellerRentenwert`, ALG-Soli mit Freigrenze/Milderung, Rentenrechner BBG-Hinweis, Krankengeld-BBG und Rente-ESt auf zentrale Libs ✅
- **96** — `.card` Hover-Utility um `focus-visible` + `prefers-reduced-motion` erweitert ✅
- **96a** — Transform aus `.card` Hover entfernt, reine Shadow-Animation (Text bleibt scharf) ✅
- **97** — Doku-Sync nach Welle-1-Audit (CLAUDE.md + SKILL.md + Projekt-Referenz) ✅
- **98** — Jahreswerte-Kalender als Governance-Dokument (`docs/jahreswerte-kalender.md`) ✅
- **99** — Pre-Deploy-Lint-Script `scripts/check-jahreswerte.mjs` ✅
- **99a** — GmbhGfRechner Soli-Milderungszone (P1, durch Lint entdeckt) ✅
- **99b** — GmbhGfRechner Splittingtarif-Toggle + SV-Sätze/KiSt SSOT ✅
- **99c** — WK-Pauschale SSOT (7 Dateien) + Lint `contextKeywords` + PKV-Beitrag Eingabefeld ✅
- **100** — Stufe-1.5 P1-Pass: steuererstattung Pendler 0,38 + Tarif, nebenjob Soli+§32a+KiSt, spenden Differenz-Methode ✅
- **101** — Stufe-1.5 SSOT-Konsolidierung: Soli-Lint, KiSt-Bundesland Steuerprogression, 5 Libs refactored ✅
- **102** — Doku-Delta-Sync nach Stufe 1.5 (CLAUDE.md + SKILL + Projekt-Referenz) ✅
- **103** — Canonical-Diagnose: bereits sauber, Prompt geschlossen ohne Fix ✅
- **104** — Crawl-Discovery: Sitemap-`lastmod` via git-log, Priority-Staffelung, Kategorie-H1 mit Count + 2026 ✅
- **105** — 9 Kategorie-Einleitungen live (je 180–220 Wörter, `{COUNT}`-Platzhalter, Markdown-Links) ✅
- **106** — 3 neue Awin-Partner platziert: hotel.de (16018), burda-Zahnzusatz (121064), eventfloss-berlin (27722) ✅
- **107b** — Lint-Guards `lint:footer` (footer-uniqueness + footer-hardcoded-count), Guard G14 ✅
- **107c** — `prebuild`-Hook kettet `check-footer` + `check-jahreswerte` + `generate-client-data`; Repo-Housekeeping (gitignore, `docs/audit-arbeitspapiere/`) ✅
- **108** — Doku-Sync nach Sprint 20.04.2026 ✅
- **109** — Welle 1 Stufe 3 Audit (Familie + Arbeitsrecht, 6 Rechner, Bericht + Testfälle) ✅
- **110** — AdSense-Basis-Loader in `<head>` für Crawl-Erkennung ✅
- **111** — Welle 1 Stufe 3 P1-Pass: Elterngeld 175k-Grenze + Ersatzrate aus Netto vor Geburt + 2770-Deckel; Minijob Rentenpunkte-Divisor SSOT `DURCHSCHNITTSENTGELT_2026` ✅
- **111a** — UX-Polish: 2.770-€-Deckel-Hinweis im Elterngeld-Aufschlüsselungsblock (kontextabhängig) ✅
- **112** — Welle 1 Stufe 3 P2-Pass: Mutterschutz-Minijob-Familienvers., Kündigungsfrist-Fristende (BAG 10 AZR 64/17; in Welle 189 zurückgenommen, maßgeblich ist der Zugang der Kündigung), Teilzeit-Vollzeit-Tage-Input + § 5 Abs. 2 BUrlG-Rundung (Teilzeit + Urlaubstage), Minijob Stichtag-Switch `MINDESTLOHN`; Bonus: Rentenrechner-SEO auf 2026er Werte ✅
- **113** — Stufe 3 Abschluss: SSOT-Cleanup (`_helpers.ts` neu mit `rundeBuRlGKonform` + `WOCHEN_PRO_MONAT`, `BUNDESLAENDER`-Dedup) + P3-Polish (Elterngeld-Plus-Block, Mutterschutz-Hint, Kündigungsfrist-Kommentar, Minijob-FAQ); Welle 1 Stufe 3 formal abgeschlossen ✅
- **114** — Welle 1 Stufe 4a Audit (Spezial-Steuer, 8 Rechner, Bericht + Testfälle in `docs/audit-arbeitspapiere/`, kein Code-Fix): 6 P1 + 12 P2 + 11 P3; MidijobRechner als Hot Spot (BE-Formel falsch, Steuerklassen-Faktor × 1,15 erfunden, Soli-Wiederholungs-Bug); Erbschaft+Schenkung § 19 Abs. 3-Härtefall fehlt ✅
- **115a** — Midijob komplett saniert: neue SSOT-Lib `midijob-uebergang.ts` (§ 20a SGB IV, Stichtag-Switch für UG); BE-Formel gefixt (P1), LSt via `berechneLohnsteuerJahr` statt × 1,15 (P1), Soli via `berechneSoli` (P1); SV-SSOT-Imports, PV 1,7→1,8 %, PV-Kinderabschlag-Input, KiSt-Bundesland-Dropdown ✅
- **115b** — Analyse Lohnsteuer-Kl.V/VI-Bug in `berechneLohnsteuerJahr` (nur Analyse, kein Fix; `docs/audit-arbeitspapiere/lohnsteuer-v-vi-analyse.md`) ✅
- **115b2** — Fix Lohnsteuer-Kl.V/VI via empirischer Lookup-Kalibrierung (20 BMF-Stützpunkte, Δ=0 an Stützpunkten, UI-Hinweis auf 3 Rechnern, Verifikations-Script `scripts/verify-lohnsteuer-vvi.ts`) ✅ **Abgelöst von Prompt 118.**
- **115c** — Stufe-4a P1-Rest (3 Bugs): Härtefall § 19 Abs. 3 ErbStG zentral als `berechneErbStMitHaertefall` + `ERBST_TARIF_STUFEN` (Schenkungssteuer importiert); AfA degressiv ab 2026 gated mit Fallback auf linear + Warn-Banner (§ 7 Abs. 2 EStG n.F.); Firmenwagen Plug-in-Hybrid CO₂/Reichweite-Bedingungen als conditional UI-Block mit Fallback auf 1 %-Regel (§ 6 Abs. 1 Nr. 4 S. 2 Nr. 3 EStG); Regressions-Script `scripts/verify-erbst-haertefall.ts` mit 11 grünen Testfällen ✅
- **115d** — Firmenwagen-Vergleichs-Tabelle: aktive Spalte markieren + Hybrid-Bedingungs-Fußnote. UX-Fix zu 115c-Widerspruch (Hauptblock zeigte Fallback-Wert, Tabelle weiterhin Idealfall → zwei Hybrid-Zahlen untereinander). Keine Änderung an Rechenlogik, nur UI. ✅
- **116** — Stufe-4a P2-Pass (8 Bugs): ErbSt § 14-Kumulation (Gesamterwerb + proportionale/tatsächliche Vorsteuer-Anrechnung, ER-04 von 67.500 → 39.706 €) + Hausrat-FB § 13 ErbStG (41k Kl. I / 12k Kl. II+III, ER-03); SchenkSt Enkel-Differenzierung (enkel-eltern-tot 400k FB, SS-02) + Hausrat-FB Kl. II/III (SS-03) + Schwieger-/Stiefeltern + Geschiedener Ehepartner als neue Optionen; AfA Degressiv-Deckel 25 → 20 % + neue Methode Wohngebäude-5 (§ 7 Abs. 5a EStG, 5 % linear p. a. über 20 Jahre); Midijob-UNTERGRENZE aus Modul-Scope in Komponenten-Scope verschoben (Stichtag-Robustheit 01.01.2027). Regressions-Script auf 15/15 erweitert. ✅
- **117** — Stufe-4a P3-Pass (7 UX-Polish-Items): KESt Bundesland-Dropdown + Verlustverrechnung Zwei-Töpfe § 20 Abs. 6 EStG; ErbSt Versorgungsfreibetrag-Staffel § 17 Abs. 2 ErbStG für Kinder (altersabhängig); AfA Sammelposten-Pool § 6 Abs. 2a EStG als 5. Methode; Firmenwagen Info-Block zu Grenzsteuersatz + KiSt/Soli-Vereinfachung; MwSt Gastronomie-19-%-Rückkehr-Hinweis bei 7-%-Auswahl; Midijob F-Faktor-Dokumentation + Jahreskalender-Eintrag. Fünf weitere P3 ins Backlog verschoben (siehe welle1-stufe4a-bericht.md Nachtrag 117). ✅
- **118** — Lohnsteuer-Voll-PAP-Refactor via ITZBund-XML-Pseudocode: 1:1-Port nach TypeScript in `lib/berechnungen/_lohnsteuer-pap-2026.ts` (decimal.js). 24 Methoden aus dem offiziellen BMF-Programmablaufplan 2026 (40 Seiten PDF entsprechen 1396 Zeilen XML, SHA256 verifiziert). Δ = 0,00 € an allen 20 BMF-Stützpunkten der 115b2-Lookups. `berechneLohnsteuerJahr` delegiert vollständig an PAP, Grundtarif-Vereinfachung + Lookup-Tabellen entfernt (Archiv unter `_lookup-archiv/`). UI-Toleranz-Hinweise aus BruttoNetto/Lohnsteuer/Midijob entfernt. Jährlicher Update-Prozess in `docs/referenzen/itzbund-README.md`. ✅
- **119** — Welle 1 Stufe 4b Audit (Sozialleistungen, 4 Rechner BAföG/Wohngeld/Bürgergeld/Pfändung, Bericht + Testfälle in `docs/audit-arbeitspapiere/`, kein Code-Fix): **9 P1 + 7 P2 + 6 P3**. Hot Spots: BAföG mit systematisch veralteten Bedarfssätzen (Höchstsatz Code 1.056 € vs. Soll 992 €), Wohngeld mit 35 veralteten Höchstbetragszellen + 4 fehlerhaften Freibetragsregeln (Einkommens-Pauschale 10 % statt 30 %, Schwerbeh.-FB 150 statt 125, Alleinerziehend-FB pauschal statt pro Kind, Erwerbstätigen-FB 20 % statt pauschal 83 €), Pfändung mit Pauschalquote statt amtlicher 10-€-Stufen-Tabelle. Bürgergeld-Regelsätze 2026 korrekt (Nullrunde ✓). 3 SSOT-Kandidaten: bafoeg-parameter.ts, wohngeld-parameter.ts, buergergeld-parameter.ts. ✅
- **120** — Stufe-4b P1-Pass (9 P1-Bugs): BAföG Bedarfssätze 934→855 (= 475+380) + KV-Zuschlag 94→102 + PV-Zuschlag 28→35 (Höchstsatz jetzt 992 € statt 1.056 €); Wohngeld alle 35 Höchstbetragszellen nach § 12 WoGG Anlage 1 (Dynamisierung 01.01.2025) + 4 Freibetragsregeln § 17 WoGG (Einkommens-Pauschale 10→30 %, Schwerbeh-FB 150→125 €, Alleinerziehend pauschal→110×Kinderzahl, Erwerbstätig 20 % Brutto→pauschal 83 €/Mo); Pfändung amtliche 10-€-Stufen-Tabelle durch Netto-Abrundung reproduziert (keine Tabellen-Portierung nötig) + `GRUNDFREIBETRAG`-Modul-Scope durch Getter ersetzt. 3 Verify-Scripts: 5/5 + 41/41 + 17/17 grün. ✅ **Wohngeld-Teil teilweise in 120a revidiert.**
- **120a** — Wohngeld-Hotfix nach User-Cross-Check gegen BMWSB-Rechner (Δ +46 €/Mo bei WG-01). Drei Bugs: (a) UI-Display-Bug „Pauschalabzug 10%" vs. Lib-intern 30%, (b) Tarifformel-Bug — KOEFFIZIENTEN seit ~2022 nicht aktualisiert, jetzt 1:1 aus Anlage 2 WoGG (BGBl. 2024 I Nr. 314) für 1-12 Haushaltsmitglieder + Mindestwerte M_min/Y_min aus Anlage 3 + Rundung kaufmännisch auf volle Euro, (c) Verify-Script-Anti-Pattern — Prompt-120-Tests waren zirkulär gegen Lib-Werte, jetzt gegen § 12/17/19 WoGG + BMWSB-Oracle als externe Referenzen. **Rollback mehrerer 120-Freibetrags-„Korrekturen"**: § 17 Nr. 1 WoGG = Schwerbehindert 1.800 €/J = 150 €/Mo (NICHT 125), § 17 Nr. 3 = Alleinerz. 1.320 €/J **pauschal** (nicht pro Kind), § 17 enthält keinen Erwerbstätigen-FB (83 €/Mo-Wert war Fehlannahme, jetzt No-Op). Klima-Komponente § 12 Abs. 7 an Heizkostenpauschale § 12 Abs. 6 gekoppelt. 42/42 grün. **Cliffhanger am Nachmittag:** 2P-Cross-Check zeigte weitere Abweichung (2P/2.300/500/IV → 98 vs. BMWSB 72 €), Diagnose = Architektur-Bug in §§ 14-16-Pro-Person-Behandlung. Hybrid-Plan beschlossen (120d + 120c Juni 2026). ⚠️
- **120d** — Wohngeld-Hybrid Teil 1: `/finanzen/wohngeld-rechner` ersetzt durch statische Erklärseite in `app/finanzen/wohngeld-rechner/page.tsx` (Server Component, gewinnt gegen dynamische Route, zusätzlich in `generateStaticParams` per `STATISCHE_OVERRIDES`-Set ausgeschlossen). Oberhalb H1: Hinweis-Banner mit Link zum offiziellen BMWSB-Wohngeldrechner. Inhalt: Anspruchserklärung, Mietstufen I–VII, Höchstbeträge-Tabelle (Werte aus `HOECHSTBETRAEGE_WOGG_2026`/`ZUSCHLAG_PRO_PERSON_WOGG_2026`, neu exportiert — kein Daten-Duplikat), Rechengang paraphrasiert, Beispielrechnung 215 €, 5 FAQ (Frage 5 transparent zum Refactoring), Weiterführende Links. Schema.org FAQPage + BreadcrumbList, KEIN Calculator-Schema. Lib nur STATUS-Dateidoc-Kommentar + zwei Getter-Exports. Lib-Refactoring + Rollback auf dynamische Route als Prompt 120c reserviert (Juni 2026, parallel zu Bürgergeld → Neue Grundsicherung 01.07.2026). ✅
- **120d-fix** — Vier fachliche Textkorrekturen in `app/finanzen/wohngeld-rechner/page.tsx`: Rechengang Schritt 4 (korrekt aufrunden auf volle Euro nach § 19 Abs. 2 WoGG i.V.m. Anlage 3 statt "Mindestwohngeld-Prüfung" + kaufmännisch), Rechengang-Schluss (wohngeldrechtliche Haushaltszusammensetzung statt Bedarfsgemeinschaft), FAQ 2 Einkommensgrenzen (keine Zahl-Faustregel, Verweis auf BMWSB), FAQ 4 Rückwirkung (§ 25 Abs. 2 WoGG + § 25 Abs. 3 / § 27 Ausnahmefälle statt pauschale Drei-Monats-Regel). FAQ-Array als single source of truth — Änderungen propagieren automatisch in Schema.org-JSON-LD. ✅
- **121** — Stufe-4b P2-Pass + SSOT für BAföG/Bürgergeld/Pfändung (ohne Wohngeld — läuft als Explainer bis 120c/Juni): Neue SSOT-Libs `bafoeg-parameter.ts` + `buergergeld-parameter.ts` mit Stichtag-Switch-Pattern (BAföG single-bucket mit Skeleton für WS 2026/27, Bürgergeld mit H1+H2-Bucket für 01.07.2026 „Neue Grundsicherung"; H2-Parameter identisch zu H1 als Skeleton bis Gesetzestext). BAföG-Anrechnungsquote § 25 Abs. 6 als Funktion der Geschwister (0,50 − 0,05/Kind mit min/max-Clamp). Recherche-Korrektur zum Prompt: Antragsteller zählt NICHT selbst als „Kind" (bestätigt § 25 Abs. 6 + BMBF-FAQ) — bei 0 Geschwistern Quote 0,50 statt vorher hartkodiert 0,45. Bürgergeld-Mehrbedarfe § 21 SGB II alle 6 Tatbestände (Abs. 2/3/4/5/6/7) mit korrekter Alleinerziehend-Kombinations-Logik (max(Nr.1 36 %, Nr.2 12 %/Kind), 60 %-Deckel) + altersgestaffelter Warmwasser-Prozentsatz. UI-Erweiterungen: aufklappbare „Weitere Bedarfe"-Sektion mit 4 Checkboxen + 2 Euro-Feldern, KdU-Angemessenheitshinweis § 22 SGB II als dezenter Info-Block. Pfändung: Monat-Picker „Stichtag" mit Default = heute. Drei neue Verify-Scripts: 16/19/5 grün, alle gegen externe Gesetzesreferenzen (nicht-zirkulär). ✅
- **121-fix** — Bürgergeld-Rechner UI-Komplettierung (22.04.2026): Kinder-Input-Block auch bei „Alleinstehend" (nicht nur „Paar mit Kindern"); explizite Alleinerziehend-Checkbox mit Wechselmodell-Hinweis (§ 21 Abs. 3 SGB II verlangt alleinige Pflege/Erziehung, nicht bloßes Kind-Vorhandensein); Dreifach-Guard `bg === 'alleinstehend' && kinder.length > 0 && alleinerziehend`; neutraler „automatisch im Haushalt"-Text ersetzt; `handleBgChange`-Cleanup beim Paar-Wechsel. Lib unverändert — Verify-Scripts weiter 19/19 grün. ✅
- **121-analyse** — BAföG Geschwister-in-Ausbildung-Logik dokumentiert in `docs/audit-arbeitspapiere/bafoeg-geschwister-analyse.md`. Analyse ohne Code-Change: Lib wendet simultan + 730 €/Geschw Freibetrag (§ 25 Abs. 3) UND − 5 %-Punkte Anrechnungsquote (§ 25 Abs. 6) an. Beide Effekte aus dem gleichen Input gespeist — entspricht Gesetzestext (Abs. 6 verweist explizit auf Abs. 3). § 11 Abs. 4 BAföG (Aufteilung bei mehreren geförderten Auszubildenden) ist NICHT implementiert — User bekommt bei dem Fall zu niedrigen Betrag ausgewiesen. Karstens Netto-Sprung „3.489 → 2.206" im Screenshot konnte Lib-seitig nicht reproduziert werden (nettoEltern unverändert durch Geschwisterzahl). ✅
- **121-geschwister-label** — BAföG-UI-Transparenz (22.04.2026): Help-Text unter Geschwister-Feld benennt jetzt beide Effekte und § 11 Abs. 4 als vereinfacht abgebildet; neuer grauer Disclaimer-Block (analog KdU-Hinweis BuergergeldRechner) unterhalb der Aufschlüsselung mit Verweis auf §§ 11 Abs. 3 + 4, § 25 Abs. 6 BAföG; Netto-Display als Fall A bestätigt (ist tatsächlich `nettoEltern`, keine Label-Korrektur nötig). Keine Lib-Änderung — Testfall-Werte bleiben identisch, Verify-Script 16/16 grün. ✅
- **120d-fix** — Vier fachliche Textkorrekturen in der Wohngeld-Erklärseite (22.04.2026): Rechengang Schritt 4 korrekt aufrunden nach § 19 Abs. 2 WoGG (Anlage 3); Schluss-Begriff „wohngeldrechtliche Haushaltszusammensetzung" statt „Bedarfsgemeinschaft"; FAQ 2 ohne konkrete Einkommensgrenzen-Zahl; FAQ 4 Rückwirkung nach § 25 Abs. 2/3 + § 27 WoGG differenziert. FAQ-Array bleibt single source of truth (propagiert in Schema.org JSON-LD). ✅
- **120d-sidebar** — Wohngeld-Erklärseite Kategorie-Sidebar wiederhergestellt (22.04.2026): Sidebar-Pattern 1:1 aus `app/[kategorie]/[rechner]/page.tsx` übernommen (`kategorien` + `getRechnerByKategorie` + `aria-current`), Wohngeld-Eintrag visuell als aktuelle Seite markiert (`AKTUELLER_SLUG = 'wohngeld-rechner'`), Breite auf `lg:w-64` angeglichen, AdSlot wandert in die Sidebar. Keine Content-Änderungen. Build 203/203 grün, Route weiterhin statisch gerendert. ✅
- **122-amazon** — Amazon Partner-Programm (Tag `rechenfix-21`) integriert (22.04.2026): Rechtliches (Footer-Pflichthinweis, Datenschutz § 9b, Cookie-Banner Marketing-Kategorie); neue Komponente `components/AmazonBox.tsx` + Helper `lib/amazon-link.ts` (keyword-basierte Suchlinks, Tag nur bei Marketing-Consent); Integration in 16 Rechner (Kochen 6, Sport 2, Auto 2, Wohnen 3, Alltag 1, Arbeit 2). Keine AmazonBox auf Gesundheit/Finanzen/Mathe. 180-Tage-Frist für ersten Referral läuft bis ca. 19.10.2026. Vollständige Dokumentation in `docs/amazon-integration.md`. Build 203/203 grün. ✅
- **122-doku-sync** — Doku-Sync nach Welle 1 Stufe 4b + Amazon (22.04.2026): CLAUDE.md + SKILL.md + Projekt-Referenz + Jahreswerte-Kalender auf Stand; neue Zeilen für BAföG- und Bürgergeld-Parameter, Amazon-Abschnitt, Anti-Patterns 9+10 (UI-Label-Rechtsbezug, statische Route-Sidebar), Regel 7+8 (Amazon-Consent, Zahlen-Erwartungen-Herkunft). Keine Code-Änderungen. ✅

### Welle 2 Stufe 1 — Auto (23.04.2026)

- **125a/125a-fix** — Midijob F-Faktor SSOT + Verdoppelung-Fix (Kinderlos-Zuschlag korrekt verdoppelt) ✅
- **125b** — Firmenwagen § 6 Abs. 1 Nr. 4 S. 2 Nr. 5 EStG: UND-Bedingung CO₂≤50 ODER Reichweite≥80 ✅
- **126** — Firmenwagen-Migration `/finanzen/firmenwagenrechner` → `/auto/firmenwagen-rechner` mit 301-Redirect; Slug-Drift-Aufräumen ✅
- **127/128** — Slug- und Display-Name-Konvention dokumentiert (Duden-Logik im Display, SEO-Lesbarkeit im Slug, unabhängige Artefakte) ✅
- **129/129-fix** — Grundsicherungsgeld H2-Bucket: altersgestaffeltes Schonvermögen § 12 Abs. 2 SGB II n.F. ab 01.07.2026 (BGBl. 2026 I Nr. 107) ✅
- **130** — Welle 2 Stufe 1 Auto Audit: 10 Rechner, 4-Punkt-Methodik (Formel/Input/Edges/SSOT), 3 P1 + 5 P2 + 3 P3, Hot Spot KfzSteuerRechner ✅
- **131** — Stufe-1 P1-Pass: KfzSteuerRechner — CO₂-Staffel § 9 Abs. 1 Nr. 2c (progressiv 2,00–4,00 €/g), § 3d Elektro-Befreiung bis 31.12.2035 (8. KraftStÄndG v. 04.12.2025), neue SSOT `kfz-steuer-parameter.ts`, UI-Text korrigiert ✅
- **132** — Stufe-1 P2/P3-Polish: TaxiRechner Stand-Header, AfA Display-Polish, sonstige UX-Items ✅
- **132.5/132.6** — Slug-Drift-Scan über 22 systemweite Drifts; `scripts/slug-drift-scan.mjs` als Prebuild-Hook eingebaut, Whitelist mit Karsten-OK-Pflicht ✅
- **133/133-follow/133-follow-2** — TaxiRechner: Stadt-Tarife primärquellen-verifiziert (7 Großstädte), Stichtag-Switch + Phasen-Array für Köln 01.06.2026 + 01.03.2027 (9. ÄndVO via Amtsblatt 16/2026) ✅
- **134** — Doku-Sync nach Welle 2 Stufe 1 (CLAUDE.md/SKILL.md/projekt-referenz) ✅

### Welle 2 Stufe 2 — Gesundheit (24.–25.04.2026)

- **140** — Audit-Bericht Gesundheit: 17 Rechner, 4-Punkt-Methodik, **2 P1 + 9 P2 + 9 P3** in `docs/audits/welle2-stufe2-gesundheit.md`. Hot Spots BMI (kein Alters-Gate für Kinder) + Kalorien (kein Mindestwert für zielKalorien). Keine erfundenen Formeln. ✅
- **141** — P1.1 Kalorien-Floor + P1.2 BMI Alters-Gate <18: `zielKalorien = Math.max(zielKalorienRoh, grundumsatz)` mit Flag `zielGeklammertAufGrundumsatz`; UI-Hinweis bei Klammer; SSOT-Konstante `BMI_ADULT_MIN_AGE = 18` in `bmi.ts`; BMI-Rechner unterdrückt Kategorie-Anzeige + Optimal-Bereich + Skala bei `alter < 18`, zeigt stattdessen Info-Banner zu Kromeyer-Hauschild + Kinderärzt:in. Verify-Script `verify-gesundheit-p1.ts` 7/7. ✅
- **142** — P2 Label-Präzisierungen: BMI-Prosa als NRC 1989 (nicht WHO-Standard), Kalorien-PAL als Harris-Benedict-Tradition (DGE-Werte 1,4–2,2 als Abgrenzung), Makro-Split 30/45/25 als „proteinbetont", Geburtstermin-Lib zeitzonen-sicher (`+'T00:00:00'`-Parser), Blutdruck-Klassifikation als ESH-2023/DHL (nicht WHO). Verify-Script `verify-gesundheit-p2.ts` 6/6. ✅
- **143** — P2 SSOT-Konsolidierung mit bewusster Wert-Angleichung: BMI-Kategorien aus `bmi.ts` (zentral), `getOptimalerBereich` als SSOT (Idealgewicht-Spanne 175cm/25J jetzt 61,3–79,3 kg statt 61,3–76,6 kg, WHO-anschlussfähig); Voll-Fusion `geburtstermin.ts` + `ssw.ts` → `schwangerschaft.ts`; Public-API stabil; SSW-Semantik-Divergenz JSDoc-dokumentiert (geburtstermin: SSW ab LMP+Zyklus-Korrektur; ssw: ab reinem LMP). Verify-Script `verify-gesundheit-p3.ts` 8/8. ✅
- **144/144b** — P2.9 Idealgewicht-Prosa entschärft + 9-Item P3-Sammelbatch (Schlaf 90-min als Mittelwert, Blutdruck ESC-2024-Hinweis, Schritte Paluch 2022, WHR NIH/AHA-Stufen, Wasserbedarf >4l-Hinweis, Körperfett Essentielles-Fett-Hinweis, Zyklus-Verhütungs-Disclaimer als amber-Box, Blutdruck sys<dia-UI-Hinweis, BMI-geschlecht-JSDoc, Raucher-Konstanten Review-Kommentar, LMP-Semantik-JSDoc) + Feature-Add 144b Perioden-Länge als Eingabeparameter im Zyklus-Rechner ✅
- **145** — CosmosDirekt (Awin Merchant 11893) als 12. Affiliate-Programm in `components/AffiliateBox.tsx` ergänzt: Icon 🛡️, Farbe `#0D6EFD`, leerer Default-Deeplink (context-gesteuert wie check24); 15 Produkt-Deeplinks + Default; 15 kontextspezifische Taglines mit Testsieger-Hinweisen (Stiftung Warentest, Focus Money) ✅
- **145b** — CosmosDirekt Phase 2: 30 Einbauten in 30 Rechnern (21 Group A Append nach bestehenden Boxen, 9 Group B Erstinstall; B6 MietRechner.tsx übersprungen — Datei existiert nicht). Sonderfälle: RentenRechner mit `variant="compact"` (4. Box), SparRechner mit `context="tagesgeld"` statt `sparplan` (verivox bedient sparplan). Bonus-Fix: Casing-Bug in `app/[kategorie]/[rechner]/page.tsx` (MwStRueckerstattungRechner-Import). AffiliateBox-Aufrufe gesamt 87 → 117 ✅
- **7dd9934** (Hotfix nach 145b) — git mv für `MwStRueckerstattungRechner.tsx`-Casing (Vercel-Linux case-sensitive vs. Windows-NTFS case-insensitive), Zwei-Schritt-Rename ✅
- **146** — Doku-Sync nach Welle-2-Stufen-1+2 + CosmosDirekt (CLAUDE.md / SKILL.md / projekt-referenz, Stand 25.04.2026) ✅

### Welle 2 Stufe 3 — Wohnen (25.04.2026)

- **147** — Block A (12 rechtssensitive Wohnen-Rechner): 5 neue SSOT-Libs (`strompreis.ts`, `eeg-einspeiseverguetung.ts`, `beg-foerderung.ts`, `vpi.ts`, GrESt-Erweiterung) + P1.1 PV-Einspeisung 7,78 ct (war 8,03 ct, 2 Jahre veraltet) + P1.2 baufinanzierung Sachsen-Faktenfehler + P1.3 grunderwerbsteuer Bremen-Bug-Fix; P2.1 Strompreis-SSOT-Migration in 8 Rechnern; P2.2 Mietpreisbremse-Verlängerung 31.12.2029 (BT-Drs. 21/322 i.d.F. 21/631); P2.4 VFE Beispiel-Begriff; P3.1–P3.6 Polish; F1 Wärmepumpe Boni-Schalter (Toggle-Inputs für Klima/Einkommen/Effizienz); F2 Hessengeld-Card bei `bundesland='he'`; 3 atomare Commits, 54/54 Verify ✅
- **147b** — Hotfix Validation-Lücken: Balkon-Solar 800-W-Cap mit Hint-Card + CrossLink (Solarpaket I § 8 EEG); Wärmepumpe Wohnflächen-Range 30–1.000 m²; Grundsteuer Konfig-Beispiel 250 → 375 €; Photovoltaik Erklärtext 850–1.000 kWh/kWp Range klargestellt ✅
- **147c** — PV-Ertragsmodell SSOT mit Mertens-Faktoren (`pv-ertragsmodell.ts`): 8 Ausrichtungs- × 5 Neigungsstufen (Süd 1,00 / SO/SW 0,95 / O/W 0,85 / NO/NW 0,72 / Nord 0,65); PV-Component-Migration; Erklärtext mit Faktoren-Tabelle + Mertens-Quellenangabe; 33/33 Verify ✅
- **148** — Block B (13 Wohnen-Mengenrechner): P2.1 dachflaechen Component-Migration auf pv-ertragsmodell SSOT (95% → 850 kWh/kWp, 11.400 → 10.200 kWh Beispiel); P3.4 Walmdach „Näherung" → „mathematisch exakt"; P3.1–P3.3 poolkosten Filterstrom 220 → 270 €, Chemie 240 → 325 €, Pumpenlaufzeit-Konsistenz; P3.5 Eigenverbrauch-Hinweis. 26/26 Verify. **OFFEN:** P2.2 Mieterbund-Wert in nebenkosten-rechner (148c-Mini-Hotfix bei Gelegenheit) ✅
- **148b** — Hotfix Component-Drift: P1.1 PoolkostenRechner Strompreis-Default useState('32') → STROMPREIS_2026; P1.2 heizkosten.ts WP-Tarif 36 → 28 ct via getStrompreis('waermepumpen_tarif'); P1.3 DachflaechenRechner Hinweisbox „Berechnung ist eine Näherung" → „regelmäßige Dachformen"; P2.1 balkon-solar Nord-Faktor 0,40 → 0,60 (Branchenkonsens-Korrektur, vorher außerhalb seriösem Spektrum). 45/45 Verify ✅
- **148c** — Schluss-Patch Mieterbund-Wert im nebenkosten-rechner: 2,88 EUR/qm (alt) → 2,51 EUR/qm Durchschnitt + 3,15 EUR/qm bei voller Ausnutzung (Quelle: Deutscher Mieterbund, Betriebskostenspiegel 2023, +10 % gegenüber Vorjahr; recherchiert direkt durch Claude im Web mit zwei Sekundärquellen biallo.de/kampmeyer.com — Lehre 22). Zwei str_replace in `lib/rechner-config/wohnen.ts` (erklaerung-Absatz + faq[1]-Antwort). Damit ist Welle 2 Stufe 3 Wohnen final abgeschlossen ✅

### Welle 2 Stufe 3 — Arbeit (26.04.2026, abgeschlossen)

- **149a** — arbeitslosengeld-rechner Migration arbeit.ts → finanzen.ts (P1-A8): Eintrag deklarierte schon `kategorie: 'Finanzen'`, lag aber in arbeit.ts. Slug + URL `/finanzen/arbeitslosengeld-rechner` unverändert; Bonus-Fixes: KurzarbeitergeldRechner CrossLink + Markdown-Link in finanzen.ts ✅
- **149c** — ehegattenunterhalt-rechner Selbstbehalts-Achse (P1-A10): SB-Achse korrigiert von Trennungsphase auf Erwerbstätigkeit (1.600 € erwerbst. / 1.475 € nicht erwerbst., gilt für Trennungs- UND nachehelichen Unterhalt gleichermaßen). Erfundene „Bindung schwächer"-Begründung gestrichen. Component: neuer State `pflichtigerErwerbstaetig` + UI-Toggle. 16/16 Verify ✅
- **149b** — zugewinnausgleich-rechner § 1376 BGB Indexierung (P1-A6): vpi.ts erweitert um VPI-Werte 1995–2019 (Destatis Lange Reihe), `getVpi(jahr)` mit Fallback, `indexiereVermoegen(betrag, jahrAnfang, jahrEnde)`-Helper. Component: Heiratsjahr- und Endstichtag-Inputs + privilegJahr pro Partner; Detailtabelle mit Indexierungs-Zeile. Konkret: Heirat 2010 → Scheidung 2026 = Index-Faktor 1,405; AV 15.000 € → indexiert 21.084 €; Beispiel-Ausgleich 27.028 € statt 25.000 € ohne Indexierung. 28/28 Verify. Backtick-Falle gefangen (Inline `` `getVpi(jahr)` `` im Erklärtext schloss Template-Literal vorzeitig) ✅
- **149d** — scheidungskosten-rechner KostBRÄG 2025 (P1-A5): RVG- und FamGKG-Tabellenwerte aktualisiert auf Stichtag 01.06.2025 (KostBRÄG 04.06.2025), manuelle Verifikation gegen externe Quellen (juris Prozesskostenrechner, BMJ-Tabellen) durch Karsten ✅
- **150 (a-d)** — P2-Polish-Batch Block A: Mutterschutz Fehlgeburt-Schutzfristen 13./17./20. SSW (Mutterschutzanpassungsgesetz BGBl. 2025 I Nr. 59 v. 24.02.2025); Mutterschutz Behinderungs-Verlängerung mit Antragspflicht; Unterhalt Elternunterhalt-Update auf Angehörigen-Entlastungsgesetz (100k-Schwelle, 50 % statt 30 % auf Mehreinkommen, SB 2.000 € statt 2.650 €); Elternzeit 30h → 32h-Korrektur (BEEG-Reform 01.09.2021) ✅
- **150e** — Süd-OLG-UI-Toggle für ehegattenunterhalt-Rechner: bundesweite 3/7-Methode vs. Süddeutsche Leitlinien 45 % (Karlsruhe/München/Stuttgart/Bamberg/Nürnberg/Zweibrücken) — **geparkt für Welle 3** (~1 h, niedrige Akut-Lage; setzt Lehre 19 als UI-Feature um)
- **151** — P3-UX Block A (17 Items): Mobilitätsprämie § 101 EStG, EuGH Kücükdeveci, BAG-Zugangsbeweis Einwurfeinschreiben, § 1a Abs. 2 S. 3 KSchG-Aufrundung, Muster 9 bundeseinheitlich, etc. — **geparkt für Welle 3** (~1–2 h, Voraussetzung: Block-A-Audit-Bundle als Eingabe via `npm run audit:bundle block-a-arbeit`)
- **152a** — urlaubstage-rechner BUrlG-Rundung-Erklärtext (P2-B1, Block B): § 5 Abs. 2 BUrlG-Rundung 13,5 → 14 Tage in beispiel/erklaerung/faq[5] korrigiert ✅
- **152b** — `feiertage.ts` SSOT-Lib mit Gauß-Osterformel + 16-BL-Map: **geparkt für Welle 3** (~2–3 h, **akut Q4/2026** — Jahr-Dropdown im ArbeitstageRechner bricht zum 01.01.2027 ohne diesen Refactor; Migration nötig in ArbeitstageRechner.tsx + freelancer-stundensatz.ts; löst gleichzeitig P2-B2 + P3-Lib-1)
- **153a** — Block-B P3-Polish: freelancer-stundensatz § 19 UStG-Schwelle (25k Vorjahr + 100k laufendes Jahr, Wachstumschancengesetz seit 01.01.2025); teilzeit-rechner EP-Werte 0,9→0,81 / 0,68→0,61 / Rentendifferenz 170→165 € ✅
- **153b** — ArbeitstageRechner Result-Box-Label „Werktage (Mo-Fr)" → „Wochentage Mo-Fr" (P3-B4) ✅
- **153b-fix** — Bonus-Befund: AiExplain-Object-Key Z. 229 ebenfalls auf „Wochentage Mo-Fr" (Lehre 21: bei Begriffs-Korrekturen `grep -n` statt visueller Scan — Pattern entstand in dieser Session) ✅
- **153c** — Lib-Audit-Folge-Bundle für 5 Block-B-Libs (`arbeitszeit.ts`, `promille.ts`, `freelancer-stundensatz.ts`, `rechtsschutz.ts`, `ueberstunden.ts`) via `npm run audit:bundle block-b-libs` (Lehre 20 — Audit-Bundle-Pattern): 0 P1, 0 P2, 2 neue P3-Mini-Befunde + 4 Klärungen vorher offener Items. P3-Lib-1: freelancer-stundensatz.ts:36 `const FEIERTAGE = 10` hartkodiert (mitnehmbar in 152b feiertage.ts SSOT). P3-Lib-2: ueberstunden.ts `tagesStunden = vertraglicheStunden / 5` hartkodierte 5-Tage-Annahme (sehr niedrige Prio). P3-B5 GESCHLOSSEN: ueberstunden.ts importiert WOCHEN_PRO_MONAT korrekt aus _helpers.ts. P3-B6 GEKLÄRT: promille.ts rechnet bewusst ohne Resorptionsdefizit (Maximum-Widmark by design). P3-B7 BESTÄTIGT: Rechtsschutz-Marktwerte plausibel (Stiftung Warentest 03/2024-Range) ✅

### Doku-Sync 26.04.2026

- **154** — Doku-Sync (CLAUDE.md / SKILL.md / projekt-referenz, Welle-Status-Historie): 6 neue SSOT-Libs ergänzt, neue Anti-Patterns (Backtick-Falle, Slug-Drift in Kategorie-Datei, Phantom-Befund, Test-Soll gegen UI), neue Regeln 18+19 (Backtick-Falle, Süd-OLG-Variante), Rechtsstand-Tabelle erweitert (Mobilitätsprämie, Mutterschutz Fehlgeburt, KostBRÄG 2025, Mietpreisbremse 2029, BAG-Urteile), Counts korrigiert (170 = Alltag 23 / Finanzen 45 / Gesundheit 17 / Auto 11 / Wohnen 25 / Mathe 18 / Arbeit 17 / Kochen 12 / Sport 2) ✅
- **154-blockB-doku** (Commit f4d0687) — Doku-Sync nach Block-B-Patch-Sequenz 152a/153a/153b/153b-fix: welle-status-historie.md + Audit-Bericht-Status-Footer aktualisiert ✅
- **154-153c-doku** (Commit 26298a0) — Doku-Sync nach Lib-Audit-Bundle 153c: 3 Files (Audit-Bericht +54 Z., welle-status-historie +14 Z., CLAUDE.md +1/-1 153c-Eintrag aus geparkter Liste entfernt) ✅
- **155** — Doku-Sync nach Welle-2-Komplett-Abschluss (CLAUDE.md / projekt-referenz / SKILL.md): Welle-2-Status-Bullet auf „KOMPLETT abgeschlossen", Lehre 22 (Wert-Recherche durch Claude im Web + URL-Permission-Workflow + Auto-Link-Artefakte vermeiden), KostBRÄG-Tabellenzeile aktualisiert (149d ✅), Prompt-Verzeichnis 152a/153a/153b/153b-fix/153c/148c ergänzt, Welle-3-Backlog mit klaren Scopes als neue Sektion in projekt-referenz.md, Audit-Bundle-Pattern als Workflow-Tool dokumentiert, SKILL.md Header-Stand auf Welle-2-final + Audit-Bundle-Pattern in Audit-Methodik-Sektion ✅

### Welle 3 (27.–28.04.2026, laufend)

- **152b-1** (Commit ea3c9ce) — Neue SSOT `lib/berechnungen/feiertage.ts` mit Spencer-Variante der Gauß-Osterformel + 16-BL-Map. Helper: `getFeiertage`, `istFeiertag`, `anzahlFeiertage`, `anzahlBundesweiterFeiertageMoBisFr`. Verify-Script `scripts/verify-feiertage.ts` — 60/60 grün gegen externe Sollwerte (BMF, kalender.de): Ostern 2024–2030, alle 16 BL-Karten, Buß-und-Bettag inkl. 23.11.=Mi-Edge-Case (2022) ✅
- **152b-2** (Commit 9b1a947) — `ArbeitstageRechner.tsx` Migration: hartkodiertes `FEIERTAGE_2026`-Array entfernt, Lib konsumiert; Jahr-Dropdown 2024–2030 (vorher: nur 2026 — akuter Q4/2026-Bug behoben). countArbeitstage() cacht Feiertage pro Jahr in Map → robust gegen jahresgrenzen-überschreitende Zeiträume ✅
- **152b-3** (Commit 03d7bda) — `freelancer-stundensatz.ts` Migration: `FEIERTAGE=10`-Pauschale durch `anzahlBundesweiterFeiertageMoBisFr(jahr)` ersetzt (2026=7, 2027=5, 2028=8 Mo-Fr-Feiertage). Optionaler `jahr`-Parameter mit Default `new Date().getFullYear()`. **Schließt P3-Lib-1** aus Welle-2 Stufe-3 Block-B Audit ✅
- **154** (Commit 83792c0) — Akut-Fix für AdSense-Re-Review: `<LazySection>`-Wrapper um Erklärtext + FAQ in `app/[kategorie]/[rechner]/page.tsx` Z. 479–550 entfernt. Trigger: AdSense-Ablehnung „Minderwertige Inhalte" am 27.04.2026 nach curl-Stichprobe (5.497 Zeichen sichtbarer Text bei 140 KB HTML, Verhältnis 3,9 %). Root Cause: `LazySection` ist `'use client'`, rendert bei SSR nur leeres 200-px-Placeholder-`<div>`; AdSense-Crawler hat Erklärtext (3–5 K Zeichen/Rechner) + FAQ nie gesehen. Fix: Wrapper durch Fragment ersetzt, `no-print` auf die zwei `<section>`-Elemente migriert, [components/ui/LazySection.tsx](components/ui/LazySection.tsx) gelöscht (verwaist). Erwartung nach Deploy: Sprung von ~5–6 K auf 10–14 K Zeichen sichtbarer Text pro Seite. Lehren 26 (Lazy-Loading vs. Crawler-Sichtbarkeit) + 27 (Klassen-Migration bei Wrapper-Removal) ✅
- **155** (Commit 1a6e6ed) — `/ueber-uns` ausgebaut für E-E-A-T: bestehende Seite von ~2,2 KB auf ~7 KB sichtbaren Text erweitert. Sechs Card-Sektionen (Hero, Solo-Founder-Statement mit Beratungs-Abgrenzung, Audit-Workflow-Überblick, Quellenliste-Kurzfassung, Datenschutz/Werbung, Kontakt). Cross-Links zu `/qualitaet`, `/impressum`, `/datenschutz`. Folge-Maßnahme nach 154 ✅
- **156** (Commit fecadc4) — `/qualitaet` neu angelegt + Footer-Link: neue statische Server-Component `app/qualitaet/page.tsx` mit sieben Sektionen (Hero, Audit-Workflow mit 4-Punkt-Audit + Welle-Sprints, Primärquellen-Liste gegliedert nach 6 Themenbereichen, Stichtag-Logik mit konkreten Beispielen, A11y-Status, Datenschutz, Disclaimer „Was Rechenfix nicht ist"). Footer-Link „Qualität &amp; Methodik" im Rechtliches-Block vor `/barrierefreiheit` ergänzt. Lehre 27 (E-E-A-T-Substanz aus interner Doku auf öffentliche Quality-Page übertragen) ✅
- **151a** (Commit b268b93) — pendlerpauschale Mobilitätsprämie § 101 EStG (StÄndG 2025, BGBl. I 2025 Nr. 363): neue FAQ + Erklärtext-Absatz für Geringverdiener unter Grundfreibetrag (12.348 €), 14 % der Pauschalen ab km 21 ✅
- **151b** (Commit e7121d2) — kuendigungsfrist + abfindung: 4 P3-Items: EuGH Kücükdeveci (C-555/07), § 622 Abs. 5 Nr. 2 BGB Kleinbetriebs-Ausnahme, BAG 2 AZR 68/24 Zugangsbeweis, § 1a Abs. 2 S. 3 KSchG Aufrundung > 6 Mon ✅
- **151c** (Commit 17ca6bd) — mutterschutz-Restpolish: 5 P3-Items (Frühgeburt-Definition, Muster 9 ab 01.01.2026, 99-Tage-Mindestschutz § 3 Abs. 2 MuSchG, Schülerinnen/Studentinnen seit 01.01.2018, Totgeburt-Sonderregelung) ✅
- **151d** (Commit d7a277d) — unterhalt: 4 P3-Items (§ 1610 BGB konkrete Bedarfsberechnung > NEK 11.200 €, § 1612a Abs. 3 BGB Alterssprung, SB-Wohnkosten 390 + 130 €, 7. MUVÄndV 15.11.2024 als Rechtsquelle Mindestunterhalt) ✅
- **151e** (Commit 4e5b7d0) — elternzeit: 3 P3-Items (§ 17 Abs. 1 BEEG Urlaubskürzung, § 16 Abs. 1 BEEG bis zu 3 Zeitabschnitte, Terminologie-Fix „Bindungszeitraum" → „verbindlicher Festlegungszeitraum"). Pre-Check ergab: „30 Stunden" 2x als bewusster historischer Hinweis, kein 150c-Restposten. Lehre 28 (Audit-Cluster nach Memory-Priorität) ✅
- **150e** (Commit 08017f8) — ehegattenunterhalt Süd-OLG-UI-Toggle: neuer RadioToggleGroup „Berechnungsmethode" (Bundesweit 3/7 ≈ 42,86 % vs. Süddeutsch 45 %, OLG-Bezirke Bamberg/Karlsruhe/München/Nürnberg/Stuttgart/Zweibrücken). Default bundesweit. Konstanten `QUOTE_BUNDESWEIT`/`QUOTE_SUEDDEUTSCH` ersetzen hardcoded `(differenz * 3) / 7`. Methodenname in Result-Box, Rechenweg-Header, ErgebnisAktionen + AiExplain.eingaben/ergebnis sichtbar (auch das Detail-Label „Differenz × 3/7" / „Differenz × 45 %" wechselt mit). 150d-Workaround-Hinweis „Faktor 1,05 manuell anwenden" durch Verweis auf Toggle ersetzt. Sanity-Check: 4 Default-Werte (986/1.035/814/855 €) deckungsgleich mit Spec. Lehre 29 (UI-Toggle als Folge-Commit zum Konfigtext: Konfig-Refresh gehört zum selben atomic Commit) ✅
- **157a** (Commit c4c1846) — pendlerpauschale: Norm-Zitat „§ 9 Abs. 1 Satz 3 Nr. 4 EStG" (Standard-Zitierweise BMF/Finanzgerichte) (P3-A1-2) ✅
- **157b** (Commit 566a095) — kuendigungsfrist + abfindung: § 169 SGB IX Schwerbehinderten-Mindestfrist + Integrationsamt; § 113 InsO Insolvenz-Höchstfrist 3 Mon; §§ 9, 10 KSchG gerichtliche Auflösung 12/15/18 Monatsverdienste; § 4 KSchG 3-Wo-Klagefrist (P3-A2-3, P3-A2-4, P3-A3-2, P3-A3-3) ✅
- **157c** (Commit d3eca80) — scheidungskosten: § 1565 Abs. 2 BGB Härtefall, VA-Mindest-VW 1.000 €, Folgesachen-Faustwert-Hinweis, VKH § 115 ZPO, Nr. 7002 VV RVG Auslagen-Cap (P3-A5-1..5) ✅
- **157d** (Commit e4810ec) — zugewinnausgleich + unterhalt: § 1379 BGB Auskunftsanspruch, § 1375 Abs. 2 BGB illoyale Vermögensminderung, § 1385 BGB vorzeitiger Ausgleich, „bereinigtes Netto"-Klarstellung (P3-A6-1..3, P3-A7-1) ✅
- **157e** (Commit 965c519) — ehegattenunterhalt: Beispiel mit Kindesunterhalt-Vorabzug, § 1573 Abs. 4 BGB Anschlussunterhalt, Halbteilung Nicht-Erwerb, § 1574 BGB Erwerbsobliegenheit, § 1577 BGB Anrechnung (P3-A10-1..5) ✅
- **157f** (Commit 6689668) — arbeitslosengeld: §§ 153/147/155 SGB III, Höchstsatz ~2.940 €/Monat, Steuerklasse-Stichtag 01.01., Nebenverdienst 165 € + 15-h-Schwelle (P3-A8-1..5) ✅
- **P3-B1** (Commit 7c2426b) — ueberstunden-Netto-Refactor: Pauschale 40-%-Steuerabzug-Schätzung im Vergütungs-Modus durch Mehrbetrag-Methode `Netto(Brutto+Vergütung) − Netto(Brutto)` via `berechneBruttoNetto`-SSOT ersetzt. UI im Modus „Vergütung" um Steuerklasse + Bundesland + Kirchensteuer-Inputs erweitert. Schließt P3-B1 aus dem Welle-2-Stufe-3-Arbeit-Block-B-Backlog ✅

### Doku-Sync 28.04.2026

- **157-doku-sync** (Commit a750bf4) — Doku-Sync für Item 157 in welle-status-historie: konsolidierter 157-Block mit 6 Sub-Commits 157a–f + Welle-3-Backlog-Update; 152c-Eintrag als geparkter Slot ergänzt ✅
- **Validation-Sweep-Scoping** (Commit 867b92f) — Scoping-Dokument für Welle-3-Tail unter `docs/audit-arbeitspapiere/validation-sweep-scoping.md` (7 Module: M1 Backtick-Hook, M2 Norm-Zitate, M3 SSOT-Konsumption, M4 Meta-Routen, M5 Affiliate-Konsistenz, M6 FAQ-Drift, M7 A11y-Stichprobe). Tail-Container in welle-status-historie angelegt ✅
- **P3-B1-Doku-Sync** (Commit c6876c1) — P3-B1 ueberstunden-Refactor in 4 Doku-Ankern nachgetragen (welle-status-historie, CLAUDE.md, projekt-referenz, SKILL.md); Numerik 7/9 ✅, Welle-3-Backlog-Counts und Detail-Sektion-Header synchron ✅
- **Welle-3-Tail-Anker-Sync** (Commit 0c426b6) — Welle-3-Tail Doku-Anker konsolidiert: 157 in projekt-referenz/SKILL.md/CLAUDE.md ergänzt, 152c-Eintrag in CLAUDE.md/projekt-referenz/SKILL.md ergänzt, Validation-Sweep mit Scoping-Bullet-Schablone in 3 Doku-Ankern verankert, P3-B1-Lücke in projekt-referenz-Done-Liste geschlossen, Numerik durchgängig auf 8/10 harmonisiert ✅

### Welle 17A — Social-Media Pipeline (Juni 2026)

- **W17A.C1** (Commit 132c90a) — `lib/social/schema.ts` (SocialPost + PostsFile v1) + `lib/social/config.ts` (SOCIAL_CONFIG) + leeres `lib/social/posts.json`. Karsten füllt 10 Phase-0-Posts parallel via `docs/welle17a-phase0-captions.md` ✅
- **W17A.C2** (Commit bf0189c) — `lib/social/instagram.ts` (2-Step Publish: Container → media_publish) + `lib/social/facebook.ts` (/photos Single-Call). Beide via fetch (kein SDK), 30 s AbortController-Timeout, gemeinsame `MetaApiError`-Klasse mit `.code` / `.platform` / `.step` ✅
- **W17A.C3** (Commit 5d7a72e) — `lib/social/utils.ts` (Berlin-Zone via Intl.DateTimeFormat 'en-CA') + `lib/social/state.ts` (KV-Wrapper auf bestehender `redis`-Instance in `lib/redis.ts`, Keys `social:posted:{date}:{platform}` + `social:errors:...`) + `lib/social/publisher.ts` (`getPostForToday` + `publishToBothPlatforms`; IG/FB unabhängig, kein Short-Circuit). Smoketest UTC↔Berlin + Rotation 10-Posts alle Asserts ✓ ✅
- **W17A.C4** (Commit b075cc7) — `app/api/cron/social-post/route.ts` (GET-Handler, Bearer-Auth via CRON_SECRET, `?force=true` / `?test=true` + `?admin=…` für Production-Dry-Run) + `vercel.json` neu angelegt (Schedule `0 17 * * *` = 19 Berlin Sommer / 18 Winter, DST-Drift akzeptiert). Bei Plattform-Fehler Resend-Mail an ADMIN_NOTIFICATION_EMAIL, 503-Response ✅
- **W17A.C5** (folgt in diesem Commit) — Doku-Sync: `docs/social-pipeline.md` neu (9 Sektionen Architektur/Token-Generation/ENVs/Skalierung/Troubleshooting/KV-Schema), CLAUDE.md L-Lehren W17A.1–3, Welle-Status-Historie W17A-Eintrag

### Welle 17A.1 — Auto-Content-Pipeline (Juni 2026)

- **W17A.1.A** (Commit e9dad20) — EXCLUDED_SLUGS in `lib/social/config.ts` (10 Phase-0-Top-10-Slugs alle gegen Repo verifiziert), SHUFFLE_SEED=17 (fest), `scripts/build-social-queue.ts` mit Mulberry32-RNG + Fisher-Yates, `lib/social/queue.json` (160 Slugs, deterministisch reproduzierbar) ✅
- **W17A.1.B** (Commit b25a8d5) — `state.ts` erweitert um `isSlugDone(slug)` + `markSlugDone(slug, dateBerlin)` + Key-Schema `social:done:{slug}`. Done-Marke wird gesetzt sobald MIND. eine Plattform Success (kein Re-Post bei Teil-Fehler) ✅
- **W17A.1.C** (Commit 77b489a) — Publisher-Komplett-Umbau: Modulo-Rotation raus, Queue-Iteration mit `pickNextSlug` + `resolveTodayPost` rein. `lib/social/posts.json` gelöscht, `lib/social/captions.json` initialisiert (leer). Cron-Endpoint angepasst: `slug` statt `postIndex`, Queue-erschöpft = 200 statt 503, Dry-Run liefert imageExists/captionExists/queueExhausted im JSON ✅
- **W17A.1.E** (Commit 072bf8b) — `scripts/social-caption-builder.ts` (lokal, Anthropic-API): liest queue.json + rechner-config, Modell `claude-sonnet-4-20250514` (Override via ANTHROPIC_MODEL), System-Prompt verlangt rohes JSON, resumable mit Write-Through. ~8–15 Min Laufzeit für 160 Slugs (1500 ms Sleep + 1–3 s API) ✅
- **W17A.1.F** (offen) — `scripts/social-image-builder.py` (Python + Pillow): wartet auf Karstens `build_phase0_posts.py`-Ablage in scripts/, dann Portierung von 10 hartcodierten POSTS auf Queue-Iteration + Kategorie-Farb-Mapping
- **W17A.1.G** (dieser Commit) — Doku-Sync: `docs/social-pipeline.md` erweitert um §1 Queue+Done-Marken, §5 neuer Workflow (queue regen → caption build → image build), §8 Done-Key-Schema + Queue-Reset-CLI; CLAUDE.md L-Lehren W17A.1.1–3; Welle-Status-Historie

### Welle 17A.2 — Bild-Texte aus KI statt Beispiel-Parsing (Juni 2026)

- **W17A.2.1** (Commit 5ec2b88) — `CaptionEntry` um `socialHeadline` (≤ 22 Zeichen Ziel, 40 hart) + `socialEyebrow` (1–2 Wörter, kontextpassend) erweitert. Caption-Builder-System-Prompt + `parseCaptionJson` validiert jetzt 5 Pflichtfelder mit Längen-Soft-Limits; bei Überlänge throw → Retry kickt ✅
- **W17A.2.2** (Commit f9b3821) — Image-Builder: `EYEBROWS`-Liste + `pick_eyebrow(slug)`-Hash-Rotation + `extract_highlight(beispiel)`-Regex-Heuristik komplett raus. Stattdessen Lookup in `captions.json` mit Default-Eyebrow `Rechenfix.de` bei fehlendem Eintrag. Caption-Coverage-Report vor Build, Shrink-Cascade bleibt als zweites Sicherheitsnetz ✅

### Welle 17A.3 — Bio-Hub-Seite /social (Juni 2026)

- **W17A.3.1** (Commit d12ec02) — `app/social/page.tsx` als Server Component mit `force-dynamic`, noindex/nofollow, Mobile-first-Layout (Logo, „Heute auf Instagram"-Block mit Kategorie-Farbe, Top-10 aus EXCLUDED_SLUGS, Footer). `lib/social/state.ts` um `setCurrentBioSlug` + `getCurrentBioSlug` erweitert. `slug-drift-scan` META_ROUTES um `social` ergänzt ✅
- **W17A.3.2** (Commit 3bc330d) — Publisher-Hook in `publishToOne`: nach erfolgreichem IG-Post wird `social:current-bio-slug = post.slug` gesetzt (bewusst nur IG, FB braucht den Pointer nicht). Best-effort KV-Write, Plattform-Erfolg bleibt unabhängig von KV-Fehler

### Methodische Lehren (NEU, Welle 17A.4 — KV-Host-Disziplin + force-Werkzeug)

- **L-W17A.NEU — KV-Host-Disziplin (zwei aktive DBs):** rechenfix nutzt `rechenfix-stats` (social-loon-99506), via Vercel-Integration verwaltet. `erklaerfix` (apt-tahr-124200) ist ein EIGENES, aktives Projekt von Karsten — **NICHT verwaist, NICHT löschen, NICHT umbenennen.** Risiko: Die Upstash-Console „Personal" kann beim Arbeiten an rechenfix prominent die falsche DB (erklaerfix) zeigen. Daher: (1) Für rechenfix-KV AUSSCHLIESSLICH über Vercel → rechenfix → Storage → rechenfix-stats → CLI arbeiten. (2) Vor jedem KV-Eingriff Host gegenchecken (`new URL(KV_REST_API_URL).host` bzw. im CLI-Kontext bestätigen, dass social-loon-99506 aktiv ist). (3) Symptom „KV-Wert/DEL kommt nicht an": zuerst den tatsächlich genutzten KV-Host prüfen, BEVOR Lese-/Schreib-Code debuggt wird. **Konkreter Vorfall:** IG-Doppelpost (06.06.2026) entstand, weil ein manueller `DEL social:done:autokosten-rechner:instagram` den falschen Store traf (erklaerfix statt rechenfix-stats) und `force=true` die noch stehende IG-Done-Marke überfuhr.

- **L-W17A force-Werkzeug:** `?force=true` umgeht BEIDE Idempotenz-Checks (per-Plattform Done-Marke `social:done:{slug}:{platform}` + same-day `social:posted:…`). Es postet bedingungslos auf BEIDEN Plattformen. **NICHT für Reposts verwenden, wenn eine Plattform bereits erledigt ist** (sonst Doppelpost auf der erledigten Plattform). Für gezielten Nachhol einer einzelnen Plattform: nur deren Done-Marke offen lassen und OHNE force den regulären Pfad nutzen, ODER force künftig per-Plattform-aware machen (Backlog). Der reguläre 19:00-Cron (ohne force) ist idempotent und sicher vor Doppelposts — er holt bei partial failure nur die fehlende Plattform nach.

> **TikTok-Takt (W52):** TikTok postet nur jeden zweiten Tag, gerechnet in ganzen Tagen ab `TIKTOK_TAKT_START` (06.08.2026) in `lib/social/utils.ts`. Grund ist das Post-Kontingent des Gratistarifs (20 je Abrechnungszyklus) — anbieterunabhängig, galt bei PostPeer wie bei bundle.social. Zähler des Gratistarifs: steht am Monatsersten auf null. Bestätigt durch Karstens Sichtung am 02.10.2026 (Rücksetzung zum 01.10.2026); zuvor am 06.09.2026 aus einer einzigen Beobachtung abgeleitet. Die Pipeline läuft seit rund zwei Monaten störungsfrei. Entscheidung vom 02.10.2026: Der Zähler wird nicht mehr eigens überwacht, ein Termin dafür entfällt. Ein Ausfall zeigt sich per Fehlermail über `sendErrorMail` an `ADMIN_NOTIFICATION_EMAIL` (Betreff ‚[Rechenfix Social] TikTok-Pipeline-Fehler <Datum>‘), der Cron antwortet dann mit 503 (`app/api/cron/social-post-tiktok/route.ts` Z. 154–155). IG/FB bleiben täglich. Der Takt wird über `tiktokEnabled()` in `lib/social/state.ts` gesteuert und wirkt darüber auf `platformsForSlug` — die Zuständigkeitslogik ist damit tagesabhängig. Wird der Takt geändert, ist **nur** `TIKTOK_TAKT_START` bzw. der Modulo-Wert anzufassen, nichts an der Rotationslogik.

> **Getrennte Cron-Zeiten (W53):** IG/FB posten um 17 UTC über `/api/cron/social-post`, TikTok um 05 UTC über `/api/cron/social-post-tiktok`. Grund ist der 24-Stunden-Creator-Cap von PostPeers API-Client, der sich über alle Kunden dieses Anbieters teilt — 17 UTC fällt in dessen Stoßzeit. Die Verschiebung war ein Messaufbau; sie half nicht, der Wechsel auf bundle.social (W59) schon. **W66:** Erster Post am 08.08.2026 sichtbar, kein Fehlereintrag. Auswertung ab 20.08. nach `docs/audit-arbeitspapiere/arbeitspapier-tiktok-messvorschrift-2026-08-08.md`. **W104:** Test vorzeitig beendet — 08.–18.08. sechs von sechs Slots gepostet, keine Lücke. Der PostPeer-Pfad ist entfernt; `TIKTOK_PROVIDER` kennt nur noch `bundle` (Default) und `direct`, jeder andere Wert bricht mit `PROVIDER_UNKNOWN` ab. `POSTPEER_API_KEY`, `POSTPEER_ACCOUNT_ID` und `TIKTOK_VIA_WRAPPER` in Vercel löschen. `vercel.json` enthält bewusst **keine** Query-Parameter im Cron-Pfad, weil Vercel diese nicht dokumentiert. Der Plattformfilter läuft über `publishToBothPlatforms(force, dryRun, platforms)`; der manuelle Re-Trigger `/api/cron/social-post?platforms=…` kann die Zuständigkeit überschreiben.

### Methodische Lehren (NEU, Welle 17A.3)

- **L-W17A.3.1: IG-Caption-Links sind nicht klickbar — Bio-Hub statt URL-im-Text.** Instagram macht aus URLs im Caption-Text reinen Anzeige-Text, nur der EINE Bio-Link ist klickbar. Naive Lösung „Bio-Link pro Post manuell ändern" skaliert nicht. Lösung: feste Bio-Hub-Seite (`/social`), die per KV-Read dynamisch den aktuell geposteten Slug oben zeigt — Pipeline schreibt nach IG-Erfolg `social:current-bio-slug`, Seite rendert serverseitig mit `force-dynamic`. **Pattern für vergleichbare Plattform-Restriktionen:** wenn die Plattform die Verlinkung beschränkt, NICHT die externe Quelle pflegen, sondern eine eigene Index-Seite vorhalten + serverseitig per Cron/State auf den richtigen Inhalt verzweigen. Skalierungs-Vorteil: 1× Bio-Link setzen, dann nie wieder ändern.

### Methodische Lehren (NEU, Welle 17A.2)

- **L-W17A.2.1: Das rechner.`beispiel`-Feld ist Rechner-Kontext, kein Social-tauglicher Text.** Der Image-Builder hat versucht, Eyebrow + Headline aus `beispiel` zu extrahieren (Heuristik nach letztem `=` / `→` / `≈`, Slug-Hash-Eyebrow). Realität: Trefferquote ~50 %. Konkrete Failure-Modi: abgeschnittener Text bei kompakten Beispielen („8,50 Dezimalstunden"), Müll-Highlights bei nicht-numerischen Formeln (`*` beim binaer-rechner), leere Highlights bei langen Prosa-Beispielen (baufinanzierung, brotback, durchschnitt), und themenfremde Hash-Eyebrows wie „KLASSIKER" auf blutdruck-rechner. **Lehre:** Für Bild-Texte braucht es eigene KI-generierte Kurzformen. Das `beispiel`-Feld liefert den KONTEXT für die KI, nicht den Ausgabe-Text. **Pattern:** wenn Heuristik mehrfach schlechtere als 80 % Trefferquote liefert, ist sie das falsche Werkzeug — Eigenschaft-spezifische KI-Felder erzeugen statt aus Mehrzweck-Feldern parsen.

### Methodische Lehren (NEU, Welle 17A.1)

- **L-W17A.1.1: Seeded Shuffle mit Code-konstantem Seed für reproduzierbare Pipeline-Reihenfolge.** Statt jeden Tag eine zufällige Auswahl zu machen (zwei-Touch-Risiko bei Reload, Debugging-Hölle), wird die Queue einmal seeded gemischt (Mulberry32 + Fisher-Yates, Seed `17` in `lib/social/config.ts`). Jeder Build mit gleichem Seed UND gleichem EXCLUDED_SLUGS-Set liefert identische Queue. Bei EXCLUDED-Änderung (z. B. weitere manuelle Posts) ändert sich die Reihenfolge — Done-Marken überleben das aber, weil sie slug-basiert sind und nicht index-basiert. **Pattern:** für jede deterministische Reihenfolge-Generierung Seed im Code festnageln, niemals via `Date.now()` oder `Math.random()` initialisieren.
- **L-W17A.1.2: Done-Marken pro Slug entkoppeln Pipeline-Logik von Datumssequenzen.** Die ursprüngliche W17A-Logik `(today − startDate) mod len` war elegant kompakt, aber bei „jeder Slug genau einmal"-Anforderung gebrochen: bei Cron-Aussetzer (Vercel-Outage, Plattform-Pause) verschiebt sich der ganze Plan, manuelle Re-Trigger doppeln. W17A.1 macht das pro-Slug: KV-Key `social:done:{slug}` = „durch", Pipeline iteriert in Queue-Reihenfolge bis erstes un-done. **Pattern:** wenn „jedes Item genau einmal" gefordert ist, immer Item-basierte Done-Marken, nie Index/Datum-basierte Rotation.
- **L-W17A.1.3: Script-TypeScript-Constraints aus tsconfig.json fangen Build-Fehler erst lokal nach `npm run build`, nicht beim Editieren.** Zwei Stolperer im T7-Sprint: (a) `[...mySet]` als Spread braucht `downlevelIteration` oder `target: es2015+` — Fix via `Array.from(mySet)`. (b) Top-level-`await` braucht `module: es2022+` — Fix via `async function main(); main().catch()`. Beide Errors zeigen sich erst beim Prebuild-Hook, nicht beim TS-Lint im Editor. **Pattern:** in `scripts/`-Files diese zwei Idiome bewusst vermeiden, oder bei Bedarf tsconfig erweitern (nicht in Welle 17A.1 gemacht — nicht-invasiver Fix bevorzugt).

### Methodische Lehren (NEU, Welle 17A)

- **L-W17A.1: IG↔FB-Verknüpfung blockiert wegen Werbekonto-Restriction.** Im Business-Portfolio von Rechenfix war die automatische Instagram-zu-Facebook-Crosspost-Verknüpfung blockiert (Meta-Support-Ticket vom 03.06.2026). Ursache war eine Werbekonto-Restriction, die in Meta-Business-Settings sichtbar wurde, sobald wir das automatische Cross-Posting aktivieren wollten. **Pattern für vergleichbare Fälle:** vor Annahme „IG postet automatisch auf FB" konkret in den Business-Settings prüfen, ob die Verknüpfung wirklich aktiv ist — sonst silent failure ohne API-Fehler.
- **L-W17A.2: Variante B (2 API-Calls) robuster als Crosspost.** Statt auf die Crosspost-Verknüpfung zu warten haben wir die Pipeline auf zwei separate API-Calls (Instagram Graph API + Facebook Page API) gebaut. Vorteile: (a) jede Plattform unabhängig deploybar/debugbar, (b) bei IG-Fehler trotzdem FB-Post (kein Short-Circuit im Publisher), (c) keine Verknüpfungs-Drift bei Meta-Policy-Changes. Trade-off: 2 ENV-Vars + 2 Error-Pfade statt einem. Bei Welle 17B (TikTok) analog: lieber eigener API-Call statt Crosspost-Magie.
- **L-W17A.3: MVP-Datenbasis mit 10 Initial-Posts ausreicht für Pipeline-Live.** Statt mit 30+ Posts zu starten haben wir mit 10 Phase-0-Posts live geschaltet. Die Pipeline rotiert dann alle 10 Tage durch denselben Pool — akzeptabler Initial-Cycle. Erweiterung auf 30+ und 170 Posts in eigenem Sprint (17A.X). **Pattern:** bei MVP-Pipelines lieber **früh live mit Minimum-Datensatz** als **spät live mit voller Datenbasis**. Pipeline-Bugs zeigen sich erst im Live-Betrieb (z. B. Rate-Limits, DST-Drift, Token-Drift); ein 10-Post-Live-Run liefert dieselben Lessons-Learned wie ein 170-Post-Live-Run, schneller und billiger.

---

## Pattern-Goldstandard (Welle 13, Stand 08.05.2026)

Top-10-Rechner sind nach Welle 13 auf konsistentem Pattern. Bei Updates und neuen Rechnern muss dieser Pattern eingehalten werden.

### Calculator-Component-Pattern

Innerhalb des `{ergebnis && (...)}`-Blocks (der im `<ErgebnisBereich>` steht, siehe Pflicht 10 oben):

1. Result-Box
2. Custom-UI (rechner-spezifisch)
3. CrossLinks
4. `<div className="mt-4"><AiExplain /></div>` ← ZWINGEND mit mt-4
5. `<div className="mt-6"><ErgebnisAktionen /></div>` ← ZWINGEND mit mt-6

**Beide Wrapper sind Pflicht.** Hintergrund: W13.3.1 + W13.3.6 + W13.4.1 waren drei Spacing-Hotfixes für genau diese Lücke.

### Affiliate-Architektur

- **Single-Box:** via `config.affiliate?:` Property in `RechnerConfig` (Standard ab W13.2)
- **Multi-Box-Custom:** im Component direkt (BN-Pattern, W14: Array-Variante geplant)
- **Kein Affiliate:** Property undefined lassen

### Inhalts-Pattern

Top-Rechner-Erklärungen enthalten:
- Existing-Sektionen (rechner-spezifisch)
- „Anwendungsfälle: Wann brauchen Sie den X-Rechner?" (5 Bold-Lead-Stichpunkte)
- „Häufige Fehler bei der X-Berechnung" (5 Bold-Lead-Stichpunkte)

FAQ ≥ 8 Q&A. Bold-Lead-Pattern: `- **Titel.** Text...`

### Content-Bausteine-Tiefe (W19-Standard, ab 10.06.2026)

Migrierte Rechner (`contentBloecke`, siehe SKILL.md) zielen auf **~1.500 Wörter sichtbaren Text** (Fließtext + Tabellenzellen + Beispielschritte) mit einem **eigenen Leitformat** pro Rechner (dominante Darstellungsform — Tabellen / Diagramme / Vergleiche / Beispielrechnungen — plus eigener inhaltlicher Schwerpunkt). Leitformate sind gegeneinander abzugrenzen, nicht zu vereinheitlichen.

**L-W19.Wortbudget:** Strukturelle Einzigartigkeit (Leitformat) UND Fachtiefe (Wortzahl) sind **zwei getrennte Anforderungen**. Bausteine allein lösen Thin-Content nicht, wenn die `text`-Blöcke zu kurz bleiben (Befund: mwst-Nacharbeit nur ~239 W Fließtext trotz 7 Bausteinen). Konsequenz: **Wort-Budget je text-Baustein verbindlich** festlegen (z. B. Intro 180–220 W, Fach-Blöcke 130–200 W), nicht als Richtwert. Goldstandard-Referenz: `mwst-rechner` (10 Bausteine, ~1.300–1.500 W) in `lib/rechner-config/finanzen.ts`.

### Sensitivitäts-Regel

Bei Gesundheits-/Finanz-/Familien-Themen: keine wertende Sprache, Verweis auf Fachpersonen, Limitierungen klar benennen.

---

## Operative Disziplin

### Verify-Modus nach Deploy

- **Karstens Inkognito-Browser-Screenshots = ground truth**
- Claude macht **keine eigenen `web_fetch`-Aussagen** zu Live-Stand (web_fetch session-übergreifend stale-cached)
- Bei Konflikt zwischen `web_fetch` und Karsten-Screenshot: Karsten gewinnt

### Working-Tree-Disziplin

- `lib/rechner-config/client-data.ts` ist auto-generiertes File (Datums-Stempel-Drift) — **NICHT mit-committen**
- Vor `git add` immer `git status` prüfen, ob client-data.ts dirty ist
- Atomic-Commits: ein Sub-Wellen-Commit, prägnante Message
- **Getrackte Skills unter `.claude/skills/`:** `rechner-builder`, `blog-builder` und (seit Welle 198)
  `karola-rechner` sind versioniert, liegen aber unter der Ignore-Regel `.claude/skills/` (darunter das
  private Skill-Repo für peter-ki und susanne-recht, Begründung in `.gitignore`). `git add <pfad>` nimmt
  geänderte Dateien dort zwar auf, endet aber mit Exit 1 und bricht `&&`-Ketten ab (Welle 166). Deshalb
  `git add -u -- .claude/skills/rechner-builder .claude/skills/blog-builder .claude/skills/karola-rechner`;
  eine neue Datei in diesen drei Skills braucht `git add -f`. Das private Repo darunter nie anfassen.
- **Skill-Kopie in Claude.ai:** Ändert eine Welle `SKILL.md`, eine Referenzdatei, ein Skript oder ein
  Asset von `rechner-builder`, `blog-builder` oder `karola-rechner`, muss Karsten den Skill in Claude.ai
  nachziehen. Der Bericht der Welle nennt die geänderten Skill-Dateien ausdrücklich.

### Pre-Phase-Pflicht

Vor jeder neuen Rechner-Sub-Welle:
1. Component-Code-Upload anfordern
2. Config-Datei-Auszug erbitten
3. Live-Audit durch Karsten-Inkognito
4. Existing-Content-Inventar + Drift-Audit + Custom-UI-Inventar

Nicht blind nach Schablone arbeiten — individueller Plan pro Rechner.

### Beispielrechnungen

Werte aus Live-Calculator ziehen, nicht schätzen. Live-Test ist Teil der Pre-Phase.

### Sub-Wellen-Konvention

Pro Sub-Welle:
- Spec-File: `welle<N>-w<N>-<sub>-<rechner>-spec.md` (umfangreich, Volltexte)
- Prompt-File: `welle<N>-w<N>-<sub>-prompt.md` (Hauptteil ≤ 3.000 Zeichen)
- Hotfix-Prompt: `welle<N>-w<N>-<sub>-<sub2>-hotfix-prompt.md`

Lokale Ablage: `docs/welle<N>/`

## Social-Post-Bilder (`public/social-posts/`, `public/social-videos-src/`, `public/social-videos/`)

Die Kacheln in `public/social-posts/` (Instagram, Facebook), die Hochformate in
`public/social-videos-src/` und die Videos in `public/social-videos/` (TikTok), je eine Datei pro
Rechner, sind **erzeugte Artefakte**. Sie entstehen lokal aus `scripts/social-image-builder.py` und
`scripts/build-tiktok-videos.mjs`. Eyebrow und große Zahlenzeile kommen aus `socialEyebrow` und
`socialHeadline` in `lib/social/captions.json`, Titel, Emoji und Kategorie aus `lib/rechner-config`.
Die Crons `/api/cron/social-post` und `/api/cron/social-post-tiktok` erzeugen keine Bilder — sie
posten ausschließlich die im Repo liegenden Dateien, die Vercel ausliefert.

`lib/social/kacheln-manifest.json` (seit Welle 172) hält je Datei die Eingaben und den SHA-256.
Beide Skripte tragen jede erzeugte Datei dort ein; `--stale` erzeugt nur, was fehlt oder nicht mehr
passt, `--check` meldet es nur (Exit 1).

Daraus folgen fünf Regeln:

1. **Ändert eine Welle `lib/social/captions.json` oder Titel, Emoji oder Kategorie eines Rechners,
   laufen in derselben Welle:**
   ```
   npx tsx scripts/dump-rechner-data.ts
   python scripts/social-image-builder.py --from-config --stale
   python scripts/social-image-builder.py --from-config --vertical --stale
   node scripts/build-tiktok-videos.mjs --stale
   python scripts/social-image-builder.py --from-config --check
   python scripts/social-image-builder.py --from-config --vertical --check
   node scripts/build-tiktok-videos.mjs --check
   ```
   Alle drei `--check` müssen „Veraltet: 0“ melden. Bilder, Videos und `kacheln-manifest.json`
   werden mitcommittet. Sonst liefert die Website Kacheln aus, die nicht mehr zu ihrer eigenen
   Datenquelle passen: Bis Welle 172 zeigten deshalb 136 Kacheln alte Headlines oder Eyebrows.
2. **Bilder und Videos werden nur in einer Welle erzeugt und committet, die das ausdrücklich
   vorsieht** — nie beiläufig als Nebenprodukt einer anderen Arbeit.
3. **Nach jedem lokalen Lauf der Generatoren gehört ein `git status --short` dazu.** Was dort
   erscheint, wird bewusst committet oder verworfen. Liegenlassen ist die schlechteste Variante,
   weil die Dateien beim nächsten weiten `git add` unbemerkt mitrutschen.
4. **Python auf Karstens Rechner:** `G:/Python314/python.exe` (mit Pillow) statt `python`; das
   `python` im PATH gehört zu Inkscape. Emojis, die Segoe UI Emoji nicht kennt (🫁, 🛞, 🪵), zeichnet
   der Builder aus `.fonts/NotoColorEmoji.ttf` (gitignored). Fehlt die Datei, bricht er für diesen
   Rechner ab, statt ein leeres Kästchen zu zeichnen.
5. **Rechner ohne Social-Posts** stehen in `OHNE_SOCIAL_POSTS` in `lib/social/config.ts` (Welle 231),
   derzeit `eauto-foerderung-rechner` und `eauto-verbrenner-rechner`. Der Bild-Generator und `scripts/build-social-queue.ts`
   überspringen sie. Dorthin kommt ein Rechner nur auf Karstens Entscheidung; ein neuer Rechner, der
   dort nicht steht und keine Bilder hat, bleibt in `--check` „Bild fehlt“.

Für Wellen allgemein gilt daraus abgeleitet: Am Ende einer Welle darf `git status --short` nichts
außer `lib/rechner-config/client-data.ts` zeigen. Taucht etwas anderes auf, ist das ein Befund
und wird gemeldet — nicht stillschweigend mitgenommen.
