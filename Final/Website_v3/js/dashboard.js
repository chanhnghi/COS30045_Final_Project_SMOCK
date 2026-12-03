// Block 5 "What should I do?": five tabbed dashboards (one per road user); tabs share selection.user with the story charts.
// A headline, one stand-out comparison (both filterable by age and home area) and three action cards per road user.
// Data: road_users_by_year.csv, severity_by_road_user.csv, first_nations_by_remoteness.csv
// (filters off) and explore.csv (a filter is on). Research numbers and sources are the ones written in the project spec.
// GenAI: drafted with Claude (prompt: "WAI-ARIA tabs with per-road-user dashboards, filters and charts in D3"); reviewed by the team.

// Tutor: citations link to their entry in the reference list (footer); that entry links out to the DOI or web page.
const SRC = {
  risky: { label: "Office of Road Safety, n.d.-c", href: "#ref-nrss-risky" },
  vulnerable: { label: "Office of Road Safety, n.d.-d", href: "#ref-nrss-vulnerable" },
  remote: { label: "Office of Road Safety, n.d.-b", href: "#ref-nrss-remote" },
  mcevoy: { label: "McEvoy et al., 2005", href: "#ref-mcevoy" },
  liu: { label: "Liu et al., 2008", href: "#ref-liu" },
  olivier: { label: "Olivier & Creighton, 2017", href: "#ref-olivier" },
  who: { label: "WHO, as cited in UN News, 2023", href: "#ref-un" },
  bitre: { label: "BITRE, 2023", href: "#ref-bitre" },
};

const POWER = { label: "Nilsson's Power Model, as cited in Elvik et al., 2004", href: "#ref-elvik" };
const NRSS_SPEED = { label: "Fatal crash risk doubles with every 5 km/h over the limit in a 60 km/h zone (Office of Road Safety, n.d.-c)", href: SRC.risky.href };
const JUREWICZ = { label: "Jurewicz et al., 2015, as cited in Office of Road Safety, n.d.-d", href: SRC.vulnerable.href };

// The reference list is a closed <details>: open it before the browser jumps to the cited entry.
document.addEventListener("click", e => {
  if (e.target.closest('a[href^="#ref"]')) document.getElementById("refs").open = true;
});
const speed = (limit, line) => ({ tool: "speed", limit, line });
const arrays = { tool: "impact" };

// Three cards per group: action, one evidence number, one line, sources, optional interactive. Numbers are the research figures from the spec.
const DASH = {
  "Car driver": { hook: "Three habits cut the risk", remote: true, cards: [
    { action: "Slow down, even a little.", ...speed(60), src: [POWER, NRSS_SPEED] },
    { action: "Put the phone away, even hands-free.", big: "~4x", line: "the odds of an injury crash when using a phone up to 10 minutes before.", src: [SRC.mcevoy] },
    { action: "Rest before you drive.", big: "4.5x", line: "more likely to crash after 4–5 hours' sleep.", src: [SRC.risky] },
  ] },
  "Car passenger": { hook: "Two habits keep you safer", cards: [
    { action: "Belt up in every seat.", big: "−25%", line: "death and serious injury in the back seat (front: −45–50% risk of death).", src: [SRC.who] },
    { action: "Ask your driver to slow down.", ...speed(60), src: [POWER] },
    { action: "Speak up when your driver is tired or on the phone.", big: "4.5x", line: "crash risk after 4–5 hours' sleep.", src: [SRC.risky] },
  ] },
  "Motorcyclist": { hook: "Gear and speed decide the outcome", cards: [
    { action: "Wear a helmet and full gear.", big: "−42%", line: "risk of death with a helmet (−69% head injury).", src: [SRC.liu] },
    // Source check: NRSS says 56% of 2020 rider deaths were in zones over 60 km/h, and half of THOSE in 100–110 km/h zones (53 of 190).
    { action: "Slow down on open roads.", ...speed(100), note: "56% of rider deaths in 2020 were in zones over 60 km/h, half of them in 100–110 km/h zones.", src: [POWER, SRC.vulnerable] },
    { action: "Ride to the conditions.", big: "44%", line: "of rider deaths in 2020 were single-vehicle crashes.", src: [SRC.vulnerable] },
  ] },
  "Pedal cyclist": { hook: "Intersections and helmets matter most", cards: [
    { action: "Wear a helmet.", big: "−69%", line: "odds of serious head injury (−51% any head injury).", src: [SRC.olivier] },
    { action: "Take extra care at intersections.", big: "56%", line: "of cyclist deaths happen at intersections.", src: [SRC.vulnerable] },
    { action: "Drivers: slow down near bikes.", ...arrays, line: "Hit by a car at 30 km/h: about 10% killed. At 50 km/h: over 90%.", src: [JUREWICZ] },
  ] },
  "Pedestrian": { hook: "Speed decides whether you survive", cards: [
    { action: "Drivers: slow down where people walk.", big: "10% → 90%+", ...arrays, line: "chance of being killed when hit by a car at 30 km/h, then at 50 km/h.", src: [JUREWICZ] },
    { action: "Cross where drivers expect you.", big: "50–60 km/h", line: "zones: where most pedestrian deaths happen.", src: [SRC.vulnerable] },
    { action: "Look out for children and older people.", big: "OLD75", line: "in hospital per admission for people on foot aged 75+. Children and older people are most at risk.", src: [SRC.bitre, SRC.vulnerable] },
  ] },
};

