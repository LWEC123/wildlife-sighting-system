#!/bin/bash
# Adds the Dangerous Game Site Guide NQF 4 skills programme (DGSG4, CATHSSETA TG/DANGAMSITEGD/4/0044, 8 Dec 2026)
# to the Firestore and Storage rules that are LIVE right now, and publishes them. DGSG4 students open only
# us335797 (shared with SAQA 71549) and the dangerous game versions us335799d, us246740d, us335801d and
# us255914d, which SAQA 71549 students never see.
# Everything else that is live is kept exactly as it is. Safe to run twice.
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
OLD = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026']))"""
NEW = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026', 'us335799d', 'us246740d', 'us335801d', 'us255914d']))"""
OLD2 = """        || (p == 'NVC' && cid in ['us900026']);"""
NEW2 = """        || (p == 'NVC' && cid in ['us900026'])
        || (p == 'DGSG4' && cid in ['us335797', 'us335799d', 'us246740d', 'us335801d', 'us255914d']);"""
changed = False
out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'DGSG4'" in src:
        print('%s: Dangerous Game Site Guide NQF 4 programme already live, keeping it as it is.' % what.capitalize())
    elif src.count(OLD) == 1 and src.count(OLD2) == 1:
        src = src.replace(OLD, NEW).replace(OLD2, NEW2); changed = True
        print('%s: adding the Dangerous Game Site Guide NQF 4 programme.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the New Venture Creation rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. DGSG4 RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "DGSG4 RULES DONE"
fi

# Create the portal course for US 335797 (courses/us335797) with its twelve module titles,
# hidden from students. Skipped if it already exists (nothing that is there is changed).
python3 - "$P" "$T" <<'PY'
import sys, json, urllib.request, urllib.error
P, T = sys.argv[1], sys.argv[2]
titles = ['Walking with dangerous game: the guide, the law and the experience', 'Assessing the terrain and the conditions before the walk',
          'Equipment for the safety and comfort of guests', 'The potentially dangerous animals of your area',
          'Planning the route, the back-up and the guest information brochure', 'Reading animal behaviour for human safety',
          'Other animals and the spatial zones of animals', 'The pre-trail briefing and leading the group',
          'The viewing experience: commentary, approach, viewing and leaving', 'Avoiding and defusing confrontation, and the emergency plan',
          'Firearm action drills in the event of an attack', 'Final assessment: putting it all together']
body = {'fields': {
  'title': {'stringValue': 'US 335797: Conduct a guided experience to view potentially dangerous animals'},
  'code': {'stringValue': 'US335797'},
  'nmods': {'integerValue': '12'},
  'order': {'integerValue': '18'},
  'published': {'booleanValue': False},
  'titles': {'arrayValue': {'values': [{'stringValue': t} for t in titles]}}}}
url = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/courses/us335797?currentDocument.exists=false' % P
req = urllib.request.Request(url, data=json.dumps(body).encode(), method='PATCH',
  headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', 'x-goog-user-project': P})
try:
    urllib.request.urlopen(req); print('Portal course "US 335797" created (12 modules, hidden from students).')
except urllib.error.HTTPError as e:
    if e.code in (400, 409) and 'exist' in e.read().decode().lower(): print('Portal course "US 335797" already exists, kept as it is.')
    else: sys.exit('Could not create the portal course (HTTP %s). The rules ARE published; add US 335797 in Course setup instead.' % e.code)
PY
echo "DGSG4 COURSE DONE"
