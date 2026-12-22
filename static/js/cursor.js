// The site's own cursor is set in style.css ("Cursor"). This adds what happens when it clicks:
// the arrow presses down and springs back, a few short rays flick out from its tip, and there's a soft tick.
// A real cursor can't be animated, so for a moment it's hidden and a copy of it takes its place.
// Mouse only: a finger has no cursor. Visitors who asked for less motion just get the tick
(function () {
  const VOLUME = 0.06;      // of the tick, from 0 (silent) to 1
  const PRESS_TIME = 70;    // the arrow going down, in ms
  const RELEASE_TIME = 220; // and springing back
  const PRESSED = 0.78;     // how small it gets
  const RAYS_TIME = 380;

  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- the arrow ----------

  const arrow = document.createElement("span");
  arrow.className = "cursor-arrow"; // hidden until a click, but its picture is loaded and ready
  arrow.setAttribute("aria-hidden", "true");
  document.body.append(arrow);

  let pressing = null; // the press-down animation, while the button is held
  let run = 0;         // goes up on every click, so an older one knows it's been replaced

  function follow(event) {
    arrow.style.translate = `${event.clientX}px ${event.clientY}px`;
  }

  function press(event) {
    run++;
    follow(event);
    root.classList.add("is-clicking"); // swaps the real cursor for the copy
    arrow.getAnimations().forEach((animation) => animation.cancel());
    pressing = arrow.animate({ scale: [1, PRESSED] }, { duration: PRESS_TIME, easing: "ease-out", fill: "forwards" });
  }

  async function release() {
    if (!pressing) return;
    const mine = run;
    const down = pressing;
    pressing = null;
    await down.finished.catch(() => {}); // a quick click still goes all the way down first
    if (mine !== run) return;
    const up = arrow.animate({ scale: [PRESSED, 1.08, 1] }, { duration: RELEASE_TIME, easing: "ease-out" });
    down.cancel();
    await up.finished.catch(() => {});
    if (mine === run) stop();
  }

  // straight back to the real cursor
  function stop() {
    run++;
    pressing = null;
    root.classList.remove("is-clicking");
    arrow.getAnimations().forEach((animation) => animation.cancel());
  }

  // ---------- the rays ----------

  // short lines around the tip, everywhere but under the arrow itself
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

  // a small, dry tick, made in the browser so there's no sound file: a tone that drops very fast
  // for the body of the click, and a speck of hiss for the snap. Over in about 1/25 of a second.
  // It plays as the button goes down, so it's heard even when the click leaves the page
  let audio = null;
  let hiss = null;

  function playTick() {
    const now = audio.currentTime;

    const tone = audio.createOscillator();
    const toneVolume = audio.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(1300, now);
    tone.frequency.exponentialRampToValueAtTime(380, now + 0.02);
    toneVolume.gain.setValueAtTime(0, now);
    toneVolume.gain.linearRampToValueAtTime(VOLUME, now + 0.002); // eased in, so it doesn't snap
    toneVolume.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    tone.connect(toneVolume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.045);

    if (!hiss) {
      hiss = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.012), audio.sampleRate);
      const samples = hiss.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
    }
    const snap = audio.createBufferSource();
    const highOnly = audio.createBiquadFilter();
    const snapVolume = audio.createGain();
    snap.buffer = hiss;
    highOnly.type = "highpass";
    highOnly.frequency.value = 2600;
    snapVolume.gain.value = VOLUME * 0.3;
    snap.connect(highOnly).connect(snapVolume).connect(audio.destination);
    snap.start(now);
  }

  function tick() {
    if (root.dataset.sound === "off") return; // the speaker button (sound.js)
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "running") playTick();
      else audio.resume().then(playTick).catch(() => {}); // the first click on a page wakes the sound up
    } catch (e) {} // no sound here: the rest still works
  }

  document.addEventListener("sound:on", tick); // so they hear what they just turned on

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
    tick();
    if (calm.matches) return;
    flick(event);
    // where the cursor isn't the arrow (typing, or a busy button), it shouldn't turn into one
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
