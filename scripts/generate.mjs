// Erzeugt die Tagesausgabe: node scripts/generate.mjs [ausgabe.json]
// Braucht GEMINI_API_KEY. Optional BLOCKED_NAMES (kommagetrennt, als GitHub-Secret).
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { googleNews, feed } from './lib/rss.mjs';
import { generate } from './lib/gemini.mjs';
import { findImage, extract } from './lib/wiki.mjs';
import { checkArticle, checkTransfer, checkGlossaryEntry, fixMarkers, checkEdition, LIMITS } from './lib/gate.mjs';
import { berlinDate, slug, log, sleep } from './lib/util.mjs';

const OUT = process.argv[2] || 'data/edition.json';
const cfg = JSON.parse(await readFile('config/sources.json', 'utf8'));
const topics = JSON.parse(await readFile('config/topics.json', 'utf8'));
const date = berlinDate();
const trusted = new Set(cfg.trustedSources.map(s => s.toLowerCase()));

/* ---------- 1. Sammeln ---------- */
async function collect(groups) {
  const out = [];
  for (const g of groups) {
    try {
      await sleep(1500); // Google News drosselt schnelle Abfragen
      const items = await googleNews(g.q);
      const seen = new Set();
      const good = items.filter(i => {
        const k = i.title.toLowerCase().replace(/[^a-zäöüß0-9]/g, '').slice(0, 45);
        if (seen.has(k)) return false; seen.add(k); return true;
      });
      const pref = good.filter(i => trusted.has((i.source || '').toLowerCase()));
      out.push({ ...g, items: (pref.length >= 5 ? pref : good).slice(0, 12) });
      log(`${g.label}: ${items.length} Meldungen, ${pref.length} aus bekannten Quellen`);
    } catch (e) { log(`Feed-Fehler ${g.label}: ${e.message}`); out.push({ ...g, items: [] }); }
  }
  return out;
}
const fmt = groups => groups.map(g => `### ${g.prio ? `Priorität ${g.prio}: ` : ''}${g.label}\n` +
  (g.items.length ? g.items.map(i => `- ${i.title} (${i.source || 'unbekannt'}, ${i.date ? new Date(i.date).toLocaleDateString('de-DE') : ''})${i.desc && i.desc !== i.title && i.desc.length > 40 ? `\n  Anreißer: ${i.desc.slice(0, 400)}` : ''}`).join('\n') : '- (keine Meldungen)')).join('\n\n');

