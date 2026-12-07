/* ---------- 1. three demand numbers ---------- */
CH.demand = (svg, step) => {
  setSub("demand", ["Step 1 of 3. What the chip makers' revenue implies for new US data-center power, added since the start of 2024. Log scale.",
    "Step 2 of 3. What utilities have been asked for, or have signed. The requests are ten times the chip arithmetic.",
    "Step 3 of 3. What is plugged in and drawing power. Dots are central values; bars are ranges."][step]);
  dotRows(svg, { log: true, x0: 0.7, x1: 700, xt: [1, 3, 10, 30, 100, 300], xf: v => nf(Math.round(v * 10) / 10), unit: "Gigawatts, log scale", rows: [
    { g: "What the chips imply (inference: this project's chain)" },
    { label: "US data-center power added by end 2026", id: "A1-045", color: ACC },
    { label: "US data-center power added by end 2030", id: "A1-101", color: ACC },
    { g: "What utilities are asked for or forecast" },
    { label: "ERCOT: large-load requests, July 2026", id: "A2D042", lo: V("A2D042"), hi: V("A2D042"), hide: step < 1 },
    { label: "ERCOT: utility-reported large load for 2030", id: "A2D043", hide: step < 1 },
    { label: "Dominion (PJM): signed, low, to in contracting, high", id: "A1-115", hide: step < 1 },
    { label: "PJM: large load accepted in its 2030 peak", id: "A2D056", hide: step < 1 },
    { label: "Southern (Southeast): signed", id: "A1-116", hide: step < 1 },
    { g: "What has connected" },
    { label: "ERCOT: approved to energize", id: "A1-004", color: BLUE, hide: step < 2 },
    { label: "ERCOT: observed drawing power, June 2026", id: "A1-104", color: BLUE, hide: step < 2 },
    { label: "Southern: data-center load on system", id: "A1-117", color: BLUE, hide: step < 2 },
    { label: "Dominion: connected during 2024", id: "A1-114", color: BLUE, hide: step < 2 },
  ] });
};

/* ---------- 2. the moving forecast ---------- */
CH.vint = (svg, step) => {
  if (step >= 4) {
    setSub("vint", "Step 5 of 5. ERCOT's summer peak for 2030, by who is counting. The record so far is 91 GW.");
    barChart(svg, { cats: ["Record peak|22 July 2026", "ERCOT base,|no new large load", "ERCOT-adjusted|2025 edition", "With officer|letters, 2024", "Utility-reported|2025 edition", "Utility-reported|2026 preliminary"],
      series: [{ name: "Summer peak, gigawatts", color: INK, vals: [K("A2V080"), K("A2V074", "lo"), K("A2V056"), K("A2V069"), "A2V068", K("A2V074")] }], y0: 0, y1: 340, yt: [0, 100, 200, 300], labels: true, lf: v => nf(Math.round(v)), unit: "GW", ytitle: "Gigawatts" });
    return;
  }
  setSub("vint", ["Step 1 of 5. PJM's summer peak forecast as issued in January 2022. Flat. The grey line is what happened.",
    "Step 2 of 5. The 2023 and 2024 editions. Each one lifts the line.", "Step 3 of 5. The 2025 edition adds 16 GW to 2030 in one year.",
    "Step 4 of 5. The 2026 edition is the first to cut the near years. It moves load later; 2030 barely changes."][step]);
  const ed = [["2022", 1, G3], ["2023", 7, G3], ["2024", 13, G2], ["2025", 19, INK], ["2026", 25, ACC]];
  const series = [{ name: "Actual peak", color: BLUE, width: 2.6, pts: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y, i) => [y, K("A2V0" + (43 + i))]), label: "Actual" },
    { name: "Actual, weather-normalized", color: BLUE, dash: "4 3", width: 1.6, dots: false, pts: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y, i) => [y, K("A2V0" + (43 + i), "lo")]), label: "Normal weather", labdy: 14 }];
  const show = [1, 3, 4, 5][step];
  ed.slice(0, show).forEach(([name, start, col], j) => {
    const first = name === "2026" ? 2026 : 2025, n = name === "2026" ? 5 : 6;
    series.push({ name: name + " edition", color: col, width: j === show - 1 ? 2.8 : 1.8, label: name, labdy: name === "2026" ? 13 : name === "2025" ? -3 : 0, pts: Array.from({ length: n }, (_, i) => [first + i, K("A2V" + String(start + i).padStart(3, "0"))]) });
  });
  lineChart(svg, { x0: 2019, x1: 2030, y0: 140, y1: 190, yt: [140, 150, 160, 170, 180, 190], xt: [2019, 2021, 2023, 2025, 2027, 2029, 2030], series, unit: "GW", ytitle: "PJM summer peak, gigawatts", yf: v => nf(Math.round(v * 10) / 10) });
};

