# SPDX-License-Identifier: AGPL-3.0-only
# Derived Mapy73 data. Source snapshot: bec68ec6d274f9a87a8cffc27b8979e4bb9e3ff6.
import json,re,sys,zipfile,concurrent.futures,subprocess
from decimal import Decimal
from pathlib import Path
import yaml
from lxml import html
src='https://github.com/Hotel-Foxtrot-Tango-Echo/przemienniki-mapy73pl'
state={'3':'testing','4':'operational','5':'unknown'}
trans={'działający':'operational','testy':'testing','nieznany':'unknown','wyłączony':'off','budowany':'building','planowany':'planned'}
def hz(f):return int(Decimal(str(f))*1000000) if f is not None else 0
def band(f):return 144000000<=f<=146000000 or 430000000<=f<=440000000
def values(q,k):return list(dict.fromkeys(str(t[k]).strip() for t in q.get('t',[]) or [] if k in t and str(t[k]).strip()))
def public_list(arg):
 m,slug=arg;url='https://mapy73.pl/repeaters-list/pl/'+slug+'/'
 h=html.fromstring(subprocess.check_output(['curl','-fsSL','--max-time','10',url]))
 d={}
 for row in h.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," m73pl-list__line ")]'):
  ns=row.xpath('./*[contains(@class,"m73pl-accent")]/text()');ts=row.xpath('./mapy73pl-repeater-info-status/text()');fs=re.findall(r'(\d+\.\d+)\s*MHz',row.text_content())
  s=trans.get(' '.join(ts).strip().lower())
  if ns and len(fs)==1 and s:d[m,ns[0].strip(),hz(fs[0])]=s
 if not d:raise ValueError(url)
 return m,d
live={};checked=[]
if '--live' in sys.argv:
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as p:
  for f in concurrent.futures.as_completed([p.submit(public_list,t) for t in [('FM','fm'),('YSF','c4fm-fusion'),('DMR','dmr'),('D-STAR','d-star')]]):
   try:m,x=f.result();live.update(x);checked.append(m)
   except Exception as e:print(e,file=sys.stderr)
D={}
with zipfile.ZipFile(sys.argv[1]) as z:
 commit=z.comment.decode()
 for f in sorted(z.namelist()):
  if '/!dziedzictwo-narodowe/' not in f or not f.endswith('.yaml'):continue
  name=Path(f).stem;r=re.fullmatch(r'SR([1-9])[A-Z0-9]+',name)
  if not r:continue
  d=yaml.safe_load(z.read(f));district=int(r[1]); banks=d.get('x') or {};sites=d.get('h') or {}
  def add(a,b,m,cross=False):
   u=a.get('rx') or {};v=b.get('tx') or {};tx=hz(u.get('f'));rx=hz(v.get('f'))
   h=sites.get(b.get('h')) or {};la,lo=h.get('a'),h.get('o')
   if not(isinstance(la,(int,float)) and isinstance(lo,(int,float)) and 48<=la<=56 and 13<=lo<=26 and band(rx) and band(tx) and rx!=tx):return
   st=state.get(str(a.get('s')),'off');t=state.get(str(b.get('s')),'off')
   if cross:
    if t not in state.values() or st not in state.values():return
    if t!=st:st='unknown'
   else:st=live.get((m,name,rx),st)
   if name=='SR5WB' and m=='DMR' and (m,name,rx) not in live:st='unknown'
   if st not in state.values():return
   x=dict(n=name,district=district,lat=round(la,7),lon=round(lo,7),rx=rx,tx=tx,m=m,loc=h.get('p',''),status=st,lock=cross or st!='operational' or m!='FM')
   if m=='FM':
    tone=values(u,'c')
    if len(tone)==1:x['tone']=tone[0]
    if len(tone)>1 or values(u,'d') or any('b' in t for t in u.get('t',[]) or []):x['lock']=True;x['note']='Potwierdź ton dostępu.'
   if m=='DMR':
    c=values(u,'f')
    if len(c)==1 and c[0].isdigit() and int(c[0])<=15:x['cc']=int(c[0])
    if name=='SR5DMR':x['cc']=5;x['note']='CC5 wg RadioID; pole opisowe podaje CC1.'
    for k,j in [('e1','tg1'),('e2','tg2')]:
     q=[int(y) for y in a.get(k,[]) or [] if str(y).isdigit()]
     if q:x[j]=q
   if m=='D-STAR' and name in ('SR5RK','SR5UOS','SR5UVR','SR5UZQ'):
    x['rpt1']=name.ljust(7)+'B'
    if name=='SR5UVR':x['rpt2']=name.ljust(7)+'G'
   if cross:x['note']='Cross-band; para do sprawdzenia.'
   key=(name,m,rx,tx)
   if key not in D or (D[key]['status']!='operational' and st=='operational'):D[key]=x
  for l in banks.values():
   for b in l or []:
    t=b.get('t') or ''
    for c,m in [('adijk','FM'),('e','DMR'),('g','YSF'),('b','D-STAR'),('m','M17')]:
     if set(t)&set(c):add(b,b,m)
  for path in d.get('r') or []:
   ib,ix=next(iter(path[0].items()));a=banks[ib][ix]
   if not set(a.get('t') or '')&set('adijk'):continue
   for ref in path[1:]:
    ob,ox=next(iter(ref.items()))
    if {ib,ob}=={'2m','70cm'}:add(a,banks[ob][ox],'FM',cross=True)
for (name,m,rx,tx),r in list(D.items()):
 if name=='SR5UOS' and m=='DMR' and rx==438912500 and r['status']=='operational':
  D.setdefault((name,'YSF',rx,tx),dict({k:r[k] for k in ('n','district','lat','lon','rx','tx','loc','status')},m='YSF',lock=True,note='C4FM wg opiekuna; DG-ID nieznany',ref='https://sp5kvw.pl/sr5uos'))
# TX is available only with an explicit CC, unambiguous TG260 slot and the user's DMR ID.
for r in D.values():
 if (r['m']=='DMR' and r['status']=='operational' and r['n']!='SR5DMR'
     and isinstance(r.get('cc'),int) and 0<=r['cc']<=15
     and ((260 in r.get('tg1',[])) != (260 in r.get('tg2',[])))):
  r['txDmr']=True
R=sorted(D.values(),key=lambda r:(r['district'],r['n'],r['m'],r['rx']))
assert {x['district'] for x in R}==set(range(1,10))
json.dump(dict(source=src,date='2026-12-28',sourceCommit=commit,license='AGPL-3.0-only',checkedModes=sorted(checked),rows=R),sys.stdout,ensure_ascii=False,separators=(',',':'))
print(len(R),'rows',sum(r['status']=='operational' for r in R),'operational',checked,file=sys.stderr)
