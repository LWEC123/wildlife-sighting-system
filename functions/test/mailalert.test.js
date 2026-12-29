// Offline tests of the "portal email is broken" WhatsApp warning. node test/mailalert.test.js
// Fixed times only: does not depend on today's date, the time zone or the order of tests.
const assert = require('assert');
const fakeDb = require('./fake-db'), { mailAlert, alertText } = require('../mailalert'), H = require('../help');
(async () => {
  const bad = Object.assign(new Error('Invalid login: 535-5.7.8 Username and Password not accepted.'), { code: 'EAUTH' });
  assert.match(alertText(bad), /app password must be renewed/);
  assert.doesNotMatch(alertText(new Error('timeout')), /app password/);
  const wa = []; let now = Date.parse('2026-12-29T05:00:00Z'), ok = true;
  const d = { db: fakeDb(), now: () => now, whatsapp: async t => { wa.push(t); return { ok }; } };
  assert.strictEqual(await mailAlert(d, bad), true);
  now += 30000; assert.strictEqual(await mailAlert(d, bad), false); assert.strictEqual(wa.length, 1, 'the retry does not warn twice');
  now += 86400000; ok = false; assert.strictEqual(await mailAlert(d, bad), false);
  ok = true; assert.strictEqual(await mailAlert(d, bad), true, 'a warning that did not go out is tried again');
  await mailAlert(Object.assign({}, d, { now: () => now + 2 * 86400000, whatsapp: async () => { throw new Error('down'); } }), bad);

  // a hand-over when email is broken: WhatsApp says so; if that fails too, the chat never says "passed on"
  const run = async (mail, waOk) => { const sent = [], ctx = { sid: 's', site: 'website', messages: [], actions: [], escalations: 0 };
    const r = await H.runTool({ db: fakeDb(), now: () => now, mail, whatsapp: async t => { sent.push(t); return { ok: waOk }; } }, ctx, 'escalate_to_college',
      { student_name: 'Test Student', student_email: 't@test.local', problem: 'x' }); return { r, sent }; };
  const down = async () => { throw new Error('535'); };
  let x = await run(async () => {}, true); assert.strictEqual(x.r.status, 'ok'); assert.match(x.sent[0], /Details are in your email/);
  x = await run(down, true); assert.strictEqual(x.r.status, 'ok'); assert.match(x.sent[0], /NOT working/); assert.doesNotMatch(x.sent[0], /Test Student|t@test/);
  x = await run(down, false); assert.strictEqual(x.r.status, 'error'); assert.match(x.r.result, /could not be sent/);
  console.log('mail alert tests passed');
})().catch(e => { console.error(e); process.exit(1); });
