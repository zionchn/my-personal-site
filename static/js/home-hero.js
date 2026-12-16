// Home hero: types "Hi!", deletes it, and types "I'm Zion Chukwunelo", where the "I'm"
// fades away during the last name. On phones there's no room for that, so it's "Hi", then
// "I am", then the name, each replacing the one before. The role and the summary come next. Then the caret drops
// down, stretches open into the button, and the button's label is typed in.
// index.html adds "home-intro" to <html> to hide them until it's their turn,
// and leaves it off for visitors who asked for less motion or already saw it this session
(function () {
  const NAME_SPEED = 75;    // average time per letter, in ms
  const DELETE_SPEED = 60;
  const HI_HOLD = 700;      // how long "Hi!" (and "I am" on phones) stays up
  const GLIDE_TIME = 700;   // how long "I'm" takes to fade while the name moves to the middle
  const ROLE_SPEED = 55;
  const SUMMARY_SPEED = 25; // it's long, so it goes faster
  const LABEL_SPEED = 45;
  const PAUSE = 250;        // between one line and the next
  const OPEN_TIME = 550;    // how long the caret takes to become the button

  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  if (!hero || !root.classList.contains("home-intro")) return;

  try { sessionStorage.setItem("homeIntroPlayed", "yes"); } catch (e) {}

  const button = hero.querySelector(".btn");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function typeLine(el, speed) {
    const finish = await typeText(el, { speed });
    await wait(PAUSE);
    finish();
  }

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
    await typeText(word, { speed: NAME_SPEED * 1.5 });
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

    if (mobile) {
      await typeAndDelete(name, "Hi");
      await typeAndDelete(name, "I am");
    } else {
      await typeAndDelete(name, "Hi!");

      // "I'm" hangs off the left of the name, so removing it doesn't move anything
      const line = addSpan(name, "intro-name", "");
      line.setAttribute("aria-hidden", "true");
      const im = addSpan(line, "intro-im", "I’m ");
      const first = addSpan(line, "intro-part", `${firstName} `);
      const last = addSpan(line, "intro-part", rest.join(" "));

      // start with "I'm Zion" in the middle of the screen
      const shift = (last.offsetWidth + im.offsetWidth) / 2;
      line.style.translate = `${shift}px`;

      (await typeText(im, { speed: NAME_SPEED }))();
      (await typeText(first, { speed: NAME_SPEED }))();

      im.style.opacity = 0;
      im.animate({ opacity: [1, 0] }, { duration: GLIDE_TIME * 0.7 });
      line.style.translate = "";
      const glide = line.animate({ translate: [`${shift}px`, "0px"] },
                                 { duration: GLIDE_TIME, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
      await Promise.all([typeText(last, { speed: NAME_SPEED }), glide.finished]);
      await wait(PAUSE);
    }

    name.classList.remove("is-intro");
    name.replaceChildren(fullName);
    if (mobile) await typeLine(name, NAME_SPEED);
  }

  async function openButton() {
    const middle = button.offsetWidth / 2 - 1;
    const caret = `inset(10px ${middle}px round 0px)`; // only a 2px line of the button shows
    button.style.clipPath = caret;

    // the letters go in before the button shows, so the label isn't there too early
    const label = typeText(button.querySelector("[data-magnetic-label]"), { speed: LABEL_SPEED, startAfter: 600 + OPEN_TIME });
    button.style.visibility = "visible";

    await button.animate({ opacity: [1, 0, 1] }, { duration: 300, iterations: 2, easing: "steps(2, jump-none)" }).finished;
    button.style.clipPath = "";
    button.animate({ clipPath: [caret, "inset(0px 0px round 23px)"] },
                   { duration: OPEN_TIME, easing: "cubic-bezier(0.7, 0, 0.2, 1)" });
    // a tiny bounce once it's open
    button.animate({ scale: [1, 1, 1.06, 1], offset: [0, 0.6, 0.8, 1] }, { duration: OPEN_TIME * 1.4 });

    const finish = await label;
    await wait(PAUSE * 2);
    finish();
  }

  async function play() {
    await typeName(hero.querySelector(".hero-name"));
    await typeLine(hero.querySelector(".hero-role"), ROLE_SPEED);
    await typeLine(hero.querySelector(".hero-summary"), SUMMARY_SPEED);
    await openButton();
  }

  // whatever happens, never leave the page with something hidden
  play().finally(() => root.classList.remove("home-intro"));
})();
