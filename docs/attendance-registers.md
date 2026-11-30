# Attendance registers

CATHSSETA asks to see attendance registers at site visits. LWEC learners study online, so the
LWEC Learning Portal keeps the register by itself from what it already records:

| Record | Where | Since |
|---|---|---|
| Every sign-in: start time, last activity, active seconds, phone or computer | `sessions/<id>` | 25 Nov 2026 |
| Active seconds per module per day (South African date) | `progress/<cid>_<uid>.days.<YYYY-MM-DD>.<module>` (`_` = the unit standard page) | 30 Nov 2026 |
| What was opened, watched and handed in, with times | `progress/<cid>_<uid>.mods` | 25 Nov 2026 |
| Uploads | `evidence` | 25 Nov 2026 |

Active time stops after 10 idle minutes and while the page is hidden. All times are server times.

## Staff (Student monitor → 🗓️ Attendance registers)

- Pick a month. The screen shows the class register: one line per learner, one column per day,
  active minutes in each cell, days and total time, and whether the learner confirmed.
- **Class register (PDF)**: the same, as an A4 landscape page with the facilitator's signature.
- **Each learner's register (PDF)**: the class register plus a page per learner, one line per day:
  signed in, last active, active time, modules and work done, device, and both signatures.
- **Sign this month's registers**: once a month is over, the facilitator signs once for every
  learner who attended (`poeA/prog_<uid>.att.<YYYY-MM>`, with the days and time signed for).
- The programme picker at the top limits the register to one programme.

## Learners (on every unit standard page → 🗓️ My attendance register)

Learners see their days and module time per month. Once a month is over they check it and sign
(`poeL/prog_<uid>.att.<YYYY-MM>`). Learners cannot read the sign-in list itself, so their view
shows days and module time; the staff register adds the sign-in times.

## PoE

The full PoE PDF has a page "1. Attendance register" after section 1: every day the learner
attended, grouped by month, with the learner's and the facilitator's signatures.

No database rules change is needed: learners already write their own progress and `poeL/prog_<uid>`,
and staff write `poeA`.
