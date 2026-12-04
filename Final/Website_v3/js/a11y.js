// Display settings (button in the bottom-right corner): text size, higher contrast, less motion, hide photos, bigger targets.
// Each option is a class on <html> (text size is data-text); the stylesheet does the rest. Saved per viewer in localStorage
// (every access in try/catch: the page works without it); the inline script in <head> applies them before the first paint.
// GenAI: drafted with Claude (prompt: "accessibility settings button for text size, contrast, motion, photos and target size"); reviewed by the team.

const A11Y_KEY = "smock-a11y";
const A11Y_DEFAULTS = { text: 0, contrast: false, still: false, nophotos: false, big: false };
const TEXT_SIZES = ["100%", "115%", "130%"];

function initA11y() {
  const root = document.documentElement;
  const settings = { ...A11Y_DEFAULTS };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(A11Y_KEY) || "{}")); } catch (e) { /* no storage: defaults */ }

  const btn = d3.select("#a11y-btn");
  const panel = d3.select("#a11y-panel");
  const isOpen = () => !panel.property("hidden");
  const close = focusBtn => {
    panel.property("hidden", true);
    btn.attr("aria-expanded", "false");
    if (focusBtn) btn.node().focus({ preventScroll: true }); // fixed in the corner, always in view
  };

  const apply = () => {
    root.dataset.text = settings.text;
    ["contrast", "still", "nophotos", "big"].forEach(k => root.classList.toggle(`a11y-${k}`, settings[k]));
    panel.selectAll("input[data-key]").property("checked", function () { return settings[this.dataset.key]; });
    d3.select("#a11y-size").text(TEXT_SIZES[settings.text]);
    try { localStorage.setItem(A11Y_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
    window.dispatchEvent(new Event("resize")); // main.js redraws the charts with the new colours and text size
  };

  const step = d => { settings.text = Math.max(0, Math.min(TEXT_SIZES.length - 1, settings.text + d)); apply(); };
  d3.select("#a11y-smaller").on("click", () => step(-1));
  d3.select("#a11y-larger").on("click", () => step(1));
  panel.selectAll("input[data-key]").on("change", function () { settings[this.dataset.key] = this.checked; apply(); });
  d3.select("#a11y-reset").on("click", () => { Object.assign(settings, A11Y_DEFAULTS); apply(); });

  btn.on("click", () => {
    if (isOpen()) return close(false);
    panel.property("hidden", false);
    btn.attr("aria-expanded", "true");
    panel.select("button").node().focus({ preventScroll: true });
  });
  d3.select(".a11y").on("keydown", event => { if (event.key === "Escape" && isOpen()) close(true); });
  // focusin, not focusout: Safari does not focus clicked buttons, so focusout would close the panel mid-click.
  const outside = event => { if (isOpen() && !event.target.closest(".a11y")) close(false); };
  d3.select(document).on("click.a11y", outside).on("focusin.a11y", outside);

  // WCAG 2.4.11: a focused item that is already on screen is not scrolled by the browser, so it can sit right under
  // the fixed Display button or the sticky nav. Nudge the page so it is fully in view.
  document.addEventListener("focusin", event => {
    const el = event.target;
    if (el.closest(".a11y, .nav") || !el.getBoundingClientRect) return;
    const r = el.getBoundingClientRect();
    const b = btn.node().getBoundingClientRect();
    const navBottom = document.querySelector(".nav").getBoundingClientRect().bottom;
    const underButton = r.bottom > b.top - 8 && r.right > b.left - 8 && r.top < b.bottom;
    if (underButton) window.scrollBy({ top: r.bottom - b.top + 16, behavior: "instant" });
    else if (r.top < navBottom && r.bottom > 0) window.scrollBy({ top: r.top - navBottom - 8, behavior: "instant" });
  });

  apply();
}

initA11y();
