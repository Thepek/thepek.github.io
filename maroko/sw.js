// Refresh the guide with the December audit corrections.
const CACHE='maroko-pwa-v30';const ROOT=new URL('./',self.location).href;
const NEWS_URL=new URL('../agadir-news.json',ROOT);
const isNews=u=>u.origin===NEWS_URL.origin&&u.pathname===NEWS_URL.pathname;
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
    const saved=await caches.match(NEWS_URL.href).catch(()=>null);
    if(Number.isFinite(await editionTime(saved))){
      const headers=new Headers(saved.headers);
      headers.set('X-Agadir-News-Fallback','1');
      return new Response(saved.body,{status:200,headers});
    }
    return new Response(null,{status:503});
  }finally{clearTimeout(timer)}
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([ROOT,ROOT+'agadir-daylight-v2.js?v=4',...['dzien','noc','swit','poranek','wieczor'].map(n=>ROOT+'images/daylight-4-travellers/'+n+'.webp'),new Request(ROOT+'index.html',{cache:'reload'}),ROOT+'manifest.webmanifest',...['PL','EN','RO'].flatMap(l=>[ROOT+'Oko_na_Maroko_2_'+l+'.pdf',ROOT+'Oko_na_Maroko_2_'+l+'_A4_2up.pdf']),ROOT+'pwa-icon.svg',ROOT+'pwa.js?v=6',ROOT+'agadir-etiquette-v1.js?v=2',new Request(ROOT+'guide-travel-art-v1.js?v=2',{cache:'reload'}),ROOT+'guide-facts.js?v=7',ROOT+'guide-today.js?v=4',ROOT+'guide-today.css?v=2',ROOT+'roadtrips.js?v=15',ROOT+'cityplans.js?v=8',ROOT+'trip-weather.js?v=2',ROOT+'maroko-live.js?v=2',ROOT+'guide-ro-ui.js',ROOT+'images/four-friends-atlas.webp',ROOT+'images/argan-goat-rh69.webp',ROOT+'images/four-chairs-atlantic.webp',ROOT+'images/chill-fish.webp',ROOT+'images/moroccan-mint-tea.webp'])).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('maroko-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>migrateNews().catch(()=>{})).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!['http:','https:'].includes(u.protocol))return;if(u.origin===location.origin&&!u.href.startsWith(ROOT)&&!isNews(u))return;if(isNews(u)){e.respondWith(getNews());return}if(u.searchParams.has('revision-check')&&u.origin===location.origin){e.respondWith(fetch(r,{cache:'no-store'}));return}if(r.mode==='navigate'&&u.origin===location.origin){e.respondWith(fetch(r).then(async v=>{if(v.ok&&(u.pathname==='/maroko/'||u.pathname==='/maroko/index.html')){const c=await caches.open(CACHE);await c.put(ROOT,v.clone());}return v}).catch(()=>caches.match(ROOT)));return}if(u.origin===location.origin||r.destination==='image'){e.respondWith(caches.match(r).then(v=>v||fetch(r).then(async v=>{if(v.ok||v.type==='opaque'){const c=await caches.open(CACHE);await c.put(r,v.clone())}return v})));}});self.addEventListener('message',e=>{if(e.data?.type!=='SAVE')return;const port=e.ports[0];e.waitUntil((async()=>{const c=await caches.open(CACHE);let ok=0,failed=0;const urls=[...new Set(e.data.urls)].filter(x=>/^https?:/.test(x));for(let i=0;i<urls.length;i+=6){await Promise.all(urls.slice(i,i+6).map(async url=>{try{const u=new URL(url);const r=new Request(url,{mode:u.origin===location.origin?'same-origin':'no-cors'});if(isNews(u)){const v=await getNews();if(!v.ok)throw Error()}else{const v=await fetch(r);if(!v.ok&&v.type!=='opaque')throw Error();await c.put(r,v)}ok++}catch{failed++}}));port.postMessage({ok,failed,total:urls.length})}port.postMessage({done:true,ok,failed,total:urls.length})})())});