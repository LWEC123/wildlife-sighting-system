// PDF to Word (pdf/): makes small PDFs, puts them through the real page and looks inside the Word files.
//   node functions/test/pdf-word-check.js      Needs Playwright only: no emulators, nothing leaves this computer.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '../..'), TYPES = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png' };
const FORM = `<body style="font:12pt Arial"><h1 style="font-size:22pt">Student report</h1><p>Hierdie brief bevestig die inskrywing van die student by die kollege.</p>
<table style="border-collapse:collapse" border="1" cellpadding="6"><tr><td>Name</td><td>Result</td></tr><tr><td>Lion</td><td>Competent</td></tr></table><ul><li>First point</li><li>Second point</li></ul></body>`;
(async () => {
  const s = http.createServer((q, r) => { let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split(/[?#]/)[0]))); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch(), c = await b.newContext(), mk = await c.newPage(), outside = [];
  await mk.setContent(FORM); const pdf = await mk.pdf({ format: 'A4' });
  if (process.env.SAVE) fs.writeFileSync(process.env.SAVE + '/check.pdf', pdf);
  // the same page as a photograph, the way a scanner saves it
  await mk.setViewportSize({ width: 794, height: 1123 }); await mk.setContent(FORM);
  const big = await b.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 3 }), bp = await big.newPage(); await bp.setContent(FORM);
  const photo = (await bp.screenshot()).toString('base64'); 
  await mk.setContent(`<body style="margin:0"><img style="width:210mm;height:296mm" src="data:image/png;base64,${photo}">`); const scan = await mk.pdf({ format: 'A4', printBackground: true });
  if (process.env.SAVE) fs.writeFileSync(process.env.SAVE + '/check_scan.pdf', scan);
  const p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('request', q => { const u = q.url(); if (!u.startsWith(`http://127.0.0.1:${s.address().port}/`) && !/^(blob|data):/.test(u)) outside.push(u); });
  await p.goto(`http://127.0.0.1:${s.address().port}/pdf/`);
  await p.setInputFiles('#file', [{ name: 'report.pdf', mimeType: 'application/pdf', buffer: pdf }, { name: 'scan.pdf', mimeType: 'application/pdf', buffer: scan }, { name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') }]);
  await p.waitForFunction(() => document.querySelectorAll('.save, .err').length === 3, null, { timeout: 120000 });
  const xml = await p.evaluate(async () => Promise.all([...document.querySelectorAll('.save')].map(async a => (await JSZip.loadAsync(await (await fetch(a.href)).blob())).file('word/document.xml').async('string'))));
  const plain = x => x.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  assert.equal(xml.length, 2);
  for (const [i, x] of xml.entries()) { const t = plain(x); for (const w of ['Student report', 'inskrywing', 'Competent', 'Second point']) assert(t.includes(w), `file ${i}: "${w}" is missing from:\n${t}`); assert((x.match(/<w:tr>/g) || []).length === 2, `file ${i}: the table should have 2 rows`); }
  assert(/<w:pStyle w:val="Heading1"\/>/.test(xml[0]) && /<w:numPr>/.test(xml[0]), 'heading and bullets');
  assert(/isn't a PDF/.test(await p.textContent('.err')), 'a broken file gets a clear message');
  assert(/is a scan/.test(await p.textContent('#list')), 'a scan carries a warning');
  assert.deepEqual(outside, [], 'nothing may be sent outside this website'); assert.deepEqual(errors, []);
  console.log('PDF to Word: all checks passed'); await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
