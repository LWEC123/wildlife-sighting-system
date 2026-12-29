// PDF to Word. Everything happens in this browser: the document is not sent anywhere.
import { pdfjs, extractPage, imageFile, canvasFile } from './extract.js';
import { analyse, layout, lineH, fresh } from './layout.js';
import { Writer, tw } from './docx.js';

export const settings = { base: new URL('.', import.meta.url).href, worker: null, ocr: null, extra: {} };

export function openPdf(bytes, askPassword) {
  if (!pdfjs.GlobalWorkerOptions.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = settings.worker || settings.base + 'lib/pdf.worker.min.mjs';
  const task = pdfjs.getDocument({ data: bytes, fontExtraProperties: true, isEvalSupported: false, standardFontDataUrl: settings.base + 'lib/standard_fonts/', wasmUrl: settings.base + 'lib/wasm/', ...settings.extra });
  task.onPassword = (give, why) => { Promise.resolve(askPassword ? askPassword(why === 2) : null).then(p => p == null ? task.destroy() : give(p)); };
  return task.promise;
}

const norm = s => s.replace(/\s+/g, ' ').replace(/\d+/g, '#').trim();
const PAGE_AREA = p => p.W * p.H;

async function render(page, scale, rotate = 0) {
  const vp = page.getViewport({ scale, rotation: (page.rotate + rotate) % 360 }), c = document.createElement('canvas');
  c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: null, canvasContext: g, viewport: vp, annotationMode: pdfjs.AnnotationMode.ENABLE }).promise;
  return c;
}

// Does this page hold real text, or only a photograph of text?
function isScan(x) {
  const n = x.chars.filter(c => c.t.trim()).length, cover = x.images.reduce((m, i) => m + Math.max(0, i.x1 - i.x0) * Math.max(0, i.y1 - i.y0), 0);
  if (x.fields.length > 3) return false;
  if (x.unread > n * 0.4 && x.unread > 30) return true;
  return cover > PAGE_AREA(x) * 0.5 && n < 120;
}

