"""Skutečné postavy lidí pro Živou planetu: data/planeta/lide.bin.

Vstupem jsou postavy se společnou kostrou, jejich obrázky barev a zachycené pohyby z autorovy vedlejší
výroby. Výstupem je malý balík: dvě úrovně sítě, kostra, jeden obrázek 512 × 512 na postavu a pohyby.
Obličej v něm má víc místa než látka, neviditelné části těla pod oblečením se vynechají.

    python3 -I tools/build_planeta_lide.py <kořen podkladů> [--mezi <složka>] [--ven <soubor>] [jména…]

Autory a licence postav i pohybů uvádí docs/planeta-zivot.md. Potřebuje numpy, scipy, opencv a meshoptimizer.
"""
import argparse
import json
import struct
import sys
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cv2  # noqa: E402
import meshoptimizer as mo  # noqa: E402
from planeta_sit import Balik, kod_indexu, normala, osmisten, rozdily, rozdily8, videt, zhusti  # noqa: E402
from scipy import ndimage as nd  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

KOREN = Path(__file__).resolve().parent.parent
# Pořadí určuje i pořadí v balíku. Čísla jsou počty trojúhelníků zblízka: tělo s oblečením a vlasy.
LIDE = {
    'daniel': (3700, 0), 'gordon': (3700, 0), 'daren': (3700, 0), 'arthur': (3600, 0), 'andrew': (3500, 420),
    'nasier': (3700, 420), 'jamal': (3800, 0), 'duke': (3500, 700),
    'jessica': (3600, 800), 'kelly': (3400, 760), 'veronika': (3400, 980), 'marie': (3400, 900),
    'mrsfirst': (3400, 760), 'clare': (3400, 860), 'nora': (3600, 420),
}
DALEKO = (560, 90)
SUKNE = ('marie', 'mrsfirst')
# Tričko se zářivě zeleným lemem. Lem dostane tmavší odstín látky, aby po přebarvení ladil.
LEMOVANE = ('duke',)
ROZMER = 512
KROK = .0005
KLOUBY = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
          'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
          'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']
RODIC = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20, 9, 22, 9, 13, 25, 13]
# Druhy povrchu podkladů a oblasti těla v balíku. Podle oblasti hra vybírá barvu.
LATKA, KUZE, VLASY, OKO, RASY, BOTY, BRYLE = range(7)
HLAVA, RUCE, PAZE, NOHY, VLAS, VRCH, SPODEK, BOTA, OCI, SKLA, CEPICE = range(11)
# Kolik bodů obrázku připadne na metr povrchu, než se všechno poměrně zmenší do čtverce.
HUSTOTA = {HLAVA: 640, RUCE: 300, PAZE: 210, NOHY: 190, VLAS: 330, VRCH: 270, SPODEK: 220, BOTA: 330, OCI: 900, SKLA: 420, CEPICE: 330}
# Pohyb: kolik snímků na dvojkrok u chůze a běhu, jinak snímků za sekundu, nejdelší délka a začátek
# v sekundách. Z rozhovoru se bere část, ve které záznam nejvíc gestikuluje.
POHYBY = {
    'chuze': 24, 'chuze_z': 24, 'chuze_kapsy': 22, 'chuze_mobil': 22, 'chuze_vzadu': 22, 'beh': 20, 'beh_z': 20,
    'stani': (6, 9), 'kapsy': (5, 10), 'mobil': (5, 7), 'zalozene': (5, 8), 'ruce_vzadu': (5, 7), 'rozhled': (6, 8),
    'mluvi_z': (9, 15, 17),
}


def otoc(q, v):
    """Otočí vektory jednotkovými kvaterniony (x, y, z, w)."""
    t = 2 * np.cross(q[..., :3], v)
    return v + q[..., 3:] * t + np.cross(q[..., :3], t)


def krat(a, b):
    x, y, z, w = np.moveaxis(a, -1, 0)
    i, j, k, l = np.moveaxis(b, -1, 0)
    return np.stack([w * i + x * l + y * k - z * j, w * j - x * k + y * l + z * i,
                     w * k + x * j - y * i + z * l, w * l - x * i - y * j - z * k], -1)


def kolem(osa, uhel):
    osa = np.array(osa, float)
    return np.r_[osa / np.linalg.norm(osa) * np.sin(uhel / 2), np.cos(uhel / 2)]


class Podklady:
    """Postavy, obrázky a pohyby v osách hry: x vpravo, y nahoru, předek −z."""

    def __init__(self, koren):
        d = np.load(koren / 'Zdroje/lide/lide.npz')
        zapis = np.dtype([('p', 'f4', 3), ('n', 'i1', 4), ('t', 'i1', 4), ('u', 'u2', 2), ('d', 'u1', 4), ('w', 'u1', 4), ('k', 'u1', 4)])
        self.v = np.ascontiguousarray(d['v']).view(zapis).ravel()
        self.t, self.uroven, self.kostra, self.prsty = d['t'], d['uroven'], d['kostra'], d['prsty']
        self.osoba = d['osoba']
        self.jmena = bytes(d['jmena']).decode().split('\n')
        self.telo = sorted((koren / 'Assets/Textury/LideTelo').glob('*_a.png'))
        self.saty = sorted((koren / 'Assets/Textury/LideSaty').glob('*_a.png'))
        self.pohyb = balik_u2(koren / 'Data/lide.u2')

    def postava(self, jm):
        i = self.jmena.index(jm)
        od, n = self.uroven[i][:2]
        f = self.t[od:od + n].reshape(-1, 3)[:, ::-1]      # převrácení osy z mění i pořadí vrcholů
        d = self.v[f[:, 0]]['d']
        f = f[d[:, 1] != RASY]
        ktere, f = np.unique(f, return_inverse=True)
        v, f = self.v[ktere], f.reshape(-1, 3)
        zrcadlo = np.float32([1, 1, -1])
        klouby = np.r_[self.kostra[i].reshape(22, 3), self.prsty[i].reshape(12, 3)[::2]] * zrcadlo
        w = v['w'].astype(np.float32)
        return dict(jm=jm, p=v['p'] * zrcadlo, n=v['n'][:, :3] / np.float32(127) * zrcadlo, ao=v['n'][:, 3] / np.float32(127),
                    uv=np.c_[v['u'][:, 0], 65535 - v['u'][:, 1].astype(int)] / 65535., obr=v['d'][:, 2].astype(int) * 1000 + v['d'][:, 0],
                    druh=v['d'][:, 1].astype(int), k=v['k'].astype(int), w=w / w.sum(1, keepdims=True), f=f, klouby=klouby,
                    osy=self.prsty[i].reshape(12, 3)[1::2] * zrcadlo, vyska=float(self.osoba[i][0]), zena=int(self.osoba[i][1]))

    def obrazek(self, cislo):
        cesta = self.telo[cislo - 1000] if cislo >= 1000 else self.saty[cislo]
        return cv2.imread(str(cesta), cv2.IMREAD_UNCHANGED), cesta.stem.split('_', 2)[-1].rsplit('_', 1)[0]


