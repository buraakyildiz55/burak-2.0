'use strict';
// Change CACHE and RELEASE for every published application release.
const CACHE='burak2-shell-v0.5.0-dev.7';
const RELEASE={type:'RELEASE',version:'0.5.0-dev.7',notes:'Entwicklungsstand: lokaler Beruf-Lernbaustein; keine Produktionsfreigabe.'};
const ASSETS=['./','./index.html','./style.css','./app.js','./planner-core.js','./planner-ui.js','./work-core.js','./work-files.js','./work-ai.js','./work-research.js','./work-ui.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const shell=new Set(ASSETS.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));}
 catch(error){await caches.delete(CACHE);throw error;}
 // Do not skip waiting automatically: finish the current session first.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('burak2-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='GET_RELEASE')event.ports[0]?.postMessage(RELEASE);
 if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
 const req=event.request;const url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 if(!url.href.startsWith(self.registration.scope))return;
 const canonical=new URL(url.href);canonical.search='';canonical.hash='';
 if(req.mode==='navigate'&&(canonical.href===self.registration.scope||canonical.href===new URL('index.html',self.registration.scope).href)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(new URL('index.html',self.registration.scope).href))||fetch(req);})());return;
 }
 if(shell.has(url.href))event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(req))||fetch(req);})());
});
