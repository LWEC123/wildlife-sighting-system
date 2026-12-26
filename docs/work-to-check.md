# Work to check, comment suggestions and help for assessors (26 Dec 2026)

Approved by Zeriah for all courses. Staff land on **📥 Work to check** after signing in.

- **List:** every test, gap answer and upload that waits, oldest first, each with **Check now**. The badge counts only
  work the signed-in assessor may check. Their own work is left out.
- **One screen per item:** the work on the left (PDF, Word, Excel, PowerPoint, photo, video and sound open in the page),
  suggestions on the right, **Accept** / **Send back**, then **Next item**. Real tests open on the Marking page, which
  already shows the answers next to the pre-mark.
- **Accept / Send back:** a box opens above the buttons and nothing is sent yet. First **one complete comment** (what is good,
  a numbered list of only what is missing, where to upload again), then a list with separate reasons: for this learner's
  own work, standard ones for this kind of work (`REASONS` in `assessor-help.js`), the assessor's own earlier ones and
  "Other: type my own". The big box shows exactly what the learner will read, and every word can be changed. It also works
  without suggestions.
- **Easy to read for the learner:** a short opening, one numbered step per line, a space between the parts, and a last line about
  "I'm stuck". The portal adds the spacing, the numbers for reasons chosen from the list, and the last line. The lines stay
  apart on the student's page, on the staff pages and in the printed PoE. The portal names files itself, so a comment never asks for that.
- **All answers together / The file as a whole:** the overall suggestion and its reason stand right above the buttons. "How do I decide?" opens the
  rule for gap answers (one right, one partly right), which is also under "What do I do here?".
- **Something the work does not show?** The assessor types a fact ("I was the outfitter in this interview") and everything is
  written again with it. The fact stays with that upload or answer. It can be changed, or emptied to take it away.
- **Practice learner, "What do I do here?" and the tour:** all words are in `assessor-help.js`, pictures in
  `help/assessor/`. The practice learner lives in that file only. Nothing is read from or written to the database.

## Suggestions (`functions/worksug.js`)

| | When | What the assessor sees |
|---|---|---|
| Gap answers | on hand-in (`premarkOnHandIn`) | Gap closed or Try again, the reason, a note to edit |
| Uploads under a PoE task | on upload (`workSuggestOnUpload`) | summary, what is there, what is missing, comments, 2 or 3 oral questions |
| Other uploads | only when the assessor clicks **Get suggestions** | the same |

- They are suggestions only. Nothing counts until the assessor decides.
- Not read: ID copies, medical documents, signed forms, video and sound. The check looks at the task and the file name, so a
  private document with an ordinary name under an ordinary task can still be read.
- The learner's name is replaced in the text around the file. It can still be inside the document itself.
- Limits: 20 MB a file, 40 automatic readings per learner per day, 8 per gap.
- Stored in `worksug/`. No Firestore rule opens it, so no browser can read it. Staff get it through the callable
  `workSuggest`, which checks that they may see that learner and that it is not their own work.
- Suggestions made before the complete comment existed are made again when an assessor opens the file. When writing again
  fails, the earlier suggestions stay.
- An older upload that does not say which document it is, is compared with the list of documents of its task.
- Task instructions for the server come from `functions/work-briefs.json`. After changing an upload task, run
  `node tools/gen_work_briefs.mjs`. The unit test fails when the file is out of date.

## "Is it the right file?" (students, 26 Dec 2026)

The same reading of a new upload also says whether the file is clearly another document than the one it was uploaded as
(`right_file`). Only then `workSuggestOnUpload` writes `fileCheck: 'ask'` on the evidence record, and the student sees
"This doesn't look like your Season price list. Is it the right file?" on the "We received it" screen, at the top of the
course and under the document.

- **Choose the right file:** the old file is removed only after the new one has reached us.
- **It is right, keep it:** saved in `poeL` (`f.upKeep`), and the question goes away.
- The upload counts either way. Weak or unfinished work never triggers the question.
- `fileCheck` is the only thing the student gets. Summary, suggestions and comments stay in `worksug/`.
- No question for files that are not read, when the check fails, or once the assessor has decided.

## Deploy

The screens go live with the merge (GitHub Pages). The suggestions need the functions. Until then the screen says
that there are no suggestions right now, and everything else works.

    rm -rf /tmp/wss && git clone --depth 1 https://github.com/LWEC123/wildlife-sighting-system /tmp/wss && cd /tmp/wss/functions \
      && npm ci --cache /tmp/npm-cache && cd .. && firebase deploy \
      --only functions:premarkOnHandIn,functions:workSuggestOnUpload,functions:workSuggest --project lwec-field-logbook

It works in `/tmp` because the home disk of the Cloud Shell is almost full (26 Dec 2026).

No rules change.

## Tests

    node functions/test/worksug.test.js
    WORKSUG_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
      --only functions,firestore,auth,storage "node functions/test/work-ui-check.js"

`PICS=<folder>` also takes the help pictures again.
