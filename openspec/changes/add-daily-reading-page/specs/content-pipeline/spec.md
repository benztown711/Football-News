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

### Requirement: Rechtssichere Bilder
Das System SHALL nur eigene Grafiken oder frei lizenzierte Bilder (CC0, CC BY, CC BY-SA, gemeinfrei) mit Urheber- und Lizenzangabe verwenden und MUST NOT Pressefotos fremder Medien anzeigen oder einbetten.

#### Scenario: Kein freies Foto gefunden
- WHEN zu einem Artikel kein frei lizenziertes Foto existiert
- THEN wird eine eigene Grafik-Karte (Vereinsfarben, Icon, Kennzahl) erzeugt
