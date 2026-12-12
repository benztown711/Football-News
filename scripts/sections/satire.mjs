// Satire-Rubrik (Spec: openspec/changes/add-satire-section)
// Genau 1 Gemini-Aufruf pro Tag. Ergebnis: 0 oder 1 Artikel mit kind "satire".
import { readdir, readFile } from 'node:fs/promises';
import { fetchText, decodeEntities } from '../lib/util.mjs';

/** Ton der Rubrik, von Atti gewählt. Werte: "frech" | "bissig" | "schwarz" */
export const TONE = 'bissig';

const TONES = {
  frech: 'Frech und albern: absurde Situationen, Wortwitz, Übertreibung. Keine Seitenhiebe auf Vereine oder Verbände.',
  bissig: 'Bissig wie gute Sport-Satire: Spott über Geld, Transferwahnsinn, VAR, Funktionäre, Vereinseitelkeit, typische Fan- und Elternmarotten. Deadpan, wie eine seriöse Nachricht erzählt.',
  schwarz: 'Zynisch und trocken, gern mit bitterem Unterton über Kommerz und Fan-Leid. Trotzdem nie Tod, Verletzung, Gewalt oder Krankheit.',
};

/**
 * Mix (Atti, 12.12.2026): Wenn es einen neuen, kindgerechten Sport-Artikel von Der Postillon gibt,
 * erscheint er im Original mit Quelle und Lizenz. Sonst eigene Satire.
 * Alle Texte auf Der Postillon stehen laut Fußzeile unter CC BY-NC-SA 3.0 DE (nicht-kommerziell).
 * Bilder sind NICHT mit lizenziert und werden nie übernommen.
 */
export const POSTILLON = {
  name: 'Der Postillon',
  feed: 'https://www.der-postillon.com/feeds/posts/default/-/Sport?alt=json&max-results=12',
  host: 'www.der-postillon.com',
  license: 'CC BY-NC-SA 3.0 DE',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/3.0/de/',
  maxAgeDays: 30,
  maxCandidates: 2,
};
export const ORIGINAL_NOTE = 'Nichts, zum Glück. Dieser Text stammt vom Satire-Magazin „Der Postillon“. Dort sind alle Meldungen frei erfunden und so geschrieben, dass sie wie echte Nachrichten klingen. Auch das Kürzel „dpo“ am Anfang ist ein Scherz: Es macht sich über Nachrichtenagenturen wie die dpa lustig.';

export const LABEL = 'Satire: alles erfunden';
export const TRUTH_HEADING = 'Was ist wirklich dran?';
const WPM = 170;

// Wörter, die in Satire für 10- bis 14-Jährige nichts verloren haben (Wortanfänge, ohne Groß/Klein).
// HARD gilt immer, auch für Postillon-Originale.
const HARD = [
  /\btot(e[nrs]?)?\b/i, /\bt[öo]te[nt]\b/i, /\bsterb/i, /\bstirbt/i, /\bgestorben/i, /\bleiche/i, /\bmord/i, /\bumbring/i,
  /\bselbstmord/i, /\bsuizid/i, /\bblut/i, /\bkrebs\b/i,
  /\bpr[üu]gel/i, /\bschl[äa]gerei/i, /\bwaffe/i, /\bpistole/i, /\bmesser\b/i, /\bbombe/i, /\bkrieg/i, /\bterror/i,
  /\balkohol/i, /\bbier\b/i, /\bbetrunken/i, /\bschnaps/i, /\bwett(e|en|anbieter|quoten?|b[üu]ro)\b/i, /\bcasino/i,
  /\bdroge/i, /\bkoks/i, /\bkokain/i, /\bkiff/i, /\bbesoffen/i, /\bnackt/i, /\bporno/i, /\bpuff\b/i, /\bbordell/i, /\bhure/i, /\bzigarette/i,
  /\bdick(e[nrs]?)?\b/i, /\bfett(e[nrs]?)?\b/i, /\bbehindert/i, /\brassis/i, /\bschwul/i, /\bnazi/i, /\bhitler/i, /\bsex/i,
];
// SOFT gilt nur für eigene Satire. Bei Postillon-Originalen entscheidet die KI-Prüfung,
// ob ein Verletzungs- oder Krankheitswitz harmlos ist (Atti, 12.12.2026).
const SOFT = [/\bverletz/i, /\bkrankenhaus/i, /\bnotarzt/i, /\bkrank(heit)?\b/i];
const BLOCK = [...HARD, ...SOFT];

