## ADDED Requirements

### Requirement: Quiz pro Artikel
Jeder Artikel SHALL ein Quiz mit 3 Fragen haben, deren Antworten im Text stehen.

#### Scenario: Quiz geschafft
- WHEN ein Kind mindestens 2 von 3 Fragen richtig beantwortet
- THEN gilt der Artikel als „gelesen“ und es gibt einen Stern

### Requirement: Lese-Serie und Abzeichen
Die Seite SHALL eine Lese-Serie (Tage in Folge mit mindestens einem geschafften Artikel) und Abzeichen (z. B. „Transfer-Experte“, „Wissens-Kanone“) anzeigen, gespeichert nur im Gerät.

#### Scenario: Neues Gerät
- WHEN ein Kind die Seite auf einem anderen Gerät öffnet
- THEN beginnt der Fortschritt dort neu (kein Konto, keine Synchronisation)

### Requirement: Teilen-Impuls
Jeder Artikel SHALL eine „Frag deine Freunde“-Frage enthalten, die zum Austausch in Mannschaft oder Klasse anregt, sowie eine Teilen-Funktion, die nur den Link zur Seite teilt.
