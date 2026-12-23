// Home page: slides the project cards in from the right the first time they're seen, so it's clear
// there's more that way. The films on them are played by film-player.js.
// Without JavaScript it's still a strip you can swipe
(function () {
  const SLIDE_IN = 900;       // the entrance: how long each card takes, in ms
  const SLIDE_GAP = 110;      // time between one card and the next
  const SLIDE_FROM = 180;     // how far to the right they start, in px (each a bit further than the last)
  const KEY = "worksStripPlayed";

  const strip = document.querySelector(".works-strip");
  if (!strip) return;
  const cards = [...strip.children];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- the entrance ----------

  let played = calm.matches;
  try { played = played || sessionStorage.getItem(KEY) === "yes"; } catch (e) {}
  if (played) return;

  strip.classList.add("is-waiting");
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    try { sessionStorage.setItem(KEY, "yes"); } catch (e) {}
    strip.classList.remove("is-waiting");
    cards.forEach((card, i) => {
      if (card.getBoundingClientRect().left > window.innerWidth) return; // off to the side: nobody would see it
      card.animate(
        { translate: [`${SLIDE_FROM + i * 60}px 0`, "0 0"], opacity: [0, 1] },
        { duration: SLIDE_IN, delay: i * SLIDE_GAP, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
      );
    });
  }, { threshold: 0.25 });
  observer.observe(strip);
})();
