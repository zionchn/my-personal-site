// Corner assistant: the round button at the bottom right opens a small chat with me.
// Answers work exactly like the About page chat (ask-shared.js): every question goes to the AI
// (ask_ai.py), and only if it can't answer do the manual answers in about_data.py step in.
// The conversation is kept for the tab (sessionStorage), so it's still there on the next page;
// refreshing the page clears it
(function () {
  const THINK_MIN = 600;      // shortest time the "…" shows, in ms
  const THINK_PER_CHAR = 6;   // longer answers take a little longer to "type"
  const THINK_MAX = 1400;
  const STORE_KEY = "assistant-chat";
  const MAX_SAVED = 40;       // messages kept between pages

  const root = document.getElementById("assistant");
  const dataEl = document.getElementById("assistant-data");
  if (!root || !dataEl || !window.Ask) return;
  const { topics, fallback } = JSON.parse(dataEl.textContent);
  const launcher = root.querySelector(".assistant-launcher");
  const panel = root.querySelector(".assistant-panel");
  const closeBtn = root.querySelector(".assistant-close");
  const newBtn = root.querySelector(".assistant-new");
  const body = root.querySelector(".assistant-body");
  const thread = root.querySelector(".assistant-thread");
  const chips = root.querySelector(".assistant-chips");
  const form = root.querySelector(".assistant-form");
  const input = root.querySelector(".assistant-input");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, calm ? 0 : ms));
  let busy = false;
  // the box's placeholder types itself out, like on the About page (ask-shared.js)
  const hints = Ask.typingHints(input, topics);

  // ---------- opening and closing ----------

  function setOpen(open) {
    root.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? "Close chat" : "Chat with Zion");
    panel.inert = !open;
    // the placeholder types away while the chat is open. It only shows while the box is empty, so it
    // can keep going while they're in the box too (on bigger screens the box has focus from the start)
    if (open && !calm) hints.start();
    else hints.stop();
    if (open) {
      stopNudging();
      scrollDown();
      // on phones the keyboard would cover half the chat straight away, so only focus on bigger screens
      if (window.matchMedia("(min-width: 481px)").matches) input.focus({ preventScroll: true });
    }
  }

  launcher.addEventListener("click", () => setOpen(!root.classList.contains("is-open")));

  closeBtn.addEventListener("click", () => {
    setOpen(false);
    launcher.focus();
  });

  // Escape closes it and puts keyboard users back on the button
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !root.classList.contains("is-open")) return;
    setOpen(false);
    launcher.focus();
  });

  // ---------- the conversation ----------

  // what's been said so far, as [{from: "them" | "me", text, link}].
  // Kept when going from page to page, but a refresh starts a fresh chat (a page can't tell a hard
  // refresh from a normal one, so any refresh does)
  let saved = [];
  try {
    const reloaded = performance.getEntriesByType("navigation")[0]?.type === "reload";
    if (reloaded) sessionStorage.removeItem(STORE_KEY);
    else saved = JSON.parse(sessionStorage.getItem(STORE_KEY)) || [];
  } catch (e) {}

  // a question is saved together with its answer, so leaving mid-answer doesn't leave it unanswered
  function save(...messages) {
    saved = [...saved, ...messages].slice(-MAX_SAVED);
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(saved));
    } catch (e) {}
  }

  function scrollDown() {
    body.scrollTop = body.scrollHeight;
  }

  function bubble({ from, text, link }, animate = true) {
    const p = document.createElement("p");
    p.className = `assistant-bubble assistant-from-${from}`;
    if (!animate) p.style.animation = "none";
    if (from === "them") p.textContent = text;
    else Ask.addText(p, text);

    if (link) {
      const a = document.createElement("a");
      a.className = "assistant-link";
      a.href = link.href;
      a.textContent = link.text;
      p.append(a);
    }
    if (from === "me") p.append(Ask.answerTools(text, "assistant"));
    thread.append(p);
    scrollDown();
    return p;
  }

  function dots() {
    const p = document.createElement("p");
    p.className = "assistant-bubble assistant-from-me assistant-dots";
    p.setAttribute("aria-hidden", "true");
    p.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
    thread.append(p);
    scrollDown();
    return p;
  }

  // a chip goes once its question has been answered (hidden, so a new chat can bring it back)
  function removeChipFor(topic) {
    const index = topics.indexOf(topic);
    const chip = index === -1 ? null : chips.querySelector(`.assistant-chip[data-topic="${index}"]`);
    if (chip) chip.hidden = true;
  }

  function setBusy(on) {
    busy = on;
    root.classList.toggle("is-busy", on);
  }

  // question: what the visitor asked. reply: the topic that answers it, or a promise of the AI's answer
  async function respond(question, reply) {
    setBusy(true);
    const asked = { from: "them", text: question };
    bubble(asked);
    const typing = dots();
    const started = performance.now();
    reply = await reply;
    removeChipFor(Ask.match(topics, question));

    // instant answers still "type" for a moment; the AI's already took its time
    const typingTime = Math.min(THINK_MAX, THINK_MIN + reply.answer.length * THINK_PER_CHAR);
    await wait(Math.max(0, typingTime - (performance.now() - started)));
    typing.remove();
    const answered = { from: "me", text: reply.answer, link: reply.link || null };
    bubble(answered);
    save(asked, answered);
    setBusy(false);

    // if the chip that had focus is gone, keep keyboard users in the chat
    if (document.activeElement === document.body && root.classList.contains("is-open")) {
      input.focus({ preventScroll: true });
    }
  }

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".assistant-chip");
    if (!chip || busy) return;
    const question = chip.textContent.trim();
    chip.hidden = true;
    respond(question, Ask.reply(form.dataset.endpoint, topics, fallback, question, topics[Number(chip.dataset.topic)]));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || busy) return;
    input.value = "";
    respond(question, Ask.reply(form.dataset.endpoint, topics, fallback, question));
  });

  // "new chat": forget the conversation and bring the suggested questions back
  newBtn?.addEventListener("click", () => {
    if (busy) return;
    thread.replaceChildren();
    saved = [];
    try {
      sessionStorage.removeItem(STORE_KEY);
    } catch (e) {}
    for (const chip of chips.querySelectorAll(".assistant-chip")) chip.hidden = false;
    body.scrollTop = 0;
    input.focus({ preventScroll: true });
  });

  // the mic in the box (ask-shared.js). The typing placeholder pauses while it listens
  Ask.voiceInput({
    form,
    input,
    button: form.querySelector(".assistant-mic"),
    onListening: (on) => {
      if (!on && root.classList.contains("is-open") && !calm) hints.start();
      else hints.stop();
    },
  });

  // ---------- the orb ----------

  // the button is an animated robot (lottie-web plays the file). Until it's ready, or if it fails,
  // the plain round button with the sparkle stays. Less motion: the robot shows, but holds still.
  // lottie-web is about 240 KB, so it isn't in the page: it's fetched once the page has loaded and the
  // browser has a quiet moment, so it never slows the page itself down
  const orb = root.querySelector(".assistant-orb");

  function loadLottie() {
    if (window.lottie) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = root.dataset.lottie;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  function whenIdle(run) {
    const go = () => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 200));
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }

  async function startRobot() {
    if (!window.lottie) return;
    // downloaded once and used twice: the button and the chat's portrait
    const response = await fetch(orb.dataset.src);
    if (!response.ok) return;
    const robot = await response.json();
    const portrait = structuredClone(robot);   // lottie changes the data it's given, so each gets its own
    try {
      const animation = window.lottie.loadAnimation({
        container: orb,
        renderer: "svg",
        loop: true,
        autoplay: !calm,
        animationData: robot,
        rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
      });
      animation.addEventListener("DOMLoaded", () => {
        if (calm) animation.goToAndStop(0, true);
        launcher.classList.add("has-orb");
      });
    } catch (e) {}

    // the same robot, standing still, as the chat's portrait in its header
    const avatar = root.querySelector(".assistant-avatar");
    if (avatar) {
      try {
        const holder = document.createElement("span");
        holder.className = "assistant-avatar-robot";
        avatar.append(holder);
        const still = window.lottie.loadAnimation({
          container: holder,
          renderer: "svg",
          loop: false,
          autoplay: false,
          animationData: portrait,
          rendererSettings: { preserveAspectRatio: "xMidYMin meet" },
        });
        still.addEventListener("DOMLoaded", () => {
          still.goToAndStop(0, true);
          avatar.classList.add("has-robot");
        });
      } catch (e) {}
    }
  }

  if (orb && root.dataset.lottie) whenIdle(() => loadLottie().then(startRobot).catch(() => {}));

  // ---------- "Ask me anything" ----------

  // a speech bubble that pops out of the robot a few seconds after the page loads, stays a moment,
  // goes back in, then comes out again every 10 seconds, up to NUDGE_MAX times per visit (counted
  // across pages) so it doesn't nag. Waits while the chat is open or the tab is in the background,
  // and stops for the rest of the visit once they've opened the chat (they've found it)
  const NUDGE_FIRST = 3000;   // ms after the page loads
  const NUDGE_SHOW = 3000;    // how long it stays out
  const NUDGE_EVERY = 10000;  // from one popping out to the next
  const NUDGE_MAX = 3;        // times per visit
  const COUNT_KEY = "assistant-nudges";
  const USED_KEY = "assistant-used";
  const CHIMED_KEY = "assistant-chimed";
  const nudge = root.querySelector(".assistant-nudge");
  let nudgeTimer = null;

  const gap = () => NUDGE_EVERY - NUDGE_SHOW;
  const remembered = (key) => {
    try { return sessionStorage.getItem(key) === "1"; } catch (e) { return false; }
  };
  const remember = (key) => {
    try { sessionStorage.setItem(key, "1"); } catch (e) {}
  };

  function scheduleNudge(delay) {
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(showNudge, delay);
  }

  function nudgesSoFar() {
    try { return Number(sessionStorage.getItem(COUNT_KEY)) || 0; } catch (e) { return NUDGE_MAX; }
  }

  function showNudge() {
    if (root.classList.contains("is-open") || document.hidden) return scheduleNudge(gap());
    // on the contact page, not over the form either
    if (root.classList.contains("is-aside") || coversForm(placeOf(nudge))) return scheduleNudge(gap());
    const shown = nudgesSoFar();
    if (shown >= NUDGE_MAX) return;
    try { sessionStorage.setItem(COUNT_KEY, String(shown + 1)); } catch (e) {}
    nudge.classList.add("is-shown");
    chime();
    nudgeTimer = setTimeout(() => {
      nudge.classList.remove("is-shown");
      scheduleNudge(gap());
    }, NUDGE_SHOW);
  }

  function stopNudging() {
    clearTimeout(nudgeTimer);
    nudge?.classList.remove("is-shown");
    remember(USED_KEY);
  }

  nudge?.addEventListener("click", () => setOpen(true));

  // two soft "bloops", like bubbles, to go with the orb. Made in the browser so there's no sound file.
  // Once per visit, with a nudge.
  // Browsers only allow sound after the visitor has clicked or tapped the page, so until then it waits
  // for a later nudge
  let audio = null;
  function chime() {
    if (remembered(CHIMED_KEY)) return;
    if (document.documentElement.dataset.sound === "off") return; // the speaker button (sound.js)
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      // still blocked: ask to be let through and try again on the next nudge, without counting this one
      if (audio.state !== "running") {
        audio.resume().catch(() => {});
        return;
      }
      const now = audio.currentTime;
      // each bloop: a pure tone whose pitch shoots up fast (that's what makes it sound like a drop
      // or a bubble), with a short fade. The second one is higher and a little quieter
      const bloops = [
        { start: 0, from: 380, to: 1100, loudness: 0.12 },
        { start: 0.13, from: 520, to: 1500, loudness: 0.09 },
      ];
      for (const { start, from, to, loudness } of bloops) {
        const at = now + start;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.type = "sine";
        tone.frequency.setValueAtTime(from, at);
        tone.frequency.exponentialRampToValueAtTime(to, at + 0.07);    // the upward "bloop"
        volume.gain.setValueAtTime(0, at);
        volume.gain.linearRampToValueAtTime(loudness, at + 0.01);
        volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);   // gone quickly, like a bubble
        tone.connect(volume).connect(audio.destination);
        tone.start(at);
        tone.stop(at + 0.2);
      }
      remember(CHIMED_KEY);
    } catch (e) {}
  }

  // ---------- out of the footer's way ----------

  // when the footer scrolls into view, the robot gets pushed up with it, so it always sits above the
  // footer's line (on every screen size, even where the links end before the robot's corner)
  const FOOTER_GAP = 16;      // between the robot and the footer's text, in px
  const footer = document.querySelector(".site-footer .footer-inner");
  let lift = 0;
  let liftFrame = 0;

  function updateLift() {
    liftFrame = 0;
    const box = footer.getBoundingClientRect();
    const robot = launcher.getBoundingClientRect();
    const robotBottom = robot.bottom + lift;            // where it'd be without any lift
    const next = Math.max(0, Math.ceil(robotBottom - box.top + FOOTER_GAP));
    if (next === lift) return;
    lift = next;
    root.style.setProperty("--assistant-lift", `${lift}px`);
  }

  function queueLift() {
    if (!liftFrame) liftFrame = requestAnimationFrame(() => { updateLift(); updateAside(); });
  }

  if (footer) {
    window.addEventListener("scroll", queueLift, { passive: true });
    window.addEventListener("resize", queueLift);
    queueLift();
  }

  // ---------- out of the contact form's way ----------

  // on phones the form is as wide as the screen, so the robot would sit on its boxes and buttons. When it
  // would, it steps aside and peeks in from the edge of the screen, and comes back once there's room
  const keepClear = document.querySelector("[data-keep-clear]");

  function coversForm(box) {
    if (!keepClear) return false;
    return [...keepClear.querySelectorAll("input, button, .editor")].some((el) => {
      const other = el.getBoundingClientRect();
      return other.width && el.checkVisibility?.({ visibilityProperty: true }) !== false
        && other.right > box.left && other.left < box.right && other.bottom > box.top && other.top < box.bottom;
    });
  }

  // where the robot or its speech bubble goes when it's out, even if it's aside or tucked in right now
  function placeOf(el) {
    const corner = root.getBoundingClientRect();
    const left = corner.left + el.offsetLeft;
    const top = corner.top + el.offsetTop;
    return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
  }

  function updateAside() {
    if (!keepClear) return;
    const aside = coversForm(placeOf(launcher));
    root.classList.toggle("is-aside", aside);
    if (aside) nudge?.classList.remove("is-shown");
  }

  if (keepClear) {
    // the form grows with each question and as they type
    new ResizeObserver(queueLift).observe(keepClear);
    window.addEventListener("scroll", queueLift, { passive: true });
    window.addEventListener("resize", queueLift);
  }

  // ---------- start ----------

  // bring back the conversation from earlier pages, without replaying the animations
  for (const message of saved) {
    bubble(message, false);
    if (message.from === "them") {
      removeChipFor(topics.find((t) => t.question === message.text));
    }
  }

  root.hidden = false;
  if (nudge && !remembered(USED_KEY) && nudgesSoFar() < NUDGE_MAX) scheduleNudge(NUDGE_FIRST);
})();
