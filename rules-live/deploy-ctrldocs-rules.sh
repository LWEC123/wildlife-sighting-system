#!/bin/bash
# Adds the Control room documents part (ctrldocs/ in Firestore and Storage: the PDF and Word
# files behind the handbook's Open / Download buttons) to the rules that are LIVE right now,
# and publishes them. Run after deploy-ctrlroom-rules.sh (it uses ctrlStaff()/ctrlAdmin()).
# Everything already live is kept exactly as it is. Safe to run twice.
#   bash rules-live/deploy-ctrldocs-rules.sh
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
fs = open('.rules-out/live-firestore.rules').read()
st = open('.rules-out/live-storage.rules').read()
rfs = open('rules-live/ctrldocs-firestore.part').read()
rst = open('rules-live/ctrldocs-storage.part').read()
if 'match /ctrldocs/' in fs:
    print('Firestore: Control room documents part already live, keeping it as it is.')
else:
    if 'function ctrlAdmin()' not in fs:
        sys.exit('STOPPED: run deploy-ctrlroom-rules.sh first (no ctrlAdmin() in the live rules). Nothing was changed.')
    body = fs.rstrip()
    if not body.endswith('}') or body.count('match /databases/{database}/documents') != 1:
        sys.exit('STOPPED: the live Firestore rules do not look as expected. Nothing was changed.')
    i = body[:-1].rstrip()
    assert i.endswith('}'); i = i[:-1].rstrip()
    fs = i + '\n\n' + rfs + '  }\n}\n'
    print('Firestore: adding the Control room documents part (ctrldocs).')
if 'match /ctrldocs/{file}' in st:
    print('Storage: Control room documents part already live, keeping it as it is.')
else:
    k = '    match /{all=**} {'
    if st.count(k) != 1 or 'function signedIn()' not in st:
        sys.exit('STOPPED: the live Storage rules do not look as expected. Nothing was changed.')
    st = st.replace(k, rst + '\n' + k)
    print('Storage: adding the Control room documents part (ctrldocs/ folder).')
open('.rules-out/firestore.rules', 'w').write(fs)
open('.rules-out/storage.rules', 'w').write(st)
PY
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' | head -60 || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' | head -40 || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "CONTROL ROOM DOCUMENTS RULES DONE. Now upload the Control room files folder in the 🎛️ Control room tab."
