// Section "severity": how badly each road user group is hurt (data/severity_by_road_user.csv).
// A toggle switches between days in hospital, deaths per 1,000, and share of cases vs share of deaths.
// Pedestrians are always red; the group chosen in the global selector gets a yellow bar with a dark outline.
// GenAI: drafted with Claude (prompt: "accessible D3 horizontal bars with a metric toggle linked to a selector"); reviewed by the team.

let severityData = [];
let severityMetric = "bed_days_per_case";

const SEVERITY_LABELS = {
  bed_days_per_case: "days in hospital per admission",
  deaths_per_1000: "deaths in hospital per 1,000 admissions",
};

function initSeverity(data) {
  severityData = data;
  wireToggle("#severity .toggle", "metric", metric => {
    severityMetric = metric;
    drawSeverity();
    announce(`Showing ${metric === "share" ? "share of admissions and deaths" : SEVERITY_LABELS[metric]}.`);
  });
}

function drawSeverity() {
  fillTable("#table-severity",
    ["Road user", "Admissions", "Days in hospital per admission", "Deaths per 1,000", "Share of admissions", "Share of deaths in hospital"],
    severityData.map(d => [d.road_user, fmtInt(d.hospitalisations), fmtOne(d.bed_days_per_case), fmtOne(d.deaths_per_1000), `${fmtOne(d.share_of_cases_pct)}%`, `${fmtOne(d.share_of_deaths_pct)}%`]));
  if (severityMetric === "share") drawShareBars();
  else drawSingleMetric(severityMetric);
}

// Bar colours: pedestrians red; the chosen group yellow with an outline; the rest grey.
function severityStyle(c, user) {
  if (user === "Pedestrian") return { fill: c.focus, stroke: null };
  if (user === selection.user) return { fill: c.accent, stroke: c.ink };
  return { fill: c.context, stroke: c.contextLine };
}

function labelClass(user) {
  return user === "Pedestrian" || user === selection.user ? "value-label value-label--strong" : "value-label";
}

