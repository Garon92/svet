"""První výstupy na slavné hory (G031) – údaj „🧗 První výstup“ v kartě hory.

Ruční seznam podle české a anglické Wikipedie (rok a kdo první stál na vrcholu). Klíč je české jméno vrcholu
z data/priroda_popisky.json; když se jméno opakuje (Mount Olympus), rozliší ho výška: „jméno|výška“.
Používá ho build_data.py (vlastnost „pv“ u vrcholu).
"""

PRVNI_VYSTUP = {
    'Mount Everest': '1953 – Edmund Hillary a šerpa Tenzing Norgay',
    'K2': '1954 – Achille Compagnoni a Lino Lacedelli',
    'Kančendženga': '1955 – Joe Brown a George Band',
    'Nanga Parbat': '1953 – Hermann Buhl, poslední úsek k vrcholu šel úplně sám',
    'Dhaulágirí': '1960 – švýcarsko-rakouská výprava',
    'Mont Blanc': '1786 – Jacques Balmat a Michel-Gabriel Paccard',
    'Matterhorn': '1865 – Edward Whymper a šest dalších horolezců',
    'Kilimandžáro': '1889 – Hans Meyer, Ludwig Purtscheller a místní průvodce Yohani Lauwo',
    'Aconcagua': '1897 – Matthias Zurbriggen',
    'Denali': '1913 – Hudson Stuck, Harry Karstens, Walter Harper a Robert Tatum',
    'Elbrus': '1874 – vyšší západní vrchol, nižší východní už 1829',
    'Vinson Massif': '1966 – americká výprava',
    'Puncak Jaya': '1962 – Heinrich Harrer a jeho výprava',
    'Mount Kosciuszko': '1840 – cestovatel Paweł Edmund Strzelecki, který horu pojmenoval',
    'Grossglockner': '1800 – výprava, kterou vypravil korutanský biskup Salm',
    'Ararat': '1829 – Friedrich Parrot a Chačatur Abovjan',
    'Mount Cook': '1894 – Tom Fyfe, Jack Clarke a George Graham',
    'Chimborazo': '1880 – Edward Whymper s horskými vůdci Carrelovými',
    'Mount Rainier': '1870 – Hazard Stevens a Philemon Van Trump',
    'Mount Logan': '1925 – kanadsko-americká výprava',
    'Ojos del Salado': '1937 – Jan Alfred Szczepański a Justyn Wojsznis',
    'Triglav': '1778 – čtyři muži z Bohinje',
    'Mount Olympus|2917': '1913 – Christos Kakkalos, Frédéric Boissonnas a Daniel Baud-Bovy',
    'Zugspitze': '1820 – zeměměřič Josef Naus',
    'Monte Rosa': '1855 – anglicko-švýcarská výprava',
    'Kailás': 'nikdo – hora je posvátná a lézt na ni se nesmí',
}


def dopln(features):
    """Doplní vlastnost „pv“ (první výstup) vrcholům ze seznamu; vrátí počet doplněných."""
    n = 0
    for f in features:
        p = f['properties']
        if p.get('vrstva') != 'vrchol':
            continue
        text = PRVNI_VYSTUP.get(f"{p['name']}|{p.get('vyska')}") or PRVNI_VYSTUP.get(p['name'])
        if text:
            p['pv'] = text
            n += 1
    return n
