#!/bin/bash
# Adds the Dangerous Game Site Guide skills programmes (8 Dec 2026) to the Firestore and Storage rules that are
# LIVE right now, and publishes them:
#   DGSG4 (CATHSSETA TG/DANGAMSITEGD/4/0044): us335797 (shared with SAQA 71549) and the dangerous game versions
#         us335799d, us246740d, us335801d, us255914d;
#   DGSG2 (CATHSSETA TG/DANGAMSITEGD/2/0043): us335797 and the dangerous game versions us8478d, us8440d, us8460d.
# SAQA 71549 students never see the dangerous game versions.
# Everything else that is live is kept exactly as it is. Safe to run twice.
# Needs the New Venture Creation rules (deploy-nvc-rules.sh) to be live first.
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
OLD = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026']))"""
MID = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026', 'us335799d', 'us246740d', 'us335801d', 'us255914d']))"""
NEW = """      return (p == 'SAQA71549' && !(cid in ['us8478', 'us8440', 'us8460', 'us8478c', 'us8438', 'us900026', 'us335799d', 'us246740d', 'us335801d', 'us255914d', 'us8478d', 'us8440d', 'us8460d']))"""
OLD2 = """        || (p == 'NVC' && cid in ['us900026']);"""
L4 = """        || (p == 'DGSG4' && cid in ['us335797', 'us335799d', 'us246740d', 'us335801d', 'us255914d']);"""
L2 = """        || (p == 'DGSG4' && cid in ['us335797', 'us335799d', 'us246740d', 'us335801d', 'us255914d'])
        || (p == 'DGSG2' && cid in ['us335797', 'us8478d', 'us8440d', 'us8460d']);"""
NEW2 = """        || (p == 'NVC' && cid in ['us900026'])
""" + L2
changed = False
out = {}
for what in ('firestore', 'storage'):
    src = open('.rules-out/live-%s.rules' % what).read()
    if "p == 'DGSG2'" in src:
        print('%s: Dangerous Game Site Guide programmes already live, keeping them as they are.' % what.capitalize())
    elif "p == 'DGSG4'" in src and src.count(MID) == 1 and src.count(L4) == 1:
        src = src.replace(MID, NEW).replace(L4, L2); changed = True
        print('%s: NQF 4 already live; adding the Dangerous Game Site Guide NQF 2 programme.' % what.capitalize())
    elif src.count(OLD) == 1 and src.count(OLD2) == 1:
        src = src.replace(OLD, NEW).replace(OLD2, NEW2); changed = True
        print('%s: adding the Dangerous Game Site Guide NQF 4 and NQF 2 programmes.' % what.capitalize())
    else:
        sys.exit('STOPPED: the live %s rules do not look as expected (are the New Venture Creation rules live?). Nothing was changed.' % what)
    out[what] = src
open('.rules-out/firestore.rules', 'w').write(out['firestore'])
open('.rules-out/storage.rules', 'w').write(out['storage'])
open('.rules-out/changed', 'w').write('1' if changed else '')
PY
if [ ! -s .rules-out/changed ]; then echo "Rules: nothing to publish. DGSG RULES DONE"; else
echo "--- What changes in Firestore:"; diff .rules-out/live-firestore.rules .rules-out/firestore.rules | grep '^[<>]' || true
echo "--- What changes in Storage:";   diff .rules-out/live-storage.rules .rules-out/storage.rules | grep '^[<>]' || true
firebase deploy --config firebase.rules.json --project $P --only firestore:rules,storage
echo "DGSG RULES DONE"
fi

