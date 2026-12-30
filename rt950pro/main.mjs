import {decorateCountryUI} from '../codeplug/country-flags.mjs?v=1';
import {packs,selectedPacks} from './m1hax-data.mjs?v=1';
import {assemble} from '../codeplug/engine.mjs?v=railway2';
import {loadUkRepeaters} from '../codeplug/uk-live.mjs?v=txpolicy1';
import {readSectorData} from '../codeplug/local-acc.mjs';
import {plan,csv,TX_TONES} from './ferrite.mjs?v=6';
import {readBase,nativeCodeplug,MAX_BASE} from './native.mjs?v=4';
import {cbRows,broadcastRows} from './hf-broadcast.mjs?v=3';
import {marineRows,hotspotRows,orderRows,airportCodes,nameAmateurRows} from './modules.mjs?v=4';
import {friendlyAccRows} from "./acc-names.mjs?v=1";
const $=id=>document.getElementById(id);
const dict={lead:'FM repeaters, radio networks and airband scanning in one place. Select channels and download one .ferrite file with zones already set up.',how:'How to use the generator',how1:'Choose your countries, towns and radii. You can also choose specific airports outside those radii.',how2:'Select zones, generate the list and review RX, TX and access tones.',how3:'Back up in Ferrite Console, open the downloaded .ferrite file with Open…, review the zones, then write it to the radio.',manual:'Ferrite manual ↗',location:'Country and location',country:'Frequency country',ukOnly:'UK only',plOnly:'Poland only',both:'Poland and UK',uk:'United Kingdom',pl:'Poland',place:'Town or coordinates',radius:'Radius',rpt:'FM repeaters and gateways',air:'Airports within the radius',acc:'Area control (ACC)',accPl:'Area control (ACC) from your own GeoJSON',geo:'GeoJSON file · up to 2 MB',airportPick:'Choose airports nationwide',airHint:'Airband is always receive-only. Airport channel names start with the IATA code where available.',networks:'FM networks',netHint:'Networks are separate zones and are not limited by radius.',extras:'Hotspot and fixed zones',hot:'Analogue hotspot',freq:'Frequency [MHz]',tone:'TX CTCSS tone [Hz] (optional)',txHint:'A codeplug does not authorise transmission. Check the settings and the suitability of your radio before writing.',go:'Generate Codeplug',result:'Export ready',csv:'Download all channels as CSV',merge:'To keep zones, import the files below one by one, choosing to add a new zone. The combined CSV is for review or importing into existing zones with matching names.',preview:'Show channels and RX/TX settings',bank:'Zone',channel:'Channel',setting:'Mode / tone',sources:'Sources and coverage',sourceNote:'Data shared with DM-32UV CodeplugFoundry. Missing or ambiguous values are reported, not guessed. Polish ACC sectors are not bundled.'};
Object.assign(dict,{native:'Download .ferrite codeplug',console:'Open Ferrite Console ↗',nativeHint:'In Ferrite Console, choose Open… and open this one file. Zones and channels are already arranged. Writing it to the radio replaces its channel and zone table, so make a backup first.',base:'Keep settings and other data from a Ferrite backup (optional)',baseFile:'Choose a .ferrite file saved in Ferrite Console',baseHint:'Your backup never leaves the browser. Foundry replaces the channels and zones and preserves other saved parts, such as Radio Settings, APRS, contacts and scan presets. Without a backup, the file contains only channels and zones.',csvOptional:'CSV (optional export)'});
Object.assign(dict,{broadcast:'FM broadcast (WFM) within the radius',cbHint:'CB: three independent zones, narrow-band FM. Actual transmission depends on the device and its region settings. Broadcast WFM is receive-only.',ukeNotice:'Source: UKE, FM reservations dated 13 December 2026, retrieved 29 December 2026. Filtered by validity; coordinates transformed to WGS84.',broadcastSource:'Broadcast: straight-line distance to the transmitter, not a reception guarantee. UK data lists on-air transmitters; Polish reservations may include stations not yet on air.'});
Object.assign(dict,{location:'Country, location and radius',rptTitle:'FM repeaters and analogue gateways',rpt:'Add FM repeaters and gateways',rptHint:'Search within the radius selected in module 01.',netHint:'Each selected network is a separate nationwide zone, independent of the radius.',cbTitle:'CB Radio',cbHint:'Each system is a separate 40-channel zone. Actual transmission depends on the device and region settings.',marineTitle:'Marine',marineAdd:'Add marine VHF channels',marineHint:'One zone with channel descriptions. Data, coast broadcasts and unconfirmed voice transmission remain RX only. UK M1/M2 also included for UK.',pmrTitle:'PMR446',pmrAdd:'Add 16 PMR446 channels',lightTitle:'UK Simple Light',lightAdd:'Add UK Simple Light channels',lightHint:'UK channels in a separate zone. Bands outside the transmitter coverage are receive-only.',hotTitle:'Analogue hotspots',hot:'Add hotspot zone',hotAdd:'+ Add another hotspot',hotHint:'Each row is one channel in the HOTSPOT FM zone. Name, frequency and optional CTCSS.',accTitle:'Area control (ACC)',accHint:'Uses the radius selected in module 01. Receive-only.',airTitle:'Airports',airHint:'Choose major airports nationwide, independent of radius. Channel names: IATA code and function, e.g. MAN TWR, LBA APP. Receive-only.',loadingAir:'Loading airports…',broadcastTitle:'FM broadcast (WFM)',broadcast:'Add stations within the radius',broadcastHint:'Commercial and public stations within the radius selected in module 01. Receive-only.',description:'Description'});
Object.assign(dict,{broadcastTitle:'FM Radio Stations',broadcastSearch:'Find a city',loadingCities:'Loading cities…',broadcastChoose:'Select as many cities as you like. Search also finds smaller towns. Each city creates a separate zone, e.g. London Radio or Cambridge Radio. Repeated entries for the same station and frequency are removed within each city.',broadcastHint:'Independent of the radius in module 01. Reception is estimated using transmitter power, aerial height and, in the UK, directional patterns. This is a list of potentially receivable stations, not a guarantee. WFM, receive-only. Each city with more than 256 channels will be split into banks; long city names are shortened to fit the radio.',broadcastSource:'Broadcast: coverage screening uses coordinates, ERP, aerial height and available UK directional patterns. Approximate model without terrain or interference maps; no reception guarantee. UK data lists on-air transmitters; Polish reservations may include stations not yet on air.'});
Object.assign(dict,{"rptTitle":"Amateur repeaters and simplex gateways","rpt":"Add repeaters and amateur simplex gateways","networks":"Amateur FM networks","hotTitle":"FM Hotspot","legalTitle":"Legal notice","marineLegal":"Transmitting without the required maritime station licence and operator qualifications is unlawful. Use equipment approved for the service and comply with your licence conditions.","pmrLegal":"PMR446 is licence-exempt only when using compliant handheld equipment with an integral antenna and no more than 0.5 W ERP. The RT‑950 PRO with a detachable antenna does not meet that condition; the codeplug does not authorise transmission.","lightLegal":"Transmitting on UK Simple Light channels requires a valid Ofcom Simple UK Light licence or authorisation from its holder. The licence's technical parameters and conditions must be followed."});
Object.assign(dict,{rptHint:"Search within the radius selected in module 01. Channel names: callsign + town; long names are shortened to fit the radio.",netHint:"Each selected network is a separate nationwide zone, independent of the radius. Channels use callsign + town."});
Object.assign(dict,{callsignTitle:'Enter your callsign',callsignLabel:'Callsign (optional)',callsignHint:'The callsign is used only in downloaded filenames. It does not change the radio settings.',fileExample:'Example filename:'});
Object.assign(dict,{accNaming:'UK ACC channel names use readable sector or geographic labels. Sub-volumes sharing the same sector and frequency are combined for scanning; official NATS identifiers and levels remain in the preview.',accHint:'Uses the radius selected in module 01. Receive-only.'});
const originals=new Map([...document.querySelectorAll('[data-i]')].map(e=>[e,e.textContent]));
const pair=(a,b)=>[a,b];
const t=(a,b)=>lang==='pl'?a:b;
let lang='pl', epoch=0, report=null, status=null, base=null, baseRev=0, baseState='empty';
try{if(localStorage.getItem('rt950pro-language')==='en')lang='en'}catch{}
const fileToken=s=>String(s??'').trim().toUpperCase().replace(/[\s/]+/g,'-').replace(/[^A-Z0-9-]/g,'').replace(/-+/g,'-').replace(/^-+|-+$/g,'');
const fileStem=()=>[fileToken($('user-callsign').value),'RT950PRO',new Date().toISOString().slice(0,10)].filter(Boolean).join('-');
const updateFilename=()=>{$('filename-preview').textContent=fileStem()+'.ferrite';};
$('user-callsign').addEventListener('input',updateFilename);updateFilename();
const add=(tag,txt='')=>Object.assign(document.createElement(tag),{textContent:txt});
const clean=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').trim();
const cache=new Map();
const networkIds={uk:{fm261:'FM261 SVXLINK',ukwide:'UK WIDE SVXLINK',hubnet:'HUBNet',allstar:'ALL-STAR'},pl:{fmpl:'FM Poland SVXLINK',sql:'SQ Link SVXLINK',fmlink:'FM Link'}};
const checked=id=>$(id).checked;
const scope=k=>$('country').value===k||$('country').value==='both';
const nameFor=(k)=>k==='uk'?t('UK','UK'):t('Polska','Poland');
const showStatus=(m='',bad=false)=>{status=[m,bad];$('status').textContent=Array.isArray(m)?t(...m):m;$('status').classList.toggle('error',bad);};
const fmtMHz=x=>(x/1e6).toFixed(6).replace(/0$/,'');
const fail=(a,b)=>Object.assign(Error(a),{labels:pair(a,b)});
const data=k=>{
 if(!cache.has(k)){
  const job= k==='uk-live'? loadUkRepeaters({signal:AbortSignal.timeout(13000)}):
    fetch('../codeplug/'+k+'.json',{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error(k);return r.json();});
  cache.set(k,job.catch(e=>{cache.delete(k);throw e;}));
 }
 return cache.get(k);
};
function label(parent,id,title,value=''){
 const l=add('label'),i=add('input'); l.className='check';i.id=id;i.type='checkbox';i.value=value;l.append(i,add('span',title));parent.append(l);
}
for(const p of packs){
 const box=$('m1hax-'+p.category), l=add('label'), i=add('input'), span=add('span',p.pl+' · '+p.rows.length);
 l.className='check';i.type='checkbox';i.id='m1hax-'+p.id;
 span.dataset.pl=p.pl+' · '+p.rows.length;span.dataset.en=p.en+' · '+p.rows.length;
 l.append(i,span);box.append(l);
}
for(const k of ['uk','pl']){
 for(const [id,title] of Object.entries(networkIds[k]))label($(k+'-choices'),id,title);
 for(const n of [5,25,50,100,150]){const o=add('option',n+' km');o.value=n;o.selected=n===100;$(k+'-radius').append(o);}
 $(k+'-town').addEventListener('input',async()=>{
  const q=clean($(k+'-town').value),list=$(k+'-towns');list.replaceChildren();if(q.length<2)return;
  try{const places=await data(k+'-towns');if(q!==clean($(k+'-town').value))return;for(const [n] of places.filter(([n])=>clean(n).startsWith(q)).slice(0,35)){const o=add('option');o.value=n;list.append(o);}}catch{}
 });
}
async function loadAirports(k){
 const out=$(k+'-air-list');
 if(out.dataset.ready||out.dataset.loading||!scope(k))return;
 out.dataset.loading='1';out.textContent=t('Ładowanie listy…','Loading airports…');
 try{
  const source=await data(k==='uk'?'air':'air-airport-pl'), airports=new Map();
  for(const r of source.rows){if(r.icao&&airportCodes[k][r.icao]&&!airports.has(r.icao))airports.set(r.icao,r);}
  out.replaceChildren();
  for(const [icao,r] of [...airports].sort((a,b)=>(a[1].loc||a[0]).localeCompare(b[1].loc||b[0])))label(out,'pick-'+icao,(r.loc||icao)+' · '+airportCodes[k][icao]+(r.archive?' · archive':''),icao);
  out.dataset.ready='1';
 }catch{
  out.textContent=t('Nie udało się załadować listy.','Could not load airports.');
  const retry=add('button',t('Ponów','Retry'));retry.type='button';retry.onclick=()=>loadAirports(k);out.append(retry);
 }finally{delete out.dataset.loading;}
}
const broadcastTowns={uk:null,pl:null},broadcastSelections={uk:new Map(),pl:new Map()},broadcastLoading=new Set();
const major={uk:['London','Cambridge (England, 52.200°)','Doncaster','Manchester','Birmingham','Leeds','Sheffield','Liverpool','Bristol','Nottingham','Leicester','Coventry','Oxford','Reading','Southampton','Brighton','Newcastle upon Tyne','York','Cardiff','Swansea','Edinburgh','Glasgow','Belfast','Aberdeen','Dundee','Norwich','Hull','Peterborough','Luton','Milton Keynes'],pl:['Warszawa','Łomianki','Kraków','Łódź','Wrocław','Poznań','Gdańsk','Gdynia','Szczecin','Lublin','Katowice','Bydgoszcz','Białystok','Rzeszów','Olsztyn','Toruń','Opole','Kielce','Radom','Częstochowa','Zielona Góra','Sopot','Gliwice','Bielsko-Biała','Płock']};
const broadcastName=n=>n==='Cambridge (England, 52.200°)'?'Cambridge (Cambridgeshire)':n==='Cambridge (England, 51.733°)'?'Cambridge (Gloucestershire)':n;
function renderBroadcast(k){
 const list=$(k+'-broadcast-list'),selected=$(k+'-broadcast-selected'),towns=broadcastTowns[k],chosen=broadcastSelections[k];
 if(!towns)return;
 selected.replaceChildren();
 const count=add('div',t('Wybrane miasta: ','Selected cities: ')+chosen.size);count.className='city-count';selected.append(count);
 for(const row of chosen.values()){
  const btn=add('button',broadcastName(row[0])+' ×');btn.type='button';btn.className='city-chip';btn.setAttribute('aria-label',t('Usuń ','Remove ')+broadcastName(row[0]));
  btn.onclick=()=>{chosen.delete(row[0]);renderBroadcast(k);changed();};selected.append(btn);
 }
 const q=clean($(k+'-broadcast-search').value),choices=q?towns.filter(([n])=>clean(broadcastName(n)).includes(q)).sort((a,b)=>Number(clean(broadcastName(b[0])).startsWith(q))-Number(clean(broadcastName(a[0])).startsWith(q))||a[0].localeCompare(b[0])).slice(0,80):major[k].map(n=>towns.find(x=>x[0]===n)).filter(Boolean).sort((a,b)=>a[0].localeCompare(b[0]));
 list.replaceChildren();
 for(const row of choices){
  const l=add('label'),c=add('input');l.className='check';c.type='checkbox';c.checked=chosen.has(row[0]);c.dataset.city=row[0];
  c.onchange=()=>{if(c.checked)chosen.set(row[0],row);else chosen.delete(row[0]);renderBroadcast(k);changed();};
  l.append(c,add('span',broadcastName(row[0])));list.append(l);
 }
 if(!choices.length)list.append(add('span',t('Nie znaleziono miejscowości.','No matching towns.')));
}
async function loadBroadcastTowns(k){
 if(!scope(k)||broadcastTowns[k]||broadcastLoading.has(k))return;
 const list=$(k+'-broadcast-list');broadcastLoading.add(k);
 try{broadcastTowns[k]=await data(k+'-towns');renderBroadcast(k);}
 catch{list.replaceChildren(add('span',t('Nie udało się wczytać listy.','Could not load cities.')));const btn=add('button',t('Ponów','Retry'));btn.type='button';btn.onclick=()=>loadBroadcastTowns(k);list.append(btn);}
 finally{broadcastLoading.delete(k);}
}
for(const k of ['uk','pl'])$(k+'-broadcast-search').addEventListener('input',()=>renderBroadcast(k));
let hotSerial=0;
function addHotspot(enable=false){
 const wrap=add('div');wrap.className='hotspot-row';wrap.dataset.hotspot=String(++hotSerial);
 for(const [key,pl,en,placeholder] of [['name','Nazwa kanału','Channel name','Home FM'],['freq','Częstotliwość [MHz]','Frequency [MHz]','434.000'],['tone','CTCSS [Hz] (opcjonalnie)','CTCSS [Hz] (optional)','77.0']]){
  const box=add('label'),caption=add('span',t(pl,en)),i=add('input');caption.dataset.pl=pl;caption.dataset.en=en;i.dataset.field=key;
  i.placeholder=placeholder;i.autocomplete='off';if(key!=='name')i.inputMode='decimal';else i.maxLength=16;
  box.append(caption,i);wrap.append(box);
  i.addEventListener('input',()=>{$('hs').checked=true;});
 }
 const remove=add('button',t('Usuń','Remove'));remove.type='button';remove.dataset.pl='Usuń';remove.dataset.en='Remove';
 remove.onclick=()=>{wrap.remove();if(!$('hotspot-list').children.length){addHotspot();$('hs').checked=false;}changed();};
 wrap.append(remove);$('hotspot-list').append(wrap);
 if(enable){$('hs').checked=true;changed();wrap.querySelector('input').focus();}
}
addHotspot();$('add-hotspot').onclick=()=>addHotspot(true);
const visible=()=>{
 for(const k of ['uk','pl']){
  for(const suffix of ['block','rpt-block','net','acc-block','airport-block','broadcast-block'])$(k+'-'+suffix).hidden=!scope(k);
  loadAirports(k);loadBroadcastTowns(k);
 }
 $('pl-file-label').hidden=!checked('pl-acc');$('railway-pl-block').hidden=!scope('pl');
};
function localize(){
 document.documentElement.lang=lang; $('user-callsign').placeholder=t('np. G0MMM','e.g. G0MMM');
 $('lang-pl').setAttribute('aria-pressed',String(lang==='pl'));$('lang-en').setAttribute('aria-pressed',String(lang==='en'));
 for(const [e,pl] of originals){
  if(e.dataset.i==='hero'){e.replaceChildren('Ferrite ',add('em','Codeplug Generator'));continue;}
  e.textContent=lang==='pl'?pl:dict[e.dataset.i]??pl;
 }
 for(const e of document.querySelectorAll('[data-pl][data-en]'))e.textContent=e.dataset[lang];
 for(const k of ['uk','pl'])if(broadcastTowns[k])renderBroadcast(k);
 if(status)showStatus(...status); showBase(); if(report)render(report);decorateCountryUI();
}
for(const k of ['pl','en'])$('lang-'+k).onclick=()=>{lang=k;try{localStorage.setItem('rt950pro-language',k);}catch{}localize();};
visible();
function changed(){
 epoch++;visible();if(report){report=null;$('result').hidden=true;showStatus(pair('Wybór zmieniony. Wygeneruj ponownie.','Selection changed. Generate again.'));}
}
$('generator').addEventListener('input',changed);
async function point(k, descriptor){
 const s=descriptor.trim(), m=s.match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/);
 if(m){
  const [a,b]=m.slice(1).map(Number),valid=k==='pl'?a>=49&&a<=55&&b>=14&&b<=24.3:a>=49&&a<=61&&b>=-11&&b<=3;
  if(valid)return [a,b];
 }else if(s){
  try{const p=(await data(k+'-towns')).find(([n])=>clean(n)===clean(k==='pl'&&clean(s)==='warsaw'?'Warszawa':s));if(p)return p.slice(1,3);}catch{}
 }
 throw fail('Wybierz miejscowość z listy albo wpisz współrzędne ('+k.toUpperCase()+').','Choose a listed town or enter coordinates ('+k.toUpperCase()+').');
}
const picks=k=>[...$(k+'-air-list').querySelectorAll('input:checked')].map(e=>e.value);
async function collect(){
 const u=scope('uk'),p=scope('pl'),o={uk:u&&checked('uk-rpt'),pl:p&&checked('pl-rpt'),air:false,airPl:false,accUk:u&&checked('uk-acc'),accPl:p&&checked('pl-acc'),airportsUk:u?picks('uk'):[],airportsPl:p?picks('pl'):[],radius:Number($('uk-radius').value),plRadius:Number($('pl-radius').value),hsFm:false,fmTx:true,pmr:checked('pmr'),marine:false,blr:checked('light'),blrTxVhf:true,blrTxUhf:true,modes:['FM'],format:'rf'};
 for(const k of ['uk','pl'])for(const id of Object.keys(networkIds[k]))o[id]=scope(k)&&checked(id);
 o.railwayPl=p&&checked('railway-pl');o.railwayRegionalPl=p&&checked('railway-regional-pl');o.m1hax=packs.filter(p=>checked('m1hax-'+p.id)).map(p=>p.id);o.marineSelected=checked('marine');o.marineUk=u;o.hotspots=[];
 if(checked('hs')){
  for(const [idx,row] of [...$('hotspot-list').children].entries()){
   const get=k=>row.querySelector('[data-field="'+k+'"]').value.trim();
   const f=get('freq').replace(',','.'),hz=Math.round(Number(f)*1e6);
   if(!/^\d{3}(?:\.\d{1,6})?$/.test(f)||!((hz>=144e6&&hz<=146e6)||(hz>=430e6&&hz<=440e6)))throw fail('Hotspot '+(idx+1)+': wpisz częstotliwość 144–146 lub 430–440 MHz.','Hotspot '+(idx+1)+': enter a frequency from 144–146 or 430–440 MHz.');
   const s=get('tone').replace(',','.'),tone=s?Number(s).toFixed(1):'';
   if(s&&(!/^\d{2,3}(?:\.\d)?$/.test(s)||!TX_TONES.has(tone)))throw fail('Hotspot '+(idx+1)+': podaj poprawny ton CTCSS.','Hotspot '+(idx+1)+': enter a valid CTCSS tone.');
   o.hotspots.push({name:get('name'),hz,tone});
  }
 }
 o.cbUK=checked('cb-uk');o.cbEU=checked('cb-eu');o.cbPL=checked('cb-pl');o.broadcastCities=['uk','pl'].filter(scope).flatMap(k=>[...broadcastSelections[k].values()].map(([name,lat,lon])=>({country:k,name:broadcastName(name),point:[lat,lon]})));o.broadcastUk=o.broadcastCities.some(c=>c.country==='uk');o.broadcastPl=o.broadcastCities.some(c=>c.country==='pl');
 const ukTown=$('uk-town').value,plTown=$('pl-town').value,file=$('pl-file').files[0];
 [o.point,o.plPoint]=await Promise.all([o.uk||o.air||o.accUk?point('uk',ukTown):null,o.pl||o.airPl||o.accPl||o.railwayRegionalPl?point('pl',plTown):null]);
 return {o,file};
}
const dateTag=k=>k==='uk-live'?'RSGB/ETCC':k;
async function load(o,file){
 const db={uk:[],pl:[],networks:{}},notes=[];
 const req=[['uk-live','uk',o.uk],['pl','pl',o.pl],['air','air',o.air||o.airportsUk.length],['air-airport-pl','air-airport-pl',o.airPl||o.airportsPl.length],['air-sector-uk','air-sector-uk',o.accUk],['networks','networks',o.uk||Object.values(networkIds).some(n=>Object.keys(n).some(k=>o[k]))]];
 await Promise.all(req.filter(x=>x[2]).map(async([k,id])=>{
  try{
   const v=await data(k);db[id]=id==='networks'?v.groups:id==='uk'?v.rows.filter(r=>['rpt','gw'].includes(r.t)):v.rows;
   if(v.partial)notes.push(pair('Brak części pasm ETCC: '+v.failedBands.join(', '),'Some ETCC bands unavailable: '+v.failedBands.join(', ')));
   if(v.coverageNote)notes.push(pair(v.coverageNote,v.coverageNoteEn??v.coverageNote));
  }catch{notes.push(pair('Nie pobrano danych: '+dateTag(k),'Data not loaded: '+dateTag(k)));}
 }));
 if(o.accPl){
  try{
   if(!file||file.size>2e6)throw Error('file');
   db['air-sector-pl']=readSectorData(JSON.parse(await file.text())).rows;
  }catch{notes.push(pair('ACC Polski pominięte: potrzebny poprawny plik GeoJSON (do 2 MB).','Polish ACC skipped: select a valid GeoJSON file up to 2 MB.'));}
 }
 if(o.broadcastUk||o.broadcastPl){
  try{
   if(!cache.has('broadcast'))cache.set('broadcast',fetch('./broadcast-data.json?v=2',{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error('broadcast');return r.json()}).catch(e=>{cache.delete('broadcast');throw e;}));
   const b=await cache.get('broadcast');db.broadcast=b.rows;
   if(o.broadcastPl)notes.push(pair('Radiofonia PL: rezerwacje UKE nie gwarantują czynnej emisji.','PL broadcast: UKE reservations do not guarantee on-air status.'));
  }catch{notes.push(pair('Nie pobrano bazy radiofonii FM.','FM broadcast data not loaded.'));}
 }
 return {db,notes};
}
function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),a=add('a');a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function download(rows,name,reset){
 downloadBlob(new Blob([csv(rows,reset)],{type:'text/csv;charset=utf-8'}),name);
}
const partLabel={
 presets:pair('presety skanowania','scan presets'),settings:pair('ustawienia radia','radio settings'),aprs:pair('ustawienia APRS','APRS settings'),
 contacts:pair('kontakty','contacts'),quick:pair('szybkie wiadomości','quick messages'),waypoints:pair('punkty GPS','waypoints'),
 dtmf:pair('pamięci DTMF','DTMF memories'),pager:pair('nazwy pagera','pager names'),satellites:pair('satelity','satellites')};
