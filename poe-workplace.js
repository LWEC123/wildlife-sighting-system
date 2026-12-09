/* ---------- Workplace schedule for the assessment plan (form 'plan', field 'wplace') ----------
   The assessor's plan has one box: "Workplace schedule: workplace, supervisor or mentor, contact
   number, dates and activities". The portal fills it in by itself from this file, so the assessor
   only checks it, changes what is different for this learner, and signs.

   WP_TASKS: per unit standard, the workplace activities in the order they are done, one per
   specific outcome (SO), taken from the LWEC Workplace and Practical Workbook of that unit
   standard (task numbers W1, W2 ... match the workbook). Each row: [task, notional hours,
   activity, evidence]. Add a unit standard here when its PoE goes onto the portal.

   The workplace is Africa Expectation Safari's t/a Limpopo Wildlife Eco College, Bandelierkop:
   CATHSSETA approved it as the workplace for SAQA 71549 on 15 Aug 2023. The NQF 2 skills programme
   unit standards (8478, 8440, 8460, 8438) are not 71549 unit standards, so for them the approval
   line is left out. */

export const WP_PLACE = {
  name: "Africa Expectation Safari's t/a Limpopo Wildlife Eco College (LWEC)",
  where: 'Bandelierkop, Limpopo',
  approval: 'CATHSSETA-approved workplace for SAQA 71549 (approved 15 August 2023)',
  phone: '+27 72 929 7167',          // the college number on the public contact page
  supervisor: 'E.Z. (Zeriah) Wessels', // workplace supervisor when no mentor is assigned
  supReg: '613/A/00337/2020'
};

// Unit standards that are NOT part of SAQA 71549 (NQF 2 skills programmes).
const NOT_71549 = ['US8478', 'US8440', 'US8460', 'US8438', 'US8478D', 'US8440D', 'US8460D'];

