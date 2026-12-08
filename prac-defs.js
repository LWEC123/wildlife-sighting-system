/* LWEC Learning Portal: the observed practical (Zeriah, 30 Nov 2026).
   Public file: what the assessor observes, so it also feeds the learner's preparation guide.
   It holds NO model answers: the oral-question memo is loaded by staff into testkeys/oral_<cid>
   (staff only) and lives in the confidential Practical Assessor Guide in the Assessor CONF folder.

   PRAC[unit].rows[i] belongs to POE_UNITS[unit].obs[i] (same order, same title).
   Each row: codes (unit standard outcome codes it covers), crit (a critical safety or conduct
   criterion), ticks (what the assessor must see or hear; a leading "!" means it must be SEEN on the
   day: oral questioning cannot replace it), prep (how the learner prepares for this criterion). */

import { PRAC_MORE } from './prac-units.js';
import { PRAC_NVC } from './nvc-units.js';
import { PRAC_DG } from './dg-units.js';

export const TICK_STATES = [
  ['y', '✓', 'Seen or heard on the day'],
  ['q', 'Q', 'Confirmed by oral questioning'],
  ['n', '✗', 'Not shown']
];

export const PRAC_RULES = {
  row: 'A criterion is Competent only when every point under it was seen on the day or confirmed by oral questioning. Points marked "must be seen" (safety and respect) cannot be confirmed by questioning. One point not shown makes that criterion Not Yet Competent.',
  overall: 'The practical is Competent when every criterion is Competent. The unit standard is Competent only when the practical, the oral questioning, the final written test and every Portfolio of Evidence item are Competent.',
  stop: 'If the learner puts clients, hosts, animals or a site in danger, or seriously breaks the Code of Conduct, the assessor steps in at once, stops that part of the practical, and records it. That criterion is Not Yet Competent.',
  reassess: 'Not Yet Competent: written feedback within 7 days, an agreed action plan, and reassessment of ONLY the criteria not yet met (a new observation of those parts, or extra evidence) at least 7 days later. The criteria already Competent are kept. Normally no more than two reassessments.',
  appeal: 'The learner may appeal: talk to the assessor within 7 days, then lodge the online appeal form within 14 days.'
};

// What written feedback on the practical must contain (CATHSSETA: specific, constructive, signed).
export const PRAC_FEEDBACK = [
  ['Strengths with evidence', 'What the learner did well, naming the criterion and what you actually saw or heard (e.g. "You named five indicator grasses and placed each in its habitat").'],
  ['Criteria not yet met', 'Each criterion that is Not Yet Competent, with its outcome codes and the specific point that was missing. Never give a model answer.'],
  ['Action plan', 'What the learner must do, practise or hand in for each missing point, and how they can get help.'],
  ['Reassessment', 'Only when Not Yet Competent: the date and method of reassessment (only the criteria not yet met).'],
  ['Learner response', 'The learner says whether they understand and agree, and signs. Disagreement leads to the appeal route, not an argument on the day.'],
  ['Signatures and date', 'Assessor (with CATHSSETA registration number) and learner sign on the day. Feedback is given verbally at once and in writing in the portal.']
];

