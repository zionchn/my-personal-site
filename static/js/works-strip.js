// Home page: the strip of project cards you swipe through. This file
// - plays each card's film (films.js, or a real video) while it's on screen, with a pause button
// - slides the cards in from the right the first time they're seen, so it's clear there's more that way
// Without JavaScript it's still a strip you can swipe, with every film showing its last moment
(function () {
  const SLIDE_IN = 900;       // the entrance: how long each card takes, in ms
  const SLIDE_GAP = 110;      // time between one card and the next
  const SLIDE_FROM = 180;     // how far to the right they start, in px (each a bit further than the last)
  const ENOUGH = 0.6;         // how much of a film has to be on screen for it to play
  const KEY = "worksStripPlayed";

  const strip = document.querySelector(".works-strip");
  if (!strip) return;
  const cards = [...strip.children];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- films ----------

  // a drawn film and a video work the same from the outside: advance, progress, and start / stop
  function drawnFilm(svg) {
    const parts = {};
    svg.querySelectorAll("[data-part]").forEach((el) => { parts[el.dataset.part] ??= el; });
    const film = FILMS[svg.dataset.film](parts);
    let time = film.end;
    film.draw(time);
    let started = false;
    return {
      start() {
        // the first time, fade the last moment out and begin
        if (!started) time = Math.max(film.end, film.seconds - 0.4);
        started = true;
      },
      stop() {},
      advance(seconds) {
        time = (time + seconds) % film.seconds;
        film.draw(time);
      },
      progress: () => time / film.seconds,
    };
  }

  function realVideo(video) {
    return {
      start() { video.play().catch(() => {}); }, // not allowed to play: the poster stays
      stop() { video.pause(); },
      advance() {},
      progress: () => (video.duration ? video.currentTime / video.duration : 0),
    };
  }

  const players = [];
  let frame = null;
  let lastTime = null;

  function tick(now) {
    // if the tab was busy or away, carry on from where it was instead of jumping
    const seconds = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    const playing = players.filter((player) => player.playing);
    for (const player of playing) {
      player.film.advance(seconds);
      player.ring.style.strokeDashoffset = 1 - player.film.progress();
    }
    frame = playing.length ? requestAnimationFrame(tick) : null;
    if (!frame) lastTime = null;
  }

  // ---------- one card ----------

  function setUpCard(card) {
    const media = card.querySelector("svg.film, .film-video");
    if (!media) return; // the last card, which only links to the works page
    const pause = card.querySelector(".film-pause");

    let film;
    try { film = media.tagName === "VIDEO" ? realVideo(media) : drawnFilm(media); }
    catch (e) { return; } // leave it as a still picture

    const player = {
      film,
      ring: pause.querySelector(".film-ring"),
      playing: false,
      paused: calm.matches,     // for visitors who asked for less motion, it only plays if they press play
      onScreen: false,
    };
    players.push(player);

    player.update = () => {
      const play = !player.paused && player.onScreen && !document.hidden;
      if (play === player.playing) return;
      player.playing = play;
      if (play) {
        film.start();
        frame ??= requestAnimationFrame(tick);
      } else {
        film.stop();
      }
    };

    function setPaused(paused) {
      player.paused = paused;
      pause.classList.toggle("is-paused", paused);
      pause.setAttribute("aria-label", `${paused ? "Play" : "Pause"} the film of ${pause.dataset.title}`);
      player.update();
    }

    pause.addEventListener("click", () => setPaused(!player.paused));

    pause.hidden = false;
    setPaused(player.paused);

    new IntersectionObserver((entries) => {
      player.onScreen = entries[entries.length - 1].intersectionRatio >= ENOUGH;
      player.update();
    }, { threshold: [0, ENOUGH] }).observe(card.querySelector(".film-stage"));
  }

  cards.forEach(setUpCard);
  document.addEventListener("visibilitychange", () => players.forEach((player) => player.update()));

  // ---------- the entrance ----------

  let played = calm.matches;
  try { played = played || sessionStorage.getItem(KEY) === "yes"; } catch (e) {}
  if (played) return;

  strip.classList.add("is-waiting");
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    try { sessionStorage.setItem(KEY, "yes"); } catch (e) {}
    strip.classList.remove("is-waiting");
    cards.forEach((card, i) => {
      if (card.getBoundingClientRect().left > window.innerWidth) return; // off to the side: nobody would see it
      card.animate(
        { translate: [`${SLIDE_FROM + i * 60}px 0`, "0 0"], opacity: [0, 1] },
        { duration: SLIDE_IN, delay: i * SLIDE_GAP, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
      );
    });
  }, { threshold: 0.25 });
  observer.observe(strip);
})();
