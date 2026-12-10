/* Weeks 8 (extra notes, exercise and code), 9 and 10. Loaded after data-mcq.js, data-code.js and data-exam.js.
   Everything here is APPENDED (LESSONS.push, DRILL.push, CODE.push, EXAM.push), never inserted, so the Sinhala paths
   of existing items keep their numbers. Drill rows carry their own multiple-choice options in o (first = correct). */
WEEKS.W9 = "Week 9 · Synchronizers & virtual threads";
WEEKS.W10 = "Week 10 · Concurrent collections";

Object.assign(DECKS, {
  H8: { name: "Week 8 · Virtual Threads notes (TPE, Callable, Future recap)", s: "W8 Notes", n: 29 },
  Y8: { name: "Week 8 · Exercise (booking pool, electricity bills)", s: "W8 Exercise", n: 3 },
  S9: { name: "Week 9 · Synchronizers (CountDownLatch, CyclicBarrier, Phaser, Exchanger)", s: "W9 Sync", n: 47 },
  N9: { name: "Week 9 · Virtual Threads and Advanced Synchronization notes", s: "W9 Notes", n: 57 },
  T9: { name: "Week 9 · Virtual Threads tutorial", s: "W9 Tutorial", n: 4 },
  C10: { name: "Week 10 · Java Concurrent Collections", s: "W10 Collections", n: 19 }
});

Object.assign(FLAGS, {
  "S9-11": R`"Don't call countDown() too many times: count goes negative" is wrong. The count **never** goes below zero: a «countDown()» when it is already 0 simply does nothing (as page 4 says).`,
  "S9-28": R`The comment says Charlie "joins after round 1", but «phaser.register()» for Charlie runs **before** the game master's first «arriveAndAwaitAdvance()», so Charlie plays rounds 1 and 2. To really join later, register Charlie after round 1 has advanced.`,
  "N9-15": R`Copy-paste slip: thread «t2» prints "Processing Order 1" and "Order 1 Complete". It should say Order 2. The latch logic is fine.`,
  "N9-42": R`Only the **timed** form «awaitAdvanceInterruptibly(phase, timeout, unit)» limits the wait. The one-argument «awaitAdvanceInterruptibly(phase)» waits until advance or interrupt.`,
  "N9-50": R`Bug in the producer: it calls «exchanger.exchange(buffer);» and **throws away** the returned buffer, so it keeps adding to the same list the consumer now owns (and clears). Two threads then use one «ArrayList» at once: a data race. Write «buffer = exchanger.exchange(buffer);», as page 52 itself shows.`,
  "C10-05": R`"Segment-based" describes the **old** (Java 7) ConcurrentHashMap. Since Java 8 there are no segments: it locks single bucket heads and uses CAS, exactly as page 3 explains.`,
  "C10-06": R`ArrayBlockingQueue's «count» is a plain «int» guarded by its single «ReentrantLock», not an atomic counter. The rest of the description (circular array, one lock, notEmpty/notFull) is right.`,
  "C10-11": R`ConcurrentLinkedQueue's iterator is **weakly consistent**, not a snapshot: it never throws «ConcurrentModificationException», but it may or may not show items added or removed during the loop. The snapshot iterator belongs to CopyOnWriteArrayList.`,
  "C10-14": R`Old arrays are freed by the garbage collector, not by "reference counting". And a read is the same cost as an «ArrayList» read (one array access plus a volatile read), not faster.`
});

