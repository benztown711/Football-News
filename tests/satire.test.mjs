import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { satire as satireRaw, checkSatire, toArticle, buildPrompt, LABEL, POSTILLON, parsePostillonArticle, fetchPostillonCandidates, readUsedOrigins } from '../scripts/sections/satire.mjs';

// Ohne Netz: Postillon-Abruf in den Grundtests aus.
const satire = (o) => satireRaw({ postillon: false, ...o });

const fixture = JSON.parse(await readFile(new URL('./fixtures/satire-response.json', import.meta.url), 'utf8'));
const headlines = [{ title: 'Transfermarkt: Preise steigen weiter', teaser: 'Rekordsummen im Sommer', team: null, sources: [{ name: 'kicker', url: 'https://www.kicker.de/' }] }];
const date = '2026-12-13';
const gen = (data) => async () => ({ data: structuredClone(data) });
const art = () => toArticle(structuredClone(fixture), { sources: [headlines[0].sources[0]], date });

test('gute Satire wird veröffentlicht und ist gekennzeichnet', async () => {
  const out = await satire({ generate: gen(fixture), headlines, date, log: () => {} });
  assert.equal(out.length, 1);
  const a = out[0];
  assert.equal(a.kind, 'satire');
  assert.equal(a.kicker, 'SATIRE');
  assert.equal(a.label, LABEL);
  assert.equal(a.image, null);
  assert.ok(a.body.some((b) => b.h === 'Was ist wirklich dran?'));
  assert.deepEqual(a.sources, [headlines[0].sources[0]]);
  assert.equal(a.minutes, Math.max(1, Math.round(a.words / 170)));
  assert.ok(a.words >= 190 && a.words <= 400);
});

test('echte Person im Text fällt durch', () => {
  const a = art();
  a.body[1].p += ' Auch Harry Kane war begeistert.';
  assert.match(checkSatire(a, { people: ['Harry Kane'] }).join(), /Echte Person/);
});

test('Sperrbegriffe fallen durch', () => {
  for (const w of ['ist tot', 'Verletzung', 'Wettanbieter', 'Bier']) {
    const a = art();
    a.body[0].p += ` ${w}.`;
    assert.match(checkSatire(a).join(), /Sperrbegriff/, w);
  }
});

test('harmlose Wörter mit ähnlichem Anfang bleiben erlaubt', () => {
  const a = art();
  a.body[0].p += ' Der Wettbewerb war total spannend.';
  assert.deepEqual(checkSatire(a), []);
});

test('fehlende Kennzeichnung oder Foto fällt durch', () => {
  const a = art(); a.label = ''; a.image = { url: 'x' };
  const e = checkSatire(a).join();
  assert.match(e, /Hinweis/); assert.match(e, /Foto/);
});

test('Redaktions-Selbstprüfung negativ heißt: Rubrik leer', async () => {
  const out = await satire({ generate: gen({ ...fixture, selfCheck: { ok: false, reason: 'zu gemein' } }), headlines, date, log: () => {} });
  assert.deepEqual(out, []);
});

test('skip, KI-Fehler oder keine Quellen: Rubrik leer, genau 1 Aufruf', async () => {
  let calls = 0;
  const g = async () => { calls++; throw new Error('quota'); };
  assert.deepEqual(await satire({ generate: g, headlines, date, log: () => {} }), []);
  assert.equal(calls, 1);
  assert.deepEqual(await satire({ generate: gen({ skip: true }), headlines, date }), []);
  assert.deepEqual(await satire({ generate: g, headlines: [{ title: 'x', sources: [] }], date }), []);
  assert.equal(calls, 1);
});

test('Verein, der zuletzt zweimal dran war, fällt durch', () => {
  const a = art(); a.target = 'FC Bayern';
  assert.match(checkSatire(a, { recentTargets: ['FC Bayern', 'VfB', 'FC Bayern'] }).join(), /zu oft/);
});

test('Prompt verbietet Übernahme und echte Personen', () => {
  const { system } = buildPrompt({ headlines, date });
  assert.match(system, /Postillon/);
  assert.match(system, /KEINE echten Personen/);
});

