## ADDED Requirements

### Requirement: Satire-Gate
Vor Veröffentlichung SHALL jede Satire-Meldung automatisch geprüft werden: Stempel und Hinweissatz vorhanden, Länge 150 bis 300 Wörter, Kasten „Was ist wirklich dran?“ mit Quelle, keine Namen aus der Personen-Liste (Kader der Fokus-Vereine, Trainer, Schiedsrichter, Funktionäre), keine Begriffe aus der Sperrliste (u. a. tot, sterben, Verletzung, Krankenhaus, schlagen, Waffe, Krieg, Alkohol, Wette, dick, behindert). Der Schreibschritt SHALL im selben (einzigen) KI-Aufruf eine Selbstprüfung als „Redaktion“ mitliefern (verletzend, beängstigend oder als echte Nachricht missverständlich für 10-Jährige?); fällt sie negativ aus, gilt das Gate als nicht bestanden. Die Quelle im Kasten „Was ist wirklich dran?“ SHALL eine der an diesem Tag abgerufenen Quellen sein.

#### Scenario: Gate schlägt an
- WHEN eine der Prüfungen fehlschlägt
- THEN wird die Satire für diesen Tag ausgeblendet (kein zweiter KI-Aufruf, Free-Tier-Kontingent)
- AND die übrige Ausgabe wird trotzdem veröffentlicht

### Requirement: Gate für Postillon-Originale
Ein Postillon-Original SHALL nur erscheinen, wenn Adresse (www.der-postillon.com), Lizenzangabe, Quellenzeile und Erklär-Kasten vorhanden sind, der Text 60 bis 450 Wörter hat, kein Begriff der harten Sperrliste vorkommt (Verletzung und Krankheit prüft bei Originalen die KI) und die KI-Prüfung im selben (einzigen) Aufruf ihn ausdrücklich als kindgerecht auswählt. Der Abruf SHALL höchstens 1 Feed und 2 Artikelseiten pro Tag laden.

#### Scenario: Postillon nicht erreichbar
- WHEN Feed oder Artikelseite nicht geladen werden können
- THEN läuft die eigene Satire wie gewohnt
