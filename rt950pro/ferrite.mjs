export const LIMITS = Object.freeze({channels:4000,zones:512,perZone:256});
export const headline = ['Location','Name','Frequency','Duplex','Offset','Tone','rToneFreq','cToneFreq','DtcsCode','DtcsPolarity','RxDtcsCode','CrossMode','Mode','TStep','Skip','Power','Comment'];
// Ferrite Console stores frequencies in 10 Hz units and rejects more than five significant decimal places.
const mhz = x => (x/1e6).toFixed(5);
const fmt = s => String(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/Ł/g,'L').replace(/[^a-zA-Z0-9 ._/-]/g,'-').trim();
const quote = s => /[",\r\n]/.test(String(s)) ? '"'+String(s).replaceAll('"','""')+'"' : String(s);
const sequence = f=>Number.isSafeInteger(f)&&f>0;
const is833 = r=>r.originalMode?r.originalMode==='NAM':r.m==='AM' && !r.cb && (r.aip ? Math.round(Number(r.aip)*1000)%25!==0 : r.rx%25000!==0);
const TX_TONES = new Set('67.0 69.3 71.9 74.4 77.0 79.7 82.5 85.4 88.5 91.5 94.8 97.4 100.0 103.5 107.2 110.9 114.8 118.8 123.0 127.3 131.8 136.5 141.3 146.2 151.4 156.7 159.8 162.2 165.5 167.9 171.3 173.8 177.3 179.9 183.5 186.2 189.9 192.8 196.6 199.5 203.5 206.5 210.7 218.1 225.7 229.1 233.6 241.8 250.3 254.1'.split(' '));
const DCS=new Set('023 025 026 031 032 036 043 047 051 053 054 065 071 072 073 074 114 115 116 122 125 131 132 134 143 145 152 155 156 162 165 172 174 205 212 223 225 226 243 244 245 246 251 252 255 261 263 265 266 271 274 306 311 315 325 331 332 343 346 351 356 364 365 371 411 412 413 423 431 432 445 446 452 454 455 462 464 465 466 503 506 516 523 526 532 546 565 606 612 624 627 631 632 654 662 664 703 712 723 731 732 734 743 754'.split(' '));
export { TX_TONES };
export function plan(q){
 const groups=new Map(), omitted=[...q.omitted];
 for(const r of q.rows){
  const tone=String(r.tone??''), dcs=tone.match(/^D([0-7]{3})[NI]$/);
  const reason=!sequence(r.rx)||(!r.lock&&!sequence(r.tx)) ? 'frequency' :
   !['FM','AM','WFM','USB','LSB','CW'].includes(r.m)||(r.m!=='FM'&&!r.lock) ? 'mode' :
   r.burst ? 'burst' : tone&&!TX_TONES.has(tone)&&!(dcs&&DCS.has(dcs[1])) ? 'tone' : '';
  if(reason){omitted.push({...r,reason}); continue;}
  if(!groups.has(r.group))groups.set(r.group,[]);
  groups.get(r.group).push(r);
 }
 const banks=[], rows=[], zoneNames=new Set();
 for(const [group,list] of groups){
  for(let i=0;i<list.length;i+=LIMITS.perZone){
   const prefix=String(banks.length+1).padStart(2,'0')+' ';
   const suffix=list.length>LIMITS.perZone?' '+(1+i/LIMITS.perZone):'';
   let name;
   if(list[0].broadcastCity){
    // The native display field permits 16 ASCII bytes. Keep Radio at the end;
    // abbreviate only long city names or add a number for collisions/extra banks.
    const base=fmt(list[0].broadcastCity.replace(/\s*\([^)]*\)\s*$/,'')).trim()||'City';
    const part=suffix.trim();let serial=1;
    do{
     const marker=[part,serial>1?String(serial):''].filter(Boolean).join('-');
     const tail=(marker?' '+marker:'')+' Radio';
     name=base.slice(0,16-tail.length).trimEnd()+tail;
     serial++;
    }while(zoneNames.has(name.toLowerCase()));
   }else name=prefix+fmt(group).slice(0,16-prefix.length-suffix.length).trimEnd()+suffix;
   zoneNames.add(name.toLowerCase());
   const block=list.slice(i,i+LIMITS.perZone).map(r=>({...r,zone:name,air833:is833(r)}));
   for(const r of block){r.number=rows.length+1;rows.push(r);}
   banks.push({name,rows:block});
  }
 }
 if(rows.length>LIMITS.channels || banks.length>LIMITS.zones)throw Error('CAPACITY');
 return {rows,banks,omitted,missingAirports:q.missingAirports};
}
export function csv(rows, reset=false){
 return [headline,...rows.map((r,i)=>{
  const dt=String(r.tone??'').match(/^D([0-7]{3})([NI])$/), tone=String(r.tone??'');
  // Explicit TX for repeater pairs; Ferrite's importer interprets Offset as the TX frequency when Duplex=split.
  const duplex=r.lock?'off':r.tx===r.rx?'':'split';
  return [reset?i+1:r.number,fmt(r.name).slice(0,16),mhz(r.rx),duplex,duplex==='split'?mhz(r.tx):'0.00000',
    dt?'Cross':tone?'Tone':'',dt?'88.5':tone||'88.5','88.5',dt?dt[1]:'023',dt?.[2]==='I'?'RN':'NN','023',
    dt?'DTCS->':'Tone->Tone',r.originalMode??(r.m==='WFM'?'WFM':r.m==='AM'?(r.air833?'NAM':'AM'):(r.bw>=20?'FM':'NFM')),
    r.step?Number(r.step).toFixed(2):r.m==='AM'?(r.air833?'8.33':'25.00'):(r.bw>=20?'25.00':'12.50'),'',r.power===1?'1W':'',r.zone];
 })].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
}
