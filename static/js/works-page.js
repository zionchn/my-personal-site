// Works page: fades the title and the line under it in, and slides the filter chips and the
// cards in from the left. Cards further down slide in when they're scrolled to.
// works.html adds "works-page-intro" to <html> to hide all of it before it's drawn,
// and leaves it off for visitors who asked for less motion or already saw it this session
(function () {
  const FADE_TIME = 450;    // the title and the line under it, in ms
  const LEAD = 180;         // how long they have to themselves before things slide in

  const SLIDE_TIME = 800;   // how long one slide takes, in ms
  const CHIP_GAP = 55;      // time between one chip and the next
  const CARD_GAP = 130;     // time between one card and the next
  const CHIP_FROM = 120;    // how far to the left they start, in px
  const CARD_FROM = 400;

  const root = document.documentElement;
  const CLASS = "works-page-intro";
  const title = document.querySelector(".page-title");
  const intro = document.querySelector(".page-intro");
  const chips = [...document.querySelectorAll(".filter-chip")];
  const cards = [...document.querySelectorAll(".works-card")];
  if (!root.classList.contains(CLASS) || !title || !intro) return;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function fadeIn(el) {
    el.classList.add("is-shown");
    el.animate({ opacity: [0, getComputedStyle(el).opacity] }, { duration: FADE_TIME, easing: "ease-out" });
  }

  // from the left, slowing down until it's in place, without going past it
  function slideIn(el, delay, from) {
    el.classList.add("is-in");
    return el.animate([
      { transform: `translateX(-${from}px)`, opacity: 0 },
      { opacity: 1, offset: 0.5 },
      { transform: "none", opacity: 1 },
    ], { duration: SLIDE_TIME, delay, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "backwards" }).finished.catch(() => {});
  }

  let leftToShow = cards.length;
  function cardDone() {
    leftToShow--;
    if (leftToShow <= 0) root.classList.remove(CLASS);
  }

  // cards not on screen yet wait until they're scrolled to
  let waiting = [];
  let checkQueued = false;
  function checkWaiting() {
    checkQueued = false;
    let batch = 0;
    waiting = waiting.filter((card) => {
      if (card.classList.contains("is-in")) { // a filter already brought it in (works-filter.js)
        cardDone();
        return false;
      }
      if (card.hidden) return true;
      const box = card.getBoundingClientRect();
      if (box.bottom <= 0) { // jumped past it in one go, so it was never seen: just show it
        card.classList.add("is-in");
        cardDone();
        return false;
      }
      if (box.top > window.innerHeight * 0.9) return true;
      slideIn(card, batch++ * CARD_GAP, CARD_FROM).then(cardDone);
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
    try { sessionStorage.setItem("worksPageIntroPlayed", "yes"); } catch (e) {}

    fadeIn(title);
    fadeIn(intro);
    await wait(LEAD);

    chips.forEach((chip, i) => slideIn(chip, i * CHIP_GAP, CHIP_FROM));

    const start = chips.length * CHIP_GAP * 0.6;
    let shown = 0;
    for (const card of cards) {
      const onScreen = !card.hidden && card.getBoundingClientRect().top < window.innerHeight;
      if (onScreen) slideIn(card, start + shown++ * CARD_GAP, CARD_FROM).then(cardDone);
      else waiting.push(card);
    }
    if (!cards.length) root.classList.remove(CLASS);
    if (waiting.length) {
      window.addEventListener("scroll", queueCheck, { passive: true });
      queueCheck(); // in case the page was scrolled in the meantime
    }
  }

  // whatever goes wrong, never leave the page with something hidden
  play().catch(() => {
    window.removeEventListener("scroll", queueCheck);
    root.classList.remove(CLASS);
  });
})();
