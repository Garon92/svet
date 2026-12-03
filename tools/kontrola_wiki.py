#!/usr/bin/env python3
"""Kontrola odkazů na českou Wikipedii (A021, K270, K285): najde v assets/*.js tituly článků (wiki: '…' a pátý prvek
bodů tematických vrstev) a ověří, že na cs.wikipedia.org existují a nejsou rozcestníky (karta by ukázala seznam
významů místo místa). Jedním dotazem zjistí i hlavní obrázek článku – články bez něj vypíše (karta pak nemá fotku),
to ale chyba není. Dotazy jdou po 50 titulech s pauzou a při odpovědi 429 (příliš mnoho dotazů) se počká.
Spuštění z kořene repozitáře: python3 tools/kontrola_wiki.py
"""
import glob
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}


def tituly():
    out = set()
    for f in glob.glob('assets/*.js'):
        s = open(f, encoding='utf-8').read()
        for m in re.finditer(r"wiki: '((?:[^'\\]|\\.)+)'", s):
            out.add(m.group(1).replace("\\'", "'"))
    for f in ['assets/body-vrstvy.js', 'assets/sady2.js']:
        s = open(f, encoding='utf-8').read()
        for m in re.finditer(r"^\s+\['[^']+', \[[^\]]+\], '[^']*', '(?:[^'\\]|\\.)*', '((?:[^'\\]|\\.)+)', '", s, re.M):
            out.add(m.group(1).replace("\\'", "'"))
    return sorted(t for t in out if re.search(r'\w', t))


def dotaz(davka):
    url = 'https://cs.wikipedia.org/w/api.php?' + urllib.parse.urlencode(
        {'action': 'query', 'format': 'json', 'redirects': 1, 'titles': '|'.join(davka), 'prop': 'info|pageprops|pageimages',
         'ppprop': 'disambiguation', 'piprop': 'name', 'pilimit': 50})
    for _ in range(6):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40))
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(int(e.headers.get('Retry-After') or 30) + 5)
    raise RuntimeError('Wikipedie pořád odpovídá 429 – zkus to později.')


def main():
    vse = tituly()
    chybi, rozcestniky, bez_obrazku = [], [], []
    for i in range(0, len(vse), 50):
        q = dotaz(vse[i:i + 50])['query']
        for p in q['pages'].values():
            if 'missing' in p or 'invalid' in p:
                chybi.append(p.get('title'))
            elif 'disambiguation' in p.get('pageprops', {}):
                rozcestniky.append(p['title'])
            elif 'pageimage' not in p:
                bez_obrazku.append(p['title'])
        time.sleep(6)
    print(f'titulů: {len(vse)}, chybí na české Wikipedii: {len(chybi)}, rozcestníky: {len(rozcestniky)}, bez obrázku: {len(bez_obrazku)}')
    for nadpis, seznam in (('Chybí', chybi), ('Rozcestník', rozcestniky), ('Bez obrázku (jen pro informaci)', bez_obrazku)):
        for t in seznam:
            print(f'   {nadpis}: {t}')
    sys.exit(1 if chybi or rozcestniky else 0)


if __name__ == '__main__':
    main()
