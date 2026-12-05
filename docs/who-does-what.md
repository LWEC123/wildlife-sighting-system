# Who does what (LWEC staff flow)

Added 5 Dec 2026. The School Director sees all of it live on the portal tab
**👥 Who must do what** (director only, badge = roles with work waiting too long) and in the
daily 07:00 email ("👥 Who must do what").

| Role | Who | What they do | Where | On time |
|---|---|---|---|---|
| 🧑‍🏫 Facilitator | set per student on the Student monitor | Keeps students moving: checks students quiet 7+ days, phones those still away after the portal's two reminder emails, notes the call in the Learner support log | Student monitor | quiet 14+ days = ⚠️ |
| ✍️ Assessor | CATHSSETA-registered assessors | Marks handed-in tests, accepts or returns evidence, signs PoE forms (plan, induction, module feedback, observations, final report) | Marking, To sign | 3 days (a test waiting blocks the next module) |
| 🔎 Moderator | CATHSSETA-registered, not the assessor of that student | Moderates and signs each unit standard after the assessor's final report | To sign | — |
| 🦁 Field mentor | the name the student typed as "mentor" (matched to a staff account) | Checks and signs Field Logbook entries and weekly wildlife-sightings summaries | Field Logbook › Students › ✍️ To sign; Field records › 📅 Weekly | 3 days; emailed when new, reminded every 3 days |
| 💬 Course staff | any staff member | Answers student suggestions and corrections (species names, ideas, problems) and closes them; fixes real species errors | Field records › 💬 Suggestions | 3 days |
| 🎓 School Director | admin | Watches 👥 Who must do what, fixes "not linked" rows (facilitator or mentor name), steps in where ⚠️ shows | Portal | daily |

## Mentor emails
Cloud Function `mentorSignReminders` (weekdays 08:00 SAST, `functions/signqueue.js`): each field
mentor gets one email listing their students' records waiting for a signature when something new
waits, and a reminder every 3 days while something has waited 3+ days. Items whose mentor name
matches nobody are listed in the director's daily email instead.

## Switch on (Cloud Shell)
```bash
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss
cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:mentorSignReminders,functions:dailySummary --project lwec-field-logbook
```

## Student suggestions (5 Dec 2026)
Students send corrections and ideas from the app (💬 under Save, or "Something wrong with this
species?") or Field records › 💬 Suggestions. Staff write a short answer and tap a status
(👍 Thank you / 🛠️ We will do it / ✅ Done / ⏸️ Not now); the student sees it on Suggestions, in the
app, and gets one email per answer (Cloud Function `feedbackReplyEmail`). Staff are never emailed
about suggestions: open ones show on 👥 Who must do what, and in the daily summary ONLY when one is
new (24 h) or has waited 3+ days (⚠️). No suggestions = nothing in the email.

Switch on (rules, then the two functions):
```bash
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-feedback-rules.sh && cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:feedbackReplyEmail,functions:dailySummary --project lwec-field-logbook
```
