#!/bin/bash
# Adds the Professional Hunter programme (PH, 10 Dec 2026) to the Firestore and Storage rules that are LIVE right now,
# and publishes them: PH students may enter only the portal course us12day (LWEC's 12-Day Professional Hunter Nature
# Conservation Course, 30 modules, not SAQA 58930); SAQA 71549 students never enter us12day.
# Everything else that is live is kept exactly as it is. Safe to run twice.
# Needs the Dangerous Game Site Guide rules (deploy-dgsg-rules.sh) to be live first.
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
OLD = "'us8478d', 'us8440d', 'us8460d']))\n"
NEW = "'us8478d', 'us8440d', 'us8460d', 'us12day']))\n"
OLD2 = """        || (p == 'DGSG2' && cid in ['us335797', 'us8478d', 'us8440d', 'us8460d']);"""
NEW2 = """        || (p == 'DGSG2' && cid in ['us335797', 'us8478d', 'us8440d', 'us8460d'])
        || (p == 'PH' && cid in ['us12day']);"""
changed = False; out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'PH'" in src:
        print('%s: Professional Hunter programme already live, keeping it as it is.' % what.capitalize())
    elif src.count(OLD) == 1 and src.count(OLD2) == 1:
        src = src.replace(OLD, NEW).replace(OLD2, NEW2); changed = True
        print('%s: adding the Professional Hunter programme.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the Dangerous Game Site Guide rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. PH RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "PH RULES DONE"
fi

# Create the portal course us12day (30 modules, open order: no module waits for the one before, because the
# course is taught in class in the facilitator's order). Visible to Professional Hunter students only (rules above).
# If it already exists, nothing is changed.
python3 - "$P" "$T" <<'PY'
import sys, json, urllib.request, urllib.error
P, T = sys.argv[1], sys.argv[2]
TITLES = [
 "History in the Making",
 "Hunting Ethics",
 "Professional Hunting Administration",
 "Hunt Economics",
 "Marketing and Promotion",
 "Client Relations and Pre-Hunt Planning",
 "Hunting with the Client",
 "Hunting Techniques",
 "Hunting Methods",
 "Spoor Identification",
 "Tracking Techniques",
 "Shot Placement",
 "Trophy Photography",
 "Trophy Skinning and Handling",
 "Trophy Estimation",
 "Rowland Ward Measuring",
 "SCI Measuring System",
 "Firearms and Ammunition",
 "Ballistics",
 "Sighting of the Rifle",
 "Rifle Handling",
 "Bird Hunting and Shotgun Actions",
 "Bow Hunting",
 "Hunting Facilities",
 "Hunting Equipment",
 "First Aid Basics",
 "Nature General and Biodiversity",
 "Species Identification (with Snakes, Scorpions and Spiders)",
 "Provincial Legislation",
 "National Legislation"
]
body = {'fields': {
  'title': {'stringValue': '12-Day Professional Hunter Nature Conservation Course'}, 'code': {'stringValue': 'PH12DAY'},
  'nmods': {'integerValue': str(len(TITLES))}, 'order': {'integerValue': '60'},
  'published': {'booleanValue': True}, 'open': {'booleanValue': True},
  'titles': {'arrayValue': {'values': [{'stringValue': t} for t in TITLES]}}}}
url = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/courses/us12day?currentDocument.exists=false' % P
req = urllib.request.Request(url, data=json.dumps(body).encode(), method='PATCH',
  headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', 'x-goog-user-project': P})
try:
    urllib.request.urlopen(req); print('Portal course "12-Day Professional Hunter Nature Conservation Course" created (30 modules).')
except urllib.error.HTTPError as e:
    if e.code in (400, 409) and 'exist' in e.read().decode().lower(): print('Portal course us12day already exists, kept as it is.')
    else: sys.exit('Could not create the course (HTTP %s): the rules ARE published; add it in Course setup instead.' % e.code)
PY
echo "PH COURSE DONE"
