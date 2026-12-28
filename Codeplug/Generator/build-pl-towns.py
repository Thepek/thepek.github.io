"""Build a compact gazetteer from GeoNames PL.zip (CC BY 4.0)."""
import collections, json, sys, unicodedata, zipfile
def fold(s):
 return ''.join(c for c in unicodedata.normalize('NFD',s.casefold().replace('ł','l')) if not unicodedata.combining(c))
groups=collections.defaultdict(list)
with zipfile.ZipFile(sys.argv[1]) as z:
 for line in z.read('PL.txt').decode().splitlines():
  r=line.split('\t')
  if len(r)<19 or r[6]!='P' or r[8]!='PL':continue
  if not (r[7] in ('PPLC','PPLA','PPLA2','PPLA3','PPLA4') or r[7]=='PPL' and int(r[14] or 0)>=700):continue
  if r[7]=='PPLC' and r[1]=='Warsaw':r[1]='Warszawa'
  groups[fold(r[1])].append((r[1],round(float(r[4]),5),round(float(r[5]),5),r[10],int(r[14] or 0)))
prov=dict(zip(['72','73','74','75','76','77','78','79','80','81','82','83','84','85','86','87'],['dolnośląskie','kujawsko-pomorskie','łódzkie','lubelskie','lubuskie','małopolskie','mazowieckie','opolskie','podkarpackie','podlaskie','pomorskie','śląskie','świętokrzyskie','warmińsko-mazurskie','wielkopolskie','zachodniopomorskie']))
out=[]
for g in groups.values():
 for n,la,lo,a,pop in g:
  label=n
  if len(g)>1:
   label += ' ('+prov.get(a,a)
   if sum(x[3]==a for x in g)>1:label+=f', {la:.3f}, {lo:.3f}'
   label+=')'
  out.append([label,la,lo])
out.sort(key=lambda r:fold(r[0]))
assert len(out)>1000 and len({x[0] for x in out})==len(out)
assert all(any(x[0]==n for x in out) for n in ('Warszawa','Łomianki','Gdańsk','Łódź','Kraków','Wrocław'))
json.dump(out,sys.stdout,ensure_ascii=False,separators=(',',':'))
