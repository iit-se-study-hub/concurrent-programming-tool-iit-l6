/* Image viewer: restyles the page's slide/picture viewer (#lb) into the same card as the text popup, and adds
   - an open animation that grows the picture out of the spot it was clicked in, and a close that shrinks it back
   - zoom anywhere: mouse wheel at the pointer, drag to move, pinch on touch, double-click/tap, − / + / Fit, keys + − 0
   - in-place zoom for pictures on the page and in the text popup: Ctrl/⌘ + wheel or a pinch (a plain scroll still scrolls)
   app.js keeps owning #lb (what it shows, Prev/Next, the slide-check note, Esc); this file only watches it.
   Same file on FM Rehearsal and CP Rehearsal. */
(function () {
  "use strict";
  const lb = document.getElementById("lb"), stage = document.getElementById("lb-imgwrap"), img = document.getElementById("lb-img");
  if (!lb || !stage || !img) return;
  const tr = (s) => (typeof I18N !== "undefined" && I18N.tr ? I18N.tr(s) : s);
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IOS = "cubic-bezier(.32,.72,0,1)";
  const SPRING = (() => {
    if (!CSS.supports("animation-timing-function", "linear(0, 1)")) return IOS;
    const pts = []; let x = 0, v = 0; const dt = 1 / 60;
    for (let i = 0; i < 60; i++) { v += (170 * (1 - x) - 22 * v) * dt; x += v * dt; pts.push(+x.toFixed(4)); }
    pts[pts.length - 1] = 1;
    return "linear(0, " + pts.join(", ") + ")";
  })();
  const DUR = 560;

  const css = document.createElement("style");
  css.textContent = `
  #lb.lightbox { background: transparent; padding: 16px; overflow: hidden; justify-content: center; align-items: center; gap: 0 }
  .lb-scrim { position: absolute; inset: 0; background: rgba(18,18,16,.42); -webkit-backdrop-filter: blur(10px) saturate(1.2); backdrop-filter: blur(10px) saturate(1.2) }
  .lb-card { position: relative; width: min(1180px, 100%); max-height: 100%; display: flex; flex-direction: column; background: var(--surface); color: var(--fg);
    border-radius: 22px; overflow: hidden; box-shadow: 0 30px 90px rgba(0,0,0,.4), 0 0 0 1px rgba(0,0,0,.06) }
  #lb .lb-bar { width: auto; flex-wrap: nowrap; gap: 8px; color: var(--fg); padding: 14px 14px 12px 22px; border-bottom: 1px solid var(--line) }
  #lb .lb-bar .lb-t b { font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
  #lb .lb-bar .lb-t span { color: var(--muted); opacity: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
  #lb .lb-bar .btn { background: var(--surface); color: var(--fg); border: 1px solid var(--line); border-radius: 999px; padding: 7px 14px; font: 600 13px var(--f-display); flex: none }
  #lb .lb-bar .btn:disabled { opacity: .35 }
  #lb .lb-bar .btn.iv-off, #lb-zoom { display: none !important }
  #lb .lb-bar > .rp-flag { background: var(--surface); color: var(--fg); border-color: var(--line); border-radius: 50%; flex: none }
  #lb #lb-close { width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%; background: var(--sunk); color: var(--muted); font-size: 0; flex: none;
    transition: transform .25s ${IOS}, background .2s }
  #lb #lb-close::before { content: "×"; font: 600 20px/34px var(--f-display) }
  #lb #lb-close:hover { background: var(--line); transform: scale(1.08) }
  #lb .lb-flag { width: auto; margin: 12px 16px 0; border-radius: 12px }
  #lb .lb-img { width: auto; margin: 12px 16px; border-radius: 12px; overflow: hidden; position: relative; flex: none; display: flex; align-items: center; justify-content: center;
    background: #FFFFFF; touch-action: none; cursor: zoom-in; -webkit-user-select: none; user-select: none }
  #lb .lb-img.zoomed { cursor: grab } #lb .lb-img.drag { cursor: grabbing }
  #lb .lb-img img { flex: none; width: auto; max-width: none; transform-origin: 0 0; pointer-events: none; -webkit-user-drag: none; user-select: none }
  .lb-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px 14px; border-top: 1px solid var(--line);
    font: 12px var(--f-mono); color: var(--muted) }
  .iv-size { display: inline-flex; align-items: center; background: var(--sunk); border-radius: 999px; padding: 2px; margin-left: auto }
  .iv-size button { border: 0; background: none; color: var(--fg); border-radius: 999px; padding: 6px 11px; min-width: 34px; font: 700 14px var(--f-display); cursor: pointer }
  .iv-size button:hover { background: var(--surface) }
  .iv-size .iv-fit { font: 600 12px var(--f-display); padding: 6px 12px }
  .iv-size output { min-width: 46px; text-align: center; font: 600 12px var(--f-mono); color: var(--muted) }
  .iv-ghost { position: fixed; z-index: 25; margin: 0; pointer-events: none; object-fit: fill; transform-origin: 0 0 }
  .iv-hide { visibility: hidden !important }
  /* pictures on the page and in the text popup: Ctrl/⌘ + wheel or a pinch zooms them where they are */
  button[data-img] { position: relative; touch-action: pan-y }
  button[data-img].iz-on { touch-action: none; cursor: grab }
  button[data-img] img { transform-origin: 0 0 }
  .iz-reset { position: absolute; right: 8px; top: 8px; z-index: 1; display: none; font: 600 11.5px var(--f-mono); background: rgba(30,30,28,.82); color: #F2F1EC;
    border-radius: 999px; padding: 4px 10px; cursor: pointer; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px) }
  button[data-img].iz-on .iz-reset { display: block }
  @media (max-width: 640px) {
    #lb.lightbox { padding: 0 }
    .lb-card { width: 100%; height: 100%; max-height: none; border-radius: 0 }
    #lb .lb-bar { padding: max(10px, env(safe-area-inset-top, 0px)) 10px 10px 14px; gap: 6px }
    #lb .lb-bar .btn { padding: 7px 10px }
    #lb .lb-img { margin: 0; border-radius: 0; flex: 1 1 auto; min-height: 0 }
    #lb .lb-flag { margin: 10px 10px 0 }
    .lb-foot { padding-bottom: max(12px, env(safe-area-inset-bottom, 0px)) } .iv-hint { display: none } }`;
  document.head.appendChild(css);

  /* ── Rebuild #lb as a card: scrim, then header / slide-check note / picture / footer ── */
  const scrim = document.createElement("div"); scrim.className = "lb-scrim";
  const card = document.createElement("div"); card.className = "lb-card";
  [...lb.childNodes].forEach((n) => card.appendChild(n));
  const foot = document.createElement("div"); foot.className = "lb-foot";
  foot.innerHTML = `<span class="iv-hint"></span><div class="iv-size"><button type="button" data-z="-1">−</button><output>100%</output><button type="button" data-z="1">+</button><button type="button" class="iv-fit" data-z="0"></button></div>`;
  foot.querySelector(".iv-hint").textContent = tr("Scroll or pinch to zoom · drag to move · double-click for 2.5×");
  foot.querySelector("[data-z='-1']").setAttribute("aria-label", tr("Zoom out"));
  foot.querySelector("[data-z='1']").setAttribute("aria-label", tr("Zoom in"));
  foot.querySelector(".iv-fit").textContent = tr("Fit");
  card.appendChild(foot); lb.append(scrim, card);
  const bar = card.querySelector(".lb-bar"), flag = document.getElementById("lb-flag"), out = foot.querySelector("output");
  const prev = document.getElementById("lb-prev"), next = document.getElementById("lb-next"), closeBtn = document.getElementById("lb-close");
  closeBtn.setAttribute("aria-label", tr("Close"));
  scrim.addEventListener("click", () => closeBtn.click());

  /* ── One zoom/pan engine for every picture ──
     x, y move the picture away from its unzoomed spot; s scales it from its top-left corner. */
  function Zoomer(box, pic, opt) {
    const needCtrl = !!opt.needCtrl, max = opt.max || 6, onChange = opt.onChange || (() => {});
    let s = 1, x = 0, y = 0, start = null, moved = false, lastTap = 0;
    const pts = new Map();
    function clamp() {
      const w = pic.offsetWidth, h = pic.offsetHeight, bw = box.clientWidth, bh = box.clientHeight, l = pic.offsetLeft, t = pic.offsetTop;
      x = w * s <= bw ? (bw - w * s) / 2 - l : Math.min(-l, Math.max(bw - l - w * s, x));
      y = h * s <= bh ? (bh - h * s) / 2 - t : Math.min(-t, Math.max(bh - t - h * s, y));
    }
    function paint(anim) {
      clamp();
      pic.style.transition = anim ? `transform .34s ${IOS}` : "none";
      pic.style.transform = s === 1 && Math.abs(x) < .5 && Math.abs(y) < .5 ? "" : `translate(${x}px, ${y}px) scale(${s})`;
      box.classList.toggle(opt.onClass || "zoomed", s > 1.001); onChange(s);
    }
    const origin = () => { const b = box.getBoundingClientRect(); return [b.left + box.clientLeft + pic.offsetLeft, b.top + box.clientTop + pic.offsetTop]; };
    function zoomAt(ns, cx, cy, anim) {   // the detail under (cx, cy) stays under it
      ns = Math.min(max, Math.max(1, ns)); const [ol, ot] = origin(), ox = cx - ol, oy = cy - ot;
      x = ox - (ox - x) * (ns / s); y = oy - (oy - y) * (ns / s); s = ns; paint(anim);
    }
    function pinch(ns, mx, my) {          // the detail under the fingers' first midpoint follows their midpoint
      ns = Math.min(max, Math.max(1, ns)); const [ol, ot] = origin();
      const px = (start.mx - ol - start.ox) / start.s, py = (start.my - ot - start.oy) / start.s;
      s = ns; x = mx - ol - px * s; y = my - ot - py * s; paint();
    }
    const centre = () => { const b = box.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    box.addEventListener("wheel", (e) => {
      if (needCtrl && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      zoomAt(s * Math.exp(-d * (e.ctrlKey && Math.abs(d) < 40 ? 0.012 : 0.0022)), e.clientX, e.clientY);   // trackpad pinches arrive as small ctrl+wheel steps
    }, { passive: false });
    box.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || (e.target.closest && e.target.closest(".iz-reset"))) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { moved = false; start = { x: e.clientX, y: e.clientY, ox: x, oy: y }; }
      else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        start = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, ox: x, oy: y }; moved = true;
      }
      if (s > 1.001 || pts.size === 2 || !needCtrl) try { box.setPointerCapture(e.pointerId); } catch (err) {}
    });
    box.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId) || !start) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2 && start.d) {
        const [a, b] = [...pts.values()];
        pinch(start.s * Math.hypot(a.x - b.x, a.y - b.y) / start.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      } else if (pts.size === 1 && start.d == null) {
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        if (s > 1.001 && moved) { x = start.ox + dx; y = start.oy + dy; paint(); box.classList.add("drag"); }
      }
    });
    function up(e) {
      if (!pts.delete(e.pointerId)) return;
      box.classList.remove("drag");
      if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p.x, y: p.y, ox: x, oy: y }; }
      else if (!pts.size) start = null;
      if (opt.dbl && e.type === "pointerup" && e.pointerType === "touch" && !moved) {   // double-tap
        const t = Date.now();
        if (t - lastTap < 300) { toggle(e.clientX, e.clientY); lastTap = 0; } else lastTap = t;
      }
    }
    box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    const toggle = (cx, cy) => s > 1.01 ? api.reset(true) : zoomAt(2.5, cx, cy, true);
    if (opt.dbl) box.addEventListener("dblclick", (e) => { e.preventDefault(); toggle(e.clientX, e.clientY); });
    const api = {
      get scale() { return s; }, get moved() { return moved; },
      reset(anim) { s = 1; x = 0; y = 0; paint(anim); },
      step(dir) { zoomAt(s * (dir > 0 ? 1.25 : 0.8), ...centre(), true); },
    };
    return api;
  }

  /* ── The viewer's picture ── */
  const zm = Zoomer(stage, img, { max: 8, dbl: true, onChange: (s) => { out.value = Math.round(s * 100) + "%"; } });
  foot.addEventListener("click", (e) => {
    const b = e.target.closest("[data-z]"); if (!b) return;
    const z = +b.dataset.z; z ? zm.step(z) : zm.reset(true);
  });

  /* Size the picture to fill the card without scrolling: as wide as the card allows, as tall as the screen allows. */
  function fit() {
    if (lb.hidden || !img.naturalWidth) return;
    const phone = innerWidth <= 640, nw = img.naturalWidth, nh = img.naturalHeight;
    const chrome = bar.offsetHeight + (flag.hidden ? 0 : flag.offsetHeight + (phone ? 10 : 12)) + foot.offsetHeight + (phone ? 0 : 24);
    const W = card.clientWidth - (phone ? 0 : 32), H = Math.max(140, innerHeight - (phone ? 0 : 32) - chrome);
    const k = Math.min(W / nw, H / nh);
    img.style.width = Math.round(nw * k) + "px"; img.style.height = Math.round(nh * k) + "px";
    zm.reset();
  }
  const ready = () => new Promise((res) => {
    if (img.complete && img.naturalWidth) return res();
    const done = () => { img.removeEventListener("load", done); img.removeEventListener("error", done); res(); };
    img.addEventListener("load", done); img.addEventListener("error", done); setTimeout(done, 600);
  });
  addEventListener("resize", () => { if (!lb.hidden) fit(); });
  new MutationObserver(() => { zm.reset(); ready().then(fit); }).observe(img, { attributes: true, attributeFilter: ["src"] });
  new MutationObserver(() => fit()).observe(flag, { attributes: true, attributeFilter: ["hidden"] });

  /* ── Where was it opened from? (the clicked picture or slide button) ── */
  let from = null, fromT = 0;
  addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("[data-img], [data-ref]");
    if (el && !lb.contains(el)) { from = el; fromT = Date.now(); }
  }, true);

  /* The picture's drawn area inside an <img> (object-fit: contain leaves bands around it). */
  function drawn(el) {
    const r = el.getBoundingClientRect(), nw = el.naturalWidth, nh = el.naturalHeight;
    if (!nw || !nh || getComputedStyle(el).objectFit !== "contain") return r;
    const k = Math.min(r.width / nw, r.height / nh), w = nw * k, h = nh * k;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }
  const onScreen = (r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const same = (a) => a && a.src && a.src === img.src;
  const finish = (anim, ms, cb) => { let done = false; const f = () => { if (!done) { done = true; cb(); } }; anim.onfinish = f; setTimeout(f, ms + 200); };
  function ghost(src, r) {
    const g = document.createElement("img"); g.className = "iv-ghost"; g.src = src; g.alt = "";
    Object.assign(g.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    document.body.appendChild(g); return g;
  }
  const flyFrom = (a, b) => `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;

  /* ── Open: the picture flies out of its spot while the card fades up around it ── */
  let srcEl = null, anims = [];
  const stopAnims = () => { anims.forEach((a) => a.cancel()); anims = []; document.querySelectorAll(".iv-ghost").forEach((g) => g.remove()); };
  async function opened() {
    stopAnims();
    const bothOff = prev.disabled && next.disabled;
    prev.classList.toggle("iv-off", bothOff); next.classList.toggle("iv-off", bothOff);
    srcEl = from && Date.now() - fromT < 1500 && from.isConnected ? from : null; from = null;
    const bg = srcEl && srcEl.matches("[data-img]") ? getComputedStyle(srcEl).backgroundColor : "";
    stage.style.background = bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "";
    card.style.opacity = "0"; scrim.style.opacity = "0";
    await ready(); fit();
    card.style.opacity = ""; scrim.style.opacity = "";
    if (reduce()) return;
    anims.push(scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" }));
    const pic = srcEl && (srcEl.tagName === "IMG" ? srcEl : srcEl.querySelector("img"));
    const sr = srcEl && srcEl.getBoundingClientRect();
    if (pic && same(pic) && onScreen(pic.getBoundingClientRect())) {
      const a = drawn(pic), b = img.getBoundingClientRect(), g = ghost(img.src, b);
      img.classList.add("iv-hide"); pic.classList.add("iv-hide");
      const fly = g.animate([{ transform: flyFrom(a, b), borderRadius: "8px" }, { transform: "none", borderRadius: "12px" }], { duration: DUR, easing: SPRING });
      anims.push(fly, card.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "ease-out" }));
      finish(fly, DUR, () => { g.remove(); img.classList.remove("iv-hide"); pic.classList.remove("iv-hide"); });
    } else if (sr && onScreen(sr)) {   // a text button (a slide link): the card grows out of it
      const c = card.getBoundingClientRect();
      card.style.transformOrigin = `${sr.left + sr.width / 2 - c.left}px ${sr.top + sr.height / 2 - c.top}px`;
      anims.push(card.animate([{ opacity: 0, transform: "scale(.25)" }, { opacity: 1, offset: .35 }, { opacity: 1, transform: "none" }], { duration: DUR, easing: SPRING }));
    } else {
      anims.push(card.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: SPRING }));
    }
  }

  /* ── Close: shrink back into the picture it came from (or any copy of it on screen), else fade ── */
  function closing() {
    return new Promise((res) => {
      stopAnims();
      if (reduce()) return res();
      lb.style.pointerEvents = "none";
      let pic = srcEl && srcEl.isConnected && (srcEl.tagName === "IMG" ? srcEl : srcEl.querySelector("img"));
      if (!same(pic) || !onScreen(pic.getBoundingClientRect())) pic = [...document.images].find((i) => !lb.contains(i) && !i.classList.contains("iv-ghost") && same(i) && onScreen(i.getBoundingClientRect()) && i.offsetParent);
      const fade = scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "ease-in", fill: "forwards" });
      anims.push(fade);
      if (pic && zm.scale < 1.01) {
        const a = img.getBoundingClientRect(), b = drawn(pic), g = ghost(img.src, b);
        pic.classList.add("iv-hide"); img.classList.add("iv-hide");
        Object.assign(g.style, { borderRadius: "8px" });
        anims.push(card.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.97)" }], { duration: 220, easing: "ease-in", fill: "forwards" }));
        const fly = g.animate([{ transform: flyFrom(a, b), borderRadius: "12px" }, { transform: "none", borderRadius: "8px" }], { duration: DUR * .85, easing: SPRING });
        anims.push(fly);
        finish(fly, DUR, () => { g.remove(); pic.classList.remove("iv-hide"); img.classList.remove("iv-hide"); res(); });
      } else {
        const out = card.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.94)" }], { duration: 260, easing: "ease-in", fill: "forwards" });
        anims.push(out); finish(out, 260, res);
      }
    });
  }

  /* app.js shows and hides #lb with its hidden attribute; follow it, and hold a close open until the animation ends. */
  let shown = !lb.hidden, isClosing = false, gen = 0;
  const obs = new MutationObserver(() => {
    const vis = !lb.hidden;
    if (vis && isClosing) { gen++; isClosing = false; lb.style.pointerEvents = ""; opened(); return; }   // reopened mid-close
    if (vis && !shown) { shown = true; opened(); }
    else if (!vis && shown) {
      lb.hidden = false; obs.takeRecords();          // keep it on screen while it animates away
      if (isClosing) return;
      isClosing = true;
      const g = gen;
      closing().then(() => {
        if (g !== gen) return;
        stopAnims(); isClosing = false; shown = false;
        lb.style.pointerEvents = ""; card.style.transformOrigin = "";
        lb.hidden = true; obs.takeRecords(); zm.reset();
      });
    }
  });
  obs.observe(lb, { attributes: true, attributeFilter: ["hidden"] });

  addEventListener("keydown", (e) => {
    if (lb.hidden || isClosing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, select, textarea, [contenteditable]")) return;
    const k = e.key;
    if (k === "+" || k === "=") zm.step(1); else if (k === "-" || k === "_") zm.step(-1); else if (k === "0") zm.reset(true); else return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  /* ── Pictures on the page (and in the text popup): zoom in place ── */
  const inline = new WeakMap();
  function setup(b) {
    if (inline.has(b) || lb.contains(b)) return;
    const pic = b.querySelector("img"); if (!pic) return;
    const r = document.createElement("span"); r.className = "iz-reset"; r.textContent = "1× · " + tr("reset"); b.appendChild(r);
    inline.set(b, Zoomer(b, pic, { needCtrl: true, max: 5, onClass: "iz-on" }));
  }
  document.addEventListener("pointerover", (e) => { const b = e.target.closest && e.target.closest("button[data-img]"); if (b) setup(b); }, true);
  addEventListener("click", (e) => {   // a zoomed or dragged picture does not open the viewer; the pill resets it
    const b = e.target.closest && e.target.closest("button[data-img]"), z = b && inline.get(b);
    if (!z) return;
    if (e.target.closest(".iz-reset")) { z.reset(true); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (z.moved || z.scale > 1.01) { e.stopImmediatePropagation(); e.preventDefault(); from = null; }
  }, true);
})();
