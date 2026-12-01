"""Týdenní kontrola cizích služeb, ze kterých glóbus bere data za běhu (dlaždice, fotky, počasí, rádia…).

Když některá neodpovídá, skript skončí chybou – GitHub pak pošle e-mail, že kontrola neprošla, a je jasné,
kterou část webu prověřit (web sám výpadky ohlásí dítěti jednou hláškou a funguje dál bez té služby).

Spuštění: python3 tools/kontrola_zdroju.py
"""
import json
import sys
import time
import urllib.request

UA = 'AtlasSvetaGlobus/1.0 (static educational website; source check)'

# (název, adresa, co musí odpověď obsahovat – nebo None, když stačí stav 200)
ZDROJE = [
    ('Satelit (Esri World Imagery)', 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/3/2/4', None),
    ('Přírodní podklad (NASA GIBS)', 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/3/2/4.jpeg', None),
    ('Noc (NASA Black Marble)', 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/3/2/4.png', None),
    ('Výšky terénu (AWS Terrarium)', 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/3/4/2.png', None),
    ('Podrobná mapa (OpenFreeMap)', 'https://tiles.openfreemap.org/planet', 'tiles'),
    ('Wikipedie (souhrny)', 'https://cs.wikipedia.org/api/rest_v1/page/summary/Praha', 'extract'),
    ('Wikimedia Commons (fotky)', 'https://commons.wikimedia.org/w/api.php?action=query&format=json&list=geosearch&gscoord=50.087%7C14.421&gsradius=1000&gslimit=1&gsnamespace=6', 'geosearch'),
    ('iNaturalist (zvířata a rostliny)', 'https://api.inaturalist.org/v1/observations?lat=50.08&lng=14.42&radius=2&per_page=1', 'results'),
    ('Počasí (Open-Meteo)', 'https://api.open-meteo.com/v1/forecast?latitude=50.08&longitude=14.42&current=temperature_2m', 'current'),
    ('Zemětřesení (USGS)', 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson', 'features'),
    ('Poloha ISS (wheretheiss.at)', 'https://api.wheretheiss.at/v1/satellites/25544', 'latitude'),
    ('Rádia (Radio Browser)', 'https://all.api.radio-browser.info/json/stats', 'stations'),
    ('Hledání na internetu (Nominatim)', 'https://nominatim.openstreetmap.org/search?q=Praha&format=json&limit=1', 'lat'),
    ('Dalekohled – snímky oblohy (CDS HiPS)', 'https://alasky.cds.unistra.fr/MellingerRGB/properties', 'Mellinger'),
    ('Dalekohled – vyhledání přehledu (CDS MocServer)', 'https://alasky.cds.unistra.fr/MocServer/query?ID=CDS/P/DSS2/color&fmt=json&get=record', 'DSS2'),
]


def zkus(url, musi):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        telo = r.read(400_000)
        if r.status != 200:
            raise RuntimeError(f'HTTP {r.status}')
    if musi and musi.encode() not in telo:
        raise RuntimeError(f'v odpovědi chybí „{musi}“')
    return len(telo)


def main():
    chyby = []
    for nazev, url, musi in ZDROJE:
        for pokus in range(2):
            try:
                velikost = zkus(url, musi)
                print(f'✓ {nazev} ({velikost // 1024} kB)')
                break
            except Exception as e:  # noqa: BLE001 – vypsat jakoukoli chybu služby
                if pokus:
                    print(f'✗ {nazev}: {e}')
                    chyby.append(nazev)
                else:
                    time.sleep(5)
        time.sleep(1)  # ohleduplně k cizím službám
    if chyby:
        print(json.dumps({'nefunguje': chyby}, ensure_ascii=False))
        sys.exit(1)
    print('Všechny zdroje odpovídají.')


if __name__ == '__main__':
    main()
