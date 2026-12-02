// Block 2 "Problem": a waffle of 100 people, "of every 100 people admitted after a road crash, 2011–2021", split by road user
// (data/road_users_by_year.csv, plus "Other road users" = data/yearly_total.csv minus the five groups).
// The chosen group (or both car groups when nothing is chosen) is red and fills the grid first, so it reads as one block.
// GenAI: drafted with Claude (prompt: "accessible D3 waffle chart of 100 person icons, one highlighted group"); reviewed by the team.

const cap = t => t[0].toUpperCase() + t.slice(1);
const CAR_GROUPS = ["Car driver", "Car passenger"];
const OTHER = "Other road users";
const fmtPct = v => `${Math.round(v) > 0 ? "+" : Math.round(v) < 0 ? "−" : ""}${Math.abs(Math.round(v))}%`;

// Rounds shares to whole people that still add up to exactly 100 (largest remainder).
function toHundred(items) {
  const sum = d3.sum(items, d => d.n);
  items.forEach(d => { d.exact = (d.n / sum) * 100; d.of100 = Math.floor(d.exact); });
  const left = 100 - d3.sum(items, d => d.of100);
  [...items].sort((a, b) => (b.exact - b.of100) - (a.exact - a.of100)).slice(0, left).forEach(d => d.of100++);
  return items;
}

