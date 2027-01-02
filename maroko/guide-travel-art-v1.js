(() => {
  const scenes = {"group-0":["A1","Podróż zaczyna się nad Atlantykiem","The journey starts on the Atlantic"],"group-1":["D6","Chwila odpoczynku przed kolejnym wyjściem","A moment to recharge before heading out"],"group-2":["C2","Agadir najlepiej poznawać krok po kroku","Explore Agadir one street at a time"],"group-3":["C6","Przy marokańskim stole","Around a Moroccan table"],"logistyka":["E1","Poranek w drodze do Agadiru","A morning on the way to Agadir"],"pakowanie":["A2","Mały plecak na dużą podróż","A small bag for a big trip"],"przylot":["A3","Pierwsze palmy po wyjściu z lotniska","The first palms outside the airport"],"taxi":["A4","Czerwone petit taxi na ulicach Agadiru","A red petit taxi on the streets of Agadir"],"drogi":["A5","Wysoki Atlas widziany z drogi","The High Atlas from the road"],"noc":["A6","Agadir i Atlantyk po zmroku","Agadir and the Atlantic after dark"],"zakupy":["B1","Półki i stragany pełne lokalnych smaków","Shelves and stalls full of local flavours"],"delivery":["B3","Kolacja z dostawą pod drzwi","Dinner delivered to the door"],"finanse":["B4","Budżet podróży przy szklance miętowej herbaty","The trip budget over a glass of mint tea"],"almanach":["B5","Po sąsiedzku: mały sklep i apteka","Around the corner: a small shop and pharmacy"],"slownik":["B6","Kilka słów wystarczy, żeby zacząć rozmowę","A few words are enough to start a conversation"],"events":["C1","Muzyka i spotkania pod gołym niebem","Music and gatherings in the open air"],"do2":["C3","Nad Atlantykiem poza miastem","The Atlantic coast beyond town"],"do3":["C4","Górskie wsie i tarasy Atlasu","Mountain villages and terraces of the Atlas"],"kebab":["C5","Pachnące przyprawami mięso w ciepłym chlebku","Spiced grilled meat wrapped in warm flatbread"],"radio":["D1","Krótkofalarska chwila na tarasie","A moment of amateur radio on the terrace"],"sos":["D2","Podręczne rzeczy na wypadek kłopotów","A few essentials in case something goes wrong"],"morocco-live":["D3","Fale Atlantyku w obrazie i dźwięku","The Atlantic in pictures and sound"],"agadir-news-tile":["D4","Wiadomości z miasta przy stoliku w kawiarni","City news at a café table"],"plandnia":["D5","Mapa, notatki i plan na cały dzień","A map, notes and a plan for the day"],"agadir":["E2","Widok na Agadir i jego zatokę","Looking out over Agadir and its bay"],"aktywnosc":["E3","Na pieszym szlaku ponad oceanem","On a walking trail above the ocean"],"lokale":["E4","Świeży chleb z lokalnej piekarni","Fresh bread from a neighbourhood bakery"],"roadtrips":["E6","Postój z widokiem w górach Atlas","A scenic stop in the Atlas Mountains"]};
  const grocery = {"dinner":["B2","Coś lekkiego do zjedzenia z hotelowego aneksu","A light bite from the hotel kitchenette"],"snacks":["E5","Marokańskie przekąski do wspólnego spróbowania","Moroccan snacks to try together"]};
  const ro = {"A1":"Călătoria începe pe malul Atlanticului","D6":"O pauză înainte de următoarea ieșire","C2":"Descoperă Agadirul stradă cu stradă","C6":"La o masă marocană","E1":"O dimineață în drum spre Agadir","A2":"Un rucsac mic pentru o călătorie mare","A3":"Primii palmieri la ieșirea din aeroport","A4":"Un petit taxi roșu pe străzile Agadirului","A5":"Munții Atlasul Înalt, văzuți de pe șosea","A6":"Agadir și Atlanticul după lăsarea întunericului","B1":"Rafturi și tarabe pline de arome locale","B2":"O gustare ușoară pregătită în chicineta hotelului","B3":"Cina livrată la ușă","B4":"Bugetul călătoriei, la un pahar de ceai de mentă","B5":"După colț: un magazin mic și o farmacie","B6":"Câteva cuvinte sunt de ajuns ca să intri în vorbă","C1":"Muzică și întâlniri în aer liber","C3":"Coasta Atlanticului dincolo de oraș","C4":"Sate de munte și versanți terasați în Atlas","C5":"Carne la grătar condimentată, în lipie caldă","D1":"Un moment de radioamatorism pe terasă","D2":"Câteva lucruri utile în caz de nevoie","D3":"Atlanticul în imagini și sunet","D4":"Știrile orașului, la o masă de cafenea","D5":"Hartă, notițe și un plan pentru toată ziua","E2":"Priveliște asupra Agadirului și a golfului său","E3":"Pe o potecă, deasupra oceanului","E4":"Pâine proaspătă de la brutăria de cartier","E5":"Gustări marocane de încercat împreună","E6":"O oprire cu priveliște în Munții Atlas"};
  const main = document.querySelector('main');
  if (!main) return;
  const css = '[data-guide-illustration]';
  const make = (owner, info, place) => {
    if (!info) return;
    const [id, pl, en] = info;
    const english = document.documentElement.lang.startsWith('en');
    const caption = document.documentElement.lang.startsWith('ro') ? 'Ilustrație · ' + ro[id] : english ? 'Illustration · ' + en : 'Ilustracja · ' + pl;
    let fig = owner.querySelector(':scope > ' + css + '[data-guide-illustration="' + id + '"]');
    if (!fig) {
      fig = document.createElement('figure');
      fig.className = 'guide-travel-art';
      fig.dataset.guideIllustration = id;
      const img = document.createElement('img');
      img.width = 720;
      img.height = 314;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = './images/guide-art-' + id.toLowerCase() + '.webp';
      fig.append(img, document.createElement('figcaption'));
      const lead = typeof place === 'string' ? owner.querySelector(place) : place;
      if (lead) lead.after(fig); else owner.append(fig);
    }
    if (fig.lastElementChild.textContent !== caption) fig.lastElementChild.textContent = caption;
  };
  function render() {
    const route = location.hash.slice(1) || 'home';
    const nav = main.querySelector('nav.grouped-nav');
    const group = /^group-[0-3]$/.test(route) ? scenes[route] : null;
    for (const item of main.querySelectorAll(css)) {
      const matchesGroup = item.hasAttribute('data-guide-group-art');
      if (matchesGroup && (!group || item.dataset.guideIllustration !== group[0] || item.previousElementSibling !== nav)) item.remove();
    }
    if (group && nav) {
      make(nav.parentElement, group, nav);
      nav.nextElementSibling?.setAttribute('data-guide-group-art','');
    }
    for (const node of main.querySelectorAll('.chapter[data-chapter],#morocco-live,#agadir-news-tile')) {
      if (!node.getClientRects().length) continue;
      const key = node.dataset.chapter || node.id;
      if (!Object.hasOwn(scenes,key)) continue;
      if (node.tagName === 'DETAILS' && !node.open) continue;
      make(node,scenes[key], ['sos','morocco-live','agadir-news-tile'].includes(key) ? null : ':scope > h2');
      if (key === 'zakupy') {
        const panels = node.querySelectorAll('article.grocery-panel');
        // Attach to the dinner and snack cards, regardless of caption language.
        for (const [index, info] of [[4,grocery.dinner],[6,grocery.snacks]]) {
          const panel = panels[index];
          const heading = panel?.querySelector(':scope > h3');
          if (heading) make(panel,info,heading);
        }
      }
    }
  }
  let queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {queued=false;render();});
  }
  const observer = new MutationObserver(queue);
  observer.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  for (const type of ['hashchange','popstate','pageshow']) window.addEventListener(type,queue);
  main.addEventListener('click',queue);
  queue();
})();