def balik_u2(soubor):
    """Čtení balíku podkladů: hlavička po 72 bajtech, za ní pole."""
    b = soubor.read_bytes()
    typy = [np.float32, np.uint32, np.int32, np.uint16, np.int16, np.uint8, np.float16]
    ven = {}
    for i in range(struct.unpack('<i', b[4:8])[0]):
        h = b[8 + i * 72:80 + i * 72]
        jm = h[:32].split(b'\0')[0].decode()
        t, *tvar = struct.unpack('<iiiii', h[32:52])
        kolik, od = struct.unpack('<iq', h[52:64])
        tvar = tvar[:kolik]
        ven[jm] = np.frombuffer(b, typy[t], int(np.prod(tvar)), od).reshape(tvar)
    return ven


def oblasti(m, nazvy):
    """Oblast těla nebo oděvu pro každý vrchol."""
    ven = np.zeros(len(m['p']), int)
    hlavni = m['k'][np.arange(len(m['k'])), m['w'].argmax(1)]
    kuze = m['druh'] == KUZE
    ven[kuze & np.isin(hlavni, [9, 13, *range(22, 28)])] = RUCE
    ven[kuze & np.isin(hlavni, [7, 8, 11, 12])] = PAZE
    ven[kuze & np.isin(hlavni, [*range(14, 22), 0])] = NOHY
    for druh, kam in ((VLASY, VLAS), (OKO, OCI), (BOTY, BOTA), (BRYLE, SKLA)):
        ven[m['druh'] == druh] = kam
    for obr, jm in nazvy.items():
        o = (m['obr'] == obr) & (m['druh'] == LATKA)
        ven[o] = VRCH if jm.endswith('tops') else SPODEK if jm.endswith('bottoms') else CEPICE if jm.endswith('hats') else RUCE
    return ven


def zapoz(m, q):
    """Síť v zadané póze (místní otočení kloubů), jen pro posouzení viditelnosti."""
    p0, sv, po = m['klouby'], np.zeros((28, 4)), np.zeros((28, 3))
    for j in range(28):
        r = RODIC[j]
        mistni = q.get(j, np.array([0, 0, 0, 1.]))
        sv[j] = mistni if r < 0 else krat(sv[r], mistni)
        po[j] = p0[j] if r < 0 else po[r] + otoc(sv[r], p0[j] - p0[r])
    ven = np.zeros_like(m['p'], float)
    for c in range(4):
        j = m['k'][:, c]
        ven += m['w'][:, c:c + 1] * (otoc(sv[j], m['p'] - p0[j]) + po[j])
    return ven


def viditelne(m):
    """Trojúhelníky, které jsou vidět aspoň v jedné ze tří póz. Tělo pod oblečením tak zmizí."""
    z, x = [0, 0, 1], [1, 0, 0]
    pozy = [{}, {7: kolem(z, 1.25), 11: kolem(z, -1.25), 14: kolem(x, .6), 15: kolem(x, -.3), 18: kolem(x, -.45), 19: kolem(x, -.7)},
            {7: kolem(z, 1.1), 11: kolem(z, -1.1), 8: kolem(x, 1.4), 12: kolem(x, 1.4), 14: kolem(x, 1.4), 15: kolem(x, -1.4),
             18: kolem(x, 1.4), 19: kolem(x, -1.4), 5: kolem([0, 1, 0], .5)}]
    # Vlasy a brýle nic nezakrývají: pod nimi musí zůstat temeno a obličej, jinak by mezi prameny
    # prosvítala obloha. Dutina úst a nosu je vidět jen skulinou, a proto zmizí.
    ob = m['ob'][m['f'][:, 0]]
    navrch = np.isin(ob, (VLAS, SKLA))
    ven = np.zeros(len(m['f']), bool)
    for q in pozy:
        p = zapoz(m, q)[m['f']]
        for ktere, ukaz in ((~navrch, ~navrch), (np.ones(len(p), bool), navrch)):
            lic, rub, podil = videt(p[ktere], .005)
            ven[ktere] |= ukaz[ktere] & (lic + rub > 1.5) & (podil > .03)
    # Obličej se posuzuje znovu a jemněji, štěrbina mezi rty měří jen pár milimetrů.
    hlava = np.flatnonzero(np.isin(ob, (HLAVA, OCI)) & (m['p'][m['f']][..., 1].min(1) > m['klouby'][5][1] - .09))
    lic, rub, podil = videt(m['p'][m['f'][hlava]], .0016)
    ven[hlava] &= (lic > 2) & (podil > .3)
    return ven