export async function toWord(doc, opt = {}) {
  const say = opt.progress || (() => {}), report = { pages: doc.numPages, scanned: [], weak: [], drawings: [], turned: [], colour: [], fields: 0, tables: 0 };
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    if (opt.cancelled?.()) throw new Error('cancelled');
    const page = await doc.getPage(n); let x = await extractPage(page);
    say({ page: n, pages: doc.numPages, step: 'read' });
    const scan = isScan(x);
    if (scan && settings.ocr) {
      const r = await settings.ocr(rot => render(page, 300 / 72, rot), x, { lang: opt.lang, tell: f => say({ page: n, pages: doc.numPages, step: 'scan', part: f }) });
      x = r.page; report.scanned.push(n); (report.sure ||= []).push(r.confidence); if (r.confidence < 89) report.weak.push(n);
    } else if (scan) report.scanned.push(n);
    const a = analyse(x); a.n = n; a.page = page; a.scan = scan; a.bg = x.bg;
    if (x.turned) report.turned.push(n);
    if (a.notes.drawing || a.notes.background) report.drawings.push(n);
    if (a.notes.pageColour) report.colour.push(n);
    report.fields += x.fields.length; report.tables += a.tables.filter(t => t.cells.length > 1).length;
    // pictures: fetch the files now, then let the page go
    let shot = null;
    for (const t of [a.root, ...a.tables.flatMap(t => t.cells)]) for (const o of t.objs) if (o.kind === 'image') {
      if (o.im?.file) o.file = o.im.file;
      else if (o.crop) {
        shot ||= await render(page, 3);
        const c = document.createElement('canvas'), k = 3; c.width = Math.max(1, Math.round((o.x1 - o.x0) * k)); c.height = Math.max(1, Math.round((o.y1 - o.y0) * k));
        c.getContext('2d').drawImage(shot, o.x0 * k, o.y0 * k, c.width, c.height, 0, 0, c.width, c.height); o.file = await canvasFile(c, false);
      } else {
        const key = o.im.id && [o.im.id, Math.round(o.x0), Math.round(o.y0), Math.round(o.x1), Math.round(o.y1)].join('_');
        const hit = key && o.im.id.startsWith('g_') && pages.flatMap(p => p.pics || []).find(p => p.key === key);
        o.file = hit ? hit.file : await imageFile(page, o.im).catch(() => null); (a.pics ||= []).push({ key, file: o.file });
      }
      o.key = 'img ' + [o.x0, o.y0, o.x1, o.y1].map(v => Math.round(v / 3)).join(' ');
    }
    page.cleanup();
    pages.push(a);
  }
  say({ page: doc.numPages, pages: doc.numPages, step: 'write' });
  sameFiles(pages);
  fresh(); const hf = headers(pages);

  // edges of the text, shared by all pages of the same size
  const sizes = {};
  for (const p of pages) (sizes[Math.round(p.W / 4) + 'x' + Math.round(p.H / 4)] ||= []).push(p);
  for (const l of Object.values(sizes)) {
    const L = [], R = [], T = [], B = [];
    for (const p of l) {
      const r = p.root, its = [...r.chars.filter(c => c.t.trim()).map(c => [c.x0, c.x1, c.y - c.size, c.y + c.size * 0.3]), ...r.objs.filter(o => o.kind !== 'image' || (o.x1 - o.x0 < p.W * 0.8)).map(o => o.kind === 'table' ? [o.x0 + 5.4, o.x1 - 5.4, o.y0, o.y1] : [o.x0, o.x1, o.y0, o.y1])];
      if (!its.length) continue;
      L.push(Math.min(...its.map(i => i[0]))); R.push(Math.max(...its.map(i => i[1]))); T.push(Math.min(...its.map(i => i[2]))); B.push(Math.max(...its.map(i => i[3])));
    }
    const p = l[0], q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
    const x0 = L.length ? Math.max(14, Math.min(q(L, 0.15), p.W * 0.3)) : 56, x1 = R.length ? Math.min(p.W - 14, Math.max(q(R, 0.85), p.W * 0.62)) : p.W - 56;
    // a short letter still has a right margin about as wide as its left one
    const right = x1 < p.W - x0 - 4 ? (l.length < 3 && x1 < p.W - x0 * 1.6 ? p.W - x0 : x1 + 1.5) : x1 + 1.5;
    const top = T.length ? Math.max(8, Math.min(...T) - 1) : 56, bottom = B.length ? Math.max(14, Math.min(p.H - Math.max(...B) - 30, 42)) : 56;
    l.forEach(g => { g.frame = { x0, x1: Math.min(p.W - 10, right) }; g.top = Math.min(top, p.H * 0.4); g.bottom = bottom; });
  }
  for (const p of pages) Object.assign(p, layout(p.root, p.frame));
  const paras = l => l.flatMap(b => b.kind === 'p' ? [b] : b.kind === 'table' ? b.cells.flatMap(c => paras(c.blocks)) : []);

  // the everyday letter type and size of this document
  const tally = {}; for (const p of pages) for (const b of paras(p.blocks)) for (const c of b.chars) if (c.t && c.t.trim() && !c.field) { const k = c.font + '|' + Math.round(c.size * 2) / 2; tally[k] = (tally[k] || 0) + c.t.length; }
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0], base = top ? { font: top[0].split('|')[0], size: +top[0].split('|')[1] } : { font: 'Arial', size: 11 };
  if (opt.lang === 'afr') base.lang = 'af-ZA';
  // headings: larger than the everyday text, short, standing free
  const hs = {}; const outer = pages.flatMap(p => p.blocks.filter(b => b.kind === 'p' && !b.label && b.n < 3 && b.text.length < 120 && /[A-Za-z]{3}/.test(b.text) && !b.tabs.length && (b.size > base.size * 1.12)));
  outer.forEach(b => { (hs[Math.round(b.size)] ||= []).push(b); });
  Object.keys(hs).map(Number).sort((a, b) => b - a).slice(0, 3).forEach((s, i) => hs[s].forEach(b => { b.level = i + 1; }));

  const w = new Writer(base);
  // headers and footers
  let refs = '', first = '';
  if (hf) {
    for (const [kind, part] of [['header', hf.top], ['footer', hf.bottom]]) {
      if (!part) continue;
      w.part = kind + '1'; const l = layout(part.root, pages[0].frame);
      const y0 = kind === 'header' ? part.y0 : (l.blocks[0]?.y0 ?? part.y0);
      w.header(kind === 'header' ? 'hdr' : 'ftr', kind + '1', w.blocks(l.blocks, l.floats, y0, pages[0].frame, { head: true }) + (l.blocks.at(-1)?.kind === 'table' ? w.tiny() : ''));
      part.start = y0; w.part = 'document';
      const id = w.rel(kind, kind + '1.xml'); refs += `<w:${kind}Reference w:type="default" r:id="${id}"/>`;
    }
    if (hf.first) for (const kind of ['header', 'footer']) { w.header(kind === 'header' ? 'hdr' : 'ftr', kind + '2', ''); first += `<w:${kind}Reference w:type="first" r:id="${w.rel(kind, kind + '2.xml')}"/>`; }
  }
  w.part = 'document'; w.slack = 0;
  const bg = pages.filter(p => p.bg && p.bg !== 'FFFFFF'); if (bg.length > pages.length * 0.7) { w.bg = bg[0].bg; report.colour = []; }
  const sect = (p, start) => `<w:sectPr>${start ? first + refs : refs}<w:type w:val="nextPage"/><w:pgSz w:w="${tw(p.W)}" w:h="${tw(p.H)}"${p.W > p.H ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${tw(p.top)}" w:right="${tw(p.W - p.frame.x1)}" w:bottom="${tw(p.bottom)}" w:left="${tw(p.frame.x0)}" w:header="${tw(hf?.top ? Math.max(0, hf.top.start) : 20)}" w:footer="${tw(hf?.bottom ? Math.max(8, p.H - hf.bottom.y1) : 14)}" w:gutter="0"/>${p.border ? `<w:pgBorders w:offsetFrom="page">${['top', 'left', 'bottom', 'right'].map(s => `<w:${s} w:val="single" w:sz="${Math.max(4, Math.round(p.border.w * 8))}" w:space="24" w:color="${p.border.color}"/>`).join('')}</w:pgBorders>` : ''}${start && hf?.first ? '<w:titlePg/>' : ''}</w:sectPr>`;
  let body = '';
  pages.forEach((p, i) => {
    const prev = pages[i - 1], fresh = prev && (Math.abs(prev.W - p.W) > 6 || Math.abs(prev.H - p.H) > 6);
    if (fresh) body += `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${sect(prev, sectStart(pages, i - 1))}</w:pPr></w:p>`;
    // a page that was full keeps a little air, so that Word does not push its last line to a new page
    const end = Math.max(p.top, ...p.blocks.map(b => b.y1)); const floor = Math.min(p.H - p.bottom, hf?.bottom ? hf.bottom.y0 - 2 : p.H); w.slack = Math.max(0, 28 - (floor - end));
    body += w.blocks(p.blocks, p.floats, p.top, p.frame, { pageBreak: i > 0 && !fresh, first: true });
    if (w.lastTable && i === pages.length - 1) body += w.tiny();
  });
  body += sect(pages[pages.length - 1], sectStart(pages, pages.length - 1));
  return { blob: await w.file(body), report };
}
const sectStart = (pages, i) => { while (i > 0 && Math.abs(pages[i - 1].W - pages[i].W) <= 6 && Math.abs(pages[i - 1].H - pages[i].H) <= 6) i--; return i === 0; };

