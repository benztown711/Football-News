import { fetchJson, stripTags } from './util.mjs';

const DE = 'https://de.wikipedia.org/w/api.php';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const OK_LICENSE = /^(CC0|CC BY(-SA)? \d(\.\d)?( [a-z-]+)?|Public domain|PD\b|Gemeinfrei)/i;
const BAD_FILE = /\.svg$|logo|wappen|emblem|crest|badge|signature|unterschrift|karte|map\b|flag|flagge/i;

const q = (base, params) => base + '?' + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params });

/** Prüft, ob eine Lizenz frei genug ist (keine NC/ND). */
export const licenseOk = l => !!l && OK_LICENSE.test(l) && !/NC|ND/.test(l);

/** Hauptbild eines de.wikipedia-Artikels, nur wenn frei lizenziert auf Commons. */
export async function findImage(title) {
  if (!title) return null;
  const d = await fetchJson(q(DE, { action: 'query', prop: 'pageimages', piprop: 'name', redirects: '1', titles: title }));
  const page = d?.query?.pages?.[0];
  const file = page?.pageimage;
  if (!file || BAD_FILE.test(file)) return null;
  const c = await fetchJson(q(COMMONS, { action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '960', iiextmetadatafilter: 'LicenseShortName|Artist', titles: 'File:' + file }));
  const info = c?.query?.pages?.[0]?.imageinfo?.[0];
  if (!info) return null;
  const license = info.extmetadata?.LicenseShortName?.value || '';
  if (!licenseOk(license)) return null;
  const author = stripTags(info.extmetadata?.Artist?.value || 'Unbekannt').slice(0, 80);
  const portrait = (info.thumbheight || 0) > (info.thumbwidth || 1);
  return { url: info.thumburl.split('?')[0], author, license, file, descUrl: info.descriptionurl, portrait, subject: page.title };
}

/** Klartext-Auszug eines de.wikipedia-Artikels (für Wissen/Rekorde). */
export async function extract(title, max = 6000) {
  const d = await fetchJson(q(DE, { action: 'query', prop: 'extracts', explaintext: '1', redirects: '1', titles: title }));
  const p = d?.query?.pages?.[0];
  return p?.extract ? { title: p.title, text: p.extract.slice(0, max), url: `https://de.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` } : null;
}
