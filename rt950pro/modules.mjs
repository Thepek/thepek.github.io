// Independent Ferrite modules. Marine channel centres from Ofcom Of168a Annex 1;
// current voice availability differs by country (MCA MGN 562). Unverified and data-only rows are RX-only.
const simplex = '06 08 09 10 11 12 13 14 15 16 17 67 68 69 71 72 73 74 75 76 77 87 88'.split(' ');
const voiceDuplex = '01 02 03 04 05 07 18 19 20 60 61 80'.split(' ');
const duplex = '01 02 03 04 05 07 18 19 20 21 22 23 24 25 26 27 28 60 61 62 63 64 65 66 78 79 80 81 82 83 84 85 86'.split(' ');
const shipHz=n=> n>=60?156025000+(n-60)*50000:156050000+(n-1)*50000;
const service=n=>n==='16'?['DISTRESS','Alarmowy i wywoławczy','Distress and calling']:n==='67'?['SAR','Ratownictwo i akcje SAR','Search and rescue']:n==='13'?['BRIDGE','Łączność nawigacyjna','Bridge-to-bridge navigation']:['06','08','72','77'].includes(n)?['SHIP','Łączność statek-statek','Ship-to-ship']:['62','63','64'].includes(n)?['MSI','UK: informacje bezpieczeństwa morskiego (odbiór)','UK: maritime safety broadcasts (receive)']:n==='80'||n==='M1'||n==='M2'||n==='31'?['MARINA','Mariny i porty jachtowe','Marinas and yacht clubs']:['24','25','26','84','85','86'].includes(n)?['DATA/RX','Kanał historyczny / VDES; wyłącznie odbiór','Legacy channel / VDES; receive-only']:['PORT','Ruch statków i łączność portowa','Vessel traffic and port operations'];
export function marineRows(o) {
 if(!o.marine)return [];
 const result=[];
 function put(n,rx,tx,lock,desc=service(n)){
  const name='CH '+n+' '+desc[0];
  result.push({group:'MARINE',name,n:name,rx,tx:lock?rx:tx,m:'FM',lock,bw:25,tone:'',description:desc.slice(1)});
 }
 for(const n of simplex){
  let rx=shipHz(Number(n));put(n,rx,rx,false);
 }
 for(const n of duplex){
  const tx=shipHz(Number(n)),rx=tx+4600000;
  put(n,rx,tx,!voiceDuplex.includes(n));
 }
 // International split-channel designations; coast transmissions and digital allocations only monitored.
 for(const n of ['19','20','78','79']){
  const tx=shipHz(Number(n));put('10'+n,tx,tx,true,['PORT RX','Wariant simplex – nasłuch','Simplex variant – monitoring']);put('20'+n,tx+4600000,tx,true,['COAST','Emisja brzegowa','Coast station transmission']);
 }
 for(const n of ['27','28']){const hz=shipHz(Number(n));put('10'+n,hz,hz,true,['RX','Wariant simplex – nasłuch','Simplex variant – monitoring']);}
 put('2006',160900000,160900000,true,['MOB','Dane MOB/AIS; bez dekodowania','MOB/AIS data; no decoding']);
 put('70',156525000,156525000,true,['DSC','DSC cyfrowy, bez dekodowania','Digital DSC, no decoding']);
 put('AIS1',161975000,161975000,true,['DATA','Dane AIS, bez dekodowania','AIS data, no decoding']);
 put('AIS2',162025000,162025000,true,['DATA','Dane AIS, bez dekodowania','AIS data, no decoding']);
 if(o.marineUk){put('M1',157850000,157850000,false);put('M2',161425000,161425000,false);put('31',162150000,157550000,true,['MARINA RX','Kanał krajowy, UK – ograniczenia SAR','National channel, UK – SAR restrictions']);}
 return result.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
}
const cleanName=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/Ł/g,'L').replace(/[^a-zA-Z0-9 ._/-]/g,'-').trim().slice(0,16);
export function hotspotRows(hotspots){
 return hotspots.map((h,i)=>{
  const name=cleanName(h.name)||'HOT FM '+(i+1);
  return {group:'HOTSPOT FM',name,n:name,rx:h.hz,tx:h.hz,m:'FM',lock:false,bw:12.5,power:1,tone:h.tone};
 });
}
const order=['HOTSPOT FM','UK FM','PL FM','FM261 UK','UK WIDE','HUBNET UK','ALLSTAR UK','FM POLAND PL','SQ LINK PL','FM-LINK PL','CB UK FM','CB EU FM','CB PL AM','MARINE','PMR446','UK LIGHT','UK ACC','PL ACC','Airports UK','Lotniska','Broadcast Radio'];
export function orderRows(rows){
 const rank=g=>{const i=order.indexOf(g);return i<0?order.length:i;};
 return rows.sort((a,b)=>rank(a.group)-rank(b.group));
}
// Main scheduled-passenger airports, plus archived Doncaster and regional passenger airports.
export const airportCodes={uk:{EGAA:'BFS',EGAC:'BHD',EGAE:'LDY',EGBB:'BHX',EGCC:'MAN',EGCN:'DSA',EGFF:'CWL',EGGD:'BRS',EGGP:'LPL',EGGW:'LTN',EGHH:'BOH',EGHI:'SOU',EGHQ:'NQY',EGHE:'ISC',EGHC:'LEQ',EGKK:'LGW',EGLC:'LCY',EGLL:'LHR',EGMC:'SEN',EGNJ:'HUY',EGNM:'LBA',EGNT:'NCL',EGNV:'MME',EGNX:'EMA',EGPA:'KOI',EGPB:'LSI',EGPD:'ABZ',EGPE:'INV',EGPF:'GLA',EGPH:'EDI',EGPK:'PIK',EGPN:'DND',EGPO:'SYY',EGSH:'NWI',EGSS:'STN',EGTE:'EXT',EGEC:'CAL',EGEO:'OBN',EGPI:'ILY',EGPL:'BEB',EGPR:'BRR',EGPU:'TRE',EGPC:'WIC'},pl:{EPBY:'BZG',EPGD:'GDN',EPKK:'KRK',EPKT:'KTW',EPLB:'LUZ',EPLL:'LCJ',EPMO:'WMI',EPPO:'POZ',EPRA:'RDO',EPRZ:'RZE',EPSC:'SZZ',EPSY:'SZY',EPWA:'WAW',EPWR:'WRO',EPZG:'IEG'}};

