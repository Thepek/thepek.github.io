"""NATS operational UK Area Control zones (26-Nov-2026), transformed for RX-only selection."""
import json, math, sys, zipfile
from decimal import Decimal
from functools import partial
from xml.etree import ElementTree as ET
from collections import Counter
def direct(lat,lon,brg,d):
 p,l,b=map(math.radians,(lat,lon,brg));k=d/6371008.8
 q=math.asin(math.sin(p)*math.cos(k)+math.cos(p)*math.sin(k)*math.cos(b))
 t=l+math.atan2(math.sin(b)*math.sin(k)*math.cos(p),math.cos(k)-math.sin(p)*math.sin(q))
 return [math.degrees(q),math.degrees(t)]
SRC='https://nats-uk.ead-it.com/cms-nats/opencms/en/Publications/digital-datasets/index.html'
with zipfile.ZipFile(sys.argv[1]) as z:
 root=ET.fromstring(z.read(next(n for n in z.namelist() if '_FULL_' in n and n.endswith('.xml'))))
N={'a':'http://www.aixm.aero/schema/5.1','g':'http://www.opengis.net/gml/3.2'}; L='{http://www.w3.org/1999/xlink}href'
T=lambda e,p:e.findtext(p,namespaces=N); F=lambda e,p:e.findall(p,N)
D=lambda k:{T(e,'g:identifier'):e.find('.//a:'+k+'TimeSlice',N) for e in F(root,'.//a:'+k)}
spaces=D('Airspace'); frequencies=D('RadioCommunicationChannel'); data=[]
def freq(s,mode):
 khz=int(Decimal(s)*1000)
 if mode=='VHF':return khz*1000
 assert mode=='VHF_833'
 return (khz-khz%25)*1000+{5:0,10:8330,15:16670}[khz%25]
def polygons(a):
 for ext in F(a,'.//g:exterior'):
  ring=[]
  for seg in F(ext,'.//g:segments/*'):
   ps=F(seg,'.//g:pos')
   if any(p.attrib.get('srsName','').endswith('3395') for p in ps):
    assert len(ps)==2 # Adjacent geodesic segments repeat its endpoints in EPSG:4326.
    continue
   pts=[list(map(float,p.text.split())) for p in ps]
   if seg.tag.endswith('ArcByCenterPoint'):
    lat,lon=pts[0]
    start=float(T(seg,'g:startAngle')); end=float(T(seg,'g:endAngle')); delta=(end-start+180)%360-180
    radius=float(T(seg,'g:radius'))*1852
    count=math.ceil(abs(delta)/2)
    pts=[direct(lat,lon,start+delta*i/count,radius) for i in range(count+1)]
   for pair in pts:
    assert len(pair)==2 and 40<pair[0]<66 and -22<pair[1]<10, pair
    p=[round(v,4) for v in pair]
    if not ring or p!=ring[-1]:ring.append(p)
  if ring[0]!=ring[-1]:ring.append(ring[0])
  assert len(ring)>=4
  yield ring
for service in D('AirTrafficControlService').values():
 for ar in F(service,'a:clientAirspace'):
  a=spaces[ar.get(L).removeprefix('urn:uuid:')]; name=T(a,'a:name'); area=T(a,'a:designator')
  loc=T(service,'.//a:callSign')+' · '+name
  rings=list(polygons(a)); assert rings
  lo=a.find('.//a:lowerLimit',N); hi=a.find('.//a:upperLimit',N)
  def vert(e):
   if e is None or e.text is None:return '?'
   u=e.attrib.get('uom')
   return 'FL'+e.text if u=='FL' else e.text+' '+str(u)
  for ch in F(service,'a:radioCommunication'):
   c=frequencies[ch.get(L).removeprefix('urn:uuid:')]
   f=T(c,'a:channel') or T(c,'a:frequencyTransmission'); rx=freq(f,T(c,'a:mode'))
   assert 118000000<=rx<137000000
   data.append(dict(n=area,rx=rx,designator=f,loc=loc,note='Sektor '+area+' · '+vert(lo)+'–'+vert(hi),polygons=rings))
assert len(data)==135 and len({(d['n'],d['rx']) for d in data})==135
assert len({d['rx'] for d in data})==58
data.sort(key=lambda d:(d['n'],d['rx']))
json.dump(dict(source=SRC,date='2026-11-26',coverageNote='ACC UK: sektory operacyjne London Area i Prestwick; bez obszarów przekazanych innym jednostkom.',rows=data),sys.stdout,ensure_ascii=False,separators=(',',':'))
