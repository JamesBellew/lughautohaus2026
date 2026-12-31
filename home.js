// Home (site version): play the opening seconds of the film once, hold the last frame,
// and fade a dark backing in behind the nav once the visitor scrolls.
const intro = document.getElementById("intro");
let introPlay;
if (intro) {
  const big = window.matchMedia("(min-width: 1100px) and (min-resolution: 1.5dppx), (min-width: 1600px)").matches;
  const phone = window.matchMedia("(max-width: 760px)").matches;
  intro.src = phone ? "video/intro-portrait.mp4?v=20261231" : big ? "video/intro-clean-1080.mp4?v=20261231" : "video/intro-clean-720.mp4?v=20261231";
  const hold = () => { intro.pause(); };
  intro.addEventListener("ended", hold);
  introPlay = intro.play();
  if (introPlay && introPlay.catch) introPlay.catch(() => { intro.classList.add("is-still"); intro.removeAttribute("src"); intro.load(); });   // autoplay blocked: show the lit still
}

// Nav fade: comes in on the first scroll (up or down) after the film has finished,
// then stays. Past the landing it always shows, so the links stay readable.
const nav = document.querySelector(".home-nav");
if (nav) {
  let filmDone = !intro;
  let scrolled = window.scrollY > 4;
  const update = () => {
    nav.classList.toggle("is-dim", filmDone && scrolled);
    nav.classList.toggle("is-solid", window.scrollY > window.innerHeight * 0.5);
  };
  const onMove = () => { scrolled = true; update(); };
  window.addEventListener("scroll", onMove, { passive: true });
  // At the very top an upward scroll moves nothing, so listen for the gesture too
  window.addEventListener("wheel", onMove, { passive: true });
  window.addEventListener("touchmove", onMove, { passive: true });
  if (intro) {
    const done = () => { filmDone = true; update(); };
    intro.addEventListener("ended", done);
    intro.addEventListener("error", done);
    if (introPlay && introPlay.catch) introPlay.catch(done);
  }
  update();
}

// Landing: as you scroll away the film sinks back and the text lifts off
const land = document.querySelector(".land");
if (land && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let queued = false;
  const leave = () => {
    queued = false;
    land.style.setProperty("--leave", Math.min(1, Math.max(0, window.scrollY / land.offsetHeight)).toFixed(4));
  };
  window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(leave); } }, { passive: true });
  leave();
}

// Gallery: duplicate each strip once so the drift loops seamlessly
document.querySelectorAll(".work__strip").forEach((strip) => {
  [...strip.children].forEach((el) => {
    const copy = el.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    strip.appendChild(copy);
  });
});
