set -eu
k=${KICAD_CLI:-"$HOME/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli"}
tmp=$(mktemp -d)
"$k" pcb export gerbers --layers F.Cu,In1.Cu,In2.Cu,B.Cu,F.Mask,B.Mask,F.Silkscreen,B.Silkscreen,Edge.Cuts,F.Paste -o "$tmp/" Veetr-Air/*.kicad_pcb
"$k" pcb export drill --excellon-separate-th --excellon-oval-format route -o "$tmp/" Veetr-Air/*.kicad_pcb
python3 gerbers.py "$tmp"
