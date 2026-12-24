// Final hand-in date (Zeriah, 24 Dec 2026): the last day a student may hand in their work, so that
// there is time to mark, moderate and upload it before the CATHSSETA cut-off.
//
//  - Staff set enrol.handIn = {date:'YYYY-MM-DD', by, at, why} on the Student monitor, for one
//    student or a group. The student sees the date and a countdown on their portal page.
//  - Two written notices by email: one 6 weeks before the date and a final one 2 weeks before.
//    Each lists what is still outstanding and what happens if the date is missed.
//  - Never on weekends, SA public holidays or 24 December to 3 January. A notice that falls on such
//    a day goes out on the working day BEFORE it, so the student never gets less warning.
//  - A date set late: with 3 weeks or less to go only the final notice is sent (one, not two in a row).
//  - Not sent to a student who has finished everything, is paused, or whose automatic emails are off.
//  - If the date is moved (an extension), the notices count again for the new date.
//  - Every notice is kept in contactlog (kind 'handin', step 1 or 2, handIn = the date).
// Nothing closes by itself after the date: staff decide. Pure functions are tested in test/handin.test.js.

const { saDay, reminderOffReason } = require('./offdays');

const DAY = 86400000, FIRST_LEFT = 42, FINAL_LEFT = 14, SKIP_FIRST_LEFT = 21, MAX_PER_RUN = 100;
const PK = 'us335815';
const PORTAL = 'https://lwec123.github.io/wildlife-sighting-system/LWECCourses.html';
const COLLEGE = 'Limpopo Wildlife Eco College', SIGNER = 'E.Z. (Zeriah) Wessels';
const CONTACT_EMAIL = 'limpopowt@gmail.com', CONTACT_PHONE = '+27 72 929 7167';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// KEEP THE SAME AS HANDIN_MISS IN LWECCourses.html, and in step with clause 8 of the learner agreement there.
const HANDIN_MISS = 'If work is still outstanding after this date, you keep the unit standards you have finished, and you wait for the next intake with space to finish the rest. If you have a good reason, you may ask us in writing, before the date, for one short extension.';

// KEEP THE SAME AS PROGS AND NOT_71549 IN LWECCourses.html (the test checks it).
const PROG_COURSES = {
  NSG2: ['us8478', 'us8440', 'us8460'],
  NSG4: ['us335799', 'us246740', 'us335801', 'us255914', 'us335815', 'us335814', 'us335803'],
  CSG2: ['us8478c', 'us8438'],
  CSG4: ['us335802', 'us246740', 'us335801', 'us255914', 'us335803', 'us119869', 'us119877', 'us119870'],
  NVC: ['us900026'],
  DGSG4: ['us335797', 'us335799d', 'us246740d', 'us335801d', 'us255914d'],
  DGSG2: ['us335797', 'us8478d', 'us8440d', 'us8460d'],
  PH: ['us12day']
};
const NOT_71549 = ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026', 'us335799d', 'us246740d', 'us335801d', 'us255914d', 'us8478d', 'us8440d', 'us8460d', 'us12day'];
const NO_POE = ['us12day'];   // LWEC's own course: finished when every module is competent, no PoE report

