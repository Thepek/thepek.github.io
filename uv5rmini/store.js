// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// store: the copies kept on this computer (the browser's IndexedDB; for this session only when that isn't there): every
// read from the radio and, before each write, what the radio had. And the files: a codeplug / backup file of this tool
// (JSON), and the WaveX installer's backup file opened as one.
(function (WX) {
"use strict";
const DB = "wavex-mini-cps", STORE = "copies", KEEP = 30;
let dbp = null, mem = [], memId = 0;
function db() {
  if (dbp) return dbp;
  dbp = new Promise(res => {
    try {
      if (typeof indexedDB === "undefined") return res(null);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true }); };
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
    } catch (e) { res(null); }
  });
  return dbp;
}
async function all() {
  const d = await db(); if (!d) return mem.slice();
  return new Promise((res, rej) => { try { const r = d.transaction(STORE, "readonly").objectStore(STORE).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
}
async function del(id) {
  const d = await db(); if (!d) { mem = mem.filter(r => r.id !== id); return; }
  await new Promise((res, rej) => { const t = d.transaction(STORE, "readwrite"); t.objectStore(STORE).delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); });
}
async function put(rec) {
  rec = Object.assign({ at: new Date().toISOString() }, rec);
  const d = await db();
  if (!d) { rec.id = ++memId; mem.push(rec); }
  else rec.id = await new Promise((res, rej) => { const t = d.transaction(STORE, "readwrite"), r = t.objectStore(STORE).add(rec); r.onsuccess = () => res(r.result); t.onerror = () => rej(t.error); });
  // keep the newest KEEP, and always the newest copy taken before a write (it is what Undo puts back)
  const list = (await all()).sort((a, b) => b.id - a.id), lastBefore = list.find(r => r.kind === "before");
  for (const old of list.slice(KEEP)) if (!lastBefore || old.id !== lastBefore.id) await del(old.id);
  return rec.id;
}
async function list() { return (await all()).sort((a, b) => b.id - a.id); }
async function get(id) { return (await all()).find(r => r.id === id) || null; }
async function where() { return (await db()) ? "this computer (this browser)" : "this session only"; }

// ---- files ----
const FORMAT = "wavex-mini-codeplug", INSTALLER = "wavex-uv5rmini-backup";
const PARTS = ["ch", "vfo", "set", "dtmf", "cal"];
function b64(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s); const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
async function sha256(bytes) { const h = await crypto.subtle.digest("SHA-256", bytes); return Array.from(new Uint8Array(h), x => x.toString(16).padStart(2, "0")).join(""); }
function joined(r) { const n = PARTS.reduce((s, k) => s + r[k].length, 0), o = new Uint8Array(n); let p = 0; for (const k of PARTS) { o.set(r[k], p); p += r[k].length; } return o; }
const SIZES = () => { const r = WX.proto.newRegions(); const o = {}; for (const k of PARTS) o[k] = r[k].length; return o; };

// 0.2.0's part: x (plan.js), beside the regions, so the Channel Manager opens these files too (it doesn't look at x)
async function xOut(x) {
  const o = { gx: b64(x.gx), text: b64(x.text), aprs: b64(x.aprs), zones: b64(x.zones), boot: x.boot ? b64(x.boot) : "", pics: x.pics.map(q => q === null ? null : q && q.data ? { name: q.name, crc: q.crc, data: b64(q.data.subarray(0, WX.pics.SIZE)) } : 0) };
  o.sha256 = await sha256(new TextEncoder().encode(JSON.stringify(o)));
  return o;
}
async function xIn(j) {
  const o = Object.assign({}, j); delete o.sha256;
  if (await sha256(new TextEncoder().encode(JSON.stringify(o))) !== j.sha256) throw new Error("The file is damaged (its WaveX part doesn't match its SHA-256).");
  const x = { gx: unb64(j.gx), text: unb64(j.text), aprs: unb64(j.aprs), zones: unb64(j.zones), boot: j.boot ? unb64(j.boot) : null, pics: j.pics.map(q => q === null ? null : q ? { name: String(q.name), crc: q.crc, data: unb64(q.data) } : undefined) };
  if (!WX.ext.gxGood(x.gx) || x.text.length !== 212 || !WX.ext.aprsGood(x.aprs) || x.zones.length !== 4096 || (x.boot && x.boot.length !== 32768) || x.pics.length !== 4 || x.pics.some(q => q && !WX.pics.slotGood(q.data))) throw new Error("The file is damaged (its WaveX part).");
  return x;
}
/** regions -> the file (an object; JSON.stringify it) */
async function makeFile(regions, meta = {}) {
  const r = {}; for (const k of PARTS) r[k] = b64(regions[k]);
  return { format: FORMAT, version: 1, created: new Date().toISOString(), tool: "WaveX Mini CPS " + (WX.TOOL_VERSION || ""), kind: meta.kind || "codeplug",
    note: meta.note || "", partial: regions.partial || undefined, radio: meta.radio || null, regions: r, sha256: await sha256(joined(regions)), x: regions.x ? await xOut(regions.x) : undefined };
}
/** a parsed file of either kind -> { regions, radio, kind, created, from } or throws with the reason */
async function openFile(obj) {
  if (obj && obj.format === FORMAT) {
    if (obj.version !== 1) throw new Error("This file is from a newer CPS.");
    const size = SIZES(), regions = {};
    for (const k of PARTS) {
      let b; try { b = unb64(obj.regions && obj.regions[k] || ""); } catch (e) { throw new Error("The file is damaged (" + k + ")."); }
      if (b.length !== size[k]) throw new Error("The file is damaged (" + k + ": " + b.length + " bytes, not " + size[k] + ").");
      regions[k] = b;
    }
    if (await sha256(joined(regions)) !== obj.sha256) throw new Error("The file is damaged (its SHA-256 doesn't match).");
    if (obj.x) regions.x = await xIn(obj.x);
    return { regions, partial: !!obj.partial, radio: obj.radio || null, kind: obj.kind || "codeplug", created: obj.created || "", from: "WaveX Mini file" };
  }
  if (obj && obj.format === INSTALLER) {
    if (obj.version !== 1) throw new Error("This installer backup is from a newer installer.");
    const img = unb64(obj.image || "");
    if (img.length !== 0x10000) throw new Error("The backup file is damaged (wrong size).");
    if (await sha256(img) !== obj.sha256) throw new Error("The backup file is damaged (its SHA-256 doesn't match).");
    const M = WX.MAP, regions = { ch: img.slice(0, M.CH_AREA), vfo: img.slice(M.VFO, M.VFO + 64), set: img.slice(M.SET, M.SET + 64), dtmf: img.slice(M.DTMF, M.DTMF_END), cal: img.slice(M.CAL, M.CAL_END) };
    const m = obj.radio && obj.radio.m ? Uint8Array.from(obj.radio.m.match(/../g).map(h => parseInt(h, 16))) : null;
    const f = obj.radio && obj.radio.f ? Uint8Array.from(obj.radio.f.match(/../g).map(h => parseInt(h, 16))) : null;
    return { regions, radio: { model: m ? WX.modelText(m) : "", cal: WX.calId(regions.cal), bands: f ? WX.bandsDecode(f) : [] }, kind: "installer", created: obj.created || "", from: "WaveX installer backup" };
  }
  throw new Error("This isn't a WaveX Mini CPS file or a WaveX UV-5R Mini installer backup.");
}
Object.assign(WX, { store: { put, list, get, del, where, KEEP, makeFile, openFile, FORMAT, b64, unb64, sha256 } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

