(() => {
  const scenes = {"group-0":["A1","Podróż zaczyna się nad Atlantykiem","The journey starts on the Atlantic"],"group-1":["D6","Chwila odpoczynku przed kolejnym wyjściem","A moment to recharge before heading out"],"group-2":["C2","Agadir najlepiej poznawać krok po kroku","Explore Agadir one street at a time"],"group-3":["C6","Przy marokańskim stole","Around a Moroccan table"],"logistyka":["E1","Poranek w drodze do Agadiru","A morning on the way to Agadir"],"pakowanie":["A2","Mały plecak na dużą podróż","A small bag for a big trip"],"przylot":["A3","Pierwsze palmy po wyjściu z lotniska","The first palms outside the airport"],"taxi":["A4","Czerwone petit taxi na ulicach Agadiru","A red petit taxi on the streets of Agadir"],"drogi":["A5","Wysoki Atlas widziany z drogi","The High Atlas from the road"],"noc":["A6","Agadir i Atlantyk po zmroku","Agadir and the Atlantic after dark"],"zakupy":["B1","Półki i stragany pełne lokalnych smaków","Shelves and stalls full of local flavours"],"delivery":["B3","Kolacja z dostawą pod drzwi","Dinner delivered to the door"],"finanse":["B4","Budżet podróży przy szklance miętowej herbaty","The trip budget over a glass of mint tea"],"almanach":["B5","Po sąsiedzku: mały sklep i apteka","Around the corner: a small shop and pharmacy"],"slownik":["B6","Kilka słów wystarczy, żeby zacząć rozmowę","A few words are enough to start a conversation"],"events":["C1","Muzyka i spotkania pod gołym niebem","Music and gatherings in the open air"],"do2":["C3","Nad Atlantykiem poza miastem","The Atlantic coast beyond town"],"do3":["C4","Górskie wsie i tarasy Atlasu","Mountain villages and terraces of the Atlas"],"kebab":["C5","Pachnące przyprawami mięso w ciepłym chlebku","Spiced grilled meat wrapped in warm flatbread"],"radio":["D1","Krótkofalarska chwila na tarasie","A moment of amateur radio on the terrace"],"sos":["D2","Podręczne rzeczy na wypadek kłopotów","A few essentials in case something goes wrong"],"morocco-live":["D3","Fale Atlantyku w obrazie i dźwięku","The Atlantic in pictures and sound"],"agadir-news-tile":["D4","Wiadomości z miasta przy stoliku w kawiarni","City news at a café table"],"plandnia":["D5","Mapa, notatki i plan na cały dzień","A map, notes and a plan for the day"],"agadir":["E2","Widok na Agadir i jego zatokę","Looking out over Agadir and its bay"],"aktywnosc":["E3","Na pieszym szlaku ponad oceanem","On a walking trail above the ocean"],"lokale":["E4","Świeży chleb z lokalnej piekarni","Fresh bread from a neighbourhood bakery"],"roadtrips":["E6","Postój z widokiem w górach Atlas","A scenic stop in the Atlas Mountains"]};
  const grocery = {"dinner":["B2","Coś lekkiego do zjedzenia z hotelowego aneksu","A light bite from the hotel kitchenette"],"snacks":["E5","Marokańskie przekąski do wspólnego spróbowania","Moroccan snacks to try together"]};
  const main = document.querySelector('main');
  if (!main) return;
  const css = '[data-guide-illustration]';
  const make = (owner, info, place) => {
    if (!info) return;
    const [id, pl, en] = info;
    const english = document.documentElement.lang.startsWith('en');
    const caption = english ? 'Illustration · ' + en : 'Ilustracja · ' + pl;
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
        for (const panel of panels) {
          const heading = panel.querySelector(':scope > h3');
          if (!heading) continue;
          const title = heading.textContent.trim();
          if (/kolacj|dinner/i.test(title) && !/koszyk|basket/i.test(title)) make(panel,grocery.dinner,heading);
          if (/przekąsk|snacks|czego nie kupujesz/i.test(title) && !/koszyk|basket/i.test(title)) make(panel,grocery.snacks,heading);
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