function ms(t) { if (!t) return 0; if (typeof t.toMillis === 'function') return t.toMillis(); if (t instanceof Date) return t.getTime(); if (typeof t === 'object' && t._seconds != null) return t._seconds * 1000; return +t || 0; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function dayMs(iso) { return Date.parse(iso + 'T00:00:00Z'); }
function plus(iso, n) { return new Date(dayMs(iso) + n * DAY).toISOString().slice(0, 10); }
function longDate(iso) { const d = iso.split('-'); return (+d[2]) + ' ' + MON[+d[1] - 1] + ' ' + d[0]; }
function firstName(n) { const w = String(n || '').trim().split(/\s+/)[0] || ''; return w ? w[0].toUpperCase() + w.slice(1) : 'there'; }
function handInDate(e) { const d = e && e.handIn && e.handIn.date; return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : ''; }
function daysLeft(date, today) { return Math.round((dayMs(date) - dayMs(today)) / DAY); }

// Which notice (1, 2 or 0 for none) goes out today. sent = the steps already sent for this date.
function stepToday(date, today, sent) {
  const left = daysLeft(date, today);
  if (left < 0 || reminderOffReason(today)) return 0;
  // The last day off that follows today: anything due on or before it goes out now.
  let reach = today;
  while (reminderOffReason(plus(reach, 1))) reach = plus(reach, 1);
  const due = n => plus(date, -n) <= reach;
  if (due(FINAL_LEFT)) return sent.includes(2) ? 0 : 2;
  if (due(FIRST_LEFT) && left > SKIP_FIRST_LEFT) return sent.includes(1) || sent.includes(2) ? 0 : 1;
  return 0;
}

// Students with a notice due today, before checking what each still has to do.
function planHandIn(enrol, log, now) {
  const today = saDay(now);
  return (enrol || []).map(e => {
    const date = handInDate(e);
    if (!date || !e.uid || !e.email || e.active === false || e.remindOff) return null;
    const sent = (log || []).filter(l => l.uid === e.uid && l.kind === 'handin' && l.handIn === date && l.status !== 'failed').map(l => l.step);
    const step = stepToday(date, today, sent);
    return step ? { uid: e.uid, name: e.name || e.email, email: e.email, date, left: daysLeft(date, today), step, enrol: e } : null;
  }).filter(Boolean).sort((a, b) => a.left - b.left).slice(0, MAX_PER_RUN);
}

function progAllows(p, cid) { return PROG_COURSES[p] ? PROG_COURSES[p].includes(cid) : !NOT_71549.includes(cid); }
function published(courses, cid) { const d = courses[cid] || {}; return d.published !== undefined ? d.published !== false : cid === PK; }
function unitsOf(e, courses) {
  return [...new Set([PK, ...Object.keys(courses || {})])].filter(c => published(courses, c) && !(e.paused || {})[c]
    && (progAllows(e.prog, c) || (e.extra || []).some(p => PROG_COURSES[p] ? progAllows(p, c) : p === 'SAQA71549' && progAllows(p, c)))).sort();
}
function midsOf(d, cid, opt) {
  const n = Math.max(1, Math.min(40, parseInt(d.nmods, 10) || (cid === PK ? 12 : 10))), ch = d.choice && d.choice.slot && (d.choice.options || []).length ? d.choice : null;
  const out = [];
  for (let i = 1; i <= n; i++) {
    const m = 'm' + String(i).padStart(2, '0');
    if (ch && m === ch.slot && ch.all) ch.options.forEach((o, k) => out.push(m + 'abcdefghij'[k])); else out.push(ch && m === ch.slot && opt ? m + opt : m);
  }
  return out;
}
function modNo(m) { return (parseInt(m.slice(1, 3), 10) || m) + (m.length > 3 ? m[3].toUpperCase() : ''); }
function listAnd(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

/**
 * What a student still has to do, per unit standard that is not finished.
 * d = { courses, results:{'cid_uid':{passed,marks}}, progress:{'cid_uid':{mods}}, choice:{'cid_uid':{opt}},
 *       signed:{'cid_uid':true} (assessor report signed Competent), noMaterial:{'cid/mid':true} }
 * Work already handed in and waiting for the assessor is never called outstanding.
 */
function outstanding(e, d) {
  return unitsOf(e, d.courses).map(cid => {
    const k = cid + '_' + e.uid, c = d.courses[cid] || {}, r = d.results[k] || {}, passed = r.passed || {}, marks = r.marks || {}, mods = (d.progress[k] || {}).mods || {};
    if ((d.signed || {})[k]) return null;
    const mids = midsOf(c, cid, (d.choice[k] || {}).opt).filter(m => passed[m] === true || !(d.noMaterial || {})[cid + '/' + m]);
    const left = mids.filter(m => passed[m] !== true);
    const marking = left.filter(m => { const sub = ms((mods[m] || {}).submittedAt); return sub && !(marks[m] && ms(marks[m].at) >= sub); });
    const todo = left.filter(m => !marking.includes(m));
    if (!left.length && NO_POE.includes(cid)) return null;
    return { cid, code: String(c.code || 'US' + cid.replace(/^us/i, '')).replace(/^(US|SP)\s*/i, '$1 '), title: c.title || '', total: mids.length, todo, marking, poe: !NO_POE.includes(cid) };
  }).filter(Boolean);
}
function unitName(u) { return u.title && u.title.toUpperCase().replace(/\s/g, '').startsWith(u.code.replace(/\s/g, '').toUpperCase()) ? u.title : u.code + (u.title ? ': ' + u.title : ''); }
function unitLine(u) {
  const p = [];
  if (u.todo.length) p.push(u.todo.length === u.total && u.total > 1 ? 'all ' + u.total + ' modules' : 'Module' + (u.todo.length === 1 ? ' ' : 's ') + listAnd(u.todo.map(modNo)));
  if (u.poe) p.push(u.todo.length ? 'the practical tasks and forms on your to-do list' : 'your online modules are handed in; finish the practical tasks and forms on your to-do list');
  let s = unitName(u) + ': ' + p.join(', plus ');
  if (u.marking.length) s += (p.length ? '. ' : '') + 'Already handed in and with your assessor: Module' + (u.marking.length === 1 ? ' ' : 's ') + listAnd(u.marking.map(modNo));
  return s;
}

// The notice. r = a row from planHandIn, units = outstanding().
function buildNotice(r, units) {
  const final = r.step === 2, date = longDate(r.date);
  const when = r.left === 0 ? 'today' : r.left === 1 ? 'tomorrow' : r.left + ' days from today';
  const subject = (final ? 'Final notice: hand in your work by ' : 'Your final hand-in date is ') + date;
  const intro = final
    ? 'This is the final notice about your hand-in date at ' + COLLEGE + '. All your outstanding work must be handed in by ' + date + ' (' + when + ').'
    : 'Your final hand-in date at ' + COLLEGE + ' is ' + date + ' (' + when + '). Please plan your time so that all your work is handed in by then.';
  const why = 'We need the time after this date to mark and moderate your work and to submit your results.';
  const help = 'If something is in the way, please tell us now and not after the date. Reply to this email or phone us on ' + CONTACT_PHONE + ', and we will make a plan together.';
  const lines = units.map(unitLine), sign = ['Kind regards', SIGNER, COLLEGE, CONTACT_EMAIL + ' · ' + CONTACT_PHONE];
  const hi = 'Hi ' + firstName(r.name) + ',';
  const kept = 'This notice is kept in your learner file.';
  const text = [hi, intro, why, 'What we still need from you:\n' + lines.map(l => '- ' + l).join('\n'), 'What happens if you miss the date:\n' + HANDIN_MISS, 'Continue here: ' + PORTAL, help, sign.join('\n')].join('\n\n') + '\n\n(' + kept + ')';
  const p = t => '<p>' + esc(t) + '</p>';
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;max-width:600px;line-height:1.45">' + p(hi) + p(intro) + p(why)
    + '<p style="margin-bottom:4px"><b>What we still need from you</b></p><ul style="margin-top:0">' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>'
    + '<p><b>What happens if you miss the date</b><br>' + esc(HANDIN_MISS) + '</p>'
    + '<p><a href="' + PORTAL + '" style="display:inline-block;background:#1f6b3f;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none;font-weight:bold">Open the LWEC Learning Portal</a></p>'
    + p(help) + '<p>' + sign.map(esc).join('<br>') + '</p><p style="color:#888;font-size:12px">' + kept + '</p></div>';
  return { subject, text, html };
}

// Reads what outstanding() needs, only for these students.
async function loadDetail(db, enrol, courses) {
  const d = { courses, results: {}, progress: {}, choice: {}, signed: {}, noMaterial: {} };
  const cids = new Set(), keys = [];
  enrol.forEach(e => unitsOf(e, courses).forEach(c => { cids.add(c); keys.push(c + '_' + e.uid); }));
  await Promise.all([...cids].map(async c => {
    const s = await db.collection('courses/' + c + '/modules').get(), has = {};
    s.docs.forEach(x => { const m = x.data(); has[x.id] = ['guide', 'slides', 'video', 'test', 'sheet'].some(k => m[k]) || !!(m.otest && (m.otest.vers || []).length); });
    const opts = midsOf(courses[c] || {}, c).concat('abcdefghij'.split('').map(l => (((courses[c] || {}).choice || {}).slot || '') + l));
    opts.forEach(m => { if (!has[m]) d.noMaterial[c + '/' + m] = true; });
    // A "choose one" module has its material on the options, not on the module itself.
    const slot = ((courses[c] || {}).choice || {}).slot; if (slot) delete d.noMaterial[c + '/' + slot];
  }));
  await Promise.all(keys.map(async k => {
    const [r, p, c, a] = await Promise.all(['results', 'progress', 'choice', 'poeA'].map(x => db.doc(x + '/' + k).get()));
    if (r.exists) d.results[k] = r.data(); if (p.exists) d.progress[k] = p.data(); if (c.exists) d.choice[k] = c.data();
    const rep = a.exists && (a.data().f || {}).rep; if (rep && rep.sig && (rep.v || {}).outcome === 'Competent') d.signed[k] = true;
  }));
  return d;
}

// Daily job: sends today's notices. send(row, mail) emails and logs one. Returns the uids it handled.
async function runHandIn(db, now, send) {
  if (reminderOffReason(saDay(now))) return [];
  const [en, lg] = await Promise.all([db.collection('enrol').where('cid', '==', PK).get(), db.collection('contactlog').where('kind', '==', 'handin').get()]);
  const plan = planHandIn(en.docs.map(x => x.data()), lg.docs.map(x => x.data()), now);
  if (!plan.length) return [];
  const courses = Object.fromEntries((await db.collection('courses').get()).docs.map(x => [x.id, x.data()]));
  const d = await loadDetail(db, plan.map(r => r.enrol), courses), done = [];
  for (const r of plan) {
    const units = outstanding(r.enrol, d); if (!units.length) continue;   // finished: no notice
    await send(r, buildNotice(r, units)); done.push(r.uid);
  }
  return done;
}

// For the daily summary: dates in the next 2 weeks, or passed in the last 30 days, with work outstanding.
async function handInDigest(db, enrol, courses, now) {
  const today = saDay(now);
  const near = enrol.filter(e => { const x = handInDate(e); if (!x || e.active === false) return false; const l = daysLeft(x, today); return l <= FINAL_LEFT && l >= -30; });
  if (!near.length) return [];
  const d = await loadDetail(db, near, courses);
  return near.map(e => { const u = outstanding(e, d); return { uid: e.uid, name: e.name || e.email, date: handInDate(e), left: daysLeft(handInDate(e), today), units: u.length, todo: u.reduce((n, x) => n + x.todo.length, 0), off: !!e.remindOff }; })
    .filter(r => r.units).sort((a, b) => a.left - b.left);
}

module.exports = { HANDIN_MISS, PROG_COURSES, NOT_71549, FIRST_LEFT, FINAL_LEFT, stepToday, planHandIn, outstanding, buildNotice, runHandIn, handInDigest, longDate, daysLeft };