def smycky(m, g):
    """Uzavřené volné okraje plochy jako seznamy vrcholů. Shodné body různých vrcholů platí za jeden."""
    _, spolu = np.unique(np.round(m['p'] * 20000).astype(int), axis=0, return_inverse=True)
    spolu = spolu.ravel()
    hrany = {(int(spolu[a]), int(spolu[b])): int(a) for t in g for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}
    volne = {}
    for (a, b), i in hrany.items():
        if (b, a) not in hrany:
            volne.setdefault(a, []).append((b, i))
    while volne:
        zacatek = a = next(iter(volne))
        smycka = []
        while a in volne:
            b, i = volne[a].pop()
            if not volne[a]:
                del volne[a]
            smycka.append(i)
            a = b
            if a == zacatek:
                break
        if a == zacatek and len(smycka) > 2:
            p = m['p'][smycka]
            yield smycka, p, np.linalg.norm(p - np.roll(p, 1, 0), axis=1).sum()


def zaplat(m, f):
    """Drobné otvory po odstraněné dutině úst a nosu a dírky v látce se zacelí jednou barvou okraje.
    Zjednodušení by je jinak rozšířilo a v koutcích úst by byla vidět tma uvnitř hlavy."""
    hlava, ob = m['klouby'][5][1], m['ob'][f[:, 0]]
    oblicej = f[(ob == HLAVA) & (m['p'][f][..., 1].min(1) > hlava - .06)]
    otvory = [(s, .3 if p[:, 1].mean() > hlava + .018 else .8) for s, p, obvod in smycky(m, oblicej)
              if obvod < .085 and p[:, 1].mean() < hlava + .052]
    otvory += [(s, None) for s, _, obvod in smycky(m, f[np.isin(ob, (VRCH, SPODEK))]) if obvod < .1]
    pridat = []
    for smycka, stin in otvory:
        prvni = len(m['p'])
        for pole in ('p', 'n', 'ao', 'uv', 'obr', 'druh', 'k', 'w', 'ob'):
            m[pole] = np.concatenate([m[pole], m[pole][smycka]])
        for pole in ('uv', 'obr'):
            m[pole][prvni:] = m[pole][smycka[0]]
        if stin:
            m['ao'][prvni:] = stin
        pridat += [[prvni, prvni + i + 1, prvni + i] for i in range(1, len(smycka) - 1)]
    return np.concatenate([f, pridat]) if pridat else f


def srovnej_oblicej(m, f):
    """Rty a oční víčka sousedí v podkladu s dutinou úst a očí a jejich normály míří dovnitř. Obličej by
    tam měl tmavé skvrny, proto se normály spočítají znovu jen z viditelných ploch."""
    kuze = np.flatnonzero(m['ob'][f[:, 0]] == HLAVA)
    _, spolu = np.unique(np.round(m['p'] * 20000).astype(int), axis=0, return_inverse=True)
    spolu = spolu.ravel()
    kolmo, plocha = normala(m['p'][f[kuze]])
    soucet = np.zeros((spolu.max() + 1, 3))
    for c in range(3):
        np.add.at(soucet, spolu[f[kuze, c]], kolmo * plocha[:, None])
    v = np.unique(f[kuze])
    n = soucet[spolu[v]]
    d = np.linalg.norm(n, axis=1, keepdims=True)
    m['n'][v] = np.where(d > 1e-12, n / np.maximum(d, 1e-12), m['n'][v])
    m['ao'][v] = np.maximum(m['ao'][v], .3)


def zjemni_oblicej(m, f, plne, dosah):
    """Vrchol zjednodušeného obličeje zastupuje okolí několika milimetrů. Dostane proto průměrnou normálu
    a zastínění původních plošek kolem sebe, ne hodnotu jediného bodu třeba ze záhybu v koutku úst."""
    nad = m['klouby'][5][1] - .05
    g = plne[(m['ob'][plne[:, 0]] == HLAVA) & (m['p'][plne][..., 1].min(1) > nad - .03)]
    kolmo, plocha = normala(m['p'][g])
    strom, stin = cKDTree(m['p'][g].mean(1)), m['ao'][g].mean(1)
    v = np.unique(f[m['ob'][f[:, 0]] == HLAVA])
    v = v[m['p'][v][:, 1] > nad]
    d, j = strom.query(m['p'][v], k=48, distance_upper_bound=dosah)
    # Ucho má záhyby drobnější než obličej, tam se průměruje jen nejbližší okolí.
    r = np.where(np.abs(m['p'][v][:, 0]) > .062, dosah * .45, dosah)[:, None]
    ok = np.isfinite(d) & (d < r)
    j = np.minimum(j, len(g) - 1)
    ok &= (kolmo[j] * m['n'][v][:, None]).sum(-1) > -.2
    w = np.where(ok, plocha[j] * (1 - np.minimum(d, dosah) / r), 0)
    n = (kolmo[j] * w[..., None]).sum(1)
    delka = np.linalg.norm(n, axis=1)
    dobre = delka > 1e-9
    m['n'][v[dobre]] = n[dobre] / delka[dobre, None]
    m['ao'][v[dobre]] = (stin[j] * w).sum(1)[dobre] / w.sum(1)[dobre]


def zjemni_stiny(m, f, plne, dosah=.035):
    """Zastínění látek a těla. Lem rukávu nebo košile je v podkladu tmavý jen na šířku prstu, po
    zjednodušení by ale ztmavl celý velký trojúhelník. Vrchol proto dostane průměr okolních ploch."""
    ob = m['ob'][plne[:, 0]]
    nad = m['klouby'][5][1] - .05
    for oblast in (RUCE, PAZE, NOHY, VRCH, SPODEK, BOTA, CEPICE, HLAVA):
        g = plne[ob == oblast]
        v = np.unique(f[m['ob'][f[:, 0]] == oblast])
        if oblast == HLAVA:
            v = v[m['p'][v][:, 1] <= nad]
        if not len(g) or not len(v):
            continue
        r = dosah * (.4 if oblast in (RUCE, BOTA) else 1)
        kolmo, plocha = normala(m['p'][g])
        stin = m['ao'][g].mean(1)
        d, j = cKDTree(m['p'][g].mean(1)).query(m['p'][v], k=min(64, len(g)), distance_upper_bound=r)
        ok = np.isfinite(d)
        j = np.minimum(j, len(g) - 1)
        ok &= (kolmo[j] * m['n'][v][:, None]).sum(-1) > .35
        w = np.where(ok, plocha[j] * (1 - np.minimum(d, r) / r) + 1e-12, 0)
        dobre = w.sum(1) > 1e-10
        prumer = (stin[j] * w).sum(1)[dobre] / w.sum(1)[dobre]
        m['ao'][v[dobre]] = np.maximum(prumer, .55)


