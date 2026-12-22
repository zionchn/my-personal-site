const root = document.documentElement;
const btn = document.getElementById("theme-toggle");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

// the theme the last click asked for. The page only switches when the transition starts, so a
// quick second click has to go by this, not by what the page shows yet
let wanted = root.getAttribute("data-theme");

function updateLabel() {
  const isDark = root.getAttribute("data-theme") === "dark";
  btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

function setTheme(next) {
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch (e) {}
  updateLabel();
}

btn.addEventListener("click", () => {
  const next = wanted === "dark" ? "light" : "dark";
  wanted = next;

  // browsers without view transitions, and people who asked for less motion, switch instantly
  if (!document.startViewTransition || calm.matches) {
    setTheme(next);
    return;
  }

  // the new theme grows out of the button as a circle until it covers the furthest corner
  const box = btn.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  const transition = document.startViewTransition(() => setTheme(next));
  transition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" }
    );
  }).catch(() => {});
});

// until they've picked one here, the page follows their system, even if it changes while it's open
window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
  try { if (localStorage.getItem("theme")) return; } catch (err) {}
  wanted = e.matches ? "light" : "dark";
  root.setAttribute("data-theme", wanted);
  updateLabel();
});

updateLabel();
