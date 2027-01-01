// The build supplies a content-specific cache name and the exact offline files.
const cacheName='sthlm-kart-__VERSION__'
const files=__OFFLINE_FILES__
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('sthlm-kart-')&&name!==cacheName)await caches.delete(name)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==self.location.origin||!files.includes(url.pathname))return
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url.pathname))||fetch(request)))
})
