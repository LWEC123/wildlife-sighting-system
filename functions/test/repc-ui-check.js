// Emulator UI check of the suggested comments on the Assessor report (repCommentSuggest).
// Seeds an assessor and a student with two competent module tests and a signed assessment plan, opens
// the student's Assessor report and checks: every comment box has a "Suggested comments" list with
// standard comments at once, the assistant's comments (REPC_FAKE=1 stand-in) arrive at the top,
// picking one fills the box, a changed judgement changes the standard comments, and no name is sent.
//   REPC_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
//     --only functions,firestore,auth "node functions/test/repc-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
const fs = require('fs');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.';
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'johann@test.local', password: 'secret123', displayName: 'Johann Test' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
  await db.doc('users/' + stu.uid).set({ name: 'Johann Test', role: 'student' });
  await db.doc('enrol/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', name: 'Johann Test', email: stu.email, active: true, code: 'X', at: t(40 * D) });
  await db.doc('agree/' + stu.uid).set({ uid: stu.uid, name: 'Johann Test', at: t(40 * D) });
  await db.doc('courses/us335815').set({ code: 'US335815', title: 'Conduct a guided biome experience', nmods: 3, published: true });
  for (const m of ['m01', 'm02', 'm03']) await db.doc('courses/us335815/modules/' + m).set({ title: 'Module ' + m, prev: m === 'm01' ? '' : 'm0' + (+m[2] - 1) });
  const mk = n => ({ outcome: 'C', by: 'E.Z. Wessels', reg: '613/A/00337/2020', at: t(n * D), good: 'Good answers on the food web.', total: 17, max: 20 });
  await db.doc('results/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', passed: { m01: true, m02: true }, marks: { m01: mk(10), m02: mk(5) }, hist: {} });
  const sig = { name: 'E.Z. Wessels', png: '', role: 'ass', at: t(3 * D) };
  await db.doc('poeA/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', f: { plan: { v: { date: '2026-12-01' }, sig } } });

  // NVC learner (logbook rule = PM project tasks): PM-01 competent, PM-02 not yet
  await db.doc('enrol/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', name: 'Johann Test', email: stu.email, active: true, code: 'X', at: t(40 * D) });
  await db.doc('courses/us900026').set({ code: 'SP900026', title: 'New Venture Creation', nmods: 3, published: true, titles: ['KM-01 Introduction to entrepreneurship', 'PM-01 Explore opportunities', 'PM-02 Costing and pricing'] });
  const nvcT = { m01: 'KM-01 Introduction to entrepreneurship', m02: 'PM-01 Explore opportunities', m03: 'PM-02 Costing and pricing' };
  for (const m of ['m01', 'm02', 'm03']) await db.doc('courses/us900026/modules/' + m).set({ title: nvcT[m], prev: m === 'm01' ? '' : 'm0' + (+m[2] - 1) });
  await db.doc('results/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', passed: { m01: true, m02: true }, marks: { m01: mk(9), m02: mk(4) }, hist: {} });
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), FB = process.env.FBJS;
  // wait until the page says it: records arrive one by one, and a busy computer needs longer than any fixed pause
  const shows = (p, sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).textContent || ''), [sel, re.source], { timeout: 30000 });
  const until = async (f, what) => { for (let i = 0; i < 100; i++) { const x = await f(); if (x) return x; await new Promise(z => setTimeout(z, 250)); } throw new Error('Not saved in 25 seconds: ' + what); };
  const ctx = await b.newContext({ viewport: { width: 1100, height: 1000 } });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror:', e.message));
  pg.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
  pg.on('dialog', d => d.accept());
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.fill('#li_email', 'limpopowt@gmail.com'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForSelector('#navToSign:not([hidden])', { state: 'attached', timeout: 20000 });
  await pg.evaluate(() => window.showTab('tosign')); await shows(pg, '#tsList', /Johann Test/);   // the student's records have arrived
  await pg.evaluate(uid => window.tsOpen('us335815', uid, 'rep', null), stu.uid);
  await pg.waitForSelector('#pfModal:not([hidden]) #rpAiLine', { timeout: 20000 });
  const sels = await pg.$$eval('select.rpsug', s => s.map(x => ({ id: x.id, n: x.options.length, txt: [...x.options].map(o => o.textContent) })));
  const rows = await pg.$$eval('[id^="rp-r-"]', s => s.map(x => x.id.slice(5)));
  console.log('rows:', rows.length, 'lists:', sels.length);
  assert.strictEqual(sels.length, rows.length + 3, 'one list per comment box plus the three text boxes');
  assert.ok(sels.every(s => s.n >= 3), 'standard comments in every list');
  // the assistant's comments arrive
  await pg.waitForFunction(() => /results are ready/.test(document.getElementById('rpAiLine').textContent), null, { timeout: 60000 });
  const first = rows[0], opts = await pg.$$eval('#rp-s-' + first + ' option', o => o.map(x => x.value));
  console.log('first row options:', opts.slice(0, 4));
  assert.match(opts[1], /^Assistant: /);
  const sent = JSON.parse(fs.readFileSync(process.env.REPC_FAKE_LOG || '/tmp/repc-fake.json', 'utf8'));
  assert.ok(!JSON.stringify(sent).includes('Johann'), 'no name sent to the assistant');
  assert.ok(sent.mods.some(m => m.outcome === 'Competent' && m.marks === '17 / 20'), 'module marks sent');
  await pg.locator('#pfModal .modal, #pfModal').first().screenshot({ path: OUT + '/rep-suggest.png' });
  // pick a comment: it fills the comment box
  await pg.selectOption('#rp-s-' + first, { index: 1 });
  assert.strictEqual(await pg.inputValue('#rp-c-' + first), opts[1]);
  assert.strictEqual(await pg.inputValue('#rp-s-' + first), '');
  // changing the judgement to NYC changes the standard comments
  await pg.selectOption('#rp-r-' + first, 'NYC');
  const nyc = await pg.$$eval('#rp-s-' + first + ' optgroup[label="Standard comments"] option', o => o.map(x => x.value));
  console.log('NYC standard:', nyc[0]);
  assert.ok(nyc.some(v => /Not yet competent|not sufficient|Not on record|Not complete/i.test(v)));
  const nycBox = await pg.$$eval('#rp-s-nyc optgroup[label="Standard comments"] option', o => o.map(x => x.value));
  assert.match(nycBox[0], /^Not yet met: /);
  // text box: pick adds the text
  await pg.selectOption('#rp-s-good', { index: 1 });
  assert.match(await pg.inputValue('#rp-good'), /Assistant: the learner did well/);
  await pg.click('#rp-s-act'); await pg.keyboard.press('Escape');
  await pg.evaluate(() => document.querySelector('#rp-s-' + document.querySelector('[id^="rp-r-"]').id.slice(5)).scrollIntoView());
  await pg.screenshot({ path: OUT + '/rep-suggest-page.png' });
  // "Other" focuses the box; a typed comment is kept for next time
  await pg.selectOption('#rp-s-act', '__other__');
  assert.strictEqual(await pg.evaluate(() => document.activeElement.id), 'rp-act');
  await pg.fill('#rp-act', 'My own typed action plan.');
  await pg.click('#pfBody button:has-text("Save without signing")');
  await until(async () => JSON.stringify((await db.doc('poeA/us335815_' + stu.uid).get()).data() || {}).includes('My own typed action plan.'), 'the report');
  await pg.click('#pfModal button:has-text("Close")').catch(() => {});
  await pg.evaluate(uid => window.tsOpen('us335815', uid, 'rep', null), stu.uid);
  await pg.waitForSelector('#pfModal:not([hidden]) #rp-s-act optgroup[label^="⭐"] option', { state: 'attached', timeout: 20000 });
  const mine = await pg.$$eval('#rp-s-act optgroup[label^="⭐"] option', o => o.map(x => x.value));
  console.log('kept:', mine);
  assert.ok(mine.includes('My own typed action plan.'));
  // NVC logbook review: PM wording, suggestions follow "Requirement met?", Other present
  await pg.click('#pfModal button:has-text("Close")').catch(() => {});
  await pg.evaluate(uid => window.tsOpen('us900026', uid, 'log', null), stu.uid);
  await pg.waitForSelector('#pfModal:not([hidden]) #sg-lg-c', { timeout: 30000 }); await shows(pg, '#pfBody', /practical \(PM\) modules found competent/);
  await pg.click('#pfModal button:has-text("Close")').catch(() => {});
  await pg.evaluate(uid => window.tsOpen('us900026', uid, 'log', null), stu.uid);
  await pg.waitForSelector('#pfModal:not([hidden]) #sg-lg-c', { timeout: 30000 }); await shows(pg, '#pfBody', /1 \/ 2\s*practical \(PM\) modules found competent/);
  const card = await pg.textContent('#pfBody');
  console.log('card:', card.replace(/\s+/g, ' ').slice(0, 500));
  assert.ok(!/guided activities|hours guiding/.test(card), 'no guiding wording on the NVC logbook');
  let lg = await pg.$$eval('#sg-lg-c option', o => o.map(x => x.value));
  console.log('log (blank):', lg[1]);
  assert.match(lg[1], /^Not yet met/); assert.ok(lg.includes('__other__'));
  await pg.selectOption('#lg-r', 'C');
  lg = await pg.$$eval('#sg-lg-c option', o => o.map(x => x.value));
  console.log('log (C):', lg[1]);
  assert.match(lg[1], /^Requirement met: 1 of 2 PM project tasks/);
  await pg.selectOption('#sg-lg-c', { index: 1 });
  assert.match(await pg.inputValue('#lg-c'), /^Requirement met/);
  await pg.locator('#pfModal').first().screenshot({ path: OUT + '/log-suggest.png' });
  console.log('REPC UI CHECK PASSED');
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
