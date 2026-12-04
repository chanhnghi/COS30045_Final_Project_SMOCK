// One tooltip shared by all charts. Works for the mouse and for keyboard focus.
// GenAI: drafted with Claude (prompt: "shared D3 tooltip"); reviewed by the team.

const tooltip = d3.select("#tooltip");

function showTooltip(event, html) {
  // Keyboard focus has no pointer position, so place the tooltip next to the element instead.
  let x = event.pageX;
  let y = event.pageY;
  if (x === undefined) {
    const box = event.target.getBoundingClientRect();
    x = box.right + window.scrollX;
    y = box.top + window.scrollY;
  }
  tooltip.html(html).style("opacity", 1);
  // Keep it inside the window so it never causes sideways scrolling.
  const width = tooltip.node().offsetWidth;
  const left = Math.max(8, Math.min(x + 14, window.scrollX + document.documentElement.clientWidth - width - 8));
  tooltip.style("left", `${left}px`).style("top", `${y - 32}px`);
}

function hideTooltip() {
  tooltip.style("opacity", 0);
}

// WCAG 1.4.13: Escape dismisses the tooltip without moving the pointer or the focus.
d3.select(document).on("keydown.tooltip", event => { if (event.key === "Escape") hideTooltip(); });
