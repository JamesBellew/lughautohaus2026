/* =========================================================
   Lugh Autohaus: action-driven detailing film
   - The film plays itself between "stops"
   - At each stop a prompt appears; a click, scroll, swipe or key
     plays the next chapter
   - At the end, three tiles lead to Services / About / Contact
   ========================================================= */

// Clip joins in the film (seconds). The opening is a 4s clip; the rest are about 7.85s each.
const B = [0, 4.042, 11.849, 19.655, 27.462, 35.269, 43.156, 51.044];
const STOP_EARLY = 0.03;
const EXPLORE_AT = 54.35;   // the end screen comes in as the studio hex lights start switching off // pause on the last frame of a clip, not the first of the next

// Parts of the film played faster than recorded (the stops and timeline are unaffected)
const SPEEDS = [
  { from: B[2], to: B[3], rate: 1.8 },   // Look closer: the push-in to the bonnet
  { from: B[3], to: B[4], rate: 1.8 },   // Polish it out: the machine polish
];
const rateAt = (t) => (SPEEDS.find((s) => t >= s.from && t < s.to) || { rate: 1 }).rate;

/*
  type: "auto"   plays straight through, caption shows during [show, hide]
        "stop"   film pauses at the chapter start and waits for the user
*/
const CHAPTERS = [
  { id: "ignite",  label: "Ignite",  start: B[0], type: "auto", show: 0.5, hide: 3.6,
    kicker: "01 / Arrival", title: ["Bring it", "dirty."],
    body: "Every detail starts in the dark. Lights up, engine on. Let's see what we're working with." },
  { id: "wash",    label: "Wash",    start: B[1], type: "stop", cta: "Wash it",
    kicker: "02 / Decontamination", title: ["Time to", "wash it."],
    body: "Snow foam, contact wash and full decon strip away road grime without touching the clear coat." },
  { id: "inspect", label: "Inspect", start: B[2], type: "stop", cta: "Look closer",
    kicker: "03 / Inspection", title: ["Look", "closer."],
    body: "Clean isn't the same as perfect. Under the right light, the real story of the paint comes out." },
  { id: "correct", label: "Correct", start: B[3], type: "stop", cta: "Polish it out",
    kicker: "04 / Paint correction", title: ["Swirls", "be gone."],
    body: "Swirls, holograms and micro-marring, machine polished out until every reflection is razor sharp." },
  { id: "protect", label: "Protect", start: B[4], type: "stop", cta: "Protect it",
    kicker: "05 / Paint protection film", title: ["Future", "proof."],
    body: "Self-healing, optically clear PPF, laid edge to edge and invisible once it's down." },
  { id: "endure",  label: "Endure",  start: B[5], type: "auto", show: B[5] + 1.2, hide: B[6] - 0.8,
    kicker: "06 / Tested", title: ["Rain", "ready."],
    body: "Water beads and rolls away. Grit and stone chips bounce off. The paint underneath stays flawless." },
  { id: "reveal",  label: "Reveal",  start: B[6], type: "auto", show: B[6] + 1.2, hide: B[7] + 0.5,
    kicker: "07 / Collection", title: ["Keys back.", "Jaw drops."],
    body: "Your car, corrected and protected, looking better than the day it left the showroom." },
  { id: "explore", label: "Explore", start: Infinity, type: "end" },
];

/* Callouts pointing at the car (x/y are % of the video frame).
   Each set shows while its part of the film plays; on phones one at a time.
   dir: which side the label sits ("r" or "l"); mdir: the side on phones, if different. */
const CALLOUT_SETS = [
  { // The wash: each step points at a panel just after the light bar has cleaned it
    kicker: "Step", end: B[2] - 0.4, items: [
      { x: 28, y: 52, dir: "r", at: B[1] + 1.9, label: "01", title: "pH-neutral snow foam" },
      { x: 47, y: 50, dir: "r", at: B[1] + 3.6, label: "02", title: "Two-bucket contact wash" },
    ] },
  { // The rain test
    kicker: "Protects against", end: B[6] - 0.5, items: [
      { x: 48, y: 41, dir: "r", at: B[5] + 0.6, title: "Stone chips & debris" },
      { x: 60, y: 80, dir: "r", mdir: "l", at: B[5] + 1.6, title: "Mud, dirt & road grime" },
      { x: 60, y: 26, dir: "l", at: B[5] + 2.6, title: "Rain & water spots" },
      { x: 75, y: 66, dir: "l", at: B[5] + 3.6, title: "UV fading & bird lime" },
    ] },
];
const CALLOUTS = CALLOUT_SETS.flatMap((set) => set.items.map((c, k) => ({ ...c, set, k })));
const narrow = window.matchMedia("(max-width: 760px)"); // phones: one callout at a time

