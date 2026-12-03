#!/bin/bash
# Uloží klíč Windy Webcams API jako tajemství služby Glóbu (WINDY_KEY) a ověří, že webkamery Windy jdou.
# Spuštění: bash tools/sluzba/klic-windy.sh
# Když klíč není ve schránce, otevře stránku https://api.windy.com/keys a počká, až ho tam zkopíruješ.
# Klíč se nikde nevypíše a po uložení se ze schránky smaže. Glóbus si webkamery Windy pak najde sám (bez nasazení).
set -euo pipefail
cd "$(dirname "$0")"

ze_schranky() { pbpaste 2>/dev/null | tr -d '[:space:]'; }
je_klic() { [[ "$1" =~ ^[A-Za-z0-9_-]{24,80}$ ]]; }

klic="$(ze_schranky)"
if ! je_klic "$klic"; then
  echo "Otevírám stránku s klíčem Windy – zkopíruj tam klíč (ikonka kopírování vedle klíče, nebo ho označ a dej ⌘C)."
  echo "Čekám na klíč ve schránce (nejvýš 5 minut)…"
  open "https://api.windy.com/keys"
  for _ in $(seq 1 300); do
    sleep 1
    klic="$(ze_schranky)"
    je_klic "$klic" && break
  done
fi
if ! je_klic "$klic"; then
  echo "Klíč se do schránky nedostal – zkus to znovu."
  exit 1
fi

printf '%s' "$klic" | npx wrangler secret put WINDY_KEY > /dev/null
unset klic
pbcopy < /dev/null
echo "Klíč je uložený ve službě. Zkouším webkamery…"
sleep 5
pocet="$(curl -s -m 20 -H 'Origin: https://garon92.github.io' 'https://globus-sluzba.garon92.workers.dev/kamery?lat=50.08&lon=14.42&r=50' \
  | python3 -c 'import json, sys; print(len(json.load(sys.stdin).get("kamery") or []))' 2> /dev/null || echo 0)"
if [ "${pocet:-0}" -gt 0 ]; then
  echo "✔ Webkamery Windy fungují – kolem Prahy jich služba našla $pocet. Hotovo, Glóbus je ukáže sám."
else
  echo "Služba zatím kamery Windy nevrátila – možná se zkopírovalo něco jiného než klíč. Zkopíruj klíč znovu a spusť příkaz ještě jednou."
fi
