# Final hand-in date

Zeriah, 24 Dec 2026: each student gets a last day to hand in work, so that there is time to mark,
moderate and upload it before the CATHSSETA cut-off.

- **Set it**: Student monitor › **📅 Final hand-in dates** (a group; fill in the cut-off and the portal
  suggests a date 4, 5 or 6 weeks earlier), or click one student. Moving a date needs a reason. Every
  change is kept. Limited staff logins cannot set it.
- **The student sees** the date and a countdown on their front page and in each unit standard.
- **Two notices by email** (`functions/handin.js`, sent by `studentReminders` at 09:00): 6 weeks and
  2 weeks before the date. Each lists the outstanding modules per unit standard and what happens if the
  date is missed. Never on weekends, public holidays or 24 December to 3 January: a notice that falls
  on such a day goes out on the working day before. With 3 weeks or less to go when the date is set,
  only the final notice is sent. No notice to a student who has finished, is paused or whose emails are off.
- **The file**: notices are kept in `contactlog` (kind `handin`) and print in the PoE with the date history.
- **After the date** nothing closes by itself. The 07:00 daily summary lists students whose date is
  close or has passed with work outstanding.
- **Missed date** (Zeriah's choice): the student keeps the finished unit standards and waits for the next
  intake with space; one short extension may be asked for in writing before the date. The wording is in
  `HANDIN_MISS` (LWECCourses.html and functions/handin.js, checked by the test) and clause 8 of the
  learner agreement. The clause applies to new sign-ups only.

Data: `enrol/us335815_<uid>.handIn = {date, by, at, why}` and `handInHist` (staff write, no rules change).

## Switch the emails on (Cloud Shell)
```bash
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss
cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:studentReminders,functions:dailySummary --project lwec-field-logbook
```

## Tests
`node functions/test/handin.test.js`, and `functions/test/handin-ui-check.js` against the emulators.