function showBase(){
 const e=$('base-status');$('download-native').disabled=['loading','invalid','newer','size'].includes(baseState);
 e.classList.toggle('error',['invalid','newer','size'].includes(baseState));
 e.textContent=baseState==='loading'?t('Sprawdzam kopię…','Checking the backup…'):
  baseState==='size'?t('Kopia przekracza 16 MiB. Wybierz mniejszy plik .ferrite.','The backup exceeds 16 MiB. Select a smaller .ferrite file.'):
  baseState==='newer'?t('Kopia pochodzi z nowszego formatu Ferrite. Usuń ją z wyboru, aby pobrać same kanały i strefy.','This backup uses a newer Ferrite format. Clear it to download channels and zones only.'):
  baseState==='invalid'?t('Nie udało się odczytać poprawnej kopii .ferrite. Wybierz inny plik lub wyczyść to pole.','Not a valid .ferrite backup. Choose another file or clear this field.'):
  baseState==='ready'?(base.parts.size?t('Zachowam: ','Will preserve: ')+[...base.parts.keys()].map(p=>partLabel[p]?t(...partLabel[p]):p).join(', '):
  t('Kopia nie zawiera innych części poza kanałami i strefami.','The backup has no other parts beyond channels and zones.')):'';
}
$('base-file').addEventListener('change',async e=>{
 const rev=++baseRev,file=e.currentTarget.files[0];base=null;
 baseState=!file?'empty':file.size>MAX_BASE?'size':'loading';showBase();
 if(baseState!=='loading')return;
 try{
  const got=await readBase(file);if(rev!==baseRev)return;base=got;baseState='ready';
 }catch(err){if(rev!==baseRev)return;baseState=err.message==='BASE_NEWER'?'newer':'invalid';}
 showBase();
});
$('download-native').onclick=()=>{
 if(!report||$('download-native').disabled)return;
 try{downloadBlob(nativeCodeplug(report,base),fileStem()+'.ferrite');}
 catch(e){$('base-status').textContent=t('Nie udało się zbudować pliku .ferrite.','Could not build the .ferrite codeplug.');$('base-status').classList.add('error');}
};
function render(r){
 const {banks,rows,omitted,missingAirports,notes}=r;
 $('counts').textContent=t(banks.length+' stref · '+rows.length+' kanałów',banks.length+' zones · '+rows.length+' channels');
 $('download-all').onclick=()=>download(rows,fileStem()+'.csv',false);
 $('banks').replaceChildren(...banks.map(b=>{const a=add('button',b.name+' · '+b.rows.length+' · CSV');a.type='button';a.onclick=()=>download(b.rows,fileStem()+'-'+fileToken(b.name)+'.csv',true);return a;}));
 $('rows').replaceChildren(...rows.map(r=>{
  const tr=add('tr'),mode=r.originalMode??(r.m==='WFM'?'WFM':r.m==='AM'?(r.air833?'NAM':'AM'):(r.bw>=20?'FM':'NFM'));
  for(const s of [r.zone,r.name,fmtMHz(r.rx),r.lock?'RX only':fmtMHz(r.tx),mode+(r.tone?' · '+r.tone:''),r.description?t(...r.description):r.loc||''])tr.append(add('td',s));
  return tr;
 }));
 const lists=[...notes.map(x=>t(...x)),...missingAirports.map(x=>t('Brak kanałów lotniska: ','No channels for airport: ')+x),...omitted.map(r=>r.n+' · '+(r.reason==='burst'?t('brak pola tonu 1750 Hz w rekordzie kanału','no 1750 Hz burst field in a channel record'):r.reason?t('nieobsługiwane ustawienie','unsupported setting'):r.note||t('brak zweryfikowanego TX lub kanał poza profilem','unverified TX or outside the profile')))];
 $('not-title').textContent=t('Uwagi i pominięcia','Warnings and omissions')+' · '+lists.length;
 $('omitted').replaceChildren(...lists.map(x=>add('li',x)));$('not-exported').hidden=!lists.length;
 $('result').hidden=false;decorateCountryUI();
}
localize();
$('generator').addEventListener('submit',async e=>{
 e.preventDefault();const ticket=++epoch;report=null;$('result').hidden=true;$('generate').disabled=true;
 showStatus(pair('Pobieram dane…','Loading data…'));
 try{
  const {o,file}=await collect(),{db,notes}=await load(o,file);
  if(ticket!==epoch)return;
  const q=assemble(o,db), br=broadcastRows(o,db.broadcast);
  // Keep low-band Simple Light positions as listen-only, rather than silently dropping them.
  const lightRx=q.omitted.filter(r=>r.group==='UK LIGHT'&&r.rx<136e6).map(r=>({...r,tx:r.rx,lock:true,name:r.n.slice(0,16),description:pair('Poza potwierdzonym pasmem TX','Outside confirmed TX band')}));
  q.omitted=q.omitted.filter(r=>!(r.group==='UK LIGHT'&&r.rx<136e6));
  q.rows.push(...selectedPacks(o.m1hax),...cbRows(o),...marineRows({...o,marine:o.marineSelected}),...hotspotRows(o.hotspots),...lightRx,...br);
  q.rows=friendlyAccRows(q.rows);
  nameAmateurRows(q.rows);
  orderRows(q.rows);
  for(const c of o.broadcastCities)if(!br.some(r=>r.country===c.country&&r.broadcastCities.includes(c.name)))notes.push(pair('Brak dopasowanych stacji: '+c.name,'No matched stations: '+c.name));
  if((o.broadcastUk||o.broadcastPl)&&!br.length)notes.push(pair('Brak pasujących nadajników radiofonii dla wybranych miast lub niedostępne dane.','No matching FM broadcast transmitters for the selected cities or data unavailable.'));
  const r=plan(q);
  if(!r.rows.length)throw fail('Nie utworzono kanałów. '+notes.map(n=>n[0]).join(' '),'No channels generated. '+notes.map(n=>n[1]).join(' '));
  report={...r,notes};render(report);showStatus('');
 }catch(e){
  if(ticket===epoch)showStatus(e.labels||(e.message==='CAPACITY'?pair('Przekroczono limit Ferrite. Zmniejsz zakres.','Ferrite capacity exceeded. Reduce the selection.'):pair('Nie udało się wygenerować pliku.','Could not generate the export.')),true);
 }finally{ $('generate').disabled=false;if(ticket!==epoch)showStatus(''); }
});

