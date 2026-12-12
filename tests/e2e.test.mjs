// Geräte- und UX-Tests. SITE=docs prüft die echte Ausgabe, sonst wird die Beispielausgabe gebaut.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, devices } from 'playwright';

const dir = process.env.SITE ? resolve(process.env.SITE) : join(tmpdir(), 'mk-e2e');
if (!process.env.SITE) execFileSync('node', ['scripts/build.mjs', 'fixtures/edition.sample.json', dir]);
const url = 'file://' + join(dir, 'index.html');
const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');

const PROFILES = {
  'iPhone hoch': devices['iPhone 13'], 'iPhone quer': devices['iPhone 13 landscape'],
  'Android hoch': devices['Pixel 7'], 'Android quer': devices['Pixel 7 landscape'],
  'iPad hoch': devices['iPad (gen 7)'], 'iPad quer': devices['iPad (gen 7) landscape'],
  'Laptop': { viewport: { width: 1366, height: 800 } }
};
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function open(profile) {
  const ctx = await browser.newContext(profile);
  await ctx.route(/^https?:/, r => r.abort()); // offline: Fotos fallen auf Grafiken zurück
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}

for (const [name, profile] of Object.entries(PROFILES)) {
  test(`${name}: Layout ohne Querscrollen, Story sichtbar, keine JS-Fehler`, async () => {
    const { ctx, page, errors } = await open(profile);
    const r = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      heroTop: document.querySelector('.hero h1').getBoundingClientRect().top,
      vh: innerHeight,
      small: [...document.querySelectorAll('nav a, .abar button, .chip')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height < 30; }).length
    }));
    assert.ok(r.overflow <= 0, `Querscrollen ${r.overflow}px`);
    assert.ok(r.heroTop < r.vh * (name.includes('quer') ? 2.2 : 1.1), 'Story-Titel zu weit unten');
    assert.equal(r.small, 0, 'zu kleine Tippflächen');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('Leseweg: Story öffnen, Englisch-Begriff antippen, Quiz schaffen, Stern bekommen', async () => {
  const { ctx, page, errors } = await open(PROFILES['iPhone hoch']);
  const E = await page.evaluate(() => JSON.parse(document.getElementById('edition').textContent));
  await page.click('.hero');
  await page.waitForSelector('#art.on');
  const g = page.locator('#artbody .g').first();
  if (await g.count()) {
    await g.scrollIntoViewIfNeeded(); await g.click();
    const pop = await page.evaluate(() => { const p = document.getElementById('pop'); const r = p.getBoundingClientRect(); return { hidden: p.hidden, l: r.left, r: r.right, t: r.top, b: r.bottom, w: innerWidth, h: innerHeight, txt: p.textContent }; });
    assert.equal(pop.hidden, false, 'Sprechblase fehlt');
    assert.ok(pop.l >= 0 && pop.r <= pop.w && pop.t >= 0 && pop.b <= pop.h, 'Sprechblase ragt aus dem Bild');
    assert.match(pop.txt, /EN/);
    await page.click('#artbody h1');
    assert.equal(await page.evaluate(() => document.getElementById('pop').hidden), true, 'Sprechblase schließt nicht');
  }
  const quiz = E.sections.top.quiz;
  for (let i = 0; i < quiz.length; i++) await page.click(`#qz .opts[data-q="${i}"] button[data-o="${quiz[i].a}"]`);
  assert.match(await page.textContent('#qres'), /Geschafft/);
  await page.click('#back');
  assert.match(await page.textContent('#stars'), /1/);
  await page.reload(); await page.waitForTimeout(300);
  assert.match(await page.textContent('#stars'), /1/, 'Stern nicht gespeichert');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Home Drill: Übung sichtbar, Geschafft-Knopf gibt einen Stern und bleibt gemerkt', async () => {
  const { ctx, page } = await open(PROFILES['iPhone hoch']);
  await page.locator('#drill').scrollIntoViewIfNeeded();
  assert.ok((await page.locator('#drill ol li').count()) >= 3, 'Schritte fehlen');
  assert.match(await page.textContent('#drill .info'), /Safety first/i);
  const box = await page.locator('#drillok').boundingBox();
  assert.ok(box.height >= 44, 'Knopf zu klein');
  await page.click('#drillok');
  assert.match(await page.textContent('#stars'), /1/);
  assert.equal(await page.isDisabled('#drillok'), true);
  await page.reload(); await page.waitForSelector('#drillok');
  assert.equal(await page.isDisabled('#drillok'), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await ctx.close();
});

test('Zurück-Taste schließt den Artikel', async () => {
  const { ctx, page } = await open(PROFILES['Android hoch']);
  await page.click('.hero'); await page.waitForSelector('#art.on');
  await page.goBack(); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.getElementById('art').classList.contains('on')), false);
  await ctx.close();
});

test('Barrierefreiheit (axe): keine schweren Verstöße auf Start- und Artikelseite', async () => {
  const { ctx, page } = await open({ ...PROFILES['iPhone hoch'], reducedMotion: 'reduce' });
  const run = async () => { await page.addScriptTag({ content: axe }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => `${v.id}: ${v.nodes.length}`)); };
  assert.deepEqual(await run(), []);
  await page.click('.hero'); await page.waitForSelector('#art.on');
  assert.deepEqual(await run(), []);
  await ctx.close();
});

test('keine Kindernamen und keine externen Skripte', async () => {
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  assert.ok(!/<script[^>]+src=/i.test(html), 'externes Skript');
  assert.ok(!/fonts\.googleapis|googletagmanager|analytics/i.test(html), 'Tracker oder externe Schriften');
  for (const n of (process.env.BLOCKED_NAMES || '').split(',').map(s => s.trim()).filter(Boolean)) assert.ok(!new RegExp(`\\b${n}\\b`, 'i').test(html), 'gesperrter Name gefunden');
});
