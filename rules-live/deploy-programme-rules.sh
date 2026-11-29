#!/bin/bash
# Adds separate programmes (29 Nov 2026) to the Firestore and Storage rules that are LIVE
# right now, and publishes them: FETC Tourist Guiding (SAQA 71549) and the Nature Site Guide
# NQF 2 and NQF 4 skills programmes. A student's enrolment carries prog (copied from their
# access code) and opens only that programme's unit standards. Everything else that is live
# is kept exactly as it is. Safe to run twice: if the change is already live, nothing happens.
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
PA = """    // Programmes (29 Nov 2026): enrol.prog ('SAQA71549' when missing) is copied from the
    // access code. A skills programme opens only its own unit standards, and the NQF 2
    // Nature Site Guide unit standards are not part of SAQA 71549. Keep these lists the same
    // as PROGS in LWECCourses.html.
    function progAllows(p, cid) {
      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460']))
        || (p == 'NSG2' && cid in ['us8478', 'us8440', 'us8460'])
        || (p == 'NSG4' && cid in ['us335799', 'us246740', 'us335801', 'us255914', 'us335815', 'us335814', 'us335803']);
    }
"""
def rep(src, old, new, what):
    if src.count(old) != 1:
        sys.exit('STOPPED: the live %s rules do not look as expected. Nothing was changed.' % what)
    return src.replace(old, new)
changed = False
if 'function progAllows' in fs:
    print('Firestore: programmes already live, keeping it as it is.')
else:
    fs = rep(fs, """    function enrolledIn(cid) {
      return progActive() && progEnrol().data.get('paused', {}).get(cid, false) != true;
    }""", PA + """    function enrolledIn(cid) {
      return progActive() && progEnrol().data.get('paused', {}).get(cid, false) != true
        && progAllows(progEnrol().data.get('prog', 'SAQA71549'), cid);
    }""", 'Firestore')
    old = """        && getAfter(/databases/$(database)/documents/invites/$(request.resource.data.code)).data.cid == request.resource.data.cid;"""
    fs = rep(fs, old, old[:-1] + """
        && getAfter(/databases/$(database)/documents/invites/$(request.resource.data.code)).data.get('prog', 'SAQA71549')
             == request.resource.data.get('prog', 'SAQA71549');""", 'Firestore')
    print('Firestore: adding programmes (enrolledIn checks the programme; enrolment copies prog from the code).')
    changed = True
if 'function progAllows' in st:
    print('Storage: programmes already live, keeping it as it is.')
else:
    st = rep(st, """    function enrolledIn(cid) {
      let e = firestore.get(/databases/(default)/documents/enrol/$('us335815_' + request.auth.uid));
      return signedIn() && e != null && e.data.active == true
        && e.data.get('paused', {}).get(cid, false) != true;
    }""", PA + """    function enrolledIn(cid) {
      let e = firestore.get(/databases/(default)/documents/enrol/$('us335815_' + request.auth.uid));
      return signedIn() && e != null && e.data.active == true
        && e.data.get('paused', {}).get(cid, false) != true
        && progAllows(e.data.get('prog', 'SAQA71549'), cid);
    }
    // Any active enrolment, whatever the programme (for the student's own evidence file).
    function enrolActive() {
      let e = firestore.get(/databases/(default)/documents/enrol/$('us335815_' + request.auth.uid));
      return signedIn() && e != null && e.data.active == true;
    }""", 'Storage')
    st = rep(st, "enrolledIn('SAQA71549')", "enrolActive()", 'Storage')
    print('Storage: adding programmes (course files per programme; evidence for any active student).')
    changed = True
open('.rules-out/firestore.rules', 'w').write(fs)
open('.rules-out/storage.rules', 'w').write(st)
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Nothing to publish. PROGRAMME RULES DONE"; exit 0; fi
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' | head -60 || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' | head -40 || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "PROGRAMME RULES DONE"