function drawTrendUsers(yearly, roadUsers) {
  const c = chartColors();
  const focus = selection.user;
  const isFocus = name => (focus ? name === focus : CAR_GROUPS.includes(name));
  const first = yearly[0], last = yearly[yearly.length - 1];
  const allSum = d3.sum(yearly, d => d.hospitalisations);
  const change = (last.hospitalisations / first.hospitalisations - 1) * 100;

  const sumOf = u => d3.sum(roadUsers.filter(d => d.road_user === u), d => d.hospitalisations);
  const groups = toHundred([...ROAD_USERS.map(u => ({ name: u, n: sumOf(u) })), { name: OTHER, n: 0 }]
    .map(d => (d.name === OTHER ? { name: OTHER, n: allSum - d3.sum(ROAD_USERS, sumOf) } : d)));
  // Highlighted group(s) first so they form one block at the top; the rest keep their order.
  const order = [...groups.filter(d => isFocus(d.name)), ...groups.filter(d => !isFocus(d.name))];

  // Red for the highlighted group(s); the rest alternate two greys so neighbouring blocks stay apart; "Other" palest.
  const fill = {};
  let gi = 0;
  order.forEach(d => {
    if (d.name === OTHER) fill[d.name] = c.greyPale;
    else if (isFocus(d.name)) fill[d.name] = !focus && d.name === "Car passenger" ? d3.interpolateRgb(c.focus, "#ffffff")(0.4) : c.focus;
    else fill[d.name] = [c.neutral, c.context][gi++ % 2];
  });

  // Headline and text, all from the data.
  const inFocus = d3.sum(order.filter(d => isFocus(d.name)), d => d.of100);
  d3.select("#trend-title").text(focus
    ? `Of every 100 people admitted after a crash, ${inFocus} ${inFocus === 1 ? "is" : "are"} ${PLURAL[focus]} like you`
    : `Of every 100 people admitted after a crash, ${inFocus} were in a car`);
  d3.select("#trend-total").text(fmtInt(allSum));
  d3.select("#trend-day").text(Math.round(allSum / DAYS_2011_2021));
  d3.select("#trend-change").text(fmtPct(change));

  const desc = `Waffle chart of 100 person icons: of every 100 people admitted to hospital after a road crash, 2011 to 2021, ` +
    `${order.map(d => `${d.of100} ${d.name === OTHER ? "other road users" : PLURAL[d.name]}`).join(", ")}.` +
    `${focus ? ` ${cap(PLURAL[focus])} are red.` : " Car drivers and car passengers are red."}`;

  // Layout: grid of tall person icons, legend beside it (below it on phones).
  const narrow = isNarrow();
  const boxW = Math.min(Math.max(document.querySelector("#chart-trend").clientWidth || MAX_WIDTH, MIN_WIDTH), MAX_WIDTH);
  const legendRow = 30, legendH = order.length * legendRow;
  const gridH = narrow ? Math.min(boxW * 1.6, 560) : chartHeight() - 8;
  const ch = gridH / 10, cw = ch * 0.62;
  const height = narrow ? gridH + 20 + legendH : gridH;
  const { g } = makeSvg("#chart-trend", height, { top: 0, right: 0, bottom: 0, left: 0 }, "Of every 100 people admitted after a road crash, by road user", desc);

  const cells = order.flatMap(d => d3.range(d.of100).map(() => d));
  const icon = s => { // head + body, scaled to the cell
    const k = (ch * 0.86) / 39;
    s.append("circle").attr("cx", 10 * k).attr("cy", 7 * k).attr("r", 6 * k);
    s.append("rect").attr("x", 3 * k).attr("y", 15 * k).attr("width", 14 * k).attr("height", 24 * k).attr("rx", 5 * k);
  };
  const tip = d => `<strong>${d.name}</strong><br>${d.of100} of every 100 admitted<br>${fmtInt(d.n)} admissions, 2011–2021`;
  g.append("g").attr("aria-hidden", "true").selectAll("g").data(cells).join("g")
    .attr("transform", (d, i) => `translate(${(i % 10) * cw},${Math.floor(i / 10) * ch})`)
    .attr("fill", d => fill[d.name]).call(icon)
    .on("mouseenter", (event, d) => showTooltip(event, tip(d))).on("mouseleave", hideTooltip);

  // Labels: number + name per group. Wide screens put each one level with the middle of its own block;
  // phones list them under the grid. Each label is a focusable mark for keyboard and screen readers.
  let start = 0;
  const labels = spreadLabels(order.map((d, i) => {
    const r0 = Math.floor(start / 10), r1 = Math.floor((start + d.of100 - 1) / 10);
    start += d.of100;
    return { ...d, y: narrow ? gridH + 20 + i * legendRow : ((r0 + r1) / 2) * ch + ch * 0.43 - 8 };
  }), legendRow);
  const item = g.append("g").attr("transform", `translate(${narrow ? 0 : 10 * cw + 28},0)`).selectAll("g").data(labels).join("g")
    .attr("transform", d => `translate(0,${d.y})`);
  item.append("rect").attr("width", 16).attr("height", 16).attr("rx", 3).attr("fill", d => fill[d.name]);
  item.append("text").attr("x", 26).attr("y", 8).attr("dy", "0.35em").style("font-size", narrow ? "15px" : "17px")
    .attr("class", d => (isFocus(d.name) ? "value-label value-label--strong value-label--focus" : "value-label"))
    .text(d => `${d.of100} ${d.name}`);
  wireMarks(item, d => `${d.name}: ${d.of100} of every 100 people admitted, ${fmtInt(d.n)} admissions from 2011 to 2021`, tip);

  const foryou = d3.select("#foryou-trend");
  if (focus) {
    const d = groups.find(x => x.name === focus);
    const rows = roadUsers.filter(r => r.road_user === focus);
    const f = rows[0].hospitalisations, l = rows[rows.length - 1].hospitalisations;
    const perDay = d.n / DAYS_2011_2021;
    foryou.html(`<strong>For you:</strong> ${fmtInt(d.n)} ${PLURAL[focus]} were admitted from ${first.year} to ${last.year}, about ${perDay >= 10 ? Math.round(perDay) : fmtOne(perDay)} a day. Yearly admissions went from ${fmtInt(f)} to ${fmtInt(l)} (${fmtPct((l / f - 1) * 100)}), against ${fmtPct(change)} for all road users.`);
  } else foryou.text("");

  fillTable("#table-trend", ["Road user", "Admissions 2011–2021", "Of every 100", "A day (average)"],
    groups.map(d => [d.name, fmtInt(d.n), d.of100, fmtOne(d.n / DAYS_2011_2021)]));
}