const BIOME = {
  minutes: 'About 2 to 3 hours on a route you know, plus 15 to 30 minutes of oral questions afterwards',
  clients: 'At least 4 clients (real tourists, or a role-play group approved by your assessor)',
  day: [
    'Arrive at least 30 minutes early. Check the route, vehicle or path, weather and your equipment.',
    'Show your assessor your tour plan, route map, risk assessment and first-aid kit.',
    'Welcome your clients and give the welcome and safety briefing.',
    'Guide the full route: interpret the biome, its plants, animals, signs and sounds, soils, geology and conservation.',
    'Conclude: summarise, give a conservation message, invite questions and send the tourist feedback link. Count your clients.',
    'Oral questions with your assessor (gaps and authenticity), then verbal feedback. You and your assessor sign the observation sheet on the assessor\'s phone.',
    'Within 24 hours: write your self-evaluation report in the portal.'
  ],
  bring: [
    'Your tour plan, route map and risk assessment (uploaded, and on your phone)',
    'A stocked first-aid kit you know how to use',
    'Drinking water for yourself and enough for the clients',
    'A charged phone or radio with emergency numbers saved (10177 ambulance, 112 from a cellphone, the reserve or farm office)',
    'Binoculars and your field guides or app (birds, mammals, trees, grasses)',
    'Hat, sunscreen, closed shoes and clothes suitable for the weather; a torch if it may get dark',
    'The tourist feedback link or QR code from the portal, ready to share',
    'Your LWEC learner ID or name badge'
  ],
  safety: [
    'Clients stay together behind you; never walk ahead of the guide.',
    'Keep a safe distance from all animals. Never feed, call or chase wildlife.',
    'Stay on paths and roads; watch for snakes, ticks, thorns, loose rocks and holes.',
    'Know what to do if an animal approaches, someone is stung or bitten, someone faints, or the weather turns.',
    'Count your clients at every stop and at the end.',
    'Leave no litter, pick nothing, disturb nothing.'
  ],
  rows: [
    { codes: ['EEK1', 'CCFO1'], crit: true,
      ticks: ['Written tour plan with route map, timing and stops',
              'Permission or permits for the site and the group confirmed',
              'Risk assessment names the hazards of this route (animals, terrain, weather, plants) with a control for each',
              '!First-aid kit, drinking water and a working phone or radio with emergency numbers on hand',
              'Clients\' health needs, footwear and clothing checked before setting off'],
      prep: 'Finish your tour plan and risk assessment and upload them (Tour plan item). Walk the route beforehand. Pack and check your first-aid kit, water and phone the day before.' },
    { codes: ['EEK1', 'CCFO2'], crit: true,
      ticks: ['Introduces self, the operator and the biome and route',
              'Explains how long, how far, the stops, and water and toilet arrangements',
              '!Gives the site safety rules: stay together behind the guide, keep distance from animals, no feeding, stay on paths, what to do if an animal comes close',
              'Names the hazards of this site (e.g. snakes, ticks, sun, thorns, uneven ground) and what to do',
              'Checks that clients understood and asks about health conditions or allergies'],
      prep: 'Write your welcome and safety briefing (Briefing item) and practise it aloud until you can give it in 5 minutes without reading.' },
    { codes: ['SO1-AC1', 'SO1-AC2', 'SO1-AC3', 'EEK2'],
      ticks: ['Names the biome and the sub-region or vegetation type at the site',
              'Explains how one dominant plant propagates',
              'Explains the same plant\'s nutritional value, sustainable use and impact on the environment',
              'Contrasts the site with another sub-region of the biome (fauna, flora, geology, climate)'],
      prep: 'Revise Module 1 and the sub-regions of your biome. Choose one dominant plant on your route and prepare all four aspects: propagation, nutritional value, sustainable use and impact.' },
    { codes: ['SO2-AC1', 'EEK3'],
      ticks: ['Identifies at least five indicator plants or animals correctly',
              'Places each one in its sub-group or habitat and says what it indicates',
              'Uses reliable identification features, and says so when unsure'],
      prep: 'Make a list of at least ten indicator species you can find on your route, with the features you use to identify them and what each one indicates.' },
    { codes: ['SO2-AC2'],
      ticks: ['Finds and identifies at least three signs or sounds (tracks, dung, calls, feeding signs, nests)',
              'Explains the behaviour behind each sign or sound',
              'Keeps cultural beliefs clearly separate from science'],
      prep: 'Use your signs-and-sounds field log. Practise explaining the behaviour behind each sign (territory, feeding, alarm, courtship, nesting).' },
    { codes: ['SO2-AC3', 'SO2-AC4', 'CCFO3'],
      ticks: ['Places species in their correct taxonomic groups, at least to family',
              'Uses at least one scientific name correctly (Genus species)',
              'Describes the diversity of plants and animals on the route'],
      prep: 'Learn the scientific names and families of five species you will show. Say how you confirmed each identification (field guide, SANBI, expert).' },
    { codes: ['SO3-AC1', 'SO3-AC2'],
      ticks: ['Explains two plant survival strategies with examples seen on the route',
              'Explains two animal survival strategies with examples seen on the route',
              'Links each strategy to a condition of the biome (drought, fire, frost, grazing, heat, poor soils)'],
      prep: 'Revise Module 3. For your route, prepare two plant and two animal strategies, each linked to a condition of the biome.' },
    { codes: ['SO3-AC3', 'SO3-AC4', 'EEK4', 'CCFO4'],
      ticks: ['Explains one interaction between organisms (e.g. mutualism, predation) with a real example',
              'Links the soil or catena to the plants and animals found there',
              'Shows the biome as a system of connected parts (food web, nutrient or water cycle)'],
      prep: 'Find a slope or catena on your route and practise explaining how soils change from crest to valley and what lives where.' },
    { codes: ['SO4-AC1', 'SO4-AC2', 'EEK5'],
      ticks: ['Names a rock type of the area and links it to the soil and landscape',
              'Explains the rainfall season and temperatures, and how this season affects plants and animals',
              'Gives a short, accurate geological history of the area'],
      prep: 'Find out the main rock type on your route (geological map or module notes) and prepare how it shapes the soil, landscape and plants.' },
    { codes: ['SO5-AC1', 'SO5-AC2', 'SO5-AC3', 'SO5-AC4', 'SO5-AC5', 'SO5-AC6', 'EEK6', 'EEK7', 'EEK8'],
      ticks: ['Names relevant protected areas and what makes each special to visitors',
              'Explains why the biome must be conserved and how people put pressure on it',
              'Explains one threat, its impact and a practical solution with a real example',
              'Links conservation to tourism, jobs and the economy'],
      prep: 'Prepare one threat to your biome with its impact and a real solution (e.g. alien clearing by Working for Water). Know two protected areas near your route.' },
    { codes: ['CCFO2', 'EEK1'], crit: true,
      ticks: ['Clear, audible voice; faces the group; adapts language to the clients',
              'Answers accurately, or admits uncertainty and promises to find out',
              '!Manages pace, spacing and stops, with head counts',
              '!Keeps clients safe throughout and reacts correctly to any hazard or incident',
              'Professional conduct: respectful, no litter, does not disturb wildlife'],
      prep: 'Practise your commentary on family or friends. Ask them to tell you if they could not hear you or did not understand.' },
    { codes: ['EEK1'], crit: true,
      ticks: ['Summarises the key messages and gives a conservation message',
              'Invites questions and thanks the clients',
              'Shares the tourist feedback link or QR code',
              '!Accounts for all clients at the end'],
      prep: 'Prepare a 2-minute conclusion with your key messages. Have the tourist feedback link ready on your phone.' }
  ]
};

