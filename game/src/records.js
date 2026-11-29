// The rooftop record: match wins per side and matches played, persisted in
// localStorage so the rivalry survives page reloads. Storage failures (a
// browser that refuses) simply leave the record at its defaults.
const KEY = 'neon-clash-record-v1';

export function loadRecord() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const r = JSON.parse(raw);
      if (r && Number.isFinite(r.p1) && Number.isFinite(r.p2) && Number.isFinite(r.matches)) return r;
    }
  } catch { /* storage unavailable: play on without a record */ }
  return { p1: 0, p2: 0, matches: 0 };
}

export function recordMatch(winnerIsA) {
  const r = loadRecord();
  r.matches += 1;
  if (winnerIsA) r.p1 += 1; else r.p2 += 1;
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* see above */ }
  return r;
}
