// Mapa popisuje totéž různými slovy: cihla je brick, bricks i red_brick, sedlová střecha gabled,
// pitched i double_pitch. Tady každá hodnota dostane podobu, kterou zná zbytek hry. Co by mohlo
// znamenat víc věcí, zůstane bez hodnoty a rozhodne odhad podle okolí.
const seznam = zapis => new Map(Object.entries(zapis).flatMap(([k, v]) => v.split(' ').map(q => [q, k])));

const staviva = seznam({
  brick: 'brick bricks red_brick clay_brick brickwork',
  stone: 'stone stones sandstone limestone granite marble slate flint basalt tuff travertine natural_stone rock',
  plaster: 'plaster plastered stucco faux-stucco render rendered roughcast pebbledash pebble_dash',
  concrete: 'concrete reinforced_concrete cement beton precast_concrete',
  panels: 'panels panel concrete_panels',
  cement_block: 'cement_block cement_blocks concrete_block concrete_blocks breeze_block cinder_block hollow_block',
  glass: 'glass mirror curtain_wall',
  wood: 'wood wooden log logs weatherboard clapboard shingle shingles planks vinyl vinyl_siding siding',
  timber: 'timber',
  metal: 'metal steel tin iron zinc copper aluminium aluminum metal_plates metal_sheet sheet_metal corrugated_iron corrugated_metal sandwich_panels metal_panels',
  mud: 'mud clay adobe loam cob earth rammed_earth mud_brick mudbrick',
  timber_framing: 'timber_framing timber_framed half-timbered half_timbered timber_frame',
});
const strechy = seznam({
  flat: 'flat terrace',
  gabled: 'gabled gable pitched double_pitch side_gabled cross_gabled double_saltbox',
  hipped: 'hipped side_hipped quadruple_saltbox hipped_roof',
  pyramidal: 'pyramidal pyramid cone conical spire tented',
  'half-hipped': 'half-hipped half_hipped side_half-hipped hipped-and-gabled gabled-and-hipped',
  mansard: 'mansard flat_mansard',
  gambrel: 'gambrel',
  skillion: 'skillion monopitch mono_pitched lean_to lean-to',
  saltbox: 'saltbox',
  round: 'round barrel barrel_vault curved vault vaulted arched',
  dome: 'dome half-dome',
  onion: 'onion',
});
const druhy = seznam({
  terrace: 'terrace_house terraced_house terraced row_house rowhouse townhouse',
  apartments: 'apartment tenement condominium condo block_of_flats',
  semidetached_house: 'semi-detached semi_detached semidetached semi duplex',
  house: 'family_house single_family_house single_family dwelling_house cottage',
  farm: 'farmhouse farm_house homestead',
  cabin: 'allotment_house summer_house chalet',
  residential: 'housing dwelling',
  office: 'offices office_building',
  retail: 'shops store',
  school: 'educational primary_school secondary_school high_school',
  mosque: 'masjid',
  warehouse: 'storage depot',
  industrial: 'factory workshop works',
  greenhouse: 'glasshouse greenhouse_horticulture',
});
const smisene = new Set(['mixed_use', 'mixed', 'multipurpose', 'multi_purpose']);

const prvni = v => typeof v === 'string' && v.length < 90 ? v.split(';')[0].trim().toLowerCase().replaceAll(' ', '_') : '';
const slovo = v => /^[a-z_-]{2,43}$/.test(v) ? v : undefined;

// U neznámého staviva nebo tvaru je lepší odhad než cizí slovo, se kterým by si pravidla neporadila.
export const stavivo = v => staviva.get(prvni(v));
export const tvarStrechy = v => strechy.get(prvni(v));
// Účel může být jakýkoli, pravidla si z něj vyberou. U domu s byty i obchody rozhodují byty.
export function druhStavby(v) {
  const a = prvni(v), b = druhy.get(a) || slovo(a);
  return smisene.has(a) ? 'residential' : b;
}
// Dole obchody, nahoře byty.
export const smisenyDum = v => {
  const a = typeof v === 'string' ? v.toLowerCase().split(';').map(q => q.trim()) : [];
  return smisene.has(a[0]) || a.length > 1 && a.some(q => q === 'retail' || q === 'commercial') && a.some(q => q === 'residential' || q === 'apartments');
};

// Rok stavby píše mapa jako 1905, 1905-04, 1930s, ~1880, C19, mid C18 nebo before 1900.
const pulka = { early: 15, mid: 50, late: 85 };
export function rokStavby(v) {
  const t = String(v ?? '').trim().toLowerCase();
  if (!t || t.length > 40) return;
  const stoleti = /^(?:(early|mid|late)[ -])?(?:c(\d{1,2})|(\d{1,2})(?:st|nd|rd|th) century)$/.exec(t);
  const m = stoleti ? null : /^(before |after |~|c\.? ?|ca\.? ?|circa )?(\d{4})(s)?(?:$|[^\d])/.exec(t);
  const rok = stoleti ? (stoleti[2] || stoleti[3]) * 100 - 100 + (pulka[stoleti[1]] || 50) :
    m ? +m[2] + (m[3] ? 5 : m[1] === 'before ' ? -20 : 0) : 0;
  if (rok >= 800 && rok <= 2035) return rok;
}
