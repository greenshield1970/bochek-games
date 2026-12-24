const VERSION='2.1.1';
const scope=new URL(self.registration.scope);
const prefix=`rush-hour-loop-${scope.pathname.replace(/[^a-z0-9]/gi,'-')}`;
const CACHE=`${prefix}-v${VERSION}`;
const essential=['./','./index.html','./styles.css','./manifest.webmanifest','./src/app.js','./src/engine.js','./src/levels.js','./src/certificates.js','./assets/rush-hour-loop-cover.png','./assets/feedback.js','./assets/feedback.css'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(essential)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;event.respondWith(caches.match(request).then(hit=>hit||fetch(request).then(response=>{if(response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));return response}))) });
