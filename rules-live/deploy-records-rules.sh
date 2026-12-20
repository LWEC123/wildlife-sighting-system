#!/bin/bash
# Adds the Results register part (🔒 Results register tab: privrecs, privviews, records/ folder)
# to the Firestore and Storage rules that are LIVE right now, publishes them, and gives the
# three people who may see the register access (records: true on their staff record).
# Everything already live is kept exactly as it is. Safe to run twice.
#   bash rules-live/deploy-records-rules.sh
set -e
cd "$(dirname "$0")/.."
P=lwec-field-logbook
# Staff logins (uids) of Zeriah Wessels, D.P.J. (Pieter) Steyn and C.S. (Craig) Wessels.
RECORDS_UIDS="zkcsTPp5sgUvnhsaIWXlAymOXYi1 nXLcWd6HrjfeU88PEDB0PFvAwRi1 cRIoX7jJO0fwxkhBDsrIs0rdYVt2"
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
fs = open('.rules-out/live-firestore.rules').read()
st = open('.rules-out/live-storage.rules').read()
rfs = open('rules-live/records-firestore.part').read()
rst = open('rules-live/records-storage.part').read()
if 'match /privrecs/' in fs:
    print('Firestore: Results register part already live, keeping it as it is.')
else:
    if 'function isFullMentor()' not in fs:
        sys.exit('STOPPED: the live Firestore rules have no isFullMentor(). Nothing was changed.')
    body = fs.rstrip()
    if not body.endswith('}') or body.count('match /databases/{database}/documents') != 1:
        sys.exit('STOPPED: the live Firestore rules do not look as expected. Nothing was changed.')
    i = body[:-1].rstrip()
    assert i.endswith('}'); i = i[:-1].rstrip()
    fs = i + '\n\n' + rfs + '  }\n}\n'
    print('Firestore: adding the Results register part (privrecs, privviews).')
if 'match /records/{file}' in st:
    print('Storage: Results register part already live, keeping it as it is.')
else:
    k = '    match /{all=**} {'
    if st.count(k) != 1 or 'function signedIn()' not in st:
        sys.exit('STOPPED: the live Storage rules do not look as expected. Nothing was changed.')
    st = st.replace(k, rst + '\n' + k)
    print('Storage: adding the Results register part (records/ folder).')
open('.rules-out/firestore.rules', 'w').write(fs)
open('.rules-out/storage.rules', 'w').write(st)
PY
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' | head -60 || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' | head -40 || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
# Give the three logins access (only adds the 'records' field; the staff record must exist).
for SUID in $RECORDS_UIDS; do
  curl -s -o /dev/null -w "Results register access for $SUID: HTTP %{http_code}\n" -X PATCH -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
    "https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents/mentors/$SUID?updateMask.fieldPaths=records&currentDocument.exists=true" \
    -d '{"fields":{"records":{"booleanValue":true}}}'
done
echo "RESULTS REGISTER RULES DONE"
