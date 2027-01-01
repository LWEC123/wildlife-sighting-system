// Field records › Weekly, staff side: an empty list must say why it is empty. On 1 Jan 2027 it said "No weekly
// summaries yet" while there were summaries, all signed.   node functions/test/weekly-tab.test.js
// Runs the page's own renderWeekly() with a stand-in for the page around it.
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '../../LWECFieldRecords.html'), 'utf8');
const a = html.indexOf('function renderWeekly()'), z = html.indexOf('async function loadWeekly()');
assert.ok(a > 0 && z > a, 'renderWeekly() found');
const signed = { by: 'z', name: 'Zee' }, wk = (uid, s) => ({ uid, student: uid, weekStart: '2026-12-07', mentorSigned: s ? signed : null });
function show(weeks, { open = true, mentor = '', student = '', staff = true } = {}) {
  const el = { wStudent: { value: student }, wOpen: { checked: open }, wMentor: { value: mentor, selectedOptions: [{ dataset: { who: 'your own students' } }] }, wList: {}, wCount: {} };
  new Function('$', 'R', 'weeks', 'weeklyOk', 'esc', 'fillMentorSel', 'mentorOf', 'weekCard', 'window', 'W', html.slice(a, z) + '\nrenderWeekly();')(
    id => el[id], { me: { uid: 'z' }, isStaff: staff, students: {}, sightings: [] }, weeks, true, String, () => {}, u => (u === 'mine' ? 'z' : ''), w => 'CARD ' + w.uid, { LWECSignQueue: {} },
    { todaySA: () => '2027-01-01', monday: () => '2026-12-28' });
  return el.wList.innerHTML;
}
assert.match(show([]), /No weekly summaries yet/);
assert.match(show([], { staff: false }), /No weekly summaries yet/);
assert.match(show([wk('mine', true)]), /All weekly summaries are signed/);
assert.match(show([wk('mine', true)], { open: false }), /^CARD mine$/);
assert.match(show([wk('other', true)], { open: false, mentor: 'me' }), /No weekly summaries for this choice/);
assert.match(show([wk('mine', true), wk('other', false)], { mentor: 'me' }), /1 week is waiting to be signed for other students/);
assert.match(show([wk('other', false)]), /^CARD other$/);
console.log('weekly tab: ok');
