## ADDED Requirements

### Requirement: Satire-Rubrik
Die Seite SHALL eine Rubrik „Satire“ mit höchstens einer Meldung pro Tag anbieten. Die Meldung SHALL 150 bis 300 Wörter lang sein, im Ton einer seriösen Nachricht über ein offensichtlich absurdes Ereignis aus der Fußballwelt erzählt werden und eine catchy Schlagzeile haben. Die Rubrik SHALL nach „Games“ als letzte Inhalts-Rubrik erscheinen. Thema SHALL eine Meldung des Tages sein (Satire auf das, was gerade passiert), Satire-Meldungen tragen kein Foto (image null), nur eine eigene Grafik.

#### Scenario: Kein guter Witz
- WHEN der Schreibschritt keine Satire erzeugt, die das Satire-Gate besteht
- THEN wird die Rubrik an diesem Tag ausgeblendet statt mit einem schwachen Text befüllt

### Requirement: Satire unübersehbar gekennzeichnet
Jede Satire-Meldung SHALL auf Karte und Artikelansicht einen Stempel „SATIRE“ und direkt unter der Schlagzeile den Hinweis „Satire: alles erfunden“ tragen. Die Schlagzeile allein SHALL bereits ein erkennbar absurdes Element enthalten, damit sie auch ohne Kontext (z. B. als Screenshot) nicht als echte Nachricht durchgeht. Satire-Meldungen MUST NOT im Transfer-Ticker, in der Story des Tages oder in den Fußball-News erscheinen.

#### Scenario: Screenshot der Karte
- WHEN jemand nur die Karte einer Satire-Meldung sieht
- THEN sind Stempel „SATIRE“ und Hinweis im sichtbaren Bereich

### Requirement: Echter Kern mit Lernwert
Jede Satire-Meldung SHALL einen Kasten „Was ist wirklich dran?“ (40 bis 90 Wörter) mit dem realen, durch eine abgerufene Quelle belegten Hintergrund enthalten (z. B. Höhe von Transfersummen, Dauer von VAR-Prüfungen, Regeln im Kinderfußball) sowie zwei Quizfragen: eine zur Erkennung von Satire, eine zum echten Kern.

#### Scenario: Kein belegbarer Kern
- WHEN zum Thema kein belegter Fakt gefunden wird
- THEN wird ein anderes Thema gewählt

### Requirement: Grenzen des Humors
Satire SHALL frech und bissig sein und darf Vereine, Verbände, Ligen und Institutionen (z. B. VfB, FC Bayern, DFB, FIFA, UEFA, VAR) sowie Rollen und Typen (der Sportdirektor, Eltern am Spielfeldrand, der Schiedsrichter) aufs Korn nehmen. Sie MUST NOT reale lebende Personen namentlich nennen oder erkennbar beschreiben, und MUST NOT Tod, Verletzungen, Krankheit, Gewalt, Unglücke, Krieg, Politik, Religion, Herkunft, Geschlecht, Aussehen, Körpergewicht, Behinderung, Sexualität, Alkohol oder Glücksspiel zum Gegenstand des Witzes machen. Kinder, Jugendteams und Amateurspieler MUST NOT Ziel des Spotts sein. Über die Zeit SHALL der Spott fair verteilt sein, auch der VfB Stuttgart bekommt sein Fett weg.

#### Scenario: Witz über einen Spieler
- WHEN eine Pointe einen realen Spieler namentlich betrifft
- THEN wird die Person durch eine erfundene oder generische Figur ersetzt („ein Bundesliga-Stürmer“)

#### Scenario: Immer derselbe Verein
- WHEN derselbe Verein in den letzten 7 Ausgaben schon zweimal Ziel der Satire war
- THEN wählt der Schreibschritt einen anderen Verein oder ein vereinsneutrales Thema

### Requirement: Eigene Pointen
Satire-Texte SHALL vollständig selbst geschrieben sein. Der Postillon und andere Satire-Seiten MUST NOT als Quelle abgerufen und MUST NOT im Prompt zitiert werden; Schlagzeilen und Pointen fremder Satire MUST NOT übernommen werden.
