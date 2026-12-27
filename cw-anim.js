/* CW tab: animations of every thread and queue in the two coursework programs.
   Each scene is a pure function of time (draw(t)), so play, step, scrub and slow all use the same code.
   Use: REHEARSAL_CWA.html("vt") for the markup, then REHEARSAL_CWA.mount(root) once it is in the page. */
(function () {
  const { cx } = REHEARSAL_CWI;
  const W = 1000, H = 500;
  let x, clk = 0;   /* clk: a clock that keeps running during reading pauses, so characters never freeze */
  const cl = (v) => Math.max(0, Math.min(1, v)), ez = (t, a, d) => { const k = cl((t - a) / d); return k * k * (3 - 2 * k); };
  const INK = "#2b2b3a", MUT = "#6d6d80", LINE = "#cfcfe0";
  const ST = { run: ["#7fdc9b", "#1E8E3E"], wait: ["#d5d0ea", "#7b72a8"], ready: ["#ffd08a", "#d9730d"], fail: ["#ffb0a8", "#c5281c"], done: ["#d9f2e0", "#8fc7a1"] };
  const TK = { P: ["#FFE7CF", "#B5520A"], B: ["#FBD9D6", "#B3261E"], N: ["#D8E7FD", "#1F5FC4"], T: ["#E6E1FB", "#5746C4"] };
  const T = (s, X, Y, size, col, o = {}) => { x.save(); x.globalAlpha *= o.a ?? 1; x.font = `${o.w || 700} ${size}px ${o.m ? '"JetBrains Mono",Consolas,monospace' : 'Archivo,"Segoe UI",sans-serif'}`; x.textAlign = o.al || "center"; x.textBaseline = "middle"; x.fillStyle = col || INK; x.fillText(s, X, Y); x.restore(); };
  const R = (X, Y, w, h, r, f, s, lw = 3, dash) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.save(); if (dash) x.setLineDash(dash); x.strokeStyle = s; x.lineWidth = lw; x.stroke(); x.restore(); } };
  /* keys: [time, x, y, state]; each move starts at its time and takes .7 s */
  const at = (t, ks) => { let [, X, Y, s] = ks[0]; for (const k of ks.slice(1)) { if (t < k[0]) break; const e = ez(t, k[0], .7); X += (k[1] - X) * e; Y += (k[2] - Y) * e; s = k[3] ?? s; } return { X, Y, s }; };
  function thread(t, name, ks, r = 34) {
    const { X, Y, s } = at(t, ks); if (s === "hide" || t < ks[0][0]) return;
    const [a, b] = ST[s === "cook" ? "run" : s], sleep = s === "wait", y = Y + (s === "run" || s === "cook" ? -Math.abs(Math.sin(clk * 5 + X)) * 5 : -Math.abs(Math.sin(clk * 2 + X)) * (s === "ready" ? 3 : 2));
    x.save(); if (s === "done") x.globalAlpha *= .75;
    x.fillStyle = "rgba(40,30,90,.13)"; x.beginPath(); x.ellipse(X, Y + r + 3, r * .8, r * .17, 0, 0, 7); x.fill();
    const g = x.createRadialGradient(X - r * .35, y - r * .4, r * .1, X, y, r); g.addColorStop(0, "#fff"); g.addColorStop(.3, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.arc(X, y, r, 0, 7); x.fill();
    x.strokeStyle = x.fillStyle = "#26203f"; x.lineWidth = Math.max(2, r * .09); x.lineCap = "round";
    for (const q of [-1, 1]) { x.beginPath(); if (sleep) { x.arc(X + q * r * .33, y - r * .08, r * .15, .2, Math.PI - .2); x.stroke(); } else { x.arc(X + q * r * .33, y - r * .08, r * .1, 0, 7); x.fill(); } }
    x.beginPath(); if (s === "fail") x.arc(X, y + r * .55, r * .22, Math.PI + .3, -.3); else if (sleep) x.arc(X, y + r * .36, r * .07, 0, 7); else x.arc(X, y + r * .16, r * .26, .3, Math.PI - .3); x.stroke();
    x.restore();
    if (sleep) for (let i = 0; i < 2; i++) { const k = (clk * .5 + i / 2) % 1; T("z", X + r * .8 + k * 14, y - r * .7 - k * 26, 16 + k * 10, "#7b72a8", { a: Math.sin(Math.PI * k) }); }
    if (s === "done" || s === "fail") { x.fillStyle = "#fff"; x.beginPath(); x.arc(X + r * .75, y - r * .75, 15, 0, 7); x.fill(); T(s === "done" ? "✓" : "✗", X + r * .75, y - r * .72, 22, s === "done" ? "#1E8E3E" : "#c5281c"); }
    if (name) T(name, X, Y + r + 21, 22, INK);
  }
  function ticket(t, name, ks) { const { X, Y, s } = at(t, ks); if (t < ks[0][0] || s === "hide") return; const [f, c] = TK[name[0]]; const k = ez(t, ks[0][0], .3); x.save(); x.translate(X, Y); x.scale(k, k); R(-34, -23, 68, 46, 8, f, c, 3); T(name, 0, 1, 24, c, { m: 1 }); x.restore(); }
  /* queue box: front (next out) is on the right */
  const S = 80, qx = (q, i) => q.X + (q.n - 1 - i) * S + S / 2 + 6;
  function queue(q, full) { const c = q.c || "#5746C4"; if (q.name) T(q.name, q.X + 4, q.Y - 48, 23, c, { al: "left" }); R(q.X, q.Y - 33, q.n * S + 12, 66, 12, "#F7F7FC", full ? "#c5281c" : c, full ? 5 : 3); for (let i = 0; i < q.n; i++) R(qx(q, i) - 34, q.Y - 23, 68, 46, 8, null, LINE, 2, [5, 5]); }
  const arrow = (X, Y, X2, Y2, c = "#9b9bb0") => { const a = Math.atan2(Y2 - Y, X2 - X); x.strokeStyle = x.fillStyle = c; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2 - 10 * Math.cos(a), Y2 - 10 * Math.sin(a)); x.stroke(); x.beginPath(); x.moveTo(X2, Y2); for (const d of [2.6, -2.6]) x.lineTo(X2 + 17 * Math.cos(a + d), Y2 + 17 * Math.sin(a + d)); x.fill(); };
  const pill = (s, X, Y, c, f = "#fff", size = 23) => { x.font = `700 ${size}px "JetBrains Mono",Consolas,monospace`; const w = x.measureText(s).width + 28; R(X - w / 2, Y - 20, w, 40, 20, f, c, 3); T(s, X, Y + 1, size, c, { m: 1 }); };
  const bar = (X, Y, k, c = "#1E8E3E") => { if (k <= 0 || k >= 1) return; R(X - 36, Y - 6, 72, 12, 6, "#e6e6f0"); R(X - 36, Y - 6, 72 * k, 12, 6, c); };
  const zone = (X, Y, w, h, name, c = MUT, f = "#FAFAFE") => { R(X, Y, w, h, 16, f, LINE, 2); T(name, X + w / 2, Y + 25, 22, c); };

  /* shared with cw-anim2.js */
  const fade = (a, fn) => { if (a <= 0) return; x.save(); x.globalAlpha *= Math.min(1, a); fn(); x.restore(); };
  const A = {};
  /* ---------- Scenario 1 ---------- */
  A.main = { at: { 2: 3, 3: 3.95 }, title: "The main thread", dur: 23, poster: 10, code: `try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 1; i <= patients; i++)
        ex.submit(() -> book(id));      // returns at once
}                                       // close() waits here
stats.printSummary();`,
    steps: [[0, [1], "**main** starts first. It opens the executor, which will give every booking its own virtual thread."],
      [3, [2, 3], "main loops and calls `submit()`. Each call hands over one booking and returns at once, so main never waits for a booking here."],
      [8, [4], "The closing brace calls `close()`. Now main **waits**, using no CPU, until every booking has finished."],
      [11, [4], "Bookings finish in any order. Patient 4's service times out, but that only fails patient 4."],
      [17, [5], "The last booking ends, so main wakes up and prints the summary. The totals are complete because nothing is still running."]],
    draw(t) {
      zone(340, 40, 330, 420, "Booking threads"); T("main", 0, -99, 1);
      const fin = [13.2, 11.3, 15.8, 12.3, 14.4, 16.6];
      fin.forEach((f, i) => { const X = 420 + (i % 2) * 170, Y = 125 + Math.floor(i / 2) * 118, b = 3.2 + i * .75; thread(t, "Patient " + (i + 1), [[b, 150, 240, "ready"], [b + .02, X, Y, "run"], [b + 1.5, X, Y, "wait"], [f, X, Y, i === 3 ? "fail" : "done"]], 28); });
      thread(t, "main", [[0, 150, 240, "run"], [8, 150, 240, "wait"], [17, 150, 240, "run"]], 48);
      pill(t < 3 ? "open executor" : t < 8 ? "submit()" : t < 17 ? "close() waits" : "printSummary()", 150, 130, t >= 8 && t < 17 ? "#7b72a8" : "#1E8E3E");
      const n = fin.filter((f) => t >= f).length, a = ez(t, 17.3, .6);
      T(`${n} of 6 finished`, 150, 380, 26, MUT, { a: ez(t, 8, .5) });
      if (a > 0) { x.save(); x.globalAlpha = a; R(700, 110, 270, 270, 16, "#E9F6ED", "#1E8E3E"); T("Summary", 835, 145, 28, "#1E8E3E"); ["6 patients", "5 booked", "1 failed", "83.3% success"].forEach((s, i) => T(s, 835, 195 + i * 45, 27, INK, { w: 600 })); x.restore(); }
    } };

  A.vt = { title: "Virtual threads and their carriers", dur: 32, poster: 12.5, at: { 1: 6.5, 2: 17, 3: 21.5, 4: 26.5 }, code: `callService("records", id);        // sleeps: steps off the carrier
callService("scheduling", id);     // and again
callService("confirmation", id);   // and again
stats.recordSuccess();`,
    draw(t) {
      zone(20, 40, 170, 420, "Ready"); zone(640, 40, 340, 420, "Waiting for a service");
      const C = [[410, 125], [410, 330]];
      C.forEach(([X, Y], i) => { R(X - 110, Y + 56, 220, 46, 12, "#E3EEFF", "#1F5FC4"); T("Carrier " + (i + 1), X, Y + 80, 24, "#1F5FC4"); R(X - 58, Y - 42, 116, 98, 14, null, "#9dbdf0", 3, [7, 6]); });
      const w = [[720, 120], [880, 120], [720, 240], [880, 240], [800, 365]], svc = ["records", "scheduling", "confirmation"];
      /* per thread: [carrier, gets on, gets off] for each run; it waits for one service between runs */
      const V = [[[0, 3.1, 6.9], [1, 14.6, 17.5], [0, 20.5, 22], [1, 25.6, 27.2]],
        [[1, 3.5, 8], [0, 15.2, 16.4], [1, 19.7, 20.9], [1, 23.1, 24.6]],
        [[0, 7.5, 9.2], [0, 16.9, 18.1], [1, 21.4, 22.6], [0, 25.9, 27.1]],
        [[1, 8.6, 10], [1, 18, 19.2], [0, 23.9, 24.9], [1, 27.7, 28.9]],
        [[0, 9.8, 10.9], [0, 18.6, 19.9], [0, 22.5, 23.4], [0, 27.6, 28.8]]];
      const K = V.map((runs, i) => { const k = [[0, 105, 108 + i * 74, "ready"]]; runs.forEach(([c, a, b], j) => { if (j) k.push([a - .6, ...w[i], "ready"]); k.push([a, ...C[c], "run"], j < 3 ? [b, ...w[i], "wait"] : [b, 245, 70 + i * 87, "done"]); }); return k; });
      const n = V.filter((r) => t >= r[3][2]).length, a = ez(t, 24.6, .5);
      if (a) { T("Booked", 105, 215, 26, MUT, { a }); T(String(n), 105, 265, 56, "#1E8E3E", { a }); }
      K.forEach((k) => thread(t, "", k, 25));
      K.forEach((k, i) => { const p = at(t, k); T("V" + (i + 1), p.X, p.Y + 41, 20, INK); V[i].forEach(([, , b], j) => { if (j < 3 && t >= b + .5 && t < V[i][j + 1][1]) T(svc[j], p.X, p.Y + 62, 18, MUT, { w: 600 }); }); });
    },
    steps: [[0, [], "A **carrier** is a real OS thread, and there is about one per CPU core. A virtual thread can only run while it sits on a carrier."],
      [3, [1], "V1 and V2 get on (they **mount**) and start their bookings. V3, V4 and V5 are ready but have no seat yet."],
      [6.5, [1], "V1 calls the records service and has to wait, so it gets off (it **unmounts**). Its seat goes to V3 straight away."],
      [11.2, [1], "All five bookings are now waiting at the same time, and both carriers are free. That's why waiting costs almost nothing."],
      [14, [1], "V1's reply arrives. It takes **any** free carrier: it started on carrier 1 and carries on with carrier 2."],
      [17, [2], "Next line: V1 calls the scheduling service and gets off again. When the reply comes, it gets back on."],
      [21.5, [3], "Third call, the confirmation. V1 gets off once more, and other bookings use both carriers while it waits."],
      [26.5, [4], "V1 has all three replies, so its booking is counted as a success and the thread ends."],
      [29, [4], "Five bookings waited 15 times in total, and two carriers were enough for all of them."]] };

  A.groups = { at: { 1: 3, 2: 7.4, 3: 5.2 }, title: "Three thread groups, the same 8 bookings", dur: 26, poster: 6, code: `Executors.newCachedThreadPool();               // or a new Thread each
Executors.newFixedThreadPool(2);
Executors.newVirtualThreadPerTaskExecutor();`,
    steps: [[0, [1, 2, 3], "Each group gets the same 8 bookings. Every booking mostly waits, for the same length of time."],
      [3, [1], "**Cached pool:** nobody is free, so it creates an OS thread for every booking. They all wait at once, but each thread reserves about 1 MB of stack."],
      [5.2, [3], "**Virtual threads:** all 8 wait at once too, but they share a couple of carriers and each needs very little memory."],
      [7.4, [2], "**Fixed pool of 2:** the other two groups are done, and this one is still going. Only two bookings can wait at a time, so 8 bookings take four rounds."],
      [19.4, [1, 2, 3], "Now picture 250,000. The cached pool runs out of memory, a pool of 100 threads needs about 3 hours, and virtual threads took **14 seconds** when measured on a 16-core PC."]],
    draw(t) {
      const cols = [["Cached pool", "#B3261E"], ["Fixed pool of 2", "#B5520A"], ["Virtual threads", "#1E8E3E"]], b = 3, L = 4;
      cols.forEach(([n, c], k) => { const X = 20 + k * 325; R(X, 20, 310, 460, 16, "#FAFAFE", c, 3); T(n, X + 155, 50, 27, c);
        let done = 0; for (let i = 0; i < 8; i++) { const r = k === 1 ? Math.floor(i / 2) : 0, s = b + r * L, e = s + L, on = t >= s && t < e, fin = t >= e; if (fin) done++;
          if (k !== 1) { const Y = 115 + Math.floor(i / 4) * 95, XX = X + 50 + (i % 4) * 70; if (k === 0) R(XX - 31, Y - 36, 62, 80, 10, "#FBE3E1", "#e2a19c", 2); thread(t, "", [[0, XX, Y, "ready"], [s, XX, Y, "wait"], [e, XX, Y, "done"]], k === 0 ? 24 : 17); } }
        if (k === 1) { for (let w = 0; w < 2; w++) thread(t, "Worker " + (w + 1), [[0, X + 95 + w * 120, 120, "ready"], [b, X + 95 + w * 120, 120, "wait"], [b + 4 * L, X + 95 + w * 120, 120, "done"]], 26); const left = 8 - 2 * Math.min(4, Math.max(0, Math.floor((t - b) / L) + 1)) * (t >= b); T("Queue", X + 38, 232, 21, MUT, { al: "left" }); for (let i = 0; i < 8; i++) { R(X + 36 + (i % 8) * 30, 248, 24, 32, 5, i < left ? TK.T[0] : null, i < left ? TK.T[1] : LINE, 2); } }
        if (k === 2) { R(X + 45, 262, 100, 30, 8, "#E3EEFF", "#1F5FC4", 2); R(X + 165, 262, 100, 30, 8, "#E3EEFF", "#1F5FC4", 2); T("carrier", X + 95, 278, 19, "#1F5FC4"); T("carrier", X + 215, 278, 19, "#1F5FC4"); }
        T(`${done} of 8 done`, X + 155, 325, 26, INK); bar(X + 155, 352, done / 8 || .001, c);
        const a = ez(t, 19.6 + k * .5, .5); if (a) { x.save(); x.globalAlpha = a; R(X + 14, 375, 282, 92, 12, "#fff", c, 2); T("With 250,000", X + 155, 397, 20, MUT); T(["out of memory", "3 h with 100 threads", "14 s, measured"][k], X + 155, 435, k === 1 ? 24 : 27, c); x.restore(); } });
    } };

  A.poolq = { at: { 3: 8.5, 4: 8.7, 5: 9.3 }, title: "The queue inside a fixed pool", dur: 25, poster: 7, code: `ExecutorService ex = Executors.newFixedThreadPool(2);
ex.submit(task);          // goes to a worker, or into the queue
// inside each worker, for ever:
task = queue.take();      // waits if the queue is empty
task.run();`,
    steps: [[0, [1], "A fixed pool is two things: a **group of worker threads** and one **task queue** they share."],
      [2, [2], "The first two tasks start new workers and run straight away."],
      [4.5, [2], "Both workers are busy, so T3 to T6 line up in the queue. It has no size limit, so `submit()` never waits."],
      [8.5, [3, 4, 5], "Worker 1 finishes T1 and takes the task at the **front**. Everything behind it moves up."],
      [12, [4, 5], "The same two threads run every task. That saves memory, but only 2 bookings can wait on services at a time."],
      [20, [4], "The queue is empty. The workers don't exit: they sleep inside `take()` until a new task or `shutdown()`."]],
    draw(t) {
      const q = { X: 235, Y: 250, n: 5, c: "#5746C4", name: "Task queue (no limit)" }; queue(q); const W1 = [825, 130], W2 = [825, 360];
      arrow(150, 250, 222, 250); arrow(662, 235, 755, 160); arrow(662, 265, 755, 340);
      thread(t, "main", [[0, 90, 235, "run"], [8, 90, 235, "wait"]], 38); T("close() waits", 90, 325, 21, MUT, { a: ez(t, 8, .4) });
      const seg = [[[3, 8.5], [9.3, 13], [13.8, 17.4]], [[3.4, 11], [11.8, 15.4], [16.2, 20]]];
      [W1, W2].forEach(([X, Y], i) => { const k = [[i ? 2.7 : 2.3, X, Y, "ready"]]; seg[i].forEach(([a, b]) => k.push([a, X, Y, "run"], [b, X, Y, "ready"])); k.push([i ? 20.6 : 18, X, Y, "wait"]); thread(t, "Worker " + (i + 1), k, 40); seg[i].forEach(([a, b]) => bar(X, Y + 90, (t - a) / (b - a))); });
      const S0 = [90, 160], w1 = [925, 130], w2 = [925, 360];
      ticket(t, "T1", [[2, ...S0], [2.4, ...w1], [8.5, ...w1, "hide"]]); ticket(t, "T2", [[2.6, ...S0], [3, ...w2], [11, ...w2, "hide"]]);
      const takes = [8.7, 11.2, 13.2, 15.6], to = [w1, w2, w1, w2], end = [13, 15.4, 17.4, 20];
      takes.forEach((tk, i) => { const k = [[4.5 + i * .8, ...S0], [4.8 + i * .8, qx(q, i), 250]]; for (let j = 0; j < i; j++) k.push([takes[j] + .1, qx(q, i - j - 1), 250]); k.push([tk, ...to[i]], [end[i], ...to[i], "hide"]); ticket(t, "T" + (i + 3), k); });
    } };

  /* ---------- Scenario 2 ---------- */
  const K = [["P", "Pizza", 100], ["B", "Burger", 250], ["N", "Noodle", 400]], col = (l) => TK[l][1];
  A.producer = { at: { 1: 0, 3: 3, 4: 3.3, 6: 7.5 }, title: "The order producer thread", dur: 21, poster: 6.3, code: `while (open) {
    Thread.sleep(random.nextInt(200, 1500));
    Station s = randomStation();
    Order o = new Order(id++, s, System.nanoTime());
    queues.get(s).put(o);
}`,
    steps: [[0, [1, 2], "The producer **sleeps for a random time**. That's what makes orders arrive at random, day and night."],
      [3, [3, 4], "It wakes, picks a random station and makes an order. The order remembers its station and when it arrived."],
      [5, [5], "`put()` drops the order into **that station's** queue. The producer never talks to a chef."],
      [7.5, [2, 6], "Back to the top: another random sleep. This one happens to be short."],
      [9, [3, 4, 5], "A noodle order this time, so it goes into the noodle queue."],
      [12, [2], "A longer sleep. Chefs would keep cooking through this, because they are separate threads."],
      [15.5, [3, 4, 5], "Another pizza. It joins **behind** P1, so the oldest order is always first."]],
    draw(t) {
      const qs = K.map(([l, n, Y]) => ({ X: 560, Y: Y + 10, n: 4, c: col(l), name: n + " queue" })); qs.forEach((q) => queue(q));
      const P = [190, 270]; thread(t, "Order producer", [[0, ...P, "wait"], [3, ...P, "run"], [7.5, ...P, "wait"], [9, ...P, "run"], [12, ...P, "wait"], [15.5, ...P, "run"], [19, ...P, "wait"]], 52);
      const sl = [[0, 3, "sleep(900)"], [7.5, 9, "sleep(300)"], [12, 15.5, "sleep(1300)"], [19, 99, "sleep(...)"]].find(([a, b]) => t >= a && t < b);
      if (sl) { pill(sl[2], 190, 150, "#7b72a8"); bar(190, 185, (t - sl[0]) / (sl[1] - sl[0]), "#7b72a8"); } else pill((t >= 5 && t < 7.5) || (t >= 10.3 && t < 12) || t >= 17 ? "put(order)" : "new Order()", 190, 150, "#1E8E3E");
      const M = [320, 270]; ticket(t, "P1", [[3.3, ...M], [5.2, qx(qs[0], 0), qs[0].Y]]); ticket(t, "N2", [[9.3, ...M], [10.4, qx(qs[2], 0), qs[2].Y]]); ticket(t, "P3", [[15.8, ...M], [17.1, qx(qs[0], 1), qs[0].Y]]);
    } };

  A.stationq = { at: { 1: 0, 4: 1, 3: 3.5 }, title: "One station queue: empty, full and in between", dur: 24.9, poster: 13, code: `var pizzaQueue = new LinkedBlockingQueue<Order>(4);

pizzaQueue.put(order);             // producer: waits while full
Order next = pizzaQueue.take();    // chef: waits while empty`,
    steps: [[0, [1, 4], "**Empty:** the chef calls `take()`. There is nothing to take, so the chef sleeps. It isn't looping and checking, so it uses no CPU."],
      [3.5, [3], "The producer calls `put(P1)`. That **wakes** the chef, who takes P1 and starts cooking."],
      [7, [3], "A rush. Orders arrive faster than one chef can cook, and the queue fills up behind each other."],
      [11.5, [3], "**Full:** all 4 places are taken, so `put(P6)` makes the producer wait. No order is lost. This is backpressure."],
      [15, [4], "The chef takes P2 from the front. One place is free, so the producer wakes and P6 goes in at the back."],
      [19, [4], "First in, first out: orders come out in the order they went in, so nobody is skipped."]],
    draw(t) {
      const q = { X: 330, Y: 250, n: 4, c: col("P"), name: "Pizza queue, capacity 4" }, full = (t > 11 && t < 15.2) || (t > 16.4 && t < 19); queue(q, full); arrow(215, 250, 318, 250); arrow(675, 250, 765, 250);
      if (full) pill("FULL", 505, 325, "#c5281c"); if (t < 4) pill("EMPTY", 505, 325, "#7b72a8");
      thread(t, "Producer", [[0, 130, 250, "ready"], [3.5, 130, 250, "run"], [11.8, 130, 250, "wait"], [15.4, 130, 250, "run"], [17, 130, 250, "ready"]], 48);
      const c = [840, 250]; thread(t, "Pizza chef", [[0, ...c, "run"], [1, ...c, "wait"], [4.4, ...c, "run"]], 48);
      const cook = [[5, 14.8], [15.6, 18.8], [19.6, 22], [22.8, 25]]; cook.forEach(([a, b]) => bar(840, 350, (t - a) / (b - a)));
      const S0 = [130, 160], E = [930, 175], take = [null, 15, 19, 22.2, 25.2];
      ticket(t, "P1", [[3.5, ...S0], [3.8, qx(q, 0), 250], [4.6, ...E], [14.8, ...E, "hide"]]);
      const outs = [15, 19, 22.2], ends = [18.8, 22, 25];
      for (let i = 0; i < 5; i++) { const born = i < 4 ? 7 + i * .9 : 11.5, k = [[born, ...S0]]; if (i < 4) k.push([born + .3, qx(q, i), 250]); else k.push([15.6, qx(q, 3), 250]); outs.forEach((o, j) => { if (j < i && !(i === 4 && j === 0)) k.push([o + .1, qx(q, i - j - 1), 250]); }); if (i < 3) k.push([outs[i], ...E], [ends[i], ...E, "hide"]); ticket(t, "P" + (i + 2), k); }
      T(t < 1 ? "take()" : t < 4.4 ? "take() waits" : "cooking", 840, 385, 24, MUT); T(t >= 11.8 && t < 15.4 ? "put() waits" : "put()", 130, 350, 24, MUT);
    } };

  A.chef = { title: "One chef thread", dur: 26, poster: 5.6, code: `while (onShift) {                       // volatile boolean
    Order o = queue.poll(500, MILLISECONDS);
    if (o == null) continue;            // nothing yet, look again
    cook(o);                            // simulated with sleep
    served.incrementAndGet();
}                                       // run() ends, thread ends`,
    steps: [[0, [1], "The chef checks the `onShift` flag. It's true, so the loop runs."],
      [2, [2], "`poll()` takes the order at the front of this chef's own queue."],
      [3.8, [4], "The chef cooks P1. Only this thread waits for the cooking, so the other chefs carry on."],
      [7.5, [5], "Done: the shared `served` counter goes up by one. It's atomic because all the chefs add to it."],
      [9, [1, 2, 4], "Round again: the flag is still true, so it takes and cooks P2."],
      [14, [2], "The queue is empty. `poll()` waits up to 500 ms, asleep, then gives back `null`."],
      [17, [3, 1], "`null` means \"look again\". The chef goes back to the top and re-checks the flag. That's what `take()` could not do."],
      [19.5, [1, 6], "The shift manager has set `onShift` to false. The chef sees it, leaves the loop and its thread ends."]],
    draw(t) {
      const q = { X: 60, Y: 250, n: 3, c: col("P"), name: "Pizza queue" }; queue(q); arrow(322, 250, 408, 250);
      const off = t > 19; R(385, 40, 250, 54, 27, off ? "#FBE3E1" : "#E9F6ED", off ? "#c5281c" : "#1E8E3E"); T(`onShift = ${!off}`, 510, 68, 26, off ? "#c5281c" : "#1E8E3E", { m: 1 });
      const c = [500, 250]; thread(t, "Pizza chef", [[0, ...c, "run"], [14, ...c, "wait"], [17, ...c, "run"], [18, ...c, "wait"], [20.5, ...c, "run"], [22.2, 500, 250, "done"]], 54);
      const s = t < 2 ? "check flag" : t < 3.8 ? "poll()" : t < 7.5 ? "cook(P1)" : t < 9 ? "served + 1" : t < 10 ? "poll()" : t < 13 ? "cook(P2)" : t < 14 ? "served + 1" : t < 17 ? "poll() waits" : t < 18 ? "null, again" : t < 20.5 ? "poll() waits" : t < 22.2 ? "flag is false" : "thread ends"; pill(s, 500, 385, /waits/.test(s) ? "#7b72a8" : /ends|false/.test(s) ? "#c5281c" : "#1E8E3E");
      bar(500, 425, (t - 4.4) / 3.1); bar(500, 425, (t - 10.4) / 2.6); bar(500, 425, (t - 14) / 3, "#7b72a8"); bar(500, 425, (t - 18) / 2.5, "#7b72a8");
      const D = [[790, 200], [880, 200]]; zone(710, 130, 260, 220, "Served"); T(String((t >= 7.5) + (t >= 13)), 840, 300, 64, "#1E8E3E");
      ticket(t, "P1", [[0, qx(q, 0), 250], [2.3, 610, 190], [7.4, ...D[0]]]); ticket(t, "P2", [[0, qx(q, 1), 250], [2.6, qx(q, 0), 250], [9.4, 610, 190], [12.9, ...D[1]]]);
    } };

  A.manager = { at: { 7: 25 }, title: "The shift manager, and the queues at handover", dur: 30, poster: 12, code: `scheduler.scheduleAtFixedRate(this::rotate, 12, 12, SECONDS);

void rotate() {
    current.stop();       // onShift = false for all 3 chefs
    current.join();       // wait until each has left
    next.start();         // 3 new chef threads, same queues
}`,
    steps: [[0, [1], "The scheduler's thread sleeps until 12 simulated hours have passed (1 second = 1 hour). The day chefs are cooking."],
      [5, [3, 4], "Time's up: the scheduler runs `rotate()`. `stop()` only sets a flag. Nobody is cut off in the middle of an order."],
      [8, [5], "`join()` makes the manager wait. Each chef finishes the order in its hands, sees the flag and leaves."],
      [13, [5], "Look at the queues: **orders nobody has started never moved**. They belong to the queues, not to the chefs."],
      [16.5, [6], "The last day chef has gone, so `join()` returns and the night chefs start. The two shifts never cook together."],
      [20, [6], "The night chefs take from the front of the **same queues**. No order is lost or cooked twice."],
      [25, [1, 7], "`rotate()` returns, and the scheduler sleeps until hour 24, when it swaps them again."]],
    draw(t) {
      const M = [110, 300]; thread(t, "Shift manager", [[0, ...M, "wait"], [5, ...M, "run"], [8, ...M, "wait"], [16.5, ...M, "run"], [25, ...M, "wait"]], 46);
      const h = t < 5 ? t / 5 * 12 : 12 + Math.max(0, t - 5) * .05; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(110, 105, 50, 0, 7); x.stroke(); x.save(); x.translate(110, 105); x.rotate(h / 12 * Math.PI * 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -34); x.stroke(); x.restore(); T(`hour ${Math.floor(h)}`, 110, 180, 24, INK);
      const s = t < 5 ? "sleeping" : t < 8 ? "stop()" : t < 16.5 ? "join() waits" : t < 25 ? "start()" : "sleeping"; pill(s, 110, 405, /start|stop/.test(s) ? "#1E8E3E" : "#7b72a8");
      const left = [12.5, 10, 15.5];
      K.forEach(([l, n, Y0], i) => { const Y = Y0 + 10, q = { X: 270, Y, n: 3, c: col(l), name: n + " queue" }; queue(q); const c = [680, Y - 8], o = [775, Y];
        thread(t, "", [[0, ...c, "run"], [left[i], ...c, "ready"], [left[i] + .5, 930, Y - 8, "done"], [left[i] + 2.2, 1080, Y - 8, "done"]], 32); if (t < left[i] + .4) T("Day chef", 680, Y + 48, 20, MUT);
        const b = 17 + i * .4; thread(t, "", [[b, 1050, Y - 8, "ready"], [b + .1, ...c, "ready"], [20.6, ...c, "run"]], 32); if (t > b + .6) T("Night chef", 680, Y + 48, 20, "#1F5FC4");
        if (t > 5.6 && t < left[i]) T("flag off: last order", 860, Y - 45, 20, "#c5281c", { al: "center" });
        ticket(t, l + (i + 1), [[0, ...o], [left[i], ...o, "hide"]]); bar(775, Y + 38, t < left[i] ? (t + 2) / (left[i] + 2) : 0);
        const cnt = [2, 1, 2][i]; for (let j = 0; j < cnt; j++) { const id = l + (4 + i + j * 3), k = [[0, qx(q, j), Y]]; if (j === 0) k.push([20.3 + i * .2, ...o]); else k.push([20.6 + i * .2, qx(q, 0), Y]); ticket(t, id, k); } bar(775, Y + 38, (t - 21.2) / 12); });
      if (t > 12.6 && t < 20) pill("5 orders still waiting, none lost", 420, 478, "#5746C4", "#F1EEFE", 19);
    } };

  A.threeq = { title: "The three station queues and their chefs together", dur: 28, poster: 7.5, code: `Map<Station, BlockingQueue<Order>> queues;   // one per station

queues.get(order.station()).put(order);      // producer
Order o = queues.get(myStation).take();      // each chef, own queue`,
    steps: [[0, [1], "One queue per station. The producer can reach all three, but each chef only ever looks at its own."],
      [2.5, [3], "Orders arrive mixed up. The order's station decides which queue it goes into."],
      [6.5, [4], "All three chefs cook **at the same time**: three threads, three separate queues, nothing to fight over."],
      [9.5, [3], "A pizza rush: P4, P5 and P6 pile up. The noodle chef has nothing to do and sleeps. It can't take a pizza by mistake."],
      [14, [4], "A burger order arrives and is cooked at once. The long pizza queue doesn't hold it up."],
      [18, [4], "The pizza chef works through its queue from the front, oldest first."],
      [23, [3], "One thing to know: with small bounded queues, a full pizza queue would make the **only** producer wait, so burgers would stop arriving too. Give the queues enough room."]],
    draw(t) {
      const qs = K.map(([l, n, Y]) => ({ X: 270, Y: Y + 10, n: 4, c: col(l), name: n + " queue" })); qs.forEach((q) => queue(q));
      const P = [95, 260]; thread(t, "Producer", [[0, ...P, "wait"], [2.5, ...P, "run"], [6, ...P, "wait"], [9.4, ...P, "run"], [12, ...P, "wait"], [14, ...P, "run"], [15.5, ...P, "wait"]], 44);
      const busy = [[[4, 11.8], [12.4, 17.8], [18.6, 21.6], [22.4, 26]], [[4.9, 9.6], [15.6, 20]], [[5.8, 9.2]]], C = qs.map((q) => [710, q.Y - 8]), O = qs.map((q) => [815, q.Y]);
      K.forEach(([l, n], i) => { const k = [[0, ...C[i], "wait"]]; busy[i].forEach(([a, b], j) => { k.push([a, ...C[i], "run"]); const nx = busy[i][j + 1]; if (!nx || nx[0] - b > 1) k.push([b, ...C[i], "wait"]); bar(815, qs[i].Y + 38, (t - a) / (b - a)); }); thread(t, "", k, 32); T(n + " chef", 710, qs[i].Y + 48, 20, MUT);
        const st = busy[i].some(([a, b]) => t >= a && t < b); T(st ? "cooking" : "take() waits", 925, qs[i].Y, 22, st ? "#1E8E3E" : "#7b72a8"); });
      const go = (id, i, born, slot, tk, end, sh = []) => { const k = [[born, 95, 175], [born + .4, qx(qs[i], slot), qs[i].Y]]; sh.forEach((s, j) => k.push([s, qx(qs[i], slot - j - 1), qs[i].Y])); k.push([tk, ...O[i]], [end, ...O[i], "hide"]); ticket(t, id, k); };
      go("P1", 0, 2.5, 0, 3.8, 11.8); go("B2", 1, 3.5, 0, 4.7, 9.6); go("N3", 2, 4.5, 0, 5.6, 9.2);
      go("P4", 0, 9.5, 0, 12, 17.8); go("P5", 0, 10.2, 1, 18.1, 21.6, [12.1]); go("P6", 0, 10.9, 2, 21.9, 26, [12.1, 18.2]); go("B7", 1, 14, 0, 15.2, 20);
    } };

  /* ---------- player ---------- */
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  const html = (id, pop) => { const a = A[id]; if (!a) { console.warn("CW: no clip", id); return ""; } return `<figure class="cwa" id="cwa-${pop ? "pop-" : ""}${id}" data-cwa="${id}"><div class="cwa-h"><b>${esc(cx(a.title))}</b>${a.key === false ? "" : `<span class="cwa-key"><i style="background:#1E8E3E"></i>running <i style="background:#d9730d"></i>ready <i style="background:#7b72a8"></i>waiting</span>`}</div>
    <div class="cwa-s"><canvas role="img" aria-label="${esc(cx("Animation: {0}. The steps are described in the text below it.", cx(a.title)))}"></canvas><button type="button" class="cwa-big" aria-label="${esc(cx("Play: ") + cx(a.title))}"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M7 4l14 8-14 8z" fill="currentColor"/></svg></button></div>
    <div class="cwa-c"><button type="button" data-a="prev" aria-label="Previous step">‹</button><button type="button" data-a="play">Play</button><button type="button" data-a="next" aria-label="Next step">›</button><input type="range" min="0" max="${a.dur}" step="0.05" value="0" aria-label="Position in the animation"><button type="button" data-a="slow" aria-pressed="false">Slow</button></div>
    <p class="cwa-t"></p><div class="cwa-w" title="Fills up until the next step"><i></i></div>${a.code ? copyBar + `<pre class="cwa-code">${a.code.split("\n").map((l, j) => `<span${lineTime(id, j + 1) === null ? "" : ` data-l="${j + 1}" role="button" tabindex="0" title="Jump to this line"`}>${esc(l) || " "}</span>`).join("")}</pre>` : ""}</figure>`; };
  /* Auto play and pause: watch(el, set) calls set(true) when el comes into view and set(false) when it leaves
     (or while a popup covers the page). It never fires for readers who ask for reduced motion. */
  const seen = new Set(); let held = false;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const push = (o) => { const on = o.vis && (!held || !!o.el.closest(".cw-pop")); if (on !== o.on) { o.on = on; o.set(on); } };
  const io = new IntersectionObserver((es) => es.forEach((e) => { const o = e.target._see; if (!o) return; if (!o.el.isConnected) { io.unobserve(o.el); seen.delete(o); return; } if (e.intersectionRatio >= .6) o.vis = true; else if (e.intersectionRatio < .3) o.vis = false; push(o); }), { threshold: [0, .3, .6] });
  const watch = (el, set) => { if (still()) return; const o = el._see = { el, set, vis: false, on: false }; seen.add(o); io.observe(el); };
  const hold = (h) => { held = h; seen.forEach((o) => { if (!o.el.isConnected) { io.unobserve(o.el); seen.delete(o); o.set(false); } else push(o); }); };
  /* time a reader needs for each step's caption, so a step never ends before it can be read */
  /* when a code line happens: the scene's own at[line], or the start of the first step that highlights it */
  const lineTime = (id, n) => { const a = A[id]; if (!a.code || !(a.code.split("\n")[n - 1] || "").trim()) return null; const s = a.steps.find((s) => s[1].includes(n)); return a.at?.[n] ?? (s ? s[0] : null); };
  /* the bar above a code block; Copy takes the text of the <pre> right after it, line by line */
  const copyBar = `<div class="cwa-cb"><span>Java</span><button type="button" data-copy aria-live="polite">Copy</button></div>`;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const s = [...b.parentElement.nextElementSibling.children].map((l) => l.textContent.trimEnd()).join("\n"); let ok = true;
    try { await navigator.clipboard.writeText(s); } catch {   /* clipboard blocked: use the older copy command */
      const put = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); ev.clipboardData.setData("text/plain", s); };
      document.addEventListener("copy", put, { capture: true, once: true }); ok = document.execCommand("copy"); document.removeEventListener("copy", put, true); }
    b.textContent = ok ? cx("Copied") : cx("Couldn't copy"); clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = cx("Copy"); }, 1600);
  });
  const readT = (s) => .6 + s.replace(/[*`]/g, "").split(/\s+/).length / 4;
  function setup(el) {
    if (el.dataset.on) return; el.dataset.on = 1;
    const a = A[el.dataset.cwa], cv = el.querySelector("canvas"), c = cv.getContext("2d"), rng = el.querySelector("input"), txt = el.querySelector(".cwa-t"), ls = [...el.querySelectorAll(".cwa-code span")], $ = (n) => el.querySelector(`[data-a=${n}]`), big = el.querySelector(".cwa-big"), line = el.querySelector(".cwa-w i");
    let t = a.poster, run = false, slow = false, last = 0, shown = -1, fresh = true, user = false, spent = 0, was = -1, wall = 0, raf = 0, rest = 0;   /* user = the reader paused or moved it, so don't auto play */
    const reads = a.steps.map((s, i) => { const to = a.steps[i + 1] ? a.steps[i + 1][0] : a.dur; return { rate: Math.min(1, (to - s[0]) / readT(cx(s[2]))), all: Math.max(readT(cx(s[2])), to - s[0]) }; });
    cv.width = W * 2; cv.height = H * 2;
    const cur = () => { let i = 0; a.steps.forEach((s, j) => { if (t >= s[0]) i = j; }); return i; };
    const paint = () => { x = c; c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); clk = run ? wall : t; a.draw(t); rng.value = t; const i = cur(); if (i !== shown) { shown = i; txt.innerHTML = `<b class="cwa-n">${i + 1}/${a.steps.length}</b> ${md(cx(a.steps[i][2]))}`; ls.forEach((l, j) => l.classList.toggle("on", a.steps[i][1].includes(j + 1))); } };
    const ui = () => { $("play").textContent = run ? cx("Pause") : t >= a.dur ? cx("Replay") : cx("Play"); big.hidden = run || !fresh; };
    const loop = (n) => { if (!cv.isConnected) run = false; if (!run) return; const dt = Math.min(.1, (n - last) / 1000) * (slow ? .5 : 1), i = cur(), rd = reads[i]; last = n; if (i !== was) { was = i; spent = 0; } spent += dt; wall += dt;
      t = Math.min(a.dur, t + dt * rd.rate);   /* a long caption slows its step down; it never stops */ if (t < a.dur) rest = 0; else if (still()) run = false; else if ((rest += dt) > 1.5) { t = 0; was = -1; rest = 0; }   /* at the end: hold the last picture, then start again */ line.style.transform = `scaleX(${run ? Math.min(1, spent / rd.all) : 0})`; paint(); ui(); if (run) raf = requestAnimationFrame(loop); };
    const play = () => { if (fresh || t >= a.dur) { t = 0; was = -1; } fresh = false; run = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); ui(); };
    const toggle = () => { if (run) { run = false; user = true; ui(); } else { user = false; play(); } };
    watch(cv, (on) => { if (on) { if (!run && !user) play(); } else if (run) { run = false; ui(); } });
    const jump = (d) => { const i = fresh ? (d > 0 ? 0 : 0) : Math.max(0, Math.min(a.steps.length - 1, cur() + d)); fresh = false; user = false; t = a.steps[i][0]; was = -1; play(); };   /* go to that step and carry on from there */
    const goTo = (v) => { fresh = false; user = false; t = v; was = cur(); spent = (t - a.steps[was][0]) / reads[was].rate; play(); paint(); };
    const goLine = (n) => { goTo(lineTime(el.dataset.cwa, n)); ls.forEach((l, j) => l.classList.toggle("on", j + 1 === n)); };
    el.querySelectorAll("[data-l]").forEach((l) => { l.onclick = () => { if (!String(getSelection())) goLine(+l.dataset.l); }; l.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); goLine(+l.dataset.l); } }; });
    el._cwa = { from: goTo, line: goLine, seek: (v) => { user = true; t = v; run = false; fresh = false; paint(); ui(); } };
    $("play").onclick = toggle; big.onclick = toggle; cv.onclick = toggle; $("next").onclick = () => jump(1); $("prev").onclick = () => jump(-1);
    $("slow").onclick = () => { slow = !slow; $("slow").setAttribute("aria-pressed", slow); };
    rng.oninput = () => { user = true; run = false; fresh = false; t = +rng.value; paint(); ui(); };
    paint(); txt.innerHTML = cx("Press play, or use ‹ and › to move between steps.") + (a.code ? cx(" Click a line of code to jump to it.") : ""); shown = -1; ls.forEach((l) => l.classList.remove("on")); rng.value = 0; ui();
    document.fonts && document.fonts.ready.then(() => { if (fresh && cv.isConnected) { x = c; c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); a.draw(t); } });
  }
  const CSS = `.cwa { margin: 14px 0 16px; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--surface); scroll-margin-top: calc(env(safe-area-inset-top, 0px) + var(--cw-top, 0px) + var(--cw-nav, 52px) + 12px) }
  .cwa-h { display: flex; flex-wrap: wrap; gap: 4px 16px; justify-content: space-between; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--line) }
  .cwa-key { font-size: 13px; color: var(--muted) } .cwa-key i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin: 0 4px 0 8px }
  .cwa-s { position: relative; background: #fff } .cwa-s canvas { display: block; width: 100%; aspect-ratio: 2 / 1; cursor: pointer }
  .cwa-big { position: absolute; inset: 0; margin: auto; width: 72px; height: 72px; border-radius: 50%; border: 0; background: var(--accent); color: #fff; display: grid; place-items: center; cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,.25) } .cwa-big[hidden] { display: none }
  .cwa-c { display: flex; gap: 8px; align-items: center; padding: 10px 14px 0 }
  .cwa-c button { font: inherit; font-size: 14px; min-width: 40px; min-height: 36px; padding: 4px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
  .cwa-c [data-a=play] { min-width: 76px; background: var(--accent); border-color: var(--accent); color: #fff } .cwa-c [aria-pressed=true] { border-color: var(--accent); color: var(--accent) }
  .cwa-c input { flex: 1; min-width: 0; accent-color: var(--accent) }
  .cwa-t { margin: 10px 14px; min-height: 4.8em; line-height: 1.6 } .cwa-n { font-family: var(--f-mono); font-size: 13px; color: var(--accent); margin-right: 4px }
  .cwa-w { height: 3px; margin: 0 14px 10px; border-radius: 2px; background: var(--sunk); overflow: hidden } .cwa-w i { display: block; height: 100%; background: var(--accent); transform: scaleX(0); transform-origin: 0 0 }
  .cwa-t code { font-family: var(--f-mono); font-size: .92em; background: var(--sunk); padding: 1px 5px; border-radius: 5px }
  .cwa-cb { display: flex; align-items: center; justify-content: space-between; background: #2a2a3b; color: #b9b9cc; font-size: 12px; font-weight: 600; padding: 4px 8px 4px 18px } .cwa-cb button { font: inherit; color: #fff; background: #3d3d55; border: 0; border-radius: 7px; min-width: 68px; min-height: 30px; padding: 0 12px; cursor: pointer } .cwa-cb button:hover { background: #50506e } .cwa-cb button:focus-visible { outline: 2px solid #FFB25C; outline-offset: 1px }
  .cwa-code { margin: 0; background: #1e1e2a; color: #b9b9cc; font: 13.5px/1.6 var(--f-mono); padding: 10px 0; overflow-x: auto }
  .cwa-code [data-l] { cursor: pointer } .cwa-code [data-l]:hover:not(.on) { background: #2c2c42; color: #fff } .cwa-code [data-l]:focus-visible { outline: 2px solid #FFB25C; outline-offset: -2px }
  .cwa-code span { display: block; padding: 0 14px; min-width: max-content; border-left: 4px solid transparent } .cwa-code span.on { background: #38385a; color: #fff; border-left-color: #FFB25C }
  .cwa-list { display: grid; gap: 6px; padding: 0; margin: 12px 0 0; list-style: none } .cwa-list li { display: grid; grid-template-columns: minmax(150px, 210px) 1fr; gap: 12px; align-items: baseline; padding: 7px 0; border-top: 1px solid var(--line) }
  .cwa-jump { font: inherit; font-weight: 700; text-align: left; color: var(--accent); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-underline-offset: 3px }
  @media (max-width: 640px) { .cw-card .cwa { margin-inline: -20px; scroll-margin-top: 145px } .cwa-c { flex-wrap: wrap } .cwa-c input { order: 5; flex: 1 0 100% } .cwa-c [data-a=slow] { margin-left: auto } .cwa-code { font-size: 12px } .cwa-list li { grid-template-columns: 1fr; gap: 2px } }`;
  function mount(root) { if (!document.getElementById("cwa-css")) { const s = document.createElement("style"); s.id = "cwa-css"; s.textContent = CSS; document.head.appendChild(s); } root.querySelectorAll("[data-cwa]").forEach(setup); }
  document.addEventListener("click", (e) => { const j = e.target.closest("[data-cwa-jump]"); if (j) { const el = document.getElementById("cwa-" + j.dataset.cwaJump); if (el) { for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; el.scrollIntoView({ block: "start" }); el.querySelector("[data-a=play]").focus({ preventScroll: true }); } } });
  window.REHEARSAL_CWA = { html, mount, watch, hold, lineTime, copyBar, title: (id) => cx(A[id].title), get ids() { return Object.keys(A); },
    kit: { A, T, R, at, thread, ticket, queue, qx, arrow, pill, bar, zone, fade, ez, cl, INK, MUT, LINE, TK, x: () => x } };
})();