// the same logo on forty pages is stored once
function sameFiles(pages) {
  const seen = {};
  for (const p of pages) for (const t of [p.root, ...p.tables.flatMap(t => t.cells)]) for (const o of t.objs) if (o.file) {
    let h = o.file.bytes.length; for (let i = 0; i < o.file.bytes.length; i += Math.max(1, o.file.bytes.length >> 10)) h = (h * 31 + o.file.bytes[i]) | 0;
    const k = o.file.ext + o.file.bytes.length + '_' + h; o.file = seen[k] ||= o.file; o.key += k;
  }
}

// What comes back on every page belongs in Word's header and footer.
function headers(pages) {
  if (pages.length < 2 || pages.some(p => p.W !== pages[0].W && Math.abs(p.W - pages[0].W) > 6)) return null;
  const parts = pages.map(p => {
    const H = p.H, l = [];
    const lines = [];
    for (const c of p.root.chars) { let q = lines.find(q => Math.abs(q.y - c.y) < 2); if (!q) lines.push(q = { y: c.y, c: [] }); q.c.push(c); }
    for (const q of lines) if (q.y < H * 0.16 || q.y > H * 0.86) { q.c.sort((a, b) => a.x0 - b.x0); const t = q.c.map(c => c.t).join(''); if (t.trim()) l.push({ key: 't ' + norm(t) + Math.round(q.y / 4), alt: 't ' + norm(t) + Math.round((q.y + 2) / 4), y: q.y, zone: q.y < H / 2 ? 'top' : 'bottom', chars: q.c }); }
    for (const o of p.root.objs) {
      if (o.kind === 'image') l.push({ key: o.key, y: o.y0, zone: o.y1 > H * 0.86 && o.y0 > H * 0.5 ? 'bottom' : 'top', free: o.y1 > H * 0.2 && o.y0 < H * 0.8, obj: o });
      else if (o.y1 < H * 0.2 || o.y0 > H * 0.82) l.push({ key: 'tab ' + norm(o.cells.map(c => c.chars.map(q => q.t).join('')).join('|')) + Math.round(o.y0 / 5), y: o.y0, zone: o.y1 < H / 2 ? 'top' : 'bottom', obj: o });
    }
    for (const r of p.root.rules) if (r.at < H * 0.18 || r.at > H * 0.84) l.push({ key: 'rule ' + [r.at, r.a, r.b].map(v => Math.round(v / 4)).join(' '), y: r.at, zone: r.at < H / 2 ? 'top' : 'bottom', rule: r });
    return l;
  });
  const has = (l, i) => l.find(q => q.key === i.key || (i.alt && (q.alt === i.alt || q.key === i.alt)));
  const from = pages.length > 2 ? 1 : 0, rest = parts.slice(from), need = Math.max(2, Math.ceil(rest.length * 0.75));
  let model = null, keys = [];
  for (let i = 0; i < Math.min(rest.length, 4); i++) { const k = rest[i].filter(q => rest.filter(l => has(l, q)).length >= need); if (k.length > keys.length) { keys = k; model = from + i; } }
  if (!keys.length) return null;
  // a header ends where the page's own text begins
  const own = parts.slice(from).flatMap(l => l.filter(q => !q.free && !keys.some(k => k.key === q.key || (k.alt && (k.alt === q.alt || k.alt === q.key || k.key === q.alt))))), inner = pages.slice(from).map(p => p.root);
  const topEnd = Math.min(...own.filter(q => q.zone === 'top').map(q => q.y), ...inner.flatMap(r => r.objs.filter(o => o.kind === 'table').map(o => o.y0).filter(y => y > pages[0].H * 0.2)));
  const botStart = Math.max(...own.filter(q => q.zone === 'bottom').map(q => q.y), 0);
  keys = keys.filter(k => k.free || (k.zone === 'top' ? k.y < topEnd : k.y > botStart));
  if (!keys.length) return null;
  const on1 = keys.filter(k => has(parts[0], k)).length, first = from === 1 && on1 < keys.length * 0.6;
  const drop = (p, l) => { for (const k of keys) { const q = has(l, k); if (!q) continue; const r = p.root; if (q.chars) r.chars = r.chars.filter(c => !q.chars.includes(c)); if (q.obj) r.objs = r.objs.filter(o => o !== q.obj); if (q.rule) r.rules = r.rules.filter(o => o !== q.rule); } };
  const mk = z => {
    const l = keys.filter(k => k.zone === z); if (!l.length) return null;
    const chars = l.flatMap(k => k.chars || []);
    // page numbers
    for (const k of l) {
      const cs = k.chars || k.obj?.cells?.flatMap(c => c.chars) || [], t = cs.map(c => c.t).join(''), n = pages[model].n;
      for (const m of t.matchAll(/\d+/g)) {
        let seen = 0; const ci = cs.findIndex(c => (seen += c.t.length) > m.index), free = ci > 0 && cs[ci].x0 - cs[ci - 1].x1 > 3;
        if (!free && /[\w/-]/.test(t[m.index - 1] || ' ') && !/page\s*\d*$/i.test(t.slice(0, m.index + m[0].length)) || /^[-/]/.test(t.slice(m.index + m[0].length)) && !/^\/\s*\d+\s*$/.test(t.slice(m.index + m[0].length))) continue;
        const v = String(+m[0]) === m[0] ? +m[0] : -1, word = /page|bladsy|of|van|\||\/|^\s*\d+(\s|$)|\s\d+\s*$/i.test(t) || m.index + m[0].length === t.trimEnd().length; let at = 0; const run = cs.filter(c => { const a = at; at += c.t.length; return a >= m.index && a < m.index + m[0].length; });
        if (!run.length || !word) continue;
        const same = parts.filter((p, i) => { const q = has(p, k); const s = q && (q.chars || q.obj?.cells?.flatMap(c => c.chars) || []).map(c => c.t).join(''); return s && [...s.matchAll(/\d+/g)].some(d => d[0] === String(pages[i].n)); }).length;
        const kind = v === n && same >= need ? 'PAGE' : v === pages.length && v !== n && /of|van|\//i.test(t) ? 'NUMPAGES' : null;
        if (kind) { run[0].t = m[0]; run[0].pageNo = kind; run[0].x1 = run[run.length - 1].x1; run.slice(1).forEach(c => { c.t = ''; }); }
      }
    }
    const objs = l.filter(k => k.obj).map(k => k.obj), rules = l.filter(k => k.rule).map(k => k.rule);
    objs.forEach(o => { if (o.kind === 'image') o.pinned = true; });
    const real = l.filter(k => !k.free), ys = real, H = pages[0].H;
    // a watermark alone takes no room from the text
    if (!real.length) return { root: { chars: [], objs, rules }, y0: z === 'top' ? 14 : H - 16, y1: z === 'top' ? 16 : H - 14 };
    return { root: { chars: chars.filter(c => c.t), objs, rules }, y0: Math.min(...ys.map(k => k.obj ? k.obj.y0 : k.rule ? k.y - 1 : k.y - (k.chars[0].size || 10) * 0.95)), y1: Math.max(...ys.map(k => k.obj ? k.obj.y1 : k.rule ? k.y + 1 : k.y + (k.chars[0].size || 10) * 0.25)) };
  };
  const top = mk('top'), bottom = mk('bottom');
  parts.forEach((l, i) => { if (!(first && i === 0)) drop(pages[i], l); });
  return { top, bottom, first };
}
