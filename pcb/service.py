# U1 land number, label, extension pin order. No connection to NC lands.
gpio={9:'IO4',10:'IO5',20:'IO15',30:'IO17',31:'IO16'}
header=['GND','V33',*gpio.values(),'GND']
testpoints=[
 (47,14,'GND','G'),(47,17,'V33','3V3'),(47,20,'V5','5V'),
 (47,43,'AUX5','AUX'),(47,46,'USB5','USB'),
 (57,44,'IGND','IG'),(61,44,'MAIN12','12'),(65,44,'ISO3','I3V'),
 (69,44,'Z_OUT','RX'),(73,44,'Z_IN','TX'),(77,44,'PASS12','VIN')]
def ports(add):
 add('J5','DNP 3V3 GPIO','Connector_PinHeader_2.54mm:PinHeader_1x08_P2.54mm_Vertical',4,30,' '.join(header))
 for i,(x,y,n,label) in enumerate(testpoints,1):
  add('TP'+str(i),'DNP '+label,'TestPoint:TestPoint_Pad_D1.5mm',x,y,n)
def legend(silk,rule):
 for i,t in enumerate(['G','3V3','4*','5*','15*','RX0','TX0','G']):silk(8,30+i*2.54,t,.85)
 for x,y,n,label in testpoints:silk(x+2.55 if x==47 else x,y if x==47 else y+2,label,.8)
 for x,y,x2,y2 in [(53.4,39,53.4,71),(55,41,81,41),(55,48,81,48),(2,27.5,18.5,27.5),(2,50,18.5,50),(55,51,81,51),(2,52,19,52)]:rule(x,y,x2,y2)
 silk(68,49.5,'RS-232   /   ISOLATED',.9)
 for i,t in enumerate(['G','RX','TX','+12']):silk(61.85+i*2.7,57.8,t,.8)
 silk(68,54.5,'VEETR AIR',1.6)
 silk(5.5,2,'RF',.9)
 silk(21,54,'LAN',1)
 silk(38,8.5,'E-PAPER',.8)
 silk(32,20,'5V SELECT')
 silk(5,65,'5V')
 silk(12,22.7,'RST')
 silk(20,22.7,'PAIR')
 for x,y,t in [(67,1,'SERV  /  RS-232'),(53,21,'DC-DC'),(14.5,30,'J5'),(14.5,37,'GPIO'),(14.5,40,'3V3'),(14.5,47,'*BOOT'),(68,39.95,'12V IN')]:silk(x,y,t,.85)
 for x,y,u,v in [(10.5,27.5,10.5,50),(18.5,27.5,18.5,50),(53.4,12,53.4,19),(55,40,55,41),(81,40,81,41),(55,48,55,51),(81,48,81,51)]:rule(x,y,u,v)
