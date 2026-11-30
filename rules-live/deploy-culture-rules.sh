#!/bin/bash
# Adds the Culture Site Guide NQF 2 and NQF 4 skills programmes (CSG2, CSG4, 30 Nov 2026) to the Firestore and
# Storage rules that are LIVE right now, and publishes them. CSG2 students open the culture
# version of US 8478 (its own course, us8478c, separate from the Nature Site Guide us8478) and
# US 8438; SAQA 71549 and Nature Site Guide students never see either. CSG4 students open
# US 335802, 246740, 335801, 255914, 335803, 119869, 119870 (shared with 71549) and US 119877
# (CSG4 only, hidden from 71549).
# Everything else that is live is kept exactly as it is. Safe to run twice.
# Needs the programme rules (deploy-programme-rules.sh) to be live first.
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
OLD = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460']))
        || (p == 'NSG2' && cid in ['us8478', 'us8440', 'us8460'])
        || (p == 'NSG4' && cid in ['us335799', 'us246740', 'us335801', 'us255914', 'us335815', 'us335814', 'us335803']);"""
NEW = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us119877']))
        || (p == 'NSG2' && cid in ['us8478', 'us8440', 'us8460'])
        || (p == 'NSG4' && cid in ['us335799', 'us246740', 'us335801', 'us255914', 'us335815', 'us335814', 'us335803'])
        || (p == 'CSG2' && cid in ['us8478c', 'us8438'])
        || (p == 'CSG4' && cid in ['us335802', 'us246740', 'us335801', 'us255914', 'us335803', 'us119869', 'us119877', 'us119870']);"""
changed = False
out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'CSG4'" in src:
        print('%s: Culture Site Guide programmes already live, keeping them as they are.' % what.capitalize())
    elif src.count(OLD) == 1:
        src = src.replace(OLD, NEW); changed = True
        print('%s: adding the Culture Site Guide NQF 2 and NQF 4 programmes.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the programme rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Nothing to publish. CULTURE RULES DONE"; exit 0; fi
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "CULTURE RULES DONE"
