// The speaker button in the nav: turns the site's sounds off and on (the cursor's tick in cursor.js and
// the robot's bloop in assistant.js). Those check data-sound="off" on <html>, which base.html
// also sets from the saved choice before the page is drawn
(function () {
  const root = document.documentElement;
  const button = document.getElementById("sound-toggle");
  if (!button) return;

  const isOff = () => root.dataset.sound === "off";

  function updateLabel() {
    button.setAttribute("aria-label", isOff() ? "Turn sounds on" : "Turn sounds off");
  }

  button.addEventListener("click", () => {
    const sound = isOff() ? "on" : "off";
    root.dataset.sound = sound;
    try { localStorage.setItem("sound", sound); } catch (e) {}
    updateLabel();
    if (sound === "on") document.dispatchEvent(new CustomEvent("sound:on")); // cursor.js answers with a tick
  });

  updateLabel();
})();