const words = (s) => (s.match(/\S+/g) || []).length;

function sourceList(headlines) {
  const list = [];
  for (const h of headlines) for (const s of h.sources || []) {
    if (!list.some((x) => JSON.stringify(x) === JSON.stringify(s))) list.push(s);
  }
  return list;
}

export function buildPrompt({ headlines, date, recentTargets = [], tone = TONE, candidates = [] }) {
  const sources = sourceList(headlines);
  const news = headlines.map((h, i) => `${i + 1}. ${h.title}${(h.teaser || h.desc) ? ' — ' + String(h.teaser || h.desc).slice(0, 200) : ''}${h.team ? ` [${h.team}]` : ''}`).join('\n');
  const srcs = sources.map((s, i) => `${i}: ${typeof s === 'string' ? s : (s.name || '') + ' ' + (s.url || '')}`).join('\n');
  const system = `Du bist Satire-Redakteur einer Fußball-Zeitung für Kinder von 10 bis 14 Jahren (Lesestand Klasse 5, gern anspruchsvoll).
Schreibe EINE kurze Satire-Meldung im Stil einer seriösen Nachricht über ein offensichtlich absurdes Ereignis.
Ton: ${TONES[tone] || TONES.bissig}

Regeln, alle Pflicht:
- Alles selbst ausgedacht. Übernimm keine Schlagzeilen, Pointen oder Texte anderer Satire-Seiten (z. B. Der Postillon, Titanic) und erwähne sie nicht.
- Ziel des Spotts: nur Vereine, Verbände, Ligen, Institutionen (z. B. VfB, FC Bayern, DFB, FIFA, UEFA, VAR) oder erfundene Rollen/Typen ("ein Sportdirektor", "Eltern am Spielfeldrand").
- KEINE echten Personen mit Namen oder erkennbarer Beschreibung (Spieler, Trainer, Schiris, Funktionäre). Zitate nur von erfundenen, namenlosen Figuren ("ein Vereinssprecher").
- Tabu als Witz-Thema: Tod, Verletzung, Krankheit, Gewalt, Unglücke, Krieg, Politik, Religion, Herkunft, Geschlecht, Aussehen, Körpergewicht, Behinderung, Sexualität, Alkohol, Glücksspiel/Wetten.
- Kinder, Jugendteams und Amateurspieler sind nie Ziel des Spotts.
- Die Schlagzeile muss schon allein erkennbar absurd sein (keine Verwechslung mit echter Nachricht möglich).
- Länge Fließtext: 150 bis 300 Wörter, 3 bis 5 Absätze, Deadpan-Nachrichtenton, Pointe am Ende.
- Greife ein Thema aus den Meldungen des Tages auf und überdrehe es. Der echte Kern muss aus einer der genannten Quellen belegbar sein.
- Verein, der zuletzt schon dran war und jetzt nicht Ziel sein soll: ${recentTargets.length ? [...new Set(recentTargets)].join(', ') : '(keiner)'}.
- Wenn dir nichts wirklich Lustiges und Unbedenkliches einfällt: setze "skip": true.

Antworte NUR mit JSON:
{"skip":false,"title":"Schlagzeile","teaser":"1 Satz Anreißer","body":["Absatz", "..."],
 "truth":"40 bis 90 Wörter: der echte, belegte Hintergrund, sachlich erklärt",
 "truthSource":Index der Quelle aus der Liste,
 "target":"Verein/Institution, die veräppelt wird, oder neutral",
 "quiz":[{"q":"Woran erkennst du, dass das Satire ist?","o":["richtig","falsch","falsch"],"a":0},
         {"q":"Frage zum echten Kern","o":["...","...","..."],"a":Index}],
 "selfCheck":{"ok":true,"reason":"Kurz: Könnte das ein 10-jähriges Kind verletzen, ängstigen oder für echt halten? ok=false, wenn ja."}}`;
  const pre = candidates.length ? `

VORAB-PRÜFUNG, zuerst erledigen: Unter KANDIDATEN stehen Original-Satiren des Magazins "Der Postillon". Sie dürfen unverändert abgedruckt werden (freie Lizenz, Quelle wird genannt). Prüfe streng, ob einer davon für Kinder von 10 bis 14 passt:
- ohne Erwachsenenwissen verständlich und für Kinder wirklich lustig
- keines der Tabu-Themen oben, keine Kraftausdrücke, nichts Beängstigendes. Einzige Ausnahme: harmlose, alberne Witze über Sportverletzungen oder einen Schnupfen sind in Ordnung (z. B. "zerrt sich das Mundwerk"), aber nichts über schwere Krankheiten und keine Schadenfreude über echtes Leid
- echte Profis (Spieler, Trainer, Funktionäre) werden höchstens harmlos in ihrer öffentlichen Rolle veräppelt, nie wegen Aussehen, Gesundheit, Herkunft oder Privatleben
Wenn ein Kandidat passt, antworte NUR mit
{"pick":Index des Kandidaten,"pickReason":"kurz warum geeignet","teaser":"1 Satz, der neugierig macht, ohne die Pointe zu verraten","quiz":[{"q":"Woran erkennst du, dass das Satire ist?","o":["richtig","falsch","falsch"],"a":0},{"q":"Frage zum Textverständnis","o":["...","...","..."],"a":Index}]}
und schreibe KEINE eigene Satire. Im Zweifel passt keiner: dann "pick":-1 und zusätzlich die eigene Satire im Format oben.` : '';
  const cand = candidates.length ? `\n\nKANDIDATEN:\n${candidates.map((c, i) => `[${i}] ${c.title}\n${c.paras.join('\n')}`).join('\n\n')}` : '';
  const prompt = `Datum: ${date}\n\nMeldungen des Tages:\n${news || '(keine)'}\n\nQuellen (Index: Quelle):\n${srcs || '(keine)'}${cand}`;
  return { system: system + pre, prompt, sources };
}

