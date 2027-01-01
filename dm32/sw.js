"use strict";
const ROOT=new URL("./",self.registration.scope);
const CACHE="dm32-radar-offline-v18";
const assets=[
  "./","index.html","radar.css?v=12","catalog.js?v=11","english.js?v=11","cps-info.js?v=9","screens.js?v=1","radar.js?v=17","pwa.js?v=1",
  "mark.svg","baofeng-dm32-portrait.webp","manifest.webmanifest","dm32-icon-192.png","dm32-icon-512.png","dm32-icon-180.png",
  ...["capsule.svg","capsule-plus.svg","crucible.png","ddm32.png","eternal.svg","hk6b.svg","kraken.svg","lyra.png","m6oer.png","open25.svg","radio.svg","radiofoundry.svg","radioworks.png","wavex.png"].map(x=>"brands/"+x)
].map(p=>new URL(p,ROOT).href);
const precache=new Set(assets);
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("dm32-radar-offline-")&&k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()])));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;
 if(r.mode==="navigate"){
  if(u.pathname!==ROOT.pathname&&u.pathname!==new URL("index.html",ROOT).pathname)return;
  e.respondWith(fetch(r).then(res=>res.ok?res:caches.open(CACHE).then(c=>c.match(ROOT.href)).then(old=>old||res)).catch(()=>caches.open(CACHE).then(c=>c.match(ROOT.href))));
 }else if(/^screens\/thumb-[0-9a-f]{12}\.webp$/.test(u.pathname.slice(ROOT.pathname.length))){
  e.respondWith(caches.open(CACHE).then(async c=>{
   const old=await c.match(r);
   if(old)return old;
   const res=await fetch(r);
   if(res.ok)await c.put(r,res.clone());
   return res;
  }));
 }else if(precache.has(u.href)){
  e.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(old=>old||fetch(r)));
 }
});
