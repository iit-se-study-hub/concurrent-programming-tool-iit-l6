/* CP Rehearsal playground: six small simulators. Each fn(el) draws into el and returns a stop() for its timers.
   Nothing here runs real threads: the simulators step a model of the threads so you can watch every move. */
/* The simulators' rules as plain functions with no DOM, shared by the Playground below and the Game tab (game.js),
   so both always follow the same model. */
window.CP_MODELS = (() => {
  const rnd = (n) => Math.floor(Math.random() * n);
  /* Race: each thread does n increments as read / add / write. With sync, a thread must hold the lock to start. */
  const raceNew = (n, sync) => ({ N: n, count: 0, sync: !!sync, owner: null, done: 0, T: { A: { pc: 0, tmp: null, n: 0, st: "RUNNABLE" }, B: { pc: 0, tmp: null, n: 0, st: "RUNNABLE" } } });
  /* One step of thread k. Returns what happened, in order: blocked | acquire | read | add | write | release. */
  function raceStep(S, k) {
    const t = S.T[k], o = k === "A" ? "B" : "A", ev = []; if (t.n >= S.N) return ev;
    if (S.sync && t.pc === 0 && S.owner !== k) {
      if (S.owner) { t.st = "BLOCKED"; ev.push({ e: "blocked", o }); return ev; }
      S.owner = k; t.st = "RUNNABLE"; ev.push({ e: "acquire" });
    }
    if (t.pc === 0) { t.tmp = S.count; ev.push({ e: "read", v: S.count }); }
    else if (t.pc === 1) { t.tmp++; ev.push({ e: "add", v: t.tmp }); }
    else { S.count = t.tmp; ev.push({ e: "write", v: t.tmp }); t.n++; t.tmp = null;
      if (S.sync) { S.owner = null; ev.push({ e: "release" }); if (S.T[o].st === "BLOCKED") S.T[o].st = "RUNNABLE"; } }
    t.pc = (t.pc + 1) % 3;
    return ev;
  }
  /* Life cycle: from each state, the events that can happen: [event, next state, why, tag]. tag "bad" = an exception, the state doesn't change. */
  const LIFE = {
    NEW: [["start()", "RUNNABLE", "start() asks the JVM for a new thread."], ["run()", "NEW", "run() is just a method call on main: this thread object stays NEW."]],
    RUNNABLE: [["Thread.sleep(1000)", "TIMED_WAITING", "Sleeping keeps any lock it holds.", "sleep"], ["lock.wait()", "WAITING", "wait() releases the lock and waits for notify.", "wait"], ["lock.wait(500)", "TIMED_WAITING", "Timed wait: back after 500 ms or a notify.", "waitT"],
      ["other.join()", "WAITING", "Waits until the other thread ends.", "join"], ["synchronized (lock) – another thread holds it", "BLOCKED", "Wants the monitor lock; must wait for it."], ["run() returns", "TERMINATED", "The thread is finished for good."], ["start() again", "RUNNABLE", "IllegalThreadStateException: a thread can be started only once.", "bad"]],
    BLOCKED: [["owner leaves synchronized", "RUNNABLE", "Got the lock, carries on."]],
    WAITING: [["lock.notify()", "BLOCKED", "Woken, but must win the lock back first (the notifier still holds it).", "w"], ["notifier leaves synchronized", "RUNNABLE", "Re-acquired the lock, returns from wait().", "w2"], ["other thread ends", "RUNNABLE", "join() returns.", "j"], ["interrupt()", "RUNNABLE", "Wakes with InterruptedException."]],
    TIMED_WAITING: [["time runs out", "RUNNABLE", "Back to work.", "t"], ["interrupt()", "RUNNABLE", "Wakes early with InterruptedException."]],
    TERMINATED: [["start()", "TERMINATED", "IllegalThreadStateException: a terminated thread can't be restarted.", "bad"]]
  };
  const lifeNext = (from, ev) => { const a = (LIFE[from] || []).find((x) => x[0] === ev); return a ? { to: a[1], why: a[2], bad: a[3] === "bad" } : null; };
  /* Semaphore: S = { n, permits, fair, q: [ids] }, threads are { id, st: out | wait | in }. */
  const semNew = (n, fair) => ({ n, permits: n, fair: !!fair, q: [] });
  /* acquire() (or tryAcquire() when tryOnly): "in" = got a permit, "false" = tryAcquire gave up, "wait" = joined the queue */
  function semAcquire(S, t, tryOnly) {
    if (S.permits > 0 && (!S.fair || !S.q.length)) { S.permits--; t.st = "in"; return "in"; }
    if (tryOnly) return "false";
    t.st = "wait"; S.q.push(t.id); return "wait";
  }
  /* release(): one permit back (even with no acquire() first), then wake waiters. Returns the woken [{ id, i }], i = place in the queue. */
  function semRelease(S, T) { S.permits++; return semWake(S, T); }
  function semWake(S, T) {
    const out = [];
    while (S.permits > 0 && S.q.length) {
      const i = S.fair ? 0 : rnd(S.q.length), id = S.q.splice(i, 1)[0], t = T.find((x) => x.id === id);
      S.permits--; t.st = "in"; out.push({ id, i });
    }
    return out;
  }
  /* Dining philosophers: which fork philosopher i reaches for first and second. rule: naive | order | try */
  const forkPair = (i, N, rule) => { const l = i, r = (i + 1) % N; return rule === "order" ? [Math.min(l, r), Math.max(l, r)] : [l, r]; };
  /* ThreadPoolExecutor: c = { core, max, q, dur, pol }. S = { c, W: [workers], Q: [task ids], lost, rej, caller, wn }. */
  const poolNew = (c) => ({ c, W: [], Q: [], n: 0, done: 0, rej: 0, lost: [], caller: null, wn: 0 });
  const poolWorker = (S, task) => { S.wn++; const w = { name: "pool-1-thread-" + S.wn, task, left: S.c.dur, idle: 0 }; S.W.push(w); return w; };
  /* Where a newly submitted task goes: core (new core thread), idle (a free thread takes it), queue, extra (new thread above core),
     or reject (then pol says what the policy did: Abort / Discard / DiscardOldest (old = the dropped task, or none) / CallerRuns). */
  function poolSubmit(S, id) {
    const c = S.c;
    if (S.W.length < c.core) return { kind: "core", w: poolWorker(S, id) };
    if (S.W.some((w) => !w.task) && (c.q === 0 || !S.Q.length)) { const w = S.W.find((x) => !x.task); w.task = id; w.left = c.dur; w.idle = 0; return { kind: "idle", w }; }
    if (S.Q.length < c.q) { S.Q.push(id); return { kind: "queue" }; }
    if (S.W.length < c.max) return { kind: "extra", w: poolWorker(S, id) };
    S.rej++;
    if (c.pol === "CallerRuns") { S.caller = { task: id, left: c.dur }; return { kind: "reject", pol: "CallerRuns" }; }
    if (c.pol === "DiscardOldest" && S.Q.length) { const old = S.Q.shift(); S.lost.push(old); S.Q.push(id); return { kind: "reject", pol: "DiscardOldest", old }; }
    S.lost.push(id); return { kind: "reject", pol: c.pol };
  }
  return { raceNew, raceStep, LIFE, lifeNext, semNew, semAcquire, semRelease, semWake, forkPair, poolNew, poolSubmit };
})();

