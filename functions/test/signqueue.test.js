// node functions/test/signqueue.test.js  (no emulator needed)
const assert = require('assert');
const Q = require('../signqueue');
const { buildSummary } = require('../daily');
const DAY = 86400000, now = Date.parse('2026-12-07T06:00:00Z');
const mentors = [{ uid: 'm1', name: 'Johan Botha', email: 'j@x.test' }, { uid: 'm2', name: 'Zee Wessels', email: 'z@x.test' }, { uid: 'm3', name: 'Johan Smit', email: '' }];
assert.strictEqual(Q.matchMentor('johan botha', mentors), 'm1');
assert.strictEqual(Q.matchMentor('Botha', mentors), 'm1');
assert.strictEqual(Q.matchMentor('Johan', mentors), null, 'two Johans: ambiguous');
assert.strictEqual(Q.matchMentor('Zee', mentors), 'm2');
assert.strictEqual(Q.matchMentor('', mentors), null);
assert.strictEqual(Q.matchMentor('Pieter', mentors), null);
const data = {
  students: [{ uid: 's1', name: 'Thandi', mentor: 'Johan Botha' }, { uid: 's2', name: 'Pieter', mentor: 'Unknown Person' }, { uid: 's3', name: 'Anet', mentor: 'Zee' }],
  mentors,
  entries: [
    { id: 'e1', uid: 's1', kind: 'enc', cat: 'Lion', species: 'Lion', date: '2026-12-01', mentor: 'Johan Botha', signed: null, createdAt: new Date(now - 6 * DAY) },
    { id: 'e2', uid: 's1', kind: 'day', loc: 'Mopane camp', date: '2026-12-06', mentor: '', signed: null, createdAt: new Date(now - DAY) },
    { id: 'e3', uid: 's1', kind: 'walk', date: '2026-12-05', signed: { name: 'J' } },
    { id: 'e4', uid: 's2', kind: 'enc', cat: 'General sighting / other wildlife', species: 'Kudu', signed: null, createdAt: new Date(now - 2 * DAY) },
    { id: 'e5', uid: 'gone', kind: 'enc', signed: null }
  ],
  weekly: [{ id: 's3_2026-11-30', uid: 's3', student: 'Anet', weekStart: '2026-11-30', weekEnd: '2026-12-06', count: 4, mentorSigned: null, createdAt: new Date(now - 3600000) },
    { id: 's1_2026-11-23', uid: 's1', weekStart: '2026-11-23', weekEnd: '2026-11-29', count: 2, mentorSigned: { by: 'm1' } }]
};
const q = Q.buildQueues(data, now);
assert.deepStrictEqual(q.mentors.m1.items.map(i => i.id), ['e1', 'e2'], 'own students only, oldest first, signed left out, blank entry mentor falls back to profile');
assert.strictEqual(q.mentors.m1.items[0].what, 'Encounter: Lion · Lion');
assert.strictEqual(q.mentors.m1.items[0].days, 6);
assert.deepStrictEqual(q.mentors.m2.items.map(i => i.type), ['week']);
assert.deepStrictEqual(q.unmatched.map(i => i.id), ['e4'], 'unknown mentor name -> college');
assert.strictEqual(q.all.length, 4);
// "none" typed as the mentor = no mentor chosen, not a name that fails to match (14 Dec 2026)
assert.strictEqual(Q.matchMentor('none', [{ uid: 'mx', name: 'None Smith' }]), null);
assert.ok(Q.noMentor('None') && Q.noMentor(' n/a ') && Q.noMentor('') && Q.noMentor('Geen') && !Q.noMentor('Johan'));
const qn = Q.buildQueues({ students: [{ uid: 'a', name: 'A', mentor: 'none' }, { uid: 'b', name: 'B', mentor: 'Someone Else' }], mentors,
  weekly: [{ id: 'wa', uid: 'a', count: 1, mentorSigned: null }, { id: 'wb', uid: 'b', count: 1, mentorSigned: null }] }, now);
assert.deepStrictEqual(qn.none.map(i => i.id), ['wa'], 'typed none -> no mentor chosen');
assert.deepStrictEqual(qn.unmatched.map(i => i.id), ['wb'], 'unknown name stays not linked');

// emails: first time both mentors with email get one (m3 has none and no items)
let plan = Q.planMail(q, {}, now);
assert.deepStrictEqual(plan.map(p => p.mentor.uid + ':' + p.reason).sort(), ['m1:new', 'm2:new']);
const st = { m1: { lastAt: new Date(now), ids: ['entry:e1', 'entry:e2'] }, m2: { lastAt: new Date(now), ids: ['week:s3_2026-11-30'] } };
assert.strictEqual(Q.planMail(q, st, now + DAY).length, 0, 'nothing new, last email yesterday: no email');
plan = Q.planMail(Q.buildQueues(data, now + 3 * DAY), st, now + 3 * DAY);
assert.deepStrictEqual(plan.map(p => p.mentor.uid + ':' + p.reason), ['m1:reminder', 'm2:reminder'], 'reminder after 3 days');
const q2 = Q.buildQueues(Object.assign({}, data, { entries: data.entries.concat([{ id: 'e6', uid: 's1', kind: 'enc', species: 'Impala', signed: null, createdAt: new Date(now) }]) }), now);
assert.deepStrictEqual(Q.planMail(q2, st, now + DAY).map(p => p.mentor.uid + ':' + p.reason + ':' + p.fresh), ['m1:new:1'], 'new entry -> email next day');
const m = Q.mailFor(Q.planMail(q, {}, now)[0]);
assert.ok(m.subject === '2 student records waiting for your signature', m.subject);
assert.ok(m.text.startsWith('Hello Johan,') && m.text.includes('Thandi · Encounter: Lion · Lion · 2026-12-01 · waiting 6 days') && m.html.includes('LWECFieldLogbook.html'), m.text);
const r = Q.mailFor(plan[0]);
assert.ok(r.subject.startsWith('Reminder: ') && r.text.includes('A friendly reminder'));

// daily email section
const base = { enrol: [], progress: {}, results: {}, premarks: {}, evidence: [], sessions: [], courses: {}, log: [] };
const s = buildSummary(Object.assign({}, base, { queue: q }), now);
assert.ok(s.text.includes("✍️ Waiting for a mentor's signature: 4") && s.text.includes('3 Field Logbook entries, 1 weekly summary; the oldest has waited 6 days'), s.text);
assert.ok(s.text.includes('Johan Botha: 2 (oldest 6 days)') && s.text.includes('Zee Wessels: 1'), s.text);
assert.ok(s.text.includes('Not linked to a mentor') && s.text.includes('Pieter (mentor typed: "Unknown Person"): 1'), s.text);
assert.strictEqual(s.counts.toSign, 4);
console.log('sign queue tests passed');
