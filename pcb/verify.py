"""Read back the routed KiCad files, independently of design.py and the BOM."""
from pathlib import Path
from sexpdata import loads
import math
def values(obj,key):
    return [v for v in obj if isinstance(v,list) and str(v[0])==key]
def one(obj,key):
    (v,)=values(obj,key)
    return v[1:]
def check(c):
    name='Veetr-Air' if c else 'A15'
    board=loads((Path(__file__).parent/name/(name+'.kicad_pcb')).read_text())
    pins={}
    for fp in values(board,'footprint'):
        ref=next(v[2] for v in values(fp,'property') if v[1]=='Reference')
        for pad in values(fp,'pad'):
            if not pad[1]:continue
            n=one(pad,'net')[0].removeprefix('/')
            k=ref+'.'+pad[1]
            assert pins.setdefault(k,n)==n,k
    def require(net,keys):
        for k in keys.split():assert pins[k]==net,(k,pins[k],net)
    from service import gpio,header,testpoints
    for i,n in gpio.items():require(n,f'U1.{i}')
    for i,n in enumerate(header,1):require(n,f'J5.{i}')
    for i,(_,_,n,_) in enumerate(testpoints,1):require(n,f'TP{i}.1')
    require('GND','J1.A1 J1.B1 J1.A12 J1.B12 J1.SH U2.2 U1.49 D1.2')
    require('VBUS','J1.A4 J1.B4 J1.A9 J1.B9 F1.1 D1.5')
    require('DP','J1.A6 J1.B6');require('DM','J1.A7 J1.B7')
    require('V5','U2.1 U2.4' if c else 'F1.2 U2.1 U2.3');require('V33','L1.2 U1.3')
    require('USB_N','U1.17 R3.2' if c else 'U1.26 R4.1')
    require('USB_P','U1.18 R4.1' if c else 'U1.27 R3.2')
    require('BOOT','SW2.1 U1.23')
    for i in [1,2,11,14,*range(36,54)]:require('GND','U1.'+str(i))
    for row in """
    PASS12 J3.4 F2.1
    FUSED12 F2.2 D5.2
    VIN12 D5.1 D6.1 C27.1 U8.6 R16.1 R18.1
    RAMP12 U8.1 C30.1 FB3.2 D7.1
    OV_MID R18.2 R31.1
    OV12 U8.2 R31.2 R19.1
    UV_MID R16.2 R30.1
    UV12 U8.5 R30.2 R17.1
    LIM12 U8.3 R15.1 R29.1
    IGND U8.4 U8.7 R15.2 R29.2 R17.2 R19.2 C30.2 D7.2
    MAIN12 FB3.1 U6.2 C18.1
    IGND J3.1 U6.1 U3.5 U4.15 D6.2 C27.2 C18.2 U9.1 C10.2 C11.2
    MAIN12 U9.2 C10.1
    ISO3 U3.8 U4.16 U4.10 U9.3 C11.1
    AUX5 U6.6 U7.3 U7.5 R13.1 C19.1 C26.2
    PR1 U7.4 R13.2 R14.1
    USB5 F1.2 U7.6 C20.1 D2.1
    V5 U7.2 U7.7 U2.4 C1.1 C21.2
    SW U2.3 L1.1
    BUCK_FB U2.5 R34.2 R35.2
    FB_MID R33.2 R34.1
    GND R35.1 R32.2
    PHY_MID R20.2 R32.1
    V33 R33.1 U10.28 U10.43 U10.44 U10.45 U3.1 FB1.1 U5.5 J2.1
    GND U10.3 U10.9 U10.14 U10.16 U10.19 U10.23 U10.29 U10.48 U6.7 U3.4 U7.1 R14.2
    Z_OUT J3.2 U4.13
    Z_IN J3.3 JP1.2
    DRV_TX U4.14 JP1.1
    LED_EN JP5.1 R36.2
    V33 JP5.2
    LED_A D8.2 R36.1
    STRAP8 U1.22 R7.1 D8.1
    Z_TX U1.24 U3.3
    Z_RX U1.25 U3.2
    IZ_RX U3.7 U4.12
    IZ_TX U3.6 U4.11
    ETH_CS U1.26 U10.32 R11.1
    ETH_IRQ U1.27 U10.36
    ETH_RST U1.28 U10.37 R12.1
    ETH_MISO U1.19 U10.34
    EP_CLK U1.15 U10.33 JP4.1
    DISP_CLK JP4.2 J2.4
    EP_MOSI U1.16 U10.35 JP3.1
    DISP_MOSI JP3.2 J2.3
    AV33 U10.4 U10.8 U10.11 U10.15 U10.17 U10.21 R22.1 R23.1 R26.1 FB1.2
    TXP U10.2 R23.2 J4.1
    TXN U10.1 R22.2 J4.2
    RXN U10.5 R24.1 C41.1
    RXP U10.6 R25.1 C42.1
    RJP C42.2 J4.3
    RJN C41.2 J4.6
    RCT J4.5 R24.2 R25.2 C43.1
    TCT J4.4 R26.2 C44.2
    XI Y1.3 U10.30 R21.2
    XO Y1.1 U10.31 R21.1
    V12 U10.22 C38.1
    TOCAP U10.20 C37.1
    EXRES R20.1 U10.10
    LINK U10.25 J4.10
    ACT U10.27 J4.11
    GND SW1.3 SW1.4 SW2.3 SW2.4 J4.8
    IO15 U11.1 R37.1 J5.5
    ETH_MISO U11.2 U1.19
    V33 U11.3 U11.7 U11.8 U12.2 C46.2 C47.2 R37.2 R38.2 R39.2
    GND U11.4 U12.5 C46.1 C47.1 J6.2
    EP_MOSI U11.5 U1.16
    EP_CLK U11.6 U1.15
    IO4 U12.7 R38.1 J5.3
    IO5 U12.8 R39.1 J5.4
    VBAT U12.6 J6.1
    MR SW1.1 SW1.2 U5.3
    EP_CS U1.5 J2.5
    HEART U1.29 JP2.1
    WDI JP2.2 U5.4
    """.strip().splitlines():
        require(*row.strip().split(' ',1))
    dnp={next(a[2] for a in values(f,'property') if a[2:] and a[1]=='Reference') for f in values(board,'footprint') if any(str(i)=='dnp' for a in values(f,'attr') for i in a)}
    assert dnp=={'J5',*('TP'+str(i) for i in range(1,12))},dnp
    for k in ['U7.8','U6.3','U6.5','U6.8','U10.7','U10.18','J4.7']:
        assert pins[k].startswith('unconnected-'),(k,pins[k])
    assert {k for k,n in pins.items() if n=='PASS12'}=={'J3.4','F2.1','TP11.1'}
    for kind in ['via','segment']:
        for e in values(board,kind):
            for point in (['at'] if kind=='via' else ['start','end']):
                x=one(e,point)[0]-60
                assert abs(x-53.4)>=.999,(x,e)
    for n in ['/SW','/BUCK_FB','/FB_MID','/OV_MID','/UV_MID','/PHY_MID']:
        assert not any(one(e,'net')[0]==n for e in values(board,'via'))
    lengths=[]
    for n in ['/USB_P','/USB_N']:
        assert len([v for v in values(board,'via') if one(v,'net')[0]==n])==2
        lengths.append(sum(math.dist(one(v,'start'),one(v,'end')) for v in values(board,'segment') if one(v,'net')[0]==n))
    print(name,len(pins),'pins. Net checks OK. USB from series resistors to module (mm)',[round(x,2) for x in lengths])