const $ = (s) => document.querySelector(s);
const video = $("#video");
const loader = $("#loader");
const loaderPct = $("#loaderPct");
const captionsEl = $("#captions");
const timelineList = $("#timelineList");
const timelineFill = $("#timelineFill");
const skipBtn = $("#skip");
const skipEndBtn = $("#skipEnd");
const explore = $("#explore");
const replayBtn = $("#replay");
const calloutsEl = $("#callouts");
const calloutEls = CALLOUTS.map((c) => {
  const el = document.createElement("div");
  el.className = "callout";
  el.dataset.dir = c.dir;
  el.dataset.mdir = c.mdir || c.dir;
  el.style.left = `${c.x}%`;
  el.style.top = `${c.y}%`;
  el.innerHTML = `
    <span class="callout__dot"></span>
    <svg class="callout__line" viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,44 34,6 120,6" /></svg>
    <span class="callout__label"><small>${c.set.kicker}${c.label ? ` ${c.label}` : ""}</small>${c.title}</span>`;
  calloutsEl.appendChild(el);
  return el;
});

const isTouch = window.matchMedia("(hover: none)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- State ---------- */
let state = "loading";   // loading | playing | waiting | ended
let target = null;       // time to pause at, or null to play to the end
let waitingAt = null;    // index of the chapter whose prompt is showing
let arrivedAt = 0;       // performance.now() when the last prompt appeared
let duration = 58.918;

/* ---------- Pick a video for the screen ---------- */
const big = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 1400;
video.src = big ? "video/lugh-1080.mp4?v=20261208" : "video/lugh-720.mp4?v=20261208"; // bump v when the film changes

/* ---------- Build timeline + captions ---------- */
document.documentElement.style.setProperty("--n", CHAPTERS.length);
const navItems = CHAPTERS.map((c, i) => {
  const li = document.createElement("li");
  li.className = "timeline__item";
  li.innerHTML = `<button class="timeline__btn" type="button" data-index="${i}">
      <span class="timeline__dot" aria-hidden="true"></span>
      <span class="timeline__label">${c.label}</span>
    </button>`;
  timelineList.appendChild(li);
  return li;
});

const captionEls = CHAPTERS.map((c) => {
  if (!c.kicker) return null;
  const el = document.createElement("div");
  el.className = "caption";
  const hint = isTouch ? "or swipe up" : "or scroll";
  el.innerHTML = `
    <p class="kicker">${c.kicker}</p>
    <h2 class="display"><span>${c.title[0]}</span><span class="outline">${c.title[1]}</span></h2>
    <p class="caption__body">${c.body}</p>
    ${c.type === "stop" ? `
    <div class="cta-row">
      <button class="cta" type="button" data-act>
        <span class="cta__hex" aria-hidden="true"><svg viewBox="0 0 100 100"><polygon points="50,6 88,28 88,72 50,94 12,72 12,28"/></svg>
          <svg class="cta__play" viewBox="0 0 24 24"><path d="M9 6l9 6-9 6z"/></svg></span>
        <span class="cta__label">${c.cta}</span>
      </button>
      <span class="cta__hint"><i aria-hidden="true"></i>${hint}</span>
    </div>` : ""}`;
  captionsEl.appendChild(el);
  return el;
});

// "Start" prompt for browsers that block autoplay
const startCaption = document.createElement("div");
startCaption.className = "caption";
startCaption.innerHTML = `
  <p class="kicker">Lugh Autohaus</p>
  <h2 class="display"><span>Detailing,</span><span class="outline">in motion.</span></h2>
  <div class="cta-row">
    <button class="cta" type="button" data-start>
      <span class="cta__hex" aria-hidden="true"><svg viewBox="0 0 100 100"><polygon points="50,6 88,28 88,72 50,94 12,72 12,28"/></svg>
        <svg class="cta__play" viewBox="0 0 24 24"><path d="M9 6l9 6-9 6z"/></svg></span>
      <span class="cta__label">Start engine</span>
    </button>
  </div>`;
captionsEl.appendChild(startCaption);

/* ---------- Helpers ---------- */
const stopTime = (i) => Math.max(0, CHAPTERS[i].start - STOP_EARLY);
const nextStopAfter = (i) => {
  for (let j = i + 1; j < CHAPTERS.length; j++) if (CHAPTERS[j].type === "stop") return j;
  return null;
};
function chapterAt(t) {
  let idx = 0;
  for (let i = 0; i < CHAPTERS.length; i++) if (t >= CHAPTERS[i].start - 0.1) idx = i;
  return idx;
}

// Timeline fill: the dots are evenly spaced, so fill one segment per chapter
// (however long its clip is) instead of by raw time.
function progressAt(t) {
  const i = chapterAt(t);
  const last = CHAPTERS.length - 1;
  if (i >= last) return 1;
  const from = CHAPTERS[i].start;
  const to = i + 1 === last ? duration : CHAPTERS[i + 1].start;
  return clamp((i + clamp((t - from) / (to - from), 0, 1)) / last, 0, 1);
}

function seek(t) {
  return new Promise((resolve) => {
    if (Math.abs(video.currentTime - t) < 0.01) return resolve();
    const done = () => { video.removeEventListener("seeked", done); resolve(); };
    video.addEventListener("seeked", done);
    video.currentTime = t;
  });
}

/* ---------- Flow control ---------- */
function playTo(stopIndex) {
  target = stopIndex == null ? null : stopTime(stopIndex);
  state = "playing";
  waitingAt = null;
  hideExplore();
  skipBtn.hidden = false;
  skipEndBtn.hidden = false;
  const p = video.play();
  if (p && p.catch) p.catch(() => showStart());
}

function arrive(i) {
  video.pause();
  state = "waiting";
  waitingAt = i;
  target = null;
  arrivedAt = performance.now();
  wheelArmed = false;
  skipBtn.hidden = true;
  skipEndBtn.hidden = false;
}

// The user asked to continue from a prompt
function act() {
  if (state !== "waiting" || waitingAt == null) return;
  playTo(nextStopAfter(waitingAt));
}

function finish() {
  video.pause();
  state = "ended";
  target = null;
  waitingAt = null;
  skipBtn.hidden = true;
  skipEndBtn.hidden = true;
  showExplore();
}

function showStart() {
  state = "waiting";
  waitingAt = -1;
  skipBtn.hidden = true;
  skipEndBtn.hidden = true;
}

let exploreTimer;
function showExplore(early = false) {
  clearTimeout(exploreTimer);
  if (explore.classList.contains("is-in") && !explore.hidden) return;   // already in (came in early)
  explore.classList.toggle("is-early", early);
  explore.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => explore.classList.add("is-in")));
}
function hideExplore() {
  clearTimeout(exploreTimer);
  explore.classList.remove("is-in");
  exploreTimer = setTimeout(() => { explore.hidden = true; }, 600);
}

