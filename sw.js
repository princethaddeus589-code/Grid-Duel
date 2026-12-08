const C='ttt-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','logo.jpeg','manifest.json'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const ok=u.origin===location.origin||/(^|\.)gstatic\.com$/.test(u.hostname)||u.hostname==='fonts.googleapis.com';
  if(e.request.method!=='GET'||!ok)return;
  const save=r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r};
  e.respondWith(u.origin===location.origin
    ?fetch(e.request).then(save).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html')))
    :caches.match(e.request).then(r=>r||fetch(e.request).then(save)));
});
