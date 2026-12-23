// The line at the top of each section, as the marks of a ruler, which rise around the mouse like a wave.
// The first time one scrolls into view, a wave crosses it by itself (once per session, like the other intros).
// Without this file it's a plain line (style.css). For visitors who asked for less motion the marks keep still
(function () {
  const GAP = 10;       // between the marks, in px
  const SHORT = 5;
  const LONG = 10;      // every fifth one
  const RISE = 24;      // how much taller the one at the mouse gets
  const SPREAD = 42;    // how wide the wave is
  const REACH = 100;    // how close the mouse has to be, above or below
  const SWEEP = 1.3;    // how long the first wave takes to cross, in seconds

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ruler(line, number) {
    // in the plain line's colour, with the same fade at both ends
    line.classList.add("is-ruler");
    line.innerHTML = `<svg aria-hidden="true">
      <linearGradient id="ruler-${number}" gradientUnits="userSpaceOnUse" x1="0" x2="100%">
        <stop stop-color="currentColor" stop-opacity="0"/>
        <stop offset="0.5" stop-color="currentColor" stop-opacity="0.6"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient>
      <path fill="none" stroke="url(#ruler-${number})"/>
    </svg>`;
    const path = line.querySelector("path");

    let rises = [];     // how much taller each mark is right now
    let mouse = null;   // where it is along the line, and how near (0 to 1)
    let sweep = null;   // seconds into the first wave

    function draw() {
      const middle = line.clientWidth / 2;
      const side = Math.floor(middle / GAP); // how many fit on each side of the middle one
      if (rises.length !== side * 2 + 1) rises = Array(side * 2 + 1).fill(0);
      path.setAttribute("d", rises.map((rise, i) => {
        const x = Math.round(middle + (i - side) * GAP) + 0.5; // on whole pixels, so they're sharp
        return `M${x} 1v${-((i - side) % 5 ? SHORT : LONG) - rise}`;
      }).join(""));
    }

    draw();
    return {
      draw,
      move(point) {
        const box = line.getBoundingClientRect();
        const near = 1 - Math.abs(point.y - box.top) / REACH;
        const before = mouse;
        mouse = near > 0 ? { x: point.x - box.left, near } : null;
        if (mouse || before) wake();
      },
      leave() {
        if (mouse) wake();
        mouse = null;
      },
      start() {
        sweep = 0;
        wake();
      },
      // one frame; true while it's still moving
      update(seconds) {
        const width = line.clientWidth;
        const side = (rises.length - 1) / 2;
        const wave = (x, top, size) => size * RISE * Math.exp(-(((x - top) / SPREAD) ** 2));
        if (sweep !== null) sweep = sweep + seconds > SWEEP ? null : sweep + seconds;
        const front = (sweep / SWEEP) * (width + 4 * SPREAD) - 2 * SPREAD; // from just before one end to just past the other
        const ease = 1 - Math.exp(-14 * seconds);
        let moving = sweep !== null;
        rises = rises.map((rise, i) => {
          const x = width / 2 + (i - side) * GAP;
          const goal = Math.max(mouse ? wave(x, mouse.x, mouse.near) : 0, sweep === null ? 0 : wave(x, front, 0.7));
          if (Math.abs(goal - rise) < 0.05) return goal;
          moving = true;
          return rise + (goal - rise) * ease;
        });
        draw();
        return moving;
      },
    };
  }

  const rulers = new Map([...document.querySelectorAll(".main-divider-line")].map((line, i) => [line, ruler(line, i)]));
  const tell = (what, detail) => rulers.forEach((one) => one[what](detail));

  window.addEventListener("resize", () => tell("draw"));
  if (calm) return;

  // ---------- moving, only while something needs to ----------

  let frame = null;
  let last = null;

  function tick(now) {
    frame = null;
    const seconds = last === null ? 1 / 60 : Math.min((now - last) / 1000, 1 / 20);
    last = now;
    let moving = false;
    rulers.forEach((one) => { if (one.update(seconds)) moving = true; });
    if (moving) wake();
    else last = null;
  }

  function wake() {
    frame ??= requestAnimationFrame(tick);
  }

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") tell("move", { x: event.clientX, y: event.clientY });
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => tell("leave"));
  window.addEventListener("scroll", () => tell("leave"), { passive: true }); // the page moved, not the mouse

  // ---------- the first wave ----------

  // once the line is a little way up the screen, not right at the bottom edge
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      try { sessionStorage.setItem(playedKey(target), "yes"); } catch (e) {}
      rulers.get(target).start();
    }
  }, { rootMargin: "0px 0px -12% 0px" });

  const playedKey = (line) => `dividerPlayed-${line.closest("section")?.id}`;
  for (const line of rulers.keys()) {
    let played = false;
    try { played = sessionStorage.getItem(playedKey(line)) === "yes"; } catch (e) {}
    if (!played) observer.observe(line);
  }
})();