/* ---------- 2. Prompts ---------- */
const SYSTEM = `Du bist Chefredakteur einer täglichen digitalen Sportzeitung für fußballbegeisterte Kinder und Jugendliche (10 bis 14 Jahre, viele spielen selbst im Verein, Messlatte Klasse 5 und älter).
Schreibe auf Deutsch auf dem Niveau einer guten Erwachsenen-Sportzeitung (kicker, 11Freunde): taktisch fundiert, mit Fachbegriffen, Zahlen und Hintergründen. Titel sind catchy wie im Boulevard, aber nie falsch oder übertrieben.
Heutiges Datum: ${date}.

Harte Regeln:
- Nur Fakten, die aus den gelieferten Schlagzeilen, Anreißern oder deiner Google-Suche sicher hervorgehen. Ergebnisse, Torschützen, Vorlagengeber, Minuten, Tabellenplätze und Zahlen NUR nennen, wenn sie wörtlich in Schlagzeile oder Anreißer stehen. Wähle bevorzugt Themen, zu denen es einen Anreißer gibt. Ohne Anreißer nur das schreiben, was die Schlagzeile hergibt, und den Rest als Hintergrund und Einordnung (Taktik, Bedeutung, Vorgeschichte in allgemeiner Form). Keine erfundenen Ergebnisse, Zahlen, Zitate, Verletzungen oder Transfers. Unsicheres klar als unbestätigt oder Gerücht kennzeichnen. Wenn dir Details fehlen, schreibe Einordnung und Hintergrund statt Erfundenem.
- Alles in eigenen Worten, keine Sätze aus Quellen übernehmen.
- Tabu: Sportwetten, Wettquoten, Glücksspiel, Alkohol, Gewalt, sexuelle Themen, drastische Verletzungsdetails, Strafverfahren, Skandale. Verletzungen nur sachlich.
- Keine Namen von Kindern oder Privatpersonen.
- Keine Füllfloskeln, keine Wiederholungen, kein "Probier es selbst"-Textbaustein in jedem Artikel. Jeder Absatz bringt neue Information oder Einordnung.
- Längere Texte mit 2 bis 4 Zwischenüberschriften gliedern.
- Markiere im Fließtext 6 bis 10 Fußball-Fachbegriffe (bevorzugt Nomen) als [[Begriff]] bzw. [[Grundform|gebeugte Form]], z. B. [[Ecke|Ecken]]. Jeden markierten Begriff (Grundform) im Feld glossary erklären: "en" = Begriff auf amerikanischem Englisch (US spelling, z. B. "center back"), "ex" = genau 2 kurze typische Halbsätze, wie ein US-Kommentator sie live sagen würde, mit "..." (z. B. "...deep into stoppage time...").
- Quiz: genau 4 Fragen mit je 3 Antwortoptionen, "a" = Index der richtigen Option (0, 1 oder 2), richtige Position variieren. Frage 1 und 2 zum Inhalt (Antwort steht im Text). Frage 3 sehr einfach auf Englisch (Niveau 1. bis 2. Lernjahr), "tag":"English". Frage 4 Rechenaufgabe mit Zahlen aus dem Artikel (Klasse 4 bis 6: Differenz, Prozent, Durchschnitt), "tag":"Rechnen".
- "ask": eine kurze Frage, über die Kinder mit Freunden diskutieren können.
- "imageWiki": exakter Titel des deutschen Wikipedia-Artikels zur Hauptperson (Spieler oder Trainer), sonst zum Verein. "imageWikiFallback": Wikipedia-Titel von Verein oder Stadion.
- "team": Hauptverein, z. B. "VfB Stuttgart", "FC Bayern München", "Deutschland", "Real Madrid", "FC Barcelona", "FC Arsenal", "Manchester City", "FC Liverpool".
- "sources": Namen der Medien, auf die du dich stützt (z. B. "kicker", "SPORT1").
Antworte ausschließlich mit gültigem JSON, ohne Erklärtext.`;

const ARTICLE_SHAPE = `{"kicker":"Rubrik, z. B. VfB oder Champions League","title":"...","teaser":"1 bis 2 Sätze","body":[{"h":"Zwischenüberschrift"},{"p":"Absatz"}],"sources":["kicker"],"team":"...","imageWiki":"...","imageWikiFallback":"...","ask":"...","quiz":[{"q":"...","o":["...","...","..."],"a":0},{"q":"...","o":["...","...","..."],"a":2},{"q":"...","o":["...","...","..."],"a":1,"tag":"English"},{"q":"...","o":["...","...","..."],"a":0,"tag":"Rechnen"}],"glossary":{"Begriff":{"en":"...","ex":["...","..."]}}}`;

/* ---------- 3. Nachbearbeitung ---------- */
const glossary = {};
const usedIds = new Set();
async function finish(raw, kind, extraSources = []) {
  const a = { ...raw, kind };
  a.id = slug(a.title || kind); while (usedIds.has(a.id)) a.id += '-2'; usedIds.add(a.id);
  for (const [k, v] of Object.entries(a.glossary || {})) if (checkGlossaryEntry(v) && !glossary[k]) glossary[k] = { en: v.en, ex: v.ex.slice(0, 2) };
  delete a.glossary;
  a.sources = [...new Set([...(a.sources || []), ...extraSources])].slice(0, 6);
  a.image = null;
  for (const t of [a.imageWiki, a.imageWikiFallback]) {
    try { const img = await findImage(t); if (img) { a.image = img; break; } } catch (e) { log(`Bildsuche ${t}: ${e.message}`); }
  }
  delete a.imageWiki; delete a.imageWikiFallback;
  return a;
}
function keep(a, opts = {}) {
  fixMarkers(a, glossary);
  const p = checkArticle(a, opts);
  if (p.length) { log(`VERWORFEN ${a.kind}/${a.id}: ${p.join('; ')}`); return false; }
  return true;
}

