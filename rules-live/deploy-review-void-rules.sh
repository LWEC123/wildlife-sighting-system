#!/bin/bash
# Sign-off register (coursereview): also allow kind 'void' (18 Dec 2026), the New material tab's 🗑️ Remove button.
# A void record names the sign-off it removes; nothing is changed or deleted. Patches the LIVE Firestore rules and
# publishes them; everything else is kept exactly as it is. Safe to run twice. Needs deploy-review-rules.sh live first.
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
A="        && request.resource.data.kind in ['signoff', 'release']\n"
B="        && request.resource.data.kind in ['signoff', 'release', 'void']\n"
C="        && (request.resource.data.kind == 'release' || request.resource.data.decision in ['approved', 'changes'])\n"
D="        && (request.resource.data.kind == 'release' || (request.resource.data.kind == 'void' && request.resource.data.signoff is string) || request.resource.data.decision in ['approved', 'changes'])\n"
if "'release', 'void']" in src: print('Firestore: Remove rule already live.'); open('.rules-out/changed','w').write(''); sys.exit(0)
if src.count(A)!=1 or src.count(C)!=1: sys.exit('STOPPED: the live sign-off rules do not look as expected. Nothing was changed.')
open('.rules-out/firestore.rules','w').write(src.replace(A,B).replace(C,D)); open('.rules-out/changed','w').write('1')
print('Firestore: adding the Remove (void) rule.')
PY
if [ ! -s .rules-out/changed ]; then echo "Nothing to publish. REMOVE RULE DONE"; exit 0; fi
diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules
echo "REMOVE RULE DONE"