const CULTURE = {
  minutes: 'About 2 to 3 hours at your chosen cultural site, plus 15 to 30 minutes of oral questions afterwards',
  clients: 'At least 4 clients (real tourists, or a role-play group approved by your assessor)',
  day: [
    'Arrive at least 30 minutes early. Greet the hosts, confirm permission and the agreed itinerary, and check the site.',
    'Show your assessor your planning pack: site research report, viewpoints and footprint, target group profile and agreed itinerary.',
    'Welcome your clients and give the operational briefing and preventative measures.',
    'Guide the visit: follow the protocol, let the hosts lead where they should, interpret history and living culture with several viewpoints.',
    'Conclude: summarise, thank the hosts, invite questions and send the tourist feedback link. Count your clients.',
    'Oral questions with your assessor (gaps and authenticity), then verbal feedback. You and your assessor sign the observation sheet on the assessor\'s phone.',
    'Within 24 hours: write your self-evaluation report in the portal.'
  ],
  bring: [
    'Your planning pack: site research report, viewpoints and footprint, target group profile, itinerary (uploaded, and on your phone)',
    'Written or WhatsApp confirmation from the hosts or custodians that the visit is agreed',
    'Your operational briefing script and risk check',
    'A stocked first-aid kit, drinking water, and a charged phone with emergency numbers saved (10177, 112, the site office)',
    'Respectful clothing for the site (covered shoulders and knees where asked), and anything the protocol requires (e.g. a gift for the host)',
    'Any fees or payments agreed with the hosts',
    'The tourist feedback link or QR code from the portal, ready to share',
    'Your LWEC learner ID or name badge'
  ],
  safety: [
    'Ask clients about health conditions, medication and mobility before you start.',
    'Plan shade, water and rest; watch for heat, sun and uneven ground.',
    'Count your clients at every stop and at the end.',
    'Respect restricted and sacred areas, and the photo and recording rules.',
    'Know the emergency point, the nearest clinic or hospital, and who to call.',
    'Leave no litter; touch or remove nothing without permission.'
  ],
  rows: [
    { codes: ['SO1-AC1', 'SO1-AC2', 'SO2-AC1', 'SO2-AC2', 'CCFO2', 'CCFO3'],
      ticks: ['Site research report shows the tourist value (historical, cultural, educational, economic)',
              'Viewpoints record and heritage footprint map are complete',
              'Target group profile covers needs, limitations, interests and expectations',
              'Itinerary agreed with the hosts or custodians; permissions confirmed'],
      prep: 'Upload your site research report, target group profile and itinerary before the day, and get the hosts\' agreement in writing.' },
    { codes: ['SO3-AC1', 'CCFO4'], crit: true,
      ticks: ['Explains the site-specific procedures',
              '!Explains the traditional protocol (greetings, dress, shoes, photos, gifts)',
              'Explains municipal by-laws and restrictive procedures that apply',
              'Explains safety and security (valuables, traffic, the emergency point)',
              'Checks understanding and invites questions'],
      prep: 'Practise your five-part operational briefing aloud (procedures, protocol, by-laws, restrictions, safety and security) until you can do it without reading.' },
    { codes: ['SO3-AC2'], crit: true,
      ticks: ['Asks about health conditions, medication and mobility needs',
              'Advises on sun, heat, water, footwear, food hygiene and insects that apply to the site',
              '!First-aid kit and emergency numbers ready',
              '!Head counts at every stop'],
      prep: 'Revise Module 10. For your site, list the injuries, conditions and complaints that could happen and how you prevent each one.' },
    { codes: ['SO3-AC4', 'SO1-AC2'], crit: true,
      ticks: ['Confirms permission on arrival and greets elders and hosts correctly',
              'Lets the host or custodian lead where that is the custom; does not speak over them',
              '!Applies and explains the dress, shoe, photo and recording rules',
              '!Respects restricted and sacred areas'],
      prep: 'Ask your hosts beforehand exactly how they want to be greeted, what visitors must wear, and where photos are not allowed. Practise the greeting.' },
    { codes: ['EEK1', 'EEK2', 'EEK9', 'EEK10', 'CCFO5'],
      ticks: ['Gives accurate periods and dates',
              'Names the major figures and events correctly',
              'Links the past to the present',
              'States the heritage status of the site correctly (e.g. national or provincial heritage site, World Heritage Site)'],
      prep: 'Check every date, name and event in your site research report against a reliable source (SAHRA, SA History Online, the site itself).' },
    { codes: ['EEK7', 'EEK8'],
      ticks: ['Explains language and greetings of the community',
              'Explains beliefs, rituals and customs respectfully, as the community explains them',
              'Explains crafts, music, food or architecture accurately',
              'Avoids stereotypes and generalisations'],
      prep: 'Revise your province module. Ask the hosts which customs they are happy for you to explain, and how they explain them.' },
    { codes: ['EEK3', 'EEK4', 'EEK5'],
      ticks: ['Explains the social structure (family, clan, age groups or similar)',
              'Explains traditional and modern governance',
              'Explains the economic role of the site or community and how tourism benefits it'],
      prep: 'Prepare a short explanation of how the community is organised and governed, and how visitors\' money reaches the community.' },
    { codes: ['SO1-AC2', 'EEK11'],
      ticks: ['Presents more than one viewpoint and labels belief and documented fact',
              'Uses respectful, inclusive language',
              'Handles questions about race, prejudice or politics calmly and with facts'],
      prep: 'Prepare two viewpoints about your site and practise presenting both fairly. Think how you would answer a prejudiced remark calmly.' },
    { codes: ['SO3-AC3', 'SO3-AC4', 'EEK6'], crit: true,
      ticks: ['Professional, honest, punctual and non-discriminatory',
              'Fair benefit to the hosts (fees paid, crafts bought directly, no exploitation)',
              '!No litter; touches or removes nothing without permission',
              'Can explain the purpose and expected outcome of codes in the Code of Conduct when asked'],
      prep: 'Revise the 17-point Code of Conduct in Module 11. Be ready to explain the purpose and expected outcome of any two codes.' },
    { codes: ['SO3-AC4', 'CCFO1', 'CCFO2'],
      ticks: ['Keeps to the agreed times',
              'Handles any change with a reason, consultation with the hosts or operator, and a record',
              'Has a Plan B ready'],
      prep: 'Time your itinerary on a practice run. Write a Plan B for each stop (e.g. a ceremony closes a site, rain, a host is absent).' },
    { codes: ['CCFO4'],
      ticks: ['Clear, audible and engaging; uses stories',
              'Answers questions accurately, or admits uncertainty and promises to find out',
              'Involves the group and checks their wellbeing'],
      prep: 'Practise your commentary on family or friends. Ask them to tell you if they could not hear you or did not understand.' },
    { codes: ['SO3-AC1', 'SO3-AC2'], crit: true,
      ticks: ['Summarises the key messages and thanks the hosts',
              'Invites questions and shares the tourist feedback link or QR code',
              '!Accounts for all clients at the end'],
      prep: 'Prepare a 2-minute conclusion and a proper thank-you to the hosts. Have the tourist feedback link ready on your phone.' },
    { codes: ['SO3-AC5'],
      ticks: ['Self-evaluation report handed in within 24 hours',
              'Strengths are realistic and backed by evidence (feedback, timings)',
              'Improvements each have an action and a date'],
      prep: 'Straight after the practical, note what the clients, hosts and assessor said. Write your self-evaluation in the portal within 24 hours.' }
  ]
};

