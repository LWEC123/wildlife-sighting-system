// Offline test of the final hand-in date notices: node test/handin.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const H = require('../handin');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'LWECCourses.html'), 'utf8');

// The same wording and programme lists as the portal.
assert.strictEqual(html.match(/const HANDIN_MISS = '([^']+)'/)[1], H.HANDIN_MISS);
const ids = s => s.match(/us\d+[a-z]*/g) || (/'us12day'/.test(s) ? ['us12day'] : []);
const progs = html.slice(html.indexOf('const PROGS = {'), html.indexOf('const INTERNAL_COURSES'));
const portal = {};
[...progs.matchAll(/^ {2}([A-Z0-9]+):\{[\s\S]*?(?=^ {2}[A-Z0-9]+:\{|^\};)/gm)].forEach(m => { const c = m[0].match(/courses:\[([^\]]+)\]/); if (c) portal[m[1]] = ids(c[1]); });
assert.deepStrictEqual(portal, H.PROG_COURSES);
assert.deepStrictEqual(ids(html.match(/const NOT_71549 = \[([^\]]+)\]/)[1]), H.NOT_71549);

// When. Hand-in date Wednesday 30 June 2027: 6 weeks before = 19 May, 2 weeks before = 16 June (a public holiday).
const D = '2027-06-30';
assert.strictEqual(H.stepToday(D, '2027-05-18', []), 0);
assert.strictEqual(H.stepToday(D, '2027-05-19', []), 1);
assert.strictEqual(H.stepToday(D, '2027-05-20', [1]), 0);
assert.strictEqual(H.stepToday(D, '2027-05-20', []), 1);            // a missed run catches up
assert.strictEqual(H.stepToday(D, '2027-06-14', [1]), 0);
assert.strictEqual(H.stepToday(D, '2027-06-15', [1]), 2);           // the working day before the public holiday
assert.strictEqual(H.stepToday(D, '2027-06-16', [1]), 0);
assert.strictEqual(H.stepToday(D, '2027-06-17', [1, 2]), 0);
assert.strictEqual(H.stepToday(D, '2027-06-10', []), 0);            // set late (20 days): wait for the final notice
assert.strictEqual(H.stepToday(D, '2027-06-30', [1]), 2);
assert.strictEqual(H.stepToday(D, '2027-07-01', [1]), 0);
// Never from 24 December to 3 January: 2 weeks before 12 January 2028 is 29 December, so it goes out on 23 December.
assert.strictEqual(H.stepToday('2028-01-12', '2027-12-22', [1]), 0);
assert.strictEqual(H.stepToday('2028-01-12', '2027-12-23', [1]), 2);
['2027-12-24', '2027-12-29', '2028-01-03'].forEach(d => assert.strictEqual(H.stepToday('2028-01-12', d, [1]), 0));
// Every possible date: both notices, in order, at least 42 and 14 days before.
for (let i = 0; i < 400; i++) {
  const day = n => new Date(Date.parse('2027-04-01T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const date = day(i + 80), sent = [], at = {};
  for (let n = i; n <= i + 80; n++) { const s = H.stepToday(date, day(n), sent); if (s) { sent.push(s); at[s] = i + 80 - n; } }
  assert.deepStrictEqual(sent, [1, 2], date); assert.ok(at[1] >= 42 && at[2] >= 14 && at[2] <= 26, date + JSON.stringify(at));
}

// Who.
const now = Date.parse('2027-05-19T07:00:00Z'), hi = { date: D };
const e = (uid, x) => Object.assign({ uid, name: uid, email: uid + '@x.za', active: true, prog: 'NSG2', handIn: hi }, x);
const enrol = [e('go'), e('none', { handIn: null }), e('off', { remindOff: true }), e('paused', { active: false }), e('had'), e('moved'), e('failed')];
const log = [{ uid: 'had', kind: 'handin', step: 1, handIn: D, status: 'sent' }, { uid: 'moved', kind: 'handin', step: 1, handIn: '2027-06-01', status: 'sent' }, { uid: 'failed', kind: 'handin', step: 1, handIn: D, status: 'failed' }];
assert.deepStrictEqual(H.planHandIn(enrol, log, now).map(r => r.uid), ['go', 'moved', 'failed']);

// What is outstanding: handed-in work is with the assessor, finished units and empty modules are left out.
const d = {
  courses: { us8478: { code: 'US8478', title: 'US 8478: Create a guided experience', nmods: 4, published: true }, us8440: { code: 'US8440', title: 'Nature experience', nmods: 2, published: true }, us8460: { code: 'US8460', title: 'Tracks', nmods: 2, published: true }, us335802: { published: true }, us12day: { code: 'PH12DAY', title: '12-Day course', nmods: 3, published: true } },
  results: { us8478_go: { passed: { m01: true }, marks: { m03: { at: 50, outcome: 'NYC' } } }, us8440_go: { passed: { m01: true, m02: true } }, us12day_ph: { passed: { m01: true, m02: true } } },
  progress: { us8478_go: { mods: { m02: { submittedAt: 100 }, m03: { submittedAt: 40 } } } },
  choice: {}, signed: { us8440_go: true }, noMaterial: { 'us12day/m03': true }
};
const u = H.outstanding(enrol[0], d);
assert.deepStrictEqual(u.map(x => [x.cid, x.todo, x.marking]), [['us8460', ['m01', 'm02'], []], ['us8478', ['m03', 'm04'], ['m02']]]);
assert.deepStrictEqual(H.outstanding(e('ph', { prog: 'PH' }), d), []);
assert.deepStrictEqual(H.outstanding(e('go', { paused: { us8478: true, us8460: true } }), d), []);

const r = H.planHandIn(enrol, log, now)[0];
const m = H.buildNotice(r, u), f = H.buildNotice(Object.assign({}, r, { step: 2, left: 14 }), u);
console.log(m.subject + '\n' + m.text + '\n\n' + f.subject);
assert.strictEqual(m.subject, 'Your final hand-in date is 30 June 2027');
assert.match(m.text, /42 days from today/);
assert.match(m.text, /US 8478: Create a guided experience: Modules 3 and 4, plus the practical tasks[^\n]*with your assessor: Module 2/);
assert.match(m.text, /US 8460: Tracks: all 2 modules/);
assert.ok(m.text.includes(H.HANDIN_MISS) && m.html.includes('next intake'));
assert.strictEqual(f.subject, 'Final notice: hand in your work by 30 June 2027');
console.log('hand-in notice test: OK');
