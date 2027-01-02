"""Offline glTF export for the landing page. Run case.py --clip --viewer."""
import csv
import json
import struct
from pathlib import Path
import numpy as np

def export(base,lid,rails,cart,fixed,moving,xy,run,route,box,block,cyl,rounded,collar,elbow,cap):
    root=Path(__file__).parent.parent
    build=root/'public/build'
    groups={}
    def add(group,color,shape):
        mesh=shape.to_mesh()
        groups.setdefault(group,{}).setdefault(color,[]).append((mesh.vert_properties[:,:3],mesh.tri_verts))
    white='edf3fa'
    blue='3268a0'
    steel='a7bbcc'
    graphite='243749'
    gold='e1a044'
    add('base','b6cbdf',base)
    add('lid',white,lid)
    add('lid','6285a6',cart)
    add('lid',steel,moving['hex key'])
    for k,obj in fixed.items():
        if isinstance(k,tuple):
            add('base',steel if k[0]=='magnet' else blue,obj)
    for rail in rails:add('rails','64e9e1',rail)
    add('base',gold,fixed['antenna'])
    add('base',gold,collar)
    add('base',graphite,elbow)
    add('base',steel,cap)
    add('leads',graphite,fixed['cable'])
    for i in range(8):
        pts=[(x,y,z+(i-3.5)*.49) for x,y,z in route]
        for a,b in zip(pts,pts[1:]):add('leads','ed754b' if i==0 else graphite,run(a,b,.25))
    def board(c,obj):add('board',c,obj)
    board('116758',fixed['pcb'])
    for k in ('H1','H2','H3','H4'):
        x,y=xy(k)
        add('screws',steel,cyl(x,y,5.2,1.3,4.4)+cyl(x,y,9.6,2.4,2.2))
        add('screws',graphite,cyl(x,y,11.8,1,.04))
    for k,col in [('socket',gold),('module',steel),('converter',graphite),('epaper_jst',white),('J6',graphite)]:
        board(col,fixed[k])
    board(steel,cyl(*xy('J6'),13.9,6.1,.2))
    for k in ['SW1','SW2']:
        x,y=xy(k)
        board(steel,block(x,y,9.6,5,5,1.8))
        board(graphite,cyl(x,y,11.4,1.6,.7))
    # Simplified packages at actual placement centres.
    with (build/'Veetr-Air-CPL.csv').open() as parts:
        for row in csv.DictReader(parts):
            ref=row['Designator']
            if ref.startswith(('SW','J')) or ref in ('U1','U6'):continue
            x,y=xy(ref)
            if ref.startswith(('U','L')):
                side=7 if ref=='U10' else 4
                board(graphite,block(x,y,9.6,side,side,1.4))
            else:
                vertical=float(row['Rotation'])%180==90
                w,h=(.85,1.7) if vertical else (1.7,.85)
                board(steel,block(x,y,9.6,w,h,.55))
                board('c5a27c' if ref.startswith('C') else graphite,block(x,y,10.15,min(w,1),min(h,1),.1))
    board(steel,block(25,8.675,9.6,8.94,7.35,3.3))
    board(graphite,box(21.3,4.96,10.1,7.4,.05,2.2))
    board(steel,box(35.42,2.74,9.6,16.04,21.3,16)-box(37.4,1,13.2,12,12,9))
    board(graphite,box(37.4,12.9,13.2,12,.2,9))
    for i in range(8):board(gold,box(39+i*1.25,3,13.2,.5,9,.5))
    board('199577',block(79,12.2,9.6,12.7,13.6,12.65))
    for i in range(4):board(steel,cyl(75.19+2.54*i,12,22.25,1,.1))
    def display(c,obj):add('display',c,obj)
    display(blue,rounded(9.25,17.8,26,89.5,38,1.6,2))
    display(graphite,rounded(14.5,18.45,27.6,79,36.7,2.4,1))
    for x in (11.75,96.25):
        for y in (20.3,53.3):
            display(gold,cyl(x,y,27.6,1.6,.1))
            display(graphite,cyl(x,y,27.7,1,.05))
    for k,col in [('driver',graphite),('plug',white),('fpc','d88439')]:display(col,fixed[k])
    # Indexed glTF, millimetres converted to metres. One named node per movable part.
    data=bytearray()
    doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[])
    def accessor(arr,typ,component):
        lo,hi=arr.min(axis=0).tolist(),arr.max(axis=0).tolist()
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=arr.nbytes))
        data.extend(arr.tobytes())
        data.extend(bytes(-len(data)%4))
        doc['accessors'].append(dict(bufferView=len(doc['bufferViews'])-1,componentType=component,count=len(arr),type=typ,min=lo,max=hi))
        return len(doc['accessors'])-1
    for name,palette in groups.items():
        primitives=[]
        for color,pieces in palette.items():
            vertices=[];indices=[];offset=0
            for v,t in pieces:
                vertices.append(v); indices.append(t+offset);offset+=len(v)
            assert offset<65536
            vi=accessor(np.concatenate(vertices).astype('<f4')/1000,'VEC3',5126)
            ti=accessor(np.concatenate(indices).reshape(-1,1).astype('<u2'),'SCALAR',5123)
            rgb=[(c/255)**2.2 for c in bytes.fromhex(color)]
            primitives.append(dict(attributes=dict(POSITION=vi),indices=ti,material=len(doc['materials'])))
            doc['materials'].append(dict(pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],metallicFactor=.27 if color in (steel,gold) else 0,roughnessFactor=.65)))
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append(dict(name=name,mesh=len(doc['meshes'])))
        doc['meshes'].append(dict(primitives=primitives))
    doc['buffers']=[dict(byteLength=len(data))]
    meta=json.dumps(doc,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    (build/'air-clip.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(data),len(meta),b'JSON')+meta+struct.pack('<I4s',len(data),b'BIN')+data)
