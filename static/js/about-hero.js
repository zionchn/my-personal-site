// About hero: tiny pixels blow in on a breeze and settle into the picture,
// then the title is typed in on top of it, and the bio fades in last.
// about.html adds "hero-intro" to <html> to hide them until they're ready,
// and leaves it off for visitors who asked for less motion
(function () {
  const REVEAL_TIME = 3000; // how long the whole picture takes, in ms
  const FLY_TIME = 1300;    // how long each pixel floats before it lands
  const PIXEL_SIZE = 3;     // in px
  const MAX_PIXELS = 150000; // very big screens get bigger pixels instead of more of them
  const GRAIN = 2;          // how many canvas pixels wide each one is drawn
  const DRIFT = 260;        // how far the breeze can carry a pixel, in px
  const SWAY = 22;          // how much it wobbles on the way, in px
  const PATCHES = 9;        // how many places the picture starts growing from
  const STRAYS = 0.2;       // share of pixels that ignore the patches and land anywhere
  const TYPE_SPEED = 75;    // average time per letter, in ms
  const LINE_PAUSE = 300;   // extra wait before the second line
  const CARET_LINGER = 1800; // how long the caret keeps blinking at the end

  const root = document.documentElement;
  const hero = document.querySelector(".about-hero");
  if (!hero || !root.classList.contains("hero-intro")) return;

  const img = hero.querySelector(".about-hero-img");
  const title = hero.querySelector(".about-hero-title");
  const bio = hero.querySelector(".about-hero-bio");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // the picture's colours, exactly as it sits in the hero: full width, cropped from the top
  function readPicture(width, height, scale) {
    const heroRect = hero.getBoundingClientRect();
    const rect = img.getBoundingClientRect();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.drawImage(
      img, 0, 0, img.naturalWidth, (img.naturalWidth * rect.height) / rect.width,
      rect.left - heroRect.left, rect.top - heroRect.top, rect.width, rect.height
    );
    return new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
  }

  // decide where every pixel blows in from and when it sets off, earliest first.
  // They're packed into one long list of numbers, FIELDS per pixel, to keep drawing fast
  const FIELDS = 6; // x, y, how far off it starts (dx, dy), wobble phase, delay
  function makePixels(width, height, scale) {
    const random = (max) => Math.random() * max;
    const reach = Math.hypot(width, height) / 3;
    const patches = Array.from({ length: PATCHES }, () => ({
      x: random(width),
      y: random(height),
      head: random(0.35), // some patches start later than others
    }));
    // the breeze turns smoothly across the screen, so it never sweeps one way
    const turn = [random(7), random(7), random(7)];

    const pixels = [];
    for (let y = 0; y < height; y += GRAIN) {
      for (let x = 0; x < width; x += GRAIN) {
        let order = Math.random();
        if (Math.random() > STRAYS) {
          let nearest = Infinity;
          for (const p of patches) {
            nearest = Math.min(nearest, p.head + Math.hypot(x - p.x, y - p.y) / reach);
          }
          order = Math.min(nearest * 0.8 + random(0.25), 1);
        }
        const angle = turn[0] + 2 * Math.sin(x / scale / 310 + turn[1]) +
                      2 * Math.cos(y / scale / 270 + turn[2]) + random(0.6);
        const distance = DRIFT * scale * (0.35 + random(0.65));
        pixels.push([
          x, y, Math.cos(angle) * distance, Math.sin(angle) * distance,
          random(Math.PI * 2), order * (REVEAL_TIME - FLY_TIME),
        ]);
      }
    }
    pixels.sort((a, b) => a[5] - b[5]);

    const list = new Float32Array(pixels.length * FIELDS);
    pixels.forEach((p, i) => list.set(p, i * FIELDS));
    return list;
  }

  function revealPicture() {
    const heroWidth = hero.clientWidth;
    const heroHeight = hero.clientHeight;
    // the canvas is smaller than the hero and stretched over it: a lot less to draw,
    // and it doesn't show because the picture itself is only 736px wide
    const size = Math.max(PIXEL_SIZE, Math.sqrt((heroWidth * heroHeight) / MAX_PIXELS));
    const scale = GRAIN / size;
    const width = Math.ceil((heroWidth * scale) / GRAIN) * GRAIN;
    const height = Math.ceil((heroHeight * scale) / GRAIN) * GRAIN;

    const picture = readPicture(width, height, scale);
    const pixels = makePixels(width, height, scale);

    const canvas = document.createElement("canvas");
    canvas.className = "about-hero-pixels";
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${width / scale}px`;
    canvas.style.height = `${height / scale}px`;
    canvas.setAttribute("aria-hidden", "true");
    img.after(canvas);

    // far too many pixels for drawImage, so write them straight into the canvas's memory
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(width, height);
    const frame = new Uint32Array(image.data.buffer);
    const landed = new Uint32Array(width * height); // pixels that are done moving

    // copy the square at (x, y) in the picture to (left, top); alpha goes from 0 to 255
    function put(target, x, y, left, top, alpha) {
      if (left < 0 || top < 0 || left > width - GRAIN || top > height - GRAIN) return;
      let from = y * width + x;
      let to = top * width + left;
      if (alpha < target[to] >>> 24) return; // a faint pixel must not punch a hole in a solid one
      for (let j = 0; j < GRAIN; j++, from += width, to += width) {
        for (let i = 0; i < GRAIN; i++) {
          target[to + i] = (picture[from + i] & 0xffffff) | (alpha << 24);
        }
      }
    }

    return new Promise((resolve) => {
      let start = null;
      let first = 0; // pixels from first up to next are in the air
      let next = 0;

      function draw(time) {
        if (start === null) start = time;
        const elapsed = time - start;

        // done, or the window was resized and the pixels no longer line up
        if (elapsed >= REVEAL_TIME || hero.clientWidth !== heroWidth) {
          img.style.visibility = "visible";
          canvas.remove();
          resolve();
          return;
        }

        while (next < pixels.length && pixels[next + 5] <= elapsed) next += FIELDS;
        // they all fly for the same time, so the first to set off are the first to land
        while (first < next && elapsed - pixels[first + 5] >= FLY_TIME) {
          put(landed, pixels[first], pixels[first + 1], pixels[first], pixels[first + 1], 255);
          first += FIELDS;
        }

        frame.set(landed);
        for (let n = first; n < next; n += FIELDS) {
          const x = pixels[n];
          const y = pixels[n + 1];
          const dx = pixels[n + 2];
          const dy = pixels[n + 3];
          const t = (elapsed - pixels[n + 5]) / FLY_TIME;
          const away = (1 - t) * (1 - t); // slows down as it lands
          const curl = t * away * 1.8;    // bends the path sideways
          const sway = Math.sin(pixels[n + 4] + t * 7) * SWAY * scale * away;
          put(
            frame, x, y,
            Math.round(x + dx * away - dy * curl + sway),
            Math.round(y + dy * away + dx * curl + sway * 0.6),
            Math.round(Math.min(t * 1.5, 1) * 255)
          );
        }
        ctx.putImageData(image, 0, 0);
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    });
  }

  async function play() {
    try {
      await img.decode();
      await revealPicture();
    } catch (e) {
      img.style.visibility = "visible"; // the picture didn't load: carry on to the title
    }
    const finish = await typeText(title, { speed: TYPE_SPEED, linePause: LINE_PAUSE });
    bio.classList.add("is-shown"); // the fade itself is in about.css
    await wait(CARET_LINGER);
    finish();
  }

  // whatever happens, never leave the page with something hidden
  play().finally(() => root.classList.remove("hero-intro"));
})();
