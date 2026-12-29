// Cloud Functions for the LWEC Learning Portal (Firebase project lwec-field-logbook).
//
//  premarkOnHandIn  runs when a student hands in a module test (progress/<cid>_<uid> changes)
//  workSuggestOnUpload, workSuggest   suggestions on gap answers and uploads for the "Work to check" page (worksug.js)
//  premarkNow       the staff button "Run AI pre-mark again" on the Marking page
//  dailySummary     07:00 every day: summary email + Student monitor spreadsheet (daily.js)
//  monitorReports   lets the college computer download the saved spreadsheets (key-protected)
//  modFeedbackOnResult  when a module is marked Competent: AI draft of the assessor's module
//                   feedback in modfb/ (staff only), for the assessor to edit and sign (modfb.js)
//  modFeedbackDraft the staff buttons "Draft with AI again" and "Draft all missing" (backfill)
//  practicalFeedbackDraft  "Improve the draft with AI" on the observed practical sheet (prac.js)
//  helpChat         the student help chat on the portal and the college website (help.js)
//                   + the daily website health check inside dailySummary (health.js)
//
// Both write SUGGESTED marks to premarks/<cid>_<uid>_<mid> (staff only) and email the
// assessor. The assessor's own decision on the Marking page is the only result that counts.
//
// Secrets (set once, see docs/AI-premarking-setup.md):
//   ANTHROPIC_API_KEY    the Claude API key
//   GMAIL_APP_PASSWORD   a Google "app password" for the notification sender address
//   CALLMEBOT_KEY        CallMeBot WhatsApp key (free, sends only to the assessor's own number)
//   WHATSAPP_TO          the assessor's WhatsApp number, e.g. 2782...

const { onDocumentWritten, onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { setGlobalOptions } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const Anthropic = require('@anthropic-ai/sdk');
const sharp = require('sharp');
const nodemailer = require('nodemailer');
const { premark, newHandIns, callClaudeReal, onlineParts } = require('./premark');

// Must match the Firestore database location (checked when deploying) and REGION in LWECCourses.html.
const REGION = 'africa-south1';   // Johannesburg, same as the Firestore database
const NOTIFY_FROM = 'limpopowt@gmail.com';
const NOTIFY_TO = 'limpopowt@gmail.com';
const PORTAL = 'https://lwec123.github.io/wildlife-sighting-system/LWECCourses.html#marking';

const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
const GMAIL_APP_PASSWORD = defineSecret('GMAIL_APP_PASSWORD');
const CALLMEBOT_KEY = defineSecret('CALLMEBOT_KEY');
const WHATSAPP_TO = defineSecret('WHATSAPP_TO');

setGlobalOptions({ region: REGION, maxInstances: 3 });
initializeApp();
const db = getFirestore();
const bucket = getStorage().bucket();

function deps() {
  // Local test only (Firebase emulator): a stand-in for Claude, so tests cost nothing.
  if (process.env.FUNCTIONS_EMULATOR === 'true' && process.env.PREMARK_FAKE === '1') {
    return { db, bucket, sharp, now: () => FieldValue.serverTimestamp(), callClaude: require('./test/fake-claude') };
  }
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 8 * 60 * 1000 });
  return { db, bucket, sharp, now: () => FieldValue.serverTimestamp(), callClaude: (memo, work) => callClaudeReal(client, memo, work) };
}

const OPTS = { secrets: [ANTHROPIC_API_KEY, GMAIL_APP_PASSWORD, CALLMEBOT_KEY, WHATSAPP_TO], timeoutSeconds: 540, memory: '1GiB' };