LESSONS.push(
/* ───────────── Week 9 ───────────── */
{ id: "vtdeep", wk: "W9", title: "Virtual threads in practice: five ways to make them, and when they help",
  img: "w9-waiter", cap: R`A waiter takes an order to the kitchen and serves other tables while it cooks. A virtual thread waiting for I/O gives its carrier to someone else the same way.`,
  prompt: "Flat vector illustration of one waiter in a restaurant passing an order slip through a kitchen hatch and immediately turning to serve another table, while several other tables wait with menus; a pot cooking in the kitchen. Navy and teal palette, no text.",
  key: R`A virtual thread only holds a carrier while it **runs**; at blocking I/O it unmounts. Create one per task (five ways), «join()» it because it's a daemon, and cap scarce resources with a **Semaphore**, not with fewer threads.`,
  anchors: ["only uses a carrier while running", "five ways to create", "unnamed + daemon by default", "isVirtual()", "semaphore caps the service"],
  slides: "N9-02 N9-03 N9-04 N9-05 N9-08 N9-09 H8-23 H8-28 T9-01 T9-02 T9-03",
  pts: [
    { k: "idea", src: "N9-02", t: R`A [[platform thread]] keeps its OS thread for its whole life. A [[virtual thread]] borrows a [[carrier thread]] only while it is actually running, so 1,000 virtual threads can take turns on a handful of carriers.` },
    { k: "pic", src: "N9-03", t: R`Sending an HTTP request. Platform thread: sends, then sits **occupied** until the reply comes. Virtual thread: sends, hits blocking I/O, the JVM [[unmounts|unmount]] it, the carrier runs another virtual thread, and when the reply arrives it is scheduled again (maybe on another carrier).` },
    { dup: true, k: "idea", src: "N9-04", t: R`They are lightweight because their stack and state are kept by the JVM and they share a few carriers, so making one is cheap and millions are possible. The win is **scalability, not raw speed**: CPU-heavy work still needs real cores.` },
    { k: "java", src: "N9-05", t: R`Five ways: «Thread.startVirtualThread(r)» · «Thread.ofVirtual().start(r)» · «Thread.ofVirtual().unstarted(r)» then «start()» · «Executors.newVirtualThreadPerTaskExecutor()» · «Thread.ofVirtual().factory()» (a ThreadFactory).` },
    { k: "java", lv: "lx", src: "N9-08", t: R`Which start straight away? «startVirtualThread» and «ofVirtual().start» start at once; «unstarted» and «factory().newThread» only **create** the thread; the per-task executor starts one new virtual thread each time you «submit». The builder («ofVirtual()») is the one that lets you set «name(...)» first.` },
    { k: "trap", src: "H8-25", setup: R`Week 8 code, «VirtualThread2.java»: it starts a virtual thread with «Thread.startVirtualThread(task)» and only afterwards calls «setName(…)» on it. The task prints its thread's name.`, t: R`Virtual threads have **no name** by default: «getName()» returns an empty string. Because the name is set after the thread has already started, the first lines may print with no name. Set the name before it starts, with the builder: «Thread.ofVirtual().name("VT-1").start(task)».` },
    { k: "java", src: "T9-01", t: R`«Thread.currentThread().isVirtual()» tells you which kind is running. Platform threads have a matching builder: «Thread.ofPlatform().name("Platform").start(r)».` },
    { dup: true, k: "trap", src: "T9-01", t: R`Virtual threads are always [[daemon threads|daemon thread]]. If main doesn't «join()» them, the JVM can exit as soon as main ends and their output never appears.` },
    { k: "pic", src: "T9-02", setup: R`Tutorial 9: an online shop must run 24 order checks. Each check calls a slow delivery service and waits 250 ms for the reply, doing almost no calculation.`, t: R`With a pool of 4 platform threads, only 4 checks wait at a time, so the 24 run in 24 ÷ 4 = **6 waves**: about 1,500 ms. With one virtual thread per task, all 24 wait at the same time: about **250 ms**. (Printing the Futures in the order you submitted them doesn't mean the tasks finished in that order.)` },
    { k: "pic", src: "T9-03", setup: R`Tutorial 9, continued: the delivery service now allows only **3 calls at the same time**. The 24 checks still run on virtual threads.`, t: R`Wrap each call in a «Semaphore(3)»: «acquire()» **before** the «try», «release()» in «finally». Now 24 tasks take 24 ÷ 3 = 8 waves (about 2,000 ms); with 1 permit it would be 24 waves (about 6,000 ms). Virtual threads give you as many waiting threads as you like; the [[semaphore]] protects the service from too many calls.` },
    { k: "idea", lv: "lx", src: "H8-28", t: R`A [[thread pool]] is a way of **reusing** threads; a virtual thread is a **kind** of thread. Don't squeeze virtual threads into a small fixed pool: make one per task, and limit the scarce thing (connections, API calls) with a semaphore.` },
    { k: "chk", src: "T9-03", q: R`Tutorial 9 Q4(a): checking 200 orders against a slow delivery API, or resizing 200 photos in memory. Which fits virtual threads better, and what limits each?`, a: R`The **API checks**: they spend most of their time waiting, so virtual threads let them all wait together; the limit is the service (and any semaphore). Photo resizing is **CPU-bound**: it is limited by the number of cores, and virtual threads add nothing.` },
    { k: "chk", lv: "lx", src: "T9-03", q: R`Tutorial 9 Q4(c–d): the delivery provider now allows 5 calls at once. What do you change?`, a: R`Change the semaphore to «new Semaphore(5)». Keep one virtual thread per task: the number of threads was never the limit, the permits are.` }
  ] },

{ id: "latch", wk: "W9", title: "CountDownLatch: wait until N things have happened",
  img: "w9-school-bus", cap: R`The teacher counts students onto the bus: 5, 4, 3, 2, 1… and only at zero does the bus leave. The count only goes down, and it never restarts.`,
  prompt: "Flat vector illustration of a teacher standing at the door of a school bus holding a clipboard with five tick boxes, children walking up one by one, the bus driver waiting. Navy and teal palette, no text.",
  key: R`«new CountDownLatch(n)»: workers call «countDown()», waiters call «await()» and are all released when the count hits **zero**. One-shot: it can't be reset. Always «countDown()» in «finally».`,
  anchors: ["count only goes down", "await() blocks until 0", "countDown() in finally", "one-shot, no reset", "count must match"],
  slides: "S9-01 S9-02 S9-03 S9-04 S9-10 N9-12 N9-13 N9-16 N9-19",
  pts: [
    { k: "idea", src: "N9-12", t: R`A teacher needs all 5 students on board before the school bus can leave. They start a counter at 5; each arriving student takes one off; the teacher waits until it reads 0. Java's version of that counter is a [[CountDownLatch|countdownlatch]].`, why: R`It lets one thread (or several) wait until N other things have happened, without checking over and over and without needing the Thread objects.` },
    { k: "pic", src: "S9-02", t: R`Picture a latch made with a count of 3, and three threads already waiting in «await()». Worker A calls «countDown()» and the count goes to 2, B makes it 1, C makes it 0. At 0, **all** the waiting threads are released together.` },
    { k: "java", src: "S9-03", t: R`The methods of «CountDownLatch»: · «new CountDownLatch(3)» sets the starting count · «await()» waits until the count is 0 (returns at once if it already is) · «await(5, TimeUnit.SECONDS)» waits at most 5 s and returns **true** if the count reached 0, **false** if time ran out · «countDown()» subtracts one and never waits · «getCount()» reads the current count.` },
    { k: "java", src: "N9-13", t: R`Rules of the count: · it is fixed when you create the latch and can never go up · «countDown()» at 0 does nothing (the count never goes negative) · a negative starting count throws «IllegalArgumentException» · **any** thread may count down, and many threads may wait on the same latch.` },
    { k: "trap", src: "S9-10", t: R`Put «countDown()» in a «finally» block. If a worker throws an exception before reaching it, the count never reaches 0 and the waiting thread waits **forever**.`, why: R`One side effect (N9-17): «finally» also counts a task that failed as "done". If success matters, record failures separately, for example in a shared flag.` },
    { k: "trap", src: "S9-10", t: R`The starting count must equal the number of «countDown()» calls that will happen. «new CountDownLatch(5)» with only 3 workers never opens. There is also no «reset()»: once a latch reaches 0 it stays open, so a second batch needs a new latch (or a «CyclicBarrier», which resets itself).` },
    { k: "java", src: "S9-05", t: R`Two classic uses. **Wait for N workers**: main creates a latch of N, each worker counts down when done, and main calls «await()». **Starting gun**: a latch of **1**; every runner thread calls «await()», then one "official" thread calls «countDown()» once and they all start at the same moment. The notes' example (N9-17) uses both: «readyLatch(5)» so the official knows all 5 runners are ready, then «startLatch(1)» to fire the start.` },
    { k: "code", src: "N9-14", setup: R`Week 9 lecture code, «ManagerApproval.java»: a project needs sign-off from three employees before the manager approves it. They share one «CountDownLatch(3)».`, t: R`Each of the three employee threads sleeps 1 s (doing its review) and then calls «countDown()». A separate Manager thread calls «await()» and prints "Approved the project" only after all three have counted down. «OrderDispatch.java» is the same idea: the order ships only after the stock, payment and location checks have each counted down.` },
    { k: "idea", lv: "lx", src: "N9-19", t: R`Why not just «join()»? «join()» waits for a **thread to end**. A latch waits for an **event**: a worker can count down and keep running afterwards, several threads can wait on the same latch, and it works with executors, where you never hold the Thread objects and pool threads never end.` },
    { dup: true, k: "chk", src: "S9-10", q: R`A latch is created with «new CountDownLatch(5)» but only 3 worker threads call «countDown()». What happens to main's «latch.await()», and how could you protect against it?`, a: R`It waits **forever**: the count sticks at 2. Make the count match the number of workers, put «countDown()» in «finally», and use «await(timeout, unit)» and check the true/false it returns.` },
    { k: "chk", lv: "lx", src: "N9-19", q: R`You submit 10 tasks to a fixed pool of 3 threads. Why can't you just «join()» them to know they are done?`, a: R`You don't have Thread objects for the tasks, and pool threads keep running to take the next task, so they never "end". Give each task a «countDown()» on a shared «CountDownLatch(10)» and «await()» it (or collect the Futures).` }
  ] },

{ id: "barrier", wk: "W9", title: "CyclicBarrier: everyone meets, then all move on",
  img: "w9-tour-group", cap: R`A tour group gathers at the exit of each museum room. Fast visitors wait for slow ones, then the whole group walks into the next room. Same rule, every room.`,
  prompt: "Flat vector illustration of a museum tour group: a guide with a small flag waiting at a doorway, some visitors already gathered by the door, others still looking at paintings, the next gallery visible through the doorway. Navy and teal palette, no text.",
  key: R`«new CyclicBarrier(parties, action)»: each thread calls «await()»; when the last one arrives the optional action runs once and all are released. It then **resets itself** for the next round. One failure breaks it for everyone.`,
  anchors: ["threads wait for each other", "last arrival runs the action", "auto-resets (cyclic)", "BrokenBarrierException", "parties must match"],
  slides: "S9-12 S9-14 S9-15 S9-20 S9-21 N9-22 N9-24 N9-26 N9-31 N9-32",
  pts: [
    { k: "idea", src: "S9-12", t: R`A [[CyclicBarrier|cyclicbarrier]] is a meeting point. Each thread does its part, then waits at the barrier until **all** parties have arrived. Then everyone goes on, and the same barrier is ready for the next meeting.` },
    { k: "idea", src: "N9-21", t: R`Why: a simulation in rounds. Round 2 uses everyone's Round 1 results, so no worker may start Round 2 while another is still finishing Round 1.` },
    { k: "java", src: "S9-14", t: R`«new CyclicBarrier(3)» or «new CyclicBarrier(3, () -> System.out.println("round done"))». The [[barrier action]] runs **once per trip**, executed by the **last** thread to arrive, before the others are released.` },
    { k: "java", src: "S9-15", t: R`«int i = barrier.await();» returns the arrival index: the first to arrive gets «parties - 1», the last gets **0**. Also: «await(5, SECONDS)» (throws «TimeoutException») · «getParties()» · «getNumberWaiting()» · «isBroken()» · «reset()».` },
    { k: "pic", src: "N9-26", t: R`**Cyclic** means reusable. After each "trip" (everyone arrived and released) the barrier resets by itself, so a loop of 3 rounds can use one barrier three times. Example: the Week 9 «LapRacer» code has 3 racer threads sharing one «CyclicBarrier(3)». They use it four times: once to line up at the start, then once at the end of each of the three laps.` },
    { k: "trap", src: "N9-24", t: R`A barrier **breaks** if a waiting thread is interrupted or times out, if «reset()» is called while threads wait, or if the barrier action throws. Every waiting thread then gets [[BrokenBarrierException|brokenbarrierexception]], so nobody carries on with half a round's data.` },
    { k: "trap", src: "S9-21", t: R`Parties must equal the threads that call «await()»: «new CyclicBarrier(5)» with 4 threads waits forever. «await()» throws two **checked** exceptions, «InterruptedException» and «BrokenBarrierException», so both must be caught or declared.` },
    { k: "idea", lv: "lx", src: "N9-22", t: R`The barrier doesn't make threads run at exactly the same instant. It only guarantees nobody gets **past** that point until all parties have reached it.` },
    { k: "java", lv: "x", src: "N9-33", extra: true, t: R`Memory guarantee: everything a thread did before «await()» [[happens-before]] the barrier action and before the code after «await()» in the other threads. So results written in Round 1 are visible to everyone in Round 2.` },
    { k: "pic", src: "N9-31", t: R`Latch vs barrier. Latch: workers count down and carry on; **other** threads wait; one-shot. Barrier: the **same** threads wait for each other; reusable; can run an action each round.` },
    { k: "chk", src: "N9-26", q: R`Three workers share «new CyclicBarrier(3, action)» and each does 3 rounds with «await()» at the end of each. How many times does the action run, and which thread runs it?`, a: R`**3 times**, once per round. Each time it runs on whichever worker arrived **last** in that round, before the barrier releases them.` },
    { dup: true, k: "chk", lv: "lx", src: "N9-30", q: R`Workers 1 and 2 are waiting at a barrier of 3 when Worker 3 is interrupted while waiting. What happens to 1 and 2?`, a: R`The barrier breaks: 1 and 2 are released with «BrokenBarrierException» (3 gets «InterruptedException»). It stays broken until someone calls «reset()».` }
  ] },

{ id: "phaser", wk: "W9", title: "Phaser: a reusable barrier where threads can join and leave",
  img: "w9-checkpoints", cap: R`A charity run with checkpoints: everyone regroups at each one, some runners drop out, and late runners can join the next stage.`,
  prompt: "Flat vector illustration of a charity running race with three checkpoint arches along a winding road; runners gathered at a checkpoint, one runner leaving the course to the side, a new runner joining from a side path. Navy and teal palette, no text.",
  key: R`A [[Phaser|phaser]] moves through phases 0, 1, 2… When every **registered** party has arrived, the phase advances. Parties can «register()» and «arriveAndDeregister()» at any time; «onAdvance()» decides when it terminates.`,
  anchors: ["phases 0, 1, 2…", "register / deregister any time", "arrive vs arriveAndAwaitAdvance", "onAdvance() ends it", "deregister when done"],
  slides: "S9-24 S9-25 S9-26 S9-32 S9-33 N9-34 N9-36 N9-37 N9-40 N9-42 N9-43",
  pts: [
    { k: "idea", src: "S9-24", t: R`Marathon with checkpoints: all runners regroup at each checkpoint before going on, but runners may drop out and new ones may join. A Phaser is a barrier whose list of [[parties|party]] can change.` },
    { k: "idea", src: "N9-34", t: R`Why a new tool? A latch can't be reset and its count can't go up. A CyclicBarrier has a **fixed** number of parties. A Phaser is reusable **and** its parties can change between phases.` },
    { k: "pic", src: "S9-25", t: R`How a [[Phaser|phaser]] counts. Each [[phase]] (round) starts with "parties still to arrive" equal to the number of registered parties. Every arrival takes one off. When it reaches 0, the phase number goes up by one and the count starts again for the next phase. A party that deregisters is no longer counted in later phases.` },
    { k: "java", src: "N9-36", t: R`Create: «new Phaser()» (0 parties) · «new Phaser(3)» · «new Phaser(parent)» / «new Phaser(parent, 3)» for trees. Join: «register()» adds one party, «bulkRegister(n)» adds n.` },
    { k: "java", src: "S9-26", t: R`Arrive: «arrive()» = "I'm here" **without waiting** · «arriveAndAwaitAdvance()» = like a barrier's «await()» · «arriveAndDeregister()» = arrive and leave for good. Ask: «getPhase()», «getRegisteredParties()», «getArrivedParties()», «getUnarrivedParties()», «isTerminated()».` },
    { k: "java", lv: "lx", src: "S9-33", t: R`Override «protected boolean onAdvance(int phase, int registeredParties)»: it runs each time a phase completes; return **true** to terminate. The default returns true when registered parties reach 0, which is why the phaser ends once everyone deregisters.` },
    { k: "pic", src: "N9-40", setup: R`The notes' «PhaserExample»: three workers A, B and C register on one Phaser and work through three phases (0, 1, 2), waiting for each other at the end of each.`, t: R`Phase 0: all 3 are registered and wait for each other. Phase 1: still 3, but at the end Worker C leaves with «arriveAndDeregister()». Phase 2: only A and B take part; they never wait for C again. After phase 2 both deregister, the registered count falls to 0, and the phaser terminates.` },
    { k: "trap", src: "N9-42", t: R`A registered party that dies without arriving or deregistering leaves the phase **stuck forever**. Put «arriveAndDeregister()» in a «finally» for workers that might fail.` },
    { k: "trap", src: "S9-33", t: R`Register **before** the thread starts using the phaser; starting a thread doesn't register it. «arriveAndAwaitAdvance()» on a phaser with no unarrived parties throws «IllegalStateException». And «arrive()» doesn't wait, so don't use it where you need to synchronise.` },
    { k: "idea", lv: "lx", src: "N9-43", t: R`Once terminated (all deregistered, «forceTermination()», or «onAdvance» returned true): «isTerminated()» is true, «getPhase()» is negative, waiting threads are released, and registering again can't restart it.` },
    { k: "code", src: "N9-37", setup: R`Week 9 code, «GroupProject.java»: four students work on a project in stages, sharing «new Phaser(4)». The stages are: collect data, prepare slides, give the presentation.`, t: R`All four students collect data and prepare slides, calling «arriveAndAwaitAdvance()» after each stage so nobody moves on early. Then Student 1 leaves the group with «arriveAndDeregister()». The other three give the presentation and deregister too, which brings the parties to 0 and terminates the phaser.` },
    { k: "chk", src: "N9-43", q: R`«Phaser p = new Phaser(1); p.arriveAndDeregister(); System.out.println(p.isTerminated());» What is printed?`, a: R`**true**. The only party arrived and left, so registered parties became 0; the default «onAdvance» returns true and the phaser terminates.` },
    { k: "chk", lv: "lx", src: "N9-35", q: R`When would you choose a Phaser over a CyclicBarrier?`, a: R`When the number of threads **changes** between stages (workers join after phase 1 or leave after phase 2), or you want explicit phase numbers and control over when it terminates. For a fixed group, a CyclicBarrier is simpler.` }
  ] },

{ id: "exchanger", wk: "W9", title: "Exchanger: two threads swap objects",
  img: "w9-van-swap", cap: R`The delivery van drops off its empty crates and drives away with full ones. Neither side stops to unpack; they just swap.`,
  prompt: "Flat vector illustration of a delivery van at a warehouse loading bay: the driver hands over a stack of empty crates while a warehouse worker hands over a stack of full crates, arrows showing the swap. Navy and teal palette, no text.",
  key: R`«V got = exchanger.exchange(mine)»: the first thread waits, the second triggers the swap, each gets the **other's** object. Pairs of two, reusable, swaps **references** (not copies).`,
  anchors: ["exactly two per swap", "first one waits", "swaps references", "buffer = exchange(buffer)", "not a queue"],
  slides: "S9-36 S9-37 S9-38 S9-44 N9-45 N9-47 N9-48 N9-52 N9-55 N9-56",
  pts: [
    { k: "idea", src: "S9-36", t: R`Two children swapping trading cards at the playground: whoever gets there first waits; when both are there they swap; each goes home with the other's card. That's an [[Exchanger|exchanger]].` },
    { k: "pic", src: "S9-37", t: R`Thread A arrives with a full box and waits. Thread B arrives with an empty box. The swap happens atomically: A leaves with the empty box, B with the full one. The same Exchanger can be used again for the next swap.` },
    { k: "java", src: "S9-38", t: R`«Exchanger<String> ex = new Exchanger<>();» · «String got = ex.exchange(mine);» blocks until a partner arrives and may throw «InterruptedException» · «ex.exchange(mine, 5, TimeUnit.SECONDS)» throws «TimeoutException» if nobody comes.` },
    { k: "idea", src: "N9-45", t: R`Main use, **buffer swapping**: a producer fills a list while the consumer processes another; when the producer's list is full they swap lists instead of copying items one by one.` },
    { dup: true, k: "trap", src: "N9-47", t: R`It swaps **references**, not contents. After the swap the list you handed over belongs to the other thread: stop touching it. Always keep what comes back: «buffer = exchanger.exchange(buffer);».` },
    { k: "flag", lv: "lx", src: "N9-50", t: R`Bug in the notes' «BufferExchangeExample»: the producer writes «exchanger.exchange(buffer);» and throws away what comes back. So it keeps filling the list it just handed over, and producer and consumer end up using the same «ArrayList» at once: a race. The fix is to keep the returned list: «buffer = exchanger.exchange(buffer);».` },
    { k: "idea", lv: "lx", src: "N9-55", t: R`More than two threads may share one Exchanger, but each exchange still pairs **two**, chosen by arrival order, not by name. If A must swap with B specifically, give them their own Exchanger.` },
    { k: "pic", src: "N9-56", t: R`Exchanger compared with [[BlockingQueue|blockingqueue]]. An Exchanger is for exactly two threads that **swap** objects: nothing is stored, and each waits until its partner arrives. A BlockingQueue is a one-way hand-off that **stores** items, and any number of producers and consumers can use it.` },
    { k: "trap", lv: "lx", src: "N9-49", t: R`A timeout or interrupt only ends **your** wait. It doesn't cancel or stop the partner thread; each side handles its own exceptions.` },
    { k: "code", src: "S9-38", setup: R`Week 9 code, «PackageDelivery.java»: two delivery workers share one Exchanger. Worker 1 holds "Package B" and Worker 2 holds "Package A".`, t: R`Each worker calls «exchange()» with its own package and waits for the other. After the swap, each prints the package it received, so Worker 1 prints "Package A" and Worker 2 prints "Package B". (The file writes the raw «new Exchanger()»; «new Exchanger<>()» avoids the compiler's unchecked warning.)` },
    { dup: true, k: "chk", src: "S9-46", q: R`Thread A calls «exchanger.exchange(data)» but no other thread ever calls «exchange» on that Exchanger. What happens?`, a: R`A blocks **forever** (until interrupted). With «exchange(data, 3, SECONDS)» it would get a «TimeoutException» after 3 s instead.` },
    { dup: true, k: "chk", lv: "lx", src: "N9-56", q: R`Five producer threads send orders to two consumer threads. Exchanger or BlockingQueue?`, a: R`**BlockingQueue**. It stores items and supports many producers and consumers with one-way hand-off. Exchanger pairs exactly two threads swapping objects.` }
  ] },

{ id: "syncpick", wk: "W9", title: "Choosing the right synchronizer",
  img: "w9-toolbox", cap: R`Different jobs, different tools: a stopwatch, a meeting bell, a turnstile, a swap tray. Picking the wrong one still "works" until it hangs.`,
  prompt: "Flat vector illustration of an open toolbox with distinct tools laid out: a countdown timer, a hand bell, a turnstile token, a pair of trays swapping a box, a small gate with three passes. Navy and teal palette, no text.",
  key: R`Thread ends → «join()». N signals → **latch**. Same group meets every round → **barrier**. Group changes between rounds → **Phaser**. Two threads swap → **Exchanger**. At most k at once → **Semaphore**. Hand items along → **BlockingQueue**.`,
  anchors: ["latch = one-shot count", "barrier = fixed group, rounds", "phaser = changing group", "exchanger = pair swap", "semaphore = limit k"],
  slides: "N9-19 N9-33 N9-43 N9-57 S9-11 S9-32",
  pts: [
    { k: "idea", src: "N9-33", t: R`Ask "what am I waiting for?". A thread to **end**: «join()». A number of **signals**: CountDownLatch. Each other, **every round**: CyclicBarrier. Each other, but the **group changes**: Phaser. **One partner** to swap with: Exchanger.` },
    { k: "idea", src: "T9-03", t: R`Two more from earlier weeks complete the set: "no more than k at a time" is a [[Semaphore|semaphore]], and "pass items from producers to consumers" is a [[BlockingQueue|blockingqueue]].` },
    { k: "pic", src: "N9-57", t: R`The four synchronizers side by side: · main call: a latch uses «countDown()» and «await()», a barrier «await()», a phaser «arrive…()», an exchanger «exchange()» · reusable: a latch **no**; a barrier yes; a phaser yes, until it terminates; an exchanger yes · can the group size change: **only a Phaser** · does it pass data: **only an Exchanger**.` },
    { k: "java", src: "S9-11", t: R`Who signals? Latch: **any** thread can count down. Barrier: only the waiting threads themselves (arriving is the signal). Semaphore: any thread can release.` },
    { k: "java", lv: "lx", src: "S9-02", extra: true, t: R`All of them live in «java.util.concurrent»: latch, barrier and exchanger since Java 5, Phaser since Java 7. Under the hood the latch is built on the same waiting-queue framework as ReentrantLock (called AQS, AbstractQueuedSynchronizer), and the barrier simply uses a ReentrantLock with a Condition.` },
    { k: "trap", src: "S9-22", t: R`They all fail the same way: a count that never reaches its target (wrong count, a missed «countDown»/«arrive», a partner that never comes) means waiting **forever**. Cure: signal in «finally», match the counts, prefer timed waits in real code.` },
    { k: "chk", src: "S9-06", q: R`The web server must start only after the database, cache and message queue threads have each finished starting up.`, a: R`«CountDownLatch(3)»: each service counts down in «finally»; the server thread «await()»s. It happens once, and the services don't need to wait for each other.` },
    { k: "chk", src: "S9-23", q: R`Four fixed workers compute one matrix in 10 iterations; nobody may start iteration k+1 until all finished iteration k.`, a: R`«CyclicBarrier(4)» (optionally with an action that merges the results). Same group, repeated rounds, and it resets automatically.` },
    { k: "chk", src: "S9-30", q: R`A building job: 2 foundation workers leave after phase 0; 3 wall workers join from phase 1; a foreman coordinates all phases.`, a: R`**Phaser**: the set of parties changes between phases («register()» to join, «arriveAndDeregister()» to leave).` },
    { k: "chk", lv: "lx", src: "N9-45", q: R`A renderer fills one image buffer while a display thread shows the other; then they trade.`, a: R`**Exchanger**: exactly two threads swapping buffer references (double buffering).` }
  ] },

/* ───────────── Week 10 ───────────── */
{ id: "chm", wk: "W10", title: "ConcurrentHashMap: a map many threads can share",
  img: "w10-sorting-office", cap: R`A sorting office with many pigeonholes: clerks work at different holes at the same time, and only two clerks reaching for the same hole take turns.`,
  prompt: "Flat vector illustration of a post sorting office with a large wall of pigeonholes; several clerks each placing letters into different pigeonholes at the same time, two clerks politely taking turns at the same hole. Navy and teal palette, no text.",
  key: R`HashMap breaks under threads (lost updates, corruption). [[ConcurrentHashMap|concurrenthashmap]] reads without locks and locks only one bucket per write. Use **single atomic calls** («merge», «compute», «putIfAbsent»), never get-then-put.`,
  anchors: ["HashMap isn't thread-safe", "lock-free reads", "locks one bucket, CAS", "merge(k, 1, Integer::sum)", "no null keys/values"],
  slides: "C10-01 C10-02 C10-03 C10-04 C10-05 C10-17 C10-19",
  pts: [
    { k: "idea", src: "C10-01", t: R`«ArrayList», «HashMap» and «LinkedList» are not thread-safe. Shared between threads they can lose updates, corrupt their insides (old HashMaps could even loop forever while resizing), or throw [[ConcurrentModificationException|concurrentmodificationexception]] while you iterate.` },
    { k: "trap", src: "C10-04", t: R`The classic bug: «if (!map.containsKey("count")) map.put("count", 0); map.put("count", map.get("count") + 1);». Two threads both read 5 and both write 6: a lost update. This is [[check-then-act|race condition]], and it is still wrong on a ConcurrentHashMap, because the calls are separate.` },
    { k: "java", src: "C10-04", t: R`Make each update **one** atomic call: «map.merge("count", 1, Integer::sum)» (best for counters) · «map.putIfAbsent(k, v)» returns the old value or null · «map.compute(k, (key, v) -> v == null ? 1 : v + 1)» · «map.computeIfPresent(k, (key, v) -> v + 1)».` },
    { k: "pic", src: "C10-03", t: R`How ConcurrentHashMap is built (Java 8+): the map is an array of buckets, and each key goes into one bucket. **Reads** take no lock at all. A write into an empty bucket uses [[CAS|cas]] (a single "set it if nobody changed it" CPU instruction). A write into a bucket that already has entries locks **only that one bucket**. Very long buckets (8+ entries) are turned into small trees, and when the map grows, other threads help copy the buckets.` },
    { k: "idea", src: "C10-18", t: R`Why not «Collections.synchronizedMap» or «Hashtable»? They use **one lock for the whole map**, so every reader and writer queues up. ConcurrentHashMap lets many threads work on different buckets at once ([[fine-grained locking]]).` },
    { k: "java", src: "C10-05", setup: R`The notes' session cache: a «ConcurrentHashMap<String, UserSession> sessions» maps a user id to that user's login session, and many request threads use it at once.`, t: R`To log in, «UserSession old = sessions.putIfAbsent(userId, s); if (old != null) throw …» adds the session only if none exists, and tells you atomically when there was already one (a duplicate login). To update one session, «sessions.computeIfPresent(userId, (id, s) -> { s.touch(); return s; })» changes that entry while no other thread can change it.` },
    { k: "trap", src: "C10-19", t: R`No «null» keys or values (it throws «NullPointerException»): «get()» returning null must mean "absent". And «size()» is only an estimate while other threads are writing.` },
    { k: "trap", lv: "lx", src: "C10-04", t: R`«map.compute("count", (k, v) -> v + 1)» throws a «NullPointerException» the first time, because the key isn't in the map yet so v is null. That's why the notes' example calls «putIfAbsent("count", 0)» first, and why «merge("count", 1, Integer::sum)» is simpler: it handles the missing key for you.` },
    { k: "idea", lv: "lx", src: "C10-04", t: R`Iteration and «forEach» are [[weakly consistent]]: they never throw ConcurrentModificationException, but may or may not show changes made during the loop.` },
    { dup: true, k: "chk", src: "C10-04", q: R`Two threads each run «map.put("hits", map.get("hits") + 1)» 1,000 times on a ConcurrentHashMap that starts at 0. Is the result always 2,000?`, a: R`**No.** Each call is thread-safe on its own, but get-then-put is two calls, so updates can be lost. Use «map.merge("hits", 1, Integer::sum)».` },
    { k: "chk", lv: "lx", src: "C10-03", q: R`Why is CAS called "optimistic" locking?`, a: R`It assumes there is no conflict: read the old value, compute the new one, then swap only if the value is still the old one. If another thread changed it, retry. No thread ever blocks holding a lock.` }
  ] },

{ id: "cqueues", wk: "W10", title: "ArrayBlockingQueue vs ConcurrentLinkedQueue",
  img: "w10-rail-belt", cap: R`Left: an order rail with ten slots; when it's full, the cashier waits. Right: an endless conveyor belt that never stops anyone and just keeps getting longer.`,
  prompt: "Flat vector illustration, split panel: left a coffee shop order rail with ten ticket slots all full and a cashier pausing with a ticket in hand; right a long conveyor belt of parcels stretching off into the distance with workers dropping parcels on without stopping. Navy and teal palette, no text.",
  key: R`[[ArrayBlockingQueue|arrayblockingqueue]]: bounded, one lock, «put»/«take» **block** → natural backpressure. [[ConcurrentLinkedQueue|concurrentlinkedqueue]]: unbounded, [[lock-free]], **never blocks** → maximum throughput, no limit.`,
  anchors: ["bounded vs unbounded", "put/take block", "offer/poll don't", "lock-free CAS queue", "no backpressure"],
  slides: "C10-06 C10-07 C10-08 C10-09 C10-10 C10-11 C10-12",
  pts: [
    { k: "idea", src: "C10-06", t: R`Coffee shop: orders arrive faster than baristas can make them. An unlimited queue fills memory; a **bounded** queue makes the cashier wait when the rail is full. That slowing-down is [[backpressure]].` },
    { k: "pic", src: "C10-06", t: R`ArrayBlockingQueue inside: a fixed-size **circular array**, **one** ReentrantLock, and two Conditions, «notEmpty» (consumers wait on it) and «notFull» (producers wait on it). It is the Week 3 Lock + Condition buffer, ready-made. FIFO, with an optional fairness flag.` },
    { k: "java", src: "C10-07", t: R`Adding: «put(e)» blocks if full · «offer(e)» returns false · «offer(e, 1, SECONDS)» waits a while. Removing: «take()» blocks if empty · «poll()» returns null · «poll(1, SECONDS)». Also «peek()», «remainingCapacity()», «drainTo(list, 50)».` },
    { k: "idea", src: "C10-10", t: R`ConcurrentLinkedQueue is a linked list with no lock at all: «offer» links a node with a [[CAS|cas]] on the tail and «poll» CASes the head, retrying on conflict. At least one thread always makes progress, so it scales with cores.` },
    { k: "trap", src: "C10-11", t: R`Its costs: **unbounded** (can grow until OutOfMemoryError), **no backpressure**, and «size()» walks the list (O(n)) and is only approximate. There is no «take()»: «poll()» returns null on empty, so a consumer has to loop and sleep (C10-12).` },
    { k: "java", lv: "lx", src: "C10-11", t: R`Method pairs on any queue: «offer» / «add» (add throws when a bounded queue is full) · «poll» / «remove» (remove throws when empty) · «peek» / «element» (element throws when empty).` },
    { k: "pic", src: "C10-11", t: R`ArrayBlockingQueue compared with ConcurrentLinkedQueue: · size: ABQ is bounded; CLQ has no limit · when full or empty: ABQ makes threads wait; CLQ never waits · inside: ABQ is an array with a lock; CLQ is linked nodes with no lock · [[backpressure]]: ABQ gives it; CLQ doesn't · best for: ABQ when you need to limit the rate; CLQ for the highest throughput.` },
    { k: "code", src: "C10-08", setup: R`The notes' «PizzaDelivery»: phone operator threads take pizza orders, and one kitchen thread cooks them. They share an «ArrayBlockingQueue<>(20)», so at most 20 orders can wait.`, t: R`The operators «put()» each order, which waits if 20 orders are already queued. The kitchen runs on a **virtual thread** in a loop of «take()», which waits while there are no orders. Waiting in «take()» is cheap on a virtual thread: it [[unmounts|unmount]] and frees its carrier until an order arrives.` },
    { dup: true, k: "trap", lv: "lx", src: "H8-04", t: R`Link to Week 8: the work queue you hand a ThreadPoolExecutor decides when extra threads appear. A bounded «ArrayBlockingQueue» fills up, so the pool grows to max and then rejects; an unbounded «LinkedBlockingQueue» never fills, so max is never used.` },
    { dup: true, k: "chk", src: "C10-17", q: R`(a) Collecting metrics events at very high rates where producers must never wait. (b) Taking customer orders where intake must slow down when the kitchen is full. Which queue for each?`, a: R`(a) **ConcurrentLinkedQueue**: lock-free, never blocks. (b) **ArrayBlockingQueue**: bounded, «put()» blocks when full, giving backpressure.` },
    { k: "chk", lv: "lx", src: "C10-07", q: R`An «ArrayBlockingQueue» of capacity 2 already holds 2 items. What do «put(x)», «offer(x)» and «add(x)» each do?`, a: R`«put» **blocks** until a slot frees · «offer» returns **false** at once · «add» throws «IllegalStateException» ("Queue full").` }
  ] },

{ id: "cow", wk: "W10", title: "CopyOnWriteArrayList, and choosing a concurrent collection",
  img: "w10-menu-board", cap: R`Hundreds of customers read the café menu every day; once a season the manager prints a whole new board and swaps it in. Nobody ever reads a half-changed menu.`,
  prompt: "Flat vector illustration of a café wall menu board with many customers looking up at it, and a manager on a small ladder replacing the whole board with a freshly printed new one. Navy and teal palette, no text.",
  key: R`[[CopyOnWriteArrayList|copyonwritearraylist]]: every write copies the whole array, so reads never lock and iterators see a fixed **snapshot**. Great for read-mostly lists (listeners, config); terrible for frequent writes.`,
  anchors: ["write = copy whole array", "reads never lock", "snapshot iterator, no CME", "read-mostly only", "pick by access pattern"],
  slides: "C10-12 C10-13 C10-14 C10-15 C10-16 C10-17 C10-18 C10-19",
  pts: [
    { k: "idea", src: "C10-12", t: R`A menu read hundreds of times a day but changed once a season. Locking every read to protect rare writes would make every customer queue for nothing.` },
    { k: "pic", src: "C10-13", t: R`How «CopyOnWriteArrayList» stays safe. A write takes a lock, copies the whole current array, changes the copy, then makes the copy the list's array with one **volatile** write. A read just takes whatever array is current and reads from it, with no lock. An array, once published, is never changed again, so readers can never see it half-changed.` },
    { k: "idea", src: "C10-14", t: R`An iterator holds the array that was current when it was created: a **snapshot**. It never throws ConcurrentModificationException, even while others add or remove, but it won't see those changes.` },
    { k: "trap", src: "C10-15", t: R`Every «add», «set» or «remove» copies the whole array: O(n) time and briefly twice the memory. Only use it when reads far outnumber writes.` },
    { k: "java", lv: "lx", src: "C10-15", t: R`«list.add("x")», «list.set(0, "y")», «list.remove("x")» each make a new array; «list.get(0)», «contains», «size()» and the for-each loop take no lock. The iterator doesn't support «remove()» (it throws «UnsupportedOperationException»).` },
    { k: "code", src: "C10-16", setup: R`The notes' «LibraryCatalog» keeps its books in a CopyOnWriteArrayList. One librarian thread occasionally calls «addBook()»; many student threads constantly call «hasBook()» and «printCatalog()».`, t: R`Printing the catalog while the librarian adds a book is safe: the printing loop keeps the snapshot it started with, so it neither crashes nor shows a half-added book. The new book appears in the next print.` },
    { k: "pic", src: "C10-17", t: R`Which concurrent collection to choose: · a general map shared between threads: ConcurrentHashMap · producer-consumer where intake must be limited: ArrayBlockingQueue · events or log lines at very high rates: ConcurrentLinkedQueue · a list that is read far more than it is changed, such as event listeners: CopyOnWriteArrayList.` },
    { k: "trap", src: "C10-19", t: R`Don'ts: CopyOnWriteArrayList for write-heavy lists · ignoring «InterruptedException» from blocking queues · trusting «size()» to be exact · storing «null».` },
    { dup: true, k: "chk", src: "C10-14", q: R`Thread A is in a for-each loop over a CopyOnWriteArrayList of 3 items while Thread B adds a 4th. What does A see? Would an ArrayList behave the same?`, a: R`A finishes over the **3 items** of its snapshot with no exception; the 4th shows up only in later loops. A plain ArrayList could throw «ConcurrentModificationException» (or misbehave, since it isn't thread-safe).` },
    { dup: true, k: "chk", lv: "lx", src: "C10-15", q: R`A chat app stores every incoming message (thousands per second) in a CopyOnWriteArrayList. What goes wrong?`, a: R`Each message copies the whole, growing array: writes become O(n), memory churns, and the app slows down badly. Use a concurrent queue (or a synchronized/bounded structure) for write-heavy data.` }
  ] }
);