window.CP_PLAY = ({ $, esc, md, tr, srcBtn, statesSvg }) => {
const M = window.CP_MODELS;
const chip = (st) => `<span class="st st-${st}">${st}</span>`;
const logBox = (id) => `<div class="log" id="${id}" aria-live="polite"></div>`;
const logger = (id, max = 14) => { const lines = []; return (html) => { lines.unshift(html); if (lines.length > max) lines.pop(); const el = $(id); if (el) el.innerHTML = lines.map((l) => `<div>${l}</div>`).join(""); }; };
const rnd = (n) => Math.floor(Math.random() * n);
const lead = (t) => tr(t).replace(/«([^»]*)»/g, "<code>$1</code>");

/* ── 1. Race condition: two threads doing count++ as read / add / write ── */
function pgRace(el) {
  const N = 2, LINES = ["int tmp = count;   // read", "tmp = tmp + 1;     // add", "count = tmp;       // write"];
  let S;
  const reset = () => { S = M.raceNew(N, $("r-sync") ? $("r-sync").checked : false); };
  el.innerHTML = `<div class="pg"><h2>${tr("Race condition: count++ is three steps")}</h2>
  <p class="lead">${lead("Two threads each add 1 to «count» twice, so the answer should be 4. Step the threads yourself and try to lose an update. Then tick <b>synchronized</b> and try again.")}</p>
  <div class="presets"><span>${tr("Try:")}</span><button class="btn sm" id="r-lost">${tr("Show a lost update")}</button><button class="btn sm" id="r-auto">${tr("Random run")}</button><button class="btn sm" id="r-reset">${tr("Reset")}</button>
  <label class="tick"><input type="checkbox" id="r-sync"> <code>synchronized</code></label>${srcBtn("P2-13")}</div>
  <div class="race"><div class="thr" id="r-A"></div><div class="shared" id="r-sh"></div><div class="thr" id="r-B"></div></div>${logBox("r-log")}</div>`;
  const log = logger("r-log");
  const paint = () => {
    ["A", "B"].forEach((k) => {
      const t = S.T[k], fin = t.n >= N;
      $("r-" + k).innerHTML = `<div class="thead"><b>${tr("Thread")} ${k}</b>${chip(fin ? "TERMINATED" : t.st)}</div>
        <pre class="lines">${S.sync ? `<span class="${!fin && t.pc === 0 && S.owner !== k ? "cur" : ""}">synchronized (this) {</span>\n` : ""}${LINES.map((l, i) => `<span class="${!fin && t.pc === i && (!S.sync || S.owner === k || i > 0) ? "cur" : ""}">${S.sync ? "  " : ""}${esc(l)}</span>`).join("\n")}${S.sync ? "\n}" : ""}</pre>
        <div class="kv"><span>tmp = <b>${t.tmp == null ? "–" : t.tmp}</b></span><span>${tr("done")}: ${t.n}/${N}</span></div>
        <button class="btn primary" data-step="${k}" ${fin ? "disabled" : ""}>${tr("Step {0}", k)}</button>`;
    });
    const expect = S.T.A.n + S.T.B.n, end = S.T.A.n >= N && S.T.B.n >= N;
    $("r-sh").innerHTML = `<div class="eyebrow">${tr("shared memory")}</div><div class="big">count = ${S.count}</div><div class="kv"><span>${tr("increments finished")}: ${expect}</span>${S.sync ? `<span>${tr("lock held by")}: <b>${S.owner || "–"}</b></span>` : ""}</div>${S.count < expect ? `<div class="verdict bad">${tr("Lost update! {0} increments finished but count is {1}", expect, S.count)}</div>` : end ? `<div class="verdict ok">${tr("Correct: 4")}</div>` : ""}`;
    el.querySelectorAll("[data-step]").forEach((b) => b.onclick = () => step(b.dataset.step));
  };
  const step = (k) => {
    const ev = M.raceStep(S, k); if (!ev.length) return;
    ev.forEach((x) => log(`${k}: ${x.e === "blocked" ? tr("wants the lock but {0} holds it → BLOCKED", x.o) : x.e === "acquire" ? tr("acquires the lock") : x.e === "read" ? tr("reads count = {0}", x.v) : x.e === "add" ? "tmp = " + x.v : x.e === "write" ? tr("writes count = {0}", x.v) : tr("releases the lock")}`));
    paint();
  };
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; };
  $("r-reset").onclick = () => { stop(); reset(); $("r-log").innerHTML = ""; paint(); };
  $("r-sync").onchange = () => { stop(); reset(); $("r-log").innerHTML = ""; paint(); };
  $("r-lost").onclick = () => { stop(); $("r-sync").checked = false; reset(); $("r-log").innerHTML = ""; paint(); const seq = ["A", "B", "A", "A", "B", "B"]; let i = 0; timer = setInterval(() => { if (i >= seq.length) return stop(); step(seq[i++]); }, 650); };
  $("r-auto").onclick = () => { stop(); reset(); $("r-log").innerHTML = ""; paint(); timer = setInterval(() => { const live = ["A", "B"].filter((k) => S.T[k].n < N); if (!live.length) return stop(); step(live[rnd(live.length)]); }, 420); };
  reset(); paint();
  return stop;
}

/* ── 2. Thread life cycle: press the action, watch the state ── */
function pgLife(el) {
  let st = "NEW", why = null, lockHeld = false;
  const A = M.LIFE;
  el.innerHTML = `<div class="pg"><h2>${tr("Thread life-cycle explorer")}</h2><p class="lead">${lead("Pick what happens to the thread and watch «getState()». Only the moves that are possible from the current state are offered.")}</p>
    <div class="presets">${srcBtn("L3-27")}${srcBtn("P2-07")}<button class="btn sm" id="l-reset">${tr("New thread")}</button></div>
    <div class="diagram" id="l-svg"></div><div class="lifeacts" id="l-acts"></div>${logBox("l-log")}</div>`;
  const log = logger("l-log");
  const paint = () => {
    $("l-svg").innerHTML = statesSvg(st, "lp");
    let acts = A[st];
    if (st === "WAITING") acts = acts.filter((a) => why === "wait" ? (a[3] === "w" || a[0] === "interrupt()") : why === "join" ? (a[3] === "j" || a[0] === "interrupt()") : true);
    if (st === "BLOCKED" && why === "notified") acts = [["notifier leaves synchronized", "RUNNABLE", "Re-acquired the lock, returns from wait()."]];
    if (st === "TIMED_WAITING" && why === "waitT") acts = [["time runs out", "BLOCKED", "Time is up, but wait(500) must re-acquire the lock first."], ["lock.notify()", "BLOCKED", "Notified early; must re-acquire the lock."], ["interrupt()", "BLOCKED", "Interrupted; re-acquires the lock, then throws InterruptedException."]];
    $("l-acts").innerHTML = `<div class="eyebrow">${tr("Now: {0}. What happens next?", st)}</div>` + acts.map((a, i) => `<button class="btn" data-a="${i}"><code>${esc(a[0])}</code></button>`).join("");
    $("l-acts").querySelectorAll("[data-a]").forEach((b) => b.onclick = () => {
      const a = acts[+b.dataset.a];
      if (a[3] === "bad") { log(`<span class="err">${esc(a[0])} → ${tr(a[2])}</span>`); return; }
      const from = st; st = a[1];
      why = a[3] === "wait" ? "wait" : a[3] === "join" ? "join" : a[3] === "waitT" ? "waitT" : a[3] === "w" ? "notified" : (st === "BLOCKED" && from === "TIMED_WAITING") ? "notified" : null;
      log(`<code>${esc(a[0])}</code>: ${from} → <b>${st}</b>. ${tr(a[2])}`); paint();
    });
  };
  $("l-reset").onclick = () => { st = "NEW"; why = null; $("l-log").innerHTML = ""; log(`<code>Thread t = new Thread(task);</code> → <b>NEW</b>`); paint(); };
  $("l-reset").click();
}

/* ── 3. Semaphore: permits, a queue, fair or unfair ── */
function pgSem(el) {
  let S;
  const reset = () => { const n = +$("s-n").value, f = $("s-fair").checked; S = Object.assign(M.semNew(n, f), { T: Array.from({ length: 6 }, (_, i) => ({ id: "T" + (i + 1), st: "out" })) }); $("s-log").innerHTML = ""; log(`<code>new Semaphore(${n}${f ? ", true" : ""})</code> → availablePermits = ${n}`); paint(); };
  el.innerHTML = `<div class="pg"><h2>${tr("Semaphore simulator")}</h2><p class="lead">${lead("Each thread card is a thread. Click one outside to call «acquire()», click one inside to call «release()». Watch the permits and the queue.")}</p>
    <div class="presets"><label>${tr("permits")} <input type="number" id="s-n" min="0" max="5" value="2" style="width:56px"></label><label class="tick"><input type="checkbox" id="s-fair" checked> ${tr("fair (FIFO)")}</label>
    <label class="tick"><input type="checkbox" id="s-try"> ${tr("use tryAcquire()")}</label><button class="btn sm" id="s-reset">${tr("Reset")}</button><button class="btn sm" id="s-leak">${tr("main calls release() without acquire()")}</button>${srcBtn("V4-02")}${srcBtn("V4-15")}</div>
    <div class="semgrid"><div><div class="eyebrow">${tr("outside")}</div><div class="pile" id="s-out"></div></div><div><div class="eyebrow">${tr("waiting in acquire()")}</div><div class="pile q" id="s-q"></div></div><div><div class="eyebrow">${tr("inside (holding a permit)")}</div><div class="pile in" id="s-in"></div></div></div>
    <div class="kv big2" id="s-kv"></div>${logBox("s-log")}</div>`;
  const log = logger("s-log");
  const card = (t) => `<button class="tcard tc-${t.st}" data-t="${t.id}">${t.id}<small>${t.st === "out" ? "acquire()" : t.st === "in" ? "release()" : "WAITING"}</small></button>`;
  const paint = () => {
    $("s-out").innerHTML = S.T.filter((t) => t.st === "out").map(card).join("");
    $("s-q").innerHTML = S.q.map((id) => card(S.T.find((t) => t.id === id))).join("") || `<span class="note">${tr("empty")}</span>`;
    $("s-in").innerHTML = S.T.filter((t) => t.st === "in").map(card).join("");
    $("s-kv").innerHTML = `<span>availablePermits() = <b>${S.permits}</b></span><span>getQueueLength() = <b>${S.q.length}</b></span><span>${tr("inside")} = <b>${S.T.filter((t) => t.st === "in").length}</b></span>${S.permits > S.n ? `<span class="err">${tr("More permits than you started with: a release() without acquire()")}</span>` : ""}`;
    el.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => act(b.dataset.t));
  };
  const act = (id) => {
    const t = S.T.find((x) => x.id === id);
    if (t.st === "out") {
      const r = M.semAcquire(S, t, $("s-try").checked);
      if (r === "in") log(`${id}: ${$("s-try").checked ? "tryAcquire() → true" : "acquire()"} → ${tr("gets a permit")} (${S.permits} ${tr("left")})`);
      else if (r === "false") log(`${id}: tryAcquire() → <b>false</b>, ${tr("does something else (no waiting)")}`);
      else log(`${id}: acquire() → ${tr("no permit, joins the queue")} (WAITING)`);
    } else if (t.st === "in") {
      t.st = "out"; S.permits++; log(`${id}: release() → permits = ${S.permits}`); wake();
    } else log(`${id}: ${tr("is blocked inside acquire() and can't do anything until it gets a permit")}`);
    paint();
  };
  const wake = () => M.semWake(S, S.T).forEach(({ id, i }) => log(`→ ${id} ${tr("wakes and takes the permit")}${S.fair ? ` (${tr("first in line")})` : i ? ` (${tr("unfair: not the first in line!")})` : ""}`));
  $("s-reset").onclick = reset; $("s-n").onchange = reset; $("s-fair").onchange = reset;
  $("s-leak").onclick = () => { S.permits++; log(`<span class="err">main: release() ${tr("without acquire() → permits = {0}", S.permits)}</span>`); wake(); paint(); };
  reset();
}

