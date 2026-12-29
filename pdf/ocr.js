// Reading scanned pages. The reading engine (Tesseract) runs inside this browser too.
const near = (a, b, t) => Math.abs(a - b) <= t;
export const files = { base: new URL('.', import.meta.url).href, options: null, engine: null };
let engine = null, engineLang = '', tell = null;

async function reader(lang) {
  if (engine && engineLang === lang) return engine;
  if (engine) { await engine.terminate(); engine = null; }
  if (!globalThis.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = files.engine ? files.engine() : files.base + 'lib/ocr/tesseract.min.js'; s.onload = ok; s.onerror = () => no(new Error('The part that reads scans could not be loaded.')); document.head.append(s); });
  engine = await globalThis.Tesseract.createWorker(lang.split('+'), 1, files.options || { workerPath: files.base + 'lib/ocr/worker.min.js', corePath: files.base + 'lib/ocr', langPath: files.base + 'lib/ocr', workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text' && tell) tell(m.progress); } });
  engineLang = lang;
  return engine;
}
export async function stop() { if (engine) await engine.terminate(); engine = null; }

// How far is the page tilted? Tries small angles on a small copy and keeps the one with the sharpest text rows.
function tilt(c) {
  const k = Math.min(1, 1400 / Math.max(c.width, c.height)), s = document.createElement('canvas'); s.width = Math.round(c.width * k); s.height = Math.round(c.height * k);
  const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, s.width, s.height);
  const { b } = ink(s), P = [], mx = s.width * 0.04, my = s.height * 0.03;
  for (let y = my | 0; y < s.height - my; y++) for (let x = mx | 0; x < s.width - mx; x++) if (b[y * s.width + x]) P.push([x, y]);
  if (P.length < 200) return 0;
  const step = Math.ceil(P.length / 60000);
  const score = deg => { const t = Math.tan(deg * Math.PI / 180), h = new Float64Array(s.height * 2); for (let i = 0; i < P.length; i += step) h[Math.round(P[i][1] - P[i][0] * t + s.height / 2)]++; let e = 0; for (let i = 1; i < h.length; i++) e += (h[i] - h[i - 1]) ** 2; return e; };
  let best = 0, top = score(0) * 1.03;
  for (let a = -5; a <= 5; a += 0.25) { const v = score(a); if (v > top) { top = v; best = a; } }
  if (best) for (let a = best - 0.2; a <= best + 0.2; a += 0.05) { const v = score(a); if (v > top) { top = v; best = a; } }
  return Math.abs(best) < 0.12 ? 0 : best;
}
// A grey, speckled or unevenly lit page: even out the background and soften the speckle.
function tidy(c) {
  const w = c.width, h = c.height, o = document.createElement('canvas'); o.width = w; o.height = h;
  const g = o.getContext('2d', { willReadFrequently: true }); g.filter = 'grayscale(1) blur(1.6px)'; g.drawImage(c, 0, 0); g.filter = 'none';
  const m = document.createElement('canvas'), q = 24; m.width = Math.ceil(w / q); m.height = Math.ceil(h / q);
  const im = g.getImageData(0, 0, w, h), d = im.data, bg = new Float32Array(m.width * m.height), hist = new Uint32Array(256);
  for (let by = 0; by < m.height; by++) for (let bx = 0; bx < m.width; bx++) { hist.fill(0); let n = 0; for (let y = Math.max(0, by * q - q); y < Math.min(h, by * q + 2 * q); y += 3) for (let x = Math.max(0, bx * q - q); x < Math.min(w, bx * q + 2 * q); x += 3) { hist[d[(y * w + x) * 4]]++; n++; } let t = 0, v = 255; while (v > 0 && t < n * 0.3) t += hist[v--]; bg[by * m.width + bx] = Math.max(60, v); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = Math.max(0, Math.min(m.width - 1.001, x / q - 0.5)), fy = Math.max(0, Math.min(m.height - 1.001, y / q - 0.5)), ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, j = iy * m.width + ix, r = Math.min(ix + 1, m.width - 1) - ix, dn = (Math.min(iy + 1, m.height - 1) - iy) * m.width;
    const v = (bg[j] * (1 - ax) + bg[j + r] * ax) * (1 - ay) + (bg[j + dn] * (1 - ax) + bg[j + dn + r] * ax) * ay, i = (y * w + x) * 4, t = Math.max(0, Math.min(255, (d[i] / v - 0.35) / 0.55 * 255)); d[i] = d[i + 1] = d[i + 2] = t;
  }
  g.putImageData(im, 0, 0); return o;
}
function turn(c, deg) {
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
  const g = o.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height);
  g.translate(o.width / 2, o.height / 2); g.rotate(-deg * Math.PI / 180); g.drawImage(c, -c.width / 2, -c.height / 2);
  return o;
}

