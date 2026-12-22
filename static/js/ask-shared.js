// What the About page chat (about-ask.js) and the corner assistant (assistant.js) have in common:
// matching a typed question to the keyword answers in about_data.py, turning links in an answer
// into real links, and asking the AI (POST /about/ask, see ask_ai.py).
window.Ask = (function () {
  const AI_TIMEOUT = 45000;   // give up on the AI and use the keywords after this long

  // lower case, "what's" → "whats", everything else that isn't a letter or number → a space
  function normalise(text) {
    return ` ${text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
  }

  // the topic with the most keyword matches. Whole words only, so "hi" doesn't match "this",
  // and a phrase counts once per word in it. A tie goes to the one listed first.
  // Small talk ("how are you", "hi", "thanks") only answers when no real topic matches
  function match(topics, text) {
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

  // answers can mention links (GitHub, LinkedIn…): those become real links, the rest stays plain text.
  // The AI often leaves out the https://, so github.com/zionchn counts too. It needs a common ending and
  // something after the slash, so contact.html or AI/ML don't turn into links
  const LINK = /(https:\/\/[^\s<>"')]+|\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|app|ai|me|co|ng)\/[^\s<>"')]+)/i;

  function addText(el, text) {
    // split() puts what matched LINK at the odd places
    text.split(LINK).forEach((part, i, parts) => {
      if (i % 2 === 0 || /[@/]$/.test(parts[i - 1])) { // after @ or / it's the end of something else, like an email
        el.append(part);
        return;
      }
      const url = part.replace(/[.,!?;:]+$/, ""); // a full stop after a link isn't part of it
      const address = url.replace(/^https:\/\//i, "");
      const a = document.createElement("a");
      a.href = `https://${address}`;
      a.textContent = address.replace(/^www\./i, "");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      el.append(a, part.slice(url.length));
    });
  }

  // resolves with {answer, link} like the topics in ASK, or rejects so the keywords can answer
  async function askAI(endpoint, question) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT);
    try {
      const response = await fetch(endpoint, {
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

  // the whole decision for a question: every question goes to the AI first. Only if it fails do
  // the manual answers step in: the chip's own topic (if a chip was tapped), then the keywords,
  // then the "don't know" answer
  function reply(endpoint, topics, fallback, question, topic) {
    return askAI(endpoint, question).catch(() => topic || match(topics, question) || fallback);
  }

  // the input's placeholder as a typewriter: "Ask me anything…" types in, waits with a blinking caret,
  // deletes itself, then each suggested question does the same. After one round it rests on
  // "Ask me anything…", so nothing on the page keeps moving forever.
  // start() begins (or restarts) the round, stop() ends it and puts "Ask me anything…" back
  const HINT_TYPE = 55;      // per letter, in ms
  const HINT_DELETE = 28;
  const HINT_HOLD = 2300;    // how long a whole line stays up
  const HINT_GAP = 350;      // empty box between lines
  const HINT_BLINK = 530;    // caret on/off while a line is held
  const CARET = "|";         // a placeholder can't be styled, so the caret is just a character on the end

  function typingHints(input, topics) {
    const firstHint = input.placeholder;
    const hints = [firstHint, ...topics.filter((t) => t.question && !t.small_talk).map((t) => `Ask: ${t.question}`)];
    let run = 0;             // bumped to stop the current loop

    async function start() {
      const mine = ++run;
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const stopped = () => mine !== run;
      for (const text of hints) {
        for (let n = 1; n <= text.length; n++) {
          if (stopped()) return;
          input.placeholder = text.slice(0, n) + CARET;
          await pause(HINT_TYPE * (0.6 + Math.random() * 0.8));
        }
        // the caret blinks while the whole line is up
        for (let held = 0, on = true; held < HINT_HOLD; held += HINT_BLINK, on = !on) {
          if (stopped()) return;
          input.placeholder = text + (on ? CARET : "");
          await pause(Math.min(HINT_BLINK, HINT_HOLD - held));
        }
        for (let n = text.length - 1; n >= 0; n--) {
          if (stopped()) return;
          input.placeholder = text.slice(0, n) + CARET;
          await pause(HINT_DELETE);
        }
        if (stopped()) return;
        input.placeholder = "";
        await pause(HINT_GAP);
      }
      if (!stopped()) input.placeholder = firstHint;
    }

    function stop() {
      run++;
      input.placeholder = firstHint;
    }

    return { start, stop };
  }

  // the little dark toolbar on my answers: copy the answer. prefix is the chat's class prefix
  // ("ask" on the About page, "assistant" in the corner), so each styles its own
  const COPY_ICON = '<svg class="is-idle" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>'
    + '<svg class="is-done" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function answerTools(text, prefix) {
    const bar = document.createElement("span");
    bar.className = `${prefix}-tools`;
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = `${prefix}-tool`;
    copy.setAttribute("aria-label", "Copy answer");
    copy.title = "Copy";
    copy.innerHTML = COPY_ICON;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.classList.add("is-copied");
        copy.setAttribute("aria-label", "Copied");
        setTimeout(() => {
          copy.classList.remove("is-copied");
          copy.setAttribute("aria-label", "Copy answer");
        }, 1500);
      } catch (e) {}
    });
    bar.append(copy);
    return bar;
  }

  // ---------- asking by voice ----------
  // Uses the browser's own speech recognition, so there's nothing to set up and nothing to pay for.
  // Needs Chrome, Edge or Safari (Firefox can't), so the mic only shows where it works

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  // tap the mic, speak, and the words fill the box as they're heard. When they stop talking, the
  // question is sent (form.requestSubmit). Tap the mic again to stop early.
  // onListening(true/false) lets each chat pause its typing placeholder meanwhile
  function voiceInput({ form, input, button, onListening }) {
    if (!Recognition || !button) return;
    button.hidden = false;
    let listening = null;     // the recognition running right now

    function finish() {
      listening = null;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", "Ask with your voice");
      form.classList.remove("is-listening");
      onListening?.(false);
    }

    button.addEventListener("click", () => {
      if (listening) return listening.stop();
      const heard = new Recognition();
      heard.lang = navigator.language?.startsWith("en") ? navigator.language : "en-GB";
      heard.interimResults = true;
      heard.continuous = false;   // stops by itself once they stop talking
      let text = "";
      let blocked = false;

      heard.onresult = (event) => {
        text = [...event.results].map((r) => r[0].transcript).join("").trim();
        input.value = text.slice(0, Number(input.maxLength) > 0 ? input.maxLength : 200);
      };
      heard.onerror = (event) => {
        blocked = event.error === "not-allowed" || event.error === "service-not-allowed";
      };
      heard.onend = () => {
        finish();
        if (blocked) input.placeholder = "Mic blocked. Allow it in your browser to ask by voice";
        if (input.value.trim()) form.requestSubmit();
      };

      try {
        heard.start();
      } catch (e) {
        return;
      }
      listening = heard;
      input.value = "";
      button.setAttribute("aria-pressed", "true");
      button.setAttribute("aria-label", "Stop listening");
      form.classList.add("is-listening");
      onListening?.(true);
      input.placeholder = "Listening…";
    });
  }

  return { match, addText, askAI, reply, typingHints, answerTools, voiceInput };
})();
