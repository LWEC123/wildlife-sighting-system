// Emulator UI check of "📥 Work to check" (26 Dec 2026, all courses): the list, the one-screen view, the
// suggestions (WORKSUG_FAKE=1 stand-in), Accept / Send back / Next item, the practice learner, the help
// steps and the guided tour. Also takes the pictures for help/assessor/ when PICS is a folder.
//   WORKSUG_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
//     --only functions,firestore,auth,storage "node functions/test/work-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765, FBJS (firebase npm package) and
// PDFJS (pdfjs-dist 3.11.174 npm package).
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getStorage } = require('firebase-admin/storage');
const { chromium } = require('playwright');
const assert = require('assert'), JSZip = require('jszip'), fs = require('fs');
initializeApp({ projectId: 'demo-lwec', storageBucket: 'demo-lwec.appspot.com' });
const db = getFirestore(), auth = getAuth(), bucket = getStorage().bucket(), OUT = process.env.SP || '.', PICS = process.env.PICS;
const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n), T = 'KM01-IAC0201', T2 = 'KM01-IAC0304*';
const docx = async body => { const z = new JSZip();
  z.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body.map(x => '<w:p><w:r><w:t>' + x + '</w:t></w:r></w:p>').join('') + '</w:body></w:document>'); return z.generateAsync({ type: 'nodebuffer' }); };
