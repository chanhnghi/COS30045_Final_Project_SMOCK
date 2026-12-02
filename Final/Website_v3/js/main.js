// Loads the CSV files, draws the three story charts and the dashboards, and redraws on resize.
// GenAI: drafted with Claude (prompt: "load CSVs with d3.csv and redraw on resize"); reviewed by the team.

Promise.all([
  d3.csv("data/yearly_total.csv", d3.autoType),
  d3.csv("data/road_users_by_year.csv", d3.autoType),
  d3.csv("data/collisions.csv", d3.autoType),
  d3.csv("data/severity_by_road_user.csv", d3.autoType),
  d3.csv("data/age_by_road_user.csv", d3.autoType),
  d3.csv("data/first_nations_by_remoteness.csv", d3.autoType),
  d3.csv("data/explore.csv", d3.autoType),
]).then(([yearly, roadUsers, collisions, severity, ages, firstNations, explore]) => {
  initCounter(d3.sum(yearly, d => d.hospitalisations));
  initDashboard({ yearly, roadUsers, collisions, severity, ages, firstNations, explore });

  const render = () => {
    drawTrendUsers(yearly, roadUsers);
    drawCollisions(collisions);
    drawSeverity(severity, ages);
    drawDashboard();
  };
  render();
  syncChooser();
  initChooser();
  onUserChange(render);

  let timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(render, 200);
  });
}).catch(error => {
  // Opening index.html straight from the file system blocks d3.csv; a local server is needed.
  d3.select("main").insert("p", ":first-child").attr("class", "note")
    .text("The charts could not load their data. Open this page through a web server, not as a local file.");
  console.error(error);
});