/* ── 4. Producer-consumer: a bounded buffer with live threads ── */
function pgPC(el) {
  let S, timer = null;
  const MODES = { sync: ["wait()", "notifyAll()", "synchronized + wait/notify"], cond: ["notFull.await()", "notEmpty.signal()", "ReentrantLock + Conditions"], sem: ["empty.acquire()", "full.release()", "three semaphores"], bq: ["queue.put()", "(built in)", "BlockingQueue.put/take"] };
  el.innerHTML = `<div class="pg"><h2>${tr("Producer–consumer: a bounded buffer")}</h2><p class="lead">${lead("Producers make items and «put» them; consumers «take» them. A producer waits when the buffer is full, a consumer when it is empty. Change the speeds and the size and watch who waits.")}</p>
    <div class="inrow">
      <label>${tr("buffer size")} <input type="range" id="p-cap" min="1" max="8" value="3"><span id="p-capv"></span></label>
      <label>${tr("producers")} <input type="range" id="p-np" min="1" max="3" value="1"><span id="p-npv"></span></label>
      <label>${tr("consumers")} <input type="range" id="p-nc" min="1" max="3" value="1"><span id="p-ncv"></span></label>
      <label>${tr("produce time")} <input type="range" id="p-pt" min="2" max="20" value="5"><span id="p-ptv"></span></label>
      <label>${tr("consume time")} <input type="range" id="p-ct" min="2" max="20" value="10"><span id="p-ctv"></span></label>
      <label>${tr("written with")} <select id="p-mode">${Object.entries(MODES).map(([k, v]) => `<option value="${k}">${v[2]}</option>`).join("")}</select></label>
    </div>
    <div class="presets"><button class="btn primary" id="p-run">${tr("Run")}</button><button class="btn sm" id="p-reset">${tr("Reset")}</button>${srcBtn("L3-19")}${srcBtn("V4-19")}</div>
    <div class="pcview"><div class="who" id="p-prod"></div><div><div class="slots" id="p-slots"></div><div class="kv" id="p-kv"></div></div><div class="who" id="p-cons"></div></div>${logBox("p-log")}</div>`;
  const log = logger("p-log", 10);
  const v = (id) => +$(id).value;
  const reset = () => {
    stop(); const np = v("p-np"), nc = v("p-nc");
    S = { cap: v("p-cap"), buf: [], next: 1, made: 0, eaten: 0, P: Array.from({ length: np }, (_, i) => ({ id: "Producer-" + (i + 1), st: "RUNNABLE", t: rnd(v("p-pt")) + 1, item: null })), C: Array.from({ length: nc }, (_, i) => ({ id: "Consumer-" + (i + 1), st: "RUNNABLE", t: rnd(v("p-ct")) + 1 })) };
    ["p-cap", "p-np", "p-nc", "p-pt", "p-ct"].forEach((id) => $(id + "v").textContent = id === "p-pt" || id === "p-ct" ? (v(id) / 10).toFixed(1) + " s" : v(id));
    $("p-log").innerHTML = ""; paint();
  };
  const paint = () => {
    const M = MODES[$("p-mode").value];
    const row = (t, kind) => `<div class="trow">${chip(t.st)}<b>${t.id}</b><small>${t.st === "WAITING" ? esc(kind === "p" ? M[0] : M[0].replace("notFull", "notEmpty").replace("empty.", "full.").replace("put", "take")) + " · " + tr(kind === "p" ? "buffer full" : "buffer empty") : tr(kind === "p" ? "making an item" : "using an item")}</small></div>`;
    $("p-prod").innerHTML = `<div class="eyebrow">${tr("producers")}</div>` + S.P.map((t) => row(t, "p")).join("");
    $("p-cons").innerHTML = `<div class="eyebrow">${tr("consumers")}</div>` + S.C.map((t) => row(t, "c")).join("");
    $("p-slots").innerHTML = Array.from({ length: S.cap }, (_, i) => `<span class="slot${i < S.buf.length ? " full" : ""}">${i < S.buf.length ? S.buf[i] : ""}</span>`).join("");
    const sem = $("p-mode").value === "sem" ? `<span>empty = <b>${S.cap - S.buf.length}</b></span><span>full = <b>${S.buf.length}</b></span><span>mutex = <b>1</b></span>` : "";
    $("p-kv").innerHTML = `<span>${tr("in buffer")}: <b>${S.buf.length}/${S.cap}</b></span><span>${tr("produced")}: ${S.made}</span><span>${tr("consumed")}: ${S.eaten}</span>${sem}`;
  };
  const wakeAll = (list) => list.forEach((t) => { if (t.st === "WAITING") { t.st = "RUNNABLE"; t.retry = true; } });
  const tick = () => {
    const M = MODES[$("p-mode").value];
    [...S.P.map((t) => ["p", t]), ...S.C.map((t) => ["c", t])].sort(() => Math.random() - 0.5).forEach(([k, t]) => {
      if (t.st === "WAITING") return;
      if (!t.retry && --t.t > 0) return;
      t.retry = false;
      if (k === "p") {
        if (S.buf.length >= S.cap) { if (t.st !== "WAITING") log(`${t.id}: ${tr("buffer full")} → <code>${esc(M[0])}</code> (WAITING)`); t.st = "WAITING"; return; }
        S.buf.push(S.next++); S.made++; t.st = "RUNNABLE"; t.t = v("p-pt"); log(`${t.id} ${tr("put")} ${S.buf[S.buf.length - 1]}`); wakeAll(S.C);
      } else {
        if (!S.buf.length) { if (t.st !== "WAITING") log(`${t.id}: ${tr("buffer empty")} → <code>${esc(M[0].replace("notFull", "notEmpty").replace("empty.", "full.").replace("put", "take"))}</code> (WAITING)`); t.st = "WAITING"; return; }
        const it = S.buf.shift(); S.eaten++; t.st = "RUNNABLE"; t.t = v("p-ct"); log(`${t.id} ${tr("took")} ${it}`); wakeAll(S.P);
      }
    });
    paint();
  };
  const stop = () => { clearInterval(timer); timer = null; if ($("p-run")) $("p-run").textContent = tr("Run"); };
  $("p-run").onclick = () => { if (timer) return stop(); timer = setInterval(tick, 100); $("p-run").textContent = tr("Pause"); };
  $("p-reset").onclick = reset; ["p-cap", "p-np", "p-nc"].forEach((id) => $(id).oninput = reset);
  ["p-pt", "p-ct"].forEach((id) => $(id).oninput = () => { $(id + "v").textContent = (v(id) / 10).toFixed(1) + " s"; });
  $("p-mode").onchange = paint;
  reset();
  return stop;
}

