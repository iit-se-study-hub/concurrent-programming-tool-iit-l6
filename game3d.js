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
  const stepNames = SC.steps(tr);
  host.innerHTML = `<div class="gw" tabindex="0" aria-label="${tr("3D street. Move with WASD or the arrow keys.")}">
    <div class="gw-top"><div class="gw-pill gw-steps">${stepNames.map((s, i) => `<i>${i + 1}</i><span>${s}</span>`).join("")}</div>
      <div class="gw-pill gw-stat"></div>
      <div class="gw-btns"><button type="button" class="btn sm gw-restart">↺ ${tr("Restart")}</button><button type="button" class="btn sm gw-fs" aria-label="${tr("Full screen")}" title="${tr("Full screen")}">⛶</button></div></div>
    <div class="gw-pill gw-msg" role="status" aria-live="polite"></div>
    <div class="gw-joy" aria-hidden="true"><i></i></div></div>`;
  const W = host.querySelector(".gw"), q = (s) => W.querySelector(s);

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
  const label = (text, x, y, z, cls = "") => { const el = document.createElement("div"); el.className = "gw-lbl " + cls; el.innerHTML = text; W.appendChild(el); const L = { el, p: V(x, z, y), show: true, set(t) { el.innerHTML = t; } }; labels.push(L); return L; };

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
      tag(text, secs) { if (text == null) { T.keep = false; T.until = 0; return; } tag.innerHTML = text; T.keep = secs == null; T.until = S.t + (secs || 0); },
      go(x2, z2, speed = 4, then) { T.goal = { to: V(x2, z2), speed, then }; },
      path(pts, speed = 4, then) { const [p, ...rest] = pts; if (!p) { if (then) then(); return; } T.go(p[0], p[1], speed, () => T.path(rest, speed, then)); },
      work(secs, lbl, then) { T.job = { T: secs, f: 0, label: lbl, then }; },
      show(b) { g.visible = b; },
      fall(b) { body.rotation.x = b ? Math.PI / 2.2 : 0; body.position.z = b ? .5 : 0; T.fallen = b; } };
    threads.push(T); return T;
  };
  const A = thread(0x4f46e5, 0, 8);   // you

  /* messages and the top bar */
  const say = (h, sub, kind) => { const m = q(".gw-msg"); m.className = "gw-pill gw-msg" + (kind ? " " + kind : ""); m.innerHTML = h + (sub ? `<small>${sub}</small>` : ""); };
  const stat = (h) => { const s = q(".gw-stat"); s.innerHTML = h; s.hidden = !h; };
  const setSteps = () => q(".gw-steps").querySelectorAll("i").forEach((el, i) => { const n = i + 1, ok = n < S.step || S.won; el.className = ok ? "ok" : n === S.step ? "on" : ""; el.textContent = ok ? "✓" : n; });

  /* timers that die with a restart */
  let timers = [];
  const after = (secs, fn) => timers.push({ at: S.t + secs, fn, gen: S.gen });

  const ctx = { THREE, tr, RM, sc, V, mat, add, box, wall, house, tree, WALLS, board, label, zone, thread, A, say, stat, after, get S() { return S; } };
  ctx.stepDone = (kind, h, sub) => {
    if (S.step < stepNames.length) {
      say(h, (sub || "") + ` <button type="button" class="btn primary sm gw-next">${tr("Next step")} →</button>`, kind);
      q(".gw-next").onclick = () => { reset(S.step + 1); W.focus({ preventScroll: true }); };
    } else {
      S.won = true; setSteps();
      say(h, (sub || "") + ` <button type="button" class="btn sm gw-again">${tr("Play again")}</button>`, "good");
      q(".gw-again").onclick = () => { reset(1); W.focus({ preventScroll: true }); };
      if (o.onDone) o.onDone();
    }
  };
  ctx.bump = (msg, sub) => { if (S.t - S.blockedAt > 2.5) { S.blockedAt = S.t; say(msg, sub, "bad"); } };

  const st = SC.build(ctx);   // the scene's own objects and state
  function reset(step) {
    S = { step, t: 0, gen: S.gen + 1, won: false, blockedAt: -9 }; timers = [];
    for (const T of threads) { T.goal = null; T.job = null; T.frozen = false; T.keep = false; T.until = 0; T.fall(false); T.show(true); }
    A.at(...(SC.start || [0, 8])); A.g.rotation.y = Math.PI;
    setSteps(); stat(""); SC.reset(ctx, st, step);
  }

  /* input: keys while the scene has focus, joystick on touch screens */
  const keys = new Set(), MOVE = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];
  W.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if (!MOVE.includes(k) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); keys.add(k); });
  W.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  W.addEventListener("focusout", (e) => { if (!W.contains(e.relatedTarget)) keys.clear(); });
  renderer.domElement.addEventListener("pointerdown", () => W.focus({ preventScroll: true }));
  const joy = q(".gw-joy"), knob = joy.querySelector("i"), jv = { x: 0, y: 0 }; let jid = null;
  const joyMove = (e) => { const r = joy.getBoundingClientRect(), R = r.width / 2 - 10; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; } jv.x = dx / R; jv.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  joy.addEventListener("pointerdown", (e) => { jid = e.pointerId; joy.setPointerCapture(jid); joyMove(e); e.preventDefault(); });
  joy.addEventListener("pointermove", (e) => { if (e.pointerId === jid) joyMove(e); });
  const joyEnd = (e) => { if (e.pointerId !== jid) return; jid = null; jv.x = jv.y = 0; knob.style.transform = ""; };
  joy.addEventListener("pointerup", joyEnd); joy.addEventListener("pointercancel", joyEnd);
  q(".gw-restart").onclick = () => { reset(1); W.focus({ preventScroll: true }); };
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
  function frame() {
    if (!alive) return;
    const dt = Math.min(clock.getDelta(), .05); S.t += dt;
    const gen = S.gen; for (const tm of timers.slice()) if (tm.gen === gen && S.t >= tm.at) { timers.splice(timers.indexOf(tm), 1); tm.fn(); }
    let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + jv.x;
    let iz = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0) + jv.y;
    const im = Math.hypot(ix, iz); if (im > 1) { ix /= im; iz /= im; }
    const pA = A.g.position;
    for (const T of threads) {
      if (T.job) { T.job.f += dt / T.job.T; const f = Math.min(1, T.job.f); if (T.job.label) { T.tagEl.innerHTML = T.job.label(f); T.keep = true; } if (T.job.f >= 1) { const j = T.job; T.job = null; T.keep = false; T.until = S.t + 2.5; if (j.then) j.then(); } }
      if (T.goal) stepGoal(T, dt);
      else if (T === A && !A.job && !A.frozen && im > .05) {
        const prev = pA.clone(); pA.x += ix * 5.2 * dt; pA.z += iz * 5.2 * dt; collide(pA);
        const why = SC.blocks && SC.blocks(ctx, st, pA, prev); if (why) { pA.copy(prev); ctx.bump(why[0], why[1]); }
        face(A, ix, iz, dt); animate(A, true, dt);
      } else animate(T, false, dt);
    }
    if (SC.update) SC.update(ctx, st, dt);
    for (const Z of zones) if (Z.on) Z.ring.material.opacity = RM ? .8 : .55 + Math.sin(S.t * 4) * .25;
    camPos.lerp(v3.set(pA.x * .9, 9.5, pA.z + 10.5), Math.min(1, dt * 4)); camera.position.copy(camPos); camera.lookAt(pA.x * .9, .8, pA.z - 2);
    renderer.render(sc, camera);
    for (const T of threads) {
      const vis = T.g.visible, [x, y, z] = scr(T.g.position, 2.35 * T.s);
      T.tagEl.style.left = x + "px"; T.tagEl.style.top = y + "px"; T.tagEl.classList.toggle("hide", !vis || z > 1 || !(T.keep || T.until > S.t));
      if (T.job && vis) { const [bx, by] = scr(T.g.position, -.1); T.barEl.style.display = ""; T.barEl.style.left = bx + "px"; T.barEl.style.top = by + "px"; T.barEl.firstChild.style.width = Math.min(100, T.job.f * 100) + "%"; } else T.barEl.style.display = "none";
    }
    for (const L of labels) { const [x, y, z] = scr(L.p, L.p.y); L.el.style.left = x + "px"; L.el.style.top = y + "px"; L.el.classList.toggle("hide", !L.show || z > 1 || x < -40 || x > w + 40); }
    raf = requestAnimationFrame(frame);
  }

  const size = () => { w = Math.max(1, W.clientWidth); h = Math.max(1, W.clientHeight); renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(W); size();
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && alive && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } else if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; } });
  reset(1); io.observe(W); raf = requestAnimationFrame(frame);
  W.focus({ preventScroll: true });

  return {
    stop() {
      alive = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect();
      if (document.fullscreenElement === W) document.exitFullscreen().catch(() => {});
      sc.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss();
    },
    _ctx: ctx, _st: st, _A: A   // for testing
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
        if (c.S.step === 2 && st.rivalUsed && !st.warned) { st.warned = true; c.say(tr("Full again! The other producer got the lock first and filled the box."), tr("With <b>if</b> you would now push a second letter into a full box. <b>while (full) wait();</b> sends you back to sleep."), "bad"); }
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
  steps: (tr) => [tr("acquire() at 0 permits"), tr("Leave with release()")],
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
    c.label(tr("barrier: acquire()"), 0, 1.7, -2.2); st.lRel = c.label(tr("exit: release() in finally"), 3.4, 1.3, -4.3); st.lLeak = c.label(tr("exit: return early (no release)"), -3.4, 1.3, -4.3, "bad");
    return st;
  },
  draw(st) { st.board.draw("new Semaphore(3)", "permits: " + st.permits, "acquire() · release()"); },
  inPark: (p) => p.x > -5 && p.x < 5 && p.z < -2.6 && p.z > -9,
  reset(c, st, step) {
    const { tr, A } = c;
    Object.assign(st, { permits: 0, aPermit: step === 2, aWait: false, leaked: false, freed: false, done: false });
    st.cars.forEach((t, i) => { t.at([-3, 0, 3][i], -7.6); t.g.rotation.y = Math.PI; });
    st.Wt.show(step === 2); st.Wt.at(1.4, -.4); st.Wt.g.rotation.y = Math.PI;
    st.rel.show(step === 2); st.leak.show(step === 2); st.lRel.show = st.lLeak.show = step === 2; st.arm.rotation.z = 0;
    if (step === 2) { st.cars[1].show(false); A.at(0, -7.6); st.Wt.tag(tr("acquire(): waiting (0 permits)")); }
    this.draw(st);
    if (step === 1) c.say(tr("Three cars are inside and <b>permits = 0</b>. Walk to the barrier and call <b>acquire()</b>."), tr("A semaphore with 3 permits lets at most 3 threads in. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("You're parked with a permit, and another car waits at the barrier. Leave by one of the two exits."), tr("Which exit lets the waiting car in?"));
  },
  blocks(c, st, p, prev) { if (!this.inPark(prev) && this.inPark(p) && !st.aPermit) return [c.tr("No permit: call <b>acquire()</b> at the barrier first."), c.tr("permits = 0 means wait.")]; },
  update(c, st, dt) {
    const { tr, A } = c, p = A.g.position, step = c.S.step;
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
    st.workers.forEach((w, i) => { w.show(i < st.threads); if (i < st.threads) w.tag(c.tr("Thread-{0}: busy", i), 9999); });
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
  steps: (tr) => [tr("Count down to 0"), tr("countDown() in finally")],
  start: [0, 9],
  build(c) {
    const { tr, THREE } = c;
    const bus = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.2, 2.4), c.mat(0xf5b301)); body.position.y = 1.5; body.castShadow = true; bus.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(5, .7, 2.45), c.mat(0x9fd3f5)); win.position.y = 1.9; bus.add(win);
    for (const [x, z] of [[-1.8, 1.2], [1.8, 1.2], [-1.8, -1.2], [1.8, -1.2]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .3, 16).rotateX(Math.PI / 2), c.mat(0x333333)); wh.position.set(x, .45, z); bus.add(wh); }
    bus.position.set(0, 0, -7); c.sc.add(bus); c.WALLS.push([0, -7, 3.2, 1.6]);
    const st = { bus, board: c.board(-7, 3.8, -7, 3.8, 1.9), door: c.zone(1.4, -4.8, 1.1, 0x4f46e5), fix: c.zone(5, -1, 1.1, 0x0f9d6b),
      teacher: c.thread(0xef6f6c, -2.6, -4.6), S1: c.thread(0x14b8a6, -9, 3), S2: c.thread(0xf59e0b, 9, 2) };
    c.label(tr("bus door: countDown()"), 1.4, 1.2, -4.8); st.lblFix = c.label(tr("add finally { countDown(); }"), 5, 1.4, -1);
    return st;
  },
  draw(st) { st.board.draw("new CountDownLatch(3)", "count: " + st.count, st.count ? "teacher: await()" : "await() returns"); },
  reset(c, st, step) {
    const { tr } = c;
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
  update(c, st, dt) {
    const { tr, A } = c, p = A.g.position;
    if (!st.aDown && st.door.has(p)) { st.aDown = true; this.down(c, st, A); if (st.count) c.say(tr("You counted down to {0} and can keep running.", st.count), c.S.step === 2 ? tr("Wait and watch the other students.") : tr("The others are on their way.")); }
    if (c.S.step === 2 && st.fallen && !st.fixed && st.fix.has(p)) { st.fixed = true; st.fix.show(false); st.lblFix.show = false; st.S2.tag("finally { countDown(); }", 3); this.down(c, st, st.S2); }
    if (st.gone && st.count === 0 && st.bus.position.x < 30) st.bus.position.x += dt * 5;
  }
};

