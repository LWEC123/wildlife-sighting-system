// A unit standard's number is shown once: the coloured label carries it, so the title beside it must not repeat it
// (2 Jan 2027: "US 246415 US 246415: Plan a dangerous game hunt").   node functions/test/us-title.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '../../LWECCourses.html'), 'utf8');
const src = (html.match(/^function usTitle\(cid\)\{.*$/m) || [])[0]; assert.ok(src, 'usTitle() found');
const t = title => new Function('cdef', src + '\nreturn usTitle("x");')(() => ({ title }));
assert.equal(t('US 246415: Plan a dangerous game hunt'), 'Plan a dangerous game hunt');
assert.equal(t('US 8478 (dangerous game version): Create a guided experience for customers'), 'Create a guided experience for customers');
assert.equal(t('Plan a hunt: day 2'), 'Plan a hunt: day 2');
assert.equal(t('12-Day Professional Hunter Nature Conservation Course'), '12-Day Professional Hunter Nature Conservation Course');
assert.equal(t('US 335815'), 'US 335815'); assert.equal(t('US 335815: '), 'US 335815: '); assert.equal(t(undefined), '');
assert.doesNotMatch(html, /us(Pill|Num)\((c|cid)\)\+' \(?'\+(esc\()?(cdef\((c|cid)\)|c)\.title/, 'no label followed by the full title');
assert.ok(html.includes("esc(d.code||c)+'</b> '+esc(usTitle(c))"), 'My overview table');
console.log('unit standard titles: ok');
