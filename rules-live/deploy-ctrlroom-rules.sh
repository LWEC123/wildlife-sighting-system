#!/bin/bash
# Adds the Control room part (🎛️ Control room tab: ctrlroom/ in Firestore) to the Firestore
# rules that are LIVE right now, publishes them, and gives the three people who may open the
# Control room access (control: true on their staff record). Storage rules are not touched.
# Everything already live is kept exactly as it is. Safe to run twice.
#   bash rules-live/deploy-ctrlroom-rules.sh
set -e
cd "$(dirname "$0")/.."
P=lwec-field-logbook
# Staff logins (uids) of Zeriah Wessels, D.P.J. (Pieter) Steyn and C.S. (Craig) Wessels.
CTRL_UIDS="zkcsTPp5sgUvnhsaIWXlAymOXYi1 nXLcWd6HrjfeU88PEDB0PFvAwRi1 cRIoX7jJO0fwxkhBDsrIs0rdYVt2"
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
part = open('rules-live/ctrlroom-firestore.part').read()
if 'match /ctrlroom/' in fs:
    print('Firestore: Control room part already live, keeping it as it is.')
else:
    if 'function isFullMentor()' not in fs:
        sys.exit('STOPPED: the live Firestore rules have no isFullMentor(). Nothing was changed.')
    body = fs.rstrip()
    if not body.endswith('}') or body.count('match /databases/{database}/documents') != 1:
        sys.exit('STOPPED: the live Firestore rules do not look as expected. Nothing was changed.')
    i = body[:-1].rstrip()
    assert i.endswith('}'); i = i[:-1].rstrip()
    fs = i + '\n\n' + part + '  }\n}\n'
    print('Firestore: adding the Control room part (ctrlroom).')
open('.rules-out/firestore.rules', 'w').write(fs)
PY
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' | head -60 || true
# firebase.rules.json points at .rules-out/firestore.rules (the live rules plus this part).
firebase deploy --config firebase.rules.json --project $P --only firestore:rules
# Give the three logins access (only adds the 'control' field; the staff record must exist).
for SUID in $CTRL_UIDS; do
  curl -s -o /dev/null -w "Control room access for $SUID: HTTP %{http_code}\n" -X PATCH -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
    "https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents/mentors/$SUID?updateMask.fieldPaths=control&currentDocument.exists=true" \
    -d '{"fields":{"control":{"booleanValue":true}}}'
done
echo "CONTROL ROOM RULES DONE. Now open the portal, click 🎛️ Control room and upload the handbook file."