export const WP_TASKS = {
  /* ---- SAQA 71549 / Nature Site Guide NQF 4 ---- */
  US335815: [
    ['W1 (SO1)', 10, 'Guided walk or drive through the {site}: point out the geographical regions of the biome and its vegetation types (dominant plants, propagation, nutritional value, sustainability, impact) and the differences in fauna, flora, geology and climate.', 'Biome map with notes; mentor field observation'],
    ['W2 (SO2)', 10, 'Field identification on guided activities: name, identify and describe indicator plants and animals, place them in sub-groups, interpret signs and sounds, and explain biodiversity in taxonomic context.', 'Field Logbook entries; signs-and-sounds photo log; mentor observation'],
    ['W3 (SO3)', 10, 'Interpret the ecology of the biome to guests: plant and animal survival strategies, ecological interactions, and the soil catena and its link to plant and animal life.', 'Commentary observation; catena sketch'],
    ['W4 (SO4)', 10, 'Explain the geological history, local rocks and soils, climate, weather and seasonal change of the biome during a guided activity.', 'Commentary observation'],
    ['W5 (SO5)', 10, 'Conservation talk to guests: protected areas of the biome and what makes each special, the need to conserve, human pressures, tourism value, threats and solutions.', 'Protected areas list; short conservation presentation'],
    ['W6 (SO1 to SO5, EEK1)', 5, 'Plan the guided biome experience: tour plan, route map, risk assessment, and welcome and safety briefing for the observed practical.', 'Tour plan, route map and risk assessment; briefing script']
  ],
  US335802: [
    ['W1 (SO1)', 10, 'Research a South African cultural heritage site in {site} for its tourist value: record different viewpoints, compile the heritage area footprint and apply research protocols (permission, consent, sources).', 'Site Research Report with viewpoints, footprint map and protocol card'],
    ['W2 (SO2 AC1)', 6, 'Profile a target group: identify their cultural needs, limitations, interests and expectations.', 'Target group profile'],
    ['W3 (SO2 AC2)', 8, 'Design the guided cultural visit: select sites that match the group\'s interests and values, and write the itinerary.', 'Itinerary and visit design'],
    ['W4 (SO3 AC1 to AC3)', 8, 'Prepare the operational briefing for the itinerary: procedures, preventative measures against injuries, wounds, conditions and complaints, and the Code of Conduct (purpose and expected outcome).', 'Operational briefing script and risk check'],
    ['W5 (SO3 AC4)', 10, 'Conduct guided cultural experiences under mentorship according to the agreed itinerary, applying the Code of Conduct to cultural diversity and sensitivities.', 'Field Logbook (mentor-signed); video or audio of commentary; mentor observation'],
    ['W6 (SO3 AC5)', 3, 'Evaluate and report on own performance after the guided experience.', 'Self-evaluation report; tourist feedback forms']
  ],
  US335799: [
    ['W1 (SO1)', 11, 'Design a guided nature experience for a target group at the workplace site.', 'Experience design document; species list with taxonomy; source list'],
    ['W2 (SO2)', 11, 'Conduct the designed guided nature experience (briefing, guiding, interpretation).', 'Implementation plan; video or observation of briefing and guiding; mentor observation checklist'],
    ['W3 (SO3)', 11, 'Review own guiding performance against guest feedback and the Code of Conduct.', 'Guest feedback forms (portal); self-review; Code of Conduct checklist']
  ],
  US246740: [
    ['W1 (SO1)', 3, 'Identify the needs and expectations of guests during a guided activity or at reception.', 'Guest needs record; mentor observation; guest feedback'],
    ['W2 (SO2)', 3, 'Recognise guest dissatisfaction and take action to resolve it.', 'Complaint log; role-play observation or video'],
    ['W3 (SO3)', 3, 'Use opportunities to improve the quality of customer service.', 'Pre-arrival checklist; mentor observation'],
    ['W4 (SO4)', 3, 'Communicate with all guests in a friendly and courteous way.', 'Mentor observation; guest feedback']
  ],
  US335801: [
    ['W1 (SO1)', 8, 'Show knowledge of the guiding activity category (adventure, cultural or nature guiding), its operational instructions and legal framework.', 'Comparison table; operational instructions; legislative framework summary'],
    ['W2 (SO2)', 8, 'Plan and prepare a specific guiding activity: route, equipment, risk and logistics.', 'Activity plan; route evaluation; equipment list; risk assessment; logistics checklist'],
    ['W3 (SO3)', 8, 'Prepare participants for the guiding activity (information and briefing).', 'Participant information record (kept private); briefing notes; observation of briefing'],
    ['W4 (SO4)', 8, 'Supervise the guiding activity.', 'Monitoring plan; mentor observation checklist'],
    ['W5 (SO5)', 8, 'Conclude the guiding activity: debrief, incidents and equipment.', 'Debrief record; incident report (if any); equipment return checklist']
  ],
  US335797: [
    ['W1 (SO1)', 40, 'Prepare a walk in an area with potentially dangerous animals: pre-walk assessment of terrain and conditions, equipment checklist, area outline of dangerous animals, two route plans, back-up agreement and guest information brochure.', 'Pre-walk checklist; equipment checklist; area outline signed by a senior guide; route maps; brochure'],
    ['W2 (SO2)', 30, 'Observe and record the behaviour of potentially dangerous and other animals, alarm calls and spatial zones with your mentor.', 'Behaviour observation records; alarm call log; zones drawing'],
    ['W3 (SO3)', 50, 'Brief and lead practice walks with role-play guests: group cohesion, interpretation, approach, view and leave; confrontation role-plays; compile the emergency plan.', 'Briefing script; walk records signed by mentor; confrontation role-play records; emergency plan'],
    ['W4 (SO4)', 30, 'Mark vital areas on anatomical diagrams and practise the firearm action drill on a charging target under a qualified range officer.', 'Signed diagrams; range log of at least three sessions signed by the range officer']
  ],
  // Dangerous game versions (Dangerous Game Site Guide NQF 4, 8 Dec 2026): tasks set at a dangerous game lodge or reserve.
  US335799D: [
    ['W1 (SO1)', 30, 'Design a nature experience in a Big Five reserve: guest focus, site, flagship species classification, fauna and flora information file, ecology and natural phenomena, legal and company requirements.', 'Design brief; classification table; site information file with sources'],
    ['W2 (SO2)', 40, 'Implement nature experiences: implementation plan with Plan B, briefing of support staff and guests (vehicle or walk), preventative measures, identification of flora and fauna and interpretation of behaviour.', 'Implementation plan; Field Logbook records; mentor observation'],
    ['W3 (SO3)', 15, 'Evaluate experiences through guest and team feedback, write an improvement plan and record your code of conduct self-evaluation.', 'Feedback analysis; improvement plan; self-evaluations']
  ],
  US246740D: [
    ['W1 (SO1)', 8, 'Identify and meet the needs of guests at a dangerous game lodge, including safety needs and requests that must be declined.', 'Needs observation record; mentor observation'],
    ['W2 (SO2)', 8, 'Handle and resolve or refer guest complaints (role-play or real).', 'Complaint records'],
    ['W3 (SO3)', 7, 'Clarify bookings and prior requests (ages, activity rules, medical, dietary, gate times) and anticipate needs.', 'Booking checklists'],
    ['W4 (SO4)', 7, 'Welcome guests with the arrival safety briefing and accommodate cultural sensitivities.', 'Welcome observation; cultural sensitivity notes']
  ],
  US335801D: [
    ['W1 (SO1)', 15, 'Compare dangerous game activities for a client group; explain the operational science and technology; compile the legislative framework.', 'Activity comparison; legislative framework'],
    ['W2 (SO2)', 20, 'Design a walking activity in a Big Five area: client needs, route evaluation, equipment, risk assessment, impact plan, logistics and legal compliance.', 'Activity design; route map; risk assessment; logistics checklist'],
    ['W3 (SO3)', 15, 'Deal with guests\' medical and dietary notes and abilities; compile and present the briefings.', 'Briefing script; guest information review'],
    ['W4 (SO4)', 15, 'Monitor a walking activity, make and communicate adjustments.', 'Monitoring plan; adjustment record'],
    ['W5 (SO5)', 15, 'Conclude the activity: review, incident reports, feedback and equipment check.', 'Review; incident/near-miss reports; feedback; equipment checklist']
  ],
  US255914D: [
    ['W1 (SO1)', 25, 'Apply the safety and emergency policy of a dangerous game lodge or camp: hierarchy of controls, emergency plan (animal in camp, veld fire, medical), equipment inspection, legislation.', 'Policy review; hazard controls; emergency plan; inspection record'],
    ['W2 (SO2)', 20, 'Manage a dangerous game emergency incident in a drill (elephant in camp, guest collapse on a walk, vehicle breakdown near lions).', 'Drill observation; radio message; incident report'],
    ['W3 (SO3)', 15, 'Manage people\'s reactions and identify those affected after an incident.', 'Drill observation; reflection; list of those affected and their needs']
  ],
  US255914: [
    ['W1 (SO1)', 10, 'Apply the workplace safety and emergency policy to prevent incidents (emergency plan, equipment inspection, legislation).', 'Site emergency plan; equipment inspection record; legislation summary'],
    ['W2 (SO2)', 10, 'Manage an emergency incident affecting an individual, group or crowd (emergency drill).', 'Emergency drill observation; incident report completed for the drill'],
    ['W3 (SO3)', 10, 'Manage the reaction of people to a safety or emergency incident.', 'Drill observation; reflection on the drill']
  ],
  US335814: [
    ['W1 (SO1)', 12, 'Conduct a birding tour to locate, identify and interpret birds.', 'Field Logbook bird list; mentor observation of birding tour'],
    ['W2 (SO2)', 12, 'Discuss bird behaviour with guests in the field.', 'Commentary recording or observation'],
    ['W3 (SO3)', 12, 'Describe seasonal changes in distribution and behaviour of important species.', 'Seasonal calendar for the area'],
    ['W4 (SO4)', 12, 'Use a bird field guide in the field.', 'Mentor observation']
  ],
  US335803: [
    ['W1 (SO1)', 8, 'Research tour of a designated tourism site to prepare a guided experience.', 'Background research; route plan; site report; equipment record; site conduct rules'],
    ['W2 (SO2)', 8, 'Develop an inventory of the site.', 'Site inventory'],
    ['W3 (SO3)', 8, 'Design a guided nature, culture or adventure experience for the site.', 'Experience plan; itinerary; marketing material']
  ],
  /* ---- Culture Site Guide NQF 4 electives ---- */
  US119869: [
    ['W1 (SO1)', 8, 'Investigate how iron, farming and the first farmers reached southern Africa, using museum displays, a guided site and reliable sources.', 'Timeline and map; recorded guide talk or mentor observation; crop photo sheet; pottery comparison sheet'],
    ['W2 (SO2)', 8, 'Investigate mining and metallurgy at an Iron Age site, museum collection or reconstructed furnace.', 'Metals table; mentor observation of process explanation; interview notes and consent or source list; ore sources map'],
    ['W3 (SO3)', 8, 'Investigate Iron Age farming practices for the region.', 'Farming and storage study; mentor observation or recorded talk; storage photo sheet'],
    ['W4 (SO4)', 8, 'Read settlement patterns at one or more Iron Age sites (on site, or from plans and photographs).', 'Annotated plans; site interpretation sheet; architecture examples sheet; recorded talk or mentor observation'],
    ['W5 (SO5)', 8, 'Infer traditions and customs from Iron Age artefacts in a museum or from published photographs.', 'Ceramic classification record; phases and facies note; dating record; artefact interpretation sheet'],
    ['W6 (SO6)', 8, 'Identify evidence of trade and exchange in Iron Age southern Africa.', 'Trade objects record; trade routes map; written piece or recorded talk']
  ],
  US119877: [
    ['W1 (SO1)', 12, 'Outline the history of Stone Age studies using museums, sites and reliable sources.', 'Stone Age sequence chart; dating methods table; archaeologist and site profiles'],
    ['W2 (SO2)', 12, 'Classify Stone Age artefacts in a museum collection or from published photographs.', 'Artefact classification record; techniques record; analysis exercise'],
    ['W3 (SO3)', 12, 'Explain how lifeways are interpreted from a Stone Age site (on site, or from published plans and photographs).', 'Site features and sampling plan; resources and herders comparison; belief evidence record; mentor observation at a site'],
    ['W4 (SO4)', 12, 'Place the southern African Stone Age in a world context.', 'World context map and table; recorded talk or poster']
  ],
  US119870: [
    ['W1 (SO1)', 10, 'Access information on the chosen southern African archaeological site (agreed with the assessor).', 'Sources map; search log; reference list; repositories table and correspondence'],
    ['W2 (SO2)', 10, 'Research the history and significance of the site.', 'Site summary; opinions and contradictions table; position paragraphs'],
    ['W3 (SO3)', 10, 'Present the findings of the research.', 'Presentation plan; brochure or poster; video of presentation or assessor observation']
  ],
  /* ---- NQF 2 skills programmes (Nature Site Guide L2, Culture Site Guide L2) ---- */
  US8478: [
    ['W1 (SO1)', 14, 'Before a local guided experience, establish who the guests are, their needs, limitations and expectations, and check the equipment.', 'Guest profile form; adaptation note; signed equipment checklist; mentor observation'],
    ['W2 (SO2)', 14, 'Identify and assess locally accessible heritage resources and plan a guided experience around them.', 'Site list with photos; interview notes and consent; written experience plan and route map'],
    ['W3 (SO3)', 14, 'Present the guided experience with informed, correct and entertaining commentary.', 'Video clip (max 5 min) or mentor observation; source list; guest feedback'],
    ['W4 (SO4)', 14, 'Apply professional ethics throughout the guided experience.', 'Mentor observation checklist; reflection on one ethical situation'],
    ['W5 (SO5)', 14, 'Ensure the health and safety of guests in line with the law (safety briefing, risk assessment).', 'Route risk assessment; emergency contact list; mentor observation of safety briefing'],
    ['W6 (SO6)', 14, 'Ensure the legal requirements of the guided experience are met (service sold versus delivered).', 'Booking versus delivery comparison; itinerary change record (if any)'],
    ['W7 (SO7)', 14, 'Reflect on the guided experience afterwards.', 'Guest feedback forms; self-evaluation; mentor testimony of oral report']
  ],
  US8440: [
    ['W1 (SO1)', 17, 'In the area of operation, point out and identify prominent plants and animals and add interesting information.', 'Field Logbook species list; photos; mentor observation in the field'],
    ['W2 (SO2)', 17, 'Explain basic animal behaviour and ecological principles to guests in the field.', 'Commentary recording or observation; food chain drawing'],
    ['W3 (SO3)', 17, 'Identify and interpret obvious signs and sounds, especially warning signals.', 'Spoor and droppings photos with notes; sound log; mentor observation'],
    ['W4 (SO4)', 17, 'Point out evidence of human habitation and briefly relate the cultural history.', 'Photos with notes; short written summary of cultural history and sources'],
    ['W5 (SO5)', 17, 'Night activity: point out the most prominent stars, planets and constellations.', 'Star chart marked by the learner; mentor observation of night activity'],
    ['W6 (SO6)', 17, 'Orientate in the natural environment using natural and man-made features.', 'Route sketch with orientation notes; mentor observation']
  ],
  US8460: [
    ['W1 (SO1)', 66, 'Identify clearly defined spoor of small to large animals in the field.', 'Spoor photo log in the Field Logbook; mentor or assessor field observation'],
    ['W2 (SO2)', 66, 'Systematically follow the track of a large ungulate (or a person) under easy conditions until it is found (at least 30 minutes).', 'GPS track or route sketch; mentor or assessor observation; tracking log'],
    ['W3 (SO3)', 66, 'Estimate the age of spoor as less than a day, one to two days, or older.', 'Spoor ageing record; mentor sign-off']
  ],
  // Dangerous game versions (Dangerous Game Site Guide NQF 2, 8 Dec 2026): tasks set at a dangerous game lodge or reserve.
  US8478D: [
    ['W1 (SO1)', 14, 'Before a guided experience at a dangerous game lodge, establish who the guests are, their needs, limitations (age, fitness, medical) and expectations, and check the vehicle, radio and first-aid kit.', 'Guest profile form; adaptation note; signed vehicle and equipment checklist; mentor observation'],
    ['W2 (SO2)', 14, 'Identify and assess heritage resources of the reserve (Big Five, rhino conservation, cultural sites) and plan a guided experience with a safe route and stops.', 'Site list with photos; experience plan and route map with safe stop points (no rhino locations)'],
    ['W3 (SO3)', 14, 'Present the guided experience with informed, correct and entertaining commentary, including what dangerous animal behaviour means for guest safety.', 'Video clip (max 5 min) or mentor observation; source list; guest feedback'],
    ['W4 (SO4)', 14, 'Apply professional ethics throughout: animal welfare at sightings, no off-road or baiting, no sharing of rhino locations.', 'Mentor observation checklist; reflection on one ethical situation'],
    ['W5 (SO5)', 14, 'Ensure guest health and safety in a Big Five area: vehicle and walking safety briefing, risk assessment and emergency plan.', 'Route risk assessment; emergency contact list; mentor observation of safety briefing'],
    ['W6 (SO6)', 14, 'Ensure the legal requirements are met (service sold versus delivered, reserve rules, indemnities).', 'Booking versus delivery comparison; reserve rules checklist'],
    ['W7 (SO7)', 14, 'Reflect on the guided experience afterwards.', 'Guest feedback forms; self-evaluation; mentor testimony of oral report']
  ],
  US8440D: [
    ['W1 (SO1)', 17, 'In the traversing area of a Big Five reserve, point out and identify prominent plants and animals, including the dangerous ones, and add interesting information.', 'Field Logbook species list; photos; mentor observation in the field'],
    ['W2 (SO2)', 17, 'Explain basic animal behaviour (including warning behaviour of elephant, buffalo, rhino, lion) and ecological principles to guests.', 'Commentary recording or observation; behaviour records'],
    ['W3 (SO3)', 17, 'Identify and interpret obvious signs and sounds, especially alarm calls and warning signals of dangerous animals.', 'Spoor and droppings photos with notes; alarm call log; mentor observation'],
    ['W4 (SO4)', 17, 'Point out evidence of human habitation in the area and relate its cultural history.', 'Photos with notes; short written summary with sources'],
    ['W5 (SO5)', 17, 'Night activity at a safe open stop or in camp: point out prominent stars, planets and constellations.', 'Star chart marked by the learner; mentor observation of night activity'],
    ['W6 (SO6)', 17, 'Orientate in the traversing area using natural and man-made features.', 'Area map and route sketch with orientation notes; mentor observation']
  ],
  US8460D: [
    ['W1 (SO1)', 66, 'Identify clearly defined spoor of small to large animals (mongoose, genet, civet, caracal, impala, elephant, steenbok, leguaan, ostrich) in a Big Five area, always with a qualified armed mentor.', 'Spoor notebook with sketches, photos and measurements; mentor or assessor field observation'],
    ['W2 (SO2)', 66, 'With a qualified armed guide, systematically follow the track of giraffe, kudu, rhino or elephant (or a person) for at least 30 minutes until it is found. Never cats.', 'Tracking log with time and route sketch (no rhino locations); mentor or assessor observation'],
    ['W3 (SO3)', 66, 'Estimate the age of spoor as less than a day, one to two days, or older, using weather, soil and other tracks.', 'Spoor ageing experiment and records; mentor sign-off']
  ],
  US8438: [
    ['W1 (SO1, note 1)', 20, 'Establish the needs, interests and expectations of a target group for a local cultural experience.', 'Target group profile; mentor observation'],
    ['W2 (SO1, notes 2 and 3)', 20, 'Identify South African heritage as reflected locally and select cultural resources, sites and living culture for the group.', 'Local heritage resource list with photos and sources'],
    ['W3 (SO1, note 4)', 20, 'Access oral history and indigenous knowledge with permission (community interview).', 'Interview notes and consent; source list'],
    ['W4 (SO1, note 5)', 20, 'Present authentic interpretation with multiple perspectives and no stereotyping on a guided cultural experience.', 'Video or mentor observation of commentary; guest feedback'],
    ['W5 (SO1, note 6)', 20, 'Construct an itinerary for a guided cultural experience in a limited geographical area.', 'Itinerary and route map']
  ]
};

