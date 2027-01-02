// SPDX-License-Identifier: GPL-3.0-or-later
// Conservative UK/PL profile; tuning range alone is not evidence of useful reception.
const ham=f=>Number.isInteger(f)&&((f>=144e6&&f<=146e6)||(f>=430e6&&f<=440e6));
export function supported(r){
 const f=r.rx;
 if(r.group==='MARINE'&&/DATA|MOB|DSC|AIS/.test(r.name))return false;
 if(!Number.isInteger(f)||r.burst)return false;
 if(r.m==='AM')return f>=118e6&&f<136e6&&!!r.lock;
 return r.m==='FM'&&((f>=136e6&&f<=174e6)||(f>=400e6&&f<=470e6))&&f%10===0;
}
const ascii=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('Ł','L').replaceAll('ł','l').replace(/[^ -~]/g,'').trim();
function unique(label,used){
 const raw=ascii(label)||'CH';let n=raw.slice(0,12).trimEnd(),i=1;
 while(used.has(n.toUpperCase())){const suffix=' '+(++i);n=raw.slice(0,12-suffix.length).trimEnd()+suffix;}
 used.add(n.toUpperCase());return n;
}
export function validTx(f){return Number.isInteger(f)&&f%10===0&&((f>=136e6&&f<=174e6)||(f>=400e6&&f<=470e6))}
export function plan(q,emergency=false){
 const omitted=[...q.omitted],groups=new Map(),names=new Set(),labels=new Set(),channels=[],slots=new Map(),rows=[];
 for(const r of q.rows){
  if(!supported(r)){omitted.push({...r,reason:r.burst?'burst':'band'});continue;}
  const rx=Math.round(r.rx/10)*10;
  const tx=emergency&&r.m==="FM"&&!r.lock&&validTx(r.tx)?r.tx:!r.lock&&ham(rx)&&ham(r.tx)&&r.tx%10===0&&WX.hamGmrsTx(r.tx,r.bw<20)?r.tx:0;
  let txTone=0;
  try{if(tx&&r.tone)txTone=WX.toneParse(r.tone);if(!WX.toneStandard(txTone))throw Error()}
  catch{omitted.push({...r,reason:'tone'});continue;}
  const narrow=r.bw<20||r.m==='AM';
  const id=[emergency&&!tx?r.group+" "+r.name:"",rx,tx,txTone,narrow,ascii(r.name||r.n).toUpperCase().split(' ')[0]].join('|');
  if(!slots.has(id)){
   const name=unique(r.name||r.n,names);
   slots.set(id,channels.length);channels.push({rx,tx,txTone,rxTone:0,low:true,scan:true,pttId:0,narrow,name});
  }
  const idx=slots.get(id);
  if(!groups.has(r.group))groups.set(r.group,{group:r.group,name:unique(r.group,labels),ids:new Set()});
  const bank=groups.get(r.group);
  if(bank.ids.has(idx))continue;
  bank.ids.add(idx);
  rows.push({...r,idx,zone:bank.name,name:channels[idx].name,rx,tx,lock:!tx,tone:tx?r.tone:'',originalMode:r.m==='AM'?'AM':narrow?'NFM':'FM'});
 }
 return {emergency,channels,rows,banks:[...groups.values()],omitted,missingAirports:q.missingAirports||[]};
}
export async function exportMini(file,report){
 if(!file||file.size>4000000||report.channels.length>999||report.banks.length>24||!report.channels.length)throw Error('limits');
 for(const row of report.rows){
  const ch=report.channels[row.idx];
  if(row.m==='AM'||WX.airband(ch.rx)){if(ch.tx)throw Error('Airband RX only')}
  else if(!validTx(ch.tx)){ch.tx=0;ch.txTone=0;}
 }
 const obj=JSON.parse(await file.text());
 if(obj.format!=='wavex-mini-codeplug'||obj.version!==1||!obj.x||obj.partial)throw Error('format');
 const {regions:base}=await WX.store.openFile(obj);
 const r=WX.edit.fromRegions(base);
 r.ch.fill(255,0,999*32);
 report.channels.forEach((c,i)=>r.ch.set(WX.chEncode(c),32*i));
 const Z=WX.zones;
 r.x.zones=Z.build({sets:false,zones:report.banks.map(b=>Z.make(b.name,[...b.ids]))});
 return finish(obj,r,report);
}
export async function mergeMini(backup,generated){
 if(!backup||!generated||backup.size>4000000||generated.size>4000000)throw Error('JSON');
 const [obj,src]=await Promise.all([backup,generated].map(async f=>JSON.parse(await f.text())));
 if([obj,src].some(o=>o.format!=='wavex-mini-codeplug'||o.version!==1||!o.x||o.partial)||!obj.radio?.cal||!src.note?.startsWith('Mini · G0MMM'))throw Error('CPS / Mini');
 const {regions:base}=await WX.store.openFile(obj),{regions:data}=await WX.store.openFile(src);
 const r=WX.edit.fromRegions(base);
 r.ch.set(data.ch.subarray(0,999*32));
 r.x.zones=data.x.zones.slice();
 return finish(obj,r,null);
}
async function finish(obj,r,report){
 const Z=WX.zones;
 const out=await WX.store.makeFile(r,{radio:obj.radio,kind:'codeplug',note:'Mini · G0MMM'});
 const {regions:v}=await WX.store.openFile(out),z=Z.parse(v.x.zones).zones;
 if(!z.length||z.length>24||Z.parse(v.x.zones).state!=='table')throw Error('zones');
 const used=new Set(z.flatMap(b=>Z.members(b)));
 if(!used.size||z.some(b=>!Z.members(b).length))throw Error('empty zone');
 for(let i=0;i<999;i++){
   const rec=v.ch.slice(i*32,i*32+32),c=WX.chDecode(rec);
   if(used.has(i)!==!!c||(!c&&!rec.every(x=>x===255)))throw Error('slot '+(i+1));
   if(c&&((WX.airband(c.rx)&&c.tx)||WX.chProblems(c,obj.radio?.bands||[]).some(x=>x.lvl==='err')))throw Error('CPS '+(i+1));
 }
 if(!WX.edit.sameBytes(v.ch,r.ch)||!WX.edit.sameBytes(v.x.zones,r.x.zones))throw Error('readback');
 if(report){
 if(z.length!==report.banks.length)throw Error('zones');
 for(const [i,b] of report.banks.entries())if(z[i].name!==b.name||Z.members(z[i]).length!==b.ids.size||Z.members(z[i]).some(x=>!b.ids.has(x)))throw Error('members');
 report.channels.forEach((c,i)=>{const d=WX.chDecode(v.ch.subarray(i*32,i*32+32));if(!d||Object.keys(c).some(k=>c[k]!==d[k]))throw Error('channel')});
  }
 for(const k of ['cal','dtmf','vfo','set'])if(obj.regions[k]!==out.regions[k])throw Error(k);
 for(const k of ['gx','text','aprs','boot','pics'])if(JSON.stringify(obj.x[k])!==JSON.stringify(out.x[k]))throw Error(k);
 return JSON.stringify(out);
}
