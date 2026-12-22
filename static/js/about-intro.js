// About page intro: fades the heading and the line under it in, while about-ask.js pops the chat in.
// about.html adds "about-waiting" to <html> to hide them until then, and leaves it
// off for visitors who asked for less motion or already saw it this session
(function () {
  const FADE_TIME = 450;  // in ms
  const LINE_DELAY = 80;  // the line under the heading follows a moment later

  const root = document.documentElement;
  if (!root.classList.contains("about-waiting")) return;
  try { sessionStorage.setItem("aboutIntroPlayed", "yes"); } catch (e) {}

  root.classList.remove("about-waiting");
  document.querySelectorAll(".about-title, .about-intro").forEach((el, i) => {
    el.animate({ opacity: [0, 1] }, { duration: FADE_TIME, delay: i * LINE_DELAY, easing: "ease-out", fill: "backwards" });
  });
})();