const dashKey = user => user.toLowerCase().replace(/\s+/g, "-");
const dash = { user: selection.user || ROAD_USERS[0], age: "All", area: "All", data: null };

function initDashboard(data) {
  dash.data = data;
  const tabs = d3.select("#tabs");
  const panels = d3.select("#panels");
  ROAD_USERS.forEach((user, i) => {
    const k = dashKey(user);
    tabs.append("button").attr("type", "button").attr("role", "tab").attr("id", `tab-${k}`)
      .attr("aria-controls", `panel-${k}`).attr("aria-selected", user === dash.user).attr("tabindex", user === dash.user ? 0 : -1).text(user)
      .on("click", () => setUser(user))
      .on("keydown", event => {
        const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        let next = move === undefined ? null : (ROAD_USERS.indexOf(user) + move + ROAD_USERS.length) % ROAD_USERS.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = ROAD_USERS.length - 1;
        if (next === null) return;
        event.preventDefault();
        setUser(ROAD_USERS[next]);
        document.getElementById(`tab-${dashKey(ROAD_USERS[next])}`).focus();
      });
    buildPanel(panels, user, user === dash.user);
  });
}

function buildPanel(parent, user, active) {
  const k = dashKey(user);
  const cfg = DASH[user];
  const panel = parent.append("div").attr("role", "tabpanel").attr("id", `panel-${k}`).attr("aria-labelledby", `tab-${k}`)
    .attr("class", "dash").property("hidden", !active);
  panel.append("h3").attr("class", "dash__name").attr("id", `sit-${k}`);
  panel.append("p").attr("class", "dash__stand").attr("id", `stand-${k}`);
  panel.append("p").attr("class", "dash__note").attr("id", `note-${k}`);

  // Team review: below the cards the filter seemed to change nothing; it only changes the three lines above, so it sits right under them.
  const more = panel.append("details").attr("class", "narrow");
  more.append("summary").text("Narrow these numbers down by age or home area");
  const filters = more.append("div").attr("class", "dash__filters");
  [["age", "Age group", AGE_GROUPS], ["area", "Home area", AREAS]].forEach(([key, label, vals]) => {
    const l = filters.append("label").attr("for", `${key}-${k}`).text(label);
    const s = l.append("select").attr("id", `${key}-${k}`);
    s.selectAll("option").data(["All", ...vals]).join("option").attr("value", d => d).text(d => ageLabel(d));
    s.on("change", function () {
      dash[key] = this.value;
      announce(`Numbers for ${user}, age group ${dash.age === "All" ? "all" : ageLabel(dash.age)}, home area ${dash.area === "All" ? "all" : dash.area}.`);
      drawDashboard();
    });
  });

  const cards = panel.append("ol").attr("class", "acards");
  cfg.cards.forEach((card, i) => {
    const li = cards.append("li").attr("class", "acard");
    const h = li.append("h4").attr("class", "acard__action");
    h.append("span").attr("class", "acard__step").attr("aria-hidden", "true").text(i + 1);
    h.append("span").text(card.action);
    if (card.big) li.append("p").attr("class", "acard__big").attr("id", `big-${k}-${i}`).text(card.big === "OLD75" ? "" : card.big);
    if (card.line && !card.tool) li.append("p").attr("class", "acard__line").text(card.line);
    if (card.line && card.tool === "impact") li.append("p").attr("class", "acard__line").text(card.line);
    if (card.note) li.append("p").attr("class", "acard__line").text(card.note);
    li.append("p").attr("class", "acard__src").selectAll("span").data(card.src).join("span").each(function (d) {
      const e = d3.select(this);
      d.href ? e.append("a").attr("href", d.href).attr("rel", "noopener").text(d.label) : e.text(d.label);
    });
    if (card.tool) li.append("div").attr("id", `tool-${k}-${i}`).attr("class", "whatif");
    if (card.tool === "speed") renderWhatIf(`#tool-${k}-${i}`, "speed", `${k}-${i}`, { limit: card.limit });
    if (card.tool === "impact") renderWhatIf(`#tool-${k}-${i}`, "impact", `${k}-${i}`, {});
  });
  if (cfg.remote) panel.append("p").attr("class", "remote").attr("id", `remote-${k}`);
}

