// Karty zdí, plotů, branek a vrat.
import { druhyPlotu } from './ploty-zeme.js?v=e7a19b01';

const popisy = {
  omitka:'Zeď z cihel nebo tvárnic pokrytá omítkou. Omítka ji chrání před deštěm.',
  tvarnice:'Tvárnice jsou velké kvádry z betonu. Zeď z nich roste rychleji než z malých cihel.',
  cihla:'Všimni si, že spáry mezi cihlami nejsou přesně nad sebou. Díky tomu zeď lépe drží.',
  hlina:'Hlína smíchaná se slámou a vodou na slunci uschne a ztvrdne. Po deštích se zeď musí opravovat.',
  kamen:'Kameny do sebe musí dobře zapadat. Některé takové zdi drží i bez malty.',
  dilce:'Betonové desky se zasunou mezi sloupky jako do stavebnice.',
  zidka:'Nízká zídka nic neskrývá. Jen ukazuje, kde končí ulice a začíná zahrada.',
  zidkaMriz:'Dole je zídka a nahoře mříž. Dovnitř je vidět, ale přelézt ji není snadné.',
  zidkaPlanky:'Zídka drží dřevěné plaňky dál od mokré země, aby nehnily.',
  plech:'Plech je ohnutý do vln. Rovný plát by se snadno prohnul.',
  vlnity:'Vlny dělají z tenkého plechu pevnou desku. Zkus stejně poskládat list papíru.',
  prkna:'Prkna stojí těsně vedle sebe, aby přes ně nebylo vidět. Natřené dřevo vydrží déle.',
  lamely:'Hotové dřevěné dílce se zasunou mezi sloupky. Skrz plot skoro není vidět.',
  zaluzie:'Mezi vodorovnými lištami projde vzduch i trochu světla.',
  planky:'Ze špičky plaňky rychle steče voda. Dřevo potom pomaleji hnije.',
  rakos:'Rákos i bambus rychle rostou, a tak se z nich dá plot postavit snadno.',
  mriz:'Na svislých tyčích není kam stoupnout, a proto se špatně přelézají.',
  panely:'Drátěné dílce jsou na několika místech prolomené. Ohyby je zpevňují.',
  pletivo:'Dráty jsou do sebe zapletené. Psa pletivo zastaví, ale ježek si pod ním cestu často najde.',
  zivy:'Řada keřů, které se pravidelně stříhají. Ptáci v nich rádi hnízdí.',
  branka:'Brankou se chodí k domu. Projít můžeš i ty.',
  vrata:'Vraty projede na dvůr auto. Projít můžeš i ty.',
};
const ostatni = { wall:'Zídka', retaining_wall:'Opěrná zeď', city_wall:'Hradební zeď', railing:'Zábradlí' };

const vjezdy = {
  asphalt:'Asfalt je směs kamínků a lepkavé hmoty z ropy. Pokládá se horký, a než vystydne, uválcuje se.',
  concrete:'Beton se nalije měkký jako kaše a pak ztvrdne. Spáry v něm lidé nechávají schválně, aby nepopraskal.',
  paving_stones:'Dlažební kostky leží v písku bez lepidla. Když se jedna rozbije, dá se vyměnit.',
  gravel:'Mezi kamínky proteče voda do země, a tak na štěrku nezůstanou velké louže.',
  dirt:'Kola tu hlínu udusala tak, že na ní tráva neroste.',
};
export function popisVjezdu({ povrch, foto }) {
  return { id:'vjezd', nazev:'Vjezd k domu', popis:vjezdy[povrch] || 'Tudy se jezdí z ulice až k domu.',
    puvod:foto ? 'Zpevněné místo před domem je vidět na leteckém snímku. Šířku a povrch hra odhaduje.' :
      'Tady hra jen odhaduje. Vychází z místa kolem domu a z toho, kolik aut v zemi mají. Ve skutečnosti tu vjezd být nemusí.' };
}

export function popisPlotu({ typ, odhad }) {
  return { id:'oploceni', nazev:typ === 'branka' ? 'Branka' : typ === 'vrata' ? 'Vrata' : druhyPlotu[typ]?.jmeno || ostatni[typ] || 'Oplocení',
    popis:popisy[typ] || 'Plot může oddělovat zahradu od ulice nebo chránit hřiště.',
    puvod:odhad ? 'Tady hra jen odhaduje. Hranice zahrady vybrala podle okolních domů a druh plotu podle toho, jaké se v zemi stavějí. Ve skutečnosti tu být nemusí. Projdeš brankou nebo vraty.' :
      'Oplocení je v mapě. Výšku, barvu a mezery pro branky hra odhaduje.' };
}
