// Emulator UI check of the Learner support log (reminders). Seeds a staff user and a quiet student,
// opens a TEST COPY of the portal wired to the emulators (served on 127.0.0.1:8765), previews and
// sends a reminder (REMIND_FAKE=1: nothing is emailed), logs a phone call, checks that a student
// cannot read the log, and renders the PoE page. Screenshots go to $SP.
//   REMIND_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
//     --only functions,firestore,auth "node functions/test/remind-ui-check.js"
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.';
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  const stu = await auth.createUser({ email: 'kyle@test.local', password: 'secret123', displayName: 'Kyle Talbot' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('sig/' + staff.uid).set({ name: 'E.Z. Wessels' });
  await db.doc('users/' + stu.uid).set({ name: 'Kyle Talbot', role: 'student' });
  const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
  await db.doc('enrol/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', name: 'Kyle Talbot', email: 'kyle@test.local', active: true, code: 'X', at: t(40 * D) });
  await db.doc('agree/' + stu.uid).set({ uid: stu.uid, name: 'Kyle Talbot', at: t(40 * D) });
  await db.doc('courses/us335815').set({ code: 'US335815', title: 'Conduct a guided biome experience', nmods: 12, published: true });
  await db.doc('courses/us335815/modules/m03').set({ title: 'The Forest Biome' });
  await db.doc('progress/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', lastSeen: t(9 * D), current: { mid: 'm03', item: 'video', at: t(9 * D) }, mods: { m03: { opened: { guide: t(9 * D) } } } });
  await db.collection('contactlog').add({ uid: stu.uid, name: 'Kyle Talbot', email: 'kyle@test.local', kind: 'auto', step: 1, channel: 'email', subject: 'Keep going: US 335815 Module 3: The Forest Biome is waiting for you', text: 'Hi Kyle, …', status: 'sent', at: t(2 * D), back: null, by: 'Automatic reminder 1 (portal)' });

  const b = await chromium.launch();
  const FB = process.env.FBJS;
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  // wait until the page says it: records arrive one by one, and a busy computer needs longer than any fixed pause
  const shows = (p, sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).textContent || ''), [sel, re.source], { timeout: 30000 });
  const until = async (f, what) => { for (let i = 0; i < 100; i++) { const x = await f(); if (x) return x; await new Promise(z => setTimeout(z, 250)); } throw new Error('Not saved in 25 seconds: ' + what); };
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('pageerror:', e.message));
  pg.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html');
  await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.fill('#li_email', 'limpopowt@gmail.com'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForSelector('#tab-check:not([hidden])', { timeout: 20000 }); await pg.evaluate(() => window.showTab('monitor'));   // staff land on Work to check
  await pg.waitForSelector('#tab-monitor:not([hidden])', { timeout: 20000 });
  await shows(pg, '#monTable', /reminded 2 days ago/);
  const row = await pg.textContent('#monTable');
  console.log('monitor row:', row.replace(/\s+/g, ' ').slice(0, 300));
  await pg.click('#monTable tr.click'); await pg.waitForSelector('#stuSupport:not([hidden])', { timeout: 20000 });
  await pg.fill('#sup_note', 'Your practical is booked for Friday. Please finish Module 4 before then.');
  await pg.click('#stuSupport button:has-text("Preview the email")');
  await pg.waitForSelector('#stuSupport button:has-text("Send it to")', { timeout: 30000 });
  const prev = await pg.textContent('#stuSupport');
  assert.match(prev, /A message from your assessor at Limpopo Wildlife Eco College/);
  assert.match(prev, /Hi Kyle,[\s\S]*practical is booked[\s\S]*US 335815 Module 3: The Forest Biome[\s\S]*Kind regards\s*E\.Z\. Wessels/);
  await pg.locator('#stuSupport').screenshot({ path: OUT + '/support-preview.png' });
  await pg.click('#stuSupport button:has-text("Send it to")');
  await pg.waitForFunction(() => /Reminder sent/.test(document.getElementById('toast').textContent), null, { timeout: 30000 });
  // log a phone call
  await pg.selectOption('#sup_ch', 'phone');
  await pg.fill('#sup_text', 'Phoned Kyle. He was ill last week and will continue on Monday.');
  await pg.click('#stuSupport button:has-text("Save in the log")');
  await shows(pg, '#stuSupport', /Log \(3\)/);
  await until(async () => (await db.collection('contactlog').where('uid', '==', stu.uid).get()).size >= 3, 'the phone call in the log');   // the page shows the write before the server has it
  const log = (await db.collection('contactlog').where('uid', '==', stu.uid).get()).docs.map(d => d.data());
  console.log('log:', log.map(l => l.kind + '/' + l.channel + '/' + (l.status || '') + '/' + (l.by || '')).join(' | '));
  assert.deepStrictEqual(log.map(l => l.kind).sort(), ['auto', 'manual', 'note']);
  const man = log.find(l => l.kind === 'manual');
  assert.strictEqual(man.status, 'sent'); assert.strictEqual(man.by, 'E.Z. Wessels'); assert.match(man.text, /practical is booked/);
  const tbl = await pg.textContent('#stuSupport');
  assert.match(tbl, /Log \(3\)/); assert.match(tbl, /Phone call/); assert.match(tbl, /Reminder sent by E\.Z\. Wessels/);
  await pg.locator('#stuSupport').screenshot({ path: OUT + '/support-log.png' });
  // automatic reminders switch
  await pg.click('#stuSupport button:has-text("Switch off")');
  await until(async () => (await db.doc('enrol/us335815_' + stu.uid).get()).data().remindOff === true, 'automatic reminders switched off');
  // the PoE page
  await pg.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await pg.click('#stuDetail button:has-text("Full PoE (PDF)")');
  await pg.waitForFunction(() => window.__printed, null, { timeout: 30000 });
  const slips = await pg.textContent('#slips');
  assert.match(slips, /2\. Learner support and communication[\s\S]*Automatic reminder 1 \(portal\)[\s\S]*Reminder sent by E\.Z\. Wessels[\s\S]*Phoned Kyle/);
  await pg.emulateMedia({ media: 'print' });
  const sec = pg.locator('#slips .pr-page', { hasText: 'Learner support and communication' }).first();
  await sec.screenshot({ path: OUT + '/support-poe.png' });
  await pg.emulateMedia({ media: 'screen' });
  // a student cannot read or write the log
  const c2 = await b.newContext(); await c2.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const sp = await c2.newPage();
  await sp.goto('http://127.0.0.1:8765/LWECCourses.html'); await sp.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await sp.fill('#li_email', 'kyle@test.local'); await sp.fill('#li_pass', 'secret123'); await sp.click('#li_btn'); await sp.waitForSelector('#whoBox:not([hidden])', { timeout: 30000 });   // signed in: a refusal must be about this student, not about nobody
  const denied = await sp.evaluate(async () => {
    const F = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');
    const A = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js');
    const db = F.getFirestore(A.getApp());
    const out = [];
    try { await F.getDocs(F.collection(db, 'contactlog')); out.push('read ok'); } catch (e) { out.push('read ' + e.code); }
    try { await F.addDoc(F.collection(db, 'contactlog'), { uid: 'x', kind: 'note', channel: 'phone', when: '2027-03-01', text: 'hello', by: 'me', byUid: 'x', at: F.serverTimestamp() }); out.push('write ok'); } catch (e) { out.push('write ' + e.code); }
    return out.join(', ');
  });
  console.log('student access:', denied);
  assert.strictEqual(denied, 'read permission-denied, write permission-denied');
  await b.close();
  console.log('REMIND UI CHECK OK');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
