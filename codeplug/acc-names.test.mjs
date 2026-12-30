import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemble,asBIN,asCSV,channelLimit} from './engine.mjs';
import {friendlyAccRows,UK_ACC_NAMES} from '../rt950pro/acc-names.mjs';
import {decode as rf} from './rf-codec.mjs';
import {decode as cap} from './cap-codec.mjs';
const db={'air-sector-uk':JSON.parse(readFileSync(new URL('./air-sector-uk.json',import.meta.url))).rows};
const points=[[53.52,-1.13],[51.5,-0.12],[55.95,-3.19],[53.48,-2.24],[52.48,-1.89],[51.45,-2.59],[54.97,-1.61],[50.72,-1.88],[51.48,-3.18],[52.63,1.30],[57.15,-2.09],[58.97,-2.96],[54.60,-5.93],[54.15,-4.48],[50.82,-0.14],[52.06,-0.75],[53.75,-0.33],[55.07,-3.61],[50.37,-4.14],[54.89,-2.94]];
const options=(point,radius,format='rf')=>({point,radius,format,modes:['FM'],accUk:true,call:'G0TEST',dmr:2345678});
test('UK ACC uses the same aliases and sector/frequency merging as Ferrite across 20 settings',()=>{
 for(const [i,point] of points.entries()){
  const o=options(point,[5,25,50,100,150][i%5]);
  const old=assemble(o,db),q=assemble({...o,friendlyUKAcc:true},db);
  const expected=friendlyAccRows(old.rows);
  assert.deepEqual(q.rows.map(r=>[r.name,r.rx,r.note]),expected.map(r=>[r.name,r.rx,r.note]));
  assert.deepEqual(q.banks.flatMap(b=>b.rows),q.rows);
  assert.ok(q.rows.every(r=>r.name.length<=16&&r.lock&&r.rx===r.tx&&r.m==='AM'));
  assert.equal(new Set(q.rows.map(r=>r.name)).size,q.rows.length);
  assert.ok(q.rows.length<=old.rows.length);
 }
});
test('Both BIN formats and CSV retain the friendly names, RX-only and unchanged frequencies',async()=>{
 for(const [format,decode] of [['rf',rf],['cap',cap]]){
  const q=assemble({...options(points[0],150,format),friendlyUKAcc:true},db);
  assert.equal(channelLimit(format),1024);
  assert.ok(q.rows.some(r=>r.accSector&&r.name.startsWith(UK_ACC_NAMES[r.accSector].slice(0,12))));
  const csv=asCSV(q);
  assert.ok(q.rows.every(r=>csv.includes('"'+r.name+'"')));
  const decoded=decode({bytes:await asBIN(q)});
  assert.equal(decoded.channels.length,q.rows.length);
  assert.deepEqual(decoded.channels.map(c=>[c.name,c.rxHz,c.rxOnly]),q.rows.map(r=>[r.name,r.rx,true]));
 }
});
test('Unknown UK sector IDs and private PL ACC names are preserved',()=>{
 const polygon=[[[53,-2],[54,-2],[54,0],[53,0]]];
 const data={'air-sector-uk':[{n:'UNKNOWN1',rx:120000000,polygons:polygon},{n:'UNKNOWN2',rx:120000000,polygons:polygon}],'air-sector-pl':[{n:'Warszawa Test',rx:123000000,polygons:polygon}]};
 const opts={...options(points[0],100),accPl:true,plPoint:points[0],plRadius:100,friendlyUKAcc:true};
 const q=assemble(opts,data);
 assert.deepEqual(q.rows.map(r=>r.name),['UNKNOWN1','UNKNOWN2','Warszawa Test']);
});
