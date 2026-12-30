# Publishing rules safely

Never paste old rules files into Firebase. Each script here fetches the rules that are LIVE
right now, adds only its own part, shows the difference and publishes. Running a script twice
does nothing the second time.

- `deploy-rules.sh` + `ai-*.part`: AI pre-marking (premarks, memos, aiconsent, memos/ folder).
- `deploy-programme-rules.sh`: separate programmes (FETC Tourist Guiding SAQA 71549, Nature Site
  Guide NQF 2 and NQF 4). The enrolment's `prog` comes from the access code and opens only that
  programme's unit standards.
- `deploy-culture-rules.sh`: adds the Culture Site Guide NQF 2 programme (CSG2: the culture
  version of US 8478, course us8478c, plus US 8438) and Culture Site Guide NQF 4
  (CSG4: 335802, 246740, 335801, 255914, 335803, 119869, 119870, 119877; all shared with 71549). Run after `deploy-programme-rules.sh`.
- `deploy-nvc-rules.sh`: adds the New Venture Creation skills programme (NVC, QCTO curriculum
  900026-000-01-00, portal course us900026). Run after `deploy-culture-rules.sh`.
- `deploy-dgsg-rules.sh`: adds the Dangerous Game Site Guide skills programmes: NQF 4 (DGSG4, CATHSSETA
  TG/DANGAMSITEGD/4/0044: 335797 shared with 71549, plus DG versions us335799d, us246740d, us335801d, us255914d) and
  NQF 2 (DGSG2, TG/DANGAMSITEGD/2/0043: 335797 plus DG versions us8478d, us8440d, us8460d), and creates the eight hidden
  portal courses with their module titles. Run after `deploy-nvc-rules.sh`. Safe to run again (adds NQF 2 if only NQF 4 is live).
- `deploy-phdg-rules.sh`: adds the Professional Hunter: Dangerous Game skills programme (PHDG, CATHSSETA HUNT/PROFHUNTDANG/4/0060:
  335797 shared with 71549, plus us246415 and us246417) and creates those two hidden portal courses. Run after `deploy-extra-rules.sh`.
- `deploy-extra-rules.sh`: a second programme for one login (enrol.extra, set by staff in the Student monitor:
  "Add another programme"). The access code's programme stays the main one. Run after `deploy-ph-rules.sh`.
- `deploy-review-void-rules.sh`: lets the New material tab's 🗑️ Remove button add a `void` record to the sign-off register
  (hides a duplicate sign-off; nothing is deleted). Run after `deploy-review-rules.sh`.
- `deploy-test-order-rules.sh`: online tests may start with a version other than A (the tests doc with `first: true`, set by
  Course setup › module › "Versions in use, in order"). Old attempts keep the paper they were written on.
- `delete-nvc-duplicate-signoffs-18dec.sh`: one-off, deletes the duplicate NVC sign-offs of 18 Dec 2026 (keeps the latest). Asks first.
- `deploy-support-rules.sh` + `support-firestore.part`: Learner support log (contactlog: reminder
  emails and logged calls). See docs/student-reminders.md.
- `deploy-modfb-rules.sh` + `modfb-firestore.part`: module feedback drafts (modfb, staff read only,
  written by the Cloud Functions). See docs/module-feedback.md.
- `deploy-review-rules.sh` + `review-firestore.part`: New material tab (coursereview: sign-offs of newly
  uploaded unit standards and their release to students; create only, never changed or deleted).
- `deploy-fieldrec-rules.sh` + `fieldrec-firestore.part`: Wildlife Sighting App field records (sightings
  and student-added species with lecturer approval), shown on LWECFieldRecords.html.
- `deploy-fieldrec2-rules.sh` + `fieldrec2-firestore.part`: Field records part 2 (sightnotes: mentor
  comments on sightings; weekly: weekly sightings summaries signed by a mentor). Run after `deploy-fieldrec-rules.sh`.
- `deploy-feedback-rules.sh` + `feedback-firestore.part`: student suggestions and corrections (feedback), sent from
  the app or Field records and answered by staff on Field records › 💬 Suggestions. Run after `deploy-fieldrec2-rules.sh`.
- `deploy-records-rules.sh` + `records-*.part`: 🔒 Results register tab (privrecs, privviews, records/ folder), readable only by
  staff records with `records: true`; the script sets that on Zeriah's, D.P.J. Steyn's and C.S. Wessels's staff logins.
- `deploy-scope-rules.sh` + `scope-*.part`: limited staff logins (20 Dec 2026). A staff record with `scope` (course ids)
  and `progs` (programme keys) may only assess those courses and see students on those programmes; every other staff
  rule refuses it. The script sets `scope: ['us12day']`, `progs: ['PH']` on Johann Roos's staff login (12-Day PH only)
  and updates the server helpers. No `scope` = full staff. To lift it: delete `scope` on the record in the Firebase console.
  Run from /tmp: `cd /tmp && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-scope-rules.sh`
  Rules test: `functions/test/scope-rules-check.mjs` (instructions at the top).
- `deploy-ctrlroom-rules.sh` + `ctrlroom-firestore.part`: 🎛️ Control room tab (ctrlroom/), the college handbook. Readable only by
  full staff records with `control: true` and no `scope`; the script sets that on Zeriah's, Pieter Steyn's and Craig Wessels's logins.
- `deploy-ctrldocs-rules.sh` + `ctrldocs-*.part`: the PDF/Word files behind the Control room handbook's buttons (ctrldocs/ in Firestore and
  Storage). Same readers as the Control room; only the college admin uploads. Run after `deploy-ctrlroom-rules.sh`.
- `deploy-staff-rules.sh` + `staff-*.part`: Staff resources tab (staffdocs, staffviews, staff/
  folder) and sets the role 'assessor' on limpopowt@gmail.com's staff record.

Staff roles live in Firestore `mentors/<uid>.role`: `facilitator` (or no role), `assessor`,
`moderator`. Facilitators see course material and Facilitator documents; assessors and
moderators also see the confidential Assessor CONF files and the access log. A staff login
that also has a student enrolment sees no staff resources.

Run in Google Cloud Shell, signed in as limpopowt@gmail.com:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-staff-rules.sh

Programmes:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-programme-rules.sh

Culture Site Guide NQF 2:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-culture-rules.sh

New Venture Creation (QCTO):

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-nvc-rules.sh

New material review and sign-off:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-review-rules.sh

Wildlife Sighting App field records:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-fieldrec-rules.sh

Dangerous Game Site Guide NQF 4 and NQF 2:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-dgsg-rules.sh

Professional Hunter (12-Day course, programme PH):

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-ph-rules.sh
