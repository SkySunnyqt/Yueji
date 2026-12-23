const cacheName='yueji-1.6.15-'+self.registration.scope;
const base=self.registration.scope;
const urls=['index.html','icon.png','manifest.webmanifest','LICENSE.txt'].map(f=>base+f);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(urls))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=e.request.url===base?urls[0]:e.request.url;
 if(e.request.method==='GET' && urls.includes(url))
 e.respondWith(caches.open(cacheName).then(async c=>{
  try {const r=await fetch(e.request); if(r.ok)await c.put(url,r.clone()); return r}
  catch(err){return await c.match(url)||Response.error()}
 }));
});
