// Runs the browser checks (*-ui-check.js), the emulator checks and the access-rules check, each on a fresh set of emulators,
// and says which are steady, which fail every time and which are unreliable (pass and fail on the same code).
//
//   cd functions && npm ci && cd ..
//   node functions/test/run-checks.js                          every check once
//   node functions/test/run-checks.js --times 5 gap-ui repc-ui these checks, five times each
//
// It makes its own copy of the portal, wired to the emulators, and serves it on 127.0.0.1:8765, so nothing
// has to be prepared by hand and nothing reaches the live portal. The first run downloads the emulators and
// the packages below into $CHECK_TOOLS (default /tmp/lwec-check-tools). Needs Java 21 and Playwright.
// Logs and screenshots: $CHECK_OUT (default /tmp/lwec-check-out)/<check>-<run>/. After a failure, failed-<n>.png and
// the end of the log show what every open page looked like at that moment (check-evidence.js).
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const REPO = path.resolve(__dirname, '../..'), ROOT = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'lwec-portal-'))), TOOLS = process.env.CHECK_TOOLS || '/tmp/lwec-check-tools', OUT = process.env.CHECK_OUT || '/tmp/lwec-check-out';
const PKGS = ['firebase-tools@15.40.0', 'firebase@11.10.0', 'pdfjs-dist@3.11.174', '@firebase/rules-unit-testing@4.0.1'];
const ALL = 'functions,firestore,auth,storage', LIMIT = 4 * 60e3;
const CHECKS = {
  'gap-ui': { only: ALL, env: {} },
  'gap-photo-ui': { only: ALL, env: { WORKSUG_FAKE: '1' } },
  'modfb-ui': { only: ALL, env: { MODFB_FAKE: '1' } },
  'remind-ui': { only: ALL, env: { REMIND_FAKE: '1' } },
  'repc-ui': { only: ALL, env: { REPC_FAKE: '1' } },
  'resit-ui': { only: ALL, env: {} },
  'stuck-ui': { only: 'firestore,auth', env: {} },
  'tosign-uploads-ui': { only: ALL, env: {} },
  'work-ui': { only: ALL, env: { WORKSUG_FAKE: '1' } },
  'ui': { only: ALL, env: {} },
  'emulator': { only: 'functions,firestore,storage', env: { PREMARK_FAKE: '1' } },
  'daily-emulator': { only: 'functions,firestore,storage', env: { GMAIL_APP_PASSWORD: 'none' } },
  'scope-rules': { only: 'firestore,storage', env: {}, file: 'scope-rules-check.mjs' }
};

