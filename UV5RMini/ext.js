// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// ext: WaveX Mini 0.2.0's extension of the programming link (docs/CPS-LINK.md): 'X' frames inside a normal session, the
// areas they reach, and the records in them byte for byte as the radio keeps them: gX (src/wavex/ext.h WxX), Text's
// settings, APRS's record (src/wavex/sigset.c). A radio that doesn't know the extension ignores the frames.
//
// Writing: one function, xWrite, and one fence in it, guardX: only the areas 1-9, only from offset 0 in order, never past
// an area's size. The status (11) and the screen (10) are read only, and no area reaches the calibration.
(function (WX) {
"use strict";
const OP = { INFO: 0, READ: 1, WRITE: 2, COMMIT: 3 };
const AREA = { GX: 1, ZONES: 2, BOOT: 3, PIC: 4, TEXT: 8, APRS: 9, SCREEN: 10, STATUS: 11, LOOK: 13 };
const SIZE = { 1: 256, 2: 4096, 3: 32768, 4: 118784, 5: 118784, 6: 118784, 7: 118784, 8: 212, 9: 256, 10: 32768, 11: 8 };
const NAME = { 1: "WaveX settings", 2: "zones", 3: "power-on picture", 4: "picture 1", 5: "picture 2", 6: "picture 3", 7: "picture 4", 8: "Text settings", 9: "APRS settings", 10: "screen", 11: "status" };
const CHUNK = 256;
const err = m => new WX.proto.CableError(m);
const crc16 = p => WX.crc16(p);
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(p) { let c = 0xFFFFFFFF; for (let i = 0; i < p.length; i++) c = (c >>> 8) ^ CRC_T[(c ^ p[i]) & 255]; return (c ^ 0xFFFFFFFF) >>> 0; }

// ---- frames ----
function frame(op, area, off, len, data) {
  const n = data ? data.length : 0, f = new Uint8Array(9 + n + 2);
  f.set([0x58, op, area, off & 255, off >>> 8 & 255, off >>> 16 & 255, off >>> 24 & 255, len & 255, len >> 8]);
  if (n) f.set(data, 9);
  const c = crc16(f.subarray(0, 9 + n)); f[9 + n] = c & 255; f[10 + n] = c >> 8;
  return f;
}
/** The only places an extension write may go. Throws, so a caller can't go on past it. */
function guardX(area, off, n) {
  if (!Number.isInteger(area) || area < 1 || area > 9) throw err("Refused: area " + area + " isn't one this page may write.");
  if (!Number.isInteger(off) || !Number.isInteger(n) || off < 0 || n < 1 || n > CHUNK || off + n > SIZE[area]) throw err("Refused: a write past the end of the radio's " + NAME[area] + ".");
  return true;
}
// one request; { ok, data } or null when nothing (or nonsense) came back
async function ask(link, op, area, off, len, data, ms) {
  await link.drain();
  await link.write(frame(op, area, off, len, data));
  const end = link.now() + ms;
  while (link.now() < end) {
    const b = await link.readBytes(1, Math.max(1, end - link.now()));
    if (!b) return null;
    if (b[0] === 0x06) return { ok: true };
    if (b[0] === 0x15) return { ok: false };
    if (b[0] !== 0x58) continue;
    const h = await link.readBytes(8, 1500);
    if (!h) return null;
    const n = h[6] | h[7] << 8, o = (h[2] | h[3] << 8 | h[4] << 16 | h[5] << 24) >>> 0;
    if (h[0] !== op || h[1] !== area || o !== off || n > (area === AREA.LOOK ? 40000 : CHUNK)) return null;
    const r = await link.readBytes(n + 2, 3000 + n * 2);
    if (!r) return null;
    const all = new Uint8Array(9 + n); all[0] = 0x58; all.set(h, 1); all.set(r.subarray(0, n), 9);
    return crc16(all) === (r[n] | r[n + 1] << 8) ? { ok: true, data: r.slice(0, n) } : null;
  }
  return null;
}

/** What the radio is: null for a radio without the extension (stock, WaveX Mini 0.1.x). In a session. */
async function info(link) {
  for (let k = 0; k < 2; k++) {
    const r = await ask(link, OP.INFO, 0, 0, 0, null, 700);
    if (!r || !r.data || r.data.length < 24) continue;
    const d = r.data, s = (a, b) => { let t = ""; for (let i = a; i < b && d[i]; i++) t += String.fromCharCode(d[i]); return t; };
    if (s(0, 4) !== "WXM2") return null;
    const caps = (d[20] | d[21] << 8 | d[22] << 16 | d[23] << 24) >>> 0;
    return { version: s(4, 20), caps, ext: !!(caps & 1), pics: !!(caps & 2), bt: !!(caps & 4), voice: !!(caps & 8), look: !!(caps & 32), pub: !!(d[24] & 1) };
  }
  return null;
}
async function xRead(link, area, off = 0, len = SIZE[area] - off, progress = () => {}) {
  const out = new Uint8Array(len);
  for (let p = 0; p < len; p += CHUNK) {
    const n = Math.min(CHUNK, len - p);
    let r = null;
    for (let k = 0; k < 3 && !r; k++) { r = await ask(link, OP.READ, area, off + p, n, null, 1500); if (r && !r.ok) throw err("The radio wouldn't give its " + NAME[area] + "."); if (r && (!r.data || r.data.length !== n)) r = null; }
    if (!r) throw err("The radio stopped answering (reading its " + NAME[area] + "). Nothing was changed on it.");
    out.set(r.data, p); progress((p + n) / len);
  }
  return out;
}
/** The screen, packed (0.2.8): only the rows that changed since `last` ({ pic, shot }, or null). */
async function xLook(link, last = null) {
  let r = null;
  for (let k = 0; k < 3 && !r; k++) { if (k) last = null; r = await ask(link, OP.READ, AREA.LOOK, last ? last.pic : 0, 0, null, 1500); if (r && !r.ok) throw err("The radio wouldn't give its screen."); if (r) r = unpack(r.data, last); }
  if (!r) throw err("The radio stopped answering (reading its screen). Nothing was changed on it.");
  return r;
}
function unpack(d, last) {
  if (!d || d.length < 2) return null;
  const shot = last ? last.shot.slice() : new Uint8Array(32768); let p = 2, rows = 0;
  while (p < d.length) {
    const y = d[p++]; let o = y * 256; const end = o + 256; rows++;
    if (y > 127) return null;
    while (o < end) {
      const c = d[p++], n = c < 128 ? c + 1 : c - 127;
      if (c === undefined || o + 2 * n > end || p + (c < 128 ? 2 : 2 * n) > d.length) return null;
      if (c < 128) { for (let i = 0; i < n; i++) { shot[o++] = d[p]; shot[o++] = d[p + 1]; } p += 2; } else { shot.set(d.subarray(p, p + 2 * n), o); o += 2 * n; p += 2 * n; }
    }
  }
  return last || rows === 128 ? { pic: d[0] | d[1] << 8, shot, bytes: d.length, rows } : null;
}
/** The one extension write: a whole area in order, then its commit. Nothing takes effect before the commit. */
async function xWrite(link, area, data, progress = () => {}) {
  for (let p = 0; p < data.length; p += CHUNK) guardX(area, p, Math.min(CHUNK, data.length - p));
  for (let p = 0; p < data.length; p += CHUNK) {
    const part = data.subarray(p, Math.min(data.length, p + CHUNK));
    const r = await ask(link, OP.WRITE, area, p, part.length, part, 4000);
    if (!r) throw err("The radio stopped answering (writing its " + NAME[area] + ").");
    if (!r.ok) throw err("The radio refused its " + NAME[area] + " (a nearly empty battery stops writing; so does a picture on the air).");
    progress((p + part.length) / data.length);
  }
  const c = await ask(link, OP.COMMIT, area, data.length, 0, null, 8000);
  if (!c) throw err("The radio didn't confirm its " + NAME[area] + ".");
  if (!c.ok) throw err("The radio checked its " + NAME[area] + " and didn't take " + (area >= 3 && area <= 7 ? "it" : "them") + ": nothing changed there.");
}
/** An empty picture slot: its first block goes in blank, which clears it; there is no commit, so nothing is shown. */
async function xClear(link, area) {
  if (area < 4 || area > 7) throw err("Refused: only a picture slot can be emptied.");
  guardX(area, 0, CHUNK);
  const r = await ask(link, OP.WRITE, area, 0, CHUNK, new Uint8Array(CHUNK).fill(0xFF), 4000);
  if (!r || !r.ok) throw err("The radio didn't empty " + NAME[area] + ".");
}
function statusOf(d) {
  const cv = d[1] | d[2] << 8, left = d[3] | d[4] << 8, id = d[5] | d[6] << 8;
  return { batt: d[0] <= 100 ? d[0] : null, volts: cv ? cv / 100 : null, left: left === 0xFFFF ? null : left, chip: id === 0x4829 ? "FD6818B" : id === 0x4819 ? "BK4819" : "0x" + id.toString(16).toUpperCase().padStart(4, "0"), mem: d[7] === 1 };
}

// ---- records: fields by name ----
// [offset, type, count]: u8, u16, i32 (little-endian), str (ASCII, 0-padded)
const GXF = {
  key_fn: [4, "u8", 9], simple_on: [16, "u8"], simple_flags: [17, "u8"], simple_pin: [18, "u8", 4], simple_ch: [22, "u16", 16],
  tag_on: [56, "u8"], tag_show_off: [57, "u8"], tag_name: [58, "str", 10], relay_on: [68, "u8"], pos_lat: [72, "i32"], pos_lon: [76, "i32"], pos_set: [80, "u8"],
  wx_alert: [81, "u8"], wx_ch: [82, "u8"], smart_scan: [83, "u8"], talk: [84, "u8"], talk_vol: [85, "u8"], talk_what: [86, "u8"], bt_on: [87, "u8"], bt_flags: [88, "u8"], id_quiet: [89, "u8"], wx_same: [90, "u8"], light_dim: [91, "u8"], light_long: [92, "u8"], key_beep: [93, "u8"],
  th_accent: [96, "u16"], th_bg: [98, "u16"], th_card: [100, "u16"], th_text: [102, "u16"], th_dim: [104, "u16"],
  home_style: [106, "u8"], home_items: [107, "u8"], wallpaper: [108, "u8"], boot_ms10: [109, "u8"], boot_text: [110, "str", 14], apps_off: [124, "u8", 8], apps_order: [132, "u8", 32],
  sos0: [164, "str", 24], sos1: [188, "str", 24], sos2: [212, "str", 24],
};
const TXF = { call: [0, "str", 11], flags: [11, "u8"] };
for (let i = 0; i < 8; i++) TXF["quick" + i] = [12 + 25 * i, "str", 25];
const APF = { mdc: [3, "u8"], ssid: [4, "u8"], sym: [5, "u8"], pos: [6, "u8"], lat: [7, "i32"], lon: [11, "i32"], every0: [15, "u8"], band: [16, "u8"], path: [17, "u8"], ack: [18, "u8"], inv: [19, "u8"], cmt: [20, "str", 33], modem: [53, "u8"], cfreq: [54, "i32"], every: [58, "u8"] };
const W = { u8: 1, u16: 2, i32: 4, str: 1 };
const flen = f => W[f[1]] * (f[2] || 1);
function get(F, rec, k) {
  const [o, t, n] = F[k];
  if (t === "str") { let s = ""; for (let i = 0; i < n && rec[o + i]; i++) s += String.fromCharCode(rec[o + i]); return s; }
  const one = p => t === "u8" ? rec[p] : t === "u16" ? rec[p] | rec[p + 1] << 8 : rec[p] | rec[p + 1] << 8 | rec[p + 2] << 16 | rec[p + 3] << 24;
  return n ? Array.from({ length: n }, (x, i) => one(o + i * W[t])) : one(o);
}
function set(F, rec, k, v) {
  const [o, t, n] = F[k];
  if (t === "str") { const s = String(v || "").replace(/[^\x20-\x7E]/g, "?"), max = F === GXF ? n : n - 1; for (let i = 0; i < n; i++) rec[o + i] = i < s.length && i < max ? s.charCodeAt(i) : 0; return; }
  const put = (p, x) => { for (let b = 0; b < W[t]; b++) rec[p + b] = x >> (8 * b) & 255; };
  if (n) v.forEach((x, i) => { if (i < n) put(o + i * W[t], x); }); else put(o, v);
}
const gx = { get: (r, k) => get(GXF, r, k), set: (r, k, v) => set(GXF, r, k, v) };
const tx = { get: (r, k) => get(TXF, r, k), set: (r, k, v) => set(TXF, r, k, v) };
const ap = { get: (r, k) => get(APF, r, k), set: (r, k, v) => set(APF, r, k, v) };

function gxSeal(r) { r[0] = 0x57; r[1] = 0x58; r[2] = 1; const c = crc32(r.subarray(0, 252)); for (let i = 0; i < 4; i++) r[252 + i] = c >>> (8 * i) & 255; return r; }
function gxDefaults() { const r = new Uint8Array(256); for (let i = 18; i < 54; i++) r[i] = 0xFF; return gxSeal(r); }
const gxGood = r => !!r && r.length === 256 && r[0] === 0x57 && r[1] === 0x58 && r[2] === 1 && crc32(r.subarray(0, 252)) === (r[252] | r[253] << 8 | r[254] << 16 | r[255] << 24) >>> 0;
const KF_COUNT = 24;
function strClean(r, o, n) { let end = false; for (let i = 0; i < n; i++) { if (!r[o + i]) end = true; if (end) r[o + i] = 0; else if (r[o + i] < 32 || r[o + i] > 126) r[o + i] = 63; } }
/** as ext.c limits(): the radio takes nothing its own menus can't set, so what is read back is what was sent */
function gxLimits(r0) {
  const r = Uint8Array.from(r0), one = o => { r[o] = r[o] === 1 ? 1 : 0; }, max = (o, m) => { if (r[o] > m) r[o] = 0; };
  for (let i = 0; i < 9; i++) max(4 + i, KF_COUNT - 1);
  one(16);
  if ([18, 19, 20, 21].some(o => r[o] > 9)) r.fill(0xFF, 18, 22);
  for (let i = 0; i < 16; i++) { const v = r[22 + 2 * i] | r[23 + 2 * i] << 8; if (v >= 999) r[22 + 2 * i] = r[23 + 2 * i] = 0xFF; }
  one(56); one(68);
  const la = gx.get(r, "pos_lat"), lo = gx.get(r, "pos_lon");
  r[80] = r[80] === 1 && la >= -9000000 && la <= 9000000 && lo >= -18000000 && lo <= 18000000 ? 1 : 0;
  max(81, 2); max(82, 6); one(83); max(84, 2); max(85, 15); one(87); max(89, 9); max(90, 2); one(91); max(92, 3); one(93); max(106, 3); max(108, 2);
  if (r[109] > 50) r[109] = 50;
  strClean(r, 58, 10); strClean(r, 110, 14); for (let i = 0; i < 3; i++) strClean(r, 164 + 24 * i, 24);
  return gxSeal(r);
}

// ---- Text ----
const T_RECEIPTS = 1, T_BG = 2, T_HIGH = 4, T_GMRS = 8;
const QUICK0 = ["OK", "YES", "NO", "ON MY WAY", "CALL ME", "WHERE ARE YOU?", "BACK SOON", "73"];
function textDefaults() { const r = new Uint8Array(212); QUICK0.forEach((q, i) => tx.set(r, "quick" + i, q)); return r; }
const callOk = c => /^[A-Z0-9/]{3,10}$/.test(c) && /[A-Z]/.test(c) && /[0-9]/.test(c);    // txp.c TXP_CallOk

// ---- APRS (sigset.c SIG_Pack / SIG_Unpack, layout 2) ----
const APRS_FREQ = [[0, "144.390 USA, Canada"], [1, "144.800 Europe"], [2, "145.175 Australia"], [3, "144.575 New Zealand"], [4, "144.640 China"], [5, "144.660 Japan"], [6, "144.930 Argentina"], [7, "145.570 Brazil"], [8, "145.825 Space station"], [9, "Another frequency"]];
const APRS_EVERY = [0, 2, 5, 10, 15, 20, 30, 60];
function aprsSeal(r) {
  r[0] = 0x57; r[1] = 0x53; r[2] = 2;
  r[3] &= 1; r[4] &= 15; if (r[5] >= 8) r[5] = 0; r[6] &= 1;
  const cf = ap.get(r, "cfreq") >>> 0; if (cf < 14400000 || cf > 14800000) ap.set(r, "cfreq", 0);
  if (r[16] > 9 || (r[16] === 9 && !ap.get(r, "cfreq"))) r[16] = 0;
  if (r[17] > 2) r[17] = 0;
  r[18] &= 1; r[19] &= 1; r[52] = 0; r[53] = r[53] >= 2 && r[53] <= 4 ? r[53] : 0; if (r[58] > 7) r[58] = 0;
  const la = ap.get(r, "lat"), lo = ap.get(r, "lon"); if (la < -9000000 || la > 9000000 || lo < -18000000 || lo > 18000000) r[6] = 0;
  r[15] = r[58] === 3 ? 1 : r[58] === 5 ? 2 : r[58] === 6 ? 3 : 0;
  r.fill(0xFF, 59, 254);
  const c = crc16(r.subarray(0, 254)); r[254] = c & 255; r[255] = c >> 8;
  return r;
}
function aprsDefaults() { const r = new Uint8Array(256); r[4] = 7; return aprsSeal(r); }
const aprsGood = r => !!r && r.length === 256 && r[0] === 0x57 && r[1] === 0x53 && (r[2] === 2 || r[2] === 1) && crc16(r.subarray(0, 254)) === (r[254] | r[255] << 8);

// ---- places: "FN31pr", "41.7 -72.7" ----
function placeParse(s) {
  const v = String(s || "").trim();
  if (!v) return null;
  let m = v.match(/^([A-R]{2})([0-9]{2})([A-X]{2})?$/i);
  if (m) {
    const a = m[1].toUpperCase(), b = (m[3] || "").toUpperCase();
    let lon = (a.charCodeAt(0) - 65) * 20 - 180 + +m[2][0] * 2, lat = (a.charCodeAt(1) - 65) * 10 - 90 + +m[2][1];
    if (b) { lon += (b.charCodeAt(0) - 65) / 12 + 1 / 24; lat += (b.charCodeAt(1) - 65) / 24 + 1 / 48; } else { lon += 1; lat += 0.5; }
    return [Math.round(lat * 1e5), Math.round(lon * 1e5)];
  }
  m = v.match(/^([-+]?\d{1,2}(?:\.\d+)?)\s*[, ]\s*([-+]?\d{1,3}(?:\.\d+)?)$/);
  if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) return [Math.round(+m[1] * 1e5), Math.round(+m[2] * 1e5)];
  throw new Error("Type a grid square (FN31pr) or latitude and longitude (41.7 -72.7).");
}
function gridText(lat, lon) {
  const x = Math.min(359.99999, lon / 1e5 + 180), y = Math.min(179.99999, lat / 1e5 + 90), L = (v, b) => String.fromCharCode(b + Math.floor(v));
  return L(x / 20, 65) + L(y / 10, 65) + Math.floor(x % 20 / 2) + Math.floor(y % 10) + L(x % 2 * 12, 97) + L(y % 1 * 24, 97);
}

/** the extension's areas in one go: { x: { gx, zones, text, aprs, boot (null: not read), pics: [head or null] }, status } */
async function readAll(link, { progress = () => {} } = {}) {
  const x = { boot: null, pics: [null, null, null, null] };
  const status = statusOf(await xRead(link, AREA.STATUS)); progress(0.02);
  x.gx = await xRead(link, AREA.GX); progress(0.06);
  x.text = await xRead(link, AREA.TEXT); x.aprs = await xRead(link, AREA.APRS); progress(0.12);
  x.zones = await xRead(link, AREA.ZONES, 0, 4096, f => progress(0.12 + 0.3 * f));
  for (let i = 0; i < 4; i++) x.pics[i] = WX.pics.headOf(await xRead(link, AREA.PIC + i, 0, 64));
  progress(0.5);
  if (x.gx[108]) x.boot = await xRead(link, AREA.BOOT, 0, 32768, f => progress(0.5 + 0.5 * f));
  if (!gxGood(x.gx)) x.gx = gxDefaults();
  if (!aprsGood(x.aprs)) x.aprs = aprsDefaults();
  progress(1);
  return { x, status };
}
Object.assign(WX, { ext: { OP, AREA, SIZE, NAME, CHUNK, frame, guardX, ask, info, xRead, xLook, unpack, xWrite, xClear, statusOf, readAll, crc32, gx, tx, ap, GXF, TXF, APF, flen, gxSeal, gxDefaults, gxGood, gxLimits, KF_COUNT,
  T_RECEIPTS, T_BG, T_HIGH, T_GMRS, QUICK0, textDefaults, callOk, APRS_FREQ, APRS_EVERY, aprsSeal, aprsDefaults, aprsGood, placeParse, gridText } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

