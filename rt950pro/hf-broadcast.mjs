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
export function broadcastRows(o, rows=[]) {
 const unique=new Map();
 for(const s of rows) {
  const p=s.country==='uk'&&o.broadcastUk?o.point:s.country==='pl'&&o.broadcastPl?o.plPoint:null;
  const radius=s.country==='uk'?o.radius:o.plRadius;
  if(!p||!Number.isFinite(s.lat)||!Number.isFinite(s.lon)||!Number.isInteger(s.rx)||s.rx<87500000||s.rx>108000000||!s.name)continue;
  const km=distance(p,[s.lat,s.lon]);if(km>radius)continue;
  const key=[s.country,norm(s.name).toLowerCase(),s.rx].join('|');
  const old=unique.get(key);if(old&&old.km<=km)continue;
  // Preserve a distinguishable frequency suffix within the 16-byte display field.
  const freq=(s.rx/1e6).toFixed(1),name=norm(s.name).replace(/[^a-zA-Z0-9 ._/-]/g,'-').slice(0,15-freq.length).trimEnd()+' '+freq;
  unique.set(key,make('Broadcast FM',name,s.rx,'WFM',true,100,{km,loc:s.site??'',station:s.name,country:s.country}));
 }
 return [...unique.values()].sort((a,b)=>a.km-b.km||a.rx-b.rx||a.name.localeCompare(b.name));
}
