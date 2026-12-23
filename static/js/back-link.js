// The back link at the top of the page. It's already a normal link to the page they came from; this makes it
// a real step back in the browser's history, so that page returns the way they left it (same place, same
// filter) and pressing it again keeps going back instead of bouncing between two pages.
// Needs the Navigation API. Without it, or in a new tab with nothing to go back to, it stays a normal link
(function () {
  const link = document.querySelector(".back-link");
  const trail = window.navigation;
  if (!link || !trail || !trail.currentEntry) return;

  const pathOf = (entry) => (entry.url ? new URL(entry.url).pathname : "");

  link.addEventListener("click", (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // new tab

    // the last page that isn't this one: "Skip to content" adds a step on the same page
    const last = trail.entries()
      .slice(0, trail.currentEntry.index)
      .reverse()
      .find((entry) => pathOf(entry) !== window.location.pathname);
    if (!last || pathOf(last) !== link.pathname) return;

    event.preventDefault();
    trail.traverseTo(last.key);
  });
})();
