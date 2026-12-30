from pathlib import Path
import sys,zipfile,collections
files=[p for p in Path(sys.argv[1]).iterdir() if p.suffix in '.gtl .g1 .g2 .gbl .gto .gbo .gts .gbs .gm1 .drl .gtp'.split()]
print([p.name for p in files])
assert len(files)==12 and sum(p.suffix=='.gtp' for p in files)==1
with zipfile.ZipFile('order/Veetr-Air.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(files):
  assert p.stat().st_size>100
  z.write(p,p.name)
with zipfile.ZipFile('order/Veetr-Air.zip') as z:assert z.testzip()==None