// ---------- email to the assessor, one per pre-marked hand-in ----------
const SUBJECT = {
  done: 'Pre-mark ready to check',
  'no-consent': 'Test handed in: please mark it yourself (no pre-mark consent)',
  'no-memo': 'Test handed in: please mark it yourself (no memo uploaded for pre-marking)',
  'nothing-to-read': 'Test handed in: please check it yourself (nothing the pre-mark could read)',
  error: 'Test handed in: pre-mark failed, please mark it yourself'
};
function escH(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function notify(cid, uid, mid) {
  const pass = GMAIL_APP_PASSWORD.value();
  if (!pass || pass === 'none') return;
  const ref = db.doc('premarks/' + cid + '_' + uid + '_' + mid);
  const p = (await ref.get()).data() || {};
  if (!SUBJECT[p.status] || p.mailedFor === p.forSub + ':' + p.status) return;
  const [en, us, mod] = await Promise.all([db.doc('enrol/us335815_' + uid).get(), db.doc('courses/' + cid).get(), db.doc('courses/' + cid + '/modules/' + mid).get()]);
  const name = (en.data() || {}).name || (en.data() || {}).email || 'A student';
  const code = (us.data() || {}).code || cid.toUpperCase();
  const mt = (mod.data() || {}).title;
  const modName = 'Module ' + (parseInt(mid.slice(1, 3), 10) || mid) + mid.slice(3).toUpperCase() + (mt ? ': ' + mt : '');
  const r = p.result || {};
  let body = '<p><b>' + escH(name) + '</b> handed in <b>' + escH(code + ' · ' + modName) + '</b>.</p>';
  const REC = { C: 'Competent', NYC: 'Not yet competent', UNSURE: 'unsure, check carefully' };
  let parts = null;
  if (p.status === 'done') {
    const pm = ((((await db.doc('progress/' + cid + '_' + uid).get()).data() || {}).mods) || {})[mid] || {};
    if (pm.testAtt) { try { parts = await onlineParts(db, cid, uid, mid, pm.testAtt, r); } catch (e) { console.error('parts', e.message); } }
  }
  if (p.status === 'done' && parts) {
    body += '<p>Multiple choice <b>' + parts.mc.s + ' / ' + parts.mc.max + ' (' + parts.mc.pct + '%)</b> · written (pre-mark) <b>' + parts.wr.s + ' / ' + parts.wr.max + ' (' + parts.wr.pct + '%)</b> · pass mark ' + parts.pass + '% in each part.</p>'
      + '<p>Suggested result: <b>' + REC[parts.outcome] + '</b>' + (parts.redo.length ? ' (redo the ' + parts.redo.join(' and ') + ' part)' : '') + (r.recommendation === 'UNSURE' ? '. The pre-mark was unsure about the written answers: check them.' : '') + '</p>'
      + (r.notes ? '<p>Check: ' + escH(r.notes) + '</p>' : '')
      + '<p>Nothing counts until you confirm it. Open the test below and click <b>Confirm the pre-mark</b>, or change anything first.</p>';
  } else if (p.status === 'done') {
    body += '<p>Pre-mark suggestion: <b>' + r.total + ' / ' + r.max_total + ' (' + r.percent + '%)</b>, recommendation <b>' + escH(REC[r.recommendation] || r.recommendation) + '</b>.</p>'
      + (r.notes ? '<p>Check: ' + escH(r.notes) + '</p>' : '')
      + ((p.warnings || []).length ? '<p>' + p.warnings.map(escH).join('<br>') + '</p>' : '')
      + '<p>Nothing counts until you confirm it. Open the test below and click <b>Confirm the pre-mark</b>, or change anything first.</p>';
  } else if (p.status === 'error') body += '<p>It could not be pre-marked (' + escH(p.error) + '). Please mark it yourself.</p>';
  else if (p.status === 'no-consent') body += '<p>The student has not agreed to pre-marking, so it was not pre-marked. Please mark it yourself.</p>';
  else if (p.status === 'no-memo') body += '<p>There is no pre-marking memo for this module yet. Upload it on the Marking page (Memos for pre-marking), then click "Run pre-mark" on the student\'s test.</p>';
  else body += '<p>' + ((p.warnings || []).map(escH).join('<br>') || 'The pre-mark found no file it could read.') + '</p>';
  body += '<p><a href="' + PORTAL + '-' + cid + '-' + uid + '-' + mid + '">' + (p.status === 'done' ? 'Open this test and confirm' : 'Open the Marking page') + '</a></p><p style="color:#888;font-size:12px">LWEC Learning Portal · this email has no marks for the student; only your confirmed decision counts.</p>';
  const tr = nodemailer.createTransport({ service: 'gmail', auth: { user: NOTIFY_FROM, pass: pass.replace(/\s+/g, '') } });
  try {
    await tr.sendMail({ from: 'LWEC Learning Portal <' + NOTIFY_FROM + '>', to: NOTIFY_TO, subject: SUBJECT[p.status] + ': ' + name + ', ' + code + ' ' + modName.split(':')[0], html: body });
    await ref.update({ mailedFor: p.forSub + ':' + p.status });
  } catch (e) { console.error('email failed', e.message); }
}

// ---------- WhatsApp alert to the assessor (CallMeBot), one per pre-marked hand-in ----------
// No student names or ids go to WhatsApp (POPIA): only the course, module and the Marking link.
const { sendWhatsApp } = require('./whatsapp');
async function whatsappAlert(cid, uid, mid) {
  const ref = db.doc('premarks/' + cid + '_' + uid + '_' + mid);
  const p = (await ref.get()).data() || {};
  if (!SUBJECT[p.status] || p.waFor === p.forSub + ':' + p.status) return;
  const code = ((await db.doc('courses/' + cid).get()).data() || {}).code || cid.toUpperCase();
  const mod = 'Module ' + (parseInt(mid.slice(1, 3), 10) || mid) + mid.slice(3).toUpperCase();
  const text = (p.status === 'done' ? 'LWEC: a test is waiting for your Confirm (' : 'LWEC: a test needs you to mark it yourself (') + code + ' ' + mod + '). Open the Marking page: ' + PORTAL;
  try {
    const r = await sendWhatsApp(CALLMEBOT_KEY.value(), WHATSAPP_TO.value(), text);
    if (r.ok) await ref.update({ waFor: p.forSub + ':' + p.status }); else console.error('whatsapp failed', r.reply);
  } catch (e) { console.error('whatsapp failed', e.message); }
}

// ---------- triggers ----------
exports.premarkOnHandIn = onDocumentWritten(Object.assign({ document: 'progress/{key}' }, OPTS), async ev => {
  const before = ev.data && ev.data.before && ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data && ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  if (!after || !after.cid || !after.uid) return;
  if (ev.params.key !== after.cid + '_' + after.uid) return;
  for (const mid of newHandIns(before, after)) {
    if (!/^m\d\d[a-j]?$/.test(mid)) continue;
    const r = await premark(deps(), after.cid, after.uid, mid);
    if (r.status !== 'skipped' && r.status !== 'not-handed-in' && r.status !== 'not-needed') {
      await notify(after.cid, after.uid, mid);
      await whatsappAlert(after.cid, after.uid, mid);
    }
  }
  // Gap plan answers handed in: prepare the assessor's suggestions (worksug.js). A failure here never matters
  // to the test: the assessor's screen asks again when it is opened.
  // One page can hand in many outcomes at once: four at a time.
  const tags = worksug.newGaps(before, after);
  for (let i = 0; i < tags.length; i += 4) await Promise.all(tags.slice(i, i + 4).map(tag =>
    worksug.suggestGap(wsDeps(), after.cid, after.uid, tag, { auto: true }).catch(e => console.error('gap suggestion', e.message))));
});

// ---------- "Work to check": suggestions on gap answers and uploads (worksug.js) ----------
const worksug = require('./worksug');
function wsDeps() {
  const base = { db, bucket, sharp, now: () => FieldValue.serverTimestamp() };
  // Local test only (Firebase emulator): a stand-in for Claude.
  if (process.env.FUNCTIONS_EMULATOR === 'true' && process.env.WORKSUG_FAKE === '1') return Object.assign(base, { ask: require('./test/fake-worksug') });
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 4 * 60 * 1000, maxRetries: 1 });
  return Object.assign(base, { ask: (system, schema, content) => worksug.askReal(client, system, schema, content) });
}
const WS_OPTS = { secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 300, memory: '1GiB' };
exports.workSuggestOnUpload = onDocumentCreated(Object.assign({ document: 'evidence/{id}' }, WS_OPTS), async ev => {
  const e = ev.data && ev.data.data();
  if (worksug.autoFile(e)) await worksug.checkUpload(wsDeps(), ev.params.id, e);
});
// The assessor's screen: {cid, uid, tag} for a gap, {id} for an uploaded file. go: true = the assessor asked for
// a file that is not read by itself; force: true = look again; fact = something the assessor knows and the work does
// not show, after which everything is written again. Staff of that course only, never for their own work.
exports.workSuggest = onCall(WS_OPTS, async req => {
  const { cid, uid, tag, id, go, force, fact } = req.data || {}, me = req.auth && req.auth.uid, no = () => new HttpsError('permission-denied', 'Staff only.');
  if (!me) throw no();
  const add = typeof fact === 'string' ? fact.replace(/\s+/g, ' ').trim().slice(0, 500) : undefined;   // '' takes the fact away again
  const opts = { go: go === true, force: force === true || add !== undefined, fact: add };
  if (id) {
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) throw new HttpsError('invalid-argument', 'Bad file.');
    const e = (await db.doc('evidence/' + id).get()).data() || {};
    if (e.uid === me || !(await staffFor(me, e.cid || ''))) throw no();
    return worksug.forScreen(await worksug.suggestFile(wsDeps(), id, opts));
  }
  if (!/^[a-z0-9]+$/.test(cid || '') || !/^[A-Za-z0-9]+$/.test(uid || '') || typeof tag !== 'string' || !tag || tag.length > 60) throw new HttpsError('invalid-argument', 'Bad gap.');
  if (uid === me || !(await staffFor(me, cid))) throw no();
  return worksug.forScreen(await worksug.suggestGap(wsDeps(), cid, uid, tag, opts));
});

