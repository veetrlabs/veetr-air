"""Parametric fit samples in mm. XY origin lower left, Z from wall towards viewer."""
import numpy as np, struct
from manifold3d import Manifold as M
def box(x,y,z,a,b,c):return M.cube([a,b,c]).translate([x,y,z])
def cyl(x,y,z,r,h):return M.cylinder(h,r,quality=48).translate([x,y,z])
def rounded(x,y,z,w,h,d,r):
 return box(x+r,y,z,w-2*r,h,d)+box(x,y+r,z,w,h-2*r,d)+sum((cyl(i,j,z,r,d) for i in [x+r,x+w-r] for j in [y+r,y+h-r]),M())
def save(m,name,single=True):
 print(m.status(),len(m.decompose()),[a.volume() for a in m.decompose()][:4])
 assert str(m.status()).endswith('No error') and (not single or len(m.decompose())==1)
 mesh=m.to_mesh();t=mesh.vert_properties[mesh.tri_verts,:3]
 from collections import Counter
 edges=Counter((tuple(a),tuple(b)) for tri in t for a,b in zip(tri,tri[[1,2,0]]))
 assert all(n==1 and edges[b,a]==1 for (a,b),n in edges.items()),name
 n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); l=np.linalg.norm(n,axis=1)
 assert l.min()>0
 with open(name+'.stl','wb') as f:
  f.write(bytes(80)+struct.pack('<I',len(t)))
  for v,k in zip(t,n/l[:,None]): f.write(struct.pack('<12fH',*k,*v.flatten(),0))
 print(name,len(t),'triangles',round(m.volume()/1000,1),'cm3')
def block(x,y,z,w,h,d):return box(x-w/2,y-h/2,z,w,h,d)
def keep(length):
 # Separate flat PETG finger, with clearance for an M2 screw.
 return (cyl(0,0,0,2.7,2)+box(-2.7,0,0,5.4,length,2))-cyl(0,0,-1,1.15,4)
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
# XY lower left. Connector edge y=3.0. PCB top z=9.6.
w,h,z=117.8,96,30.8
# Air PCB origin in housing (12,78), Y increases away from connector edge.
import csv,re
src=Path(__file__).resolve().parents[1]/'pcb/Veetr-Air'
board=(src/'Veetr-Air.kicad_pcb').read_text()
parts={r['Ref']:r for r in csv.DictReader(open(src/'bom.csv'))}
def xy(ref):
 m=re.search(r'\(at ([.0-9]+) ([.0-9]+)(?: [0-9.-]+)?\)[^()]*?(?:\(descr [^\n]+\)\s*)?(?:\(tags [^\n]+\)\s*)?\(property "Reference" "'+ref+'"',board)
 return round(12+float(m[1])-60,3),round(78-(float(m[2])-50),3)
bx,by=xy('SW2')
assert (bx,by)==(32,59.2) and parts['SW2']['Footprint']=='Veetr28:TS-1187A-C-E-B'
assert xy('J2')==(38.8,74)
print('SW2',bx,by,'Z 12.10 nominal')
az,ax=16.5,1.2
def swing(m,deg):
 return m.translate([-ax,0,-az]).rotate([0,-deg,0]).translate([ax,0,az])
def section(points,y,length):
 return M.hull_points(np.array([(x,b,Z) for x,Z in points for b in (y,y+length)],float))
# 40 mm service bay below the connector edge. Keep board and display datums.
front=-40
def shell(depth):
 return rounded(5.2,front,0,w,h-front,az,5)-rounded(7.2,front+2,depth,w-4,h-front-4,az,3)
base=shell(2)
lid=shell(2.2).mirror([0,0,1]).translate([0,0,33])
# 0.6 mm perimeter slit. Four 1 mm wide x 0.8 mm thick webs per cover.
# Floor covers stay flush outside. Edge covers split at the lid seam.
ports=[(25,16,5.8,20),(44,21.2,8.7,27),(77.4,16,9,23)]
floor_cuts=M()
edge_cuts=M()
for x,width,lo,hi in ports:
 left=x-width/2
 floor=box(left,-34,-1,width,28,4)
 floor_cuts+=floor
 base-=floor
 base+=box(left+.6,-33.4,0,width-1.2,26.8,1.2)
 for X in (left,left+width):
  for Y in (-29,-12):
   base+=box(X-.9,Y,0,1.8,1,.8)
 edge=box(left,front-1,lo,width,4,hi-lo)
 edge_cuts+=edge
 base-=edge
 lid-=edge
 for bottom,top,is_base in [(lo+.6,az,True),(az,hi-.6,False)]:
  cover=box(left+.6,front,bottom,width-1.2,1.2,top-bottom)
  # Support each half from the solid wall during flat printing.
  for X in (left+1.1,left+width-2.1):
   cover+=box(X,front,lo-.3 if is_base else hi-.9,1,.8,1.2)
  if is_base:base+=cover
  else:lid+=cover
