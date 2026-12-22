const nav = document.querySelector("nav");
const toggle = document.getElementById("nav-toggle");
const menu = document.getElementById("nav-menu");

function setOpen(open) {
  menu.classList.toggle("is-open", open);
  document.documentElement.classList.toggle("menu-open", open);   // blurs the page behind
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  // the menu covers the page, so Tab and screen readers shouldn't wander behind it
  document.querySelectorAll("main, .site-footer, .assistant").forEach((el) => { el.inert = open; });
}

toggle.addEventListener("click", () => setOpen(!menu.classList.contains("is-open")));

// close when a link is tapped, Escape is pressed, or the user taps outside
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
document.addEventListener("click", (e) => { if (!e.target.closest("nav")) setOpen(false); });

// the sound and theme buttons sit in the bar on desktop, and at the bottom of the menu on phones
const desktop = window.matchMedia("(min-width: 769px)");
const buttons = [document.getElementById("sound-toggle"), document.getElementById("theme-toggle")];
function placeButtons() {
  if (desktop.matches) toggle.before(...buttons);
  else menu.querySelector(".menu-buttons").append(...buttons);
}
placeButtons();

// reset if the window is resized up to desktop width
desktop.addEventListener("change", () => {
  if (desktop.matches) setOpen(false);
  placeButtons();
});

// the nav stays at the top of the screen; it gets its background once the page is scrolled
function markScrolled() {
  nav.classList.toggle("is-scrolled", window.scrollY > 8);
}
window.addEventListener("scroll", markScrolled, { passive: true });
markScrolled();
