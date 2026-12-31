"""Check the H8 quote variant, flash map and RC3 part numbers."""
import csv
from pathlib import Path

fw = Path(__file__).resolve().parents[1]
pcb = fw.parent / "pcb"


def bom(path):
    with path.open(newline="") as src:
        return list(csv.reader(src))


rows = bom(pcb / "order/Veetr-Air-BOM.csv")
u1 = rows.index(["ESP32-C6-MINI-1U-H4", "U1", "ESP32-C6-MINI-1U", "C20627095"])
rows[u1] = ["ESP32-C6-MINI-1U-H8", "U1", "ESP32-C6-MINI-1U", "C9900163889"]
assert rows == bom(pcb / "variants/h8/Veetr-Air-H8-BOM.csv")

base = (fw / "partitions.csv").read_text().splitlines()
expanded = (fw / "partitions-h8.csv").read_text().splitlines()
assert expanded[:-1] == base
name, kind, subtype, offset, size, flags = map(str.strip, expanded[-1].split(","))
assert (name, kind, subtype, flags) == ("history", "data", "0x40", "")
assert int(offset, 0) == int(size, 0) == 4 * 1024**2

parts = {row[1]: row[-1] for row in rows}
assert parts["U11"] == "C97521" and parts["U12"] == "C722467"

assert parts["J6"] == "C5375986"
