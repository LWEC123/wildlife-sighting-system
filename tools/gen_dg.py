"""Generates dg-units.js: the PoE outcomes and observed practical for US 335797
Conduct a guided experience to view potentially dangerous animals (portal course us335797),
used by the Dangerous Game Site Guide NQF 4 and NQF 2 skills programmes and SAQA 71549.
Run: python3 tools/gen_dg.py > dg-units.js   (8 Dec 2026)"""
import json
OUT = [
 ('SO1-AC1', 'Prior assessment of terrain and local environmental conditions'),
 ('SO1-AC2', 'Equipment sourced for the safety and comfort of guests'),
 ('SO1-AC3', 'Outline of potentially dangerous animals in the area of operation'),
 ('SO1-AC4', 'Potential routes planned to give the expected experience'),
 ('SO1-AC5', 'Communication and coordination with back-up guide (2nd rifle) or tracker'),
 ('SO1-AC6', 'Information brochure compiled so participants arrive prepared'),
 ('SO2-AC1', 'Behaviour of potentially dangerous animals explained in terms of impact on participants'),
 ('SO2-AC2', 'Behaviour of non-dangerous animals and its impact on safety explained'),
 ('SO2-AC3', 'Comfort, alert, threat and critical spatial zones discussed'),
 ('SO3-AC1', 'Opportunities recognised to enhance the experience safely'),
 ('SO3-AC2', 'Pre-trail briefing directions implemented to maintain group cohesion'),
 ('SO3-AC3', 'Comfortable, informative and satisfying viewing experience'),
 ('SO3-AC4', 'Interpretive commentary provided'),
 ('SO3-AC5', 'Animals approached, viewed and left with regard to animal and environment'),
 ('SO3-AC6', 'Procedure to defuse or avoid confrontation explained (avoidance, escape route, shouting, backing off slowly)'),
 ('SO3-AC7', 'Emergency plan compiled for a specific activity'),
 ('SO4-AC1', 'Circumstances meriting a violent preventive reaction with a firearm explained'),
 ('SO4-AC2', 'Vital target areas of potentially dangerous animals indicated'),
 ('SO4-AC3', 'Speed and mode of charge explained with examples'),
 ('SO4-AC4', 'Accurate shot placement for dispatch of a charging animal displayed'),
 ('CCFO1', 'Identifying: solving problems to keep everyone safe when faced with aggressive animal behaviour'),
 ('CCFO2', 'Organising: self-organised professionalism to plan and conduct the experience'),
 ('CCFO3', 'Communicating: verbal and non-verbal communication on a guided walk'),
 ('CCFO4', 'Demonstrating: the world as related systems when interpreting the ecology')]
