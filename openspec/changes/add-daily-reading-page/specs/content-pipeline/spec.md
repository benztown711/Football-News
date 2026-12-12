## ADDED Requirements

### Requirement: Tägliche Ausgabe um 06:00 Uhr
Das System SHALL jeden Tag um 06:00 Uhr Europe/Berlin eine neue Ausgabe erzeugen und veröffentlichen.

#### Scenario: Normaler Lauf
- WHEN es 06:00 Uhr in Berlin ist
- THEN wird eine neue Ausgabe gebaut und spätestens 06:30 Uhr veröffentlicht
- AND die Seite zeigt Datum und Uhrzeit der Aktualisierung

#### Scenario: Lauf schlägt fehl
- WHEN Sammeln, Schreiben oder Prüfen fehlschlägt
- THEN bleibt die Vorausgabe online mit Hinweis „Neue Ausgabe kommt gleich“
- AND um 07:00 Uhr erfolgt ein zweiter Versuch
- AND Atti erhält eine Fehler-Benachrichtigung

### Requirement: Seriöse Quellen
Das System SHALL Meldungen nur aus einer konfigurierten Liste seriöser Quellen beziehen (z. B. kicker, SPORT1, Sportschau, BILD/SPORT BILD, UEFA, DFB, Vereine) und jede Meldung mit mindestens einer Quelle belegen.

#### Scenario: Meldung ohne Quelle
- WHEN ein generierter Artikel keine Quelle enthält
- THEN wird er nicht veröffentlicht

### Requirement: Eigene Texte statt Kopien
Das System SHALL Inhalte in eigenen Worten neu schreiben und MUST NOT Sätze aus Quelltexten wörtlich übernehmen (Ausnahme: kurze, gekennzeichnete Zitate).

#### Scenario: Zu große Übereinstimmung
- WHEN ein Absatz mehr als 12 aufeinanderfolgende Wörter mit dem Quelltext teilt
- THEN wird der Artikel neu generiert oder verworfen

### Requirement: Echte Fotos mit Bildnachweis
Das System SHALL zu jedem Artikel bevorzugt ein echtes Foto anzeigen, das unter freier Lizenz steht (CC0, CC BY, CC BY-SA, gemeinfrei), primär von Wikimedia Commons (z. B. Hauptbild des Wikipedia-Artikels zu Spieler, Trainer, Stadion, Tier, Ort), und SHALL am Bild Urheber, Lizenz und Quelle nennen. Es MUST NOT Pressefotos von Medien oder Agenturen (kicker, BILD, SPORT1, dpa, imago, Getty u. a.) anzeigen, verlinken oder einbetten, auch nicht mit Quellenangabe.

#### Scenario: Artikel über einen Spieler
- WHEN ein Artikel eine Hauptperson hat (z. B. Spieler oder Trainer)
- THEN wird deren freies Foto von Wikimedia Commons gezeigt
- AND unter dem Bild steht „Foto: Urheber / Lizenz, Wikimedia Commons“ mit Link zur Bildseite

#### Scenario: Kein freies Foto gefunden
- WHEN zu einem Artikel kein frei lizenziertes Foto existiert
- THEN wird ein freies Foto zum Verein, Stadion oder Thema gewählt
- AND falls auch das fehlt, eine eigene Grafik-Karte (Vereinsfarben, Kennzahl)

#### Scenario: Foto lädt nicht
- WHEN ein Foto nicht geladen werden kann
- THEN erscheint automatisch die Grafik-Karte, ohne leere Fläche
