// Adresa služby Glóbu (Cloudflare Worker, tools/sluzba): názvy písní z vysílání rádií (Teď hraje) a skutečná letadla.
// Prázdná = služba zatím není nasazená: Teď hraje pak jen u platforem rádií a serverů, které dovolí přímé čtení,
// a letový provoz jen jako ukázka. Adresa končí lomítkem (https://…workers.dev/).
export const SLUZBA = 'https://globus-sluzba.garon92.workers.dev/';
// Webkamery potřebují ve službě klíč Windy Webcams API (tajemství WINDY_KEY) – true, až tam bude.
export const KAMERY = false;
