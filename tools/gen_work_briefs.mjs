// Writes functions/work-briefs.json: the task instructions of every PoE upload task, for the server
// (functions/worksug.js), which cannot load poe-defs.js itself. Run again after changing an upload task
// in poe-defs.js, nvc-units.js, prac-units.js, dg-units.js, poe-steps.js or upload-parts.js:
//   node tools/gen_work_briefs.mjs
// functions/test/worksug.test.js fails when the file is out of date.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { POE_UNITS } from '../poe-defs.js';
import { POE_STEPS } from '../poe-steps.js';
import { PHASE_PARTS, slotParts, slotMids } from '../upload-parts.js';

export function briefs(){
  const out = {};
  for (const [code, u] of Object.entries(POE_UNITS)) {
    const names = Object.fromEntries(u.outcomes || []), slots = {};
    for (const it of u.items || []) if (it.kind === 'upload') {
      const o = { title: it.title, brief: it.brief || [] };
      const oc = (it.codes || []).filter(c => names[c]).map(c => c + ': ' + names[c]); if (oc.length) o.outcomes = oc;
      const mods = {};
      for (const [mid, steps] of Object.entries(POE_STEPS[code] || {})) for (const s of (Array.isArray(steps) ? steps : []))
        if (s.t === 'up' && s.slot === it.id) mods[mid] = s.what + '. ' + s.how;
      if (Object.keys(mods).length) o.mods = mods;
      // parts: what each document of the task must contain. Keys: '6.brochure' (Practical NVC stage), 'plan' or 'm05/plan'
      const parts = {}, add = (pre, list) => (list || []).forEach(([k, name, hint]) => { if (hint) parts[pre + k] = name + ': ' + hint; });
      if (code === 'SP900026' && it.id === 'U-WB') PHASE_PARTS.us900026.forEach((list, i) => add((i + 1) + '.', list));
      const mids = slotMids(code, it.id); if (mids) mids.forEach(m => add(m + '/', slotParts(code, it.id, m, u.ptype))); else add('', slotParts(code, it.id, '', u.ptype));
      if (Object.keys(parts).length) o.parts = parts;
      slots[it.id] = o;
    }
    if (Object.keys(slots).length) out[code] = { title: u.title, slots };
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = new URL('../functions/work-briefs.json', import.meta.url);
  writeFileSync(f, JSON.stringify(briefs(), null, 1) + '\n'); console.log('written', fileURLToPath(f));
}
