#!/bin/bash
# Adds the Dangerous Game Site Guide NQF 2 and NQF 4 skills programmes (DGG2, DGG4; 8 Dec 2026) to the Firestore
# and Storage rules that are LIVE right now, and publishes them. DGG2 students open us335797 + us8478, us8440, us8460;
# DGG4 students open us335797 + us335799, us246740, us335801, us255914. US 335797 is a 71549 elective, so 71549 students
# keep seeing it. Everything else that is live is kept exactly as it is. Safe to run twice.
# Needs the New Venture Creation rules (deploy-nvc-rules.sh) to be live first.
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
OLD = """        || (p == 'NVC' && cid in ['us900026']);"""
NEW = """        || (p == 'NVC' && cid in ['us900026'])
        || (p == 'DGG2' && cid in ['us335797', 'us8478', 'us8440', 'us8460'])
        || (p == 'DGG4' && cid in ['us335797', 'us335799', 'us246740', 'us335801', 'us255914']);"""
changed = False
out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'DGG2'" in src:
        print('%s: Dangerous Game Site Guide programmes already live, keeping them as they are.' % what.capitalize())
    elif src.count(OLD) == 1:
        src = src.replace(OLD, NEW); changed = True
        print('%s: adding the Dangerous Game Site Guide programmes.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the New Venture Creation rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. DGG RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "DGG RULES DONE"
fi

# Create the portal course for US 335797 (courses/us335797) with its twelve module titles, hidden from students.
# Skipped if it already exists (nothing that is there is changed).
python3 - "$P" "$T" <<'PY'
import sys, json, urllib.request, urllib.error
P, T = sys.argv[1], sys.argv[2]
titles = ['Walking with Dangerous Game', 'Reading Terrain and Conditions', 'Equipment, Rifle and Ammunition', 'Dangerous Animals of Your Area', 'Routes, Back-up and the Guest Brochure', 'Warning Signs and Aggression', 'Other Animals and the Four Zones', 'Briefing, Formation and Commentary', 'Approach, View and Leave', 'Defusing Confrontation and the Emergency Plan', 'When to Shoot, Charges and Vital Areas', 'Shot Placement Practical and Final Assessment']
body = {'fields': {
  'title': {'stringValue': 'US 335797: Conduct a guided experience to view potentially dangerous animals (NQF 4, 15 credits)'},
  'code': {'stringValue': 'US335797'},
  'nmods': {'integerValue': '12'},
  'published': {'booleanValue': False},
  'titles': {'arrayValue': {'values': [{'stringValue': t} for t in titles]}}}}
url = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/courses/us335797?currentDocument.exists=false' % P
req = urllib.request.Request(url, data=json.dumps(body).encode(), method='PATCH',
  headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', 'x-goog-user-project': P})
try:
    urllib.request.urlopen(req); print('Portal course "US 335797" created (12 modules, hidden from students).')
except urllib.error.HTTPError as e:
    if e.code in (400, 409) and 'exist' in e.read().decode().lower(): print('Portal course "US 335797" already exists, kept as it is.')
    else: sys.exit('Could not create the portal course (HTTP %s). The rules ARE published; add the course in Course setup instead.' % e.code)
PY
echo "DGG COURSE DONE"
