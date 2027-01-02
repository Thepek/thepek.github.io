(()=>{
  'use strict';
  const lang=()=>document.documentElement.lang.slice(0,2);
  const t=(pl,en,ro)=>lang()==='ro'?ro:lang()==='en'?en:pl;
  const alias=()=>{if(location.hash==='#morocco-radio-tile')history.replaceState(history.state,'','#morocco-live')};
  alias(); window.addEventListener('popstate',alias);window.addEventListener('hashchange',alias);
  const surf=(name,slug)=>({name,credit:'Surfline / Surfing Taghazout',src:'https://www.surfingtaghazout.com/cam.php?stream='+encodeURIComponent('https://hls.cdn-surfline.com/ireland/'+slug+'/playlist.m3u8')});
  const cameras=[
    {name:'Banana Beach · Aourir',credit:'Zen Surf Camp / In2TheBeach',frame:'https://en.in2thebeach.es/callbacks/camviewer_ext2.php?id=121'},
    surf('Anza · Agadir','ma-anza'),
    surf('Panorama Beach · Taghazout','ma-panoramabeach'),
    surf('Anchor Point · Taghazout','ma-anchorpoint'),
    {name:'Paradis Plage · Imi Ouaddar',credit:'Skaping',refresh:true,frame:'https://www.skaping.com/taghazout/paradis-plage'}
  ];
  let layout, choice=0, player, hls, lib, generation=0, homeLang, status;
  function hlsLibrary(){
    if(window.Hls)return Promise.resolve(window.Hls);
    if(!lib)lib=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='./vendor/hls-1.7.5.light.min.js';
      script.integrity='sha384-/BeMujhYypqhHfF/9NoUd/mu4azOqthJxhAorPzxz/v+J/NBslwnsuXAKDjKNGMv';
      script.crossOrigin='anonymous';
      script.onload=()=>window.Hls?resolve(window.Hls):reject(new Error('HLS unavailable'));
      script.onerror=()=>{script.remove();reject(new Error('HLS download failed'))};
      document.head.append(script);
    }).catch(err=>{lib=null;throw err});
    return lib;
  }
  function clear(){
    generation++;
    if(hls){hls.destroy();hls=null}
    if(player?.tagName==='VIDEO'){player.pause();player.removeAttribute('src');player.load()}
    if(player)player.remove();
    player=null;status='';
    layout?.frame.replaceChildren();
  }
  function language(){
    if(!layout)return;
    const languageCode=lang();
    if(homeLang===languageCode)return;
    homeLang=languageCode;
    layout.summary.textContent=t("📻 Maroko Live","📻 Morocco Live","📻 Maroc în direct");
    layout.heading.textContent=t("Kamery na żywo","Live cameras","Camere în direct");
    layout.label.textContent=t("Wybierz kamerę","Choose a camera","Alege o cameră");
    layout.retry.textContent=t("Odśwież kamerę","Reload camera","Reîncarcă fluxul");
    if(player)player.title=(t("Kamera: ","Camera: ","Cameră: "))+cameras[choice].name;
    describe();
  }
  function describe(){
    if(!layout)return;
    const c=cameras[choice];
    const detail=c.refresh?(t(" · obraz okresowo odświeżany"," · periodically refreshed image"," · imagine actualizată periodic")):'';
    layout.credit.textContent=(t("Źródło: ","Source: ","Sursă: "))+c.credit+detail;
    layout.notice.textContent=status==='error'?(t("Kamera niedostępna. Odśwież ją lub wybierz inną.","This camera is unavailable. Reload it or choose another.","Această cameră nu este disponibilă. Reîncarcă fluxul sau alege altă cameră.")):status==='loading'?(t("Łączenie z kamerą…","Connecting to the camera…","Se conectează la cameră…")):'';
    layout.notice.hidden=!layout.notice.textContent;
  }
  async function show(){
    clear(); if(!layout?.tile.open)return;
    const token=generation;
    const c=cameras[choice];
    const title=(t("Kamera: ","Camera: ","Cameră: "))+c.name;
    if(c.frame){
      const iframe=document.createElement('iframe');
      iframe.title=title;iframe.allow='autoplay; fullscreen; picture-in-picture';iframe.allowFullscreen=true;
      iframe.src=c.frame;layout.frame.append(iframe);player=iframe;describe();return;
    }
    const v=document.createElement('video');
    v.title=title;v.setAttribute('aria-label',c.name);v.muted=true;v.defaultMuted=true;v.autoplay=true;v.playsInline=true;v.controls=true;
    layout.frame.append(v);player=v;
    status='loading';describe();
    const fail=()=>{if(token!==generation)return;status='error';describe()};
    const ready=()=>{if(token!==generation)return;status='';describe()};
    v.addEventListener('error',fail);v.addEventListener('loadeddata',ready);
    if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=c.src;return}
    try{
      const Hls=await hlsLibrary();if(token!==generation)return;
      if(!Hls.isSupported()){fail();return}
      const h=hls=new Hls({lowLatencyMode:false,backBufferLength:20});
      h.on(Hls.Events.MEDIA_ATTACHED,()=>{if(token===generation)h.loadSource(c.src)});
      h.on(Hls.Events.MANIFEST_PARSED,()=>{if(token===generation)v.play().catch(()=>{})});
      h.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal){fail();h.destroy();if(hls===h)hls=null}});
      h.attachMedia(v);
    }catch{fail()}
  }
  function mount(){
    const nav=document.querySelector('main nav.grouped-nav');
    if(!nav)return;
    if(layout?.tile.parentElement===nav){language();return}
    clear();layout?.tile.remove();homeLang=undefined;
    const tile=document.createElement('details');tile.id='morocco-live';
    const summary=document.createElement('summary');
    const section=document.createElement('section');
    section.className='m-live-cams';
    section.innerHTML='<h3></h3><div class="m-live-actions"><label><span></span><select></select></label><button type="button"></button></div><div class="m-live-frame"></div><p class="m-live-notice" role="status" hidden></p><small></small>';
    const select=section.querySelector('select');
    cameras.forEach((c,i)=>select.add(new Option(c.name,i)));select.value=String(choice);
    layout={tile,summary,heading:section.querySelector('h3'),label:section.querySelector('label span'),retry:section.querySelector('button'),frame:section.querySelector('.m-live-frame'),notice:section.querySelector('p'),credit:section.querySelector('small')};
    layout.retry.onclick=()=>show();
    select.onchange=()=>{choice=Number(select.value);show()};
    tile.append(summary,section);nav.append(tile);language();
    tile.addEventListener('toggle',()=>{if(layout.tile!==tile)return;if(tile.open){if(!player)show()}else clear()});
  }
  mount();setInterval(mount,250);
})();
