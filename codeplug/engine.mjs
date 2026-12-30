import {railwayRows,railwayRegionalRows,railwayRx} from './railway.mjs?v=2';
import {zonePacks} from './m1hax-dm32.mjs?v=1';
import {broadcastRows} from '../rt950pro/hf-broadcast.mjs?v=3';
import {friendlyAccRows} from '../rt950pro/acc-names.mjs?v=1';
const modeName=s=>({C4FM:'YSF',DSTAR:'D-STAR',P25C:'P25',NFM:'FM',ANALOG:'FM'}[String(s).toUpperCase()]??String(s).toUpperCase());
const ALL=['FM','DMR','YSF','D-STAR','P25','NXDN','M17'];
export const isCapsule=format=>format==='cap'||format==='capplus';
export const channelLimit=()=>1024;
const AIR=[108000000,137000000];
const broadcastBand=f=>Number.isInteger(f)&&f>=87500000&&f<108000000;
const m1RxIds=new Set(['BR_Suppliers','Decoders','Paging','Search_Rescue','Fireground']);
const m1Rx=r=>m1RxIds.has(r.m1hax)&&r.m==='FM'&&((r.rx>=136e6&&r.rx<=174e6)||(r.rx>=400e6&&r.rx<=470e6));
const listenOnly=r=>railwayRx(r)||m1Rx(r)||(r.m==='AM'&&r.rx>=AIR[0]&&r.rx<AIR[1])||(r.m==='WFM'&&!!r.broadcastCity&&broadcastBand(r.rx));
// Prefixes from OurAirports public-domain airport data; DSA is the historical UK DfT designation.
const airportIata=Object.freeze({"EGAA":"BFS", "EGAB":"ENK", "EGAC":"BHD", "EGAE":"LDY", "EGBB":"BHX", "EGBJ":"GLO", "EGBN":"NQT", "EGBP":"GBA", "EGCC":"MAN", "EGCN":"DSA", "EGEC":"CAL", "EGEF":"FIE", "EGEL":"COL", "EGEO":"OBN", "EGET":"LWK", "EGEY":"CSA", "EGFE":"HAW", "EGFF":"CWL", "EGFH":"SWS", "EGGD":"BRS", "EGGP":"LPL", "EGGW":"LTN", "EGHC":"LEQ", "EGHE":"ISC", "EGHH":"BOH", "EGHI":"SOU", "EGHQ":"NQY", "EGHR":"QUG", "EGKA":"ESH", "EGKB":"BQH", "EGKK":"LGW", "EGLC":"LCY", "EGLF":"FAB", "EGLK":"BBS", "EGLL":"LHR", "EGMC":"SEN", "EGMD":"LYX", "EGNH":"BLK", "EGNJ":"HUY", "EGNL":"BWF", "EGNM":"LBA", "EGNO":"WRT", "EGNR":"CEG", "EGNT":"NCL", "EGNV":"MME", "EGNX":"EMA", "EGPA":"KOI", "EGPB":"LSI", "EGPC":"WIC", "EGPD":"ABZ", "EGPE":"INV", "EGPF":"GLA", "EGPH":"EDI", "EGPI":"ILY", "EGPK":"PIK", "EGPL":"BEB", "EGPN":"DND", "EGPO":"SYY", "EGPR":"BRR", "EGPT":"PSL", "EGPU":"TRE", "EGSC":"CBG", "EGSH":"NWI", "EGSS":"STN", "EGTB":"HYC", "EGTE":"EXT", "EGTK":"OXF", "EGTO":"RCS", "EPBY":"BZG", "EPGD":"GDN", "EPKK":"KRK", "EPKT":"KTW", "EPLB":"LUZ", "EPLL":"LCJ", "EPMO":"WMI", "EPPO":"POZ", "EPRA":"RDO", "EPRZ":"RZE", "EPSC":"SZZ", "EPSY":"SZY", "EPWA":"WAW", "EPWR":"WRO", "EPZG":"IEG"});
function airportChannelName(row){
 const id=row.icao;
 if(!id||!Object.hasOwn(airportIata,id))return row.n;
 const prefix=airportIata[id];
 return row.n===id?prefix:row.n.startsWith(id+' ')?prefix+row.n.slice(id.length):prefix+' '+row.n;
}

const ham=f=> (f>=144000000&&f<=146000000)||(f>=430000000&&f<=440000000);
const dig=new Set(['DMR','YSF','D-STAR','P25','NXDN','M17']);
const near=(x,y)=>{const rad=Math.PI/180,u=x[0]*rad,v=y[0]*rad;return 12742.0176*Math.asin(Math.min(1,Math.sqrt(Math.sin((v-u)/2)**2+Math.cos(u)*Math.cos(v)*Math.sin((y[1]-x[1])*rad/2)**2)));};

