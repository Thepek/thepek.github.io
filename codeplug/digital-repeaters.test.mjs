import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeUkBands} from './uk-live.mjs';
import {assemble,asBIN,asCSV} from './engine.mjs';
import {decode as readRF} from './rf-codec.mjs';
import {decode as readCap} from './cap-codec.mjs';
const modes=['FM','DMR','YSF','D-STAR','P25','NXDN','M17'];
const fake={repeater:'GB7ABC',rx:430537500,tx:439537500,ctcss:77,txbw:12.5,locator:'IO93KM',modeCodes:['A','M:3','F','D','P','N','7'],type:'DM',status:'OPERATIONAL'};
const uk=normalizeUkBands({'70cm':[fake]}).rows;
const pl=modes.map(m=>({n:'SR5XYZ',m,rx:439500000,tx:431900000,lat:52.23,lon:21.01,status:'operational',tone:77,lock:m!=='FM',cc:4,tg1:[260],tg2:[2605]}));
const base={digitalRepeaterProfiles:true,uk:true,pl:true,point:[53.50,-1.1],plPoint:[52.23,21.01],radius:100,plRadius:100,call:'G0MMM',dmr:2341234,repeaterDefaults:{dmrTg:91,dmrSlot:1,p25Nac:0x123,nxdnRan:7,m17Can:3,ysfDgid:4}};
for(const [format,decode] of [['rf',readRF],['cap',readCap]])for(const [useUK,usePL] of [[true,false],[false,true],[true,true]])test(format+' '+useUK+'/'+usePL+' all modes native',async()=>{
 const q=assemble({...base,format,uk:useUK,pl:usePL,modes},{uk,pl});
 const available=modes.filter(m=>format==='cap'||!['D-STAR','M17'].includes(m));
 assert.deepEqual(q.banks.map(b=>b.rows[0].group),[...(useUK?available.map(m=>'UK '+m):[]),...(usePL?available.map(m=>'PL '+m):[])]);
 assert.ok(q.rows.every(r=>!r.lock&&r.rx!==r.tx));
 assert.ok(q.rows.filter(r=>r.m==='FM').every(r=>!r.name.includes(' FM')));
 const b=decode({bytes:await asBIN(q)});
 assert.equal(b.channels.length,q.rows.length);
 for(const [i,c] of b.channels.entries()){const r=q.rows[i];assert.equal(c.rxHz,r.rx);assert.equal(c.txHz,r.tx);assert.equal(c.kind?!c.tagTx:c.rxOnly,false);}
 if(useUK){const d=q.rows.find(r=>r.group==='UK DMR');assert.deepEqual([d.cc,d.slot,d.tg],[3,1,91]);}
 if(usePL){const d=q.rows.find(r=>r.group==='PL DMR');assert.deepEqual([d.cc,d.slot,d.tg],[4,1,260]);}
 assert.equal(asCSV(q).split('\r\n').length,q.rows.length+2);
});
for(const m of modes)test('single mode '+m,async()=>{const q=assemble({...base,format:'cap',modes:[m]},{uk,pl});assert.equal(q.banks.length,2);assert.ok(q.rows.every(r=>r.m===m));await asBIN(q);});
