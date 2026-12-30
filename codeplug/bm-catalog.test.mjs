import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeCatalog,searchCatalog,canAddCatalogGroup,loadCatalog,BM_API} from './bm-catalog.mjs';
import {normalizeHotspots,MAX_GROUPS} from './hotspots.mjs';
const snapshot=JSON.parse(await readFile(new URL('./bm-talkgroups.json',import.meta.url)));
const rows=normalizeCatalog(snapshot.rows);
test('complete directory and real TG IDs',()=>{assert.ok(rows.length>=1000);assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);assert.deepEqual(rows.find(r=>r[0]===260),[260,'Poland']);assert.ok(rows.some(r=>r[0]===235));});
test('API format and invalid data',()=>{assert.deepEqual(normalizeCatalog({'260':'Poland','91':'World-wide','0':'invalid',invalid:'bad','16777215':'bad'}),[[91,'World-wide'],[260,'Poland']]);});
test('search exact TG, country prefix and accents',()=>{assert.equal(searchCatalog(rows,'TG 260')[0][0],260);assert.ok(searchCatalog(rows,'regional','260').every(r=>String(r[0]).startsWith('260')));assert.deepEqual(searchCatalog([[1,'Łódź']],'lodz'),[[1,'Łódź']]);assert.equal(searchCatalog(rows,'no-match-xzy').length,0);});
test('duplicate and limit',()=>{assert.equal(canAddCatalogGroup([{tg:'260'}],260,MAX_GROUPS),'duplicate');assert.equal(canAddCatalogGroup(Array.from({length:76},(_,i)=>({tg:String(i+1)})),260,MAX_GROUPS),'limit');assert.equal(canAddCatalogGroup([{tg:'',name:''}],260,1),'ok');});
test('real groups map to each firmware profile with per-group CC/TS',()=>{for(const format of ['rf','cap','capplus']){const digital=normalizeHotspots({digital:[{mode:'DMR',freq:'434.000',cc:'1',slot:'2',groups:[{tg:'260',name:'Poland'},{tg:'235',name:'UK',cc:'3',slot:'1'}]}]},format,'G0ABC',2345678).digital;assert.deepEqual(digital.map(g=>[g.tg,g.cc,g.slot,g.contactName]),[[260,1,2,'Poland'],[235,3,1,'UK']]); assert.ok(digital.every(g=>g.hotGroup&&g.rx===434000000&&g.tx===434000000));}});
test('API failure preserves snapshot',async()=>{const states=[];await loadCatalog(s=>states.push(s),async url=>{if(url===BM_API)throw Error('network');return {ok:true,json:async()=>snapshot};});const last=states.at(-1);assert.equal(last.kind,'snapshot');assert.equal(last.rows.length,rows.length);assert.equal(last.loading,false);});
test('live API replaces snapshot',async()=>{const states=[];const live=Object.fromEntries(rows.slice(0,150));await loadCatalog(s=>states.push(s),async url=>({ok:true,json:async()=>url===BM_API?live:snapshot}));const last=states.at(-1);assert.equal(last.kind,'live');assert.equal(last.rows.length,150);});

test('selected catalog groups survive binary export and CSV in all profiles',async()=>{
 const {assemble,asBIN,asCSV}=await import('./engine.mjs');
 const chosen=[rows.find(r=>r[0]===260),rows.find(r=>r[0]===235),rows.find(r=>r[0]===91)];
 for(const [format,codec] of [['rf','rf-codec'],['cap','cap-codec'],['capplus','capplus4096-codec']]){
  const E=await import('./'+codec+'.mjs');
  const h=normalizeHotspots({digital:[{mode:'DMR',freq:'434.000',cc:'1',slot:'2',groups:chosen.map(([tg,name])=>({tg:String(tg),name}))}]},format,'G0ABC',2345678);
  const q=assemble({format,call:'G0ABC',dmr:2345678,modes:[],digitalHotspots:h.digital,analogHotspots:[]},{});
  assert.match(q.banks[0].name,/HOTSPOT DMR$/);assert.equal(q.rows.length,3);
  const binary=await asBIN(q),decoded=E.decode({bytes:binary});
  assert.deepEqual(decoded.channels.map(c=>[c.contact.id,c.rxList.contacts[0].id,c.colorCode,c.timeslot]),chosen.map(([id])=>[id,id,1,2]));
  assert.equal(asCSV(q).split('\r\n').length,5);
 }
});
