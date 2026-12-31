(() => {
const rad=Math.PI/180;
function solarHeight(date){
 const y=date.getUTCFullYear();
 const day=1+(Date.UTC(y,date.getUTCMonth(),date.getUTCDate())-Date.UTC(y,0,1))/86400000;
 const year=(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/86400000;
 const time=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
 const g=2*Math.PI/year*(day-1+(time-12)/24);
 const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const d=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const lat=30.4278*rad, lon=-9.5981;
 const angle=(((time*60+eq+4*lon)%1440+1440)%1440)/4-180;
 return {rising:angle<0,h:Math.asin(Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(angle*rad))/rad};
}
function lightAt(date){
 const {rising,h}=solarHeight(date);
 const anchors=rising?[[-17,4],[-6.833,0],[5.167,1],[27,2]]:[[-17,4],[-4,3],[8,3],[25,2]];
 if(h<=anchors[0][0])return {lo:4,hi:4,t:0};
 for(let i=1;i<anchors.length;i++){
   const [high,b]=anchors[i],[low,a]=anchors[i-1];
   if(h<=high){
     const u=(h-low)/(high-low);
     return {lo:a,hi:b,t:u*u*(3-2*u)};
   }
 }
 return {lo:2,hi:2,t:0};
}
const home=document.getElementById('agadir-daylight');
if(!home)return;
const overlay=document.createElement('div');
overlay.className='agadir-light-overlay';
overlay.setAttribute('aria-hidden','true');
const activeBanner=()=>document.body.classList.contains('guide-inner')?document.getElementById('guide-top-banner'):home;
let hero=null;
function syncBanner(){
 const target=activeBanner();
 if(target===hero)return;
 hero=target;
 if(hero)hero.appendChild(overlay);
 refresh();
}
const stems=['swit','poranek','dzien','wieczor','noc'];
const phases=['swit','poranek','dzien','wieczor','noc'];
const layers=new Map();
let revision=0;
function ensure(i){
 if(layers.has(i))return layers.get(i);
 const image=new Image(1302,434);
 image.alt='';
 image.setAttribute('aria-hidden','true');
 image.className='agadir-light-layer';
 image.style.opacity='0';
 image.style.zIndex=String(i+1);
 image.decoding='async';
 const loaded=new Promise((resolve,reject)=>{
  image.onload=()=>{overlay.appendChild(image);resolve(image)};
  image.onerror=()=>reject(new Error('Banner image unavailable'));
  image.src='./images/daylight-4-travellers/'+stems[i]+'.webp';
 }).catch(error=>{layers.delete(i);throw error});
 layers.set(i,loaded);
 return loaded;
}
async function refresh(){
 const seq=++revision;
 if(document.hidden||!hero)return;
 const {lo,hi,t}=lightAt(new Date());
 const base=Math.min(lo,hi),top=Math.max(lo,hi);
 try{
   await Promise.all(base===top?[ensure(base)]:[ensure(base),ensure(top)]);
   const available=await Promise.allSettled([...layers].map(async ([i,p])=>[i,await p]));
   if(seq!==revision||document.hidden||!hero)return;
   for(const item of available){
    if(item.status!=='fulfilled')continue;
    const [i,im]=item.value;
    im.style.opacity=i===base?'1':i===top?String(hi===top?t:1-t):'0';
   }
   overlay.dataset.phase=phases[t>.5?hi:lo];
 }catch{/* Keep the original banner (or the last successfully loaded light). */}
}
document.addEventListener('visibilitychange',refresh);
window.addEventListener('online',refresh);
const observer=new MutationObserver(syncBanner);
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
const main=document.querySelector('main');
if(main)observer.observe(main,{childList:true,subtree:true});
window.addEventListener('hashchange',syncBanner);
window.addEventListener('popstate',syncBanner);
setInterval(refresh,60000);
syncBanner();
})();
