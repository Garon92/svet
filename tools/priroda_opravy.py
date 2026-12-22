#!/usr/bin/env python3
"""Opravy popisků přírody z Natural Earth: polohy a výšky hor, chybná jména a odkazy na články.

Natural Earth kreslí mapu světa, ne vrcholy: třetina hor v něm leží přes kilometr vedle a některé celky vedou na
stejnojmenné místo jinde (Olymp na horu v USA, Flores na Azorách na ostrov v Indonésii). Ručně ověřené opravy jsou
v priroda_opravy.json. Používá je build_data.py; do hotových dat je promítne
    python3 tools/priroda_opravy.py
Opakované spuštění už nic nezmění.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OPRAVY = json.loads((ROOT / 'tools' / 'priroda_opravy.json').read_text())


def _bod(poloha):
    return {'type': 'Point', 'coordinates': list(poloha)}


def _blizko(f, bod, o):
    return all(abs(a - b) <= o for a, b in zip(f['geometry']['coordinates'], bod))


def oprav_popisky(body, pohori, natoceni=None):
    """Upraví popisky na místě. Vrací opravy, pro které se popisek nenašel (změnil se zdroj)."""
    chybi = []
    for vrstva, jmeno, puvodne, zmena in OPRAVY['opravy']:
        nove = (zmena or {}).get('name', jmeno), (zmena or {}).get('bod', puvodne)
        f = next((f for f in body if f['properties']['vrstva'] == vrstva and (
            f['properties']['name'] == jmeno and _blizko(f, puvodne, 0.006)
            or zmena is not None and f['properties']['name'] == nove[0] and _blizko(f, nove[1], 0.006))), None)
        if f is None:
            if zmena is not None:
                chybi.append(f'{vrstva} {jmeno} {puvodne}')
        elif zmena is None:
            body.remove(f)
        else:
            f['properties'].update({k: v for k, v in zmena.items() if k != 'bod'})
            if 'bod' in zmena:
                f['geometry'] = _bod(zmena['bod'])
            if vrstva == 'pohori':
                pohori[f['properties']['pid']]['properties'].update({k: v for k, v in zmena.items() if k in ('name', 'wiki')})
    znam = {(f['properties']['vrstva'], f['properties']['name']) for f in body}
    for vrstva, jmeno, poloha, vlastnosti in OPRAVY['nove']:
        if (vrstva, jmeno) not in znam:
            body.append({'type': 'Feature', 'properties': {'vrstva': vrstva, 'name': jmeno, **vlastnosti}, 'geometry': _bod(poloha)})
    # Pohoří bez českého jména na Wikidatech nemají popisek vůbec; plochu už v datech mají.
    for pid, zdroj, jmeno, wiki in OPRAVY['pohori']:
        p = pohori[pid]['properties']
        p.update(name=jmeno, wiki=wiki)
        if ('pohori', jmeno) not in znam and natoceni:
            poloha, rot, minz = natoceni(pohori[pid], p['sr'])
            body.append({'type': 'Feature', 'properties': {'vrstva': 'pohori', 'name': jmeno, 'sr': p['sr'], 'minz': minz, 'rot': rot,
                         'wiki': wiki, 'cz': p['cz'], 'pid': pid}, 'geometry': _bod(poloha)})
    return chybi


def oprav_staty(info):
    """Nejvyšší hora na kartě státu. Stejná hora musí mít na mapě i na kartě stejnou výšku."""
    for kod, zmena in OPRAVY['staty'].items():
        if kod in info:
            info[kod]['vrchol'] = {**(info[kod].get('vrchol') or {}), **zmena} if zmena else None


def natoceni(f, sr):
    """Poloha a sklon popisku pohoří stejně jako v build_data.py (potřebuje shapely)."""
    from shapely.geometry import shape
    import build_data
    g = shape(f['geometry'])
    b = build_data.label_point(g)
    return [round(b.x, 2), round(b.y, 2)], build_data.axis_rotation(g), {1: 2, 2: 3.5, 3: 4, 4: 5.3}.get(sr, 5.4)


def main():
    import hory_vystupy
    data = {n: json.loads((ROOT / 'data' / f'{n}.json').read_text()) for n in ('priroda_popisky', 'pohori', 'staty_info')}
    body = data['priroda_popisky']['features']
    pred = json.dumps(data, ensure_ascii=False)
    chybi = oprav_popisky(body, data['pohori']['features'], natoceni)
    hory_vystupy.dopln(body)
    oprav_staty(data['staty_info'])
    for ch in chybi:
        print('nenalezeno:', ch)
    if json.dumps(data, ensure_ascii=False) == pred:
        return print('beze změny')
    for n, d in data.items():
        (ROOT / 'data' / f'{n}.json').write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(body)} popisků přírody, opravy zapsány')


if __name__ == '__main__':
    main()
