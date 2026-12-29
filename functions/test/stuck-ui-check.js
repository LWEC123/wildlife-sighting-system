// Emulator UI check of "🆘 I'm stuck" (26 Dec 2026, all courses), on a phone and on a computer.
//   firebase emulators:exec --config firebase.test.json --project demo-lwec --only firestore,auth "node functions/test/stuck-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
// The help service is the real functions/help.js, run here, with a stand-in for the assistant and the mail.
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { chromium } = require('playwright');
const assert = require('assert');
const { handleChat, stuckWeek } = require('../help');
initializeApp({ projectId: 'demo-lwec' });
const db = getFirestore(), auth = getAuth(), OUT = process.env.SP || '.', mails = [], asked = [];
const PU = 'nXLcWd6HrjfeU88PEDB0PFvAwRi1';
const deps = { db, auth, now: () => Date.now(), wp: async () => ({}), whatsapp: async () => {}, mail: async (to, subject, html, rt) => { mails.push({ to, subject, html, rt }); },
  claude: async p => { asked.push(p); return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'A floor price is the lowest price you can ask without losing money on that hunt.' }] }; } };
(async () => {
  const t = Timestamp.fromMillis(Date.now() - 40 * 86400e3);
  await db.doc('mentors/' + PU).set({ name: 'D.P.J. Steyn', role: 'facilitator' }); await db.doc('users/' + PU).set({ name: 'D.P.J. Steyn', email: 'pieter@test.local' });
  const mids = ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08'];
  const seed = async (email, name, prog, cid, code, title, passed) => {
    const u = await auth.createUser({ email, password: 'secret123', displayName: name });
    await db.doc('users/' + u.uid).set({ name, role: 'student' });
    await db.doc('enrol/us335815_' + u.uid).set(Object.assign({ uid: u.uid, cid: 'us335815', name, email, active: true, code: 'X', at: t, facilitator: 'D.P.J. Steyn' }, prog ? { prog } : {}));
    await db.doc('agree/' + u.uid).set({ uid: u.uid, name, at: t });
    await db.doc('courses/' + cid).set({ code, title, nmods: 8, published: true });
    for (const [i, m] of mids.entries()) await db.doc('courses/' + cid + '/modules/' + m).set({ title: 'Module title ' + (i + 1), prev: i ? mids[i - 1] : '', guide: 'storage:courses/x/guide.pdf' });
    const mk = { outcome: 'C', by: 'E.Z. Wessels', at: t, total: 9, max: 10 };
    await db.doc('results/' + cid + '_' + u.uid).set({ uid: u.uid, cid, passed: Object.fromEntries(passed.map(m => [m, true])), marks: Object.fromEntries(passed.map(m => [m, mk])), hist: {} });
    return u; };
  await seed('hamzah@test.local', 'Hamzah Test', 'NVC', 'us900026', 'SP900026', 'New Venture Creation', mids);
  await seed('thandi@test.local', 'Thandi Test', '', 'us335815', 'US335815', 'Conduct a guided biome experience', []);
  const b = await chromium.launch({ executablePath: process.env.CHROME }), FB = process.env.FBJS;
  const open = async (email, cid, vp) => { const c = await b.newContext({ viewport: vp, isMobile: vp.width < 500, hasTouch: vp.width < 500 }); const pg = await c.newPage(); pg.errs = [];
    await c.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: FB + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
    await c.route(/helpChat$/, async r => { if (pg.offline) return r.abort(); const x = await handleChat(deps, JSON.parse(r.request().postData()), '1.2.3.4'); await r.fulfill({ status: x.status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ reply: x.reply, ok: !!x.ok, need: x.need }) }); });
    pg.on('pageerror', e => { pg.errs.push(e.message); console.log('pageerror', e.message); }); pg.on('dialog', d => d.accept());
    await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 });
    await pg.click('#lwh-btn'); assert.strictEqual(await pg.locator('#lwh-chips button', { hasText: 'stuck' }).count(), 0, 'not offered before sign-in'); await pg.click('#lwh-x');
    await pg.fill('#li_email', email); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn');
    await pg.waitForSelector('#courseCards button', { timeout: 30000 });
    await pg.evaluate(c => window.openCourse(c), cid); await pg.waitForSelector('#courseView:not([hidden])', { timeout: 20000 }); return pg; };
  const last = pg => pg.locator('#lwh-log .lwh-m').last().textContent();
  // the answer comes a moment later: wait for it instead of guessing how long it takes
  const says = (pg, re) => pg.waitForFunction(r => new RegExp(r).test(([...document.querySelectorAll('#lwh-log .lwh-m')].pop() || {}).textContent || ''), re.source, { timeout: 15000 });
  const press = async (pg, txt) => { await pg.locator('#lwh-log .lwh-bs button', { hasText: txt }).first().click(); await pg.waitForTimeout(250); };
  const shot = (pg, n) => pg.screenshot({ path: OUT + '/stuck-' + n + '.png' });

  // ---------- NVC on a phone, from the button in Stage 2 ----------
  let pg = await open('hamzah@test.local', 'us900026', { width: 390, height: 800 });
  await pg.waitForSelector('#phst-2', { state: 'attached' }); await pg.evaluate(() => window.phGo(2)); await pg.waitForSelector('#phst-2[open] .stuckb', { timeout: 15000 });
  const sb = pg.locator('#phst-2 .stuckb'); assert.strictEqual(await sb.count(), 1); await sb.scrollIntoViewIfNeeded(); await shot(pg, '1-button'); await sb.click(); await pg.waitForTimeout(300);
  await says(pg, /Stage 2: Get real prices/); await shot(pg, '2-choices');
  await press(pg, "I don't know what to do here"); await says(pg, /Pricing Preparation[\s\S]*Did this help/); await shot(pg, '3-answer');
