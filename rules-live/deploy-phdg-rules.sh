#!/bin/bash
# Adds the Professional Hunter: Dangerous Game skills programme (PHDG, 30 Dec 2026, CATHSSETA HUNT/PROFHUNTDANG/4/0060:
# us335797 shared with SAQA 71549, plus us246415 and us246417) to the Firestore and Storage rules that are LIVE right
# now, and publishes them. SAQA 71549 students never see us246415 or us246417.
# Everything else that is live is kept exactly as it is. Safe to run twice.
# Needs the second-programme rules (deploy-extra-rules.sh) to be live first.
set -e
cd "$(dirname "$0")/.."
P=lwec-field-logbook
T=$(gcloud auth print-access-token)
get() {
  local rel
  rel=$(curl -s -H "Authorization: Bearer $T" "https://firebaserules.googleapis.com/v1/projects/$P/releases/$1" \
    | python3 -c 'import sys,json;print(json.load(sys.stdin)["rulesetName"])')
  curl -s -H "Authorization: Bearer $T" "https://firebaserules.googleapis.com/v1/$rel" \
    | python3 -c 'import sys,json;print(json.load(sys.stdin)["source"]["files"][0]["content"])'
}
mkdir -p .rules-out
get cloud.firestore > .rules-out/live-firestore.rules
get "firebase.storage/$P.firebasestorage.app" > .rules-out/live-storage.rules
python3 - <<'PY'
import sys
SWAPS = [
 ("'us8460d', 'us12day']))", "'us8460d', 'us12day', 'us246415', 'us246417']))"),
 ("        || (p == 'PH' && cid in ['us12day']);", """        || (p == 'PH' && cid in ['us12day'])
        || (p == 'PHDG' && cid in ['us335797', 'us246415', 'us246417']);"""),
 ("        || ('PH' in l && progAllows('PH', cid));", "        || ('PH' in l && progAllows('PH', cid)) || ('PHDG' in l && progAllows('PHDG', cid));")]
changed = False; out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'PHDG'" in src:
        print('%s: PH Dangerous Game programme already live, keeping it as it is.' % what.capitalize())
    elif all(src.count(a) == 1 for a, b in SWAPS):
        for a, b in SWAPS: src = src.replace(a, b)
        changed = True; print('%s: adding the PH Dangerous Game programme.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the second-programme rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. PHDG RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "PHDG RULES DONE"
fi

# Create the two new portal courses with their module titles, hidden from students. us335797 is already on the portal.
# A course that already exists is skipped (nothing that is there is changed).
python3 - "$P" "$T" <<'PY'
import sys, json, urllib.request, urllib.error
P, T = sys.argv[1], sys.argv[2]
COURSES = [
 {
  "cid": "us246415",
  "code": "US246415",
  "title": "US 246415: Plan a dangerous game hunt",
  "order": 48,
  "titles": [
   "The dangerous game species: identification, sex and age",
   "Habitats, food and water of dangerous game",
   "Behaviour and warning signs",
   "Wounded dangerous game and the professional hunter's response",
   "How dangerous game uses plants for cover and food",
   "The law of a dangerous game hunt",
   "Rifle, ammunition and marksmanship",
   "Planning and preparing the hunt for the client",
   "Final assessment: plan a dangerous game hunt"
  ]
 },
 {
  "cid": "us246417",
  "code": "US246417",
  "title": "US 246417: Pursue a dangerous game quarry",
  "order": 49,
  "titles": [
   "The client's wishes and the hunt",
   "Selecting the right animal: age, sex and trophy",
   "Knowing the quarry: rifle, behaviour, anatomy and ecology",
   "Tracking, wind, cover and the approach",
   "Hunting hours, alcohol and a low-impact hunt",
   "Vital areas and shot placement",
   "The clean kill: distance, field shooting and a safe background",
   "The follow-up and emergencies",
   "Judging the hunt and improving the next one",
   "Final assessment: pursue a dangerous game quarry"
  ]
 }
]
bad = 0
for c in COURSES:
    body = {'fields': {
      'title': {'stringValue': c['title']}, 'code': {'stringValue': c['code']},
      'nmods': {'integerValue': str(len(c['titles']))}, 'order': {'integerValue': str(c['order'])},
      'published': {'booleanValue': False},
      'titles': {'arrayValue': {'values': [{'stringValue': t} for t in c['titles']]}}}}
    url = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/courses/%s?currentDocument.exists=false' % (P, c['cid'])
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method='PATCH',
      headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', 'x-goog-user-project': P})
    try:
        urllib.request.urlopen(req); print('Portal course "%s" created (%d modules, hidden from students).' % (c['title'], len(c['titles'])))
    except urllib.error.HTTPError as e:
        if e.code in (400, 409) and 'exist' in e.read().decode().lower(): print('Portal course "%s" already exists, kept as it is.' % c['title'])
        else: bad += 1; print('Could not create "%s" (HTTP %s): add it in Course setup instead.' % (c['title'], e.code))
if bad: sys.exit('The rules ARE published; %d course(s) must be added in Course setup.' % bad)
PY
echo "PHDG COURSES DONE"
