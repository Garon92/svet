// Krátká legenda má stejné zkratky jako panel. Jednorázové akce lze
// spustit přímo z ní, pohyb vyžadující držení ovladače je jen vysvětlený.
export function napoveda(obsah,prvek,puvod,spust) {
  obsah.className='zp-navod';
  function skupina(nazev) {
    const skupina=prvek('div','');
    skupina.append(prvek('h3',nazev));
    obsah.append(skupina);
    return (klavesa,nazev,tip,akce)=>{
      const polozka=prvek(akce?'button':'div','');
      if(akce) {
        polozka.type='button';
        polozka.dataset.povel=akce;
        polozka.onclick=()=>spust(akce);
      }
      const text=prvek('div','');
      text.append(prvek('b',nazev));
      if(tip)text.append(prvek('small',tip));
      polozka.append(prvek('kbd',klavesa),text);
      skupina.append(polozka);
    };
  }
  const pohyb=skupina('Pěšky a ve vzduchu');
  pohyb('WASD','Pohyb','Šipky nebo kolečko vlevo. Táhni po krajině pro rozhlížení.');
  pohyb('Shift','Sprint a rychlý let','Drž klávesu. Na obrazovce klepni pro zapnutí i vypnutí.');
  pohyb('Mezera','Skok','Na zemi použij tlačítko Skok.');
  pohyb('J','Jetpack','Vzlétnout a přistát. Nad vodou zůstaneš ve vzduchu.','raketa');
  pohyb('E / Q','Výš a níž','Za letu přidrž šipku výš nebo dolů. Stoupat můžeš i mezerníkem.');
  pohyb('U','Přejít na ulici','K nejbližší volné pěší cestě.','ulice');

  const auto=skupina('Řízení auta');
  auto('E','Nastoupit nebo vystoupit','Přijdi k autu a zvol Nastoupit. Při vystoupení auto zaparkuje.','auto');
  auto('W / S','Plyn a couvání','Posuň kolečko nahoru nebo dolů. Shift zvýší rychlost.');
  auto('A / D','Zatáčení','Pohni kolečkem doleva nebo doprava.');
  auto('Mezera','Brzda','Přidrž mezerník nebo tlačítko Brzda.');

  const mapa=skupina('Mapa a objevování');
  mapa('N','V okolí','Najdi v modelu hřiště nebo průchod. Šipka ukazuje vzdušnou čáru.','okoli');
  mapa('Z','Zvuky krajiny a aut','Zvuk se spustí při pohybu. Hlasitost změníš pod hodinami.','hlas');
  mapa('M',puvod?'Skrýt původ dat':'Zvýraznit původ dat','Barvy rozliší mapu, odvozenou výšku a odhad.','puvod');
  mapa('I','Data o místě','Zdroje a jejich přesnost.','info');
  mapa('P','Poznat','Klepni na věc nebo prozkoumej střed obrazu.','poznej');
  mapa('T','Čas, počasí a zvuk','Zvol denní dobu nebo roční období.','den');
  mapa('F','Vyfotit do deníku','Název místa nahoře otevře fotografické výpravy.','fotka');

  const pohled=skupina('Pohled a nabídky');
  pohled('V','Změnit pohled','Z očí, za volantem nebo zvenku.','oci');
  pohled('B','Dalekohled','','dalekohled');
  pohled('C','Skrýt nebo vrátit panely','Vrátíš je i okem v rohu.','cisty');
  pohled('H','Ovládání','Tuhle nabídku otevřeš i otazníkem nahoře.');
  pohled('Esc','Zavřít nabídku','Ve hře se vrátíš na glóbus nad místo, kde právě jsi.');
  obsah.append(prvek('small','Další krajina se připravuje cestou. Bez internetu může chybět podrobná mapa.'));
}
