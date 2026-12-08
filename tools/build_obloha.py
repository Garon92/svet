#!/usr/bin/env python3
"""Noční obloha: souhvězdí, pojmenované hvězdy a zajímavé objekty (galaxie, mlhoviny, hvězdokupy) → data/obloha.json.

- Čáry a české názvy souhvězdí: d3-celestial (Olaf Frohn, BSD 3-Clause) – constellations.lines.json, constellations.json.
- Polohy hvězd: d3-celestial stars.6.json (Hipparcos). Vybrané jasné hvězdy mají český název a krátké povídání.
- Polohy galaxií, mlhovin a hvězdokup: CDS Sesame (podle názvu – M31, NGC 2070…), povídání pro děti je tady v kódu.
Stažené soubory a odpovědi Sesame se pamatují v tools/zdroje/obloha/ (není v gitu).

Spuštění (z kořene repozitáře): python3 tools/build_obloha.py
"""
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJE = ROOT / 'tools' / 'zdroje' / 'obloha'
UA = 'AtlasSvetaGlobus/1.0 (static educational website; data build script)'
D3 = 'https://cdn.jsdelivr.net/gh/ofrohn/d3-celestial@master/data/'

# Jasné a známé hvězdy: číslo HIP → (český název, povídání).
HVEZDY = {
    11767: ('Polárka', 'Stojí skoro přesně nad severním pólem Země, a tak se celou noc skoro nehýbe a ukazuje k severu.'),
    32349: ('Sirius', 'Nejjasnější hvězda noční oblohy. Je od nás 8,6 světelného roku – světlo z ní letí skoro devět let.'),
    30438: ('Canopus', 'Druhá nejjasnější hvězda. Z Česka ji neuvidíš – svítí na jižní obloze.'),
    69673: ('Arktur', 'Oranžový obr v Pastýři, nejjasnější hvězda severní oblohy.'),
    71683: ('Alfa Kentauri', 'Nejbližší hvězda, kterou uvidíš pouhým okem – jen 4,4 světelného roku. Z Česka je pod obzorem.'),
    70890: ('Proxima Centauri', 'Nejbližší hvězda ke Slunci (4,2 světelného roku). Je tak slabá, že ji pouhým okem nevidíme. Obíhají ji planety.'),
    91262: ('Vega', 'Jasná modrobílá hvězda v Lyře – jeden ze tří vrcholů Letního trojúhelníku.'),
    24608: ('Kapella', 'Žlutá hvězda ve Vozkovi – v zimě svítí vysoko nad hlavou.'),
    24436: ('Rigel', 'Modrobílý obr – levá noha lovce Oriona.'),
    27989: ('Betelgeuze', 'Rudý veleobr – rameno Oriona. Jednou vybuchne jako supernova a bude svítit i ve dne.'),
    37279: ('Procyon', 'Jasná hvězda v Malém psu, nedaleko Siria.'),
    97649: ('Altair', 'Hvězda v Orlovi, vrchol Letního trojúhelníku. Otočí se kolem své osy za necelých 9 hodin.'),
    102098: ('Deneb', 'Velmi vzdálený veleobr v Labuti – svítí jako desítky tisíc Sluncí.'),
    21421: ('Aldebaran', 'Oranžové oko Býka.'),
    80763: ('Antares', 'Rudé srdce Štíra – je tak velký, že by se do něj vešla celá dráha Marsu.'),
    65474: ('Spika', 'Nejjasnější hvězda Panny.'),
    37826: ('Pollux', 'Jedno z dvojčat v Blížencích (druhé je Kastor).'),
    36850: ('Kastor', 'Druhé z dvojčat v Blížencích – ve skutečnosti šest hvězd, které obíhají kolem sebe.'),
    49669: ('Regulus', 'Srdce Lva.'),
    113368: ('Fomalhaut', 'Osamělá jasná hvězda podzimní oblohy v Jižní rybě. Má kolem sebe prachový disk.'),
    60718: ('Acrux', 'Nejjasnější hvězda Jižního kříže – podle něj se na jihu hledá jižní pól oblohy.'),
    65378: ('Mizar a Alkor', 'Dvojice v ojí Velkého vozu – kdo ji rozliší pouhým okem, má dobrý zrak.'),
    14576: ('Algol', '„Démonova hvězda“ – každé necelé 3 dny na pár hodin zeslábne, protože ji zakryje její průvodce.'),
    10826: ('Mira', 'Proměnná hvězda – během roku zjasní a pak skoro zmizí.'),
    26311: ('Orionův pás', 'Tři hvězdy v řadě – opasek lovce Oriona (Alnitak, Alnilam a Mintaka). Podle nich se snadno najde Orion.'),
    54061: ('Dubhe a Merak', 'Dvě hvězdy Velkého vozu: když jejich spojnici prodloužíš asi pětkrát, dojdeš k Polárce.'),
}

