"""Read KiCad nets and sample nearest internal GND polygon below the trace centre."""
from pathlib import Path
import math,sys,contextlib,io
board='Veetr-Air'
rev=Path(__file__).resolve().parents[1]
print('Board',board)
sys.path.insert(0,str(rev))
with contextlib.redirect_stdout(io.StringIO()):
    from verify import values,one,loads
pcb=loads((rev/board/(board+'.kicad_pcb')).read_text())
module=next(f for f in values(pcb,'footprint') if any(p[1:3]==['Reference','U1'] for p in values(f,'property')))
pins={p[1]:one(p,'net')[0] for p in values(module,'pad') if p[1]}
# Espressif ESP32-C6-MINI-1U, pin table, module pad / IO / firmware role
for pad,gpio,signal in [(9,4,'IO4'),(10,5,'IO5'),(20,15,'IO15'),(22,8,'STRAP8'),(30,17,'IO17'),(31,16,'IO16'),(5,2,'EP_CS'),(6,3,'EP_DC'),(12,0,'EP_RST'),(13,1,'EP_BUSY'),(15,6,'EP_CLK'),(16,7,'EP_MOSI'),(17,12,'USB_N'),(18,13,'USB_P'),(19,14,'ETH_MISO'),(23,9,'BOOT'),(24,18,'Z_TX'),(25,19,'Z_RX'),(26,20,'ETH_CS'),(27,21,'ETH_IRQ'),(28,22,'ETH_RST'),(29,23,'HEART')]:
    assert pins[str(pad)]=='/'+signal
    print(pad,gpio,signal)
for ref,nets in [('J2','V33 GND DISP_MOSI DISP_CLK EP_CS EP_DC EP_RST EP_BUSY'),('J5','GND V33 IO4 IO5 IO15 IO17 IO16 GND')]:
    conn,=[f for f in values(pcb,'footprint') if any(p[1:3]==['Reference',ref] for p in values(f,'property'))]
    assert {p[1]:one(p,'net')[0] for p in values(conn,'pad')}=={str(i):'/'+signal for i,signal in enumerate(nets.split(),1)}
    print(ref,nets)
planes={}
for z in values(pcb,'zone'):
    if one(z,'net')[0]!='/GND':continue
    pts=values(one(one(z,'filled_polygon'),'pts'),'xy')
    planes[one(z,'layer')[0]]=[(x,y,u,v) for (_,x,y),(_,u,v) in zip(pts,pts[1:]+pts[:1]) if y!=v]
def inside(x,y,poly):
    return sum((b>y)!=(d>y) and x<a+(c-a)*(y-b)/(d-b) for a,b,c,d in poly)%2
for net in ('USB_P','USB_N','DP','DM','TXP','TXN','RXP','RXN','RJP','RJN','XI','XO','EP_CLK','EP_MOSI','DISP_CLK','DISP_MOSI'):
    widths=set();void=total=0;worst=0;where=None
    for s in values(pcb,'segment'):
        if one(s,'net')[0]!='/'+net:continue
        widths.add(one(s,'width')[0])
        layer=one(s,'layer')[0]
        poly=planes[{'F.Cu':'In1.Cu','B.Cu':'In2.Cu'}[layer]]
        x,y=one(s,'start');u,v=one(s,'end')
        length=math.hypot(u-x,v-y);n=max(1,math.ceil(length/.05));total+=length
        run=0
        for i in range(n):
            t=(i+.5)/n;X=x+t*(u-x);Y=y+t*(v-y)
            if inside(X,Y,poly):run=0
            else:
                void+=length/n;run+=length/n
                if run>worst:worst=run;where=(round(X,2),round(Y,2),layer)
    print(net,widths,'mm',round(total,2),'missing',round(void,2),'max within segment',round(worst,2),where)
