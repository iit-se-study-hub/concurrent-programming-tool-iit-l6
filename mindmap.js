/* Mind map tab: every lesson of the module on one page, grouped the way the course runs, with lines showing which
   lessons build on which, and each lesson marked by how many ICT Prep marks it carries (counted from data-ict.js, so it
   stays right when questions are added). Tap a lesson for what it is, what it links to and why, and buttons to open it
   or practise its ICT questions. Needs app.js (REHEARSAL_MAPCTX, REHEARSAL_SEARCH) loaded first. */
(function () {
  const tr = (s, ...a) => (window.I18N && I18N.tr ? I18N.tr(s, ...a) : s.replace(/\{(\d)\}/g, (m, i) => a[+i]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const W = 1400, H = 960, ROW = 55, PH = 42;

  const NAME = {
    why: "Concurrency vs parallelism", create: "Creating threads", manage: "sleep, join, interrupt", priority: "Priority & scheduling", states: "Thread states",
    race: "Race conditions & synchronized", visibility: "volatile & visibility", lockchoice: "Choosing locks well",
    waitnotify: "wait / notify (monitors)", multislot: "Bounded buffers", locks: "ReentrantLock & Conditions",
    semaphore: "Semaphores", semuse: "Semaphore patterns", sempc: "Producer-consumer, 3 semaphores", rw: "Readers-writers", liveness: "Deadlock & starvation",
    pools: "Thread pools & Executors", tpe: "ThreadPoolExecutor", callable: "Callable & Future", virtual: "Virtual threads", vtdeep: "Virtual threads in practice",
    latch: "CountDownLatch", barrier: "CyclicBarrier", phaser: "Phaser", exchanger: "Exchanger", syncpick: "Choosing a synchronizer",
    chm: "ConcurrentHashMap", cqueues: "Concurrent queues", cow: "CopyOnWriteArrayList",
    "b-classes": "Classes & objects", "b-interfaces": "Interfaces", "b-lambdas": "Lambdas", "b-exceptions": "Exceptions", "b-generics": "Generics", "b-memory": "Stack & heap"
  };
  /* The course in groups, left to right roughly in teaching order */
  const GROUPS = [
    { name: "Threads", wk: "Week 1 + 3", x: 30, y: 30, w: 330, c: "#3B82F6", ids: ["why", "create", "manage", "priority", "states"] },
    { name: "Protecting shared data", wk: "Week 2", x: 30, y: 400, w: 330, c: "#14B8A6", ids: ["race", "visibility", "lockchoice"] },
    { name: "Waiting & signalling", wk: "Week 3", x: 410, y: 170, w: 330, c: "#F59E0B", ids: ["waitnotify", "multislot", "locks"] },
    { name: "Semaphores & classic problems", wk: "Week 4–5", x: 410, y: 470, w: 330, c: "#A855F7", ids: ["semaphore", "semuse", "sempc", "rw", "liveness"] },
    { name: "Executors & virtual threads", wk: "Week 6–8", x: 790, y: 30, w: 330, c: "#F97316", ids: ["pools", "tpe", "callable", "virtual", "vtdeep"] },
    { name: "Synchronizers", wk: "Week 9", x: 790, y: 420, w: 330, c: "#EC4899", ids: ["latch", "barrier", "phaser", "exchanger", "syncpick"] },
    { name: "Concurrent collections", wk: "Week 10", x: 1160, y: 420, w: 220, c: "#06B6D4", ids: ["chm", "cqueues", "cow"] },
    { name: "Java basics: the foundation", wk: "Before week 1", x: 30, y: 850, w: 1350, c: "#64748B", ids: ["b-classes", "b-interfaces", "b-lambdas", "b-exceptions", "b-generics", "b-memory"], row: true }
  ];
  /* Which lesson leads to which, and why. Read either way in the side panel. */
  const LINKS = [
    ["why", "create", "Threads are how Java runs tasks concurrently"],
    ["create", "manage", "Once a thread runs: name it, sleep, join, interrupt"],
    ["manage", "priority", "The scheduler decides which thread runs"],
    ["create", "states", "start() moves a thread from NEW to RUNNABLE"],
    ["manage", "states", "sleep() and join() put a thread in (TIMED_)WAITING"],
    ["b-interfaces", "create", "extends Thread vs implements Runnable"],
    ["b-lambdas", "create", "A Runnable as a lambda: new Thread(() -> …)"],
    ["b-exceptions", "manage", "sleep() and join() throw InterruptedException"],
    ["b-memory", "race", "Objects on the shared heap are what threads fight over"],
    ["race", "visibility", "synchronized also makes changes visible to other threads"],
    ["visibility", "manage", "A volatile flag stops a thread cooperatively"],
    ["race", "lockchoice", "What to lock on, and when synchronized isn't enough"],
    ["lockchoice", "locks", "ReentrantLock adds tryLock, timeouts and fairness"],
    ["race", "waitnotify", "wait() and notify() only work inside synchronized"],
    ["states", "waitnotify", "wait() → WAITING; waiting for a lock → BLOCKED"],
    ["waitnotify", "multislot", "The one-slot mailbox grows into an N-slot buffer"],
    ["multislot", "locks", "Two Conditions instead of one wait set: notFull, notEmpty"],
    ["locks", "cqueues", "A BlockingQueue does the waiting for you"],
    ["multislot", "sempc", "The same bounded buffer, built with three semaphores"],
    ["semaphore", "semuse", "Permits used as a pool, a signal or a mutex"],
    ["semuse", "sempc", "empty, full and mutex working together"],
    ["sempc", "rw", "Readers-writers is the other classic semaphore problem"],
    ["rw", "locks", "ReentrantReadWriteLock: a read lock and a write lock"],
    ["sempc", "liveness", "Acquiring in the wrong order deadlocks"],
    ["lockchoice", "liveness", "Always taking locks in the same order prevents deadlock"],
    ["locks", "liveness", "tryLock with a timeout backs off instead of deadlocking"],
    ["create", "pools", "A new thread per task is costly, so reuse threads"],
    ["pools", "tpe", "What the Executors factory methods build"],
    ["pools", "callable", "submit() hands back a Future"],
    ["callable", "b-exceptions", "get() wraps a task's exception in ExecutionException"],
    ["tpe", "cqueues", "The work queue decides when extra threads appear"],
    ["pools", "virtual", "One cheap thread per task instead of a pool"],
    ["virtual", "vtdeep", "Ways to make them, and when they actually help"],
    ["vtdeep", "semaphore", "Limit virtual threads with a Semaphore, not a pool"],
    ["manage", "latch", "join() waits for one thread; a latch waits for N events"],
    ["latch", "barrier", "A latch is used once; a barrier resets every round"],
    ["barrier", "phaser", "A phaser is a barrier that parties can join and leave"],
    ["barrier", "exchanger", "Both make threads meet; the 2026 mock uses them together"],
    ["syncpick", "latch", "Picking the right tool for the job"], ["syncpick", "phaser", "Picking the right tool for the job"],
    ["syncpick", "semaphore", "A semaphore is a synchronizer too"],
    ["race", "chm", "A plain HashMap loses updates; use merge() or compute()"],
    ["b-generics", "chm", "Map<K, V>, wrapper types and collections"],
    ["cqueues", "cow", "Choosing the right concurrent collection"]
  ];
  const SRC = { bb25: "2025 paper", style25: "2025-style", mock26: "2026 mock" };

  let pos = null, ict = null, sel = "", focus = false, built = false;
  function layout() {
    pos = {};
    GROUPS.forEach((g) => g.ids.forEach((id, i) => {
      if (g.row) { const pw = (g.w - 30 - 5 * 14) / 6; pos[id] = { x: g.x + 15 + i * (pw + 14), y: g.y + 44, w: pw, g }; }
      else pos[id] = { x: g.x + 15, y: g.y + 48 + i * ROW, w: g.w - 30, g };
    }));
    GROUPS.forEach((g) => { g.h = g.row ? 100 : 48 + g.ids.length * ROW + 4; });
  }
  /* ICT Prep marks per lesson, by source */
  function tally() {
    ict = {};
    (typeof ICT !== "undefined" ? ICT : []).forEach((q) => {
      const t = (ict[q.topic] = ict[q.topic] || { n: 0, marks: 0, src: {}, groups: {} });
      t.n++; t.marks += +q.marks || 0; t.src[q.b] = (t.src[q.b] || 0) + 1; t.groups[q.g] = (t.groups[q.g] || 0) + 1;
    });
  }
  const tier = (id) => { const m = ict[id] ? ict[id].marks : 0; return m >= 40 ? 3 : m >= 15 ? 2 : m > 0 ? 1 : 0; };
  const neighbours = (id) => LINKS.filter((l) => l[0] === id || l[1] === id).map((l) => ({ id: l[0] === id ? l[1] : l[0], why: l[2] }));

  function edgePath(a, b) {
    const A = pos[a], B = pos[b];
    const ac = { x: A.x + A.w / 2, y: A.y + PH / 2 }, bc = { x: B.x + B.w / 2, y: B.y + PH / 2 };
    if (A.g === B.g && !A.g.row) {   /* same column: bow out to the left so the line doesn't cross the boxes between */
      const x = A.x, bow = 28 + Math.abs(ac.y - bc.y) * 0.12;
      return `M${x} ${ac.y}C${x - bow} ${ac.y} ${x - bow} ${bc.y} ${x} ${bc.y}`;
    }
    if (Math.abs(ac.x - bc.x) > A.w / 2 + B.w / 2) {   /* side to side */
      const [L, R] = ac.x < bc.x ? [A, B] : [B, A], ly = L.y + PH / 2, ry = R.y + PH / 2, x1 = L.x + L.w, x2 = R.x, d = (x2 - x1) * 0.5;
      return `M${x1} ${ly}C${x1 + d} ${ly} ${x2 - d} ${ry} ${x2} ${ry}`;
    }
    const [T, Bo] = ac.y < bc.y ? [A, B] : [B, A], tx = T.x + T.w / 2, bx = Bo.x + Bo.w / 2, y1 = T.y + PH, y2 = Bo.y, d = (y2 - y1) * 0.5;
    return `M${tx} ${y1}C${tx} ${y1 + d} ${bx} ${y2 - d} ${bx} ${y2}`;
  }

  function svg() {
    const groups = GROUPS.map((g) => `<g class="mm-g"><rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="20" style="--gc:${g.c}"/>
      <text class="mm-gt" x="${g.x + 18}" y="${g.y + 28}" style="--gc:${g.c}">${esc(tr(g.name))}<tspan dx="10">${esc(tr(g.wk))}</tspan></text></g>`).join("");
    const edges = LINKS.map(([a, b]) => `<path class="mm-e" data-a="${a}" data-b="${b}" d="${edgePath(a, b)}"/>`).join("")
      + LINKS.map(([a, b], i) => `<path class="mm-eh" data-l="${i}" d="${edgePath(a, b)}"/>`).join("");
    const nodes = Object.keys(pos).map((id) => {
      const p = pos[id], t = tier(id), mock = ict[id] && ict[id].src.mock26;
      const label = (p.g.row ? 15 : 14.5);
      return `<g class="mm-n t${t}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(NAME[id])}">
        <rect class="mm-pill" x="${p.x}" y="${p.y}" width="${p.w}" height="${PH}" rx="12" style="--gc:${p.g.c}"/>
        ${t ? `<rect class="mm-bar" x="${p.x}" y="${p.y}" width="7" height="${PH}" rx="3.5"/>` : ""}
        <text class="mm-l" x="${p.x + (t ? 18 : 14)}" y="${p.y + PH / 2 + 5}" style="font-size:${label}px">${esc(tr(NAME[id]))}</text>
        ${t ? `<text class="mm-s" x="${p.x + p.w - 12}" y="${p.y + PH / 2 + 5}" text-anchor="end">${"★".repeat(t)}</text>` : ""}
        ${mock ? `<circle class="mm-mock" cx="${p.x + p.w - 4}" cy="${p.y + 4}" r="5.5"/>` : ""}</g>`;
    }).join("");
    return `<svg class="mm-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Mind map of the module")}"><g class="mm-groups">${groups}</g><g class="mm-edges">${edges}</g><g class="mm-nodes">${nodes}</g></svg>`;
  }

  function ranking() {
    const rows = Object.keys(ict).filter((id) => NAME[id]).sort((a, b) => ict[b].marks - ict[a].marks);
    const max = Math.max(1, ...rows.map((id) => ict[id].marks));
    return rows.map((id) => {
      const t = ict[id], g = pos[id] ? pos[id].g : null;
      const src = Object.keys(SRC).filter((k) => t.src[k]).map((k) => `<span class="mm-src ${k}">${esc(tr(SRC[k]))} ×${t.src[k]}</span>`).join("");
      return `<button type="button" class="mm-row t${tier(id)}" data-id="${id}"><span class="mm-rn"><i style="background:${g ? g.c : "#888"}"></i>${esc(tr(NAME[id]))}</span>
        <span class="mm-rb"><b style="width:${(100 * t.marks / max).toFixed(1)}%"></b></span><span class="mm-rm">${tr("{0} marks", t.marks)} · ${t.n === 1 ? tr("1 question") : tr("{0} questions", t.n)}</span><span class="mm-rs">${src}</span></button>`;
    }).join("");
  }

  function panel(id) {
    const L = LESSONS.find((x) => x.id === id), p = pos[id], t = ict[id];
    const ctx = window.REHEARSAL_MAPCTX || {}, md = ctx.mdl || esc;
    const best = t ? Object.keys(t.groups).sort((a, b) => t.groups[b] - t.groups[a])[0] : "";
    const ictHtml = t ? `<div class="mm-ict t${tier(id)}"><b>${"★".repeat(tier(id))} ${tr("In ICT Prep")}</b> ${tr("{0} marks", t.marks)} · ${t.n === 1 ? tr("1 question") : tr("{0} questions", t.n)}
        <div class="mm-srcs">${Object.keys(SRC).filter((k) => t.src[k]).map((k) => `<span class="mm-src ${k}">${esc(tr(SRC[k]))} ×${t.src[k]}</span>`).join("")}</div></div>`
      : `<div class="mm-ict t0">${tr("No ICT Prep questions on this lesson yet. It can still come up in the final exam.")}</div>`;
    const nb = neighbours(id).map((n) => `<button type="button" class="mm-link" data-id="${n.id}"><i style="background:${pos[n.id].g.c}"></i><span><b>${esc(tr(NAME[n.id]))}</b><small>${esc(tr(n.why))}</small></span></button>`).join("");
    return `<button type="button" class="mm-close" aria-label="${tr("Close")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="mm-eye" style="--gc:${p.g.c}"><i></i>${esc(tr(p.g.name))} · ${esc(tr(p.g.wk))}</div>
      <h3>${esc(L ? L.title : NAME[id])}</h3>
      ${L && L.key ? `<div class="mm-key">${md(L.key)}</div>` : ""}
      ${ictHtml}
      <div class="mm-acts"><button type="button" class="btn primary sm" data-open="${id}">${tr("Open lesson")} →</button>${best ? `<button type="button" class="btn sm" data-ict="${esc(best)}">${tr("Practise its ICT questions")}</button>` : ""}</div>
      ${nb ? `<h4>${tr("Connects to")}</h4><div class="mm-links">${nb}</div>` : ""}`;
  }

  function paint() {
    const root = document.getElementById("mm"); if (!root) return;
    const near = sel ? new Set([sel, ...neighbours(sel).map((n) => n.id)]) : null;
    root.querySelectorAll(".mm-n").forEach((n) => {
      const id = n.dataset.id;
      n.classList.toggle("sel", id === sel);
      n.classList.toggle("dim", near ? !near.has(id) : focus && !tier(id));
      n.setAttribute("aria-pressed", String(id === sel));
    });
    root.querySelectorAll(".mm-e").forEach((e) => {
      const on = sel && (e.dataset.a === sel || e.dataset.b === sel);
      e.classList.toggle("on", !!on); e.classList.toggle("dim", !!sel && !on);
    });
    root.querySelector(".mm-focus").setAttribute("aria-pressed", String(focus));
    const pn = root.querySelector(".mm-panel");
    if (sel) { pn.innerHTML = panel(sel); pn.classList.add("on"); pn.setAttribute("aria-hidden", "false"); }
    else { pn.classList.remove("on"); pn.setAttribute("aria-hidden", "true"); }
  }
  function pick(id) { sel = id === sel ? "" : id; paint(); }

  function render() {
    const root = document.getElementById("mm"); if (!root || typeof LESSONS === "undefined") return;
    layout(); tally();
    const top = Object.keys(ict).filter((id) => NAME[id]).sort((a, b) => ict[b].marks - ict[a].marks).slice(0, 5);
    root.innerHTML = `<div class="mm-head"><div><h2>${tr("Mind map")}</h2><p class="note">${tr("How the lessons connect, and where the ICT marks are. Tap a lesson to see what it links to and why.")}</p></div>
        <span class="mm-sp"></span><button type="button" class="mm-focus" aria-pressed="false">${tr("ICT lessons only")}</button></div>
      <div class="mm-legend"><span><b class="mm-k t3">★★★</b>${tr("40+ ICT marks")}</span><span><b class="mm-k t2">★★</b>${tr("15–39")}</span><span><b class="mm-k t1">★</b>${tr("under 15")}</span><span><i class="mm-mk"></i>${tr("in the 2026 mock")}</span><span class="mm-top">${tr("Most marks:")} ${top.map((id) => `<button type="button" data-id="${id}">${esc(tr(NAME[id]))}</button>`).join("")}</span></div>
      <div class="mm-wrap"><div class="mm-scroll">${svg()}</div><div class="mm-tip" aria-hidden="true"></div><aside class="mm-panel" aria-hidden="true"></aside></div>
      <h3 class="mm-h3">${tr("Where the ICT marks are")}</h3>
      <p class="note">${tr("Every question in ICT Prep, counted by lesson: the 2025 paper, new questions in the 2025 style, and the 2026 mock. Tap a row to find it on the map.")}</p>
      <div class="mm-rank">${ranking()}</div>`;
    sel = sel && pos[sel] ? sel : "";
    if (!built) wire(root);
    built = true; paint();
  }
  /* Hover (mouse or pen): a lesson lights up its lines and the lessons at their other ends; a line lights up with its
     two lessons and shows why they connect. Separate from the tapped selection, which stays as it is. */
  function hover(root, ids, links) {
    root.classList.toggle("mm-hov", !!ids);
    root.querySelectorAll(".mm-n").forEach((n) => n.classList.toggle("hv", !!ids && ids.has(n.dataset.id)));
    root.querySelectorAll(".mm-e").forEach((e, i) => e.classList.toggle("hv", !!links && links.has(i)));
  }
  function hoverAt(root, e) {
    const tip = root.querySelector(".mm-tip");
    const n = e.target.closest && e.target.closest(".mm-n"), h = e.target.closest && e.target.closest(".mm-eh");
    if (n) {
      const id = n.dataset.id, links = new Set(), ids = new Set([id]);
      LINKS.forEach((l, i) => { if (l[0] === id || l[1] === id) { links.add(i); ids.add(l[0]); ids.add(l[1]); } });
      hover(root, ids, links); tip.classList.remove("on"); return;
    }
    if (h) {
      const l = LINKS[+h.dataset.l]; hover(root, new Set([l[0], l[1]]), new Set([+h.dataset.l]));
      const r = root.querySelector(".mm-wrap").getBoundingClientRect();
      tip.innerHTML = `<b>${esc(tr(NAME[l[0]]))} ↔ ${esc(tr(NAME[l[1]]))}</b>${esc(tr(l[2]))}`;
      tip.style.left = Math.min(r.width - 300, Math.max(8, e.clientX - r.left + 14)) + "px"; tip.style.top = (e.clientY - r.top + 16) + "px";
      tip.classList.add("on"); return;
    }
    hover(root, null, null); tip.classList.remove("on");
  }
  /* Touch has no hover: the first tap on a lesson lights up its connections (with a "tap again" hint), a second tap on
     the same lesson opens its panel. Tapping a line shows why it connects; tapping empty space clears it. */
  let touchTap = false, tapId = "";
  function touchHint(root, n) {
    const tip = root.querySelector(".mm-tip"), r = root.querySelector(".mm-wrap").getBoundingClientRect(), b = n.querySelector(".mm-pill").getBoundingClientRect();
    tip.innerHTML = `<b>${esc(tr(NAME[n.dataset.id]))}</b>${tr("Tap again for details")}`;
    tip.style.left = Math.min(r.width - 300, Math.max(8, b.left - r.left)) + "px"; tip.style.top = (b.bottom - r.top + 8) + "px";
    tip.classList.add("on");
  }
  function wire(root) {
    root.addEventListener("pointerdown", (e) => { touchTap = e.pointerType === "touch"; }, true);
    root.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch" && e.target.closest(".mm-svg")) hoverAt(root, e); });
    root.addEventListener("pointerleave", () => { hover(root, null, null); const t = root.querySelector(".mm-tip"); if (t) t.classList.remove("on"); });
    root.addEventListener("pointerout", (e) => { if (e.target.closest && e.target.closest(".mm-svg") && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".mm-svg"))) { hover(root, null, null); root.querySelector(".mm-tip").classList.remove("on"); } });
    root.addEventListener("click", (e) => {
      const t = e.target;
      const o = t.closest("[data-open]"); if (o) { REHEARSAL_SEARCH.open(o.dataset.open, -1); scrollTo({ top: 0 }); return; }
      const q = t.closest("[data-ict]"); if (q) { window.REHEARSAL_MAPCTX && REHEARSAL_MAPCTX.openIct(q.dataset.ict); return; }
      if (t.closest(".mm-close")) { sel = ""; paint(); return; }
      if (t.closest(".mm-focus")) { focus = !focus; paint(); return; }
      if (touchTap && t.closest(".mm-svg")) {
        const g = t.closest(".mm-n");
        if (!g) { tapId = ""; if (t.closest(".mm-eh")) hoverAt(root, e); else { hover(root, null, null); root.querySelector(".mm-tip").classList.remove("on"); } return; }
        if (tapId !== g.dataset.id) { tapId = g.dataset.id; hoverAt(root, { target: g }); touchHint(root, g); return; }
        tapId = ""; hover(root, null, null); root.querySelector(".mm-tip").classList.remove("on");
      }
      const n = t.closest("[data-id]"); if (!n) return;
      const fromList = !n.closest(".mm-svg") && !n.closest(".mm-panel");
      if (n.closest(".mm-panel")) { sel = n.dataset.id; paint(); }
      else pick(n.dataset.id);
      if (fromList || n.closest(".mm-panel")) { const g = root.querySelector(`.mm-n[data-id="${sel}"]`); if (g) g.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }); }
    });
    root.addEventListener("keydown", (e) => {
      const n = e.target.closest && e.target.closest(".mm-n");
      if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(n.dataset.id); }
      if (e.key === "Escape" && sel) { sel = ""; paint(); }
    });
  }

  const css = `
  .mm-head { display: flex; align-items: flex-end; gap: 14px; flex-wrap: wrap; margin: 14px 0 6px }
  .mm-head h2 { margin: 0 0 2px } .mm-head .note { margin: 0 } .mm-sp { flex: 1 }
  .mm-focus { padding: 7px 14px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); font: inherit; font-size: 14px; cursor: pointer }
  .mm-focus[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: var(--surface) }
  .mm-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; font-size: 13.5px; color: var(--muted); margin: 6px 0 10px }
  .mm-legend > span { display: inline-flex; align-items: center; gap: 6px }
  .mm-k { font-weight: 700; letter-spacing: -1px } .mm-k.t3 { color: #DC2626 } .mm-k.t2 { color: #EA580C } .mm-k.t1 { color: #CA8A04 }
  .mm-mk { width: 10px; height: 10px; border-radius: 50%; background: #7C3AED; box-shadow: 0 0 0 2px var(--surface) }
  .mm-top { flex-wrap: wrap } .mm-top button { border: 0; background: var(--sunk); color: var(--fg); border-radius: 999px; padding: 3px 10px; font: inherit; font-size: 13px; cursor: pointer }
  .mm-wrap { position: relative; border: 1px solid var(--line); border-radius: 18px; background: var(--surface); overflow: hidden }
  /* the whole map at full height (the page scrolls, not a box inside it); only phones scroll it sideways */
  .mm-scroll { overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch }
  .mm-svg { display: block; width: 100%; min-width: 760px; height: auto; font-family: var(--f-sans, system-ui, sans-serif) }
  .mm-g rect { fill: color-mix(in srgb, var(--gc) 7%, var(--surface)); stroke: color-mix(in srgb, var(--gc) 30%, var(--line)); stroke-width: 1.2 }
  .mm-gt { fill: color-mix(in srgb, var(--gc) 75%, var(--fg)); font-size: 15px; font-weight: 700 }
  .mm-gt tspan { fill: var(--muted); font-weight: 500; font-size: 12.5px }
  .mm-e { fill: none; stroke: var(--muted); stroke-width: 1.4; opacity: .32; transition: opacity .2s, stroke .2s, stroke-width .2s; pointer-events: none }
  .mm-e.on { stroke: var(--accent); stroke-width: 2.6; opacity: 1 }
  .mm-e.dim { opacity: .07 }
  .mm-eh { fill: none; stroke: transparent; stroke-width: 16; pointer-events: stroke; cursor: help }
  #mm.mm-hov .mm-e { opacity: .1 } #mm.mm-hov .mm-n { opacity: .4 }
  #mm .mm-e.hv { stroke: var(--accent); stroke-width: 3; opacity: 1 }
  #mm .mm-n.hv { opacity: 1 } #mm .mm-n.hv .mm-pill { stroke: var(--gc); stroke-width: 2.4 }
  .mm-tip { position: absolute; z-index: 3; max-width: 290px; padding: 8px 11px; border-radius: 12px; background: var(--fg); color: var(--surface); font-size: 13px; line-height: 1.35;
    box-shadow: 0 10px 30px rgba(0,0,0,.25); pointer-events: none; opacity: 0; transform: translateY(4px); transition: opacity .15s, transform .2s }
  .mm-tip.on { opacity: 1; transform: none } .mm-tip b { display: block; font-size: 12px; opacity: .75; margin-bottom: 2px }
  .mm-n { cursor: pointer; transition: opacity .25s; outline: none }
  .mm-pill { fill: var(--surface); stroke: color-mix(in srgb, var(--gc) 45%, var(--line)); stroke-width: 1.3; transition: stroke-width .2s, fill .2s }
  .mm-n:hover .mm-pill, .mm-n:focus-visible .mm-pill { stroke: var(--gc); stroke-width: 2.2 }
  .mm-n.sel .mm-pill { fill: color-mix(in srgb, var(--gc) 16%, var(--surface)); stroke: var(--gc); stroke-width: 2.8 }
  .mm-n.dim { opacity: .25 }
  .mm-l { fill: var(--fg); font-weight: 600 }
  .mm-s { font-size: 13px; font-weight: 700; letter-spacing: -1px }
  .mm-n.t3 .mm-bar, .mm-n.t3 .mm-s { fill: #DC2626 } .mm-n.t2 .mm-bar, .mm-n.t2 .mm-s { fill: #EA580C } .mm-n.t1 .mm-bar, .mm-n.t1 .mm-s { fill: #CA8A04 }
  .mm-mock { fill: #7C3AED; stroke: var(--surface); stroke-width: 2 }
  .mm-panel { position: fixed; z-index: 20; top: 76px; right: 16px; max-height: calc(100vh - 92px); width: min(380px, calc(100vw - 32px)); overflow: auto; padding: 18px 18px 20px; border-radius: 18px;
    background: color-mix(in srgb, var(--surface) 92%, transparent); border: 1px solid var(--line); box-shadow: 0 20px 60px rgba(0,0,0,.2);
    -webkit-backdrop-filter: blur(22px) saturate(1.8); backdrop-filter: blur(22px) saturate(1.8);
    transform: translateX(calc(100% + 24px)); opacity: 0; transition: transform .45s cubic-bezier(.32,.72,0,1), opacity .25s; pointer-events: none }
  .mm-panel.on { transform: none; opacity: 1; pointer-events: auto }
  .mm-panel h3 { margin: 6px 34px 8px 0; font-size: 19px; line-height: 1.25 }
  .mm-panel h4 { margin: 16px 0 6px; font: 600 11.5px var(--f-mono, monospace); letter-spacing: .06em; text-transform: uppercase; color: var(--muted) }
  .mm-eye { display: flex; align-items: center; gap: 7px; font: 600 11.5px var(--f-mono, monospace); letter-spacing: .04em; text-transform: uppercase; color: color-mix(in srgb, var(--gc) 75%, var(--fg)) }
  .mm-eye i { width: 10px; height: 10px; border-radius: 3px; background: var(--gc) }
  .mm-close { position: absolute; top: 12px; right: 12px; width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--sunk); color: var(--muted); display: grid; place-items: center; cursor: pointer; padding: 0 }
  .mm-close svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round }
  .mm-key { font-family: var(--f-script); font-size: 16px; line-height: 1.5 }
  .mm-ict { margin-top: 12px; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-size: 14px }
  .mm-ict.t3 { background: color-mix(in srgb, #DC2626 10%, var(--surface)) } .mm-ict.t2 { background: color-mix(in srgb, #EA580C 10%, var(--surface)) } .mm-ict.t1 { background: color-mix(in srgb, #CA8A04 10%, var(--surface)) }
  .mm-ict.t0 { color: var(--muted) }
  .mm-ict.t3 b { color: #DC2626 } .mm-ict.t2 b { color: #EA580C } .mm-ict.t1 b { color: #A16207 }
  .mm-srcs, .mm-rs { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px }
  .mm-src { font: 600 11px var(--f-mono, monospace); padding: 2px 8px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); color: var(--muted) }
  .mm-src.bb25 { color: #B91C1C; border-color: color-mix(in srgb, #B91C1C 35%, var(--line)) } .mm-src.mock26 { color: #7C3AED; border-color: color-mix(in srgb, #7C3AED 35%, var(--line)) }
  .mm-acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px }
  .mm-links { display: grid; gap: 4px }
  .mm-link { display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 8px 10px; border: 0; border-radius: 10px; background: none; color: var(--fg); font: inherit; cursor: pointer }
  .mm-link:hover { background: var(--sunk) }
  .mm-link i { flex: 0 0 auto; width: 10px; height: 10px; border-radius: 50%; margin-top: 5px }
  .mm-link b { display: block; font-size: 14.5px } .mm-link small { display: block; color: var(--muted); font-size: 13px; line-height: 1.35 }
  .mm-h3 { margin: 26px 0 2px }
  .mm-rank { display: grid; gap: 6px; margin: 10px 0 60px }
  .mm-row { display: grid; grid-template-columns: minmax(170px, 250px) 1fr auto; grid-template-areas: "n b m" ". s s"; align-items: center; gap: 4px 14px; padding: 10px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--fg); font: inherit; text-align: left; cursor: pointer }
  .mm-row:hover { border-color: var(--accent) }
  .mm-rn { grid-area: n; display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 14.5px } .mm-rn i { width: 10px; height: 10px; border-radius: 3px; flex: 0 0 auto }
  .mm-rb { grid-area: b; height: 10px; border-radius: 999px; background: var(--sunk); overflow: hidden } .mm-rb b { display: block; height: 100%; border-radius: inherit }
  .mm-row.t3 .mm-rb b { background: #DC2626 } .mm-row.t2 .mm-rb b { background: #EA580C } .mm-row.t1 .mm-rb b { background: #CA8A04 }
  .mm-rm { grid-area: m; font: 600 12.5px var(--f-mono, monospace); color: var(--muted); white-space: nowrap } .mm-rs { grid-area: s; margin: 0 }
  @media (max-width: 640px) {
    .mm-panel { position: fixed; top: auto; left: 8px; right: 8px; bottom: 8px; width: auto; max-height: 62vh; z-index: 30; transform: translateY(calc(100% + 24px)) }
    .mm-row { grid-template-columns: 1fr auto; grid-template-areas: "n m" "b b" "s s" }
  }
  @media (prefers-reduced-motion: reduce) { .mm-panel, .mm-e, .mm-n { transition: opacity .15s } }`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  if (typeof SI_UI !== "undefined") Object.assign(SI_UI, {
    "Mind map": "Mind map", "Open lesson": SI_UI["Open lesson"] || "Lesson එක open කරන්න", "Connects to": "සම්බන්ධ වෙන්නේ",
    "Where the ICT marks are": "ICT ලකුණු තියෙන තැන්", "ICT lessons only": "ICT lessons විතරක්", "In ICT Prep": "ICT Prep එකේ"
  });

  window.REHEARSAL_MAP = { render };
  /* app.js may already have opened this tab before this file loaded */
  if (document.body && document.body.dataset.mode === "map") render();
})();
