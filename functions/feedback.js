// Student suggestions and corrections (feedback/<id>): status labels shared by the pages, the
// student's reply email and the daily summary. Pure functions (UMD), tested in test/feedback.test.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LWECFeedback = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 86400000, OVERDUE_DAYS = 3;
  const STATUS = {
    open: 'Waiting for staff',
    thanks: '👍 Thank you, noted',
    willdo: '🛠️ We will do it',
    done: '✅ Done',
    notnow: '⏸️ Not now'
  };
  const ANSWERS = ['thanks', 'willdo', 'done', 'notnow'];
  const KIND = { species: 'Species correction', idea: 'Idea', problem: 'Something does not work' };
  const RECORDS = 'https://lwec123.github.io/wildlife-sighting-system/LWECFieldRecords.html#ideas';
  function ms(t) { if (!t) return 0; if (typeof t.toMillis === 'function') return t.toMillis(); if (t instanceof Date) return t.getTime(); if (typeof t === 'object' && t._seconds != null) return t._seconds * 1000; return +t || 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  // Open suggestions for the daily summary: only new (last 24 h) and overdue (3+ days) ones matter.
  function digest(list, now) {
    const open = (list || []).filter(x => (x.status || 'open') === 'open').map(x => ({ at: ms(x.at) })).sort((a, b) => a.at - b.at);
    const fresh = open.filter(x => now - x.at < DAY).length;
    const overdue = open.filter(x => now - x.at >= OVERDUE_DAYS * DAY);
    return { open: open.length, fresh, overdue: overdue.length, oldest: open.length ? Math.floor((now - open[0].at) / DAY) : 0, show: fresh > 0 || overdue.length > 0 };
  }
  // Should the student get an email for this change? Only when staff gave (or changed) an answer.
  function replyChanged(before, after) {
    if (!after || ANSWERS.indexOf(after.status) < 0 || !after.answer) return false;
    return !before || before.status !== after.status || before.answer !== after.answer;
  }
  function replyEmail(f, studentName) {
    const st = STATUS[f.status] || f.status;
    const first = String(studentName || f.name || '').trim().split(/\s+/)[0] || 'there';
    const subject = 'Your suggestion: ' + st.replace(/^\S+\s/, '');
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:600px">'
      + '<p>Hi ' + esc(first) + ',</p>'
      + '<p>Thank you for your suggestion' + (f.about ? ' about <b>' + esc(f.about) + '</b>' : '') + '. Our answer: <b>' + esc(st) + '</b></p>'
      + '<p style="background:#f1f8f2;padding:10px;border-radius:8px;white-space:pre-wrap">' + esc(f.answer) + (f.answeredBy ? '<br><span style="color:#666">— ' + esc(f.answeredBy) + '</span>' : '') + '</p>'
      + '<p style="color:#666">You wrote (' + esc(KIND[f.kind] || 'Suggestion') + '):</p><p style="color:#666;white-space:pre-wrap">' + esc(f.text) + '</p>'
      + '<p>All your suggestions and our answers: <a href="' + RECORDS + '">Field records › Suggestions</a>.</p>'
      + '<p>Limpopo Wildlife Eco College</p></div>';
    const text = 'Hi ' + first + ',\n\nThank you for your suggestion' + (f.about ? ' about ' + f.about : '') + '. Our answer: ' + st + '\n\n' + f.answer
      + (f.answeredBy ? '\n— ' + f.answeredBy : '') + '\n\nYou wrote: ' + f.text + '\n\nAll your suggestions and our answers: ' + RECORDS + '\n\nLimpopo Wildlife Eco College';
    return { subject, html, text };
  }
  return { STATUS, ANSWERS, KIND, OVERDUE_DAYS, RECORDS, digest, replyChanged, replyEmail, ms };
}));
