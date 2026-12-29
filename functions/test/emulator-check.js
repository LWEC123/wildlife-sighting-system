// Emulator test: seed a student, a memo, an uploaded answer sheet (Word + photo), hand in, check premarks.
const N='firebase-admin/'; const {initializeApp}=require(N+'app'); const {getFirestore,Timestamp}=require(N+'firestore'); const {getStorage}=require(N+'storage');
const fs = require('fs'), assert = require('assert'), JSZip = require('jszip'), sharp = require('sharp');
initializeApp({ projectId: 'demo-lwec', storageBucket: 'demo-lwec.appspot.com' });
const db = getFirestore(), bucket = getStorage().bucket();
const LOG = process.env.PREMARK_FAKE_LOG || '/tmp/premark-fake.json', sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(id, pred, s = 40) { for (let i = 0; i < s; i++) { const d = await db.doc('premarks/' + id).get(); if (d.exists && pred(d.data())) return d.data(); await sleep(1000); } const d = await db.doc('premarks/' + id).get(); return d.exists ? d.data() : null; }
// a small Word file, made here so the check needs no files from outside the repository
const docx = async lines => { const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + lines.map(l => '<w:p><w:r><w:t>' + l + '</w:t></w:r></w:p>').join('') + '</w:body></w:document>');
  return z.generateAsync({ type: 'nodebuffer' }); };
(async () => {
  const cid = 'us335802', uid = 'stu1', mid = 'm01';
  await db.doc('enrol/us335815_stu1').set({ uid, cid: 'us335815', name: 'Test Student', active: true });
  await db.doc('courses/us335802').set({ code: 'US 335802' });
  await bucket.file('memos/us335802/m01.docx').save(await docx(['Memo module 1, version A', 'Question 1: B (2 marks)', 'Question 2: heritage is what we inherit and pass on (4 marks)']));
  await db.doc('memos/us335802_m01').set({ cid, mid, name: 'M01_Culture_and_Heritage_Memo.docx', path: 'memos/us335802/m01.docx' });
  await bucket.file('evidence/stu1/x/US335802/e1_sheet.docx').save(await docx(['Answer sheet', 'Question 1: B', 'Question 2: Heritage is what we inherit from our parents.']));
  await bucket.file('evidence/stu1/x/US335802/e2_page.jpg').save(await sharp({ create: { width: 1200, height: 1600, channels: 3, background: '#f7f4ea' } }).jpeg().toBuffer(), { contentType: 'image/jpeg' });
  await db.doc('evidence/e1').set({ uid, cid, mid, kind: 'sheet', name: 'sheet.docx', path: 'evidence/stu1/x/US335802/e1_sheet.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', at: new Date() });
  await db.doc('evidence/e2').set({ uid, cid, mid, kind: 'sheet', name: 'page.jpg', path: 'evidence/stu1/x/US335802/e2_page.jpg', type: 'image/jpeg', at: new Date() });
  const id = cid + '_' + uid + '_' + mid;
  // 1) hand in with no aiconsent record: must still be pre-marked (no opt-in any more)
  await db.doc('progress/us335802_stu1').set({ uid, cid, mods: { m01: { sheets: ['e1', 'e2'], answers: '', submittedAt: Timestamp.fromMillis(Date.now()) } } });
  let p = await waitFor(id, d => d.status !== 'running');
  assert.strictEqual(p && p.status, 'done', 'pre-marked without a consent record');
  // 2) hand in again
  await db.doc('progress/us335802_stu1').set({ mods: { m01: { submittedAt: Timestamp.fromMillis(Date.now() + 5) } } }, { merge: true });
  p = await waitFor(id, d => d.status !== 'running' && d.at.toMillis() > p.at.toMillis());
  console.log('2 second hand-in ->', p && p.status, JSON.stringify(p && { files: p.files, memo: p.memo, warnings: p.warnings, total: p.result && p.result.total, max: p.result && p.result.max_total, pct: p.result && p.result.percent, q3: p.result && p.result.questions[2] }));
  assert.strictEqual(p.status, 'done'); assert.strictEqual(p.files.length, 2); assert.strictEqual(p.memo, 'M01_Culture_and_Heritage_Memo.docx');
  assert.ok(p.result.questions[2].mark <= 4, 'a mark is never above the maximum'); assert.ok(p.result.total <= p.result.max_total);
  const sent = fs.readFileSync(LOG, 'utf8'); assert.match(sent, /Heritage is what we inherit from our parents/); assert.match(sent, /image\/jpeg/);
  // 3) a watch-time write (no new hand-in) must not re-run
  const before = p.at.toMillis();
  await db.doc('progress/us335802_stu1').set({ totalSec: 60 }, { merge: true });
  await sleep(5000);
  p = (await db.doc('premarks/' + id).get()).data();
  assert.strictEqual(p.at.toMillis(), before, 'a write without a new hand-in does not run the pre-mark again');
  // 4) module without memo or test keys
  await db.doc('progress/us335802_stu1').set({ mods: { m02: { sheets: ['e1'], submittedAt: Timestamp.now() } } }, { merge: true });
  p = await waitFor(cid + '_' + uid + '_m02', d => d.status !== 'running');
  assert.strictEqual(p && p.status, 'no-memo');
  // 5) online test with a written question, memo from testkeys
  await db.doc('tests/us335802_m03_A').set({ cid, mid: 'm03', ver: 'A', pass: 70, questions: [{ n: 1, type: 'MC', marks: 1, text: 'Pick', options: ['x', 'y'] }, { n: 2, type: 'WRITTEN', marks: 4, text: 'Explain ubuntu.' }] });
  await db.doc('testkeys/us335802_m03_A').set({ cid, mid: 'm03', ver: 'A', keys: { 1: { answer: 'a' }, 2: { memo: 'Humanity towards others; community; respect.' } } });
  await db.doc('attempts/us335802_stu1_m03_1').set({ cid, uid, mid: 'm03', att: 1, ver: 'A' });
  await db.doc('answers/us335802_stu1_m03_1_2').set({ cid, uid, mid: 'm03', att: 1, n: 2, a: 'Ubuntu means I am because we are.' });
  await db.doc('progress/us335802_stu1').set({ mods: { m03: { testAtt: 1, submittedAt: Timestamp.now() } } }, { merge: true });
  p = await waitFor(cid + '_' + uid + '_m03', d => d.status !== 'running');
  assert.strictEqual(p && p.status, 'done'); assert.match(fs.readFileSync(LOG, 'utf8'), /because we are/);
  // 6) both parts must reach the pass mark (multiple choice unanswered here)
  const x = await require('../premark').onlineParts(db, cid, uid, 'm03', 1, p.result);
  console.log('6 parts ->', JSON.stringify({ mc: x.mc, wr: x.wr, outcome: x.outcome, redo: x.redo }));
  assert.strictEqual(x.outcome, 'NYC'); assert.ok(x.redo.some(r => /multiple/.test(r)), 'the unanswered multiple-choice part must be redone');
  console.log('PRE-MARK CHECK PASSED'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
