#!/bin/bash
# Adds a staff member to the Learning Portal, without anyone typing a password in chat.
#   bash wss/rules-live/add-staff.sh <email> "<name as on CATHSSETA papers>" <role> [/full/path/signature.png]
# role: facilitator | assessor | moderator  (see README: mentors/<uid>.role)
# What it does (safe to run twice; it never removes or overwrites existing data):
#  1. finds the login for <email>, or creates it and emails a "set your password" link
#  2. creates the staff record mentors/<uid> (full staff) with the role
#  3. creates the profile users/<uid> with the name, as staff
#  4. adds the signature picture (background already see-through) to that person's OWN
#     saved signatures sig/<uid>, so only they see it in the Sign pop-up
set -e
cd "$(dirname "$0")/.."
[ $# -ge 3 ] || { echo "Use: bash rules-live/add-staff.sh <email> \"<name>\" <role> [signature.png]"; exit 1; }
export P=lwec-field-logbook EMAIL="$1" NAME="$2" ROLE="$3" SIG="${4:-}"
export T=$(gcloud auth print-access-token)
export KEY=$(grep -o 'apiKey: *"[^"]*"' LWECCourses.html | head -1 | sed 's/.*"\(.*\)"/\1/')
python3 - <<'PY'
import os, json, base64, time, urllib.request, urllib.error
P, EMAIL, NAME, ROLE, SIG, T, KEY = (os.environ[k] for k in ['P','EMAIL','NAME','ROLE','SIG','T','KEY'])
EMAIL = EMAIL.strip().lower()
if ROLE not in ('facilitator', 'assessor', 'moderator'): raise SystemExit('Role must be facilitator, assessor or moderator.')
def call(method, url, body=None, auth=True):
    h = {'Content-Type': 'application/json'}
    if auth: h.update({'Authorization': 'Bearer ' + T, 'x-goog-user-project': P})
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        with urllib.request.urlopen(r) as f: return f.status, json.loads(f.read() or b'{}')
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
IT = 'https://identitytoolkit.googleapis.com/v1'
FS = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/' % P
def s(v): return {'stringValue': v}
def ts(): return {'timestampValue': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}

# 1. the login
c, r = call('POST', IT + '/projects/%s/accounts:lookup' % P, {'email': [EMAIL]})
users = r.get('users', [])
if users:
    uid = users[0]['localId']; print('1. Login already exists for', EMAIL)
else:
    c, r = call('POST', IT + '/projects/%s/accounts' % P, {'email': EMAIL, 'displayName': NAME, 'emailVerified': False})
    if c != 200: raise SystemExit('STOPPED: could not create the login: %s' % r)
    uid = r['localId']
    c2, r2 = call('POST', IT + '/accounts:sendOobCode?key=' + KEY, {'requestType': 'PASSWORD_RESET', 'email': EMAIL}, auth=False)
    print('1. Login created for', EMAIL, '- "set your password" email', 'SENT' if c2 == 200 else 'NOT sent (%s)' % r2)

# a staff login that also has a 71549 student enrolment sees no staff resources
c, _ = call('GET', FS + 'enrol/us335815_' + uid)
if c == 200: print('   NOTE: this login also has a 71549 student enrolment, so Staff resources stay hidden for it.')

# 2. staff record
c, r = call('PATCH', FS + 'mentors/%s?currentDocument.exists=false' % uid,
            {'fields': {'name': s(NAME), 'email': s(EMAIL), 'role': s(ROLE), 'addedAt': ts()}})
if c == 200: print('2. Staff record created, role', ROLE)
else:
    c, r = call('GET', FS + 'mentors/' + uid); f = r.get('fields', {})
    print('2. Staff record already there (role %s, level %s) - left as it is'
          % (f.get('role', {}).get('stringValue', 'facilitator'), f.get('level', {}).get('stringValue', 'full')))

# 3. profile (made now so the first sign-in does not create a blank student profile)
c, r = call('PATCH', FS + 'users/%s?currentDocument.exists=false' % uid, {'fields': {
    'name': s(NAME), 'email': s(EMAIL), 'role': s('mentor'), 'mlevel': s('full'),
    'sno': s(''), 'idno': s(''), 'mentor': s(''), 'prog': s(''), 'saqa': s(''), 'createdAt': ts()}})
if c == 200: print('3. Profile created as staff:', NAME)
else:
    c, r = call('PATCH', FS + 'users/%s?updateMask.fieldPaths=role&updateMask.fieldPaths=mlevel' % uid,
                {'fields': {'role': s('mentor'), 'mlevel': s('full')}})
    print('3. Profile already there - marked as staff' if c == 200 else '3. Profile update failed: %s' % r)

# 4. saved signature on the person's own profile
if SIG:
    png = 'data:image/png;base64,' + base64.b64encode(open(SIG, 'rb').read()).decode()
    if len(png) >= 110000: raise SystemExit('STOPPED: signature picture too big (keep it under ~80 KB).')
    c, r = call('GET', FS + 'sig/' + uid)
    f = r.get('fields', {}) if c == 200 else {}
    old = [x.get('mapValue', {}).get('fields', {}) for x in f.get('list', {}).get('arrayValue', {}).get('values', [])]
    if any(x.get('png', {}).get('stringValue') == png for x in old):
        print('4. Signature already saved on this profile')
    else:
        item = {'mapValue': {'fields': {'id': s('s' + format(int(time.time() * 1000), 'x')), 'png': s(png),
                                        'kind': s('upload'), 'at': {'integerValue': str(int(time.time() * 1000))}}}}
        lst = [item] + [{'mapValue': {'fields': x}} for x in old][:4]
        c, r = call('PATCH', FS + 'sig/' + uid, {'fields': {'uid': s(uid), 'name': s(NAME), 'png': s(png),
                                                           'list': {'arrayValue': {'values': lst}}, 'at': ts()}})
        print('4. Signature saved to this person\'s own profile (default, one click)' if c == 200 else '4. Signature NOT saved: %s' % r)
print('STAFF MEMBER DONE')
PY