// Numbers for one road user under the current filters.
function dashStats(user) {
  const { roadUsers, severity, explore } = dash.data;
  const none = dash.age === "All" && dash.area === "All";
  const match = d => (dash.age === "All" || d.age_group === dash.age) && (dash.area === "All" || d.area === dash.area);
  const agg = rows => {
    const n = d3.sum(rows, d => d.hospitalisations);
    const cases = d3.sum(rows, d => d.count_of_cases);
    return { n, days: n ? d3.sum(rows, d => d.bed_days - d.died_bed_days) / n : NaN, deaths: cases ? (1000 * d3.sum(rows, d => d.died_cases)) / cases : NaN };
  };
  const mine = explore.filter(d => d.road_user === user && match(d));
  let years, days, deaths, avgDays, avgDeaths;
  if (none) {
    years = roadUsers.filter(d => d.road_user === user).map(d => ({ year: d.year, n: d.hospitalisations }));
    const s = severity.find(d => d.road_user === user);
    const all = d3.sum(severity, d => d.hospitalisations);
    days = s.bed_days_per_case; deaths = s.deaths_per_1000;
    avgDays = d3.sum(severity, d => d.hospitalisations * d.bed_days_per_case) / all;
    avgDeaths = d3.sum(severity, d => d.hospitalisations * d.deaths_per_1000) / all;
  } else {
    years = d3.rollups(mine, v => d3.sum(v, d => d.hospitalisations), d => d.year).map(([year, n]) => ({ year, n })).sort((a, b) => a.year - b.year);
    const m = agg(mine), all = agg(explore.filter(match));
    days = m.days; deaths = m.deaths; avgDays = all.days; avgDeaths = all.deaths;
  }
  const allYears = none ? dash.data.yearly.map(d => ({ year: d.year, n: d.hospitalisations })) : d3.rollups(explore.filter(match), v => d3.sum(v, d => d.hospitalisations), d => d.year).map(([year, n]) => ({ year, n }));
  const ay = y => allYears.find(d => d.year === y);
  const allChange = ay(2011) && ay(2021) ? (ay(2021).n / ay(2011).n - 1) * 100 : NaN;
  const total = d3.sum(years, d => d.n);
  const y2011 = years.find(d => d.year === 2011), y2021 = years.find(d => d.year === 2021);
  return { none, years, total, perDay: total / DAYS_2011_2021,
    change: y2011 && y2021 && y2011.n ? (y2021.n / y2011.n - 1) * 100 : NaN,
    days, deaths, avgDays, avgDeaths, allChange };
}