/** Prüft einen fertigen Satire-Artikel. Gibt eine Liste von Fehlern zurück (leer = bestanden). */
export function checkSatire(article, { people = [], recentTargets = [] } = {}) {
  const errs = [];
  if (!article || article.kind !== 'satire') return ['kein Satire-Artikel'];
  if (article.kicker !== 'SATIRE') errs.push('Stempel SATIRE fehlt');
  if (article.label !== LABEL) errs.push('Hinweis "Satire: alles erfunden" fehlt');
  if (article.image) errs.push('Satire darf kein Foto haben');
  if (article.origin) return [...errs, ...checkOriginal(article)];
  const idx = article.body.findIndex((b) => b.h === TRUTH_HEADING);
  if (idx < 1 || !article.body[idx + 1]?.p) errs.push('Kasten "Was ist wirklich dran?" fehlt');
  if (!article.sources?.length) errs.push('Quelle für den echten Kern fehlt');
  const story = article.body.slice(0, idx < 0 ? undefined : idx).map((b) => b.p || '').join(' ');
  const n = words(story);
  if (n < 150 || n > 300) errs.push(`Länge ${n} Wörter (150 bis 300)`);
  if (idx >= 1) { const t = words(article.body[idx + 1]?.p || ''); if (t < 30 || t > 110) errs.push(`Kasten ${t} Wörter (40 bis 90)`); }
  const all = [article.title, article.teaser, story, ...(article.quiz || []).flatMap((q) => [q.q, ...q.o])].join(' \n ');
  for (const re of BLOCK) { const m = all.match(re); if (m) errs.push(`Sperrbegriff: ${m[0]}`); }
  const low = all.toLowerCase();
  for (const p of people) {
    const parts = p.toLowerCase().split(/\s+/).filter((x) => x.length > 2);
    const last = parts[parts.length - 1];
    if (low.includes(p.toLowerCase()) || (last && new RegExp(`\\b${last.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(low))) errs.push(`Echte Person genannt: ${p}`);
  }
  if (article.target && article.target !== 'neutral' && recentTargets.filter((t) => t === article.target).length >= 2) errs.push(`Ziel ${article.target} war zuletzt zu oft dran`);
  if (article.quiz?.length !== 2 || article.quiz.some((q) => q.o?.length !== 3 || !(q.a >= 0 && q.a <= 2))) errs.push('Quiz braucht 2 Fragen mit 3 Antworten');
  if (article.selfCheck && article.selfCheck.ok === false) errs.push(`Redaktion: ${article.selfCheck.reason || 'nicht ok'}`);
  return errs;
}

/** Baut aus der KI-Antwort einen Artikel im Format der Tagesausgabe. */
export function toArticle(data, { sources, date }) {
  if (!data || data.skip) return null;
  const src = sources[Number(data.truthSource)];
  const paras = (data.body || []).map((p) => ({ p: String(p).trim() })).filter((b) => b.p);
  const body = [...paras, { h: TRUTH_HEADING }, { p: String(data.truth || '').trim() }];
  const n = words(paras.map((b) => b.p).join(' ')) + words(data.truth || '');
  return {
    id: `satire-${date}`,
    kind: 'satire',
    kicker: 'SATIRE',
    label: LABEL,
    title: String(data.title || '').trim(),
    teaser: String(data.teaser || '').trim(),
    body,
    minutes: Math.max(1, Math.round(n / WPM)),
    words: n,
    sources: src ? [src] : [],
    team: null,
    target: data.target || 'neutral',
    image: null,
    ask: 'Woran hast du gemerkt, dass das erfunden ist?',
    quiz: (data.quiz || []).map((q) => ({ q: q.q, o: q.o, a: Number(q.a) })),
    selfCheck: data.selfCheck,
  };
}

/* ---------- Originale von Der Postillon (CC BY-NC-SA 3.0 DE) ---------- */

const text = (html) => decodeEntities(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))).replace(/\s+/g, ' ').trim();

/** Holt Absätze und Autorenkürzel aus einer Postillon-Artikelseite. null, wenn die Seite nicht sauber lesbar ist. */
export function parsePostillonArticle(html) {
  const open = html.match(/<div[^>]*\bid=['"]post-body['"][^>]*>/);
  if (!open) return null;
  const rest = html.slice(open.index + open[0].length);
  const end = rest.search(/<script>\s*postillonSubscription|<div[^>]*class=['"]post-share/);
  if (end < 0) return null;
  let inner = rest.slice(0, end);
  // Artikel mit Listen, Tabellen, Einbettungen oder Bilderstrecken verlieren ohne Layout ihren Witz: nicht übernehmen.
  if (/<(iframe|table|ul|ol|blockquote|video|form)\b/i.test(inner)) return null;
  let authors = '';
  inner = inner.replace(/<span[^>]*font-size:\s*x-small[^>]*>([\s\S]*?)<\/span>/gi, (_, c) => {
    const first = text(c).split(';')[0].trim();
    if (/^[a-zäöü]{2,4}(,\s?[a-zäöü]{2,4})*$/i.test(first)) authors = first;
    return '';
  });
  inner = inner.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<div[^>]*class=['"]separator['"][\s\S]*?<\/div>/gi, '');
  if (/<img\b/i.test(inner)) return null; // weitere Bilder im Text: Bild-Witze funktionieren ohne Bild nicht
  let paras = [...inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1])).filter(Boolean);
  if (paras.length < 2) paras = inner.replace(/<br\s*\/?>\s*<br\s*\/?>|<\/(div|p)>/gi, '\n\n').split(/\n{2,}/).map(text).filter(Boolean);
  const n = words(paras.join(' '));
  if (paras.length < 2 || n < 60 || n > 450) return null;
  return { paras, authors };
}

const blocked = (str) => { for (const re of HARD) { const m = str.match(re); if (m) return m[0]; } return null; };

/** Neue, noch nicht gezeigte Sport-Artikel vom Postillon, die schon mal die Wortsperre bestehen. */
export async function fetchPostillonCandidates({ fetchImpl = fetchText, date, usedUrls = [], log = () => {} } = {}) {
  const out = [];
  let entries;
  try { entries = JSON.parse(await fetchImpl(POSTILLON.feed)).feed?.entry || []; } catch (e) { log(`Postillon-Feed nicht lesbar: ${e.message}`); return out; }
  const today = Date.parse(date);
  for (const e of entries) {
    if (out.length >= POSTILLON.maxCandidates) break;
    const title = text(e.title?.$t || '');
    const url = (e.link || []).find((l) => l.rel === 'alternate')?.href || '';
    const published = (e.published?.$t || '').slice(0, 10);
    let host = ''; try { host = new URL(url).host; } catch { /* keine URL */ }
    if (!title || host !== POSTILLON.host || usedUrls.includes(url)) continue;
    if (!published || today - Date.parse(published) > POSTILLON.maxAgeDays * 864e5) continue;
    if (blocked(title)) continue;
    try {
      const art = parsePostillonArticle(await fetchImpl(url));
      if (!art) { log(`Postillon: Seite nicht sauber lesbar, übersprungen: ${url}`); continue; }
      const bad = blocked(art.paras.join(' '));
      if (bad) { log(`Postillon: nicht kindgerecht (${bad}), übersprungen: ${url}`); continue; }
      out.push({ title, url, published, ...art });
    } catch (err) { log(`Postillon-Artikel nicht lesbar: ${err.message}`); }
  }
  return out;
}

/** Baut aus einem Postillon-Original einen Artikel. Text und Titel bleiben unverändert. */
export function originalToArticle(c, data, { date }) {
  const [y, m, d] = c.published.split('-');
  const credit = `Quelle: ${POSTILLON.name}, „${c.title}“ (${c.url.replace(/^https?:\/\//, '')}), ${c.authors ? `Autoren: ${c.authors}, ` : ''}veröffentlicht am ${d}.${m}.${y}. Lizenz: ${POSTILLON.license}. Text unverändert übernommen, ohne Bild.`;
  const body = [...c.paras.map((p) => ({ p })), { h: TRUTH_HEADING }, { p: ORIGINAL_NOTE }, { p: credit }];
  const n = words(body.map((b) => b.p || '').join(' '));
  const firstSentence = (c.paras[0].replace(/^[^–-]{0,40}\(dpo\)\s*[–-]\s*/, '').match(/^.*?[.!?](\s|$)/) || [c.paras[0]])[0].trim();
  return {
    id: `satire-${date}`,
    kind: 'satire',
    kicker: 'SATIRE',
    label: LABEL,
    title: c.title,
    teaser: String(data?.teaser || '').trim() || firstSentence,
    body,
    minutes: Math.max(1, Math.round(n / WPM)),
    words: n,
    sources: [POSTILLON.name],
    origin: { name: POSTILLON.name, url: c.url, authors: c.authors, published: c.published, license: POSTILLON.license, licenseUrl: POSTILLON.licenseUrl },
    team: null,
    target: 'neutral',
    image: null,
    ask: 'Woran hast du gemerkt, dass das erfunden ist?',
    quiz: (data?.quiz || []).slice(0, 2).map((q) => ({ q: q.q, o: q.o, a: Number(q.a) })),
  };
}

function checkOriginal(a) {
  const errs = [];
  let host = ''; try { host = new URL(a.origin.url).host; } catch { /* leer */ }
  if (host !== POSTILLON.host) errs.push('Original: Quelle ist nicht Der Postillon');
  if (a.origin.license !== POSTILLON.license) errs.push('Original: Lizenzangabe fehlt');
  const idx = a.body.findIndex((b) => b.h === TRUTH_HEADING);
  const last = a.body[a.body.length - 1]?.p || '';
  if (idx < 2 || a.body.length - idx < 3) errs.push('Original: Erklär-Kasten fehlt');
  if (!last.includes(a.origin.url.replace(/^https?:\/\//, '')) || !last.includes(POSTILLON.license) || !last.includes(POSTILLON.name)) errs.push('Original: Quellenangabe mit Adresse und Lizenz fehlt');
  const story = a.body.slice(0, Math.max(idx, 0)).map((b) => b.p || '').join(' ');
  const n = words(story);
  if (n < 60 || n > 450) errs.push(`Original: Länge ${n} Wörter (60 bis 450)`);
  const bad = blocked(`${a.title} \n ${a.teaser} \n ${story} \n ${(a.quiz || []).flatMap((q) => [q.q, ...(q.o || [])]).join(' ')}`);
  if (bad) errs.push(`Sperrbegriff: ${bad}`);
  if (!(a.quiz?.length >= 1 && a.quiz.length <= 2) || a.quiz.some((q) => q.o?.length !== 3 || !(q.a >= 0 && q.a <= 2))) errs.push('Quiz braucht 1 bis 2 Fragen mit 3 Antworten');
  return errs;
}

/** Schon gezeigte Postillon-Adressen aus dem Archiv, damit kein Original zweimal erscheint. */
export async function readUsedOrigins(dir = 'data/archive', before) {
  let files;
  try { files = (await readdir(dir)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort(); } catch { return []; }
  if (before) files = files.filter((f) => f.slice(0, 10) < before);
  const out = [];
  for (const f of files.slice(-60)) {
    try { for (const a of JSON.parse(await readFile(`${dir}/${f}`, 'utf8')).sections?.satire || []) { if (a.origin?.url) out.push(a.origin.url); out.push(...(a.rejectedOrigins || [])); } } catch { /* ignorieren */ }
  }
  return out;
}

/** Ziele (target) der Satire aus den letzten Ausgaben im Archiv (data/archive/JJJJ-MM-TT.json). */
export async function readRecentTargets(dir = 'data/archive', days = 7, before) {
  let files;
  try { files = (await readdir(dir)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort(); } catch { return []; }
  if (before) files = files.filter((f) => f.slice(0, 10) < before);
  const out = [];
  for (const f of files.slice(-days)) {
    try {
      const ed = JSON.parse(await readFile(`${dir}/${f}`, 'utf8'));
      for (const a of ed.sections?.satire || []) if (a.target && a.target !== 'neutral') out.push(a.target);
    } catch { /* kaputte Datei ignorieren */ }
  }
  return out;
}

/**
 * Einstieg für scripts/generate.mjs. Genau 1 KI-Aufruf.
 * Mix: geeignetes Postillon-Original mit Quelle, sonst eigene Satire, sonst leer.
 * @param {{generate:Function, headlines:Array, date:string, people?:string[], recentTargets?:string[], postillon?:boolean, fetchImpl?:Function, log?:Function}} ctx
 * @returns {Promise<Array>} 0 oder 1 Artikel
 */
export async function satire({ generate, headlines = [], date, people = [], recentTargets, archiveDir = 'data/archive', postillon = true, fetchImpl, log = console.warn }) {
  recentTargets ??= await readRecentTargets(archiveDir, 7, date);
  const usable = headlines.filter((h) => h?.title && h.sources?.length);
  const candidates = postillon ? await fetchPostillonCandidates({ fetchImpl, date, usedUrls: await readUsedOrigins(archiveDir, date), log }) : [];
  if (!usable.length && !candidates.length) return [];
  const { system, prompt, sources } = buildPrompt({ headlines: usable, date, recentTargets, candidates });
  let data;
  try { ({ data } = await generate({ system, prompt })); } catch (e) { log(`Satire: KI-Fehler, Rubrik heute leer (${e.message})`); return []; }
  const pick = Number.isInteger(data?.pick) ? candidates[data.pick] : null;
  if (pick) {
    const art = originalToArticle(pick, data, { date });
    const errs = checkSatire(art);
    if (errs.length) { log(`Satire-Gate (Postillon-Original): ${errs.join('; ')}`); return []; }
    log(`Satire: Postillon-Original übernommen: ${pick.url}`);
    return [art];
  }
  const art = toArticle(data, { sources, date });
  if (!art) return [];
  const errs = checkSatire(art, { people, recentTargets });
  if (errs.length) { log(`Satire-Gate: ${errs.join('; ')}`); return []; }
  delete art.selfCheck;
  // Von der KI abgelehnte Originale merken, damit am nächsten Tag ältere Artikel an die Reihe kommen.
  if (candidates.length) art.rejectedOrigins = candidates.map((c) => c.url);
  return [art];
}
