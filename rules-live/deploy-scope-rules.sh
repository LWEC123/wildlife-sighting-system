#!/bin/bash
# Staff course scope (20 Dec 2026, Zeriah): Johann Roos's staff login may ONLY assess the 12-Day Professional Hunter
# course (us12day) and is locked out of every other course, student and staff tool. Zeriah, Craig and Pieter keep
# full access (their staff records get no scope).
#
# What it does:
#  1. Fetches the Firestore and Storage rules that are LIVE right now.
#  2. Makes isMentor() (Firestore) and isCourseStaff()/staffOk() (Storage) false for a staff record that has a
#     'scope' list, so all existing staff rules refuse a limited login.
#  3. Adds scope-firestore.part / scope-storage.part: what a limited login may still open (its own courses only).
#  4. Publishes, then sets scope = ['us12day'] and progs = ['PH'] on Johann's staff record.
#  5. Updates the 7 server helpers so a limited login can use them only for its own courses.
# Everything else already live is kept exactly as it is. Safe to run twice.
#
# To give Johann full access again later: Firebase console > Firestore > mentors > his record > delete 'scope'.
#
# Runs from /tmp (Cloud Shell's home disk is full):
#   cd /tmp && rm -rf wss && git clone -q https://github.com/LWEC123/wildlife-sighting-system.git wss && bash wss/rules-live/deploy-scope-rules.sh
set -e
cd "$(dirname "$0")/.."
P=lwec-field-logbook
# Johann Roos's STAFF login (roosj791+staff@gmail.com). His other login (roosj791@gmail.com) is a student and is not touched.
JOHANN_UID="PQrG7tJrwuXJHfvkRwdZ6A6jLuR2"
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
pfs = open('rules-live/scope-firestore.part').read()
pst = open('rules-live/scope-storage.part').read()
changed = False

# ---- Firestore ----
OLD_M = """    function isMentor() {
      return signedIn()
        && exists(/databases/$(database)/documents/mentors/$(request.auth.uid));
    }
"""
NEW_M = """    function isMentor() {
      return signedIn()
        && exists(/databases/$(database)/documents/mentors/$(request.auth.uid))
        && get(/databases/$(database)/documents/mentors/$(request.auth.uid)).data.get('scope', null) == null;
    }
"""
if 'function scopedStaff()' in fs:
    print('Firestore: course scope already live, keeping it as it is.')
else:
    body = fs.rstrip()
    if fs.count(OLD_M) != 1 or not body.endswith('}') or body.count('match /databases/{database}/documents') != 1:
        sys.exit('STOPPED: the live Firestore rules do not look as expected. Nothing was changed.')
    fs = fs.replace(OLD_M, NEW_M)
    body = fs.rstrip()
    i = body[:-1].rstrip()
    assert i.endswith('}'); i = i[:-1].rstrip()
    fs = i + '\n\n' + pfs + '  }\n}\n'
    changed = True
    print('Firestore: limited staff logins (scope) lose general staff access; adding what they may still open.')

# ---- Storage ----
OLD_C = """        && firestore.get(/databases/(default)/documents/mentors/$(request.auth.uid)).data.get('level', 'full') == 'full';
    }
"""
NEW_C = """        && firestore.get(/databases/(default)/documents/mentors/$(request.auth.uid)).data.get('level', 'full') == 'full'
        && firestore.get(/databases/(default)/documents/mentors/$(request.auth.uid)).data.get('scope', null) == null;
    }
"""
OLD_S = "      return m != null && m.data.get('level', 'full') == 'full'\n        && !firestore.exists("
NEW_S = "      return m != null && m.data.get('level', 'full') == 'full' && m.data.get('scope', null) == null\n        && !firestore.exists("
K = '    match /{all=**} {'
if 'function scopedOk(' in st:
    print('Storage: course scope already live, keeping it as it is.')
else:
    if st.count(OLD_C) != 1 or st.count(K) != 1:
        sys.exit('STOPPED: the live Storage rules do not look as expected. Nothing was changed.')
    st = st.replace(OLD_C, NEW_C)
    if 'function staffOk(' in st:
        if st.count(OLD_S) != 1:
            sys.exit('STOPPED: the live Storage staff-resources rule does not look as expected. Nothing was changed.')
        st = st.replace(OLD_S, NEW_S)
    st = st.replace(K, pst + '\n' + K)
    changed = True
    print('Storage: limited staff logins open only their own courses\' files.')

open('.rules-out/firestore.rules', 'w').write(fs)
open('.rules-out/storage.rules', 'w').write(st)
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ -s .rules-out/changed ]; then
  echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' | head -40 || true
  echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' | head -30 || true
  firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
else
  echo "Rules: nothing to publish."
fi
# Limit Johann's staff login to the 12-Day PH course (only these two fields change; the record must exist).
curl -s -o /dev/null -w "Johann's staff login limited to 12-Day PH: HTTP %{http_code} (200 = done)\n" -X PATCH \
  -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
  "https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents/mentors/$JOHANN_UID?updateMask.fieldPaths=scope&updateMask.fieldPaths=progs&currentDocument.exists=true" \
  -d '{"fields":{"scope":{"arrayValue":{"values":[{"stringValue":"us12day"}]}},"progs":{"arrayValue":{"values":[{"stringValue":"PH"}]}}}}'
# Server helpers (AI feedback drafts, AI pre-mark, reminders, free courses): a limited login may use them only for its
# own courses. npm's cache goes to /tmp because the home disk is full.
echo "--- Updating 7 server helpers (takes a few minutes)..."
export npm_config_cache=/tmp/npm-cache
(cd functions && npm ci --no-audit --no-fund --loglevel=error)
firebase deploy --project $P --only functions:modFeedbackDraft,functions:ackReplyDraft,functions:premarkNow,functions:sendReminder,functions:personalReminderDraft,functions:sendPersonalReminder,functions:freeCourses
echo "COURSE SCOPE RULES DONE"
