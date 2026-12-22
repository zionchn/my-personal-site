// Home page: the project pictures start out joined into one block. When the visitor
// scrolls to them they drift apart, each in its own random way, into their places in the layout,
// and their titles fade in underneath.
// Plays once per session, and not for visitors who asked for less motion
(function () {
  const HOLD = 450;         // how long they stay joined once they're on screen, in ms
  const MOVE_TIME = 1000;   // roughly how long each one takes...
  const TIME_SPREAD = 500;  // ...plus up to this much more
  const MAX_DELAY = 400;    // they don't all set off together
  const WANDER = 34;        // how far off course one can drift on the way, in px
  const TILT = 3;           // and how far it can tip over, in degrees
  const KEY = "projectTilesPlayed";

  const collage = document.querySelector(".project-collage");
  if (!collage || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  try { if (sessionStorage.getItem(KEY) === "yes") return; } catch (e) {}

  let tiles = []; // the pictures' frames; the titles under them stay put
  const around = (max) => (Math.random() * 2 - 1) * max; // random, from -max to max
  let joined = []; // for each tile: how to move and stretch it so the gaps close

  function join() {
    tiles.forEach((tile) => { tile.style.transform = tile.style.borderRadius = ""; });
    // phones only show the first few, so leave out the hidden ones
    tiles = [...collage.querySelectorAll(".project-tile-frame")].filter((tile) => tile.offsetWidth > 0);
    const box = collage.getBoundingClientRect();
    const rects = tiles.map((tile) => tile.getBoundingClientRect());

    // group the tiles into the rows they're on, which differ between desktop and mobile
    const rows = [];
    rects.forEach((rect, i) => {
      const row = rows.find((r) => Math.abs(r.top - rect.top) < 2);
      if (row) row.items.push(i);
      else rows.push({ top: rect.top, height: rect.height, items: [i] });
    });

    // stack the rows in the middle of the collage, and stretch the tiles just enough to close the gaps
    // between them. No stretching downwards: there's a title under each one, so it'd show
    let y = box.top + (box.height - rows.reduce((sum, row) => sum + row.height, 0)) / 2;
    for (const row of rows) {
      const scaleX = box.width / row.items.reduce((sum, i) => sum + rects[i].width, 0);
      let x = box.left;
      for (const i of row.items) {
        const rect = rects[i];
        const width = rect.width * scaleX;
        joined[i] = {
          x: x + width / 2 - (rect.left + rect.width / 2),
          y: y + row.height / 2 - (rect.top + rect.height / 2),
          // 1px extra, so no hairline shows between them
          scaleX: (width + 1) / rect.width,
          scaleY: (row.height + 1) / rect.height,
        };
        x += width;
      }
      y += row.height;
    }
    tiles.forEach((tile, i) => {
      tile.style.transform = toTransform(joined[i]);
      tile.style.borderRadius = "0";
    });
  }

  function toTransform({ x, y, scaleX, scaleY }, tilt = 0) {
    return `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${scaleX}, ${scaleY})`;
  }

  function open() {
    collage.classList.remove("is-joined"); // the titles come in (style.css)
    tiles.forEach((tile, i) => {
      const from = joined[i];
      const detour = {
        x: from.x * 0.4 + around(WANDER),
        y: from.y * 0.4 + around(WANDER),
        scaleX: 1 + (from.scaleX - 1) * 0.3,
        scaleY: 1 + (from.scaleY - 1) * 0.3,
      };
      tile.style.transform = "";
      tile.style.borderRadius = "";
      tile.style.zIndex = Math.ceil(Math.random() * 5); // who passes over whom
      tile.animate([
        { transform: toTransform(from), borderRadius: "0px", easing: "cubic-bezier(0.5, 0, 0.5, 1)" },
        { transform: toTransform(detour, around(TILT)), offset: 0.3 + Math.random() * 0.2, easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
        { transform: "none" },
      ], {
        duration: MOVE_TIME + Math.random() * TIME_SPREAD,
        delay: Math.random() * MAX_DELAY,
        fill: "backwards", // stay joined until it's time to go
      }).finished.finally(() => { tile.style.zIndex = ""; });
    });
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  collage.classList.add("is-joined");
  join();
  window.addEventListener("resize", join);

  const observer = new IntersectionObserver(async (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    try { sessionStorage.setItem(KEY, "yes"); } catch (e) {}

    // don't open empty boxes: give the pictures a moment to load
    const pictures = tiles.map((tile) => tile.querySelector("img"));
    await Promise.race([Promise.allSettled(pictures.map((img) => img.decode())), wait(2500)]);
    await wait(HOLD);

    window.removeEventListener("resize", join);
    open();
  }, { threshold: 0.35 });
  observer.observe(collage);
})();
