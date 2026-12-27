# Feedback change log ("you said, we did")

Asked by Zeriah on 19 Dec 2026 for NVC 900026 (works for every course). The portal already collects a
one-minute **module evaluation** after every module (see `module-feedback.md`). QCTO and CATHSSETA also want
to see that the college **acts** on feedback. The change log is that record.

## Where it is
Staff: **✍️ Assessment** menu › **🖊️ To sign** › **🛠 Feedback change log** (or **📊 Module evaluations by learners**, then scroll down).

- **➕ Log feedback and the action**: course, module (or whole course), where the feedback came from (learner
  evaluation, assessor, moderator, learner question or complaint, staff review, QCTO/SETA/employer), what was
  raised, what the college will do, date raised.
- Under each learner comment "What should the college improve" there is a **➕ log a change** link that fills
  the form in for you.
- **✔ Mark done**: what was changed, which document or version changed, date done.
- **⬇️ Download the change log**: a spreadsheet of every entry, for the QMS file or the site visit.

Entries are written once and can never be edited or deleted (marking done adds a second record), so the log is
trustworthy evidence. Data: Firestore `qmschange/<auto id>`, kind `open` or `done` (`ref` = the open entry).

## Switch it on (Cloud Shell, signed in as limpopowt@gmail.com)
```bash
rm -rf /tmp/wss && git clone -q --depth 1 https://github.com/LWEC123/wildlife-sighting-system /tmp/wss && bash /tmp/wss/rules-live/deploy-qmschange-rules.sh
```
It runs in `/tmp` because the Cloud Shell home disk is almost full.
Until the rules are live, the change log shows "permission-denied" and nothing else is affected.
