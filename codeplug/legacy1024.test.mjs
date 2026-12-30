import {test} from 'node:test';
import assert from 'node:assert/strict';
import {asBIN,asCSV,assemble,channelLimit} from './engine.mjs';
import {normalizeHotspots} from './hotspots.mjs';
import * as E from './cap-codec.mjs';
function synthetic(n,format='capplus',digital=false){
 const rows=Array.from({length:n},(_,i)=>({name:'QA '+String(i+1).padStart(4,'0'),n:'QA '+(i+1),m:'FM',rx:145287500,tx:145287500,lock:false,bw:12.5,tone:'77.0'}));
 if(digital&&n>=8){
  const end=[
   {m:'DMR',tg:260,cc:1,slot:2,hotGroup:true},
   {m:'YSF',digitalParams:{rxDgid:0,txDgid:7,dt:2,dest:'ALL'}},
   {m:'D-STAR',digitalParams:{ur:'CQCQCQ',rpt1:'G0AUD  B',rpt2:'G0AUD  G'}},
   {m:'P25',tg:10100,digitalParams:{rxNac:0xf7e,txNac:0x293,squelch:0}},
   {m:'NXDN',tg:65000,digitalParams:{rxRan:0,txRan:1,rate9600:false,squelch:0}},
   {m:'M17',digitalParams:{can:3,dest:'ALL'}}];
  for(const [j,r] of end.entries())Object.assign(rows[n-6+j],r,{rx:434000000,tx:434000000,tone:''});
 }
 const banks=[];for(let i=0;i<rows.length;i+=80){const name='QA Z '+String(banks.length+1).padStart(2,'0'),part=rows.slice(i,i+80);for(const r of part)r.bank=name;banks.push({name,rows:part});}
 return {format,call:'G0AUD',dmr:2341234,rows,banks};
}
for(const n of [743,1024])test('Capsule+ '+n+' channels round-trip with zones',async()=>{
 const q=synthetic(n,'capplus',true),b=await asBIN(q),r=E.decode({bytes:b});
 assert.equal(r.channels.length,n);assert.equal(r.zones.length,q.banks.length);
 assert.equal(new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(0xe00c,true),0);
 assert.equal(r.channels.at(-1).number,n);
 if(n>=8){const d=r.channels[n-6];assert.equal(d.contact.id,260);assert.equal(d.rxList.contacts[0].id,260);assert.equal(d.colorCode,1);assert.equal(d.timeslot,2);assert.equal(d.rxOnly,false);
  assert.deepEqual(r.channels.slice(n-5,n).map(c=>[c.kind,c.tagTx]),[[6,true],[9,true],[2,true],[4,true],[7,true]]);
 }
 assert.equal(asCSV(q).split('\r\n').length,n+2);
});
test('all profiles enforce 1024 limit, including Capsule+',async()=>{
 for(const f of ['rf','cap','capplus']){assert.equal(channelLimit(f),1024);await assert.rejects(()=>asBIN(synthetic(1025,f)),/CAPACITY/);}
 await assert.rejects(()=>asBIN(synthetic(4097)),/CAPACITY/);
});
test('capplus digital hotspot settings and DMR groups',async()=>{
 const raw={digital:[{mode:'DMR',freq:'434.000',groups:[{tg:'260',cc:'3',slot:'1'},{tg:'235',cc:'1',slot:'2'}],cc:'1',slot:'2'},{mode:'YSF',freq:'434.000',rxDgid:'0',txDgid:'3',voice:'VW'},{mode:'D-STAR',freq:'434.000',ur:'CQCQCQ',rpt1:'G0AUD B',rpt2:'G0AUD G'},{mode:'M17',freq:'434.000',can:'3',dest:'ALL'}]};
 const h=normalizeHotspots(raw,'capplus','G0AUD',2341234);
 const q=assemble({format:'capplus',call:'G0AUD',dmr:2341234,modes:[],digitalHotspots:h.digital,analogHotspots:h.analog},{});
 assert.equal(q.banks.length,4);assert.equal(q.rows.length,6);assert.equal(q.banks.find(z=>z.name.endsWith('HOTSPOT DMR')).rows[0].tg,4000);await asBIN(q);
});

test('compatibility profile refuses a file that requires RFKV continuation',async()=>{
 const q=synthetic(743,'capplus');
 for(const r of q.rows.slice(0,350))Object.assign(r,{m:'YSF',rx:434000000,tx:434000000,digitalParams:{rxDgid:0,txDgid:7,dt:2,dest:'ALL'}});
 await assert.rejects(()=>asBIN(q),/RFKV_CONTINUATION/);
 assert.equal(asCSV(q).split('\r\n').length,745);
});
