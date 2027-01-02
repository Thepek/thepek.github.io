// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// mini: the UV-5R Mini's cable memory as WaveX Mini keeps it, byte for byte as the firmware reads and writes it:
// channels (src/open/store/channels.c), the VFO pair and the settings block (src/open/store/settings.c), sub-audio
// tones (src/open/radio/tones.c), what the cable link serves (src/wavex/prog.c) and the transmit plan (src/wavex/radio.c
// WR_TxAllowed). Frequencies here are in Hz; the radio keeps them in 10 Hz units.
(function (WX) {
"use strict";

// ---- the cable memory map (prog.c, research/HARDWARE.md) ----
const MAP = {
  BLOCK: 0x40,                    // what one R / W carries (as CHIRP and the installer)
  CH: 0x0000, CH_N: 999, CH_SIZE: 32,
  CH_AREA: 0x7D00,                // the channel blocks this tool reads and writes: 0x0000-0x7CFF (999 records end at 0x7CE0)
  VFO: 0x8000, VFO_LEN: 64,       // VFO A and B, 32 bytes each (served from the radio's VFO log)
  SET: 0x9000, SET_LEN: 64,       // the settings block (served from the settings log)
  DTMF: 0xA000, DTMF_END: 0xA1C0, // ANI, PTT-ID codes (CHIRP's part of the block; WaveX's own data from 0xA800 is never touched)
  CAL: 0xF000, CAL_END: 0xF280,   // the radio's own calibration: read only, never written
  WRITE_TOP: 0xE000,              // nothing at or above this is ever written
};

// ---- tones (tones.c): 0 none; 1..105 DCS normal; 106..210 DCS inverted; 600..3000 CTCSS in 0.1 Hz ----
const DCS = [0o023, 0o025, 0o026, 0o031, 0o032, 0o036, 0o043, 0o047, 0o051, 0o053, 0o054, 0o065, 0o071, 0o072, 0o073,
  0o074, 0o114, 0o115, 0o116, 0o122, 0o125, 0o131, 0o132, 0o134, 0o143, 0o145, 0o152, 0o155, 0o156, 0o162,
  0o165, 0o172, 0o174, 0o205, 0o212, 0o223, 0o225, 0o226, 0o243, 0o244, 0o245, 0o246, 0o251, 0o252, 0o255,
  0o261, 0o263, 0o265, 0o266, 0o271, 0o274, 0o306, 0o311, 0o315, 0o325, 0o331, 0o332, 0o343, 0o346, 0o351,
  0o356, 0o364, 0o365, 0o371, 0o411, 0o412, 0o413, 0o423, 0o431, 0o432, 0o445, 0o446, 0o452, 0o454, 0o455,
  0o462, 0o464, 0o465, 0o466, 0o503, 0o506, 0o516, 0o523, 0o526, 0o532, 0o546, 0o565, 0o606, 0o612, 0o624,
  0o627, 0o631, 0o632, 0o645, 0o654, 0o662, 0o664, 0o703, 0o712, 0o723, 0o731, 0o732, 0o734, 0o743, 0o754];
const CTCSS = [630, 670, 693, 719, 744, 770, 797, 825, 854, 885, 915, 948, 974, 1000, 1035, 1072, 1109,
  1148, 1188, 1230, 1273, 1318, 1365, 1413, 1462, 1514, 1567, 1598, 1622, 1655, 1679, 1713,
  1738, 1773, 1799, 1835, 1862, 1899, 1928, 1966, 1995, 2035, 2065, 2107, 2181, 2257, 2291,
  2336, 2418, 2503, 2541];
const DCS_N = DCS.length;         // 105
function toneKind(t) {            // TONE_Kind
  if (t === 0 || t === 0xFFFF) return "none";
  if (t >= 600) return t <= 3000 ? "ctcss" : "none";
  if (t <= DCS_N) return "dcsn";
  if (t <= 2 * DCS_N) return "dcsi";
  return "none";
}
const toneNorm = t => toneKind(t) === "none" ? 0 : t;   // TONE_Normalise
const oct3 = c => c.toString(8).padStart(3, "0");
function toneText(t) {
  switch (toneKind(t)) {
    case "ctcss": return (t / 10).toFixed(1);
    case "dcsn": return "D" + oct3(DCS[t - 1]) + "N";
    case "dcsi": return "D" + oct3(DCS[t - 1 - DCS_N]) + "I";
    default: return "Off";
  }
}
// "88.5", "D023N", "023", "D23I", "off" -> the radio's value; throws with a plain reason
// A DCS code: D and its digits (D023N, D23, D023I), or three octal digits with N or I (023N), or three octal digits
// that are a code the radio has (023, 754). Anything else numeric is a CTCSS tone in Hz (88.5, 100, 100.0).
function toneParse(s) {
  const v = String(s == null ? "" : s).trim().toUpperCase().replace(/\s+/g, "");
  if (!v || v === "OFF" || v === "NONE" || v === "-" || v === "0") return 0;
  let d = v.match(/^D([0-7]{1,3})([NIR]?)$/) || v.match(/^([0-7]{3})([NIR])$/);
  if (!d && /^[0-7]{3}$/.test(v) && (v[0] === "0" || DCS.includes(parseInt(v, 8)))) d = [v, v, ""];
  if (d) {
    const code = parseInt(d[1], 8), k = DCS.indexOf(code);
    if (k < 0) throw new Error("D" + oct3(code) + " isn't a DCS code the radio has");
    return k + 1 + (d[2] === "I" || d[2] === "R" ? DCS_N : 0);
  }
  const f = v.replace(/HZ$/, "");
  if (/^\d{2,3}(\.\d)?$/.test(f)) {
    const t = Math.round(parseFloat(f) * 10);
    if (t < 600 || t > 3000) throw new Error(f + " Hz is outside 60.0-300.0 Hz");
    return t;
  }
  throw new Error("\"" + s + "\" isn't a tone: type 88.5, D023N, D023I or Off");
}
const toneStandard = t => toneKind(t) !== "ctcss" || CTCSS.includes(t);
const TONE_LIST = ["Off"].concat(CTCSS.map(t => (t / 10).toFixed(1)), DCS.map(c => "D" + oct3(c) + "N"), DCS.map(c => "D" + oct3(c) + "I"));

// ---- frequencies ----
const STEPS = [2500, 5000, 6250, 10000, 12500, 20000, 25000, 50000, 100000];   // Hz; the stock steps (app.c STEPS)
function bcdGet(b, o) {           // little-endian BCD, 4 bytes, 10 Hz units -> Hz, or null
  let v = 0;
  for (let i = 3; i >= 0; i--) { const hi = b[o + i] >> 4, lo = b[o + i] & 15; if (hi > 9 || lo > 9) return null; v = v * 100 + hi * 10 + lo; }
  return v * 10;
}
function bcdPut(b, o, hz) {
  let v = Math.round(hz / 10);
  for (let i = 0; i < 4; i++) { const two = v % 100; b[o + i] = (Math.floor(two / 10) << 4) | (two % 10); v = Math.floor(v / 100); }
}
function digitsGet(b, o, n) {     // one decimal digit a byte (settings.c digits())
  let v = 0;
  for (let i = 0; i < n; i++) { if (b[o + i] > 9) return null; v = v * 10 + b[o + i]; }
  return v;
}
function digitsPut(b, o, n, v) { for (let i = n - 1; i >= 0; i--) { b[o + i] = v % 10; v = Math.floor(v / 10); } }
// "146.52", "146520", "462.5625 MHz" -> Hz on the 10 Hz grid the radio keeps, or throws
function mhzParse(s) {
  let v = String(s == null ? "" : s).trim().toLowerCase().replace(/mhz$/, "").trim();
  if (!v) throw new Error("empty");
  if (/^\d{6,9}$/.test(v) && !v.includes(".")) v = v.slice(0, 3) + "." + v.slice(3);   // 146520 as typed on the radio
  if (!/^\d{1,4}(\.\d{0,8})?$/.test(v)) throw new Error("\"" + s + "\" isn't a frequency in MHz");
  const [w, f = ""] = v.split(".");
  const hz10 = parseInt(w, 10) * 100000 + Math.round(parseFloat("0." + (f || "0")) * 100000);
  return hz10 * 10;
}
function mhzText(hz, places) {    // 146520000 -> "146.52000"; places: decimals (default: 5, trailing zeros past the 3rd cut)
  if (hz == null) return "";
  const s = (hz / 1e6).toFixed(5);
  if (places != null) return (hz / 1e6).toFixed(places);
  return s.replace(/(\.\d{3}\d*?)0+$/, "$1");
}
function offsetText(hz) { return mhzText(hz).replace(/^0(?=\.)/, "0"); }

// WaveX tunes 18-660 and 840-1000 MHz (the VFO's range; a channel's 8 BCD digits stop at 999.99999)
const tunable = hz => (hz >= 18e6 && hz <= 660e6) || (hz >= 840e6 && hz <= 999.99999e6);
const airband = hz => hz >= 108e6 && hz < 136e6;
const noTxPath = hz => airband(hz) || (hz >= 200e6 && hz < 300e6);   // radio.c band_of: no transmit path there
// the transmit plan of WaveX's Ham + GMRS range (radio.c WR_TxAllowed): 144-148 and 430-450 MHz with the whole channel
// inside, GMRS 462.5500-462.7250 every 12.5 kHz, 467.550-467.725 every 25 kHz (the repeater inputs)
function hamGmrsTx(hz, narrow) {
  const f = Math.round(hz / 10), half = narrow ? 625 : 800;   // (1.0.4: 8 kHz each side, wide FM; 147.990 fits)
  if (f >= 14400000 + half && f + half <= 14800000) return true;
  if (f >= 43000000 + half && f + half <= 45000000) return true;
  if (f >= 46255000 && f <= 46272500 && (f - 46255000) % 1250 === 0) return true;
  if (f >= 46755000 && f <= 46772500 && (f - 46755000) % 2500 === 0) return true;
  return false;
}
const gmrs = hz => { const f = Math.round(hz / 10); return (f >= 46255000 && f <= 46272500) || (f >= 46755000 && f <= 46772500); };

// ---- a channel record (channels.c CHANNEL_Decode / CHANNEL_Encode) ----
// { rx, tx (0: receive only), rxTone, txTone, low, narrow, scan, pttId, name, ext: {has, mode, mod, modeIdx, step, squelch} }
function chDecode(rec) {
  if (rec[0] === 0xFF) return null;
  const rx = bcdGet(rec, 0);
  if (rx == null || rx === 0) return null;
  let tx;
  if ((rec[4] & rec[5] & rec[6] & rec[7]) === 0xFF) tx = 0;
  else { tx = bcdGet(rec, 4); if (tx == null) tx = 0; else if (tx === 0) tx = rx; }   // 00 00 00 00 reads as simplex
  const has = ((0x5A ^ ((rec[16] + rec[17] + rec[18]) & 255)) & 255) === rec[19];
  let name = "", i = 0;
  for (; i < 12 && rec[20 + i] && rec[20 + i] !== 0xFF; i++) name += rec[20 + i] >= 0x20 && rec[20 + i] < 0x7F ? String.fromCharCode(rec[20 + i]) : "?";
  name = name.replace(/ +$/, "");
  return {
    rx, tx, rxTone: toneNorm(rec[8] | rec[9] << 8), txTone: toneNorm(rec[10] | rec[11] << 8),
    low: (rec[14] & 3) !== 0, pttId: rec[13] & 3, narrow: (rec[15] & 0x40) !== 0, scan: (rec[15] & 0x04) !== 0,
    ext: has ? { has: true, mode: rec[16], mod: rec[17] & 3, modeIdx: rec[17] >> 2 & 3, step: rec[17] >> 4, squelch: rec[18] & 15 } : { has: false },
    name,
  };
}
// old: the record as read (bytes this tool doesn't model are kept from it when it held a channel; else 0, as the radio)
function chEncode(ch, old) {
  const r = new Uint8Array(32), keep = old && old[0] !== 0xFF;
  for (let i = 0; i < 32; i++) r[i] = keep ? old[i] : 0;
  bcdPut(r, 0, ch.rx);
  if (ch.tx) bcdPut(r, 4, ch.tx); else r[4] = r[5] = r[6] = r[7] = 0xFF;
  r[8] = ch.rxTone & 255; r[9] = ch.rxTone >> 8; r[10] = ch.txTone & 255; r[11] = ch.txTone >> 8;
  r[13] = (r[13] & ~3) | ((ch.pttId || 0) & 3);
  r[14] = (r[14] & ~3) | (ch.low ? 1 : 0);
  r[15] = (r[15] & ~0x44) | (ch.narrow ? 0x40 : 0) | (ch.scan ? 0x04 : 0);
  const x = ch.ext || { has: false };
  if (x.has) {
    r[16] = x.mode & 255;
    r[17] = (x.mod & 3) | (x.modeIdx & 3) << 2 | (x.step & 15) << 4;
    r[18] = x.squelch & 15;
    r[19] = (0x5A ^ ((r[16] + r[17] + r[18]) & 255)) & 255;
  }
  const nm = asciiName(ch.name);
  for (let i = 0; i < 12; i++) r[20 + i] = i < nm.length ? nm.charCodeAt(i) : 0;
  return r;
}
const EMPTY_REC = () => new Uint8Array(32).fill(0xFF);   // CHANNEL_Delete
function asciiName(s) { return String(s || "").replace(/[^\x20-\x7E]/g, "?").slice(0, 12).replace(/ +$/, ""); }

// ---- the VFO pair (settings.c SETTINGS_DecodeVfo / SETTINGS_EncodeVfo) ----
// { freq, offset, shift (+1, -1, 0), rxTone, txTone, low, narrow, step (index), squelch (0-9 or null) }
function vfoDecode(rec) {
  const f = digitsGet(rec, 0, 8);
  if (f == null || f === 0) return null;
  const off = digitsGet(rec, 20, 7), sh = rec[14] >> 5 & 3;
  return {
    freq: f * 10, offset: off == null ? 0 : off * 100, shift: sh === 1 ? 1 : sh === 2 ? -1 : 0,
    rxTone: toneNorm(rec[8] | rec[9] << 8), txTone: toneNorm(rec[10] | rec[11] << 8),
    low: rec[16] !== 0, narrow: (rec[17] & 0x40) !== 0, step: rec[19] <= 8 ? rec[19] : 4,
    squelch: (rec[31] & 0xF0) === 0xA0 && (rec[31] & 15) <= 9 ? rec[31] & 15 : null,
  };
}
function vfoEncode(v, base) {
  const r = Uint8Array.from(base && base.length === 32 ? base : new Uint8Array(32));
  const old = vfoDecode(r);
  r[18] = old && old.freq === v.freq ? r[18] : airband(v.freq) ? 4 : 0;   // byte18_for
  digitsPut(r, 0, 8, Math.round(v.freq / 10));
  r[8] = v.rxTone & 255; r[9] = v.rxTone >> 8; r[10] = v.txTone & 255; r[11] = v.txTone >> 8;
  r[14] = (r[14] & ~0x60) | (v.shift > 0 ? 0x20 : v.shift < 0 ? 0x40 : 0);
  r[16] = v.low ? 1 : 0;
  r[17] = (r[17] & ~0x40) | (v.narrow ? 0x40 : 0);
  r[19] = v.step;
  if (v.squelch != null && v.squelch <= 9) r[31] = 0xA0 | v.squelch;
  digitsPut(r, 20, 7, Math.round(v.offset / 100));
  return r;
}

// ---- the settings block: the stock bytes WaveX Mini uses (app.c, apps.c, scan.c) ----
const SET = {
  squelch: { at: 0x00, label: "Squelch", options: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => [v, String(v)]), help: "0 opens on anything; 9 needs a strong signal. As Settings > Squelch on the radio." },
  light: { at: 0x03, label: "Backlight", options: [[0, "Always on"], [1, "5 s"], [2, "10 s"], [3, "15 s"], [4, "20 s"]], help: "How long the screen stays lit after a key, PTT or a signal." },
  dual: { at: 0x04, label: "Dual watch", options: [[0, "Off"], [1, "On"]], help: "Listen to both sides, A and B." },
  bcl: { at: 0x0F, label: "Busy lock", options: [[0, "Off"], [1, "On"]], help: "No transmitting while a signal is heard (every channel and the VFO)." },
};
const SET_TOT = 0x05;              // stock units of 15 s; WaveX keeps its own time-out (Settings on the radio) and only mirrors it here
function setDecode(raw) {
  const o = {};
  for (const k in SET) { const v = raw[SET[k].at]; o[k] = SET[k].options.some(x => x[0] === v) ? v : null; }
  o.tot = raw[SET_TOT];
  return o;
}
function setEncode(vals, base) {
  const r = Uint8Array.from(base);
  for (const k in SET) if (vals[k] != null && SET[k].options.some(x => x[0] === vals[k])) r[SET[k].at] = vals[k];
  return r;
}

// ---- DTMF / ANI (settings.h: read only here) ----
const DTMF_CH = "0123456789ABCD*#";
function dtmfCode(b, o, n) { let s = ""; for (let i = 0; i < n && b[o + i] !== 0xFF; i++) s += b[o + i] < 16 ? DTMF_CH[b[o + i]] : "?"; return s; }
function dtmfDecode(blk) {        // blk: 0xA000..0xA1BF
  const ptt = blk[6] === 0xFF ? 0 : blk[6] & 3;
  return { id: dtmfCode(blk, 0, 5), pttId: ["Off", "Up code at TX start", "Down code at TX end", "Both"][ptt], up: dtmfCode(blk, 0x180, 16), down: dtmfCode(blk, 0x190, 16) };
}

// ---- what the radio says about itself ----
function bandsDecode(f) {         // the "F" answer: four pairs of BCD MHz (from 0xF230, the flags left out)
  const out = [], bcd2 = (a, b) => { const s = [a >> 4, a & 15, b >> 4, b & 15]; return s.some(d => d > 9) ? null : s.reduce((n, d) => n * 10 + d, 0); };
  for (let i = 0; i + 4 <= (f ? f.length : 0); i += 4) {
    const lo = bcd2(f[i], f[i + 1]), hi = bcd2(f[i + 2], f[i + 3]);
    if (lo != null && hi != null && lo > 0 && lo < hi && hi <= 1300) out.push([lo, hi]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
const inBands = (hz, bands) => !bands || !bands.length || bands.some(([lo, hi]) => hz >= lo * 1e6 && hz <= hi * 1e6);
function modelText(m) {           // "5RMINI  +L" and five bytes from 0xF251
  if (!m) return "";
  return String.fromCharCode(...m).replace(/[^\x20-\x7e]/g, ".").replace(/\s+/g, " ").trim();
}
function crc16(p) {               // CRC-16/XMODEM, as settings.c
  let c = 0;
  for (const b of p) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
  return c;
}
const calId = cal => cal && cal[0] !== 0xFF ? crc16(cal).toString(16).toUpperCase().padStart(4, "0") : "";

// ---- checks before anything goes to the radio ----
// a row: { slot, ch } -> [{ lvl: "err"|"warn"|"info", col, msg }]
function chProblems(ch, bands) {
  const p = [];
  if (!ch) return p;
  if (!tunable(ch.rx)) p.push({ lvl: "err", col: "rx", msg: mhzText(ch.rx) + " MHz: WaveX tunes 18-660 and 840-1000 MHz" });
  if (ch.tx) {
    if (!tunable(ch.tx)) p.push({ lvl: "err", col: "tx", msg: "Transmit " + mhzText(ch.tx) + " MHz: outside what the radio can tune" });
    else if (noTxPath(ch.tx)) p.push({ lvl: "warn", col: "tx", msg: "Transmit " + mhzText(ch.tx) + " MHz: this radio has no transmitter there (receive only)" });
    else if (!inBands(ch.tx, bands)) p.push({ lvl: "warn", col: "tx", msg: "Transmit " + mhzText(ch.tx) + " MHz: outside the radio's factory range (" + bands.map(b => b[0] + "-" + b[1]).join(", ") + " MHz)" });
  }
  if (!toneStandard(ch.rxTone)) p.push({ lvl: "warn", col: "rxTone", msg: "Receive tone " + toneText(ch.rxTone) + " Hz isn't a standard tone" });
  if (!toneStandard(ch.txTone)) p.push({ lvl: "warn", col: "txTone", msg: "Transmit tone " + toneText(ch.txTone) + " Hz isn't a standard tone" });
  if (airband(ch.rx)) p.push({ lvl: "info", col: "rx", msg: "Air band: the radio receives it in AM" });
  return p;
}
// the TX? hint: what WaveX's Ham + GMRS range does with this channel (the radio decides; this is a guide)
function txHint(ch) {
  if (!ch) return null;
  if (!ch.tx) return { k: "rx", t: "RX only", tip: "A receive-only channel" };
  if (noTxPath(ch.tx)) return { k: "no", t: "No TX", tip: "This radio has no transmitter at " + mhzText(ch.tx) + " MHz" };
  if (hamGmrsTx(ch.tx, ch.narrow)) return { k: "ok", t: gmrs(ch.tx) ? "GMRS" : "Ham", tip: "WaveX's Ham + GMRS range transmits here (call sign rules apply)" };
  if (gmrs(ch.tx)) return { k: "warn", t: "RX in Ham+GMRS", tip: "WaveX's Ham + GMRS range keeps GMRS channels 8-14 (467.5625-467.7125) receive only" };
  return { k: "warn", t: "RX in Ham+GMRS", tip: "WaveX's Ham + GMRS range won't transmit here; only a radio set to its full factory range would" };
}

Object.assign(WX, { MAP, DCS, CTCSS, STEPS, toneKind, toneNorm, toneText, toneParse, toneStandard, TONE_LIST, bcdGet, bcdPut, digitsGet, digitsPut,
  mhzParse, mhzText, offsetText, tunable, airband, noTxPath, hamGmrsTx, gmrs, chDecode, chEncode, EMPTY_REC, asciiName, vfoDecode, vfoEncode,
  SET, SET_TOT, setDecode, setEncode, dtmfDecode, bandsDecode, inBands, modelText, crc16, calId, chProblems, txHint });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

