## ADDED Requirements

### Requirement: Keine Kindernamen und keine personenbezogenen Daten
Die Seite MUST NOT Namen von Kindern oder privaten Personen enthalten, keine Konten, keine Formulare, keine Cookies, kein Tracking und keine externen Schriftarten oder Skripte laden.

#### Scenario: Namensfilter
- WHEN generierter Inhalt einen Namen aus der Sperrliste enthält
- THEN schlägt das Content-Gate fehl und die Ausgabe wird nicht veröffentlicht

### Requirement: Sensible Themen
Inhalte SHALL Verletzungen, Niederlagen und Konflikte sachlich und ohne drastische Details darstellen und MUST NOT Sportwetten, Glücksspiel-Werbung, Gewalt, Alkohol oder Skandale mit sexuellem Bezug thematisieren.

#### Scenario: Wett-Bezug in Quelle
- WHEN eine Quellmeldung Wettquoten oder Wettanbieter erwähnt
- THEN werden diese Angaben im Artikel weggelassen

### Requirement: Impressum und Hinweise
Die Seite SHALL einen Hinweis „Private, nicht-kommerzielle Leseseite, Inhalte KI-unterstützt aus genannten Quellen“ sowie Bildnachweise enthalten.
