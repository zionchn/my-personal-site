// About page: the thin bar under the nav, which fills up as you scroll down the page, and the link back up to the chat
// at the end of my story. Without this file there's no bar, and the link just jumps
(function () {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- the bar ----------

  const bar = document.createElement("div");
  bar.className = "page-progress";
  bar.setAttribute("aria-hidden", "true");
  document.querySelector("nav").append(bar);

  let frame = null;

  function fill() {
    frame = null;
    const room = document.documentElement.scrollHeight - window.innerHeight;
    const progress = room > 0 ? Math.min(Math.max(window.scrollY / room, 0), 1) : 0;
    bar.style.transform = `scaleX(${progress})`;
  }

  function wake() {
    frame ??= requestAnimationFrame(fill);
  }

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", wake);
  new ResizeObserver(wake).observe(document.body);         // answers in the chat make the page longer

  // ---------- back to the chat ----------

  // "Ask the chat", at the end: back up to the box, ready to type
  const toChat = document.querySelector('.story-end a[href="#ask"]');
  const box = document.getElementById("ask-input");
  toChat?.addEventListener("click", (event) => {
    if (!box) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    box.focus({ preventScroll: true });
  });
})();
