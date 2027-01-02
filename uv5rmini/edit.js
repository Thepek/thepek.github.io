// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// edit: the editor's copy of the radio (the same regions the cable reads: ch, vfo, set, dtmf, cal), the changes made to
// it, and what a write has to do: the units (channel records, VFO sides, setting bytes) that differ from the radio as
// last read, and the same in words for the confirmation.
(function (WX) {
"use strict";
const N = 999, SZ = 32;
const rec = (ed, slot) => ed.ch.subarray(slot * SZ, slot * SZ + SZ);
const sameBytes = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

function getCh(ed, slot) { return WX.chDecode(rec(ed, slot)); }
// put a channel (an object as chDecode gives) or null (empty) in a slot
function setCh(ed, slot, ch) {
  if (slot < 0 || slot >= N) throw new Error("slot " + (slot + 1) + " isn't one of the radio's 999");
  if (!ch) { ed.ch.set(WX.EMPTY_REC(), slot * SZ); return; }
  ed.ch.set(WX.chEncode(ch, rec(ed, slot)), slot * SZ);
}
// a whole record, bytes and all (moving channels keeps their bytes as they were)
const takeRec = (ed, slot) => rec(ed, slot).slice();
const putRec = (ed, slot, r) => ed.ch.set(r, slot * SZ);
const filled = (ed, slot) => !!getCh(ed, slot);
function usedSlots(ed) { const o = []; for (let s = 0; s < N; s++) if (filled(ed, s)) o.push(s); return o; }
const isEmptyRec = r => r.every(v => v === 0xFF);
// the channels moved (map[old slot] = new slot, -1 gone): the zones and SIMPLE MODE's list go with them (0.2.0)
function follow(ed, map) {
  if (!ed.x) return;
  const Z = WX.zones, t = Z.parse(ed.x.zones), X = WX.ext;
  if (t.state === "table" && t.zones.some(z => Z.members(z).some(m => map[m] !== m))) ed.x.zones = Z.build(Z.remap(t, map));
  const old = X.gx.get(ed.x.gx, "simple_ch"), now = old.map(c => c < N ? (map[c] < 0 ? 0xFFFF : map[c]) : c);
  if (now.some((c, i) => c !== old[i])) { ed.x.gx = ed.x.gx.slice(); X.gx.set(ed.x.gx, "simple_ch", now); X.gxSeal(ed.x.gx); }
}
const straight = () => Array.from({ length: N }, (x, i) => i);

// insert an empty slot at `slot`: everything from there moves down one; slot 999 must be free
function insertAt(ed, slot) {
  if (!isEmptyRec(rec(ed, N - 1)) && filled(ed, N - 1)) throw new Error("Channel 999 is in use: there's no room to move the channels down");
  for (let s = N - 1; s > slot; s--) putRec(ed, s, takeRec(ed, s - 1));
  putRec(ed, slot, WX.EMPTY_REC());
  follow(ed, straight().map(s => s < slot ? s : s + 1 < N ? s + 1 : -1));
}
// take slots out and move the channels after them up (closing the gap)
function removeAndClose(ed, slots) {
  const gone = new Set(slots), keep = [];
  for (let s = 0; s < N; s++) if (!gone.has(s)) keep.push(takeRec(ed, s));
  for (let s = 0; s < N; s++) putRec(ed, s, s < keep.length ? keep[s] : WX.EMPTY_REC());
  let k = 0; follow(ed, straight().map(s => gone.has(s) ? -1 : k++));
}
function clearSlots(ed, slots) { const m = straight(); for (const s of slots) { putRec(ed, s, WX.EMPTY_REC()); m[s] = -1; } follow(ed, m); }
// move a run of slots up (dir -1) or down (+1) by one; the slot it moves over goes to the other end
function moveRun(ed, slots, dir) {
  const a = Math.min(...slots), b = Math.max(...slots);
  if (b - a + 1 !== slots.length) throw new Error("Move works on rows next to each other");
  if ((dir < 0 && a === 0) || (dir > 0 && b === N - 1)) return false;
  const run = []; for (let s = a; s <= b; s++) run.push(takeRec(ed, s));
  const other = takeRec(ed, dir < 0 ? a - 1 : b + 1);
  const start = a + dir;
  run.forEach((r, i) => putRec(ed, start + i, r));
  putRec(ed, dir < 0 ? b : a, other);
  const m = straight(); for (let s = a; s <= b; s++) m[s] = s + dir; m[dir < 0 ? a - 1 : b + 1] = dir < 0 ? b : a; follow(ed, m);
  return true;
}
// channels in the given slots (all used ones when none given) sorted, put back in the same slots in that order;
// close: from slot 1 with no gaps
function sortSlots(ed, by, slots, close) {
  const pick = (slots && slots.length > 1 ? slots : usedSlots(ed)).filter(s => filled(ed, s)).sort((a, b) => a - b);
  const items = pick.map(s => ({ s, r: takeRec(ed, s), ch: getCh(ed, s) }));
  const key = { rx: x => x.ch.rx, name: x => (x.ch.name || "\uffff").toLowerCase(), slot: x => x.s }[by] || (x => x.s);
  items.sort((x, y) => { const a = key(x), b = key(y); return a < b ? -1 : a > b ? 1 : x.s - y.s; });
  const m = straight();
  if (close) { for (const s of pick) putRec(ed, s, WX.EMPTY_REC()); items.forEach((x, i) => { putRec(ed, i, x.r); m[x.s] = i; }); }
  else items.forEach((x, i) => { putRec(ed, pick[i], x.r); m[x.s] = pick[i]; });
  follow(ed, m);
  return items.length;
}
function closeGaps(ed) { return sortSlots(ed, "slot", null, true); }
// first empty slot at or after `from` (wrapping), or -1
function firstFree(ed, from = 0) { for (let k = 0; k < N; k++) { const s = (from + k) % N; if (!filled(ed, s) && isEmptyRec(rec(ed, s))) return s; } for (let k = 0; k < N; k++) { const s = (from + k) % N; if (!filled(ed, s)) return s; } return -1; }

// ---- what a write does ----
// base: the radio as last read (regions); ed: the editor. Returns a plan for proto.writeRadio and its words.
function diffPlan(base, ed) {
  const plan = { ch: new Map(), vfo: [null, null], set: new Map() };
  if (ed.partial) return plan;
  for (let s = 0; s < N; s++) { const a = base.ch.subarray(s * SZ, s * SZ + SZ), b = rec(ed, s); if (!sameBytes(a, b)) plan.ch.set(s, b.slice()); }
  for (const side of [0, 1]) { const a = base.vfo.subarray(32 * side, 32 * side + 32), b = ed.vfo.subarray(32 * side, 32 * side + 32); if (!sameBytes(a, b)) plan.vfo[side] = b.slice(); }
  for (let i = 0; i < 64; i++) if (base.set[i] !== ed.set[i]) plan.set.set(i, ed.set[i]);
  return plan;
}
const planSize = p => p.ch.size + (p.vfo[0] ? 1 : 0) + (p.vfo[1] ? 1 : 0) + p.set.size;
const chLabel = (s, ch) => (s + 1) + (ch && ch.name ? " " + ch.name : ch ? " " + WX.mhzText(ch.rx) : "");
function few(list, n = 6) { return list.slice(0, n).join(", ") + (list.length > n ? " and " + (list.length - n) + " more" : ""); }
function vfoWords(v) {
  if (!v) return "not set";
  return WX.mhzText(v.freq) + (v.shift ? (v.shift > 0 ? " +" : " -") + WX.mhzText(v.offset) : "") + (v.rxTone || v.txTone ? " " + WX.toneText(v.txTone) + "/" + WX.toneText(v.rxTone) : "") + (v.low ? " Low" : " High") + (v.narrow ? " N" : "");
}
// [{ title, lines: [] }] for the confirmation and the backups list
function describe(plan, base) {
  const out = [];
  if (plan.ch.size) {
    const added = [], gone = [], changed = [];
    for (const [s, r] of plan.ch) {
      const was = WX.chDecode(base.ch.subarray(s * SZ, s * SZ + SZ)), now = WX.chDecode(r);
      if (!was && now) added.push(chLabel(s, now)); else if (was && !now) gone.push(chLabel(s, was)); else changed.push(chLabel(s, now || was));
    }
    const n = plan.ch.size;
    out.push({ title: n + (n === 1 ? " channel" : " channels"), lines: [added.length && added.length + " new: " + few(added), changed.length && changed.length + " changed: " + few(changed), gone.length && gone.length + " deleted: " + few(gone)].filter(Boolean) });
  }
  ["A", "B"].forEach((side, i) => {
    if (!plan.vfo[i]) return;
    out.push({ title: "VFO " + side, lines: [vfoWords(WX.vfoDecode(base.vfo.subarray(32 * i, 32 * i + 32))) + " \u2192 " + vfoWords(WX.vfoDecode(plan.vfo[i]))] });
  });
  if (plan.set.size) {
    const lines = [], known = new Set();
    for (const k in WX.SET) {
      const d = WX.SET[k]; known.add(d.at);
      if (!plan.set.has(d.at)) continue;
      const name = v => { const o = d.options.find(x => x[0] === v); return o ? o[1] : String(v); };
      lines.push(d.label + ": " + name(base.set[d.at]) + " \u2192 " + name(plan.set.get(d.at)));
    }
    const other = [...plan.set.keys()].filter(i => !known.has(i)).length;
    if (other) lines.push(other + " other setting " + (other === 1 ? "byte" : "bytes") + " (ones WaveX keeps for going back to stock)");
    out.push({ title: "Settings", lines });
  }
  return out;
}

// ---- the editor's starting points ----
// x: 0.2.0's records (plan.js); xo: what they were when this editor began (null: all of x counts, a file or a kept copy);
// partial: only x was touched, no channels here yet (a look made before a radio was read)
function fromRegions(r, source) { const o = WX.proto.cloneRegions({ ch: r.ch, vfo: r.vfo, set: r.set, dtmf: r.dtmf, cal: r.cal }); o.x = r.x ? WX.plan.cloneX(r.x) : WX.plan.newX(); o.xo = r.x ? WX.plan.cloneX(r.x) : WX.plan.newX(); o.source = Object.assign({}, source || {}); return o; }
function emptyEditor(source) {
  const r = WX.proto.newRegions();
  const v = { freq: 146520000, offset: 600000, shift: 0, rxTone: 0, txTone: 0, low: true, narrow: false, step: 4, squelch: null };
  r.vfo.set(WX.vfoEncode(v, new Uint8Array(32)), 0);
  r.vfo.set(WX.vfoEncode(Object.assign({}, v, { freq: 446006250, offset: 5000000, narrow: true }), new Uint8Array(32)), 32);
  r.set.fill(0); [[0x00, 3], [0x01, 1], [0x03, 3], [0x04, 1], [0x05, 8], [0x06, 1], [0x0A, 1], [0x18, 1], [0x1A, 0x11], [0x21, 1]].forEach(([i, b]) => { r.set[i] = b; });
  r.x = WX.plan.newX(); r.xo = WX.plan.newX();
  r.source = Object.assign({ kind: "empty" }, source || {});
  return r;
}
const snapshot = ed => ({ ch: ed.ch.slice(), vfo: ed.vfo.slice(), set: ed.set.slice(), x: WX.plan.cloneX(ed.x) });
function restoreSnap(ed, s) { ed.ch.set(s.ch); ed.vfo.set(s.vfo); ed.set.set(s.set); ed.x = WX.plan.cloneX(s.x); }

Object.assign(WX, { edit: { N, getCh, setCh, takeRec, putRec, filled, usedSlots, insertAt, removeAndClose, clearSlots, moveRun, sortSlots, closeGaps,
  firstFree, diffPlan, planSize, describe, vfoWords, fromRegions, emptyEditor, snapshot, restoreSnap, follow, sameBytes, chLabel } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

