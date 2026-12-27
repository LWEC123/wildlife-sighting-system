/* LWEC Learning Portal: every document a student hands in, one line per document (Zeriah, 26 Dec 2026:
   a student had to phone for help to upload his work, because one button served all ten stages and he had to
   name and sort the files himself).

   Each document: [key, name, what it must contain]. The student sees an Upload button next to each one;
   the portal names the file and stores these fields on the evidence document:
     stage      number (only in the Practical NVC box)
     part       the key below; 'all' = one file that holds every document of that stage
     partTitle  readable, e.g. "Stage 6: Brochure"
     origName   the student's own file name (name becomes "Stage 6 Brochure - Student Name.pdf")
   Older uploads have none of these. A student can say which document an older upload is; that is kept in
   poeL f.upPart {evidenceId: '6.brochure'}, because students may not change an evidence document.
   Public file: no memos. Never change a key that is in use; the names may change. */

// Practical NVC (course us900026, PoE slot U-WB): one list per stage, in stage order.
export const PHASE_PARTS = {
  us900026: [
    [['notes','Interview notes','Your notes on the 8 questions, with the name of the outfitter and the date.'],
     ['answer','What I heard that changes my business','At least 5 sentences: what changes your business idea or your prices.']],
    [['compare','Price comparison, with "My price and why"','From the Pricing Preparation: 3 to 5 real outfitters.'],
     ['coaching','Signed coaching record','From the Pricing Preparation, signed after your coaching hour.'],
     ['quotes','Supplier quotes','3 real quotes with supplier, date and price. You may choose 3 files at once.'],
     ['competitors','Competitor price table','3 outfitters, and where you found each price.'],
     ['calc','Calculator Step 3 and one Step 5 quote','Your daily rates, and a quote for a 7-day hunt. The Excel file or printouts.'],
     ['think','My 4 sentences about my price','Is your daily rate inside the competitors\' range? If not, what will you change?']],
    [['calc','Calculator Step 6','Your own season, not the Mopane Ridge example.'],
     ['special','"My special" table','One special for your quiet months that passes all five rules.']],
    [['calc','Calculator Step 7','The budget for one hunt of your own business.'],
     ['answers','My answers','Your answers to the Stage 4 questions in the guide.']],
    [['calc','Calculator Step 8','Your year budget with your own figures.'],
     ['answers','My answers (a to e)','Your answers to the Stage 5 questions in the guide.']],
    [['brochure','Brochure','1 to 2 pages: what you offer, what is included, how to book, your contact details, at least 2 photos.'],
     ['prices','Season price list','1 page: season dates, daily rates, trophy fees, deposit and cancellation terms.'],
     ['flyer','Hunting specials flyer','1 page: your special from Stage 3, with dates, price and terms.'],
     ['marketing','Marketing plan','The LWEC Marketing Plan worksheet, filled in.']],
    [['record','Outfitter days record','Filled in, and signed by your host on both days.'],
     ['points','My 3 points','What you will do differently in your own business because of what you saw.']],
    [['workbook','Compliance and Risk Workbook','Tasks 1 to 4, with the record page.']],
    [['plan','Business plan','All 11 sections, with your own figures.']],
    [['slides','My slides or pages for the panel','What you show the panel.'],
     ['wprecord','Workplace Phase record','The page with all the stages, initialled by your facilitator and signed by you. Upload it last.']]
  ]
};

const byAt = (a, b) => at(a) - at(b);
// A file that has just been sent has no server time yet: count it as now.
function at(e){ const t = e && e.at; return !t ? Date.now() : t.toMillis ? t.toMillis() : +t || Date.now(); }
const revAt = e => { const t = e.review && e.review.at; return !t ? 0 : t.toMillis ? t.toMillis() : +t || 0; };

/* Status of one document from its files: 'none' not started, 'in' handed in, 'ok' accepted, 'fix' fix this.
   A file sent back stays "fix this" until the student uploads another one after the assessor's note. */
export function docState(files){
  if(!files.length) return {s:'none', fix:null};
  const fix = files.slice().sort(byAt).filter(f => f.review && f.review.status === 'redo' && !files.some(g => g !== f && at(g) > revAt(f))).pop();
  if(fix) return {s:'fix', fix};
  const live = files.filter(f => !(f.review && f.review.status === 'redo'));
  return {s: live.some(f => !(f.review && f.review.status)) ? 'in' : 'ok', fix:null};
}

/* Which stage and document an upload is. L = the learner's poeL document (for older files they sorted).
   Returns {stage, part} or null. */
export function phaseKey(e, L){
  if(e.stage && e.part) return {stage:+e.stage, part:e.part};
  const m = /^(\d+)\.(\w+)$/.exec((((L || {}).f || {}).upPart || {})[e.id] || '');
  return m ? {stage:+m[1], part:m[2]} : null;
}

/* The whole box in one go: stages[i] = {n, docs:[{key,name,hint,files,s,fix}], all:[files], s, got}, loose = older
   files without a stage. Stage status: 'none' | 'part' (some documents in) | 'in' | 'ok' | 'fix'. */
