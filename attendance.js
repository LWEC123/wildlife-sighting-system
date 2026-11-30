/* ---------- Attendance registers (CATHSSETA site visit finding, 30 Nov 2026) ----------
   LWEC learners study online, so their attendance is what the portal records by itself:
   - sessions/<id>: every sign-in, with the server time it started, the last activity and the
     active seconds (time stops after 10 idle minutes; nothing is counted while the page is hidden).
   - progress/<cid>_<uid>: what was opened, watched and handed in per module, with times, and
     (from 30 Nov 2026) days.<YYYY-MM-DD>.<module> = active seconds on that module that day.
   - evidence: every upload, with its time.
   This file only turns those records into register rows. Days are South African days
   (Africa/Johannesburg). Nothing here reads or writes the database. */

export const TZ = 'Africa/Johannesburg';
export const REG_START = '2026-11-25';   // the portal started recording sign-ins on this day

// 'YYYY-MM-DD' in South African time.
export function dayKey(t){ return new Date(t).toLocaleDateString('en-CA', {timeZone: TZ}); }
export function monthOf(t){ return dayKey(t).slice(0, 7); }
// The month's first and last moment in SA time (UTC+2, no daylight saving), and its number of days.
export function monthRange(ym){
  const [y, m] = ym.split('-').map(Number);
  const from = Date.UTC(y, m - 1, 1) - 2 * 3600e3, to = Date.UTC(y, m, 1) - 2 * 3600e3;
  return {from, to, days: new Date(Date.UTC(y, m, 0)).getUTCDate()};
}
export function monthLabel(ym){
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-ZA', {month: 'long', year: 'numeric', timeZone: 'UTC'});
}
export function dayLabel(d){
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd, 12)).toLocaleDateString('en-ZA', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
}
export function hhmm(t){ return t? new Date(t).toLocaleTimeString('en-ZA', {timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false}) : ''; }
// The months from the first register month up to the month of `now`, newest first.
export function monthsUpTo(now, first){
  first = first || REG_START.slice(0, 7);
  const out = []; let ym = monthOf(now);
  while(ym >= first){ out.push(ym); const [y, m] = ym.split('-').map(Number); ym = m === 1? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); }
  return out;
}
export function prevMonth(ym){ const [y, m] = ym.split('-').map(Number); return m === 1? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); }

/* One learner's register days.
   sessions: [{start, last, sec, device}] (times in ms)
   acts:     [{t, cid, mid, what}]          things done, with their time in ms
   secs:     {'YYYY-MM-DD': {'<cid>|<mid>': seconds}}  time per module per day
   ym:       'YYYY-MM' to keep only that month, or '' for every day.
   Returns rows sorted by day: {day, first, last, sec, n, dev[], mods:[{cid, mid, sec, what[]}]}. */
export function learnerDays(sessions, acts, secs, ym){
  const D = {}, keep = d => !ym || d.slice(0, 7) === ym;
  const get = d => D[d] || (D[d] = {day: d, first: 0, last: 0, sec: 0, n: 0, dev: new Set(), mods: {}});
  const mod = (r, cid, mid) => { const k = cid + '|' + mid; return r.mods[k] || (r.mods[k] = {cid, mid, sec: 0, what: new Set()}); };
  (sessions || []).forEach(s => {
    if(!s.start) return; const d = dayKey(s.start); if(!keep(d)) return;
    const r = get(d); r.n++; r.sec += s.sec || 0;
    r.first = r.first? Math.min(r.first, s.start) : s.start; r.last = Math.max(r.last, s.last || s.start);
    if(s.device) r.dev.add(s.device);
  });
  (acts || []).forEach(a => {
    if(!a.t) return; const d = dayKey(a.t); if(!keep(d)) return;
    const r = get(d); if(a.cid && a.mid){ const m = mod(r, a.cid, a.mid); if(a.what) m.what.add(a.what); }
    r.first = r.first? Math.min(r.first, a.t) : a.t; r.last = Math.max(r.last, a.t);
  });
  Object.entries(secs || {}).forEach(([d, by]) => {
    if(!keep(d)) return; const r = get(d);
    Object.entries(by || {}).forEach(([k, sec]) => { const [cid, mid] = k.split('|'); mod(r, cid, mid).sec += +sec || 0; });
  });
  return Object.values(D).sort((a, b) => a.day < b.day? -1 : 1).map(r => {
    const mods = Object.values(r.mods).map(m => ({cid: m.cid, mid: m.mid, sec: m.sec, what: [...m.what]}))
      .sort((a, b) => (a.cid + a.mid).localeCompare(b.cid + b.mid));
    const modSec = mods.reduce((s, m) => s + m.sec, 0);
    // The sign-in sessions are the main record of time; module time fills in when a session is missing.
    return {day: r.day, first: r.first, last: r.last, sec: Math.max(r.sec, modSec), n: r.n, dev: [...r.dev], mods};
  });
}

// What a learner did, from their progress documents and evidence file.
// progs: [{cid, p}] where p is progress/<cid>_<uid>; evidence: [{at, us, cid, mid, name}] (times in ms)
export function learnerActs(progs, evidence, ms, itemLabel){
  const out = [];
  (progs || []).forEach(({cid, p}) => {
    Object.entries((p && p.mods) || {}).forEach(([mid, pm]) => {
      Object.entries(pm.opened || {}).forEach(([k, t]) => out.push({t: ms(t), cid, mid, what: 'opened ' + itemLabel(k)}));
      Object.entries(pm.watch || {}).forEach(([k, w]) => out.push({t: ms(w && w.last), cid, mid, what: (k === 'slides'? 'went through the presentation' : 'watched the video') + (w && w.pct? ' (' + w.pct + '%)' : '')}));
      if(pm.draft && pm.draft.at) out.push({t: ms(pm.draft.at), cid, mid, what: 'worked on test answers'});
      if(pm.submittedAt) out.push({t: ms(pm.submittedAt), cid, mid, what: 'handed in the test'});
    });
  });
  // an upload made outside a module is listed under 'ev' (the evidence file) and its unit standard code
  (evidence || []).forEach(v => out.push(v.cid && v.mid? {t: ms(v.at), cid: v.cid, mid: v.mid, what: 'uploaded evidence'}
    : {t: ms(v.at), cid: 'ev', mid: v.us || 'file', what: 'uploaded evidence'}));
  return out.filter(a => a.t);
}

// progress days maps -> {'YYYY-MM-DD': {'<cid>|<mid>': seconds}}
export function learnerSecs(progs){
  const out = {};
  (progs || []).forEach(({cid, p}) => Object.entries((p && p.days) || {}).forEach(([d, by]) => {
    const o = out[d] || (out[d] = {});
    Object.entries(by || {}).forEach(([mid, sec]) => { const k = cid + '|' + mid; o[k] = (o[k] || 0) + (+sec || 0); });
  }));
  return out;
}

export function totals(rows){ return {days: rows.length, sec: rows.reduce((s, r) => s + (r.sec || 0), 0)}; }
