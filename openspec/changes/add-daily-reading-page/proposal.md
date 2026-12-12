# Change: Tägliche Kinder-Sportzeitung (MVP)

## Warum
Es gibt eine erste Version aus ChatGPT („Lernwelt“). Gut daran: Zeitungs-Optik, Quiz pro
Artikel, Erklär-Tooltips für Fachbegriffe. Schwächen: Kindername im Seitentitel, keine
Bilder, aufgeblähte und sich wiederholende Texte (Füllabsätze), Wissensthemen zu speziell
(„Druckschatten im Gestein“), Transfer-Ticker versteckt, Lesezeit 5 Min. pro Artikel
fühlt sich für 10- bis 12-Jährige zu lang an.

## Was sich ändert
- Neue, teilbare Seite ohne Kindernamen, täglich 06:00 Uhr neu.
- Rubriken: Top-Story, Fußball-News (Fokus VfB, FC Bayern, DFB-Team, deutsche Teams
  international, europäische Top-Klubs), Transfer-Gerüchte, Rekorde, „Wusstest du schon?“
  (Sachunterricht, Erdkunde, Bio/Tiere), Stuttgart & BW, Games.
- Catchy Artikel auf Erwachsenenniveau (Zielgruppe ab Klasse 5): News 350 bis 550 Wörter,
  Story des Tages 600 bis 900 Wörter, Wissen 150 bis 250 Wörter; Lesezeit wird automatisch
  berechnet (170 Wörter/Min.).
- Englisch nebenbei: Fachbegriffe antippen zeigt den englischen Begriff, eine Quizfrage
  pro Artikel auf Englisch, dazu eine Rechenfrage.
- Echte Fotos mit Bildnachweis (freie Lizenzen, v. a. Wikimedia Commons), eigene
  Grafik-Karten nur als Ersatz.
- Leichte Gamification ohne Login: Quiz, Lese-Serie, Abzeichen, nur lokal im Gerät.
- Automatisierte Qualitäts-Tore (Inhalt, Geräte, Barrierefreiheit, Performance).

## Nicht im Umfang (später)
- Ranglisten zwischen Kindern, Teams oder Klassen (bräuchte Login/Namen).
- Kommentare, Chat, Push-Benachrichtigungen.
- Eigene App im App Store (Seite ist als Web-App auf den Homescreen installierbar).

## Auswirkungen
- Neue Capabilities: content-pipeline, news-sections, article-reader, engagement,
  privacy-safety, responsive-ui, quality-gates.
- Atti muss einmalig einen kostenlosen API-Schlüssel anlegen (siehe design.md).
