# Design: Satire-Rubrik

## Ablauf (im täglichen Lauf, nach den News)
1. `scripts/generate.mjs` ruft `satire({ generate, headlines, date, people, recentTargets })`
   aus `scripts/sections/satire.mjs` auf, wenn das Modul existiert.
2. Vorab ohne KI: Postillon-Feed (Label Sport) lesen, bis zu 2 neue Artikelseiten laden,
   Text aus `#post-body` holen, Wortsperre anwenden (`fetchPostillonCandidates`).
   Seitenstruktur am 12.12.2026 an 6 echten Artikeln geprüft.
3. Genau **ein** Gemini-Aufruf (Free Tier): erst Kandidaten auf Kindertauglichkeit prüfen
   (`pick`), sonst eigene Satire zu einer Meldung des Tages.
4. `checkSatire` prüft Kennzeichnung, Länge, Sperrbegriffe, echte Namen (`people` = Kader,
   Trainer, Schiris aus den Quellen), Vereins-Rotation und die Selbstprüfung der KI.
5. Fällt etwas durch, bleibt die Rubrik an dem Tag leer. Die Ausgabe erscheint trotzdem.

## Datenform
`sections.satire[]` mit 0 oder 1 Artikel im gemeinsamen Artikelformat, zusätzlich
`kind: "satire"`, `kicker: "SATIRE"`, `label: "Satire: alles erfunden"`, `image: null`,
`target` (veräppelter Verein oder `neutral`, für die Rotation). Der Kasten
„Was ist wirklich dran?“ steckt als `{h}` + `{p}` am Ende von `body`, damit das
Template nichts extra können muss.

Postillon-Originale tragen zusätzlich `origin: { name, url, authors, published, license,
licenseUrl }`; die Quellenzeile steht als letzter `{p}` im Kasten, damit sie immer sichtbar ist.

## Lizenz Postillon
Fußzeile der Seite: „Alle Texte auf Der Postillon stehen unter CC BY-NC-SA 3.0 DE
(nicht-kommerziell)“. Pflichten: Namensnennung mit Adresse und Lizenz, keine kommerzielle
Nutzung, Weitergabe unter gleichen Bedingungen. Bilder sind ausgenommen. `robots.txt`
sperrt nur die Suchseiten, Feed und Artikelseiten sind abrufbar.

## Ton
Einstellbar über `TONE` in `satire.mjs` (`frech` | `bissig` | `schwarz`).
`bissig`, von Atti am 12.12.2026 gewählt.

## Beispiel-Schlagzeilen (eigene, zur Abstimmung)
- Rekordtransfer: Klub zahlt 200 Millionen für Stürmer, der noch gar nicht geboren ist
- VAR prüft Abseits seit Samstag, Entscheidung zu Ostern erwartet
- Eltern am Spielfeldrand stellen Rekord auf: 312-mal „Lauf!“ gerufen, Kind trotzdem nicht schneller
- VfB-Fans verunsichert: Mannschaft seit drei Spielen ohne Drama
- Bayern meldet sich zusätzlich für die 2. Liga an, „damit es mal wieder spannend wird“

## Warum keine Fotos
Ein echtes Foto plus erfundene Meldung kann als Screenshot wie eine echte Nachricht
wirken und Persönlichkeitsrechte berühren. Deshalb nur die Satire-Grafik des Templates.
