/* ---------- ledger access: every plotted number is a ledger row ---------- */
const R = id => CARDS[id];
const V = id => { const c = CARDS[id]; return c.b != null ? c.b : c.lo != null && c.hi != null ? (c.lo + c.hi) / 2 : c.lo != null ? c.lo : c.hi; };
const VL = id => { const c = CARDS[id]; return c.lo != null ? c.lo : c.b; };
const VH = id => { const c = CARDS[id]; return c.hi != null ? c.hi : c.b; };
const nf = n => fmt(n, Math.abs(n) < 100 && n % 1 ? (Math.abs(n) < 10 && (n * 10) % 1 ? 2 : 1) : 0);
function rowVal(c) {
  if (c.b == null && c.lo == null && c.hi == null) return "";
  let s = c.b != null ? nf(c.b) : "";
  if (c.lo != null && c.hi != null) s = (s ? s + " (" : "") + nf(c.lo) + " to " + nf(c.hi) + (s ? ")" : "");
  return s + (c.u ? " " + c.u : "");
}
const val = p => typeof p === "string" ? V(p) : p && typeof p === "object" ? (p.f === "lo" ? VL(p.id) : p.f === "hi" ? VH(p.id) : V(p.id)) * (p.k || 1) : p;
const K = (id, f) => ({ id, k: 0.001, f });
const O = (id, f, k) => ({ id, f, k: k || 1 });
const srcTip = q => { const p = q && typeof q === "object" ? q.id : q; return typeof p === "string" ? "<br><i>" + p + " · " + (CARDS[p].lab || "") + " · " + CARDS[p].src.slice(0, 70) + (CARDS[p].vin ? ", " + CARDS[p].vin : "") + "</i>" : ""; };
const FUEL = { nuclear: "#6b5b95", hydro: "#2a6f97", wind: "#6fa8a0", solar: "#e3b23c", coal: "#4a4a4a", gascc: "#b98b6b", gasct: "#b5371f", oil: "#7a1f10", storage: "#8bb174", dr: "#c8c8c8", newb: "#121212" };

function legend(svg, items, x, y) {
  let xx = x;
  for (const it of items) {
    if (it.line) el("line", { x1: xx, x2: xx + 22, y1: y - 4, y2: y - 4, stroke: it.color, "stroke-width": it.width || 2.4, "stroke-dasharray": it.dash || "" }, svg);
    else el("rect", { x: xx, y: y - 11, width: 14, height: 12, fill: it.color, opacity: it.opacity || 1 }, svg);
    const t = el("text", { x: xx + (it.line ? 28 : 19), y: y }, svg, it.name);
    xx += (it.line ? 28 : 19) + it.name.length * 7.1 + 18;
  }
}

