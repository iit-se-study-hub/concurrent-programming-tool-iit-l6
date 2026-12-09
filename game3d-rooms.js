/* Thread Town rooms. Each room: build(scene, api) → { stations, view, play(script), reset(), dispose(), tick(dt, t), recolor() }.
   A station is a character or object you click to open one level: { id: level id (or "boss-W2"), obj, labelY }.
   A script comes from game.js, worked out on play.js's CP_MODELS from what was placed in the puzzle; the room only acts
   it out and never decides concurrency rules itself. Models are built from code: boxes, cylinders, capsules.
   Pilot: Week 2 only. */

/* ── Shared helpers ── */
function kit(scene, api) {
  const { THREE } = api, mats = [], owned = [];
  const mat = (name, opts) => { const m = new THREE.MeshStandardMaterial({ color: api.color(name), roughness: 0.85, metalness: 0, flatShading: true, ...(opts || {}) }); m.userData.pal = name; mats.push(m); return m; };
  const mesh = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; return o; };
  const add = (o) => { o.userData.room = true; scene.add(o); owned.push(o); return o; };
  /* tweens: promise-based, instant under reduced motion */
  let tw = [];
  const tween = (obj, to, dur) => new Promise((res) => {
    if (api.rm() || !dur) { Object.assign(obj, to); res(); return; }
    const from = {}; for (const k in to) from[k] = obj[k];
    tw.push({ obj, from, to, dur, t: 0, res });
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, api.rm() ? Math.min(ms, 250) : ms));
  function tick(dt) {
    tw = tw.filter((a) => { a.t = Math.min(1, a.t + dt / a.dur); const k = 1 - Math.pow(1 - a.t, 3); for (const p in a.to) a.obj[p] = a.from[p] + (a.to[p] - a.from[p]) * k; if (a.t >= 1) { a.res(); return false; } return true; });
  }
  /* a low-poly person: capsule body, sphere head, optional hat, a state ring on the floor */
  function person(color, hat) {
    const g = new THREE.Group();
    const body = mesh(new THREE.CapsuleGeometry(0.42, 0.9, 4, 10), mat(color), 0, 0.95, 0);
    const head = mesh(new THREE.SphereGeometry(0.34, 14, 10), mat("surface"), 0, 1.95, 0);
    g.add(body, head);
    if (hat) { const h = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.42, 12), mat("surface"), 0, 2.38, 0); g.add(h); }
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 28), mat("good", { emissive: api.color("good"), emissiveIntensity: 0.35 }), 0, 0.06, 0);
    ring.rotation.x = Math.PI / 2; ring.castShadow = false; g.add(ring);
    const hand = new THREE.Object3D(); hand.position.set(0.55, 1.1, 0.25); g.add(hand);
    g.userData.parts = { body, head, ring, hand };
    return g;
  }
  /* ring colours follow the site's state colours: RUNNABLE good, BLOCKED warn, WAITING accent */
  const STATE_PAL = { RUNNABLE: "good", BLOCKED: "warn", WAITING: "accent", TIMED_WAITING: "accent", TERMINATED: "muted", NEW: "line" };
  function setState(p, st) { const r = p.userData.parts.ring, n = STATE_PAL[st] || "good"; r.material.userData.pal = n; r.material.color.copy(api.color(n)); r.material.emissive.copy(api.color(n)); p.userData.state = st; }
  function recolor() { mats.forEach((m) => { m.color.copy(api.color(m.userData.pal)); if (m.emissive && m.emissiveIntensity) m.emissive.copy(api.color(m.userData.pal)); }); }
  function dispose() { tw = []; }
  return { THREE, mat, mesh, add, tween, wait, tick, person, setState, recolor, dispose, owned };
}
/* walk: turn towards the target, slide there, a little bob comes from tick */
async function walk(K, p, x, z, speed) {
  const dx = x - p.position.x, dz = z - p.position.z, d = Math.hypot(dx, dz); if (d < 0.01) return;
  p.rotation.y = Math.atan2(dx, dz);
  p.userData.walking = true;
  await K.tween(p.position, { x, z }, d / (speed || 3.2));
  p.userData.walking = false;
}

