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
export function partOf(e, L){
  if(!e) return null;
  const k = phaseKey(e, L), defs = PHASE_PARTS[e.cid || (e.us === 'SP900026' ? 'us900026' : '')], d = k && defs && defs[k.stage - 1];
  if(!d) return e.part ? {stage:null, part:e.part, title:e.partTitle || '', expect:[]} : null;
  const list = k.part === 'all' ? d : d.filter(x => x[0] === k.part);
  return {stage:k.stage, part:k.part, title: 'Stage ' + k.stage + ': ' + (k.part === 'all' ? 'all documents in one file' : (list[0] || [])[1] || ''), expect: list.map(x => x[1] + ': ' + x[2])};
}
