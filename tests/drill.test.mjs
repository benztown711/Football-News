// Home Drill: Übungsliste ist vollständig, sicher für drinnen und wechselt täglich.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDrills, pickDrill, checkDrill } from '../scripts/lib/drill.mjs';

const drills = loadDrills(new URL('../config/drills.json', import.meta.url));

test('mindestens 14 Übungen, eindeutige Kennungen', () => {
  assert.ok(drills.length >= 14);
  assert.equal(new Set(drills.map(d => d.id)).size, drills.length);
});
test('jede Übung ist vollständig (Schritte, Dauer, Material, Sicherheitstipp)', () => {
  for (const d of drills) assert.deepEqual(checkDrill(d), [], d.id);
});
test('keine Übung verlangt Schüsse oder harten Ball in der Wohnung', () => {
  for (const d of drills) {
    const t = [d.material, ...d.steps].join(' ');
    assert.ok(!/gegen die Wand (schie|pass)|Lederball|Fußball Größe|volley/i.test(t), d.id);
  }
});
test('jeden Tag eine andere Übung, nach einer Runde von vorn', () => {
  const a = pickDrill('2026-12-12', drills), b = pickDrill('2026-12-13', drills);
  assert.notEqual(a.id, b.id);
  const d = new Date('2026-12-12T12:00:00Z'); d.setUTCDate(d.getUTCDate() + drills.length);
  assert.equal(pickDrill(d.toISOString().slice(0, 10), drills).id, a.id);
});
test('unvollständige Übung fällt durch', () => assert.ok(checkDrill({ id: 'x', steps: ['a'] }).length > 0));
