// Home page: types a section's heading and the paragraph under it (if it has one), once the visitor scrolls to them.
// index.html adds "portfolio-waiting", "tech-stacks-waiting" and "lets-work-waiting" to <html> to hide them until then,
// and leaves them off for visitors who asked for less motion or already saw them this session
(function () {
  const HEADING_SPEED = 65;   // average time per letter, in ms
  const PARAGRAPH_SPEED = 20; // it's long, so it goes faster
  const PAUSE = 250;          // between the two
  const CARET_LINGER = 1200;  // how long the caret keeps blinking at the end

  const root = document.documentElement;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function typeLine(el, speed, pause) {
    const typing = typeText(el, { speed });
    el.classList.add("is-typing"); // the letters are hidden one by one now, so show the line
    const finish = await typing;
    await wait(pause);
    finish();
  }

  // name: the start of the section's class names, like "portfolio" in .portfolio-heading
  function setUp(name, playedKey) {
    const waiting = `${name}-waiting`;
    const heading = document.querySelector(`.${name}-heading`);
    const paragraph = document.querySelector(`.${name}-intro`);
    if (!heading || !root.classList.contains(waiting)) return;

    async function play() {
      try { sessionStorage.setItem(playedKey, "yes"); } catch (e) {}
      if (!paragraph) return typeLine(heading, HEADING_SPEED, CARET_LINGER);
      await typeLine(heading, HEADING_SPEED, PAUSE);
      await typeLine(paragraph, PARAGRAPH_SPEED, CARET_LINGER);
    }

    // start once the heading is a little way up the screen, not right at the bottom edge
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      // whatever happens, never leave the page with something hidden
      play().finally(() => root.classList.remove(waiting));
    }, { rootMargin: "0px 0px -15% 0px" });
    observer.observe(heading);
  }

  setUp("portfolio", "portfolioIntroPlayed");
  setUp("tech-stacks", "techStacksIntroPlayed");
  setUp("lets-work", "letsWorkIntroPlayed");
})();
