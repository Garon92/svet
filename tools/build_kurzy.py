#!/usr/bin/env python3
"""Kurzy měn ČNB → data/kurzy.json (karta státu: „1 euro ≈ 24 Kč“).

Denní kurzy devizového trhu České národní banky (veřejný textový soubor). Kurz je statický – platí k datu
v souboru; obnoví se dalším spuštěním:
    python3 tools/build_kurzy.py
"""
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL = 'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'


def main():
    text = urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': UA}), timeout=60).read().decode('utf-8')
    radky = [r for r in text.splitlines() if r.strip()]
    d, m, y = radky[0].split()[0].split('.')
    kurzy = {}
    for r in radky[2:]:
        _zeme, _mena, mnozstvi, kod, kurz = r.split('|')
        kurzy[kod] = round(float(kurz.replace(',', '.')) / int(mnozstvi), 5)
    cil = ROOT / 'data' / 'kurzy.json'
    cil.write_text(json.dumps({'datum': f'{y}-{m}-{d}', 'zdroj': 'ČNB', 'kurzy': kurzy}, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {len(kurzy)} měn k {d}. {m}. {y}')


if __name__ == '__main__':
    main()
