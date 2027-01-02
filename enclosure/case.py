"""Parametric fit samples in mm. XY origin lower left, Z from wall towards viewer."""
import numpy as np, struct
from manifold3d import Manifold as M, CrossSection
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
 if bottom:
  if magnetic and name in ('support-L','support-R','adjuster','shims','rings','socket','corner'):name='Air-Magnetic-'+name
  elif not name.startswith('Air-SMA-Mock-') and name not in ('Air-SMA-flat','Air-SMA-full','Air-SMA-test'):return
  name=name.replace('Air-SMA','Air-Magnetic' if magnetic else 'Air-Bottom')
 if filament:name=name.replace('Air-Magnetic','Air-Filament')
 if adjustable:name=name.replace('Air-Filament','Air-Four' if four else 'Air-Adjustable')
 if six:name=name.replace('Air-Four','Air-Six')
 if clip_fit:
  name=name.replace('Air-Six','Air-Clip').replace('shims','cartridges')
 with open(name+'.stl','wb') as f:
  f.write(bytes(80)+struct.pack('<I',len(t)))
  for v,k in zip(t,n/l[:,None]): f.write(struct.pack('<12fH',*k,*v.flatten(),0))
 print(name,len(t),'triangles',round(m.volume()/1000,1),'cm3')
def block(x,y,z,w,h,d):return box(x-w/2,y-h/2,z,w,h,d)
def keep(length):
 # Separate flat PETG finger, with clearance for an M2 screw.
 return (cyl(0,0,0,2.7,2)+box(-2.7,0,0,5.4,length,2))-cyl(0,0,-1,1.15,4)
from pathlib import Path
import os, sys
clip_fit='--clip' in sys.argv
six=clip_fit or '--six' in sys.argv
four=six or '--four' in sys.argv
adjustable=four or '--adjustable' in sys.argv
filament=adjustable or '--filament' in sys.argv
magnetic=filament or '--magnetic' in sys.argv
pin_bore=2.1
bottom=magnetic or '--bottom' in sys.argv
magnet_d,magnet_t=15,3
patch_w,patch_h=25,12
os.chdir(Path(__file__).resolve().parent)
# XY lower left. Connector edge y=5.0. PCB top z=9.6.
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
if six:
 # Short orthogonal centring ribs. Both faces print from a 45 degree
 # root on the base, keeping the outer seam and lid unchanged.
 guide_gap=.25
 guide_height=2.2
 def guide(x,y,dx,dy,length):
  # Local coordinates: distance inward from inner wall, height above seam.
  # Separate foot preserves a vertical clearance face above the seam.
  def rib(profile):
   return M.hull_points(np.array([(x+dx*d+abs(dy)*t,y+dy*d+abs(dx)*t,az+z)
     for d,z in profile for t in (0,length)],float))
  foot=rib([(-.6,-3.6),(-.6,0),(2.4,0),(2.4,-.6)])
  lead=rib([(guide_gap,-.5),(guide_gap,1),(guide_gap+1.2,guide_height),
            (2.4,guide_height),(2.4,-.5)])
  return foot+lead
 for y,dy in [(front+2,1),(h-2,-1)]:
  for x,dx in [(7.2,1),(5.2+w-2,-1)]:
   base+=guide(x,y+dy*10-3.5,dx,0,7)
   # Shorter end rib clears the USB knockout at the bottom left.
   length=5 if dx==1 and dy==1 else 8
   base+=guide(x+dx*(4+length/2)-length/2,y,0,dy,length)
# 0.6 mm perimeter slit. Four 1 mm wide x 0.8 mm thick webs per cover.
# Floor covers stay flush. Air-Clip side openings end at the lid seam.
ports=[(25,16,5.8,20),(44,21.2,8.7,27),(77.4,16,9,23)]
if six:ports[-1]=(80,21.2,8,23) # SERV and optional coax
if clip_fit:
 # Preserve the outer boundaries. USB ends at 32.5, LAN begins at 34.
 ports[:2]=[(24.75,15.5,5.8,20),(44.3,20.6,8.7,27)]
 divider=ports[1][0]-ports[1][1]/2-ports[0][0]-ports[0][1]/2
 assert abs(divider-1.5)<1e-6
floor_cuts=M()
edge_cuts=M()
# Round lower corners with a short flat for two printable sacrificial feet.
edge_specs=[(25,7,8,2.5),(43.5,9,7,3.5),(81.5,12,7,3.5)]
def u_cut(mid,width,low,r,inset=0):
 y=front if inset else front-1
 depth=1.2 if inset else 4
 half=width/2-inset
 radius=r-inset
 high=az-.2 if inset else az+1
 shape=box(mid-half,y,low+r,width-2*inset,depth,high-low-r)
 shape+=box(mid-half+radius,y,low+inset,width-2*r,depth,r)
 for sign in (-1,1):
  shape+=M.cylinder(depth,radius,quality=48).rotate([-90,0,0]).translate([mid+sign*(half-radius),y,low+r])
 return shape