test('Archiv: Ziele der letzten 7 Ausgaben vor dem Datum', async () => {
  const { mkdtemp, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { readRecentTargets } = await import('../scripts/sections/satire.mjs');
  const dir = await mkdtemp(`${tmpdir()}/arch-`);
  const ed = (t) => JSON.stringify({ sections: { satire: [{ target: t }] } });
  for (let d = 1; d <= 9; d++) await writeFile(`${dir}/2026-12-0${d}.json`, ed(d % 2 ? 'FC Bayern' : 'neutral'));
  await writeFile(`${dir}/kaputt.json`, '{');
  assert.deepEqual(await readRecentTargets(dir, 7, '2026-12-09'), ['FC Bayern', 'FC Bayern', 'FC Bayern']);
  assert.deepEqual(await readRecentTargets(`${dir}/fehlt`), []);
});

test('Format aus dem Tageslauf: desc statt teaser, Quellen als Namen', async () => {
  let seen;
  const g = async (o) => { seen = o; return { data: structuredClone(fixture) }; };
  const hl = [{ title: 'Transfer-Rekord', link: 'https://x', date, source: 'kicker', desc: 'Summen steigen', sources: ['kicker'] }];
  const out = await satire({ generate: g, headlines: hl, date, recentTargets: [], log: () => {} });
  assert.match(seen.prompt, /Summen steigen/);
  assert.deepEqual(out[0].sources, ['kicker']);
  assert.deepEqual(checkSatire(out[0], {}), []);
});


/* ---------- Postillon-Originale ---------- */

const P1 = 'Musterstadt (dpo) - Vielleicht hilft es ja: Die Fans eines Zweitligisten haben für das nächste Heimspiel eine ganz besondere Choreo geplant. So wollen sie ihrem Team endlich das Toreschießen erklären.';
const P2 = '"Wir haben das Gefühl, dass den Jungs eine wichtige Info fehlt", erklärt ein Fan mit Megafon. "Und genau diese Info versuchen wir ihnen ganz dezent zu vermitteln, mit einem vierzig Meter breiten Pfeil in Richtung des gegnerischen Tores."';
const P3 = 'Geplant ist die Choreo für eine ganze Halbzeit. In der anderen Halbzeit bleiben die Fahnen sicherheitshalber eingerollt, damit niemand in die falsche Richtung läuft.';
const page = (paras, extra = '') => `<html><body><div class='post-outer'><div class='post-body entry-content' id='post-body'>
<div class="separator" style="clear: both; text-align: center;"><a href="https://www.der-postillon.com/x.html"><img border="0" src="https://blogger.googleusercontent.com/img/x.jpg" width="548"/></a></div>
${paras.map((p, i) => `<p>${p}</p>${i === 0 ? '\n<a name="more"></a>' : ''}`).join('\n')}${extra}
<span style="font-size: x-small;">abc, xyz; Foto [M, KI]: Shutterstock | Jemand</span>

</div>
<script>postillonSubscription.applyPageOptions(document.getElementById('post-body'));</script>
<div class='post-share'><div id='share-text'>Artikel teilen:</div></div>
<div class="footer">Alle Texte stehen unter CC BY-NC-SA 3.0 DE</div></body></html>`;
const URL1 = 'https://www.der-postillon.com/2026/12/choreo.html';
const URL2 = 'https://www.der-postillon.com/2026/12/zweiter.html';
const entry = (title, url, published) => ({ title: { $t: title }, published: { $t: `${published}T10:00:00.000+01:00` }, link: [{ rel: 'replies', href: 'x' }, { rel: 'alternate', href: url }], summary: { $t: 'kurz ... mehr' } });
const net = (entries, pages) => async (url) => {
  if (url === POSTILLON.feed) return JSON.stringify({ feed: { entry: entries } });
  if (url in pages) return pages[url];
  throw new Error(`HTTP 404 for ${url}`);
};
const pickAnswer = { pick: 0, pickReason: 'harmlos', teaser: 'Fans greifen zu einem ungewöhnlichen Mittel.', quiz: [{ q: 'Woran erkennst du, dass das Satire ist?', o: ['Kein Team braucht einen Pfeil zum Tor', 'Weil Fans vorkommen', 'Weil es um Fußball geht'], a: 0 }] };

test('Postillon-Seite: Absätze und Autorenkürzel, ohne Bild und Bildnachweis', () => {
  const a = parsePostillonArticle(page([P1, P2, P3]));
  assert.deepEqual(a.paras, [P1, P2, P3]);
  assert.equal(a.authors, 'abc, xyz');
  assert.equal(parsePostillonArticle('<html>nix</html>'), null);
  assert.equal(parsePostillonArticle(page([P1, P2, P3], '<ul><li>Liste</li></ul>')), null);
  assert.equal(parsePostillonArticle(page(['Zu kurz.', 'Auch kurz.'])), null);
});

test('Mix: geeignetes Original erscheint unverändert mit Quelle und Lizenz', async () => {
  let seen;
  const g = async (o) => { seen = o; return { data: structuredClone(pickAnswer) }; };
  const logs = [];
  const out = await satireRaw({ generate: g, headlines, date, recentTargets: [], archiveDir: '/nix', fetchImpl: net([entry('Damit es klappt: Fans bereiten hilfreiche Choreo vor', URL1, '2026-12-10')], { [URL1]: page([P1, P2, P3]) }), log: (m) => logs.push(m) });
  assert.equal(out.length, 1);
  const a = out[0];
  assert.equal(a.title, 'Damit es klappt: Fans bereiten hilfreiche Choreo vor');
  assert.deepEqual(a.body.slice(0, 3), [{ p: P1 }, { p: P2 }, { p: P3 }]);
  assert.equal(a.body[3].h, 'Was ist wirklich dran?');
  const credit = a.body.at(-1).p;
  assert.match(credit, /Der Postillon/); assert.match(credit, /www\.der-postillon\.com\/2026\/12\/choreo\.html/);
  assert.match(credit, /CC BY-NC-SA 3\.0 DE/); assert.match(credit, /abc, xyz/); assert.match(credit, /10\.12\.2026/);
  assert.equal(a.origin.url, URL1);
  assert.equal(a.image, null);
  assert.equal(a.kicker, 'SATIRE');
  assert.deepEqual(a.sources, ['Der Postillon']);
  assert.match(seen.system, /VORAB-PRÜFUNG/);
  assert.match(seen.prompt, /KANDIDATEN:\n\[0\] Damit es klappt/);
  assert.deepEqual(checkSatire(a, {}), []);
});

test('Mix: KI lehnt Original ab, dann eigene Satire', async () => {
  const g = async () => ({ data: { pick: -1, ...structuredClone(fixture) } });
  const out = await satireRaw({ generate: g, headlines, date, recentTargets: [], archiveDir: '/nix', fetchImpl: net([entry('Irgendwas', URL1, '2026-12-10')], { [URL1]: page([P1, P2, P3]) }), log: () => {} });
  assert.equal(out.length, 1);
  assert.equal(out[0].origin, undefined);
  assert.match(out[0].title, /Rekordtransfer/);
});

test('Originale mit Tabu-Wörtern, älter als 30 Tage, schon gezeigt oder fremder Adresse sind keine Kandidaten', async () => {
  const pages = { [URL1]: page([P1, P2 + ' Danach gab es Bier für alle.', P3]), [URL2]: page([P1, P2, P3]) };
  const list = (entries, usedUrls = []) => fetchPostillonCandidates({ fetchImpl: net(entries, pages), date, usedUrls });
  assert.deepEqual(await list([entry('A', URL1, '2026-12-12')]), []);
  assert.deepEqual(await list([entry('B', URL2, '2026-11-01')]), []);
  assert.equal((await list([entry('B2', URL2, '2026-11-20')])).length, 1);
  assert.deepEqual(await list([entry('C', URL2, '2026-12-12')], [URL2]), []);
  assert.deepEqual(await list([entry('D', 'https://example.com/2026/12/zweiter.html', '2026-12-12')]), []);
  assert.deepEqual(await list([entry('Trainer ist tot', URL2, '2026-12-12')]), []);
  assert.equal((await list([entry('E', URL2, '2026-12-12')])).length, 1);
});

test('Feed nicht erreichbar: eigene Satire läuft trotzdem, genau 1 KI-Aufruf', async () => {
  let calls = 0;
  const g = async () => { calls++; return { data: structuredClone(fixture) }; };
  const out = await satireRaw({ generate: g, headlines, date, recentTargets: [], archiveDir: '/nix', fetchImpl: async () => { throw new Error('offline'); }, log: () => {} });
  assert.equal(out.length, 1); assert.equal(calls, 1);
});

test('Original ohne saubere Quellenangabe fällt durchs Gate', async () => {
  const g = async () => ({ data: structuredClone(pickAnswer) });
  const [a] = await satireRaw({ generate: g, headlines, date, recentTargets: [], archiveDir: '/nix', fetchImpl: net([entry('Titel', URL1, '2026-12-10')], { [URL1]: page([P1, P2, P3]) }), log: () => {} });
  const b = structuredClone(a); b.body.pop();
  assert.match(checkSatire(b).join(), /Quellenangabe|Erklär-Kasten/);
  const c = structuredClone(a); c.origin.url = 'https://example.com/x';
  assert.match(checkSatire(c).join(), /nicht Der Postillon/);
});

test('Archiv: schon gezeigte Originale', async () => {
  const { mkdtemp, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const dir = await mkdtemp(`${tmpdir()}/arch-`);
  await writeFile(`${dir}/2026-12-11.json`, JSON.stringify({ sections: { satire: [{ origin: { url: URL1 } }] } }));
  await writeFile(`${dir}/2026-12-12.json`, JSON.stringify({ sections: { satire: [{ target: 'neutral' }] } }));
  assert.deepEqual(await readUsedOrigins(dir, '2026-12-13'), [URL1]);
});


test('Originale: Verletzungs- und Krankheitswitze gehen an die KI-Prüfung, eigene Satire bleibt streng', async () => {
  const pages = { [URL1]: page([P1, P2 + ' Der Stürmer fällt mit einer Verletzung am Mundwerk aus, er ist leicht krank.', P3]) };
  const cands = await fetchPostillonCandidates({ fetchImpl: net([entry('Nächster Verletzungs-Rückschlag', URL1, '2026-12-10')], pages), date });
  assert.equal(cands.length, 1);
  const g = async () => ({ data: structuredClone(pickAnswer) });
  const out = await satireRaw({ generate: g, headlines, date, recentTargets: [], archiveDir: '/nix', fetchImpl: net([entry('Nächster Verletzungs-Rückschlag', URL1, '2026-12-10')], pages), log: () => {} });
  assert.equal(out.length, 1);
  const own = art(); own.body[0].p += ' Verletzung.';
  assert.match(checkSatire(own).join(), /Sperrbegriff/);
});

test('Von der KI abgelehnte Originale werden gemerkt und nicht wieder angeboten', async () => {
  const { mkdtemp, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const dir = await mkdtemp(`${tmpdir()}/arch-`);
  const fetchImpl = net([entry('Neu', URL1, '2026-12-12'), entry('Älter', URL2, '2026-12-01')], { [URL1]: page([P1, P2, P3]), [URL2]: page([P1, P2, P3]) });
  const g = async () => ({ data: { pick: -1, ...structuredClone(fixture) } });
  const [a] = await satireRaw({ generate: g, headlines, date, recentTargets: [], archiveDir: dir, fetchImpl, log: () => {} });
  assert.deepEqual(a.rejectedOrigins, [URL1, URL2]);
  await writeFile(`${dir}/${date}.json`, JSON.stringify({ sections: { satire: [a] } }));
  assert.deepEqual(await fetchPostillonCandidates({ fetchImpl, date: '2026-12-14', usedUrls: await readUsedOrigins(dir, '2026-12-14') }), []);
});