/* spec: {x0,x1,y0,y1,yt,xt,yf,xf, series:[{name,color,width,dash,dots,label,labdy,pts:[[x,v|id]]}], bands:[{color,opacity,pts:[[x,lo,hi]]}], vm:[{x,label,left,dy}], notes:[{x,y,text,anchor,cls}], ytitle} */
function lineChart(svg, s) {
  const L = s.L || 64, Rr = s.R || 870, Tp = s.Tp || 28, B = s.B || 440;
  const x = lin(s.x0, s.x1, L, Rr), y = (s.log ? logS : lin)(s.y0, s.y1, B, Tp);
  const o = { x, y, x0: s.x0, x1: s.x1, L, R: Rr, Tp, B, yt: s.yt, yf: s.yf || (v => nf(v)), xt: s.xt, zero: 0 };
  axes(svg, o);
  if (s.ytitle) el("text", { x: L - 54, y: Tp - 12, class: "note" }, svg, s.ytitle);
  for (const b of s.bands || []) {
    const up = b.pts.map(p => [x(p[0]), y(val(p[2]))]), dn = b.pts.slice().reverse().map(p => [x(p[0]), y(val(p[1]))]);
    el("path", { d: path(up.concat(dn)) + "Z", fill: b.color || ACC, opacity: b.opacity || 0.14 }, svg);
    if (b.label) el("text", { class: "note", x: up[up.length - 1][0] + 8, y: (up[up.length - 1][1] + dn[0][1]) / 2 + 4 }, svg, b.label);
  }
  for (const m of s.vm || []) vmark(svg, o, m.x, m.label, m);
  for (const se of s.series || []) {
    const pts = se.pts.filter(p => val(p[1]) != null);
    el("path", { d: path(pts.map(p => [x(p[0]), y(val(p[1]))])), fill: "none", stroke: se.color || INK, "stroke-width": se.width || 2.2, "stroke-dasharray": se.dash || "", "stroke-linejoin": "round" }, svg);
    if (se.dots !== false) pts.forEach(p => hover(el("circle", { cx: x(p[0]), cy: y(val(p[1])), r: se.r || 3.6, fill: se.color || INK, stroke: "#fff", "stroke-width": 1.5 }, svg),
      "<b>" + se.name + ", " + (s.xf ? s.xf(p[0]) : p[0]) + "</b>" + (s.yf ? s.yf(val(p[1])) : nf(val(p[1]))) + (s.unit ? " " + s.unit : "") + srcTip(p[1])));
    if (se.label !== false && pts.length) { const e = pts[pts.length - 1]; el("text", { class: "lab", x: x(e[0]) + 9, y: y(val(e[1])) + 4 + (se.labdy || 0), fill: se.color || INK, style: "fill:" + (se.color || INK) }, svg, se.label || se.name); }
  }
  for (const n of s.notes || []) { const t = el("text", { class: n.cls || "note", x: x(n.x), y: y(n.y), "text-anchor": n.anchor || "start" }, svg); n.text.split("|").forEach((q, i) => el("tspan", { x: x(n.x), dy: i ? 15 : 0 }, t, q)); }
  if (s.legend) legend(svg, s.legend, L, B + 48);
  return o;
}

/* spec: {cats:[..], series:[{name,color,vals:[v|id|null], opacity}], stacked, y0,y1,yt,yf, lines:[{name,color,vals,dash}], unit, catw} */
function barChart(svg, s) {
  const L = s.L || 64, Rr = s.R || 960, Tp = s.Tp || 28, B = s.B || 420;
  const y = lin(s.y0, s.y1, B, Tp), n = s.cats.length, cw = (Rr - L) / n;
  for (const v of s.yt) { const yy = y(v); el("line", { class: v === 0 ? "base" : "grid", x1: L, x2: Rr, y1: yy, y2: yy }, svg); el("text", { x: L - 8, y: yy + 4, "text-anchor": "end" }, svg, (s.yf || nf)(v)); }
  if (s.ytitle) el("text", { x: L - 54, y: Tp - 12, class: "note" }, svg, s.ytitle);
  const k = s.series.length, pad = cw * (s.pad == null ? 0.16 : s.pad), bw = s.stacked ? cw - 2 * pad : (cw - 2 * pad) / k;
  s.cats.forEach((c, i) => {
    const t = el("text", { x: L + cw * (i + 0.5), y: B + 20, "text-anchor": "middle" }, svg);
    String(c).split("|").forEach((q, j) => el("tspan", { x: L + cw * (i + 0.5), dy: j ? 15 : 0 }, t, q));
    let pos = 0, neg = 0;
    s.series.forEach((se, j) => {
      const raw = se.vals[i]; const v = raw == null ? null : val(raw); if (v == null) return;
      let y0v = 0; if (s.stacked) { y0v = v >= 0 ? pos : neg; if (v >= 0) pos += v; else neg += v; }
      const xx = L + cw * i + pad + (s.stacked ? 0 : bw * j), ya = y(y0v + v), yb = y(y0v);
      const r = el("rect", { x: xx, y: Math.min(ya, yb), width: Math.max(1, bw - 1), height: Math.max(1, Math.abs(yb - ya)), fill: se.color || INK, opacity: se.opacity || 1 }, svg);
      hover(r, "<b>" + String(c).replace("|", " ") + "</b>" + se.name + ": " + (s.yf || nf)(v) + (s.unit ? " " + s.unit : "") + srcTip(raw));
      if (s.labels) el("text", { x: xx + bw / 2, y: (v >= 0 ? Math.min(ya, yb) - 5 : Math.max(ya, yb) + 15), "text-anchor": "middle", class: "note" }, svg, (s.lf || s.yf || nf)(v));
    });
  });
  for (const ln of s.lines || []) {
    const pts = ln.vals.map((raw, i) => raw == null ? null : [L + cw * (i + 0.5), y(val(raw)), raw]);
    el("path", { d: path(pts), fill: "none", stroke: ln.color || ACC, "stroke-width": 2.4, "stroke-dasharray": ln.dash || "" }, svg);
    pts.forEach((p, i) => { if (p) hover(el("circle", { cx: p[0], cy: p[1], r: 4, fill: ln.color || ACC, stroke: "#fff", "stroke-width": 1.5 }, svg), "<b>" + String(s.cats[i]).replace("|", " ") + "</b>" + ln.name + ": " + (s.yf || nf)(val(p[2])) + (s.unit ? " " + s.unit : "") + srcTip(p[2])); });
  }
  for (const h of s.hlines || []) { const yy = y(val(h.v)); el("line", { x1: L, x2: Rr, y1: yy, y2: yy, stroke: h.color || ACC, "stroke-width": 1.5, "stroke-dasharray": "5 4" }, svg); el("text", { class: "note", x: h.left ? L + 6 : Rr, y: yy - 6, "text-anchor": h.left ? "start" : "end" }, svg, h.label); }
  if (s.legend !== false) legend(svg, s.series.map(se => ({ name: se.name, color: se.color || INK, opacity: se.opacity })).concat((s.lines || []).map(l => ({ name: l.name, color: l.color || ACC, line: true, dash: l.dash }))), L, B + (s.legy || 62));
}

