// About page "Ask me" chat. Tap a question or type one: it's sent as the visitor's bubble, I "type" for
// a moment, then my answer comes in.
// Every question, tapped or typed, goes to the AI (ask_ai.py: RAG over Knowledge-base/about.md).
// Only if it can't answer do the manual answers in about_data.py (ASK) step in.
// On a first visit it waits for about-intro.js to finish typing the intro, so the two don't play over each other.
// The matching, links and AI call live in ask-shared.js, shared with the corner assistant (assistant.js)
(function () {
  const THINK_MIN = 600;      // shortest time the "…" shows, in ms
  const THINK_PER_CHAR = 6;   // longer answers take a little longer to "type"
  const THINK_MAX = 1400;
  const CHIP_GAP = 70;        // between each question chip popping in

  const ask = document.getElementById("ask");
  const dataEl = document.getElementById("ask-data");
  if (!ask || !dataEl || !window.Ask) return;
  const { topics, fallback } = JSON.parse(dataEl.textContent);
  const thread = ask.querySelector(".ask-thread");
  const chips = ask.querySelector(".ask-chips");
  const form = ask.querySelector(".ask-form");
  const input = ask.querySelector(".ask-input");
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, calm ? 0 : ms));
  let busy = false;

  // ---------- the chat ----------

  // each question and its answer sit together, and the newest pair goes on top, right under the box
  function newPair() {
    const pair = document.createElement("div");
    pair.className = "ask-pair";
    thread.prepend(pair);
    return pair;
  }

  function bubble(pair, text, fromThem) {
    const p = document.createElement("p");
    p.className = `ask-bubble ${fromThem ? "ask-from-them" : "ask-from-me"}`;
    if (fromThem) p.textContent = text;
    else Ask.addText(p, text);
    pair.append(p);
    return p;
  }

  function dots(pair) {
    const p = document.createElement("p");
    p.className = "ask-bubble ask-from-me ask-dots";
    p.setAttribute("aria-hidden", "true");
    p.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
    pair.append(p);
    return p;
  }

  function setBusy(on) {
    busy = on;
    chips.classList.toggle("is-busy", on);
    form.classList.toggle("is-busy", on);
  }

  // question: what the visitor asked. reply: the topic that answers it, or a promise of the AI's answer
  async function respond(question, reply) {
    setBusy(true);
    const pair = newPair();
    bubble(pair, question, true);
    const typing = dots(pair);
    const started = performance.now();
    reply = await reply;

    // asked one of the chips' questions, by tapping or typing, so its chip goes
    const index = topics.indexOf(Ask.match(topics, question));
    if (index !== -1) chips.querySelector(`.ask-chip[data-topic="${index}"]`)?.remove();

    // instant answers still "type" for a moment; the AI's already took its time
    const typingTime = Math.min(THINK_MAX, THINK_MIN + reply.answer.length * THINK_PER_CHAR);
    await wait(Math.max(0, typingTime - (performance.now() - started)));
    typing.remove();
    const answer = bubble(pair, reply.answer, false);

    if (reply.link) {
      const link = document.createElement("a");
      link.className = "ask-link";
      link.href = reply.link.href;
      link.textContent = reply.link.text;
      answer.append(link);
    }
    answer.append(Ask.answerTools(reply.answer, "ask"));

    setBusy(false);
    // if the chip that had focus is gone, keep keyboard users in the chat
    if (document.activeElement === document.body) {
      (chips.querySelector(".ask-chip") || input).focus({ preventScroll: true });
    }
  }

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".ask-chip");
    if (!chip || busy) return;
    const question = chip.textContent.trim();
    chip.remove();
    respond(question, Ask.reply(form.dataset.endpoint, topics, fallback, question, topics[Number(chip.dataset.topic)]));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || busy) return;
    input.value = "";
    // the AI answers; the keywords only step in if it can't
    respond(question, Ask.reply(form.dataset.endpoint, topics, fallback, question));
  });

  // ---------- the placeholder ----------

  // "Ask me anything…" types in, waits, deletes itself, then each question does the same (ask-shared.js).
  // It stops while the box has focus (the text goes back to "Ask me anything…") and starts again on blur
  const hints = Ask.typingHints(input, topics);
  const cycleHints = hints.start;
  const stopHints = hints.stop;

  if (!calm) {
    input.addEventListener("focus", stopHints);
    input.addEventListener("blur", () => {
      if (!input.value) cycleHints();
    });
  }

  // ---------- voice ----------

  // the mic in the box (ask-shared.js). The typing placeholder pauses while it listens
  Ask.voiceInput({
    form,
    input,
    button: form.querySelector(".ask-mic"),
    onListening: () => stopHints(),
  });

  // ---------- showing it ----------

  function show() {
    if (ask.classList.contains("is-shown")) return;
    [...chips.children].forEach((chip, i) => {
      chip.style.animationDelay = calm ? "" : `${250 + i * CHIP_GAP}ms`;
    });
    ask.classList.add("is-shown");
    if (!calm && document.activeElement !== input) cycleHints();
  }

  // first visit: about-intro.js says when the intro is typed. Otherwise, or if it never says, show it now
  if (root.classList.contains("about-waiting")) {
    document.addEventListener("about:typed", show, { once: true });
    new MutationObserver((changes, observer) => {
      if (root.classList.contains("about-waiting")) return;
      observer.disconnect();
      show();
    }).observe(root, { attributes: true, attributeFilter: ["class"] });
  } else {
    show();
  }
})();