DRILL.push(
  /* ── Week 8 (notes, exercise, code) ── */
  { topic: "tpe", src: "H8-07", see: "H8-04", q: R`W8 notes: «new ThreadPoolExecutor(2, 4, 10, SECONDS, new ArrayBlockingQueue<>(2), new AbortPolicy())». Eight 2-second tasks are submitted at once. What happens to each?`, a: R`Tasks 1–2 create the 2 core threads · 3–4 wait in the queue (capacity 2) · 5–6 create extra threads 3 and 4 (max reached) · 7–8 are **rejected**: «AbortPolicy» throws «RejectedExecutionException», which the loop catches and prints.`,
    o: [R`1–2 start core threads, 3–4 queue, 5–6 start extra threads, 7–8 are rejected`, R`1–4 start four threads straight away, 5–6 wait in the queue, 7–8 are rejected`, R`1–2 run on the core threads, 3–8 all wait in the queue until a thread is free`, R`All 8 run at once, because max 4 plus a queue of 2 still makes room for them`] },
  { topic: "tpe", src: "Y8-01", see: "H8-09", own: true, q: R`W8 Exercise 1 / your «TicketMain»: core 2, max 4, queue 5, «CallerRunsPolicy», 20 booking tasks of 1 s submitted in a loop. Are any bookings lost? Which thread runs the rejected ones?`, a: R`**None are lost.** Once 4 threads are busy and 5 tasks wait, the next task is "rejected" and **CallerRunsPolicy** runs it on the submitting thread, **main** (you see «main- Customer ID…»). While main is busy it can't submit more, which slows submission down: built-in backpressure.`,
    o: [R`None lost: overflow tasks run on main, which also slows down submission`, R`Tasks 10–20 are thrown away silently, and main never runs a booking itself`, R`A «RejectedExecutionException» stops the loop at task 10, so 10 bookings are lost`, R`The pool grows past max to fit all 20 tasks, so main only submits`] },
  { topic: "pools", src: "Y8-01", see: "H8-20", own: true, q: R`Exercise 1 asks main to "wait at most 2 seconds for termination and display whether the executor terminated". Write those lines.`, a: R`«executor.shutdown(); boolean done = executor.awaitTermination(2, TimeUnit.SECONDS); System.out.println("Terminated in time: " + done);». «shutdown()» must come first; «awaitTermination» returns **false** if tasks are still running after 2 s («isTerminated()» gives the same answer later).`,
    o: [R`«shutdown(); boolean done = awaitTermination(2, SECONDS); print(done)»`, R`«awaitTermination(2, SECONDS); shutdown();»`, R`«shutdownNow(); Thread.sleep(2000); print(isShutdown())»`, R`«Thread.sleep(2000); boolean done = executor.isTerminated(); print(done)»`] },
  { topic: "callable", src: "H8-16", see: "H8-11", q: R`Give three differences between «execute()» and «submit()».`, a: R`«execute» takes only a Runnable and returns **void**; «submit» takes a Runnable **or** Callable and returns a **Future**. So only «submit» lets you get a result, check «isDone()» or «cancel()». (Also: an exception in an «execute»d task reaches the thread's handler; in a «submit»ted one it is kept in the Future until «get()».)`,
    o: [R`execute: Runnable only, returns void · submit: Runnable or Callable, returns a Future`, R`execute: Runnable or Callable, returns a Future · submit: Runnable only, returns void`, R`submit runs the task on the calling thread and returns a Future; execute uses the pool`, R`They are identical: both take a Runnable and return void; submit is just the newer name`] },
  { topic: "callable", src: "H8-15", see: "H8-14", q: R`A Callable sleeps 5 s then returns "Task Completed". Main calls «future.get(2, TimeUnit.SECONDS)» and then «executor.shutdownNow()». What is printed and what happens to the task?`, a: R`After 2 s «get» throws «TimeoutException», so "Task did not finish within 2 seconds" is printed. «shutdownNow()» then **interrupts** the still-sleeping task, which ends with InterruptedException; its result is never used.`,
    o: [R`TimeoutException after 2 s, then shutdownNow interrupts the task`, R`It prints "Task Completed" after 5 s, because get keeps waiting for the result`, R`get returns null after 2 s, and the task carries on in the background`, R`The task is cancelled automatically when get times out, so nothing is printed`] },
  { topic: "callable", src: "H8-18", see: "H8-19", own: true, q: R`Your «TravelMain2» calls «service.invokeAny(tasks)» on «newFixedThreadPool(2)», prints the result and returns from main. Why doesn't the program end?`, a: R`It never calls «service.shutdown()». Pool threads are non-daemon and stay alive waiting for more work, so the JVM keeps running. Add «service.shutdown()» (ideally in «finally»). Also note «invokeAny» returns the first **successful** result, not just the first to finish.`,
    o: [R`The pool is never shut down, and its non-daemon threads keep the JVM alive`, R`invokeAny waits forever for every task, even after one has succeeded`, R`invokeAny always deadlocks on a pool of 2, because both threads wait on each other`, R`main must call join() on the pool threads before it returns, or the JVM waits`] },
  { topic: "virtual", src: "H8-28", see: "H8-27", q: R`"A thread pool and a virtual thread are the same idea." True or false? Explain.`, a: R`**False.** A thread pool is a **mechanism** for managing and reusing threads; a virtual thread is a **type** of thread. You can manage virtual threads with an ExecutorService, but you create one per task («newVirtualThreadPerTaskExecutor») instead of reusing a small fixed pool.`,
    o: [R`False: a pool reuses threads; a virtual thread is a kind of thread, made one per task`, R`True: virtual threads are just a ready-made pool of platform threads behind the scenes`, R`True: both reuse a fixed number of OS threads, so they cost the same`, R`False: virtual threads can't be used with an ExecutorService, only with new Thread`] },

  /* ── Week 9 ── */
  { topic: "vtdeep", src: "T9-01", see: "T9-01", own: true, q: R`Tutorial 9 Q1(b, d): main starts a platform thread and a virtual thread, then prints "Checks complete". Remove both «join()» calls. Can "Checks complete" come first? Why does join matter more for the virtual thread?`, a: R`Yes: without «join()» main doesn't wait, so its line can print before the workers'. The virtual thread is a **daemon**: if main ends and only daemon threads are left, the JVM exits and its message may never appear at all. «join()» guarantees the thread has finished first.`,
    o: [R`Yes; and a virtual thread is a daemon, so without join the JVM may exit before it prints`, R`No; println always waits until every other thread has finished printing first`, R`Yes, but virtual threads keep the JVM alive like user threads, so both lines always print`, R`No; virtual threads always finish before main, because they are scheduled first`] },
  { topic: "vtdeep", src: "T9-02", see: "T9-02", own: true, q: R`Tutorial 9 Q2(d): 24 delivery checks, each waiting 250 ms. Estimate the batch time on «newFixedThreadPool(4)» and on «newVirtualThreadPerTaskExecutor()».`, a: R`Pool of 4: 24 ÷ 4 = **6 waves** × 250 ms ≈ **1,500 ms**. Virtual per task: all 24 wait at the same time ≈ **250 ms** (plus overhead). Each check still takes 250 ms; the pool limits how many can wait at once.`,
    o: [R`About 1,500 ms on the pool, about 250 ms with virtual threads`, R`About 6,000 ms on both, since each check waits 250 ms in turn`, R`About 250 ms on both, since 4 threads are enough for 24 checks`, R`About 1,500 ms on both: virtual threads aren't faster`] },
  { topic: "vtdeep", src: "T9-03", see: "T9-03", own: true, q: R`Tutorial 9 Q3: complete «checkDelivery» so at most 3 calls are in flight. Why must «acquire()» be **outside** the try, and «release()» inside «finally»?`, a: R`«deliverySlots.acquire(); try { … sleep(250) … } finally { deliverySlots.release(); }». If «acquire()» is interrupted it throws **before** you hold a permit, so the finally must not run (it would release a permit you never got and raise the limit). Once you hold one, «finally» returns it even if «sleep» throws; otherwise permits leak and later calls block forever.`,
    o: [R`acquire before try so a failed acquire doesn't release; release in finally so a permit is never leaked`, R`acquire inside try so InterruptedException is caught; release after the try`, R`It doesn't matter where they go with virtual threads, because permits are released when a thread ends`, R`release before acquire, so the first thread can start; then acquire inside the try to wait for a permit`] },
  { topic: "vtdeep", src: "N9-08", see: "N9-05", q: R`Which two ways of making a virtual thread **don't** start it?`, a: R`«Thread.ofVirtual().unstarted(r)» (call «start()» later) and «Thread.ofVirtual().factory()», whose «newThread(r)» only creates the thread. «startVirtualThread», «ofVirtual().start» and the per-task executor all start it.`,
    o: [R`«ofVirtual().unstarted(r)» and «ofVirtual().factory().newThread(r)»`, R`«Thread.startVirtualThread(r)» and «ofVirtual().start(r)»`, R`«newVirtualThreadPerTaskExecutor().submit(r)» and «startVirtualThread(r)»`, R`All five ways start the thread immediately; none returns an unstarted one`] },
  { topic: "latch", src: "N9-11", see: "N9-12", own: true, q: R`main starts t1, t2, t3 (each prints "Task n completed") and then prints "All tasks completed". Sometimes "All tasks completed" appears second. Fix it with a CountDownLatch.`, a: R`«CountDownLatch latch = new CountDownLatch(3);» Each thread: «try { … } finally { latch.countDown(); }». main, after starting them: «latch.await(); System.out.println("All tasks completed");». (Joining the three threads would also work.)`,
    o: [R`A latch of 3; each thread countDown()s in finally; main await()s before printing`, R`A latch of 1 that main counts down after starting the threads`, R`Call latch.await() inside each thread right after it prints, so they all finish in order`, R`Make the three threads daemon threads, so main can't finish before them`] },
  { topic: "latch", src: "S9-10", see: "S9-11", q: R`Name three common CountDownLatch mistakes.`, a: R`1. «countDown()» not in «finally»: an exception leaves the latch stuck. 2. The count doesn't match the number of «countDown()» calls (e.g. 5 vs 3 workers): waits forever. 3. Trying to reuse/reset it: there is no «reset()», make a new latch. (Also: not checking the boolean from «await(timeout)».)`,
    o: [R`countDown not in finally · count doesn't match the workers · trying to reset it`, R`Calling await from more than one thread · using a count of 1 · calling getCount`, R`Calling countDown from a different thread than the one that created it`, R`Using it with an executor instead of new Thread, and calling await with a timeout`] },
  { topic: "latch", src: "N9-14", see: "N9-13", own: true, q: R`What happens with «new CountDownLatch(-1)»? And with «countDown()» on a latch already at 0?`, a: R`«new CountDownLatch(-1)» throws «IllegalArgumentException» (the count must be ≥ 0). «countDown()» at 0 does **nothing**: the count never goes negative.`,
    o: [R`IllegalArgumentException; and countDown at 0 does nothing`, R`It works and await returns at once; countDown makes the count −1`, R`It works as a latch of 1; countDown at 0 throws`, R`Compile error; countDown at 0 resets it to the start count`] },
  { topic: "barrier", src: "S9-15", see: "S9-14", q: R`«new CyclicBarrier(4, action)». What does «await()» return to the first and the last arriving thread, and who runs the action?`, a: R`First to arrive gets **3** («parties - 1»), the last gets **0**. The barrier action is run by the **last** thread to arrive, before any of them are released.`,
    o: [R`First gets 3, last gets 0; the last arriving thread runs the action`, R`First gets 0, last gets 3; main runs the action after the barrier opens`, R`All get 4, the number of parties; a new thread runs the action`, R`First gets 1, last gets 4; the first thread runs the action`] },
  { topic: "barrier", src: "N9-29", see: "N9-24", own: true, q: R`«CyclicBarrierExample2»: barrier of 3. Worker n sleeps n × 3 s, then calls «barrier.await(5, SECONDS)». What does each worker print?`, a: R`Worker 1 arrives at 3 s and waits until 8 s → "**timed out**" («TimeoutException»), which breaks the barrier. Worker 2 (waiting since 6 s) is released at 8 s with «BrokenBarrierException» → "found that the barrier is broken". Worker 3 arrives at 9 s at an already-broken barrier → **BrokenBarrierException** at once. Nobody prints "continues".`,
    o: [R`W1 times out, W2 and W3 get BrokenBarrierException, nobody continues`, R`All three continue together at 9 s, when the last worker arrives`, R`Only Worker 3 times out; Workers 1 and 2 continue when it gives up`, R`All three get TimeoutException, because the barrier needs everyone within 5 s`] },
  { topic: "barrier", src: "N9-32", see: "N9-31", q: R`Give four differences between CountDownLatch and CyclicBarrier.`, a: R`Latch waits for a number of **signals**; barrier makes a **group wait for each other**. Latch: any thread counts down and other threads wait; barrier: the participating threads themselves wait. Latch can't be reset; barrier resets automatically. Barrier supports a barrier action; latch doesn't. (Both support timeouts.)`,
    o: [R`Signals vs group meeting · others wait vs the same threads wait · one-shot vs reusable · no action vs barrier action`, R`Latch is reusable and barrier is one-shot · both make other threads wait · only the barrier counts down`, R`Barrier needs the main thread to call await · latch doesn't let main wait · both run an action`, R`Only the latch supports timeouts · only the barrier can be reset by the thread that made it · otherwise they are identical`] },
  { topic: "phaser", src: "N9-40", see: "N9-38", q: R`«PhaserExample»: «new Phaser(3)», Worker C leaves after phase 1, A and B finish after phase 2. How many registered parties are there in phases 0, 1, 2 and afterwards?`, a: R`Phase 0: **3** · Phase 1: **3** (C arrives and deregisters at the end of it) · Phase 2: **2** · afterwards **0**, so the phaser terminates.`,
    o: [R`3, 3, 2, then 0 (terminated)`, R`3, 2, 2, then 2 (C leaves early)`, R`3, 3, 3, then 3 (parties never change)`, R`1, 2, 3, then 0 (terminated)`] },
  { topic: "phaser", src: "S9-33", see: "N9-41", q: R`A thread runs «phaser.arriveAndAwaitAdvance()» on «new Phaser(0)» without registering. What happens, and what is the fix?`, a: R`It throws «IllegalStateException»: no party is registered for it to arrive as. Register first, **before** the thread starts: «phaser.register()» (or create «new Phaser(1)»), and «arriveAndDeregister()» when it is done.`,
    o: [R`IllegalStateException; register() before the thread starts using it`, R`It waits forever, because no party is registered; call arrive() instead`, R`It works: the phaser registers the thread automatically`, R`It terminates the phaser at once; use bulkRegister(0) before starting`] },
  { topic: "phaser", src: "S9-34", see: "S9-26", q: R`What is the difference between «arrive()», «arriveAndAwaitAdvance()» and «arriveAndDeregister()»?`, a: R`«arrive()»: counts as arrived but **doesn't wait**. «arriveAndAwaitAdvance()»: arrives and **waits** for the others (like «barrier.await()»). «arriveAndDeregister()»: arrives and **leaves**, so later phases no longer wait for it.`,
    o: [R`arrive doesn't wait · arriveAndAwaitAdvance waits for all · arriveAndDeregister arrives and leaves`, R`arrive waits · arriveAndAwaitAdvance doesn't · arriveAndDeregister terminates the phaser`, R`They do the same thing; the three names exist only to make the code easier to read`, R`arrive registers one new party · the other two each remove a party, either with or without waiting`] },
  { topic: "exchanger", src: "N9-50", see: "N9-52", own: true, q: R`In «BufferExchangeExample» the producer writes «exchanger.exchange(buffer);» while the consumer writes «buffer = exchanger.exchange(buffer);». What is wrong?`, a: R`The producer **ignores the returned buffer**, so it keeps adding to the same list it just handed over, while the consumer prints and «clear()»s that list. Two threads now share one non-thread-safe ArrayList: a race. Fix: «buffer = exchanger.exchange(buffer);» in the producer too.`,
    o: [R`The producer ignores the returned buffer and keeps using the list it handed over`, R`Nothing: exchange copies the list, so producer and consumer each get their own copy`, R`The consumer should not assign the result of exchange, or it loses the data it had`, R`Exchanger can't hold ArrayLists, only single values like Integer or String`] },
  { topic: "exchanger", src: "N9-55", see: "N9-56", q: R`Four threads A, B, C, D share one Exchanger. Who swaps with whom?`, a: R`They are paired **two at a time by arrival order**, e.g. A↔B and C↔D, but it depends on timing, not on names. The Exchanger doesn't wait for all four. If specific pairs matter, give each pair its own Exchanger.`,
    o: [R`Pairs of two by arrival order, which depends on timing`, R`All four swap in a circle A→B→C→D→A, in the order they started`, R`Always A↔B and C↔D, by the order the threads were started`, R`It throws: only two threads may ever share one Exchanger`] },
  { topic: "syncpick", src: "N9-33", see: "N9-57", own: true, q: R`Match each need to a tool: (a) the app starts after 3 services initialise; (b) 4 fixed workers sync after every iteration; (c) workers join and leave between stages; (d) two threads swap buffers; (e) at most 3 calls to an API at once.`, a: R`(a) **CountDownLatch(3)** · (b) **CyclicBarrier(4)** · (c) **Phaser** · (d) **Exchanger** · (e) **Semaphore(3)**.`,
    o: [R`Latch · CyclicBarrier · Phaser · Exchanger · Semaphore`, R`Semaphore · Phaser · CyclicBarrier · Latch · Exchanger`, R`CyclicBarrier · Latch · Exchanger · Phaser · Semaphore`, R`Phaser for all five, since it can do every job`] },

  /* ── Week 10 ── */
  { topic: "chm", src: "C10-04", see: "C10-02", q: R`Why is this unsafe even if «map» is a ConcurrentHashMap, and what one line replaces it?
«if (!map.containsKey("count")) map.put("count", 0);»
«map.put("count", map.get("count") + 1);»`, a: R`Each call is thread-safe, but the **sequence** isn't atomic: two threads can both read 5 and both write 6 (a lost update), or both see "missing". Replace it all with «map.merge("count", 1, Integer::sum);».`,
    o: [R`The separate calls aren't atomic together; use «map.merge("count", 1, Integer::sum)»`, R`It's safe: ConcurrentHashMap locks the whole map for each line`, R`containsKey isn't supported on ConcurrentHashMap; use get("count") != null instead`, R`Wrap only the two put calls in synchronized; containsKey is already atomic`] },
  { topic: "chm", src: "C10-03", see: "C10-03", q: R`How does ConcurrentHashMap (Java 8+) stay fast with many threads?`, a: R`Reads take **no lock** (volatile reads); inserting into an empty bucket uses **CAS**; a write to a non-empty bucket locks only **that bucket's head**; long chains become trees; resizing is shared by helper threads. Unlike a synchronized map, it never locks the whole table.`,
    o: [R`Lock-free reads, CAS for empty buckets, and a lock on only one bucket per write`, R`It locks the whole map on every call, but uses a faster lock than Hashtable`, R`It keeps a separate copy of the map per thread and merges the copies on each read`, R`It splits the map into 16 fixed segments with one lock each`] },
  { topic: "chm", src: "C10-19", see: "C10-19", own: true, q: R`What happens on «concurrentMap.put("a", null)», and why does ConcurrentHashMap forbid it?`, a: R`It throws «NullPointerException». If null values were allowed, «get(k) == null» could mean "absent" **or** "present with null", and another thread could change it between your «get» and a follow-up «containsKey»; banning null makes «get» answer clearly in one call.`,
    o: [R`NullPointerException; so that get() returning null always means "absent"`, R`It stores null like a HashMap does, and get("a") then returns null`, R`It removes key "a", because a null value means the entry is empty`, R`IllegalStateException, because a null value would break the CAS update on that bucket`] },
  { topic: "cqueues", src: "C10-11", see: "C10-17", q: R`ArrayBlockingQueue or ConcurrentLinkedQueue? (a) a job queue that must never grow beyond 100; (b) a high-rate logging buffer where producers must never wait.`, a: R`(a) **ArrayBlockingQueue(100)**: bounded, «put()» blocks when full. (b) **ConcurrentLinkedQueue**: lock-free and unbounded, «offer()» never blocks (watch memory, though).`,
    o: [R`(a) ArrayBlockingQueue · (b) ConcurrentLinkedQueue`, R`(a) ConcurrentLinkedQueue · (b) ArrayBlockingQueue`, R`ConcurrentLinkedQueue for both, as it never blocks anyone`, R`ArrayBlockingQueue for both, since bounded is always safer`] },
  { topic: "cqueues", src: "C10-07", see: "C10-09", q: R`On an **empty** ArrayBlockingQueue, what do «take()», «poll()» and «poll(1, SECONDS)» do?`, a: R`«take()» **blocks** until an item arrives · «poll()» returns **null** at once · «poll(1, SECONDS)» waits up to 1 s, then returns null.`,
    o: [R`take blocks · poll returns null · poll(1, SECONDS) waits up to 1 s then returns null`, R`All three throw NoSuchElementException at once, because there is nothing to remove yet`, R`take returns null · poll blocks · poll(1, SECONDS) throws after 1 s`, R`All three block until an item arrives; the timeout is only a hint`] },
  { topic: "cow", src: "C10-14", see: "C10-13", q: R`How does CopyOnWriteArrayList make iteration safe while another thread adds items?`, a: R`Every write copies the array and publishes the new one; the old array is never changed. An iterator keeps the array it started with, a **snapshot**, so it never throws ConcurrentModificationException and doesn't see the new items.`,
    o: [R`Writes make a new array, so an iterator keeps its unchanged snapshot`, R`It locks the whole list for the length of the loop, so adds must wait`, R`The iterator restarts from the beginning whenever the list changes`, R`It throws ConcurrentModificationException but catches it internally`] },
  { topic: "cow", src: "C10-15", see: "C10-17", q: R`Give one good and one bad use of CopyOnWriteArrayList, with the reason.`, a: R`Good: an **event-listener** list or configuration: read and iterated constantly, changed rarely, so lock-free reads win. Bad: a list that gets **frequent writes** (chat messages, log lines): every write copies the whole array (O(n)) and doubles memory briefly.`,
    o: [R`Good: event listeners (read-mostly) · Bad: frequently written logs (each write copies the array)`, R`Good: a high-rate log buffer (writes are cheap) · Bad: a list of listeners (reads are too many)`, R`Good: any shared list, since it is always fastest · Bad: none worth worrying about`, R`Good: a bounded job queue (it blocks when full) · Bad: configuration lists (read too often)`] }
);

