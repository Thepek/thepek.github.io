// On-device lookup of RSGB / ETCC's public 2 m and 70 cm endpoints.
// This module contains no republished repeater table.
export const UK_SOURCE = 'RSGB ETCC';
export const UK_API = 'https://api-beta.rsgb.online/band/';
export const UK_MODES = ['FM','DMR','YSF','D-STAR','NXDN','P25','M17'];
const BANDS = {'2m':[144000000,146000000],'70cm':[430000000,440000000]};
const onRaster=(f,first,last)=>f>=first&&f<=last&&(f-first)%12500===0;
const VOICE = new Set(['AG','DG','AV','DV','DM']);
const MODES = new Map([['A','FM'],['M','DMR'],['F','YSF'],['D','D-STAR'],['N','NXDN'],['P','P25'],['7','M17']]);
const TONES = new Set([67,69.3,71.9,74.4,77,79.7,82.5,85.4,88.5,91.5,94.8,97.4,100,103.5,107.2,110.9,114.8,118.8,123,127.3,131.8,136.5,141.3,146.2,151.4,156.7,159.8,162.2,165.5,167.9,171.3,173.8,177.3,179.9,183.5,186.2,189.9,192.8,196.6,199.5,203.5,206.5,210.7,218.1,225.7,229.1,233.6,241.8,250.3,254.1]);
const a = c => c.charCodeAt(0)-65;
const round = (x,d=5)=>Math.round(x*10**d)/10**d;
export function ukLocatorCentroid(s) {
  s=String(s??'').trim().toUpperCase();
  if(!/^[A-R]{2}\d{2}(?:[A-X]{2})?$/.test(s))return null;
  const lon=a(s[0])*20+Number(s[2])*2-180+(s.length===6?(a(s[4])+.5)/12:1);
  const lat=a(s[1])*10+Number(s[3])-90+(s.length===6?(a(s[5])+.5)/24:.5);
  return {lat:round(lat),lon:round(lon),loc:s,approx:s.length===4};
}
export function ukDirection(band,x,y) {
  if(x===y)return {rx:x,tx:y,dir:'simplex',okDir:true};
  const lo=Math.min(x,y),hi=Math.max(x,y),d=hi-lo;
  // ETCC fields describe the station: x receives (radio TX), y transmits (radio RX).
  // Grid checks are corroboration only: a listed pair in the opposite direction
  // stays RX-only unless a matching station record or manual check confirms it.
  if(band==='2m'&&d===600000&&onRaster(hi,145575000,145787500))
    return {rx:hi,tx:lo,dir:'RSGB channel plan',okDir:false,planFM:y===hi,planConflict:y!==hi};
  if(band==='70cm'&&[1600000,5000000].includes(d)&&onRaster(lo,433000000,433375000))
    return {rx:lo,tx:hi,dir:'RSGB channel plan',okDir:false,planFM:y===lo,planConflict:y!==lo};
  if(band==='70cm'&&d===7600000&&onRaster(lo,430812500,430987500))
    return {rx:lo,tx:hi,dir:'RSGB channel plan',okDir:false,planFM:y===lo,planConflict:y!==lo};
  if(band==='70cm'&&d===7600000&&lo===430787500)
    return {rx:hi,tx:lo,dir:'RSGB channel plan',okDir:false,planFM:y===hi,planConflict:y!==hi};
  // ETCC DVU-R pairs have their output low; DVU and DMU channels are high.
  // These are mixed-mode allocations: only use for FM when the live row lists A,
  // confirms direction and provides the tone. Do not enable digital modes here.
  if(band==='70cm'&&d===9000000&&onRaster(lo,430250000,430300000))
    return {rx:lo,tx:hi,dir:'ETCC reverse channel',okDir:false,planFM:y===lo,planConflict:y!==lo};
  if(band==='70cm'&&d===9000000&&(onRaster(lo,430125000,430162500)||onRaster(lo,430325000,430775000)))
    return {rx:hi,tx:lo,dir:'ETCC standard channel',okDir:false,planFM:y===hi,planConflict:y!==hi};
  return {rx:x,tx:y,dir:'unverified live API direction',okDir:false};
}
function rank(r) {
  return (r.status==='OPERATIONAL'?8:r.status==='REDUCED OUTPUT'?4:0)+(r.okDir?2:0)+(r.tone!=null||r.cc!=null?1:0);
}
export function normalizeUkBands(bands) {
  const result=new Map(), unknownModes=new Set();
  for(const [band,items] of Object.entries(bands)){
    const range=BANDS[band];
    if(!range||!Array.isArray(items)) continue;
    for(const r of items){
      const n=String(r.repeater??'').trim().toUpperCase();
      const t=r.type;
      if(!VOICE.has(t)||! /^[0-9A-Z-]{3,12}$/.test(n))continue;
      const pos=ukLocatorCentroid(r.locator);
      const [x,y]=[r.rx,r.tx];
      if(!pos||![x,y].every(f=>Number.isInteger(f)&&range[0]<=f&&f<=range[1]))continue;
      const dir=ukDirection(band,x,y), kind=x===y?'gw':'rpt';
      if((t==='AG'||t==='DG') !== (kind==='gw'))continue;
      const status=String(r.status??'UNKNOWN').trim().toUpperCase();
      const codes=Array.isArray(r.modeCodes)?r.modeCodes.filter(z=>typeof z==='string'):[];
      const cc=new Set(codes.filter(z=>/^M:\d+$/.test(z)).map(z=>Number(z.slice(2))).filter(z=>0<=z&&z<=15));
      for(const raw of new Set(codes.map(z=>z.split(':')[0]))){
        const m=MODES.get(raw);
        if(!m){unknownModes.add(raw);continue;}
        const town=String(r.town??'').trim();
        const rawTone=r.ctcss==null?'':String(r.ctcss).trim();
        const q=rawTone===''?NaN:Number(rawTone.replace(',','.'));
        // ETCC gateway list explicitly publishes the non-standard 88.0 Hz for this node.
        const verified88=n==='MB7IDB'&&x===145287500&&y===145287500&&q===88;
        const tone=TONES.has(q)||verified88?q:null, toneBurst=q===1750;
        const site=Number.isInteger(r.id)?`https://ukrepeater.net/my_repeater.php?id=${r.id}`:'https://ukrepeater.net/repeaterlist.html?filter=ALL';
        const row={n,m,...pos,...dir,etccRx:y,etccTx:x,t:kind,status,band,town,site};
        const bw=Number(r.txbw);
        if(m==='FM'&&(bw===12.5||bw===25))row.bw=bw;
        const toneKnown=m!=='FM'||(Number.isFinite(q)&&(q===0||tone!=null||toneBurst));
        if(m==='FM'&&tone!=null)row.tone=tone;
        if(m==='FM'&&toneBurst)row.toneBurst=true;
        if(m==='DMR'&&cc.size===1)row.cc=[...cc][0];
        if(m==='D-STAR'&&/-[ABC]$/.test(n))row.mod=n.at(-1);
        row.lock=!dir.okDir||m!=='FM'||!toneKnown||!['OPERATIONAL','REDUCED OUTPUT'].includes(status);
        if(!toneKnown)row.toneUnknown=true;
        const key=[n,m,Math.min(x,y),Math.max(x,y)].join('|');
        const old=result.get(key);
        if(!old||rank(row)>rank(old))result.set(key,row);
      }
    }
  }
  const rows=Array.from(result.values()).sort((a,b)=>a.n.localeCompare(b.n)||a.m.localeCompare(b.m)||a.rx-b.rx);
  return {rows,unknownModes:[...unknownModes].sort()};
}
export async function loadUkRepeaters({fetchImpl=globalThis.fetch,signal}={}) {
  const names=Object.keys(BANDS);
  const outcomes=await Promise.allSettled(names.map(async band=>{
    const reply=await fetchImpl(UK_API+band,{signal,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!reply.ok)throw Error(`ETCC ${band}: HTTP ${reply.status}`);
    const payload=await reply.json();
    if(!Array.isArray(payload?.data)||!payload.data.length)throw Error(`ETCC ${band}: no records`);
    return [band,payload.data];
  }));
  const available=outcomes.filter(a=>a.status==='fulfilled').map(a=>a.value);
  const failedBands=names.filter((_,i)=>outcomes[i].status==='rejected');
  if(!available.length)throw Error('Could not fetch either ETCC band');
  return {source:UK_SOURCE,date:new Date().toISOString().slice(0,10),partial:failedBands.length>0,failedBands,
    ...normalizeUkBands(Object.fromEntries(available))};
}
// A verified correction supplied by the user after checking the official station page.
// Digital profiles still default RX-only pending routing/CC/slot/group verification.
export function confirmUkDirection(row,{swap=false}={}) {
  if(!row||!Number.isInteger(row.rx)||!Number.isInteger(row.tx))throw TypeError('Invalid UK repeater row');
  return {...row,rx:swap?row.tx:row.rx,tx:swap?row.rx:row.tx,okDir:true,dir:'user-verified against station listing',
    lock:row.m!=='FM'||!!row.toneUnknown||!['OPERATIONAL','REDUCED OUTPUT'].includes(row.status)};
}

