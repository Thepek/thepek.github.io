import {decorateCountryUI} from './country-flags.mjs?v=1';
import { t, languageControls } from './i18n.mjs?v=airpick2';
import {readSectorData} from './local-acc.mjs';
import {assemble,asBIN,asCSV,fmText,parseHotspotGroups,MAX_HOTSPOT_GROUPS} from './engine.mjs?v=m1hax1';
import {loadUkRepeaters,confirmUkDirection} from './uk-live.mjs?v=txpolicy1';
const $=x=>document.getElementById(x);
const modes=['FM','DMR','YSF','D-STAR','P25','NXDN','M17'];
let pending=null,epoch=0;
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
for(const id of ['modes','hmodes'])for(const m of (id==='hmodes'?modes.filter(m=>m!=='FM'):modes)){const i=el('input'),l=el('label');i.type='checkbox';i.checked=true;i.dataset.mode=m;l.append(i,m);$(id).append(l);}
function format(){
 const cap=$('format').value==='cap';
 for(const i of document.querySelectorAll('[data-mode]'))i.disabled=!cap&&['D-STAR','M17'].includes(i.dataset.mode);
 $('firmware-help').textContent=cap?t('Wspólny profil generatora dla Capsule, Capsule+ i Lyra (DM-32UV), także dla D-STAR i M17. Użyj edytora swojego firmware’u.','Shared DM-32UV profile for Capsule, Capsule+ and Lyra, including D-STAR and M17. Use the editor for your own firmware.'):t('RadioFoundry: FM, DMR, YSF, P25 i NXDN. D-STAR oraz M17 są dostępne w profilu Capsule / Capsule+ / Lyra.','RadioFoundry: FM, DMR, YSF, P25 and NXDN. D-STAR and M17 are available in the Capsule / Capsule+ / Lyra profile.');
 $('hs-fields').hidden=!$('hs').checked;
 $('hot-dmr-options').hidden=!$('hmodes').querySelector('[data-mode="DMR"]').checked;
 $('hs-fm-fields').hidden=!$('hs-fm').checked;
}
format();
$('hmodes').addEventListener('change',format);
$('tg-preset').onclick=()=>{
 const box=$('tg'),preset=[[260,'Polska'],[235,'UK'],[91,'Worldwide']];
 let existing;
 try{existing=new Set(box.value.trim()?parseHotspotGroups(box.value).map(g=>g.id):[]);}
 catch{msg(['Popraw listę Talk Groups przed dodaniem zestawu.','Fix the talkgroup list before adding the preset.'],true);return;}
 const add=preset.filter(([id])=>!existing.has(id));
 if(existing.size+add.length>MAX_HOTSPOT_GROUPS){msg(['Limit listy Talk Groups: '+MAX_HOTSPOT_GROUPS+'.','Talkgroup list limit: '+MAX_HOTSPOT_GROUPS+'.'],true);return;}
 if(add.length){box.value=[box.value.trim(),...add.map(([id,n])=>id+' '+n)].filter(Boolean).join('\n');invalid();}
 box.focus();
};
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
 $('pl-place-options').hidden=!($('pl-nearby').checked||$('air-acc-pl').checked);
 if(enabled.uk){townsFor('uk');loadBroadcastTowns('uk');}
 if(enabled.pl){townsFor('pl');loadBroadcastTowns('pl');}
}
region();
for(const id of ['country','uk','pl-nearby','air-acc-uk','air-acc-pl'])$(id).addEventListener('change',region);
for(const id of ['hs','hs-fm','format'])$(id).addEventListener('change',format);
function invalid(){epoch++;if(pending){pending=null;$('result').hidden=true;msg(['Formularz zmieniony. Kliknij „Wygeneruj Codeplug”.','The form has changed. Click “Generate Codeplug”.']);}}
$('generator').addEventListener('input',invalid);
for(const [key,[id,list]] of Object.entries(cityFields)){
 $(id).addEventListener('input',async()=>{
  const t=ascii($(id).value),dl=$(list);dl.replaceChildren();if(t.length<2)return;
  const rows=await townsFor(key);if(t!==ascii($(id).value))return;
  for(const [n] of rows.filter(x=>ascii(x[0]).startsWith(t)).slice(0,40)){const o=el('option');o.value=n;dl.append(o);}
 });
}
$('example').onclick=()=>{$('country').value='both';$('place').value='Doncaster';$('pl-nearby').checked=true;$('pl-place').value='Warszawa';$('pl-radius').value='100';$('uk').checked=true;$('airport-uk-choices').querySelector('[value=EGCN]').checked=true;$('airport-pl-choices').querySelector('[value=EPWA]').checked=true;$('radius').value='100';region();invalid();$('place').focus();};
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
const hotspotHz=s=>{
 const r=s.trim().replace(',','.'), hz=Math.round(Number(r)*1e6);
 return /^\d{3}(\.\d{1,6})?$/.test(r)&&((hz>=144e6&&hz<=146e6)||(hz>=430e6&&hz<=440e6))?hz:0;
};
const ctcss=new Set('67.0 69.3 71.9 74.4 77.0 79.7 82.5 85.4 88.5 91.5 94.8 97.4 100.0 103.5 107.2 110.9 114.8 118.8 123.0 127.3 131.8 136.5 141.3 146.2 151.4 156.7 159.8 162.2 165.5 167.9 171.3 173.8 177.3 179.9 183.5 186.2 189.9 192.8 196.6 199.5 203.5 206.5 210.7 218.1 225.7 229.1 233.6 241.8 250.3 254.1'.split(' '));
const selectedAirports=key=>[...$('airport-'+key+'-choices').querySelectorAll('input:checked')].map(e=>e.value);
async function input(){
 const geo=scope(),uk=geo.uk&&$('uk').checked,air=false,accUk=geo.uk&&$('air-acc-uk').checked,pl=geo.pl&&$('pl-nearby').checked,airPl=false,accPl=geo.pl&&$('air-acc-pl').checked;
 const airportsUk=geo.uk?selectedAirports('uk'):[],airportsPl=geo.pl?selectedAirports('pl'):[];
 const [loc,plLoc]=await Promise.all([uk||air||accUk?getPoint('uk'):{p:null,n:''},pl||airPl||accPl?getPoint('pl'):{p:null,n:''}]);
 const format=$('format').value,call=$('call').value.trim().toUpperCase(),id=$('dmr').value.trim(),dmr=Number(id)||0;
 const hs=$('hs').checked,hsTx=$('hstx').checked,freq=hotspotHz($('freq').value),cc=Number($('cc').value),slot=Number($('slot').value),m=selected('modes'),h=selected('hmodes');
 if(call&&!/^[A-Z0-9]{3,8}$/.test(call))throw error('Znak: od 3 do 8 liter lub cyfr.','Callsign: enter 3 to 8 letters or digits.');
 if(id&&(!/^[1-9]\d{0,7}$/.test(id)||dmr>16777215))throw error('Wpisz poprawny DMR ID (1–16777215).','Enter a valid DMR ID (1–16777215).');
 if((uk||pl)&&!m.length)throw error('Zaznacz przynajmniej jeden tryb przemiennika.','Select at least one repeater mode.');
 let hotGroups=[];
 if(hs){
  if(!freq)throw error('Częstotliwość hotspota: 144–146 lub 430–440 MHz.','Hotspot frequency: 144–146 or 430–440 MHz.');
  if(h.includes('DMR')&&!/^[1-9]\d{6}$/.test(id))throw error('Dla hotspota DMR wpisz własny 7-cyfrowy DMR ID w sekcji 01.','For a DMR hotspot, enter your own seven-digit DMR ID in section 01.');
  if(!h.length)throw error('Zaznacz co najmniej jeden tryb hotspota.','Select at least one hotspot mode.');
  if(hsTx&&h.includes('YSF')&&!call)throw error('Dla nadawania YSF wpisz znak wywoławczy.','Enter a callsign to transmit in YSF.');
  if(h.includes('DMR')){
   if(!$('cc').value||!Number.isInteger(cc)||cc<0||cc>15||![1,2].includes(slot))throw error('Wpisz Colour Code 0–15 i wybierz Time Slot 1 lub 2.','Enter Colour Code 0–15 and choose Time Slot 1 or 2.');
   try{hotGroups=parseHotspotGroups($('tg').value);}
   catch(x){
    if(x.message==='TOO_MANY_TALKGROUPS')throw error('Maksymalnie '+MAX_HOTSPOT_GROUPS+' różnych grup DMR.', 'Choose up to '+MAX_HOTSPOT_GROUPS+' different DMR talkgroups.');
    throw error('Wpisz co najmniej jeden poprawny numer Talk Group (1–16777214, bez All Call). Przykład: 260 Polska.','Enter at least one valid talkgroup number (1–16777214, excluding All Call). Example: 260 Poland.');
   }
  }
 }
 const hsFm=$('hs-fm').checked,fmFreq=hotspotHz($('fm-freq').value),rawTone=$('fm-tone').value.trim().replace(',','.'),fmTone=rawTone?Number(rawTone).toFixed(1):'',fmTx=$('fm-tx').checked;
 if(hsFm&&!fmFreq)throw error('Hotspot analogowy: podaj częstotliwość 144–146 lub 430–440 MHz.','Analogue hotspot: enter a frequency in 144–146 or 430–440 MHz.');
 if(hsFm&&rawTone&&(!/^\d{2,3}(\.\d)?$/.test(rawTone)||!ctcss.has(fmTone)))throw error('Hotspot analogowy: podaj poprawny ton CTCSS, np. 77,0 Hz.','Analogue hotspot: enter a valid CTCSS tone, e.g. 77.0 Hz.');
 const broadcastCities=['uk','pl'].filter(k=>geo[k]).flatMap(k=>[...broadcastSelections[k].values()].map(([name,lat,lon])=>({country:k,name:broadcastName(name),point:[lat,lon]})));
 return {includeM1HAXDM32:true,m1haxZones:[...document.querySelectorAll('input[data-m1hax]:checked:not(:disabled)')].map(e=>e.dataset.m1hax),includeBroadcastDM32:true,broadcastCities,airportsUk,airportsPl,hsFm,fmFreq,fmTone,fmTx,allstar:geo.uk&&$('allstar').checked,uk,air,airPl,accUk,accPl,loc:loc.n,point:loc.p,pl,plPoint:plLoc.p,plName:plLoc.n,plRadius:Number($('pl-radius').value),format,call,dmr,hs,hsTx,freq,cc,slot,hotGroups,modes:m,hModes:h,radius:Number($('radius').value),pmr:$('pmr').checked,marine:geo.uk&&$('marine').checked,blr:geo.uk&&['tx','vhf','uhf','rx'].includes($('blr').value),blrTxVhf:geo.uk&&['tx','vhf'].includes($('blr').value),blrTxUhf:geo.uk&&['tx','uhf'].includes($('blr').value),fmpl:geo.pl&&$('fmpl').checked,sql:geo.pl&&$('sql').checked,fmlink:geo.pl&&$('fmlink').checked,fm261:geo.uk&&$('fm261').checked,ukwide:geo.uk&&$('ukwide').checked,hubnet:geo.uk&&$('hubnet').checked,brandmeister:geo.uk&&$('brandmeister').checked};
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
  const v=x.value;db[k]=k==='uk'?v.rows.filter(r=>r.t==='rpt'):k==='networks'?v.groups:v.rows;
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
 const excess=q.rows.length>1024||q.banks.length>68,notes=warnings.slice();
 for(const city of q.missingBroadcastCities??[])notes.push(t('Brak dopasowanych stacji FM: '+city+'.','No matched FM stations: '+city+'.'));
 for(const code of q.missingAirports??[])notes.push(t('Brak kanałów w bazie dla '+code+'.','No channels in the database for '+code+'.'));
 if(q.rows.some(r=>r.icao==='EGCN'))notes.push(t('Doncaster Sheffield: kanały z archiwum AIP, aktualna emisja niepotwierdzona.','Doncaster Sheffield: archived AIP channels; current transmissions are not confirmed.'));
 for(const [on,zone,label,en] of [[o.air,'Airports UK','lotniska UK','UK airports'],[o.airPl,'Lotniska','lotniska PL','Polish airports'],[o.accUk,'UK ACC','sektory ACC UK','UK ACC sectors'],[o.accPl,'PL ACC','sektory ACC PL','Polish ACC sectors']]){
  if(on&&(zone!=='PL ACC'||db['air-sector-pl']?.length)&&!q.rows.some(r=>r.group===zone))notes.push(t('Brak dopasowań w promieniu: '+label+'.','No matches within the radius: '+en+'.'));
 }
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
  for(const cell of [r.bank,r.name,r.m,fmText(r.rx),r.lock?'RX-only'+(r.referenceTx?t(' · para ',' · pair ')+fmText(r.referenceTx):''):fmText(r.tx),[r.loc,r.km==null?'':(r.ukRow?.approx?'~':'')+r.km.toFixed(1)+' km',r.aip?'AIP '+r.aip:'',r.hotGroup||r.knownDmr?'TG '+r.tg+' · CC '+r.cc+' · TS'+r.slot:'',r.needsMonitor?t('Tylko odbiór: włącz Digital Monitor','Receive only: enable Digital Monitor'):r.note].filter(Boolean).join(' · ')])row.append(el('td',cell));
  appendStationControls(row.lastElementChild,r,db);
  body.append(row);
 }
 $('table').replaceChildren(body);decorateCountryUI();
}
$('generator').onsubmit=async e=>{
 e.preventDefault();const n=++epoch; pending=null;$('result').hidden=true;msg(['Pobieram wybrane dane…','Fetching the selected data…']);
 try{const o=await input(),ans=await data(o);if(n!==epoch)return;pending={o,...ans};msg('');render();if(!$('result').hidden)$('title-result').focus();}catch(x){if(n===epoch)msg(x.copy||['Nie udało się utworzyć podglądu. Spróbuj ponownie.','Could not generate the preview. Please try again.'],true);}
};
function save(n,data,mime){const u=URL.createObjectURL(new Blob([data],{type:mime})),a=el('a');a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);}
$('getcsv').onclick=()=>{const q=pending?.q;if(q?.rows.length)save((q.call||'DM32UV')+t('-kanaly.csv','-channels.csv'),asCSV(q),'text/csv;charset=utf-8');};
$('getbin').onclick=async()=>{
 const q=pending?.q;if(!q)return;$('getbin').disabled=true;
 try{const b=await asBIN(q);if(pending?.q!==q)return;save((q.call||'DM32UV')+'-'+(q.format==='cap'?'CapsulePlus':'RadioFoundry')+'-TX-'+new Date().toISOString().replace(/[:.]/g,'-')+'.bin',b,'application/octet-stream');msg(['BIN sprawdzony po ponownym odczycie i gotowy do pobrania.','The BIN was read back, validated and is ready to download.']);}
 catch(e){msg(e.message==='SETTINGS_CAPACITY'?['Za dużo ustawień cyfrowych. Zmniejsz promień lub odznacz część trybów. CSV jest dostępny.','Too many digital settings. Reduce the radius or deselect some modes. CSV remains available.']:['BIN nie przeszedł walidacji. Nie zapisano pliku; CSV jest dostępny.','BIN validation failed. No file was saved; CSV remains available.'],true);}
 finally{if(pending?.q===q)$('getbin').disabled=false;}
};


languageControls(()=>{format();for(const k of ['uk','pl'])if(broadcastTowns[k])renderBroadcast(k);if(pending)render();refreshStatus();decorateCountryUI();});
