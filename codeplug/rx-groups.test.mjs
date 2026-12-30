import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assemble,asBIN,planRxGroups} from './engine.mjs';
import {normalizeHotspots} from './hotspots.mjs';
import {decode as rf} from './rf-codec.mjs';
import {decode as cap} from './cap-codec.mjs';
const call='G0AUD',dmr=2341234;
const opts=format=>({format,call,dmr,modes:[]});
const make=(format,n)=>normalizeHotspots({digital:[{mode:'DMR',freq:'434.000',cc:'1',slot:'2',groups:Array.from({length:n},(_,i)=>({tg:String(100+i),name:'QA '+i}))}]},format,call,dmr).digital;
for(const [format,decode] of [['rf',rf],['cap',cap]]) {
 test(format+': shared RX lists, mandatory TG 4000 excluded, split precisely at 32',async()=>{
  for(const count of [0,1,31,32,33,64,65,75]){
   const q=assemble({...opts(format),digitalHotspots:make(format,count)},{});
   const m=decode({bytes:await asBIN(q)});
   assert.equal(m.channels[0].contact.id,4000);
   assert.equal(m.channels[0].rxList,null);
   assert.equal(m.rxLists.length,Math.ceil(count/32));
   assert.deepEqual(m.rxLists.flatMap(l=>l.contacts.map(c=>c.id)),Array.from({length:count},(_,i)=>100+i));
   assert.ok(m.rxLists.every(l=>l.contacts.length<=32&&l.contacts.every(c=>c.type==='group')));
   for(const c of m.channels.slice(1))assert.ok(c.rxList?.contacts.some(t=>t.id===c.contact.id));
  }
 });
 test(format+': same TG across repeaters, network and hotspot is one contact in shared list',async()=>{
  const digital=make(format,1);
  const networks={'UK BM DMR':[{n:'GB7QA',rx:439000000,tx:431000000,cc:1,slot:2,tg:100},{n:'GB7QB',rx:439012500,tx:431012500,cc:1,slot:2,tg:235}]};
  const q=assemble({...opts(format),brandmeister:true,digitalHotspots:digital},{networks});
  const m=decode({bytes:await asBIN(q)});
  assert.deepEqual(m.rxLists[0].contacts.map(c=>c.id),[100,235]);
  assert.equal(m.contacts.length,3);assert.equal(m.rxLists.length,1);
  assert.ok(m.channels.filter(c=>c.contact.id!==4000).every(c=>c.rxList===m.rxLists[0]));
 });
 test(format+': unsupported alphabet uses numeric fallback contact name',async()=>{
  const h=normalizeHotspots({digital:[{mode:'DMR',freq:'434.000',cc:'1',slot:'2',groups:[{tg:'202',name:'Διεθνές Ελλάδα'}]}]},format,call,dmr);
  const q=assemble({...opts(format),digitalHotspots:h.digital},{});
  const m=decode({bytes:await asBIN(q)});
  assert.equal(m.contacts.find(c=>c.id===202).name,'TG 202');
  assert.equal(m.rxLists[0].contacts[0].id,202);
 });
}
test('1024 DMR contacts need at most 32 RX lists and control TG is excluded',()=>{
 const rows=Array.from({length:1024},(_,i)=>({m:'DMR',tg:i+1}));
 rows[1023].tg=4000;
 rows.push({m:'P25',tg:8000},{m:'NXDN',tg:9999},{m:'DMR',tg:1});
 const lists=planRxGroups(rows);
 assert.equal(lists.length,32);assert.equal(lists.flatMap(l=>l.ids).length,1023);
 assert.ok(lists.every(l=>l.ids.length<=32));
});
