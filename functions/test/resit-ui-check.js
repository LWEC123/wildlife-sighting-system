// Emulator UI check: a resit of only the multiple-choice part is marked by the portal. An old, wrong
// pre-mark ("written: 0, not yet competent", 27 Dec 2026) must not show, and the decision keeps the written mark.
const assert = require('assert');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP;
(async () => {
  const staff = await auth.createUser({ email: 'staff@test.local', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'stu@test.local', password: 'secret123', displayName: 'Thandi Test' }), u = stu.uid, c = 'us335815';
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('users/' + u).set({ name: 'Thandi Test', role: 'student' });
  await db.doc('enrol/' + c + '_' + u).set({ uid: u, cid: c, name: 'Thandi Test', email: 'stu@test.local', active: true, code: 'X' });
  await db.doc('agree/' + u).set({ uid: u, name: 'Thandi Test', at: Timestamp.now() });
  const sub = Timestamp.fromMillis(Date.now() - 3600e3), first = Timestamp.fromMillis(Date.now() - 7200e3), D = { cid: c, uid: u, mid: 'm01', att: 2 };
  const wr = { s: 27, max: 30, pct: 90 }, mk = { outcome: 'NYC', att: 1, by: 'Zee Staff', at: first, redo: ['multiple-choice'], keep: { wr }, parts: { mc: { s: 0, max: 2, pct: 0 }, wr, pass: 70 } };
  await db.doc('results/' + c + '_' + u).set({ uid: u, cid: c, marks: { m01: mk }, hist: { m01: [mk] } });
  await db.doc('tests/' + c + '_m01_B').set({ cid: c, pass: 70, questions: [{ n: 1, type: 'MC', marks: 1, text: 'One?', options: ['x', 'y'], tags: [] }, { n: 2, type: 'MC', marks: 1, text: 'Two?', options: ['x', 'y'], tags: [] }, { n: 3, type: 'WRITTEN', marks: 30, text: 'Why?', tags: [] }] });
  await db.doc('testkeys/' + c + '_m01_B').set({ cid: c, keys: { 1: { answer: 'a' }, 2: { answer: 'b' }, 3: { memo: 'Because' } } });
  await db.doc('attempts/' + c + '_' + u + '_m01_2').set({ ...D, ver: 'B', startedAt: first, submittedAt: sub, only: 'multiple-choice' });
  for (const [n, a] of [[1, 'a'], [2, 'b']]) await db.doc('answers/' + c + '_' + u + '_m01_2_' + n).set({ ...D, n, a, at: sub });
  await db.doc('premarks/' + c + '_' + u + '_m01').set({ cid: c, uid: u, mid: 'm01', forSub: sub.toMillis(), status: 'done', source: 'test', warnings: [], at: Timestamp.now(),
    result: { total: 0, max_total: 30, percent: 0, recommendation: 'NYC', good: 'x', fix: 'You did not answer question 3.', notes: '', questions: [{ n: 3, max: 30, mark: 0, student_answer: '(not answered)', comment: 'Not answered.', confidence: 'high' }] } });
  await db.doc('progress/' + c + '_' + u).set({ uid: u, cid: c, mods: { m01: { submittedAt: sub, testAtt: 2 } } });
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: process.env.FBJS + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror:', e.message)); pg.on('dialog', d => d.accept());
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html#marking');
  await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.evaluate(() => localStorage.setItem('lwec_tour_staff', '1'));
  await pg.fill('#li_email', 'staff@test.local'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForFunction(() => document.querySelector('.mkwho'), null, { timeout: 30000 });
  assert.match(await pg.textContent('.mkwho'), /Marked by the portal/);
  await pg.evaluate(id => { window.showTab('marking'); window.markOpen(id); }, u);
  await pg.waitForFunction(() => /Total: 29 \/ 32/.test(document.getElementById('markList').innerText), null, { timeout: 20000 });
  const t = await pg.innerText('#markList');
  assert.match(t, /written mark is kept from attempt 1 \(27 \/ 30\)/); assert.doesNotMatch(t, /Pre-mark suggests|0 \/ 30|did not answer|Confirm the pre-mark: /);
  assert.strictEqual(await pg.locator('#aiAllBtn').count(), 0, 'nothing to confirm in bulk');
  await pg.screenshot({ path: OUT + '/resit.png', fullPage: true });
  await pg.fill('#asName', 'Zee Staff'); await pg.fill('#asReg', '613/A/TEST');
  await pg.evaluate(() => { const x = document.querySelector('#tourCard,.tourcard'); if (x) x.remove(); });
  await pg.evaluate(a => window.mark(...a, 'C'), [c, u, 'm01']);
  let m; for (let i = 0; i < 30; i++) { m = (await db.doc('results/' + c + '_' + u).get()).data().marks.m01; if (m.att === 2) break; await new Promise(z => setTimeout(z, 300)); }
  assert.strictEqual(m.outcome, 'C', await pg.textContent('#toast')); assert.strictEqual(m.total, 29); assert.strictEqual(m.max, 32); assert.ok(!m.ai, 'the wrong pre-mark is not saved with the decision');
  await b.close(); console.log('RESIT UI CHECK PASSED'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
