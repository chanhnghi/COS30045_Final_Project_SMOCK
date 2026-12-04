// Shared constants, colours and accessibility helpers used by every chart.
// GenAI: drafted with Claude (prompt: "shared constants and accessible chart helpers for a D3 v7 story page"); reviewed by the team.

const MAX_WIDTH = 1280;
const MIN_WIDTH = 320;
const ROAD_USERS = ["Car driver", "Car passenger", "Motorcyclist", "Pedal cyclist", "Pedestrian"];
const AREAS = ["Major Cities", "Regional", "Remote"];
const AGE_GROUPS = ["0-7", "8-16", "17-25", "26-39", "40-64", "65-74", "75+"];

const fmtInt = d3.format(",");
const fmtOne = d3.format(".1f");
const fmtYear = d3.format("d");
const ageLabel = a => a.replace("-", "–");

const isNarrow = () => window.innerWidth < 560;
// 1 at the default text size, 1.15 or 1.3 when the reader enlarges text (js/a11y.js): chart margins sized for labels multiply by it.
const textScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
// Width of a bold chart label in px, so a margin can fit the longest row label at any text size.
const labelCtx = document.createElement("canvas").getContext("2d");
function labelWidth(text, px) {
  labelCtx.font = `600 ${px}px "Work Sans", system-ui, sans-serif`;
  return labelCtx.measureText(text).width;
}
// Chart text size in px right now: resolves --chart-font on a throwaway element.
function chartFontPx() {
  const probe = document.body.appendChild(document.createElement("span"));
  probe.style.fontSize = "var(--chart-font)";
  const px = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return px;
}
// Motion only when the system allows it and the reader has not ticked "Reduce motion" (js/a11y.js).
const motionOK = () => !document.documentElement.classList.contains("a11y-still") && window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

// Colours live in CSS variables so the stylesheet is the single source.
function chartColors() {
  const style = getComputedStyle(document.documentElement);
  const read = name => style.getPropertyValue(name).trim();
  return {
    focus: read("--red"), context: read("--grey"), contextLine: read("--grey-line"),
    neutral: read("--grey-dark"), greyDeep: read("--grey-deep"), greyPale: read("--grey-pale"), accent: read("--yellow"), band: read("--yellow-band"),
    ink: read("--ink"), text: read("--muted"), slate: read("--slate"), sage: read("--sage"),
  };
}

