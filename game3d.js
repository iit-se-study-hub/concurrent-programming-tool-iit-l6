/* CP Rehearsal Game, 3D "Thread Town" view. Loaded only by game.js with import("./game3d.js") when someone switches
   the Game to 3D; Three.js comes from vendor/ through the import map in index.html ("three" → ./vendor/three.module.min.js,
   Three.js r185, unmodified). Nothing here runs in 2D or in the other modes.
   This file: renderer, camera and its small orbit, one light rig, room loading/unloading, and the HTML layer on top of the
   canvas (station buttons, speech bubble, slide-up panel). All text is HTML; nothing is drawn as text in WebGL.
   Rooms live in game3d-rooms.js: build(scene, api) → { stations, play(script), reset(), dispose(), tick(dt) }. */
import * as THREE from "three";
import { ROOMS } from "./game3d-rooms.js";
export { ROOMS };

const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Theme colours from the site's CSS variables, so light, blue and OLED carry over. */
function palette() {
  const cs = getComputedStyle(document.documentElement), v = (n, d) => (cs.getPropertyValue(n).trim() || d);
  return { bg: v("--bg", "#f6f7fb"), surface: v("--surface", "#fff"), sunk: v("--sunk", "#eef0f5"), line: v("--line", "#d5d9e2"), fg: v("--fg", "#1b1f2a"),
    muted: v("--muted", "#667"), accent: v("--accent", "#2563eb"), good: v("--good", "#16a34a"), warn: v("--warn", "#d97706"), over: v("--over", "#dc2626") };
}
/* CSS colours can be any syntax (oklch, color-mix…): let the browser resolve them to rgb() first. */
const probe = document.createElement("span");
function toColor(css) {
  probe.style.color = ""; probe.style.color = css; if (!probe.isConnected) document.body.appendChild(probe);
  const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [128, 128, 128];
  return new THREE.Color(m[0] / 255, m[1] / 255, m[2] / 255).convertSRGBToLinear();
}

export function webglOk() {
  try { const c = document.createElement("canvas"); return !!(window.WebGL2RenderingContext && c.getContext("webgl2")) || !!c.getContext("webgl"); } catch (e) { return false; }
}