for idx,(x,width,lo,hi) in enumerate(ports):
 left=x-width/2
 floor=box(left,-34,-1,width,28,4)
 floor_cuts+=floor
 base-=floor
 base+=box(left+.6,-33.4,0,width-1.2,26.8,1.2)
 for X in (left,left+width):
  for Y in (-29,-12):
   base+=box(X-.9,Y,0,1.8,1,.8)
 if clip_fit:
  spec=edge_specs[idx]
  mid,span,low,radius=spec
  opening_cut=u_cut(*spec)
  edge_cuts+=opening_cut
  base-=opening_cut
  flap=u_cut(*spec,inset=.6)
  for sign in (-1,1):
   flap+=block(mid+sign*.9,front+.4,low-.3,1,.8,1.3)
   flap+=block(mid+sign*span/2,front+.4,az-1.6,1.8,.8,1)
  assert len(flap.decompose())==1
  base+=flap
  continue
 edge=box(left,front-1,lo,width,4,hi-lo)
 edge_cuts+=edge
 base-=edge
 lid-=edge
 for zmin,top,is_base in [(lo+.6,az,True),(az,hi-.6,False)]:
  cover=box(left+.6,front,zmin,width-1.2,1.2,top-zmin)
  # Support each half from the solid wall during flat printing.
  for X in (left+1.1,left+width-2.1):
   cover+=box(X,front,lo-.3 if is_base else hi-.9,1,.8,1.2)
  if is_base:base+=cover
  else:lid+=cover
# Cable tie slots in the bay, independent of the board.
tie_pairs=[(59,67)]
if clip_fit:tie_pairs.extend([(10,14.2),(93.4,97.6)])
for a,b in tie_pairs:
 for xx in (a,b):
  slot=box(xx-1,-18,-1,2,5,4)
  assert abs((base^slot).volume()-20)<1e-5
  base-=slot
heads={}
# One socket cap screw throughout Air-Six. Radii, mm.
pilot,through,cap_r,cap_h=.65,1.,1.5,1.6
if six and not clip_fit:
 screw_length=6
 for stack,depth in [(1.6+.3,6),(2,8),(1.6,7)]+[(2+.4*i,7.2) for i in range(5)]:
  assert 2.4-1e-6 <= screw_length-stack <= depth-.5
 assert 2.7/2+(through-.8)<2  # washer covers PCB bore when centered
def boss(x,y):
 # Clip prototype: 2.1 mm provisional pilot for 2.6 mm plastic screws.
 # 6 mm blind pilot. Air-Six uses M1.6 x 6 with a washer on the PCB.
 return cyl(x,y,1.9,3.15,6.1)-cyl(x,y,2,1.05 if clip_fit else pilot if six else 1.05,7)
for ref in ('H1','H2','H3','H4'):
 x,y=xy(ref)
 if magnetic:
  base+=boss(x,y)
  if clip_fit:heads[ref]=cyl(x,y,9.6,2.5,2.6)
  elif six:
   heads[ref]=cyl(x,y,9.6,2,.3)+cyl(x,y,9.9,cap_r,cap_h)
  else:heads[ref]=cyl(x,y,9.6,2.5,2.6)
 else:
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
 if filament:
  # Straight through bore, accessible from each end. Separate short pins.
  gap=.35
  bore=shaft(y-7,24,pin_bore/2,pin_bore/2)
  for b in (y-6-gap,y+10+gap):base+=lug(b,6)-bore
  lid+=lug(y,10).mirror([0,0,1]).translate([0,0,33])-bore
  pin=shaft(y-6-gap,22+gap*2,.875,.875)
  assert (pin^base).volume()<1e-6 and (pin^lid).volume()<1e-6
  continue
 for b in (y-6.5,y+10.5):
  base+=lug(b,6)
 # sockets and tapered pins, 0.5 axial gap and ~0.39 normal gap
 base-=shaft(y-3.3,3.3,0,3.3)+shaft(y+10,3.3,3.3,0)
 mid=lug(y,10).mirror([0,0,1]).translate([0,0,33])
 lid+=mid+shaft(y-2.7,2.8,0,2.8)+shaft(y+9.9,2.8,2.8,0)
