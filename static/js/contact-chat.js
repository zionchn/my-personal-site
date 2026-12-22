// Contact page:
// 1. a live line with my local time and when I'm likely to reply
// 2. the form as a chat: each question types in, the visitor answers, the answer becomes a bubble
//    (click it to change it). contact.js still checks and sends the form, this only changes how it looks.
//    After a refresh, the questions already answered are back as bubbles and it carries on from there
// 3. once sent, the answers break apart and blow away, then a thank-you types in
(function () {
  const TIMEZONE = "Africa/Lagos"; // my time zone (all of Nigeria, including Abuja, uses this one)
  const PLACE = "Abuja";
  // what the clock line says, by my local hour (from is included, to isn't)
  const STATUS = [
    { from: 0, to: 7, awake: false, text: "I’m probably asleep, so I’ll reply in the morning." },
    { from: 7, to: 9, awake: true, text: "I’m just starting my day, so I’ll reply soon." },
    { from: 9, to: 18, awake: true, text: "I’m around, so expect a reply within the day." },
    { from: 18, to: 23, awake: true, text: "I’m winding down, so I’ll likely reply tomorrow." },
    { from: 23, to: 24, awake: false, text: "I’m probably asleep, so I’ll reply in the morning." },
  ];

  const TYPE_SPEED = 28;   // average time per letter of a question, in ms
  const BLOW_TIME = 1100;  // how long one letter takes to blow away, in ms
  const MAX_MESSAGE = 5000;
  const EMAIL_RE = /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/; // same check as contact.js

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const random = (min, max) => min + Math.random() * (max - min);
  const reduceMotion = () => !window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  /* ------------------------------------------------------------- 1. clock */

  const clock = document.getElementById("contact-clock");
  if (clock) {
    const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, hour: "numeric", minute: "2-digit" });
    const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "numeric", hourCycle: "h23" });
    const dot = document.createElement("span");
    dot.className = "clock-dot";
    dot.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    clock.append(dot, text);

    const tick = () => {
      const now = new Date();
      const hour = Number(hourFormat.format(now));
      const status = STATUS.find((s) => hour >= s.from && hour < s.to) || STATUS[0];
      text.textContent = `It’s ${timeFormat.format(now)} in ${PLACE} for me right now. ${status.text}`;
      dot.classList.toggle("is-awake", status.awake);
    };
    tick();
    setInterval(tick, 20000);
    clock.hidden = false;
  }

  /* -------------------------------------------------------------- 2. chat */

  const form = document.getElementById("contact-form");
  if (!form || typeof window.typeText !== "function") return; // plain form, still works

  const editor = document.getElementById("message");
  const ready = form.querySelector(".chat-ready");
  const status = document.getElementById("form-status");
  const done = document.getElementById("chat-done");
  const doneText = document.getElementById("chat-done-text");
  const again = document.getElementById("chat-again");

  const steps = [...form.querySelectorAll(".chat-step")].map((el) => ({
    el,
    key: el.dataset.step,
    question: el.querySelector(".chat-q"),
    answerBubble: el.querySelector(".chat-a"),
    control: document.getElementById(el.dataset.step),
    asked: false,
    answered: false,
  }));
  const step = (key) => steps.find((s) => s.key === key);

  form.classList.add("chat-mode");
  steps.forEach((s) => { s.question.hidden = true; });

  // types a bubble in (or just shows it, for visitors who asked for less motion)
  async function say(bubble) {
    bubble.hidden = false;
    if (reduceMotion()) return;
    const finish = await typeText(bubble, { speed: TYPE_SPEED });
    finish();
  }

  function valueOf(s) {
    return s.key === "message" ? editor.innerText.trim() : s.control.value.trim();
  }

  function problemWith(s) {
    const value = valueOf(s);
    if (s.key === "name" && !value) return "Please enter your name.";
    if (s.key === "email" && !EMAIL_RE.test(value)) return "Please enter a valid email address.";
    if (s.key === "message" && !value) return "Please write a message.";
    if (s.key === "message" && value.length > MAX_MESSAGE) return `Keep your message under ${MAX_MESSAGE} characters.`;
    return "";
  }

  function showProblem(s, message) {
    document.getElementById(`${s.key}-error`).textContent = message;
    s.control.setAttribute("aria-invalid", "true");
    s.control.focus();
  }

  function scrollTo(el) {
    el.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
  }

  // the "Nice to meet you, …" question uses their name
  function personalise() {
    const q = step("message").question;
    q.textContent = q.dataset.template.replace("{name}", valueOf(step("name")) || "there");
  }

  function open(s, focus = true) {
    s.el.classList.add("is-open");
    if (focus) s.control.focus({ preventScroll: true });
    scrollTo(s.el);
  }

  async function ask(s, focus = true) {
    s.asked = true;
    if (s.key === "message") personalise();
    s.el.classList.add("is-asked");
    scrollTo(s.el);
    await say(s.question);
    open(s, focus);
  }

  let readyTyped = false;
  async function showReady(focus = true) {
    form.classList.add("is-ready");
    if (!readyTyped) {
      readyTyped = true;
      await say(ready);
    } else {
      ready.hidden = false;
    }
    if (focus) form.querySelector(".submit").focus({ preventScroll: true });
    scrollTo(form.querySelector(".submit"));
  }

  function hideReady() {
    form.classList.remove("is-ready");
    ready.hidden = true;
  }

  // which questions have been answered, for the tab, to go with the draft contact.js keeps
  const ANSWERED_KEY = "contact-answered";
  function saveAnswered() {
    const keys = steps.filter((s) => s.answered).map((s) => s.key);
    try { sessionStorage.setItem(ANSWERED_KEY, JSON.stringify(keys)); } catch (e) {}
  }

  // swaps a question's field for a bubble with their answer
  function settle(s) {
    // read the answer before its field is hidden: a hidden message loses its line breaks
    const value = valueOf(s);
    s.answered = true;
    s.el.classList.remove("is-open");
    s.el.classList.add("is-answered");
    s.answerBubble.textContent = value;
    s.answerBubble.setAttribute("aria-label", `Edit your ${s.key}: ${value.slice(0, 80)}`);
    s.answerBubble.hidden = false;
  }

  function answer(s) {
    const problem = problemWith(s);
    if (problem) {
      showProblem(s, problem);
      return;
    }
    settle(s);
    saveAnswered();
    if (s.key === "name" && step("message").asked) personalise();

    const next = steps.find((other) => !other.answered);
    if (!next) showReady();
    else if (!next.asked) ask(next);
    else open(next);
  }

  function edit(s) {
    s.answered = false;
    s.answerBubble.hidden = true;
    s.el.classList.remove("is-answered");
    saveAnswered();
    hideReady();
    open(s);
  }

  steps.forEach((s) => {
    s.el.querySelector(".chat-next").addEventListener("click", () => answer(s));
    s.answerBubble.addEventListener("click", () => edit(s));
  });

  // Enter moves on (Ctrl / Cmd + Enter in the message, where Enter makes a new line)
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    const s = steps.find((other) => other.control === e.target);
    if (!s) return;
    if (s.key === "message" && !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    answer(s);
  });

  // the server found a problem: open that answer again
  form.addEventListener("contact:errors", (e) => {
    const s = step(e.detail.fields[0]);
    if (s && s.answered) edit(s);
  });

  /* ------------------------------------------------- 3. sent: blow it away */

  // splits a bubble's text into letters, keeping words together so the bubble keeps its shape
  function splitLetters(el) {
    const letters = [];
    const parts = el.textContent.split(/(\s+)/);
    el.textContent = "";
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { el.append(part); continue; }
      const word = document.createElement("span");
      word.className = "chat-word";
      for (const ch of part) {
        const letter = document.createElement("span");
        letter.className = "chat-letter";
        letter.textContent = ch;
        word.append(letter);
        letters.push(letter);
      }
      el.append(word);
    }
    return letters;
  }

  async function blowAway() {
    if (reduceMotion()) return;
    form.classList.add("is-blowing");
    const flights = [];
    let n = 0;
    for (const s of steps) {
      for (const letter of splitLetters(s.answerBubble)) {
        const delay = Math.min(n++ * 6, 700) + random(0, 200); // a gust that sweeps through the words
        flights.push(letter.animate([
          { transform: "none", opacity: 1 },
          { transform: `translate(${random(120, 420)}px, ${-random(40, 260)}px) rotate(${random(-200, 200)}deg)`, opacity: 0 },
        ], { duration: BLOW_TIME * random(0.8, 1.2), delay, easing: "cubic-bezier(0.4, 0, 0.7, 0.4)", fill: "forwards" }).finished);
      }
    }
    // the empty bubbles and my questions fade once the letters are on their way
    const bubbles = [...form.querySelectorAll(".chat-q:not([hidden]), .chat-a:not([hidden]), .submit")];
    bubbles.forEach((b, i) => flights.push(b.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 400, delay: 500 + i * 60, fill: "forwards" },
    ).finished));
    await Promise.all(flights).catch(() => {});
    form.classList.remove("is-blowing");
  }

  form.addEventListener("contact:sent", async (e) => {
    const { name, email } = e.detail;
    try { sessionStorage.removeItem(ANSWERED_KEY); } catch (err) {}
    await blowAway();
    form.classList.add("is-sent");
    doneText.textContent = `Sent! Thanks, ${name}. I’ll reply to ${email} soon.`;
    done.hidden = false;
    await say(doneText);
    again.hidden = false;
  });

  again.addEventListener("click", () => {
    done.hidden = true;
    again.hidden = true;
    status.textContent = "";
    status.className = "form-status";
    form.classList.remove("is-sent", "is-ready");
    ready.hidden = true;
    readyTyped = false;
    form.querySelectorAll(".chat-q, .chat-a, .submit").forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
    steps.forEach((s) => {
      s.asked = false;
      s.answered = false;
      s.question.hidden = true;
      s.answerBubble.hidden = true;
      s.el.classList.remove("is-asked", "is-open", "is-answered");
    });
    ask(steps[0]);
  });

  // start: bring back what was answered before a refresh, without typing it all again
  let before = [];
  try { before = JSON.parse(sessionStorage.getItem(ANSWERED_KEY)) || []; } catch (e) {}
  for (const s of steps) {
    if (!before.includes(s.key)) continue;
    if (s.key === "message") personalise();
    s.el.classList.add("is-asked", "is-open"); // its field has to be on screen to be read
    if (problemWith(s)) {
      s.el.classList.remove("is-asked", "is-open");
      continue;
    }
    s.asked = true;
    s.question.hidden = false;
    settle(s);
  }

  // then the next question types in (its field isn't focused, so the page doesn't jump)
  again.hidden = true;
  const first = steps.find((s) => !s.answered);
  if (first) ask(first, false);
  else showReady(false);
})();
