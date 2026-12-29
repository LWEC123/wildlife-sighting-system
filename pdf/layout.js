// Step 2 of PDF to Word: turn loose letters and lines back into paragraphs, tables, lists and columns.
const near = (a, b, t) => Math.abs(a - b) <= t;
const mid = b => (b.x0 + b.x1) / 2;
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const inside = (b, x, y, t = 0) => x >= b.x0 - t && x <= b.x1 + t && y >= b.y0 - t && y <= b.y1 + t;
const area = b => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const over = (a, b) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const union = l => ({ x0: Math.min(...l.map(b => b.x0)), y0: Math.min(...l.map(b => b.y0)), x1: Math.max(...l.map(b => b.x1)), y1: Math.max(...l.map(b => b.y1)) });
export const lineH = (font, size) => size * ({ Calibri: 1.22, 'Calibri Light': 1.22, Cambria: 1.17, 'Segoe UI': 1.33, 'Segoe UI Symbol': 1.33, Verdana: 1.215, Aptos: 1.28, 'Courier New': 1.133, Georgia: 1.136 }[font] || 1.15);
const DESC = 0.21;

// ---------- lines and boxes ----------
function joinSegs(segs) {
  const out = [];
  for (const o of ['h', 'v']) {
    const l = segs.filter(s => s.o === o).sort((p, q) => Math.round(p.at) - Math.round(q.at) || p.a - q.a);
    for (const s of l) {
      const m = out.findLast?.(q => q.o === o && near(q.at, s.at, 1.1) && s.a <= q.b + 1.5 && s.b >= q.a - 1.5 && !!q.soft === !!s.soft);
      if (m) { m.a = Math.min(m.a, s.a); m.b = Math.max(m.b, s.b); if (s.w > m.w) { m.w = s.w; } }
      else out.push({ ...s });
    }
  }
  return out;
}
function groups(n, touch) {
  const p = Array.from({ length: n }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (f(i) !== f(j) && touch(i, j)) p[f(i)] = f(j);
  const g = {}; for (let i = 0; i < n; i++) (g[f(i)] ||= []).push(i);
  return Object.values(g);
}
const cross = (h, v, t = 2.6) => v.at >= h.a - t && v.at <= h.b + t && h.at >= v.a - t && h.at <= v.b + t;
function cluster(vals, t) {
  const s = [...vals].sort((a, b) => a - b), out = [];
  for (const v of s) { const l = out[out.length - 1]; if (l && v - l[l.length - 1] <= t) l.push(v); else out.push([v]); }
  return out.map(l => l.reduce((a, b) => a + b) / l.length);
}
const segBox = l => ({ x0: Math.min(...l.map(s => s.o === 'h' ? s.a : s.at)), x1: Math.max(...l.map(s => s.o === 'h' ? s.b : s.at)), y0: Math.min(...l.map(s => s.o === 'v' ? s.a : s.at)), y1: Math.max(...l.map(s => s.o === 'v' ? s.b : s.at)) });

function grid(l) {
  const H = l.filter(s => s.o === 'h'), V = l.filter(s => s.o === 'v'), b = segBox(l);
  if (!H.length || !V.length) return null;
  const add = (c, v) => { if (!c.some(q => near(q, v, 4))) c.push(v); return c.sort((p, q) => p - q); };
  const xs = add(add(cluster(V.map(s => s.at), 2.4), b.x0), b.x1), ys = add(add(cluster(H.map(s => s.at), 2.4), b.y0), b.y1);
  if (xs.length < 2 || ys.length < 2) return null;
  const line = (set, at, p, q) => {
    let got = 0, best = null;
    for (const s of set) if (near(s.at, at, 2.6)) { const c = Math.min(s.b, q) - Math.max(s.a, p); if (c > 0) { got += c; if (!s.soft && (!best || s.w > best.w)) best = s; } }
    return got >= (q - p) * 0.55 ? { hard: best } : null;
  };
  const nr = ys.length - 1, nc = xs.length - 1;
  if (nr * nc > 4000) return null;
  const h = ys.map(y => Array.from({ length: nc }, (_, c) => line(H, y, xs[c], xs[c + 1])));
  const v = xs.map(x => Array.from({ length: nr }, (_, r) => line(V, x, ys[r], ys[r + 1])));
  const used = Array.from({ length: nr }, () => Array(nc).fill(false)), cells = [];
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    if (used[r][c]) continue;
    let cs = 1, rs = 1;
    while (c + cs < nc && !v[c + cs][r] && !used[r][c + cs]) cs++;
    grow: while (r + rs < nr) {
      for (let k = c; k < c + cs; k++) if (h[r + rs][k] || used[r + rs][k] || (k > c && v[k][r + rs])) break grow;
      rs++;
    }
    for (let i = r; i < r + rs; i++) for (let k = c; k < c + cs; k++) used[i][k] = true;
    const side = (arr, i, k) => arr[i][k]?.hard || null;
    cells.push({ r, c, rs, cs, x0: xs[c], x1: xs[c + cs], y0: ys[r], y1: ys[r + rs], b: { top: side(h, r, c), bottom: side(h, r + rs, c), left: side(v, c, r), right: side(v, c + cs, r) } });
  }
  return { kind: 'table', xs, ys, cells, x0: xs[0], x1: xs[nc], y0: ys[0], y1: ys[nr] };
}

