// Flags are UI decoration: neither CSV nor BIN/.ferrite receives symbols or changed names.
const uk=/\b(?:UK|United Kingdom|Great Britain|Wielka Brytania|Wielkiej Brytanii|Britain|British)\b/i;
const pl=/\b(?:PL|Poland|Polska|Polski|Polsce|Polskę|Polish)\b/i;
function countryMark(s){
 const a=String(s).search(uk),b=String(s).search(pl);
 return a>=0?(b>=0?(a<b?'both-uk':'both-pl'):'uk'):b>=0?'pl':'';
}
function directText(e){return [...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join(' ').trim();}
function mark(e,txt=directText(e)){
 const country=countryMark(txt);
 if(country)e.dataset.countryMark=country;else delete e.dataset.countryMark;
}
function flagOptionNames(){
 // OS-native select options cannot contain SVGs; keep their text readable and use native flag glyphs here.
 for(const opt of document.querySelectorAll('#country option')){
  const node=opt.firstChild;
  if(node?.nodeType!==3)continue;
  const s=node.data.replace(/🇬🇧\s*|🇵🇱\s*/gu,'');
  node.data=s.replace(new RegExp(uk.source,'gi'),m=>'🇬🇧 '+m).replace(new RegExp(pl.source,'gi'),m=>'🇵🇱 '+m);
 }
}
export function decorateCountryUI(){
 flagOptionNames();
 for(const b of document.querySelectorAll('button[data-ui-lang="pl"],#lang-pl'))b.dataset.countryMark="pl";
 for(const b of document.querySelectorAll('button[data-ui-lang="en"],#lang-en'))b.dataset.countryMark="uk";
 // Preserve the original Text nodes for both translation systems. Wrapping does not change the underlying form value.
 for(const label of document.querySelectorAll('#generator label')){
  for(const n of [...label.childNodes]){
   if(n.nodeType!==3||!countryMark(n.data))continue;
   const span=document.createElement('span');span.className='country-mark-text';label.insertBefore(span,n);span.append(n);mark(span);
  }
 }
 const selectors=[
 '#generator h2','#generator h3','#generator legend','#generator label span','#generator label strong',
 '#generator label small','#generator button','#generator summary','.pills span','.credit-kicker',
 'main a','#result #banks button','#result #banks strong','#result tbody tr td:first-child',
 '.m1hax-credit li','#m1hax-credit li'
 ];
 for(const e of document.querySelectorAll(selectors.join(',')))mark(e);
}
