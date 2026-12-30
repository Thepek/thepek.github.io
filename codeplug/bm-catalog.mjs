// BrandMeister public talkgroup directory. No API key or user data required.
export const BM_API='https://api.brandmeister.network/v2/talkgroup';
const validId=v=>/^\d{1,8}$/.test(String(v))&&Number(v)>=1&&Number(v)<=16777214;
export function normalizeCatalog(data){
 const items=Array.isArray(data)?data:Object.entries(data??{});
 const unique=new Map();
 for(const item of items){
  const [id,label]=Array.isArray(item)?item:[item?.id??item?.Id??item?.tg??item?.number,item?.name??item?.Name];
  const name=typeof label==='string'?label:label?.Name??label?.name;
  if(validId(id)&&typeof name==='string'&&name.trim())unique.set(Number(id),name.trim());
 }
 return [...unique].sort((a,b)=>a[0]-b[0]);
}
const fold=s=>String(s).toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/\p{M}/gu,'');
export function searchCatalog(rows,query='',scope=''){
 const tokens=fold(query).trim().replace(/^tg\s*(?=\d)/,'').split(/\s+/).filter(Boolean);
 const filtered=rows.filter(([id,name])=>(!scope||String(id).startsWith(scope))&&tokens.every(token=>/^\d+$/.test(token)?String(id).startsWith(token):fold(id+' '+name).includes(token)));
 const exact=Number(tokens.length===1?tokens[0]:NaN);
 return filtered.sort((a,b)=>Number(b[0]===exact)-Number(a[0]===exact)||a[0]-b[0]);
}
export function canAddCatalogGroup(existing,id,max){
 if(existing.some(g=>validId(g.tg)&&Number(g.tg)===Number(id)))return 'duplicate';
 return existing.length>=max&&!existing.some(g=>!String(g.tg??'').trim()&&!String(g.name??'').trim())?'limit':'ok';
}
const cacheKey='codeplug-bm-catalog-v1';
function cached(){
 try{const c=JSON.parse(localStorage.getItem(cacheKey));const rows=normalizeCatalog(c?.rows);if(rows.length>=100)return {...c,rows,kind:'cache'};}catch{}
 return null;
}
export async function loadCatalog(onUpdate,fetcher=fetch){
 const cache=cached();if(cache)onUpdate({...cache,kind:'cache',loading:true});
 const request=async(url)=>{const res=await fetcher(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('HTTP '+res.status);return res.json();};
 const live=request(BM_API).then(data=>{const rows=normalizeCatalog(data);if(rows.length<100)throw Error('Invalid catalog');return {rows,date:new Date().toISOString(),kind:'live'};}).catch(()=>null);
 const backup=request('./bm-talkgroups.json').then(data=>{const rows=normalizeCatalog(data.rows??data);if(rows.length<100)throw Error('Invalid snapshot');return {rows,date:data.date,kind:'snapshot'};}).catch(()=>null);
 let fallback=cache,finished=false;
 const backupTask=backup.then(s=>{if(s&&(!fallback||String(s.date)>String(fallback.date)))fallback=s;if(!finished&&fallback)onUpdate({...fallback,loading:true});});
 const fresh=await live;
 if(fresh){finished=true;try{localStorage.setItem(cacheKey,JSON.stringify(fresh));}catch{}onUpdate({...fresh,loading:false});return;}
 await backupTask;finished=true;onUpdate(fallback?{...fallback,kind:fallback.kind==='snapshot'?'snapshot':'cache',loading:false}:{rows:[],date:'',kind:'error',loading:false});
}
