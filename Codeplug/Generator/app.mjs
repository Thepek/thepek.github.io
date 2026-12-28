import {assemble,asBIN,asCSV,fmText} from './engine.mjs?v=plradius1';
import {loadUkRepeaters,confirmUkDirection} from './uk-live.mjs';
const $=x=>document.getElementById(x);
const modes=['FM','DMR','YSF','D-STAR','P25','NXDN','M17'];
let pending=null,epoch=0;
const cache={};
const msg=(s,bad=false)=>{$('status').textContent=s;$('status').classList.toggle('error',bad);};
const el=(tag,t='')=>{const e=document.createElement(tag);e.textContent=t;return e;};
const ascii=s=>s.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/\p{M}/gu,'').trim();
const gazettes={};
const townsFor=key=>gazettes[key]??=fetch('./'+key+'-towns.json',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('gazetteer');return r.json();}).catch(()=>{delete gazettes[key];return [];});
const cityFields={uk:['place','town-list'],pl:['pl-place','pl-town-list']};
for(const id of ['modes','hmodes'])for(const m of modes){const i=el('input'),l=el('label');i.type='checkbox';i.checked=true;i.dataset.mode=m;l.append(i,m);$(id).append(l);}
function format(){
 const cap=$('format').value==='cap';
 for(const i of document.querySelectorAll('[data-mode]'))i.disabled=!cap&&['D-STAR','M17'].includes(i.dataset.mode);
 $('firmware-help').textContent=cap?'Wspólny profil generatora dla Capsule, Capsule+ i Lyra (DM-32UV), także dla D-STAR i M17. Użyj edytora swojego firmware’u.':'RadioFoundry: FM, DMR, YSF, P25 i NXDN. D-STAR oraz M17 są dostępne w profilu Capsule / Capsule+ / Lyra.';
 $('hs-fields').hidden=!$('hs').checked;
}
format();
const scope=()=>({uk:$('country').value!=='pl',pl:$('country').value!=='uk'});
function region(){
 const enabled=scope();
 for(const node of document.querySelectorAll('[data-country]'))node.hidden=!enabled[node.dataset.country];
 $('uk-place-options').hidden=!$('uk').checked&&!$('air').checked;
 $('uk-radius-options').hidden=!$('uk').checked;
 $('pl-place-options').hidden=!$('pl-nearby').checked;
 if(enabled.uk)townsFor('uk');
 if(enabled.pl)townsFor('pl');
}
region();
for(const id of ['country','uk','air','pl-nearby'])$(id).addEventListener('change',region);
for(const id of ['hs','format'])$(id).addEventListener('change',format);
function invalid(){epoch++;if(pending){pending=null;$('result').hidden=true;msg('Formularz zmieniony. Utwórz nowy podgląd.');}}
$('generator').addEventListener('input',invalid);
for(const [key,[id,list]] of Object.entries(cityFields)){
 $(id).addEventListener('input',async()=>{
  const t=ascii($(id).value),dl=$(list);dl.replaceChildren();if(t.length<2)return;
  const rows=await townsFor(key);if(t!==ascii($(id).value))return;
  for(const [n] of rows.filter(x=>ascii(x[0]).startsWith(t)).slice(0,40)){const o=el('option');o.value=n;dl.append(o);}
 });
}
$('example').onclick=()=>{$('country').value='both';$('place').value='Doncaster';$('pl-nearby').checked=true;$('pl-place').value='Warszawa';$('pl-radius').value='100';$('uk').checked=true;$('air').checked=true;$('radius').value='100';region();invalid();$('place').focus();};
const selected=id=>[...$(id).querySelectorAll('input:checked:not(:disabled)')].map(x=>x.dataset.mode);
async function getPoint(key){
 const inPL=key==='pl',country=inPL?'Polsce':'UK',sample=inPL?'Warszawa':'Doncaster';
 const s=$(cityFields[key][0]).value.trim(),m=s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
 if(!s)throw Error('Wpisz miejscowość w '+country+' lub współrzędne, np. '+sample+'.');
 if(m){
  const lat=Number(m[1]),lon=Number(m[2]),ok=inPL?lat>=49&&lat<=54.9&&lon>=14.1&&lon<=24.2:lat>=49&&lat<=61&&lon>=-11&&lon<=3;
  if(ok)return {p:[lat,lon],n:lat+', '+lon};
  throw Error('Współrzędne są poza zakresem dla '+(inPL?'Polski':'UK')+'.');
 }
 const rows=await townsFor(key);
 const name=ascii(s)==='warsaw'&&inPL?'warszawa':ascii(s);
 const hits=rows.filter(([n])=>ascii(n)===name);
 if(hits.length===1)return {p:[hits[0][1],hits[0][2]],n:hits[0][0]};
 throw Error(rows.length?'Wybierz miejscowość w '+country+' z listy podpowiedzi albo wpisz współrzędne.':'Baza miejscowości nie odpowiedziała. Możesz wpisać współrzędne.');
}
async function input(){
 const geo=scope(),uk=geo.uk&&$('uk').checked,air=geo.uk&&$('air').checked,pl=geo.pl&&$('pl-nearby').checked;
 const [loc,plLoc]=await Promise.all([uk||air?getPoint('uk'):{p:null,n:''},pl?getPoint('pl'):{p:null,n:''}]);
 const format=$('format').value,call=$('call').value.trim().toUpperCase(),id=$('dmr').value.trim(),dmr=Number(id)||0;
 const hs=$('hs').checked,hsTx=$('hstx').checked,r=$('freq').value.trim().replace(',','.'),freq=Math.round(Number(r)*1e6),cc=Number($('cc').value),slot=Number($('slot').value),tg=Number($('tg').value),m=selected('modes'),h=selected('hmodes');
 if(call&&!/^[A-Z0-9]{3,8}$/.test(call))throw Error('Znak: od 3 do 8 liter lub cyfr.');
 if(id&&(!/^[1-9]\d{0,7}$/.test(id)||dmr>16777215))throw Error('Wpisz poprawny DMR ID (1–16777215).');
 if((uk||pl)&&!m.length)throw Error('Zaznacz przynajmniej jeden tryb przemiennika.');
 if(hs){
  if(!/^\d{3}(\.\d{1,6})?$/.test(r)||!((freq>=144e6&&freq<=146e6)||(freq>=430e6&&freq<=440e6)))throw Error('Częstotliwość hotspota: 144–146 lub 430–440 MHz.');
  if(!dmr)throw Error('Dla hotspota wpisz swój DMR ID w sekcji Radio.');
  if(!h.length)throw Error('Zaznacz co najmniej jeden tryb hotspota.');
  if(hsTx&&h.includes('YSF')&&!call)throw Error('Dla nadawania YSF wpisz znak wywoławczy.');
  if(h.includes('DMR')&&(!$('cc').value||!Number.isInteger(cc)||cc<0||cc>15||!Number.isInteger(tg)||tg<1||tg>16777215))throw Error('Podaj Colour Code 0–15 i poprawny Talkgroup.');
 }
 return {uk,air,loc:loc.n,point:loc.p,pl,plPoint:plLoc.p,plName:plLoc.n,plRadius:Number($('pl-radius').value),format,call,dmr,hs,hsTx,freq,cc,slot,tg,modes:m,hModes:h,radius:Number($('radius').value),pmr:$('pmr').checked,marine:geo.uk&&$('marine').checked,blr:geo.uk&&['tx','vhf','uhf','rx'].includes($('blr').value),blrTxVhf:geo.uk&&['tx','vhf'].includes($('blr').value),blrTxUhf:geo.uk&&['tx','uhf'].includes($('blr').value),fmpl:geo.pl&&$('fmpl').checked,sql:geo.pl&&$('sql').checked,fm261:geo.uk&&$('fm261').checked};
}
async function data(o){
 const get=k=>cache[k]??=(k==='uk'?loadUkRepeaters({signal:AbortSignal.timeout(14000)}):fetch('./'+k+'.json'+(k==='networks'?'?v=net2':''),{signal:AbortSignal.timeout(12000)}).then(async r=>{if(!r.ok)throw Error(k);return r.json();})).catch(x=>{delete cache[k];throw x;});
 const selected=[['uk',o.uk],['pl',o.pl],['air',o.air],['networks',o.fmpl||o.sql||o.fm261]], output=await Promise.allSettled(selected.map(([k,on])=>on?get(k):null));
 const db={uk:[],pl:[],air:[],networks:{}},warnings=[];
 for(let j=0;j<selected.length;j++){
  const [k,on]=selected[j],x=output[j];if(!on)continue;
  if(x.status==='rejected'){warnings.push('Brak danych '+k.toUpperCase()+' – tę część pominięto.');continue;}
  const v=x.value;db[k]=k==='uk'?v.rows.filter(r=>r.t==='rpt'):k==='networks'?v.groups:v.rows;
  if(v.partial)warnings.push('Brak części pasm RSGB: '+v.failedBands.join(', ')+'.');
  if(k!=='uk'&&v.date)warnings.push('Stan '+(k==='networks'?'sieci FM':k.toUpperCase())+': '+v.date+'.');
 }
 return {db,warnings};
}
function render(){
 const {o,db,warnings}=pending;const q=assemble(o,db);pending.q=q;
 if(!q.rows.length){$('result').hidden=true;msg(warnings[0]||'Brak pasujących kanałów. Zmień zakres lub wybrane strefy.',true);return;}
 $('result').hidden=false;$('summary').textContent=q.rows.length+' kanałów · '+q.banks.length+' banków · '+q.rows.filter(r=>r.lock).length+' RX-only'+(o.loc?' · '+o.loc:'')+(o.plName?' · '+o.plName+' ('+o.plRadius+' km)':'')+'.';
 const excess=q.rows.length>1024||q.banks.length>68,notes=warnings.slice();
 if(excess)notes.push('Za dużo kanałów lub stref na BIN; zmniejsz promień lub wybierz mniej trybów. CSV pozostaje dostępny.');
 if(Object.keys(q.skip).length)notes.push('Tryby pominięte w tym formacie: '+Object.entries(q.skip).map(([m,n])=>m+' ('+n+')').join(', ')+'.');
 if(o.uk&&db.uk.length)notes.push('Pary UK bez potwierdzonego kierunku są RX-only. W tabeli porównaj wpis z ETCC i ręcznie potwierdź kierunek FM.');
 $('notices').textContent=notes.join(' ');$('getbin').disabled=excess;
 $('banks').replaceChildren(...q.banks.map(z=>el('span',z.name+' · '+z.rows.length)));
 const body=document.createDocumentFragment();
 for(const r of q.rows){
  const tr=el('tr');
  for(const t of [r.bank,r.name,r.m,fmText(r.rx),r.lock?'RX-only'+(r.referenceTx?' · para '+fmText(r.referenceTx):''):fmText(r.tx),[r.loc,r.km==null?'':r.km.toFixed(1)+' km',r.aip?'AIP '+r.aip:'',r.note].filter(Boolean).join(' · ')])tr.append(el('td',t));
  if(!r.ukRow&&r.source?.startsWith('https://')){
   const a=el('a','Źródło ↗');a.href=r.source;a.target='_blank';a.rel='noopener noreferrer';tr.lastElementChild.append(' · ',a);
  }
  if(r.ukRow&&r.m==='FM'&&!r.ukRow.okDir&&r.source.startsWith('https://ukrepeater.net/')&&!r.ukRow.toneUnknown){
   const c=tr.lastElementChild,a=el('a','ETCC ↗');a.href=r.source;a.target='_blank';a.rel='noopener noreferrer';c.append(' · ',a);
   for(const [swap,t] of [[false,'Potwierdź parę'],[true,'Zamień i potwierdź']]){
    const b=el('button',t);b.type='button';b.className='small verify';
    b.onclick=()=>{const u=r.ukRow,i=db.uk.findIndex(x=>x.n===u.n&&x.rx===u.rx&&x.tx===u.tx&&x.m===u.m);if(i<0)return;if(!window.confirm('Czy ta para RX/TX jest zgodna z kartą ETCC dla '+u.n+'?'))return;db.uk[i]=confirmUkDirection(db.uk[i],{swap});render();msg('Zapisano potwierdzony kierunek '+u.n+'.');};
    c.append(b);
   }
  }
  body.append(tr);
 }
 $('table').replaceChildren(body);
}
$('generator').onsubmit=async e=>{
 e.preventDefault();const n=++epoch; pending=null;$('result').hidden=true;msg('Pobieram wybrane dane…');
 try{const o=await input(),ans=await data(o);if(n!==epoch)return;pending={o,...ans};msg('');render();if(!$('result').hidden)$('title-result').focus();}catch(x){if(n===epoch)msg(x.message,true);}
};
function save(n,data,mime){const u=URL.createObjectURL(new Blob([data],{type:mime})),a=el('a');a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);}
$('getcsv').onclick=()=>{const q=pending?.q;if(q?.rows.length)save((q.call||'DM32UV')+'-kanaly.csv',asCSV(q),'text/csv;charset=utf-8');};
$('getbin').onclick=async()=>{
 const q=pending?.q;if(!q)return;$('getbin').disabled=true;
 try{const b=await asBIN(q);if(pending?.q!==q)return;save((q.call||'DM32UV')+'-'+(q.format==='cap'?'CapsulePlus':'RadioFoundry')+'.bin',b,'application/octet-stream');msg('BIN sprawdzony po ponownym odczycie i gotowy do pobrania.');}
 catch(e){msg(e.message==='SETTINGS_CAPACITY'?'Za dużo ustawień cyfrowych. Zmniejsz promień lub odznacz część trybów. CSV jest dostępny.':'BIN nie przeszedł walidacji. Nie zapisano pliku; CSV jest dostępny.',true);}
 finally{if(pending?.q===q)$('getbin').disabled=false;}
};
