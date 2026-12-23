"""Společné kroky pro převod modelů do Živé planety: zjednodušení sítě a malý binární balík.

Používají ho build_planeta_vozy.py a build_planeta_lide.py. Potřebuje numpy a meshoptimizer.
Výsledek čte assets/planeta/zivot-balik.js, pořadí a tvar proudů musí být na obou místech stejné.
"""
import ctypes as ct
import gzip
import json
import struct

import meshoptimizer as mo
import numpy as np
from meshoptimizer._loader import lib

_F, _U = ct.POINTER(ct.c_float), ct.POINTER(ct.c_uint)
# Knihovna typy parametrů neudává, bez nich by se ukazatele v 64bitovém systému uřízly.
lib.meshopt_simplifyWithAttributes.argtypes = [
    _U, _U, ct.c_size_t, _F, ct.c_size_t, ct.c_size_t, _F, ct.c_size_t, _F, ct.c_size_t,
    ct.POINTER(ct.c_ubyte), ct.c_size_t, ct.c_float, ct.c_uint, _F]
lib.meshopt_simplifyWithAttributes.restype = ct.c_size_t

ZNACKA = b'ZPB1'


def normala(p):
    """Kolmice trojúhelníků (n×3×3) a jejich dvojnásobný obsah."""
    k = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    d = np.linalg.norm(k, axis=1)
    return k / np.maximum(d, 1e-12)[:, None], d


