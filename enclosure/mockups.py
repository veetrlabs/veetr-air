"""Physical fit gauges in enclosure coordinates. Run case.py --clip --mock."""
import re

def gauges_for_clip(board,xy,box,block,cyl,rounded,save,clear,fixed,lid,mounts,cx,cy):
 rects=re.findall(r'\(gr_rect\s+\(start ([\d.]+) ([\d.]+)\)\s+\(end ([\d.]+) ([\d.]+)\)[^"]*\(layer "Edge.Cuts"',board)
 assert len(rects)==1
 x0,y0,x1,y1=map(float,rects[0])
 assert (x0,y0,x1,y1)==(60,48,144,123) and '(thickness 1.6)' in board
 pcb=box(x0-48,128-y1,8,x1-x0,y1-y0,1.6)
 for ref in ('H1','H2','H3','H4'):
  pcb-=cyl(*xy(ref),7,1.35,4)
 assert (pcb-fixed['pcb']).volume()<1e-5 and (fixed['pcb']-pcb).volume()<1e-5
 # Connector outlines from the footprint fabrication layers, simplified heights.
 # Chamfer the unsupported front of the Ethernet jack for flat printing.
 pcb+=block(*xy('J1'),9.6,8.94,7.35,3.3)
 pcb+=block(*xy('J3'),9.6,12.7,13.6,12.65)
 jx,jy=xy('J4')
 from manifold3d import Manifold as M
 import numpy as np
 front=jy-17.26
 jack=M.hull_points(np.array([(x,y,z) for x in (jx-3.58,jx+12.46)
   for y,z in [(5,9.6),(front,9.6+5-front),(front,25.6),(jy+4.04,25.6),(jy+4.04,9.6)]]))
 pcb+=jack-box(jx-1.6,front-1,13.6,12,4,8.5)
 pcb-=block(*xy('J1'),10.3,7,3,1.8).translate([0,-3.3,0])
 for dx in (-3.81,-1.27,1.27,3.81):
  pcb-=cyl(xy('J3')[0]+dx,xy('J3')[1],21,1,2)
 for name in ('module','socket','epaper_jst','converter','J6'):
  pcb+=fixed[name]
 # Solid witness for SW2 position. It cannot simulate the actual click.
 for ref in ('SW1','SW2'):
  pcb+=block(*xy(ref),9.6,5.1,5.1,1.8)+cyl(*xy(ref),11.3,1.45,.8)
 # Waveshare 12956. Flat underside for printing the carrier and panel together.
 screen=rounded(cx-44.75,cy-19,26,89.5,38,1.6,2)
 for x,y in mounts:
  screen-=cyl(x,y,25,1,4)
 assert len(mounts)==4
 screen+=block(cx,cy,27.6,79,36.7,2.4)
 active=block(cx+3.7,cy,29.6,66.89,29.05,1)
 screen-=active-block(cx+3.7,cy,29.5,65.29,27.45,1.5)
 clear(block(cx+3.7,cy,29.6,66.89,29.05,5),lid,'viewing area')
 # Removable rear gauge prints flat against its mating face, two 1.75 mm filament dowels.
 back=fixed['driver']+fixed['plug']+fixed['fpc']+block(cx,cy,24.4,82,10,1.6)
 for px in (cx-23,cx+23):
  # Holes bridge over only 1.9 mm at their closed ends.
  back-=cyl(px,cy,23.7,.95,3)
  screen-=cyl(px,cy,25,.95,3.3)
 clear(screen,back,'display backing')
 for name,part in [('board',pcb),('screen',screen),('back',back)]:
  assert len(part.decompose())==1,name
  clear(part,lid,name)
  for k,o in fixed.items():
   if k in ('base','rail0','rail1') or isinstance(k,tuple) or k in ('H1','H2','H3','H4'):
    clear(part,o,(name,k))
 clear(pcb,screen,'panel above PCB')
 clear(pcb,back,'back above PCB')
 flat_pcb=pcb.translate([-12,-5,-8])
 flat_screen=screen.translate([-cx+44.75,-cy+19,-26])
 flat_back=back.translate([-8,-cy,-26]).rotate([180,0,0]).translate([0,12,0])
 for p,name in [(flat_pcb,'PCB'),(flat_screen,'Display'),(flat_back,'Back')]:
  assert abs(p.bounding_box()[2])<1e-5
  save(p,'Air-SMA-Mock-'+name)
 layout=flat_pcb+flat_screen.translate([92,0,0])+flat_back.translate([92,57,0])
 assert len(layout.decompose())==3
 save(layout,'Air-SMA-Mock-Set',False)
