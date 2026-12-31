const root=self.registration.scope
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.mode!=='navigate'||!e.request.url.startsWith(root))return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>new Response('<!doctype html><html lang=pl><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>FM261</title><body style="background:#01030a;color:white;font:20px system-ui;text-align:center;padding:12vh 10px"><h1>FM261</h1><p>Brak połączenia z siecią.</p><a style="color:#76eaff" href="/fm261/">Spróbuj ponownie</a></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))
})