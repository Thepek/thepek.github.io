'use strict';
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Only navigations within the app. Never cache generator data or change how fetches/downloads work.
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.mode!=='navigate'||url.origin!==self.location.origin||
   !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
 event.respondWith(fetch(event.request).catch(()=>new Response(
   '<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CodeplugFoundry</title><body style="color:#ffd58b;background:#121715;font:1rem system-ui;margin:2rem"><h1>CodeplugFoundry</h1><p>Brak połączenia. Połącz się z internetem i otwórz aplikację ponownie.</p><p lang="en">You’re offline. Reconnect and open the app again.</p><a style="color:inherit" href="./">Spróbuj ponownie / Try again</a></body></html>',
   {status:503,headers:{'Content-Type':'text/html;charset=utf-8'}}
 )));
});