/* ═════ Week 2: the shared counter, the bathroom key, the whiteboard ═════
   Stations: w2-race (cook A at the counter), w2-visibility (the whiteboard = main memory, notepads = CPU caches),
   w2-locks (the door with the key = the object's lock), boss-W2 (the trophy).
   Scripts:
     { kind: "race", sync, n, steps: [{ t: "A"|"B", ev: [{ e, v }] }] }  steps from CP_MODELS.raceStep, played one by one;
        a shorter list than last time (undo) replays from the start. A write below the number of increments = lost update.
     { kind: "atomic", steps: [{ t, v }] }  AtomicInteger.incrementAndGet(): each increment is one indivisible step
     { kind: "stranger" }  the lock object is shared with outside code (String literal / public field): a stranger takes the key
     { kind: "nod", st } / { kind: "shake", st }  a station reacts to a pick answer */
function week2(scene, api) {
  const K = kit(scene, api), { THREE } = K;
  const room = new THREE.Group(); K.add(room);
  /* floor and two walls */
  const floor = K.mesh(new THREE.BoxGeometry(16, 0.2, 12), K.mat("sunk"), 0, -0.1, 0); floor.castShadow = false; room.add(floor);
  const wallM = K.mat("surface");
  const back = K.mesh(new THREE.BoxGeometry(16, 3.2, 0.3), wallM, 0, 1.6, -6); const left = K.mesh(new THREE.BoxGeometry(0.3, 3.2, 12), wallM, -8, 1.6, 0);
  room.add(back, left);
  /* tiles */
  for (let i = -7; i <= 7; i += 2) for (let j = -5; j <= 5; j += 2) if ((i + j) % 4 === 0) { const t = K.mesh(new THREE.BoxGeometry(1.9, 0.02, 1.9), K.mat("line"), i, 0.01, j); t.castShadow = false; room.add(t); }

  /* the shared counter (a kitchen counter with a tally board) */
  const counter = new THREE.Group(); counter.position.set(0, 0, -1);
  counter.add(K.mesh(new THREE.BoxGeometry(3.2, 1.1, 1.2), K.mat("accent"), 0, 0.55, 0));
  counter.add(K.mesh(new THREE.BoxGeometry(3.4, 0.12, 1.4), K.mat("surface"), 0, 1.16, 0));
  const board = K.mesh(new THREE.BoxGeometry(1.6, 1.0, 0.12), K.mat("fg"), 0, 1.9, -0.4); counter.add(board);
  room.add(counter);
  const countTag = api.tag(board, 0.75, "g3-count");

  /* the bathroom door with a key hook = the object's lock */
  const door = new THREE.Group(); door.position.set(-5.2, 0, -5.75);
  door.add(K.mesh(new THREE.BoxGeometry(1.6, 2.6, 0.15), K.mat("warn"), 0, 1.3, 0));
  door.add(K.mesh(new THREE.SphereGeometry(0.09, 8, 6), K.mat("surface"), 0.6, 1.25, 0.12));
  const hook = new THREE.Object3D(); hook.position.set(1.25, 1.7, 0.2); door.add(hook);
  door.add(K.mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), K.mat("fg"), 1.25, 1.75, 0.12));
  room.add(door);
  const key = new THREE.Group();
  key.add(K.mesh(new THREE.TorusGeometry(0.14, 0.05, 6, 14), K.mat("warn", { metalness: 0.6, roughness: 0.3 }), 0, 0.1, 0));
  key.add(K.mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), K.mat("warn", { metalness: 0.6, roughness: 0.3 }), 0, -0.15, 0));
  room.add(key);
  const hookPos = () => { const v = new THREE.Vector3(); hook.getWorldPosition(v); return v; };
  const keyHome = () => { const v = hookPos(); key.position.copy(v); key.visible = false; };

  /* the whiteboard (main memory) and two notepads (each CPU core's cache) */
  const wb = new THREE.Group(); wb.position.set(4.6, 0, -5.75);
  wb.add(K.mesh(new THREE.BoxGeometry(3, 1.8, 0.1), K.mat("surface", { emissive: api.color("surface"), emissiveIntensity: 0.15 }), 0, 1.9, 0));
  wb.add(K.mesh(new THREE.BoxGeometry(3.2, 0.12, 0.25), K.mat("line"), 0, 0.95, 0.05));
  room.add(wb);
  const wbTag = api.tag(wb, 2.9, "g3-note");

  /* the trophy for the boss round */
  const trophy = new THREE.Group(); trophy.position.set(5.6, 0, 3.6);
  trophy.add(K.mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.9, 8), K.mat("line"), 0, 0.45, 0));
  trophy.add(K.mesh(new THREE.ConeGeometry(0.45, 0.8, 6), K.mat("warn", { metalness: 0.5, roughness: 0.35 }), 0, 1.35, 0));
  room.add(trophy);

  /* the two cooks: thread A and thread B */
  const A = K.person("accent", true), B = K.person("warn", true);
  const HOME = { A: [-2.6, 2.2], B: [2.6, 2.2] }, SPOT = { A: [-0.9, 0.0], B: [0.9, 0.0] }, QUEUE = { A: [-2.4, 0.6], B: [2.4, 0.6] };
  A.position.set(...[HOME.A[0], 0, HOME.A[1]]); B.position.set(HOME.B[0], 0, HOME.B[1]);
  room.add(A, B);
  const P = { A, B }, tagOf = { A: api.tag(A, 2.9, "g3-bub"), B: api.tag(B, 2.9, "g3-bub") };
  const stranger = K.person("muted", false); stranger.position.set(-5.2, 0, -4.2); stranger.visible = false; room.add(stranger);
  const strangerTag = api.tag(stranger, 2.6, "g3-bub");

  const stations = [
    { id: "w2-race", obj: A, labelY: 3.3 },
    { id: "w2-visibility", obj: wb, labelY: 3.4 },
    { id: "w2-locks", obj: door, labelY: 3.1 },
    { id: "boss-W2", obj: trophy, labelY: 2.2 }
  ];
  [A, wb, door, trophy].forEach((o, i) => { o.userData.station = stations[i].id; });

  /* ── state ── */
  let shown = 0, played = 0, writes = 0, holder = null, job = Promise.resolve(), gen = 0;
  function paintCount(v, lost) {
    countTag.className = "g3-tag g3-count" + (lost ? " lost" : "");
    countTag.innerHTML = `count = <b>${v}</b>` + (lost ? ` <small>${api.tr("expected")} ${writes}</small>` : "");
  }
  function reset() {
    gen++; shown = 0; played = 0; writes = 0; holder = null;
    for (const k of ["A", "B"]) { P[k].position.set(HOME[k][0], 0, HOME[k][1]); P[k].rotation.y = 0; K.setState(P[k], "RUNNABLE"); tagOf[k].textContent = ""; }
    keyHome(); stranger.visible = false; strangerTag.textContent = ""; wbTag.textContent = ""; paintCount(0, false); api.say("");
  }
  /* key: from the hook into a cook's hand, or back */
  async function keyTo(k) {
    key.visible = true;
    const to = new THREE.Vector3(); if (k) P[k].userData.parts.hand.getWorldPosition(to); else to.copy(hookPos());
    await K.tween(key.position, { x: to.x, y: to.y, z: to.z }, 0.35);
    holder = k; if (!k) key.visible = false;
  }
  async function step(s, my) {
    const p = P[s.t], tg = tagOf[s.t];
    for (const x of s.ev) {
      if (my !== gen) return;
      if (x.e === "blocked") { await walk(K, p, QUEUE[s.t][0], QUEUE[s.t][1]); K.setState(p, "BLOCKED"); tg.textContent = "BLOCKED"; await K.wait(350); continue; }
      K.setState(p, "RUNNABLE");
      if (x.e === "acquire") { await walk(K, p, SPOT[s.t][0], SPOT[s.t][1]); await keyTo(s.t); tg.textContent = "🔑"; }
      else if (x.e === "read") { await walk(K, p, SPOT[s.t][0], SPOT[s.t][1]); tg.textContent = `${api.tr("read")} ${x.v} → tmp`; await K.wait(250); }
      else if (x.e === "add") { tg.textContent = `tmp = ${x.v}`; await K.tween(p.rotation, { y: p.rotation.y + Math.PI * 2 }, 0.4); }
      else if (x.e === "write") {
        writes++; shown = x.v; const lost = x.v < writes;
        tg.textContent = `${api.tr("write")} ${x.v}`;
        await K.tween(board.scale, { y: 1.15 }, 0.12); paintCount(x.v, lost); await K.tween(board.scale, { y: 1 }, 0.18);
        if (lost) api.say(`<b>${api.tr("Lost update:")}</b> ${api.tr("two increments ran, but count only went up by one. The second write put back an old value.")}`);
      } else if (x.e === "release") { await keyTo(null); tg.textContent = ""; }
    }
  }
  async function runRace(sc, my) {
    if (sc.steps.length < played) { reset(); my = gen; for (const s of sc.steps) { /* replay instantly */ for (const x of s.ev) if (x.e === "write") { writes++; shown = x.v; } } played = sc.steps.length; paintCount(shown, shown < writes); return; }
    for (let i = played; i < sc.steps.length; i++) { if (my !== gen) return; await step(sc.steps[i], my); played = i + 1; }
    const done = (k) => sc.steps.filter((s) => s.t === k && s.ev.some((x) => x.e === "write")).length >= sc.n;
    for (const k of ["A", "B"]) if (done(k) && my === gen) { tagOf[k].textContent = ""; walk(K, P[k], HOME[k][0], HOME[k][1]); }
  }
  async function runAtomic(sc, my) {
    for (const s of sc.steps) {
      if (my !== gen) return;
      const p = P[s.t]; await walk(K, p, SPOT[s.t][0], SPOT[s.t][1]);
      writes++; tagOf[s.t].textContent = "incrementAndGet()"; await K.tween(board.scale, { y: 1.15 }, 0.12); paintCount(s.v, false); await K.tween(board.scale, { y: 1 }, 0.18);
      await K.wait(200); tagOf[s.t].textContent = ""; walk(K, p, HOME[s.t][0], HOME[s.t][1]);
    }
    api.say(api.tr("Every increment counted: incrementAndGet() is one indivisible step, with no lock."));
  }
  async function runStranger(my) {
    stranger.visible = true; stranger.position.set(-5.2, 0, -4.2); strangerTag.textContent = api.tr("Unrelated code: synchronized (\"lock\")");
    await walk(K, stranger, -4.4, -4.6, 2.4); if (my !== gen) return;
    key.position.copy(hookPos()); key.visible = true;
    const h = new THREE.Vector3(); stranger.userData.parts.hand.getWorldPosition(h); await K.tween(key.position, { x: h.x, y: h.y, z: h.z }, 0.35);
    holder = "stranger"; key.removeFromParent(); stranger.add(key); key.position.copy(stranger.userData.parts.hand.position);
    for (const k of ["A", "B"]) { walk(K, P[k], QUEUE[k][0], QUEUE[k][1]); K.setState(P[k], "BLOCKED"); tagOf[k].textContent = "BLOCKED"; }
    await walk(K, stranger, -6.6, 1.5, 3.2);
    api.say(`<b>${api.tr("Frozen:")}</b> ${api.tr("every {0} in the program is the same String object, so outside code can hold your lock and your threads wait.", "<code>\"lock\"</code>")}`);
    stranger.remove(key); room.add(key);
  }
  async function react(st, ok) {
    const s = stations.find((x) => x.id === st); if (!s) return;
    const o = s.obj, y0 = o.position.y;
    if (ok) { await K.tween(o.position, { y: y0 + 0.35 }, 0.15); await K.tween(o.position, { y: y0 }, 0.2); }
    else { const x0 = o.position.x; await K.tween(o.position, { x: x0 + 0.15 }, 0.06); await K.tween(o.position, { x: x0 - 0.15 }, 0.1); await K.tween(o.position, { x: x0 }, 0.06); }
  }
  function play(sc) {
    if (!sc) return Promise.resolve();
    if (sc.kind === "nod" || sc.kind === "shake") return react(sc.st, sc.kind === "nod");
    if (sc.kind === "race" && sc.steps.length >= played && !sc.fresh) { job = job.then(() => runRace(sc, gen)); return job; }
    reset(); const my = gen;
    if (sc.kind === "race") job = runRace(sc, my);
    else if (sc.kind === "atomic") job = runAtomic(sc, my);
    else if (sc.kind === "stranger") job = runStranger(my);
    return job;
  }
  function tick(dt, t) {
    K.tick(dt);
    for (const p of [A, B, stranger]) { const b = p.userData.parts.body; b.position.y = 0.95 + (p.userData.walking ? Math.abs(Math.sin(t * 10)) * 0.08 : Math.sin(t * 2 + (p === B ? 1 : 0)) * 0.02); }
    if (holder && holder !== "stranger" && key.visible) { const v = new THREE.Vector3(); P[holder].userData.parts.hand.getWorldPosition(v); key.position.copy(v); }
    trophy.rotation.y += dt * 0.4;
  }
  reset();
  return { stations, view: { az: -0.5, el: 0.78, dist: 19, target: new THREE.Vector3(0, 1.1, -1) }, play, reset, tick, recolor: K.recolor, dispose() { gen++; K.dispose(); } };
}

export const ROOMS = { W2: { title: "Shared counter and the bathroom key", build: week2 } };
