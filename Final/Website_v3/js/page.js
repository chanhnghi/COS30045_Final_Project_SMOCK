// Page motion and hero numbers: the counter (runs once; nothing animates with "reduce motion") and the per-day figure.
// Data: yearly_total.csv total. GenAI: drafted with Claude (prompts: "hero counter that respects reduced motion"; "nav chip opens a road-user menu in place instead of jumping to the top"); reviewed by the team.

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

// Keeps what the reader is looking at still while the page redraws for a new road user: text and charts above it
// change height, so remember where the first block below the nav sits, then scroll by however far it moved.
// Several blocks are remembered because the nearest one may be replaced (a dashboard panel) by the change itself.
function keepPlace(change) {
  const navH = document.querySelector(".nav").offsetHeight;
  const marks = [...document.querySelectorAll("main section, main h2, main h3, main figure, main .chart, main p")]
    .map(el => ({ el, top: el.getBoundingClientRect().top }))
    .filter(m => m.top >= navH && m.el.offsetParent)
    .sort((a, b) => a.top - b.top)
    .slice(0, 8);
  change();
  const still = marks.find(m => m.el.isConnected && m.el.offsetParent);
  if (!still) return;
  const settle = () => window.scrollBy({ top: still.el.getBoundingClientRect().top - still.top, behavior: "instant" });
  settle();
  requestAnimationFrame(settle); // again after the browser's own layout pass (fonts, scroll anchoring)
}

// Hero chooser: set the shared selection, then jump to the Problem block (instant with reduced motion).
// Nav chip: opens a small menu in place, so a reader mid-story can switch road user without being sent back to the top.
function initChooser() {
  const go = id => document.getElementById(id).scrollIntoView({ behavior: motionOK() ? "smooth" : "auto" });
  d3.selectAll(".chooser button[data-user]").on("click", function () { setUser(this.dataset.user); go("trend"); });
  d3.select(".chooser__all").on("click", () => { setUser(null); go("trend"); });

  const chip = d3.select("#chip");
  const menu = d3.select("#chip-menu");
  const isOpen = () => !menu.property("hidden");
  const close = focusChip => {
    menu.property("hidden", true);
    chip.attr("aria-expanded", "false");
    if (focusChip) chip.node().focus({ preventScroll: true }); // it sits in the sticky header, always in view
  };
  menu.selectAll("button").data([...ROAD_USERS, null]).join("button")
    .attr("type", "button")
    .attr("data-user", d => d ?? "")
    .text(d => d ?? "Everyone")
    .on("click", (event, d) => { keepPlace(() => setUser(d)); close(true); });
  syncChooser();

  chip.on("click", () => {
    if (isOpen()) return close(false);
    menu.property("hidden", false);
    chip.attr("aria-expanded", "true");
    (menu.select('button[aria-pressed="true"]').node() || menu.select("button").node()).focus({ preventScroll: true });
  });
  d3.select(".chip-wrap").on("keydown", event => { if (event.key === "Escape" && isOpen()) close(true); });
  // Close on a click or Tab outside. focusin, not focusout: Safari does not focus clicked buttons, so focusout would close the menu mid-click.
  const outside = event => { if (isOpen() && !event.target.closest(".chip-wrap")) close(false); };
  d3.select(document).on("click.chipmenu", outside).on("focusin.chipmenu", outside);
}