# Galaxie, mlhoviny a hvězdokupy: (jméno pro Sesame, český název, druh, zorné pole ve stupních, vzdálenost, povídání).
OBJEKTY = [
    ('M31', 'Galaxie v Andromedě', 'galaxie', 3.5, '2,5 milionu světelných let',
     'Nejbližší velká galaxie – asi bilion hvězd. Za tmavé noci ji uvidíš i bez dalekohledu jako mlhavou skvrnku. Za několik miliard let se možná srazí s naší Mléčnou dráhou – vědci to zatím odhadují asi napůl.'),
    ('M33', 'Galaxie v Trojúhelníku', 'galaxie', 1.2, '2,7 milionu světelných let', 'Spirální galaxie, třetí největší v naší Místní skupině galaxií.'),
    ('LMC', 'Velký Magellanův oblak', 'galaxie', 11, '160 tisíc světelných let', 'Malá galaxie, která obíhá kolem Mléčné dráhy. Vidět je hlavně z jižní polokoule, z Česka ji neuvidíš.'),
    ('SMC', 'Malý Magellanův oblak', 'galaxie', 5, '200 tisíc světelných let', 'Další malá sousední galaxie na jižní obloze.'),
    ('M42', 'Mlhovina v Orionu', 'mlhovina', 1.1, '1 300 světelných let',
     'Obrovský oblak plynu a prachu, ve kterém se právě rodí nové hvězdy. Je vidět i pouhým okem pod Orionovým pásem.'),
    ('Barnard 33', 'Koňská hlava', 'mlhovina', 0.35, '1 400 světelných let', 'Tmavý oblak prachu ve tvaru koňské hlavy, který zakrývá svítící mlhovinu za ním.'),
    ('M45', 'Plejády (Kuřátka)', 'hvězdokupa', 2.2, '440 světelných let', 'Hvězdokupa mladých modrých hvězd. Pouhým okem jich uvidíš šest až sedm, dalekohledem stovky.'),
    ('Mel 25', 'Hyády', 'hvězdokupa', 7, '153 světelných let', 'Nejbližší hvězdokupa – tvoří hlavu Býka (oko Aldebaran k ní ale nepatří).'),
    ('M44', 'Jesličky', 'hvězdokupa', 1.6, '600 světelných let', 'Hvězdokupa v Raku – pouhým okem vypadá jako mlhavý obláček.'),
    ('M1', 'Krabí mlhovina', 'mlhovina', 0.2, '6 500 světelných let',
     'Zbytek hvězdy, která vybuchla jako supernova v roce 1054 – hvězdáři v Číně ji tehdy viděli i ve dne.'),
    ('M57', 'Prstencová mlhovina', 'mlhovina', 0.06, '2 300 světelných let', 'Obal plynu, který odhodila umírající hvězda. Takhle jednou skončí i naše Slunce.'),
    ('M27', 'Činková mlhovina', 'mlhovina', 0.2, '1 360 světelných let', 'Další mlhovina z umírající hvězdy – tvarem připomíná činku.'),
    ('NGC 7293', 'Mlhovina Helix', 'mlhovina', 0.5, '650 světelných let', 'Jedna z nejbližších mlhovin z umírající hvězdy. Říká se jí „Boží oko“.'),
    ('M16', 'Orlí mlhovina (Pilíře stvoření)', 'mlhovina', 0.6, '7 000 světelných let',
     'Ve sloupech prachu tu vznikají nové hvězdy – slavná fotka Hubbleova dalekohledu se jmenuje Pilíře stvoření.'),
    ('M8', 'Mlhovina Laguna', 'mlhovina', 1.2, '4 100 světelných let', 'Velká růžová mlhovina ve Střelci, porodnice hvězd.'),
    ('M20', 'Mlhovina Trifid', 'mlhovina', 0.5, '5 200 světelných let', 'Mlhovina rozdělená tmavými pásy prachu na tři části.'),
    ('NGC 3372', 'Mlhovina v Lodním kýlu', 'mlhovina', 2.4, '8 500 světelných let', 'Obří mlhovina na jižní obloze s hvězdou Eta Carinae, která jednou vybuchne.'),
    ('NGC 2070', 'Mlhovina Tarantule', 'mlhovina', 0.6, '160 tisíc světelných let', 'Největší porodnice hvězd v našem okolí – ve Velkém Magellanově oblaku.'),
    ('M13', 'Kulová hvězdokupa v Herkulovi', 'hvězdokupa', 0.3, '22 000 světelných let',
     'Koule z několika set tisíc hvězd. Lidé k ní v roce 1974 poslali rádiovou zprávu – dorazí tam za 22 tisíc let.'),
    ('NGC 5139', 'Omega Centauri', 'hvězdokupa', 0.8, '17 000 světelných let', 'Největší kulová hvězdokupa naší Galaxie – asi 10 milionů hvězd.'),
    ('M51', 'Galaxie Vír', 'galaxie', 0.3, '23 milionů světelných let', 'Krásná spirální galaxie, která se „přetahuje“ s menší sousední galaxií.'),
    ('M101', 'Galaxie Větrník', 'galaxie', 0.4, '21 milionů světelných let', 'Velká spirální galaxie, kterou vidíme přímo zeshora.'),
    ('M81', 'Bodeho galaxie', 'galaxie', 0.45, '12 milionů světelných let', 'Spirální galaxie ve Velké medvědici, kousek od Galaxie Doutník.'),
    ('M82', 'Galaxie Doutník', 'galaxie', 0.25, '12 milionů světelných let', 'Galaxie, ve které se rodí hvězdy tak rychle, že z ní tryská plyn.'),
    ('M104', 'Galaxie Sombrero', 'galaxie', 0.2, '31 milionů světelných let', 'Vypadá jako mexický klobouk – kolem jasného středu má tmavý pás prachu.'),
    ('M87', 'Galaxie M87 s černou dírou', 'galaxie', 0.15, '54 milionů světelných let',
     'Obří galaxie. V jejím středu je černá díra, kterou lidé v roce 2019 jako první vyfotili.'),
    ('Sgr A*', 'Střed Mléčné dráhy', 'černá díra', 4, '26 000 světelných let',
     'Tady je střed naší Galaxie s obří černou dírou. Zakrývá ho prach, takže v obyčejném světle vidíme jen husté hvězdy Střelce.'),
]


