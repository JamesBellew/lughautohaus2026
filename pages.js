// Inner pages: reveal on scroll, footer year, booking form (front end only)
document.getElementById("year").textContent = new Date().getFullYear();

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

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
