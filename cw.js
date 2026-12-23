/* CW tab: the 2026/27 coursework (6SENG006W), explained for reading before you start coding.
   Self-contained: its own data, styles and renderer. app.js calls REHEARSAL_CW.render() when the tab opens.
   Pictures: img/cw/*.webp, made by tools/cwdiagrams.py, cwdiagrams2.py (code only) and cwtiles.py (Gemini art in tools/cw-art + labels in code). English only (no Sinhala yet). */
(function () {
  const DUE = new Date("2027-01-06T13:00:00+05:30");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* tiny markdown: **bold**, `code`, line breaks kept by the caller */
  /* Lesson links: [[label|lessonId:pointIndex]] in text; pointIndex is the index in L.pts (as REHEARSAL_SEARCH.open takes it). */
  const lesson = (id) => (typeof LESSONS !== "undefined" ? LESSONS : []).find((L) => L.id === id);
  const ptName = (ref) => {
    const [id, j] = ref.split(":"), L = lesson(id), p = L && L.pts[+j];
    if (!p) { console.warn("CW: no lesson point", ref); return "Lessons"; }
    return `${L.title} · point ${L.pts.filter((x) => !x.dup).indexOf(p) + 1}`;
  };
  const go = (ref, label, cls) => `<button type="button" class="${cls || "cw-go"}" data-cw-go="${ref}" title="Open in Lessons: ${esc(ptName(ref))}">${label}</button>`;
  const md = (s) => esc(s).replace(/\[\[([^|\]]+)\|([a-z0-9-]+:\d+)\]\]/g, (m, l, ref) => go(ref, l))
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  const fig = (name, title, cap) => `<figure class="cw-fig"><button type="button" class="figbtn" data-img="img/cw/${name}.webp" data-img-title="${esc(title)}" data-img-cap="${esc(cap)}" aria-label="Enlarge picture"><img src="img/cw/${name}.webp" alt="${esc(title)}" loading="lazy"></button><figcaption>${md(cap)}</figcaption></figure>`;
  const list = (xs) => `<ul>${xs.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`;
  /* links = [[token, "lessonId:point"], ...]: the first time each token appears in the code it becomes a link,
     and every link is listed under the block. */
  const code = (s, links = []) => {
    let h = esc(s.trim());
    for (const [tok, ref] of links) { const e = esc(tok), k = h.indexOf(e); if (k >= 0) h = h.slice(0, k) + go(ref, e, "cw-cl") + h.slice(k + e.length); }
    return `<pre class="cw-code">${h}</pre>` + (links.length ? `<div class="cw-refs"><span>In the lessons:</span>${links.map(([tok, ref]) => go(ref, `<code>${esc(tok)}</code> → ${esc(ptName(ref))}`, "cw-ref")).join("")}</div>` : "");
  };
  const table = (head, rows) => `<div class="cw-tw"><table class="cw-t"><thead><tr>${head.map((h) => `<th>${md(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr class="${r.cls || ""}">${r.c.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const card = (h, body, tag) => `<section class="card cw-card">${tag ? `<span class="cw-tag ${tag[1]}">${esc(tag[0])}</span>` : ""}<h2>${h.raw || md(h)}</h2>${body}</section>`;
  /* animation from cw-anim.js; jump = [[id, label, what it does], ...] list that scrolls to each one */
  const anim = (id) => (window.REHEARSAL_CWA ? REHEARSAL_CWA.html(id) : "");
  const jump = (rows) => `<ul class="cwa-list">${rows.map(([id, l, d]) => `<li><button type="button" class="cwa-jump" data-cwa-jump="${id}">${esc(l)}</button><span>${md(d)}</span></li>`).join("")}</ul>`;
  /* 8-second clip from /anim, loaded only when its play button is pressed */
  const clip = (name, title, points) => `<div class="cw-clip"><div class="cw-clip-v"><button type="button" data-cw-clip="${name}" data-t="${esc(title)}" aria-label="Play clip: ${esc(title)}"><img src="img/cw/clip-${name}.webp" alt="" loading="lazy"><span class="cwa-big"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M7 4l14 8-14 8z" fill="currentColor"/></svg></span></button></div><div class="cw-clip-x"><h3>${md(title)}</h3>${list(points)}<p class="note">8-second clip. Tap it to pause.</p></div></div>`;
  const tip = (s, kind) => `<p class="cw-tip ${kind || ""}">${md(s)}</p>`;

  const SECTIONS = [
    { id: "start", label: "Start here", html: () => {
      const days = Math.ceil((DUE - Date.now()) / 864e5);
      const left = days > 1 ? `${days} days left` : days === 1 ? "Due tomorrow" : days === 0 ? "Due today" : "Deadline passed";
      return `<div class="cw-hero"><div><div class="eyebrow">6SENG006W Concurrent Programming · Coursework 2026/27</div>
        <h1>Two concurrent Java programs + a 10-minute vodcast</h1>
        <p>Worth <b>50%</b> of the module (qualifying mark 30%). Due <b>before 13:00 on 6 January 2027</b>, on Blackboard.</p></div>
        <div class="cw-count"><b>${esc(left)}</b><span>6 Jan 2027, 13:00</span></div></div>` +
      fig("cw-marks", "Where the 100 marks are", "Code is 60 marks (two scenarios of 30). The vodcast is 40, and without it your whole grade is capped at 40%.") +
      card("What you hand in", fig("cw-handin", "Three things are marked", "A ZIP with both projects, a vodcast with you on camera, and a viva about your own code.") + list([
        "**One ZIP** named with your surname, e.g. `howells_CW.zip`, holding **both projects** in a runnable state: the marker must not have to change anything to run them.",
        "A full project structure from **NetBeans** or an IDE agreed with the module leader. A Maven project (what's in your `CW` folder) opens in NetBeans and IntelliJ alike.",
        "The **vodcast**, uploaded separately on Blackboard: you on camera the whole time, running and explaining both programs, about 10 minutes, no script.",
        "Then a **viva**: you answer questions about your own code. Not being able to explain it can cut your marks or fail the module."])) +
      card("Late and missed deadlines", fig("cw-late", "What handing in late costs", "Up to 24 hours late costs 10 marks (or a cap at 40 for a mark of 40–49). After that it's zero.") + list([
        "Up to 24 hours (one working day) late: **10 marks off**. A mark in the 40–49 range is capped at 40 instead.",
        "Later than that: **zero**, unless a Mitigating Circumstances claim is accepted.",
        "Ill or in a crisis: send an MC form with evidence to the FST Registry."])) +
      card("How to work through it", fig("cw-order", "The order to work in", "Counters first, then the booking system, the kitchen, the vodcast, and a clean unzip-and-run test.") + `<ol class="cw-steps">
        <li><b>Scenario 1, Task 1:</b> <code>BookingStats</code>. Small, and everything else reports into it.</li>
        <li><b>Scenario 1, Task 2:</b> <code>NewBookingSystem</code>. Run it with 10,000 and then 250,000 patients.</li>
        <li><b>Scenario 2:</b> orders arriving, station queues, chefs, then the shift manager last.</li>
        <li><b>Prepare the vodcast:</b> for each mechanism know what it is, why you chose it, which hazard it prevents, and what you rejected.</li>
        <li><b>Zip and test:</b> unzip on a clean folder, open it fresh, run both. Then record.</li></ol>`);
    } },

    { id: "s1", label: "Scenario 1 · Bookings", html: () =>
      card("The story", fig("cw-s1-story", "Winter flu booking morning", "Everyone books at 8:00 am: long waits, timeouts and jammed phones, while the CPU sat below 15%.") + `<p>Northbridge Regional Health Trust's patient portal books GP and hospital appointments. It started with one hospital and about 8,000 patients; after mergers it serves <b>60,000+ patients across 14 clinics and 3 hospitals</b>, heading for <b>250,000 by 2031</b>.</p>
        <p>Every booking has to call three outside systems: the <b>patient records database</b>, the <b>clinic's scheduling system</b> and an <b>SMS/email confirmation service</b>. Each takes from a few hundred milliseconds to several seconds.</p>
        <p>When winter flu jabs opened at 8:00 am, the old system collapsed: 25–40 minute waits, thousands of timeouts, patients unsure whether they were booked, slots left empty, phone lines jammed, a formal complaint and press coverage. The Board wants it fixed before the spring release.</p>`, ["30 marks", "blue"]) +
      fig("cw-s1-clue", "CPU stayed under 15%", "The big clue: **CPU under 15%** means the threads were waiting on the three services, not computing. That makes the work I/O-bound, so the fix is to overlap the waiting, not to buy faster CPUs.") +
      tip("Why this matters for the design: [[virtual threads help when tasks mostly wait, not when they compute|virtual:5]]. A blocked virtual thread [[unmounts from its carrier|virtual:2]], so waiting costs almost nothing.") +
      card("Every thread and queue in this program", `<p>Pick one to watch it work. The Java line it's on lights up as it runs.</p>` + jump([
        ["main", "Main thread", "submits every booking, waits for them all, prints the summary"],
        ["vt", "Booking threads", "one virtual thread per patient, sharing a few carrier threads"],
        ["groups", "Thread groups compared", "cached pool, fixed pool and virtual threads with the same work"],
        ["poolq", "Fixed pool's task queue", "where tasks wait when every worker is busy (the option you reject)"]]), ["Animated", "pur"]) +
      card("Task 1 · `BookingStats` (10 marks)", `<p>A <b>thread-safe</b> class that every booking thread reports into.</p>` + list([
        "Track successful and failed bookings.",
        "Use appropriate thread-safe data structures.",
        "A method that displays: **total time taken**, **total patients processed**, **successful bookings**, **failed bookings**, **success rate %**."]) +
        code(`
public class BookingStats {
    private final LongAdder success = new LongAdder();   // or AtomicInteger
    private final LongAdder failed  = new LongAdder();
    private final long start = System.nanoTime();

    public void recordSuccess() { success.increment(); }
    public void recordFailure() { failed.increment(); }

    public void printSummary() { /* time, total, ok, failed, ok * 100.0 / total */ }
}`, [["AtomicInteger", "visibility:5"], ["private final", "lockchoice:2"]]) +
        clip("versus-count", "The same 250,000 bookings, counted twice", [
          "Top: with `count++`, two threads both read 41 and both write 42. One booking vanishes.",
          "Bottom: with `incrementAndGet()` they become 42 and then 43, so nothing is lost.",
          "These are real numbers from one run on a 16-core PC. The amount lost changes every time, which is why this bug is easy to miss in testing."]) +
        fig("cw-lost", "How count++ loses a booking", "Threads A and B both read 41 and both write 42, so two bookings only add one.") +
        tip("**Why not a plain `int` with `count++`?** It is [[read-add-write|race:1]]: two threads can read 41, both write 42, and a booking disappears from the totals (a lost update). `volatile` doesn't fix it: [[it makes the value visible|visibility:4]], not the `++` atomic.", "bad"), ["Task 1", "blue"]) +
      card("Task 2 · `NewBookingSystem` (20 marks)", list([
        "Handle **10,000 up to 250,000+** patients booking at the same time.",
        "**Simulate** the delay of the three external services for each booking (e.g. [[`Thread.sleep`|manage:1]] of a random 100 ms – 3 s).",
        "Handle exceptions **per booking**: one failure must not affect the others (a try/catch inside each task; with Futures, [[get() rethrows the task's exception|callable:2]]).",
        "**Wait for all** bookings to finish before the program ends: [[close() on the executor|virtual:4]], [[invokeAll|callable:4]] or a [[CountDownLatch|latch:6]].",
        "Measure and report the **total execution time**.",
        "Print each booking's result (success or failure message)."]) +
        fig("cw-s1-flow", "Scenario 1: one run of NewBookingSystem", "Patients → executor → one task per booking (three simulated calls inside a try/catch) → thread-safe counters → wait for all → summary.") +
        code(`
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {   // Java 21
    for (int i = 1; i <= patients; i++) {
        int id = i;
        ex.submit(() -> {
            try {
                callService("records", id);      // sleeps 100 ms – 3 s, sometimes throws
                callService("scheduling", id);
                callService("confirmation", id);
                stats.recordSuccess();
                System.out.println("Patient " + id + ": booked");
            } catch (Exception e) {
                stats.recordFailure();           // only this booking fails
                System.out.println("Patient " + id + ": FAILED (" + e.getMessage() + ")");
            }
        });
    }
}   // close() waits until every submitted booking has finished
stats.printSummary();`, [["newVirtualThreadPerTaskExecutor", "virtual:4"], ["ex.submit", "pools:2"], ["catch (Exception e)", "manage:3"], ["close()", "virtual:4"]]) +
        anim("main") + anim("vt") +
        fig("cw-isolate", "One booking fails, the rest carry on", "The try/catch sits inside each task, so patient 3's timeout is counted and nobody else is affected.") +
        tip("Make some bookings fail on purpose (e.g. 5% throw a \"service timeout\"), otherwise you can't show that failures are isolated and counted.") +
        fig("cw-print", "System.out is one microphone", "Printing is one thread at a time, so 250,000 lines can take longer than the bookings.") +
        tip("Printing 250,000 lines is slow because every thread queues for `System.out`. Show all lines for the 10,000 run; for 250,000 it's fine to say why you print fewer (e.g. failures only) and still print the full summary."), ["Task 2", "blue"]) +
      card("Choosing the mechanism (say this in the vodcast)", fig("cw-choose", "Four ways to run 250,000 bookings", "A thread each runs out of memory, a pool of 100 takes about 3 hours, and virtual threads take seconds.") + clip("bar-race-bookings", "250,000 bookings, 10 seconds", [
          "Measured in Java 21, each booking waiting on three services.",
          "Virtual threads had finished **171,694** after 10 seconds, and all of them after 14.",
          "The pool of 100 had finished **161**. Only 100 bookings can wait at once.",
          "Run your own program and quote **your** numbers in the vodcast."]) + anim("groups") + anim("poolq") + table(["Option", "What happens with 250,000 slow bookings", "Verdict"], [
        { c: ["[[`new Thread()` per patient|pools:0]]", "250,000 OS threads, each with its own stack (~1 MB): memory runs out or the OS refuses", "✗ doesn't scale"], cls: "no" },
        { c: ["[[`newFixedThreadPool(100)`|pools:3]]", "Safe, but only 100 bookings wait at once. At ~4.5 s each that is 2,500 rounds ≈ 3 hours ([[the waves idea|vtdeep:8]])", "✗ too slow"], cls: "no" },
        { c: ["[[`newCachedThreadPool()`|pools:4]]", "Makes a new platform thread whenever all are busy: same problem as a thread per patient", "✗ unbounded"], cls: "no" },
        { c: ["`CompletableFuture` chain", "Good for composing the 3 calls, but needs an executor that can hold many waiting tasks anyway", "~ pair it with virtual threads"], cls: "" },
        { c: ["[[**Virtual threads** (Java 21)|virtual:1]]", "A sleeping/waiting virtual thread [[unmounts from its carrier|virtual:2]], so 250,000 cost little memory and the few carrier threads stay busy", "✓ fits I/O-bound work"], cls: "yes" }]) +
        fig("cw-counters", "AtomicInteger and LongAdder", "AtomicInteger retries on one shared number. LongAdder spreads the adds over cells and sums them at the end.") +
        table(["Counter", "Safe?", "Why"], [
          { c: ["`int` + `count++`", "✗", "[[read-modify-write race|race:1]]: lost updates"], cls: "no" },
          { c: ["`volatile int`", "✗", "[[visible|visibility:4]], but `++` still isn't atomic"], cls: "no" },
          { c: ["[[`synchronized` method|race:2]]", "✓", "correct, but every thread queues for one lock (and in Java 21 it can [[pin a virtual thread|virtual:6]])"], cls: "" },
          { c: ["[[`AtomicInteger`|visibility:5]]", "✓", "lock-free [[compare-and-swap (CAS)|cqueues:3]]"], cls: "yes" },
          { c: ["`LongAdder`", "✓", "spreads counts over cells, summed at the end: best under heavy contention"], cls: "yes" }]) +
        fig("cw-pin", "Pinned and unpinned virtual threads", "Waiting inside synchronized keeps the carrier stuck. Waiting outside it lets the carrier serve other bookings.") +
        tip("Level 6 extra: in Java 21 a virtual thread that blocks **inside a `synchronized` block** [[stays pinned to its carrier thread|virtual:6]]. Keep the simulated sleeps outside any `synchronized` code (or use `ReentrantLock`)."), ["Justify", "pur"])
    },

    { id: "s2", label: "Scenario 2 · Kitchen", html: () =>
      card("The story", fig("cw-s2-story", "The Late Plate's bad evening", "One order at a time: students wait 40 minutes while chefs with no matching order sit idle.") + `<p>The Late Plate, Northbridge Students' Union's 24/7 kitchen, is failing: 47 students walked out last Tuesday, average waits hit 40 minutes against a target of <b>95% of orders ready within 15 minutes</b>, and the app crashed twice in the evening rush.</p>
        <p>The old system, a student project, handled orders <b>one at a time</b>. Chefs stood idle when no order matched their station while orders for other stations waited. The catering contract is reviewed in three months, and you are the union's developer.</p>`
        + clip("iso-kitchen", "The kitchen you're building", [
          "Three stations, each with its own chef and its own row of order tickets.",
          "At night the three chefs are replaced by three different ones.",
          "The tickets don't move. The orders belong to the queues, not to the chefs."])
        + list(["**Specialised chefs:** Pizza, Burger and Noodle, working at the same time.",
          "**Shifts:** 3 chefs work 12 hours, then the next 3 take the following 12 hours.",
          "**Orders arrive continuously and randomly**, day and night.",
          "**Matching:** a chef only cooks orders for their own station."]) +
        tip("It's the [[producer-consumer problem|waitnotify:0]] with many consumers: one [[bounded buffer|multislot:0]] per station, solved with a [[BlockingQueue|locks:4]]."), ["30 marks", "green"]) +
      fig("cw-s2-kitchen", "Scenario 2: the Late Plate Kitchen as threads", "A producer thread adds random orders to one **BlockingQueue per station**; each chef only takes from its own station's queue; a scheduled shift manager swaps day and night chefs.") +
      card("Every thread and queue in this program", `<p>Pick one to watch it work. The Java line it's on lights up as it runs.</p>` + jump([
        ["producer", "Order producer thread", "makes orders at random times and puts each in its station's queue"],
        ["stationq", "One station queue", "what `put()` and `take()` do when it's empty, filling and full"],
        ["chef", "Chef thread", "the loop each of the three chefs runs until its shift ends"],
        ["manager", "Shift manager thread", "swaps the day and night chefs while the queues stay put"],
        ["threeq", "All three queues together", "three queues, three chefs, one producer, at the same time"]]), ["Animated", "pur"]) +
      card("Continuous order arrivals (10 marks)", list([
        "Orders arrive **randomly**, day and night: a producer thread loops `sleep(random)` → make an order → [[`put`|locks:5]] it in its station's queue.",
        "Arrivals keep coming **while chefs are cooking**: producer and chefs are separate threads joined only by the queues.",
        "Each order names its station (Pizza, Burger, Noodle): an `enum Station` and an `Order` record with id, station and the time it arrived."]) +
        code(`
record Order(int id, Station station, long arrivedAt) {}
enum Station { PIZZA, BURGER, NOODLE }

Map<Station, BlockingQueue<Order>> queues = new EnumMap<>(Station.class);
for (Station s : Station.values()) queues.put(s, new LinkedBlockingQueue<>());`, [["BlockingQueue", "locks:4"], ["LinkedBlockingQueue", "locks:4"]]) +
        anim("producer") + anim("stationq") +
        fig("cw-backpressure", "A bounded queue slows arrivals down", "The queue is full at 5, so put(#6) waits until the pizza chef takes one.") +
        tip("Bounded or not? A capacity (e.g. `new LinkedBlockingQueue<>(50)`) gives [[backpressure|multislot:3]]: in a rush the producer waits instead of piling up orders. See also the [[coffee-shop queue|cqueues:0]]."), ["Part 1", "green"]) +
      card("Automated simulated shift management (10 marks)", list([
        "Day shift: 3 chefs for 12 hours. Night shift: 3 different chefs for 12 hours. **Rotation is automatic**.",
        "**Simulate time** so the demo shows several handovers: e.g. 1 simulated hour = 1 real second.",
        "**Smooth handover, no lost orders:** orders live in the queues, not inside chef threads, so a new shift picks up exactly where the last one stopped."]) +
        fig("cw-s2-shift", "Shift handover without losing orders", "Signal stop → each chef finishes the order in its hands → unstarted orders stay queued → the next shift starts taking from the same queues.") +
        anim("chef") + anim("manager") +
        clip("zack-take", "What happens inside take() on an empty queue", [
          "The chef's thread is **parked**: asleep, using no CPU, while the core runs other threads.",
          "`put()` adds an order and wakes it up.",
          "So waiting is cheap and there's no busy-waiting. The catch: a parked chef can't check whether its shift has ended."]) +
        fig("cw-trap", "take() and poll() at the end of a shift", "With take() a chef can sleep past the end of the shift. With poll(500 ms) it checks the flag every half second.") +
        tip("Trap: a chef blocked in [[`take()`|locks:5]] never sees a [[`volatile boolean onShift = false`|manage:6]]. Either **interrupt** it (and [[don't swallow the interrupt|manage:3]]), or use [[`poll(500, MILLISECONDS)`|locks:5]] in a loop so it checks the flag between waits. Then [[`join()`|manage:4]] the old chefs before starting the new ones, so two shifts never cook at once.", "bad") +
        fig("cw-timer", "scheduleAtFixedRate on a timeline", "The first 12 is the wait before the first swap, the second 12 is the gap between swaps.") +
        tip("A [[`ScheduledExecutorService` with `scheduleAtFixedRate(this::rotate, 12, 12, SECONDS)`|pools:6]] is cleaner than a thread that sleeps in a loop, and it's easy to justify. Another way to stop a chef: put a [[poison pill|multislot:2]] order in its queue."), ["Part 2", "green"]) +
      card("Concurrent processing (10 marks)", list([
        "**Multiple chefs cook simultaneously**: one thread per chef on shift.",
        "**Each chef cooks only its own station**: it only ever reads its own station's queue, so it can never pick up the wrong order.",
        "**Thread-safe queue management** and **no data corruption**: [[`LinkedBlockingQueue` locks internally|cqueues:1]]; shared counters (orders served, served within 15 min) are [[atomic|visibility:5]]."]) +
        anim("threeq") +
        fig("cw-shared", "One shared queue or one per station", "With a queue per station, everything a chef takes is something that chef can cook.") +
        table(["Design for the order queue", "Problem", "Verdict"], [
          { c: ["One shared `ArrayList`", "not thread-safe ([[a race condition|race:0]]): lost or duplicated orders, `ConcurrentModificationException`", "✗ corrupts"], cls: "no" },
          { c: ["One shared queue, chefs pick their own", "a chef takes a wrong-station order, puts it back, takes it again: busy work and [[starvation|liveness:7]]", "✗ the old bug"], cls: "no" },
          { c: ["Own buffer + `synchronized` / `wait` / `notifyAll`", "correct if done perfectly, but easy to miss a signal or [[use `if` instead of `while`|waitnotify:3]]", "~ more risk"], cls: "" },
          { c: ["**`BlockingQueue` per station**", "[[`take()` waits without spinning, `put()` wakes the chef|locks:5]], FIFO keeps it fair", "✓ simple and safe"], cls: "yes" }]) +
        fig("cw-target", "Checking the 95% target", "Example: 19 of 20 orders ready within 15 minutes is exactly 95%.") +
        tip("Show the target too: record when each order arrived and was finished, then print what % were ready within 15 simulated minutes. That speaks directly to the union's 95% goal."), ["Part 3", "green"])
    },

    { id: "vod", label: "Vodcast · 40", html: () =>
      fig("cw-vodcast", "A 10-minute vodcast plan", "Run each program with clear output (10 marks), then explain and justify the concurrency in your own words (30 marks).") +
      card("The rules that cost all 40 marks", fig("cw-vrules", "Three vodcasts, one that counts", "Face on screen the whole time, in your own words. Reading a script or leaving the screen loses the vodcast marks.") + list([
        "Your **face must be on screen the whole time**.",
        "**No reading a script.** Talk through the code you know.",
        "About **10 minutes**.",
        "No vodcast at all → your **whole grade is capped at 40%**.",
        "Surface-level talk (\"here is a thread, it runs concurrently with other threads, booking appointments\") loses vodcast marks **and** can trim your code marks even if it works."]), ["Rules", "red"]) +
      card("What \"technical enough\" sounds like", fig("cw-strong", "A weak answer and a strong answer", "The strong answer covers what, why here, safety, liveness and what you chose it instead of.") + `<p>For every mechanism, cover the five points from the picture: <b>what</b> it is, <b>why</b> here, the <b>safety</b> property it gives, the <b>liveness</b> property it keeps (${go("liveness:1", "deadlock")}, ${go("liveness:6", "livelock")}, ${go("liveness:7", "starvation")}), and what you chose it <b>instead of</b>.</p>` +
        tip("Weak: \"I used an AtomicInteger so it's thread-safe.\"", "bad") +
        tip("Strong: \"Thousands of booking threads update the success count at once. With `count++` two threads can read the same value and one update is lost. `incrementAndGet` does a [[compare-and-swap in a loop|cqueues:3]], so every increment lands without a lock and no thread ever blocks — I picked it over a `synchronized` method because that would make all 250,000 threads queue for [[one monitor|waitnotify:5]].\"", "good"), ["Depth", "pur"]) +
      card("Viva-style questions to practise out loud", fig("cw-viva", "What the viva asks", "Expect why, how and what if. Name the mechanism, show the line, and say what breaks without it.") + `<ol class="cw-steps">` + [
        "Why virtual threads and not a fixed thread pool? Put a rough number on the difference. [[revise|vtdeep:8]]",
        "What exactly goes wrong with `count++` from many threads? Why doesn't `volatile` fix it? [[revise|race:1]]",
        "How does your program know every booking has finished before printing the summary? [[revise|virtual:4]]",
        "What happens to the other bookings when one throws an exception? [[revise|callable:2]]",
        "Why one queue per station instead of one shared queue? [[revise|locks:4]]",
        "What does a chef thread do when its queue is empty? Is that busy-waiting? [[revise|virtual:2]]",
        "Walk through a shift change. Where is an order that was waiting at that moment? [[revise|manage:6]]",
        "Can your kitchen deadlock? Can a station starve? Why not? [[revise|liveness:2]]",
        "Which shared state exists in each program, and what protects each piece? [[revise|visibility:5]]"].map((q) => `<li>${md(q)}</li>`).join("") + `</ol>`, ["Viva", "pur"])
    },

    { id: "check", label: "Checklist", html: () => {
      const items = [
        ["s1", "BookingStats counts successes and failures with atomic/thread-safe types"],
        ["s1", "Summary shows total time, total patients, successes, failures and success rate %"],
        ["s1", "Each booking simulates 3 service calls with random delays"],
        ["s1", "Some bookings fail on purpose, and one failure doesn't affect others"],
        ["s1", "Program waits for all bookings before printing the summary"],
        ["s1", "Ran with 10,000 and with 250,000 patients; times noted for the vodcast"],
        ["s2", "Producer adds random orders continuously while chefs cook"],
        ["s2", "Each order has a station; one queue per station"],
        ["s2", "Three chefs cook at the same time, each only its own station"],
        ["s2", "Shift manager rotates day/night automatically (simulated 12 h)"],
        ["s2", "Handover loses no orders and never has both shifts cooking"],
        ["s2", "Output makes arrivals, cooking and shift changes easy to see"],
        ["sub", "Both projects run as-is after unzipping (no edits needed)"],
        ["sub", "ZIP named surname_CW.zip, without target/ build folders"],
        ["sub", "Vodcast recorded: face visible throughout, no script, about 10 minutes"],
        ["sub", "Vodcast uploaded separately on Blackboard before 13:00, 6 Jan 2027"]];
      const done = new Set(JSON.parse(localStorage.getItem("cw:check") || "[]"));
      const group = (g, h) => `<h3>${h}</h3>` + items.map((x, i) => x[0] !== g ? "" : `<label class="cw-chk"><input type="checkbox" data-cw-chk="${i}"${done.has(i) ? " checked" : ""}><span>${md(x[1])}</span></label>`).join("");
      return card({ raw: `Before you submit <span class="cw-prog" id="cw-prog">${done.size} / ${items.length}</span>` },
        group("s1", "Scenario 1") + group("s2", "Scenario 2") + group("sub", "Submission") + `<p class="note">Ticks are saved on this device only.</p>`);
    } },

    { id: "quiz", label: "Quick quiz", html: () => card("Check you've got the idea", `<div id="cw-quiz">${QUIZ.map((q, i) =>
      `<div class="cw-q" data-q="${i}"><p><b>${i + 1}.</b> ${md(q.q)}</p>${q.o.map((o, j) => `<button type="button" class="cw-opt" data-o="${j}"><b>${"ABCD"[j]}</b> ${md(o)}</button>`).join("")}<p class="cw-why" hidden>${md(q.why)}</p></div>`).join("")}</div>`) }
  ];

  /* Options kept to similar length; the right letter varies. */
  const QUIZ = [
    { q: "The review found CPU usage stayed **below 15%** during the crash. What does that tell you?", a: 1,
      o: ["The servers need faster CPUs to cope with peak load", "Threads were mostly waiting on the external services", "The booking code had an infinite loop somewhere in it", "Too many threads were competing for the processor"],
      why: "Low CPU while requests queue for minutes means the work is I/O-bound: time is spent waiting for records, scheduling and SMS replies. Overlap the waiting. [[Lesson|virtual:5]]" },
    { q: "Why is `volatile int count` with `count++` **not** safe for counting bookings?", a: 2,
      o: ["volatile stops other threads from ever seeing the value", "volatile makes every write far too slow for 250,000 threads", "count++ is read, add, write: two threads can lose an update", "volatile only works inside a synchronized method or block"],
      why: "volatile gives visibility, not atomicity. Use AtomicInteger, LongAdder or a lock. [[Lesson|visibility:5]]" },
    { q: "For 250,000 bookings that each spend seconds waiting, which executor fits best?", a: 3,
      o: ["Executors.newFixedThreadPool(4), one per CPU core", "Executors.newCachedThreadPool(), new threads as needed", "Executors.newSingleThreadExecutor(), to keep it simple", "Executors.newVirtualThreadPerTaskExecutor() in Java 21"],
      why: "Virtual threads unmount while sleeping or waiting, so hundreds of thousands are cheap. A cached pool creates platform threads without limit; a small fixed pool caps how many can wait at once. [[Lesson|vtdeep:8]]" },
    { q: "How does try-with-resources on the executor help in Task 2?", a: 0,
      o: ["close() waits for every submitted booking to finish", "It retries any booking that threw an exception", "It makes the counters in BookingStats thread-safe", "It limits how many bookings may run at one time"],
      why: "ExecutorService.close() (Java 19+) shuts down and waits for all tasks, so the summary prints only after every booking is done. [[Lesson|virtual:4]]" },
    { q: "In the kitchen, why give **each station its own** BlockingQueue?", a: 1,
      o: ["It makes orders cook faster because queues are smaller", "A chef only ever sees orders it is allowed to cook", "BlockingQueue cannot hold orders of different types", "It removes the need for any producer thread at all"],
      why: "With one shared queue, chefs would take and put back wrong-station orders (the old idle-chef bug). Per-station queues make matching automatic, and take() waits without spinning. [[Lesson|locks:5]]" },
    { q: "During a shift change, where must an order that **nobody has started** be?", a: 3,
      o: ["Inside the day chef thread until that thread ends", "In a list the shift manager copies to the night chefs", "Thrown away, because the customer can order again", "Still in its station's queue for the night chef to take"],
      why: "Orders live in the shared queues, not in chef threads, so the next shift simply carries on. Only the order a chef is holding needs finishing first. [[Lesson|manage:6]]" }
  ];

  const CSS = `
  .cw { max-width: 920px; margin: 0 auto }
  .cw-nav { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 16px; position: sticky; top: 0; z-index: 5; padding: 8px 0; background: var(--bg) }
  .cw-nav button { font: inherit; font-size: 14px; padding: 6px 14px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
  .cw-nav button[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff }
  .cw-card { margin: 0 0 16px; position: relative }
  .cw-card h2 { margin-top: 0 }
  .cw-card h3 { font-size: 16px; margin: 18px 0 6px }
  .cw-card p, .cw-card li { line-height: 1.6 }
  .cw-card code, .cw-hero code { font-family: var(--f-mono); font-size: .92em; background: var(--sunk); padding: 1px 5px; border-radius: 5px }
  .cw-tag { display: inline-block; margin: 0 0 4px; font: 700 11.5px/1.7 var(--f-mono); padding: 1px 10px; border-radius: 999px; border: 1px solid currentColor }
  .cw-tag.blue { color: #2F6FD6 } .cw-tag.green { color: #1E8E3E } .cw-tag.pur { color: var(--accent) } .cw-tag.red { color: var(--over) }
  .cw-hero { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px; align-items: center; margin-bottom: 14px }
  .cw-hero h1 { margin: 4px 0 6px; font-size: clamp(22px, 3vw, 30px); line-height: 1.25 }
  .cw-hero p { margin: 0; color: var(--muted) }
  .cw-count { text-align: center; padding: 12px 18px; border-radius: 14px; background: var(--accent-soft); border: 1px solid var(--accent); color: var(--accent) }
  .cw-count b { display: block; font-size: 22px } .cw-count span { font-size: 12.5px; font-family: var(--f-mono) }
  .cw-fig { margin: 0 0 16px }
  .cw-fig .figbtn { display: block; width: 100%; padding: 0; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: #fff; cursor: zoom-in }
  .cw-fig img { display: block; width: 100%; height: auto }
  .cw-fig figcaption { font-size: 14px; color: var(--muted); margin-top: 6px; line-height: 1.5 }
  .cw-clip { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 22px; align-items: center; margin: 14px 0 16px }
  .cw-clip-v { position: relative; aspect-ratio: 1080 / 1640; border-radius: 16px; overflow: hidden; border: 1px solid var(--line); background: #111 }
  .cw-clip-v button { display: block; position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; background: none; cursor: pointer }
  .cw-clip-v img, .cw-clip-v iframe { display: block; width: 100%; height: 100%; border: 0; object-fit: cover }
  .cw-clip-x h3 { margin-top: 0 }
  @media (max-width: 640px) { .cw-clip { grid-template-columns: 1fr } .cw-clip-v { width: min(270px, 100%); margin: 0 auto } }
  .cw-code { background: #1e1e2a; color: #e8e8f0; font: 13.5px/1.55 var(--f-mono); padding: 14px 16px; border-radius: 12px; overflow-x: auto; margin: 12px 0 }
  .cw-tip { padding: 10px 14px; border-radius: 10px; background: var(--accent-soft); border-left: 4px solid var(--accent); margin: 12px 0 0 }
  .cw-tip.bad { background: var(--warn-soft); border-left-color: var(--over) }
  .cw-tip.good { background: var(--good-soft); border-left-color: var(--good) }
  .cw-tw { overflow-x: auto; margin: 12px 0 }
  .cw-t { border-collapse: collapse; width: 100%; font-size: 14.5px }
  .cw-t th, .cw-t td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top }
  .cw-t th { font-size: 13px; color: var(--muted) }
  .cw-t tr.yes td:last-child { color: var(--good); font-weight: 700 } .cw-t tr.no td:last-child { color: var(--over); font-weight: 700 }
  .cw-steps { padding-left: 22px } .cw-steps li { margin: 6px 0 }
  .cw-chk { display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; cursor: pointer }
  .cw-chk input { width: 18px; height: 18px; margin-top: 3px; accent-color: var(--accent); flex: none }
  .cw-chk input:checked + span { color: var(--muted); text-decoration: line-through }
  .cw-prog { font: 700 14px var(--f-mono); color: var(--accent); margin-left: 8px }
  .cw-q { padding: 12px 0; border-bottom: 1px solid var(--line) } .cw-q:last-child { border-bottom: 0 }
  .cw-q > p:first-child { margin-top: 0 }
  .cw-opt { display: block; width: 100%; text-align: left; font: inherit; font-size: 15px; padding: 9px 12px; margin: 6px 0; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
  .cw-opt b { font-family: var(--f-mono); margin-right: 6px; color: var(--accent) }
  .cw-opt.right { background: var(--good-soft); border-color: var(--good) } .cw-opt.wrong { background: var(--warn-soft); border-color: var(--over) }
  .cw-go { font: inherit; color: var(--accent); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px }
  .cw-go::after { content: " ↗"; font-size: .8em; text-decoration: none }
  .cw-go:hover { text-decoration-style: solid }
  .cw-cl { font: inherit; color: #9ecbff; background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px }
  .cw-cl:hover { color: #fff }
  .cw-refs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: -4px 0 12px; font-size: 13px; color: var(--muted) }
  .cw-ref { font: inherit; font-size: 13px; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
  .cw-ref:hover { border-color: var(--accent); color: var(--accent) }
  .cw-ref code { background: none; padding: 0 }
  .cw-back { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 60; font: inherit; font-weight: 700; padding: 10px 18px; border-radius: 999px; border: 0; background: var(--accent); color: #fff; box-shadow: 0 4px 16px rgba(0,0,0,.25); cursor: pointer }
  .cw-why { padding: 8px 12px; border-radius: 10px; background: var(--sunk); font-size: 14.5px; line-height: 1.55 }
  @media (max-width: 640px) { .cw-hero { grid-template-columns: 1fr } }`;

  let cur = localStorage.getItem("cw:sec") || "start";
  function render() {
    const v = document.getElementById("v-cw"); if (!v) return;
    if (!document.getElementById("cw-css")) { const s = document.createElement("style"); s.id = "cw-css"; s.textContent = CSS; document.head.appendChild(s); }
    const sec = SECTIONS.find((s) => s.id === cur) || SECTIONS[0];
    v.innerHTML = `<div class="cw"><nav class="cw-nav" aria-label="Coursework sections">${SECTIONS.map((s) => `<button type="button" data-cw-sec="${s.id}" aria-pressed="${s === sec}">${esc(s.label)}</button>`).join("")}</nav><div id="cw-body">${sec.html()}</div></div>`;
    if (window.REHEARSAL_CWA) REHEARSAL_CWA.mount(v);
  }
  let back = null;
  function backBtn(y) {
    if (!back) { back = document.createElement("button"); back.type = "button"; back.className = "cw-back"; back.textContent = "← Back to CW"; document.body.appendChild(back);
      back.onclick = () => { const n = +back.dataset.n; back.hidden = true; document.getElementById("m-cw").click();
        setTimeout(() => { const el = document.querySelectorAll("#cw-body [data-cw-go]")[n]; if (el) { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); } }, 60); }; }
    back.dataset.n = y; back.hidden = false;
  }
  document.addEventListener("click", (e) => {
    const cb = e.target.closest("[data-cw-clip]");
    if (cb) { const f = document.createElement("iframe"); f.src = `anim/${cb.dataset.cwClip}.html?embed`; f.title = "Clip: " + cb.dataset.t; cb.replaceWith(f); return; }
    const g = e.target.closest("[data-cw-go]");
    if (g && window.REHEARSAL_SEARCH) {
      e.preventDefault(); const [id, j] = g.dataset.cwGo.split(":"), y = [...document.querySelectorAll("#cw-body [data-cw-go]")].indexOf(g);
      const k = REHEARSAL_SEARCH.open(id, +j);
      setTimeout(() => { const el = document.querySelector('#s-steps .step[data-i="' + k + '"]'); if (el) { el.classList.remove("found"); void el.offsetWidth; el.classList.add("found"); el.scrollIntoView({ block: "center" }); } else scrollTo({ top: 0 }); }, 50);
      backBtn(y); return;
    }
    if (back && e.target.closest('.modes button') ) back.hidden = true;
    const b = e.target.closest("[data-cw-sec]");
    if (b) { cur = b.dataset.cwSec; localStorage.setItem("cw:sec", cur); render(); document.getElementById("v-cw").scrollIntoView({ block: "start" }); return; }
    const o = e.target.closest(".cw-opt");
    if (o) {
      const box = o.closest(".cw-q"), q = QUIZ[+box.dataset.q], j = +o.dataset.o;
      o.classList.add(j === q.a ? "right" : "wrong");
      if (j === q.a) { box.querySelector(".cw-why").hidden = false; box.querySelectorAll(".cw-opt").forEach((x) => x.disabled = true); }
    }
  });
  document.addEventListener("change", (e) => {
    const c = e.target.closest("[data-cw-chk]"); if (!c) return;
    const done = new Set(JSON.parse(localStorage.getItem("cw:check") || "[]")), i = +c.dataset.cwChk;
    c.checked ? done.add(i) : done.delete(i);
    localStorage.setItem("cw:check", JSON.stringify([...done]));
    const p = document.getElementById("cw-prog"); if (p) p.textContent = `${done.size} / ${document.querySelectorAll("[data-cw-chk]").length}`;
  });
  window.REHEARSAL_CW = { render };
})();
