/* Lesson content. Markup inside strings: «code», [[word]] or [[label|word-key]] for dotted words, **bold**.
   src = page references ("P2-14" = deck P2, page 14). k = layer: idea, pic, java, code, chk, trap, flag.
   lv = levels the point shows at: s = Simple, l = Lecture, x = Exam (default: all three).
   setup = optional "The situation" box above a block: the scenario a tutorial/program block depends on, so it reads without the PDF.
   why = optional "Why it matters" line under a block.
   Glossary words are dotted automatically (first use per block, app.js autolink); [[word]] is only needed for a different label or key.
   img = picture slot (img/<img>.webp). Until the file exists the page shows an empty frame with its name and prompt. */
const R = String.raw;

const WEEKS = {
  W1: "Week 1 · Threads", W2: "Week 2 · Synchronization", W3: "Week 3 · Life cycle & monitors",
  W4: "Week 4–5 · Readers-writers & semaphores", W6: "Week 6–7 · Executors & Futures", W8: "Week 8 · Virtual threads"
};

/* s = short label used on page buttons. n = page count (the slides/ folder has one image per page). */
const DECKS = {
  I1: { name: "Week 1 · Introduction to Threads", s: "W1 Threads", n: 14 },
  T1: { name: "Week 1 · Tutorial 1", s: "W1 Tutorial", n: 4 },
  S2: { name: "Week 2 · Synchronization", s: "W2 Sync", n: 26 },
  P2: { name: "Week 2 · Lecture 02: Thread Priority and Synchronization", s: "L02", n: 45 },
  Q2: { name: "Week 2 · Synchronisation revision Q&A", s: "W2 Q&A", n: 16 },
  T2: { name: "Week 2 · Tutorial (thread synchronization)", s: "W2 Tutorial", n: 4 },
  U2: { name: "Week 2 · Tutorial 2 (message producer-consumer)", s: "W2 Tut 2", n: 2 },
  L3: { name: "Week 3 · Lecture 03: Life-Cycle, Monitors & Patterns", s: "L03", n: 51 },
  Q3: { name: "Week 3 · Lecture 03 exam questions & marking", s: "W3 Q&A", n: 39 },
  C3: { name: "Week 3 · Thread Life Cycle notes", s: "W3 Life cycle", n: 6 },
  T3: { name: "Week 3 · Tutorial", s: "W3 Tutorial", n: 12 },
  S4: { name: "Week 4 · Semaphore notes", s: "W4 Semaphore", n: 48 },
  V4: { name: "Week 4 · Lecture 04: Semaphore (V2)", s: "L04", n: 37 },
  X4: { name: "Week 4 · Semaphore examination questions", s: "W4 Exam Qs", n: 20 },
  K4: { name: "Week 4 · Semaphore tutorial tasks", s: "W4 Sem tasks", n: 9 },
  T4: { name: "Week 4 · Tutorial 4", s: "W4 Tutorial", n: 3 },
  P4: { name: "Week 4 · Wednesday programs", s: "W4 Programs", n: 11 },
  A4: { name: "Week 4 · Lecture activity", s: "W4 Activity", n: 3 },
  A5: { name: "Week 5 · Lecture activity (car park)", s: "W5 Activity", n: 4 },
  T5: { name: "Week 5 · Tutorial (readers-writers & semaphores)", s: "W5 Tutorial", n: 10 },
  N5: { name: "Week 5–6 · Java Executors and Thread Pools notes", s: "Exec notes", n: 43 },
  E6: { name: "Week 6 · Executors and Thread Pools", s: "W6 Executors", n: 11 },
  J6: { name: "Week 6 · Executors exam questions", s: "W6 Exam Qs", n: 8 },
  P6: { name: "Week 6 · Wednesday programs", s: "W6 Programs", n: 9 },
  T6: { name: "Week 6 · Tutorial (semaphores)", s: "W6 Tutorial", n: 6 },
  F7: { name: "Week 7 · Callable and Future in Java", s: "W7 Future", n: 13 },
  E7: { name: "Week 7 · Executor Framework and Callable Future", s: "W7 Executors", n: 10 },
  T7: { name: "Week 7 · Tutorial 7 (Executors)", s: "W7 Tutorial", n: 6 },
  V8: { name: "Week 8 · Java Virtual Threads", s: "W8 Virtual", n: 17 },
  R8: { name: "Week 8 · ThreadPoolExecutors and Virtual Threads", s: "W8 TPE+VT", n: 10 },
  T8: { name: "Week 8 · Tutorial", s: "W8 Tutorial", n: 5 }
};

/* Pages with a mistake. The note shows above the page in the viewer and the thumbnail gets a "!" badge. */
const FLAGS = {
  "P2-07": R`The table says a WAITING thread leaves only through «notify()»/«notifyAll()». A thread waiting in «join()» leaves when the other thread **finishes**, and any waiting thread also leaves if it is **interrupted**. TIMED_WAITING ends when the time runs out **or** earlier on notify, interrupt or the joined thread finishing.`,
  "P2-09": R`The WAITING and TIMED_WAITING paragraphs start with a sentence copied from RUNNABLE ("A thread moves from NEW to RUNNABLE…"). Ignore that sentence. TIMED_WAITING comes from the **timed** versions only: «sleep(ms)», «wait(ms)», «join(ms)». Plain «wait()» and «join()» give WAITING.`,
  "P2-10": R`It says a thread becomes TERMINATED "when stop() is called". «stop()» is deprecated and on Java 20+ it just throws «UnsupportedOperationException». A thread terminates when «run()» returns or throws an uncaught exception.`,
  "S4-04": R`The paragraph has the direction backwards: it says a thread "sends" a signal with «acquire()» and "receives" it with «release()». It is the other way round, as the code below it shows: the sender calls «release()» (permits go up) and the receiver calls «acquire()» (waits for a permit).`,
  "N5-11": R`It says a fixed pool's threads are "created at startup". A «ThreadPoolExecutor» creates core threads **lazily**, one per submitted task, until it reaches the core size. Call «prestartAllCoreThreads()» (used in Tutorial 8) to create them up front.`,
  "R8-07": R`«Thread.builder().virtual()» does not exist in Java. Use «Thread.ofVirtual().name("VT-1").start(task)», «Thread.ofVirtual().unstarted(task)» or «Thread.startVirtualThread(task)» (see the W8 Virtual Threads notes, page 3).`
};

