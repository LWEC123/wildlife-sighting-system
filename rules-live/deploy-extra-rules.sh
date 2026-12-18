#!/bin/bash
# Second programme for one login (18 Dec 2026): staff may add enrol.extra = ['NVC', ...] in the Student monitor so
# a student keeps their access code's programme AND opens another programme's unit standards (first use: a
# Professional Hunter student who also does New Venture Creation). Patches the rules that are LIVE right now and
# publishes them; everything else is kept exactly as it is. Safe to run twice. Needs deploy-ph-rules.sh live first.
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
FN = """    // A second programme for one login (18 Dec 2026): staff may set enrol.extra, a list of programme keys.
    // Keep the same as progExtras()/allowedFor() in LWECCourses.html.
    function extraAllows(l, cid) {
      return ('SAQA71549' in l && progAllows('SAQA71549', cid)) || ('NSG2' in l && progAllows('NSG2', cid))
        || ('NSG4' in l && progAllows('NSG4', cid)) || ('CSG2' in l && progAllows('CSG2', cid))
        || ('CSG4' in l && progAllows('CSG4', cid)) || ('NVC' in l && progAllows('NVC', cid))
        || ('DGSG4' in l && progAllows('DGSG4', cid)) || ('DGSG2' in l && progAllows('DGSG2', cid))
        || ('PH' in l && progAllows('PH', cid));
    }
"""
ANCHOR = "        || (p == 'PH' && cid in ['us12day']);\n    }\n"
CALLS = {'firestore': ("        && progAllows(progEnrol().data.get('prog', 'SAQA71549'), cid);\n",
                       "        && (progAllows(progEnrol().data.get('prog', 'SAQA71549'), cid) || extraAllows(progEnrol().data.get('extra', []), cid));\n"),
         'storage':   ("        && progAllows(e.data.get('prog', 'SAQA71549'), cid);\n",
                       "        && (progAllows(e.data.get('prog', 'SAQA71549'), cid) || extraAllows(e.data.get('extra', []), cid));\n")}
changed = False; out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    old, new = CALLS[what]
    if 'function extraAllows' in src:
        print('%s: second-programme rules already live, keeping them as they are.' % what.capitalize())
    elif src.count(ANCHOR) == 1 and src.count(old) == 1:
        src = src.replace(ANCHOR, ANCHOR + FN).replace(old, new); changed = True
        print('%s: adding the second-programme rule.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the Professional Hunter rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. SECOND PROGRAMME RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "SECOND PROGRAMME RULES DONE"
fi
