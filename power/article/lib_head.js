
/* ---------- helpers ---------- */
const NS = "http://www.w3.org/2000/svg";
const INK = "#121212", ACC = "#b5371f", BLUE = "#2a6f97", G2 = "#8c8c8c", G3 = "#c8c8c8";
function el(tag, attrs, parent, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
const T = s => { const a = s.split("-").map(Number); return a[0] + ((a[1] || 1) - 1) / 12 + ((a[2] || 1) - 1) / 365; };
const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
const logS = (d0, d1, r0, r1) => v => r0 + (Math.log(v) - Math.log(d0)) / (Math.log(d1) - Math.log(d0)) * (r1 - r0);
const fmt = (n, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const mname = m => MON[+m.slice(5, 7) - 1] + " " + m.slice(0, 4);
const dname = d => (d.length > 7 ? +d.slice(8, 10) + " " : "") + mname(d);
function path(pts) { let d = "", pen = false; for (const p of pts) { if (p == null) { pen = false; continue; } d += (pen ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); pen = true; } return d; }
function stepPath(pts) { let d = ""; pts.forEach((p, i) => { d += i ? "H" + p[0].toFixed(1) + "V" + p[1].toFixed(1) : "M" + p[0].toFixed(1) + " " + p[1].toFixed(1); }); return d; }
const tipEl = document.getElementById("tip");
function tip(html, ev) {
  if (!html) { tipEl.style.opacity = 0; return; }
  tipEl.innerHTML = html; tipEl.style.opacity = 1;
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + w > innerWidth - 6) x = ev.clientX - w - 14;
  if (y + h > innerHeight - 6) y = ev.clientY - h - 14;
  tipEl.style.left = Math.max(4, x) + "px"; tipEl.style.top = Math.max(4, y) + "px";
}
function hover(node, html) {
  node.addEventListener("mousemove", ev => tip(typeof html === "function" ? html() : html, ev));
  node.addEventListener("mouseleave", () => tip(null));
}
function axes(svg, o) {
  const { x, y, x0, x1, yt, yf, xt, L, R, B } = o;
  for (const v of yt) { const yy = y(v); el("line", { class: v === o.zero ? "base" : "grid", x1: L, x2: R, y1: yy, y2: yy }, svg); el("text", { x: L - 8, y: yy + 4, "text-anchor": "end" }, svg, yf(v)); }
  for (const v of xt) { el("line", { class: "base", x1: x(v), x2: x(v), y1: B, y2: B + 5 }, svg); el("text", { x: x(v), y: B + 20, "text-anchor": "middle" }, svg, v); }
  el("line", { class: "base", x1: L, x2: R, y1: B, y2: B }, svg);
}
/* crosshair for line charts: series = [{name, pts:[{t, v, m}], f}] */
function crosshair(svg, o, series) {
  const { x, L, R, Tp, B, x0, x1 } = o;
  const g = el("g", { style: "display:none" }, svg);
  const ln = el("line", { y1: Tp, y2: B, stroke: INK, "stroke-width": 1, "stroke-dasharray": "2 3" }, g);
  const hit = el("rect", { x: L, y: Tp, width: R - L, height: B - Tp, fill: "transparent" }, svg);
  hit.addEventListener("mousemove", ev => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * 1000;
    const t = x0 + (px - L) / (R - L) * (x1 - x0);
    let best = null, lines = "";
    for (const s of series) { let b = null; for (const p of s.pts) if (b == null || Math.abs(p.t - t) < Math.abs(b.t - t)) b = p; if (b && Math.abs(b.t - t) < 0.2) { best = best || b; lines += "<br><i>" + s.name + "</i> " + s.f(b.v); } }
    if (!best) { g.style.display = "none"; tip(null); return; }
    g.style.display = ""; ln.setAttribute("x1", x(best.t)); ln.setAttribute("x2", x(best.t));
    tip("<b>" + mname(best.m) + "</b>" + lines.slice(4), ev);
  });
  hit.addEventListener("mouseleave", () => { g.style.display = "none"; tip(null); });
}
function vmark(svg, o, t, label, opts = {}) {
  const xx = o.x(t);
  el("line", { x1: xx, x2: xx, y1: o.Tp, y2: o.B, stroke: G2, "stroke-width": 1, "stroke-dasharray": "3 3" }, svg);
  const tx = el("text", { class: "note", x: xx + (opts.left ? -6 : 6), y: o.Tp + (opts.dy || 12), "text-anchor": opts.left ? "end" : "start" }, svg);
  label.split("|").forEach((s, i) => el("tspan", { x: xx + (opts.left ? -6 : 6), dy: i ? 15 : 0 }, tx, s));
}

