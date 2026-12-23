// The little films on the home page's project cards. Each one is an SVG (templates/films/), and a function
// here that says how it looks at any moment: draw(3.2) is the film 3.2 seconds in. So pausing, looping and
// the ring around the pause button come for free. film-player.js plays them
//
// To add one: draw templates/films/<name>.html, add <name> below, and set "film" in works_data.py.
// Each function gets the film's parts (whatever has data-part) and returns:
//   seconds: how long it is
//   end:     a moment near the end that sums it up, shown while the film isn't playing
//   draw(t): sets everything for that moment
const FILMS = (() => {
  // ---------- helpers ----------

  const smooth = (p) => 1 - (1 - p) ** 3;                                          // fast, then slows down
  const both = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);          // slow, fast, slow
  const springy = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;              // goes a little past, comes back
  const even = (p) => p;

  // how far along something is, from 0 to 1, if it starts at `start` and takes `time` seconds
  const at = (t, start, time, ease = smooth) => ease(Math.min(Math.max((t - start) / time, 0), 1));
  const mix = (from, to, p) => from + (to - from) * p;

  // only touches the page when something really changed
  function set(el, name, value) {
    const text = typeof value === "number" ? String(Math.round(value * 1000) / 1000) : value;
    el._set = el._set || {};
    if (el._set[name] === text) return;
    el._set[name] = text;
    el.setAttribute(name, text);
  }

  const show = (el, amount) => set(el, "opacity", amount);
  const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // moves something, and scales it from its middle
  function move(el, x, y, scale = 1) {
    if (!el._middle) {
      const box = el.getBBox();
      el._middle = [box.x + box.width / 2, box.y + box.height / 2];
    }
    const [mx, my] = el._middle;
    const n = (value) => Math.round(value * 100) / 100;
    set(el, "transform", `translate(${n(mx + x)} ${n(my + y)}) scale(${n(scale)}) translate(${n(-mx)} ${n(-my)})`);
  }

  // a button being pressed: dips and comes back
  const press = (el, t, when) => move(el, 0, 0, 1 - 0.08 * Math.sin(Math.PI * at(t, when, 0.28, even)));

  // draws a line on (they all have pathLength="1"). At 0 it's hidden, or its round end would show as a dot
  function stroke(el, amount) {
    set(el, "stroke-dashoffset", 1 - amount);
    show(el, amount > 0 ? 1 : 0);
  }

  // types `text` from `start`, with a caret after it. Returns when it's done, in seconds
  function typing({ typed, caret, hint }, text, start, letterTime = 0.055) {
    const done = start + text.length * letterTime;
    const left = Number(typed.getAttribute("x"));
    return {
      done,
      draw(t) {
        const count = Math.floor(at(t, start, done - start, even) * text.length);
        write(typed, text.slice(0, count));
        set(caret, "x", left + (count ? typed.getComputedTextLength() + 1.5 : 0));
        // solid while it types, blinking before that
        const blinking = t < start && t % 0.6 > 0.35;
        show(caret, t < done + 0.3 && !blinking ? 1 : 0);
        if (hint) show(hint, count ? 0 : 1);
      },
    };
  }

  // every film fades in, and out before it starts over
  const fadeScene = (scene, t, seconds) => show(scene, at(t, 0, 0.35, even) * (1 - at(t, seconds - 0.4, 0.35, even)));

  // ---------- the films ----------

  // the assistant: question, search, the 4 closest notes, answer
  function assistant(parts) {
    const { scene, bubble, notes, answer, line1, line2, send } = parts;
    const seconds = 10.5;
    const question = typing(parts, "What are you good at?", 0.7);
    const SENT = question.done + 0.35;
    const SEARCH = SENT + 0.9;
    const PICK = SEARCH + 1.35;
    const ANSWER = PICK + 0.75;
    const LETTER = 0.021;

    const cards = [...notes.querySelectorAll("[data-note]")].map((el) => ({
      el,
      picked: el.dataset.note === "1",
      middle: el.dataset.middle.split(" ").map(Number),
      pick: el.querySelector("[data-part=pick]"),
      name: el.querySelector("text"),
    }));
    const lines = [line1, line2].map((el) => ({ el, text: el.textContent }));

    return {
      seconds, end: 8.8,
      draw(t) {
        fadeScene(scene, t, seconds);
        question.draw(t);
        if (t > SENT) { // off it goes
          write(parts.typed, "");
          show(parts.caret, 0);
          show(parts.hint, 1);
        }
        press(send, t, SENT - 0.12);

        const sent = at(t, SENT, 0.55);
        show(bubble, at(t, SENT, 0.15, even));
        move(bubble, mix(-190, 0, sent), mix(150, 0, sent));

        show(notes, t > SENT && t < ANSWER + 0.5 ? 1 : 0);
        cards.forEach(({ el, picked, middle, pick, name }, i) => {
          const appear = at(t, SENT + 0.35 + i * 0.045, 0.4, springy);
          const looked = Math.sin(Math.PI * at(t, SEARCH + i * 0.1, 0.35, even)); // the search passing over it
          const chosen = at(t, PICK, 0.25);
          const go = at(t, ANSWER - 0.1, 0.45, both);
          show(pick, picked ? Math.max(looked * 0.22, chosen) : looked * 0.22);
          set(name, "class", picked && chosen > 0.5 ? "film-on-accent" : "");
          show(el, Math.min(appear, 1) * (picked ? 1 - at(t, ANSWER + 0.15, 0.2, even) : 1 - 0.82 * chosen - 0.18 * go));
          move(el, picked ? (200 - middle[0]) * go : 0, picked ? (111 - middle[1]) * go : 0,
               picked ? mix(appear, 0.5, go) : appear);
        });

        const open = at(t, ANSWER + 0.15, 0.4);
        show(answer, at(t, ANSWER + 0.15, 0.15, even));
        move(answer, 0, 0, mix(0.86, 1, open));
        let letters = Math.floor((t - ANSWER - 0.4) / LETTER);
        for (const { el, text } of lines) {
          write(el, text.slice(0, Math.max(letters, 0)));
          letters -= text.length;
        }
      },
    };
  }

  // the data generator: describe it, press the button, and the table fills in
  function dataGenerator(parts) {
    const { scene, table, button, file1, file2 } = parts;
    const seconds = 9;
    const cells = [...scene.querySelectorAll("[data-cell]")];
    const prompt = typing(parts, "Car spare parts shop", 0.7);
    const PRESSED = prompt.done + 0.3;
    const FILL = PRESSED + 0.75;
    const FILES = FILL + cells.length * 0.085 + 0.4;

    return {
      seconds, end: 7.8,
      draw(t) {
        fadeScene(scene, t, seconds);
        prompt.draw(t);
        press(button, t, PRESSED);
        // while it's thinking, the empty table breathes
        const thinking = t > PRESSED && t < FILL;
        show(table, at(t, PRESSED + 0.15, 0.3, even) * (thinking ? 0.7 + 0.3 * Math.cos((t - PRESSED) * 14) : 1));
        cells.forEach((cell, i) => {
          const p = at(t, FILL + i * 0.085, 0.3);
          show(cell, p);
          set(cell, "transform", `translate(0 ${Math.round((1 - p) * 70) / 10})`);
        });
        [file1, file2].forEach((file, i) => {
          show(file, at(t, FILES + i * 0.16, 0.12, even));
          move(file, 0, mix(16, 0, at(t, FILES + i * 0.16, 0.45, springy)));
        });
      },
    };
  }

  // the price model: the first model's predictions, then the better one's
  function priceModel(parts) {
    const { scene, perfect, dots, model1, model2, score } = parts;
    const seconds = 10;
    const MOVE = 4.6;
    const points = [...dots.children].map((el) => {
      const [fromX, fromY] = el.dataset.from.split(" ").map(Number);
      const x = Number(el.getAttribute("cx"));
      const y = Number(el.getAttribute("cy"));
      return { el, fromX, fromY, x, y, late: (fromX - 46) / 214 }; // late: 0 on the left, 1 on the right
    });

    return {
      seconds, end: 8.6,
      draw(t) {
        fadeScene(scene, t, seconds);
        points.forEach(({ el, fromX, fromY, x, y, late }) => {
          const drop = at(t, 0.4 + late * 1.3, 0.5, springy);
          const go = at(t, MOVE + late * 0.5, 1.1, both);
          set(el, "r", Math.max(2.6 * drop, 0));
          set(el, "cx", mix(fromX, x, go));
          set(el, "cy", mix(fromY, y, go));
        });
        stroke(perfect, at(t, 1.9, 0.8, both));
        // and from the first model's colour to the second's (works-strip.css)
        set(scene, "style", `--second-model: ${Math.round(at(t, MOVE, 1.6, both) * 100)}%`);
        const swap = at(t, MOVE, 0.5, even);
        show(model1, at(t, 0.4, 0.3, even) * (1 - Math.min(swap * 2, 1)));
        show(model2, Math.max(swap * 2 - 1, 0));
        const value = mix(0, 0.75, at(t, 1.9, 1.1)) + 0.04 * at(t, MOVE + 0.3, 1.3, both);
        write(score, value.toFixed(2));
        show(score, at(t, 1.8, 0.3, even));
      },
    };
  }

  // Injective Lounge: an address goes in, the topics roll, and one is yours
  function lounge(parts) {
    const { scene, form, topic, reel, button } = parts;
    const seconds = 9;
    const last = reel.children.length - 1;
    const address = typing(parts, "inj1zq8f…w4k7", 0.8, 0.075);
    const PRESSED = address.done + 0.35;
    const ROLL = PRESSED + 0.55;

    return {
      seconds, end: 7.6,
      draw(t) {
        fadeScene(scene, t, seconds);
        address.draw(t);
        press(button, t, PRESSED);
        const leave = at(t, PRESSED + 0.25, 0.3, both);
        show(form, 1 - leave);
        move(form, 0, -14 * leave);
        const enter = at(t, PRESSED + 0.45, 0.4);
        show(topic, enter);
        move(topic, 0, 14 * (1 - enter));
        // slows down like a wheel, and tips just past the last one before it settles
        const roll = at(t, ROLL, 2.6, (p) => 1 - (1 - p) ** 4);
        const tip = Math.sin(Math.PI * at(t, ROLL + 2.1, 0.6, even)) * 0.09;
        set(reel, "transform", `translate(0 ${Math.round(-48 * (roll * last + tip) * 100) / 100})`);
      },
    };
  }

  // the watermark placer: text in the corner, then a logo there instead
  function watermark(parts) {
    const { panel, form, upload, apply, choose, mark, logo } = parts;
    const seconds = 10;
    const text = typing(parts, "Zion Chukwunelo", 1, 0.07);
    const APPLY = text.done + 0.35;
    const UPLOAD = APPLY + 2.5;

    // stamped on: comes down from a bit bigger
    function stamp(el, t, when, strength) {
      const p = at(t, when, 0.32, springy);
      show(el, at(t, when, 0.12, even) * strength);
      return mix(1.35, 1, p);
    }

    return {
      seconds, end: 7.8,
      draw(t) {
        text.draw(t);
        const inOut = at(t, 0.3, 0.45) * (1 - at(t, UPLOAD + 0.7, 0.35, both));
        show(panel, inOut);
        move(panel, 0, mix(-24, 0, inOut));
        const swap = at(t, APPLY + 1.3, 0.4, even);
        show(form, 1 - Math.min(swap * 2, 1));
        show(upload, Math.max(swap * 2 - 1, 0));
        press(apply, t, APPLY);
        press(choose, t, UPLOAD);

        // no fade between rounds: it's a photo, so only what's on it goes
        const out = 1 - at(t, seconds - 0.4, 0.35, even);
        move(mark, 0, 0, stamp(mark, t, APPLY + 0.2, (170 / 255) * (t < UPLOAD + 0.2 ? 1 : 0)));
        const size = stamp(logo, t, UPLOAD + 0.2, 0.75 * out);
        set(logo, "transform", `translate(385 196) scale(${Math.round(size * 100) / 100})`);
      },
    };
  }

  // tic tac toe: a win on Easy, a draw on Impossible
  function ticTacToe(parts) {
    const { scene, marker, result, board, easy, strike } = parts;
    const seconds = 12.5;
    const levels = [...scene.querySelectorAll("[data-level]")];
    const movesIn = (group) => [...group.querySelectorAll("[data-move]")].map((el) => [...el.children]);
    const first = { moves: movesIn(easy), start: 0.8, gap: 0.42 };
    const second = { moves: movesIn(board), start: 5.6, gap: 0.42 };
    const WON = first.start + first.moves.length * first.gap + 0.1;
    const HARDER = WON + 1.6;
    const DRAWN = second.start + second.moves.length * second.gap + 0.1;

    function play({ moves, start, gap }, t) {
      moves.forEach((strokes, i) => {
        const when = start + i * gap;
        if (strokes.length === 1) stroke(strokes[0], at(t, when, 0.32, both));
        else strokes.forEach((line, j) => stroke(line, at(t, when + j * 0.14, 0.16)));
      });
    }

    return {
      seconds, end: 11.3,
      draw(t) {
        fadeScene(scene, t, seconds);
        play(first, t);
        play(second, t);
        stroke(strike, at(t, WON, 0.35, both));
        show(easy, 1 - at(t, HARDER, 0.3, even));
        show(board, t > HARDER ? 1 : 0);

        // Easy, past Medium, to Impossible; the box behind them grows to fit
        const to = at(t, HARDER + 0.1, 0.7, both);
        set(marker, "y", mix(22, 106, to));
        set(marker, "width", mix(74, 136, to));
        levels.forEach((el, i) => show(el, mix(0.45, 1, Math.max(1 - Math.abs(to * 2 - i), 0))));

        const drawn = t > HARDER;
        write(result, drawn ? "It’s a draw" : "X wins");
        show(result, drawn ? at(t, DRAWN, 0.3, even) : at(t, WON + 0.2, 0.3, even) * (1 - at(t, HARDER - 0.3, 0.25, even)));
      },
    };
  }

  return {
    assistant,
    "data-generator": dataGenerator,
    "price-model": priceModel,
    lounge,
    watermark,
    "tic-tac-toe": ticTacToe,
  };
})();