// Black or white, pixel by pixel, compared with the brightness around it.
function ink(c) {
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10;
  const hist = new Uint32Array(256); for (let i = 0; i < g.length; i += 3) hist[g[i]]++;
  let sum = 0, n = 0; for (let i = 0; i < 256; i++) { sum += i * hist[i]; n += hist[i]; }
  let sb = 0, nb = 0, best = 0, th = 128; for (let i = 0; i < 256; i++) { nb += hist[i]; if (!nb || nb === n) continue; sb += i * hist[i]; const v = nb * (n - nb) * (sb / nb - (sum - sb) / (n - nb)) ** 2; if (v > best) { best = v; th = i; } }
  th = Math.min(200, Math.max(90, th));
  const b = new Uint8Array(w * h); for (let j = 0; j < g.length; j++) b[j] = g[j] <= th ? 1 : 0;
  return { b, w, h };
}

// Straight printed lines.
function rules({ b, w, h }, k) {
  const out = [], find = (o, W, H, at) => {
    const min = 26 * k, gap = 4, runs = [];
    for (let y = 0; y < H; y++) {
      let s = -1, last = -1, n = 0;
      const end = () => { if (s >= 0 && last - s >= min && n > (last - s) * 0.86) runs.push([y, s, last]); s = -1; n = 0; };
      for (let x = 0; x < W; x++) if (at(x, y)) { if (s < 0) s = x; else if (x - last > gap) { end(); s = x; } last = x; n++; }
      end();
    }
    const l = [];
    for (const [y, s, e] of runs) { const m = l.findLast(q => y - q.y1 <= 3 && s <= q.e + 6 && e >= q.s - 6); if (m) { m.y1 = y; m.s = Math.min(m.s, s); m.e = Math.max(m.e, e); m.sum += e - s; } else l.push({ y0: y, y1: y, s, e, sum: e - s }); }
    for (const q of l) { const t = Math.min(q.y1 - q.y0 + 1, Math.max(1, Math.round(q.sum / (q.e - q.s)))); if (q.y1 - q.y0 < 2.4 * k + (q.e - q.s) * 0.012 && t < 4 * k) out.push({ o, a: q.s / k, b: q.e / k, at: (q.y0 + q.y1) / 2 / k, w: Math.max(0.5, Math.min(2.5, t / k)), color: '000000', px: [q.y0, q.y1, q.s, q.e] }); }
  };
  find('h', w, h, (x, y) => b[y * w + x]); find('v', h, w, (x, y) => b[x * w + y]);
  return out;
}

