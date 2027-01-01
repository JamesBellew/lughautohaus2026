// Inner pages: reveal on scroll, footer year, booking form (front end only)
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Motion ---------- */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const desktop = window.matchMedia("(min-width: 761px)");

// Wrap each line of a heading (split at <br> and at block-level parts) so it can rise into view
document.querySelectorAll(".reveal h2, .svc__title").forEach((h) => {
  const lines = [[]];
  [...h.childNodes].forEach((n) => {
    if (n.nodeName === "BR") { lines.push([]); return; }
    const block = n.nodeType === 1 && getComputedStyle(n).display === "block";
    if (block) lines.push([n], []); else lines[lines.length - 1].push(n);
  });
  h.replaceChildren(...lines.filter((l) => l.some((n) => n.textContent.trim())).flatMap((l, i) => {
    const ln = document.createElement("span"), inner = document.createElement("span");
    ln.className = "ln"; inner.className = "ln__in"; inner.style.setProperty("--l", i);
    inner.append(...l); ln.append(inner);
    return i ? [" ", ln] : [ln];
  }));
  h.classList.add("has-lines");
});
// Copy blocks: their parts arrive one after the other
document.querySelectorAll(".hsvc__copy, .work__head, .hcontact__copy").forEach((el) => el.classList.add("stagger"));
document.querySelectorAll(".stagger, .svc__inner").forEach((el) => [...el.children].forEach((c, i) => c.style.setProperty("--i", i)));

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    io.unobserve(el);
    el.classList.add("is-in");
    // once settled, drop the entrance timings so hovers respond at once
    setTimeout(() => { el.classList.remove("stagger"); el.classList.add("is-done"); }, 2200);
  });
}, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
document.querySelectorAll(".reveal, .svc, .work__grid").forEach((el) => io.observe(el));

// Scroll-linked: nav slides away going down and returns going up; backgrounds drift
{
  const bar = document.querySelector(".page-nav");
  const drifters = [...document.querySelectorAll(".svc__bg, .hsvc__bg")].map((el) => ({ el, box: el.parentElement }));
  let last = Math.max(0, window.scrollY), queued = false;
  const frame = () => {
    queued = false;
    const y = Math.max(0, window.scrollY), vh = window.innerHeight;
    if (bar) {
      if (y < 140) { bar.classList.remove("is-away"); last = y; }
      else if (Math.abs(y - last) > 8) { bar.classList.toggle("is-away", y > last); last = y; }   // ignore tiny jitters
    }
    if (!calm.matches && desktop.matches) {
      drifters.forEach(({ el, box }) => {
        const r = box.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const d = ((r.top + r.height / 2) - vh / 2) / ((vh + r.height) / 2);   // 1 entering, 0 centred, -1 leaving
        el.style.setProperty("--drift", (-d).toFixed(4));
      });
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  frame();
}

const form = document.getElementById("bookingForm");
if (form) {
  // Arriving from a package: have it picked already
  const pick = new URLSearchParams(location.search).get("package");
  const opt = pick && [...form.elements.service.options].find((o) => o.text === pick);
  if (opt) opt.selected = true;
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
  // Links such as packages.html#protection: the big panels are hidden on phones, so go to the matching card
  const toCard = () => {
    const card = !desktop.matches && location.hash && cards.find((c) => c.dataset.group === location.hash.slice(1));
    if (!card) return;
    document.querySelector(".sw").scrollIntoView({ block: "start", behavior: "instant" });
    swTrack.scrollTo({ left: card.offsetLeft - cards[0].offsetLeft, behavior: "instant" });
  };
  window.addEventListener("hashchange", toCard);
  requestAnimationFrame(toCard);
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
      sheet.querySelector(".sheet__kicker").textContent = `${card.querySelector(".swc__num").textContent}${card.dataset.group === "addons" ? "" : " / Package"}`;
      sheet.querySelector(".sheet__title").textContent = card.querySelector("h3").textContent;
      sheet.querySelector(".sheet__body").replaceChildren(card.querySelector("template").content.cloneNode(true));
      const book = sheet.querySelector(".sheet__actions .pill--solid");
      book.href = card.dataset.group === "addons" ? "contact.html" : `contact.html?package=${encodeURIComponent(card.querySelector("h3").textContent)}`;
      sheet.showModal();
      sheet.querySelector(".sheet__panel").scrollTop = 0;
    });
    sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest(".sheet__close")) close(); });
    sheet.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  }
}

