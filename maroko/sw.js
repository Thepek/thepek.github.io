// Refresh the guide with the December audit corrections.
const CACHE='maroko-pwa-v32';const ROOT=new URL('./',self.location).href;
const NEWS_URL=new URL('../agadir-news.json',ROOT);
const isNews=u=>u.origin===NEWS_URL.origin&&u.pathname===NEWS_URL.pathname;
const isLocal=u=>u.origin===NEWS_URL.origin&&u.pathname.startsWith(new URL(ROOT).pathname);
const imageHosts=new Set(['hits.sh','agadiractivitiesguide.com','darmouja-imsouane.com','upload.wikimedia.org','commons.wikimedia.org','en.wikipedia.org','fr.wikipedia.org','pl.wikipedia.org','ro.wikipedia.org']);
const isRemoteImage=u=>u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&imageHosts.has(u.hostname);
const savedURL=u=>u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(isLocal(u)||isNews(u)||isRemoteImage(u));
async function editionTime(r){
  if(!r?.ok)return NaN;
  try{const j=await r.clone().json();return Array.isArray(j.items)?Date.parse(j.updated):NaN}catch{return NaN}
}
let newsQueue=Promise.resolve();
function storeNews(work){
  const job=newsQueue.then(()=>caches.open(CACHE)).then(work);
  newsQueue=job.catch(()=>{});
  return job;
}
function migrateNews(){
  return storeNews(async c=>{
    const old=(await c.keys()).filter(r=>isNews(new URL(r.url))&&r.url!==NEWS_URL.href);
    let best=await c.match(NEWS_URL.href), ts=await editionTime(best);
    for(const req of old){
      const candidate=await c.match(req), when=await editionTime(candidate);
      if(Number.isFinite(when)&&(!Number.isFinite(ts)||when>ts)){best=candidate;ts=when}
    }
    if(Number.isFinite(ts))await c.put(NEWS_URL.href,best);
    await Promise.all(old.map(req=>c.delete(req)));
  });
}
async function getNews(){
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),6500);
  try{
    const fresh=await fetch(NEWS_URL.href,{cache:'no-store',signal:controller.signal});
    const time=await editionTime(fresh);
    if(!Number.isFinite(time))throw Error('Invalid news edition');
    try{
      return await storeNews(async c=>{
        const saved=await c.match(NEWS_URL.href), savedTime=await editionTime(saved);
        if(Number.isFinite(savedTime)&&savedTime>time)return saved;
        await c.put(NEWS_URL.href,fresh.clone());
        return fresh;
      });
    }catch{return fresh}
  }catch{
    const saved=await caches.open(CACHE).then(c=>c.match(NEWS_URL.href)).catch(()=>null);
    if(Number.isFinite(await editionTime(saved))){
      const headers=new Headers(saved.headers);
      headers.set('X-Agadir-News-Fallback','1');
      return new Response(saved.body,{status:200,headers});
    }
    return new Response(null,{status:503});
  }finally{clearTimeout(timer)}
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([ROOT,ROOT+'agadir-daylight-v2.js?v=4',...['dzien','noc','swit','poranek','wieczor'].map(n=>ROOT+'images/daylight-4-travellers/'+n+'.webp'),new Request(ROOT+'index.html',{cache:'reload'}),ROOT+'manifest.webmanifest',ROOT+'pwa-icon.svg',ROOT+'pwa.js?v=7',ROOT+'agadir-etiquette-v1.js?v=2',new Request(ROOT+'guide-travel-art-v1.js?v=2',{cache:'reload'}),ROOT+'guide-facts.js?v=7',ROOT+'guide-today.js?v=5',ROOT+'guide-today.css?v=3',ROOT+'roadtrips.js?v=15',ROOT+'cityplans.js?v=8',ROOT+'trip-weather.js?v=2',ROOT+'maroko-live.js?v=3',ROOT+'guide-ro-ui.js',ROOT+'images/four-friends-atlas.webp',ROOT+'images/argan-goat-rh69.webp',ROOT+'images/four-chairs-atlantic.webp',ROOT+'images/chill-fish.webp',ROOT+'images/moroccan-mint-tea.webp'])).then(()=>self.skipWaiting())));
async function retireCaches(){
 const c=await caches.open(CACHE);const keys=(await caches.keys()).filter(k=>k.startsWith('maroko-pwa-')&&k!==CACHE);
 // Preserve the most recent news without carrying obsolete executable assets forward.
 for(const k of keys){const old=await caches.open(k);for(const request of await old.keys()){
  const u=new URL(request.url);if(!savedURL(u))continue;
  if(isNews(u)){const v=await old.match(request), n=await editionTime(v), current=await editionTime(await c.match(NEWS_URL.href));if(Number.isFinite(n)&&(!Number.isFinite(current)||n>current))await c.put(NEWS_URL.href,v);continue;}
  if((isLocal(u)&&/\.(?:webp|png|jpe?g|gif|avif)$/i.test(u.pathname))||isRemoteImage(u)){
   const v=await old.match(request);if(v&&(v.ok||v.type==='opaque')&&!(await c.match(request)))await c.put(request,v).catch(()=>{});
  }
 }await caches.delete(k);}
 await migrateNews().catch(()=>{});
}
self.addEventListener('activate',e=>e.waitUntil(retireCaches().then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.protocol!=='https:')return;
 const local=isLocal(u);
 if(isNews(u)){e.respondWith(getNews());return;}
 if(!local&&!(r.destination==='image'&&isRemoteImage(u)))return;
 if(local&&u.searchParams.has('revision-check')){e.respondWith(fetch(r,{cache:'no-store'}));return;}
 if(r.mode==='navigate'){
  if(!local||![new URL(ROOT).pathname,new URL('index.html',ROOT).pathname].includes(u.pathname))return;
  e.respondWith(fetch(r).then(async v=>{if(v.ok&&v.type!=='opaque'&&v.url.startsWith(ROOT)){const c=await caches.open(CACHE);await c.put(ROOT,v.clone());}return v;}).catch(()=>caches.open(CACHE).then(c=>c.match(ROOT))));return;
 }
 e.respondWith(caches.open(CACHE).then(async c=>{
  const old=await c.match(r);if(old)return old;
  const v=await fetch(r);
  if((local&&v.ok&&v.type!=='opaque'&&v.url.startsWith(ROOT))||(!local&&(v.ok||v.type==='opaque')))await c.put(r,v.clone()).catch(()=>{});
  return v;
 }));
});
self.addEventListener('message',e=>{
 if(e.data?.type!=='SAVE'||!e.ports?.[0]||!Array.isArray(e.data.urls)||!e.source?.url)return;
 let source;try{source=new URL(e.source.url)}catch{return;}if(!isLocal(source))return;
 const port=e.ports[0];
 const incoming=e.data.urls.slice(0,500);
 const urls=[...new Set(incoming.filter(x=>typeof x==='string'&&x.length<=4096))];
 e.waitUntil((async()=>{
  const c=await caches.open(CACHE);let ok=0,failed=0;
  for(let i=0;i<urls.length;i+=6){
   await Promise.all(urls.slice(i,i+6).map(async url=>{try{
    const u=new URL(url);if(!savedURL(u))throw Error('Unsupported offline URL');
    if(isNews(u)){const v=await getNews();if(!v.ok)throw Error();}
    else {const local=isLocal(u);const r=new Request(u.href,local?{mode:'same-origin'}:{mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer'});const v=await fetch(r);if(local?(!v.ok||v.type==='opaque'||!v.url.startsWith(ROOT)):(!v.ok&&v.type!=='opaque'))throw Error();await c.put(r,v);}ok++;
   }catch{failed++;}}));
   port.postMessage({ok,failed,total:urls.length});
  }
  port.postMessage({done:true,ok,failed,total:urls.length});
 })());
});
