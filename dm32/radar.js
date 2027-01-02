"use strict";
const locale={
 pl:{watchTitle:"Codeplug: projekty do obserwowania",readyBadge:"ZAPOWIEDŹ · EDYTOR CODEPLUGA",readyDesc:"Nick Meacher zapowiada edytor dla Baofenga DM‑32UV działający lokalnie w przeglądarce. Na liście funkcji są import RepeaterBook JSON, tworzenie kanałów DMR z grupami rozmównymi i D‑STAR z reflektorami, budowa stref, sprawdzanie ustawień oraz eksport CSV i budowanie pliku .bin z kopii radia.",readyStatus:"To narzędzie, nie firmware. Zgodność z RadioFoundry i poszczególnymi forkami nie jest jeszcze potwierdzona. Zapowiedź wskazuje na dostęp dla patronów; nie potwierdziliśmy wydania ani linku do pobrania.",readyAuthor:"Patreon autora (profil, nie pobranie)",skip:"Przejdź do katalogu",catalogKicker:"KATALOG FIRMWARE · DM‑32UV",lead:"Alternatywne oprogramowanie do cyfrowego Baofenga DM‑32UV. Znajdź projekt, sprawdź wydanie i przejdź prosto do źródła.",index:"INDEKS PROJEKTÓW",catalog:"Katalog",refresh:"Aktualizuj",project:"PROJEKT / OPIS",last:"OSTATNIE WYDANIE",before:"Przed wgraniem",backup:"Kopia kalibracji i eksport codepluga to dwie różne rzeczy. Przed wgraniem sprawdź rewizję radia, szczególnie 01.050 / NRFB. Katalog nie hostuje ani nie instaluje firmware.",explain:"Data wydania to data publikacji na GitHubie, kiedy źródło ją udostępnia. Zmiana kodu to nie wydanie. Brak daty nie wyklucza wydań poza GitHubem.",credit:"Niezależny katalog społecznościowy · Znaki należą do autorów projektów",search:"Szukaj projektu lub trybu",filters:"Kategorie projektów",all:"Wszystko",base:"Główne wydania",fork:"Forki",lab:"Eksperymenty",stock:"Łatki i fabryczne",repoLink:"Repozytorium GitHub",site:"Strona projektu",releases:"Wydania",history:"Historia zmian",release:"GitHub Release",preview:"GitHub · wydanie testowe",commit:"Zmiana kodu, nie wydanie",repoBuild:"BIN opublikowany w repozytorium",seed:"Data z ostatniego przeglądu",siteRelease:"Manifest projektu · data kompilacji",commitEmpty:"Sprawdź oficjalny instalator.",external:"Data w wątku autora.",repo:"Sprawdź pliki w repozytorium.",multi:"Wydania dotyczą kilku modeli.",source:"Projekt źródłowy.",none:"Brak datowanego wydania na GitHubie.",noDate:"Brak potwierdzonej daty.",empty:"Brak wyników w tej kategorii. Zmień hasło lub wybierz Wszystko.",fresh:"NOWE OD OSTATNIEJ WIZYTY",first:"Pierwsza wizyta w tej przeglądarce. Nowe wydania oznaczę przy kolejnych wizytach.",visit:"Poprzednia wizyta",newCount:"Projekty z nowym wydaniem",incomplete:"Część źródeł nie odpowiedziała, więc wynik może być niepełny.",checking:"Sprawdzam GitHuba i manifesty projektów…",retry:"Spróbuj ponownie za chwilę.",items:"pozycji",lastCheck:"Ostatnie sprawdzenie GitHuba",noCheck:"GitHub jeszcze niesprawdzony w tej przeglądarce",snapshot:"Daty z przeglądu",fail:"Niedostępne źródła",keep:"Zachowano poprzednie dane.",verified:"Sprawdzono źródła"},
 en:{watchTitle:"Codeplug tools to watch",readyBadge:"ANNOUNCED · CODEPLUG EDITOR",readyDesc:"Nick Meacher has announced a browser-based editor that runs locally for the Baofeng DM‑32UV. Planned features include RepeaterBook JSON import, DMR channels from talkgroups, D‑STAR channels with reflectors, zone building, settings validation, CSV export and a .bin builder that uses a radio backup.",readyStatus:"This is a tool, not firmware. Compatibility with RadioFoundry and individual forks is not yet confirmed. The announcement points to Patreon member access; a release and download link have not been verified.",readyAuthor:"Author’s Patreon (profile, not a download)",skip:"Skip to catalog",catalogKicker:"FIRMWARE CATALOG · DM‑32UV",lead:"Alternative firmware for the digital Baofeng DM‑32UV. Find a project, check its latest release and go straight to the source.",index:"PROJECT INDEX",catalog:"Catalog",refresh:"Update",project:"PROJECT / DESCRIPTION",last:"LATEST RELEASE",before:"Before flashing",backup:"A calibration backup and a codeplug export are different things. Check your hardware revision before flashing, especially 01.050 / NRFB. This catalog does not host or install firmware.",explain:"Release dates come from GitHub when available. A code change is not a release. A missing date does not rule out releases published elsewhere.",credit:"Independent community catalog · Project marks belong to their respective authors",search:"Search projects or modes",filters:"Project categories",all:"All",base:"Main releases",fork:"Forks",lab:"Experiments",stock:"Patches and stock",repoLink:"GitHub repository",site:"Project website",releases:"Releases",history:"Commit history",release:"GitHub Release",preview:"GitHub · pre-release",commit:"Code change, not a release",repoBuild:"BIN published in repository",seed:"Date from the last review",siteRelease:"Project manifest · build date",commitEmpty:"See the official installer.",external:"See the author’s forum thread.",repo:"See the repository files.",multi:"Releases cover several models.",source:"Source-only project.",none:"No dated GitHub release.",noDate:"No confirmed date.",empty:"No results in this category. Change your search or select All.",fresh:"NEW SINCE LAST VISIT",first:"This is your first visit in this browser. New releases will be marked on future visits.",visit:"Previous visit",newCount:"Projects with a new release",incomplete:"Some sources did not respond, so this result may be incomplete.",checking:"Checking GitHub and project manifests…",retry:"Try again shortly.",items:"entries",lastCheck:"Last GitHub check",noCheck:"GitHub has not been checked in this browser",snapshot:"Release snapshot",fail:"Unavailable sources",keep:"Kept the last known data.",verified:"Sources checked"}
};
const enLinks={"Dokumentacja":"Documentation","Historia zmian":"Changelog","Pliki R15":"R15 files","Pliki w repozytorium":"Repository files","Strona projektu":"Project website","Strona i CPS":"Website and CPS","Flasher Capsule":"Capsule flasher","Oficjalny instalator":"Official installer","Strona wydań":"Release page","Instalator i CPS":"Installer and CPS","Wątek autora":"Author’s forum thread","Pliki dla modeli":"Files by model","Patcher":"Patcher"};
Object.assign(locale.pl,{tools:"Tools & Utilities",extras:"Ciekawostki",batch:"Sprawdzona partia",nextBatch:"Kolejna partia przy następnym odświeżeniu.",picksTitle:"TOP 5 Heńka",picksNote:"ApexPro – profesjonalny interfejs i sygnalizacja · WAVE-X+ – intensywny rozwój · BARF – hotspot YSF i motywy · M17Forge – emisje cyfrowe · Jeffgus – reflektory i WPSD."});
Object.assign(locale.en,{tools:"Tools & Utilities",extras:"Other discoveries",batch:"Batch checked",nextBatch:"The next batch will be checked on refresh.",picksTitle:"Heniek’s top 5",picksNote:"ApexPro – professional UI and signalling · WAVE-X+ – fast-paced development · BARF – YSF hotspot and themes · M17Forge – digital modes · Jeffgus – reflectors and WPSD."});
const groups=["all","base","fork","lab","stock","tools","extras"];
const logoFiles={
 "RadioFoundry/RadioFoundry":"radiofoundry.svg",
 "uv32-wavex/wavex-dm32":"wavex.png",
 "tylerwatt12/Open25-DM32":"open25.svg",
 "donttellmeimcute/DM32-nxdn-p25":"lyra.png",
 "w5adh/W5ADH-2":"capsule.svg",
 "w5adh/CAPSULE-PLUS":"capsule-plus.svg",
 "w2wfp/radioworks":"radioworks.png",
 "wc8mi/crucible":"crucible.png",
 "MightyFall08/DM32Eternal":"eternal.svg",
 "d0ukan/DDM32-Plus":"ddm32.png",
 "vipersq/DM32-M6OER":"m6oer.png",
 "thediex/HK6B-RadioFoundry-DM32UV":"hk6b.svg",
 "awkaplan/dm32uv-kraken":"kraken.svg"
};
const cacheKey="dm32-radar-release-v2";
function getLocal(k){try{return localStorage.getItem(k)}catch{return null}}
function setLocal(k,v){try{localStorage.setItem(k,v)}catch{}}
let lang=getLocal("dm32-language")==="en"?"en":"pl";
const tr=k=>locale[lang][k]||k;
const entered=Date.now(), previous=Number(getLocal("dm32-last-visit-v1"));
const lastVisit=Number.isFinite(previous)&&previous>0&&previous<entered?previous:0;
setLocal("dm32-last-visit-v1",String(entered));
const snapshot=typeof bundledReleases!=="undefined"?bundledReleases:{values:{}};

