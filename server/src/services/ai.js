// All AI calls live in this one file. If you change AI provider, you only change this file.
const httpError = require('../utils/httpError');

// Returns the model's text, or null when no API key is set (callers then use a demo answer).
async function askAI(prompt, { json = false } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000); // never wait more than 25 seconds

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
      signal: controller.signal,
    });
    if (res.status === 429) throw httpError(429, 'The AI service is busy. Try again in a minute.');
    if (!res.ok) throw httpError(502, `The AI service returned an error (${res.status}).`);
    const data = await res.json();
    return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  } catch (err) {
    if (err.name === 'AbortError') throw httpError(504, 'The AI service took too long. Try again.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// AI answers are text. Pull the JSON out of it safely.
function parseJson(text) {
  const clean = String(text).replace(/```json|```/g, '');
  const start = clean.indexOf('[');
  const end = clean.lastIndexOf(']');
  try {
    return JSON.parse(clean.slice(start, end + 1));
  } catch {
    throw httpError(502, 'The AI returned an answer we could not read. Try again.');
  }
}

module.exports = { askAI, parseJson };
