// Recent work: tap a photo to open it full screen, then swipe, pinch or pull down to close.
// Built on PhotoSwipe 5 (MIT), kept in vendor/photoswipe.
import PhotoSwipeLightbox from "./vendor/photoswipe/photoswipe-lightbox.esm.min.js";

const grid = document.getElementById("gallery");
const shots = grid ? [...grid.querySelectorAll("a.shot")] : [];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (shots.length) {
  const total = shots.length;
  const core = () => import("./vendor/photoswipe/photoswipe.esm.min.js");
  shots.forEach((a, i) => a.setAttribute("aria-label", `Open photo ${i + 1} of ${total}: ${a.querySelector("img").alt}`));

  // Fetch the viewer as the section comes near, so the first tap opens at once
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { core(); io.disconnect(); } }, { rootMargin: "600px" }).observe(grid);

  const lightbox = new PhotoSwipeLightbox({
    gallery: grid, children: "a.shot", pswpModule: core,
    loop: false, bgOpacity: 1, counter: false, wheelToZoom: true, preload: [1, 2],
    showAnimationDuration: calm ? 0 : 320, hideAnimationDuration: calm ? 0 : 280,
    closeTitle: "Close", zoomTitle: "Zoom", arrowPrevTitle: "Previous photo", arrowNextTitle: "Next photo",
    // Keep the photo clear of the progress bar, caption and strip
    paddingFn: (v) => (v.y <= 480 ? { top: 0, bottom: 0, left: 0, right: 0 } : { top: 76, bottom: 164, left: v.x > 760 ? 84 : 0, right: v.x > 760 ? 84 : 0 }),
  });

  lightbox.on("uiRegister", () => {
    const { pswp } = lightbox;
    const onChange = (fn) => { pswp.on("change", fn); fn(); };

    // One segment per photo; a single filling line once there are too many to read
    pswp.ui.registerElement({
      name: "progress", className: "pswp__bar", appendTo: "root",
      onInit: (el) => {
        el.setAttribute("aria-hidden", "true");
        const split = total <= 24;
        el.innerHTML = "<i></i>".repeat(split ? total : 1);
        onChange(() => [...el.children].forEach((s, i) => s.style.setProperty("--on", split ? +(i <= pswp.currIndex) : (pswp.currIndex + 1) / total)));
      },
    });

    pswp.ui.registerElement({
      name: "count", className: "pswp__count", order: 1,
      onInit: (el) => onChange(() => { el.innerHTML = `<b>${pswp.currIndex + 1}</b> / ${total}`; }),
    });

    pswp.ui.registerElement({
      name: "foot", className: "pswp__foot", appendTo: "root",
      onInit: (el) => {
        el.innerHTML = `<div class="pswp__cap" aria-live="polite"><strong></strong><span></span></div><div class="pswp__strip"></div>`;
        const [title, tag] = el.querySelectorAll("strong, span");
        const strip = el.querySelector(".pswp__strip");
        shots.forEach((a, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.setAttribute("aria-label", `Photo ${i + 1} of ${total}`);
          const img = a.querySelector("img").cloneNode();
          img.alt = ""; img.loading = "eager";
          b.append(img);
          b.addEventListener("click", () => pswp.goTo(i));
          strip.append(b);
        });
        strip.addEventListener("wheel", (e) => { e.stopPropagation(); strip.scrollLeft += e.deltaY; }, { passive: true });
        let first = true;
        const sync = () => {
          const a = shots[pswp.currIndex];
          title.textContent = a.dataset.title || "";
          tag.textContent = a.dataset.tag || "";
          [...strip.children].forEach((b, i) => b.setAttribute("aria-current", String(i === pswp.currIndex)));
          const b = strip.children[pswp.currIndex];
          strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: first || calm ? "auto" : "smooth" });
        };
        onChange(sync);
        requestAnimationFrame(() => { sync(); first = false; });   // once it has a size
      },
    });
  });

  // The phone's back button closes the photo instead of leaving the site.
  // Scroll restoration is off while a photo is open so going back never moves the page
  let mine = false, opened = 0;
  lightbox.on("beforeOpen", () => {
    opened = lightbox.pswp.currIndex;
    history.scrollRestoration = "manual";
    history.pushState({ photo: true }, "");
    mine = true;
  });
  lightbox.on("close", () => { if (mine) { mine = false; history.back(); } });
  addEventListener("popstate", () => {
    if (mine) { mine = false; lightbox.pswp?.close(); }
    setTimeout(() => { if (!mine) history.scrollRestoration = "auto"; }, 100);
  });

  // Moved on to another photo: bring its place in the grid into view to shrink back into
  lightbox.on("change", () => {
    const i = lightbox.pswp.currIndex;
    if (i === opened) return;
    opened = -1;
    const r = shots[i].getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight) shots[i].scrollIntoView({ block: "center", behavior: "instant" });
  });

  lightbox.init();
}
