// Reminder emails to students who have not started, or have gone quiet (Zeriah, 30 Nov 2026).
//
//  - Not started, or nothing done for 7 days: reminder 1, a friendly email naming the module
//    they are on, with a link to the portal.
//  - Still nothing 14 days after their last activity (and 7 days after reminder 1): reminder 2.
//  - After that no more automatic emails: the daily summary asks the assessor to phone them.
//  - The assessor can also send one from the Student monitor ("Send reminder"), with a note, and
//    log a phone call, WhatsApp or conversation (kind 'note', written by the portal).
//  - Never on weekends, SA public holidays or from 24 December to 3 January (Zeriah, 19 Dec 2026:
//    reminders DO go out in the rest of the student holiday). Days in that pause do not count as
//    quiet days. Students on the 12-Day Professional Hunter course only (prog 'PH') get no
//    automatic reminders: it is a short class course, not a self-paced online course.
//  - Every email is kept in contactlog/<auto id> (the learner's "Learner support and
//    communication" log in the PoE), with the date, the full text and whether the learner
//    came back afterwards. Only Cloud Functions write it; staff read it.
// planReminders() and buildEmail() are pure functions, tested offline in test/remind.test.js.

const { saDay, reminderOffReason, reminderIdleDays } = require('./offdays');

const FIRST_DAYS = 7, SECOND_DAYS = 14, GAP_DAYS = 7, MAX_PER_RUN = 40;
const PORTAL = 'https://lwec123.github.io/wildlife-sighting-system/LWECCourses.html';
const COLLEGE = 'Limpopo Wildlife Eco College';
const SIGNER = 'E.Z. (Zeriah) Wessels';
const CONTACT_EMAIL = 'limpopowt@gmail.com';
const CONTACT_PHONE = '+27 72 929 7167';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function ms(t) { if (!t) return 0; if (typeof t.toMillis === 'function') return t.toMillis(); if (t instanceof Date) return t.getTime(); if (typeof t === 'object' && t._seconds != null) return t._seconds * 1000; return +t || 0; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function longDate(t) { const d = saDay(t).split('-'); return (+d[2]) + ' ' + MON[+d[1] - 1] + ' ' + d[0]; }
function firstName(n) { const w = String(n || '').trim().split(/\s+/)[0] || ''; return w ? w[0].toUpperCase() + w.slice(1) : 'there'; }

// When the student was last active anywhere on the portal (0 = never).
function lastActive(uid, data) {
  return Math.max(0, ...(data.sessions || []).filter(s => s.uid === uid).map(s => ms(s.last)),
    ...Object.entries(data.progress || {}).filter(([k]) => k.endsWith('_' + uid)).map(([, p]) => ms(p.lastSeen)));
}
// The module the student was busy with most recently: {cid, mid} or null.
function whereNow(uid, data) {
  let best = null;
  Object.entries(data.progress || {}).forEach(([k, p]) => {
    if (!k.endsWith('_' + uid) || !p.current || !p.current.mid) return;
    if (!best || ms(p.current.at) > ms(best.at)) best = { cid: k.slice(0, k.indexOf('_')), mid: p.current.mid, at: p.current.at };
  });
  return best;
}
// "US 335815 Module 3: The Fynbos Biome"
function whereText(w, data) {
  if (!w) return '';
  const c = (data.courses || {})[w.cid] || {}, code = c.code ? c.code.replace(/^US\s*/i, 'US ') : 'US ' + w.cid.replace(/^us/i, '');
  const t = (data.modTitles || {})[w.cid + '/' + w.mid];
  return code + ' Module ' + (parseInt(w.mid.slice(1, 3), 10) || w.mid) + (t ? ': ' + t : '');
}

// Only on the 12-Day Professional Hunter course (a class course, no online reminders).
function phOnly(e) { return e.prog === 'PH' && !(Array.isArray(e.extra) && e.extra.some(p => p && p !== 'PH')); }

/**
 * data = { enrol:[{uid,name,email,active,remindOff,at,prog,extra}], progress:{'cid_uid':{lastSeen,current}},
 *          sessions:[{uid,start,last}], log:[{id,uid,kind,at,back,status}], courses, modTitles }
 * Returns { today, off, due:[{uid,name,email,step,started,where,lastSeen}], flagged:[...], returns:[{id,back}] }
 */
function planReminders(data, now) {
  const today = saDay(now), off = reminderOffReason(today);
  const log = (data.log || []).filter(l => l.status !== 'failed');
  const due = [], flagged = [], returns = [];
  // Learners who came back after a reminder: the first time they were active after it.
  log.forEach(l => {
    if (l.back || !l.id) return;
    const at = ms(l.at); if (!at) return;
    const starts = (data.sessions || []).filter(s => s.uid === l.uid && ms(s.last) > at).map(s => Math.max(ms(s.start), at));
    const last = lastActive(l.uid, data);
    if (starts.length || last > at) returns.push({ id: l.id, back: starts.length ? Math.min(...starts) : last });
  });
  (data.enrol || []).forEach(e => {
    if (!e.uid || e.active === false) return;
    if (phOnly(e)) return;
    const last = lastActive(e.uid, data), since = last || ms(e.at);
    if (!since) return;
    const after = log.filter(l => l.uid === e.uid && ms(l.at) > since).sort((a, b) => ms(a.at) - ms(b.at));
    const autos = after.filter(l => l.kind === 'auto');
    const lastMail = after.length ? ms(after[after.length - 1].at) : 0;
    const idle = reminderIdleDays(since, now);
    const w = whereNow(e.uid, data);
    const row = { uid: e.uid, name: e.name || e.email || '', email: e.email || '', started: !!(last && w), where: whereText(w, data), cid: w ? w.cid : '', mid: w ? w.mid : '', lastSeen: last, idle };
    if (autos.length >= 2) {
      // Still away after two emails: the assessor phones them. Once a call, WhatsApp or note is
      // logged after the second email, they leave the "please phone" list.
      if (!after.some(l => l.kind !== 'auto' && ms(l.at) > ms(autos[1].at))) flagged.push(Object.assign(row, { second: ms(autos[1].at) }));
      return;
    }
    if (e.remindOff || !e.email) return;
    const rested = !lastMail || reminderIdleDays(lastMail, now) >= GAP_DAYS;
    if (autos.length === 0 && idle >= FIRST_DAYS && rested) due.push(Object.assign(row, { step: 1 }));
    else if (autos.length === 1 && idle >= SECOND_DAYS && rested) due.push(Object.assign(row, { step: 2 }));
  });
  due.sort((a, b) => b.idle - a.idle);
  return { today, off, due: off ? [] : due.slice(0, MAX_PER_RUN), flagged, returns };
}

/**
 * One email. r = a row from planReminders (or the same shape for a manual reminder);
 * kind 'auto' (step 1 or 2) or 'manual' (with the assessor's note and name).
 * Returns { subject, text, html }.
 */
function buildEmail(r, kind, note, by) {
  const hi = 'Hi ' + firstName(r.name) + ',';
  const link = PORTAL;
  const P = [];   // paragraphs (plain text; the link line is made a link in the HTML)
  let subject;
  const lastLine = r.lastSeen ? 'You last worked on the portal on ' + longDate(r.lastSeen) + '.' : '';
  const busy = r.where ? 'You were busy with ' + r.where + '.' : '';
  const startTip = 'Sign in, open Module 1 and start with the learner guide and the video. Every module has a guide, a short video and a test, and you can work at your own pace.';
  const help = 'If something is in the way (signing in, your access code, data, time or anything else), just reply to this email or phone us on ' + CONTACT_PHONE + '. We are happy to help.';
  if (kind === 'manual') {
    subject = 'A message from your assessor at ' + COLLEGE;
    if (note) P.push(note);
    if (r.started) P.push([busy, lastLine].filter(Boolean).join(' '));
    else P.push('Your course on the LWEC Learning Portal is ready for you, and you have not started yet. ' + startTip);
    P.push('Continue here: ' + link);
    P.push(help);
  } else if (r.step === 2) {
    subject = r.started ? 'Second reminder: ' + (r.where || 'your course') + ' is waiting for you' : 'Second reminder: your LWEC course is waiting for you';
    P.push(r.started ? 'We sent you a reminder a week ago and have not seen you on the LWEC Learning Portal since. ' + [busy, lastLine].filter(Boolean).join(' ')
      : 'We sent you a reminder a week ago, and you have not started your course on the LWEC Learning Portal yet.');
    P.push('We would really like to help you finish. Even 30 minutes a day keeps you moving: ' + (r.started ? 'sign in and carry on where you left off.' : startTip));
    P.push('Continue here: ' + link);
    P.push('If you need more time, or something is making it hard to continue, please reply to this email or phone us on ' + CONTACT_PHONE + ', so that we can make a plan together.');
  } else {
    subject = r.started ? 'Keep going: ' + (r.where || 'your course') + ' is waiting for you' : 'Your LWEC course is ready for you';
    P.push(r.started ? 'A friendly reminder from ' + COLLEGE + '. ' + [busy, lastLine].filter(Boolean).join(' ') + ' Sign in and carry on where you left off: the portal remembers how far you got.'
      : 'A friendly reminder from ' + COLLEGE + ': your course on the LWEC Learning Portal is ready for you, and you have not started yet. ' + startTip);
    P.push('Continue here: ' + link);
    P.push(help);
  }
  const sign = ['Kind regards', (kind === 'manual' && by ? by : SIGNER), COLLEGE, CONTACT_EMAIL + ' · ' + CONTACT_PHONE];
  const text = [hi, ...P, sign.join('\n')].join('\n\n') + '\n\n(This email is kept in your learner file as a record of learner support.)';
  const para = p => p.startsWith('Continue here: ') ? '<p><a href="' + link + '" style="display:inline-block;background:#1f6b3f;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none;font-weight:bold">Open the LWEC Learning Portal</a></p>'
    : '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>';
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;max-width:600px;line-height:1.45">'
    + '<p>' + esc(hi) + '</p>' + P.map(para).join('')
    + '<p>' + sign.map(esc).join('<br>') + '</p>'
    + '<p style="color:#888;font-size:12px">This email is kept in your learner file as a record of learner support.</p></div>';
  return { subject, text, html };
}

module.exports = { phOnly, planReminders, buildEmail, lastActive, whereNow, whereText, FIRST_DAYS, SECOND_DAYS, GAP_DAYS, PORTAL };
