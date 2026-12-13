const C='ttt-v22';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','logo.png','manifest.json','chess.js','party.js','tycoon.js','social.js','voice.js','sound.js','coach.js','ludo.js','whot.js','icon-192.png','icon-512.png','icon-maskable-512.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const ok=u.origin===location.origin||/(^|\.)gstatic\.com$/.test(u.hostname)||u.hostname==='fonts.googleapis.com';
  if(e.request.method!=='GET'||!ok)return;
  const save=r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r};
  e.respondWith(u.origin===location.origin
    ?fetch(e.request).then(save).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html')))
    :caches.match(e.request).then(r=>r||fetch(e.request).then(save)));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const gid=e.notification.data&&e.notification.data.gid;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    if(cs.length){cs[0].focus();cs[0].postMessage({gid});return}
    return clients.openWindow('./?game='+gid)}))});