// the popup's own address is not a safe thing to read: it is empty until the PDF starts to open, and stays empty where the browser downloads PDFs
  const [pop, pdf] = await Promise.all([pg.waitForEvent('popup'), pg.context().waitForEvent('response', { predicate: r => /Pricing_Preparation_v[\d.]+\.pdf/.test(r.url()), timeout: 15000 }), pg.locator('.lwh-bs button', { hasText: 'Pricing Preparation' }).click()]); assert.strictEqual(pdf.status(), 200); await pop.close();
  await press(pg, 'still stuck'); await shot(pg, '4-still'); await press(pg, 'Choose another'); await press(pg, 'calculator'); await press(pg, 'LOSS or MARGINAL'); await says(pg, /Red LOSS/);
  await press(pg, 'still stuck'); await press(pg, 'Ask a person');
  pg.offline = true; await pg.fill('#lwh-in', 'My tab 3 stays red.'); await pg.click('#lwh-send'); await says(pg, /NOT sent/); assert.strictEqual(mails.length, 0);
  pg.offline = false; await press(pg, 'Try again'); await says(pg, /Sent/); await shot(pg, '5-sent');
  assert.strictEqual(mails.length, 1); assert.strictEqual(mails[0].to, 'limpopowt@gmail.com, pieter@test.local'); assert.strictEqual(mails[0].rt, 'hamzah@test.local'); assert.match(mails[0].html, /My tab 3 stays red/); assert.match(mails[0].html, /LOSS or MARGINAL/);
  require('fs').writeFileSync(OUT + '/stuck-mail.html', mails[0].html);
  await press(pg, 'another question'); await press(pg, 'a word'); await press(pg, 'Type the word'); await pg.fill('#lwh-in', 'floor price'); await pg.click('#lwh-send');
  await says(pg, /lowest price[\s\S]*Did this help/); assert.match(asked[0].system[1].text, /Stage 2 \(THE STUDENT IS HERE\)/); await press(pg, 'Yes, thank you'); await says(pg, /Well done/);
  await press(pg, 'another question'); await press(pg, 'hand in'); await press(pg, 'Upload now'); await pg.waitForSelector('#lwh-box.open', { state: 'detached' }); await pg.waitForSelector('#phst-2[open]');
  await pg.evaluate(() => { imStuck({ top: 1 }); }); await says(pg, /Where are you stuck/); assert.strictEqual(await pg.locator('.lwh-bs button', { hasText: /^Stage/ }).count(), 10); await shot(pg, '6-where');
  await press(pg, 'Stage 7'); await press(pg, "waiting for someone"); await says(pg, /two days at AES/);
  // a module step with several documents: "Upload now" shows the document's own button
  await pg.locator('#lwh-x').click(); await pg.evaluate(() => toggleMod('m03')); await pg.waitForSelector('#todo-m03 .stuckb', { timeout: 10000 });
  await pg.evaluate(() => imStuck({ mid: 'm03', step: 1 })); await pg.waitForTimeout(300); await press(pg, 'hand in'); await press(pg, 'Upload now');
  await pg.waitForSelector('#todo-m03 .updoc.upflash', { timeout: 15000 });
  assert.deepStrictEqual(pg.errs, []);

  // ---------- another course on a computer, from the to-do list ----------
  pg = await open('thandi@test.local', 'us335815', { width: 1200, height: 850 });
  await pg.click('#mod-m01 .mh'); await pg.waitForSelector('#todo-m01 .stuckb', { timeout: 10000 }); await pg.waitForTimeout(600);
  await pg.locator('#todo-m01 .stuckb').last().click(); await pg.waitForTimeout(300); await says(pg, /Where are you stuck/); await shot(pg, '7-course-where');
  await press(pg, 'Photo 1 animal sign'); await press(pg, 'hand in'); await says(pg, /track, dung, nest or call/); await shot(pg, '8-course-answer');
  const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 5000 }), press(pg, 'Upload now')]); assert.ok(fc);
  assert.strictEqual(await pg.locator('.phst').count(), 0); assert.deepStrictEqual(pg.errs, []);
  await pg.waitForTimeout(800); console.log(JSON.stringify(await stuckWeek(db, Date.now())));
  await b.close(); console.log('stuck UI check ok'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
