# 🧭 Gap plan (every course)

Zeriah, 20 Dec 2026: "Competent" alone hides the weak points. Every learner gets a personal gap plan so
that they leave fully competent in every outcome.

## What counts as a gap
Any outcome (test tag such as `KM01-IAC0201` or `SO1-AC2`) below **60%** (`GAP_PCT`) in the latest marked
online test of its module. It works for every course that tags its test questions.

## Timing
- A gap opens as soon as a test is marked. The learner closes it alongside the next module; it never blocks progress.
- The **assessor report cannot be signed Competent** while a gap is still open.
- Learners who already finished all modules close their gaps during the practical stage (NVC: Practical NVC), before the panel.

## Learner (course page, "My gap plan")
1. **Read it again**: Guide / Presentation buttons open the PDF at the page that teaches the outcome. The page is found
   in the browser: the guide's "IAC ... covered in KT..." table points to the section heading; otherwise the KT heading
   with the same number, the outcome code, or the page with most of the outcome's words.
2. **Answer again**: the questions on that outcome where marks were lost (with the assessor's tip, never the memo),
   plus one "in your own words, with an example" question. Saved in `progress/<cid>_<uid>.gaps.<tag>`.

**On paper (26 Dec 2026):** under every answer the learner can press **📷 Upload a photo of my written answer** (up to 4 photos),
instead of typing or next to it. A photo counts as the answer. It is made smaller on the phone (2400 pixels, no location data),
goes straight to the learner's evidence folder, and stays with the answer when the page is closed before **Hand in**.
Saved as `ans[i].p` and `ownP` (`[{path, url}]`). Online tests stay typed.

## Assessor (Student monitor › learner › Outcomes)
- Table of gaps with the learner's answers. **✔ Gap closed** (how: written answers, oral, practical observation,
  other evidence; a note is required) or **↻ Try again** (note to the learner). Saved in `results/<cid>_<uid>.gaps.<tag>`
  and `gapLog` (staff only).
- Student monitor shows "🧭 n gap answers to check".
- Oral questioning puts questions on open gaps first and adds one for a gap no loaded question covers.
- The PoE PDF has a page "7. Gap plan: weak outcomes and how they were closed".
- Class view: "🧭 Gap plans: outcomes students most often need help with". When many learners share a gap, improve that
  part of the material and record it in the learner feedback change log (QMS evidence).

No rules or Cloud Functions to deploy: learners already write their own progress doc and staff their results doc.

## Test
`functions/test/gap-ui-check.js` (emulators, a copy of the portal wired to them on 127.0.0.1:8765).

`functions/test/gap-photo-ui-check.js` does the same for photos of written answers.

Since 26 Dec 2026 assessors check gap answers on the "Work to check" page, with suggestions: see `docs/work-to-check.md`.
