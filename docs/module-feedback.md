# Module feedback and module evaluations

Asked by Zeriah on 30 Nov 2026. "Lack of feedback" was a finding at LWEC's previous CATHSSETA site visit.
For **every module a learner completes** (marked Competent) the PoE now holds three signed records:

| # | Record | Who | Where it is kept |
|---|--------|-----|------------------|
| 1 | Assessor feedback on the module: what you did well, areas to keep developing, next steps, how the feedback was given, with the result | Drafted by the AI, edited and signed by the registered assessor | `poeA/<cid>_<uid>` `f.modFb.<mid>` |
| 2 | Learner response to the feedback (understood? comments) | Learner signs | `poeL/<cid>_<uid>` `f.modAck.<mid>` |
| 3 | Module evaluation (5 ratings + what was best + what to improve) | Learner signs | `poeL/<cid>_<uid>` `f.modEval.<mid>` |

## How it works
- **AI draft.** When a module is marked Competent, the Cloud Function `modFeedbackOnResult` (functions/modfb.js)
  reads the marked attempts (scores, outcome codes, the assessor's comments, "What to improve", the learner's
  answers) and writes a draft to `modfb/<cid>_<uid>_<mid>`. Only staff can read `modfb/`: the learner never
  sees a draft. Modules recorded as competent before the portal get a short standard text (no test to read).
- **Assessor signs.** The draft appears on the **To sign** tab as "Module feedback: Module N". *Read, change and
  sign* opens it with the draft filled in; *Draft with AI again* asks for a new one. The learner sees the feedback
  only after the assessor signs. The AI never signs or releases anything.
- **Backfill.** Opening the To sign tab drafts every completed module that has no draft yet (it runs by itself
  once; the button "Draft feedback for N completed modules" does it again).
- **Learner.** A competent module shows "Feedback and evaluation for this module"; the course page lists what is
  still to do; the module to-do list has two new steps. No emails are sent.
- **Next module.** The next module opens only after the learner evaluated the one before, unless they had already
  started it (learners who were busy before 30 Nov are not locked out). This is a portal step, not a database rule.
- **PoE PDF.** All three records print on the module's page (sections 3 and 4). The PoE item list has two new rows:
  "Assessor feedback on every module" and "Learner evaluation of every module".
- **Quality review.** To sign tab: *Module evaluations by learners* shows the average rating per module and all
  comments, and downloads a spreadsheet.

## Switch it on (Cloud Shell, signed in as limpopowt@gmail.com)
```bash
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-modfb-rules.sh
cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:modFeedbackOnResult,functions:modFeedbackDraft --project lwec-field-logbook
```

## Testing locally
```bash
cd functions && npm ci && node test/modfb.test.js && cd ..
# UI check against the emulators (a copy of the portal wired to them served on 127.0.0.1:8765):
MODFB_FAKE=1 firebase emulators:exec --config firebase.test.json --project demo-lwec \
  --only functions,firestore,auth "node functions/test/modfb-ui-check.js"
```
`MODFB_FAKE=1` replaces Claude with a fixed draft.
