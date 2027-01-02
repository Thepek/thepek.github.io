// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// zones: the zone table (MMZ1 v1, src/wavex/zone.h): up to 24 named sets of the radio's 999 channels, with Codeplug
// Studio's scan sets (MMZS v1) kept. The same bytes as the radio's own ZN_Build makes (tests/xcheck).
(function (WX) {
"use strict";
const MAX = 24, NAMES = 0x200, BITS = 0x400, STREAM = 576, CUT = 448, SLOTS = 999, SET_BITS = (STREAM - 22) * 8;
const bit = (b, n) => b[n >> 3] >> (n & 7) & 1;
const crcOver = parts => { const n = parts.reduce((s, p) => s + p.length, 0), a = new Uint8Array(n); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; } return WX.crc16(a); };
const genOf = c => c === 0 ? 1 : c === 0xFFFF ? 0xFFFE : c;
const count = b => { let n = 0; for (let i = 0; i < SLOTS; i++) n += bit(b, i); return n; };
const nameOk = s => /^[\x20-\x7E]{1,12}$/.test(s) && /[^ ]/.test(s);
const EMPTY = () => ({ state: "blank", sets: false, zones: [] });

/** a 4 KB sector -> { state: blank | table | foreign, sets, zones: [{ name, bits, skip }] }; skip: members left out of the zone's scan */
function parse(s) {
  if (!s || s.every(v => v === 0xFF)) return EMPTY();
  const bad = { state: "foreign", sets: false, zones: [] };
  if (!(s[0] === 77 && s[1] === 77 && s[2] === 90 && s[3] === 49 && s[4] === 1 && s[5] <= MAX && !s[6] && (s[8] | s[9] << 8) === SLOTS)) return bad;
  const n = s[5], names = s.subarray(NAMES, NAMES + 16 * n), maps = s.subarray(BITS, BITS + 128 * n), zones = [];
  const crc = crcOver([s.subarray(0, 62), names, maps]);
  if (crc !== (s[62] | s[63] << 8)) return bad;
  for (let z = 0; z < n; z++) {
    let nm = "", i = 0; const p = names.subarray(16 * z, 16 * z + 12);
    for (; i < 12 && p[i] >= 0x20 && p[i] <= 0x7E; i++) nm += String.fromCharCode(p[i]);
    if (!nm || p.subarray(i).some(v => v)) return bad;
    const b = maps.slice(128 * z, 128 * z + 128);
    if (b[124] & 0x80 || b[125] || b[126] || b[127]) return bad;
    zones.push({ name: nm, bits: b, skip: new Uint8Array(128) });
  }
  const st = new Uint8Array(STREAM); st.set(s.subarray(0x40, 0x40 + CUT)); st.set(s.subarray(0x380, 0x380 + STREAM - CUT), CUT);
  return { state: "table", sets: readSets(st, zones, genOf(crc)), zones };
}
function readSets(st, zones, gen) {
  const n = zones.length, len = st[10] | st[11] << 8;
  if (!(st[0] === 77 && st[1] === 77 && st[2] === 90 && st[3] === 83 && st[4] === 1 && st[5] === n && !st[6] && !st[7] && !st[12] && !st[13] && (st[8] | st[9] << 8) === gen) || len > STREAM - 22) return false;
  let used = 0; const kind = [];
  for (let z = 0; z < MAX; z++) { const k = st[16 + (z >> 2)] >> (2 * (z & 3)) & 3; if (z < n ? k > 1 : k) return false; kind.push(k); if (k) used += count(zones[z].bits); }
  if (((used + 7) >> 3) !== len || (used % 8 && st[21 + len] >> (used % 8))) return false;
  if (crcOver([st.subarray(0, 14), st.subarray(16, 22 + len)]) !== (st[14] | st[15] << 8)) return false;
  let at = 0;
  zones.forEach((z, i) => { if (kind[i]) for (let m = 0; m < SLOTS; m++) if (bit(z.bits, m)) { if (!bit(st.subarray(22), at)) z.skip[m >> 3] |= 1 << (m & 7); at++; } });
  return true;
}
/** the sector for a table, as zone.c ZN_Build makes it */
function build(t) {
  if (t.zones.length > MAX) throw new Error("24 zones at most.");
  const out = new Uint8Array(4096).fill(0xFF), n = t.zones.length;
  out.fill(0, 0, 64); out.set([77, 77, 90, 49, 1, n, 0, 0, SLOTS & 255, SLOTS >> 8]);
  t.zones.forEach((z, i) => {
    if (!nameOk(z.name)) throw new Error("Zone " + (i + 1) + ": a name has 1 to 12 plain letters, digits or signs.");
    const nm = out.subarray(NAMES + 16 * i, NAMES + 16 * i + 16), bm = out.subarray(BITS + 128 * i, BITS + 128 * i + 128);
    nm.fill(0); for (let k = 0; k < z.name.length; k++) nm[k] = z.name.charCodeAt(k);
    bm.set(z.bits); bm[124] &= 0x7F; bm[125] = bm[126] = bm[127] = 0;
    const c = count(bm); nm[12] = c & 255; nm[13] = c >> 8;
  });
  const crc = crcOver([out.subarray(0, 62), out.subarray(NAMES, NAMES + 16 * n), out.subarray(BITS, BITS + 128 * n)]);
  out[62] = crc & 255; out[63] = crc >> 8;
  if (t.sets) writeSets(out, t.zones, genOf(crc));
  return out;
}
function writeSets(out, zones, gen) {
  const st = new Uint8Array(STREAM), kind = []; let room = 0;
  zones.forEach(z => { const c = count(z.bits); let left = 0; for (let m = 0; m < SLOTS; m++) left += bit(z.bits, m) & bit(z.skip, m); const k = left && room + c <= SET_BITS ? 1 : 0; if (k) room += c; kind.push(k); });
  let at = 0;
  zones.forEach((z, i) => { if (kind[i]) for (let m = 0; m < SLOTS; m++) if (bit(z.bits, m)) { if (!bit(z.skip, m)) st[22 + (at >> 3)] |= 1 << (at & 7); at++; } });
  const len = (at + 7) >> 3;
  st.set([77, 77, 90, 83, 1, zones.length, 0, 0, gen & 255, gen >> 8, len & 255, len >> 8]);
  kind.forEach((k, i) => { if (k) st[16 + (i >> 2)] |= 1 << (2 * (i & 3)); });
  const c = crcOver([st.subarray(0, 14), st.subarray(16, 22 + len)]); st[14] = c & 255; st[15] = c >> 8;
  for (let i = 0; i < 22 + len; i++) out[i < CUT ? 0x40 + i : 0x380 + i - CUT] = st[i];
}
const same = (a, b) => a.zones.length === b.zones.length && (a.state === "foreign") === (b.state === "foreign") && a.zones.every((z, i) => z.name === b.zones[i].name && z.bits.every((v, k) => v === b.zones[i].bits[k]) && z.skip.every((v, k) => (v & z.bits[k]) === (b.zones[i].skip[k] & z.bits[k])));
const members = z => { const o = []; for (let m = 0; m < SLOTS; m++) if (bit(z.bits, m)) o.push(m); return o; };
const has = (z, m) => !!bit(z.bits, m);
function put(z, m, on) { const k = 1 << (m & 7); if (on) z.bits[m >> 3] |= k; else { z.bits[m >> 3] &= ~k; z.skip[m >> 3] &= ~k; } }
function make(name, slots = []) { const z = { name, bits: new Uint8Array(128), skip: new Uint8Array(128) }; slots.forEach(s => put(z, s, true)); return z; }
/** the channels moved: map[old slot] = new slot, or -1 for one that is gone */
function remap(t, map) {
  for (const z of t.zones) { const b = new Uint8Array(128), k = new Uint8Array(128); for (let m = 0; m < SLOTS; m++) if (bit(z.bits, m) && map[m] >= 0) { const to = map[m]; b[to >> 3] |= 1 << (to & 7); if (bit(z.skip, m)) k[to >> 3] |= 1 << (to & 7); } z.bits = b; z.skip = k; }
  return t;
}
Object.assign(WX, { zones: { MAX, EMPTY, parse, build, same, members, has, put, make, remap, nameOk, count } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

