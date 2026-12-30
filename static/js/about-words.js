// The words about me light up one after the other as you scroll through them, at your own pace: "About me" on the
// home page, and my story on the About page. They stay lit. On the home page it happens
// once per session, like the other intros; my story does it on every visit.
// Without this file, or for visitors who asked for less motion, the text is just there
(function () {
  // the text, what remembers it's been played (null: play it every time), and how far down the screen its first and last words light up
  const TEXTS = [
    [".about-brief-text", "aboutBriefPlayed", 0.88, 0.72],
    [".story-text", null, 0.72, 0.72],
  ];

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // each word in a span of its own, with the space after it, so the line under a link dims along with it
  function split(text) {
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    const words = [];
    for (const node of nodes) {
      if (!node.data.trim() || node.parentElement.closest(".btn")) continue;
      node.replaceWith(...node.data.match(/\S+\s*|\s+/g).map((part) => {
        if (!part.trim()) return part;
        const word = document.createElement("span");
        word.className = "about-word";
        word.textContent = part;
        words.push(word);
        return word;
      }));
    }
    return words;
  }

  function setUp([name, key, start, end]) {
    const text = document.querySelector(name);
    let played = false;
    try { played = key !== null && sessionStorage.getItem(key) === "yes"; } catch (e) {}
    if (!text || played) return;

    const words = split(text);
    let spots = [];       // how far through the text each word is, from 0 to 1
    let read = 0;         // how many are lit
    let request = null;

    function measure() {
      const box = text.getBoundingClientRect();
      spots = words.map((word) => {
        const at = word.getClientRects()[0] ?? box;
        const along = (at.left - box.left) / box.width;    // so the words of a line take turns
        return (at.top - box.top + at.height * along) / box.height;
      });
      wake();
    }

    function light() {
      request = null;
      const box = text.getBoundingClientRect();
      const screen = window.innerHeight;
      const atTheEnd = window.scrollY + screen >= document.documentElement.scrollHeight - 2;
      const progress = atTheEnd ? 1 : (start * screen - box.top) / (box.height + (start - end) * screen);
      while (read < words.length && spots[read] <= progress) words[read++].classList.add("is-read");
      if (read < words.length) return;
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      resized.disconnect();
      try { if (key !== null) sessionStorage.setItem(key, "yes"); } catch (e) {}
    }

    function wake() {
      request ??= requestAnimationFrame(light);
    }

    const resized = new ResizeObserver(measure);           // also runs once right away
    resized.observe(text);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
  }

  TEXTS.forEach(setUp);
})();
