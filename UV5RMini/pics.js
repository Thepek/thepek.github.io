// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// pics: pictures as the radio keeps them. The four SSTV slots (src/wavex/pics.h: a 64-byte head, then the picture as
// Robot 36 sends it: 240 rows of brightness, a row of one colour difference with each) and the 128 x 128 RGB565 power-on
// picture, high byte first, with error-spreading (Floyd-Steinberg) so a photo has no steps in its sky.
(function (WX) {
"use strict";
const W = 320, H = 240, CW = 160, DATA = 64, LEN = 115200, SIZE = DATA + LEN;
const cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
/** RGBA 320 x 240 -> the 115200 bytes that go on the air */
function encode(px) {
  const out = new Uint8Array(LEN);
  for (let i = 0; i < W * H; i++) out[i] = cl(Math.round(16 + (65.738 * px[4 * i] + 129.057 * px[4 * i + 1] + 25.064 * px[4 * i + 2]) / 256));
  for (let y = 0; y < H; y += 2) for (let x = 0; x < CW; x++) {
    let r = 0, g = 0, b = 0;
    for (const p of [y * W + 2 * x, y * W + 2 * x + 1, (y + 1) * W + 2 * x, (y + 1) * W + 2 * x + 1]) { r += px[4 * p]; g += px[4 * p + 1]; b += px[4 * p + 2]; }
    r /= 4; g /= 4; b /= 4;
    out[W * H + y * CW + x] = cl(Math.round(128 + (112.439 * r - 94.154 * g - 18.285 * b) / 256));         // R-Y with the even line
    out[W * H + (y + 1) * CW + x] = cl(Math.round(128 + (-37.945 * r - 74.494 * g + 112.439 * b) / 256));   // B-Y with the odd one
  }
  return out;
}
/** what a receiver makes of them: RGBA 320 x 240 */
function decode(d) {
  const px = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) { const e = y & ~1; for (let x = 0; x < W; x++) {
    const Y = 298.082 * (d[y * W + x] - 16), ry = d[W * H + e * CW + (x >> 1)] - 128, by = d[W * H + (e + 1) * CW + (x >> 1)] - 128, o = 4 * (y * W + x);
    px[o] = (Y + 408.583 * ry) / 256; px[o + 1] = (Y - 100.291 * by - 208.12 * ry) / 256; px[o + 2] = (Y + 516.411 * by) / 256; px[o + 3] = 255;
  } }
  return px;
}
/** a whole slot: head and picture (done left FF: the radio marks it once it has checked it) */
function makeSlot(px, name) {
  const s = new Uint8Array(SIZE), v = new DataView(s.buffer), d = encode(px);
  v.setUint32(0, 0x43505857, true); s[4] = 1; s[5] = 1; v.setUint16(8, W, true); v.setUint16(10, H, true); v.setUint32(12, LEN, true); v.setUint32(16, WX.ext.crc32(d), true);
  const nm = String(name || "PICTURE").replace(/[^\x20-\x7E]/g, "?").slice(0, 23); for (let i = 0; i < nm.length; i++) s[20 + i] = nm.charCodeAt(i);
  s.fill(0xFF, 60, 64); s.set(d, DATA);
  return s;
}
/** the first 64 bytes of a slot -> { name, crc } of a whole picture, or null */
function headOf(b) {
  const v = new DataView(b.buffer, b.byteOffset, 64);
  if (v.getUint32(0, true) !== 0x43505857 || b[4] !== 1 || b[5] !== 1 || v.getUint32(12, true) !== LEN || v.getUint32(60, true) !== 0x454E4F44) return null;
  let name = ""; for (let i = 20; i < 44 && b[i]; i++) name += b[i] >= 32 && b[i] < 127 ? String.fromCharCode(b[i]) : "?";
  return { name, crc: v.getUint32(16, true) };
}
const slotGood = s => s.length >= SIZE && WX.ext.crc32(s.subarray(DATA, SIZE)) === new DataView(s.buffer, s.byteOffset).getUint32(16, true);

// ---- RGB565 ----
const to565 = (r, g, b) => (Math.floor((r * 31 + 127) / 255) << 11 | Math.floor((g * 63 + 127) / 255) << 5 | Math.floor((b * 31 + 127) / 255));   // wx.h RGB()
const from565 = c => [Math.round((c >> 11) * 255 / 31), Math.round((c >> 5 & 63) * 255 / 63), Math.round((c & 31) * 255 / 31)];
const hex = c => "#" + from565(c).map(v => v.toString(16).padStart(2, "0")).join("");
const unhex = h => { const n = parseInt(h.slice(1), 16); return to565(n >> 16, n >> 8 & 255, n & 255); };
/** RGBA (w x h) -> RGB565, high byte first */
function dither(px, w, h, on = true) {
  const f = new Float32Array(w * h * 3), out = new Uint8Array(w * h * 2);
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) f[3 * i + k] = px[4 * i + k];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = [0, 1, 2].map(k => cl(Math.round(f[3 * i + k]))), c = to565(a[0], a[1], a[2]), q = from565(c);
    out[2 * i] = c >> 8; out[2 * i + 1] = c & 255;
    if (on) for (let k = 0; k < 3; k++) { const e = cl(f[3 * i + k]) - q[k]; if (x + 1 < w) f[3 * (i + 1) + k] += e * 7 / 16; if (y + 1 < h) { if (x) f[3 * (i + w - 1) + k] += e * 3 / 16; f[3 * (i + w) + k] += e * 5 / 16; if (x + 1 < w) f[3 * (i + w + 1) + k] += e / 16; } }
  }
  return out;
}
// two white pixels at the start read as "no picture" (proglink.c): the first one goes a shade off, as the radio does it
function bootSeal(b) { if (b[0] === 0xFF && b[1] === 0xFF && b[2] === 0xFF && b[3] === 0xFF) b[1] = 0xDF; return b; }
/** RGB565, high byte first -> RGBA */
function rgba565(b, n = b.length / 2) { const o = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) { const q = from565(b[2 * i] << 8 | b[2 * i + 1]); o[4 * i] = q[0]; o[4 * i + 1] = q[1]; o[4 * i + 2] = q[2]; o[4 * i + 3] = 255; } return o; }
Object.assign(WX, { pics: { W, H, SIZE, LEN, DATA, encode, decode, makeSlot, headOf, slotGood, to565, from565, hex, unhex, dither, bootSeal, rgba565 } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

