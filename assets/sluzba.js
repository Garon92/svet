// Adresa služby Glóbusu (Cloudflare Worker, tools/sluzba): názvy písní z vysílání rádií (Teď hraje) a skutečná letadla.
// Prázdná = služba zatím není nasazená: Teď hraje pak jen u platforem rádií a serverů, které dovolí přímé čtení,
// a letový provoz jen jako ukázka. Adresa končí lomítkem (https://…workers.dev/).
const PRIMO_SLUZBA = 'https://globus-sluzba.garon92.workers.dev/';
// Na garon.cz/svet/ služba přímo neodpovídá, data z ní tam předává garon.cz samo.
export const SLUZBA = globalThis.location?.hostname === 'garon.cz' ? 'https://garon.cz/svet/sluzba/' : PRIMO_SLUZBA;
// Vrstva Webkamery: volné kamery z data/kamery.json vždycky, kamery Windy přes službu, když má klíč Windy Webcams API
// (tajemství WINDY_KEY – uloží ho tools/sluzba/klic-windy.sh; bez klíče služba odpoví 503 a vrstva je ukáže jen volné).
export const KAMERY = true;
