// Emulator UI check: seed a staff user and a pre-marked hand-in, open a TEST COPY of the
// portal wired to the emulators, confirm the AI result in one click, and check the student notice.
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP;
(async () => {
  const staff = await auth.createUser({ email: 'staff@test.local', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'stu@test.local', password: 'secret123', displayName: 'Thandi Test' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('users/' + stu.uid).set({ name: 'Thandi Test', role: 'student' });
  await db.doc('enrol/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', name: 'Thandi Test', email: 'stu@test.local', active: true, code: 'X' });
  await db.doc('agree/' + stu.uid).set({ uid: stu.uid, name: 'Thandi Test', at: Timestamp.now() });
  const sub = Timestamp.fromMillis(Date.now() - 3600e3);
  await db.doc('progress/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', mods: { m01: { sheets: ['ev1'], answers: '', submittedAt: sub } } });
  await db.doc('evidence/ev1').set({ uid: stu.uid, cid: 'us335815', mid: 'm01', kind: 'sheet', name: 'M01 answer sheet.docx', path: 'evidence/' + stu.uid + '/a.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 24000, at: sub, us: 'US335815' });
  // back-fill: an older upload whose test was already decided before uploads were assessed with the test
  const old = Timestamp.fromMillis(Date.now() - 86400e3);
  await db.doc('evidence/ev0').set({ uid: stu.uid, cid: 'us335815', mid: 'm00', kind: 'sheet', name: 'Old sheet.docx', path: 'evidence/' + stu.uid + '/o.docx', type: 'application/pdf', size: 1000, at: old, us: 'US335815' });
  await db.doc('results/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', marks: { m00: { outcome: 'C', by: 'Zee Staff', reg: '613/A/TEST', at: Timestamp.fromMillis(old.toMillis() + 3600e3) } }, hist: { m01: [{ outcome: 'NYC', by: 'Zee Staff', at: old, fix: 'earlier attempt' }] } });
  await db.doc('premarks/us335815_' + stu.uid + '_m01').set({ cid: 'us335815', uid: stu.uid, mid: 'm01', forSub: sub.toMillis(), status: 'done', model: 'claude-opus-5-5', memo: 'M01_Savanna_Memo.docx', files: ['M01 answer sheet.docx'], warnings: [], at: Timestamp.now(),
    result: { version: 'A', total: 17.5, max_total: 24, percent: 73, recommendation: 'C', good: 'Clear answers on the savanna food web and fire.', fix: 'Question 9: name two grasses and say why they matter to grazers.', notes: 'Question 10 handwriting is faint in places.',
      questions: [{ n: 1, max: 2, mark: 2, student_answer: 'B', comment: 'Correct.', confidence: 'high' }, { n: 9, max: 6, mark: 3.5, student_answer: 'Red grass is palatable…', comment: 'Two of three memo points; grasses not named.', confidence: 'medium' }, { n: 10, max: 4, mark: 2, student_answer: 'Fire keeps the bush open…', comment: 'Partly legible.', confidence: 'low' }] } });
  const b = await chromium.launch();
  const FB = process.env.FBJS; // local copy of the firebase npm package (the CDN is not reachable in the test box)
  const route = async ctx => ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, (r) => { const f = r.request().url().split('/').pop(); r.fulfill({ path: FB + '/' + f, contentType: 'text/javascript' }); });
  const c1 = await b.newContext({ viewport: { width: 1200, height: 1000 } }); await route(c1); const pg = await c1.newPage();
  pg.on('console', m => console.log('console:', m.type(), m.text().slice(0,200))); pg.on('pageerror', e => console.log('pageerror:', e.message)); pg.on('requestfailed', r => console.log('reqfail:', r.url().slice(0,100), r.failure()?.errorText));
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html#marking');
  await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 }).catch(async e => { await pg.screenshot({ path: OUT + '/dbg.png' }); throw e; });
  await pg.fill('#li_email', 'staff@test.local'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForSelector('#tab-marking:not([hidden])', { timeout: 20000 });
  await pg.waitForSelector('#aiAllBtn', { timeout: 20000 });
  assert.strictEqual(await pg.textContent('#markBadge'), '1');
  await pg.evaluate(u => window.markOpen(u), stu.uid);   // the marks boxes are only on the page once the student is open
  await pg.click('text=Copy the suggested feedback into the boxes');
  await pg.screenshot({ path: OUT + '/marking.png', fullPage: true });
  assert.match(await pg.inputValue('[id^="ff-"]'), /name two grasses/);
  await pg.fill('#asName', 'Zee Staff'); await pg.fill('#asReg', '613/A/TEST');
  pg.on('dialog', d => { console.log('dialog:', d.message()); d.accept(); });
  console.log('bulk box:', (await pg.textContent('#aiAll')).trim().slice(0, 120));
  await pg.click('#aiAllBtn');
  await pg.waitForFunction(() => /Confirmed \d+ of/.test(document.getElementById('toast').textContent), null, { timeout: 20000 });
  assert.match(await pg.textContent('#toast'), /Confirmed 1 of 1/);
  const res = (await db.doc('results/us335815_' + stu.uid).get()).data() || {};
  console.log('saved mark:', JSON.stringify(res.marks && res.marks.m01 && { outcome: res.marks.m01.outcome, total: res.marks.m01.total, max: res.marks.m01.max, ai: Object.assign({}, res.marks.m01.ai, { at: undefined }) }), 'passed:', JSON.stringify(res.passed), '| m01 attempts kept:', ((res.hist || {}).m01 || []).map(h => h.outcome).join(','));
  assert.strictEqual(res.marks.m01.outcome, 'C'); assert.strictEqual(res.passed.m01, true);
  const rv = async (id, ok) => { let r; for (let i = 0; i < 40; i++) { r = (await db.doc('evidence/' + id).get()).data().review; if (r) break; await new Promise(z => setTimeout(z, 250)); } assert.strictEqual(r && r.status, 'accepted', ok); };
  await rv('ev0', 'an upload of a test decided earlier is filled in'); await rv('ev1', 'the answer sheet is accepted with the test');
  console.log('evidence ev0 back-fill:', JSON.stringify(((await db.doc('evidence/ev0').get()).data() || {}).review || null));
  console.log('evidence ev1 review:', JSON.stringify(((await db.doc('evidence/ev1').get()).data() || {}).review || null));
  // outcomes grid: hover shows the answers behind an orange/red result, click opens the test
  await db.doc('results/us335815_' + stu.uid).set({ hist: { m02: [{ at: Timestamp.now(), qa: [
    { n: 1, type: 'MC', q: 'Which grass is palatable?', a: 'C) Ngongoni', s: 0, max: 1, tags: ['SO1-AC3'] },
    { n: 10, type: 'WRITTEN', q: 'Explain how fire shapes the savanna.', a: 'Fire burns things.', s: 1, max: 4, tags: ['SO1-AC3', 'SO2-AC1'] },
    { n: 11, type: 'WRITTEN', q: 'Name two grazers.', a: 'Zebra and wildebeest', s: 4, max: 4, tags: ['SO2-AC1'] }] }] } }, { merge: true });
  await pg.evaluate(() => window.showTab('monitor')); await pg.waitForSelector('#classGrid td.ocell', { timeout: 20000 });
  const tips = await pg.$$eval('#classGrid td.ocell', els => els.map(e => e.title));
  assert.ok(tips.length >= 1); assert.match(tips[0], /SO1-AC3: 1 \/ 5/);
  console.log('grid cells:', tips.length, '| first tip:', JSON.stringify(tips[0] || '').slice(0, 400));
  await pg.click('#classGrid td.ocell');
  await pg.waitForSelector('#ocModal:not([hidden])'); assert.match(await pg.textContent('#ocBody'), /Fire burns things/);
  await pg.screenshot({ path: OUT + '/outcome.png' });
  console.log('monitor head:', (await pg.$$eval('#monTable th', els => els.map(e => e.textContent))).join(' | '), '| progress cell:', await pg.$eval('#monTable tr:nth-child(2) td:nth-child(4)', e => e.textContent));
  // change a confirmed mark from the popup: reason required, original kept, result recomputed
  await pg.click('#ocBody button:has-text("Change mark")');
  await pg.fill('#ocs-10', '3'); await pg.fill('#ocn-10', 'Fire also keeps the trees down: accepted.');
  await pg.click('#ocSave'); await pg.waitForTimeout(500);
  assert.ok(await pg.$('#ocWhy'), 'no reason given: still editing');
  await pg.fill('#ocWhy', 'Moderation: second reason is valid.'); await pg.fill('#ocMsg', 'Good point about fire.');
  await pg.screenshot({ path: OUT + '/change-edit.png' });
  await pg.click('#ocSave');
  await pg.waitForFunction(() => /^Saved\./.test(document.getElementById('toast').textContent), null, { timeout: 20000 });
  const rc = (await db.doc('results/us335815_' + stu.uid).get()).data() || {};
  const h2 = (rc.hist || {}).m02 || [], last = h2[h2.length - 1] || {};
  console.log('change saved: hist', h2.length, '| outcome', rc.marks && rc.marks.m02 && rc.marks.m02.outcome, '| total', last.total + '/' + last.max, '| q10', JSON.stringify(last.qa && last.qa[1]), '| change', JSON.stringify(Object.assign({}, last.change, { at: undefined })));
  assert.strictEqual(h2.length, 2); assert.strictEqual(rc.marks.m02.outcome, 'NYC'); assert.strictEqual(last.total + '/' + last.max, '7/9'); assert.strictEqual(last.qa[1].s0, 1, 'the original mark is kept');
  assert.match(rc.marks.m02.fix, /Question 10: 1 → 3 marks/);
  console.log('student feedback:', JSON.stringify(((rc.marks || {}).m02 || {}).fix));
  await pg.screenshot({ path: OUT + '/change-done.png' });
  const r3 = ((await db.doc('results/us335802_stu1').get()).data() || {}).marks || {};
  if (r3.m03) console.log('online test m03:', r3.m03.outcome, r3.m03.reassessBy, JSON.stringify(r3.m03.fix || '').slice(0, 260));
  // student: no consent card, just the notice
  const c2 = await b.newContext({ viewport: { width: 420, height: 900 } }); await route(c2); const p2 = await c2.newPage();
  await p2.goto('http://127.0.0.1:8765/LWECCourses.html');
  await p2.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await p2.fill('#li_email', 'stu@test.local'); await p2.fill('#li_pass', 'secret123'); await p2.click('#li_btn');
  await p2.waitForSelector('#courseCards button', { timeout: 20000 });
  assert.ok(!(await p2.$('#aiCard')), 'no consent card');
  await p2.screenshot({ path: OUT + '/student.png', fullPage: true });
  await b.close(); console.log('MARKING UI CHECK PASSED'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