def srovnej_sukni(m):
    """Sukně je v podkladu rozdělená mezi obě stehna a při kroku by se roztrhla. Váhy přejdou plynule
    zleva doprava a horní část zůstane u boků. Noha se u lemu ohýbá stejně, a proto látkou neprojde."""
    kycel, koleno = m['klouby'][14], m['klouby'][15]
    latka = np.flatnonzero(m['ob'] == SPODEK)
    lem = np.percentile(m['p'][latka][:, 1], 2)
    nohy = np.flatnonzero((m['ob'] == NOHY) & (m['p'][:, 1] > lem - .13))
    for v, podil in ((latka, np.ones(len(latka))), (nohy, np.clip((m['p'][nohy][:, 1] - lem + .13) / .13, 0, 1))):
        p = m['p'][v]
        dolu = np.clip((kycel[1] + .02 - p[:, 1]) / (kycel[1] - koleno[1]), 0, 1)
        strana = np.clip(p[:, 0] / .21 + .5, 0, 1)
        strana = strana * strana * (3 - 2 * strana)
        noha = .82 * dolu ** .6
        podil = (podil * podil * (3 - 2 * podil))[:, None]
        plne = np.zeros((len(v), 28))
        for c in range(4):
            np.add.at(plne, (np.arange(len(v)), m['k'][v, c]), m['w'][v, c] * (1 - podil[:, 0]))
        plne[:, [0, 14, 18]] += podil * np.c_[1 - noha, noha * (1 - strana), noha * strana]
        k = np.argsort(-plne, 1)[:, :4]
        w = np.take_along_axis(plne, k, 1)
        m['k'][v], m['w'][v] = k, w / w.sum(1, keepdims=True)


def zapust(m, f):
    """Kůže pod látkou se posune o pár milimetrů dovnitř. Zjednodušení obě vrstvy trochu pohne
    a bez rezervy by u límce a rukávu prosvítala."""
    latka = np.unique(m['f'][np.isin(m['ob'][m['f'][:, 0]], (VRCH, SPODEK, BOTA, CEPICE))])
    stredy = m['p'][m['f'][np.isin(m['ob'][m['f'][:, 0]], (VRCH, SPODEK, BOTA, CEPICE))]].mean(1)
    body = np.r_[m['p'][latka], stredy]
    v = np.unique(f[np.isin(m['ob'][f[:, 0]], (HLAVA, RUCE, PAZE, NOHY))])
    d, j = cKDTree(body).query(m['p'][v], k=32, distance_upper_bound=.024)
    q = body[np.minimum(j, len(body) - 1)] - m['p'][v][:, None]
    ven = (q * m['n'][v][:, None]).sum(-1)
    stranou = np.linalg.norm(q - ven[..., None] * m['n'][v][:, None], axis=-1)
    kryta = (np.isfinite(d) & (ven > -.001) & (stranou < .009)).any(1)
    m['p'][v[kryta]] -= m['n'][v[kryta]] * np.float32(.008)


def pod_vlasy(m, f, obr, uv):
    """Temeno, které je vidět jen skulinami mezi prameny, dostane běžnou barvu vlasů místo barvy kůže.
    Vrátí trojúhelníky a souřadnice obrázku, vrcholy přidané kvůli jiné barvě doplní do sítě."""
    ob = m['ob'][f[:, 0]]
    hlava = np.flatnonzero((m['p'][f][..., 1].min(1) > m['klouby'][5][1] - .12) & np.isin(ob, (HLAVA, OCI, VLAS, CEPICE)))
    _, _, podil = videt(m['p'][f[hlava]], .003)
    pod = hlava[(ob[hlava] == HLAVA) & (podil < .3) & (m['p'][f[hlava]].mean(1)[:, 1] > m['klouby'][5][1] + .02)]
    vlasy = f[ob == VLAS]
    if not len(pod) or not len(vlasy):
        return f, uv
    stred = uv[vlasy].mean(1)
    b = obr[tuple(np.clip((stred[:, ::-1] * ROZMER).astype(int), 0, ROZMER - 1).T)]
    svetlost = b[:, :3].mean(1) + 9 * (b[:, 3] < .9)
    nej = stred[np.argsort(svetlost)[int((svetlost < 9).sum() * .5)]]
    ktere, g = np.unique(f[pod], return_inverse=True)
    prvni = len(m['p'])
    for pole in ('p', 'n', 'ao', 'uv', 'obr', 'druh', 'k', 'w', 'ob'):
        m[pole] = np.concatenate([m[pole], m[pole][ktere]])
    m['ob'][prvni:] = VLAS
    f = f.copy()
    f[pod] = prvni + g.reshape(-1, 3)
    return f, np.concatenate([uv, np.broadcast_to(nej, (len(ktere), 2))])


