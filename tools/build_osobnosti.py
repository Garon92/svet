#!/usr/bin/env python3
"""Slavní Češi – kde se narodili → data/osobnosti.json (vrstva „Slavní Češi“).

Seznam osobností a „čím je slavný/á“ je ruční (pro děti); rok narození, úmrtí a místo narození (s polohou)
doplní Wikidata (CC0: P569, P570, P19 a P625 místa) podle článku české Wikipedie. Stažená data se uloží
do tools/zdroje/osobnosti.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_osobnosti.py
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'osobnosti.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# (článek české Wikipedie, ikona, čím je slavný/á)
OSOBNOSTI = [
    ('Karel IV.', '👑', 'Český král a římský císař. Založil Karlovu univerzitu, postavil Karlův most a hrad Karlštejn.'),
    ('Jan Hus', '📖', 'Kazatel a mistr pražské univerzity. Chtěl, aby církev byla poctivější, a kvůli tomu ho upálili.'),
    ('Jan Žižka', '🛡️', 'Slavný husitský vojevůdce, který nikdy neprohrál bitvu.'),
    ('Jan Amos Komenský', '🏫', 'Učitel národů – chtěl, aby se děti učily hrou a s obrázky. Napsal knihu Orbis pictus.'),
    ('Prokop Diviš', '⚡', 'Kněz a vynálezce, který postavil jeden z prvních hromosvodů na světě.'),
    ('Josef Ressel', '🚢', 'Vynálezce lodního šroubu, který pohání lodě dodnes.'),
    ('Karel Hynek Mácha', '🌙', 'Básník, který napsal báseň Máj.'),
    ('Bedřich Smetana', '🎼', 'Skladatel – složil Mou vlast se slavnou Vltavou a operu Prodaná nevěsta.'),
    ('Božena Němcová', '📚', 'Spisovatelka – napsala Babičku a sbírala české pohádky.'),
    ('Antonín Dvořák', '🎻', 'Skladatel – jeho Novosvětskou symfonii si vzal Neil Armstrong s sebou na Měsíc.'),
    ('Gregor Mendel', '🌱', 'Zakladatel genetiky – na hrášku zkoumal, jak se dědí vlastnosti.'),
    ('Tomáš Garrigue Masaryk', '🎩', 'První prezident Československa.'),
    ('Sigmund Freud', '🛋️', 'Lékař, který zkoumal, jak funguje lidská mysl a sny.'),
    ('Leoš Janáček', '🎶', 'Skladatel – napsal operu Příhody lišky Bystroušky.'),
    ('Alfons Mucha', '🎨', 'Malíř a výtvarník, jeho krásné plakáty zná celý svět.'),
    ('Tomáš Baťa', '👞', 'Podnikatel, který ze Zlína udělal město bot – jeho obuv se prodávala po celém světě.'),
    ('Ferdinand Porsche', '🚗', 'Konstruktér aut – navrhl Volkswagen Brouk.'),
    ('Ema Destinnová', '🎤', 'Slavná operní pěvkyně – je na dvoutisícikorunové bankovce.'),
    ('Karel Čapek', '🤖', 'Spisovatel – ve hře R.U.R. poprvé použil slovo robot (vymyslel ho jeho bratr Josef). Napsal i Dášeňku.'),
    ('Josef Lada', '🐈', 'Malíř a ilustrátor – kreslil Mikeše, vesnice a zimu na obrázcích.'),
    ('Bohuslav Martinů', '🎹', 'Skladatel, který se narodil a vyrůstal ve věži kostela v Poličce.'),
    ('Jaroslav Heyrovský', '🧪', 'Chemik, první Čech s Nobelovou cenou za vědu – vynalezl polarograf.'),
    ('Jan Janský', '🩸', 'Lékař, který jako první rozdělil lidskou krev do čtyř skupin.'),
    ('Otto Wichterle', '👁️', 'Chemik, který vynalezl měkké kontaktní čočky – přístroj na jejich výrobu si postavil doma ze stavebnice Merkur.'),
    ('Jiří Trnka', '🎎', 'Mistr loutkových filmů a ilustrátor dětských knížek.'),
    ('Zdeněk Miler', '🐭', 'Výtvarník, který vymyslel Krtečka.'),
    ('Emil Zátopek', '🏃', 'Běžec – na olympiádě v Helsinkách 1952 vyhrál tři zlaté medaile.'),
    ('Věra Čáslavská', '🤸', 'Gymnastka se sedmi zlatými olympijskými medailemi.'),
    ('Václav Havel', '🕊️', 'Spisovatel a první prezident České republiky.'),
    ('Vladimír Remek', '🚀', 'První Čech ve vesmíru – letěl v roce 1978.'),
    ('Martina Navrátilová', '🎾', 'Tenistka, která devětkrát vyhrála Wimbledon ve dvouhře – víc než kdokoli jiný.'),
    ('Dominik Hašek', '🥅', 'Hokejový brankář, hrdina olympiády v Naganu 1998.'),
    ('Jaromír Jágr', '🏒', 'Hokejista, jeden z nejlepších hráčů v historii NHL.'),
    ('Jan Železný', '🎯', 'Oštěpař – třikrát olympijský vítěz a držitel světového rekordu.'),
    ('Martina Sáblíková', '⛸️', 'Rychlobruslařka – trojnásobná olympijská vítězka.'),
    ('Ester Ledecká', '🏂', 'Vyhrála olympijské zlato na lyžích i na snowboardu.'),
]


def api(params):
    url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({**params, 'format': 'json'})
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60))


def hodnota(e, p, druh):
    for c in e.get('claims', {}).get(p, []):
        v = c.get('mainsnak', {}).get('datavalue', {}).get('value')
        if v is None:
            continue
        if druh == 'rok':
            return int(v['time'][1:5]) if v['time'][0] == '+' else -int(v['time'][1:5])
        if druh == 'id':
            return v.get('id')
        if druh == 'bod':
            return [round(v['longitude'], 4), round(v['latitude'], 4)]
    return None


def stahni():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    out = {}
    tituly = [t for t, *_ in OSOBNOSTI]
    mista = set()
    for i in range(0, len(tituly), 40):
        d = api({'action': 'wbgetentities', 'sites': 'cswiki', 'titles': '|'.join(tituly[i:i + 40]), 'props': 'claims|sitelinks', 'sitefilter': 'cswiki'})
        for e in d['entities'].values():
            titul = e.get('sitelinks', {}).get('cswiki', {}).get('title')
            if not titul:
                continue
            misto = hodnota(e, 'P19', 'id')
            out[titul] = {'nar': hodnota(e, 'P569', 'rok'), 'zem': hodnota(e, 'P570', 'rok'), 'misto': misto}
            if misto:
                mista.add(misto)
    mista = sorted(mista)
    info = {}
    for i in range(0, len(mista), 40):
        d = api({'action': 'wbgetentities', 'ids': '|'.join(mista[i:i + 40]), 'props': 'claims|labels', 'languages': 'cs'})
        for qid, e in d['entities'].items():
            info[qid] = {'n': e.get('labels', {}).get('cs', {}).get('value'), 'bod': hodnota(e, 'P625', 'bod')}
    for o in out.values():
        o['misto'] = info.get(o['misto'], {})
    ZDROJ.parent.mkdir(parents=True, exist_ok=True)
    ZDROJ.write_text(json.dumps(out, ensure_ascii=False, indent=1))
    return out


def main():
    d = stahni()
    mista = {}
    for titul, ikona, cim in OSOBNOSTI:
        o = d.get(titul)
        if not o or not o['misto'].get('bod'):
            print('! bez místa narození', titul, o)
            continue
        jmeno = titul.replace(' (', '|').split('|')[0]
        clovek = {'n': jmeno, 'ik': ikona, 'cim': cim, 'wiki': titul, 'nar': o['nar']}
        if o.get('zem'):
            clovek['zem'] = o['zem']
        klic = (o['misto'].get('n'), tuple(o['misto']['bod']))
        mista.setdefault(klic, []).append(clovek)
        print(f"{jmeno}: {o['nar']}–{o.get('zem') or ''}, {o['misto'].get('n')} {o['misto']['bod']}")
    # Jeden bod na místo narození (v Praze se jich narodilo víc) – seznam lidí jde do karty.
    features = []
    for (misto, bod), lidi in mista.items():
        # Bez emoji – písmo mapy má jen latinku a pár značek (jinak by mapa hledala chybějící znaky).
        popisek = lidi[0]['n'] if len(lidi) == 1 else f"{misto} ({len(lidi)})"
        features.append({'type': 'Feature', 'properties': {'misto': misto, 'lidi': lidi, 'popisek': popisek, 'pocet': len(lidi)},
                         'geometry': {'type': 'Point', 'coordinates': list(bod)}})
    cil = ROOT / 'data' / 'osobnosti.json'
    cil.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {sum(len(x) for x in mista.values())} osobností na {len(features)} místech, {cil.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
