// Emulator UI check of the student upload labels on the 🖊️ To sign list (23 Dec 2026).
//   firebase emulators:exec --config firebase.test.json --project demo-lwec --only firestore,auth \
//     "node functions/test/tosign-uploads-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.';
(async () => {
  const D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' });
  await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('courses/us335815').set({ code: 'US335815', title: 'Unit', nmods: 1, published: true });
  const names = { none: 'Anna Nothing', fresh: 'Ben Fresh', agr: 'Carl Agreement', done: 'Dora Done', redo: 'Eve Redo', filed: 'Finn Filed' };
  for (const [uid, name] of Object.entries(names)) {
    await db.doc('users/' + uid).set({ name, role: 'student' });
    await db.doc('enrol/us335815_' + uid).set({ uid, cid: 'us335815', prog: '71549', name, email: uid + '@test.local', active: true, code: 'X', at: t(40 * D) });
  }
  const ev = (id, uid, x) => db.doc('evidence/' + id).set(Object.assign({ uid, name: id + '.pdf', title: id, us: 'US335815', type: 'application/pdf', size: 1000, url: 'https://example.test/' + id, path: 'evidence/' + uid + '/' + id, at: t(D) }, x));
  await Promise.all([
    ...[1, 2, 3, 4].map(n => ev('photo' + n, 'fresh', { at: t(n * D) })),
    ev('scan', 'agr', { title: 'My form', name: 'Signed_Agreement_<b>x</b>.pdf' }),
    ev('old', 'done', { review: { status: 'accepted' } }),
    ev('bad', 'redo', { review: { status: 'redo', comment: 'blurry' } }),
    ev('lpa', 'filed', { us: 'ADMIN', slot: 'ADM-LPA', byStaff: true, review: { status: 'accepted' } })]);
  const b = await chromium.launch(), FB = process.env.FBJS, errs = [];
  const ctx = await b.newContext({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 });
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
  const pg = await ctx.newPage(); pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
  await pg.fill('#li_email', 'limpopowt@gmail.com'); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
  await pg.waitForSelector('#navToSign:not([hidden])', { state: 'attached', timeout: 20000 });
  await pg.evaluate(() => window.showTab('tosign'));
  await pg.waitForSelector('#tsList .tsup', { timeout: 20000 });
  // the text and Open buttons between one student's name and the next
  const block = name => pg.evaluate(n => { const h = [...document.querySelectorAll('#tsList > h3')].find(x => x.textContent.includes(n)); if (!h) return null; let s = '', links = []; for (let e = h.nextElementSibling; e && e.tagName !== 'H3' && e.tagName !== 'DETAILS'; e = e.nextElementSibling) { s += e.textContent + '\n'; links.push(...[...e.querySelectorAll('button')].filter(x => /Open file/.test(x.textContent)).map(x => x.getAttribute('onclick'))); } return { s, links }; }, name);
  const B = {}; for (const [k, n] of Object.entries(names)) { B[k] = await block(n); console.log('==', n, '\n' + (B[k] ? B[k].s.slice(0, 500) : null), B[k] && B[k].links); }
  assert.match(B.none.s, /Nothing uploaded yet/); assert.match(B.none.s, /No signed agreement uploaded yet/); assert.equal(B.none.links.length, 0);
  assert.match(B.fresh.s, /4 new files, newest uploaded/); assert.match(B.fresh.s, /See all 4/); assert.equal(B.fresh.links.length, 3);
  assert.match(B.fresh.s, /No signed agreement uploaded yet/);
  assert.match(B.agr.s, /New file uploaded/); assert.match(B.agr.s, /may be the agreement/); assert.ok(B.agr.s.includes('<b>x</b>'), 'file name is shown as text');
  assert.match(B.done.s, /No new files/); assert.match(B.redo.s, /Sent back for correction/);
  assert.ok(!/agreement uploaded|may be the agreement/.test(B.filed.s), 'agreement line gone once the scan is filed');
  assert.match(B.filed.s, /Nothing uploaded yetby the student. Staff added 1 file/);
  await pg.screenshot({ path: OUT + '/tosign.png', fullPage: true });
  // live: a new upload changes the label by itself
  await ev('late', 'none', {}); await pg.waitForFunction(() => [...document.querySelectorAll('#tsList > h3')].find(x => x.textContent.includes('Anna')).nextElementSibling.textContent.includes('New file uploaded'), null, { timeout: 10000 });
  // Who must do what: every line to sign opens the document itself, and nothing is signed by opening it (29 Dec 2026)
  await pg.evaluate(() => window.showTab('duties'));
  await pg.waitForFunction(() => /Open the agreement/.test(document.getElementById('dutyList').textContent), null, { timeout: 20000 });
  const duty = await pg.evaluate(() => { const L = document.getElementById('dutyList'); return { old: [...L.querySelectorAll('button')].filter(x => /Sign$/.test(x.textContent.trim())).length, text: L.textContent, file: [...L.querySelectorAll('.tsagr button')].length }; });
  assert.equal(duty.old, 0, 'no bare Sign button'); assert.doesNotMatch(duty.text, /signed in black ink/, 'an agreement still to sign does not read as signed'); assert.match(duty.text, /No signed agreement uploaded yet/); assert.match(duty.text, /may be the agreement/); assert.ok(duty.file >= 1, 'the uploaded agreement can be opened here');
  await pg.evaluate(() => { document.querySelectorAll('#dutyList details').forEach(d => { d.open = true; }); });
  await pg.screenshot({ path: OUT + '/duties.png', fullPage: true });
  await pg.evaluate(() => [...document.querySelectorAll('#dutyList button')].find(x => /Open the agreement/.test(x.textContent) && x.getAttribute('onclick').includes("'none'")).click());
  await pg.waitForFunction(() => !document.getElementById('pfModal').hidden && /Anna Nothing/.test(document.getElementById('pfTitle').textContent), null, { timeout: 20000 });
  await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + '/agreement.png' });
  assert.ok(!(((await db.doc('poeA/prog_none').get()).data() || {}).f || {}).lpaA, 'opening it saves and signs nothing');
  await pg.evaluate(() => { document.getElementById('pfModal').hidden = true; window.showTab('tosign'); });
  await pg.setViewportSize({ width: 390, height: 900 }); await pg.waitForTimeout(500);
  const wide = await pg.evaluate(() => [...document.querySelectorAll('.tsup *, .tsagr *')].filter(e => e.getBoundingClientRect().right > document.getElementById('tsList').getBoundingClientRect().right + 1).map(e => e.textContent));
  const page = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map(e => e.tagName + '.' + e.className + '#' + e.id + ' ' + e.textContent.slice(0, 60)));
  console.log('beyond the phone screen:', page);
  assert.deepEqual(wide, [], 'upload labels fit on a phone');
  await pg.screenshot({ path: OUT + '/tosign-phone.png' });
  await pg.evaluate(() => [...document.querySelectorAll('#tsList button')].find(x => x.textContent.startsWith('See all')).click());
  await pg.waitForFunction(() => !document.getElementById('stuDetail').hidden, null, { timeout: 10000 });
  assert.deepEqual(errs, []);
  await b.close(); console.log('OK'); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
