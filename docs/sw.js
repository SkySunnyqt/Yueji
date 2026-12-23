const base=self.registration.scope;
const name='yueji-startup-2-'+base;
const home=base+'index.html';
async function download(){
 const r=await fetch(home,{cache:'no-cache'});
 if(!r.ok || !(r.headers.get('content-type')||'').includes('text/html')) throw Error('Unavailable');
 if(!(await r.clone().text()).includes('id="root"'))throw Error('Invalid page');
 return r;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const r=await download();
 await (await caches.open(name)).put(home,r);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 u.search='';u.hash='';
 if(e.request.method!=='GET'||e.request.mode!=='navigate'||![base,home].includes(u.href))return;
 const saved=caches.open(name).then(c=>c.match(home)).catch(()=>undefined);
 const update=download();
 e.waitUntil(update.then(async r=>{const copy=r.clone();await (await caches.open(name)).put(home,copy)}).catch(()=>{}));
 e.respondWith(saved.then(r=>r||update).catch(()=>new Response('<meta charset="utf-8">请联网后重新打开月迹。',{headers:{'Content-Type':'text/html'}})));
});