// Jump straight to a chapter (timeline clicks, skip)
async function goTo(i) {
  const c = CHAPTERS[i];
  video.pause();
  if (c.type === "end") {
    state = "seeking";
    await seek(Math.max(0, duration - 0.05));
    return finish();
  }
  state = "seeking";
  hideExplore();
  if (c.type === "stop") {
    await seek(stopTime(i));
    return arrive(i);
  }
  await seek(c.start);
  playTo(nextStopAfter(i));
}

function skip() {
  if (state !== "playing") return;
  const i = chapterAt(video.currentTime);
  const next = nextStopAfter(i);
  goTo(next == null ? CHAPTERS.length - 1 : next);
}

/* ---------- Render loop ---------- */
// lead: how far ahead to look (one frame when checking per decoded frame)
function applySpeed() {
  const r = rateAt(video.currentTime);
  if (video.playbackRate !== r) video.playbackRate = r;
}

function checkStop(lead = 0) {
  if (state === "playing" && target != null && video.currentTime + lead >= target - 0.02) {
    const stopAt = target;
    arrive(chapterAt(target + STOP_EARLY + 0.01));
    // If the check came late and the film ran past the stop, snap back to the stop frame
    if (video.currentTime > stopAt + 0.01) video.currentTime = stopAt;
  }
}
video.addEventListener("timeupdate", () => { applySpeed(); checkStop(); }); // backup when rAF is throttled
// Frame-accurate check where supported: runs once per frame the video shows
if ("requestVideoFrameCallback" in video) {
  const onFrame = () => { applySpeed(); checkStop(video.playbackRate / 24); video.requestVideoFrameCallback(onFrame); };
  video.requestVideoFrameCallback(onFrame);
}

