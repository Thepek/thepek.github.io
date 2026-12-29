// Listener-friendly aliases, not official ATS call signs or operational boundaries.
// Sector IDs, frequencies, levels and polygons remain sourced from the UK AIS
// LAC/PC dataset. London group names corroborated by NATS sector-group diagram
// (ATC Disruption report, 3 July 2014, p. 9) and cross-checked against dataset
// geography. Uncertain mnemonic expansions use a geographic label or S-number.
export const UK_ACC_NAMES=Object.freeze({
 EGPX29G:'Manchester S29', EGPXANT:'Antrim', EGPXBDS:'Borders',
 EGPXCNN:'Scot Central N', EGPXCNS:'Scot Central S', EGPXCNT:'Scot Central',
 EGPXEE:'Scottish East', EGPXGRP:'Grampian', EGPXGWN:'Galloway North',
 EGPXGWS:'Galloway South', EGPXHLN:'Hebrides Low', EGPXHUE:'Humber East',
 EGPXHUN:'Hebrides High', EGPXHUW:'Humber West', EGPXIOM:'Isle of Man',
 EGPXMOH:'Moray High', EGPXMOL:'Moray Low', EGPXN:'Manchester North',
 EGPXPEN:'Pennines', EGPXRAE:'Rathlin East', EGPXRAW:'Rathlin West',
 EGPXSOL:'Solway', EGPXSTF:'Midlands Stafa', EGPXTAY:'Tay',
 EGPXTLN:'Talla North', EGPXTLS:'Talla South', EGPXTNT:'Trent Midlands',
 EGPXTYN:'Tyne', EGPXTYNFIS:'Tyne FIS', EGPXWAL:'Wallasey', EGPXWES:'Scottish West',
 EGTT01LUW:'London Upper W', EGTT02LUE:'London Upper E',
 EGTT03LKS:'Lakes S03', EGTT04LKS:'Lakes S04', EGTT05BCN:'Brecon S05',
 EGTT06BHD:'Berry Head S06', EGTT07WIR:'Wirral S07', EGTT08STU:'Wales S08',
 EGTT09LND:'Lands End S09', EGTT10NOR:'North Sea S10', EGTT11NOR:'North Sea S11',
 EGTT12CLE:'Clacton S12', EGTT13CLW:'Clacton S13', EGTT14CLW:'Clacton S14',
 EGTT15DVR:'Dover S15', EGTT16DVR:'Dover Coast S16', EGTT17LYD:'Lydd S17',
 EGTT18SFD:'Seaford S18', EGTT19HRE:'Worthing S19', EGTT20HRW:'Hurn West S20',
 EGTT21HRL:'Hurn Low S21', EGTT22HRM:'Hurn Mid S22', EGTT23BRS:'Bristol S23',
 EGTT24LUN:'London Upper N', EGTT25LMW:'London Middle W', EGTT26LME:'London Middle E',
 EGTT28DTN:'Daventry S28', EGTT34DTN:'Daventry S34', EGTT35PEM:'Pembroke S35',
 EGTT36EXE:'Exeter S36', EGTTDTS:'Daventry 27/32'
});
export const sectorKey=s=>String(s).replace(/\d$/,'');
export function friendlyAccRows(rows){
 const selected=new Map(),out=[];
 for(const r of rows){
  if(r.group!=='UK ACC'||r.m!=='AM'){out.push(r);continue;}
  const sector=sectorKey(r.n),key=sector+'|'+r.rx;
  // Do not consolidate unfamiliar identifiers: preserve the original data.
  if(!UK_ACC_NAMES[sector]){out.push(r);continue;}
  let x=selected.get(key);
  if(!x){x={...r,accSector:sector,accIds:[],accNotes:[]};selected.set(key,x);out.push(x);}
  if(!x.accIds.includes(r.n))x.accIds.push(r.n);
  if(r.note&&!x.accNotes.includes(r.note))x.accNotes.push(r.note);
 }
 const names=new Map();
 for(const r of selected.values())names.set(r.accSector,(names.get(r.accSector)||0)+1);
 const sequence=new Map(),used=new Set(out.filter(x=>x.group==='UK ACC'&&!x.accSector).map(x=>x.name));
 for(const r of out){
  if(!r.accSector)continue;
  const label=UK_ACC_NAMES[r.accSector],ordinal=(sequence.get(r.accSector)||0)+1;
  sequence.set(r.accSector,ordinal);
  let tail=names.get(r.accSector)>1?' '+ordinal:'',name=label.slice(0,16-tail.length).trimEnd()+tail,i=2;
  while(used.has(name)){tail=' '+i++;name=label.slice(0,16-tail.length).trimEnd()+tail;}
  used.add(name);r.name=name;
  const official=r.accNotes.length?r.accNotes.join('; '):r.accIds.join(', ');
  const center=r.accSector.startsWith('EGTT')?'London Control':'Scottish Control';
  const description=center+' · '+official;
  r.description=[description,description];r.note=official;
 }
 return out;
}
