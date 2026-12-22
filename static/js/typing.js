// Types out the text that's already inside an element. Used by home-hero.js and contact-chat.js.
// Every letter is in place from the start, just invisible, so nothing shifts while typing.
// Resolves when the last letter is in, with a function that takes the caret away.
// skip: a promise. Once it resolves, the rest of the letters come in at once.
// onLetter: called with each letter as it comes in
window.typeText = async function (el, { speed = 75, linePause = 300, startAfter = 0, skip = null, onLetter = null } = {}) {
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const wait = (ms) => (skip ? Promise.race([pause(ms), skip]) : pause(ms));
  const original = [...el.childNodes];

  const letters = document.createElement("span");
  letters.setAttribute("aria-hidden", "true");
  for (const node of original) {
    if (node.nodeType !== Node.TEXT_NODE) {
      letters.append(node.cloneNode(true)); // a <br>
      continue;
    }
    // line breaks and indents in the HTML count as a single space, like the browser shows them
    for (const letter of node.textContent.replace(/\s+/g, " ")) {
      const span = document.createElement("span");
      span.className = "type-letter";
      span.textContent = letter;
      letters.append(span);
    }
  }

  // screen readers get the whole sentence instead of single letters
  const sentence = document.createElement("span");
  sentence.className = "sr-only";
  sentence.textContent = original.map((node) => node.textContent || " ").join("");

  el.replaceChildren(sentence, letters);
  el.style.visibility = "visible";

  await wait(startAfter);
  let last = null;
  for (const span of letters.querySelectorAll(".type-letter")) {
    const newLine = last && span.previousSibling !== last;
    // a little uneven, like a person typing
    await wait(speed * (0.6 + Math.random() * 0.8) + (newLine ? linePause : 0));
    if (last) last.classList.remove("has-caret");
    span.classList.add("is-typed", "has-caret");
    onLetter?.(span);
    last = span;
  }

  return () => el.replaceChildren(...original);
};