export function phaseState(cid, files, L){
  const defs = PHASE_PARTS[cid]; if(!defs) return null;
  const loose = [], by = {};
  files.forEach(e => { const k = phaseKey(e, L), d = k && defs[k.stage - 1];
    if(!d || (k.part !== 'all' && !d.some(x => x[0] === k.part))) loose.push(e);
    else (by[k.stage + '.' + k.part] = by[k.stage + '.' + k.part] || []).push(e); });
  const stages = defs.map((d, i) => {
    const n = i + 1, all = (by[n + '.all'] || []).sort(byAt);
    const docs = d.map(([key, name, hint]) => { const own = (by[n + '.' + key] || []).sort(byAt); return Object.assign({key, name, hint, files:own}, docState(own.concat(all))); });
    const c = s => docs.filter(x => x.s === s).length, got = docs.length - c('none');
    return {n, docs, all, got, s: c('fix') ? 'fix' : !got ? 'none' : got < docs.length ? 'part' : c('ok') === docs.length ? 'ok' : 'in'};
  });
  // What to do next: first anything sent back, then the first document that is still missing, in stage order.
  let next = null;
  for(const st of stages){ const d = st.docs.find(x => x.s === 'fix'); if(d){ next = {stage:st.n, doc:d, fix:true}; break; } }
  if(!next) for(const st of stages){ const d = st.docs.find(x => x.s === 'none'); if(d){ next = {stage:st.n, doc:d, fix:false}; break; } }
  return {stages, loose, next, handed: stages.filter(s => s.s === 'in' || s.s === 'ok').length, accepted: stages.filter(s => s.s === 'ok').length};
}

/* For staff screens: which document an upload is and what it should contain, or null for an older file. */
export function partOf(e, L, ptype){
  if(!e) return null;
  const k = phaseKey(e, L), defs = PHASE_PARTS[e.cid || (e.us === 'SP900026' ? 'us900026' : '')], d = k && defs && defs[k.stage - 1];
  if(!d){ // other courses: ptype = the unit standard's practical type (poeUnit().ptype)
    if(!e.part) return null;
    const ps = slotParts(e.us, e.slot, String(e.mid || '').slice(0, 3), ptype) || [], hit = e.part === 'all' ? ps : ps.filter(x => x[0] === e.part);
    return {stage:null, part:e.part, title:e.partTitle || '', expect: hit.map(x => x[1] + (x[2] ? ': ' + x[2] : ''))}; }
  const list = k.part === 'all' ? d : d.filter(x => x[0] === k.part);
  return {stage:k.stage, part:k.part, title: 'Stage ' + k.stage + ': ' + (k.part === 'all' ? 'all documents in one file' : (list[0] || [])[1] || ''), expect: list.map(x => x[1] + ': ' + x[2])};
}

/* ---------- Every other course: the documents of each PoE upload task ----------
   Same lines as the Practical NVC box, in the module's to-do list and in My Portfolio of Evidence. A task that is
   one document has one line. [key, name, hint, optional]. An older upload without a part counts as the whole task,
   so nothing a student already finished opens again. */
const PLAN = ['plan','Plan or itinerary','Date, site, route, start and end times, what you do at each stop, your clients and permits.'];
const RISK = ['risk','Risk assessment','Each hazard, who it could harm, how you prevent it, emergency numbers and the nearest clinic or hospital.'];
const EQUIP = ['equip','Equipment list','Everything you take with you.'];
const HUNT = [['plan','Hunt plan','Date, farm or area, quarry, client wishes, permits, route, weapon and ammunition, your briefing, and your backup professional hunter.'],
  ['risk','Risk assessment','Firearms, dangerous animals, heat, vehicle and fire risks, emergency numbers, and the follow-up plan for a wounded animal.'], EQUIP];
const DESK = [['tasks','Completed workbook tasks','The tasks for this unit standard, with the documents or data you used. Black out personal details.'],
  ['show','What I will show my assessor','A few lines: what you will show and explain.']];
