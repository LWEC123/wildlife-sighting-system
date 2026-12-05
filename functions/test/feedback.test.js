const assert = require('assert');
const F = require('../feedback');
const now = Date.parse('2026-12-07T05:00:00Z'), D = 86400000;
// digest: nothing open -> not shown
assert.strictEqual(F.digest([], now).show, false);
assert.strictEqual(F.digest([{ status: 'done', at: now - 10 * D }], now).show, false);
// open 1-2 days old only -> not shown (nothing new, nothing overdue)
assert.strictEqual(F.digest([{ status: 'open', at: now - 2 * D }], now).show, false);
// new or overdue -> shown
let d = F.digest([{ status: 'open', at: now - 3600000 }, { status: 'open', at: now - 4 * D }, { status: 'open', at: now - 2 * D }, { status: 'thanks', at: now - 9 * D }], now);
assert.deepStrictEqual(d, { open: 3, fresh: 1, overdue: 1, oldest: 4, show: true });
// replyChanged
assert.strictEqual(F.replyChanged(null, { status: 'open', answer: '' }), false);
assert.strictEqual(F.replyChanged({ status: 'open' }, { status: 'willdo', answer: 'Yes' }), true);
assert.strictEqual(F.replyChanged({ status: 'willdo', answer: 'Yes' }, { status: 'willdo', answer: 'Yes' }), false);
assert.strictEqual(F.replyChanged({ status: 'willdo', answer: 'Yes' }, { status: 'done', answer: 'Yes' }), true);
assert.strictEqual(F.replyChanged({ status: 'open' }, { status: 'done', answer: '' }), false);
// replyEmail
const m = F.replyEmail({ status: 'willdo', answer: 'Good idea <b>', answeredBy: 'A. Mentor', about: 'Leopard', kind: 'species', text: 'Afrikaans name', name: 'Kyle Talbot' });
assert.strictEqual(m.subject, 'Your suggestion: We will do it');
assert.ok(m.html.includes('Hi Kyle') && m.html.includes('&lt;b&gt;') && m.html.includes('#ideas') && m.text.includes('A. Mentor'));
console.log('feedback tests passed');