const rad=Math.PI/180,earth=6371.0088;
const bearing=(a,b)=>{
 const p=a[0]*rad,q=b[0]*rad,d=(b[1]-a[1])*rad;
 return Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d));
};
const clamp=x=>Math.max(-1,Math.min(1,x));
const turn=x=>Math.atan2(Math.sin(x),Math.cos(x));
function toArc(p,a,b){
 const aa=near(p,a),bb=near(p,b),ab=near(a,b);
 if(aa<1e-7||bb<1e-7||ab<1e-7)return Math.min(aa,bb);
 const ang=aa/earth,d=bearing(a,p)-bearing(a,b);
 const along=earth*Math.atan2(Math.sin(ang)*Math.cos(d),Math.cos(ang));
 return along>=0&&along<=ab?earth*Math.abs(Math.asin(clamp(Math.sin(ang)*Math.sin(d)))):Math.min(aa,bb);
}
export function sectorKm(point,rings){
 if(!Array.isArray(rings)||!point)return Infinity;
 let best=Infinity;
 for(const r of rings){
  if(!Array.isArray(r)||r.length<3||r.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))continue;
  let winding=0,prev=bearing(point,r.at(-1));
  for(let i=0;i<r.length;i++){
   const next=bearing(point,r[i]);winding+=turn(next-prev);prev=next;
   best=Math.min(best,toArc(point,r[(i+r.length-1)%r.length],r[i]));
  }
  if(best<1e-7||Math.abs(winding)>Math.PI)return 0;
 }
 return best;
}

