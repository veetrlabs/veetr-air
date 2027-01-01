"""Local LAN only. No redirects, no proxy, signing key stays on this computer."""
import argparse, base64, hashlib, ipaddress, re, subprocess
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

def upload(args, image, status):
    from air_client import connect
    if args.release:
        signature={"X-Release":str(args.record["version"]), "X-SHA256":args.record["sha256"],
                   "X-Signature":args.record["signature"]}
    else:
        signature=sign(image,status['nonce'],args.key)
    h,headers=connect(args.ip,args.config,timeout=200)
    try:
        h.request('POST','/ota',image,{**headers,**signature})
        r=h.getresponse()
        r.read(128)
        if r.status!=200: raise OSError("Update rejected")
    finally:
        h.close()

if __name__ == '__main__':
    from air_client import connect, read
    p = argparse.ArgumentParser()
    p.add_argument('--config',type=Path,required=True)
    p.add_argument('ip',type=ipaddress.IPv4Address)
    p.add_argument('image',type=Path,nargs='?')
    p.add_argument('--release',choices=['C28-H4','C28-H8'])
    p.add_argument('--key',type=Path,default=root/'local.key')
    p.add_argument('--web',action='store_true')
    args=p.parse_args()
    if not args.ip.is_private: p.error('Use LAN address')
    if bool(args.image)==bool(args.release): p.error("Choose a local image or a release profile")
    if args.release:
        if not args.web: p.error("Use --web to confirm a published release")
        import json, http.client
        from releases import verify
        def fetch(name,limit):
            conn=http.client.HTTPSConnection("air.veetr.org",timeout=30)
            try:
                conn.request("GET","/firmware/"+name)
                res=conn.getresponse()
                data=res.read(limit+1)
                if res.status!=200 or len(data)>limit: raise ValueError("Release unavailable")
                return data
            finally:
                conn.close()
        records=json.loads(fetch("latest.json",4096))
        found=[r for r in records if r["profile"]==args.release]
        if len(found)!=1: p.error("No published firmware for this profile")
        args.record=found[0]
        version=args.record["version"]
        if type(version)!=int or not 8<=version<=999999999: p.error("Invalid version")
        image=fetch(f"{args.release}-{version}.bin",0x1e0000)
        verify(args.release,version,image,args.record)
    else:
        image=args.image.read_bytes()
    if args.web:
        from ota_web import serve
        serve(args,image,upload)
    else:
        status=read(args.ip,args.config,"/status")
        if status['model']!='C28' or status['trial'] or status['pairing']: raise SystemExit('Not ready')
        upload(args,image,status)
        print('Check /status after reboot for expected version and trial=0')
