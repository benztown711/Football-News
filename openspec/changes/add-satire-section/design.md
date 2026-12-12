# Design: Satire-Rubrik

## Ablauf (im täglichen Lauf, nach den News)
1. `scripts/generate.mjs` ruft `satire({ generate, headlines, date, people, recentTargets })`
   aus `scripts/sections/satire.mjs` auf, wenn das Modul existiert.
2. Genau **ein** Gemini-Aufruf (Free Tier). Thema = eine Meldung des Tages, überdreht.
3. `checkSatire` prüft Kennzeichnung, Länge, Sperrbegriffe, echte Namen (`people` = Kader,
   Trainer, Schiris aus den Quellen), Vereins-Rotation und die Selbstprüfung der KI.
4. Fällt etwas durch, bleibt die Rubrik an dem Tag leer. Die Ausgabe erscheint trotzdem.

## Datenform
`sections.satire[]` mit 0 oder 1 Artikel im gemeinsamen Artikelformat, zusätzlich
`kind: "satire"`, `kicker: "SATIRE"`, `label: "Satire: alles erfunden"`, `image: null`,
`target` (veräppelter Verein oder `neutral`, für die Rotation). Der Kasten
„Was ist wirklich dran?“ steckt als `{h}` + `{p}` am Ende von `body`, damit das
Template nichts extra können muss.

## Ton
Einstellbar über `TONE` in `satire.mjs` (`frech` | `bissig` | `schwarz`).
Standard `bissig` (Empfehlung, Auswahl durch Atti offen).

## Beispiel-Schlagzeilen (eigene, zur Abstimmung)
- Rekordtransfer: Klub zahlt 200 Millionen für Stürmer, der noch gar nicht geboren ist
- VAR prüft Abseits seit Samstag, Entscheidung zu Ostern erwartet
- Eltern am Spielfeldrand stellen Rekord auf: 312-mal „Lauf!“ gerufen, Kind trotzdem nicht schneller
- VfB-Fans verunsichert: Mannschaft seit drei Spielen ohne Drama
- Bayern meldet sich zusätzlich für die 2. Liga an, „damit es mal wieder spannend wird“

## Warum keine Fotos
Ein echtes Foto plus erfundene Meldung kann als Screenshot wie eine echte Nachricht
wirken und Persönlichkeitsrechte berühren. Deshalb nur die Satire-Grafik des Templates.