def zmensi(m, f, cil, kresli=.03, orez=True):
    """Zjednodušení se zachováním rohů obrázku. Hlava a ruce mají v měření chyby větší váhu."""
    if len(f) <= cil:
        return f
    p = m['p'].astype(float).copy()
    # Ústa, nos a oči jsou střed pozornosti: do šesti centimetrů kolem nosu dvojnásobná váha navíc.
    nos = m['p'][m['druh'] == OKO].mean(0) + [0, -.035, -.015]
    r = np.linalg.norm(p - nos, axis=1)
    p = nos + (p - nos) * (1 + np.clip((.13 - r) / .07, 0, 1))[:, None]
    krk = m['klouby'][5][1] - .02
    p[:, 1] += np.maximum(m['p'][:, 1] - krk, 0) * 1.3
    hl = m['p'][:, 1] > krk
    osa = m['klouby'][5]
    p[hl, 0] = osa[0] + (p[hl, 0] - osa[0]) * (1 + 1.3 * np.minimum((m['p'][hl, 1] - krk) / .05, 1))
    p[hl, 2] = osa[2] + (p[hl, 2] - osa[2]) * (1 + 1.3 * np.minimum((m['p'][hl, 1] - krk) / .05, 1))
    zap = abs(m['klouby'][9][0])
    ruka = np.maximum(np.abs(m['p'][:, 0]) - zap, 0)
    p[:, 0] += np.sign(p[:, 0]) * ruka * .8
    for os_ in (1, 2):
        s = m['klouby'][9][os_]
        p[:, os_] += np.where(ruka > 0, (m['p'][:, os_] - s) * .8 * np.minimum(ruka / .03, 1), 0)
    ktere, g = np.unique(f, return_inverse=True)
    v = np.ascontiguousarray(p[ktere], np.float32)
    kuze = np.isin(m['ob'][ktere], (HLAVA, RUCE, PAZE, NOHY)) * 1.
    at = np.ascontiguousarray(np.c_[m['n'][ktere], m['uv'][ktere] * 3, kuze, m['ao'][ktere]], np.float32)
    vstup = np.ascontiguousarray(g.ravel(), np.uint32)
    ven = np.zeros_like(vstup)
    n = mo.simplify_with_attributes(ven, vstup, v, at, np.float32([.025] * 3 + [kresli] * 2 + [.02, .01]), target_index_count=cil * 3,
                                    target_error=1., options=mo.SIMPLIFY_PRUNE if orez else 0)
    return ktere[ven[:n].reshape(-1, 3)]


# ---------------------------------------------------------------------------
# Obrázek

def ostrovy(m, f):
    """Souvislé kousky obrázku. Kousky, které se v původním obrázku překrývají (vrstvy vlasů), drží spolu."""
    klic = np.c_[m['obr'][f.ravel()], np.round(m['uv'][f.ravel()] * 4096).astype(int)]
    _, k = np.unique(klic, axis=0, return_inverse=True)
    k = k.ravel().reshape(-1, 3)
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    n = k.max() + 1
    c = connected_components(coo_matrix((np.ones(len(k) * 2, np.int8), (np.r_[k[:, 0], k[:, 0]], np.r_[k[:, 1], k[:, 2]])), (n, n)), directed=False)[1][k[:, 0]]
    while True:
        lo = np.stack([nd.minimum(m['uv'][f][..., a].min(1), c, np.arange(c.max() + 1)) for a in (0, 1)], 1)
        hi = np.stack([nd.maximum(m['uv'][f][..., a].max(1), c, np.arange(c.max() + 1)) for a in (0, 1)], 1)
        obr = nd.minimum(m['obr'][f[:, 0]], c, np.arange(c.max() + 1))
        kam = np.arange(len(lo))
        for i in range(len(lo)):
            pr = np.minimum(hi, hi[i]) - np.maximum(lo, lo[i])
            spolu = (obr == obr[i]) & (pr > 0).all(1)
            podil = pr[:, 0] * pr[:, 1] / np.maximum(np.minimum((hi - lo).prod(1), (hi[i] - lo[i]).prod()), 1e-12)
            j = np.flatnonzero(spolu & (podil > .35))
            if len(j) > 1:
                kam[kam == kam[i]] = kam[j].min()
                kam[j] = kam[j].min()
        if (kam == np.arange(len(lo))).all():
            return c, lo, hi, obr.astype(int)
        _, c = np.unique(kam[c], return_inverse=True)


def rozloz(sirky, rozmer):
    """Umístění obdélníků do čtverce: nejnižší volné místo na linii obrysu, případně po otočení o 90°."""
    obrys = [(0, 0, rozmer)]           # x, y, šířka
    ven = [None] * len(sirky)
    for i in np.argsort([-max(s) * 10000 - min(s) for s in sirky]):
        nej = None
        for otocit in (False, True):
            w, h = sirky[i][::-1] if otocit else sirky[i]
            for a in range(len(obrys)):
                x = obrys[a][0]
                if x + w > rozmer:
                    break
                y, b, zbyva = 0, a, w
                while zbyva > 0:
                    y = max(y, obrys[b][1])
                    zbyva -= obrys[b][2]
                    b += 1
                if y + h <= rozmer and (nej is None or (y + h, x) < nej[:2]):
                    nej = (y + h, x, y, w, h, otocit)
        if nej is None:
            return None
        _, x, y, w, h, otocit = nej
        ven[i] = (x, y, otocit)
        novy = []
        for ox, oy, ow in obrys:
            if ox + ow <= x or ox >= x + w:
                novy.append((ox, oy, ow))
                continue
            if ox < x:
                novy.append((ox, oy, x - ox))
            if ox + ow > x + w:
                novy.append((x + w, oy, ox + ow - x - w))
        novy.append((x, y + h, w))
        novy.sort()
        obrys = [novy[0]]
        for s in novy[1:]:
            if s[1] == obrys[-1][1]:
                obrys[-1] = (obrys[-1][0], s[1], obrys[-1][2] + s[2])
            else:
                obrys.append(s)
    return ven


def bez_pozadi(obr, maska):
    """Střihy látek končí v podkladu přesně na hraně a za ní je jednobarevné, většinou černé pozadí.
    Krajní body s jeho příměsí se vyřadí, jinak by na švech zůstaly černé čáry."""
    barvy, kolik = np.unique(obr[~maska].reshape(-1, 3), axis=0, return_counts=True)
    if not len(kolik) or kolik.max() < .4 * kolik.sum():
        return maska
    pozadi = np.abs(obr.astype(int) - barvy[kolik.argmax()]).max(2) < 10
    if pozadi[maska].mean() > .7:
        return maska
    cista = maska & ~pozadi
    uvnitr = cista & (cv2.dilate(pozadi.astype(np.uint8), np.ones((3, 3), np.uint8)) == 0)
    # Drobný díl, třeba knoflík, by zmizel celý, ten si své body nechá.
    dil, n = nd.label(cista)
    zbylo = np.bincount(dil[uvnitr], minlength=n + 1) > 0
    return uvnitr | cista & ~zbylo[dil]