# Cable tie slots in the bay, independent of the board.
for x in (58,66):base-=box(x,-18,-1,2,5,4)
for ref in ('H1','H2','H3','H4'):
 x,y=xy(ref)
 base+=cyl(x,y,1.9,2.95,6.1)+cyl(x,y,7.9,1.08,1.6)
 lid+=cyl(x,y,9.85,2.55,21.1)
# Hinge. 2 interlocking double-ended trunnions. Open flat for printing.
def shaft(y,length,r,R):
 return M.cylinder(length,r,R,quality=48).rotate([-90,0,0]).translate([ax,y,az])
def lug(y,length):
 # 45 degree support below the barrel, clipped at the parting plane
 root=section([(6.7,4.0),(6.7,az),(ax-3.35,az)],y,length)
 return root+shaft(y,length,3.35,3.35)
hinge_inset=23  # measured to the centre of each 10 mm lid lug
for centre in (front+hinge_inset,h-hinge_inset):
 y=centre-5
 for b in (y-6.5,y+10.5):
  base+=lug(b,6)
 # sockets and tapered pins, 0.5 axial gap and ~0.39 normal gap
 base-=shaft(y-3.3,3.3,0,3.3)+shaft(y+10,3.3,3.3,0)
 mid=lug(y,10).mirror([0,0,1]).translate([0,0,33])
 lid+=mid+shaft(y-2.7,2.8,0,2.8)+shaft(y+9.9,2.8,2.8,0)
# Latches spring outwards. Two catches on the edge opposite the hinge.
tabs=[]
for centre in (front+hinge_inset,h-hinge_inset):
 y=centre-5  # centre the 10 mm latch and its matching lid catch
 base+=section([(122.0,0),(125.7,0),(125.7,7),(124.1,7),(122.0,5)],y,10)
 tab=box(124.1,y,4.8,1.6,10,17.5)
 tab+=section([(124.3,18.3),(123.05,19.1),(123.05,19.7),(124.3,21.3)],y,10)
 # thumb ridge
 tab+=section([(125.5,19.7),(126.55,20.9),(126.55,22.3),(125.5,22.3)],y,10)
 tabs.append(tab.translate([0,0,2]))
 lid+=section([(122.7,15),(123.8,16.3),(123.8,18.35),(122.7,18.85)],y+.25,9.5).translate([0,0,2])
# Engrave the sail and URL into the print-bed side. Leave 1.6 mm of roof.
import json
from manifold3d import CrossSection
# Lato Bold outlines in font units (see ../firmware/Lato-OFL.txt).
letters=json.loads(Path('air.veetr.org.json').read_text())
word=CrossSection([np.array(path[::-1],float)*.005 for path in letters])
assert len(word.decompose())==14, 'Check lettering and counters'
# Monochrome adaptation of public/favicon.svg. Widen the mast gap and
# combine the two thin wakes so the recess can bridge on the first layers.
def cubic(a,b,c,d):
 t=np.linspace(0,1,17)[:,None]
 return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t**2*c+t**3*d
def emblem(points):
 path=(np.array(points)-[170,320])*[.054,-.054]
 if np.sum(path[:,0]*np.roll(path[:,1],-1)-path[:,1]*np.roll(path[:,0],-1))<0:
  path=path[::-1]
 return CrossSection([path])
port=emblem([*cubic([99,247],[118,179],[141,108],[155,68]),[163,48],[163,207]])
starboard=emblem([[177,206],*cubic([177,29],[210,76],[228,136],[234,181])])
hull=emblem([*cubic([104,264],[131,240],[165,219],[201,206]),
             *cubic([201,206],[214,210],[230,217],[242,226])[1:],
             *cubic([242,226],[211,265],[157,285],[105,289])[1:]])
# Tilt the elliptical wake with the bow.
arc=np.linspace(-.75,np.pi+.75,96)
def wake(rx,ry):
 x=rx*np.cos(arc)
 return np.column_stack((170+x,268+ry*np.sin(arc)-.085*x))