/* ── 5. Deadlock: dining philosophers ── */
function pgDead(el) {
  const N = 5; let S, timer = null;
  el.innerHTML = `<div class="pg"><h2>${tr("Dining philosophers: make a deadlock, then prevent it")}</h2><p class="lead">${lead("Each philosopher needs both neighbouring forks to eat. With the naive rule everyone takes the left fork first; press <b>Everyone grabs left</b> to see the circular wait.")}</p>
    <div class="presets"><label>${tr("rule")} <select id="d-rule"><option value="naive">${tr("left fork, then right (naive)")}</option><option value="order">${tr("lower-numbered fork first (lock ordering)")}</option><option value="try">${tr("tryLock: give up after a while and back off")}</option></select></label>
    <button class="btn primary" id="d-run">${tr("Run")}</button><button class="btn sm" id="d-grab">${tr("Everyone grabs left")}</button><button class="btn sm" id="d-reset">${tr("Reset")}</button>${srcBtn("I1-12")}${srcBtn("V4-30")}</div>
    <div class="dining"><div id="d-svg"></div><div><div class="kv" id="d-kv"></div><div id="d-verdict"></div>${logBox("d-log")}</div></div></div>`;
  const log = logger("d-log", 10);
  const forksOf = (i) => M.forkPair(i, N, $("d-rule").value);
  const reset = () => { stop(); S = { fork: Array(N).fill(-1), P: Array.from({ length: N }, () => ({ st: "think", t: rnd(15) + 3, wait: 0, meals: 0 })), dead: false }; $("d-log").innerHTML = ""; paint(); };
  const paint = () => {
    const cx = 160, cy = 150, R = 105;
    let s = `<svg viewBox="0 0 320 300" width="320" style="max-width:100%;height:auto" role="img" aria-label="${tr("Round table with five philosophers")}"><circle class="table" cx="${cx}" cy="${cy}" r="70"/>`;
    for (let f = 0; f < N; f++) { const a = (f + 0.5) / N * 2 * Math.PI - Math.PI / 2, o = S.fork[f];
      let x = cx + Math.cos(a) * 62, y = cy + Math.sin(a) * 62;
      if (o >= 0) { const pa = o / N * 2 * Math.PI - Math.PI / 2; x = (x + cx + Math.cos(pa) * R) / 2; y = (y + cy + Math.sin(pa) * R) / 2; }
      s += `<g class="fork${o >= 0 ? " held" : ""}"><line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 14}" transform="rotate(${a * 180 / Math.PI + 90} ${x} ${y})"/><text class="tm" x="${x}" y="${y + 4}" dx="10">f${f}</text></g>`; }
    S.P.forEach((p, i) => { const a = i / N * 2 * Math.PI - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      s += `<circle class="phil phil-${p.st}" cx="${x}" cy="${y}" r="24"/><text class="tx" x="${x}" y="${y + 1}" text-anchor="middle" font-weight="700">P${i}</text><text class="tm" x="${x}" y="${y + 14}" text-anchor="middle">${p.st === "eat" ? tr("eats") : p.st === "think" ? tr("thinks") : p.st === "has1" ? tr("1 fork") : tr("hungry")}</text>`; });
    $("d-svg").innerHTML = s + "</svg>";
    $("d-kv").innerHTML = S.P.map((p, i) => `<span>P${i}: ${p.meals} ${tr("meals")}</span>`).join("");
    $("d-verdict").innerHTML = S.dead ? `<div class="verdict bad">${tr("DEADLOCK: every philosopher holds one fork and waits for the next. Circular wait, nobody can move.")}</div>` : "";
  };
  const tryTake = (f, i) => { if (S.fork[f] < 0) { S.fork[f] = i; return true; } return false; };
  const tick = () => {
    if (S.dead) return;
    const order = [...Array(N).keys()].sort(() => Math.random() - 0.5);
    for (const i of order) {
      const p = S.P[i], [a, b] = forksOf(i);
      if (p.st === "think") { if (--p.t <= 0) p.st = "hungry"; }
      else if (p.st === "hungry") { if (tryTake(a, i)) { p.st = "has1"; p.wait = 0; log(`P${i} ${tr("takes")} f${a}`); } }
      else if (p.st === "has1") {
        if (tryTake(b, i)) { p.st = "eat"; p.t = 6 + rnd(6); log(`P${i} ${tr("takes")} f${b} ${tr("and eats")}`); }
        else if ($("d-rule").value === "try" && ++p.wait > 4) { S.fork[a] = -1; p.st = "think"; p.t = 2 + rnd(8); log(`P${i}: tryLock(f${b}) ${tr("timed out → puts f{0} back and backs off", a)}`); }
      } else if (p.st === "eat") { if (--p.t <= 0) { S.fork[a] = S.fork[b] = -1; p.meals++; p.st = "think"; p.t = 5 + rnd(15); } }
    }
    if (S.P.every((p) => p.st === "has1") && S.fork.every((o) => o >= 0)) { S.dead = true; stop(); log(`<span class="err">${tr("Deadlock detected")}</span>`); }
    paint();
  };
  const stop = () => { clearInterval(timer); timer = null; if ($("d-run")) $("d-run").textContent = tr("Run"); };
  $("d-run").onclick = () => { if (timer) return stop(); if (S.dead) reset(); timer = setInterval(tick, 160); $("d-run").textContent = tr("Pause"); };
  $("d-grab").onclick = () => { reset(); S.P.forEach((p) => { p.st = "hungry"; }); for (let i = 0; i < N; i++) { const [a] = forksOf(i); if (tryTake(a, i)) { S.P[i].st = "has1"; log(`P${i} ${tr("takes")} f${a}`); } } paint(); tick(); };
  $("d-reset").onclick = reset; $("d-rule").onchange = reset;
  reset();
  return stop;
}

