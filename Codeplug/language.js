'use strict';
const en={
skip:'Skip to downloads',intro:'Amateur radio channels from the UK and Poland, a WPSD hotspot profile and receive-only zones. Two formats to download.',channels:'Channels',zones:'Radio zones',edition:'Edition',index:'01 / FILES',downloads:'Downloads',binTitle:'Capsule+ codeplug',binDesc:'Native codeplug for the Baofeng DM-32UV running Capsule+. Includes channels, zones and contacts. This is not firmware.',binBtn:'Download BIN',csvTitle:'Portable channel list',csvDesc:'RX/TX, modes, tones and zones. Map the columns in your software and check the supported modes and transmit inhibit.',csvBtn:'Download CSV',guideIndex:'02 / BEFORE WRITING',guideTitle:'Back up your existing codeplug',guideDesc:'Use “Open File” in the Capsule+ codeplug editor, not in the firmware flasher. Before “Write to Radio”, check the model, firmware version, your callsign and DMR ID, and the hotspot settings. Only transmit where authorised.',editor:'Open the Capsule+ editor ↗'
};
const nodes=[...document.querySelectorAll('[data-t]')];
const pl=Object.fromEntries(nodes.map(el=>[el.dataset.t,el.textContent]));
const buttons=[...document.querySelectorAll('[data-lang]')];
function change(lang){const map=lang==='en'?en:pl;for(const el of nodes)el.textContent=map[el.dataset.t];document.documentElement.lang=lang;for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.lang===lang));}
for(const b of buttons)b.addEventListener('click',()=>change(b.dataset.lang));