const $=s=>document.querySelector(s);
const el=(name,cls,value)=>{const e=document.createElement(name);if(cls)e.className=cls;if(value)e.textContent=value;return e};
function link(url,label){const a=el("a","",label);const u=new URL(url);if(!["http:","https:"].includes(u.protocol))throw Error("URL");a.href=u.href;a.target="_self";a.rel="noopener noreferrer";return a}
const isoDate=d=>typeof d==="string" && /^\d{4}-\d{2}-\d{2}(?:$|T)/.test(d) && !Number.isNaN(Date.parse(d));
const format=d=>new Intl.DateTimeFormat(lang==="en"?"en-GB":"pl-PL",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(d));
const when=d=>new Intl.DateTimeFormat(lang==="en"?"en-GB":"pl-PL",{dateStyle:"short",timeStyle:"short"}).format(new Date(d));
const safe=(s)=>typeof s==="string" ? s.slice(0,95):"";
function getCache(){try{return JSON.parse(localStorage.getItem(cacheKey)||"{}")||{}}catch{return {}}}
function putCache(){try{localStorage.setItem(cacheKey,JSON.stringify(cache))}catch{}}
let cache=getCache();if(!cache.values||typeof cache.values!=="object")cache.values={};
let active="all";
const live=catalog.filter(x=>x[1]&&!["external","repo","multi","unavailable"].includes(x[8]));
const fallback={commit:"commitEmpty",external:"external",repo:"repo",multi:"multi",source:"source"};
const catalogueIndex=new Map(catalog.map((x,i)=>[x,i]));
const norm=s=>s.toLocaleLowerCase(lang).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/[‐‑–—]/g,"-");
function itemFor(repo,tag,date,kind){
 const rawStored=cache.values[repo], rawBundled=snapshot.values?.[repo];
 const stored=releaseForModel(repo,rawStored?.tag)?rawStored:undefined, bundled=releaseForModel(repo,rawBundled?.tag)?rawBundled:undefined;
 const seed=isoDate(date)?{date,tag,kind:kind==="manifest"?"siteRelease":["commit","release","preview","repoBuild"].includes(kind)?kind:"seed"}:null;
 const points=[stored,bundled,seed].filter(v=>v&&isoDate(v.date));
 const releases=points.filter(v=>["release","preview","siteRelease","repoBuild"].includes(v.kind));
 return (releases.length?releases:points).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0]||stored||bundled;
}
function isNew(item){
 return lastVisit>0 && ["release","preview","siteRelease","repoBuild"].includes(item?.kind) && Date.parse(item.date)>lastVisit;
}
const cpsCopy={
 pl:{title:"Codeplug / CPS",desktop:"Program na komputer",local:"Przeglądarka offline",web:"Potwierdzona wersja WWW",source:"Pliki źródłowe",legacy:"Starszy CPS",unknown:"Niepotwierdzony",info:"Szczegóły CPS",open:"Otwórz edytor lub dokumentację",legend:"Program na komputer i lokalny edytor w przeglądarce to dwie różne rzeczy. „Potwierdzona wersja WWW” oznacza, że nie wskazano zgodnego pakietu offline. Flasher nie jest edytorem kanałów."},
 en:{title:"Codeplug / CPS",desktop:"Desktop software",local:"Offline in browser",web:"Web version verified",source:"Source files",legacy:"Legacy CPS",unknown:"Unverified",info:"CPS details",open:"Open editor or documentation",legend:"Desktop software and a local browser editor are listed separately. “Web version verified” means no matching offline package is listed. A flasher is not a channel editor."}
};
function addDescription(parent, value){
 let bullets=null;
 for(const line of String(value||"").split("\n")){
  if(line.startsWith("• ")){if(!bullets){bullets=el("ul","feature-list");parent.append(bullets)}bullets.append(el("li","",line.slice(2)));}
  else {bullets=null;if(line.trim())parent.append(el("p","project-description",line));}
 }
}
function addScreens(parent,repo,name){
 const data=typeof firmwareScreens!=="undefined"&&firmwareScreens[repo];
 if(!data?.length)return;
 const section=el("figure","firmware-screens"), bar=el("figcaption","screen-credit"), grid=el("div","screen-grid");
 const en=lang==="en", title=en?"Screens from the project":"Ekrany z projektu";
 bar.append(el("strong","",title));
 section.append(bar,grid);
 for(const [src,original,labelPl,labelEn,width,height] of data.slice(0,2)){
  const caption=en?labelEn:labelPl, tile=link(original,"");
  tile.className="screen-tile";
  tile.title=en?"Open the original at the source":"Otwórz oryginał u źródła";
  const image=el("img"), frame=el("span","screen-frame");
  image.loading="lazy";image.decoding="async";image.width=width;image.height=height;
  image.alt=name+" · "+caption;
  image.addEventListener("error",()=>{tile.remove();if(!grid.children.length)section.remove();},{once:true});
  frame.append(image);tile.append(frame,el("span","screen-label",caption));
  grid.append(tile);image.src=src;
 }
 parent.append(section);
}
const byTitle=new Map(catalog.map(x=>[x[0],x]));
const parents=new Map();
for(const [parent,children] of families)for(const child of children)parents.set(child,parent);
const keyOf=x=>"fw-"+(x[1]||x[0]).toLowerCase().replace(/[^a-z0-9]+/g,"-");
const labelOf=n=>n.split(" / ")[0];
const jump=(name,title)=>{
 const a=el("a","jump",title||labelOf(name));
 a.href="#"+keyOf(byTitle.get(name));
 return a;
};
function showAnchor(){
 const id=location.hash.slice(1);
 if(!id.startsWith("fw-"))return;
 if(!document.getElementById(id)&&catalog.some(x=>keyOf(x)===id)){
 active="all";$("#search").value="";draw();
 }
 const target=document.getElementById(id);
 if(target){document.querySelectorAll(".current-fw").forEach(e=>e.classList.remove("current-fw"));target.classList.add("current-fw");target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}
}
window.addEventListener("hashchange",showAnchor);
document.addEventListener("click",event=>{
 const a=event.target.closest("a.jump");if(!a||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if(location.hash===a.hash){event.preventDefault();showAnchor();}
});
function draw(){
 const term=norm($("#search").value.trim());
 const selected=catalog.filter(x=>(active==="all"||x[2]===active||(active==="fork"&&parents.has(x[0])))&&norm(x.slice(0,4).join(" ")+" "+englishDescriptions[catalogueIndex.get(x)]).includes(term));
 const frag=document.createDocumentFragment();
 const pl=lang==="pl";
 const roots=catalog.filter(x=>x[2]==="base").sort((a,b)=>Number(b[0]==="RadioFoundry")-Number(a[0]==="RadioFoundry"));
 const sections=[[tr("base"),roots]];
 function branch(n){
 const names=families.get(n);if(!names)return;
 sections.push([labelOf(n)+" · "+(pl?"Forki i odmiany":"Forks and variants"),names.map(t=>byTitle.get(t))]);
 names.forEach(branch);
 }
 roots.forEach(x=>branch(x[0]));
 const assigned=new Set(sections.flatMap(s=>s[1]));
 sections.push([pl?"Inne projekty firmware":"Other firmware",catalog.filter(x=>!assigned.has(x)&&["lab","fork"].includes(x[2]))]);
 for(const type of ["stock","tools","extras"])sections.push([tr(type),catalog.filter(x=>x[2]===type)]);
 const show=new Set(selected);
 if(!term&&active==="all"){
 const nav=el("nav","family-nav");
 roots.forEach(x=>nav.append(jump(x[0])));frag.append(nav);
 }
 for(const [title,list] of sections){
 const shown=list.filter(x=>show.has(x));if(!shown.length)continue;
 frag.append(el("h3","catalog-section",title+" · "+shown.length));
 for(const x of shown){
  const idx=catalogueIndex.get(x);

  const [name,repo,cat,desc,web,webLabel,tag,date,kind,flasher]=x;
  const row=el("article","row"), details=el("div"), links=el("div","links"), rel=el("div","release");
  row.dataset.cat=cat;row.id=keyOf(x);if(location.hash==="#"+row.id)row.classList.add("current-fw");row.tabIndex=-1;
  const gh=repo?"https://github.com/"+repo:"";
  const heading=el("h3");
  const project=link(web||gh,"");project.className="project-button";
  const emblem=el("img","project-emblem");emblem.alt="";emblem.width=64;emblem.height=64;emblem.decoding="async";
  if(logoFiles[repo])emblem.addEventListener("error",()=>{emblem.src="brands/radio.svg"},{once:true});
  emblem.src="brands/"+(logoFiles[repo]||"radio.svg");
  project.append(emblem,el("span","project-title",name));heading.append(project);
  details.append(el("span","badge",tr(cat)),heading);
  const parent=parents.get(name);
  if(parent)details.append(jump(parent,"↑ "+(pl?"Projekt bazowy: ":"Parent project: ")+labelOf(parent)));
  if(families.has(name)){
   const box=el("div","branches");
   const addGroup=(n,prefix)=>{
    const children=families.get(n);
    box.append(el("strong","",prefix+" · "+children.length));
    const links=el("div","family-nav");children.forEach(c=>links.append(jump(c)));box.append(links);
    children.filter(c=>families.has(c)).forEach(c=>addGroup(c,"↳ "+labelOf(c)));
   };
   addGroup(name,pl?"Forki i odmiany":"Forks and variants");details.append(box);
  }
  addDescription(details,lang==="en"?englishDescriptions[idx]:desc);
  addScreens(details,repo,name);
  if(gh&&kind!=="unavailable")links.append(link(gh,tr("repoLink")));
  if(web)links.append(link(web,(lang==="en"?enLinks[webLabel]:webLabel)||tr("site")));
  if(flasher)links.append(link(flasher,lang==="en"?"Web flasher":"Flasher WWW"));
  if(gh&&kind!=="unavailable"&&web!==gh+"/releases"&&!["source","repo","manifest"].includes(kind))links.append(link(gh+"/releases",tr("releases")));
  if(repo==="einsteine77/n2ugs-cps")links.append(link(gh+"/releases/tag/v2027.01.02-desktop-0.4.0","Desktop CPS 0.4.0"));
  details.append(links);
  const cps=cpsInfo[name];
  if(cps){
    const labels=cpsCopy[lang], panel=el("div","cps-panel");
    const header=el("div","cps-head");
    header.append(el("strong","",labels.title),el("span","cps-badge",labels[cps[0]]));
    const urls=el("div","links cps-links");urls.append(link(cps[3],labels.info));
    if(cps[4])urls.append(link(cps[4],labels.open));
    panel.append(header,el("p","",cps[lang==="en"?2:1]),urls);
    details.append(panel);
  }
  const item=itemFor(repo,tag,date,kind);
  if(kind==="unavailable"){
   rel.append(el("strong","ver",lang==="en"?"Unavailable · 404":"Niedostępne · 404"),el("small","",lang==="en"?"Checked 2 Jan 2027":"Sprawdzono 02.01.2027"));
  }else if(item&&isoDate(item.date)){
   const time=el("time","date",format(item.date));time.dateTime=item.date;
   rel.append(time);
   if(item.tag)rel.append(el("span","ver",safe(item.tag)));
   rel.append(el("small","",tr(item.kind)));
   if(item.kind==="commit")rel.append(link(gh+"/commits",tr("history")));
   if(isNew(item))rel.append(el("span","new-release",tr("fresh")));
  }else{
   rel.append(el("span","date","—"),el("small","",tr(fallback[kind]||(item?.kind==="none"?"none":"noDate"))));
  }
  row.append(details,rel);frag.append(row);
 }
 }
 if(!selected.length)frag.append(el("p","empty",tr("empty")));
 $("#rows").replaceChildren(frag);
 for(const b of $("#filters").children){b.textContent=tr(b.dataset.cat);b.setAttribute("aria-pressed",String(b.dataset.cat===active));}
}
for(const key of groups){
 const b=el("button","",tr(key));b.type="button";b.dataset.cat=key;b.addEventListener("click",()=>{active=key;draw()});$("#filters").append(b);
}
$("#search").addEventListener("input",draw);
function applyLanguage(){
 document.documentElement.lang=lang;
 for(const node of document.querySelectorAll("[data-copy]"))node.textContent=tr(node.dataset.copy);
 for(const button of document.querySelectorAll("[data-lang]"))button.setAttribute("aria-pressed",String(button.dataset.lang===lang));
 $("#search").placeholder=tr("search")+"…";$("#search").setAttribute("aria-label",tr("search"));
 $("#filters").setAttribute("aria-label",tr("filters"));
 $("#cps-legend").textContent=cpsCopy[lang].legend;
 draw();renderStatus();
}
for(const b of document.querySelectorAll("[data-lang]"))b.addEventListener("click",()=>{lang=b.dataset.lang;setLocal("dm32-language",lang);applyLanguage();});
function github(path){return fetch("https://api.github.com/repos/"+path,{headers:{Accept:"application/vnd.github+json"},signal:AbortSignal.timeout(8000)}).then(async r=>{if(!r.ok){const e=Error(String(r.status));e.rateLimited=r.status===429||(r.status===403&&r.headers.get("x-ratelimit-remaining")==="0");throw e;}return r.json()})}
const releaseForModel=(repo,tag)=>{
 const t=tag??"";
 if(repo==="einsteine77/n2ugs-cps")return !/desktop|editor/i.test(t);
 if(repo==="windgust1960-sys/n2ugs-cps")return t==="windgust1960";
 if(repo==="w5adh/CAPSULE-PLUS")return /^CapsulePlus_v\d/i.test(t);
 if(repo==="SillySmoll/WTDW-CPS-Android")return t==="app-latest";
 return true;
};
function chooseRelease(list,repo){
 if(!Array.isArray(list))throw Error("release response");
 return list.filter(x=>!x.draft&&isoDate(x.published_at)&&releaseForModel(repo,x.tag_name)).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at))[0];
}
async function check(x){
 const repo=x[1], kind=x[8];
 if(kind==="manifest"){
  const response=await fetch(x[10],{cache:"no-store",signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error("Project manifest unavailable");
  const info=await response.json();
  if(repo==="einsteine77/n2ugs-cps"){
   const full=Array.isArray(info.releases)&&info.releases.find(r=>r.board==="dm32"&&r.variant==="full");
   if(!full||typeof full.version!=="string"||!full.version.trim()||!Number.isFinite(full.git_time)||full.git_time<=0)throw Error("Invalid N2UGS manifest");
   const built=new Date(full.git_time*1000);
   if(!Number.isFinite(built.getTime()))throw Error("Invalid N2UGS build date");
   return {kind:"siteRelease",date:built.toISOString(),tag:safe(full.version)};
  }
  if(info.format!=="rfoundry-site/1"||!isoDate(info.built)||typeof info.release!=="string"||!info.release.trim())throw Error("Invalid project manifest");
  return {kind:"siteRelease",date:info.built,tag:safe(info.release)};
 }
 const newest=chooseRelease(await github(repo+"/releases?per_page=20"),repo);
 if(newest)return {kind:(newest.prerelease||["amills9/RFCPS","oe3gas/RadioFoundry","javiermartinezseguros-prog/opendmr-equipo","RoplayWX/WX-32"].includes(repo)||repo==="VK2Fox/FrankenFox"||repo==="KB5ELV/RadioFoundry-Eyes-Free")?"preview":"release",date:newest.published_at,tag:safe(newest.tag_name||newest.name)};
 if(kind==="commit"){
  const c=(await github(repo+"/commits?per_page=1"))[0];
  if(isoDate(c?.commit?.committer?.date))return {kind:"commit",date:c.commit.committer.date,tag:safe(c.sha).slice(0,8)};
 }
 return {kind:"none"};
}
let busy=false, lastManual=0, cooldown=false;
function message(){
 const total=catalog.length+" "+tr("items");
 if(!cache.at)return total+" · "+(isoDate(snapshot.at)?tr("snapshot")+": "+when(snapshot.at):tr("noCheck"));
 return total+" · "+tr("lastCheck")+": "+when(cache.at)+" · "+tr("batch")+": "+(cache.checked||0)+"/"+live.length+" · "+(cache.failed?tr("fail")+": "+cache.failed+". "+tr("keep"):tr("verified"))+" · "+tr("nextBatch");
}
function renderStatus(){
 $("#status").textContent=busy?tr("checking"):message()+(cooldown?" "+tr("retry"):"");
 const v=$("#visit");v.hidden=false;
 const newest=catalog.filter(([_,repo,,,,,tag,date,kind])=>isNew(itemFor(repo,tag,date,kind))).length;
 v.textContent=lastVisit?tr("visit")+": "+when(lastVisit)+" · "+tr("newCount")+": "+newest+(cache.failed?" · "+tr("incomplete"):""):tr("first");
}
async function refresh(force=false){
 if(busy)return;
 if(!force&&((cache.at&&Date.now()-cache.at<(cache.failed?60*60e3:30*60e3))||(!cache.at&&isoDate(snapshot.at)&&Date.now()-Date.parse(snapshot.at)<2*3600e3)))return;
 if(force&&lastManual&&Date.now()-lastManual<16000){cooldown=true;renderStatus();return;}
 if(force)lastManual=Date.now();
 cooldown=false;busy=true;$("#refresh").disabled=true;renderStatus();
 const count=Math.min(28,live.length),start=(Number(cache.cursor)||0)%live.length,batch=Array.from({length:count},(_,i)=>live[(start+i)%live.length]);
 let next=0,failed=0,checked=0,limited=false;const seen=Object.create(null);
 await Promise.all(Array.from({length:4},async()=>{
  while(next<batch.length&&!limited){
   const x=batch[next++];
   try{seen[x[1]]=await check(x);checked++;}catch(err){failed++;if(err.rateLimited)limited=true;}
  }
 }));
 cache={at:Date.now(),failed,checked,cursor:(start+Math.max(1,next))%live.length,values:{...cache.values,...seen}};putCache();
 busy=false;$("#refresh").disabled=false;draw();renderStatus();
}
$("#refresh").addEventListener("click",()=>refresh(true));
applyLanguage();showAnchor();refresh();
