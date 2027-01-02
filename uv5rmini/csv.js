// SPDX-License-Identifier: GPL-3.0-or-later
// WaveX Mini CPS, wavexradio.com
// csv: CHIRP's CSV columns, read and written (Location, Name, Frequency, Duplex, Offset, Tone, rToneFreq, cToneFreq,
// DtcsCode, DtcsPolarity, RxDtcsCode, CrossMode, Mode, TStep, Skip, Power, Comment, ...). The meaning of each column as
// CHIRP's own CSV files use it; nothing of CHIRP's code.
(function (WX) {
"use strict";
const COLS = ["Location", "Name", "Frequency", "Duplex", "Offset", "Tone", "rToneFreq", "cToneFreq", "DtcsCode", "DtcsPolarity", "RxDtcsCode", "CrossMode", "Mode", "TStep", "Skip", "Power", "Comment", "URCALL", "RPT1CALL", "RPT2CALL", "DVCODE"];

function parseCsv(text) {
  text = String(text).replace(/^\uFEFF/, "");
  const sep = (text.split(/\r?\n/)[0].match(/\t/g) || []).length > (text.split(/\r?\n/)[0].match(/,/g) || []).length ? "\t" : ",";
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); f = ""; if (row.some(x => x.trim() !== "")) rows.push(row); row = []; }
    else f += c;
  }
  row.push(f); if (row.some(x => x.trim() !== "")) rows.push(row);
  return rows;
}
const cell = v => { const s = String(v == null ? "" : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

// the DCS code typed in CHIRP's columns ("023", "23") and a polarity letter -> the radio's tone value
function dcs(code, pol) { return WX.toneParse("D" + String(code || "023").replace(/^D/i, "").padStart(3, "0") + (pol === "R" ? "I" : "N")); }
const ctcss = v => WX.toneParse(String(v || "88.5"));

/** CHIRP CSV text -> { items: [{ loc (slot or null), ch }], skipped: [{ line, why }], header } */
function readChirp(text) {
  const rows = parseCsv(text);
  if (!rows.length) throw new Error("The file is empty.");
  const head = rows[0].map(h => h.trim().toLowerCase()), col = name => head.indexOf(name.toLowerCase());
  const F = col("Frequency");
  if (F < 0) throw new Error("No Frequency column: this isn't a CHIRP CSV file (export one from CHIRP with File > Export).");
  const get = (r, name) => { const i = col(name); return i >= 0 && i < r.length ? String(r[i]).trim() : ""; };
  const items = [], skipped = [];
  rows.slice(1).forEach((r, k) => {
    const line = k + 2;
    try {
      const fr = get(r, "Frequency"); if (!fr) throw new Error("no frequency");
      const rx = WX.mhzParse(fr);
      const mode = get(r, "Mode").toUpperCase() || "FM";
      if (!["FM", "NFM", "AM", "WFM", ""].includes(mode)) throw new Error(mode + " isn't a mode this radio has");
      const duplex = get(r, "Duplex").toLowerCase(), off = get(r, "Offset");
      let tx = rx;
      if (duplex === "+" || duplex === "-") { const o = WX.mhzParse(off || "0"); tx = duplex === "+" ? rx + o : rx - o; }
      else if (duplex === "split") tx = WX.mhzParse(off);
      else if (duplex === "off") tx = 0;
      let rxTone = 0, txTone = 0;
      const tm = get(r, "Tone"), pol = (get(r, "DtcsPolarity") || "NN").toUpperCase().padEnd(2, "N");
      if (tm === "Tone") txTone = ctcss(get(r, "rToneFreq"));
      else if (tm === "TSQL") txTone = rxTone = ctcss(get(r, "cToneFreq") || get(r, "rToneFreq"));
      else if (tm === "DTCS") { txTone = dcs(get(r, "DtcsCode"), pol[0]); rxTone = dcs(get(r, "DtcsCode"), pol[1]); }
      else if (tm === "Cross") {
        const [t, x] = (get(r, "CrossMode") || "Tone->Tone").split("->");
        if (t === "Tone") txTone = ctcss(get(r, "rToneFreq"));
        else if (t === "DTCS") txTone = dcs(get(r, "DtcsCode"), pol[0]);
        if (x === "Tone") rxTone = ctcss(get(r, "cToneFreq"));
        else if (x === "DTCS") rxTone = dcs(get(r, "RxDtcsCode") || get(r, "DtcsCode"), pol[1]);
      } else if (tm) throw new Error("tone mode " + tm + " isn't one this radio has");
      const pw = get(r, "Power").toLowerCase(), watts = parseFloat(pw);
      const low = /low|^l$|mid/.test(pw) || (!isNaN(watts) && watts <= 2.5);
      const loc = parseInt(get(r, "Location"), 10);
      const name = get(r, "Name"), clean = WX.asciiName(name);
      const ch = { rx, tx, rxTone, txTone, low, narrow: mode === "NFM", scan: get(r, "Skip").toUpperCase() !== "S", pttId: 0, ext: { has: false }, name: clean };
      if (!WX.tunable(rx)) throw new Error(WX.mhzText(rx) + " MHz is outside what the radio tunes");
      items.push({ loc: loc >= 1 && loc <= 999 ? loc - 1 : null, ch, line, cut: name.length > 12 || clean !== name.slice(0, 12).replace(/ +$/, "") });
    } catch (e) { skipped.push({ line, why: e.message }); }
  });
  return { items, skipped, header: rows[0] };
}

/** channels [{ slot, ch }] -> CHIRP CSV text (Location from 1) */
// G0MMM: allow zone names in CHIRP Comment and guard spreadsheet cells.
function writeChirp(list) {
  const lines = [COLS.join(",")];
  list.forEach(({ slot, ch, comment }, i) => {
    let duplex = "", offset = 0;
    if (!ch.tx) { duplex = "off"; }
    else if (ch.tx !== ch.rx) {
      const d = ch.tx - ch.rx;
      if (Math.abs(d) <= 70e6) { duplex = d > 0 ? "+" : "-"; offset = Math.abs(d); } else { duplex = "split"; offset = ch.tx; }
    }
    const k = WX.toneKind, t = ch.txTone, x = ch.rxTone, code = v => WX.toneText(v).slice(1, 4), pl = v => k(v) === "dcsi" ? "R" : "N";
    let mode = "", rT = "88.5", cT = "88.5", dc = "023", pol = "NN", rdc = "023", cross = "Tone->Tone";
    const kt = k(t), kx = k(x);
    if (kt === "none" && kx === "none") mode = "";
    else if (kt === "ctcss" && kx === "none") { mode = "Tone"; rT = WX.toneText(t); }
    else if (kt === "ctcss" && t === x) { mode = "TSQL"; cT = rT = WX.toneText(t); }
    else if (kt !== "none" && kt !== "ctcss" && kx !== "none" && kx !== "ctcss" && code(t) === code(x)) { mode = "DTCS"; dc = rdc = code(t); pol = pl(t) + pl(x); }
    else {
      mode = "Cross";
      const a = kt === "ctcss" ? "Tone" : kt === "none" ? "" : "DTCS", b = kx === "ctcss" ? "Tone" : kx === "none" ? "" : "DTCS";
      cross = a + "->" + b;
      if (a === "Tone") rT = WX.toneText(t); if (a === "DTCS") dc = code(t);
      if (b === "Tone") cT = WX.toneText(x); if (b === "DTCS") rdc = code(x);
      pol = (a === "DTCS" ? pl(t) : "N") + (b === "DTCS" ? pl(x) : "N");
    }
    const row = [slot + 1, String(ch.name || "").replace(/^[=+@-]/, "_"), (ch.rx / 1e6).toFixed(6), duplex, (offset / 1e6).toFixed(6), mode, rT, cT, dc, pol, rdc, cross,
      WX.airband(ch.rx) ? "AM" : ch.narrow ? "NFM" : "FM", "12.50", ch.scan ? "" : "S", ch.low ? "2.0W" : "5.0W", comment || "", "", "", "", ""];
    lines.push(row.map(cell).join(","));
  });
  return lines.join("\r\n") + "\r\n";
}

Object.assign(WX, { csv: { parseCsv, readChirp, writeChirp, COLS } });
})(typeof window !== "undefined" ? (window.WX = window.WX || {}) : (globalThis.WX = globalThis.WX || {}));