# (title, codes text, what is observed, codes, ticks, crit, prep)
ROWS = [
 ('Terrain and conditions', 'SO1 AC1 (W1.1), CCFO4', 'Shows the pre-walk assessment; checks the wind with an ash bag; explains route choice from terrain, wind, light and recent animal information',
  ['SO1-AC1', 'CCFO4'], ['Pre-walk assessment of terrain and conditions shown', '!Checks the wind before and during the walk', 'Route choice explained from terrain, wind and animal information'], True,
  'Complete workbook task W1.1 first. Walk the route beforehand, fill in the pre-walk checklist and practise reading the wind with an ash bag.'),
 ('Equipment', 'SO1 AC2 (W1.2)', 'Equipment checklist done; radio, phone, first-aid kit, water, map; rifle and ammunition checked safely (by the armed guide)',
  ['SO1-AC2'], ['Equipment checklist completed and signed', '!Radio, first-aid kit and water present and working', 'Guests\' clothing and equipment checked'], True,
  'Complete workbook task W1.2 first. Check every item the day before and again on the morning; know how to use the first-aid kit and the radio.'),
 ('Dangerous animals of the area', 'SO1 AC3 (W1.3), SO2 AC1', 'Outlines the potentially dangerous animals of the area and the situations in which each is dangerous',
  ['SO1-AC3', 'SO2-AC1'], ['Area outline of dangerous animals available', 'Explains the risk situations for each species'], False,
  'Complete workbook task W1.3 first: your area outline table, checked by a senior guide.'),
 ('Routes', 'SO1 AC4 (W1.4)', 'Route plan with alternatives, distance, time, hazards, escape routes and pick-up points; office informed',
  ['SO1-AC4'], ['Route plan with an alternative shown', 'Escape routes and pick-up points known', 'Office or control informed of route and return time'], False,
  'Complete workbook task W1.4 first: two routes on a map with times, hazards, escape routes and pick-up points.'),
 ('Back-up and tracker', 'SO1 AC5 (W1.5), CCFO2', 'Agrees positions, signals, emergency roles, rifle rules and command with the back-up guide before the walk',
  ['SO1-AC5', 'CCFO2'], ['!Briefs the back-up on positions, signals and emergency roles', 'Command and line-of-fire rules agreed'], True,
  'Complete workbook task W1.5 first. Practise the hand signals and emergency roles with your back-up guide.'),
 ('Information brochure', 'SO1 AC6 (W1.6)', 'Information brochure for guests: what the walk is, fitness, age, clothing, rules, medical, meeting details',
  ['SO1-AC6'], ['Brochure complete and sent or given to guests beforehand'], False,
  'Complete workbook task W1.6 first and have your supervisor check the brochure.'),
 ('Pre-trail briefing', 'SO3 AC2 (W3.2), CCFO3', 'Full briefing: roles, plan, walking order, silence, hand signals, never run, what to do in an encounter, medical, questions',
  ['SO3-AC2', 'CCFO3'], ['!Gives the full pre-trail briefing in a safe place', '!Guests told: never run, stand together behind the guide', 'Checks understanding and medical conditions'], True,
  'Write your briefing as a script and practise it with role-play guests until you cover every point without notes.'),
 ('Group cohesion', 'SO3 AC2 (W3.2)', 'Single file, tight group, pace of the slowest, regular head counts, enforces the briefing calmly',
  ['SO3-AC2'], ['!Group kept together in single file', '!Head counts at stops', 'Deals calmly with a guest who breaks a rule'], True,
  'Practise leading role-play groups: look back often, stop to gather the group and count heads.'),
 ('Reading behaviour and zones', 'SO2 AC1-AC3 (W2.1-W2.3), CCFO1', 'Reads the behaviour of dangerous and other animals (alarm calls, oxpeckers) and keeps the group outside the threat zone',
  ['SO2-AC1', 'SO2-AC2', 'SO2-AC3', 'CCFO1'], ['!Responds to animal behaviour and alarm signs', '!Stops the approach when the animal becomes alert', 'Explains comfort, alert, threat and critical zones (oral)'], True,
  'Complete workbook tasks W2.1 to W2.3: behaviour observation records and the zones drawing.'),
 ('Approach, view and leave', 'SO3 AC5 (W3.5)', 'Decides whether to approach; wind, cover, angle; views from a safe position; leaves before the animal is disturbed',
  ['SO3-AC5'], ['!Approach into or across the wind using cover', '!Group positioned safely with escape route open', '!Leaves quietly before the animal is disturbed'], True,
  'Complete workbook task W3.5 first; practise approaches with your mentor on non-dangerous large animals first.'),
 ('Experience and interpretation', 'SO3 AC1, AC3, AC4 (W3.1, W3.3, W3.4), CCFO4', 'Uses safe opportunities to enhance the walk; interpretive commentary at stops; guests comfortable and satisfied',
  ['SO3-AC1', 'SO3-AC3', 'SO3-AC4', 'CCFO4'], ['Interpretive commentary at safe stops, linking to the ecosystem', 'Guests comfortable (pace, water, rest)', 'Guest feedback collected'], False,
  'Plan three interpretive themes for your route and practise them; collect guest feedback forms.'),
 ('Avoiding confrontation', 'SO3 AC6 (W3.6), CCFO1', 'Explains avoidance, escape route, shouting and backing off slowly for the animals of the area (oral or role-play)',
  ['SO3-AC6', 'CCFO1'], ['Explains avoidance, escape route, shouting and backing off slowly', 'Correct action for each species of the area'], True,
  'Role-play confrontation scenarios with your mentor (elephant mock charge, lion threat display) and record them in the workbook.'),
 ('Emergency plan', 'SO3 AC7 (W3.7)', 'Emergency plan for this walk: contacts, roles, GPS and pick-up points, procedures, evacuation, reporting',
  ['SO3-AC7'], ['Emergency plan for this specific walk shown and carried'], True,
  'Complete workbook task W3.7: the emergency plan for the walk you will be assessed on.'),
 ('Firearm: when, where and how fast', 'SO4 AC1-AC3 (W4.1-W4.3)', 'Explains when shooting is merited, the vital areas on diagrams, and the speed and mode of charge of each animal (oral)',
  ['SO4-AC1', 'SO4-AC2', 'SO4-AC3'], ['Explains the circumstances that merit shooting (last resort only)', 'Indicates the vital areas on diagrams', 'Explains speed and mode of charge with examples'], True,
  'Complete workbook tasks W4.1 to W4.3: marked anatomical diagrams signed by your instructor.'),
 ('Firearm action drill (range)', 'SO4 AC4 (W4.4)', 'On the range, under a qualified range officer: action drill and accurate shot placement on a charging target to the company/ARH standard',
  ['SO4-AC4'], ['!Safe rifle handling throughout', '!Action drill: chamber, mount, fire, work the bolt, stay on target', '!Shot placement in the vital area to the required standard'], True,
  'At least three supervised range sessions on a charging target, recorded in your logbook. You must hold the required firearm competency.')]

