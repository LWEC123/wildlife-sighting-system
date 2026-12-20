#!/bin/bash
# Online tests (20 Dec 2026): a first attempt may use the version whose tests doc has first:true
# (version A when the field is missing, so nothing changes for courses that never set an order).
# Lets staff bring in a corrected Version C while attempts already written on Version A keep their paper.
# Patches the LIVE Firestore rules and publishes them; everything else is kept exactly as it is. Safe to run twice.
set -e
cd "$(dirname "$0")/.."
P=lwec-field-logbook
T=$(gcloud auth print-access-token)
rel=$(curl -s -H "Authorization: Bearer $T" "https://firebaserules.googleapis.com/v1/projects/$P/releases/cloud.firestore" | python3 -c 'import sys,json;print(json.load(sys.stdin)["rulesetName"])')
mkdir -p .rules-out
curl -s -H "Authorization: Bearer $T" "https://firebaserules.googleapis.com/v1/$rel" | python3 -c 'import sys,json;print(json.load(sys.stdin)["source"]["files"][0]["content"])' > .rules-out/live-firestore.rules
python3 - <<'PY'
import sys
src=open('.rules-out/live-firestore.rules').read()
A1="            && (resource.data.ver == 'A' || hadNyc(resource.data.cid, resource.data.mid)));\n"
B1="            && (resource.data.get('first', resource.data.ver == 'A') == true || hadNyc(resource.data.cid, resource.data.mid)));\n"
A2="        && ((request.resource.data.att == 1 && request.resource.data.ver == 'A')\n"
B2="        && ((request.resource.data.att == 1\n             && get(/databases/$(database)/documents/tests/$(request.resource.data.cid + '_' + request.resource.data.mid + '_' + request.resource.data.ver)).data.get('first', request.resource.data.ver == 'A') == true)\n"
if "get('first', resource.data.ver == 'A')" in src: print('Firestore: test order rule already live.'); open('.rules-out/changed','w').write(''); sys.exit(0)
if src.count(A1)!=1 or src.count(A2)!=1: sys.exit('STOPPED: the live online-test rules do not look as expected. Nothing was changed.')
open('.rules-out/firestore.rules','w').write(src.replace(A1,B1).replace(A2,B2)); open('.rules-out/changed','w').write('1')
print('Firestore: adding the test order rule.')
PY
if [ ! -s .rules-out/changed ]; then echo "Nothing to publish. TEST ORDER RULE DONE"; exit 0; fi
diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules
echo "TEST ORDER RULE DONE"
