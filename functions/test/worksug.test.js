// node test/worksug.test.js : "Work to check" suggestions (worksug.js) with an in-memory database, no Claude.
const assert = require('assert'), JSZip = require('jszip'), sharp = require('sharp');
const fakeDb = require('./fake-db'), W = require('../worksug'), office = require('../office-text');
process.env.WORKSUG_FAKE_LOG = require('path').join(require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'worksug-')), 'log.jsonl');   // its own file, so two runs at once cannot mix
const ts = n => ({ toMillis: () => n });
(async () => {
  // ---- what may be read ----
  const work = { uid: 'u1', us: 'SP900026', slot: 'U-PLAN', path: 'evidence/u1/x' };
  for (const n of ['ID.pdf', 'ID_John.jpg', 'Certified ID copy.pdf', 'my-id-front.jpg', 'Passport.pdf', 'Medical_certificate.pdf', 'Doctor\'s note.jpg', 'Learnership agreement signed.pdf', 'Annexure A.pdf', 'Matric.pdf', 'CV 2026.docx', 'Bank statement.pdf', 'Proof of address.pdf'])
    assert.ok(W.privateFile({ ...work, name: n }), n + ' must not be read');
  for (const n of ['Business plan.docx', 'Stage 6 Brochure - Hamzah.pdf', 'Bird ID log.pdf', 'Emergency plan nearest hospital.pdf', 'Idea presentation.pptx', 'Price list.xlsx', 'Video idees.docx'])
    assert.ok(!W.privateFile({ ...work, name: n }), n + ' is learner work');
  assert.ok(W.privateFile({ ...work, us: 'ADMIN', name: 'x.pdf' })); assert.ok(W.privateFile({ ...work, slot: 'ADM-DIS', name: 'x.pdf' }));
  assert.ok(W.autoFile({ ...work, name: 'plan.pdf' })); assert.ok(!W.autoFile({ ...work, slot: '', name: 'plan.pdf' }), 'general uploads wait for the assessor');
  assert.ok(!W.autoFile({ ...work, kind: 'sheet', name: 'a.pdf' })); assert.ok(!W.autoFile({ ...work, byStaff: true, name: 'a.pdf' }));
  assert.strictEqual(W.noName('Stage 6 Hamzah_Docrat brochure', 'Hamzah Docrat'), 'Stage 6 [learner]_[learner] brochure');
  assert.match(W.briefText({ us: 'SP900026', slot: 'U-PLAN', mid: 'm05' }), /trial balance[\s\S]*module m05/);
  // files uploaded with the button of one document
  assert.match(W.briefText({ us: 'SP900026', slot: 'U-WB', stage: 1, part: 'notes', partTitle: 'Stage 1: Interview notes' }), /It must contain:\nInterview notes: Your notes on the 8 questions/);
  assert.match(W.briefText({ us: 'SP900026', slot: 'U-WB', stage: 1, part: 'all', partTitle: 'Stage 1' }), /It must contain:\nInterview notes: [^\n]*\nWhat I heard/);
  assert.match(W.briefText({ us: 'US335815', slot: 'U-PLAN', part: 'equip', partTitle: 'Equipment list' }), /It must contain:\nEquipment list: First-aid kit/);

  assert.deepStrictEqual(W.ownWords("docrats farming | DOCRAT'S HUNTING SAFARI | JXS", 'Hamzah Docrat', ''), ['docrats', "docrat's"]);
  assert.deepStrictEqual(W.ownWords('one hunter, 1x1', 'Sam Hunter', 'Price for one hunter'), [], 'a name that is an ordinary word of the task');

  // ---- Excel and PowerPoint text ----
  const x = new JSZip();
  x.file('xl/workbook.xml', '<workbook><sheets><sheet name="Fees &amp; days" sheetId="1" r:id="rId1"/><sheet name="Secret" state="hidden" r:id="rId2"/></sheets></workbook>');
  x.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet1.xml"/></Relationships>');
  x.file('xl/sharedStrings.xml', '<sst><si><t>Day fee</t></si><si><r><t>Trophy </t></r><r><t xml:space="preserve">fee</t></r></si></sst>');
  x.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" s="3"><f>B1*2</f><v>1234.5000000001</v></c></row><row r="2"><c r="A2" s="1"/></row><row r="3"><c r="B3" t="s"><v>1</v></c></row></sheetData></worksheet>');
  const xb = await x.generateAsync({ type: 'nodebuffer' }), sh = await office.xlsx(JSZip, xb);
  assert.deepStrictEqual(sh, [{ name: 'Fees & days', rows: [['Day fee', '', '1234.5'], ['', 'Trophy fee']], more: false }]);
  const p = new JSZip(), img = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#486' } }).png().toBuffer();
  p.file('ppt/slides/slide10.xml', '<a:p><a:r><a:t>Last</a:t></a:r></a:p>'); p.file('ppt/slides/slide2.xml', '<a:p><a:r><a:t>My </a:t></a:r><a:r><a:t>idea</a:t></a:r></a:p>'); p.file('ppt/media/a.png', img);
  const pb = await p.generateAsync({ type: 'nodebuffer' });
  assert.deepStrictEqual((await office.pptx(JSZip, pb)).map(s => s.text), ['My idea', 'Last']);

  // ---- a gap answer ----
  const db = fakeDb(), col = db.collection;
  db.collection = c => ({ ...col(c), where: (f, op, v) => ({ get: async () => ({ docs: [...db.store.entries()].filter(([k, d]) => k.startsWith(c + '/') && d[f] === v).map(([k, d]) => ({ id: k.split('/')[1], data: () => d })) }) }) });
  const set = (k, v) => db.store.set(k, v), T = 'KM01-IAC0201', files = {}; let asked = [];
  const deps = { db, sharp, now: () => new Date(), bucket: { file: q => ({ getMetadata: async () => [{ size: files[q].length }], download: async () => [files[q]] }) },
    ask: async (s, sc, c) => { asked.push(c); return require('./fake-worksug')(s, sc, c); } };
  set('courses/us900026', { tagkey: { [T]: 'Explain your own strengths and weaknesses' } });
  set('tests/us900026_m01_B', { questions: [{ n: 1, type: 'MC', marks: 1, text: 'Which is a weakness?', options: ['Tracking', 'Poor with money'] }, { n: 2, type: 'WRITTEN', marks: 4, text: 'Other outcome' }] });
  set('testkeys/us900026_m01_B', { keys: { 1: { answer: 'b' }, 2: { memo: 'not for this one' } } });
  set('results/us900026_u1', { hist: { m01: [{ ver: 'A', qa: [{ n: 1, tags: [T] }], reversed: {} }, { ver: 'B', qa: [{ n: 1, tags: [T] }, { n: 2, tags: ['X'] }] }] } });
  set('progress/us900026_u1', { gaps: { [T]: { at: ts(1000), own: 'My example.', ans: [{ m: 'm01', n: 1, q: 'Which is a weakness?', a: 'b, because…' }] } } });
  let r = await W.suggestGap(deps, 'us900026', 'u1', T, { auto: true });
  assert.strictEqual(r.status, 'done'); assert.strictEqual(r.result.verdict, 'closed'); assert.strictEqual(r.result.answers.length, 2);
  assert.match(asked[0][0].text, /Correct: b/); assert.ok(!/not for this one/.test(asked[0][0].text), 'only this outcome\'s memo');
  await W.suggestGap(deps, 'us900026', 'u1', T); assert.strictEqual(asked.length, 1, 'kept, not paid for twice');
  set('progress/us900026_u1', { gaps: { [T]: { at: ts(2000), own: 'Better.', ans: [] } } });
  r = await W.suggestGap(deps, 'us900026', 'u1', T); assert.strictEqual(asked.length, 2, 'a new hand-in is read again'); assert.strictEqual(r.result.answers.length, 1);
  assert.deepStrictEqual(W.newGaps({ gaps: { a: { at: ts(1) }, b: { at: ts(1) } } }, { gaps: { a: { at: ts(1) }, b: { at: ts(2) }, c: { at: ts(3) }, d: {} } }), ['b', 'c']);
  assert.ok(!JSON.stringify(W.forScreen(r)).includes('fake'), 'no model name on the screen');

  // answers written on paper: the photos go along, right after their question; only from the learner's own folder
  const jpg = await sharp({ create: { width: 900, height: 1200, channels: 3, background: '#fff' } }).jpeg().toBuffer(), P = n => ({ path: 'evidence/u1/NVC/SP900026/gap_' + n + '.jpg', url: 'https://x' });
  ['a', 'b'].forEach(n => { files[P(n).path] = jpg; }); files['evidence/u2/x.jpg'] = jpg; asked = [];
  set('progress/us900026_u1', { gaps: { [T]: { at: ts(3000), own: '', ownP: [P('b'), P('gone')], ans: [{ m: 'm01', n: 1, q: 'Which is a weakness?', a: '', p: [P('a'), { path: 'evidence/u2/x.jpg' }] }] } } });
  r = await W.suggestGap(deps, 'us900026', 'u1', T, { auto: true });
  assert.deepStrictEqual(asked[0].map(b => b.type), ['text', 'image', 'text', 'image', 'text'], 'another learner\'s file is not opened');
  assert.match(asked[0][0].text, /Which is a weakness\?\nNew answer: \(written on paper/); assert.match(asked[0][2].text, /In your own words[\s\S]*written on paper/); assert.match(asked[0][4].text, /could not be opened[\s\S]*END OF/);
  assert.strictEqual(r.result.answers.length, 2); assert.strictEqual(W.forScreen(r).photos, 2); assert.match(W.forScreen(r).warnings[0], /Not every photo/);
  const og = db.store.get('worksug/' + W.gapId('us900026', 'u1', T)); delete og.photos; await W.suggestGap(deps, 'us900026', 'u1', T); assert.strictEqual(asked.length, 2, 'suggestions made without the photos are made again');
  await W.suggestGap(deps, 'us900026', 'u1', T); assert.strictEqual(asked.length, 2);

  // ---- uploads ----
  const ev = (id, o) => { const e = { uid: 'u1', cid: 'us900026', us: 'SP900026', slot: 'U-PLAN', mid: 'm05', path: 'evidence/u1/' + id + '.' + (o.name.split('.').pop()), type: '', size: 100, studentName: 'Hamzah Docrat', at: ts(5000), title: 'PM project evidence', ...o }; set('evidence/' + id, e); files[e.path] = o.buf || Buffer.from('x'); };
  asked = [];
  ev('e1', { name: 'Hamzah prices.xlsx', buf: xb }); ev('e2', { name: 'Hamzah trial balance.pptx', buf: pb });
  r = await W.suggestFile(deps, 'e1', { auto: true });
  assert.strictEqual(r.status, 'done'); assert.strictEqual(r.result.oral.length, 2);
  const head = asked[0][0].text;
  assert.match(head, /income and expenditure statement/); assert.match(head, /\[learner\] trial balance\.pptx/); assert.ok(!/Hamzah|Docrat/.test(head), 'no name sent'); assert.match(asked[0][1].text, /Day fee \| {2}\| 1234\.5/);
  r = await W.suggestFile(deps, 'e2'); assert.strictEqual(asked[1].filter(b => b.type === 'image').length, 1, 'pictures in the slides are looked at');
  // one complete comment, and written again with a fact from the assessor
  assert.match(r.result.letter_redo, /please do this:\n1\. Add your income[^\n]*\n2\. Add the date/); assert.match(asked[1][0].text, /WHERE THE LEARNER UPLOADS IT AGAIN: under "/);
  r = await W.suggestFile(deps, 'e2', { force: true, fact: 'Hamzah Docrat interviewed me.' }); assert.match(asked[2][0].text, /THE ASSESSOR ADDS: \[learner\] \[learner\] interviewed me/); assert.ok(!/2\. Add the date/.test(r.result.letter_redo)); assert.match(W.forScreen(r).fact, /interviewed me/);
  await W.suggestFile(deps, 'e2', { force: true }); assert.match(asked[3][0].text, /interviewed me/, 'the fact stays when the assessor looks again');
  await W.suggestFile(deps, 'e2', { force: true, fact: '' }); assert.ok(!/ASSESSOR ADDS/.test(asked[4][0].text), 'and it can be taken away');
  const good = deps.ask; deps.ask = async () => { throw new Error('down'); }; r = await W.suggestFile(deps, 'e2', { force: true, fact: 'More.' }); assert.strictEqual(W.forScreen(r).why, 'other'); assert.ok(r.failed && r.result.letter_redo && db.store.get('worksug/ev_e2').status === 'done', 'a failed rewrite keeps the old suggestions'); deps.ask = good;
  const o1 = db.store.get('worksug/ev_e1'); delete o1.result.doubts; r = await W.suggestFile(deps, 'e1'); assert.ok(r.result.letter_redo, 'suggestions from before the complete comment are made again'); assert.strictEqual(asked.length, 6);
  assert.match(W.briefText({ us: 'SP900026', slot: 'U-WB' }), /did not say which document[\s\S]*Stage 1, Interview notes/);
  set('users/u1', { name: 'Hamzah Docrat' }); await W.suggestGap(deps, 'us900026', 'u1', T, { force: true, fact: 'Hamzah explained it to me.' }); assert.match(asked[6][0].text, /ADDS: \[learner\] explained it/);
  asked = [];
  ev('id', { name: 'ID copy.pdf' }); assert.strictEqual((await W.suggestFile(deps, 'id', { go: true })).status, 'private');
  ev('v', { name: 'talk.mp4', type: 'video/mp4' }); assert.strictEqual((await W.suggestFile(deps, 'v')).why, 'media');
  ev('o', { name: 'old.doc' }); assert.strictEqual((await W.suggestFile(deps, 'o')).why, 'old-office');
  ev('big', { name: 'big.pdf', size: 30e6 }); assert.strictEqual((await W.suggestFile(deps, 'big')).why, 'too-large');
  ev('t', { name: 'sheet.pdf', kind: 'sheet' }); assert.strictEqual((await W.suggestFile(deps, 't')).status, 'test');
  ev('g', { name: 'scan0001.pdf', slot: undefined }); assert.strictEqual((await W.suggestFile(deps, 'g')).status, 'ask');
  assert.strictEqual(asked.length, 0, 'none of these was read');
  assert.strictEqual((await W.suggestFile(deps, 'g', { go: true })).status, 'done');
  ev('p', { name: 'scan0002.pdf' }); const ask = deps.ask; deps.ask = async () => ({ result: { kind: 'private', summary: 'An ID card of …' } });
  r = await W.suggestFile(deps, 'p'); assert.strictEqual(r.status, 'private'); assert.ok(!JSON.stringify(db.store.get('worksug/ev_p')).includes('ID card'), 'nothing about it is kept');
  deps.ask = async () => { throw new Error('down'); }; ev('d', { name: 'plan.pdf' });
  assert.strictEqual((await W.suggestFile(deps, 'd')).status, 'error'); deps.ask = ask;
  assert.strictEqual((await W.suggestFile(deps, 'd')).status, 'done', 'an assessor who opens it again gets a new try');

  // one firm decision, with the reason and the doubts; the size of a photo goes along
  assert.deepStrictEqual([W.FILE_SCHEMA.properties.recommendation.enum, W.GAP_SCHEMA.properties.verdict.enum], [['accept', 'redo'], ['closed', 'again']]);
  asked = []; ev('ph', { name: 'spoor.png', type: 'image/png', buf: img }); r = await W.suggestFile(deps, 'ph'); assert.match(asked[0][0].text, /PHOTO SIZE: \d+ x \d+ pixels/); assert.match(r.result.why, /not in the file/); assert.strictEqual(r.result.doubts.length, 1);

  // ---- "Is it the right file?" straight after the learner's upload ----
  asked = []; const get = id => db.store.get('evidence/' + id), up = async (id, o) => { ev(id, { slot: 'U-WB', stage: 2, part: 'prices', partTitle: 'Stage 2: Prices', type: 'image/png', buf: img, ...o }); return W.checkUpload(deps, id, get(id)); };
  const real = deps.ask, say = v => { deps.ask = async (s, sc, c) => { const x = await real(s, sc, c); x.result.right_file = v; return x; }; };
  say('no'); assert.strictEqual(await up('w1', { name: 'a.png' }), true); assert.strictEqual(get('w1').fileCheck, 'ask');
  assert.deepStrictEqual(Object.keys(get('w1')).filter(k => /summ|miss|comment|recomm|oral|letter/.test(k)), [], 'nothing the assessor sees is copied');
  assert.strictEqual(asked.length, 1); await W.suggestFile(deps, 'w1'); assert.strictEqual(asked.length, 1, 'the assessor gets the same reading');
  for (const v of ['yes', 'unsure', undefined]) { say(v); assert.strictEqual(await up('w_' + v, { name: 'a.png' }), false); assert.ok(!('fileCheck' in get('w_' + v))); }
  say('no'); assert.strictEqual(await up('w2', { name: 'ID copy.png' }), false); assert.strictEqual(await up('w3', { name: 'talk.mp4', type: 'video/mp4' }), false);
  assert.strictEqual(await up('w4', { name: 'a.png', part: undefined }), false, 'only for the line of one document');
  deps.ask = async () => ({ result: { kind: 'private', right_file: 'no' } }); assert.strictEqual(await up('w5', { name: 'a.png' }), false);
  deps.ask = async () => { throw new Error('down'); }; assert.strictEqual(await up('w6', { name: 'a.png' }), false, 'a failed check changes nothing');
  deps.ask = async (s, sc, c) => { db.store.delete('evidence/w7'); const x = await real(s, sc, c); x.result.right_file = 'no'; return x; }; assert.strictEqual(await up('w7', { name: 'a.png' }), false); assert.ok(!db.store.has('evidence/w7'), 'a removed file does not come back');
  deps.ask = real;

  // ---- the task instructions are up to date ----
  const { briefs } = await import('../../tools/gen_work_briefs.mjs');
  assert.deepStrictEqual(require('../work-briefs.json'), JSON.parse(JSON.stringify(briefs())), 'run: node tools/gen_work_briefs.mjs');
  console.log('worksug tests passed');
})().catch(e => { console.error(e); process.exit(1); });