/* ---------- 3. the stack (PJM) ---------- */
function pjmStack() {
  const a = id => V(id) / 100, src = (f, r) => f + " × " + r + " accreditation";
  const cc = V("B1-059"), ct = V("B1-060"), gasOther = V("B1-050") - cc - ct;
  const mk = (name, short, gw, lo, hi, color, s) => ({ name, short, gw, lo, hi, color, src: s });
  return [
    mk("Wind and solar", "", V("B1-053") * a("B2-175") + V("B1-054") * a("B2-178"), 0, 1, FUEL.solar, "B1-053, B1-054 × B2-175, B2-178"),
    mk("Hydro", "", V("B1-056") * 0.75, 0, 2, FUEL.hydro, "B1-056 × 0.75 (assumption)"),
    mk("Nuclear", "Nuclear", V("B1-052") * a("B2-184"), VL("C-034"), VH("C-034"), FUEL.nuclear, "B1-052 × B2-184; cost C-034"),
    mk("Gas, combined cycle", "Gas combined cycle", cc * a("B2-186"), VL("C-031"), VH("C-031"), FUEL.gascc, "B1-059 × B2-186; cost C-031"),
    mk("Coal", "Coal", V("B1-051") * a("B2-185"), VL("C-033"), VH("C-033"), FUEL.coal, "B1-051 × B2-185; cost C-033"),
    mk("Gas, peaking turbines and steam", "Gas peakers", ct * a("B2-187") + gasOther * a("B2-189"), VL("C-032"), VH("C-032"), FUEL.gasct, "B1-060 × B2-187; cost C-032"),
    mk("Other, oil", "", V("B1-057") * a("B2-189"), VL("C-038"), VH("C-038"), FUEL.oil, "B1-057 × B2-189; cost C-038 (assumption)"),
  ];
}
CH.stack = (svg, step) => {
  const blocks = pjmStack(), total = blocks.reduce((s, b) => s + b.gw, 0);
  const avg = V("A2V038") / 8.76;
  setSub("stack", ["Step 1 of 4. PJM's plants in the hours that matter, cheapest first. Each block is installed capacity times the grid's own availability rating. In an average hour demand crosses among gas and coal plants.",
    "Step 2 of 4. At the 2026 summer peak the demand band runs off the end of the stack. The grid covered the rest with imports, demand response and emergency steps.",
    "Step 3 of 4. 2030. The fast-tracked projects are added. The base forecast is far past the end of the stack.",
    "Step 4 of 4. If new gas plants must fill the gap, the last block is priced at what a new plant needs, not at what an old one costs to run."][step]);
  let bl = blocks.slice(), demand, cross = [];
  if (step === 0) { demand = [{ label: "Average hour, 2026: " + nf(Math.round(avg)) + " GW", lo: avg - 1, hi: avg + 1, color: BLUE }]; const b = crossAt(bl, avg); cross = [{ x: avg, y: (b.lo + b.hi) / 2, label: "Crossing: $" + nf(Math.round(b.lo)) + " to $" + nf(Math.round(b.hi)) }]; }
  if (step === 1) { demand = [{ label: "2026 peak: normal weather to actual", lo: VL("A2V050") / 1000, hi: V("A2V050") / 1000, anchor: "end", at: V("A2V050") / 1000 }]; cross = [{ x: total, y: 240, left: true, dy: -26, label: "Stack ends at " + nf(Math.round(total)) + " GW|Beyond it: imports, demand|response, scarcity prices" }]; }
  if (step >= 2) {
    bl.splice(4, 0, { name: "Fast-tracked projects (PJM Reliability Resource Initiative, accredited)", short: "", gw: V("B2-006") / 1000, lo: VL("C-031"), hi: VH("C-031"), color: FUEL.storage, src: "B2-006" });
    const t2 = total + V("B2-006") / 1000;
    demand = [{ label: "2030 peak: low, base, high", lo: VL("A2D006"), hi: VH("A2D006"), anchor: "end", at: VH("A2D006") }, { label: "", lo: V("A2D006") - 0.4, hi: V("A2D006") + 0.4, opacity: 0.5 }];
    if (step === 2) cross = [{ x: t2, y: 240, left: true, dy: -12, label: "Stack ends at " + nf(Math.round(t2)) + " GW|Base forecast: " + nf(Math.round(V("A2D006"))) + " GW" }];
    if (step === 3) { bl.push({ name: "New gas combined cycle, all-in cost a new plant must recover", short: "New build", gw: V("A2D006") - t2, lo: VL("C-109"), hi: VH("C-109"), color: INK, ghost: true, src: "C-109 (inference)" }); cross = [{ x: V("A2D006"), y: V("C-109"), left: true, dy: -150, label: "Crossing if new build sets it:|$" + nf(Math.round(VL("C-109"))) + " to $" + nf(Math.round(VH("C-109"))) + " per MWh, all-in" }]; }
  }
  stackChart(svg, { blocks: bl, xmax: 200, ymax: 280, yt: [0, 50, 100, 150, 200, 250], xt: [0, 25, 50, 75, 100, 125, 150, 175, 200], demand, cross });
};