units = {'US335797': {'cid': 'us335797', 'code': 'US335797', 'type': 'dgwalk', 'noClient': False,
  'title': 'Conduct a guided experience to view potentially dangerous animals', 'credits': 15, 'nqf': 4,
  'choice': 'Area and route', 'outcomes': [list(x) for x in OUT], 'obs': [[r[0], r[1], r[2]] for r in ROWS],
  'logRule': 'All workplace tasks in the Workplace & Practical Workbook completed, logged in the LWEC Field Logbook (or the workbook) and each signed by the mentor; range sessions logged and signed by the range officer.'}}
prac = {'US335797': {
  'minutes': 'A guided walk of about 2 to 3 hours in an area with potentially dangerous animals, plus 20 to 30 minutes of oral questions; the firearm drill is assessed separately on the range',
  'clients': 'At least 4 guests (real or a role-play group approved by your assessor), with a qualified armed lead or back-up guide as the reserve and company require',
  'day': ['Arrive at least 45 minutes early: pre-walk assessment, wind, equipment and rifle checks.',
          'Show your assessor your route plan, area outline, emergency plan and equipment checklist.',
          'Brief your back-up guide, then give the pre-trail briefing to the guests.',
          'Lead the walk: group cohesion, reading behaviour, interpretation, and approach, view and leave a potentially dangerous animal if the situation is safe.',
          'Debrief the guests, count them and collect feedback.',
          'Oral questions and verbal feedback; you and your assessor sign on the assessor\'s phone.',
          'Within 24 hours: write your self-evaluation in the portal. Book the range assessment for SO4 AC4.'],
  'bring': ['Your route plan, area outline of dangerous animals and emergency plan (uploaded, and on your phone)',
            'The equipment checklist and the stocked first-aid kit',
            'Ash bag, binoculars, water, radio and charged phone with emergency numbers (10177, 112, reserve control)',
            'Your rifle, licence or written authority and competency certificate only if you carry a rifle on the walk',
            'The guest information brochure and feedback link',
            'Your LWEC learner ID'],
  'safety': ['The walk follows the reserve rules and the company walking SOP; a qualified armed guide is always present.',
             'Guests never run, and walk in single file behind the lead guide.',
             'Never enter an animal\'s threat or critical zone; leave as soon as an animal becomes stressed.',
             'Do not approach breeding herds with small calves, lionesses with cubs or a lone black rhino in thick bush.',
             'The assessor or armed guide may stop the walk at any time for safety.'],
  'rows': [dict({'codes': r[3], 'ticks': r[4], 'prep': r[6]}, **({'crit': True} if r[5] else {})) for r in ROWS]}}
print('/* Generated 8 Dec 2026 by tools/gen_dg.py: the PoE outcomes and observed practical for US 335797 Conduct a guided\n'
      '   experience to view potentially dangerous animals (portal course us335797). Used by the Dangerous Game Site Guide\n'
      '   skills programmes (DGSG4 TG/DANGAMSITEGD/4/0044, later DGSG2 TG/DANGAMSITEGD/2/0043) and SAQA 71549.\n'
      '   Public: NO memos here (oral memo is loaded by staff into testkeys/oral_us335797).\n'
      '   UNITS_DG feeds POE_UNITS (poe-defs.js); PRAC_DG feeds PRAC (prac-defs.js). Row i of PRAC_DG.US335797.rows\n'
      '   belongs to UNITS_DG.US335797.obs[i]. */')
print('export const UNITS_DG = ' + json.dumps(units, indent=1, ensure_ascii=False) + ';\n')
print('export const PRAC_DG = ' + json.dumps(prac, indent=1, ensure_ascii=False) + ';')