/* ── Week 10: ConcurrentHashMap ── lesson "chm": Hashtable / synchronizedMap use one lock for the whole map, so every
   caller queues; ConcurrentHashMap locks only the bucket being written, so writers on different buckets work at once. */
SCENES.W10 = {
  steps: (tr) => [tr("Hashtable: one lock"), tr("ConcurrentHashMap")],
  start: [0, 6],
  build(c) {
    const { tr, THREE } = c, fence = 0x9aa3b5;
    c.wall(-7.2, -5.6, .3, 6, .8, fence); c.wall(7.2, -5.6, .3, 6, .8, fence); c.wall(0, -8.8, 14.6, .3, .8, fence);
    c.wall(-4.3, -2.6, 5.8, .3, .8, fence); c.wall(4.3, -2.6, 5.8, .3, .8, fence);
    const xs = [-4.8, -1.6, 1.6, 4.8], cols = [0xfde2c8, 0xd9e4fb, 0xe9f6e1, 0xfff1c9];
    xs.forEach((x, i) => { c.box(2.2, 1.2, 1, cols[i], x, .6, -7.6); c.WALLS.push([x, -7.6, 1.55, .95]); c.label("bucket " + i, x, 1.9, -7.6, "code"); });
    const st = { buckets: xs.map((x) => c.zone(x, -5.6, .9, 0x4f46e5)), B: c.thread(0xf59e0b, 4.8, -5.6), board: c.board(-10, 3.6, -4, 4, 2) };
    st.gate = c.add(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0464e, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }), 0, 1.1, -2.6, false);
    st.lblGate = c.label(tr("one lock for the whole map"), 0, 2.6, -2.6, "bad");
    return st;
  },
  inMarket: (p) => p.x > -7 && p.x < 7 && p.z < -2.7 && p.z > -8.6,
  reset(c, st, step) {
    const { tr } = c;
    Object.assign(st, { holder: step === 1 ? "B" : null, aDone: false, bDone: false, done: false });
    st.buckets.forEach((z, i) => { z.show(i === 0 || i === 3); z.color(i === 0 ? 0x4f46e5 : 0xf59e0b); });
    st.lblGate.show = step === 1; st.lblGate.set(tr("one lock for the whole map")); st.gate.visible = step === 1;
    st.board.draw(step === 1 ? "Hashtable" : "ConcurrentHashMap", step === 1 ? "1 lock" : "lock per bucket", "you: put(apple) → bucket 0");
    const B = st.B; B.at(4.8, -5.6); B.g.rotation.y = Math.PI;
    B.work(step === 1 ? 5 : 6, (f) => `put(pear) → bucket 3 ${Math.round(f * 100)}%`, () => {
      st.bDone = true; B.tag("✓ pear", 2);
      if (c.S.step === 1) B.path([[1.6, -4], [0, -2.6], [2.5, 1]], 4, () => { st.holder = null; st.gate.visible = false; st.lblGate.set(tr("lock free")); c.say(tr("Thread B left and released the map's lock. Now go in."), tr("put(apple) into bucket 0.")); });
      else this.check(c, st);
    });
    if (step === 1) c.say(tr("Put <b>apple</b> into bucket 0. Thread B is already writing <b>pear</b> into bucket 3."), tr("This map is a Hashtable: one lock for the whole map. Move with WASD or the arrow keys, or the joystick on a phone."));
    else c.say(tr("Same job, now with a <b>ConcurrentHashMap</b>. Thread B is writing into bucket 3 again."), tr("Each bucket has its own lock."));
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
    const { A } = c, p = A.g.position;
    if (c.S.step === 1 && st.holder === null && this.inMarket(p)) st.holder = "A";
    if (!st.aDone && !A.job && st.buckets[0].has(p)) A.work(1.6, (f) => `put(apple) → bucket 0 ${Math.round(f * 100)}%`, () => { st.aDone = true; A.tag("✓ apple", 2); this.check(c, st); });
  }
};
})();
