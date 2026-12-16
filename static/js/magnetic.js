// Magnetic buttons: anything with data-magnetic leans toward a nearby cursor,
// and a data-magnetic-label inside it leans even further
(function () {
  const RADIUS = 60;      // how far outside the button the pull starts, in px
  const STRENGTH = 0.35;  // how far it follows the cursor (0 = not at all, 1 = fully)
  const LABEL_EXTRA = 0.5; // how much further the label goes, as a fraction of the button's lean
  const EASE = 0.15;      // how quickly it catches up each frame

  // only for a real mouse, and only if the visitor hasn't asked for less motion
  const allowed = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  const items = [...document.querySelectorAll("[data-magnetic]")].map((el) => ({
    el,
    label: el.querySelector("[data-magnetic-label]"),
    x: 0,
    y: 0,
  }));
  if (!items.length) return;

  let pointer = null;
  let frame = null;

  function getTarget(item) {
    if (!pointer || !allowed.matches) return { x: 0, y: 0 };

    // measure from the resting position, not the shifted one
    const rect = item.el.getBoundingClientRect();
    const dx = pointer.x - (rect.left - item.x + rect.width / 2);
    const dy = pointer.y - (rect.top - item.y + rect.height / 2);

    // distance from the button's edge, 0 when the cursor is over it
    const gap = Math.hypot(
      Math.max(Math.abs(dx) - rect.width / 2, 0),
      Math.max(Math.abs(dy) - rect.height / 2, 0)
    );
    const pull = STRENGTH * Math.max(1 - gap / RADIUS, 0);
    return { x: dx * pull, y: dy * pull };
  }

  function shift(el, x, y) {
    el.style.translate = x || y ? `${x}px ${y}px` : "";
  }

  function tick() {
    frame = null;
    let moving = false;

    const targets = items.map(getTarget);
    items.forEach((item, i) => {
      const target = targets[i];
      const settled = Math.hypot(target.x - item.x, target.y - item.y) < 0.1;
      item.x = settled ? target.x : item.x + (target.x - item.x) * EASE;
      item.y = settled ? target.y : item.y + (target.y - item.y) * EASE;
      shift(item.el, item.x, item.y);
      // the label already moves with the button, so this is added on top
      if (item.label) shift(item.label, item.x * LABEL_EXTRA, item.y * LABEL_EXTRA);
      if (!settled) moving = true;
    });

    if (moving) wake();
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