// Tick boxes: small, square, with ink along all four sides.
function tickBoxes({ b, w, h }, k) {
  const W = w >> 1, H = h >> 1, m = new Uint8Array(W * H), out = [], st = new Int32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * 2 * w + x * 2; m[y * W + x] = b[j] | b[j + 1] | b[j + w] | b[j + w + 1]; }
  const lo = 6.5 * k / 2, hi = 17 * k / 2;
  for (let i = 0; i < m.length; i++) {
    if (m[i] !== 1) continue;
    let n = 0, top = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; st[top++] = i; m[i] = 2;
    while (top) { const c = st[--top], x = c % W, y = c / W | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W, x ? c - W - 1 : -1, x < W - 1 ? c - W + 1 : -1, x ? c + W - 1 : -1, x < W - 1 ? c + W + 1 : -1]) if (j >= 0 && j < m.length && m[j] === 1) { m[j] = 2; st[top++] = j; } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw < lo || bh < lo || bw > hi || bh > hi || bw / bh > 1.25 || bh / bw > 1.25) continue;
    const t = Math.max(2, Math.round(bw * 0.14)), hit = (len, f) => { let q = 0; for (let a = 0; a < len; a++) for (let d = 0; d < t; d++) if (f(a, d)) { q++; break; } return q / len; }, at = (x, y) => m[y * W + x];
    if (Math.min(hit(bw, (a, d) => at(x0 + a, y0 + d)), hit(bw, (a, d) => at(x0 + a, y1 - d)), hit(bh, (a, d) => at(x0 + d, y0 + a)), hit(bh, (a, d) => at(x1 - d, y0 + a))) < 0.86) continue;
    let inn = 0, tot = 0; for (let y = y0 + t + 1; y < y1 - t; y++) for (let x = x0 + t + 1; x < x1 - t; x++) { tot++; if (at(x, y)) inn++; }
    if (inn / tot > 0.95) continue;
    out.push({ x0: x0 * 2 / k, y0: y0 * 2 / k, x1: (x1 + 1) * 2 / k, y1: (y1 + 1) * 2 / k, w: 0.75, color: '000000', x: inn / tot > 0.08 });
  }
  return out;
}

const cut = (c, x0, y0, x1, y1) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(x1 - x0)); o.height = Math.max(1, Math.round(y1 - y0)); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o; };
const jpeg = c => new Promise(ok => c.toBlob(async b => ok({ bytes: new Uint8Array(await b.arrayBuffer()), ext: 'jpeg' }), 'image/jpeg', 0.85));

