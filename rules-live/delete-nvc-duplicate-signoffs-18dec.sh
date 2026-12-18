#!/bin/bash
# ONE-OFF (Zeriah, 18 Dec 2026): delete the duplicate NVC 900026 sign-offs made on 18 Dec 2026 while the sign-off
# form looked unchanged after signing (a portal bug). Keeps the LATEST 18 Dec sign-off and everything older.
# Shows what it will delete and asks before deleting. Safe to run twice (the second run finds nothing).
set -e
P=lwec-field-logbook
T=$(gcloud auth print-access-token)
BASE="https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents"
curl -s -X POST -H "Authorization: Bearer $T" -H "Content-Type: application/json" "$BASE:runQuery" -d '{
  "structuredQuery": {"from": [{"collectionId": "coursereview"}],
    "where": {"fieldFilter": {"field": {"fieldPath": "cid"}, "op": "EQUAL", "value": {"stringValue": "us900026"}}}}}' > /tmp/rv.json
python3 - <<'PY' > /tmp/rv-del.txt
import json
rows=[r['document'] for r in json.load(open('/tmp/rv.json')) if 'document' in r]
so=[]
for d in rows:
    f=d['fields']
    if f.get('kind',{}).get('stringValue')!='signoff': continue
    at=f['at']['timestampValue']
    if at.startswith('2026-12-18'): so.append((at,d['name'],f.get('decision',{}).get('stringValue','')))
so.sort()
if len(so)<=1:
    import sys; print('# nothing to delete'); sys.exit(0)
keep=so[-1]
import sys
print('# keeping the latest 18 Dec sign-off:', keep[0], keep[2], file=sys.stderr)
for at,name,dec in so[:-1]: print(name)
PY
N=$(grep -vc '^#' /tmp/rv-del.txt || true)
if [ "$N" = "0" ]; then echo "Nothing to delete. DONE"; exit 0; fi
echo "Will delete $N duplicate NVC sign-off(s) of 18 Dec 2026:"; grep -v '^#' /tmp/rv-del.txt | sed 's#.*/##'
read -p "Type YES to delete them: " A
[ "$A" = "YES" ] || { echo "Nothing deleted."; exit 0; }
grep -v '^#' /tmp/rv-del.txt | while read -r NAME; do
  curl -s -o /dev/null -w "%{http_code} " -X DELETE -H "Authorization: Bearer $T" "https://firestore.googleapis.com/v1/$NAME"
done
echo; echo "DUPLICATES DELETED"