def dopln(obr, uv, f, latka):
    """Barvy mimo použité plochy nahradí nejbližší použitá, aby na švech neprosvítalo pozadí podkladu."""
    h, w = obr.shape[:2]
    maska = np.zeros((h, w), np.uint8)
    body = np.round(uv[f] * [w, h] * 16 - 8).astype(np.int32)
    for t in body:
        cv2.fillConvexPoly(maska, t, 1, shift=4)
    maska = maska > 0
    if latka:
        maska = bez_pozadi(obr, maska)
    if maska.all():
        return obr
    _, (y, x) = nd.distance_transform_edt(~maska, return_indices=True)
    return obr[y, x]


def linearne(x):
    x = x.astype(np.float32) / 255
    return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055) * 255


def obrazek(zdroj, m, f, videne):
    """Přeskládá použité části všech obrázků postavy do jednoho a vrátí ho s novými souřadnicemi vrcholů."""
    c, lo, hi, obr = ostrovy(m, f)
    kolik = len(lo)
    a3 = np.bincount(c, normala(m['p'][f])[1], kolik) / 2
    e1, e2 = m['uv'][f[:, 1]] - m['uv'][f[:, 0]], m['uv'][f[:, 2]] - m['uv'][f[:, 0]]
    au = np.bincount(c, np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2, kolik)
    ob = np.array([np.bincount(m['ob'][f[c == i, 0]]).argmax() for i in range(kolik)])
    obrazky = {}
    for cislo in np.unique(obr):
        o, _ = zdroj.obrazek(int(cislo))
        g = videne[m['obr'][videne[:, 0]] == cislo]
        if ob[obr == cislo][0] not in (VLAS, SKLA):
            o = np.dstack([dopln(o[..., :3], m['uv'], g, cislo < 1000), np.full(o.shape[:2], 255, np.uint8)])
        obrazky[int(cislo)] = np.dstack([linearne(o[..., :3]), o[..., 3].astype(np.float32) / 255])
    # Body obrázku na jednotku souřadnic podle skutečné plochy.
    meritko = np.array([HUSTOTA[k] for k in ob]) * np.sqrt(a3 / np.maximum(au, 1e-9))
    vyrez, okraj = [], 2
    for i in range(kolik):
        h, w = obrazky[int(obr[i])].shape[:2]
        x0, y0 = np.floor(lo[i] * [w, h]).astype(int) - 1
        x1, y1 = np.ceil(hi[i] * [w, h]).astype(int) + 1
        vyrez.append((x0, y0, x1, y1, w, h))
    zmen = 1.
    while True:
        cile = []
        for (x0, y0, x1, y1, w, h), s in zip(vyrez, meritko * zmen):
            cile.append((max(3, round((x1 - x0) * min(1, s / w))), max(3, round((y1 - y0) * min(1, s / h)))))
        misto = rozloz([(a + 2 * okraj, b + 2 * okraj) for a, b in cile], ROZMER)
        if misto:
            break
        zmen *= .985
    ven = np.zeros((ROZMER, ROZMER, 4), np.float32)
    zaplneno = np.zeros((ROZMER, ROZMER), bool)
    uv = np.zeros_like(m['uv'])
    hotovo = np.zeros(len(uv), bool)
    for i in range(kolik):
        x0, y0, x1, y1, w, h = vyrez[i]
        tw, th = cile[i]
        x, y, otocit = misto[i]
        zdr = obrazky[int(obr[i])]
        kus = zdr[np.clip(np.arange(y0, y1), 0, h - 1)][:, np.clip(np.arange(x0, x1), 0, w - 1)]
        if ob[i] in (VLAS, SKLA):
            barva = cv2.resize(kus[..., :3] * kus[..., 3:], (tw, th), interpolation=cv2.INTER_AREA)
            kryti = cv2.resize(kus[..., 3], (tw, th), interpolation=cv2.INTER_AREA)
            prosta = cv2.resize(kus[..., :3], (tw, th), interpolation=cv2.INTER_AREA)
            kus = np.dstack([np.where(kryti[..., None] > .02, barva / np.maximum(kryti[..., None], .02), prosta), kryti])
        else:
            kus = cv2.resize(kus, (tw, th), interpolation=cv2.INTER_AREA)
        kus = cv2.copyMakeBorder(kus, okraj, okraj, okraj, okraj, cv2.BORDER_REPLICATE)
        ktere = np.unique(f[c == i])
        assert not hotovo[ktere].any()
        hotovo[ktere] = True
        q = (m['uv'][ktere] * [w, h] - [x0, y0]) / [x1 - x0, y1 - y0] * [tw, th] + okraj
        if otocit:
            kus = kus.transpose(1, 0, 2)
            q = q[:, ::-1]
        ven[y:y + kus.shape[0], x:x + kus.shape[1]] = kus
        zaplneno[y:y + kus.shape[0], x:x + kus.shape[1]] = True
        uv[ktere] = (q + [x, y]) / ROZMER
    _, (y, x) = nd.distance_transform_edt(~zaplneno, return_indices=True)
    ven = ven[y, x]
    ven[~zaplneno, 3] = 1
    return ven, uv, dict(ostrovu=kolik, zmenseni=round(zmen, 3), plocha=float(zaplneno.mean()))


def odstup(b, zaklad):
    """O kolik se barva liší od základu jinak než zastíněním. Stejně to počítá i shader hry."""
    jas = np.float32([.2126, .7152, .0722])
    pomer = np.minimum((b @ jas) / max(.002, float(zaklad @ jas)), 1.6)
    return np.linalg.norm(np.sqrt(b) - np.sqrt(zaklad * pomer[:, None]), axis=1)


