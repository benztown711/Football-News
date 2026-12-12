## ADDED Requirements

### Requirement: Rubriken
Die Seite SHALL folgende Rubriken anbieten: Story des Tages, Fußball-News, Transfer-Gerüchte, Rekorde, Wusstest du schon?, Stuttgart & BW, Games.

#### Scenario: Rubrik ohne Inhalt
- WHEN es für eine Rubrik an einem Tag nichts Passendes gibt
- THEN wird die Rubrik ausgeblendet statt mit Füllstoff befüllt

### Requirement: Fußball-Fokus und Gewichtung
Fußball-News SHALL nach Priorität ausgewählt werden: 1) VfB Stuttgart, FC Bayern, DFB-Team (Herren, wichtige Frauen-Turniere), 2) deutsche Teams in UEFA-Wettbewerben, Supercups, Nations League, 3) Top-News der fünf großen Ligen, v. a. Real Madrid, FC Barcelona, Arsenal, Manchester City, Liverpool.

#### Scenario: Spieltag
- WHEN am Vortag VfB, Bayern oder ein deutsches Team international gespielt hat
- THEN erscheint dazu mindestens ein Artikel mit Ergebnis und Einordnung

### Requirement: Transfer-Gerüchte klar gekennzeichnet
Transfer-Meldungen SHALL als „Fix“, „Heiß“ oder „Gerücht“ markiert sein und die Quelle nennen.

#### Scenario: Unbestätigtes Gerücht
- WHEN eine Meldung nur von einem Medium berichtet wird
- THEN trägt sie das Label „Gerücht“ und den Namen des Mediums

### Requirement: Artikellänge, Lesezeit und Ton
Texte SHALL für ambitionierte Fußballer geschrieben sein, sprachlich auf Erwachsenenniveau (Zielgruppe ab Klasse 5), Fachbegriffe ausdrücklich erwünscht und per Glossar erklärt. Längen: News 350 bis 550 Wörter, Story des Tages 600 bis 900 Wörter, Wissen/Rekorde 150 bis 250 Wörter. Die angezeigte Lesezeit SHALL automatisch aus der Wortzahl berechnet werden (170 Wörter pro Minute, gerundet, mindestens 1 Min.). Titel SHALL catchy und neugierig machend sein, MUST aber zum Inhalt passen (kein Clickbait mit falschem Versprechen). Längere Texte SHALL mit Zwischenüberschriften gegliedert sein.

#### Scenario: Lesezeit
- WHEN ein Artikel 560 Wörter hat
- THEN zeigt die Seite „3 Min.“

#### Scenario: Füllstoff
- WHEN ein Absatz keine neue Information zum Thema enthält (generische Floskeln)
- THEN wird er im Content-Gate beanstandet

### Requirement: Wissen und Rekorde altersgerecht
„Wusstest du schon?“ und „Rekorde“ SHALL Themen wählen, die 10- bis 14-Jährige faszinieren (Tiere, Weltall, Körper, Erde, Technik, Sport-Rekorde) mit einem klaren Aha-Moment, belegt durch eine abgerufene Quelle.

### Requirement: Games nur altersgerecht
Die Games-Rubrik SHALL nur Spiele mit USK-Freigabe bis 12 behandeln (z. B. EA SPORTS FC, Minecraft, Brawl Stars, Rocket League, Fortnite, Mario Kart, Pokémon).

#### Scenario: Spiel ab 16 oder 18
- WHEN eine Meldung ein Spiel mit USK 16 oder 18 betrifft
- THEN wird sie nicht veröffentlicht

### Requirement: Stuttgart & BW
Die Rubrik SHALL kindgerechte, positive oder spannende Meldungen aus Stuttgart und Baden-Württemberg bringen (Sport, Tiere/Wilhelma, Wissenschaft, Events) und MUST NOT Kriminalität oder Unglücke thematisieren.

### Requirement: Home Drill (Training für daheim)
Die Rubrik „Home Drill“ SHALL jeden Tag genau eine Übung zeigen, die Kinder daheim fast ohne Ausstattung machen können. Die Übungen MUST aus einer festen, redaktionell geprüften Liste stammen (`config/drills.json`, nicht KI-generiert) und täglich rotieren. Jede Übung SHALL Dauer, Material, 3 bis 5 Schritte, einen Coach-Tipp, einen Sicherheitstipp und einen Profi-Bezug nennen sowie den englischen Begriff mit Sprachausgabe (en-US) anbieten.

#### Scenario: Nichts geht kaputt
- WHEN eine Übung einen Ball braucht
- THEN verlangt sie nur einen Sockenball oder weichen Ball und keine Schüsse in der Wohnung

#### Scenario: Geschafft
- WHEN das Kind „Geschafft!“ antippt
- THEN bekommt es einmal pro Tag einen Stern, der Tag zählt für die Serie, und der Knopf bleibt nach dem Neuladen als erledigt markiert
