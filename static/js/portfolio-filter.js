(() => {
    "use strict";

    const OUT_TIME = 260;   // cards leaving drop and fade, in ms
    const OUT_GAP = 35;     // time between one leaving card and the next
    const MOVE_TIME = 480;  // cards in both categories slide to their new place
    const IN_TIME = 650;    // new cards are thrown up from below
    const IN_GAP = 80;      // time between one new card and the next
    const IN_DROP = 90;     // how far below their place new cards start, in px
    const TILT = 2.5;       // most a new card is tilted as it comes in, in degrees

    const chips = [...document.querySelectorAll(".filter-chip")];
    const cards = [...document.querySelectorAll(".portfolio-card")];
    const empty = document.getElementById("portfolio-empty");
    const status = document.getElementById("filter-status");
    if (!chips.length) return;

    const validKeys = new Set(chips.map((chip) => chip.dataset.filter));
    const motionOK = () => window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const matches = (card, key) => key === "all" || card.dataset.categories.split(" ").includes(key);
    const onScreen = (el) => {
      const box = el.getBoundingClientRect();
      return box.bottom > 0 && box.top < window.innerHeight;
    };
    let run = 0; // goes up on every click, so an older animation knows it's been replaced
    const fading = new Map(); // cards on their way out, and their animation

    // shows the matching cards, hides the rest. Returns how many are shown
    function show(key) {
      let shown = 0;
      cards.forEach((card) => {
        card.hidden = !matches(card, key);
        if (!card.hidden) shown++;
      });
      empty.hidden = shown !== 0;
      return shown;
    }

    function label(key, shown) {
      const name = chips.find((chip) => chip.dataset.filter === key).textContent.trim();
      chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.filter === key)));
      status.textContent =
        `Showing ${shown} ${shown === 1 ? "project" : "projects"}` + (key === "all" ? "" : ` in ${name}`);
    }

    // keep the filter in the address (?category=ai-ml) so a refresh or a shared link keeps it
    function remember(key) {
      const url = new URL(window.location.href);
      if (key === "all") url.searchParams.delete("category");
      else url.searchParams.set("category", key);
      history.replaceState(null, "", url);
    }

    async function animateTo(key) {
      const myRun = ++run;
      // during the page intro (portfolio-page.js), cards it hasn't thrown in yet count as new
      const introOn = document.documentElement.classList.contains("portfolio-page-intro");
      const isOut = (card) => card.hidden || (introOn && !card.classList.contains("is-thrown"));
      const leaving = cards.filter((card) => !isOut(card) && !matches(card, key));

      // a quicker click cuts the last animation short, but cards already fading out carry on
      cards.forEach((card) => {
        if (leaving.includes(card) && fading.has(card)) return;
        fading.delete(card);
        card.getAnimations().forEach((a) => a.cancel());
      });

      const staying = cards.filter((card) => !isOut(card) && matches(card, key));
      const entering = cards.filter((card) => isOut(card) && matches(card, key));

      // 1. the cards that don't fit drop a little and fade, one after another
      const outs = leaving.filter(onScreen).map((card, i) => {
        if (!fading.has(card)) {
          fading.set(card, card.animate(
            [{ transform: "none", opacity: 1 }, { transform: "translateY(30px) scale(0.97)", opacity: 0 }],
            { duration: OUT_TIME, delay: i * OUT_GAP, easing: "ease-in", fill: "forwards" },
          ));
        }
        return fading.get(card).finished;
      });
      await Promise.all(outs).catch(() => {});
      if (myRun !== run) return;

      // 2. swap which cards are shown, and slide the ones that stayed from their old place
      const before = new Map(staying.map((card) => [card, card.getBoundingClientRect().top]));
      show(key);
      leaving.forEach((card) => {
        fading.delete(card);
        card.getAnimations().forEach((a) => a.cancel());
      });
      staying.forEach((card) => {
        const moved = before.get(card) - card.getBoundingClientRect().top;
        if (Math.abs(moved) < 1) return;
        card.animate(
          [{ transform: `translateY(${moved}px)` }, { transform: "none" }],
          { duration: MOVE_TIME, easing: "cubic-bezier(0.25, 0.8, 0.25, 1)" },
        );
      });

      // 3. the new cards are thrown up into place, overshoot a little and settle
      let batch = 0;
      entering.forEach((card) => {
        card.classList.add("is-thrown"); // the page intro (portfolio-page.js) may still be hiding it
        if (!onScreen(card)) return;
        const tilt = TILT * (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5);
        card.animate([
          { transform: `translateY(${IN_DROP}px) rotate(${tilt}deg)`, opacity: 0, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          { transform: `translateY(-8px) rotate(${-tilt * 0.2}deg)`, opacity: 1, offset: 0.7, easing: "ease-in-out" },
          { transform: "none", opacity: 1 },
        ], { duration: IN_TIME, delay: (staying.length ? MOVE_TIME * 0.4 : 0) + batch++ * IN_GAP, fill: "backwards" });
      });
    }

    function choose(key) {
      if (motionOK()) {
        // the label changes right away, the cards follow
        label(key, cards.filter((card) => matches(card, key)).length);
        animateTo(key);
      } else {
        label(key, show(key));
      }
      remember(key);
    }

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        if (chip.getAttribute("aria-pressed") === "true") return; // already showing these
        choose(chip.dataset.filter);
      });
    });

    const fromUrl = new URLSearchParams(window.location.search).get("category");
    const start = validKeys.has(fromUrl) ? fromUrl : "all";
    label(start, show(start));
  })();
