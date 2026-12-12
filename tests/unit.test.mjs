import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkArticle, checkTransfer, fixMarkers, checkEdition } from '../scripts/lib/gate.mjs';
import { countWords, minutes } from '../scripts/lib/readtime.mjs';
import { parseRss } from '../scripts/lib/rss.mjs';
import { licenseOk } from '../scripts/lib/wiki.mjs';
import { parseJson } from '../scripts/lib/gemini.mjs';

const words = n => Array.from({ length: n }, (_, i) => 'Wort' + i).join(' ');
const quiz = [
  { q: 'a', o: ['1', '2', '3'], a: 0 }, { q: 'b', o: ['1', '2', '3'], a: 1 },
  { q: 'c', o: ['1', '2', '3'], a: 2, tag: 'English' }, { q: 'd', o: ['1', '2', '3'], a: 0, tag: 'Rechnen' }
];
const good = (over = {}) => ({ id: 'x', kind: 'football', kicker: 'VfB', title: 'Titel', teaser: 'Teaser', body: [{ h: 'Zwischen' }, { p: words(420) }], sources: ['kicker'], quiz, ...over });

test('gültiger Artikel besteht', () => assert.deepEqual(checkArticle(good()), []));
test('zu kurzer Artikel fällt durch', () => assert.match(checkArticle(good({ body: [{ p: words(100) }] })).join(), /zu kurz/));
test('Top-Story braucht mehr Wörter', () => assert.match(checkArticle(good({ body: [{ p: words(350) }] }), { isTop: true }).join(), /zu kurz/));
test('Sportwetten sind tabu', () => assert.match(checkArticle(good({ teaser: 'Die Wettquoten steigen' })).join(), /verbotenes Thema/));
test('Spiele ab USK 16 fallen durch', () => assert.match(checkArticle(good({ kind: 'games', title: 'GTA 6 kommt', body: [{ p: words(250) }] })).join(), /nicht altersgerecht/));
test('gesperrte Namen (aus Umgebungsvariable)', () => {
  process.env.BLOCKED_NAMES = 'Testkind';
  assert.match(checkArticle(good({ teaser: 'Gruß an Testkind' })).join(), /gesperrter Name/);
  delete process.env.BLOCKED_NAMES;
});
test('Quellenpflicht', () => assert.match(checkArticle(good({ sources: [] })).join(), /keine Quelle/));
test('Quiz braucht Englisch- und Rechenfrage', () => {
  const q = quiz.map(x => ({ ...x, tag: undefined }));
  const p = checkArticle(good({ quiz: q })).join();
  assert.match(p, /Englisch-Frage fehlt/); assert.match(p, /Rechenfrage fehlt/);
});
test('ungültige Quizantwort', () => assert.match(checkArticle(good({ quiz: [...quiz.slice(0, 3), { q: 'x', o: ['1', '2'], a: 5, tag: 'Rechnen' }] })).join(), /ungültig/));
test('Wissen braucht nur 2 Fragen', () => assert.deepEqual(checkArticle(good({ kind: 'wissen', body: [{ p: words(200) }], quiz: quiz.slice(2, 4) })), []));
test('Marker ohne Glossar werden entfernt', () => {
  const a = { teaser: '[[Konter]] und [[Ecke|Ecken]]', body: [{ p: '[[Ecke|Ecken]] und [[Abseits]]' }] };
  fixMarkers(a, { Ecke: { en: 'corner', ex: ['...'] } });
  assert.equal(a.teaser, 'Konter und [[Ecke|Ecken]]');
  assert.equal(a.body[0].p, '[[Ecke|Ecken]] und Abseits');
});
test('Transfer-Status', () => {
  assert.deepEqual(checkTransfer({ status: 'HEISS', title: 't', text: 'x', source: 'kicker' }), []);
  assert.ok(checkTransfer({ status: 'VIELLEICHT', title: 't', text: 'x', source: 'kicker' }).length);
});
test('Ausgabe ohne Top-Story ist fatal', () => assert.equal(checkEdition({ sections: { news: [] } }).fatal, true));
test('Lesezeit: 560 Wörter = 3 Min., Marker zählen als ein Wort', () => {
  assert.equal(minutes(560), 3);
  assert.equal(countWords('Der [[Ecke|Eckball]] kam'), 3);
});
test('RSS-Parser trennt Quelle vom Titel', () => {
  const xml = '<rss><channel><item><title>VfB gewinnt - kicker</title><link>https://x</link><pubDate>Sat, 12 Dec 2026 08:00:00 GMT</pubDate><source url="https://kicker.de">kicker</source><description>&lt;a&gt;VfB&lt;/a&gt;</description></item></channel></rss>';
  const [i] = parseRss(xml);
  assert.equal(i.title, 'VfB gewinnt'); assert.equal(i.source, 'kicker'); assert.equal(i.desc, 'VfB');
});
test('Lizenzfilter für Fotos', () => {
  for (const l of ['CC BY-SA 4.0', 'CC BY 2.0', 'CC0', 'Public domain', 'CC BY-SA 3.0 de']) assert.ok(licenseOk(l), l);
  for (const l of ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'Fair use', '', 'All rights reserved']) assert.ok(!licenseOk(l), l);
});
test('JSON aus KI-Antwort mit Codeblock', () => assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 }));
test('Ausgabe mit Home Drill wird geprüft, ohne abzustürzen', () => {
  const drill = { id: 'x', title: 'T', en: 'e', emoji: '⚽', min: 5, focus: 'f', material: 'm', steps: ['a', 'b', 'c'], goal: 'g', safety: 's', pro: 'p' };
  const r = checkEdition({ sections: { news: [], drill } });
  assert.equal(r.fatal, true);
  assert.ok(!r.problems.some(p => p.startsWith('drill/')));
});