# Latches spring outwards. Two catches on the edge opposite the hinge.
tabs=[]
if adjustable:
 # The shared rear magnet faces the washer through a central aperture.
 # Same inset from the two inner side walls. Keep the catch coaxial.
 edge_inset=10.6
 left_bank,right_bank=7.2+edge_inset,5.2+w-2-edge_inset
 mx,my=(right_bank if six else 111.6),15
 seat=12.3 if six else 11.5 if four else 22.3
 nose=4.6 if four else 1.6
 if not four:
  base+=block(mx,my,1.8,18,19,14.7)
  base-=cyl(mx,my,az-3.1,7.8,4)
 lid+=block(mx,my,seat,13,20,31-seat)
 lid+=rounded(122,my-9,30,4.5,18,3,1.5)
 if clip_fit:
  # Open-ended guide. At rest the two ledges carry the magnetic load.
  # Cartridges print flange first. Load a steel washer through the back.
  def cart(i):
   height=6.4+.4*i
   flange=rounded(-6.25,-6.5,0,12.5,13,2,.6)
   piece=flange+cyl(0,0,1.9,4.65,height-1.9)
   piece-=cyl(0,0,-1,3.8,height+.6)+cyl(0,0,-1,2.8,height+2)
   for j in range(i+1):
    piece-=cyl((j-i/2)*1.6,5.45,1.45,.45,1)
   return piece
  # Matching printed backs keep each washer flat while the lid is open.
  def backing(i):
   height=5.4+.4*i
   disc=cyl(0,0,0,3.45,height)
   for j in range(i+1):
    disc-=cyl((j-(i/2 if i<4 else 1.5))*1.35 if j<4 else 0,
              0 if j<4 else 1.5,height-.55,.45,1)
   return disc
  shims=sum((backing(i).translate([16*i,0,0]) for i in range(5)),M())
  kit=sum((cart(i).translate([16*i,0,0]) for i in range(5)),M())+shims.translate([0,-13,0])
  assert len(kit.decompose())==10
  def adjuster(n):
   bottom_z=12-(6.4+.4*n)
   washer=cyl(mx,my,bottom_z+.4,3.5,.5)-cyl(mx,my,bottom_z,1.6,2)
   sled=cart(n).mirror([0,0,1]).translate([mx,my,12])
   assert (washer^sled).volume()<1e-6
   back=backing(n).translate([mx,my,bottom_z+1])
   assert (back^(sled+washer)).volume()<1e-6
   return sled+washer+back
  lid+=block(mx,my-7.5,9,13,1.8,4)
  for sign in (-1,1):
   lid+=block(mx+sign*7.25,my,8.4,1.4,16,22.6)
   lid+=block(mx+sign*6.4,my,8.4,2.8,14,1.6)
  # Left-hand sprung stop. Push sideways for release, then slide toward +Y.
  gate=block(mx-7.15,my+9.5,9.5,1.2,1.9,21.5)
  gate+=section([(mx-7.3,10.8),(mx-5.45,10.8),(mx-5.45,11.9),(mx-7.3,13.75)],my+8.8,1.65)
  # Nose extends down to the cartridge edge, chamfered on insertion side.
  gate+=CrossSection([[(mx-7,my+6.85),(mx-5.45,my+6.85),(mx-5.45,my+9.5),
                        (mx-7,my+10.45)]]).extrude(1.3).translate([0,0,10.7])
  for n in range(5):
   part=adjuster(n)
   assert (part^base).volume()<1e-6 and (part^gate).volume()<1e-6
   for step in range(17):
    assert (part.translate([0,step,0])^lid).volume()<1e-6
  lid+=gate
  print('All five cartridge paths clear with catch released')
 else:
  # Print the carrier back down. Locate washer by its bore.
  def plate(thick):
   piece=rounded(-6,-9.5,0,12,19,thick,1.5)
   for y in (-6.5,6.5):piece-=cyl(0,y,-1,through if six else 1.2,thick+2)
   return piece
  carrier=plate(2)+cyl(0,0,1.9,3.8,nose+.1)+cyl(0,0,1.9+nose,1.3,.5)
  shim=plate(.4)
  shims=sum((shim.translate([16*i,0,0]) for i in range(4)),M())
  kit=carrier+shims.translate([16,0,0])
  assert len(kit.decompose())==5
  for y in (my-6.5,my+6.5):lid-=cyl(mx,y,seat-.3,pilot if six else .8,7.5)
  def adjuster(n):
   top=seat-.4*n
   part=carrier.mirror([0,0,1]).translate([mx,my,top])
   if n:part+=plate(n*.4).translate([mx,my,top])
   part+=cyl(mx,my,top-nose-2.5,3.5,.5)-cyl(mx,my,top-nose-2.6,1.6,.7)
   for y in (my-6.5,my+6.5):
    part+=cyl(mx,y,top-2-cap_h,cap_r,cap_h) if six else cyl(mx,y,top-4,2,2)
   return part
  for n in range(5):
   part=adjuster(n)
   assert (part^lid).volume()<1e-6 and (part^base).volume()<1e-6
   print('Shims',n,'nominal gap mm',round(part.bounding_box()[2]-(3.4 if six else 2.6 if four else 16.4),2))
