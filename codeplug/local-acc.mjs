// A user-selected dataset is validated in the browser, never uploaded.
function shape(input){
 if(!Array.isArray(input)||!input.length||input.length>3000) return false;
 let vertices=0;
 return input.every(r=>Array.isArray(r)&&r.length>=4&&r.length<=5000
  &&(vertices+=r.length)<=12000&&r.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=45&&p[0]<=58&&p[1]>=10&&p[1]<=28)
  &&r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1]);
}
export function readSectorData(json){
 const src=Array.isArray(json?.rows)?json.rows:
 json?.type==='FeatureCollection'&&Array.isArray(json.features)?json.features.map(f=>{
  const g=f?.geometry,u=g?.coordinates, p=f?.properties;
  const rings=g?.type==='MultiPolygon'?u:g?.type==='Polygon'?[u]:null;
  return {...p,polygons:Array.isArray(rings)&&rings.every(r=>Array.isArray(r)&&r.length===1)?rings.map(r=>r[0]?.map(v=>Array.isArray(v)?[v[1],v[0]]:v)):null};
 }):null;
 if(!src||!src.length||src.length>1400)throw Error('ACC_FORMAT');
 const str=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
 let vertices=0;
 const rows=src.map(r=>{
  if(!r||!Number.isSafeInteger(r.rx)||r.rx<118000000||r.rx>=137000000||!shape(r.polygons))throw Error('ACC_FORMAT');
  vertices+=r.polygons.reduce((n,p)=>n+p.length,0);if(vertices>150000)throw Error('ACC_FORMAT');
  const n=str(r.n??r.name,75);if(!n)throw Error('ACC_FORMAT');
  return {rx:r.rx,n,polygons:r.polygons,designator:str(r.designator,20),loc:str(r.loc,100),note:str(r.note,130)};
 });
 return {rows};
}
