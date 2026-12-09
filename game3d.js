/* Game tab: walkable 3D scenes ("Walk it in 3D"). game.js loads this file only when a 3D scene opens, and this file
   loads Three.js (vendor/, MIT) only then too, so nothing else on the site gets heavier.
   window.CP_GAME3D.mount(host, { tr, rm, onDone }) → Promise<{ stop }>.
   Week 2 scene: you are Thread A. count++ is read, add 1, write.
   Step 1, no lock: Thread B reads count before you write, both write 1, one update is lost.
   Step 2, synchronized: only the thread holding the lock's key may stand at the counter; the other waits; count ends at 2.
   Everything happens by walking: no pop-up panels. Keys work while the scene has focus; phones get a joystick. */
(() => {
const THREE_URL = new URL("vendor/three.module.min.js", document.baseURI).href;
let threeP = null;

window.CP_GAME3D = {
  mount(host, o) {
    if (!threeP) threeP = import(THREE_URL);
    return threeP.then((THREE) => (window.CP_GAME3D.last = scene(THREE, host, o)));
  }
};

function scene(THREE, host, o) {
  const tr = o.tr, RM = !!o.rm;
  host.innerHTML = `<div class="gw" tabindex="0" aria-label="${tr("3D street. Move with WASD or the arrow keys.")}">
    <div class="gw-top"><div class="gw-pill gw-steps"><i class="on">1</i><span>${tr("Without a lock")}</span><i>2</i><span>${tr("With synchronized")}</span></div>
      <div class="gw-pill gw-stat"><span>count = <b class="gw-cnt">0</b></span><span class="gw-key"></span></div>
      <div class="gw-btns"><button type="button" class="btn sm gw-restart">↺ ${tr("Restart")}</button><button type="button" class="btn sm gw-fs" aria-label="${tr("Full screen")}" title="${tr("Full screen")}">⛶</button></div></div>
    <div class="gw-pill gw-msg" role="status" aria-live="polite"></div>
    <div class="gw-joy" aria-hidden="true"><i></i></div>
    <div class="gw-tag a"></div><div class="gw-tag b"></div><div class="gw-bar a"><i></i></div><div class="gw-bar b"><i></i></div></div>`;
  const W = host.querySelector(".gw"), q = (s) => W.querySelector(s);

  /* ── Scene ── */
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  W.prepend(renderer.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0xcfe6f5); sc.fog = new THREE.Fog(0xcfe6f5, 28, 55);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x9fb7a0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(8, 16, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 }); sc.add(sun);
  const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...x });
  const add = (geo, m, x, y, z, shadow = true) => { const ob = new THREE.Mesh(geo, m); ob.position.set(x, y, z); ob.castShadow = shadow; ob.receiveShadow = true; sc.add(ob); return ob; };

  add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), mat(0xa8d5a0), 0, 0, 0, false);
  add(new THREE.PlaneGeometry(8, 60).rotateX(-Math.PI / 2), mat(0xe9e2d4), 0, .01, 0, false);
  add(new THREE.PlaneGeometry(40, 7).rotateX(-Math.PI / 2), mat(0xe9e2d4), 0, .011, 3, false);
  const WALLS = [];   // [x, z, halfW, halfD]: where threads cannot walk
  const house = (x, z, w, d, h, c, roof) => {
    add(new THREE.BoxGeometry(w, h, d), mat(c), x, h / 2, z);
    const r = add(new THREE.ConeGeometry(Math.max(w, d) * .75, 1.6, 4), mat(roof), x, h + .8, z); r.rotation.y = Math.PI / 4;
    WALLS.push([x, z, w / 2 + .45, d / 2 + .45]);
  };
  house(-10, -8, 5, 4, 3, 0xfde2c8, 0xe0715a); house(10, -8, 5, 4, 3.5, 0xd9e4fb, 0x5865c9); house(-11, 9, 4, 4, 2.6, 0xe9f6e1, 0x3f9e6b);
  house(11, 10, 5, 4, 3, 0xfff1c9, 0xd69a2a); house(-16, 0, 3, 5, 2.4, 0xf3dbe9, 0xb4528a); house(16, 1, 3, 5, 2.8, 0xdff3f6, 0x2d8a9a);
  for (const [x, z] of [[-6, -13], [6, -14], [-14, 6], [14, -3], [-5, 13], [6, 14], [-18, -9], [18, 12]]) {
    add(new THREE.CylinderGeometry(.18, .25, 1.2), mat(0x8b5e3c), x, .6, z); add(new THREE.ConeGeometry(1.1, 2.4, 8), mat(0x3f9e6b), x, 2.3, z); WALLS.push([x, z, .7, .7]);
  }

  /* The shared counter, its board, and the ring where a thread does count++ */
  const BOOTH = new THREE.Vector3(0, 0, -6), ZONE = new THREE.Vector3(0, 0, -3.6), ZR = 1.3;
  add(new THREE.BoxGeometry(4.4, 1.1, 1.4), mat(0x6d5bd0), BOOTH.x, .55, BOOTH.z); WALLS.push([BOOTH.x, BOOTH.z, 2.6, 1.1]);
  add(new THREE.BoxGeometry(.25, 3.4, .25), mat(0x3b3486), -2, 1.7, BOOTH.z - .5); add(new THREE.BoxGeometry(.25, 3.4, .25), mat(0x3b3486), 2, 1.7, BOOTH.z - .5);
  const boardCv = document.createElement("canvas"); boardCv.width = 512; boardCv.height = 256;
  const boardTx = new THREE.CanvasTexture(boardCv); boardTx.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshBasicMaterial({ map: boardTx }), BOOTH.x, 4.1, BOOTH.z - .38, false);
  const drawBoard = (n, sub) => {
    const g = boardCv.getContext("2d"); g.fillStyle = "#1d2433"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#6d5bd0"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242);
    g.textAlign = "center"; g.fillStyle = "#c7c2ff"; g.font = "600 38px Consolas, monospace"; g.fillText("shared int count", 256, 62);
    g.fillStyle = "#fff"; g.font = "700 120px Consolas, monospace"; g.fillText(String(n), 256, 180);
    g.fillStyle = "#ffd27a"; g.font = "600 28px Segoe UI, Nirmala UI, sans-serif"; g.fillText(sub || "", 256, 228); boardTx.needsUpdate = true;
  };
  const ring = add(new THREE.RingGeometry(ZR - .12, ZR, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4f46e5, transparent: true, opacity: .8 }), ZONE.x, .03, ZONE.z, false);
  const gate = add(new THREE.CylinderGeometry(ZR, ZR, 2.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0464e, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), ZONE.x, 1.1, ZONE.z, false);

  /* The lock's key on its stand (step 2) */
  const STAND = new THREE.Vector3(-6, 0, 2);
  add(new THREE.CylinderGeometry(.5, .6, 1, 20), mat(0xb9c0cf), STAND.x, .5, STAND.z);
  const gold = mat(0xf5b301, { metalness: .6, roughness: .3 }), key = new THREE.Group();
  key.add(new THREE.Mesh(new THREE.TorusGeometry(.22, .07, 10, 24), gold));
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(.09, .6, .09), gold); shaft.position.y = -.48; key.add(shaft);
  const bit = new THREE.Mesh(new THREE.BoxGeometry(.2, .08, .09), gold); bit.position.set(.12, -.7, 0); key.add(bit);
  key.traverse((m) => m.castShadow = true); sc.add(key);
  const keyGlow = add(new THREE.RingGeometry(.75, .95, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5b301, transparent: true, opacity: .7 }), STAND.x, 1.02, STAND.z, false);

  /* The two threads */
  const thread = (color, x, z) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.42, .7, 6, 16), mat(color)); body.position.y = .8; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 16), mat(0xffe2c4)); head.position.y = 1.62; head.castShadow = true;
    const eyeM = mat(0x1d2433); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeM); e.position.set(s * .12, 1.66, .3); g.add(e); }
    g.add(body, head); g.position.set(x, 0, z); sc.add(g); return { g, body, walk: 0 };
  };
  const HOME_A = new THREE.Vector3(0, 0, 9), HOME_B = new THREE.Vector3(3.4, 0, 4), WAIT_B = new THREE.Vector3(2.6, 0, -2.4);
  const A = thread(0x4f46e5, HOME_A.x, HOME_A.z), B = thread(0xf59e0b, HOME_B.x, HOME_B.z);
  const tagA = q(".gw-tag.a"), tagB = q(".gw-tag.b"), barA = q(".gw-bar.a"), barB = q(".gw-bar.b");

  /* ── State ── */
  let S;
  const say = (h, sub, kind) => { const m = q(".gw-msg"); m.className = "gw-pill gw-msg" + (kind ? " " + kind : ""); m.innerHTML = h + (sub ? `<small>${sub}</small>` : ""); };
  const upd = () => { q(".gw-cnt").textContent = S.count; q(".gw-key").textContent = "🔑 " + (S.keyAt === "stand" ? tr("on the stand") : S.keyAt === "A" ? tr("Thread A (you)") : tr("Thread B")); q(".gw-key").hidden = S.step === 1; };
  const setSteps = () => { const i = q(".gw-steps").querySelectorAll("i"); i[0].className = S.step === 1 ? "on" : "ok"; i[0].textContent = S.step === 1 ? "1" : "✓"; i[1].className = S.step === 2 ? (S.done ? "ok" : "on") : ""; i[1].textContent = S.step === 2 && S.done ? "✓" : "2"; };
  function reset(step) {
    S = { step, count: 0, keyAt: "stand", aOp: null, bOp: null, bMode: "home", done: false, aDone: false, t: 0, blocked: -9, aShow: 0, bShow: 0 };
    A.g.position.copy(HOME_A); A.g.rotation.y = Math.PI; B.g.position.copy(HOME_B); B.g.rotation.y = -Math.PI / 2;
    setSteps(); upd(); drawBoard(0, step === 1 ? "count++ = read, add 1, write" : "synchronized: key holder only");
    if (step === 1) say(tr("Walk into the ring in front of the counter to do <b>count++</b>."), tr("Thread B wants to do count++ too. Move with WASD or the arrow keys, or the joystick on a phone."));
    else say(tr("Now with <b>synchronized</b>: pick up the 🔑 lock first, then do count++."), tr("Only the thread holding the key may stand in the ring. The other one waits."));
  }

  /* count++ in three timed steps: read, add 1, write */
  const OP_T = 1.8;
  const startOp = () => ({ t: 0, read: S.count });
  const stepOp = (op, dt, tag) => {
    op.t += dt;
    if (op.t < .9) tag.textContent = `read count → ${op.read}`;
    else if (op.t < OP_T) tag.textContent = `add 1 → ${op.read + 1}`;
    else { S.count = op.read + 1; tag.textContent = `write count = ${S.count}`; upd(); return true; }
    return false;
  };

  /* ── Input: keys while the scene has focus, joystick on touch screens ── */
  const keys = new Set(), MOVE = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];
  W.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if (!MOVE.includes(k)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); keys.add(k); });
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
  const fsBtn = q(".gw-fs");
  if (!W.requestFullscreen) fsBtn.hidden = true;
  fsBtn.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else W.requestFullscreen().catch(() => {}); W.focus({ preventScroll: true }); };

  /* ── Movement ── */
  const collide = (p) => {
    p.x = Math.max(-24, Math.min(24, p.x)); p.z = Math.max(-20, Math.min(20, p.z));
    for (const [x, z, hw, hd] of WALLS) { const dx = p.x - x, dz = p.z - z; if (Math.abs(dx) < hw && Math.abs(dz) < hd) { if (hw - Math.abs(dx) < hd - Math.abs(dz)) p.x = x + Math.sign(dx || 1) * hw; else p.z = z + Math.sign(dz || 1) * hd; } }
  };
  const animate = (t, moving, dt) => { t.walk += moving ? dt * 10 : 0; t.body.position.y = .8 + (moving && !RM ? Math.abs(Math.sin(t.walk)) * .12 : 0); t.body.rotation.z = moving && !RM ? Math.sin(t.walk) * .06 : 0; };
  const face = (t, dx, dz, dt) => { if (Math.hypot(dx, dz) < 1e-3) return; let d = Math.atan2(dx, dz) - t.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); t.g.rotation.y += d * Math.min(1, dt * 12); };
  const walkTo = (t, target, speed, dt) => { const d = new THREE.Vector3().subVectors(target, t.g.position); d.y = 0; const L = d.length(); if (L < .05) { animate(t, false, dt); return true; } t.g.position.addScaledVector(d.normalize(), Math.min(L, speed * dt)); face(t, d.x, d.z, dt); animate(t, true, dt); return false; };
  const inZone = (p) => Math.hypot(p.x - ZONE.x, p.z - ZONE.z) < ZR;

  /* ── Loop ── */
  const clock = new THREE.Clock(), camPos = new THREE.Vector3(0, 9, 19), tmp = new THREE.Vector3(), v3 = new THREE.Vector3();
  let raf = 0, alive = true, w = 1, h = 1;
  function frame() {
    if (!alive) return;
    const dt = Math.min(clock.getDelta(), .05); S.t += dt;
    let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + jv.x;
    let iz = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0) + jv.y;
    const im = Math.hypot(ix, iz); if (im > 1) { ix /= im; iz /= im; }
    const pA = A.g.position;
    if (!S.aOp && im > .05) {
      const prev = pA.clone(); pA.x += ix * 5.2 * dt; pA.z += iz * 5.2 * dt; collide(pA);
      if (S.step === 2 && !S.done && inZone(pA) && S.keyAt !== "A") {   // synchronized: the ring is for the key holder only
        pA.copy(prev);
        if (S.t - S.blocked > 2.5) { S.blocked = S.t; say(S.keyAt === "B" ? tr("Thread B holds the lock. <b>Wait</b> until it gives the key back.") : tr("🔒 Locked. Pick up the <b>key</b> from the stand first."), tr("synchronized lets one thread at a time into the critical section."), "bad"); }
      }
      face(A, ix, iz, dt); animate(A, true, dt);
    } else animate(A, false, dt);

    if (S.step === 2 && !S.done && S.keyAt === "stand" && Math.hypot(pA.x - STAND.x, pA.z - STAND.z) < 1.3) { S.keyAt = "A"; upd(); say(tr("You hold the lock. Walk into the ring to do count++."), tr("Thread B now has to wait at the ring.")); }
    if (!S.aOp && !S.aDone && inZone(pA) && (S.step === 1 || S.keyAt === "A")) {
      S.aOp = startOp(); if (S.bMode === "home") S.bMode = S.step === 1 ? "rush" : "wait";
      if (S.step === 1) say(tr("You read count = {0}…", S.count), tr("Look: Thread B walks in at the same moment."));
      else say(tr("Inside the lock: read, add, write."), tr("Thread B waits outside the ring."));
    }
    if (S.aOp && stepOp(S.aOp, dt, tagA)) {
      S.aOp = null; S.aDone = true; S.aShow = S.t + 3; pA.z += 1.6;
      if (S.step === 2) { S.keyAt = "B"; upd(); S.bMode = "enter"; say(tr("You wrote count = {0} and gave the key back.", S.count), tr("Thread B takes the lock and does its count++.")); }
    }
    if (S.bMode === "rush") { if (walkTo(B, v3.set(.9, 0, -3.3), 6.5, dt)) { S.bMode = "op"; S.bOp = startOp(); } }
    else if (S.bMode === "wait") { walkTo(B, WAIT_B, 4, dt); tagB.textContent = tr("waiting for the lock…"); }
    else if (S.bMode === "enter") { if (walkTo(B, v3.set(.4, 0, -3.4), 4, dt)) { S.bMode = "op"; S.bOp = startOp(); } }
    else if (S.bMode === "op") { if (stepOp(S.bOp, dt, tagB)) { S.bOp = null; S.bMode = "after"; S.done = true; finish(); } }
    else animate(B, false, dt);

    const holder = S.keyAt === "A" ? A.g : S.keyAt === "B" ? B.g : null;
    if (holder) tmp.copy(holder.position).setY(2.7); else tmp.set(STAND.x, 1.9, STAND.z);
    key.position.lerp(tmp, Math.min(1, dt * 10)); if (!RM) key.rotation.y += dt * 2;
    key.visible = S.step === 2; keyGlow.visible = S.step === 2 && S.keyAt === "stand";
    gate.visible = S.step === 2 && S.keyAt !== "A" && !S.done;
    ring.material.color.set(S.step === 1 ? 0x4f46e5 : S.keyAt === "A" || S.done ? 0x0f9d6b : 0xe0464e);
    ring.material.opacity = RM ? .8 : .55 + Math.sin(S.t * 4) * .25;

    camPos.lerp(tmp.set(pA.x * .9, 9.5, pA.z + 10.5), Math.min(1, dt * 4)); camera.position.copy(camPos); camera.lookAt(pA.x * .9, .8, pA.z - 2);
    renderer.render(sc, camera);
    place(tagA, A.g, 2.35, !!S.aOp || S.aShow > S.t); place(tagB, B.g, 2.35, !!S.bOp || S.bMode === "wait" || S.bShow > S.t);
    bar(barA, A.g, S.aOp); bar(barB, B.g, S.bOp);
    raf = requestAnimationFrame(frame);
  }
  const toScreen = (g, y) => { const v = tmp.copy(g.position).setY(y).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; };
  const place = (el, g, y, show) => { const [x, yy, z] = toScreen(g, y); el.style.left = x + "px"; el.style.top = yy + "px"; el.classList.toggle("hide", !show || z > 1); };
  const bar = (el, g, op) => { el.style.display = op ? "" : "none"; if (!op) return; const [x, y] = toScreen(g, -.1); el.style.left = x + "px"; el.style.top = y + "px"; el.firstChild.style.width = Math.min(100, op.t / OP_T * 100) + "%"; };

  function finish() {
    S.aShow = S.bShow = S.t + 4;
    if (S.step === 1) {
      drawBoard(S.count, "two count++ … but only 1!");
      say(tr("<b>Lost update:</b> two threads each did count++, yet count = {0}.", S.count), tr("Both read 0 before either wrote.") + ` <button type="button" class="btn primary sm gw-next">${tr("Fix it with synchronized")} →</button>`, "bad");
      q(".gw-next").onclick = () => { reset(2); W.focus({ preventScroll: true }); };
    } else {
      S.keyAt = "stand"; upd(); setSteps(); drawBoard(S.count, "no update lost");
      say(tr("<b>count = {0}</b>. With the lock, Thread B read 1, not 0.", S.count), tr("synchronized makes read, add and write one step that no other thread can cut into.") + ` <button type="button" class="btn sm gw-again">${tr("Play again")}</button>`, "good");
      q(".gw-again").onclick = () => { reset(1); W.focus({ preventScroll: true }); };
      if (o.onDone) o.onDone();
    }
  }

  /* Size to the box it sits in (the Game tab, or full screen) */
  const size = () => { w = Math.max(1, W.clientWidth); h = Math.max(1, W.clientHeight); renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(W); size();
  /* Pause while the scene is scrolled out of view or the tab is hidden */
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
    _state: () => S, _A: A   // for testing
  };
}
})();