const LESSONS = [
/* ───────────── Week 1 ───────────── */
{ id: "why", wk: "W1", title: "Concurrency, parallelism, processes and threads",
  img: "w1-kitchen", cap: R`One cook switching between three pans is **concurrency**. Three cooks each at their own pan is **parallelism**.`,
  prompt: "Flat vector illustration, split panel: left a single chef juggling three frying pans on one stove with motion arcs; right three chefs each cooking at their own stove at the same time. Clean white background, navy and teal accents, no text.",
  key: R`Concurrency = many tasks **in progress** at once (they take turns). Parallelism = many tasks **running at the same instant** (needs several cores).`,
  anchors: ["one core can be concurrent", "threads share the heap", "order is nondeterministic"],
  slides: "P2-02 I1-01 T1-01",
  pts: [
    { k: "idea", src: "I1-01", t: R`A [[thread]] is a worker inside your program. The program (the [[process]]) is the factory; threads are the workers who can do different jobs at the same time.` },
    { k: "pic", src: "P2-02", t: R`On **one CPU core** the scheduler gives each thread a tiny slice of time (a [[quantum|time slice]]) and switches between them so fast it looks simultaneous. The lecture calls this "fake concurrency", but the better name is **concurrency through interleaving**.` },
    { k: "pic", src: "P2-02", t: R`With **two or more cores**, two threads can execute instructions at exactly the same instant. That is "true concurrency", which is really [[parallelism]].` },
    { dup: true, k: "idea", lv: "lx", src: "P2-02", extra: true, t: R`Concurrency does **not** need more than one processor: on a single core, threads simply take turns. It was invented for single-core machines. Parallelism is just one way concurrency can run, when the hardware has several cores.` },
    { k: "java", lv: "lx", src: "I1-07", extra: true, t: R`A [[process]] has its own memory and resources. Threads inside one process **share** the heap, the code and open files; each thread only gets its **own stack** and program counter. That is why threads are called "lightweight": creating one and [[switching|context switch]] between them is much cheaper than for processes.` },
    { k: "java", src: "I1-07", t: R`Every Java program already has one thread: «main». «Thread.currentThread().getName()» inside «main()» prints «main».` },
    { k: "trap", src: "I1-08", t: R`The order in which threads run is **nondeterministic**: the OS scheduler decides. Starting threads in order (Worker-0, Worker-1, …) does not mean they print in that order, and two runs of the same program can differ.` },
    { k: "chk", src: "T1-01", q: R`Tutorial 1 Q1: a single-core CPU switches between three runnable threads. Concurrency, parallelism or both?`, a: R`**Concurrency only.** One core can run one instruction stream at a time, so the threads interleave. Nothing runs at the same instant.` },
    { k: "chk", lv: "lx", src: "T1-01", q: R`A four-core computer runs eight threads; some are waiting while others execute. Which is it?`, a: R`**Both.** Up to four threads run at the same instant on four cores (parallelism), and the eight threads also take turns on those cores (concurrency).` }
  ] },

{ id: "create", wk: "W1", title: "Creating and starting threads",
  img: "w1-start-run", cap: R`«start()» hires a new worker for the job. «run()» does the job yourself, so nothing runs alongside you.`,
  prompt: "Flat vector illustration of a manager handing a job card to a new worker who walks off to a separate desk (labelled with a play icon), contrasted with the same manager doing the job alone at their own desk. Friendly office scene, navy and teal palette, no text.",
  key: R`Put the work in «run()» but launch it with «start()». Calling «run()» directly runs it on the current thread: no new thread, no concurrency.`,
  anchors: ["extends Thread", "implements Runnable (preferred)", "lambda", "start() once only"],
  slides: "I1-02 I1-04 I1-06 P2-03 P2-04 T1-01",
  play: "life",
  pts: [
    { k: "idea", src: "I1-01", t: R`«new Thread()» on its own makes a worker with no job: it starts and stops at once. You give it a job in one of two ways: subclass «Thread» and override «run()», or hand it a «Runnable».` },
    { k: "java", src: "P2-03", t: R`The four ways on the slides: · **extend Thread**: «class MyThread extends Thread { public void run() {…} }» then «new MyThread().start()» · **implement Runnable**: «new Thread(new MyRunnable(), "Thread-02").start()» · **lambda** (Java 8+): «new Thread(() -> {…}, "Thread-03")» · **anonymous class** of either «Thread» or «Runnable».` },
    { k: "idea", src: "P2-04", t: R`Why [[runnable]] is preferred: Java has single inheritance, so a class that extends «Thread» cannot extend anything else; it separates the **task** from the **thread** that runs it; and the same «Runnable» can be handed to an [[ExecutorService|executorservice]] later.` },
    { k: "pic", src: "I1-05", t: R`Runnables suit [[thread pools|thread pool]]: tasks wait in a queue like customers at a coffee shop, and whichever thread (barista) is free takes the next one.` },
    { k: "trap", src: "I1-06", t: R`«t.run()» is just an ordinary method call. It runs on the calling thread (usually «main»), one after another. Only «t.start()» asks the JVM for a new thread, which then calls «run()» for you.` },
    { k: "trap", lv: "lx", src: "P2-44", extra: true, t: R`«start()» can be called **once** per Thread object. A second «start()» throws «IllegalThreadStateException», even after the thread has finished. To run the job again, create a new Thread.` },
    { k: "code", lv: "lx", src: "I1-03", t: R`In the counting example, «main» prints "Main program continues..." immediately, while the new thread prints Count 1 to 5 a second apart. Main does not wait unless you call «join()».` },
    { k: "chk", src: "T1-02", q: R`Tutorial 1 Q4: «MyThread.run()» prints «Thread.currentThread().getName()». What is printed with «t1.start()», and what with «t1.run()»?`, a: R`With «start()»: a new thread's name such as «Thread-0». With «run()»: «main», because the method ran on the main thread and no new thread was created.` },
    { k: "chk", lv: "lx", src: "T1-02", q: R`Tutorial 1 Q5: t1 prints A:1–5 and t2 prints B:1–5. Will the output always be all the A lines then all the B lines?`, a: R`No. The scheduler may interleave them, e.g. «A:1, B:1, A:2, A:3, B:2…». Each thread's own lines stay in order, but the mix between threads changes from run to run.` }
  ] },

{ id: "manage", wk: "W1", title: "Names, sleep, join, interrupt and daemon threads",
  img: "w1-daemon", cap: R`Daemon threads are the night cleaners: when the last office worker goes home, the building closes, whether they've finished or not.`,
  prompt: "Flat vector illustration of an office building at dusk: office workers leaving through the front door while cleaners with mops inside fade out as the lights switch off. Calm navy and teal palette, no text.",
  key: R`Name threads to debug them, «sleep()» and «join()» to wait, «interrupt()» to ask a thread to stop, and «setDaemon(true)» (before «start()») for background helpers the JVM won't wait for.`,
  anchors: ["sleep(ms) → TIMED_WAITING", "join() waits for a thread", "never stop()", "setDaemon before start"],
  slides: "I1-07 I1-08 I1-09 I1-10 P2-06 P2-07",
  pts: [
    { k: "java", src: "I1-07", t: R`Name a thread with «new Thread(task, "Task Worker")» or «setName(…)». Read it back with «getName()». Inside any code, «Thread.currentThread()» tells you which thread is running it.` },
    { k: "java", src: "I1-08", t: R`«Thread.sleep(3000)» pauses the **current** thread for 3000 ms (3 seconds). It throws the checked «InterruptedException», so it needs a «try/catch» (or «throws»).` },
    { dup: true, k: "idea", src: "I1-08", t: R`Why the catch? Another thread can [[interrupt]] a sleeping thread to wake it early. Java makes you decide what to do when that happens.` },
    { k: "trap", lv: "lx", src: "L3-48", t: R`Don't swallow the interrupt. When you catch «InterruptedException», Java has already cleared the thread's "interrupted" flag. So in the catch block either stop the thread, or call «Thread.currentThread().interrupt()» to set the flag again, so the methods that called yours can still see that someone asked the thread to stop.` },
    { k: "java", src: "Q3-15", extra: true, t: R`«t.join()» makes the **calling** thread wait until «t» finishes. «t.join(2000)» waits at most 2 seconds. Use it when main must print a final result after workers are done.` },
    { k: "trap", src: "I1-09", t: R`Never use «Thread.stop()» (or «suspend()»/«resume()»): it kills a thread mid-work and can leave shared data half-updated. Stop **cooperatively**: the worker checks a flag (or its interrupt status) and exits on its own.` },
    { k: "java", lv: "lx", src: "L3-49", t: R`A cooperative stop flag must be visible across threads: «private volatile boolean running = true;» with «while (running) {…}» in the worker and «running = false» in «shutdown()». The Week 1 example uses «synchronized» getters and setters for the same reason.` },
    { k: "idea", src: "P2-06", t: R`A [[daemon thread]] is a background helper (monitoring, cleanup, logging). The JVM keeps running while **any non-daemon (user) thread** is alive, but it does **not** wait for daemon threads; they are cut off when the JVM exits.` },
    { k: "java", src: "P2-07", t: R`«t.setDaemon(true)» must be called **before** «t.start()», otherwise it throws «IllegalThreadStateException». Check with «isDaemon()». Never use a daemon for work that must finish, like saving data or a payment.` },
    { k: "code", lv: "lx", src: "I1-10", t: R`In your Week 1 «CreateConcurrency» program all three task threads are daemons. «main» starts them and ends straight away, so the JVM may exit before they print anything.` },
    { k: "chk", lv: "lx", src: "P2-07", q: R`Main starts one normal thread that runs 5 seconds and one daemon that loops forever, then main returns. When does the program end?`, a: R`After about 5 seconds, when the normal thread finishes. The JVM waits for the live **non-daemon** thread, then exits and the daemon is stopped mid-loop.` }
  ] },

{ id: "priority", wk: "W1", title: "Thread priority and scheduling",
  img: "w1-priority", cap: R`Priority is a polite request to the scheduler, like a "priority" sticker on a parcel: it may move faster, but nothing is promised.`,
  prompt: "Flat vector illustration of parcels on a conveyor belt, some with a star sticker moving slightly ahead, but mixed in with plain parcels; a scheduler robot sorting them. Navy and teal palette, no text.",
  key: R`Priorities run from 1 to 10 (default 5). A higher priority **may** get more CPU time, but it never guarantees order, who runs first or who finishes first.`,
  anchors: ["MIN 1 · NORM 5 · MAX 10", "a hint, not a rule", "preemptive + round robin"],
  slides: "P2-04 P2-05 P2-06 L3-02 L3-03",
  pts: [
    { k: "java", src: "P2-04", t: R`Set it with «t.setPriority(n)» where n is 1–10. Constants: «Thread.MIN_PRIORITY» = 1, «Thread.NORM_PRIORITY» = 5, «Thread.MAX_PRIORITY» = 10. A new thread starts with its creator's priority (5 for threads made by main).` },
    { k: "idea", src: "P2-05", t: R`When several threads are [[runnable]], the scheduler **may** prefer higher-priority ones. How much depends on the JVM and the operating system; Java promises no percentage of CPU time.` },
    { k: "trap", src: "P2-05", t: R`A high-priority thread does not necessarily run first or finish first, and lower-priority threads can run before or between it. Never use priority to make a program correct; use synchronization.` },
    { k: "pic", lv: "lx", src: "P2-05", t: R`[[Preemptive scheduling|preemptive scheduling]]: the scheduler can interrupt a running thread to give the CPU to another (e.g. higher-priority) thread. **Round robin**: runnable threads take turns, each for a fixed [[time slice]].` },
    { k: "code", lv: "lx", src: "P2-06", t: R`The ThreadPriority demo starts 10 threads with priorities 1–10. Run it twice: the output order changes, and the priority-10 thread is not reliably first.` },
    { k: "chk", src: "L3-03", q: R`Thread A has priority 10 and thread B has priority 1. Both are started at the same time. Is A guaranteed to finish first?`, a: R`No. A may get more scheduling preference, but the OS can still run B first or interleave them. Priority is only a hint.` }
  ] },

/* ───────────── Week 2 ───────────── */
{ id: "race", wk: "W2", title: "Race conditions and synchronized",
  img: "w2-bathroom-key", cap: R`One bathroom, one key. Whoever holds the key goes in; everyone else waits outside until it is handed back.`,
  prompt: "Flat vector illustration of a single bathroom door with a large key on a hook, one person entering with the key while three people queue patiently outside. Light, friendly, navy and teal palette, no text.",
  key: R`«count++» is three steps (read, add, write), so two threads can lose an update. «synchronized» makes the steps one indivisible unit by letting only one thread hold the object's lock.`,
  anchors: ["read-modify-write", "lost update", "4 forms of synchronized", "lock = this or Class"],
  slides: "P2-13 P2-14 P2-15 P2-16 S2-02 S2-04 S2-05 S2-09 S2-10",
  play: "race",
  pts: [
    { k: "idea", src: "P2-13", t: R`A [[race condition]] happens when threads share data, at least one writes to it, and the result depends on the timing. Like two people booking the last concert ticket at the same moment.` },
    { k: "pic", src: "P2-13", t: R`Why two threads lose updates: «this.count += value» looks like one step but the CPU does three: 1. read «count» · 2. add «value» · 3. write the result back. Now let threads A and B both add 1 when «count» is 0: A reads 0, B reads 0, A writes 1, B writes 1. Two increments ran, but the final value is 1, not 2. This is a **lost update**.` },
    { k: "java", src: "P2-14", t: R`Add «synchronized» and the whole method becomes [[atomic]]: «public synchronized void add(int value) { count += value; }». The [[critical section]] can only be inside one thread at a time.` },
    { k: "java", src: "P2-14", t: R`The four forms: · **instance method**: locks «this» · **static method**: locks «ClassName.class» · **instance block** «synchronized (obj) {…}»: locks any object you choose · **static block** «synchronized (ClassName.class) {…}»: locks the class.` },
    { k: "pic", src: "P2-15", t: R`The lock belongs to the **object**, not the method. If Thread A is inside «add()», Thread B cannot enter «subtract()» or «getCount()» on the **same** object. Three Counter objects have three separate locks, so threads using different objects don't block each other.` },
    { k: "pic", lv: "lx", src: "P2-15", t: R`Static synchronized methods lock the one «Class» object. Even with 100 instances, only one thread at a time can run any static synchronized method of that class.` },
    { k: "java", lv: "lx", src: "P2-15", t: R`A [[synchronized block]] can lock just the part that touches shared data («synchronized (this) { count += value; }») while the printing before and after runs freely. Smaller critical sections = less waiting.` },
    { k: "code", src: "S2-10", t: R`Two threads each call «increment()» 10,000 times. Without «synchronized» the total is usually **less than 20,000**; with it, always exactly 20,000.` },
    { k: "trap", lv: "lx", src: "P2-44", extra: true, t: R`Synchronize **every** access, reads too. A synchronized setter with an unsynchronized getter can let a reader see a stale or half-updated value.` },
    { k: "chk", src: "T1-03", q: R`Tutorial 1 Q6: there is one ticket left. Thread A and Thread B both run "check that a ticket is available, then book it". What can go wrong, and what is the fix?`, a: R`Both can see «available == 1» before either has booked, so both book and the count goes to −1 (the shared resource is the ticket count). Make **check-and-book** one atomic step: put both inside one «synchronized» method or block.` },
    { dup: true, k: "chk", lv: "lx", src: "Q2-01", q: R`Name the lock object used by each of the four forms of «synchronized».`, a: R`A synchronized **instance method** locks «this» (the object it was called on). A **static method** locks «ClassName.class». An **instance block** «synchronized (x) {…}» locks whatever object x you put in the brackets (often «this» or a private lock object). A **static block** locks «ClassName.class».` }
  ] },

{ id: "visibility", wk: "W2", title: "Reentrancy, visibility and volatile",
  img: "w2-whiteboard", cap: R`Without synchronization each thread may read its own old copy, like a colleague reading yesterday's notes instead of the shared whiteboard.`,
  prompt: "Flat vector illustration: two workers at desks each with a small notepad, and a large shared whiteboard; one worker updates the whiteboard while the other still reads an outdated notepad. Navy and teal palette, no text.",
  key: R`«synchronized» gives **mutual exclusion + visibility**. «volatile» gives **visibility only**: fine for a stop flag, wrong for «count++».`,
  anchors: ["reentrant = lock counter", "happens-before", "volatile ≠ atomic", "AtomicInteger"],
  slides: "P2-16 P2-17 P2-18 P2-19 P2-40 P2-41 P2-42",
  pts: [
    { k: "idea", src: "P2-16", t: R`[[reentrant]]: a thread that already holds a lock can enter another block guarded by the **same** lock without blocking itself. Like holding a master key: you can go back through a door you've already unlocked.` },
    { k: "java", src: "P2-17", t: R`Java keeps a **lock counter**. Each re-entry adds 1, each exit takes 1 away, and the lock is released only at 0. So a synchronized «outerMethod()» can call synchronized «innerMethod()», and a synchronized recursive method works. Without reentrancy the thread would deadlock itself.` },
    { k: "pic", src: "P2-18", t: R`A second, separate problem: each CPU core keeps its own fast copy (a cache) of values it uses. Thread A on core 1 writes «count = 1» into its cache; Thread B on core 2 still reads 0 from its own cache. B is not racing A, it just can't **see** A's write yet. That is a **visibility** problem.` },
    { k: "java", src: "P2-19", t: R`How «synchronized» fixes visibility: **leaving** a synchronized block writes the thread's changes out to main memory; **entering** one re-reads from main memory. So when A unlocks and B later locks the same object, A's unlock [[happens-before]] B's lock, and B is guaranteed to see everything A wrote.` },
    { k: "java", src: "P2-19", t: R`[[volatile]] makes every read and write of one variable go to main memory, so a change is visible at once. It does **not** lock anything: «private volatile boolean stopRequested» is enough for a stop flag, but «volatile int count; count++» is still a race.` },
    { k: "java", lv: "lx", src: "P2-41", t: R`Which tool for which job: · a simple on/off flag or status that one thread sets and others read: «volatile» · a counter several threads add to: «synchronized», or [[AtomicInteger|atomicinteger]] with «count.incrementAndGet()» (no lock needed) · several fields that must change together: «synchronized» · data read far more often than written: «ReentrantReadWriteLock».` },
    { k: "java", lv: "x", src: "P2-42", t: R`The double-checked locking Singleton creates one shared object only when it is first needed, and does it safely. Declare «private static volatile Singleton instance;». In «getInstance()»: if «instance» is null, lock «Singleton.class», check null **again** (another thread may have created it while you waited), then create it. Without «volatile», another thread could get a reference to an object whose constructor hasn't finished (a **partially constructed** object).` },
    { k: "code", lv: "lx", src: "P2-40", t: R`Your Week 2 «VolatileVariable» program: a thread loops «while (running)», main sleeps 1 s then sets «running = false». Because «running» is «volatile», the loop sees the change and stops.` },
    { dup: true, k: "chk", src: "P2-19", q: R`Why is «private volatile int count; void inc() { count++; }» still unsafe?`, a: R`«volatile» only makes each read and write visible. «count++» is read, add, write: two threads can still read the same value and lose an update. Use «synchronized» or «AtomicInteger».` },
    { k: "chk", lv: "x", src: "Q3-09", q: R`Give three happens-before rules.`, a: R`**Program order**: earlier statements in a thread happen-before later ones. **Monitor lock**: an unlock happens-before every later lock of the same monitor. **Volatile**: a write to a volatile variable happens-before every later read of it. (Also: «start()» happens-before the new thread's actions; a thread's actions happen-before another thread's «join()» returns.)` }
  ] },

{ id: "lockchoice", wk: "W2", title: "Choosing locks well, and the limits of synchronized",
  img: "w2-tollbooth", cap: R`A lock is a tollbooth. The longer each car stops, the longer the queue, so do only the paying at the booth.`,
  prompt: "Flat vector illustration of a highway tollbooth with a short queue of cars; one car pays quickly while others wait. Simple, navy and teal palette, no text.",
  key: R`Lock on a **private final** object, keep critical sections short, and when «synchronized» can't do the job reach for ReadWriteLock, fair ReentrantLock, «tryLock(timeout)» or Semaphore(N).`,
  anchors: ["never lock on String/Integer", "fine-grained locks", "no timeout · no fairness", "1 or unlimited, never N"],
  slides: "P2-20 P2-21 P2-35 P2-36 P2-37 P2-38 P2-39 P2-40",
  pts: [
    { k: "trap", src: "P2-20", t: R`Don't lock on **String literals**: Java keeps one shared copy of each literal text (it is "interned"), so «"Alice"» in your code and «"Alice"» in unrelated code are the same object, and you end up sharing a lock with strangers. Don't lock on **boxed numbers** either: «Integer» values from −128 to 127 are cached and shared, larger ones aren't, so the behaviour changes with the number.` },
    { k: "trap", src: "P2-21", t: R`Don't lock on a **public** object. Any outside code can lock it too, for example «synchronized (example.lock) { Thread.sleep(60000); }», and then your class's own methods are frozen for a minute waiting for that lock.` },
    { k: "java", src: "P2-21", t: R`Safe choices: «this» (for classes you control), «ClassName.class» for static data, or best: «private final Object lock = new Object();» that nobody else can see.` },
    { k: "pic", lv: "lx", src: "P2-35", t: R`[[fine-grained locking]]: give independent data its own lock, e.g. «balanceLock» and «nameLock» in a bank account. Deposits no longer wait for a name change.` },
    { k: "idea", lv: "lx", src: "P2-37", t: R`Performance tips: · keep only the part that touches shared data inside the lock (if a method updates a balance and then sends a slow 3-second e-mail, lock the update, not the e-mail) · don't take the lock 1000 times inside a loop when once around the loop will do · never hold a lock while doing I/O (files, network) · don't synchronize data that isn't shared.` },
    { k: "java", src: "P2-38", t: R`Four limitations of «synchronized», and what to use instead: · readers block other readers, even though reading together is safe: use «ReentrantReadWriteLock» · no fairness (waiting threads aren't served in order): use «new ReentrantLock(true)» · no way to give up after waiting a while: use «lock.tryLock(5, TimeUnit.SECONDS)» · it allows exactly 1 thread, never "up to 3": use «new Semaphore(3)».` },
    { dup: true, k: "chk", src: "P2-20", q: R`A method does «synchronized (username) {…}» where «username» is a String. Why is that dangerous?`, a: R`String literals are interned, so every «"Alice"» is the same object. Unrelated threads (or libraries) locking on the same text share one lock and block each other unexpectedly. Use a private final lock object.` },
    { k: "chk", lv: "lx", src: "Q2-03", q: R`A car park has exactly 3 spaces. Why can't «synchronized» model it, and what should you use?`, a: R`«synchronized» lets in either one thread or (without it) unlimited threads. To let in exactly 3 at a time use «Semaphore spaces = new Semaphore(3)» with «acquire()» / «release()».` }
  ] },

/* ───────────── Week 3 ───────────── */
{ id: "states", wk: "W3", title: "The six thread states", diagram: "states",
  img: "slide-lifecycle", cap: R`The life-cycle diagram from your Week 3 folder. RUNNABLE covers both "ready" and "running".`, own: true,
  key: R`NEW → (start) → RUNNABLE ⇄ BLOCKED / WAITING / TIMED_WAITING → TERMINATED. BLOCKED = waiting for a **lock**; WAITING = waiting for **another thread**; TIMED_WAITING = the same with a **time limit**.`,
  anchors: ["NEW · RUNNABLE · BLOCKED", "WAITING · TIMED_WAITING · TERMINATED", "getState()", "sleep keeps the lock"],
  slides: "P2-07 P2-08 P2-09 P2-10 L3-27 C3-02 C3-03",
  play: "life",
  pts: [
    { k: "java", src: "P2-07", t: R`**NEW**: «new Thread(…)» made, «start()» not yet called. **RUNNABLE**: after «start()»; ready **or** actually running (Java doesn't separate the two).` },
    { k: "java", src: "P2-09", t: R`**BLOCKED**: tried to enter a «synchronized» block/method whose lock another thread holds. Goes back to RUNNABLE when it gets the lock.` },
    { k: "java", src: "L3-27", t: R`**WAITING**: «obj.wait()» (until «notify»/«notifyAll») or «t.join()» (until t ends), with no time limit. **TIMED_WAITING**: «Thread.sleep(ms)», «wait(ms)», «join(ms)»; returns when time is up or earlier.` },
    { k: "java", src: "P2-10", t: R`**TERMINATED**: «run()» has returned (or thrown). A terminated thread can **never** be restarted.` },
    { k: "pic", src: "L3-27", t: R`How a thread moves between states: · NEW to RUNNABLE: «start()» is called · RUNNABLE to BLOCKED: it tries to enter a synchronized block whose lock is held · BLOCKED to RUNNABLE: it gets the lock · RUNNABLE to WAITING: it calls «wait()» or «join()» · WAITING to RUNNABLE: it is notified, or the thread it joined finishes · RUNNABLE to TIMED_WAITING: «sleep(t)», «wait(t)» or «join(t)» · RUNNABLE to TERMINATED: «run()» ends.` },
    { k: "trap", src: "P2-43", t: R`«sleep()» **keeps** any lock the thread holds; «wait()» **releases** it. So sleeping inside «synchronized» makes everyone else BLOCKED for the whole sleep.` },
    { k: "trap", lv: "lx", src: "Q3-12", t: R`After «notify()», the woken thread is not RUNNABLE straight away: it must win the lock back first, so it shows as **BLOCKED** until the notifier leaves the synchronized block.` },
    { k: "code", lv: "lx", src: "P2-10", t: R`The ThreadLifeCycle demo prints NEW, RUNNABLE, TIMED_WAITING (during «sleep(2000)»), WAITING (inside «lock.wait()»), then TERMINATED after «notify()» and «join()». Use «t.getState()» to see it.` },
    { k: "chk", src: "Q2-01", q: R`Which state is a thread in during «Thread.sleep(1000)»? During «lock.wait()»? While trying to enter a synchronized block someone else holds?`, a: R`TIMED_WAITING; WAITING; BLOCKED.` },
    { k: "chk", lv: "lx", src: "Q2-01", q: R`How does a thread leave TIMED_WAITING?`, a: R`When the time runs out, or earlier if it is interrupted, notified (for «wait(t)») or the joined thread finishes (for «join(t)»). It returns to RUNNABLE (via BLOCKED if it must re-acquire a lock).` }
  ] },

{ id: "waitnotify", wk: "W3", title: "Monitors: wait(), notify() and the single-slot mailbox",
  img: "w3-mailbox", cap: R`A mailbox with room for one letter. The postman waits while it's full; the reader waits while it's empty.`,
  prompt: "Flat vector illustration of a single-slot mailbox on a post: a postman waiting with a letter on one side, a resident waiting on the other, a small bell above the mailbox. Navy and teal palette, no text.",
  key: R`Inside «synchronized», «wait()» releases the lock and sleeps until notified; always re-check the condition in a **while** loop, then «notifyAll()» after changing state.`,
  anchors: ["wait releases the lock", "while, not if", "notifyAll is safer", "IllegalMonitorStateException"],
  slides: "P2-21 P2-22 P2-23 P2-24 P2-25 P2-27 L3-10 L3-11",
  play: "pc",
  pts: [
    { k: "idea", src: "P2-21", t: R`The single-slot [[producer-consumer]]: the producer must wait if the mailbox is full, the consumer must wait if it's empty, and only one thread may touch it at a time.` },
    { k: "java", src: "P2-22", t: R`When a thread calls «wait()»: 1. it **releases** the lock · 2. goes to WAITING · 3. waits for «notify()»/«notifyAll()» · 4. wakes and must **re-acquire** the lock before continuing.` },
    { k: "java", src: "P2-23", t: R`«notify()» wakes **one** arbitrary waiter (you can't choose). «notifyAll()» wakes **all**; they compete for the lock, one wins and the rest go BLOCKED. Prefer «notifyAll()» unless every waiter is interchangeable.` },
    { k: "trap", src: "L3-11", t: R`Always «while (!condition) wait();», never «if». A thread can wake with no notify (a [[spurious wakeup]]), and another thread may have used up the item before this one got the lock back.` },
    { k: "trap", src: "P2-27", t: R`«wait()»/«notify()» must be called while holding **that object's** lock («synchronized (lock) { lock.wait(); }»). Otherwise Java throws «IllegalMonitorStateException».` },
    { k: "pic", lv: "lx", src: "Q3-12", t: R`A [[monitor]] = lock + wait set. Threads trying to enter wait in the **entry set** (BLOCKED). Threads that called «wait()» sit in the **wait set** (WAITING). «notify()» moves one from the wait set to the entry set.` },
    { k: "java", src: "L3-11", setup: R`A mailbox that holds one value. «slot» stores it and «available» says whether it is full. Producers call «put()», consumers call «get()», and both methods are «synchronized».`, t: R`«put»: «while (available) wait(); slot = value; available = true; notifyAll();». It waits while the mailbox is full, fills it, then wakes the waiting consumers. «get» is the mirror: «while (!available) wait(); available = false; notifyAll(); return slot;».` },
    { k: "trap", lv: "lx", src: "P2-27", t: R`Downsides of synchronized + wait/notify: no «tryLock», no timeout, no fairness, and only **one** wait set, so «notifyAll()» wakes producers and consumers together.` },
    { dup: true, k: "chk", src: "Q2-03", q: R`Why must you use «while» instead of «if» around «wait()»?`, a: R`Because the condition may still be false when the thread wakes: spurious wakeups happen, and with several consumers another one may have taken the item first. «while» re-checks after every wakeup.` },
    { k: "chk", lv: "lx", src: "P2-23", q: R`Thread A calls «lock.notify()» while still inside «synchronized (lock)». What state is the woken thread in until A leaves the block?`, a: R`BLOCKED. It has left the wait set but must re-acquire the lock, which A still holds (Java's signal-and-continue).` }
  ] },

{ id: "locks", wk: "W3", title: "ReentrantLock, Conditions and BlockingQueue",
  img: "w3-two-queues", cap: R`Two waiting rooms instead of one: producers wait in "not full", consumers in "not empty", so each signal wakes the right people.`,
  prompt: "Flat vector illustration of two separate waiting rooms side by side, one with delivery workers holding boxes and one with customers holding empty bags, a single door between them with a key lock. Navy and teal palette, no text.",
  key: R`«lock.lock(); try { … } finally { lock.unlock(); }». Conditions («await»/«signal») give separate wait queues; «BlockingQueue.put/take» does all of it for you.`,
  anchors: ["unlock in finally", "notFull / notEmpty", "fair = new ReentrantLock(true)", "put/take block · offer/poll don't"],
  slides: "L3-15 L3-16 L3-17 P2-27 P2-29 P2-31 L3-24",
  play: "pc",
  pts: [
    { k: "java", src: "L3-16", t: R`[[ReentrantLock|reentrantlock]] does what «synchronized» does, plus: multiple [[condition]] objects, optional fairness, «tryLock()» (with or without timeout) and interruptible waiting.` },
    { k: "trap", src: "P2-44", t: R`An explicit lock is **not** released for you. Always «lock.lock(); try { work(); } finally { lock.unlock(); }», otherwise an exception leaves it locked forever.` },
    { k: "java", src: "L3-17", t: R`A [[condition]] is a separate waiting room attached to a lock, so producers and consumers can wait in different rooms. Make one with «Condition notFull = lock.newCondition();». Then «notFull.await()» works like «wait()», and «notEmpty.signalAll()» works like «notifyAll()» but wakes only the threads waiting on **that** condition.` },
    { k: "java", src: "L3-17", t: R`The one-slot mailbox rebuilt with a ReentrantLock and two Conditions: «put» waits on «notFull» while the mailbox is full, stores the value, then signals «notEmpty» (to wake a consumer). «get» waits on «notEmpty» while it is empty, takes the value, then signals «notFull» (to wake a producer). The «while»-loop rule around waiting still applies.` },
    { k: "java", src: "P2-27", t: R`[[BlockingQueue|blockingqueue]] is the production answer: no manual locking. «ArrayBlockingQueue» (fixed size), «LinkedBlockingQueue» (optionally bounded), «PriorityBlockingQueue» (unbounded, ordered), «SynchronousQueue» (zero capacity, direct hand-off).` },
    { k: "java", src: "L3-16", t: R`Its methods: · «put(x)» / «take()» **block** when full / empty · «offer(x)» / «poll()» return «false» / «null» at once · «offer(x, 5, SECONDS)» / «poll(5, SECONDS)» wait up to a time limit.` },
    { k: "pic", lv: "lx", src: "P2-31", t: R`«synchronized» compared with «ReentrantLock»: · syntax: synchronized is shorter; ReentrantLock needs lock/try/finally · unlocking: automatic vs you must call «unlock()» · fairness: none vs optional · waiting rooms: one wait set vs as many Conditions as you like · giving up: impossible vs «tryLock()» or «tryLock(timeout)».` },
    { k: "code", lv: "lx", src: "P4-04", t: R`Your Week 3 «SingleSlotReentrant» uses **one** Condition for both sides with «signalAll()». It works, but two Conditions («notFull», «notEmpty») would wake only the side that can actually proceed.` },
    { dup: true, k: "chk", src: "L3-16", q: R`What is the difference between «queue.put(x)» and «queue.offer(x)» on a full ArrayBlockingQueue?`, a: R`«put» blocks (the thread goes WAITING) until there is space. «offer» returns «false» immediately and adds nothing.` },
    { dup: true, k: "chk", lv: "lx", src: "P2-31", q: R`Give two things ReentrantLock can do that synchronized cannot.`, a: R`Any two of: «tryLock()» without blocking, «tryLock(timeout)», a fair FIFO mode («new ReentrantLock(true)»), several Condition objects, interruptible lock waiting («lockInterruptibly()»).` }
  ] },

{ id: "multislot", wk: "W3", title: "Bounded buffers: many producers, many consumers",
  img: "w3-coffee-shop", cap: R`The coffee-shop order rail: customers pin orders, baristas take them. When the rail is full customers wait; when it's empty baristas wait.`,
  prompt: "Flat vector illustration of a coffee shop counter with an order rail holding five ticket slots, customers adding tickets on one side and baristas taking them on the other. Warm but simple, navy and teal palette, no text.",
  key: R`A circular buffer of N slots: producers wait while «count == N», consumers wait while «count == 0». Stop consumers cleanly with a "producers done" counter or a poison pill.`,
  anchors: ["putIndex / takeIndex % N", "count == capacity → wait", "natural termination", "buffer size matters"],
  slides: "P2-31 P2-32 L3-19 L3-20 L3-28 L3-38 L3-49",
  play: "pc",
  pts: [
    { k: "pic", src: "L3-19", t: R`A multi-slot (bounded) buffer is one shared buffer that holds several items, not just one. With capacity 3: «[1][2][ ]» there is still room, so a producer can add; «[1][2][3]» it is full, so a producer must wait; «[ ][ ][ ]» it is empty, so a consumer must wait.` },
    { k: "java", src: "P2-31", t: R`The buffer is usually an array used in a circle, with one index for the next free slot and one for the next item to take. Putting: «buffer[putIndex] = v; putIndex = (putIndex + 1) % buffer.length; count++;». Taking is the mirror with «takeIndex» and «count--». The «%» makes the index wrap from the last slot back to 0.` },
    { k: "java", src: "L3-28", t: R`How consumers know to stop without a [[poison pill]] (a special "stop" item): the buffer counts «activeProducers». Each producer calls «producerDone()» when it has finished, which subtracts one and calls «signalAll()» so sleeping consumers re-check. «take()» returns «null» once «activeProducers == 0» and the buffer is empty, and the consumer exits on «null».` },
    { k: "idea", lv: "lx", src: "L3-37", t: R`A bounded buffer gives **backpressure**: a fast producer can't bury a slow consumer under work, because it has to wait whenever the buffer is full. (The lecture's example is a fast producer who has to pause until the slow consumer catches up.)` },
    { k: "trap", lv: "lx", src: "L3-49", t: R`Buffer size matters: capacity 1 with 5 producers is a bottleneck; 10,000 wastes memory and hides problems; around the number of threads is a sensible balance.` },
    { dup: true, k: "chk", src: "L3-19", q: R`In a bounded buffer, when must the producer wait and when must the consumer wait?`, a: R`Producer waits while the buffer is **full** («count == capacity»). Consumer waits while it is **empty** («count == 0»).` },
    { dup: true, k: "chk", lv: "lx", src: "Q3-03", q: R`How can consumers know when to stop, without a special "poison" item?`, a: R`Count active producers. Each producer calls «producerDone()» at the end (decrement + «signalAll()»). A consumer that finds the queue empty and «activeProducers == 0» returns «null» and exits.` }
  ] }
];