Object.assign(WORDS, {
  "unmount": { d: R`What the JVM does when a virtual thread blocks: it takes it off its carrier thread so the carrier can run another virtual thread. It "remounts" later, maybe on a different carrier.`, src: "N9-03" },
  "countdownlatch": { d: R`A one-shot counter. Threads call «await()» and are released when other threads have called «countDown()» enough times to reach zero. Can't be reset.`, sym: "new CountDownLatch(3)", src: "S9-01" },
  "cyclicbarrier": { d: R`A meeting point for a fixed number of threads: each calls «await()», and when the last arrives they all continue. It then resets for the next round.`, sym: "new CyclicBarrier(3, action)", src: "S9-12" },
  "barrier action": { d: R`An optional Runnable given to a CyclicBarrier. It runs once each time all parties arrive, on the last thread to arrive, before they are released.`, src: "S9-14" },
  "brokenbarrierexception": { d: R`Thrown from «await()» when the barrier breaks: another waiting thread was interrupted or timed out, «reset()» was called, or the barrier action failed.`, sym: "BrokenBarrierException", src: "N9-23" },
  "phaser": { d: R`A reusable barrier with numbered phases whose parties can change: threads «register()» to join and «arriveAndDeregister()» to leave.`, sym: "new Phaser(3)", src: "S9-23" },
  "party": { d: R`One participant a barrier or Phaser waits for, usually one thread.`, src: "S9-26" },
  "phase": { d: R`One stage of a Phaser, numbered from 0. When every registered party has arrived, the phase number goes up by one.`, sym: "phaser.getPhase()", src: "N9-35" },
  "exchanger": { d: R`A meeting point where exactly two threads swap objects: each hands one in and gets the other's back.`, sym: "exchanger.exchange(x)", src: "S9-35" },
  "concurrenthashmap": { d: R`The thread-safe HashMap: lock-free reads, and writes that lock only one bucket. Offers atomic calls like «merge», «compute» and «putIfAbsent».`, sym: "ConcurrentHashMap<K,V>", src: "C10-02" },
  "cas": { d: R`Compare-And-Swap: a single CPU instruction that sets a value only if it still holds the expected old value. If not, the thread retries. The basis of lock-free code.`, sym: "compareAndSet(expect, update)", src: "C10-03" },
  "lock-free": { d: R`Built on CAS instead of locks: no thread ever blocks holding a lock, and at least one thread always makes progress.`, src: "C10-10" },
  "weakly consistent": { d: R`How concurrent collections iterate: never throws ConcurrentModificationException, but may or may not show changes made during the loop.`, src: "C10-04" },
  "arrayblockingqueue": { d: R`A bounded BlockingQueue on a fixed circular array with one lock and two conditions. «put» waits when full, «take» waits when empty.`, sym: "new ArrayBlockingQueue<>(10)", src: "C10-06" },
  "concurrentlinkedqueue": { d: R`An unbounded, lock-free linked queue. «offer» and «poll» never block; «poll» returns null when empty.`, sym: "ConcurrentLinkedQueue<E>", src: "C10-09" },
  "copyonwritearraylist": { d: R`A thread-safe list where every write copies the whole array. Reads never lock and iterators see a snapshot. For read-mostly data.`, sym: "CopyOnWriteArrayList<E>", src: "C10-12" },
  "concurrentmodificationexception": { d: R`Thrown by a normal collection's iterator when the collection is changed during the loop (by another thread, or by the same one).`, src: "C10-01" }
});

