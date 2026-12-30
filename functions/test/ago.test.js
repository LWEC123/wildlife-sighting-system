// "x days ago" must count calendar days in South Africa, the same in the morning email and on the portal
// (30 Dec 2026: a student last on at 28 Dec read "yesterday" in the email and "2 days ago" on Student monitor).
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { buildSummary } = require('../daily');
const html = fs.readFileSync(path.join(__dirname, '../../LWECCourses.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i > 0 && j > i, a); return html.slice(i, j); };
const now = Date.parse('2026-12-30T07:00:00+02:00');
class FixedDate extends Date { static now() { return now; } }
const ctx = vm.createContext({ Date: FixedDate, ms: t => +t || 0 });
vm.runInContext(cut('function calDays(', 'function safeUrl(') + cut('function fmtDur(', 'function fmtDT('), ctx);
const page = iso => ctx.ago(Date.parse(iso));
const mail = iso => {
  const t = Date.parse(iso);
  const s = buildSummary({ enrol: [{ uid: 'a', name: 'Test Student', active: true }], progress: { us335815_a: { lastSeen: t, mods: {} } }, results: {}, premarks: {}, evidence: [], sessions: [], courses: {} }, now);
  return (s.text.match(/Test Student · (?:last seen )?(today|yesterday|\d+ days ago)/) || [])[1];
};
for (const [iso, want] of [
  ['2026-12-29T06:00:00+02:00', 'yesterday'],
  ['2026-12-28T23:50:00+02:00', '2 days ago'],
  ['2026-12-28T08:00:00+02:00', '2 days ago'],
  ['2026-12-28T00:10:00+02:00', '2 days ago'],
  ['2026-12-27T23:50:00+02:00', '3 days ago'],
  ['2026-12-20T12:00:00+02:00', '10 days ago']
]) { assert.strictEqual(page(iso), want, 'portal ' + iso); assert.strictEqual(mail(iso), want, 'email ' + iso); }
assert.strictEqual(page('2026-12-30T04:00:00+02:00'), '3 h ago');
assert.strictEqual(page('2026-12-29T20:00:00+02:00'), '11 h ago');
assert.strictEqual(ctx.fmtDur(7190), '2 h 0 min', 'never "1 h 60 min"');
assert.strictEqual(ctx.fmtDur(3590), '1 h 0 min');
assert.strictEqual(ctx.fmtDur(5400), '1 h 30 min');
assert.strictEqual(ctx.fmtDur(30), '<1 min');
console.log('days ago: ok');
