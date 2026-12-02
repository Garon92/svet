#!/bin/bash
# Celý test lokálně (A081): všech 18 částí ve vlnách po PARALEL souběžně (výchozí podle počtu jader, 1 až 4),
# každá část ve vlně na vlastním portu od 8772. Logy jsou v dočasné složce, na konci souhrn a první chyby.
#   bash tools/test_vse.sh             … všechny části
#   bash tools/test_vse.sh 1 5 12      … jen vybrané části
#   PARALEL=2 bash tools/test_vse.sh   … nejvýš dvě části najednou (slabší počítač)
# Potřebuje Playwright s prohlížečem Chromium (NODE_PATH ukáže, kde je nainstalovaný).
set -u
cd "$(dirname "$0")/.." || exit 2
JADER=$(sysctl -n hw.ncpu 2>/dev/null || nproc 2>/dev/null || echo 4)
VYCHOZI=$(( JADER / 3 ))
[ "$VYCHOZI" -lt 1 ] && VYCHOZI=1
[ "$VYCHOZI" -gt 4 ] && VYCHOZI=4
PARALEL=${PARALEL:-$VYCHOZI}
if [ $# -gt 0 ]; then CASTI=("$@"); else CASTI=($(seq 1 18)); fi
LOGY=$(mktemp -d "${TMPDIR:-/tmp}/globus-test.XXXXXX")
echo "Části: ${CASTI[*]} · souběžně ${PARALEL} · logy: ${LOGY}"
i=0
while [ "$i" -lt "${#CASTI[@]}" ]; do
  pidy=()
  for ((s = 0; s < PARALEL && i < ${#CASTI[@]}; s++, i++)); do
    c=${CASTI[$i]}
    CAST="$c/18" PORT=$((8772 + s)) node tools/test_casti.cjs > "$LOGY/cast_$c.log" 2>&1 &
    pidy+=($!)
  done
  wait "${pidy[@]}"
done
chyb=0
for c in "${CASTI[@]}"; do
  f="$LOGY/cast_$c.log"
  if grep -q 'Vše v pořádku' "$f"; then
    echo "část $c: ✔"
  else
    echo "část $c: ✗"
    grep -E 'Neprošlo|Error|stav stránky' "$f" | head -3 | cut -c1-300
    chyb=$((chyb + 1))
  fi
done
echo "Neprošlo částí: $chyb z ${#CASTI[@]}"
[ "$chyb" -eq 0 ]
