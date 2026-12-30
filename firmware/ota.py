"""Local LAN only. No redirects, no proxy, no secret sent to the device."""
import argparse, base64, hashlib, http.client, ipaddress, json, re, subprocess
from pathlib import Path
root = Path(__file__).resolve().parent

def sign(blob, nonce, key):
    if not re.fullmatch('[a-f0-9]{32}', nonce):
        raise ValueError('Invalid challenge')
    if not (blob[:1]==b'\xe9' and blob[12:14]==b'\x0d\x00' and
            blob[80:112].rstrip(b'\0')==b'veetr_c28' and len(blob)<=0x1e0000):
        raise ValueError('Expected C28 application image for ESP32-C6')
    sha = hashlib.sha256(blob).hexdigest()
    msg = f'C28:{nonce}:{len(blob)}:{sha}'.encode()
    sig = subprocess.check_output(['openssl','dgst','-sha256','-sign',str(key)],input=msg)
    return {'X-Signature':base64.b64encode(sig).decode(),'X-SHA256':sha}

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('ip',type=ipaddress.IPv4Address)
    p.add_argument('image',type=Path)
    p.add_argument('--key',type=Path,default=root/'local.key')
    args=p.parse_args()
    if not args.ip.is_private: p.error('Use LAN address')
    h=http.client.HTTPConnection(str(args.ip),timeout=200)
    h.request('GET','/status')
    r=h.getresponse()
    if r.status!=200: raise SystemExit(r.status)
    status=json.loads(r.read(65536))
    if status['model']!='C28' or status['trial'] or status['pairing']: raise SystemExit('Not ready')
    image=args.image.read_bytes()
    h.request('POST','/ota',image,sign(image,status['nonce'],args.key))
    r=h.getresponse()
    print(r.status,r.read(128))
    if r.status!=200: raise SystemExit(1)
    print('Check /status after reboot for expected version and trial=0')
