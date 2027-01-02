// The assessment plan is one form for every unit standard, so it may not name a module number: on 2 Jan 2027 the plan
// of an 8-module unit standard said "Final written assessment (M12)".   node functions/test/plan-words.test.mjs
import assert from 'assert'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poe-'));
fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');   // the page loads these files as modules
for (const f of ['poe-defs.js', 'prac-units.js', 'nvc-units.js', 'dg-units.js']) fs.copyFileSync(path.join(repo, f), path.join(dir, f));
const { POE_FORMS, POE_UNITS } = await import(pathToFileURL(path.join(dir, 'poe-defs.js')).href);
fs.rmSync(dir, { recursive: true, force: true });
for (const [k, f] of Object.entries(POE_FORMS)) for (const x of f.fields || [])
  assert.doesNotMatch([x.l, x.v].filter(y => typeof y === 'string').join(' '), /\bM\d{1,2}\b/, 'form ' + k + ', field ' + x.k + ' names a module number');
const plan = Object.fromEntries(POE_FORMS.plan.fields.map(x => [x.k, x]));
assert.match(plan.summ.l, /last module/); assert.match(plan.methods.v, /last module/);
for (const u of Object.values(POE_UNITS).filter(x => x.std)) assert.doesNotMatch(u.items.map(i => i.title).join(' | '), /\(M12/, u.code);
console.log('assessment plan words: ok');
