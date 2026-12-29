// Makes one file, "LWEC PDF to Word.html", that works by double-clicking it, without internet.
//   npm i esbuild   (anywhere)   then   node tools/build-pdf-single.mjs <folder with node_modules> <output file>
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const [, , mods, out] = process.argv, P = path.resolve(import.meta.dirname, '../pdf'), esbuild = createRequire(path.resolve(mods, 'x.js'))('esbuild');
const b64 = f => fs.readFileSync(path.join(P, 'lib', f)).toString('base64'), safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const entry = `
import { settings } from './convert.js';
import { files } from './ocr.js';
const raw = id => Uint8Array.from(atob(document.getElementById(id).textContent.trim()), c => c.charCodeAt(0));
const link = (id, type = 'text/javascript') => URL.createObjectURL(new Blob([raw(id)], { type }));
settings.worker = link('f-worker');
settings.extra = { standardFontDataUrl: 'x/', wasmUrl: 'x/', useWorkerFetch: false, BinaryDataFactory: class { async fetch({ filename }) { return raw('f-' + filename); } } };
// the reading engine asks for its language files by name; inside this one file they come from here
const text = id => document.getElementById(id).textContent.trim();
const shim = () => 'const LANG = { eng: "' + text('f-eng') + '", afr: "' + text('f-afr') + '" }, get = self.fetch.bind(self); self.fetch = async (u, o) => { const m = /(eng|afr)\\.traineddata/.exec(String(u)); return m ? new Response(Uint8Array.from(atob(LANG[m[1]]), c => c.charCodeAt(0))) : get(u, o); };';
files.options = { workerPath: URL.createObjectURL(new Blob([raw('f-core'), '\\n', shim(), '\\n', raw('f-ocrworker')], { type: 'text/javascript' })), corePath: 'built-in.js', langPath: 'https://built.in', workerBlobURL: false, cacheMethod: 'none' };
files.engine = () => link('f-ocr');
import('./app.js');`;
const js = (await esbuild.build({ stdin: { contents: entry, resolveDir: P, loader: 'js' }, bundle: true, format: 'esm', minify: true, write: false, target: 'chrome110', splitting: false, legalComments: 'none', logLevel: 'error' })).outputFiles[0].text;
const data = [['worker', 'pdf.worker.min.mjs'], ['ocr', 'ocr/tesseract.min.js'], ['ocrworker', 'ocr/worker.min.js'], ['core', 'ocr/tesseract-core-simd-lstm.wasm.js'], ['eng', 'ocr/eng.traineddata.gz'], ['afr', 'ocr/afr.traineddata.gz'],
  ...fs.readdirSync(path.join(P, 'lib/wasm')).filter(f => f.endsWith('.wasm')).map(f => [f, 'wasm/' + f]), ...fs.readdirSync(path.join(P, 'lib/standard_fonts')).filter(f => /\.(pfb|ttf)$/.test(f)).map(f => [f, 'standard_fonts/' + f])];
let h = fs.readFileSync(path.join(P, 'index.html'), 'utf8');
const swap = (a, b) => { if (h.split(a).length !== 2) throw new Error('index.html changed: ' + a); h = h.replace(a, () => b); };
h = h.replace(/content="default-src 'self'[^"]*"/, `content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src blob: data:; img-src blob: data:; font-src blob: data:; style-src 'unsafe-inline'"`);
swap('<link rel="manifest" href="manifest.json">\n', ''); swap('<link rel="icon" type="image/png" href="../icons/lwec-192.png">\n', ''); swap('<script src="../lwec-bar.js" defer></script>\n', '');
swap('<link rel="stylesheet" href="pdf.css">', '<style>' + fs.readFileSync(path.join(P, 'pdf.css'), 'utf8') + '</style>');
swap('<script src="../lib/jszip-3.10.2.min.js" defer></script>', '<script>' + safe(fs.readFileSync(path.join(P, '../lib/jszip-3.10.2.min.js'), 'utf8')) + '</script>');
swap('<script type="module" src="app.js"></script>', '');
swap('</body>', data.map(([id, f]) => `<script type="application/octet-stream" id="f-${id}">${b64(f)}</script>`).join('\n') + '\n<script type="module">' + safe(js) + '</script>\n</body>');
fs.writeFileSync(out, h); console.log((h.length / 1048576).toFixed(1) + ' MB');