/* ---------- 4. the gap ---------- */
CH.gap = (svg, step) => {
  setSub("gap", ["Step 1 of 3. PJM. The margin of expected supply over peak demand falls below the level the reliability regulator says is needed in 2029.",
    "Step 2 of 3. MISO. Thinner to start with, and below the reference by 2030. Fast-tracked plants are not counted here.",
    "Step 3 of 3. PJM's own auctions already show the gap. Capacity bought, against the requirement, for the last three delivery years."][step]);
  if (step === 2) {
    barChart(svg, { cats: ["2027/28", "2028/29"], series: [{ name: "Shortfall against the reliability requirement, gigawatts", color: ACC, vals: [K("E-033"), K("E-032")] }], y0: 0, y1: 8, yt: [0, 2, 4, 6, 8], labels: true, lf: v => nf(Math.round(v * 100) / 100) + " GW short", unit: "GW", ytitle: "Gigawatts of accredited capacity", pad: 0.3 });
    return;
  }
  const yrs = [2026, 2027, 2028, 2029, 2030], s = (base, f) => yrs.map((y, i) => [y, "B2-0" + (base + 2 * i + f)]);
  const series = [{ name: "PJM expected margin", color: INK, pts: s(33, 0), label: "PJM expected" }, { name: "PJM reference level", color: INK, dash: "5 4", pts: s(34, 0), label: "PJM needed" }];
  if (step >= 1) series.push({ name: "MISO expected margin", color: ACC, pts: s(45, 0), label: "MISO expected" }, { name: "MISO reference level", color: ACC, dash: "5 4", pts: s(46, 0), label: "MISO needed", labdy: -8 });
  lineChart(svg, { x0: 2026, x1: 2030, y0: 0, y1: 32, yt: [0, 5, 10, 15, 20, 25, 30], xt: yrs, series, unit: "%", ytitle: "Reserve margin, percent of peak demand", yf: v => nf(v) + "%" });
};

