import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from releases import package,verify

class Release(unittest.TestCase):
    def test_release(self):
        with tempfile.TemporaryDirectory() as folder:
            key=Path(folder)/"private"
            pub=Path(folder)/"public"
            subprocess.run(["openssl","ecparam","-name","prime256v1","-genkey","-noout","-out",str(key)],check=True)
            subprocess.run(["openssl","pkey","-in",str(key),"-pubout","-out",str(pub)],check=True)
            for profile,size in [("C28-H4",32),("C28-H8",48)]:
                data=bytearray(144)
                data[0],data[3],data[12],data[23],data[48]=233,size,13,1,56
                data[80:89]=b"veetr_c28"
                data+=pub.read_bytes()
                image=bytes(data)+hashlib.sha256(data).digest()
                record=package(profile,8,image,key,pub)
                verify(profile,8,image,record,pub)
                with self.assertRaises(ValueError):verify(profile,9,image,record,pub)
                with self.assertRaises(ValueError):verify(profile,8,image[:-1],record,pub)
                with self.assertRaises(ValueError):verify(profile,8,image,dict(record,profile="H2"),pub)
                with self.assertRaises(subprocess.CalledProcessError):
                    verify(profile,8,image,dict(record,signature="AA=="),pub)

if __name__=="__main__":unittest.main()