const label=x=>String(x??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[Łł]/g,'L').replace(/[^a-zA-Z0-9_. /+\-]/g,'').replace(/\s+/g,' ').trim();
const fnum=x=>typeof x==='number'&&Number.isFinite(x);
const legalTone=x=>/^\d{2,3}(?:\.\d)?$/.test(String(x??''))&&x>=60&&x<270?Number(x).toFixed(1):/^D\d{3}[NI]$/.test(String(x??''))?String(x):'';
const opr=x=>['operational','reduced output','active','działający','czynny'].includes(String(x.status??'operational').toLowerCase());
const numMaybe=x=>x!==' '&&x!==''&&x!=null&&Number.isFinite(Number(x))?Number(x):null;
export const fmText=x=>(x/1e6).toFixed(5);
const standbyData={
 Marine:'06:156.300 08:156.400 09:156.450 10:156.500 11:156.550 12:156.600 13:156.650 14:156.700 15:156.750 16:156.800 17:156.850 67:156.375 68:156.425 69:156.475 71:156.575 72:156.625 73:156.675 74:156.725 75:156.775 76:156.825 77:156.875 87:157.375 88:157.425 1027:157.350 1028:157.400 M1:157.850 M2:161.425',
 Duplex:'01:156.050/160.650 02:156.100/160.700 03:156.150/160.750 04:156.200/160.800 05:156.250/160.850 07:156.350/160.950 18:156.900/161.500 19:156.950/161.550 20:157.000/161.600 21:157.050/161.650 22:157.100/161.700 23:157.150/161.750 60:156.025/160.625 61:156.075/160.675 62:156.125/160.725 63:156.175/160.775 64:156.225/160.825 65:156.275/160.875 66:156.325/160.925 78:156.925/161.525 79:156.975/161.575 80:157.025/161.625 81:157.075/161.675 82:157.125/161.725 83:157.175/161.775',
 BLR:'77.6875 86.3375 86.3500 86.3625 86.3750 164.0500 164.0625 169.0875 169.3125 173.0500 173.0625 173.0875 449.3125 449.4000 449.4750 458.7875 458.8000 458.8125 458.8250'
};
export const MAX_HOTSPOT_GROUPS=76;
export const RX_GROUP_MEMBERS=32;
// TG 4000 is a disconnect command, not a conversation group. All other programmed
// DMR talkgroups share a single receive list whenever they fit; split only at 32.
export function planRxGroups(rows){
 const ids=[...new Set(rows.filter(r=>r.m==='DMR'&&Number.isInteger(r.tg)&&r.tg>0&&r.tg!==4000).map(r=>r.tg))];
 const groups=[];
 for(let i=0;i<ids.length;i+=RX_GROUP_MEMBERS)groups.push({name:ids.length<=RX_GROUP_MEMBERS?'RX ALL TG':'RX TG '+String(groups.length+1).padStart(2,'0'),ids:ids.slice(i,i+RX_GROUP_MEMBERS)});
 return groups;
}
export function parseHotspotGroups(input){
 const groups=new Map();
 for(const v of String(input??'').split(/[\r\n;,]+/).map(v=>v.trim()).filter(Boolean)){
  const m=/^(?:TG\s*)?(\d{1,8})(?:\s+(.+))?$/i.exec(v),id=m?Number(m[1]):0;
  if(id<1||id>16777214)throw Error('INVALID_TALKGROUP');
  if(!groups.has(id))groups.set(id,{id,name:m[2]?.trim()??''});
  if(groups.size>MAX_HOTSPOT_GROUPS)throw Error('TOO_MANY_TALKGROUPS');
 }
 if(!groups.size)throw Error('INVALID_TALKGROUP');
 return [...groups.values()];
}
export function assemble(o,db){
 const include=new Set(o.modes);
 const available=new Set(isCapsule(o.format)?ALL:ALL.filter(m=>m!=='D-STAR'&&m!=='M17'));
 const skip={}, omitted=[], banks=new Map(),non=[],keySet=new Set();
 const miss=k=>{skip[k]=(skip[k]??0)+1;};
 const net=db.networks??{};
 const callOf=s=>String(s??'').trim().toUpperCase().split(/\s+/)[0];
 const pairKey=r=>[callOf(r.n),Math.min(r.rx,r.tx),Math.max(r.rx,r.tx)].join('|');
 const fmRefs=new Map(),dmrRefs=new Map();
 function index(map,row){const key=pairKey(row);if(!map.has(key))map.set(key,[]);map.get(key).push(row);}
 for(const zone of ['FM261 UK','UK WIDE','HUBNET UK','ALLSTAR UK']){
  for(const r of net[zone]??[])if(fnum(r.rx)&&fnum(r.tx)&&r.rx!==r.tx&&ham(r.rx)&&ham(r.tx))index(fmRefs,r);
 }
 const validDmr=r=>fnum(r.rx)&&fnum(r.tx)&&ham(r.rx)&&ham(r.tx)&&r.rx!==r.tx&&[1,2].includes(r.slot)&&Number.isInteger(r.cc)&&r.cc>=0&&r.cc<=15&&Number.isInteger(r.tg)&&r.tg>=1&&r.tg<16777215;
 for(const r of net['UK BM DMR']??[])if(validDmr(r))index(dmrRefs,r);
 const ownDmr=Number.isInteger(o.dmr)&&o.dmr>=1000000&&o.dmr<=9999999;
 // DM32 local digital repeater channels: official frequency pair, station-specific
 // parameters where available; otherwise clearly labelled editable starting profiles.
 const digitalProfile=o.digitalRepeaterProfiles===true;
 const profileDefaults='Profil startowy: parametry dostępu sprawdź u opiekuna / Starting profile: verify access settings with keeper';
 const digitalPair=t=>{
  if(t.planConflict&&!t.okDir)return null;
  const rx=t.okDir?t.rx:(t.etccRx??t.rx),tx=t.okDir?t.tx:(t.etccTx??t.tx);
  if(!fnum(rx)||!fnum(tx)||!ham(rx)||!ham(tx))return null;
  if(rx===tx&&t.t!=='gw')return null;
  return {rx,tx};
 };
 const digitalRoute=(t,m,region)=>{
  const pair=digitalPair(t);
  if(!pair)return null;
  const name=t.n+' '+m,base={n:name,m,...pair,lock:false,bw:12.5,loc:t.town||t.loc||'',km:t.km,source:t.site||t.ref||'',ukRow:region==='UK'?t:null};
  const defaults=o.repeaterDefaults??{};
  if(m==='DMR'){
   const cc=numMaybe(t.cc);if(!Number.isInteger(cc)||cc<0||cc>15)return null;
   const groups=[t.tg1??[],t.tg2??[]], preferred=region==='PL'?260:9;
   const found=groups.flatMap((g,j)=>Array.isArray(g)?g.filter(v=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<16777215).map(v=>({tg:Number(v),slot:j+1})):[]);
   const route=found.find(r=>r.tg===preferred)||found[0]||{tg:defaults.dmrTg??9,slot:defaults.dmrSlot??2};
   return {...base,...route,cc,knownDmr:true,note:[found.length?'TG/TS: '+route.tg+'/'+route.slot:profileDefaults,!ownDmr?'Ustaw własny DMR ID / Set your own DMR ID':''].filter(Boolean).join(' · ')};
  }
  if(m==='YSF')return {...base,digitalParams:{rxDgid:0,txDgid:defaults.ysfDgid??0,...(isCapsule(o.format)?{dt:2,dest:'ALL'}:{txVw:false})},note:profileDefaults};
  if(m==='D-STAR'){
   const call=t.n.replace(/-[ABC]$/,'');
   if(!/^[A-Z0-9]{3,7}$/.test(call))return null;
   const mod=t.mod|| (pair.rx<200e6?'C':'B');
   const rpt1=t.rpt1||call.padEnd(7)+mod,rpt2=t.rpt2||call.padEnd(7)+'G';
   return {...base,rpt1,rpt2,digitalParams:{ur:'CQCQCQ',rpt1,rpt2},note:profileDefaults};
  }
  if(m==='P25')return {...base,tg:defaults.p25Tg??1,digitalParams:{rxNac:0xf7e,txNac:defaults.p25Nac??0x293,squelch:0},note:profileDefaults};
  if(m==='NXDN')return {...base,tg:defaults.nxdnTg??1,digitalParams:{rxRan:0,txRan:defaults.nxdnRan??1,rate9600:defaults.nxdnRate!==4800,squelch:0},note:profileDefaults};
  if(m==='M17')return {...base,digitalParams:{can:defaults.m17Can??0,dest:'ALL'},note:profileDefaults};
  return null;
 };
 const dmrMonitorNote='Brak potwierdzonego TG/TS: Digital Monitor / No verified TG/TS: Digital Monitor';
 const resolveFM=t=>{
  if(t.okDir)return t; // Preserve an explicit manual correction.
  const rows=fmRefs.get(pairKey(t))??[], verified=rows.find(r=>r.lock===false);
  if(!verified) {
   if(rows.length)return {...t,lock:true,note:'Brak zgodnego potwierdzenia sieci / Network data unconfirmed'};
   if(t.planFM&&!t.toneUnknown)return {...t,lock:false,note:'Kierunek ETCC zgodny z planem kanałów / ETCC direction matches channel plan'};
   if(t.planConflict)return {...t,lock:true,note:'Kierunek ETCC sprzeczny z planem kanałów / ETCC direction conflicts with channel plan'};
   return t;
  }
  if(rows.some(r=>r.rx!==verified.rx||r.tx!==verified.tx))return {...t,lock:true,note:'Sprzeczne kierunki RX/TX / Conflicting RX/TX directions'};
  const refTone=legalTone(verified.tone),refBurst=verified.burst===true;
  const disagrees=rows.some(r=>r.lock!==false||legalTone(r.tone)!==refTone||(r.burst===true)!==refBurst)
    ||(!t.toneUnknown&&(legalTone(t.tone)!==refTone||(t.toneBurst===true)!==refBurst));
  return {...t,rx:verified.rx,tx:verified.tx,tone:refTone,toneBurst:refBurst,okDir:true,
   lock:disagrees,dir:'confirmed network and matching ETCC pair',
   note:disagrees?'Kierunek potwierdzony, parametry dostępu niezgodne: RX-only / Direction verified, access settings conflict: RX-only':t.note};
 };
 const addDmr=(zone,t,{name=t.n,rxOnly=!ownDmr,km=null,loc=t.loc}={})=>{
  if(!validDmr(t))return;
  add(zone,{n:name,m:'DMR',rx:t.rx,tx:rxOnly?t.rx:t.tx,referenceTx:rxOnly?t.tx:null,bw:12.5,
   cc:t.cc,slot:t.slot,tg:t.tg,lock:rxOnly,knownDmr:true,loc,km,source:t.site,note:rxOnly?'Brak własnego 7-cyfrowego DMR ID / Missing own seven-digit DMR ID':'BrandMeister'});
 };
 const add=(z,r)=>{
  if(r.lock&&!listenOnly(r)){omitted.push({...r,group:z});return;}
  const k=[z,r.n,r.m,r.rx,r.tx,r.slot??'',r.tg??'',r.cc??'',r.hotMode?JSON.stringify(r.hotParams??{}):''].join('~');if(keySet.has(k))return;
  keySet.add(k); if(!banks.has(z))banks.set(z,[]);
  const c={...r,group:z};banks.get(z).push(c);
 };
 function rpt(list,region){
  list.sort((a,b)=>ALL.indexOf(modeName(a.m))-ALL.indexOf(modeName(b.m))||(a.km??0)-(b.km??0)||String(a.n).localeCompare(String(b.n)));
  for(const row of list){
   const m=modeName(row.m),t=region==='UK'&&m==='FM'?resolveFM(row):row;if(!include.has(m))continue;
   if(!available.has(m)){miss(m);continue;}
   if(!opr(t)||!fnum(t.rx)||!ham(t.rx))continue;
   if(region==='UK'&&m==='DMR'){
    const refs=dmrRefs.get(pairKey(t))??[];
    const first=refs[0], liveCC=numMaybe(t.cc);
    if(first&&refs.every(r=>r.rx===first.rx&&r.tx===first.tx&&r.cc===first.cc)){
     // An explicit conflict must not enable TX. Do not attach a stale CC/TG.
     if(liveCC===null||liveCC===first.cc){
      for(const r of refs)addDmr('UK DMR',r,{name:t.n+' '+r.tg,km:t.km,loc:t.town||r.loc,rxOnly:digitalProfile?false:!ownDmr});
      continue;
     }
     Object.assign(t,{rx:first.rx,tx:first.tx,digitalConflict:true}); // Direction still corroborated.
    }
   }
   if(digitalProfile&&dig.has(m)){
    const r=!t.digitalConflict&&digitalRoute(t,m,region);
    if(r)add(region+' '+m,r);
    else omitted.push({...t,group:region+' '+m,n:t.n+' '+m,note:'Brak poprawnej pary lub wymaganych danych dostępu / Missing valid pair or required access data'});
    continue;
   }
   const tone=legalTone(t.tone); const rawTone=t.tone??''; const cc=numMaybe(t.cc);const rawtx=fnum(t.tx)?t.tx:t.rx;
   const dmrGroups=[t.tg1??[],t.tg2??[]];
   const slots=dmrGroups.map((g,j)=>Array.isArray(g)&&g.some(v=>Number(v)===260)?j+1:0).filter(Boolean);
   const plDmr=m==='DMR'&&region==='PL';
   const dmrRoute=plDmr&&t.txDmr===true&&slots.length===1&&Number.isInteger(cc)&&cc>=0&&cc<=15;
   const simplexOK=m==='FM'&&region==='UK'&&t.t==='gw'&&t.okDir;
   const unsafePair=!ham(rawtx)||!fnum(t.tx)||(rawtx===t.rx&&!simplexOK);
   const lock=unsafePair||(plDmr?!(dmrRoute&&ownDmr):!!t.lock)||['D-STAR','P25','NXDN','M17'].includes(m)||(m==='DMR'&&!plDmr)||(m==='YSF'&&!o.call)||(m==='FM'&&rawTone!==''&&rawTone!=='Nośna'&&!tone&&String(rawTone)!=='1750');
   let note=t.note||'';
   if(region==='UK'&&m==='DMR')note=dmrMonitorNote;
   else if(plDmr&&lock)note=[note,dmrRoute?'Wpisz własny 7-cyfrowy DMR ID / Enter your seven-digit DMR ID':'Brak jednoznacznego CC lub slotu dla TG260 / No confirmed CC or unique slot for TG260'].filter(Boolean).join(' · ');
   else if(lock&&!note)note=m==='FM'?(t.toneUnknown?'Brak potwierdzonego tonu dostępu / Access tone unknown':'Niepotwierdzone parametry nadawania FM / Unverified FM transmit settings'):'Niepotwierdzona konfiguracja cyfrowa / Digital transmit settings unverified';
   const suffix=m==='D-STAR'?'DV':m;
   add(region+' '+suffix,{n:digitalProfile&&m==='FM'?t.n:t.n+' '+suffix,rx:t.rx,tx:lock?t.rx:rawtx,referenceTx:lock&&rawtx!==t.rx?rawtx:null,m,lock,
    bw:t.bw??12.5,tone:lock?'':tone,burst:!lock&&(t.burst===true||t.toneBurst===true||String(rawTone)==='1750'),cc:m==='DMR'&&Number.isInteger(cc)&&cc>=0&&cc<=15?cc:null,
    slot:dmrRoute?slots[0]:null,tg:dmrRoute?260:null,knownDmr:dmrRoute,loc:t.town||t.loc||'',km:t.km,source:t.site||'',ukRow:region==='UK'?t:null,rpt1:t.rpt1||'',rpt2:t.rpt2||'',note,needsMonitor:region==='UK'&&m==='DMR'});
  }
 }
 if(o.uk){
  const list=db.uk.filter(t=>fnum(t.lat)&&fnum(t.lon)).map(t=>({...t,km:near(o.point,[t.lat,t.lon])})).filter(t=>t.km<=o.radius);
  rpt(o.brandmeister&&!digitalProfile?list.filter(t=>modeName(t.m)!=='DMR'):list,'UK');
 }
 if(o.pl){
  const local=db.pl.filter(t=>fnum(t.lat)&&fnum(t.lon)).map(t=>({...t,km:near(o.plPoint,[t.lat,t.lon])})).filter(t=>t.km<=o.plRadius);
  rpt(local,'PL');
 }
 for(const [key,zone] of [['fmpl','FM POLAND PL'],['sql','SQ LINK PL'],['fmlink','FM-LINK PL'],['fm261','FM261 UK'],['ukwide','UK WIDE'],['hubnet','HUBNET UK'],['allstar','ALLSTAR UK']]){
  if(!o[key])continue;
  for(const t of db.networks?.[zone]??[]){
   if(!ham(t.rx)||!ham(t.tx)||!fnum(t.rx)||!fnum(t.tx))continue;
   const tone=legalTone(t.tone),lock=t.lock!==false||!!t.tone&&!tone;
   add(zone,{n:t.n,m:'FM',rx:t.rx,tx:lock?t.rx:t.tx,lock,referenceTx:lock?t.tx:null,tone:lock?'':tone,burst:!lock&&t.burst===true,bw:t.bw??12.5,loc:t.loc,source:t.site,note:t.note});
  }
 }
 if(o.brandmeister){
  for(const t of net['UK BM DMR']??[])addDmr('UK BM DMR',t);
 }
 const missingAirports=[];
 for(const [enabled,list,zone,point,radius,sectors,picks] of [
  [o.air,db.air,'Airports UK',o.point,o.radius,false,o.airportsUk],
  [o.accUk,db['air-sector-uk'],'UK ACC',o.point,o.radius,true],
  [o.airPl,db['air-airport-pl'],'Lotniska',o.plPoint,o.plRadius,false,o.airportsPl],
  [o.accPl,db['air-sector-pl'],'PL ACC',o.plPoint,o.plRadius,true]
 ]){
  const named=new Set(picks??[]);
  if(!named.size&&(!enabled||!point))continue;
  const aa=(list??[]).filter(t=>fnum(t.rx)&&t.rx>=AIR[0]&&t.rx<AIR[1]).map(t=>({...t,km:point?(sectors?sectorKm(point,t.polygons):fnum(t.lat)&&fnum(t.lon)?near(point,[t.lat,t.lon]):Infinity):Infinity})).filter(t=>named.has(t.icao)||(enabled&&point&&!t.archive&&t.km<=radius)).sort((a,b)=>{
   const pa=named.has(a.icao),pb=named.has(b.icao);
   return pa!==pb?Number(pb)-Number(pa):pa?a.icao.localeCompare(b.icao)||a.rx-b.rx||a.n.localeCompare(b.n):a.km-b.km||a.rx-b.rx||a.n.localeCompare(b.n);
  });
  for(const code of named)if(!aa.some(t=>t.icao===code))missingAirports.push(code);
  for(const t of aa)add(zone,{n:sectors?t.n:airportChannelName(t),m:'AM',rx:t.rx,tx:t.rx,lock:true,km:Number.isFinite(t.km)?t.km:null,icao:t.icao||'',loc:t.loc||'',aip:t.designator||'',source:t.site||t.source||'',note:t.note||''});
 }
 if(Array.isArray(o.digitalHotspots)){
  for(const h of o.digitalHotspots){
   if(!available.has(h.m)){miss(h.m);continue;}
   if(!ham(h.rx)||!ham(h.tx)||h.lock)throw Error('HOTSPOT_SETTINGS');
   const zone=h.m==='D-STAR'?'HOTSPOT DSTAR':'HOTSPOT '+h.m;
   add(zone,{...h,hotParams:h.params,hotMode:true});
  }
 }
 if(Array.isArray(o.analogHotspots)){
  for(const h of o.analogHotspots){
   if(!ham(h.rx)||!ham(h.tx)||h.lock)throw Error('HOTSPOT_SETTINGS');
   add('HOTSPOT FM',{...h,hotMode:true});
  }
 }
 if(o.hs){
  for(const m of o.hModes){
   if(!available.has(m)){miss(m);continue;}
   const lock=!o.hsTx||!['DMR','YSF'].includes(m);
   if(m==='DMR'){
    for(const g of o.hotGroups??[]){
     add('HOTSPOT DMR',{n:'BM '+g.id+(g.name?' '+g.name:''),m,rx:o.freq,tx:o.freq,lock,power:1,cc:o.cc,slot:o.slot,tg:g.id,hotGroup:true,loc:''});
    }
    continue;
   }
   add('HOTSPOT',{n:'HOT '+(m==='D-STAR'?'DSTAR':m),m,rx:o.freq,tx:o.freq,lock,power:1,loc:'',
    note:lock?'WPSD: confirmation required / konfiguracja do potwierdzenia':''});
  }
 }
 if(o.hsFm&&ham(o.fmFreq)){
  const lock=!o.fmTx;
  add('HOTSPOT FM',{n:'HOT FM',m:'FM',rx:o.fmFreq,tx:o.fmFreq,lock,power:1,bw:12.5,tone:lock?'':legalTone(o.fmTone)});
 }
 const s=(z,n,rx,bw,{lock=true,referenceTx=null,note=''}={})=>add(z,{n,m:'FM',rx,tx:rx,bw,lock,referenceTx,note,loc:''});
 if(o.pmr) for(let i=0;i<16;i++)s('PMR446','PMR '+String(i+1).padStart(2,'0'),446006250+12500*i,12.5,{lock:false});
 if(o.marine){
  // Ship-station voice profile. Never transmit on the coast side of a duplex pair.
  const simplex=new Set('06 08 09 10 11 12 13 14 15 16 17 67 68 69 71 72 73 74 75 76 77 87 88 M1 M2'.split(' '));
  const duplex=new Set('01 02 03 04 05 07 18 19 20 60 61 80'.split(' '));
  for(const item of standbyData.Marine.split(' ')){
   const [n,f]=item.split(':'),rx=Math.round(Number(f)*1e6);
   s('MARINE','MAR '+n,rx,25,{lock:!simplex.has(n),note:n==='16'?'Alarm i wywołanie / Distress and calling':simplex.has(n)?'':'Niepotwierdzony kanał głosowy UK / UK voice channel not confirmed'});
  }
  for(const item of standbyData.Duplex.split(' ')){
   const [n,f]=item.split(':'),[a,b]=f.split('/').map(x=>Math.round(Number(x)*1e6));
   add('MARINE',{n:'MAR '+n,m:'FM',rx:b,tx:a,lock:!duplex.has(n),bw:25,note:duplex.has(n)?'Profil statku / Ship station':'Niepotwierdzona para głosowa UK / UK voice pair not confirmed'});
  }
 }
 if(o.blr)standbyData.BLR.split(' ').forEach((f,i)=>{
  const rx=Math.round(Number(f)*1e6),vhf=rx>=136e6&&rx<=174e6,uhf=rx>=400e6&&rx<=470e6;
  const lock=!(o.blrTxVhf===true&&vhf||o.blrTxUhf===true&&uhf);
  s('UK LIGHT','LIGHT '+String(i+1).padStart(2,'0')+' '+f,rx,12.5,{lock,note:vhf||uhf?(lock?'TX wymaga licencji i zgodnego urządzenia.':'Simple UK Light: simplex FM, do 5 W ERP według licencji.'):'Poza pasmem VHF/UHF radia DM-32UV.'});
 });
 // Broadcast FM is a receive-only FM record in RadioFoundry and its forks:
 // the radio selects the separate wideband receiver from the RX frequency.
 const broadcastOptions=o.includeBroadcastDM32===true?o:{...o,broadcastCities:[]};
 const br=broadcastRows(broadcastOptions,db.broadcast??[]).filter(r=>broadcastBand(r.rx));
 const missingBroadcastCities=(broadcastOptions.broadcastCities??[]).filter(city=>!br.some(r=>r.country===city.country&&r.broadcastCity===city.name)).map(city=>city.name);
 for(const r of br)add(r.group,{...r,tx:r.rx,lock:true,tone:'',burst:false,n:r.name,note:r.station+' · '+r.broadcastCity});
 if(o.railwayPl===true)for(const r of railwayRows())add('PL PKP Kraj',r);
 if(o.railwayRegionalPl===true)for(const r of railwayRegionalRows(o.plPoint,o.plRadius))add('PL PKP Region',r);
 // M1HAX nationwide, explicitly independent of country/radius; no unverified service TX.
 if(o.includeM1HAXDM32===true)for(const p of zonePacks)if((o.m1haxZones??[]).includes(p.id))for(const r of p.rows)add(p.group,{...r});
 // Marine and UK Light are offered only for the UK; hotspots and PMR are shared.
 const regionRank=group=>group==='Airports UK'||group==='MARINE'||/^UK | UK$/.test(group)?0:group==='Lotniska'||/^PL | PL$/.test(group)?1:2;
 const rank=([group,rows])=>rows[0]?.broadcastCity?(rows[0].country==='uk'?0:1):regionRank(group);
 // Apply the same post-selection sector merging and aliases as Ferrite, before assigning zones.
 if(o.friendlyUKAcc===true&&banks.has('UK ACC')){
  banks.set('UK ACC',friendlyAccRows(banks.get('UK ACC').map(r=>({...r,name:label(r.n).slice(0,16)}))));
 }
 const ordered=[...banks].sort((a,b)=>rank(a)-rank(b));
 const out=ordered.flatMap(([,rows])=>rows);
 const seen=new Set(); for(const r of out){let n=label(r.accSector?r.name:r.n).slice(0,16),j=2;const base=n||'CHANNEL'; n=base;while(seen.has(n)){const suffix=' '+j++;n=base.slice(0,16-suffix.length)+suffix;}r.name=n;seen.add(n);}
 for(const [group,rows] of ordered){for(let i=0;i<rows.length;i+=80){
  const prefix=String(non.length+1).padStart(2,'0')+' ';
  const part=rows.length>80?' '+(1+i/80):'';
  const city=rows[0]?.broadcastCity;
  const cityTail=' Radio'+part;
  const name=city?prefix+label(city).split(' (')[0].slice(0,16-prefix.length-cityTail.length).trimEnd()+cityTail:prefix+group.slice(0,16-prefix.length-part.length).trimEnd()+part;
  const sub=rows.slice(i,i+80);for(const r of sub)r.bank=name;non.push({name,rows:sub});
 }}
 return {rows:out,banks:non,skip,omitted,missingAirports,missingBroadcastCities,format:o.format,call:o.call,dmr:o.dmr};
}
const safe=s=>typeof s==='string'&&/^[=+@\-\t\r]/.test(s)?"'"+s:s;
function quote(v){return '"'+String(safe(v)??'').replace(/"/g,'""')+'"';}
function checkTxPolicy(rows){if(rows.some(r=>r.railway&&(!railwayRx(r)||r.lock!==true)||r.lock!==listenOnly(r)||(listenOnly(r)&&r.tx!==r.rx)||(r.m==='WFM'&&!listenOnly(r))))throw Error('TX_POLICY');}
export function asCSV(q){
 checkTxPolicy(q.rows);
 const h=['Zone','Name','Mode','RX Frequency (MHz)','TX Frequency (MHz)','RX Only','Duplex','Bandwidth (kHz)','TX Tone','Color Code','Timeslot','Talkgroup','Reference TX MHz','AIP Channel','RPT1','RPT2','Location','Distance km','Notes','Digital mode parameters','P25/NXDN Unit ID','YSF reflector (hotspot setting)'];
 const rows=q.rows.map(r=>[r.bank,r.name,r.m,fmText(r.rx),r.lock?'':fmText(r.tx),r.lock?'Yes':'No',r.lock?'off':r.tx===r.rx?'':r.tx>r.rx?'plus':'minus',r.bw??12.5,r.tone,r.cc,r.slot,r.tg,r.referenceTx?fmText(r.referenceTx):'',r.aip,r.rpt1,r.rpt2,r.loc,r.km==null?'':r.km.toFixed(1),r.note,(r.hotParams||r.digitalParams)?JSON.stringify(r.hotParams||r.digitalParams):'',r.unitId,r.reflector]);
 return [h,...rows].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
}
export async function asBIN(q){
 checkTxPolicy(q.rows);
 if(!q.rows.length)throw Error('EMPTY');
 if(q.rows.length>channelLimit(q.format)||q.banks.length>68)throw Error('CAPACITY');
 const E=await (isCapsule(q.format)?import('./cap-codec.mjs'):import('./rf-codec.mjs'));const m=E.empty();
 m.general.radioName=q.call||'RADIO';m.general.dmrId=q.dmr||0;
 m.modeSettings[isCapsule(q.format)?6:103]=isCapsule(q.format)?{src:q.call,down:'',up:''}:{callsign:q.call};
 if(isCapsule(q.format))m.modeSettings[7]={src:q.call};
 const contacts=new Map(),rxLists=new Map(),rows=new Map();
 const kind={YSF:isCapsule(q.format)?6:103,P25:2,NXDN:4,'D-STAR':9,M17:7};
 // Contacts must exist before building shared receive lists. Prefer a supplied
 // talkgroup name, but retain a valid numeric fallback for unsupported alphabets.
 const preferredNames=new Map();
 for(const r of q.rows)if(r.m==='DMR'&&r.tg!=null&&label(r.contactName))preferredNames.set(r.tg,label(r.contactName));
 for(const r of q.rows){
  if(r.tg==null||!['DMR','P25','NXDN'].includes(r.m)||contacts.has(r.tg))continue;
  const name=(preferredNames.get(r.tg)||label(r.contactName)||'TG '+r.tg).slice(0,16);
  const contact=E.newContact({name,id:r.tg,type:'group'});m.contacts.push(contact);contacts.set(r.tg,contact);
 }
 const rxPlan=planRxGroups(q.rows);
 if(rxPlan.length>76)throw Error('RX_GROUP_CAPACITY');
 for(const group of rxPlan){
  const list={number:null,name:group.name,contacts:group.ids.map(id=>contacts.get(id))};
  m.rxLists.push(list);for(const id of group.ids)rxLists.set(id,list);
 }
 for(const r of q.rows){
  const contact=r.tg!=null&&['DMR','P25','NXDN'].includes(r.m)?contacts.get(r.tg):null;
  const rxList=r.m==='DMR'?rxLists.get(r.tg)??null:null;
  const c=E.newChannel({name:r.name,mode:r.m==='DMR'?'dmr':'fm',rxHz:r.rx,txHz:r.tx,rxOnly:r.lock,bw:r.m==='WFM'?25:(r.bw??12.5),power:r.power??0,txTone:r.tone??'',toneBurst:!!r.burst,colorCode:r.cc??1,timeslot:r.slot??1,contact,rxList});
  // Airband and broadcast WFM use the ordinary FM record with RX-only set: mode is derived from frequency.
  if(kind[r.m]){
   E.setKind(m,c,kind[r.m]); c.tagTx=!r.lock;
   if(r.m==='YSF'){c.params.rxDgid=0;c.params.txDgid=0;if(isCapsule(q.format))c.params.dt=2;else c.params.txVw=false;}
   if(r.m==='NXDN')c.params.rate9600=false;
   if(r.m==='D-STAR'&&r.rpt1&&r.rpt2){c.params.ur='CQCQCQ';c.params.rpt1=r.rpt1;c.params.rpt2=r.rpt2;}
  }
  if(r.digitalParams)Object.assign(c.params,r.digitalParams);
  if(r.hotMode&&r.hotParams){
   Object.assign(c.params,r.hotParams);
   if(r.unitId){m.modeSettings[kind[r.m]]={unitId:r.unitId};}
  }
  m.channels.push(c); rows.set(r,c);
 }
 m.zones=q.banks.map(z=>({name:z.name,channels:z.rows.map(r=>rows.get(r))}));
 const v=E.validate(m);const errors=v.filter(x=>x.level==='error');
 if(errors.length){const e=Error(errors.some(x=>x.code==='settings_area_full')?'SETTINGS_CAPACITY':'ENCODE');e.errors=errors.map(x=>[x.code,x.item?.name]);throw e;}
 const image=E.encode(m);
 // The legacy Capsule/Lyra profile must not require an RFKV continuation sector.
 // 1024 channel slots and the 4 KiB primary settings sector are separate limits.
 if(isCapsule(q.format)){
  const b=image.bytes,offset=0xe000;
  if(b[offset]===82&&b[offset+1]===70&&b[offset+2]===75&&b[offset+3]===86&&
   new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(offset+12,true)!==0)throw Error('RFKV_CONTINUATION');
 }
 const rt=E.decode(image);
 if(rt.channels.length!==q.rows.length||rt.zones.length!==q.banks.length||rt.rxLists.length!==rxPlan.length)throw Error('ROUND_TRIP');
 for(let i=0;i<rt.zones.length;i++){
  const z=rt.zones[i],spec=q.banks[i];
  if(z.name!==spec.name||z.channels.length!==spec.rows.length||z.channels.some((c,j)=>c?.name!==spec.rows[j].name))throw Error('ROUND_TRIP_ZONE');
 }
 for(let i=0;i<rt.channels.length;i++){
  const c=rt.channels[i],spec=q.rows[i];
  if((spec.hotGroup||spec.knownDmr)&&(c.mode!=='dmr'||c.colorCode!==spec.cc||c.timeslot!==spec.slot||c.contact?.type!=='group'||c.contact.id!==spec.tg))throw Error('ROUND_TRIP_DMR');
  if(spec.m==='DMR'){
   const expected=rxLists.get(spec.tg);
   if(expected){
    if(c.rxList?.name!==expected.name||c.rxList.contacts.length!==expected.contacts.length||c.rxList.contacts.some((contact,j)=>contact?.type!=='group'||contact.id!==expected.contacts[j].id))throw Error('ROUND_TRIP_DMR_RX_LIST');
   }else if(c.rxList)throw Error('ROUND_TRIP_DMR_RX_LIST');
  }
  if(spec.digitalParams&&(c.kind!==kind[spec.m]||!c.tagTx||Object.entries(spec.digitalParams).some(([k,v])=>c.params?.[k]!==v)))throw Error('ROUND_TRIP_REPEATER_MODE');
  if(spec.hotMode&&spec.hotParams){
   if(c.kind!==kind[spec.m]||!c.tagTx||Object.entries(spec.hotParams).some(([k,v])=>c.params?.[k]!==v))throw Error('ROUND_TRIP_HOTSPOT');
   if(spec.unitId&&(rt.modeSettings[kind[spec.m]]?.unitId!==spec.unitId||c.contact?.id!==spec.tg||c.contact?.type!=='group'))throw Error('ROUND_TRIP_HOTSPOT_ID');
  }
  if(spec.m==='WFM'&&(c.mode!=='fm'||c.kind||c.bw!==25||!c.rxOnly||c.txTone||c.rxTone||c.toneBurst))throw Error('ROUND_TRIP_WFM');
  if(spec.m==='FM'&&(c.bw!==(spec.bw??12.5)||(c.txTone??'')!==(spec.tone??'')||(c.rxTone??'')!==''||!!c.toneBurst!==!!spec.burst))throw Error('ROUND_TRIP_FM');
  if(c.name!==spec.name||Math.abs(c.rxHz-spec.rx)>5||Math.abs(c.txHz-spec.tx)>5||(c.kind?!c.tagTx:c.rxOnly)!==spec.lock)throw Error('ROUND_TRIP');
 }
 return image.bytes;
}



