// Home (site version): play the opening seconds of the film once, hold the last frame,
// and fade a dark backing in behind the nav once the visitor scrolls. The -scrub files have
// a keyframe every 4 frames, so the film can also run smoothly backwards (see below).
const intro = document.getElementById("intro");
let introPlay;
if (intro) {
  const big = window.matchMedia("(min-width: 1100px) and (min-resolution: 1.5dppx), (min-width: 1600px)").matches;
  const phone = window.matchMedia("(max-width: 760px), (orientation: portrait)").matches;   // phones and upright tablets
  intro.src = phone ? "video/intro-portrait-scrub.mp4?v=20270102" : big ? "video/intro-wide-1080-scrub.mp4?v=20270104" : "video/intro-wide-720-scrub.mp4?v=20270104";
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

// Landing: once the film has finished, scrolling away runs it backwards (headlights off,
// then the ceiling lights) and scrolling back up switches everything on again
if (intro && land && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const SPAN = 0.8;      // share of the landing's height that takes the film back to dark
  let end = 0, at = 0, raf = 0, last = 0;
  const want = () => end * (1 - Math.min(1, Math.max(0, window.scrollY / (land.offsetHeight * SPAN))));
  const tick = (now) => {
    const to = want();
    at += (to - at) * (1 - Math.exp(-Math.min(now - last, 100) / 90));   // glide, so wheel steps don't show
    last = now;
    if (Math.abs(to - at) < 0.01) at = to;
    if (!intro.seeking && Math.abs(intro.currentTime - at) > 0.015) intro.currentTime = at;   // one jump at a time
    raf = at !== to || intro.seeking || Math.abs(intro.currentTime - at) > 0.015 ? requestAnimationFrame(tick) : 0;
  };
  const go = () => { if (end && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  intro.addEventListener("ended", () => { if (!end) { end = at = Math.max(0, intro.duration - 0.05); go(); } });
  window.addEventListener("scroll", go, { passive: true });
}

// Social rail: steps aside while the services panels, gallery or footer are behind it
const rail = document.querySelector(".socials");
const panels = document.querySelectorAll(".split, .work__grid, .sfoot");
if (rail && panels.length) {
  const seen = new Set();
  const mid = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    rail.classList.toggle("is-hidden", seen.size > 0);
  }, { rootMargin: "-35% 0px -35% 0px" });
  panels.forEach((p) => mid.observe(p));
}

// Services heading: fades out while the menu bar is sitting on top of it
const svcHead = document.querySelector(".hsvc__heading");
const bar = document.querySelector(".page-nav");
if (svcHead && bar) {
  let queued = false;
  const check = () => {
    queued = false;
    const r = svcHead.getBoundingClientRect();
    const words = r.top + parseFloat(getComputedStyle(svcHead).paddingTop);   // the letters, not the space above them
    const covered = words < bar.offsetHeight * 0.75 && r.bottom > 0;
    svcHead.classList.toggle("is-under", covered && !bar.classList.contains("is-away"));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  new MutationObserver(ask).observe(bar, { attributes: true, attributeFilter: ["class"] });
}
