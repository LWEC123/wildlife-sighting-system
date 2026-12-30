// One PDF per language, one step per phone-shaped page, for sending on WhatsApp.
const path = require('path'), { chromium } = require('playwright'), HELP = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [l, f] of [['af', 'LWEC-Leerportaal-Gids-Afrikaans.pdf'], ['en', 'LWEC-Learning-Portal-Guide-English.pdf']]) {
    await p.goto('file://' + path.join(HELP, 'portal-guide.html') + '?lang=' + l);
    await p.evaluate(() => Promise.all([...document.images].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
    await p.pdf({ path: path.join(HELP, 'portal-guide', f), width: '120mm', height: '220mm', printBackground: true, tagged: true });
  }
  await b.close();
})();