/* ── 6. Thread pool: core, queue, max, rejection ── */
function pgPool(el) {
  const PRE = [
    { label: "newFixedThreadPool(2)", core: 2, max: 2, q: Infinity, pol: "Abort", src: "N5-11" },
    { label: "newCachedThreadPool()", core: 0, max: 12, q: 0, pol: "Abort", src: "N5-12" },
    { label: "newSingleThreadExecutor()", core: 1, max: 1, q: Infinity, pol: "Abort", src: "N5-13" },
    { label: "W7 CustomThreadPool", core: 2, max: 4, q: 5, pol: "DiscardOldest", src: "R8-01" },
    { label: "Tutorial 8 Q2", core: 2, max: 4, q: 3, pol: "CallerRuns", src: "T8-03" }
  ];
  let S, timer = null;
  el.innerHTML = `<div class="pg"><h2>${tr("ThreadPoolExecutor simulator")}</h2><p class="lead">${lead("Submit tasks and watch the order: core threads first, then the queue, then extra threads up to max, then the rejection policy. Each task takes a few seconds.")}</p>
    <div class="presets"><span>${tr("Presets:")}</span>${PRE.map((p, i) => `<button class="btn sm" data-pre="${i}"><code>${esc(p.label)}</code></button>`).join("")}</div>
    <div class="inrow">
      <label>core <input type="number" id="t-core" min="0" max="6" value="2"></label><label>max <input type="number" id="t-max" min="1" max="12" value="4"></label>
      <label>${tr("queue capacity (blank = unbounded)")} <input type="text" id="t-q" value="3"></label><label>${tr("task time (s)")} <input type="number" id="t-dur" min="1" max="20" value="6"></label>
      <label>keepAlive (s) <input type="number" id="t-ka" min="1" max="30" value="4"></label>
      <label>${tr("rejection policy")} <select id="t-pol">${["Abort", "CallerRuns", "Discard", "DiscardOldest"].map((p) => `<option>${p}</option>`).join("")}</select></label>
    </div>
    <div class="presets"><button class="btn primary" id="t-one">submit(task)</button><button class="btn" id="t-five">${tr("submit 5")}</button><button class="btn" id="t-run">${tr("Pause")}</button><button class="btn sm" id="t-reset">${tr("Apply settings / reset")}</button>${srcBtn("N5-17")}${srcBtn("E7-07")}</div>
    <div class="poolview"><div><div class="eyebrow">${tr("worker threads")}</div><div id="t-workers" class="workers"></div></div><div><div class="eyebrow" id="t-qh"></div><div id="t-queue" class="slots q"></div></div><div><div class="eyebrow">${tr("caller (main)")}</div><div id="t-caller"></div></div></div>
    <div class="kv" id="t-kv"></div>${logBox("t-log")}</div>`;
  const log = logger("t-log", 12);
  const cfg = () => ({ core: +$("t-core").value, max: Math.max(+$("t-max").value, +$("t-core").value, 1), q: $("t-q").value.trim() === "" ? Infinity : Math.max(0, +$("t-q").value), dur: +$("t-dur").value * 10, ka: +$("t-ka").value * 10, pol: $("t-pol").value });
  const reset = () => { S = M.poolNew(cfg()); $("t-log").innerHTML = ""; log(`<code>new ThreadPoolExecutor(${S.c.core}, ${S.c.max}, …, ${S.c.q === Infinity ? "new LinkedBlockingQueue<>()" : S.c.q === 0 ? "new SynchronousQueue<>()" : `new ArrayBlockingQueue<>(${S.c.q})`}, ${S.c.pol}Policy)</code>`); paint(); };
  const submit = () => {
    if (S.caller) { log(tr("main is busy running a task itself (CallerRuns), so it can't submit yet")); return; }
    const id = ++S.n, r = M.poolSubmit(S, id);
    if (r.kind === "core") log(`task ${id}: ${tr("fewer than core threads → new thread {0}", r.w.name)}`);
    else if (r.kind === "idle") log(`task ${id}: ${tr("an idle thread takes it from the queue straight away ({0})", r.w.name)}`);
    else if (r.kind === "queue") log(`task ${id}: ${tr("core threads busy → waits in the queue")}`);
    else if (r.kind === "extra") log(`task ${id}: ${tr("queue full → extra thread {0} (up to max)", r.w.name)}`);
    else if (r.pol === "Abort") log(`<span class="err">task ${id}: RejectedExecutionException (AbortPolicy)</span>`);
    else if (r.pol === "Discard") log(`<span class="err">task ${id}: ${tr("silently dropped (DiscardPolicy)")}</span>`);
    else if (r.pol === "DiscardOldest" && r.old == null) log(`<span class="err">task ${id}: ${tr("nothing queued to drop, so the new task is lost (DiscardOldestPolicy)")}</span>`);
    else if (r.pol === "DiscardOldest") log(`<span class="err">task ${id}: ${tr("drops the oldest queued task {0} and takes its place (DiscardOldestPolicy)", r.old)}</span>`);
    else log(`task ${id}: ${tr("main runs it itself (CallerRunsPolicy) and can't submit until it finishes")}`);
    paint();
  };
  const tick = () => {
    const c = S.c;
    if (S.caller && --S.caller.left <= 0) { log(`main: ${tr("finished task {0}", S.caller.task)}`); S.done++; S.caller = null; }
    S.W.forEach((w) => {
      if (w.task) { if (--w.left <= 0) { S.done++; log(`${w.name}: ${tr("finished task {0}", w.task)}`); w.task = null; w.idle = 0; } }
      if (!w.task && S.Q.length) { w.task = S.Q.shift(); w.left = c.dur; w.idle = 0; }
      else if (!w.task) w.idle++;
    });
    const extra = S.W.length - c.core;
    if (extra > 0) { const dying = S.W.filter((w) => !w.task && w.idle > c.ka).slice(0, extra); dying.forEach((w) => log(`${w.name}: ${tr("idle longer than keepAlive → ends")}`)); S.W = S.W.filter((w) => !dying.includes(w)); }
    paint();
  };
  const paint = () => {
    const c = S.c;
    $("t-workers").innerHTML = S.W.map((w, i) => `<div class="wk${w.task ? " busy" : ""}${i >= c.core ? " xtra" : ""}"><b>${w.name}</b><span>${w.task ? "task " + w.task : tr("idle")}</span>${w.task ? `<i style="width:${100 - 100 * w.left / c.dur}%"></i>` : ""}<small>${i >= c.core ? tr("extra") : "core"}</small></div>`).join("") || `<span class="note">${tr("no threads yet (they are created as tasks arrive)")}</span>`;
    $("t-qh").textContent = c.q === Infinity ? tr("queue (unbounded)") : c.q === 0 ? tr("queue (SynchronousQueue: holds nothing)") : tr("queue ({0} slots)", c.q);
    const slots = c.q === Infinity ? Math.max(S.Q.length, 4) : c.q;
    $("t-queue").innerHTML = Array.from({ length: slots }, (_, i) => `<span class="slot${i < S.Q.length ? " full" : ""}">${i < S.Q.length ? S.Q[i] : ""}</span>`).join("") + (c.q === Infinity ? `<span class="slot more">…</span>` : "") || `<span class="note">–</span>`;
    $("t-caller").innerHTML = S.caller ? `<div class="wk busy"><b>main</b><span>task ${S.caller.task}</span><i style="width:${100 - 100 * S.caller.left / c.dur}%"></i></div>` : `<span class="note">${tr("free to submit")}</span>`;
    $("t-kv").innerHTML = `<span>${tr("threads")}: <b>${S.W.length}</b> (core ${c.core}, max ${c.max})</span><span>${tr("queued")}: <b>${S.Q.length}</b></span><span>${tr("finished")}: ${S.done}</span><span>${tr("rejected")}: ${S.rej}</span>${S.lost.length ? `<span class="err">${tr("lost tasks")}: ${S.lost.join(", ")}</span>` : ""}`;
    $("t-run").textContent = tr(timer ? "Pause" : "Run");
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => { if (!timer) timer = setInterval(tick, 100); };
  el.querySelectorAll("[data-pre]").forEach((b) => b.onclick = () => { const p = PRE[+b.dataset.pre]; $("t-core").value = p.core; $("t-max").value = p.max; $("t-q").value = p.q === Infinity ? "" : p.q; $("t-pol").value = p.pol; reset(); });
  $("t-one").onclick = submit; $("t-five").onclick = () => { for (let i = 0; i < 5; i++) submit(); };
  $("t-run").onclick = () => { timer ? stop() : start(); paint(); };
  $("t-reset").onclick = reset;
  reset(); start(); paint();
  return stop;
}

return [
  { name: "Race condition", fn: pgRace }, { name: "Thread life cycle", fn: pgLife }, { name: "Semaphore", fn: pgSem },
  { name: "Producer–consumer", fn: pgPC }, { name: "Deadlock", fn: pgDead }, { name: "Thread pool", fn: pgPool }
];
};
