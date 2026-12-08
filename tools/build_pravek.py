#!/usr/bin/env python3
"""Pravěká Země a dinosauři.

Pobřeží pevnin v minulosti: GPlates Web Service (https://gws.gplates.org), deskový model Müller et al. 2019
(EarthByte, CC BY 4.0). Polohy nalezišť dinosaurů se přepočítají na místo, kde ležely v jejich době.
Výstup: data/pravek/<miliony let>.json (pevniny) a data/dinosauri.json (dinosauři s dnešní i pravěkou polohou).
Stažené odpovědi se ukládají do tools/zdroje/pravek/ (není v gitu).
Spuštění: python3 tools/build_pravek.py
"""
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

import shapely
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'pravek'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
GWS = 'https://gws.gplates.org'
MODEL = 'MULLER2019'
ERY = [250, 200, 150, 100, 66, 0]
# Starší doby (G051): model Müller 2019 sahá jen do 250 mil. let – pro kambrium, devon a karbon Merdith a kol. 2021.
ERY_STARSI = [500, 400, 300]
MODEL_STARSI = 'MERDITH2021'

# [jméno, latinsky, před kolika miliony let žil, délka v m, potrava, dnešní naleziště (lon, lat), stát, místo, zajímavost, článek, ikona]
DINOSAURI = [
    ['Tyranosaurus', 'Tyrannosaurus rex', 67, 12, 'masožravec', (-106.9, 47.6), 'USA', 'Hell Creek, Montana', 'Jeden z největších masožravců všech dob – zuby měl velké jako banány.', 'Tyrannosaurus', '🦖'],
    ['Triceratops', 'Triceratops', 67, 9, 'býložravec', (-104.3, 46.5), 'USA', 'Montana a Jižní Dakota', 'Měl tři rohy a velký kostěný límec kolem krku.', 'Triceratops', '🦕'],
    ['Ankylosaurus', 'Ankylosaurus', 67, 7, 'býložravec', (-106.2, 47.4), 'USA', 'Hell Creek, Montana', 'Byl obrněný jako tank a na konci ocasu měl kostěný kyj.', 'Ankylosaurus', '🦕'],
    ['Pachycefalosaurus', 'Pachycephalosaurus', 67, 4.5, 'býložravec', (-103.9, 45.6), 'USA', 'Jižní Dakota', 'Na hlavě měl tlustou kostěnou kopuli.', 'Pachycephalosaurus', '🦕'],
    ['Velociraptor', 'Velociraptor', 73, 2, 'masožravec', (103.7, 44.1), 'Mongolsko', 'poušť Gobi', 'Byl velký asi jako krocan a měl peří.', 'Velociraptor', '🦖'],
    ['Protoceratops', 'Protoceratops', 73, 2, 'býložravec', (102.9, 44.3), 'Mongolsko', 'poušť Gobi', 'Ve slavné zkamenělině se navždy přetahuje s velociraptorem.', 'Protoceratops', '🦕'],
    ['Oviraptor', 'Oviraptor', 75, 1.6, 'všežravec', (103.5, 43.9), 'Mongolsko', 'poušť Gobi', 'Jméno znamená „zloděj vajec“, ale svá vejce nejspíš hlídal.', 'Oviraptor', '🦖'],
    ['Parasaurolophus', 'Parasaurolophus', 76, 9.5, 'býložravec', (-111.5, 50.75), 'Kanada', 'Alberta', 'Na hlavě měl dlouhý dutý hřeben – možná s ním troubil.', 'Parasaurolophus', '🦕'],
    ['Maiasaura', 'Maiasaura', 76, 9, 'býložravec', (-112.5, 47.9), 'USA', 'Montana', 'Jméno znamená „dobrá matka“ – našli se hnízda i s mláďaty.', 'Maiasaura', '🦕'],
    ['Karnotaurus', 'Carnotaurus', 70, 8, 'masožravec', (-69.0, -43.5), 'Argentina', 'Patagonie', 'Měl dva rohy nad očima a úplně malinké přední končetiny.', 'Carnotaurus', '🦖'],
    ['Spinosaurus', 'Spinosaurus', 97, 14, 'masožravec (ryby)', (28.9, 28.3), 'Egypt', 'oáza Baharíja', 'Na zádech měl vysokou plachtu a lovil ryby v řekách.', 'Spinosaurus', '🦖'],
    ['Argentinosaurus', 'Argentinosaurus', 94, 33, 'býložravec', (-69.2, -38.9), 'Argentina', 'Neuquén', 'Jeden z největších dinosaurů vůbec – vážil možná přes 70 tun.', 'Argentinosaurus', '🦕'],
    ['Giganotosaurus', 'Giganotosaurus', 98, 12.5, 'masožravec', (-68.8, -39.3), 'Argentina', 'Neuquén', 'Obří masožravec, velký skoro jako tyranosaurus.', 'Giganotosaurus', '🦖'],
    ['Burianosaurus', 'Burianosaurus augustai', 94, None, 'býložravec', (15.19, 49.94), 'Česko', 'Mezholezy u Kutné Hory', 'Jediný dinosaurus pojmenovaný podle nálezu v Česku – stehenní kosti. Jméno má po malíři Zdeňku Burianovi a paleontologovi Josefu Augustovi.', 'Burianosaurus', '🦕'],
    ['Iguanodon', 'Iguanodon', 125, 10, 'býložravec', (3.65, 50.47), 'Belgie', 'Bernissart', 'V belgickém uhelném dole našli horníci přes 30 koster najednou. Na palci měl ostrý bodec.', 'Iguanodon', '🦕'],
    ['Microraptor', 'Microraptor', 120, 0.8, 'masožravec', (120.5, 41.5), 'Čína', 'Liao-ning', 'Malý dinosaurus se čtyřmi křídly – peří měl na předních i zadních nohách.', 'Microraptor', '🦖'],
    ['Stegosaurus', 'Stegosaurus', 152, 9, 'býložravec', (-105.2, 38.5), 'USA', 'Colorado', 'Na zádech měl dvě řady kostěných desek a na ocase bodce.', 'Stegosaurus', '🦕'],
    ['Brachiosaurus', 'Brachiosaurus', 152, 22, 'býložravec', (-108.6, 39.0), 'USA', 'Colorado', 'Přední nohy měl delší než zadní a dosáhl na listí do výšky asi 12 metrů.', 'Brachiosaurus', '🦕'],
    ['Diplodokus', 'Diplodocus', 153, 26, 'býložravec', (-109.3, 40.4), 'USA', 'Utah a Wyoming', 'Jeden z nejdelších dinosaurů – měl dlouhý krk a ještě delší ocas.', 'Diplodocus', '🦕'],
    ['Allosaurus', 'Allosaurus', 152, 9, 'masožravec', (-110.7, 39.3), 'USA', 'Utah', 'Hlavní dravec konce jury v Severní Americe.', 'Allosaurus', '🦖'],
    ['Archeopteryx', 'Archaeopteryx', 150, 0.5, 'masožravec', (11.0, 48.9), 'Německo', 'Solnhofen', 'Napůl pták, napůl dinosaurus – měl peří i zuby.', 'Archaeopteryx', '🐦'],
    ['Mamenchisaurus', 'Mamenchisaurus', 160, 22, 'býložravec', (104.0, 30.5), 'Čína', 'S’-čchuan', 'Měl neuvěřitelně dlouhý krk – delší než autobus.', 'Mamenchisaurus', '🦕'],
    ['Dilophosaurus', 'Dilophosaurus', 193, 7, 'masožravec', (-111.0, 36.0), 'USA', 'Arizona', 'Na hlavě měl dva tenké hřebínky.', 'Dilophosaurus', '🦖'],
    ['Plateosaurus', 'Plateosaurus', 210, 8, 'býložravec', (8.63, 48.07), 'Německo', 'Trossingen', 'Jeden z prvních velkých býložravých dinosaurů.', 'Plateosaurus', '🦕'],
    ['Coelophysis', 'Coelophysis', 203, 3, 'masožravec', (-106.47, 36.33), 'USA', 'Nové Mexiko', 'Na jednom místě se našly stovky jejich koster.', 'Coelophysis', '🦖'],
    ['Herrerasaurus', 'Herrerasaurus', 231, 5, 'masožravec', (-68.0, -30.1), 'Argentina', 'Ischigualasto', 'Jeden z vůbec nejstarších známých dinosaurů.', 'Herrerasaurus', '🦖'],
    # G050: další dinosauři (dids od 26 – přidávat jen na konec, ať siluety sedí)
    ['Edmontosaurus', 'Edmontosaurus annectens', 67, 12, 'býložravec', (-104.6, 43.4), 'USA', 'Wyoming a Montana', 'Kachnozobý dinosaurus – v tlamě měl stovky zubů, kterými drtil rostliny.', 'Edmontosaurus', '🦕'],
    ['Albertosaurus', 'Albertosaurus', 70, 9, 'masožravec', (-112.8, 51.6), 'Kanada', 'Alberta (Drumheller)', 'Menší příbuzný tyranosaura. Našli celou skupinu pohromadě – možná lovili ve smečce.', 'Albertosaurus', '🦖'],
    ['Styracosaurus', 'Styracosaurus', 75, 5.5, 'býložravec', (-111.6, 50.8), 'Kanada', 'Alberta', 'Na krčním límci měl dlouhé rohy jako trny a další roh na nose.', 'Styracosaurus', '🦕'],
    ['Corythosaurus', 'Corythosaurus', 76, 9, 'býložravec', (-111.45, 50.7), 'Kanada', 'Alberta', 'Na hlavě měl dutý hřebínek tvaru přilby – možná jím troubil.', 'Corythosaurus', '🦕'],
    ['Therizinosaurus', 'Therizinosaurus', 70, 10, 'býložravec', (101.0, 44.2), 'Mongolsko', 'poušť Gobi', 'Měl drápy dlouhé přes půl metru – a přitom jedl rostliny.', 'Therizinosaurus', '🦕'],
    ['Gallimimus', 'Gallimimus', 70, 6, 'všežravec', (100.5, 43.5), 'Mongolsko', 'poušť Gobi', 'Vypadal trochu jako pštros a patřil k nejrychlejším dinosaurům.', 'Gallimimus', '🦖'],
    ['Tarbosaurus', 'Tarbosaurus', 70, 10, 'masožravec', (101.5, 43.8), 'Mongolsko', 'poušť Gobi', 'Asijský příbuzný tyranosaura – přední nohy měl ještě menší než on.', 'Tarbosaurus', '🦖'],
    ['Psittacosaurus', 'Psittacosaurus', 120, 2, 'býložravec', (120.9, 41.4), 'Čína', 'Liao-ning', 'Měl zobák jako papoušek. U jedné zkameněliny se poznala i barva – shora byl tmavší, zespodu světlejší.', 'Psittacosaurus', '🦕'],
    ['Sinosauropteryx', 'Sinosauropteryx', 124, 1, 'masožravec', (120.8, 41.6), 'Čína', 'Liao-ning', 'První dinosaurus, který nebyl pták a u kterého vědci našli peří. Měl rezavě pruhovaný ocas.', 'Sinosauropteryx', '🦖'],
    ['Deinonychus', 'Deinonychus', 115, 3.4, 'masožravec', (-108.3, 45.1), 'USA', 'Montana', 'Na noze měl velký srpovitý dráp. Díky němu vědci poznali, že dinosauři byli hbití a rychlí.', 'Deinonychus', '🦖'],
    ['Utahraptor', 'Utahraptor', 135, 6, 'masožravec', (-109.6, 38.8), 'USA', 'Utah', 'Největší „raptor“ – dlouhý jako auto, s drápem na noze dlouhým přes 20 cm.', 'Utahraptor ostrommaysorum', '🦖'],
    ['Baryonyx', 'Baryonyx', 125, 9, 'masožravec (ryby)', (-0.35, 51.15), 'Velká Británie', 'Surrey', 'Lovil ryby – v jeho žaludku našli rybí šupiny. Tlamu měl dlouhou a úzkou jako krokodýl.', 'Baryonyx', '🦖'],
    ['Compsognathus', 'Compsognathus', 150, 1, 'masožravec', (11.2, 48.95), 'Německo', 'Bavorsko', 'Malý dinosaurus velký asi jako krocan – v jeho břiše se dochovala ještěrka, kterou snědl.', 'Compsognathus', '🦖'],
    ['Ceratosaurus', 'Ceratosaurus', 153, 6, 'masožravec', (-110.5, 39.4), 'USA', 'Utah a Colorado', 'Masožravec s rohem na nose a řadou kostěných destiček na hřbetě.', 'Ceratosaurus', '🦖'],
    ['Apatosaurus', 'Apatosaurus', 152, 22, 'býložravec', (-105.2, 39.7), 'USA', 'Colorado a Wyoming', 'Obří býložravec s dlouhým krkem a ocasem jako bič – vážil jako několik slonů.', 'Apatosaurus', '🦕'],
    ['Kentrosaurus', 'Kentrosaurus', 152, 4.5, 'býložravec', (39.2, -9.75), 'Tanzanie', 'Tendaguru', 'Africký příbuzný stegosaura – na zádech a ocase měl dlouhé ostny.', 'Kentrosaurus', '🦕'],
    ['Giraffatitan', 'Giraffatitan', 150, 22, 'býložravec', (39.25, -9.7), 'Tanzanie', 'Tendaguru', 'Jeho kostra stojí v berlínském muzeu a je vysoká přes 13 metrů – jako čtyřpatrový dům.', 'Giraffatitan', '🦕'],
    ['Europasaurus', 'Europasaurus', 154, 6, 'býložravec', (10.55, 52.15), 'Německo', 'Dolní Sasko', 'Trpasličí sauropod – žil na ostrově, kde bylo málo potravy, a proto byl dlouhý jen asi 6 metrů.', 'Europasaurus', '🦕'],
    ['Amargasaurus', 'Amargasaurus', 129, 10, 'býložravec', (-70.0, -39.6), 'Argentina', 'Neuquén', 'Na krku měl dvě řady dlouhých trnů.', 'Amargasaurus', '🦕'],
    ['Carcharodontosaurus', 'Carcharodontosaurus', 95, 12, 'masožravec', (-4.3, 31.2), 'Maroko', 'Kem Kem', 'Jméno znamená „ještěr se žraločími zuby“ – zuby měl ploché a zubaté jako žralok.', 'Carcharodontosaurus', '🦖'],
    ['Muttaburrasaurus', 'Muttaburrasaurus', 105, 8, 'býložravec', (144.55, -22.6), 'Austrálie', 'Queensland', 'Jeden z nejznámějších australských dinosaurů – na čenichu měl kostěný hrb.', 'Muttaburrasaurus', '🦕'],
    ['Leaellynasaura', 'Leaellynasaura', 110, 2, 'býložravec', (143.6, -38.8), 'Austrálie', 'Victoria (Dinosaur Cove)', 'Žila v polárních lesích, kde byla část roku tma – měla velké oči a velmi dlouhý ocas.', 'Leaellynasaura', '🦕'],
    ['Cryolophosaurus', 'Cryolophosaurus', 190, 6.5, 'masožravec', (166.5, -84.3), 'Antarktida', 'hora Kirkpatrick', 'Dinosaurus z Antarktidy s hřebínkem na hlavě – přezdívá se mu Elvisaurus.', 'Cryolophosaurus ellioti', '🦖'],
    ['Rajasaurus', 'Rajasaurus', 67, 9, 'masožravec', (73.3, 22.9), 'Indie', 'Gudžarát', 'Jméno znamená „královský ještěr“. Pocházel z Indie a na hlavě měl malý roh.', 'Rajasaurus', '🦖'],
    ['Hypsilophodon', 'Hypsilophodon', 125, 2, 'býložravec', (-1.35, 50.62), 'Velká Británie', 'ostrov Wight', 'Malý rychlý býložravec, dlouhý asi jako dospělý člověk.', 'Hypsilophodon', '🦕'],
]
# Další místa na pravěkých mapách
JINE = [['Kráter Chicxulub', 66, (-89.5, 21.4), 'Sem před 66 miliony let dopadla obří planetka – většina dinosaurů pak vymřela.', 'Chicxulubský kráter', '☄️']]