function drawDashboard() {
  if (!dash.data) return;
  if (selection.user) dash.user = selection.user;
  const user = dash.user;
  ROAD_USERS.forEach(u => {
    const on = u === user;
    const tab = d3.select(`#tab-${dashKey(u)}`).attr("aria-selected", on).attr("tabindex", on ? 0 : -1).node();
    // On phones the tab row scrolls sideways: keep the chosen tab in view (scrollLeft only, so the page does not jump).
    if (on && tab) { const row = tab.parentNode; const r = row.getBoundingClientRect(), t = tab.getBoundingClientRect(); row.scrollLeft += t.left - r.left - (r.width - t.width) / 2; }
    d3.select(`#panel-${dashKey(u)}`).property("hidden", !on);
    d3.select(`#age-${dashKey(u)}`).property("value", dash.age);
    d3.select(`#area-${dashKey(u)}`).property("value", dash.area);
  });
  const k = dashKey(user);
  const s = dashStats(user);
  const num = (v, f) => (Number.isFinite(v) ? f(v) : "–");
  const plural = PLURAL[user];
  d3.select(`#sit-${k}`).text(`${plural[0].toUpperCase() + plural.slice(1)}: ${fmtInt(s.total)} people in hospital, 2011–2021. ${DASH[user].hook}.`);

  // Stand-out line: the measure furthest from its comparison, in relative terms.
  const sgn = v => `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v))}%`;
  const opts = [
    { rel: s.days / s.avgDays - 1, text: `${fmtOne(s.days)} days in hospital per admission, ${s.days >= s.avgDays ? "above" : "below"} the average of ${fmtOne(s.avgDays)}.` },
    { rel: s.deaths / s.avgDeaths - 1, text: `${fmtOne(s.deaths)} deaths in hospital per 1,000 admissions, ${s.deaths >= s.avgDeaths ? "above" : "below"} the average of ${fmtOne(s.avgDeaths)}.` },
    // Usability test (P1, P2): a filtered total covers only the five main groups, so it must not be called "all road users".
    { rel: (1 + s.change / 100) / (1 + s.allChange / 100) - 1, text: `${s.change >= 0 ? "Up" : "Down"} ${Math.abs(Math.round(s.change))}% since 2011, against ${sgn(s.allChange)} for ${s.none ? "all road users" : "the five main road user groups with the same filter"}.` },
  ].filter(o => Number.isFinite(o.rel));
  const best = d3.greatest(opts, o => Math.abs(o.rel));
  d3.select(`#stand-${k}`).text(best ? best.text : "");

  // Pedestrian card 3: days in hospital, aged 75+, from age_by_road_user.csv.
  const old = dash.data.ages.find(d => d.road_user === "Pedestrian" && d.age_group === "75+");
  if (old) d3.select(`#big-pedestrian-2`).text(`${fmtOne(old.bed_days_per_case)} days`);

  const small = s.total / 11 < 20;
  const filterNote = "Filtered numbers count only the five main road user groups and leave out admissions with no recorded age group or home area, so they add up to less than the totals above.";
  d3.select(`#note-${k}`).text([s.none ? "" : filterNote, small ? "Small numbers: read with care." : ""].filter(Boolean).join(" "));

  if (DASH[user].remote) {
    const fn = dash.data.firstNations.find(d => d.year === 2021 && d.area === "Remote");
    d3.select(`#remote-${k}`).html(`Driving in remote areas: higher limits (110–130 km/h in the NT), longer distances, help further away. In 2021, ${fmtOne(fn.first_nations_share_pct)}% of remote patients were First Nations people. (<a href="${SRC.remote.href}">${SRC.remote.label}</a>)`);
  }
}
