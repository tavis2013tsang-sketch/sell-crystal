/* 玷污谱 · 离线缓存（容错版，沿用残烛石枰 v16 的修法）
   页面 cache-first + 后台更新；断网时导航一律回退到缓存里的 index.html
   更新版本：把 CACHE 换个新号，旧缓存自动清掉。整包共 6 个文件，文件名勿改 */
const CACHE='dianwupu-v7';
const ASSETS=['./','./index.html','./manifest.webmanifest',
  './icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await c.add('./index.html');           // 离线本体，必须成功
    await Promise.all(ASSETS.filter(u=>u!=='./index.html')
      .map(u=>c.add(u).catch(()=>{})));   // 其余尽力而为，避免 addAll 原子回滚
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
  const isNav=r.mode==='navigate';
  e.respondWith((async()=>{
    const hit=await caches.match(r);
    if(hit){
      fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}}).catch(()=>{});
      return hit;
    }
    try{
      const res=await fetch(r);
      if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}
      return res;
    }catch(err){
      if(isNav){const fb=await caches.match('./index.html');if(fb)return fb;} // 目录 URL 兜底
      throw err;
    }
  })());
});