// ---------- page ----------
export function analyse(p) {
  p.chars.forEach((c, i) => { const n = p.chars[i + 1]; if (n && c.t.trim() && !n.t.trim() && near(n.y, c.y, 1)) c.spaced = true; });
  const { W, H } = p, page = { x0: 0, y0: 0, x1: W, y1: H };
  const res = { W, H, notes: {} };
  let chars = p.chars.filter(c => c.t);
  const images = p.images.map((im, i) => ({ kind: 'image', im, x0: im.x0, y0: im.y0, x1: im.x1, y1: im.y1 }));

  // text standing on its side inside a table cell stays text; elsewhere it becomes a picture
  const turned = p.turnedChars || [];
  p = { ...p, shapes: p.shapes.slice() };
  // drawings made of curves become pictures
  let segs0 = null;
  {
    const l = joinSegs(p.segs.filter(s => s.color !== 'FFFFFF')), cellsT = [];
    if (turned.length) for (const g of groups(l.length, (i, j) => l[i].o !== l[j].o && (l[i].o === 'h' ? cross(l[i], l[j]) : cross(l[j], l[i])))) { const t = g.length > 3 ? grid(g.map(i => l[i])) : null; if (t && t.cells.length > 1) cellsT.push(...t.cells); }
    for (const c of turned) {
      const b = c.box, cell = c.dir && cellsT.find(q => inside(q, mid(b), (b.y0 + b.y1) / 2));
      if (cell) (cell.turned ||= []).push(c); else if (c.t.trim()) p.shapes.push(b);
    }
    segs0 = cellsT.filter(c => c.turned);
  }
  const boxes = p.squares || [];
  p.shapes = p.shapes.filter(s => { const b = !s.text && boxes.find(b => inside(b, mid(s), (s.y0 + s.y1) / 2) && s.x1 - s.x0 < b.x1 - b.x0 + 3 && s.y1 - s.y0 < b.y1 - b.y0 + 3); if (b) b.x = true; return !b; });
  // round dots drawn in front of a line are bullets
  p.shapes = p.shapes.filter(s => {
    const w = s.x1 - s.x0, h = s.y1 - s.y0, cy = (s.y0 + s.y1) / 2; if (!s.fill || s.text || w < 1.2 || w > 6.5 || !near(w, h, 0.8)) return true;
    const row = chars.filter(c => c.t.trim() && cy < c.y && cy > c.y - c.size * 0.75), next = row.filter(c => c.x0 > s.x1).sort((a, b) => a.x0 - b.x0)[0];
    if (!next || next.x0 - s.x1 > 30 || row.some(c => c.x1 > s.x0 - 12 && c.x0 < s.x0)) return true;
    chars.push({ t: '•', x0: s.x0, x1: s.x1, y: next.y, size: next.size, font: 'Arial', color: s.fill }); return false;
  });
  const sh = p.shapes.filter(s => area(s) < W * H * 0.8);
  const big = [];
  if (sh.length) for (const g of groups(Math.min(sh.length, 3000), (i, j) => { const a = sh[i], b = sh[j]; return a.x0 - 5 < b.x1 && b.x0 - 5 < a.x1 && a.y0 - 5 < b.y1 && b.y0 - 5 < a.y1; })) {
    const b = union(g.map(i => sh[i])), n = chars.filter(c => c.t.trim() && inside(b, mid(c), c.y - c.size * 0.3)).length;
    if (b.x1 - b.x0 < 5 || b.y1 - b.y0 < 5) continue;
    if (n > 2) { // a rounded bar behind words, or words drawn a second time as outlines
      const main = g.map(i => sh[i]).find(s => s.fill && area(s) > area(b) * 0.85), on = chars.filter(c => c.t.trim() && inside(b, mid(c), c.y - c.size * 0.3)), ink = on.reduce((t, c) => t + c.x1 - c.x0, 0), tall = median(on.map(c => c.size));
      if (main && g.length <= 3) { p.fills = [...p.fills, { ...b, color: main.fill }]; continue; }
      if (b.y1 - b.y0 < tall * 1.6 && ink > (b.x1 - b.x0) * 0.6) { on.forEach(c => { c.bold = true; }); continue; }
    }
    if (n > 60 && area(b) > W * H * 0.12) { res.notes.background = true; continue; }
    big.push({ kind: 'image', crop: true, x0: Math.max(0, b.x0 - 1), y0: Math.max(0, b.y0 - 1), x1: Math.min(W, b.x1 + 1), y1: Math.min(H, b.y1 + 1) });
  }
  // a drawing next to or on top of a picture is one picture with it
  for (const b of big) if (!images.some(i => over(i, b) > area(b) * 0.6)) { images.push(b); if (area(b) > 900) res.notes.drawing = true; chars = chars.filter(c => !inside(b, mid(c), c.y - c.size * 0.3)); }

  // tick boxes; squares glued together (ID number boxes) are a table
  const sq = p.squares || [], solo = sq.filter(a => !sq.some(b => b !== a && over({ x0: a.x0 - 1.5, y0: a.y0 - 1.5, x1: a.x1 + 1.5, y1: a.y1 + 1.5 }, b) > 0 && over(a, b) < area(a) * 0.5));
  const extra = sq.filter(a => !solo.includes(a)).flatMap(b => [['h', b.x0, b.x1, b.y0], ['h', b.x0, b.x1, b.y1], ['v', b.y0, b.y1, b.x0], ['v', b.y0, b.y1, b.x1]].map(([o, a, e, at]) => ({ o, a, b: e, at, w: b.w, color: b.color })));
  let segs = joinSegs([...p.segs, ...extra].filter(s => s.color !== 'FFFFFF'));
  const Hs = segs.filter(s => s.o === 'h'), Vs = segs.filter(s => s.o === 'v'), all = [...Hs, ...Vs];
  const tables = [], loose = [], fields = p.fields.slice();
  for (const g of groups(all.length, (i, j) => all[i].o !== all[j].o && (all[i].o === 'h' ? cross(all[i], all[j]) : cross(all[j], all[i])))) {
    const l = g.map(i => all[i]), b = segBox(l), w = b.x1 - b.x0, h = b.y1 - b.y0;
    if (l.length >= 3 && w < 17 && h < 17 && w > 4.5 && h > 4.5 && near(w, h, 3.5)) { square(b); continue; }
    const t = l.length > 1 ? grid(l) : null;
    if (!t) { loose.push(...l); continue; }
    if (t.cells.length === 1 && w > W * 0.75 && h > H * 0.75) { res.border = l[0]; continue; }
    // little boxes glued together in a row (ID number boxes) stay a table
    tables.push(t);
  }
  solo.forEach((b, i) => { if (!solo.slice(0, i).some(c => over(b, c) > area(b) * 0.5)) square(b); });
  function square(b) {
    if (fields.some(f => f.type === 'check' && over(f, b) > area(b) * 0.4)) return;
    const X = chars.filter(c => /^[xX✓✔✗✘☒•■]$/.test(c.t) && inside(b, mid(c), c.y - c.size * 0.35)), s = b.y1 - b.y0;
    chars = chars.filter(c => !X.includes(c));
    chars.push({ t: X.length || b.x ? '☒' : '☐', x0: b.x0, x1: b.x1, y: b.y1 - s * 0.12, size: s * 1.05, font: 'Segoe UI Symbol', color: '000000', box: true });
  }

  {
    const cells = tables.flatMap(t => t.cells), home = s => cells.filter(c => inside(c, (s.a + s.b) / 2, s.at, 1)).sort((a, b) => area(a) - area(b))[0] || 0, by = new Map();
    for (const s of loose) if (s.o === 'h') { const k = home(s); by.set(k, [...(by.get(k) || []), s]); }
    for (const l of by.values()) hOnly(l);
  }
  // tables that have lines under the rows but none between the columns
  function hOnly(set) {
    const under = s => { const l = chars.filter(c => c.t.trim() && s.at - c.y > -0.5 && s.at - c.y < c.size * 0.28 + 1.2 && mid(c) > s.a && mid(c) < s.b); return l.reduce((n, c) => n + c.x1 - c.x0, 0) > (s.b - s.a) * 0.6; };
    const h = set.filter(s => s.b - s.a > 22 && !under(s)), kinds = [];
    for (const s of h) { const k = kinds.find(k => near(k.a, s.a, 2.5) && near(k.b, s.b, 2.5)); if (k) k.l.push(s); else kinds.push({ a: s.a, b: s.b, l: [s] }); }
    const cols = kinds.filter(k => k.l.length >= 2).sort((a, b) => a.a - b.a);
    if (cols.length < 2 || cols.some((k, i) => i && k.a < cols[i - 1].b - 2)) return;
    const all = cols.flatMap(k => k.l), ats = cluster(all.map(s => s.at), 2.5), runs = [];
    for (const y of ats) { const r = runs[runs.length - 1]; if (r && y - r[r.length - 1] < 38) r.push(y); else runs.push([y]); }
    for (const ys of runs) {
      if (ys.length < 2) continue;
      const pitch = median(ys.slice(1).map((y, i) => y - ys[i])), use = cols.filter(k => k.l.filter(s => ys.some(y => near(y, s.at, 2.6))).length >= Math.min(2, ys.length));
      if (use.length < 2) continue;
      const Y = [ys[0] - Math.min(pitch, 22), ...ys], xs = [...use.map(k => k.a), use[use.length - 1].b], cells = [];
      for (let r = 0; r < ys.length; r++) use.forEach((k, c) => { const b = k.l.find(s => near(s.at, ys[r], 2.6)) || null, a = r ? k.l.find(s => near(s.at, ys[r - 1], 2.6)) || null : null; cells.push({ r, c, rs: 1, cs: 1, x0: xs[c], x1: xs[c + 1], y0: Y[r], y1: Y[r + 1], b: { top: a, bottom: b } }); });
      const full = cells.filter(c => chars.some(q => inside(c, mid(q), q.y - q.size * 0.3))).length;
      if (full < cells.length * 0.55) continue;
      for (const s of use.flatMap(k => k.l)) if (ys.some(y => near(y, s.at, 2.6))) loose.splice(loose.indexOf(s), 1);
      tables.push({ kind: 'table', xs, ys: Y, cells, x0: xs[0], x1: xs[xs.length - 1], y0: Y[0], y1: Y[Y.length - 1] });
    }
  }

  // coloured blocks
  let fills = p.fills.filter(f => area(f) < W * H * 0.9);
  if (p.fills.some(f => area(f) >= W * H * 0.9 && f.color !== 'FFFFFF')) res.notes.pageColour = true;
  const allCells = () => tables.flatMap(t => t.cells);
  let left = [];
  for (const f of fills) {
    if (near(f.x1 - f.x0, f.y1 - f.y0, 3) && f.x1 - f.x0 < 17 && f.x1 - f.x0 > 4.5 && f.color === 'FFFFFF') continue;
    let hit = false;
    for (const c of allCells()) if (over(f, c) > area(c) * 0.72) { c.shade = f.color; hit = true; }
    if (!hit && f.color !== 'FFFFFF') left.push(f);
  }
  // shading behind part of a line of text
  left = left.filter(f => {
    const on = chars.filter(c => inside(f, mid(c), c.y - c.size * 0.3, 0.5)); if (!on.length) return !allCells().some(c => inside(c, mid(f), (f.y0 + f.y1) / 2)) || area(f) > 400;
    const b = { x0: Math.min(...on.map(c => c.x0)), x1: Math.max(...on.map(c => c.x1)) }, s = median(on.map(c => c.size));
    const cell = allCells().find(c => inside(c, mid(f), (f.y0 + f.y1) / 2));
    if (f.y1 - f.y0 < s * 1.75 && (b.x1 - b.x0 > (f.x1 - f.x0) - 8 || cell)) { on.forEach(c => { c.shade = f.color; }); return false; }
    if (cell) { on.forEach(c => { c.shade = f.color; }); return false; }
    return true;
  });
  const merged = [];
  for (const f of left.sort((a, b) => a.y0 - b.y0)) {
    const m = merged.find(q => q.color === f.color && near(q.x0, f.x0, 1.5) && near(q.x1, f.x1, 1.5) && f.y0 <= q.y1 + 1.5);
    if (m) m.y1 = Math.max(m.y1, f.y1); else merged.push({ ...f });
  }
  const soft = [];
  for (const f of merged) soft.push({ o: 'h', a: f.x0, b: f.x1, at: f.y0, w: 0, soft: 1 }, { o: 'h', a: f.x0, b: f.x1, at: f.y1, w: 0, soft: 1 }, { o: 'v', a: f.y0, b: f.y1, at: f.x0, w: 0, soft: 1 }, { o: 'v', a: f.y0, b: f.y1, at: f.x1, w: 0, soft: 1 });
  const mix = [...soft, ...loose.splice(0)];
  for (const g of groups(mix.length, (i, j) => mix[i].o !== mix[j].o ? (mix[i].o === 'h' ? cross(mix[i], mix[j], 3) : cross(mix[j], mix[i], 3)) : near(mix[i].at, mix[j].at, 2) && mix[i].a < mix[j].b && mix[j].a < mix[i].b)) {
    const l = g.map(i => mix[i]), t = l.some(s => s.soft) ? grid(l) : null;
    if (!t) { loose.push(...l.filter(s => !s.soft)); continue; }
    for (const f of merged) for (const c of t.cells) if (over(f, c) > area(c) * 0.6) c.shade = f.color;
    // a thin coloured bar with nothing in it is a line
    if (t.cells.length === 1 && t.y1 - t.y0 < 7 && !chars.some(c => inside(t, mid(c), c.y - c.size * 0.3))) { loose.push({ o: 'h', a: t.x0, b: t.x1, at: (t.y0 + t.y1) / 2, w: t.y1 - t.y0, color: t.cells[0].shade || '000000' }); continue; }
    tables.push(t);
  }

  // links and form fields
  for (const l of p.links) for (const c of chars) if (inside(l, mid(c), c.y - c.size * 0.3)) c.link = l.url;
  for (const f of fields) {
    const h = f.y1 - f.y0, size = f.type === 'check' ? Math.min(h, 14) : f.size || Math.min(11, Math.max(7, h * 0.62));
    const hits = chars.filter(c => c.y > f.y0 + 1 && c.y <= f.y1 + 1.5 && (c.x1 < f.x0 + 2 || c.x0 > f.x1 - 2)).sort((a, b) => Math.min(Math.abs(a.x1 - f.x0), Math.abs(a.x0 - f.x1)) - Math.min(Math.abs(b.x1 - f.x0), Math.abs(b.x0 - f.x1)));
    const y = f.multi && h > size * 2.2 ? f.y0 + size * 1.2 : hits[0] && Math.min(Math.abs(hits[0].x1 - f.x0), Math.abs(hits[0].x0 - f.x1)) < 150 ? hits[0].y : f.y1 - Math.max(1.5, (h - size) / 2 + size * 0.15);
    if (f.type === 'check') chars = chars.filter(c => !((c.box || /[☐□❑☑☒]/.test(c.t)) && mid(c) > f.x0 - 3 && mid(c) < f.x1 + 3 && c.y - c.size * 0.35 > f.y0 - 3 && c.y - c.size * 0.35 < f.y1 + 3));
    chars.push({ t: '\u0001', field: f, x0: f.x0, x1: f.x1, y, size, font: 'Arial', color: '000000' });
    for (let i = loose.length - 1; i >= 0; i--) if (loose[i].o === 'h' && f.type !== 'check' && near(loose[i].at, f.y1, 4) && loose[i].a < f.x1 && loose[i].b > f.x0) { f.under = true; loose.splice(i, 1); }
  }

  // who lives in which cell
  const owner = (b, self) => { let best = null; for (const t of tables) if (t !== self) for (const c of t.cells) if (over(b, c) > area(b) * 0.85 && area(c) > area(b) && (!best || area(c) < area(best))) best = c; return best; };
  const at = (x, y) => { let best = null; for (const t of tables) if (inside(t, x, y)) for (const c of t.cells) if (inside(c, x, y) && (!best || area(c) < area(best))) best = c; return best; };
  const root = { ...page, chars: [], objs: [], rules: [] };
  for (const t of tables) for (const c of t.cells) Object.assign(c, { chars: [], objs: [], rules: [], cell: true });
  for (const q of segs0) {
    const c = at(mid(q), (q.y0 + q.y1) / 2); if (!c) continue;
    const up = q.turned.filter(z => z.dir === 'up').length >= q.turned.length / 2, h = c.y1 - c.y0, w = c.x1 - c.x0;
    c.turn = up ? 'btLr' : 'tbRl'; const own = chars.filter(z => inside(c, mid(z), z.y - z.size * 0.3)); if (own.filter(z => z.t.trim()).length >= q.turned.length) { delete c.turn; continue; } chars = chars.filter(z => !own.includes(z));
    c.vert = { x0: 0, x1: h, y0: 0, y1: w, cell: true, objs: [], rules: [], chars: [...q.turned.map(z => up ? { ...z, x0: c.y1 - z.y0, x1: c.y1 - z.y1, y: z.x0 - c.x0 } : { ...z, x0: z.y0 - c.y0, x1: z.y1 - c.y0, y: c.x1 - z.x0 }),
      ...own.map(z => { const cx = mid(z), cy = z.y - z.size * 0.35; return up ? { ...z, x0: c.y1 - cy - 4, x1: c.y1 - cy + 4, y: cx - c.x0 + z.size * 0.35 } : { ...z, x0: cy - c.y0 - 4, x1: cy - c.y0 + 4, y: c.x1 - cx + z.size * 0.35 }; })] };
  }
  for (const c of chars) (at(mid(c), c.y - c.size * 0.3) || root).chars.push(c);
  for (const t of tables) (t.parent = owner(t, t) || root).objs.push(t);
  for (const i of images) (owner(i) || root).objs.push(i);
  for (const s of loose) if (s.o === 'h') (at((s.a + s.b) / 2, s.at) || root).rules.push(s);
  res.root = root; res.tables = tables;
  return res;
}

