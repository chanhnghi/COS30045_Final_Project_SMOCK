// One tooltip shared by all charts. Works for the mouse and for keyboard focus.
// GenAI: drafted with Claude (prompts: "shared D3 tooltip"; "make it dismissible and hoverable for WCAG 1.4.13"); reviewed by the team.

const tooltip = d3.select("#tooltip");
let hideTimer;

function showTooltip(event, html) {
  clearTimeout(hideTimer);
  // Keyboard focus has no pointer position, so place the tooltip next to the element instead.
  let x = event.pageX;
  let y = event.pageY;
  if (x === undefined) {
    const box = event.target.getBoundingClientRect();
    x = box.right + window.scrollX;
    y = box.top + window.scrollY;
  }
  tooltip.html(html).style("opacity", 1).style("pointer-events", "auto");
  // Keep it inside the window so it never causes sideways scrolling.
  const width = tooltip.node().offsetWidth;
  const left = Math.max(8, Math.min(x + 14, window.scrollX + document.documentElement.clientWidth - width - 8));
  tooltip.style("left", `${left}px`).style("top", `${y - 32}px`);
}

// WCAG 1.4.13 (hoverable): when the pointer leaves a mark, wait a moment so it can move onto the tooltip;
// the tooltip stays while the pointer is on it. Blur and Escape hide it at once.
function hideTooltip(event) {
  clearTimeout(hideTimer);
  const hide = () => tooltip.style("opacity", 0).style("pointer-events", "none");
  if (event && event.type === "mouseleave") hideTimer = setTimeout(hide, 300);
  else hide();
}
tooltip.on("mouseenter", () => clearTimeout(hideTimer)).on("mouseleave", hideTooltip);

// WCAG 1.4.13 (dismissible): Escape hides the tooltip without moving the pointer or the focus.
d3.select(document).on("keydown.tooltip", event => { if (event.key === "Escape") hideTooltip(); });