// Radio-name policy for all amateur repeater/gateway zones; never alter RF settings.
// Ferrite's channel-name field is 16 bytes (ASCII in this exporter).
const amateurGroups=new Set(['UK FM','PL FM','FM261 UK','UK WIDE','HUBNET UK','ALLSTAR UK','FM POLAND PL','SQ LINK PL','FM-LINK PL']);
const asciiName=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[łŁ]/g,m=>m==='ł'?'l':'L').replace(/[^a-zA-Z0-9 ._/-]/g,' ').replace(/\s+/g,' ').trim();
function cityCase(s){
 const city=String(s??'').trim().replace(/\s+/g,' ');
 return city===city.toUpperCase()||city===city.toLowerCase()?city.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase()):city;
}
export function nameAmateurRows(rows){
 const groups=new Map();
 for(const r of rows)if(r.m==='FM'&&amateurGroups.has(r.group)){
  const call=asciiName(String(r.n??r.name??'').trim().split(/\s+/)[0]).toUpperCase();
  if(!call)continue;
  const city=asciiName(cityCase(r.loc)),base=[call,city].filter(Boolean).join(' ');
  if(!groups.has(r.group))groups.set(r.group,[]);
  groups.get(r.group).push({r,base});
 }
 for(const entries of groups.values()){
  const counts=new Map(),used=new Set();
  for(const {base} of entries){const key=base.slice(0,16).toUpperCase();counts.set(key,(counts.get(key)||0)+1);}
  for(const {r,base} of entries){
   const key=base.slice(0,16).toUpperCase(),band=r.rx<300e6?'V':'U';
   let tail=counts.get(key)>1?' '+band:'',name=base.slice(0,16-tail.length).trimEnd()+tail,i=2;
   while(used.has(name.toUpperCase())){
    tail=' '+band+i++;name=base.slice(0,16-tail.length).trimEnd()+tail;
   }
   used.add(name.toUpperCase());r.name=name;
  }
 }
 return rows;
}
