from pathlib import Path
import csv,hashlib,zipfile
note=Path('assembly-note.txt').read_text()
assert all(x in note for x in ('Veetr Air','JLC04161H-7628','Economic PCBA','0.23 mm width','0.17 mm main gap','1.25 +/-0.05'))
assert not any(x in note for x in ['JLC3413','3313','Do not substitute 7628'])
for row in Path('checks/SHA256.txt').read_text().splitlines():
 digest,path=row.split()
 assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==digest,path
with zipfile.ZipFile('order/Veetr-Air.zip') as z:
 assert z.testzip() is None and len(z.namelist())==12
bom=list(csv.reader(open('order/Veetr-Air-BOM.csv')))[1:]
refs=[r for _,rs,_,_ in bom for r in rs.split(',')]
loc=list(csv.reader(open('order/Veetr-Air-CPL.csv')))[1:]
assert len(set(x[-1] for x in bom))==len(bom)==53
assert len(refs)==len(set(refs))==111 and sorted(refs)==sorted(x[0] for x in loc)
assert all(x[3]=='Top' for x in loc)
assert {'J1','J2','J3','J4','Y1','U9'}<=set(refs) and not {'J5','U6'}.intersection(refs)
parts=list(csv.DictReader(open('Veetr-Air/bom.csv')))
expected={x['Ref'] for x in parts if not x['Ref'].startswith(('TP','JP','H')) and x['Ref'] not in ('U6','J5')}
assert expected==set(refs)
print('Veetr-Air: note, 3 checksums, 12 files, 53 part types, 111 top placements OK')
from sexpdata import loads
def entries(row,key):
 return [z for z in row if isinstance(z,list) and str(z[0])==key]
def field(row,key):
 return entries(row,key)[0][1:]
pcb=loads(Path('Veetr-Air/Veetr-Air.kicad_pcb').read_text())
fps={field(f,'property')[1]:f for f in entries(pcb,'footprint')}
for i in range(1,6):
 f=fps['JP'+str(i)]
 assert field(f,'net_tie_pad_groups')==['1, 2']
 assert len(entries(f,'pad'))==2 and all('Paste' not in str(field(p,'layers')) for p in entries(f,'pad'))
 assert field(entries(f,'fp_line')[0],'layer')==field(f,'layer')
assert next(r for r in loc if r[0]=='D8')[4]=='270'
for ref in ('U11', 'U12'):
    assert float(next(r for r in loc if r[0]==ref)[4])==270
assert next(r for r in bom if r[-1]=='C2286')[1]=='D8'
import math
for f in fps.values():
 x,y,*a=field(f,'at')
 t=math.radians(-(a or [0])[0])
 for p in entries(f,'pad'):
  if 'hole' not in str(p[2]):continue
  u,v=field(p,'at')[:2]
  X=x+math.cos(t)*u-math.sin(t)*v
  Y=y+math.sin(t)*u+math.cos(t)*v
  margin=max(field(p,'size'))/2+.5
  assert X<79-margin or X>97+margin or Y<64-margin or Y>82+margin,(X,Y)
print('5 copper links without paste, D8 CPL, ID area clear of through-hole pads')
assert any(row[1]=='J6' and row[-1]=='C5375986' for row in bom)
holder=fps['J6']
assert field(holder,'at')==[110,111.5]
assert next(row for row in loc if row[0]=='J6')[1:]==['110.0','-111.5','Top','270.0']
assert {pad[1]:(field(pad,'at'),field(pad,'net')) for pad in entries(holder,'pad')}=={'1':([0,-8],['/VBAT']),'2':([0,8],['/GND'])}