ripple=emblem(np.vstack((wake(125,53),wake(112,40)[::-1])))
sail=port+starboard+hull+ripple
assert len(sail.decompose())==4
mark=sail+word.translate([9.5,2])
left,low,right,high=mark.bounds()
mark=mark.translate([5.2+w/2-(left+right)/2,-13-(low+high)/2])
lid-=mark.extrude(.8).translate([0,0,32.4])
cx,cy=54,36.8
# 12956, FPC left. Active area centre approx +3.7 mm from PCB centre.
lid-=rounded(cx+3.7-34.75,cy-15.6,z-1,69.5,31.2,5,1.25)
# Removable display carriers bridge the board edges. Bond to base columns
# after installing the PCB, using 0.2 mm adhesive. Keep screwless lid free.
rails=[]
for x,side in [(11.75,-1),(96.25,1)]:
 rail=block(x,cy,18.3,5.6,47,2)
 for y in (15.8,57.8):
  xx=x+side*2
  base+=block(xx,y,1.9,3.3,6,16.2)
  rail+=block(xx,y,18.3,3.3,6,2)
 for y in (20.3,53.3):
  rail+=cyl(x,y,20.2,2.55,2.8)
 rails.append(rail)
# Flexure. Slot around 3 sides, mark pressure spot with a shallow annular groove.
for x in (bx-3.7,bx+3):lid-=box(x,56.5,30.0,.7,28,4)
lid-=box(bx-3.7,56.5,30.0,7.4,.7,4)
lid-=box(bx-3,57.2,30.0,6,27.3,1.4)
lid-=cyl(bx,60.2,32.6,2.35,.8)-cyl(bx,60.2,32.4,1.5,1.1)
def stem(gap):
 # 0.0-0.8 mm selectable free play, compensates for arc of tongue
 def slab(y0,y1,z0,z1,width):
  return [(x,y,Z) for x in (bx-width/2,bx+width/2) for y,Z in [(y0,z0),(y1,z0),(y0,z1),(y1,z1)]]
 return M.hull_points(np.array(slab(57.6,61.6,31.35,31.6,4.4)+slab(by-1.1,by+.7,12.1+gap,12.5+gap,2.2)))
key=stem(.4)
lid+=key
# Rear panel bulkhead, nominal 6.6 mm through-hole in 2 mm PETG.
def rf(y,r,length):
 return M.cylinder(length,r,quality=48).rotate([-90,0,0]).translate([23.1,y,10])
base-=rf(h-3,3.3,4)
envelopes=dict(pcb=box(12,3,8,84,75,1.6),module=block(28,71.05,9.6,13.2,12.5,2.55),
 socket=block(23.1,75.75,12.15,3.8,3,2.0),
 epaper_jst=block(45.8,74,9.6,20,7,15),
 usb=box(18,-15,6.5,14,18,9.8),lan=box(34,-20,9.6,18.9,44.1,16),
 serv=block(79,10.2,9.6,12.7,13.6,12.65),wires=box(71,-17,12,12.8,20.4,8),
 converter=block(64.5,46,9.6,22.8,13.0,11.6),
 header=block(16,39.11,9.6,2.54,20.32,11),display=block(cx,cy,26,89.5,38,4),
 driver=block(cx,cy,22.9,66,23,3.1),plug=box(92.0,26.3,20.8,15.0,21,5.2),
 fpc=box(8.0,27.8,22.5,7,18,3.5))
import math
envelopes['SW2']=block(bx,by,9.6,5.1,5.1,2.5)
envelopes['SW1']=block(*xy('SW1'),9.6,5.1,5.1,2.5)
envelopes['J6']=block(*xy('J6'),9.6,15.4,16.5,4.3)
# through-hole clearance for 4 locating pegs
for ref in ('H1','H2','H3','H4'):envelopes['pcb']-=cyl(*xy(ref),7,1.35,4)
def clear(a,b,label):
 v=(a^b).volume()
 assert v<.0001,(label,v,(a^b).bounding_box())
fixed=dict(envelopes)
moving=dict(lid=lid)
for n,(x,rail) in enumerate(zip([11.75,96.25],rails)):
 fixed['rail'+str(n)]=rail
 for y in [20.3,53.3]:fixed['stand'+str((x,y))]=cyl(x,y,23,2.35,3)
# Estimated swept harness. Eight independent flexible wires, fanned at both ends.
def run(a,b,r):
 delta=np.array(b)-np.array(a)
 return M.cylinder(float(np.linalg.norm(delta)),r,quality=16).rotate([0,math.degrees(math.acos(delta[2]/np.linalg.norm(delta))),math.degrees(math.atan2(delta[1],delta[0]))]).translate(a)
route=[(45.8,74,25),(45.8,77,27),(49,82,27),(55,84,27),(102,84,27),(110,81,26),(115,75,25),(115,45.8,23.5),(113,39.8,23.5),(109,36.8,23.5),(107,36.8,23.5)]
loom=sum([run(a,b,1.85) for a,b in zip(route,route[1:])]+[M.sphere(1.85,quality=16).translate(a) for a in route[1:-1]],M())
print('Harness centre polyline mm',round(sum(math.dist(a,b) for a,b in zip(route,route[1:])),1))
fixed['harness']=loom