/* Local almanac and grocery price reference. */
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const title = 'Débit Pilote Tabacs & Journaux';
  const address = '65 Avenue Hassan II, Agadir';
  const bulletin = 'https://www.sgg.gov.ma/BO/FR/2873/2026/BO_7470_fr.pdf#page=18';
  const listing = 'https://www.telecontact.ma/annonceur/debit-pilote/3045104/agadir.php';
  const place = 'ChIJf5N5oem3sw0R0SuUw5Kqtms';
  const route = 'https://www.google.com/maps/dir/?api=1&origin=30.40046%2C-9.59577&destination=' + encodeURIComponent(title + ', ' + address) + '&destination_place_id=' + place + '&travelmode=walking';
  const waze = 'https://www.waze.com/live-map/directions/ma/souss-massa/agadir/debit-pilote-tabacs-and-journaux?to=place.' + place;
  const priceRows = [['LD Classic',28],['Fortuna Red',29],['Marquise Classic',30],['Casa',31],['Camel Filters',36],['Marlboro Red KS',39.5]];
  const words = {
    pl: ['Punkt tytoniowy','Specjalistyczny punkt sprzedaży tytoniu i prasy. Dostępność konkretnej marki i godziny sprawdź przed wizytą.','Trasa piesza Google Maps','Wizytówka punktu','Papierosy: ceny za paczkę','Marka i wariant','MAD / paczka','Przykładowe ceny detaliczne z marokańskiego dziennika urzędowego (od 1 stycznia 2026). To nie jest cennik konkretnego sklepu ani gwarancja ceny na marzec 2027.','Dziennik urzędowy nr 7470, s. 18','Nie każdy spożywczak sprzedaje tytoń. Punkt Débit Pilote znajdziesz w Lokalnym almanachu.'],
    en: ['Tobacconist','A specialist tobacco and news shop. Check opening hours and brand availability before visiting.','Google Maps walking directions','Business listing','Cigarettes: prices per pack','Brand and variant','MAD / pack','Selected retail prices from Morocco’s official gazette (effective 1 January 2026). These are not prices from a specific shop or a guarantee for March 2027.','Official Gazette No. 7470, p. 18','Not every grocery shop sells tobacco. See the local almanac for Débit Pilote.'],
    ro: ['Magazin de tutun','Magazin specializat în tutun și presă. Verifică programul și disponibilitatea mărcii înainte de vizită.','Traseu pietonal în Google Maps','Fișa magazinului','Țigări: prețuri pe pachet','Marcă și variantă','MAD / pachet','Exemple de prețuri cu amănuntul din buletinul oficial al Marocului (în vigoare de la 1 ianuarie 2026). Nu sunt prețurile unui anumit magazin și nu sunt garantate pentru martie 2027.','Buletinul Oficial nr. 7470, p. 18','Nu toate magazinele alimentare vând tutun. Găsești Débit Pilote în almanahul local.']
  };
  function e(tag, value, cls) {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  }
  function link(url, label) {
    const node = e('a', label);
    node.href = url; node.target = '_blank'; node.rel = 'noopener noreferrer';
    return node;
  }
  function render() {
    const lang = document.documentElement.lang.slice(0,2);
    const t = words[lang] || words.pl;
    const almanac = main.querySelector('section[data-chapter="almanach"]');
    const grid = almanac?.querySelector('.chapter-grid');
    if (grid && grid.querySelector('#almanach-debit-pilote')?.dataset.language !== lang) {
      grid.querySelector('#almanach-debit-pilote')?.remove();
      const card = e('article');
      card.id = 'almanach-debit-pilote'; card.dataset.kind = 'almanach'; card.dataset.language = lang;
      const links = e('div', null, 'links');
      links.append(link(route,t[2]), link(waze,'Waze'), link(listing,t[3]));
      card.append(e('small',t[0]),e('h2',title),e('div','📍 ' + address,'address'),e('p',t[1]),links);
      grid.append(card);
      const count = almanac.querySelector('.chapter-title span');
      if (count) count.textContent = String(grid.querySelectorAll(':scope > article').length);
    }

    const food = main.querySelector('section[data-chapter="lokale"]');
    const foodGrid = food?.querySelector('.chapter-grid');
    if (foodGrid && foodGrid.querySelector('#rzeznik-z-grillem')?.dataset.language !== lang) {
      foodGrid.querySelector('#rzeznik-z-grillem')?.remove();
      const local = {"pl":["Boucherie & Grillades","Rzeźnik z grillem: wybierz mięso z lady","W niektórych sklepach mięsnych w Agadirze możesz wskazać mięso z lady i poprosić, żeby ugrillowano je na miejscu. Nie każdy sklep mięsny oferuje tę usługę. Przed zamówieniem zapytaj, czy grillowanie i dodatki są w cenie.","Tu zacząłbym: klienci opisują wybór mięsa z lady i grillowanie na miejscu, z pieczywem i warzywami.","Druga opcja: klienci opisują grillowanie na miejscu. Zapytaj przy ladzie o dostępne mięso.","Opinie klientów","Jak zapytać po francusku?","Czy mogę wybrać mięso i ugrillujecie je tutaj? Czy grillowanie jest w cenie?"],"en":["Boucherie & Grillades","Choose your meat and have it grilled","At some Agadir butcher shops, you can pick meat from the counter and ask for it to be grilled on site. Not every butcher offers this. Ask whether grilling and sides are included before ordering.","Start here: customers describe choosing meat at the counter and having it grilled on site, with bread and vegetables.","Another option: customers report on-site grilling. Ask at the counter what meat is available.","Customer reviews","How to ask in French","Can I choose the meat and have you grill it here? Is grilling included in the price?"],"ro":["Boucherie & Grillades","Alegi carnea, măcelarul o pune pe grătar","La unele măcelării din Agadir poți alege carnea de la tejghea și cere să fie gătită la grătar pe loc. Nu toate măcelăriile oferă acest serviciu. Înainte de a comanda, întreabă dacă gătitul și garniturile sunt incluse în preț.","Aș începe aici: clienții spun că au ales carnea de la tejghea și au primit-o gătită pe loc, cu pâine și legume.","O altă opțiune: clienții menționează grătarul la fața locului. Întreabă la tejghea ce carne au.","Recenziile clienților","Cum întrebi în franceză?","Pot să aleg carnea și să mi-o gătiți aici la grătar? Gătitul este inclus în preț?"]};
      const [tag,title,intro,first,second,reviews,phrase,translation] = local[lang] || local.pl;
      const card = e('article');
      card.id = 'rzeznik-z-grillem'; card.dataset.kind = 'lokale'; card.dataset.language = lang;
      card.append(e('small',tag),e('h2',title),e('p',intro));
      const places = [["Carne alla brace","CC59+7G4, Rue Oued Ziz, Agadir","https://bizniz.ma/en/businessMorocco/agadir/butcher-shop/carne-alla-brace-agadir-souss-massa-27672","https://www.waze.com/live-map/directions/ma/souss-massa/agadir/carne-alla-brace?to=place.ChIJB6s-uZi3sw0RuOMBTBO4SCI"],["Boucherie de ville","59 Rue d’Oujda, Agadir","https://fr.restaurantguru.com/Boucherie-de-ville-Agadir",null]];
      for (const [i,[label,address,source,navigation]] of places.entries()) {
        const block = e('div',null,'info-section'), links = e('div',null,'links');
        links.append(link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(label+', '+address),'Google Maps'));
        if (navigation) links.append(link(navigation,'Waze'));
        links.append(link(source,reviews));
        block.append(e('h3',label),e('div','📍 '+address,'address'),e('p',i ? second : first),links);
        card.append(block);
      }
      const tip = e('div',null,'info-section'), french = e('p','Je peux choisir la viande et vous la grillez ici ? La cuisson est comprise dans le prix ?');
      french.lang = 'fr';
      tip.append(e('h3',phrase),french,e('p',translation));
      card.append(tip); foodGrid.prepend(card);
      const count = food.querySelector('.chapter-title span');
      if (count) count.textContent = String(foodGrid.querySelectorAll(':scope > article').length);
    }
    const grocery = main.querySelector('section[data-chapter="zakupy"]');

    if (grocery && grocery.querySelector('#grocery-pack-prices')?.dataset.language !== lang) {
      grocery.querySelector('#grocery-pack-prices')?.remove();
      const rows = [[["Coca-Cola","Coca-Cola","Coca-Cola"],"2 l",11,"https://www.aswakdelivery.com/agadir/produit/coca-cola-2l/","Aswak Assalam"],[["Chipsy Leader Chips chili","Leader Chips chilli crisps","Chipsuri Leader Chips cu chili"],"90 g",10.95,"https://www.aswakdelivery.com/agadir/produit/chips-chili-90g-leader-chips/","Aswak Assalam"],[["Chipsy Lay’s solone","Lay’s salted crisps","Chipsuri Lay’s cu sare"],"97 g",17.5,"https://www.aswakdelivery.com/agadir/produit/chips-au-sel-97g-lays-2/","Aswak Assalam"],[["Kefir naturalny Jaouda","Jaouda plain kefir","Chefir natural Jaouda"],"320 g",9.9,"https://glovoapp.com/en/ma/agadir/stores/carrefour-market-agd-global?content=produits-laitiers-oeufs-sc.34223180%2Fyaourts-a-boire-laits-aromatises-c.34223054","Carrefour Market / Glovo"],[["Wędlina z indyka Sahel (luncheon)","Sahel turkey luncheon meat","Mezel de curcan Sahel (luncheon)"],"350 g",13.5,"https://www.aswakdelivery.com/agadir/produit/luncheon-de-dinde-350g-sahel/","Aswak Assalam"],[["Wędlina z kurczaka Dindy (luncheon)","Dindy chicken luncheon meat","Mezel de pui Dindy (luncheon)"],"600 g",23.5,"https://www.aswakdelivery.com/agadir/produit/luncheon-de-poulet-600g-dindy/","Aswak Assalam"],[["Szynka z indyka wędzona Dindy, krojona na ladzie","Dindy smoked turkey ham, sliced at the deli counter","Șuncă afumată de curcan Dindy, feliată la tejghea"],"100 g",12.4,"https://glovoapp.com/en/ma/agadir/stores/carrefour-market-agd-global?content=charcuterie-sc.34126413%252Fcharcuterie-a-la-coupe-c.34126073","Carrefour Market / Glovo"]];
      const copy = {"pl":["Cola, chipsy, kefir i wędliny","Produkt","Opakowanie / porcja","Cena w MAD","Źródło","Przykładowe ceny online w Agadirze (grudzień 2026), bez kosztów dostawy. Ceny dotyczą całych opakowań, poza wyraźnie oznaczoną porcją krojoną na ladzie. Coca-Cola 2 l widnieje w katalogu, ale dostępność nie jest potwierdzona."],"en":["Cola, crisps, kefir and deli meats","Product","Pack / portion","Price in MAD","Source","Sample online prices in Agadir (December 2026), excluding delivery. Prices are for whole packs except for the marked deli-counter portion. Coca-Cola 2 L is listed, but stock is unconfirmed."],"ro":["Cola, chipsuri, chefir și mezeluri","Produs","Ambalaj / porție","Preț în MAD","Sursă","Exemple de prețuri online în Agadir (decembrie 2026), fără transport. Prețurile sunt pentru ambalaje întregi, cu excepția porției indicate, feliate la tejghea. Coca-Cola la 2 l apare în catalog, dar stocul nu este confirmat."]};
      const labels = copy[lang] || copy.pl;
      const langIndex = ({pl:0,en:1,ro:2})[lang] ?? 0;
      const panel = e('article',null,'grocery-panel');
      panel.id = 'grocery-pack-prices'; panel.dataset.kind = 'zakupy'; panel.dataset.language = lang;
      const heading = e('h3',labels[0]); heading.id = 'grocery-pack-heading';
      const table = e('table',null,'grocery-table'); table.setAttribute('aria-labelledby',heading.id);
      const thead = e('thead'), header = e('tr');
      for (const label of [labels[1],labels[3]]) { const th = e('th',label); th.scope = 'col'; header.append(th); }
      thead.append(header);
      const body = e('tbody'), fmt = new Intl.NumberFormat(({en:'en-GB',ro:'ro-RO',pl:'pl-PL'})[lang] || 'pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
      for (const [name,pack,amount,url,shop] of rows) {
        const row = e('tr'), product = e('th',name[langIndex]); product.scope = 'row'; product.append(e('small',pack));
        const price = e('td'), source = link(url,fmt.format(amount)); source.title = shop;
        price.append(source); row.append(product,price); body.append(row);
      }
      table.append(thead,body);
      panel.append(heading,e('p',labels[5]),table);
      const tobacco = grocery.querySelector('#grocery-cigarette-prices');
      if (tobacco) tobacco.before(panel); else grocery.append(panel);
    }
    if (grocery && grocery.querySelector('#grocery-cigarette-prices')?.dataset.language !== lang) {
      grocery.querySelector('#grocery-cigarette-prices')?.remove();
      const panel = e('article',null,'grocery-panel');
      panel.id = 'grocery-cigarette-prices'; panel.dataset.kind = 'zakupy'; panel.dataset.language = lang;
      const heading = e('h3',t[4]); heading.id = 'grocery-cigarette-heading';
      const table = e('table',null,'grocery-table'); table.setAttribute('aria-labelledby',heading.id);
      const thead = e('thead'), header = e('tr');
      for (const label of [t[5],t[6]]) { const th = e('th',label); th.scope = 'col'; header.append(th); }
      thead.append(header);
      const body = e('tbody'), fmt = new Intl.NumberFormat(({en:'en-GB',ro:'ro-RO',pl:'pl-PL'})[lang] || 'pl-PL',{maximumFractionDigits:2,minimumFractionDigits:2});
      for (const [label,amount] of priceRows) {
        const row = e('tr'), name = e('th',label); name.scope = 'row';
        row.append(name,e('td',fmt.format(amount))); body.append(row);
      }
      table.append(thead,body);
      const source = e('p'); source.append(link(bulletin,t[8]));
      panel.append(heading,e('p',t[7]),table,source,e('p',t[9]));
      grocery.append(panel);
    }
  }
  let pending = false;
  function queue() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; render(); });
  }
  const observer = new MutationObserver(queue);
  observer.observe(main,{childList:true,subtree:true});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  queue();
})();
