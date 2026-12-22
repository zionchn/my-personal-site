// Home page: fades a section's heading in, once the visitor scrolls to it. Only the hero types, so
// it stays the one big moment.
// index.html adds "works-waiting", "about-brief-waiting", "tech-stacks-waiting" and "lets-work-waiting" to <html> to hide them until then,
// and leaves them off for visitors who asked for less motion or already saw them this session
(function () {
  const FADE_TIME = 450; // in ms

  const root = document.documentElement;

  // name: the start of the section's class names, like "works" in .works-heading
  function setUp(name, playedKey) {
    const waiting = `${name}-waiting`;
    const heading = document.querySelector(`.${name}-heading`);
    if (!heading || !root.classList.contains(waiting)) return;

    // start once the heading is a little way up the screen, not right at the bottom edge
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      try { sessionStorage.setItem(playedKey, "yes"); } catch (e) {}
      root.classList.remove(waiting);
      heading.animate({ opacity: [0, getComputedStyle(heading).opacity] }, { duration: FADE_TIME, easing: "ease-out" });
    }, { rootMargin: "0px 0px -15% 0px" });
    observer.observe(heading);
  }

  setUp("works", "worksIntroPlayed");
  setUp("about-brief", "aboutBriefIntroPlayed");
  setUp("tech-stacks", "techStacksIntroPlayed");
  setUp("lets-work", "letsWorkIntroPlayed");
})();
