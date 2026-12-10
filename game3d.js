/* Game tab: walkable 3D scenes ("Walk it in 3D", one per week). game.js loads this file only when a scene opens,
   and this file loads Three.js (vendor/, MIT) only then too.
   window.CP_GAME3D.mount(host, { scene: "W2", tr, rm, onDone }) → Promise<{ stop }>.
   The engine (world, threads, walking, camera, labels, steps) is shared; each week is a small scene at the bottom.
   Every rule a scene acts out comes from that week's lesson key point (data-lessons*.js), never from the slides' slips.
   You act by walking into rings: no pop-up panels. Keys work while the scene has focus; touch screens get a joystick. */
(() => {
const THREE_URL = new URL("vendor/three.module.min.js", document.baseURI).href;
let threeP = null;
const SCENES = {};

window.CP_GAME3D = {
  has: (id) => !!SCENES[id],
  mount(host, o) {
    if (!threeP) threeP = import(THREE_URL);
    return threeP.then((THREE) => (window.CP_GAME3D.last = engine(THREE, host, o)));
  }
};

/* ════════════════════════════ Engine ════════════════════════════ */
function engine(THREE, host, o) {
  const tr = o.tr, RM = !!o.rm, SC = SCENES[o.scene];
  if (!SC) throw new Error("no 3D scene " + o.scene);
  const CODE = window.CP_CODEIFY || ((x) => x), stepNames = SC.steps(tr).map(CODE);
  host.innerHTML = `<div class="gw" tabindex="0" aria-label="${tr("3D street. Move with WASD or the arrow keys.")}">
    <div class="gw-top"><div class="gw-pill gw-steps">${stepNames.map((s, i) => `<i>${i + 1}</i><span>${s}</span>`).join("")}</div>
      <div class="gw-pill gw-stat"></div>
      <div class="gw-btns"><div class="gw-speed"><button type="button" class="gw-pp" aria-label="${tr("Pause")}" title="${tr("Pause")} (P)">⏸</button><label title="${tr("Game speed")}"><span class="sr">${tr("Game speed")}</span><input type="range" class="gw-spd" min="0.25" max="2" step="0.25" value="1"></label><b class="gw-spdv">1×</b><button type="button" class="gw-ap" aria-pressed="true" title="${tr("Pause by itself on each new message")}">💬⏸</button></div><button type="button" class="btn sm gw-restart">↺ ${tr("Restart")}</button><button type="button" class="btn sm gw-fs" aria-label="${tr("Full screen")}" title="${tr("Full screen")}">⛶</button></div></div>
    <div class="gw-code" hidden><button type="button" class="gw-code-h" aria-expanded="true">&lt;/&gt; ${tr("Your code")} <span>–</span></button><ol></ol></div>
    <div class="gw-log" hidden><div class="gw-log-h"><b>${tr("Messages so far")} <small class="gw-log-tip">⏪ ${tr("tap one to replay that moment")}</small></b><button type="button" class="btn sm gw-log-x" aria-label="${tr("Close")}">✕</button></div><ol></ol></div>
    <div class="gw-pill gw-msg"><div class="gw-msg-bar" title="${tr("Drag to move this box. Double-click to put it back.")}"><span class="gw-grip" aria-hidden="true">⠿</span><span class="gw-bar-sp"></span><button type="button" class="gw-logb" hidden title="${tr("All messages")}" aria-label="${tr("All messages")}">☰ <b>0</b></button><button type="button" class="gw-dockb" title="${tr("Move this box below the game")}" aria-label="${tr("Move this box below the game")}">⤓</button><button type="button" class="gw-min" aria-expanded="true" title="${tr("Make this box smaller")}" aria-label="${tr("Make this box smaller")}">–</button></div><div class="gw-msg-body" role="status" aria-live="polite"></div></div>
    <div class="gw-joy" aria-hidden="true"><i></i></div></div>`;
  const W = host.querySelector(".gw"), MSG = W.querySelector(".gw-msg"), q = (s) => W.querySelector(s) || MSG.querySelector(s);

  /* scene, lights, camera */
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  W.prepend(renderer.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0xcfe6f5); sc.fog = new THREE.Fog(0xcfe6f5, 28, 55);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x9fb7a0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(8, 16, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 }); sc.add(sun);
  const V = (x, z, y = 0) => new THREE.Vector3(x, y, z);
  const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...x });
  const add = (geo, m, x, y, z, shadow = true) => { const ob = new THREE.Mesh(geo, m); ob.position.set(x, y, z); ob.castShadow = shadow; ob.receiveShadow = true; sc.add(ob); return ob; };
  const box = (w, h, d, c, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat(c), x, y, z);
  const WALLS = [];   // [x, z, halfW, halfD]: where threads cannot walk
  const wall = (x, z, w, d, h, c) => { box(w, h, d, c, x, h / 2, z); WALLS.push([x, z, w / 2 + .45, d / 2 + .45]); };
  const house = (x, z, w, d, h, c, roof) => {
    box(w, h, d, c, x, h / 2, z);
    const r = add(new THREE.ConeGeometry(Math.max(w, d) * .75, 1.6, 4), mat(roof), x, h + .8, z); r.rotation.y = Math.PI / 4;
    WALLS.push([x, z, w / 2 + .45, d / 2 + .45]);
  };
  const tree = (x, z) => { add(new THREE.CylinderGeometry(.18, .25, 1.2), mat(0x8b5e3c), x, .6, z); add(new THREE.ConeGeometry(1.1, 2.4, 8), mat(0x3f9e6b), x, 2.3, z); WALLS.push([x, z, .7, .7]); };

  /* the shared town around every scene */
  add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), mat(0xa8d5a0), 0, 0, 0, false);
  add(new THREE.PlaneGeometry(8, 60).rotateX(-Math.PI / 2), mat(0xe9e2d4), 0, .01, 0, false);
  add(new THREE.PlaneGeometry(40, 7).rotateX(-Math.PI / 2), mat(0xe9e2d4), 0, .011, 3, false);
  house(-16, 9, 4, 4, 2.6, 0xe9f6e1, 0x3f9e6b); house(16, 10, 5, 4, 3, 0xfff1c9, 0xd69a2a); house(-18, -12, 4, 4, 3, 0xfde2c8, 0xe0715a); house(18, -12, 4, 4, 3.4, 0xd9e4fb, 0x5865c9);
  for (const [x, z] of [[-12, -15], [12, -16], [-14, 15], [14, 16], [-20, 2], [20, 3]]) tree(x, z);

  /* boards: canvas text for code-like values (count = 2, permits: 1) */
  const board = (x, y, z, w = 4.6, h = 2.3) => {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx }), x, y, z, false);
    add(new THREE.BoxGeometry(.2, y, .2), mat(0x3b3486), x - w / 2 + .3, y / 2, z - .15); add(new THREE.BoxGeometry(.2, y, .2), mat(0x3b3486), x + w / 2 - .3, y / 2, z - .15);
    return { draw(title, big, sub) {
      const g = cv.getContext("2d"), H = cv.height; g.fillStyle = "#1d2433"; g.fillRect(0, 0, 512, H); g.strokeStyle = "#6d5bd0"; g.lineWidth = 14; g.strokeRect(7, 7, 498, H - 14);
      g.textAlign = "center"; g.fillStyle = "#c7c2ff"; g.font = "600 34px Consolas, monospace"; g.fillText(title || "", 256, H * .25);
      const s = String(big ?? ""); g.fillStyle = "#fff"; g.font = `700 ${s.length > 12 ? 40 : s.length > 7 ? 56 : 96}px Consolas, monospace`; g.fillText(s, 256, H * .66);
      g.fillStyle = "#ffd27a"; g.font = "600 26px Consolas, monospace"; g.fillText(sub || "", 256, H * .9); tx.needsUpdate = true;
    } };
  };

  /* HTML labels anchored to 3D points (crisp, translatable) */
  const labels = [];
  const label = (text, x, y, z, cls = "", onTap) => {
    const el = document.createElement("div"); el.className = "gw-lbl " + cls; el.innerHTML = text; W.appendChild(el);
    if (onTap) { el.classList.add("tap"); el.setAttribute("role", "button"); el.tabIndex = -1; el.addEventListener("click", (e) => { e.stopPropagation(); onTap(); W.focus({ preventScroll: true }); }); }
    const L = { el, p: V(x, z, y), show: true, set(t) { el.innerHTML = t; } }; labels.push(L); return L;
  };

  /* rings on the ground that react when a thread walks in */
  const zones = [];
  const zone = (x, z, r = 1.2, color = 0x4f46e5) => {
    const ring = add(new THREE.RingGeometry(r - .12, r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8 }), x, .03, z, false);
    const disc = add(new THREE.CircleGeometry(r - .12, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .12, depthWrite: false }), x, .025, z, false);
    const Z = { p: V(x, z), r, ring, on: true, has: (p) => Z.on && Math.hypot(p.x - x, p.z - z) < r, color(c) { ring.material.color.set(c); disc.material.color.set(c); }, show(b) { Z.on = b; ring.visible = disc.visible = b; } };
    zones.push(Z); return Z;
  };

  /* threads: a capsule body with a head; tags above, progress bars below */
  const threads = [];
  let S = { step: 1, t: 0, gen: 0, won: false, blockedAt: -9 };
  const thread = (color, x, z, s = 1) => {
    const g = new THREE.Group(), hex = "#" + new THREE.Color(color).getHexString();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.42, .7, 6, 16), mat(color)); body.position.y = .8; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 16), mat(0xffe2c4)); head.position.y = 1.62; head.castShadow = true;
    const eyeM = mat(0x1d2433); for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeM); e.position.set(k * .12, 1.66, .3); g.add(e); }
    g.add(body, head); g.scale.setScalar(s); g.position.set(x, 0, z); sc.add(g);
    const tag = document.createElement("div"); tag.className = "gw-tag hide"; tag.style.color = hex; W.appendChild(tag);
    const bar = document.createElement("div"); bar.className = "gw-bar"; bar.innerHTML = `<i style="background:${hex}"></i>`; bar.style.display = "none"; W.appendChild(bar);
    const T = { g, body, s, walk: 0, goal: null, job: null, tagEl: tag, barEl: bar, until: 0, keep: false, frozen: false, fallen: false,
      at(x2, z2) { g.position.set(x2, 0, z2); T.goal = null; },
      name: "",
      tag(text, secs) { if (text == null) { T.keep = false; T.until = 0; return; } tag.innerHTML = (T.name ? `<small>${T.name}</small>` : "") + text; T.keep = secs == null; T.until = S.t + (secs || 0); },
      go(x2, z2, speed = 4, then) { T.goal = { to: V(x2, z2), speed, then }; },
      path(pts, speed = 4, then) { const [p, ...rest] = pts; if (!p) { if (then) then(); return; } T.go(p[0], p[1], speed, () => T.path(rest, speed, then)); },
      work(secs, lbl, then) { T.job = { T: secs, f: 0, label: lbl, then }; },
      show(b) { g.visible = b; },
      fall(b) { body.rotation.x = b ? Math.PI / 2.2 : 0; body.position.z = b ? .5 : 0; T.fallen = b; } };
    threads.push(T); return T;
  };
  const A = thread(0x4f46e5, 0, 8);   // you

  /* messages and the top bar */
  /* the message pill keeps the one before it on show (faded), and every message of the run stays in a log you can open,
     so nothing is lost when the scene moves on quickly */
  /* each sentence of a message on its own line: easier to read than one long run of text (code and tags left alone) */
  const LINES = (html) => String(html).split(/(<code[\s\S]*?<\/code>|<[^>]+>)/).map((p, i) => i % 2 ? p : p.replace(/([.!?…])\s+(?=\S|$)/g, "$1<br>")).join("").replace(/(<br>\s*)+$/, "");
  let onMsg = null;   // set by the auto-pause below
  let lastYou = -9;
  let SEGS = [], seg = { id: 0, step: 1, tape: [] }, segN = 0, RP = null, evq = [];   // replay: see "Replay" below
  const LOG = [], logEl = W.querySelector(".gw-log"), logList = logEl.querySelector("ol");
  const drawLog = () => {
    logList.innerHTML = LOG.map((e, i) => { const can = SEGS.some((g) => g.id === e.seg);
      return `<li class="${e.kind || ""}${can ? " can" : ""}"${can ? ` data-i="${i}" tabindex="0" role="button" title="${tr("Replay this moment")}"` : ""}>${e.step ? `<i>${e.step}</i>` : ""}<div>${e.h}${e.sub ? `<small>${e.sub}</small>` : ""}</div>${can ? `<span class="gw-rp" aria-hidden="true">⏪</span>` : ""}</li>`; }).join("");
    logList.scrollTop = logList.scrollHeight;
  };
  const toggleLog = () => { logEl.hidden = !logEl.hidden; if (!logEl.hidden) drawLog(); W.focus({ preventScroll: true }); };
  MSG.querySelector(".gw-logb").onclick = toggleLog;
  const say = (h, sub, kind, acts) => {
    h = LINES(CODE(h)); sub = LINES(CODE(sub || ""));
    const m = MSG, clean = sub.trim(), last = LOG[LOG.length - 1];
    if (last && last.h === h && last.seg === seg.id) Object.assign(last, { sub: clean, kind }); else { LOG.push({ h, sub: clean, kind, step: S.step, seg: seg.id, frame: seg.tape.length }); if (LOG.length > 60) LOG.shift(); }
    const prev = LOG.length > 1 ? LOG[LOG.length - 2] : null;
    m.classList.remove("good", "bad"); if (kind) m.classList.add(kind);
    m.querySelector(".gw-msg-body").innerHTML = (prev ? `<button type="button" class="gw-prev" title="${tr("All messages")}"><span>${tr("Before:")}</span><em>${CODE(prev.h.replace(/<br>/g, " ").replace(/<[^>]+>/g, ""))}</em></button>` : "") + `<div class="gw-now">${h}</div>` + (sub ? `<small>${sub}</small>` : "") + (acts ? `<div class="gw-acts">${acts}</div>` : "");
    if (!RM && !(RP && RP.mode === "ff")) { m.classList.remove("flash"); void m.offsetWidth; m.classList.add("flash"); }
    const pb = m.querySelector(".gw-prev"); if (pb) pb.onclick = toggleLog;
    const lb = m.querySelector(".gw-logb"); lb.hidden = LOG.length < 2; lb.querySelector("b").textContent = LOG.length;
    if (!logEl.hidden) drawLog();
    if (onMsg && !acts) onMsg();
  };
  /* the message box can be dragged anywhere in the scene (remembered), put back with a double-click, or shrunk */
  {
    const m = MSG, grip = m.querySelector(".gw-grip"), minB = m.querySelector(".gw-min"); let drag = null;
    const place = (fx, fy) => { m.classList.add("moved"); m.style.left = fx * 100 + "%"; m.style.top = fy * 100 + "%"; };
    const home = () => { m.classList.remove("moved"); m.style.left = m.style.top = ""; try { localStorage.removeItem("cp-g3d-msgpos"); } catch (e) {} };
    try { const v = JSON.parse(localStorage.getItem("cp-g3d-msgpos") || "null"); if (v) place(v[0], v[1]); } catch (e) {}
    const clampF = (x, y) => { const r = W.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight; return [Math.max(0, Math.min(r.width - mw, x)) / r.width, Math.max(0, Math.min(r.height - mh, y)) / r.height]; };
    m.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".gw-msg-bar") || e.target.closest("button") || e.button > 0 || m.classList.contains("docked")) return;
      const r = m.getBoundingClientRect(); drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top }; try { m.setPointerCapture(e.pointerId); } catch (x) {} m.classList.add("dragging"); e.preventDefault();
    });
    m.addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const r = W.getBoundingClientRect(); const [fx, fy] = clampF(e.clientX - r.left - drag.dx, e.clientY - r.top - drag.dy); place(fx, fy); drag.f = [fx, fy]; });
    const end = (e) => { if (!drag || e.pointerId !== drag.id) return; m.classList.remove("dragging"); if (drag.f) try { localStorage.setItem("cp-g3d-msgpos", JSON.stringify(drag.f)); } catch (x) {} drag = null; W.focus({ preventScroll: true }); };
    m.addEventListener("pointerup", end); m.addEventListener("pointercancel", end);
    m.querySelector(".gw-msg-bar").addEventListener("dblclick", home);
    minB.onclick = () => { const on = m.classList.toggle("min"); minB.textContent = on ? "+" : "–"; minB.setAttribute("aria-expanded", !on); const t = on ? tr("Show the whole box") : tr("Make this box smaller"); minB.title = t; minB.setAttribute("aria-label", t); W.focus({ preventScroll: true }); };
    /* dock: move the box (and its log) out of the scene, under the game window, so it covers nothing.
       In full screen it comes back inside, since nothing outside the scene shows there. */
    /* On a wide screen (tablet, PC) the dock is a column beside the game, and the box starts there; on a narrow one
       it sits under the game and the box starts inside. Each layout remembers your own choice. */
    const wrap = document.createElement("div"); wrap.className = "gw-wrap"; W.before(wrap); wrap.append(W);
    const dockEl = document.createElement("div"); dockEl.className = "gw-dock"; wrap.append(dockEl);
    const dockB = m.querySelector(".gw-dockb"); let side = false;
    const wideScreen = () => innerWidth >= 900 && innerWidth > innerHeight;   // tablet in landscape, PC
    const pref = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === "1"; } catch (e) { return d; } };
    let docked = pref("cp-g3d-msgdock", false), sideDocked = pref("cp-g3d-msgside", true);
    const applyDock = () => {
      side = wideScreen(); wrap.classList.toggle("side", side && sideDocked);
      const out = (side ? sideDocked : docked) && document.fullscreenElement !== W;
      if (out && m.parentNode !== dockEl) { dockEl.append(logEl, m); } else if (!out && m.parentNode !== W) { W.append(logEl, m); }
      m.classList.toggle("docked", out); dockB.textContent = out ? "⤒" : side ? "⇥" : "⤓";
      const t = out ? tr("Put this box back inside the game") : side ? tr("Move this box beside the game") : tr("Move this box below the game"); dockB.title = t; dockB.setAttribute("aria-label", t);
    };
    dockB.onclick = () => { if (side) { sideDocked = !sideDocked; try { localStorage.setItem("cp-g3d-msgside", sideDocked ? "1" : "0"); } catch (e) {} } else { docked = !docked; try { localStorage.setItem("cp-g3d-msgdock", docked ? "1" : "0"); } catch (e) {} } applyDock(); W.focus({ preventScroll: true }); };
    window.addEventListener("resize", () => { if (wideScreen() !== side) applyDock(); });
    document.addEventListener("fullscreenchange", applyDock); applyDock();
    window.addEventListener("resize", () => { if (m.classList.contains("moved")) { const r = W.getBoundingClientRect(), [fx, fy] = clampF(m.offsetLeft, m.offsetTop); place(fx, fy); } });
  }
  logEl.querySelector(".gw-log-x").onclick = () => { logEl.hidden = true; W.focus({ preventScroll: true }); };
  const pickLog = (e) => { const li = e.target.closest("li.can"); if (!li) return; if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); replayTo(+li.dataset.i); };
  logList.addEventListener("click", pickLog); logList.addEventListener("keydown", pickLog);
  const stat = (h) => { const s = q(".gw-stat"); s.innerHTML = h; s.hidden = !h; };
  const setSteps = () => (o.onStep && o.onStep(S.step), q(".gw-steps").querySelectorAll("i")).forEach((el, i) => { const n = i + 1, ok = n < S.step || S.won; el.className = ok ? "ok" : n === S.step ? "on" : ""; el.textContent = ok ? "✓" : n; });

  /* timers that die with a restart */
  let timers = [];
  const after = (secs, fn) => timers.push({ at: S.t + secs, fn, gen: S.gen });

  const ctx = { THREE, tr, RM, sc, V, mat, add, box, wall, house, tree, WALLS, board, label, zone, thread, A, say, stat, after, get S() { return S; } };
  ctx.stepDone = (kind, h, sub) => {
    if (S.step < stepNames.length) {
      say(h, sub, kind, `<button type="button" class="btn primary gw-next">${tr("Next step")} →</button>`);
      q(".gw-next").onclick = () => { endReplay(); reset(S.step + 1); W.focus({ preventScroll: true }); };
    } else {
      S.won = true; setSteps();
      say(h, sub, "good", `<button type="button" class="btn primary gw-again">↺ ${tr("Play again")}</button>`);
      q(".gw-again").onclick = () => { restart(); W.focus({ preventScroll: true }); };
      if (o.onDone && !RP) o.onDone();
    }
  };
  ctx.setStep = (n) => { S.step = n; setSteps(); };
  /* Replay. Every reset() starts a segment that records, frame by frame, the time step and your input (keys or joystick),
     plus the few clicks that change the game (tapping a label to walk there, "Change the code"). Everything else in a
     scene follows from those, so feeding a segment's frames back after the same reset() plays the same moments again.
     Tapping a message in the log replays its segment: a fast-forward to about 2 s before that message, then normal
     speed up to the next message, and then you have control again (a move key takes over at any time). */
  const handlers = {};
  ctx.on = (name, fn) => { handlers[name] = fn; };
  ctx.fire = (name, arg) => { if (RP) return; evq.push([name, arg]); if (handlers[name]) handlers[name](arg); };
  const doWalk = ([x, z]) => { if (A.frozen || A.job) return; A.go(x, z, 6); A.goal.tap = true; };
  ctx.on("walk", doWalk);
  ctx.walkTo = (x, z) => { if (PAUSED) setPause(false); ctx.fire("walk", [x, z]); };   // tapping a place to walk there goes on too
  ctx.bump = (msg, sub) => { if (S.t - S.blockedAt > 2.5) { S.blockedAt = S.t; const h = onMsg; onMsg = null; say(msg, sub, "bad"); onMsg = h; } };
  /* the readable code panel: build-it scenes pass their lines here as well as onto the board */
  { const cp = W.querySelector(".gw-code"), hb = cp.querySelector(".gw-code-h"); let shut = false; try { shut = localStorage.getItem("cp-g3d-codeshut") === "1"; } catch (e) {}
    const drawShut = () => { cp.classList.toggle("shut", shut); hb.setAttribute("aria-expanded", !shut); hb.querySelector("span").textContent = shut ? "+" : "–"; };
    hb.onclick = () => { shut = !shut; try { localStorage.setItem("cp-g3d-codeshut", shut ? "1" : "0"); } catch (e) {} drawShut(); W.focus({ preventScroll: true }); };
    drawShut();
    ctx.codePanel = (rows) => { cp.hidden = false; cp.querySelector("ol").innerHTML = rows.map((r) => `<li class="${r.kind || ""}"><i>${r.n}</i><code>${r.html}</code></li>`).join(""); };
  }

  const st = SC.build(ctx);   // the scene's own objects and state
  function reset(step) {
    seg = { id: ++segN, step, tape: [] }; SEGS.push(seg); if (SEGS.length > 12) SEGS.shift(); evq = [];
    S = { step, t: 0, gen: S.gen + 1, won: false, blockedAt: -9 }; timers = [];
    for (const T of threads) { T.goal = null; T.job = null; T.frozen = false; T.keep = false; T.until = 0; T.fall(false); T.show(true); }
    A.at(...(SC.start || [0, 8])); A.g.rotation.y = Math.PI;
    setSteps(); stat(""); SC.reset(ctx, st, step);
  }

  /* input: keys while the scene has focus, joystick on touch screens */
  const keys = new Set(), MOVE = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];
  W.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if (!MOVE.includes(k) || e.target.matches?.("input") || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); keys.add(k); });
  W.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  W.addEventListener("focusout", (e) => { if (!W.contains(e.relatedTarget)) keys.clear(); });
  renderer.domElement.addEventListener("pointerdown", () => W.focus({ preventScroll: true }));
  const joy = q(".gw-joy"), knob = joy.querySelector("i"), jv = { x: 0, y: 0 }; let jid = null;
  const joyMove = (e) => { const r = joy.getBoundingClientRect(), R = r.width / 2 - 10; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; } jv.x = dx / R; jv.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  joy.addEventListener("pointerdown", (e) => { if (PAUSED) setPause(false); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (x) {} joyMove(e); e.preventDefault(); });
  joy.addEventListener("pointermove", (e) => { if (e.pointerId === jid) joyMove(e); });
  const joyEnd = (e) => { if (e.pointerId !== jid) return; jid = null; jv.x = jv.y = 0; knob.style.transform = ""; };
  joy.addEventListener("pointerup", joyEnd); joy.addEventListener("pointercancel", joyEnd);
  function restart() { endReplay(); LOG.length = 0; SEGS = []; logEl.hidden = true; reset(1); }
  q(".gw-restart").onclick = () => { restart(); W.focus({ preventScroll: true }); };
  /* half speed: the threads, timers and progress bars slow down; your own walking keeps its pace */
  /* speed bar (¼× … 2×, remembered) and play/pause (button, or P / Space). Threads, timers and replays follow the speed;
     your own walking keeps its pace. Paused, nothing moves, you included. */
  let SPEED = 1, PAUSED = false;
  try { const v = parseFloat(localStorage.getItem("cp-g3d-speed")); SPEED = v >= .25 && v <= 2 ? v : localStorage.getItem("cp-g3d-slow") === "1" ? .5 : 1; } catch (e) {}
  const spd = q(".gw-spd"), spdV = q(".gw-spdv"), ppB = q(".gw-pp");
  const pauseEl = document.createElement("div"); pauseEl.className = "gw-pill gw-pausebar"; pauseEl.hidden = true; pauseEl.innerHTML = `⏸ ${tr("Paused")} <small>${tr("walk, or press P or ▶, to go on")}</small>`; W.appendChild(pauseEl);
  const drawSpeed = () => { spd.value = SPEED; spdV.textContent = (SPEED === .25 ? "¼" : SPEED === .75 ? "¾" : SPEED === .5 ? "½" : SPEED) + "×"; spd.setAttribute("aria-valuetext", SPEED + "×"); spdV.classList.toggle("off", SPEED !== 1); };
  spd.addEventListener("input", () => { SPEED = +spd.value; try { localStorage.setItem("cp-g3d-speed", SPEED); } catch (e) {} drawSpeed(); });
  spd.addEventListener("change", () => W.focus({ preventScroll: true }));
  spdV.onclick = () => { SPEED = 1; try { localStorage.setItem("cp-g3d-speed", 1); } catch (e) {} drawSpeed(); W.focus({ preventScroll: true }); };
  const setPause = (on) => { PAUSED = on; ppB.textContent = on ? "▶" : "⏸"; const t = on ? tr("Play") : tr("Pause"); ppB.setAttribute("aria-label", t); ppB.title = t + " (P)"; ppB.classList.toggle("on", on); pauseEl.hidden = !on; W.classList.toggle("paused", on); };
  ppB.onclick = () => { setPause(!PAUSED); W.focus({ preventScroll: true }); };
  /* auto-pause: a message that the scene itself brings up (not one your own step caused, not the step's opening line)
     pauses the game so you can read it. ▶, P, Space or a move key goes on. Remembered; on by default. */
  let AUTO = true; try { AUTO = localStorage.getItem("cp-g3d-autopause") !== "0"; } catch (e) {}
  const apB = q(".gw-ap"), drawAP = () => { apB.setAttribute("aria-pressed", AUTO); apB.classList.toggle("on", AUTO); const t = AUTO ? tr("Pausing on new messages: on") : tr("Pausing on new messages: off"); apB.title = t; apB.setAttribute("aria-label", t); };
  apB.onclick = () => { AUTO = !AUTO; try { localStorage.setItem("cp-g3d-autopause", AUTO ? "1" : "0"); } catch (e) {} drawAP(); W.focus({ preventScroll: true }); };
  drawAP();
  onMsg = () => { if (!AUTO || PAUSED || (RP && RP.mode === "ff") || S.t < .4 || S.t - lastYou < .6) return; setPause(true); };

  W.addEventListener("keydown", (e) => { if ((e.key === "p" || e.key === "P" || e.key === " ") && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("button, input, a, [role=button]")) { e.preventDefault(); setPause(!PAUSED); } });
  drawSpeed();
  const fsBtn = q(".gw-fs"); if (!W.requestFullscreen) fsBtn.hidden = true;
  fsBtn.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else W.requestFullscreen().catch(() => {}); W.focus({ preventScroll: true }); };

  /* movement */
  const collide = (p) => {
    p.x = Math.max(-24, Math.min(24, p.x)); p.z = Math.max(-20, Math.min(20, p.z));
    for (const [x, z, hw, hd] of WALLS) { const dx = p.x - x, dz = p.z - z; if (Math.abs(dx) < hw && Math.abs(dz) < hd) { if (hw - Math.abs(dx) < hd - Math.abs(dz)) p.x = x + Math.sign(dx || 1) * hw; else p.z = z + Math.sign(dz || 1) * hd; } }
  };
  const animate = (T, moving, dt) => { T.walk += moving ? dt * 10 : 0; if (T.fallen) return; T.body.position.y = .8 + (moving && !RM ? Math.abs(Math.sin(T.walk)) * .12 : 0); T.body.rotation.z = moving && !RM ? Math.sin(T.walk) * .06 : 0; };
  const face = (T, dx, dz, dt) => { if (Math.hypot(dx, dz) < 1e-3) return; let d = Math.atan2(dx, dz) - T.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); T.g.rotation.y += d * Math.min(1, dt * 12); };
  const tmp = new THREE.Vector3();
  const stepGoal = (T, dt) => {
    const G = T.goal, d = tmp.subVectors(G.to, T.g.position); d.y = 0; const L = d.length();
    if (L < .05) { T.goal = null; animate(T, false, dt); if (G.then) G.then(); return; }
    T.g.position.addScaledVector(d.normalize(), Math.min(L, G.speed * dt)); face(T, d.x, d.z, dt); animate(T, true, dt);
  };

  /* loop */
  const clock = new THREE.Clock(), camPos = V(0, 19, 9.5), v3 = new THREE.Vector3();
  let raf = 0, alive = true, w = 1, h = 1;
  const scr = (p, y) => { const v = v3.copy(p).setY(y).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; };
  /* one step of the world: rc = { r: real seconds, d: game seconds (half in slow mode), x, z: your input, ev: clicks } */
  function tick(rc, replaying) {
    if (replaying && rc.ev) for (const [n, a] of rc.ev) if (handlers[n]) handlers[n](a);
    seg.tape.push(rc);
    const rawDt = rc.r, dt = rc.d; S.t += dt;
    const gen = S.gen; for (const tm of timers.slice()) if (tm.gen === gen && S.t >= tm.at) { timers.splice(timers.indexOf(tm), 1); tm.fn(); }
    const ix = rc.x, iz = rc.z, im = Math.hypot(ix, iz);
    if (im > .05 || (A.goal && A.goal.tap) || rc.ev) lastYou = S.t;
    const pA = A.g.position;
    for (const T of threads) {
      if (T.job) { T.job.f += dt / T.job.T; const f = Math.min(1, T.job.f); if (T.job.label) { T.tagEl.innerHTML = (T.name ? `<small>${T.name}</small>` : "") + T.job.label(f); T.keep = true; } if (T.job.f >= 1) { const j = T.job; T.job = null; T.keep = false; T.until = S.t + 2.5; if (j.then) j.then(); } }
      if (T === A && A.goal && A.goal.tap && im > .05) A.goal = null;
      if (T.goal) stepGoal(T, T === A && T.goal.tap ? rawDt : dt);
      else if (T === A && !A.job && !A.frozen && im > .05) {
        const prev = pA.clone(); pA.x += ix * 5.2 * rawDt; pA.z += iz * 5.2 * rawDt; collide(pA);
        const why = SC.blocks && SC.blocks(ctx, st, pA, prev); if (why) { pA.copy(prev); ctx.bump(why[0], why[1]); }
        face(A, ix, iz, rawDt); animate(A, true, rawDt);
      } else animate(T, false, dt);
    }
    if (SC.update) SC.update(ctx, st, dt);
  }
  const moving = () => keys.size > 0 || Math.hypot(jv.x, jv.y) > .05;
  function frame() {
    if (!alive) return;
    const rawDt = Math.min(clock.getDelta(), .05);
    if (PAUSED && moving()) setPause(false);   // walking (keys or joystick) goes on
    if (RP && moving()) endReplay();   // a move key takes over
    if (PAUSED) {}
    else if (RP && RP.mode === "watch") {   // recorded frames, played back at the chosen speed
      RP.acc = (RP.acc || 0) + rawDt * SPEED;
      while (RP && RP.i < RP.end && RP.acc >= RP.tape[RP.i].r) { RP.acc -= RP.tape[RP.i].r; tick(RP.tape[RP.i++], true); }
      if (RP && RP.i >= RP.end) endReplay();
    }
    else if (!RP) {
      let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + jv.x;
      let iz = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0) + jv.y;
      const im = Math.hypot(ix, iz); if (im > 1) { ix /= im; iz /= im; }
      const rc = { r: rawDt, d: rawDt * SPEED, x: ix, z: iz }; if (evq.length) { rc.ev = evq; evq = []; }
      tick(rc, false);
    }
    const pA = A.g.position;
    for (const Z of zones) if (Z.on) Z.ring.material.opacity = RM ? .8 : .55 + Math.sin(S.t * 4) * .25;
    camPos.lerp(v3.set(pA.x * .9, 9.5, pA.z + 10.5), Math.min(1, rawDt * 4)); camera.position.copy(camPos); camera.lookAt(pA.x * .9, .8, pA.z - 2);
    renderer.render(sc, camera);
    /* tags and labels: work out where each goes, then keep them from covering each other. Boxes nearer the bottom of
       the screen (nearer the camera) keep their place; one that would land on another moves up just above it. */
    const boxes = [];
    for (const T of threads) {
      const vis = T.g.visible, [x, y, z] = scr(T.g.position, 2.35 * T.s);
      const active = T.keep || T.until > S.t;
      if (!active && T.name && T.tagEl.dataset.idle !== T.name) { T.tagEl.innerHTML = `<small>${T.name}</small>`; T.tagEl.dataset.idle = T.name; }
      else if (active) delete T.tagEl.dataset.idle;
      const show = vis && z <= 1 && (active || !!T.name); T.tagEl.classList.toggle("hide", !show);
      if (show) boxes.push({ el: T.tagEl, x, y }); else { T.tagEl.style.left = x + "px"; T.tagEl.style.top = y + "px"; }
      if (T.job && vis) { const [bx, by] = scr(T.g.position, -.1); T.barEl.style.display = ""; T.barEl.style.left = bx + "px"; T.barEl.style.top = by + "px"; T.barEl.firstChild.style.width = Math.min(100, T.job.f * 100) + "%"; } else T.barEl.style.display = "none";
    }
    for (const L of labels) {
      const [x, y, z] = scr(L.p, L.p.y), show = L.show && z <= 1 && x > -40 && x < w + 40; L.el.classList.toggle("hide", !show);
      if (show) boxes.push({ el: L.el, x, y }); else { L.el.style.left = x + "px"; L.el.style.top = y + "px"; }
    }
    for (const b of boxes) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }
    boxes.sort((a, b) => b.y - a.y);
    const placed = [];
    for (const b of boxes) {
      for (let n = 0; n < 8; n++) {   // anchor is bottom-centre: the box spans x ± w/2, y - h … y
        const hit = placed.find((p) => Math.abs(p.x - b.x) < (p.w + b.w) / 2 + 2 && b.y > p.y - p.h - 2 && b.y - b.h < p.y + 2);
        if (!hit) break;
        b.y = hit.y - hit.h - 3;
      }
      placed.push(b); b.el.style.left = b.x + "px"; b.el.style.top = b.y + "px";
    }
    raf = requestAnimationFrame(frame);
  }

  const size = () => { w = Math.max(1, W.clientWidth); h = Math.max(1, W.clientHeight); renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(W); size();
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && alive && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } else if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; } });
  /* replay a logged message (see "Replay" above) */
  const rpEl = document.createElement("div"); rpEl.className = "gw-pill gw-rpbar"; rpEl.hidden = true; W.appendChild(rpEl);
  const mc = new MessageChannel(), macro = () => new Promise((r) => { mc.port1.onmessage = () => r(); mc.port2.postMessage(0); });
  function endReplay() { if (!RP) return; RP = null; rpEl.hidden = true; W.classList.remove("replaying"); }
  async function replayTo(idx) {
    const e = LOG[idx], sg = e && SEGS.find((g) => g.id === e.seg); if (!sg) return;
    endReplay();
    const tape = sg.tape.slice(), nx = LOG.slice(idx + 1).find((x) => x.seg === e.seg && x.frame > e.frame);
    let from = Math.min(e.frame, tape.length), t = 0; while (from > 0 && t < 2) t += tape[--from].d;
    const end = Math.min(tape.length, Math.max(e.frame + 1, nx ? nx.frame : tape.length));
    SEGS = SEGS.slice(0, SEGS.indexOf(sg)); const cut = LOG.findIndex((x) => x.seg >= sg.id); if (cut >= 0) LOG.length = cut;
    logEl.hidden = true; reset(sg.step);
    const me = RP = { tape, i: 0, end, mode: "ff" };
    W.classList.add("replaying"); rpEl.hidden = false; rpEl.innerHTML = `⏩ ${tr("Going to that moment…")}`;
    while (RP === me && me.i < from) { tick(tape[me.i++], true); if (me.i % 4 === 0) await macro(); else await null; }   // let finished promises run between frames, as in live play
    if (RP !== me) return;
    me.mode = "watch"; rpEl.innerHTML = `⏪ ${tr("Replaying that moment")} <small>${tr("Press a move key to take over")}</small>`;
    if (me.i >= me.end) endReplay();
    W.focus({ preventScroll: true });
  }
  reset(Math.max(1, Math.min(stepNames.length, o.step || 1))); io.observe(W); raf = requestAnimationFrame(frame);   // after a reload: the step you were on
  W.focus({ preventScroll: true });

  return {
    stop() {
      alive = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect();
      if (document.fullscreenElement === W) document.exitFullscreen().catch(() => {});
      sc.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss();
    },
    _ctx: ctx, _st: st, _A: A, _reset: (n) => reset(n), _run: (secs) => { for (let i = 0; i < secs * 30; i++) tick({ r: 1 / 30, d: 1 / 30, x: 0, z: 0 }, false); }, _frame: () => { cancelAnimationFrame(raf); frame(); }   // for testing (works with the tab in the background)
  };
}

