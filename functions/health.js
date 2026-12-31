// Daily website health check (runs inside dailySummary at 07:00, result goes at the top of the email).
//
//  1. Learning Portal page is up (GitHub Pages)
//  2. College website is up (limpopowildlifeecocollege.com)
//  3. College website can send email (the LWEC helper snippet reports the last sent / failed email
//     and, if nothing was sent for a day, sends one small test email to the college inbox)
//  4. Stuck sign-ups on the website: accounts whose email is not confirmed yet, and duplicate accounts
//  5. Help chat: requests passed to the college in the last 24 hours
//
// Sign-ups only turn the check red when a NEW sign-up (last 10 days) is stuck and the portal could not
// send that person a fresh confirm link. Older unconfirmed accounts (people who gave up, or spam bots)
// and duplicate accounts are listed for information only: they are not a sign-up problem.
//
// Safe fix it does by itself: a student whose website sign-up has been stuck (email not confirmed)
// for more than 12 hours and less than 10 days gets ONE fresh "Confirm my email" link from the
// college address (at most 5 a day). Only the owner of that mailbox can use it. Nothing is deleted.

const crypto = require('crypto');
const PORTAL = 'https://lwec123.github.io/wildlife-sighting-system/LWECCourses.html';
const WEBSITE = 'https://limpopowildlifeecocollege.com';
const H = 3600000, DAY = 24 * H;
const AUTO_VERIFY = { minHours: 12, maxDays: 10, perDay: 5 };

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function emailKey(e) { return crypto.createHash('sha256').update('lwec-verify:' + String(e).toLowerCase()).digest('hex').slice(0, 32); }
function ago(t, now) { const h = Math.round((now - t) / H); return h < 1 ? 'less than an hour ago' : h < 48 ? h + ' h ago' : Math.round(h / 24) + ' days ago'; }

async function pageUp(fetchFn, url, mustContain) {
  try {
    const r = await fetchFn(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'LWEC-health-check/1.0' } });
    const t = await r.text();
    if (!r.ok) return { ok: false, detail: 'answered with error ' + r.status };
    if (mustContain && !t.includes(mustContain)) return { ok: false, detail: 'opened, but the page looks wrong (no "' + mustContain + '")' };
    return { ok: true };
  } catch (e) { return { ok: false, detail: 'did not answer (' + String(e.message || e).slice(0, 80) + ')' }; }
}

function confirmMail(name, link) {
  return '<p>Hello' + (name ? ' ' + esc(name) : '') + ',</p><p>You signed up on the Limpopo Wildlife Eco College website, but your email is not confirmed yet, so you cannot sign in. Click the button to confirm it:</p>'
    + '<p><a href="' + esc(link) + '" style="background:#2e6b34;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Confirm my email</a></p>'
    + '<p>The link works for 3 days. Please do not register again. If you did not sign up, ignore this email.</p><p>Limpopo Wildlife Eco College</p>';
}