elif magnetic:
 # Both pockets face up in the flat print. Glue in a 6x2 magnet and DIN 125A M3 steel washer (3.2 x 7 x 0.5).
 mx,my=116.5,25
 base+=block(mx,my,1.8,10,11,14.7)
 base-=cyl(mx,my,az-2.1,3.2,3)
 lid+=block(mx,my,az,10,11,14.5)
 lid-=cyl(mx,my,az-1,3.75,1.6)
 # Bed-supported finger lip on the outer face of the lid.
 lid+=rounded(122,my-9,30,4.5,18,3,1.5)
for centre in (() if magnetic else (front+hinge_inset,h-hinge_inset)):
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
# Waveshare 12956, four 2 mm holes on 84.5 x 33 mm centres.
# Air-Six uses M1.6 x 6 for both rails and display.
def finger(x,y,sign,width,profile):
 # Profile in (distance outward from edge, Z), extruded along X.
 return M.hull_points(np.array([(xx,y+sign*d,z) for xx in (x-width/2,x+width/2) for d,z in profile]))
def latch(x,y,sign,width,root,lip,reach):
 # Flexible upright, 45 degree lead-in and underside.
 post=finger(x,y,sign,width,[(.35,root),(1.45,root),(1.45,lip+1.9),(.35,lip+1.9)])
 hook=finger(x,y,sign,width,[(.65,lip-0.15),(-reach,lip+.9),(-reach,lip+1.15),(.55,lip+2.25),(.9,lip+2.25)])
 return post+hook
rails=[]
mounts=[]
for x,side in [(11.75,-1),(96.25,1)]:
 rail=block(x,cy,18.3,5.6,51 if magnetic else 47,2)
 for y in ((14,59.6) if magnetic else (15.8,57.8)):
  xx=x+side*2
  if clip_fit:
   sign=-1 if y<cy else 1
   end=cy+sign*25.5
   base+=block(xx,y,1.9,3.8,5.4,16.4)+cyl(xx,y,18.2,1.15,1.9)
   base+=latch(xx,end,sign,3.4,1.9,20.45,.65)
   rail+=block(xx,y,18.3,3.8,5.4,2)
   rail-=cyl(xx,y,18,1.45,3)
  elif magnetic:
   base+=block(xx,y,1.9,4.2,6,16.4)-cyl(xx,y,10.3,pilot if six else .8,9)
   rail+=block(xx,y,18.3,4.2,6,2)
   rail-=cyl(xx,y,18,through if six else 1.2,3)
   heads['rail screw',xx,y]=cyl(xx,y,20.3,cap_r if six else 1.95,cap_h if six else 2)
  else:
   base+=block(xx,y,1.9,3.3,6,16.2)
   rail+=block(xx,y,18.3,3.3,6,2)
 for y in (20.3,53.3):
  if magnetic:
   mounts.append((x,y))
   if clip_fit:
    sign=-1 if y<cy else 1
    rail+=cyl(x,y,20.2,1.85,5.8)
    if sign==side:rail+=cyl(x,y,25.9,.7,1.25)
    rail+=latch(x,cy+sign*19,sign,3.4,20.1,27.75,.65)
    continue
   rail+=cyl(x,y,20.2,2.4,5.8)
   rail-=cyl(x,y,19,pilot,8)
   heads['display screw',x,y]=cyl(x,y,27.6,cap_r if six else 1.65,cap_h)
  else:rail+=cyl(x,y,20.2,2.55,2.8)
 rails.append(rail)
# Flexure. Slot around 3 sides, mark pressure spot with a shallow annular groove.
if six:
 # Flush pad prints face down. Round the neck and relieve the slot ends.
 pad_y=60.8
 pad=CrossSection.circle(5.5,quality=64).translate([bx,pad_y])
 neck=CrossSection.square([6,84.5-pad_y]).translate([bx-3,pad_y])
 tongue=(pad+neck).offset(1.2,quality=48).offset(-1.2,quality=48)
 slot=(tongue.offset(.7,quality=48)-tongue)^CrossSection.square([20,34.5]).translate([bx-10,50])
 for side in (-1,1):
  slot+=CrossSection.circle(.75,quality=32).translate([bx+side*3.35,84.5])
 lid-=slot.extrude(4).translate([0,0,30])
 lid-=tongue.extrude(1.4).translate([0,0,30])
 lid-=cyl(bx,pad_y,32.6,4,.8)-cyl(bx,pad_y,32.4,3.1,1.1)
 # Short bridge across the paddle behind the stem. Keep 0.8 mm free air.
 stop=block(bx,64.7,28.6,18,3,2)
 for side in (-1,1):
  stop+=block(bx+side*7.9,64.7,28.6,2.2,3,2.6)
 lid+=stop
