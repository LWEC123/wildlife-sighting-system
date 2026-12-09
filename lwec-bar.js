/* LWEC shared top bar: one way back to the college website, the Learning Portal and the student apps.
 * Add to any page with:  <script src="lwec-bar.js" defer></script>  (or ../lwec-bar.js from a sub-folder).
 * Not shown when the page is inside a frame, when printing, or with ?nobar in the address. */
(function () {
  if (window.top !== window.self) return;
  if (/[?&]nobar\b/.test(location.search)) return;
  if (document.getElementById('lwecBar')) return;

  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/lwec-bar\.js.*$/, '') : 'https://lwec123.github.io/wildlife-sighting-system/';
  var here = location.pathname.replace(/\/+$/, '/');
  var file = here.split('/').pop() || 'index.html';
  var inPhotolab = /\/photolab\/?$/.test(here) || /\/photolab\//.test(here);

  var links = [
    { key: 'site', label: 'College website', short: 'Website', href: 'https://limpopowildlifeecocollege.com/' },
    { key: 'portal', label: 'Learning Portal', short: 'Portal', href: base + 'LWECCourses.html' },
    { key: 'apps', label: 'Student apps', short: 'Apps', href: base + 'index.html' }
  ];
  var current = file === 'LWECCourses.html' ? 'portal'
    : (!inPhotolab && (file === 'index.html' || file === '')) ? 'apps' : '';

  var css = '' +
    '#lwecBar{all:initial;display:flex;align-items:center;gap:10px;flex-wrap:wrap;box-sizing:border-box;width:100%;' +
    'padding:6px 12px;background:#14281c;border-bottom:2px solid #b8862d;font:600 13px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f3ead6;position:relative;z-index:30}' +
    '#lwecBar *{box-sizing:border-box;font:inherit}' +
    '#lwecBar .lb-home{display:flex;align-items:center;gap:7px;color:#f3ead6;text-decoration:none;margin-right:auto;white-space:nowrap}' +
    '#lwecBar .lb-home img{width:24px;height:24px;border-radius:50%;background:#fff;object-fit:contain}' +
    '#lwecBar nav{all:unset;display:flex;gap:4px;flex-wrap:wrap}' +
    '#lwecBar nav a{color:#f3ead6;text-decoration:none;padding:5px 10px;border-radius:999px;white-space:nowrap}' +
    '#lwecBar nav a:hover,#lwecBar nav a:focus-visible{background:rgba(233,200,123,.18);outline:none}' +
    '#lwecBar nav a[aria-current="page"]{background:#e9c87b;color:#14281c}' +
    '#lwecBar .lb-s{display:none}' +
    '@media (max-width:520px){#lwecBar .lb-l{display:none}#lwecBar .lb-s{display:inline}#lwecBar .lb-name{display:none}}' +
    '@media print{#lwecBar{display:none!important}}';

  function build() {
    if (document.getElementById('lwecBar')) return;
    var st = document.createElement('style');
    st.id = 'lwecBarCss';
    st.textContent = css;
    document.head.appendChild(st);

    var bar = document.createElement('div');
    bar.id = 'lwecBar';
    bar.setAttribute('role', 'banner');
    var h = '<a class="lb-home" href="https://limpopowildlifeecocollege.com/" title="Limpopo Wildlife Eco College website">' +
      '<img src="' + base + 'icons/lwec-192.png" alt="" onerror="this.remove()">' +
      '<span class="lb-name">Limpopo Wildlife Eco College</span></a><nav aria-label="LWEC">';
    links.forEach(function (l) {
      h += '<a href="' + l.href + '"' + (l.key === current ? ' aria-current="page"' : '') + '>' +
        '<span class="lb-l">' + l.label + '</span><span class="lb-s">' + l.short + '</span></a>';
    });
    bar.innerHTML = h + '</nav>';
    document.body.insertBefore(bar, document.body.firstChild);
  }

  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
