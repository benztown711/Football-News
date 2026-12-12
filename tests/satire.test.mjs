import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { satire, checkSatire, toArticle, buildPrompt, LABEL } from '../scripts/sections/satire.mjs';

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
