// Inner pages: reveal on scroll, footer year, booking form (front end only)
document.getElementById("year").textContent = new Date().getFullYear();

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
document.querySelectorAll(".svc").forEach((el) => io.observe(el));

const form = document.getElementById("bookingForm");
if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = document.getElementById("formStatus");
    let ok = true;
    ["name", "email"].forEach((n) => {
      const f = form.elements[n];
      const bad = !f.value.trim() || (n === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.classList.toggle("is-invalid", bad);
      if (bad) ok = false;
    });
    if (!ok) { status.textContent = "Please add your name and a valid email."; return; }
    // TODO: send to a backend or form service
    status.textContent = "Thanks, we'll be in touch shortly.";
    form.reset();
  });
}

/* ---------- Services hero: rotating service card ---------- */
const vcard = document.querySelector(".vcard");
if (vcard) {
  const imgs = [...vcard.querySelectorAll(".vcard__media img")];
  const bars = [...vcard.querySelectorAll(".vcard__bars i")];
  const count = vcard.querySelector(".vcard__count");
  const name = vcard.querySelector(".vcard__name");
  const SLIDE = 4000;
  vcard.style.setProperty("--slide", `${SLIDE}ms`);
  let i = 0;
  const show = (n) => {
    i = n % imgs.length;
    imgs.forEach((im, k) => im.classList.toggle("is-on", k === i));
    bars.forEach((b, k) => {
      b.classList.toggle("is-done", k < i);
      b.classList.remove("is-on");
      void b.offsetWidth; // restart the fill animation
      b.classList.toggle("is-on", k === i);
    });
    count.textContent = `${String(i + 1).padStart(2, "0")}/${String(imgs.length).padStart(2, "0")}`;
    name.textContent = imgs[i].dataset.name;
  };
  show(0);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => show(i + 1), SLIDE);
}

/* ---------- Services on phones: swipe cards + price sheet ---------- */
const swTrack = document.querySelector(".sw__track");
if (swTrack) {
  const cards = [...swTrack.querySelectorAll(".swc")];
  const bar = document.querySelector(".sw__bar");
  const count = document.querySelector(".sw__count b");
  const setActive = (i) => {
    cards.forEach((c, k) => c.classList.toggle("is-active", k === i));
    if (bar) bar.style.setProperty("--i", i);
    if (count) count.textContent = String(i + 1).padStart(2, "0");
  };
  setActive(0);
  let raf = 0;
  swTrack.addEventListener("scroll", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const left = swTrack.getBoundingClientRect().left + parseFloat(getComputedStyle(swTrack).scrollPaddingInlineStart || 0);
      let best = 0, bestD = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.getBoundingClientRect().left - left); if (d < bestD) { bestD = d; best = k; } });
      setActive(best);
    });
  }, { passive: true });
  // tapping a peeking card brings it into view
  cards.forEach((c, k) => c.addEventListener("click", (e) => {
    if (c.classList.contains("is-active") || e.target.closest(".swc__more")) return;
    c.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }));

  const sheet = document.querySelector(".sheet");
  if (sheet && sheet.showModal) {
    const close = () => {
      sheet.classList.add("is-closing");
      setTimeout(() => { sheet.classList.remove("is-closing"); sheet.close(); }, 280);
    };
    swTrack.addEventListener("click", (e) => {
      const btn = e.target.closest(".swc__more");
      if (!btn) return;
      const card = btn.closest(".swc");
      sheet.querySelector(".sheet__kicker").textContent = `${card.querySelector(".swc__num").textContent} / Prices`;
      sheet.querySelector(".sheet__title").textContent = card.querySelector("h3").textContent;
      sheet.querySelector(".sheet__body").replaceChildren(card.querySelector("template").content.cloneNode(true));
      sheet.showModal();
    });
    sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest(".sheet__close")) close(); });
    sheet.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  }
}
