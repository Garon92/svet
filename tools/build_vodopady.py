#!/usr/bin/env python3
"""Vodopády světa a Česka pro vrstvu „Vodopády“ → data/vodopady.json.

Seznam (české jméno, výška, kde, zajímavost pro děti, článek české Wikipedie) je ruční; polohu doplní Wikidata
(CC0, vlastnost P625) podle identifikátoru. Stažená data se uloží do tools/zdroje/vodopady.json (mimo git),
další spuštění už síť nepotřebuje. Kde bod z Wikidat neleží u vodopádu, platí ruční oprava v POLOHY:
    python3 tools/build_vodopady.py
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'vodopady.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# (Wikidata, jméno, výška v m, kde, zajímavost, článek české Wikipedie | None)
VODOPADY = [
    ('Q80299', 'Angelův vodopád', 979, 'Venezuela', 'Nejvyšší vodopád na světě – voda padá skoro kilometr, takže se cestou rozpráší na mlhu.', 'Salto Angel'),
    ('Q223649', 'Tugela', 948, 'Jihoafrická republika', 'Druhý nejvyšší vodopád světa – padá v pěti stupních z Dračích hor.', 'Tugela (vodopád)'),
    ('Q512389', 'Gocta', 771, 'Peru', 'Padá ve dvou stupních v peruánském pralese. Místní ho znali odedávna, svět se o něm dozvěděl až v roce 2006.', 'Gocta'),
    ('Q491677', 'Yosemitský vodopád', 739, 'USA', 'Jeden z nejvyšších vodopádů Severní Ameriky, padá ze žulových skal v Yosemitském národním parku.', 'Yosemitský vodopád'),
    ('Q38408', 'Sutherland Falls', 580, 'Nový Zéland', 'Jeden z nejvyšších vodopádů Nového Zélandu, padá ve třech stupních v horách u Milford Sound.', None),
    ('Q1496402', 'Vodopád Gavarnie', 422, 'Francie', 'Nejvyšší vodopád evropské části Francie, padá ve skalním kotli v Pyrenejích.', 'Cirque de Gavarnie'),
    ('Q639731', 'Krimmelské vodopády', 380, 'Rakousko', 'Nejvyšší vodopády Rakouska, padají ve třech stupních v Alpách.', 'Krimmelské vodopády'),
    ('Q40417', 'Wallamanův vodopád', 268, 'Austrálie', 'Nejvyšší vodopád Austrálie, který padá v jednom kuse.', 'Wallamanův vodopád'),
    ('Q672241', 'Džók', 253, 'Indie', 'Jeden z nejvyšších vodopádů Indie – nejmohutnější je v době monzunových dešťů.', 'Džók'),
    ('Q38120', 'Kaieteur', 226, 'Guyana', 'Jeden z nejmohutnějších vodopádů světa – velká řeka tu padá z jednoho stupně uprostřed pralesa.', 'Kaieteur'),
    ('Q37319', 'Multnomah Falls', 189, 'USA', 'Padá ve dvou stupních a mezi nimi vede kamenný most.', None),
    ('Q38588', 'Vøringsfossen', 182, 'Norsko', 'Nejznámější vodopád Norska – padá do hlubokého kaňonu.', 'Vøringsfossen'),
    ('Q38580', 'Mramorový vodopád', 165, 'Itálie', 'Umělý vodopád, který postavili už staří Římané. Vodu dnes pouštějí jen v určitých hodinách.', 'Mramorový vodopád'),
    ('Q772653', 'Pančavský vodopád', 148, 'Česko', 'Nejvyšší vodopád Česka – v Krkonoších padá do Labského dolu.', 'Pančavský vodopád'),
    ('Q43278', 'Viktoriiny vodopády', 108, 'Zambie a Zimbabwe', 'Místní mu říkají „Kouř, který hřmí“ – oblak vodní tříště je vidět na desítky kilometrů.', 'Viktoriiny vodopády'),
    ('Q37580', 'Kegon', 97, 'Japonsko', 'Jeden ze tří nejkrásnějších vodopádů Japonska.', None),
    ('Q36332', 'Iguaçu', 82, 'Argentina a Brazílie', 'Soustava asi 275 vodopádů na hranici Argentiny a Brazílie.', 'Iguaçu (vodopády)'),
    ('Q38432', 'Chuang-kuo-šu', 78, 'Čína', 'Jeden z největších vodopádů Číny – za vodní stěnou vede jeskyně Vodní opona.', 'Chuang-kuo-šu'),
    ('Q1130718', 'Skógafoss', 60, 'Island', 'Za slunečných dní je ve vodní tříšti vidět duha.', 'Skógafoss'),
    ('Q777882', 'Seljalandsfoss', 60, 'Island', 'Za vodopádem vede stezka – dá se projít až za padající vodu.', 'Seljalandsfoss'),
    ('Q34221', 'Niagarské vodopády', 51, 'Kanada a USA', 'Tři vodopády na hranici Kanady a USA, kam se jezdí dívat lidé z celého světa.', 'Niagarské vodopády'),
    ('Q210280', 'Dettifoss', 44, 'Island', 'Nejmohutnější vodopád Evropy – burácí uprostřed islandských skal.', 'Dettifoss'),
    ('Q495475', 'Murchisonovy vodopády', 43, 'Uganda', 'Řeka Nil se tu prodírá skalní průrvou širokou jen asi 7 metrů.', 'Murchisonovy vodopády'),
    ('Q1266055', 'Tisissat', 42, 'Etiopie', 'Vodopád na Modrém Nilu – v místní řeči se jmenuje „Kouřící voda“.', 'Tisissat'),
    ('Q38519', 'Gullfoss', 32, 'Island', 'Zlatý vodopád padá ve dvou stupních do úzké soutěsky.', 'Zlatý vodopád'),
    ('Q983252', 'Ban Gioc', 30, 'Vietnam a Čína', 'Široký vodopád na hranici Vietnamu a Číny.', 'Ban Gioc'),
    ('Q214924', 'Rýnské vodopády', 23, 'Švýcarsko', 'Největší vodopád střední Evropy – Rýn tu padá přes skalní stupeň v celé své šíři.', 'Rýnské vodopády'),
    ('Q3564928', 'Mumlavský vodopád', 10, 'Česko', 'Vodopád v Krkonoších u Harrachova – voda tu v žulovém korytě vymlela obří hrnce.', 'Mumlavský vodopád'),
    ('Q8547563', 'Rešovské vodopády', 10, 'Česko', 'Kaskády na říčce Huntavě v Nízkém Jeseníku.', 'Rešovské vodopády'),
    ('Q11924944', 'Vodopády Bílé Opavy', 8, 'Česko', 'Kaskády v Jeseníkách pod Pradědem – kolem nich vede stezka po lávkách a schodech.', 'Vodopády Bílé Opavy'),
]


# Tady bod z Wikidat míří vedle: Dettifoss o 840 m, Kaieteur o 390, Skógafoss o 295, ostatní o 235 m.
# Opravené souřadnice jsou z OpenStreetMap (waterway=waterfall), u Angelova vodopádu podle hrany ve výškové mapě.
POLOHY = {
    'Q210280': [-16.3845, 65.8144],
    'Q38120': [-59.4808, 5.1749],
    'Q1130718': [-19.5113, 63.5321],
    'Q80299': [-62.5375, 5.9684],
    'Q777882': [-19.9882, 63.6155],
}


def polohy():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    ids = '|'.join(q for q, *_ in VODOPADY)
    url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': ids, 'props': 'claims', 'format': 'json'})
    d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60))
    out = {}
    for qid, e in d['entities'].items():
        k = e.get('claims', {}).get('P625', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value', {})
        if k:
            out[qid] = [round(k['longitude'], 4), round(k['latitude'], 4)]
    ZDROJ.parent.mkdir(parents=True, exist_ok=True)
    ZDROJ.write_text(json.dumps(out, indent=1))
    return out


def main():
    p = {**polohy(), **POLOHY}
    features = []
    for qid, jmeno, vyska, kde, zajimavost, wiki in VODOPADY:
        if qid not in p:
            print('! bez polohy', jmeno)
            continue
        vlastnosti = {'n': jmeno, 'v': vyska, 'kde': kde, 'z': zajimavost}
        if wiki:
            vlastnosti['wiki'] = wiki
        features.append({'type': 'Feature', 'properties': vlastnosti, 'geometry': {'type': 'Point', 'coordinates': p[qid]}})
    cil = ROOT / 'data' / 'vodopady.json'
    cil.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {len(features)} vodopádů, {cil.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
