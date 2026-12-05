// Cloud Function body for weeklySightings: makes the weekly sightings summaries for every student
// (see weekly.js). Creates missing summaries and refreshes ones a mentor has not signed yet.
// It reads sightings WITHOUT photos (select), and never changes a signed summary.
const W = require('./weekly');

async function runWeekly(db, now) {
  const today = W.todaySA(now);
  const snap = await db.collection('sightings')
    .select('uid', 'student', 'date', 'time', 'species', 'scientific', 'group', 'track', 'logEntry').get();
  const by = {};
  snap.docs.forEach(d => { const s = d.data(); if (s.uid) (by[s.uid] = by[s.uid] || []).push(s); });
  let made = 0, updated = 0;
  for (const uid of Object.keys(by)) {
    const entries = {};
    const ids = [...new Set(by[uid].map(s => s.logEntry).filter(Boolean))];
    for (const id of ids) { try { const e = await db.doc('entries/' + id).get(); if (e.exists) entries[id] = { signed: e.get('signed') || null }; } catch (e) { /* skip */ } }
    for (const w of W.buildWeeks(by[uid], entries, today)) {
      const ref = db.doc('weekly/' + uid + '_' + w.weekStart);
      const cur = await ref.get();
      if (!cur.exists) { await ref.set(Object.assign({}, w, { mentorNote: '', mentorSigned: null, createdBy: 'auto', createdAt: new Date() })); made++; }
      else if (!cur.get('mentorSigned') && W.changed(cur.data(), w)) { await ref.update(Object.assign({}, w, { updatedAt: new Date() })); updated++; }
    }
  }
  return { students: Object.keys(by).length, made, updated };
}

// For the daily email: sightings of the last 24 hours and summaries waiting for a mentor.
async function loadSightingsForDaily(db, now) {
  const from = new Date(now - 8 * 86400000 + 2 * 3600000).toISOString().slice(0, 10);
  const [s, w] = await Promise.all([
    db.collection('sightings').where('date', '>=', from).select('uid', 'student', 'date', 'species', 'uploadedAt').get(),
    db.collection('weekly').where('mentorSigned', '==', null).select('uid', 'student', 'weekStart', 'count').get()
  ]);
  return { sightings: s.docs.map(d => d.data()), weeklyOpen: w.docs.map(d => d.data()) };
}

module.exports = { runWeekly, loadSightingsForDaily };
