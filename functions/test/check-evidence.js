// Loaded into every check by run-checks.js. When a check fails, it saves a picture and the text of every
// open page before the check stops, because an unreliable test may not fail the same way again.
const path = require('path'), Module = require('module'), pages = [];
const load = Module._load;
Module._load = function (name, ...a) {
  const m = load.call(this, name, ...a);
  if (name === 'playwright' && m.chromium && !m.chromium.lwecWatched) {
    m.chromium.lwecWatched = true; const launch = m.chromium.launch;
    m.chromium.launch = async function (...o) {
      const b = await launch.apply(this, o), ctx = b.newContext;
      b.newContext = async function (...c) { const x = await ctx.apply(this, c); x.on('page', p => { p.lwecLog = []; p.on('console', e => p.lwecLog.push(e.type() + ': ' + e.text().slice(0, 300))); pages.push(p); }); return x; };
      return b;
    };
  }
  return m;
};
const exit = process.exit; let busy = false;
process.exit = function (code) {
  if (!code || busy || !pages.length) return exit.apply(process, arguments);
  busy = true; setTimeout(() => exit.call(process, code), 20000);
  (async () => {
    for (const [i, p] of pages.entries()) {
      if (p.isClosed()) continue;
      try {
        await p.screenshot({ path: path.join(process.env.SP || '.', 'failed-' + (i + 1) + '.png'), timeout: 5000 });
        console.log('PAGE ' + (i + 1) + ' at the failure: ' + (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 1500));
        console.log('PAGE ' + (i + 1) + ' console: ' + p.lwecLog.slice(-15).join(' | '));
      } catch (e) { console.log('PAGE ' + (i + 1) + ': ' + e.message.split('\n')[0]); }
    }
    exit.call(process, code);
  })();
};
