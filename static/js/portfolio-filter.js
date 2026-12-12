(() => {
    "use strict";
  
    const chips = [...document.querySelectorAll(".filter-chip")];
    const cards = [...document.querySelectorAll(".portfolio-card")];
    const empty = document.getElementById("portfolio-empty");
    const status = document.getElementById("filter-status");
    if (!chips.length) return;
  
    const validKeys = new Set(chips.map((chip) => chip.dataset.filter));
  
    function apply(key, updateUrl) {
      let shown = 0;
  
      cards.forEach((card) => {
        const categories = card.dataset.categories.split(" ");
        const match = key === "all" || categories.includes(key);
        card.hidden = !match;
        if (match) shown++;
      });
  
      chips.forEach((chip) => {
        chip.setAttribute("aria-pressed", String(chip.dataset.filter === key));
      });
  
      empty.hidden = shown !== 0;
  
      const label = chips.find((chip) => chip.dataset.filter === key).textContent.trim();
      status.textContent =
        `Showing ${shown} ${shown === 1 ? "project" : "projects"}` + (key === "all" ? "" : ` in ${label}`);
  
      // keep the filter in the address (?category=ai-ml) so a refresh or a shared link keeps it
      if (updateUrl) {
        const url = new URL(window.location.href);
        if (key === "all") url.searchParams.delete("category");
        else url.searchParams.set("category", key);
        history.replaceState(null, "", url);
      }
    }
  
    chips.forEach((chip) => {
      chip.addEventListener("click", () => apply(chip.dataset.filter, true));
    });
  
    const fromUrl = new URLSearchParams(window.location.search).get("category");
    apply(validKeys.has(fromUrl) ? fromUrl : "all", false);
  })();