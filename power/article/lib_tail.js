document.querySelectorAll(".scrolly").forEach(sec => {
  const svg = sec.querySelector("svg.chart"), fn = CH[sec.dataset.chart];
  let cur = -1;
  const draw = s => { if (s === cur) return; cur = s; while (svg.firstChild) svg.removeChild(svg.firstChild); try { fn(svg, s); } catch (err) { console.error(sec.dataset.chart, err); } };
  draw(0);
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) draw(+e.target.dataset.step); }); }, { rootMargin: "-45% 0px -45% 0px" });
  sec.querySelectorAll(".step").forEach(s => io.observe(s));
});

/* ---------- contact sheet: open index.html#sheet to see every chart at every step ---------- */
if (location.hash.startsWith("#sheet")) {
  const only = location.hash.split("=")[1];
  const sheet = document.createElement("div"); sheet.style.cssText = "max-width:1000px;margin:20px auto;font-family:var(--sans)";
  document.querySelectorAll(".scrolly").forEach(sec => {
    const n = sec.querySelectorAll(".step").length, name = sec.dataset.chart;
    if (only && !only.split(",").includes(name)) return;
    for (let i = 0; i < n; i++) {
      const src = sec.querySelector("svg.chart"), svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "chart"); svg.setAttribute("viewBox", src.getAttribute("viewBox"));
      const h = document.createElement("div"); h.style.cssText = "margin:26px 0 4px;font-weight:700"; 
      CH[name](svg, i);
      h.textContent = name + " step " + i + ": " + document.getElementById(name + "-sub").textContent;
      sheet.appendChild(h); sheet.appendChild(svg);
    }
  });
  document.querySelector("article").replaceWith(sheet);
}

/* ---------- source cards ---------- */
const KIND = { src: "Source", open: "Not yet known", fix: "Correction" };
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const marginCards = [];
document.querySelectorAll(".a").forEach((a, i) => {
  const kind = a.dataset.s ? "src" : a.dataset.open ? "open" : "fix";
  const card = document.createElement("aside");
  card.className = "card " + (kind === "src" ? "" : kind);
  let h = '<span class="k">' + KIND[kind] + "</span>";
  if (kind === "src") {
    const c = CARDS[a.dataset.s];
    const chk = c.v === "pass" ? "checked" : c.v === "partial" ? "partly checked" : "not yet checked";
    h = '<span class="k">' + esc(c.lab || "source") + " \u00b7 " + chk + "</span>";
    if (c.q) h += '<span class="q">\u201c' + esc(c.q) + "\u201d</span>";
    const val = rowVal(c);
    if (val) h += '<span class="l"><b>' + esc(val) + "</b></span>";
    h += '<span class="l">' + esc(c.src) + (c.vin ? ", " + esc(c.vin) + " edition" : "") + (c.pd ? ", " + esc(c.pd) : "") + (c.st === "press" ? " (press; no primary record found)" : "") + "</span>";
    h += '<span class="links">' + (c.url ? '<a href="' + esc(c.url) + '" rel="noopener">Open source</a>' : "") + '<span class="row">' + esc(a.dataset.s) + "</span></span>";
  } else h += '<span class="l">' + esc(a.dataset.open || a.dataset.fix) + "</span>";
  card.innerHTML = h;
  a.tabIndex = 0; a.setAttribute("role", "button");
  const host = a.closest("p, li, td, .fig-f, .fs");
  const inStep = a.closest(".step, figure, .tbl, .sides, .end");
  if (inStep) { card.classList.add("inline"); host.after(card); }
  else { const col = a.closest(".col"); col.appendChild(card); marginCards.push({ a, card, col, host }); }
  const toggle = () => {
    if (card.classList.contains("inline") || matchMedia("(max-width:980px)").matches) {
      if (!card.classList.contains("inline") && card.previousElementSibling !== host) host.after(card);
      card.classList.toggle("show");
    }
    else card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  a.addEventListener("click", toggle);
  a.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  const hot = on => { a.classList.toggle("hot", on); card.classList.toggle("hot", on); };
  a.addEventListener("mouseenter", () => hot(true)); a.addEventListener("mouseleave", () => hot(false));
  card.addEventListener("mouseenter", () => hot(true)); card.addEventListener("mouseleave", () => hot(false));
});
function layoutCards() {
  if (matchMedia("(max-width:980px)").matches) { marginCards.forEach(m => m.card.style.top = ""); return; }
  const bottoms = new Map();
  marginCards.forEach(m => {
    if (m.card.parentElement !== m.col) m.col.appendChild(m.card);
    const cr = m.col.getBoundingClientRect(), ar = m.a.getBoundingClientRect();
    let top = ar.top - cr.top - 2;
    const prev = bottoms.get(m.col) || 0;
    if (top < prev + 12) top = prev + 12;
    m.card.style.top = top + "px";
    bottoms.set(m.col, top + m.card.offsetHeight);
  });
  marginCards.forEach(m => { const need = bottoms.get(m.col) + 20; if (m.col.offsetHeight < need) m.col.style.minHeight = need + "px"; });
}
layoutCards();
addEventListener("resize", layoutCards);
addEventListener("load", layoutCards);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutCards);
