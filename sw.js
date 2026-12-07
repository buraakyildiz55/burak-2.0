"use strict";
const CACHE="road50b-shell-v0.1.0-dev.2";
const ASSETS=["./","./index.html","./road.css","./road.js","./road-core.mjs","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png"];
const CDN=["firebase-app.js","firebase-auth.js","firebase-firestore.js"].map(x=>"https://www.gstatic.com/firebasejs/13.4.0/"+x);
const shell=new Set(ASSETS.map(x=>new URL(x,self.registration.scope).href));
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll([...ASSETS.map(x=>new Request(new URL(x,self.registration.scope),{cache:"reload"})),...CDN]);}catch(err){await caches.delete(CACHE);throw err;}})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k!==CACHE&&(k.startsWith("road50b-shell-")||k.startsWith("burak2-shell-"))).map(k=>caches.delete(k)));await self.clients.claim();})()));
self.addEventListener("message",e=>{if(e.data?.type==="SKIP_WAITING")e.waitUntil(self.skipWaiting());if(e.data?.type==="GET_RELEASE")e.ports[0]?.postMessage({type:"RELEASE",version:"0.1.0-dev.2",notes:"Road to 50B – neue App; bisherige lokale Daten werden nicht migriert."});});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url),canon=new URL(u);canon.search="";canon.hash="";if(e.request.mode==="navigate"&&(canon.href===self.registration.scope||canon.href===new URL("index.html",self.registration.scope).href)){e.respondWith((async()=>await (await caches.open(CACHE)).match(new URL("index.html",self.registration.scope).href)||fetch(e.request))());return;}if(shell.has(u.href)||CDN.includes(u.href)){e.respondWith((async()=>await (await caches.open(CACHE)).match(e.request)||fetch(e.request))());}});