// ---------- module feedback drafts (modfb.js) ----------
const modfb = require('./modfb');
function fbDeps() {
  // Local test only (Firebase emulator): a stand-in for Claude.
  if (process.env.FUNCTIONS_EMULATOR === 'true' && process.env.MODFB_FAKE === '1') {
    return { db, now: () => FieldValue.serverTimestamp(), callClaude: async input => ({ model: 'fake', result: { good: 'You explained the savanna food web clearly (' + (input.match(/Module \d+/) || [''])[0] + ').', develop: 'Keep working on naming grasses.', next: 'Revise grasses before the final assessment and log a guided walk.' } }) };
  }
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 5 * 60 * 1000 });
  return { db, now: () => FieldValue.serverTimestamp(), callClaude: input => modfb.callClaudeFb(client, input) };
}
const FB_OPTS = { secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 540, memory: '512MiB' };
exports.modFeedbackOnResult = onDocumentWritten(Object.assign({ document: 'results/{key}' }, FB_OPTS), async ev => {
  const before = ev.data && ev.data.before && ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data && ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  if (!after) return;
  const [cid, uid] = [after.cid || ev.params.key.split('_')[0], after.uid || ev.params.key.split('_')[1]];
  if (!cid || !uid || ev.params.key !== cid + '_' + uid) return;
  for (const mid of modfb.newlyDone(before, after)) await modfb.draftOne(fbDeps(), cid, uid, mid);
});
exports.modFeedbackDraft = onCall(FB_OPTS, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid, (req.data || {}).all ? '' : (req.data || {}).cid))) throw new HttpsError('permission-denied', 'Staff only.');
  const { cid, uid, mid, all } = req.data || {};
  if (all) return modfb.draftMissing(fbDeps());
  if (!/^[a-z0-9]+$/.test(cid || '') || !/^[A-Za-z0-9]+$/.test(uid || '') || !/^m\d\d[a-j]?$/.test(mid || '')) throw new HttpsError('invalid-argument', 'Bad module.');
  return modfb.draftOne(fbDeps(), cid, uid, mid, { force: true });
});

// The learner's questions on the module feedback: the AI drafts the assessor's written answer (nothing stored).
exports.ackReplyDraft = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 180, memory: '512MiB' }, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid, (req.data || {}).cid))) throw new HttpsError('permission-denied', 'Staff only.');
  const { cid, uid, mid } = req.data || {};
  if (!/^[a-z0-9]+$/.test(cid || '') || !/^[A-Za-z0-9]+$/.test(uid || '') || !/^m\d\d[a-j]?$/.test(mid || '')) throw new HttpsError('invalid-argument', 'Bad module.');
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 170 * 1000 });
  try { return await modfb.ackReplyDraft(client, db, cid, uid, mid); } catch (e) { throw new HttpsError('internal', e.message); }
});

// Observed practical: the AI turns the assessor's ticks into a feedback draft (nothing stored; see prac.js).
const prac = require('./prac');
exports.practicalFeedbackDraft = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 180, memory: '512MiB' }, async req => {
  if (!req.auth || !(await isFullMentor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  const d = req.data || {};
  if (!/^US\d+[A-Z]?$/.test(d.code || '') || (!Array.isArray(d.good) && !Array.isArray(d.dev))) throw new HttpsError('invalid-argument', 'Bad sheet.');
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 150 * 1000, maxRetries: 1 });
  return prac.draftPractical(client, d);
});

