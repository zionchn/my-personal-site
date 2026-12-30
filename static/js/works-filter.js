(() => {
    "use strict";

    const OUT_TIME = 220;   // cards leaving slide off to the right and fade, in ms
    const OUT_GAP = 35;     // time between one leaving card and the next
    const OUT_TO = 60;      // how far to the right they go, in px
    const IN_TIME = 600;    // new cards slide in from the left
    const IN_GAP = 80;      // time between one new card and the next
    const IN_FROM = 200;    // how far to the left new cards start, in px

    const chips = [...document.querySelectorAll(".filter-chip")];
    const cards = [...document.querySelectorAll(".works-card")];
    const empty = document.getElementById("works-empty");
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
      // during the page intro (works-page.js), cards it hasn't brought in yet count as new
      const introOn = document.documentElement.classList.contains("works-page-intro");
      const isOut = (card) => card.hidden || (introOn && !card.classList.contains("is-in"));
      const shownBefore = cards.filter((card) => !isOut(card));
      const shownAfter = cards.filter((card) => matches(card, key));
      // a card only stays put if everything above it does too. The others leave, and come back in their new place
      const stays = (card) => {
        const above = shownBefore.slice(0, shownBefore.indexOf(card) + 1);
        return above.every((other, i) => other === shownAfter[i]);
      };
      const leaving = shownBefore.filter((card) => !stays(card));
      const entering = shownAfter.filter((card) => !shownBefore.includes(card) || leaving.includes(card));

      // a quicker click cuts the last animation short, but cards already fading out carry on
      cards.forEach((card) => {
        if (leaving.includes(card) && fading.has(card)) return;
        fading.delete(card);
        card.getAnimations().forEach((a) => a.cancel());
      });

      // 1. the cards that don't fit, or have to move, slide off to the right, one after another
      const outs = leaving.filter(onScreen).map((card, i) => {
        if (!fading.has(card)) {
          fading.set(card, card.animate(
            [{ transform: "none", opacity: 1 }, { transform: `translateX(${OUT_TO}px)`, opacity: 0 }],
            { duration: OUT_TIME, delay: i * OUT_GAP, easing: "ease-in", fill: "forwards" },
          ));
        }
        return fading.get(card).finished;
      });
      await Promise.all(outs).catch(() => {});
      if (myRun !== run) return;

      // 2. swap which cards are shown
      show(key);
      leaving.forEach((card) => {
        fading.delete(card);
        card.getAnimations().forEach((a) => a.cancel());
      });

      // 3. the others slide in from the left
      let batch = 0;
      entering.forEach((card) => {
        card.classList.add("is-in"); // the page intro (works-page.js) may still be hiding it
        if (!onScreen(card)) return;
        card.animate([
          { transform: `translateX(-${IN_FROM}px)`, opacity: 0 },
          { transform: "none", opacity: 1 },
        ], {
          duration: IN_TIME,
          delay: batch++ * IN_GAP,
          easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
          fill: "backwards",
        });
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