def rozvetvi(f):
    """Číslo vrcholu pro každý roh. Kde se v hraně nebo bodě stýká víc ploch, vrchol se rozdělí
    na samostatné vějíře, protože zjednodušení neumí takové místo posunout."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    a, b, n = f.ravel().astype(np.int64), np.roll(f, -1, 1).ravel().astype(np.int64), int(f.max()) + 1
    tam, zpet = a * n + b, b * n + a
    ruzne, prvni, kolik = np.unique(tam, return_index=True, return_counts=True)
    i = np.searchsorted(ruzne, zpet)
    i[i == len(ruzne)] = 0
    ok = (ruzne[i] == zpet) & (kolik[i] == 1) & (kolik[np.searchsorted(ruzne, tam)] == 1)
    r = np.flatnonzero(ok)
    s = prvni[i[r]]

    def dalsi(q):
        return q - q % 3 + (q + 1) % 3
    x, y = np.r_[r, dalsi(r)], np.r_[dalsi(s), s]
    m = coo_matrix((np.ones(len(x), np.int8), (x, y)), (f.size, f.size))
    return connected_components(m, directed=False)[1]


def zjednodus(p, n, vlastnosti, trida, cil, vaha=.18, vahy=None, orez=True, spoj=False):
    """Síť (trojúhelníky × 3 × 3) zmenšená na `cil` trojúhelníků.

    Vrcholy se svaří podle polohy a třídy, falešné švy normál tak nebrání posunu. Rub dvojitých
    ploch se o chlup odsune. Normály rohů se nakonec vrátí podle původních sousedů, které se dívají
    podobným směrem, takže hrany zůstanou ostré a plech hladký.
    `spoj` svaří i různé třídy: mezi díly pak nevznikne mezera, hranice barev se ale hlídá slaběji.
    Vrací polohy, normály, vlastnosti rohů a třídu trojúhelníků."""
    smer, obsah = normala(p)
    q = np.round(p * 5000).astype(np.int64)
    klic = np.sort(q[..., 0] * 4000003 + q[..., 1] * 2003 + q[..., 2] * 1000003, 1)
    _, skupina = np.unique(klic, axis=0, return_inverse=True)
    skupina = skupina.ravel()
    poradi = np.argsort(skupina, kind='stable')
    druhy = np.zeros(len(p), bool)
    druhy[poradi[1:]] = skupina[poradi[1:]] == skupina[poradi[:-1]]
    p = p + (druhy * .0006)[:, None, None] * smer[:, None]
    ok = obsah > 1e-9
    p, n, vlastnosti, trida, smer, obsah, druhy = (x[ok] for x in (p, n, vlastnosti, trida, smer, obsah, druhy))

    znak = druhy.astype(np.int32) if spoj else trida * 2 + druhy
    klic = np.c_[np.round(p.reshape(-1, 3) * 5000).astype(np.int32), np.repeat(znak, 3)]
    roh = np.unique(klic, axis=0, return_inverse=True)[1].reshape(-1)
    roh = rozvetvi(roh.reshape(-1, 3))
    _, prvni = np.unique(roh, return_index=True)
    kolik, w = len(prvni), np.repeat(obsah, 3)
    soucet = np.maximum(np.bincount(roh, w, kolik), 1e-12)

    def prumer(x):
        x = x.reshape(-1, x.shape[-1])
        return np.stack([np.bincount(roh, x[:, k] * w, kolik) / soucet for k in range(x.shape[1])], 1).astype(np.float32)
    vn = prumer(n)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-6)
    vv = prumer(vlastnosti)
    # Nepatrný posun: knihovna by jinak oddělené vrcholy na stejném místě znovu spojila.
    posun = 0 if spoj else (np.random.default_rng(1).random((kolik, 3)) - .5) * 4e-5
    v = np.ascontiguousarray(p.reshape(-1, 3)[prvni] + posun, np.float32)
    f = roh.reshape(-1, 3)
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    vstup = np.ascontiguousarray(f.ravel(), np.uint32)
    vahy = [.05] * vv.shape[1] if vahy is None else vahy
    atributy = np.ascontiguousarray(np.c_[vn, vv], np.float32)
    ven, chyba = np.zeros_like(vstup), np.zeros(1, np.float32)
    if len(f) > cil:
        m = mo.simplify_with_attributes(
            ven, vstup, v, atributy, np.array([vaha] * 3 + list(vahy), np.float32),
            target_index_count=cil * 3, target_error=1.0,
            options=mo.SIMPLIFY_PRUNE if orez else 0, result_error=chyba)
        k = ven[:m].reshape(-1, 3).astype(int)
    else:
        k = f.astype(int)
    e, d = normala(v[k])
    k, e = k[d > 1e-10], e[d > 1e-10]

    # Normála rohu je průměr původních rohů téhož vrcholu obrácených jako nová ploška.
    poradi = np.argsort(roh, kind='stable')
    od = np.searchsorted(roh[poradi], np.arange(kolik + 1))
    hn, rn, rw = np.repeat(smer, 3, 0)[poradi], n.reshape(-1, 3)[poradi], w[poradi]
    kc = k.ravel()
    pocet = od[kc + 1] - od[kc]
    r = np.repeat(np.arange(len(kc)), pocet)
    kde = np.arange(len(r)) - np.repeat(np.cumsum(pocet) - pocet, pocet) + np.repeat(od[kc], pocet)
    plocha = np.repeat(e, 3, 0)[r]
    u = rw[kde] * np.maximum((rn[kde] * plocha).sum(1) - .55, 0) * ((hn[kde] * plocha).sum(1) > .3)
    nn = np.stack([np.bincount(r, rn[kde][:, c] * u, len(kc)) for c in range(3)], 1)
    d = np.linalg.norm(nn, axis=1, keepdims=True)
    nn = np.where(d > 1e-12, nn / np.maximum(d, 1e-12), np.repeat(e, 3, 0)).reshape(-1, 3, 3)
    tr = trida[prvni[k[:, 0]] // 3]
    if spoj:
        # Svařené třídy: rozhodne většina původních trojúhelníků kolem rohů plošky.
        moznosti = np.unique(trida)
        hlasy = np.zeros((kolik, len(moznosti)))
        np.add.at(hlasy, (roh, np.repeat(np.searchsorted(moznosti, trida), 3)), w)
        hlasy /= np.maximum(hlasy.sum(1, keepdims=True), 1e-12)
        tr = moznosti[hlasy[k].sum(1).argmax(1)]
    return v[k], nn.astype(np.float32), vv[k], tr, float(chyba[0])


def obraz(p, e1, e2, d, bunka, okraj=4):
    """Hloubkový obrázek trojúhelníků zepředu: nejbližší výška ve směru d a číslo trojúhelníku.
    Vrací také převod bodu na souřadnice obrázku."""
    q = np.stack([p @ e1, p @ e2], -1) / bunka
    od = np.floor(q.reshape(-1, 2).min(0)) - okraj
    q = q - od
    h = (p @ d).astype(np.float64)
    sir, vys = (np.ceil(q.reshape(-1, 2).max(0)) + okraj).astype(int)
    lo, hi = np.floor(q.min(1)).astype(int), np.ceil(q.max(1)).astype(int)
    a, b, c = q[:, 0], q[:, 1], q[:, 2]
    jm = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    velikost = np.maximum((hi - lo).max(1), 1)
    stupen = np.ceil(np.log2(velikost)).astype(int)
    stupen[np.abs(jm) < 1e-9] = -1
    kde, vyska, cislo = [], [], []
    for s in np.unique(stupen[stupen >= 0]):
        k = 1 << s
        y, x = (g.ravel() for g in np.mgrid[0:k, 0:k])
        vse = np.flatnonzero(stupen == s)
        davka = max(1, 6_000_000 // (k * k))
        for i in range(0, len(vse), davka):
            t = vse[i:i + davka]
            X, Y = lo[t, 0, None] + x + .5, lo[t, 1, None] + y + .5
            u = ((X - a[t, 0, None]) * (c[t, 1] - a[t, 1])[:, None] - (Y - a[t, 1, None]) * (c[t, 0] - a[t, 0])[:, None]) / jm[t, None]
            v = ((b[t, 0] - a[t, 0])[:, None] * (Y - a[t, 1, None]) - (b[t, 1] - a[t, 1])[:, None] * (X - a[t, 0, None])) / jm[t, None]
            o = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6)
            r, z = np.nonzero(o)
            u, v, tt = u[o], v[o], t[r]
            kde.append(np.floor(Y[o]).astype(np.int64) * sir + np.floor(X[o]).astype(np.int64))
            vyska.append(h[tt, 0] * (1 - u - v) + h[tt, 1] * u + h[tt, 2] * v)
            cislo.append(tt)
    kde, vyska, cislo = (np.concatenate(x) for x in (kde, vyska, cislo))
    z = np.full(sir * vys, -99.)
    np.maximum.at(z, kde, vyska)
    ktery = np.full(sir * vys, -1, np.int64)
    o = vyska >= z[kde] - 1e-9
    ktery[kde[o]] = cislo[o]
    return z.reshape(vys, sir), ktery.reshape(vys, sir), lambda x: np.stack([x @ e1, x @ e2], -1) / bunka - od


def smery(kolik=48, dolu=-.16):
    """Pohledy kolem dokola od země až nad střechu."""
    k = np.arange(kolik) + .5
    y = dolu + (1 - dolu) * k / kolik
    f, r = k * 2.399963, np.sqrt(1 - y * y)
    return np.c_[r * np.cos(f), y, r * np.sin(f)]


def videt(p, bunka=.006):
    """Kolikrát je trojúhelník vidět zvenku lícem a kolikrát rubem (hloubkové obrázky z mnoha stran)
    a z jaké části pohledů, ke kterým je natočený."""
    kolmo, _ = normala(p)
    body = np.stack([p.mean(1), p[:, 0] * .8 + p[:, 1] * .1 + p[:, 2] * .1, p[:, 1] * .8 + p[:, 0] * .1 + p[:, 2] * .1,
                     p[:, 2] * .8 + p[:, 0] * .1 + p[:, 1] * .1], 1)
    lic, rub, videt_, celkem = (np.zeros(len(p)) for _ in range(4))
    for d in smery():
        e1 = np.cross([0, 1, 0], d)
        e1 /= np.linalg.norm(e1)
        e2 = np.cross(d, e1)
        z, ktery, kam = obraz(p, e1, e2, d, bunka)
        q = np.floor(kam(body)).astype(int)
        bodove = (body @ d > z[q[..., 1], q[..., 0]] - .003).mean(1)
        v = bodove * 4 + np.bincount(ktery[ktery >= 0], minlength=len(p))
        k = kolmo @ d
        lic += v * (k > .03)
        rub += v * (k < -.03)
        videt_ += np.abs(k) * bodove
        celkem += np.abs(k) * ((k > 0) == (lic >= rub))
    return lic, rub, videt_ / np.maximum(celkem, .5)


def osmisten(n):
    """Normála ve dvou bajtech: průmět na osmistěn."""
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    x, y = n[:, 0], n[:, 1]
    dole = n[:, 2] < 0
    a = np.where(dole, (1 - np.abs(y)) * np.where(x < 0, -1, 1), x)
    b = np.where(dole, (1 - np.abs(x)) * np.where(y < 0, -1, 1), y)
    return np.clip(np.round(np.c_[a, b] * 127), -127, 127).astype(np.int8)


def zhusti(sloupce, rohy):
    """Sloučí shodné vrcholy, seřadí trojúhelníky pro mezipaměť grafické karty a vrcholy podle
    prvního použití. `sloupce` jsou celočíselná pole rohů, `rohy` jejich počet."""
    klic = np.column_stack([np.asarray(s).reshape(rohy, -1).astype(np.int64) for s in sloupce])
    ruzne, kam = np.unique(klic, axis=0, return_inverse=True)
    f = kam.reshape(-1, 3)
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    vstup = np.ascontiguousarray(f.ravel(), np.uint32)
    ven = np.zeros_like(vstup)
    mo.optimize_vertex_cache(ven, vstup, len(vstup), len(ruzne))
    _, prvni = np.unique(ven, return_index=True)
    stare = ven[np.sort(prvni)]
    nove = np.zeros(len(ruzne), np.int64)
    nove[stare] = np.arange(len(stare))
    sirky = [np.asarray(s).reshape(rohy, -1).shape[1] for s in sloupce]
    kusy, x = [], ruzne[stare]
    for s in sirky:
        kusy.append(x[:, :s])
        x = x[:, s:]
    return kusy, nove[ven]


def _bajty(x):
    """Zigzag a rozdělení na dolní a horní bajty. Sousední vrcholy jsou blízko, horní proud je samá nula."""
    x = x.astype(np.int64)
    z = np.where(x < 0, -2 * x - 1, 2 * x).astype(np.uint32)
    assert z.max(initial=0) < 65536
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def kod_indexu(ix):
    """Vzdálenost od nejvyššího dosud použitého vrcholu. Nový vrchol má kód nula."""
    vrch, ven = 0, np.empty(len(ix), np.int64)
    for i, k in enumerate(ix.tolist()):
        ven[i] = vrch - k
        if k == vrch:
            vrch += 1
    assert ven.min(initial=0) >= 0
    return _rozdel(ven)


def _rozdel(x):
    x = x.astype(np.uint32)
    assert x.max(initial=0) < 65536
    return (x & 255).astype(np.uint8).tobytes() + (x >> 8).astype(np.uint8).tobytes()


def rozdily(x):
    """Rozdíl proti předchozímu vrcholu po sloupcích, každý sloupec zvlášť."""
    d = np.diff(np.vstack([np.zeros((1, x.shape[1]), x.dtype), x]), axis=0)
    return b''.join(_bajty(d[:, k]) for k in range(x.shape[1]))


def rozdily8(x):
    """Totéž pro bajtové hodnoty, rozdíl se počítá v kruhu 256."""
    d = np.diff(np.vstack([np.zeros((1, x.shape[1]), np.int64), x.astype(np.int64)]), axis=0)
    return b''.join((d[:, k] & 255).astype(np.uint8).tobytes() for k in range(x.shape[1]))


class Balik:
    """Hlavička JSON a za ní jediný blok bajtů. Kusy se popisují posunem a délkou."""

    def __init__(self):
        self.kusy, self.delka = [], 0

    def pridej(self, bajty):
        od = self.delka
        self.kusy.append(bajty)
        self.delka += len(bajty)
        return [od, len(bajty)]

    def zapis(self, soubor, hlavicka):
        text = json.dumps(hlavicka, ensure_ascii=False, separators=(',', ':')).encode()
        data = ZNACKA + struct.pack('<I', len(text)) + text + b''.join(self.kusy)
        soubor.write_bytes(data)
        return len(data), len(gzip.compress(data, 6))