/** deps = { fetch, wp(action, body), db, mail(to, subject, html), now() } */
async function runHealth(deps) {
  const now = deps.now(), items = [], fixed = [];
  const add = (name, ok, detail, fix) => items.push({ name, ok, detail: detail || '', fix: fix || '' });

  const p = await pageUp(deps.fetch, PORTAL, 'LWEC Learning Portal');
  add('Learning Portal', p.ok, p.ok ? 'up' : p.detail, p.ok ? '' : 'Open the portal yourself. If it is down for everyone, tell the portal administrator.');

  const w = await pageUp(deps.fetch, WEBSITE, '');
  add('College website', w.ok, w.ok ? 'up' : w.detail, w.ok ? '' : 'Open limpopowildlifeecocollege.com. If it does not open, contact your web host.');

  let wh = null;
  try { wh = await deps.wp('health', {}); } catch (e) { wh = { error: String(e.message || e).slice(0, 120), blocked: !!e.blocked }; }
  let unverified = [], duplicates = [], oldUnverified = 0;
  if (wh && wh.blocked) {
    add('Website email and sign-ups', false, 'could not be checked today: the website answered three times with a web page, not with the check\'s data (most likely the host\'s robot check). This does not mean that website email or sign-ups are broken',
      'Nothing today. If this line is here again tomorrow, tell the portal administrator.');
  } else if (!wh || wh.error || !wh.mail) {
    add('Website email and sign-ups', false, 'the LWEC helper on the website did not answer' + (wh && wh.error ? ' (' + wh.error + ')' : ''),
      'WP Admin › Snippets: check that "LWEC helper" is switched on. If it is, tell the portal administrator.');
  } else {
    const m = wh.mail, lastOk = (m.last_ok || 0) * 1000, lastFail = (m.last_fail || 0) * 1000;
    const failing = (m.test && m.test.sent === false) || (lastFail > 0 && lastFail > lastOk);
    if (failing) add('Website email', false, 'the website CANNOT send email' + (m.last_error ? ' (' + m.last_error + ')' : '') + '. Students get no password-reset or confirm emails.',
      'WP Admin › GoSMTP › Settings: put in a new Gmail app password (make one at myaccount.google.com/apppasswords), Save, then GoSMTP › Test Mail.');
    else add('Website email', true, lastOk ? 'working (last email sent ' + ago(lastOk, now) + ')' : 'working');
    // One line per person (a duplicate sign-up gives the same email twice); keep the newest account.
    const seen = new Set();
    const all = (wh.unverified || []).filter(u => u && u.email)
      .sort((a, b) => (b.registered || 0) - (a.registered || 0))
      .filter(u => { const k = String(u.email).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    unverified = all.filter(u => now - (u.registered || 0) * 1000 <= AUTO_VERIFY.maxDays * DAY);
    oldUnverified = all.length - unverified.length;
    duplicates = (wh.duplicates || []).filter(d => d && d.count > 1);

    // Safe fix: one fresh confirm link per stuck sign-up, sent from the portal's own Gmail sender.
    if (wh.verify_supported) {
      let sent = 0;
      for (const u of unverified) {
        const age = now - (u.registered || 0) * 1000;
        if (sent >= AUTO_VERIFY.perDay || age < AUTO_VERIFY.minHours * H || age > AUTO_VERIFY.maxDays * DAY) continue;
        const ref = deps.db.doc('helpverify/' + emailKey(u.email));
        if ((await ref.get()).exists) { u.autoSent = true; continue; }
        try {
          const r = await deps.wp('verify-link', { email: u.email });
          if (!r || r.status !== 'ok' || !r.link) continue;
          await deps.mail(u.email, 'Confirm your email for the Limpopo Wildlife Eco College website', confirmMail(u.name, r.link));
          await ref.set({ at: new Date(now), uid: u.id || null });
          u.autoSent = true; sent++; fixed.push('Sent a fresh "Confirm my email" link to ' + (u.name || u.email));
        } catch (e) { console.error('auto verify', e.message); }
      }
    }
    // Red only if a new sign-up is stuck and did not get a confirm link (too new for one yet is fine).
    const stuck = unverified.filter(u => !u.autoSent && now - (u.registered || 0) * 1000 >= AUTO_VERIFY.minHours * H);
    const waiting = unverified.length - stuck.length;
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    add('Website sign-ups', !stuck.length,
      stuck.length ? plural(stuck.length, 'new sign-up') + ' stuck: email not confirmed and the portal could not send a confirm link'
        : 'working' + (waiting ? ' (' + plural(waiting, 'new sign-up') + ' still to confirm their email; confirm link sent)' : ''),
      stuck.length ? 'If you know the person: WP Admin › Users › hover over the name › click "Mark email verified".' : '');
  }

  let helpList = [];
  try {
    const s = await deps.db.collection('helpdesk').where('at', '>=', new Date(now - DAY)).get();
    helpList = s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  } catch (e) { console.error('helpdesk read', e.message); }

  return { ok: items.every(i => i.ok), items, unverified, oldUnverified, duplicates, fixed, help: { count: helpList.length, list: helpList } };
}

function healthHtml(h, now) {
  const li = a => '<ul style="margin:4px 0 12px 18px;padding:0">' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  const out = [];
  out.push('<h3 style="margin-bottom:2px;color:' + (h.ok ? '#2e6b34' : '#a33') + '">' + (h.ok ? '✅ Websites: all OK' : '⚠️ Websites: something needs you') + '</h3>');
  out.push(li(h.items.map(i => (i.ok ? '✅ ' : '❌ ') + '<b>' + esc(i.name) + '</b>: ' + esc(i.detail) + (!i.ok && i.fix ? '<br><span style="color:#555">What to do: ' + esc(i.fix) + '</span>' : ''))));
  if (h.unverified.length) out.push('<p style="margin:0 0 2px"><b>New website sign-ups (last ' + AUTO_VERIFY.maxDays + ' days) not confirmed yet:</b></p>' + li(h.unverified.slice(0, 15).map(u => esc(u.name || '(no name)') + ' · ' + esc(u.email)
    + ' · signed up ' + ago((u.registered || 0) * 1000, now) + (u.autoSent ? ' · confirm link sent' : '') + (u.fix_url ? ' · <a href="' + esc(u.fix_url) + '">open in Users</a>' : ''))));
  const info = [];
  if (h.oldUnverified) info.push(h.oldUnverified + ' older sign-up' + (h.oldUnverified === 1 ? '' : 's') + ' (more than ' + AUTO_VERIFY.maxDays + ' days ago) never confirmed their email: people who gave up, or spam. Nothing to do.');
  if (h.duplicates.length) info.push(h.duplicates.length + ' email' + (h.duplicates.length === 1 ? '' : 's') + ' signed up more than once (' + h.duplicates.slice(0, 10).map(d => esc(d.email)).join(', ') + '). Only a problem if that person says they cannot sign in.');
  if (info.length) out.push('<p style="margin:0 0 2px;color:#555"><b>For information only:</b></p><ul style="margin:4px 0 12px 18px;padding:0;color:#555">' + info.map(x => '<li>' + x + '</li>').join('') + '</ul>');
  if (h.fixed.length) out.push('<p style="margin:0 0 2px"><b>Fixed by itself:</b></p>' + li(h.fixed.map(esc)));
  out.push('<p style="margin:0 0 12px">💬 Help chat: ' + (h.help.count ? '<b>' + h.help.count + ' student' + (h.help.count === 1 ? '' : 's') + ' asked for you</b> in the last 24 hours (you got an email for each).' : 'no requests for you in the last 24 hours.') + '</p>');
  return out.join('');
}

module.exports = { runHealth, healthHtml, pageUp, confirmMail, AUTO_VERIFY, PORTAL, WEBSITE };
