import urllib.request,re,sys,json,collections
from concurrent.futures import ThreadPoolExecutor
from lxml import html
BASE='https://www.aurora.nats.co.uk/htmlAIP/Publications/2026-12-24-AIRAC/html/eAIP/'
INDEX=BASE+'EG-AD-1.3-en-GB.html'
def get(u):
 for _ in range(3):
  try:return html.fromstring(urllib.request.urlopen(u,timeout=15).read())
  except Exception as ex:err=ex
 raise err
def clean(s):return ' '.join(s.split())
def spans(td):return [clean(x) for x in td.xpath('.//span[@class="SD"]/text()') if clean(x)]
def pub(td):return [x.strip() for x in td.xpath('.//span[@class="SD"][following-sibling::*[1][contains(text(),"VAL_FREQ_TRANS")]]/text()') if re.fullmatch(r'1[123]\d\.\d{3}',x.strip()) and 118<=float(x)<137]
def deg(x):return round((int(x[:-5])+int(x[-5:-3])/60+int(x[-3:-1])/3600)*(-1 if x[-1] in 'SW' else 1),6)
def carrier(f):
 k=int(f.replace('.','')); z=k%25
 return (k-z)*1000+{0:0,5:0,10:8333,15:16667}[z] if z in (0,5,10,15) else None
def airports():
 for r in get(INDEX).xpath('//tr'):
  c=r.xpath('./td')
  if len(c)!=6 or 'AD 2' not in c[5].text_content() or not spans(c[0]) or not spans(c[1]):continue
  code=spans(c[1])[0];n=spans(c[0])[0]
  if re.fullmatch(r'EG[A-Z]{2}',code) and code not in {'EGJA','EGJB','EGJJ','EGNS','EGZY'} and not re.search(r'\b(RAF|MILITARY)\b',n,re.I):yield code,n
def ad(it):
 c,loc=it;u=BASE+f'EG-AD-2.{c}-en-GB.html'
 try:d=get(u)
 except Exception as e:return c,[],str(e)
 coords=None
 for r in d.xpath('//tr'):
  a=r.xpath('./td')
  if len(a)<3 or 'ARP coordinates' not in clean(a[1].text_content()):continue
  p=re.search(r'(\d{6}[NS]).{0,120}?(\d{7}[EW])',a[2].text_content(),re.S)
  if p:coords=tuple(map(deg,p.groups()));break
 if not coords:return c,[],'no ARP'
 data=[];ids=set();names=collections.Counter();role=cs=''
 for r in d.xpath('//tr[.//span[contains(text(),"VAL_FREQ_TRANS")]]'):
  t=r.xpath('./td');fi=[i for i,x in enumerate(t) if pub(x)]
  if not fi:continue
  i=fi[0]
  if len(t)==7 and i==2:
   role=' / '.join(spans(t[0])) or role
   cs=' / '.join(spans(t[1])) or cs
  elif 0<i<3 and len(t)<7:cs=' / '.join(spans(t[i-1])) or cs
  else:continue
  for f in pub(t[i]):
   if f=='121.500' or any(k in (role+' '+cs).upper() for k in ('FIRE','ACARS','VDL','MILITARY')):continue
   op=next((b for a,b in [('APPROACH/TOWER','APP-TWR'),('ARRIVAL AND DEPARTURE INFORMATION','ATIS'),('ARRIVAL INFORMATION','ATIS ARR'),('DEPARTURE INFORMATION','ATIS DEP'),('DIRECTOR','DIR'),('GROUND','GND'),('DELIVERY','DEL'),('TOWER','TWR'),('RADAR','RADAR'),('APPROACH','APP'),('RADIO','RADIO'),('INFORMATION','AFIS' if role.startswith('AFIS') else 'ATIS')] if cs.endswith(a)),role.split()[0] if role else 'COM')
   if 'Lower Airspace Radar Service' in clean(t[i].text_content()):op='LARS'
   if (f,op) in ids or not carrier(f):continue
   ids.add((f,op)); names[op]+=1
   n=f'{c} {op}'+(f' {names[op]}' if names[op]>1 else '')
   data.append(dict(n=n[:16],lat=coords[0],lon=coords[1],rx=carrier(f),m='AM',loc=loc,designator=f,icao=c,source=u))
 return c,data,'' if data else 'no voice rows'
aps=list(dict(airports()).items());print('index',len(aps),file=sys.stderr)
out=[]; missing=[]
with ThreadPoolExecutor(12) as pool:
 for c,d,why in pool.map(ad,aps):
  if why:missing.append((c,why))
  else:out.extend(d)
print('missing',missing,file=sys.stderr)
print('airports',len(set(r['icao'] for r in out)),'rows',len(out),file=sys.stderr)
assert len(set(r['icao'] for r in out))>=50 and all(-11<r['lon']<3 and 49<r['lat']<61 for r in out)
json.dump(dict(source=INDEX,date='2026-12-24',scope='UK civil aerodromes in UK eAIP AD 1.3 / AD 2; excludes Crown dependencies, military-only, heliports, emergency, non-voice, and unlocated ACC sectors. Distance is to aerodrome ARP, not service coverage.',rows=out),sys.stdout,ensure_ascii=False,separators=(',',':'))
