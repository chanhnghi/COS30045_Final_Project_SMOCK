// Section "who": admissions per year for five road user groups (data/road_users_by_year.csv),
// plus the global road-user selector. The chosen group is red; the others stay grey.
// GenAI: drafted with Claude (prompt: "D3 multi-line chart linked to a shared road user selector"); reviewed by the team.

let roadUserData = [];
const CAR_GROUPS = ["Car driver", "Car passenger"];

function initRoadUsers(data) {
  roadUserData = data;
  const options = [null, ...ROAD_USERS];
  d3.select("#user-selector").selectAll("button").data(options).join("button")
    .attr("type", "button")
    .attr("data-user", d => d)
    .attr("aria-pressed", d => String(d === selection.user))
    .text(d => d || "All groups")
    .on("click", (event, d) => setUser(d === selection.user ? null : d));
  // The same choice, inline in each linked chart, so readers can switch group without scrolling back.
  d3.selectAll(".user-pick")
    .on("change", function () { setUser(this.value || null); })
    .selectAll("option").data(options).join("option")
    .attr("value", d => d || "")
    .text(d => d || "All groups");
}

function drawRoadUsers() {
  const c = chartColors();
  const focus = selection.user;
  const years = [...new Set(roadUserData.map(d => d.year))];
  const series = d3.groups(roadUserData, d => d.road_user);
  const growth = ([, rows]) => rows[rows.length - 1].hospitalisations / rows[0].hospitalisations - 1;
  const fastest = d3.greatest(series, growth);

  const parts = series.map(([name, rows]) =>
    `${name} from ${fmtInt(rows[0].hospitalisations)} to ${fmtInt(rows[rows.length - 1].hospitalisations)}`);
  const desc = `Line chart of yearly admissions for five road user groups, ${years[0]} to ${years[years.length - 1]}: ${parts.join("; ")}. ${fastest[0]} grew fastest, up ${Math.round(growth(fastest) * 100)}%. ${focus ? `${focus} is highlighted.` : "Car drivers and car passengers are highlighted."}`;

  const margin = { top: 24, right: isNarrow() ? 96 : 124, bottom: 36, left: 56 };
  const { g, w, h } = makeSvg("#chart-road-users", 440, margin, "Admissions per year for five road user groups", desc);
  const x = d3.scaleLinear().domain(d3.extent(years)).range([0, w]);
  const y = d3.scaleLinear().domain([0, d3.max(roadUserData, d => d.hospitalisations) * 1.1]).nice().range([h, 0]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`).call(yearAxis(x, years));
  valueAxis(g, d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(10).tickFormat(fmtInt));

  const line = d3.line().x(d => x(d.year)).y(d => y(d.hospitalisations));
  // Focal point: the chosen group, or both car groups under "All groups" (the section title: "Almost half are people in cars").
  const shown = focus ? [focus] : CAR_GROUPS;
  const isShown = name => shown.includes(name);
  const colour = name => (isShown(name) ? c.focus : c.contextLine);
  // Highlighted groups are drawn last so they sit on top.
  const ordered = [...series].sort((a, b) => isShown(a[0]) - isShown(b[0]));
  const paths = g.selectAll(".series").data(ordered).join("path")
    .attr("fill", "none").attr("stroke-linejoin", "round")
    .attr("stroke", ([name]) => colour(name))
    .attr("stroke-width", ([name]) => (isShown(name) ? 4 : 2.5))
    .attr("opacity", ([name]) => (isShown(name) ? 1 : 0.7))
    .attr("d", ([, rows]) => line(rows));
  drawIn(paths, "road-users");

  // Direct labels at the line ends, nudged apart so they never overlap.
  const labels = spreadLabels(series.map(([name, rows]) => ({ name, y: y(rows[rows.length - 1].hospitalisations) })), 16);
  g.selectAll(".end-label").data(labels).join("text")
    .attr("class", d => (isShown(d.name) ? "value-label value-label--strong value-label--focus" : "value-label"))
    .attr("x", w + 10).attr("y", d => d.y).attr("dy", "0.35em")
    .text(d => d.name);

  // Marks: every year of each highlighted group.
  const rows = series.filter(([name]) => isShown(name)).flatMap(([, r]) => r);
  const base = new Map(series.map(([name, r]) => [name, r[0].hospitalisations]));
  const dots = g.selectAll(".point").data(rows).join("circle")
    .attr("cx", d => x(d.year)).attr("cy", d => y(d.hospitalisations))
    .attr("r", 6).attr("fill", c.focus);
  wireMarks(dots,
    d => `${d.road_user}, ${d.year}: ${fmtInt(d.hospitalisations)} admissions`,
    d => {
      const change = Math.round((d.hospitalisations / base.get(d.road_user) - 1) * 100);
      return `<strong>${d.road_user}, ${d.year}</strong><br>${fmtInt(d.hospitalisations)} admissions<br>${change >= 0 ? "+" : ""}${change}% since ${years[0]}`;
    });

  fillTable("#table-road-users", ["Year", ...ROAD_USERS],
    years.map(yr => [yr, ...ROAD_USERS.map(u => fmtInt(roadUserData.find(d => d.year === yr && d.road_user === u).hospitalisations))]));
}