// Learner induction: the AI drafts the facilitator's answers to the learner's questions (nothing stored; see induct.js).
const induct = require('./induct');
exports.inductAnswerDraft = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 120, memory: '512MiB' }, async req => {
  if (!req.auth || !(await isFullMentor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  const d = req.data || {};
  if (induct.noQuestions(d.q)) throw new HttpsError('invalid-argument', 'No questions.');
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 100 * 1000, maxRetries: 1 });
  return induct.draftInductAnswer(client, d);
});

// Assessor report: the AI looks at the learner's record and suggests comments for the dropdowns
// (nothing stored; see repcomments.js).
const repc = require('./repcomments');
exports.repCommentSuggest = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 180, memory: '512MiB' }, async req => {
  if (!req.auth || !(await isFullMentor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  const d = req.data || {};
  if (!Array.isArray(d.rows) || !d.rows.length) throw new HttpsError('invalid-argument', 'No evidence rows.');
  if (process.env.FUNCTIONS_EMULATOR === 'true' && process.env.REPC_FAKE === '1') return require('./test/fake-repc')(d);
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 170 * 1000, maxRetries: 1 });
  try { return await repc.suggestRepComments(client, d); } catch (e) { throw new HttpsError('internal', e.message); }
});

async function isFullMentor(uid) {
  const m = await db.doc('mentors/' + uid).get();
  return m.exists && (m.data().level || 'full') === 'full';
}
// Staff course scope (20 Dec 2026): a staff record with a 'scope' list (e.g. Johann Roos: ['us12day']) may use the
// helpers only for those courses, and never the ones that work across all students (reminders, free courses, "draft
// all"). cid omitted = needs full staff. Same limit as the database rules (rules-live/scope-firestore.part).
async function staffFor(uid, cid) {
  const m = await db.doc('mentors/' + uid).get();
  if (!m.exists || (m.data().level || 'full') !== 'full') return false;
  const scope = m.data().scope;
  if (!Array.isArray(scope)) return true;
  return !!cid && scope.includes(cid);
}

exports.premarkNow = onCall(OPTS, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid, (req.data || {}).cid))) throw new HttpsError('permission-denied', 'Staff only.');
  const { cid, uid, mid } = req.data || {};
  if (!/^[a-z0-9]+$/.test(cid || '') || !/^[A-Za-z0-9]+$/.test(uid || '') || !/^m\d\d[a-j]?$/.test(mid || '')) throw new HttpsError('invalid-argument', 'Bad module.');
  const r = await premark(deps(), cid, uid, mid, { force: true });
  return r;
});

// ---------- daily summary email + Student monitor spreadsheet, 07:00 South African time ----------
// Cloud Scheduler is not offered in africa-south1, so this one function runs in europe-west1.
// It reads Firestore (see daily.js), saves the day's Student monitor spreadsheet and the staff
// resources access log in Storage reports/ (no browser can read that folder) and sends one
// email to the assessor with both attached.
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onRequest } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const { buildSummary, loadData, buildMonitorCsv, monitorCids, buildStaffLogCsv } = require('./daily');
const { runWeekly, loadSightingsForDaily } = require('./weekly-run');
const { loadQueueData, runMentorMail } = require('./signqueue-run');

// Weekly wildlife sightings summaries (Wildlife Sighting App): every Monday 05:00, before the
// daily summary email. Only weeks with sightings; never changes a summary a mentor has signed.
exports.weeklySightings = onSchedule({ schedule: '0 5 * * 1', timeZone: 'Africa/Johannesburg', region: 'europe-west1', timeoutSeconds: 300, memory: '512MiB', retryCount: 1 }, async () => {
  const r = await runWeekly(db, Date.now());
  console.log('weekly sightings', JSON.stringify(r));
});
const { runHealth, healthHtml } = require('./health');
const { makeWp } = require('./wpclient');
const REPORTS = 'reports/';
// <folder>/<file>.csv as saved below; the only names the download endpoint serves.
const REPORT_NAME = /^(student-monitor\/US\d+\/LWEC-student-monitor-US\d+|staff-access-log\/LWEC-staff-access-log)-\d{4}-\d{2}-\d{2}\.csv$/;