/* host: the element the 3D view lives in. ui: { onStation(id), tr } */
export function createWorld(host, ui) {
  const tr = ui.tr || ((s) => s);
  host.innerHTML = `<div class="g3">
    <div class="g3-stage"><canvas class="g3-canvas" aria-hidden="true"></canvas><div class="g3-labels" role="toolbar" aria-label="${tr("Stations in this room: arrow keys move, Enter opens")}"></div>
      <div class="g3-bubble" hidden></div>
      <div class="g3-hud"><div class="g3-hudl"></div><div class="g3-hudr"><button type="button" class="btn sm" data-g3="reset">${tr("Reset view")}</button><span class="budget g3-fps" aria-hidden="true"></span></div></div>
      <div class="g3-say" aria-live="polite"></div></div>
    <div class="g3-panel" hidden><div class="g3-panelbar"><button type="button" class="btn sm" data-g3="peek" aria-expanded="true">${tr("Show the room")}</button></div><div class="g3-panelin"></div></div></div>`;
  const root = host.firstElementChild, stage = root.querySelector(".g3-stage"), canvas = root.querySelector("canvas"), labels = root.querySelector(".g3-labels");
  const bubble = root.querySelector(".g3-bubble"), panel = root.querySelector(".g3-panel"), panelIn = root.querySelector(".g3-panelin"), say = root.querySelector(".g3-say");
  const hudL = root.querySelector(".g3-hudl"), fpsEl = root.querySelector(".g3-fps");
  const tagLayer = document.createElement("div"); tagLayer.className = "g3-tags"; stage.insertBefore(tagLayer, labels);
  let tags = [];

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch (e) { host.innerHTML = ""; return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

  /* One light rig for every room. */
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(6, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  scene.add(hemi, sun);

  /* Camera: a fixed three-quarter view from above; drag orbits a little, wheel or pinch zooms. */
  const home = { az: -0.55, el: 0.82, dist: 17, target: new THREE.Vector3(0, 0.6, 0) };
  const cam = { az: home.az, el: home.el, dist: home.dist, target: home.target.clone() };
  let camGoal = null;
  function placeCam() {
    const c = Math.cos(cam.el);
    camera.position.set(cam.target.x + cam.dist * c * Math.sin(cam.az), cam.target.y + cam.dist * Math.sin(cam.el), cam.target.z + cam.dist * c * Math.cos(cam.az));
    camera.lookAt(cam.target);
  }
  function lookAt(goal) {   /* fly (or cut, under reduced motion) */
    const g = { az: goal.az ?? cam.az, el: goal.el ?? cam.el, dist: goal.dist ?? cam.dist, target: (goal.target || cam.target).clone() };
    if (RM()) { Object.assign(cam, g); placeCam(); camGoal = null; return; }
    camGoal = { from: { az: cam.az, el: cam.el, dist: cam.dist, target: cam.target.clone() }, to: g, t: 0 };
  }
  const resetView = () => lookAt({ az: home.az, el: home.el, dist: home.dist, target: home.target });
  const pointers = new Map(); let pinch0 = 0, dragged = false;
  canvas.addEventListener("pointerdown", (e) => { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); dragged = false; if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    if (pointers.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.abs(dx) + Math.abs(dy) > 2) dragged = true;
      cam.az = Math.max(home.az - 0.7, Math.min(home.az + 0.7, cam.az - dx * 0.005));
      cam.el = Math.max(0.35, Math.min(1.25, cam.el + dy * 0.004)); camGoal = null; placeCam();
    } else if (pointers.size === 2) {
      p.x = e.clientX; p.y = e.clientY; const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0) { cam.dist = Math.max(9, Math.min(26, cam.dist * pinch0 / d)); pinch0 = d; placeCam(); dragged = true; }
      return;
    }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = (e) => { pointers.delete(e.pointerId); pinch0 = 0; };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); cam.dist = Math.max(9, Math.min(26, cam.dist * (1 + Math.sign(e.deltaY) * 0.08))); camGoal = null; placeCam(); }, { passive: false });
  root.querySelector('[data-g3="reset"]').onclick = resetView;
  /* a click on the canvas that wasn't a drag opens the station under the pointer */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener("click", (e) => {
    if (dragged || !room) return;
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(room.stations.map((s) => s.obj), true)[0];
    if (hit) { let o = hit.object; while (o && !o.userData.station) o = o.parent; if (o) ui.onStation(o.userData.station); }
  });
  panel.querySelector('[data-g3="peek"]').onclick = (e) => { const open = panel.classList.toggle("peek"); e.currentTarget.setAttribute("aria-expanded", String(!open)); e.currentTarget.textContent = open ? tr("Back to the puzzle") : tr("Show the room"); };

  /* Station buttons: HTML, positioned over the 3D object each frame. Arrow keys move between them, Enter opens. */
  labels.addEventListener("keydown", (e) => {
    if (!/^Arrow/.test(e.key)) return;
    const bs = [...labels.querySelectorAll("button")], i = bs.indexOf(document.activeElement); if (!bs.length) return;
    const n = (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length;
    bs[n].focus(); e.preventDefault();
  });

  /* ── Rooms ── */
  let room = null, roomKey = null, colors = palette();
  const api = {
    THREE, tr, color: (name) => toColor(colors[name] || name), colors: () => colors, rm: RM,
    say(html) { say.innerHTML = html || ""; say.hidden = !html; },
    /* a small HTML tag that follows a 3D object (values, states); text stays HTML */
    tag(obj, y, cls) { const el = document.createElement("div"); el.className = "g3-tag " + (cls || ""); el.setAttribute("aria-hidden", "true"); tagLayer.appendChild(el); tags.push({ obj, y, el }); return el; },
    lookAt, home
  };
  function loadRoom(key, info) {
    if (roomKey === key && room) { paintStations(info); return; }
    unloadRoom();
    const R = ROOMS[key]; if (!R) return false;
    roomKey = key; room = R.build(scene, api);
    Object.assign(home, room.view || {}); cam.az = home.az; cam.el = home.el; cam.dist = home.dist; cam.target.copy(home.target); placeCam();
    paintStations(info);
    return true;
  }
  function unloadRoom() {
    if (!room) return;
    room.dispose();
    /* free everything the room added */
    const kill = [];
    scene.traverse((o) => { if (o.userData.room) kill.push(o); });
    kill.forEach((o) => { o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach((m) => m.dispose()); }); o.removeFromParent(); });
    room = null; roomKey = null; labels.innerHTML = ""; api.say(""); tagLayer.innerHTML = ""; tags = [];
  }
  /* info: [{ id, title, stars, open }] for each station, from game.js */
  function paintStations(info) {
    if (!room) return;
    labels.innerHTML = room.stations.map((s) => { const x = info.find((i) => i.id === s.id) || { title: s.id, stars: 0, open: false };
      return `<button type="button" class="g3-st${x.stars ? " done" : ""}" data-st="${s.id}"${x.open ? "" : " disabled"}><b>${x.title}</b><span aria-label="${x.stars} / 3">${"★".repeat(x.stars)}${"☆".repeat(3 - x.stars)}</span></button>`; }).join("");
    labels.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => ui.onStation(b.dataset.st));
  }
  const v3 = new THREE.Vector3();
  function placeLabels() {
    if (!room) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    room.stations.forEach((s) => {
      const b = labels.querySelector(`[data-st="${s.id}"]`); if (!b) return;
      s.obj.getWorldPosition(v3); v3.y += s.labelY || 2.4; v3.project(camera);
      const half = (b.offsetWidth || 80) / 2 + 4, x = Math.max(half, Math.min(w - half, ((v3.x + 1) / 2) * w)), y = Math.max((b.offsetHeight || 40) + 50, ((1 - v3.y) / 2) * h);
      b.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    });
    tags.forEach((g) => {
      if (!g.el.textContent) { g.el.style.display = "none"; return; }
      g.obj.getWorldPosition(v3); v3.y += g.y; v3.project(camera);
      g.el.style.display = v3.z < 1 ? "" : "none";
      g.el.style.transform = `translate(${((v3.x + 1) / 2) * w}px, ${((1 - v3.y) / 2) * h}px) translate(-50%, -100%)`;
    });
    if (!bubble.hidden && bubble.dataset.st) {
      const s = room.stations.find((x) => x.id === bubble.dataset.st);
      if (s) { s.obj.getWorldPosition(v3); v3.y += (s.labelY || 2.4) + 0.3; v3.project(camera); bubble.style.setProperty("--bx", (((v3.x + 1) / 2) * w) + "px"); bubble.style.setProperty("--by", (((1 - v3.y) / 2) * h) + "px"); }
    }
  }

  /* ── Loop: runs only while the 3D view is showing and the tab is visible. ── */
  let raf = 0, last = 0, running = false, frames = 0, fpsT = 0, fps = 0;
  function resize() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    const pr = Math.min(devicePixelRatio || 1, 2); if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h;
      /* keep the room's width in view on tall (phone) screens: widen the vertical field of view */
      const a = w / h; camera.fov = a < 1.5 ? Math.min(78, 2 * Math.atan(Math.tan((40 * Math.PI / 180) / 2) * 1.5 / a) * 180 / Math.PI) : 40;
      camera.updateProjectionMatrix(); }
  }
  function frame(t) {
    raf = 0; if (!running) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (camGoal) {
      camGoal.t = Math.min(1, camGoal.t + dt / 0.8); const k = camGoal.t < 0.5 ? 2 * camGoal.t * camGoal.t : 1 - Math.pow(-2 * camGoal.t + 2, 2) / 2;
      const a = camGoal.from, b = camGoal.to; cam.az = a.az + (b.az - a.az) * k; cam.el = a.el + (b.el - a.el) * k; cam.dist = a.dist + (b.dist - a.dist) * k; cam.target.lerpVectors(a.target, b.target, k);
      placeCam(); if (camGoal.t >= 1) camGoal = null;
    }
    if (room && room.tick) room.tick(dt, t / 1000);
    resize(); renderer.render(scene, camera); placeLabels();
    frames++; if (t - fpsT > 1000) { fps = Math.round(frames * 1000 / (t - fpsT)); frames = 0; fpsT = t; fpsEl.textContent = fps + " fps"; }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (running || document.hidden || !host.isConnected) return; running = true; last = 0; fpsT = performance.now(); frames = 0; raf = requestAnimationFrame(frame); }
  function pause() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  const onVis = () => (document.hidden ? pause() : (visible && start()));
  document.addEventListener("visibilitychange", onVis);
  let visible = false;
  /* theme changes: rebuild the colours */
  const themeObs = new MutationObserver(() => { colors = palette(); scene.background = toColor(colors.bg); if (room && room.recolor) room.recolor(); });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  scene.background = toColor(colors.bg); placeCam();

  return {
    root, panelIn, bubble,
    get fps() { return fps; },
    get memory() { return { ...renderer.info.memory, programs: renderer.info.programs ? renderer.info.programs.length : 0 }; },
    has: (key) => !!ROOMS[key],
    rooms: () => Object.keys(ROOMS),
    show(key, info, hud) { visible = true; hudL.innerHTML = hud || ""; const ok = loadRoom(key, info); start(); return ok !== false; },
    hide() { visible = false; pause(); },
    /* where game.js renders: the speech bubble (learn) or the slide-up panel (play, review) */
    slot(kind, st) {
      if (kind === "bubble") { panel.hidden = true; bubble.hidden = false; bubble.dataset.st = st || ""; return bubble; }
      if (kind === "panel") { bubble.hidden = true; panel.hidden = false; panel.classList.remove("peek"); const pb = panel.querySelector('[data-g3="peek"]'); pb.textContent = tr("Show the room"); pb.setAttribute("aria-expanded", "true"); return panelIn; }
      bubble.hidden = true; panel.hidden = true; return null;
    },
    focusStation(id) { const s = room && room.stations.find((x) => x.id === id); if (s) { const p = new THREE.Vector3(); s.obj.getWorldPosition(p); lookAt({ target: new THREE.Vector3(p.x * 0.6, 0.6, p.z * 0.6), dist: home.dist * 0.8 }); } },
    resetView,
    play(script) { if (!room) return Promise.resolve(); return room.play(script) || Promise.resolve(); },
    reset() { if (room) room.reset(); },
    unload: unloadRoom,
    dispose() { pause(); unloadRoom(); document.removeEventListener("visibilitychange", onVis); themeObs.disconnect(); renderer.dispose(); probe.remove(); host.innerHTML = ""; }
  };
}
