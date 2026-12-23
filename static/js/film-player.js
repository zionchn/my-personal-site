// Plays the projects' films on the home page and the works page: only while they're on screen, each with a
// pause button whose ring shows how far along it is. The markup is in templates/_film.html.
// Without JavaScript they stay a picture from the film
(function () {
  const ENOUGH = 0.6;         // how much of a film has to be on screen for it to play

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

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

  // ---------- one film ----------

  function setUp(pause) {
    const media = pause.parentElement.querySelector("svg.film, .film-video");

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
    }, { threshold: [0, ENOUGH] }).observe(media);
  }

  document.querySelectorAll(".film-pause").forEach(setUp);
  document.addEventListener("visibilitychange", () => players.forEach((player) => player.update()));
})();