exports.dailySummary = onSchedule({ schedule: '0 7 * * *', timeZone: 'Africa/Johannesburg', region: 'europe-west1', secrets: [GMAIL_APP_PASSWORD, CALLMEBOT_KEY, WHATSAPP_TO], timeoutSeconds: 120, memory: '512MiB', retryCount: 1 }, async () => {
  const now = Date.now();
  const data = await loadData(db, now);
  try { data.field = await loadSightingsForDaily(db, now); } catch (e) { console.error('sightings for daily summary failed', e.message); }
  try { data.queue = require('./signqueue').buildQueues(await loadQueueData(db), now); } catch (e) { console.error('sign queue for daily summary failed', e.message); }
  try { data.remDrafts = (await db.collection('remdraft').where('day', '==', require('./offdays').saDay(now)).get()).size; } catch (e) { console.error('reminder drafts for daily summary failed', e.message); }
  try { data.feedback = (await db.collection('feedback').where('status', '==', 'open').select('at', 'status').get()).docs.map(d => ({ at: d.get('at'), status: 'open' })); } catch (e) { console.error('suggestions for daily summary failed', e.message); }
  const s = buildSummary(data, now);
  const sheets = monitorCids(data.courses).map(cid => buildMonitorCsv(data, cid, now)).map(f => Object.assign({ dir: 'student-monitor/' + f.code + '/' }, f));
  try { sheets.push(Object.assign({ dir: 'staff-access-log/', code: 'staff access log' }, buildStaffLogCsv((await db.collection('staffviews').get()).docs.map(d => d.data()), data.courses, now))); }
  catch (e) { console.error('staff access log failed', e.message); }
  for (const f of sheets) {
    try { await bucket.file(REPORTS + f.dir + f.name).save(f.csv, { contentType: 'text/csv; charset=utf-8', resumable: false }); }
    catch (e) { console.error('saving spreadsheet failed', f.name, e.message); }
  }
  console.log('daily summary', JSON.stringify(s.counts), sheets.map(f => f.name).join(', '));
  const pass = GMAIL_APP_PASSWORD.value();
  if (!pass || pass === 'none') { console.warn('no GMAIL_APP_PASSWORD, email not sent'); return; }
  const tr = nodemailer.createTransport({ service: 'gmail', auth: { user: NOTIFY_FROM, pass: pass.replace(/\s+/g, '') } });
  // Website health check: its result goes right under "Good morning" (a failure never stops the summary).
  try {
    const h = await runHealth({ fetch, wp: makeWp(), db, now: () => now, mail: (to, subject, html) => tr.sendMail({ from: 'Limpopo Wildlife Eco College <' + NOTIFY_FROM + '>', to, subject, html }) });
    console.log('health', JSON.stringify({ ok: h.ok, bad: h.items.filter(i => !i.ok).map(i => i.name), unverified: h.unverified.length, fixed: h.fixed.length, help: h.help.count }));
    const cut = s.html.indexOf('</p>') + 4;
    s.html = s.html.slice(0, cut) + healthHtml(h, now) + s.html.slice(cut);
    s.text = 'Websites: ' + (h.ok ? 'all OK' : h.items.filter(i => !i.ok).map(i => i.name + ': ' + i.detail).join('; ')) + '\n\n' + s.text;
    if (!h.ok) s.subject += ' · ⚠️ website problem';
    if (h.help.count) s.subject += ' · ' + h.help.count + ' help request' + (h.help.count === 1 ? '' : 's');
  } catch (e) { console.error('health check failed', e.message); }
  // Mondays: where students got stuck last week (the "I'm stuck" button; help.js)
  if (new Date(now + 2 * 3600000).getUTCDay() === 1) {
    try { const H = require('./help'), list = await H.stuckWeek(db, now); s.html += H.stuckWeekHtml(list); s.text += '\n\nWhere students got stuck in the last 7 days: ' + (list.map(g => g.place + ' (' + g.students + ')').join('; ') || 'nobody'); }
    catch (e) { console.error('stuck list failed', e.message); }
  }
  try {
    await tr.sendMail({ from: 'LWEC Learning Portal <' + NOTIFY_FROM + '>', to: NOTIFY_TO, subject: s.subject,
      html: s.html + '<p style="color:#888;font-size:12px;font-family:Arial,sans-serif">Attached for your records: today\'s Student monitor spreadsheet and the staff resources access log (who opened what), the same as the download buttons in the portal.</p>',
      text: s.text + '\n\nAttached: today\'s Student monitor spreadsheet and the staff resources access log.',
      attachments: sheets.map(f => ({ filename: f.name, content: f.csv, contentType: 'text/csv; charset=utf-8' })) });
  } catch (e) {
    // An email cannot report that email is broken: say it on WhatsApp, then fail as before (one retry).
    await require('./mailalert').mailAlert({ db, now: () => now, whatsapp: t => sendWhatsApp(CALLMEBOT_KEY.value(), WHATSAPP_TO.value(), t) }, e);
    throw e;
  }
});

// ---------- the college computer fetches the saved spreadsheets into its OneDrive folder ----------
// Used only by the small Windows task "LWEC student monitor download" (tools/student-monitor/).
// The key lives only in that script on the college computer; here is only its SHA-256.
//   GET ?list=1          -> ["student-monitor/US335815/LWEC-student-monitor-US335815-2026-11-27.csv",
//                            "staff-access-log/LWEC-staff-access-log-2026-11-27.csv", ...] (last 60 days)
//   GET ?file=<one of those> -> the CSV
const MONITOR_KEY_SHA256 = '04a16154d8e4620a7b1c31e61670ca84fc7884c6466e73bc55349bdb9acc43d6';
function keyOk(k) {
  const h = crypto.createHash('sha256').update(String(k || '')).digest();
  return crypto.timingSafeEqual(h, Buffer.from(MONITOR_KEY_SHA256, 'hex'));
}
exports.monitorReports = onRequest({ timeoutSeconds: 60, memory: '256MiB', maxInstances: 1 }, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET' || !keyOk(req.get('x-lwec-key'))) { res.status(403).send('Forbidden'); return; }
  if (req.query.list) {
    const [files] = await bucket.getFiles({ prefix: REPORTS });
    const cut = Date.now() - 60 * 86400000;
    res.json(files.map(f => f.name.slice(REPORTS.length)).filter(n => REPORT_NAME.test(n) && Date.parse(n.slice(-14, -4)) >= cut).sort());
    return;
  }
  const name = String(req.query.file || '');
  if (!REPORT_NAME.test(name)) { res.status(400).send('Bad file'); return; }
  const f = bucket.file(REPORTS + name);
  const [ok] = await f.exists();
  if (!ok) { res.status(404).send('Not found'); return; }
  const [buf] = await f.download();
  res.set('Content-Type', 'text/csv; charset=utf-8').send(buf);
});