/* ════════════════════════════ Scenes ════════════════════════════
   Each: steps(tr) → step names; start [x, z]; build(ctx) → state; reset(ctx, st, step); update(ctx, st, dt);
   blocks(ctx, st, p, prev) → [message, sub] when the player may not step there. */

/* ── Week 1: start(), not run() ── lesson "create": run() on its own is an ordinary call on the current thread;
   only start() makes a new thread, and start() works once per Thread object. */
SCENES.W1 = {
  steps: (tr) => [tr("Call run()"), tr("Call start()")],
  start: [0, 7],
  build(c) {
    const { tr } = c;
    c.box(3, 1, 1.4, 0xc9a27a, -4, .5, -6.6); c.WALLS.push([-4, -6.6, 1.95, 1.15]);
    c.box(3, 1, 1.4, 0xc9a27a, 4, .5, -6.6); c.WALLS.push([4, -6.6, 1.95, 1.15]);
    const st = { board: c.board(0, 4.2, -9.5), runPad: c.zone(-4, 0, 1.2, 0x4f46e5), startPad: c.zone(4, 0, 1.2, 0x0f9d6b),
      deskMain: c.zone(-4, -4.6, 1.1, 0x6d5bd0), worker: c.thread(0x14b8a6, 4, 0) };
    c.label("t.run()", -4, 1.3, 0, "code"); c.label("t.start()", 4, 1.3, 0, "code");
    c.label(tr("main's desk"), -4, 1.6, -6.6); c.label(tr("new thread's desk"), 4, 1.6, -6.6);
    return st;
  },
  reset(c, st, step) {
    const { tr } = c;
    Object.assign(st, { aDone: false, wDone: false, spawned: false, busy: false, warned: false, mainBusy: false });
    st.worker.show(false); st.startPad.show(step === 2); st.runPad.show(step === 1); st.deskMain.show(false);
    st.board.draw("threads running", "main", step === 1 ? "t.run() = a normal call" : "t.start() = new thread");
    if (step === 1) c.say(tr("Walk onto <b>t.run()</b> to call it."), tr("Watch which thread does the job. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("Now walk onto <b>t.start()</b>."), tr("This time ask the JVM for a new thread."));
  },
  update(c, st) {
    const { tr, A } = c, p = A.g.position;
    const check = () => {
      if (st.aDone && st.wDone) { st.board.draw("threads running", "main", "Thread-0 finished"); c.stepDone("good", tr("Two threads worked <b>at the same time</b>: main and Thread-0."), tr("start() works once per Thread object: a second call throws IllegalThreadStateException.")); }
      else if (st.aDone) c.say(tr("main's work is done. Thread-0 is still running run()."), tr("They run side by side: neither waits for the other."));
    };
    if (c.S.step === 1 && !st.busy && st.runPad.has(p)) {
      st.busy = true; A.frozen = true; st.runPad.show(false);
      c.say(tr("<b>t.run()</b> is an ordinary method call: <b>main</b> does the job itself."), tr("No new thread: main can't do anything else until run() returns."));
      A.go(-4, -4.6, 5, () => A.work(3, (f) => `main: run() ${Math.round(f * 100)}%`, () => {
        A.frozen = false; A.go(-4, -2.5, 5);
        c.stepDone("bad", tr("Done, but only <b>one</b> thread ran it: main. No concurrency."), tr("Only start() asks the JVM for a new thread."));
      }));
    }
    if (c.S.step === 2 && st.startPad.has(p) && !A.goal) {
      if (!st.spawned) {
        st.spawned = true; const T = st.worker; T.at(4.2, -1.5); T.show(true); T.tag("Thread-0", 2);
        st.board.draw("threads running", "main, Thread-0", "start() → JVM calls run()");
        c.say(tr("<b>start()</b> made a new thread, Thread-0, which now runs run()."), tr("You (main) are free. Walk to main's desk and do main's own work at the same time."));
        T.go(4, -4.6, 3.5, () => T.work(6, (f) => `Thread-0: run() ${Math.round(f * 100)}%`, () => { st.wDone = true; check(); }));
        st.deskMain.show(true); A.go(4, 1.8, 5);
      } else if (!st.warned) {
        st.warned = true; A.tag("t.start() again → IllegalThreadStateException", 3.5);
        c.say(tr("A second <b>t.start()</b> on the same Thread throws <b>IllegalThreadStateException</b>."), tr("start() works once per Thread object. To run the job again, make a new Thread."), "bad");
        A.go(4, 1.8, 5);
      }
    }
    if (c.S.step === 2 && st.deskMain.has(p) && !st.mainBusy && !st.aDone) {
      st.mainBusy = true; A.work(3, (f) => `main: own work ${Math.round(f * 100)}%`, () => { st.aDone = true; st.mainBusy = false; check(); });
    }
  }
};

/* ── Week 2: the lost update ── lesson "race": count++ is read, add, write; synchronized lets one thread at a time in. */
SCENES.W2 = {
  steps: (tr) => [tr("Without a lock"), tr("With synchronized")],
  start: [0, 9],
  build(c) {
    const { THREE, mat, add } = c;
    c.box(4.4, 1.1, 1.4, 0x6d5bd0, 0, .55, -6); c.WALLS.push([0, -6, 2.6, 1.1]);
    const st = { board: c.board(0, 4.1, -6.4), ring: c.zone(0, -3.6, 1.3, 0x4f46e5), B: c.thread(0xf59e0b, 3.4, 4) };
    st.gate = add(new THREE.CylinderGeometry(1.3, 1.3, 2.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0464e, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), 0, 1.1, -3.6, false);
    add(new THREE.CylinderGeometry(.5, .6, 1, 20), mat(0xb9c0cf), -6, .5, 2);
    const gold = mat(0xf5b301, { metalness: .6, roughness: .3 }), key = new THREE.Group();
    key.add(new THREE.Mesh(new THREE.TorusGeometry(.22, .07, 10, 24), gold));
    const sh = new THREE.Mesh(new THREE.BoxGeometry(.09, .6, .09), gold); sh.position.y = -.48; key.add(sh);
    const bt = new THREE.Mesh(new THREE.BoxGeometry(.2, .08, .09), gold); bt.position.set(.12, -.7, 0); key.add(bt);
    c.sc.add(key); st.key = key; st.stand = c.zone(-6, 2, 1.2, 0xf5b301);
    return st;
  },
  reset(c, st, step) {
    const { tr } = c;
    Object.assign(st, { count: 0, keyAt: "stand", aDone: false, done: false });
    st.B.at(3.4, 4); st.B.g.rotation.y = -Math.PI / 2; st.ring.show(true); st.stand.show(step === 2); st.key.visible = step === 2;
    st.board.draw("shared int count", 0, step === 1 ? "count++ = read, add 1, write" : "synchronized: key holder only");
    this.hud(c, st);
    if (step === 1) c.say(tr("Walk into the ring in front of the counter to do <b>count++</b>."), tr("Thread B wants to do count++ too. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("Now with <b>synchronized</b>: pick up the 🔑 lock first, then do count++."), tr("Only the thread holding the key may stand in the ring. The other one waits."));
  },
  hud(c, st) { const { tr } = c; c.stat(`<span>count = <b>${st.count}</b></span>` + (c.S.step === 2 ? `<span>🔑 ${st.keyAt === "stand" ? tr("on the stand") : st.keyAt === "A" ? tr("Thread A (you)") : tr("Thread B")}</span>` : "")); },
  op(c, st, T, then) {
    const read = st.count;
    T.work(1.8, (f) => f < .5 ? `read count → ${read}` : f < 1 ? `add 1 → ${read + 1}` : `write count = ${read + 1}`, () => { st.count = read + 1; T.tag(`write count = ${st.count}`, 3); this.hud(c, st); then(); });
  },
  blocks(c, st, p) {
    if (c.S.step === 2 && !st.done && st.ring.has(p) && st.keyAt !== "A")
      return [st.keyAt === "B" ? c.tr("Thread B holds the lock. <b>Wait</b> until it gives the key back.") : c.tr("🔒 Locked. Pick up the <b>key</b> from the stand first."), c.tr("synchronized lets one thread at a time into the critical section.")];
  },
  update(c, st, dt) {
    const { tr, A } = c, B = st.B, p = A.g.position, step = c.S.step;
    if (step === 2 && !st.done && st.keyAt === "stand" && st.stand.has(p)) { st.keyAt = "A"; this.hud(c, st); c.say(tr("You hold the lock. Walk into the ring to do count++."), tr("Thread B now has to wait at the ring.")); }
    if (!A.job && !st.aDone && st.ring.has(p) && (step === 1 || st.keyAt === "A")) {
      if (step === 1) { c.say(tr("You read count = {0}…", st.count), tr("Look: Thread B walks in at the same moment.")); B.go(.9, -3.3, 6.5, () => this.op(c, st, B, () => this.finish(c, st))); }
      else { c.say(tr("Inside the lock: read, add, write."), tr("Thread B waits outside the ring.")); B.go(2.6, -2.4, 4); B.tag(tr("waiting for the lock…")); }
      this.op(c, st, A, () => {
        st.aDone = true; A.go(p.x, p.z + 1.6, 4);
        if (step === 2) { st.keyAt = "B"; this.hud(c, st); B.tag(null); c.say(tr("You wrote count = {0} and gave the key back.", st.count), tr("Thread B takes the lock and does its count++.")); B.go(.4, -3.4, 4, () => this.op(c, st, B, () => this.finish(c, st))); }
      });
    }
    const holder = st.keyAt === "A" ? A.g : st.keyAt === "B" ? B.g : null, kt = new c.THREE.Vector3();
    if (holder) kt.copy(holder.position).setY(2.7); else kt.set(-6, 1.9, 2);
    st.key.position.lerp(kt, Math.min(1, dt * 10)); if (!c.RM) st.key.rotation.y += dt * 2;
    st.gate.visible = step === 2 && st.keyAt !== "A" && !st.done;
    st.ring.color(step === 1 ? 0x4f46e5 : st.keyAt === "A" || st.done ? 0x0f9d6b : 0xe0464e);
    st.stand.show(step === 2 && st.keyAt === "stand" && !st.done);
  },
  finish(c, st) {
    const { tr } = c; st.done = true;
    if (c.S.step === 1) { st.board.draw("shared int count", st.count, "two count++ … but only 1!"); c.stepDone("bad", tr("<b>Lost update:</b> two threads each did count++, yet count = {0}.", st.count), tr("Both read 0 before either wrote.")); }
    else { st.keyAt = "stand"; this.hud(c, st); st.board.draw("shared int count", st.count, "no update lost"); c.stepDone("good", tr("<b>count = {0}</b>. With the lock, Thread B read 1, not 0.", st.count), tr("synchronized makes read, add and write one step that no other thread can cut into.")); }
  }
};

/* ── Week 3: the single-slot mailbox ── lesson "waitnotify": a full box makes the producer wait(); wait() releases the
   lock and sleeps until notified; always re-check in a while loop, because another thread may get there first. */
SCENES.W3 = {
  steps: (tr) => [tr("wait() when full"), tr("while, not if")],
  start: [0, 7],
  build(c) {
    const { tr } = c;
    c.box(1.4, 1.6, 1, 0xe0464e, 0, .8, -6.3); c.WALLS.push([0, -6.3, 1.2, 1]);
    c.box(3, .45, .9, 0x8b5e3c, -5, .45, -3.6); c.WALLS.push([-5, -3.6, 1.6, .3]);
    c.house(8, -5, 3, 3, 2.4, 0xfde2c8, 0xb4528a); c.house(-8, 4, 3, 3, 2.4, 0xdff3f6, 0x2d8a9a);
    const st = { board: c.board(0, 4.3, -8.4), ring: c.zone(0, -4, 1.2, 0x4f46e5), C: c.thread(0xf59e0b, 6.5, -3), R: c.thread(0x14b8a6, -6.5, 5) };
    c.label(tr("mailbox: one slot"), 0, 2.2, -6.3); c.label(tr("wait set: asleep, lock released"), -5, 1.3, -3.6); c.label(tr("consumer"), 8, 3.6, -5); st.lblR = c.label(tr("another producer"), -8, 3.6, 4);
    return st;
  },
  reset(c, st, step) {
    const { tr, A } = c;
    Object.assign(st, { full: true, aWait: false, rWait: false, consumerBusy: false, rivalUsed: false, warned: false });
    st.C.at(6.5, -3); st.R.at(-6.5, 5); st.R.show(step === 2); st.lblR.show = step === 2;
    if (step === 2) { st.R.at(-4.4, -2.6); st.rWait = true; st.R.tag("wait() … zzz"); }
    this.draw(st); A.tag("✉");
    if (step === 1) c.say(tr("Post your letter: walk into the ring at the mailbox."), tr("The mailbox has one slot, and it already holds a letter. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("Post another letter. The box is full again, and a second producer is asleep in the wait set."), tr("Watch what happens when both of you are woken."));
  },
  draw(st) { st.board.draw("mailbox slot", st.full ? "FULL" : "EMPTY", st.full ? "producers must wait()" : "consumers must wait()"); },
  notifyAll(c, st) {
    const { tr, A } = c;
    if (st.aWait) { st.aWait = false; A.frozen = true; A.tag(tr("notified: get the lock back, then check again"), 3); c.after(.7, () => { A.frozen = false; }); }
    if (st.rWait) {
      st.rWait = false; const R = st.R; R.tag(null);
      R.go(-.9, -4, 7, () => { if (!st.full) R.work(.6, () => "put(letter)", () => { st.full = true; st.rivalUsed = true; this.draw(st); R.tag("put ✉", 2); R.go(-6.5, 5, 4); }); });
    }
    c.say(tr("<b>notifyAll()</b>: the consumer emptied the box and woke the waiters."), tr("Go back to the ring: a woken thread must check the condition again."));
  },
  update(c, st) {
    const { tr, A } = c, p = A.g.position;
    if (st.full && !st.consumerBusy && st.aWait) {   // the consumer empties a full box while a producer waits
      st.consumerBusy = true; const C = st.C;
      c.after(1, () => C.go(1.2, -4.2, 4.5, () => C.work(.8, () => "take()", () => { st.full = false; this.draw(st); C.tag("take() · notifyAll()", 2.5); this.notifyAll(c, st); C.go(6.5, -3, 4, () => { st.consumerBusy = false; }); })));
    }
    if (!A.frozen && !A.job && !A.goal && st.ring.has(p) && !st.aWait) {
      if (st.full) {
        st.aWait = true; A.frozen = true;
        if (c.S.step === 2 && st.rivalUsed && !st.warned) { st.warned = true; c.say(tr("Full again! The other producer got the lock first and filled the box."), tr("With <b><code>if</code></b> you would now push a second letter into a full box. <b>while (full) wait();</b> sends you back to sleep."), "bad"); }
        else c.say(tr("The box is full, so you call <b>wait()</b>: you release the lock and sleep in the wait set."), tr("You can't post until someone empties the box and notifies you."));
        A.tag("wait() … zzz"); A.go(-5.6, -2.6, 5);
      } else {
        A.work(.7, () => "put(letter)", () => {
          st.full = true; this.draw(st); A.tag("put ✉ · notifyAll()", 3); A.go(0, -1.6, 4);
          if (c.S.step === 1) c.stepDone("good", tr("Posted. You waited while the box was full, then checked again before putting."), tr("The pattern: synchronized (box) { while (full) wait(); put; notifyAll(); }"));
          else c.stepDone("good", tr("Posted, safely: you checked again after every wake-up."), tr("Always while, never if: another thread may use up the space first, and a thread can even wake with no notify."));
        });
      }
    }
  }
};

/* ── Weeks 4–5: the car park ── lesson "semaphore": N permits = at most N threads inside; acquire() takes one or waits
   at 0; release() gives one back and wakes a waiter. A path that skips release() leaks the permit. */
SCENES.W4 = {
  steps: (tr) => [tr("acquire() at 0 permits"), tr("Leave with release()"), tr("Deadlock: opposite order"), tr("Fix: same lock order")],
  start: [0, 6],
  build(c) {
    const { tr, THREE } = c, fence = 0x9aa3b5;
    c.wall(-5.2, -5.8, .3, 6.6, .8, fence); c.wall(5.2, -5.8, .3, 6.6, .8, fence); c.wall(0, -9.2, 10.6, .3, .8, fence);
    c.wall(-3.2, -2.5, 4, .3, .8, fence); c.wall(3.2, -2.5, 4, .3, .8, fence);
    const st = { board: c.board(-8, 4, -4, 3.8, 1.9), acq: c.zone(0, -.6, 1.1, 0x4f46e5),
      bays: [-3, 0, 3].map((x) => c.zone(x, -7.6, .9, 0x9aa3b5)), rel: c.zone(3.4, -4.3, .9, 0x0f9d6b), leak: c.zone(-3.4, -4.3, .9, 0xe0464e),
      cars: [c.thread(0x22c55e, -3, -7.6), c.thread(0xef6f6c, 0, -7.6), c.thread(0x14b8a6, 3, -7.6)], Wt: c.thread(0xec4899, 1.6, 1) };
    // the barrier: a post at the left of the gap, and a striped arm hinged on it (it lifts from that end, like a real one)
    c.box(.28, 1.3, .28, 0x3b3486, -1.3, .65, -2.5);
    st.arm = new THREE.Group(); st.arm.position.set(-1.3, 1.1, -2.5); c.sc.add(st.arm);
    for (let i = 0; i < 4; i++) { const seg = new THREE.Mesh(new THREE.BoxGeometry(.62, .14, .14), c.mat(i % 2 ? 0xffffff : 0xe0464e)); seg.position.x = .36 + i * .62; seg.castShadow = true; st.arm.add(seg); }
    st.lAcq = c.label(tr("barrier: acquire()"), 0, 1.7, -2.2); st.lRel = c.label(tr("exit: release() in finally"), 3.4, 1.3, -4.3); st.lLeak = c.label(tr("exit: return early (no release)"), -3.4, 1.3, -4.3, "bad");
    /* steps 3-4, south of the car park: two locks, and Thread B */
    st.LX = [-1.9, 1.9];
    st.lockM = st.LX.map((x) => c.box(.9, 1.1, .5, 0x6d5bd0, x, .55, 1.6));
    st.lz = st.LX.map((x) => c.zone(x, 3, .9, 0x4f46e5));
    st.ll = st.LX.map((x) => c.label("", x, 1.9, 1.6, "code", () => c.walkTo(x, 3)));
    st.B = c.thread(0xf59e0b, 1.9, 3); st.B.name = "Thread B";
    st.lblCycle = c.label(tr("circular wait: deadlock"), 0, 2.6, 3.4, "bad");
    return st;
  },
  draw(st) { st.board.draw("new Semaphore(3)", "permits: " + st.permits, "acquire() · release()"); },
  ldraw(c, st) {
    const { tr } = c;
    st.ll.forEach((L, i) => L.set(tr("Lock {0}", i + 1) + " · " + (st.own[i] === "A" ? tr("you") : st.own[i] === "B" ? "B" : tr("free"))));
    st.board.draw("synchronized ×2", c.S.step === 3 ? tr("opposite order") : tr("same order"), c.S.step === 3 ? tr("you: 1 → 2 · B: 2 → 1") : tr("you: 1 → 2 · B: 1 → 2"));
  },
  inPark: (p) => p.x > -5 && p.x < 5 && p.z < -2.6 && p.z > -9,
  reset(c, st, step) {
    const { tr, A } = c;
    Object.assign(st, { permits: 0, aPermit: step === 2, aWait: false, leaked: false, freed: false, done: false });
    st.cars.forEach((t, i) => { t.at([-3, 0, 3][i], -7.6); t.g.rotation.y = Math.PI; });
    st.Wt.show(step === 2); st.Wt.at(1.4, -.4); st.Wt.g.rotation.y = Math.PI;
    st.rel.show(step === 2); st.leak.show(step === 2); st.lRel.show = st.lLeak.show = step === 2; st.arm.rotation.z = 0;
    const dl = step >= 3; st.acq.show(!dl); st.lAcq.show = !dl; st.lockM.forEach((m) => (m.visible = dl)); st.lz.forEach((z) => z.show(dl)); st.ll.forEach((L) => (L.show = dl));
    st.B.show(dl); st.lblCycle.show = false;
    if (dl) return this.lockReset(c, st, step);
    if (step === 2) { st.cars[1].show(false); A.at(0, -7.6); st.Wt.tag(tr("acquire(): waiting (0 permits)")); }
    this.draw(st);
    if (step === 1) c.say(tr("Three cars are inside and <b>permits = 0</b>. Walk to the barrier and call <b>acquire()</b>."), tr("A semaphore with 3 permits lets at most 3 threads in. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("You're parked with a permit, and another car waits at the barrier. Leave by one of the two exits."), tr("Which exit lets the waiting car in?"));
  },
  /* steps 3-4: two threads, two locks. Step 3: B takes them in the opposite order, so you deadlock.
     Step 4: both take Lock 1 first, so one simply waits for the other. (Lesson "liveness".) */
  lockReset(c, st, step) {
    const { tr, A } = c, B = st.B;
    Object.assign(st, { aPermit: true, has: [false, false], aWait: false, bWait: false, done: false });
    A.at(0, 7.5);
    if (step === 3) {
      st.own = [null, "B"]; B.at(1.9, 3); B.g.rotation.y = 0; B.tag(tr("holds Lock 2"));
      c.say(tr("Your code takes <b>Lock 1</b>, then <b>Lock 2</b>. Thread B takes them the other way round, and already holds Lock 2."), tr("Walk to Lock 1, then to Lock 2."));
    } else {
      st.own = ["B", null]; B.at(-1.9, 3); B.g.rotation.y = 0;
      B.work(2.5, (f) => tr("holds Lock 1, working") + ` ${Math.round(f * 100)}%`, () => B.go(1.9, 3, 2.5, () => {
        st.own[1] = "B"; this.ldraw(c, st);
        B.work(1.5, () => tr("has both locks"), () => {
          st.own = [null, null]; this.ldraw(c, st); B.tag(tr("done: released both locks"), 2.5);
          B.path([[1.9, 6], [8, 7.5]], 3, () => B.show(false));
          if (st.aWait) { st.aWait = false; this.take(c, st, 0); }
        });
      }));
      c.say(tr("Now both threads take <b>Lock 1</b> first, then <b>Lock 2</b>. Thread B already holds Lock 1."), tr("Walk to Lock 1, then to Lock 2."));
    }
    this.ldraw(c, st);
  },
  take(c, st, i) {
    const { tr, A } = c;
    st.has[i] = true; st.own[i] = "A"; A.frozen = false; this.ldraw(c, st);
    if (i === 0) {
      A.tag(tr("holds Lock 1"));
      if (c.S.step === 3) {
        c.say(tr("You hold Lock 1. Now walk to Lock 2."), tr("Watch Thread B."));
        const B = st.B; c.after(.8, () => { B.tag(tr("wants Lock 1")); B.go(-.9, 4.7, 2.5, () => { st.bWait = true; B.tag(tr("waits for Lock 1")); this.dead(c, st); }); });
      } else c.say(tr("You got Lock 1. Now walk to Lock 2."), "");
    } else if (!st.done) {
      st.done = true; A.tag(tr("holds both locks ✓"), 3);
      c.stepDone("good", tr("No deadlock: both threads take Lock 1 before Lock 2, so no circle can form."), tr("Lock ordering is the usual fix; tryLock(timeout) with back-off is another. Two related problems: in a livelock threads keep reacting to each other and get nowhere; in starvation one thread rarely gets its turn (fix: fair locks)."));
    }
  },
  dead(c, st) {
    const { tr } = c;
    if (st.done || !st.aWait || !st.bWait) return;
    st.done = true; st.lblCycle.show = true;
    c.after(1, () => c.stepDone("bad", tr("Deadlock: you hold Lock 1 and wait for Lock 2, while B holds Lock 2 and waits for Lock 1. Nobody will ever move."), tr("All four conditions hold: mutual exclusion, hold and wait, no preemption and circular wait. Break one, usually the circle.")));
  },
  lockUpdate(c, st) {
    const { tr, A } = c, p = A.g.position, step = c.S.step;
    if (st.done || A.job || A.frozen) return;
    if (!st.has[0] && st.lz[1].has(p)) { c.bump(tr("Your code takes <b>Lock 1</b> first."), step === 3 ? "synchronized (lock1) { synchronized (lock2) { … } }" : tr("Same order as Thread B: Lock 1, then Lock 2.")); return; }
    if (!st.has[0] && st.lz[0].has(p)) {
      if (st.own[0] === "B") { st.aWait = true; A.frozen = true; A.tag(tr("waits for Lock 1")); c.say(tr("Thread B holds Lock 1, so you wait."), tr("B will finish and release both locks.")); }
      else A.work(.6, () => "synchronized (lock1)", () => this.take(c, st, 0));
      return;
    }
    if (st.has[0] && !st.has[1] && st.lz[1].has(p)) {
      if (st.own[1] === "B") { st.aWait = true; A.frozen = true; A.tag(tr("waits for Lock 2")); c.say(tr("Thread B holds Lock 2, so you wait, still holding Lock 1."), ""); this.dead(c, st); }
      else A.work(.6, () => "synchronized (lock2)", () => this.take(c, st, 1));
    }
  },
  blocks(c, st, p, prev) { if (!this.inPark(prev) && this.inPark(p) && !st.aPermit) return [c.tr("No permit: call <b>acquire()</b> at the barrier first."), c.tr("permits = 0 means wait.")]; },
  update(c, st, dt) {
    const { tr, A } = c, p = A.g.position, step = c.S.step;
    if (step >= 3) return this.lockUpdate(c, st);
    const open = (st.aPermit && step === 1 && !st.done) || st.freed ? 1.4 : 0, r = st.arm.rotation;
    r.z += Math.max(-dt * 3, Math.min(dt * 3, open - r.z));
    if (step === 1 && !st.aWait && !st.aPermit && st.acq.has(p)) {
      st.aWait = true; A.frozen = true; A.tag(tr("acquire(): 0 permits, waiting"));
      c.say(tr("permits = 0, so <b>acquire()</b> puts you to sleep in the queue."), tr("No busy checking: you wait until someone calls release()."));
      const L = st.cars[1];
      c.after(2.2, () => { L.tag(tr("leaving"), 2); L.go(3.4, -4.3, 3.5, () => L.work(.6, () => "release()", () => {
        st.permits++; this.draw(st); L.tag("release() · permits +1", 2);
        c.after(.6, () => { st.permits--; this.draw(st); st.aWait = false; st.aPermit = true; A.frozen = false; A.tag(tr("acquire() ✓ got the permit"), 3);
          c.say(tr("release() gave the permit to the first waiter: you. <b>permits = 0</b> again."), tr("Drive in and park in the free bay.")); });
        L.path([[0, -3.2], [0, 3], [-8, 3]], 3.5, () => L.show(false));
      })); });
    }
    if (step === 1 && st.aPermit && !st.done && st.bays[1].has(p)) { st.done = true; c.stepDone("good", tr("Parked. 3 permits, 3 cars inside: never more."), tr("acquire() waited at 0 and went on as soon as a permit was released.")); }
    if (step === 2 && !st.done && !A.job && !A.frozen) {
      if (st.leak.has(p)) {
        st.aPermit = false; A.frozen = true;
        c.say(tr("You returned early, <b>without release()</b>: the permit is leaked."), tr("permits stays 0 for good, and the waiting car waits forever. Try the other exit."), "bad");
        st.Wt.tag(tr("still waiting… forever"));
        c.after(2.6, () => { A.frozen = false; A.at(0, -7.6); st.aPermit = true; st.Wt.tag(tr("acquire(): waiting (0 permits)")); });
      } else if (st.rel.has(p)) {
        st.done = true; A.work(.6, () => "release()", () => {
          st.permits++; this.draw(st); A.tag("release() · permits +1", 2.5); st.freed = true; const Wt = st.Wt;
          c.after(.6, () => { st.permits--; this.draw(st); Wt.tag(tr("acquire() ✓"), 2.5);
            Wt.path([[0, -3.5], [0, -7.6]], 3.5, () => c.stepDone("good", tr("release() woke the waiting car, and it drove in."), tr("Put release() in finally so every path out gives the permit back, even an exception."))); });
        });
      }
    }
  }
};

/* ── Week 6: the thread pool ── lesson "tpe": new task → fewer than core threads: new thread; otherwise the queue;
   queue full: extra threads up to max; all full: the rejection policy. This pool: core 2, queue 2, max 3. */
SCENES.W6 = {
  steps: (tr) => [tr("Core, then queue"), tr("Max, then reject")],
  start: [0, 5],
  build(c) {
    const { tr } = c;
    c.box(3, .9, 1.2, 0xc9a27a, -6, .45, -6.8); c.WALLS.push([-6, -6.8, 1.95, 1.05]);
    c.box(2.6, 2, .8, 0x8b9bb4, -2, 1, -7); c.WALLS.push([-2, -7, 1.75, .85]);
    c.box(1.6, .9, 1.2, 0xc9a27a, 2, .45, -6.8); c.WALLS.push([2, -6.8, 1.25, 1.05]);
    c.box(1.4, 1.2, 1.4, 0xe0464e, 6, .6, -6.8); c.WALLS.push([6, -6.8, 1.15, 1.15]);
    const st = { board: c.board(0, 4.4, -10), Z: { core: c.zone(-6, -4.2, 1.2), queue: c.zone(-2, -4.2, 1.2), extra: c.zone(2, -4.2, 1.2), reject: c.zone(6, -4.2, 1.2, 0xe0464e) },
      workers: [c.thread(0x14b8a6, -7, -5.3), c.thread(0x22c55e, -5, -5.3), c.thread(0xf59e0b, 2, -5.3)], boxes: [] };
    for (let i = 0; i < 2; i++) st.boxes.push(c.box(.7, .5, .5, 0xf5b301, -2.5 + i, 2.25, -6.6));
    c.label(tr("new core thread"), -6, 1.6, -6.8); c.label(tr("queue (2 slots)"), -2, 2.6, -7); c.label(tr("extra thread (up to max)"), 2, 1.6, -6.8); c.label(tr("reject"), 6, 1.9, -6.8, "bad");
    return st;
  },
  want: (k) => k <= 2 ? "core" : k <= 4 ? "queue" : k === 5 ? "extra" : "reject",
  draw(c, st) {
    st.board.draw("core 2 · queue 2 · max 3", `threads ${st.threads} · queue ${st.queued}`, "task " + Math.min(st.k, 6) + " of 6");
    st.workers.forEach((w, i) => { w.show(i < st.threads); if (i < st.threads) w.tag(c.tr("pool-1-thread-{0}: busy", i + 1), 9999); });
    st.boxes.forEach((b, i) => b.visible = i < st.queued);
  },
  reset(c, st, step) {
    const { tr, A } = c;
    Object.assign(st, step === 1 ? { k: 1, threads: 0, queued: 0 } : { k: 5, threads: 2, queued: 2 }, { armed: true });
    st.workers.forEach((w, i) => { w.at([-7, -5, 2][i], -5.3); w.g.rotation.y = 0; });
    this.draw(c, st); A.tag(tr("task {0}", st.k));
    c.say(step === 1 ? tr("You're the executor. Carry each new task into the right ring.") : tr("Both core threads are busy and the queue is full. Keep going."), tr("Rule: fewer than core threads → new thread. Otherwise → queue. Queue full → extra thread up to max. All full → reject."));
  },
  update(c, st) {
    const { tr, A } = c, p = A.g.position;
    const inZ = Object.keys(st.Z).find((k) => st.Z[k].has(p));
    if (!inZ) { st.armed = true; return; }
    if (!st.armed || A.goal || st.k > 6 || (c.S.step === 1 && st.k > 4)) return;
    st.armed = false;
    const want = this.want(st.k);
    if (inZ !== want) {
      c.say(tr("Not there. Right now: {0} busy threads (core 2, max 3) and {1} of 2 queue slots used.", st.threads, st.queued), tr("Fewer than core → new thread. Otherwise → queue. Queue full → extra thread up to max. All full → reject."), "bad");
      A.go(p.x, -1.2, 5); return;
    }
    const k = st.k;
    if (want === "core" || want === "extra") st.threads++;
    if (want === "queue") st.queued++;
    st.k++; this.draw(c, st);
    const why = { core: tr("Fewer than 2 core threads, so the pool made a new one."), queue: tr("The core threads are busy, so the task waits in the queue."), extra: tr("The queue is full, so the pool adds an extra thread (3, the max)."), reject: tr("Threads at max and the queue full: the rejection policy. The default throws RejectedExecutionException.") }[want];
    A.tag(want === "reject" ? "RejectedExecutionException" : tr("task {0}", st.k), want === "reject" ? 4 : undefined);
    A.go(p.x, -1.2, 5);
    if (k === 4) c.stepDone("good", tr("Tasks 1–4 placed: two new core threads, then the queue."), why);
    else if (k === 6) c.stepDone("good", tr("All six placed: core, core, queue, queue, extra thread, reject."), why);
    else c.say(tr("Task {0}: right.", k), why);
  }
};

/* ── Week 8: virtual threads ── lesson "virtual": a virtual thread blocked on I/O unmounts from its carrier, so a few
   OS threads serve many tasks; inside synchronized it can't unmount (pinning): prefer ReentrantLock there. */
SCENES.W8 = {
  steps: (tr) => [tr("Unmount on I/O"), tr("Pinning")],
  start: [0, 7],
  build(c) {
    const { tr, THREE } = c;
    c.house(0, -10, 6, 3, 3, 0xd9e4fb, 0x5865c9);
    const pad = (x) => c.add(new THREE.CylinderGeometry(1.2, 1.3, .2, 32), c.mat(0x9aa3b5), x, .1, -1, false);
    const st = { pads: [pad(-3), pad(3)], car: c.zone(-3, -1, 1.1, 0x4f46e5),
      io: c.zone(0, -6.8, 1.2, 0x0f9d6b), sync: c.zone(5.5, -6.8, 1.1, 0xe0464e), lock: c.zone(-5.5, -6.8, 1.1, 0x0f9d6b),
      vt: [0, 1, 2, 3].map((i) => c.thread([0xf59e0b, 0x14b8a6, 0xec4899, 0x22c55e][i], 6 + i, 4, .72)) };
    c.label(tr("carrier 1 (OS thread)"), -3, 1.2, -1); c.label(tr("carrier 2 (OS thread)"), 3, 1.2, -1); c.label(tr("database"), 0, 4, -10);
    st.lblIo = c.label(tr("database call (I/O)"), 0, 1.3, -6.8); st.lblSync = c.label(tr("I/O inside synchronized"), 5.5, 1.3, -6.8, "bad"); st.lblLock = c.label(tr("I/O inside ReentrantLock"), -5.5, 1.3, -6.8);
    c.label(tr("virtual threads waiting for a carrier"), 7.6, 1.9, 4);
    return st;
  },
  reset(c, st, step) {
    const { tr, A } = c;
    Object.assign(st, { mounted: false, triedSync: false, busy: false, done: false });
    st.vt.forEach((t, i) => { t.at(6 + i * 1.1, 4); t.g.rotation.y = -Math.PI / 2; });
    st.vt[0].at(3, -1); st.vt[0].tag(tr("running on carrier 2")); st.queue = st.vt.slice(1);
    st.io.show(step === 1); st.sync.show(step === 2); st.lock.show(step === 2); st.lblIo.show = step === 1; st.lblSync.show = st.lblLock.show = step === 2;
    st.car.show(step === 1); st.pads[0].material.color.set(0x9aa3b5);
    if (step === 2) { A.at(-3, -1); st.mounted = true; A.tag(tr("running on carrier 1")); }
    if (step === 1) c.say(tr("You're a virtual thread. Step onto the free carrier to run."), tr("A carrier is an ordinary OS thread that runs virtual threads. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("You're on carrier 1 again. First make the database call <b>inside synchronized</b>: the red ring."), tr("Then try the same call inside a ReentrantLock."));
  },
  mountNext(c, st) { const n = st.queue.shift(); if (!n) return; n.tag(null); n.path([[-1.6, 1.4], [-3, -1]], 4.5, () => n.tag(c.tr("mounted on carrier 1"), 9999)); },
  blocks(c, st, p) { if (c.S.step === 2 && st.lock.has(p) && !st.triedSync) return [c.tr("First make the call inside synchronized (the red ring) to see pinning."), ""]; },
  update(c, st) {
    const { tr, A } = c, p = A.g.position, step = c.S.step;
    if (step === 1 && !st.mounted && st.car.has(p)) { st.mounted = true; st.car.show(false); A.tag(tr("running on carrier 1")); c.say(tr("Mounted: carrier 1 runs your code."), tr("Your code now calls the database. Walk to the green ring.")); }
    if (st.busy || A.job || st.done) return;
    if (step === 1 && st.mounted && st.io.has(p)) {
      st.busy = true; A.frozen = true;
      c.say(tr("Blocked on I/O, so you <b>unmount</b>: carrier 1 is free for another virtual thread."), tr("You wait without holding any OS thread."));
      this.mountNext(c, st);
      A.work(3.5, () => tr("waiting for the database…"), () => { st.done = true; A.frozen = false; A.tag(tr("reply! mount on any free carrier"), 3); c.stepDone("good", tr("While you waited, carrier 1 ran someone else."), tr("That's how a few OS threads serve huge numbers of waiting tasks: scale, not speed.")); });
    }
    if (step === 2 && st.sync.has(p)) {
      st.busy = true; A.frozen = true; st.triedSync = true; st.pads[0].material.color.set(0xe0464e);
      c.say(tr("<b>Pinned!</b> Inside synchronized you can't unmount, so you hold carrier 1 while you wait."), tr("The waiting virtual threads can't use carrier 1 at all."), "bad");
      const n = st.queue[0]; n.path([[-1.6, 1.4]], 4.5, () => n.tag(tr("carrier 1 pinned: waiting"), 9999));
      A.work(3, () => tr("waiting for the database… (carrier 1 held)"), () => { A.frozen = false; st.busy = false; st.pads[0].material.color.set(0x9aa3b5); A.go(0, -3.5, 5); A.tag(tr("still running on carrier 1"), 3); c.say(tr("Now make the same call inside a <b>ReentrantLock</b>: the green ring."), tr("A blocked virtual thread can unmount there.")); });
    }
    if (step === 2 && st.triedSync && st.lock.has(p)) {
      st.busy = true; A.frozen = true;
      c.say(tr("With ReentrantLock you unmount while you wait."), tr("Carrier 1 goes straight back to work."));
      this.mountNext(c, st);
      A.work(3, () => tr("waiting for the database…"), () => { st.done = true; A.frozen = false; c.stepDone("good", tr("No pinning: the carrier was free the whole time."), tr("Prefer ReentrantLock around long blocking work in virtual threads, and don't pool them: make one per task.")); });
    }
  }
};

/* ── Week 9: CountDownLatch ── lesson "latch": workers countDown(), the waiter's await() returns at zero;
   a worker can count down and keep running; put countDown() in finally or an exception leaves the count stuck. */
SCENES.W9 = {
  steps: (tr) => [tr("Count down to 0"), tr("countDown() in finally"), tr("CyclicBarrier: two rounds"), tr("Phaser: one party leaves"), tr("Exchanger: swap")],
  start: [0, 9],
  build(c) {
    const { tr, THREE } = c;
    const bus = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.2, 2.4), c.mat(0xf5b301)); body.position.y = 1.5; body.castShadow = true; bus.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(5, .7, 2.45), c.mat(0x9fd3f5)); win.position.y = 1.9; bus.add(win);
    for (const [x, z] of [[-1.8, 1.2], [1.8, 1.2], [-1.8, -1.2], [1.8, -1.2]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .3, 16).rotateX(Math.PI / 2), c.mat(0x333333)); wh.position.set(x, .45, z); bus.add(wh); }
    bus.position.set(0, 0, -7); c.sc.add(bus); c.WALLS.push([0, -7, 3.2, 1.6]);
    const st = { bus, board: c.board(-7, 3.8, -7, 3.8, 1.9), door: c.zone(1.4, -4.8, 1.1, 0x4f46e5), fix: c.zone(5, -1, 1.1, 0x0f9d6b),
      teacher: c.thread(0xef6f6c, -2.6, -4.6), S1: c.thread(0x14b8a6, -9, 3), S2: c.thread(0xf59e0b, 9, 2) };
    st.lblDoor = c.label(tr("bus door: countDown()"), 1.4, 1.2, -4.8); st.lblFix = c.label(tr("add finally { countDown(); }"), 5, 1.4, -1);
    /* steps 3-5: one meeting ring in front of the bus */
    st.ring = c.zone(0, 1.4, 1.1, 0x4f46e5); st.lblRing = c.label("", 0, 1.3, 1.4, "", () => c.walkTo(0, 1.4));
    st.full = c.box(.6, .5, .5, 0xf97316, 0, .9, 8); st.empty = c.box(.6, .5, .5, 0xd5d9e2, 0, .9, 8);
    return st;
  },
  draw(st) { st.board.draw("new CountDownLatch(3)", "count: " + st.count, st.count ? "teacher: await()" : "await() returns"); },
  reset(c, st, step) {
    const { tr } = c, big = step >= 3;
    st.teacher.show(!big); st.door.show(!big); st.lblDoor.show = !big; st.ring.show(big); st.lblRing.show = big;
    st.full.visible = st.empty.visible = false; st.S1.name = st.S2.name = "";
    if (big) return this.meetReset(c, st, step);
    Object.assign(st, { count: 3, aDown: false, gone: false, fallen: false, fixed: false });
    st.bus.position.set(0, 0, -7); st.teacher.at(-2.6, -4.6); st.teacher.g.rotation.y = 0; st.teacher.tag("await()");
    st.S1.at(-9, 3); st.S2.at(9, 2); st.fix.show(false); st.lblFix.show = false; this.draw(st);
    st.S1.go(1, -4.6, 2.3, () => this.down(c, st, st.S1));
    if (step === 1) st.S2.go(1.8, -4.6, 2.1, () => this.down(c, st, st.S2));
    else st.S2.go(5, -1, 2.1, () => { st.fallen = true; st.S2.fall(true); st.S2.tag(tr("exception thrown!")); st.fix.show(true); st.lblFix.show = true; this.stuck(c, st); });
    c.say(step === 1 ? tr("The bus leaves when the latch reaches 0. Walk to the bus door to <b>countDown()</b>.") : tr("Same trip. Walk to the bus door and count down again."), tr("The teacher is blocked in await() until the count is 0. Move with WASD or the arrow keys, or the joystick on a phone."));
  },
  down(c, st, T) {
    st.count--; this.draw(st); T.tag("countDown() → " + st.count, 2.5);
    if (T !== c.A) c.after(.6, () => T.show(false));
    if (st.count === 0) this.leave(c, st); else this.stuck(c, st);
  },
  stuck(c, st) {
    const { tr } = c;
    if (c.S.step === 2 && st.fallen && !st.fixed && st.count === 1 && st.aDown)
      c.say(tr("Stuck at <b>1</b>: the fallen student threw before countDown(), so the teacher waits forever."), tr("Walk to the fallen student and put countDown() in a finally block."), "bad");
  },
  leave(c, st) {
    const { tr } = c; st.teacher.tag(tr("await() returned!"), 3); st.gone = true;
    c.after(1.2, () => st.teacher.show(false));
    c.after(1.6, () => c.stepDone("good", c.S.step === 1 ? tr("Count 0: await() returned and the bus left.") : tr("finally ran even after the exception, so the count reached 0."),
      c.S.step === 1 ? tr("You counted down and kept walking: a latch waits for an event, not for a thread to end. It's one-shot: no reset().") : tr("Always countDown() in finally: otherwise one exception leaves await() waiting forever.")));
  },
  /* steps 3-4: a meeting point that everyone must reach before anyone goes on, used for two rounds.
     Step 3 is a CyclicBarrier (3 parties, resets itself after each trip); step 4 a Phaser, where worker C
     leaves in phase 1 with arriveAndDeregister(). Step 5: an Exchanger, two threads swap lists. */
  HOME: [[-3, -1.4], [3, -1.4]], SPOT: [[-1.7, 2.3], [1.7, 2.3]],
  bdraw(c, st) {
    const { tr } = c, step = c.S.step, n = st.arr.size;
    if (step === 3) st.board.draw("new CyclicBarrier(3, action)", tr("round {0}", st.round + 1) + " · " + n + "/3", "await()");
    else if (step === 4) st.board.draw("new Phaser(3)", tr("phase {0}", st.round) + " · " + n + "/" + st.reg, tr("registered: {0}", st.reg));
    else st.board.draw("Exchanger<List>", st.swapped ? tr("swapped") : tr("you: full · consumer: empty"), "exchange(list)");
  },
  meetReset(c, st, step) {
    const { tr, A } = c, [S1, S2] = [st.S1, st.S2];
    Object.assign(st, { arr: new Set(), reg: 3, round: 0, inRing: false, done: false, cWait: false, aWait: false, swapped: false });
    A.at(0, 8); S1.at(...this.HOME[0]); S2.at(...this.HOME[1]); S1.g.rotation.y = S2.g.rotation.y = 0;
    if (step === 5) {
      S2.show(false); S1.name = tr("consumer"); st.full.visible = st.empty.visible = true; st.hold = { A: st.full, C: st.empty };
      st.lblRing.set("exchange(list)"); this.bdraw(c, st);
      S1.work(2.5, (f) => tr("processing") + ` ${Math.round(f * 100)}%`, () => S1.go(...this.SPOT[0], 3, () => {
        st.cWait = true; S1.tag(tr("exchange(): waiting")); if (st.aWait) this.swap(c, st); }));
      c.say(tr("You are the producer and your list is <b>full</b>. Walk into the ring to <b>exchange()</b> it with the consumer."), tr("The consumer brings an empty list. Whoever arrives first waits for the other."));
      return;
    }
    S1.name = tr("worker B"); S2.name = tr("worker C");
    st.lblRing.set(step === 3 ? "await()" : "arriveAndAwaitAdvance()"); this.bdraw(c, st);
    [S1, S2].forEach((T, i) => this.npc(c, st, T, i));
    if (step === 3) c.say(tr("Three workers share one <b>CyclicBarrier(3)</b>. Do your part, then walk into the ring to <b>await()</b>."), tr("Nobody gets past the ring until all three have arrived. There will be two rounds."));
    else c.say(tr("Same idea with a <b>Phaser</b>: three parties are registered. Walk into the ring to arrive."), tr("Watch worker C in the second phase."));
  },
  npc(c, st, T, i) {
    const { tr } = c, step = c.S.step, r = st.round, secs = step === 3 ? [[1.2, 2], [4, 5.5]][r][i] : [[1.5, 2.2], [3, 4.5]][r][i];
    T.work(secs, (f) => tr("working") + ` ${Math.round(f * 100)}%`, () => T.go(...this.SPOT[i], 3, () => this.arrive(c, st, T)));
  },
  arrive(c, st, T) {
    const { tr, A } = c, step = c.S.step;
    if (st.done) return;
    if (step === 4 && st.round === 1 && T === st.S2) {
      st.reg--; T.tag("arriveAndDeregister()", 3); T.path([[3, -1.4], [10, -1]], 3, () => T.show(false));
      c.say(tr("Worker C arrived with <b>arriveAndDeregister()</b> and left: it won't wait, and nobody waits for it again."), tr("registered parties: 3 → 2"));
    } else {
      st.arr.add(T); T.tag(step === 3 ? tr("await(): waiting") : "arriveAndAwaitAdvance()");
      if (T === A) { A.frozen = true; if (st.arr.size < st.reg) c.say(tr("You arrived first, so you wait for the others."), tr("{0} of {1} here.", st.arr.size, st.reg)); }
    }
    this.bdraw(c, st);
    if (st.arr.size >= st.reg) this.trip(c, st, T);
  },
  trip(c, st, last) {
    const { tr, A } = c, step = c.S.step;
    const who = [...st.arr]; st.arr.clear(); st.round++; this.bdraw(c, st);
    who.forEach((T) => { if (T === A) A.frozen = false; T.tag(tr("released ✓"), 1.5); });
    if (step === 3) last.tag(tr("last in: action"), 3);
    if (st.round === 2) {
      st.done = true;
      if (step === 3) c.stepDone("good", tr("Two rounds with one barrier: after each trip it reset itself."), tr("The last thread to arrive runs the barrier action, and its await() returns 0. If a waiting thread is interrupted or times out, the barrier breaks and every waiter gets BrokenBarrierException."));
      else c.stepDone("good", tr("Phase 1 ended with only 2 parties: nobody waited for worker C."), tr("A Phaser is a reusable barrier whose parties can change: register() adds one, arriveAndDeregister() leaves. Put arriveAndDeregister() in finally, or a party that dies leaves the phase stuck forever."));
      return;
    }
    c.say(step === 3 ? tr("All 3 arrived: the barrier tripped and everyone went on. It is ready again for round 2.") : tr("All 3 arrived: phase 0 is over, phase 1 begins."), tr("Step out of the ring, then walk back in for the next round."));
    who.forEach((T) => { if (T !== A) { const i = T === st.S1 ? 0 : 1; T.go(...this.HOME[i], 3, () => this.npc(c, st, T, i)); } });
  },
  swap(c, st) {
    const { tr, A } = c, C = st.S1;
    st.swapped = true; st.done = true; A.frozen = false; st.hold = { A: st.empty, C: st.full }; this.bdraw(c, st);
    A.tag(tr("got: the empty list"), 3); C.tag(tr("got: the full list"), 3);
    C.go(...this.HOME[0], 3, () => C.work(2, (f) => tr("processing") + ` ${Math.round(f * 100)}%`, () => {}));
    c.after(1.2, () => c.stepDone("good", tr("Each thread left with the other's list: you got the empty one to fill, the consumer got the full one."), tr("exchange() swaps references, not copies, and pairs exactly two threads. Keep what comes back: buffer = exchanger.exchange(buffer).")));
  },
  update2(c, st) {
    const { tr, A } = c, p = A.g.position, step = c.S.step;
    if (step === 5) for (const [k, T] of [["A", A], ["C", st.S1]]) { const m = st.hold[k], q = T.g.position; m.position.set(q.x + .55, 1.05, q.z + .3); }
    const inR = st.ring.has(p), enter = inR && !st.inRing; st.inRing = inR;
    if (!enter || st.done || A.frozen || A.job) return;
    if (step === 5) { if (st.cWait) this.swap(c, st); else { st.aWait = true; A.frozen = true; A.tag(tr("exchange(): waiting")); } }
    else if (!st.arr.has(A)) this.arrive(c, st, A);
  },
  update(c, st, dt) {
    const { tr, A } = c, p = A.g.position;
    if (c.S.step >= 3) return this.update2(c, st);
    if (!st.aDown && st.door.has(p)) { st.aDown = true; this.down(c, st, A); const stuck = c.S.step === 2 && st.fallen && !st.fixed && st.count === 1; if (st.count && !stuck) c.say(tr("You counted down to {0} and can keep running.", st.count), c.S.step === 2 ? tr("Wait and watch the other students.") : tr("The others are on their way.")); }
    if (c.S.step === 2 && st.fallen && !st.fixed && st.fix.has(p)) { st.fixed = true; st.fix.show(false); st.lblFix.show = false; st.S2.tag("finally { countDown(); }", 3); this.down(c, st, st.S2); }
    if (st.gone && st.count === 0 && st.bus.position.x < 30) st.bus.position.x += dt * 5;
  }
};

/* ── Week 10: ConcurrentHashMap ── lesson "chm": Hashtable / synchronizedMap use one lock for the whole map, so every
   caller queues; ConcurrentHashMap locks only the bucket being written, so writers on different buckets work at once. */
SCENES.W10 = {
  /* Steps 1-2: one lock for the whole map vs one per bucket (in the market). Steps 3-5, south of the market:
     a bounded queue makes the producer wait, a lock-free queue never waits but never stops growing, and a
     copy-on-write list lets a reader keep its snapshot while a writer copies the array. */
  steps: (tr) => [tr("Hashtable: one lock"), tr("ConcurrentHashMap"), tr("ArrayBlockingQueue: full"), tr("ConcurrentLinkedQueue"), tr("CopyOnWriteArrayList")],
  start: [0, 6],
  SLOT: [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6],
  build(c) {
    const { tr, THREE } = c, fence = 0x9aa3b5;
    c.wall(-7.2, -5.6, .3, 6, .8, fence); c.wall(7.2, -5.6, .3, 6, .8, fence); c.wall(0, -8.8, 14.6, .3, .8, fence);
    c.wall(-4.3, -2.6, 5.8, .3, .8, fence); c.wall(4.3, -2.6, 5.8, .3, .8, fence);
    const xs = [-4.8, -1.6, 1.6, 4.8], cols = [0xfde2c8, 0xd9e4fb, 0xe9f6e1, 0xfff1c9];
    const bl = xs.map((x, i) => { c.box(2.2, 1.2, 1, cols[i], x, .6, -7.6); c.WALLS.push([x, -7.6, 1.55, .95]); return c.label("bucket " + i, x, 1.9, -7.6, "code"); });
    const st = { buckets: xs.map((x) => c.zone(x, -5.6, .9, 0x4f46e5)), bl, B: c.thread(0xf59e0b, 4.8, -5.6), board: c.board(-10, 3.6, -4, 4, 2) };
    st.gate = c.add(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0464e, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }), 0, 1.1, -2.6, false);
    st.lblGate = c.label(tr("one lock for the whole map"), 0, 2.6, -2.6, "bad");
    /* south: a rail of slots (queue head on the left, by the kitchen), a "capacity 3" stop, a producer ring */
    st.rail = c.box(9.4, .12, 1.3, 0xd5d9e2, -.6, .06, 1);
    st.stop = c.box(.25, 1.3, 1.5, 0xe0464e, -.6, .65, 1); st.lblStop = c.label(tr("capacity 3"), -.6, 1.8, 1, "bad");
    st.items = []; for (let i = 0; i < 7; i++) { const m = c.box(.9, .7, .9, [0xf5b301, 0x14b8a6, 0xef6f6c, 0x6d5bd0, 0x22c55e, 0xec4899, 0xf97316][i], this.SLOT[i], .47, 1); m.visible = false; st.items.push(m); }
    st.lblHead = c.label(tr("head: take() / poll()"), -4.6, 2.6, 1, "code");
    st.K = c.thread(0x14b8a6, -5, 1); st.K.name = tr("kitchen");
    st.ring = c.zone(1.6, 4, 1, 0x4f46e5); st.lblRing = c.label("", 1.6, 1.2, 4, "", () => c.walkTo(1.6, 4));
    st.qboard = c.board(5.4, 3.2, -.6, 3.4, 1.7);
    /* the copy-on-write list: the array the list points to now, and the copy a write makes */
    st.old = [0, 1, 2].map((i) => c.box(.9, .7, .9, 0xfde2c8, this.SLOT[i], .47, .2)); st.neu = [0, 1, 2, 3].map((i) => c.box(.9, .7, .9, 0xd9f5e4, this.SLOT[i], .47, 2.3));
    const food = ["pizza", "pasta", "salad", "soup"];
    st.oldL = st.old.map((m, i) => c.label(food[i], this.SLOT[i], 1.25, .2, "code")); st.neuL = st.neu.map((m, i) => c.label(food[i], this.SLOT[i], 1.25, 2.3, "code"));
    st.lblOld = c.label("", .6, 1.1, .2, "code"); st.lblNeu = c.label("", 1.8, 1.1, 2.3, "code");
    st.R = c.thread(0xf59e0b, -4.8, -1.2); st.R.name = tr("reader");
    return st;
  },
  inMarket: (p) => p.x > -7 && p.x < 7 && p.z < -2.7 && p.z > -8.6,
  /* show only what this step uses */
  props(st, step) {
    const m = step <= 2, q = step === 3 || step === 4, w = step === 5;
    st.buckets.forEach((z) => z.show(m && z.on)); st.bl.forEach((L) => (L.show = m)); st.B.show(m);
    st.rail.visible = q; st.stop.visible = step === 3; st.lblStop.show = step === 3; st.lblHead.show = q; st.K.show(q); st.qboard && (st.items.forEach((x) => (x.visible = false)));
    st.ring.show(step >= 3); st.lblRing.show = step >= 3;
    [...st.old, ...st.neu].forEach((x) => (x.visible = false)); [...st.oldL, ...st.neuL, st.lblOld, st.lblNeu].forEach((L) => (L.show = false)); st.R.show(w);
    if (w) { st.old.forEach((x) => (x.visible = true)); st.oldL.forEach((L) => (L.show = true)); st.lblOld.show = true; }
  },
  qdraw(st, step) {   // queue slots from the head, the board
    st.items.forEach((x, i) => { x.visible = i < st.n; x.position.x = this.SLOT[i]; });
    st.qboard.draw(step === 3 ? "ArrayBlockingQueue(3)" : "ConcurrentLinkedQueue", step === 3 ? st.n + " / 3" : "size " + st.n, step === 3 ? "full → put() waits" : "no limit, never waits");
  },
  reset(c, st, step) {
    const { tr } = c;
    Object.assign(st, { holder: step === 1 ? "B" : null, aDone: false, bDone: false, done: false, n: 3, aWait: false, offers: 0, inRing: false, copied: false, rRound: 0 });
    st.buckets.forEach((z, i) => { z.on = i === 0 || i === 3; z.color(i === 0 ? 0x4f46e5 : 0xf59e0b); });
    this.props(st, step);
    st.lblGate.show = step === 1; st.lblGate.set(tr("one lock for the whole map")); st.gate.visible = step === 1;
    if (step <= 2) {
      st.board.draw(step === 1 ? "Hashtable" : "ConcurrentHashMap", step === 1 ? "1 lock" : "lock per bucket", "you: put(apple) → bucket 0");
      const B = st.B; B.at(4.8, -5.6); B.g.rotation.y = Math.PI;
      B.work(step === 1 ? 5 : 6, (f) => `put(pear) → bucket 3 ${Math.round(f * 100)}%`, () => {
        st.bDone = true; B.tag("✓ pear", 2);
        if (c.S.step === 1) B.path([[1.6, -4], [0, -2.6], [2.5, 1]], 4, () => { st.holder = null; st.gate.visible = false; st.lblGate.set(tr("lock free")); c.say(tr("Thread B left and released the map's lock. Now go in."), tr("put(apple) into bucket 0.")); });
        else this.check(c, st);
      });
      if (step === 1) c.say(tr("Put <b>apple</b> into bucket 0. Thread B is already writing <b>pear</b> into bucket 3."), tr("This map is a Hashtable: one lock for the whole map. Move with WASD or the arrow keys, or the joystick on a phone."));
      else c.say(tr("Same job, now with a <b>ConcurrentHashMap</b>. Thread B is writing into bucket 3 again."), tr("Each bucket has its own lock."));
      return;
    }
    c.A.at(1.6, 7.2);
    if (step === 3 || step === 4) {
      st.K.at(-5, 1); st.K.g.rotation.y = Math.PI / 2; this.qdraw(st, step);
      st.lblRing.set(step === 3 ? "put(order)" : "offer(order)");
      const cook = () => st.K.work(step === 3 ? 4.5 : 6, (f) => tr("cooking an order") + ` ${Math.round(f * 100)}%`, () => { if (st.n > 0) { st.n--; this.qdraw(st, step); st.K.tag("take() ✓", 1.5); this.taken(c, st, step); } if (!st.done) cook(); });
      cook();
      if (step === 3) c.say(tr("You are the cashier. Walk into the blue ring to <b>put()</b> a new order on the rail."), tr("This rail is an <b>ArrayBlockingQueue</b> with room for 3 orders, and it is already full. The kitchen takes one when it finishes cooking."));
      else c.say(tr("Same rail, now a <b>ConcurrentLinkedQueue</b>: no capacity limit. Walk into the ring to <b>offer()</b> orders, three times."), tr("Step out of the ring and back in for each order. The kitchen is just as slow as before."));
    } else {
      st.R.at(-4.8, -1.2); st.R.g.rotation.y = Math.PI / 2; st.lblOld.set(tr("list → array v1")); st.lblRing.set('add("soup")');
      this.read(c, st);
      c.say(tr("The reader is printing the menu with a for-each loop over a <b>CopyOnWriteArrayList</b>."), tr("While it reads, walk into the ring to <b>add(\"soup\")</b>. Watch what the reader sees."));
    }
  },
  /* step 5: the reader walks along the array it started with, one item at a time, no lock */
  read(c, st) {
    const { tr } = c, R = st.R, arr = st.copied ? st.neu : st.old, n = arr.length, v = st.copied ? 2 : 1, round = ++st.rRound, seen = [];
    const at = (i) => {
      if (i >= n) {
        R.tag(tr("printed {0} items", n), 3);
        if (v === 1 && st.copied) { c.after(1.2, () => { st.old.forEach((x) => (x.visible = false)); st.oldL.forEach((L) => (L.show = false)); st.lblOld.show = false; this.read(c, st); }); }
        else if (v === 1) c.after(.8, () => this.read(c, st));
        else if (!st.done) { st.done = true; c.stepDone("good", tr("The reader never waited and never crashed: the first loop printed its snapshot of 3 items, the next loop printed 4."), tr("Each write copies the whole array, then swaps it in with one volatile write. Great for lists read far more than written (listeners, config); bad for frequent writes.")); }
        return;
      }
      const L = (st.copied && v === 2 ? st.neuL : st.oldL)[i]; seen.push(L.el.textContent);
      R.go(this.SLOT[i], -1.2, 4, () => { R.tag(tr("for-each (array v{0}): {1}", v, seen.join(", ")), 9); c.after(1.3, () => { if (round === st.rRound) at(i + 1); }); });
    };
    R.at(-4.8, -1.2); at(0);
  },
  taken(c, st, step) {
    const { tr, A } = c;
    if (step === 3 && st.aWait) {
      st.aWait = false; st.n++; this.qdraw(st, step); A.frozen = false; A.tag(tr("put() ✓ there was room at last"), 3);
      st.done = true; c.stepDone("good", tr("Your put() waited until the kitchen took an order: that is backpressure."), tr("A bounded ArrayBlockingQueue slows producers down to the consumer's speed. offer() would have returned false at once instead of waiting."));
    }
  },
  blocks(c, st, p, prev) { if (c.S.step === 1 && !this.inMarket(prev) && this.inMarket(p) && st.holder === "B") return [c.tr("Blocked: Thread B holds the <b>whole map's</b> lock."), c.tr("You want a different bucket, yet you still wait. Every caller queues behind one lock.")]; },
  check(c, st) {
    const { tr } = c;
    if (st.done || !st.aDone) return;
    st.done = true;
    if (c.S.step === 1) c.stepDone("bad", tr("Done, but you had to wait for a write to a bucket you never touched."), tr("Hashtable and Collections.synchronizedMap use one lock for the whole map."));
    else c.stepDone("good", st.bDone ? tr("Done without waiting for Thread B.") : tr("You wrote while Thread B was still writing: different buckets, no waiting."), tr("ConcurrentHashMap locks only one bucket per write, and reads take no lock. For counters use one atomic call like merge(), never get-then-put."));
  },
  update(c, st) {
    const { A, tr } = c, p = A.g.position, step = c.S.step;
    if (step <= 2) {
      if (step === 1 && st.holder === null && this.inMarket(p)) st.holder = "A";
      if (!st.aDone && !A.job && st.buckets[0].has(p)) A.work(1.6, (f) => `put(apple) → bucket 0 ${Math.round(f * 100)}%`, () => { st.aDone = true; A.tag("✓ apple", 2); this.check(c, st); });
      return;
    }
    const inR = st.ring.has(p), enter = inR && !st.inRing; st.inRing = inR;
    if (!enter || st.done || A.frozen || A.job) return;
    if (step === 3) {
      if (st.n >= 3) { st.aWait = true; A.frozen = true; A.tag(tr("put(): queue full, waiting…")); c.say(tr("The queue is full, so <b>put()</b> blocks. You wait."), tr("Watch the kitchen: when it takes an order, there is room again.")); }
      else { st.n++; this.qdraw(st, step); A.tag("put() ✓", 2); }
    } else if (step === 4) {
      st.n = Math.min(7, st.n + 1); st.offers++; this.qdraw(st, step); A.tag(tr("offer() ✓ returned at once"), 2);
      if (st.offers >= 3) { st.done = true; c.stepDone("good", tr("You never waited, but the queue only grew: nothing slowed you down."), tr("ConcurrentLinkedQueue is unbounded and lock-free (CAS), so it never blocks, but there is no backpressure: it can grow until OutOfMemoryError. There is no take(): poll() returns null when it is empty.")); }
      else c.say(tr("offer() added the order without waiting. Step out and back in for the next one ({0} of 3).", st.offers), tr("The kitchen is no faster, yet nothing stops you."));
    } else if (step === 5 && !st.copied) {
      A.frozen = true;
      A.work(2.2, (f) => tr("add(): lock, copy the whole array") + ` ${Math.round(f * 100)}%`, () => {
        st.copied = true; A.frozen = false; st.neu.forEach((x) => (x.visible = true)); st.neuL.forEach((L) => (L.show = true)); st.lblNeu.show = true;
        st.lblNeu.set(tr("list → array v2")); st.lblOld.set(tr("old array v1 (the reader's snapshot)"));
        A.tag(tr("add() ✓ swapped in the new array"), 3);
        c.say(tr("Your write made a <b>new</b> array with soup, then pointed the list at it."), tr("The reader's loop still walks the old array: no lock, no ConcurrentModificationException, and no soup yet."));
      });
    }
  }
};
/* ════════════════════════════ Build it, then run it ════════════════════════════
   One kit, several weeks (scene ids "W1b", "W2b", …). You carry code crates to the blue ring to add them as the next line
   of the program on the board, take the last line back at the red ring, and walk onto Run to watch threads act out
   exactly the code you built. A wrong order that still compiles is not just marked wrong: you watch its bug happen.
   def: { head, crates: [[id, code]…] (listed scrambled), max, intro(tr) → [h, sub], stage(c) → actors,
          stageReset(c, st), run(c, st, order, k) → Promise<{ ok, h, sub, err }> } */
const escC = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const CRATE_AT = [[-6.3, 1], [6.3, 1], [-6.3, 3.6], [6.3, 3.6], [-6.3, 6.2], [6.3, 6.2]];   // south of the threads, so labels never collide
const CRATE_COL = [0xf5b301, 0x14b8a6, 0xef6f6c, 0x6d5bd0, 0x22c55e, 0xec4899];
const PAD = { add: [0, -6.6], back: [3.2, -6.6], run: [-3.2, -6.6] }, WATCH = [0, -.4];

function buildKit(def) {
  return {
    steps: (tr) => [tr("Build the code"), tr("Run it")],
    start: [0, 5],
    build(c) {
      const { THREE, tr } = c;
      /* the code board: a canvas "editor" the program is drawn into */
      const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 600;
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      c.add(new THREE.PlaneGeometry(8.2, 4.8), new THREE.MeshBasicMaterial({ map: tx }), 0, 3, -10.2, false);
      c.box(.25, 3, .25, 0x3b3486, -3.8, 1.5, -10.4); c.box(.25, 3, .25, 0x3b3486, 3.8, 1.5, -10.4); c.WALLS.push([0, -10.3, 4.5, .6]);
      const st = { cv, tx, lines: [], carry: null, running: false, inPad: null, hl: {} };
      /* the three rings in front of the board, each with a label you can tap to walk there */
      st.pads = {
        add: c.zone(PAD.add[0], PAD.add[1], 1.05, 0x4f46e5), back: c.zone(PAD.back[0], PAD.back[1], .9, 0xe0464e), run: c.zone(PAD.run[0], PAD.run[1], 1, 0x0f9d6b)
      };
      st.padL = {
        add: c.label(tr("add as the next line"), PAD.add[0], 1.2, PAD.add[1], "", () => c.walkTo(...PAD.add)),
        back: c.label(tr("take back the last line"), PAD.back[0], 1.2, PAD.back[1], "bad", () => c.walkTo(...PAD.back)),
        run: c.label("▶ " + tr("Run"), PAD.run[0], 1.2, PAD.run[1], "go", () => c.walkTo(...PAD.run))
      };
      /* the crates: one per line of code, spread along both sides */
      st.crates = def.crates.map(([id, code], i) => {
        const [x, z] = CRATE_AT[i], col = CRATE_COL[i % CRATE_COL.length];
        const m = c.box(.9, .9, .9, col, x, .45, z), L = c.label(escC(code), x, 1.35, z, "code crate", () => c.walkTo(x, z + .1));
        L.el.style.borderColor = "#" + new THREE.Color(col).getHexString();
        return { id, code, home: [x, z], m, L, placed: false };
      });
      st.code = Object.fromEntries(def.crates);
      st.actors = def.stage(c);
      return st;
    },
    draw(c, st) {   // the board: header comment, numbered lines, the next empty line, run highlights
      const g = st.cv.getContext("2d"), W = 1024, H = 600, n = def.max, lh = Math.min(84, (H - 130) / n);
      g.fillStyle = "#1d2433"; g.fillRect(0, 0, W, H); g.strokeStyle = "#6d5bd0"; g.lineWidth = 16; g.strokeRect(8, 8, W - 16, H - 16);
      g.textBaseline = "middle"; g.font = "600 30px Consolas, monospace"; g.fillStyle = "#8b93a7"; g.fillText(def.head, 44, 62);
      for (let i = 0; i < n; i++) {
        const y = 118 + i * lh + lh / 2, id = st.lines[i], h = st.hl[i];
        if (h) { g.fillStyle = h === "err" ? "rgba(224,70,78,.45)" : h === "ok" ? "rgba(15,157,107,.4)" : "rgba(255,210,122,.32)"; g.fillRect(24, y - lh / 2 + 4, W - 48, lh - 8); }
        g.fillStyle = "#5c6478"; g.font = "600 30px Consolas, monospace"; g.fillText(String(i + 1), 44, y);
        if (id) { g.fillStyle = "#fff"; g.font = `600 ${st.code[id].length > 30 ? 31 : 36}px Consolas, monospace`; g.fillText(st.code[id], 100, y); }
        else if (i === st.lines.length && !st.running) { g.fillStyle = "#c7c2ff"; g.font = "italic 600 30px Consolas, monospace"; g.fillText("▍ " + c.tr("next line"), 100, y); }
      }
      if (c.codePanel) c.codePanel([{ n: "", html: escC(def.head), kind: "head" }].concat(Array.from({ length: n }, (_, i) => { const id = st.lines[i];
        return id ? { n: i + 1, html: escC(st.code[id]), kind: st.hl[i] ? "hl-" + st.hl[i] : "" } : i === st.lines.length && !st.running ? { n: i + 1, html: "▍ " + c.tr("next line"), kind: "next" } : null; }).filter(Boolean)));
      st.tx.needsUpdate = true;
    },
    pads(c, st) {   // show only the rings that do something right now
      const n = st.lines.length, live = !st.running;
      const on = { add: live && !!st.carry && n < def.max, back: live && !st.carry && n > 0, run: live && !st.carry && n > 0 };
      for (const k in on) { st.pads[k].show(on[k]); st.padL[k].show = on[k]; }
    },
    reset(c, st) {
      const { tr, A } = c;
      Object.assign(st, { lines: [], carry: null, running: false, inPad: null, hl: {} });
      for (const k of st.crates) { k.placed = false; k.m.visible = true; k.L.show = true; k.m.position.set(k.home[0], .45, k.home[1]); k.L.p.set(k.home[0], 1.35, k.home[1]); }
      A.tag(null); def.stageReset(c, st); this.pads(c, st); this.draw(c, st);
      const [h, sub] = def.intro(tr);
      c.say(h, sub);
    },
    update(c, st) {
      const { tr, A } = c, p = A.g.position;
      if (st.carry) { const k = st.carry; k.m.position.set(p.x, 2.55, p.z); k.L.p.set(p.x, 3.2, p.z); }
      if (st.running || A.frozen) return;
      /* pick up (or swap for) a crate you walk into */
      for (const k of st.crates) {
        if (k.placed || k === st.carry || Math.hypot(p.x - k.home[0], p.z - k.home[1]) > 1) continue;
        if (st.carry) { const o = st.carry; o.m.position.set(o.home[0], .45, o.home[1]); o.L.p.set(o.home[0], 1.35, o.home[1]); }
        st.carry = k; A.tag(null); this.pads(c, st);
        c.say(tr("Carrying <code>{0}</code>", escC(k.code)), st.lines.length < def.max ? tr("Walk into the blue ring to add it as line {0}.", st.lines.length + 1) : tr("The program is full: take a line back first."));
        break;
      }
      /* the rings fire when you step in */
      const pad = Object.keys(st.pads).find((k) => st.pads[k].has(p)) || null;
      if (pad === st.inPad) return;
      st.inPad = pad;
      if (pad === "add") {
        const k = st.carry; st.carry = null; k.placed = true; k.m.visible = false; k.L.show = false; st.lines.push(k.id);
        this.pads(c, st); this.draw(c, st);
        c.say(tr("Line {0}: <code>{1}</code>", st.lines.length, escC(k.code)), st.lines.length < def.max ? tr("Add another line, or walk onto ▶ Run when the program is ready.") : tr("That's every line. Walk onto ▶ Run."));
      } else if (pad === "back") {
        const id = st.lines.pop(), k = st.crates.find((x) => x.id === id); k.placed = false; k.m.visible = true; k.L.show = true; st.carry = k;
        this.pads(c, st); this.draw(c, st); c.say(tr("You took back <code>{0}</code>.", escC(k.code)), tr("Carry it to the blue ring again, or swap it for another crate."));
      } else if (pad === "run") this.go(c, st);
    },
    go(c, st) {   // run the program: step back to watch, threads act out each line
      const { tr, A } = c;
      st.running = true; st.hl = {}; this.pads(c, st); this.draw(c, st); c.setStep(2); A.frozen = true; A.go(...WATCH, 6);
      def.stageReset(c, st);
      c.say(tr("Running your code…"), tr("The highlighted line is the one running now."));
      const k = {
        wait: (s) => new Promise((r) => c.after(s, r)),
        work: (T, secs, lbl) => new Promise((r) => T.work(secs, typeof lbl === "function" ? lbl : () => lbl, r)),
        hl: (i, kind = "run") => { st.hl[i] = kind; this.draw(c, st); },
        unhl: (i) => { delete st.hl[i]; this.draw(c, st); }
      };
      const gen = c.S.gen;
      def.run(c, st, st.lines.slice(), k).then((v) => {
        if (gen !== c.S.gen) return;   // restarted meanwhile
        if (v.err != null) k.hl(v.err, "err");
        if (v.ok) { st.lines.forEach((_, i) => { st.hl[i] = "ok"; }); this.draw(c, st); c.stepDone("good", v.h, v.sub); return; }
        c.say(v.h, v.sub, "bad", `<button type="button" class="btn primary gw-fix">✎ ${tr("Change the code")}</button>`);
        const fix = document.querySelector(".gw-fix");
        c.on("fix", () => {
          st.running = false; st.hl = {}; A.frozen = false; A.goal = null; c.setStep(1); def.stageReset(c, st); this.pads(c, st); this.draw(c, st);
          c.say(tr("Take lines back at the red ring, then build it again."), tr("Run it as often as you like."));
          document.querySelector(".gw")?.focus({ preventScroll: true });
        });
        if (fix) fix.onclick = () => c.fire("fix");
      });
    }
  };
}

/* try { … } finally { … } helpers for the scenes that throw: where the try starts and where its finally is */
const tryShape = (o, T, F) => {
  const t = o.indexOf(T), f = o.indexOf(F);
  if (t < 0 && f < 0) return { ok: true };
  if (t < 0) return { err: f, why: "finally" };
  if (f < 0) return { err: t, why: "try" };
  if (f < t) return { err: f, why: "order" };
  return { ok: true, t, f };
};
const tryMsg = (tr, why) => why === "finally" ? tr("Won't compile: <b>finally</b> with no <b><code>try</code></b> before it.") : why === "try" ? tr("Won't compile: a <b><code>try</code></b> needs a <b>finally</b> (or <code>catch</code>) after it.") : tr("Won't compile: <b>finally</b> must come after <b><code>try</code></b>.");

/* ── Week 1 build: start(), main's own work, join() ── lesson "create" (start vs run) and "join". */
SCENES.W1b = buildKit({
  head: "// main runs:",
  max: 5,
  crates: [["M", "mainWork();"], ["J", "t.join();"], ["R", "t.run();"], ["N", "Thread t = new Thread(task);"], ["S", "t.start();"]],
  intro: (tr) => [tr("Build what <b>main</b> runs: make a thread for the task, do main's own work at the same time, then wait for the thread."), tr("Two crates look alike. Pick the right one.")],
  stage(c) {
    const M = c.thread(0x6d5bd0, -2.6, -3.4), T = c.thread(0x14b8a6, 2.6, -3.4);
    M.name = "main"; T.name = "Thread-0"; return { M, T };
  },
  stageReset(c, st) { const { M, T } = st.actors; M.at(-2.6, -3.4); T.at(2.6, -3.4); M.g.rotation.y = T.g.rotation.y = 0; M.tag(null); T.tag(null); T.show(false); c.stat(""); },
  async run(c, st, o, k) {
    const { tr } = c, { M, T } = st.actors, pct = (s) => (f) => `${s} ${Math.round(f * 100)}%`;   // tags already carry the thread's name
    const iN = o.indexOf("N");
    if (iN !== 0) return { ok: false, err: iN < 0 ? 0 : iN, h: iN < 0 ? tr("Won't compile: <b>t</b> is never declared.") : tr("Won't compile: <b>t</b> is used before the line that declares it."), sub: tr("Line 1 must be <code>Thread t = new Thread(task);</code>") };
    let started = false, tDone = false, ranMain = false, ownAt = -1, joinAt = -1, joinEarly = false, again = false, tP = null;
    for (let i = 0; i < o.length; i++) {
      k.hl(i);
      const id = o[i];
      if (id === "N") { M.tag("new Thread(task)", 2); T.show(true); T.tag("NEW"); await k.wait(1.2); }
      if (id === "S") {
        if (started) { again = true; M.tag("IllegalThreadStateException", 3); k.hl(i, "err"); break; }
        started = true; M.tag("t.start()", 1.5); T.tag(null);
        tP = k.work(T, 5, pct("task")).then(() => { tDone = true; T.tag(tr("done"), 3); });
        await k.wait(.9);
      }
      if (id === "R") { ranMain = true; await k.work(M, 3, pct("task, via run()")); }
      if (id === "M") { await k.work(M, 2.6, pct("own work")); ownAt = i; }
      if (id === "J") {
        joinAt = i;
        if (!started) { joinEarly = true; M.tag(tr("join(): t isn't started, so it returns at once"), 3); await k.wait(1.8); }
        else if (!tDone) { M.tag(tr("join(): waiting for Thread-0…")); await tP; M.tag(tr("join() returned"), 2); await k.wait(.8); }
        else { M.tag(tr("join(): Thread-0 is already done"), 2); await k.wait(1); }
      }
      k.unhl(i);
    }
    if (again) return { ok: false, h: tr("<b>IllegalThreadStateException</b>: start() works once per Thread."), sub: tr("Keep one t.start().") };
    const mainEnd = !tDone && started;
    if (mainEnd) { M.tag(tr("finished"), 3); await tP; }
    if (ranMain && started) return { ok: false, err: o.indexOf("R"), h: tr("The task ran <b>twice</b>: once on main through t.run(), once on Thread-0."), sub: tr("t.run() is an ordinary method call. Keep only t.start().") };
    if (ranMain) return { ok: false, err: o.indexOf("R"), h: tr("Only <b>main</b> ran the task: <code>t.run()</code> is an ordinary method call."), sub: tr("Only t.start() makes a new thread.") };
    if (!started) return { ok: false, h: tr("The task never ran: nothing called <b>start()</b>."), sub: tr("Creating a Thread object doesn't start it.") };
    if (joinAt < 0) return { ok: false, h: tr("main finished <b>before</b> Thread-0: there's no t.join()."), sub: tr("Without join(), main can end, or use the result, while Thread-0 is still working.") };
    if (joinEarly) return { ok: false, err: joinAt, h: tr("join() came before start(), so it returned at once: main didn't wait."), sub: tr("Call join() after start().") };
    if (ownAt < 0 || ownAt > joinAt) return { ok: false, err: joinAt, h: tr("It works, but main just sat in join(): nothing ran at the same time."), sub: tr("Do main's own work between start() and join().") };
    return { ok: true, h: tr("main and Thread-0 worked <b>at the same time</b>, and join() waited for Thread-0 to finish."), sub: tr("start() makes the new thread, and join() waits for it.") };
  }
});

/* ── Week 2 build: synchronized around count++ ── lesson "race" / "sync". */
SCENES.W2b = buildKit({
  head: "// Thread A and Thread B both run:",
  max: 3,
  crates: [["I", "count++;"], ["C", "}"], ["Y", "synchronized (lock) {"]],
  intro: (tr) => [tr("Build the code that <b>two threads</b> run at once, so that no update is lost."), tr("count++ is three steps: read, add 1, write.")],
  stage(c) { return { A2: c.thread(0x6d5bd0, -2.4, -3.4), B: c.thread(0xf59e0b, 2.4, -3.4) }; },
  stageReset(c, st) { const { A2, B } = st.actors; A2.at(-2.4, -3.4); B.at(2.4, -3.4); A2.name = "Thread A"; B.name = "Thread B"; A2.tag(null); B.tag(null); c.stat("<span>count = <b>0</b></span>"); },
  async run(c, st, o, k) {
    const { tr } = c, { A2, B } = st.actors, iY = o.indexOf("Y"), iC = o.indexOf("C"), iI = o.indexOf("I");
    if (iY < 0 && iC >= 0) return { ok: false, err: iC, h: tr("Won't compile: a <b><code>}</code></b> with no <b><code>{</code></b> to close."), sub: tr("synchronized (lock) { … } comes as a pair.") };
    if (iY >= 0 && iC < 0) return { ok: false, err: iY, h: tr("Won't compile: the <b><code>{</code></b> is never closed."), sub: tr("synchronized (lock) { … } comes as a pair.") };
    if (iC >= 0 && iC < iY) return { ok: false, err: iC, h: tr("Won't compile: the <b><code>}</code></b> comes before its <b><code>{</code></b>."), sub: tr("synchronized (lock) { … } comes as a pair.") };
    if (iI < 0) return { ok: false, h: tr("Nothing to count: there's no count++."), sub: "" };
    let count = 0; const show = () => c.stat(`<span>count = <b>${count}</b></span>`);
    const inc = (T, name) => { const r = count; return k.work(T, 1.8, (f) => f < .5 ? `read count → ${r}` : `add 1 → ${r + 1}`).then(() => { count = r + 1; T.tag(`write count = ${count}`, 3); show(); }); };
    const locked = iY >= 0 && iY < iI && iI < iC;
    if (iY >= 0) { k.hl(iY); await k.wait(.6); }
    k.hl(iI);
    if (locked) {
      A2.tag("🔒 " + tr("holds the lock"), 2); B.tag(tr("waiting for the lock…"));
      await inc(A2, "A"); k.hl(iC); await k.wait(.5); B.tag("🔒 " + tr("holds the lock"), 2); await inc(B, "B"); await k.wait(.6);
      return { ok: true, h: tr("<b>count = 2</b>. Thread B waited for the lock, so it read 1, not 0."), sub: tr("synchronized makes read, add and write one step that no other thread can cut into.") };
    }
    await Promise.all([inc(A2, "A"), inc(B, "B")]); await k.wait(.6);
    const where = iY < 0 ? tr("There's no lock at all.") : iI < iY ? tr("count++ runs <b>before</b> synchronized starts: the lock protects nothing.") : tr("count++ is <b>after</b> the closing <code>}</code>: outside the lock.");
    return { ok: false, err: iI, h: tr("<b>Lost update:</b> both threads read 0, so count = 1, not 2.") + " " + where, sub: tr("count++ must sit inside synchronized (lock) { … }.") };
  }
});

/* ── Weeks 4–5 build: acquire, try, park, finally release ── lesson "semaphore". park() throws on this run, on purpose. */
SCENES.W4b = buildKit({
  head: "// each car runs (3 bays, 1 free):",
  max: 5,
  crates: [["P", "park();   // may throw"], ["L", "sem.release();"], ["A", "sem.acquire();"], ["F", "} finally { sem.release(); }"], ["T", "try {"]],
  intro: (tr) => [tr("Build the code each car runs. One bay is free, and another car pulls up right behind you."), tr("On this run park() throws an exception. Make sure the permit still comes back.")],
  stage(c) {
    const bays = [-2.6, 0, 2.6].map((x) => c.zone(x, -4.2, .8, 0x9aa3b5)); bays.forEach((z) => z.on = false);
    return { bays, P1: c.thread(0x22c55e, -2.6, -4.2), P2: c.thread(0xef6f6c, 2.6, -4.2), Y: c.thread(0x6d5bd0, -1, -1.4), Wt: c.thread(0xec4899, 4, -1.6) };
  },
  stageReset(c, st) {
    const { P1, P2, Y, Wt } = st.actors; P1.at(-2.6, -4.2); P2.at(2.6, -4.2); Y.at(-1, -1.4); Wt.at(4, -1.6); Y.fall(false);
    Y.name = tr0(c, "your car"); Wt.name = tr0(c, "waiting car"); Y.tag(null); Wt.tag(null); P1.tag(null); P2.tag(null); c.stat("<span>permits = <b>1</b></span>");
  },
  async run(c, st, o, k) {
    const { tr } = c, { Y, Wt } = st.actors, sh = tryShape(o, "T", "F");
    if (!sh.ok) return { ok: false, err: sh.err, h: tryMsg(tr, sh.why), sub: tr("try { … } finally { … } comes as a pair, in that order.") };
    let permits = 1, have = false, parked = false, threw = false, releases = 0, relWhileParked = false, wtIn = false;
    const show = () => c.stat(`<span>permits = <b>${permits}</b></span>`);
    const letWaiter = async () => { if (wtIn || permits < 1) return; permits--; show(); wtIn = true; Wt.tag("acquire() ✓", 2); await new Promise((r) => Wt.go(0, -4.2, 3.5, r)); };
    Wt.tag(tr("next in line")); permits = 1; show();
    for (let i = 0; i < o.length; i++) {
      const id = o[i]; k.hl(i);
      if (id === "A") { if (permits > 0) { permits--; have = true; show(); Y.tag("acquire() ✓", 2); } Wt.tag(tr("acquire(): waiting (0 permits)…")); await k.wait(1); }
      if (id === "T") await k.wait(.5);
      if (id === "P") {
        if (!have) await letWaiter();   // parking with no permit: the free one goes to the car behind you
        if (wtIn) relWhileParked = true;   // the permit went back before you parked: the waiting car already took the bay
        await new Promise((r) => Y.go(wtIn ? -1.1 : 0, wtIn ? -5.2 : -4.2, 3.5, r)); parked = true; Y.tag(wtIn ? tr("4 cars in 3 bays!") : tr("parking…"));
        await k.wait(1.2); threw = true; Y.tag("💥 " + tr("park() threw an exception"), 3); k.hl(i, "err"); await k.wait(1.2);
        parked = false; Y.go(-1, -1.4, 3.5);
        if (sh.f > i && sh.t < i) { i = sh.f - 1; continue; }   // jump to finally; after it the exception still leaves the method
        break;   // the exception leaves the method: the lines below never run
      }
      if (id === "L" || id === "F") {
        releases++; permits++; show(); Y.tag("release() · permits +1", 2);
        await k.wait(.5); await letWaiter(); await k.wait(.6);
      }
      if (!(threw && id === "P")) k.unhl(i);
      if (threw && id === "F") break;   // finally ran; the exception goes on up, so lines after it never run
    }
    await k.wait(.8);
    const iA = o.indexOf("A"), iP = o.indexOf("P");
    if (iA < 0) return { ok: false, h: tr("No <b>acquire()</b>: you parked without a permit."), sub: tr("A semaphore only works if every car calls acquire() before it parks.") };
    if (iP >= 0 && iA > iP) return { ok: false, err: iA, h: tr("<b>acquire()</b> came after park(): you were already in a bay without a permit."), sub: tr("acquire() first, then park().") };
    if (sh.t >= 0 && sh.t < iA) return { ok: false, err: iA, h: tr("acquire() is <b>inside</b> <code>try</code>: if acquire() itself fails, finally gives back a permit you never got."), sub: tr("Call acquire() just before <code>try</code>, not inside it.") };
    if (relWhileParked) return { ok: false, err: o.indexOf("L"), h: tr("release() came <b>before</b> park(): the waiting car took the bay, and you squeezed in as a 4th car."), sub: tr("Give the permit back only after the work, in finally.") };
    if (o.includes("L") && o.includes("F")) return { ok: false, err: o.indexOf("L"), h: tr("Two <b>release()</b> calls: whenever park() doesn't throw, both run and permits go above what the semaphore started with."), sub: tr("Release once, in finally.") };
    if (!releases) return { ok: false, err: iP, h: tr("park() threw, so no release() ran: the permit is <b>leaked</b>. The waiting car waits forever."), sub: tr("Put release() in finally, so it runs even after an exception.") };
    return { ok: true, h: tr("park() threw, but <b>finally</b> still gave the permit back, and the waiting car drove in."), sub: tr("acquire() before <code>try</code>, release() in finally: every way out returns the permit.") };
  }
});

/* ── Week 9 build: countDown() in finally ── lesson "latch". Worker 3's doWork() throws on this run, on purpose. */
SCENES.W9b = buildKit({
  head: "// each of the 3 workers runs:",
  max: 5,
  crates: [["W", "doWork();   // may throw"], ["F", "} finally { latch.countDown(); }"], ["A", "latch.await();"], ["T", "try {"], ["D", "latch.countDown();"]],
  intro: (tr) => [tr("Build the code each of 3 workers runs. <b>main</b> waits in <b>await()</b> until the count is 0."), tr("On this run, worker 3's doWork() throws an exception.")],
  stage(c) { return { ws: [[-3, -3.3], [0, -4.7], [3, -3.3]].map(   // the middle worker stands back, so the name tags don't touch
      ([x, z], i) => c.thread([0x14b8a6, 0xf59e0b, 0xef6f6c][i], x, z, .85)), Te: c.thread(0x6d5bd0, 4.6, -1) }; },
  stageReset(c, st) {
    const { ws, Te } = st.actors; ws.forEach((w, i) => { w.at(...[[-3, -3.3], [0, -4.7], [3, -3.3]][i]); w.fall(false); w.name = tr0(c, "worker {0}", i + 1); w.tag(null); });
    Te.at(4.6, -1); Te.name = "main"; Te.tag("await()"); c.stat("<span>count = <b>3</b></span>");
  },
  async run(c, st, o, k) {
    const { tr } = c, { ws, Te } = st.actors, sh = tryShape(o, "T", "F");
    if (!sh.ok) return { ok: false, err: sh.err, h: tryMsg(tr, sh.why), sub: tr("try { … } finally { … } comes as a pair, in that order.") };
    let count = 3;
    const show = () => c.stat(`<span>count = <b>${count}</b></span>`);
    const down = (w) => { if (count > 0) count--; show(); w.tag("countDown() → " + count, 2.5); if (count === 0) Te.tag(tr("await() returned!"), 9999); };
    const one = async (w, n, lag) => {
      await k.wait(lag);
      for (let i = 0; i < o.length; i++) {
        const id = o[i]; if (n === 0) k.hl(i);
        if (id === "T") await k.wait(.3);
        if (id === "W") {
          await k.work(w, 1.6, (f) => `doWork() ${Math.round(f * 100)}%`);
          if (n === 2) { w.fall(true); w.tag("💥 " + tr("exception!"), 9999); if (sh.f > i && sh.t < i) { i = sh.f - 1; continue; } return; }
        }
        if (id === "D" || id === "F") { down(w); await k.wait(.3); if (n === 2 && id === "F" && sh.f > o.indexOf("W") && w.fallen) return; }
        if (id === "A") { if (count > 0) { w.tag(tr("await(): stuck waiting"), 9999); return; } }
        if (n === 0) k.unhl(i);
      }
    };
    await Promise.all(ws.map((w, n) => one(w, n, n * .5)));
    await k.wait(.8);
    const iW = o.indexOf("W"), iD = o.indexOf("D");
    if (o.includes("A")) return { ok: false, err: o.indexOf("A"), h: tr("A worker called <b>await()</b>: await() is main's call."), sub: count ? tr("Workers that wait for 0 before counting down can block forever.") : tr("Workers count down. The thread that needs everyone finished waits.") };
    if (!o.includes("D") && !o.includes("F")) return { ok: false, h: tr("No <b>countDown()</b>: the count stays at 3 and main waits forever."), sub: "" };
    if (iW < 0) return { ok: false, h: tr("There's no doWork(): the workers counted down without doing anything."), sub: "" };
    if (o.includes("D") && o.includes("F")) return { ok: false, err: iD, h: tr("countDown() <b>twice</b> per worker: the count hit 0 before all the work was done."), sub: tr("Count down once, in finally.") };
    if (iD >= 0 && iD < iW) return { ok: false, err: iD, h: tr("countDown() came <b>before</b> doWork(): main went on while the work was still running."), sub: tr("Count down after the work, in finally.") };
    if (count > 0) return { ok: false, err: iD, h: tr("Worker 3 threw before countDown(), so the count is stuck at <b>{0}</b>. main waits forever.", count), sub: tr("Put countDown() in finally, so it runs even after an exception.") };
    return { ok: true, h: tr("Worker 3 threw, but <b>finally</b> still counted down: the count reached 0 and await() returned."), sub: tr("Always countDown() in finally.") };
  }
});
function tr0(c, s, ...a) { return c.tr(s, ...a); }
})();
