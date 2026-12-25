# Voda, vlny a pláže

Hladina se počítá pro celý svět stejně. Rozhoduje hloubka, šířka vodní plochy, vítr
a skutečná barva místa na leteckém snímku. Vlny a příboj jsou odhad, jejich
výšku v daný den hra nezná.

## Vlny

[vlnobiti.js](../assets/planeta/vlnobiti.js) sečte při startu tisíce vln různých délek a směrů
do jedné dlaždice, která na sebe navazuje. Nese sklon a výšku hladiny. Shader ji čte
ve dvou velikostech a natočeních, a tak se vzor neopakuje. Dřív hladinu tvořily tři
pravidelné vlny a z výšky kreslily mřížku.

Vlna potřebuje rozběh. Pro každé místo na vodě hra v šestnácti směrech změří, jak daleko
je pevnina, nejvýš do jednoho kilometru. V kanálu a v uzavřeném přístavu tak zůstane
hladina klidná, na širém moři se rozvlní naplno. Za okrajem světa voda pokračuje.

| Místo | Rozběh |
| --- | --- |
| Kanál široký 32 m | 0,16 |
| Uzavřený přístav | 0,20 |
| Řeka široká 200 m | 0,27 |
| Rovné pobřeží | 0,58 |
| Širé moře | 1,00 |

## Příboj a pláž

- **Vlna na břehu** vyběhne na písek a zase steče, na každém kusu pláže v jinou chvíli.
- **Pěna** je u hřebene souvislá a za ním se trhá do krajky. Kde je oko krajky menší než pár bodů obrazu,
  nahradí ji průměrná bělost, jinak by z výšky zrnila.
- **Mělčina** má barvu písku ze snímku, a tak je u bílé pláže světlá a u černé tmavá.
- **Mokrý písek** u čáry vody je tmavší a mírně se leskne. Sníh z něj vlny spláchnou.
- **Kde příboj není:** v kanálu, v přístavu, na jezeře, v laguně s rovným dnem
  a na zamrzlém moři.

Hráč i zvířata se dál řídí klidnou hladinou, pohyb vln je jen kresba.

## Kontrola

[Test](../tools/test_planeta_vlnobiti.mjs) hlídá, že dlaždice navazuje, že žádná jednotlivá
vlna nenese víc než 12 % vlnění a že rozběh odpovídá tabulce. V prosinci 2026 jsme
starou a novou vodu porovnali na snímcích ze Suvy, Rio de Janeira, Malediv, Thajska,
Cornwallu, Islandu, Stockholmu, Curychu a Geirangeru. Čas grafiky se v Riu a Curychu
změnil nejvýš o 3 %.
