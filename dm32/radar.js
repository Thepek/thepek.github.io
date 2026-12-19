"use strict";
const categories={all:"Wszystko",base:"Główne projekty",fork:"Odmiany",lab:"Eksperymenty",stock:"Łatki i fabryczne"};
const logoFiles={
 "RadioFoundry/RadioFoundry":"radiofoundry.svg",
 "uv32-wavex/wavex-dm32":"wavex.png",
 "tylerwatt12/Open25-DM32":"open25.svg",
 "donttellmeimcute/DM32-nxdn-p25":"lyra.png",
 "w2wfp/radioworks":"radioworks.png",
 "wc8mi/crucible":"crucible.png",
 "MightyFall08/DM32Eternal":"eternal.svg",
 "d0ukan/DDM32-Plus":"ddm32.png",
 "vipersq/DM32-M6OER":"m6oer.png",
 "thediex/HK6B-RadioFoundry-DM32UV":"hk6b.svg",
 "awkaplan/dm32uv-kraken":"kraken.svg"
};
const cacheKey="dm32-radar-release-v1";
const $=s=>document.querySelector(s);
const el=(name,cls,value)=>{const e=document.createElement(name);if(cls)e.className=cls;if(value)e.textContent=value;return e};
function link(url,label){const a=el("a","",label);const u=new URL(url);if(!["http:","https:"].includes(u.protocol))throw Error("URL");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";return a}
const isoDate=d=>typeof d==="string" && /^\d{4}-\d{2}-\d{2}(?:$|T)/.test(d) && !Number.isNaN(Date.parse(d));
const format=d=>new Intl.DateTimeFormat("pl-PL",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(d));
const when=d=>new Intl.DateTimeFormat("pl-PL",{dateStyle:"short",timeStyle:"short"}).format(new Date(d));
const safe=(s)=>typeof s==="string" ? s.slice(0,95):"";
function getCache(){try{return JSON.parse(localStorage.getItem(cacheKey)||"{}")||{}}catch{return {}}}
function putCache(){try{localStorage.setItem(cacheKey,JSON.stringify(cache))}catch{}}
let cache=getCache();if(!cache.values||typeof cache.values!=="object")cache.values={};
let active="all";
const live=catalog.filter(x=>x[1]&&!["external","repo","multi"].includes(x[8]));
const fallback={
 commit:"Sprawdź oficjalny instalator.",
 external:"Data w wątku autora.",
 repo:"Sprawdź pliki w repozytorium.",
 multi:"Wydania dotyczą kilku modeli.",
 source:"Projekt źródłowy.",
};
function draw(){
 const term=$("#search").value.trim().toLocaleLowerCase("pl").replace(/[‐‑–—]/g,"-");
 const selected=catalog.filter(x=>(active==="all"||x[2]===active)&&x.slice(0,4).join(" ").toLocaleLowerCase("pl").replace(/[‐‑–—]/g,"-").includes(term));
 const frag=document.createDocumentFragment();
 for(const [name,repo,cat,desc,web,webLabel,tag,date,kind] of selected){
  const row=el("article","row"), details=el("div"), links=el("div","links"), rel=el("div","release");
  const gh=repo?"https://github.com/"+repo:"";
  const heading=el("h3");
  const project=link(web||gh,name);project.className="project-button";
  const emblem=el("img","project-emblem");emblem.alt="";emblem.width=34;emblem.height=34;emblem.decoding="async";
  if(logoFiles[repo])emblem.addEventListener("error",()=>{emblem.src="brands/radio.svg"},{once:true});
  emblem.src="brands/"+(logoFiles[repo]||"radio.svg");
  project.prepend(emblem);heading.append(project);
  details.append(el("span","badge",categories[cat]),heading,el("p","",desc));
  if(gh)links.append(link(gh,"Repozytorium GitHub"));
  if(web)links.append(link(web,webLabel||"Strona projektu"));
  if(gh&&!["source","repo","commit"].includes(kind))links.append(link(gh+"/releases","Wydania"));
  details.append(links);
  let item=cache.values[repo];
  if((!item||item.kind==="none")&&isoDate(date))item={date,tag,kind:"seed"};
  if(item&&isoDate(item.date)){
   const time=el("time","date",format(item.date));time.dateTime=item.date;
   rel.append(time);
   if(item.tag)rel.append(el("span","ver",safe(item.tag)));
   const labels={release:"GitHub Release",preview:"GitHub · wydanie testowe",commit:"Zmiana kodu, nie wydanie",seed:"Data z ostatniego przeglądu"};
   rel.append(el("small","",labels[item.kind]||""));
   if(item.kind==="commit")rel.append(link(gh+"/commits","Historia zmian"));
  }else{
   rel.append(el("span","date","—"),el("small","",fallback[kind]||(item?.kind==="none"?"Brak datowanego wydania na GitHubie.":"Brak potwierdzonej daty.")));
  }
  row.append(details,rel);frag.append(row);
 }
 if(!selected.length)frag.append(el("p","empty","Brak wyników w tej kategorii. Zmień wyszukiwane hasło lub wybierz Wszystko."));
 $("#rows").replaceChildren(frag);
 for(const b of $("#filters").children)b.setAttribute("aria-pressed",String(b.dataset.cat===active));
}
for(const [key,label] of Object.entries(categories)){
 const b=el("button","",label);b.type="button";b.dataset.cat=key;b.addEventListener("click",()=>{active=key;draw()});$("#filters").append(b);
}
$("#search").addEventListener("input",draw);
function github(path){return fetch("https://api.github.com/repos/"+path,{headers:{Accept:"application/vnd.github+json"},signal:AbortSignal.timeout(8000)}).then(async r=>{if(!r.ok)throw Error(String(r.status));return r.json()})}
function chooseRelease(list){
 if(!Array.isArray(list))throw Error("release response");
 return list.filter(x=>!x.draft&&isoDate(x.published_at)).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at))[0];
}
async function check(x){
 const repo=x[1], kind=x[8];
 const newest=chooseRelease(await github(repo+"/releases?per_page=20"));
 if(newest)return {kind:newest.prerelease?"preview":"release",date:newest.published_at,tag:safe(newest.tag_name||newest.name)};
 if(kind==="commit"){
  const c=(await github(repo+"/commits?per_page=1"))[0];
  if(isoDate(c?.commit?.committer?.date))return {kind:"commit",date:c.commit.committer.date,tag:safe(c.sha).slice(0,8)};
 }
 return {kind:"none"};
}
let busy=false;
function message(){
 if(!cache.at)return catalog.length+" pozycji · brak ostatniego sprawdzenia";
 return catalog.length+" pozycji · GitHub: "+when(cache.at)+(cache.failed?" · niedostępne źródła: "+cache.failed+" (zachowano poprzednie dane)":" · źródła sprawdzone");
}
async function refresh(force=false){
 if(busy)return;
 if(!force && cache.at && Date.now()-cache.at<(cache.failed?15*60e3:2*3600e3))return;
 if(force&&cache.at&&Date.now()-cache.at<45e3){$("#status").textContent=message()+" · sprawdzono przed chwilą";return}
 busy=true;$("#refresh").disabled=true;$("#status").textContent="Sprawdzam publiczne wydania na GitHubie…";
 let next=0,failed=0;const seen=Object.create(null);
 await Promise.all(Array.from({length:5},async()=>{
  while(next<live.length){
   const x=live[next++];
   try{seen[x[1]]=await check(x)}catch{failed++}
  }
 }));
 cache={at:Date.now(),failed,values:{...cache.values,...seen}};putCache();
 busy=false;$("#refresh").disabled=false;$("#status").textContent=message();draw();
}
$("#refresh").addEventListener("click",()=>refresh(true));
draw();$("#status").textContent=message();refresh();

