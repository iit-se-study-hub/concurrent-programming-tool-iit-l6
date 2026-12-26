/* CW tab: 21 more clips (basics, Scenario 1, Scenario 2, vodcast). Same engine and characters as cw-anim.js, which must load first.
   Each scene: { title, dur, poster, code, key, steps: [[time, [code lines], "caption"]], draw(t) }. key: false hides the thread colour key. */
(function () {
  if (!window.REHEARSAL_CWA) return;
  const { A, T, R, at, thread, ticket, queue, qx, arrow, pill, bar, zone, fade, ez, cl, INK, MUT, LINE, x: ctx } = REHEARSAL_CWA.kit;
  const G = "#1E8E3E", RED = "#c5281c", PUR = "#5746C4", BLU = "#1F5FC4", ORG = "#B5520A", GRY = "#7b72a8";
  /* a number (or word) on a small card that travels along keys, like thread() */
  const num = (t, s, ks, c = PUR) => { const p = at(t, ks); if (t < ks[0][0] || p.s === "hide") return; R(p.X - 32, p.Y - 25, 64, 50, 10, "#fff", c, 4); T(s, p.X, p.Y + 2, 32, c); };
  const board = (X, Y, v, label, c = INK) => { R(X - 95, Y - 70, 190, 140, 16, "#fff", c, 5); T(label, X, Y - 42, 22, MUT); T(String(v), X, Y + 18, 72, c); };
  /* a job: a box that fills up from start a to end b */
  const job = (t, X, Y, w, a, b, name, c = G, f = "#E9F6ED") => { const k = cl((t - a) / (b - a)); R(X, Y - 27, w, 54, 10, "#F7F7FC", LINE, 2); if (k > 0) R(X, Y - 27, Math.max(20, w * k), 54, 10, f, c, 3); T(name, X + w / 2, Y + 1, 23, k > 0 ? c : MUT); };
  const flag = (s, X, Y, ok, size = 24) => pill(s, X, Y, ok ? G : RED, ok ? "#E9F6ED" : "#FBE3E1", size);
  const line = (X, Y, X2, Y2, c = LINE, w = 3, dash) => { const x = ctx(); x.save(); x.strokeStyle = c; x.lineWidth = w; if (dash) x.setLineDash(dash); x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke(); x.restore(); };
  const clock = (X, Y, r, h, c = INK) => { const x = ctx(); x.save(); x.strokeStyle = c; x.lineCap = "round"; x.lineWidth = r * .1; x.fillStyle = "#fff"; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.sin(h / 12 * Math.PI * 2) * r * .65, Y - Math.cos(h / 12 * Math.PI * 2) * r * .65); x.stroke(); x.restore(); };

  /* ---------- Basics ---------- */
  A.thread = { title: "What is a thread?", dur: 15, poster: 11, key: false, code: `Thread t = new Thread(() -> job());
t.start();     // job() now runs alongside main`,
    steps: [[0, [], "A **thread** is one worker inside your program. It does one thing at a time, from top to bottom."],
      [3, [], "With **one** thread, the jobs wait their turn. Job 2 can't start until job 1 is finished."],
      [9.6, [1, 2], "With **three** threads, each job gets its own worker, so all three run at the same time."],
      [12.5, [], "Same jobs, about a third of the time. That's all \"concurrent\" means here."]],
    draw(t) {
      zone(20, 20, 960, 180, "One thread"); zone(20, 215, 960, 270, "Three threads");
      thread(t, "", [[0, 90, 115, "run"], [9.6, 90, 115, "done"]], 38);
      for (let i = 0; i < 3; i++) { job(t, 170 + i * 260, 118, 240, 3.4 + i * 2, 5.4 + i * 2, "Job " + (i + 1)); }
      fade(ez(t, 9.4, .4), () => { for (let i = 0; i < 3; i++) { const Y = 292 + i * 67; thread(t, "", [[0, 90, Y, "ready"], [9.8, 90, Y, "run"], [12, 90, Y, "done"]], 25); job(t, 170, Y, 240, 10, 12, "Job " + (i + 1)); } });
      fade(ez(t, 12.5, .5), () => { flag("6 seconds", 850, 45, false); flag("2 seconds", 850, 242, true); });
    } };

  const AA = [140, 260], BB = [860, 260];
  A.race = { title: "What is a race condition?", dur: 17, poster: 10, code: `count++;            // looks like one step, but it's three:

int copy = count;   // 1. read
copy = copy + 1;    // 2. add
count = copy;       // 3. write back`,
    steps: [[0, [1], "Two bookings finish together. Both threads want to add 1 to the same count."],
      [3, [3], "Thread A **reads** 41. Before A can write anything back, thread B reads too. It also gets 41."],
      [7, [4], "Each one **adds** 1 to its own copy. Both now have 42."],
      [9.5, [5], "A **writes** 42. Then B writes 42 on top of it."],
      [13.5, [1], "Two bookings, but the count only went up by one. The result depended on who got there first: a **race condition**."]],
    draw(t) {
      board(500, 230, t < 10.2 ? 41 : 42, "count", t > 13.5 ? RED : INK);
      thread(t, "Thread A", [[0, ...AA, "run"]], 50); thread(t, "Thread B", [[0, ...BB, "run"]], 50);
      num(t, "41", [[3.2, 500, 248], [3.5, 140, 155], [7.2, 140, 155, "hide"]]); num(t, "41", [[4.6, 500, 248], [4.9, 860, 155], [7.4, 860, 155, "hide"]], ORG);
      num(t, "42", [[7.2, 140, 155], [9.6, 440, 250], [10.3, 440, 250, "hide"]]); num(t, "42", [[7.4, 860, 155], [11.4, 560, 250], [12.1, 560, 250, "hide"]], ORG);
      T(t < 3 ? "" : t < 4.6 ? "read" : t < 7 ? "read" : t < 9.5 ? "add 1" : t < 11 ? "write" : "", 140, 375, 24, PUR); T(t < 4.6 ? "" : t < 7.4 ? "read" : t < 11.2 ? "add 1" : t < 13.5 ? "write" : "", 860, 375, 24, ORG);
      fade(ez(t, 13.5, .5), () => flag("should be 43: one booking lost", 500, 420, false));
    } };

  A.atomic = { title: "What does \"atomic\" mean?", dur: 14, poster: 5.4, code: `AtomicInteger count = new AtomicInteger(41);
count.incrementAndGet();    // read + add + write, all in one go`,
    steps: [[0, [1], "Same two threads, same count. This time the three steps are **glued together**."],
      [3, [2], "A reads, adds and writes as one move. Nobody can get in between. The count is 42."],
      [6.5, [2], "Now B does the same. It starts from 42, never from the old 41."],
      [10, [2], "43, as it should be. **Atomic** means it happens completely or not at all, and no thread ever sees it half done."]],
    draw(t) {
      board(500, 150, t < 5.6 ? 41 : t < 9.1 ? 42 : 43, "count", t > 10 ? G : INK);
      thread(t, "Thread A", [[0, 120, 270, "run"], [3, 330, 345, "run"], [6, 120, 270, "run"]], 44); thread(t, "Thread B", [[0, 880, 270, "run"], [6.6, 670, 345, "run"], [9.6, 880, 270, "run"]], 44);
      const on = (t > 3.6 && t < 6) || (t > 7.2 && t < 9.6), s = t < 6.3 ? 3.7 : 7.3; R(385, 290, 230, 175, 18, on ? "#F1EEFE" : "#FAFAFE", on ? PUR : LINE, 5); T("one move", 500, 314, 21, on ? PUR : MUT);
      ["read", "add", "write"].forEach((w, i) => { const lit = on && t > s + i * .6; R(415, 332 + i * 42, 170, 36, 8, lit ? PUR : "#fff", lit ? PUR : LINE, 2); T(w, 500, 351 + i * 42, 22, lit ? "#fff" : MUT); });
      fade(ez(t, 10, .5), () => flag("nothing lost", 500, 45, true));
    } };

  A.lock = { at: { 1: 3, 2: 3.8 }, title: "What does a lock do?", dur: 19, poster: 6.5, code: `synchronized (lock) {    // take the key, or wait for it
    count++;             // only one thread in here
}                        // give the key back`,
    steps: [[0, [1], "A lock is a room with **one key**. The code that touches shared data goes inside the room."],
      [3, [1, 2], "A takes the key and goes in. The key goes with it."],
      [5.8, [1], "B wants to go in too, but there is no key. It waits outside, asleep."],
      [9, [3], "A finishes, comes out and puts the key back."],
      [11.5, [1, 2], "That wakes B. It takes the key and has the room to itself."],
      [15, [3], "Both adds are counted. The price: threads take turns, so keep the work inside a lock **short**."]],
    draw(t) {
      const n = t < 7.5 ? 41 : t < 13.7 ? 42 : 43; R(385, 60, 330, 320, 18, "#FAFAFE", INK, 5); R(376, 215, 18, 90, 4, "#fff", "#fff"); T("Locked room", 550, 90, 24, MUT); board(605, 175, n, "count", t > 15 ? G : INK);
      thread(t, "Thread A", [[0, 130, 140, "run"], [3, 330, 260, "run"], [3.8, 465, 290, "run"], [9, 330, 260, "run"], [9.8, 130, 140, "done"]], 40);
      thread(t, "Thread B", [[0, 130, 340, "ready"], [5.8, 225, 385, "wait"], [11.5, 465, 290, "run"], [15, 300, 360, "run"], [15.8, 130, 340, "done"]], 40);
      const k = at(t, [[0, 330, 200], [3.7, 465, 222], [9, 330, 200], [11.6, 465, 222], [15, 330, 200]]); R(k.X - 34, k.Y - 17, 68, 34, 17, "#FFE3A8", "#C98A00", 3); T("KEY", k.X, k.Y + 1, 20, "#8a5d00");
      T(t < 5.8 ? "" : t < 11.5 ? "waiting for the key" : "", 225, 472, 24, GRY); fade(ez(t, 15, .5), () => flag("one at a time", 850, 220, true));
    } };

  A.exec = { at: { 2: 3, 3: 4, 4: 4.9 }, title: "What is an executor?", dur: 18, poster: 7.4, code: `try (var ex = Executors.newFixedThreadPool(2)) {
    ex.submit(job1);     // hand it over and carry on
    ex.submit(job2);
    ex.submit(job3);
}                        // waits here until every job is done`,
    steps: [[0, [1], "An **executor** is a manager with a team of threads. You don't create threads yourself any more."],
      [3, [2, 3, 4], "You hand it jobs with `submit()`. You don't wait: it takes the job and you carry on."],
      [6.4, [2, 3], "The manager decides which thread does which job. Two workers here, so two jobs run."],
      [10, [4], "Worker 1 is free again, so it gets job 3. The thread is **reused**, not thrown away."],
      [13.6, [5], "At the closing brace, main waits until every job is finished."]],
    draw(t) {
      R(370, 90, 250, 300, 18, "#F1EEFE", PUR, 4); T("Executor", 495, 122, 28, PUR); T("jobs to do", 495, 370, 20, MUT); zone(720, 40, 260, 420, "Its threads");
      thread(t, "main", [[0, 110, 240, "run"], [13.6, 110, 240, "wait"], [16.4, 110, 240, "run"]], 46); arrow(180, 240, 355, 240); arrow(635, 240, 710, 240);
      thread(t, "Worker 1", [[0, 800, 140, "ready"], [6.8, 800, 140, "run"], [9.8, 800, 140, "ready"], [10.6, 800, 140, "run"], [14.6, 800, 140, "done"]], 38); thread(t, "Worker 2", [[0, 800, 325, "ready"], [7.2, 800, 325, "run"], [15.8, 800, 325, "done"]], 38);
      const w1 = [905, 140], w2 = [905, 325];
      ticket(t, "T1", [[3.1, 110, 150], [3.4, 495, 190], [6.4, ...w1], [9.8, ...w1, "hide"]]); ticket(t, "T2", [[4, 110, 150], [4.3, 495, 250], [6.8, ...w2], [15.8, ...w2, "hide"]]); ticket(t, "T3", [[4.9, 110, 150], [5.2, 495, 310], [10.1, ...w1], [14.6, ...w1, "hide"]]);
      T(t < 3 ? "" : t < 6 ? "submit()" : t < 13.6 ? "carries on" : t < 16.4 ? "close() waits" : "all done", 110, 345, 24, t > 13.6 && t < 16.4 ? GRY : G);
    } };

  /* ---------- Scenario 1 ---------- */
  A.cpu = { title: "Why the CPU was bored while patients waited", dur: 20, poster: 5, code: `callService("records", id);        // waiting
callService("scheduling", id);     // waiting
callService("confirmation", id);   // waiting`,
    steps: [[0, [1, 2, 3], "The old portal: only a few bookings at once. Each one asks another system and then just **waits** for the reply."],
      [4.5, [1], "Look at the CPU. It's nearly idle, because waiting is not computing."],
      [8, [], "So would a faster computer help? No. The other systems take just as long to reply."],
      [12.5, [1, 2, 3], "What helps is **more bookings waiting at the same time**. The wait is the same, but now many are served in it."],
      [17, [], "That's your whole design for Scenario 1: overlap the waiting."]],
    draw(t) {
      T("CPU", 120, 45, 28, INK); R(75, 70, 90, 330, 14, "#F1F1F8", LINE, 3); const p = 11 + Math.sin(t * 2) * 1.4 + ez(t, 12.5, 1) * 2, h = 330 * p / 100; R(75, 400 - h, 90, h, 8, G); T("under 15%", 120, 430, 24, G); fade(ez(t, 8, .4) * (1 - ez(t, 12.3, .4)), () => pill("2x faster", 120, 240, BLU, "#E3EEFF", 20));
      zone(230, 30, 750, 440, "Bookings waiting for other systems"); const many = t > 12.5;
      if (!many) for (let i = 0; i < 3; i++) { const Y = 125 + i * 105, b = Math.floor(Math.min(t, 11.9) / 4) * 4; thread(t, "", [[0, 300, Y, "wait"]], 32); job(t, 370, Y, 560, b, b + 3.4 + i * .25, ["records database", "scheduling system", "SMS service"][i], GRY, "#E9E6F6"); }
      else for (let i = 0; i < 24; i++) { const X = 290 + (i % 8) * 90, Y = 120 + Math.floor(i / 8) * 115; fade(ez(t, 12.5 + i * .06, .3), () => { thread(t, "", [[0, X, Y, "wait"], [17.6 + (i * 7 % 11) * .12, X, Y, "done"]], 26); }); }
    } };

  A.booking = { title: "One booking from start to finish", dur: 17, poster: 5.6, code: `callService("records", id);         // is this patient known?
callService("scheduling", id);      // is the slot free?
callService("confirmation", id);    // send the text message
stats.recordSuccess();`,
    steps: [[0, [], "One patient, one thread. It has to talk to three other systems, one after another."],
      [2, [1], "First the **records database**. The thread asks, then sleeps until the answer comes."],
      [5.4, [2], "Then the **scheduling system**. Another sleep, a longer one this time."],
      [9.4, [3], "Then the **confirmation** by SMS or email. One more sleep."],
      [13, [4], "Booked, and counted. It took 4.5 seconds, and nearly all of that was sleep."]],
    draw(t) {
      const S = [["Records", 300, "1.2 s"], ["Scheduling", 520, "2.0 s"], ["SMS / email", 740, "1.3 s"]], W = [[2.8, 5.2], [6.2, 9.2], [10.2, 12.8]];
      line(100, 330, 930, 330, LINE, 4, [8, 8]);
      S.forEach(([n, X, d], i) => { const on = t >= W[i][0] && t < W[i][1], ok = t >= W[i][1]; R(X - 88, 70, 176, 110, 14, on ? "#F1EEFE" : ok ? "#E9F6ED" : "#FAFAFE", on ? PUR : ok ? G : LINE, 4); T(n, X, 105, 25, INK); T(ok ? "✓ " + d : on ? "working…" : d, X, 145, 24, ok ? G : MUT); if (on) { line(X, 185, X, 270, PUR, 4, [6, 8]); } bar(X, 215, (t - W[i][0]) / (W[i][1] - W[i][0]), PUR); });
      R(850, 70, 130, 110, 14, t >= 13.6 ? "#E9F6ED" : "#FAFAFE", t >= 13.6 ? G : LINE, 4); T("Booked", 915, 105, 25, INK); T(t >= 13.6 ? "✓" : "", 915, 148, 38, G);
      const k = [[0, 100, 330, "run"]]; S.forEach(([, X], i) => k.push([W[i][0] - .75, X, 330, "run"], [W[i][0], X, 330, "wait"], [W[i][1], X, 330, "run"])); k.push([13, 915, 330, "run"], [14, 915, 330, "done"]); thread(t, "Patient 7", k, 42);
      const el = [1.2, 2, 1.3].reduce((s, d, i) => s + d * cl((t - W[i][0]) / (W[i][1] - W[i][0])), 0); T(`${el.toFixed(1)} s so far`, 500, 450, 30, t > 13 ? G : MUT);
    } };

  A.isolate = { at: { 6: 13 }, title: "One booking fails, the others carry on", dur: 16, poster: 7, code: `try {
    callServices(id);
    stats.recordSuccess();
} catch (Exception e) {
    stats.recordFailure();     // only this booking
}`,
    steps: [[0, [1, 2], "Five bookings run side by side. Each one has its **own** try/catch around it."],
      [4, [2], "Patient 3's service doesn't answer. The call throws an exception."],
      [6.5, [4, 5], "Its own `catch` picks it up and counts one failure. The exception stops there."],
      [9, [3], "The other four never notice. They finish and are counted as successes."],
      [13, [6], "4 booked, 1 failed. Without the try/catch, patient 3's failure would vanish and your totals wouldn't add up."]],
    draw(t) {
      const E = [9.4, 10.6, 4.6, 9.9, 11.4];
      for (let i = 0; i < 5; i++) { const Y = 55 + i * 88, f = i === 2, e = E[i]; R(20, Y - 37, 660, 76, 14, f && t > e ? "#FBE3E1" : "#FAFAFE", f && t > e ? RED : LINE, 3); thread(t, "", [[0, 65, Y - 3, "run"], [.8 + i * .1, 65, Y - 3, "wait"], [e, 65, Y - 3, f ? "fail" : "done"]], 25); T("Patient " + (i + 1), 110, Y, 24, INK, { al: "left" }); if (f && t > e) T(t > 6.5 ? "caught: timeout" : "timeout!", 450, Y, 26, RED); else job(t, 240, Y, 415, .8, f ? 8 : e, "calling services"); }
      const ok = [0, 1, 3, 4].filter((i) => t >= E[i]).length, bad = t >= 6.8 ? 1 : 0;
      R(720, 70, 260, 160, 16, "#E9F6ED", G, 4); T("Booked", 850, 105, 26, G); T(String(ok), 850, 175, 72, G); R(720, 265, 260, 160, 16, bad ? "#FBE3E1" : "#FAFAFE", bad ? RED : LINE, 4); T("Failed", 850, 300, 26, RED); T(String(bad), 850, 370, 72, RED);
    } };

  A.volatile = { title: "Why volatile doesn't fix count++", dur: 20, poster: 13, code: `volatile int count = 41;

count++;     // still read, add, write: three steps`,
    steps: [[0, [1], "`volatile` fixes a **different** problem. Without it, a thread may keep using an old copy of a value."],
      [4, [1], "With `volatile`, every read gets the newest value. Both threads see 41, and that is correct right now."],
      [8, [3], "But `count++` is still three steps. Both read 41 at the same moment."],
      [11.5, [3], "Both add 1. Both write 42. `volatile` didn't stop them, because nothing made them take turns."],
      [15.5, [], "**volatile** = everyone sees the latest value. **atomic** = nobody gets in between. A counter needs atomic."]],
    draw(t) {
      board(500, 210, t < 12.4 ? 41 : 42, "volatile count", t > 13.6 ? RED : INK); thread(t, "Thread A", [[0, ...AA, "run"]], 48); thread(t, "Thread B", [[0, ...BB, "run"]], 48);
      if (t < 4) { num(t, "40", [[.5, 140, 155]], GRY); num(t, "41", [[.5, 860, 155]], ORG); T("old copy", 140, 110, 21, RED); T("newest", 860, 110, 21, G); }
      if (t >= 4 && t < 8) { [[215, 395], [785, 605]].forEach(([a, b]) => line(a, 250, b, 225, G, 4, [8, 8])); T("sees 41 ✓", 140, 165, 26, G); T("sees 41 ✓", 860, 165, 26, G); }
      num(t, "41", [[8.2, 500, 228], [8.4, 140, 155], [11.5, 140, 155, "hide"]]); num(t, "41", [[8.2, 500, 228], [8.4, 860, 155], [11.5, 860, 155, "hide"]], ORG);
      num(t, "42", [[11.5, 140, 155], [11.8, 440, 230], [12.5, 440, 230, "hide"]]); num(t, "42", [[11.5, 860, 155], [12.8, 560, 230], [13.5, 560, 230, "hide"]], ORG);
      fade(ez(t, 13.6, .5), () => flag("should be 43", 500, 335, false)); fade(ez(t, 15.5, .5), () => { R(130, 390, 350, 80, 14, "#FAFAFE", LINE, 3); T("volatile: see the latest", 305, 431, 25, MUT); R(520, 390, 350, 80, 14, "#E9F6ED", G, 3); T("atomic: no one in between", 695, 431, 25, G); });
    } };

  A.counters = { at: { 1: 3, 2: 9 }, title: "AtomicInteger and LongAdder", dur: 20, poster: 10, code: `AtomicInteger a;  a.incrementAndGet();   // one shared number
LongAdder     b;  b.increment();         // several cells
b.sum();                                 // add the cells up`,
    steps: [[0, [1, 2], "Both of these count correctly. The difference is how they behave when **many threads** add at once."],
      [3, [1], "`AtomicInteger` has one number. If two threads try together, one gets in and the others try again."],
      [9, [2], "`LongAdder` has several cells. Threads mostly add to different cells, so they rarely get in each other's way."],
      [13.5, [3], "When you need the total, `sum()` adds up the cells."],
      [16.5, [1, 2], "Either is right for `BookingStats`. `LongAdder` is faster when very many threads count at the same time."]],
    draw(t) {
      zone(20, 20, 465, 460, "AtomicInteger", PUR); zone(515, 20, 465, 460, "LongAdder", G);
      const w = [4, 5.2, 6.4, 7.6], n = 40 + w.filter((q) => t >= q + .6).length; board(252, 160, n, "one number", PUR);
      w.forEach((q, i) => { const X = 85 + i * 112; thread(t, "", [[0, X, 375, "ready"], [3 + i * .05, X, 325, "run"], [q, 252, 275, "run"], [q + .75, X, 390, "done"]], 25); if (t > 3.6 && t < q) T("retry", X, 435, 20, RED); });
      [0, 1, 2, 3].forEach((i) => { const X = 580 + i * 112, v = [10, 9, 11, 10][i] + (t > 10 ? 1 : 0); R(X - 45, 110, 90, 90, 12, "#fff", G, 4); T(String(v), X, 157, 40, G); thread(t, "", [[0, X, 375, "ready"], [9.2, X, 262, "run"], [10.2, X, 390, "done"]], 25); });
      fade(ez(t, 13.5, .5), () => { R(610, 222, 280, 92, 14, "#E9F6ED", G, 4); T("sum() = 44", 750, 269, 36, G); });
    } };

  A.pin = { title: "A pinned virtual thread", dur: 19, poster: 6, code: `synchronized (lock) { Thread.sleep(1000); }   // stuck on the carrier

Thread.sleep(1000);                           // steps off
synchronized (lock) { save(); }               // short, no waiting`,
    steps: [[0, [], "A virtual thread borrows a **carrier** (a real thread) to run. Normally it gives it back while it waits."],
      [3, [1], "In Java 21, a thread that sleeps **inside** `synchronized` can't get off. It's **pinned**: asleep, but still using the carrier."],
      [7, [1], "V2 and V3 are ready to run, but nobody can use the carrier until V1 wakes up."],
      [10, [3], "Now the sleep is **outside** the lock. V1 steps off, and V2 and V3 use the carrier straight away."],
      [15.5, [3, 4], "So never wait for a service inside `synchronized`. Lock only the short part that touches shared data."]],
    draw(t) {
      [["Sleeps inside synchronized", 20, RED], ["Sleeps outside it", 515, G]].forEach(([n, X, c]) => { zone(X, 20, 465, 460, n, c); R(X + 150, 215, 170, 46, 12, "#E3EEFF", BLU, 3); T("Carrier", X + 235, 239, 24, BLU); });
      const L = [255, 170], Q = [[190, 385], [330, 385]];
      thread(t, "", [[0, ...L, "run"], [3, ...L, "wait"], [15.5, ...L, "run"]], 36); T("V1", 310, 140, 22, INK); fade(ez(t, 3.2, .4) * (1 - ez(t, 15.5, .3)), () => pill("pinned", 255, 100, RED, "#FBE3E1"));
      thread(t, "V2", [[0, ...Q[0], "ready"]], 32); thread(t, "V3", [[0, ...Q[1], "ready"]], 32); fade(ez(t, 7, .4), () => { if (t < 15.5) T("no carrier free", 260, 320, 24, RED); });
      const C = [750, 146], q2 = [600, 385], q3 = [720, 385], z = [900, 130];
      thread(t, "V1", [[0, ...C, "ready"], [9.9, ...C, "run"], [10.4, ...z, "wait"]], 32);
      if (t > 9.6) { thread(t, "V2", [[9.6, ...q2, "ready"], [11.2, ...C, "run"], [12.8, 620, 395, "done"]], 30); thread(t, "V3", [[9.6, ...q3, "ready"], [13.2, ...C, "run"], [14.8, 760, 395, "done"]], 30); } else { thread(t, "V2", [[0, ...q2, "ready"]], 30); thread(t, "V3", [[0, ...q3, "ready"]], 30); }
    } };

  A.print = { title: "Why printing 250,000 lines is slow", dur: 17, poster: 6.6, code: `System.out.println("Patient " + id + ": booked");   // one at a time

if (patients <= 10_000 || failed) System.out.println(...);`,
    steps: [[0, [1], "Six bookings finish at almost the same moment. Each wants to print its line."],
      [2.5, [1], "But `System.out` is like **one microphone**. Only one thread can use it at a time, so the others queue."],
      [8.5, [1], "With six threads it's nothing. With 250,000, the queue for the microphone can take longer than the bookings."],
      [12, [3], "So for the big run, print only the **failures** and the summary, and say why in your vodcast."]],
    draw(t) {
      R(780, 60, 200, 380, 14, "#1e1e2a", "#1e1e2a"); T("Console", 880, 88, 20, "#b9b9cc"); R(640, 160, 34, 58, 17, "#5a5a70", INK, 3); line(657, 218, 657, 275, INK, 5); line(630, 275, 684, 275, INK, 5); T("System.out", 657, 305, 21, MUT);
      const big = t >= 12;
      if (!big) { const done = []; for (let i = 0; i < 6; i++) { const g = 3 + i * .9; const k = [[0, 90 + (i % 3) * 110, 130 + Math.floor(i / 3) * 200, "run"], [2.3, 480 - i * 82, 235, i ? "wait" : "run"]]; for (let j = 1; j <= i; j++) k.push([3 + j * .9, 480 - (i - j) * 82, 235, j === i ? "run" : "wait"]); k.push([g + .8, 80 + i * 75, 430, "done"]); thread(t, "", k, 28); if (t > g + .5) done.push(i + 1); } done.forEach((n) => T(`Patient ${n}: booked`, 880, 92 + n * 40, 18, "#7fdc9b", { m: 1 })); }
      else { for (let i = 0; i < 18; i++) thread(t, "", [[0, 80 + (i % 6) * 80, 110 + Math.floor(i / 6) * 110, i === 8 ? "fail" : "done"]], 26); T("only patient 9 needs the microphone", 290, 420, 24, MUT); T("Patient 9: FAILED", 880, 135, 18, "#ffb0a8", { m: 1 }); ["18 patients", "17 booked", "1 failed", "94.4% success"].forEach((s, i) => T(s, 880, 200 + i * 38, 19, "#fff", { m: 1 })); }
      fade(ez(t, 8.5, .4) * (1 - ez(t, 11.8, .2)), () => pill("250,000 threads, one microphone", 310, 90, RED, "#FBE3E1", 21));
    } };

  /* ---------- Scenario 2 ---------- */
  A.oldnew = { title: "The old kitchen and the new one", dur: 17, poster: 9, key: false, code: "",
    steps: [[0, [], "Five orders arrive together: three pizzas, a burger and noodles. Say each takes 10 minutes to cook."],
      [2.5, [], "The **old** system cooks one order at a time. The noodles wait 40 minutes before anyone even starts them."],
      [6, [], "In the **new** one, each station has its own chef and queue. All three stations cook at once."],
      [11.5, [], "The noodles are ready after 10 minutes instead of 50. Everything is done in 30."],
      [14.5, [], "Nobody cooks faster. The chefs just stop waiting for each other."]],
    draw(t) {
      zone(20, 15, 960, 150, "Old: one order at a time"); zone(20, 180, 960, 300, "New: one queue and one chef per station");
      const X0 = 170, S = 155, k1 = cl((t - 2.8) / 11) * 5, c = { P: ORG, B: "#B3261E", N: BLU }, f = { P: "#FFE7CF", B: "#FBD9D6", N: "#D8E7FD" };
      const box = (n, i, Y, k) => { const q = cl(k - i); R(X0 + i * S, Y - 24, S - 8, 48, 8, "#F7F7FC", LINE, 2); if (q > 0) R(X0 + i * S, Y - 24, Math.max(18, (S - 8) * q), 48, 8, f[n[0]], c[n[0]], 3); T(n, X0 + i * S + S / 2 - 4, Y + 1, 23, q > 0 ? c[n[0]] : MUT); };
      ["P1", "P2", "P3", "B4", "N5"].forEach((n, i) => box(n, i, 80, k1)); T("Orders", 95, 80, 23, INK);
      for (let i = 0; i <= 5; i++) T(i * 10 + (i === 5 ? " min" : ""), X0 + i * S - 4, 133, 20, MUT);
      const k2 = cl((t - 6.3) / 6.6) * 3; [["Pizza", ["P1", "P2", "P3"]], ["Burger", ["B4"]], ["Noodle", ["N5"]]].forEach(([n, o], r) => { const Y = 245 + r * 62; T(n, 95, Y, 23, INK); o.forEach((q, i) => box(q, i, Y, k2)); });
      for (let i = 0; i <= 5; i++) T(i * 10 + (i === 5 ? " min" : ""), X0 + i * S - 4, 420, 20, MUT);
      fade(ez(t, 11.5, .5), () => pill("noodles ready: 10 min, not 50", 640, 371, G, "#E9F6ED", 21)); fade(ez(t, 14.5, .5), () => pill("50 min → 30 min", 500, 456, G, "#E9F6ED", 21));
    } };

  A.takepoll = { at: { 4: 9 }, title: "take() and poll() when the shift ends", dur: 20, poster: 11, code: `Order o = queue.take();                     // waits for ever

Order o = queue.poll(500, MILLISECONDS);    // waits 0.5 s at most
if (!onShift) return;                       // so it can look`,
    steps: [[0, [1, 3], "Two chefs, two empty queues. The left one uses `take()`, the right one uses `poll(500 ms)`."],
      [3, [3, 4], "`poll()` gives up every half second, so that chef wakes, checks the shift flag and goes back to waiting."],
      [7, [], "The shift ends. The manager sets `onShift` to false."],
      [9, [3, 4], "The right-hand chef sees it at its next check and goes home."],
      [12, [1], "The left-hand chef is still asleep inside `take()`. No order comes, so it **never looks at the flag**."],
      [16, [4], "That's the trap. Use `poll()` in a loop, or wake the chef with an interrupt."]],
    draw(t) {
      const off = t > 7.4; pill(`onShift = ${!off}`, 500, 40, off ? RED : G, off ? "#FBE3E1" : "#E9F6ED", 26);
      [["take()", 20], ["poll(500 ms)", 515]].forEach(([n, X]) => { zone(X, 80, 465, 400, n, INK); queue({ X: X + 35, Y: 215, n: 2, c: ORG, name: "Empty queue" }); });
      thread(t, "Chef", [[0, 340, 225, "wait"]], 48); T(t < 7.4 ? "asleep" : t < 12 ? "still asleep" : "stuck for ever", 340, 350, 27, t < 12 ? GRY : RED);
      const c = [835, 225], k = [[0, ...c, "wait"]]; [3.2, 4.6, 6].forEach((q) => k.push([q, ...c, "run"], [q + .6, ...c, "wait"])); k.push([9, ...c, "run"], [10.4, 910, 385, "done"]); thread(t, "Chef", k, 48);
      const look = [3.2, 4.6, 6].some((q) => t >= q && t < q + .6); if (t < 10.4) T(t >= 9 ? "flag is false: leave" : look ? "flag still true?  ✓" : "asleep", 805, 350, 26, t >= 9 ? RED : look ? G : GRY); else T("gone home", 740, 390, 27, G);
      if (t < 9) { const p = t < 3.2 ? t / 3.2 : ((t - 3.2) % 1.4) / 1.4; bar(835, 315, p, GRY); }
      fade(ez(t, 12, .4), () => flag("never checks the flag", 252, 425, false, 23)); fade(ez(t, 16, .4), () => flag("stops within 0.5 s", 700, 440, true, 23));
    } };

  A.stopping = { title: "Three ways to stop a chef", dur: 24, poster: 13.5, code: `onShift = false;            // 1. flag, checked between orders
chefThread.interrupt();     // 2. wakes a sleeping chef
queue.put(POISON_PILL);     // 3. a fake order that means "stop"`,
    steps: [[0, [], "Java has no safe way to kill a thread. You **ask** it to stop, and it leaves by itself."],
      [3, [1], "**1. A flag.** The chef finishes the order in its hands, sees the flag is false, and leaves."],
      [9, [2], "**2. An interrupt.** The chef is asleep in `take()`. The interrupt wakes it with an `InterruptedException`, and it leaves."],
      [15, [3], "**3. A poison pill.** A special order at the back of the queue. The chef cooks everything before it, then takes it and leaves."],
      [20.5, [1], "At a handover the waiting orders belong to the **next** shift, so the flag fits best. A pill would make the old chef finish the whole queue first."]],
    draw(t) {
      ["1. Flag", "2. Interrupt", "3. Poison pill"].forEach((n, i) => { const on = (i === 0 && t >= 3 && t < 9) || (i === 1 && t >= 9 && t < 15) || (i === 2 && t >= 15 && t < 20.5) || (i === 0 && t >= 20.5); zone(20 + i * 325, 20, 310, 460, n, on ? PUR : MUT, on ? "#F8F6FF" : "#FAFAFE"); });
      const y = 235; thread(t, "", [[0, 175, y, "run"], [7, 175, y, "ready"], [7.8, 175, 400, "done"]], 44); flag(t < 4 ? "onShift = true" : "onShift = false", 175, 105, t < 4, 22); ticket(t, "P1", [[0, 270, y], [6.6, 270, y, "hide"]]); bar(270, y + 42, t < 6.6 ? cl((t + 1) / 7.6) : 0); if (t < 7.8) T(t < 6.6 ? "cooking P1" : "checks flag", 175, 325, 24, MUT); else T("leaves", 278, 400, 24, G);
      thread(t, "", [[0, 500, y, "wait"], [11, 500, y, "run"], [12.8, 500, 400, "done"]], 44); if (t < 12.8) T(t < 11 ? "asleep in take()" : "InterruptedException", 500, 325, 24, t < 11 ? GRY : RED); else T("leaves", 603, 400, 24, G); fade(ez(t, 10, .3) * (1 - ez(t, 12.6, .3)), () => pill("interrupt()", 500, 105, RED, "#FBE3E1", 24));
      const q = { X: 695, Y: 135, n: 2, c: ORG }; queue(q); thread(t, "", [[0, 770, y + 25, "run"], [18.4, 770, y + 25, "run"], [19.4, 770, 400, "done"]], 42); const o = [880, y + 25];
      ticket(t, "P4", [[0, qx(q, 0), 135], [15.8, ...o], [18, ...o, "hide"]]); bar(880, y + 67, cl((t - 16.4) / 1.6)); const p = at(t, [[14.8, 920, 80], [15, qx(q, 1), 135], [16, qx(q, 0), 135], [18.1, ...o]]); if (t > 14.8 && t < 19.4) { R(p.X - 34, p.Y - 23, 68, 46, 23, "#E6E1FB", PUR, 4); T("STOP", p.X, p.Y + 1, 20, PUR); } if (t >= 19.4) T("leaves", 872, 400, 24, G); else if (t > 15.8) T(t < 18.1 ? "cooks P4 first" : "takes the pill", 850, 345, 24, MUT);
    } };

  A.timer = { at: { 1: 6.5 }, title: "The 12-hour shift timer", dur: 19, poster: 11, key: false, code: `scheduler.scheduleAtFixedRate(this::rotate,
    12,          // wait this long before the first swap
    12,          // then swap again every 12
    SECONDS);    // 1 real second = 1 simulated hour`,
    steps: [[0, [4], "Nobody waits 12 real hours for a demo. Here **1 second counts as 1 hour**."],
      [3, [1, 2], "The first 12 is the wait before the first swap. The day shift is cooking."],
      [6.5, [1], "Hour 12: the scheduler runs `rotate()` by itself. The night shift takes over."],
      [10, [3], "The second 12 is the gap between swaps. Hour 24: day again. Hour 36: night again."],
      [15.5, [1, 2, 3], "You write one line, and it keeps going until you shut the scheduler down."]],
    draw(t) {
      const h = Math.min(47.9, t < 6.5 ? Math.max(0, t - 2.2) / 4.3 * 12 : 12 + (t - 6.5) / 3.5 * 12), X = (v) => 60 + v / 48 * 880, Y = 300; clock(150, 120, 68, h); T(`hour ${Math.floor(h)}`, 150, 215, 28, INK);
      const night = Math.floor(h / 12) % 2 === 1; R(300, 65, 380, 120, 18, night ? "#23264d" : "#FFF3D6", night ? "#23264d" : "#D9A400", 4); T(night ? "Night shift cooking" : "Day shift cooking", 490, 125, 32, night ? "#fff" : "#7a5a00");
      for (let i = 0; i < 4; i++) { R(X(i * 12), Y - 35, 220, 70, 0, i % 2 ? "#D9DBF2" : "#FFF3D6", LINE, 2); T(i % 2 ? "Night" : "Day", X(i * 12 + 6), Y, 26, i % 2 ? "#3b3f7a" : "#7a5a00"); }
      [0, 12, 24, 36, 48].forEach((v) => T(v, X(v), Y + 58, 24, MUT)); [12, 24, 36].forEach((v) => fade(ez(h, v - .1, .8), () => { arrow(X(v), Y + 130, X(v), Y + 78, PUR); T("rotate()", X(v), Y + 155, 24, PUR, { m: 1 }); }));
      line(X(h), Y - 50, X(h), Y + 42, RED, 5); if (h > 11.9) fade(ez(t, 6.6, .4) * (1 - ez(t, 9.5, .4)), () => pill("rotate() runs", 830, 125, PUR, "#F1EEFE"));
    } };

  A.shared = { title: "One shared queue, or one per station?", dur: 22, poster: 5.4, code: `BlockingQueue<Order> all;                      // everyone shares it

Map<Station, BlockingQueue<Order>> queues;     // one per station`,
    steps: [[0, [1], "First idea: one queue for everybody. The pizza chef takes the order at the front."],
      [3, [1], "It's a burger. The pizza chef can't cook it, so it has to put it back, at the **end** of the line."],
      [7, [1], "Now it gets a pizza and cooks. But B1 was first and is now last. That's unfair, and it can keep happening."],
      [11.5, [3], "Second idea: one queue **per station**. The pizza chef only ever sees pizzas."],
      [15, [3], "Both chefs take from the front and cook straight away. Nothing is put back, and the oldest order goes first."],
      [18.5, [3], "That's the design to use, and a strong thing to say in the vodcast."]],
    draw(t) {
      if (t < 11.5) {
        const q = { X: 90, Y: 210, n: 4, c: PUR, name: "One shared queue" }; queue(q); arrow(440, 210, 540, 210);
        const H = [740, 210]; thread(t, "Pizza chef", [[0, 640, 210, "run"]], 48); thread(t, "Burger chef", [[0, 890, 380, "run"], [.8, 890, 380, "wait"]], 40);
        ticket(t, "B1", [[0, qx(q, 0), 210], [1.4, ...H], [4, 420, 330], [4.6, 120, 330], [5.4, qx(q, 3), 210]]);
        ticket(t, "P2", [[0, qx(q, 1), 210], [2, qx(q, 0), 210], [7, ...H]]); ticket(t, "P3", [[0, qx(q, 2), 210], [2, qx(q, 1), 210], [7.3, qx(q, 0), 210]]);
        fade(ez(t, 2.4, .3) * (1 - ez(t, 6.4, .3)), () => flag("not mine!", 640, 110, false)); fade(ez(t, 7.6, .3), () => pill("cooking P2", 640, 110, G, "#E9F6ED")); fade(ez(t, 8, .4), () => T("B1 was first, now last", 230, 300, 25, RED)); bar(740, 255, cl((t - 7.7) / 6));
      } else {
        const a = { X: 90, Y: 150, n: 4, c: ORG, name: "Pizza queue" }, b = { X: 90, Y: 350, n: 4, c: "#B3261E", name: "Burger queue" }; queue(a); queue(b); arrow(440, 150, 540, 150); arrow(440, 350, 540, 350);
        thread(t, "Pizza chef", [[0, 640, 150, "ready"], [15, 640, 150, "run"]], 46); thread(t, "Burger chef", [[0, 640, 350, "ready"], [15, 640, 350, "run"]], 46);
        ticket(t, "P2", [[11.6, qx(a, 0), 150], [15, 750, 150]]); ticket(t, "P3", [[11.8, qx(a, 1), 150], [15.4, qx(a, 0), 150]]); ticket(t, "B1", [[11.6, qx(b, 0), 350], [15, 750, 350]]); bar(750, 195, cl((t - 15.7) / 7)); bar(750, 395, cl((t - 15.7) / 7));
        fade(ez(t, 15.7, .4), () => { T("cooking", 880, 150, 26, G); T("cooking", 880, 350, 26, G); }); fade(ez(t, 18.5, .4), () => flag("no wrong orders, no putting back", 500, 465, true, 23));
      }
    } };

  A.target = { title: "Checking the 95% target", dur: 18, poster: 9, key: false, code: `long waited = finishedAt - o.arrivedAt();
if (waited <= FIFTEEN_MINUTES) onTime.incrementAndGet();

double pct = 100.0 * onTime.get() / served.get();`,
    steps: [[0, [1], "Every order carries the time it **arrived**. When it's cooked, you know how long it waited."],
      [3, [2], "Each bar is one finished order. Under the 15-minute line, it counts as on time."],
      [9.5, [4], "20 orders, 19 on time: 19 ÷ 20 = **95%**. The target is just met."],
      [13, [4], "One more late order would make it 18 of 20, which is 90%, and the target is missed. Print this number at the end of your run."]],
    draw(t) {
      const w = [6, 9, 5, 11, 13, 8, 10, 14, 12, 18, 13, 9, 7, 10, 12, 8, 6, 11, 14, 9], Y0 = 420, u = 16; line(60, Y0, 740, Y0, INK, 4); let n = 0, ok = 0;
      w.forEach((v, i) => { const s = .8 + i * .42, k = ez(t, s, .5); if (i === 18 && t > 13) v = 14 + 3.5 * ez(t, 13, .7); if (k <= 0) return; n++; const good = v <= 15; if (good) ok++; R(66 + i * 34, Y0 - v * u * k, 26, v * u * k, 5, good ? "#9fdcb1" : "#ffb0a8", good ? G : RED, 2); });
      line(50, Y0 - 15 * u, 745, Y0 - 15 * u, RED, 4, [10, 8]); T("15 minutes", 120, Y0 - 15 * u - 20, 23, RED); T("minutes each order waited", 400, 452, 22, MUT);
      R(775, 80, 205, 330, 16, "#FAFAFE", LINE, 3); T("On time", 877, 115, 24, MUT); T(`${ok} of ${n}`, 877, 165, 38, INK); if (t > 9.5) { const p = Math.round(100 * ok / n), g = p >= 95; T(p + "%", 877, 250, 72, g ? G : RED); flag(g ? "target met" : "missed", 877, 340, g, 23); } else T("target: 95%", 877, 250, 26, MUT);
    } };

  /* ---------- Vodcast and hand-in ---------- */
  A.strong = { title: "Turning a weak answer into a strong one", dur: 24, poster: 13, key: false, code: "",
    steps: [[0, [], "\"I used an AtomicInteger, so it's thread-safe.\" That only says **what** you used. It loses marks."],
      [4, [], "Add **why here**: \"Thousands of booking threads update the success count at the same time.\""],
      [8, [], "Add the **safety** problem: \"With `count++`, two threads can read the same value and one booking is lost.\""],
      [12, [], "Add **liveness**: \"There's no lock, so no thread is ever blocked and it can't deadlock.\""],
      [16, [], "Add what you chose it **instead of**: \"A synchronized method also works, but every thread would queue for one lock.\""],
      [20, [], "Five short sentences in your own words. Do this for every mechanism in both programs."]],
    draw(t) {
      thread(t, "You", [[0, 130, 230, "run"]], 60); const n = 1 + [4, 8, 12, 16].filter((s) => t >= s + .3).length;
      const L = ["What it is", "Why you need it here", "What goes wrong without it", "Why nothing gets stuck", "What you chose it instead of"];
      L.forEach((s, i) => { const on = i < n, k = i ? ez(t, i * 4 + .3, .4) : 1, Y = 40 + i * 70; R(270, Y, 440, 58, 12, on ? "#E9F6ED" : "#FAFAFE", on ? G : LINE, 3); T(on ? "✓" : `${i + 1}`, 305, Y + 30, 28, on ? G : MUT); fade(on ? Math.max(.2, k) : .55, () => T(s, 340, Y + 30, 26, INK, { al: "left" })); });
      const lab = n < 3 ? ["Weak", RED] : n < 5 ? ["Getting there", "#B5820A"] : ["Strong", G]; T(lab[0], 855, 60, 32, lab[1]); R(810, 90, 90, 280, 14, "#F1F1F8", LINE, 3); const h = 272 * n / 5; R(814, 366 - h, 82, h, 10, lab[1]); T(`${n} of 5`, 855, 405, 28, lab[1]);
      T(t < 20 ? "say one sentence for each" : "in your own words, no script", 490, 440, 25, MUT);
    } };

  A.rules = { title: "What loses the 40 vodcast marks", dur: 19, poster: 14, key: false, code: "",
    steps: [[0, [], "The vodcast is worth 40 marks. A few mistakes throw them away, even when your code works."],
      [3, [], "**Your face leaves the screen.** You have to be visible the whole time."],
      [6.5, [], "**Reading a script.** It has to be you talking, so explain the code you're looking at."],
      [10, [], "**Face on, your own words, about 10 minutes.** This is the one that counts."],
      [14.5, [], "And if you hand in no vodcast at all, your **whole coursework** is capped at 40%."]],
    draw(t) {
      const V = [["Face off screen", 3, false], ["Reading a script", 6.5, false], ["Your own words", 10, true]];
      V.forEach(([n, s, ok], i) => { const X = 30 + i * 320, on = t >= s, c = on ? (ok ? G : RED) : LINE; R(X, 60, 300, 250, 16, "#FAFAFE", c, on ? 5 : 3); R(X + 18, 80, 170, 120, 8, "#1e1e2a"); for (let j = 0; j < 4; j++) R(X + 32, 98 + j * 24, [110, 80, 125, 60][j], 10, 5, ["#9ecbff", "#7fdc9b", "#b9b9cc", "#FFB25C"][j]);
        R(X + 200, 80, 84, 84, 8, "#E6E1FB", LINE, 2); if (i) thread(t, "", [[0, X + 242, 124, "run"]], 27); else T("?", X + 242, 124, 44, MUT);
        if (i === 1) { R(X + 205, 178, 74, 62, 5, "#fff", INK, 2); for (let j = 0; j < 4; j++) line(X + 214, 190 + j * 12, X + 270, 190 + j * 12, MUT, 2); }
        T(n, X + 165, 270, 25, INK); fade(ez(t, s + .3, .4), () => T(ok ? "✓" : "✗", X + 32, 265, 42, c)); });
      fade(ez(t, 3.3, .4), () => flag("marks lost", 180, 355, false)); fade(ez(t, 6.8, .4), () => flag("marks lost", 500, 355, false)); fade(ez(t, 10.3, .4), () => flag("counts", 820, 355, true)); fade(ez(t, 14.5, .5), () => pill("no vodcast at all = whole grade capped at 40%", 500, 440, RED, "#FBE3E1", 24));
    } };

  A.order = { title: "The order to do the work in", dur: 22, poster: 11, key: false, code: "",
    steps: [[0, [], "Six stops. Each one uses what you finished at the stop before."],
      [2.5, [], "**1. The counters** (`BookingStats`). Small, and every booking needs them."],
      [5.5, [], "**2. The booking system.** Try 10 patients first, then 10,000, then 250,000. Write the times down."],
      [9, [], "**3. The kitchen.** Orders and queues first, then the chefs. Leave the shift manager until last."],
      [12.5, [], "**4. Practise the talk.** For each mechanism: what, why here, safety, liveness, instead of what."],
      [15.5, [], "**5. Zip and test.** Unzip it into an empty folder and run both programs from there."],
      [18.5, [], "**6. Record the vodcast** and upload both before 13:00 on 6 January 2027."]],
    draw(t) {
      const P = [[190, 130], [500, 130], [810, 130], [810, 350], [500, 350], [190, 350]], S = [2.5, 5.5, 9, 12.5, 15.5, 18.5], N = ["Counters", "Bookings", "Kitchen", "Practise", "Zip and test", "Record"], M = ["10 marks", "20 marks", "30 marks", "", "", "40 marks"];
      for (let i = 0; i < 5; i++) line(...P[i], ...P[i + 1], t >= S[i + 1] ? G : LINE, 7);
      P.forEach(([X, Y], i) => { const on = t >= S[i], cur = on && !(t >= S[i + 1]); R(X - 105, Y + 12, 210, M[i] ? 92 : 62, 14, cur ? "#F1EEFE" : on ? "#E9F6ED" : "#fff", cur ? PUR : on ? G : LINE, 4); T(`${i + 1}. ${N[i]}`, X, Y + 43, 26, INK); if (M[i]) T(M[i], X, Y + 78, 21, cur ? PUR : MUT); });
      const k = [[0, 60, 90, "run"]]; S.forEach((s, i) => k.push([s, P[i][0], P[i][1] - 38, "run"])); k.push([21, P[5][0], P[5][1] - 38, "done"]); thread(t, "", k, 34);
    } };
})();