function tick() {
  applySpeed();
  checkStop();
  const t = video.currentTime;
  if (state === "playing" && t >= EXPLORE_AT && !explore.classList.contains("is-in")) {
    showExplore(true);
    skipEndBtn.hidden = true;
  }

  const active = state === "ended" ? CHAPTERS.length - 1 : chapterAt(t);
  const p = state === "ended" ? 1 : progressAt(t);
  timelineFill.style.setProperty("--p", p.toFixed(4));
  navItems.forEach((li, i) => {
    li.classList.toggle("is-active", i === active);
    li.classList.toggle("is-passed", i < active);
  });

  captionEls.forEach((el, i) => {
    if (!el) return;
    const c = CHAPTERS[i];
    let on = false;
    if (c.type === "stop") on = state === "waiting" && waitingAt === i;
    else on = (state === "playing" || state === "waiting") && t >= c.show && t <= c.hide;
    el.classList.toggle("is-visible", on);
  });
  startCaption.classList.toggle("is-visible", state === "waiting" && waitingAt === -1);

  const live = state === "playing" || state === "waiting";
  const one = narrow.matches;
  calloutEls.forEach((el, i) => {
    const c = CALLOUTS[i], set = c.set;
    const slot = (set.end - set.items[0].at) / set.items.length;
    const from = one ? set.items[0].at + c.k * slot : c.at;
    const to = one ? from + slot : set.end;
    el.classList.toggle("is-visible", live && t >= from && t <= to);
    el.classList.toggle("callout--l", (one ? el.dataset.mdir : el.dataset.dir) === "l");
  });

  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

video.addEventListener("ended", () => { if (state !== "seeking") finish(); });
video.addEventListener("loadedmetadata", () => { duration = video.duration || duration; fit(); });

/* ---------- Input: click / scroll / swipe / keys ---------- */
captionsEl.addEventListener("click", (e) => {
  if (e.target.closest("[data-act]")) act();
  if (e.target.closest("[data-start]")) { video.muted = true; playTo(nextStopAfter(0)); }
});

let wheelArmed = false, wheelAcc = 0, lastWheel = 0;
window.addEventListener("wheel", (e) => {
  const now = performance.now();
  const gap = now - lastWheel;
  lastWheel = now;
  if (state !== "waiting" || waitingAt === -1) return;
  // Ignore trackpad momentum that carried over from before the prompt appeared:
  // a fresh gesture (a short pause in wheel events) is needed to continue.
  if (!wheelArmed) {
    if (gap > 220 && now - arrivedAt > 450) { wheelArmed = true; wheelAcc = 0; }
    else return;
  }
  if (gap > 220) wheelAcc = 0;
  wheelAcc += e.deltaY;
  if (wheelAcc > 30) act();
}, { passive: true });

let touchY = null;
window.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
window.addEventListener("touchmove", (e) => {
  if (touchY == null || state !== "waiting" || waitingAt === -1) return;
  if (touchY - e.touches[0].clientY > 40) { touchY = null; act(); }
}, { passive: true });
window.addEventListener("touchend", () => { touchY = null; });

window.addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("button, a, input, textarea, select")) return;
  if (["ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
    if (state === "waiting") { e.preventDefault(); act(); }
    else if (state === "playing" && e.key !== "Enter") { e.preventDefault(); skip(); }
  }
});

timelineList.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-index]");
  if (btn) goTo(Number(btn.dataset.index));
});
skipBtn.addEventListener("click", skip);
skipEndBtn.addEventListener("click", () => goTo(CHAPTERS.length - 1));
replayBtn.addEventListener("click", () => goTo(0));

/* ---------- Page transition to tiles' pages ---------- */
explore.addEventListener("click", (e) => {
  const a = e.target.closest("a.tile");
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  document.body.classList.add("is-leaving");
  setTimeout(() => { location.href = a.href; }, 450);
});
window.addEventListener("pageshow", () => document.body.classList.remove("is-leaving"));

/* ---------- Fit video: cover, but keep the car in frame on tall screens ---------- */
function fit() {
  const vw = video.videoWidth || 1920, vh = video.videoHeight || 1080;
  const cw = window.innerWidth, ch = window.innerHeight;
  let s = Math.max(cw / vw, ch / vh);
  s = Math.min(s, cw / (vw * 0.62)); // show at least 62% of the width
  const w = vw * s, h = vh * s;
  video.style.width = `${w}px`;
  video.style.height = `${h}px`;
  video.style.left = `${(cw - w) / 2}px`;
  video.style.top = `${Math.max(0, (ch - h) * (ch > cw ? 0.3 : 1 / 2.4))}px`;
  video.classList.toggle("is-letterboxed", h < ch - 1);
  Object.assign(calloutsEl.style, { width: video.style.width, height: video.style.height, left: video.style.left, top: video.style.top });
}
window.addEventListener("resize", fit);
fit();

/* ---------- Loading, then go ---------- */
let started = false;
function bufferedAhead() {
  const b = video.buffered;
  for (let i = 0; i < b.length; i++) if (b.start(i) <= video.currentTime + 0.1) return b.end(i) - video.currentTime;
  return 0;
}
function updateLoader() {
  if (started) return;
  const pct = clamp(Math.round((bufferedAhead() / 8) * 100), 0, 100);
  loaderPct.textContent = `${pct}%`;
  if (video.readyState >= 3 && bufferedAhead() >= 8) start();
}
function start() {
  if (started) return;
  started = true;
  loaderPct.textContent = "100%";
  loader.classList.add("is-done");

  if (location.hash === "#explore") return goTo(CHAPTERS.length - 1);
  playTo(nextStopAfter(0));
}
video.addEventListener("progress", updateLoader);
video.addEventListener("canplaythrough", start);
video.addEventListener("loadeddata", updateLoader);
setTimeout(() => { if (video.readyState >= 2) start(); }, 7000);
setTimeout(start, 12000);