# Simplified SMA feedthrough with nut, coax and detachable external whip.
antenna=rf(h-10,4.8,8)+rf(h-3,3.15,12)+rf(h,5,3)
whip=rf(h+7,5,9)+rf(h+16,3.2,37)
assert h-10-77.25 >= 8  # Leave a straight coax run after the module socket.
cable=run((23.1,77.25,13.1),(23.1,h-10,10),.65)
fixed.update(antenna=antenna,cable=cable,base=base)
# Check clear paths for compact right-angle plugs and straight side exits.
for name,x,width,top in [('usb',25,14,16),('lan',44,19,26),('serv',77.4,13,20)]:
 low={'usb':6.5,'lan':9.6,'serv':12}[name]
 down=box(x-width/2,-32,-5,width,24,top+5)
 side=box(x-width/2,front-5,low,width,5-front,top-low)
 clear(down,base-floor_cuts,(name,'floor exit'))
 clear(side,(base+lid)-edge_cuts,(name,'side exit'))
clear(whip,base,'external antenna')
fixed['whip']=whip

# Assembly access before the display is mounted. A 12.5 x 2 mm CR1220
# fits inside this sphere at every tilt. Sweep it vertically with up to
# 1.5 mm centre offset along the clip axis. J6's spring is not modelled.
jx,jy=xy('J6')
radius=math.hypot(12.5/2,2/2)
access=block(jx,jy,9.61,2*radius,2*radius+3,40)
obstacles=dict(fixed,C45=block(*xy('C45'),9.6,3.5,1.9,2),
               R28=block(*xy('R28'),9.6,2.2,1.5,1))
for name,obj in obstacles.items():
 if name not in ('J6','display','driver','plug','fpc','harness'):
  clear(access,obj,('CR1220 access',name))
print('CR1220 access clear before display installation')

for group in [fixed,moving]:
 for i,(k,a) in enumerate(group.items()):
  for n,b in list(group.items())[:i]:
   if {n,k}in ({'harness','plug'},{'harness','epaper_jst'},{'socket','cable'},{'antenna','cable'},{'antenna','whip'}):continue
   clear(a,b,(k,n))
for k,a in fixed.items():
 for n,b in moving.items():clear(a,b,(k,n))
for tab in tabs:clear(tab,lid,'latch')
print('Closed envelopes OK')
openlid=swing(lid,180)
lower=base+sum(tabs,M())
job=lower+openlid
assert len(job.decompose())==2
save(job,'Air-SMA-flat',False)
save(job+rails[0].translate([-20,h-8,-18.3])+rails[1].translate([-86,h-8,-18.3]),'Air-SMA-full',False)
save(rails[0].translate([-11.75,-20,-18.3]),'support-L')
save(rails[1].translate([-96.25,-20,-18.3]),'support-R')
save(lower+sum([a for k,a in fixed.items() if k!='base'],M()),'base-preview',False)
save(job^box(10,front-1,-1,85,37,40),'ports-base',False)
save(swing(lid^box(10,front-1,-1,85,37,40),180),'ports-lid',False)
save(lower+lid+sum([a for k,a in fixed.items() if k!='base'],M()),'closed-preview',False)
# Release latches by hand during opening. Check rigid parts, no cables across seam.
for angle in range(1,181):
 for n,b in moving.items():
  obj=swing(b,angle)
  for k,a in fixed.items():clear(a,obj,(angle,k,n))
print('Sweep OK, clips held open. Flat bounds',job.bounding_box())
# First-order rotation about the end of the spring, until first contact only.
def tilt(a):
 return key.translate([0,-84.5,-32.2]).rotate([a,0,0]).translate([0,84.5,32.2])
for a in np.arange(0,2.1,.02):
 tip=tilt(a)
 for other in [fixed['display'],fixed['epaper_jst'],fixed['module'],fixed['SW1'],fixed['pcb']]:
  clear(tip,other,'key approach')
 contact=tip^fixed['SW2']
 if contact.volume()>0:
  bb=contact.bounding_box()
  print('First contact with nominal SW2 envelope',round(a,2),'deg',bb)
  assert bb[0]<=bx<=bb[3] and abs((bb[1]+bb[4])/2-by)<1
  break
else:raise AssertionError('No contact')

# Both wall halves, floor and bulkhead sample in their print orientations.
sample=job^box(-102,front-1,-1,198,37,40)
sample+=(base^box(12,h-6,-1,23,8,21)).translate([0,6-h,0])
save(sample,'Air-SMA-test',False)