# Dangerous game versions of the four shared unit standards (Zeriah, 8 Dec 2026: the Nature Site Guide
# material may not be reused). Outcomes and criteria come from the same SAQA unit standards (UNITS_MORE),
# but the course id, the practical day, the clients, what to bring and the safety rules are dangerous game
# specific, and every version has an extra critical row for dangerous game safety.
DGV = {
 'US335799': dict(title='Conduct a guided nature experience (dangerous game version)', choice='Big Five reserve site and route',
   minutes='A guided nature experience of 1.5 to 3 hours in a Big Five reserve (open vehicle, or on foot with qualified armed guides), plus 15 to 30 minutes of oral questions',
   day=['Arrive at least 30 minutes early: check the vehicle or walking route, the wind and weather, recent dangerous animal sightings and your equipment.',
        'Show your assessor your design brief, implementation plan with Plan B, and site information file.',
        'Brief your support staff (tracker, back-up guide), then give the guests the briefing for the vehicle or the walk.',
        'Guide the experience: flagship species, flora and fauna, tracks and signs, behaviour (with its safety meaning), ecology and natural phenomena.',
        'Conclude: summarise, conservation message (rhino, flagship species), invite questions, collect feedback. Count your guests.',
        'Oral questions and verbal feedback; you and your assessor sign on the assessor\'s phone.',
        'Within 24 hours: write your self-evaluation and code of conduct record in the portal.']),
 'US246740': dict(title='Care for customers (dangerous game version)', choice='Dangerous game lodge and guest group',
   minutes='Observation of you caring for a guest group at a dangerous game lodge or camp over at least half a day (arrival, an activity and a meal), plus oral questions',
   day=['Check the bookings and prior requests of the arriving group, including ages, medical, dietary and activity rules.',
        'Welcome the guests and give the camp arrival safety briefing (escorts after dark, animals in camp).',
        'Care for the guests during an activity and a meal: needs, requests, questions, service standards.',
        'Handle a complaint or a request that breaks a safety rule (real or role-play set by your assessor).',
        'Oral questions and verbal feedback; both sign on the assessor\'s phone.']),
 'US335801': dict(title='Conduct a tourist guiding activity (dangerous game version)', choice='Walking activity and route in a Big Five area',
   minutes='A guided walking activity of 2 to 4 hours in a dangerous game area, observed from planning to conclusion, plus oral questions',
   day=['Show your assessor the activity comparison, legislative framework, design, route evaluation, risk assessment and logistics checklist.',
        'Review the guests\' medical and dietary notes and abilities; deal with them.',
        'Brief support staff and give the information briefing; confirm the guests understood.',
        'Conduct the walk with your monitoring plan: wind, animals, guests, time, equipment and check-ins; adjust and communicate.',
        'Conclude: review against the aims, report incidents, collect feedback, check the equipment and rifles.',
        'Oral questions and verbal feedback; both sign on the assessor\'s phone.']),
 'US255914': dict(title='Minimise and manage safety and emergency incidents (dangerous game version)', choice='Dangerous game camp and drill scenario',
   minutes='An emergency drill with a dangerous game scenario (for example an elephant in camp at dinner, a guest collapse on a walk or a veld fire) of 30 to 60 minutes from the alarm to the handover, plus oral questions',
   day=['Check the emergency equipment, radios and first-aid kit before the drill and record the check.',
        'The assessor starts the dangerous game scenario; respond as your site emergency plan requires.',
        'Call support with complete information (location, casualties, condition, access, animal hazards); give first aid within your scope.',
        'Keep everyone safe and accounted for against the guest register; hand over.',
        'Write the incident report the same day.',
        'Oral questions and verbal feedback; both sign on the assessor\'s phone.']),
 # NQF 2 (Dangerous Game Site Guide TG/DANGAMSITEGD/2/0043)
 'US8478': dict(title='Create a guided experience for customers (dangerous game version)', choice='Big Five reserve route and guest group',
   minutes='A guided experience of 1.5 to 3 hours in a Big Five reserve (open vehicle, or on foot with qualified armed guides), plus 15 to 30 minutes of oral questions',
   day=['Arrive at least 30 minutes early: check the vehicle or route, weather, recent dangerous animal sightings and your equipment.',
        'Show your assessor your plan, route map with safe stops, risk assessment, emergency plan and first-aid kit.',
        'Welcome the guests and give the vehicle (or walking) safety briefing.',
        'Guide the full route: heritage resources, plants, animals, signs and sounds, and what dangerous animal behaviour means for safety.',
        'Conclude: summarise, conservation message (no rhino locations), invite questions, share the feedback link. Count your guests.',
        'Oral questions and verbal feedback; both sign on the assessor\'s phone.',
        'Within 24 hours: write your self-evaluation in the portal.']),
 'US8440': dict(title='Conduct a guided nature experience in a limited geographical area (dangerous game version)', choice='Traversing area of a Big Five reserve',
   minutes='A guided nature experience of 1.5 to 3 hours in the traversing area of a Big Five reserve, ending after dark at a safe stop for the night sky, plus 15 to 30 minutes of oral questions',
   day=['Arrive at least 30 minutes early: check the vehicle, spotlight, radio, weather and recent dangerous animal sightings.',
        'Show your assessor your plan, area map, risk assessment and first-aid kit.',
        'Welcome the guests and give the vehicle safety briefing.',
        'Guide the area: plants, animals, alarm calls and other warning signs, human history, and orientation.',
        'After sunset at a safe open stop chosen with your mentor: stars, planets and constellations; keep guests next to the vehicle.',
        'Conclude, count your guests, then oral questions and verbal feedback; both sign on the assessor\'s phone.',
        'Within 24 hours: write your self-evaluation in the portal.']),
 'US8460': dict(title='Track animals and identify spoor using easily recognisable spoor (dangerous game version)', choice='Tracking area in a Big Five reserve',
   minutes='A tracking session of at least 30 minutes on one trail with a qualified armed guide, plus spoor identification, ageing and oral questions (about 2 to 3 hours in all)',
   clients='Your assessor and a qualified armed guide (and guests only if your workplace allows)',
   day=['Arrive early; agree the area, the armed back-up, the hand signals and the safety plan with your mentor and assessor.',
        'Give the safety briefing; check the wind.',
        'Identify easy and moderately difficult spoor and explain what each shows.',
        'Pick up and follow a giraffe, kudu, rhino or elephant trail (or a person) for at least 30 minutes, behind the armed guide\'s instructions; recover lost spoor. Never cats.',
        'Age the spoor you find and explain your reasons.',
        'Oral questions and verbal feedback; both sign on the assessor\'s phone. Update your spoor notebook (no rhino locations).'])}
