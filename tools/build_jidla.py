#!/usr/bin/env python3
"""Typická jídla světa → data/jidla.json (bod = místo popisku státu z data/staty_popisky.json).

Ke každému jídlu článek na české Wikipedii (název se ověří přes API, přesměrování se dosadí) – karta jídla
z něj bere fotku a krátký popis. Spuštění: python3 tools/build_jidla.py
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# kód státu: (jídlo, popis pro děti, článek na cs.wikipedia.org, emoji)
JIDLA = {
    # Evropa
    'CZE': ('Svíčková na smetaně', 'hovězí maso se smetanovou omáčkou z kořenové zeleniny, houskovým knedlíkem a brusinkami', 'Svíčková na smetaně', '🥩'),
    'SVK': ('Bryndzové halušky', 'malé bramborové noky s ovčím sýrem bryndzou a osmaženou slaninou', 'Brynzové halušky', '🧀'),
    'POL': ('Pirohy', 'taštičky z těsta plněné bramborami s tvarohem, masem, zelím nebo ovocem', 'Pirohy', '🥟'),
    'DEU': ('Preclík', 'pečivo stočené do uzlu a posypané hrubou solí', 'Preclík', '🥨'),
    'AUT': ('Vídeňský řízek', 'tenký telecí řízek v trojobalu, často s bramborovým salátem', 'Vídeňský řízek', '🍖'),
    'HUN': ('Guláš', 'hustá polévka z hovězího masa, brambor a sladké papriky', 'Guláš', '🍲'),
    'ITA': ('Pizza', 'placka z kynutého těsta s rajčaty a sýrem mozzarella – pochází z Neapole', 'Pizza', '🍕'),
    'FRA': ('Croissant', 'máslový rohlíček z vrstveného kynutého těsta, jí se ke snídani', 'Croissant', '🥐'),
    'ESP': ('Paella', 'rýže se šafránem, zeleninou a masem nebo mořskými plody z velké ploché pánve', 'Paella', '🥘'),
    'PRT': ('Pastel de nata', 'košíček z listového těsta plněný vaječným krémem', 'Pastel de nata', '🥧'),
    'GBR': ('Fish and chips', 'ryba smažená v těstíčku a k ní hranolky', 'Fish and chips', '🐟'),
    'IRL': ('Irish stew', 'dušené jehněčí maso s bramborami, cibulí a mrkví', 'Irish stew', '🍲'),
    'BEL': ('Vafle', 'křupavé vafle s cukrem, ovocem nebo šlehačkou', 'Vafle', '🧇'),
    'NLD': ('Gouda', 'žlutý sýr pojmenovaný podle města Gouda – Nizozemsko je země sýrů', 'Gouda (sýr)', '🧀'),
    'CHE': ('Fondue', 'rozpuštěný sýr v hrnci nad plamínkem – na vidličce se do něj namáčí chleba', 'Fondue', '🫕'),
    'DNK': ('Smørrebrød', 'obložený chléb – tmavý žitný chléb s rybou, vajíčkem nebo masem', 'Smørrebrød', '🥪'),
    'SWE': ('Skořicový šnek', 'sladký šnek z kynutého těsta se skořicí – ve Švédsku má 4. října i svůj den', 'Skořicový šnek', '🍥'),
    'NOR': ('Brunost', 'hnědý nasládlý sýr, krájí se na tenké plátky na chleba', 'Brunost', '🧀'),
    'LTU': ('Cepelíny', 'velké bramborové knedlíky plněné masem – tvarem připomínají vzducholoď', 'Cepelíny', '🥔'),
    'BLR': ('Draniki', 'placky ze strouhaných brambor – podobné našim bramborákům', 'Bramborák', '🥔'),
    'UKR': ('Boršč', 'červená polévka z červené řepy, zelí a další zeleniny se zakysanou smetanou', 'Boršč', '🍲'),
    'RUS': ('Pelmeně', 'malé taštičky z těsta plněné masem, vaří se ve vodě', 'Pelmeně', '🥟'),
    'SRB': ('Čevabčiči', 'grilované válečky z mletého masa, k nim cibule a placka', 'Čevabčiči', '🌭'),
    'BIH': ('Burek', 'závitek z tenoučkého těsta plněný mletým masem (se sýrem se mu říká sirnica)', 'Burek', '🥧'),
    'BGR': ('Šopský salát', 'salát z rajčat, okurek, papriky a cibule se strouhaným bílým sýrem', 'Šopský salát', '🥗'),
    'ROU': ('Sarma', 'zelné listy plněné mletým masem s rýží', 'Sarma', '🥬'),
    'GRC': ('Gyros', 'maso opékané na rožni, podává se v placce s jogurtovou omáčkou tzatziki', 'Gyros', '🥙'),
    'CYP': ('Halloumi', 'sýr, který se dá grilovat – na pánvi se nerozteče a skřípe mezi zuby', 'Halloumi', '🧀'),
    'TUR': ('Döner kebab', 'maso pečené na svislém otáčivém rožni, krájí se do placky nebo do pečiva', 'Kebab', '🥙'),
    'GEO': ('Chačapuri', 'placka plněná sýrem, často s vajíčkem uprostřed', 'Chačapuri', '🫓'),
    'ARM': ('Lavaš', 'tenký měkký chléb pečený na stěně hliněné pece', 'Lavaš', '🫓'),
    # Asie
    'JPN': ('Suši', 'rýže ochucená octem s rybou, zeleninou nebo vajíčkem, často zabalená v mořské řase', 'Suši', '🍣'),
    'CHN': ('Pekingská kachna', 'pečená kachna s křupavou kůrčičkou, balí se do tenkých placek', 'Pekingská kachna', '🥢'),
    'KOR': ('Kimči', 'kvašené zelí s pálivou paprikou – jí se skoro ke všemu', 'Kimčchi', '🥬'),
    'TWN': ('Bubble tea', 'čaj s mlékem a kuličkami z tapioky, pije se tlustým brčkem', 'Boba čaj', '🧋'),
    'IND': ('Kari', 'omáčka z mnoha koření, jí se s rýží nebo s plackou nán', 'Kari', '🍛'),
    'PAK': ('Biryani', 'voňavá rýže s kořením a masem', 'Biryani', '🍚'),
    'THA': ('Pad thai', 'smažené rýžové nudle s vajíčkem, arašídy a limetkou', 'Phad thai', '🍜'),
    'VNM': ('Phở', 'polévka s rýžovými nudlemi, masem a čerstvými bylinkami', 'Phở', '🍜'),
    'IDN': ('Nasi goreng', 'smažená rýže se zeleninou a vajíčkem navrchu', 'Nasi goreng', '🍳'),
    'MYS': ('Nasi lemak', 'rýže vařená v kokosovém mléce, k ní arašídy, vajíčko a pálivá omáčka', 'Nasi lemak', '🍚'),
    'PHL': ('Adobo', 'maso dušené v octě, sójové omáčce a česneku', 'Adobo', '🍗'),
    'UZB': ('Plov', 'rýže s masem, mrkví a cibulí vařená ve velkém kotli', 'Pilaf', '🍚'),
    'SAU': ('Kabsa', 'rýže s kořením, rozinkami a kuřecím nebo jehněčím masem', 'Makbús', '🍗'),
    'LBN': ('Hummus', 'krém z cizrny se sezamovou pastou tahini, citronem a olivovým olejem', 'Hummus', '🫘'),
    # Afrika
    'EGY': ('Falafel', 'smažené kuličky z rozmačkaných bobů nebo cizrny', 'Falafel', '🧆'),
    'MAR': ('Tažín', 'dušené maso se zeleninou a sušeným ovocem z hliněného hrnce se špičatou poklicí', 'Tažín', '🥘'),
    'DZA': ('Kuskus', 'drobná zrníčka z krupice se zeleninou a masem', 'Kuskus', '🍲'),
    'ETH': ('Indžera', 'velká kvašená placka – kladou se na ni ostatní jídla a jí se rukou, bez příboru', 'Indžera', '🫓'),
    'NGA': ('Jollof rice', 'rýže vařená s rajčaty, paprikou a kořením', 'Jollof rice', '🍅'),
    'GHA': ('Fufu', 'lepivé těsto z vařeného manioku a banánů, namáčí se do polévky', 'Fufu', '🍠'),
    'KEN': ('Ugali', 'hustá kaše z kukuřičné mouky, jí se rukou s masem nebo zeleninou', 'Ugali', '🌽'),
    'TZA': ('Ugali', 'hustá kaše z kukuřičné mouky, jí se rukou s masem nebo zeleninou', 'Ugali', '🌽'),
    'ZAF': ('Biltong', 'sušené ochucené maso nakrájené na proužky', 'Biltong', '🥩'),
    # Amerika
    'USA': ('Hamburger', 'placka z mletého hovězího masa v housce se zeleninou', 'Hamburger', '🍔'),
    'CAN': ('Javorový sirup', 'sladký sirup z mízy javoru, lije se na palačinky – javorový list má Kanada i na vlajce', 'Javorový sirup', '🍁'),
    'MEX': ('Taco', 'kukuřičná placka plněná masem, zeleninou a salsou', 'Taco', '🌮'),
    'CUB': ('Ropa vieja', 'trhané hovězí maso dušené s rajčaty a paprikou, k tomu rýže a fazole', 'Ropa vieja', '🍛'),
    'COL': ('Arepa', 'kukuřičná placka plněná sýrem, masem nebo fazolemi', 'Arepa', '🫓'),
    'VEN': ('Arepa', 'kukuřičná placka plněná sýrem, masem nebo fazolemi', 'Arepa', '🫓'),
    'PER': ('Ceviche', 'kousky syrové ryby naložené ve šťávě z limetek', 'Ceviche', '🐠'),
    'BRA': ('Feijoada', 'černé fazole dušené s masem, k tomu rýže a pomeranč', 'Feijoada', '🫘'),
    'ARG': ('Empanada', 'pečená taštička z těsta plněná masem, sýrem nebo zeleninou', 'Empanada', '🥟'),
    # Austrálie a Oceánie
    'AUS': ('Lamington', 'piškotové kostky namočené v čokoládě a obalené kokosem', 'Lamington', '🍰'),
    # Doplněno v kole 8 (státy, které ještě jídlo neměly)
    'ISL': ('Skyr', 'hustý mléčný výrobek podobný tvarohu, jí se lžičkou jako jogurt', 'Skyr', '🥣'),
    'MKD': ('Ajvar', 'pomazánka z pečených červených paprik a lilku', 'Ajvar', '🫑'),
    'ISR': ('Šakšuka', 'vajíčka zapečená v omáčce z rajčat a papriky', 'Šakšúka', '🍳'),
    'JOR': ('Mansaf', 'jehněčí maso vařené v kyselém jogurtu, podává se na velké míse s rýží', 'Mansaf', '🍖'),
    'SYR': ('Kibbeh', 'kuličky z mletého masa a pšeničného bulguru, smaží se nebo pečou', 'Kibbeh', '🧆'),
    'IRN': ('Gorme sabzi', 'dušené maso s bylinkami, fazolemi a sušenými limetkami, k tomu rýže', 'Gorme sabzi', '🍲'),
    'KAZ': ('Kumys', 'nápoj z kvašeného kobylího mléka – pijí ho kočovníci ve stepích', 'Kumys', '🥛'),
    'MNG': ('Búz', 'taštičky z těsta plněné mletým masem, vaří se v páře', 'Búz', '🥟'),
    'NPL': ('Momo', 'malé knedlíčky z těsta plněné masem nebo zeleninou, vaří se v páře', 'Momo', '🥟'),
    'LAO': ('Larb', 'salát z mletého masa s bylinkami a limetkovou šťávou', 'Larb', '🥗'),
    'SGP': ('Laksa', 'pálivá kokosová polévka se silnými rýžovými nudlemi', 'Laksa', '🍜'),
    'TUN': ('Harissa', 'pálivá pasta z chilli papriček, česneku a koření – přidává se skoro do všeho', 'Harissa', '🌶️'),
    'CMR': ('Ndolé', 'dušené listy hořké zeleniny s arašídy a masem nebo rybou', 'Ndolé', '🥬'),
    'UGA': ('Čapátí', 'tenká placka z mouky pečená na pánvi – jí se k omáčkám i jen tak', 'Čapátí', '🫓'),
    'GTM': ('Tamales', 'kukuřičné těsto s náplní zabalené do listů a uvařené v páře', 'Tamales', '🫔'),
    'SLV': ('Pupusa', 'kukuřičná placka plněná sýrem, fazolemi nebo masem', 'Pupusa', '🫓'),
    'CRI': ('Gallo pinto', 'rýže smíchaná s černými fazolemi – jí se i k snídani', 'Gallo pinto', '🍚'),
    'CHL': ('Curanto', 'mořské plody, maso a brambory upečené v jámě v zemi na rozpálených kamenech', 'Curanto', '🦪'),
    'URY': ('Dulce de leche', 'sladká karamelová pomazánka z mléka a cukru', 'Dulce de leche', '🍮'),
    'NZL': ('Pavlova', 'dort z křupavých upečených bílků se šlehačkou a ovocem', 'Pavlova', '🍰'),
    # Doplněno v kole 9
    'FIN': ('Leipäjuusto', 'pečený sýr, který vrže mezi zuby – Finové ho jedí s moruškovým džemem', 'Leipäjuusto', '🧀'),
    'EST': ('Kama', 'směs pražené mouky z ječmene, žita, ovsa a hrachu – míchá se s kefírem nebo jogurtem', 'Kama (jídlo)', '🥣'),
    'AZE': ('Dolma', 'listy vinné révy nebo zelenina plněné masem s rýží', 'Dolma', '🫑'),
    'LKA': ('Cejlonský čaj', 'černý čaj z hor Srí Lanky – ostrov se dřív jmenoval Cejlon', 'Cejlonský čaj', '🍵'),
    'PRK': ('Nengmjon', 'studená polévka z pohankových nudlí – jí se hlavně v létě', 'Nengmjon', '🍜'),
    'PRY': ('Maté', 'čaj z listů cesmíny, pije se z tykvičky kovovým brčkem', 'Maté', '🧉'),
    'MDA': ('Mamaliga', 'hustá kukuřičná kaše – podobná italské polentě', 'Polenta', '🌽'),
    'HRV': ('Kulen', 'pálivá klobása s paprikou ze Slavonie', 'Kulen', '🌭'),
    'PSX': ('Maklúba', 'rýže se zeleninou a masem, která se při podávání obrátí vzhůru nohama', 'Maklúba', '🍚'),
    # G002: další státy – jen jídla, která mají článek na české Wikipedii
    'SOM': ('Lahoh', 'tenká kvašená placka s dírkami, jí se ke snídani s medem, máslem nebo s masem', 'Lahoh', '🥞'),
    'JAM': ('Ackee se slanou rybou', 'žluté ovoce ackee povařené se solenou treskou, cibulí a paprikou – jamajské národní jídlo', 'Poddužák lahodný', '🐟'),
    'ZMB': ('Nšima', 'hustá kaše z kukuřičné mouky, jí se rukou s masem, rybou nebo zeleninou (v Keni se jí říká ugali)', 'Ugali', '🌽'),
    'MWI': ('Nsima', 'hustá kaše z kukuřičné mouky, jí se rukou s rybou z jezera Malawi nebo se zeleninou', 'Ugali', '🌽'),
    'ZWE': ('Sadza', 'hustá kaše z kukuřičné mouky, jí se rukou s masem a zeleninou', 'Ugali', '🌽'),
    'NIC': ('Gallo pinto', 'rýže smíchaná s fazolemi – jí se i k snídani', 'Gallo pinto', '🍚'),
    'KWT': ('Machbús', 'rýže s kořením, rajčaty a kuřecím, jehněčím masem nebo rybou', 'Makbús', '🍗'),
    'PNG': ('Ságo', 'škrob z kmene ságové palmy – peče se z něj placka nebo vaří lepivá kaše', 'Ságo', '🌴'),
    'TTO': ('Roti', 'tenká placka, do které se zabalí kari s kuřecím masem, bramborami nebo cizrnou', 'Roti', '🫓'),
    'NAM': ('Biltong', 'sušené ochucené maso nakrájené na proužky – svačina na cesty', 'Biltong', '🥩'),
}


# Kde se totéž jídlo běžně jí taky – v kvízu a v otázce dne se tyhle státy nenabízejí jako špatná odpověď
# (pirohy znají i na Slovensku, guláš i u nás) a karta jídla je vyjmenuje.
JINDE = {
    'CZE': ['SVK'], 'POL': ['SVK', 'UKR'], 'DEU': ['AUT', 'CHE'], 'HUN': ['CZE', 'SVK', 'AUT'], 'FRA': ['AUT'],
    'GBR': ['IRL'], 'BEL': ['NLD'], 'CHE': ['FRA'], 'DNK': ['NOR', 'SWE'], 'SWE': ['DNK', 'NOR', 'FIN'],
    'BLR': ['CZE', 'UKR', 'POL'], 'UKR': ['RUS', 'BLR', 'POL'], 'SRB': ['BIH', 'HRV'], 'BIH': ['SRB', 'TUR', 'BGR'],
    'BGR': ['SRB'], 'ROU': ['SRB', 'BIH', 'BGR', 'TUR', 'GRC', 'UKR'], 'GRC': ['TUR', 'CYP'], 'TUR': ['GRC', 'CYP'],
    'ARM': ['TUR', 'GEO', 'IRN', 'AZE'], 'IND': ['PAK', 'BGD', 'LKA', 'THA', 'MYS', 'JPN'], 'PAK': ['IND', 'BGD'],
    'IDN': ['MYS', 'SGP'], 'MYS': ['SGP', 'IDN'], 'LBN': ['EGY', 'ISR', 'SYR', 'JOR'], 'EGY': ['LBN', 'ISR', 'SYR', 'JOR'],
    'MAR': ['DZA', 'TUN'], 'DZA': ['MAR', 'TUN'], 'NGA': ['GHA', 'SEN'], 'GHA': ['NGA', 'CIV'], 'KEN': ['TZA', 'ZMB', 'MWI', 'ZWE'], 'TZA': ['KEN', 'ZMB', 'MWI', 'ZWE'],
    'USA': ['CAN'], 'CAN': ['USA'], 'COL': ['VEN'], 'VEN': ['COL'], 'PER': ['ECU', 'MEX', 'CHL'],
    'ARG': ['CHL', 'URY', 'BOL', 'COL', 'VEN', 'PER', 'ESP'],
    'MKD': ['SRB', 'BIH', 'HRV', 'MNE'], 'ISR': ['TUN', 'LBY', 'MAR', 'DZA', 'EGY'], 'JOR': ['PSX', 'SAU'], 'SYR': ['LBN', 'IRQ'],
    'KAZ': ['KGZ', 'MNG'], 'NPL': ['BTN', 'IND'], 'LAO': ['THA'], 'SGP': ['MYS', 'IDN'], 'TUN': ['DZA', 'MAR', 'LBY'],
    'UGA': ['KEN', 'TZA', 'IND'], 'GTM': ['MEX', 'HND', 'SLV'], 'SLV': ['HND'], 'CRI': ['NIC'], 'CHL': ['ARG'],
    'URY': ['ARG', 'PRY'], 'NZL': ['AUS'],
    'AZE': ['TUR', 'ARM', 'GRC', 'IRN'], 'PRK': ['KOR'], 'KOR': ['PRK'], 'UZB': ['KAZ', 'KGZ', 'TJK', 'TKM'], 'PRY': ['ARG', 'URY', 'BRA'], 'MDA': ['ROU', 'ITA'], 'HRV': ['SRB'],
    'PSX': ['JOR', 'SYR', 'LBN'],
    'SOM': ['YEM', 'DJI', 'ETH'], 'ZMB': ['MWI', 'ZWE', 'KEN', 'TZA'], 'MWI': ['ZMB', 'ZWE', 'KEN', 'TZA'], 'ZWE': ['ZMB', 'MWI', 'KEN', 'TZA'],
    'NIC': ['CRI'], 'KWT': ['SAU', 'QAT', 'BHR', 'ARE', 'OMN'], 'SAU': ['KWT', 'QAT', 'BHR', 'ARE', 'OMN', 'YEM'], 'PNG': ['IDN', 'MYS'],
    'TTO': ['GUY', 'IND'], 'NAM': ['ZAF', 'BWA'], 'ZAF': ['NAM', 'BWA'],
}


def stahni(url):
    for pokus in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429 or pokus == 4:
                raise
            time.sleep(int(e.headers.get('Retry-After') or 10) + 2)
    return None


def over_clanky(nazvy):
    """Vrátí {původní název: konečný název článku}; chybějící články skončí chybou."""
    vysledek = {}
    nazvy = sorted(set(nazvy))
    for i in range(0, len(nazvy), 40):
        cast = nazvy[i:i + 40]
        d = stahni('https://cs.wikipedia.org/w/api.php?' + urllib.parse.urlencode(
            {'action': 'query', 'titles': '|'.join(cast), 'redirects': 1, 'format': 'json', 'formatversion': 2}))
        q = d['query']
        presmerovani = {r['from']: r['to'] for r in q.get('normalized', []) + q.get('redirects', [])}
        chybi = {p['title'] for p in q['pages'] if p.get('missing')}
        for n in cast:
            cil = n
            for _ in range(3):  # normalizace → přesměrování
                cil = presmerovani.get(cil, cil)
            if cil in chybi:
                raise SystemExit(f'Na české Wikipedii chybí článek: {n}')
            vysledek[n] = cil
        time.sleep(1)
    return vysledek


def main():
    popisky = {f['properties']['id']: f['geometry']['coordinates'] for f in json.loads((ROOT / 'data' / 'staty_popisky.json').read_text())['features']}
    clanky = over_clanky(j[2] for j in JIDLA.values())
    features = []
    for i, (kod, (nazev, popis, clanek, ikona)) in enumerate(JIDLA.items()):
        if kod not in popisky:
            raise SystemExit(f'Stát {kod} nemá v staty_popisky.json bod popisku')
        vlastnosti = {'jid': i, 'id': kod, 'n': nazev, 'popis': popis, 'wiki': clanky[clanek], 'ikona': ikona}
        if JINDE.get(kod):
            vlastnosti['jinde'] = JINDE[kod]
        features.append({'type': 'Feature', 'properties': vlastnosti, 'geometry': {'type': 'Point', 'coordinates': popisky[kod]}})
    (ROOT / 'data' / 'jidla.json').write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(len(features), 'jídel →', ROOT / 'data' / 'jidla.json')


if __name__ == '__main__':
    main()
