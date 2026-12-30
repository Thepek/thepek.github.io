import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemble,asBIN} from './engine.mjs';
const file=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const html=file('./index.html');
test('every UK and PL airport in data is selectable exactly once, with major airports first',()=>{
 for(const [country,filename,first] of [['uk','air.json','EGLL'],['pl','air-airport-pl.json','EPWA']]){
  const block=html.split('id="airport-'+country+'-choices">')[1].split('<!-- AIRPORTS END -->')[0];
  const ids=[...block.matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
  const source=JSON.parse(file('./'+filename)).rows;
  assert.deepEqual([...ids].sort(),[...new Set(source.map(r=>r.icao))].sort());
  assert.equal(ids[0],first);
  assert.ok(block.indexOf('airport-major')<block.indexOf('airport-regional'));
  assert.equal(new Set(ids).size,ids.length);
 }
});
test('all listed airports generate AM RX-only with no airport missing',async()=>{
 const uk=JSON.parse(file('./air.json')).rows,pl=JSON.parse(file('./air-airport-pl.json')).rows;
 const opts={format:'rf',modes:[],airportsUk:[...new Set(uk.map(r=>r.icao))],airportsPl:[...new Set(pl.map(r=>r.icao))]};
 const q=assemble(opts,{air:uk,'air-airport-pl':pl});
 assert.equal(q.missingAirports.length,0);
 assert.ok(q.rows.every(r=>r.m==='AM'&&r.lock&&r.rx===r.tx));
 assert.equal(new Set(q.rows.map(r=>r.icao)).size,opts.airportsUk.length+opts.airportsPl.length);
 await asBIN(q);
});
