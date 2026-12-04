/* Code walkthroughs: real files from the week-code folders, one piece at a time with a plain explanation.
   c = the code (copied from the file), n = explanation, src = page that teaches it.
   bug: true marks a real problem in the file; own: true marks a suggested fix that isn't in the file. */
const CODE = [
{ id: "daemon", name: "CreateConcurrency", wk: "W1", file: "W1 · Week 01 Code/src/lk/gugsi/cp/pt/week01/CreateConcurrency.java", src: "P2-06",
  img: "c-daemon", cap: R`Main hands three jobs to three night-shift helpers and walks out. Daemon helpers stop the moment the last user thread goes home, finished or not.`,
  prompt: "Flat vector illustration: a manager in an office doorway handing three folders to three night-shift helpers, then walking out as the lights switch off and the helpers fade out mid-task. Calm navy and teal palette, no text.",
  intro: R`Three Runnable tasks started on three named threads, all made daemons. A good file for "who keeps the JVM alive?"`,
  chunks: [
    { c: R`System.out.println("Main Method Runs on "
    + Thread.currentThread().getName() + " thread");`, n: R`Prints «main»: every program starts with one user thread called main.`, src: "I1-07" },
    { c: R`Runnable task1 = new Task();
Thread t1 = new Thread(task1, "Task01"); //NEW`, n: R`The job (a «Runnable») is separate from the worker (a «Thread»). The second argument names the thread. After «new» the thread is in state **NEW**.`, src: "P2-03" },
    { c: R`t1.setDaemon(true);
t2.setDaemon(true);
t3.setDaemon(true);`, n: R`All three become [[daemon threads|daemon thread]]. This is done **before** «start()», as required.`, src: "P2-07" },
    { c: R`t1.start();
t2.start();
t3.start();
}  // end of main`, n: R`Main starts the three threads and returns at once. Main was the only **user** thread, so the JVM may exit straight away and stop the daemons, often before they print everything. Remove the «setDaemon» lines (or add «t1.join()» etc.) and they finish their work.`, src: "P2-06" }
  ] },

{ id: "ticket", name: "TicketCounter", wk: "W2", file: "W2 · Lecture2_Code/src/main/java/org/example/TicketCounter.java", src: "P2-15",
  img: "c-ticket-counter", cap: R`One ticket window, one customer at a time: checking "any left?" and taking the ticket happen at the same closed window, so two buyers can't both get the last one.`,
  prompt: "Flat vector illustration of a cinema ticket booth with a single window: one customer at the window being handed the last ticket while others wait in a roped queue behind. Calm navy and teal palette, no text.",
  intro: R`Ten tickets shared by buyer and returner threads. The file shows the synchronized **method** version (commented out) and the synchronized **block** version.`,
  chunks: [
    { c: R`private int ticketCount = 10;`, n: R`The shared data. Every thread using this TicketCounter object reads and writes the same field, so it needs protecting.`, src: "P2-13" },
    { c: R`// public synchronized void purchaseTicket() {
//     if (ticketCount > 0) { ticketCount--; ... }`, n: R`Version 1 (commented out): a synchronized **instance method**. It locks «this» for the whole method.`, src: "P2-14" },
    { c: R`public void purchaseTicket() {
    System.out.println("Before Synchronyzation");
    synchronized (this) {
        if (ticketCount > 0) {
            ticketCount--;
            ...
        } else { System.out.println("Tickets are sold out"); }
    }
    System.out.println("After Synchronyzation");
}`, n: R`Version 2: a synchronized **block** on «this». The check «ticketCount > 0» and the decrement now happen as one step, so two buyers can never both take the last ticket. The prints before and after run without the lock, so other threads can run them at the same time.`, src: "P2-15" },
    { c: R`public void returnTicket() {
    synchronized (this) {
        if (ticketCount <= 9) { ticketCount++; ... }
        ...
        System.out.println("After Synchronyzation");
    }
}`, n: R`Same lock («this») as «purchaseTicket», so a purchase and a return on the same counter never interleave. Small slip: here "After Synchronyzation" is printed **inside** the block, unlike in «purchaseTicket».`, src: "P2-15" }
  ] },

{ id: "volatile", name: "VolatileVariable", wk: "W2", file: "W2 · Lecture2_Code/src/main/java/org/example/VolatileVariable.java", src: "P2-41",
  img: "c-volatile-flag", cap: R`One big shared switch on the wall: when main flips it off, the worker sees it on the next glance and stops. «volatile» means nobody keeps an old private copy of the switch.`,
  prompt: "Flat vector illustration: a worker at a conveyor belt glancing up at a large shared wall switch while a manager flips it to off; the conveyor slowing to a stop. Calm navy and teal palette, no text.",
  intro: R`The smallest possible stop flag: one thread loops until main tells it to stop.`,
  chunks: [
    { c: R`private static volatile boolean running = true;`, n: R`The flag is [[volatile]], so a write by main is visible to the looping thread at once. Without it the loop could keep reading a cached «true» and never stop.`, src: "P2-19" },
    { c: R`Thread thread1 = new Thread(() -> {
    while (running) {
        System.out.println("Running");
    }
});
thread1.start();`, n: R`A lambda Runnable that keeps printing while the flag is true. This is a **cooperative** stop: the thread checks the flag itself, no «stop()» needed.`, src: "L3-49" },
    { c: R`Thread.sleep(1000);
running = false;
System.out.println("Running Stopped");`, n: R`Main lets it run for a second, then flips the flag. Only one thread writes the flag and it's a single write, so «volatile» is enough. A counter («count++») would need «synchronized» or «AtomicInteger».`, src: "P2-41" }
  ] },

{ id: "reentrant", name: "SingleSlotReentrant", wk: "W3", file: "W3 · Week3_Code/src/SingleSlotReentrant.java", src: "L3-16",
  img: "c-order-hatch", cap: R`A kitchen hatch with room for one plate: the waiter waits while a plate is sitting there, the cook waits while it's empty, and the bell («signalAll()») wakes whoever is waiting.`,
  prompt: "Flat vector illustration of a restaurant kitchen pass-through hatch with room for exactly one plate, a waiter on one side and a cook on the other, a service bell on the counter. Calm navy and teal palette, no text.",
  intro: R`A one-slot food order counter: «placeOrder» waits while an order is waiting, «takeOrder» waits while there's none. Built with ReentrantLock and a Condition.`,
  chunks: [
    { c: R`private boolean orderAvaiable = false;
private ReentrantLock lock = new ReentrantLock();
Condition condition = lock.newCondition();
private String order;`, n: R`The slot («order»), a flag saying whether it's full, an explicit lock, and **one** [[condition]] for waiting. (The fields could be «private final».)`, src: "L3-16" },
    { c: R`public void placeOrder(String food) {
    lock.lock(); // acquire lock
    try {
        while (orderAvaiable) {
            condition.await(); // puts the thread to wait
        }`, n: R`Producer side. Lock first. While the slot is full, «await()» releases the lock and waits (WAITING). The **while** re-checks after every wakeup.`, src: "L3-17" },
    { c: R`        this.order = food;
        orderAvaiable = true;
        condition.signalAll();
    } catch (InterruptedException e) {
        throw new RuntimeException(e);
    } finally {
        lock.unlock();
    }
}`, n: R`Fill the slot, mark it full, wake waiters, and always unlock in «finally». Because there is only one Condition, «signalAll()» wakes both waiting producers and consumers; two Conditions (notFull / notEmpty) would wake only the side that can proceed.`, src: "L3-17" },
    { c: R`public void takeOrder() {
    lock.lock();
    try {
        while (!orderAvaiable) { condition.await(); }
        String currentOrder = order;
        orderAvaiable = false;
        condition.signalAll();
    } ... finally { lock.unlock(); }
}`, n: R`Consumer side, the mirror image: wait while empty, take the order, mark empty, signal.`, src: "L3-17" }
  ] },

{ id: "rwbank", name: "BankAccount (ReadWriteLock)", wk: "W4", file: "W4 · Lecture4PT1/src/BankAccount.java", src: "L3-31",
  img: "c-bank-board", cap: R`Many customers can read the balance board together. When a teller updates it, the board is covered until the update is done: shared reads, exclusive writes.`,
  prompt: "Flat vector illustration of a bank hall: on the left several customers reading a large balance display together; on the right the same display behind a drawn curtain while one teller updates it alone. Calm navy and teal palette, no text.",
  intro: R`A bank account where many threads may read the balance together, but deposits and withdrawals are exclusive.`,
  chunks: [
    { c: R`private final ReadWriteLock lock = new ReentrantReadWriteLock();
private final Lock readerLock = lock.readLock();  // used by the readers
private final Lock writerLock = lock.writeLock(); // used by the writers`, n: R`One ReadWriteLock gives two linked locks: a **shared** read lock and an **exclusive** write lock.`, src: "L3-31" },
    { c: R`public BigDecimal getBalance() {
    readerLock.lock();
    try {
        Thread.sleep(100);
        return balance;
    } ... finally {
        readerLock.unlock();
    }
}`, n: R`Readers take the read lock. Several «getBalance()» calls can sleep 100 ms **at the same time**, which is the whole point: with «synchronized» they would queue up.`, src: "Q2-04" },
    { c: R`public void deposit(BigDecimal amount) {
    writerLock.lock();
    try {
        if (amount.doubleValue() > 0) {
            this.balance = this.balance.add(amount);
        } else { System.out.println("Invalid Amount"); }
    } finally {
        writerLock.unlock();
    }
}`, n: R`Writers take the write lock: no readers and no other writer can be inside meanwhile. «BigDecimal» avoids rounding errors with money.`, src: "Q2-04" },
    { c: R`public void withdraw(BigDecimal amount) {
    writerLock.lock();
    try {
        if (balance.compareTo(amount) >= 0) {
            this.balance = this.balance.subtract(amount);
        } else { System.out.println("Insufficient Balance"); }
    } finally { writerLock.unlock(); }
}`, n: R`The check ("is there enough?") and the update happen under the same write lock, so two withdrawals can't both pass the check and overdraw the account.`, src: "P2-36" }
  ] },

{ id: "parking", name: "ParkingSlot", wk: "W5", file: "W5 · Lecture5_Code/src/ParkingSlot.java + CarMain.java", src: "A5-01",
  img: "c-one-space", cap: R`A one-space car park with a single key on a hook: take the key to park, hang it back when you leave. No key on the hook means wait at the barrier.`,
  prompt: "Flat vector illustration of a tiny car park with one marked space, a key hook at the gate holding a single key, one car parked and a second car waiting at the barrier. Calm navy and teal palette, no text.",
  intro: R`A one-space car park guarded by a semaphore, and a main that parks five cars.`,
  chunks: [
    { c: R`private final Semaphore slot = new Semaphore(1);`, n: R`One permit = one space. This is a [[binary semaphore]].`, src: "V4-03" },
    { c: R`public void carPark(String car) {
    try {
        slot.acquire();
        System.out.println(car + "- Parked");
        Thread.sleep(2000);
        System.out.println(car + "- Leaving");
    } catch (InterruptedException e) {
        throw new RuntimeException(e);
    } finally {
        slot.release();
    }
}`, n: R`Take the space, park for 2 s, leave, and return the permit in «finally».`, src: "V4-11" },
    { bug: true, c: R`} finally {
    slot.release();   // also runs if acquire() was interrupted
}`, n: R`If the thread is interrupted **while waiting** in «acquire()», it never got a permit, but «finally» still releases one, so the car park now has 2 "spaces". Put «acquire()» **before** the «try»: «slot.acquire(); try { … } finally { slot.release(); }».`, src: "V4-31" },
    { c: R`Thread thread = new Thread(() -> {
    for (int i = 1; i <= 5; i++) {
        parkingSlot.carPark("Car " + i);
    }
});
thread.start();`, n: R`Only **one** thread parks all five cars one after another, so the semaphore never actually has to make anyone wait. To see it working, start one thread per car (as in the Week 5 activity): Car 2 will wait while Car 1 is parked.`, src: "A5-03" }
  ] },

{ id: "multislot", name: "MultiSlotSharedBuffer", wk: "W6", file: "W6 · Lecture 6_Code/src/MultiSlotSharedBuffer.java", src: "V4-19",
  img: "c-five-slot-shelf", cap: R`A five-slot shelf between bakers and shop staff, with a counter for empty slots, a counter for full slots and one door. The buggy consumer grabs from an empty shelf and still adds to the "empty" count.`,
  prompt: "Flat vector illustration of a bakery pass-through shelf with five slots, bakers placing loaves on one side and shop staff taking them on the other, two small tally counters above the shelf and a single door in front of it. Calm navy and teal palette, no text.",
  intro: R`The three-semaphore bounded buffer with 5 slots. The producer side is right; the consumer side has a real bug worth understanding.`,
  chunks: [
    { c: R`private final Semaphore emptySlots = new Semaphore(5, true);
private final Semaphore occupiedSlots = new Semaphore(0, true);
private final Semaphore mutex = new Semaphore(1, true);
private List<String> items = new ArrayList<>();`, n: R`Exactly the textbook set-up: «empty» = capacity (5), «full» = 0, «mutex» = 1, all fair.`, src: "V4-18" },
    { c: R`public void addItem(String item) {
    try {
        emptySlots.acquire();  // wait for a free slot
        mutex.acquire();
        items.add(item);
    } ... finally {
        mutex.release();
        occupiedSlots.release();
    }
}`, n: R`Producer order is right: wait for a free slot **before** the mutex, add, release the mutex, announce a full slot. (Small risk: if interrupted while waiting, «finally» still releases permits it never took.)`, src: "V4-19" },
    { bug: true, c: R`public void removeItem() {
    try {
        occupiedSlots.tryAcquire(2, TimeUnit.MILLISECONDS);
        mutex.acquire();
        String item = items.remove(0);`, n: R`**Bug**: the result of «tryAcquire» is ignored. If no item arrives within 2 ms it returns «false» but the code carries on and calls «items.remove(0)» on an empty list → «IndexOutOfBoundsException».`, src: "V4-12" },
    { bug: true, c: R`    } finally {
        mutex.release();
        emptySlots.release();
    }
}`, n: R`Worse, «finally» then releases «emptySlots» even though no slot was emptied, so the buffer now claims 6, 7, 8… free slots and producers can overfill it. Fix: use «occupiedSlots.acquire()» (or check the boolean and return), take «mutex» only after, and release only what you acquired.`, src: "V4-32" },
    { own: true, c: R`public String removeItem() throws InterruptedException {
    occupiedSlots.acquire();
    mutex.acquire();
    try {
        return items.remove(0);
    } finally {
        mutex.release();
        emptySlots.release();
    }
}`, n: R`A corrected consumer. It waits for a real item, then the mutex, and gives back exactly the permits it took.`, src: "X4-11" }
  ] },

{ id: "custompool", name: "CustomThreadPool + CustomThreadFactory", wk: "W7", file: "W7 · Week 7 Code/src/CustomThreadPool.java", src: "R8-02",
  img: "c-order-desk", cap: R`Two regular staff, up to two temps when it gets busy, an in-tray that holds five orders, and an overflow rule: throw out the oldest order in the tray.`,
  prompt: "Flat vector illustration of an order desk with two permanent workers, two temporary workers arriving, an in-tray holding five order slips, and the oldest slip dropping into a bin as a new one arrives. Calm navy and teal palette, no text.",
  intro: R`Fifteen orders sent to a hand-configured ThreadPoolExecutor with a small bounded queue and DiscardOldestPolicy.`,
  chunks: [
    { c: R`new ThreadPoolExecutor(2, 4,
    6, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(5),
    new CustomThreadFactory(),
    new ThreadPoolExecutor.DiscardOldestPolicy());`, n: R`core 2 · max 4 · extra threads die after 6 s idle · queue holds 5 · custom thread factory · when full, drop the **oldest** queued task to make room.`, src: "N5-09" },
    { c: R`for (Order order : orders) {          // 15 orders
    threadPoolExecutor.submit(new OrderProcess(order));
}
threadPoolExecutor.shutdown();`, n: R`Orders 0–1 start core threads, 2–6 fill the queue, 7–8 start extra threads 3–4. From order 9 on, each new order pushes the oldest waiting one out, so several early orders are **silently lost**. With «AbortPolicy» you'd get an exception instead; with «CallerRunsPolicy» main would process them itself.`, src: "E7-07" },
    { c: R`public Thread newThread(Runnable r) {
    Thread thread = new Thread(r, "Worker Thread");
    thread.setPriority(Thread.MAX_PRIORITY);
    return thread;
}`, n: R`The [[threadfactory|ThreadFactory]] decides how each pool thread is built. Every thread gets the **same** name, which makes logs hard to read; a counter («"Worker-" + n++») would help. MAX_PRIORITY is only a hint to the scheduler.`, src: "R8-02" }
  ] },

{ id: "callable", name: "CallableMain + SumCalculation", wk: "W7", file: "W7 · Week 7 Code/src/CallableMain.java", src: "N5-19",
  img: "c-claim-ticket", cap: R`Hand in the job and get a claim ticket (the Future) straight away. Swap the ticket for the result later; «get()» waits at the counter if it isn't ready yet.`,
  prompt: "Flat vector illustration of a dry-cleaning counter: a customer receiving a numbered claim ticket, and in a second scene handing the ticket back and receiving a finished, wrapped item. Calm navy and teal palette, no text.",
  intro: R`The smallest Callable/Future example: sum 0–9 on a pool thread and read the result back.`,
  chunks: [
    { c: R`public class SumCalculation implements Callable<Double> {
    public Double call() throws Exception {
        double sum = 0;
        for (int i = 0; i < 10; i++) sum += i;
        return sum;
    }
}`, n: R`«call()» is like «run()» but returns a value (here a «Double») and may throw.`, src: "N5-19" },
    { c: R`ExecutorService service = Executors.newSingleThreadExecutor();
Future future = service.submit(new SumCalculation());`, n: R`«submit» returns at once with a [[future|Future]]. (Writing «Future<Double>» instead of the raw «Future» would avoid casts.)`, src: "N5-20" },
    { c: R`System.out.println("Sum " + future.get());
...
} catch (ExecutionException e) { ... }
service.shutdown();`, n: R`«get()» waits for the result and prints «Sum 45.0». If «call()» had thrown, «get()» would throw «ExecutionException». «shutdown()» lets the JVM exit.`, src: "E7-09" }
  ] }
];
