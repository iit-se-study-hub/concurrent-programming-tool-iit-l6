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
  Q8: "Q8 · File processing with a thread pool"
};
/* Badges: one per question (q.b). To add a new kind, add an entry here and set b: "<key>" on its questions.
   cls picks the colour: ict-orig (gold), ict-new (blue outline), or add a new class in index.html. */
const ICT_BADGES = {
  bb25: { label: "2025 ICT BB", cls: "ict-orig", title: "Question from the 2025/26 In-Class Test paper" },
  style25: { label: "2025 ICT-style", cls: "ict-new", title: "New question in the style of this part of the 2025 paper" }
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
    a: R`An exception thrown in «call()» is caught by the executor and stored in the Future. «get()» then throws «ExecutionException» wrapping it; «e.getCause()» gives the «IOException("bad header")». Other tasks are not affected, and the pool thread goes on to the next task. So catch «ExecutionException» per Future if you want the other 99 results: «try { System.out.println(f.get()); } catch (ExecutionException e) { System.out.println("Failed: " + e.getCause().getMessage()); }».` }
];
/* Questions with no badge of their own: the paper's ones are "bb25", the new ones "style25". */
ICT.forEach((q) => { if (!q.b) q.b = q.orig ? "bb25" : "style25"; });