else:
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
if six:
 # Short 1.5 mm hex key, stored parallel to the display above its edge.
 # Insert from the right with short arm raised, then rotate into the clip.
 kx,ky,kz=88,62,26.2
 def key_shape(length,short):
  # Conservative rectangular envelope, including room for the elbow.
  return (box(kx-length,ky-.9,kz-.9,length+.9,1.8,1.8)
          +box(kx-.9,ky-.9,kz-.9,1.8,short+.9,1.8)
          +block(kx-1,ky+1,kz-.9,3.8,3.8,1.8))
 wrench=key_shape(47,16)
 loops=M()
 for xx in (54,69):
  loops+=block(xx,ky,23.6,5,5.6,7.5)-block(xx,ky,24.8,7,2.8,2.8)
 # Rooted in lid, with lead-ins on the exposed side of both jaws.
 clasp=M()
 for side in (-1,1):
  profile=[(1.1,31.1),(2.1,31.1),(2.1,24.1),(1.2,24.1),(.6,24.7),(.6,24.9),(1.1,25.4)]
  jaw=[(kx+side*d,v) for d,v in profile]
  # Extruded polygon keeps the detent concave.
  if side>0:jaw.reverse()
  clasp+=CrossSection([jaw]).extrude(4).rotate([90,0,0]).translate([0,ky+9.5,0])
 clasp+=block(kx,ky+7.5,27.3,1,4,3.8)+block(kx,ky+7.5,30.5,3,4,.6)
 assert len(clasp.decompose())==1 and clasp.bounding_box()[2]<24.2
 lid+=loops+clasp
# Rear panel bulkhead, nominal 6.6 mm through-hole in 2 mm PETG.
def rf(y,r,length):
 return M.cylinder(length,r,quality=48).rotate([-90,0,0]).translate([23.1,y,10])
if not bottom:
 base-=rf(h-3,3.3,4)
else:
 # Rear recesses: adhesive fit with 0.4 mm proud for grip. Bridge the
 # pocket roof from the rim, without trapping loose magnets in the print.
 depth=magnet_t-.4
 sockets=[(34,22),(34,61),(84,61),(mx,my) if four else (84,22)]
 assert len(set(sockets))==4
 if six:
  # Load from inside. Keep two 0.2 mm layers between the disc and the steel.
  # Both optional pockets sit on the side banks. H1 prevents a straight
  # column in the upper left. Keep the two upper pockets level.
  sockets=[(left_bank,26),(mx,my),(28,83),(right_bank,83),
           (left_bank,48),(right_bank,49)]
  for i,(x,y) in enumerate(sockets):
   assert (cyl(x,y,2.01,9.8,4.2)^base).volume()<1e-6,(x,y)
   assert all((x-u)**2+(y-v)**2>=21**2 for u,v in sockets[:i])
   # Planar edge clearance to the nominal J4 envelope, not an RF rating.
   dx=max(34-x,0,x-52.9)
   dy=max(-20-y,0,y-24.1)
   assert dx*dx+dy*dy >= (7.5+8)**2
  depth=.4+magnet_t
  ring=cyl(0,0,0,8.45,1.2)-cyl(0,0,-1,6.65,4)-box(0,-3.3,-1,10,6.6,4)
  rings=sum((ring.translate([i*18,0,0]) for i in range(6)),M())
  assert len(rings.decompose())==len(set(sockets))==6
  def pocket(x,y):
   return cyl(x,y,.4,7.8,7)+cyl(x,y,3.55,8.7,1.55)
  for x,y in sockets:
   base+=cyl(x,y,1.8,9.8,4.4)
   base-=pocket(x,y)
  coupon=block(0,0,0,24,24,2)+cyl(0,0,1.8,9.8,4.4)-pocket(0,0)
  save(coupon+ring.translate([24,0,0]),'socket',False)
  save(rings,'rings',False)
 else:
  for x,y in sockets:
   base+=cyl(x,y,1.8,magnet_d/2+2,depth+.2)
   base-=cyl(x,y,-1,magnet_d/2+.3,depth+1)
 if four:
  if not six:base-=cyl(mx,my,depth-.1,5.6,3)
  for n in range(5):
   assert abs(adjuster(n).bounding_box()[2]-depth-((2.2 if clip_fit else 1.8)-.4*n))<1e-5
 if six:
  # Internal panel SMA, facing down the cable bay. 2 mm web and two feet.
  px=101.5
  def bottom_rf(y,r,length):
   return M.cylinder(length,r,quality=48).rotate([-90,0,0]).translate([px,y,12])
  base+=box(px-8,-5,1.8,16,2,17.2)
  for x in (px-8,px+6):
   base+=box(x,-9,1.8,2,9,5)
  base-=bottom_rf(-6,3.3,4)
  opening=M()
 else:
  # Low adhesive antenna tray, open towards the right for the coax.
  px,py=104,-17
  tray=block(px,py,1.8,patch_w+3,patch_h+3,2.2)
  tray-=block(px,py,1.9,patch_w+.6,patch_h+.6,3)
  tray-=block(px+patch_w/2,py,1.9,5,6,3)
  base+=tray
  # Annular groove leaves a 0.4 mm skin. Cut through only for external RF.
  def bottom_rf(y,r,length):
   return M.cylinder(length,r,quality=48).rotate([-90,0,0]).translate([px,y,10])
  opening=bottom_rf(front-1,3.3,4)
  base-=bottom_rf(front-1,3.3,2.6)-bottom_rf(front-2,2.5,5)
  clear_zone=block(px,py,2.1,patch_w,patch_h,2)
  assert not (clear_zone^base).volume()
  assert px-patch_w/2-1.5>85.4 and px+patch_w/2+1.5<121
  assert py-patch_h/2-1.5>front+11
