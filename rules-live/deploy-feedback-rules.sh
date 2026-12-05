#!/bin/bash
# Adds the "Student suggestions and corrections" part (feedback) to the Firestore rules that are
# LIVE right now and publishes them. Everything already live is kept exactly as it is. Storage
# rules are not touched. Safe to run twice: if the part is already live, nothing changes.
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
python3 - <<'PY'
import sys
fs = open('.rules-out/live-firestore.rules').read()
part = open('rules-live/feedback-firestore.part').read()
if 'match /feedback/' in fs:
    print('Firestore: suggestions part already live, nothing to do.')
    open('.rules-out/firestore.rules', 'w').write(fs)
    open('.rules-out/SKIP', 'w').write('1')
    sys.exit(0)
if 'match /weekly/' not in fs:
    sys.exit('STOPPED: run deploy-fieldrec2-rules.sh first. Nothing was changed.')
if 'function isCourseStaff()' not in fs:
    sys.exit('STOPPED: the live Firestore rules have no isCourseStaff(). Nothing was changed.')
body = fs.rstrip()
if not body.endswith('}') or body.count('match /databases/{database}/documents') != 1:
    sys.exit('STOPPED: the live Firestore rules do not look as expected. Nothing was changed.')
i = body[:-1].rstrip()
assert i.endswith('}'); i = i[:-1].rstrip()
open('.rules-out/firestore.rules', 'w').write(i + '\n\n' + part + '  }\n}\n')
print('Firestore: adding student suggestions (feedback).')
PY
if [ -f .rules-out/SKIP ]; then rm -f .rules-out/SKIP; echo "SUGGESTIONS RULES DONE (already live)"; exit 0; fi
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' | head -40 || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules
echo "SUGGESTIONS RULES DONE"