// ---------- student help chat (portal + college website) ----------
// Public HTTPS endpoint called by help/lwec-help-chat.js. Limits per IP, per email and per day are
// in help.js. Chats are kept in helpchats/ and requests for the college in helpdesk/ (no browser can
// read either; Firestore rules have no match for them).
const { getAuth } = require('firebase-admin/auth');
const { handleChat } = require('./help');
const HELP_ORIGINS = ['https://lwec123.github.io', 'https://limpopowildlifeecocollege.com', 'https://www.limpopowildlifeecocollege.com'];
exports.helpChat = onRequest({ secrets: [ANTHROPIC_API_KEY, GMAIL_APP_PASSWORD, CALLMEBOT_KEY, WHATSAPP_TO], cors: HELP_ORIGINS, timeoutSeconds: 120, memory: '512MiB', maxInstances: 3 }, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ reply: 'POST only' }); return; }
  if (JSON.stringify(req.body || {}).length > 60000) { res.status(413).json({ reply: 'That message is too long.' }); return; }
  const ip = String(req.get('x-forwarded-for') || req.ip || '').split(',')[0].trim() || 'unknown';
  const pass = GMAIL_APP_PASSWORD.value().replace(/\s+/g, '');
  const tr = nodemailer.createTransport({ service: 'gmail', auth: { user: NOTIFY_FROM, pass } });
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 90 * 1000, maxRetries: 1 });
  const fake = process.env.FUNCTIONS_EMULATOR === 'true' && process.env.HELP_FAKE === '1';
  const deps = {
    db, now: () => Date.now(), auth: getAuth(), wp: makeWp(),
    mail: (to, subject, html, replyTo) => tr.sendMail(Object.assign({ from: 'Limpopo Wildlife Eco College <' + NOTIFY_FROM + '>', to, subject, html }, replyTo ? { replyTo } : {})),
    whatsapp: text => sendWhatsApp(CALLMEBOT_KEY.value(), WHATSAPP_TO.value(), text),
    claude: fake ? require('./test/fake-help-claude') : p => client.beta.messages.create(Object.assign({
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      thinking: { type: 'adaptive' }, output_config: { effort: 'low' }
    }, p))
  };
  const r = await handleChat(deps, req.body, ip);
  res.status(r.status).json({ reply: r.reply, sid: r.sid, actions: r.actions || [], ok: !!r.ok });
});

// ---------- reminders to students who have not started or have gone quiet (remind.js) ----------
// studentReminders: every day at 09:00 South African time. On weekends, SA public holidays and
// from 24 December to 3 January it sends nothing (it only notes who came back after an earlier reminder).
// sendReminder: the "Send reminder" button on the Student monitor (staff only), with a preview.
// Every email is written to contactlog/ (the learner's "Learner support and communication" log).
const { planReminders, buildEmail, whereNow, whereText, lastActive } = require('./remind');
const { Timestamp } = require('firebase-admin/firestore');

async function reminderData(uids) {
  const now = Date.now();
  const enrolQ = db.collection('enrol').where('cid', '==', 'us335815');
  const [enrol, progress, sessions, log, courses] = await Promise.all([
    enrolQ.get().then(s => s.docs.map(d => d.data())),
    db.collection('progress').get().then(s => s.docs),
    db.collection('sessions').where('start', '>=', new Date(now - 400 * 86400000)).get().then(s => s.docs.map(d => d.data())),
    db.collection('contactlog').get().then(s => s.docs.map(d => Object.assign({ id: d.id }, d.data()))),
    db.collection('courses').get().then(s => Object.fromEntries(s.docs.map(d => [d.id, d.data()])))
  ]);
  const prog = {};
  progress.forEach(d => { const p = d.data(); prog[d.id] = { lastSeen: p.lastSeen, current: p.current ? { mid: p.current.mid, item: p.current.item, at: p.current.at } : null }; });
  const data = {
    enrol: enrol.filter(e => !uids || uids.includes(e.uid)).map(e => ({ uid: e.uid, name: e.name, email: e.email, active: e.active, remindOff: !!e.remindOff, at: e.at, prog: e.prog || '', extra: Array.isArray(e.extra) ? e.extra : [] })),
    progress: prog, sessions: sessions.map(s => ({ uid: s.uid, start: s.start, last: s.last })),
    log: log.map(l => ({ id: l.id, uid: l.uid, kind: l.kind, at: l.at, back: l.back, status: l.status })), courses, modTitles: {}
  };
  // Titles of the modules students are busy with.
  const want = new Set();
  data.enrol.forEach(e => { const w = whereNow(e.uid, data); if (w) want.add(w.cid + '/' + w.mid); });
  await Promise.all([...want].map(async k => {
    const [c, m] = k.split('/');
    try { const s = await db.doc('courses/' + c + '/modules/' + m).get(); if (s.exists && s.data().title) data.modTitles[k] = s.data().title; } catch (e) { /* title is optional */ }
  }));
  return data;
}

const COLLEGE_FROM = 'Limpopo Wildlife Eco College <' + NOTIFY_FROM + '>';
function mailer() {
  // Local test only (Firebase emulator): pretend to send, so tests email nobody.
  if (process.env.FUNCTIONS_EMULATOR === 'true' && process.env.REMIND_FAKE === '1') return { sendMail: async m => { console.log('FAKE EMAIL to ' + m.to + ': ' + m.subject); return { ok: 1 }; } };
  const pass = GMAIL_APP_PASSWORD.value();
  if (!pass || pass === 'none') return null;
  return nodemailer.createTransport({ service: 'gmail', auth: { user: NOTIFY_FROM, pass: pass.replace(/\s+/g, '') } });
}

