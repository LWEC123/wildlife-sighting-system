// node functions/test/weekly.test.js  (no emulator needed)
const assert = require('assert');
const W = require('../weekly');
const { buildSummary } = require('../daily');

assert.strictEqual(W.monday('2026-12-05'), '2026-11-30');   // Saturday -> Monday
assert.strictEqual(W.monday('2026-11-30'), '2026-11-30');
assert.strictEqual(W.monday('2026-12-06'), '2026-11-30');   // Sunday belongs to the week before
const S = (date, species, sci, group, extra) => Object.assign({ uid: 'u1', student: 'Thandi', date, time: '08:00', species, scientific: sci, group }, extra || {});
const list = [
  S('2026-11-17', 'Impala', 'Aepyceros melampus', 'Mammals'),
  S('2026-11-18', 'Impala', 'Aepyceros melampus', 'Mammals'),
  S('2026-11-18', 'Lion', 'Panthera leo', 'Mammals', { logEntry: 'e1' }),
  S('2026-12-01', 'Impala', 'Aepyceros melampus', 'Mammals', { track: { animal: 'Impala' } }),
  S('2026-12-02', 'Kori Bustard', 'Ardeotis kori', 'Birds', { logEntry: 'e2' }),
  S('2026-12-07', 'Leopard', 'Panthera pardus', 'Mammals'),          // next week: not finished on 5 Dec
  S('bad', 'x', 'y', 'Mammals')
];
const weeks = W.buildWeeks(list, { e1: { signed: { by: 'm' } }, e2: { signed: null } }, '2026-12-08');
assert.deepStrictEqual(weeks.map(w => w.weekStart), ['2026-11-16', '2026-11-30'], 'only finished weeks with sightings (no empty week 23 Nov)');
const [a, b] = weeks;
assert.strictEqual(a.count, 3); assert.strictEqual(a.species, 2); assert.deepStrictEqual(a.newLife.sort(), ['Impala', 'Lion']);
assert.deepStrictEqual(a.days, ['2026-11-17', '2026-11-18']);
assert.strictEqual(a.dg.length, 1); assert.strictEqual(a.dg[0].cat, 'Lion');
assert.strictEqual(a.logged, 1); assert.strictEqual(a.logSigned, 1);
assert.strictEqual(b.count, 2); assert.deepStrictEqual(b.newLife, ['Kori Bustard'], 'impala was already on the life list');
assert.strictEqual(b.groups.Birds, 1); assert.strictEqual(b.tracks, 1); assert.strictEqual(b.logged, 1); assert.strictEqual(b.logSigned, 0);
assert.strictEqual(b.weekEnd, '2026-12-06');
assert.ok(!W.buildWeeks(list, {}, '2026-12-06').find(w => w.weekStart === '2026-11-30'), 'week not finished until Sunday is over');
assert.ok(W.changed(a, Object.assign({}, a, { count: 4 })) && !W.changed(a, Object.assign({}, a)));
assert.ok(W.line(a).startsWith('3 sightings on 2 days, 2 species (3 mammals), 2 new on the life list, 1 dangerous-game encounter, 1 sent to the logbook (1 signed)'), W.line(a));
assert.strictEqual(W.title(b), '30 Nov 2026 – 6 Dec 2026');

// daily email section
const now = Date.parse('2026-12-07T05:00:00Z');   // Monday 07:00 SAST
const base = { enrol: [], progress: {}, results: {}, premarks: {}, evidence: [], sessions: [], courses: {}, log: [] };
const field = { sightings: [{ student: 'Thandi', date: '2026-12-06', species: 'Lion' }, { student: 'Thandi', date: '2026-12-02', species: 'Impala' }, { student: 'Pieter', date: '2026-12-07', species: 'Impala' }],
  weeklyOpen: [{ uid: 'u1' }, { uid: 'u2' }] };
const s = buildSummary(Object.assign({}, base, { field }), now);
assert.ok(s.html.includes('🔭 Wildlife sightings: 2 yesterday and today'), s.text);
assert.ok(s.text.includes('Last week') && s.text.includes('Thandi: 2 sightings, 2 species'), s.text);
assert.ok(s.text.includes('2 weekly summaries wait'), s.text);
assert.strictEqual(s.counts.sightings, 2);
const t = buildSummary(Object.assign({}, base, { field }), Date.parse('2026-12-08T05:00:00Z'));   // Tuesday
assert.ok(!t.text.includes('Last week'));
assert.ok(!buildSummary(base, now).text.includes('Wildlife sightings'), 'no section without data');
console.log('weekly tests passed');
