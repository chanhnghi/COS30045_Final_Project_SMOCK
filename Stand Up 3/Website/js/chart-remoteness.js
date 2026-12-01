// Section "where": First Nations hospitalisations by remoteness of usual residence,
// 2011 vs 2021 (data/first_nations_by_remoteness.csv). A toggle switches share and count.
// GenAI: drafted with Claude (prompt: "accessible D3 grouped bar chart with a share/count toggle"); reviewed by the team.

let remotenessData = [];
let remotenessMeasure = "first_nations_share_pct";
const COMPARE_YEARS = [2011, 2021];

function initRemoteness(data) {
  remotenessData = data.filter(d => COMPARE_YEARS.includes(d.year));
  wireToggle("#where .toggle", "measure", measure => {
    remotenessMeasure = measure;
    drawRemoteness();
    announce(`Showing ${measure === "first_nations_share_pct" ? "share of cases" : "number of cases"}.`);
  });
}

function drawRemoteness() {
  const c = chartColors();
  const isShare = remotenessMeasure === "first_nations_share_pct";
  const get = (area, year) => remotenessData.find(d => d.area === area && d.year === year);
  const remote = [get("Remote", 2011), get("Remote", 2021)];
  const desc = `Grouped bar chart of First Nations ${isShare ? "share of admissions" : "admissions"} by remoteness area, 2011 and 2021. ${AREAS.map(a => `${a}: ${isShare ? `${fmtOne(get(a, 2011).first_nations_share_pct)}% in 2011 and ${fmtOne(get(a, 2021).first_nations_share_pct)}% in 2021` : `${fmtInt(get(a, 2011).first_nations)} in 2011 and ${fmtInt(get(a, 2021).first_nations)} in 2021`}`).join("; ")}. In remote areas the share rose from ${fmtOne(remote[0].first_nations_share_pct)}% to ${fmtOne(remote[1].first_nations_share_pct)}%.`;
  const margin = { top: 44, right: 8, bottom: 44, left: 52 };
  const { g, w, h } = makeSvg("#chart-remoteness", 440, margin, "First Nations hospital admissions by remoteness area, 2011 and 2021", desc);

  const x0 = d3.scaleBand().domain(AREAS).range([0, w]).padding(0.22);
  const x1 = d3.scaleBand().domain(COMPARE_YEARS).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, isShare ? 50 : 1000]).range([h, 0]);
  // 2021 is red because the text is about the latest year; 2011 is grey for context.
  const fill = year => (year === 2021 ? c.focus : c.context);
  const stroke = year => (year === 2021 ? null : c.contextLine);
  const label = d => (isShare ? `${fmtOne(d[remotenessMeasure])}%` : fmtInt(d[remotenessMeasure]));

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x0).tickSize(0).tickPadding(12).tickSizeOuter(0));
  valueAxis(g, d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(8).tickFormat(d => (isShare ? `${d}%` : fmtInt(d))));

  const key = g.append("g").attr("transform", "translate(0,-36)");
  COMPARE_YEARS.forEach((year, i) => {
    const item = key.append("g").attr("transform", `translate(${i * 76},0)`);
    item.append("rect").attr("width", 14).attr("height", 14).attr("fill", fill(year)).attr("stroke", stroke(year));
    item.append("text").attr("class", "annotation").attr("x", 20).attr("y", 12).text(year);
  });

  const cells = AREAS.flatMap(a => COMPARE_YEARS.map(yr => get(a, yr)));
  const bars = g.selectAll(".bar").data(cells).join("rect")
    .attr("x", d => x0(d.area) + x1(d.year)).attr("width", x1.bandwidth())
    .attr("y", d => y(d[remotenessMeasure])).attr("height", d => h - y(d[remotenessMeasure]))
    .attr("fill", d => fill(d.year)).attr("stroke", d => stroke(d.year));
  wireMarks(bars,
    d => `${d.area}, ${d.year}: ${fmtInt(d.first_nations)} First Nations admissions, ${fmtOne(d.first_nations_share_pct)}% of admissions with known status`,
    d => `<strong>${d.area}, ${d.year}</strong><br>First Nations: ${fmtInt(d.first_nations)}<br>Non-Indigenous: ${fmtInt(d.non_indigenous)}<br>First Nations share: ${fmtOne(d.first_nations_share_pct)}%`);

  g.selectAll(".bar-value").data(cells).join("text")
    .attr("class", d => (d.year === 2021 ? "value-label value-label--strong" : "value-label"))
    .attr("x", d => x0(d.area) + x1(d.year) + x1.bandwidth() / 2).attr("y", d => y(d[remotenessMeasure]) - 8)
    .attr("text-anchor", "middle").text(label);

  fillTable("#table-remoteness", ["Area", "Year", "First Nations admissions", "Non-Indigenous admissions", "First Nations share"],
    cells.map(d => [d.area, d.year, fmtInt(d.first_nations), fmtInt(d.non_indigenous), `${fmtOne(d.first_nations_share_pct)}%`]));
}
