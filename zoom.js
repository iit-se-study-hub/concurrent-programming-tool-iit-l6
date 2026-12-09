/* Card zoom: click a block (lesson point, machine chunk, word) and it grows out of its own spot into a
   wide card in the middle of the screen, so long lines get room. ← → step through the blocks, Esc or a
   click outside shrinks it back. The page's own click handlers still run first (a lesson point still
   becomes the current one); this only adds the popup on top. */
(function () {
  "use strict";
  const BLOCK = "#s-steps .step, .chunks .chunk, #w-list .w, #bm-list .bm-card:not(.gone)";
  const SKIP = "button, a, input, select, textarea, label, summary, .term, .rp-flag, [data-ref], [data-img], [contenteditable]";
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IOS = "cubic-bezier(.32,.72,0,1)";

  /* Damped spring sampled into a CSS linear() easing, with a plain curve as the fallback. */
  const SPRING = (() => {
    if (!CSS.supports("animation-timing-function", "linear(0, 1)")) return IOS;
    const pts = []; let x = 0, v = 0; const dt = 1 / 60;
    for (let i = 0; i < 60; i++) { v += (170 * (1 - x) - 22 * v) * dt; x += v * dt; pts.push(+x.toFixed(4)); }
    pts[pts.length - 1] = 1;
    return "linear(0, " + pts.join(", ") + ")";
  })();

  const css = document.createElement("style");
  css.textContent = `
  .zc-scrim { position: fixed; inset: 0; z-index: 14; background: rgba(18,18,16,0); -webkit-backdrop-filter: blur(0); backdrop-filter: blur(0);
    transition: background .5s ${IOS}, backdrop-filter .5s ${IOS}, -webkit-backdrop-filter .5s ${IOS}; pointer-events: none }
  .zc-scrim.on { background: rgba(18,18,16,.32); -webkit-backdrop-filter: blur(10px) saturate(1.2); backdrop-filter: blur(10px) saturate(1.2); pointer-events: auto }
  .zc-pop { position: fixed; z-index: 15; overflow: hidden; border-radius: 22px; background: var(--surface);
    box-shadow: 0 30px 80px rgba(18,18,16,.3), 0 0 0 1px rgba(18,18,16,.06); display: flex; flex-direction: column }
  .zc-scroll { flex: 1; overflow: auto; overscroll-behavior: contain }
  .zc-fade { opacity: 0; transform: translateY(8px) }
  .zc-fade.in { opacity: 1; transform: none; transition: opacity .35s ease .12s, transform .5s ${IOS} .1s }
  .zc-pop .zc-fade > * { margin: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; opacity: 1 !important;
    cursor: auto !important; padding: 28px 36px 18px !important; transform: none !important }
  .zc-pop .zc-fade > .step .sh { margin-bottom: 14px; padding-right: 44px }
  .zc-pop .zc-fade > .step .body { font-size: calc(21px * var(--zc-s, 1)); line-height: 1.6 }
  .zc-pop .zc-fade > .step .body code { font-size: calc(18px * var(--zc-s, 1)) }
  .zc-pop .zc-fade > .chunk pre { font-size: calc(15px * var(--zc-s, 1)) }
  .zc-pop .zc-fade > .chunk .cn, .zc-pop .zc-fade > .w dd { font-size: calc(18px * var(--zc-s, 1)); line-height: 1.6 }
  .zc-pop .zc-fade > .w dt { font-size: calc(22px * var(--zc-s, 1)); padding-right: 44px }
  .zc-mid { display: flex; align-items: center; gap: 12px }
  .zc-size { display: inline-flex; align-items: center; background: var(--sunk); border-radius: 999px; padding: 2px }
  .zc-nav .zc-size button { border: 0; background: none; padding: 6px 11px; min-width: 34px; font: 700 14px var(--f-display) }
  .zc-nav .zc-size button:not(:disabled):hover { background: var(--surface) }
  .zc-lang button { font: 600 12.5px var(--f-display) !important; color: var(--muted) }
  .zc-nav .zc-lang button[aria-pressed="true"], .zc-nav .zc-lang button[aria-pressed="true"]:hover { background: var(--accent); color: var(--surface) }
  .zc-size output { min-width: 42px; text-align: center; font: 600 12px var(--f-mono); color: var(--muted) }
  /* Sits on the card's first row, level with the slide / speaker / flag buttons and inside the content padding. */
  .zc-x { position: absolute; top: 28px; right: 36px; z-index: 2; width: 28px; height: 28px; padding: 0; border-radius: 50%; border: 0; background: var(--sunk); color: var(--muted);
    font: 600 18px/28px var(--f-display); text-align: center; cursor: pointer; transition: transform .25s ${IOS}, background .2s }
  .zc-x:hover { background: var(--line); transform: scale(1.08) }
  /* The Previous / Next bar floats on its own at the bottom of the screen, apart from the card, so it never moves between blocks. */
  .zc-nav { position: fixed; z-index: 15; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); display: flex; justify-content: space-between; align-items: center; gap: 10px;
    padding: 10px 12px; border: 1px solid var(--line); border-radius: 999px; font: 500 13px var(--f-display); color: var(--muted); background: var(--surface);
    box-shadow: 0 14px 40px rgba(18,18,16,.25); opacity: 0; transform: translateY(16px); transition: opacity .3s ease, transform .45s ${IOS} }
  .zc-nav.in { opacity: 1; transform: none }
  .zc-nav button { border: 1px solid var(--line); background: var(--surface); color: var(--fg); border-radius: 999px; padding: 8px 14px; font: 600 13px var(--f-display); cursor: pointer }
  .zc-nav button:disabled { opacity: .35; cursor: default }
  /* Previous / Next: blue circles with a chevron, the same on every screen size. */
  .zc-nav .zc-arrow { width: 42px; height: 42px; padding: 0; flex: none; display: grid; place-items: center; border-radius: 50%; border: 0; background: var(--accent); color: var(--surface) }
  .zc-nav .zc-arrow svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round }
  .zc-nav .zc-arrow:not(:disabled):hover { filter: brightness(1.1) }
  /* Layout switch: picture under the text (default) or picture on the left, text on the right. */
  .zc-nav .zc-lay { border: 0; background: none; padding: 5px 9px; display: grid; place-items: center; color: var(--muted) }
  .zc-nav .zc-lay svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2 }
  .zc-nav .zc-lay[aria-pressed="true"] { background: var(--accent); color: var(--surface) }
  .zc-pop.zc-side .zc-fade > .step .body.zc-hasfig { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 28px; align-items: start }
  .zc-pop.zc-side .body.zc-hasfig > figure { order: -1; margin: 0 !important; position: sticky; top: 12px; align-self: start }   /* picture stays put, text scrolls */
  .zc-pop.zc-side.zc-tight .zc-fade > .step .body.zc-hasfig { display: block }   /* little room left beside the AI chat */
  @media (max-width: 760px) { .zc-pop.zc-side .zc-fade > .step .body.zc-hasfig { display: block } .zc-nav .zc-layg { display: none } }
  /* Liquid glass bar (Apple-style): see-through tinted glass with a strong blur, a bright top edge, a soft sheen and
     glass pills inside. Follows each theme through --surface / --fg / --accent. Without backdrop-filter the solid bar above stays. */
  @supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
    html:not(.zc-noglass) .zc-nav { --gl-hi: rgba(255,255,255,.55); --gl-edge: rgba(255,255,255,.28);
      background: linear-gradient(180deg, rgba(255,255,255,.18), rgba(255,255,255,0) 55%), color-mix(in srgb, var(--surface) 46%, transparent);
      -webkit-backdrop-filter: blur(24px) saturate(1.9); backdrop-filter: blur(24px) saturate(1.9);
      border: 1px solid var(--gl-edge);
      box-shadow: inset 0 1px 0 var(--gl-hi), inset 0 -1px 1px rgba(255,255,255,.10), inset 0 0 22px rgba(255,255,255,.07),
        0 0 0 .5px rgba(0,0,0,.10), 0 22px 50px rgba(0,0,0,.26), 0 3px 10px rgba(0,0,0,.12) }
    /* Groups (zoom, language, layout): a recessed glass well. */
    html:not(.zc-noglass) .zc-nav .zc-size { background: color-mix(in srgb, var(--fg) 7%, transparent);
      box-shadow: inset 0 1px 2px rgba(0,0,0,.14), inset 0 -1px 0 rgba(255,255,255,.14) }
    html:not(.zc-noglass) .zc-nav button { transition: transform .35s ${IOS}, background .2s, box-shadow .2s, filter .2s }
    html:not(.zc-noglass) .zc-nav button:not(:disabled):active { transform: scale(.92) }
    html:not(.zc-noglass) .zc-nav .zc-size button:not(:disabled):hover { background: color-mix(in srgb, var(--fg) 9%, transparent) }
    /* Pressed buttons and the arrows: tinted glass drops with a highlight on top and a soft glow under. */
    html:not(.zc-noglass) .zc-nav .zc-lang button[aria-pressed="true"], html:not(.zc-noglass) .zc-nav .zc-lang button[aria-pressed="true"]:hover, html:not(.zc-noglass) .zc-nav .zc-lay[aria-pressed="true"], html:not(.zc-noglass) .zc-nav .zc-arrow {
      background: linear-gradient(180deg, rgba(255,255,255,.34), rgba(255,255,255,0) 60%), color-mix(in srgb, var(--accent) 82%, transparent);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 1px rgba(0,0,0,.12), 0 4px 14px color-mix(in srgb, var(--accent) 38%, transparent) }
    html:not(.zc-noglass) .zc-nav .zc-arrow:not(:disabled):hover { filter: brightness(1.08); transform: scale(1.06) }
    html:not(.zc-noglass) .zc-nav .zc-arrow:disabled { opacity: .4; box-shadow: inset 0 1px 0 rgba(255,255,255,.4) }
    /* Chromium: real refraction + colour fringe (filter built by glass() in the script), clearer glass so the background shows through. */
    html:not(.zc-noglass) .zc-nav.zc-lq { -webkit-backdrop-filter: url(#zc-lg) saturate(1.8) brightness(1.04); backdrop-filter: url(#zc-lg) saturate(1.8) brightness(1.04);
      background: linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,0) 55%), color-mix(in srgb, var(--surface) 30%, transparent) }
    /* Card and top bar: graphics-card blur only (cheap), plus a thin red/blue rim that stands in for the colour fringe.
       Real SVG refraction on these big areas ran on the CPU every frame (about 17-40 fps); now it stays at full frame rate. */
    html:not(.zc-noglass) .zc-pop { -webkit-backdrop-filter: blur(18px) saturate(1.8); backdrop-filter: blur(18px) saturate(1.8);
      background: linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 30%), color-mix(in srgb, var(--surface) 55%, transparent);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.45), inset 1px 0 0 rgba(255,90,120,.16), inset -1px 0 0 rgba(90,160,255,.18), inset 0 -1px 1px rgba(255,255,255,.08),
        inset 0 0 30px rgba(255,255,255,.05), 0 0 0 1px rgba(255,255,255,.16), 0 30px 80px rgba(0,0,0,.35) }
    html:not(.zc-noglass) .zc-pop .zc-fade > * { background: transparent !important }
    html:not(.zc-noglass) header.top { background: linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 70%), color-mix(in srgb, var(--surface) 55%, transparent);
      -webkit-backdrop-filter: blur(16px) saturate(1.8); backdrop-filter: blur(16px) saturate(1.8); border-bottom-color: rgba(255,255,255,.16);
      box-shadow: inset 0 -1px 0 rgba(255,255,255,.12), inset 0 -2px 0 rgba(255,90,120,.10), inset 0 -3px 0 rgba(90,160,255,.10), 0 10px 30px rgba(0,0,0,.18) }
    html:not(.zc-noglass) .zc-headglass[aria-pressed="true"] { background: linear-gradient(180deg, rgba(255,255,255,.34), rgba(255,255,255,0) 60%), color-mix(in srgb, var(--accent) 82%, transparent);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 1px rgba(0,0,0,.12), 0 4px 14px color-mix(in srgb, var(--accent) 38%, transparent) }
    html:not(.zc-noglass) .zc-scrim.zc-lq.on { background: rgba(18,18,16,.22); -webkit-backdrop-filter: blur(1.5px); backdrop-filter: blur(1.5px) }
  }
  /* Glass on/off button in the top bar, next to the theme dots; same size as that group. */
  .zc-headglass { width: 38px; height: 38px; padding: 0; display: grid; place-items: center; border-radius: 50%; cursor: pointer;
    background: var(--sunk); border: 1px solid var(--line); color: var(--muted); transition: transform .35s ${IOS}, background .2s }
  .zc-headglass svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round }
  .zc-headglass[aria-pressed="true"] { background: var(--accent); color: var(--surface); border-color: transparent }
  .zc-headglass:active { transform: scale(.92) }
  /* The card still scrolls (wheel, touch, keys), just without a visible scrollbar. */
  .zc-pop .zc-scroll { scrollbar-width: none }
  .zc-pop .zc-scroll::-webkit-scrollbar, .zc-pop *::-webkit-scrollbar { display: none }
  .zc-pop * { scrollbar-width: none }
  .zc-ghost { visibility: hidden }
  ${BLOCK.split(",").map((s) => s.trim() + ":not(.hidden)").join(", ")} { cursor: zoom-in }
  @media (hover: hover) { #s-steps .step, .chunks .chunk, #w-list .w { transition: transform .35s ${IOS}, box-shadow .35s ${IOS}, border-color .15s, opacity .15s }
    #s-steps .step:not(.hidden):hover, .chunks .chunk:hover, #w-list .w:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(18,18,16,.08) } }
  @media (max-width: 640px) { .zc-pop .zc-fade > * { padding: 22px 20px 14px !important } .zc-x { top: 22px; right: 20px } .zc-pop .zc-fade > .step .body { font-size: calc(19px * var(--zc-s, 1)) }
    .zc-nav { padding: 8px } .zc-nav .zc-arrow { width: 38px; height: 38px } .zc-count { display: none } .zc-mid { gap: 4px }
    .zc-nav .zc-size button { padding: 6px 7px; min-width: 28px } .zc-size output { min-width: 36px } }
  @media (prefers-reduced-motion: reduce) { .zc-scrim, .zc-fade.in, .zc-x, .zc-nav { transition: none } }`;
  document.head.appendChild(css);

  let open = null;   // { pop, scrim, card (live element), key }
  let quiet = false; // true while the popup itself clicks a block to keep the page in step

  /* A lesson point is re-rendered when clicked, so find it again by its index. */
  /* Other blocks may be re-rendered too (a language switch), so they also remember their place among all blocks. */
  const live = (key) => key.i != null ? document.querySelector(`#s-steps .step[data-i="${key.i}"]`)
    : key.el.isConnected ? key.el : document.querySelectorAll(BLOCK)[key.n] || null;
  const keyOf = (el) => el.matches(".step[data-i]") ? { i: +el.dataset.i } : { el, n: [...document.querySelectorAll(BLOCK)].indexOf(el) };
  const siblings = (el) => [...el.parentElement.children].filter((c) => c.matches(BLOCK));
  const lbOpen = () => { const lb = document.getElementById("lb"); return lb && !lb.hidden && getComputedStyle(lb).display !== "none"; };

  function content(el) {
    const c = el.cloneNode(true);
    c.classList.remove("cur", "past", "future", "zc-ghost");
    c.removeAttribute("id"); c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    const b = c.querySelector(".body"), fig = b && b.querySelector(":scope > figure");
    if (fig) { const t = document.createElement("div"); t.className = "zc-txt"; [...b.childNodes].forEach((n) => n !== fig && t.appendChild(n)); b.replaceChildren(t, fig); b.classList.add("zc-hasfig"); }
    return c;
  }
  /* At either end of a lesson, Previous / Next carry on into the topic before or after (via the page's own topic strip). */
  function adjTopic(el, d) {
    if (!el.matches(".step[data-i]")) return null;
    const cur = document.querySelector("#strip .seg.cur"); if (!cur) return null;
    let n = d > 0 ? cur.nextElementSibling : cur.previousElementSibling;
    while (n && !n.matches(".seg")) n = d > 0 ? n.nextElementSibling : n.previousElementSibling;
    return n;
  }
  const canStep = (el, d) => { const s = siblings(el), i = s.indexOf(el) + d; return (i >= 0 && i < s.length) || !!adjTopic(el, d); };
  function navHTML(el) {
    const s = siblings(el), i = s.indexOf(el);
    const prev = canStep(el, -1), next = canStep(el, 1);
    const chev = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    return `<button type="button" class="zc-arrow" data-d="-1"${prev ? "" : " disabled"} aria-label="${tr("Previous")}" title="${tr("Previous")}">${chev("M15 5l-7 7 7 7")}</button>` +
      `<span class="zc-mid">${pillHTML(el)}${glassHTML()}<span class="zc-count">${i + 1} / ${s.length}</span><span class="zc-size" role="group" aria-label="${tr("Text size")}">` +
      `<button type="button" data-z="-1" aria-label="${tr("Smaller text")}" title="${tr("Smaller text")}">−</button><output>${Math.round(scale * 100)}%</output>` +
      `<button type="button" data-z="1" aria-label="${tr("Larger text")}" title="${tr("Larger text")}">+</button></span>${langHTML()}${layHTML(el)}</span>` +
      `<button type="button" class="zc-arrow" data-d="1"${next ? "" : " disabled"} aria-label="${tr("Next")}" title="${tr("Next")}">${chev("M9 5l7 7-7 7")}</button>`;
  }

  /* Liquid glass on or off (the glass button left of the counter), remembered between visits. On by default.
     Off = html.zc-noglass, which turns off every glass rule in the CSS, so the solid bar and card come back. */
  let glassOn = true;
  try { glassOn = localStorage.getItem("zcGlass") !== "off"; } catch (e) {}
  document.documentElement.classList.toggle("zc-noglass", !glassOn);
  const glassHTML = () => `<button type="button" class="zc-lay zc-glass" data-glass aria-pressed="${glassOn}" aria-label="${tr("Liquid glass")}" title="${tr("Liquid glass")}">` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 3h13l-1.7 16.3a2 2 0 0 1-2 1.7H9.2a2 2 0 0 1-2-1.7z"/><path d="M6.4 10.5c1.9-1 3.7 1 5.6 0s3.7-1 5.6 0"/><path d="M9 6v2.2"/></svg></button>`;
  /* The topic progress pill above a lesson point (topicnav.js): shown or hidden with the bar icon left of the glass button, remembered. */
  let pillShow = true;
  try { pillShow = localStorage.getItem("zcPill") !== "off"; } catch (e) {}
  document.documentElement.classList.toggle("zc-nopill", !pillShow);
  const pillHTML = (el) => el.matches("#s-steps .step[data-i]") && document.getElementById("tnav") ?
    `<button type="button" class="zc-lay zc-pillbtn" data-pill aria-pressed="${pillShow}" aria-label="${tr("Progress bar")}" title="${tr("Show or hide the progress bar")}">` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="8.5" width="19" height="7" rx="3.5"/><path d="M6 12h6" stroke-width="3"/></svg></button>` : "";
  function togglePill() {
    pillShow = !pillShow;
    try { localStorage.setItem("zcPill", pillShow ? "on" : "off"); } catch (e) {}
    document.documentElement.classList.toggle("zc-nopill", !pillShow);
    document.querySelectorAll("[data-pill]").forEach((b) => b.setAttribute("aria-pressed", String(pillShow)));
    if (!open) return;
    const p = open.pop, t0 = p.offsetTop, h0 = p.offsetHeight, to = size(); place(to);
    if (!reduce()) p.animate([{ top: t0 + "px", height: h0 + "px" }, { top: to.top + "px", height: to.height + "px" }], { duration: 420, easing: SPRING });
  }
  /* One switch for everything glass: the top bar, the card and its bar. Both glass buttons (top bar, card bar) show the same state. */
  function toggleGlass() {
    glassOn = !glassOn;
    try { localStorage.setItem("zcGlass", glassOn ? "on" : "off"); } catch (e) {}
    document.documentElement.classList.toggle("zc-noglass", !glassOn);
    document.querySelectorAll("[data-glass]").forEach((b) => b.setAttribute("aria-pressed", String(glassOn)));
    if (glassOn && open) place(size());
  }
  /* The glass button in the sticky top bar (the top bar glass itself is CSS only). */
  const head = document.querySelector("header.top");
  /* After this script has finished loading (tr, lens and friends are declared further down). */
  if (head) queueMicrotask(() => {
    const theme = head.querySelector("#theme");
    if (theme) {
      theme.insertAdjacentHTML("beforebegin", glassHTML().replace('class="zc-lay zc-glass"', 'class="zc-headglass"'));
      theme.previousElementSibling.addEventListener("click", toggleGlass);
    }
  });

  /* Picture beside the text, remembered between visits. Only blocks with a picture change. */
  let side = false;
  try { side = localStorage.getItem("zcLayout") === "side"; } catch (e) {}
  const hasFig = (el) => !!el.querySelector(".body > figure");
  function layHTML(el) {
    const f = hasFig(el);
    const t = tr(f ? "Switch layout: picture on the left, text on the right" : "This block has no picture");
    return `<span class="zc-size zc-layg" role="group" aria-label="${tr("Layout")}"><button type="button" class="zc-lay" data-lay aria-pressed="${side}"${f ? "" : " disabled"} title="${t}" aria-label="${t}">` +
      `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M11 5v14M14 9h4M14 12h4M14 15h3"/></svg></button></span>`;
  }
  function toggleLayout() {
    if (!open) return;
    side = !side;
    try { localStorage.setItem("zcLayout", side ? "side" : "stack"); } catch (e) {}
    const p = open.pop, r0 = p.getBoundingClientRect();
    p.classList.toggle("zc-side", side);
    open.bar.querySelector("[data-lay]").setAttribute("aria-pressed", String(side));
    const to = size(); place(to);
    if (!reduce()) p.animate([px(r0, "22px"), px(to, "22px")], { duration: 480, easing: SPRING });
  }

  /* English / Sinhala inside the popup: it presses the page's own language buttons, then refills the popup
     from the re-rendered block. Shown only when the page offers the switch. */
  const langBox = () => { const g = document.getElementById("lang"); return g && !g.hidden ? g : null; };
  function langHTML() {
    if (!langBox()) return "";
    const cur = typeof I18N !== "undefined" ? I18N.lang : "en";
    return `<span class="zc-size zc-lang" role="group" aria-label="${tr("Language")}">` +
      `<button type="button" data-l="en" aria-pressed="${cur === "en"}" title="English">Eng</button>` +
      `<button type="button" data-l="si" aria-pressed="${cur === "si"}" title="සිංහල">Sin</button></span>`;
  }
  function setLang(l) {
    const b = langBox() && langBox().querySelector(`[data-lang="${l}"]`);
    if (!open || !b || (typeof I18N !== "undefined" && I18N.lang === l)) return;
    const f = open.pop.querySelector(".zc-fade"), key = open.key;
    b.click();   // the page switches language and re-renders its blocks
    const now = live(key);
    if (!open) return;
    if (!now) return hide();
    document.querySelectorAll(".zc-ghost").forEach((g) => g !== now && g.classList.remove("zc-ghost"));
    now.classList.add("zc-ghost"); open.card = now;
    const p = open.pop, h0 = p.offsetHeight, t0 = p.offsetTop;
    fill(now);
    const to = size(); place(to);
    if (!reduce()) {
      p.animate([{ height: h0 + "px", top: t0 + "px" }, { height: to.height + "px", top: to.top + "px" }], { duration: 420, easing: SPRING });
      f.animate([{ opacity: 0, filter: "blur(4px)" }, { opacity: 1, filter: "none" }], { duration: 320, easing: "ease-out" });
    }
  }

  /* Text size inside the popup, remembered between visits. */
  const ZMIN = 0.7, ZMAX = 1.8;
  let scale = 1;
  try { scale = Math.min(ZMAX, Math.max(ZMIN, +localStorage.getItem("zcScale") || 1)); } catch (e) {}
  function zoomText(d) {
    if (!open) return;
    const next = Math.round(Math.min(ZMAX, Math.max(ZMIN, scale + d * 0.1)) * 10) / 10;
    if (next === scale) return;
    scale = next;
    try { localStorage.setItem("zcScale", String(scale)); } catch (e) {}
    const p = open.pop, h0 = p.offsetHeight, t0 = p.offsetTop;
    p.style.setProperty("--zc-s", scale);
    paintSize();
    const to = size(); place(to);
    if (!reduce()) p.animate([{ height: h0 + "px", top: t0 + "px" }, { height: to.height + "px", top: to.top + "px" }], { duration: 420, easing: SPRING });
  }
  function paintSize() {
    const n = open.bar;
    n.querySelector("output").textContent = Math.round(scale * 100) + "%";
    n.querySelector('[data-z="-1"]').disabled = scale <= ZMIN;
    n.querySelector('[data-z="1"]').disabled = scale >= ZMAX;
  }
  const tr = (s) => (typeof I18N !== "undefined" && I18N.tr ? I18N.tr(s) : s);

  function fill(el) {
    const f = open.pop.querySelector(".zc-fade");
    f.replaceChildren(content(el));
    open.bar.innerHTML = navHTML(el);
    open.pop.style.setProperty("--zc-s", scale);
    open.pop.classList.toggle("zc-side", side);
    paintSize();
    open.pop.querySelector(".zc-scroll").scrollTop = 0;
  }
  /* Width the card can use: the whole window, or the part left of the AI chat panel (ask.js) when that is open
     at the side, so the chat never covers the card. A bottom sheet (phones) doesn't count. */
  function room() {
    const ap = document.querySelector(".ak-panel");
    if (ap && !ap.hidden && ap.offsetWidth && ap.offsetLeft > 480 && ap.offsetHeight > innerHeight * 0.5) return ap.offsetLeft;
    return innerWidth;
  }
  function size() {
    const VW = room();
    const wide = side && hasFig(open.card) && VW > 760;
    const W = Math.min(wide ? 1320 : VW >= 1100 ? 980 : 920, VW - 24);
    const p = open.pop; p.style.width = W + "px"; p.style.height = "auto"; p.classList.toggle("zc-tight", VW < innerWidth && W < 760);
    /* The bar is fixed at the bottom; the card is centred in the space above it. */
    /* The bar keeps the normal card width in every layout, so it never changes size. */
    const BW = Math.min(VW >= 1100 ? 980 : 920, VW - 24);
    const b = open.bar; b.style.left = (VW - BW) / 2 + "px"; b.style.width = BW + "px";
    glass(b);
    /* A lesson point leaves room at the top for the topic progress pill (topicnav.js). */
    const top0 = pillRoom() ? 64 : 24, bot0 = b.getBoundingClientRect().top - 12;
    const H = Math.min(p.offsetHeight, bot0 - top0);
    return { left: (VW - W) / 2, top: top0 + Math.max(0, (bot0 - top0 - H) / 2), width: W, height: H };
  }
  /* Liquid glass refraction for the bar: an SVG filter bends the live backdrop inward around the pill's rounded rim,
     and shifts red, green and blue by slightly different amounts there, which gives the coloured edge fringe
     (chromatic aberration). The map is drawn for the bar's exact size. Only Chromium can use an SVG filter as a
     backdrop-filter; Safari and Firefox keep the frosted glass from the CSS. */
  const LQ = !!(navigator.userAgentData && navigator.userAgentData.brands.some((b) => /Chromium/.test(b.brand)));
  const lqKeys = {};
  /* lens(el, id, w, h, radius, blur): build (or reuse) filter #id for a w×h rounded rectangle and mark el with .zc-lq. */
  /* bottomOnly: bend only along the bottom edge (the sticky top bar, whose other edges are the screen's). */
  function lens(el, id, w, h, rr, blur, bottomOnly) {
    if (!LQ || reduce() || !glassOn) return;
    w = Math.round(w); h = Math.round(h); rr = Math.min(rr, h / 2, w / 2);
    if (!w || !h) return;
    el.classList.add("zc-lq");
    const key = w + "x" + h + "x" + rr + (bottomOnly ? "b" : "");
    if (lqKeys[id] === key && document.getElementById(id)) return;
    lqKeys[id] = key;
    /* Displacement map: R = sideways shift, G = up/down shift, 128 = none. Flat in the middle; inside the rim
       (the bezel) it rises on a circular curve, pointing inward along the shape's normal. */
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), img = g.createImageData(w, h), bez = Math.min(h / 2, 22), hw = w / 2, hh = h / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ox = x + .5 - hw, oy = y + .5 - hh, qx = Math.abs(ox) - (hw - rr), qy = Math.abs(oy) - (hh - rr);
      let nx, ny, sdf;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l; ny = qy / l; sdf = l - rr; }
      else if (qx > qy) { nx = 1; ny = 0; sdf = qx - rr; } else { nx = 0; ny = 1; sdf = qy - rr; }
      nx *= Math.sign(ox) || 1; ny *= Math.sign(oy) || 1;
      if (bottomOnly) { nx = 0; ny = 1; sdf = y + .5 - h; }
      const d = -sdf, t = d < bez ? 1 - Math.max(d, 0) / bez : 0, m = 1 - Math.sqrt(1 - t * t), i = (y * w + x) * 4;
      img.data[i] = 128 - nx * m * 127; img.data[i + 1] = 128 - ny * m * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const ch = (name, s, row) => `<feDisplacementMap in="soft" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${name}"/>` +
      `<feColorMatrix in="d${name}" type="matrix" values="${row} 0 0 0 1 0" result="${name}"/>`;
    let svg = document.getElementById("zc-lgsvg");
    if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.id = "zc-lgsvg"; svg.setAttribute("aria-hidden", "true");
      svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.append(svg); }
    const old = document.getElementById(id); if (old) old.remove();
    svg.insertAdjacentHTML("beforeend", `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
      `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
      `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/>` +
      ch("r", 46, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0 ") + ch("g", 40, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0 ") + ch("b", 34, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0 ") +
      `<feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/><feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/></filter>`);
    /* Re-point the element at the rebuilt filter so Chrome picks up the new map. */
    el.style.backdropFilter = "none"; void el.offsetWidth; el.style.backdropFilter = "";
  }
  const glass = (bar) => lens(bar, "zc-lg", bar.offsetWidth, bar.offsetHeight, bar.offsetHeight / 2, 2.5);
  const px = (r, rad) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: rad });
  const pillRoom = () => { const n = document.getElementById("tnav"); return !!(pillShow && open && open.card && open.card.matches("#s-steps .step[data-i]") && n && !n.hidden); };
  /* Tell the page which block is open (null = closed), so topicnav.js can show its progress pill. */
  const tell = () => document.dispatchEvent(new CustomEvent("zc:change", { detail: open ? open.card : null }));
  function place(r) { Object.assign(open.pop.style, px(r, "22px")); }
  /* Content changed height (answer shown or hidden): grow or shrink the card to fit, like the text-size buttons do. */
  function refit() {
    if (!open) return;
    const p = open.pop, h0 = p.offsetHeight, t0 = p.offsetTop;
    const to = size(); place(to);
    if (!reduce() && (h0 !== to.height || t0 !== to.top)) p.animate([{ height: h0 + "px", top: t0 + "px" }, { height: to.height + "px", top: to.top + "px" }], { duration: 420, easing: SPRING });
  }

  /* Apple-style bar entrance: it pops up as a small glass circle in the middle, then stretches out to both sides
     on a spring, the arrows riding the growing edges and the middle controls fading in. Closing runs it backwards.
     The clip runs past the bar at the end (-50px) so the shadow is never cut off when the clip is dropped. */
  function barMorph(bar, opening) {
    /* The bar's SVG refraction is redrawn on every frame while anything moves under or with it, so it is off while
       the bar animates and comes on once the bar has settled. */
    bar.classList.remove("zc-lq");
    if (reduce()) { if (opening) glass(bar); return; }
    const w = bar.offsetWidth, h = bar.offsetHeight, x = Math.max(0, (w - h) / 2);
    const dot = `inset(0px ${x}px 0px ${x}px round 999px)`, full = "inset(-50px -50px -50px -50px round 999px)";
    if (opening) {
      bar.animate([
        { clipPath: dot, transform: "translateY(10px) scale(.35)", opacity: 0, easing: IOS },
        { clipPath: dot, transform: "none", opacity: 1, offset: .26, easing: SPRING },
        { clipPath: full, transform: "none", opacity: 1 }], { duration: 900 }).onfinish = () => { if (open && open.bar === bar) glass(bar); };
      /* No buttons while the glass is still growing: they all appear once it is nearly full width,
         with a small fade and scale, nudged in slightly from the centre side. */
      const mid = bar.getBoundingClientRect().left + w / 2;
      for (const c of bar.children) {
        const r = c.getBoundingClientRect(), nudge = Math.sign(mid - (r.left + r.width / 2)) * 10;
        c.animate([{ opacity: 0, transform: `translateX(${nudge}px) scale(.8)` }, { opacity: 1, transform: "none" }],
          { duration: 420, delay: 560, easing: SPRING, fill: "backwards" });
      }
    } else {
      bar.animate([{ clipPath: full, transform: "none", opacity: 1 }, { clipPath: dot, transform: "none", opacity: 1, offset: .6 },
        { clipPath: dot, transform: "translateY(10px) scale(.35)", opacity: 0 }], { duration: 440, easing: IOS, fill: "forwards" });
    }
  }

  function show(el) {
    if (open) return;
    const r = el.getBoundingClientRect();
    const scrim = document.createElement("div"); scrim.className = "zc-scrim" + (LQ && !reduce() ? " zc-lq" : "");
    const pop = document.createElement("div"); pop.className = "zc-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-modal", "true");
    pop.innerHTML = `<button type="button" class="zc-x" aria-label="${tr("Close")}">×</button><div class="zc-scroll"><div class="zc-fade"></div></div>`;
    const bar = document.createElement("div"); bar.className = "zc-nav"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", tr("Card navigation"));
    document.body.append(scrim, pop, bar);
    open = { pop, scrim, bar, card: el, key: keyOf(el), back: document.activeElement };
    fill(el);
    pop.style.left = "-9999px"; pop.style.top = "0";
    const to = size(); place(to);
    el.classList.add("zc-ghost"); tell();
    requestAnimationFrame(() => { scrim.classList.add("on"); bar.classList.add("in"); pop.querySelector(".zc-fade").classList.add("in"); barMorph(bar, true); });
    if (!reduce()) pop.animate([px(r, getComputedStyle(el).borderRadius), px(to, "22px")], { duration: 620, easing: SPRING });
    pop.querySelector(".zc-x").focus({ preventScroll: true });

    /* Tapping the empty space around the card: left half goes to the previous block, right half to the next;
       past the first or last block it closes. The X and Esc always close. */
    scrim.addEventListener("click", (e) => {
      if (!open) return;
      const d = e.clientX < innerWidth / 2 ? -1 : 1, el = live(open.key);
      if (el && canStep(el, d)) step(d); else hide();
    });
    scrim.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
    scrim.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    bar.addEventListener("click", (e) => {
      const d = e.target.closest("[data-d]"); if (d) return step(+d.dataset.d);
      const z = e.target.closest("[data-z]"); if (z) return zoomText(+z.dataset.z);
      const l = e.target.closest("[data-l]"); if (l) return setLang(l.dataset.l);
      if (e.target.closest("[data-glass]")) return toggleGlass();
      if (e.target.closest("[data-pill]")) return togglePill();
      if (e.target.closest("[data-lay]")) return toggleLayout();
    });
    pop.addEventListener("click", (e) => {
      if (e.target.closest(".zc-x")) return hide();
      const rv = e.target.closest(".reveal");
      if (rv) { const a = rv.closest(".step").querySelector(".ans"); a.hidden = !a.hidden; rv.textContent = tr(a.hidden ? "Show answer" : "Hide answer"); refit(); }
    });
  }

  function hide() {
    if (!open) return;
    const { pop, scrim, bar, key, back } = open; open = null; tell();
    const el = live(key);
    scrim.classList.remove("on"); barMorph(bar, false); bar.classList.remove("in"); setTimeout(() => bar.remove(), 450);
    pop.querySelector(".zc-fade").classList.remove("in");
    const done = () => { pop.remove(); scrim.remove(); if (el) el.classList.remove("zc-ghost"); if (back && back.focus && back.isConnected) back.focus({ preventScroll: true }); };
    setTimeout(() => scrim.remove(), 520);
    if (!el || reduce()) return done();
    /* Close like the bar: the card pinches into a circle at its centre, then the circle drops away and fades.
       Only clip-path / transform / opacity animate (no resizing), so it stays smooth even with the glass on.
       The block on the page fades back in as the circle goes. */
    const W = pop.offsetWidth, H = pop.offsetHeight, D = 84, ix = Math.max(0, (W - D) / 2), iy = Math.max(0, (H - D) / 2);
    const dot = `inset(${iy}px ${ix}px ${iy}px ${ix}px round 999px)`;
    pop.animate([
      { clipPath: "inset(0px 0px 0px 0px round 22px)", transform: "none", opacity: 1, easing: IOS },
      { clipPath: dot, transform: "none", opacity: 1, offset: .62, easing: "ease-in" },
      { clipPath: dot, transform: "translateY(12px) scale(.3)", opacity: 0 }], { duration: 560, fill: "forwards" }).onfinish = done;
    setTimeout(() => el.classList.remove("zc-ghost") || el.animate([{ opacity: 0, transform: "scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: IOS }), 320);
  }

  function step(d) {
    if (!open) return;
    let el = live(open.key); if (!el) return;
    const s = siblings(el); let target = s[s.indexOf(el) + d], topic = null;
    if (!target) { topic = adjTopic(el, d); if (!topic) return; }
    const f = open.pop.querySelector(".zc-fade");
    const go = () => {
      if (!open) return; // closed while the old content was fading out
      el.classList.remove("zc-ghost");
      if (topic) {   // open the next / previous topic and land on its first / last point
        quiet = true; topic.click(); quiet = false;
        const all = [...document.querySelectorAll("#s-steps .step[data-i]")];
        target = d > 0 ? all[0] : all[all.length - 1];
        if (!target) return hide();
      }
      let key = keyOf(target);
      if (key.i != null) { quiet = true; target.click(); quiet = false; } // lesson: make it the current point (and reveal it in Recall)
      const now = live(key); if (!now) return hide();
      now.classList.add("zc-ghost");
      open.key = key; open.card = now; tell();
      const p = open.pop, h0 = p.offsetHeight, t0 = p.offsetTop, w0 = p.offsetWidth, l0 = p.offsetLeft;
      fill(now);
      const to = size(); place(to);
      if (!reduce()) {
        p.animate([{ height: h0 + "px", top: t0 + "px", width: w0 + "px", left: l0 + "px" }, { height: to.height + "px", top: to.top + "px", width: to.width + "px", left: to.left + "px" }], { duration: 480, easing: SPRING });
        f.animate([{ opacity: 0, transform: `translateX(${24 * d}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: SPRING });
      }
    };
    if (reduce()) go();
    else f.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-24 * d}px)` }], { duration: 150, easing: "ease-in" }).onfinish = go;
  }

  /* Bubble phase: the page's own handler (which may re-render the lesson) has already run. */
  document.addEventListener("click", (e) => {
    if (quiet || open || e.defaultPrevented) return;
    if (!(e.target instanceof Element) || e.target.closest(SKIP)) return;
    // a clicked lesson point may already be detached (re-rendered), so match it without its #s-steps parent
    const hit = e.target.isConnected ? e.target.closest(BLOCK) : e.target.closest(".step[data-i]"); if (!hit) return;
    if (document.body.classList.contains("inking") || String(getSelection()).trim()) return; // drawing, or selecting text
    const el = live(keyOf(hit));
    if (!el || el.classList.contains("hidden")) return;
    show(el);
  });

  /* Capture phase so the page's own keys (Space = next point, etc.) don't fire under the popup. */
  addEventListener("keydown", (e) => {
    if (!open || lbOpen() || document.querySelector("dialog[open]")) return;
    /* typing in a text box (the AI chat, search) is never a shortcut */
    if (e.target.closest && e.target.closest("input, select, textarea, [contenteditable]")) return;
    if (e.key === "Escape") hide();
    else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") step(1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") step(-1);
    else if (e.key === " " && !(e.target.closest && e.target.closest("button"))) step(1);
    else if ((e.key === "+" || e.key === "=") && !e.ctrlKey && !e.metaKey) zoomText(1);
    else if ((e.key === "-" || e.key === "_") && !e.ctrlKey && !e.metaKey) zoomText(-1);
    else if ((e.key === "l" || e.key === "L") && !e.ctrlKey && !e.metaKey && !e.altKey) toggleLayout();
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  addEventListener("resize", () => { if (open) place(size()); });
  addEventListener("ak:layout", () => { if (open) place(size()); });   /* the AI chat opened, closed or was resized */
  /* Picture-beside-text layout: the picture sticks exactly where it starts, so only the text moves when scrolling. */
  document.addEventListener("scroll", (e) => {
    const sc = e.target; if (!(sc instanceof Element) || !sc.matches(".zc-pop.zc-side .zc-scroll")) return;
    const f = sc.querySelector(".body.zc-hasfig > figure"); if (!f || f.dataset.pin === String(sc.clientWidth)) return;
    f.style.position = "static"; const y = f.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
    f.style.position = ""; f.style.top = Math.max(0, Math.round(y)) + "px"; f.dataset.pin = String(sc.clientWidth);
  }, true);
})();
