// Jazykové rodiny na mapě: státy obarvené podle rodiny, do které patří jejich hlavní jazyk – slovanské,
// románské, germánské… Příbuzné jazyky mají podobná slova (třeba „matka“ – mama, mother, Mutter, madre).
export const RODINY = {
  slovanske: ['Slovanské', '#e8743b', 'čeština, slovenština, polština, ruština, ukrajinština, srbština, chorvatština, bulharština…'],
  romanske: ['Románské', '#4fb3ff', 'francouzština, španělština, italština, portugalština, rumunština – pocházejí z latiny'],
  germanske: ['Germánské', '#5be37d', 'angličtina, němčina, nizozemština, švédština, norština, dánština, islandština'],
  ugrofinske: ['Ugrofinské', '#b06bff', 'maďarština, finština, estonština'],
  turkicke: ['Turkické', '#ffd54a', 'turečtina, ázerbájdžánština, kazaština, uzbečtina, turkmenština, kyrgyzština'],
  semitske: ['Semitské a další afroasijské', '#c9a27e', 'arabština, hebrejština, amharština, somálština'],
  indoiranske: ['Indoíránské', '#ff7eb6', 'hindština, urdština, bengálština, perština, paštština, nepálština'],
  cinskotibetske: ['Čínsko-tibetské', '#ff5d5d', 'čínština, barmština, tibetština'],
  austronesske: ['Austronéské', '#6ad1e3', 'indonéština, malajština, filipínština, maorština, malgaština'],
  ostatni: ['Jiné rodiny', '#9aa3ad', 'japonština, korejština, vietnamština, thajština, gruzínština, baltské jazyky, řečtina, albánština, arménština…'],
};
const JAZYK_RODINA = {
  'čeština': 'slovanske', 'slovenština': 'slovanske', 'polština': 'slovanske', 'ruština': 'slovanske', 'ukrajinština': 'slovanske', 'běloruština': 'slovanske',
  'srbština': 'slovanske', 'chorvatština': 'slovanske', 'bosenština': 'slovanske', 'slovinština': 'slovanske', 'bulharština': 'slovanske', 'makedonština': 'slovanske', 'černohorština': 'slovanske',
  'francouzština': 'romanske', 'španělština': 'romanske', 'italština': 'romanske', 'portugalština': 'romanske', 'rumunština': 'romanske', 'katalánština': 'romanske',
  'angličtina': 'germanske', 'britská angličtina': 'germanske', 'němčina': 'germanske', 'nizozemština': 'germanske', 'švédština': 'germanske', 'norština': 'germanske',
  'dánština': 'germanske', 'islandština': 'germanske', 'lucemburština': 'germanske', 'afrikánština': 'germanske',
  'maďarština': 'ugrofinske', 'finština': 'ugrofinske', 'estonština': 'ugrofinske',
  'turečtina': 'turkicke', 'ázerbájdžánština': 'turkicke', 'kazaština': 'turkicke', 'uzbečtina': 'turkicke', 'turkmenština': 'turkicke', 'kyrgyzština': 'turkicke',
  'arabština': 'semitske', 'hebrejština': 'semitske', 'amharština': 'semitske', 'somálština': 'semitske', 'tigriňa': 'semitske', 'maltština': 'semitske',
  'hindština': 'indoiranske', 'urdština': 'indoiranske', 'bengálština': 'indoiranske', 'perština': 'indoiranske', 'paštština': 'indoiranske', 'nepálština': 'indoiranske',
  'tádžičtina': 'indoiranske', 'sinhálština': 'indoiranske', 'maledivština': 'indoiranske',
  Putonghua: 'cinskotibetske', 'čínština': 'cinskotibetske', 'barmština': 'cinskotibetske', 'dzongkha': 'cinskotibetske', 'kantonština': 'cinskotibetske',
  'indonéština': 'austronesske', 'malajština': 'austronesske', 'filipínština': 'austronesske', 'malgaština': 'austronesske', 'samojština': 'austronesske', 'tonžština': 'austronesske',
  'maorština': 'austronesske', 'tetumština': 'austronesske',
  // Jazyky z „jiných rodin“ uvedené jako hlavní – jinak by se stát obarvil podle druhého jazyka v seznamu.
  'řečtina': 'ostatni', 'albánština': 'ostatni', 'tamilština': 'ostatni', 'svahilština': 'ostatni', 'kirundi': 'ostatni', 'rwandština': 'ostatni',
  'komorština': 'ostatni', 'tigrajština': 'semitske',
  // Kreolštiny vzniklé z francouzštiny (Haiti, Seychely) – na mapě s románskými jazyky, ze kterých mají většinu slov.
  'haitská kreolština': 'romanske', 'seychelská kreolština': 'romanske',
};

export function rodinaStatu(s) {
  for (const j of s?.jazyky || []) if (JAZYK_RODINA[j]) return JAZYK_RODINA[j];
  return s?.jazyky?.length ? 'ostatni' : null;
}

class JazykoveRodiny {
  constructor({ map, info, prvniPopisek, zobrazStav }) {
    this.map = map;
    this.info = info;
    this.prvniPopisek = prvniPopisek;
    this.zobrazStav = zobrazStav;
    this.obarveno = false;
  }

  pridej() {
    if (this.map.getLayer('jazykove-rodiny')) return;
    const barvy = ['match', ['coalesce', ['feature-state', 'rodina'], ''], ...Object.entries(RODINY).flatMap(([k, [, barva]]) => [k, barva]), 'rgba(0,0,0,0)'];
    this.map.addLayer({ id: 'jazykove-rodiny', type: 'fill', source: 'staty', paint: { 'fill-color': barvy, 'fill-opacity': 0.6 } },
      this.map.getLayer(this.prvniPopisek) ? this.prvniPopisek : undefined);
  }

  obarvi() {
    if (this.obarveno) return;
    for (const [id, s] of Object.entries(this.info())) {
      const r = rodinaStatu(s);
      if (r) this.map.setFeatureState({ source: 'staty', id }, { rodina: r });
    }
    this.obarveno = true;
  }

  nastav(zap) {
    if (!zap) {
      if (this.map.getLayer('jazykove-rodiny')) this.map.setLayoutProperty('jazykove-rodiny', 'visibility', 'none');
      return;
    }
    this.pridej();
    this.obarvi();
    this.map.setLayoutProperty('jazykove-rodiny', 'visibility', 'visible');
    this.zobrazStav?.('🗣️ Stejná barva = příbuzné jazyky. Čeština patří mezi slovanské – proto rozumíme slovensky a trochu i polsky.', 7000);
  }
}

export function vytvor(api) {
  return new JazykoveRodiny(api);
}
