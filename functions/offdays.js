// Days off for the LWEC Learning Portal Cloud Functions: weekends, South African public holidays
// and college breaks. KEEP COLLEGE_BREAKS THE SAME AS poe-workplace.js (the portal's assessment
// plan dates); test/remind.test.js checks that the two lists match.
// Zeriah, 30 Nov 2026: students are on holiday and back on 15 February 2027.
const COLLEGE_BREAKS = [
  ['2026-11-30', '2027-02-14', 'December holiday (students back 15 February 2027)']
];

// South African calendar day 'YYYY-MM-DD' of a moment (UTC+2, no daylight saving).
function saDay(t) { return new Date(t + 2 * 3600000).toISOString().slice(0, 10); }
function iso(d) { return d.toISOString().slice(0, 10); }
function addDays(d, n) { return new Date(d.getTime() + n * 86400000); }
function easter(y) { // Gregorian Easter Sunday (Meeus/Jones/Butcher), as a UTC date
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(Date.UTC(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1));
}
const HOL = {};
// SA public holidays (Public Holidays Act 36 of 1994): a holiday on a Sunday moves to the Monday.
function saHolidays(y) {
  if (HOL[y]) return HOL[y];
  const out = new Set();
  [[1, 1], [3, 21], [4, 27], [5, 1], [6, 16], [8, 9], [9, 24], [12, 16], [12, 25], [12, 26]].forEach(([m, d]) => {
    const x = new Date(Date.UTC(y, m - 1, d)); out.add(iso(x)); if (x.getUTCDay() === 0) out.add(iso(addDays(x, 1)));
  });
  const es = easter(y); out.add(iso(addDays(es, -2))); out.add(iso(addDays(es, 1)));   // Good Friday, Family Day
  return (HOL[y] = out);
}
function inBreak(day) { return COLLEGE_BREAKS.find(b => day >= b[0] && day <= b[1]) || null; }
// Why 'YYYY-MM-DD' is a day off ('' when it is a normal working day).
function offReason(day) {
  const d = new Date(day + 'T00:00:00Z'), wd = d.getUTCDay();
  if (wd === 0 || wd === 6) return 'weekend';
  if (saHolidays(d.getUTCFullYear()).has(day)) return 'public holiday';
  const b = inBreak(day); return b ? b[2] : '';
}
// Whole days from t0 to t1 that were NOT in a college break (the inactivity clock stops during
// the student holiday, so nobody is reminded the moment they come back from it).
function daysOutsideBreaks(t0, t1) {
  if (!(t1 > t0)) return 0;
  let n = 0;
  for (let t = t0 + 86400000; t <= t1; t += 86400000) if (!inBreak(saDay(t))) n++;
  return n;
}
module.exports = { COLLEGE_BREAKS, saDay, saHolidays, offReason, inBreak, daysOutsideBreaks };
