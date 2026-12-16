// Magnetic buttons: anything with data-magnetic leans toward a nearby cursor,
// and a data-magnetic-label inside it leans even further.
// When the cursor leaves, they spring back with a soft bounce
(function () {
  const RADIUS = 60;      // how far outside the button the pull starts, in px
  const STRENGTH = 0.35;  // how far it follows the cursor (0 = not at all, 1 = fully)
  const LABEL_EXTRA = 0.5; // how much further the label goes, as a fraction of the button's lean
  const EASE = 0.15;      // how quickly it catches up each frame
  const STIFFNESS = 170;  // how fast it springs back
  const DAMPING = 12;     // how soon the bounce dies down (lower = bouncier)

  // only for a real mouse, and only if the visitor hasn't asked for less motion
  const allowed = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  const items = [...document.querySelectorAll("[data-magnetic]")].map((el) => ({
    el,
    label: el.querySelector("[data-magnetic-label]"),
    x: 0,
    y: 0,
    vx: 0,            // speed while springing back
    vy: 0,
    held: false,      // the cursor is on the button
    released: false,  // the cursor just left it: ignore the pull until it comes back or moves away
  }));
  if (!items.length) return;

  let pointer = null;
  let frame = null;
  let lastTime = null;

  // where the button should lean to, or null when nothing is pulling on it
  function getTarget(item) {
    if (!pointer || !allowed.matches) {
      item.held = item.released = false;
      return null;
    }

    // measure from the resting position, not the shifted one
    const rect = item.el.getBoundingClientRect();
    const dx = pointer.x - (rect.left - item.x + rect.width / 2);
    const dy = pointer.y - (rect.top - item.y + rect.height / 2);

    // distance from the button's edge, 0 when the cursor is over it
    const gap = Math.hypot(
      Math.max(Math.abs(dx) - rect.width / 2, 0),
      Math.max(Math.abs(dy) - rect.height / 2, 0)
    );

    // this one uses the button as it's drawn right now
    const over = pointer.x >= rect.left && pointer.x <= rect.right &&
                 pointer.y >= rect.top && pointer.y <= rect.bottom;
    if (over) item.released = false;
    else if (item.held) item.released = true;
    item.held = over;

    if (gap >= RADIUS) item.released = false;
    if (gap >= RADIUS || item.released) return null;

    const pull = STRENGTH * (1 - gap / RADIUS);
    return { x: dx * pull, y: dy * pull };
  }

  // ease toward the cursor; returns true once it's there
  function follow(item, target) {
    const settled = Math.hypot(target.x - item.x, target.y - item.y) < 0.1;
    item.x = settled ? target.x : item.x + (target.x - item.x) * EASE;
    item.y = settled ? target.y : item.y + (target.y - item.y) * EASE;
    item.vx = item.vy = 0;
    return settled;
  }

  // spring back to rest, going slightly past it; returns true once it's still
  function springBack(item, dt) {
    item.vx += (-STIFFNESS * item.x - DAMPING * item.vx) * dt;
    item.vy += (-STIFFNESS * item.y - DAMPING * item.vy) * dt;
    item.x += item.vx * dt;
    item.y += item.vy * dt;

    const settled = Math.hypot(item.x, item.y) < 0.1 && Math.hypot(item.vx, item.vy) < 2;
    if (settled) item.x = item.y = item.vx = item.vy = 0;
    return settled;
  }

  function shift(el, x, y) {
    el.style.translate = x || y ? `${x}px ${y}px` : "";
  }

  function tick(time) {
    frame = null;
    // seconds since the last frame, so the bounce looks the same on any screen
    const dt = lastTime === null ? 1 / 60 : Math.min((time - lastTime) / 1000, 1 / 30);
    lastTime = time;
    let moving = false;

    const targets = items.map(getTarget);
    items.forEach((item, i) => {
      const settled = targets[i] ? follow(item, targets[i]) : springBack(item, dt);
      shift(item.el, item.x, item.y);
      // the label already moves with the button, so this is added on top
      if (item.label) shift(item.label, item.x * LABEL_EXTRA, item.y * LABEL_EXTRA);
      if (!settled) moving = true;
    });

    if (moving) wake();
    else lastTime = null;
  }

  function wake() {
    if (frame === null) frame = requestAnimationFrame(tick);
  }

  document.addEventListener("pointermove", (e) => {
    pointer = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
    wake();
  });
  document.documentElement.addEventListener("pointerleave", () => { pointer = null; wake(); });
  window.addEventListener("scroll", wake, { passive: true });
  allowed.addEventListener("change", wake);
})();