# Create the eight portal courses of the Dangerous Game Site Guide programmes (us335797 and the dangerous game
# versions us335799d, us246740d, us335801d, us255914d, us8478d, us8440d, us8460d) with their module titles, hidden from students.
# A course that already exists is skipped (nothing that is there is changed).
python3 - "$P" "$T" <<'PY'
import sys, json, urllib.request, urllib.error
P, T = sys.argv[1], sys.argv[2]
COURSES = [
 {
  "cid": "us335797",
  "code": "US335797",
  "title": "US 335797: Conduct a guided experience to view potentially dangerous animals",
  "order": 18,
  "titles": [
   "Walking with dangerous game: the guide, the law and the experience",
   "Assessing the terrain and the conditions before the walk",
   "Equipment for the safety and comfort of guests",
   "The potentially dangerous animals of your area",
   "Planning the route, the back-up and the guest information brochure",
   "Reading animal behaviour for human safety",
   "Other animals and the spatial zones of animals",
   "The pre-trail briefing and leading the group",
   "The viewing experience: commentary, approach, viewing and leaving",
   "Avoiding and defusing confrontation, and the emergency plan",
   "Firearm action drills in the event of an attack",
   "Final assessment: putting it all together"
  ]
 },
 {
  "cid": "us335799d",
  "code": "US335799D",
  "title": "US 335799 (dangerous game version): Conduct a guided nature experience",
  "order": 41,
  "titles": [
   "Designing a nature experience in Big Five country",
   "Flagship species: the Big Five and their classification",
   "Gathering fauna and flora information, ecology and natural phenomena",
   "The implementation plan and briefing for a dangerous game area",
   "Identifying flora and fauna and interpreting behaviour",
   "Feedback, improvement and the code of conduct",
   "Final assessment: the guided nature experience"
  ]
 },
 {
  "cid": "us246740d",
  "code": "US246740D",
  "title": "US 246740 (dangerous game version): Care for customers",
  "order": 42,
  "titles": [
   "Understanding the needs of safari guests",
   "Handling complaints from safari guests",
   "Before arrival: bookings, standards and anticipating needs",
   "Welcoming and respecting guests from all cultures",
   "Final assessment: caring for safari guests"
  ]
 },
 {
  "cid": "us335801d",
  "code": "US335801D",
  "title": "US 335801 (dangerous game version): Conduct a tourist guiding activity",
  "order": 43,
  "titles": [
   "Knowing the activity: walking trails in Big Five country",
   "Designing the trail: client needs, route and equipment",
   "Hazards, impact, logistics and legal compliance on the trail",
   "Getting the participants ready: information and briefings",
   "Monitoring, adjusting and concluding the trail",
   "Final assessment: plan, lead and conclude a walking activity"
  ]
 },
 {
  "cid": "us255914d",
  "code": "US255914D",
  "title": "US 255914 (dangerous game version): Minimise and manage safety and emergency incidents",
  "order": 44,
  "titles": [
   "Safety policy and prevention in a dangerous game operation",
   "Natural and unnatural emergencies and the emergency plan",
   "Equipment, human error, medical emergencies and the law",
   "Responding to an incident: time, support and procedure",
   "Keeping people safe: groups, reactions, investigation and reporting",
   "Final assessment and the emergency drill"
  ]
 },
 {
  "cid": "us8478d",
  "code": "US8478D",
  "title": "US 8478 (dangerous game version): Create a guided experience for customers",
  "order": 45,
  "titles": [
   "Who are our guests? Needs, limits and expectations on a dangerous game safari",
   "Using equipment safely: radio, spotlight, jack and vehicle",
   "Heritage resources of a dangerous game area and planning the experience",
   "Informed and entertaining commentary in Big Five country",
   "Professional ethics and the code of conduct",
   "Health, safety and legal requirements on the experience",
   "Reflecting on the guided experience",
   "Final assessment: create a guided experience"
  ]
 },
 {
  "cid": "us8440d",
  "code": "US8440D",
  "title": "US 8440 (dangerous game version): Conduct a guided nature experience in a limited geographical area",
  "order": 46,
  "titles": [
   "Plants and animals of a Big Five traversing area",
   "Animal behaviour and ecology with dangerous game examples",
   "Signs and sounds, especially warning signals",
   "People in the landscape: cultural history",
   "The night sky",
   "Finding your way in the bush",
   "Final assessment: a guided nature experience in your area"
  ]
 },
 {
  "cid": "us8460d",
  "code": "US8460D",
  "title": "US 8460 (dangerous game version): Track animals and identify spoor using easily recognisable spoor",
  "order": 47,
  "titles": [
   "Tracking safely in dangerous game country",
   "Reading a track: feet, prints and gaits",
   "Small carnivores: mongoose, genet, civet and caracal",
   "Hoofed animals and elephant: impala, steenbok, elephant and others",
   "Ostrich, leguaan and other signs",
   "Ageing spoor",
   "Following a trail systematically",
   "Behaviour written in the spoor",
   "Final assessment: tracking in a dangerous game area"
  ]
 }
]
bad = 0
for c in COURSES:
    body = {'fields': {
      'title': {'stringValue': c['title']}, 'code': {'stringValue': c['code']},
      'nmods': {'integerValue': str(len(c['titles']))}, 'order': {'integerValue': str(c['order'])},
      'published': {'booleanValue': False},
      'titles': {'arrayValue': {'values': [{'stringValue': t} for t in c['titles']]}}}}
    url = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/courses/%s?currentDocument.exists=false' % (P, c['cid'])
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method='PATCH',
      headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', 'x-goog-user-project': P})
    try:
        urllib.request.urlopen(req); print('Portal course "%s" created (%d modules, hidden from students).' % (c['title'], len(c['titles'])))
    except urllib.error.HTTPError as e:
        if e.code in (400, 409) and 'exist' in e.read().decode().lower(): print('Portal course "%s" already exists, kept as it is.' % c['title'])
        else: bad += 1; print('Could not create "%s" (HTTP %s): add it in Course setup instead.' % (c['title'], e.code))
if bad: sys.exit('The rules ARE published; %d course(s) must be added in Course setup.' % bad)
PY
echo "DGSG COURSES DONE"
