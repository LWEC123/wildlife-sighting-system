// Reads the words in Excel (.xlsx) and PowerPoint (.pptx) files. The SAME code runs in the browser (the
// "Work to check" screen shows the sheets and slides) and in the Cloud Function that prepares the
// suggestions (worksug.js). Both pass in JSZip. Values only: no formulas are run, no macros are touched.
(function (api) {
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LWECOfficeText = api;
})((function () {
  const MAX_PART = 30 * 1024 * 1024, MAX_ROWS = 400, MAX_COLS = 40, MAX_SHEETS = 30, MAX_SLIDES = 200;
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  function dec(s) {
    return String(s).replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => {
      if (e[0] !== '#') return ENT[e.toLowerCase()];
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    });
  }
  const attr = (tag, n) => { const m = tag.match(new RegExp('(?:^|\\s)' + n + '="([^"]*)"')); return m ? dec(m[1]) : ''; };
  // The text of every <t> (or <a:t>) in a piece of XML.
  function runs(xml, tag) { let s = ''; const re = new RegExp('<' + tag + '(?:\\s[^>]*)?>([^<]*)</' + tag + '>', 'g'); let m; while ((m = re.exec(xml))) s += m[1]; return dec(s); }
  async function part(zip, name) {
    const f = zip.file(name); if (!f) return '';
    if (f._data && f._data.uncompressedSize > MAX_PART) throw new Error('too-large');
    return f.async('string');
  }
  function colNo(ref) { let n = 0; for (const c of String(ref).replace(/[^A-Z]/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n; }

  // -> [{name, rows: [[text, ...], ...], more: true when rows were left out}]
  async function xlsx(JSZip, buf) {
    const zip = await JSZip.loadAsync(buf);
    const wb = await part(zip, 'xl/workbook.xml'), rels = await part(zip, 'xl/_rels/workbook.xml.rels');
    const target = {}; (rels.match(/<Relationship\s[^>]*>/g) || []).forEach(r => { target[attr(r, 'Id')] = attr(r, 'Target').replace(/^\/?(xl\/)?/, 'xl/'); });
    const strings = ((await part(zip, 'xl/sharedStrings.xml')).replace(/<rPh[\s\S]*?<\/rPh>/g, '').match(/<si>[\s\S]*?<\/si>|<si\/>/g) || []).map(s => runs(s, 't'));
    const out = [];
    for (const sh of (wb.match(/<sheet\s[^>]*>/g) || []).slice(0, MAX_SHEETS)) {
      if (/^(hidden|veryHidden)$/.test(attr(sh, 'state'))) continue;
      const xml = await part(zip, target[attr(sh, 'r:id')] || ''), rows = []; let more = false;
      const re = /<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g; let m;
      while ((m = re.exec(xml))) {
        if (rows.length >= MAX_ROWS) { more = true; break; }
        const row = []; const rc = /<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g; let c;
        while ((c = rc.exec(m[1]))) {
          const at = c[1] || '', col = colNo(attr(at, 'r')) || row.length + 1; if (col > MAX_COLS || !c[2]) continue;
          const t = attr(at, 't'), v = (c[2].match(/<v(?:\s[^>]*)?>([^<]*)<\/v>/) || [])[1];
          let x = t === 's' ? strings[+v] || '' : t === 'inlineStr' ? runs(c[2], 't') : t === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : v == null ? '' : dec(v);
          if (!t && /^-?\d+\.\d{3,}(E-?\d+)?$/i.test(x)) x = String(Math.round(+x * 100) / 100);   // 1234.5000000001
          while (row.length < col - 1) row.push('');
          row[col - 1] = x;
        }
        if (row.some(x => String(x).trim())) rows.push(row);
      }
      out.push({ name: attr(sh, 'name'), rows, more });
    }
    return out;
  }
  // -> [{n, text: 'one line per paragraph', notes}]
  async function pptx(JSZip, buf) {
    const zip = await JSZip.loadAsync(buf), out = [];
    const paras = xml => (xml.match(/<a:p(?:\s[^>]*)?>[\s\S]*?<\/a:p>/g) || []).map(p => runs(p, 'a:t').trim()).filter(Boolean).join('\n');
    const names = Object.keys(zip.files).map(f => f.match(/^ppt\/slides\/slide(\d+)\.xml$/)).filter(Boolean).sort((a, b) => a[1] - b[1]).slice(0, MAX_SLIDES);
    for (const m of names) out.push({ n: out.length + 1, text: paras(await part(zip, m[0])) });
    return out;
  }
  const sheetsText = list => list.map(s => 'SHEET "' + s.name + '"\n' + s.rows.map(r => r.join(' | ')).join('\n') + (s.more ? '\n(more rows not shown)' : '')).join('\n\n');
  const slidesText = list => list.map(s => 'SLIDE ' + s.n + '\n' + s.text).join('\n\n');
  return { xlsx, pptx, sheetsText, slidesText };
})());
