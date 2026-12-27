/* CW tab: the 2026/27 coursework (6SENG006W), explained for reading before you start coding.
   Self-contained: its own data, styles and renderer. app.js calls REHEARSAL_CW.render() when the tab opens.
   Layout: every idea is a clip (cw-anim.js, cw-anim2.js, /anim), one plain sentence, what it means for the coursework, then the long text folded.
   Lesson links open in a popup here (REHEARSAL_POINT in app.js). Pictures: img/cw/*.webp, made by tools/cwdiagrams.py, cwdiagrams2.py (code only) and cwtiles.py (Gemini art in tools/cw-art + labels in code). Sinhala: cw-i18n.js + data-si-cw.js; after changing English text here, follow the steps at the top of i18n-work/cw/build.js. */
(function () {
  const { cx, dom } = REHEARSAL_CWI;
  const DUE = new Date("2027-01-06T13:00:00+05:30");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* tiny markdown: **bold**, `code`, line breaks kept by the caller */
  /* Lesson links: [[label|lessonId:pointIndex]] in text; pointIndex is the index in L.pts (as REHEARSAL_SEARCH.open takes it). */
  const lesson = (id) => (typeof LESSONS !== "undefined" ? LESSONS : []).find((L) => L.id === id);
  const ptName = (ref) => {
    const [id, j] = ref.split(":"), L = lesson(id), p = L && L.pts[+j];
    if (!p) { console.warn("CW: no lesson point", ref); return "Lessons"; }
    return `${L.title} · ${cx("point {0}", L.pts.filter((x) => !x.dup).indexOf(p) + 1)}`;
  };
  const go = (ref, label, cls) => `<button type="button" class="${cls || "cw-go"}" data-cw-go="${ref}" title="${cx("Read here: ")}${esc(ptName(ref))}">${label}</button>`;
  const md = (s) => esc(s).replace(/\[\[([^|\]]+)\|([a-z0-9-]+:\d+)\]\]/g, (m, l, ref) => go(ref, l))
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  const fig = (name, title, cap) => `<figure class="cw-fig"><button type="button" class="figbtn" data-img="img/cw/${name}.webp" data-img-title="${esc(title)}" data-img-cap="${esc(cap)}" aria-label="Enlarge picture"><img src="img/cw/${name}.webp" alt="${esc(title)}" loading="lazy"></button><figcaption>${md(cap)}</figcaption></figure>`;
  const list = (xs) => `<ul>${xs.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`;
  /* links = [[token, "lessonId:point"], ...]: the first time each token appears in the code it becomes a link,
     and every link is listed under the block. */
  const code = (s, links = [], at = []) => {   /* at[i] = "clip:line" or "clip@seconds": where a click on line i + 1 opens the clip */
    let h = esc(s.trim());
    for (const [tok, ref] of links) { const e = esc(tok), k = h.indexOf(e); if (k >= 0) h = h.slice(0, k) + go(ref, e, "cw-cl") + h.slice(k + e.length); }
    if (at.length && window.REHEARSAL_CWA) h = h.split("\n").map((l, i) => at[i] ? `<span data-cw-at="${at[i]}" tabindex="0"${l.includes("<button") ? "" : ' role="button"'} title="${cx("Watch this line: ")}${esc(REHEARSAL_CWA.title(at[i].split(/[:@]/)[0]))}">${l}</span>` : `<span>${l || " "}</span>`).join("");
    return (at.length ? `<p class="note">Click a line to watch it happen.</p>` : "") + `<div class="cw-cbox">${window.REHEARSAL_CWA ? REHEARSAL_CWA.copyBar : ""}<pre class="cw-code${at.length ? " cw-lines" : ""}">${h}</pre></div>` + (links.length ? `<div class="cw-refs"><span>In the lessons:</span>${links.map(([tok, ref]) => go(ref, `<code>${esc(tok)}</code> → ${esc(ptName(ref))}`, "cw-ref")).join("")}</div>` : "");
  };
  const table = (head, rows) => `<div class="cw-tw"><table class="cw-t"><thead><tr>${head.map((h) => `<th>${md(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr class="${r.cls || ""}">${r.c.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  /* tag = [label, colour, key in cw-spec.js]: the key adds the specification's own words and a button that opens it, highlighted */
  const SP = () => window.REHEARSAL_SPEC || { Q: {}, pages: [] };
  const spec = (k) => { const q = SP().Q[k]; if (!q) { console.warn("CW: no spec quote", k); return ""; }
    return `<div class="cw-spec"><div class="cw-sh">The specification says</div>${q.q.map((x, i) => `<blockquote class="cw-sq h${i}">${esc(x.t)}</blockquote>`).join("")}<p class="cw-sm"><b>Meaning:</b> ${esc(q.m)}</p><button type="button" class="cw-sb" data-cw-spec="${k}">Show in the specification</button></div>`; };
  const head = (h, tag) => (tag ? `<span class="cw-tag ${tag[1]}">${esc(tag[0])}</span>${tag[2] ? spec(tag[2]) : ""}` : "") + `<h2>${h.raw || md(h)}</h2>`;
  const card = (h, body, tag) => `<section class="card cw-card">${head(h, tag)}${body}</section>`;
  /* media on the left and text on the right from 768 px; on phones: heading, media, the rest */
  const two = (h, above, media, below, tag) => `<section class="card cw-card cw-two"><div class="cw-a">${head(h, tag)}${above}</div><div class="cw-m">${media}</div><div class="cw-b">${below}</div></section>`;
  /* animation from cw-anim.js / cw-anim2.js */
  const anim = (id) => (window.REHEARSAL_CWA ? REHEARSAL_CWA.html(id) : "");
  /* 8-second clip from /anim, loaded when it scrolls into view (or its play button is pressed) */
  const clip = (name, title, points) => ({ v: `<div class="cw-clip-v"><button type="button" data-cw-clip="${name}" data-t="${esc(title)}" aria-label="${esc(cx("Play clip: ") + cx(title))}"><img src="img/cw/clip-${name}.webp" alt="" loading="lazy"><span class="cwa-big"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M7 4l14 8-14 8z" fill="currentColor"/></svg></span></button></div>`, x: `<div class="cw-clip-x"><h3>${md(title)}</h3>${list(points)}<p class="note">Tap the clip to pause it.</p></div>` });
  /* The usual card: clip first, one plain sentence, what it means for your code, then the long text folded away */
  const ex = (h, media, say, yours, folds, tag) => two(h, `<p class="cw-say">${md(say)}</p>`, media.v || media, (media.x || "").replace(`<h3>${md(h)}</h3>`, "") + (yours ? `<p class="cw-yours"><b>In your coursework:</b> ${md(yours)}</p>` : "") + (folds || ""), tag);
  const more = (label, html) => `<details class="cw-more"><summary>${esc(label)}</summary><div>${html}</div></details>`;
  const chips = (ids) => window.REHEARSAL_CWA ? `<p class="cw-chl">Jump to a clip:</p><div class="cw-chips">${ids.map((id) => `<button type="button" data-cwa-jump="${id}">${esc(REHEARSAL_CWA.title(id))}</button>`).join("")}</div>` : "";
  const watchBtn = (id) => window.REHEARSAL_CWA ? `<button type="button" class="cw-watch" data-cw-watch="${id}">Watch</button>` : "";
  const tip = (s, kind) => `<p class="cw-tip ${kind || ""}">${md(s)}</p>`;

  const SECTIONS = [
    { id: "start", label: "Start here", html: () => {
      const days = Math.ceil((DUE - Date.now()) / 864e5);
      const left = days > 1 ? cx("{0} days left", days) : days === 1 ? cx("Due tomorrow") : days === 0 ? cx("Due today") : cx("Deadline passed");
      return `<div class="cw-hero"><div><div class="eyebrow">6SENG006W Concurrent Programming · Coursework 2026/27</div>
        <h1>Two concurrent Java programs + a 10-minute vodcast</h1>
        <p>Worth <b>50%</b> of the module (qualifying mark 30%). Due <b>before 13:00 on 6 January 2027</b>, on Blackboard.</p></div>
        <div class="cw-count"><b>${esc(left)}</b><span>6 Jan 2027, 13:00</span></div></div>` +
      fig("cw-marks", "Where the 100 marks are", "Code is 60 marks (two scenarios of 30). The vodcast is 40, and without it your whole grade is capped at 40%.") +
      two("What you hand in", "", fig("cw-handin", "Three things are marked", "A ZIP with both projects, a vodcast with you on camera, and a viva about your own code."), list([
        "**One ZIP** named with your surname, e.g. `howells_CW.zip`, holding **both projects** in a runnable state: the marker must not have to change anything to run them.",
        "A full project structure from **NetBeans** or an IDE agreed with the module leader. A Maven project (what's in your `CW` folder) opens in NetBeans and IntelliJ alike.",
        "The **vodcast**, uploaded separately on Blackboard: you on camera the whole time, running and explaining both programs, about 10 minutes, no script.",
        "Then a **viva**: you answer questions about your own code. Not being able to explain it can cut your marks or fail the module."]), ["Hand in", "pur", "handin"]) +
      two("Late and missed deadlines", "", fig("cw-late", "What handing in late costs", "Up to 24 hours late costs 10 marks (or a cap at 40 for a mark of 40–49). After that it's zero."), list([
        "Up to 24 hours (one working day) late: **10 marks off**. A mark in the 40–49 range is capped at 40 instead.",
        "Later than that: **zero**, unless a Mitigating Circumstances claim is accepted.",
        "Ill or in a crisis: send an MC form with evidence to the FST Registry."]), ["Deadline", "red", "late"]) +
      two("How to work through it", "", anim("order"), more("More detail", fig("cw-order", "The order to work in", "Counters first, then the booking system, the kitchen, the vodcast, and a clean unzip-and-run test.") + `<ol class="cw-steps">
        <li><b>Scenario 1, Task 1:</b> <code>BookingStats</code>. Small, and everything else reports into it.</li>
        <li><b>Scenario 1, Task 2:</b> <code>NewBookingSystem</code>. Run it with 10,000 and then 250,000 patients.</li>
        <li><b>Scenario 2:</b> orders arriving, station queues, chefs, then the shift manager last.</li>
        <li><b>Prepare the vodcast:</b> for each mechanism know what it is, why you chose it, which hazard it prevents, and what you rejected.</li>
        <li><b>Zip and test:</b> unzip on a clean folder, open it fresh, run both. Then record.</li></ol>`));
    } },

    { id: "basics", label: "Basics first", html: () =>
      card("Start with these five", `<p>Every other clip uses these five ideas. Watch them in order. They play by themselves as you scroll, and each one waits until you've had time to read it.</p>` + chips(["thread", "race", "atomic", "lock", "exec"]), ["5 clips", "pur"]) +
      ex("1. Thread", anim("thread"), "A thread is one worker. More threads means more jobs on the go at the same time.", "Every patient's booking gets its own thread, and so does every chef.") +
      ex("2. Race condition", anim("race"), "When two threads change the same value at the same time, one change can vanish.", "It's why your success and failure counters can't be a plain `int`.", more("More detail", list(["`count++` looks like one step but it's [[three: read, add, write|race:1]].", "It doesn't go wrong every time. That's what makes it hard to spot: the program can look fine in ten test runs.", "Only **shared** data that somebody **changes** can race. A variable inside one method is safe."]))) +
      ex("3. Atomic", anim("atomic"), "Atomic means the whole change happens in one go, so nobody can get in between.", "Use [[`AtomicInteger`|visibility:5]] or `LongAdder` for every counter in both programs.") +
      ex("4. Lock", anim("lock"), "A lock lets one thread in at a time. The others wait outside.", "Good for bigger changes. For a simple counter, atomic is easier and nobody has to wait.", more("More detail", list(["In Java, [[`synchronized`|race:2]] takes the lock and gives it back for you, even if an exception is thrown.", "All the threads must use the **same** lock object, or it protects nothing.", "Keep it short: while one thread is inside, everyone else is waiting."]))) +
      ex("5. Executor", anim("exec"), "You hand over the jobs. The executor decides which thread runs each one.", "Scenario 1 uses an executor that gives every booking its own virtual thread.", more("More detail", list(["`submit()` [[returns straight away|pools:2]]. It doesn't wait for the job.", "With `try (...)`, [[the closing brace waits|virtual:4]] for every job to finish.", "A **fixed pool** has a set number of threads that get reused. A **virtual-thread executor** makes a cheap new one for each job."])))
    },

    { id: "s1", label: "Scenario 1 · Bookings", html: () =>
      card("Scenario 1 in one line", `<p><b>250,000 patients book at the same time, and each booking mostly waits.</b> Let them all wait together, count them safely, and print a summary.</p>` + chips(["cpu", "volatile", "counters", "main", "booking", "isolate", "vt", "groups", "poolq", "pin", "print"]), ["30 marks", "blue", "s1"]) +
      ex("Why the old portal collapsed", anim("cpu"), "Everyone was waiting, and the CPU had almost nothing to do.", "Don't try to make one booking faster. Let far more of them wait at the same time.",
        more("The full story", fig("cw-s1-story", "Winter flu booking morning", "Everyone books at 8:00 am: long waits, timeouts and jammed phones, while the CPU sat below 15%.") + `<p>Northbridge Regional Health Trust's patient portal books GP and hospital appointments. It started with one hospital and about 8,000 patients; after mergers it serves <b>60,000+ patients across 14 clinics and 3 hospitals</b>, heading for <b>250,000 by 2031</b>.</p>
        <p>Every booking has to call three outside systems: the <b>patient records database</b>, the <b>clinic's scheduling system</b> and an <b>SMS/email confirmation service</b>. Each takes from a few hundred milliseconds to several seconds.</p>
        <p>When winter flu jabs opened at 8:00 am, the old system collapsed: 25–40 minute waits, thousands of timeouts, patients unsure whether they were booked, slots left empty, phone lines jammed, a formal complaint and press coverage. The Board wants it fixed before the spring release.</p>`) + more("The clue in the numbers", fig("cw-s1-clue", "CPU stayed under 15%", "The big clue: **CPU under 15%** means the threads were waiting on the three services, not computing. That makes the work I/O-bound, so the fix is to overlap the waiting, not to buy faster CPUs.") + tip("Why this matters for the design: [[virtual threads help when tasks mostly wait, not when they compute|virtual:5]]. A blocked virtual thread [[unmounts from its carrier|virtual:2]], so waiting costs almost nothing.")), ["The problem", "blue", "problem1"]) +
      ex("Count bookings without losing any", clip("versus-count", "The same 250,000 bookings, counted twice", [
          "Top: with `count++`, two threads both read 41 and both write 42. One booking vanishes.",
          "Bottom: with `incrementAndGet()` they become 42 and then 43, so nothing is lost.",
          "These are real numbers from one run on a 16-core PC. The amount lost changes every time, which is why this bug is easy to miss in testing."]), "Same bookings, same threads. Only the safe counter gets the right total.", "This is `BookingStats`. Use `AtomicInteger` or `LongAdder`, never a plain `int`.",
        more("What Task 1 asks for", `<p>A <b>thread-safe</b> class that every booking thread reports into.</p>` + list([
        "Track successful and failed bookings.",
        "Use appropriate thread-safe data structures.",
        "A method that displays: **total time taken**, **total patients processed**, **successful bookings**, **failed bookings**, **success rate %**."])) + more("The code", code(`
public class BookingStats {
    private final LongAdder success = new LongAdder();   // or AtomicInteger
    private final LongAdder failed  = new LongAdder();
    private final long start = System.nanoTime();

    public void recordSuccess() { success.increment(); }
    public void recordFailure() { failed.increment(); }

    public void printSummary() { /* time, total, ok, failed, ok * 100.0 / total */ }
}`, [["AtomicInteger", "visibility:5"], ["private final", "lockchoice:2"]], ["counters@0", "counters:2", "counters:2", "main:5", "", "booking:4", "isolate:5", "", "main:5", "counters@16.5"])) + more("How a booking gets lost", fig("cw-lost", "How count++ loses a booking", "Threads A and B both read 41 and both write 42, so two bookings only add one.") +
        tip("**Why not a plain `int` with `count++`?** It is [[read-add-write|race:1]]: two threads can read 41, both write 42, and a booking disappears from the totals (a lost update). `volatile` doesn't fix it: [[it makes the value visible|visibility:4]], not the `++` atomic.", "bad")), ["Task 1 · 10 marks", "blue", "t1"]) +
      ex("Why `volatile` isn't enough", anim("volatile"), "`volatile` lets everyone see the latest number. It doesn't stop two threads changing it at once.", "A favourite viva question. Say: \"volatile gives visibility, not atomicity.\"", "", ["Task 1", "blue", "volatile"]) +
      ex("Which safe counter?", anim("counters"), "`AtomicInteger` is one number that threads retry on. `LongAdder` spreads the adds out and sums them at the end.", "Pick either one and say why. Both are correct.", more("Compare all five counters", fig("cw-counters", "AtomicInteger and LongAdder", "AtomicInteger retries on one shared number. LongAdder spreads the adds over cells and sums them at the end.") +
        table(["Counter", "Safe?", "Why"], [
          { c: ["`int` + `count++`", "✗", "[[read-modify-write race|race:1]]: lost updates"], cls: "no" },
          { c: ["`volatile int`", "✗", "[[visible|visibility:4]], but `++` still isn't atomic"], cls: "no" },
          { c: ["[[`synchronized` method|race:2]]", "✓", "correct, but every thread queues for one lock (and in Java 21 it can [[pin a virtual thread|virtual:6]])"], cls: "" },
          { c: ["[[`AtomicInteger`|visibility:5]]", "✓", "lock-free [[compare-and-swap (CAS)|cqueues:3]]"], cls: "yes" },
          { c: ["`LongAdder`", "✓", "spreads counts over cells, summed at the end: best under heavy contention"], cls: "yes" }])), ["Task 1", "blue", "counters"]) +
      ex("The whole program, seen from main", anim("main"), "main hands out every booking, waits for all of them, then prints the summary.", "The `try (...)` block does the waiting for you, so your totals are always complete.",
        more("What Task 2 asks for", list([
        "Handle **10,000 up to 250,000+** patients booking at the same time.",
        "**Simulate** the delay of the three external services for each booking (e.g. [[`Thread.sleep`|manage:1]] of a random 100 ms – 3 s).",
        "Handle exceptions **per booking**: one failure must not affect the others (a try/catch inside each task; with Futures, [[get() rethrows the task's exception|callable:2]]).",
        "**Wait for all** bookings to finish before the program ends: [[close() on the executor|virtual:4]], [[invokeAll|callable:4]] or a [[CountDownLatch|latch:6]].",
        "Measure and report the **total execution time**.",
        "Print each booking's result (success or failure message)."])) + more("The code", code(`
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
stats.printSummary();`, [["newVirtualThreadPerTaskExecutor", "virtual:4"], ["ex.submit", "pools:2"], ["catch (Exception e)", "manage:3"], ["close()", "virtual:4"]],
        ["main:1", "main:2", "main:2", "main:3", "isolate:1", "booking:1", "booking:2", "booking:3", "booking:4", "print:1", "isolate:4", "isolate:5", "print:3", "isolate:3", "main@11", "main@7.4", "main:4", "main:5"])) + more("The same thing as a picture", fig("cw-s1-flow", "Scenario 1: one run of NewBookingSystem", "Patients → executor → one task per booking (three simulated calls inside a try/catch) → thread-safe counters → wait for all → summary.")), ["Task 2 · 20 marks", "blue", "main"]) +
      ex("One booking, start to finish", anim("booking"), "A booking asks three systems one after another, and sleeps while it waits for each.", "Each call is just [[`Thread.sleep`|manage:1]] with a random time between 100 ms and 3 s.", "", ["Task 2", "blue", "booking"]) +
      ex("When one booking fails", anim("isolate"), "The failure stays inside its own booking. The others never notice.", "Put the try/catch **inside** each task, and count the failure there.", more("More detail", fig("cw-isolate", "One booking fails, the rest carry on", "The try/catch sits inside each task, so patient 3's timeout is counted and nobody else is affected.") +
        tip("Make some bookings fail on purpose (e.g. 5% throw a \"service timeout\"), otherwise you can't show that failures are isolated and counted.")), ["Task 2", "blue", "isolate"]) +
      ex("How virtual threads share a few real ones", anim("vt"), "A virtual thread gets off its carrier whenever it waits, so a few carriers can serve thousands.", "That's why 250,000 threads fit in memory.", "", ["Task 2", "blue", "vt"]) +
      ex("Virtual threads against thread pools", clip("bar-race-bookings", "250,000 bookings, 10 seconds", [
          "Measured in Java 21, each booking waiting on three services.",
          "Virtual threads had finished **171,694** bookings after 10 seconds, and all 250,000 after 14.",
          "The pool of 100 threads had finished only **161** bookings. Each thread handles one booking at a time, so only 100 can be in progress.",
          "Run your own program and quote **your** numbers in the vodcast."]), "With virtual threads, all 250,000 bookings finish in seconds. A fixed pool of 100 threads would need about 3 hours.", "Say this comparison in your vodcast, with your own numbers.", more("Every option compared", fig("cw-choose", "Four ways to run 250,000 bookings", "An OS thread for each booking runs out of memory, a pool of 100 threads takes about 3 hours, and virtual threads take seconds.") + table(["Option", "What happens with 250,000 slow bookings", "Verdict"], [
        { c: ["[[`new Thread()` per patient|pools:0]]", "250,000 OS threads, each with its own stack (~1 MB): memory runs out or the OS refuses", "✗ doesn't scale"], cls: "no" },
        { c: ["[[`newFixedThreadPool(100)`|pools:3]]", "Safe, but only 100 bookings wait at once. At ~4.5 s each that is 2,500 rounds ≈ 3 hours ([[the waves idea|vtdeep:8]])", "✗ too slow"], cls: "no" },
        { c: ["[[`newCachedThreadPool()`|pools:4]]", "Makes a new platform thread whenever all are busy: same problem as a thread per patient", "✗ unbounded"], cls: "no" },
        { c: ["`CompletableFuture` chain", "Good for composing the 3 calls, but needs an executor that can hold many waiting tasks anyway", "~ pair it with virtual threads"], cls: "" },
        { c: ["[[**Virtual threads** (Java 21)|virtual:1]]", "A sleeping/waiting virtual thread [[unmounts from its carrier|virtual:2]], so 250,000 cost little memory and the few carrier threads stay busy", "✓ fits I/O-bound work"], cls: "yes" }])), ["Justify it", "pur", "pools"]) +
      ex("Three thread groups with the same work", anim("groups"), "A cached pool uses too much memory, a fixed pool is too slow, and virtual threads are neither.", "This is your answer to \"what did you choose it instead of?\"", "", ["Justify it", "pur", "groups"]) +
      ex("What a fixed pool does with extra tasks", anim("poolq"), "When every worker is busy, tasks wait in a queue.", "You're rejecting this option, so know exactly where the bookings would get stuck.", "", ["Justify it", "pur", "poolq"]) +
      ex("The virtual-thread trap: pinning", anim("pin"), "A virtual thread that sleeps inside `synchronized` keeps its carrier busy the whole time.", "Never call a slow service while holding a `synchronized` lock.", more("More detail", fig("cw-pin", "Pinned and unpinned virtual threads", "Waiting inside synchronized keeps the carrier stuck. Waiting outside it lets the carrier serve other bookings.") +
        tip("Level 6 extra: in Java 21 a virtual thread that blocks **inside a `synchronized` block** [[stays pinned to its carrier thread|virtual:6]]. Keep the simulated sleeps outside any `synchronized` code (or use `ReentrantLock`).")), ["Level 6 extra", "pur", "pin"]) +
      ex("Why printing slows you down", anim("print"), "Only one thread can print at a time, so 250,000 lines make a very long queue.", "Print every line for 10,000 patients. For 250,000, print the failures and the summary.", more("More detail", fig("cw-print", "System.out is one microphone", "Printing is one thread at a time, so 250,000 lines can take longer than the bookings.") +
        tip("Printing 250,000 lines is slow because every thread queues for `System.out`. Show all lines for the 10,000 run; for 250,000 it's fine to say why you print fewer (e.g. failures only) and still print the full summary.")), ["Task 2", "blue", "print"])
    },

    { id: "s2", label: "Scenario 2 · Kitchen", html: () =>
      card("Scenario 2 in one line", `<p><b>Orders keep arriving, three chefs cook at once, and the shifts swap without losing an order.</b> The trick is one queue per station.</p>` + chips(["oldnew", "producer", "stationq", "timer", "chef", "manager", "takepoll", "stopping", "threeq", "shared", "target"]), ["30 marks", "green", "s2"]) +
      ex("What was wrong with the old kitchen", anim("oldnew"), "Cooking one order at a time makes everyone wait for everyone else.", "Give each station its own chef thread and its own queue.", more("The full story", fig("cw-s2-story", "The Late Plate's bad evening", "One order at a time: students wait 40 minutes while chefs with no matching order sit idle.") + `<p>The Late Plate, Northbridge Students' Union's 24/7 kitchen, is failing: 47 students walked out last Tuesday, average waits hit 40 minutes against a target of <b>95% of orders ready within 15 minutes</b>, and the app crashed twice in the evening rush.</p>
        <p>The old system, a student project, handled orders <b>one at a time</b>. Chefs stood idle when no order matched their station while orders for other stations waited. The catering contract is reviewed in three months, and you are the union's developer.</p>`), ["The problem", "green", "problem2"]) +
      ex("The kitchen you're building", clip("iso-kitchen", "The kitchen you're building", [
          "Three stations, each with its own chef and its own row of order tickets.",
          "At night the three chefs are replaced by three different ones.",
          "The tickets don't move. The orders belong to the queues, not to the chefs."]), "Three stations, three chefs, three rows of tickets. At night the chefs change and the tickets stay.", "Orders live in the queues, never inside a chef.", more("What the kitchen needs", list(["**Specialised chefs:** Pizza, Burger and Noodle, working at the same time.",
          "**Shifts:** 3 chefs work 12 hours, then the next 3 take the following 12 hours.",
          "**Orders arrive continuously and randomly**, day and night.",
          "**Matching:** a chef only cooks orders for their own station."]) + tip("It's the [[producer-consumer problem|waitnotify:0]] with many consumers: one [[bounded buffer|multislot:0]] per station, solved with a [[BlockingQueue|locks:4]].")) + more("The whole design as a picture", fig("cw-s2-kitchen", "Scenario 2: the Late Plate Kitchen as threads", "A producer thread adds random orders to one **BlockingQueue per station**; each chef only takes from its own station's queue; a scheduled shift manager swaps day and night chefs.")), ["The design", "green", "design"]) +
      ex("Orders arriving at random", anim("producer"), "One thread makes orders at random times and drops each into the right queue.", "It never talks to a chef. The queue is the only link between them.", more("What this part asks for", list([
        "Orders arrive **randomly**, day and night: a producer thread loops `sleep(random)` → make an order → [[`put`|locks:5]] it in its station's queue.",
        "Arrivals keep coming **while chefs are cooking**: producer and chefs are separate threads joined only by the queues.",
        "Each order names its station (Pizza, Burger, Noodle): an `enum Station` and an `Order` record with id, station and the time it arrived."])) + more("The code", code(`
record Order(int id, Station station, long arrivedAt) {}
enum Station { PIZZA, BURGER, NOODLE }

Map<Station, BlockingQueue<Order>> queues = new EnumMap<>(Station.class);
for (Station s : Station.values()) queues.put(s, new LinkedBlockingQueue<>());`, [["BlockingQueue", "locks:4"], ["LinkedBlockingQueue", "locks:4"]], ["producer:4", "threeq:1", "", "threeq:1", "threeq@2.5"])), ["Part 1 · 10 marks", "green", "producer"]) +
      ex("One queue: empty, full and in between", anim("stationq"), "An empty queue makes the chef wait. A full one makes the producer wait.", "`BlockingQueue` does both kinds of waiting for you. You write no locks.", more("Should the queue have a limit?", fig("cw-backpressure", "A bounded queue slows arrivals down", "The queue is full at 5, so put(#6) waits until the pizza chef takes one.") +
        tip("Bounded or not? A capacity (e.g. `new LinkedBlockingQueue<>(50)`) gives [[backpressure|multislot:3]]: in a rush the producer waits instead of piling up orders. See also the [[coffee-shop queue|cqueues:0]].")), ["Part 1", "green", "stationq"]) +
      ex("The timer that swaps the shifts", anim("timer"), "Every 12 simulated hours, the scheduler swaps the chefs by itself.", "One line of `scheduleAtFixedRate`, with 1 second standing in for 1 hour.", more("What this part asks for", list([
        "Day shift: 3 chefs for 12 hours. Night shift: 3 different chefs for 12 hours. **Rotation is automatic**.",
        "**Simulate time** so the demo shows several handovers: e.g. 1 simulated hour = 1 real second.",
        "**Smooth handover, no lost orders:** orders live in the queues, not inside chef threads, so a new shift picks up exactly where the last one stopped."])) + more("More detail", fig("cw-timer", "scheduleAtFixedRate on a timeline", "The first 12 is the wait before the first swap, the second 12 is the gap between swaps.") +
        tip("A [[`ScheduledExecutorService` with `scheduleAtFixedRate(this::rotate, 12, 12, SECONDS)`|pools:6]] is cleaner than a thread that sleeps in a loop, and it's easy to justify. Another way to stop a chef: put a [[poison pill|multislot:2]] order in its queue.")), ["Part 2 · 10 marks", "green", "timer"]) +
      ex("What one chef does all shift", anim("chef"), "Check the flag, take an order, cook it, count it, repeat.", "All three chefs run this same loop, each with its own queue.", "", ["Part 2", "green", "chef"]) +
      ex("The handover", anim("manager"), "The old chefs finish what's in their hands. Everything else waits in the queues for the new chefs.", "`join()` the old shift **before** you start the new one, so two shifts never cook together.", more("The same thing as a picture", fig("cw-s2-shift", "Shift handover without losing orders", "Signal stop → each chef finishes the order in its hands → unstarted orders stay queued → the next shift starts taking from the same queues.")), ["Part 2", "green", "manager"]) +
      ex("What a waiting chef is really doing", clip("zack-take", "What happens inside take() on an empty queue", [
          "The chef's thread is **parked**: asleep, using no CPU, while the core runs other threads.",
          "`put()` adds an order and wakes it up.",
          "So waiting is cheap and there's no busy-waiting. The catch: a parked chef can't check whether its shift has ended."]), "A chef waiting on an empty queue is asleep and uses no CPU.", "If someone asks \"is that busy-waiting?\", the answer is no.", "", ["Part 2", "green", "waiting"]) +
      ex("The trap: a chef who never goes home", anim("takepoll"), "`take()` can sleep for ever. `poll()` wakes up regularly and can check the shift flag.", "Use `poll(500, MILLISECONDS)` in the chef's loop.", more("More detail", fig("cw-trap", "take() and poll() at the end of a shift", "With take() a chef can sleep past the end of the shift. With poll(500 ms) it checks the flag every half second.") +
        tip("Trap: a chef blocked in [[`take()`|locks:5]] never sees a [[`volatile boolean onShift = false`|manage:6]]. Either **interrupt** it (and [[don't swallow the interrupt|manage:3]]), or use [[`poll(500, MILLISECONDS)`|locks:5]] in a loop so it checks the flag between waits. Then [[`join()`|manage:4]] the old chefs before starting the new ones, so two shifts never cook at once.", "bad")), ["Part 2", "green", "takepoll"]) +
      ex("Three ways to stop a chef", anim("stopping"), "Set a flag, interrupt it, or send a fake order that means \"stop\".", "For a shift handover the flag fits best. Know the other two for the viva.", more("More detail", list(["**Flag:** make it [[`volatile`|manage:6]], or the chef may never see it change.", "**Interrupt:** [[don't swallow it|manage:3]]. Leave the loop when you catch it.", "**Poison pill:** one [[pill|multislot:2]] per chef, put in that chef's own queue."])), ["Part 2", "green", "stopping"]) +
      ex("Everything running together", anim("threeq"), "Three chefs cook at the same time and never touch each other's orders.", "Each chef thread is given exactly one queue. That's the whole matching rule.", more("What this part asks for", list([
        "**Multiple chefs cook simultaneously**: one thread per chef on shift.",
        "**Each chef cooks only its own station**: it only ever reads its own station's queue, so it can never pick up the wrong order.",
        "**Thread-safe queue management** and **no data corruption**: [[`LinkedBlockingQueue` locks internally|cqueues:1]]; shared counters (orders served, served within 15 min) are [[atomic|visibility:5]]."])), ["Part 3 · 10 marks", "green", "threeq"]) +
      ex("Why not one shared queue?", anim("shared"), "With one queue, chefs pick up orders they can't cook and have to put them back.", "One queue per station makes the wrong order impossible.", more("Every design compared", fig("cw-shared", "One shared queue or one per station", "With a queue per station, everything a chef takes is something that chef can cook.") +
        table(["Design for the order queue", "Problem", "Verdict"], [
          { c: ["One shared `ArrayList`", "not thread-safe ([[a race condition|race:0]]): lost or duplicated orders, `ConcurrentModificationException`", "✗ corrupts"], cls: "no" },
          { c: ["One shared queue, chefs pick their own", "a chef takes a wrong-station order, puts it back, takes it again: busy work and [[starvation|liveness:7]]", "✗ the old bug"], cls: "no" },
          { c: ["Own buffer + `synchronized` / `wait` / `notifyAll`", "correct if done perfectly, but easy to miss a signal or [[use `if` instead of `while`|waitnotify:3]]", "~ more risk"], cls: "" },
          { c: ["**`BlockingQueue` per station**", "[[`take()` waits without spinning, `put()` wakes the chef|locks:5]], FIFO keeps it fair", "✓ simple and safe"], cls: "yes" }])), ["Part 3", "green", "shared"]) +
      ex("Did you hit the 95% target?", anim("target"), "Count the orders ready within 15 minutes and divide by all the orders.", "Print this at the end. It shows the marker you solved the union's problem.", more("More detail", fig("cw-target", "Checking the 95% target", "Example: 19 of 20 orders ready within 15 minutes is exactly 95%.") +
        tip("Show the target too: record when each order arrived and was finished, then print what % were ready within 15 simulated minutes. That speaks directly to the union's 95% goal.")), ["Part 3", "green", "target"])
    },

    { id: "vod", label: "Vodcast · 40", html: () =>
      ex("What loses the 40 marks", anim("rules"), "Face on screen, your own words, about 10 minutes.", "", more("All the rules", fig("cw-vrules", "Three vodcasts, one that counts", "Face on screen the whole time, in your own words. Reading a script or leaving the screen loses the vodcast marks.") + list([
        "Your **face must be on screen the whole time**.",
        "**No reading a script.** Talk through the code you know.",
        "About **10 minutes**.",
        "No vodcast at all → your **whole grade is capped at 40%**.",
        "Surface-level talk (\"here is a thread, it runs concurrently with other threads, booking appointments\") loses vodcast marks **and** can trim your code marks even if it works."])), ["Rules", "red", "rules"]) +
      ex("How to make an answer strong", anim("strong"), "Naming the class isn't enough. Say what, why here, safety, liveness, and instead of what.", "Practise those five sentences for each mechanism in your two programs.", more("A full example, weak and strong", fig("cw-strong", "A weak answer and a strong answer", "The strong answer covers what, why here, safety, liveness and what you chose it instead of.") + `<p>For every mechanism, cover the five points from the picture: <b>what</b> it is, <b>why</b> here, the <b>safety</b> property it gives, the <b>liveness</b> property it keeps (${go("liveness:1", "deadlock")}, ${go("liveness:6", "livelock")}, ${go("liveness:7", "starvation")}), and what you chose it <b>instead of</b>.</p>` +
        tip("Weak: \"I used an AtomicInteger so it's thread-safe.\"", "bad") +
        tip("Strong: \"Thousands of booking threads update the success count at once. With `count++` two threads can read the same value and one update is lost. `incrementAndGet` does a [[compare-and-swap in a loop|cqueues:3]], so every increment lands without a lock and no thread ever blocks — I picked it over a `synchronized` method because that would make all 250,000 threads queue for [[one monitor|waitnotify:5]].\"", "good")), ["Depth", "pur", "strong"]) +
      card("Your 10 minutes, planned", fig("cw-vodcast", "A 10-minute vodcast plan", "Run each program with clear output (10 marks), then explain and justify the concurrency in your own words (30 marks).")) +
      card("Viva-style questions to practise out loud", `<p>Say your answer first. Then press <b>Watch</b> to check it against the clip, or <b>revise</b> to read the lesson point.</p>` + fig("cw-viva", "What the viva asks", "Expect why, how and what if. Name the mechanism, show the line, and say what breaks without it.") + `<ol class="cw-steps">` + [
        "Why virtual threads and not a fixed thread pool? Put a rough number on the difference. [[revise|vtdeep:8]]",
        "What exactly goes wrong with `count++` from many threads? Why doesn't `volatile` fix it? [[revise|race:1]]",
        "How does your program know every booking has finished before printing the summary? [[revise|virtual:4]]",
        "What happens to the other bookings when one throws an exception? [[revise|callable:2]]",
        "Why one queue per station instead of one shared queue? [[revise|locks:4]]",
        "What does a chef thread do when its queue is empty? Is that busy-waiting? [[revise|virtual:2]]",
        "Walk through a shift change. Where is an order that was waiting at that moment? [[revise|manage:6]]",
        "Can your kitchen deadlock? Can a station starve? Why not? [[revise|liveness:2]]",
        "Which shared state exists in each program, and what protects each piece? [[revise|visibility:5]]"].map((q, i) => `<li>${md(q)} ${watchBtn(["groups", "race", "main", "isolate", "shared", "stationq", "manager", "threeq", "counters"][i])}</li>`).join("") + `</ol>`, ["Viva", "pur", "viva"])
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
  .cw .h0, .cw-pdf .h0 { --h: #f5b800 } .cw .h1, .cw-pdf .h1 { --h: #2f9bf0 } .cw .h2, .cw-pdf .h2 { --h: #35b36a } .cw .h3, .cw-pdf .h3 { --h: #e0679c } .cw .h4, .cw-pdf .h4 { --h: #9a6be0 } .cw .h5, .cw-pdf .h5 { --h: #f07c2e } .cw .h6, .cw-pdf .h6 { --h: #17b0ae }
  .cw-spec { margin: 6px 0 14px; padding: 10px 14px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--sunk) }
  .cw-sh { font-size: 13px; font-weight: 700; color: var(--muted) }
  .cw-sq { margin: 8px 0 0; padding: 1px 0 1px 12px; border-left: 4px solid var(--h); font-family: Georgia, "Times New Roman", serif; font-size: 15.5px; line-height: 1.5 } .cw-sq::before { content: "\\201C" } .cw-sq::after { content: "\\201D" }
  .cw-spec .cw-sm { margin: 10px 0; font-size: 15px }
  .cw-sb { font: inherit; font-size: 14px; font-weight: 600; min-height: 36px; padding: 6px 14px; border-radius: 999px; border: 1px solid var(--accent); background: var(--surface); color: var(--accent); cursor: pointer } .cw-sb:hover { background: var(--accent-soft) }
  .cw-pdf .cw-pop-c { width: min(1040px, 100%); height: 100% } .cw-pdf .cw-pop-b { flex: 1; overflow: auto; background: #d9dbe3; padding: 14px }
  .sp-pages { width: 100%; margin: 0 auto; display: grid; gap: 14px } .sp-page { position: relative; background: #fff; box-shadow: 0 1px 6px rgba(0,0,0,.2) } .sp-page img { display: block; width: 100%; height: 100% }
  .sp-hl { position: absolute; background: var(--h); opacity: .36; border-radius: 3px; mix-blend-mode: multiply } .sp-hl.now { opacity: .6 }
  .cw-pdf .cw-pop-f { flex-wrap: nowrap; align-items: center } .sp-jump { display: flex; gap: 8px; overflow-x: auto; flex: 1; min-width: 0 }
  .sp-jump button { flex: none; font: inherit; font-size: 13.5px; min-height: 36px; padding: 5px 12px; border-radius: 9px; border: 1px solid var(--line); border-left: 6px solid var(--h); background: var(--surface); color: var(--fg); cursor: pointer }
  .sp-zoom { display: flex; gap: 6px } .sp-zoom button { width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--line); background: var(--surface); color: var(--fg); font-size: 20px; line-height: 1; cursor: pointer }
  .cw-card > .cw-fig { max-width: 880px; margin-inline: auto }
  @media (min-width: 768px) {
    .cw { max-width: 1240px }
    .cw-two { display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); grid-template-rows: auto 1fr; column-gap: clamp(18px, 2.4vw, 32px) }
    .cw-two > .cw-m { grid-column: 1; grid-row: 1 / span 2; align-self: start; position: sticky; top: calc(env(safe-area-inset-top, 0px) + var(--cw-top, 0px) + var(--cw-nav, 52px) + 12px) }
    .cw-two > .cw-a { grid-column: 2; grid-row: 1 } .cw-two > .cw-b { grid-column: 2; grid-row: 2 }
    .cw-two > .cw-m > * { margin-top: 0; margin-bottom: 0 }
  }
  .cw-say { font-size: 18px; margin: 4px 0 12px }
  .cw-yours { margin: 12px 0 0; padding: 10px 14px; border-radius: 10px; background: var(--accent-soft) }
  .cw-more { margin-top: 10px; border: 1px solid var(--line); border-radius: 12px } .cw-more > summary { padding: 10px 14px; cursor: pointer; font-weight: 700; color: var(--accent) }
  .cw-more > div { padding: 2px 14px 14px } .cw-more > div > .cw-fig:first-child { margin-top: 8px }
  .cw-chl { margin: 12px 0 6px; font-size: 14px; color: var(--muted) } .cw-chips { display: flex; flex-wrap: wrap; gap: 8px }
  .cw-chips button, .cw-watch { font: inherit; font-size: 14px; padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
  .cw-chips button:hover, .cw-watch:hover { border-color: var(--accent); color: var(--accent) } .cw-watch { padding: 2px 12px; border-color: var(--accent); color: var(--accent); margin-left: 4px }
  .cw-pop { position: fixed; inset: 0; z-index: 13; display: grid; place-items: center; padding: max(12px, env(safe-area-inset-top, 0px)) 12px max(12px, env(safe-area-inset-bottom, 0px)) }
  .cw-pop-s { position: absolute; inset: 0; background: rgba(18,18,16,.45) }
  .cw-pop-c { position: relative; width: min(860px, 100%); max-height: 100%; display: flex; flex-direction: column; background: var(--surface); color: var(--fg); border-radius: 20px; overflow: hidden; box-shadow: 0 24px 70px rgba(0,0,0,.35) }
  .cw-pop-h { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 14px 12px 20px; border-bottom: 1px solid var(--line) } .cw-pop-h h2 { outline: none; margin: 0; font-size: 17px; line-height: 1.35 }
  .cw-pop-x { flex: none; width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--sunk); color: var(--fg); font-size: 22px; line-height: 1; cursor: pointer }
  .cw-pop-b { overflow-y: auto; padding: 14px 16px; overscroll-behavior: contain } .cw-pop-b .cwa { margin: 0 } .cw-pop .cwa .rp-flag, .cw-pop .cwa-h b { display: none } .cw-pop-b .step { cursor: auto }
  .cw-pop-f { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--line) } .cw-pop-f .btn:last-child { margin-left: auto }
  .cw-nav { display: flex; gap: 6px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; padding: 8px 0 }
  .cw-navw { position: sticky; top: calc(env(safe-area-inset-top, 0px) + var(--cw-top, 0px)); z-index: 4; margin: 0 0 16px; background: var(--bg) }
  .cw-next { position: absolute; right: 0; top: 50%; translate: 0 -50%; width: 32px; height: 32px; padding: 0; border-radius: 50%; border: 1px solid var(--line); background: var(--surface); color: var(--accent); display: grid; place-items: center; cursor: pointer }
  .cw-next[hidden] { display: none } .cw-next:hover { border-color: var(--accent) }
  .cw-next svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round }
  #v-cw { scroll-margin-top: calc(env(safe-area-inset-top, 0px) + var(--cw-top, 0px)) }
  .cw-nav::-webkit-scrollbar { display: none }
  .cw-nav { --l: 0px; --r: 0px; -webkit-mask-image: linear-gradient(90deg, transparent, #000 var(--l), #000 calc(100% - var(--r)), transparent calc(100% - var(--r) * .45)); mask-image: linear-gradient(90deg, transparent, #000 var(--l), #000 calc(100% - var(--r)), transparent calc(100% - var(--r) * .45)) }
  .cw-nav button { flex: none; font: inherit; font-size: 14px; padding: 6px 14px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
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
  .cw-clip-v { width: min(320px, 100%); margin: 0 auto 14px; position: relative; aspect-ratio: 1080 / 1640; border-radius: 16px; overflow: hidden; border: 1px solid var(--line); background: #111 }
  .cw-clip-v button { display: block; position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; background: none; cursor: pointer }
  .cw-clip-v img, .cw-clip-v iframe { display: block; width: 100%; height: 100%; border: 0; object-fit: cover }
  .cw-clip-x h3 { margin-top: 0 }
  @media (max-width: 767px) { .cw-clip-v { width: min(270px, 100%) } }
  .cw-code { background: #1e1e2a; color: #e8e8f0; font: 13.5px/1.55 var(--f-mono); padding: 14px 16px; overflow-x: auto; margin: 0 } .cw-cbox { border-radius: 12px; overflow: hidden; margin: 12px 0 }
  .cw-lines { padding: 10px 0 } .cw-lines span { display: block; padding: 0 16px; min-width: max-content } .cw-lines [data-cw-at] { cursor: pointer } .cw-lines [data-cw-at]:hover { background: #38385a } .cw-lines [data-cw-at]:focus-visible { outline: 2px solid #FFB25C; outline-offset: -2px }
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
  .cw-go { font: inherit; text-align: left; color: var(--accent); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px }
  .cw-go::after { content: " ⧉"; font-size: .75em; text-decoration: none }
  .cw-go:hover { text-decoration-style: solid }
  .cw-cl { font: inherit; color: #9ecbff; background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px }
  .cw-cl:hover { color: #fff }
  .cw-refs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: -4px 0 12px; font-size: 13px; color: var(--muted) }
  .cw-ref { font: inherit; font-size: 13px; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); cursor: pointer }
  .cw-ref:hover { border-color: var(--accent); color: var(--accent) }
  .cw-ref code { background: none; padding: 0 }
  .cw-why { padding: 8px 12px; border-radius: 10px; background: var(--sunk); font-size: 14.5px; line-height: 1.55 }
  @media (max-width: 640px) { .cw-hero { grid-template-columns: 1fr } .cw-t { min-width: 560px } }`;

  /* The section buttons stick just below the site's top bar. Its height is measured, not fixed: the bar can wrap,
     be hidden (H, focus mode), or scroll away with the page (phones, where it isn't sticky). */
  const root = document.documentElement, header = document.querySelector("header.top");
  /* One row that scrolls sideways; an edge fades while there are more buttons past it, with a › on the right. */
  function fade(nav) {
    nav.style.setProperty("--l", nav.scrollLeft > 2 ? "32px" : "0px");
    const more = nav.scrollLeft < nav.scrollWidth - nav.clientWidth - 2;
    nav.style.setProperty("--r", more ? "76px" : "0px"); nav.nextElementSibling.hidden = !more;   /* the › button */
  }
  function place() {
    const nav = document.querySelector(".cw-nav");
    root.style.setProperty("--cw-top", (header && getComputedStyle(header).position === "sticky" ? Math.floor(header.getBoundingClientRect().height) : 0) + "px");
    if (nav && nav.offsetHeight) { root.style.setProperty("--cw-nav", nav.offsetHeight + "px"); fade(nav); }
  }
  const ro = window.ResizeObserver ? new ResizeObserver(place) : null;
  if (ro && header) ro.observe(header);
  addEventListener("resize", place);

  let cur = localStorage.getItem("cw:sec") || "start";
  function render() {
    const v = document.getElementById("v-cw"); if (!v) return;
    if (!document.getElementById("cw-css")) { const s = document.createElement("style"); s.id = "cw-css"; s.textContent = CSS; document.head.appendChild(s); }
    const sec = SECTIONS.find((s) => s.id === cur) || SECTIONS[0];
    v.innerHTML = `<div class="cw"><div class="cw-navw"><nav class="cw-nav" aria-label="Coursework sections">${SECTIONS.map((s) => `<button type="button" data-cw-sec="${s.id}" aria-pressed="${s === sec}">${esc(s.label)}</button>`).join("")}</nav><button type="button" class="cw-next" title="More sections" aria-label="Scroll to more sections" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div><div id="cw-body">${sec.html()}</div></div>`;
    dom(v);
    const nv = v.querySelector(".cw-nav"), nb = nv.querySelector("[aria-pressed=true]"); nv.scrollLeft = nb.offsetLeft - (nv.clientWidth - nb.offsetWidth) / 2;
    place(); if (ro) ro.observe(nv);
    nv.addEventListener("scroll", () => fade(nv), { passive: true });
    nv.nextElementSibling.onclick = () => nv.scrollBy({ left: nv.clientWidth * .7, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    nv.addEventListener("wheel", (e) => {   /* a mouse wheel moves the row too, until it reaches the end */
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const at = nv.scrollLeft; nv.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1); if (nv.scrollLeft !== at) e.preventDefault();
    }, { passive: false });
    if (window.REHEARSAL_CWA) { REHEARSAL_CWA.mount(v); v.querySelectorAll(".cw-clip-v").forEach((box) => REHEARSAL_CWA.watch(box, (on) => {
      if (on) loadClip(box); const f = box.querySelector("iframe"); box.dataset.play = on ? 1 : 0; if (f && f.contentWindow && f.contentWindow.cwPlay) f.contentWindow.cwPlay(on); })); }
  }
  function loadClip(box) {
    const b = box.querySelector("[data-cw-clip]"); if (!b) return;
    const f = document.createElement("iframe"); box.dataset.play = 1; f.src = `anim/${b.dataset.cwClip}.html?embed`; f.title = cx("Clip: ") + cx(b.dataset.t);
    f.onload = () => { if (f.contentWindow.cwPlay) f.contentWindow.cwPlay(box.dataset.play === "1"); }; b.replaceWith(f);
  }
  /* Popup over the CW tab: a lesson point (with previous/next) or a clip. The page behind stays where it was. */
  let pop = null, from = null;
  function openPop(title, body, foot) {
    const y = pop ? null : document.activeElement; if (y) from = y;
    if (pop) pop.className = "cw-pop";
    if (!pop) { pop = document.createElement("div"); pop.className = "cw-pop"; document.body.appendChild(pop); document.documentElement.style.overflow = "hidden"; if (window.REHEARSAL_CWA) REHEARSAL_CWA.hold(true); }
    pop.innerHTML = `<div class="cw-pop-s" data-cw-x></div><div class="cw-pop-c" role="dialog" aria-modal="true" aria-labelledby="cw-pop-t"><div class="cw-pop-h"><h2 id="cw-pop-t" tabindex="-1">${esc(title)}</h2><button type="button" class="cw-pop-x" data-cw-x aria-label="Close">×</button></div><div class="cw-pop-b">${body}</div>${foot ? `<div class="cw-pop-f">${foot}</div>` : ""}</div>`;
    dom(pop);
    pop.querySelector("h2").focus({ preventScroll: true });
  }
  /* the coursework specification, page by page, with this card's quotes highlighted */
  function openSpec(k) {
    const S = SP(), q = S.Q[k]; if (!q) return;
    openPop(cx("Coursework specification"), `<div class="sp-pages">${S.pages.map((p, n) => `<div class="sp-page" data-p="${n + 1}" style="aspect-ratio:${p.w}/${p.h}"><img src="${p.src}" alt="Specification, page ${n + 1} of ${S.pages.length}" loading="${q.q.some((x) => x.p === n + 1) ? "eager" : "lazy"}">${q.q.map((x, i) => x.p !== n + 1 ? "" : x.r.map((b) => `<i class="sp-hl h${i}" data-q="${i}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%"></i>`).join("")).join("")}</div>`).join("")}</div>`,
      `<div class="sp-jump">${q.q.map((x, i) => `<button type="button" class="h${i}" data-sp-q="${i}" title="${esc(x.t)}">${cx("Page {0}", x.p)}: ${esc(x.t.length > 34 ? x.t.slice(0, 32).trimEnd() + "…" : x.t)}</button>`).join("")}</div><div class="sp-zoom"><button type="button" data-sp-zoom="out" aria-label="Zoom out">−</button><button type="button" data-sp-zoom="in" aria-label="Zoom in">+</button></div>`);
    pop.classList.add("cw-pdf"); pop.dataset.z = 100; specTo(0);
  }
  function specTo(i) {
    const b = pop.querySelector(".cw-pop-b"), h = pop.querySelector(`.sp-hl[data-q="${i}"]`); if (!h) return;
    const B = b.getBoundingClientRect(), H = h.getBoundingClientRect(); b.scrollTop += H.top - B.top - b.clientHeight * .3; b.scrollLeft += H.left - B.left - 24;
    pop.querySelectorAll(".sp-hl").forEach((x) => x.classList.toggle("now", x.dataset.q === String(i)));
  }
  function specZoom(d) {
    const b = pop.querySelector(".cw-pop-b"), pg = pop.querySelector(".sp-pages"), z = Math.max(60, Math.min(260, +pop.dataset.z + d * 30)), y = (b.scrollTop + b.clientHeight / 2) / b.scrollHeight;
    pop.dataset.z = z; pg.style.width = z + "%"; b.scrollTop = y * b.scrollHeight - b.clientHeight / 2;
  }
  function watchAt(at) {
    const [, id, k, v] = at.match(/^(\w+)([:@])(.+)$/); openPop(REHEARSAL_CWA.title(id), REHEARSAL_CWA.html(id, true)); REHEARSAL_CWA.mount(pop);
    const c = pop.querySelector("[data-cwa]")._cwa; k === ":" ? c.line(+v) : c.from(+v);
  }
  function closePop() {
    if (!pop) return; pop.remove(); pop = null; document.documentElement.style.overflow = "";
    if (window.REHEARSAL_CWA) REHEARSAL_CWA.hold(false); if (from && from.isConnected) from.focus({ preventScroll: true });
  }
  function openPoint(ref) {
    const [id, j] = ref.split(":"), L = lesson(id), p = L && L.pts[+j]; if (!p || !window.REHEARSAL_POINT) return;
    const P = L.pts.filter((q) => !q.dup), k = P.indexOf(p), to = (q, l) => `<button type="button" class="btn sm"${q ? ` data-cw-go="${id}:${L.pts.indexOf(q)}"` : " disabled"}>${l}</button>`;
    openPop(ptName(ref), REHEARSAL_POINT(id, +j), to(P[k - 1], "‹ Previous point") + to(P[k + 1], "Next point ›") + `<button type="button" class="btn sm" data-cw-les="${ref}">Open in Lessons</button>`);
  }
  document.addEventListener("keydown", (e) => {
    if (!pop && (e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-cw-at]")) { e.preventDefault(); e.stopPropagation(); watchAt(e.target.dataset.cwAt); return; }
    if (!pop) return; const lb = document.getElementById("lb"); if (lb && getComputedStyle(lb).display !== "none") return;   /* an enlarged picture closes first */
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(); return; }
    if (e.key === "Tab") { const f = [...pop.querySelectorAll("button:not([disabled]), summary, input, a[href], [tabindex='0']")].filter((n) => n.offsetParent), a = document.activeElement; if (e.shiftKey ? a === f[0] || !f.includes(a) : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  }, true);
  document.addEventListener("click", (e) => {
    const cb = e.target.closest("[data-cw-clip]"); if (cb) { loadClip(cb.parentElement); return; }
    if (e.target.closest("[data-cw-x]")) { closePop(); return; }
    const g = e.target.closest("[data-cw-go]"); if (g) { e.preventDefault(); openPoint(g.dataset.cwGo); return; }
    const sp = e.target.closest("[data-cw-spec]"); if (sp) { sp.focus({ preventScroll: true }); openSpec(sp.dataset.cwSpec); return; }
    const sq = e.target.closest("[data-sp-q]"); if (sq) { specTo(+sq.dataset.spQ); return; }
    const sz = e.target.closest("[data-sp-zoom]"); if (sz) { specZoom(sz.dataset.spZoom === "in" ? 1 : -1); return; }
    const ln = e.target.closest("[data-cw-at]"); if (ln) { if (!String(getSelection())) watchAt(ln.dataset.cwAt); return; }
    const w = e.target.closest("[data-cw-watch]");
    if (w) { openPop(REHEARSAL_CWA.title(w.dataset.cwWatch), REHEARSAL_CWA.html(w.dataset.cwWatch, true)); REHEARSAL_CWA.mount(pop); return; }
    const les = e.target.closest("[data-cw-les]");
    if (les) { const [id, j] = les.dataset.cwLes.split(":"); from = null; closePop(); const k = REHEARSAL_SEARCH.open(id, +j);
      setTimeout(() => { const el = document.querySelector('#s-steps .step[data-i="' + k + '"]'); if (el) { el.classList.add("found"); el.scrollIntoView({ block: "center" }); } }, 50); return; }
    const rv = pop && e.target.closest(".cw-pop .reveal"); if (rv) { const an = rv.closest(".step").querySelector(".ans"); an.hidden = !an.hidden; rv.textContent = an.hidden ? tr("Show answer") : tr("Hide answer"); return; }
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
