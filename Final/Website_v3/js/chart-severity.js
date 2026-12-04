// Block 4 "Complication 2": paired horizontal bars per road user, share of admissions (light) vs share of deaths in hospital
// (dark; red for pedestrians), from data/severity_by_road_user.csv. Big callouts use the same file and data/age_by_road_user.csv.
// GenAI: drafted with Claude (prompt: "accessible D3 paired horizontal bars, one chart, no toggle"); reviewed by the team.

function drawSeverity(severity, ages) {
  const c = chartColors();
  // Pedestrians are the story of this section, so they stay red whatever the reader chose;
  // the reader's own group only gets a bold label, so the two highlights do not compete.
  const RED = "Pedestrian";
  const focus = selection.user || RED;
  const labelClass = name => (name === RED ? "value-label value-label--strong value-label--focus" : name === focus ? "value-label value-label--strong" : "value-label");
  const rows = [...severity].sort((a, b) => b.share_of_deaths_pct - a.share_of_deaths_pct);
  const ped = severity.find(d => d.road_user === "Pedestrian");
  const cyc = severity.find(d => d.road_user === "Pedal cyclist");
  const oldPed = ages.find(d => d.road_user === "Pedestrian" && d.age_group === "75+");

  // Callouts and text numbers.
  d3.select("#sev-days").text(fmtOne(ped.bed_days_per_case));
  d3.select("#sev-cyc").text(fmtOne(cyc.bed_days_per_case));
  d3.select("#sev-cases").text(`${Math.round(ped.share_of_cases_pct)}%`);
  d3.select("#sev-deaths").text(`${Math.round(ped.share_of_deaths_pct)}%`);

  const measures = [
    { key: "share_of_cases_pct", label: "Share of admissions", words: "of all admissions" },
    { key: "share_of_deaths_pct", label: "Share of deaths in hospital", words: "of all deaths in hospital" },
  ];
  const desc = `Paired bar chart comparing each group's share of admissions with its share of deaths in hospital. ${rows.map(d => `${d.road_user}: ${fmtOne(d.share_of_cases_pct)}% of admissions, ${fmtOne(d.share_of_deaths_pct)}% of deaths`).join("; ")}. Pedestrians are ${fmtOne(ped.share_of_cases_pct)}% of admissions but ${fmtOne(ped.share_of_deaths_pct)}% of deaths in hospital.`;
  const s = textScale(); // label space grows with the reader's text size setting
  const rowLabelW = d3.max(rows, d => labelWidth(d.road_user, chartFontPx())) + 16;
  const margin = { top: 44 * s, right: 56 * s, bottom: 36 * s, left: Math.max(isNarrow() ? 96 : 116, rowLabelW) };
  const { g, w, h } = makeSvg("#chart-severity", chartHeight(), margin, "Share of admissions compared with share of deaths in hospital, by road user", desc);

  const y0 = d3.scaleBand().domain(rows.map(d => d.road_user)).range([0, h]).padding(0.22);
  const y1 = d3.scaleBand().domain(measures.map(m => m.key)).range([0, y0.bandwidth()]).padding(0.1);
  const x = d3.scaleLinear().domain([0, 40]).range([0, w]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).ticks(4).tickSizeOuter(0).tickFormat(d => `${d}%`));
  valueAxis(g, d3.axisLeft(y0).tickSize(0).tickPadding(10));
  g.selectAll(".axis text").attr("class", function () {
    return labelClass(d3.select(this).text());
  });

  const key = g.append("g").attr("transform", "translate(0,-36)");
  [[c.context, c.contextLine, measures[0].label], [c.neutral, c.neutral, measures[1].label]].forEach(([fill, stroke, text], i) => {
    const item = key.append("g").attr("transform", `translate(${i * (isNarrow() ? 0 : 190)},${i && isNarrow() ? 18 : 0})`);
    item.append("rect").attr("width", 14).attr("height", 14).attr("fill", fill).attr("stroke", stroke);
    item.append("text").attr("class", "annotation").attr("x", 20).attr("y", 12).text(text);
  });

  const cells = rows.flatMap(d => measures.map(m => ({ d, m })));
  const light = d3.interpolateRgb(c.focus, "#ffffff")(0.55);
  const style = ({ d, m }) => {
    const on = d.road_user === RED, cases = m.key === "share_of_cases_pct";
    return on ? { fill: cases ? light : c.focus, stroke: c.focus } : cases ? { fill: c.context, stroke: c.contextLine } : { fill: c.neutral, stroke: c.neutral };
  };
  const bars = g.selectAll(".cell").data(cells).join("rect")
    .attr("y", ({ d, m }) => y0(d.road_user) + y1(m.key)).attr("height", y1.bandwidth()).attr("x", 0)
    .attr("width", ({ d, m }) => x(d[m.key]))
    .attr("fill", t => style(t).fill).attr("stroke", t => style(t).stroke);
  wireMarks(bars,
    ({ d, m }) => `${d.road_user}: ${fmtOne(d[m.key])}% ${m.words}`,
    ({ d, m }) => `<strong>${d.road_user}</strong><br>${fmtOne(d[m.key])}% ${m.words}`);

  g.selectAll(".bar-value").data(cells).join("text")
    .attr("class", ({ d }) => labelClass(d.road_user))
    .attr("x", ({ d, m }) => x(d[m.key]) + 8).attr("y", ({ d, m }) => y0(d.road_user) + y1(m.key) + y1.bandwidth() / 2).attr("dy", "0.35em")
    .text(({ d, m }) => `${fmtOne(d[m.key])}%`);

  const foryou = d3.select("#foryou-severity");
  if (!selection.user) foryou.text("");
  else {
    const m = severity.find(d => d.road_user === focus);
    const avg = d3.sum(severity, d => d.hospitalisations * d.bed_days_per_case) / d3.sum(severity, d => d.hospitalisations);
    const old = focus === "Pedestrian" ? ` At 75 and over: ${fmtOne(oldPed.bed_days_per_case)} days.` : "";
    foryou.html(`<strong>For you:</strong> ${cap(PLURAL[focus])} are ${Math.round(m.share_of_cases_pct)}% of admissions but ${Math.round(m.share_of_deaths_pct)}% of deaths in hospital, and stay ${fmtOne(m.bed_days_per_case)} days per admission (all groups: ${fmtOne(avg)}).${old}`);
  }

  fillTable("#table-severity",
    ["Road user", "Admissions", "Days in hospital per admission", "Deaths per 1,000", "Share of admissions", "Share of deaths in hospital"],
    severity.map(d => [d.road_user, fmtInt(d.hospitalisations), fmtOne(d.bed_days_per_case), fmtOne(d.deaths_per_1000), `${fmtOne(d.share_of_cases_pct)}%`, `${fmtOne(d.share_of_deaths_pct)}%`]));
}