/* ---------- 5. what new supply needs versus what the market pays ---------- */
CH.need = (svg, step) => {
  setSub("need", ["Step 1 of 2. Energy. What it costs to run an existing plant, what PJM has paid, and what a new gas plant must recover across energy and capacity together.",
    "Step 2 of 2. Capacity. The price PJM's rules allow, against what its own simulation says the auction would have cleared at, and the cost of a new plant."][step]);
  if (step === 0) dotRows(svg, { x0: 0, x1: 140, xt: [0, 20, 40, 60, 80, 100, 120, 140], xf: v => "$" + nf(Math.round(v)), unit: "Dollars per megawatt-hour", labw: 380, rows: [
    { g: "Cost to run what exists (stable gas, $3.50)" },
    { label: "Existing gas combined cycle, fuel and running cost", id: "C-031", color: G2 },
    { label: "Existing gas peaking turbine", id: "C-032", color: G2 },
    { g: "What the PJM market has paid" },
    { label: "Energy, 2024 (real-time average)", id: "E-006", color: BLUE },
    { label: "Energy, 2025", id: "E-007", color: BLUE },
    { label: "Energy, January to October 2026 (day-ahead)", id: "E-008", color: BLUE },
    { label: "Energy plus capacity, January to October 2026", v: V("E-008") + V("E-015"), color: BLUE, tip: "E-008 + E-015" },
    { g: "What a new gas combined cycle needs, all-in" },
    { label: "PJM's own cost study, by hours run (inference)", id: "C-109", color: ACC },
    { label: "Same, at 2026 press-reported build cost (inference)", id: "C-111", color: ACC },
    { label: "EIA, plants entering 2031", id: "C-096", color: ACC },
    { label: "Lazard range, 2026", id: "C-076", color: ACC },
  ] });
  else dotRows(svg, { x0: 0, x1: 900, xt: [0, 150, 300, 450, 600, 750, 900], xf: v => "$" + nf(Math.round(v)), unit: "Dollars per megawatt-day of capacity", labw: 380, rows: [
    { g: "What the auction paid" },
    { label: "2024/25, before the squeeze", id: "E-024", color: BLUE },
    { label: "2025/26, no cap in force", id: "E-025", color: BLUE },
    { label: "2028/29, at the cap", id: "E-028", color: BLUE },
    { g: "What it would have paid with no cap (PJM simulation)" },
    { label: "2026/27", id: "E-034", color: INK },
    { label: "2027/28", id: "E-035", color: INK },
    { label: "2028/29", id: "E-036", color: INK },
    { g: "What new supply costs" },
    { label: "New gas combined cycle, gross cost, 2028/29", id: "C-054", color: ACC },
    { label: "New gas peaking turbine, gross cost, 2028/29", id: "C-053", color: ACC },
    { label: "Offer cap in the backstop purchase", id: "F1-008", color: ACC },
  ] });
};

/* ---------- 6. same grid, different hour ---------- */
CH.hour = (svg, step) => {
  setSub("hour", ["Step 1 of 4. ERCOT. Demand peaks before sunset; the hour that strains the fleet comes after it, when solar is gone.",
    "Step 2 of 4. CAISO. At spring midday the grid has more wind and solar than load. At 7 pm batteries carry a third of it.",
    "Step 3 of 4. PJM. Summer sets the record, but ten cold days in January 2026 averaged more load than any ten days before.",
    "Step 4 of 4. MISO. The emergency of 2026 came in winter, at a load 16 GW below the summer peak, because wind and plants were missing."][step]);
  const R1 = [
    [{ g: "ERCOT, summer 2026" }, { label: "Record demand, 22 July, 6 to 7 pm", id: "D-001" }, { label: "Left for gas, coal, nuclear and batteries, about 8 pm", id: "D-004", color: ACC }, { label: "Battery discharge that evening", id: "D-006", color: FUEL.storage },
      { g: "ERCOT, winter" }, { label: "Record winter demand, February 2025", id: "D-049" }, { label: "Left after wind and solar, winter morning record", id: "D-005", color: ACC }, { label: "Demand in the January 2026 storm", id: "D-048", v: VL("D-048") },
      { g: "ERCOT, a windy night" }, { label: "Wind output record, 2 am", id: "D-052", color: FUEL.wind }],
    [{ g: "CAISO, summer 2026" }, { label: "Year's peak demand", id: "D-032" }, { label: "July peak, at 7 pm", id: "D-031" }, { label: "Record battery discharge", id: "D-037", color: FUEL.storage },
      { g: "CAISO, mild spring midday" }, { label: "Solar output record", id: "D-033", color: FUEL.solar }, { label: "Left after wind and solar, daily low, average", id: "D-054", color: ACC, v: (VL("D-054") + VH("D-054")) / 2 },
      { g: "CAISO, spring evening" }, { label: "Steepest three-hour climb in net demand", id: "D-038", color: ACC }, { label: "Wind output record", id: "D-036", color: FUEL.wind }],
    [{ g: "PJM, summer 2026" }, { label: "Record demand, 2 July, about 5:50 pm", id: "D-015" }, { label: "Plants on forced outage that day", id: "D-016", color: ACC }, { label: "Supplied by plants with no capacity obligation", id: "D-020", color: BLUE }, { label: "Demand response called", id: "D-017", color: BLUE },
      { g: "PJM, January 2026 storm" }, { label: "Ten-day average demand", id: "D-044" }, { label: "Plants on forced outage", id: "D-046", color: ACC }, { label: "Wind output, average", id: "D-047", color: FUEL.wind }],
    [{ g: "MISO, summer 2026" }, { label: "Peak demand", id: "D-028" }, { label: "Solar at the peak hour", id: "D-057", color: FUEL.solar }, { label: "Record imports, 15 July, 8 pm", id: "D-056", color: BLUE, v: VL("D-056") },
      { g: "MISO, January 2026 storm" }, { label: "Peak demand, 24 January", id: "D-023" }, { label: "Wind: this storm, low, against January 2024, high", id: "D-024", color: FUEL.wind }, { label: "Plants on unplanned outage", id: "D-026", color: ACC }]];
  const mx = [100, 55, 175, 130][step], mn = step === 1 ? -5 : 0;
  dotRows(svg, { x0: mn, x1: mx, xt: [[0, 25, 50, 75, 100], [0, 10, 20, 30, 40, 50], [0, 25, 50, 75, 100, 125, 150, 175], [0, 25, 50, 75, 100, 125]][step], unit: "Gigawatts", labw: 400, rows: R1[step] });
};