async function sendAndLog(tr, r, kind, mail, extra) {
  const rec = Object.assign({
    uid: r.uid, name: r.name, email: r.email, kind, step: r.step || 0, channel: 'email',
    cid: r.cid || '', mid: r.mid || '', where: r.where || '', started: !!r.started,
    lastSeen: r.lastSeen ? Timestamp.fromMillis(r.lastSeen) : null,
    subject: mail.subject, text: mail.text, at: FieldValue.serverTimestamp(), back: null
  }, extra || {});
  try {
    await tr.sendMail({ from: COLLEGE_FROM, to: r.email, replyTo: NOTIFY_FROM, subject: mail.subject, html: mail.html, text: mail.text });
    rec.status = 'sent';
  } catch (e) { rec.status = 'failed'; rec.error = String(e.message || e).slice(0, 300); console.error('reminder failed', r.uid, rec.error); }
  const ref = await db.collection('contactlog').add(rec);
  return { id: ref.id, status: rec.status, error: rec.error };
}
// "To sign" emails to mentors (signqueue.js): weekdays 08:00. A mentor is emailed when a new
// logbook entry or weekly summary of their students waits, and reminded every 3 days while
// something has waited 3+ days. State per mentor in mentormail/<uid> (server only).
exports.mentorSignReminders = onSchedule({ schedule: '0 8 * * 1-5', timeZone: 'Africa/Johannesburg', region: 'europe-west1', secrets: [GMAIL_APP_PASSWORD], timeoutSeconds: 300, memory: '512MiB', retryCount: 0 }, async () => {
  const tr = mailer(); if (!tr) { console.warn('no GMAIL_APP_PASSWORD, mentor emails not sent'); return; }
  const r = await runMentorMail(db, Date.now(),
    (to, m) => tr.sendMail({ from: COLLEGE_FROM, to, replyTo: NOTIFY_FROM, subject: m.subject, html: m.html, text: m.text }),
    async uid => (await getAuth().getUser(uid)).email || '');
  console.log('mentor sign emails', JSON.stringify(r));
});

// Student suggestions (feedback.js): when staff answer one (or change the answer or status), the
// student gets one email with the answer. Nothing is ever emailed to staff about suggestions: open
// ones appear in the daily summary only when new or waiting 3+ days.
exports.feedbackReplyEmail = onDocumentWritten({ document: 'feedback/{id}', secrets: [GMAIL_APP_PASSWORD], timeoutSeconds: 60, memory: '256MiB' }, async ev => {
  const F = require('./feedback');
  const before = ev.data.before.exists ? ev.data.before.data() : null, after = ev.data.after.exists ? ev.data.after.data() : null;
  if (!F.replyChanged(before, after)) return;
  const tr = mailer(); if (!tr) { console.warn('no GMAIL_APP_PASSWORD, suggestion reply not sent'); return; }
  let to = '';
  try { to = (await getAuth().getUser(after.uid)).email || ''; } catch (e) { console.error('suggestion reply: no student', e.message); }
  if (!to) return;
  const m = F.replyEmail(after, after.name);
  await tr.sendMail({ from: COLLEGE_FROM, to, replyTo: NOTIFY_FROM, subject: m.subject, html: m.html, text: m.text });
  await ev.data.after.ref.update({ mailedAt: Timestamp.now() }).catch(() => {});
  console.log('suggestion reply emailed', ev.params.id, after.status);
});

exports.studentReminders = onSchedule({ schedule: '0 9 * * *', timeZone: 'Africa/Johannesburg', region: 'europe-west1', secrets: [GMAIL_APP_PASSWORD], timeoutSeconds: 300, memory: '512MiB', retryCount: 0 }, async () => {
  const now = Date.now();
  const data = await reminderData(null);
  const plan = planReminders(data, now);
  for (const x of plan.returns) {
    try { await db.doc('contactlog/' + x.id).update({ back: Timestamp.fromMillis(x.back) }); } catch (e) { console.error('back', x.id, e.message); }
  }
  console.log('reminders', JSON.stringify({ today: plan.today, off: plan.off, due: plan.due.length, flagged: plan.flagged.length, returns: plan.returns.length }));
  if (plan.off || !plan.due.length) return;
  const tr = mailer(); if (!tr) { console.warn('no GMAIL_APP_PASSWORD, reminders not sent'); return; }
  for (const r of plan.due) await sendAndLog(tr, r, 'auto', buildEmail(r, 'auto'), { by: 'Automatic reminder ' + r.step + ' (portal)' });
});

exports.sendReminder = onCall({ secrets: [GMAIL_APP_PASSWORD], timeoutSeconds: 60, memory: '256MiB' }, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  const { uid, preview } = req.data || {};
  const note = String((req.data || {}).note || '').trim().slice(0, 1500);
  if (!/^[A-Za-z0-9]+$/.test(uid || '')) throw new HttpsError('invalid-argument', 'Bad student.');
  const data = await reminderData([uid]);
  const e = data.enrol[0];
  if (!e) throw new HttpsError('not-found', 'Student not found.');
  if (!e.email) throw new HttpsError('failed-precondition', 'This student has no email address.');
  const me = await getAuth().getUser(req.auth.uid);
  const sig = (await db.doc('sig/' + req.auth.uid).get()).data() || {};
  const by = String(req.data.by || sig.name || me.displayName || me.email || 'Your assessor').slice(0, 80);
  const w = whereNow(uid, data), last = lastActive(uid, data);
  const r = { uid, name: e.name || e.email, email: e.email, started: !!(last && w), where: whereText(w, data), cid: w ? w.cid : '', mid: w ? w.mid : '', lastSeen: last };
  const mail = buildEmail(r, 'manual', note, by);
  if (preview) return { to: e.email, subject: mail.subject, text: mail.text };
  const tr = mailer(); if (!tr) throw new HttpsError('failed-precondition', 'The email password is not set up.');
  const out = await sendAndLog(tr, r, 'manual', mail, { by, byUid: req.auth.uid, byEmail: me.email || '', note });
  if (out.status !== 'sent') throw new HttpsError('internal', 'The email could not be sent: ' + out.error);
  return { ok: true, id: out.id, to: e.email };
});

