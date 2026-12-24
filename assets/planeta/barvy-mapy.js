// Barvy zdí a střech, jak je zapisují mapaři: názvem („cream“, „light brown“) nebo kódem.
// Název je vzorník obrazovky, ne nátěr: „blue“ by byl svítící modrý dům. Hlavní odstíny
// jsou proto střed z kódů, které mapaři odečetli z fotek (tools/build_planeta_omitky.mjs).
const natery = {};
for (const [skupina, seznam] of Object.entries({
  bile: 'white:f2eee6 snow:f4f1ec ivory:f1ecdc whitesmoke:eae8e3 ghostwhite:eceaea floralwhite:f3ede0 seashell:f2e9e0 mintcream:e7ece6 azure:e2e9e9 aliceblue:e2e8eb honeydew:e4eade linen:ece3d6 oldlace:f0e7d4 antiquewhite:ebdcc6',
  bezove: 'beige:e2d3b7 cream:efe4c6 bisque:ecd3b2 papayawhip:f0e0c4 blanchedalmond:efdcbc moccasin:ecd3a4 navajowhite:e8cc9c peachpuff:ecc8a8 peach:ecc4a4 wheat:e3cea0 cornsilk:f0e8c8 lemonchiffon:efe6bd lightyellow:f1e9c4 lightgoldenrodyellow:ece5be tan:cbaf88 burlywood:d6b88a sandybrown:d8a877 sand:d9bf91 sandstone:d3b98f limestone:dccfb0 khaki:d8cb96 darkkhaki:b5aa74 palegoldenrod:e6dcaf almond:ead9c0 vanilla:efe3bd',
  zlute: 'yellow:ebcb85 lemon:ecdf9c gold:dcb75c goldenrod:c79a49 darkgoldenrod:a67f3a mustard:c49b45 orange:db9a67 darkorange:c9743f orangered:c05a3c',
  cervene: 'red:ab5748 darkred:7f3b35 maroon:743c39 firebrick:97413a crimson:9d3f45 indianred:b0645c brick:a5694f brickred:9b4f3e terracotta:c4714f tomato:c3634d coral:d58569 lightcoral:d58d81 salmon:dc9b85 darksalmon:d59a80 lightsalmon:e4ae93 rosewood:7a4744 burgundy:713a41 rust:9d5636 copper:7fa08f',
  hnede: 'brown:8d6c52 saddlebrown:7f5334 sienna:965c40 chocolate:9c6240 peru:b5875c rosybrown:b39088',
  ruzove: 'pink:e1b0a7 lightpink:e7c7c0 hotpink:cd8593 deeppink:b8647e rose:d9a39c mistyrose:ecd6cd lavenderblush:eddfdf fuchsia:ac6a8c magenta:ac6a8c palevioletred:bf8493',
  fialove: 'purple:9486a0 indigo:5d5779 violet:b194b4 plum:bca1be orchid:b286ab lilac:bfabca lavender:d9d6e0 thistle:cec0ce blueviolet:7c6b9b darkviolet:745d8c mediumpurple:8d81aa slateblue:716c99',
  modre: 'blue:6682a3 navy:414e6a darkblue:44546f midnightblue:3f475f mediumblue:4f6f9b royalblue:5f7fab dodgerblue:6e9bc0 deepskyblue:7eaec8 skyblue:a5c2d1 lightskyblue:a9c5d5 lightblue:b8ccd4 powderblue:bccfd3 steelblue:6d8ca6 cornflowerblue:7f9abd lightsteelblue:b4c0ce cadetblue:7d9a9d aqua:8dbdc0 cyan:8dbdc0 lightcyan:d1e1e0 turquoise:7fb1aa mediumturquoise:82b3b0 darkturquoise:6fa3a6 paleturquoise:b5cfcb teal:5f9190 darkcyan:55837f aquamarine:a3cab7 mediumaquamarine:88b39f',
  zelene: 'green:86ab88 darkgreen:4a684f forestgreen:577e58 limegreen:80ab6e lime:a6c26f lightgreen:b3cba3 palegreen:b8cfab mint:bfd6c6 yellowgreen:a8b56d greenyellow:c2cc84 olive:85824f olivedrab:7d8851 darkolivegreen:5e6a47 darkseagreen:9ab194 seagreen:5e8a71 mediumseagreen:73a084 lightseagreen:6da29d springgreen:93c09b',
  sede: 'gainsboro:d6d4cf lightgray:cfcdc8 silver:b8bbba gray:a09f9a darkgray:6c6e70 dimgray:6b6a68 black:383736 slategray:6f7982 lightslategray:7f8993 darkslategray:42524f slate:63676d graphite:4a4b4d charcoal:45464a anthracite:45484c anthrazit:45484c concrete:bdb8ae',
})) for (const q of seznam.split(' ')) { const [jmeno, barva] = q.split(':'); natery[jmeno] = [Number.parseInt(barva, 16), skupina]; }

