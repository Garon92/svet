"""Skutečné tvary aut pro Živou planetu: data/planeta/vozy.bin.

Vstupem jsou už roztříděné modely (třída materiálu a zastínění na každém rohu) z autorovy vedlejší
výroby, výstupem malý balík bez textur, značek a nápisů. Kola se nepřevádějí, hra si kreslí vlastní,
aby se točila a zatáčela.

    python3 -I tools/build_planeta_vozy.py <složka s modely .npz> [--mezi <složka>] [jména…]

Autory a licence modelů uvádí docs/planeta-zivot.md. Potřebuje numpy, scipy, opencv, scikit-image a meshoptimizer.
"""
import argparse
import json
import sys
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cv2  # noqa: E402
from planeta_sit import Balik, kod_indexu, normala, obraz, osmisten, rozdily, rozdily8, videt, zhusti, zjednodus  # noqa: E402
from scipy import ndimage as nd  # noqa: E402
from scipy.sparse import coo_matrix  # noqa: E402
from scipy.sparse.csgraph import connected_components  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

KOREN = Path(__file__).resolve().parent.parent
# Třídy povrchu. Prvních dvanáct mají zdrojové modely, CIRE (čirý kryt světla) a SPARA (spára mezi
# díly karoserie) přibyly tady.
LAK, SKLO, PLAST, CHROM, GUMA, DISK, BILE, CERV, INT, ORAN, TSKLO, SPZ, CIRE, SPARA = range(14)

# Pořadí určuje i pořadí v balíku. Osy jsou jako ve hře: x vpravo, y nahoru, předek −z.
#   zdroj       soubor modelu, ze kterého tvar vzniká. Balík ani hra názvy značek neznají.
#   kryt        (vpředu, vzadu) 1 = pod krytem světla je propracovaný vnitřek a kryt se odstraní,
#               0 = kryt zůstane a vnitřek dokreslí hra
#   pryc        kvádry, ze kterých zmizí celé díly (zbytky značek)
#   pletivo     kvádry s jemným pletivem mřížky, které nahradí plná deska z `vypln`
#   tridy       kvádry s opravou třídy povrchu a nejmenším |x|, týká se obou stran
#   rovne       kvádry na zádi, ve kterých se prolis laku srovná do roviny
#   vypln       chybějící plocha: třída, pohled a mnohoúhelník v jeho rovině
#   okna        boční okna navíc (z, y), `zadni_okna` totéž na zadních dveřích (x, y)
#   korba       ložná plocha místo zadní části střechy: konec kabiny, horní hrana a dno
OKRAJ_OKNA = [(SKLO, bok, [(.162, 1.35), (.02, 1.37), (.0, 1.26), (.02, 1.14), (.098, 1.14)]) for bok in ('vpravo', 'vlevo')]
# Čočka a vnitřní reflektor, které měl model jen v textuře.
COCKY = [((-.7, .662, -2.4, .7, .736, -1.6), (PLAST,), BILE, .626), ((-.594, .668, -2.4, .594, .728, -1.6), (PLAST,), BILE, .518)]
VOZY = {
    'male_a': dict(zdroj='fabia2', kryt=(1, 1), pletivo=[(-.29, .3, -2.1, .29, .43, -1.7)],
                   vypln=[(PLAST, 'vpredu', [(-.268, .39), (-.25, .422), (.25, .422), (.268, .39), (.25, .322), (-.25, .322)])]),
    'male_b': dict(zdroj='punto', kryt=(0, 0), vypln=[(SKLO, 'shora', [(-.33, .04), (.33, .04), (.33, .42), (-.33, .42)])], tridy=[
        ((-1, .62, 1.2, 1, 1.5, 2), (BILE, PLAST), CERV, .5),
        ((-1, .2, 1.3, 1, .56, 2), (LAK,), PLAST, 0)]),
    'male_c': dict(zdroj='felicia', kryt=(0, 0)),
    'sedan_b': dict(zdroj='octavia2', kryt=(1, 1), vypln=[
        *((SKLO, bok, [(.158, 1.342), (.062, .964), (-.9, .922), (-.7, 1.056), (-.48, 1.21), (-.38, 1.256), (-.08, 1.331)])
          for bok in ('vpravo', 'vlevo')),
        (LAK, 'vzadu', [(-.25, .75), (.25, .75), (.25, .88), (-.25, .88)]),
        (PLAST, 'vpredu', [(-.304, .3), (-.29, .42), (.29, .42), (.304, .3), (.28, .274), (-.28, .274)])],
        pletivo=[(-.32, .26, -2.3, .32, .43, -2.1)]),
    'sedan_c': dict(zdroj='logan15', kryt=(0, 0)),
    # Předním oknům chybí u sloupku každý druhý trojúhelník.
    'sedan_a': dict(zdroj='octavia', kryt=(1, 1), vypln=OKRAJ_OKNA, tridy=COCKY),
    'kombi_b': dict(zdroj='octavia_combi', kryt=(1, 1), vypln=OKRAJ_OKNA, tridy=COCKY),
    'kombi_a': dict(zdroj='passat16', kryt=(1, 0), zadni_kolo=1.285, pryc=[(-.08, .7, 2.2, .08, .87, 2.4)]),
    'suv_a': dict(zdroj='kamiq', kryt=(1, 1), tridy=[((-1, 1, .6, 1, 1.5, 2.1), (CHROM,), LAK, .55)]),
    'suv_b': dict(zdroj='tucson', kryt=(1, 1)),
    'suv_c': dict(zdroj='cx5', kryt=(0, 0)),
    'suv_d': dict(zdroj='tiguan', kryt=(1, 0), pletivo=[(-.72, .19, -2.4, .72, .55, -1.75)], vypln=[
        (PLAST, 'vpredu', [(-.67, .285), (-.45, .535), (.45, .535), (.67, .285), (.38, .33), (-.38, .33)]),
        (PLAST, 'vpredu', [(-.42, .2), (-.3, .29), (.3, .29), (.42, .2)])]),
    'terenni_a': dict(zdroj='duster', kryt=(1, 0)),
    'mpv_a': dict(zdroj='picasso', kryt=(1, 1), pryc=[(-.12, .86, -2.1, .12, 1.02, -1.85), (-.12, 1.02, 1.85, .12, 1.14, 2)]),
    'kupe_a': dict(zdroj='bmw1', kryt=(1, 1), pryc=[(-.35, .28, -2.2, .35, .52, -1.9)]),
    'fastback_a': dict(zdroj='mazda3', kryt=(0, 0), pletivo=[(-.43, .24, -2.3, .43, .37, -2.1)], vypln=[
        (PLAST, 'vpredu', [(-.403, .3), (-.31, .345), (.31, .345), (.403, .3), (.3, .275), (-.3, .275)])]),
    'dodavka_a': dict(zdroj='ducato', kryt=(1, 1), zrcatka=PLAST),
    'minibus_a': dict(zdroj='ducato', kryt=(1, 1), zrcatka=PLAST, okna=[
        [(-.36, 1.42), (.40, 1.42), (.40, 1.93), (-.36, 1.93)], [(.52, 1.42), (1.26, 1.42), (1.26, 1.93), (.52, 1.93)],
        [(1.38, 1.42), (2.12, 1.42), (2.12, 1.93), (1.38, 1.93)]],
        zadni_okna=[(.09, 1.42), (.74, 1.42), (.72, 1.93), (.09, 1.93)]),
    'pickup_a': dict(zdroj='duster', kryt=(1, 0), korba=(1.08, 1.06, .74)),
    'dodavka_b': dict(zdroj='sprinter', kryt=(1, 1), zrcatka=PLAST, pryc=[(-.15, .7, -3, .15, 1.05, -2.8)],
                      rovne=[(.09, .94, 2.3, .26, 1.11, 3)], tridy=[
                          ((-1.1, .68, 2.3, 1.1, 1.32, 2.9), (BILE, PLAST, CHROM), CERV, .75),
                          ((-1.2, 1.15, .4, 1.2, 1.5, 2.7), (BILE, CHROM), PLAST, .7)]),
}


# ---------------------------------------------------------------------------
# Síť a její pohledy

def soucasti(p, znak=None, mrizka=2000):
    """Číslo souvislého dílu pro každý trojúhelník. Svařují se jen vrcholy se stejným znakem."""
    q = np.round(p.reshape(-1, 3) * mrizka).astype(np.int64)
    if znak is not None:
        q = np.c_[q, np.repeat(znak, 3)]
    _, i = np.unique(q, axis=0, return_inverse=True)
    i = i.reshape(-1, 3)
    n = i.max() + 1
    m = coo_matrix((np.ones(len(i) * 2, np.int8), (np.r_[i[:, 0], i[:, 1]], np.r_[i[:, 1], i[:, 2]])), (n, n))
    return np.unique(connected_components(m, directed=False)[1][i[:, 0]], return_inverse=True)[1]


def meze_dilu(p, k):
    n = k.max() + 1
    lo, hi = np.full((n, 3), 9.), np.full((n, 3), -9.)
    np.minimum.at(lo, k, p.min(1))
    np.maximum.at(hi, k, p.max(1))
    return lo, hi


