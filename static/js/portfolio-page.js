// Portfolio page: types the title and the line under it, then throws the filter chips and the
// cards in from below the screen. Cards further down are thrown in when they're scrolled to.
// portfolio.html adds "portfolio-page-intro" to <html> to hide all of it before it's drawn,
// and leaves it off for visitors who asked for less motion or already saw it this session
(function () {
  const TITLE_SPEED = 65;   // average time per letter, in ms
  const INTRO_SPEED = 18;   // the sentence is long, so it goes faster
  const PAUSE = 250;        // between the title and the sentence
  const CARET_LINGER = 900; // the caret keeps blinking this long while things fly in

  const THROW_TIME = 950;   // how long one throw takes, in ms
  const CHIP_GAP = 55;      // time between one chip and the next
  const CARD_GAP = 130;     // time between one card and the next
  const MIN_DROP = 220;     // the shortest distance anything is thrown from, in px
  const SPIN = 7;           // most a card is tilted when it's thrown, in degrees

  const root = document.documentElement;
  const CLASS = "portfolio-page-intro";
  const title = document.querySelector(".page-title");
  const intro = document.querySelector(".page-intro");
  const chips = [...document.querySelectorAll(".filter-chip")];
  const cards = [...document.querySelectorAll(".portfolio-card")];
  if (!root.classList.contains(CLASS) || !title || !intro) return;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const random = (min, max) => min + Math.random() * (max - min);

  async function typeLine(el, speed) {
    const typing = typeText(el, { speed });
    el.classList.add("is-typing"); // the letters are hidden one by one now, so show the line
    return typing;
  }

  // flies up from below the bottom of the screen, overshoots a little and settles
  function throwIn(el, delay, spin) {
    const top = el.getBoundingClientRect().top;
    const drop = Math.max(window.innerHeight - top, 0) + MIN_DROP;
    const tilt = spin * (Math.random() < 0.5 ? -1 : 1) * random(0.5, 1);
    el.classList.add("is-thrown");
    return el.animate([
      { transform: `translateY(${drop}px) rotate(${tilt}deg)`, opacity: 0, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      { transform: `translateY(-14px) rotate(${-tilt * 0.15}deg)`, opacity: 1, offset: 0.7, easing: "ease-in-out" },
      { transform: "none", opacity: 1 },
    ], { duration: THROW_TIME, delay, fill: "backwards" }).finished.catch(() => {});
  }

  let leftToThrow = cards.length;
  function cardDone() {
    leftToThrow--;
    if (leftToThrow <= 0) root.classList.remove(CLASS);
  }

  // cards not on screen yet wait until they're scrolled to
  let waiting = [];
  let checkQueued = false;
  function checkWaiting() {
    checkQueued = false;
    let batch = 0;
    waiting = waiting.filter((card) => {
      if (card.classList.contains("is-thrown")) { // a filter already brought it in (portfolio-filter.js)
        cardDone();
        return false;
      }
      if (card.hidden) return true;
      const box = card.getBoundingClientRect();
      if (box.bottom <= 0) { // jumped past it in one go, so it was never seen: just show it
        card.classList.add("is-thrown");
        cardDone();
        return false;
      }
      if (box.top > window.innerHeight * 0.9) return true;
      throwIn(card, batch++ * CARD_GAP, SPIN).then(cardDone);
      return false;
    });
    if (!waiting.length) window.removeEventListener("scroll", queueCheck);
  }
  function queueCheck() {
    if (checkQueued) return;
    checkQueued = true;
    requestAnimationFrame(checkWaiting);
  }

  async function play() {
    try { sessionStorage.setItem("portfolioPageIntroPlayed", "yes"); } catch (e) {}

    const finishTitle = await typeLine(title, TITLE_SPEED);
    await wait(PAUSE);
    finishTitle();
    const finishIntro = await typeLine(intro, INTRO_SPEED);
    setTimeout(finishIntro, CARET_LINGER);

    chips.forEach((chip, i) => throwIn(chip, i * CHIP_GAP, 0));

    const start = chips.length * CHIP_GAP * 0.6;
    let shown = 0;
    for (const card of cards) {
      const onScreen = !card.hidden && card.getBoundingClientRect().top < window.innerHeight;
      if (onScreen) throwIn(card, start + shown++ * CARD_GAP, SPIN).then(cardDone);
      else waiting.push(card);
    }
    if (!cards.length) root.classList.remove(CLASS);
    if (waiting.length) {
      window.addEventListener("scroll", queueCheck, { passive: true });
      queueCheck(); // in case the page was scrolled while the title was typing
    }
  }

  // whatever goes wrong, never leave the page with something hidden
  play().catch(() => {
    window.removeEventListener("scroll", queueCheck);
    root.classList.remove(CLASS);
  });
})();