CODE.push(
{ id: "ticketpool", name: "TicketMain + BookingaTicket", wk: "W8", file: "W8 · Lecture8PT/src/TicketMain.java", src: "Y8-01",
  img: "c-ticket-queue", cap: R`Two clerks, two more on call, five chairs in the waiting area. When every chair is taken, the manager serves the next customer personally.`,
  prompt: "Flat vector illustration of a ticket office: two clerks at desks, two empty spare desks, a row of five waiting chairs all occupied, and the manager stepping out to serve one more customer at the door. Calm navy and teal palette, no text.",
  intro: R`Exercise 1 from Week 8: a hand-built ThreadPoolExecutor with a bounded queue and CallerRunsPolicy, fed 20 one-second bookings.`,
  chunks: [
    { c: R`public class BookingaTicket implements Runnable {
    private int customerID;
    ...
    public void run() {
        System.out.println(Thread.currentThread().getName() +
                "- Customer ID: " + customerID + " Started booking Ticket");
        Thread.sleep(1000);   // inside try/catch
        System.out.println(... + " Finished booking Ticket");
    }
}`, n: R`Each task is one booking: print, wait 1 s, print. Printing the thread name lets you see which worker (or main!) did it.`, src: "Y8-01" },
    { c: R`ThreadPoolExecutor executor = new ThreadPoolExecutor(2,
        4, 5, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(5),
        new ThreadPoolExecutor.CallerRunsPolicy());`, n: R`Core 2, max 4, idle extra threads die after 5 s, a [[bounded|arrayblockingqueue]] queue of 5, and CallerRuns as the [[rejection policy]]. At most 4 running + 5 waiting = 9 tasks fit at once.`, src: "H8-04" },
    { c: R`for (int i = 0; i < 20; i++) {
    executor.submit(new BookingaTicket(i));
}`, n: R`Tasks 0–1 start the core threads, 2–6 fill the queue, 7–8 start threads 3 and 4. Task 9 doesn't fit, so **main runs it itself** (you'll see «main- Customer ID: 9»). While main is busy it can't submit, so the workers catch up: no booking is lost.`, src: "H8-09" },
    { c: R`executor.shutdown();`, n: R`Graceful shutdown: no new tasks, queued ones still run. The exercise also asks to wait at most 2 s and report the result, which this file leaves out.`, src: "H8-19" },
    { c: R`boolean done = executor.awaitTermination(2, TimeUnit.SECONDS);
System.out.println("Terminated within 2 s: " + done);`, n: R`The missing part, added here: «awaitTermination» blocks up to 2 s and returns **false** if bookings are still running (they will be: 20 one-second jobs on 4 threads take about 5 s).`, src: "H8-20", own: true },
    { c: R`} catch (InterruptedException e) {
    throw new RuntimeException(e);
}`, n: R`In «BookingaTicket.run()», an interrupt (e.g. from «shutdownNow()») is turned into a RuntimeException. Better: «Thread.currentThread().interrupt(); return;» so the pool sees the interrupt and the thread exits quietly.`, src: "H8-07", bug: true }
  ] },

{ id: "electricity", name: "ElectricityBill + BillCalculation", wk: "W8", file: "W8 · Lecture8PT/src/ElectricityBill.java", src: "Y8-02",
  img: "c-meter-readers", cap: R`Three clerks share a pile of meter readings; each hands back a sealed envelope with the bill, and the office opens them in house order.`,
  prompt: "Flat vector illustration of a utility office: a stack of ten electricity meter cards, three clerks with calculators, and a row of ten sealed envelopes lined up in order on a counter. Calm navy and teal palette, no text.",
  intro: R`Exercise 2 from Week 8: ten houses, one Callable each, results collected through a list of Futures.`,
  chunks: [
    { c: R`public class Electricity {
    private int houseID; private int unitUsed; private double ratePerUnit;
    public double totalBill() { return unitUsed * ratePerUnit; }
}`, n: R`Plain data class. Each task gets its **own** object and only reads it, so there is no shared mutable state to protect.`, src: "Y8-02" },
    { c: R`public class BillCalculation implements Callable<Double> {
    public Double call() throws Exception {
        double totalBill = electricity.totalBill();
        return totalBill;
    }
}`, n: R`A [[Callable|callable]] because we want a value back. «call()» returns the bill as a «Double».`, src: "H8-09" },
    { c: R`for (int i = 0; i < electricities.length; i++) {
    electricities[i] = new Electricity(i, i * 25, i * 1000);
}
ExecutorService executorService = Executors.newFixedThreadPool(2);`, n: R`Ten houses with made-up values (the exercise asks for random ones and a pool of **3**; this file uses 2, which is just as correct).`, src: "Y8-03" },
    { c: R`for (Electricity electricity : electricities) {
    futureList.add(executorService.submit(new BillCalculation(electricity)));
}`, n: R`Submit **all** tasks first and keep each [[Future|future]]. Nothing waits here, so both pool threads stay busy.`, src: "H8-13" },
    { c: R`for (int i = 0; i < futureList.size(); i++) {
    Future<Double> future = futureList.get(i);
    System.out.println("House ID: " + i + " | Total Bill: " + future.get());
}
executorService.shutdown();`, n: R`Then collect: «get()» waits for each result in list order, so the bills print in house order even if they finished in a different order. «shutdown()» at the end lets the JVM exit.`, src: "H8-14" }
  ] },

{ id: "travel", name: "TravelMain / TravelMain2 (invokeAll, invokeAny)", wk: "W8", file: "W8 · Lecture8PT/src/TravelMain2.java", src: "H8-16",
  img: "c-travel-quotes", cap: R`invokeAll: wait for every travel quote. invokeAny: take the first good quote and tell the other agents to stop.`,
  prompt: "Flat vector illustration of a traveller at a desk with five travel agents phoning in quotes; on one side the traveller collects all five quote cards, on the other side the traveller holds up one card while the other agents hang up. Calm navy and teal palette, no text.",
  intro: R`Five TravelCost Callables run two ways: «invokeAll» for every cost, «invokeAny» for one.`,
  chunks: [
    { c: R`List<Callable<Double>> tasks = new ArrayList<>();
tasks.add(new TravelCost(travelDetails1));
...
tasks.add(new TravelCost(travelDetails5));`, n: R`Both methods take a **collection of Callables**, not a single task.`, src: "H8-16" },
    { c: R`List<Future<Double>> futureList = service.invokeAll(tasks);
for (int i = 0; i < futureList.size(); i++) {
    Future future = futureList.get(i);
    System.out.println("Travel ID: " + i + " Total Cost: " + future.get());
}`, n: R`«invokeAll» blocks until **all five** are done, then returns their Futures in task order, so every «get()» here returns at once. (The raw «Future» type works but «Future<Double>» is cleaner.)`, src: "H8-17" },
    { c: R`Double result = service.invokeAny(tasks);
// invokeAny ... returns the result of firstly completing task
// rest of the tasks will be cancelled`, n: R`«invokeAny» returns **one** value: from the first task to finish **successfully** (a task that throws doesn't count), and cancels the others. Which trip you get can change from run to run.`, src: "H8-18" },
    { c: R`System.out.println("Total Cost = " + result);
// end of main: no service.shutdown()`, n: R`**Bug:** «TravelMain2» never shuts the pool down. Its two threads are non-daemon and wait for more work, so the program **never exits**. Add «service.shutdown()» after printing (TravelMain does).`, src: "H8-19", bug: true }
  ] },

{ id: "vthreads", name: "VirtualThread1–4", wk: "W8", file: "W8 · Lecture8PT/src/VirtualThread1.java … VirtualThread4.java", src: "H8-24",
  img: "c-name-badges", cap: R`Hand a temp worker their name badge before they walk onto the floor, not after: otherwise their first few jobs are signed by nobody.`,
  prompt: "Flat vector illustration of a supervisor handing a name badge to a temporary worker at the door of a busy warehouse, while another worker already on the floor wears a blank badge. Calm navy and teal palette, no text.",
  intro: R`Four short programs, one per way of starting a virtual thread. They also show a naming catch.`,
  chunks: [
    { c: R`Thread thread = Thread.ofVirtual().name("Virtual Thread").unstarted(() -> {
    for (int i = 0; i < 10; i++)
        System.out.println(Thread.currentThread().getName() + " - " + i);
});
thread.start();
thread.join();`, n: R`**1:** builder + «unstarted»: name set first, started later. «join()» matters: virtual threads are daemons, so without it main could end and the JVM exit before the loop prints.`, src: "N9-06" },
    { c: R`Thread thread = Thread.startVirtualThread(() -> { ...getName()... });
thread.setName("Virtual Thread 2");`, n: R`**2:** «startVirtualThread» starts it **immediately**, and virtual threads have an empty name by default. «setName» runs afterwards, so the first lines may print with no name: a race. Use the builder's «name()» before starting.`, src: "N9-05", bug: true },
    { c: R`ExecutorService service = Executors.newVirtualThreadPerTaskExecutor();
Future future = service.submit(() -> { ...getName()... });
future.get();
service.shutdown();`, n: R`**3:** one new virtual thread per submitted task. Here «getName()» prints an empty string. To name them, build the executor from a named factory: «Executors.newThreadPerTaskExecutor(Thread.ofVirtual().name("vt-", 0).factory())».`, src: "N9-07" },
    { c: R`Thread.Builder builder = Thread.ofVirtual().name("Virtual Thread 4");
Thread virtualThread = builder.start(() -> { ... });
virtualThread.join();`, n: R`**4:** keep the «Thread.Builder» in a variable and «start» from it. The builder can be reused to start more threads with the same settings.`, src: "N9-05" }
  ] },

{ id: "approval", name: "ManagerApproval + OrderDispatch", wk: "W9", file: "W9 · Lecture9PT/src/main/java/org/example/ManagerApproval.java", src: "N9-14",
  img: "c-sign-off", cap: R`The manager won't sign until three ticks are on the form. If one employee goes home sick without ticking, the manager waits all night.`,
  prompt: "Flat vector illustration of a manager at a desk with a sign-off form showing three tick boxes, two already ticked, looking at a clock while one empty desk sits nearby. Calm navy and teal palette, no text.",
  intro: R`Two CountDownLatch(3) programs: a manager waiting for three employees, and main waiting for three order checks.`,
  chunks: [
    { c: R`CountDownLatch latch = new CountDownLatch(3);`, n: R`The count is the number of signals to wait for: one per employee.`, src: "S9-03" },
    { c: R`Thread employee = new Thread(() -> {
    System.out.println(... + " started working on Task ");
    try { Thread.sleep(1000); }
    catch (InterruptedException e) { throw new RuntimeException(e); }
    System.out.println(... + " has completed the Task ");
    latch.countDown();
}, "Employee " + employeeid);`, n: R`Each employee works 1 s, then counts down. **Bug:** if the sleep is interrupted, the RuntimeException skips «countDown()», the count sticks at 1 or 2, and the manager waits forever. Put «countDown()» in a «finally».`, src: "S9-10", bug: true },
    { c: R`try {
    work();
} finally {
    latch.countDown();
}`, n: R`The safe shape: the signal is sent whether the work succeeded or not.`, src: "N9-16", own: true },
    { c: R`Thread manager = new Thread(() -> {
    latch.await();   // inside try/catch
    System.out.println(Thread.currentThread().getName() + " Approved the project");
}, "Manager");`, n: R`The waiter doesn't have to be main: any thread may «await()». The manager prints only after all three employees have counted down, whatever order they finish in.`, src: "N9-13" },
    { c: R`thread1.start(); thread2.start(); thread3.start();
latch.await();
System.out.println(" Order can be dispatched");`, n: R`«OrderDispatch»: main itself waits for availability (0.5 s), payment (0.8 s) and location (0.5 s) checks, so "dispatched" prints after about 0.8 s, the slowest check. Same missing-«finally» issue in each thread.`, src: "S9-04" }
  ] },

{ id: "racers", name: "Race + LapRacer", wk: "W9", file: "W9 · Lecture9PT/src/main/java/org/example/LapRacer.java", src: "N9-26",
  img: "c-lap-board", cap: R`After every lap the racers wait at the line until the slowest one comes in, then set off together on the next lap.`,
  prompt: "Flat vector illustration of a small running track with three runners: two waiting at a start line beside a lap counter showing 2, the third runner just arriving. Calm navy and teal palette, no text.",
  intro: R`Two CyclicBarrier programs: one meeting at the start line (with a barrier action), and one barrier reused for every lap.`,
  chunks: [
    { c: R`CyclicBarrier barrier = new CyclicBarrier(3, () -> {
    System.out.println("All the racers are ready to start the race");
});`, n: R`«Race»: 3 parties and a [[barrier action]]. The message prints **once**, on the last racer to arrive, before any of them is released.`, src: "S9-14" },
    { c: R`Thread.sleep(1000);
System.out.println(... + " is ready to start the race");
barrier.await();
System.out.println(... + " have started the race");`, n: R`No racer prints "started" until all three have printed "ready".`, src: "N9-22" },
    { c: R`int racerId = i;
int finalI = i;
int finalI1 = i;`, n: R`In «LapRacer», three copies of the same loop variable (IntelliJ's quick-fix added two). One effectively-final copy, «racerId», is all the lambda needs.`, src: "S9-16" },
    { c: R`barrier.await();   // start line
for (int lap = 1; lap <= 3; lap++) {
    Thread.sleep(finalI1 * 500);
    System.out.println(... + " completed the lap " + lap);
    barrier.await();   // waits until all threads reach the lap
    System.out.println(... + " moved to the next lap");
}`, n: R`One barrier, **four trips**: the start and three laps. It resets itself each time, which is what "cyclic" means. Racer 3 (1.5 s a lap) sets the pace; the others wait for it at every lap.`, src: "N9-26" },
    { c: R`} catch (InterruptedException e) { throw new RuntimeException(e); }
  catch (BrokenBarrierException e) { throw new RuntimeException(e); }`, n: R`«await()» throws both checked exceptions. If one racer were interrupted, the other two would get «BrokenBarrierException» instead of waiting forever.`, src: "N9-24" }
  ] },

{ id: "groupproject", name: "GroupProject (Phaser)", wk: "W9", file: "W9 · Lecture9PT/src/main/java/org/example/GroupProject.java", src: "N9-37",
  img: "c-group-project", cap: R`Four students collect data and make slides together; one leaves after the slides, and the other three carry on to the presentation without waiting for them.`,
  prompt: "Flat vector illustration of four students at a table with laptops and a slide deck; one student waving goodbye and leaving with a bag while the other three keep working toward a presentation screen. Calm navy and teal palette, no text.",
  intro: R`A Phaser with four parties, two shared phases, then one party leaving early.`,
  chunks: [
    { c: R`Phaser phaser = new Phaser(4);`, n: R`Four parties registered from the start, one per student thread.`, src: "N9-36" },
    { c: R`Thread.sleep(500);   // collecting data
phaser.arriveAndAwaitAdvance();
Thread.sleep(200);   // preparing slides
phaser.arriveAndAwaitAdvance();`, n: R`Phase 0 (data) and phase 1 (slides): «arriveAndAwaitAdvance» works like a barrier's «await()». No one starts the slides until all four have the data.`, src: "S9-26" },
    { c: R`if (studentId == 1) {
    phaser.arriveAndDeregister();
    System.out.println(Thread.currentThread().getName() + " is leaving");
}`, n: R`Student 1 arrives at phase 2 and **leaves**: registered parties drop to 3, so nobody will wait for them again. A CyclicBarrier can't do this.`, src: "N9-40" },
    { c: R`if (studentId != 1) {
    ... preparing for presentation ...
    phaser.arriveAndDeregister();
}`, n: R`The other three finish and deregister too. Parties reach 0, so the phaser terminates («isTerminated()» would be true). The «if (studentId != 1)» could just be the «else» of the block above.`, src: "N9-43" }
  ] },

{ id: "packageswap", name: "PackageDelivery (Exchanger)", wk: "W9", file: "W9 · Lecture9PT/src/main/java/org/example/PackageDelivery.java", src: "S9-38",
  img: "c-package-swap", cap: R`Two couriers meet halfway and swap parcels; the first to arrive waits for the other.`,
  prompt: "Flat vector illustration of two couriers meeting in the middle of a street, each handing the other a parcel at the same time, arrows showing the swap. Calm navy and teal palette, no text.",
  intro: R`The smallest Exchanger program: two workers swap String "packages".`,
  chunks: [
    { c: R`Exchanger<String> exchanger = new Exchanger();`, n: R`A raw «new Exchanger()» compiles with an unchecked warning; write «new Exchanger<>()».`, src: "S9-38" },
    { c: R`String package1 = "Package B";
String received = exchanger.exchange(package1);
System.out.println(Thread.currentThread().getName() + " received " + received);`, n: R`Worker 1 offers "Package B" and **blocks** until Worker 2 also calls «exchange». It then gets Worker 2's object.`, src: "N9-48" },
    { c: R`String package2 = "Package A";
String received = exchanger.exchange(package2);`, n: R`Worker 2 does the mirror image. Output: Worker 1 received Package A, Worker 2 received Package B (the print order may vary).`, src: "N9-49" },
    { c: R`String received = exchanger.exchange(package1, 3, TimeUnit.SECONDS);
// catch (TimeoutException e) { ... no partner came ... }`, n: R`If the partner might never come, use the timed version so the thread gives up instead of waiting forever.`, src: "N9-53", own: true }
  ] }
);

