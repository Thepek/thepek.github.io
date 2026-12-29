// Channel centres: Ofcom IR 2027 Table 3.2; Polish 40-channel plan (5 kHz below CEPT).
const euKhz=[26965,26975,26985,27005,27015,27025,27035,27055,27065,27075,27085,27105,27115,27125,27135,27155,27165,27175,27185,27205,27215,27225,27255,27235,27245,27265,27275,27285,27295,27305,27315,27325,27335,27345,27355,27365,27375,27385,27395,27405];
const make=(group,name,rx,m,lock,step,extra={})=>({group,name,n:name,rx,tx:rx,m,lock,step,bw:m==='FM'?12.5:m==='AM'?25:200,tone:'',...extra});
export function cbRows(o) {
 const out=[];
 for(const [key,group,mode,lock] of [['cbUK','CB UK FM','FM',false],['cbEU','CB EU FM','FM',false],['cbPL','CB PL AM','AM',true]]) {
  if(!o[key])continue;
  for(let i=0;i<40;i++){
   const rx=key==='cbUK'?27601250+i*10000:(euKhz[i]-(key==='cbPL'?5:0))*1000;
   out.push(make(group,'CB '+key.slice(2)+' '+String(i+1).padStart(2,'0'),rx,mode,lock,10,{cb:true}));
  }
 }
 return out;
}
const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/Ł/g,'L').trim();
export function distance(a,b) {
 const r=Math.PI/180, lat=(b[0]-a[0])*r, lon=(b[1]-a[1])*r;
 const v=Math.sin(lat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(lon/2)**2;
 return 6371*2*Math.asin(Math.sqrt(Math.min(1,v)));
}
// Screening estimate, not a terrain/field-strength coverage map. Ofcom's usual
// community allocation of ~5 km at 25 W anchors the power term; the horizon
// term uses antenna height and a modest allowance for raised transmitter sites.
function bearing(a,b){
 const r=Math.PI/180,p=a[0]*r,q=b[0]*r,d=(b[1]-a[1])*r;
 return (Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/r+360)%360;
}
function attenuation(pattern,az){
 if(!Array.isArray(pattern)||pattern.length!==36)return 0;
 const f=az/10,i=Math.floor(f),x=pattern[i],y=pattern[(i+1)%36];
 return x+(y-x)*(f-i);
}
export function reception(s,p){
 const tx=[s.lat,s.lon],km=distance(p,tx),az=bearing(tx,p);
 const raw=s.country==='uk'?Math.max((s.erpH||0)*10**(-attenuation(s.dirH,az)/10),(s.erpV||0)*10**(-attenuation(s.dirV,az)/10)):s.erp;
 const known=Number.isFinite(raw)&&raw>0;
 const h=Number.isFinite(s.h)&&s.h>0?s.h:20,alt=Number.isFinite(s.alt)?s.alt:0;
 const effectiveHeight=h+Math.min(200,Math.max(0,alt-100)*.5);
 const horizon=4.12*(Math.sqrt(effectiveHeight)+Math.sqrt(2));
 const reach=known?Math.min(150,1.5*horizon,10*Math.sqrt(raw/.025)):15;
 return {km,reach,score:km/Math.max(reach,.01),known};
}
export function broadcastRows(o,rows=[]){
 const unique=new Map(),cities=o.broadcastCities??[];
 for(const s of rows){
  if(!Number.isFinite(s.lat)||!Number.isFinite(s.lon)||!Number.isInteger(s.rx)||s.rx<87500000||s.rx>108000000||!s.name)continue;
  const matches=cities.filter(c=>c.country===s.country).map(c=>({city:c,...reception(s,c.point)})).filter(m=>m.km<=m.reach);
  if(!matches.length)continue;
  const key=[s.country,norm(s.name).toLowerCase(),s.rx].join('|'),best=matches.sort((a,b)=>a.score-b.score)[0];
  const freq=(s.rx/1e6).toFixed(1),name=norm(s.name).replace(/[^a-zA-Z0-9 ._/-]/g,'-').slice(0,15-freq.length).trimEnd()+' '+freq;
  let old=unique.get(key);
  if(!old){old=make('Broadcast Radio',name,s.rx,'WFM',true,100,{km:best.km,loc:s.site??'',station:s.name,country:s.country,score:best.score,cities:new Map()});unique.set(key,old);}
  if(best.score<old.score){old.km=best.km;old.loc=s.site??'';old.score=best.score;}
  for(const m of matches){const label=m.city.name,prev=old.cities.get(label);if(!prev||m.score<prev.score)old.cities.set(label,m);}
 }
 const result=[...unique.values()].sort((a,b)=>a.rx-b.rx||a.name.localeCompare(b.name)||a.country.localeCompare(b.country));
 const used=new Set();
 for(const row of result){
  const freq=(row.rx/1e6).toFixed(1),base=row.name.slice(0,-freq.length).trimEnd();
  let n=row.name,i=2;
  while(used.has(n)){const suffix=' '+i+++' '+freq;n=base.slice(0,16-suffix.length).trimEnd()+suffix;}
  used.add(n);row.name=n;row.n=n;
  const labels=[...row.cities.keys()].sort().join(', ');
  row.description=[row.station+' · '+labels,row.station+' · '+labels];row.broadcastCities=[...row.cities.keys()];delete row.cities;
 }
 return result;
}