// ---------- text ----------
const LABEL = /^([•▪■●➢✓❖❑→➔◦○‣·–\-*]|o|\(?[a-zA-Z0-9]{1,3}[.)]|\(?[ivx]{1,4}[.)]|\d+(\.\d+)+\.?)$/;
const BULLET = /^([•▪■●➢✓❖❑→➔◦○‣·]|o)$/;

function toLines(chars) {
  const lines = [];
  for (const c of [...chars].sort((a, b) => b.size - a.size || a.y - b.y)) {
    let best = null;
    for (const l of lines) { const d = Math.abs(l.y - c.y); if (d < 0.42 * Math.max(l.size, c.field ? 0 : c.size) && (!best || d < Math.abs(best.y - c.y))) best = l; }
    if (best) { best.c.push(c); if (c.t.trim() && !c.box && near(c.size, best.size, 0.6)) best.ys.push(c.y); } else lines.push({ y: c.y, size: c.size, c: [c], ys: [c.y] });
  }
  for (const l of lines) l.y = median(l.ys);
  return lines.filter(l => l.c.some(c => c.t.trim())).sort((a, b) => a.y - b.y);
}
// how many lines end in a typed space: then a line that does not may have been cut inside a word
let ends = 0; export const fresh = () => { ends = 0; };
function toSegs(line) {
  const cs = line.c.sort((a, b) => a.x0 - b.x0 || a.x1 - b.x1), out = [];
  let cur = null, prev = null, sp = 0;
  // letters set wide apart, as in "W O R K"
  const ink0 = cs.filter(c => c.t.trim() && !c.field && !c.word && !c.box), g0 = [];
  for (let i = 1; i < cs.length; i++) if (cs[i].t.trim() && cs[i - 1].t.trim() && !cs[i].word && !cs[i].field && !cs[i - 1].field) g0.push(cs[i].x0 - cs[i - 1].x1);
  const track = ink0.length > 5 && g0.length > 4 && Math.abs(median(g0)) > 0.02 && median(g0) > -line.size * 0.12 && median(g0) < line.size * 0.8 ? median(g0) : 0;
  if (track) for (const c of ink0) { c.x1 += track; c.track = track; }
  for (const c of cs) {
    if (!c.t.trim()) { sp++; continue; }
    if (prev && c.t === prev.t && !c.field && near(c.x0, prev.x0, Math.min(1, c.size * 0.12)) && near(c.y, prev.y, 1)) { prev.bold = prev.bold || c.x0 !== prev.x0; continue; }
    const gap = prev ? c.x0 - prev.x1 : 0, s = Math.max(6, Math.min(c.size, prev ? prev.size : c.size));
    const wide = c.field || (prev && prev.field) ? 26 : s * (sp === 1 && !c.word ? 2.1 : 1.55);
    if (!cur || gap > wide) { cur = { x0: c.x0, x1: c.x1, y: line.y, size: line.size, c: [] }; out.push(cur); }
    else if (sp || c.word || gap > s * 0.17) cur.c.push({ ...prev, t: ' '.repeat(Math.max(1, Math.min(6, sp))), field: null, pageNo: null, x0: prev.x1, x1: c.x0, u: prev.u && c.u, link: prev.link === c.link ? c.link : null, shade: prev.shade === c.shade ? c.shade : null });
    cur.c.push(c); cur.x1 = Math.max(cur.x1, c.x1); prev = c; sp = 0;
  }
  if (sp || prev?.spaced) ends++; if (out.length) out[out.length - 1].endSpace = sp > 0 || !!prev?.spaced;
  for (const g of out) {
    const ink = g.c.filter(c => c.t.trim() && !c.box); g.size = median((ink.length ? ink : g.c).map(c => c.size)); g.text = g.c.map(c => c.t).join('');
    g.bold = ink.length > 0 && ink.every(c => c.bold); g.font = ink[0]?.font || 'Arial'; g.color = ink[0]?.color;
    for (const c of g.c) if (!c.box && !c.field && c.size < g.size * 0.8 && c.t.trim()) c.va = c.y < g.y - g.size * 0.12 ? 'superscript' : c.y > g.y + g.size * 0.05 ? 'subscript' : null;
  }
  return out;
}

