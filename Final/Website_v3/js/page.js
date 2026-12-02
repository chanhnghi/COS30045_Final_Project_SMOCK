// Page motion and hero numbers: the counter (runs once; nothing animates with "reduce motion") and the per-day figure.
// Data: yearly_total.csv total. GenAI: drafted with Claude (prompt: "hero counter that respects reduced motion"); reviewed by the team.

const DAYS_2011_2021 = 4018; // 11 years, three leap years

function initCounter(total) {
  const el = document.querySelector("#counter");
  el.textContent = fmtInt(total);
  // Usability test (P1): rounding to "about 100" hid the real 102 shown further down; use the same figure.
  d3.select("#per-day").text(`about ${Math.round(total / DAYS_2011_2021)}`);
  if (!motionOK()) return;
  const duration = 2200;
  const start = performance.now();
  const tick = now => {
    const t = Math.min((now - start) / duration, 1);
    el.textContent = fmtInt(Math.round(total * d3.easeCubicOut(t)));
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = "0";
  requestAnimationFrame(tick);
}

// Hero chooser and nav chip: set the shared selection, then jump to the Problem block (instant with reduced motion).
function initChooser() {
  const go = id => document.getElementById(id).scrollIntoView({ behavior: motionOK() ? "smooth" : "auto" });
  d3.selectAll(".chooser button[data-user]").on("click", function () { setUser(this.dataset.user); go("trend"); });
  d3.select(".chooser__all").on("click", () => { setUser(null); go("trend"); });
  d3.select("#chip").on("click", () => go("chooser"));
}