def stahni(cesta, params, soubor=None):
    if soubor and soubor.exists():
        return json.loads(soubor.read_text())
    url = f'{GWS}{cesta}?' + urllib.parse.urlencode(params)
    for pokus in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=180) as r:
                d = json.load(r)
            if soubor:
                soubor.write_text(json.dumps(d))
            return d
        except Exception as e:  # noqa: BLE001
            print('  opakuji', e)
            time.sleep(5 * (pokus + 1))
    raise RuntimeError(url)


def era_pro(ma):
    """Pravěká mapa, na které se dinosaurus ukáže (trias + spodní jura 200, jura 150, spodní křída 100, svrchní 66)."""
    if ma >= 180:
        return 200
    if ma >= 130:
        return 150
    if ma >= 85:
        return 100
    return 66


def main():
    ZDROJ.mkdir(parents=True, exist_ok=True)
    (ROOT / 'data' / 'pravek').mkdir(parents=True, exist_ok=True)
    for t, model in [(t, MODEL) for t in ERY] + [(t, MODEL_STARSI) for t in ERY_STARSI]:
        d = stahni('/reconstruct/coastlines/', {'time': t, 'model': model}, ZDROJ / f'pobrezi-{t}.json')
        polygony = [shapely.make_valid(shape(f['geometry'])) for f in d['features'] if f.get('geometry')]
        zeme = unary_union(polygony).simplify(0.12, preserve_topology=True)
        casti = sorted((p for p in getattr(zeme, 'geoms', [zeme]) if p.geom_type == 'Polygon' and p.area >= 0.08), key=lambda p: -p.area)
        features = [{'type': 'Feature', 'properties': {}, 'geometry': mapping(p)} for p in casti]
        # Superkontinenty: Pangea (250 a 200 mil. let), Laurasie a Gondwana (150 mil. let).
        if t in (250, 200):
            b = casti[0].representative_point()
            features.append({'type': 'Feature', 'properties': {'popisek': 'Pangea'}, 'geometry': {'type': 'Point', 'coordinates': [round(b.x, 1), round(b.y, 1)]}})
        # Nejstarší doby: největší pevnina je Gondwana (kambrium, devon), v karbonu se skládá Pangea.
        if t in (500, 400):
            b = casti[0].representative_point()
            features.append({'type': 'Feature', 'properties': {'popisek': 'Gondwana'}, 'geometry': {'type': 'Point', 'coordinates': [round(b.x, 1), round(b.y, 1)]}})
        if t == 300:
            b = casti[0].representative_point()
            features.append({'type': 'Feature', 'properties': {'popisek': 'Pangea'}, 'geometry': {'type': 'Point', 'coordinates': [round(b.x, 1), round(b.y, 1)]}})
        if t == 150:
            for p in casti[:6]:
                b = p.representative_point()
                if p.area > 400:
                    nazev = 'Laurasie' if b.y > 0 else 'Gondwana'
                    features.append({'type': 'Feature', 'properties': {'popisek': nazev}, 'geometry': {'type': 'Point', 'coordinates': [round(b.x, 1), round(b.y, 1)]}})
        text = json.dumps({'type': 'FeatureCollection', 'features': features}, separators=(',', ':'))
        import re
        text = re.sub(r'(-?\d+\.\d{2})\d+', r'\1', text)
        (ROOT / 'data' / 'pravek' / f'{t}.json').write_text(text)
        print(t, 'mil. let:', len(casti), 'pevnin', round(len(text) / 1024), 'kB')

    # Kde ležela naleziště v době, kterou ukazuje pravěká mapa.
    zaznamy = [dict(zip(['n', 'lat', 'ma', 'delka', 'potrava', 'bod', 'stat', 'misto', 'fakt', 'wiki', 'ikona'], x)) for x in DINOSAURI]
    zaznamy += [{'n': x[0], 'ma': x[1], 'bod': x[2], 'fakt': x[3], 'wiki': x[4], 'ikona': x[5], 'jine': 1} for x in JINE]
    for z in zaznamy:
        z['era'] = era_pro(z['ma'])
    for era in sorted({z['era'] for z in zaznamy}):
        skupina = [z for z in zaznamy if z['era'] == era]
        body = ','.join(f'{z["bod"][0]},{z["bod"][1]}' for z in skupina)
        d = stahni('/reconstruct/reconstruct_points/', {'points': body, 'time': era, 'model': MODEL}, ZDROJ / f'body-{era}-{len(skupina)}.json')
        for z, b in zip(skupina, d['coordinates']):
            z['paleo'] = [round(b[0], 2), round(b[1], 2)]
    features = [{'type': 'Feature', 'properties': {k: v for k, v in z.items() if k not in ('bod',)}, 'geometry': {'type': 'Point', 'coordinates': list(z['bod'])}}
                for z in zaznamy]
    for i, f in enumerate(features):
        f['properties']['did'] = i
    (ROOT / 'data' / 'dinosauri.json').write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(len(features), 'dinosaurů a míst')


if __name__ == '__main__':
    main()
