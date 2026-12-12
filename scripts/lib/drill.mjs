// Home Drill: feste, geprüfte Übungsliste, jeden Tag eine andere (rotierend nach Datum).
import { readFileSync } from 'node:fs';

export const DRILL_FIELDS = ['id', 'title', 'en', 'emoji', 'min', 'focus', 'material', 'steps', 'goal', 'safety', 'pro'];

export function loadDrills(path = 'config/drills.json') {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function pickDrill(date, drills = loadDrills()) {
  const day = Math.floor(Date.parse(date + 'T12:00:00Z') / 86400000);
  return drills[((day % drills.length) + drills.length) % drills.length];
}

export function checkDrill(d) {
  const p = DRILL_FIELDS.filter(f => d[f] == null || d[f] === '').map(f => `Feld fehlt: ${f}`);
  if (!Array.isArray(d.steps) || d.steps.length < 3 || d.steps.length > 5) p.push('3 bis 5 Schritte nötig');
  if (!(d.min >= 2 && d.min <= 10)) p.push('Dauer 2 bis 10 Minuten');
  return p;
}
