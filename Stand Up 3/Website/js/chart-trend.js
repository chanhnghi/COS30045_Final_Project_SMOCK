// Section "trend": total road crash hospitalisations per year (data/yearly_total.csv).
// GenAI: drafted with Claude (prompt: "accessible D3 line chart with draw-in, tooltips and keyboard focus"); reviewed by the team.

function drawTrend(data) {
  const c = chartColors();
  const first = data[0];
  const last = data[data.length - 1];
  const change = Math.round((last.hospitalisations / first.hospitalisations - 1) * 100);
  const dip = data.find(d => d.year === 2020);
  const prev = data.find(d => d.year === 2019);
  const dipPct = (dip.hospitalisations / prev.hospitalisations - 1) * 100;

  const desc = `Line chart of yearly hospital admissions after road crashes. They rise from ${fmtInt(first.hospitalisations)} in ${first.year} to ${fmtInt(last.hospitalisations)} in ${last.year}, up ${change}%. The one clear dip is ${dip.year}, at ${fmtInt(dip.hospitalisations)}, which is ${fmtOne(Math.abs(dipPct))}% lower than ${prev.year}.`;
  const margin = { top: 36, right: 24, bottom: 36, left: 56 };
  const { g, w, h } = makeSvg("#chart-trend", 340, margin, "Road crash hospital admissions per year, 2011 to 2021", desc);
  const years = data.map(d => d.year);

  const x = d3.scaleLinear().domain(d3.extent(years)).range([0, w]);
  // Zero baseline keeps the size of the 16% rise honest.
  const y = d3.scaleLinear().domain([0, 45000]).range([h, 0]);

  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`).call(yearAxis(x, years));
  valueAxis(g, d3.axisLeft(y).ticks(3).tickSize(0).tickPadding(10).tickFormat(fmtInt));

  const path = g.append("path").datum(data)
    .attr("fill", "none").attr("stroke", c.focus).attr("stroke-width", 4)
    .attr("stroke-linejoin", "round")
    .attr("d", d3.line().x(d => x(d.year)).y(d => y(d.hospitalisations)));
  drawIn(path, "trend");

  const dots = g.selectAll("circle").data(data).join("circle")
    .attr("cx", d => x(d.year)).attr("cy", d => y(d.hospitalisations))
    .attr("r", 6).attr("fill", c.focus);
  wireMarks(dots,
    d => `${d.year}: ${fmtInt(d.hospitalisations)} admissions`,
    d => `<strong>${d.year}</strong>: ${fmtInt(d.hospitalisations)} admissions`);

  g.selectAll(".end").data([first, last]).join("text")
    .attr("class", "value-label value-label--strong")
    .attr("x", d => x(d.year)).attr("y", d => y(d.hospitalisations) - 16)
    .attr("text-anchor", (d, i) => (i === 0 ? "start" : "end"))
    .text(d => fmtInt(d.hospitalisations));

  g.append("text").attr("class", "annotation")
    .attr("x", x(dip.year)).attr("y", y(dip.hospitalisations) + 30)
    .attr("text-anchor", "middle")
    .text(`${dip.year}: −${fmtOne(Math.abs(dipPct))}%`);

  fillTable("#table-trend", ["Year", "Admissions"], data.map(d => [d.year, fmtInt(d.hospitalisations)]));
}
