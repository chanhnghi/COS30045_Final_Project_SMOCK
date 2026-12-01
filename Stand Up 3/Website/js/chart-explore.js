// Section "explore": filter by road user, age group and remoteness area (data/explore.csv).
// Shows admissions per year for the chosen filters plus three summary numbers.
// GenAI: drafted with Claude (prompt: "D3 explore panel with dropdown filters, reset, line chart and summary numbers"); reviewed by the team.

let exploreData = [];
const exploreFilter = { road_user: "", age_group: "", area: "" };

function initExplore(data) {
  exploreData = data;
  const fill = (id, key, values, label) => {
    d3.select(id).selectAll("option").data(["", ...values]).join("option")
      .attr("value", d => d).text(d => d || "All " + label);
    d3.select(id).on("change", function () { exploreFilter[key] = this.value; drawExplore(); announceExplore(); });
  };
  fill("#f-user", "road_user", ROAD_USERS, "road users");
  fill("#f-age", "age_group", AGE_GROUPS, "ages");
  d3.selectAll("#f-age option").text(d => (d ? "Age " + ageLabel(d) : "All ages"));
  fill("#f-area", "area", AREAS, "areas");
  d3.select("#f-reset").on("click", () => {
    Object.keys(exploreFilter).forEach(k => (exploreFilter[k] = ""));
    d3.selectAll(".filters select").property("value", "");
    drawExplore();
    announce("Filters reset. Showing all groups.");
  });
}

function exploreSummary(rows) {
  const n = d3.sum(rows, d => d.hospitalisations);
  const cases = d3.sum(rows, d => d.count_of_cases);
  return {
    n,
    days: n ? (d3.sum(rows, d => d.bed_days) - d3.sum(rows, d => d.died_bed_days)) / n : 0,
    deaths: cases ? (d3.sum(rows, d => d.died_cases) / cases) * 1000 : 0,
  };
}

const exploreRows = () => exploreData.filter(d => Object.entries(exploreFilter).every(([k, v]) => !v || d[k] === v));

function exploreName() {
  const parts = [exploreFilter.road_user || "all road users", exploreFilter.age_group ? `age ${ageLabel(exploreFilter.age_group)}` : "all ages", exploreFilter.area ? exploreFilter.area : "all areas"];
  return parts.join(", ");
}

function announceExplore() {
  const s = exploreSummary(exploreRows());
  announce(`${exploreName()}: ${fmtInt(s.n)} admissions, ${fmtOne(s.days)} days in hospital per admission, ${fmtOne(s.deaths)} deaths per 1,000.`);
}

function drawExplore() {
  const c = chartColors();
  const rows = exploreRows();
  const s = exploreSummary(rows);
  d3.select("#sum-admissions").text(fmtInt(s.n));
  d3.select("#sum-days").text(s.n ? fmtOne(s.days) : "–");
  d3.select("#sum-deaths").text(s.n ? fmtOne(s.deaths) : "–");

  const years = d3.range(2011, 2022);
  const byYear = years.map(year => ({ year, n: d3.sum(rows.filter(d => d.year === year), d => d.hospitalisations) }));
  const desc = s.n
    ? `Line chart of yearly admissions for ${exploreName()}, 2011 to 2021: from ${fmtInt(byYear[0].n)} to ${fmtInt(byYear[10].n)}. In total ${fmtInt(s.n)} admissions, ${fmtOne(s.days)} days in hospital per admission and ${fmtOne(s.deaths)} deaths per 1,000.`
    : `No admissions match the chosen filters (${exploreName()}).`;
  const margin = { top: 28, right: 24, bottom: 36, left: 56 };
  const { g, w, h } = makeSvg("#chart-explore", 300, margin, `Admissions per year for ${exploreName()}`, desc);

  const x = d3.scaleLinear().domain([2011, 2021]).range([0, w]);
  const y = d3.scaleLinear().domain([0, Math.max(d3.max(byYear, d => d.n) * 1.15, 4)]).nice().range([h, 0]);
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`).call(yearAxis(x, years));
  valueAxis(g, d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(10).tickFormat(fmtInt));

  g.append("path").datum(byYear).attr("fill", "none").attr("stroke", c.focus).attr("stroke-width", 3.5)
    .attr("stroke-linejoin", "round").attr("d", d3.line().x(d => x(d.year)).y(d => y(d.n)));
  const dots = g.selectAll("circle").data(byYear).join("circle")
    .attr("cx", d => x(d.year)).attr("cy", d => y(d.n)).attr("r", 5.5).attr("fill", c.focus);
  wireMarks(dots, d => `${d.year}: ${fmtInt(d.n)} admissions`, d => `<strong>${d.year}</strong>: ${fmtInt(d.n)} admissions<br>${exploreName()}`);

  fillTable("#table-explore", ["Year", "Admissions"], byYear.map(d => [d.year, fmtInt(d.n)]));
}