// Dots that lead the eye to a page number become a dotted tab.
function dots(segs) {
  const out = [];
  for (const g of segs) {
    const m = /^(.*?)\s*((?:\.\s?){5,}|…{2,})\s*(.*)$/.exec(g.text);
    if (!m || g.c.some(c => c.field)) { out.push(g); continue; }
    const a = m[1].length, b = g.text.length - m[3].length;
    const cut = (i, j) => { const c = g.c.slice(i, j); return c.length ? { ...g, c, text: c.map(q => q.t).join(''), x0: c[0].x0, x1: c[c.length - 1].x1 } : null; };
    const l = cut(0, a), r = cut(b, g.c.length);
    if (l) out.push(l);
    if (r) out.push({ ...r, lead: true }); else out.push(g.text === m[2] && !l ? g : { ...g, c: [], text: '', x0: g.x1, x1: g.x1, lead: true });
    if (!l && !r) { out.length = 0; out.push(...segs); return out; }
  }
  return out;
}

export function layout(reg, frame) {
  const R = frame; // {x0,x1} text edges
  // underlines, blanks to write on, rules
  const lines = toLines(reg.chars), objs = [...reg.objs];
  for (const s of reg.rules) {
    const l = lines.find(l => s.at - l.y > -0.5 && s.at - l.y < l.size * 0.28 + 1.2 && l.c.some(c => c.t.trim() && c.x0 < s.b - 1 && c.x1 > s.a + 1));
    const cover = l ? l.c.filter(c => mid(c) > s.a - 0.5 && mid(c) < s.b + 0.5) : [];
    const tw = cover.filter(c => c.t.trim()).reduce((n, c) => n + c.x1 - c.x0, 0);
    if (l && tw > (s.b - s.a) * 0.55) { cover.forEach(c => { c.u = true; }); continue; }
    const beside = lines.find(l => s.at - l.y > -l.size * 0.4 && s.at - l.y < l.size * 0.5 && !l.c.some(c => c.t.trim() && mid(c) > s.a && mid(c) < s.b));
    if (s.b - s.a > (R.x1 - R.x0) * 0.7 || (!beside && s.w > 1.2)) { objs.push({ kind: 'rule', x0: s.a, x1: s.b, y0: s.at - s.w / 2, y1: s.at + s.w / 2, w: s.w, color: s.color }); continue; }
    const size = beside ? beside.size : 10, y = beside ? beside.y : s.at - 1, n = Math.max(1, Math.round((s.b - s.a) / (size * 0.556)));
    const c = { t: '_'.repeat(n), x0: s.a, x1: s.b, y, size, font: beside?.c[0].font || 'Arial', color: '000000' };
    if (beside) beside.c.push(c); else { const e = lines.find(q => q.blank && near(q.y, y, 2)); if (e) e.c.push(c); else lines.push({ y, size, c: [c], ys: [y], blank: true }); }
  }
  const rows = lines.sort((a, b) => a.y - b.y).map(l => ({ y: l.y, size: l.size, segs: dots(toSegs(l)) })).filter(r => r.segs.length);
  for (const r of rows) { r.x0 = r.segs[0].x0; r.x1 = Math.max(...r.segs.map(s => s.x1)); r.size = Math.max(...r.segs.map(s => s.size)); r.y0 = r.y - r.size * 0.9; r.y1 = r.y + r.size * 0.25; }

  // pictures beside or behind text float; the rest stand in line
  const blocks = [], floats = [];
  const solid = [];
  for (const o of objs) {
    if (o.kind === 'image') {
      const v = rows.filter(r => r.y0 < o.y1 - 2 && r.y1 > o.y0 + 2), ob = objs.filter(q => q !== o && q.y0 < o.y1 - 3 && q.y1 > o.y0 + 3);
      if (v.length || ob.length || o.pinned) { o.behind = v.some(r => r.segs.some(s => s.x0 < o.x1 - 3 && s.x1 > o.x0 + 3)) || ob.some(q => q.kind === 'table' && over(o, q) > 0) || !!o.pinned; floats.push(o); continue; }
    }
    solid.push(o);
  }
  // things standing side by side with a table
  const bands = [];
  const items = [...solid.map(o => ({ o, x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1 })), ...rows.map(r => ({ r, x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 }))].sort((a, b) => a.y0 - b.y0);
  for (const it of items) {
    const b = bands[bands.length - 1];
    if (b && b.solid && it.y0 < b.y1 - 2.5) { b.items.push(it); b.y1 = Math.max(b.y1, it.y1); }
    else if (b && it.o && it.o.kind === 'table' && it.y0 < b.y1 - 2.5) { b.items.push(it); b.solid = true; b.y1 = Math.max(b.y1, it.y1); }
    else bands.push({ y0: it.y0, y1: it.y1, items: [it], solid: !!it.o && it.o.kind === 'table' });
  }
  let run = [];
  const flush = () => { if (run.length) blocks.push(...text(run, R)); run = []; };
  for (const b of bands) {
    if (b.items.length === 1) { const it = b.items[0]; if (it.r) run.push(it.r); else { flush(); blocks.push(it.o.kind === 'table' ? table(it.o) : solidBlock(it.o, R)); } continue; }
    flush();
    const parts = b.items.flatMap(i => i.o ? [i] : i.r.segs.map(s => ({ s, x0: s.x0, x1: s.x1, y0: i.y0, y1: i.y1 }))).sort((p, q) => p.x0 - q.x0), cols = [];
    for (const q of parts) { const c = cols[cols.length - 1]; if (c && q.x0 < c.x1 + 3) { c.l.push(q); c.x1 = Math.max(c.x1, q.x1); } else cols.push({ x0: q.x0, x1: q.x1, l: [q] }); }
    if (cols.length > 1) {
      const e = cols.map((c, i) => i ? c.x0 : Math.min(R.x0, c.x0)); e.push(Math.max(R.x1, cols[cols.length - 1].x1));
      blocks.push({ kind: 'table', bare: true, xs: e, ys: [b.y0, b.y1], x0: e[0], x1: e[e.length - 1], y0: b.y0, y1: b.y1, cells: cols.map((c, i) => {
        const sub = { x0: e[i], x1: e[i + 1], y0: b.y0, y1: b.y1, r: 0, c: i, rs: 1, cs: 1, b: {}, cell: true, chars: c.l.flatMap(q => q.s ? q.s.c : []), objs: c.l.filter(q => q.o).map(q => q.o), rules: [] };
        return done(sub, { x0: e[i], x1: e[i + 1] });
      }) });
    } else for (const it of b.items) { if (it.r) blocks.push(...text([it.r], R)); else blocks.push(it.o.kind === 'table' ? table(it.o) : solidBlock(it.o, R)); }
  }
  flush();
  blocks.sort((a, b) => a.y0 - b.y0);
  return { blocks, floats };
}
function solidBlock(o, R) {
  const l = o.x0 - R.x0, r = R.x1 - o.x1;
  return { ...o, align: near(l, r, 6) && l > 6 ? 'center' : r < 4 && l > 20 ? 'right' : 'left', left: Math.max(0, l) };
}
function done(c, frame) {
  const l = layout(c, frame);
  c.blocks = l.blocks; c.floats = l.floats; c.frame = frame;
  return c;
}
function table(t) {
  for (const c of t.cells) {
    const w = c.x1 - c.x0, pad = Math.min(5.4, w * 0.12), xs = c.chars.filter(q => q.t.trim()).map(q => q.x0), l = xs.length ? Math.min(...xs) - c.x0 : 9;
    c.pad = Math.max(0, Math.min(l, pad));
    if (c.vert) { done(c.vert, { x0: 3, x1: c.vert.x1 - 3, cx: c.vert.x1 / 2, cell: true }); c.blocks = c.vert.blocks; c.floats = []; c.frame = c.vert.frame; continue; }
    done(c, { x0: c.x0 + c.pad, x1: c.x1 - Math.min(3, w * 0.06), cx: mid(c), cell: true });
  }
  // rows and columns nobody uses separately fall away
  return t;
}

