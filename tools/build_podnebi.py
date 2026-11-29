#!/usr/bin/env python3
"""Podnebí hlavních měst a krajských měst Česka: měsíční průměrné teploty a srážky + typ podnebí (Köppen).

Data: NASA POWER (klimatologie 2001–2025 z reanalýzy MERRA-2), volně použitelná.
Výsledek: data/podnebi.json. Stažené hodnoty se ukládají do tools/podnebi_cache.json,
takže další spuštění už síť nepotřebuje.
Spuštění: python3 tools/build_podnebi.py
"""
import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'tools' / 'podnebi_cache.json'
VYSTUP = ROOT / 'data' / 'podnebi.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
MESICE = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
DNI = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
URL = ('https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR'
       '&community=RE&longitude={lon:.4f}&latitude={lat:.4f}&format=JSON')


def stahni(lon, lat):
    for pokus in range(5):
        try:
            req = urllib.request.Request(URL.format(lon=lon, lat=lat), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                d = json.load(r)
            p = d['properties']['parameter']
            t = [p['T2M'][m] for m in MESICE]
            s = [p['PRECTOTCORR'][m] for m in MESICE]
            if min(t) <= -998 or min(s) < 0:
                return None
            return {'t': [round(x, 1) for x in t], 'p': [round(x * d_, 0) for x, d_ in zip(s, DNI)]}
        except Exception as e:  # noqa: BLE001 – síť občas zakolísá
            print('  opakuji', lon, lat, e)
            time.sleep(3 * (pokus + 1))
    return None


def koppen(t, p, lat):
    """Typ podnebí podle Köppena (hranice mírného a kontinentálního podnebí −3 °C jako v původní klasifikaci)."""
    mat = sum(t) / 12
    map_ = sum(p)
    thot, tcold = max(t), min(t)
    leto = [3, 4, 5, 6, 7, 8] if lat >= 0 else [9, 10, 11, 0, 1, 2]
    zima = [i for i in range(12) if i not in leto]
    p_leto = sum(p[i] for i in leto)
    if p_leto >= 0.7 * map_:
        pth = 2 * mat + 28
    elif map_ - p_leto >= 0.7 * map_:
        pth = 2 * mat
    else:
        pth = 2 * mat + 14
    if map_ < 10 * pth:
        return ('BW' if map_ < 5 * pth else 'BS') + ('h' if mat >= 18 else 'k')
    if tcold >= 18:
        pdry = min(p)
        if pdry >= 60:
            return 'Af'
        return 'Am' if pdry >= 100 - map_ / 25 else 'Aw'
    if thot < 10:
        return 'ET' if thot > 0 else 'EF'
    hlavni = 'C' if tcold > -3 else 'D'
    psdry = min(p[i] for i in leto)
    pwdry = min(p[i] for i in zima)
    pswet = max(p[i] for i in leto)
    pwwet = max(p[i] for i in zima)
    if psdry < 40 and psdry < pwwet / 3:
        druha = 's'
    elif pwdry < pswet / 10:
        druha = 'w'
    else:
        druha = 'f'
    teple = sum(1 for x in t if x >= 10)
    if thot >= 22:
        treti = 'a'
    elif teple >= 4:
        treti = 'b'
    elif hlavni == 'D' and tcold < -38:
        treti = 'd'
    else:
        treti = 'c'
    return hlavni + druha + treti


def main():
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    mista = []
    svet = json.loads((ROOT / 'data' / 'mesta.json').read_text())
    for f in svet['features']:
        pp = f['properties']
        if pp.get('typ') in ('hl', 'hl2'):
            mista.append((pp['name'], pp['id'], f['geometry']['coordinates']))
    cesko = json.loads((ROOT / 'data' / 'cesko_mesta.json').read_text())
    for f in cesko['features']:
        pp = f['properties']
        if pp.get('typ') in ('kraj', 'hl') and pp['name'] != 'Praha':
            mista.append((pp['name'], 'CZE', f['geometry']['coordinates']))
    vystup = []
    for i, (jmeno, stat, (lon, lat)) in enumerate(mista):
        klic = f'{lon:.3f},{lat:.3f}'
        if klic not in cache:
            print(f'{i + 1}/{len(mista)} {jmeno}')
            cache[klic] = stahni(lon, lat)
            CACHE.write_text(json.dumps(cache, ensure_ascii=False))
            time.sleep(0.3)
        d = cache[klic]
        if not d:
            print('  bez dat:', jmeno)
            continue
        vystup.append({'n': jmeno, 's': stat, 'b': [round(lon, 3), round(lat, 3)], 't': d['t'], 'p': [int(x) for x in d['p']],
                       'k': koppen(d['t'], d['p'], lat)})
    VYSTUP.write_text(json.dumps({'zdroj': 'NASA POWER (MERRA-2), průměry 2001–2025', 'mesta': vystup}, ensure_ascii=False, separators=(',', ':')))
    from collections import Counter
    print(len(vystup), 'míst', Counter(x['k'] for x in vystup).most_common())


if __name__ == '__main__':
    main()
