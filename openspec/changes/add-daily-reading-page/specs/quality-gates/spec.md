## ADDED Requirements

### Requirement: Automatisierte Tests vor jeder Veröffentlichung
Jede Ausgabe SHALL vor Veröffentlichung automatisiert geprüft werden: Content-Gate (Schema, Längen, Quellen, Sperrlisten, Altersfreigaben), Darstellung auf 6 Geräteprofilen (iPhone hoch/quer, Pixel hoch/quer, iPad hoch/quer, Laptop), Barrierefreiheit (axe-core ohne schwere Verstöße), Performance-Budget.

#### Scenario: Test schlägt fehl
- WHEN ein Pflichttest fehlschlägt
- THEN wird die Ausgabe nicht veröffentlicht und die Vorausgabe bleibt online

### Requirement: UX-Prüfung bei Design-Änderungen
Bei sichtbaren Design-Änderungen SHALL ein Persona-Durchlauf (z. B. 10-jähriger Lesemuffel, 13-jähriger Fußball-Nerd) den Weg „Seite öffnen, Artikel wählen, lesen, Quiz schaffen“ prüfen.

### Requirement: Abnahme
Neue Funktionen SHALL erst nach Abnahme durch Atti als fertig gelten.
