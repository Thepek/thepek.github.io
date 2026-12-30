import {restoreValue} from './form-memory.mjs?v=1';
import {searchCatalog,canAddCatalogGroup,loadCatalog} from './bm-catalog.mjs?v=1';
// Hotspot form: mode-specific fields, translated without discarding user selections.
export const MAX_GROUPS=76;
export const DISCONNECT_TG=4000;
const mandatoryGroup={tg:String(DISCONNECT_TG),name:'Disconnect'};
export const DIGITAL=['DMR','YSF','D-STAR','P25','NXDN','M17'];
const CTCSS='67.0 69.3 71.9 74.4 77.0 79.7 82.5 85.4 88.5 91.5 94.8 97.4 100.0 103.5 107.2 110.9 114.8 118.8 123.0 127.3 131.8 136.5 141.3 146.2 151.4 156.7 159.8 162.2 165.5 167.9 171.3 173.8 177.3 179.9 183.5 186.2 189.9 192.8 196.6 199.5 203.5 210.7 218.1 225.7 229.1 233.6 241.8 250.3 254.1'.split(' ');
const fail=(pl,en)=>{throw Object.assign(Error(pl),{copy:[pl,en]})};
const num=(s,min,max,label)=>{if(!/^\d+$/.test(String(s))||Number(s)<min||Number(s)>max)fail(label+': '+min+'–'+max,label+': '+min+'–'+max);return Number(s);};
const freq=(s,label)=>{s=String(s??'').trim().replace(',','.');const v=Math.round(Number(s)*1e6);if(!/^\d{3}(\.\d{1,6})?$/.test(s)||!((v>=144e6&&v<=146e6)||(v>=430e6&&v<=440e6)))fail(label+': częstotliwość 144–146 / 430–440 MHz.',label+': frequency must be 144–146 / 430–440 MHz.');return v;};
const txt=(s,max,pattern,label)=>{s=String(s??'').trim().toUpperCase();if(s.length>max||!pattern.test(s))fail(label+': niepoprawna wartość.',label+': invalid value.');return s;};
const nac=(s,label,tx)=>{s=String(s).trim().replace(/^0x/i,'');if(!/^[0-9a-f]{1,3}$/i.test(s))fail(label+': wpisz 3 cyfry HEX.',label+': enter a 3-digit HEX value.');const n=parseInt(s,16);if(n===0xf7f||tx&&n===0xf7e)fail(label+': niedozwolony NAC.',label+': invalid NAC.');return n;};
const route=(s,label)=>{const v=String(s??'').trim().toUpperCase();const m=/^([A-Z0-9]{1,7}) +([A-Z])$/.exec(v);if(!m)fail(label+': znak i moduł, np. G0ABC B.',label+': callsign and module, e.g. G0ABC B.');return m[1].padEnd(7)+m[2];};
export function normalizeHotspots(raw,format,call,dmr){
 const digital=[],analog=[];
 for(const h of raw.digital??[]){
  const m=h.mode;if(!DIGITAL.includes(m)||format==='rf'&&['D-STAR','M17'].includes(m))fail('Tryb niedostępny: '+m,'Unsupported mode: '+m);
  const rx=freq(h.freq,m),tx=h.tx?.trim()?freq(h.tx,m):rx, n=String(h.name??'').trim();
  const base={m,rx,tx,n:n||'HOT '+m,lock:false,power:1,loc:''};
  if(m==='DMR'){
   if(!Number.isInteger(dmr)||dmr<1000000||dmr>9999999)fail('DMR: wpisz własny 7-cyfrowy DMR ID w sekcji 01.','DMR: enter your own seven-digit DMR ID in section 01.');
   // The control channel is mandatory and must precede every user-selected TG.
   // It inherits the hotspot CC/TS; manually pasted duplicates cannot override it.
   const groups=(h.groups??[]).filter(g=>Number(g.tg)!==DISCONNECT_TG);
   if(groups.length>=MAX_GROUPS)fail('DMR: maks. 75 grup + TG 4000 Disconnect.','DMR: max. 75 talkgroups + TG 4000 Disconnect.');
   const seen=new Set();
   for(const g of [mandatoryGroup,...groups]){
    const tg=num(g.tg,1,16777214,'TG'),cc=num(g.cc||h.cc,0,15,'CC'),slot=num(g.slot||h.slot,1,2,'TS');
    const key=[tg,cc,slot].join(':');if(seen.has(key))fail('DMR: powtórzone TG/CC/TS '+key,'DMR: duplicate TG/CC/TS '+key);seen.add(key);
    digital.push({...base,n:tg===DISCONNECT_TG?'4000 Disconnect':'TG '+tg+(g.name?' '+g.name:''),tg,cc,slot,contactName:String(g.name??'').trim(),hotGroup:true});
   }
  }else if(m==='YSF'){
   if(!call)fail('YSF: wpisz znak wywoławczy w sekcji 01.','YSF: enter your callsign in section 01.');
   const reflector=String(h.reflector??'').trim().slice(0,50);
   digital.push({...base,n:n||('YSF '+(reflector||'HOT')),params:{rxDgid:num(h.rxDgid,0,99,'RX DG-ID'),txDgid:num(h.txDgid,0,99,'TX DG-ID'),...(format!=='rf'?{dt:h.voice==='VW'?3:2,dest:'ALL'}:{txVw:h.voice==='VW'})},reflector,note:reflector?'YSF reflector: '+reflector+' (set on hotspot / ustaw na hotspocie)':''});
  }else if(m==='P25'){
   digital.push({...base,tg:num(h.tg,1,65535,'P25 TG'),unitId:num(h.unit,1,16777214,'P25 Unit ID'),params:{rxNac:nac(h.rxNac,'RX NAC',false),txNac:nac(h.txNac,'TX NAC',true),squelch:h.squelch==='1'?1:0}});
  }else if(m==='NXDN'){
   digital.push({...base,tg:num(h.tg,1,65535,'NXDN TG'),unitId:num(h.unit,1,65519,'NXDN Unit ID'),params:{rxRan:num(h.rxRan,0,63,'RX RAN'),txRan:num(h.txRan,0,63,'TX RAN'),rate9600:h.rate==='9600',squelch:h.squelch==='1'?1:0}});
  }else if(m==='D-STAR'){
   if(!call)fail('D-STAR: wpisz znak wywoławczy.','D-STAR: enter your callsign.');
   let ur=txt(h.ur,8,/^[A-Z0-9/ ]{1,8}$/,'URCALL');if(/^[EIU]$/.test(ur))ur=ur.padStart(8);
   const rpt1=route(h.rpt1,'RPT1'),rpt2=route(h.rpt2,'RPT2');
   digital.push({...base,rpt1,rpt2,params:{ur,rpt1,rpt2}});
  }else if(m==='M17'){
   if(!call)fail('M17: wpisz znak wywoławczy.','M17: enter your callsign.');
   digital.push({...base,params:{can:num(h.can,0,15,'CAN'),dest:txt(h.dest,9,/^#?[A-Z0-9./ -]{1,9}$/,'Destination')}});
  }
 }
 for(const [i,h] of (raw.analog??[]).entries()){
  const rx=freq(h.freq,'FM '+(i+1)),tx=h.tx?.trim()?freq(h.tx,'FM '+(i+1)):rx;
  const s=String(h.tone??'').trim().replace(',','.'),tone=s?Number(s).toFixed(1):'';
  if(s&&(!/^\d{2,3}(\.\d)?$/.test(s)||!CTCSS.includes(tone)))fail('FM '+(i+1)+': niepoprawny CTCSS.','FM '+(i+1)+': invalid CTCSS.');
  analog.push({n:String(h.name??'').trim()||'HOT FM '+(i+1),m:'FM',rx,tx,lock:false,power:1,bw:12.5,tone});
 }
 return {digital,analog};
}
export function mountHotspots(t,changed,remember=()=>{}){
 const $=id=>document.getElementById(id),el=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
 const local=(node,pl,en)=>{node.dataset.hotPl=pl;node.dataset.hotEn=en;node.textContent=t(pl,en);return node;};
 const line=(pl,en)=>local(el('p','hint'),pl,en);
 const button=(pl,en,fn)=>{const b=local(el('button','small'),pl,en);b.type='button';b.onclick=fn;return b;};
 const field=(parent,key,pl,en,value='',options=null,placeholder='')=>{
  const l=el('label'),s=local(el('span'),pl,en),i=el(options?'select':'input');i.dataset.field=key;
  if(options)for(const opt of options){const o=el('option');o.value=String(opt[0]);local(o,opt[1],opt[2]??opt[1]);i.append(o);}else{i.type='text';i.autocomplete='off';i.spellcheck=false;i.placeholder=placeholder;if(/freq|tone/i.test(key))i.inputMode='decimal';else if(/^(tg|cc|slot|unit|rxDgid|txDgid|rxRan|txRan|can)$/.test(key))i.inputMode='numeric';}
  i.value=String(value);l.append(s,i);parent.append(l);return i;
 };
 const read=node=>Object.fromEntries([...node.querySelectorAll(':scope > label > [data-field]')].map(i=>[i.dataset.field,i.value]));
 const cards=new Map(),fmList=$('hotspot-fm-list');

 // The catalog only changes the editable TG rows, so all firmware profiles use the same export path.
 let bmPicker=null,bulkInput=null;
 function mountCatalog(content,groups){
  const panel=el('section','hotspot-entry bm-catalog'),title=local(el('h4'),'Katalog BrandMeister','BrandMeister directory');
  const search=el('input');search.type='search';search.autocomplete='off';
  const searchLabel=el('label');searchLabel.append(local(el('span'),'Szukaj numeru TG lub nazwy','Search by TG number or name'),search);
  const scope=el('select'),scopeLabel=el('label');scopeLabel.append(local(el('span'),'Filtr prefiksu TG','TG prefix filter'),scope);
  for(const [id,pl,en] of [['','Wszystkie grupy','All groups'],['260','Polska (260…)','Poland (260…)'],['235','Wielka Brytania (235…)','United Kingdom (235…)']]){
   const o=local(el('option'),pl,en);o.value=id;scope.append(o);
  }
  const filters=el('div','hotspot-grid');filters.append(searchLabel,scopeLabel);
  const status=el('p','hint');status.setAttribute('role','status');const results=el('div','bm-results');
  const actions=el('div','hotspot-actions');const prev=button('‹ Poprzednie','‹ Previous',()=>{page--;render();}),next=button('Następne ›','Next ›',()=>{page++;render();}),update=button('Odśwież katalog','Refresh directory',load);
  const link=el('a');link.href='https://brandmeister.network/?page=talkgroups';link.target='_blank';link.rel='noopener noreferrer';local(link,'Katalog źródłowy','Source directory');
  actions.append(prev,next,update,link);panel.append(title,filters,status,results,actions);content.append(panel);
  let data={rows:[],kind:'idle'},page=0,loading=false;const size=16;
  const groupRows=()=>[mandatoryGroup,...[...groups.children].map(read)];
  function render(){
   const matches=searchCatalog(data.rows,search.value,scope.value),last=Math.max(0,Math.ceil(matches.length/size)-1);page=Math.min(Math.max(page,0),last);
   const current=groupRows(),date=data.date?String(data.date).slice(0,10):'';
   const source=data.kind==='live'?t('API na żywo','Live API'):data.kind==='snapshot'?t('Kopia katalogu','Directory snapshot'):data.kind==='cache'?t('Ostatnio pobrane dane','Last fetched data'):data.kind==='error'?t('Nie udało się pobrać katalogu. Możesz dodać TG ręcznie.','Could not load the directory. You can add TGs manually.'):t('Pobieranie katalogu…','Loading directory…');
   status.textContent=source+(date?' · '+date:'')+(data.rows.length?' · '+matches.length+'/'+data.rows.length+' TG · '+(page+1)+'/'+(last+1):'')+' · '+t('Wybrane: ','Selected: ')+current.filter(g=>String(g.tg).trim()).length+'/'+MAX_GROUPS+(loading?' · '+t('Sprawdzam API…','Checking API…'):'');
   results.replaceChildren();
   for(const [tg,name] of matches.slice(page*size,(page+1)*size)){
    const state=canAddCatalogGroup(current,tg,MAX_GROUPS),b=el('button','small bm-tg-choice');b.type='button';b.textContent=(state==='duplicate'?'✓ ':'+ ')+'TG '+tg+' · '+name;b.disabled=state!=='ok';b.title=name;
    b.onclick=()=>{
     if(canAddCatalogGroup(groupRows(),tg,MAX_GROUPS)!=='ok')return;
     const empty=[...groups.children].find(r=>{const g=read(r);return !g.tg.trim()&&!g.name.trim();});
     if(empty){empty.querySelector('[data-field=tg]').value=String(tg);empty.querySelector('[data-field=name]').value=name;}
     else addTG(groups,{tg,name});changed();render();
    };results.append(b);
   }
   if(data.rows.length&&!matches.length)results.append(line('Brak pasujących grup.','No matching talkgroups.'));
   prev.disabled=page===0;next.disabled=page>=last;update.disabled=loading;
  }
  async function load(){
   if(loading)return;loading=true;render();
   try{await loadCatalog(result=>{data=result;loading=result.loading;render();});}
   catch{loading=false;render();}
  }
  for(const i of [search,scope]){i.addEventListener('input',e=>{e.stopPropagation();page=0;render();remember();});i.addEventListener('change',e=>{e.stopPropagation();page=0;render();remember();});}
  groups.addEventListener('input',render);groups.addEventListener('change',render);
  render();return {load,render,snapshot:()=>({search:search.value,scope:scope.value}),restore:s=>{restoreValue(search,s?.search);restoreValue(scope,s?.scope);page=0;render();}};
 }

 const freqFields=(p,mode)=>{field(p,'freq','RX / częstotliwość [MHz]','RX / frequency [MHz]','',null,'434.000');field(p,'tx','TX [MHz] (puste = RX)','TX [MHz] (blank = RX)','',null,'434.000');};
 const slotOpts=[['','Domyślny','Default'],['1','TS1'],['2','TS2']];
 const addTG=(list,values={},focus=false)=>{
  if(list.children.length>=MAX_GROUPS-1){if(focus)alert(t('Maksymalnie 75 grup + TG 4000 Disconnect.','Maximum 75 talkgroups + TG 4000 Disconnect.'));return;}
  const r=el('div','hotspot-entry hotspot-tg');
  field(r,'tg','Numer TG','TG number',values.tg??'',null,'260');
  field(r,'name','Nazwa grupy','Group name',values.name??'',null,'Polonia');
  field(r,'cc','CC (puste = domyślny)','CC (blank = default)',values.cc??'',null,'1');
  field(r,'slot','TS','TS',values.slot??'',slotOpts);
  r.append(button('Usuń','Remove',()=>{r.remove();changed();bmPicker?.render();}));list.append(r);if(focus)r.querySelector('input').focus();
 };
 for(const mode of DIGITAL){
  const card=el('section','hotspot-card'),h=el('h3'),l=el('label','check'),check=el('input'),cap=el('strong');check.type='checkbox';check.dataset.hotMode=mode;cap.textContent=mode;l.append(check,cap);h.append(l);card.append(h);
  const content=el('div','hotspot-content');content.hidden=true;card.append(content);
  const fields=el('div','hotspot-grid');content.append(fields);if(mode!=='DMR')field(fields,'name','Nazwa kanału','Channel name','',null,'HOT '+mode);
  freqFields(fields,mode);
  let groups=null;
  if(mode==='DMR'){
   field(fields,'cc','Domyślny Colour Code','Default Colour Code','1');
   field(fields,'slot','Domyślny Time Slot','Default Time Slot','2',slotOpts.slice(1));
   content.append(line('Każda pozycja tworzy kanał TG z kontaktem grupowym i RX Group List. Możesz nadpisać CC i TS dla poszczególnych grup.','Each entry creates a TG channel with a group contact and RX Group List. Override CC and TS for individual groups.'));
   const fixed=el('div','hotspot-entry');const fixedTitle=el('strong');fixedTitle.textContent='01 · TG 4000 Disconnect';fixed.append(fixedTitle,line('Stały pierwszy kanał strefy · Group Call · domyślny CC i TS hotspota. Nie można go usunąć.','Fixed first zone channel · Group Call · uses hotspot default CC and TS. Cannot be removed.'));content.append(fixed);
   groups=el('div','hotspot-list');bmPicker=mountCatalog(content,groups);content.append(groups);
   const actions=el('div','hotspot-actions');actions.append(button('+ Dodaj TG ręcznie','+ Add TG manually',()=>{addTG(groups,{},true);changed();bmPicker.render();}));content.append(actions);
   const bulk=el('textarea');bulkInput=bulk;bulk.rows=3;bulk.placeholder='260 Polska\n235 UK\n91 Worldwide';content.append(line('Lub wklej listę numerów TG i opcjonalnych nazw (po jednej grupie w wierszu lub po przecinku).','Or paste TG numbers and optional names (one per line or comma-separated).'),bulk,button('Dodaj z listy','Add from list',()=>{const entries=bulk.value.split(/[\r\n;,]+/).map(s=>s.trim()).filter(Boolean);const parsed=entries.map(s=>/^(?:TG\s*)?(\d{1,8})(?:\s+(.+))?$/i.exec(s));if(parsed.some(m=>!m||Number(m[1])<1||Number(m[1])>16777214)){bulk.setCustomValidity(t('Niepoprawny numer TG.','Invalid TG number.'));bulk.reportValidity();return;}bulk.setCustomValidity('');const known=new Set([DISCONNECT_TG,...[...groups.children].map(r=>Number(read(r).tg))]);const add=parsed.filter(m=>!known.has(Number(m[1]))&&(known.add(Number(m[1])),true));if(groups.children.length+add.length>MAX_GROUPS-1){bulk.setCustomValidity(t('Maksymalnie 75 grup + TG 4000 Disconnect.','Maximum 75 talkgroups + TG 4000 Disconnect.'));bulk.reportValidity();return;}for(const m of add)addTG(groups,{tg:m[1],name:m[2]??''});bulk.value='';changed();bmPicker.render();}));
  }else if(mode==='YSF'){
   field(fields,'reflector','Reflektor YSF (nazwa lub ID)','YSF reflector (name or ID)','',null,'Poland / 12345');
   field(fields,'rxDgid','RX DG-ID','RX DG-ID','0');field(fields,'txDgid','TX DG-ID','TX DG-ID','0');
   field(fields,'voice','Tryb głosu','Voice mode','DN',[['DN','DN'],['VW','VW']]);
   content.append(line('Reflektor jest ustawiany na WPSD/MMDVM lub przez menu Rooms/WIRES-X. BIN zapisuje parametry radiowe i nazwę kanału, ale nie wymusza zmiany reflektora; ID reflektora to nie DG-ID.','Select the reflector on WPSD/MMDVM or via Rooms/WIRES-X. BIN stores RF parameters and the channel name, not an automatic reflector switch; reflector ID is not DG-ID.'));
  }else if(mode==='D-STAR'){
   field(fields,'ur','URCALL / komenda lub reflektor','URCALL / command or reflector','CQCQCQ');
   field(fields,'rpt1','RPT1 · znak i moduł','RPT1 · callsign and module','',null,'G0ABC B');
   field(fields,'rpt2','RPT2 · znak i moduł','RPT2 · callsign and module','',null,'G0ABC G');
   content.append(line('Użyj dokładnych wartości RPT1/RPT2 z WPSD. URCALL CQCQCQ do rozmów; komendę linkowania ustaw zgodnie z gatewayem.','Use the exact RPT1/RPT2 values shown in WPSD. URCALL CQCQCQ for calls; set link commands for your gateway.'));
  }else if(mode==='P25'){
   field(fields,'unit','P25 Unit ID','P25 Unit ID','');field(fields,'tg','Talk Group','Talk Group','10100');field(fields,'rxNac','RX NAC (HEX)','RX NAC (HEX)','293');field(fields,'txNac','TX NAC (HEX)','TX NAC (HEX)','293');field(fields,'squelch','Filtr odbioru','Receive filter','0',[['0','NAC'],['1','NAC + TG']]);
  }else if(mode==='NXDN'){
   field(fields,'unit','NXDN Unit ID','NXDN Unit ID','');field(fields,'tg','Talk Group','Talk Group','65000');field(fields,'rxRan','RX RAN','RX RAN','0');field(fields,'txRan','TX RAN','TX RAN','1');field(fields,'rate','Prędkość','Rate','4800',[['4800','4800 bps'],['9600','9600 bps']]);field(fields,'squelch','Filtr odbioru','Receive filter','0',[['0','RAN'],['1','RAN + TG']]);
  }else {field(fields,'can','CAN','CAN','0');field(fields,'dest','Dest / reflektor i moduł','Destination / reflector and module','ALL',null,'M17-XXX A');}
  check.onchange=()=>{content.hidden=!check.checked;if(mode==='DMR'&&check.checked)bmPicker.load();changed();};cards.set(mode,{card,check,content,fields,groups});$('digital-hotspots').append(card);
 }
 function addFM(enable=false){
  const r=el('div','hotspot-entry hotspot-grid');
  field(r,'name','Nazwa kanału','Channel name','',null,'Home FM');freqFields(r,'FM');field(r,'tone','CTCSS TX [Hz] (opcjonalnie)','TX CTCSS [Hz] (optional)','',null,'77.0');
  r.append(button('Usuń','Remove',()=>{r.remove();if(!fmList.children.length){addFM();$('hs-fm').checked=false;}$('hs-fm-fields').hidden=!$('hs-fm').checked;changed();}));fmList.append(r);if(enable){$('hs-fm').checked=true;$('hs-fm-fields').hidden=false;changed();r.querySelector('input').focus();}return r;
 }
 addFM();$('add-hotspot-fm').onclick=()=>addFM(true);
 $('hs-fm').onchange=()=>{$('hs-fm-fields').hidden=!$('hs-fm').checked;changed();};
 function refresh(format){
  for(const [mode,c] of cards){const off=format==='rf'&&['D-STAR','M17'].includes(mode);c.check.disabled=off;c.card.hidden=off;c.content.hidden=off||!c.check.checked;}
  for(const e of document.querySelectorAll('[data-hot-pl]'))e.textContent=t(e.dataset.hotPl,e.dataset.hotEn);
  bmPicker?.render();
 }
 function values(format,call,dmr){
  return normalizeHotspots({digital:[...cards].filter(([m,c])=>c.check.checked&&!c.check.disabled).map(([mode,c])=>({mode,...read(c.fields),groups:c.groups?[...c.groups.children].map(read):undefined})),analog:$('hs-fm').checked?[...fmList.children].map(read):[]},format,call,dmr);
 }
 // Keep raw values, including unfinished fields and modes currently hidden by firmware selection.
 function snapshot(){
  return {digital:Object.fromEntries([...cards].map(([mode,c])=>[mode,{enabled:c.check.checked,fields:read(c.fields),groups:c.groups?[...c.groups.children].map(read):undefined}])),fmEnabled:$('hs-fm').checked,analog:[...fmList.children].map(read),bm:bmPicker?.snapshot(),bulk:bulkInput?.value??''};
 }
 function restore(saved,format){
  if(!saved||typeof saved!=='object')return;
  const apply=(node,values)=>{if(!values||typeof values!=='object')return;for(const i of node.querySelectorAll(':scope > label > [data-field]'))if(Object.hasOwn(values,i.dataset.field))restoreValue(i,values[i.dataset.field]);};
  for(const [mode,c] of cards){
   const s=saved.digital?.[mode];if(!s||typeof s!=='object')continue;
   if(typeof s.enabled==='boolean')c.check.checked=s.enabled;
   apply(c.fields,s.fields);
   if(c.groups&&Array.isArray(s.groups)){c.groups.replaceChildren();for(const g of s.groups.slice(0,MAX_GROUPS-1)){if(!g||typeof g!=='object')continue;addTG(c.groups);apply(c.groups.lastElementChild,g);}}
  }
  if(Array.isArray(saved.analog)){fmList.replaceChildren();for(const g of saved.analog){if(!g||typeof g!=='object')continue;apply(addFM(),g);}if(!fmList.children.length)addFM();}
  if(typeof saved.fmEnabled==='boolean')$('hs-fm').checked=saved.fmEnabled;
  $('hs-fm-fields').hidden=!$('hs-fm').checked;
  if(bulkInput)restoreValue(bulkInput,saved.bulk);
  bmPicker?.restore(saved.bm);refresh(format);
  if(cards.get('DMR')?.check.checked)bmPicker?.load();
 }
 return {refresh,values,snapshot,restore};
}
