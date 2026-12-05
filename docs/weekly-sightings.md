# Field records: mentor comments and weekly sightings summaries

Added 5 Dec 2026 (Wildlife Sighting App review, items 10 and 11).

## What it does
- **Comments**: on Field records (`LWECFieldRecords.html`) mentors and staff add a comment under a
  student's sighting (`sightnotes/<auto id>`). The student sees it under that sighting.
- **Changes**: a student can change how many, males/females/young, habitat, where exactly and notes
  of their own sighting. Species, date and GPS cannot be changed. Changed sightings show
  "Changed by the student" (`editedAt`).
- **Weekly summary** (`weekly/<uid>_<monday>`): one per student for every finished week (Monday to
  Sunday) with sightings. Built by `functions/weekly.js`, which runs both in the page (when the
  student opens Field records) and in the Cloud Function `weeklySightings` (Mondays 05:00 SAST).
  Mentors comment and sign on the 📅 Weekly tab; a signed week is never changed.
- **PoE PDF**: page "2. Field records: weekly wildlife sightings".
- **Daily email** (`dailySummary`): section "🔭 Wildlife sightings".

## Switch it on (Cloud Shell, signed in as the college Google account)
```bash
cd ~ && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-fieldrec2-rules.sh
cd ~/wss/functions && npm ci && cd .. && firebase deploy --only functions:weeklySightings,functions:dailySummary --project lwec-field-logbook
```
The first line adds the rules (needs `deploy-fieldrec-rules.sh` to have been run before, which it
was on 5 Dec 2026). The second line deploys the Monday job and the daily email with the new section.

## Testing
```bash
cd functions && node test/weekly.test.js && node test/daily.test.js
```
