// Emulator UI check of module feedback and module evaluations. Seeds an assessor and a student with
// two competent modules (one done before the evaluation rule, with module 3 already started), lets
// the To sign tab draft the feedback (MODFB_FAKE=1: a stand-in for Claude), signs one, then checks the
// student side: module 3 stays open, evaluation + answer to the feedback, the PoE PDF and the summary.
//   MODFB_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
//     --only functions,firestore,auth "node functions/test/modfb-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'johann@test.local', password: 'secret123', displayName: 'Johann Test' });
  const stu2 = await auth.createUser({ email: 'pero@test.local', password: 'secret123', displayName: 'Pero Test' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('sig/' + staff.uid).set({ uid: staff.uid, name: 'E.Z. Wessels', png: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' });
  const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
  for (const [u, nm] of [[stu, 'Johann Test'], [stu2, 'Pero Test']]) {
    await db.doc('users/' + u.uid).set({ name: nm, role: 'student' });
    await db.doc('enrol/us335815_' + u.uid).set({ uid: u.uid, cid: 'us335815', name: nm, email: u.email, active: true, code: 'X', at: t(40 * D) });
    await db.doc('agree/' + u.uid).set({ uid: u.uid, name: nm, at: t(40 * D) });
  }
  await db.doc('courses/us335815').set({ code: 'US335815', title: 'Conduct a guided biome experience', nmods: 12, published: true });
  for (const m of ['m01', 'm02', 'm03']) await db.doc('courses/us335815/modules/' + m).set({ title: 'Module ' + m, guide: 'storage:courses/us335815/' + m + '/guide.pdf', prev: m === 'm01' ? '' : 'm0' + (+m[2] - 1) });
  const mk = (n, extra) => Object.assign({ outcome: 'C', by: 'E.Z. Wessels', reg: '613/A/00337/2020', at: t(n * D), good: 'Good answers on the food web.', total: 17, max: 20 }, extra || {});
  // Johann: modules 1 and 2 competent, module 3 already started (before the evaluation rule)
  await db.doc('results/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', passed: { m01: true, m02: true },
    marks: { m01: mk(10), m02: mk(5, { improve: [{ n: 4, s: 1, max: 3, tip: 'Only one grass named.' }] }) },
    hist: { m01: [mk(10, { qa: [{ n: 1, type: 'WRITTEN', q: 'Explain the food web', a: 'Grass, zebra, lion', s: 3, max: 3, tags: ['SO1-AC2'] }] })], m02: [mk(5)] } });
  await db.doc('progress/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', current: { mid: 'm03', item: 'module', at: t(D) }, mods: { m03: { opened: { guide: t(D) } } } });
  // Pero: module 1 competent, module 2 not started: it waits for the evaluation
  await db.doc('results/us335815_' + stu2.uid).set({ uid: stu2.uid, cid: 'us335815', passed: { m01: true }, marks: { m01: mk(3) }, hist: { m01: [mk(3)] } });

  // the trigger drafts new competent modules; remove those drafts so the To sign tab must do the backfill
  for (let i = 0; i < 30; i++) { if ((await db.collection('modfb').get()).size >= 3) break; await sleep(1000); }
  for (const d of (await db.collection('modfb').get()).docs) await d.ref.delete();
  const b = await chromium.launch(), FB = process.env.FBJS;
  const page = async () => { const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
    await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror:', e.message));
    pg.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
    pg.on('dialog', d => d.accept()); return pg; };
  const login = async (pg, email) => { await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
    await pg.fill('#li_email', email); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn'); };

  // wait until the page says it: records arrive one by one, and a busy computer needs longer than any fixed pause
  const shows = (p, sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).textContent || ''), [sel, re.source], { timeout: 30000 });
  const sign = async (p, name) => {
    await p.waitForSelector('#sigModal:not([hidden])');
    if (await p.$eval('#sg_drawBox', e => e.hidden)) await p.click('#sg_drawBtn');
    await p.fill('#sg_name', name); await p.waitForTimeout(300);
    const bx = await p.locator('#sg_pad').boundingBox();
    await p.mouse.move(bx.x + 20, bx.y + 20); await p.mouse.down(); await p.mouse.move(bx.x + 120, bx.y + 60, { steps: 5 }); await p.mouse.up();
    await p.click('#sigModal button[onclick="sgOk()"]');
    await p.waitForFunction(() => /Signed and saved/.test(document.getElementById('toast').textContent), null, { timeout: 20000 });
  };
  // ---- assessor: To sign drafts the backfill by itself
  const pg = await page(); await login(pg, 'limpopowt@gmail.com');
  await pg.waitForSelector('#navToSign:not([hidden])', { state: 'attached', timeout: 20000 });
  await pg.evaluate(() => localStorage.setItem('lwec_assessor', JSON.stringify({ name: 'E.Z. Wessels', reg: '613/A/00337/2020' })));
  await pg.evaluate(() => window.showTab('tosign'));
  for (let i = 0; i < 40; i++) { const n = (await db.collection('modfb').get()).docs.filter(d => d.data().status === 'done').length; if (n >= 3) break; await sleep(1500); }
  const drafts = (await db.collection('modfb').get()).docs.map(d => d.id + ':' + d.data().source);
  console.log('drafts:', drafts.join(' | '));
  assert.strictEqual(drafts.length, 3);
  await shows(pg, '#tsList', /Module feedback: Module 1[\s\S]*Draft ready/);
  await pg.locator('#tab-tosign').screenshot({ path: OUT + '/mf-tosign.png' });
  // Who must do what names the unit standard, so a Module 1 under two unit standards does not read the same (1 Jan 2027)
  await pg.evaluate(() => window.showTab('duties'));
  await shows(pg, '#dutyList', /Johann Test · US 335815 · Module feedback: Module 1/);
  await shows(pg, '#dutyList', /Johann Test · CATHSSETA learning programme agreement/);   // a form for the whole programme names none
  await pg.evaluate(() => window.showTab('tosign'));
  // open Johann's module 1 feedback, change a word, sign
  await pg.evaluate(uid => window.tsOpen('us335815', uid, 'modFb', 'm01'), stu.uid);
  await pg.waitForSelector('#pf-good', { timeout: 20000 });
  assert.match(await pg.inputValue('#pf-good'), /food web clearly/);
  await pg.fill('#pf-next', 'Revise the grasses and log two guided walks this month.');
  await pg.locator('#pfModal .pbox').screenshot({ path: OUT + '/mf-staff-form.png' });
  await pg.click('#pfBody button:has-text("Save and sign")');
  await sign(pg, 'E.Z. Wessels');
  const fbDoc = (await db.doc('poeA/us335815_' + stu.uid).get()).data().f.modFb.m01;
  assert.ok(fbDoc.sig && /grasses/.test(fbDoc.v.next));

  // ---- Pero: module 2 waits for the evaluation of module 1
  const p2 = await page(); await login(p2, 'pero@test.local');
  await p2.waitForSelector('#courseCards button', { timeout: 20000 }); await p2.click('#courseCards button');
  await p2.waitForSelector('#mod-m02', { timeout: 20000 });
  await shows(p2, '#mod-m02', /Evaluate Module 1 first/);
  await shows(p2, '#mfCall', /1 to do/);
  await p2.click('#mod-m02 .mh');
  await p2.waitForSelector('#pf-r1', { timeout: 10000 });
  for (const k of ['r1', 'r2', 'r3', 'r4', 'r5']) await p2.selectOption('#pf-' + k, '4');
  await p2.fill('#pf-better', 'More photos of grasses please.');
  await p2.locator('#pfModal .pbox').screenshot({ path: OUT + '/mf-eval-form.png' });
  await p2.click('#pfBody button:has-text("Save and sign")');
  await sign(p2, 'Pero Test');
  await p2.waitForTimeout(1500);
  assert.doesNotMatch(await p2.textContent('#mod-m02'), /Evaluate the module before first/);

  // ---- Johann: module 3 stays open; feedback on module 1 to answer
  const p1 = await page(); await login(p1, 'johann@test.local');
  await p1.waitForSelector('#courseCards button', { timeout: 20000 }); await p1.click('#courseCards button');
  await p1.waitForSelector('#mod-m03', { timeout: 20000 });
  await shows(p1, '#mod-m03', /Open(?![\s\S]*Evaluate Module \d+ first)/);   // started before the rule, so it stays open
  await shows(p1, '#mfCall', /4 to do/);
  const call = await p1.textContent('#mfCall'); console.log('johann callout:', call.replace(/\s+/g, ' '));
  // 4 to do = two evaluations + one feedback answer + the next step of module 1
  await p1.click('#mod-m01 .mh'); await shows(p1, '#mod-m01', /grasses and log two guided walks/);
  await p1.screenshot({ path: OUT + '/mf-student-module.png', fullPage: true });
  await p1.click('#mfCall button:has-text("Answer the feedback")');
  await p1.waitForSelector('#pf-clear'); await p1.selectOption('#pf-clear', { index: 1 }); await p1.fill('#pf-note', 'Thank you, I will.');
  for (const x of await p1.locator('#pfBody .ackb').all()) await x.locator('button', { hasText: 'Understood' }).click();   // every point needs an answer before signing
  await p1.locator('#pfModal .pbox').screenshot({ path: OUT + '/mf-ack-form.png' });
  await p1.click('#pfBody button:has-text("Save and sign")');
  await sign(p1, 'Johann Test');
  assert.ok((await db.doc('poeL/us335815_' + stu.uid).get()).data().f.modAck.m01.sig);
  // a student cannot read the drafts
  const leak = await p1.evaluate(async () => { try { const m = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'); await m.getDocs(m.collection(m.getFirestore(), 'modfb')); return 'read'; } catch (e) { return e.code; } });
  console.log('student reading drafts:', leak); assert.strictEqual(leak, 'permission-denied');

  // ---- assessor: PoE PDF and the evaluations summary
  await pg.click('#tab-tosign button:has-text("Module evaluations by learners")');
  await pg.waitForFunction(() => /1<\/b> evaluations so far/.test(document.getElementById('pfBody').innerHTML), null, { timeout: 15000 });
  await pg.locator('#pfModal .pbox').screenshot({ path: OUT + '/mf-summary.png' });
  await pg.click('#pfModal button:has-text("Close")');
  await pg.evaluate(() => window.showTab('monitor')); await pg.waitForSelector('#tab-monitor:not([hidden])');   // the menu is grouped in drop-downs since 20 Dec
  await pg.locator('#monTable tr.click', { hasText: 'Johann' }).click(); await pg.waitForSelector('#stuDetail button:has-text("Full PoE (PDF)")', { timeout: 20000 });
  await pg.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await pg.click('#stuDetail button:has-text("Full PoE (PDF)")');
  await pg.waitForFunction(() => window.__printed, null, { timeout: 30000 });
  const slips = await pg.textContent('#slips');
  assert.match(slips, /Assessor feedback on this module[\s\S]*grasses and log two guided walks[\s\S]*Learner response to the feedback[\s\S]*Thank you, I will/);
  await pg.emulateMedia({ media: 'print' });
  await pg.locator('#slips .pr-page', { hasText: 'Assessor feedback on this module' }).first().screenshot({ path: OUT + '/mf-poe.png' });
  console.log('MODFB UI CHECK PASSED');
  await b.close(); process.exit(0);
})().catch(async e => { console.error(e); process.exit(1); });
