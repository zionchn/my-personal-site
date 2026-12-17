// About page "Ask me" chat. Tap a question or type one: it's sent as the visitor's bubble, I "type" for
// a moment, then my answer comes in.
// Tapped questions and small talk ("hi", "how are you") answer straight from about_data.py (ASK).
// Typed questions go to the AI (ask_ai.py: RAG over Knowledge-base/about.md), and if it can't answer,
// to the keywords in ASK instead. On a first visit it waits for about-intro.js to finish typing the
// intro, so the two don't play over each other
(function () {
  const THINK_MIN = 600;      // shortest time the "…" shows, in ms
  const THINK_PER_CHAR = 6;   // longer answers take a little longer to "type"
  const THINK_MAX = 1400;
  const AI_TIMEOUT = 45000;   // give up on the AI and use the keywords after this long
  const CHIP_GAP = 70;        // between each question chip popping in

  const ask = document.getElementById("ask");
  const dataEl = document.getElementById("ask-data");
  if (!ask || !dataEl) return;
  const { topics, fallback } = JSON.parse(dataEl.textContent);
  const thread = ask.querySelector(".ask-thread");
  const chips = ask.querySelector(".ask-chips");
  const form = ask.querySelector(".ask-form");
  const input = ask.querySelector(".ask-input");
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, calm ? 0 : ms));
  let busy = false;

  // ---------- matching a typed question ----------

  // lower case, "what's" → "whats", everything else that isn't a letter or number → a space
  function normalise(text) {
    return ` ${text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
  }

  // the topic with the most keyword matches. Whole words only, so "hi" doesn't match "this",
  // and a phrase counts once per word in it. A tie goes to the one listed first.
  // Small talk ("how are you", "hi", "thanks") only answers when no real topic matches
  function match(text) {
    const words = normalise(text);
    const best = (smallTalk) => {
      let winner = null;
      let winnerScore = 0;
      for (const topic of topics) {
        if (Boolean(topic.small_talk) !== smallTalk) continue;
        let score = 0;
        for (const keyword of topic.keywords || []) {
          const phrase = normalise(keyword);
          if (words.includes(phrase)) score += phrase.trim().split(" ").length;
        }
        if (score > winnerScore) {
          winner = topic;
          winnerScore = score;
        }
      }
      return winner;
    };
    return best(false) || best(true);
  }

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
    else addText(p, text);
    pair.append(p);
    return p;
  }

  // my answers can mention links (GitHub, LinkedIn…): those become real links, the rest stays plain text
  function addText(p, text) {
    for (const part of text.split(/(https:\/\/[^\s<>"')]+)/)) {
      if (!part.startsWith("https://")) {
        p.append(part);
        continue;
      }
      const url = part.replace(/[.,!?;:]+$/, ""); // a full stop after a link isn't part of it
      const a = document.createElement("a");
      a.href = url;
      a.textContent = url.replace(/^https:\/\/(www\.)?/, "");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      p.append(a, part.slice(url.length));
    }
  }

  // ---------- asking the AI ----------

  // resolves with {answer, link} like the topics in ASK, or rejects so the keywords can answer
  async function askAI(question) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT);
    try {
      const response = await fetch(form.dataset.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok || !data.ok || typeof data.answer !== "string") throw new Error("no answer");
      return { answer: data.answer, link: data.link };
    } finally {
      clearTimeout(timer);
    }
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
    const index = topics.indexOf(reply);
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
      answer.append(document.createElement("br"), link);
    }

    setBusy(false);
    // if the chip that had focus is gone, keep keyboard users in the chat
    if (document.activeElement === document.body) {
      (chips.querySelector(".ask-chip") || input).focus({ preventScroll: true });
    }
  }

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".ask-chip");
    if (!chip || busy) return;
    respond(chip.textContent.trim(), topics[Number(chip.dataset.topic)]);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || busy) return;
    input.value = "";
    const local = match(question);
    // "hi", "how are you", "thanks": answered here, instantly and for free. Everything else: the AI
    const reply = local?.small_talk ? local : askAI(question).catch(() => local || fallback);
    respond(question, reply);
  });

  // ---------- showing it ----------

  function show() {
    if (ask.classList.contains("is-shown")) return;
    [...chips.children].forEach((chip, i) => {
      chip.style.animationDelay = calm ? "" : `${250 + i * CHIP_GAP}ms`;
    });
    ask.classList.add("is-shown");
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
