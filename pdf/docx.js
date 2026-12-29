// Step 3 of PDF to Word: write the Word file.
import { lineH } from './layout.js';
const X = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
const tw = v => Math.round(v * 20), emu = v => Math.round(v * 12700);
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" mc:Ignorable="w14"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

export class Writer {
  constructor(base) { this.base = base; this.media = []; this.id = 1; this.lists = {}; this.parts = {}; this.rels = { document: [] }; this.part = 'document'; }
  rel(type, target, ext) { const l = this.rels[this.part] ||= [], hit = l.find(r => r.type === type && r.target === target); if (hit) return hit.id; const id = 'rId' + (l.length + 10); l.push({ id, type, target, ext }); return id; }
  picture(file) { const key = file; let m = this.media.find(q => q.key === key); if (!m) { m = { key, name: 'image' + (this.media.length + 1) + '.' + file.ext, bytes: file.bytes, ext: file.ext }; this.media.push(m); } return this.rel('image', 'media/' + m.name); }

  rpr(c) {
    const b = this.base; let s = '';
    if (c.link) s += '<w:rStyle w:val="Hyperlink"/>';
    if (c.font && c.font !== b.font) s += `<w:rFonts w:ascii="${X(c.font)}" w:hAnsi="${X(c.font)}" w:cs="${X(c.font)}" w:eastAsia="${X(c.font)}"/>`;
    if (c.bold) s += '<w:b/>'; if (c.italic) s += '<w:i/>';
    if (c.color && c.color !== '000000') s += `<w:color w:val="${c.color}"/>`; else if (c.link) s += '<w:color w:val="000000"/>';
    if (tw(c.track || 0)) s += `<w:spacing w:val="${tw(c.track)}"/>`; if (c.hs && Math.abs(c.hs - 1) > 0.03) s += `<w:w w:val="${Math.round(c.hs * 100)}"/>`;
    const z = Math.round((c.va ? c.lineSize : c.size) * 2); if (z !== Math.round(b.size * 2)) s += `<w:sz w:val="${z}"/><w:szCs w:val="${z}"/>`;
    if (c.u) s += '<w:u w:val="single"/>'; else if (c.link) s += '<w:u w:val="none"/>';
    if (c.shade) s += `<w:shd w:val="clear" w:color="auto" w:fill="${c.shade}"/>`;
    if (c.va) s += `<w:vertAlign w:val="${c.va}"/>`;
    return s ? `<w:rPr>${s}</w:rPr>` : '';
  }
  runs(chars, size) {
    let out = '', cur = null, t = '';
    const key = c => [c.font, c.bold, c.italic, c.color, Math.round(c.size * 2), c.u, c.shade, c.va, c.link, tw(c.track || 0), c.hs].join('|');
    const put = () => { if (!cur) return; let r = `<w:r>${this.rpr(cur)}<w:t xml:space="preserve">${X(t)}</w:t></w:r>`; if (cur.link) r = `<w:hyperlink r:id="${this.rel('hyperlink', cur.link, true)}">${r}</w:hyperlink>`; out += r; cur = null; t = ''; };
    for (let c of chars) {
      if (c.tab) { put(); out += '<w:r><w:tab/></w:r>'; continue; }
      if (c.pageNo) { put(); out += `<w:r>${this.rpr(c)}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${this.rpr(c)}<w:instrText xml:space="preserve"> ${c.pageNo} </w:instrText></w:r><w:r>${this.rpr(c)}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${this.rpr(c)}<w:t>${X(c.t)}</w:t></w:r><w:r>${this.rpr(c)}<w:fldChar w:fldCharType="end"/></w:r>`; continue; }
      if (c.field) { put(); out += this.field(c); continue; }
      c = { ...c, lineSize: size }; // letters a hair apart in size belong together
      if (cur && Math.abs(c.size - cur.size) < 0.45) c.size = cur.size;
      if (cur && !c.t.trim() && !c.u === !cur.u && c.shade === cur.shade && c.link === cur.link) { t += c.t; continue; }
      if (cur && key(cur) === key(c)) t += c.t; else { put(); cur = c; t = c.t; }
    }
    put(); return out;
  }
  field(c) {
    const f = c.field, id = this.id++, nm = `<w:alias w:val="${X(f.name).slice(0, 60)}"/><w:tag w:val="${X(f.name).slice(0, 60)}"/><w:id w:val="${1000 + id}"/>`, r = this.rpr({ ...c, u: f.under });
    if (f.type === 'check') { const p = this.rpr({ ...c, font: 'MS Gothic' }); return `<w:sdt><w:sdtPr>${p}${nm}<w14:checkbox><w14:checked w14:val="${f.on ? 1 : 0}"/><w14:checkedState w14:val="2612" w14:font="MS Gothic"/><w14:uncheckedState w14:val="2610" w14:font="MS Gothic"/></w14:checkbox></w:sdtPr><w:sdtContent><w:r>${p}<w:t>${f.on ? '☒' : '☐'}</w:t></w:r></w:sdtContent></w:sdt>`; }
    const blank = '\u2002'.repeat(Math.max(3, Math.min(60, Math.floor((f.x1 - f.x0) / (c.size * 0.5) * 0.9))));
    const kind = f.type === 'choice' ? `<w:dropDownList>${[...new Set(f.options)].map(o => `<w:listItem w:displayText="${X(o)}" w:value="${X(o)}"/>`).join('')}</w:dropDownList>` : f.multi ? '<w:text w:multiLine="1"/>' : '<w:text/>';
    const val = f.value ? f.value.split(/\r\n|\r|\n/).map(X).join('</w:t><w:br/><w:t xml:space="preserve">') : blank;
    return `<w:sdt><w:sdtPr>${r}${nm}${f.value ? '' : '<w:showingPlcHdr/>'}${kind}</w:sdtPr><w:sdtContent><w:r>${r}<w:t xml:space="preserve">${val}</w:t></w:r></w:sdtContent></w:sdt>`;
  }
  drawing(file, o, float) {
    const id = this.id++, w = Math.max(1, emu(o.x1 - o.x0)), h = Math.max(1, emu(o.y1 - o.y0)), rid = this.picture(file);
    const g = `<wp:docPr id="${id}" name="Picture ${id}"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
    if (!float) return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${w}" cy="${h}"/>${g}</wp:inline></w:drawing></w:r>`;
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="${o.behind ? 1 : 0}" locked="0" layoutInCell="0" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(o.x0)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(o.y0)}</wp:posOffset></wp:positionV><wp:extent cx="${w}" cy="${h}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/>${g}</wp:anchor></w:drawing></w:r>`;
  }
  tiny(before = 0, opt = '', inner = '') { return `<w:p><w:pPr>${opt}<w:spacing w:before="${tw(Math.max(0, before))}" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${inner}</w:p>`; }

  // blocks from top to bottom; y = where the pen is now
  blocks(list, floats, y, frame, o = {}) {
    let out = '', lastTable = false, brk = o.pageBreak ? '<w:pageBreakBefore/>' : '';
    let fl = floats.filter(f => f.file).map(f => this.drawing(f.file, f, true)).join('');
    if (fl && (!list.length || list[0].kind !== 'p')) { out += this.tiny(0, brk, fl); fl = ''; brk = ''; y += 1; }
    // items of a list stand exactly as far apart as they did, whatever the bullet's own letter type needs
    list.forEach((b, i) => { const n = list[i + 1]; if (b.kind === 'p' && b.label && b.n === 1 && n?.kind === 'p' && n.label && n.n === 1) { const d = n.y0 - b.y0; if (d >= b.size && d < (b.nat ||= b.H) + 0.6) { b.exact = n.exact = d; n.nat ||= n.H; b.H = n.H = d; } } });
    for (const b of list) {
      let gap = b.y0 - y;
      if ((brk || o.first) && gap > 4 && b.kind !== 'table' || o.head && gap > 3) { out += this.tiny(0, brk, fl); brk = fl = ''; y += 1; gap -= 1; o.head = o.first = false; }
      o.first = o.head = false;
      if (this.slack > 0 && !o.cell && gap > 3) { const k = Math.min(this.slack, gap * 0.45); this.slack -= k; gap -= k; y += k; }
      if (b.kind === 'table') {
        if (brk || lastTable || (!o.cell && gap > 1.5)) { const g = Math.max(0, gap - 1); out += this.tiny(g, brk); y += g + 1; brk = ''; }
        else if (o.cell && gap > 3) { out += this.tiny(gap - 1); y += gap; }
        out += this.table(b, frame); y = Math.max(y, y + (b.y1 - b.y0)); lastTable = true; continue;
      }
      lastTable = false;
      let before = Math.max(0, gap); if (before < 0.6) before = 0;
      if (b.kind === 'image') {
        const ind = b.align === 'left' && b.left > 1 ? `<w:ind w:left="${tw(b.left)}"/>` : '', jc = b.align !== 'left' ? `<w:jc w:val="${b.align}"/>` : '';
        out += `<w:p><w:pPr>${brk}<w:spacing w:before="${tw(before)}" w:after="0"/>${ind}${jc}</w:pPr>${fl}${b.file ? this.drawing(b.file, b) : ''}</w:p>`;
        y += before + (b.y1 - b.y0) + this.base.size * 0.25;
      } else if (b.kind === 'rule') {
        out += `<w:p><w:pPr>${brk}<w:pBdr><w:top w:val="single" w:sz="${Math.max(2, Math.min(96, Math.round(b.w * 8)))}" w:space="0" w:color="${b.color || 'auto'}"/></w:pBdr><w:spacing w:before="${tw(before)}" w:after="0" w:line="20" w:lineRule="exact"/><w:ind w:left="${tw(b.x0 - frame.x0)}" w:right="${tw(Math.max(-40, frame.x1 - b.x1))}"/></w:pPr>${fl}</w:p>`;
        y += before + 1 + b.w;
      } else {
        out += this.para(b, before, brk, fl); y += before + b.H;
      }
      fl = ''; brk = '';
    }
    if (o.cell && (lastTable || !out)) { out += out ? this.tiny(0) : `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/>${fl ? '' : '<w:rPr><w:sz w:val="8"/></w:rPr>'}</w:pPr>${fl}</w:p>`; }
    else if (!o.cell && brk) out += this.tiny(0, brk, fl);
    this.y = y; this.lastTable = lastTable;
    return out;
  }
  para(b, before, brk, extra = '') {
    let ppr = '', chars = b.chars, ind = {}, tabs = b.tabs.map(t => ({ ...t }));
    if (b.level) ppr += `<w:pStyle w:val="Heading${b.level}"/>`;
    ppr += brk;
    ind.left = Math.max(-60, b.left);
    if (b.tight && !b.rightInd) b = { ...b, rightInd: -2.5 };
    if (b.align === 'center' || b.align === 'right') ind = b.tight ? { left: -2.5 } : {};
    else if (b.label) {
      ind.left = Math.max(b.textX, b.left); ind.hang = ind.left - b.firstX;
      if (b.bullet) ppr += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${this.list(b.labelText, b.label[0])}"/></w:numPr>`;
      else { if (Math.abs(b.textX - ind.left) > 2) tabs.unshift({ x: b.textX }); chars = [...b.label, { tab: true }, ...chars]; }
    } else ind.first = b.firstX - b.left;
    if (tabs.length) ppr += `<w:tabs>${tabs.map(t => `<w:tab w:val="${t.right ? 'right' : 'left'}"${t.lead ? ' w:leader="dot"' : ''} w:pos="${tw(t.x)}"/>`).join('')}</w:tabs>`;
    const line = b.exact ? ` w:line="${tw(b.exact)}" w:lineRule="exact"` : Math.abs(b.mult - 1) > 0.035 ? ` w:line="${Math.round(240 * Math.max(0.7, Math.min(3, b.mult)))}" w:lineRule="auto"` : '';
    ppr += `<w:spacing w:before="${tw(before)}" w:after="0"${line}/>`;
    const L = tw(ind.left || 0), h = tw(ind.hang || 0), f = tw(ind.first || 0);
    if (Math.abs(L) > 8 || h || Math.abs(f) > 20 || b.bullet || b.rightInd) ppr += `<w:ind w:left="${Math.abs(L) > 8 ? L : 0}"${b.rightInd ? ` w:right="${tw(b.rightInd)}"` : ''}${h ? ` w:hanging="${Math.max(0, h)}"` : f > 20 ? ` w:firstLine="${f}"` : f < -20 ? ` w:hanging="${-f}"` : ''}/>`;
    if (b.align !== 'left') ppr += `<w:jc w:val="${b.align}"/>`;
    return `<w:p><w:pPr>${ppr}</w:pPr>${extra}${this.runs(chars, b.size)}</w:p>`;
  }
  list(ch, c) { const k = ch + '|' + (c.color || '') ; if (!this.lists[k]) this.lists[k] = { id: Object.keys(this.lists).length + 1, ch, color: c.color, font: ch === 'o' ? 'Courier New' : /[•·–◦]/.test(ch) ? 'Arial' : 'Segoe UI Symbol' }; return this.lists[k].id; }

  table(t, frame) {
    const nc = t.xs.length - 1, nr = t.ys.length - 1, w = t.xs.slice(1).map((x, i) => tw(x) - tw(t.xs[i]));
    const pad = t.bare ? 0 : 5.4, bd = (s, n) => s ? `<w:${n} w:val="single" w:sz="${Math.max(2, Math.min(48, Math.round(s.w * 8)))}" w:space="0" w:color="${s.color || 'auto'}"/>` : `<w:${n} w:val="nil"/>`;
    let out = `<w:tbl><w:tblPr><w:tblW w:w="${w.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblInd w:w="${tw(t.x0 - frame.x0 + (this.inCell ? 0 : 0))}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${tw(pad)}" w:type="dxa"/><w:right w:w="${tw(Math.min(pad, 2.6))}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map(v => `<w:gridCol w:w="${v}"/>`).join('')}</w:tblGrid>`;
    const own = Array.from({ length: nr }, () => Array(nc).fill(null)); for (const c of t.cells) for (let r = c.r; r < c.r + c.rs; r++) for (let k = c.c; k < c.c + c.cs; k++) own[r][k] = c;
    for (let r = 0; r < nr; r++) {
      let h = Math.max(1, t.ys[r + 1] - t.ys[r] - 0.35);
      if (this.slack > 0 && h > 11) { const k = Math.min(this.slack, h * 0.08); this.slack -= k; h -= k; }
      out += `<w:tr><w:trPr>${t.bare && nr === 1 ? '' : '<w:cantSplit/>'}${t.bare && nr === 1 ? '' : `<w:trHeight w:val="${tw(h)}" w:hRule="atLeast"/>`}${t.head && r < t.head ? '<w:tblHeader/>' : ''}</w:trPr>`;
      for (let k = 0; k < nc;) {
        const c = own[r][k]; if (!c) { out += '<w:tc><w:tcPr/><w:p/></w:tc>'; k++; continue; }
        const start = c.r === r, B = c.blocks, cp = c.pad ?? 0;
        let va = '', y = c.y0;
        if (c.turn) { va = '<w:vAlign w:val="center"/>'; y = B[0]?.y0 ?? 0; }
        else if (start && B.length && B.every(b => b.kind !== 'table')) {
          const top = B[0].y0 - c.y0, last = B[B.length - 1], bot = c.y1 - (last.kind === 'p' ? B[0].y0 + B.reduce((s, b, i) => s + (b.H || b.y1 - b.y0) + (i ? Math.max(0, b.y0 - B[i - 1].y1) : 0), 0) : last.y1);
          if (Math.abs(top - bot) < 3.2 && top > 1) { va = '<w:vAlign w:val="center"/>'; y = B[0].y0; }
          else if (bot < 2.5 && top > 6) { va = '<w:vAlign w:val="bottom"/>'; y = B[0].y0; }
          else if (top > 0) y = c.y0 + Math.max(0, Math.min(0.5, top)); // keep a hair of slack
        }
        const s = c.b;
        out += `<w:tc><w:tcPr><w:tcW w:w="${w.slice(c.c, c.c + c.cs).reduce((a, b) => a + b, 0)}" w:type="dxa"/>${c.cs > 1 ? `<w:gridSpan w:val="${c.cs}"/>` : ''}${c.rs > 1 ? `<w:vMerge${start ? ' w:val="restart"' : ''}/>` : ''}<w:tcBorders>${bd(s.top, 'top')}${bd(s.left, 'left')}${bd(s.bottom, 'bottom')}${bd(s.right, 'right')}</w:tcBorders>${c.shade && (c.shade !== 'FFFFFF' || this.bg) ? `<w:shd w:val="clear" w:color="auto" w:fill="${c.shade}"/>` : ''}${c.turn ? '<w:tcMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>' : Math.abs(cp - pad) > 0.3 ? `<w:tcMar><w:left w:w="${tw(cp)}" w:type="dxa"/>${cp < 1.5 ? '<w:right w:w="0" w:type="dxa"/>' : ''}</w:tcMar>` : ''}${c.turn ? `<w:textDirection w:val="${c.turn}"/>` : ''}${va}</w:tcPr>`;
        const keep = [this.y, this.lastTable];
        out += start ? this.blocks(B, c.floats, y, c.frame, { cell: true }) : '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>';
        [this.y, this.lastTable] = keep;
        out += '</w:tc>'; k = c.c + c.cs;
      }
      out += '</w:tr>';
    }
    return out + '</w:tbl>';
  }

  header(kind, name, body) { this.parts[name] = HEAD + `<w:${kind} ${NS}>${body || '<w:p/>'}</w:${kind}>`; }
  async file(body) {
    const zip = new globalThis.JSZip(), b = this.base, lists = Object.values(this.lists);
    const exts = [...new Set(this.media.map(m => m.ext))];
    zip.file('[Content_Types].xml', HEAD + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${exts.map(e => `<Default Extension="${e}" ContentType="image/${e}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${Object.keys(this.parts).map(n => `<Override PartName="/word/${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${n.startsWith('header') ? 'header' : 'footer'}+xml"/>`).join('')}</Types>`);
    zip.file('_rels/.rels', HEAD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`);
    zip.file('word/document.xml', HEAD + `<w:document ${NS}>${this.bg ? `<w:background w:color="${this.bg}"/>` : ''}<w:body>${body}</w:body></w:document>`);
    const F = X(b.font);
    zip.file('word/styles.xml', HEAD + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:cs="${F}" w:eastAsia="${F}"/><w:sz w:val="${Math.round(b.size * 2)}"/><w:szCs w:val="${Math.round(b.size * 2)}"/><w:lang w:val="${b.lang || 'en-ZA'}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${[1, 2, 3].map(n => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="${n - 1}"/></w:pPr></w:style>`).join('')}<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`);
    zip.file('word/settings.xml', HEAD + `<w:settings ${NS}>${this.bg ? '<w:displayBackgroundShape/>' : ''}<w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
    zip.file('word/numbering.xml', HEAD + `<w:numbering ${NS}>${lists.map(l => `<w:abstractNum w:abstractNumId="${l.id}"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${X(l.ch)}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="${l.font}" w:hAnsi="${l.font}" w:cs="${l.font}" w:hint="default"/><w:b w:val="0"/>${l.color ? `<w:color w:val="${l.color}"/>` : ''}</w:rPr></w:lvl></w:abstractNum>`).join('')}${lists.map(l => `<w:num w:numId="${l.id}"><w:abstractNumId w:val="${l.id}"/></w:num>`).join('')}</w:numbering>`);
    const rels = n => (this.rels[n] || []).map(r => `<Relationship Id="${r.id}" Type="${REL}/${r.type}" Target="${X(r.target)}"${r.ext ? ' TargetMode="External"' : ''}/>`).join('');
    const wrap = s => HEAD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${s}</Relationships>`;
    zip.file('word/_rels/document.xml.rels', wrap(`<Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${REL}/settings" Target="settings.xml"/><Relationship Id="rId3" Type="${REL}/numbering" Target="numbering.xml"/>${rels('document')}`));
    for (const [n, x] of Object.entries(this.parts)) { zip.file(`word/${n}.xml`, x); if (this.rels[n]) zip.file(`word/_rels/${n}.xml.rels`, wrap(rels(n))); }
    for (const m of this.media) zip.file('word/media/' + m.name, m.bytes);
    for (const n of Object.keys(zip.files)) if (zip.files[n].dir) delete zip.files[n]; // Word can refuse files with folder entries
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  }
}
export { tw, lineH };
