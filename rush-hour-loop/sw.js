const VERSION='3.2.0';
const scope=new URL(self.registration.scope);
const prefix=`rush-hour-loop-${scope.pathname.replace(/[^a-z0-9]/gi,'-')}`;
const CACHE=`${prefix}-v${VERSION}`;
const essential=['./','./index.html','./index.html?v=3.2.0','./styles.css?v=3.2.0','./manifest.webmanifest','./src/app3.js?v=3.2.0','./src/engine3.js?v=3.2.0','./src/levels-static.js?v=3.2.0','./assets/rush-hour-loop-cover.png','./assets/feedback.js?v=3.2.0','./assets/feedback.css?v=3.2.0','./assets/menu-preview.png'];
const older=key=>{if(!key.startsWith(prefix+'-v'))return false;const a=key.slice((prefix+'-v').length).split('.').map(Number),b=VERSION.split('.').map(Number);if(a.length!==3||a.some(n=>!Number.isInteger(n)))return false;for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]<b[i]}return false};
const purgeOld=()=>caches.keys().then(keys=>Promise.all(keys.filter(older).map(key=>caches.delete(key))));
async function fill(cache){const needs=[];for(const f of essential){if(!await cache.match(new URL(f,scope)))needs.push(f)}if(needs.length)await cache.addAll(needs)}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(essential)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim().then(async()=>{await purgeOld();await fill(await caches.open(CACHE))})));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;e.respondWith((async()=>{const c=await caches.open(CACHE);if(r.mode==='navigate'){try{const res=await fetch(r);if(res.ok){await c.put(r,res.clone());await fill(c).catch(()=>{});await purgeOld();return res}}catch{}return await c.match(r)||await c.match(new URL('./index.html',scope))||Response.error()}const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok)await c.put(r,res.clone());return res})())});
self.addEventListener('message',e=>{if(e.data==='GET_BUILD'&&e.ports[0])e.ports[0].postMessage(VERSION)});
