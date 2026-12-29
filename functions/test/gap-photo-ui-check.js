// Emulator UI check of "📷 Upload a photo of my written answer" on gap answers (26 Dec 2026, all courses).
// A learner on a phone answers on paper: one gap at a time and all gaps on one page; a photo that stops on the way
// is sent again; the assessor sees the photos on the student page and on Work to check, with suggestions.
//   WORKSUG_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
//     --only functions,firestore,auth,storage "node functions/test/gap-photo-ui-check.js"
// Needs a copy of the portal wired to the emulators on 127.0.0.1:8765 and FBJS (firebase npm package).
const { initializeApp } = require('firebase-admin/app'), { getFirestore, Timestamp } = require('firebase-admin/firestore'), { getAuth } = require('firebase-admin/auth'), { getStorage } = require('firebase-admin/storage');
const { chromium } = require('playwright'), assert = require('assert'), sharp = require('sharp');
initializeApp({ projectId: 'demo-lwec', storageBucket: 'demo-lwec.appspot.com' });
const db = getFirestore(), auth = getAuth(), bucket = getStorage().bucket(), OUT = process.env.SP || '.', D = 86400e3, t = n => Timestamp.fromMillis(Date.now() - n);
const T1 = 'KM01-IAC0201', T2 = 'KM01-IAC0304*', T3 = 'KM01-IAC0405';
const page = (lines, w = 3000, h = 4000) => sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect width="100%" height="100%" fill="#f7f4ea"/>' + lines.map((l, i) => '<text x="200" y="' + (500 + i * 260) + '" font-size="150" font-style="italic" font-family="cursive" fill="#1b2f7a">' + l + '</text>').join('') + '</svg>')).jpeg({ quality: 92 }).toBuffer();
(async () => {
  const staff = await auth.createUser({ email: 'limpopowt@gmail.com', password: 'secret123', displayName: 'Zee Staff' }), stu = await auth.createUser({ email: 'sam@test.local', password: 'secret123', displayName: 'Sam Example' });
  await db.doc('mentors/' + staff.uid).set({ name: 'Zee Staff', role: 'assessor' }); await db.doc('users/' + staff.uid).set({ name: 'Zee Staff', role: 'mentor' });
  await db.doc('users/' + stu.uid).set({ name: 'Sam Example', role: 'student' }); await db.doc('agree/' + stu.uid).set({ uid: stu.uid, name: 'Sam Example', at: t(40 * D) });
  await db.doc('enrol/us335815_' + stu.uid).set({ uid: stu.uid, cid: 'us335815', prog: 'NVC', name: 'Sam Example', email: stu.email, active: true, code: 'X', at: t(40 * D) });
  await db.doc('courses/us900026').set({ code: 'SP900026', title: 'New Venture Creation', nmods: 2, published: true, titles: ['KM-01 Introduction to entrepreneurship', 'KM-02 Developing a new business idea'],
    tagkey: { [T1]: 'KM-01 IAC0201: Explain your own strengths and weaknesses', [T2]: 'KM-01 IAC0304: Explain the importance of knowing your competitors', [T3]: 'KM-01 IAC0405: Explain where help for a new business can be found' } });
  for (const m of ['m01', 'm02']) await db.doc('courses/us900026/modules/' + m).set({ title: m === 'm01' ? 'KM-01 Introduction to entrepreneurship' : 'KM-02 Developing a new business idea', prev: m === 'm01' ? '' : 'm01' });
  const q = (n, text, tags) => ({ n, type: 'WRITTEN', q: text, a: 'Short.', s: 1, max: 4, tags });
  const qa = [q(1, 'Why must an outfitter know their own weaknesses?', [T1]), q(2, 'Why must you know your competitors?', [T2, T3]), q(3, 'Name two places that help new businesses.', [T3])], mk = { outcome: 'C', by: 'E.Z. Wessels', reg: '613', at: t(9 * D), total: 3, max: 12 };
  await db.doc('results/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', passed: { m01: true }, marks: { m01: mk }, hist: { m01: [Object.assign({ qa, ver: 'A' }, mk)] } });
  await db.doc('progress/us900026_' + stu.uid).set({ uid: stu.uid, cid: 'us900026', totalSec: 100, mods: { m01: { submittedAt: t(10 * D) } } });
  const prog = async f => { let r; for (let i = 0; i < 40; i++) { r = (await db.doc('progress/us900026_' + stu.uid).get()).data(); if (f(r)) return r; await new Promise(z => setTimeout(z, 200)); } throw new Error('progress ' + JSON.stringify(r.gaps)); };

  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), errs = [];
  const open = async (email, o) => { const ctx = await b.newContext(o); await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r => r.fulfill({ path: process.env.FBJS + '/' + r.request().url().split('/').pop(), contentType: 'text/javascript' }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(15000); pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); }); pg.on('dialog', d => d.accept());
    await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email', { state: 'visible', timeout: 30000 }); await pg.fill('#li_email', email); await pg.fill('#li_pass', 'secret123'); await pg.click('#li_btn'); return pg; };
  const has = (pg, sel, re) => pg.waitForFunction(([s, r]) => new RegExp(r).test((document.querySelector(s) || {}).textContent || ''), [sel, re.source], { timeout: 25000 });
  const wide = pg => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  // ---- the learner, on a phone ----
  const sp = await open('sam@test.local', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await sp.waitForFunction(() => typeof window.openCourse === 'function'); await sp.waitForSelector('#courseCards button', { timeout: 30000 }); await sp.evaluate(() => window.openCourse('us900026')); await sp.waitForSelector('#gapCard');
  const ph = k => '[data-ph="' + k + '"]', add = async (k, bufs) => { const [fc] = await Promise.all([sp.waitForEvent('filechooser'), sp.click(ph(k) + ' button:has-text("📷")')]); await fc.setFiles(bufs.map((x, i) => ({ name: 'IMG_' + i + '.jpg', mimeType: 'image/jpeg', buffer: x }))); };
  const shots = (k, n) => sp.waitForFunction(([s, m]) => { const l = [...document.querySelectorAll(s + ' img')]; return l.length === m && l.every(i => i.complete && i.naturalWidth > 0); }, [ph(k), n], { timeout: 25000 });
  await sp.locator('#gapCard .sub-entry', { hasText: 'strengths and weaknesses' }).getByRole('button', { name: /Answer the questions again/ }).click(); await sp.waitForSelector('#gq-own');
  assert.match(await sp.textContent('#gapCard'), /Do you write more easily than you type/); assert.strictEqual(await sp.locator('#gapCard button:has-text("Upload a photo of my written answer")').count(), 2);
  await sp.locator(ph('q:m01#1')).scrollIntoViewIfNeeded(); await sp.screenshot({ path: OUT + '/1-phone-button.png' });
  await sp.click('#gapCard button:has-text("Hand in")'); assert.match(await sp.textContent('#toast'), /upload a photo of your written answer/);
  // typed words stay when a photo is added next to them
  await sp.fill('#gq-0', 'See my page.'); const big = await page(['Sam Example, 26 December', 'Question 1', 'If I do not know that I am', 'weak with money, I can price', 'my hunts too low.']);
  await add('q:m01#1', [big]); await shots('q:m01#1', 1); assert.strictEqual(await sp.inputValue('#gq-0'), 'See my page.');
  // weak signal: nothing is lost, Try again sends it
  await sp.route(/127\.0\.0\.1:9199.*(uploadType|name=)/, r => r.request().method() === 'POST' ? r.fulfill({ status: 403, contentType: 'application/json', body: '{"error":{"code":403,"message":"stopped"}}' }) : r.continue());
  await add('o:' + T1, [await page(['In my own words', 'I track well but I am', 'slow on a computer.'])]); await has(sp, ph('o:' + T1), /did not reach us/); await sp.screenshot({ path: OUT + '/2-phone-weak-signal.png' });
  await sp.unroute(/127\.0\.0\.1:9199.*(uploadType|name=)/); await sp.click(ph('o:' + T1) + ' button:has-text("Try again")'); await shots('o:' + T1, 1);
  // something that is not a photo
  await add('o:' + T1, [Buffer.from('not a photo')]); await has(sp, ph('o:' + T1), /could not be opened/);
  // add one more and take it away; a reload keeps the photos
  await add('q:m01#1', [big]); await shots('q:m01#1', 2); await sp.click(ph('q:m01#1') + ' span:nth-child(2) button'); await shots('q:m01#1', 1);
  await sp.locator(ph('q:m01#1')).scrollIntoViewIfNeeded(); await sp.screenshot({ path: OUT + '/3-phone-photo.png' }); assert.ok(await wide(sp) <= 0, 'fits on the phone');
  await sp.reload(); await sp.waitForFunction(() => typeof window.openCourse === 'function'); await sp.waitForSelector('#courseCards button', { timeout: 30000 }); await sp.evaluate(() => window.openCourse('us900026')); await sp.waitForSelector('#gapCard'); await sp.evaluate(x => window.gapToggle(x), T1); await shots('q:m01#1', 1); await shots('o:' + T1, 1);
  await sp.click('#gapCard button:has-text("Hand in")'); let p = await prog(x => x.gaps && x.gaps[T1]), g = p.gaps[T1];
  assert.strictEqual(g.ans[0].a, ''); assert.strictEqual(g.ans[0].p.length, 1); assert.strictEqual(g.ownP.length, 1); assert.match(g.ownP[0].path, new RegExp('^evidence/' + stu.uid + '/NVC/SP900026/gap_\\w+\\.jpg$'));
  const m = await sharp((await bucket.file(g.ans[0].p[0].path).download())[0]).metadata(); assert.strictEqual(Math.max(m.width, m.height), 2400); console.log('one gap handed in ✔');

  // ---- all on one page: question 2 counts for two outcomes, one photo is enough ----
  await sp.click('#gapCard button:has-text("Answer all 2 on one page")'); await sp.waitForSelector('#ga-decl'); await has(sp, '#gaProg', /0 of 2/);
  await add('q:m01#2', [await page(['Question 2', 'I must know their prices', 'and what makes me different.'])]); await shots('q:m01#2', 1);
  await add('o:' + T2, [big, big]); await shots('o:' + T2, 2); await has(sp, '#gaProg', /1 of 2/); await sp.check('#ga-decl'); await sp.locator(ph('o:' + T2)).scrollIntoViewIfNeeded(); await sp.screenshot({ path: OUT + '/4-phone-one-page.png' }); await sp.click('#gapCard button:has-text("Hand in")');
  p = await prog(x => x.gaps[T2]); assert.strictEqual(p.gaps[T2].ownP.length, 2); assert.strictEqual(p.gaps[T2].ans[0].p.length, 1); assert.ok(!p.gaps[T3]);
  await sp.waitForFunction(() => /0 of 1/.test((document.getElementById('gaProg') || {}).textContent)); await shots('q:m01#2', 1);   // the shared question keeps its photo
  await sp.fill('#ga-q-1', 'The SEDA office and the Limpopo business agency.'); await sp.fill('#ga-o-0', 'I will go to the SEDA office first. They help new owners with a business plan. I will also ask an outfitter in my area for advice.'); await has(sp, '#gaProg', /1 of 1/); await sp.check('#ga-decl'); await sp.click('#gapCard button:has-text("Hand in")');
  p = await prog(x => x.gaps[T3]); assert.strictEqual(p.gaps[T3].ans.find(a => a.n === 2).p.length, 1); assert.match(p.gaps[T3].ans.find(a => a.n === 3).a, /SEDA/); console.log('one page handed in ✔');

  // ---- the assessor ----
  const pg = await open('limpopowt@gmail.com', { viewport: { width: 1280, height: 860 } }); await pg.waitForSelector('#tourBox:not([hidden])', { timeout: 30000 }); await pg.evaluate(() => window.tourEnd && window.tourEnd()); await pg.keyboard.press('Escape');
  await has(pg, '#ckList', /3 gap answers/); await pg.click('#ckList .ckgrp button:has-text("Check Sam")'); await has(pg, '#wkLeft', /Written on paper/);
  await pg.waitForFunction(() => { const l = [...document.querySelectorAll('#wkLeft img.wkimg')]; return l.length === 2 && l.every(i => i.naturalWidth > 0); }); assert.ok(!/not answered/.test(await pg.textContent('#wkLeft')));
  await has(pg, '#wkSug', /Gap closed/); await pg.screenshot({ path: OUT + '/5-assessor.png' });
  await pg.click('#wkRead'); await pg.click('#wkBtns .btn.danger'); await pg.click('#wkMore summary'); assert.match(await pg.$eval('#wkWhy', x => [...x.options].map(o => o.value).join('|')), /cannot read your answer on the photo/);
  await pg.fill('#wkNote', 'I cannot read your answer on the photo. Please take it again.'); await pg.click('#wkGo'); await has(pg, '#wkFoot', /Done/);
  // suggestions that were made without looking at the photos are not shown
  const other = await db.collection('worksug').where('tag', '==', T2).get(); await other.docs[0].ref.update({ photos: 0 }); await pg.click('#wkNext'); await has(pg, '#wkLeft', /competitors/); await has(pg, '#wkSug', /no suggestions for the photo right now/);
  await pg.evaluate(() => window.wkClose()); await pg.evaluate(() => window.showTab('monitor')); await pg.waitForFunction(() => /[1-9]\d*\s*students with access/.test(document.getElementById('monStats').textContent), null, { timeout: 30000 }); await pg.evaluate(() => window.pickStaffCourse('us900026')); await pg.waitForSelector('#monTable tr.click', { timeout: 30000 }); await pg.evaluate(u => window.stuCourse(u, 'us900026'), stu.uid); await has(pg, '#stuDetail', /Written on paper/); await pg.locator('#stuDetail img[alt^="Photo"]').first().scrollIntoViewIfNeeded(); await pg.screenshot({ path: OUT + '/6-student-page.png' });
  // ---- sent back: the learner sees the earlier photos and can replace one ----
  await sp.waitForFunction(() => /try again/.test((document.getElementById('gapCard') || {}).textContent)); await sp.evaluate(x => window.gapToggle(x), T1); await shots('q:m01#1', 1); await sp.click(ph('q:m01#1') + ' span button'); await add('q:m01#1', [big]); await shots('q:m01#1', 1); await sp.click('#gapCard button:has-text("Hand in")');
  p = await prog(x => x.gaps[T1].tries === 2); assert.notStrictEqual(p.gaps[T1].ans[0].p[0].path, g.ans[0].p[0].path); assert.strictEqual(p.gaps[T1].ownP[0].path, g.ownP[0].path);
  assert.deepStrictEqual(errs, []); await b.close(); console.log('ALL OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
