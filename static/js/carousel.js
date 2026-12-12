(() => {
    "use strict";
  
    const root = document.querySelector("[data-carousel]");
    if (!root) return;
  
    const track = root.querySelector(".carousel-track");
    const prev = root.querySelector(".carousel-prev");
    const next = root.querySelector(".carousel-next");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  
    // One "page" is the set of cards currently on screen, so each click lands exactly on a card edge.
    function pageWidth() {
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return track.clientWidth + gap;
    }
  
    function scrollByPage(direction) {
      track.scrollBy({
        left: direction * pageWidth(),
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    }
  
    function update() {
      const max = track.scrollWidth - track.clientWidth;
      root.toggleAttribute("data-fits", max <= 1);   // every card is visible: hide the buttons
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft >= max - 1;
    }
  
    prev.addEventListener("click", () => scrollByPage(-1));
    next.addEventListener("click", () => scrollByPage(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();