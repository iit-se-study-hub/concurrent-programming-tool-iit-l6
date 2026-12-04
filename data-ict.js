/* ICT Prep: the 2025/26 In-Class Test (6SENG006C, 90 min, 100 marks), one item per question part,
   each followed by two new questions in the same style. Shown in the "ICT Prep" tab with the Practice drill engine.
   g = paper question (filter), part = label, marks = marks on the paper, orig: true = from the 2025 paper, b = badge key (ICT_BADGES).
   topic = lesson id (Open the lesson / cheat sheet), see = page that backs the answer.
   o = options, first one correct (the app shuffles them). Same markup as the drill: «code», **bold**. */
const ICT_GROUPS = {
  Q1: "Q1 · start() vs run(), thread states",
  Q2: "Q2 · Race conditions, wait() in a while loop",
  Q3: "Q3 · Thread-per-task cost, Fixed vs Cached pools",
  Q4: "Q4 · Semaphores, producer-consumer order",
  Q5: "Q5 · Thread-safe BankAccount",
  Q6: "Q6 · Single-slot buffer with wait / notifyAll",
  Q7: "Q7 · Connection pool with a Semaphore",
  Q8: "Q8 · File processing with a thread pool",
  M1: "Mock Q1 · Symbol table with a ReadWriteLock",
  M2: "Mock Q2 · Phaser for discovered tasks",
  M3: "Mock Q3 · Two semaphores, one timeout",
  M4: "Mock Q4 · Nested tasks and executor shutdown",
  M5: "Mock Q5 · Exchanger + CyclicBarrier rounds",
  M6: "Mock Q6 · Subscriptions in ConcurrentHashMap",
  M7: "Mock Q7 · Agreement with a CompletionService",
  M8: "Mock Q8 · Closing a bounded channel"
};
/* Badges: one per question (q.b). To add a new kind, add an entry here and set b: "<key>" on its questions.
   cls picks the colour: ict-orig (gold), ict-new (blue outline), or add a new class in index.html. */
