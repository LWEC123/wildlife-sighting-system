// Runs every offline test (test/*.test.js and *.test.mjs), each in its own process:  npm test
// These need no Firebase and no internet. The browser and emulator checks: see run-checks.js.
//   TIMES=5 npm test     each test five times, to find one that is not steady
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const times = +process.env.TIMES || 1, files = fs.readdirSync(__dirname).filter(f => /\.test\.m?js$/.test(f)).sort();
let failed = 0;
for (const f of files) {
  let ok = 0, out = '';
  for (let i = 0; i < times; i++) { const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', timeout: 120e3 }); if (r.status === 0) ok++; else out = r.stdout + r.stderr; }
  if (ok < times) failed++;
  console.log((ok === times ? '✔ ' : ok ? '✘ UNRELIABLE ' : '✘ ') + f + (times > 1 ? ' (' + ok + ' of ' + times + ')' : ''));
  if (out) console.log(out.split('\n').slice(-25).join('\n'));
}
console.log(failed ? failed + ' of ' + files.length + ' tests failed' : 'All ' + files.length + ' tests passed');
process.exit(failed ? 1 : 0);
