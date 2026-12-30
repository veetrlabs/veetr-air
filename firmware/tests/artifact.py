"""Verify final binary images and offline OTA signing against the embedded key."""
import sys,struct,hashlib,subprocess,base64,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import ota
out=Path('out')
parts={}
end=0x9000
for magic,kind,sub,offset,size,name,flags in struct.iter_unpack('<HBBII16sI',(out/'partition-table.bin').read_bytes()):
    if magic!=0x50aa:break
    name=name.rstrip(b'\0').decode()
    assert end<=offset and offset+size<=4194304
    parts[name]=(offset,size)
    end=offset+size
assert parts['ota_0']==(0x20000,0x1e0000) and parts['ota_1']==(0x200000,0x1e0000)
assert parts['paa_cert']==(0x3e0000,131072) and parts['nvs'][1]==49152
app=(out/'veetr_c28.bin').read_bytes()
assert app[12:14]==b'\x0d\0' and app[80:112].rstrip(b'\0')==b'veetr_c28'
assert app[23]==1 and hashlib.sha256(app[:-32]).digest()==app[-32:]
print('Version',app[48:80].rstrip(b'\0').decode(),'app',len(app),'per OTA',parts['ota_0'][1],'free',1966080-len(app))
assert len(app)<=1966080
assert (out/'bootloader.bin').stat().st_size<=0x8000
assert Path('main/ota.pem').read_bytes() in app
assert 'CONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE=y' in Path('sdkconfig').read_text()
sym=(out/'symbols.txt').read_text()
assert app[48:80].rstrip(b'\0').decode()==Path('version.txt').read_text().strip()
for i in range(4):
    assert bytes.fromhex(f'3bb4610{i}9b2648d081def4244bea2071')[::-1] in app
for k in ('remote_init','remote_open','ble_sm_inject_io','SwitchWatch::OnEventData','SwitchWatch::OnSubscriptionEstablished','OpenThreadDnssdResolve','ServiceDiscovery::Server::ProcessQuery','BecomeLeader','otSrpServerSetEnabled','otDnsClientResolveService','pairing_code_thread','ble_gap_connect','esp_eth_mac_new_w5500','esp_ota_mark_app_valid_cancel_rollback','esp_ota_write','panel_start','vent_start','spiffs_attestation_trust_store'):
    assert k in sym,k
assert 'esp_wifi_init' not in sym
store=(out/'paa_cert.bin').read_bytes()
der=subprocess.check_output(['openssl','x509','-in','trust/ikea.pem','-outform','DER'])
assert bytes.fromhex('6B318CFCE99920D7328F5F436D5EA332B8B75D9A') in der
assert der==(Path('paa_cert/ikea.der').read_bytes())
roots=list(Path('paa_cert').glob('*.der'))
assert len(roots)==41
for f in roots:
    b=f.read_bytes()
    # SPIFFS data pages 256 bytes with 5 bytes of header
    assert all(b[i:i+251] in store for i in range(0,len(b),251)),f
print('41 PAA DER payloads including IKEA, ELF features and partition table OK')
if Path('local.key').is_file():
    nonce='ba'*16
    h=ota.sign(app,nonce,Path('local.key'))
    with tempfile.TemporaryDirectory() as d:
        sig=Path(d)/'sig';sig.write_bytes(base64.b64decode(h['X-Signature']))
        for i in [0,1]:
            msg=f'C28:{nonce}:{len(app)+i}:{hashlib.sha256(app).hexdigest()}'.encode()
            r=subprocess.run(['openssl','dgst','-sha256','-verify','main/ota.pem','-signature',str(sig)],input=msg,capture_output=True)
            assert (r.returncode==0)==(i==0)
    print('Local OTA signature OK, changed length rejected')