export async function ocr(draw, x, opt = {}) {
  tell = opt.tell; const lang = opt.lang === 'afr' ? 'afr+eng' : opt.lang === 'eng' ? 'eng' : 'eng+afr', r = await reader(lang);
  let canvas = await draw(0), side = 0, data;
  // table lines confuse the reader, so it gets a copy without them
  const bare = c => {
    const o = document.createElement('canvas'), k = c.width / (side % 180 ? x.H : x.W); o.width = c.width; o.height = c.height; const g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0);
    const l = rules(ink(c), k); if (l.length < 3) return c;
    const bg = [...g.getImageData(0, 0, o.width, 40).data].filter((_, i) => i % 4 < 3 && i % 41 === 0).sort((a, b) => a - b), v = bg[bg.length >> 1] ?? 255; g.fillStyle = `rgb(${v},${v},${v})`;
    for (const { o: d, px: [p, q, a, e] } of l) d === 'h' ? g.fillRect(a - 1, p - 1, e - a + 2, q - p + 3) : g.fillRect(p - 1, a - 1, q - p + 3, e - a + 2);
    return o;
  };
  const read = async c => (await r.recognize(bare(c), {}, { blocks: true, text: false })).data;
  const words = d => (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words.map(w => ({ ...w, line: l })))));
  const quality = d => { const w = words(d).filter(q => /[A-Za-z]{3}/.test(q.text)); return w.length ? w.reduce((s, q) => s + q.confidence, 0) / w.length * Math.min(1, w.length / 12) : 0; };
  const straight = c => { const a = tilt(c); return a ? turn(c, a) : c; };
  canvas = straight(canvas); data = await read(canvas);
  if (quality(data) < 45) for (const a of [90, 270, 180]) { const c = straight(await draw(a)), d = await read(c); if (quality(d) > quality(data) + 12) { data = d; canvas = c; side = a; if (quality(d) > 70) break; } }
  if (quality(data) < 80) { const c = tidy(canvas), c2 = straight(c), d = await read(c2); if (quality(d) > quality(data)) { data = d; canvas = c2; } }
  const W = side % 180 ? x.H : x.W, H = side % 180 ? x.W : x.H, k = canvas.width / W;
  const I = ink(canvas), lines = rules(I, k), all = words(data);
  const out = { W, H, chars: [], segs: [], fills: [], images: [], shapes: [], fields: [], links: [], squares: [], turnedChars: [], bg: null, turned: 0, hidden: 0, unread: 0, gradients: 0 };

  { const c = { ...I, b: I.b.slice() }; for (const { o, px: [p, q, a, e] } of lines) for (let u = p; u <= q; u++) for (let v = a; v <= e; v++) c.b[o === 'h' ? u * I.w + v : v * I.w + u] = 0; out.squares = tickBoxes(c, k); } const boxed = (q, n) => out.squares.some(c => (q.x0 + q.x1) / 2 / k > c.x0 && (q.x0 + q.x1) / 2 / k < c.x1 && (q.y0 + q.y1) / 2 / k > c.y0 && (q.y0 + q.y1) / 2 / k < c.y1 && q.x1 - q.x0 < (c.x1 - c.x0) * 1.6 * k) || (n < 4 && out.squares.some(c => q.x0 / k < c.x1 && q.x1 / k > c.x0 && q.y0 / k < c.y1 && q.y1 / k > c.y0));
  const good = [];
  for (const w of all) {
    let t = w.text.trim(); const b = w.bbox, bw = b.x1 - b.x0, bh = b.y1 - b.y0; if (!t || boxed(b, t.length)) continue;
    // a lonely upright stroke in front of a word is the word "I"
    if (/^[|lI1!]$/.test(t) && bw < bh * 0.6) { const l = w.line.words, nx = l[l.findIndex(q => q.text === w.text && q.bbox.x0 === b.x0) + 1]; if (nx && /^[a-z]{2,}/.test(nx.text) && nx.confidence > 60) { t = 'I'; w.confidence = 90; } }
    const letters = (t.match(/[\p{L}\p{N}]/gu) || []).length;
    if (letters <= 2 && w.line.words.filter(q => q.confidence > 50).length < 2 && (w.confidence < 85 || !/^[\dA-Za-z.)•]+$/.test(t))) continue;
    if (w.confidence < 35 || (w.confidence < 60 && letters < t.length * 0.5) || (!letters && /[|_\[\]{}\\/~=—-]/.test(t) && w.confidence < 90) || /^[|_\[\]—]+$/.test(t)) continue;
    if (bh > 60 * k || bh < 3 * k || (t.length === 1 && bw > 40 * k)) continue;
    good.push({ t: t.replace(/^[|\[\]]+(?=\w)|(?<=\w)[|\]\[]+$/g, ''), b, line: w.line, c: w.confidence });
  }
  // letter size per line, from the height of its letters; then the few sizes the page really uses
  const byLine = new Map(); for (const g of good) byLine.set(g.line, [...(byLine.get(g.line) || []), g]);
  const est = [], pen = document.createElement('canvas').getContext('2d'); pen.font = '100px Arial, "Liberation Sans", Helvetica, sans-serif';
  const natural = t => Math.max(0.2, pen.measureText(t).width / 100), ratio = [];
  for (const [line, l] of byLine) {
    const hs = l.map(g => { const up = /[A-Z0-9bdfhklt]/.test(g.t), down = /[gjpqy,;]/.test(g.t); return (g.b.y1 - g.b.y0) / ((up ? 0.72 : 0.53) + (down ? 0.21 : 0)); }).sort((a, b) => a - b);
    const txt = l.map(g => g.t).join(' '), ws = l.map(g => (g.b.x1 - g.b.x0) / k / natural(g.t)).sort((a, b) => a - b);
    est.push({ l, line, size: Math.min(hs[hs.length >> 1] / k, txt.length > 2 ? ws[ws.length >> 1] * 1.4 : 99) });
  }
  const sizes = est.flatMap(e => e.l.map(() => e.size)).sort((a, b) => a - b), body = sizes[sizes.length >> 1] || 11;
  for (const e of est) {
    const few = e.l.reduce((n, g) => n + g.t.length, 0) < 18, sure = Math.min(...e.l.map(g => g.c));
    let s = Math.abs(e.size - body) < body * 0.14 || (few && e.size > body * 1.3 && (sure < 88 || sizes.length > 60)) ? body : e.size; s = Math.max(5, Math.round(s * 2) / 2);
    const base = g => { const q = e.line.baseline; if (!q || q.x1 === q.x0) return g.b.y1; const y = q.y0 + (q.y1 - q.y0) * ((g.b.x0 + g.b.x1) / 2 - q.x0) / (q.x1 - q.x0); return Math.abs(y - g.b.y1) < 0.35 * s * k ? y : g.b.y1; };
    const ys = e.l.map(base).sort((a, b) => a - b), y = ys[ys.length >> 1];
    for (const g of e.l) if (g.t.length > 3) ratio.push((g.b.x1 - g.b.x0) / k / (natural(g.t) * s));
    for (const g of e.l) if (g.t) out.chars.push({ t: g.t, word: true, x0: g.b.x0 / k, x1: g.b.x1 / k, y: y / k, size: s, font: 'Arial', color: '000000' });
  }
  // a narrow letter type stays narrow, so that lines break in the same places
  ratio.sort((a, b) => a - b); const hs = ratio.length > 8 ? Math.round(ratio[ratio.length >> 1] * 50) / 50 : 1;
  if (Math.abs(hs - 1) > 0.03) for (const c of out.chars) c.hs = Math.max(0.7, Math.min(1.12, hs));
  // printed lines, without the ones that are really parts of words
  for (const s of lines) {
    const hit = s.o === 'h' && good.some(g => { const b = g.b, y = s.at * k; return y > b.y0 + 2 && y < b.y1 - (b.y1 - b.y0) * 0.2 && s.a * k > b.x0 - 6 && s.b * k < b.x1 + 6; }) || s.o === 'v' && good.some(g => s.at * k > g.b.x0 && s.at * k < g.b.x1 && s.a * k > g.b.y0 - 8 && s.b * k < g.b.y1 + 8);
    if (!hit && s.b - s.a > (s.o === 'h' ? 26 : 12)) out.segs.push(s);
  }
  out.segs = out.segs.filter(s => !(s.o === 'h' && s.b - s.a < 90 && out.segs.some(q => q !== s && q.o === 'h' && q.b - q.a > (s.b - s.a) * 2 && near(q.at, s.at, 6) && q.a < s.b + 5 && q.b > s.a - 5)));
  // what is left over (logos, stamps, signatures) is kept as pictures
  const { b, w, h } = I, pad = Math.round(2 * k);
  const wipe = (x0, y0, x1, y1) => { for (let y = Math.max(0, y0 | 0); y < Math.min(h, y1); y++) b.fill(0, y * w + Math.max(0, x0 | 0), y * w + Math.min(w, Math.ceil(x1))); };
  for (const g of good) wipe(g.b.x0 - pad, g.b.y0 - pad, g.b.x1 + pad, g.b.y1 + pad);
  for (const q of out.squares) wipe(q.x0 * k - pad, q.y0 * k - pad, q.x1 * k + pad, q.y1 * k + pad);
  out.segs = out.segs.filter(s => !out.squares.some(q => s.b - s.a < 22 && (s.o === 'h' ? s.a > q.x0 - 3 && s.b < q.x1 + 3 && s.at > q.y0 - 3 && s.at < q.y1 + 3 : s.a > q.y0 - 3 && s.b < q.y1 + 3 && s.at > q.x0 - 3 && s.at < q.x1 + 3)));
  for (const s of out.segs) { const [p, q, a, e] = s.px; if (s.o === 'h') wipe(a - 2, p - pad, e + 2, q + pad); else wipe(p - pad, a - 2, q + pad, e + 2); }
  const cs = Math.max(4, Math.round(3 * k)), gw = Math.ceil(w / cs), gh = Math.ceil(h / cs), cell = new Uint16Array(gw * gh);
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) if (b[y * w + q]) cell[(y / cs | 0) * gw + (q / cs | 0)]++;
  const seen = new Uint8Array(gw * gh), blobs = [];
  for (let i = 0; i < cell.length; i++) {
    if (seen[i] || cell[i] < cs * cs * 0.06) continue;
    const st = [i]; seen[i] = 1; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, n = 0;
    while (st.length) { const c = st.pop(), cx = c % gw, cy = c / gw | 0; n += cell[c]; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = cx + dx, ny = cy + dy, j = ny * gw + nx; if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && !seen[j] && cell[j] >= cs * cs * 0.06) { seen[j] = 1; st.push(j); } } }
    const q = { x0: x0 * cs, y0: y0 * cs, x1: Math.min(w, (x1 + 1) * cs), y1: Math.min(h, (y1 + 1) * cs), n };
    const bw = (q.x1 - q.x0) / k, bh = (q.y1 - q.y0) / k;
    if ((bw > 16 && bh > 9 || bh > 16 && bw > 9) && !(near(bw, W, 12) && near(bh, H, 12)) && !((q.x0 < 6 * k || q.x1 > w - 6 * k) && bw < 14) && !((q.y0 < 6 * k || q.y1 > h - 6 * k) && bh < 14)) blobs.push(q);
  }
  // pieces of one logo belong together
  for (let again = true; again;) { again = false; for (let i = 0; i < blobs.length && !again; i++) for (let j = i + 1; j < blobs.length; j++) { const p = blobs[i], q = blobs[j], g = 7 * k; if (p.x0 - g < q.x1 && q.x0 - g < p.x1 && p.y0 - g < q.y1 && q.y0 - g < p.y1) { Object.assign(p, { x0: Math.min(p.x0, q.x0), y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1) }); blobs.splice(j, 1); again = true; break; } } }
  for (const q of blobs) {
    const box = { x0: q.x0 / k, y0: q.y0 / k, x1: q.x1 / k, y1: q.y1 / k };
    // words read inside a stamp or logo stay in the picture only
    const g = (box.x1 - box.x0) * (box.y1 - box.y0) > 1500 ? 4 : 1, inIt = out.chars.filter(c => (c.x0 + c.x1) / 2 > box.x0 - g && (c.x0 + c.x1) / 2 < box.x1 + g && c.y - c.size * 0.35 > box.y0 - g && c.y - c.size * 0.35 < box.y1 + g), share = inIt.reduce((s, c) => s + (c.x1 - c.x0) * c.size, 0) / ((box.x1 - box.x0) * (box.y1 - box.y0));
    if (inIt.length && (share < 0.25 || inIt.length < 4)) {
      out.chars = out.chars.filter(c => !inIt.includes(c));
      box.x0 = Math.max(0, Math.min(box.x0, ...inIt.map(c => c.x0 - 1))); box.x1 = Math.min(W, Math.max(box.x1, ...inIt.map(c => c.x1 + 1))); box.y0 = Math.max(0, Math.min(box.y0, ...inIt.map(c => c.y - c.size * 0.85))); box.y1 = Math.min(H, Math.max(box.y1, ...inIt.map(c => c.y + c.size * 0.25)));
    }
    out.images.push({ ...box, all: box, alpha: 1, file: await jpeg(cut(canvas, box.x0 * k, box.y0 * k, box.x1 * k, box.y1 * k)) });
  }
  const conf = good.length ? good.reduce((s, g) => s + g.c * g.t.length, 0) / good.reduce((s, g) => s + g.t.length, 0) : 0;
  return { page: out, confidence: Math.round(conf) };
}
