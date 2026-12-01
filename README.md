# BURAK 2.0

Persönliches Lebensmanagement, deutschsprachige installierbare PWA für iPhone/iPad. Keine Konten, keine Werbung, keine Server-Datenbank. Primärfarbe `#10b981`, Dunkel-/Hellmodus, Apple × Structured × Premium.

## Stand
- Produktionsbranch `main`: v0.2.0, freigegeben und vom Nutzer getestet.
- `release/v0.3.0`: Entwicklungsstand Tagesplanung, nicht veröffentlicht.

## Freigegebener Umfang v0.3.0
Heute und Planung: hybrider Zeitstrahl, Wochenübersicht, Monatskalender, Schnellerfassung und vollständiger Aufgabeneditor, Wiederholungen, Standard- und eigene Kategorien, Posteingang, Unteraufgaben, freie Zeit, aktuelle Uhrzeit, Drag & Drop, Tagesfortschritt, manuelle/automatische Tagesvorlagen, individuell einstellbare überfällige Aufgaben, lokale Erinnerungen plus optionale Apple-Kurzbefehle.
Islam, Finanzen, Ziele/Notizen und Beruf bleiben inhaltlich unverändert; Ernährung/Fitness nicht Teil des Projekts.

## Architektur und Datensicherheit
- `index.html`: App-Shell, `style.css`: Design, `app.js`: Datenbank, Navigation, Notizen, Einstellungen, Update-UI.
- `planner-core.js`: Datenmodell, Migration, Serienausnahmen, Vorlagen und freie Zeit.
- `planner-ui.js`: Planung und Bedienung.
- IndexedDB: Datenbank `burak2`, DB-Version 1, Store `app`, Schlüssel `state` unverändert.
- Datenformat v2 ergänzt v1 um Felder; Migration beim Laden/Import, Schreibvalidierung in einer atomaren IndexedDB-Transaktion mit aktuellem Datenstand. Beim ersten Schreiben aus v1 wird zusätzlich die alte Version unter `pre-v0.3.0` lokal gesichert und kann in Einstellungen exportiert werden. Altes v1-Backup importierbar; ein v2-Backup ist nicht für v0.2.0 geeignet.
- `sw.js`: versionierter Offline-Shell-Cache, kontrollierte Aktivierung; neue Skripte vollständig vorhalten. Keine IndexedDB-Löschung.
- Keine privaten Beispieldaten, Backups oder Zugangsdaten ins öffentliche GitHub-Repository laden.

## Entwurfsentscheidungen und offene Prüfungen
- Fehlende Monatstage (z. B. 31. Februar) werden übersprungen; Serienabschluss pro Termin, Ausnahmen lokal.
- Überfällige Einzelaufgaben (auch manuell angewendete Vorlagen) können automatisch auf heute verschoben werden. Serienvorkommen und automatisch erzeugte Vorlagenaufgaben bleiben zur Vermeidung von Rückstau separat nachholbar (Serien: 90 Tage in der Liste).
- Vorlagen werden bei geöffneter App materialisiert, rückwirkend bis 366 Tage und bei Navigation in zukünftige Tage. Keine Hintergrund-Ausführung bei geschlossener PWA. Pro Vorlage/Tag einmalige Anwendung; beim Speichern eines Tages als Vorlage ist dieser Ursprungstag bereits angewendet. Manuelle Anwendung warnt bei Überschneidungen; Zeitstrahl zeigt Konflikte.
- Vorlagen aus bestehenden Tagen; der Vorlageneditor erlaubt Auswahl der enthaltenen Aufgaben, Name, Wochentage sowie Bearbeitung von Titel, Beginn und Dauer pro Vorlagenaufgabe. Weitere Aufgabendetails werden über einen vorbereiteten Tag und erneutes Speichern geändert. Wochen- und Monatsansicht zählen auch noch nicht materialisierte zukünftige automatische Vorlagen.
- Drag & Drop über Ziehgriff auf Zeitblöcke/freie Zeit oder Wochentage, alternativ Editor. Zeitstrahl ist komprimiert, nicht streng proportional. Touch-Verhalten und visuelle Darstellung sind auf Safari/iPhone noch zu prüfen.
- Lokale Erinnerungen als App-Hinweis nur bei aktiver App (30-Sekunden-Prüfung, 2-Minuten-Fälligkeitsfenster); keine zuverlässigen Hintergrundalarme. Apple-Übergabe ist manuell und noch nicht auf einem Gerät getestet.
- Aktuelle Zeit und Überschneidungen werden lokal angezeigt. Tagesfortschritt zählt geplante Aufgaben des gewählten Tages, nicht den Übertrag eines Vortages.
- Kein echtes iPhone, kein realer IndexedDB-/Service-Worker-Laufzeittest und kein tatsächliches Nutzerbackup in der Entwicklungsumgebung verfügbar. Vor Veröffentlichung sind diese Prüfungen nachzuholen.

