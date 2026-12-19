// Offline test of the student reminders: node test/remind.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { planReminders, buildEmail } = require('../remind');
const { COLLEGE_BREAKS, offReason, daysOutsideBreaks, reminderOffReason, reminderIdleDays } = require('../offdays');

// The college breaks must be the same as the portal's (poe-workplace.js).
const pw = fs.readFileSync(path.join(__dirname, '..', '..', 'poe-workplace.js'), 'utf8');
const portalBreaks = pw.slice(pw.indexOf('COLLEGE_BREAKS = ['), pw.indexOf('];', pw.indexOf('COLLEGE_BREAKS = [')));
COLLEGE_BREAKS.forEach(b => assert.ok(portalBreaks.includes("'" + b[0] + "', '" + b[1] + "'"), 'break ' + b[0] + ' missing in poe-workplace.js'));
assert.strictEqual((portalBreaks.match(/\['\d{4}/g) || []).length, COLLEGE_BREAKS.length, 'poe-workplace.js has a break that offdays.js does not');

// Days off.
assert.strictEqual(offReason('2027-03-03'), '');                       // Wednesday
assert.strictEqual(offReason('2027-03-06'), 'weekend');
assert.strictEqual(offReason('2027-03-22'), 'public holiday');         // Human Rights Day on Sunday -> Monday
assert.strictEqual(offReason('2027-03-26'), 'public holiday');         // Good Friday 2027
assert.strictEqual(offReason('2027-03-29'), 'public holiday');         // Family Day 2027
assert.match(offReason('2026-12-10'), /holiday/);                      // student holiday
assert.strictEqual(offReason('2027-02-15'), '');                       // students back
const H = 3600000, D = 24 * H, at = s => Date.parse(s);
assert.strictEqual(daysOutsideBreaks(at('2026-11-25T08:00:00Z'), at('2027-02-17T07:00:00Z')), 6);   // 26-29 Nov + 15, 16 Feb

// Reminder calendar (Zeriah, 19 Dec 2026): reminders in the student holiday, but never 24 Dec - 3 Jan.
assert.strictEqual(reminderOffReason('2026-12-21'), '');                // Monday, student holiday: reminders go out
assert.strictEqual(reminderOffReason('2026-12-23'), '');
assert.match(reminderOffReason('2026-12-24'), /24 December to 3 January/);
assert.match(reminderOffReason('2026-12-31'), /24 December to 3 January/);
assert.match(reminderOffReason('2027-01-01'), /24 December to 3 January/);
assert.strictEqual(reminderOffReason('2027-01-04'), '');                // Monday after the pause
assert.strictEqual(reminderOffReason('2026-12-16'), 'public holiday');
assert.strictEqual(reminderOffReason('2026-12-19'), 'weekend');
assert.match(reminderOffReason('2027-12-28'), /24 December/);          // every year
assert.strictEqual(reminderIdleDays(at('2026-12-01T08:00:00Z'), at('2026-12-21T07:00:00Z')), 19);  // holiday days count
assert.strictEqual(reminderIdleDays(at('2026-12-20T08:00:00Z'), at('2027-01-05T07:00:00Z')), 4);   // 21-23 Dec + 4 Jan
{
  // Quiet since 1 Dec: reminder 1 on Monday 21 Dec; on 28 Dec (pause) nothing; 12-Day PH only: never.
  const en = [{ uid: 'h1', name: 'Hol Student', email: 'h@x.za', active: true, prog: 'NVC', at: at('2026-10-01T08:00:00Z') },
    { uid: 'ph1', name: 'PH Student', email: 'p@x.za', active: true, prog: 'PH', at: at('2026-10-01T08:00:00Z') },
    { uid: 'ph2', name: 'PH Plus', email: 'q@x.za', active: true, prog: 'PH', extra: ['NVC'], at: at('2026-10-01T08:00:00Z') }];
  const pr = { us900026_h1: { lastSeen: at('2026-12-01T08:00:00Z') }, us12day_ph1: { lastSeen: at('2026-12-01T08:00:00Z') }, us12day_ph2: { lastSeen: at('2026-12-01T08:00:00Z') } };
  const p1 = planReminders({ enrol: en, progress: pr, sessions: [], log: [] }, at('2026-12-21T07:00:00Z'));
  assert.deepStrictEqual(p1.due.map(r => r.uid).sort(), ['h1', 'ph2']);
  assert.strictEqual(p1.off, '');
  const p2 = planReminders({ enrol: en, progress: pr, sessions: [], log: [] }, at('2026-12-28T07:00:00Z'));
  assert.deepStrictEqual(p2.due, []);
  assert.match(p2.off, /24 December/);
  // Reminder 1 on 21 Dec: reminder 2 not before 4 Jan (7 rest days outside the pause = 22, 23 Dec + 4-8 Jan).
  const lg = [{ id: 'a', uid: 'h1', kind: 'auto', at: at('2026-12-21T07:00:00Z'), status: 'sent' }];
  assert.deepStrictEqual(planReminders({ enrol: [en[0]], progress: pr, sessions: [], log: lg }, at('2027-01-07T07:00:00Z')).due, []);
  assert.deepStrictEqual(planReminders({ enrol: [en[0]], progress: pr, sessions: [], log: lg }, at('2027-01-08T07:00:00Z')).due.map(r => r.step), [2]);
}

// Planning. "now" = Wednesday 10 March 2027, 09:00 in South Africa.
const now = at('2027-03-10T07:00:00Z');
const data = {
  enrol: [
    { uid: 'new1', name: 'never started', email: 'n@x.za', active: true, at: now - 10 * D },
    { uid: 'new2', name: 'Just Joined', email: 'j@x.za', active: true, at: now - 3 * D },
    { uid: 'q1', name: 'kyle talbot', email: 'k@x.za', active: true, at: now - 60 * D },
    { uid: 'q2', name: 'Shaun Vrey', email: 's@x.za', active: true, at: now - 60 * D },
    { uid: 'q3', name: 'Anet Scheepers', email: 'a@x.za', active: true, at: now - 60 * D },
    { uid: 'act', name: 'Busy Bee', email: 'b@x.za', active: true, at: now - 60 * D },
    { uid: 'off', name: 'No Reminders', email: 'o@x.za', active: true, remindOff: true, at: now - 60 * D },
    { uid: 'paused', name: 'Paused', email: 'p@x.za', active: false, at: now - 60 * D },
    { uid: 'man', name: 'Manual Recent', email: 'm@x.za', active: true, at: now - 60 * D }
  ],
  progress: {
    us335815_q1: { lastSeen: now - 9 * D, current: { mid: 'm03', item: 'video', at: now - 9 * D } },
    us335802_q1: { lastSeen: now - 20 * D, current: { mid: 'm01', item: 'guide', at: now - 20 * D } },
    us335815_q2: { lastSeen: now - 15 * D, current: { mid: 'm02', item: 'guide', at: now - 15 * D } },
    us335815_q3: { lastSeen: now - 25 * D, current: { mid: 'm05', item: 'guide', at: now - 25 * D } },
    us335815_act: { lastSeen: now - 1 * D, current: { mid: 'm04', item: 'guide', at: now - 1 * D } },
    us335815_off: { lastSeen: now - 30 * D, current: { mid: 'm01', item: 'guide', at: now - 30 * D } },
    us335815_paused: { lastSeen: now - 30 * D },
    us335815_man: { lastSeen: now - 10 * D, current: { mid: 'm01', item: 'guide', at: now - 10 * D } }
  },
  sessions: [{ uid: 'q2', start: now - 15 * D - H, last: now - 15 * D }],
  log: [
    { id: 'L1', uid: 'q2', kind: 'auto', step: 1, at: now - 8 * D, status: 'sent' },              // q2: second one now
    { id: 'L2', uid: 'q3', kind: 'auto', step: 1, at: now - 18 * D, status: 'sent' },
    { id: 'L3', uid: 'q3', kind: 'auto', step: 2, at: now - 11 * D, status: 'sent' },             // q3: flagged
    { id: 'L4', uid: 'act', kind: 'auto', step: 1, at: now - 3 * D, status: 'sent' },             // act came back
    { id: 'L5', uid: 'man', kind: 'manual', at: now - 2 * D, status: 'sent' }                     // too soon after a manual one
  ],
  courses: { us335815: { code: 'US335815' } },
  modTitles: { 'us335815/m03': 'The Forest Biome', 'us335815/m02': 'The Desert Biome' }
};
const p = planReminders(data, now);
const dueBy = Object.fromEntries(p.due.map(r => [r.uid, r]));
assert.strictEqual(p.off, '');
assert.deepStrictEqual(Object.keys(dueBy).sort(), ['new1', 'q1', 'q2']);
assert.strictEqual(dueBy.new1.step, 1); assert.strictEqual(dueBy.new1.started, false);
assert.strictEqual(dueBy.q1.step, 1); assert.strictEqual(dueBy.q1.where, 'US 335815 Module 3: The Forest Biome');
assert.strictEqual(dueBy.q2.step, 2);
assert.deepStrictEqual(p.flagged.map(r => r.uid), ['q3']);
// After a logged phone call the student leaves the "please phone" list.
const called = planReminders(Object.assign({}, data, { log: data.log.concat([{ id: 'L6', uid: 'q3', kind: 'note', channel: 'phone', at: now - 1 * D }]) }), now);
assert.deepStrictEqual(called.flagged.map(r => r.uid), []);
assert.deepStrictEqual(p.returns.map(r => r.id), ['L4']);

// Nothing is sent on a weekend, a public holiday or from 24 December to 3 January.
assert.strictEqual(planReminders(data, at('2027-03-13T07:00:00Z')).due.length, 0);
assert.strictEqual(planReminders(data, at('2027-03-22T07:00:00Z')).due.length, 0);
const dec = planReminders(data, at('2026-12-29T07:00:00Z'));
assert.ok(dec.off && dec.due.length === 0);
// The pause days do not count: last seen 22 Dec has 6 quiet days on Fri 8 Jan (23 Dec + 4-8 Jan), so the reminder goes on Mon 11 Jan.
const hol = { enrol: [{ uid: 'h', name: 'Hol Iday', email: 'h@x.za', active: true, at: at('2026-11-01T08:00:00Z') }],
  progress: { us335815_h: { lastSeen: at('2026-12-22T06:00:00Z'), current: { mid: 'm02', item: 'guide', at: at('2026-12-22T06:00:00Z') } } }, log: [] };
assert.strictEqual(planReminders(hol, at('2027-01-04T07:00:00Z')).due.length, 0);
assert.strictEqual(planReminders(hol, at('2027-01-08T07:00:00Z')).due.length, 0);
assert.strictEqual(planReminders(hol, at('2027-01-11T07:00:00Z')).due.length, 1);
// In the rest of the student holiday reminders do go out (Zeriah, 19 Dec 2026).
const mid = { enrol: [{ uid: 'm', name: 'Mid Hol', email: 'm@x.za', active: true, at: at('2026-11-01T08:00:00Z') }],
  progress: { us335815_m: { lastSeen: at('2026-11-25T08:00:00Z') } }, log: [] };
assert.strictEqual(planReminders(mid, at('2026-12-21T07:00:00Z')).due.length, 1);
assert.strictEqual(planReminders(mid, at('2027-02-02T07:00:00Z')).due.length, 1);

// Emails.
const e1 = buildEmail(dueBy.q1, 'auto');
console.log(e1.subject + '\n' + e1.text + '\n');
assert.strictEqual(e1.subject, 'Keep going: US 335815 Module 3: The Forest Biome is waiting for you');
assert.match(e1.text, /^Hi Kyle,/);
assert.match(e1.text, /last worked on the portal on 1 March 2027/);
assert.match(e1.text, /E\.Z\. \(Zeriah\) Wessels/);
assert.match(e1.html, /Open the LWEC Learning Portal/);
const e0 = buildEmail(dueBy.new1, 'auto');
assert.strictEqual(e0.subject, 'Your LWEC course is ready for you');
assert.match(e0.text, /have not started yet/);
const e2 = buildEmail(dueBy.q2, 'auto');
assert.match(e2.subject, /^Second reminder: US 335815 Module 2: The Desert Biome/);
assert.match(e2.text, /make a plan together/);
const em = buildEmail(dueBy.q1, 'manual', 'Hi Kyle, <b>remember</b> the practical on Friday.', 'E.Z. Wessels');
console.log(em.subject + '\n' + em.text + '\n');
assert.match(em.text, /remember<\/b> the practical/);              // plain text keeps it as typed
assert.ok(!em.html.includes('<b>remember'));                         // HTML escapes it
assert.match(em.text, /Kind regards\nE\.Z\. Wessels/);
console.log('remind tests passed');
