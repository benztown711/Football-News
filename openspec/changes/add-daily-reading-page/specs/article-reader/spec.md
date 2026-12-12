## ADDED Requirements

### Requirement: Startseite im Zeitungsstil
Die Startseite SHALL oben die Story des Tages groß zeigen, darunter Rubriken als scrollbare Karten mit Bild, Kategorie, Titel, Teaser und Lesezeit.

#### Scenario: Erster Blick auf dem Handy
- WHEN ein Kind die Seite im Hochformat öffnet
- THEN sieht es ohne Scrollen Logo, Datum und die Story des Tages mit Bild und Titel

### Requirement: Artikelansicht
Die Artikelansicht SHALL Titel, Bild mit Bildnachweis, Lesezeit, Text, Glossar-Erklärungen per Antippen, Quellen und ein Quiz enthalten.

#### Scenario: Fachbegriff antippen
- WHEN ein Kind auf einen markierten Fachbegriff tippt
- THEN erscheint eine Sprechblase direkt am Wort mit dem englischen Begriff (z. B. „stoppage time“) und 1 bis 2 typischen Reporter-Halbsätzen auf Englisch (z. B. „...deep into stoppage time...“), ohne deutsche Erklärung
- AND die Seite wechselt nicht und verschiebt den Text nicht
- AND ein Tippen daneben oder Scrollen schließt die Sprechblase

### Requirement: Englisch nebenbei lernen
Jeder Fußball-Artikel SHALL mindestens 6 markierte Fachbegriffe mit englischer Übersetzung enthalten (bevorzugt Nomen wie Strafraum: penalty area, Stürmer: striker, Konter: counter-attack).

### Requirement: Englische Sprachausgabe
Begriff und Reporter-Sätze in der Sprechblase SHALL per Lautsprecher-Knopf auf Englisch vorgelesen werden (Sprachausgabe des Geräts, amerikanisches Englisch (en-US), auch bei Schreibweise und Begriffen, kostenlos, ohne externen Dienst). Ohne Sprachausgabe im Browser SHALL der Knopf ausgeblendet sein.

#### Scenario: Vorlesen auf dem iPhone
- WHEN ein Kind auf den Lautsprecher neben „stoppage time“ tippt
- THEN liest das Gerät den Begriff auf Englisch vor

### Requirement: Bildnachweis dezent
Der Bildnachweis SHALL auf Karten klein und hochkant am rechten Bildrand stehen und in der Artikelansicht vollständig mit Link unter dem Bild.

### Requirement: Externe Links
Die Seite SHALL Quellen namentlich nennen und MUST NOT auf externe Nachrichtenseiten verlinken (dortige Werbung und Inhalte sind nicht kindgerecht), sofern Atti nichts anderes entscheidet.

### Requirement: Schriftgröße
Die Artikelansicht SHALL die Schriftgröße in mindestens drei Stufen umschaltbar machen und die Wahl im Gerät merken.
