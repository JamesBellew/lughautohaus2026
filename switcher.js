/* Version switcher: a small speech bubble for flicking between the three
   versions of the site while we decide. Self-contained (own styles), so it
   works on the scroll version too. Remove the <script> tag to take it away.
   Usage: <script src="switcher.js" data-current="site|tour|scroll" data-root="" defer></script> */
(() => {
  const me = document.currentScript || document.querySelector('script[src*="switcher.js"]');
  const current = (me && me.dataset.current) || "site";
  const root = (me && me.dataset.root) || "";
  const VERSIONS = [
    { id: "scroll", n: "1", name: "Scroll", desc: "The film scrubs as you scroll", href: root + "scroll/index.html" },
    { id: "tour",   n: "2", name: "Tour",   desc: "Click through the film, chapter by chapter", href: root + "tour.html" },
    { id: "site",   n: "3", name: "Site",   desc: "Landing film, then a normal website", href: root + "index.html" },
  ];
  const cur = VERSIONS.find((v) => v.id === current) || VERSIONS[2];

  const css = `
  .vswitch{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9999;font-family:Roboto,system-ui,sans-serif;color:#f4f4f5}
  .vswitch[data-pos="top"]{bottom:auto;top:calc(86px + env(safe-area-inset-top))}
  .vswitch__btn{position:relative;display:flex;align-items:center;gap:8px;padding:8px 13px 8px 9px;border-radius:16px 16px 16px 4px;border:1px solid rgba(223,243,255,.3);background:rgba(16,18,22,.78);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:inherit;font:600 11px/1 Roboto,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 8px 30px rgba(0,0,0,.4);transition:border-color .3s,transform .3s}
  .vswitch__btn:hover{border-color:#dff3ff;transform:translateY(-1px)}
  .vswitch__btn:focus-visible{outline:2px solid #dff3ff;outline-offset:3px}
  .vswitch__dot{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#dff3ff;color:#07090c;font-weight:800;font-size:10px;box-shadow:0 0 12px rgba(190,230,255,.6)}
  .vswitch__btn small{color:#9a9aa2;font-weight:500}
  .vswitch__menu{position:absolute;left:0;bottom:calc(100% + 10px);width:250px;padding:8px;border-radius:18px 18px 18px 6px;border:1px solid rgba(255,255,255,.12);background:rgba(16,18,22,.94);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 20px 50px rgba(0,0,0,.55);opacity:0;transform:translateY(8px) scale(.97);transform-origin:bottom left;pointer-events:none;visibility:hidden;transition:opacity .25s,transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s .3s}
  .vswitch[data-pos="top"] .vswitch__menu{bottom:auto;top:calc(100% + 10px);transform-origin:top left;border-radius:6px 18px 18px 18px}
  .vswitch[data-pos="top-right"]{left:auto;right:16px;bottom:auto;top:calc(72px + env(safe-area-inset-top))}
  .vswitch[data-pos="top-right"] .vswitch__btn{border-radius:16px 4px 16px 16px}
  .vswitch[data-pos="top-right"] .vswitch__menu{left:auto;right:0;bottom:auto;top:calc(100% + 10px);transform-origin:top right;border-radius:18px 6px 18px 18px}
  .vswitch.is-open .vswitch__menu{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition-delay:0s}
  .vswitch__title{margin:6px 10px 8px;font-size:10px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#9a9aa2}
  .vswitch__item{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:12px;color:inherit;text-decoration:none;transition:background .2s}
  .vswitch__item:hover{background:rgba(255,255,255,.06)}
  .vswitch__item[aria-current="page"]{background:rgba(223,243,255,.1)}
  .vswitch__item b{display:block;font-size:13px;font-weight:600}
  .vswitch__item span{display:block;margin-top:2px;font-size:11.5px;color:#9a9aa2;line-height:1.35}
  .vswitch__item .vswitch__dot{flex:none;background:rgba(255,255,255,.1);color:#f4f4f5;box-shadow:none}
  .vswitch__item[aria-current="page"] .vswitch__dot{background:#dff3ff;color:#07090c}
  @media (max-width:760px){.vswitch:not([data-pos]){left:12px}.vswitch[data-pos="top-right"]{right:12px;top:calc(64px + env(safe-area-inset-top))}.vswitch__btn{padding:6px;border-radius:14px 14px 14px 4px}.vswitch__label{display:none}.vswitch__menu{width:min(270px,calc(100vw - 24px))}}
  @media (prefers-reduced-motion:reduce){.vswitch__menu,.vswitch__btn{transition:none}}`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const wrap = document.createElement("div");
  wrap.className = "vswitch";
  if (me && me.dataset.pos) wrap.dataset.pos = me.dataset.pos;
  wrap.innerHTML = `
    <div class="vswitch__menu" id="vswitchMenu" role="menu">
      <p class="vswitch__title">Site versions</p>
      ${VERSIONS.map((v) => `<a class="vswitch__item" role="menuitem" href="${v.href}"${v.id === cur.id ? ' aria-current="page"' : ""}>
        <i class="vswitch__dot">${v.n}</i><div><b>${v.name}</b><span>${v.desc}</span></div></a>`).join("")}
    </div>
    <button class="vswitch__btn" type="button" aria-expanded="false" aria-controls="vswitchMenu" aria-label="Switch site version, now viewing ${cur.name}">
      <i class="vswitch__dot">${cur.n}</i><span class="vswitch__label">${cur.name} <small>· switch</small></span>
    </button>`;
  const btn = wrap.querySelector(".vswitch__btn");
  const toggle = (open) => {
    wrap.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.addEventListener("click", (e) => { e.stopPropagation(); toggle(!wrap.classList.contains("is-open")); });
  // keep clicks inside from reaching the page (the tour treats clicks as "continue")
  ["click", "pointerdown", "wheel", "touchstart"].forEach((t) => wrap.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  document.addEventListener("click", () => toggle(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });

  const mount = () => document.body.appendChild(wrap);
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
