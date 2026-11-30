// Anglické názvy států: z Natural Earth (staty_info.json → en), zkratky rozepsané celé
// a tam, kde se v angličtině běžně říká jinak, ten běžný název.
const OPRAVY = {
  SDS: 'South Sudan', COD: 'Democratic Republic of the Congo', CAF: 'Central African Republic', DOM: 'Dominican Republic',
  SWZ: 'Eswatini', BIH: 'Bosnia and Herzegovina', GNQ: 'Equatorial Guinea', MHL: 'Marshall Islands',
  VCT: 'Saint Vincent and the Grenadines', ATG: 'Antigua and Barbuda', KNA: 'Saint Kitts and Nevis', SLB: 'Solomon Islands',
  USA: 'United States', CIV: 'Ivory Coast', TLS: 'East Timor', CPV: 'Cape Verde',
};

export const anglicky = (id, s) => OPRAVY[id] || s?.en || null;

// Liší se anglický název od českého natolik, že má smysl ho učit? („Venezuela“ = „Venezuela“ ne.)
const bezDiakritiky = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '');
export const jinakAnglicky = (id, s) => {
  const en = anglicky(id, s);
  return !!en && !!s?.name && bezDiakritiky(en) !== bezDiakritiky(s.name);
};
