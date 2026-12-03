#!/usr/bin/env python3
"""Kontrola volných webkamer v data/kamery.json: každá adresa obrázku musí vrátit obrázek (200, JPEG/PNG/WebP, aspoň 2 kB).

Kamery občas zmizí nebo změní adresu – nefunkční se vypíšou a skript skončí chybou. Spuštění: python3 tools/kontrola_kamer.py
Pozn.: kamera bóje NOAA (buoycam.php) někdy odmítá automatické dotazy – když v prohlížeči jde, je v pořádku.
"""
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'


def zkus(k):
    try:
        req = urllib.request.Request(k['o'], headers={'User-Agent': UA, 'Referer': 'https://garon92.github.io/svet/'})
        with urllib.request.urlopen(req, timeout=30) as r:
            typ = r.headers.get('Content-Type', '')
            data = r.read()
            # Některé servery (GeoNet) posílají obrázek jako application/octet-stream – rozhoduje začátek souboru.
            obrazek = typ.startswith('image/') or data[:3] == b'\xff\xd8\xff' or data[:8] == b'\x89PNG\r\n\x1a\n' or data[8:12] == b'WEBP'
            if r.status == 200 and obrazek and len(data) >= 2048:
                return None
            return f'{r.status} {typ} {len(data)} B'
    except Exception as e:  # noqa: BLE001 – vypíše se jakákoli chyba
        return str(e)[:120]


def main():
    kamery = json.loads((ROOT / 'data' / 'kamery.json').read_text())['kamery']
    with ThreadPoolExecutor(8) as ex:
        chyby = [(k['n'], c) for k, c in zip(kamery, ex.map(zkus, kamery)) if c]
    for n, c in chyby:
        print(f'✗ {n}: {c}')
    print(f'Webkamer {len(kamery)}, nefunkčních {len(chyby)}')
    sys.exit(1 if chyby else 0)


if __name__ == '__main__':
    main()
