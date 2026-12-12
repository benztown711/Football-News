// Satire-Rubrik (Spec: openspec/changes/add-satire-section)
// Genau 1 Gemini-Aufruf pro Tag. Ergebnis: 0 oder 1 Artikel mit kind "satire".
import { readdir, readFile } from 'node:fs/promises';

/** Ton der Rubrik, von Atti gewählt. Werte: "frech" | "bissig" | "schwarz" */
export const TONE = 'bissig';

const TONES = {
  frech: 'Frech und albern: absurde Situationen, Wortwitz, Übertreibung. Keine Seitenhiebe auf Vereine oder Verbände.',
  bissig: 'Bissig wie gute Sport-Satire: Spott über Geld, Transferwahnsinn, VAR, Funktionäre, Vereinseitelkeit, typische Fan- und Elternmarotten. Deadpan, wie eine seriöse Nachricht erzählt.',
  schwarz: 'Zynisch und trocken, gern mit bitterem Unterton über Kommerz und Fan-Leid. Trotzdem nie Tod, Verletzung, Gewalt oder Krankheit.',
};

export const LABEL = 'Satire: alles erfunden';
export const TRUTH_HEADING = 'Was ist wirklich dran?';
const WPM = 170;

// Wörter, die in Satire für 10- bis 14-Jährige nichts verloren haben (Wortanfänge, ohne Groß/Klein).
const BLOCK = [
  /\btot(e[nrs]?)?\b/i, /\bt[öo]te[nt]\b/i, /\bsterb/i, /\bstirbt/i, /\bgestorben/i, /\bleiche/i, /\bmord/i, /\bumbring/i,
  /\bselbstmord/i, /\bsuizid/i, /\bblut/i, /\bverletz/i, /\bkrankenhaus/i, /\bnotarzt/i, /\bkrank(heit)?\b/i, /\bkrebs\b/i,
  /\bpr[üu]gel/i, /\bschl[äa]gerei/i, /\bwaffe/i, /\bpistole/i, /\bmesser\b/i, /\bbombe/i, /\bkrieg/i, /\bterror/i,
  /\balkohol/i, /\bbier\b/i, /\bbetrunken/i, /\bschnaps/i, /\bwett(e|en|anbieter|quoten?|b[üu]ro)\b/i, /\bcasino/i,
  /\bdick(e[nrs]?)?\b/i, /\bfett(e[nrs]?)?\b/i, /\bbehindert/i, /\brassis/i, /\bschwul/i, /\bnazi/i, /\bhitler/i, /\bsex/i,
];

const words = (s) => (s.match(/\S+/g) || []).length;

function sourceList(headlines) {
  const list = [];
  for (const h of headlines) for (const s of h.sources || []) {
    if (!list.some((x) => JSON.stringify(x) === JSON.stringify(s))) list.push(s);
  }
  return list;
}

export function buildPrompt({ headlines, date, recentTargets = [], tone = TONE }) {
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
  const prompt = `Datum: ${date}\n\nMeldungen des Tages:\n${news}\n\nQuellen (Index: Quelle):\n${srcs}`;
  return { system, prompt, sources };
}

/** Prüft einen fertigen Satire-Artikel. Gibt eine Liste von Fehlern zurück (leer = bestanden). */
export function checkSatire(article, { people = [], recentTargets = [] } = {}) {
  const errs = [];
  if (!article || article.kind !== 'satire') return ['kein Satire-Artikel'];
  if (article.kicker !== 'SATIRE') errs.push('Stempel SATIRE fehlt');
  if (article.label !== LABEL) errs.push('Hinweis "Satire: alles erfunden" fehlt');
  if (article.image) errs.push('Satire darf kein Foto haben');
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
 * Einstieg für scripts/generate.mjs.
 * @param {{generate:Function, headlines:Array, date:string, people?:string[], recentTargets?:string[], log?:Function}} ctx
 * @returns {Promise<Array>} 0 oder 1 Artikel
 */
export async function satire({ generate, headlines = [], date, people = [], recentTargets, archiveDir = 'data/archive', log = console.warn }) {
  recentTargets ??= await readRecentTargets(archiveDir, 7, date);
  const usable = headlines.filter((h) => h?.title && h.sources?.length);
  if (!usable.length) return [];
  const { system, prompt, sources } = buildPrompt({ headlines: usable, date, recentTargets });
  let data;
  try { ({ data } = await generate({ system, prompt })); } catch (e) { log(`Satire: KI-Fehler, Rubrik heute leer (${e.message})`); return []; }
  const art = toArticle(data, { sources, date });
  if (!art) return [];
  const errs = checkSatire(art, { people, recentTargets });
  if (errs.length) { log(`Satire-Gate: ${errs.join('; ')}`); return []; }
  delete art.selfCheck;
  return [art];
}
