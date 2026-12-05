// Cloud Function bodies for the "To sign" queue (see signqueue.js).
const Q = require('./signqueue');

async function loadQueueData(db, getEmail) {
  const [users, mentors, entries, weekly] = await Promise.all([
    db.collection('users').select('name', 'email', 'role', 'mentor').get(),
    db.collection('mentors').get(),
    db.collection('entries').where('signed', '==', null).select('uid', 'kind', 'date', 'cat', 'species', 'area', 'loc', 'mentor', 'signed', 'createdAt').get(),
    db.collection('weekly').where('mentorSigned', '==', null).select('uid', 'student', 'weekStart', 'weekEnd', 'count', 'mentorSigned', 'createdAt').get()
  ]);
  const u = {}; users.docs.forEach(d => { u[d.id] = d.data(); });
  const ms = [];
  for (const d of mentors.docs) {
    const m = d.data(), p = u[d.id] || {};
    let email = p.email || m.email || '';
    if (!email && getEmail) { try { email = await getEmail(d.id); } catch (e) { /* no email */ } }
    ms.push({ uid: d.id, name: p.name || m.name || '', email });
  }
  const mentorIds = new Set(ms.map(m => m.uid));
  return {
    students: Object.entries(u).filter(([id, x]) => !mentorIds.has(id) && x.role !== 'mentor').map(([id, x]) => ({ uid: id, name: x.name || '', email: x.email || '', mentor: x.mentor || '' })),
    mentors: ms,
    entries: entries.docs.map(d => Object.assign({ id: d.id }, d.data())),
    weekly: weekly.docs.map(d => Object.assign({ id: d.id }, d.data()))
  };
}

// send(to, mail) sends one email. Returns what was done (for the log and tests).
async function runMentorMail(db, now, send, getEmail) {
  const data = await loadQueueData(db, getEmail);
  const queues = Q.buildQueues(data, now);
  const st = {};
  (await db.collection('mentormail').get()).docs.forEach(d => { st[d.id] = d.data(); });
  const plan = Q.planMail(queues, st, now);
  const done = [];
  for (const p of plan) {
    const mail = Q.mailFor(p);
    try {
      await send(p.mentor.email, mail);
      await db.doc('mentormail/' + p.mentor.uid).set({ lastAt: new Date(now), ids: p.items.map(i => i.type + ':' + i.id), count: p.items.length, reason: p.reason });
      done.push({ uid: p.mentor.uid, n: p.items.length, reason: p.reason });
    } catch (e) { console.error('mentor mail failed', p.mentor.uid, e.message); }
  }
  return { mentors: Object.keys(queues.mentors).length, waiting: queues.all.length, unmatched: queues.unmatched.length, sent: done };
}

module.exports = { loadQueueData, runMentorMail };