def hlavni_barva(obr, uv, f, ob, ktera):
    """Převládající barva oblasti (lineárně) a odstup, do kterého se ještě přebarvuje."""
    g = f[ob[f[:, 0]] == ktera]
    if not len(g):
        return None
    maska = np.zeros((ROZMER, ROZMER), np.uint8)
    for t in np.round(uv[g] * ROZMER * 16 - 8).astype(np.int32):
        cv2.fillConvexPoly(maska, t, 1, shift=4)
    b = obr[(maska > 0) & (obr[..., 3] > .5)][:, 2::-1]
    if len(b) < 12:
        return None
    z = np.sqrt(b).astype(np.float32)
    cv2.setRNGSeed(1)
    _, k, stred = cv2.kmeans(z, min(3, len(z)), None, (3, 40, .001), 4, cv2.KMEANS_PP_CENTERS)
    k, n = k.ravel(), np.bincount(k.ravel(), minlength=3)
    # Odstíny jedné látky patří k sobě, jiný materiál (košile pod sakem) ne.
    nej = int(n.argmax())
    spolu = [j for j in range(len(stred)) if n[j] and np.linalg.norm(stred[j] - stred[nej]) < .17]
    o = np.isin(k, spolu)
    s = z[o].mean(0)
    d = odstup(b, s * s)
    mez = float(np.percentile(d[o], 97)) if o.any() else .2
    return [round(float(x), 4) for x in (*b[o].mean(0), mez, o.mean())]


def sjednot_lem(obr, uv, f, ob, ktera):
    """Části látky v jiné barvě dostanou odstín té převládající, světlost jim zůstane."""
    maska = np.zeros((ROZMER, ROZMER), np.uint8)
    for t in np.round(uv[f[ob[f[:, 0]] == ktera]] * ROZMER * 16 - 8).astype(np.int32):
        cv2.fillConvexPoly(maska, t, 1, shift=4)
    maska = cv2.dilate(maska, np.ones((5, 5), np.uint8)) > 0
    zaklad = np.float32(hlavni_barva(obr, uv, f, ob, ktera)[:3])
    jas = np.float32([.2126, .7152, .0722])
    b = obr[maska][:, 2::-1]
    novy = zaklad * ((b @ jas) / (zaklad @ jas))[:, None]
    podil = np.clip(odstup(b, zaklad) / .08 - .5, 0, 1)[:, None]
    obr[maska, :3] = (b * (1 - podil) + novy * podil)[:, ::-1]


# ---------------------------------------------------------------------------
# Pohyby

def pohyby(balik, u):
    """Vybrané pohyby převzorkované na méně snímků. Otočení se ukládá bez složky w."""
    jm = bytes(u['poh.jmena']).decode().split('\n')
    ven = {}
    for nazev, jak in POHYBY.items():
        od, n, fps, rychlost, dvojkroku = u['poh.typ'][jm.index(nazev)][:5]
        od, n, dvojkroku = int(od), int(n), int(dvojkroku)
        if not dvojkroku and len(jak) > 2:
            od, n = od + int(jak[2] * fps), n - int(jak[2] * fps)
        q = u['poh.q'][od:od + n].astype(float) / 32767 * [-1, -1, 1, 1]
        r = u['poh.r'][od:od + n].astype(float) * [1, 1, -1]
        opora = u['poh.d'][od:od + n].astype(float)
        smycka = bool(dvojkroku)
        if smycka:
            kolik = jak * dvojkroku
        else:
            snimku, nejdele = jak[:2]
            delka = min(n / fps, nejdele)
            kolik = int(round(delka * snimku))
        # Znaménka po sobě jdoucích kvaternionů musí souhlasit, jinak by mezisnímek přeskočil.
        for i in range(1, n):
            z = (q[i] * q[i - 1]).sum(-1) < 0
            q[i][z] *= -1
        if smycka:
            cas = np.arange(kolik) * n / kolik
        else:
            # Volné postávání nemá přirozený konec: poslední sekunda přejde zpátky do začátku.
            konec, prechod = int(delka * fps), int(min(1.4, delka * .25) * fps)
            v = np.clip((np.arange(konec) - (konec - prechod)) / prechod, 0, 1)
            v = (v * v * (3 - 2 * v))[:, None]
            zpet = (np.arange(konec) - konec) % n if konec == n else np.maximum(np.arange(konec) - konec, 0)
            zac = np.zeros(konec, int) if konec < n else zpet
            cil, cil_r = q[zac].copy(), r[zac]
            zn = (cil * q[:konec]).sum(-1) < 0
            cil[zn] *= -1
            q, r, opora = q[:konec] * (1 - v[..., None]) + cil * v[..., None], r[:konec] * (1 - v) + cil_r * v, opora[:konec]
            n = konec
            cas = np.arange(kolik) * n / kolik
        i = np.floor(cas).astype(int)
        t = (cas - i)[:, None]
        j = (i + 1) % n
        dalsi = q[j].copy()
        zn = (dalsi * q[i]).sum(-1) < 0
        dalsi[zn] *= -1
        q2 = q[i] * (1 - t[..., None]) + dalsi * t[..., None]
        q2 /= np.linalg.norm(q2, axis=-1, keepdims=True)
        q2 *= np.where(q2[..., 3:] < 0, -1, 1)
        r2 = r[i] * (1 - t) + r[j] * t
        o2 = opora[i] * (1 - t) + opora[j] * t
        q3 = np.round(q2[..., :3] * 32000).astype(np.int64).reshape(kolik, -1)
        # Rozdíl rozdílů: pohyb je plynulý, sousední hodnoty jsou skoro na přímce.
        ven[nazev] = dict(n=kolik, dvojkroku=dvojkroku, sekund=round(float(n / fps), 3), rychlost=round(float(rychlost), 3),
                          q=balik.pridej(rozdily(q3)), r=balik.pridej(rozdily(np.round(r2 * 20000).astype(np.int64))),
                          o=balik.pridej((np.clip(o2, 0, 1) * 255).round().astype(np.uint8).T.tobytes()))
    return ven


