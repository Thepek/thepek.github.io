'use strict';
(() => {
 const button=document.getElementById('install-app'), help=document.getElementById('install-help');
 const standalone=matchMedia('(display-mode: standalone)');
 let promptEvent=null, installed=false;
 function showHelp(show) {
   help.hidden=!show;
   button.setAttribute('aria-expanded',String(show));
   if(show) help.focus();
 }
 function sync() {
   button.hidden=installed||standalone.matches||navigator.standalone===true;
   if(button.hidden) showHelp(false);
 }
 window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault();
   promptEvent=event;
 });
 window.addEventListener('appinstalled',()=>{
   installed=true;
   promptEvent=null;
   sync();
 });
 standalone.addEventListener?.('change',sync);
 button.addEventListener('click',async()=>{
   if(!promptEvent){showHelp(help.hidden);return;}
   const event=promptEvent;
   promptEvent=null;
   showHelp(false);
   try {
     await event.prompt();
     await event.userChoice;
   } catch {
     showHelp(true);
   }
 });
 sync();
 if('serviceWorker' in navigator) navigator.serviceWorker.register('./pwa-sw.js',{scope:'./'})
   .catch(error=>console.warn('CodeplugFoundry PWA:',error));
})();