/* ---------- dates ---------- */
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function pd(s){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||'')); return m? new Date(+m[1], +m[2]-1, +m[3]) : null; }
function fd(d){ return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear(); }
function add(d, n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
/* Days off: suggested dates never fall on a weekend, a South African public holiday or a college
   break. COLLEGE_BREAKS: [first day off, last day off, why]. Add the next break here when it is known.
   Zeriah, 30 Nov 2026: students are on holiday and back on 15 February 2027. */
export const COLLEGE_BREAKS = [
  ['2026-11-30', '2027-02-14', 'December holiday (students back 15 February 2027)']
];
function iso(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function easter(y){ // Gregorian Easter Sunday (Meeus/Jones/Butcher)
  const a=y%19, b=Math.floor(y/100), c=y%100, d=Math.floor(b/4), e=b%4, f=Math.floor((b+8)/25), g=Math.floor((b-f+1)/3),
    h=(19*a+b-d-g+15)%30, i=Math.floor(c/4), k=c%4, l=(32+2*e+2*i-h-k)%7, m=Math.floor((a+11*h+22*l)/451);
  return new Date(y, Math.floor((h+l-7*m+114)/31)-1, ((h+l-7*m+114)%31)+1); }
const HOL={};
// SA public holidays (Public Holidays Act 36 of 1994): a holiday on a Sunday moves to the Monday.
export function saHolidays(y){
  if(HOL[y]) return HOL[y];
  const out=new Set();
  [[1,1],[3,21],[4,27],[5,1],[6,16],[8,9],[9,24],[12,16],[12,25],[12,26]].forEach(([m,d])=>{
    const x=new Date(y, m-1, d); out.add(iso(x)); if(x.getDay()===0) out.add(iso(add(x,1))); });
  const es=easter(y); out.add(iso(add(es,-2))); out.add(iso(add(es,1)));   // Good Friday, Family Day
  return HOL[y]=out;
}
export function isOffDay(d){
  const day=d.getDay(); if(day===0 || day===6) return true;
  const k=iso(d); if(saHolidays(d.getFullYear()).has(k)) return true;
  return COLLEGE_BREAKS.some(b=>k>=b[0] && k<=b[1]);
}
export function nextOnDay(d){ let x=new Date(d); x.setHours(0,0,0,0); while(isOffDay(x)) x=add(x,1); return x; }
export function addOnDays(d, n){ let x=new Date(d); x.setHours(0,0,0,0); let k=0; while(k<n){ x=add(x,1); if(!isOffDay(x)) k++; } return x; }
function range(a, b){ return a.getTime()===b.getTime()? fd(a) : (a.getFullYear()===b.getFullYear()? (a.getMonth()===b.getMonth()? a.getDate() : a.getDate()+' '+MON[a.getMonth()]) : fd(a))+' to '+fd(b); }

/* Build the schedule text.
   o = {code, v: plan values (start, end, summ, prac, venue, poe, choice), mentor, logRule, today}
   Dates come from the plan's own date fields: the activities are spread evenly over the working days
   of the formative period (start, or today if later, to end). Without dates, eight working weeks. */
export function workplaceSchedule(o){
  const code=o.code, tasks=WP_TASKS[code]; if(!tasks) return '';
  const v=o.v||{}, P=WP_PLACE, us=code.replace('US','US ');
  const today=o.today||new Date(); today.setHours(0,0,0,0);
  // Activities are planned from today (or the plan's start, if later) on working days only:
  // no weekends, public holidays or college breaks.
  let s=pd(v.start)||today; if(s<today) s=today; s=nextOnDay(s);
  let e=pd(v.end); if(!e || e<s) e=addOnDays(s, 39);
  const on=[]; for(let x=new Date(s); x<=e; x=add(x,1)) if(!isOffDay(x)) on.push(x);
  if(!on.length) on.push(s);
  const days=on.length, n=tasks.length;
  const site=(v.choice||'').split(':')[0].trim();   // 'Savanna Biome: ...' -> 'Savanna Biome'
  const L=[];
  L.push('Workplace: '+P.name+', '+P.where+'.'+(NOT_71549.includes(code)? '' : ' '+P.approval+'.'));
  L.push('Workplace supervisor / mentor: '+(o.mentor? o.mentor : P.supervisor+' (registered assessor, reg. '+P.supReg+')')+'.');
  L.push('Contact number: '+P.phone+'.');
  if(v.venue || v.choice) L.push('Practical site: '+String(v.venue || v.choice).trim().replace(/\.$/,'')+'.');
  L.push('');
  L.push('Workplace activities and dates ('+us+'):');
  tasks.forEach((t, i)=>{
    const a=on[Math.floor(days*i/n)], b=on[Math.max(Math.floor(days*(i+1)/n)-1, Math.floor(days*i/n))];
    const act=t[2].split('{site}').join(site || (code==='US335802'? 'the chosen province' : 'biome at the workplace'));
    L.push((i+1)+'. '+range(a, b)+' · '+t[0]+', about '+t[1]+' h: '+act+' Evidence: '+t[3]+'.');
    L.push('');
  });
  let k=n;
  if(o.logRule) L.push((++k)+'. Throughout ('+range(s, pd(v.prac)||e)+'): '+o.logRule, '');
  [[pd(v.summ), 'final written assessment.'],
   [pd(v.prac), 'observed practical'+(v.venue? ' at '+v.venue : '')+', observed by the assessor; mentor report requested the same day.'],
   [pd(v.poe), 'Portfolio of Evidence complete; logbook and activities signed off by the supervisor / mentor.']]
    .filter(x=>x[0]).sort((x, y)=>x[0]-y[0]).forEach(x=>L.push((++k)+'. '+fd(x[0])+': '+x[1], ''));
  L.push('Each activity is signed off in the Field Logbook or the portal by the supervisor / mentor when done.');
  return L.join('\n');
}

/* Show the schedule text formatted: headings and the "1. dates · task, hours:" part of every
   activity in bold, a little space before each numbered activity. Works on any text, also on
   schedules saved before the blank lines were added. Returns safe HTML. */
export function wpHtml(text){
  const esc=x=>String(x).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const out=[]; let gap=false;
  String(text||'').split('\n').forEach(line=>{
    const t=line.trim(); if(!t){ gap=true; return; }
    let m, h;
    if(/:$/.test(t) && t.length<=120) h='<b>'+esc(t)+'</b>';
    else if((m=/^(\d+\.\s[^:]{0,120}?:)(.*)$/.exec(t))) h='<b>'+esc(m[1])+'</b>'+esc(m[2]);
    else if((m=/^([A-Z][A-Za-z /]{0,45}:)(.*)$/.exec(t))) h='<b>'+esc(m[1])+'</b>'+esc(m[2]);
    else h=esc(t);
    const num=/^\d+\.\s/.test(t), head=/:$/.test(t);
    out.push('<div style="margin-top:'+(out.length && (gap||num||head)? (head? '12px' : '8px') : '0')+';">'+h+'</div>');
    gap=false;
  });
  return out.join('');
}