const ICT_BADGES = {
  bb25: { label: "2025 ICT BB", cls: "ict-orig", title: "Question from the 2025/26 In-Class Test paper" },
  style25: { label: "2025 ICT-style", cls: "ict-new", title: "New question in the style of this part of the 2025 paper" },
  mock26: { label: "2026 Mock ICT", cls: "ict-mock", title: "Question from the 2026 Mock In-Class Test (same 8 questions as the 2026 Practice Paper)" }
};
const ICT = [
  /* ══ SECTION A ══ */
  /* ── Q1 a) ── */
  { g: "Q1", part: "Q1 a)", marks: 4, orig: true, topic: "create", src: "ICT25-1a", see: "I1-06",
    q: R`Explain the difference between calling «start()» and «run()» on a Thread object.

What happens if you call «start()» twice on the same thread object?`,
    o: [R`«start()» makes a new thread that calls «run()»; «run()» alone runs on the caller. A second «start()» throws «IllegalThreadStateException»`,
      R`«run()» makes a new thread that calls «start()»; «start()» alone runs on the caller. A second «start()» restarts the thread from the top`,
      R`Both make a new thread, but «run()» skips the NEW state; a second «start()» is quietly ignored, so nothing happens and no error appears`,
      R`«start()» runs «run()» at once on the current thread; a second «start()» queues another copy of the task to run when the first ends`],
    a: R`**start()** asks the JVM to create a new thread of execution (NEW → RUNNABLE); that new thread then calls «run()», so the code runs **concurrently** with the caller. **run()** is just an ordinary method call: it runs on the **current** thread, one line after another, and no new thread is made. Example: «t.run();» prints «main» for «Thread.currentThread().getName()», while «t.start();» prints «Thread-0». **Calling start() twice:** a thread can be started only once. The second call throws «IllegalThreadStateException» (even if the first run has finished, a TERMINATED thread can't be restarted). To run the job again, create a new «Thread» object.` },
  { g: "Q1", part: "Q1 a)", marks: 4, topic: "create", src: "ICTX-1a-1", see: "I1-06",
    q: R`What does this print?

«Runnable job = () -> System.out.println(Thread.currentThread().getName());»
«Thread t = new Thread(job);»
«t.run();»
«t.start();»`,
    o: [R`«main» first (the «run()» call runs on main), then «Thread-0» from the new thread that «start()» created`,
      R`«Thread-0» twice, because both calls run the job on the thread object «t» that was created for it`,
      R`«main» twice, because the job was written in main, so every thread that runs it reports main's name`,
      R`«Thread-0» first, then an «IllegalThreadStateException», because «run()» already started the thread`],
    a: R`«t.run()» is a normal method call, so the job runs on the **main** thread and prints «main». No thread has been started yet, so «t» is still NEW and «t.start()» is legal: it creates the new thread (default name «Thread-0»), which prints «Thread-0». Calling «run()» first does not "use up" the thread; only «start()» does.` },
  { g: "Q1", part: "Q1 a)", marks: 4, topic: "create", src: "ICTX-1a-2", see: "P2-44",
    q: R`A worker thread «t» has finished its «run()» method. Later the program calls «t.start()» again to repeat the same job.

What happens, and what is the correct way to run the job again?`,
    o: [R`It throws «IllegalThreadStateException», since a thread starts only once; make a new «Thread» with the same Runnable`,
      R`It runs the job again on the same thread, because a TERMINATED thread goes back to the NEW state once «run()» returns`,
      R`It silently does nothing, since the thread is finished; call «t.run()» instead to get a new thread for the job`,
      R`It waits for the old run to be cleaned up, then restarts it; call «t.join()» first so the restart is quicker`],
    a: R`Once «run()» ends, the thread is **TERMINATED** and can never go back to NEW. «start()» checks the state and throws «IllegalThreadStateException» for any thread that is not NEW. The fix is a fresh thread object: «new Thread(job).start();», or better, submit «job» to an «ExecutorService», whose threads are reused for you. Calling «t.run()» would run the job, but on the calling thread, not a new one.` },

  /* ── Q1 b) ── */
  { g: "Q1", part: "Q1 b)", marks: 6, orig: true, topic: "states", src: "ICT25-1b", see: "L3-27",
    q: R`Describe the six thread states in Java.

Give TWO specific events that cause a thread to move from RUNNABLE to WAITING.`,
    o: [R`NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED; to WAITING: «wait()» with no timeout, or «join()» with no timeout`,
      R`NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED; to WAITING: «sleep(1000)», or «wait(500)» with a timeout`,
      R`NEW, READY, RUNNING, BLOCKED, SLEEPING, DEAD; to WAITING: calling «yield()», or the scheduler ending its time slice`,
      R`NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED; to WAITING: entering a busy «synchronized» block, or calling «yield()»`],
    a: R`**NEW**: created with «new Thread(…)», not started yet. **RUNNABLE**: after «start()»; running or ready to run. **BLOCKED**: trying to enter a «synchronized» block or method whose lock another thread holds. **WAITING**: waiting with no time limit for another thread to act. **TIMED_WAITING**: waiting for a set time («sleep(ms)», «wait(ms)», «join(ms)»). **TERMINATED**: «run()» has finished (normally or by an exception). Two events RUNNABLE → WAITING: 1. calling «obj.wait()» (no timeout) inside a «synchronized (obj)» block, which releases the lock until «notify()»/«notifyAll()»; 2. calling «other.join()» (no timeout), which waits until «other» ends. («LockSupport.park()» also counts.) Note «sleep» and timed waits give TIMED_WAITING, and a busy lock gives BLOCKED, not WAITING.` },
  { g: "Q1", part: "Q1 b)", marks: 6, topic: "states", src: "ICTX-1b-1", see: "L3-27",
    q: R`Name the state of the thread in each case:

(i) it calls «Thread.sleep(500)»
(ii) it tries to enter a «synchronized» method whose lock another thread holds
(iii) main calls «worker.join()» (no timeout) and «worker» is still running

States for (i), (ii), (iii)?`,
    o: [R`(i) TIMED_WAITING · (ii) BLOCKED · (iii) WAITING, for main until worker ends`,
      R`(i) WAITING · (ii) WAITING · (iii) BLOCKED, for main until worker ends`,
      R`(i) BLOCKED · (ii) TIMED_WAITING · (iii) RUNNABLE, as main keeps on running`,
      R`(i) TIMED_WAITING · (ii) WAITING · (iii) TERMINATED, as join() ends main`],
    a: R`(i) «sleep(500)» has a time limit, so **TIMED_WAITING**; it returns to RUNNABLE after 500 ms or an interrupt. (ii) Waiting for a **monitor lock** is always **BLOCKED**; it becomes RUNNABLE when it gets the lock. (iii) «join()» with no timeout puts **main** in **WAITING** until «worker» is TERMINATED. Rule of thumb: lock → BLOCKED, wait/join with no time → WAITING, anything with a time → TIMED_WAITING.` },
  { g: "Q1", part: "Q1 b)", marks: 6, topic: "states", src: "ICTX-1b-2", see: "P2-23",
    q: R`Thread A called «lock.wait()» inside «synchronized (lock)» and is now WAITING. Thread B, inside its own «synchronized (lock)» block, calls «lock.notify()» and then keeps running for 2 more seconds inside the block.

What state is A in during those 2 seconds?`,
    o: [R`BLOCKED: it has been woken but must get the lock back, and B still holds it until it leaves its block`,
      R`RUNNABLE: «notify()» moves it straight back to running, so it carries on right after its own «wait()» call`,
      R`WAITING: «notify()» has no effect until B calls «wait()» too, so A stays asleep until then`,
      R`TIMED_WAITING: it waits for a fixed time set by «notify()» before trying to take the lock back`],
    a: R`«notify()» only moves A out of the wait set. To continue after «wait()», A must **re-acquire the monitor** of «lock». B still holds that lock for 2 more seconds, so A is **BLOCKED** (waiting for a lock). When B leaves its synchronized block, A gets the lock, becomes RUNNABLE and carries on from the line after «wait()». This is also why A should re-check its condition in a «while» loop: things may have changed before it got the lock.` },

  /* ── Q2 a) ── */
  { g: "Q2", part: "Q2 a)", marks: 4, orig: true, topic: "race", src: "ICT25-2a", see: "P2-15",
    q: R`What is a race condition?

Explain with a simple example of a shared counter variable used by two threads.`,
    o: [R`The result depends on how threads interleave; «count++» is read, add, write, so two threads can both read 5 and both write 6`,
      R`Two threads each wait for the other to release the counter, so both stop for ever and «count» never changes`,
      R`The compiler reorders «count++» so the counter goes up by two each time, and the final total is doubled`,
      R`One thread simply runs faster than the other; the final «count» is still always correct, only the print order changes`],
    a: R`A **race condition** is when two or more threads use shared data at the same time, at least one writes, and the result depends on the **timing** (interleaving) of their steps. Example: «class Counter { int count = 0; void increment() { count++; } }» shared by two threads that each call «increment()» 1000 times. «count++» is three steps: **read** count, **add** 1, **write** it back. Interleaving: T1 reads 5, T2 reads 5, T1 writes 6, T2 writes 6: one increment is **lost**, so the total ends below 2000. Fix: make the update atomic, e.g. «public synchronized void increment() { count++; }» or use «AtomicInteger.incrementAndGet()».` },
  { g: "Q2", part: "Q2 a)", marks: 4, topic: "race", src: "ICTX-2a-1", see: "P2-15",
    q: R`Two threads share «int count = 0» with no synchronization. Each runs «count++» 1000 times, then main joins both and prints «count».

What can it print?`,
    o: [R`Any value up to 2000; 2000 is possible but not guaranteed, since increments can be lost when they interleave`,
      R`Always exactly 2000, since «count++» is a single statement and Java runs each statement as one step`,
      R`Always exactly 1000, since the second thread overwrites everything the first thread ever wrote to «count»`,
      R`Either 1000 or 2000 only, depending on which thread the scheduler happened to start running first`],
    a: R`Each «count++» is read-add-write, so whenever two threads read the same old value one update is lost. How many are lost depends on timing, so the result varies from run to run: usually a little under 2000, sometimes exactly 2000, and in theory as low as 2. «join()» only waits for the threads to finish; it does not fix lost updates. Making «increment» «synchronized» (or using «AtomicInteger») makes it always 2000.` },
  { g: "Q2", part: "Q2 a)", marks: 4, topic: "race", src: "ICTX-2a-2", see: "P2-15",
    q: R`Which of these does **NOT** fix the race on a shared «count++»?`,
    o: [R`Declaring «private volatile int count;» and keeping «count++» as it is`,
      R`Writing «public synchronized void increment() { count++; }»`,
      R`Using «AtomicInteger count» and calling «count.incrementAndGet()»`,
      R`Wrapping «count++» in «lock.lock(); try {…} finally { lock.unlock(); }»`],
    a: R`«volatile» gives **visibility** only: every read sees the latest written value. It gives no **mutual exclusion**, so two threads can still both read 5 and both write 6. «synchronized», a «ReentrantLock» (unlocked in «finally») and «AtomicInteger.incrementAndGet()» all make the read-add-write a single atomic step, so they do fix it.` },

  /* ── Q2 b) ── */
  { g: "Q2", part: "Q2 b)", marks: 6, orig: true, topic: "waitnotify", src: "ICT25-2b", see: "L3-11",
    q: R`Explain why you should ALWAYS use a «while» loop instead of an «if» statement when checking conditions with «wait()».

Give a code snippet showing correct use.`,
    o: [R`A woken thread may find the condition false again (spurious wakeup, or another thread got there first), so it must re-check`,
      R`«if» does not release the lock while waiting, but a «while» loop does, so «if» would block every other thread`,
      R`«wait()» throws «IllegalMonitorStateException» when it is called from an «if», but never when called in a loop`,
      R`A «while» loop makes the thread wake up sooner, because it keeps polling the condition instead of sleeping until notified`],
    a: R`When a waiting thread wakes up, its condition may **no longer be true**: 1. **spurious wakeups**: a thread can return from «wait()» without any notify; 2. **another thread got there first**: «notifyAll()» wakes several threads, and between being woken and re-acquiring the lock another thread may already have taken the item; 3. «notify()» may wake a thread waiting for a different condition. With «if» the thread checks once and carries on wrongly (e.g. takes from an empty buffer). With «while» it re-checks after every wake-up and waits again if needed. Correct use: «public synchronized int take() throws InterruptedException { while (queue.isEmpty()) { wait(); } int x = queue.remove(); notifyAll(); return x; }»` },
  { g: "Q2", part: "Q2 b)", marks: 6, topic: "waitnotify", src: "ICTX-2b-1", see: "L3-11",
    q: R`Two producers share this single-slot buffer:

«public synchronized void put(int v) throws InterruptedException {»
«  if (full) wait();»
«  slot = v; full = true; notifyAll();»
«}»

What can go wrong?`,
    o: [R`Both producers wait; a «take()» wakes both, one fills the slot, the other skips the check and overwrites it`,
      R`Nothing: «synchronized» lets only one producer in at a time, so the slot can never be overwritten`,
      R`«notifyAll()» throws an exception because more than one producer thread is waiting on the buffer`,
      R`Both producers deadlock, because «wait()» keeps the monitor lock held while they wait for the slot to empty`],
    a: R`Producers P1 and P2 both find «full» true and «wait()». A consumer takes the value and calls «notifyAll()», waking **both**. P1 gets the lock first and puts its value. P2 then gets the lock and, because «if» does not re-check, carries on and **overwrites** P1's value, which is lost. Fix: «while (full) wait();» so P2 sees «full» is true again and goes back to waiting.` },
  { g: "Q2", part: "Q2 b)", marks: 6, topic: "waitnotify", src: "ICTX-2b-2", see: "P2-23",
    q: R`Which statement about «wait()» is true?`,
    o: [R`It must be called while holding the object's lock, and it gives that lock up while the thread waits`,
      R`It can be called anywhere; it keeps the lock while waiting so no other thread changes the data`,
      R`It must be called while holding the lock, and it keeps that lock held until «notify()» has been called`,
      R`It can be called anywhere, and it waits exactly until the thread that called «notify()» has finished`],
    a: R`«wait()», «notify()» and «notifyAll()» must be called inside «synchronized» on the **same object**, otherwise they throw «IllegalMonitorStateException». «wait()» **releases** the lock and puts the thread in WAITING, so other threads can enter and change the condition. When notified, the thread must re-acquire the lock before «wait()» returns. Compare «Thread.sleep()», which keeps any locks it holds.` },

  /* ── Q3 a) ── */
  { g: "Q3", part: "Q3 a)", marks: 6, orig: true, topic: "pools", src: "ICT25-3a", see: "N5-04",
    q: R`Explain THREE specific problems that occur when creating a new thread for every task in a web server handling 10,000 concurrent requests.

Include actual resource consumption numbers.`,
    o: [R`Memory: about 1.2 MB each, so 12 GB · creation: about 100 µs each, so 1 s just making threads · context switching with only 8 cores`,
      R`Memory: about 1.2 KB each, so 12 MB · creation: about 1 µs each, so 10 ms in total · threads queue up because the OS runs one at a time`,
      R`Memory: about 12 MB each, so 120 GB · creation: about 1 s each, so hours · each thread locks the heap, so only one request runs at once`,
      R`Memory: no extra cost, threads share the heap · creation: about 100 µs, so 1 s · the JVM merges spare threads into a pool on its own`],
    a: R`1. **Memory**: each platform thread gets a 1 MB stack plus OS overhead, about **1.2 MB**. 10,000 × 1.2 MB ≈ **12 GB** of RAM, which can end in «OutOfMemoryError: unable to create native thread» (OS limit about 30,000-60,000 threads per process). 2. **Creation and destruction time**: about **50-100 µs** to create a thread on Linux (200-300 µs on Windows) and 20-50 µs to clean one up. 10,000 × 100 µs ≈ **1 second** spent just creating threads, often more than the 10 ms of real work per request. 3. **Context switching**: 10,000 threads on, say, **8 cores**: each switch costs **1-10 µs**, and threads are constantly interrupted, so the CPU spends more time switching than working. Result: the server becomes unresponsive, requests time out, it may crash. A fixed pool of 20 threads uses about 24 MB and is created once (≈ 2 ms).` },
  { g: "Q3", part: "Q3 a)", marks: 6, topic: "pools", src: "ICTX-3a-1", see: "N5-05",
    q: R`The same server switches to «Executors.newFixedThreadPool(20)» for the 10,000 requests.

Roughly how much thread-stack memory does it now use, and why does it stay responsive?`,
    o: [R`About 24 MB (20 × 1.2 MB): only 20 threads, made once and reused, so little switching on 8 cores`,
      R`About 12 GB, the same as before: the pool still makes one thread per request, only more neatly`,
      R`About 24 KB: pool threads have no stack of their own, because they share the main thread's stack`,
      R`About 240 MB (200 × 1.2 MB): the pool grows to 200 threads when the queue fills, then shrinks`],
    a: R`A fixed pool creates its 20 threads once and reuses them; the other requests wait in the pool's queue. Memory: 20 × 1.2 MB ≈ **24 MB** (about 500× less than 12 GB). Creation: 20 threads once ≈ 2 ms in total instead of ≈ 1 s. Context switching: 20 threads over 8 cores is a small, predictable overhead. Note a fixed pool never grows past n; its queue («LinkedBlockingQueue») is unbounded.` },
  { g: "Q3", part: "Q3 a)", marks: 6, topic: "pools", src: "ICTX-3a-2", see: "N5-03",
    q: R`Each request takes only 10 µs of real work, but the server creates a new thread for it (about 100 µs on Linux).

What is the main problem?`,
    o: [R`Making the thread costs about 10× more than the work, so most of the time goes on thread overhead`,
      R`There is no problem: the thread is made in parallel with the work, so its cost is hidden completely`,
      R`The work finishes before «start()» returns, so the thread ends up running the request twice`,
      R`The 10 µs task forces a context switch per line of code, so it runs 100 times slower than usual`],
    a: R`Thread creation (about 50-100 µs on Linux, 200-300 µs on Windows) plus cleanup (20-50 µs) dwarfs a 10 µs task, so you spend 5-10× more time managing threads than doing work. That is exactly the case thread pools are for: create a few threads once and **reuse** them, so the creation cost is paid once and shared across thousands of tasks.` },

  /* ── Q3 b) ── */
  { g: "Q3", part: "Q3 b)", marks: 4, orig: true, topic: "pools", src: "ICT25-3b", see: "N5-07",
    q: R`Compare «newFixedThreadPool(n)» and «newCachedThreadPool()».

When would you use each one?`,
    o: [R`Fixed: n threads, extra tasks wait in a queue; steady or CPU-heavy work · Cached: grows on demand, idle threads die after 60 s; many short tasks`,
      R`Fixed: grows to n threads, then rejects tasks; many short tasks · Cached: one thread that caches results; CPU-heavy work that must not repeat`,
      R`Fixed: n threads, idle ones die after 60 s; bursty short tasks · Cached: keeps all threads for ever and queues the rest; steady CPU-heavy work`,
      R`Fixed: n threads that run tasks in strict order; scheduled jobs · Cached: n threads that store finished tasks for later reuse; database work only`],
    a: R`**newFixedThreadPool(n)**: exactly n threads created and kept; when all are busy, new tasks wait in an **unbounded queue** («LinkedBlockingQueue»). Predictable resource use. Use for steady, known workloads and **CPU-bound** work (n ≈ number of cores), or to cap load on a resource (e.g. 10 DB connections). **newCachedThreadPool()**: 0 core threads, grows with no upper limit (Integer.MAX_VALUE), reuses idle threads, kills threads idle for **60 s**, uses a «SynchronousQueue» (no storage, hand-off only). Use for **many short-lived** or bursty **I/O-bound** tasks. Risk: under heavy load it can create thousands of threads and run out of memory.` },
  { g: "Q3", part: "Q3 b)", marks: 4, topic: "pools", src: "ICTX-3b-1", see: "N5-07",
    q: R`A server receives sudden bursts of 50,000 requests. Each request blocks for 5 seconds on a slow network call.

Why is «newCachedThreadPool()» a risky choice here?`,
    o: [R`It has no upper limit and no queue, so a burst can create tens of thousands of threads and exhaust memory`,
      R`It allows only one thread, so 50,000 requests would queue up and take nearly three days to finish`,
      R`It rejects every new task once 60 threads exist, so most of the requests in that burst would be dropped`,
      R`It queues every task in an unbounded list, so the queue itself eventually fills the whole heap`],
    a: R`A cached pool hands each task straight to an idle thread through a «SynchronousQueue»; if none is idle it **creates a new one**, up to «Integer.MAX_VALUE». With 5-second blocking calls almost no thread is free, so a burst creates close to one thread per request: about 1.2 MB each, quickly gigabytes, then «OutOfMemoryError». A bounded «ThreadPoolExecutor» (or virtual threads for blocking I/O) is safer. (The last option describes the risk of a **fixed** pool's unbounded queue instead.)` },
  { g: "Q3", part: "Q3 b)", marks: 4, topic: "pools", src: "ICTX-3b-2", see: "N5-07",
    q: R`A fixed pool «newFixedThreadPool(3)» is given 10 tasks at once, each taking 1 second.

What happens?`,
    o: [R`3 run at once and 7 wait in the queue; it takes about 4 seconds, using only the same 3 threads`,
      R`It creates 7 extra threads for the waiting tasks, so all 10 run together and finish in 1 second`,
      R`3 run and the other 7 are rejected with «RejectedExecutionException» because the pool is full`,
      R`All 10 run one after another on a single thread, taking 10 seconds, because the pool is fixed`],
    a: R`A fixed pool never grows past n = 3. Tasks 4-10 wait in its unbounded «LinkedBlockingQueue» and are picked up as threads become free: rounds of 3, 3, 3, 1 → about **4 seconds**. No task is rejected (the queue has no limit) and no extra threads are created.` },

  /* ── Q4 a) ── */
  { g: "Q4", part: "Q4 a)", marks: 5, orig: true, topic: "semaphore", src: "ICT25-4a", see: "V4-02",
    q: R`Explain the difference between a counting semaphore and a binary semaphore.

Give a real-world scenario where each would be appropriate.`,
    o: [R`Counting: N permits, up to N threads in (e.g. 5 printers) · Binary: 1 permit, one at a time, like a mutex (e.g. one bank account)`,
      R`Counting: counts how many threads finished (e.g. a race finish line) · Binary: holds a true/false result (e.g. a pass or fail flag)`,
      R`Counting: 1 permit that counts up for each waiting thread (e.g. a queue) · Binary: 2 permits, one for readers and one for writers`,
      R`Counting: only for threads, unlimited permits (e.g. a web server) · Binary: only for processes, 0 or 1 (e.g. a file on disk)`],
    a: R`A semaphore holds a number of **permits**: «acquire()» takes one (blocking if none are left), «release()» gives one back. **Counting semaphore**: initialised to N > 1, so up to N threads may use a resource at the same time. Scenario: a pool of 5 printers, or a car park with 50 spaces: «new Semaphore(5)». **Binary semaphore**: initialised to 1 (permits only 0 or 1), so only one thread at a time: it acts like a mutex lock. Scenario: updating one bank account or writing to one log file: «new Semaphore(1)». Unlike a lock, a semaphore has no owner: any thread may call «release()».` },
  { g: "Q4", part: "Q4 a)", marks: 5, topic: "semaphore", src: "ICTX-4a-1", see: "V4-02",
    q: R`«Semaphore parking = new Semaphore(3);»

Five car threads call «parking.acquire()» at the same moment and keep their space for 10 seconds.

What happens?`,
    o: [R`Three get permits and park; the other two block in «acquire()» until a car calls «release()»`,
      R`All five park, since a semaphore only counts the cars and never makes a thread stop and wait`,
      R`Three park and the other two get an exception at once, since no permits are left to give out`,
      R`Only one parks, since «acquire()» takes all three permits for the first thread that calls it`],
    a: R`The semaphore starts with 3 permits. The first three «acquire()» calls each take one (3 → 0). The other two threads **block** inside «acquire()». When a parked car calls «release()», the count goes to 1 and one waiting car is let in. «tryAcquire()» is the non-blocking version that returns «false» instead of waiting.` },
  { g: "Q4", part: "Q4 a)", marks: 5, topic: "semaphore", src: "ICTX-4a-2", see: "V4-02",
    q: R`How is a binary semaphore «new Semaphore(1)» different from a «ReentrantLock»?`,
    o: [R`A semaphore has no owner, so any thread can release it; a lock must be unlocked by the thread that holds it`,
      R`A semaphore lets two threads in at once, while a lock lets only one thread hold it at any given time`,
      R`A semaphore can only be used by processes, while a lock can only be used by threads inside one JVM`,
      R`A semaphore is reentrant, so the same thread can acquire it twice, while a lock blocks on the second try by its owner`],
    a: R`Both let one thread at a time into a critical section. But a **lock has an owner**: only the thread that called «lock()» may call «unlock()» (else «IllegalMonitorStateException»), and «ReentrantLock» lets the owner lock again. A **semaphore has no owner**: it is just a permit count, so one thread can «acquire()» and another «release()», which makes it useful for signalling between threads. It is **not** reentrant: a thread that calls «acquire()» twice on «Semaphore(1)» blocks itself.` },

  /* ── Q4 b) ── */
  { g: "Q4", part: "Q4 b)", marks: 5, orig: true, topic: "sempc", src: "ICT25-4b", see: "V4-19",
    q: R`In the Producer-Consumer problem using three semaphores (empty, full, mutex), explain why the order of acquiring semaphores matters.

What deadlock can occur if you acquire mutex before empty/full? Show the producer and consumer both blocking.`,
    o: [R`A producer holds mutex and blocks on «empty.acquire()» (buffer full); the consumer blocks on «mutex.acquire()», so nobody frees a slot`,
      R`A producer holds empty and blocks on «mutex.acquire()»; the consumer holds full and then blocks on «empty.acquire()», so both starve`,
      R`The order does not matter for deadlock; taking mutex first only makes it slower, since threads hold the lock a little longer`,
      R`A consumer holds mutex and calls «full.release()» twice by mistake, so the buffer counts go wrong and items are read twice`],
    a: R`Setup: «empty = new Semaphore(N)» (free slots), «full = new Semaphore(0)» (items), «mutex = new Semaphore(1)». **Correct order**: producer «empty.acquire(); mutex.acquire(); add; mutex.release(); full.release();» and consumer «full.acquire(); mutex.acquire(); remove; mutex.release(); empty.release();». Wait for space/items **first**, then lock the buffer only for the short add/remove. **Wrong order** (mutex first), buffer full: 1. producer: «mutex.acquire()» succeeds (mutex 1 → 0); 2. producer: «empty.acquire()» blocks, since empty is 0, **while still holding mutex**; 3. consumer: «full.acquire()» succeeds, then «mutex.acquire()» **blocks**, since mutex is 0. The producer waits for the consumer to free a slot; the consumer waits for the producer to release mutex: a circular wait, so **deadlock**. The same happens to a consumer that takes mutex then blocks on «full» when the buffer is empty.` },
  { g: "Q4", part: "Q4 b)", marks: 5, topic: "sempc", src: "ICTX-4b-1", see: "V4-19",
    q: R`A bounded buffer of size 5 uses «empty», «full» and «mutex» semaphores.

What should their starting values be?`,
    o: [R`«empty = 5», «full = 0», «mutex = 1»`,
      R`«empty = 0», «full = 5», «mutex = 1»`,
      R`«empty = 5», «full = 5», «mutex = 0»`,
      R`«empty = 1», «full = 0», «mutex = 5»`],
    a: R`**empty** counts free slots: the buffer starts with all 5 slots free → 5. **full** counts items ready to take: none yet → 0 (so a consumer blocks straight away). **mutex** guards the buffer itself: one thread at a time → 1. Throughout, «empty + full = 5» (apart from the moment inside an add or remove).` },
  { g: "Q4", part: "Q4 b)", marks: 5, topic: "sempc", src: "ICTX-4b-2", see: "V4-25",
    q: R`In a correct producer, what are the last two lines after adding the item?

«empty.acquire();»
«mutex.acquire();»
«buffer.add(item);»
«____________»
«____________»`,
    o: [R`«mutex.release();» then «full.release();»`,
      R`«empty.release();» then «mutex.release();»`,
      R`«full.acquire();» then «mutex.release();»`,
      R`«mutex.release();» then «empty.release();»`],
    a: R`The producer first gives up the buffer lock («mutex.release()»), then signals that one more item is ready («full.release()»), which can wake a consumer blocked on «full.acquire()». Releasing «empty» would wrongly say a slot was freed (that is the consumer's job), and «full.acquire()» in a producer can deadlock. Mirror image for the consumer: «full.acquire(); mutex.acquire(); remove; mutex.release(); empty.release();».` },

  /* ══ SECTION B ══ */
  /* ── Q5 ── */
  { g: "Q5", part: "Q5", marks: 15, orig: true, topic: "race", src: "ICT25-5", see: "P2-15",
    q: R`Implement a thread-safe «BankAccount» class:
· private fields «accountNumber» (String), «balance» (double)
· constructor «BankAccount(String accountNumber, double initialBalance)»
· «deposit(double amount)»: adds to balance, returns true if successful
· «withdraw(double amount)»: subtracts if the balance is enough, true if successful, false if insufficient funds
· «getBalance()»: returns the current balance
Requirements: synchronization to prevent race conditions, validate that amounts are positive, print a message for each operation.

Sample: «BankAccount account = new BankAccount("ACC001", 1000.0);» Thread 1: «account.deposit(500.0);» Thread 2: «account.withdraw(300.0);»

Which «withdraw» is correct?`,
    o: [R`«public synchronized boolean withdraw(double amount) { if (amount <= 0) return false; if (balance < amount) return false; balance -= amount; return true; }»`,
      R`«public boolean withdraw(double amount) { if (amount <= 0) return false; if (balance < amount) return false; synchronized (this) { balance -= amount; } return true; }»`,
      R`«public synchronized boolean withdraw(double amount) { if (amount < 0) return false; if (balance <= 0) return false; balance -= amount; return true; }»`,
      R`«public static synchronized boolean withdraw(double amount) { if (amount <= 0) return false; if (balance < amount) return false; balance -= amount; return true; }»`],
    a: R`The **check and the update must be one atomic step**: if only the subtraction is synchronized, two threads can both pass «balance < amount» and overdraw. «static synchronized» locks the class (and can't touch an instance field), and checking «balance <= 0» lets a withdrawal exceed the balance. Full answer: «public class BankAccount { private final String accountNumber; private double balance; public BankAccount(String accountNumber, double initialBalance) { if (initialBalance < 0) throw new IllegalArgumentException("Initial balance cannot be negative"); this.accountNumber = accountNumber; this.balance = initialBalance; } public synchronized boolean deposit(double amount) { if (amount <= 0) { System.out.println(Thread.currentThread().getName() + ": invalid deposit " + amount); return false; } balance += amount; System.out.println(Thread.currentThread().getName() + ": deposited " + amount + ", balance " + balance); return true; } public synchronized boolean withdraw(double amount) { if (amount <= 0) { System.out.println("Invalid withdrawal " + amount); return false; } if (balance < amount) { System.out.println(Thread.currentThread().getName() + ": insufficient funds for " + amount + ", balance " + balance); return false; } balance -= amount; System.out.println(Thread.currentThread().getName() + ": withdrew " + amount + ", balance " + balance); return true; } public synchronized double getBalance() { return balance; } }» Marks go for: private fields, constructor, «synchronized» on all three methods (getBalance too, for visibility), positive-amount checks, the insufficient-funds check inside the lock, messages, and correct return values. With the sample, the final balance is always 1200.0 whichever thread runs first.` },
  { g: "Q5", part: "Q5", marks: 15, topic: "race", src: "ICTX-5-1", see: "P2-15",
    q: R`A student writes:

«public class BankAccount {»
«  private double balance;»
«  public synchronized void deposit(double a) { if (a > 0) balance += a; }»
«  public synchronized boolean withdraw(double a) { if (a > 0 && balance >= a) { balance -= a; return true; } return false; }»
«  public double getBalance() { return balance; }»
«}»

What is still wrong?`,
    o: [R`«getBalance()» is not synchronized, so a reader may see a stale balance; it should be «synchronized» too`,
      R`«deposit» and «withdraw» use the same lock, so a deposit blocks every withdrawal and can deadlock it`,
      R`«balance» must be declared «static», otherwise each thread works on its own copy of the account`,
      R`Nothing at all: reading a double is always atomic in Java, so «getBalance()» needs no lock or volatile`],
    a: R`Writers are synchronized, but the reader is not. Without a happens-before link (taking the same lock, or «volatile»), another thread may read an **old cached value**. On top of that, Java does not guarantee that reads and writes of a non-volatile «double» or «long» are atomic, so a torn value is possible in theory. Fix: «public synchronized double getBalance()». Using the same lock for both writers is correct and can't deadlock (one lock only). «static» would make all accounts share one balance.` },
  { g: "Q5", part: "Q5", marks: 15, topic: "lockchoice", src: "ICTX-5-2", see: "P2-38",
    q: R`Add a thread-safe «transfer(BankAccount to, double amount)» to the class. Thread 1 calls «a.transfer(b, 100)» while Thread 2 calls «b.transfer(a, 50)». Each transfer locks its own account first, then the other.

What is the risk, and the standard fix?`,
    o: [R`Deadlock: each thread holds one account and waits for the other; always lock in a fixed order, e.g. by account number`,
      R`Starvation: one thread always wins the race; fix it by making the transfer method «static synchronized» instead`,
      R`Lost update: the two «balance» writes overlap; fix it by making «balance» volatile so every write is seen at once`,
      R`Livelock: both threads keep retrying for ever; fix it by calling «Thread.yield()» before taking the second lock`],
    a: R`T1 locks «a» and wants «b»; T2 locks «b» and wants «a»: a **circular wait**, so both block for ever. Fix by **global lock ordering**: always lock the account with the smaller «accountNumber» first, e.g. «BankAccount first = this.accountNumber.compareTo(to.accountNumber) < 0 ? this : to; BankAccount second = first == this ? to : this; synchronized (first) { synchronized (second) { if (amount > 0 && balance >= amount) { balance -= amount; to.balance += amount; } } }». Another fix: «ReentrantLock.tryLock(timeout)», backing off if the second lock isn't free. «static synchronized» would work but makes every transfer in the bank wait on one lock.` },

  /* ── Q6 ── */
  { g: "Q6", part: "Q6", marks: 15, orig: true, topic: "waitnotify", src: "ICT25-6", see: "L3-11",
    q: R`Implement a simplified Producer-Consumer solution using «wait()» and «notifyAll()».

«SharedBuffer»: private «Integer slot» (single slot), private «boolean available»; «put(int value)» waits if the buffer is full, then adds; «take()» waits if empty, then returns and removes the value. (10 marks)
Then a «Producer» (Runnable) that puts 1 to 5 and a «Consumer» (Runnable) that takes 5 values. (5 marks)
Requirements: synchronized methods, «while» loops with «wait()», «notifyAll()», proper «InterruptedException» handling.

Which «take()» is correct?`,
    o: [R`«public synchronized int take() throws InterruptedException { while (!available) wait(); int v = slot; slot = null; available = false; notifyAll(); return v; }»`,
      R`«public synchronized int take() throws InterruptedException { if (!available) { wait(); } int v = slot; slot = null; available = false; notifyAll(); return v; }»`,
      R`«public synchronized int take() throws InterruptedException { while (available) wait(); int v = slot; slot = null; available = false; notifyAll(); return v; }»`,
      R`«public int take() throws InterruptedException { while (!available) wait(); int v = slot; slot = null; available = false; notifyAll(); return v; }»`],
    a: R`«take» waits **while the slot is empty** («!available»), in a «while» loop, inside a «synchronized» method (without it, «wait()» throws «IllegalMonitorStateException»). Full answer: «class SharedBuffer { private Integer slot = null; private boolean available = false; public synchronized void put(int value) throws InterruptedException { while (available) { wait(); } slot = value; available = true; System.out.println("Produced: " + value); notifyAll(); } public synchronized int take() throws InterruptedException { while (!available) { wait(); } int v = slot; slot = null; available = false; System.out.println("Consumed: " + v); notifyAll(); return v; } }» «class Producer implements Runnable { private final SharedBuffer buf; Producer(SharedBuffer b) { buf = b; } public void run() { try { for (int i = 1; i <= 5; i++) { buf.put(i); Thread.sleep(100); } } catch (InterruptedException e) { Thread.currentThread().interrupt(); System.out.println("Producer interrupted"); } } }» «class Consumer implements Runnable { private final SharedBuffer buf; Consumer(SharedBuffer b) { buf = b; } public void run() { try { for (int i = 0; i < 5; i++) { buf.take(); Thread.sleep(150); } } catch (InterruptedException e) { Thread.currentThread().interrupt(); System.out.println("Consumer interrupted"); } } }» Main: «SharedBuffer b = new SharedBuffer(); Thread p = new Thread(new Producer(b)); Thread c = new Thread(new Consumer(b)); p.start(); c.start(); p.join(); c.join();» Output alternates Produced 1, Consumed 1, … Produced 5, Consumed 5.` },
  { g: "Q6", part: "Q6", marks: 15, topic: "waitnotify", src: "ICTX-6-1", see: "P2-27",
    q: R`The single-slot buffer has 2 producers and 2 consumers. It uses «while» loops but calls «notify()» instead of «notifyAll()».

What can happen?`,
    o: [R`A producer may wake another producer instead of a consumer; it waits again and all four can end up waiting for ever`,
      R`Nothing different: «notify()» and «notifyAll()» always wake exactly the same threads, just in a different order`,
      R`Two consumers can take the same value, because «notify()» lets both of them through the «while» loop at the same time`,
      R`«notify()» throws «IllegalMonitorStateException» whenever more than one thread is waiting on that object`],
    a: R`Producers and consumers wait on the **same** monitor for **different** conditions. «notify()» wakes one arbitrary thread. If a producer fills the slot and its «notify()» wakes the other producer, that producer re-checks, sees the slot is full and waits again: the signal is **lost**, the consumers are never woken, and every thread can end up waiting (no progress). «notifyAll()» wakes everyone, so the thread that can make progress always gets a chance. Use «notify()» only when all waiters wait for the same condition and any one of them can act.` },
  { g: "Q6", part: "Q6", marks: 15, topic: "waitnotify", src: "ICTX-6-2", see: "L3-48",
    q: R`Inside the Producer's «run()», how should «InterruptedException» from «buf.put(i)» be handled?`,
    o: [R`Catch it, call «Thread.currentThread().interrupt()» to restore the flag, print a message and stop the loop`,
      R`Catch it and do nothing, so the loop carries on putting values as if the interruption never happened`,
      R`Add «throws InterruptedException» to «run()», so the exception is passed up to the code that started it`,
      R`Catch it and call «buf.notifyAll()», so that every waiting thread wakes up and the whole program can end`],
    a: R`«Runnable.run()» can't declare checked exceptions, so «throws InterruptedException» doesn't compile. An interrupt is a polite request to **stop**: catching the exception clears the thread's interrupt flag, so the handler should **restore it** with «Thread.currentThread().interrupt()», report it, and leave the loop: «try { for (int i = 1; i <= 5; i++) buf.put(i); } catch (InterruptedException e) { Thread.currentThread().interrupt(); System.out.println("Producer interrupted"); }». Swallowing it silently hides the request; «buf.notifyAll()» outside «synchronized (buf)» would throw «IllegalMonitorStateException».` },

  /* ── Q7 ── */
  { g: "Q7", part: "Q7", marks: 15, orig: true, topic: "semuse", src: "ICT25-7", see: "V4-12",
    q: R`Implement «DatabaseConnectionPool» using a Semaphore:
· constructor «DatabaseConnectionPool(int maxConnections)»
· «Connection getConnection(long timeoutMs)»: acquires a connection with a timeout, returns null on timeout
· «releaseConnection(Connection conn)»: returns the connection to the pool
· a «Semaphore» with fair policy, «tryAcquire()» with a timeout, proper use of try-finally (10 marks)
Then a «Worker» (Runnable) that tries for a connection with a 5-second timeout, simulates a query with «Thread.sleep», releases the connection in «finally», and prints a message on timeout. (5 marks)

Which «getConnection» is correct?`,
    o: [R`«if (!sem.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS)) return null; synchronized (pool) { return pool.poll(); }»`,
      R`«sem.acquire(); if (pool.isEmpty()) return null; synchronized (pool) { return pool.poll(); }»`,
      R`«if (!sem.tryAcquire()) Thread.sleep(timeoutMs); synchronized (pool) { return pool.poll(); }»`,
      R`«synchronized (pool) { if (!sem.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS)) return null; return pool.poll(); }»`],
    a: R`«tryAcquire(timeout, unit)» waits **up to** the timeout for a permit and returns «false» if none came, so the method can return «null». Holding the «pool» lock while waiting for a permit (last option) blocks every «releaseConnection» and can deadlock. «acquire()» has no timeout, and a plain «tryAcquire()» then sleeping doesn't take a permit at all. Full answer: «import java.util.concurrent.*; class Connection { private final int id; Connection(int id) { this.id = id; } public String toString() { return "Conn-" + id; } } class DatabaseConnectionPool { private final Semaphore sem; private final ConcurrentLinkedQueue<Connection> pool = new ConcurrentLinkedQueue<>(); public DatabaseConnectionPool(int maxConnections) { sem = new Semaphore(maxConnections, true); for (int i = 1; i <= maxConnections; i++) pool.add(new Connection(i)); } public Connection getConnection(long timeoutMs) throws InterruptedException { if (!sem.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS)) return null; return pool.poll(); } public void releaseConnection(Connection conn) { if (conn == null) return; pool.offer(conn); sem.release(); } }» «class Worker implements Runnable { private final DatabaseConnectionPool db; Worker(DatabaseConnectionPool db) { this.db = db; } public void run() { String me = Thread.currentThread().getName(); Connection c = null; try { c = db.getConnection(5000); if (c == null) { System.out.println(me + ": timed out waiting for a connection"); return; } System.out.println(me + " got " + c); Thread.sleep(2000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } finally { if (c != null) { db.releaseConnection(c); System.out.println(me + " released " + c); } } } }» «true» in «new Semaphore(n, true)» makes it **fair** (FIFO), so no worker starves. Release only if a connection was actually obtained, otherwise the pool would gain an extra permit.` },
  { g: "Q7", part: "Q7", marks: 15, topic: "semuse", src: "ICTX-7-1", see: "V4-12",
    q: R`A Worker does this:

«Connection c = null;»
«try {»
«  c = db.getConnection(5000);»
«  runQuery(c);»
«} finally {»
«  db.releaseConnection(c);»
«}»

and «releaseConnection» always calls «sem.release()». What goes wrong when «getConnection» times out?`,
    o: [R`It releases a permit it never took, so the pool now allows one more user than it has connections`,
      R`Nothing: «release()» on a semaphore with no permits taken is ignored, so the count never changes`,
      R`The «finally» block never runs after a timeout, so the worker's thread is left blocked for ever`,
      R`«release()» throws «IllegalMonitorStateException», since this thread does not own that semaphore`],
    a: R`On timeout, «c» is «null» and no permit was taken. «runQuery(null)» fails, then «finally» still calls «releaseConnection(null)» → «sem.release()», which **adds** a permit (a Semaphore has no owner and no upper limit). Now «availablePermits()» is one more than the real number of connections, so later a worker gets a permit but «pool.poll()» returns null. Fix: «if (c == null) { print timeout; return; }» before using it, and in «finally» release only «if (c != null)».` },
  { g: "Q7", part: "Q7", marks: 15, topic: "semuse", src: "ICTX-7-2", see: "V4-12",
    q: R`«DatabaseConnectionPool pool = new DatabaseConnectionPool(3);»

6 workers start at the same time. Each holds its connection for 2 seconds and waits at most 5 seconds for one.

What happens?`,
    o: [R`3 run at once, the other 3 wait about 2 s and then get connections; all six finish in about 4 s`,
      R`3 run at once and the other 3 time out straight away, since no connection is free when they ask`,
      R`All 6 run at once, since the 5-second timeout lets extra workers share the same 3 connections`,
      R`3 run at once and the other 3 wait for ever, since a fair semaphore never lets late threads in`],
    a: R`Three workers get permits straight away. The rest block in «tryAcquire(5000 ms)». After about 2 s the first three release, and the waiting three get permits (in arrival order, since the semaphore is fair), well inside their 5-second limit. Total about 4 s; nobody times out. A worker would only time out if it waited more than 5 s, e.g. with 12 workers on 3 connections (the last three would wait about 6 s).` },

  /* ── Q8 a) ── */
  { g: "Q8", part: "Q8 a)", marks: 5, orig: true, topic: "pools", src: "ICT25-8a", see: "N5-07",
    q: R`Scenario: 100 data files to process. Each file takes 2 seconds. Processing is CPU-intensive.

Choose and justify the right thread pool type (Fixed / Cached / Single / Scheduled). Why, and with what parameters?`,
    o: [R`Fixed, with n = «Runtime.getRuntime().availableProcessors()»: CPU work can't use more threads than cores`,
      R`Cached: it makes 100 threads at once, so all 100 files finish in 2 seconds whatever the number of cores`,
      R`Single: CPU-intensive work must run one file at a time, otherwise the results come out in the wrong order`,
      R`Scheduled, with a 2-second fixed rate: it starts one file every 2 seconds so the CPU never gets overloaded`],
    a: R`**Fixed thread pool**, sized to the number of CPU cores: «int n = Runtime.getRuntime().availableProcessors(); ExecutorService ex = Executors.newFixedThreadPool(n);». Why: the work is **CPU-bound**, so each thread keeps a core busy; more threads than cores add context switching and memory, not speed. The pool reuses n threads and queues the rest. **Cached** would create about 100 threads that fight over the same few cores (and grows without limit). **Single** uses one core only: 100 × 2 s = 200 s. **Scheduled** is for delayed or repeating jobs. With 8 cores: 100 / 8 → 13 rounds × 2 s ≈ **26 s**. (n + 1 is also accepted, to cover a thread that briefly stalls.)` },
  { g: "Q8", part: "Q8 a)", marks: 5, topic: "pools", src: "ICTX-8a-1", see: "N5-07",
    q: R`Same 100 files, 2 seconds each, on a machine with 4 cores, using «newFixedThreadPool(4)».

About how long does it take in total?`,
    o: [R`About 50 seconds: 4 files at a time gives 25 rounds of 2 seconds`,
      R`About 2 seconds: the pool runs all 100 files at the same moment`,
      R`About 200 seconds: a pool still runs the files one after another`,
      R`About 8 seconds: 4 threads × 2 seconds, however many files exist`],
    a: R`4 threads each process one file at a time: 100 / 4 = **25 rounds** × 2 s = about **50 s**. A single thread would take 100 × 2 = 200 s, so the pool gives a 4× speed-up, which is the most 4 cores can give for CPU-bound work. Adding more threads (say 100) would not get below about 50 s; it would only add switching overhead.` },
  { g: "Q8", part: "Q8 a)", marks: 5, topic: "pools", src: "ICTX-8a-2", see: "N5-07",
    q: R`Now each of the 100 tasks spends most of its 2 seconds **waiting on a remote web service** (I/O-bound), not using the CPU.

How should the pool choice change?`,
    o: [R`Use more threads than cores (a bigger fixed pool, or virtual threads): blocked threads leave cores idle`,
      R`Keep exactly one thread per core, because adding more threads always slows down every type of work`,
      R`Use «newSingleThreadExecutor()», because I/O waits are shorter when only one thread calls the service`,
      R`Use «newScheduledThreadPool(1)» to start one call every 2 seconds, so the service is never busy`],
    a: R`When a thread is blocked on I/O it isn't using its core, so you can run **many more threads than cores**. A common sizing rule: threads ≈ cores × (1 + wait time / compute time). Choices: a larger «newFixedThreadPool(n)», a bounded cached-style «ThreadPoolExecutor», or (Java 21) «Executors.newVirtualThreadPerTaskExecutor()», which is made for blocking I/O. With 100 threads all calls overlap and finish in about 2 s.` },

  /* ── Q8 b) ── */
  { g: "Q8", part: "Q8 b)", marks: 10, orig: true, topic: "callable", src: "ICT25-8b", see: "N5-19",
    q: R`Implement the solution:
· «FileProcessor» (Callable) takes a filename in its constructor, simulates processing with «Thread.sleep(2000)», returns «"Processed: [filename]"»
· «main» creates an appropriate ExecutorService, submits 100 FileProcessor tasks, collects all results with Future objects, prints the total time, and shuts the executor down properly

Which «main» body is correct?`,
    o: [R`«for (…) futures.add(ex.submit(new FileProcessor(name))); for (Future<String> f : futures) System.out.println(f.get()); ex.shutdown();»`,
      R`«for (…) { Future<String> f = ex.submit(new FileProcessor(name)); System.out.println(f.get()); } ex.shutdown();»`,
      R`«for (…) futures.add(ex.submit(new FileProcessor(name))); ex.shutdownNow(); for (Future<String> f : futures) System.out.println(f.get());»`,
      R`«for (…) ex.execute(new FileProcessor(name)); for (Future<String> f : futures) System.out.println(f.get()); ex.shutdown();»`],
    a: R`Submit **all** tasks first, then call «get()» on each Future. Calling «get()» straight after each «submit()» waits for that file before submitting the next, so it runs one at a time (200 s). «shutdownNow()» interrupts the running tasks, and «execute()» takes only a Runnable and returns no Future. Full answer: «import java.util.*; import java.util.concurrent.*; class FileProcessor implements Callable<String> { private final String filename; FileProcessor(String filename) { this.filename = filename; } public String call() throws Exception { Thread.sleep(2000); return "Processed: " + filename; } } public class Main { public static void main(String[] args) { int cores = Runtime.getRuntime().availableProcessors(); ExecutorService ex = Executors.newFixedThreadPool(cores); List<Future<String>> futures = new ArrayList<>(); long start = System.currentTimeMillis(); for (int i = 1; i <= 100; i++) futures.add(ex.submit(new FileProcessor("file" + i + ".dat"))); try { for (Future<String> f : futures) System.out.println(f.get()); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } catch (ExecutionException e) { System.out.println("Task failed: " + e.getCause()); } finally { ex.shutdown(); try { if (!ex.awaitTermination(60, TimeUnit.SECONDS)) ex.shutdownNow(); } catch (InterruptedException e) { ex.shutdownNow(); } } System.out.println("Total time: " + (System.currentTimeMillis() - start) + " ms"); } }» «shutdown()» stops new tasks and lets queued ones finish; «awaitTermination» waits, and «shutdownNow()» is the fallback.` },
  { g: "Q8", part: "Q8 b)", marks: 10, topic: "callable", src: "ICTX-8b-1", see: "N5-19",
    q: R`Instead of a loop of «submit()» calls, the student builds a «List<FileProcessor> tasks» and calls «ex.invokeAll(tasks)».

What does «invokeAll» return, and when?`,
    o: [R`A «List<Future<String>>» in task order, returned only after every task has finished`,
      R`A single «Future<String>» holding the result of whichever task happens to finish first`,
      R`A «List<String>» of results, returned at once while the tasks keep running in the background`,
      R`Nothing: it runs the tasks on the calling thread one by one and prints each result itself`],
    a: R`«invokeAll(Collection<Callable<T>>)» submits every task and **blocks until all are done**, then returns a «List<Future<T>>» in the same order as the tasks; each «get()» then returns at once (or throws «ExecutionException» if that task failed). Example: «for (Future<String> f : ex.invokeAll(tasks)) System.out.println(f.get());». «invokeAny» is the one that returns the first successful result and cancels the rest.` },
  { g: "Q8", part: "Q8 b)", marks: 10, topic: "callable", src: "ICTX-8b-2", see: "R8-04",
    q: R`One «FileProcessor.call()» throws «IOException("bad header")» for file 42.

What happens when main calls «get()» on that file's Future?`,
    o: [R`«get()» throws «ExecutionException», and «e.getCause()» is the original «IOException»`,
      R`The «IOException» is printed by the pool thread and «get()» simply returns «null»`,
      R`«get()» throws the «IOException» itself, unwrapped, exactly as «call()» threw it`,
      R`The whole pool shuts down, and every other Future's «get()» throws an exception`],
    a: R`An exception thrown in «call()» is caught by the executor and stored in the Future. «get()» then throws «ExecutionException» wrapping it; «e.getCause()» gives the «IOException("bad header")». Other tasks are not affected, and the pool thread goes on to the next task. So catch «ExecutionException» per Future if you want the other 99 results: «try { System.out.println(f.get()); } catch (ExecutionException e) { System.out.println("Failed: " + e.getCause().getMessage()); }».` },
  /* ══ 2026 MOCK ICT (In Class Test – MOCK – 4 Dec 2026, 120 min, 100 marks). Same 8 questions as the 2026 Practice Paper, in a different order. ══ */
  /* ── Mock Q1: Reading and updating a shared symbol table (10) ── */
  { g: "M1", part: "Mock Q1 a)", marks: 3, orig: true, b: "mock26", topic: "rw", src: "MOCK26-1a",
    q: R`A shared symbol table uses a «ReentrantReadWriteLock rw» and a «HashMap<String,Integer> symbols». All access uses «rw»; entries are never removed; «build(key)» is short, returns non-null and does not touch the table.

«Integer resolve(String key) { rw.readLock().lock(); try { Integer v = symbols.get(key); if (v != null) return v; rw.writeLock().lock(); try { v = build(key); symbols.put(key, v); return v; } finally { rw.writeLock().unlock(); } } finally { rw.readLock().unlock(); } }»

(a) Explain why even one thread may stop making progress when the key is not in the table, and why a fair lock does not solve it. Which explanation is right?`,
    o: [R`The thread still holds the read lock; the write lock waits for every reader to leave, itself included, so it waits for ever. Fairness only orders the queue`,
      R`The write lock is not reentrant, so the second «lock()» call throws «IllegalMonitorStateException»; a fair lock would let the same thread straight through`,
      R`«HashMap.put» blocks while any reader is iterating, so the thread waits on the map itself; a fair lock would give the writer priority and end the wait`,
      R`The read lock is released too early, so another writer slips in and blocks this thread; a fair lock would stop that writer from barging ahead of it`],
    a: R`**No upgrade.** «ReentrantReadWriteLock» lets a writer in only when **no** thread holds the read lock. Here the same thread still holds its read lock (released only in the outer «finally») while it calls «writeLock().lock()». The write lock waits for all readers to leave, and one of those readers is the waiting thread itself: a **self-deadlock**, even with a single thread. (A downgrade, write → read, is allowed; read → write is not.)

**Why fairness doesn't help:** a fair lock only decides the **order** in which queued threads are granted the lock. The problem is not ordering but a wait on a condition (zero readers) that this thread itself prevents from ever becoming true. Every other writer that queues behind it also hangs, and new readers queue behind the waiting writer in fair mode, so the whole table can stall.` },
  { g: "M1", part: "Mock Q1 b)", marks: 5, orig: true, b: "mock26", topic: "rw", src: "MOCK26-1b",
    q: R`(b) Rewrite «resolve» using «rw». It must: allow many threads to read existing entries concurrently; build a value only once for a key that is not already stored (assuming «build» completes normally); never hold a read lock while acquiring the write lock.

Which version meets all three?`,
    o: [R`«rw.readLock().lock(); try { Integer v = symbols.get(key); if (v != null) return v; } finally { rw.readLock().unlock(); } rw.writeLock().lock(); try { Integer v = symbols.get(key); if (v == null) { v = build(key); symbols.put(key, v); } return v; } finally { rw.writeLock().unlock(); }»`,
      R`«rw.readLock().lock(); try { Integer v = symbols.get(key); if (v != null) return v; } finally { rw.readLock().unlock(); } rw.writeLock().lock(); try { Integer v = build(key); symbols.put(key, v); return v; } finally { rw.writeLock().unlock(); }»`,
      R`«rw.readLock().lock(); try { Integer v = symbols.get(key); if (v != null) return v; rw.writeLock().lock(); try { Integer w = symbols.get(key); if (w == null) { w = build(key); symbols.put(key, w); } return w; } finally { rw.writeLock().unlock(); } } finally { rw.readLock().unlock(); }»`,
      R`«Integer v; rw.readLock().lock(); try { v = symbols.get(key); } finally { rw.readLock().unlock(); } if (v == null) { v = build(key); rw.writeLock().lock(); try { symbols.put(key, v); } finally { rw.writeLock().unlock(); } } return v;»`],
    a: R`Release the read lock **before** taking the write lock, then **check again** under the write lock:
«Integer resolve(String key) { rw.readLock().lock(); try { Integer v = symbols.get(key); if (v != null) return v; } finally { rw.readLock().unlock(); } rw.writeLock().lock(); try { Integer v = symbols.get(key); if (v == null) { v = build(key); symbols.put(key, v); } return v; } finally { rw.writeLock().unlock(); } }»
- **Concurrent reads:** the fast path uses only the read lock, so many threads can find existing keys at once.
- **No upgrade:** the read lock is fully released before «writeLock().lock()».
- **Built once:** «build» runs only under the write lock and only if the second lookup still finds nothing.
Why the others fail: without the second «get», two threads can both miss and both build; re-checking while **still holding the read lock** is the same self-deadlocking upgrade; building outside the write lock lets several threads build the same key.` },
  { g: "M1", part: "Mock Q1 c)", marks: 2, orig: true, b: "mock26", topic: "rw", src: "MOCK26-1c",
    q: R`(c) Explain why a second lookup is necessary after releasing the read lock, and state one test assertion for many threads looking up the same absent key. Which answer fits?`,
    o: [R`Between the two locks another thread may build and store the key; recheck or it is built twice. Test: start N threads together, assert build ran exactly once`,
      R`The read lock may have cached a stale «null», so a second read refreshes memory. Test: assert every thread printed «null» once before the real value`,
      R`The write lock clears the map's cache on entry, so the key must be fetched again. Test: assert the map's «size()» grew by N after N threads finish`,
      R`It is needed only on unfair locks, where writers may barge in. Test: make the lock fair and assert that build ran N times, once for each thread`],
    a: R`**Why recheck:** after the read lock is released there is a gap before the write lock is granted. Another thread can get the write lock first, build the value and store it. Without the second «get», this thread would build again and overwrite it, so the value is built more than once (and callers may see different objects). The check under the write lock is the classic **check, then re-check** pattern.

**Test:** count calls with «AtomicInteger builds» inside a stub «build». Use a «CountDownLatch start» so N threads (say 8) all call «resolve("x")» at the same moment. Assert «builds.get() == 1», and that all N results are the same value.` },

  /* ── Mock Q2: Coordinating a dynamically discovered batch of tasks (15) ── */
  { g: "M2", part: "Mock Q2 a)", marks: 4, orig: true, b: "mock26", topic: "phaser", src: "MOCK26-2a",
    q: R`A coordinator discovers an unknown number of independent tasks. Each worker prepares a local result, then waits until discovery is finished and all registered tasks have prepared; only then may workers publish. The coordinator alone registers parties and starts with registration open.

«final Phaser phase = new Phaser(1); final AtomicBoolean failed = new AtomicBoolean(false); final Queue<Future<?>> jobs = new ConcurrentLinkedQueue<>();»

(a) Explain the risks of a zero-party Phaser, or of registering only inside each worker, and the role of the coordinator's party and each worker's party. Which answer is right?`,
    o: [R`A worker that registers itself may arrive before others register, so the phase advances early; the coordinator's party holds the phase until discovery ends`,
      R`A zero-party Phaser throws on its first «register()»; the coordinator's party is only needed so «getPhase()» can return a valid number while tasks run`,
      R`Workers registering themselves would block for ever in «register()»; the coordinator's party lets each worker skip waiting if it starts late in the batch`,
      R`There is no risk except speed; the coordinator's party exists only so the coordinator itself can also publish a result when all the workers have finished`],
    a: R`**The risk:** a phase advances as soon as **arrived == registered**. If workers register themselves (or the Phaser starts with 0 parties), a fast worker can register, prepare and arrive while the others are not yet registered. Arrived equals registered, so the phase advances and it publishes too early. With 0 parties a Phaser can also reach a state where all parties have deregistered and it terminates.

**Coordinator's party (the 1 in «new Phaser(1)»):** an extra party that has not arrived, so the phase **cannot advance while discovery is still running**, however many workers have already arrived. The coordinator deregisters it once, when discovery ends; that is the moment the barrier may open.

**Each worker's party:** registered by the coordinator **before** submitting the task, so the phase also waits for that worker's arrival. Each party is a promise: "do not advance until this one has prepared".` },
  { g: "M2", part: "Mock Q2 b)", marks: 8, orig: true, b: "mock26", topic: "phaser", src: "MOCK26-2b",
    q: R`(b) Implement «launch(ExecutorService pool)» and «runJob(String id)». Register each worker before submitting it and keep the accepted futures; deregister the coordinator exactly once when discovery ends. On discovery failure, submission rejection or a worker «RuntimeException», record failure and force termination. Released workers must not publish after a failure; deregister workers after successful publication. Do not shut down the executor.

Which «runJob» is correct?`,
    o: [R`«try { var v = prepare(id); if (phase.arriveAndAwaitAdvance() < 0 || failed.get()) return; publish(id, v); phase.arriveAndDeregister(); } catch (RuntimeException e) { failed.set(true); phase.forceTermination(); throw e; }»`,
      R`«try { var v = prepare(id); phase.arriveAndAwaitAdvance(); publish(id, v); phase.arriveAndDeregister(); } catch (RuntimeException e) { failed.set(true); phase.forceTermination(); throw e; }»`,
      R`«phase.register(); try { var v = prepare(id); if (phase.arriveAndAwaitAdvance() < 0) return; publish(id, v); phase.arriveAndDeregister(); } catch (RuntimeException e) { failed.set(true); }»`,
      R`«try { var v = prepare(id); phase.arriveAndDeregister(); phase.awaitAdvance(phase.getPhase()); publish(id, v); } catch (RuntimeException e) { failed.set(true); phase.forceTermination(); }»`],
    a: R`«void launch(ExecutorService pool) { try { for (String id : discover()) { phase.register(); try { jobs.add(pool.submit(() -> runJob(id))); } catch (RejectedExecutionException e) { phase.arriveAndDeregister(); fail(); break; } } } catch (RuntimeException e) { fail(); } finally { phase.arriveAndDeregister(); } }»
«void fail() { failed.set(true); phase.forceTermination(); }»
«void runJob(String id) { try { var v = prepare(id); if (phase.arriveAndAwaitAdvance() < 0 || failed.get()) return; publish(id, v); phase.arriveAndDeregister(); } catch (RuntimeException e) { fail(); throw e; } }»
Key points:
- **Register before submit:** the party exists before the worker can possibly arrive.
- **Rejected submit:** that worker will never run, so take its party back («arriveAndDeregister») and fail, so nobody waits for it.
- **Coordinator deregisters exactly once,** in «finally», whether discovery ended normally or threw.
- **Failure:** «forceTermination()» releases every waiter at once; «arriveAndAwaitAdvance()» then returns a **negative** number, and the «failed» check stops publishing.
- **Rethrow** in «runJob» so the worker's «Future» records the failure.
- The supplied executor is never shut down.` },
  { g: "M2", part: "Mock Q2 c)", marks: 3, orig: true, b: "mock26", topic: "phaser", src: "MOCK26-2c",
    q: R`(c) Explain how the coordinator can confirm overall success after «launch», including failure during publication; compare with a fixed-party «CyclicBarrier»; state one controlled test assertion for a task discovered late. Which answer fits?`,
    o: [R`Call «get()» on every saved future and check «failed» is false. A CyclicBarrier needs its party count up front. Test: nothing publishes before the late task prepares`,
      R`Check that «phase.isTerminated()» is true, since that means everyone published. A CyclicBarrier is the same. Test: the late task publishes first of all`,
      R`Read «phase.getRegisteredParties()»; zero means success. A CyclicBarrier is faster for unknown counts. Test: the late task is skipped and never run`,
      R`Check «jobs.isEmpty()», as finished futures remove themselves. A CyclicBarrier can add parties with «register()». Test: all tasks publish in submit order`],
    a: R`**Confirm success:** keep every accepted «Future» in «jobs». After «launch», call «get()» on each (with a timeout). An «ExecutionException» shows a worker threw, **including during «publish»**, which happens after the barrier, so the Phaser alone would not show it. Finally check «failed.get() == false». Only if every «get()» returns normally and nothing failed did the whole batch succeed.

**vs CyclicBarrier:** a «CyclicBarrier» needs a **fixed** number of parties in its constructor. With an unknown number of discovered tasks you can't know it in advance, and you can't add parties later. A «Phaser» lets the coordinator «register()» as tasks are found and «arriveAndDeregister()» when done.

**Test:** make «discover()» return task A, then block on a latch before returning task B. Let A prepare and wait, then assert **nothing has been published yet**. Release the latch so B is discovered and prepares; then assert both A and B published.` },

  /* ── Mock Q3: Reserving two types of resources (15) ── */
  { g: "M3", part: "Mock Q3 a)", marks: 4, orig: true, b: "mock26", topic: "semuse", src: "MOCK26-3a",
    q: R`A rendering service needs one CPU permit and two memory permits per render: «final Semaphore cpu = new Semaphore(4, true); final Semaphore memory = new Semaphore(6, true);». All callers acquire in the same order; one total timeout covers both acquisitions.

(a) A developer acquires CPU first, then memory, but returns at once if memory acquisition fails. Explain two ways permits could be lost or restored incorrectly, why fairness does not fix permit accounting, and why different acquisition orders are dangerous. Which answer is right?`,
    o: [R`Returning without releasing CPU leaks a permit; releasing memory that was never got adds permits. Fairness only orders waiters. Mixed orders can deadlock`,
      R`Fair semaphores track the owner of each permit, so permits can't be lost; the risk is only speed. Mixed orders are fine because each «acquire» is atomic`,
      R`Permits are lost only if «release()» is called from another thread; fairness then returns them to the first waiter. Mixed orders only cause starvation`,
      R`A failed «tryAcquire» takes one permit anyway, which fairness gives back later; acquiring in a different order is safe as long as both are fair`],
    a: R`**Two ways permits go wrong:**
1. **Leak:** the CPU permit was acquired, memory failed and the method returns without «cpu.release()». One CPU permit is gone for ever; after four such failures nobody can render.
2. **Over-release:** a blanket «finally { cpu.release(); memory.release(2); }» runs even when memory (or CPU) was never acquired. That **creates** permits the semaphore never had, so more renders run than memory allows. Releasing 1 instead of 2, or releasing twice on an exception path, breaks the count the same way.

**Why fairness doesn't help:** a «Semaphore» is just a counter with no owner. Fairness only decides **which waiter** gets the next permit (FIFO); it does not check that releases match acquires.

**Different orders:** thread A holds CPU and waits for memory while thread B holds memory and waits for CPU. That is hold-and-wait plus circular wait, so a **deadlock** (or, with timeouts, repeated failure). One global order (CPU, then memory) removes the cycle.` },
  { g: "M3", part: "Mock Q3 b)", marks: 8, orig: true, b: "mock26", topic: "semuse", src: "MOCK26-3b",
    q: R`(b) Implement «boolean process(long timeoutMs) throws InterruptedException». Reject a negative timeout; use one total time budget on a monotonic clock; allow interruption; take both memory permits in one atomic call; render only after getting all permits; for a positive timeout, don't start rendering after the deadline; release only acquired permits, exactly once, on every path; return true only if rendering finishes normally and false if admission times out.

Which body is correct?`,
    o: [R`«long end = System.nanoTime() + MILLISECONDS.toNanos(timeoutMs); if (!cpu.tryAcquire(end - System.nanoTime(), NANOSECONDS)) return false; try { if (!memory.tryAcquire(2, end - System.nanoTime(), NANOSECONDS)) return false; try { render(); return true; } finally { memory.release(2); } } finally { cpu.release(); }»`,
      R`«long end = System.nanoTime() + MILLISECONDS.toNanos(timeoutMs); if (!cpu.tryAcquire(end - System.nanoTime(), NANOSECONDS)) return false; if (!memory.tryAcquire(2, end - System.nanoTime(), NANOSECONDS)) return false; try { render(); return true; } finally { memory.release(2); cpu.release(); }»`,
      R`«long end = System.nanoTime() + MILLISECONDS.toNanos(timeoutMs); try { cpu.tryAcquire(end - System.nanoTime(), NANOSECONDS); memory.tryAcquire(2, end - System.nanoTime(), NANOSECONDS); render(); return true; } finally { cpu.release(); memory.release(2); }»`,
      R`«if (!cpu.tryAcquire(timeoutMs, MILLISECONDS)) return false; try { if (!memory.tryAcquire(2, timeoutMs, MILLISECONDS)) return false; try { render(); return true; } finally { memory.release(2); } } finally { cpu.release(); }»`],
    a: R`«boolean process(long timeoutMs) throws InterruptedException { if (timeoutMs < 0) throw new IllegalArgumentException("negative timeout"); long end = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs); if (!cpu.tryAcquire(Math.max(0, end - System.nanoTime()), TimeUnit.NANOSECONDS)) return false; try { if (!memory.tryAcquire(2, Math.max(0, end - System.nanoTime()), TimeUnit.NANOSECONDS)) return false; try { if (timeoutMs > 0 && System.nanoTime() - end > 0) return false; render(); return true; } finally { memory.release(2); } } finally { cpu.release(); } }»
- **One budget:** a single deadline «end» from «System.nanoTime()» (monotonic, unlike «currentTimeMillis()»). Each wait gets only **what is left**.
- **Zero timeout:** «tryAcquire(0, …)» tries once without waiting.
- **Atomic pair:** «memory.tryAcquire(2, …)» takes both permits or none.
- **Interruptible:** timed «tryAcquire» throws «InterruptedException»; nested «finally» blocks still release what was taken.
- **Exactly once:** each «release» sits in the «finally» of the «try» that follows its own successful acquire, so a failed acquire is never released.
- A «RuntimeException» from «render()» propagates (the result is not true) after both releases.
Why the others fail: ignoring «tryAcquire»'s result renders without permits and releases ones never taken; using the full «timeoutMs» for each wait gives two budgets, not one.` },
  { g: "M3", part: "Mock Q3 c)", marks: 3, orig: true, b: "mock26", topic: "semuse", src: "MOCK26-3c",
    q: R`(c) Design a test that controls the execution order so that acquisition fails after the first resource (CPU) is obtained. State assertions for permit restoration and for the maximum number of simultaneous renders. Which test is right?`,
    o: [R`Take 5 memory permits in the test, then call «process(50)»: it gets CPU, can't get 2 memory, returns false. Assert CPU is back to 4, memory 1; max renders ≤ 3`,
      R`Call «process(0)» on a fresh service: it gets CPU then fails memory. Assert «availablePermits()» is 0 for both; at most 4 renders, one per CPU`,
      R`Interrupt the thread before it starts so it never gets CPU. Assert CPU is 3 and memory 6 afterwards; at most 6 renders, one per memory permit`,
      R`Run 100 threads at random and hope one fails at memory. Assert the permits add up to 10 at the end; at most 4 renders at once, the CPU count`],
    a: R`**Force the failure point:** in the test, call «memory.acquire(5)» so only 1 memory permit is left (CPU still has 4). Then call «process(50)». It gets a CPU permit, then waits up to the remaining budget for 2 memory permits, which can never come, and returns «false».

**Assertions:**
- «process» returned «false» and «render()» was never called (count it).
- «cpu.availablePermits() == 4» (the CPU permit was given back).
- «memory.availablePermits() == 1» (nothing extra released).
- After the test does «memory.release(5)», memory is back to 6.

**Max simultaneous renders:** «render()» increments an «AtomicInteger active», records the max seen, then waits on a latch. Start 10 threads, let them all block, then assert the max is **≤ 3**. Memory allows 6 ÷ 2 = 3, which is tighter than CPU's 4.` },

  /* ── Mock Q4: Nested tasks and executor shutdown (10) ── */
  { g: "M4", part: "Mock Q4 a)", marks: 4, orig: true, b: "mock26", topic: "pools", src: "MOCK26-4a",
    q: R`A service creates a single-thread executor with a non-daemon platform thread. The parent task starts; «childWork()» finishes if it gets a chance to run; no other tasks are submitted.

«ExecutorService pool = Executors.newSingleThreadExecutor(); Future<?> parent = pool.submit(() -> { Future<Integer> child = pool.submit(() -> childWork()); try { record(child.get()); } catch (InterruptedException e) { log(e); } catch (ExecutionException e) { log(e); } }); pool.shutdown();» (shutdown is called later by a coordinator)

(a) Trace the run when the child is submitted before shutdown and say why progress stops; then explain the different failure if shutdown happens before the child is submitted. Which answer is right?`,
    o: [R`The one thread runs the parent, which blocks on «child.get()» while the child waits in the queue behind it: starvation deadlock. Shutdown first: submit throws RejectedExecutionException`,
      R`The child runs at once on a second thread, so all is fine; if shutdown comes first, «child.get()» returns null and «record(null)» runs and logs a warning`,
      R`«shutdown()» interrupts the parent, so «get()» throws «InterruptedException» and it is logged; if shutdown comes first, the child runs anyway after the parent`,
      R`The parent finishes before the child starts, so «record» is skipped; if shutdown comes first, the JVM exits at once because the worker becomes a daemon`],
    a: R`**Child submitted before shutdown:** the pool's only thread is running the parent. The child goes into the queue. The parent calls «child.get()» and blocks until the child finishes, but the child can only run on that same thread, which is busy waiting for it. This is **thread-starvation deadlock**. «shutdown()» does not help: it stops new submissions and lets queued tasks finish, but it **does not interrupt** the running parent. The pool never terminates, and because the worker is a **non-daemon** thread, the JVM cannot exit either.

**Shutdown before the child is submitted:** «pool.submit(child)» inside the parent throws «RejectedExecutionException». Only «InterruptedException» and «ExecutionException» are caught, so this unchecked exception escapes the parent. The parent's «Future» completes exceptionally, «record» never runs, and nothing is logged unless someone calls «parent.get()». A **silent failure**, not a hang.` },
  { g: "M4", part: "Mock Q4 b)", marks: 4, orig: true, b: "mock26", topic: "pools", src: "MOCK26-4b",
    q: R`(b) Suggest a design that stops the parent from blocking the child indefinitely (not via thread priority or ThreadGroup). Explain how the coordinator shuts down within a limited time, how cancellation reaches dependent tasks, and how to confirm that recording succeeded rather than only that a task ended. Which design is right?`,
    o: [R`Run children on a separate pool or chain them without blocking. Shut down, «awaitTermination» with a limit, then «shutdownNow()». Cancel the child too; check the record result`,
      R`Raise the child thread's priority so it pre-empts the parent; call «shutdownNow()» at once; check «parent.isDone()» to confirm that recording succeeded`,
      R`Put the parent in its own ThreadGroup and interrupt the group; call «shutdown()» and wait without a limit; confirm by checking that no exception was printed`,
      R`Use «newFixedThreadPool(1)» instead, which queues children first; call «System.exit()» after a delay; confirm by seeing «parent.isCancelled()» is false`],
    a: R`**Don't block the only thread on its own queue.** Either run children on a **separate** executor (or a pool with enough threads), or don't block at all: «CompletableFuture.supplyAsync(this::childWork, childPool).thenAccept(this::record)». ForkJoin-style «join()» is another option.

**Bounded shutdown:** «pool.shutdown(); if (!pool.awaitTermination(5, SECONDS)) { pool.shutdownNow(); pool.awaitTermination(5, SECONDS); }». «shutdownNow()» interrupts running tasks and returns the ones that never started.

**Passing cancellation:** keep the child's «Future». When the parent is interrupted or cancelled it calls «child.cancel(true)» and restores its interrupt flag with «Thread.currentThread().interrupt()». The coordinator cancels the parent with «parent.cancel(true)».

**Confirm recording:** «isDone()» is also true after a failure or cancellation. Instead, have the task return a result («record» returns a status, or the «CompletableFuture» of the whole chain) and call «get()» with a timeout. Success only if it returns normally, with no «ExecutionException» and no «CancellationException».` },
  { g: "M4", part: "Mock Q4 c)", marks: 2, orig: true, b: "mock26", topic: "pools", src: "MOCK26-4c",
    q: R`(c) Explain why using a daemon worker, or replacing the executor with virtual threads, does not on its own guarantee successful recording, and state one result a test should check. Which answer fits?`,
    o: [R`A daemon just lets the JVM quit with the work unfinished; virtual threads end the starvation but not rejection or failure. Test: «record» ran once with the child value`,
      R`A daemon thread runs faster and so finishes the child in time; virtual threads guarantee success too. Test: the pool reports «isShutdown()» as true at the end`,
      R`Daemon threads cannot call «get()», so recording fails; virtual threads cannot run nested tasks. Test: the parent's «Future» throws «ExecutionException»`,
      R`Both fix it completely, because neither can deadlock or be rejected. Test: the test passes if the JVM exits within one second of calling «shutdown()»`],
    a: R`**Daemon worker:** this only means the JVM may **exit** while the thread is still stuck. The deadlock is still there; it is just abandoned, and «record» still never runs.

**Virtual threads** («newVirtualThreadPerTaskExecutor()»): each task gets its own thread, so the child can run while the parent waits, which removes the starvation. But it does **not** guarantee recording: submitting after «shutdown()» is still rejected, «childWork()» or «record» can still throw, and the task can be cancelled. The parent's exceptions still go unnoticed unless someone checks its «Future».

**Test:** check that «record» was called **exactly once with the child's value** (and that «parent.get(timeout)» returns normally), not merely that the task finished or that the pool terminated.` },

  /* ── Mock Q5: Exchanging data and validating it together (10) ── */
  { g: "M5", part: "Mock Q5 a)", marks: 3, orig: true, b: "mock26", topic: "exchanger", src: "MOCK26-5a",
    q: R`Two workers process data in rounds (epochs). Each round, each worker builds a mutable sample list, exchanges a defensive copy with its partner and validates the list it receives. A round may be committed only if **both** validations succeed, and neither worker may start the next round until the current one is committed.

(a) Show an execution where the Exchanger completes but both validations have not succeeded, and say what goes wrong if each worker commits right after its own validation. Which answer is right?`,
    o: [R`Both swap fine; A's check passes, B's fails or is still running. If A commits on its own result, a bad round is saved, and with two commits it is saved twice`,
      R`The Exchanger fails whenever one list is invalid, so the case can't happen; committing right after validating is safe, because the swap has already checked both`,
      R`Both swap, but each gets back its own list, so both checks pass wrongly; committing right after validation is fine as long as the two lists are equal in size`,
      R`Exchange succeeds only after both validations, so both always pass; committing separately is just slower, because each worker writes the same data twice`],
    a: R`**Execution:** A and B both call «exchange» and it succeeds, so each now has the partner's copy. A validates B's list, gets «true» and moves on. B validates A's list and gets «false» (or is still validating, or throws). The **exchange** succeeded but the **round** is not valid.

**Committing on your own result:** if A commits straight after its own validation, the round is committed although B rejected it, so bad data is finalised. If B also commits, the round is committed **twice**. A may also race ahead into the next round while B is still on this one, so the two workers' rounds drift apart. The Exchanger only synchronises the **swap**, not the decision; you need a second meeting point after validation.` },
  { g: "M5", part: "Mock Q5 b)", marks: 5, orig: true, b: "mock26", topic: "exchanger", src: "MOCK26-5b",
    q: R`(b) Design a protocol using a **timed Exchanger** and a **two-party CyclicBarrier** whose barrier action commits exactly once per successful round. Explain how it handles: exchange timeout and validation failure; interruption and a broken barrier; an exception from the commit action. Neither worker may retry a failed round or move on if coordination fails. Which protocol is right?`,
    o: [R`Swap a copy with a timeout, validate, then «await» the barrier whose action commits. On timeout or failure, «reset()» the barrier; a broken barrier or a throwing commit stops both`,
      R`Commit inside each worker after «exchange», then «await» the barrier; on timeout just retry the exchange until it works, and ignore BrokenBarrierException`,
      R`Use the barrier first, then exchange, then let both workers call «commit()»; on any failure each worker skips this round and moves on to the next one`,
      R`Exchange without a timeout so it can never fail; the barrier action validates both lists; if commit throws, the barrier repairs itself and the round goes on`],
    a: R`**Each round, per worker:**
1. «List<T> got = ex.exchange(new ArrayList<>(sample), t, unit);» (send a defensive copy, with a timeout).
2. «if (!validate(got)) { barrier.reset(); stop; }»
3. «barrier.await(t, unit);» The barrier's **action is «commit()»**, which runs **once**, in the last thread to arrive, only when **both** workers have arrived, so only when both validated.
4. Only after «await» returns normally does the worker start the next round.

**Failures (no retries, stop the loop):**
- **Exchange timeout** («TimeoutException»): the partner's timed exchange also times out; stop (or «reset()» the barrier so the partner doesn't wait).
- **Validation failure:** don't «await»; call «barrier.reset()», so a partner already waiting gets «BrokenBarrierException», and stop.
- **Interruption:** «await»/«exchange» throws «InterruptedException» and the barrier breaks for the partner. Restore the interrupt flag and stop.
- **Broken barrier / await timeout:** «BrokenBarrierException» or «TimeoutException» means coordination failed; stop.
- **Commit throws:** the barrier is broken. The thread that ran the action gets the exception and the other gets «BrokenBarrierException», so both stop and the round is not counted.` },
  { g: "M5", part: "Mock Q5 c)", marks: 2, orig: true, b: "mock26", topic: "exchanger", src: "MOCK26-5c",
    q: R`(c) Compare a single «CountDownLatch» and a «Phaser» as alternatives for repeated validation rounds, and state one test assertion that detects a commit that happens too early or more than once. Which answer fits?`,
    o: [R`A latch is one-shot, so one can't cover many rounds; a Phaser is reusable and can commit once per phase. Test: one commit per round, after both validations`,
      R`A latch resets itself after reaching zero, so it suits rounds; a Phaser cannot repeat phases. Test: the commit count equals two times the number of rounds`,
      R`Both are one-shot, so neither works; only Exchanger can repeat. Test: assert that commit was called before both of the validations had finished`,
      R`A latch is best, because it lets parties join late; a Phaser needs a fixed count. Test: assert that the commit happened in a different thread from validation`],
    a: R`**CountDownLatch:** counts down **once** and cannot be reset. One latch can coordinate only one round; you would need a new latch each round and a safe way to hand it to both workers. It also has no built-in "run once when all arrive" action.

**Phaser:** reusable across phases (one phase = one round). «arriveAndAwaitAdvance()» each round, and an overridden «onAdvance(phase, parties)» can commit **once per phase**. Returning «true» from «onAdvance» terminates it, which suits stopping on failure.

**Test:** log events in order (validate A, validate B, commit) with a round number. Assert that for every round there is **exactly one** commit, and that it comes **after both** validations for that round returned «true». Also make one validation fail and assert **zero** commits for that round.` },

  /* ── Mock Q6: Managing subscriptions concurrently (10) ── */
  { g: "M6", part: "Mock Q6 a)", marks: 4, orig: true, b: "mock26", topic: "chm", src: "MOCK26-6a",
    q: R`An event router keeps a list of subscribers per topic. A subscriber appears only once per topic; different topics may change at the same time; a topic's entry is removed when its list becomes empty; callers can't reach the lists directly.

«final ConcurrentHashMap<String, CopyOnWriteArrayList<Consumer<String>>> routes = new ConcurrentHashMap<>(); void add(String topic, Consumer<String> c) { routes.computeIfAbsent(topic, k -> new CopyOnWriteArrayList<>()).addIfAbsent(c); } void remove(String topic, Consumer<String> c) { var list = routes.get(topic); if (list != null) { list.remove(c); if (list.isEmpty()) routes.remove(topic, list); } }»

(a) Show an order of execution where «add» finishes normally but the subscription is lost, and explain why thread-safe collections don't make the whole operation atomic. Which answer is right?`,
    o: [R`«remove» empties list L; «add» gets L from the map; «remove» then drops the topic; «add» puts c into L, now detached. Each call is atomic, the pair is not`,
      R`Two «add» calls on one topic each make a new list and one overwrites the other; ConcurrentHashMap does not lock «computeIfAbsent» at all, so it is unsafe`,
      R`«addIfAbsent» compares by identity, so an equal subscriber is added twice and later removed by mistake; CopyOnWriteArrayList is not thread-safe here`,
      R`«remove» throws «ConcurrentModificationException» while «add» is iterating the list, so the add is rolled back; thread-safe collections can't be mixed`],
    a: R`**Lost update:** a topic has one subscriber «c0» in list «L».
1. T1 «remove(t, c0)»: «get» returns «L» and «L.remove(c0)» makes it empty.
2. T2 «add(t, c1)»: «computeIfAbsent» finds the key still mapped and returns the same «L».
3. T1: «L.isEmpty()» is true, so «routes.remove(t, L)» deletes the entry.
4. T2: «L.addIfAbsent(c1)» adds to «L», but «L» is **no longer in the map**.
«add» returned normally, yet «c1» will never get events, and the next «add» creates a fresh list.

**Why:** each single call («computeIfAbsent», «addIfAbsent», «remove») is atomic **by itself**. The operation "find the list, change it, maybe remove the entry" spans **several** calls on **two** objects, and other threads can run between them (check-then-act). Thread-safe parts don't make a thread-safe whole.` },
  { g: "M6", part: "Mock Q6 b)", marks: 4, orig: true, b: "mock26", topic: "chm", src: "MOCK26-6b",
    q: R`(b) Rewrite «add» and «remove» so that changes to one topic are atomic, including creating or removing its map entry. Use the existing map and list types; assume arguments are non-null. Which pair is correct?`,
    o: [R`«add: routes.compute(topic, (k, l) -> { if (l == null) l = new CopyOnWriteArrayList<>(); l.addIfAbsent(c); return l; }); remove: routes.computeIfPresent(topic, (k, l) -> { l.remove(c); return l.isEmpty() ? null : l; });»`,
      R`«add: routes.putIfAbsent(topic, new CopyOnWriteArrayList<>()); routes.get(topic).addIfAbsent(c); remove: var l = routes.get(topic); l.remove(c); if (l.isEmpty()) routes.remove(topic);»`,
      R`«add: synchronized (topic) { routes.computeIfAbsent(topic, k -> new CopyOnWriteArrayList<>()).addIfAbsent(c); } remove: synchronized (topic) { var l = routes.get(topic); if (l != null && l.remove(c) && l.isEmpty()) routes.remove(topic); }»`,
      R`«add: routes.merge(topic, new CopyOnWriteArrayList<>(List.of(c)), (a, b) -> { a.addAll(b); return a; }); remove: routes.computeIfPresent(topic, (k, l) -> { l.remove(c); return l; });»`],
    a: R`Do the whole change **inside one remapping function**, which ConcurrentHashMap runs atomically for that key:
«void add(String topic, Consumer<String> c) { routes.compute(topic, (k, list) -> { if (list == null) list = new CopyOnWriteArrayList<>(); list.addIfAbsent(c); return list; }); }»
«void remove(String topic, Consumer<String> c) { routes.computeIfPresent(topic, (k, list) -> { list.remove(c); return list.isEmpty() ? null : list; }); }»
- While one thread is inside «compute» for topic «t», no other thread can change «t»'s entry, so "empty, then remove" and "find, then add" can't interleave.
- Returning «null» from «computeIfPresent» **removes the entry** in the same atomic step.
- Other topics live in other bins, so they can still change at the same time.
- Keep the functions short and never call back into «routes» inside them.
Why the others fail: two separate calls («putIfAbsent» then «get») leave the same gap; locking on the «topic» String doesn't give one shared lock; «addAll» allows duplicates, and a remapping that returns an empty list never removes the entry.` },
  { g: "M6", part: "Mock Q6 c)", marks: 2, orig: true, b: "mock26", topic: "chm", src: "MOCK26-6c",
    q: R`(c) Describe how to deliver an event using a stable snapshot of listeners. Don't run callbacks inside map remapping functions; one failing callback must not stop the others. Which concurrent subscription changes may the delivery see? Which answer fits?`,
    o: [R`Get the list, loop over it (a COW iterator is a snapshot), call each in try/catch. It sees changes done before the iterator; later adds or removes are missed`,
      R`Call every listener inside «routes.compute» so nothing changes during delivery; stop at the first exception. It always sees every change made during delivery`,
      R`Copy the whole map with «new HashMap<>(routes)» and call listeners in parallel; let exceptions stop the loop. It never sees any change made after startup`,
      R`Lock «routes» with «synchronized» and loop over «values()»; skip try/catch since lambdas can't throw. It sees changes only after the next event arrives`],
    a: R`«void publish(String topic, String event) { var list = routes.get(topic); if (list == null) return; for (Consumer<String> c : list) { try { c.accept(event); } catch (RuntimeException e) { log(e); } } }»
- **Snapshot:** a «CopyOnWriteArrayList» iterator walks the array that existed **when the iterator was created**. Concurrent «add»/«remove» copy to a new array, so the loop is stable and never throws «ConcurrentModificationException».
- **Outside remapping:** callbacks run after «get», not inside «compute», so a slow or re-entrant listener can't block or deadlock the map bin.
- **Isolation:** each call has its own «try/catch», so one failing listener doesn't stop the rest.
- **What it may see:** every change that **finished before** the iterator was taken. A listener removed after that point may still get this event; one added after it will miss this event. Delivery is **weakly consistent**, not a live view.` },

  /* ── Mock Q7: Reaching agreement between asynchronous tasks (15) ── */
  { g: "M7", part: "Mock Q7 a)", marks: 4, orig: true, b: "mock26", topic: "callable", src: "MOCK26-7a",
    q: R`Five replicas each return an immutable String or throw. A result is valid if non-null and not blank. A decision needs **matching valid results from two different replicas**; return the first value that gets two matches, in the order completed results are retrieved, else «Optional.empty()». The caller owns the executor; total budget 900 ms, starting before submission.

«Optional<String> decide(List<String> replicas, ExecutorService pool) throws InterruptedException { long end = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(900); var done = new ExecutorCompletionService<String>(pool); List<Future<String>> tasks = new ArrayList<>(); /* TODO */ }»

(a) Explain how reading futures in submission order can delay agreement, choose a suitable executor for blocking I/O, and say why one successful result is not enough. Which answer is right?`,
    o: [R`«get()» on a slow first replica blocks though two later ones already agree; use virtual threads for blocking I/O; one replica could be wrong, so two must agree`,
      R`Submission order is always fastest, since replicas finish in order; use a single-thread pool to keep order; one result is enough if it is not blank`,
      R`Reading in order only matters for CPU work; use a ForkJoinPool sized to the cores for I/O; one result is not enough because Futures can return twice`,
      R`It never delays, since «get()» returns at once with null if not done; use a fixed pool of 1 per replica; a single result can't be read until all finish`],
    a: R`**Submission order:** looping «for (f : tasks) f.get()» blocks on replica 1 first. If replica 1 is slow (or hung) while replicas 3 and 4 have already returned the same value, the decision waits for replica 1, maybe until the 900 ms run out. «ExecutorCompletionService» hands back futures **as they complete**, so agreement is found as soon as it exists.

**Executor:** the calls are **blocking I/O**, so threads spend most of their time waiting. Use **virtual threads** («Executors.newVirtualThreadPerTaskExecutor()»), or a cached pool: each replica gets its own cheap thread and no call waits behind another. A small CPU-sized pool would queue the calls.

**Why two:** a single replica can be stale, buggy or faulty. Requiring two **independent** replicas to return the same valid value is a simple quorum that shows the value is agreed, not one replica's opinion.` },
  { g: "M7", part: "Mock Q7 b)", marks: 8, orig: true, b: "mock26", topic: "callable", src: "MOCK26-7b",
    q: R`(b) Complete the TODO: count votes only from completed, distinct tasks (ignore invalid, failed or cancelled results); retrieve in completion order using the remaining time; stop early when no value can still get two matches; return «Optional.empty()» if time expires or submission is rejected; propagate interruption; cancel outstanding tasks on every exit (even if only some were submitted); don't shut down «pool».

Which loop body is correct?`,
    o: [R`«Future<String> f = done.poll(end - System.nanoTime(), NANOSECONDS); if (f == null) return Optional.empty(); left--; try { String v = f.get(); if (v != null && !v.isBlank() && votes.merge(v, 1, Integer::sum) == 2) return Optional.of(v); } catch (ExecutionException | CancellationException e) { }»`,
      R`«Future<String> f = done.take(); left--; try { String v = f.get(); if (v != null && !v.isBlank() && votes.merge(v, 1, Integer::sum) == 2) return Optional.of(v); } catch (ExecutionException | CancellationException e) { }»`,
      R`«for (Future<String> f : tasks) { try { String v = f.get(end - System.nanoTime(), NANOSECONDS); if (v != null && !v.isBlank() && votes.merge(v, 1, Integer::sum) == 2) return Optional.of(v); } catch (ExecutionException | TimeoutException e) { } }»`,
      R`«Future<String> f = done.poll(end - System.nanoTime(), NANOSECONDS); if (f == null) return Optional.empty(); left--; String v = f.get(); if (v != null && !v.isBlank() && votes.merge(v, 1, Integer::sum) == 2) return Optional.of(v);»`],
    a: R`«try { for (String name : replicas) tasks.add(done.submit(() -> query(name))); } catch (RejectedExecutionException e) { tasks.forEach(t -> t.cancel(true)); return Optional.empty(); }»
«Map<String,Integer> votes = new HashMap<>(); int left = tasks.size(); try { while (left > 0) { if (left == 1 && !votes.containsValue(1)) return Optional.empty(); long rem = end - System.nanoTime(); if (rem <= 0) return Optional.empty(); Future<String> f = done.poll(rem, TimeUnit.NANOSECONDS); if (f == null) return Optional.empty(); left--; try { String v = f.get(); if (v != null && !v.isBlank() && votes.merge(v, 1, Integer::sum) == 2) return Optional.of(v); } catch (ExecutionException | CancellationException e) { /* ignore */ } } return Optional.empty(); } finally { tasks.forEach(t -> t.cancel(true)); }»
- **Completion order + budget:** «poll(remaining)» returns the next **finished** future or «null» when time is up. Each future comes out once, so each replica votes at most once.
- **Valid only:** non-null, not blank; failed or cancelled tasks are skipped.
- **Stop early:** a value can still reach 2 only if at least 2 tasks are left, or 1 is left and some value already has 1 vote.
- **Interruption:** «poll» throws «InterruptedException», which propagates; «finally» still cancels.
- **Cleanup:** «cancel(true)» on every task in «finally» (and on rejection); finished ones ignore it. «pool» is never shut down.
Why the others fail: «take()» ignores the 900 ms budget; looping over «tasks» reads in submission order; calling «f.get()» without catching lets one failed replica's «ExecutionException» end the whole decision.` },
  { g: "M7", part: "Mock Q7 c)", marks: 3, orig: true, b: "mock26", topic: "callable", src: "MOCK26-7c",
    q: R`(c) Explain the limits of cancellation and one safeguard for an external service. Describe a test with a controlled order in which a replica submitted later produces the result needed for agreement while an earlier replica is still blocked. Which answer fits?`,
    o: [R`«cancel(true)» only interrupts; blocking I/O may ignore it. Safeguard: a client timeout. Test: replica 1 blocks on a latch, 2 and 4 return "A"; assert "A" fast`,
      R`«cancel(true)» kills the thread at once, so there is no limit. Safeguard: none needed. Test: all five replicas return "A" and the first one submitted wins`,
      R`Cancellation rolls back the remote call. Safeguard: retry each replica three times. Test: replica 1 returns "A" first and the others are never started`,
      R`Cancellation works only before submission. Safeguard: shut down the pool after each call. Test: each replica sleeps a random time and the result is checked`],
    a: R`**Limits:** «Future.cancel(true)» only **interrupts** the worker thread. Code that ignores interrupts, or is stuck in non-interruptible blocking I/O (many socket and JDBC calls), keeps running. The remote service still does the work, and the thread stays busy until the call returns.

**Safeguard:** give every external call its **own timeout** (connect and read timeouts on the HTTP or socket client) so it ends without relying on interruption. Other options: a bulkhead (a «Semaphore» limiting concurrent calls), or an idempotent request id so abandoned calls do no harm.

**Controlled test:** fake replicas. Replica 1 blocks on a «CountDownLatch» that is never released; replica 2 returns "A"; replica 3 throws; replica 4 waits until replica 2 has finished (a second latch) and returns "A".
- Assert «decide» returns «Optional.of("A")» **well before 900 ms** while replica 1 is still blocked.
- Assert replica 1's future is cancelled or interrupted afterwards.
- Assert the pool is **not** shut down.` },

  /* ── Mock Q8: Closing a bounded message channel (15) ── */
  { g: "M8", part: "Mock Q8 a)", marks: 4, orig: true, b: "mock26", topic: "locks", src: "MOCK26-8a",
    q: R`Many publishers and consumers share a channel of non-null strings in FIFO order, capacity 3. «send» waits while full and open and fails once closed. «receive» waits while empty and open; after closure it drains remaining messages, then returns «Optional.empty()». «close» is idempotent. All state is guarded by the given lock.

«final ReentrantLock lock = new ReentrantLock(); final Condition notEmpty = lock.newCondition(); final Condition notFull = lock.newCondition(); final Deque<String> buffer = new ArrayDeque<>(); boolean closed = false;»

(a) State the guarded predicates for «send» and «receive», the invariants, and which waiting threads «close()» must notify; explain why waking one arbitrary waiter on close may be wrong. Which answer is right?`,
    o: [R`send waits while full and open; receive while empty and open. 0 ≤ size ≤ 3, closed never reverts. close must signalAll both conditions, or waiters sleep for ever`,
      R`send waits while empty; receive waits while full. Size may pass 3 once closed. close only needs to wake one receiver, since others are woken by later sends`,
      R`send and receive both wait while «closed» is false. Size is unbounded. close wakes nobody, because waiting threads poll the flag again every few seconds`,
      R`send waits while full; receive waits while closed. FIFO need not hold after close. close must signal «notFull» only, because receivers never wait at all`],
    a: R`**Guards (wait while…):**
- «send»: «buffer.size() == 3 && !closed»
- «receive»: «buffer.isEmpty() && !closed»

**Invariants:** «0 ≤ buffer.size() ≤ 3»; FIFO order is kept; nothing is ever added once «closed» is true; «closed» never goes back to false; every access happens while holding «lock».

**close() must wake everyone:** «notFull.signalAll()» so blocked senders see «closed» and fail, and «notEmpty.signalAll()» so blocked receivers drain what is left and then return empty.

**Why not just one:** after close **no further state change** will ever happen (no more sends, so no more signals). A waiter that is not woken now, say the second blocked sender or the other receivers, sleeps **for ever**. With «signal()» the wrong kind of thread may also be chosen.` },
  { g: "M8", part: "Mock Q8 b)", marks: 8, orig: true, b: "mock26", topic: "locks", src: "MOCK26-8b",
    q: R`(b) Implement «boolean send(String message)», «Optional<String> receive()» and «void close()» with the given fields. Reject null messages; use interruptible locking in send and receive; use guarded condition loops and always release the lock; keep FIFO order and block insertion after close; let all blocked publishers and consumers resume on close without discarding queued messages.

Which «receive» is correct?`,
    o: [R`«lock.lockInterruptibly(); try { while (buffer.isEmpty() && !closed) notEmpty.await(); if (buffer.isEmpty()) return Optional.empty(); String m = buffer.removeFirst(); notFull.signal(); return Optional.of(m); } finally { lock.unlock(); }»`,
      R`«lock.lockInterruptibly(); try { while (buffer.isEmpty() && !closed) notEmpty.await(); if (closed) return Optional.empty(); String m = buffer.removeFirst(); notFull.signal(); return Optional.of(m); } finally { lock.unlock(); }»`,
      R`«lock.lock(); try { if (buffer.isEmpty() && !closed) notEmpty.await(); if (buffer.isEmpty()) return Optional.empty(); String m = buffer.removeLast(); notFull.signal(); return Optional.of(m); } finally { lock.unlock(); }»`,
      R`«lock.lockInterruptibly(); try { while (buffer.isEmpty()) notEmpty.await(); String m = buffer.removeFirst(); notFull.signal(); return Optional.of(m); } finally { lock.unlock(); }»`],
    a: R`«boolean send(String message) throws InterruptedException { Objects.requireNonNull(message); lock.lockInterruptibly(); try { while (buffer.size() == 3 && !closed) notFull.await(); if (closed) return false; buffer.addLast(message); notEmpty.signal(); return true; } finally { lock.unlock(); } }»
«Optional<String> receive() throws InterruptedException { lock.lockInterruptibly(); try { while (buffer.isEmpty() && !closed) notEmpty.await(); if (buffer.isEmpty()) return Optional.empty(); String m = buffer.removeFirst(); notFull.signal(); return Optional.of(m); } finally { lock.unlock(); } }»
«void close() { lock.lock(); try { if (closed) return; closed = true; notFull.signalAll(); notEmpty.signalAll(); } finally { lock.unlock(); } }»
- «while» loops re-check the guard after every wake-up (spurious wake-ups, other threads getting there first).
- «addLast» / «removeFirst» keep FIFO order.
- «send» checks «closed» **after** waiting, so nothing is inserted after close; it returns «false» (throwing «IllegalStateException» is also acceptable).
- «receive» returns empty only when the buffer is **empty and** closed, so queued messages are drained, not lost. (Returning as soon as «closed» is true would throw them away.)
- «close» is idempotent and wakes **all** waiters on both conditions.
- «lockInterruptibly()» lets a blocked caller be interrupted; «finally» always unlocks.` },
  { g: "M8", part: "Mock Q8 c)", marks: 3, orig: true, b: "mock26", topic: "locks", src: "MOCK26-8c",
    q: R`(c) Explain how to get the same behaviour with a single intrinsic monitor, why «notifyAll» may be needed instead of «notify», and describe an execution order involving «close» and «send» with a matching test assertion. Which answer fits?`,
    o: [R`Use synchronized methods, «while (…) wait()», and «notifyAll()». One wait set holds both kinds, so «notify» may wake the wrong one. Test: close frees a full send, which returns false`,
      R`Use synchronized methods and «if (…) wait()» with «notify()»; senders and receivers have separate wait sets. Test: after close, a send still adds its message`,
      R`Use «volatile» fields instead of a lock, and spin until the state changes; «notifyAll» is never needed. Test: the channel can hold four messages at once`,
      R`Use «Thread.sleep()» in a loop until there is space; «notify» is enough because only one thread ever waits. Test: close clears all queued messages at once`],
    a: R`**One monitor:** make the methods «synchronized», replace «await()» with «wait()» in the same «while» loops, and replace both «signal»/«signalAll» calls with «notifyAll()». The lock and both conditions become the object's single monitor and **single wait set**.

**Why notifyAll:** senders (waiting for space) and receivers (waiting for data) now sleep in the **same** wait set. «notify()» wakes one arbitrary thread, perhaps a sender when a receiver was needed. It re-checks its guard, goes back to sleep, and the signal is lost, which can leave everyone waiting. On «close» everyone must wake anyway. «notifyAll()» wakes all, and the «while» loops send the wrong ones back to sleep.

**Order and test:** fill the channel with 3 messages. Thread S calls «send("x")» and blocks (full). The main thread calls «close()». S wakes, sees «closed» and returns. Assert «send» returned **false** (or threw), that S finished within a timeout, and that the next 3 «receive()» calls return the original 3 messages **in order**, then «Optional.empty()».` }
];
/* Questions with no badge of their own: the paper's ones are "bb25", the new ones "style25". */
ICT.forEach((q) => { if (!q.b) q.b = q.orig ? "bb25" : "style25"; });