/* ---------- Phone menu: hamburger that opens a full-screen nav ---------- */
const pageNav = document.querySelector(".page-nav");
if (pageNav) {
  const ICON = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".9" fill="currentColor" stroke="none"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8"/><path d="M14 3.5c.4 2.6 2.3 4.5 5 4.8"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H8.6v3h2.6V21"/></svg>',
  };
  const SOCIAL = [["instagram", "Instagram", "https://www.instagram.com/lugh_autohaus/"], ["tiktok", "TikTok", "#"], ["facebook", "Facebook", "#"]];   // TODO: real TikTok and Facebook links

  const burger = document.createElement("button");
  burger.className = "burger";
  burger.type = "button";
  burger.setAttribute("aria-label", "Open menu");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-controls", "mnav");
  burger.innerHTML = "<span></span><span></span><span></span>";
  pageNav.appendChild(burger);

  const links = [...pageNav.querySelectorAll(".sitenav__links > li > a")];
  const menu = document.createElement("div");
  menu.className = "mnav";
  menu.id = "mnav";
  menu.setAttribute("role", "dialog");
  menu.setAttribute("aria-modal", "true");
  menu.setAttribute("aria-label", "Menu");
  menu.tabIndex = -1;
  menu.innerHTML = `
    <nav class="mnav__links" aria-label="Main">
      ${links.map((a, i) => `<a href="${a.getAttribute("href")}" style="--i:${i}"${a.hasAttribute("aria-current") ? ' aria-current="page"' : ""}><small>0${i + 1}</small>${a.textContent}</a>`).join("")}
    </nav>
    <div class="mnav__foot" style="--i:${links.length}">
      <a class="pill pill--solid mnav__tour" href="tour.html">Take the tour <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5"/></svg></a>
      <div class="mnav__socials">
        ${SOCIAL.map(([k, label, href]) => `<a href="${href}"${href === "#" ? "" : ' target="_blank" rel="noopener"'} aria-label="${label}">${ICON[k]}</a>`).join("")}
      </div>
    </div>`;
  document.body.appendChild(menu);

  const setOpen = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) menu.focus({ preventScroll: true });
  };
  burger.addEventListener("click", () => setOpen(!document.body.classList.contains("menu-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setOpen(false); burger.focus(); }
  });
  window.matchMedia("(min-width: 761px)").addEventListener("change", (m) => { if (m.matches) setOpen(false); });
}

/* ---------- Desktop: dropdown under Services ---------- */
const svcLink = pageNav && pageNav.querySelector('.sitenav__links > li > a[href$="#services"]');
if (svcLink) {
  /* same three groups, same links, as the cards on the home page */
  const SUB = [["Detailing", "packages.html#detailing"], ["Correction &amp; Protection", "packages.html#protection"], ["Packages", "packages.html"]];
  const li = svcLink.parentElement;
  li.classList.add("has-sub");
  li.insertAdjacentHTML("beforeend", `
    <button class="sub__btn" type="button" aria-expanded="false" aria-controls="subServices" aria-label="Show services"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6"/></svg></button>
    <ul class="sub" id="subServices">${SUB.map(([t, h], i) => `<li style="--i:${i}"><a href="${h}">${t}</a></li>`).join("")}</ul>`);
  const btn = li.querySelector(".sub__btn");
  let timer = 0;
  const open = (on) => {
    clearTimeout(timer);
    pageNav.classList.toggle("sub-open", on);
    btn.setAttribute("aria-expanded", String(on));
  };
  const isOpen = () => pageNav.classList.contains("sub-open");
  li.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") open(true); });
  li.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(() => open(false), 180); } });
  btn.addEventListener("click", (e) => { if (e.detail && matchMedia("(hover: hover)").matches) { open(true); return; } open(!isOpen()); });
  li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget) && !li.matches(":hover")) open(false); });
  li.querySelector(".sub").addEventListener("click", (e) => { if (e.target.closest("a")) open(false); });
  document.addEventListener("pointerdown", (e) => { if (isOpen() && !li.contains(e.target)) open(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !isOpen()) return;
    if (li.contains(document.activeElement)) btn.focus();
    open(false);
  });
  window.addEventListener("scroll", () => { if (isOpen() && pageNav.classList.contains("is-away")) open(false); }, { passive: true });
}
