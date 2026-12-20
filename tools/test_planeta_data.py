"""Kontrola výřezů Živé planety bez připojení a bez externích knihoven."""
import gzip
import json
import math
from pathlib import Path
import unittest

DATA = Path(__file__).resolve().parents[1] / "data" / "planeta"
SITES = {
    # Střed, hladina, očekávaný rozsah maxima nad vodou
    "rio": ([-43.16425, -22.955], 0, (385, 400)),
    "kochi": ([76.242, 9.9655], 0, (5, 40)),
    "naivasha": ([36.4185, -0.772], 1884, (20, 90)),
}


def turn(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])


def simple(points):
    """Žádný opakovaný bod ani průnik nesousedních hran, včetně dotyku."""
    if len(points) < 3 or len(set(points)) != len(points):
        return False
    edges = list(zip(points, points[1:] + points[:1]))
    for i, (a, b) in enumerate(edges):
        for c, d in edges[i+2:]:
            if a == d:
                continue
            if any(max(a[k], b[k]) < min(c[k], d[k]) or max(c[k], d[k]) < min(a[k], b[k]) for k in (0, 1)):
                continue
            if turn(a, b, c)*turn(a, b, d) <= 0 and turn(c, d, a)*turn(c, d, b) <= 0:
                return False
    return True


def inside(p, x, z):
    return sum((b > z) != (d > z) and x < a + (z-b)*(c-a)/(d-b)
               for (a, b), (c, d) in zip(p, p[1:] + p[:1])) % 2 == 1


class Planeta(unittest.TestCase):
    def test_packages(self):
        for site, (origin, level, peaks) in SITES.items():
            with self.subTest(site=site):
                raw = (DATA / f"{site}.json").read_bytes()
                self.assertLessEqual(len(raw), 1_500_000)
                self.assertLessEqual(len(gzip.compress(raw)), 256 * 1024)
                data = json.loads(raw)
                self.assertEqual((data["version"], data["origin"], data["waterLevel"]), (1, origin, level))
                self.assertEqual((data["size"], data["step"]), (321, 8))
                h, cover = data["heights"], data["cover"]
                self.assertEqual(len(h), 321**2)
                self.assertEqual(len(data["dalka"]), 161**2)
                self.assertTrue(all((-12 if level == 0 else 0) <= y < 9000 for y in data["dalka"]))
                self.assertEqual(len(cover), len(h))
                self.assertTrue(set(cover) <= {10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100})
                self.assertTrue(all(-12 <= y <= peaks[1] for y in h))
                self.assertGreaterEqual(max(h), peaks[0])
                self.assertLess(sum((y < 0) != (c == 80) for y, c in zip(h, cover)), len(h) * .1)
                self.assertTrue(.25 < sum(y < 0 for y in h) / len(h) < .75)
                x, z = data["spawn"]
                self.assertLessEqual(max(abs(x), abs(z)), 1000)
                k = (160 + math.floor(z/8)) * 321 + 160 + math.floor(x/8)
                self.assertTrue(all(h[k + i] > 0 for i in [0, 1, 321, 322]))
                self.assertTrue(0 < len(data["buildings"]) <= 6000)
                self.assertTrue(0 < len(data["roads"]) <= 1000)
                self.assertEqual(len(data["lanovky"]), 2 if site == "rio" else 0)
                on_beach = False
                for layer in ("buildings", "areas", "roads", "lanovky"):
                    for item in data[layer]:
                        p = item["p"]
                        limit = 1400 if layer == "buildings" else 1280
                        self.assertTrue(all(abs(a) <= limit and abs(b) <= limit for a, b in p))
                        if layer in ("buildings", "areas"):
                            # Celé decimetry umožní přesnou kontrolu orientace a průniků.
                            ring = [(round(a*10), round(b*10)) for a, b in p]
                            self.assertTrue(simple(ring), (layer, item.get("id")))
                            if layer == "buildings":
                                self.assertGreater(sum(turn((0, 0), a, b) for a, b in zip(ring, ring[1:] + ring[:1])), 0)
                                self.assertFalse(inside(p, x, z))
                                self.assertTrue(0 <= item["h"] <= 400)
                            elif item["kind"] == "beach" and inside(p, x, z):
                                on_beach = True
                        else:
                            self.assertGreaterEqual(len(p), 2)
                            self.assertTrue(all(a != b for a, b in zip(p, p[1:])))
                            if layer == "roads":
                                self.assertTrue(0 < item["w"] <= 20)
                            else:
                                self.assertEqual(len(p), 2)
                if site in ("rio", "kochi"):
                    self.assertTrue(on_beach)


if __name__ == "__main__":
    unittest.main()
