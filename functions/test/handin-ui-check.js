// Emulator check of the final hand-in date (24 Dec 2026): staff set it for a group and for one student,
// the student sees the countdown and the agreement clause, and the daily job sends and logs one notice.
//   firebase emulators:exec --config firebase.test.json --project demo-lwec --only firestore,auth \
//     "node functions/test/handin-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
const { runHandIn, handInDigest, HANDIN_MISS } = require('../handin');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.', FB = process.env.FBJS;
(async () => {
  const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor', level: 'full' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  const P = {};
  for (const [k, name, prog] of [['anna', 'Anna Test', 'NSG2'], ['ben', 'Ben Test', 'NSG2'], ['new', 'Nina New', 'NSG2'], ['ph', 'Piet Hunter', 'PH']]) {
    const u = await auth.createUser({ email: k + '@test.local', password: 'secret123', displayName: name }); P[k] = u.uid;
    await db.doc('users/' + u.uid).set({ name, role: 'student' });
    await db.doc('enrol/us335815_' + u.uid).set({ uid: u.uid, cid: 'us335815', prog, name, email: k + '@test.local', active: true, code: 'X', at: t(40 * D) });
    if (k !== 'new') await db.doc('agree/' + u.uid).set({ uid: u.uid, name, at: t(40 * D), text: 'x' });
  }
  await db.doc('courses/us8478').set({ code: 'US8478', title: 'US 8478: Create a guided experience', nmods: 4, published: true });
  await db.doc('courses/us8440').set({ code: 'US8440', title: 'US 8440: Guided nature experience', nmods: 2, published: true });
  for (const m of ['us8478/modules/m01', 'us8478/modules/m02', 'us8478/modules/m03', 'us8440/modules/m01', 'us8440/modules/m02']) await db.doc('courses/' + m).set({ guide: 'x' });
  await db.doc('results/us8478_' + P.anna).set({ uid: P.anna, cid: 'us8478', passed: { m01: true }, marks: { m01: { outcome: 'C', at: t(D) } } });
  await db.doc('progress/us8478_' + P.anna).set({ uid: P.anna, cid: 'us8478', lastSeen: t(D), mods: { m02: { submittedAt: t(D) } } });

  const b = await chromium.launch(), errs = [];
  const open = async (email, vp) => {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2 });
    await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
    const pg = await ctx.newPage(); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text().slice(0, 200)); }); pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); }); pg.on('dialog', d => d.accept());
    await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
    await pg.fill('#li_email', email); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn'); return pg;
  };
  const day = n => { const x = new Date(Date.now() + n * D); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const en = async k => (await db.doc('enrol/us335815_' + P[k]).get()).data();
  const until = async (f, what) => { for (let i = 0; i < 50; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 200)); } throw new Error('timed out: ' + what); };

  // Staff: the group
  const pg = await open('limpopowt@gmail.com', { width: 1200, height: 1000 });
  await pg.waitForSelector('#tab-monitor:not([hidden])', { timeout: 20000 }).catch(async e => { console.log(await pg.textContent('#li_err')); await pg.screenshot({ path: OUT + '/fail.png' }); throw e; });
  await pg.waitForFunction(() => window.hiToggle && document.querySelector('#monStats').textContent.includes('4'), null, { timeout: 20000 });
  await pg.click('#hiBtn'); await pg.waitForSelector('.hiPick');
  await pg.fill('#hi_cut', '2027-08-04'); await pg.dispatchEvent('#hi_cut', 'change');
  assert.strictEqual(await pg.inputValue('#hi_date'), '2027-06-30');       // 5 weeks before
  await pg.click('text=Tick everyone without a date');
  assert.strictEqual(await pg.locator('.hiPick:checked').count(), 3);        // not the PH class student
  await pg.fill('#hi_date', day(40)); await pg.dispatchEvent('#hi_date', 'change');
  await pg.locator('#hiCard').screenshot({ path: OUT + '/handin-group.png' });
  await pg.click('#hi_go'); await until(async () => (await en('new')).handIn, 'group saved');
  for (const k of ['anna', 'ben', 'new']) assert.strictEqual((await en(k)).handIn.date, day(40));
  assert.ok(!(await en('ph')).handIn);
  await pg.waitForFunction(() => /Saved for 3 students/.test(document.getElementById('toast').textContent));

  // Staff: one student, moving needs a reason
  await pg.evaluate(u => window.openStu(u), P.ben); await pg.waitForSelector('#hi-' + P.ben);
  await pg.fill('#hi-' + P.ben, day(60)); await pg.evaluate(u => window.hiSave(u), P.ben);
  assert.match(await pg.textContent('#toast'), /short reason/); assert.strictEqual((await en('ben')).handIn.date, day(40));
  await pg.fill('#hiw-' + P.ben, 'Was in hospital <b>'); await pg.evaluate(u => window.hiSave(u), P.ben);
  await until(async () => (await en('ben')).handIn.date === day(60), 'moved');
  const ben = await en('ben'); assert.strictEqual(ben.handInHist.length, 2); assert.strictEqual(ben.handInHist[1].prev, day(40));
  await pg.waitForFunction(() => /History \(2\)/.test(document.getElementById('stuDetail').textContent));
  const det = pg.locator('#stuDetail .callout', { hasText: 'Final hand-in date' }); await det.locator('summary').click();
  assert.match(await det.textContent(), /moved from .* Was in hospital <b>/); await det.screenshot({ path: OUT + '/handin-one.png' });

  // Student: countdown, and only their own page. Anna on a phone.
  const st = await open('anna@test.local', { width: 390, height: 844 });
  await st.waitForSelector('#handInCard .card', { timeout: 20000 }); await st.waitForFunction(() => /4 modules/.test(document.getElementById('handInCard').textContent) || /5 modules/.test(document.getElementById('handInCard').textContent), null, { timeout: 10000 });
  const card = await st.textContent('#handInCard'); console.log(card);
  assert.match(card, /40days left/); assert.ok(card.includes(HANDIN_MISS));
  assert.ok(await st.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await st.screenshot({ path: OUT + '/handin-student.png' });
  await st.evaluate(() => window.openCourse('us8478')); await st.waitForFunction(() => /final hand-in date .*40 days left/.test(document.getElementById('cProgTxt').textContent));
  // A student cannot change the date
  const res = await st.evaluate(async uid => { const F = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'), A = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js');
    try { await F.updateDoc(F.doc(F.getFirestore(A.getApp()), 'enrol', 'us335815_' + uid), { handIn: null }); return 'ok'; } catch (e) { return e.code; } }, P.anna);
  assert.strictEqual(res, 'permission-denied');
  const nw = await open('new@test.local', { width: 390, height: 844 });
  await nw.waitForSelector('#agreeCard:not([hidden])', { timeout: 20000 }); assert.match(await nw.textContent('#agreeText'), /8\. Final hand-in date\.[\s\S]*9\. Breaking this agreement/);

  // The daily job, on fixed days (Wed 19 May 2027, date 30 June 2027)
  const hi = d => ({ date: d, by: 'x', at: t(0), why: '' });
  await db.doc('enrol/us335815_' + P.anna).update({ handIn: hi('2027-06-30') }); await db.doc('enrol/us335815_' + P.ben).update({ handIn: null }); await db.doc('enrol/us335815_' + P.new).update({ handIn: null });
  const mails = [], send = async (r, m) => { mails.push([r, m]); await db.collection('contactlog').add({ uid: r.uid, name: r.name, kind: 'handin', step: r.step, handIn: r.date, channel: 'email', subject: m.subject, text: m.text, status: 'sent', at: Timestamp.now(), by: 'portal' }); };
  const at = s => Date.parse(s + 'T07:00:00Z');
  assert.deepStrictEqual(await runHandIn(db, at('2027-05-19'), send), [P.anna]);
  assert.deepStrictEqual(await runHandIn(db, at('2027-05-20'), send), []);
  assert.deepStrictEqual(await runHandIn(db, at('2027-06-15'), send), [P.anna]);
  assert.strictEqual(mails.length, 2); console.log(mails[1][1].text);
  assert.match(mails[0][1].text, /US 8478: Create a guided experience: Module 3, plus[^\n]*assessor: Module 2/);   // module 4 has no material
  const courses = Object.fromEntries((await db.collection('courses').get()).docs.map(x => [x.id, x.data()]));
  const dg = await handInDigest(db, [await en('anna')], courses, at('2027-07-02')); assert.deepStrictEqual([dg[0].left, dg[0].todo], [-2, 3]);
  await pg.evaluate(u => window.openStu(u), P.anna); await pg.waitForFunction(() => /Final notice of the hand-in date \(portal\)/.test(document.getElementById('stuSupport').textContent), null, { timeout: 10000 });
  assert.deepStrictEqual(errs, []);
  await b.close(); console.log('HAND-IN UI CHECK OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