/* ---------- 4. Ablauf ---------- */
const football = await collect(cfg.football);
// kicker-Feeds liefern Anreißertexte: vorne einsortieren, damit die KI echte Fakten hat
for (const k of cfg.kickerFeeds || []) {
  try {
    const items = (await feed(k.url, 'kicker')).filter(i => i.desc && !/\/video#|LIVE!/.test(i.link + i.title)).slice(0, 10);
    let g = football.find(x => x.label === k.label);
    if (!g) football.push(g = { prio: k.prio, label: k.label, items: [] });
    const known = new Set(g.items.map(i => i.title));
    g.items = [...items.filter(i => !known.has(i.title)), ...g.items].slice(0, 16);
    log(`kicker ${k.label}: ${items.length} Meldungen mit Anreißer`);
  } catch (e) { log(`kicker-Feed-Fehler ${k.label}: ${e.message}`); }
}
football.sort((x, y) => (x.prio || 9) - (y.prio || 9));
const transfersFeed = await collect(cfg.transfers);
const stuttgartFeed = await collect(cfg.stuttgart);
const gamesFeed = await collect(cfg.games);
const headlines = fmt(football);
if (football.every(g => !g.items.length)) throw new Error('Keine Fußball-Meldungen gesammelt');

const sections = { top: null, news: [], transfers: [], rekorde: [], wissen: [], stuttgart: [], games: [] };
const taken = [];

// 4a Story des Tages
{
  const r = await generate({ system: SYSTEM, grounding: true, prompt:
`Hier die Fußball-Schlagzeilen der letzten Tage, nach Priorität gruppiert:

${headlines}

Aufgabe: Wähle die wichtigste und spannendste Geschichte des Tages als "Story des Tages". Priorität: VfB Stuttgart, dann FC Bayern, dann DFB-Team, dann deutsche Teams international, dann europäische Topklubs. Ein Spiel vom Vortag oder Wochenende hat Vorrang. Recherchiere die Fakten mit der Google-Suche.
Länge: ${LIMITS.top[0]} bis ${LIMITS.top[1]} Wörter im body.
Antwortformat: {"article": ${ARTICLE_SHAPE}}` });
  const a = await finish(r.data.article, 'football', r.sources);
  if (keep(a, { isTop: true })) { sections.top = a; taken.push(a.title); }
}

// 4b News in zwei Paketen
for (const n of [3, 3]) {
  try {
    const r = await generate({ system: SYSTEM, grounding: true, prompt:
`Fußball-Schlagzeilen der letzten Tage, nach Priorität gruppiert:

${headlines}

Bereits geschrieben (nicht wiederholen, auch nicht dasselbe Spiel): ${taken.map(t => `"${t}"`).join(', ') || 'nichts'}.

Aufgabe: Schreibe ${n} unterschiedliche News-Artikel zu anderen Themen. Mische die Prioritäten: mindestens einer zu VfB, Bayern oder DFB-Team, ${taken.length > 2 ? 'mindestens einer zu Real Madrid, FC Barcelona, Arsenal, Manchester City oder Liverpool, ' : ''}gern auch deutsche Teams in Europa. Recherchiere die Fakten mit der Google-Suche.
Länge je Artikel: ${LIMITS.football[0]} bis ${LIMITS.football[1]} Wörter im body.
Antwortformat: {"articles": [${ARTICLE_SHAPE}]}` });
    for (const raw of r.data.articles || []) {
      const a = await finish(raw, 'football', r.sources);
      if (keep(a)) { sections.news.push(a); taken.push(a.title); }
    }
  } catch (e) { log(`News-Paket fehlgeschlagen: ${e.message}`); }
}
if (!sections.top && sections.news.length) { sections.top = sections.news.shift(); log('Top-Story aus News übernommen'); }

// 4c Transfers und Stuttgart & BW
try {
  const r = await generate({ system: SYSTEM, grounding: true, prompt:
`Transfer-Schlagzeilen:
${fmt(transfersFeed)}

Stuttgart und Baden-Württemberg:
${fmt(stuttgartFeed)}

Aufgaben:
1. "transfers": 4 bis 6 aktuelle Transfer-Meldungen mit Fokus VfB, Bayern, Bundesliga und europäische Topklubs. Je {"status":"FIX"|"HEISS"|"GERÜCHT","title":"kurz und catchy","text":"1 bis 2 Sätze","source":"Medium"}. FIX nur bei offizieller Bestätigung, HEISS wenn mehrere seriöse Medien berichten, sonst GERÜCHT.
2. "stuttgart": genau 3 Artikel über verschiedene spannende, positive Themen aus Stuttgart und Baden-Württemberg, die 10- bis 14-Jährige interessieren: möglichst 1 Sport-Thema aus BW (nicht VfB, der kommt in den News; z. B. Kickers, Freiburg, Hoffenheim, Heidenheim, KSC, Basketball, Eishockey), 1 Thema Tiere/Natur/Wissenschaft, 1 Freizeit/Event/Rekord. Keine Kriminalität, keine Unglücke, keine Politik. Nur Fakten aus den Schlagzeilen und Anreißern. Je ${LIMITS.stuttgart[0]} bis ${LIMITS.stuttgart[1]} Wörter. Format wie Artikel unten, Glossar-Begriffe dürfen auch allgemeine Begriffe sein.
Artikelformat: ${ARTICLE_SHAPE}
Antwortformat: {"transfers":[...],"stuttgart":[...]}` });
  for (const t of r.data.transfers || []) if (!checkTransfer(t).length) sections.transfers.push({ status: t.status, title: t.title, text: t.text, source: t.source });
  for (const raw of (r.data.stuttgart || []).slice(0, 3)) { const a = await finish(raw, 'stuttgart', r.sources); if (keep(a)) sections.stuttgart.push(a); }
} catch (e) { log(`Transfers/Stuttgart fehlgeschlagen: ${e.message}`); }

// 4c2 Games: News, Tipps, Rekorde
try {
  const r = await generate({ system: SYSTEM, grounding: true, prompt:
`Games-Schlagzeilen:
${fmt(gamesFeed)}

Aufgabe: "games": genau 3 Artikel zu Spielen mit USK-Freigabe bis 12 (EA SPORTS FC, Minecraft, Fortnite, Brawl Stars, Rocket League, Mario Kart, Pokémon), möglichst je einer dieser Arten:
- "News": Update, neue Season, neues Feature (nur Fakten aus den Schlagzeilen und Anreißern).
- "Tipp": ein konkreter, praktischer Tipp oder Trick, der die Spielstärke verbessert (z. B. Technik in EA SPORTS FC, Bau-Trick in Minecraft). Nur allgemein bekannte, sichere Spielmechanik, keine erfundenen Details zu neuen Inhalten.
- "Rekord": Highscore, Speedrun, E-Sport-Turnier. Zahlen, Namen und Ergebnisse nur, wenn sie wörtlich in den Schlagzeilen oder Anreißern stehen; sonst stattdessen eine zweite News oder einen zweiten Tipp.
Setze das Feld "kicker" (Dachzeile) auf "Games-News", "Profi-Tipp" oder "Rekord". Keine Spiele ab USK 16. Keine Kaufaufforderungen, keine In-Game-Käufe bewerben, keine Glücksspiel-Mechaniken (Lootboxen) loben. Je ${LIMITS.games[0]} bis ${LIMITS.games[1]} Wörter. Glossar mit Gaming-Begriffen. imageWiki = Wikipedia-Titel des Spiels.
Artikelformat: ${ARTICLE_SHAPE}
Antwortformat: {"games":[...]}` });
  for (const raw of (r.data.games || []).slice(0, 3)) { const a = await finish(raw, 'games', r.sources); if (keep(a)) sections.games.push(a); }
} catch (e) { log(`Games fehlgeschlagen: ${e.message}`); }

// 4d Wissen und Rekorde aus Wikipedia
try {
  const day = Math.floor(Date.parse(date) / 864e5);
  const pick = (list, n) => Array.from({ length: n }, (_, i) => list[(day * n + i) % list.length]);
  const wis = (await Promise.all(pick(topics.wissen, 2).map(t => extract(t).catch(() => null)))).filter(Boolean);
  const rek = (await Promise.all(pick(topics.rekorde, 2).map(t => extract(t).catch(() => null)))).filter(Boolean);
  const block = (l, tag) => l.map((x, i) => `--- ${tag} ${i + 1}: ${x.title} ---\n${x.text}`).join('\n\n');
  const SHORT = `{"wikiTitle":"exakter Titel wie oben","big":"Kennzahl oder kurzes Schlagwort für die Karte, z. B. 3 oder 199.854 oder 30.000 °C","title":"catchy, ergänzt die Kennzahl","teaser":"1 Satz","body":[{"p":"..."}],"ask":"...","quiz":[{"q":"...","o":["...","...","..."],"a":1},{"q":"einfache Frage auf Englisch","o":["...","...","..."],"a":0,"tag":"English"}],"glossary":{"Begriff":{"en":"...","ex":["...","..."]}}}`;
  const r = await generate({ system: SYSTEM, prompt:
`Schreibe kurze Wow-Artikel nur auf Basis dieser Wikipedia-Auszüge. Erfinde nichts dazu.

${block(wis, 'WISSEN')}

${block(rek, 'REKORD')}

Aufgabe:
- "wissen": je Wissens-Auszug ein Artikel der Sorte "Wusstest du schon?": ein überraschender Fakt, der 10- bis 14-Jährige staunen lässt, verständlich erklärt.
- "rekorde": je Rekord-Auszug ein Artikel über einen beeindruckenden Rekord oder Superlativ aus dem Text.
Länge je ${LIMITS.wissen[0]} bis ${LIMITS.wissen[1]} Wörter. Quiz hier nur 2 Fragen (1 zum Inhalt, 1 einfache auf Englisch mit "tag":"English"). 2 bis 4 Glossar-Begriffe, auf US-Englisch wie oben, "ex" dürfen hier normale Beispielsätze sein.
Format: ${SHORT}
Antwortformat: {"wissen":[...],"rekorde":[...]}` });
  for (const [key, kind, src] of [['wissen', 'wissen', wis], ['rekorde', 'rekord', rek]]) {
    for (const raw of r.data[key] || []) {
      const ref = src.find(x => x.title === raw.wikiTitle) || src[0];
      const a = await finish({ ...raw, kicker: kind === 'wissen' ? 'Wusstest du?' : 'Rekord', imageWiki: ref?.title, sources: ['Wikipedia'] }, kind);
      delete a.wikiTitle;
      if (keep(a)) sections[key].push(a);
    }
  }
} catch (e) { log(`Wissen/Rekorde fehlgeschlagen: ${e.message}`); }

// 4e Satire (eigenes Modul, falls vorhanden)
try {
  await access('scripts/sections/satire.mjs');
  const mod = await import('./sections/satire.mjs');
  const items = football.flatMap(g => g.items.map(i => ({ ...i, sources: [i.source].filter(Boolean) })));
  const list = await mod.satire({ generate: opts => generate({ system: opts.system || SYSTEM, prompt: opts.prompt }), headlines: items, date, log });
  for (const a of list || []) {
    const p = mod.checkSatire ? mod.checkSatire(a, {}) : [];
    if (p.length) { log(`Satire verworfen: ${p.join('; ')}`); continue; }
    a.id = slug(a.title || 'satire'); usedIds.add(a.id);
    (sections.satire ||= []).push(a);
  }
} catch (e) { if (e.code !== 'ENOENT') log(`Satire übersprungen: ${e.message}`); }

/* ---------- 5. Prüfen und speichern ---------- */
const edition = { date, generatedAt: new Date().toISOString(), name: 'Matchday', glossary, sections };
const { fatal, problems } = checkEdition(edition);
problems.forEach(p => log('Hinweis:', p));
await mkdir(OUT.replace(/\/[^/]+$/, ''), { recursive: true });
await writeFile(OUT, JSON.stringify(edition, null, 1));
log(`Ausgabe ${date}: Top ${sections.top ? 1 : 0}, News ${sections.news.length}, Transfers ${sections.transfers.length}, Rekorde ${sections.rekorde.length}, Wissen ${sections.wissen.length}, Stuttgart ${sections.stuttgart.length}, Games ${sections.games.length}${sections.satire ? `, Satire ${sections.satire.length}` : ''}`);
if (fatal) { log('ABBRUCH: Ausgabe zu dünn, wird nicht veröffentlicht.'); process.exit(2); }