// Kódy čistých barev obrazovky. Kdo zapsal #0000ff, myslel stejný modrý dům jako „blue“.
const vzornik = { ff0000: 'red', '00ff00': 'lime', '0000ff': 'blue', ffff00: 'yellow', '00ffff': 'aqua', ff00ff: 'fuchsia', ffa500: 'orange', ff8c00: 'darkorange', ff4500: 'orangered',
  '008000': 'green', '006400': 'darkgreen', 800000: 'maroon', '000080': 'navy', '00008b': 'darkblue', 800080: 'purple', '008080': 'teal', 808000: 'olive', b22222: 'firebrick', '8b0000': 'darkred', a52a2a: 'brown',
  dc143c: 'crimson', ff6347: 'tomato', ff7f50: 'coral', ffd700: 'gold', ffc0cb: 'pink', ff69b4: 'hotpink', ff1493: 'deeppink', '32cd32': 'limegreen', '228b22': 'forestgreen', '9acd32': 'yellowgreen', adff2f: 'greenyellow',
  '1e90ff': 'dodgerblue', '4169e1': 'royalblue', '00bfff': 'deepskyblue', '40e0d0': 'turquoise', ee82ee: 'violet', '4b0082': 'indigo' };
const preklepy = { biege: 'beige', beigey: 'beige', bege: 'beige', creme: 'cream', crem: 'cream', crema: 'cream', mocassin: 'moccasin', blanco: 'white', branco: 'white', blanc: 'white', bianco: 'white', 'weiß': 'white', wight: 'white', 'off white': 'ivory',
  gris: 'gray', cinza: 'gray', rojo: 'red', vermelho: 'red', rot: 'red', amarillo: 'yellow', amarelo: 'yellow', azul: 'blue', verde: 'green', naranja: 'orange', marron: 'brown', 'red brick': 'brickred', 'brick red': 'brickred', 'falun red': 'darkred', bricks: 'brick', zwart: 'black' };
// Na střeše znamená „red“ pálenou tašku a „grey“ břidlici, beton nebo plech.
const strechy = { white: 0xe3e1db, gray: 0x868788, lightgray: 0xbfbfbc, silver: 0xb4b8ba, darkgray: 0x595c60, dimgray: 0x636567, black: 0x3e3e40,
  red: 0xb06150, maroon: 0x7d453f, firebrick: 0x9d4b3c, tomato: 0xba6249, salmon: 0xc98a73, orange: 0xc68560, brown: 0x856a57, green: 0x739a7d, blue: 0x647c95 };
export const smichej = (a, b, k) => [16, 8, 0].reduce((s, q) => s * 256 + Math.round((a >> q & 255) * (1 - k) + (b >> q & 255) * k), 0);

function podleNazvu(jmeno, strecha) {
  let k = jmeno.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/grey/g, 'gray');
  if (Object.hasOwn(preklepy, k)) k = preklepy[k];
  const cele = k.replace(/ /g, '');
  if (strecha && Object.hasOwn(strechy, cele)) return strechy[cele];
  if (Object.hasOwn(natery, cele)) return natery[cele][0];
  const m = /^(light|pale|bright|dark|deep|dull) ?([a-z]+)$/.exec(k), zaklad = m && Object.hasOwn(natery, m[2]) && natery[m[2]];
  if (!zaklad) return undefined;
  return m[1] === 'light' || m[1] === 'pale' ? smichej(zaklad[0], 0xf4efe4, .45) : m[1] === 'dark' || m[1] === 'deep' ? smichej(zaklad[0], 0x2a2624, .32) : zaklad[0];
}

// Vrátí číslo barvy, nebo undefined, když zápis nedává smysl. U „white;brown“ platí první barva.
export function barvaZMapy(text, strecha = false) {
  const k = String(text ?? '').toLowerCase().split(/[;,/]/)[0].trim();
  if (!k || k.length > 40) return undefined;
  const kod = /^#?([0-9a-f]{6})(?:ff)?$/.exec(k)?.[1] || /^#([0-9a-f]{3})$/.exec(k)?.[1].replace(/./g, '$&$&');
  if (kod && !vzornik[kod]) return Number.parseInt(kod, 16);
  return podleNazvu(kod ? vzornik[kod] : k, strecha);
}
