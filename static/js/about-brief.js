// Home page: the words of "About me" light up one after the other as you scroll through them, at your own pace.
// They stay lit, and like the other intros it happens once per session. Without this file, or for visitors who
// asked for less motion, the text is just there
(function () {
  const START = 0.88;   // the first word lights up when the text's top is this far down the screen
  const END = 0.72;     // and the last one when its bottom is this far down
  const KEY = "aboutBriefPlayed";

  const text = document.querySelector(".about-brief-text");
  let played = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try { played = played || sessionStorage.getItem(KEY) === "yes"; } catch (e) {}
  if (!text || played) return;

  // each word in a span of its own; the spaces between them stay as they are
  const words = [];
  for (const paragraph of text.children) {
    const parts = paragraph.textContent.split(/(\s+)/).filter(Boolean).map((part) => {
      if (!part.trim()) return part;
      const word = document.createElement("span");
      word.className = "about-word";
      word.textContent = part;
      words.push(word);
      return word;
    });
    paragraph.replaceChildren(...parts);
  }

  let read = 0;         // how many are lit
  let request = null;

  function light() {
    request = null;
    const box = text.getBoundingClientRect();
    const screen = window.innerHeight;
    const progress = (START * screen - box.top) / (box.height + (START - END) * screen);
    const goal = Math.min(Math.ceil(progress * words.length), words.length);
    while (read < goal) words[read++].classList.add("is-read");
    if (read < words.length) return;
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", wake);
    try { sessionStorage.setItem(KEY, "yes"); } catch (e) {}
  }

  function wake() {
    request ??= requestAnimationFrame(light);
  }

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", wake);
  wake();
})();