class Vuz:
    """Trojúhelníky auta: polohy p, normály n, zastínění a (vše po rozích) a třída t."""

    def __init__(self, p, n, a, t):
        self.p, self.n, self.a, self.t = p, n, a, t

    def vyber(self, o):
        return Vuz(self.p[o], self.n[o], self.a[o], self.t[o])

    def necht(self, o):
        self.p, self.n, self.a, self.t = self.p[o], self.n[o], self.a[o], self.t[o]

    def pridej(self, p, t, n=None, a=.8):
        p = np.asarray(p, np.float32)
        if n is None:
            n = np.repeat(normala(p)[0][:, None], 3, 1)
        self.p = np.concatenate([self.p, p])
        self.n = np.concatenate([self.n, np.asarray(n, np.float32)])
        self.a = np.concatenate([self.a, np.broadcast_to(np.float32(a), (len(p), 3))])
        self.t = np.r_[self.t, np.broadcast_to(t, len(p))]

    @property
    def stred(self):
        return self.p.mean(1)


def v_kvadru(x, b):
    return ((x > b[:3]) & (x < b[3:])).all(-1)


# ---------------------------------------------------------------------------
# Čištění zdrojového modelu

def nacti(slozka, jm):
    d = np.load(slozka / f"{VOZY[jm]['zdroj']}.npz")
    z = np.float32([1, 1, -1])
    p, n = d['p'].astype(np.float32) * z, d['n'].astype(np.float32) * z
    delka = np.linalg.norm(n, axis=-1, keepdims=True)
    n = np.where(delka > .5, n / np.maximum(delka, 1e-6), np.repeat(normala(p)[0][:, None], 3, 1))
    return Vuz(p, n, d['a'].astype(np.float32), d['t'].astype(int)), osy_kol(jm, d['kola'] * np.float32([1, 1, -1, 1, 1]))


def osy_kol(jm, kola):
    """Čtyři kola: x, y, z, poloměr, šířka. Chybějící doplní zrcadlo, rozbitá zadní přední pár."""
    kola = [k for k in kola if .24 < k[3] < .48 and abs(k[0]) > .45]
    if 'zadni_kolo' in VOZY[jm]:
        kola = [k for k in kola if k[2] < 0]
        kola += [[k[0], k[1], VOZY[jm]['zadni_kolo'], k[3], k[4]] for k in kola]
    ven = []
    for t in (-1, 1):
        osa = np.array([k for k in kola if np.sign(k[2]) == t])
        r = np.median(osa[:, 3])
        for s in (-1, 1):
            ven.append([s * np.abs(osa[:, 0]).mean(), r, np.median(osa[:, 2]), r, np.median(osa[:, 4])])
    return np.array(ven)


def odznak(body, kam):
    """Hladký ovál místo značky výrobce. `body` jsou vrcholy odstraněné značky, `kam` směr ven."""
    s = (body.min(0) + body.max(0)) / 2 * [0, 1, 1]
    _, _, os = np.linalg.svd(body - body.mean(0), full_matrices=False)
    k = os[2] * np.sign(os[2] @ kam)
    if k @ kam < .3:
        k = np.float32(kam)
    x = np.cross([0, 1, 0], k)
    x /= np.linalg.norm(x)
    y = np.cross(k, x)
    rx, ry = (np.clip(.5 * np.ptp(body @ o), .03, .065) for o in (x, y))
    s = s + k * (np.max((body - s) @ k) + .001)
    f = np.arange(12) * np.pi / 6
    smer = np.cos(f)[:, None] * x * rx + np.sin(f)[:, None] * y * ry
    p, n = [], []
    for i in range(12):
        a, b = smer[i], smer[(i + 1) % 12]
        p.append([s + k * .007, s + a, s + b])
        n.append([k, k + a / rx * .5, k + b / rx * .5])
    n = np.array(n)
    return np.array(p), n / np.linalg.norm(n, axis=-1, keepdims=True)


def bez_kol(v, kola):
    """Kola i s brzdami a vnitřek podběhu pryč, lem blatníku zůstane."""
    c = v.stred
    o = v.t != GUMA
    bok = np.percentile(np.abs(c[v.t == LAK, 0]), 97)
    hloubka = np.abs(v.p[..., 0]).min(1)
    blatnik = (v.t == LAK) & (np.abs(normala(v.p)[0][:, 0]) > .55) & (np.abs(c[:, 0]) > bok - .27)
    for x, y, z, r, w in kola:
        d = np.hypot(c[:, 1] - y, c[:, 2] - z)
        sirka = np.abs(c[:, 0] - x) < w / 2 + .12
        o &= ~(np.isin(v.t, (DISK, CHROM)) & (d < r * 1.13) & sirka)
        o &= ~((v.t != SKLO) & (d < r * .97) & sirka)
        o &= ~((d < r * 1.3) & (hloubka < bok - .1) & (c[:, 0] * x > 0) & (c[:, 1] < y + r * 1.25)) | (blatnik & (d > r * 1.02))
        # Plastová výplň sahá i nad kolo, z jejích zbytků by v podběhu trčely zuby.
        o &= ~((v.t == PLAST) & (d < r * 1.6) & (hloubka < bok - .2) & (c[:, 0] * x > 0) & (c[:, 1] > y))
    v.necht(o)
    # Zbylé samostatné díly v podběhu (kotouče, třmeny, vložky). Kousky lemu na líci zůstanou.
    k = soucasti(v.p)
    lo, hi = meze_dilu(v.p, k)
    pryc = np.zeros(len(lo), bool)
    for x, y, z, r, w in kola:
        m = np.float64([r * 1.3, r * 1.3])
        pryc |= ((lo[:, 1:] > [y - m[0], z - m[1]]) & (hi[:, 1:] < [y + m[0], z + m[1]])).all(1) \
            & (np.sign(lo[:, 0] + hi[:, 0]) == np.sign(x)) & (np.abs(lo[:, 0] + hi[:, 0]) / 2 > .4) \
            & (np.minimum(np.abs(lo[:, 0]), np.abs(hi[:, 0])) < bok - .06)
    v.necht(~pryc[k])


def puvodni_tabulky(v):
    """Destičky 52 × 11 cm na přídi a zádi: které trojúhelníky to jsou a kde mají střed."""
    z0, z1 = v.p[..., 2].min(), v.p[..., 2].max()
    maska, stredy = np.zeros(len(v.p), bool), {}
    for znak in (None, v.t):
        k = soucasti(v.p, znak)
        lo, hi = meze_dilu(v.p, k)
        r, s = hi - lo, (lo + hi) / 2
        o = (np.abs(r[:, 0] - .52) < .07) & (np.abs(r[:, 1] - .107) < .024) & (r[:, 2] < .07) & (np.abs(s[:, 0]) < .5)
        for c in np.flatnonzero(o & ((s[:, 2] < z0 + .35) | (s[:, 2] > z1 - .35))):
            maska |= k == c
            stredy['vzadu' if s[c, 2] > 0 else 'vpredu'] = [round(float(x), 3) for x in s[c, :2] * [abs(s[c, 0]) > .05, 1]]
    return maska, stredy


