// Weekly wildlife sightings summary (Wildlife Sighting App -> Field records -> PoE).
//
// One summary per student per week (Monday to Sunday), only for weeks in which the student
// recorded sightings, and only once the week is over. Saved as weekly/<uid>_<monday>.
// The SAME code runs in two places, so the result is always the same:
//   - LWECFieldRecords.html (loads this file as a script) creates missing summaries when a student
//     opens Field records;
//   - the Cloud Function weeklySightings (index.js) creates them every Monday morning for everyone.
// Pure functions only: no Firestore here.
(function (api) {
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LWECWeekly = api;
})((function () {
  const DAY = 86400000;
  const GROUPS = ['Mammals', 'Birds', 'Reptiles', 'Amphibians', 'Insects & Arthropods'];
  const DG = [[/elephant/i, 'Elephant'], [/rhino/i, 'Rhino'], [/\blion\b/i, 'Lion'], [/leopard/i, 'Leopard'], [/buffalo/i, 'Buffalo'], [/hippo/i, 'Hippo']];
  const dgOf = s => { for (const [re, c] of DG) if (re.test(s.species || '')) return c; return ''; };
  const key = s => String(s.scientific || s.species || '').trim().toLowerCase();
  const okDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  function addDays(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10); }
  function monday(d) { const t = new Date(d + 'T00:00:00Z'); return addDays(d, -((t.getUTCDay() + 6) % 7)); }
  // Today in South Africa (UTC+2) as YYYY-MM-DD
  function todaySA(now) { return new Date((now || Date.now()) + 2 * 3600000).toISOString().slice(0, 10); }

  /**
   * sightings: ALL sightings of ONE student (fields uid, student, date, time, species, scientific,
   *            group, track, logEntry); entries: { entryId: {signed} } for that student (may be {});
   * today: 'YYYY-MM-DD'. Returns the summaries of finished weeks with sightings, oldest first.
   */
  function buildWeeks(sightings, entries, today) {
    entries = entries || {};
    const list = (sightings || []).filter(s => okDate(s.date))
      .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    const firstWeek = {};
    list.forEach(s => { const k = key(s); if (k && !firstWeek[k]) firstWeek[k] = monday(s.date); });
    const byWeek = {};
    list.forEach(s => { const w = monday(s.date); (byWeek[w] = byWeek[w] || []).push(s); });
    return Object.keys(byWeek).sort().filter(w => addDays(w, 6) < today).map(w => weekDoc(w, byWeek[w], firstWeek, entries));
  }
  function weekDoc(w, list, firstWeek, entries) {
    const groups = {}; GROUPS.forEach(g => { groups[g] = 0; });
    const names = {}, newLife = [], dg = [];
    list.forEach(s => {
      if (s.group in groups) groups[s.group]++;
      const k = key(s); if (!k) return;
      if (!names[k]) {
        names[k] = s.species || s.scientific;
        if (firstWeek[k] === w) newLife.push(s.species || s.scientific);
      }
      const c = dgOf(s); if (c) dg.push({ cat: c, species: s.species || '', date: s.date });
    });
    const logged = list.filter(s => s.logEntry);
    return {
      uid: list[0].uid || '', student: list[0].student || '',
      weekStart: w, weekEnd: addDays(w, 6),
      count: list.length,
      days: [...new Set(list.map(s => s.date))].sort(),
      species: Object.keys(names).length,
      speciesList: Object.values(names).sort().slice(0, 60),
      newLife, groups, dg: dg.slice(0, 30),
      tracks: list.filter(s => s.track).length,
      logged: logged.length,
      logSigned: logged.filter(s => entries[s.logEntry] && entries[s.logEntry].signed).length,
      v: 1
    };
  }
  // The fields worth comparing to see whether a saved summary is out of date
  const SAME = ['count', 'species', 'tracks', 'logged', 'logSigned'];
  function changed(saved, fresh) { return !saved || SAME.some(k => saved[k] !== fresh[k]) || (saved.newLife || []).join() !== fresh.newLife.join(); }
  function fmt(d) { const t = new Date(d + 'T00:00:00Z'); return t.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getUTCMonth()] + ' ' + t.getUTCFullYear(); }
  function title(w) { return fmt(w.weekStart) + ' – ' + fmt(w.weekEnd); }
  // One plain-language line, e.g. for the PoE and emails
  function line(w) {   // groups counts sightings, so it stands next to them, not next to the species
    const ONE = { 'Mammals': 'mammal', 'Birds': 'bird', 'Reptiles': 'reptile', 'Amphibians': 'amphibian', 'Insects & Arthropods': 'insect/arthropod' };
    const g = GROUPS.filter(x => w.groups && w.groups[x]).map(x => w.groups[x] + ' ' + ONE[x] + (w.groups[x] === 1 ? '' : 's')).join(', ');
    return w.count + ' sighting' + (w.count === 1 ? '' : 's') + (g ? ' (' + g + ')' : '') + ' on ' + (w.days || []).length + ' day' + ((w.days || []).length === 1 ? '' : 's')
      + ', ' + w.species + ' species'
      + (w.newLife && w.newLife.length ? ', ' + w.newLife.length + ' new on the life list' : '')
      + (w.dg && w.dg.length ? ', ' + w.dg.length + ' dangerous-game encounter' + (w.dg.length === 1 ? '' : 's') : '')
      + (w.logged ? ', ' + w.logged + ' sent to the logbook (' + w.logSigned + ' signed)' : '');
  }
  return { GROUPS, monday, addDays, todaySA, buildWeeks, changed, title, line, fmt };
})());