envelopes=dict(pcb=box(12,5,8,84,75,1.6),module=block(28,71.05,9.6,13.2,12.5,2.55),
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
for x,y in mounts:
 # Model the exposed corners of the carrier PCB, nominal thickness 1.6 mm.
 envelopes['display']-=block(x,y,27.6,4.6,5,3)+cyl(x,y,25,1,6)
if clip_fit:
 assert len(heads)==4
 for pos,head in heads.items():
  for name,part in envelopes.items():clear(head,part,('screw clearance',pos,name))
 print('4 PCB screws only')
elif six:
 assert len(heads)+2==14
 for pos,head in heads.items():
  for name,part in envelopes.items():clear(head,part,('screw clearance',pos,name))
 print('14 identical M1.6 x 6 screws, head clearance OK')
fixed={**envelopes,**heads}
moving=dict(lid=lid)
if six:
 moving['hex key']=wrench
 def lifted(deg):
  return wrench.translate([0,-ky,-kz]).rotate([-deg,0,0]).translate([0,ky,kz])
 for dx in range(0,20):
  clear(lifted(90).translate([dx,0,0]),lid,'hex key insertion')
 for angle in range(91):
  clear(lifted(angle),lid-clasp,'hex key rotation')
 print('Key insertion and rotation clear except for intentional snap fit')
if adjustable:
 # Swept envelope for all five settings, including screw heads.
 moving['adjuster']=adjuster(4) if clip_fit else block(mx,my,seat-5.6,12,19,5.6)+cyl(mx,my,seat-4.1-nose,3.8,nose+.6)
 if four:
  for i,(x,y) in enumerate(sockets):
   fixed['magnet',i]=cyl(x,y,.4 if six else -.4,7.5,3)
   if six:fixed['ring',i]=ring.translate([x,y,3.7])
for n,(x,rail) in enumerate(zip([11.75,96.25],rails)):
 fixed['rail'+str(n)]=rail
 for y in ([] if magnetic else [20.3,53.3]):fixed['stand'+str((x,y))]=cyl(x,y,23,2.35,3)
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
if bottom:
 # Alternative builds: remove the knockout for the SMA envelope checks.
 antenna=bottom_rf(front+2,4.8,8)+bottom_rf(front-9,3.15,12)+bottom_rf(front-3,5,3)
 whip=bottom_rf(front-16,5,9)+bottom_rf(front-53,3.2,37)
 route_rf=[(23.1,77.25,13.1),(23.1,85,13.1),(27,89,13.1),(109,89,10),(116,82,10),(116,-21,10),(108,-29,10),(104,-30,10)]
 if adjustable:
  route_rf[5:5]=[(116,54,10),(101.5,35,10),(101.5,3,10),(116,-12,10)]
 elif magnetic:
  route_rf[5:5]=[(116,46,10),(106,34,10),(106,16,10),(116,4,10)]
 if six:
  antenna=bottom_rf(-3,5,7)+bottom_rf(-13,3.15,10)+bottom_rf(-8,5,3)
  whip=bottom_rf(-36,5,28)
  if clip_fit and '--viewer' in sys.argv:
   # Illustrative hinged antenna only. Retain the straight clearance gauge for printing.
   # Offset neck lifts the left-facing radiator above the SERV wiring.
   pivot_y=-29
   pivot_z=24
   joint=cyl(px,pivot_y,pivot_z-4,4,8)
   cap=cyl(px,pivot_y,pivot_z+4,1.8,.4)
   collar=bottom_rf(-15,4.7,7)
   stem=bottom_rf(-18,3.2,3)+M.sphere(3.2,quality=24).translate([px,-18,12])
   stem+=run((px,-18,12),(px,-26,pivot_z),3.2)
   stem+=bottom_rf(pivot_y,3.2,3).translate([0,0,pivot_z-12])
   tip=M.cylinder(34,3,2,quality=32).rotate([0,-90,0]).translate([px-5,pivot_y,pivot_z])
   tip+=M.sphere(2,quality=24).translate([px-39,pivot_y,pivot_z])
   elbow=joint+stem+run((px,pivot_y,pivot_z),(px-6,pivot_y,pivot_z),2.65)+tip
   whip=collar+elbow+cap
   for x,w,top in [(25,14,16),(44,19,26),(77.4,13,20)]:
    clear(whip,box(x-w/2,-40,0,w,40,top),'antenna and cable exits')
  route_rf=route_rf[:6]+[(101.5,35,12),(101.5,4,12)]
 cable=sum((run(a,b,.65) for a,b in zip(route_rf,route_rf[1:])),M())
 print('Approximate SMA cable path mm',sum(math.dist(a,b) for a,b in zip(route_rf,route_rf[1:])))
 if six:
  # Alternative to the short antenna: feed an extension out beside SERV.
  clear_zone=bottom_rf(-20,5,12)
  lead=[(px,-20,12),(px,-22,12),(99,-27,13),(90,-33,14),(88,-37,14),(88,-46,14)]
  if clip_fit:lead[-2:]=[(85.3,-37,13),(85.3,-46,13)]
  inside_wire=sum((run(a,b,1.25) for a,b in zip(lead,lead[1:])),M())
  clear(inside_wire,base-edge_cuts,'SERV coax exit')
  clear(inside_wire,lid-edge_cuts,'SERV coax lid exit')
  for name,obj in fixed.items():clear(inside_wire+clear_zone,obj,('extension',name))
 else:
  # Internal version retains the wall and uses a separate cable ending at the tray.
  inside_route=route_rf[:-3]+[(116,-10,7),(114,-15,4.5),(112,-17,4.1)]
  inside_wire=sum((run(a,b,.65) for a,b in zip(inside_route,inside_route[1:])),M())
  clear(inside_wire,base,'internal antenna lead')
  for name,obj in fixed.items():
   clear(clear_zone,obj,('internal patch',name))
   if name!='socket':clear(inside_wire,obj,('internal lead',name))
fixed.update(antenna=antenna,cable=cable,base=base-opening if bottom else base)
# Check clear paths for compact right-angle plugs and straight side exits.
side_examples={}
for name,x,width,top in [('usb',25,14,16),('lan',44,19,26),('serv',77.4,13,20)]:
 low={'usb':6.5,'lan':9.6,'serv':12}[name]
 down=box(x-width/2,-32,-5,width,24,top+5)
 side=box(x-width/2,front-5,low,width,5-front,top-low)
 clear(down,base-floor_cuts,(name,'floor exit'))
 if clip_fit:
  # Straight plug stays inside. Only the cable goes through the U.
  xc,zc,d={'usb':(25,11.5,5),'lan':(43.5,11.8,7),'serv':(79.4,11.7,6)}[name]
  tail=run((xc,-46,zc),(xc,-27,zc),d/2)
  clear(tail,base-edge_cuts,(name,'side exit'))
  clear(tail,lid,(name,'closed lid'))
  clear(tail,inside_wire,(name,'optional coax'))
  clear(box(x-width/2,-27,low,width,27,top-low),base+lid,(name,'plug space'))
  side_examples[name]=tail
 else:clear(side,(base+lid)-edge_cuts,(name,'side exit'))
clear(whip,base,'external antenna')
fixed['whip']=whip

if clip_fit:
 for ang in range(0,181):
  clear(sum(side_examples.values(),M()),swing(lid,ang),('side cables',ang))
 print('Cable-only exits and lid swing OK')
 # Check complete wall and floor material persists after knockouts are removed.
 web=box(32.5,front,0,1.5,2,33)+box(32.5,front,-0.,1.5,34,2)
 clear(web-(base+lid),web,'continuous web')
 for a,b in tie_pairs:
  # Swept space for 3.6 x 1.2 mm tie tails through the floor and a low bundle.
  band=block((a+b)/2,-15.5,-1.2,b-a+1.2,3.6,1.2)
  for xx in (a,b):
   band+=block(xx,-15.5,-1,1.2,3.6,7)
  band+=block((a+b)/2,-15.5,5.8,b-a+1.2,3.6,1.2)
  for k,o in fixed.items():clear(band,o,('tie loop',a,k))
  clear(band,inside_wire+clear_zone,('tie coax',a))
  clear(band,lid,('tie lid',a))
 print('USB/LAN divider 1.5 mm and three tie loops clear')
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
if filament:
 for centre in (front+hinge_inset,h-hinge_inset):
  check_pin=shaft(centre-12,24,.875,.875)
  assert (job^check_pin).volume()<1e-6
if six:
 # Matching corner sections in their production print orientations.
 crop=box(99,71,-1,26,26,36)
 pair=(base^crop)+swing(lid^crop,180).translate([195,0,0])
 assert len(pair.decompose())==2
 save(pair,'corner',False)
save(job,'Air-SMA-flat',False)
extras=M()
if adjustable:
 save(kit,'adjuster',False)
 save(shims,'shims',False)
 extras=kit.translate([-105,116,0])
 assert len((job+extras).decompose())==(12 if clip_fit else 7)
if six:
 extras+=rings.translate([24,115,0])
 assert len(extras.decompose())==(16 if clip_fit else 11)
plate_job=job+extras+rails[0].translate([-20,h-6 if magnetic else h-8,-18.3])+rails[1].translate([-86,h-6 if magnetic else h-8, -18.3])
if clip_fit:assert len(plate_job.decompose())==20
save(plate_job,'Air-SMA-full',False)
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
  if bottom:clear(inside_wire+clear_zone,obj,('internal antenna',angle))
  for k,a in fixed.items():clear(a,obj,(angle,k,n))
print('Sweep OK. Flat bounds',job.bounding_box())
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

if six:
 # Rigid rotation approximation only, not a spring or switch force model.
 paddle=tongue.extrude(1.6).translate([0,0,31.4])
 for angle in np.arange(0,3.1,.02):
  def press(m):
   return m.translate([0,-84.5,-32.2]).rotate([angle,0,0]).translate([0,84.5,32.2])
  tip=press(key)
  clear(tip,stop,'stem to stop')
  for k,obj in fixed.items():
   if k!='SW2':clear(tip,obj,('pressed stem',k))
  if (press(paddle)^stop).volume()>0:
   extra=12.1-tip.bounding_box()[2]
   assert .25<extra<.75,extra
   print('Stop angle, additional nominal travel after contact (mm)',angle,extra)
   break
 else:raise AssertionError('No stop contact')

# Both wall halves, floor and bulkhead sample in their print orientations.
if clip_fit:
 # Short slice of the actual wall for breakout and cable trials.
 save(base^box(16,front,0,78,5,17),'Air-SMA-Mock-Exits')
 # Isolated post gauges for the actual thread-forming screws, left to right.
 gauges=block(22,0,0,56,12,2)
 for i in range(5):
  gauges+=cyl(11*i,0,1.9,3.15,6.1)-cyl(11*i,0,2,.95+.05*i,7)
 gauges-=cyl(-4,4,-1,1,4)
 save(gauges,'Air-SMA-test',False)
elif bottom:
 # Bottom right test corner and a separate rear magnet socket.
 sample=(base^box(91 if six else 88,front-1,-1,30 if six else 33,41 if six else 39,20))+(base^box(22,10,-1,24,24,9)).translate([38,-48,0])
 if six:sample=(base^box(91,front-1,-1,33,41,20))+coupon.translate([72,-26,0])
 if magnetic:
  # Exact slices of the two pocket faces and an isolated matching screw post.
  clip=box(100.5 if six else 101,my-10.5,-1,27,21,36) if adjustable else box(110,my-7,-1,18,14,36)
  sample+=(base^clip).translate([-42,-4,0] if adjustable else [-50,-19,0])
  sample+=swing(lid^clip,180).translate([206,-4,0] if adjustable else [205,-19,0])
  post_x=116 if adjustable else 112
  post_y=10 if six else 6
  sample+=block(post_x,post_y,0,12,12,2)+boss(post_x,post_y)
  sample+=rails[0].translate([37,-40,-18.3])
  sample+=(base^box(7.5,10,-1,4.5,8,20)).translate([24,6,0])
  if adjustable:sample+=kit.translate([26,36,0])
  if six:sample+=ring.translate([109,36,0])
  if filament:
   hinge_test=job^box(-9,60,-1,21,26,30)
   assert len(hinge_test.decompose())==2
   sample+=hinge_test.translate([26,-97,0])
 save(sample,'Air-SMA-test',False)
else:
 sample=job^box(-102,front-1,-1,198,37,40)
 sample+=(base^box(12,h-6,-1,23,8,21)).translate([0,6-h,0])
 save(sample,'Air-SMA-test',False)

if clip_fit and '--mock' in sys.argv:
 # Only generate gauges for the RC3 board and matching display carrier.
 from mockups import gauges_for_clip
 gauges_for_clip(board,xy,box,block,cyl,rounded,save,clear,fixed,lid,mounts,cx,cy)

if clip_fit and '--viewer' in sys.argv:
 from viewer import export
 export(base,lid,rails,adjuster(2),fixed,moving,xy,run,route,box,block,cyl,rounded,collar,elbow,cap)
