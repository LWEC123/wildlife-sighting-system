/* Administration documents on file (PoE section 1): finding each document by its file name.
   The ticks on the "Administration documents on file" form fill in by themselves from
   (1) files in the learner's evidence file on the portal, and
   (2) the learner's own folder on the office computer (OneDrive > Tourist Guiding 71549 > 09 STUDENTS > <learner>).
   Only file NAMES are read from the computer: nothing is opened or uploaded, so IDs and
   certificates stay in the office file. The assessor checks each document and can untick it. */

// One rule per box on the form: a file name that matches `re` (and not `not`) counts as that document.
export const ADMIN_RULES = {
  reg:      { re: /learner.?regist|learnership.?regist|regist\w*.?(proof|letter|confirm)|cathsseta.*regist|\bnlrd\b/i },
  id:       { re: /(^|[^a-z])(id|identity|identiteit)(?=[^a-z]|$|voor|agter|front|back)|identity.?doc|id.?(voor|agter|front|back)/i,
              not: /us.?id|saqa|snake|bird|tree|plant|species|course|grass|frog|insect|spider|scorpion|mammal|track|guid/i },
  enrol:    { re: /enrol|inskryf|application.?form|registration.?form|aansoek/i,
              not: /shr|saps|e517|membership|permit|firearm|competency|loan|hunting/i },
  lpa:      { re: /programme.?agreement|program.?agreement|learner.?agreement|learning.?agreement|agreement.?form|leerooreenkoms|training.?agreement/i,
              not: /employment|portal/i },
  entry:    { re: /matric|senior.?certificate|\bnsc\b|gr(ade)?.?12|statement.?of.?results|diploma|degree|academic.?record|transcript|(^|[^a-z])ged(?=[^a-z]|$)|nqf.?[3-9].*cert/i,
              not: /result.*(ph|firearm|pftc)|pftc|ph.*result|course.?results|learner.?guide|outstanding|missing/i },
  cv:       { re: /(^|[^a-z])cv(?=[^a-z]|$)|resum[eé]|curriculum.?vitae/i },
  induct:   { re: /induct|orientation|attendance.?register|bywoningsregister/i },
  firstaid: { re: /first.?aid|eerste.?hulp/i, not: /snake/i },
};

// Folders that hold course or reading material, or blank form sets: never evidence of a document.
const SKIP_DIR = /course material|blank|^\.|^~/i;

// Which boxes one file name matches.
export function adminMatch(name){
  const base = String(name || '').split(/[\\/]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '');
  return Object.keys(ADMIN_RULES).filter(k => { const r = ADMIN_RULES[k]; return r.re.test(base) && !(r.not && r.not.test(base)); });
}

// Find every box in a list of {name, where} items. Returns {key: [items]}.
export function adminFind(items){
  const out = {};
  (items || []).forEach(it => adminMatch(it.name).forEach(k => (out[k] = out[k] || []).push(it)));
  return out;
}

// Name words, lower case, without punctuation: "Petrus Jacobus \"Pero\" Coetzee" -> [petrus, jacobus, pero, coetzee]
function words(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/).filter(w => w.length > 1); }
const PARTICLES = new Set(['du', 'van', 'der', 'de', 'le', 'la', 'von', 'den', 'jnr', 'jr', 'snr']);

// How well a folder name fits a learner's name (0 = not this learner). The surname must be in it.
export function folderScore(folder, learner){
  const f = words(folder), l = words(learner).filter(w => !PARTICLES.has(w)); if(!f.length || !l.length) return 0;
  const sur = l[l.length - 1]; if(!f.includes(sur)) return 0;
  return 1 + l.slice(0, -1).filter(w => f.includes(w) || f.some(x => x.length > 2 && (w.startsWith(x) || x.startsWith(w)))).length;
}

// Choose the learner's folder from the folder names inside 09 STUDENTS. Returns {best, choices}.
export function pickFolder(names, learner){
  const sc = names.map(n => ({ n, s: folderScore(n, learner) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  const best = sc.length && (sc.length === 1 || sc[0].s > sc[1].s) ? sc[0].n : '';
  return { best, choices: sc.map(x => x.n) };
}

// All file names under a folder (File System Access API handle), with the path inside it and the file
// handle (h), so that a file the assessor chooses (such as the signed agreement) can be uploaded.
export async function listFiles(dir, max = 6000){
  const out = [];
  async function walk(d, path, depth){
    for await (const [name, h] of d.entries()){
      if(out.length >= max) return;
      if(h.kind === 'file'){ if(!/^(~\$|\.|thumbs\.db$|desktop\.ini$)/i.test(name)) out.push({ name, where: path, h }); }
      else if(depth < 6 && !SKIP_DIR.test(name)) await walk(h, path ? path + '\\' + name : name, depth + 1);
    }
  }
  await walk(dir, '', 0);
  return out;
}

// The chosen 09 STUDENTS folder is remembered in this browser (IndexedDB), so it is picked only once.
function idb(){ return new Promise((res, rej) => { const r = indexedDB.open('lwec-admin', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export async function savedRoot(){ try{ const db = await idb(); return await new Promise(res => { const q = db.transaction('h').objectStore('h').get('students'); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }catch(e){ return null; } }
export async function saveRoot(h){ try{ const db = await idb(); await new Promise(res => { const t = db.transaction('h', 'readwrite'); t.objectStore('h').put(h, 'students'); t.oncomplete = res; t.onerror = res; }); }catch(e){} }
