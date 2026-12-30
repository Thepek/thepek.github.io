// Codeplug Foundry form state. User-entered values only; no files or generated codeplugs.
export const SETTINGS_KEY='codeplugfoundry-last-form-v1';
const fieldOk=e=>!['file','password','hidden','button','submit','reset','image'].includes(e.type);
const isCheck=e=>e.type==='checkbox'||e.type==='radio';
const validRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
export function formControls(form){
 const out=new Map();
 for(const e of form.querySelectorAll('input,select,textarea')){
  if(!fieldOk(e))continue;
  let key=e.id?'id:'+e.id:e.dataset.mode?'mode:'+e.dataset.mode:e.dataset.m1hax?'m1hax:'+e.dataset.m1hax:null;
  if(!key&&isCheck(e)){const group=e.closest('#airport-uk-choices,#airport-pl-choices');if(group)key=group.id+':'+e.value;}
  if(key)out.set(key,e);
 }
 return out;
}
export function restoreValue(e,v){
 if(isCheck(e)){if(typeof v==='boolean')e.checked=v;return;}
 if(typeof v!=='string')return;
 if(e.tagName==='SELECT'&&!Array.from(e.options).some(o=>o.value===v))return;
 e.value=v;
}
export function collectFields(form){return Object.fromEntries([...formControls(form)].map(([k,e])=>[k,isCheck(e)?e.checked:e.value]));}
export function restoreFields(form,fields){
 if(!validRecord(fields))return;
 for(const [key,e] of formControls(form)){if(!Object.hasOwn(fields,key))continue;let v=fields[key];
  if(key==='id:format'&&v==='capplus')v='cap';
  restoreValue(e,v);
 }
}
export function loadSaved(storage){
 try{const value=JSON.parse(storage.getItem(SETTINGS_KEY));return value?.version===1&&validRecord(value.fields)?value:null;}catch{return null;}
}
export function saveSaved(storage,state){
 try{storage.setItem(SETTINGS_KEY,JSON.stringify({...state,version:1}));return true;}catch{return false;}
}
export function forgetSaved(storage){
 try{storage.removeItem(SETTINGS_KEY);return true;}catch{return false;}
}
export function validSavedCities(rows,country){
 const box=country==='pl'?[49,54.9,14.1,24.2]:[49,61,-11,3];
 if(!Array.isArray(rows))return [];
 return rows.filter(r=>Array.isArray(r)&&typeof r[0]==='string'&&r[0].trim()&&Number.isFinite(r[1])&&Number.isFinite(r[2])&&r[1]>=box[0]&&r[1]<=box[1]&&r[2]>=box[2]&&r[2]<=box[3]).map(r=>r.slice(0,3));
}
