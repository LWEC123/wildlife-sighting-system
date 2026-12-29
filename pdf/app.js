import { openPdf, toWord, settings } from './convert.js';
import { ocr } from './ocr.js';
settings.ocr = ocr;

const $ = id => document.getElementById(id), queue = [];
let busy = false;

function askPassword(again) {
  return new Promise(ok => {
    const d = $('pass'); $('pw').value = '';
    $('passMsg').textContent = again ? 'That password didn\'t open it. Try again.' : 'This PDF is locked. Type its password to open it.';
    d.returnValue = 'cancel'; d.onclose = () => ok(d.returnValue === 'ok' ? $('pw').value : null); d.showModal(); $('pw').focus();
  });
}
const pages = l => { const out = []; for (let i = 0; i < l.length; i++) { let j = i; while (l[j + 1] === l[j] + 1) j++; out.push(j > i ? l[i] + '–' + l[j] : '' + l[i]); i = j; } return (l.length > 1 ? 'Pages ' : 'Page ') + out.join(', ').replace(/, ([^,]*)$/, ' and $1'); };
function notes(r) {
  const n = [], many = l => l.length > 1;
  if (r.scanned.length) n.push(`${pages(r.scanned)} ${many(r.scanned) ? 'are scans' : 'is a scan'}. Check names, ID numbers, dates and amounts against the PDF.`);
  if (r.weak.length) n.push(`${pages(r.weak)} ${many(r.weak) ? 'were' : 'was'} hard to read, so expect more mistakes there.`);
  if (r.drawings.length) n.push(`${pages(r.drawings)} ${many(r.drawings) ? 'have' : 'has'} a drawing or chart. It is in Word as a picture.`);
  if (r.fields) n.push(`${r.fields} ${r.fields > 1 ? 'boxes' : 'box'} to fill in or tick came along and still work in Word.`);
  return n;
}
function add(files) {
  for (const f of files) {
    const li = document.createElement('li');
    li.innerHTML = '<div class="top"><span class="name"></span><span class="say">Waiting</span><button type="button" class="btn quiet stop">Cancel</button></div>';
    li.querySelector('.name').textContent = f.name; $('list').append(li);
    const job = { f, li }; queue.push(job);
    li.querySelector('.stop').onclick = () => { job.stop = true; if (!job.on) { queue.splice(queue.indexOf(job), 1); li.remove(); } else li.querySelector('.say').textContent = 'Stopping…'; };
  }
  next();
}
async function next() {
  if (busy || !queue.length) return;
  busy = true; const job = queue.shift(), { f, li } = job, say = li.querySelector('.say'), bar = document.createElement('progress'); job.on = true;
  bar.max = 1; li.append(bar); say.textContent = 'Opening…';
  let doc;
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (!bytes.length) throw Object.assign(new Error(), { name: 'EmptyFile' });
    doc = await openPdf(bytes, askPassword);
    const r = await toWord(doc, { lang: $('lang').value, cancelled: () => job.stop, progress: p => {
      if (job.stop) return;
      bar.value = (p.page - 1 + (p.step === 'scan' ? p.part : p.step === 'write' ? 1 : 0.5)) / p.pages;
      say.textContent = p.step === 'write' ? 'Writing the Word document…' : `${p.step === 'scan' ? 'Reading scanned page' : 'Page'} ${p.page} of ${p.pages}`;
    } });
    if (job.stop) throw new Error('cancelled');
    const a = document.createElement('a'); a.className = 'btn save'; a.textContent = 'Save Word document'; a.href = URL.createObjectURL(r.blob); a.download = f.name.replace(/\.pdf$/i, '') + '.docx';
    li.querySelector('.stop').replaceWith(a); say.textContent = `${r.report.pages} ${r.report.pages > 1 ? 'pages' : 'page'} ready`;
    const l = notes(r.report); if (l.length) { const u = document.createElement('ul'); u.className = 'notes'; l.forEach(t => { const i = document.createElement('li'); i.textContent = t; u.append(i); }); li.append(u); }
  } catch (e) {
    if (job.stop) li.remove();
    else {
      console.error(e); li.classList.add('err'); li.querySelector('.stop').remove();
      say.textContent = e.name === 'InvalidPDFException' ? 'This isn\'t a PDF, or the file is damaged. Try saving or downloading it again.' : e.name === 'EmptyFile' ? 'This file is empty. If it is on OneDrive, open it once first so that it downloads.'
        : /destroy|password/i.test(e.name + e.message) ? 'Not opened, because it needs a password.' : 'This PDF could not be changed to Word: ' + (e.message || e.name || e);
    }
  }
  bar.remove(); try { await doc?.loadingTask.destroy(); } catch { /* already gone */ }
  busy = false; next();
}

$('pick').onclick = () => $('file').click();
$('file').onchange = e => { add([...e.target.files]); e.target.value = ''; };
let depth = 0;
addEventListener('dragenter', e => { e.preventDefault(); depth++; $('drop').classList.add('over'); });
addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('drop').classList.remove('over'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); depth = 0; $('drop').classList.remove('over'); add([...e.dataTransfer.files]); });

// Installed as a program: Windows can open a PDF with it straight away.
if ('launchQueue' in window) launchQueue.setConsumer(async p => { if (p.files?.length) add(await Promise.all(p.files.map(h => h.getFile()))); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); $('install').hidden = false; $('install').onclick = async () => { $('install').hidden = true; await e.prompt(); }; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
