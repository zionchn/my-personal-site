// About page: the ruler beside my story. The marks around the part being read reach out like a wave (the same idea
// as the rulers between sections, dividers.js), and the year on top counts up on the way from one part to the next.
// Tap a part to go there. Without this file the ruler stays hidden, and the story is just text
(function () {
  const GAP = 10;        // between the marks, in px
  const SHORT = 7;
  const LONG = 14;       // the ones with a name
  const RISE = 30;       // how much longer the one being read gets
  const SPREAD = 20;     // how wide the wave is
  const READING = 0.33;  // you're reading what's this far down the screen, and a part you jump to lands here

  const rail = document.querySelector(".story-rail");
  if (!rail) return;
  const path = rail.querySelector(".story-marks path");
  const year = rail.querySelector(".story-year");
  const links = [...rail.querySelectorAll(".story-parts a")];
  const parts = links.map((link) => document.querySelector(link.hash));
  const years = links.map((link) => Number(link.dataset.year));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = window.matchMedia("(min-width: 1180px)");   // same as in about-story.css

  rail.hidden = false;

  // ---------- where they are ----------

  // 0 at the first part, 1 at the second, 1.5 halfway from there to the third…
  function reading() {
    const line = window.innerHeight * READING;
    const tops = parts.map((part) => part.getBoundingClientRect().top - line);
    const end = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
    if (end < 2) return parts.length - 1;                  // the last one may be too short to get that far up
    const next = tops.findIndex((top) => top > 0);
    if (next === 0) return 0;
    if (next === -1) return parts.length - 1;
    return next - 1 + tops[next - 1] / (tops[next - 1] - tops[next]);
  }

  function draw(at) {
    const step = parseFloat(getComputedStyle(rail.firstElementChild).getPropertyValue("--step"));
    const marks = Math.round(((parts.length - 1) * step) / GAP) + 1;
    path.setAttribute("d", Array.from({ length: marks }, (_, i) => {
      const y = i * GAP;
      const wave = RISE * Math.exp(-(((y - at * step) / SPREAD) ** 2));
      return `M0 ${y + 0.5}h${((y % step ? SHORT : LONG) + wave).toFixed(1)}`;
    }).join(""));

    const from = Math.floor(at);
    const to = Math.min(from + 1, years.length - 1);
    year.textContent = Math.round(years[from] + (years[to] - years[from]) * (at - from));
    links.forEach((link, i) => {
      if (i === from) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  // ---------- moving, only while something needs to ----------

  let shown = null;      // where the wave is right now
  let frame = null;
  let last = null;

  function tick(now) {
    frame = null;
    if (!wide.matches) return;
    const seconds = last === null ? 1 / 60 : Math.min((now - last) / 1000, 1 / 20);
    last = now;
    const goal = reading();
    if (shown === null || calm || Math.abs(goal - shown) < 0.002) shown = goal;
    else shown += (goal - shown) * (1 - Math.exp(-12 * seconds));
    draw(shown);
    if (shown === goal) last = null;
    else wake();
  }

  function wake() {
    frame ??= requestAnimationFrame(tick);
  }

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", wake);
  new ResizeObserver(wake).observe(document.body);         // answers in the chat push the story down
  wake();

  // ---------- going there ----------

  links.forEach((link, i) => link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    parts[i].focus({ preventScroll: true });               // so the next Tab carries on from there
    const top = window.scrollY + parts[i].getBoundingClientRect().top - window.innerHeight * READING;
    window.scrollTo({ top: Math.ceil(top) + 1, behavior: calm ? "auto" : "smooth" });
  }));

  // "Ask the chat", at the end: back up to the box, ready to type
  const toChat = document.querySelector('.story-end a[href="#ask"]');
  const box = document.getElementById("ask-input");
  toChat?.addEventListener("click", (event) => {
    if (!box) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    box.focus({ preventScroll: true });
  });
})();
