// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// proto: the radio's programming link over the cable (WaveX Mini src/wavex/prog.c, which speaks the stock protocol that
// CHIRP and the WaveX installer use). From the installer's clone.js, our own code.
//
// 115200 8N1. PC "PROGRAMCOLORPROU" -> radio 06. Then "F" -> 16 bytes (the factory band limits), "M" -> 15 bytes
// ("5RMINI  +L" and five model bytes), "SEND!" + 20 bytes -> 06. Read: 'R' addr(u16 big-endian) 0x40 -> 'R' addr 0x40 +
// 64 bytes. Write: 'W' addr 0x40 + 64 bytes -> 06 (or 15: refused). Data below 0xF000 is XOR-scrambled with "CO 7".
// "E", or 3 s with nothing, ends the session.
//
// Writing: one function, writeBlock, and one fence in it (guardWrite), checked before a frame is built: 64-byte blocks
// of the channel area (0x0000-0x7CFF), the VFO pair (0x8000), the settings block (0x9000) or CHIRP's DTMF / ANI part
// (0xA000-0xA1BF). Nothing at or above 0xE000, never the calibration (0xF000-0xF27F), nothing else at all.
(function (WX) {
"use strict";
const IDENT = new TextEncoder().encode("PROGRAMCOLORPROU");
const SEND = [0x53, 0x45, 0x4E, 0x44, 0x21, 0x05, 0x0D, 0x01, 0x01, 0x01, 0x04, 0x11, 0x08, 0x05, 0x0D, 0x0D,
  0x01, 0x11, 0x0F, 0x09, 0x12, 0x09, 0x10, 0x04];
const SEND_READ = new Uint8Array([...SEND, 0x00]);
const KEY = [0x43, 0x4F, 0x20, 0x37];     // "CO 7"
const BLOCK = 0x40, PLAIN_FROM = 0xF000;
const hex4 = a => a.toString(16).toUpperCase().padStart(4, "0");

class CableError extends Error {}

/** The link's XOR. Its own inverse. Byte i of a block uses KEY[i % 4], except where that key byte is a space or the
 *  data byte is 00, FF, the key byte or its inverse (prog.c scramble). */
function scramble(data) {
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const k = KEY[i & 3], b = data[i];
    out[i] = k !== 0x20 && b !== 0 && b !== 0xFF && b !== k && b !== (k ^ 0xFF) ? b ^ k : b;
  }
  return out;
}

/** The only places a write may go. Throws, so a caller can't go on past it. */
function guardWrite(addr, n) {
  const where = typeof addr === "number" ? hex4(addr >>> 0) : String(addr);
  if (!Number.isInteger(addr) || !Number.isInteger(n) || addr < 0) throw new CableError("Refused: a write to " + where + " (not a block address).");
  if (n !== BLOCK || addr % BLOCK) throw new CableError("Refused: a write to " + where + " of " + n + " bytes (only whole 64-byte blocks).");
  if (addr >= WX.MAP.WRITE_TOP || addr + n > WX.MAP.WRITE_TOP) throw new CableError("Refused: " + where + " is at or above E000 (the calibration and everything near it are never written).");
  if (addr < WX.MAP.CAL_END && addr + n > WX.MAP.CAL) throw new CableError("Refused: " + where + " is the radio's calibration.");
  const ok = addr + n <= WX.MAP.CH_AREA || addr === WX.MAP.VFO || addr === WX.MAP.SET || (addr >= WX.MAP.DTMF && addr + n <= WX.MAP.DTMF_END);
  if (!ok) throw new CableError("Refused: " + where + " isn't the channels, the VFO pair, the settings or the DTMF codes.");
  return true;
}
const writeAllowed = (addr, n = BLOCK) => { try { return guardWrite(addr, n); } catch (e) { return false; } };

/** A W frame whose payload holds 'W' and an address byte of E0 or more: if the radio ever lost the frame's first byte
 *  it would read that as a write up there. WaveX refuses such a write anyway; the stock firmware would not. Not sent. */
function riskyPayload(scrambled) {
  for (let i = 0; i + 1 < scrambled.length; i++) if (scrambled[i] === 0x57 && scrambled[i + 1] >= 0xE0) return i;
  return -1;
}

async function seek(link, want, ms) {
  const end = link.now() + ms;
  while (link.now() < end) {
    const b = await link.readBytes(1, Math.max(1, end - link.now()));
    if (!b) return false;
    if (b[0] === want) return true;
  }
  return false;
}

/** Open a session: the greeting, "F", "M", "SEND!". Returns { f, m, model, bands }. */
async function hello(link, log = () => {}) {
  await link.drain(); await link.pause(60); await link.drain();
  await link.write(IDENT);
  let ack = await seek(link, 0x06, 1200);
  if (!ack) {
    // a session still open ignores a new greeting; it ends 3 s after its last byte
    log("No answer to the greeting; trying again in 3 s.");
    await link.write(new Uint8Array([0x45]));
    await link.pause(3200); await link.drain();
    await link.write(IDENT);
    ack = await seek(link, 0x06, 1500);
  }
  if (!ack) throw new CableError("The radio didn't answer. Check that it is on, on its normal screen and not transmitting, with the cable pushed all the way in. Close CHIRP or anything else using the cable.");
  await link.drain(); await link.write(new Uint8Array([0x46]));
  const f = await link.readBytes(16, 1000);
  await link.drain(); await link.write(new Uint8Array([0x4D]));
  const m = await link.readBytes(15, 1000);
  await link.drain(); await link.write(SEND_READ);
  const s = await link.readBytes(1, 1000);
  if (!f || !m || !s) throw new CableError("The radio stopped part-way through its greeting. Try again; if it keeps happening, switch the radio off and on.");
  if (s[0] !== 0x06) throw new CableError("The radio didn't accept the programming greeting. Switch it off and on and try again.");
  const model = WX.modelText(m);
  if (!/^5RMINI/.test(model)) throw new CableError("Something answered, but not a UV-5R Mini (it says \"" + model + "\"). Nothing was read or written.");
  log("Radio: " + model + "; factory range " + (WX.bandsDecode(f).map(b => b[0] + "-" + b[1]).join(", ") || "not given") + " MHz");
  return { f, m, model, bands: WX.bandsDecode(f) };
}

/** A look only (the screen, the status): the greeting and nothing more. The rest of hello() puts "PC link" on the radio's
 * screen, and that was the only picture Live screen could get (testers). */
async function peek(link, log = () => {}) {
  await link.drain(); await link.pause(60); await link.drain();
  await link.write(IDENT);
  if (await seek(link, 0x06, 1200)) return;
  log("No answer to the greeting; trying again in 3 s.");
  await link.write(new Uint8Array([0x45])); await link.pause(3200); await link.drain(); await link.write(IDENT);
  if (!await seek(link, 0x06, 1500)) throw new CableError("The radio didn't answer. Check that it is on and not transmitting, with the cable pushed all the way in. Close CHIRP or anything else using the cable.");
}

/** One 64-byte block, plain. A few tries. */
async function readBlock(link, addr, tries = 3) {
  const req = new Uint8Array([0x52, addr >> 8, addr & 0xFF, BLOCK]);
  for (let k = 0; k < tries; k++) {
    await link.drain();
    await link.write(req);
    if (!await seek(link, 0x52, 700)) continue;
    const rest = await link.readBytes(3 + BLOCK, 700);
    if (!rest || rest[0] !== req[1] || rest[1] !== req[2] || rest[2] !== BLOCK) continue;
    const data = rest.subarray(3);
    return addr < PLAIN_FROM ? scramble(data) : data.slice();
  }
  throw new CableError("The radio stopped answering (a read at " + hex4(addr) + "). Nothing was changed on it.");
}

/** The one write. The fence first; nothing is sent for an address outside it. */
async function writeBlock(link, addr, plain) {
  guardWrite(addr, plain && plain.length);
  const payload = scramble(plain);
  const risky = riskyPayload(payload);
  if (risky >= 0) throw new CableError("Block " + hex4(addr) + " isn't sent: byte " + risky + " would read as a write command if the radio missed one byte. Change a channel name in it (often one ending in W) and try again.");
  const f = new Uint8Array(4 + BLOCK);
  f.set([0x57, addr >> 8, addr & 0xFF, BLOCK]); f.set(payload, 4);
  for (let k = 0; k < 2; k++) {
    await link.drain();
    await link.write(f);
    const end = link.now() + 1200;
    while (link.now() < end) {
      const b = await link.readBytes(1, Math.max(1, end - link.now()));
      if (!b) break;
      if (b[0] === 0x06) return;
      if (b[0] === 0x15) throw new CableError("The radio refused the write at " + hex4(addr) + " (a nearly empty battery stops writing; or that place can't be written).");
    }
  }
  throw new CableError("The radio didn't confirm the write at " + hex4(addr) + ".");
}

async function bye(link) { try { await link.write(new Uint8Array([0x45])); } catch (e) { /* the session ends by itself */ } }

// ---- what this tool reads: channels, VFO pair, settings, DTMF / ANI, calibration ----
const READ_PLAN = (() => {
  const p = [];
  for (let a = 0; a < WX.MAP.CH_AREA; a += BLOCK) p.push(a);
  p.push(WX.MAP.VFO, WX.MAP.SET);
  for (let a = WX.MAP.DTMF; a < WX.MAP.DTMF_END; a += BLOCK) p.push(a);
  for (let a = WX.MAP.CAL; a < WX.MAP.CAL_END; a += BLOCK) p.push(a);
  return p;
})();
function newRegions() {
  return { ch: new Uint8Array(WX.MAP.CH_AREA).fill(0xFF), vfo: new Uint8Array(64).fill(0xFF), set: new Uint8Array(64).fill(0xFF),
    dtmf: new Uint8Array(WX.MAP.DTMF_END - WX.MAP.DTMF).fill(0xFF), cal: new Uint8Array(WX.MAP.CAL_END - WX.MAP.CAL).fill(0xFF) };
}
function cloneRegions(r) { const o = {}; for (const k in r) o[k] = r[k] instanceof Uint8Array ? r[k].slice() : r[k]; return o; }
// a block address -> [region name, offset in it]
function where(addr) {
  const M = WX.MAP;
  if (addr < M.CH_AREA) return ["ch", addr];
  if (addr === M.VFO) return ["vfo", 0];
  if (addr === M.SET) return ["set", 0];
  if (addr >= M.DTMF && addr < M.DTMF_END) return ["dtmf", addr - M.DTMF];
  if (addr >= M.CAL && addr < M.CAL_END) return ["cal", addr - M.CAL];
  return null;
}
const blockOf = (regions, addr) => { const [k, o] = where(addr); return regions[k].subarray(o, o + BLOCK); };

/** Read what this tool edits, in one session. progress(0..1). Returns { regions, info }. */
async function readRadio(link, { progress = () => {}, log = () => {} } = {}) {
  const info = await hello(link, log);
  const regions = newRegions();
  try {
    for (let i = 0; i < READ_PLAN.length; i++) {
      const a = READ_PLAN[i], [k, o] = where(a);
      regions[k].set(await readBlock(link, a), o);
      progress((i + 1) / READ_PLAN.length);
    }
  } finally { await bye(link); }
  return { regions, info };
}

// ---- writing: what changes, unit by unit ----
// A plan: { ch: Map(slot -> 32 bytes), vfo: [32 bytes | null, 32 bytes | null], set: Map(byte index -> value) }, the
// units to make the radio hold. expect: the same units as they were when last read (a unit the radio changed since is a
// conflict), or null (a restore: no check).
function planBlocks(plan) {
  const s = new Set();
  for (const slot of plan.ch.keys()) s.add(Math.floor(slot * 32 / BLOCK) * BLOCK);
  if (plan.vfo[0] || plan.vfo[1]) s.add(WX.MAP.VFO);
  if (plan.set.size) s.add(WX.MAP.SET);
  return [...s].sort((a, b) => a - b);
}
// the radio's block as it should be: what it has now with the plan's units laid on it
function targetBlock(addr, now, plan) {
  const t = now.slice();
  if (addr < WX.MAP.CH_AREA) { for (let i = 0; i < BLOCK; i += 32) { const slot = (addr + i) / 32, r = plan.ch.get(slot); if (r) t.set(r, i); } }
  else if (addr === WX.MAP.VFO) { if (plan.vfo[0]) t.set(plan.vfo[0], 0); if (plan.vfo[1]) t.set(plan.vfo[1], 32); }
  else if (addr === WX.MAP.SET) { for (const [i, v] of plan.set) t[i] = v; }
  return t;
}
// the plan's units the radio changed since it was read: [{ unit: "ch" | "vfo" | "set", n }]
function conflicts(addr, now, expect, plan) {
  if (!expect) return [];
  const out = [], was = blockOf(expect, addr), same = (a, b, n) => { for (let i = 0; i < n; i++) if (now[a + i] !== was[b + i]) return false; return true; };
  if (addr < WX.MAP.CH_AREA) { for (let i = 0; i < BLOCK; i += 32) { const slot = (addr + i) / 32; if (plan.ch.has(slot) && !same(i, i, 32)) out.push({ unit: "ch", n: slot }); } }
  else if (addr === WX.MAP.VFO) { for (const s of [0, 1]) if (plan.vfo[s] && !same(32 * s, 32 * s, 32)) out.push({ unit: "vfo", n: s }); }
  else if (addr === WX.MAP.SET) { for (const i of plan.set.keys()) if (now[i] !== was[i]) out.push({ unit: "set", n: i }); }
  return out;
}

/**
 * Write a plan. Session 1: read each block the plan touches; stop on a conflict (unless force); onBefore(blocks as they
 * are now) is awaited (the backup is kept there) before anything is written; then only the blocks that differ are
 * written. Session 2, after the radio has put them in its flash: each written block is read back and compared.
 * Returns { written: [addr], same: n, verified, before: Map, after: Map }.
 */
async function writeRadio(link, plan, { expect = null, force = false, onBefore = async () => {}, progress = () => {}, log = () => {} } = {}) {
  const addrs = planBlocks(plan);
  for (const a of addrs) guardWrite(a, BLOCK);
  await hello(link, log);
  const before = new Map(), after = new Map(), todo = [];
  let clash = [];
  try {
    for (let i = 0; i < addrs.length; i++) {
      const now = await readBlock(link, addrs[i]);
      before.set(addrs[i], now);
      clash = clash.concat(conflicts(addrs[i], now, expect, plan));
      const want = targetBlock(addrs[i], now, plan);
      after.set(addrs[i], want);
      if (!want.every((v, k) => v === now[k])) todo.push(addrs[i]);
      progress(0.25 * (i + 1) / addrs.length);
    }
    if (clash.length && !force) { const e = new CableError("The radio changed since it was read."); e.conflicts = clash; throw e; }
    for (const a of todo) if (riskyPayload(scramble(after.get(a))) >= 0) throw new CableError("Block " + hex4(a) + " can't be sent safely (a byte pattern that would read as a write command if the radio missed one byte). Change a channel name in it and try again. Nothing was written.");
    await onBefore(before, todo);
    log(todo.length + " of " + addrs.length + " blocks to write" + (todo.length ? ": " + todo.map(hex4).join(" ") : ""));
    for (let i = 0; i < todo.length; i++) {
      try { await writeBlock(link, todo[i], after.get(todo[i])); }
      catch (e) { e.written = todo.slice(0, i); e.todo = todo; throw e; }
      progress(0.25 + 0.55 * (i + 1) / todo.length);
    }
  } finally { await bye(link); }
  if (!todo.length) { progress(1); return { written: [], same: addrs.length, verified: true, before, after }; }
  await link.pause(700);                    // the radio puts the last sector in its flash when the session ends
  await hello(link, log);
  const bad = [];
  try {
    for (let i = 0; i < todo.length; i++) {
      const back = await readBlock(link, todo[i]);
      if (!back.every((v, k) => v === after.get(todo[i])[k])) bad.push(todo[i]);
      progress(0.8 + 0.2 * (i + 1) / todo.length);
    }
  } finally { await bye(link); }
  if (bad.length) log("Read back different: " + bad.map(hex4).join(" "));
  return { written: todo, same: addrs.length - todo.length, verified: !bad.length, bad, before, after };
}

Object.assign(WX, { proto: { IDENT, SEND_READ, BLOCK, scramble, guardWrite, writeAllowed, riskyPayload, CableError, hello, peek, readBlock, writeBlock, bye,
  READ_PLAN, newRegions, cloneRegions, where, blockOf, readRadio, planBlocks, targetBlock, conflicts, writeRadio, hex4 } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

