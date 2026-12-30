import {decorateCountryUI} from './country-flags.mjs?v=1';
import { t, languageControls } from './i18n.mjs?v=rx-airports1';
import {mountHotspots} from './hotspots.mjs?v=form-memory1';
import {collectFields,restoreFields,loadSaved,saveSaved,forgetSaved,validSavedCities} from './form-memory.mjs?v=1';
import {readSectorData} from './local-acc.mjs';
import {assemble,asBIN,asCSV,fmText,parseHotspotGroups,MAX_HOTSPOT_GROUPS,channelLimit,isCapsule,planRxGroups} from './engine.mjs?v=rx-airports1';
import {loadUkRepeaters,confirmUkDirection} from './uk-live.mjs?v=digitalrpt1';
const $=x=>document.getElementById(x);
const modes=['FM','DMR','YSF','D-STAR','P25','NXDN','M17'];
let pending=null,epoch=0,remember=()=>{};
const cache={};
let status=['',''], statusBad=false;
const phrase=s=>Array.isArray(s)?t(...s):s;
const refreshStatus=()=>{$('status').textContent=phrase(status);$('status').classList.toggle('error',statusBad);};
const msg=(s,bad=false)=>{status=s;statusBad=bad;refreshStatus();};
const error=(pl,en)=>Object.assign(new Error(pl),{copy:[pl,en]});
const el=(tag,t='')=>{const e=document.createElement(tag);e.textContent=t;return e;};
const ascii=s=>s.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/\p{M}/gu,'').trim();
const gazettes={};
const townsFor=key=>gazettes[key]??=fetch('./'+key+'-towns.json',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('gazetteer');return r.json();}).catch(()=>{delete gazettes[key];return [];});
const cityFields={uk:['place','town-list'],pl:['pl-place','pl-town-list']};
for(const id of ['modes'])for(const m of modes){const i=el('input'),l=el('label');i.type='checkbox';i.checked=true;i.dataset.mode=m;l.append(i,m);$(id).append(l);}
const hotUI=mountHotspots(t,invalid,()=>remember());
function format(){
 const selectedFormat=$('format').value,cap=isCapsule(selectedFormat);
 for(const i of document.querySelectorAll('[data-mode]'))i.disabled=!cap&&['D-STAR','M17'].includes(i.dataset.mode);
 $('firmware-help').textContent=cap?t('Capsule / Capsule+ / Lyra: 1024 kanały, 68 stref po 80, także D-STAR i M17. Tryb zgodności: bez dodatkowego sektora RFKV. Użyj edytora własnego firmware’u.','Capsule / Capsule+ / Lyra: 1024 channels, 68 zones of 80, including D-STAR and M17. Compatibility mode: no RFKV continuation sector. Use your firmware’s own editor.'):t('RadioFoundry: maks. 1024 kanały. FM, DMR, YSF, P25 i NXDN. D-STAR i M17 są dostępne w profilu Capsule / Capsule+ / Lyra.','RadioFoundry: max. 1024 channels. FM, DMR, YSF, P25 and NXDN. D-STAR and M17 are available in the Capsule / Capsule+ / Lyra profile.');
 hotUI.refresh($('format').value);
}
format();
const scope=()=>({uk:$('country').value!=='pl',pl:$('country').value!=='uk'});
const broadcastTowns={uk:null,pl:null},broadcastSelections={uk:new Map(),pl:new Map()},broadcastLoading=new Set();
const major={uk:['London','Cambridge (England, 52.200°)','Doncaster','Manchester','Birmingham','Leeds','Sheffield','Liverpool','Bristol','Nottingham','Leicester','Coventry','Oxford','Reading','Southampton','Brighton','Newcastle upon Tyne','York','Cardiff','Swansea','Edinburgh','Glasgow','Belfast','Aberdeen','Dundee','Norwich','Hull','Peterborough','Luton','Milton Keynes'],pl:['Warszawa','Łomianki','Kraków','Łódź','Wrocław','Poznań','Gdańsk','Gdynia','Szczecin','Lublin','Katowice','Bydgoszcz','Białystok','Rzeszów','Olsztyn','Toruń','Opole','Kielce','Radom','Częstochowa','Zielona Góra','Sopot','Gliwice','Bielsko-Biała','Płock']};
const broadcastName=n=>n==='Cambridge (England, 52.200°)'?'Cambridge (Cambridgeshire)':n==='Cambridge (England, 51.733°)'?'Cambridge (Gloucestershire)':n;
function renderBroadcast(k){
 const list=$(k+'-broadcast-list'),selected=$(k+'-broadcast-selected'),towns=broadcastTowns[k],chosen=broadcastSelections[k];
 if(!towns)return;
 selected.replaceChildren();
 const count=el('div',t('Wybrane miasta: ','Selected cities: ')+chosen.size);count.className='city-count';selected.append(count);
 for(const row of chosen.values()){
  const btn=el('button',broadcastName(row[0])+' ×');btn.type='button';btn.className='city-chip';btn.setAttribute('aria-label',t('Usuń ','Remove ')+broadcastName(row[0]));
  btn.onclick=()=>{chosen.delete(row[0]);renderBroadcast(k);invalid();};selected.append(btn);
 }
 const q=ascii($(k+'-broadcast-search').value),choices=q?towns.filter(([n])=>ascii(broadcastName(n)).includes(q)).sort((a,b)=>Number(ascii(broadcastName(b[0])).startsWith(q))-Number(ascii(broadcastName(a[0])).startsWith(q))||a[0].localeCompare(b[0])).slice(0,80):major[k].map(n=>towns.find(x=>x[0]===n)).filter(Boolean).sort((a,b)=>a[0].localeCompare(b[0]));
 list.replaceChildren();
 for(const row of choices){
  const l=el('label'),c=el('input');l.className='check';c.type='checkbox';c.checked=chosen.has(row[0]);c.dataset.city=row[0];
  c.onchange=()=>{if(c.checked)chosen.set(row[0],row);else chosen.delete(row[0]);renderBroadcast(k);invalid();};
  l.append(c,el('span',broadcastName(row[0])));list.append(l);
 }
 if(!choices.length)list.append(el('span',t('Nie znaleziono miejscowości.','No matching towns.')));
}
async function loadBroadcastTowns(k){
 if(!scope()[k]||broadcastTowns[k]||broadcastLoading.has(k))return;
 const list=$(k+'-broadcast-list');broadcastLoading.add(k);
 try{broadcastTowns[k]=await townsFor(k);if(!broadcastTowns[k].length){broadcastTowns[k]=null;throw Error('towns');}renderBroadcast(k);}
 catch{list.replaceChildren(el('span',t('Nie udało się wczytać listy.','Could not load cities.')));const btn=el('button',t('Ponów','Retry'));btn.type='button';btn.onclick=()=>loadBroadcastTowns(k);list.append(btn);}
 finally{broadcastLoading.delete(k);}
}
for(const k of ['uk','pl'])$(k+'-broadcast-search').addEventListener('input',()=>renderBroadcast(k));

