(() => {
  'use strict';
  const root = document.documentElement;
  const header = document.querySelector('#agadir-daylight > img');
  const origAlt = header?.getAttribute('alt');
  const fix = () => {
    const ro = root.lang.startsWith('ro');
    if (header) {
      const alt = ro ? 'Oko na Maroko 2 – trei călători' : origAlt;
      if (header.alt !== alt) header.alt = alt;
    }
    if (!ro) return;
    for (const el of document.querySelectorAll('audio,video,iframe')) {
      const a = el.title;
      if (a === 'Google Map') el.title = 'Hartă Google';
      if (a === 'Travel comments') el.title = 'Comentariile călătorilor';
    }
  };
  new MutationObserver(fix).observe(root,{attributes:true,attributeFilter:['lang']});
  fix();
})();
