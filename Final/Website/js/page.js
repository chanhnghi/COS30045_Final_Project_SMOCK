// Page motion: the hero counter (runs once). Section entrances are pure CSS (scroll-driven, see style.css).
// With "reduce motion" on, nothing here runs and the page is complete from the start.
// GenAI: drafted with Claude (prompt: "hero counter that respects reduced motion"); reviewed by the team.

function initCounter(total) {
  const el = document.querySelector("#counter");
  el.textContent = fmtInt(total);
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
