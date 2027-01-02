// "📊 Students" on the staff home page must open a list with every student it counted, also when the Programme box on
// Student monitor still remembers another programme (31 Dec 2026: 9 students counted, "No student ..." shown).
// Run it with: node functions/test/run-checks.js ov-students-ui
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright'), assert = require('assert');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.';
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  const t = Timestamp.fromMillis(Date.now() - 864e5);
  for (const [uid, name, prog, cid] of [['s1', 'Anna Guide', 'SAQA71549', 'us335815'], ['s2', 'Ben Guide', 'SAQA71549', 'us335815'], ['s3', 'Cara Venture', 'NVC', 'us900026']])
    await db.doc('enrol/' + cid + '_' + uid).set({ uid, cid, prog, name, email: uid + '@test.local', active: true, code: 'X', at: t });
  await db.doc('courses/us335815').set({ code: 'US335815', title: 'Conduct a guided biome experience', nmods: 12, published: true });
  await db.doc('courses/us900026').set({ code: 'SP900026', title: 'New Venture Creation', nmods: 8, published: true });
  const b = await chromium.launch(), FB = process.env.FBJS;
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  await ctx.addInitScript(() => localStorage.setItem('lwec_staff_prog', 'NVC'));
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('pageerror:', e.message));
  const shows = (sel, re) => pg.waitForFunction(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).innerText || ''), [sel, re.source], { timeout: 30000 });
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html');
  await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.fill('#li_email', 'limpopowt@gmail.com'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForSelector('#tab-check:not([hidden])', { timeout: 30000 }); await pg.evaluate(() => window.showTab('course'));   // staff land on Work to check
  const students = cid => pg.click(`#tab-course button[onclick="ovMonitor('${cid}')"]`, { timeout: 30000 });
  // the home page is opened before the lists are in: the counts must follow by themselves, not after the minute refresh (2 Jan 2027)
  await shows('#tab-course', /US335815[^\n]*\s+2\s/);
  await students('us335815');
  await shows('#monTable', /Anna Guide[\s\S]*Ben Guide/);
  await pg.screenshot({ path: OUT + '/ov-students.png' });
  assert.strictEqual(await pg.inputValue('#stProg'), '', 'the Programme box says All programmes');
  assert.strictEqual(await pg.evaluate(() => localStorage.getItem('lwec_staff_prog')), 'NVC', 'the remembered choice is kept');
  await b.close(); console.log('home page Students button: ok'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
