"""Veetr Air signed releases. No bootloader, partition table, credentials or NVS."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from ota_web import candidate

ROOT = Path(__file__).resolve().parent
PROFILES = ("C28-H4", "C28-H8")


def message(profile, version, image):
    if profile not in PROFILES or candidate(image) != version or version < 8:
        raise ValueError("Wrong firmware version or profile")
    if image[3] >> 4 != (2 if profile == "C28-H4" else 3):
        raise ValueError("Wrong flash size")
    return f"veetr-air-v1:{profile}:{version}:{len(image)}:{hashlib.sha256(image).hexdigest()}".encode()


def verify(profile, version, image, record, public=ROOT/"main/ota.pem"):
    data = message(profile, version, image)
    if (record["profile"] != profile or record["version"] != version or
            record["size"] != len(image) or record["sha256"] != hashlib.sha256(image).hexdigest()
            or public.read_bytes() not in image):
        raise ValueError("Invalid release metadata or trust anchor")
    with tempfile.TemporaryDirectory() as folder:
        sig = Path(folder)/"signature"
        sig.write_bytes(base64.b64decode(record["signature"], validate=True))
        subprocess.run(["openssl", "dgst", "-sha256", "-verify", str(public),
                        "-signature", str(sig)], input=data, check=True, stdout=subprocess.DEVNULL)


def package(profile, version, image, key, public=ROOT/"main/ota.pem"):
    sig = subprocess.check_output(["openssl", "dgst", "-sha256", "-sign", str(key)],
                                  input=message(profile, version, image))
    record = dict(profile=profile, version=version, size=len(image),
                  sha256=hashlib.sha256(image).hexdigest(), signature=base64.b64encode(sig).decode())
    verify(profile, version, image, record, public)
    return record


def mirror(output):
    # Only use stable firmware releases. Other repository tags are unrelated.
    versions = subprocess.check_output(["gh","api","--paginate","repos/veetrlabs/veetr-air/releases?per_page=100",
        "--jq", ".[] | select(.draft == false and .prerelease == false) | .tag_name"],text=True)
    latest = max((int(t[4:]) for t in versions.splitlines() if re.fullmatch(r"fw-v[1-9][0-9]{0,8}",t)),default=0)
    output.mkdir(parents=True,exist_ok=True)
    if not latest:
        (output/"latest.json").write_text("[]")
        return
    with tempfile.TemporaryDirectory() as folder:
        subprocess.run(["gh","release","download",f"fw-v{latest}","--repo","veetrlabs/veetr-air",
                        "--dir",folder,"--pattern","*.bin","--pattern","latest.json"],check=True)
        records=json.loads((Path(folder)/"latest.json").read_text())
        if len(records)!=len(PROFILES):
            raise ValueError("Missing release files")
        for profile,record in zip(PROFILES,records):
            name=f"{profile}-{latest}.bin"
            image=(Path(folder)/name).read_bytes()
            verify(profile,latest,image,record)
            (output/name).write_bytes(image)
        (output/"latest.json").write_text(json.dumps(records))


if __name__ == "__main__":
    if sys.argv[1:] == ["mirror"]:
        mirror(ROOT.parent/"dist/firmware")
    else:
        version=int((ROOT/"version.txt").read_text())
        if sys.argv[1:] != [f"fw-v{version}"]:
            raise SystemExit("Tag must match version.txt")
        output=ROOT/"out/release"
        output.mkdir(exist_ok=True)
        records=[]
        with tempfile.TemporaryDirectory() as folder:
            key=Path(folder)/"release.key"
            key.write_text(os.environ.pop("RELEASE_KEY"))
            for profile,source in zip(PROFILES,("out","out-h8")):
                image=(ROOT/source/"veetr_c28.bin").read_bytes()
                records.append(package(profile,version,image,key))
                (output/f"{profile}-{version}.bin").write_bytes(image)
        (output/"latest.json").write_text(json.dumps(records))
