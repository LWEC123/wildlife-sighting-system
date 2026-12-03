#!/bin/bash
# Adds the New Venture Creation skills programme (NVC, QCTO curriculum 900026-000-01-00, 3 Dec 2026)
# to the Firestore and Storage rules that are LIVE right now, and publishes them. NVC students open
# only the portal course us900026 (the eight curriculum modules); SAQA 71549 students never see it.
# Everything else that is live is kept exactly as it is. Safe to run twice.
# Needs the Culture Site Guide rules (deploy-culture-rules.sh) to be live first.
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
OLD = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438']))
        || (p == 'NSG2' && cid in ['us8478', 'us8440', 'us8460'])
        || (p == 'NSG4' && cid in ['us335799', 'us246740', 'us335801', 'us255914', 'us335815', 'us335814', 'us335803'])
        || (p == 'CSG2' && cid in ['us8478c', 'us8438'])
        || (p == 'CSG4' && cid in ['us335802', 'us246740', 'us335801', 'us255914', 'us335803', 'us119869', 'us119877', 'us119870']);"""
NEW = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026']))
        || (p == 'NSG2' && cid in ['us8478', 'us8440', 'us8460'])
        || (p == 'NSG4' && cid in ['us335799', 'us246740', 'us335801', 'us255914', 'us335815', 'us335814', 'us335803'])
        || (p == 'CSG2' && cid in ['us8478c', 'us8438'])
        || (p == 'CSG4' && cid in ['us335802', 'us246740', 'us335801', 'us255914', 'us335803', 'us119869', 'us119877', 'us119870'])
        || (p == 'NVC' && cid in ['us900026']);"""
changed = False
out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'NVC'" in src:
        print('%s: New Venture Creation programme already live, keeping it as it is.' % what.capitalize())
    elif src.count(OLD) == 1:
        src = src.replace(OLD, NEW); changed = True
        print('%s: adding the New Venture Creation programme.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the Culture Site Guide rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. NVC RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "NVC RULES DONE"
fi

# Create the portal course for New Venture Creation (courses/us900026) with its eight module titles,
# hidden from students. Skipped if it already exists (nothing that is there is changed).
python3 - "$P" "$T" <<'PY'
import sys, json, urllib.request, urllib.error
P, T = sys.argv[1], sys.argv[2]
titles = ['KM-01 Introduction to entrepreneurship', 'KM-02 Developing a new business idea', 'PM-01 Explore opportunities for a new business',
          'KM-04 Basic financial management', 'PM-02 Costing, pricing and basic bookkeeping', 'KM-03 Business plan, marketing and customer services',
          'KM-05 Ethical communication and negotiation', 'PM-03 Prepare a basic business plan']
body = {'fields': {
  'title': {'stringValue': 'New Venture Creation (QCTO curriculum 900026-000-01-00, 32 credits)'},
  'code': {'stringValue': 'SP900026'},
  'nmods': {'integerValue': '8'},
  'published': {'booleanValue': False},
  'titles': {'arrayValue': {'values': [{'stringValue': t} for t in titles]}}}}
url = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/courses/us900026?currentDocument.exists=false' % P
req = urllib.request.Request(url, data=json.dumps(body).encode(), method='PATCH',
  headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', 'x-goog-user-project': P})
try:
    urllib.request.urlopen(req); print('Portal course "New Venture Creation" created (8 modules, hidden from students).')
except urllib.error.HTTPError as e:
    if e.code in (400, 409) and 'exist' in e.read().decode().lower(): print('Portal course "New Venture Creation" already exists, kept as it is.')
    else: sys.exit('Could not create the portal course (HTTP %s). The rules ARE published; add the course in Course setup instead.' % e.code)
PY
echo "NVC COURSE DONE"
