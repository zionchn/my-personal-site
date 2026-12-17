// About page intro: types the heading and the line under it, then walks down the Experience and
// Education timelines one item at a time (circle shines, text rises in, line fills to the next
// circle) and counts the skill bars up from 0%. Each part waits until it's on screen.
// about.html adds "about-waiting" to <html> to hide everything until then, and leaves it off for
// visitors who asked for less motion or already saw it this session
(function () {
  const TITLE_SPEED = 65;     // average time per letter, in ms
  const INTRO_SPEED = 20;     // the line under it is longer, so it goes faster
  const PAUSE = 250;          // between typing the two
  const SHINE_TO_TEXT = 250;  // from a circle lighting up to its text rising in
  const TEXT_TO_LINE = 450;   // from the text to the line starting to fill
  const LINE_SPEED = 0.45;    // px per ms the line fills at
  const COUNT_TIME = 1400;    // for a skill bar to fill and count up
  const COUNT_GAP = 120;      // between one bar starting and the next

  const root = document.documentElement;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // resolves once el is a little way up the screen, not right at the bottom edge
  function onScreen(el) {
    return new Promise((resolve) => {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        resolve();
      }, { rootMargin: "0px 0px -15% 0px" });
      observer.observe(el);
    });
  }

  async function typeLine(el, speed) {
    const typing = typeText(el, { speed });
    el.classList.add("is-typing"); // the letters are hidden one by one now, so show the line
    return typing;                 // resolves with a function that takes the caret away
  }

  async function playTimeline(list) {
    await onScreen(list);
    for (const item of list.querySelectorAll(".timeline-item")) {
      item.classList.add("is-lit");
      await wait(SHINE_TO_TEXT);
      item.classList.add("is-shown");
      await wait(TEXT_TO_LINE);

      // longer gaps take longer to fill, so the line moves at one speed
      const fillTime = Math.min(1100, Math.max(350, item.offsetHeight / LINE_SPEED));
      item.style.setProperty("--fill-time", `${fillTime}ms`);
      item.classList.add("is-filled");
      await wait(fillTime);
    }
  }

  function countUp(li) {
    const bar = li.querySelector(".skill-bar div");
    const number = li.querySelector(".skill-level");
    const level = parseFloat(bar.style.width) || 0;
    const ease = (t) => 1 - Math.pow(1 - t, 3); // fast at first, slowing into place

    return new Promise((resolve) => {
      let start = null;
      function frame(now) {
        if (start === null) start = now;
        const t = Math.min(1, (now - start) / COUNT_TIME);
        const value = level * ease(t);
        bar.style.width = `${value}%`;
        number.textContent = `${Math.round(value)}%`;
        if (t < 1) return requestAnimationFrame(frame);
        bar.style.width = `${level}%`;
        resolve();
      }
      bar.style.width = "0%";
      number.textContent = "0%";
      li.classList.add("is-counting");
      requestAnimationFrame(frame);
    });
  }

  async function playSkills(list) {
    await onScreen(list);
    const bars = [...list.children].map(async (li, i) => {
      await wait(i * COUNT_GAP);
      await countUp(li);
    });
    await Promise.all(bars);
  }

  async function play() {
    try { sessionStorage.setItem("aboutIntroPlayed", "yes"); } catch (e) {}
    const title = document.querySelector(".about-title");
    const intro = document.querySelector(".about-intro");

    const hideTitleCaret = await typeLine(title, TITLE_SPEED);
    await wait(PAUSE);
    hideTitleCaret();
    const hideIntroCaret = await typeLine(intro, INTRO_SPEED);
    setTimeout(hideIntroCaret, 1200); // let the caret blink a little while the rest starts

    const timelines = [...document.querySelectorAll(".timeline")];
    const skills = document.querySelector(".skills");
    await Promise.all([
      // Experience, then Education
      timelines.reduce((before, list) => before.then(() => playTimeline(list)), Promise.resolve()),
      skills ? playSkills(skills) : null,
    ]);
  }

  if (!root.classList.contains("about-waiting")) return;
  if (typeof window.typeText !== "function") return root.classList.remove("about-waiting");
  // whatever happens, never leave the page with something hidden
  play().catch(() => {}).finally(() => root.classList.remove("about-waiting"));
})();