// Picks black or white text for a filled cell, whichever has more contrast.
function textOn(color) {
  const lum = c => {
    const { r, g, b } = d3.rgb(c);
    const f = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const L = lum(color);
  return 1.05 / (L + 0.05) >= (L + 0.05) / (lum("#1f1f1d") + 0.05) ? "#ffffff" : "#1f1f1d";
}

// Selected road user: one shared state for the chooser, nav chip, story charts and dashboard. null = everyone.
// Remembered per viewer in localStorage (every access in try/catch: the page works without it).
const PLURAL = { "Car driver": "car drivers", "Car passenger": "car passengers", "Motorcyclist": "motorcyclists", "Pedal cyclist": "pedal cyclists", "Pedestrian": "people on foot" };
const selection = { user: null, listeners: [] };
try { const saved = localStorage.getItem("smock-user"); if (ROAD_USERS.includes(saved)) selection.user = saved; } catch (e) { /* no storage: fine */ }
const onUserChange = fn => selection.listeners.push(fn);
function syncChooser() {
  d3.selectAll(".chooser button[data-user]").attr("aria-pressed", function () { return String(this.dataset.user === selection.user); });
  d3.selectAll(".chooser .chooser__all").attr("aria-pressed", String(selection.user === null));
  d3.selectAll(".chip-menu button").attr("aria-pressed", function () { return String((this.dataset.user || null) === selection.user); });
  d3.select("#chip-text").html(selection.user ? `<span class="chip__you">You: </span>${selection.user} · Change` : "Choose how you travel");
}
function setUser(user) {
  selection.user = user;
  try { user ? localStorage.setItem("smock-user", user) : localStorage.removeItem("smock-user"); } catch (e) { /* ignore */ }
  syncChooser();
  announce(user ? `Showing ${user} in all charts.` : "Showing everyone.");
  selection.listeners.forEach(fn => fn());
}

// Clears the container and draws an SVG at the container's real width, so text keeps its size.
// The title and desc are generated from the data by each chart (role="group" + aria-labelledby; each focusable mark is its own role="img").
function makeSvg(selector, height, margin, title, desc) {
  const box = d3.select(selector);
  box.selectAll("svg").remove();
  // Before the layout settles a container can report a tiny width; never draw narrower than a phone column.
  const width = Math.min(Math.max(box.node().clientWidth || MAX_WIDTH, MIN_WIDTH), MAX_WIDTH);
  const id = selector.slice(1);
  const svg = box.append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", width)
    .attr("height", height)
    .attr("role", "group")
    .attr("aria-labelledby", `${id}-title ${id}-desc`);
  svg.append("title").attr("id", `${id}-title`).text(title);
  svg.append("desc").attr("id", `${id}-desc`).text(desc);
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  return { svg, g, w: width - margin.left - margin.right, h: height - margin.top - margin.bottom };
}

// "Show the data": fills <div id="table-..."> with a real table.
function fillTable(selector, headers, rows) {
  const box = d3.select(selector);
  box.selectAll("table").remove();
  const table = box.append("table");
  // Number columns (judged on the first row) align right so digits line up; years and labels stay left.
  const isNum = v => /^[\d,.%+-]+$/.test(v) && !/^(19|20)\d\d$/.test(v);
  const numCol = (rows[0] || []).map(v => isNum(String(v)));
  table.append("thead").append("tr").selectAll("th").data(headers).join("th").attr("scope", "col")
    .classed("num", (d, i) => numCol[i]).text(d => d);
  table.append("tbody").selectAll("tr").data(rows).join("tr")
    .selectAll("td").data(d => d).join("td").classed("num", (d, i) => numCol[i]).text(d => d);
}

// Screen readers hear the focused value through one polite live region.
function announce(text) {
  d3.select("#announcer").text("").text(text);
}

// Makes marks keyboard-friendly: Tab to focus, tooltip on focus/blur, arrow keys move between marks.
// `step` is how far the up/down arrows jump (a heatmap row).
function wireMarks(marks, label, tipHtml, step = 1) {
  const nodes = marks.nodes();
  marks.attr("tabindex", 0)
    .attr("role", "img")
    .attr("aria-label", label)
    .on("mouseenter focus", (event, d) => {
      showTooltip(event, tipHtml(d));
      if (event.type === "focus") announce(label(d));
    })
    .on("mouseleave blur", hideTooltip)
    .on("keydown", (event, d) => {
      const move = { ArrowRight: 1, ArrowDown: step, ArrowLeft: -1, ArrowUp: -step }[event.key];
      if (!move) return;
      event.preventDefault();
      const next = nodes[nodes.indexOf(event.currentTarget) + move];
      if (next) next.focus();
    });
}

// Year axis: every year on wide screens, every second year on phones.
function yearAxis(x, years) {
  const ticks = isNarrow() ? years.filter((_, i) => i % 2 === 0) : years;
  return d3.axisBottom(x).tickValues(ticks).tickFormat(fmtYear).tickSizeOuter(0);
}

// Left axis with its line, so the frame matches the year axis. Number scales get short tick marks;
// category scales (bar labels) keep just the line the bars start from.
function valueAxis(g, axis) {
  if (!axis.scale().bandwidth) axis.tickSize(6).tickPadding(6);
  g.append("g").attr("class", "axis").call(axis.tickSizeOuter(0));
}

// Line draws in once when it first scrolls into view. Skipped entirely with reduced motion.
const drawnLines = new Set();
function drawIn(path, key) {
  if (!motionOK() || drawnLines.has(key)) return;
  path.each(function () {
    const length = this.getTotalLength();
    d3.select(this).attr("stroke-dasharray", length).attr("stroke-dashoffset", length);
  });
  const run = () => {
    drawnLines.add(key);
    path.transition().duration(1600).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0)
      .on("end", () => path.attr("stroke-dasharray", null));
  };
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) { obs.disconnect(); run(); }
  }, { threshold: 0.2 }).observe(path.node().ownerSVGElement);
  // A printout must show the whole line even if it was never scrolled to.
  window.addEventListener("beforeprint", () => path.interrupt().attr("stroke-dashoffset", 0).attr("stroke-dasharray", null), { once: true });
}

// Spreads end labels apart so they never overlap (minimum gap in px).
function spreadLabels(items, gap) {
  const sorted = [...items].sort((a, b) => a.y - b.y);
  sorted.forEach((d, i) => { if (i && d.y - sorted[i - 1].y < gap) d.y = sorted[i - 1].y + gap; });
  return items;
}

// Chart height that fills the screen below the nav, minus title, "Show the data" and padding (min 420, max 720).
const chartHeight = () => (isNarrow() ? 380 : Math.min(720, Math.max(420, window.innerHeight - 52 - 170)));
