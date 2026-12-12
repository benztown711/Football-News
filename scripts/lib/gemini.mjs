import { sleep, log } from './util.mjs';

const API = 'https://generativelanguage.googleapis.com/v1beta';
let modelCache = null;
let lastCall = 0;
let groundingOff = false;

function key() {
  const k = process.env.GEMINI_API_KEY;
  if (!k) throw new Error('GEMINI_API_KEY fehlt');
  return k;
}

const version = name => { const m = name.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };

/** Liefert verfügbare Flash-Modelle, beste zuerst (stabile vor Preview, Flash vor Flash-Lite). */
export async function models() {
  if (modelCache) return modelCache;
  if (process.env.GEMINI_MODELS) return (modelCache = process.env.GEMINI_MODELS.split(','));
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key() } });
  if (!r.ok) throw new Error(`ListModels HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const all = (await r.json()).models || [];
  const ok = all.filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-[\d.]+-flash/.test(n) && !/image|tts|audio|live|embedding|thinking|robotics|computer/.test(n));
  const score = n => version(n) * 10 - (/lite/.test(n) ? 3 : 0) - (/preview|exp/.test(n) ? 1 : 0) - (/-\d{3,}$|-\d{2}-\d{4}$/.test(n) ? 0.5 : 0);
  modelCache = [...new Set(ok)].sort((a, b) => score(b) - score(a)).slice(0, 6);
  log('Modelle:', modelCache.join(', '));
  if (!modelCache.length) throw new Error('Kein passendes Gemini-Flash-Modell gefunden');
  return modelCache;
}

export function parseJson(text) {
  let t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('Keine JSON-Antwort');
  return JSON.parse(t.slice(a, b + 1));
}

async function call(model, body) {
  const wait = 6000 - (Date.now() - lastCall);
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();
  const r = await fetch(`${API}/models/${model}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': key(), 'content-type': 'application/json' }, body: JSON.stringify(body)
  });
  const txt = await r.text();
  if (!r.ok) {
    let why = txt.slice(0, 300);
    try {
      const d = JSON.parse(txt).error?.details || [];
      const q = d.flatMap(x => x.violations || []).map(v => v.quotaId).filter(Boolean);
      const retry = d.find(x => x.retryDelay)?.retryDelay;
      if (q.length || retry) why = `Kontingent ${[...new Set(q)].join(', ') || '?'}${retry ? `, erneut in ${retry}` : ''}`;
    } catch {}
    const e = new Error(`HTTP ${r.status} ${model}: ${why}`); e.status = r.status; throw e;
  }
  return JSON.parse(txt);
}

/**
 * Text erzeugen und als JSON zurückgeben.
 * grounding: Google-Suche zulassen (falls im Kontingent), sonst ohne.
 */
export async function generate({ system, prompt, grounding = false, maxTokens = 24000 }) {
  const list = await models();
  let lastErr;
  modelLoop: for (const model of list) {
    for (const g of grounding && !groundingOff ? [true, false] : [false]) {
      const body = {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens, ...(g ? {} : { responseMimeType: 'application/json' }) },
        ...(g ? { tools: [{ google_search: {} }] } : {})
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await call(model, body);
          const cand = res.candidates?.[0];
          const text = (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
          if (!text) throw new Error(`Leere Antwort (${cand?.finishReason || 'kein Kandidat'})`);
          const data = parseJson(text);
          const sources = (cand.groundingMetadata?.groundingChunks || []).map(c => c.web?.title).filter(Boolean);
          log(`OK ${model}${g ? ' +Suche' : ''}, ${text.length} Zeichen`);
          return { data, model, grounded: g, sources: [...new Set(sources)] };
        } catch (e) {
          lastErr = e;
          log(`Fehler ${model}${g ? ' +Suche' : ''} (Versuch ${attempt + 1}): ${e.message.slice(0, 200)}`);
          if (g && (e.status === 429 || e.status === 400 || e.status === 403)) { groundingOff = true; log('Google-Suche nicht verfügbar, weiter ohne Suche'); break; } // Suche nicht im Kontingent: ohne Suche
          if (e.status === 429) continue modelLoop; // Kontingent: nächstes Modell
          if (e.status === 404) break;
          await sleep(4000);
        }
      }
    }
  }
  throw lastErr || new Error('Gemini nicht erreichbar');
}