function drawSingleMetric(metric) {
  const c = chartColors();
  const rows = [...severityData].sort((a, b) => b[metric] - a[metric]);
  const ped = severityData.find(d => d.road_user === "Pedestrian");
  const desc = `Bar chart of ${SEVERITY_LABELS[metric]} for five road user groups, highest first: ${rows.map(d => `${d.road_user} ${fmtOne(d[metric])}`).join(", ")}. Pedestrians are highlighted${ped === rows[0] ? " and are highest" : ""}.`;
  const margin = { top: 8, right: 56, bottom: 36, left: narrowLeft() };
  const { g, w, h } = makeSvg("#chart-severity", 340, margin, `Road user groups by ${SEVERITY_LABELS[metric]}`, desc);

  const y = d3.scaleBand().domain(rows.map(d => d.road_user)).range([0, h]).padding(0.28);
  const x = d3.scaleLinear().domain([0, d3.max(rows, d => d[metric])]).nice().range([0, w]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`).call(d3.axisBottom(x).ticks(5).tickSizeOuter(0));
  valueAxis(g, d3.axisLeft(y).tickSize(0).tickPadding(10));
  g.selectAll(".axis text").attr("class", function () { return labelClass(d3.select(this).text()); });

  const bars = g.selectAll("rect").data(rows).join("rect")
    .attr("y", d => y(d.road_user)).attr("height", y.bandwidth()).attr("x", 0)
    .attr("width", d => x(d[metric]))
    .attr("fill", d => severityStyle(c, d.road_user).fill)
    .attr("stroke", d => severityStyle(c, d.road_user).stroke)
    .attr("stroke-width", d => (d.road_user === selection.user ? 2 : 1));
  wireMarks(bars,
    d => `${d.road_user}: ${fmtOne(d[metric])} ${SEVERITY_LABELS[metric]}`,
    d => `<strong>${d.road_user}</strong><br>${fmtOne(d[metric])} ${SEVERITY_LABELS[metric]}<br>${fmtInt(d.hospitalisations)} admissions, 2011–2021`);

  g.selectAll(".bar-value").data(rows).join("text")
    .attr("class", d => labelClass(d.road_user))
    .attr("x", d => x(d[metric]) + 8).attr("y", d => y(d.road_user) + y.bandwidth() / 2).attr("dy", "0.35em")
    .text(d => fmtOne(d[metric]));
}

function drawShareBars() {
  const c = chartColors();
  const rows = [...severityData].sort((a, b) => b.share_of_deaths_pct - a.share_of_deaths_pct);
  const ped = severityData.find(d => d.road_user === "Pedestrian");
  const desc = `Grouped bar chart comparing each group's share of admissions with its share of deaths in hospital. ${rows.map(d => `${d.road_user}: ${fmtOne(d.share_of_cases_pct)}% of admissions, ${fmtOne(d.share_of_deaths_pct)}% of deaths`).join("; ")}. Pedestrians are ${fmtOne(ped.share_of_cases_pct)}% of admissions but ${fmtOne(ped.share_of_deaths_pct)}% of deaths.`;
  const margin = { top: isNarrow() ? 58 : 40, right: 56, bottom: 36, left: narrowLeft() };
  const { g, w, h } = makeSvg("#chart-severity", 400, margin, "Share of admissions compared with share of deaths in hospital", desc);
  const measures = [
    { key: "share_of_cases_pct", label: "Share of admissions", words: "of all admissions" },
    { key: "share_of_deaths_pct", label: "Share of deaths in hospital", words: "of all deaths in hospital" },
  ];

  const y0 = d3.scaleBand().domain(rows.map(d => d.road_user)).range([0, h]).padding(0.22);
  const y1 = d3.scaleBand().domain(measures.map(m => m.key)).range([0, y0.bandwidth()]).padding(0.1);
  const x = d3.scaleLinear().domain([0, 40]).range([0, w]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).ticks(4).tickSizeOuter(0).tickFormat(d => `${d}%`));
  valueAxis(g, d3.axisLeft(y0).tickSize(0).tickPadding(10));
  g.selectAll(".axis text").attr("class", function () { return labelClass(d3.select(this).text()); });

  // Text key: light bar = admissions, dark bar = deaths.
  const key = g.append("g").attr("transform", "translate(0,-32)");
  [[c.context, c.contextLine, measures[0].label], [c.neutral, c.neutral, measures[1].label]].forEach(([fill, stroke, text], i) => {
    const item = key.append("g").attr("transform", `translate(${i * (isNarrow() ? 0 : 170)},${i && isNarrow() ? 18 : 0})`);
    item.append("rect").attr("width", 14).attr("height", 14).attr("fill", fill).attr("stroke", stroke);
    item.append("text").attr("class", "annotation").attr("x", 20).attr("y", 12).text(text);
  });

  const cells = rows.flatMap(d => measures.map(m => ({ d, m })));
  const fillOf = ({ d, m }) => (m.key === "share_of_cases_pct" ? { fill: c.context, stroke: c.contextLine }
    : d.road_user === "Pedestrian" ? { fill: c.focus, stroke: null }
    : d.road_user === selection.user ? { fill: c.accent, stroke: c.ink } : { fill: c.neutral, stroke: null });
  const bars = g.selectAll(".cell").data(cells).join("rect")
    .attr("y", ({ d, m }) => y0(d.road_user) + y1(m.key)).attr("height", y1.bandwidth()).attr("x", 0)
    .attr("width", ({ d, m }) => x(d[m.key]))
    .attr("fill", t => fillOf(t).fill).attr("stroke", t => fillOf(t).stroke);
  wireMarks(bars,
    ({ d, m }) => `${d.road_user}: ${fmtOne(d[m.key])}% ${m.words}`,
    ({ d, m }) => `<strong>${d.road_user}</strong><br>${fmtOne(d[m.key])}% ${m.words}`);

  g.selectAll(".bar-value").data(cells).join("text")
    .attr("class", ({ d }) => labelClass(d.road_user))
    .attr("x", ({ d, m }) => x(d[m.key]) + 8).attr("y", ({ d, m }) => y0(d.road_user) + y1(m.key) + y1.bandwidth() / 2).attr("dy", "0.35em")
    .text(({ d, m }) => `${fmtOne(d[m.key])}%`);
}

const narrowLeft = () => (isNarrow() ? 96 : 116);
