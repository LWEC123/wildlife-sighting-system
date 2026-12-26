// Writes functions/work-briefs.json: the task instructions of every PoE upload task, for the server
// (functions/worksug.js), which cannot load poe-defs.js itself. Run again after changing an upload task
// in poe-defs.js, nvc-units.js, prac-units.js, dg-units.js or poe-steps.js:
//   node tools/gen_work_briefs.mjs
// functions/test/worksug.test.js fails when the file is out of date.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { POE_UNITS } from '../poe-defs.js';
import { POE_STEPS } from '../poe-steps.js';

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
