// Baut die statische Seite: node scripts/build.mjs [edition.json] [ausgabeordner]
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { countWords, articleText, minutes } from './lib/readtime.mjs';
import { pickDrill } from './lib/drill.mjs';

const [editionPath = 'data/edition.json', out = 'docs'] = process.argv.slice(2);
const edition = JSON.parse(await readFile(editionPath, 'utf8'));
const teams = JSON.parse(await readFile('config/teams.json', 'utf8'));
const tpl = await readFile('site/template.html', 'utf8');

for (const list of Object.values(edition.sections)) {
  for (const a of [list].flat()) {
    if (!a || !a.body) continue;
    a.words = countWords(articleText(a));
    a.minutes = minutes(a.words);
  }
}
edition.sections.drill ||= pickDrill(edition.date);
const json = s => JSON.stringify(s).replace(/</g, '\\u003c');
const name = edition.name || 'Matchday';
const html = tpl.replaceAll('__NAME__', name.replace(/[<>&"]/g, ''))
  .replace('__EDITION__', () => json(edition))
  .replace('__TEAMS__', () => json(teams));

await mkdir(out, { recursive: true });
await cp('site/static', out, { recursive: true });
await writeFile(`${out}/index.html`, html);
await writeFile(`${out}/edition.json`, JSON.stringify({ date: edition.date, generatedAt: edition.generatedAt }));
await writeFile(`${out}/.nojekyll`, '');
console.log(`Gebaut: ${out}/index.html (${edition.date}, ${(html.length / 1024).toFixed(0)} KB)`);
