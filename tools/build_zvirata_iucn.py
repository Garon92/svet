"""Zvířata světa: ohrožení podle IUCN (K281) a kontrola ručních hodnot hmotnosti a délky života (K282).

Z Wikidat (CC0) přes článek na české Wikipedii (tools/zvirata.json → wiki) vezme stav ohrožení (P141), hmotnost
(P2067) a délku života (P2250) i s jednotkami. Výsledek dotazu se uloží do tools/zvirata_iucn.json, takže další
spuštění funguje i bez sítě (smazáním souboru se stáhne znovu).

- Stav ohrožení zapíše do assets/velikosti-zvirat.js mezi značky „IUCN – vygenerováno“ (tabulka IUCN). Články, které
  popisují celý rod (Gorila, Žirafa, Zebra…) nebo domácí zvíře, stav nemají – ty doplní RUCNE níž.
- Hmotnost a délku života z Wikidat porovná s ručními tabulkami HMOTNOST a ZIVOT v témže souboru a vypíše
  zvířata, kde se liší víc než 2,5× (Wikidata u zvířat často mají jen jedno číslo – někdy hmotnost mláděte při narození –,
  takže výpis je jen k ručnímu prohlédnutí).

Spuštění: python3 tools/build_zvirata_iucn.py
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import wikidata  # noqa: E402

TOOLS = Path(__file__).parent
CACHE = TOOLS / 'zvirata_iucn.json'
MODUL = TOOLS.parent / 'assets' / 'velikosti-zvirat.js'

# Stav ohrožení IUCN → kód v tabulce (barvu a český text má modul).
KODY = {
    'Q211005': 'LC',  # málo dotčený
    'Q719675': 'NT',  # téměř ohrožený
    'Q278113': 'VU',  # zranitelný
    'Q11394': 'EN',   # ohrožený (starší položka)
    'Q96377276': 'EN',  # ohrožený (stav podle IUCN, Wikidata ho používají od roku 2020)
    'Q219127': 'CR',  # kriticky ohrožený
    'Q239509': 'EW',  # vyhynulý v přírodě
    'Q237350': 'EX',  # vyhynulý
    'Q3245245': 'DD',  # chybí údaje
}
# Články o celém rodu nebo o domácím zvířeti – stav podle druhu, který je na mapě (IUCN Red List).
RUCNE = {
    'Gorila': 'CR',            # gorila západní i východní
    'Orangutan': 'CR',         # orangutan bornejský, sumaterský i tapanulijský
    'Žirafa': 'VU',            # žirafa severní (Giraffa camelopardalis), 2016
    'Zebra': 'NT',             # zebra stepní (Equus quagga), 2016
    'Plameňák': 'LC',          # plameňák růžový
    'Kivi': 'VU',              # kivi hnědý, jižní i velký – zranitelní
    'Velbloud jednohrbý': 'DOM',
    'Velbloud dvouhrbý': 'DOM',  # domácí; jeho divoký příbuzný (Camelus ferus) je kriticky ohrožený
    'Lama krotká': 'DOM',
}
JEDNOTKY_KG = {'Q11570': 1, 'Q41803': 0.001, 'Q11573': 1, 'Q191118': 1000}  # kg, g, (m – omyl), t
JEDNOTKY_ROKY = {'Q577': 1, 'Q1092296': 1, 'Q5151': 1 / 12, 'Q573': 1 / 365}  # rok, rok (annum), měsíc, den


def stahni(tituly):
    if CACHE.exists():
        return json.loads(CACHE.read_text())
    hodnoty = ' '.join('"%s"@cs' % t.replace('"', '\\"') for t in tituly)
    dotaz = """SELECT ?t ?item ?status ?mass ?massUnit ?life ?lifeUnit WHERE {
      VALUES ?t { %s }
      ?a schema:name ?t; schema:isPartOf <https://cs.wikipedia.org/>; schema:about ?item.
      OPTIONAL { ?item wdt:P141 ?status }
      OPTIONAL { ?item p:P2067/psv:P2067 [ wikibase:quantityAmount ?mass; wikibase:quantityUnit ?massUnit ] }
      OPTIONAL { ?item p:P2250/psv:P2250 [ wikibase:quantityAmount ?life; wikibase:quantityUnit ?lifeUnit ] }
    }""" % hodnoty
    out = {}
    for b in wikidata.sparql(dotaz):
        g = lambda k: (b.get(k) or {}).get('value')  # noqa: E731
        q = lambda k: (g(k) or '').rsplit('/', 1)[-1]  # noqa: E731
        o = out.setdefault(g('t'), {'item': q('item'), 'status': [], 'kg': [], 'roky': []})
        if g('status') and q('status') not in o['status']:
            o['status'].append(q('status'))
        if g('mass') and q('massUnit') in JEDNOTKY_KG and q('massUnit') != 'Q11573':
            kg = float(g('mass')) * JEDNOTKY_KG[q('massUnit')]
            if kg not in o['kg']:
                o['kg'].append(kg)
        if g('life') and q('lifeUnit') in JEDNOTKY_ROKY:
            r = float(g('life')) * JEDNOTKY_ROKY[q('lifeUnit')]
            if r not in o['roky']:
                o['roky'].append(r)
    CACHE.write_text(json.dumps(out, ensure_ascii=False, indent=1))
    return out


def tabulka(js, nazev):
    """Ruční tabulka { 'Jméno': číslo } z modulu (jen čísla, bez výpočtů)."""
    m = re.search(r'export const %s = \{(.*?)\n\};' % nazev, js, re.S)
    if not m:
        return {}
    return {(a or b): float(c) for a, b, c in re.findall(r"(?:'([^']+)'|(\w+)):\s*([\d.]+)", m.group(1))}


def main():
    zvirata = json.loads((TOOLS / 'zvirata.json').read_text())['zvirata']
    wd = stahni(sorted({z.get('wiki') or z['name'] for z in zvirata}))
    iucn = {}
    for z in zvirata:
        o = wd.get(z.get('wiki') or z['name']) or {}
        kody = [KODY[s] for s in o.get('status', []) if s in KODY]
        kod = RUCNE.get(z['name']) or (kody[0] if len(kody) == 1 else None)
        if not kod:
            print(f'  ! bez stavu ohrožení: {z["name"]} ({o.get("item") or "bez položky"}, {o.get("status")})')
            continue
        iucn[z['name']] = kod
    radky = []
    for jmeno, kod in iucn.items():
        klic = jmeno if re.fullmatch(r'[A-Za-zÀ-ž]+', jmeno) else f"'{jmeno}'"
        radky.append(f"{klic}: '{kod}'")
    blok = ['// IUCN – vygenerováno (tools/build_zvirata_iucn.py, Wikidata P141): LC málo dotčený … CR kriticky ohrožený, DOM domácí zvíře.',
            'export const IUCN = {']
    radek = ' '
    for r in radky:
        if len(radek) + len(r) > 150:
            blok.append(radek.rstrip())
            radek = ' '
        radek += f' {r},'
    blok += [radek.rstrip(), '};', '// IUCN – konec']
    js = MODUL.read_text()
    novy = re.sub(r'// IUCN – vygenerováno.*?// IUCN – konec', '\n'.join(blok), js, flags=re.S)
    if novy == js and '// IUCN – vygenerováno' not in js:
        raise SystemExit('V modulu chybí značky „// IUCN – vygenerováno“ … „// IUCN – konec“.')
    MODUL.write_text(novy)
    print(f'IUCN: {len(iucn)} zvířat zapsáno do {MODUL.name}')

    # Kontrola ručních hodnot (K282).
    for nazev, klic, jednotka in (('HMOTNOST', 'kg', 'kg'), ('ZIVOT', 'roky', 'let')):
        rucne = tabulka(novy, nazev)
        for z in zvirata:
            if z['name'] not in rucne:
                continue
            hodnoty = (wd.get(z.get('wiki') or z['name']) or {}).get(klic) or []
            if hodnoty and all(max(h, rucne[z['name']]) / max(min(h, rucne[z['name']]), 1e-9) > 2.5 for h in hodnoty):
                print(f'  ? {nazev} {z["name"]}: ručně {rucne[z["name"]]:g} {jednotka}, Wikidata {", ".join(f"{h:g}" for h in hodnoty)} {jednotka}')
    print('Kontrola hmotnosti a délky života hotová.')


if __name__ == '__main__':
    main()
