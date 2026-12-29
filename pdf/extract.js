// Step 1 of PDF to Word: read what is on a page (letters, lines, boxes, pictures, form fields).
// Everything is returned in points, measured from the top left corner of the page as it is seen.
import * as pdfjs from './lib/pdf.min.mjs';

const OP = {};
for (const [k, v] of Object.entries(pdfjs.OPS)) OP[v] = k;
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const pt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const box = (m, x0, y0, x1, y1) => {
  const p = [pt(m, x0, y0), pt(m, x1, y0), pt(m, x0, y1), pt(m, x1, y1)], xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
};
const meet = (a, b) => ({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const hex = a => typeof a[0] === 'string' ? (/^#[0-9a-f]{6}$/i.test(a[0]) ? a[0].slice(1).toUpperCase() : null)
  : a.length >= 3 ? [0, 1, 2].map(i => Math.round(a[i]).toString(16).padStart(2, '0')).join('').toUpperCase() : null;

// Letters that symbol fonts keep in their private corner of the alphabet.
const PUA = { 0xB7: '•', 0xA7: '▪', 0x6F: '☐', 0x71: '❑', 0xD8: '➢', 0xFC: '✓', 0xFB: '✗', 0xA8: '☐', 0xFE: '☑', 0xFD: '☒', 0x78: '☒', 0x6E: '■', 0x6C: '●', 0x76: '❖', 0xE0: '→', 0xE8: '➔', 0x2D: '-', 0x20: ' ', 0xD2: '®', 0xD3: '©' };
function clean(u, font) {
  if (!u) return '';
  let s = '';
  for (const c of u.normalize('NFKC') === u ? u : u.replace(/[\uFB00-\uFB06]/g, x => x.normalize('NFKC'))) {
    const n = c.codePointAt(0);
    if (n >= 0xF000 && n <= 0xF0FF) s += PUA[n - 0xF000] || (/symbol|wingd|webd|dingb/i.test(font) ? '•' : String.fromCharCode(n - 0xF000));
    else if (n === 0xA0) s += ' ';
    else if (n === 0xAD) s += '-';
    else if (n < 32 || n === 0xFFFD) s += '';
    else s += c;
  }
  return s;
}

const FAMILY = [[/^arial.?narrow/i, 'Arial Narrow'], [/^arial.?black/i, 'Arial Black'], [/^(arial|liberationsans|helvetica|nimbussan|arimo)/i, 'Arial'], [/^(timesnewroman|times|liberationserif|nimbusrom|tinos)/i, 'Times New Roman'],
  [/^(couriernew|courier|liberationmono|nimbusmono|cousine)/i, 'Courier New'], [/^calibri.?light/i, 'Calibri Light'], [/^(calibri|carlito)/i, 'Calibri'], [/^(cambria|caladea)/i, 'Cambria'], [/^segoeui.?symbol/i, 'Segoe UI Symbol'],
  [/^segoeui.?emoji/i, 'Segoe UI Emoji'], [/^segoeui/i, 'Segoe UI'], [/^(symbol|opensymbol|wingdings|zapfdingbats|webdings|dingbats)/i, 'Segoe UI Symbol'], [/^dejavusans/i, 'Verdana'], [/^(georgia|gelasio)/i, 'Georgia'], [/^aptos/i, 'Aptos']];
export function family(name, fallback) {
  const n = (name || '').replace(/^[A-Z]{6}\+/, '').replace(/^(BCDEEE|[A-Z]{6})\+/, '');
  for (const [r, f] of FAMILY) if (r.test(n.replace(/[\s_]/g, ''))) return f;
  const base = n.split(/[-,]/)[0].replace(/(PS)?MT$|PS$/, '').replace(/(Bold|Italic|Regular|Oblique|Black|SemiBold|Medium|Light)+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  if (!base || /^(g_|F\d|T\d|CIDFont|Type|font)/i.test(base) || /^[A-Z]?\d+$/.test(base)) return fallback === 'serif' ? 'Times New Roman' : fallback === 'monospace' ? 'Courier New' : 'Arial';
  return base;
}

const getObj = (page, id) => new Promise(ok => {
  const store = id.startsWith('g_') ? page.commonObjs : page.objs;
  const t = setTimeout(() => ok(null), 15000);
  try { store.get(id, o => { clearTimeout(t); ok(o); }); } catch { clearTimeout(t); ok(null); }
});

export async function extractPage(page) {
  const vp = page.getViewport({ scale: 1 }), W = vp.width, H = vp.height;
  const out = { W, H, chars: [], segs: [], fills: [], images: [], shapes: [], fields: [], links: [], squares: [], turnedChars: [], bg: null, turned: 0, hidden: 0, unread: 0, gradients: 0 };
  const ops = await page.getOperatorList({ annotationMode: pdfjs.AnnotationMode.ENABLE });
  const annots = await page.getAnnotations().catch(() => []);
  const widget = new Set(annots.filter(a => a.subtype === 'Widget').map(a => a.id));
  const full = { x0: 0, y0: 0, x1: W, y1: H };
  let s = { m: vp.transform.slice(), fill: '000000', stroke: '000000', lw: 1, alpha: 1, salpha: 1, clip: full, font: null, size: 0, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0, mode: 0 };
  let tm = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0, skip = 0, pend = false;
  const stack = [], fonts = {};

  const addRect = (b, color, kind) => {
    b = meet(b, s.clip);
    const w = b.x1 - b.x0, h = b.y1 - b.y0;
    if (w < -0.01 || h < -0.01 || !color) return;
    if (h <= 2.6 && w > 4 && w > h * 2) out.segs.push({ o: 'h', a: b.x0, b: b.x1, at: (b.y0 + b.y1) / 2, w: Math.max(h, 0.25), color });
    else if (w <= 2.6 && h > 4 && h > w * 2) out.segs.push({ o: 'v', a: b.y0, b: b.y1, at: (b.x0 + b.x1) / 2, w: Math.max(w, 0.25), color });
    else if (w > 3 && h > 3) { if (w * h > W * H * 0.9 && !out.chars.length) out.bg = color;
      if (s.alpha > 0.95) { const cov = (cx, cy) => cx > b.x0 && cx < b.x1 && cy > b.y0 && cy < b.y1; out.chars = out.chars.filter(c => !cov((c.x0 + c.x1) / 2, c.y - c.size * 0.35)); } // text painted over is not seen, so it is left out
      out.fills.push({ ...b, color, kind }); }
  };
  const path = (op, data, mm) => {
    const name = OP[op] || '', d = data && data[0];
    const b = mm ? box(s.m, mm[0], mm[1], mm[2], mm[3]) : null;
    if (pend) { if (b) s.clip = meet(s.clip, b); pend = false; }
    if (!b || !d || name === 'endPath') return;
    const doFill = /fill/i.test(name) && s.alpha > 0.04, doStroke = /stroke/i.test(name) && s.salpha > 0.04;
    if (!doFill && !doStroke) return;
    // split into separate outlines
    const subs = []; let cur = null;
    for (let i = 0; i < d.length;) {
      const c = d[i++];
      if (c === 0) { cur = { p: [pt(s.m, d[i], d[i + 1])], curve: false, closed: false }; subs.push(cur); i += 2; }
      else if (c === 1) { cur && cur.p.push(pt(s.m, d[i], d[i + 1])); i += 2; }
      else if (c === 2) { if (cur) { cur.p.push(pt(s.m, d[i + 4], d[i + 5])); cur.curve = true; } i += 6; }
      else if (c === 3) { if (cur) { cur.p.push(pt(s.m, d[i + 2], d[i + 3])); cur.curve = true; } i += 4; }
      else if (c === 4) { if (cur) cur.closed = true; }
      else break;
    }
    const lw = s.lw * Math.sqrt(Math.abs(s.m[0] * s.m[3] - s.m[1] * s.m[2]));
    for (const q of subs) {
      if (q.p.length < 2) continue;
      const xs = q.p.map(a => a[0]), ys = q.p.map(a => a[1]);
      const r = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
      const w = r.x1 - r.x0, h = r.y1 - r.y0, e = 0.6;
      const straight = !q.curve && q.p.every((a, i) => !i || Math.abs(a[0] - q.p[i - 1][0]) < e || Math.abs(a[1] - q.p[i - 1][1]) < e);
      const onEdge = q.p.every(a => Math.abs(a[0] - r.x0) < e || Math.abs(a[0] - r.x1) < e || Math.abs(a[1] - r.y0) < e || Math.abs(a[1] - r.y1) < e);
      const distinct = new Set(q.p.map(a => Math.round(a[0]) + ',' + Math.round(a[1]))).size;
      const rounded = q.curve && onEdge && distinct >= 7 && w > 14 && h > 10;
      const rect = (straight && onEdge) || rounded;
      if (doFill) {
        if (rect || Math.min(w, h) < 2.6) addRect(r, s.fill, 'fill');
        else if (s.fill !== 'FFFFFF') { const c = meet(r, s.clip); if (c.x1 > c.x0 && c.y1 > c.y0) out.shapes.push({ ...c, fill: s.fill }); }
      }
      if (doStroke && s.stroke && s.stroke !== 'FFFFFF' && straight && onEdge && distinct === 4 && w > 4.5 && w < 17 && Math.abs(w - h) < 2.5) out.squares.push({ ...r, w: Math.max(lw, 0.25), color: s.stroke });
      else if (doStroke && s.stroke) {
        if (straight || rounded) {
          const pts = rounded ? [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1], [r.x0, r.y0]] : q.closed ? [...q.p, q.p[0]] : q.p;
          for (let i = 1; i < pts.length; i++) {
            const [a, b2] = [pts[i - 1], pts[i]], lwc = Math.max(lw, 0.25);
            if (Math.abs(a[1] - b2[1]) < e) { const c = meet({ x0: Math.min(a[0], b2[0]), x1: Math.max(a[0], b2[0]), y0: a[1], y1: a[1] }, s.clip); if (c.x1 - c.x0 > 3 && c.y1 >= c.y0 - 1) out.segs.push({ o: 'h', a: c.x0, b: c.x1, at: a[1], w: lwc, color: s.stroke }); }
            else { const c = meet({ x0: a[0], x1: a[0], y0: Math.min(a[1], b2[1]), y1: Math.max(a[1], b2[1]) }, s.clip); if (c.y1 - c.y0 > 3 && c.x1 >= c.x0 - 1) out.segs.push({ o: 'v', a: c.y0, b: c.y1, at: a[0], w: lwc, color: s.stroke }); }
          }
        } else { const c = meet(r, s.clip); if (c.x1 > c.x0 && c.y1 > c.y0) out.shapes.push(c); }
      }
    }
  };
  const show = async glyphs => {
    const f = s.font; if (!f || !glyphs) return;
    const fm = f.o.fontMatrix || [0.001, 0, 0, 0.001, 0, 0], adv = s.size * fm[0];
    for (const g of glyphs) {
      if (typeof g === 'number') { x -= g * s.size / 1000 * s.hs; continue; }
      if (!g) continue;
      const w = (g.width * adv + (g.isSpace ? s.ws : 0) + s.cs) * s.hs, ink = g.width * adv * s.hs;
      const m = mul(s.m, tm), a = pt(m, x, y + s.rise), b = pt(m, x + ink, y + s.rise);
      const up = Math.hypot(m[2], m[3]) * Math.abs(s.size) * (f.o.isType3Font ? Math.min(1, Math.abs(fm[3]) * 1000) || 1 : 1);
      const flat = Math.abs(b[1] - a[1]) < 0.25 * Math.abs(b[0] - a[0]) + 0.01 && b[0] >= a[0] - 0.01 && m[0] * m[3] < 0 || !ink;
      x += w;
      if (a[0] < -2 || a[0] > W + 2 || a[1] < -2 || a[1] > H + 4) continue;
      if (a[1] < s.clip.y0 - 1 || a[1] - up > s.clip.y1 + 1) continue;
      const t = clean(g.unicode, f.name);
      if (!t) { if (ink) out.unread++; continue; }
      if (s.mode === 3 || s.mode === 7) { out.hidden++; if (t.trim()) (out.ghost ||= []).push({ t, x0: a[0], x1: b[0], y: a[1], size: up, font: f.fam, color: '000000' }); continue; }
      if (!flat) {
        out.turned++; const c = box(m, x - w, y - s.size * 0.2, x, y + s.size * 0.8), dx = b[0] - a[0], dy = b[1] - a[1];
        out.turnedChars.push({ t, x0: a[0], y0: a[1], x1: b[0], y1: b[1], dir: Math.abs(dy) > Math.abs(dx) * 4 ? (dy < 0 ? 'up' : 'down') : null, box: c, size: up, font: f.fam, bold: f.bold, italic: f.italic, color: s.fill || '000000' }); continue;
      }
      if (s.alpha < 0.04) continue;
      out.chars.push({ t, x0: a[0], x1: Math.max(b[0], a[0]), y: a[1], size: up, font: f.fam, bold: f.bold || s.mode === 2, italic: f.italic, color: s.fill || '000000', hs: s.hs });
    }
  };
  const image = (o, alpha) => {
    const b = meet(box(s.m, 0, 0, 1, 1), s.clip), all = box(s.m, 0, 0, 1, 1);
    if (b.x1 - b.x0 < 2 || b.y1 - b.y0 < 2) return;
    out.images.push({ ...b, all, m: s.m.slice(), alpha: s.alpha, color: s.fill, ...o });
  };

  for (let i = 0; i < ops.fnArray.length; i++) {
    const a = ops.argsArray[i], n = OP[ops.fnArray[i]];
    if (n === 'beginAnnotation') { stack.push(s); s = { ...s, m: vp.transform.slice(), clip: full }; if (widget.has(a[0])) skip++; else s.m = mul(mul(s.m, a[2]), a[3]); s.isWidget = widget.has(a[0]); continue; }
    if (n === 'endAnnotation') { if (s.isWidget) skip--; s = stack.pop() || s; continue; }
    if (n === 'save') { stack.push(s); s = { ...s }; continue; }
    if (n === 'restore') { s = stack.pop() || s; continue; }
    if (skip) continue;
    switch (n) {
      case 'transform': s.m = mul(s.m, a); break;
      case 'paintFormXObjectBegin': stack.push(s); s = { ...s }; if (a[0]) s.m = mul(s.m, a[0]); if (a[1]) s.clip = meet(s.clip, box(s.m, a[1][0], a[1][1], a[1][2], a[1][3])); break;
      case 'paintFormXObjectEnd': s = stack.pop() || s; break;
      case 'setLineWidth': s.lw = a[0]; break;
      case 'setGState': for (const [k, v] of a[0]) { if (k === 'ca') s.alpha = v; else if (k === 'CA') s.salpha = v; else if (k === 'LW') s.lw = v; else if (k === 'Font') { s.font = await font(v[0]); s.size = v[1]; } } break;
      case 'setFillRGBColor': s.fill = hex(a); break;
      case 'setStrokeRGBColor': s.stroke = hex(a); break;
      case 'setFillColorN': case 'setFillTransparent': s.fill = null; break;
      case 'setStrokeColorN': case 'setStrokeTransparent': s.stroke = null; break;
      case 'clip': case 'eoClip': pend = true; break;
      case 'constructPath': path(a[0], a[1], a[2]); break;
      case 'shadingFill': { const c = meet(s.clip, full); out.gradients++; if ((c.x1 - c.x0) * (c.y1 - c.y0) < W * H * 0.5) out.shapes.push(c); break; }
      case 'beginText': tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; break;
      case 'setFont': s.font = await font(a[0]); s.size = a[1]; break;
      case 'setTextMatrix': { const t = a.length === 1 ? a[0] : a; tm = Array.from(t); x = y = lx = ly = 0; break; }
      case 'moveText': x = lx += a[0]; y = ly += a[1]; break;
      case 'setLeadingMoveText': s.lead = a[1]; x = lx += a[0]; y = ly += a[1]; break;
      case 'nextLine': x = lx; y = ly += s.lead; break;
      case 'setLeading': s.lead = -a[0]; break;
      case 'setCharSpacing': s.cs = a[0]; break;
      case 'setWordSpacing': s.ws = a[0]; break;
      case 'setHScale': s.hs = a[0] / 100; break;
      case 'setTextRise': s.rise = a[0]; break;
      case 'setTextRenderingMode': s.mode = a[0]; break;
      case 'showText': case 'showSpacedText': await show(a[0]); break;
      case 'nextLineShowText': x = lx; y = ly += s.lead; await show(a[0]); break;
      case 'paintImageXObject': image({ id: a[0] }); break;
      case 'paintInlineImageXObject': image({ data: a[0] }); break;
      case 'paintImageMaskXObject': image({ data: a[0], mask: true }); break;
      case 'paintImageXObjectRepeat': case 'paintImageMaskXObjectRepeat': case 'paintImageMaskXObjectGroup': case 'paintInlineImageXObjectGroup': out.gradients++; break;
    }
  }
  async function font(id) {
    if (fonts[id]) return fonts[id];
    const o = await getObj(page, id) || {}, name = o.name || '';
    return fonts[id] = { o, name, fam: family(name, o.fallbackName), bold: !!(o.bold || o.black || /bold|black|heavy|semibold|demi/i.test(name)), italic: !!(o.italic || /italic|oblique/i.test(name)) };
  }

  for (const a of annots) {
    const b = box(vp.transform, ...a.rect);
    if (a.subtype === 'Link' && (a.url || a.unsafeUrl)) out.links.push({ ...b, url: a.url || a.unsafeUrl });
    if (a.subtype !== 'Widget' || a.hidden || a.pushButton || b.x1 - b.x0 < 3) continue;
    const f = { ...b, name: a.fieldName || '' };
    if (a.fieldType === 'Btn') { const on = a.fieldValue; Object.assign(f, { type: 'check', on: !!on && on !== 'Off' && on === (a.exportValue ?? a.buttonValue) }); }
    else if (a.fieldType === 'Ch') Object.assign(f, { type: 'choice', value: [].concat(a.fieldValue ?? []).join(', '), options: (a.options || []).map(o => o.displayValue || o.exportValue) });
    else if (a.fieldType === 'Tx') Object.assign(f, { type: 'text', value: String(a.fieldValue ?? ''), multi: !!a.multiLine, size: a.defaultAppearanceData?.fontSize || 0 });
    else continue;
    out.fields.push(f);
  }
  return out;
}

// The picture itself, as a PNG or JPEG file.
export async function imageFile(page, im) {
  const o = im.data && (im.data.data || im.data.bitmap) ? (typeof im.data.data === 'string' ? await getObj(page, im.data.data) : im.data) : im.id ? await getObj(page, im.id) : null;
  if (!o) return null;
  const w = o.width, h = o.height, src = document.createElement('canvas'); src.width = w; src.height = h;
  const g = src.getContext('2d');
  let alpha = im.alpha < 0.99 || im.mask;
  if (o.bitmap) g.drawImage(o.bitmap, 0, 0);
  else if (o.data) {
    const d = g.createImageData(w, h), p = d.data, s = o.data;
    if (o.kind === 3 || s.length >= w * h * 4) p.set(s.subarray(0, p.length));
    else if (o.kind === 2 || s.length >= w * h * 3) for (let i = 0, j = 0; j < p.length; i += 3, j += 4) { p[j] = s[i]; p[j + 1] = s[i + 1]; p[j + 2] = s[i + 2]; p[j + 3] = 255; }
    else { const row = (w + 7) >> 3; for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const bit = s[r * row + (c >> 3)] >> (7 - (c & 7)) & 1, j = (r * w + c) * 4; if (im.mask) p[j + 3] = bit ? 0 : 255; else { p[j] = p[j + 1] = p[j + 2] = bit ? 255 : 0; p[j + 3] = 255; } } }
    g.putImageData(d, 0, 0);
  } else return null;
  if (im.mask) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#' + (im.color || '000000'); g.fillRect(0, 0, w, h); }
  const bw = im.all.x1 - im.all.x0, bh = im.all.y1 - im.all.y0, k = Math.min(Math.max(w / bw, h / bh, 1), 300 / 72, 2400 / Math.max(bw, bh));
  const cw = Math.max(1, Math.round((im.x1 - im.x0) * k)), ch = Math.max(1, Math.round((im.y1 - im.y0) * k));
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.globalAlpha = im.alpha;
  const m = im.m;
  q.setTransform(m[0] * k / w, m[1] * k / w, -m[2] * k / h, -m[3] * k / h, (m[4] + m[2] - im.x0) * k, (m[5] + m[3] - im.y0) * k);
  q.drawImage(src, 0, 0);
  if (!alpha) { const t = q.getImageData(0, 0, cw, ch).data; for (let i = 3; i < t.length; i += 4 * 7) if (t[i] < 250) { alpha = true; break; } }
  return canvasFile(c, alpha);
}
export async function canvasFile(c, alpha) {
  const get = (t, q) => new Promise(ok => c.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), t, q));
  const png = await get('image/png');
  if (alpha || png.length < 60000) return { bytes: png, ext: 'png' };
  const jpg = await get('image/jpeg', 0.88);
  return jpg.length < png.length * 0.7 ? { bytes: jpg, ext: 'jpeg' } : { bytes: png, ext: 'png' };
}
export { pdfjs };
