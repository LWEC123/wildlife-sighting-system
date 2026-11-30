# Publishing rules safely

Never paste old rules files into Firebase. Each script here fetches the rules that are LIVE
right now, adds only its own part, shows the difference and publishes. Running a script twice
does nothing the second time.

- `deploy-rules.sh` + `ai-*.part`: AI pre-marking (premarks, memos, aiconsent, memos/ folder).
- `deploy-programme-rules.sh`: separate programmes (FETC Tourist Guiding SAQA 71549, Nature Site
  Guide NQF 2 and NQF 4). The enrolment's `prog` comes from the access code and opens only that
  programme's unit standards.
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

Adding a staff member (login + staff record + their own saved signature), e.g. Craig:

    cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/add-staff.sh africaexpectation@gmail.com "C.S. Wessels" facilitator ~/wss/rules-live/signatures/cs-wessels.png

A new login gets Firebase's "reset your password" email, so the person chooses their own
password. The signature goes on that person's own profile only (sig/<uid>), never on anyone else's.
