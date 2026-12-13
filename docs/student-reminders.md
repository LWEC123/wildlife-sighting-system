# Reminders to students, and the Learner support log

Zeriah, 30 Nov 2026: remind students to start or to continue, and keep every reminder in their PoE.

## What happens
- **Automatic reminder 1**: a student who has not started (7 days after joining) or has done nothing
  on the portal for **7 days** gets a friendly email naming the module they are on
  (e.g. "US 335815 Module 3: The Forest Biome"), with a button to the portal.
- **Automatic reminder 2**: still nothing after **14 days** (and at least 7 days after reminder 1).
- After two emails there are no more automatic ones: the **07:00 daily summary** lists the student
  under "Still away after two reminder emails: please phone them". Logging the call removes them.
- Sent at **09:00 on working days only**: never on weekends, SA public holidays or during a college
  break (`functions/offdays.js`, same list as `poe-workplace.js`; the test checks they match). Days in
  a break do not count as quiet days, so students are not emailed the day they come back on 15 Feb 2027.
- Emails come from `Limpopo Wildlife Eco College <limpopowt@gmail.com>`, replies go to the same
  address, signed E.Z. (Zeriah) Wessels. Texts: `functions/remind.js` (`buildEmail`).

## On the Student monitor (click a student)
"📨 Learner support and communication":
- **Send a reminder email now**: optional note, **Preview the email**, then **Send it**. Signed with
  the assessor name saved on the Marking page.
- **Log a phone call, WhatsApp or conversation**: how, date, what was said.
- **Automatic reminder emails: ON / OFF** per student (for a student who finished, is on leave or stopped).
- The log: date, how, by whom, the full message, and when the student **came back** to the portal.
- On the monitor list a pill shows "📨 reminded 2 days ago" until the student is back.

## In the PoE
The full PoE PDF has a page **"2. Learner support and communication"** (after the progress reports)
with every entry, the full email texts and whether the learner came back.

## Data and safety
- `contactlog/<auto id>`: written by the Cloud Functions (reminder emails: kind `auto` / `manual`)
  or by staff in the portal (kind `note`). Staff read it; students cannot read it. Nothing can be
  changed or deleted from the portal (rules in `rules-live/support-firestore.part`). `back` is filled
  in by the daily job when the learner is next active.
- `enrol/us335815_<uid>.remindOff`: true = no automatic reminders for that student.
- Functions: `studentReminders` (europe-west1, daily 09:00; Cloud Scheduler is not offered in
  africa-south1) and `sendReminder` (africa-south1, staff only). Both use the existing
  `GMAIL_APP_PASSWORD` secret. At most 40 automatic emails per day.

## Switch it on (Cloud Shell, signed in as limpopowt@gmail.com)
```bash
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-support-rules.sh
cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:studentReminders,functions:sendReminder,functions:dailySummary --project lwec-field-logbook
```

## Testing locally
```bash
cd functions && npm ci && node test/remind.test.js && node test/daily.test.js && cd ..
# UI check against the emulators (a copy of the portal wired to them served on 127.0.0.1:8765):
REMIND_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
  --only functions,firestore,auth "node functions/test/remind-ui-check.js"
```
`REMIND_FAKE=1` makes the functions pretend to send, so tests email nobody.

## Personal reminders from the facilitator (13 December 2026)

Instead of phoning a quiet student, staff click **✉️ Send reminder** on the student's line on
**Who must do what** (Facilitator section). The AI (functions/personal.js) writes a short personal
email and a WhatsApp from the student's progress: days quiet, the module they stopped on, the next
step, the reminders already sent and the student holiday. It is signed in the facilitator's name.
Staff read and change it, then:

- **Email**: sent from the college address with a portal button (sendPersonalReminder), kept in
  contactlog (kind manual, personal: true).
- **WhatsApp**: opens WhatsApp with the text filled in; staff tap send there, then click
  "Yes, I sent it" so it is kept in the log (kind note, channel whatsapp). The number is saved on
  the student's enrolment (enrol.phone) for next time.

**Morning drafts** (Zeriah's choice, 13 Dec 2026: "Draft each morning, I send"): every working day
at 06:30 (morningReminderDrafts) the AI drafts a reminder for every student quiet 7+ days (most
quiet first, at most 25), kept in remdraft/<uid> (server only). The panel opens with that draft at
once; "Write again" or Afrikaans makes a new one. The 07:00 daily summary says how many are ready.

Nothing is sent by itself. Each line shows how many reminders the student has had since going quiet.
Until the functions below are deployed the portal uses a standard wording and only WhatsApp works.

Deploy (Google Cloud Shell, project lwec-field-logbook; no rules change):

```
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss
cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:personalReminderDraft,functions:sendPersonalReminder,functions:morningReminderDrafts,functions:dailySummary --project lwec-field-logbook
```
