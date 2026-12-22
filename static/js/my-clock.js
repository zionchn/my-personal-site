// "It's 6:02 PM in Abuja for me right now…": my local time and when I'm likely to reply, with a dot
// that pulses green while I'm likely awake. Fills every .my-clock: the contact page, and the phone menu,
// where data-time-only leaves out the part about replying
(function () {
  const TIMEZONE = "Africa/Lagos"; // my time zone (all of Nigeria, including Abuja, uses this one)
  const PLACE = "Abuja";
  // what the line says, by my local hour (from is included, to isn't)
  const STATUS = [
    { from: 0, to: 7, awake: false, text: "I’m probably asleep, so I’ll reply in the morning." },
    { from: 7, to: 9, awake: true, text: "I’m just starting my day, so I’ll reply soon." },
    { from: 9, to: 18, awake: true, text: "I’m around, so expect a reply within the day." },
    { from: 18, to: 23, awake: true, text: "I’m winding down, so I’ll likely reply tomorrow." },
    { from: 23, to: 24, awake: false, text: "I’m probably asleep, so I’ll reply in the morning." },
  ];

  const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, hour: "numeric", minute: "2-digit" });
  const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "numeric", hourCycle: "h23" });

  const clocks = [...document.querySelectorAll(".my-clock")].map((clock) => {
    const dot = document.createElement("span");
    dot.className = "clock-dot";
    dot.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    clock.append(dot, text);
    return { clock, dot, text };
  });

  function tick() {
    const now = new Date();
    const hour = Number(hourFormat.format(now));
    const status = STATUS.find((s) => hour >= s.from && hour < s.to) || STATUS[0];
    const time = `It’s ${timeFormat.format(now)} in ${PLACE} for me right now.`;
    for (const { clock, dot, text } of clocks) {
      text.textContent = "timeOnly" in clock.dataset ? time : `${time} ${status.text}`;
      dot.classList.toggle("is-awake", status.awake);
    }
  }

  tick();
  setInterval(tick, 20000);
  clocks.forEach(({ clock }) => { clock.hidden = false; });
})();