# ---------------------------------------------------------------------------
# Balík

def zabal(balik, m, f, uv):
    r = f.ravel()
    p = np.round(m['p'][r] / KROK).astype(np.int64)
    n = osmisten(m['n'][r])
    u = np.round(uv[r] * 2048).astype(np.int64)
    # Tři nejsilnější klouby stačí, zbytek váhy se rozdělí mezi ně.
    por = np.argsort(-m['w'][r], 1)[:, :3]
    k, w = np.take_along_axis(m['k'][r], por, 1), np.take_along_axis(m['w'][r], por, 1)
    w = np.round(w / w.sum(1, keepdims=True) * 63).astype(np.int64)
    w[:, 0] = 63 - w[:, 1] - w[:, 2]
    k = np.where(w > 0, k, k[:, :1])
    a = np.round(np.clip(m['ao'][r], 0, 1) * 31).astype(np.int64)
    (p, n, u, k, w, o), ix = zhusti([p, n, u, k, w[:, 1:], m['ob'][r] * 32 + a], len(r))
    return dict(v=len(p), t=len(ix) // 3, p=balik.pridej(rozdily(p)), n=balik.pridej(rozdily8(n)), u=balik.pridej(rozdily(u)),
                k=balik.pridej(rozdily8(k)), w=balik.pridej(rozdily8(w)), o=balik.pridej(rozdily(o)), i=balik.pridej(kod_indexu(ix)))


def preved(zdroj, jm, cile):
    m = zdroj.postava(jm)
    nazvy = {int(c): zdroj.obrazek(int(c))[1] for c in np.unique(m['obr'])}
    m['ob'] = oblasti(m, nazvy)
    puvodni = m['f']
    f = puvodni[viditelne(m)]
    videno = len(f)
    f = zaplat(m, f)
    srovnej_oblicej(m, f)
    if jm in SUKNE:
        srovnej_sukni(m)
        # Stehna pod sukní by při kroku prošla látkou.
        lem = m['p'][f[m['ob'][f[:, 0]] == SPODEK]][..., 1].min()
        f = f[(m['ob'][f[:, 0]] != NOHY) | (m['p'][f][..., 1].min(1) < lem + .07)]
    zapust(m, f)
    vlas = m['ob'][f[:, 0]] == VLAS
    kusy = [zmensi(m, f[~vlas], cile[0])]
    if cile[1]:
        kusy.append(zmensi(m, f[vlas], cile[1], .012))
    blizko = np.concatenate(kusy)
    zjemni_oblicej(m, blizko, f, .009)
    zjemni_stiny(m, blizko, f)
    obr, uv, info = obrazek(zdroj, m, blizko, f)
    if jm in LEMOVANE:
        sjednot_lem(obr, uv, blizko, m['ob'], VRCH)
    blizko, uv = pod_vlasy(m, blizko, obr, uv)
    stare, m['uv'] = m['uv'], uv
    vlas = m['ob'][blizko[:, 0]] == VLAS
    daleko = [zmensi(m, blizko[~vlas], DALEKO[0] + (0 if cile[1] else DALEKO[1]), .012)]
    if cile[1]:
        daleko.append(zmensi(m, blizko[vlas], DALEKO[1], .004))
    daleko = np.concatenate(daleko)
    m['uv'] = stare
    barvy = {j: hlavni_barva(obr, uv, blizko, m['ob'], k) for j, k in
             (('vrch', VRCH), ('spodek', SPODEK), ('boty', BOTA), ('vlasy', VLAS), ('kuze', HLAVA), ('cepice', CEPICE))}
    info.update(puvodne=len(puvodni), videno=videno, blizko=len(blizko), daleko=len(daleko))
    return m, blizko, daleko, obr, uv, barvy, info


if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    a.add_argument('koren', type=Path)
    a.add_argument('jmena', nargs='*')
    a.add_argument('--mezi', type=Path, help='složka na obrázky ke kontrole')
    a.add_argument('--ven', type=Path, help='výsledný balík, jinak data/planeta/lide.bin (jen při převodu všech)')
    a = a.parse_args()
    zdroj = Podklady(a.koren)
    balik, lide = Balik(), {}
    pohyb = pohyby(balik, zdroj.pohyb)
    print('pohyby', balik.delka, 'B', flush=True)
    for jm in a.jmena or LIDE:
        t0 = time.time()
        m, blizko, daleko, obr, uv, barvy, info = preved(zdroj, jm, LIDE[jm])
        plny = np.dstack([srgb(obr[..., :3]), obr[..., 3] * 255]).round().astype(np.uint8)
        kryti = (plny[..., 3] < 250).any()
        _, webp = cv2.imencode('.webp', plny if kryti else plny[..., :3], [cv2.IMWRITE_WEBP_QUALITY, 78])
        if a.mezi:
            cv2.imwrite(str(a.mezi / f'{jm}.png'), plny)
        lide[jm] = dict(vyska=round(m['vyska'], 3), zena=m['zena'], klouby=[round(float(x), 4) for x in m['klouby'].ravel()],
                        osy=[round(float(x), 3) for x in m['osy'].ravel()], barvy=barvy,
                        urovne=[zabal(balik, m, x, uv) for x in (blizko, daleko)], obraz=balik.pridej(webp.tobytes()))
        print(jm, info, 'obrázek', len(webp), 'B', [x['v'] for x in lide[jm]['urovne']], round(time.time() - t0, 1), 's', flush=True)
    if a.ven or not a.jmena:
        cil = a.ven or KOREN / 'data/planeta/lide.bin'
        velikost, gz = balik.zapis(cil, dict(verze=1, krok=KROK, lide=lide, pohyby=pohyb))
        print(cil, velikost, 'B, gzip', gz, 'B')
