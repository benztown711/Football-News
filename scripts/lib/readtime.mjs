export const WPM = 170;
export const countWords = text => (text.replace(/\[\[([^\]|]+)(\|([^\]]+))?\]\]/g, '$1').trim().match(/\S+/g) || []).length;
export const articleText = a => [a.teaser || '', ...(a.body || []).map(b => b.p || b.h || '')].join(' ');
export const minutes = words => Math.max(1, Math.round(words / WPM));
