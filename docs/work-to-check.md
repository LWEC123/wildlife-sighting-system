# Work to check, comment suggestions and help for assessors (26 Dec 2026)

Approved by Zeriah for all courses. Staff land on **📥 Work to check** after signing in.

- **List:** one block per student, the longest wait on top, with **Check (name)'s work**. "See each one" opens the separate
  items. The badge counts only work the signed-in assessor may check. Their own work is left out.
- **One student at a time:** gap answers, then files in stage order. Tests come last and open on the Marking page.
- **Three steps, only the buttons of that step:** 1 Read, 2 Decide (Accept / Send back), 3 Send. After that the buttons make way for
  "Done: sent back to (name)" with **Undo** and **Next**.
- **Simple view first:** one full sentence about the work, the suggested decision and the ready comment. What the task asks, what is
  there and missing, points to look at and oral questions are behind **Show details**.
- **Always one firm suggestion** with "Why", and at most two doubts by name (never "it can go either way"). Suggestions from before 26 Dec that say
  "unsure" follow what is missing, and are made again when an assessor opens the work.
- **Figures and photos:** figures inside a file are compared with each other (totals, a special against the normal price). The pixel size of a photo
  goes along, so a likely screenshot or crop is named as a doubt. It is never a reason on its own to send work back.
- **Send:** the ready comment is already in the box, and it is exactly what the learner reads. "Change or add something" holds the list
  of reasons (for this work, standard ones from `REASONS` in `assessor-help.js`, the assessor's own earlier ones). Without
  suggestions, that part opens by itself.
- **One message at the end:** every decision and its comment is saved with its own file straight away (that is the PoE record). The last screen makes one
  message from them and saves it in `enrol.checked`. The student sees it once as a pop-up, next to the college's own pop-up
  (`enrol.notice`), which is not touched. An earlier message that the student cannot have seen yet stays under the new one.
- **Undo, 10 minutes** (as with tests): the earlier state comes back, and the entry leaves the gap plan record. If the message was sent, it is written again
  without that item. Decisions are never emailed. When the student was on the portal in between, the assessor is told so.
  Undo works until the page is closed or reloaded. After that, open the work on the student's page and decide again.
- **Easy to read for the learner:** a short opening, one numbered step per line, a space between the parts, and a last line about
  "I'm stuck". The portal adds the spacing, the numbers for reasons chosen from the list, and the last line. The lines stay
  apart on the student's page, on the staff pages and in the printed PoE. The portal names files itself, so a comment never asks for that.
- **How do I decide?** opens the rule for gap answers (one right, one partly right), which is also under "What do I do here?".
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
- Gap answers written on paper: the photos are read with the typed words (at most 12 photos a gap). When the photos were not
  read, the screen says so and shows no suggested decision.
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
