// Module feedback, "Do these by": 14 days from today, 7 when not yet competent, 2 for the 12-Day course, also in the
// student holiday (29 Dec 2026). Feedback signed earlier without a date keeps the older rule. Fixed dates only.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '../../LWECCourses.html'), 'utf8');
const src = html.slice(html.indexOf('function fbAutoBy('), html.indexOf('function fbChkGet('));
const by = vm.runInNewContext('(' + src.trim() + ')', { COLLEGE_BREAKS: [['2026-11-30', '2027-02-14', 'December holiday']], fbDueTxt: x => x });
const day = new Date(2026, 11, 29, 12).getTime(), C = { outcome: 'C' }, N = { outcome: 'NYC' };
assert.strictEqual(by('us335815', C, day).by, '2027-01-12');
assert.strictEqual(by('us335815', C, day).why, '14 days.');
assert.strictEqual(by('us335815', N, day).by, '2027-01-05');
assert.strictEqual(by('us12day', C, day).by, '2026-12-31');
assert.strictEqual(by('us335815', C, new Date(2026, 10, 20, 12).getTime()).by, '2026-12-04', 'may land in the holiday');
assert.strictEqual(by('us335815', C, day, true).by, '2027-03-01', 'signed before the date existed: not suddenly late');
console.log('feedback date: ok');
