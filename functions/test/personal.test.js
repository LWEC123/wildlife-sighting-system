// Offline tests of the personal reminder drafts and email (personal.js). node test/personal.test.js
const assert = require('assert');
const P = require('../personal');
const f = { name: 'lienca Linka Potgieter', sign: 'E.Z. (Zeriah) Wessels', started: true, days: 17, where: 'US335815 Module 1: The Savanna Biome', doing: 'Presentation', next: 'Finish Module 1 and hand in the Module 1 test.', reminders: 0, holiday: 'until 14 February 2027', lang: 'xx', evil: 'x' };
const c = P.clean(f);
assert.strictEqual(c.lang, 'en'); assert.ok(!('evil' in c));
assert.strictEqual(P.signFirst('E.Z. (Zeriah) Wessels'), 'Zeriah');
assert.strictEqual(P.signFirst('Johann Roos'), 'Johann');
assert.strictEqual(P.signFirst('D.P.J. Steyn'), 'D.P.J. Steyn');
const inp = P.buildInput(c);
assert.ok(/Learner first name: Lienca/.test(inp) && /student holiday: until 14 February/.test(inp) && /quiet|portal: 17/.test(inp));
const t = P.templateDraft(f);
assert.ok(t.email.startsWith('Hi Lienca,') && /17 days/.test(t.email) && /holiday/.test(t.email) && /E\.Z\. \(Zeriah\) Wessels/.test(t.email));
assert.ok(/Zeriah$/.test(t.whatsapp) && /LWECCourses\.html/.test(t.whatsapp));
const n = P.templateDraft({ name: 'Ian', sign: 'Johann Roos', started: false, course: 'US335815', reminders: 2 });
assert.ok(/not started/.test(n.email) && /not heard from you/.test(n.email));
const m = P.personalEmail('Checking in', 'Hi Ian,\n\nLine one.\n\nKind regards\nJohann Roos\nLWEC');
assert.ok(m.html.indexOf('Open the LWEC Learning Portal') < m.html.indexOf('Kind regards'));
assert.ok(/Continue here: https/.test(m.text) && /learner file/.test(m.text));
assert.ok(!/<script/.test(P.personalEmail('x', 'Hi <script>alert(1)</script> there, more text here').html));

// morning drafts: who is quiet, and their facts from loadData()-shaped data
const D = 86400000, now = Date.parse('2026-12-14T04:30:00Z');
const data = {
  enrol: [
    { uid: 'a', name: 'Lienca Potgieter', email: 'l@x', active: true, facilitator: 'E.Z. Wessels', at: now - 90 * D },
    { uid: 'b', name: 'Busy Bee', email: 'b@x', active: true, at: now - 90 * D },
    { uid: 'c', name: 'New One', email: 'c@x', active: true, at: now - 10 * D },
    { uid: 'd', name: 'Gone', email: 'd@x', active: false, at: now - 90 * D },
    { uid: 'e', name: 'Paused', email: 'e@x', active: true, paused: { on: true }, at: now - 90 * D }
  ],
  progress: {
    us335815_a: { lastSeen: now - 18 * D, current: { mid: 'm01', item: 'slides', at: now - 18 * D }, mods: {} },
    us335815_b: { lastSeen: now - 1 * D, current: { mid: 'm05', item: 'video', at: now - D }, mods: {} }
  },
  results: { us335815_b: { passed: { m01: true, m02: true } } },
  sessions: [], courses: { us335815: { code: 'US335815', nmods: 12, titles: ['The Savanna Biome'] } },
  log: [{ uid: 'a', kind: 'auto', status: 'sent', at: now - 2 * D, channel: 'email' }]
};
const q = P.quietStudents(data, now).map(e => e.uid);
assert.deepStrictEqual(q, ['c', 'a'].sort((x, y) => q.indexOf(x) - q.indexOf(y)));
assert.ok(q.includes('a') && q.includes('c') && !q.includes('b') && !q.includes('d') && !q.includes('e'));
const fa = P.factsFromData(data.enrol[0], data, now, 'until 2027-02-14');
assert.strictEqual(fa.days, 18); assert.strictEqual(fa.sign, 'E.Z. (Zeriah) Wessels');
assert.strictEqual(fa.where, 'US335815 Module 1: The Savanna Biome'); assert.strictEqual(fa.doing, 'presentation');
assert.ok(/hand in the Module 1 test/.test(fa.next)); assert.strictEqual(fa.reminders, 1); assert.ok(fa.started);
const fc = P.factsFromData(data.enrol[2], data, now, '');
assert.ok(!fc.started && /Module 1 of US335815/.test(fc.next));
console.log('personal tests passed');
