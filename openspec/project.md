# Projekt: Kinder-Sportzeitung (Arbeitstitel „Morgen-Kick“)

## Zweck
Eine täglich um 06:00 Uhr (Europe/Berlin) aktualisierte Leseseite für fußballbegeisterte
Kinder (10 bis 14 Jahre, z. B. U11/U13-Spieler). Ziel: Kinder lesen freiwillig, weil die
Inhalte sie packen, und tauschen sich darüber aus („Hast du schon gelesen …?“).
Stil: Boulevard-Optik wie eine Sportzeitung (catchy Titel, klare Typo), Inhalt seriös,
Fachbegriffe erlaubt und erklärt.

## Zielgruppe und Nutzung
- Kinder 10 bis 14, lesen v. a. auf iPhone/Android, auch iPad und Laptop.
- Link wird geteilt (Mannschaft, Schulklasse). Daher: keine Kindernamen, kein Login,
  keine personenbezogenen Daten.
- Product Owner und Abnahme: Atti (fachlich). Technik entscheidet das Entwicklungsteam.

## Rahmenbedingungen
- Vollständig kostenlos im Betrieb (Hosting, Build, Zeitsteuerung, KI-Texte).
- Urheberrecht: keine fremden Texte oder Fotos übernehmen. Fakten werden in eigenen
  Worten nacherzählt, Quellen werden genannt.
- Spec-driven Entwicklung nach OpenSpec: Änderungen starten als Change-Proposal unter
  `openspec/changes/`, nach Abnahme werden Specs nach `openspec/specs/` übernommen.

## Tech-Stack (Entscheidung Entwicklungsteam)
- Statische Seite, gehostet auf GitHub Pages (öffentliches Repo, kostenlos).
- Täglicher Lauf per GitHub Actions `schedule` mit `timezone: "Europe/Berlin"`, 06:00.
- Inhalte: RSS/Feeds seriöser Quellen + KI-Umschreibung (Google Gemini API, Free Tier)
  in strukturiertes JSON; daraus generiert ein Build-Skript statisches HTML.
- Kein Framework-Zwang: Node.js (LTS), Vanilla HTML/CSS/JS, keine Tracker, keine Cookies.
- Tests: `node:test` (Logik), JSON-Schema + Inhaltsregeln (Content-Gate),
  Playwright (Geräte-Emulation iPhone, Pixel, iPad, Laptop; Hoch- und Querformat),
  axe-core (Barrierefreiheit), Lighthouse-Budget (Performance).

## Konventionen
- Sprache der Seite und der Specs: Deutsch. Code und Commits: Englisch.
- Anforderungen mit SHALL/MUST, Szenarien als WHEN/THEN.
