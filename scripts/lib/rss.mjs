import { fetchText, decodeEntities, stripTags } from './util.mjs';

/** Sehr einfacher RSS-Parser (reicht für Google News). */
export function parseRss(xml) {
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const raw = m[1];
    const get = tag => { const x = raw.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return x ? decodeEntities(x[1]).trim() : ''; };
    let title = get('title');
    const source = get('source');
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    items.push({ title, link: get('link'), date: get('pubDate'), source, desc: stripTags(get('description')) });
  }
  return items;
}

export async function googleNews(q) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=de&gl=DE&ceid=DE:de`;
  return parseRss(await fetchText(url));
}

export async function feed(url, source) {
  return parseRss(await fetchText(url)).map(i => ({ ...i, source: i.source || source }));
}