## Apple-Erinnerungen
Die App kann gespeicherte Aufgaben als URL-kodierten JSON-Text an einen auf dem iPhone eingerichteten Kurzbefehl namens **BURAK 2.0 Erinnerung** senden. Felder: title, description, date, time, reminders (Minuten vor Beginn). In Kurzbefehle muss der Text in ein Wörterbuch umgewandelt und für jeden gewünschten Offset eine Erinnerung mit passendem Fälligkeitszeitpunkt erstellt werden. Berechtigungen müssen vom Nutzer erteilt werden. Doppelte native Einträge bei wiederholtem Export und Aktualisieren/Löschen in Apple-Erinnerungen sind noch nicht automatisch abgeglichen. Einrichtung und Test vor Nutzung nötig.
Apple-Dokumentation: https://support.apple.com/en-euro/guide/shortcuts/apd624386f42/ios

## Prüfung und Veröffentlichung
1. Pro Bereich: Anforderungen und Design gemeinsam freigeben, separate Branch-Entwicklung.
2. Syntax, Datenmigration, alte Backups, Aufgaben/Serien, Vorlagen, Kalender und Randfälle prüfen.
3. Separat im Browser testen (isolierte Testdaten): Installation, Offline-Neustart, Update von v0.2.0 mit Aufgaben/Notizen, Import/Export, Touch und Erinnerungen.
4. Erst nach Nutzerfreigabe nach main mergen; danach iPhone-Praxistest und Übergabe an nächsten Projektchat.
Keine Veröffentlichung ohne Freigabe. Version im app.js und Cache/Release in sw.js gemeinsam aktualisieren. Vor dem Versionswechsel alle anderen App-Fenster schließen; v0.2 kennt das neue Datenformat nicht.

## Qualitätskontrolle v0.3.0
- 6 JavaScript-Dateien einschließlich beider Testdateien syntaktisch geprüft.
- 42 Assertions aus `tests/planner.test.cjs` gegen die zurückgelesenen Branch-Dateien erfolgreich ausgeführt (JavaScript-Testumgebung mit Datei-/Assert-Adapter).
- 13 zusätzliche simulierte UI-/Editor-Assertions erfolgreich: Kalender, Zeitstrahl, Mitternachtsübertrag, escaping, Editor, Einstellungen, Presets, Serie, Posteingang und Dauer.
- 8 simulierte Speichertransaktions-Assertions erfolgreich: Erstmigration, v1-Sicherung, weitere Schreibvorgänge, ungültige Daten und Abbruch.
- `tests/browser.test.cjs` und GitHub-Actions-Workflow `.github/workflows/planner-check.yml` hinzugefügt: geplanter echter Chromium-Test für Update von v0.2, Datenübernahme, Notizen, Aufgaben, Kalender, Posteingang und Offline-Neustart. Kein erfolgreicher Workflow-Lauf bestätigt; die Simulationen ersetzen keinen Browser- oder iPhone-Test.
- Apple-Erinnerungen weiterhin manuelle Übergabe, keine automatische Synchronisierung; ohne Datum/Uhrzeit inaktiv. Native Einrichtung, Safari, Touch und Hintergrundverhalten bleiben zu prüfen.
- Veröffentlichung weiterhin blockiert: Browser-Update/Offline-Test bestätigen, Nutzerbackup exportieren, Freigabe einholen, dann Merge; iPhone-Praxistest danach. Keine Änderungen an main.

## V0.4.0 – Entwicklungsstand (nicht veröffentlicht)
- Basis: freigegebene V0.3.1. Die vorherigen README-Abschnitte dokumentieren historische V0.3.0-Entscheidungen.
- Heute zeigt den aktuellen Tag, Planung öffnet eine Kalenderübersicht mit separaten Unterseiten; Ziehen zwischen Wochentagen weiterhin in der Tagesplanung.
- Offene Konfliktpaare werden mit Namen, Schnittmenge und roten Aufgabenmarkierungen dargestellt. Erledigte Vorkommen werden nicht gezählt, auch bei Überträgen über Mitternacht.
- Tag umplanen: ausgewählte offene Aufgaben gemeinsam um Minuten oder auf morgen verschieben; Datum und Zeit je Aufgabe editierbar, feste Termine durch Abwählen schützen. Vorschau vor Übernahme, letztes Umplanen innerhalb der laufenden App-Sitzung rückgängig machen, nur wenn betroffene Aufgaben unverändert sind. Serien werden nur für das konkrete Vorkommen geändert.
- Neue Aufgabe: Speichern und Apple-Erinnerungen übergeben ohne erneutes Öffnen. Keine automatische Aktualisierung bereits exportierter Erinnerungen.
- Lokale Aktualisierung per Wischgeste am oberen Bildschirmrand; Notizen per Kopierbutton. Datenformat v2, IndexedDB und Sicherungsschlüssel unverändert.
- Automatisierte Tests und abschließender iPhone-Praxistest erforderlich; kein Merge ohne Freigabe.
