// Section "collisions": 100% horizontal stacked bars, one per road user, split by what they hit (data/collisions.csv).
// Red = no other vehicle (fixed object, no collision); grey, slate and sage = other parties. Every bar is a road user; the red bracket marks the share with no other vehicle.
// GenAI: drafted with Claude (prompt: "100% horizontal stacked bar chart, direct-label key"); reviewed by the team.

const COUNTERPARTIES = ["Fixed object", "No collision", "Car, pick-up or van", "Heavy vehicle or bus", "Other vehicle or person", "Other or unspecified"];
const NO_VEHICLE = COUNTERPARTIES.slice(0, 2);

function drawCollisions(collisionData) {
  const c = chartColors();
  const narrow = isNarrow();
  const focus = selection.user;
  // Red family = no other vehicle (the focus). The other vehicles get muted, separate hues (slate blue, sage)
  // that sit quieter than the red; "unspecified" stays grey because it is unknown. No yellow beside red and
  // near-black, to avoid echoing the Aboriginal flag.
  const fills = {
    "Fixed object": c.focus,
    "No collision": d3.interpolateRgb(c.focus, "#ffffff")(0.55),
    "Car, pick-up or van": c.greyDeep,
    "Heavy vehicle or bus": c.slate,
    "Other vehicle or person": c.sage,
    "Other or unspecified": c.greyPale,
  };

  // One row per road user, with segments in the fixed story order; zero-count groups are left out.
  const total = Object.fromEntries(d3.rollup(collisionData, v => d3.sum(v, d => d.hospitalisations), d => d.road_user));
  const rows = ROAD_USERS.map(user => {
    let x0 = 0;
    const segs = COUNTERPARTIES.map(group => {
      const n = d3.sum(collisionData.filter(d => d.road_user === user && d.counterparty_group === group), d => d.hospitalisations);
      const seg = { user, group, n, pct: (n / total[user]) * 100, x0 };
      x0 += seg.pct;
      return seg;
    }).filter(s => s.n > 0);
    const solo = d3.sum(segs.filter(s => NO_VEHICLE.includes(s.group)), s => s.pct);
    return { user, segs, solo };
  });
  const allSolo = (d3.sum(collisionData.filter(d => NO_VEHICLE.includes(d.counterparty_group)), d => d.hospitalisations) / d3.sum(Object.values(total))) * 100;
  const ped = rows.find(r => r.user === "Pedestrian").segs.find(s => s.group === "Car, pick-up or van");

  d3.select("#coll-solo").text(`${Math.round(allSolo)}%`);
  d3.select("#coll-ped").text(`${Math.round(ped.pct)}%`);
  const half = ["Motorcyclist", "Pedal cyclist"].map(u => Math.round(rows.find(r => r.user === u).solo));
  d3.select("#coll-half").text(half[0] === half[1] ? `${half[0]}% each` : `${half[0]}% and ${half[1]}%`);

  const desc = "Stacked bar chart: one bar per road user, each split by what they hit or whether there was no collision. " +
    `Share involving no other vehicle (fixed object or no collision): ${rows.map(r => `${r.user} ${fmtOne(r.solo)}%`).join(", ")}; ${fmtOne(allSolo)}% across all five groups. ` +
    `${fmtOne(ped.pct)}% of pedestrian admissions involved a car, pick-up or van.`;

  // Key above the bars: swatch + name, wrapped by hand so it stays readable on phones.
  // Sizes follow the reader's text size setting (textScale), so key items and row labels never overlap or clip.
  const fontPx = chartFontPx();
  const lineH = 22 * fontPx / (narrow ? 12 : 14);
  const boxW = Math.min(document.querySelector("#chart-collisions").clientWidth || MAX_WIDTH, MAX_WIDTH);
  let kx = 0, ky = 0;
  const key = COUNTERPARTIES.map(name => {
    const itemW = 20 + name.length * fontPx * 0.56 + 16;
    if (kx + itemW > boxW && kx > 0) { kx = 0; ky += lineH; }
    const item = { name, x: kx, y: ky };
    kx += itemW;
    return item;
  });
  const keyH = ky + lineH;

  const margin = { top: keyH + 34 + 16, right: 8, bottom: 8, left: Math.max(narrow ? 92 : 112, d3.max(ROAD_USERS, u => labelWidth(u, fontPx)) + 16) };
  // Rows grow with the screen so the chart fills the block.
  const rowH = Math.min(104, Math.max(58, (chartHeight() - margin.top - margin.bottom) / rows.length));
  const zone = 22, barH = Math.round(rowH - zone - 12);
  const { g, w } = makeSvg("#chart-collisions", margin.top + margin.bottom + rows.length * rowH, margin,
    "What each group of road users hit: share of admissions by collision type", desc);
  const x = d3.scaleLinear([0, 100], [0, w]);

  const keyItem = g.append("g").attr("transform", `translate(${-margin.left},${-margin.top + 4})`)
    .selectAll("g").data(key).join("g").attr("transform", d => `translate(${d.x},${d.y})`);
  keyItem.append("rect").attr("width", 14).attr("height", 14).attr("fill", d => fills[d.name]);
  keyItem.append("text").attr("class", "value-label").attr("x", 20).attr("y", 7).attr("dy", "0.35em").text(d => d.name);

  // Rows other than the chosen road user fade, but only their bars and bracket: the colour is mixed with the
  // background instead of using opacity, so every label keeps full contrast (WCAG 1.4.3).
  const faded = user => focus && user !== focus;
  const shade = (user, col) => (faded(user) ? d3.interpolateRgb(c.band, col)(0.3) : col);
  const row = g.selectAll(".row").data(rows).join("g").attr("class", "row")
    .attr("transform", (r, i) => `translate(0,${i * rowH})`);

  row.append("text")
    .attr("class", r => (!focus || r.user === focus ? "value-label value-label--strong" : "value-label"))
    .attr("x", -8).attr("text-anchor", "end").attr("y", zone + barH / 2).attr("dy", "0.35em").text(r => r.user);

  // Bracket over the red part, with the combined share at its end.
  row.filter(r => r.solo > 0).append("path").attr("fill", "none").attr("stroke", r => shade(r.user, c.focus)).attr("stroke-width", 2)
    .attr("d", r => `M0,${zone - 2}V${zone - 7}H${x(r.solo)}V${zone - 2}`);
  // A group with no single-vehicle cases (people on foot are always hit by something) gets words, not "0.0%".
  row.append("text").attr("class", r => (r.solo > 0 && !faded(r.user) ? "value-label value-label--strong value-label--focus" : "value-label"))
    .attr("x", r => (r.solo > 0 ? x(r.solo) + 6 : 0)).attr("y", zone - 9)
    .text(r => (r.solo > 0 ? `${fmtOne(r.solo)}%` : "None: a vehicle is always involved"));
  g.append("text").attr("class", "value-label value-label--focus").attr("x", 0).attr("y", -6).text("No other vehicle");

  const marks = row.selectAll("rect.seg").data(r => r.segs).join("rect").attr("class", "seg")
    .attr("x", s => x(s.x0)).attr("y", zone).attr("height", barH)
    .attr("width", s => Math.max(0, x(s.pct) - 1))
    .attr("fill", s => shade(s.user, fills[s.group]));
  wireMarks(marks,
    s => `${s.user}: ${s.group} — ${fmtInt(s.n)} admissions, ${fmtOne(s.pct)}% of ${s.user} admissions`,
    s => `<strong>${s.user}</strong>: ${s.group}<br>${fmtInt(s.n)} admissions<br>${fmtOne(s.pct)}% of ${s.user} admissions`);

  // Percentages inside segments wide enough to hold them (7% or more).
  row.selectAll("text.seg-label").data(r => r.segs.filter(s => s.pct >= 7)).join("text").attr("class", "seg-label")
    .attr("x", s => x(s.x0 + s.pct / 2)).attr("y", zone + barH / 2).attr("dy", "0.35em").attr("text-anchor", "middle")
    .attr("pointer-events", "none").attr("fill", s => textOn(shade(s.user, fills[s.group]))).style("font-weight", 600)
    .text(s => `${Math.round(s.pct)}%`);

  const foryou = d3.select("#foryou-collisions");
  if (!focus) foryou.text("");
  else if (focus === "Pedestrian") foryou.html(`<strong>For you:</strong> People on foot are always hit by something: ${Math.round(ped.pct)}% by a car, pick-up or van. Drivers' speed decides how badly.`);
  else {
    const r = rows.find(x => x.user === focus);
    // Only real other parties count here: not "no other vehicle" and not "Other or unspecified" (unknown).
    const top = d3.greatest(r.segs.filter(s => !NO_VEHICLE.includes(s.group) && s.group !== "Other or unspecified"), s => s.n);
    // Whole number, like the text beside it ("50% each"); the chart keeps one decimal for detail.
    foryou.html(`<strong>For you:</strong> ${Math.round(r.solo)}% of ${PLURAL[focus]} admitted hit a fixed object or had no collision at all, so your own speed, tiredness and attention matter most. When another party was involved, it was most often a ${top.group.toLowerCase()} (${Math.round(top.pct)}% of admissions).`);
  }

  fillTable("#table-collisions", ["Road user", "Hit or involved", "Admissions", "Share of road user's admissions"],
    marks.data().map(s => [s.user, s.group, fmtInt(s.n), `${fmtOne(s.pct)}%`]));
}
