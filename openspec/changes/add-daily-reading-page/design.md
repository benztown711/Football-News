# Design: Architektur MVP

## Überblick
```
06:00 Europe/Berlin  GitHub Actions (cron, timezone)
   │
   ├─ 1. Sammeln     RSS/Feeds: kicker, SPORT1, Sportschau, Google-News-Suchen,
   │                 UEFA, DFB, Vereinsseiten, SWR (BW), Spiele-Blogs, Wikipedia
   ├─ 2. Auswählen   Duplikate entfernen, nach Fokus-Teams und Aktualität gewichten
   ├─ 3. Schreiben   Gemini API (Free Tier), wenige gebündelte Aufrufe, Ausgabe als JSON
   │                 nach festem Schema (Titel, Teaser, Text, Glossar, Quiz, Quellen)
   ├─ 4. Prüfen      Content-Gate: Schema, Wortzahl, Quellenpflicht, Namensfilter,
   │                 Sperrwörter, Altersfreigabe Games
   ├─ 5. Bauen       Node-Skript erzeugt statisches HTML + Grafik-Bilder (SVG)
   └─ 6. Veröffentl. GitHub Pages; bei Fehler bleibt die Vorausgabe online
```

## Entscheidungen
| Thema | Entscheidung | Begründung |
|---|---|---|
| Hosting | GitHub Pages | kostenlos, Repo ist öffentlich, HTTPS inklusive |
| Zeitsteuerung | GitHub Actions `schedule` mit `timezone: "Europe/Berlin"` | seit März 2026 unterstützt, keine Sommerzeit-Bastelei |
| KI-Texte | Google Gemini API, Free Tier | kostenlos, gutes Deutsch; Eingaben sind öffentliche News, daher unkritisch, dass Google Free-Tier-Daten auswerten darf |
| Alternative KI | Täglicher Claude-Code-Auftrag über Attis bestehendes Claude-Abo | keine neue Anmeldung, beste Textqualität, verbraucht aber Abo-Kontingent |
| Verworfen | GitHub Models | Dienst wurde am 30.07.2026 eingestellt |
| Verworfen | Bezahlte APIs (OpenAI, Anthropic API) | nicht kostenlos |
| Bilder | Echte Fotos von Wikimedia Commons (Hauptbild des Wikipedia-Artikels, nur CC0/CC BY/CC BY-SA/PD) mit Urheber, Lizenz, Link; Ersatz: eigene SVG-Grafikkarte | Atti wünscht echte Fotos. Commons hat aktuelle Spielerfotos (z. B. WM 2026, CC BY-SA 4.0). Pressefotos von kicker/BILD/SPORT1 stammen von Agenturen (dpa, imago, Getty), Quellenangabe macht sie nicht nutzbar |
| Texte | Fakten in eigenen Worten, Quellenname nennen | Fakten sind frei, Formulierungen nicht |
| Wissen/Rekorde | nur aus einer abgerufenen Quelle (z. B. Wikipedia-Artikel aus kuratierter Themenliste) zusammenfassen | verhindert erfundene Fakten |
| Frontend | Vanilla HTML/CSS/JS, kein Framework | schnell auf alten Handys, wenig Wartung |
| Fortschritt/Quiz | `localStorage` im Gerät | kein Login, keine Daten beim Betreiber |

## Kostenrahmen
- GitHub Pages + Actions (öffentliches Repo): 0 €.
- Gemini Free Tier: tägliche Last ca. 8 bis 12 Aufrufe, liegt im Freikontingent.
  Ausfallsicherung: bei Kontingent-Fehler bleibt die Vorausgabe online, Banner „Heute
  etwas später“, automatischer zweiter Versuch um 07:00.

## Risiken
- KI-Fehler bei Fakten: Content-Gate + Pflicht-Quellenangabe + Gerüchte klar als
  „Gerücht“ markiert. Abnahme der ersten Ausgaben durch Atti.
- Feeds ändern sich: Quellenliste in einer Konfigurationsdatei, Tests schlagen an.
- Free-Tier-Bedingungen ändern sich: Umschalten auf Claude-Auftrag vorbereitet.
