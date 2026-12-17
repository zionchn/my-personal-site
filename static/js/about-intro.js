// About page intro: types the heading, then the line under it, then lets about-ask.js know so the
// chat pops in. about.html adds "about-waiting" to <html> to hide them until then, and leaves it
// off for visitors who asked for less motion or already saw it this session
(function () {
  const TITLE_SPEED = 65;     // average time per letter, in ms
  const INTRO_SPEED = 20;     // the line under it is longer, so it goes faster
  const PAUSE = 250;          // between typing the two
  const CARET_LINGER = 1200;  // how long the caret keeps blinking at the end

  const root = document.documentElement;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function typeLine(el, speed) {
    const typing = typeText(el, { speed });
    el.classList.add("is-typing"); // the letters are hidden one by one now, so show the line
    return typing;                 // resolves with a function that takes the caret away
  }

  async function play() {
    try { sessionStorage.setItem("aboutIntroPlayed", "yes"); } catch (e) {}

    const hideTitleCaret = await typeLine(document.querySelector(".about-title"), TITLE_SPEED);
    await wait(PAUSE);
    hideTitleCaret();
    const hideIntroCaret = await typeLine(document.querySelector(".about-intro"), INTRO_SPEED);
    setTimeout(hideIntroCaret, CARET_LINGER); // let the caret blink a little while the chat comes in
    document.dispatchEvent(new CustomEvent("about:typed")); // about-ask.js shows the chat now
  }

  if (!root.classList.contains("about-waiting")) return;
  if (typeof window.typeText !== "function") return root.classList.remove("about-waiting");
  // whatever happens, never leave the page with something hidden
  play().catch(() => {}).finally(() => root.classList.remove("about-waiting"));
})();
