// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// plan: what 0.2.0's sections change on the radio, field by field, in words, and the whole write: first a look at what the
// radio has now in every place that would change (a change made on the radio meanwhile stops it), then the copy kept on this
// computer, then the writes, then everything read back in a new session.
(function (WX) {
"use strict";
const X = () => WX.ext, P = WX.proto, A = { ZONES: 2, BOOT: 3, PIC: 4 };
const sameBytes = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);
const RECS = { gx: ["GXF", 1], text: ["TXF", 8], aprs: ["APF", 9] };

// x: { gx, text, aprs, zones: bytes; boot: bytes | null (not read, or none); pics: 4 of null (empty) | undefined (not known) | { name, crc, data? } }
function newX() { return { gx: WX.ext.gxDefaults(), text: WX.ext.textDefaults(), aprs: WX.ext.aprsDefaults(), zones: new Uint8Array(4096).fill(0xFF), boot: null, pics: [undefined, undefined, undefined, undefined] }; }
function cloneX(x) { return { gx: x.gx.slice(), text: x.text.slice(), aprs: x.aprs.slice(), zones: x.zones.slice(), boot: x.boot, pics: x.pics.slice() }; }

/** the fields of a record that differ */
function fieldsDiff(kind, a, b) {
  const F = WX.ext[RECS[kind][0]], out = [];
  for (const k in F) { if (kind === "aprs" && (k === "every0" || k === "inv")) continue; const o = F[k][0], n = WX.ext.flen(F[k]); for (let i = 0; i < n; i++) if (a[o + i] !== b[o + i]) { out.push(k); break; } }
  return out;
}
function lay(kind, onto, from, keys) {
  const F = WX.ext[RECS[kind][0]], r = onto.slice();
  for (const k of keys) { const o = F[k][0], n = WX.ext.flen(F[k]); r.set(from.subarray(o, o + n), o); }
  return kind === "gx" ? WX.ext.gxLimits(r) : kind === "aprs" ? WX.ext.aprsSeal(r) : r;
}
/** what ed's x changes against the radio (base). Null-safe: a radio without the extension has nothing to change. */
function diffX(base, ed) {
  const p = { gx: [], text: [], aprs: [], zones: null, boot: null, pics: [undefined, undefined, undefined, undefined], from: ed.x };
  if (!base) return p;
  for (const k in RECS) {
    const mine = ed.xo ? fieldsDiff(k, ed.xo[k], ed.x[k]) : null, diff = fieldsDiff(k, base[k], lay(k, base[k], ed.x[k], Object.keys(WX.ext[RECS[k][0]])));
    p[k] = mine ? diff.filter(f => mine.includes(f)) : diff;
  }
  const Z = WX.zones, ze = Z.parse(ed.x.zones), zb = Z.parse(base.zones), touched = !ed.xo || !Z.same(ze, Z.parse(ed.xo.zones));
  if (touched && ze.state !== "foreign" && !Z.same(ze, zb)) p.zones = sameBytes(ed.x.zones, base.zones) ? null : ed.x.zones;
  if (ed.x.boot && (!ed.xo || ed.x.boot !== ed.xo.boot) && !sameBytes(ed.x.boot, base.boot)) p.boot = ed.x.boot;
  ed.x.pics.forEach((q, i) => {
    const b = base.pics[i];
    if (q === undefined || (q === null && !b)) return;
    if (q === null) { if (!ed.xo || ed.xo.pics[i] !== null) p.pics[i] = null; }
    else if (q.data && (!b || b.crc !== q.crc || b.name !== q.name)) p.pics[i] = q;
  });
  return p;
}
// how many changes a person would count: a look's five colours are one, so are a position's three numbers
const things = l => new Set(l.map(k => k.replace(/^(th|apps|pos)_.*/, "$1").replace(/^(lat|lon)$/, "pos").replace(/^cfreq$/, "band"))).size;
const sizeX = p => things(p.gx) + things(p.text) + things(p.aprs) + (p.zones ? 1 : 0) + (p.boot ? 1 : 0) + p.pics.filter(q => q !== undefined).length;

// ---- in words ----
const KEY_NAMES = ["The \u2261 side key", "The \u2261 side key held", "The flashlight key", "The flashlight key held", "The * key", "The * key held", "The # key", "The # key held", "PTT B"];
const KEY_BUILT = ["FM radio", "Monitor", "Flashlight", "Nothing", "Reverse", "Lock the keys", "Power High / Low", "Scan", "Talk on side B"];
const KEY_DEF = [4, 5, 6, 1, 11, 3, 7, 2, 0];                          // keys.c DEF: the same jobs as numbers
const KF = ["As built", "Nothing", "Scan", "Lock the keys", "FM radio", "Monitor", "Flashlight", "Power High / Low", "Dual watch", "Text", "Weather", "Reverse", "Talkaround", "Say where I am", "Can't talk?", "Doctor", "Battery", "Scope", "Recent", "SOS card", "Brightness", "Bluetooth", "Next zone", "Signal graph"];
const onOff = v => v ? "On" : "Off", pick = l => v => l[v] || String(v), text = v => v ? "\"" + v + "\"" : "nothing";
const col = v => v ? WX.pics.hex(v) : "as built";
const place = (r, k, set, la, lo) => r.get(k, set) ? WX.ext.gridText(r.get(k, la), r.get(k, lo)) : "not set";
const WORDS = {
  gx: { simple_on: ["Simple mode", onOff], simple_flags: ["Simple mode's rules", v => [v & 1 ? "no transmitting" : "transmitting allowed", v & 2 ? "says the channel" : "", v & 4 ? "games" : "", v & 8 ? "FM radio" : "", v & 16 ? "squelch" : "", v & 32 ? "at every switch-on" : ""].filter(Boolean).join(", ")], simple_pin: ["Simple mode's code", v => v[0] > 9 ? "none" : "set"],
    simple_ch: ["Simple mode's channels", v => v.filter(c => c < 999).map(c => c + 1).join(", ") || "none"], tag_on: ["Send my name", onOff], tag_show_off: ["Show the names heard", v => onOff(!v)], tag_name: ["My name", text], relay_on: ["Relay", onOff],
    wx_alert: ["Weather warnings", pick(["Off", "On the weather channel", "Watch in the background"])], wx_ch: ["Weather channel", v => "NOAA " + (v + 1)], smart_scan: ["Smart scan", onOff],
    light_dim: ["When the light's time is up", pick(["Goes off", "Dims and stays on"])], light_long: ["A longer light", pick(["Off", "30 s", "1 minute", "2 minutes"])], key_beep: ["Key beep", onOff],
    talk: ["The voice", pick(["Off", "When asked", "Every channel change"])], talk_vol: ["Voice volume", v => v || "as the radio"], talk_what: ["The voice says keys and menus", v => onOff(v & 1)], bt_on: ["Bluetooth from power-on", onOff], bt_flags: ["Bluetooth options", String],
    id_quiet: ["Quiet before the closing Morse ID", v => (v || 2) + " min"], th_accent: ["Accent colour", col], th_bg: ["Background colour", col], th_card: ["Card colour", col], th_text: ["Text colour", col], th_dim: ["Second text colour", col],
    home_style: ["Home screen", pick(["As built", "Tall digits", "The channel's name big", "Minimal"])], home_items: ["What home shows", v => v ? "changed" : "everything"], wallpaper: ["Your picture", pick(["Off", "At power-on", "At power-on and behind home"])],
    boot_ms10: ["The power-on picture stays", v => v ? v / 10 + " s" : "as built"], boot_text: ["Power-on text", text], sos0: ["Emergency card, line 1", text], sos1: ["Emergency card, line 2", text], sos2: ["Emergency card, line 3", text] },
  text: { call: ["Call sign", v => v || "not set"], flags: ["Text", v => ["receipts " + onOff(v & 1), "listens in the background " + onOff(v & 2), v & 4 ? "sends at High" : "sends at Low", "GMRS " + onOff(v & 8)].join(", ")] },
  aprs: { ssid: ["APRS number", v => "-" + v], sym: ["APRS icon", v => ((WX.FW && WX.FW.syms) || [])[v] || v], cmt: ["APRS comment", text], every: ["APRS beacon", v => WX.ext.APRS_EVERY[v] ? "every " + WX.ext.APRS_EVERY[v] + " min" : "Off"],
    band: ["APRS frequency", v => WX.ext.APRS_FREQ[v][1]], cfreq: ["APRS's own frequency", v => v ? (v / 1e5).toFixed(3) + " MHz" : "none"], path: ["APRS path", pick(["WIDE1-1, WIDE2-1", "WIDE2-1", "None"])], ack: ["APRS answers messages by itself", onOff], modem: ["APRS modem", v => ({ 2: "1200/2400", 3: "1800 flat", 4: "2400 flat" })[v] || "1200/1800"], mdc: ["MDC-1200 reading", v => v ? "inverted" : "normal"] },
};
for (let i = 0; i < 8; i++) WORDS.text["quick" + i] = ["Quick text " + (i + 1), text];
function describeX(p, base) {
  const out = [], line = (kind, k) => {
    const r = WX.ext[kind === "gx" ? "gx" : kind === "text" ? "tx" : "ap"], w = WORDS[kind][k];
    if (!w) return null;
    return w[0] + ": " + w[1](r.get(base[kind], k)) + " \u2192 " + w[1](r.get(p.from[kind], k));
  };
  if (p.gx.length) {
    const look = [], rest = [], g = WX.ext.gx, isLook = k => /^(th_|home_|wallpaper|boot_|apps_)/.test(k);
    if (p.gx.some(k => /^pos_/.test(k))) rest.push("My position: " + place(g, base.gx, "pos_set", "pos_lat", "pos_lon") + " \u2192 " + place(g, p.from.gx, "pos_set", "pos_lat", "pos_lon"));
    if (p.gx.includes("key_fn")) { const a = g.get(base.gx, "key_fn"), b = g.get(p.from.gx, "key_fn"), nm = (v, i) => v ? KF[v] : KEY_BUILT[i]; b.forEach((v, i) => { if (v !== a[i]) rest.push(KEY_NAMES[i] + ": " + nm(a[i], i) + " \u2192 " + nm(v, i)); }); }
    const th = p.gx.filter(k => /^th_/.test(k));
    if (th.length) look.push("Colours: " + WX.themes.nameOf(base.gx) + " \u2192 " + WX.themes.nameOf(p.from.gx));
    if (p.gx.some(k => /^apps_/.test(k))) { const off = []; const b = g.get(p.from.gx, "apps_off"); for (let i = 0; i < 64; i++) if (b[i >> 3] >> (i & 7) & 1) off.push(i); look.push("App grid: " + (off.length ? off.length + " hidden, " : "") + "in " + (g.get(p.from.gx, "apps_order").some(v => v) ? "your order" : "the order as built")); }
    for (const k of p.gx) { if (/^(pos_|th_|apps_|key_fn)/.test(k)) continue; const l = line("gx", k); if (l) (isLook(k) ? look : rest).push(l); }
    if (look.length) out.push({ title: "The look", lines: look });
    if (rest.length) out.push({ title: "WaveX settings", lines: rest });
  }
  if (p.text.length) out.push({ title: "Text", lines: p.text.map(k => line("text", k)).filter(Boolean) });
  if (p.aprs.length) {
    const l = p.aprs.filter(k => !/^(pos|lat|lon)$/.test(k)).map(k => line("aprs", k)).filter(Boolean);
    if (p.aprs.some(k => /^(pos|lat|lon)$/.test(k))) l.unshift("APRS position: " + place(WX.ext.ap, base.aprs, "pos", "lat", "lon") + " \u2192 " + place(WX.ext.ap, p.from.aprs, "pos", "lat", "lon"));
    out.push({ title: "APRS", lines: l });
  }
  if (p.zones) {
    const Z = WX.zones, a = Z.parse(base.zones), b = Z.parse(p.zones), names = t => t.zones.map(z => z.name + " (" + Z.count(z.bits) + ")").join(", ") || "none", lines = [];
    if (a.state === "foreign") lines.push("Something that isn't a zone table is in that place now (another firmware's): it is replaced");
    lines.push(names(a) + " \u2192 " + names(b));
    out.push({ title: b.zones.length === 1 ? "1 zone" : b.zones.length + " zones", lines });
  }
  const pics = [];
  if (p.boot) pics.push("The power-on picture (32 KB)");
  p.pics.forEach((q, i) => { if (q === null) pics.push("Picture " + (i + 1) + ": deleted"); else if (q) pics.push("Picture " + (i + 1) + ": " + q.name + (base.pics[i] ? " (replaces " + base.pics[i].name + ")" : "")); });
  if (pics.length) out.push({ title: "Pictures", lines: pics });
  return out;
}

// ---- the radio: what it has now in the places a plan touches ----
async function lookX(link, p, base, progress = () => {}) {
  const E = WX.ext, now = { pics: [undefined, undefined, undefined, undefined], boot: null }, clash = [];
  const work = [["gx", p.gx.length], ["text", p.text.length], ["aprs", p.aprs.length]].filter(w => w[1]);
  for (const [k] of work) {
    now[k] = await E.xRead(link, RECS[k][1]);
    const was = fieldsDiff(k, base[k], now[k]), want = lay(k, now[k], p.from[k], p[k]);
    for (const f of fieldsDiff(k, now[k], want)) if (was.includes(f) && p[k].includes(f)) clash.push({ unit: "x", what: (WORDS[k][f] || ["a WaveX setting"])[0] });
  }
  if (p.zones) { now.zones = await E.xRead(link, A.ZONES); if (!WX.zones.same(WX.zones.parse(now.zones), WX.zones.parse(base.zones))) clash.push({ unit: "x", what: "the zones" }); }
  const big = [p.boot ? 1 : 0, ...p.pics.map(q => q !== undefined ? 1 : 0)].reduce((a, b) => a + b, 0) || 1; let done = 0;
  if (p.boot) { now.boot = await E.xRead(link, A.BOOT, 0, 32768, f => progress(f / big)); done++; if (now.boot.subarray(0, 4).every(v => v === 0xFF)) now.boot = null; }
  for (let i = 0; i < 4; i++) if (p.pics[i] !== undefined) {
    const h = WX.pics.headOf(await E.xRead(link, A.PIC + i, 0, 64));
    if ((h && h.crc) !== (base.pics[i] && base.pics[i].crc)) clash.push({ unit: "x", what: "picture " + (i + 1) });
    now.pics[i] = h ? Object.assign(h, { data: await E.xRead(link, A.PIC + i, 0, WX.pics.SIZE, f => progress((done + f) / big)) }) : null;
    done++;
  }
  progress(1);
  return { now, clash };
}
async function putX(link, area, bytes, progress, log) {
  for (let k = 0; ; k++) {
    try { return await WX.ext.xWrite(link, area, bytes, progress); }
    catch (e) {
      if (k || !/stopped answering/.test(e.message)) throw e;
      // a byte lost on the way: quiet until the radio has ended the session by itself, then this area again from its start
      log("No answer while writing the " + WX.ext.NAME[area] + "; once more from its start."); await link.pause(3300); await P.hello(link, log);
    }
  }
}
/**
 * The whole write. plan: edit.js diffPlan's; xp: diffX's. opts: expect (regions), expectX, force, onBefore(blocks, todo, xNow) (the
 * copy is kept there, before anything is written), stage(n) (0 look, 1 keep, 2 write, 3 read back), progress, log.
 */
async function writeAll(link, plan, xp, { expect = null, expectX = null, force = false, onBefore = async () => {}, stage = () => {}, progress = () => {}, log = () => {} } = {}) {
  const nx = sizeX(xp), nr = WX.edit.planSize(plan), E = WX.ext, hasBig = xp.boot || xp.pics.some(q => q !== undefined);
  const a = nx ? (hasBig ? 0.3 : 0.1) : 0, b = nr ? (nx ? (hasBig ? 0.15 : 0.6) : 1) : 0;      // the bar: look, channels, the rest
  let xnow = null, res = { written: [], same: 0, verified: true, bad: [], before: new Map(), after: new Map() }, wrote = [];
  stage(0);
  if (nx) {
    await P.hello(link, log);
    let l;
    try { if (!await E.info(link)) throw new P.CableError("This radio doesn't have the WaveX parts: it needs WaveX Mini 1.0."); l = await lookX(link, xp, expectX, f => progress(a * f)); }
    finally { await P.bye(link); }
    if (l.clash.length && !force) { const e = new P.CableError("The radio changed since it was read."); e.conflicts = l.clash; throw e; }
    xnow = l.now;
    await link.pause(200);
  }
  if (nr) res = await P.writeRadio(link, plan, { expect, force, log, progress: f => { progress(a + b * f); if (f > 0.25) stage(f < 0.8 ? 2 : 3); }, onBefore: async (bl, todo) => { stage(1); await onBefore(bl, todo, xnow); stage(2); } });
  else { stage(1); await onBefore(new Map(), [], xnow); stage(2); }
  if (nx) {
    const at = a + b, span = 1 - at, jobs = [];
    // the picture before the settings that show it
    if (xp.zones) jobs.push(["zones", A.ZONES, xp.zones]);
    if (xp.text.length) jobs.push(["text", 8, lay("text", xnow.text, xp.from.text, xp.text)]);
    if (xp.aprs.length) jobs.push(["aprs", 9, lay("aprs", xnow.aprs, xp.from.aprs, xp.aprs)]);
    if (xp.boot) jobs.push(["boot", A.BOOT, xp.boot]);
    xp.pics.forEach((q, i) => { if (q !== undefined) jobs.push(["pic" + i, A.PIC + i, q && q.data.subarray(0, WX.pics.SIZE)]); });
    if (xp.gx.length) jobs.push(["gx", 1, lay("gx", xnow.gx, xp.from.gx, xp.gx)]);
    const total = jobs.reduce((s, j) => s + (j[2] ? j[2].length : 256) + 512, 0); let got = 0;
    if (nr) await link.pause(700);
    stage(2);
    await P.hello(link, log);
    try {
      for (const [k, area, bytes] of jobs) {
        const n = (bytes ? bytes.length : 256) + 512;
        try { if (bytes) await putX(link, area, bytes, f => progress(at + span * 0.92 * (got + n * f) / total), log); else await E.xClear(link, area); }
        catch (e) { e.written = res.written.concat(wrote); e.todo = res.written.concat(jobs.map(j => j[0])); throw e; }
        got += n; wrote.push(k); log("Written: " + E.NAME[area] + (bytes ? "" : " (emptied)"));
      }
    } finally { await P.bye(link); }
    stage(3);
    await link.pause(700);
    await P.hello(link, log);
    try {
      let i = 0;
      for (const [k, area, bytes] of jobs) {
        let ok;
        if (/^pic/.test(k)) { const h = WX.pics.headOf(await E.xRead(link, area, 0, 64)), q = xp.pics[area - 4]; ok = q ? !!h && h.crc === q.crc : !h; }   // (its bytes: the radio checked their CRC at the commit)
        else { const back = await E.xRead(link, area), rec = { gx: "gx", text: "text", aprs: "aprs" }[k]; ok = rec ? !fieldsDiff(rec, back, bytes).some(f => xp[rec].includes(f)) : sameBytes(back, bytes); if (rec) res[k + "Now"] = back; }
        if (!ok) res.bad.push(k);
        progress(at + span * (0.92 + 0.08 * ++i / jobs.length));
      }
    } finally { await P.bye(link); }
    if (res.bad.length) { res.verified = false; log("Read back different: " + res.bad.join(", ")); }
  }
  progress(1);
  return Object.assign(res, { xwrote: wrote, xnow });
}
Object.assign(WX, { plan: { newX, cloneX, fieldsDiff, lay, diffX, sizeX, describeX, lookX, writeAll, sameBytes, KF, KEY_DEF, KEY_NAMES, KEY_BUILT, WORDS } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));