DG_COMMON = dict(
  clients='At least 4 guests (real, or a role-play group approved by your assessor) at a dangerous game lodge, camp or reserve',
  bring=['Your plans and records for this unit standard (uploaded, and on your phone)', 'A stocked first-aid kit you know how to use',
         'A charged radio or phone with emergency numbers (10177, 112 from a cellphone, reserve control)', 'Water, hat, closed shoes and clothes for the weather',
         'The guest feedback link or QR code from the portal', 'Your LWEC learner ID'],
  safety=['Follow the reserve rules and the company SOPs for dangerous game areas at all times.', 'On foot: qualified armed guides only; guests never run and stay behind the lead guide.',
          'On a vehicle: guests stay seated with arms inside at all sightings; never get out near dangerous animals.', 'Never enter an animal\'s threat zone; leave as soon as an animal is stressed.',
          'A drill or role-play never creates real danger; stop at once if anyone is really hurt.'])
DG_ROW = {'codes': ['CCFO1'], 'crit': True, 'ticks': ['!Keeps guests safe from dangerous animals throughout (rules, distances, briefing, control)', 'Explains the dangerous game safety measures to the assessor'],
          'prep': 'Know the dangerous animals of your site, the company SOPs and the reserve rules, and practise the safety briefing until you give it without notes.'}
DG_OBS = ['Dangerous game safety', 'CCFO1', 'Keeps guests safe from dangerous animals throughout; explains the safety measures']
print("""
/* Dangerous game versions of 335799, 246740, 335801, 255914 (NQF 4) and 8478, 8440, 8460 (NQF 2) (courses us335799d ... us8460d):
   same SAQA outcomes and criteria as UNITS_MORE, dangerous game practical day, clients, kit and safety, plus a critical
   dangerous game safety row. Derived when the page loads so the criteria never drift from UNITS_MORE. */
import { UNITS_MORE, PRAC_MORE } from './prac-units.js';
const DGV = """ + json.dumps(DGV, indent=1, ensure_ascii=False) + """;
const DG_COMMON = """ + json.dumps(DG_COMMON, indent=1, ensure_ascii=False) + """;
const DG_ROW = """ + json.dumps(DG_ROW, ensure_ascii=False) + """;
const DG_OBS = """ + json.dumps(DG_OBS, ensure_ascii=False) + """;
Object.keys(DGV).forEach(code=>{
  const u=UNITS_MORE[code], p=PRAC_MORE[code], v=DGV[code], dc=code+'D';
  if(!u || !p) return;
  UNITS_DG[dc]=Object.assign({}, u, {cid:'us'+dc.slice(2).toLowerCase(), code:dc, title:v.title, choice:v.choice, obs:[...u.obs, DG_OBS]});
  PRAC_DG[dc]=Object.assign({}, p, {minutes:v.minutes, day:v.day, clients:v.clients||DG_COMMON.clients, bring:DG_COMMON.bring, safety:DG_COMMON.safety, rows:[...p.rows, DG_ROW]});
});""")
