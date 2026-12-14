// "To sign" queue: Field Logbook entries and weekly sightings summaries that wait for a mentor.
//
// Students type their mentor's name (users/<uid>.mentor, and on each logbook entry). This file
// matches that name to a staff account (mentors + users), so each mentor sees and is emailed only
// about their own students. Items whose mentor name matches nobody go to the college (daily email).
// The SAME code runs in the Field Logbook, on Field records and in the Cloud Functions
// (mentorSignReminders, dailySummary). Pure functions only: no Firestore here.
(function (api) {
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LWECSignQueue = api;
})((function () {
  const DAY = 86400000;
  const REMIND_DAYS = 3;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  function ms(t) { if (!t) return 0; if (typeof t.toMillis === 'function') return t.toMillis(); if (t instanceof Date) return t.getTime(); if (typeof t === 'object' && t._seconds != null) return t._seconds * 1000; if (typeof t === 'object' && t.seconds != null) return t.seconds * 1000; const n = typeof t === 'string' ? Date.parse(t) : +t; return isFinite(n) ? n : 0; }

  // mentors: [{uid, name}] -> uid or null. Exact name first; else a unique mentor whose name starts
  // with, or contains, what the student typed (e.g. "Johan" -> "Johan Botha").
  // Students who have no mentor yet type "none", "n/a", "-" or similar (Zeriah, 14 Dec 2026): that is not a
  // name that failed to match, it means no mentor was chosen. Such items go to the college as "No mentor chosen".
  const NONE = ['none', 'no', 'nobody', 'no one', 'noone', 'no mentor', 'n a', 'na', 'nil', 'null', 'geen', 'nee', 'not yet', 'unknown', 'not sure', 'tbc', 'tba', 'self', 'myself', 'x'];
  function noMentor(text) { const t = norm(text); return !t || NONE.includes(t); }
  function matchMentor(text, mentors) {
    const t = norm(text); if (!t || NONE.includes(t)) return null;
    const list = (mentors || []).filter(m => norm(m.name));
    const exact = list.filter(m => norm(m.name) === t);
    if (exact.length === 1) return exact[0].uid;
    if (exact.length > 1) return null;
    const words = t.split(' ');
    const part = list.filter(m => { const n = norm(m.name).split(' '); return words.every(w => n.includes(w)); });
    return part.length === 1 ? part[0].uid : null;
  }
  function entryLabel(e) {
    if (e.kind === 'enc') return 'Encounter: ' + (e.cat && e.cat.indexOf('General') !== 0 ? e.cat + ' · ' : '') + (e.species || '');
    if (e.kind === 'walk') return 'Trail walk' + (e.area ? ': ' + e.area : '');
    if (e.kind === 'day') return 'Field day' + (e.loc ? ': ' + e.loc : '');
    return 'Logbook entry';
  }
  /**
   * data = { students:[{uid,name,email,mentor}], mentors:[{uid,name,email}],
   *          entries:[{id,uid,kind,date,cat,species,area,loc,mentor,signed,createdAt}],
   *          weekly:[{id,uid,student,weekStart,weekEnd,count,mentorSigned,createdAt}] }
   * Returns { mentors: {uid:{uid,name,email,items:[...]}}, unmatched:[...], none:[...], all:[...] }, items oldest first.
   * unmatched = a mentor name was typed but matches no staff account; none = no mentor chosen (blank or "none").
   */
  function buildQueues(data, now) {
    const students = {}; (data.students || []).forEach(s => { students[s.uid] = s; });
    const mentors = {}; (data.mentors || []).forEach(m => { mentors[m.uid] = Object.assign({ items: [] }, m); });
    const mlist = Object.values(mentors);
    const unmatched = [], none = [], all = [];
    const place = (it, mentorText) => {
      it.mentorText = mentorText || '';
      const uid = matchMentor(mentorText, mlist);
      it.mentorUid = uid;
      all.push(it);
      if (uid) mentors[uid].items.push(it); else if (noMentor(mentorText)) none.push(it); else unmatched.push(it);
    };
    (data.entries || []).filter(e => !e.signed && e.uid && students[e.uid]).forEach(e => {
      const s = students[e.uid];
      const since = ms(e.createdAt) || ms(e.date);
      place({ type: 'entry', id: e.id, studentUid: e.uid, student: s.name || s.email || 'Student', what: entryLabel(e), date: e.date || '', since, days: Math.max(0, Math.floor((now - since) / DAY)) }, noMentor(e.mentor) ? s.mentor : e.mentor);   // an entry with "none" uses the profile's mentor
    });
    (data.weekly || []).filter(w => !w.mentorSigned && w.uid).forEach(w => {
      const s = students[w.uid] || { name: w.student };
      const since = ms(w.createdAt) || ms(w.weekEnd) + DAY;
      place({ type: 'week', id: w.id, studentUid: w.uid, student: s.name || w.student || 'Student', what: 'Weekly sightings summary ' + (w.weekStart || '') + ' to ' + (w.weekEnd || '') + ' (' + (w.count || 0) + ' sightings)', date: w.weekEnd || '', since, days: Math.max(0, Math.floor((now - since) / DAY)) }, s.mentor);
    });
    const old = (a, b) => a.since - b.since;
    Object.values(mentors).forEach(m => m.items.sort(old)); unmatched.sort(old); none.sort(old); all.sort(old);
    return { mentors, unmatched, none, all };
  }
  // Which mentors to email now. state = { mentorUid: { lastAt, ids:[...] } } from the last emails.
  // Email when something new is waiting, or as a reminder when something waits REMIND_DAYS+ days
  // and the last email is REMIND_DAYS+ days old.
  function planMail(queues, state, now) {
    state = state || {};
    const out = [];
    Object.values(queues.mentors).forEach(m => {
      if (!m.items.length || !m.email) return;
      const st = state[m.uid] || { lastAt: 0, ids: [] };
      const seen = new Set(st.ids || []);
      const fresh = m.items.filter(i => !seen.has(i.type + ':' + i.id));
      const oldest = m.items[0].days;
      if (fresh.length) out.push({ mentor: m, items: m.items, fresh: fresh.length, reason: 'new' });
      else if (oldest >= REMIND_DAYS && now - ms(st.lastAt) >= REMIND_DAYS * DAY) out.push({ mentor: m, items: m.items, fresh: 0, reason: 'reminder' });
    });
    return out;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = 'https://lwec123.github.io/wildlife-sighting-system/';
  function mailFor(p) {
    const m = p.mentor, n = p.items.length, first = String(m.name || '').split(' ')[0] || 'there';
    const ent = p.items.filter(i => i.type === 'entry'), wk = p.items.filter(i => i.type === 'week');
    const subject = (p.reason === 'reminder' ? 'Reminder: ' : '') + n + ' student record' + (n === 1 ? '' : 's') + ' waiting for your signature';
    const li = a => '<ul style="margin:4px 0 12px 18px;padding:0">' + a.map(i => '<li>' + esc(i.student) + ' · ' + esc(i.what) + (i.date ? ' · ' + esc(i.date) : '') + (i.days >= REMIND_DAYS ? ' · <b>waiting ' + i.days + ' days</b>' : '') + '</li>').join('') + '</ul>';
    let h = '<p>Hello ' + esc(first) + ',</p><p>' + (p.reason === 'reminder' ? 'A friendly reminder: these' : 'These') + ' records from your students are waiting for you to check and sign. Signed records go into the students\' Portfolio of Evidence.</p>';
    if (ent.length) h += '<p style="margin:0 0 2px"><b>📒 Field Logbook entries (' + ent.length + ')</b>: <a href="' + BASE + 'LWECFieldLogbook.html">open the Field Logbook</a> › <b>Students</b> › <b>To sign</b>.</p>' + li(ent.slice(0, 30));
    if (wk.length) h += '<p style="margin:0 0 2px"><b>📅 Weekly sightings summaries (' + wk.length + ')</b>: <a href="' + BASE + 'LWECFieldRecords.html#weekly">open Field records</a> › <b>Weekly</b>.</p>' + li(wk.slice(0, 30));
    if (n > 60) h += '<p>…and more in the Field Logbook.</p>';
    h += '<p>Thank you.<br>Limpopo Wildlife Eco College</p>';
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:640px">' + h + '</div>';
    const text = html.replace(/<li>/g, '\n- ').replace(/<br>/g, '\n').replace(/<\/(p|ul)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();
    return { subject, html, text };
  }
  return { REMIND_DAYS, norm, ms, noMentor, matchMentor, entryLabel, buildQueues, planMail, mailFor };
})());
