// Home hero: types "Hi!", deletes it, and types "I'm Zion Chukwunelo", where the "I'm"
// fades away during the last name. Phones have no room for both, so there the name pushes the "I'm"
// out to the left, letter by letter, as it's typed.
// The role, the summary and "Open to work" fade in, then the caret drops down, stretches open into the button, and
// the button's label is typed in. About 4 seconds in all, and clicking, scrolling or pressing a key
// skips to the end.
// index.html adds "home-intro" to <html> to hide them until it's their turn,
// and leaves it off for visitors who asked for less motion or already saw it this session
(function () {
  const NAME_SPEED = 65;    // average time per letter, in ms
  const DELETE_SPEED = 45;
  const HI_HOLD = 550;      // how long "Hi!" stays up
  const GLIDE_TIME = 650;   // how long "I'm" takes to fade while the name moves to the middle
  const PUSH_TIME = 140;    // phones: how long one letter's push on the "I'm" takes
  const LABEL_SPEED = 38;
  const PAUSE = 130;        // between one step and the next
  const FADE_TIME = 550;    // the role, the summary and "Open to work"
  const BLINK_TIME = 300;   // the caret blinks once where the button will be...
  const OPEN_TIME = 520;    // ...and takes this long to become the button

  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  if (!hero || !root.classList.contains("home-intro")) return;

  try { sessionStorage.setItem("homeIntroPlayed", "yes"); } catch (e) {}

  const button = hero.querySelector(".btn");

  // ---------- skipping ----------

  // once skipped, every wait is over at once and every animation jumps to its end, so the rest of
  // the intro runs through before the next frame is drawn
  const SKIP_ON = ["pointerdown", "keydown", "wheel", "touchmove"];
  const running = [];
  let isSkipped = false;
  let endWaits;
  const skipped = new Promise((resolve) => { endWaits = resolve; });

  function skip() {
    isSkipped = true;
    endWaits();
    running.forEach((animation) => animation.finish());
  }

  const wait = (ms) => Promise.race([new Promise((resolve) => setTimeout(resolve, ms)), skipped]);

  function animate(el, keyframes, options) {
    const animation = el.animate(keyframes, options);
    if (isSkipped) animation.finish();
    else running.push(animation);
    return animation.finished;
  }

  // ---------- the steps ----------

  function addSpan(parent, className, text) {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    parent.append(span);
    return span;
  }

  async function typeAndDelete(name, text) {
    const word = addSpan(name, "intro-word", text);
    word.setAttribute("aria-hidden", "true");
    await typeText(word, { speed: NAME_SPEED * 1.5, skip: skipped });
    await wait(HI_HOLD);

    // backspace: the caret moves to the letter before
    const letters = [...word.querySelectorAll(".type-letter")];
    while (letters.length) {
      letters.pop().classList.remove("is-typed", "has-caret");
      if (letters.length) letters.at(-1).classList.add("has-caret");
      await wait(DELETE_SPEED);
    }
    word.remove();
    await wait(PAUSE);
  }

  // phones: "I'm" is typed in the middle, then each letter of the name shoves it to the left, until
  // it's gone and the name is in the middle. Returns false if the name doesn't fit on one line
  async function pushIn(name, fullName) {
    const line = addSpan(name, "intro-name", "");
    line.setAttribute("aria-hidden", "true");
    const im = addSpan(line, "intro-im", "I’m ");
    const whole = addSpan(line, "intro-part", fullName);
    const width = whole.offsetWidth;
    if (width > name.offsetWidth + 1) {
      line.remove();
      return false;
    }

    const start = (width + im.offsetWidth) / 2; // puts "I'm" in the middle of the screen
    line.style.translate = `${start}px`;
    (await typeText(im, { speed: NAME_SPEED, skip: skipped }))();

    line.style.transition = `translate ${PUSH_TIME}ms ease-out`;
    im.style.transition = `opacity ${PUSH_TIME}ms linear`;
    await typeText(whole, {
      speed: NAME_SPEED,
      skip: skipped,
      onLetter(letter) {
        const typed = (letter.offsetLeft + letter.offsetWidth) / width; // from 0 to 1
        line.style.translate = `${start * (1 - typed)}px`;
        im.style.opacity = Math.min(1, Math.max(0, 1 - (typed - 0.2) / 0.5)); // gone before the screen's edge
      },
    });
    await wait(PUSH_TIME + PAUSE);
    return true;
  }

  async function typeName(name) {
    const fullName = name.textContent.trim();
    const [firstName, ...rest] = fullName.split(" ");
    const mobile = window.matchMedia("(max-width: 768px)").matches; // same as style.css

    // the real name stays in place, invisible, so the hero keeps its size
    const real = document.createElement("span");
    real.className = "intro-real-name";
    real.append(...name.childNodes);
    name.append(real);
    name.classList.add("is-intro");
    name.style.visibility = "visible";

    await typeAndDelete(name, "Hi!");

    const pushed = mobile && await pushIn(name, fullName);
    if (!mobile) {
      // "I'm" hangs off the left of the name, so removing it doesn't move anything
      const line = addSpan(name, "intro-name", "");
      line.setAttribute("aria-hidden", "true");
      const im = addSpan(line, "intro-im", "I’m ");
      const first = addSpan(line, "intro-part", `${firstName} `);
      const last = addSpan(line, "intro-part", rest.join(" "));

      // start with "I'm Zion" in the middle of the screen
      const shift = (last.offsetWidth + im.offsetWidth) / 2;
      line.style.translate = `${shift}px`;

      (await typeText(im, { speed: NAME_SPEED, skip: skipped }))();
      (await typeText(first, { speed: NAME_SPEED, skip: skipped }))();

      im.style.opacity = 0;
      animate(im, { opacity: [1, 0] }, { duration: GLIDE_TIME * 0.7 });
      line.style.translate = "";
      const glide = animate(line, { translate: [`${shift}px`, "0px"] },
                            { duration: GLIDE_TIME, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
      await Promise.all([typeText(last, { speed: NAME_SPEED, skip: skipped }), glide]);
      await wait(PAUSE);
    }

    name.classList.remove("is-intro");
    name.replaceChildren(fullName);
    if (mobile && !pushed) { // very narrow phones, where the name takes two lines: just type it
      const finish = await typeText(name, { speed: NAME_SPEED, skip: skipped });
      await wait(PAUSE);
      finish();
    }
  }

  function fadeIn(el) {
    const opacity = getComputedStyle(el).opacity; // some of these are a little see-through
    el.style.visibility = "visible";
    return animate(el, { opacity: [0, opacity] }, { duration: FADE_TIME, easing: "ease-out" });
  }

  async function openButton() {
    const middle = button.offsetWidth / 2 - 1;
    const caret = `inset(10px ${middle}px round 0px)`; // only a 2px line of the button shows
    button.style.clipPath = caret;

    // the letters go in before the button shows, so the label isn't there too early
    const label = typeText(button.querySelector("[data-magnetic-label]"),
                           { speed: LABEL_SPEED, startAfter: BLINK_TIME + OPEN_TIME * 0.6, skip: skipped });
    button.style.visibility = "visible";

    await animate(button, { opacity: [1, 0, 1] }, { duration: BLINK_TIME, easing: "steps(2, jump-none)" });
    button.style.clipPath = "";
    animate(button, { clipPath: [caret, "inset(0px 0px round 23px)"] },
            { duration: OPEN_TIME, easing: "cubic-bezier(0.7, 0, 0.2, 1)" });
    // a tiny bounce once it's open
    animate(button, { scale: [1, 1, 1.06, 1], offset: [0, 0.6, 0.8, 1] }, { duration: OPEN_TIME * 1.4 });

    const finish = await label;
    await wait(PAUSE * 2);
    finish();
  }

  async function play() {
    await typeName(hero.querySelector(".hero-name"));
    fadeIn(hero.querySelector(".hero-role"));
    fadeIn(hero.querySelector(".hero-summary"));
    fadeIn(hero.querySelector(".hero-status"));
    await wait(PAUSE * 2);
    await openButton();
  }

  SKIP_ON.forEach((type) => window.addEventListener(type, skip, { passive: true }));

  // whatever happens, never leave the page with something hidden
  play().finally(() => {
    SKIP_ON.forEach((type) => window.removeEventListener(type, skip));
    root.classList.remove("home-intro");
  });
})();