def stahni(url, soubor):
    cesta = ZDROJE / soubor
    if not cesta.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
            cesta.write_bytes(r.read())
    return json.loads(cesta.read_text())


def sesame(nazev, cache):
    """Souřadnice objektu (J2000, stupně) podle jména – CDS Sesame (SIMBAD, NED, VizieR)."""
    if nazev in cache:
        return cache[nazev]
    url = 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oI/SNV?' + urllib.parse.quote(nazev)
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
        text = r.read().decode('utf-8', 'replace')
    m = re.search(r'^%J\s+([\d.]+)\s+([+-][\d.]+)', text, re.M)
    if not m:
        raise SystemExit(f'Sesame nezná {nazev}')
    cache[nazev] = [round(float(m[1]), 4), round(float(m[2]), 4)]
    time.sleep(0.3)
    return cache[nazev]


def ra(lon):
    """d3-celestial má rektascenzi jako zeměpisnou délku (−180…180) – pro oblohu 0…360."""
    return round(lon % 360, 3)


def main():
    ZDROJE.mkdir(parents=True, exist_ok=True)
    cary = stahni(D3 + 'constellations.lines.json', 'constellations.lines.json')
    jmena = stahni(D3 + 'constellations.json', 'constellations.json')
    hvezdy = stahni(D3 + 'stars.6.json', 'stars.6.json')
    sesame_cache_soubor = ZDROJE / 'sesame.json'
    cache = json.loads(sesame_cache_soubor.read_text()) if sesame_cache_soubor.exists() else {}

    cary_podle = {f['id']: f['geometry']['coordinates'] for f in cary['features']}
    souhvezdi = []
    for f in jmena['features']:
        sid = f['id']
        lon, lat = f['geometry']['coordinates']
        souhvezdi.append({
            'id': sid, 'n': f['properties'].get('cz') or f['properties']['name'], 'la': f['properties']['name'], 'bod': [ra(lon), round(lat, 3)],
            'cary': [[[ra(x), round(y, 3)] for x, y in cara] for cara in cary_podle.get(sid, [])],
        })

    polohy = {f['id']: f for f in hvezdy['features']}
    vybrane = []
    for hip, (nazev, popis) in HVEZDY.items():
        f = polohy.get(hip)
        if f:
            lon, lat = f['geometry']['coordinates']
            vybrane.append({'n': nazev, 'bod': [ra(lon), round(lat, 3)], 'mag': f['properties'].get('mag'), 'popis': popis})
        else:  # slabší než 6. velikost (Proxima) – poloha ze Sesame
            vybrane.append({'n': nazev, 'bod': sesame(f'HIP {hip}', cache), 'mag': None, 'popis': popis})

    objekty = []
    for jmeno, nazev, druh, fov, vzdalenost, popis in OBJEKTY:
        objekty.append({'id': jmeno, 'n': nazev, 'druh': druh, 'bod': sesame(jmeno, cache), 'fov': fov, 'vzdalenost': vzdalenost, 'popis': popis})
    sesame_cache_soubor.write_text(json.dumps(cache, indent=1))

    vystup = {
        'zdroj': 'Souhvězdí: d3-celestial (Olaf Frohn, BSD); hvězdy: Hipparcos; polohy objektů: CDS Sesame',
        'souhvezdi': souhvezdi, 'hvezdy': vybrane, 'objekty': objekty,
    }
    cil = ROOT / 'data' / 'obloha.json'
    cil.write_text(json.dumps(vystup, ensure_ascii=False, separators=(',', ':')))
    print(f'souhvězdí {len(souhvezdi)}, hvězd {len(vybrane)}, objektů {len(objekty)}; {cil.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