EXAM.push(
  { id: "x-latch-barrier", topic: "barrier", marks: 10, src: "N9-32", q: R`Explain CountDownLatch and CyclicBarrier. For each, describe how it works, its key methods and a suitable scenario, then compare them. Include short code for one of them.`,
    pts: [R`latch: one or more threads wait until a count reaches zero`, R`«new CountDownLatch(n)», «countDown()», «await()»`, R`any thread can count down`, R`latch can't be reset (one-shot)`, R`latch scenario: wait for services to initialise / start gun`,
      R`barrier: fixed set of threads wait for each other`, R`«new CyclicBarrier(n, action)», «await()»`, R`barrier action runs once per trip (last thread)`, R`barrier resets automatically (cyclic)`, R`barrier scenario: rounds / phases of a simulation`,
      R`broken barrier → BrokenBarrierException for all`, R`countDown() in finally`, R`latch: others wait; barrier: the same threads wait`, R`correct code with exception handling`] },
  { id: "x-phaser", topic: "phaser", marks: 8, src: "N9-34", q: R`What is a Phaser? Explain registration, the three arrival methods, phases and termination, and why a Phaser is needed when CountDownLatch and CyclicBarrier already exist.`,
    pts: [R`reusable barrier with numbered phases (from 0)`, R`parties can change: «register()», «bulkRegister(n)»`, R`«arrive()» doesn't wait`, R`«arriveAndAwaitAdvance()» waits for all`, R`«arriveAndDeregister()» arrives and leaves`,
      R`phase advances when all registered parties arrive`, R`«onAdvance()» controls termination`, R`terminates when parties reach 0 / forceTermination`, R`latch: one-shot, count can't grow`, R`barrier: fixed parties`, R`register before the thread uses it`, R`deregister in finally so the phase can't get stuck`] },
  { id: "x-exchanger", topic: "exchanger", marks: 6, src: "N9-56", q: R`Explain the Exchanger class with an example. When would you choose it over a BlockingQueue?`,
    pts: [R`two threads meet and swap objects`, R`«V exchange(V x)» blocks until a partner arrives`, R`timed «exchange(x, t, unit)» → TimeoutException`, R`swaps references, not copies`, R`reusable for repeated swaps`,
      R`example: producer/consumer buffer swap («buffer = exchange(buffer)»)`, R`BlockingQueue: one-way, stores items, many producers/consumers`, R`choose Exchanger for exactly two threads trading`] },
  { id: "x-collections", topic: "chm", marks: 12, src: "C10-17", q: R`Why are ordinary collections unsafe for multiple threads? Describe ConcurrentHashMap, ArrayBlockingQueue, ConcurrentLinkedQueue and CopyOnWriteArrayList: how each achieves thread safety and when to use it.`,
    pts: [R`HashMap/ArrayList: lost updates, corruption, ConcurrentModificationException`, R`check-then-act needs one atomic call`,
      R`CHM: lock-free reads`, R`CHM: CAS + lock on one bucket per write`, R`CHM: atomic «merge/compute/putIfAbsent»`, R`CHM: no nulls`,
      R`ABQ: bounded circular array, one lock, notEmpty/notFull`, R`ABQ: put/take block → backpressure`,
      R`CLQ: unbounded, lock-free (CAS), never blocks`, R`CLQ: no backpressure, size() is O(n)`,
      R`COW: every write copies the array`, R`COW: lock-free reads, snapshot iterators`, R`COW: read-mostly only`, R`a correct "which to use" example for each`] },
  { id: "x-vt-semaphore", topic: "vtdeep", marks: 8, src: "T9-03", q: R`Tutorial 9 scenario: 24 delivery checks each wait 250 ms for a service that allows 3 calls at once. Compare a 4-thread pool with one virtual thread per task, and show how a Semaphore keeps the service within its limit.`,
    pts: [R`pool of 4: 6 waves ≈ 1,500 ms`, R`virtual per task: ≈ 250 ms`, R`virtual threads unmount while waiting`, R`gain is scalability, not speed`, R`CPU-bound work gets no gain`,
      R`«new Semaphore(3)»`, R`acquire before try, release in finally`, R`3 permits → 8 waves ≈ 2,000 ms`, R`change permits, not thread count, when the limit changes`, R`join/close the executor (virtual threads are daemons)`] }
);
