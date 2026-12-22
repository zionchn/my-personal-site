// The site's own cursor is set in style.css ("Cursor"): an arrow, or a hand over anything clickable.
// This adds what happens when it clicks: it presses down and springs back, a few short rays flick out from its tip, and there's a bubbly pop.
// A real cursor can't be animated, so for a moment it's hidden and a copy of it takes its place.
// Mouse only: a finger has no cursor. Visitors who asked for less motion just get the pop
(function () {
  const VOLUME = 0.15;      // of the pop, from 0 (silent) to 1
  const PRESS_TIME = 70;    // the cursor going down, in ms
  const RELEASE_TIME = 220; // and springing back
  const PRESSED = 0.78;     // how small it gets
  const RAYS_TIME = 380;

  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- the arrow (or hand) ----------

  const copy = document.createElement("span");
  copy.className = "cursor-copy"; // hidden until a click, but its pictures are loaded and ready
  copy.setAttribute("aria-hidden", "true");
  document.body.append(copy);

  let pressing = null; // the press-down animation, while the button is held
  let run = 0;         // goes up on every click, so an older one knows it's been replaced

  function follow(event) {
    copy.style.translate = `${event.clientX}px ${event.clientY}px`;
  }

  function press(event) {
    run++;
    follow(event);
    copy.classList.toggle("is-hand", getComputedStyle(event.target).cursor.includes("clicker")); // whichever is showing
    root.classList.add("is-clicking"); // swaps the real cursor for the copy
    copy.getAnimations().forEach((animation) => animation.cancel());
    pressing = copy.animate({ scale: [1, PRESSED] }, { duration: PRESS_TIME, easing: "ease-out", fill: "forwards" });
  }

  async function release() {
    if (!pressing) return;
    const mine = run;
    const down = pressing;
    pressing = null;
    await down.finished.catch(() => {}); // a quick click still goes all the way down first
    if (mine !== run) return;
    const up = copy.animate({ scale: [PRESSED, 1.08, 1] }, { duration: RELEASE_TIME, easing: "ease-out" });
    down.cancel();
    await up.finished.catch(() => {});
    if (mine === run) stop();
  }

  // straight back to the real cursor
  function stop() {
    run++;
    pressing = null;
    root.classList.remove("is-clicking");
    copy.getAnimations().forEach((animation) => animation.cancel());
  }

  // ---------- the rays ----------

  // short lines around the tip, everywhere but under the cursor itself
  const RAYS = '<svg viewBox="-24 -24 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">'
    + [-30, -75, -120, -165, -210].map((angle) => `<path d="M10 0h5.6" transform="rotate(${angle - 15})"/>`).join("") + "</svg>";

  function flick(event) {
    const rays = document.createElement("span");
    rays.className = "cursor-rays";
    rays.setAttribute("aria-hidden", "true");
    rays.innerHTML = RAYS;
    rays.style.translate = `${event.clientX}px ${event.clientY}px`;
    document.body.append(rays);
    rays.animate([
      { scale: 0.35, opacity: 1, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
      { scale: 1, opacity: 1, offset: 0.5 },
      { scale: 1.15, opacity: 0 },
    ], { duration: RAYS_TIME }).finished.catch(() => {}).then(() => rays.remove());
  }

  // ---------- the sound ----------

  // a bubble popping, made in the browser so there's no sound file: a short, round tone whose pitch
  // rises a little (that's what makes it sound like a bubble: the further it rises, the bubblier).
  // Add another line to BUBBLES for a second droplet behind it.
  // Every click is pitched a little differently, so a few in a row sound like bubbles, not a machine.
  // It plays as the button goes down, so it's heard even when the click leaves the page
  const BUBBLES = [
    { start: 0, from: 520, to: 820, length: 0.055, loudness: 1 },
  ];
  let audio = null;

  function playPop() {
    const pitch = 0.9 + Math.random() * 0.25;
    for (const { start, from, to, length, loudness } of BUBBLES) {
      const at = audio.currentTime + start;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = "sine";
      tone.frequency.setValueAtTime(from * pitch, at);
      tone.frequency.exponentialRampToValueAtTime(to * pitch, at + length * 0.7);
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(VOLUME * loudness, at + 0.006); // eased in, so it's round, not clicky
      volume.gain.exponentialRampToValueAtTime(0.0001, at + length);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + length + 0.01);
    }
  }

  function pop() {
    if (root.dataset.sound === "off") return; // the speaker button (sound.js)
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "running") playPop();
      else audio.resume().then(playPop).catch(() => {}); // the first click on a page wakes the sound up
    } catch (e) {} // no sound here: the rest still works
  }

  document.addEventListener("sound:on", pop); // so they hear what they just turned on

  // ---------- clicks ----------

  // pressing a scrollbar isn't a click on the page, and browsers don't say when it's let go
  function onScrollbar({ target, clientX, clientY, offsetX, offsetY }) {
    if (clientX >= root.clientWidth || clientY >= root.clientHeight) return true;
    if (target === root || !target.clientWidth) return false;
    return target.scrollHeight > target.clientHeight && offsetX > target.clientWidth
        || target.scrollWidth > target.clientWidth && offsetY > target.clientHeight;
  }

  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || onScrollbar(event)) return;
    pop();
    if (calm.matches) return;
    flick(event);
    // where the cursor isn't mine (typing, or a busy button), it shouldn't turn into it
    if (!event.target.closest("input, textarea, [contenteditable], :disabled")) press(event);
  }, { capture: true });

  window.addEventListener("pointermove", (event) => {
    if (!root.classList.contains("is-clicking")) return;
    follow(event);
    if (pressing && !(event.buttons & 1)) release(); // let go somewhere we weren't told about
  }, { capture: true, passive: true });

  window.addEventListener("pointerup", release, { capture: true });
  for (const type of ["pointercancel", "contextmenu", "blur", "pagehide"]) window.addEventListener(type, stop);
})();
