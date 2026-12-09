/* CP Rehearsal Game tab: the levels. English only; Sinhala for these strings comes through i18n-work (see extract.js).
   Every puzzle has ref { lesson, pt } (the lesson point it tests) and src (the slide page). Wrong chips and distractor
   lines carry their own why/ref/src, taken from a trap or check point of the lessons.
   java: a compile wrapper for tools/check-game-java.js. "@@" is replaced by the solved code. A distractor (dis) names
   the solution line it stands in for (for); one that still compiles says compiles: true, and its why says what goes wrong.
   Fill-the-gaps: wrong[token].gap = the gap that token is tested in; compiles: true means it compiles but is wrong.
   Types: parsons, order, fill (sim: sem | signal | dead), interleave, state, pool, pick, bug.
   act (3D view only): which script the room acts out. ok = the right answer; wrong[token] / dis[i] = that mistake.
   Names: sync, lost, atomic, stranger (game.js turns them into steps on CP_MODELS). */
const GAME = {
weeks: [{ wk: "W1" }, { wk: "W2" }, { wk: "W3" }, { wk: "W4" }, { wk: "W6" }, { wk: "W8" }, { wk: "W9" }, { wk: "W10" }],
levels: [
/* ───────── Week 1 ───────── */
{ id: "w1-why", wk: "W1", lesson: "why", title: "One core or many?", learn: [1, 2, 3],
  games: [
    { type: "pick", prompt: "Concurrency, or concurrency **and** parallelism? Drag each machine to its answer.", ref: { lesson: "why", pt: 7 }, src: "T1-01",
      bins: ["Concurrency only", "Concurrency and parallelism"],
      cards: [
        { t: "A single-core CPU switches between three runnable threads.", a: 0, ref: { lesson: "why", pt: 7 }, src: "T1-01", why: "One core runs one instruction stream at a time, so the threads take turns." },
        { t: "A four-core computer runs eight threads; some wait while others execute.", a: 1, ref: { lesson: "why", pt: 8 }, src: "T1-01", why: "Up to four run at the same instant, and all eight also take turns." },
        { t: "An old single-core machine runs a music player and a word processor.", a: 0, ref: { lesson: "why", pt: 3 }, src: "P2-02", why: "Concurrency does not need more than one processor." }
      ] },
    { type: "pick", prompt: "Inside one process: what do threads share, and what does each thread get for itself?", ref: { lesson: "why", pt: 4 }, src: "I1-07",
      bins: ["Shared by all threads of the process", "Each thread's own"],
      cards: [
        { t: "The heap (objects made with «new»)", a: 0 },
        { t: "The program's code", a: 0 },
        { t: "Open files", a: 0 },
        { t: "The stack (local variables)", a: 1 },
        { t: "The program counter", a: 1 }
      ] }
  ] },
{ id: "w1-create", wk: "W1", lesson: "create", title: "start(), not run()", learn: [4, 1, 5],
  games: [
    { type: "parsons", prompt: "Build a program that runs the job on a **new** thread named Worker, then waits for it. One line doesn't belong.", ref: { lesson: "create", pt: 1 }, src: "P2-03",
      lines: [["Thread t = new Thread(() -> {", 0], ["System.out.println(Thread.currentThread().getName());", 1], ["}, \"Worker\");", 0], ["t.start();", 0], ["t.join();", 0]],
      dis: [{ c: "t.run();", for: 3, compiles: true, why: "«t.run()» is an ordinary method call: it runs on main, and no new thread is made.", ref: { lesson: "create", pt: 4 }, src: "I1-06" }],
      java: "public class G { public static void main(String[] args) throws Exception {\n@@\n} }" },
    { type: "fill", prompt: "Complete the «extends Thread» way, then launch it.", ref: { lesson: "create", pt: 1 }, src: "P2-03",
      code: "class MyThread ⟦0⟧ Thread {\n    public void ⟦1⟧() {\n        System.out.println(\"working\");\n    }\n}\n// in main:\nnew MyThread().⟦2⟧();",
      ans: ["extends", "run", "start"], extra: ["implements"],
      wrong: {
        implements: { gap: 0, why: "«Thread» is a class, so you extend it. You implement «Runnable».", ref: { lesson: "create", pt: 1 }, src: "P2-03" },
        run: { gap: 2, compiles: true, why: "Calling «run()» yourself runs the job on main. Only «start()» makes a new thread.", ref: { lesson: "create", pt: 4 }, src: "I1-06" }
      },
      java: "public class G { public static void main(String[] args) {\n@@\n} }" }
  ] },
{ id: "w1-manage", wk: "W1", lesson: "manage", title: "Daemons, stop flags and interrupts", learn: [8, 6, 3],
  games: [
    { type: "parsons", prompt: "Start a background cleanup helper that the JVM won't wait for.", ref: { lesson: "manage", pt: 8 }, src: "P2-07",
      lines: [["Thread helper = new Thread(() -> {", 0], ["System.out.println(\"cleanup\");", 1], ["});", 0], ["helper.setDaemon(true);", 0], ["helper.start();", 0]],
      java: "public class G { public static void main(String[] args) {\n@@\n} }" },
    { type: "fill", prompt: "A worker that can be stopped cooperatively from another thread.", ref: { lesson: "manage", pt: 6 }, src: "L3-49",
      code: "private ⟦0⟧ boolean running = true;\n\npublic void run() {\n    while (⟦1⟧) {\n        doWork();\n    }\n}\n\npublic void shutdown() {\n    ⟦2⟧;\n}",
      ans: ["volatile", "running", "running = false"], extra: ["synchronized", "Thread.currentThread().stop()"],
      wrong: {
        synchronized: { gap: 0, why: "«synchronized» goes on methods and blocks, not on a field. For a stop flag «volatile» is enough.", ref: { lesson: "visibility", pt: 4 }, src: "P2-19" },
        "Thread.currentThread().stop()": { gap: 2, compiles: true, why: "Never use «Thread.stop()»: it kills a thread mid-work. Stop cooperatively with a flag.", ref: { lesson: "manage", pt: 5 }, src: "I1-09" }
      },
      java: "public class G implements Runnable {\n@@\nvoid doWork() {}\npublic static void main(String[] args) {}\n}" },
    { type: "bug", prompt: "This worker swallows the interrupt. Tap the line where the request to stop is lost.", ref: { lesson: "manage", pt: 3 }, src: "L3-48",
      lines: ["try {", "    Thread.sleep(3000);", "} catch (InterruptedException e) {", "    e.printStackTrace();", "}"], at: 3,
      fixes: ["Call «Thread.currentThread().interrupt()» (or stop the thread) in the catch block", "Catch «Exception» instead of «InterruptedException»", "Move «Thread.sleep(3000)» outside the try block"] }
  ] },
{ id: "w1-priority", wk: "W1", lesson: "priority", title: "Priority is only a hint", learn: [0, 2],
  games: [
    { type: "pick", prompt: "True or false?", ref: { lesson: "priority", pt: 2 }, src: "P2-05",
      bins: ["True", "False"],
      cards: [
        { t: "Priorities run from 1 to 10, and the default is 5.", a: 0, ref: { lesson: "priority", pt: 0 }, src: "P2-04" },
        { t: "A priority-10 thread always finishes before a priority-1 thread.", a: 1, ref: { lesson: "priority", pt: 5 }, src: "L3-03" },
        { t: "«Thread.MAX_PRIORITY» is 10.", a: 0, ref: { lesson: "priority", pt: 0 }, src: "P2-04" },
        { t: "Setting priorities is a safe way to make a program correct.", a: 1, ref: { lesson: "priority", pt: 2 }, src: "P2-05" },
        { t: "A new thread starts with its creator's priority.", a: 0, ref: { lesson: "priority", pt: 0 }, src: "P2-04" },
        { t: "Java promises a higher-priority thread a fixed share of CPU time.", a: 1, ref: { lesson: "priority", pt: 1 }, src: "P2-05" }
      ] }
  ] },

/* ───────── Week 2 ───────── */
{ id: "w2-race", wk: "W2", lesson: "race", title: "Lose an update", learn: [1, 2],
  games: [
    { type: "interleave", prompt: "Threads A and B each run «count++» once, starting from «count = 0». Schedule their steps so that **count ends at 1**.", ref: { lesson: "race", pt: 1 }, src: "P2-13", n: 1, goal: 1 },
    { type: "fill", prompt: "Make the update one indivisible step.", ref: { lesson: "race", pt: 6 }, src: "P2-15",
      code: "private final Object lock = new Object();\nprivate int count = 0;\n\npublic void add(int value) {\n    ⟦0⟧ (⟦1⟧) {\n        count += value;\n    }\n}",
      ans: ["synchronized", "lock"], extra: ["volatile", "\"lock\""],
      act: { ok: "sync", wrong: { volatile: "lost", "\"lock\"": "stranger" } },
      wrong: {
        volatile: { gap: 0, why: "«volatile» only makes reads and writes visible; it doesn't lock anything.", ref: { lesson: "visibility", pt: 4 }, src: "P2-19" },
        "\"lock\"": { gap: 1, compiles: true, why: "Don't lock on a String literal: every «\"lock\"» in the program is the same shared object.", ref: { lesson: "lockchoice", pt: 0 }, src: "P2-20" }
      },
      java: "public class G {\n@@\npublic static void main(String[] args) {}\n}" },
    { type: "pick", prompt: "Which object does each form of «synchronized» lock?", ref: { lesson: "race", pt: 10 }, src: "Q2-01",
      bins: ["«this»", "«ClassName.class»", "the object in the brackets"],
      cards: [
        { t: "A synchronized instance method", a: 0 },
        { t: "A static synchronized method", a: 1 },
        { t: "«synchronized (x) { … }» inside an instance method", a: 2 },
        { t: "«synchronized (Counter.class) { … }»", a: 1 }
      ] }
  ] },
{ id: "w2-visibility", wk: "W2", lesson: "visibility", title: "Visible is not atomic", learn: [2, 4, 8],
  games: [
    { type: "parsons", prompt: "A counter many threads can increment safely, with no lock. Two lines don't belong.", ref: { lesson: "visibility", pt: 5 }, src: "P2-41",
      act: { ok: "atomic", dis: ["lost", "lost"] },
      lines: [["private final AtomicInteger count = new AtomicInteger();", 0], ["public void inc() {", 0], ["count.incrementAndGet();", 1], ["}", 0]],
      dis: [
        { c: "private volatile int count;", for: 0, why: "«volatile» makes each read and write visible, but «count++» is still read, add, write: updates can be lost.", ref: { lesson: "visibility", pt: 8 }, src: "P2-19" },
        { c: "count++;", for: 2, ind: 1, why: "«count++» is three steps (read, add, write), so two threads can lose an update.", ref: { lesson: "race", pt: 1 }, src: "P2-13" }
      ],
      java: "import java.util.concurrent.atomic.AtomicInteger;\npublic class G {\n@@\npublic static void main(String[] args) {}\n}" },
    { type: "pick", prompt: "Which tool for which job?", ref: { lesson: "visibility", pt: 5 }, src: "P2-41", code: true,
      bins: ["volatile", "AtomicInteger", "synchronized", "ReentrantReadWriteLock"],
      cards: [
        { t: "An on/off stop flag that one thread sets and others read", a: 0 },
        { t: "A counter several threads add to, **without a lock**", a: 1 },
        { t: "Several fields that must change together", a: 2 },
        { t: "Data read far more often than it is written", a: 3 }
      ] }
  ] },
{ id: "w2-locks", wk: "W2", lesson: "lockchoice", title: "Pick a good lock", learn: [0, 2, 5],
  games: [
    { type: "pick", prompt: "Safe or dangerous to lock on?", ref: { lesson: "lockchoice", pt: 2 }, src: "P2-21",
      bins: ["Safe lock object", "Dangerous lock object"],
      cards: [
        { t: "«private final Object lock = new Object();»", a: 0, ref: { lesson: "lockchoice", pt: 2 }, src: "P2-21" },
        { t: "A String literal such as «\"Alice\"»", a: 1, ref: { lesson: "lockchoice", pt: 0 }, src: "P2-20" },
        { t: "A boxed number such as an «Integer»", a: 1, ref: { lesson: "lockchoice", pt: 0 }, src: "P2-20" },
        { t: "A «public» field that outside code can see", a: 1, ref: { lesson: "lockchoice", pt: 1 }, src: "P2-21" },
        { t: "«ClassName.class» for static data", a: 0, ref: { lesson: "lockchoice", pt: 2 }, src: "P2-21" }
      ] },
    { type: "pick", prompt: "«synchronized» can't do these. What do you use instead?", ref: { lesson: "lockchoice", pt: 5 }, src: "P2-38", code: true,
      bins: ["ReentrantReadWriteLock", "new ReentrantLock(true)", "lock.tryLock(5, TimeUnit.SECONDS)", "new Semaphore(3)"],
      cards: [
        { t: "Readers block other readers, though reading together is safe", a: 0 },
        { t: "Waiting threads must be served in arrival order", a: 1 },
        { t: "Give up if the lock doesn't come within 5 seconds", a: 2 },
        { t: "Let up to 3 threads in, never more", a: 3 }
      ] }
  ] },

/* ───────── Week 3 ───────── */
{ id: "w3-states", wk: "W3", lesson: "states", title: "Route the thread", learn: [4, 5, 6],
  games: [
    { type: "state", prompt: "Drag the thread to the state each event sends it to.", ref: { lesson: "states", pt: 4 }, src: "L3-27",
      rounds: [
        { from: "NEW", ev: "start()", ref: { lesson: "states", pt: 0 }, src: "P2-07" },
        { from: "RUNNABLE", ev: "Thread.sleep(1000)", ref: { lesson: "states", pt: 2 }, src: "L3-27" },
        { from: "RUNNABLE", ev: "lock.wait()", ref: { lesson: "states", pt: 2 }, src: "L3-27" },
        { from: "RUNNABLE", ev: "synchronized (lock) – another thread holds it", ref: { lesson: "states", pt: 1 }, src: "P2-09" },
        { from: "WAITING", ev: "lock.notify()", ref: { lesson: "states", pt: 6 }, src: "Q3-12" },
        { from: "RUNNABLE", ev: "lock.wait(500)", ref: { lesson: "states", pt: 2 }, src: "L3-27" },
        { from: "RUNNABLE", ev: "run() returns", ref: { lesson: "states", pt: 3 }, src: "P2-10" },
        { from: "TERMINATED", ev: "start()", ref: { lesson: "create", pt: 5 }, src: "P2-44" }
      ] }
  ] },
{ id: "w3-waitnotify", wk: "W3", lesson: "waitnotify", title: "The single-slot mailbox", learn: [1, 3, 6],
  games: [
    { type: "parsons", prompt: "Build the mailbox's «put»: wait while it is full, fill it, wake the waiters. Two lines don't belong.", ref: { lesson: "waitnotify", pt: 6 }, src: "L3-11",
      lines: [["public synchronized void put(int value) throws InterruptedException {", 0], ["while (available) {", 1], ["wait();", 2], ["}", 1], ["slot = value;", 1], ["available = true;", 1], ["notifyAll();", 1], ["}", 0]],
      free: [[4, 5]],
      dis: [
        { c: "if (available) {", for: 1, ind: 1, compiles: true, why: "Always «while», never «if»: the thread can wake with no notify, or find the slot full again.", ref: { lesson: "waitnotify", pt: 3 }, src: "L3-11" },
        { c: "Thread.sleep(100);", for: 2, ind: 2, compiles: true, why: "«sleep()» keeps the lock, so the consumer can never get in to empty the mailbox. «wait()» releases it.", ref: { lesson: "states", pt: 5 }, src: "P2-43" }
      ],
      java: "public class G {\nprivate int slot;\nprivate boolean available;\n@@\npublic static void main(String[] args) {}\n}" },
    { type: "fill", prompt: "Now the mirror: «get».", ref: { lesson: "waitnotify", pt: 6 }, src: "L3-11",
      code: "public synchronized int get() throws InterruptedException {\n    while (⟦0⟧) {\n        wait();\n    }\n    available = false;\n    ⟦1⟧();\n    return slot;\n}",
      ans: ["!available", "notifyAll"], extra: ["available", "notify"],
      wrong: {
        available: { gap: 0, compiles: true, why: "That waits while the mailbox is full. The consumer waits while it is **empty**.", ref: { lesson: "waitnotify", pt: 6 }, src: "L3-11" },
        notify: { gap: 1, compiles: true, why: "«notify()» wakes one arbitrary waiter, maybe another consumer. Prefer «notifyAll()» unless every waiter is interchangeable.", ref: { lesson: "waitnotify", pt: 2 }, src: "P2-23" }
      },
      java: "public class G {\nprivate int slot;\nprivate boolean available;\n@@\npublic static void main(String[] args) {}\n}" }
  ] },
{ id: "w3-locks", wk: "W3", lesson: "locks", title: "Lock, Condition, finally", learn: [1, 2, 3],
  games: [
    { type: "parsons", prompt: "The mailbox's «put» with a ReentrantLock and two Conditions. Two lines don't belong.", ref: { lesson: "locks", pt: 3 }, src: "L3-17",
      lines: [["public void put(int value) throws InterruptedException {", 0], ["lock.lock();", 1], ["try {", 1], ["while (full) {", 2], ["notFull.await();", 3], ["}", 2], ["slot = value;", 2], ["full = true;", 2], ["notEmpty.signalAll();", 2], ["} finally {", 1], ["lock.unlock();", 2], ["}", 1], ["}", 0]],
      free: [[6, 7]],
      dis: [
        { c: "if (full) {", for: 3, ind: 2, compiles: true, why: "The «while»-loop rule around waiting still applies: re-check after every wake-up.", ref: { lesson: "locks", pt: 3 }, src: "L3-17" },
        { c: "notFull.wait();", for: 4, ind: 3, compiles: true, why: "«wait()» needs the object's own monitor lock, so this throws «IllegalMonitorStateException». On a Condition you call «await()».", ref: { lesson: "waitnotify", pt: 4 }, src: "P2-27" }
      ],
      java: "import java.util.concurrent.locks.*;\npublic class G {\nprivate final ReentrantLock lock = new ReentrantLock();\nprivate final Condition notFull = lock.newCondition();\nprivate final Condition notEmpty = lock.newCondition();\nprivate int slot;\nprivate boolean full;\n@@\npublic static void main(String[] args) {}\n}" },
    { type: "pick", prompt: "On a full or empty ArrayBlockingQueue, what does each call do?", ref: { lesson: "locks", pt: 5 }, src: "L3-16",
      bins: ["Blocks until it can", "Returns false / null at once", "Waits up to a time limit"],
      cards: [
        { t: "«put(x)» on a full queue", a: 0 },
        { t: "«take()» on an empty queue", a: 0 },
        { t: "«offer(x)» on a full queue", a: 1 },
        { t: "«poll()» on an empty queue", a: 1 },
        { t: "«offer(x, 5, SECONDS)» on a full queue", a: 2 },
        { t: "«poll(5, SECONDS)» on an empty queue", a: 2 }
      ] }
  ] },
{ id: "w3-buffers", wk: "W3", lesson: "multislot", title: "The circular buffer", learn: [0, 1, 5],
  games: [
    { type: "fill", prompt: "Put an item into a circular buffer of N slots.", ref: { lesson: "multislot", pt: 1 }, src: "P2-31",
      code: "buffer[putIndex] = v;\nputIndex = (putIndex + 1) ⟦0⟧ buffer.length;\ncount⟦1⟧;",
      ans: ["%", "++"], extra: ["/", "--"],
      wrong: {
        "/": { gap: 0, compiles: true, why: "«%» makes the index wrap from the last slot back to 0; «/» doesn't.", ref: { lesson: "multislot", pt: 1 }, src: "P2-31" },
        "--": { gap: 1, compiles: true, why: "Putting adds an item: «count++». Taking is the mirror, with «count--».", ref: { lesson: "multislot", pt: 1 }, src: "P2-31" }
      },
      java: "public class G {\nint[] buffer = new int[3];\nint putIndex, count;\nvoid put(int v) {\n@@\n}\npublic static void main(String[] args) {}\n}" },
    { type: "pick", prompt: "Capacity 3. Who has to wait?", ref: { lesson: "multislot", pt: 5 }, src: "L3-19",
      bins: ["The producer waits", "The consumer waits", "Nobody waits"],
      cards: [
        { t: "«count == capacity»", a: 0 },
        { t: "«count == 0»", a: 1 },
        { t: "«[1][2][3]»", a: 0, ref: { lesson: "multislot", pt: 0 }, src: "L3-19" },
        { t: "«[ ][ ][ ]»", a: 1, ref: { lesson: "multislot", pt: 0 }, src: "L3-19" },
        { t: "«[1][2][ ]»", a: 2, ref: { lesson: "multislot", pt: 0 }, src: "L3-19" }
      ] }
  ] },

/* ───────── Weeks 4–5 ───────── */
{ id: "w4-rw", wk: "W4", lesson: "rw", title: "Many readers or one writer", learn: [2, 3, 4],
  games: [
    { type: "fill", prompt: "A bank account with a ReadWriteLock: «getBalance()» reads, «deposit()» writes.", ref: { lesson: "rw", pt: 2 }, src: "L3-31",
      code: "public int getBalance() {\n    rw.⟦0⟧().lock();\n    try {\n        return balance;\n    } finally {\n        rw.⟦1⟧().unlock();\n    }\n}\n\npublic void deposit(int amount) {\n    rw.⟦2⟧().lock();\n    try {\n        balance += amount;\n    } finally {\n        rw.⟦3⟧().unlock();\n    }\n}",
      ans: ["readLock", "readLock", "writeLock", "writeLock"], extra: ["lock"],
      wrong: {
        lock: { gap: 0, why: "A ReadWriteLock holds two linked locks: take «readLock()» or «writeLock()».", ref: { lesson: "rw", pt: 2 }, src: "L3-31" },
        readLock: { gap: 2, compiles: true, why: "Changing the balance needs the exclusive write lock. The read lock is shared, so readers and other depositors could get in.", ref: { lesson: "rw", pt: 3 }, src: "Q2-04" }
      },
      java: "import java.util.concurrent.locks.*;\npublic class G {\nprivate final ReadWriteLock rw = new ReentrantReadWriteLock(true);\nprivate int balance;\n@@\npublic static void main(String[] args) {}\n}" },
    { type: "pick", prompt: "Allowed at the same time, or must one wait?", ref: { lesson: "rw", pt: 3 }, src: "Q2-04",
      bins: ["Allowed together", "One must wait"],
      cards: [
        { t: "Two readers", a: 0 },
        { t: "A reader while a writer holds the write lock", a: 1, ref: { lesson: "rw", pt: 8 }, src: "A4-03" },
        { t: "Two writers", a: 1 },
        { t: "A writer while readers hold the read lock", a: 1 },
        { t: "A thread holding the read lock asks for the write lock", a: 1, ref: { lesson: "rw", pt: 4 }, src: "Q3-05", why: "It waits forever: a read lock can't be upgraded." }
      ] }
  ] },
{ id: "w4-semaphore", wk: "W4", lesson: "semaphore", title: "The car park", learn: [0, 3, 4],
  games: [
    { type: "fill", prompt: "A car park with 5 spaces. Then run it with 7 cars.", ref: { lesson: "semaphore", pt: 7 }, src: "A5-03",
      code: "Semaphore spaces = new Semaphore(⟦0⟧);\n\nvoid park() throws InterruptedException {\n    spaces.⟦1⟧();\n    try {\n        Thread.sleep(2000);   // parked\n    } finally {\n        spaces.⟦2⟧();\n    }\n}",
      ans: ["5", "acquire", "release"], extra: ["tryAcquire"],
      wrong: { tryAcquire: { gap: 1, compiles: true, why: "«tryAcquire()» never waits: it returns false when no space is free, and this code would park anyway.", ref: { lesson: "semaphore", pt: 3 }, src: "S4-03" } },
      sim: { kind: "sem", cars: 7 },
      java: "import java.util.concurrent.Semaphore;\npublic class G {\n@@\npublic static void main(String[] args) {}\n}" },
    { type: "parsons", prompt: "Use a shared resource with a semaphore, the safe way. One line doesn't belong.", ref: { lesson: "semaphore", pt: 4 }, src: "V4-11",
      lines: [["sem.acquire();", 0], ["try {", 0], ["useResource();", 1], ["} finally {", 0], ["sem.release();", 1], ["}", 0]],
      dis: [{ c: "sem.acquire(3);", for: 0, compiles: true, why: "«acquire(3)» paired with «release()» leaks two permits every time.", ref: { lesson: "semaphore", pt: 5 }, src: "V4-32" }],
      java: "import java.util.concurrent.Semaphore;\npublic class G {\nstatic Semaphore sem = new Semaphore(3);\nstatic void useResource() {}\nstatic void work() throws InterruptedException {\n@@\n}\npublic static void main(String[] args) {}\n}" },
    { type: "bug", prompt: "If a car is interrupted while waiting for a space, the car park ends up with an extra space. Tap the line in the wrong place.", ref: { lesson: "semaphore", pt: 4 }, src: "V4-31",
      code: 5, chunks: [1], at: [2, 9], note: [5, 2],
      fixes: ["Call «slot.acquire()» before the «try», so «finally» only gives back a permit that was taken", "Call «slot.release()» before «Thread.sleep(2000)»", "Catch «Exception» instead of «InterruptedException»"] }
  ] },
{ id: "w4-semuse", wk: "W4", lesson: "semuse", title: "Signals and mutexes", learn: [1, 3],
  games: [
    { type: "fill", prompt: "\"Tell me when the data is ready\" with a semaphore. Then run it with the signal sent first.", ref: { lesson: "semuse", pt: 1 }, src: "V4-14",
      code: "Semaphore dataReady = new Semaphore(⟦0⟧);\n// signaller, when the data is ready:\ndataReady.⟦1⟧();\n// waiter:\ndataReady.⟦2⟧();",
      ans: ["0", "release", "acquire"], extra: ["1"],
      wrong: { "1": { gap: 0, compiles: true, why: "A signal starts at **0** permits, so the waiter blocks until «release()» is called.", ref: { lesson: "semuse", pt: 1 }, src: "V4-14" } },
      sim: { kind: "signal" },
      java: "import java.util.concurrent.Semaphore;\npublic class G { public static void main(String[] args) throws InterruptedException {\n@@\n} }" },
    { type: "pick", prompt: "Binary semaphore or mutex?", ref: { lesson: "semuse", pt: 3 }, src: "X4-02",
      bins: ["Binary semaphore «new Semaphore(1)»", "Mutex («synchronized» / ReentrantLock)"],
      cards: [
        { t: "Any thread may release it", a: 0 },
        { t: "Only the owner may unlock it", a: 1 },
        { t: "The same thread can lock it again without blocking", a: 1 },
        { t: "Acquiring twice with one permit blocks yourself", a: 0 },
        { t: "Can signal from one thread to another", a: 0, ref: { lesson: "semuse", pt: 8 }, src: "X4-03" }
      ] }
  ] },
{ id: "w4-sempc", wk: "W4", lesson: "sempc", title: "Three semaphores", learn: [0, 1, 2],
  games: [
    { type: "fill", prompt: "Buffer capacity 10. Give each semaphore its starting value.", ref: { lesson: "sempc", pt: 7 }, src: "X4-04",
      code: "Semaphore empty = new Semaphore(⟦0⟧);\nSemaphore full  = new Semaphore(⟦1⟧);\nSemaphore mutex = new Semaphore(⟦2⟧);",
      ans: ["10", "0", "1"],
      java: "import java.util.concurrent.Semaphore;\npublic class G { public static void main(String[] args) {\n@@\n} }" },
    { type: "parsons", prompt: "The producer: wait for a slot, lock, add, unlock, announce. One line doesn't belong.", ref: { lesson: "sempc", pt: 1 }, src: "V4-19",
      lines: [["empty.acquire();", 0], ["mutex.acquire();", 0], ["buffer.add(item);", 0], ["mutex.release();", 0], ["full.release();", 0]],
      dis: [{ c: "full.acquire();", for: 0, compiles: true, why: "The producer waits on «empty» (a free slot). «full.acquire()» is the consumer's first step.", ref: { lesson: "sempc", pt: 1 }, src: "V4-19" }],
      java: "import java.util.*;\nimport java.util.concurrent.Semaphore;\npublic class G {\nSemaphore empty = new Semaphore(10), full = new Semaphore(0), mutex = new Semaphore(1);\nList<String> buffer = new ArrayList<>();\nvoid produce(String item) throws InterruptedException {\n@@\n}\npublic static void main(String[] args) {}\n}" },
    { type: "bug", prompt: "MultiSlotSharedBuffer's consumer can crash on an empty list. Tap the buggy line.", ref: { lesson: "sempc", pt: 6 }, src: "V4-12",
      code: 6, chunks: [2, 3], at: 2, note: [6, 2],
      fixes: ["Use «occupiedSlots.acquire()», or check the boolean «tryAcquire» returns", "Take «mutex» before «occupiedSlots»", "Wait longer: «tryAcquire(2, TimeUnit.SECONDS)»"] }
  ] },
{ id: "w4-deadlock", wk: "W4", lesson: "liveness", title: "Dinner without deadlock", learn: [0, 2, 4],
  games: [
    { type: "fill", prompt: "Each philosopher picks up the lower-numbered fork first. Then run the table.", ref: { lesson: "liveness", pt: 4 }, src: "V4-30",
      code: "int first  = Math.⟦0⟧(left, right);\nint second = Math.⟦1⟧(left, right);\nsynchronized (forks[first]) {\n    synchronized (forks[second]) {\n        eat();\n    }\n}",
      ans: ["min", "max"], sim: { kind: "dead" },
      java: "public class G {\nObject[] forks = new Object[5];\nvoid eat() {}\nvoid dine(int left, int right) {\n@@\n}\npublic static void main(String[] args) {}\n}" },
    { type: "parsons", prompt: "Transfer money between two accounts without a deadlock: lock the lower account number first. One line doesn't belong.", ref: { lesson: "liveness", pt: 5 }, src: "L3-37",
      lines: [["Account first = a.id < b.id ? a : b;", 0], ["Account second = a.id < b.id ? b : a;", 0], ["synchronized (first) {", 0], ["synchronized (second) {", 1], ["a.balance -= amount;", 2], ["b.balance += amount;", 2], ["}", 1], ["}", 0]],
      free: [[0, 1], [4, 5]],
      dis: [{ c: "synchronized (a) {", for: 2, compiles: true, why: "Locking «a» first means two opposite transfers can each hold one account and wait for the other: a circle.", ref: { lesson: "liveness", pt: 5 }, src: "L3-37" }],
      java: "public class G {\nstatic class Account { int id; int balance; }\nstatic void transfer(Account a, Account b, int amount) {\n@@\n}\npublic static void main(String[] args) {}\n}" }
  ] },

/* ───────── Weeks 6–7 ───────── */
{ id: "w6-pools", wk: "W6", lesson: "pools", title: "Ready-made pools", learn: [1, 3, 7],
  games: [
    { type: "pick", prompt: "Which ready-made pool fits?", ref: { lesson: "pools", pt: 3 }, src: "N5-11", code: true,
      bins: ["Executors.newFixedThreadPool(n)", "Executors.newCachedThreadPool()", "Executors.newSingleThreadExecutor()", "Executors.newScheduledThreadPool(n)"],
      cards: [
        { t: "Bank transactions for one account must run strictly in arrival order", a: 2, ref: { lesson: "pools", pt: 9 }, src: "N5-13" },
        { t: "Steady load: n threads, tasks wait in an unbounded queue", a: 0, ref: { lesson: "pools", pt: 3 }, src: "N5-11" },
        { t: "Many short, bursty tasks; idle threads die after 60 s", a: 1, ref: { lesson: "pools", pt: 4 }, src: "N5-12" },
        { t: "Run a task again and again at a fixed rate", a: 3, ref: { lesson: "pools", pt: 6 }, src: "N5-14" }
      ] },
    { type: "bug", prompt: "TravelMain2 prints its answer but the program never exits. Tap the line where something is missing.", ref: { lesson: "pools", pt: 7 }, src: "H8-19",
      code: 11, chunks: [2, 3], at: 4, note: [11, 3],
      fixes: ["Add «service.shutdown()» after printing", "Call «get()» on the result", "Use «invokeAll» instead of «invokeAny»"] }
  ] },
{ id: "w6-tpe", wk: "W6", lesson: "tpe", title: "Core, queue, max, reject", learn: [1, 4, 8],
  games: [
    { type: "pool", prompt: "Predict where each task goes.", ref: { lesson: "tpe", pt: 1 }, src: "N5-17",
      rounds: [
        { core: 2, max: 3, q: 3, pol: "Abort", n: 7, src: "R8-02", ref: { lesson: "tpe", pt: 8 } },
        { core: 2, max: 4, q: 5, pol: "DiscardOldest", n: 10, src: "R8-01", ref: { lesson: "tpe", pt: 7 } }
      ] },
    { type: "pick", prompt: "The queue is full and max threads are busy. What does each policy do?", ref: { lesson: "tpe", pt: 4 }, src: "E7-07", code: true,
      bins: ["AbortPolicy", "CallerRunsPolicy", "DiscardPolicy", "DiscardOldestPolicy"],
      cards: [
        { t: "Throws «RejectedExecutionException»", a: 0 },
        { t: "The submitting thread runs the task itself, which slows submission", a: 1 },
        { t: "Silently drops the new task", a: 2 },
        { t: "Drops the oldest queued task and retries", a: 3 }
      ] }
  ] },
{ id: "w6-future", wk: "W6", lesson: "callable", title: "Futures: submit first, get later", learn: [1, 3, 2],
  games: [
    { type: "order", prompt: "Put main's steps in the order that lets both tasks run while main does other work. One step doesn't belong.", ref: { lesson: "callable", pt: 3 }, src: "N5-21",
      lines: [["Future<Integer> fa = pool.submit(taskA);", 0], ["Future<Integer> fb = pool.submit(taskB);", 0], ["doOtherWork();", 0], ["int a = fa.get();", 0], ["int b = fb.get();", 0]],
      free: [[0, 1], [3, 4]],
      dis: [{ c: "int a = pool.submit(taskA).get();", for: 3, compiles: true, why: "Calling «get()» right after «submit()» makes main just wait, which throws away the benefit.", ref: { lesson: "callable", pt: 3 }, src: "N5-21" }],
      java: "import java.util.concurrent.*;\npublic class G {\nstatic void doOtherWork() {}\nstatic void run(ExecutorService pool, Callable<Integer> taskA, Callable<Integer> taskB) throws Exception {\n@@\n}\npublic static void main(String[] args) {}\n}" },
    { type: "bug", prompt: "Which line makes main wait for the task?", ref: { lesson: "callable", pt: 1 }, src: "N5-20",
      lines: ["Future<Integer> f = pool.submit(task);", "System.out.println(\"submitted\");", "doOtherWork();", "int result = f.get();", "System.out.println(result);"], at: 3,
      why: "«get()» blocks until the task is done." },
    { type: "pick", prompt: "What does «future.get()» do?", ref: { lesson: "callable", pt: 2 }, src: "E7-09",
      bins: ["Returns the value", "Throws «ExecutionException»", "Throws «CancellationException»", "Waits until it finishes"],
      cards: [
        { t: "The task finished normally", a: 0 },
        { t: "The task threw an exception", a: 1 },
        { t: "The task was cancelled", a: 2 },
        { t: "The task is still running", a: 3 }
      ] }
  ] },
{ id: "w6-invoke", wk: "W6", lesson: "callable", title: "invokeAll or invokeAny", learn: [4, 5],
  games: [
    { type: "pick", prompt: "«invokeAll» or «invokeAny»?", ref: { lesson: "callable", pt: 4 }, src: "R8-05", code: true,
      bins: ["invokeAll(tasks)", "invokeAny(tasks)"],
      cards: [
        { t: "Compute every student's total", a: 0, ref: { lesson: "callable", pt: 4 }, src: "R8-05" },
        { t: "Ask three mirrors, use whichever answers first", a: 1, ref: { lesson: "callable", pt: 5 }, src: "R8-06" },
        { t: "Returns «List<Future<V>>» in the same order as the tasks", a: 0, ref: { lesson: "callable", pt: 4 }, src: "R8-05" },
        { t: "Cancels the other tasks once one succeeds", a: 1, ref: { lesson: "callable", pt: 5 }, src: "R8-06" }
      ] },
    { type: "bug", prompt: "TravelMain: on which line does main wait for **all five** trips?", ref: { lesson: "callable", pt: 4 }, src: "H8-17",
      code: 11, chunks: [1], at: 0, note: [11, 1], why: "«invokeAll» blocks until every task is done, so each «get()» after it returns at once." }
  ] },

/* ───────── Week 8 ───────── */
{ id: "w8-create", wk: "W8", lesson: "virtual", title: "Make a virtual thread", learn: [0, 2, 3],
  games: [
    { type: "fill", prompt: "Start a named virtual thread with the builder.", ref: { lesson: "virtual", pt: 3 }, src: "V8-03",
      code: "Thread t = Thread.⟦0⟧().⟦1⟧(\"worker-\", 0).start(task);\nt.join();",
      ans: ["ofVirtual", "name"], extra: ["builder", "ofPlatform"],
      wrong: {
        builder: { gap: 0, why: "«Thread.builder().virtual()» does not exist in Java (a mistake on slide R8-07). The builder is «Thread.ofVirtual()».", ref: { lesson: "virtual", pt: 3 }, src: "R8-07" },
        ofPlatform: { gap: 0, compiles: true, why: "«Thread.ofPlatform()» builds an ordinary platform thread.", ref: { lesson: "vtdeep", pt: 6 }, src: "T9-01" }
      },
      java: "public class G { public static void main(String[] args) throws InterruptedException {\nRunnable task = () -> {};\n@@\n} }" }
  ] },
{ id: "w8-when", wk: "W8", lesson: "virtual", title: "Scale, not speed", learn: [5, 1],
  games: [
    { type: "pick", prompt: "Do virtual threads help here?", ref: { lesson: "virtual", pt: 5 }, src: "V8-03",
      bins: ["Virtual threads help", "Platform threads / a fixed pool fit better"],
      cards: [
        { t: "Checking 200 orders against a slow delivery API", a: 0, ref: { lesson: "vtdeep", pt: 11 }, src: "T9-03" },
        { t: "Resizing 200 photos in memory", a: 1, ref: { lesson: "vtdeep", pt: 11 }, src: "T9-03" },
        { t: "Computing prime numbers flat out on 8 cores", a: 1, ref: { lesson: "virtual", pt: 9 }, src: "V8-03" },
        { t: "Thousands of requests that each wait on a database query", a: 0, ref: { lesson: "virtual", pt: 5 }, src: "V8-03" }
      ] }
  ] },
{ id: "w8-pinning", wk: "W8", lesson: "virtual", title: "One per task, and pinning", learn: [4, 6, 7],
  games: [
    { type: "parsons", prompt: "Run 1,000 slow service calls, one virtual thread each, and wait for them at the end of the block. One line doesn't belong.", ref: { lesson: "virtual", pt: 4 }, src: "V8-05",
      lines: [["try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {", 0], ["for (int i = 0; i < 1000; i++) {", 1], ["ex.submit(() -> callSlowService());", 2], ["}", 1], ["}", 0]],
      dis: [{ c: "try (ExecutorService ex = Executors.newFixedThreadPool(10)) {", for: 0, compiles: true, why: "A pool of 10 platform threads lets only 10 calls wait at a time. Don't squeeze waiting tasks into a small pool: make one virtual thread per task.", ref: { lesson: "vtdeep", pt: 10 }, src: "H8-28" }],
      java: "import java.util.concurrent.*;\npublic class G {\nstatic void callSlowService() {}\npublic static void main(String[] args) {\n@@\n}\n}" },
    { type: "pick", prompt: "A virtual thread blocks. Can it unmount from its carrier?", ref: { lesson: "virtual", pt: 6 }, src: "V8-11",
      bins: ["Unmounts: the carrier is free", "Pinned: it holds its carrier"],
      cards: [
        { t: "Blocked in «Thread.sleep()» outside any lock", a: 0, ref: { lesson: "virtual", pt: 2 }, src: "V8-11" },
        { t: "Blocked on I/O inside a «synchronized» block", a: 1 },
        { t: "Waiting in «take()» on a BlockingQueue", a: 0, ref: { lesson: "virtual", pt: 2 }, src: "V8-11" },
        { t: "Blocked inside native code", a: 1, ref: { lesson: "virtual", pt: 10 }, src: "V8-11" }
      ] }
  ] },

/* ───────── Week 9 ───────── */
{ id: "w9-vtdeep", wk: "W9", lesson: "vtdeep", title: "Five ways, and a cap", learn: [4, 5, 9],
  games: [
    { type: "pick", prompt: "Does it start the virtual thread straight away?", ref: { lesson: "vtdeep", pt: 4 }, src: "N9-08",
      bins: ["Starts at once", "Only creates it"],
      cards: [
        { t: "«Thread.startVirtualThread(r)»", a: 0 },
        { t: "«Thread.ofVirtual().start(r)»", a: 0 },
        { t: "«Thread.ofVirtual().unstarted(r)»", a: 1 },
        { t: "«Thread.ofVirtual().factory().newThread(r)»", a: 1 }
      ] },
    { type: "bug", prompt: "The first lines of this thread may print with no name. Tap the line that comes too late.", ref: { lesson: "vtdeep", pt: 5 }, src: "N9-05",
      code: 12, chunks: [1], at: [1], note: [12, 1],
      fixes: ["Name it before it starts, with the builder: «Thread.ofVirtual().name(\"Virtual Thread 2\").start(…)»", "Call «thread.join()» before «setName»", "Call «thread.start()» again after «setName»"] },
    { type: "fill", prompt: "The delivery provider allows 5 calls at once. Keep one virtual thread per task and cap the calls.", ref: { lesson: "vtdeep", pt: 12 }, src: "T9-03",
      code: "Semaphore permits = new Semaphore(⟦0⟧);\n// in each virtual thread:\npermits.⟦1⟧();\ntry {\n    callDeliveryApi();\n} finally {\n    permits.⟦2⟧();\n}",
      ans: ["5", "acquire", "release"],
      java: "import java.util.concurrent.Semaphore;\npublic class G {\nstatic void callDeliveryApi() {}\npublic static void main(String[] args) throws InterruptedException {\n@@\n}\n}" }
  ] },
{ id: "w9-latch", wk: "W9", lesson: "latch", title: "Wait for three workers", learn: [2, 4, 5],
  games: [
    { type: "parsons", prompt: "Main waits until 3 worker threads have each finished their work, even if one fails. Two lines don't belong.", ref: { lesson: "latch", pt: 4 }, src: "S9-10",
      lines: [["CountDownLatch done = new CountDownLatch(3);", 0], ["for (int i = 0; i < 3; i++) {", 0], ["new Thread(() -> {", 1], ["try {", 2], ["work();", 3], ["} finally {", 2], ["done.countDown();", 3], ["}", 2], ["}).start();", 1], ["}", 0], ["done.await();", 0]],
      dis: [
        { c: "CountDownLatch done = new CountDownLatch(5);", for: 0, compiles: true, why: "The count must equal the number of «countDown()» calls: 5 with only 3 workers never opens.", ref: { lesson: "latch", pt: 5 }, src: "S9-10" },
        { c: "done.reset();", for: 10, why: "A CountDownLatch has no «reset()»: once it reaches 0 it stays open.", ref: { lesson: "latch", pt: 5 }, src: "S9-10" }
      ],
      java: "import java.util.concurrent.CountDownLatch;\npublic class G {\nstatic void work() {}\npublic static void main(String[] args) throws InterruptedException {\n@@\n}\n}" },
    { type: "bug", prompt: "If an employee's sleep is interrupted, the manager waits forever. Tap the line that should be in a «finally».", ref: { lesson: "latch", pt: 4 }, src: "S9-10",
      code: 13, chunks: [1], at: 5, note: [13, 1],
      fixes: ["Put «latch.countDown()» in a «finally» block", "Create the latch with a count of 4", "Call «latch.await()» inside each employee"] }
  ] },
{ id: "w9-barrier", wk: "W9", lesson: "barrier", title: "Meet at the barrier", learn: [2, 5, 9],
  games: [
    { type: "fill", prompt: "Three workers meet at the end of every round.", ref: { lesson: "barrier", pt: 2 }, src: "S9-14",
      code: "CyclicBarrier barrier = new CyclicBarrier(⟦0⟧, () -> System.out.println(\"round done\"));\n// each of the 3 workers, every round:\ntry {\n    barrier.⟦1⟧();\n} catch (InterruptedException | ⟦2⟧ e) {\n    return;\n}",
      ans: ["3", "await", "BrokenBarrierException"], extra: ["4", "countDown"],
      wrong: {
        "4": { gap: 0, compiles: true, why: "Parties must equal the threads that call «await()»: a barrier of 4 with 3 workers waits forever.", ref: { lesson: "barrier", pt: 6 }, src: "S9-21" },
        countDown: { gap: 1, why: "«countDown()» belongs to CountDownLatch. On a barrier, every thread calls «await()».", ref: { lesson: "syncpick", pt: 2 }, src: "N9-57" }
      },
      java: "import java.util.concurrent.*;\npublic class G { public static void main(String[] args) {\n@@\n} }" },
    { type: "pick", prompt: "CountDownLatch or CyclicBarrier?", ref: { lesson: "barrier", pt: 9 }, src: "N9-31", code: true,
      bins: ["CountDownLatch", "CyclicBarrier"],
      cards: [
        { t: "Workers count down and carry on; **other** threads wait", a: 0 },
        { t: "The **same** threads wait for each other", a: 1 },
        { t: "One-shot: can't be reset", a: 0 },
        { t: "Resets itself after each trip", a: 1 },
        { t: "Can run an action once per round", a: 1 }
      ] }
  ] },
{ id: "w9-phaser", wk: "W9", lesson: "phaser", title: "Join, arrive, leave", learn: [2, 4, 8],
  games: [
    { type: "fill", prompt: "A worker joins a Phaser, waits for everyone at each stage, then leaves for good.", ref: { lesson: "phaser", pt: 4 }, src: "S9-26",
      code: "Phaser phaser = new Phaser(1);   // main is registered\nphaser.⟦0⟧();                    // a worker joins\n// the worker, at the end of each stage:\nphaser.⟦1⟧();                    // wait for everyone\n// the worker leaves for good:\nphaser.⟦2⟧();",
      ans: ["register", "arriveAndAwaitAdvance", "arriveAndDeregister"], extra: ["arrive"],
      wrong: { arrive: { gap: 1, compiles: true, why: "«arrive()» says \"I'm here\" without waiting, so it can't hold the worker back.", ref: { lesson: "phaser", pt: 8 }, src: "S9-33" } },
      java: "import java.util.concurrent.Phaser;\npublic class G { public static void main(String[] args) {\n@@\n} }" }
  ] },
{ id: "w9-exchanger", wk: "W9", lesson: "exchanger", title: "Swap the buffers", learn: [1, 4, 5],
  games: [
    { type: "parsons", prompt: "The producer fills a buffer, swaps it for the consumer's empty one, and keeps going. One line doesn't belong.", ref: { lesson: "exchanger", pt: 4 }, src: "N9-47",
      lines: [["List<String> buffer = new ArrayList<>();", 0], ["while (true) {", 0], ["fill(buffer);", 1], ["buffer = exchanger.exchange(buffer);", 1], ["}", 0]],
      dis: [{ c: "exchanger.exchange(buffer);", for: 3, ind: 1, compiles: true, why: "This throws away the list that comes back, so the producer keeps filling the list it just handed over: a race (the bug in the notes' example, N9-50).", ref: { lesson: "exchanger", pt: 5 }, src: "N9-50" }],
      java: "import java.util.*;\nimport java.util.concurrent.Exchanger;\npublic class G {\nstatic Exchanger<List<String>> exchanger = new Exchanger<>();\nstatic void fill(List<String> b) {}\nstatic void produce() throws InterruptedException {\n@@\n}\npublic static void main(String[] args) {}\n}" }
  ] },
{ id: "w9-pick", wk: "W9", lesson: "syncpick", title: "Pick the synchronizer", learn: [0, 1],
  games: [
    { type: "pick", prompt: "What are you waiting for? Pick the tool.", ref: { lesson: "syncpick", pt: 0 }, src: "N9-33", code: true,
      bins: ["join()", "CountDownLatch", "CyclicBarrier", "Phaser", "Exchanger", "Semaphore", "BlockingQueue"],
      cards: [
        { t: "The web server starts only after the database, cache and message-queue threads have each started up", a: 1, ref: { lesson: "syncpick", pt: 6 }, src: "S9-06" },
        { t: "Four fixed workers compute a matrix in 10 iterations; nobody starts iteration k+1 early", a: 2, ref: { lesson: "syncpick", pt: 7 }, src: "S9-23" },
        { t: "Foundation workers leave after phase 0; wall workers join from phase 1", a: 3, ref: { lesson: "syncpick", pt: 8 }, src: "S9-30" },
        { t: "A renderer and a display thread trade image buffers", a: 4, ref: { lesson: "syncpick", pt: 9 }, src: "N9-45" },
        { t: "No more than 5 calls to the API at once", a: 5, ref: { lesson: "vtdeep", pt: 12 }, src: "T9-03" },
        { t: "Five producer threads send orders to two consumer threads", a: 6, ref: { lesson: "exchanger", pt: 11 }, src: "N9-56" },
        { t: "Main prints the result once the one worker thread has ended", a: 0, ref: { lesson: "syncpick", pt: 0 }, src: "N9-33" }
      ] }
  ] },

/* ───────── Week 10 ───────── */
{ id: "w10-chm", wk: "W10", lesson: "chm", title: "One atomic call", learn: [1, 2, 7],
  games: [
    { type: "fill", prompt: "Make each update one atomic call.", ref: { lesson: "chm", pt: 2 }, src: "C10-04",
      code: "// count a hit:\nmap.⟦0⟧(\"hits\", 1, Integer::sum);\n// log in only if there is no session yet:\nUserSession old = sessions.⟦1⟧(userId, s);",
      ans: ["merge", "putIfAbsent"], extra: ["put", "compute"],
      wrong: {
        put: { gap: 1, compiles: true, why: "«put» would replace the existing session. «putIfAbsent» adds it only if none exists and returns the old one.", ref: { lesson: "chm", pt: 5 }, src: "C10-05" },
        compute: { gap: 0, why: "«compute» takes a function of (key, value), not a value and a merge function. «merge» is the one for counters.", ref: { lesson: "chm", pt: 7 }, src: "C10-04" }
      },
      java: "import java.util.concurrent.ConcurrentHashMap;\npublic class G {\nstatic class UserSession {}\nstatic void go(ConcurrentHashMap<String, Integer> map, ConcurrentHashMap<String, UserSession> sessions, String userId, UserSession s) {\n@@\n}\npublic static void main(String[] args) {}\n}" },
    { type: "bug", prompt: "Two threads each run this 1,000 times on a ConcurrentHashMap that starts with «hits = 0». The total is sometimes below 2,000. Tap the line.", ref: { lesson: "chm", pt: 9 }, src: "C10-04",
      lines: ["for (int i = 0; i < 1000; i++) {", "    map.put(\"hits\", map.get(\"hits\") + 1);", "}"], at: 1,
      fixes: ["«map.merge(\"hits\", 1, Integer::sum);»", "Use «map.getOrDefault(\"hits\", 0)» in place of «map.get(\"hits\")»", "Declare the «map» field «volatile»"] }
  ] },
{ id: "w10-queues", wk: "W10", lesson: "cqueues", title: "Block or never wait", learn: [2, 4, 6],
  games: [
    { type: "pick", prompt: "An ArrayBlockingQueue of capacity 2 already holds 2 items. What does each call do?", ref: { lesson: "cqueues", pt: 10 }, src: "C10-07",
      bins: ["Blocks until a slot frees", "Returns false at once", "Throws «IllegalStateException»"],
      cards: [{ t: "«put(x)»", a: 0 }, { t: "«offer(x)»", a: 1 }, { t: "«add(x)»", a: 2 }] },
    { type: "pick", prompt: "ArrayBlockingQueue or ConcurrentLinkedQueue?", ref: { lesson: "cqueues", pt: 6 }, src: "C10-11", code: true,
      bins: ["ArrayBlockingQueue", "ConcurrentLinkedQueue"],
      cards: [
        { t: "Metrics events at very high rates; producers must never wait", a: 1, ref: { lesson: "cqueues", pt: 9 }, src: "C10-17" },
        { t: "Customer orders; intake must slow down when the kitchen is full", a: 0, ref: { lesson: "cqueues", pt: 9 }, src: "C10-17" },
        { t: "Bounded, one lock, «put»/«take» block", a: 0 },
        { t: "Lock-free: CAS on the head and the tail", a: 1, ref: { lesson: "cqueues", pt: 3 }, src: "C10-10" },
        { t: "«size()» walks the list and is only approximate", a: 1, ref: { lesson: "cqueues", pt: 4 }, src: "C10-11" }
      ] }
  ] },
{ id: "w10-cow", wk: "W10", lesson: "cow", title: "Choose the collection", learn: [1, 2, 3],
  games: [
    { type: "pick", prompt: "Which concurrent collection?", ref: { lesson: "cow", pt: 6 }, src: "C10-17", code: true,
      bins: ["ConcurrentHashMap", "ArrayBlockingQueue", "ConcurrentLinkedQueue", "CopyOnWriteArrayList"],
      cards: [
        { t: "A general map shared between threads", a: 0 },
        { t: "Producer-consumer where intake must be limited", a: 1 },
        { t: "Events or log lines at very high rates", a: 2 },
        { t: "A list of event listeners, read far more often than changed", a: 3 },
        { t: "A chat app storing thousands of messages per second", a: 2, ref: { lesson: "cow", pt: 9 }, src: "C10-15", why: "Copy-on-write would copy the whole array for every message. Use a concurrent queue." }
      ] }
  ] }
]
};
