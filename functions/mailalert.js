// When the portal cannot send email, an email cannot say so. mailAlert() tells the college on WhatsApp
// instead, at most once a day. No names or details go to WhatsApp (POPIA).
// deps = { db, now(), whatsapp(text) -> { ok } }
const REFUSED = /invalid login|\b535\b|username and password not accepted|EAUTH/i;
const RENEW = 'https://github.com/LWEC123/wildlife-sighting-system/blob/main/docs/renew-email-password.md';

function alertText(err) {
  const refused = REFUSED.test(String((err && (err.code + ' ' + err.message)) || err || ''));
  return 'LWEC: the portal could not send its email today. ' + (refused
    ? 'Gmail refused the sign-in, so students get no reminders or reset links either. The app password must be renewed: ' + RENEW
    : 'If this comes again tomorrow, tell the portal administrator.');
}

async function mailAlert(deps, err) {
  const day = new Date(deps.now() + 2 * 3600000).toISOString().slice(0, 10), ref = deps.db.doc('mailstate/alert');   // South African day
  try {
    if (((await ref.get()).data() || {}).day === day) return false;
    const r = await deps.whatsapp(alertText(err));
    if (!r || !r.ok) { console.error('mail alert not sent', (r && r.reply) || ''); return false; }
    await ref.set({ day });
    return true;
  } catch (e) { console.error('mail alert', e.message); return false; }
}

module.exports = { mailAlert, alertText };
