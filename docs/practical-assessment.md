# Observed practical: assessor sheet, personal preparation guide, feedback

Asked by Zeriah on 30 Nov 2026. Starts with US 335815 (guided biome experience) and US 335802
(guided cultural experience); other unit standards follow by adding them to `prac-defs.js`.

## What is where

| Piece | Where | Who sees it |
| --- | --- | --- |
| Criteria broken into points to tick, critical rows, "must be seen" points, how to prepare, what to bring, safety, the day, decision rules, what feedback must contain | `prac-defs.js` (public: no memo) | everyone |
| Oral questions **with the memo** | `testkeys/oral_<cid>` (`Course setup → Load oral questions`, file `Oral_Questions_with_Memo.txt`) | full staff only |
| Practical Assessor Guide (Word, confidential) | OneDrive `08 PoE Pack\Assessor CONF` | assessor and moderator |
| Learner Practical Preparation Guide (Word, general) | OneDrive `08 PoE Pack` | learners |

## In the portal

- **Personal preparation guide** (learner form `prep`, PoE item `L-PREP`, section 5, M12 to-do list):
  built live from the learner's own record: outcome scores below 70 % in marked tests, "need more
  practice" in the self-assessment, modules first found NYC, "What to improve" lines, the assessor's
  signed module feedback, PoE items still open, and the assessment plan (choice, practical date,
  venue). It opens for signing when every module test before the final one is competent, or when
  staff press **Release it to the learner now** (`poeA f.prepRel`). The signature stores what the
  learner was shown (`v.focus`, `v.open`, dates) for the PoE. "Save as PDF" prints it.
- **Observation sheet** (`obs`, on the assessor's phone): ⭐ focus box for this learner, decision
  rules, every point tapped ✓ / Q / ✗ (`rows[i].t`), the criterion follows the ticks, notes are
  required for Q, ✗ and NYC, 👁 points cannot be Q. Feedback boxes (`v.fb.good/dev/next/reBy`):
  **Draft the feedback from my ticks** (in the browser) or **Improve the draft with AI**
  (callable `practicalFeedbackDraft`, falls back to the tick draft). The learner signs on the
  assessor's phone with a drawn signature only (`v.lsig`: response, comment, result shown).
  A draft is kept on the phone (`localStorage`) for sites without signal.
- **Oral questioning**: the learner's focus questions come first with ⭐, and the memo shows under
  each question for staff (never saved into the learner's record).
- **Student monitor → student → Unit standards**: new **Practical** column with status (Learning,
  Guide open, Prepared, Booked, Observed, Signed) and buttons Prep guide / Observe / Oral.
- **PoE PDF** section 5: the preparation guide record, every ticked point, feedback and the learner's
  response and signature.

## Switching on the AI draft

No rules change. Deploy one function from Cloud Shell (`~/lwec`, after `git pull`):

    firebase deploy --only functions:practicalFeedbackDraft --project lwec-field-logbook

Until then the button uses the draft from the ticks.