// ---------- personal reminders from the facilitator (personal.js, 13 Dec 2026) ----------
// personalReminderDraft: the AI writes an email + WhatsApp from the student's facts (nothing stored).
// sendPersonalReminder: emails the facilitator's (edited) text to the student and logs it in contactlog.
const personal = require('./personal');
const { saDay, inBreak } = require('./offdays');
exports.personalReminderDraft = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 120, memory: '512MiB' }, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  const d = req.data || {};
  // This morning's draft, when there is one (not for "Write again" or another language).
  if (!d.fresh && d.lang !== 'af' && /^[A-Za-z0-9]+$/.test(d.uid || '')) {
    try {
      const x = (await db.doc('remdraft/' + d.uid).get()).data();
      if (x && x.day === saDay(Date.now())) return { subject: x.subject, email: x.email, whatsapp: x.whatsapp, model: x.model, ready: x.at ? x.at.toMillis() : true };
    } catch (e) { console.warn('remdraft read', e.message); }
  }
  try {
    const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 100 * 1000, maxRetries: 1 });
    return await personal.draftPersonal(client, d);
  } catch (e) {
    console.error('personal reminder draft failed', e.message);
    return Object.assign(personal.templateDraft(d), { aiError: String(e.message || e).slice(0, 200) });
  }
});
// Morning drafts: weekdays 06:30, a draft for every quiet student (never sent by itself).
async function runMorningDrafts(now, draft) {
  const data = await loadData(db, now);
  const day = saDay(now), b = inBreak(day);
  let holiday = '';
  if (b) { const back = new Date(Date.parse(b[1] + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10); holiday = 'until ' + b[1] + '; classes start again on ' + back; }
  const out = { day, quiet: 0, drafted: 0, failed: 0 };
  for (const e of personal.quietStudents(data, now)) {
    out.quiet++;
    const f = personal.factsFromData(e, data, now, holiday);
    let r;
    try { r = await draft(f); } catch (err) { out.failed++; console.error('morning draft failed', e.uid, err.message); r = personal.templateDraft(f); }
    await db.doc('remdraft/' + e.uid).set({ uid: e.uid, day, subject: r.subject, email: r.email, whatsapp: r.whatsapp, model: r.model || '', days: f.days, at: FieldValue.serverTimestamp() });
    out.drafted++;
  }
  return out;
}
exports.morningReminderDrafts = onSchedule({ schedule: '30 6 * * 1-5', timeZone: 'Africa/Johannesburg', region: 'europe-west1', secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 540, memory: '512MiB', retryCount: 0 }, async () => {
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value(), timeout: 100 * 1000, maxRetries: 1 });
  console.log('morning reminder drafts', JSON.stringify(await runMorningDrafts(Date.now(), f => personal.draftPersonal(client, f))));
});
exports.sendPersonalReminder = onCall({ secrets: [GMAIL_APP_PASSWORD], timeoutSeconds: 60, memory: '256MiB' }, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  const d = req.data || {}, uid = d.uid;
  if (!/^[A-Za-z0-9]+$/.test(uid || '')) throw new HttpsError('invalid-argument', 'Bad student.');
  const text = String(d.text || '').trim();
  if (text.length < 20) throw new HttpsError('invalid-argument', 'The message is empty.');
  const data = await reminderData([uid]);
  const e = data.enrol[0];
  if (!e) throw new HttpsError('not-found', 'Student not found.');
  if (!e.email) throw new HttpsError('failed-precondition', 'This student has no email address.');
  const me = await getAuth().getUser(req.auth.uid);
  const by = String(d.by || me.displayName || me.email || 'Facilitator').slice(0, 80);
  const w = whereNow(uid, data), last = lastActive(uid, data);
  const r = { uid, name: e.name || e.email, email: e.email, started: !!(last && w), where: whereText(w, data), cid: w ? w.cid : '', mid: w ? w.mid : '', lastSeen: last };
  const mail = personal.personalEmail(d.subject, text);
  const tr = mailer(); if (!tr) throw new HttpsError('failed-precondition', 'The email password is not set up.');
  const out = await sendAndLog(tr, r, 'manual', mail, { by, byUid: req.auth.uid, byEmail: me.email || '', personal: true, ai: String(d.model || '').slice(0, 60) });
  if (out.status !== 'sent') throw new HttpsError('internal', 'The email could not be sent: ' + out.error);
  return { ok: true, id: out.id, to: e.email };
});

// ---------- free short courses on the college website (Tutor LMS) ----------
// freeCourses: the staff tab "Free courses". Read only: asks the LWEC helper snippet on the website
// (wordpress/lwec-helper.php, action free-courses) for each course's students, progress and
// certificates. Nothing is stored in Firestore; the website stays the only record.
exports.freeCourses = onCall({ timeoutSeconds: 60, memory: '256MiB' }, async req => {
  if (!req.auth || !(await staffFor(req.auth.uid))) throw new HttpsError('permission-denied', 'Staff only.');
  try {
    const r = await makeWp()('free-courses', {});
    return { at: r.at || Math.floor(Date.now() / 1000), courses: Array.isArray(r.courses) ? r.courses : [] };
  } catch (e) {
    console.warn('freeCourses', e.message);
    throw new HttpsError('unavailable', 'The college website did not answer: ' + e.message);
  }
});
