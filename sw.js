const C='ttt-v23';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','logo.png','manifest.json','chess.js','party.js','tycoon.js','social.js','voice.js','sound.js','coach.js','ludo.js','whot.js','icon-192.png','icon-512.png','icon-maskable-512.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const cdn=/(^|\.)gstatic\.com$/.test(u.hostname)||u.hostname==='fonts.googleapis.com'||u.hostname==='cdn.jsdelivr.net'||u.hostname==='esm.sh';
  if(e.request.method!=='GET'||!(u.origin===location.origin||cdn))return;
  /* Only keep a response if it really is a script/style/font/image/json file.
     (A Wi-Fi login page or error page also says "200 OK" and must never be saved as the Firebase library.) */
  const good=r=>{
    if(!r||!r.ok)return false;
    if(u.origin===location.origin)return true;
    return /javascript|ecmascript|css|font|woff|json|image|octet-stream|wasm/i.test(r.headers.get('content-type')||'')};
  const save=r=>{if(good(r)){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r};
  /* Network first, saved copy only if the network fails: a bad saved copy can never block the app for good. */
  e.respondWith(fetch(e.request).then(save).catch(()=>caches.match(e.request).then(r=>r||(u.origin===location.origin?caches.match('index.html'):Response.error()))));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const gid=e.notification.data&&e.notification.data.gid;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    if(cs.length){cs[0].focus();cs[0].postMessage({gid});return}
    return clients.openWindow('./?game='+gid)}))});