// The checks run on a copy of the repository, so work that goes on in it meanwhile cannot disturb them
// (the functions emulator restarts whenever a file in functions/ changes).
function copy() {
  const skip = new Set(['.git', 'node_modules']);
  fs.cpSync(REPO, ROOT, { recursive: true, filter: f => !skip.has(path.basename(f)) });
  fs.symlinkSync(path.join(REPO, 'functions/node_modules'), path.join(ROOT, 'functions/node_modules'));
  process.on('exit', () => fs.rmSync(ROOT, { recursive: true, force: true }));
}
// The portal, with its Firebase connections pointed at the emulators.
function wired() {
  let h = fs.readFileSync(path.join(ROOT, 'LWECCourses.html'), 'utf8');
  const swap = (a, b) => { if (h.split(a).length !== 2) throw new Error('LWECCourses.html changed: expected exactly one "' + a + '"'); h = h.replace(a, () => b); };
  swap('import { getAuth, ', 'import { connectAuthEmulator, getAuth, ');
  swap('import { getFirestore, ', 'import { connectFirestoreEmulator, getFirestore, ');
  swap('import { getStorage, ', 'import { connectStorageEmulator, getStorage, ');
  swap('import { getFunctions, ', 'import { connectFunctionsEmulator, getFunctions, ');
  swap('projectId: "lwec-field-logbook"', 'projectId: "demo-lwec"');
  swap('storageBucket: "lwec-field-logbook.firebasestorage.app"', 'storageBucket: "demo-lwec.appspot.com"');
  swap('const auth = getAuth(app);', 'const auth = getAuth(app); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });');
  swap('const db = getFirestore(app);', 'const db = getFirestore(app); connectFirestoreEmulator(db, "127.0.0.1", 8080);');
  swap('const storage = getStorage(app);', 'const storage = getStorage(app); connectStorageEmulator(storage, "127.0.0.1", 9199);');
  swap('const fns = getFunctions(app, FN_REGION);', 'const fns = getFunctions(app, FN_REGION); connectFunctionsEmulator(fns, "127.0.0.1", 5001);');
  swap("const STORE_HOST = 'https://firebasestorage.googleapis.com';", "const STORE_HOST = 'http://127.0.0.1:9199';");
  // pictures come from the storage emulator, which has no https
  swap("return /^https:\\/\\//i.test(u) ? u : '';", "return /^(https:\\/\\/|http:\\/\\/127\\.0\\.0\\.1:9199\\/)/i.test(u) ? u : '';");
  return h;
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf' };
function serve(html) {
  return new Promise((ok, no) => {
    const s = http.createServer((q, r) => {
      const p = decodeURIComponent(q.url.split(/[?#]/)[0]);
      if (p === '/LWECCourses.html') { r.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' }); return r.end(html); }
      const f = path.join(ROOT, path.normalize(p));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end('not found'); }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
    });
    s.on('error', no); s.listen(8765, '127.0.0.1', () => ok(s));
  });
}
function tools() {
  if (fs.existsSync(path.join(TOOLS, 'ready'))) return;
  fs.mkdirSync(TOOLS, { recursive: true }); fs.writeFileSync(path.join(TOOLS, 'package.json'), '{"private":true}');
  const run = (c, a) => execFileSync(c, a, { cwd: TOOLS, stdio: ['ignore', 'ignore', 'inherit'] });
  run('npm', ['i', '--no-audit', '--no-fund', ...PKGS]);
  for (const e of ['firestore', 'storage']) run(path.join(TOOLS, 'node_modules/.bin/firebase'), ['setup:emulators:' + e]);
  fs.writeFileSync(path.join(TOOLS, 'ready'), '');
}
function once(name, n) {
  const c = CHECKS[name], dir = path.join(OUT, name + '-' + n), tmp = path.join(dir, 'tmp');
  let file = path.join(ROOT, 'functions/test', c.file || name + '-check.js');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  // an ES module finds its packages next to itself, not through NODE_PATH, so it runs from the tools folder
  if (file.endsWith('.mjs')) { fs.copyFileSync(file, path.join(TOOLS, c.file)); file = path.join(TOOLS, c.file); }
  const log = fs.openSync(path.join(dir, 'log.txt'), 'w'), t0 = Date.now();
  return new Promise(ok => {
    const p = spawn(path.join(TOOLS, 'node_modules/.bin/firebase'), ['emulators:exec', '--config', 'firebase.test.json', '--project', 'demo-lwec', '--only', c.only, 'node --require ' + JSON.stringify(path.join(ROOT, 'functions/test/check-evidence.js')) + ' ' + JSON.stringify(file)],
      { cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: Object.assign({}, process.env, c.env, { SP: dir, TMPDIR: tmp, REPC_FAKE_LOG: path.join(tmp, 'repc-fake.json'), PREMARK_FAKE_LOG: path.join(tmp, 'premark-fake.json'), WORKSUG_FAKE_LOG: path.join(tmp, 'worksug-fake.jsonl'), FBJS: path.join(TOOLS, 'node_modules/firebase'), PDFJS: path.join(TOOLS, 'node_modules/pdfjs-dist'), NODE_PATH: [path.join(TOOLS, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(':') }) });
    let late = false;
    const timer = setTimeout(() => { late = true; try { process.kill(-p.pid, 'SIGTERM'); } catch (e) { /* already gone */ } }, LIMIT);
    p.on('exit', code => { clearTimeout(timer); fs.closeSync(log); ok({ pass: code === 0 && !late, late, sec: Math.round((Date.now() - t0) / 1000), dir }); });
  });
}
(async () => {
  const args = process.argv.slice(2), i = args.indexOf('--times'), times = i < 0 ? 1 : +args.splice(i, 2)[1];
  const names = args.length ? args : Object.keys(CHECKS), bad = names.filter(n => !CHECKS[n]);
  if (bad.length || !(times >= 1)) { console.error('Unknown check: ' + bad.join(', ') + '. Choose from: ' + Object.keys(CHECKS).join(', ')); process.exit(2); }
  tools(); copy();
  const s = await serve(wired()); let failed = false;
  for (const name of names) {
    const rs = []; for (let n = 1; n <= times; n++) rs.push(await once(name, n));
    const ok = rs.filter(r => r.pass).length; if (ok < times) failed = true;
    console.log((ok === times ? 'steady    ' : ok ? 'UNRELIABLE' : 'FAILS     ') + ' ' + name + ': passed ' + ok + ' of ' + times + ' (' + rs.map(r => r.sec + 's').join(', ') + ')');
    for (const r of rs.filter(x => !x.pass)) console.log('           ' + (r.late ? 'stopped after ' + LIMIT / 60e3 + ' minutes: ' : '') + path.join(r.dir, 'log.txt'));
  }
  s.close(); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