check(True)

def emc_review():
    board=loads((Path(__file__).parent/'Veetr-Air/Veetr-Air.kicad_pcb').read_text())
    vias=values(board,'via')
    grounds=[one(v,'at') for v in vias if one(v,'net')[0]=='/GND']
    for net in ('USB_P','USB_N','SW','BUCK_FB','FB_MID','OV_MID','UV_MID','PHY_MID','TXN','TXP','RXN','RXP','RJN','RJP','XI','XO'):
        tracks=[s for s in values(board,'segment') if one(s,'net')[0]=='/'+net]
        vs=[one(v,'at') for v in vias if one(v,'net')[0]=='/'+net]
        print(net,'trace total mm',round(sum(math.dist(one(s,'start'),one(s,'end')) for s in tracks),2),'vias',len(vs),'layers',sorted(set(one(s,'layer')[0] for s in tracks)))
        if net in ("TXN","TXP","RXN","RXP","RJN","RJP"):assert tracks and not vs and all(one(t,"layer")[0]=="F.Cu" for t in tracks)
        if net.startswith('USB'):
            print('nearest GND vias mm', [round(min(math.dist(v,g) for g in grounds),2) for v in vs])
    for zone in values(board,'zone'):
        print(one(zone,'layer')[0],one(zone,'net')[0],len(values(zone,'filled_polygon')),'filled polygons')
emc_review()