/* ---------- 7. prices so far ---------- */
CH.prices = (svg, step) => {
  setSub("prices", ["Step 1 of 4. Wholesale energy, yearly average. Gas set the shape until 2024. PJM has risen since; California has not. ERCOT's 2021 average, $168, is off the chart.",
    "Step 2 of 4. PJM's capacity price, by delivery year. The dotted line shows PJM's simulation of the same auctions without the cap.",
    "Step 3 of 4. PJM, cost per megawatt-hour of load. Capacity was 6.5% of the bill in 2024 and 17.7% in 2026.",
    "Step 4 of 4. ERCOT. What a peaking plant earned to mid-August, against what a new one needs in a year. Record demand, falling margins."][step]);
  if (step === 0) {
    const yr = (a, n, y0) => Array.from({ length: n }, (_, i) => [y0 + i, "E-0" + String(a + i).padStart(2, "0")]);
    lineChart(svg, { x0: 2019, x1: 2026, y0: 0, y1: 110, yt: [0, 20, 40, 60, 80, 100], xt: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026], unit: "per MWh", yf: v => "$" + nf(Math.round(v * 100) / 100), ytitle: "Dollars per megawatt-hour",
      series: [{ name: "PJM", color: INK, pts: yr(1, 7, 2019).concat([[2026, "E-008"]]), label: "PJM" },
        { name: "ERCOT", color: ACC, pts: [[2020, "E-045"], [2020.98, 110], null, [2021.02, 110], [2022, "E-047"], [2023, "E-048"], [2024, "E-049"]].filter(Boolean), label: "ERCOT" },
        { name: "CAISO", color: BLUE, pts: yr(62, 5, 2021), label: "CAISO" }],
      notes: [{ x: 2021, y: 104, text: "ERCOT 2021: $168|(February storm)", anchor: "middle" }, { x: 2025.6, y: 78, text: "2026: Jan to Oct,|day-ahead", anchor: "end" }] });
  } else if (step === 1) {
    const cats = ["2019/20", "2020/21", "2021/22", "2022/23", "2023/24", "2024/25", "2025/26", "2026/27", "2027/28", "2028/29"];
    barChart(svg, { cats, series: [{ name: "Clearing price, whole grid, dollars per megawatt-day", color: INK, vals: cats.map((_, i) => "E-0" + (19 + i)) }], lines: [{ name: "Simulated with no cap", color: ACC, dash: "2 4", vals: [null, null, null, null, null, null, null, "E-034", "E-035", "E-036"] }],
      y0: 0, y1: 600, yt: [0, 100, 200, 300, 400, 500, 600], yf: v => "$" + nf(Math.round(v)), labels: true, unit: "per MW-day", ytitle: "Dollars per megawatt-day", hlines: [{ v: "E-029", label: "Cap, about $325", left: true }] });
  } else if (step === 2) {
    const cap = ["E-011", "E-013", "E-015"], all = ["E-010", "E-012", "E-014"];
    barChart(svg, { cats: ["2024", "2025", "2026, Jan to Oct"], stacked: true, pad: 0.28, series: [{ name: "Energy, transmission and other", color: G2, vals: all.map((a, i) => V(a) - V(cap[i])) }, { name: "Capacity", color: ACC, vals: cap }],
      y0: 0, y1: 120, yt: [0, 20, 40, 60, 80, 100, 120], yf: v => "$" + nf(Math.round(v * 100) / 100), unit: "per MWh", ytitle: "Dollars per megawatt-hour of load" });
    all.forEach((a, i) => el("text", { class: "lab", x: 64 + (896 / 3) * (i + 0.5), y: lin(0, 120, 420, 28)(V(a)) - 8, "text-anchor": "middle" }, svg, "$" + nf(V(a))));
  } else {
    barChart(svg, { cats: ["2024", "2025", "2026"], pad: 0.3, series: [{ name: "Peaking plant net margin to 15 August, thousand dollars per megawatt", color: INK, vals: [K("E-056"), K("E-057"), K("E-058")] }],
      y0: 0, y1: 320, yt: [0, 50, 100, 150, 200, 250, 300], yf: v => "$" + nf(Math.round(v)) + "k", labels: true, unit: "", ytitle: "Thousand dollars per megawatt",
      hlines: [{ v: O("C-090"), label: "New turbine needs, per year, 2026 draft study: $290k" }, { v: O("C-090", "lo"), label: "Prevailing estimate: $140k", color: G2 }] });
  }
};

