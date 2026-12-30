// The heading of the document viewer must stay small on a phone (30 Dec 2026: the title was squeezed to one word
// per line beside its "26 pages · view only" note and took about a third of the screen).
// Uses the page's own styles and viewer markup, no sign-in:  node functions/test/viewer-head-ui-check.js
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../LWECCourses.html'), 'utf8'), OUT = process.env.SP || '.';
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const i = html.indexOf('<div id="viewer"'), box = html.slice(i, html.indexOf('<div class="pmodal"', i));
const TITLE = 'Learner guide · Module 3: The Forest Biome and its plants, animals and people';
const NOTES = ['26 pages · view only · LWEC watermark on every page', '26 pages · opened at page 14, where this is explained · view only · LWEC watermark on every page',
  'One way · page 3 of 26 · read-through 1 of 2 · you cannot go back', ''];
(async () => {
  const b = await chromium.launch();
  for (const [w, h, max] of [[320, 640, .27], [360, 740, .2], [412, 915, .2], [740, 360, .3], [1280, 800, .12]]) {
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    await pg.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + css + '</style>' + box);
    for (const [n, note] of NOTES.entries()) {
      const r = await pg.evaluate(([t, x]) => {
        document.getElementById('viewer').hidden = false; document.getElementById('vTitle').textContent = t; document.getElementById('vNote').textContent = x;
        const R = e => e.getBoundingClientRect(), hd = document.querySelector('#viewer .vhead');
        return { head: R(hd).height / innerHeight, title: R(document.getElementById('vTitle')).width / innerWidth, btn: R(hd.querySelector('button')), wide: hd.scrollWidth - hd.clientWidth };
      }, [TITLE, note]);
      if (n < 2) await pg.screenshot({ path: path.join(OUT, 'viewer-' + w + '-' + n + '.png') });
      console.log(w + 'x' + h, 'note ' + n, 'heading ' + Math.round(r.head * 100) + '% of the screen, title ' + Math.round(r.title * 100) + '% wide');
      assert.ok(r.head <= max, 'heading too tall at ' + w + ' px, note ' + n);
      if (w <= 412) assert.ok(r.title >= .5, 'title squeezed at ' + w + ' px, note ' + n);
      assert.ok(r.wide <= 0 && r.btn.right <= w && r.btn.top < 40, 'Close button stays at the top right');
    }
    await pg.close();
  }
  await b.close(); console.log('viewer heading: ok');
})().catch(e => { console.error(e.message); process.exit(1); });
