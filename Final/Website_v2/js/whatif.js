// "What if" tools inside the dashboards. No data file: the numbers are the research figures from the project spec.
//  - speed: Nilsson's Power Model (Elvik, Christensen & Amundsen, 2004). fatal = 1 - (v2/v1)^4, fatal + serious = 1 - (v2/v1)^3.
//  - impact: two icon arrays of 10 people hit by a car at 30 and 50 km/h (NRSS Vulnerable road users: about 10% vs over 90% killed).
// GenAI: drafted with Claude (prompt: "power model slider and icon arrays, accessible"); reviewed by the team.

const SPEED_LIMITS = [50, 60, 80, 100, 110];
const powerModel = (limit, slower) => {
  const ratio = (limit - slower) / limit;
  return { fatal: (1 - ratio ** 4) * 100, serious: (1 - ratio ** 3) * 100 };
};

// opts: { title, intro }. `uid` keeps element ids unique across the five dashboards.
function renderWhatIf(selector, mode, uid, opts) {
  const box = d3.select(selector).html("");
  if (mode === "speed") speedTool(box, uid, opts);
  else impactTool(box, uid, opts);
}

function speedTool(box, uid, opts) {
  const form = box.append("div").attr("class", "whatif__controls");
  form.append("label").attr("for", `limit-${uid}`).text("Speed limit");
  const select = form.append("select").attr("id", `limit-${uid}`);
  select.selectAll("option").data(SPEED_LIMITS).join("option").attr("value", d => d).property("selected", d => d === (opts.limit || 60)).text(d => `${d} km/h`);
  const lab = form.append("label").attr("for", `slow-${uid}`);
  lab.append("span").text("Slower by ");
  const shown = lab.append("span").attr("class", "whatif__val");
  lab.append("span").text(" km/h");
  const slider = form.append("input").attr("type", "range").attr("id", `slow-${uid}`).attr("min", 0).attr("max", 15).attr("step", 1).attr("value", 5);
  const out = box.append("p").attr("class", "whatif__out").attr("id", `out-${uid}`).attr("aria-live", "polite");
  box.append("p").attr("class", "whatif__caveat").text("Estimate for average speed, not one trip.");

  const update = () => {
    const limit = +select.property("value");
    const slower = +slider.property("value");
    const r = powerModel(limit, slower);
    shown.text(slower);
    slider.attr("aria-valuetext", `${slower} km/h slower, from ${limit} to ${limit - slower} km/h`);
    out.html(`<span class="whatif__big">−${Math.round(r.fatal)}%</span> fatal crashes (−${Math.round(r.serious)}% fatal and serious) at ${limit - slower} instead of ${limit} km/h.`);
  };
  select.on("input", update);
  slider.on("input", update);
  update();
}

function impactTool(box, uid, opts) {
  const wrap = box.append("div").attr("class", "whatif__arrays");
  [{ speed: 30, dead: 1, words: "about 10% chance of being killed" }, { speed: 50, dead: 9, words: "over 90% chance of being killed" }].forEach(a => {
    const fig = wrap.append("figure").attr("class", "whatif__fig");
    const svg = fig.append("svg").attr("viewBox", "0 0 230 40").attr("class", "icons").attr("role", "img")
      .attr("aria-label", `Hit by a car at ${a.speed} kilometres per hour: ${a.words}. ${a.dead} of 10 people shown in red.`);
    svg.selectAll("g").data(d3.range(10)).join("g").attr("transform", i => `translate(${i * 23},0)`)
      .attr("fill", i => (i < a.dead ? "#c4524a" : "#8f8d87"))
      .call(g => {
        g.append("circle").attr("cx", 10).attr("cy", 7).attr("r", 6);
        g.append("rect").attr("x", 3).attr("y", 15).attr("width", 14).attr("height", 24).attr("rx", 5);
      });
    fig.append("figcaption").html(`<strong>${a.speed} km/h</strong>: ${a.words}`);
  });
}
