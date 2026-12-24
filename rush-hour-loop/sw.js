const VERSION='3.1.0';
const scope=new URL(self.registration.scope);
const prefix=`rush-hour-loop-${scope.pathname.replace(/[^a-z0-9]/gi,'-')}`;
const CACHE=`${prefix}-v${VERSION}`;
const essential=['./','./index.html','./index.html?v=3.1.0','./styles.css?v=3.1.0','./manifest.webmanifest','./src/app3.js','./src/engine3.js','./src/levels-static.js','./assets/rush-hour-loop-cover.png','./assets/feedback.js?v=3.1.0','./assets/feedback.css?v=3.1.0','./assets/menu-preview.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(essential)).then(()=>self.skipWaiting())));
const purgeOld=()=>caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==CACHE).map(key=>caches.delete(key)))); self.addEventListener('activate',event=>event.waitUntil(purgeOld().then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;event.respondWith(caches.open(CACHE).then(async cache=>{if(request.mode==='navigate'){await purgeOld();try{let response=await fetch(request);if(response.ok){await cache.put(request,response.clone());return response}}catch{}return await cache.match(request)||await cache.match(new URL('./index.html',scope).href)||Response.error()}const hit=await cache.match(request);if(hit)return hit;const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}))});
self.addEventListener('message',event=>{if(event.data==='GET_BUILD'&&event.ports[0])event.ports[0].postMessage(VERSION)});