const xlsx = async () => { const z = new JSZip();
  z.file('xl/workbook.xml', '<workbook><sheets><sheet name="Day fee" r:id="r1"/></sheets></workbook>'); z.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>');
  z.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row><c r="A1" t="inlineStr"><is><t>Guide per day &lt;img src=x onerror=window.HACK=1&gt;</t></is></c><c r="B1"><v>1200</v></c><c r="L1" t="inlineStr"><is><t>DOCRATS HUNTING SAFARI (7 DAY HUNT)</t></is></c><c r="AC1" t="inlineStr"><is><t>All inclusive package with accommodation, meals, tracking, skinning and cold room for one hunter</t></is></c><c r="AF1" t="inlineStr"><is><t>JXS Cape buffalo</t></is></c></row></sheetData></worksheet>'); return z.generateAsync({ type: 'nodebuffer' }); };
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'sam@test.local', password: 'secret123', displayName: 'Sam Example' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' }); await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('users/' + stu.uid).set({ name: 'Sam Example', role: 'student' });
  await db.doc('enrol/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', prog: 'NVC', name: 'Sam Example', email: stu.email, active: true, code: 'X', at: t(40 * D) });
  await db.doc('agree/' + stu.uid).set({ uid: stu.uid, name: 'Sam Example', at: t(40 * D) });
  await db.doc('courses/us900026').set({ code: 'SP900026', title: 'New Venture Creation', nmods: 2, published: true, titles: ['KM-01 Introduction to entrepreneurship', 'KM-02 Developing a new business idea'],
    tagkey: { [T]: 'KM-01 IAC0201: Explain the importance of understanding your own strengths and weaknesses', [T2]: 'KM-01 IAC0304: Explain the importance of knowing your competitors' } });
  for (const m of ['m01', 'm02']) await db.doc('courses/us900026/modules/' + m).set({ title: m === 'm01' ? 'KM-01 Introduction to entrepreneurship' : 'KM-02 Developing a new business idea', prev: m === 'm01' ? '' : 'm01' });
  const qa = [{ n: 1, type: 'WRITTEN', q: 'Why must an outfitter know their own weaknesses before starting?', a: 'So they know.', s: 1, max: 4, tags: [T] }, { n: 2, type: 'WRITTEN', q: 'Why must you know your competitors?', a: 'Prices.', s: 1, max: 4, tags: [T2] }];
  const mk = { outcome: 'C', by: 'E.Z. Wessels', reg: '613', at: t(9 * D), total: 2, max: 8 };
  await db.doc('results/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', passed: { m01: true }, marks: { m01: mk }, hist: { m01: [Object.assign({ qa, ver: 'A' }, mk)] } });
  const gap = (n, own) => ({ at: t(n), own, ans: [{ m: 'm01', n: 1, q: qa[0].q, a: 'If I am weak with money I can price hunts too low and lose money.' }], tries: 1, decl: true });
  await db.doc('progress/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', totalSec: 100, mods: { m01: { submittedAt: t(10 * D) }, m02: { submittedAt: t(3 * D), answers: '1. b' } },
    gaps: { [T]: gap(5 * D, 'I track well but I am slow on a computer, so I will do a course.'), [T2]: gap(4 * D, 'I will phone three outfitters near me and compare their day fees.') } });
  await db.doc('enrol/us335815_' + stu.uid).update({ notice: { id: 'n1', text: 'College news', by: 'LWEC', at: t(3 * D) } });
  await db.doc('users/two').set({ name: 'Thandi Second', role: 'student' }); await db.doc('enrol/us335815_two').set({ uid: 'two', cid: 'us335815', prog: 'NVC', name: 'Thandi Second', email: 'two@test.local', active: true, code: 'Y', at: t(40 * D) });
  await db.doc('evidence/evtwo').set({ uid: 'two', cid: 'us900026', us: 'SP900026', slot: '', title: 'Notes', name: 'notes.mp4', type: 'video/mp4', path: 'evidence/two/notes.mp4', url: 'https://example.test/two', studentName: 'Thandi Second', at: t(1 * D) });
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), FB = process.env.FBJS, errs = [];
  const pdfPage = await b.newPage(); await pdfPage.setContent('<h1>Stage 6: My brochure</h1><p>Five-day plains game hunt.</p>'); const pdf = await pdfPage.pdf(); await pdfPage.close();
  const up = async (id, n, o, buf) => { const path = 'evidence/' + stu.uid + '/NVC/SP900026/' + id + '_' + o.name; if (buf) await bucket.file(path).save(buf, { contentType: o.type });
    await db.doc('evidence/' + id).set(Object.assign({ uid: stu.uid, cid: 'us900026', us: 'SP900026', slot: 'U-WB', title: 'Workplace Phase evidence', note: 'PoE task', path, url: 'https://example.test/' + id, size: (buf || '').length, studentName: 'Sam Example', at: t(n) }, o)); };
  await up('evword', 2.5 * D, { name: 'Sam prices.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }, await docx(['My price list', 'Day fee R4 500']));
  await up('evpdf', 2 * D, { name: 'Brochure.pdf', type: 'application/pdf', stage: 6, part: 'brochure', partTitle: 'Stage 6: Brochure', origName: 'IMG_01.pdf' }, pdf);
  await up('evxls', 1.5 * D, { name: 'Calculator.xlsx', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }, await xlsx());
  await up('evid', 1.2 * D, { name: 'ID copy.pdf', type: 'application/pdf', slot: '' }, pdf);
  await up('evgen', 1.1 * D, { name: 'scan0001.pdf', type: 'application/pdf', slot: '' }, pdf);
  await up('evvid', 1.05 * D, { name: 'talk.mp4', type: 'video/mp4' });
  await db.doc("evidence/x');window.HACK=1;('").set({ uid: stu.uid, name: 'bad.pdf', us: 'SP900026', at: t(D), path: 'evidence/' + stu.uid + '/x' });

  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/3\.11\.174\/(.*)$/, r => r.fulfill({ path: process.env.PDFJS + '/build/' + r.request().url().split('/').pop(), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  const pg = await ctx.newPage(); pg.setDefaultTimeout(12000); pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); }); pg.on('dialog', d => d.accept());
  const pic = async (name, sel, pad = 8, maxH = 420, more = 0) => { if (!PICS) return; const e = pg.locator(sel).first(); await e.evaluate(x => { x.scrollIntoView({ block: 'center' }); document.getElementById('toast').classList.remove('show'); }); await pg.waitForTimeout(500); const r = await e.boundingBox(), V = pg.viewportSize();
    const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad); await pg.screenshot({ path: PICS + '/' + name + '.png', clip: { x, y, width: Math.min(V.width - x, r.width + 2 * pad), height: Math.min(V.height - y, r.height + 2 * pad + more, maxH) } }); };
  const text = sel => pg.textContent(sel), until = (f, a) => pg.waitForFunction(f, a, { timeout: 25000 });
  const has = (sel, re) => until(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).textContent || ''), [sel, re.source]);

  const yes = '#wkBtns .btn.secondary', no = '#wkBtns .btn.danger', go = () => pg.click('#wkGo');
  const why = () => pg.$$eval('#wkWhy optgroup', g => g.map(x => [x.label, [...x.children].map(o => o.value)]));
  const pick = re => pg.evaluate(r => { const s = document.getElementById('wkWhy'), o = [...s.options].find(x => new RegExp(r).test(x.value) && !x.disabled); if (!o) throw new Error('no option ' + r); s.value = o.value; s.dispatchEvent(new Event('change')); }, re.source);
  // ---- first sign-in: the tour starts by itself, on the Work to check page ----
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.fill('#li_email', 'limpopowt@gmail.com'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForSelector('#tourBox:not([hidden])', { timeout: 30000 });
  assert.ok(await pg.isVisible('#tab-check'), 'staff land on Work to check');
  const badge = await text('#checkBadge');
  let n = 0; for (; n < 20 && await pg.isVisible('#tourBox'); n++) {
    await pg.waitForTimeout(300);
    const st = await pg.evaluate(() => { const a = document.getElementById('tourBox').getBoundingClientRect(), s = document.getElementById('tourSpot'), r = s.getBoundingClientRect(); return { t: document.querySelector('#tourBox .tt').textContent, spot: !s.hidden && r.width > 20 && r.height > 15, inside: a.left >= 0 && a.top >= 0 && a.right <= innerWidth + 1 && a.bottom <= innerHeight + 1, cover: Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left)) * Math.max(0, Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top)) / (r.width * r.height || 1) }; });
    console.log('tour', n + 1, JSON.stringify(st)); assert.ok(st.spot && st.inside && st.cover < .35, 'the tour points at ' + st.t);
    if (n === 5 || n === 7) await pg.screenshot({ path: OUT + '/tour-' + n + '.png' });
    await pg.click('#tourNext');
  }
  assert.strictEqual(n, 9); assert.ok(!await pg.isVisible('#wkModal'));

  // ---- the list: one block per student ----
  await pg.waitForSelector('#ckList .ckgrp'); assert.strictEqual(await pg.locator('#ckList .ckgrp').count(), 2); assert.strictEqual(badge, '10');
  assert.match(await text('#ckList .ckgrp'), /Sam Example.*6 files · 2 gap answers · 1 test.*Waiting 5 days.*Check Sam's work/s);
  await pg.click('#ckList .ckgrp summary'); const rows = await pg.$$eval('#ckList .ckgrp:first-of-type .ckrow', x => x.map(r => r.textContent.replace(/\s+/g, ' ')));
  console.log(rows.join('\n')); assert.strictEqual(rows.length, 9); assert.match(rows[0], /Gap answer: .*strengths and weaknesses/); assert.match(rows[2], /Stage 6: Brochure/); assert.match(rows[3], /Sam prices/); assert.match(rows[8], /Test/); assert.ok(!rows.some(r => /bad\.pdf/.test(r)));
  await pg.click('#ckList .ckgrp summary'); await pg.evaluate(() => document.getElementById('toast').classList.remove('show')); await pg.waitForTimeout(400);
  await pg.screenshot({ path: OUT + '/check-list.png' }); await pic('check-1', '#ckList .ckgrp'); await pic('check-4', '#tab-check .btnrow', 4);
  // what is on the screen in each step, as a new assessor sees it
  const seen = () => pg.$$eval('#wkFoot button, #wkFoot select, #wkFoot input, #wkFoot textarea', a => a.filter(x => x.offsetParent && !x.closest('details:not([open])')).map(x => x.id || x.textContent));

  // ---- a new assessor: only the biggest button of each step, nothing typed ----
  await pg.click('#ckList .ckgo'); await has('#wkSug', /Suggested decision: ✔ Gap closed/); assert.match(await text('#wkCount'), /^1 of 8$/); assert.match(await text('#wkSteps .on'), /Read/);
  assert.deepStrictEqual(await seen(), ['wkRead', 'Skip for now']); assert.match(await text('#wkSug'), /Ready comment for Sam:You now explain/); assert.ok(!await pg.isVisible('#wkSug h4'), 'the rest is behind Show details');
  assert.match(await text('#wkLeft'), /slow on a computer/); assert.strictEqual(await pg.locator('#wkLeft .wkmark .pill').count(), 2); assert.match(await text('#wkSug'), /Judge the answers together/);
  await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '/item-gap.png' });
  await pg.click('#wkHowTo'); assert.match(await text('#wdBody'), /Together, the answers cover the whole question[^]*Oral questioning/); await pg.locator('#wdBody table').scrollIntoViewIfNeeded(); await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '/decide.png' }); await pg.keyboard.press('Escape'); assert.ok(await pg.isVisible('#wkModal'));
  await pg.click('#wkRead'); assert.deepStrictEqual(await seen(), ['← Back', '✔ Gap closed', '↩ Send back: try again']); assert.match(await text('#wkFoot'), /Nothing is sent yet/); await pg.screenshot({ path: OUT + '/step-2.png' });
  await pg.click(yes); assert.deepStrictEqual(await seen(), ['wkNote', '← Back', 'wkGo']); assert.match(await pg.inputValue('#wkNote'), /You now explain/); assert.match(await text('#wkDec'), /Sam will read exactly this/); await pg.screenshot({ path: OUT + '/gap-close.png' });
  await go(); await has('#wkFoot', /Done: the gap is closed/); assert.deepStrictEqual(await seen(), ['↩ Undo', 'wkNext']); await pg.screenshot({ path: OUT + '/done.png' });
  const res = async f => { let r; for (let i = 0; i < 25; i++) { r = (await db.doc('results/us900026_' + stu.uid).get()).data(); if (f(r)) return r; await new Promise(z => setTimeout(z, 200)); } throw new Error('results ' + JSON.stringify([r.gaps, r.gapLog])); };
  let r = await res(x => x.gaps && x.gaps[T]); assert.strictEqual(r.gaps[T].st, 'closed'); assert.match(r.gaps[T].note, /You now explain/); assert.strictEqual(r.gapLog.length, 1);
  // undo: the gap waits again, the words are kept, and it can be decided again
  await pg.click('#wkFoot button:has-text("Undo")'); await has('#wkSteps .on', /Decide/); r = await res(x => !x.gaps[T]); assert.strictEqual(r.gapLog.length, 0); await has('#checkBadge', /^10$/);
  await pg.click(yes); assert.match(await pg.inputValue('#wkNote'), /You now explain/); await go(); await has('#wkFoot', /Done/); await res(x => x.gaps[T]);
  // ---- an outcome code with a star can be saved too; "try again"; a box that was emptied stays empty ----
  await pg.click('#wkNext'); await has('#wkLeft', /knowing your competitors/); await has('#wkSug', /Gap closed/); await pg.click('#wkRead');
  await pg.click(no); await pg.fill('#wkNote', ''); await go(); assert.match(await text('#toast'), /Choose a reason first/); const long = 'Say what you will do with their prices.' + ' Phone three outfitters and write down what each one charges.'.repeat(12) + ' Not sure? Press "I\'m stuck" and we will help you.'; await pg.fill('#wkNote', long); assert.strictEqual(await pg.inputValue('#wkNote'), long); await go(); await has('#wkFoot', /Done: sent back to Sam/);
  r = await res(x => x.gaps[T2]); assert.strictEqual(r.gaps[T2].st, 'again'); assert.strictEqual(r.gaps[T2].note, long, 'a long comment is saved in full');

  // ---- files, in stage order ----
  await pg.click('#wkNext'); await has('#wkTitle', /Stage 6: Brochure/); await pg.waitForSelector('#wkLeft .pg canvas', { timeout: 20000 }); await has('#wkSug', /Suggested decision/); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '/item-pdf.png' });
  await pg.click('#wkInfo summary'); assert.match(await text('#wkInfo'), /This file must contain[^]*In the file[^]*Ask the learner/); await pg.click('#wkRead'); await pg.click(no); await pg.click('#wkMore summary');
  assert.match((await why())[1][0], /What this document must contain/); await pg.click('.wkback'); await pg.click(yes); await go(); await has('#wkFoot', /Done: accepted/);
  await pg.click('#wkNext'); await has('#wkLeft', /Sam prices/); await has('#wkSug', /Suggested decision: ↩ Send back/); await pg.waitForSelector('#wkLeft iframe'); assert.strictEqual(await pg.getAttribute('#wkLeft iframe', 'sandbox'), '');
  await pg.frameLocator('#wkLeft iframe').getByText('Day fee R4 500').waitFor({ timeout: 10000 }); assert.match(await text('#wkInfo'), /What the task asks: Workplace Phase evidence/); assert.ok(!/…|\.\.\./.test(await pg.$eval('#wkSug', x => [...x.children].filter(y => y.tagName !== 'DETAILS').map(y => y.textContent).join(' '))), 'no line is cut off');
  await pg.evaluate(() => document.getElementById('toast').classList.remove('show')); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '/item-word.png' });
  assert.match(await text('#wkWhyNow'), /Why: The income/); assert.match(await text('#wkDoubt'), /One doubt to check yourself:The October special/);
  await pg.click('#wkRead'); await pg.click(no); assert.match(await pg.inputValue('#wkNote'), /^Well done, Sam\. Your day fee is clear\.\nTo finish, please do this:\n\n1\. Add[^\n]*\n2\. Add the date of your interview\.\n3\. Upload[^\n]*\n\nNot sure\?[^\n]*$/); await pg.screenshot({ path: OUT + '/complete.png' });
  // change or add something: a reason becomes a step; written again with a fact; own words are not lost
  await pg.click('#wkMore summary'); const G = await why(); console.log(G.map(g => g[0] + ': ' + g[1].length).join(' | ')); assert.match(G[0][1][0], /Add your income/); assert.match(G[1][0], /Something is missing/);
  await pick(/add your name and the date/); assert.match(await pg.inputValue('#wkNote'), /\n3\. Please add your name and the date\.\n4\. Upload/); await pg.screenshot({ path: OUT + '/send-back.png' });
  await pg.fill('#wkFact', 'I was the outfitter in this interview.'); await pg.click('#wkFactGo'); await until(() => !/2\. Add the date of/.test(document.getElementById('wkNote').value)); assert.match(await pg.inputValue('#wkNote'), /1\. Add your income[^\n]*\n2\. Please add your name[^\n]*\n3\. Upload/); assert.match(await text('#wkSug'), /You added: I was the outfitter/);
  await pg.fill('#wkNote', 'Add your income and expenditure statement and your trial balance.\nPhone me if you need help.'); await pg.fill('#wkFact', 'Another fact.'); await pg.click('#wkFactGo'); await has('#wkSug', /You added: Another fact/); assert.match(await pg.inputValue('#wkNote'), /^Add your income/, 'own words are not lost');
  await go(); await has('#wkFoot', /Done: sent back to Sam/);
  await pg.click('#wkNext'); await has('#wkLeft', /Sheet: Day fee/);
  const cells = await pg.$$eval('#wkLeft .wksheet tr:first-child td', a => a.map(x => [x.offsetWidth, x.offsetHeight])); assert.strictEqual(cells.length, 5, 'empty columns are left out'); assert.ok(cells.every(c => c[0] >= 70 && c[1] < 130), 'words are not broken into letters ' + JSON.stringify(cells));
  assert.ok(await pg.$eval('#wkLeft .wksheet', x => x.scrollWidth > x.clientWidth && x.offsetWidth <= document.querySelector('#wkLeft').clientWidth), 'the sheet scrolls sideways'); await pg.screenshot({ path: OUT + '/sheet.png' }); assert.match(await text('#wkLeft'), /<img src=x/); assert.match(await text('#wkLeft'), /1200/);
  // skip; a file without suggestions opens the list of reasons by itself
  await pg.click('.wkback'); await has('#wkSug', /personal or signed document/); await pg.click('#wkRead'); await pg.click(no); assert.match(await text('#wkSay'), /no ready comment/); assert.ok(await pg.isVisible('#wkWhy')); assert.match((await why())[0][0], /Something is missing/); await pg.click('.wkback'); await pg.click('.wkback');
  await pg.click('.wkback'); await has('#wkSug', /not uploaded under a task/); await pg.click('#wkSug button:has-text("Get suggestions")'); await has('#wkSug', /In the file/);
  await pg.click('.wkback'); await has('#wkSug', /video or sound/); await pg.click('.wkback');

  // ---- the last screen: one message ----
  await pg.waitForSelector('#wkMsg'); assert.match(await text('#wkDone'), /4 checked, 4 still to do/); const msg = await pg.inputValue('#wkMsg'); console.log(msg);
  assert.match(msg, /^Hello Sam\. Your assessor has checked 4 pieces of your work\.\n\n✔ Accepted, well done:\n• Gap plan: [^\n]*\n• Stage 6: Brochure\n\n↩ Please fix these 2, one at a time:\n\n📌 Gap plan[^\n]*\nSay what[^\n]*\n\n📌 Workplace Phase evidence[^\n]*\nAdd your income[^]*Not sure\?/);
  await pg.screenshot({ path: OUT + '/finish.png' }); await pg.click('#wkMsgGo'); await has('#wkDone', /You are finished with Sam/); await pg.screenshot({ path: OUT + '/finish-2.png' }); assert.match(await text('#wkDone'), /1 test to mark/);
  const enr = async () => (await db.doc('enrol/us335815_' + stu.uid).get()).data(); assert.strictEqual((await enr()).checked.text, msg); assert.strictEqual((await enr()).notice.text, 'College news', 'the college\'s own pop-up stays');
  // undo after the message: the message is written again without it, the file waits again
  await pg.click('#wkDone .wklog:has-text("Brochure") button'); await has('#wkTitle', /Brochure/); for (let i = 0; i < 25 && /Brochure/.test((await enr()).checked.text); i++) await pg.waitForTimeout(200); assert.match((await enr()).checked.text, /checked 3 pieces/); assert.ok(!('review' in (await db.doc('evidence/evpdf').get()).data()), 'the student can still remove the file');
  await pg.click(yes); await go(); await has('#wkFoot', /Done/);
  // closing with a decision the student was not told about: the message is offered once
  await pg.click('#wkModal button:has-text("Close")'); await has('#wkDone', /Send Sam one message/); await pg.click('#wkModal button:has-text("Close")'); assert.ok(await pg.isVisible('#tab-check')); await has('#ckUndo', /Just decided/); await pg.screenshot({ path: OUT + '/list-undo.png' }); await pic('check-3', '#ckUndo', 6);
  const evs = {}; (await db.collection('evidence').get()).docs.forEach(d => { evs[d.id] = (d.data().review || {}).status; });
  assert.strictEqual(evs.evword, 'redo'); assert.match((await db.doc('evidence/evword').get()).data().review.comment, /^Add your income.*\nPhone me/); assert.strictEqual(evs.evpdf, 'accepted'); assert.strictEqual(evs.evid, undefined); assert.strictEqual(await text('#checkBadge'), '6');
  // a reading that fails says so, with a code, and keeps the earlier suggestion
  await pg.evaluate(id => window.wkOpenEv(id), 'evword'); await has('#wkSug', /Suggested decision/); await db.doc('worksug/ev_evword').update({ fact: 'BREAK' }); await pg.click('#wkInfo summary'); await pg.click('#wkSug button:has-text("Look again")'); await has('#wkFailed', /earlier one.*E400/); await pg.click('#wkModal button:has-text("Close")');
  // the test opens on the Marking page; the next student
  await pg.click('#ckList .ckgrp summary'); await pg.click('#ckList .ckrow .ckrow:has-text("Test") .btn'); await pg.waitForSelector('#tab-marking:not([hidden]) #markList .mksel'); assert.ok(!await pg.isVisible('#wkModal')); await pg.screenshot({ path: OUT + '/marking.png' });
  await pic('marking-3', '#markList .sub-entry .btnrow:has(button:text-is("Not yet competent")), #markList .sub-entry .btnrow:has-text("Not yet competent")', 6);
  await pg.click('#markList .mksel button:has-text("Work to check")');
  // the lines stay apart in the printed PoE and on the student's own page
  const steps = 'Well done, Sam.\nPlease do this:\n\n1. Add your trial balance.\n2. Upload it again.\n\nNot sure? Press "I\'m stuck".';
  await db.doc('evidence/evpdf').update({ 'review.status': 'redo', 'review.comment': steps }); await db.doc('results/us900026_' + stu.uid).update({ passed: { m01: true, m02: true } });
  const apart = p => p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; for (let n; (n = w.nextNode());) if (/1\. Add your trial balance/.test(n.data) && n.parentElement.tagName !== 'TEXTAREA') out.push(getComputedStyle(n.parentElement).whiteSpace); return out; });
  await pg.evaluate(u => { window.print = () => {}; window.showTab('monitor'); window.stuCourse(u, 'us900026'); }, stu.uid); await pg.waitForSelector('#stuDetail:not([hidden])'); await pg.evaluate(u => window.printPoE(u), stu.uid);
  await pg.waitForFunction(() => /1\. Add your trial balance/.test(document.getElementById('slips').textContent), null, { timeout: 30000 }); const pr = await apart(pg); console.log('printed PoE:', pr); assert.ok(pr.length && pr.every(x => /pre-line/.test(x))); await pg.evaluate(() => { document.getElementById('slips').innerHTML = ''; window.closeStu(); window.showTab('check'); });
  const sctx = await b.newContext({ viewport: { width: 900, height: 1000 } }); await sctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, x => x.fulfill({ path: FB + '/' + x.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const sp = await sctx.newPage(); await sp.goto('http://127.0.0.1:8765/LWECCourses.html'); await sp.waitForSelector('#li_email', { state: 'visible', timeout: 30000 }); await sp.fill('#li_email', stu.email); await sp.fill('#li_pass', 'secret123'); await sp.click('#li_btn');
  await sp.waitForSelector('#ntModal:not([hidden])', { timeout: 20000 }); assert.match(await sp.textContent('#ntBody'), /checked 3 pieces/); await sp.screenshot({ path: OUT + '/student-pop.png' });
  await sp.click('#ntModal .btn:has-text("read it")'); assert.match(await sp.textContent('#ntBody'), /College news/); await sp.click('#ntModal .btn:has-text("read it")'); assert.ok(!await sp.isVisible('#ntModal')); let st = []; for (let i = 0; i < 100 && !st.length; i++) { st = await apart(sp); if (!st.length) await sp.waitForTimeout(250); } console.log('student page:', st); await sp.screenshot({ path: OUT + '/student.png', fullPage: true }); assert.ok(st.length && st.every(x => /pre/.test(x))); await sctx.close();
  await db.doc('results/us900026_' + stu.uid).update({ passed: { m01: true } }); await pg.waitForTimeout(800);
  // the browser cannot read the stored suggestions, and a learner cannot ask for them
  const lctx = await b.newContext(); await lctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, x => x.fulfill({ path: FB + '/' + x.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const lp = await lctx.newPage(); await lp.goto('http://127.0.0.1:8765/404.html');
  const tok = await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: stu.email, password: 'secret123', returnSecureToken: true }) })).json();
  const H = { authorization: 'Bearer ' + tok.idToken, 'content-type': 'application/json' };
  assert.strictEqual((await fetch('http://127.0.0.1:8080/v1/projects/demo-lwec/databases/(default)/documents/worksug/ev_evpdf', { headers: H })).status, 403);
  assert.strictEqual((await fetch('http://127.0.0.1:5001/demo-lwec/africa-south1/workSuggest', { method: 'POST', headers: H, body: '{"data":{"id":"evpdf"}}' })).status, 403);

  // ---- practice: nothing is saved ----
  const all = async () => { const o = {}; for (const c of await db.listCollections()) for (const d of (await c.get()).docs) if (c.id !== 'sessions') o[d.ref.path] = JSON.stringify(d.data()); return o; };
  await pg.waitForTimeout(800); const before = await all();
  await pg.click('#ckPrac'); await has('#ckList', /This learner is made up/); assert.strictEqual(await text('#checkBadge'), '6', 'practice work is not counted');
  await pg.screenshot({ path: OUT + '/practice.png' }); await pic('check-2', '#ckList .ckgo', 10);
  await pg.click('#ckList .ckgo'); await has('#wkLeft', /price my hunts too low/); await pg.click('#wkRead'); await pg.click(yes); await go(); await pg.click('#wkNext');
  await has('#wkSug', /Suggested decision: ↩ Send back/); await pic('item-1', '#wkModal', 0, 860); await pic('item-2', '#wkSug', 6, 460); await pg.click('#wkRead'); await pic('item-3', '#wkFoot', 0);
  await pg.click(no); await pic('item-4', '#wkFoot', 0); await go(); await has('#wkFoot', /Practice: nothing was saved/); await pic('item-5', '#wkFoot', 0);
  await pg.click('#wkNext'); await has('#wkTot', /6 \/ 7/); await pic('marking-2', '#wkLeft .mq', 6); await pg.screenshot({ path: OUT + '/practice-test.png' }); await pg.click('#wkRead'); await pg.click(yes); await go();
  await pg.click('#wkNext'); await has('#wkDone', /All of the practice learner's work is checked/); await pic('item-6', '#wkDone>div', 0, 700); await pg.screenshot({ path: OUT + '/practice-end.png' }); await pg.click('#wkMsgGo'); await pg.click('#wkBackList');
  assert.strictEqual(await pg.locator('#ckList .ckrow.done').count(), 3);
  await pg.waitForTimeout(800); assert.deepStrictEqual(await all(), before, 'practice writes nothing to the database');
  await pg.click('#ckPrac');

  // ---- help steps ----
  await pg.click('#tab-check .wdbtn'); await pg.waitForSelector('#wdModal:not([hidden])'); assert.strictEqual(await pg.locator('#wdBody .wdstep').count(), 4);
  await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '/help.png' }); await pg.keyboard.press('Escape'); assert.ok(!await pg.isVisible('#wdModal'));
  for (const k of ['marking', 'monitor', 'tosign', 'staffres']) assert.strictEqual(await pg.locator('#tab-' + k + ' .wdbtn').count(), 1);
  // ---- the student page opens the same screen ----
  await pg.evaluate(() => window.showTab('marking')); await pic('marking-1', '.mkwho', 6);
  await pg.evaluate(u => { window.showTab('monitor'); window.stuCourse(u, 'us900026'); }, stu.uid); await pg.waitForSelector('#stuDetail:not([hidden])');
  await pg.waitForTimeout(1500); await pic('monitor-1', '#staffBar', 0); await pic('monitor-2', '#monTable', 6, 200); await pic('monitor-3', '#stuDetail .sub-entry:has-text("Open and check")', 6);
  await pg.click('#stuDetail .sub-entry button:has-text("Open and check")'); await pg.waitForSelector('#wkModal:not([hidden])'); await pg.click('#wkModal button:has-text("Close")'); assert.ok(await pg.isVisible('#stuDetail'));
  await pg.evaluate(() => window.showTab('tosign')); await pg.waitForTimeout(800); await pg.screenshot({ path: OUT + '/tosign.png' });
  if (PICS) { await pic('tosign-1', '#tsList > h3', 4, 300, 190); await pic('tosign-2', '#tsList .item', 1);
    await pg.click('#tsList .item:has-text("Individual assessment plan") button'); await pic('tosign-3', '#pfModal .btnrow:has-text("Save and sign")', 6); await pg.evaluate(() => window.closePoeForm()); }
  await pg.evaluate(() => window.showTab('staffres')); await pg.waitForTimeout(1200); await pic('staffres-1', '#srCourse', 4, 420);

  // ---- phone ----
  await pg.evaluate(() => window.showTab('check')); await pg.setViewportSize({ width: 390, height: 800 }); await pg.click('#ckPrac'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + '/phone-list.png' }); await pg.click('#ckList .ckgrp summary'); await pg.click('#ckList .ckrow .ckrow:has-text("Uploaded") .btn'); await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '/phone-1.png' }); await pg.click('#wkRead'); await pg.click(no); await pg.screenshot({ path: OUT + '/phone-item.png' });
  assert.ok(await pg.evaluate(() => document.getElementById('wkGrid').scrollWidth <= innerWidth + 1), 'fits on a phone');
  // ---- the tour does not come back; a second visit starts on the real list ----
  await pg.setViewportSize({ width: 1280, height: 860 }); await pg.reload(); await pg.waitForSelector('#ckList .ckgrp', { timeout: 30000 }); assert.ok(!await pg.isVisible('#tourBox'));
  assert.strictEqual(await pg.evaluate(() => window.HACK), undefined); assert.deepStrictEqual(errs, []);
  await b.close(); console.log('WORK UI CHECK PASSED'); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