const first = (g, skip) => { let w = 0, on = false; for (const c of g.c) { if (!c.t.trim()) { if (on) break; continue; } on = true; w += c.x1 - c.x0; if (c.word) break; } return w; };

function text(rows, R) {
  // look for columns: neighbouring rows that share an open strip
  const out = []; let i = 0, plain = [];
  const flush = () => { if (plain.length) out.push(...paras(plain, R)); plain = []; };
  while (i < rows.length) {
    const r = rows[i];
    const label = r.segs.length === 2 && LABEL.test(r.segs[0].text.trim()) && r.segs[1].x0 - r.segs[0].x1 < 60;
    if (r.segs.length > 1 && !label && !r.segs.some(s => s.lead)) {
      let gaps = r.segs.slice(1).map((s, k) => [r.segs[k].x1, s.x0]), j = i + 1;
      while (j < rows.length && rows[j].y - rows[j - 1].y < Math.max(rows[j].size, rows[j - 1].size) * 2.6) {
        if (rows[j].segs.some(s => s.lead)) break;
        const n = gaps.map(g => { let [a, b] = g; for (const s of rows[j].segs) { if (s.x1 <= a || s.x0 >= b) continue; if (s.x0 <= a && s.x1 >= b) return null; if (s.x0 <= a) a = Math.max(a, s.x1); else b = Math.min(b, s.x0); } return b - a > 6 ? [a, b] : null; }).filter(Boolean);
        if (!n.length || (n.length < gaps.length && j - i >= 3 && gaps.length > 1 && n.length < gaps.length / 2)) break;
        gaps = n; j++;
      }
      while (j > i + 1 && rows[j - 1].segs.length === 1 && rows[j - 1].x0 < gaps[0][0] && rows[j - 1].size > rows[j - 2].size + 0.8) j--;
      const set = rows.slice(i, j), edges = [Math.min(R.x0, ...set.map(q => q.x0)), ...gaps.map(g => Math.max(g[0] + 2, g[1] - 4)), Math.max(R.x1, ...set.map(q => q.x1))];
      const col = s => { let k = 0; while (k < gaps.length && mid(s) > (gaps[k][0] + gaps[k][1]) / 2) k++; return k; };
      const per = edges.slice(1).map(() => []); set.forEach((q, n) => q.segs.forEach(s => per[col(s)].push({ ...s, n })));
      const fullRows = set.filter(q => new Set(q.segs.map(col)).size === per.length).length;
      if (set.length >= 3 && per.filter(p => p.length).length > 1) {
        flush();
        const prose = per.filter((p, k) => p.length > 2 && median(p.map(s => s.x1 - s.x0)) > (edges[k + 1] - edges[k]) * 0.72 && edges[k + 1] - edges[k] > 120).length;
        const aligned = fullRows >= set.length * 0.7 && prose < 2;
        const groupsOf = aligned ? set.map(q => [q]) : [set];
        const y0 = set[0].y0, ys = [y0]; groupsOf.forEach((g, n) => ys.push(n < groupsOf.length - 1 ? groupsOf[n + 1][0].y0 : set[set.length - 1].y1));
        const cells = [];
        groupsOf.forEach((g, n) => edges.slice(1).forEach((_, k) => {
          const cs = g.flatMap(q => q.segs.filter(s => col(s) === k).flatMap(s => s.c));
          const c = { r: n, c: k, rs: 1, cs: 1, x0: edges[k], x1: edges[k + 1], y0: ys[n], y1: ys[n + 1], b: {}, cell: true, chars: cs, objs: [], rules: [], pad: 0 };
          cells.push(done(c, { x0: k ? edges[k] + (Math.min(...per[k].map(s => s.x0), edges[k + 1]) - edges[k]) * 0 : edges[k], x1: k < per.length - 1 ? gaps[k][1] - 4 : edges[k + 1] }));
        }));
        out.push({ kind: 'table', bare: true, xs: edges, ys, x0: edges[0], x1: edges[edges.length - 1], y0, y1: ys[ys.length - 1], cells });
        i = j; continue;
      }
    }
    plain.push(r); i++;
  }
  flush();
  return out;
}

