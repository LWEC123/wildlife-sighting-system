// Emulator UI check: "Confirm all pre-marks" saves every clean pre-mark, from the student list and while a student
// is open (29 Dec 2026: from the list it saved nothing). A pre-mark with a warning is left alone, and feedback
// typed for the open student stays. Run with firestore and auth emulators, SP, FBJS and the portal copy on 8765.
const assert = require('assert');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), c = 'us335815', sub = Timestamp.fromMillis(Date.now() - 3600e3), first = Timestamp.fromMillis(Date.now() - 7200e3);
const pre = (u, m, qs, o) => db.doc('premarks/' + c + '_' + u + '_' + m).set(Object.assign({ cid: c, uid: u, mid: m, forSub: sub.toMillis(), status: 'done', warnings: [], at: Timestamp.now(), files: ['x.docx'],
  result: { version: 'A', total: qs.reduce((a, q) => a + q.mark, 0), max_total: qs.reduce((a, q) => a + q.max, 0), percent: 80, recommendation: 'C', good: 'Good ' + m, fix: '', notes: '', questions: qs.map(q => ({ student_answer: 'ans', comment: 'ok', confidence: 'high', ...q })) } }, o));
async function student(name, mods) {
  const s = await auth.createUser({ email: name + '@test.local', password: 'secret123', displayName: name }), u = s.uid;
  await db.doc('users/' + u).set({ name, role: 'student' });
  await db.doc('enrol/' + c + '_' + u).set({ uid: u, cid: c, name, email: name + '@test.local', active: true, code: 'X' });
  await db.doc('progress/' + c + '_' + u).set({ uid: u, cid: c, mods });
  return u;
}
async function round(pg, tag, openWarned) {
  const sheet = { submittedAt: sub, answers: 'my answers' };
  const a = await student('Anna' + tag, { m01: sheet }), b = await student('Ben' + tag, { m01: { submittedAt: sub, testAtt: 1 }, m02: sheet }), w = await student('Wim' + tag, { m01: sheet });
  const D = { cid: c, uid: b, mid: 'm01', att: 1 };
  await db.doc('attempts/' + c + '_' + b + '_m01_1').set({ ...D, ver: 'B', startedAt: first, submittedAt: sub });
  for (const [n, x] of [[1, 'a'], [2, 'b'], [3, 'Because']]) await db.doc('answers/' + c + '_' + b + '_m01_1_' + n).set({ ...D, n, a: x, at: sub });
  await pre(a, 'm01', [{ n: 1, max: 10, mark: 8 }]); await pre(b, 'm01', [{ n: 3, max: 30, mark: 24 }]); await pre(b, 'm02', [{ n: 1, max: 10, mark: 9 }]);
  await pre(w, 'm01', [{ n: 1, max: 10, mark: 7 }], { warnings: ['Faint writing'] });
  await pg.waitForFunction(() => /Confirm all 3 pre-marks/.test((document.getElementById('aiAllBtn') || {}).textContent || ''), null, { timeout: 20000 });
  if (openWarned) { await pg.evaluate(u => window.markOpen(u), w); await pg.fill('#fg-' + c + '-' + w + '-m01', 'typed by the assessor'); }
  await pg.click('#aiAllBtn');
  await pg.waitForFunction(() => /Confirmed \d+ of/.test(document.getElementById('toast').textContent), null, { timeout: 60000 });
  assert.match(await pg.textContent('#toast'), /Confirmed 3 of 3/, tag);
  const marks = async u => ((await db.doc('results/' + c + '_' + u).get()).data() || {}).marks || {};
  const A = await marks(a), B = await marks(b);
  assert.deepStrictEqual([A.m01.outcome, A.m01.total, A.m01.max, A.m01.good], ['C', 8, 10, 'Good m01']);
  assert.deepStrictEqual([B.m01.outcome, B.m01.total, B.m01.max], ['C', 26, 32]); assert.deepStrictEqual([B.m02.total, B.m02.good], [9, 'Good m02']);
  assert.deepStrictEqual(await marks(w), {}, 'a pre-mark with a warning is left for the assessor');
  if (openWarned) assert.strictEqual(await pg.inputValue('#fg-' + c + '-' + w + '-m01'), 'typed by the assessor'); else assert.ok(await pg.locator('.mkwho').count(), 'back on the student list');
  await db.doc('progress/' + c + '_' + w).delete();
  await pg.evaluate(() => { document.getElementById('toast').textContent = ''; window.markOpen(''); });
}
(async () => {
  const staff = await auth.createUser({ email: 'staff@test.local', password: 'secret123', displayName: 'Zee Staff' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff' }); await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('tests/' + c + '_m01_B').set({ cid: c, pass: 70, questions: [{ n: 1, type: 'MC', marks: 1, text: 'One?', options: ['x', 'y'], tags: [] }, { n: 2, type: 'MC', marks: 1, text: 'Two?', options: ['x', 'y'], tags: [] }, { n: 3, type: 'WRITTEN', marks: 30, text: 'Why?', tags: [] }] });
  await db.doc('testkeys/' + c + '_m01_B').set({ cid: c, keys: { 1: { answer: 'a' }, 2: { answer: 'b' }, 3: { memo: 'Because' } } });
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: process.env.FBJS + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror:', e.message)); pg.on('dialog', d => d.accept());
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html#marking');
  await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.evaluate(() => localStorage.setItem('lwec_tour_staff', '1'));
  await pg.fill('#li_email', 'staff@test.local'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForFunction(() => window.markOpen && document.getElementById('markList') && document.getElementById('markList').innerText, null, { timeout: 30000 });
  await pg.evaluate(() => { window.showTab('marking'); const x = document.querySelector('#tourCard,.tourcard'); if (x) x.remove(); });
  await pg.fill('#asName', 'Zee Staff'); await pg.fill('#asReg', '613/A/TEST');
  await round(pg, 'List', false); console.log('from the list: ok');
  await round(pg, 'Open', true); console.log('with a student open: ok');
  await b.close(); console.log('CONFIRM ALL UI CHECK PASSED'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
