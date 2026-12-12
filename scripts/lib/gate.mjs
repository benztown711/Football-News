import { checkDrill } from './drill.mjs';
// Content-Gate: prüft eine Ausgabe vor der Veröffentlichung.
import { countWords, articleText } from './readtime.mjs';

export const LIMITS = {
  top: [600, 900], football: [350, 550], stuttgart: [200, 450], games: [150, 400], wissen: [150, 250], rekord: [150, 250], satire: [120, 450]
};
const BANNED = /\b(sportwette\w*|wettanbieter\w*|wettquote\w*|wettschein\w*|glücksspiel\w*|casino\w*|tipico|bwin|betway|bet365|interwetten|alkohol\w*|porn\w*|sex\w*)\b/i;
const ADULT_GAMES = /\b(GTA|Grand Theft Auto|Call of Duty|Battlefield|Mortal Kombat|Resident Evil|Counter-Strike|CS2|Elden Ring|Assassin's Creed|The Last of Us|Doom|Dead by Daylight|Valorant|Rainbow Six|Hitman|Far Cry|Cyberpunk)\b/i;

export function blockedNames() {
  return (process.env.BLOCKED_NAMES || '').split(',').map(s => s.trim()).filter(s => s.length > 1);
}

/** Prüft einen Artikel. Gibt Liste von Problemen zurück (leer = ok). */
export function checkArticle(a, { isTop = false, glossary = {} } = {}) {
  const p = [];
  if (!a || typeof a !== 'object') return ['kein Artikel'];
  for (const f of ['id', 'kicker', 'title', 'teaser']) if (!a[f] || typeof a[f] !== 'string') p.push(`Feld ${f} fehlt`);
  if (!Array.isArray(a.body) || !a.body.some(b => b.p)) p.push('kein Text');
  if (p.length) return p;
  const text = [a.title, articleText(a), a.ask || ''].join(' ');
  const words = countWords(articleText(a));
  const [min, max] = isTop ? LIMITS.top : (LIMITS[a.kind] || LIMITS.football);
  if (words < min * 0.7) p.push(`zu kurz (${words} Wörter, Ziel ${min} bis ${max})`);
  if (words > max * 1.4) p.push(`zu lang (${words} Wörter, Ziel ${min} bis ${max})`);
  if (BANNED.test(text)) p.push(`verbotenes Thema: ${text.match(BANNED)[0]}`);
  for (const n of blockedNames()) if (new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)) p.push('gesperrter Name');
  if (a.kind === 'games' && ADULT_GAMES.test(text)) p.push(`Spiel nicht altersgerecht: ${text.match(ADULT_GAMES)[0]}`);
  if (a.kind !== 'satire' && !(a.sources || []).length) p.push('keine Quelle');
  const q = a.quiz || [];
  const needQ = ['wissen', 'rekord'].includes(a.kind) ? 2 : (a.kind === 'satire' ? 0 : 4);
  if (q.length < needQ) p.push(`Quiz hat ${q.length} statt ${needQ} Fragen`);
  q.forEach((x, i) => {
    if (!x || !x.q || !Array.isArray(x.o) || x.o.length !== 3 || !Number.isInteger(x.a) || x.a < 0 || x.a > 2) p.push(`Quizfrage ${i + 1} ungültig`);
  });
  if (needQ === 4 && q.length >= 4) {
    if (!q.some(x => x.tag === 'English')) p.push('Englisch-Frage fehlt');
    if (!q.some(x => x.tag === 'Rechnen')) p.push('Rechenfrage fehlt');
  }
  return p;
}

/** Entfernt [[Marker]] ohne Glossar-Eintrag, damit keine toten Knöpfe entstehen. */
export function fixMarkers(a, glossary) {
  const fix = t => (t || '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, k, l) => glossary[k.trim()] ? `[[${k.trim()}${l ? '|' + l : ''}]]` : (l || k));
  a.teaser = fix(a.teaser);
  for (const b of a.body || []) if (b.p) b.p = fix(b.p);
}

export function checkTransfer(t) {
  const p = [];
  if (!['FIX', 'HEISS', 'GERÜCHT'].includes(t?.status)) p.push('Status ungültig');
  if (!t?.title || !t?.text) p.push('Text fehlt');
  if (!t?.source) p.push('Quelle fehlt');
  if (BANNED.test(`${t?.title} ${t?.text}`)) p.push('verbotenes Thema');
  return p;
}

export function checkGlossaryEntry(e) {
  return !!(e && typeof e.en === 'string' && e.en && Array.isArray(e.ex) && e.ex.length >= 1 && e.ex.every(x => typeof x === 'string'));
}

/** Prüft die ganze Ausgabe. Wirft keinen Fehler, liefert {fatal, problems}. */
export function checkEdition(ed) {
  const problems = [];
  const S = ed.sections || {};
  if (!S.top) problems.push('Top-Story fehlt');
  else checkArticle(S.top, { isTop: true }).forEach(x => problems.push(`Top-Story: ${x}`));
  for (const [k, list] of Object.entries(S)) {
    if (k === 'top' || k === 'transfers' || k === 'drill') continue;
    [list || []].flat().forEach(a => checkArticle(a).forEach(x => problems.push(`${k}/${a.id}: ${x}`)));
  }
  if (S.drill) checkDrill(S.drill).forEach(x => problems.push(`drill/${S.drill.id}: ${x}`));
  (S.transfers || []).forEach((t, i) => checkTransfer(t).forEach(x => problems.push(`transfers/${i}: ${x}`)));
  const fatal = !S.top || (S.news || []).length < 3;
  return { fatal, problems };
}