def ocisti(jm, v, kola, vypis):
    n = VOZY[jm]
    # Tabulku kreslí hra podle země. Původní destička jí jen uvolní místo.
    maska, desticky = puvodni_tabulky(v)
    v.necht(~maska)
    # Interiér není přes tmavé sklo potřeba, siluetu sedadel kreslí hra.
    v.necht((v.t != INT) & (v.t != SPZ))
    bez_kol(v, kola)
    lak = v.p[v.t == LAK].reshape(-1, 3)
    z0, z1 = np.percentile(lak[:, 2], (.1, 99.9))
    bok = np.percentile(np.abs(lak[(np.abs(lak[:, 2]) < .6) & (lak[:, 1] < .75), 0]), 99)

    k = soucasti(v.p, v.t, 3000)
    lo, hi = meze_dilu(v.p, k)
    s, r = (lo + hi) / 2, hi - lo
    trida = np.zeros(len(lo), int)
    trida[k] = v.t
    # Střecha je nejvyšší velký díl kolem osy auta, ať už je z plechu, nebo ze skla.
    velke = (r[:, 0] > .6) & (r[:, 2] > .5)
    rohy = v.p[velke[k]].reshape(-1, 3)
    strecha = np.percentile(rohy[np.abs(rohy[:, 0]) < .35, 1], 99.9)

    pryc = np.zeros(len(lo), bool)
    # Anténa a otevřené střešní okno nad obrysem.
    pryc |= (hi[:, 1] > strecha + .035) & (np.abs(s[:, 0]) < .45) & ~velke & (trida != LAK)

    # Značka uprostřed přídě a zádi, nápisy na zádi, v masce a na blatnících.
    kov = np.isin(trida, (CHROM, DISK, PLAST, BILE))
    uzke = (np.abs(s[:, 0]) < .05) & (r[:, 0] > .02) & (r[:, 0] < .22) & (r[:, 1] < .2) & (r[:, 2] < .18)
    predni = uzke & (s[:, 2] < z0 + .42) & (s[:, 1] > .45) & (s[:, 1] < 1.02)
    zadni = uzke & (s[:, 2] > z1 - .5) & (s[:, 1] > .5) & (s[:, 1] < .7 * strecha)
    # Kolem hlavního dílu značky se berou jen kousky, které leží na něm.
    for maska in (predni, zadni):
        kotvy = np.flatnonzero(maska & (r[:, 0] > .05))
        if len(kotvy):
            h = kotvy[np.argmax(np.bincount(k, minlength=len(lo))[kotvy])]
            maska &= (lo > lo[h] - .03).all(1) & (hi < hi[h] + .03).all(1)
        else:
            maska[:] = False
    drobne = r.max(1) < .13
    napis = drobne & kov & (s[:, 2] > z1 - .5) & (s[:, 1] > .55) & (np.abs(s[:, 0]) < .62)
    napis |= drobne & np.isin(trida, (CHROM, CERV, BILE)) & (s[:, 2] < z0 + .25) & (np.abs(s[:, 0]) < .42) & (s[:, 1] > .45)
    stitek = drobne & kov & (np.abs(s[:, 0]) > .7) & (np.abs(s[:, 2]) < 1.5) & (s[:, 1] < .95)
    for b in n.get('pryc', ()):
        vnitrni = (lo > b[:3]).all(1) & (hi < b[3:]).all(1)
        stredni = vnitrni & (np.abs(s[:, 0]) < .05) & (s[:, 1] > .5)
        predni |= stredni & (s[:, 2] < 0)
        zadni |= stredni & (s[:, 2] > 0)
        pryc |= vnitrni
    # Laku u značky zůstane zapečený stín, nahradí ho hodnota z okolí.
    znaceni = (predni | zadni | napis | stitek)[k]
    if znaceni.any():
        strom = cKDTree(v.p[znaceni].reshape(-1, 3))
        o = np.flatnonzero((v.t == LAK) | (v.t == PLAST))
        rohy = v.p[o].reshape(-1, 3)
        blizko = strom.query(rohy, distance_upper_bound=.09)[0] < .09
        svetle = cKDTree(rohy[~blizko])
        a = v.a[o].ravel()
        _, i = svetle.query(rohy[blizko], k=24)
        a[blizko] = np.maximum(a[blizko], np.percentile(a[~blizko][i], 70, axis=1))
        v.a[o] = a.reshape(-1, 3)
    odznaky = []
    for maska, kam in ((predni, [0, 0, -1]), (zadni, [0, 0, 1])):
        body = v.p[maska[k]].reshape(-1, 3)
        # Korba pick-upu má na zádi jen nízké čelo, značka by trčela nad ním.
        if len(body) and np.ptp(body[:, 0]) > .05 and not ('korba' in n and kam[2] > 0):
            odznaky.append([np.round(x, 4).tolist() for x in odznak(body, kam)])
    vypis(f'  odstraněno: značky {int((predni | zadni).sum())}, nápisy {int((napis | stitek).sum())}, jiné {int(pryc.sum())}')
    v.necht(~(pryc | predni | zadni | napis | stitek)[k])

    # Kryty světel: pryč, nebo na čiré sklo s kresleným vnitřkem; vzadu na červené sklo.
    q = np.flatnonzero(np.isin(v.t, (SKLO, TSKLO)))
    k = soucasti(v.p[q])
    lo, hi = meze_dilu(v.p[q], k)
    nech = np.ones(len(v.p), bool)
    for c in range(len(lo)):
        i = q[k == c]
        if abs(lo[c, 0] + hi[c, 0]) / 2 > bok + .015 and hi[c, 2] < 0:
            v.t[i] = CHROM   # sklo zpětného zrcátka
        elif hi[c, 1] < min(.8 * strecha, 1.42) and hi[c, 2] < z0 + 1.1:
            if n['kryt'][0]:
                nech[i] = False
            else:
                v.t[i] = CIRE
        elif hi[c, 1] < min(.8 * strecha, 1.45) and lo[c, 2] > z1 - .8:
            if n['kryt'][1]:
                nech[i] = False
            else:
                v.t[i] = CERV
        else:
            v.t[i] = SKLO
    v.necht(nech)

    # Pletivo masky z desetitisíců trojúhelníků nahradí tmavá deska z položky vypln.
    for b in n.get('pletivo', ()):
        v.necht(~(v_kvadru(v.stred, np.array(b)) & (v.t == PLAST)))
    c = v.stred
    for b, z_tridy, na, okraj in n.get('tridy', ()):
        v.t[v_kvadru(c, np.array(b)) & np.isin(v.t, z_tridy) & (np.abs(c[:, 0]) > okraj)] = na
    for b in n.get('rovne', ()):
        # Rovina dveří prochází nejvíc vystouplými body, prolis leží pod ní.
        dovnitr = (v.t == LAK)[:, None] & v_kvadru(v.p, np.array(b))
        body = v.p[dovnitr].astype(float)
        u, o = np.c_[body[:, :2], np.ones(len(body))], np.ones(len(body), bool)
        for _ in range(8):
            k = np.linalg.lstsq(u[o], body[o, 2], rcond=None)[0]
            o = body[:, 2] > u @ k - .0005
        v.p[dovnitr, 2] = u @ k
        v.n[dovnitr] = np.float32([-k[0], -k[1], 1]) / np.linalg.norm([k[0], k[1], 1])
        v.a[dovnitr] = np.percentile(v.a[dovnitr], 90)
    bile = v.t == BILE
    if not n['kryt'][0]:
        v.t[bile & (c[:, 2] < z0 + .8) & (c[:, 1] > .5)] = CIRE
    boky = bile & (c[:, 2] > z0 + .8) & (c[:, 2] < z1 - .8)
    v.t[boky] = np.where(c[boky, 1] > .85, PLAST, np.where(c[boky, 2] < -.5, ORAN, CHROM))    # směrovka na blatníku, klika
    # Krytky zrcátek v barvě vozu.
    kolmo = normala(v.p)[0]
    zrc = (np.abs(c[:, 0]) > bok - .03) & (c[:, 1] > .75) & (c[:, 1] < strecha - .15) & (c[:, 2] < 0) & (c[:, 2] > z0 + .9)
    v.t[zrc & np.isin(v.t, (CHROM, BILE, DISK, PLAST, ORAN)) & (kolmo[:, 2] < .4) & (c[:, 1] > .82)] = n.get('zrcatka', LAK)
    for trida, pohled, obrys in n.get('vypln', ()):
        zaskli(v, trida, pohled, obrys)
    return dict(z0=float(z0), z1=float(z1), strecha=float(strecha), bok=float(bok), odznaky=odznaky, tabulky=desticky)


POHLEDY = {
    'vpravo': ((0, 0, -1), (0, 1, 0), (1, 0, 0)), 'vlevo': ((0, 0, 1), (0, 1, 0), (-1, 0, 0)),
    'shora': ((1, 0, 0), (0, 0, -1), (0, 1, 0)), 'vzadu': ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
    'vpredu': ((-1, 0, 0), (0, 1, 0), (0, 0, -1))}


def zaskli(v, trida, pohled, obrys):
    """Doplní chybějící plochu. Její prohnutí se dopočítá podle okraje otvoru."""
    e1, e2, d = (np.array(x, float) for x in POHLEDY[pohled])
    # Obrys je v souřadnicích auta (z, y), (x, z) nebo (x, y).
    osy = {'vpravo': (2, 1), 'vlevo': (2, 1), 'shora': (0, 2), 'vzadu': (0, 1), 'vpredu': (0, 1)}[pohled]
    b = np.zeros((len(obrys), 3))
    b[:, osy[0]], b[:, osy[1]] = np.array(obrys).T
    q = np.c_[b @ e1, b @ e2]
    z, _, kam = obraz(v.p.astype(float), e1, e2, d, .004)
    t = np.linspace(0, 1, 13)[:-1, None]
    kraj = np.concatenate([a + (c - a) * t for a, c in zip(q, np.roll(q, -1, 0))])
    ven = kraj + (kraj - q.mean(0)) / np.linalg.norm(kraj - q.mean(0), axis=1, keepdims=True) * .022
    m = np.round(kam(ven[:, :1] * e1 + ven[:, 1:] * e2)).astype(int)
    h = z[np.clip(m[:, 1], 0, z.shape[0] - 1), np.clip(m[:, 0], 0, z.shape[1] - 1)]
    ok = h > np.median(h) - .16
    clen = lambda u: np.c_[np.ones(len(u)), u, u * u, u[:, 0] * u[:, 1]]   # noqa: E731
    k = np.linalg.lstsq(clen(ven[ok]), h[ok], rcond=None)[0]
    from scipy.spatial import Delaunay
    g = np.stack(np.meshgrid(np.arange(q[:, 0].min(), q[:, 0].max(), .09), np.arange(q[:, 1].min(), q[:, 1].max(), .09)), -1).reshape(-1, 2)
    obal = q.astype(np.float32)
    uvnitr = np.array([cv2.pointPolygonTest(obal, (float(x), float(y)), True) for x, y in g]) > .03
    u = np.r_[kraj[::3], g[uvnitr]]
    f = Delaunay(u).simplices
    f = f[[cv2.pointPolygonTest(obal, (float(x), float(y)), False) > 0 for x, y in u[f].mean(1)]]
    body = u[:, :1] * e1 + u[:, 1:] * e2 + (clen(u) @ k - .006)[:, None] * d
    p = body[f]
    kolmo, _ = normala(p)
    p[kolmo @ d < 0] = p[kolmo @ d < 0][:, ::-1]
    kolmo, plocha = normala(p)
    vn = np.zeros_like(body)
    i = np.where((kolmo @ d < 0)[:, None], f[:, ::-1], f)
    for r in range(3):
        np.add.at(vn, i[:, r], kolmo * plocha[:, None])
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    # Rohy se po obrácení hledají znovu podle polohy.
    n = vn[cKDTree(body).query(p.reshape(-1, 3))[1]].reshape(-1, 3, 3)
    v.pridej(p, trida, n, .85)