function paras(rows, R) {
  const out = []; let p = null;
  const wide = R.x1 - R.x0, cx = R.cx ?? (R.x0 + R.x1) / 2;
  for (const r of rows) {
    let segs = r.segs, label = null;
    if (segs.length >= 2 && LABEL.test(segs[0].text.trim()) && segs[1].x0 - segs[0].x1 < 60) { label = segs[0]; segs = segs.slice(1); }
    else { // a bullet or number followed by a small gap
      const c = segs[0].c, k = c.findIndex(q => !q.t.trim());
      if (k > 0 && k < 7 && LABEL.test(c.slice(0, k).map(q => q.t).join('')) && (BULLET.test(c[0].t) && c[0].t !== 'o' || c[k].x1 - c[k].x0 > r.size * 0.45)) {
        const rest = c.slice(k + 1); if (rest.length) { label = { ...segs[0], c: c.slice(0, k), text: c.slice(0, k).map(q => q.t).join(''), x1: c[k].x0 }; segs = [{ ...segs[0], c: rest, x0: rest[0].x0, text: rest.map(q => q.t).join('') }, ...segs.slice(1)]; }
      }
    }
    const x0 = segs[0].x0, x1 = segs[segs.length - 1].x1, l = x0 - R.x0, rt = R.x1 - x1;
    const centred = !label && near((x0 + x1) / 2, cx, R.cell ? 2.2 : 3.5) && l > (R.cell ? 4 : 12);
    const right = !label && !centred && rt < 3 && l > wide * 0.25;
    const g = { row: r, segs, label, x0, x1, y: r.y, size: r.size, bold: segs.every(s => s.bold), centred, right };
    let join = false;
    if (p && !label && segs.length === 1 && !p.tabbed) {
      const q = p.l[p.l.length - 1], pitch = g.y - q.y;
      join = pitch < (p.pitch ? p.pitch * 1.12 + 0.6 : Math.max(g.size, q.size) * 1.85) && pitch > g.size * 0.8 && near(g.size, q.size, 0.7) && (g.bold === q.bold || !p.allBold && !g.bold) && !q.segs[0].c.some(c => c.field) && !segs[0].c.some(c => c.field);
      const room = (p.centred ? wide - (q.x1 - q.x0) : (p.maxR || R.x1) - q.x1) - g.size * 0.28;
      if (join && first(segs[0]) < room) join = false;
      if (join && p.centred) join = near((x0 + x1) / 2, cx, 4) || near((x0 + x1) / 2, (q.x0 + q.x1) / 2, 3);
      else if (join && !p.centred) join = p.l.length > 1 || p.label ? near(x0, p.label && p.l.length === 1 ? p.l[0].x0 : p.body, 3.5) || (p.label && p.l.length === 1 && x0 <= p.l[0].x0 + 2) : x0 < p.l[0].x0 + 3.5 || near(x0, p.l[0].x0, 3.5) || x0 < p.l[0].x0 + 45;
      if (join && /^_+$/.test(q.segs[0].text)) join = false;
    }
    if (join) { p.pitch = p.l.length > 1 ? p.pitch : g.y - p.l[0].y; p.l.push(g); if (p.l.length === 2) p.body = x0; if (!centred) p.centred = false; continue; }
    p = { l: [g], label, centred, right, body: x0, allBold: g.bold, tabbed: segs.length > 1 };
    out.push(p);
  }
  // right edge of the text in this block, for "justified"
  return out.map(p => {
    const L = p.l, n = L.length, size = median(L.map(g => g.size)), font = L[0].segs[0].font, H = lineH(font, size);
    const pitch = n > 1 ? (L[n - 1].y - L[0].y) / (n - 1) : H;
    let align = p.centred ? 'center' : p.right ? 'right' : 'left';
    if (n > 1 && align === 'center' && L.every(g => near(g.x0, L[0].x0, 1.5))) align = 'left';
    if (n > 1 && align !== 'center') { const e = L.slice(0, -1).map(g => g.x1), m = Math.max(...e); if (e.every(x => near(x, m, 1.6)) && m > R.x1 - Math.max(12, wide * 0.12) && (n > 2 || L[0].segs[0].c.filter(c => c.t === ' ').some(c => c.x1 - c.x0 > size * 0.32))) align = 'both'; else if (align === 'right' && !L.every(g => near(g.x1, L[0].x1, 1.6))) align = 'left'; }
    const chars = [];
    L.forEach((g, i) => {
      g.segs.forEach((s, k) => { if (k) chars.push({ tab: true }); chars.push(...s.c); });
      if (i < n - 1) { const last = chars[chars.length - 1]; const cut = R.cell && ends > 15 && !g.segs.at(-1).endSpace && /[a-z]$/.test(g.segs.at(-1).text) && /^[a-z]/.test(L[i + 1].segs[0].text) && wide - (g.x1 - g.x0) < size + 2;
        if (last && !cut && !(last.t === '-' && /^[a-z]/.test(L[i + 1].segs[0].text))) chars.push({ ...last, t: ' ', field: null, pageNo: null, u: last.u && L[i + 1].segs[0].c[0].u }); }
    });
    const tr = chars.filter(c => c.t && c.t.trim() && !c.field).map(c => c.track || 0), tm = tr.length > 5 ? Math.round(median(tr) * 20) / 20 : 0;
    const spread = tr.length && tm > size * 0.07; for (const c of chars) if (c.t) c.track = spread ? c.track : Math.abs(tm) >= 0.05 ? tm : 0;
    const tabs = p.tabbed ? L[0].segs.slice(1).map(s => ({ x: near(s.x1, R.x1, 3) || s.lead ? Math.min(s.x1, R.x1) : s.x0, right: near(s.x1, R.x1, 3) || s.lead, lead: s.lead })) : [];
    const body = p.label ? (n > 1 ? L[1].x0 : L[0].x0) : n > 1 ? median(L.slice(1).map(g => g.x0)) : L[0].x0;
    const asc = pitch - H * DESC;
    return { kind: 'p', y0: L[0].y - (n > 1 ? asc : H * (1 - DESC)), y1: L[n - 1].y + H * DESC, H: n * pitch, mult: n > 1 ? pitch / H : 1, chars, align, size, font, bold: p.allBold, n, label: p.label && p.label.c, labelText: p.label && p.label.text.trim(), bullet: p.label && BULLET.test(p.label.text.trim()),
      left: align === 'center' ? 0 : body - R.x0, firstX: (p.label ? p.label.x0 : L[0].x0) - R.x0, textX: L[0].x0 - R.x0, tabs: tabs.map(t => ({ ...t, x: t.x - R.x0 })), rightInd: n === 1 && align === 'left' && L[0].x1 > R.x1 - 14 ? (R.cell ? -2.5 : -14) : 0, tight: R.cell && L.some(g => g.x1 - g.x0 > wide - 1.5), text: L.map(g => g.segs.map(s => s.text).join(' ')).join(' ') };
  });
}
