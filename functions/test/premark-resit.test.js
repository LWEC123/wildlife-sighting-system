// node test/premark-resit.test.js : a resit of one part of an online test (premark.js), in-memory database, no Claude.
const assert = require('assert'), { premark } = require('../premark');
const ts = n => ({ toMillis: () => n });
function fakeDb(o) {
  const snap = k => ({ id: k.split('/')[1], exists: k in o, data: () => o[k] });
  const doc = k => ({ get: async () => snap(k), set: async v => { o[k] = v; }, k });
  const col = (c, f) => ({ where: (a, op, v) => col(c, d => f(d) && d[a] === v), get: async () => ({ docs: Object.keys(o).filter(k => k.startsWith(c + '/') && f(o[k])).map(snap) }) });
  return { doc, collection: c => col(c, () => true), runTransaction: fn => fn({ get: r => r.get(), set: (r, v) => { o[r.k] = v; } }) };
}
const run = async (redo, attOnly) => {
  const keep = redo === 'written' ? { mc: { s: 12, max: 12 } } : { wr: { s: 27, max: 30 } }; let asked = 0;
  const db = fakeDb({
    'progress/us1_u1': { mods: { m05: { testAtt: 2, submittedAt: ts(5) } } },
    'results/us1_u1': { marks: redo ? { m05: { outcome: 'NYC', att: 1, redo: [redo], keep } } : {} },
    'attempts/us1_u1_m05_2': Object.assign({ ver: 'B', startedAt: ts(1) }, attOnly ? { only: attOnly } : {}),
    'tests/us1_m05_B': { pass: 70, questions: [{ n: 1, type: 'MC', marks: 1, q: 'a?', options: ['x', 'y'] }, { n: 2, type: 'WRITTEN', marks: 4, q: 'why?' }] },
    'testkeys/us1_m05_B': { keys: { 1: { answer: 'a' }, 2: { memo: 'because' } } },
    'answers/1': { cid: 'us1', uid: 'u1', mid: 'm05', att: 2, n: 1, a: 'a' }
  });
  const r = await premark({ db, now: () => ts(9), bucket: { getFiles: async () => [[]] }, callClaude: async () => { asked++; return { result: { questions: [{ n: 2, max: 4, mark: 0 }], recommendation: 'NYC' } }; } }, 'us1', 'u1', 'm05');
  return [r.status, asked, (await db.doc('premarks/us1_u1_m05').get()).data().status];
};
(async () => {
  assert.deepStrictEqual(await run('multiple-choice'), ['not-needed', 0, 'not-needed'], 'no written answers were asked');
  assert.deepStrictEqual(await run(null, 'multiple-choice'), ['not-needed', 0, 'not-needed'], 'known from the attempt itself');
  assert.strictEqual((await run('written'))[1], 1, 'a written resit is still pre-marked');
  assert.strictEqual((await run(null))[1], 1, 'a whole test is still pre-marked');
  console.log('premark resit tests passed');
})().catch(e => { console.error(e); process.exit(1); });
