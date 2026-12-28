import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeUkBands} from './uk-live.mjs';
import {assemble,asBIN,asCSV} from './engine.mjs';
import {decode as readRF} from './rf-codec.mjs';
import {decode as readCap} from './cap-codec.mjs';

const input=(repeater,tx,rx,ctcss,extra={})=>({
 repeater,tx,rx,ctcss,txbw:12.5,locator:'IO93KM',modeCodes:['A'],
 type:'AV',status:'OPERATIONAL',...extra
});
const base={uk:true,point:[53.50,-1.1],radius:100,modes:['FM'],call:'M0QA'};
const rows=normalizeUkBands({'2m':[
 input('MB7QAT',145287500,145287500,0,{type:'AG'}),
 input('GB3BUR',145600000,145000000,1750),
 input('GB3TNA',145612500,145012500,null),
 input('GB3REV',145025000,145625000,77),
 input('GB3OFF',145637500,145037500,77,{status:'NOT OPERATIONAL'}),
 ],'70cm':[
 input('GB3HF',430975000,438575000,77),
 input('GB7AT',439537500,430537500,77),
 input('GB3WID',433025000,434625000,103.5,{txbw:25}),
 ]}).rows;

for(const [format,decode] of [['rf',readRF],['cap',readCap]])test(format+': station and radio perspectives, tone and lock round trip',async()=>{
 const q=assemble({...base,format},{uk:rows});
 const r=n=>q.rows.find(c=>c.ukRow.n===n);
 const pair=n=>[r(n).rx,r(n).tx,r(n).tx-r(n).rx,r(n).tone,r(n).lock];
 assert.deepEqual(pair('GB3HF'),[430975000,438575000,7600000,'77.0',false]);
 assert.deepEqual(pair('GB7AT'),[439537500,430537500,-9000000,'77.0',false]);
 assert.deepEqual(pair('MB7QAT'),[145287500,145287500,0,'',false]);
 assert.equal(r('GB3BUR').burst,true);
 assert.equal(r('GB3BUR').tone,'');
 assert.equal(r('GB3TNA'),undefined);
 assert.ok(q.omitted.some(x=>x.ukRow?.n==='GB3TNA'));
 assert.equal(r('GB3REV'),undefined);
 assert.ok(q.omitted.some(x=>x.ukRow?.n==='GB3REV'));
 assert.equal(r('GB3OFF'),undefined);
 assert.match(asCSV(q),/"GB7AT FM","FM","439\.53750","430\.53750","No","minus"/);
 const b=decode({bytes:await asBIN(q)});
 for(const c of b.channels) {
  const spec=q.rows.find(s=>s.name===c.name);
  assert.deepEqual([c.rxHz,c.txHz,c.txTone,c.rxTone,!!c.toneBurst,c.rxOnly,c.bw],
   [spec.rx,spec.tx,spec.tone,'',!!spec.burst,spec.lock,spec.bw??12.5]);
 }
});

for(const [format,decode] of [['rf',readRF],['cap',readCap]])test(format+': only airband is RX-only in exported files',async()=>{
 const q=assemble({...base,format,air:true,pmr:true,marine:true,blr:true,blrTxVhf:true},{uk:rows,air:[{n:'TEST TWR',rx:123275000,lat:53.50,lon:-1.1}]});
 assert.equal(q.rows.filter(r=>r.group==='PMR446'&&!r.lock).length,16);
 assert.deepEqual(q.rows.filter(r=>r.lock).map(r=>r.name),['TEST TWR']);
 const ch01=q.rows.find(r=>r.name==='MAR 01');assert.deepEqual([ch01.rx,ch01.tx,ch01.lock],[160650000,156050000,false]);
 assert.ok(q.omitted.some(r=>r.n==='MAR 1027'));
 assert.equal(q.rows.find(r=>r.name==='MAR 16').tx,156800000);
 assert.match(asCSV(q),/"TEST TWR","AM","123\.27500","","Yes"/);
 const b=decode({bytes:await asBIN(q)});
 assert.deepEqual(b.channels.filter(c=>c.kind?!c.tagTx:c.rxOnly).map(c=>c.name),['TEST TWR']);
 assert.throws(()=>asCSV({...q,rows:[{m:'FM',lock:true}]}),/TX_POLICY/);
});