function region(){
 const enabled=scope();
 for(const node of document.querySelectorAll('[data-country]'))node.hidden=!enabled[node.dataset.country];
 const useUK=$('uk').checked||$('air-acc-uk').checked;
 $('uk-place-options').hidden=$('uk-radius-options').hidden=!useUK;
 $('pl-acc-file-options').hidden=!$('air-acc-pl').checked;
 $('pl-place-options').hidden=!($('pl-nearby').checked||$('air-acc-pl').checked||$('railway-regional-pl').checked);
 if(enabled.uk){townsFor('uk');loadBroadcastTowns('uk');}
 if(enabled.pl){townsFor('pl');loadBroadcastTowns('pl');}
}
// Restore before region rendering so country visibility and disabled modes match the saved form.
const form=$('generator');
let storage=null;try{storage=localStorage;}catch{}
let memoryState='idle',clearing=false;
const updateMemoryStatus=()=>{
 $('form-memory-status').textContent=memoryState==='saved'?t('Ustawienia zapamiętane w tej przeglądarce.','Settings saved in this browser.'):memoryState==='failed'?t('Przeglądarka nie pozwala zapisać ustawień.','The browser could not save your settings.'):t('Ustawienia zapisują się automatycznie w tej przeglądarce.','Settings are saved automatically in this browser.');
 $('clear-form-memory').textContent=t('Wyczyść zapisane ustawienia','Clear saved settings');
};
const restored=loadSaved(storage);
if(restored){
 restoreFields(form,restored.fields);
 for(const country of ['uk','pl'])for(const row of validSavedCities(restored.cities?.[country],country))broadcastSelections[country].set(row[0],row);
 hotUI.restore(restored.hotspots,$('format').value);
 memoryState='saved';
}
function openSelectedRegionalAirports(){for(const d of document.querySelectorAll('.airport-regional'))if(d.querySelector('input:checked'))d.open=true;}
openSelectedRegionalAirports();format();region();updateMemoryStatus();
remember=()=>{
 if(clearing)return;
 const state={fields:collectFields(form),hotspots:hotUI.snapshot(),cities:Object.fromEntries(['uk','pl'].map(k=>[k,[...broadcastSelections[k].values()]]))};
 memoryState=saveSaved(storage,state)?'saved':'failed';updateMemoryStatus();
};
$('clear-form-memory').onclick=()=>{
 if(!window.confirm(t('Usunąć zapamiętane ustawienia i przywrócić domyślny formularz?','Clear remembered settings and restore the default form?')))return;
 if(!forgetSaved(storage)){memoryState='failed';updateMemoryStatus();return;}
 clearing=true;location.reload();
};
window.addEventListener('pagehide',remember);
for(const id of ['country','uk','pl-nearby','air-acc-uk','air-acc-pl','railway-regional-pl'])$(id).addEventListener('change',region);
for(const id of ['format'])$(id).addEventListener('change',format);
function invalid(){remember();epoch++;if(pending){pending=null;$('result').hidden=true;msg(['Formularz zmieniony. Kliknij „Wygeneruj Codeplug”.','The form has changed. Click “Generate Codeplug”.']);}}
$('generator').addEventListener('input',invalid);
$('generator').addEventListener('change',invalid);
for(const [key,[id,list]] of Object.entries(cityFields)){
 $(id).addEventListener('input',async()=>{
  const t=ascii($(id).value),dl=$(list);dl.replaceChildren();if(t.length<2)return;
  const rows=await townsFor(key);if(t!==ascii($(id).value))return;
  for(const [n] of rows.filter(x=>ascii(x[0]).startsWith(t)).slice(0,40)){const o=el('option');o.value=n;dl.append(o);}
 });
}
$('example').onclick=()=>{$('country').value='both';$('place').value='Doncaster';$('pl-nearby').checked=true;$('pl-place').value='Warszawa';$('pl-radius').value='100';$('uk').checked=true;$('airport-uk-choices').querySelector('[value=EGCN]').checked=true;$('airport-pl-choices').querySelector('[value=EPWA]').checked=true;$('radius').value='100';openSelectedRegionalAirports();region();invalid();$('place').focus();};
const selected=id=>[...$(id).querySelectorAll('input:checked:not(:disabled)')].map(x=>x.dataset.mode);
async function getPoint(key){
 const inPL=key==='pl',country=inPL?'Polsce':'UK',sample=inPL?'Warszawa':'Doncaster';
 const s=$(cityFields[key][0]).value.trim(),m=s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
 if(!s)throw error('Wpisz miejscowość w '+country+' lub współrzędne, np. '+sample+'.','Enter a '+(inPL?'Polish':'UK')+' town or coordinates, e.g. '+sample+'.');
 if(m){
  const lat=Number(m[1]),lon=Number(m[2]),ok=inPL?lat>=49&&lat<=54.9&&lon>=14.1&&lon<=24.2:lat>=49&&lat<=61&&lon>=-11&&lon<=3;
  if(ok)return {p:[lat,lon],n:lat+', '+lon};
  throw error('Współrzędne są poza zakresem dla '+(inPL?'Polski':'UK')+'.','The coordinates are outside the range for '+(inPL?'Poland':'the UK')+'.');
 }
 const rows=await townsFor(key);
 const name=ascii(s)==='warsaw'&&inPL?'warszawa':ascii(s);
 const hits=rows.filter(([n])=>ascii(n)===name);
 if(hits.length===1)return {p:[hits[0][1],hits[0][2]],n:hits[0][0]};
 throw rows.length?error('Wybierz miejscowość w '+country+' z listy podpowiedzi albo wpisz współrzędne.','Choose a '+(inPL?'Polish':'UK')+' town from the suggestions or enter coordinates.'):error('Baza miejscowości nie odpowiedziała. Możesz wpisać współrzędne.','The place-name database did not respond. You can enter coordinates instead.');
}
const selectedAirports=key=>[...$('airport-'+key+'-choices').querySelectorAll('input:checked')].map(e=>e.value);
async function input(){
 const geo=scope(),uk=geo.uk&&$('uk').checked,air=false,accUk=geo.uk&&$('air-acc-uk').checked,pl=geo.pl&&$('pl-nearby').checked,airPl=false,accPl=geo.pl&&$('air-acc-pl').checked;
 const airportsUk=geo.uk?selectedAirports('uk'):[],airportsPl=geo.pl?selectedAirports('pl'):[];
 const [loc,plLoc]=await Promise.all([uk||air||accUk?getPoint('uk'):{p:null,n:''},pl||airPl||accPl||geo.pl&&$('railway-regional-pl').checked?getPoint('pl'):{p:null,n:''}]);
 const format=$('format').value,call=$('call').value.trim().toUpperCase(),id=$('dmr').value.trim(),dmr=Number(id)||0;
 const m=selected('modes');
 if(call&&!/^[A-Z0-9]{3,8}$/.test(call))throw error('Znak: od 3 do 8 liter lub cyfr.','Callsign: enter 3 to 8 letters or digits.');
 if(id&&(!/^[1-9]\d{0,7}$/.test(id)||dmr>16777215))throw error('Wpisz poprawny DMR ID (1–16777215).','Enter a valid DMR ID (1–16777215).');
 if((uk||pl)&&!m.length)throw error('Zaznacz przynajmniej jeden tryb przemiennika.','Select at least one repeater mode.');
 const nr=(id,min,max)=>{const x=Number($(id).value);if(!$(id).value.trim()||!Number.isInteger(x)||x<min||x>max)throw error('Niepoprawna wartość: '+id,'Invalid value: '+id);return x;};
 const repeaterDefaults={};
 if(uk||pl){
  if(m.includes('DMR')){repeaterDefaults.dmrTg=nr('rpt-dmr-tg',1,16777214);repeaterDefaults.dmrSlot=nr('rpt-dmr-ts',1,2);}
  if(m.includes('YSF'))repeaterDefaults.ysfDgid=nr('rpt-ysf-dgid',0,99);
  if(m.includes('P25')){const raw=$('rpt-p25-nac').value.trim();if(!/^[0-9a-f]{1,3}$/i.test(raw)||[0xf7e,0xf7f].includes(parseInt(raw,16)))throw error('Niepoprawny P25 TX NAC.','Invalid P25 TX NAC.');repeaterDefaults.p25Nac=parseInt(raw,16);repeaterDefaults.p25Tg=nr('rpt-p25-tg',1,65535);}
  if(m.includes('NXDN')){repeaterDefaults.nxdnTg=nr('rpt-nxdn-tg',1,65535);repeaterDefaults.nxdnRan=nr('rpt-nxdn-ran',0,63);repeaterDefaults.nxdnRate=nr('rpt-nxdn-rate',4800,9600);}
  if(m.includes('M17'))repeaterDefaults.m17Can=nr('rpt-m17-can',0,15);
 }
 const {digital,analog}=hotUI.values(format,call,dmr);
 const broadcastCities=['uk','pl'].filter(k=>geo[k]).flatMap(k=>[...broadcastSelections[k].values()].map(([name,lat,lon])=>({country:k,name:broadcastName(name),point:[lat,lon]})));
 return {friendlyUKAcc:true,digitalRepeaterProfiles:true,repeaterDefaults,railwayPl:geo.pl&&$('railway-pl').checked,railwayRegionalPl:geo.pl&&$('railway-regional-pl').checked,includeM1HAXDM32:true,m1haxZones:[...document.querySelectorAll('input[data-m1hax]:checked:not(:disabled)')].map(e=>e.dataset.m1hax),includeBroadcastDM32:true,broadcastCities,airportsUk,airportsPl,digitalHotspots:digital,analogHotspots:analog,allstar:geo.uk&&$('allstar').checked,uk,air,airPl,accUk,accPl,loc:loc.n,point:loc.p,pl,plPoint:plLoc.p,plName:plLoc.n,plRadius:Number($('pl-radius').value),format,call,dmr,modes:m,radius:Number($('radius').value),pmr:$('pmr').checked,marine:geo.uk&&$('marine').checked,blr:geo.uk&&['tx','vhf','uhf','rx'].includes($('blr').value),blrTxVhf:geo.uk&&['tx','vhf'].includes($('blr').value),blrTxUhf:geo.uk&&['tx','uhf'].includes($('blr').value),fmpl:geo.pl&&$('fmpl').checked,sql:geo.pl&&$('sql').checked,fmlink:geo.pl&&$('fmlink').checked,fm261:geo.uk&&$('fm261').checked,ukwide:geo.uk&&$('ukwide').checked,hubnet:geo.uk&&$('hubnet').checked,brandmeister:geo.uk&&$('brandmeister').checked};
}
async function loadPolishAcc(){
 const f=$('pl-acc-file').files[0];
 if(!f)throw error('Sektory ACC Polski pominięto: dodaj własny plik GeoJSON.','Polish ACC sectors skipped: select your own GeoJSON file.');
 if(f.size>2e6)throw error('Plik sektorów ACC Polski przekracza 2 MB.','The Polish ACC sector file exceeds 2 MB.');
 try{return readSectorData(JSON.parse(await f.text()));}
 catch{throw error('Nieprawidłowy plik sektorów ACC Polski. Sprawdź format GeoJSON i pola name oraz rx (Hz).','Invalid Polish ACC sector file. Check the GeoJSON format and the name and rx (Hz) fields.');}
}
async function data(o){
 const get=k=>cache[k]??=(k==='uk'?loadUkRepeaters({signal:AbortSignal.timeout(14000)}):fetch('./'+k+'.json'+(k==='air'||k==='air-airport-pl'?'?v=airportpick1':k==='networks'?'?v=sections1':k==='pl'?'?v=repeatertx1':''),{signal:AbortSignal.timeout(12000)}).then(async r=>{if(!r.ok)throw Error(k);return r.json();})).catch(x=>{delete cache[k];throw x;});
 const selected=[['uk',o.uk],['pl',o.pl],['air',o.air||o.airportsUk.length],['air-airport-pl',o.airPl||o.airportsPl.length],['air-sector-uk',o.accUk],['air-sector-pl',o.accPl],['networks',o.uk||o.fmpl||o.sql||o.fmlink||o.fm261||o.ukwide||o.hubnet||o.allstar||o.brandmeister]], output=await Promise.allSettled(selected.map(([k,on])=>on?(k==='air-sector-pl'?loadPolishAcc():get(k)):null));
 const db={uk:[],pl:[],air:[],networks:{}},warnings=[];
 const namesEn={uk:'UK repeaters',pl:'Polish repeaters',air:'UK airports','air-airport-pl':'Polish airports','air-sector-uk':'UK ACC','air-sector-pl':'Polish ACC',networks:'radio networks'};
 const names={uk:'przemienniki UK',pl:'przemienniki PL',air:'lotniska UK','air-airport-pl':'lotniska PL','air-sector-uk':'ACC UK','air-sector-pl':'ACC PL',networks:'sieci radiowe'};
 for(let j=0;j<selected.length;j++){
  const [k,on]=selected[j],x=output[j];if(!on)continue;
  if(x.status==='rejected'){warnings.push(x.reason?.copy||['Brak danych: '+names[k]+' – tę część pominięto.','No data for '+namesEn[k]+'; this section was skipped.']);continue;}
  const v=x.value;db[k]=k==='uk'?v.rows.filter(r=>r.t==='rpt'||r.t==='gw'):k==='networks'?v.groups:v.rows;
  if(k==='uk'&&v.partial)warnings.push(['Brak części pasm RSGB: '+v.failedBands.join(', ')+'.','Some RSGB bands could not be loaded: '+v.failedBands.join(', ')+'.']);
  if(v.coverageNote)warnings.push(v.coverageNoteEn?[v.coverageNote,v.coverageNoteEn]:v.coverageNote);
  if(k!=='uk'&&v.date)warnings.push(['Stan '+names[k]+': '+v.date+'.',namesEn[k]+' dataset date: '+v.date+'.']);
 }
 if(o.broadcastCities?.length){
  try{
   const b=await (cache.broadcast??=fetch('../rt950pro/broadcast-data.json?v=2',{signal:AbortSignal.timeout(15000)}).then(async r=>{if(!r.ok)throw Error('broadcast');return r.json()}).catch(e=>{delete cache.broadcast;throw e;}));
   if(!Array.isArray(b.rows))throw Error('broadcast');db.broadcast=b.rows;
   if(o.broadcastCities.some(c=>c.country==='pl'))warnings.push(['Radiofonia PL: rezerwacje UKE nie gwarantują czynnej emisji.','PL broadcast: UKE reservations do not guarantee on-air status.']);
  }catch{warnings.push(['Nie pobrano bazy rozgłośni FM.','Could not load the FM broadcast database.']);}
 }
 return {db,warnings};
}
function appendStationControls(container,r,db){
 const url=typeof r.source==='string'&&r.source.startsWith('https://')?r.source:'';
 if(url){
  const a=el('a',r.ukRow?'ETCC ↗':t('Źródło ↗','Source ↗'));a.href=url;a.target='_blank';a.rel='noopener noreferrer';container.append(' · ',a);
 }
 const u=r.ukRow;
 if(!r.lock||r.m!=='FM'||!u||u.okDir||u.toneUnknown||!url.startsWith('https://ukrepeater.net/'))return;
 for(const [swap,label] of [[false,t('Potwierdź parę','Confirm pair')],[true,t('Zamień i potwierdź','Swap and confirm')]]){
  const b=el('button',label);b.type='button';b.className='small verify';
  b.onclick=()=>{
   const i=db.uk.findIndex(x=>x.n===u.n&&x.rx===u.rx&&x.tx===u.tx&&x.m===u.m&&x.site===u.site);
   if(i<0)return;
   const pair='RX '+fmText(swap?u.tx:u.rx)+' MHz / TX '+fmText(swap?u.rx:u.tx)+' MHz';
   if(!window.confirm(t('Czy '+pair+' jest zgodne z kartą ETCC dla '+u.n+'?','Does '+pair+' match the ETCC listing for '+u.n+'?')))return;
   db.uk[i]=confirmUkDirection(db.uk[i],{swap});render(true);
   msg(['Potwierdzono ustawienia '+u.n+'.','Confirmed settings for '+u.n+'.']);
  };
  container.append(' ',b);
 }
}
function render(rebuild=false){
 const keepOmittedOpen=$('omitted-channels')?.open??false;
 const {o,db,warnings}=pending;const q=rebuild||!pending.q?assemble(o,db):pending.q;pending.q=q;
 if(!q.rows.length&&!q.omitted.length){$('result').hidden=true;msg(warnings[0]||['Brak pasujących kanałów. Zmień zakres lub wybrane strefy.','No matching channels. Change the radius or selected zones.'],true);return;}
 $('result').hidden=false;
 const rxOnly=q.rows.filter(r=>r.lock).length;
 $('summary').replaceChildren(...[[t('Strefy','Zones'),q.banks.length],[t('Kanały łącznie','Total channels'),q.rows.length],[t('Kanały tylko do odbioru','Receive-only channels'),rxOnly]].map(([label,num])=>{
  const cell=el('div'); cell.append(el('dt',label),el('dd',String(num))); return cell;
 }));
 const places=[...(o.broadcastCities??[]).map(c=>c.name+' Radio'),o.loc?o.loc+' ('+o.radius+' km)':'',o.plName?o.plName+' ('+o.plRadius+' km)':''].filter(Boolean);
 $('result-places').textContent=places.join(' · '); $('result-places').hidden=!places.length;
 const excess=q.rows.length>channelLimit(q.format)||q.banks.length>68,notes=warnings.slice();
 const rxPlan=planRxGroups(q.rows);
 if(rxPlan.length)notes.push(t('DMR: '+rxPlan.length+' wspólnych list RX, '+rxPlan.reduce((n,g)=>n+g.ids.length,0)+' unikalnych grup rozmownych (maks. 32 TG na listę; TG 4000 poza listami).','DMR: '+rxPlan.length+' shared RX lists, '+rxPlan.reduce((n,g)=>n+g.ids.length,0)+' unique conversation groups (max. 32 TGs per list; TG 4000 excluded).'));
 for(const city of q.missingBroadcastCities??[])notes.push(t('Brak dopasowanych stacji FM: '+city+'.','No matched FM stations: '+city+'.'));
 for(const code of q.missingAirports??[])notes.push(t('Brak kanałów w bazie dla '+code+'.','No channels in the database for '+code+'.'));
 if(q.rows.some(r=>r.icao==='EGCN'))notes.push(t('Doncaster Sheffield: kanały z archiwum AIP, aktualna emisja niepotwierdzona.','Doncaster Sheffield: archived AIP channels; current transmissions are not confirmed.'));
 for(const [on,zone,label,en] of [[o.air,'Airports UK','lotniska UK','UK airports'],[o.airPl,'Lotniska','lotniska PL','Polish airports'],[o.accUk,'UK ACC','sektory ACC UK','UK ACC sectors'],[o.accPl,'PL ACC','sektory ACC PL','Polish ACC sectors']]){
  if(on&&(zone!=='PL ACC'||db['air-sector-pl']?.length)&&!q.rows.some(r=>r.group===zone))notes.push(t('Brak dopasowań w promieniu: '+label+'.','No matches within the radius: '+en+'.'));
 }
 for(const [country,on] of [['UK',o.uk],['PL',o.pl]])if(on)for(const m of o.modes){
  const count=q.rows.filter(r=>r.group===country+' '+m).length;
  if(!count)notes.push(t('Brak kanałów '+country+' '+m+' w wybranym promieniu lub danych dostępu.','No '+country+' '+m+' channels within radius or access data.'));
 }
 if(q.rows.some(r=>r.note?.includes('Profil startowy')))notes.push(t('Cyfrowe profile startowe: częstotliwości z rejestru; DG-ID, RPT, TG/TS, NAC, RAN, CAN wymagają sprawdzenia z konfiguracją stacji.','Digital starting profiles: registered frequencies; verify DG-ID, routing, TG/TS, NAC, RAN and CAN against the station settings.'));
 if(q.rows.some(r=>r.m==='DMR')&&!o.dmr)notes.push(t('Uzupełnij własny DMR ID w radiu przed nadawaniem.','Set your own DMR ID in the radio before transmitting.'));
 if(q.rows.some(r=>['YSF','D-STAR','M17'].includes(r.m))&&!o.call)notes.push(t('Uzupełnij własny znak w radiu przed nadawaniem.','Set your own callsign in the radio before transmitting.'));
 if(excess)notes.push(t('Za dużo kanałów lub stref na BIN; zmniejsz promień, liczbę miast lub wybierz mniej trybów. CSV pozostaje dostępny.','Too many channels or zones for BIN export. Reduce the radius, number of cities or select fewer modes. CSV remains available.'));
 if(Object.keys(q.skip).length)notes.push(t('Tryby pominięte w tym formacie: ','Modes skipped in this format: ')+Object.entries(q.skip).map(([m,n])=>m+' ('+n+')').join(', ')+'.');
 if(q.rows.some(r=>r.ukRow&&r.m==='FM'&&r.lock))notes.push(t('W tabeli są powody pozostałych blokad FM. Porównaj te wpisy z kartami ETCC.','The table explains the remaining FM transmit locks. Compare those entries with their ETCC station records.'));
 $('notices').textContent=notes.map(phrase).join(' ');$('notices').hidden=!notes.length;$('getbin').disabled=excess||!q.rows.length;$('getcsv').disabled=!q.rows.length;
 if(q.omitted.length){
  const details=el('details'),summary=el('summary',t('Pominięte kanały bez gotowego TX: ','Channels omitted without usable TX: ')+q.omitted.length);details.id='omitted-channels';details.open=keepOmittedOpen;details.append(summary);
  const list=el('ul');for(const r of q.omitted){const fallback=t('Brak gotowej konfiguracji TX','No usable TX configuration');const reason=r.note?(r.note.includes(' / ')?r.note.split(' / ')[t(0,1)]:r.note):fallback;const item=el('li',r.group+' · '+r.n+' · '+reason);appendStationControls(item,r,db);list.append(item);} details.append(list);$('notices').append(details);$('notices').hidden=false;
 }
 $('banks').replaceChildren(...q.banks.map(z=>{
  const row=el('li'); const n=z.rows.length;
  const unit=n===1?t('kanał','channel'):n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?t('kanały','channels'):t('kanałów','channels');
  row.append(el('strong',z.name),el('small',n+' '+unit));return row;
 }));
 const body=document.createDocumentFragment();
 for(const r of q.rows){
  const row=el('tr');
  for(const cell of [r.bank,r.name,r.m,fmText(r.rx),r.lock?'RX-only'+(r.referenceTx?t(' · para ',' · pair ')+fmText(r.referenceTx):''):fmText(r.tx),[r.loc,r.km==null?'':(r.ukRow?.approx?'~':'')+r.km.toFixed(1)+' km',r.aip?'AIP '+r.aip:'',r.hotGroup||r.knownDmr?'TG '+r.tg+' · CC '+r.cc+' · TS'+r.slot:(r.hotParams||r.digitalParams)?([r.tg?'TG '+r.tg:'',r.unitId?'Unit ID '+r.unitId:'',...Object.entries(r.hotParams||r.digitalParams).map(([k,v])=>k+' '+v)].filter(Boolean).join(' · ')):'',r.needsMonitor?t('Tylko odbiór: włącz Digital Monitor','Receive only: enable Digital Monitor'):r.note].filter(Boolean).join(' · ')])row.append(el('td',cell));
  appendStationControls(row.lastElementChild,r,db);
  body.append(row);
 }
 $('table').replaceChildren(body);decorateCountryUI();
}
$('generator').onsubmit=async e=>{
 e.preventDefault();remember();const n=++epoch; pending=null;$('result').hidden=true;msg(['Pobieram wybrane dane…','Fetching the selected data…']);
 try{const o=await input(),ans=await data(o);if(n!==epoch)return;pending={o,...ans};msg('');render();if(!$('result').hidden)$('title-result').focus();}catch(x){if(n===epoch)msg(x.copy||['Nie udało się utworzyć podglądu. Spróbuj ponownie.','Could not generate the preview. Please try again.'],true);}
};
function save(n,data,mime){const u=URL.createObjectURL(new Blob([data],{type:mime})),a=el('a');a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);}
$('getcsv').onclick=()=>{const q=pending?.q;if(q?.rows.length)save((q.call||'DM32UV')+t('-kanaly.csv','-channels.csv'),asCSV(q),'text/csv;charset=utf-8');};
$('getbin').onclick=async()=>{
 const q=pending?.q;if(!q)return;$('getbin').disabled=true;
 try{const b=await asBIN(q);if(pending?.q!==q)return;save((q.call||'DM32UV')+'-'+(isCapsule(q.format)?'CapsulePlus':'RadioFoundry')+'-TX-'+new Date().toISOString().replace(/[:.]/g,'-')+'.bin',b,'application/octet-stream');msg(['BIN sprawdzony po ponownym odczycie i gotowy do pobrania.','The BIN was read back, validated and is ready to download.']);}
 catch(e){msg(e.message==='RFKV_CONTINUATION'?['Ustawienia cyfrowe przekraczają zgodny sektor RFKV 4 KB. Zmniejsz liczbę kanałów cyfrowych lub promień; CSV jest dostępny. Nie wygenerowano niezgodnego BIN.','Digital settings exceed the compatible 4 KB RFKV sector. Reduce digital channels or radius; CSV remains available. No incompatible BIN was generated.']:e.message==='SETTINGS_CAPACITY'?['Za dużo ustawień cyfrowych. Zmniejsz promień lub odznacz część trybów. CSV jest dostępny.','Too many digital settings. Reduce the radius or deselect some modes. CSV remains available.']:['BIN nie przeszedł walidacji. Nie zapisano pliku; CSV jest dostępny.','BIN validation failed. No file was saved; CSV remains available.'],true);}
 finally{if(pending?.q===q)$('getbin').disabled=false;}
};


languageControls(()=>{format();for(const k of ['uk','pl'])if(broadcastTowns[k])renderBroadcast(k);if(pending)render();refreshStatus();updateMemoryStatus();decorateCountryUI();});


