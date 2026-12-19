"use strict";
(()=>{
 const button=document.querySelector("#install"),hint=document.querySelector("#install-help");
 const media=matchMedia("(display-mode: standalone)");
 let prompt,mode="";
 const texts={
  pl:{button:"Zainstaluj",installed:"Zainstalowano",ios:"W Safari wybierz Udostępnij → Do ekranu początkowego → Dodaj.",other:"Otwórz katalog w Chrome lub Edge. W menu przeglądarki wybierz Zainstaluj aplikację albo Dodaj do ekranu głównego. Jeśli jesteś w przeglądarce wbudowanej w inną aplikację, otwórz link w Chrome.",offline:"Po pierwszym otwarciu katalog działa też bez internetu. Do sprawdzania nowych wydań potrzebujesz połączenia."},
  en:{button:"Install",installed:"Installed",ios:"In Safari, choose Share → Add to Home Screen → Add.",other:"Open this catalog in Chrome or Edge. In the browser menu choose Install app or Add to Home screen. If you are in an in-app browser, open the link in Chrome.",offline:"After the first visit, the catalog works offline. Checking for new releases requires an internet connection."}
 };
 const standalone=()=>media.matches||navigator.standalone===true||mode==="installed";
 function render(){
  const t=texts[document.documentElement.lang]||texts.pl;
  button.hidden=standalone();button.querySelector("b").textContent=t.button;
  if(standalone())hint.hidden=true;
  hint.textContent=t[mode]||"";
  if(!hint.hidden&&t[mode])hint.textContent+=" "+t.offline;
  button.setAttribute("aria-expanded",String(!hint.hidden));
 }
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt=e;render();});
 window.addEventListener("appinstalled",()=>{mode="installed";prompt=null;render();});
 button.addEventListener("click",async()=>{
  if(prompt){
   const p=prompt;prompt=null;
   try{await p.prompt();const choice=await p.userChoice;if(choice.outcome==="accepted")return;}catch{}
  }
  mode=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)?"ios":"other";
  hint.hidden=!hint.hidden;render();
 });
 media.addEventListener?.("change",render);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(error=>console.warn("DM32: offline setup unavailable",error));
 render();
})();
