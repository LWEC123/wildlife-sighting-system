#!/bin/bash
# Looks up a person in the portal/Field Logbook by part of their name or email (read-only).
#   bash rules-live/find-staff.sh <part of name or email>
# Shows each matching login: email, uid, profile role, staff record (mentors/<uid>) and
# whether the login also holds a 71549 student enrolment. Changes nothing.
set -e
[ $# -ge 1 ] || { echo 'Use: bash rules-live/find-staff.sh <part of name or email>'; exit 1; }
export P=lwec-field-logbook Q="$1" T=$(gcloud auth print-access-token)
python3 - <<'PY'
import os, json, urllib.request, urllib.error
P, Q, T = os.environ['P'], os.environ['Q'].lower(), os.environ['T']
H = {'Authorization': 'Bearer ' + T, 'x-goog-user-project': P, 'Content-Type': 'application/json'}
FS = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/' % P
def get(url, body=None):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers=H, method='POST' if body is not None else 'GET')
    try:
        with urllib.request.urlopen(r) as f: return 200, json.loads(f.read() or b'{}')
    except urllib.error.HTTPError as e: return e.code, {}
def val(f, k):
    v = f.get(k, {}); return v.get('stringValue', v.get('timestampValue', v.get('booleanValue', '')))
hits = {}
tok = ''
while True:
    c, r = get('https://identitytoolkit.googleapis.com/v1/projects/%s/accounts:batchGet?maxResults=500%s' % (P, '&nextPageToken=' + tok if tok else ''))
    for u in r.get('users', []):
        if Q in (u.get('email', '') + ' ' + u.get('displayName', '')).lower(): hits[u['localId']] = u
    tok = r.get('nextPageToken', '')
    if not tok or not r.get('users'): break
tok = ''
while True:
    c, r = get(FS + 'users?pageSize=300' + ('&pageToken=' + tok if tok else ''))
    for d in r.get('documents', []):
        f = d.get('fields', {}); uid = d['name'].split('/')[-1]
        if Q in (val(f, 'name') + ' ' + val(f, 'email')).lower(): hits.setdefault(uid, {'localId': uid})
    tok = r.get('nextPageToken', '')
    if not tok: break
if not hits: print('No login or profile matches', repr(Q))
for uid, u in hits.items():
    print('==== uid', uid)
    c, a = get('https://identitytoolkit.googleapis.com/v1/projects/%s/accounts:lookup' % P, {'localId': [uid]})
    a = (a.get('users') or [{}])[0]
    print(' login email :', a.get('email', '(no login)'), '| verified:', a.get('emailVerified'), '| last sign-in:', a.get('lastLoginAt', '-'))
    c, d = get(FS + 'users/' + uid); f = d.get('fields', {})
    print(' profile     :', 'name=%r role=%r mlevel=%r' % (val(f, 'name'), val(f, 'role'), val(f, 'mlevel')) if c == 200 else '(none)')
    c, d = get(FS + 'mentors/' + uid); f = d.get('fields', {})
    print(' staff record:', 'level=%r role=%r' % (val(f, 'level') or 'full (default)', val(f, 'role') or 'facilitator (default)') if c == 200 else '(none - not staff)')
    c, d = get(FS + 'enrol/us335815_' + uid)
    print(' 71549 student enrolment:', 'YES' if c == 200 else 'no')
print('FIND DONE')
PY