/* merit order. spec: {blocks:[{name,gw,lo,hi,color,src}], xmax, ymax, yt, xt, demand:[{label,lo,hi,color}], cross:[{x,y,label}], notes} */
function stackChart(svg, s) {
  const L = 64, Rr = 960, Tp = 30, B = 420;
  const x = lin(0, s.xmax, L, Rr), y = lin(0, s.ymax, B, Tp);
  axes(svg, { x, y, L, R: Rr, B, yt: s.yt, yf: v => "$" + v, xt: s.xt, zero: 0 });
  el("text", { x: L - 54, y: Tp - 12, class: "note" }, svg, "Marginal cost, dollars per megawatt-hour");
  el("text", { x: Rr, y: B + 40, class: "note", "text-anchor": "end" }, svg, "Capacity available in this hour, gigawatts, cheapest first");
  let cx = 0;
  for (const b of s.blocks) {
    if (!b.gw) continue;
    const hi = Math.min(b.hi, s.ymax), x0 = x(cx), w = x(cx + b.gw) - x0;
    const r1 = el("rect", { x: x0, y: y(b.lo), width: Math.max(1, w - 1), height: Math.max(2, B - y(b.lo)), fill: b.color, opacity: b.ghost ? 0.25 : 0.92 }, svg);
    const r2 = el("rect", { x: x0, y: y(hi), width: Math.max(1, w - 1), height: Math.max(0, y(b.lo) - y(hi)), fill: b.color, opacity: b.ghost ? 0.12 : 0.45 }, svg);
    const tipH = "<b>" + b.name + "</b>" + nf(b.gw) + " GW at $" + nf(b.lo) + " to $" + nf(b.hi) + " per MWh" + (b.src ? "<br><i>" + b.src + "</i>" : "");
    hover(r1, tipH); hover(r2, tipH);
    if (w > 46 && !b.nolabel) el("text", { x: x0 + w / 2, y: y(hi) - 6, "text-anchor": "middle", class: "note" }, svg, b.short || b.name);
    cx += b.gw;
  }
  for (const d of s.demand || []) {
    el("rect", { x: x(d.lo), y: Tp, width: Math.max(2, x(d.hi) - x(d.lo)), height: B - Tp, fill: d.color || ACC, opacity: d.opacity || 0.16 }, svg);
    el("line", { x1: x((d.lo + d.hi) / 2), x2: x((d.lo + d.hi) / 2), y1: Tp, y2: B, stroke: d.color || ACC, "stroke-width": 1.5, "stroke-dasharray": "4 3" }, svg);
    const t = el("text", { class: "lab", x: x(d.at == null ? (d.lo + d.hi) / 2 : d.at), y: Tp + (d.dy || 0) - 8, "text-anchor": d.anchor || "middle", style: "fill:" + (d.color || ACC) }, svg, d.label);
  }
  for (const c of s.cross || []) { el("circle", { cx: x(c.x), cy: y(Math.min(c.y, s.ymax)), r: 7, fill: "#fff", stroke: INK, "stroke-width": 2.5 }, svg); const t = el("text", { class: "lab", x: x(c.x) + (c.left ? -12 : 12), y: y(Math.min(c.y, s.ymax)) + (c.dy == null ? 4 : c.dy), "text-anchor": c.left ? "end" : "start" }, svg); c.label.split("|").forEach((q, i) => el("tspan", { x: x(c.x) + (c.left ? -12 : 12), dy: i ? 15 : 0 }, t, q)); }
  return { x, y };
}
/* walk a stack and return the marginal cost range at a load level */
function crossAt(blocks, load) { let cx = 0; for (const b of blocks) { cx += b.gw; if (load <= cx) return b; } return null; }
const setSub = (id, t) => { const e = document.getElementById(id + "-sub"); if (e) e.textContent = t; };
/* rows of ranges and dots. spec: {rows:[{g}|{label,id,v,lo,hi,color,k,note}], x0,x1,log,xt,xf,unit,labw} */
function dotRows(svg, s) {
  const L = s.labw || 330, Rr = 900, Tp = 26, n = s.rows.length, rh = Math.min(34, (470 - Tp) / n), B = Tp + rh * n + 4;
  const x = (s.log ? logS : lin)(s.x0, s.x1, L, Rr), xf = s.xf || nf;
  for (const v of s.xt) { el("line", { class: "grid", x1: x(v), x2: x(v), y1: Tp, y2: B }, svg); el("text", { x: x(v), y: B + 18, "text-anchor": "middle" }, svg, xf(v)); }
  if (s.unit) el("text", { class: "note", x: Rr, y: B + 38, "text-anchor": "end" }, svg, s.unit);
  s.rows.forEach((r, i) => {
    const yy = Tp + rh * (i + 0.5);
    if (r.g) { el("text", { class: "lab", x: 0, y: yy + 5 }, svg, r.g); el("line", { class: "base", x1: 0, x2: Rr, y1: yy + 11, y2: yy + 11 }, svg); return; }
    if (r.hide) return;
    const k = r.k || 1, c = r.id ? CARDS[r.id] : null, col = r.color || INK;
    let lo = r.lo != null ? r.lo : c && c.lo != null ? c.lo * k : null, hi = r.hi != null ? r.hi : c && c.hi != null ? c.hi * k : null, v = r.v != null ? r.v : c && c.b != null ? c.b * k : null;
    if (lo != null && hi == null) hi = v; if (hi != null && lo == null) lo = v;
    el("text", { x: 12, y: yy + 4 }, svg, r.label);
    const cl = q => Math.max(s.x0, Math.min(s.x1, q));
    if (lo != null && hi != null && lo !== hi) el("line", { x1: x(cl(lo)), x2: x(cl(hi)), y1: yy, y2: yy, stroke: col, "stroke-width": 7, opacity: 0.3, "stroke-linecap": "round" }, svg);
    const pv = v != null ? v : null;
    if (pv != null) el("circle", { cx: x(cl(pv)), cy: yy, r: 6, fill: col, stroke: "#fff", "stroke-width": 1.5 }, svg);
    const txt = (pv != null ? xf(pv) : "") + (lo != null && hi != null && lo !== hi ? (pv != null ? "  (" : "") + xf(lo) + " to " + xf(hi) + (pv != null ? ")" : "") : "") + (r.note ? "  " + r.note : "");
    el("text", { class: "note", x: x(cl(Math.max(hi != null ? hi : pv, pv != null ? pv : hi))) + 12, y: yy + 4 }, svg, txt);
    const hit = el("rect", { x: 0, y: yy - rh / 2, width: 1000, height: rh, fill: "transparent" }, svg);
    hover(hit, "<b>" + r.label + "</b>" + txt + (r.id ? srcTip(r.id) : r.tip ? "<br><i>" + r.tip + "</i>" : ""));
  });
}
const CH = {};