// US 335815 and US 335802 are written by hand; the Nature and Culture Site Guide unit standards are
// generated from their course packages (prac-units.js).
export const PRAC = Object.assign({ US335815: BIOME, US335802: CULTURE }, PRAC_MORE, PRAC_NVC, PRAC_DG);

/* Automatic practical for a unit standard that has no tailored criteria yet (future courses):
   built from the PoE unit's observation rows (title, linked codes, indicators separated by ";").
   P.auto = true makes the portal warn staff to add tailored criteria and an oral memo. */
const CRIT_RE = /safety|briefing|ethic|conduct|protection|hazard|emergenc|risk/i;
const SEEN_RE = /head ?counts?|accounts? for all|first-aid kit|no touching|no collecting|does not disturb|keeps? the group/i;
const AUTO = {};
function splitCodes(s) {
  return String(s || '').replace(/\([^)]*\)/g, '').split(/[,;]/).map(x => x.trim().replace(/\s+/g, '-')).filter(x => /^(SO\d+(-[A-Z]+\d*)?|EEK\d+|CCFO\d+)$/.test(x));
}
export function autoPrac(u) {
  if (!u || !Array.isArray(u.obs) || !u.obs.length) return null;
  if (AUTO[u.code]) return AUTO[u.code];
  return AUTO[u.code] = {
    auto: true,
    minutes: 'As agreed in your assessment plan (usually 1 to 3 hours, plus oral questions)',
    clients: 'As agreed in your assessment plan (usually at least 4 real or role-play clients)',
    day: ['Arrive early and check the site, weather and equipment.', 'Show your assessor your plan and risk assessment.', 'Brief your clients.',
          'Do the practical activity your assessment plan describes.', 'Conclude, share the feedback link and count your clients.',
          'Oral questions and verbal feedback. You and your assessor sign the observation sheet on the assessor\'s phone.', 'Within 24 hours: self-evaluation in the portal.'],
    bring: ['Your plan and risk assessment (uploaded, and on your phone)', 'A stocked first-aid kit', 'Water, hat, sunscreen and closed shoes',
            'A charged phone with emergency numbers saved (10177 ambulance, 112 from a cellphone)', 'Your LWEC learner ID or name badge'],
    safety: ['Keep your clients together and safe; head counts at every stop and at the end.', 'Know every client\'s medical needs before you start.',
             'Follow the site rules and the Code of Conduct.', 'Stop or change the activity when it becomes unsafe, and explain why.'],
    rows: u.obs.map(([title, codes, ind]) => {
      const ticks = String(ind || title).split(';').map(x => x.trim()).filter(Boolean).map(x => (SEEN_RE.test(x) ? '!' : '') + x.charAt(0).toUpperCase() + x.slice(1));
      const r = { codes: splitCodes(codes), ticks, prep: 'Practise until you can do this without help: ' + String(ind || title).replace(/;\s*/g, ', ') + '. Ask your mentor to watch and tell you which point you missed.' };
      if (CRIT_RE.test(title)) r.crit = true;
      return r;
    })
  };
}
// The practical for a unit standard: tailored (PRAC) first, otherwise automatic from the PoE unit u.
export function pracFor(code, u) { return PRAC[code] || autoPrac(u) || null; }