// U-PLAN by practical type (poe-defs.js STD_TYPE_PLAN has the full instructions)
const PLAN_PARTS = {
  hunt:HUNT, dg:HUNT, dgplan:HUNT, instruct:HUNT, hethics:HUNT, hlang:DESK, stats:DESK, business:DESK, special:DESK,
  trophy:[['plan','Trophy handling plan','The mount, skinning or caping method, treatment, marking and storage.'],['docs','Trophy documents','The trophy register, export or dip-and-pack documents and taxidermy instructions.'],EQUIP],
  measure:[['plan','Judging and measuring plan','The species and trophies, and the Rowland Ward and SCI score sheets and minimums.']],
  weapons:[['plan','Weapon plan','Rifle, calibre and ammunition for three quarries and why, your licence or permission, and the range booked.'],['log','Range log','Your earlier practice on the range.']],
  wildlife:[['plan','Field plan','The area and route, the species you expect, and the data sheet or logbook format.'],['risk','Risk assessment','Dangerous animals, heat and the emergency numbers.']],
  huntlaw:[['plan','Legal checklist','For a foreign client\'s hunt in your province, with the date you checked each Act and list.']],
  ohs:[['risk','Hazard and risk assessment for the camp','Each hazard and how you prevent it.'],['records','Incident register and training records','Black out personal details.']],
  arrival:[['plan','Arrival and departure plan','Client list, flights, transport, firearm import and the information you will give.']],
  team:[['plan','Team task plan','The task, the team members, their roles, and how you will review it.']],
  research:[['plan','Research plan or design','With the map, inventory or itinerary you will present.'],['sources','Sources and decisions','Your sources, the decisions you made, and what you will show your assessor.']],
  dgwalk:[['assess','Pre-walk assessment and equipment checklist','The terrain and conditions, and what you take with you.'],['route','Route plan','Map, distance, time, hazards, escape routes and pick-up points.'],['area','Dangerous animals of the area','Your outline.'],['brochure','Guest information brochure','What your guests must know.'],['plan','Emergency plan for this walk','Contacts, roles, GPS of pick-up points, procedures and evacuation route.']],
  emergency:[['plan','Site emergency plan','Alarm, roles, numbers, evacuation route, assembly point and equipment check.'],['drill','Drill scenario','As agreed with your assessor, with who plays the casualty and guests.']]
};
const SLOT_PARTS = {
  US335815:{
    'U-PLAN':[['plan','Tour plan','Date, site, route, times, what you interpret at each stop, at least 4 clients, permits.'],['route','Route map','A sketch or printed map with the stops numbered.'],RISK,['equip','Equipment list','First-aid kit, water, communication, field guides, binoculars.']],
    'U-BRIEF':[['script','Welcome and safety talk','One page: the words you will say. You may add a voice note.']],
    'U-FILE':[['file','Biome file','One Word or PDF file.']],
    'U-SIGNS':[['signs','Animal sign or sound','A sharp photo or a recording. Say where and when you found it.']],
    'U-VIDEO':[['video','Guiding video','5 to 10 minutes, a phone video is fine.']] },
  US335802:{
    'U-SITE':[['file','Site research report','One Word or PDF file.']],
    'U-GROUP':[['file','Target group profile','At least 4 clients, and what this means for your visit.']],
    'U-ITIN':[['file','Itinerary','Day, time, place and activity, with a Plan B.']],
    'U-BRIEF':[['script','Briefing script','The words you will say before the visit. You may add a voice note.'],['risk','Risk check table','Hazard, who could be harmed, prevention, responsible person, emergency contacts.']],
    'U-VIDEO':[['video','Guiding video','5 to 10 minutes, a phone video is fine.']] },
  SP900026:{
    'U-PLAN':{
      m03:[['self','Self-assessment form','Completed.'],['ideas','My 3 business ideas','With the pros and cons of each.'],['roleplay','Role-play notes','What you did and what you learned.']],
      m05:[['calc','Calculator with my prices','The Excel file or printouts.'],['clients','Client tasks','From the PM-02 project guide.'],['income','Income and expenditure statement','With your own figures.'],['ledger','Ledger accounts and trial balance','One file or clear photos.']] } }
};
const WB = [['workbook','Workplace workbook','Every task done and signed by your mentor.'],['proof','Photos, logs or recordings','If your workbook asks for them. You may choose several files at once.',true]];
/* The documents of one task. mid = module base such as 'm05' (only NVC U-PLAN differs per module; null there without mid).
   ptype = the unit standard's practical type (poe-defs.js). title = the PoE item's title, for a task not listed here. */
export function slotParts(code, slot, mid, ptype, title){
  let p = (SLOT_PARTS[code] || {})[slot];
  if(p && !Array.isArray(p)) p = p[mid] || null;
  else if(!p && slot === 'U-PLAN') p = PLAN_PARTS[ptype] || [PLAN, RISK, EQUIP];
  else if(!p && slot === 'U-WB') p = WB;
  else if(!p) p = [['file', String(title || 'My document').split(/[:(]/)[0].trim(), '']];
  return p;
}
export function slotMids(code, slot){ const p = (SLOT_PARTS[code] || {})[slot]; return p && !Array.isArray(p) ? Object.keys(p) : null; }

/* Status of one task: docs as in phaseState, all = files that hold the whole task (part 'all', or an older upload). */
export function taskState(parts, files){
  const known = f => f.part && f.part !== 'all' && parts.some(p => p[0] === f.part);
  const all = files.filter(f => !known(f)).sort(byAt);
  const docs = parts.map(([key, name, hint, opt]) => { const own = files.filter(f => f.part === key).sort(byAt); return Object.assign({key, name, hint, opt:!!opt, files:own}, docState(own.concat(all))); });
  const must = docs.filter(d => !d.opt || d.s === 'fix'), c = s => must.filter(d => d.s === s).length, got = must.length - c('none');
  return {docs, all, got, need:must.length, s: c('fix') ? 'fix' : !got ? (docs.some(d => d.s !== 'none') ? 'part' : 'none') : got < must.length ? 'part' : c('ok') === must.length ? 'ok' : 'in',
    next: docs.find(d => d.s === 'fix') || docs.find(d => d.s === 'none' && !d.opt) || null};
}