def rozrizni(v, osa, kde):
    """Rozdělí trojúhelníky, které protíná rovina kolmá na osu."""
    d = v.p[..., osa] - kde
    d[np.abs(d) < 1e-5] = 0
    pres = (d.min(1) < 0) & (d.max(1) > 0)
    ven = [[], [], [], []]
    for p, no, a, t, e in zip(v.p[pres], v.n[pres], v.a[pres], v.t[pres], d[pres]):
        for strana in (1, -1):
            b = []
            for i in range(3):
                j = (i + 1) % 3
                if e[i] * strana >= 0:
                    b.append((p[i], no[i], a[i]))
                if e[i] * e[j] < 0:
                    u = e[i] / (e[i] - e[j])
                    b.append((p[i] + (p[j] - p[i]) * u, no[i] + (no[j] - no[i]) * u, a[i] + (a[j] - a[i]) * u))
            for i in range(1, len(b) - 1):
                for k in range(3):
                    ven[k].append([b[0][k], b[i][k], b[i + 1][k]])
                ven[3].append(t)
    v.necht(~pres)
    if ven[3]:
        v.pridej(np.array(ven[0]), np.array(ven[3]), np.array(ven[1]), np.array(ven[2]))


def ctyruhelniky(a, b):
    """Pás trojúhelníků mezi dvěma stejně dlouhými čarami bodů."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    return np.concatenate([np.stack([a[:-1], b[:-1], b[1:]], 1), np.stack([a[:-1], b[1:], a[1:]], 1)])


def otoc_k(p, smer):
    o = (normala(p)[0] * np.asarray(smer, float)).sum(-1) < 0
    p[o] = p[o][:, ::-1]
    return p


def hloubka(v, pohled, body, bunka=.004):
    """Vzdálenost povrchu ve směru pohledu pro body v prostoru."""
    e1, e2, d = (np.array(x, float) for x in POHLEDY[pohled])
    z, _, kam = obraz(v.p.astype(float), e1, e2, d, bunka)
    q = np.floor(kam(np.asarray(body, float))).astype(int)
    return z[np.clip(q[:, 1], 0, z.shape[0] - 1), np.clip(q[:, 0], 0, z.shape[1] - 1)]


def korba(v, m, kabina, hrana, dno):
    """Z uzavřené karoserie udělá valník s dvojitou kabinou: za kabinou zmizí vše nad hranou korby
    a přibude zadní stěna kabiny s oknem, vnitřek korby a lemy."""
    stena = .055
    # Boky a záď se změří ještě na celé karoserii.
    zz = np.linspace(kabina, m['z1'], 40)
    bok = hloubka(v, 'vpravo', [(0, hrana - .03, z) for z in zz])
    zz = np.linspace(kabina, zz[bok > .5 * bok.max()][-1] - .02, 14)
    bok = np.minimum.accumulate(hloubka(v, 'vpravo', [(0, hrana - .03, z) for z in zz]))
    xx = np.linspace(-1, 1, 13) * (bok[-1] - .02)
    zad = hloubka(v, 'vzadu', [(x, hrana - .03, 0) for x in xx])
    zad = np.where(zad < zad.max() - .4, zad.max() - .4, zad)
    sir = np.linspace(-.985, .985, 27) * bok[0]
    vrch = np.maximum(hloubka(v, 'shora', [(x, 0, kabina - .012) for x in sir]), hrana)
    assert min(bok.min(), vrch.min()) > .4 and zad.min() > 1, 'korba nenašla povrch karoserie'
    rozrizni(v, 2, kabina)
    rozrizni(v, 1, hrana)
    c = v.stred
    v.necht(~((c[:, 2] > kabina) & (c[:, 1] > hrana)))
    # Stěna kabiny a okno v ní.
    v.pridej(otoc_k(ctyruhelniky(np.c_[sir, np.full(27, dno), np.full(27, kabina)], np.c_[sir, vrch - .004, np.full(27, kabina)]), (0, 0, 1)), LAK)
    for trida, w, d_, h, k in ((PLAST, .60, hrana + .035, m['strecha'] - .115, .004), (SKLO, .575, hrana + .055, m['strecha'] - .135, .008)):
        v.pridej(otoc_k(ctyruhelniky([(-w, d_, kabina + k), (w, d_, kabina + k)], [(-w * .9, h, kabina + k), (w * .9, h, kabina + k)]), (0, 0, 1)), trida)
    # Vnitřek a horní lem.
    for s in (-1, 1):
        ven = np.c_[s * bok, np.full(14, hrana), zz]
        dovnitr = ven - [s * stena, 0, 0]
        v.pridej(otoc_k(ctyruhelniky(ven + [0, .004, 0], dovnitr + [0, .004, 0]), (0, 1, 0)), PLAST)
        v.pridej(otoc_k(ctyruhelniky(dovnitr, dovnitr * [1, 0, 1] + [0, dno, 0]), (-s, 0, 0)), PLAST, a=.55)
    ven = np.c_[xx, np.full(13, hrana), zad]
    dovnitr = ven - [0, 0, stena]
    v.pridej(otoc_k(ctyruhelniky(ven + [0, .004, 0], dovnitr + [0, .004, 0]), (0, 1, 0)), PLAST)
    v.pridej(otoc_k(ctyruhelniky(dovnitr, dovnitr * [1, 0, 1] + [0, dno, 0]), (0, 0, -1)), PLAST, a=.55)
    v.pridej(otoc_k(ctyruhelniky(np.c_[-bok, np.full(14, dno), zz], np.c_[bok, np.full(14, dno), zz]), (0, 1, 0)), PLAST, a=.45)


def pridej_okna(v, bocni, zadni=()):
    """Okna navíc: černý rám a v něm sklo, obojí kopíruje bok nebo záď karoserie."""
    strany = [('vpravo', 2, 0, 1, o) for o in bocni] + [('vlevo', 2, 0, -1, o) for o in bocni]
    strany += [('vzadu', 0, 2, 1, [(s * x, y) for x, y in zadni]) for s in (-1, 1) if zadni]
    for pohled, podel, ven, s, obrys in strany:
        (a0, y0), (a1, y1) = np.min(obrys, 0), np.max(obrys, 0)
        kam = np.eye(3)[ven] * s
        i, j = (np.array([p, p + .03, (p + q) / 2, q - .03, q]) for p, q in ((y0, y1), (a0, a1)))
        g = np.zeros((5, 5, 3))
        g[..., podel], g[..., 1] = j, i[:, None]
        # Prohnutí karoserie bez prolisů: hladká plocha druhého stupně.
        b = g.reshape(-1, 3)
        x = hloubka(v, pohled, b)
        assert x.min() > .4, 'okno přesahuje obrys karoserie'
        u = np.c_[np.ones(25), b[:, podel], b[:, 1], b[:, 1] ** 2]
        g[..., ven] = s * (np.maximum(u @ np.linalg.lstsq(u, x, rcond=None)[0], x).reshape(5, 5) + .008)
        for y in range(4):
            for z in range(4):
                sklo = 0 < y < 3 and 0 < z < 3
                v.pridej(otoc_k(ctyruhelniky(g[y, z:z + 2], g[y + 1, z:z + 2]), kam), SKLO if sklo else PLAST, a=.95)


def za_sklem(v):
    """Trojúhelníky, které aspoň rohem mizí těsně za bočním, předním nebo zadním sklem."""
    body = np.concatenate([v.p, v.p.mean(1, keepdims=True)], 1).astype(float)
    ven = np.zeros(len(v.p), bool)
    for pohled in ('vpravo', 'vlevo', 'vpredu', 'vzadu'):
        sklo = hloubka(v.vyber(v.t == SKLO), pohled, body.reshape(-1, 3)).reshape(-1, 4)
        r = body @ np.array(POHLEDY[pohled][2], float) - sklo
        ven |= ((r < -.002) & (r > -.05)).any(1)
    return ven


def diry(v, nech, sporne, bunka=.004, sirka=4):
    """Vrátí sporné trojúhelníky, po kterých by v karoserii zbyla díra širší než centimetr a půl."""
    p = v.p.astype(float)
    nech = nech.copy()
    for pohled in POHLEDY:
        e1, e2, d = (np.array(x, float) for x in POHLEDY[pohled])
        z, i, kam = obraz(p, e1, e2, d, bunka)
        zbytek, _, kam2 = obraz(p[nech], e1, e2, d, bunka)
        x, y = np.round(kam2(np.zeros((1, 3))) - kam(np.zeros((1, 3)))).astype(int)[0]
        pod = np.full(z.shape, -99.)
        h, w = zbytek.shape
        pod[max(-y, 0):h - y, max(-x, 0):w - x] = zbytek[max(y, 0):y + z.shape[0], max(x, 0):x + z.shape[1]]
        dira = (i >= 0) & sporne[i] & ~nech[i] & (pod < z - .015)
        siroka = cv2.morphologyEx(dira.astype(np.uint8), cv2.MORPH_OPEN, np.ones((sirka, sirka), np.uint8))
        dira &= cv2.dilate(siroka, np.ones((3, 3), np.uint8)) > 0
        nech |= np.bincount(i[dira], minlength=len(nech)) > 12
    return nech


def srovnej_lic(v):
    """Zahodí, co zvenku není vidět, a obrátí plochy, které jsou vidět jen rubem."""
    lic, rub, podil = videt(v.p)
    o = rub > lic
    v.p[o], v.n[o], v.a[o] = v.p[o][:, ::-1], v.n[o][:, ::-1], v.a[o][:, ::-1]
    kolmo = normala(v.p)[0]
    v.n = np.where((v.n * kolmo[:, None]).sum(-1, keepdims=True) < 0, -v.n, v.n)
    # Podlahu nahradí tmavé jádro.
    c = v.stred
    # Přehnuté okraje plechů uvnitř spár jsou vidět jen úzkou škvírou a zbytečně by braly trojúhelníky.
    mez = np.where(v.t == LAK, .22, np.where(v.t == PLAST, .14, .05))
    # Boky sloupků zahnuté za sklo by po zjednodušení trčely do okna jako zoubky. Sklo pokračuje pod sloupkem.
    lem = (v.t == PLAST) & (podil < .5) & za_sklem(v)
    podlaha = (np.abs(kolmo[:, 1]) > .9) & (c[:, 1] < .34) & ((kolmo[:, 1] < 0) | (np.abs(c[:, 0]) < .7))
    nech = (lic + rub > 1) & (podil > mez) & ~lem & ~podlaha
    # Velký plech zpola schovaný pod lištou nebo spoilerem je vidět jen zčásti, chybět ale nesmí.
    v.necht(diry(v, nech, (lic + rub > 1) & ~podlaha))
    return int(o.sum())


def priprav(slozka, jm, vypis=print):
    v, kola = nacti(slozka, jm)
    o = len(v.p)
    m = ocisti(jm, v, kola, vypis)
    if 'korba' in VOZY[jm]:
        korba(v, m, *VOZY[jm]['korba'])
    r = srovnej_lic(v)
    if 'okna' in VOZY[jm]:
        pridej_okna(v, VOZY[jm]['okna'], VOZY[jm]['zadni_okna'])
    vypis(f'  {jm}: {o} → {len(v.p)} viditelných trojúhelníků, obráceno {r}')
    return v, kola, m


# ---------------------------------------------------------------------------
# Sešití plechů

def sesij(v, polomer, kola=7):
    """Spojí protilehlé okraje plechů přes úzkou spáru do jedné plochy.

    Samostatné dveře, kapota a blatníky mají každý svůj okraj, který zjednodušení drží, a na hladký
    plech pak nezbývají trojúhelníky. Spáry se nakreslí zvlášť."""
    p, no, ao = v.p.astype(float), v.n.astype(float), v.a.astype(float)
    q = np.round(p.reshape(-1, 3) * 5000).astype(np.int64)
    _, prvni, i = np.unique(q, axis=0, return_index=True, return_inverse=True)
    b, f = p.reshape(-1, 3)[prvni], i.reshape(-1, 3)

    def uklid():
        nonlocal f, no, ao
        o = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
        f, no, ao = f[o], no[o], ao[o]

    def okraje():
        """Hrany s jediným trojúhelníkem: konce, číslo trojúhelníku, roh a směr ven z plochy."""
        a, c = f.ravel(), np.roll(f, -1, 1).ravel()
        n = len(b)
        o = ~np.isin(a * n + c, c * n + a)
        r = np.flatnonzero(o)
        kolmo, _ = normala(b[f[r // 3]])
        ven = np.cross(b[c[r]] - b[a[r]], kolmo)
        ven /= np.maximum(np.linalg.norm(ven, axis=1, keepdims=True), 1e-12)
        return a[r], c[r], r // 3, r % 3, ven, kolmo
    uklid()
    for krok in range(kola):
        r0 = polomer * min(1, .45 + .2 * krok)
        a, c, t, roh, ven, kolmo = okraje()
        if not len(a):
            break
        # Vrchol s vrcholem, jen když si jsou navzájem nejblíž a okraje míří proti sobě.
        body = np.unique(np.r_[a, c])
        kam = np.full(len(b), -1)
        kam[body] = np.arange(len(body))
        vv, vk = np.zeros((len(body), 3)), np.zeros((len(body), 3))
        for x in (a, c):
            np.add.at(vv, kam[x], ven)
            np.add.at(vk, kam[x], kolmo)
        vv /= np.maximum(np.linalg.norm(vv, axis=1, keepdims=True), 1e-9)
        vk /= np.maximum(np.linalg.norm(vk, axis=1, keepdims=True), 1e-9)
        strom = cKDTree(b[body])
        d, j = strom.query(b[body], k=min(9, len(body)), distance_upper_bound=r0)
        nej = np.full(len(body), -1)
        for s in range(1, d.shape[1]):
            o = (nej < 0) & np.isfinite(d[:, s])
            k = np.flatnonzero(o)
            m = j[k, s]
            dobre = ((vv[k] * vv[m]).sum(1) < -.2) & ((vk[k] * vk[m]).sum(1) > .3) & (((b[body[m]] - b[body[k]]) * vv[k]).sum(1) > -.001)
            nej[k[dobre]] = m[dobre]
        k = np.flatnonzero(nej >= 0)
        k = k[(nej[nej[k]] == k) & (k < nej[k])]
        if len(k):
            m = nej[k]
            b[body[k]] = (b[body[k]] + b[body[m]]) / 2
            zmena = np.arange(len(b))
            zmena[body[m]] = body[k]
            f = zmena[f]
            uklid()
        # Vrchol naproti hraně: hrana se v tom místě rozdělí.
        a, c, t, roh, ven, kolmo = okraje()
        if not len(a):
            break
        body = np.unique(np.r_[a, c])
        delka = np.linalg.norm(b[c] - b[a], axis=1)
        kousky = np.maximum(np.ceil(delka / (r0 * .8)).astype(int), 1)
        e = np.repeat(np.arange(len(a)), kousky)
        u = (np.arange(len(e)) - np.repeat(np.cumsum(kousky) - kousky, kousky) + .5) / kousky[e]
        strom = cKDTree(b[a[e]] + (b[c[e]] - b[a[e]]) * u[:, None])
        kam = np.full(len(b), -1)
        kam[body] = np.arange(len(body))
        vv = np.zeros((len(body), 3))
        for x in (a, c):
            np.add.at(vv, kam[x], ven)
        vv /= np.maximum(np.linalg.norm(vv, axis=1, keepdims=True), 1e-9)
        d, j = strom.query(b[body], k=min(12, len(e)), distance_upper_bound=r0 * 1.2)
        volby = []
        for x, bod in enumerate(body):
            for s in range(d.shape[1]):
                if not np.isfinite(d[x, s]):
                    break
                h = e[j[x, s]]
                if bod in (a[h], c[h]) or ven[h] @ vv[x] > -.2:
                    continue
                w = b[c[h]] - b[a[h]]
                k = (b[bod] - b[a[h]]) @ w / max(w @ w, 1e-12)
                if not .04 < k < .96:
                    continue
                vzd = np.linalg.norm(b[a[h]] + w * k - b[bod])
                if vzd < r0:
                    volby.append((vzd, bod, h, k))
                    break
        volby.sort()
        pouzite, nf, nn, na = set(), [], [], []
        for vzd, bod, h, k in volby:
            if t[h] in pouzite:
                continue
            pouzite.add(t[h])
            i0, i1, i2 = roh[h], (roh[h] + 1) % 3, (roh[h] + 2) % 3
            tr, tn, ta = f[t[h]].copy(), no[t[h]].copy(), ao[t[h]].copy()
            if bod in tr:
                continue
            m = tn[i0] * (1 - k) + tn[i1] * k
            m /= max(np.linalg.norm(m), 1e-9)
            z = ta[i0] * (1 - k) + ta[i1] * k
            f[t[h]] = [tr[i0], bod, tr[i2]]
            no[t[h]], ao[t[h]] = np.stack([tn[i0], m, tn[i2]]), [ta[i0], z, ta[i2]]
            nf.append([bod, tr[i1], tr[i2]])
            nn.append([m, tn[i1], tn[i2]])
            na.append([z, ta[i1], ta[i2]])
        if nf:
            f, no, ao = np.concatenate([f, nf]), np.concatenate([no, nn]), np.concatenate([ao, na])
            uklid()
    return Vuz(b[f].astype(np.float32), no.astype(np.float32), ao.astype(np.float32), np.full(len(f), v.t[0]))


# ---------------------------------------------------------------------------
# Spáry mezi díly karoserie

def cary(maska):
    """Tenké čáry v masce jako lomené čáry v obrázku."""
    from skimage.morphology import skeletonize
    kostra = skeletonize(maska)
    body = {(int(x), int(y)) for y, x in zip(*np.nonzero(kostra))}
    okoli = [(1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)]

    def sousede(b):
        # Šikmý krok jen tam, kde ho nenahradí dva rovné, jinak by rohy tvořily falešná rozcestí.
        x, y = b
        r = []
        for i, j in okoli:
            q = (x + i, y + j)
            if q in body and not (i and j and ((x + i, y) in body or (x, y + j) in body)):
                r.append(q)
        return r
    stupen = {b: len(sousede(b)) for b in body}
    hotove, ven = set(), []

    def jdi(a, b):
        c = [a, b]
        while stupen[c[-1]] == 2:
            d = [q for q in sousede(c[-1]) if q != c[-2]]
            if not d or d[0] == a:
                break
            c.append(d[0])
        return c
    for a in body:
        if stupen[a] == 2 or not stupen[a]:
            continue
        for b in sousede(a):
            if (a, b) in hotove:
                continue
            c = jdi(a, b)
            hotove |= {(c[0], c[1]), (c[-1], c[-2])}
            ven.append(c)
    zname = {q for c in ven for q in c}
    for a in body - zname:     # uzavřené obrysy bez rozcestí (víčko nádrže)
        if a in zname or stupen[a] != 2:
            continue
        c = jdi(a, sousede(a)[0])
        zname |= set(c)
        ven.append(c + [a])
    return [np.array(c, float) for c in ven]


def spary(v, nizky, bunka=.0025):
    """Spáry dveří, kapoty a pátých dveří jako úzké proužky na povrchu zjednodušené karoserie.

    V původním modelu jsou to pár milimetrů široké rýhy, které zjednodušení smaže. Najdou se
    v pravoúhlých pohledech jako úzká místa pod okolním plechem."""
    cary_ = []
    for pohled, mez in (('vpravo', .62), ('vlevo', .62), ('shora', .80), ('vzadu', .62)):
        e1, e2, d = (np.array(x, float) for x in POHLEDY[pohled])
        z, i, kam = obraz(v.p.astype(float), e1, e2, d, bunka, 12)
        plech = np.where(i >= 0, v.t[i] == LAK, False)
        kolmo = normala(v.p)[0] @ d
        celni = np.where(i >= 0, kolmo[i] > mez, False)
        jadro = np.ones((11, 11), np.uint8)
        lak = (plech & celni).astype(np.uint8)
        uzavreny = cv2.morphologyEx(lak, cv2.MORPH_CLOSE, jadro)
        h = np.where(lak > 0, z, -99.).astype(np.float32)
        vrch = cv2.erode(cv2.dilate(h, jadro), jadro)
        m = (uzavreny > 0) & ((vrch - np.where(i >= 0, z, -99) > .0022) | (lak == 0))
        # Jen úzká místa a jen uvnitř plechu, ne na jeho okraji.
        m &= ~(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)) > 0)
        m &= cv2.blur(lak.astype(np.float32), (25, 25)) > .62
        k, popis, stat, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
        m = (stat[:, cv2.CC_STAT_AREA] > 30)[popis] & (popis > 0)
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0
        # Povrch, na který se proužky položí.
        lakovy = nizky.vyber((nizky.t == LAK) | (nizky.t == PLAST))
        z2, i2, kam2 = obraz(lakovy.p.astype(float), e1, e2, d, bunka, 12)
        posun = np.round(kam2(np.zeros((1, 3))) - kam(np.zeros((1, 3))), 6)[0]
        kn = np.where(i2[..., None] >= 0, lakovy.n.mean(1)[i2], 0)
        for c in cary(m):
            if np.linalg.norm(np.diff(c, axis=0), axis=1).sum() * bunka < .07:
                continue
            c = cv2.approxPolyDP(c.astype(np.float32)[:, None], 1.1, False)[:, 0].astype(float)
            # Dělení po 3 cm kvůli prohnutí, pak zase pryč, co leží na přímce.
            c = np.concatenate([a + (b - a) * np.linspace(0, 1, max(2, int(np.linalg.norm(b - a) * bunka / .03) + 1))[:, None][(0 if r == 0 else 1):]
                                for r, (a, b) in enumerate(zip(c, c[1:]))])
            q = np.round(c + posun).astype(int)
            uv = (q[:, 0] >= 0) & (q[:, 1] >= 0) & (q[:, 0] < z2.shape[1]) & (q[:, 1] < z2.shape[0])
            c, q = c[uv], q[uv]
            hl, nn = z2[q[:, 1], q[:, 0]], kn[q[:, 1], q[:, 0]]
            ok = hl > -50
            for a, b in useky(ok):
                if b - a < 3:
                    continue
                body = ((c[a:b] + .5 - kam(np.zeros((1, 3)))[0]) * bunka) @ np.stack([e1, e2]) + hl[a:b, None] * d
                no = nn[a:b] / np.maximum(np.linalg.norm(nn[a:b], axis=1, keepdims=True), 1e-9)
                if np.abs(np.diff(hl[a:b])).max() > .05:
                    continue
                cary_.append((body, no))
    ven_p, ven_n = [], []
    for body, no in dlouhe(cary_):
        j = lomena(body, .0011)
        body, no = body[j], no[j]
        t = np.gradient(body, axis=0)
        bok = np.cross(t, no)
        bok /= np.maximum(np.linalg.norm(bok, axis=1, keepdims=True), 1e-9)
        body = body + no * .0016
        p, r = body + bok * .0026, body - bok * .0026
        for x in range(len(body) - 1):
            ven_p += [[p[x], r[x], r[x + 1]], [p[x], r[x + 1], p[x + 1]]]
            ven_n += [[no[x], no[x], no[x + 1]], [no[x], no[x + 1], no[x + 1]]]
    if not ven_p:
        return
    p, no = np.array(ven_p), np.array(ven_n)
    o = (normala(p)[0] * no.mean(1)).sum(1) < 0
    p[o], no[o] = p[o][:, ::-1], no[o][:, ::-1]
    nizky.pridej(p, SPARA, no, .5)


def dlouhe(cary_, dosah=.06, nejmin=.55):
    """Vynechá spáry, které ani s navazujícími kousky nedají delší čáru. Na kapotě a u světel by
    zůstaly jen osamocené čárky. Uzavřené obrysy (víčko nádrže) smějí být kratší."""
    delky = [np.linalg.norm(np.diff(b, axis=0), axis=1).sum() for b, _ in cary_]
    skupina = list(range(len(cary_)))

    def koren(i):
        while skupina[i] != i:
            i = skupina[i]
        return i
    stromy = [cKDTree(b) for b, _ in cary_]
    for i, (b, _) in enumerate(cary_):
        for j in range(len(cary_)):
            if i != j and stromy[j].query(b[[0, -1]])[0].min() < dosah:
                skupina[koren(i)] = koren(j)
    celkem = np.bincount([koren(i) for i in range(len(cary_))], delky, len(cary_)) if cary_ else []
    kruh = [np.linalg.norm(b[0] - b[-1]) < .03 and d > .3 for (b, _), d in zip(cary_, delky)]
    return [c for i, c in enumerate(cary_) if celkem[koren(i)] > nejmin or kruh[i]]


def useky(ok):
    """Souvislé úseky pravdivých hodnot jako dvojice od–do."""
    h = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
    return list(zip(h[::2], h[1::2]))


def lomena(b, mez):
    """Zjednodušení lomené čáry v prostoru (Douglas–Peucker), vrací čísla ponechaných bodů."""
    nech, fronta = {0, len(b) - 1}, [(0, len(b) - 1)]
    while fronta:
        i, j = fronta.pop()
        if j - i < 2:
            continue
        a, u = b[i], b[j] - b[i]
        q = b[i + 1:j] - a
        t = np.clip(q @ u / max(u @ u, 1e-12), 0, 1)
        e = np.linalg.norm(q - t[:, None] * u, axis=1)
        k = int(e.argmax())
        if e[k] > mez:
            k += i + 1
            nech.add(k)
            fronta += [(i, k), (k, j)]
    return sorted(nech)


# ---------------------------------------------------------------------------
# Zjednodušení

def jadro(v, kola, cile, bunka=.045):
    """Tmavé těleso kousek pod plechem. Spárami a otvory masky je pak vidět tma, a ne krajina za autem."""
    from skimage import measure
    b = np.concatenate([v.p.reshape(-1, 3), v.p.mean(1)])
    lo = b.min(0) - 6 * bunka
    n = np.ceil((b.max(0) - lo) / bunka).astype(int) + 7
    o = np.zeros(n, bool)
    k = np.maximum(np.ceil(np.linalg.norm(v.p - np.roll(v.p, 1, 1), axis=2).max(1) / bunka * 1.5).astype(int), 1)
    for m in np.unique(k):
        i, j = np.mgrid[0:m + 1, 0:m + 1]
        w = i + j <= m
        i, j = i[w] / m, j[w] / m
        x = np.einsum('kc,ncd->nkd', np.c_[1 - i - j, i, j], v.p[k == m]).reshape(-1, 3)
        g = ((x - lo) / bunka).astype(int)
        o[g[:, 0], g[:, 1], g[:, 2]] = True
    # Uvnitř je buňka, která má plech nad sebou a aspoň ze tří stran kolem sebe.
    def za(osa, obracene):
        x = np.flip(o, osa) if obracene else o
        x = np.logical_or.accumulate(x, osa)
        return np.flip(x, osa) if obracene else x
    okolo = sum(za(osa, r).astype(np.int8) for osa in (0, 2) for r in (False, True))
    plne = nd.binary_closing(za(1, True) & (okolo >= 3), iterations=1) | o
    podlaha = int((.26 - lo[1]) / bunka)
    plne[:, :podlaha + 1] = False
    plne = nd.binary_erosion(plne, nd.generate_binary_structure(3, 2), 2)
    koule = nd.generate_binary_structure(3, 1)
    X, Y, Z = np.meshgrid(*(lo[q] + (np.arange(n[q]) + .5) * bunka for q in range(3)), indexing='ij')
    for x, yy, z, r, w in kola:
        plne &= ~((np.hypot(Y - yy, Z - z) < r * 1.17) & (X * np.sign(x) > abs(x) - w / 2 - .08))
    plne = nd.binary_opening(plne, koule)
    f = nd.gaussian_filter(plne.astype(np.float32), .6)
    p, t, _, _ = measure.marching_cubes(f, .5)
    p = (p * bunka + lo + bunka / 2)[t]
    if (normala(p)[0] * (p.mean(1) - b.mean(0))).sum() < 0:
        p = p[:, ::-1]
    kolmo = np.repeat(normala(p)[0][:, None], 3, 1)
    ven = []
    for cil in cile:
        q, k, _, _, _ = zjednodus(p.astype(np.float32), kolmo.astype(np.float32), np.zeros((len(p), 3, 1), np.float32), np.zeros(len(p), int), cil, vaha=.02)
        ven.append(Vuz(q, k, np.full(q.shape[:2], .3, np.float32), np.full(len(q), INT)))
    return ven


def sloupky(v):
    """Černé sloupky mezi bočními okny. Jsou úzké, mezi ostatními plasty by zmizely a zbyla by díra do kabiny."""
    c = v.stred
    od, do, dole, hore, _ = kabina(v)
    return ((v.t == PLAST) & (np.abs(normala(v.p)[0][:, 0]) > .45) & (np.abs(c[:, 0]) > .4)
            & (c[:, 2] > od) & (c[:, 2] < do) & (c[:, 1] > dole - .02) & (c[:, 1] < hore + .02))


def skupiny(v, m):
    """Díly, které se zjednodušují odděleně, a jejich podíl trojúhelníků."""
    c = v.stred
    lampa = (c[:, 2] < m['z0'] + .75) & (np.abs(c[:, 0]) > .3) & (c[:, 1] > .45)
    svetla = np.isin(v.t, (BILE, CIRE, ORAN))
    if (svetla & lampa).any():
        b = v.p[svetla & lampa & (c[:, 1] > .55)].reshape(-1, 3)
        lo, hi = np.percentile(np.c_[np.abs(b[:, 0]), b[:, 1:]], (2, 98), axis=0)
        lampa &= (c[:, 1] > lo[1] - .01) & (c[:, 1] < hi[1] + .01) & (np.abs(c[:, 0]) > lo[0] - .01) & (c[:, 2] < hi[2] + .02) & (v.t != LAK) & (v.t != SKLO)
    else:
        lampa[:] = False
    g = np.full(len(v.t), 4)
    g[v.t == LAK] = 0
    g[v.t == SKLO] = 1
    g[(v.t == CERV) | (np.isin(v.t, (BILE, ORAN)) & (c[:, 2] > m['z1'] - .8))] = 3
    g[lampa | (v.t == CIRE)] = 2
    # Tmavý vnitřek lampy má nejvíc trojúhelníků a čočka s reflektory by kvůli němu zmizely.
    g[lampa & np.isin(v.t, (PLAST, GUMA))] = 6
    g[sloupky(v)] = 5
    return g


def vyhlad(p, zdroj, polomer):
    """Normály rohů podle širšího okolí na původním plechu. Zaoblené hrany u spár jinak dělají na
    velkých trojúhelnících šmouhy."""
    b, i, w = vzorky(zdroj.p, polomer * .3)
    bn = (zdroj.n[i] * w[..., None]).sum(1)
    bn /= np.maximum(np.linalg.norm(bn, axis=1, keepdims=True), 1e-9)
    strom = cKDTree(b)
    kolmo = np.repeat(normala(p)[0], 3, 0)
    rohy = p.reshape(-1, 3)
    ven = np.zeros_like(rohy, dtype=float)
    vaha = np.zeros(len(rohy))
    # Nejdřív jen body stejně natočené plochy. Šikmá hrana prolisu by jinak zakřivila odraz na celých dveřích.
    for okoli, mez in ((polomer, .88), (polomer * 2.2, .88), (polomer, .62), (polomer * 2.2, .62)):
        d, j = strom.query(rohy, k=48, distance_upper_bound=okoli)
        dobre = np.isfinite(d)
        j = np.where(dobre, j, 0)
        u = np.where(dobre, (1 - np.minimum(d / okoli, 1) ** 2) ** 2, 0) * np.maximum((bn[j] * kolmo[:, None]).sum(-1) - mez, 0) ** 2
        chybi = vaha < 1e-6
        ven[chybi] = (bn[j[chybi]] * u[chybi][..., None]).sum(1)
        vaha[chybi] = u[chybi].sum(1)
    ven = np.where(vaha[:, None] > 1e-6, ven, kolmo)
    return (ven / np.maximum(np.linalg.norm(ven, axis=1, keepdims=True), 1e-9)).reshape(p.shape).astype(np.float32)


def vzorky(p, krok):
    """Pravidelná síť bodů na každém trojúhelníku: body, číslo trojúhelníku a barycentrické váhy."""
    n = np.maximum(np.ceil(np.linalg.norm(p - np.roll(p, -1, 1), axis=2).max(1) / krok).astype(int), 1)
    ven = []
    for k in np.unique(n):
        q = np.flatnonzero(n == k)
        i, j = np.mgrid[0:k, 0:k]
        o = i + j < k
        u, v = (i[o] + 1 / 3) / k, (j[o] + 1 / 3) / k
        w = np.c_[1 - u - v, u, v]
        ven.append((np.einsum('kc,ncd->nkd', w, p[q]).reshape(-1, 3), np.repeat(q, len(w)), np.tile(w, (len(q), 1))))
    return tuple(np.concatenate(x) for x in zip(*ven))


def uroven(v, m, cile, polomer):
    g = skupiny(v, m)
    kusy = []
    for i, (cil, vaha) in enumerate(cile):
        w = v.vyber(g == i)
        if not len(w.p):
            continue
        if i == 0:
            w = sesij(w, polomer)
            # Drobné kousky plechu by při velkém zjednodušení jen překážely.
            k = soucasti(w.p, None, 5000)
            obsah = np.bincount(k, normala(w.p)[1])
            w.necht((obsah > obsah.max() * (.0004 if polomer < .02 else .004))[k])
        p, n, a, t, _ = zjednodus(w.p, w.n, w.a[..., None], w.t, cil, vaha=vaha, vahy=[.06], orez=1 < i != 5)
        if i == 0:
            n = vyhlad(p, w, polomer * 2.5)
        kusy.append(Vuz(p, n, a[..., 0], t))
    return Vuz(*(np.concatenate([getattr(k, x) for k in kusy]) for x in 'pnat'))


def poradi(v, vzor, odstup):
    """Sloupky a lišty jsou od skla jen pár milimetrů a zjednodušením by se s ním prolnuly.
    Co je v původním modelu před sklem, posune se aspoň o `odstup` před něj."""
    rohy = v.p.reshape(-1, 3).astype(float)
    druh, kolmo = np.repeat(v.t, 3), np.repeat(normala(v.p)[0], 3, 0)
    uzke = np.flatnonzero(sloupky(v))
    _, cislo, vahy = vzorky(v.p[uzke].astype(float), .015) if len(uzke) else (0, np.zeros(0, int), np.zeros((0, 3)))
    _, misto = np.unique(np.round(rohy * 20000).astype(np.int64), axis=0, return_inverse=True)
    misto, sloupek = misto.ravel(), np.repeat(sloupky(v), 3)
    for pohled in ('vpravo', 'vlevo', 'vpredu', 'vzadu'):
        e1, e2, d = (np.array(x, float) for x in POHLEDY[pohled])
        z, _, kam = obraz(v.p[v.t == SKLO].astype(float), e1, e2, d, .004)
        z = cv2.dilate(z.astype(np.float32), np.ones((5, 5), np.uint8))
        _, i, kam2 = obraz(vzor.p.astype(float), e1, e2, d, .004)
        pevne = cv2.dilate(((i >= 0) & (vzor.t[i] != SKLO)).astype(np.uint8), np.ones((5, 5), np.uint8))

        def hodnota(o, f, body):
            q = np.floor(f(body)).astype(int)
            uvnitr = (q >= 0).all(1) & (q[:, 0] < o.shape[1]) & (q[:, 1] < o.shape[0])
            return np.where(uvnitr, o[np.clip(q[:, 1], 0, o.shape[0] - 1), np.clip(q[:, 0], 0, o.shape[1] - 1)].astype(float), -99.)
        r = rohy @ d - hodnota(z, kam, rohy)
        pred = (hodnota(pevne, kam2, rohy) > 0) | sloupek
        o = pred & (kolmo @ d > .5) & (np.abs(r) < .03) & np.isin(druh, (PLAST, CHROM, LAK))
        nej = np.zeros(misto.max() + 1)
        np.maximum.at(nej, misto, np.where(o, odstup - r, 0))
        # Vyklenuté sklo by rovný sloupek prořízlo mezi jeho rohy.
        if len(uzke) and abs(d[0]) > .5:
            body = np.einsum('kc,kcd->kd', vahy, rohy.reshape(-1, 3, 3)[uzke[cislo]])
            r = body @ d - hodnota(z, kam, body)
            chybi = np.zeros(len(uzke))
            np.maximum.at(chybi, cislo, np.where((kolmo[uzke[cislo] * 3] @ d > .5) & (np.abs(r) < .03), odstup - r, 0))
            np.maximum.at(nej, misto.reshape(-1, 3)[uzke], chybi[:, None])
        rohy += nej[misto][:, None] * d
    v.p = rohy.reshape(v.p.shape).astype(v.p.dtype)


BLIZKO = ((2500, .16), (260, .12), (400, .08), (280, .08), (1080, .08), (150, .06), (170, .06))
DALEKO = ((460, .05), (110, .03), (60, .02), (50, .02), (140, .02), (34, .02), (12, .02))


def nahled(cesta, v):
    """Hrubý výpis pro prohlížení mimo hru."""
    with open(cesta, 'wb') as f:
        f.write(np.int32(len(v.p)).tobytes() + v.p.astype('<f4').tobytes() + v.n.astype('<f4').tobytes()
                + v.a.astype('<f4').tobytes() + v.t.astype(np.uint8).tobytes())


def hotovy(v, kola, m):
    """Obě úrovně jednoho auta."""
    blizko = uroven(v, m, BLIZKO, .012)
    poradi(blizko, v, .005)
    daleko = uroven(blizko, m, DALEKO, .03)
    poradi(daleko, v, .012)
    telo = len(blizko.p)
    spary(v, blizko)
    cary_ = len(blizko.p) - telo
    for p, kolmo in m['odznaky']:
        blizko.pridej(np.float32(p), CHROM, np.float32(kolmo), .9)
    j, j2 = jadro(v, kola, (170, 60))
    blizko.pridej(j.p, j.t, j.n, j.a)
    daleko.pridej(j2.p, j2.t, j2.n, j2.a)
    return blizko, daleko, (telo, cary_, len(j.p), len(daleko.p) - len(j2.p), len(j2.p))


# ---------------------------------------------------------------------------
# Balík

KROK = .0008     # poloha v osminách milimetru by byla zbytečně jemná, tohle je méně než výška spáry


def tabulky(v, spz, desticky):
    """Rovina přední a zadní tabulky: z a y středu, sklon a posun do strany, aby ji plech nikde neprořízl."""
    ven = []
    for z0, y0 in sorted((-float(r[1]), float(r[2])) for r in spz):
        x0, y0 = desticky.get('vzadu' if z0 > 0 else 'vpredu', (0, y0))
        x, y = np.meshgrid(x0 + np.linspace(-.2, .2, 9), y0 + np.linspace(-.065, .065, 5))
        s = 1 if z0 > 0 else -1
        d = hloubka(v, 'vzadu' if z0 > 0 else 'vpredu', np.c_[x.ravel(), y.ravel(), np.zeros(x.size)]).reshape(x.shape)
        # V prohlubni nebo mezi žebry rozhodují vystouplá místa řádku.
        r = np.percentile(np.where(d > 0, d, np.nan), 92, axis=1)
        ok = np.isfinite(r)
        a, b = np.polyfit(y[ok, 0] - y0, r[ok], 1) if ok.sum() > 1 else (0, abs(z0))
        a = float(np.clip(a, -.45, .45))
        b = float(np.max(r[ok] - a * (y[ok, 0] - y0)))
        ven.append([round(s * (b + .004), 4), round(y0, 3), round(a, 3)] + [x0] * (x0 != 0))
    return ven


def kabina(v):
    """Kde jsou skla: přední a zadní konec bočních oken, spodní a horní hrana a sedadlo řidiče."""
    o = v.t == SKLO
    p, k = v.p[o], normala(v.p[o])[0]
    bok = p[np.abs(k[:, 0]) > .6].reshape(-1, 3)
    celo = p[(k[:, 2] < -.3) & (k[:, 1] > .1) & (p[:, :, 2].mean(1) < .1)].reshape(-1, 3)
    return [round(float(x), 3) for x in (*np.percentile(bok[:, 2], (1, 99)), *np.percentile(bok[:, 1], (6, 98)), np.percentile(celo[:, 2], 97) + .21)]


def zabal(balik, v):
    """Jedna úroveň: polohy, normály, třída a zastínění vrcholů a trojúhelníky."""
    p = np.round(v.p.reshape(-1, 3) / KROK).astype(np.int64)
    n = osmisten(v.n.reshape(-1, 3))
    # Plech dostává jemné stínování normálou, ostatním stačí hrubší krok a víc vrcholů se sloučí.
    hrube = np.repeat(v.t != LAK, 3)
    n[hrube] = np.clip(np.round(n[hrube] / 6.) * 6, -126, 126).astype(np.int8)
    a = np.clip(np.round(v.a.reshape(-1) * 31), 0, 31).astype(np.int64)
    (p, n, t, a), ix = zhusti([p, n, np.repeat(v.t, 3), a], len(p))
    return dict(v=len(p), t=len(ix) // 3, p=balik.pridej(rozdily(p)), n=balik.pridej(rozdily8(n)),
                c=balik.pridej(t.astype(np.uint8).tobytes()), a=balik.pridej(rozdily8(a)), i=balik.pridej(kod_indexu(ix)))


if __name__ == '__main__':
    q = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    q.add_argument('slozka', type=Path)
    q.add_argument('jmena', nargs='*')
    q.add_argument('--mezi', type=Path, help='složka na mezivýsledky a náhledy')
    q.add_argument('--ven', type=Path, help='výsledný balík, jinak data/planeta/vozy.bin (jen při převodu všech aut)')
    q = q.parse_args()
    balik, auta = Balik(), {}
    for jm in q.jmena or VOZY:
        t0 = time.time()
        sklad = q.mezi and q.mezi / f'{jm}.npz'
        if sklad and sklad.exists():
            d = np.load(sklad)
            v, kola, m = Vuz(d['p'], d['n'], d['a'], d['t']), d['kola'], json.loads(str(d['meze']))
        else:
            v, kola, m = priprav(q.slozka, jm)
            if sklad:
                np.savez(sklad, p=v.p, n=v.n, a=v.a, t=v.t, kola=kola, meze=json.dumps(m))
                nahled(q.mezi / f'{jm}_c.bin', v)
        blizko, daleko, pocty = hotovy(v, kola, m)
        print(jm, 'karoserie, spáry, jádro | dálka, jádro', pocty, round(time.time() - t0, 1), 's', flush=True)
        if q.mezi:
            nahled(q.mezi / f'{jm}_0.bin', blizko)
            nahled(q.mezi / f'{jm}_1.bin', daleko)
        spz = np.load(q.slozka / f"{VOZY[jm]['zdroj']}.npz")['spz']
        rohy = blizko.p[blizko.t != INT].reshape(-1, 3)
        # Osa přední a zadní nápravy, poloměr a vnější líc kola, obrys karoserie a tabulky.
        auta[jm] = dict(kola=[round(float(x), 4) for x in (kola[0, 2], kola[2, 2], kola[0, 3], min(abs(kola[0, 0]) + kola[0, 4] / 2, m['bok'] - .012))],
                        meze=[round(float(x), 4) for x in (rohy[:, 2].min(), rohy[:, 2].max(), m['bok'], m['strecha'])],
                        okna=kabina(blizko), spz=tabulky(blizko, spz, m.get('tabulky', {})), urovne=[zabal(balik, x) for x in (blizko, daleko)])
    if q.ven or not q.jmena:
        cil = q.ven or KOREN / 'data/planeta/vozy.bin'
        velikost, gz = balik.zapis(cil, dict(verze=1, krok=KROK, auta=auta))
        print(cil, velikost, 'B, gzip', gz, 'B')
