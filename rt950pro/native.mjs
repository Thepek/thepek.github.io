import {license as m1License} from './m1hax-data.mjs?v=1';
// Native Ferrite codeplug v2. Format and record layout: https://ferritefw.dev/dev/codeplug/
// NAM uses mode 7 with the narrow flag (Ferrite's slot.rs), verified against Console.
const order=['channels','presets','settings','aprs','contacts','quick','waypoints','dtmf','pager','satellites'];
export const MIME='application/x-ferrite-codeplug';
export const MAX_BASE=16*1024*1024;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const bad=()=>{throw Error('BASE_INVALID')};
const check=b=>{if(!b)bad()};
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const CRC=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
 return n>>>0;
});
function crc(b){
 let n=0xffffffff;
 for(const k of b)n=(n>>>8)^CRC[(n^k)&255];
 return (~n)>>>0;
}
function pack(entries){
 const locals=[],central=[];
 let at=0,cdLength=0;
 for(const [entry,b] of entries){
  const n=enc.encode(entry),c=crc(b),l=new Uint8Array(30+n.length),d=new Uint8Array(46+n.length),lv=view(l),dv=view(d);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);
  lv.setUint16(12,0x21,true);lv.setUint32(14,c,true);lv.setUint32(18,b.length,true);lv.setUint32(22,b.length,true);
  lv.setUint16(26,n.length,true);l.set(n,30);
  dv.setUint32(0,0x02014b50,true);dv.setUint16(4,20,true);dv.setUint16(6,20,true);dv.setUint16(8,0x800,true);
  dv.setUint16(14,0x21,true);dv.setUint32(16,c,true);dv.setUint32(20,b.length,true);dv.setUint32(24,b.length,true);
  dv.setUint16(28,n.length,true);dv.setUint32(42,at,true);d.set(n,46);
  locals.push(l,b);central.push(d);at+=l.length+b.length;cdLength+=d.length;
 }
 const end=new Uint8Array(22),ev=view(end);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.size,true);ev.setUint16(10,entries.size,true);
 ev.setUint32(12,cdLength,true);ev.setUint32(16,at,true);
 return new Blob([...locals,...central,end],{type:MIME});
}
async function inflate(b,size){
 const reader=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
 const out=new Uint8Array(size);let at=0;
 try{
  while(true){const {value,done}=await reader.read();if(done)break;
   if(at+value.length>size){await reader.cancel();bad()}
   out.set(value,at);at+=value.length;
  }
 }finally{reader.releaseLock()}
 check(at===size);return out;
}
async function unpack(bytes){
 check(bytes.length>=22&&bytes.length<=MAX_BASE);
 const v=view(bytes);
 let end=bytes.length-22;
 for(;end>=Math.max(0,bytes.length-65557);end--)if(v.getUint32(end,true)===0x06054b50&&end+22+v.getUint16(end+20,true)===bytes.length)break;
 check(end>=Math.max(0,bytes.length-65557));
 const count=v.getUint16(end+10,true), start=v.getUint32(end+16,true);
 check(!v.getUint16(end+4,true)&&!v.getUint16(end+6,true)&&v.getUint16(end+8,true)===count&&count>0&&count<=64&&start+v.getUint32(end+12,true)===end);
 const files=new Map();let a=start,total=0;
 for(let i=0;i<count;i++){
  check(a+46<=end&&v.getUint32(a,true)===0x02014b50);
  const flags=v.getUint16(a+8,true),method=v.getUint16(a+10,true),sum=v.getUint32(a+16,true);
  const packed=v.getUint32(a+20,true),raw=v.getUint32(a+24,true),n=v.getUint16(a+28,true),extra=v.getUint16(a+30,true),comment=v.getUint16(a+32,true),off=v.getUint32(a+42,true);
  check(!(flags&~0x80e)&&(method===0||method===8)&&n>0&&a+46+n+extra+comment<=end&&off+30<=start&&v.getUint32(off,true)===0x04034b50);
  const name=dec.decode(bytes.subarray(a+46,a+46+n)),ln=v.getUint16(off+26,true),lx=v.getUint16(off+28,true),entry=off+30+ln+lx;
  check(!files.has(name)&&entry+packed<=start&&ln===n&&dec.decode(bytes.subarray(off+30,off+30+ln))===name&&v.getUint16(off+8,true)===method&&v.getUint16(off+6,true)===flags);
  total+=raw;check(total<=MAX_BASE);
  const compressed=bytes.subarray(entry,entry+packed),content=method===0?compressed:await inflate(compressed,raw);
  check(content.length===raw&&crc(content)===sum);
  files.set(name,content);a+=46+n+extra+comment;
 }
 check(a===end);return files;
}
const json=(obj)=>enc.encode(JSON.stringify(obj,null,2));
const meta=(x,keys)=>Object.fromEntries(keys.filter(k=>typeof x?.[k]==='string').map(k=>[k,x[k]]));
const ascii=s=>String(s??'').replace(/[^a-zA-Z0-9 \-./_#+&()'!]/g,'-').trim().slice(0,16);
export async function readBase(file){
 check(file&&file.size<=MAX_BASE);
 const files=await unpack(new Uint8Array(await file.arrayBuffer()));
 check(files.has('manifest.json'));
 const m=JSON.parse(dec.decode(files.get('manifest.json')));
 check(m?.format==='ferrite-codeplug');
 if(m.version>2)throw Error('BASE_NEWER');
 check((m.version===1||m.version===2)&&Array.isArray(m.parts)&&m.parts.every(p=>typeof p==='string'&&/^[a-z][a-z0-9-]{0,40}$/.test(p))&&new Set(m.parts).size===m.parts.length);
 const parts=new Map();
 for(const p of m.parts){
  const data=files.get(p+'.json');check(data);
  if(p==='channels')continue;
  // Parts are kept byte-for-byte, but not blindly accepted as a wrong part's JSON.
  const decoded=JSON.parse(dec.decode(data));
  if(order.includes(p)){
   const key=p==='pager'?'pager-names':p;
   check(decoded?.format==='ferrite-console-'+key);
   if(decoded.version!==1)throw Error('BASE_NEWER');
  }
  parts.set(p,data);
 }
 return {parts,radio:meta(m.radio,['callsign','firmware','build']),
  fingerprint:/^[0-9a-f]{8}$/.test(m.radio_fingerprint??'')?m.radio_fingerprint:''};
}
function nameInto(b,offset,s){b.set(enc.encode(ascii(s)),offset)}
function toneWord(s){
 if(!s)return 0;
 if(/^D[0-7]{3}[NI]$/.test(s))return 0x8000|(s.endsWith('I')?0x4000:0)|parseInt(s.slice(1,4),8);
 const n=Math.round(Number(s)*10);
 if(!Number.isFinite(n)||n<600||n>2600)throw Error('TONE');
 return n;
}
export function channelsPart(report,saved,radio={}){
 if(!report?.rows?.length||report.rows.length>4000||!report.banks?.length||report.banks.length>512)throw Error('CAPACITY');
 const zoneIds=new Map();
 const zones=report.banks.map(({name,rows},i)=>{
  if(zoneIds.has(name)||!rows.length||rows.length>256)throw Error('CAPACITY');
  zoneIds.set(name,i);
  const b=new Uint8Array(26);nameInto(b,0,name);b[16]=1;b[17]=1;b[20]=255;b.fill(255,22);
  return {number:i+1,name:ascii(name),record:hex(b)};
 });
 const seen=new Set();
 const channels=report.rows.map((r)=>{
  if(!Number.isInteger(r.number)||r.number<1||r.number>4000||seen.has(r.number)||!zoneIds.has(r.zone))throw Error('CHANNEL_NUMBER');
  seen.add(r.number);
  const air=r.m==='AM',broadcast=r.m==='WFM',receiveOnly=r.lock;
  if((!['FM','AM','WFM','USB','LSB','CW'].includes(r.m))||(r.m!=='FM'&&!receiveOnly)||!Number.isSafeInteger(r.rx)||r.rx<=0||(!receiveOnly&&(!Number.isSafeInteger(r.tx)||r.tx<=0)))throw Error('CHANNEL');
  const b=new Uint8Array(41),v=view(b);
  v.setUint16(0,r.number-1,true);v.setUint16(2,zoneIds.get(r.zone),true);v.setUint32(4,Math.round(r.rx/10),true);
  nameInto(b,8,r.name);
  const mode=r.m==='USB'?3:r.m==='LSB'?4:r.m==='CW'?5:broadcast?6:air?(r.air833?7:2):(r.bw>=20?0:1);
  b[24]=mode;b[25]=Number(mode===1||mode===7);
  v.setUint16(28,receiveOnly?0:toneWord(r.tone),true);
  if(!r.lock&&r.tx!==r.rx){v.setInt32(30,Math.round(r.tx/10),true);b[38]=2}
  b[34]=0;b[35]=r.step!=null?[.01,.05,.1,.5,1,2.5,5,6.25,8.33,10,12.5,25,50,100].indexOf(r.step):mode===7?8:mode===1?10:11;if(b[35]===255)throw Error('STEP');b[36]=10;
  if(r.lock)b[39]=4;
  return {number:r.number,name:ascii(r.name),record:hex(b)};
 });
 return {format:'ferrite-console-channels',version:2,saved,radio:meta(radio,['callsign','firmware']),zones,channels};
}
export function nativeCodeplug(report,base=null,now=new Date()){
 const saved=now.toISOString(),radio=base?.radio??{},carry=base?.parts??new Map();
 const parts=[...order.filter(p=>p==='channels'||carry.has(p)),...[...carry.keys()].filter(p=>!order.includes(p))];
 const manifest={format:'ferrite-codeplug',version:2,created:saved,console:'RT950PRO Foundry 1.3',radio,
  ...(base?.fingerprint?{radio_fingerprint:base.fingerprint}:{}),parts};
 const output=new Map([['manifest.json',json(manifest)]]);
 for(const p of parts)output.set(p+'.json',p==='channels'?json(channelsPart(report,saved,radio)):carry.get(p));
 if(report.rows.some(r=>r.source==='M1HAX'))output.set('M1HAX-LICENSE.txt',enc.encode(m1License));
 return pack(output);
}
