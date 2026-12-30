set -eu
cd "$(dirname "$0")"
k=${KICAD_CLI:-"$HOME/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli"}
for b in Veetr-Air;do
 (cd "$b"
 "$k" sch erc --exit-code-violations -o ERC.txt *.kicad_sch
 "$k" sch export pdf -o "$b.pdf" *.kicad_sch
 "$k" pcb drc --exit-code-violations --refill-zones --save-board --schematic-parity --all-track-errors --severity-all -o DRC.txt *.kicad_pcb
 grep '^\[' DRC.txt|cut -d: -f1|sort|uniq -c
 )
done
python3 verify.py