/* ---------- 8. policy grid (table) ---------- */
(function () {
  const host = document.getElementById("pgrid"); if (!host) return;
  const DROP = ["F1-042", "F1-043", "F2-013", "F2-035"];
  const REG = [["US", "Federal"], ["PJM", "PJM"], ["ERCOT", "ERCOT"], ["MISO", "MISO"], ["CAISO", "CAISO"], ["SPP", "SPP"], ["NYISO", "NYISO"], ["ISONE", "ISO-NE"], ["SE", "Southeast"], ["WEST", "Other West"]];
  const TYP = [["price_cap_collar", "Price caps and collars"], ["large_load_tariff", "Large-load tariffs"], ["cost_allocation", "Cost allocation"], ["colocation_interconnection", "Co-location, load hookup"], ["byo_generation", "Bring your own power"], ["demand_flexibility", "Demand flexibility"], ["expedited_interconnection", "Fast-track for plants"], ["retirement_delay", "Retirement delays"], ["tax_credit", "Tax credits and breaks"], ["state_legislation", "State laws"], ["moratorium", "Moratoria"], ["other", "Other"]];
  let h = "<table class='pgrid'><tr><th class='rg'></th>" + TYP.map(t => "<th>" + t[1] + "</th>").join("") + "</tr>";
  for (const [rk, rn] of REG) {
    h += "<tr><td class='rg'>" + rn + "</td>";
    for (const [tk] of TYP) {
      const rs = POLICY.filter(p => p.reg === rk && p.it === tk && !DROP.includes(p.id)).sort((a, b) => a.date < b.date ? -1 : 1);
      h += "<td>" + rs.map(p => "<span class='pdot " + p.ef + (["in_force", "ordered"].includes(p.status) ? "" : " prop") + "' data-id='" + p.id + "'></span>").join("") + "</td>";
    }
    h += "</tr>";
  }
  host.innerHTML = h + "</table>";
  const by = {}; POLICY.forEach(p => by[p.id] = p);
  host.querySelectorAll(".pdot").forEach(d => { const p = by[d.dataset.id]; hover(d, "<b>" + (p.date || p.y || "") + " · " + p.status.replace("_", " ") + "</b>" + p.sum + "<br><i>" + p.id + " · " + p.ef.replace(/_/g, " ") + " · " + (p.v === "pass" ? "checked" : p.v === "partial" ? "partly checked" : "not yet checked") + "</i>"); });
})();
