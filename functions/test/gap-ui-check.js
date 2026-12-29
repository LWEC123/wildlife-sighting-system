// Emulator UI check of the 🧭 Gap plan (20 Dec 2026, all courses).
// Seeds an NVC learner whose KM-01 test has one outcome at 40% and one at 88%, then checks:
// the learner sees "My gap plan" with only the weak outcome, answers the questions again and hands in;
// the assessor sees it waiting on the student page, cannot close without a note, closes it (PoE record);
// the learner then sees it closed.
//   firebase emulators:exec --config firebase.test.json --project demo-lwec --only firestore,auth \
//     "node functions/test/gap-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.';
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'hamzah@test.local', password: 'secret123', displayName: 'Hamzah Test' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
  await db.doc('users/' + stu.uid).set({ name: 'Hamzah Test', role: 'student' });
  await db.doc('enrol/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', prog: 'NVC', name: 'Hamzah Test', email: stu.email, active: true, code: 'X', at: t(40 * D) });
  await db.doc('agree/' + stu.uid).set({ uid: stu.uid, name: 'Hamzah Test', at: t(40 * D) });
  await db.doc('courses/us900026').set({ code: 'SP900026', title: 'New Venture Creation', nmods: 2, published: true,
    titles: ['KM-01 Introduction to entrepreneurship', 'KM-02 Developing a new business idea'],
    tagkey: { 'KM01-IAC0201': 'KM-01 IAC0201: Explain the importance of understanding your own strengths and weaknesses', 'KM01-IAC0103': 'KM-01 IAC0103: Explain the pros and cons of being an entrepreneur' } });
  for (const m of ['m01', 'm02']) await db.doc('courses/us900026/modules/' + m).set({ title: m === 'm01' ? 'KM-01 Introduction to entrepreneurship' : 'KM-02 Developing a new business idea', prev: m === 'm01' ? '' : 'm01', guide: 'storage:courses/us900026/m01/guide.pdf', slides: 'storage:courses/us900026/m01/slides.pdf' });
  const qa = [
    { n: 1, type: 'MC', q: 'Which of these is a weakness?', a: 'a) Good at tracking', s: 0, max: 1, tags: ['KM01-IAC0201'] },
    { n: 2, type: 'WRITTEN', q: 'Why must an outfitter know their own weaknesses before starting?', a: 'So they know.', s: 2, max: 4, tags: ['KM01-IAC0201'] },
    { n: 3, type: 'WRITTEN', q: 'Give two pros and two cons of being an entrepreneur.', a: 'Own boss, money; risk, long hours', s: 7, max: 8, tags: ['KM01-IAC0103'] }];
  const mk = { outcome: 'C', by: 'E.Z. Wessels', reg: '613/A/00337/2020', at: t(5 * D), total: 9, max: 13, improve: [{ n: 1, s: 0, max: 1, tip: 'Read KT0201 again: a weakness is something you are not good at yet.' }, { n: 2, s: 2, max: 4, tip: 'Say how a weakness could hurt the business and how you will make up for it.' }] };
  await db.doc('results/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', passed: { m01: true }, marks: { m01: mk }, hist: { m01: [Object.assign({ qa }, mk)] } });
  await db.doc('progress/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', mods: { m01: { submittedAt: t(6 * D) } }, totalSec: 100 });

  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), FB = process.env.FBJS;
  const mkPage = async () => { const ctx = await b.newContext({ viewport: { width: 1100, height: 1000 } });
    await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror:', e.message));
    pg.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
    pg.on('dialog', d => d.accept()); return pg; };
  const login = async (pg, email) => { await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
    await pg.fill('#li_email', email); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn'); };
  const lastToast = pg => pg.evaluate(() => (document.getElementById('toast') || {}).textContent || '');

  // ---- learner ----
  const sp = await mkPage(); await login(sp, 'hamzah@test.local');
  await sp.waitForFunction(() => typeof window.openCourse === 'function', null, { timeout: 20000 }); await sp.waitForSelector('#courseCards button', { timeout: 30000 });
  await sp.evaluate(() => window.openCourse('us900026'));

  await sp.waitForSelector('#gapCard', { timeout: 20000 });
  const card = await sp.textContent('#gapCard');
  console.log('learner card:', card.slice(0, 160));
  assert.match(card, /My gap plan/); assert.match(card, /1 to close/);
  assert.match(card, /strengths and weaknesses/); assert.ok(!/pros and cons/.test(card), 'an 88% outcome is not a gap');
  await sp.waitForSelector('#gapCard button:has-text("Guide")', { timeout: 10000 });   // module files load a moment later
  await sp.screenshot({ path: OUT + '/gap-learner.png', fullPage: false });
  await sp.click('#gapCard button:has-text("Answer the questions again")');
  await sp.waitForSelector('#gq-own');
  assert.strictEqual(await sp.$$eval('[id^="gq-"]', x => x.length), 3, 'two missed questions plus own words');
  assert.match(await sp.textContent('#gapCard'), /Read KT0201 again/);
  await sp.locator('#gapCard').screenshot({ path: OUT + '/gap-learner-form.png' });
  await sp.click('#gapCard button:has-text("Hand in")');
  assert.match(await lastToast(sp), /Answer every question/);
  await sp.fill('#gq-0', 'b) Poor with money. It is something I am not good at yet.');
  await sp.fill('#gq-1', 'If I do not know I am weak with money, I can price hunts too low and lose money. I will use the calculator and ask my partner.');
  await sp.fill('#gq-own', 'Knowing my strengths helps me choose a business that fits me. Knowing my weaknesses lets me plan help early. For my outfitting idea I am strong at tracking but weak with computers, so I will take a short course and use the pricing calculator.');
  await sp.click('#gapCard button:has-text("Hand in")');
  await sp.waitForFunction(() => /assessor to check/.test(document.getElementById('gapCard').textContent), null, { timeout: 10000 });
  const pr = (await db.doc('progress/us900026_' + stu.uid).get()).data();
  assert.strictEqual(pr.gaps['KM01-IAC0201'].ans.length, 2); assert.strictEqual(pr.gaps['KM01-IAC0201'].tries, 1);
  console.log('learner handed in ✔');

  // ---- assessor ----
  const pg = await mkPage(); await login(pg, 'limpopowt@gmail.com');
  await pg.waitForSelector('#navMonitor', { state: 'attached', timeout: 20000 }); await pg.waitForSelector('#tab-check:not([hidden])', { timeout: 20000 });
  await pg.evaluate(() => window.showTab('monitor')); await pg.waitForFunction(() => /[1-9]\d*\s*students with access/.test(document.getElementById('monStats').textContent), null, { timeout: 30000 });   // the students have arrived
  await pg.evaluate(() => window.pickStaffCourse('us900026')); await pg.waitForSelector('#monTable tr.click', { timeout: 30000 });   // staff land on Work to check
  await pg.evaluate(uid => window.stuCourse(uid, 'us900026'), stu.uid);
  await pg.waitForSelector('#stuDetail:not([hidden])', { timeout: 10000 });
  await pg.waitForFunction(() => /Gap plan: 1 outcome/.test(document.getElementById('stuDetail').textContent), null, { timeout: 10000 });
  const det = await pg.textContent('#stuDetail');
  assert.match(det, /Handed in: assessor to check/); assert.match(det, /Poor with money/);
  await pg.evaluate(() => document.querySelector('#gn-0').scrollIntoView({ block: 'center' }));
  await pg.screenshot({ path: OUT + '/gap-staff.png' });
  await pg.click('#stuDetail button:has-text("Gap closed")');
  assert.match(await lastToast(pg), /short note/);
  const note = 'Both answers now correct.\n\n1. Own example is clear.\n2. Shows how she will make up for the weakness.';
  await pg.fill('#gn-0', note);   // numbered steps keep their lines
  await pg.click('#stuDetail button:has-text("Gap closed")'); 
  await pg.waitForFunction(() => /all closed/.test(document.getElementById('stuDetail').textContent), null, { timeout: 10000 });
  let r; for (let i = 0; i < 20; i++) { r = (await db.doc('results/us900026_' + stu.uid).get()).data(); if (r.gaps) break; await new Promise(z => setTimeout(z, 300)); }   // the page shows the write before the server has it
  assert.strictEqual(r.gaps['KM01-IAC0201'].st, 'closed'); assert.strictEqual(r.gaps['KM01-IAC0201'].how, 'written'); assert.strictEqual(r.gapLog.length, 1); assert.strictEqual(r.gaps['KM01-IAC0201'].note, note);
  console.log('assessor closed ✔');
  await sp.waitForFunction(() => /all closed/.test(document.getElementById('gapCard').textContent), null, { timeout: 10000 });
  await sp.locator('#gapCard').screenshot({ path: OUT + '/gap-learner-closed.png' });
  console.log('learner sees closed ✔');
  await b.close(); console.log('ALL OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
