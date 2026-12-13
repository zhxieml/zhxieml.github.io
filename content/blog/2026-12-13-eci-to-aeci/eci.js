(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const put = (id, value) => { $(id).textContent = value; };
  const logistic = x => 1 / (1 + Math.exp(-x));
  const pct = x => (100 * x).toFixed(1) + "%";
  const colors = ["#ba3455", "#285d80", "#9b610f"];
  const [rose, blue, gold] = colors;
  const precision = n => Number(n.toFixed(5)).toString();
  const buttons = (group, selected) => {
    for (const b of $(group).querySelectorAll("[aria-pressed]")) {
      b.setAttribute("aria-pressed", String(b === selected));
    }
  };

  // Use real CSS pixels for chart labels, even on a narrow phone.
  function frame(id, height, xmin, xmax, ymin, ymax) {
    const svg = $(id);
    const width = Math.max(240, Math.floor(svg.parentElement.clientWidth));
    const left = 44, right = width - 18, top = 16, bottom = height - 44;
    const x = t => left + (right - left) * (t - xmin) / (xmax - xmin);
    const y = p => bottom - (bottom - top) * (p - ymin) / (ymax - ymin);
    svg.setAttribute("viewBox", [0, 0, width, height].join(" "));
    svg.replaceChildren();
    function add(tag, attrs, text) {
      const node = document.createElementNS(svg.namespaceURI, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      if (text !== undefined) node.textContent = text;
      svg.appendChild(node);
      return node;
    }
    function line(x1, y1, x2, y2, stroke = "#e1e2df", extra = {}) {
      add("line", { x1, y1, x2, y2, stroke, ...extra });
    }
    function label(px, py, text, anchor = "middle", fill = "#545956", bold = false) {
      add("text", { x: px, y: py, fill, "text-anchor": anchor, "font-size": 12,
        "font-weight": bold ? 600 : 400 }, text);
    }
    function grid(ticks, format) {
      for (const t of ticks) {
        line(left, y(t), right, y(t));
        label(left - 8, y(t) + 4, format(t), "end");
      }
    }
    function axis(ticks, format, title) {
      for (const t of ticks) {
        line(x(t), bottom, x(t), bottom + 5, "#94968e");
        label(x(t), bottom + 21, format(t));
      }
      label((left + right) / 2, height - 2, title);
    }
    function curve(fn, stroke, fill = "none", dash = "none") {
      const pts = [];
      for (let i = 0; i <= 200; i++) {
        const t = xmin + (xmax - xmin) * i / 200;
        pts.push(x(t).toFixed(1) + "," + y(fn(t)).toFixed(1));
      }
      if (fill !== "none") {
        add("polygon", { points: [left + "," + bottom, ...pts, right + "," + bottom].join(" "), fill });
      }
      add("polyline", { points: pts.join(" "), stroke, fill: "none",
        "stroke-width": 2.2, "stroke-dasharray": dash });
    }
    function dot(cx, cy, fill, stroke = "#fff", r = 5) {
      add("circle", { cx, cy, fill, stroke, r, "stroke-width": 1.6 });
    }
    return { svg, width, left, right, top, bottom, x, y, grid, axis, add, line, label, dot, curve };
  }

  function response() {
    const k = Number($("units").querySelector('[aria-pressed="true"]').dataset.unit);
    const unit = t => precision((t - 130) * k + (k === 1 ? 130 : k === 20 ? 1500 : 0));
    const t = +$("theta").value, b = +$("difficulty").value, a = +$("slope").value;
    const score = v => logistic(a * (v - b));
    const relative = v => 4 * score(v) * (1 - score(v));
    const p = score(t);
    for (const [id, v] of [["theta", unit(t)], ["difficulty", unit(b)], ["slope", precision(a / k)]]) {
      document.querySelector('output[for="' + id + '"]').textContent = v;
      $(id).setAttribute("aria-valuetext", v);
    }
    put("p", pct(p));
    put("relative", pct(relative(t)));
    put("quiz", pct(0.25 + 0.75 * p));
    put("code-score", pct(p));
    put("rubric", (2 + 8 * p).toFixed(2) + " pts");

    const f = frame("response-plot", 246, 100, 200, 0, 1);
    f.grid([0, .25, .5, .75, 1], v => Math.round(100 * v) + "%");
    f.axis(f.width < 380 ? [100, 125, 150, 175, 200] : [100, 120, 140, 160, 180, 200], unit, "Model capability θ");
    f.curve(relative, blue, "#2d5f8211", "5 3");
    f.curve(score, rose);
    f.line(f.x(t), f.top, f.x(t), f.bottom, "#555", {"stroke-dasharray": "3 4"});
    f.dot(f.x(t), f.y(relative(t)), blue);
    f.dot(f.x(t), f.y(p), rose);
  }

  // Digitized plot geometry only. Source figure 2.1.1.A, p. 8 at 1440 px page width.
  // April 2024 is x=306, October 2026 x=1149. 120 and 200 AECI are y=760 and 390.
  // Keep coordinates instead of inventing precise dates, scores or error bars.
  const releases = [
    ["Claude 3 Opus", 277, 741], ["Claude 3.5 Sonnet", 377, 714],
    ["Claude 3.5 Sonnet (new)", 484, 702], ["Claude 3.7 Sonnet", 606, 666],
    ["Claude Opus 4", 687, 651], ["Claude Sonnet 4.5", 804, 634],
    ["Claude Opus 4.5", 858, 615], ["Claude Opus 4.6", 918, 589],
    ["Mythos Preview (early)", 947, 558], ["Mythos Preview", 980, 542],
    ["Claude Mythos 5", 1036, 532], ["Model 2 (early)", 1072, 522],
    ["Claude Opus 5", 1079, 526, true], ["Model 2", 1098, 505],
    ["Claude Mythos 5.1", 1106, 511, true], ["Claude Opus 5.5", 1128, 497],
    ["Claude Mythos 5.2", 1140, 488], ["Model 4", 1144, 477],
    ["Model 5", 1167, 485, true], ["Model 6", 1182, 469], ["Model 7", 1186, 450]
  ].map(([name, px, py, excluded = false]) => ({
    name, month: 3 + (px - 306) * 30 / 843, score: 120 + (760 - py) * 80 / 370, excluded
  }));
  let selected = releases.length - 1;
  function trend() {
    const f = frame("trend-plot", 325, 1, 36, 115, 195);
    const narrow = f.width < 500;
    f.grid([120, 140, 160, 180], String);
    f.axis(narrow ? [3, 15, 27] : [3, 9, 15, 21, 27, 33],
      m => (m % 12 === 3 ? "Apr " : "Oct ") + (24 + Math.floor(m / 12)), "Internal release date");
    f.label(f.left, 17, "AECI", "start", blue, true);
    const cut = 21.2, level = 148.7;
    const fitted = m => level + (m - cut) * (m < cut ? 15 : 32.6) / 12;
    f.line(f.x(cut), f.top, f.x(cut), f.bottom, "#b5b3ad", { "stroke-dasharray": "3 4" });
    for (const [first, last] of [[1, cut], [cut, 36]]) {
      f.line(f.x(first), f.y(fitted(first)), f.x(last), f.y(fitted(last)), rose, { "stroke-width": 2.4 });
    }
    f.label(f.x(cut) - 6, f.y(190), "Oct 2025", "end");
    f.label(f.x(9), f.y(149), "15.0 / yr", "middle", rose, true);
    f.label(f.x(cut) + 6, f.y(180) - 7, "32.6 / yr", "start", rose, true);
    const draw = (r, size) => f.dot(f.x(r.month), f.y(r.score), r.excluded ? "#fff" : blue, r.excluded ? blue : "#fff", size);
    for (const r of releases) draw(r, narrow ? 3.6 : 5);
    const active = releases[selected];
    f.dot(f.x(active.month), f.y(active.score), "none", rose, 9);
    draw(active, 5);
    const year = 2024 + Math.floor((active.month + .05) / 12);
    put("release-info", active.name + " · " + year + " · ≈ " + Math.round(active.score) + " AECI · " +
      (active.excluded ? "Excluded" : "Frontier"));
    const inspect = event => {
      const box = f.svg.getBoundingClientRect();
      const distance = r => Math.hypot(f.x(r.month) - (event.clientX - box.left) * f.width / box.width,
        f.y(r.score) - (event.clientY - box.top) * 325 / box.height);
      const near = releases.reduce((best, r) => distance(r) < distance(best) ? r : best);
      if (distance(near) < 26 && near !== active) { selected = releases.indexOf(near); trend(); }
    };
    f.svg.onclick = inspect;
    f.svg.onpointermove = event => { if (event.pointerType === "mouse") inspect(event); };
  }

  // Use the inverse curve to read off horizontal distances. All midpoints have unit slope.
  const links = [
    { fn: z => Math.exp(-Math.exp(-z)), inv: p => -Math.log(-Math.log(p)), scale: 2 / Math.LN2 },
    { fn: logistic, inv: p => Math.log(p / (1 - p)), scale: 4 },
    { fn: z => -Math.expm1(-Math.exp(z)), inv: p => Math.log(-Math.log1p(-p)), scale: 2 / Math.LN2 }
  ];
  function tails(event) {
    const low = $("low"), high = $("high");
    if (+high.value - +low.value < 3) {
      if (event && event.target === high) low.value = +high.value - 3;
      else high.value = +low.value + 3;
    }
    for (const slider of [low, high]) {
      const text = slider.value + "%";
      document.querySelector('output[for="' + slider.id + '"]').textContent = text;
      slider.setAttribute("aria-valuetext", text);
    }
    const lo = low.value / 100, hi = high.value / 100;
    put("later", low.value + " → " + high.value + "%");
    const f = frame("tails-plot", 252, -.9, 1.55, 0, 1);
    for (const [a, b, fill] of [[.2, .5, "#eef3f7"], [lo, hi, "#fbe8ed"]]) {
      f.add("rect", { x: f.left, y: f.y(b), width: f.right - f.left, height: f.y(a) - f.y(b), fill });
    }
    f.grid([0, .2, .5, .8, 1], p => Math.round(100 * p) + "%");
    f.axis([-.5, 0, .5, 1, 1.5], String, "Capability relative to midpoint");
    const rows = $("tails").querySelectorAll("tbody tr");
    links.forEach(({ fn, inv, scale }, index) => {
      const x = p => (inv(p) - inv(.5)) / scale;
      f.curve(v => fn(v * scale + inv(.5)), colors[index], "none", ["none", "7 3", "3 3"][index]);
      for (const p of [.2, lo, hi]) f.dot(f.x(x(p)), f.y(p), colors[index], "#fff", 3.8);
      const early = x(.5) - x(.2), late = x(hi) - x(lo);
      const data = [early.toFixed(3), late.toFixed(3), (late / early).toFixed(2) + "×"];
      data.forEach((d, j) => { rows[index].cells[j + 1].textContent = d; });
    });
    f.dot(f.x(0), f.y(.5), "#302f2b");
  }

  const base = [
    [62, 34, 14, null, null, null],
    [84, 56, 28, null, 8, null],
    [95, 78, 50, 34, 18, 6],
    [null, 91, 74, 56, 37, 14],
    [null, null, 98, 96, 92, 78]
  ];
  const weak = [
    [62, 34, null, null, null, null],
    [84, 56, null, null, null, null],
    [95, 78, 50, null, null, null],
    [null, null, 74, 56, 37, 14],
    [null, null, null, 96, 92, 78]
  ];
  const presets = {
    base, weak,
    lows: base.map((r, i) => r.map((v, j) => j === 3 && i < 2 ? i + 1 : v)),
    split: weak.map((r, i) => r.map((v, j) => i === 2 && j === 2 ? null : v))
  };
  const m = 5, n = 6, dim = m + 2 * n;
  const zeros = () => Array(dim).fill(0);

  // Rank of the observed-cell Jacobian, ignoring the two affine degrees of freedom.
  function rank(rows) {
    let pivot = 0;
    for (let k = 0; k < dim && pivot < rows.length; k++) {
      let best = pivot;
      for (let r = pivot + 1; r < rows.length; r++) {
        if (Math.abs(rows[r][k]) > Math.abs(rows[best][k])) best = r;
      }
      if (Math.abs(rows[best][k]) < 1e-8) continue;
      [rows[pivot], rows[best]] = [rows[best], rows[pivot]];
      for (let r = pivot + 1; r < rows.length; r++) {
        const factor = rows[r][k] / rows[pivot][k];
        for (let c = k; c < dim; c++) rows[r][c] -= factor * rows[pivot][c];
      }
      pivot++;
    }
    return pivot;
  }

  function solve(obs) {
    const adjacent = Array.from({ length: m + n }, () => []);
    for (const [i, j] of obs) {
      adjacent[i].push(m + j);
      adjacent[m + j].push(i);
    }
    const empty = adjacent.findIndex(list => !list.length);
    if (empty !== -1) {
      const name = empty < m ? "Model M" + (empty + 1) : "Benchmark " + "ABCDEF"[empty - m];
      return { error: name + " has no scores. Restore observations to place it on the scale." };
    }
    const seen = new Set([0]);
    for (const node of seen) for (const next of adjacent[node]) seen.add(next);
    if (seen.size !== adjacent.length) {
      return { error: "Disconnected groups. The early and late scores cannot share a scale without overlapping tests." };
    }
    if (obs.length < dim - 2) {
      return { error: "The table is connected but has only " + obs.length + " observations for 15 free parameters. Add more shared results to estimate the slopes." };
    }

    // Raw-scale L2 penalties on abilities, difficulties and centered log slopes.
    const x = [-1, -.5, 0, .5, 1.5, -.8, -.3, .2, .6, 1, 1.6, ...Array(n).fill(.4)];
    const mean = zeros(), variance = zeros();
    const slope = j => Math.exp(x[m + n + j]);
    const predict = (i, j) => logistic(slope(j) * (x[i] - x[m + j]));
    for (let t = 1; t <= 900; t++) {
      const g = x.map((v, k) => k < m ? .0005 * v : k < m + n ? .00025 * v : .002 * (v - .4));
      for (const [i, j, y] of obs) {
        const p = predict(i, j);
        const e = 2 * (p - y) * p * (1 - p) * slope(j) / obs.length;
        g[i] += e;
        g[m + j] -= e;
        g[m + n + j] += e * (x[i] - x[m + j]);
      }
      const c1 = 1 - .9 ** t, c2 = 1 - .999 ** t;
      for (let k = 0; k < dim; k++) {
        mean[k] = .9 * mean[k] + .1 * g[k];
        variance[k] = .999 * variance[k] + .001 * g[k] ** 2;
        x[k] -= .04 * (mean[k] / c1) / (Math.sqrt(variance[k] / c2) + 1e-8);
      }
    }

    const gap = x[3] - x[1];
    if (!Number.isFinite(gap) || gap < .05) {
      return { error: "M4 must score clearly above M2 in the raw fit. Tied, nearly tied or reversed anchors cannot define a stable positive scale." };
    }
    const jacobian = obs.map(([i, j]) => {
      const row = zeros(), p = predict(i, j);
      row[i] = slope(j) * p * (1 - p);
      row[m + j] = -row[i];
      row[m + n + j] = row[i] * (x[i] - x[m + j]);
      return row;
    });
    if (rank(jacobian) < dim - 2) {
      return { error: "Too little independent overlap to identify the curves. Add results for more models on the sparse tests." };
    }
    const scaled = x.slice(0, m + n).map(v => 130 + 20 * (v - x[1]) / gap);
    const mse = obs.reduce((s, [i, j, y]) => s + (predict(i, j) - y) ** 2, 0) / obs.length;
    return { scaled, predict, rmse: Math.sqrt(mse) * 100 };
  }

  const matrix = $("matrix");
  let preset = "base";
  const note = {
    base: "Eight of 30 cells are blank. Compare M5 with the Early lows fit.",
    lows: "Only the two highlighted scores in column D have changed. M5 moves because all six curves are fitted together."
  };
  const signed = n => (n > 0 ? "+" : "") + n.toFixed(1);
  function updateFit() {
    const observations = [];
    let invalid = false, edited = false;
    inputs.forEach((input, index) => {
      const i = Math.floor(index / n), j = index % n;
      const raw = input.value.trim();
      const bad = raw !== "" && (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || +raw > 100);
      const value = raw === "" ? null : Number(raw);
      if (value !== null && !bad) observations.push([i, j, value / 100]);
      input.setAttribute("aria-invalid", String(bad));
      invalid = invalid || bad;
      edited = edited || value !== presets[preset][i][j];
      input.classList.toggle("changed", value !== base[i][j] && value !== null);
    });
    buttons("presets", edited ? null : $("presets").querySelector('[data-case="' + preset + '"]'));
    const fit = invalid ? { error: "Use a score from 0 to 100, or leave the cell empty." } : solve(observations);
    const ok = !fit.error;
    const early = ok ? fit.scaled[2] - fit.scaled[0] : 0;
    const late = ok ? fit.scaled[4] - fit.scaled[2] : 0;
    const ratioOK = early > .1 && late > 0;
    put("count", observations.length + " / 30");
    put("early", ok ? signed(early) : "—");
    put("late", ok ? signed(late) : "—");
    put("ratio", ratioOK ? (late / early).toFixed(2) + "×" : "—");
    put("rmse", ok ? fit.rmse.toFixed(2) + " pp" : "—");
    inputs.forEach((input, index) => {
      input.nextElementSibling.textContent = ok ?
        Math.round(fit.predict(Math.floor(index / n), index % n) * 100) + "%" : "—";
    });
    for (let i = 0; i < m; i++) {
      matrix.tBodies[0].rows[i].lastElementChild.textContent = ok ? fit.scaled[i].toFixed(1) : "—";
    }
    for (let j = 0; j < n; j++) {
      matrix.tFoot.rows[0].cells[j + 1].textContent = ok ? fit.scaled[m + j].toFixed(0) : "—";
    }
    $("fit-message").classList.toggle("warn", !ratioOK || !ok);
    put("fit-message", fit.error || (!ratioOK ? "The ratio is hidden when the early gain is negligible or either gain is nonpositive."
      : edited ? "Custom scores. Predictions and gains have been refitted to the observed cells." : note[preset]));
  }

  // Keep the inputs mounted while fitting so that tab order and selection survive edits.
  const tbody = matrix.tBodies[0];
  tbody.replaceChildren();
  for (let i = 0; i < m; i++) {
    const row = tbody.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = "M" + (i + 1);
    row.appendChild(th);
    for (let j = 0; j < n; j++) {
      const cell = row.insertCell();
      const input = document.createElement("input");
      input.placeholder = "–";
      input.inputMode = "decimal";
      input.setAttribute("aria-label", th.textContent + " on " + "ABCDEF"[j] + " (%)");
      input.autocomplete = "off";
      cell.append(input, document.createElement("small"));
    }
    row.insertCell();
  }
  const inputs = Array.from(tbody.querySelectorAll("input"));
  function loadPreset(name) {
    preset = name;
    const cells = presets[name].flat();
    inputs.forEach((input, i) => { input.value = cells[i] === null ? "" : cells[i]; });
    updateFit();
  }
  for (const btn of $("presets").querySelectorAll("[data-case]")) {
    btn.addEventListener("click", () => loadPreset(btn.dataset.case));
  }
  $("reset").addEventListener("click", () => loadPreset(preset));
  tbody.addEventListener("input", updateFit);
  loadPreset("base");

  for (const b of $("units").querySelectorAll("button")) {
    b.addEventListener("click", () => { buttons("units", b); response(); });
  }
  $("response").addEventListener("input", response);
  $("tails").addEventListener("input", tails);
  for (const [id, step] of [["previous", -1], ["next", 1]]) {
    $(id).addEventListener("click", () => {
      selected = (selected + step + releases.length) % releases.length;
      trend();
    });
  }
  document.body.classList.add("interactive");
  const render = () => { response(); trend(); tails(); };
  render();
  let previousWidth = $("trend").clientWidth;
  window.addEventListener("resize", () => {
    if (previousWidth === $("trend").clientWidth) return;
    previousWidth = $("trend").clientWidth;
    render();
  });
})();
