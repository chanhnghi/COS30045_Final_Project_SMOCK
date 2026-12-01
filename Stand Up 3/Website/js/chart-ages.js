// Section "ages": heatmap of age group (rows) by road user (columns), data/age_by_road_user.csv.
// One sequential scale from light yellow to soft red; a toggle switches admissions and days in hospital.
// GenAI: drafted with Claude (prompt: "accessible D3 heatmap with sequential colour scale and column highlight"); reviewed by the team.

let ageData = [];
let ageMetric = "bed_days_per_case"; // opens on days in hospital, to match the section title

const AGE_METRICS = {
  // Admissions are very skewed (44 to 42,381), so they use a square-root scale; days (1.6 to 15.8) use a linear one.
  hospitalisations: { words: "admissions", fmt: d => fmtInt(Math.round(d)), low: "Fewer admissions", high: "More admissions", scale: d3.scaleSequentialSqrt },
  bed_days_per_case: { words: "days in hospital per admission", fmt: d => fmtOne(d), low: "Fewer days", high: "More days", scale: d3.scaleSequential },
};
const USER_LINES = {
  "Car driver": ["Car", "driver"], "Car passenger": ["Car", "passenger"], "Motorcyclist": ["Motor-", "cyclist"],
  "Pedal cyclist": ["Pedal", "cyclist"], "Pedestrian": ["Pedes-", "trian"],
};

function initAges(data) {
  ageData = data;
  wireToggle("#ages .toggle", "metric", metric => {
    ageMetric = metric;
    drawAges();
    announce(`Showing ${AGE_METRICS[metric].words}.`);
  });
}

function drawAges() {
  const c = chartColors();
  const focus = selection.user;
  const m = AGE_METRICS[ageMetric];
  const cell = (age, user) => ageData.find(d => d.age_group === age && d.road_user === user);
  const cells = AGE_GROUPS.flatMap(a => ROAD_USERS.map(u => cell(a, u)));
  const highest = d3.greatest(cells, d => d[ageMetric]);
  const desc = `Heatmap of ${m.words} by age group (rows, 0–7 up to 75 and over) and road user (columns). The darkest cell is ${highest.road_user} aged ${ageLabel(highest.age_group)} at ${m.fmt(highest[ageMetric])}. ${focus ? `${focus} is highlighted.` : ""}`;
  const margin = { top: 52, right: 4, bottom: 70, left: 48 };
  const { svg, g, w, h } = makeSvg("#chart-ages", isNarrow() ? 458 : 498, margin, `Age group by road user: ${m.words}`, desc);

  const x = d3.scaleBand().domain(ROAD_USERS).range([0, w]).padding(0.04);
  const y = d3.scaleBand().domain(AGE_GROUPS).range([0, h]).padding(0.04);
  // Lab interpolation keeps equal steps looking equal (RGB goes muddy in the middle).
  const max = d3.max(cells, d => d[ageMetric]);
  const colour = m.scale(d3.interpolateLab(c.band, c.focus)).domain([0, max]);

  // Column labels (two lines so they fit a phone), row labels.
  g.selectAll(".col").data(ROAD_USERS).join("text")
    .attr("class", u => (u === focus ? "value-label value-label--strong value-label--focus" : "value-label"))
    .attr("text-anchor", "middle").attr("x", u => x(u) + x.bandwidth() / 2).attr("y", -30)
    .selectAll("tspan").data(u => USER_LINES[u]).join("tspan")
    .attr("x", function () { return this.parentNode.getAttribute("x"); })
    .attr("dy", (t, i) => (i ? "1.15em" : 0)).text(t => t);
  g.selectAll(".row").data(AGE_GROUPS).join("text")
    .attr("class", "value-label").attr("text-anchor", "end").attr("dy", "0.35em")
    .attr("x", -8).attr("y", a => y(a) + y.bandwidth() / 2).text(ageLabel);

  const marks = g.selectAll(".cell").data(cells).join("rect")
    .attr("x", d => x(d.road_user)).attr("y", d => y(d.age_group))
    .attr("width", x.bandwidth()).attr("height", y.bandwidth())
    .attr("rx", 3)
    .attr("fill", d => colour(d[ageMetric]))
    .attr("opacity", d => (focus && d.road_user !== focus ? 0.35 : 1));
  wireMarks(marks,
    d => `${d.road_user}, age ${ageLabel(d.age_group)}: ${fmtInt(d.hospitalisations)} admissions, ${fmtOne(d.bed_days_per_case)} days in hospital per admission`,
    d => `<strong>${d.road_user}, age ${ageLabel(d.age_group)}</strong><br>${fmtInt(d.hospitalisations)} admissions<br>${fmtOne(d.bed_days_per_case)} days in hospital per admission`,
    ROAD_USERS.length);

  g.selectAll(".cell-value").data(cells).join("text")
    .attr("class", "cell-value").attr("text-anchor", "middle").attr("dy", "0.35em")
    .attr("x", d => x(d.road_user) + x.bandwidth() / 2).attr("y", d => y(d.age_group) + y.bandwidth() / 2)
    .attr("fill", d => textOn(colour(d[ageMetric])))
    .attr("opacity", d => (focus && d.road_user !== focus ? 0.5 : 1))
    .text(d => m.fmt(d[ageMetric]));

  // Outline around the chosen column.
  if (focus) {
    g.append("rect").attr("fill", "none").attr("stroke", c.ink).attr("stroke-width", 2).attr("rx", 4)
      .attr("x", x(focus) - 2).attr("y", -2).attr("width", x.bandwidth() + 4).attr("height", h + 4)
      .attr("pointer-events", "none");
  }

  // Colour key with words at both ends (colour is never the only cue: the cells also show numbers).
  const kw = Math.min(w, 360); // wide enough that "Fewer admissions" and "More admissions" never touch
  // The key samples the same scale the cells use, at evenly spaced values, so a position on the key
  // always means the same number as the cell colour (true for the square-root scale too).
  const grad = svg.append("defs").append("linearGradient").attr("id", "age-gradient");
  d3.range(0, 1.001, 0.05).forEach(t => grad.append("stop").attr("offset", t).attr("stop-color", colour(t * max)));
  const key = g.append("g").attr("transform", `translate(0,${h + 14})`);
  key.append("rect").attr("width", kw).attr("height", 12).attr("fill", "url(#age-gradient)").attr("stroke", c.contextLine);
  // Numbers at both ends and the middle anchor the colours: lightest = 0, darkest = the largest cell.
  const ticks = [
    { x: 0, anchor: "start", value: 0, words: m.low },
    { x: kw / 2, anchor: "middle", value: max / 2 },
    { x: kw, anchor: "end", value: max, words: m.high },
  ];
  ticks.forEach(t => {
    key.append("line").attr("x1", t.x).attr("x2", t.x).attr("y1", 12).attr("y2", 17).attr("stroke", c.text);
    key.append("text").attr("class", "value-label value-label--strong").attr("x", t.x).attr("text-anchor", t.anchor)
      .attr("y", 30).text(t.value === 0 ? "0" : m.fmt(t.value));
    if (t.words) key.append("text").attr("class", "annotation").attr("x", t.x).attr("text-anchor", t.anchor)
      .attr("y", 48).text(t.words);
  });

  fillTable("#table-ages", ["Age group", "Road user", "Admissions", "Days in hospital per admission"],
    cells.map(d => [ageLabel(d.age_group), d.road_user, fmtInt(d.hospitalisations), fmtOne(d.bed_days_per_case)]));
}
