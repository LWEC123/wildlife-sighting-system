/* "A new version of the portal is ready" banner (Zeriah, 13 Dec 2026: no more Ctrl+F5).
   The portal is one page that people leave open for hours, and an open page keeps running the
   version it loaded. Every few minutes (and when the tab comes back into view) this asks the
   server whether this page has changed since it was opened. If it has, a bar appears at the top:
   one tap reloads the page with the new version. Nothing reloads by itself, so a test, a form or
   an upload in progress is never interrupted.
   The page can also be old from the start: a phone that brings back a tab may show its own kept copy
   without asking the server (Zeriah, 28 Dec 2026: the feedback lists were live but not on the phone).
   So the first check compares the date of the copy on the screen with the date on the server.
   Include with: <script src="update-banner.js" defer></script> */
(function(){
  if(window.__lwecUpd) return; window.__lwecUpd=true;
  var EVERY=5*60*1000, url=location.pathname, first=null, shown=false, busy=false;
  function sig(r){ return (r.headers.get('etag')||'')+'|'+(r.headers.get('last-modified')||''); }
  // True when the copy on the screen is older than the server's (document.lastModified is that copy's own date).
  // More than a minute: the servers of one release can differ by a few seconds.
  function stale(r){
    var srv=Date.parse(r.headers.get('last-modified')||''), mine=Date.parse(document.lastModified||'');
    return srv>0 && mine>0 && srv-mine>60000;
  }
  function check(){
    if(shown || busy || document.hidden || !navigator.onLine) return;
    busy=true;
    fetch(url, {method:'HEAD', cache:'no-store'}).then(function(r){
      if(!r.ok) return; var s=sig(r); if(s==='|') return;
      if(first===null){ first=s; if(stale(r)) show(); return; }
      if(s!==first) show();
    }).catch(function(){}).then(function(){ busy=false; });
  }
  function show(){
    shown=true;
    var b=document.createElement('button');
    b.type='button'; b.id='lwecUpdBar';
    b.setAttribute('style','position:fixed;left:50%;transform:translateX(-50%);top:10px;z-index:99999;max-width:94vw;'
      +'background:#1f6b3a;color:#fff;border:2px solid #e9c46a;border-radius:24px;padding:10px 18px;font:600 15px/1.3 system-ui,sans-serif;'
      +'box-shadow:0 4px 16px rgba(0,0,0,.3);cursor:pointer;');
    b.textContent='🔄 A new version of the portal is ready. Tap here to refresh.';
    b.onclick=function(){ b.textContent='Refreshing…'; location.reload(); };
    document.body.appendChild(b);
  }
  check();
  setInterval(check, EVERY);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); });
})();
