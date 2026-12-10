/* Code examples folded under lesson points ("</> Code example"). Key = "<lesson id>:<point index in L.pts>".
   Each is a small Java program or fragment. Comments are written "// English ¦ casual Sinhala": app.js (codeExample)
   shows the side for the current language. The code itself is the same in both languages. Printed text stays English. */
const EXAMPLES = {};
if (typeof SI_UI !== "undefined") SI_UI["Code example"] = "Code උදාහරණය";

/* ───────────── Week 1 ───────────── */
EXAMPLES["why:4"] = R`
public class SharedHeap {
    static int shared = 0;               // on the heap: every thread sees this one ¦ heap එකේ තියෙන්නේ: හැම thread එකකටම මේක පේනවා

    public static void main(String[] args) throws InterruptedException {
        Runnable job = () -> {
            int local = 0;               // on this thread's own stack: a private copy ¦ මේ thread එකේම stack එකේ: private copy එකක්
            local++;
            shared++;                    // both threads touch the same field ¦ threads දෙකම අල්ලන්නේ එකම field එක
            System.out.println(Thread.currentThread().getName() + " local=" + local);
        };
        Thread a = new Thread(job, "A"), b = new Thread(job, "B");
        a.start(); b.start();
        a.join(); b.join();
        System.out.println("shared=" + shared);   // usually 2: both changed one shared copy ¦ සාමාන්‍යයෙන් 2: දෙකම වෙනස් කළේ එකම shared copy එකක්
    }
}`;
EXAMPLES["why:5"] = R`
public class WhoAmI {
    public static void main(String[] args) {
        // Java already started one thread for you before main() ran ¦ main() run වෙන්න කලින්ම Java ඔයා වෙනුවෙන් thread එකක් start කරලා ඉවරයි
        System.out.println(Thread.currentThread().getName());   // prints: main ¦ print වෙන්නේ: main
    }
}`;
EXAMPLES["why:6"] = R`
public class RandomOrder {
    public static void main(String[] args) {
        for (int i = 0; i < 3; i++) {
            int n = i;
            new Thread(() -> System.out.println("Worker-" + n), "Worker-" + n).start();
        }
        // Run it a few times: the order can be 0 1 2, 2 0 1, 1 2 0 ... ¦ කිහිප පාරක් run කරලා බලන්න: order එක 0 1 2, 2 0 1, 1 2 0 ... වෙන්න පුළුවන්
        // The scheduler decides, not the order you called start() ¦ ඒක තීරණය කරන්නේ scheduler එක, ඔයා start() call කරපු order එක නෙවෙයි
    }
}`;
EXAMPLES["create:1"] = R`
// 1. Extend Thread and override run() ¦ 1. Thread extend කරලා run() override කරන්න
class MyThread extends Thread {
    @Override public void run() { System.out.println("extends Thread: " + getName()); }
}
// 2. Implement Runnable (the job), then hand it to a Thread ¦ 2. Runnable (වැඩේ) implement කරලා, ඒක Thread එකකට දෙන්න
class MyRunnable implements Runnable {
    @Override public void run() { System.out.println("implements Runnable"); }
}
public class FourWays {
    public static void main(String[] args) {
        new MyThread().start();
        new Thread(new MyRunnable(), "Thread-02").start();
        // 3. Lambda (Java 8+): the shortest way to write a Runnable ¦ 3. Lambda (Java 8+): Runnable එකක් ලියන්න තියෙන කෙටිම විදිහ
        new Thread(() -> System.out.println("lambda"), "Thread-03").start();
        // 4. Anonymous class: a nameless Runnable made on the spot ¦ 4. Anonymous class: එතැනම හදන නමක් නැති Runnable එකක්
        new Thread(new Runnable() {
            @Override public void run() { System.out.println("anonymous class"); }
        }).start();
    }
}`;
EXAMPLES["create:4"] = R`
public class StartVsRun {
    public static void main(String[] args) {
        Thread t = new Thread(() -> System.out.println("running on " + Thread.currentThread().getName()));

        t.run();     // plain method call: prints "running on main", no new thread ¦ සාමාන්‍ය method call එකක්: "running on main" print වෙනවා, අලුත් thread එකක් නෑ
        t.start();   // asks the JVM for a new thread: prints "running on Thread-0" ¦ JVM එකෙන් අලුත් thread එකක් ඉල්ලනවා: "running on Thread-0" print වෙනවා
    }
}`;
EXAMPLES["create:5"] = R`
public class StartTwice {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> System.out.println("job done"));
        t.start();
        t.join();                    // t has finished now ¦ t දැන් ඉවර වෙලා
        try {
            t.start();               // a Thread object can be started only once ¦ Thread object එකක් start කරන්න පුළුවන් එක පාරයි
        } catch (IllegalThreadStateException e) {
            System.out.println("can't start it again");
        }
        new Thread(() -> System.out.println("job done again")).start();   // run it again = make a new Thread ¦ ආයේ run කරන්න = අලුත් Thread එකක් හදන්න
    }
}`;
EXAMPLES["create:6"] = R`
public class Counting {
    public static void main(String[] args) {
        Thread counter = new Thread(() -> {
            for (int i = 1; i <= 5; i++) {
                System.out.println("Count " + i);
                try { Thread.sleep(1000); } catch (InterruptedException e) { return; }   // one second between counts ¦ counts අතර තත්පර එකක්
            }
        });
        counter.start();
        // main does not wait: this line prints straight away, before "Count 2" ¦ main බලන් ඉන්නේ නෑ: "Count 2" ට කලින් මේ line එක කෙලින්ම print වෙනවා
        System.out.println("Main program continues...");
        // add counter.join(); here if main must wait for the count to end ¦ count එක ඉවර වෙනකන් main බලන් ඉන්න ඕනේ නම් මෙතනට counter.join(); දාන්න
    }
}`;
EXAMPLES["manage:0"] = R`
public class Names {
    public static void main(String[] args) {
        Runnable task = () -> System.out.println("I am " + Thread.currentThread().getName());

        Thread t1 = new Thread(task, "Task Worker");   // name given in the constructor ¦ constructor එකේදීම දීපු නම
        Thread t2 = new Thread(task);
        t2.setName("Helper");                           // or set it later, before start() ¦ නැත්නම් පස්සේ set කරන්න, start() ට කලින්
        t1.start(); t2.start();
        System.out.println(t1.getName());               // reads the name back: Task Worker ¦ නම ආපහු read කරනවා: Task Worker
    }
}`;
EXAMPLES["manage:1"] = R`
public class Nap {
    public static void main(String[] args) {
        System.out.println("going to sleep");
        try {
            Thread.sleep(3000);          // pauses the CURRENT thread (main) for 3 seconds ¦ CURRENT thread එක (main) තත්පර 3කට pause කරනවා
        } catch (InterruptedException e) {
            // another thread woke us early: decide what to do ¦ වෙන thread එකක් අපිව කලින්ම ඇහැරෙව්වා: මොකද කරන්නේ කියලා තීරණය කරන්න
            Thread.currentThread().interrupt();
            return;
        }
        System.out.println("awake after 3 s");
    }
}`;
EXAMPLES["manage:3"] = R`
public class KeepTheInterrupt {
    static void waitForData() throws InterruptedException {
        Thread.sleep(10_000);
    }
    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            try {
                waitForData();
            } catch (InterruptedException e) {
                // Java cleared the flag when it threw: set it again ¦ throw වෙද්දී Java flag එක clear කළා: ඒක ආයේ set කරන්න
                Thread.currentThread().interrupt();
                System.out.println("stopping, flag = " + Thread.currentThread().isInterrupted());   // true
            }
        });
        worker.start();
        Thread.sleep(500);
        worker.interrupt();              // politely ask the worker to stop ¦ worker ට හොඳින් කියනවා නවත්තන්න කියලා
    }
}`;
EXAMPLES["manage:4"] = R`
public class JoinDemo {
    static int total = 0;
    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            for (int i = 1; i <= 100; i++) total += i;
        });
        worker.start();
        worker.join();                   // main waits here until worker has finished ¦ worker ඉවර වෙනකන් main මෙතන බලන් ඉන්නවා
        System.out.println("total = " + total);   // always 5050, because the work is done ¦ හැමවෙලේම 5050, වැඩේ ඉවර නිසා
        // worker.join(2000) would wait at most 2 seconds ¦ worker.join(2000) දැම්මොත් වැඩිම උනොත් තත්පර 2ක් බලන් ඉන්නවා
    }
}`;
EXAMPLES["manage:5"] = R`
class Downloader implements Runnable {
    public void run() {
        // check the interrupt flag and leave on your own: a cooperative stop ¦ interrupt flag එක බලලා තනියම අයින් වෙනවා: cooperative stop එකක්
        while (!Thread.currentThread().isInterrupted()) {
            System.out.println("downloading a chunk...");
            try { Thread.sleep(200); } catch (InterruptedException e) { break; }
        }
        System.out.println("saved the file properly, then stopped");   // shared data left in a good state ¦ shared data හොඳ state එකක තියලා නවත්තනවා
    }
}
public class StopNicely {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(new Downloader());
        t.start();
        Thread.sleep(700);
        t.interrupt();                   // never t.stop(): ask, don't kill ¦ කවදාවත් t.stop() දාන්න එපා: ඉල්ලන්න, kill කරන්න එපා
    }
}`;
EXAMPLES["manage:6"] = R`
class Worker implements Runnable {
    private volatile boolean running = true;   // volatile: the worker sees the change at once ¦ volatile: වෙනස worker ට එවෙලෙම පේනවා

    public void run() {
        while (running) {
            System.out.println("working...");
            try { Thread.sleep(300); } catch (InterruptedException e) { return; }
        }
        System.out.println("worker stopped");
    }
    public void shutdown() { running = false; }   // called from another thread ¦ වෙන thread එකකින් call කරන්නේ
}
public class StopFlag {
    public static void main(String[] args) throws InterruptedException {
        Worker w = new Worker();
        new Thread(w).start();
        Thread.sleep(1000);
        w.shutdown();                    // main flips the flag; the loop ends on its own ¦ main එකෙන් flag එක වෙනස් කරනවා; loop එක ඉබේම ඉවර වෙනවා
    }
}`;
EXAMPLES["manage:8"] = R`
public class DaemonDemo {
    public static void main(String[] args) {
        Thread logger = new Thread(() -> {
            while (true) {
                System.out.println("background log...");
                try { Thread.sleep(500); } catch (InterruptedException e) { return; }
            }
        });
        logger.setDaemon(true);          // must be BEFORE start(), or IllegalThreadStateException ¦ start() එකට කලින් තියෙන්න ඕනේ, නැත්නම් IllegalThreadStateException එනවා
        logger.start();
        System.out.println("daemon? " + logger.isDaemon());   // true

        try { Thread.sleep(1200); } catch (InterruptedException e) {}
        System.out.println("main ends");
        // no user threads left, so the JVM exits and the daemon is cut off mid-loop ¦ user threads ඉතුරු නැති නිසා JVM එක exit වෙලා daemon එක loop එක මැදදිම නවතිනවා
    }
}`;
EXAMPLES["priority:0"] = R`
public class Priorities {
    public static void main(String[] args) {
        Thread low = new Thread(() -> System.out.println("low"));
        Thread high = new Thread(() -> System.out.println("high"));

        System.out.println(low.getPriority());       // 5: same as its creator (main) ¦ 5: ඒක හදපු කෙනාගේ (main) ගාණමයි
        low.setPriority(Thread.MIN_PRIORITY);        // 1
        high.setPriority(Thread.MAX_PRIORITY);       // 10
        low.start(); high.start();
        // "high" is NOT guaranteed to print first: priority is only a hint ¦ "high" මුලින්ම print වෙයි කියලා සහතික නෑ: priority කියන්නේ hint එකක් විතරයි
    }
}`;
EXAMPLES["priority:4"] = R`
public class ThreadPriority {
    public static void main(String[] args) {
        for (int p = 1; p <= 10; p++) {
            Thread t = new Thread(() -> {
                Thread me = Thread.currentThread();
                System.out.println(me.getName() + " priority " + me.getPriority());
            }, "T" + p);
            t.setPriority(p);
            t.start();
        }
        // Run it twice: the order changes, and T10 is not reliably first ¦ දෙපාරක් run කරලා බලන්න: order එක වෙනස් වෙනවා, T10 හැමවෙලේම මුලට එන්නේ නෑ
    }
}`;

/* ───────────── Week 2 ───────────── */
EXAMPLES["race:2"] = R`
class Counter {
    private int count = 0;

    // only one thread at a time can be inside add() on this object ¦ මේ object එකේ add() ඇතුළේ එක පාරකට ඉන්න පුළුවන් එක thread එකකට විතරයි
    public synchronized void add(int value) {
        count += value;                  // read, add, write now happen as one step ¦ read, add, write දැන් එක step එකක් විදියට වෙන්නේ
    }
    public synchronized int getCount() { return count; }
}`;
EXAMPLES["race:3"] = R`
class Forms {
    private static int total;
    private int count;

    public synchronized void a() { count++; }          // instance method: locks this ¦ instance method එකක්: this එක lock කරනවා
    public static synchronized void b() { total++; }   // static method: locks Forms.class ¦ static method එකක්: Forms.class එක lock කරනවා

    private final Object lock = new Object();
    public void c() {
        synchronized (lock) { count++; }               // instance block: locks the object in brackets ¦ instance block එකක්: වරහන් ඇතුළේ තියෙන object එක lock කරනවා
    }
    public static void d() {
        synchronized (Forms.class) { total++; }        // static block: locks the class ¦ static block එකක්: class එක lock කරනවා
    }
}`;
EXAMPLES["race:4"] = R`
class Counter {
    private int count;
    public synchronized void add()      { count++; }
    public synchronized void subtract() { count--; }
}
public class OneLockPerObject {
    public static void main(String[] args) {
        Counter shared = new Counter();
        // A in add() and B in subtract() on the SAME object: B waits for A ¦ එකම object එකේ A ඉන්නේ add() එකේ, B ඉන්නේ subtract() එකේ: B ඉන්නේ A ඉවර වෙනකන්
        new Thread(shared::add).start();
        new Thread(shared::subtract).start();

        Counter c1 = new Counter(), c2 = new Counter();
        // different objects = different locks: these never block each other ¦ වෙනස් objects = වෙනස් locks: මේවා කවදාවත් එකිනෙකා block කරගන්නේ නෑ
        new Thread(c1::add).start();
        new Thread(c2::add).start();
    }
}`;
EXAMPLES["race:6"] = R`
class Account {
    private int balance;
    public void deposit(int amount) {
        System.out.println("checking the request...");   // not shared: no lock needed ¦ shared නෑ: lock එකක් ඕනේ නෑ
        synchronized (this) {
            balance += amount;                             // only the shared part is locked ¦ shared කොටස විතරයි lock කරලා තියෙන්නේ
        }
        System.out.println("sending a receipt...");       // runs freely again ¦ ආයෙත් නිදහසේ run වෙනවා
    }
}`;
EXAMPLES["race:7"] = R`
public class LostUpdates {
    static int count = 0;
    static void increment() { count++; }                  // add "synchronized" here to fix it ¦ මේක හදාගන්න මෙතනට "synchronized" දාන්න

    public static void main(String[] args) throws InterruptedException {
        Runnable job = () -> { for (int i = 0; i < 10_000; i++) increment(); };
        Thread a = new Thread(job), b = new Thread(job);
        a.start(); b.start();
        a.join(); b.join();
        // without synchronized: usually less than 20000 (lost updates) ¦ synchronized නැතුව: සාමාන්‍යයෙන් 20000 ට අඩුයි (lost updates)
        // with "static synchronized void increment()": always exactly 20000 ¦ "static synchronized void increment()" එක්ක: හැමවෙලේම හරියටම 20000
        System.out.println(count);
    }
}`;
EXAMPLES["race:8"] = R`
class Settings {
    private int volume;
    public synchronized void setVolume(int v) { volume = v; }
    // the getter needs synchronized too, or a reader may see an old value ¦ getter එකටත් synchronized ඕන, නැත්නම් reader කෙනෙක්ට පරණ value එකක් පේන්න පුළුවන්
    public synchronized int getVolume() { return volume; }
}`;
EXAMPLES["race:9"] = R`
class TicketCounter {
    private int available = 1;

    // check AND book in one synchronized method: nobody can slip in between ¦ check කරන එකයි book කරන එකයි එකම synchronized method එකේ: කාටවත් ඒ අතරට පනින්න බෑ
    public synchronized boolean book(String who) {
        if (available > 0) {
            available--;
            System.out.println(who + " got the ticket");
            return true;
        }
        System.out.println(who + ": sold out");
        return false;
    }
}`;
EXAMPLES["visibility:1"] = R`
public class Reentrant {
    public synchronized void outer() {
        System.out.println("in outer");
        inner();                          // same lock again: allowed, the counter goes to 2 ¦ ආයෙත් ඒ lock එකමයි: අවුලක් නෑ, counter එක 2 වෙනවා
    }
    public synchronized void inner() {
        System.out.println("in inner");   // no self-deadlock ¦ self-deadlock එකක් වෙන්නේ නෑ
    }                                     // leaving inner: counter 1; leaving outer: 0, lock released ¦ inner එකෙන් එළියට යද්දි: counter එක 1; outer එකෙන් එළියට යද්දි: 0, lock එක release වෙනවා
    public static void main(String[] args) { new Reentrant().outer(); }
}`;
EXAMPLES["visibility:4"] = R`
class Flags {
    private volatile boolean stopRequested;    // fine: one thread writes, others only read ¦ අවුලක් නෑ: එක thread එකයි write කරන්නේ, අනිත් ඒවා read විතරයි
    void stop() { stopRequested = true; }
    boolean shouldStop() { return stopRequested; }

    private volatile int count;
    void inc() { count++; }                     // STILL a race: read, add, write are separate ¦ තාමත් race එකක් තියෙනවා: read, add, write වෙන වෙනම වෙන්නේ
}`;
EXAMPLES["visibility:5"] = R`
import java.util.concurrent.atomic.AtomicInteger;

public class AtomicCounter {
    static final AtomicInteger count = new AtomicInteger();   // a counter with no lock ¦ lock එකක් නැති counter එකක්

    public static void main(String[] args) throws InterruptedException {
        Runnable job = () -> { for (int i = 0; i < 10_000; i++) count.incrementAndGet(); };   // atomic ++ ¦ atomic ++ එකක්
        Thread a = new Thread(job), b = new Thread(job);
        a.start(); b.start();
        a.join(); b.join();
        System.out.println(count.get());   // always 20000 ¦ හැමදාම 20000
    }
}`;
EXAMPLES["visibility:6"] = R`
public class Singleton {
    // volatile: nobody can see a half-built object ¦ volatile: කාටවත් බාගෙට හැදුණු object එකක් පේන්නේ නෑ
    private static volatile Singleton instance;

    private Singleton() {}

    public static Singleton getInstance() {
        if (instance == null) {                    // 1st check, no lock: fast once it exists ¦ පළවෙනි check එක, lock එකක් නෑ: හැදුණට පස්සේ fast
            synchronized (Singleton.class) {
                if (instance == null) {            // 2nd check: someone may have made it while we waited ¦ දෙවෙනි check එක: අපි බලන් ඉන්න අතරේ වෙන කෙනෙක් ඒක හදලා තියෙන්න පුළුවන්
                    instance = new Singleton();
                }
            }
        }
        return instance;
    }
}`;
EXAMPLES["visibility:7"] = R`
public class VolatileVariable {
    static volatile boolean running = true;   // remove volatile and the loop may never see the change ¦ volatile අයින් කළොත් loop එකට මේ වෙනස කවදාවත් නොපෙනෙන්න පුළුවන්

    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> {
            long n = 0;
            while (running) n++;
            System.out.println("stopped after " + n + " loops");
        });
        t.start();
        Thread.sleep(1000);
        running = false;                       // main's write is visible to t at once ¦ main එක write කරපු එක t ට එවෙලෙම පේනවා
    }
}`;
EXAMPLES["lockchoice:0"] = R`
class BadLocks {
    void a() {
        synchronized ("Alice") { }           // BAD: every "Alice" literal in the program is the same object ¦ වැරදියි: program එකේ තියෙන හැම "Alice" literal එකම එකම object එක
    }
    Integer id = 100;
    void b() {
        synchronized (id) { }                // BAD: Integers -128..127 are cached and shared ¦ වැරදියි: -128..127 Integers cache කරලා share වෙන්නේ
    }
}`;
EXAMPLES["lockchoice:1"] = R`
class Example {
    public final Object lock = new Object();     // BAD: public, so anyone can grab it ¦ වැරදියි: public නිසා ඕන කෙනෙක්ට මේක ගන්න පුළුවන්
    public void work() { synchronized (lock) { System.out.println("working"); } }
}
class Stranger {
    void annoy(Example e) throws InterruptedException {
        synchronized (e.lock) {
            Thread.sleep(60_000);                // Example.work() is now stuck for a minute ¦ Example.work() දැන් විනාඩියකට හිරවෙලා
        }
    }
}`;
EXAMPLES["lockchoice:2"] = R`
class SafeCounter {
    private final Object lock = new Object();   // private: only this class can lock it ¦ private: මේ class එකට විතරයි මේක lock කරන්න පුළුවන්
    private int count;

    public void increment() {
        synchronized (lock) { count++; }
    }
}`;
EXAMPLES["lockchoice:3"] = R`
class BankAccount {
    private final Object balanceLock = new Object();   // one lock per independent piece of data ¦ වෙන වෙනම තියෙන හැම data එකකටම එක lock එක ගානේ
    private final Object nameLock = new Object();
    private double balance;
    private String name;

    public void deposit(double amount) {
        synchronized (balanceLock) { balance += amount; }
    }
    public void rename(String newName) {
        synchronized (nameLock) { name = newName; }    // doesn't make deposits wait ¦ deposits වලට බලන් ඉන්න වෙන්නේ නෑ
    }
}`;
EXAMPLES["lockchoice:4"] = R`
class Shop {
    private final Object lock = new Object();
    private double balance;

    void pay(double amount) {
        synchronized (lock) {
            balance += amount;                   // fast, shared: inside the lock ¦ fast, shared: lock එක ඇතුළේ
        }
        sendEmailReceipt();                      // slow I/O (3 s): OUTSIDE the lock ¦ slow I/O (3 s): lock එකෙන් එළියේ
    }
    void sendEmailReceipt() { /* network call */ }
}`;
EXAMPLES["lockchoice:5"] = R`
import java.util.concurrent.*;
import java.util.concurrent.locks.*;

public class BeyondSynchronized {
    public static void main(String[] args) throws InterruptedException {
        ReadWriteLock rw = new ReentrantReadWriteLock();   // readers can share ¦ readers ලට share කරගන්න පුළුවන්
        ReentrantLock fair = new ReentrantLock(true);      // fair: waiting threads served in order ¦ fair: බලන් ඉන්න threads වලට පිළිවෙලට chance එක හම්බෙනවා
        if (fair.tryLock(5, TimeUnit.SECONDS)) {           // give up after 5 s instead of waiting forever ¦ දිගටම බලන් ඉන්නේ නැතුව 5 s කින් අතාරිනවා
            try { System.out.println("got it"); } finally { fair.unlock(); }
        }
        Semaphore spaces = new Semaphore(3);               // "up to 3 at a time" ¦ "එකපාරට උපරිම 3 යි"
    }
}`;
EXAMPLES["lockchoice:7"] = R`
import java.util.concurrent.Semaphore;

public class CarPark {
    static final Semaphore spaces = new Semaphore(3);      // exactly 3 cars inside at once ¦ එකපාරට ඇතුළේ කාර් 3 ක් විතරයි

    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            int car = i;
            new Thread(() -> {
                try {
                    spaces.acquire();                     // the 4th car waits here ¦ 4 වෙනි කාර් එක මෙතන බලන් ඉන්නවා
                    try {
                        System.out.println("car " + car + " parked");
                        Thread.sleep(1000);
                    } finally {
                        spaces.release();                 // leaving frees a space ¦ එළියට යද්දි ඉඩක් free වෙනවා
                    }
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }).start();
        }
    }
}`;

/* ───────────── Week 3 ───────────── */
EXAMPLES["states:5"] = R`
public class SleepVsWait {
    static final Object lock = new Object();

    static void sleeper() throws InterruptedException {
        synchronized (lock) {
            Thread.sleep(2000);          // KEEPS the lock: others are BLOCKED for 2 s ¦ lock එක තියාගන්නවා: අනිත් අය 2 s කට BLOCKED වෙනවා
        }
    }
    static void waiter() throws InterruptedException {
        synchronized (lock) {
            lock.wait(2000);             // RELEASES the lock while waiting: others can get in ¦ බලන් ඉන්න ගමන් lock එක RELEASE කරනවා: අනිත් අයට ඇතුළට එන්න පුළුවන්
        }
    }
}`;
EXAMPLES["states:6"] = R`
public class AfterNotify {
    static final Object lock = new Object();
    public static void main(String[] args) throws InterruptedException {
        Thread waiter = new Thread(() -> {
            synchronized (lock) {
                try { lock.wait(); } catch (InterruptedException e) { return; }
                System.out.println("got the lock back, carrying on");
            }
        });
        waiter.start();
        Thread.sleep(200);
        synchronized (lock) {
            lock.notify();
            Thread.sleep(100);
            // woken, but main still holds the lock: ¦ ඇහැරිලා, හැබැයි තාම lock එක තියෙන්නේ main ළඟ:
            System.out.println(waiter.getState());   // BLOCKED
        }                                            // now main leaves and the waiter wins the lock ¦ දැන් main අයින් වෙනවා, waiter ට lock එක හම්බෙනවා
    }
}`;
EXAMPLES["states:7"] = R`
public class ThreadLifeCycle {
    static final Object lock = new Object();
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> {
            try {
                Thread.sleep(2000);
                synchronized (lock) { lock.wait(); }
            } catch (InterruptedException e) { }
        });
        System.out.println(t.getState());   // NEW: made, not started ¦ NEW: හදලා විතරයි, තාම start කරලා නෑ
        t.start();
        System.out.println(t.getState());   // RUNNABLE
        Thread.sleep(500);
        System.out.println(t.getState());   // TIMED_WAITING: inside sleep(2000) ¦ TIMED_WAITING: sleep(2000) ඇතුළේ ඉන්නේ
        Thread.sleep(2000);
        System.out.println(t.getState());   // WAITING: inside lock.wait() ¦ WAITING: lock.wait() ඇතුළේ ඉන්නේ
        synchronized (lock) { lock.notify(); }
        t.join();
        System.out.println(t.getState());   // TERMINATED: run() is over, can never restart ¦ TERMINATED: run() ඉවරයි, ආයේ කවදාවත් restart කරන්න බෑ
    }
}`;
EXAMPLES["waitnotify:3"] = R`
class Box {
    private Integer item;

    public synchronized Integer take() throws InterruptedException {
        // while, not if: re-check after EVERY wake-up ¦ if නෙවෙයි, while: හැම ඇහැරීමකටම පස්සේ ආයේ check කරන්න
        while (item == null) {
            wait();          // may wake with no notify, or someone else took the item first ¦ notify නැතුවත් ඇහැරෙන්න පුළුවන්, නැත්නම් වෙන කෙනෙක් කලින් item එක අරන් ඇති
        }
        Integer x = item;
        item = null;
        notifyAll();
        return x;
    }
}`;
EXAMPLES["waitnotify:4"] = R`
public class WrongMonitor {
    public static void main(String[] args) throws InterruptedException {
        Object lock = new Object();
        try {
            lock.wait();                     // no lock held: throws IllegalMonitorStateException ¦ lock එක නැතුව: IllegalMonitorStateException එකක් throw වෙනවා
        } catch (IllegalMonitorStateException e) {
            System.out.println("must hold lock's monitor first");
        }
        synchronized (lock) {
            lock.wait(100);                  // correct: inside synchronized on the SAME object ¦ හරි: එකම object එකේ synchronized ඇතුළේ
        }
    }
}`;
EXAMPLES["waitnotify:6"] = R`
class Mailbox {
    private String slot;
    private boolean available = false;

    public synchronized void put(String value) throws InterruptedException {
        while (available) wait();     // full: producer waits ¦ full: producer බලන් ඉන්නවා
        slot = value;
        available = true;
        notifyAll();                  // wake the waiting consumers ¦ බලන් ඉන්න consumers ලව ඇහැරවන්න
    }
    public synchronized String get() throws InterruptedException {
        while (!available) wait();    // empty: consumer waits ¦ empty: consumer බලන් ඉන්නවා
        available = false;
        notifyAll();                  // wake the waiting producers ¦ බලන් ඉන්න producers ලව ඇහැරවන්න
        return slot;
    }
}`;
EXAMPLES["locks:0"] = R`
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

public class TryLockDemo {
    static final ReentrantLock lock = new ReentrantLock(true);   // true = fair, FIFO order ¦ true = fair, FIFO පිළිවෙළට

    static void work() throws InterruptedException {
        if (lock.tryLock(2, TimeUnit.SECONDS)) {                 // wait at most 2 s, then give up ¦ උපරිම 2 s බලන් ඉඳලා, අතාරිනවා
            try {
                System.out.println("got the lock");
            } finally {
                lock.unlock();
            }
        } else {
            System.out.println("busy, try later");               // synchronized can't do this ¦ synchronized වලින් මේක කරන්න බෑ
        }
    }
}`;
EXAMPLES["locks:1"] = R`
import java.util.concurrent.locks.ReentrantLock;

class Account {
    private final ReentrantLock lock = new ReentrantLock();
    private int balance;

    void withdraw(int amount) {
        lock.lock();
        try {
            if (amount > balance) throw new IllegalArgumentException("not enough");
            balance -= amount;
        } finally {
            lock.unlock();     // runs even when the exception is thrown ¦ exception එක throw වුණත් මේක run වෙනවා
        }
        // without finally, the exception would leave the lock held forever ¦ finally නැත්නම්, exception එක නිසා lock එක හැමදාටම හිරවෙලා තියෙයි
    }
}`;
EXAMPLES["locks:3"] = R`
import java.util.concurrent.locks.*;

class Mailbox {
    private final Lock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition();    // producers wait here ¦ producers ලා මෙතන බලන් ඉන්නවා
    private final Condition notEmpty = lock.newCondition();   // consumers wait here ¦ consumers ලා මෙතන බලන් ඉන්නවා
    private String slot;

    public void put(String v) throws InterruptedException {
        lock.lock();
        try {
            while (slot != null) notFull.await();
            slot = v;
            notEmpty.signal();        // wake a consumer only ¦ consumer කෙනෙක්ව විතරක් ඇහැරවන්න
        } finally { lock.unlock(); }
    }
    public String get() throws InterruptedException {
        lock.lock();
        try {
            while (slot == null) notEmpty.await();
            String v = slot;
            slot = null;
            notFull.signal();         // wake a producer only ¦ producer කෙනෙක්ව විතරක් ඇහැරවන්න
            return v;
        } finally { lock.unlock(); }
    }
}`;
EXAMPLES["locks:4"] = R`
import java.util.concurrent.*;

public class QueueDemo {
    public static void main(String[] args) {
        BlockingQueue<Integer> q = new ArrayBlockingQueue<>(5);   // no manual locking at all ¦ manual locking කොහෙත්ම ඕනේ නෑ

        new Thread(() -> {
            try { for (int i = 1; i <= 10; i++) q.put(i); }        // waits when 5 are queued ¦ queue එකේ 5 ක් පිරුණම බලන් ඉන්නවා
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }).start();

        new Thread(() -> {
            try { for (int i = 1; i <= 10; i++) System.out.println("took " + q.take()); }   // waits when empty ¦ empty වුණාම බලන් ඉන්නවා
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }).start();
    }
}`;
EXAMPLES["locks:5"] = R`
import java.util.concurrent.*;

public class QueueMethods {
    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<String> q = new ArrayBlockingQueue<>(1);
        q.put("a");                                     // fits ¦ ඉඩ තියෙනවා
        System.out.println(q.offer("b"));               // false at once: full ¦ එකපාරම false: full නිසා
        System.out.println(q.offer("b", 1, TimeUnit.SECONDS));   // waits 1 s, then false ¦ 1 s බලන් ඉඳලා, ඊට පස්සේ false
        System.out.println(q.take());                   // "a"
        System.out.println(q.poll());                   // null at once: empty ¦ එකපාරම null: empty නිසා
        // q.put(...) on a full queue / q.take() on an empty one would wait ¦ full queue එකකට q.put(...) / empty එකකින් q.take() කළොත් බලන් ඉන්න වෙනවා
    }
}`;
EXAMPLES["locks:7"] = R`
// One Condition for both sides (works, but wakes everyone): ¦ දෙපැත්තටම එක Condition එකක් (වැඩ කරනවා, හැබැයි හැමෝම ඇහැරෙනවා):
Condition changed = lock.newCondition();
//   put:  while (full)  changed.await();  ...  changed.signalAll();
//   get:  while (empty) changed.await();  ...  changed.signalAll();

// Two Conditions: each side wakes only the side that can move on ¦ Conditions දෙකක්: හැම පැත්තම ඇහැරවන්නේ ඉස්සරහට යන්න පුළුවන් පැත්ත විතරයි
Condition notFull = lock.newCondition(), notEmpty = lock.newCondition();
//   put:  while (full)  notFull.await();   ...  notEmpty.signal();
//   get:  while (empty) notEmpty.await();  ...  notFull.signal();`;
EXAMPLES["multislot:1"] = R`
class Buffer {
    private final int[] buffer = new int[3];
    private int putIndex = 0, takeIndex = 0, count = 0;

    public synchronized void put(int v) throws InterruptedException {
        while (count == buffer.length) wait();          // full ¦ පිරිලා
        buffer[putIndex] = v;
        putIndex = (putIndex + 1) % buffer.length;      // 0, 1, 2, then back to 0 ¦ 0, 1, 2, ඊට පස්සේ ආයේ 0 ට
        count++;
        notifyAll();
    }
    public synchronized int take() throws InterruptedException {
        while (count == 0) wait();                      // empty ¦ හිස්
        int v = buffer[takeIndex];
        takeIndex = (takeIndex + 1) % buffer.length;
        count--;
        notifyAll();
        return v;
    }
}`;
EXAMPLES["multislot:2"] = R`
class Buffer {
    private final java.util.LinkedList<Integer> items = new java.util.LinkedList<>();
    private int activeProducers;

    Buffer(int producers) { activeProducers = producers; }

    public synchronized void producerDone() {
        activeProducers--;
        notifyAll();                              // sleeping consumers re-check ¦ නිදාගෙන ඉන්න consumers ලා ආයේ check කරනවා
    }
    public synchronized Integer take() throws InterruptedException {
        while (items.isEmpty()) {
            if (activeProducers == 0) return null;  // nothing left and nobody making more: stop ¦ මුකුත් ඉතුරුත් නෑ, තව හදන කෙනෙකුත් නෑ: නවත්තන්න
            wait();
        }
        return items.removeFirst();
    }
}
// consumer: Integer x; while ((x = buf.take()) != null) process(x); ¦ consumer: null එනකම් අරන් process කරනවා`;

/* ───────────── Week 4–5 ───────────── */
EXAMPLES["rw:2"] = R`
import java.util.concurrent.locks.*;

class BankAccount {
    private final ReadWriteLock rw = new ReentrantReadWriteLock(true);
    private double balance;

    public double getBalance() {
        rw.readLock().lock();            // many readers can be inside together ¦ readers ලා ගොඩක් එකට ඇතුළේ ඉන්න පුළුවන්
        try { return balance; }
        finally { rw.readLock().unlock(); }
    }
    public void deposit(double amount) {
        rw.writeLock().lock();           // a writer is alone: no readers, no writers ¦ writer ඉන්නේ තනියම: readers ලත් නෑ, වෙන writers ලත් නෑ
        try { balance += amount; }
        finally { rw.writeLock().unlock(); }
    }
}`;
EXAMPLES["rw:4"] = R`
ReentrantReadWriteLock rw = new ReentrantReadWriteLock();

rw.readLock().lock();
// rw.writeLock().lock();   // NO: waits forever for its own read lock ¦ rw.writeLock().lock();   // එපා: තමන්ගෙම read lock එක වෙනුවෙන් හැමදාම බලන් ඉන්නවා
rw.readLock().unlock();     // release the read lock first ¦ මුලින්ම read lock එක release කරන්න
rw.writeLock().lock();      // then take the write lock ¦ ඊට පස්සේ write lock එක ගන්න
try { /* re-check the data, then write */ } finally { rw.writeLock().unlock(); }`;
EXAMPLES["semaphore:3"] = R`
import java.util.concurrent.*;

public class SemMethods {
    public static void main(String[] args) throws InterruptedException {
        Semaphore s = new Semaphore(3);
        s.acquire();                                          // 3 -> 2
        s.acquire(2);                                         // 2 -> 0, both at once ¦ 2 -> 0, දෙකම එකපාර
        System.out.println(s.tryAcquire());                   // false: none free, never waits ¦ false: එකක්වත් free නෑ, කවදාවත් බලන් ඉන්නේ නෑ
        System.out.println(s.tryAcquire(2, TimeUnit.SECONDS));   // waits up to 2 s, then false ¦ 2 s වෙනකම් බලන් ඉඳලා, ඊට පස්සේ false
        s.release(3);                                         // back to 3, never waits ¦ ආයේ 3 ට, කවදාවත් බලන් ඉන්නේ නෑ
        System.out.println(s.availablePermits());             // 3
    }
}`;
EXAMPLES["semaphore:4"] = R`
Semaphore sem = new Semaphore(2);

void useResource() throws InterruptedException {
    sem.acquire();                 // before try: if this fails we hold nothing to give back ¦ try එකට කලින්: මේක fail වුණොත් ආපහු දෙන්න මුකුත් අපි ළඟ නෑ
    try {
        print();                   // might throw ¦ throw වෙන්න පුළුවන්
    } finally {
        sem.release();             // the permit ALWAYS goes back ¦ permit එක කොහොමත් ආපහු යනවා
    }
}`;
EXAMPLES["semaphore:5"] = R`
void leaky(boolean bad) throws InterruptedException {
    sem.acquire();
    if (bad) return;               // BUG: returns without release(): one permit lost for good ¦ BUG: release() නැතුව return වෙනවා: එක permit එකක් සදහටම නැති වෙනවා
    sem.release();
}
void extra() {
    sem.release();                 // BUG: no acquire first: the count grows past N ¦ BUG: මුලින් acquire කරලා නෑ: count එක N පැනලා වැඩි වෙනවා
}
void mismatch() throws InterruptedException {
    sem.acquire(3);
    sem.release(1);                // BUG: 2 permits leak each time ¦ BUG: හැම සැරේම permits 2 ක් leak වෙනවා
}`;
EXAMPLES["semaphore:7"] = R`
import java.util.concurrent.Semaphore;

public class CarPark {
    static final Semaphore spaces = new Semaphore(5);

    public static void main(String[] args) {
        for (int i = 1; i <= 6; i++) {
            int car = i;
            new Thread(() -> {
                try {
                    spaces.acquire();              // car 6 waits here for a space ¦ car 6 මෙතන ඉඩක් එනකම් බලන් ඉන්නවා
                    try {
                        System.out.println("car " + car + " parked, free: " + spaces.availablePermits());
                        Thread.sleep(2000);         // parked ¦ park කරලා
                    } finally {
                        spaces.release();           // leaves: one space free again ¦ යනවා: ආයේ එක ඉඩක් free වෙනවා
                    }
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }).start();
        }
    }
}`;
EXAMPLES["semuse:0"] = R`
import java.util.concurrent.Semaphore;

class ConnectionPool {
    private final Semaphore permits = new Semaphore(10, true);   // at most 10 connections in use, fair ¦ උපරිම connections 10 ක් පාවිච්චියේ, fair

    String query(String sql) throws InterruptedException {
        permits.acquire();                    // the 11th caller waits here ¦ 11 වෙනි caller මෙතන බලන් ඉන්නවා
        try {
            return "result of " + sql;        // use one connection ¦ එක connection එකක් පාවිච්චි කරනවා
        } finally {
            permits.release();
        }
    }
}`;
EXAMPLES["semuse:1"] = R`
import java.util.concurrent.Semaphore;

public class Signal {
    static final Semaphore dataReady = new Semaphore(0);   // 0 permits: "not yet" ¦ 0 permits: "තාම නෑ"

    public static void main(String[] args) throws InterruptedException {
        new Thread(() -> {
            System.out.println("loading data...");
            dataReady.release();             // signal; remembered even if nobody waits yet ¦ signal එකක්; තාම කවුරුත් බලන් නොහිටියත් මතක තියාගන්නවා
        }).start();

        Thread.sleep(1000);                  // main arrives late on purpose ¦ main හිතලම පරක්කු වෙලා එනවා
        dataReady.acquire();                 // still passes: the permit is waiting ¦ ඒත් pass වෙනවා: permit එක බලන් ඉන්නවා
        System.out.println("data is ready");
    }
}`;
EXAMPLES["semuse:3"] = R`
Semaphore s = new Semaphore(1);
ReentrantLock lock = new ReentrantLock();

// Thread A: s.acquire();   Thread B: s.release();   // allowed: a semaphore has no owner ¦ Thread A: s.acquire();   Thread B: s.release();   // අවුලක් නෑ: semaphore එකකට owner කෙනෙක් නෑ
// Thread A: lock.lock();   Thread B: lock.unlock(); // IllegalMonitorStateException: only the owner unlocks ¦ Thread A: lock.lock();   Thread B: lock.unlock(); // IllegalMonitorStateException: owner ට විතරයි unlock කරන්න පුළුවන්

lock.lock(); lock.lock();       // fine: reentrant, count 2 ¦ අවුලක් නෑ: reentrant, count 2
lock.unlock(); lock.unlock();
s.acquire(); s.acquire();       // the 2nd call blocks forever: not reentrant ¦ 2 වෙනි call එක හැමදාම block වෙනවා: reentrant නෙවෙයි`;
EXAMPLES["semuse:4"] = R`
Semaphore unfair = new Semaphore(1);         // default: a newcomer may barge ahead ¦ default: අලුතින් එන කෙනෙක් ඉස්සරහට පනින්න පුළුවන්
Semaphore fair = new Semaphore(1, true);     // FIFO: first to wait, first served ¦ FIFO: මුලින්ම බලන් ඉන්න කෙනාට මුලින්ම හම්බෙනවා`;
EXAMPLES["semuse:5"] = R`
import java.util.concurrent.Semaphore;

public class Starve {
    static final Semaphore sem = new Semaphore(1);          // try new Semaphore(1, true) and compare ¦ new Semaphore(1, true) දාලා compare කරලා බලන්න
    static volatile boolean on = true;

    static Thread worker(String name, int workMs, int[] turns) {
        return new Thread(() -> {
            while (on) {
                try {
                    sem.acquire();
                    try { turns[0]++; Thread.sleep(workMs); } finally { sem.release(); }
                } catch (InterruptedException e) { return; }
            }
            System.out.println(name + " turns: " + turns[0]);
        });
    }
    public static void main(String[] args) throws InterruptedException {
        worker("fast", 1, new int[1]).start();
        worker("slow", 10, new int[1]).start();
        Thread.sleep(2000);
        on = false;              // unfair: fast gets far more turns than slow ¦ unfair: slow ට වඩා fast ට ගොඩක් වැඩිපුර වාර හම්බෙනවා
    }
}`;
EXAMPLES["sempc:1"] = R`
import java.util.*;
import java.util.concurrent.Semaphore;

class BoundedBuffer {
    private final Queue<Integer> items = new LinkedList<>();
    private final Semaphore empty = new Semaphore(5);   // free slots ¦ හිස් slots
    private final Semaphore full = new Semaphore(0);    // filled slots ¦ පිරුණු slots
    private final Semaphore mutex = new Semaphore(1);   // one thread at a time ¦ එක පාරට එක thread එකයි

    void produce(int item) throws InterruptedException {
        empty.acquire();          // wait for a free slot FIRST ¦ මුලින්ම හිස් slot එකක් එනකම් බලන් ඉන්නවා
        mutex.acquire();
        items.add(item);
        mutex.release();
        full.release();           // "an item is ready" ¦ "item එකක් ready"
    }
    int consume() throws InterruptedException {
        full.acquire();           // wait for an item ¦ item එකක් එනකම් බලන් ඉන්නවා
        mutex.acquire();
        int item = items.remove();
        mutex.release();
        empty.release();          // "a slot is free" ¦ "slot එකක් හිස්"
        return item;
    }
}`;
EXAMPLES["sempc:2"] = R`
void produceWRONG(int item) throws InterruptedException {
    mutex.acquire();              // took the buffer lock first... ¦ මුලින්ම buffer lock එක ගත්තා...
    empty.acquire();              // buffer full: sleeps HOLDING the mutex ¦ buffer full: mutex එක අල්ලගෙනම sleep වෙනවා
    items.add(item);              // no consumer can get the mutex to make space: deadlock ¦ ඉඩ හදන්න කිසිම consumer කෙනෙක්ට mutex එක ගන්න බෑ: deadlock
    mutex.release();
    full.release();
}`;
EXAMPLES["sempc:4"] = R`
Semaphore turnstile = new Semaphore(1, true);
Semaphore roomEmpty = new Semaphore(1);
Semaphore readerMutex = new Semaphore(1);
int activeReaders = 0;

void read() throws InterruptedException {
    turnstile.acquire(); turnstile.release();     // walk through: blocked if a writer is waiting ¦ හරහා යනවා: writer කෙනෙක් බලන් ඉන්නවා නම් block වෙනවා
    readerMutex.acquire();
    if (++activeReaders == 1) roomEmpty.acquire(); // first reader locks writers out ¦ පළවෙනි reader, writers ලාව එළියෙන් lock කරනවා
    readerMutex.release();

    System.out.println("reading");

    readerMutex.acquire();
    if (--activeReaders == 0) roomEmpty.release(); // last reader lets writers in ¦ අන්තිම reader, writers ලාට ඇතුළට එන්න දෙනවා
    readerMutex.release();
}
void write() throws InterruptedException {
    turnstile.acquire();                           // holds the gate: new readers queue behind ¦ gate එක අල්ලගෙන ඉන්නවා: අලුත් readers ලා පිටිපස්සෙන් queue වෙනවා
    roomEmpty.acquire();
    System.out.println("writing");
    roomEmpty.release();
    turnstile.release();
}`;
EXAMPLES["liveness:1"] = R`
public class Deadlock {
    static final Object lock1 = new Object(), lock2 = new Object();

    public static void main(String[] args) {
        new Thread(() -> {
            synchronized (lock1) {
                sleep(100);
                synchronized (lock2) { System.out.println("A done"); }   // waits for B's lock2 ¦ B ගේ lock2 එක එනකම් බලන් ඉන්නවා
            }
        }).start();
        new Thread(() -> {
            synchronized (lock2) {
                sleep(100);
                synchronized (lock1) { System.out.println("B done"); }   // waits for A's lock1 ¦ A ගේ lock1 එක එනකම් බලන් ඉන්නවා
            }
        }).start();
        // neither line ever prints: both threads BLOCKED forever ¦ එක line එකක්වත් කවදාවත් print වෙන්නේ නෑ: threads දෙකම හැමදාටම BLOCKED
    }
    static void sleep(int ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { } }
}`;
EXAMPLES["liveness:3"] = R`
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

boolean transfer(ReentrantLock a, ReentrantLock b) throws InterruptedException {
    if (a.tryLock(1, TimeUnit.SECONDS)) {
        try {
            if (b.tryLock(1, TimeUnit.SECONDS)) {      // 2nd lock didn't come? give up instead of waiting forever ¦ 2 වෙනි lock එක ආවේ නැද්ද? හැමදාම බලන් ඉන්නේ නැතුව අතාරිනවා
                try { return true; /* do the transfer */ }
                finally { b.unlock(); }
            }
        } finally {
            a.unlock();                               // release what we hold, so others can go on ¦ අපි අල්ලගෙන ඉන්න එක release කරනවා, එතකොට අනිත් අයට යන්න පුළුවන්
        }
    }
    return false;                                     // caller retries later ¦ caller පස්සේ ආයෙත් retry කරනවා
}`;
EXAMPLES["liveness:4"] = R`
class Philosopher implements Runnable {
    private final Object[] forks;
    private final int left, right;

    Philosopher(Object[] forks, int id) {
        this.forks = forks;
        left = id;
        right = (id + 1) % forks.length;
    }
    public void run() {
        int first = Math.min(left, right), second = Math.max(left, right);   // lower number first ¦ අඩු number එක මුලින්ම
        synchronized (forks[first]) {
            synchronized (forks[second]) {
                System.out.println("philosopher " + left + " eats");
            }
        }
        // philosopher 4 takes fork 0 before fork 4, so the circle can't close ¦ philosopher 4, fork 4 ට කලින් fork 0 ගන්නවා, එතකොට circle එක වැහෙන්නේ නෑ
    }
}`;
EXAMPLES["liveness:5"] = R`
class Account {
    final int id;
    int balance;
    Account(int id, int balance) { this.id = id; this.balance = balance; }
}

static void transfer(Account from, Account to, int amount) {
    // always lock the lower account number first, whichever way the money goes ¦ සල්ලි කොයි පැත්තට ගියත්, හැමවෙලේම අඩු account number එක මුලින්ම lock කරනවා
    Account first = from.id < to.id ? from : to;
    Account second = from.id < to.id ? to : from;
    synchronized (first) {
        synchronized (second) {
            from.balance -= amount;
            to.balance += amount;
        }
    }
}`;
EXAMPLES["liveness:6"] = R`
// Livelock: both are polite forever, nobody gets through ¦ Livelock: දෙන්නම හැමදාම ඉඩ දෙනවා, කවුරුත් එහාට යන්නේ නෑ
while (!done) {
    if (other.isMovingSameWay()) {
        stepAside();                                    // the other one also steps aside... ¦ අනිත් කෙනත් අයිනට වෙනවා...
        Thread.sleep(ThreadLocalRandom.current().nextInt(10, 100));   // fix: random back-off breaks the mirror ¦ fix එක: random back-off එකෙන් mirror එක කැඩෙනවා
        continue;
    }
    walkThrough();
    done = true;
}`;
EXAMPLES["liveness:7"] = R`
ReentrantLock unfair = new ReentrantLock();       // a thread can keep losing the race for it ¦ thread එකකට ඒක ගන්න තියෙන race එක දිගටම පරදින්න පුළුවන්
ReentrantLock fair = new ReentrantLock(true);     // FIFO: every waiting thread gets its turn ¦ FIFO: බලන් ඉන්න හැම thread එකකටම එයාගේ වාරේ එනවා
Semaphore fairSem = new Semaphore(3, true);       // same idea for semaphores ¦ semaphores වලටත් ඒ idea එකමයි`;

/* ───────────── Week 6–7 ───────────── */
EXAMPLES["pools:2"] = R`
import java.util.concurrent.*;

public class ExecuteVsSubmit {
    public static void main(String[] args) throws Exception {
        Executor plain = Executors.newFixedThreadPool(2);         // Executor: only execute() ¦ Executor: execute() විතරයි
        plain.execute(() -> System.out.println("fire and forget"));

        ExecutorService ex = Executors.newFixedThreadPool(2);     // ExecutorService: submit, shutdown, invokeAll... ¦ ExecutorService: submit, shutdown, invokeAll...
        Future<Integer> f = ex.submit(() -> 6 * 7);               // submit gives back a Future ¦ submit එකෙන් Future එකක් ආපහු දෙනවා
        System.out.println(f.get());                              // 42
        ex.shutdown();
        ((ExecutorService) plain).shutdown();
    }
}`;
EXAMPLES["pools:3"] = R`
ExecutorService pool = Executors.newFixedThreadPool(3);   // exactly 3 threads, unbounded queue ¦ හරියටම threads 3 යි, unbounded queue එකක්
for (int i = 1; i <= 1000; i++) {
    int n = i;
    pool.submit(() -> System.out.println("task " + n));   // 997 tasks wait in the queue ¦ tasks 997 ක් queue එකේ බලන් ඉන්නවා
}
pool.shutdown();
// risk: if tasks arrive faster than 3 threads finish them, the queue grows until memory runs out ¦ අවදානම: threads 3ක් ඉවර කරනවට වඩා වේගෙන් tasks ආවොත්, memory ඉවර වෙනකම්ම queue එක ලොකු වෙනවා`;
EXAMPLES["pools:4"] = R`
ExecutorService cached = Executors.newCachedThreadPool();
for (int i = 0; i < 5; i++) {
    cached.submit(() -> System.out.println(Thread.currentThread().getName()));
}
// a new thread whenever all are busy (no limit); idle threads die after 60 s ¦ ඔක්කොම busy වෙලාවට අලුත් thread එකක් හැදෙනවා (limit එකක් නෑ); idle threads 60 s වලින් නැති වෙනවා
cached.shutdown();`;
EXAMPLES["pools:5"] = R`
ExecutorService bank = Executors.newSingleThreadExecutor();   // one thread, FIFO order ¦ එක thread එකයි, FIFO order එකට
bank.submit(() -> System.out.println("1. deposit 100"));
bank.submit(() -> System.out.println("2. withdraw 50"));
bank.submit(() -> System.out.println("3. check balance"));
bank.shutdown();
// always prints 1, 2, 3: the order is kept with no extra locking ¦ හැමදාම 1, 2, 3 print වෙනවා: අමතර locking නැතුවම order එක රැකෙනවා`;
EXAMPLES["pools:6"] = R`
import java.util.concurrent.*;

public class Timers {
    public static void main(String[] args) throws InterruptedException {
        ScheduledExecutorService s = Executors.newScheduledThreadPool(2);
        s.schedule(() -> System.out.println("once, after 2 s"), 2, TimeUnit.SECONDS);   // run once later ¦ පස්සෙ එක පාරක් run වෙනවා
        s.scheduleAtFixedRate(() -> System.out.println("tick"), 0, 1, TimeUnit.SECONDS);   // every 1 s from each START ¦ හැම START එකකින්ම 1 s ගාණෙ
        s.scheduleWithFixedDelay(() -> System.out.println("tock"), 0, 1, TimeUnit.SECONDS); // 1 s after each END ¦ හැම END එකකටම 1 s පස්සෙ
        Thread.sleep(5000);
        s.shutdown();
    }
}`;
EXAMPLES["pools:7"] = R`
ExecutorService pool = Executors.newFixedThreadPool(4);
// ... submit tasks ...
pool.shutdown();                                   // no new tasks; queued ones still finish ¦ අලුත් tasks ගන්නෙ නෑ; queue එකේ තියෙන ඒවා ඉවර වෙනවා
try {
    if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {   // wait up to 30 s for them ¦ ඒවා වෙනුවෙන් 30 s වෙනකම් බලන් ඉන්නවා
        java.util.List<Runnable> never = pool.shutdownNow();   // interrupt running ones, get the unstarted ones back ¦ run වෙන ඒවා interrupt කරලා, පටන් ගත්තෙ නැති ඒවා ආපහු ගන්නවා
        System.out.println(never.size() + " tasks never started");
    }
} catch (InterruptedException e) {
    pool.shutdownNow();
    Thread.currentThread().interrupt();
}
// forget shutdown() and the pool's threads keep the JVM alive ¦ shutdown() අමතක කළොත් pool එකේ threads නිසා JVM එක දිගටම alive තියෙනවා`;
EXAMPLES["pools:8"] = R`
import java.util.concurrent.*;

public class Reuse {
    public static void main(String[] args) {
        ExecutorService pool = Executors.newFixedThreadPool(3);
        for (int e = 1; e <= 4; e++) {
            int emp = e;
            pool.execute(() -> System.out.println("employee " + emp + " on " + Thread.currentThread().getName()));
        }
        pool.shutdown();
        // employee 4 runs on a thread that already did a job (e.g. pool-1-thread-1): no 4th thread ¦ employee 4 run වෙන්නෙ කලින් job එකක් කරපු thread එකක (උදා: pool-1-thread-1): 4 වෙනි thread එකක් නෑ
    }
}`;
EXAMPLES["tpe:0"] = R`
import java.util.concurrent.*;

ThreadPoolExecutor pool = new ThreadPoolExecutor(
    2,                                   // core: kept alive even when idle ¦ core: idle වෙලා හිටියත් alive තියාගන්නවා
    4,                                   // max: never more threads than this ¦ max: මීට වඩා threads කවදාවත් හැදෙන්නෙ නෑ
    30, TimeUnit.SECONDS,                // keepAlive: idle extra threads die after 30 s ¦ keepAlive: idle වෙලා ඉන්න extra threads 30 s වලින් නැති වෙනවා
    new ArrayBlockingQueue<>(10),        // workQueue: up to 10 tasks wait here ¦ workQueue: මෙතන tasks 10ක් වෙනකම් බලන් ඉන්නවා
    Executors.defaultThreadFactory(),
    new ThreadPoolExecutor.AbortPolicy() // what to do when everything is full ¦ ඔක්කොම full වුණාම කරන්න ඕන දේ
);`;
EXAMPLES["tpe:1"] = R`
// core 2, max 4, queue of 2, slow tasks: ¦ core 2, max 4, queue එක 2යි, slow tasks:
// task 1, 2  -> start on the 2 core threads ¦ task 1, 2 -> core threads 2න් පටන් ගන්නවා
// task 3, 4  -> wait in the queue (not new threads yet!) ¦ task 3, 4 -> queue එකේ බලන් ඉන්නවා (තාම අලුත් threads නෑ!)
// task 5, 6  -> queue full, so extra threads 3 and 4 are made ¦ task 5, 6 -> queue එක full, ඒ නිසා extra threads 3 සහ 4 හැදෙනවා
// task 7     -> queue full AND max reached: rejected ¦ task 7 -> queue එකත් full, max එකටත් ඇවිත්: reject වෙනවා`;
EXAMPLES["tpe:3"] = R`
import java.util.concurrent.*;

public class Rejections {
    public static void main(String[] args) {
        ThreadPoolExecutor pool = new ThreadPoolExecutor(3, 3, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(100));
        int rejected = 0;
        for (int i = 1; i <= 200; i++) {
            try {
                pool.execute(() -> { try { Thread.sleep(1000); } catch (InterruptedException e) { } });
            } catch (RejectedExecutionException e) {
                rejected++;                  // 3 running + 100 queued = 103 fit ¦ 3ක් run වෙනවා + 100ක් queue එකේ = 103ක් ඉඩ තියෙනවා
            }
        }
        System.out.println("rejected: " + rejected);   // 97
        pool.shutdown();
    }
}`;
EXAMPLES["tpe:4"] = R`
new ThreadPoolExecutor.AbortPolicy();          // default: throws RejectedExecutionException ¦ default: RejectedExecutionException එක throw කරනවා
new ThreadPoolExecutor.CallerRunsPolicy();     // the submitting thread runs it: slows the producer down ¦ submit කරපු thread එකම ඒක run කරනවා: producer ව slow කරනවා
new ThreadPoolExecutor.DiscardPolicy();        // silently drops the new task ¦ අලුත් task එක සද්ද නැතුවම අතාරිනවා
new ThreadPoolExecutor.DiscardOldestPolicy();  // drops the oldest queued task, retries ¦ queue එකේ පරණම task එක අයින් කරලා, ආයෙ try කරනවා

ThreadPoolExecutor pool = new ThreadPoolExecutor(2, 2, 0, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(5), new ThreadPoolExecutor.CallerRunsPolicy());`;
EXAMPLES["tpe:5"] = R`
import java.util.concurrent.*;

class CustomThreadFactory implements ThreadFactory {
    private int n = 0;
    @Override
    public Thread newThread(Runnable r) {
        Thread t = new Thread(r, "Worker Thread-" + (++n));   // your own name ¦ ඔයාගෙම නම
        t.setPriority(Thread.MAX_PRIORITY);
        t.setDaemon(false);
        return t;
    }
}
// ExecutorService ex = Executors.newFixedThreadPool(3, new CustomThreadFactory()); ¦ pool එකට factory එක දෙන විදිය`;
EXAMPLES["tpe:6"] = R`
ThreadPoolExecutor pool = new ThreadPoolExecutor(2, 2, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<>());
pool.getQueue().add(() -> System.out.println("queued directly"));   // put straight into the queue ¦ කෙලින්ම queue එකට දානවා
pool.prestartAllCoreThreads();   // core threads start now and pick it up ¦ core threads දැන් start වෙලා ඒක ගන්නවා
pool.shutdown();`;
EXAMPLES["tpe:7"] = R`
ThreadPoolExecutor kitchen = new ThreadPoolExecutor(
    2, 4, 10, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(5),
    new ThreadPoolExecutor.DiscardOldestPolicy());
// room for 2 (core) + 5 (queue) + 2 (extra threads) = 9 orders ¦ orders 2 (core) + 5 (queue) + 2 (extra threads) = 9 කට ඉඩ තියෙනවා
// order 10: the oldest order still waiting in the queue is thrown away ¦ order 10: queue එකේ තාම බලන් ඉන්න පරණම order එක අයින් කරනවා`;
EXAMPLES["callable:0"] = R`
import java.util.concurrent.*;

public class RunnableVsCallable {
    public static void main(String[] args) throws Exception {
        ExecutorService ex = Executors.newFixedThreadPool(2);

        Runnable r = () -> System.out.println("no result");        // void run(), no checked exceptions ¦ void run(), checked exceptions නෑ
        Callable<Integer> c = () -> {                               // V call() throws Exception ¦ V call() එකෙන් Exception throw කරන්න පුළුවන්
            Thread.sleep(500);                                      // allowed: call() may throw ¦ පුළුවන්: call() එකට throw කරන්න අවසර තියෙනවා
            return 42;
        };
        ex.submit(r);
        Future<Integer> f = ex.submit(c);
        System.out.println(f.get());                                // 42
        ex.shutdown();
    }
}`;
EXAMPLES["callable:1"] = R`
import java.util.concurrent.*;

public class FutureMethods {
    public static void main(String[] args) throws Exception {
        ExecutorService ex = Executors.newSingleThreadExecutor();
        Future<String> f = ex.submit(() -> { Thread.sleep(3000); return "pizza"; });

        System.out.println(f.isDone());                       // false: still cooking ¦ false: තාම හදන ගමන්
        try {
            f.get(1, TimeUnit.SECONDS);                       // wait at most 1 s ¦ උපරිම 1 s ක් බලන් ඉන්නවා
        } catch (TimeoutException e) {
            System.out.println("not ready yet");
        }
        System.out.println(f.get());                          // blocks until done: pizza ¦ ඉවර වෙනකම් block වෙනවා: pizza
        ex.shutdown();
        // f.cancel(true) would interrupt it; then f.isCancelled() is true ¦ f.cancel(true) දැම්මොත් ඒක interrupt වෙනවා; එතකොට f.isCancelled() එක true
    }
}`;
EXAMPLES["callable:2"] = R`
import java.util.concurrent.*;

public class GetErrors {
    public static void main(String[] args) throws InterruptedException {
        ExecutorService ex = Executors.newSingleThreadExecutor();
        Future<Integer> f = ex.submit(() -> 10 / 0);          // the task throws ArithmeticException ¦ task එකෙන් ArithmeticException එකක් throw කරනවා
        try {
            f.get();
        } catch (ExecutionException e) {
            System.out.println("real error: " + e.getCause());   // getCause() = the original ArithmeticException ¦ getCause() = ඇත්තම ArithmeticException එක
        }
        ex.shutdown();
    }
}`;
EXAMPLES["callable:3"] = R`
// WRONG: get() right after submit(): main waits each time, nothing overlaps ¦ වැරදියි: submit() කළ ගමන් get(): main හැමපාරම බලන් ඉන්නවා, මුකුත් overlap වෙන්නේ නෑ
for (Callable<Integer> t : tasks) {
    int r = ex.submit(t).get();
}

// RIGHT: submit everything first, then collect ¦ හරි ක්‍රමේ: ඔක්කොම මුලින් submit කරලා, පස්සේ collect කරනවා
List<Future<Integer>> futures = new ArrayList<>();
for (Callable<Integer> t : tasks) futures.add(ex.submit(t));
doOtherWork();                                     // main is free meanwhile ¦ ඒ අතරේ main free
for (Future<Integer> f : futures) System.out.println(f.get());`;
EXAMPLES["callable:4"] = R`
import java.util.*;
import java.util.concurrent.*;

public class Batch {
    public static void main(String[] args) throws Exception {
        ExecutorService ex = Executors.newFixedThreadPool(3);
        List<Callable<Integer>> tasks = List.of(() -> 70, () -> 85, () -> 60);   // three student totals ¦ ළමයි තුන්දෙනෙක්ගේ totals

        List<Future<Integer>> results = ex.invokeAll(tasks);   // blocks until ALL are done ¦ ඔක්කොම ඉවර වෙනකම් block වෙනවා
        for (Future<Integer> f : results) System.out.println(f.get());   // same order as the tasks: 70 85 60 ¦ tasks තිබ්බ පිළිවෙලටම: 70 85 60
        ex.shutdown();
    }
}`;
EXAMPLES["callable:5"] = R`
import java.util.*;
import java.util.concurrent.*;

public class FirstAnswer {
    static Callable<String> search(String where, int ms) {
        return () -> { Thread.sleep(ms); return "Data found in " + where; };
    }
    public static void main(String[] args) throws Exception {
        ExecutorService ex = Executors.newFixedThreadPool(3);
        String r = ex.invokeAny(List.of(search("Database", 3000), search("Cache", 1000), search("WebService", 5000)));
        System.out.println(r);   // "Data found in Cache" after ~1 s; the others are cancelled ¦ ~1 s කට පස්සේ "Data found in Cache"; අනිත් ඒවා cancel වෙනවා
        ex.shutdown();
    }
}`;
EXAMPLES["callable:7"] = R`
import java.util.concurrent.*;

class SumCalculation implements Callable<Double> {
    public Double call() {
        double sum = 0;
        for (int i = 0; i <= 9; i++) sum += i;
        return sum;                                       // 45.0
    }
}
public class CallableMain {
    public static void main(String[] args) throws Exception {
        ExecutorService ex = Executors.newSingleThreadExecutor();
        Future<Double> future = ex.submit(new SumCalculation());
        System.out.println("Sum " + future.get());        // Sum 45.0
        ex.shutdown();
    }
}`;

/* ───────────── Week 8 ───────────── */
EXAMPLES["virtual:3"] = R`
Runnable task = () -> System.out.println("hi from " + Thread.currentThread());

Thread a = Thread.ofVirtual().start(task);                          // builder ¦ builder ක්‍රමේ
Thread b = Thread.ofVirtual().name("worker-", 0).start(task);       // named worker-0, worker-1, ... ¦ worker-0, worker-1, ... කියලා නම් දෙනවා
Thread c = Thread.startVirtualThread(task);                         // shortcut ¦ shortcut එක
ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor();   // one new virtual thread per task ¦ හැම task එකකටම අලුත් virtual thread එකක්
ex.submit(task);
ex.close();`;
EXAMPLES["virtual:4"] = R`
import java.util.concurrent.*;

public class TenThousand {
    public static void main(String[] args) {
        try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 10_000; i++) {
                ex.submit(() -> { Thread.sleep(1000); return null; });   // 10,000 sleeping threads: no problem ¦ sleep වෙලා ඉන්න threads 10,000 ක්: කිසි ප්‍රශ්නයක් නෑ
            }
        }   // end of the block: shuts down and waits for every task ¦ block එක ඉවරයි: shut down වෙලා හැම task එකක්ම ඉවර වෙනකම් බලන් ඉන්නවා
        System.out.println("all done in about 1 s");
    }
}`;
EXAMPLES["virtual:6"] = R`
import java.util.concurrent.locks.ReentrantLock;

class Cache {
    private final ReentrantLock lock = new ReentrantLock();

    // synchronized (this) { callDatabase(); }   // pinned: the virtual thread holds its carrier while it waits ¦ synchronized (this) { callDatabase(); }   // pinned: virtual thread එක බලන් ඉන්න අතරේ carrier එක අල්ලන් ඉන්නවා

    void refresh() throws InterruptedException {
        lock.lock();
        try {
            Thread.sleep(500);     // stands in for slow I/O; it can unmount here ¦ slow I/O එකක් වගේ; මෙතනදි unmount වෙන්න පුළුවන්
        } finally {
            lock.unlock();
        }
    }
}`;
EXAMPLES["virtual:8"] = R`
public class JoinVirtual {
    static int result;
    public static void main(String[] args) throws InterruptedException {
        Thread vt = Thread.ofVirtual().start(() -> result = 6 * 7);
        System.out.println(vt.isDaemon());   // true: always a daemon ¦ true: හැමවෙලේම daemon එකක්
        vt.join();                           // without this, main may print 0 or exit first ¦ මේක නැත්නම්, main එක 0 print කරන්න හරි කලින් exit වෙන්න හරි පුළුවන්
        System.out.println(result);          // 42
    }
}`;

/* ───────────── Java basics (Week 0) ───────────── */
EXAMPLES["b-classes:1"] = R`
public class Employee {
    private int id;                              // fields: the object's data ¦ fields: object එකේ data
    private String name;
    private double basicSalary;

    public Employee(int id, String name, double basicSalary) {   // constructor: class name, no return type ¦ constructor එක: class එකේ නම, return type එකක් නෑ
        this.id = id;
        this.name = name;
        this.basicSalary = basicSalary;
    }
    public double calculateSalary() { return basicSalary * 1.1; }   // a method: what it can do ¦ method එකක්: මේකට කරන්න පුළුවන් දේ
}
// Employee e = new Employee(1, "Karthik", 10000);   // the constructor runs once here ¦ Employee e = new Employee(1, "Karthik", 10000);   // මෙතනදී constructor එක එකපාරක් run වෙනවා`;
EXAMPLES["b-classes:2"] = R`
class Point {
    private int x;
    Point(int x) {
        this.x = x;      // this.x = the field, x = the parameter ¦ this.x = field එක, x = parameter එක
    }
}`;
EXAMPLES["b-classes:4"] = R`
class Counter {
    int count;               // one per object ¦ හැම object එකකටම එක ගානේ
    static int total;        // one for the whole class, shared ¦ මුළු class එකටම එකයි, හැමෝම share කරගන්නවා

    void inc() { count++; total++; }

    public static void main(String[] args) {
        Counter a = new Counter(), b = new Counter();
        a.inc(); b.inc(); b.inc();
        System.out.println(a.count + " " + b.count + " " + Counter.total);   // 1 2 3
    }
}`;
EXAMPLES["b-classes:6"] = R`
class Safe {
    private final Object lock = new Object();   // final: always the same lock object ¦ final: හැමදාම එකම lock object එක
    // lock = new Object();   // compile error: can't re-point a final field ¦ lock = new Object();   // compile error: final field එකක් වෙන එකකට point කරන්න බෑ
}`;
EXAMPLES["b-interfaces:1"] = R`
class MyThread extends Thread {
    @Override
    public void run() {                      // replaces Thread's run() ¦ Thread එකේ run() එක replace කරනවා
        System.out.println("my own run()");
    }
    // @Override public void Run() { }       // compile error: no Run() to override (typo caught) ¦ @Override public void Run() { }       // compile error: override කරන්න Run() එකක් නෑ (typo එක අහුවුණා)
}`;
EXAMPLES["b-interfaces:2"] = R`
class Report extends Document implements Runnable {   // one parent class + an interface ¦ එක parent class එකක් + interface එකක්
    @Override
    public void run() { System.out.println("printing the report"); }   // must provide run() ¦ run() එක අනිවාර්යයෙන්ම දෙන්න ඕනේ
}
// new Thread(new Report()).start();`;
EXAMPLES["b-interfaces:5"] = R`
class MyThread extends Thread {
    @Override public void run() { System.out.println("MyThread's run"); }
}
public class Poly {
    public static void main(String[] args) {
        Thread t = new MyThread();   // variable type Thread, real object MyThread ¦ variable type එක Thread, ඇත්ත object එක MyThread
        t.start();                   // runs MyThread's run(): the real class decides ¦ MyThread එකේ run() එක run වෙනවා: ඇත්ත class එක තමයි තීරණය කරන්නේ
    }
}`;
EXAMPLES["b-lambdas:0"] = R`
Runnable task = new Runnable() {             // a class with no name, made on the spot ¦ නමක් නැති class එකක්, එවෙලෙම හදපු
    @Override
    public void run() { System.out.println("anonymous"); }
};
new Thread(task).start();`;
EXAMPLES["b-lambdas:1"] = R`
Runnable one = () -> System.out.println("hi");   // no parameters -> one statement ¦ parameters නෑ -> එක statement එකයි
Runnable many = () -> {                           // several statements need { } ¦ statements කිහිපයක් තියෙනවා නම් { } ඕනේ
    System.out.println("step 1");
    System.out.println("step 2");
};
new Thread(one).start();
new Thread(many).start();`;
EXAMPLES["b-lambdas:3"] = R`
ExecutorService ex = Executors.newSingleThreadExecutor();
Future<Integer> f = ex.submit(() -> 6 * 7);              // returns a value: treated as a Callable ¦ value එකක් return කරනවා: Callable එකක් විදිහට ගන්නවා
ex.submit(() -> System.out.println("no value"));         // no value: treated as a Runnable ¦ value එකක් නෑ: Runnable එකක් විදිහට ගන්නවා
System.out.println(f.get());                             // 42
ex.shutdown();`;
EXAMPLES["b-lambdas:4"] = R`
for (int i = 0; i < 3; i++) {
    // new Thread(() -> System.out.println(i)).start();   // compile error: i keeps changing ¦ new Thread(() -> System.out.println(i)).start();   // compile error: i දිගටම වෙනස් වෙනවා
    final int n = i;                                       // a fresh copy that never changes ¦ කවදාවත් වෙනස් වෙන්නේ නැති අලුත් copy එකක්
    new Thread(() -> System.out.println(n)).start();
}`;
EXAMPLES["b-exceptions:0"] = R`
try {
    System.out.println("before");
    Thread.sleep(1000);                       // if this throws... ¦ මේකෙන් throw වුණොත්...
    System.out.println("after");              // ...this line is skipped ¦ ...මේ line එක skip වෙනවා
} catch (InterruptedException e) {
    System.out.println("woken early");        // ...and Java jumps here ¦ ...ඊටපස්සේ Java මෙතනට පනිනවා
}`;
EXAMPLES["b-exceptions:1"] = R`
void work() throws InterruptedException {     // checked: declare it (or catch it) ¦ checked: ඒක declare කරන්න (නැත්නම් catch කරන්න)
    Thread.sleep(100);
}
void check(int x) {
    if (x < 0) throw new IllegalStateException("negative");   // unchecked: no throws needed ¦ unchecked: throws ඕනේ නෑ
}`;
EXAMPLES["b-exceptions:2"] = R`
int test() {
    try {
        return 1;                              // even returning early... ¦ කලින් return වුණත්...
    } finally {
        System.out.println("finally runs");    // ...finally still runs first ¦ ...finally එක කොහොමත් මුලින් run වෙනවා
    }
}`;
EXAMPLES["b-exceptions:4"] = R`
Future<Integer> f = ex.submit(() -> { throw new IllegalStateException("bad data"); });
try {
    f.get();
} catch (ExecutionException e) {              // the task's exception arrives wrapped ¦ task එකේ exception එක එන්නේ wrap වෙලා
    System.out.println(e.getCause());         // java.lang.IllegalStateException: bad data
}`;
EXAMPLES["b-exceptions:5"] = R`
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    ex.submit(() -> System.out.println("task"));
}   // closed here automatically, even after an exception ¦ exception එකකින් පස්සේ වුණත් මෙතනදී ඉබේම close වෙනවා`;
EXAMPLES["b-generics:0"] = R`
BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(10);   // <> lets Java fill in Integer ¦ <> දැම්මම Java එකෙන්ම Integer එක fill කරගන්නවා
queue.offer(5);
// queue.offer("five");   // compile error: only Integers allowed ¦ queue.offer("five");   // compile error: Integers විතරයි දාන්න පුළුවන්`;
EXAMPLES["b-generics:1"] = R`
class Mailbox<T> {                       // T = whatever type you choose later ¦ T = පස්සේ තෝරගන්න ඕනෑම type එකක්
    private T item;
    public synchronized void put(T x) { item = x; }
    public synchronized T get() { return item; }
}
// Mailbox<String> m = new Mailbox<>(); m.put("hello");   // now only Strings ¦ Mailbox<String> m = new Mailbox<>(); m.put("hello");   // දැන් Strings විතරයි`;
EXAMPLES["b-generics:3"] = R`
java.util.List<Integer> nums = new java.util.ArrayList<>();
nums.add(7);                  // int 7 is boxed into an Integer for you ¦ int 7 ඔටෝම Integer එකක් විදියට box වෙනවා
int x = nums.get(0);          // and unboxed back to int ¦ ආපහු int එකක් විදියට unbox වෙනවා
Callable<Integer> c = () -> 42;   // returns an Integer, not an int ¦ return කරන්නේ int එකක් නෙවෙයි, Integer එකක්`;
EXAMPLES["b-generics:4"] = R`
Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b);        // true: both from the shared cache ¦ true: දෙකම shared cache එකෙන්
System.out.println(c == d);        // false: two different objects ¦ false: වෙනස් objects දෙකක්
System.out.println(c.equals(d));   // true: compare values with equals() ¦ true: values compare කරන්න equals() ගන්න`;
EXAMPLES["b-memory:1"] = R`
Counter a = new Counter();   // one object on the heap ¦ heap එකේ එක object එකක්
Counter b = a;               // a second reference to the SAME object ¦ ඒ object එකටම දෙවෙනි reference එකක්
b.count = 5;
System.out.println(a.count); // 5: a and b point at one object ¦ 5: a සහ b දෙකම පෙන්නන්නේ එකම object එකට`;
EXAMPLES["b-memory:2"] = R`
class Work {
    int shared;                              // a field two threads can reach: needs a lock ¦ threads දෙකකටම යන්න පුළුවන් field එකක්: lock එකක් ඕනේ
    void run() {
        int local = 0;                       // local, on this thread's stack: safe ¦ local, මේ thread එකේ stack එකේ: safe
        local++;
        synchronized (this) { shared++; }
    }
}`;

/* ───────────── Week 9 ───────────── */
EXAMPLES["vtdeep:3"] = R`
Runnable r = () -> System.out.println(Thread.currentThread());

Thread.startVirtualThread(r);                                  // 1. starts at once ¦ 1. එකපාරම start වෙනවා
Thread.ofVirtual().start(r);                                   // 2. starts at once ¦ 2. එකපාරම start වෙනවා
Thread t = Thread.ofVirtual().unstarted(r);                    // 3. only created... ¦ 3. හදලා විතරයි...
t.start();                                                     //    ...started here ¦ ...මෙතනදි start වෙන්නේ
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    ex.submit(r);                                              // 4. one new virtual thread per submit ¦ 4. හැම submit එකකටම අලුත් virtual thread එකක්
}
ThreadFactory f = Thread.ofVirtual().factory();                // 5. a ThreadFactory ¦ 5. ThreadFactory එකක්
f.newThread(r).start();                                        //    newThread only creates; start it yourself ¦ newThread එකෙන් හදනවා විතරයි; ඔයාම start කරන්න ඕනේ`;
EXAMPLES["vtdeep:5"] = R`
Thread a = Thread.startVirtualThread(() -> System.out.println("[" + Thread.currentThread().getName() + "]"));
// prints "[]": a virtual thread has no name by default ¦ "[]" print වෙයි: virtual thread එකකට default නමක් නැහැ

Thread b = Thread.ofVirtual().name("VT-1").start(() -> System.out.println(Thread.currentThread().getName()));
// prints "VT-1": named BEFORE it started ¦ "VT-1" print වෙයි: start වෙන්න කලින් නම දීලා තියෙන්නේ`;
EXAMPLES["vtdeep:6"] = R`
Thread.ofVirtual().start(() -> System.out.println(Thread.currentThread().isVirtual()));   // true
Thread.ofPlatform().name("Platform").start(() -> System.out.println(Thread.currentThread().isVirtual()));   // false
System.out.println(Thread.currentThread().isVirtual());   // false: main is a platform thread ¦ false: main කියන්නේ platform thread එකක්`;
EXAMPLES["vtdeep:8"] = R`
import java.util.*;
import java.util.concurrent.*;

public class Waves {
    static long time(ExecutorService ex) throws Exception {
        long t0 = System.currentTimeMillis();
        List<Future<?>> fs = new ArrayList<>();
        for (int i = 0; i < 24; i++) fs.add(ex.submit(() -> { Thread.sleep(250); return null; }));   // a 250 ms "API check" ¦ 250 ms "API check" එකක්
        for (Future<?> f : fs) f.get();
        ex.shutdown();
        return System.currentTimeMillis() - t0;
    }
    public static void main(String[] args) throws Exception {
        System.out.println(time(Executors.newFixedThreadPool(4)));            // ~1500: 6 waves of 4 ¦ ~1500: 4 බැගින් waves 6ක්
        System.out.println(time(Executors.newVirtualThreadPerTaskExecutor())); // ~250: all 24 wait together ¦ ~250: 24ම එකට wait වෙනවා
    }
}`;
EXAMPLES["vtdeep:9"] = R`
import java.util.concurrent.*;

public class Limited {
    static final Semaphore calls = new Semaphore(3);    // the service allows 3 calls at once ¦ service එක එකපාර calls 3කට ඉඩ දෙනවා

    static String check(int order) throws InterruptedException {
        calls.acquire();                                // before the try ¦ try එකට කලින්
        try {
            Thread.sleep(250);                          // the slow API call ¦ slow API call එක
            return "order " + order + " ok";
        } finally {
            calls.release();
        }
    }
    public static void main(String[] args) {
        try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 1; i <= 24; i++) { int n = i; ex.submit(() -> check(n)); }   // 24 threads, but only 3 calls at a time ¦ threads 24ක්, ඒත් එකපාර calls 3ක් විතරයි
        }   // ~2000 ms: 8 waves of 3 ¦ ~2000 ms: 3 බැගින් waves 8ක්
    }
}`;
EXAMPLES["latch:2"] = R`
CountDownLatch latch = new CountDownLatch(3);   // start at 3 ¦ 3න් පටන් ගන්නවා
latch.countDown();                              // 2, never waits ¦ 2, කවදාවත් wait වෙන්නේ නෑ
System.out.println(latch.getCount());          // 2
boolean opened = latch.await(5, TimeUnit.SECONDS);   // false if 5 s pass before 0 ¦ 0 වෙන්න කලින් 5 s ගියොත් false
// latch.await();                               // waits until 0 (returns at once if already 0) ¦ latch.await();                               // 0 වෙනකන් wait වෙනවා (දැනටමත් 0 නම් එකපාරම return වෙනවා)`;
EXAMPLES["latch:4"] = R`
for (int i = 0; i < 3; i++) {
    new Thread(() -> {
        try {
            doReview();                        // might throw ¦ throw වෙන්න පුළුවන්
        } finally {
            latch.countDown();                 // counts down even after an exception ¦ exception එකක් ආවත් count down වෙනවා
        }
    }).start();
}
latch.await();                                 // can't get stuck waiting for a crashed worker ¦ crash වුණ worker කෙනෙක් එනකම් බලාගෙන හිර වෙන්නෙ නෑ`;
EXAMPLES["latch:6"] = R`
import java.util.concurrent.CountDownLatch;

public class Race {
    public static void main(String[] args) throws InterruptedException {
        CountDownLatch ready = new CountDownLatch(5);   // official waits for 5 runners ¦ official දුවන 5 දෙනා එනකම් බලාගෙන ඉන්නවා
        CountDownLatch start = new CountDownLatch(1);   // the starting gun ¦ starting gun එක
        for (int i = 1; i <= 5; i++) {
            int r = i;
            new Thread(() -> {
                ready.countDown();                      // "I'm on the line" ¦ "මම line එකේ ඉන්නවා"
                try { start.await(); } catch (InterruptedException e) { return; }   // all wait for the gun ¦ හැමෝම gun එකට බලාගෙන ඉන්නවා
                System.out.println("runner " + r + " off!");
            }).start();
        }
        ready.await();                                  // everyone is ready ¦ හැමෝම ready
        start.countDown();                              // bang: all 5 go together ¦ bang: 5 දෙනාම එකට යනවා
    }
}`;
EXAMPLES["latch:7"] = R`
import java.util.concurrent.CountDownLatch;

public class Approval {
    public static void main(String[] args) {
        CountDownLatch reviews = new CountDownLatch(3);
        for (int i = 1; i <= 3; i++) {
            int emp = i;
            new Thread(() -> {
                try { Thread.sleep(1000); } catch (InterruptedException e) { }
                System.out.println("employee " + emp + " reviewed");
                reviews.countDown();
            }).start();
        }
        new Thread(() -> {
            try {
                reviews.await();                 // the manager waits for all 3 reviews ¦ manager reviews 3ම එනකම් බලාගෙන ඉන්නවා
                System.out.println("Approved the project");
            } catch (InterruptedException e) { }
        }).start();
    }
}`;
EXAMPLES["latch:8"] = R`
ExecutorService pool = Executors.newFixedThreadPool(3);
CountDownLatch done = new CountDownLatch(10);
for (int i = 0; i < 10; i++) {
    pool.submit(() -> {
        try { work(); } finally { done.countDown(); }   // an event, not the thread ending ¦ මේක event එකක්, thread එක ඉවර වෙන එක නෙවෙයි
    });
}
done.await();        // works even though the pool threads never end ¦ pool threads කවදාවත් ඉවර නොවුණත් වැඩ කරනවා
pool.shutdown();`;
EXAMPLES["barrier:2"] = R`
import java.util.concurrent.*;

public class Rounds {
    public static void main(String[] args) {
        CyclicBarrier barrier = new CyclicBarrier(3,
            () -> System.out.println("round done (by " + Thread.currentThread().getName() + ")"));   // run by the LAST to arrive ¦ අන්තිමටම එන කෙනා තමයි මේක run කරන්නෙ
        for (int i = 1; i <= 3; i++) {
            new Thread(() -> {
                try {
                    for (int round = 1; round <= 3; round++) {
                        Thread.sleep((long) (Math.random() * 500));   // do this round's part ¦ මේ round එකේ කොටස කරනවා
                        barrier.await();                             // wait for the other two ¦ අනිත් දෙන්නා එනකම් බලාගෙන ඉන්නවා
                    }
                } catch (InterruptedException | BrokenBarrierException e) { }
            }, "W" + i).start();
        }
        // "round done" prints 3 times: once per round ¦ "round done" 3 පාරක් print වෙනවා: එක round එකකට එක පාර ගානෙ
    }
}`;
EXAMPLES["barrier:3"] = R`
int i = barrier.await();             // party 3: first to arrive gets 2, the last gets 0 ¦ party 3: මුලින්ම එන කෙනාට 2, අන්තිමට එන කෙනාට 0
if (i == 0) System.out.println("I was last in");
barrier.getParties();                // 3
barrier.getNumberWaiting();          // how many are waiting right now ¦ දැනට කී දෙනෙක් බලාගෙන ඉන්නවද
barrier.await(5, TimeUnit.SECONDS);  // TimeoutException if not everyone comes ¦ හැමෝම ආවෙ නැත්නම් TimeoutException`;
EXAMPLES["barrier:4"] = R`
CyclicBarrier line = new CyclicBarrier(3);       // one barrier, used 4 times ¦ එක barrier එකක්, 4 පාරක් පාවිච්චි කරනවා
Runnable racer = () -> {
    try {
        line.await();                             // 1: line up at the start ¦ 1: පටන් ගන්න තැන පෝලිමේ ඉන්නවා
        for (int lap = 1; lap <= 3; lap++) {
            Thread.sleep(300);
            line.await();                         // 2, 3, 4: end of each lap; it resets itself ¦ 2, 3, 4: හැම lap එකක්ම අවසානෙදි; ඒක ඉබේම reset වෙනවා
        }
    } catch (InterruptedException | BrokenBarrierException e) { }
};`;
EXAMPLES["barrier:5"] = R`
try {
    barrier.await(2, TimeUnit.SECONDS);
} catch (TimeoutException e) {
    System.out.println("I timed out: the barrier is now broken");   // ¦ මට time out වුණා: දැන් barrier එක කැඩිලා
} catch (BrokenBarrierException e) {
    System.out.println("someone else broke it: don't use half a round");   // ¦ වෙන කෙනෙක් කැඩුවා: බාගෙට ඉවර වුණු round එකක data පාවිච්චි කරන්න එපා
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
}
// barrier.isBroken() is true until barrier.reset() ¦ barrier.reset() කරනකම් barrier.isBroken() එක true`;
EXAMPLES["phaser:3"] = R`
Phaser p = new Phaser(1);      // 1 party: main itself ¦ 1 party: main එකමයි
for (int i = 0; i < 3; i++) {
    p.register();              // register BEFORE starting the worker ¦ worker එක start කරන්න කලින් register කරන්න
    new Thread(() -> {
        System.out.println("phase " + p.getPhase());
        p.arriveAndDeregister();
    }).start();
}
p.arriveAndDeregister();       // main leaves too ¦ main එකත් අයින් වෙනවා`;
EXAMPLES["phaser:4"] = R`
p.arrive();                    // "I'm here", don't wait (just report progress) ¦ "මම ආවා", බලාගෙන ඉන්න එපා (progress එක report කරනවා විතරයි)
p.arriveAndAwaitAdvance();     // like barrier.await(): wait for the others ¦ barrier.await() වගේ: අනිත් අය එනකම් බලාගෙන ඉන්නවා
p.arriveAndDeregister();       // arrive and leave for good ¦ ඇවිත් සම්පූර්ණයෙන්ම අයින් වෙනවා
System.out.println(p.getPhase() + " " + p.getRegisteredParties() + " " + p.getUnarrivedParties());`;
EXAMPLES["phaser:5"] = R`
Phaser p = new Phaser(3) {
    @Override
    protected boolean onAdvance(int phase, int registeredParties) {
        System.out.println("phase " + phase + " finished");
        return phase >= 2 || registeredParties == 0;     // true = terminate after phase 2 ¦ true = phase 2 න් පස්සෙ terminate වෙනවා
    }
};`;
EXAMPLES["phaser:6"] = R`
import java.util.concurrent.Phaser;

public class Team {
    public static void main(String[] args) {
        Phaser p = new Phaser(3);
        for (String w : new String[] { "A", "B", "C" }) {
            new Thread(() -> {
                p.arriveAndAwaitAdvance();                  // phase 0: all three ¦ phase 0: තුන්දෙනාම
                if (w.equals("C")) { p.arriveAndDeregister(); return; }   // C leaves after phase 1's work ¦ phase 1 එකේ වැඩෙන් පස්සෙ C අයින් වෙනවා
                p.arriveAndAwaitAdvance();                  // phase 1: A, B (C already left) ¦ phase 1: A, B (C දැනටමත් අයින් වෙලා)
                p.arriveAndDeregister();                    // phase 2: A and B leave, parties reach 0 ¦ phase 2: A සහ B අයින් වෙනවා, parties 0 වෙනවා
            }).start();
        }
    }
}`;
EXAMPLES["phaser:7"] = R`
phaser.register();
new Thread(() -> {
    try {
        doRiskyWork();             // might throw ¦ throw වෙන්න පුළුවන්
        phaser.arriveAndAwaitAdvance();
    } finally {
        phaser.arriveAndDeregister();   // the phase never gets stuck waiting for us ¦ අපි එනකම් බලාගෙන phase එක කවදාවත් හිර වෙන්නෙ නෑ
    }
}).start();`;
EXAMPLES["phaser:10"] = R`
import java.util.concurrent.Phaser;

public class GroupProject {
    public static void main(String[] args) {
        Phaser p = new Phaser(4);
        for (int s = 1; s <= 4; s++) {
            int id = s;
            new Thread(() -> {
                System.out.println("student " + id + " collects data");
                p.arriveAndAwaitAdvance();                 // nobody prepares slides early ¦ කවුරුත් කලින් slides හදන්නෙ නෑ
                System.out.println("student " + id + " prepares slides");
                p.arriveAndAwaitAdvance();
                if (id == 1) { p.arriveAndDeregister(); return; }   // student 1 leaves the group ¦ student 1 group එකෙන් අයින් වෙනවා
                System.out.println("student " + id + " presents");
                p.arriveAndDeregister();                   // last one out: parties 0, phaser ends ¦ අන්තිමටම යන කෙනා: parties 0, phaser එක ඉවරයි
            }).start();
        }
    }
}`;
EXAMPLES["exchanger:2"] = R`
import java.util.concurrent.*;

public class Swap {
    public static void main(String[] args) {
        Exchanger<String> ex = new Exchanger<>();
        new Thread(() -> {
            try { System.out.println("A got " + ex.exchange("card A")); }   // waits for a partner ¦ partner කෙනෙක් එනකම් බලාගෙන ඉන්නවා
            catch (InterruptedException e) { }
        }).start();
        new Thread(() -> {
            try { System.out.println("B got " + ex.exchange("card B", 5, TimeUnit.SECONDS)); }   // or TimeoutException after 5 s ¦ නැත්නම් 5 s වලින් පස්සේ TimeoutException එනවා
            catch (InterruptedException | TimeoutException e) { }
        }).start();
        // prints: A got card B / B got card A ¦ print වෙන්නේ: A got card B / B got card A
    }
}`;
EXAMPLES["exchanger:5"] = R`
List<Integer> buffer = new ArrayList<>();
while (true) {
    for (int i = 0; i < 10; i++) buffer.add(i);
    // exchanger.exchange(buffer);          // BUG: throws away the list that comes back ¦ exchanger.exchange(buffer);          // BUG: ආපහු එන list එක අතහැරලා දානවා
    buffer = exchanger.exchange(buffer);    // FIX: keep the empty list we got back ¦ FIX: ආපහු ලැබුණු empty list එක තියාගන්නවා
}`;
EXAMPLES["exchanger:9"] = R`
import java.util.concurrent.Exchanger;

public class Packages {
    public static void main(String[] args) {
        Exchanger<String> ex = new Exchanger<>();       // <> avoids the unchecked warning ¦ <> දැම්මම unchecked warning එක එන්නේ නෑ
        new Thread(() -> {
            try { System.out.println("Worker 1 received " + ex.exchange("Package B")); } catch (InterruptedException e) { }
        }).start();
        new Thread(() -> {
            try { System.out.println("Worker 2 received " + ex.exchange("Package A")); } catch (InterruptedException e) { }
        }).start();
        // Worker 1 received Package A, Worker 2 received Package B ¦ Worker 1 ට Package A ලැබුණා, Worker 2 ට Package B ලැබුණා
    }
}`;

/* ───────────── Week 10 ───────────── */
EXAMPLES["chm:0"] = R`
import java.util.*;

public class NotSafe {
    public static void main(String[] args) throws InterruptedException {
        List<Integer> list = new ArrayList<>();          // not thread-safe ¦ thread-safe නෑ
        Runnable add = () -> { for (int i = 0; i < 10_000; i++) list.add(i); };
        Thread a = new Thread(add), b = new Thread(add);
        a.start(); b.start(); a.join(); b.join();
        System.out.println(list.size());                 // often less than 20000, or an exception ¦ ගොඩක් වෙලාවට 20000 ට වඩා අඩුයි, නැත්නම් exception එකක් එනවා
    }
}`;
EXAMPLES["chm:1"] = R`
Map<String, Integer> map = new ConcurrentHashMap<>();
// each call is safe, but the three together are not: ¦ හැම call එකම safe වුණාට, තුනම එකට safe නෑ:
if (!map.containsKey("count")) map.put("count", 0);
map.put("count", map.get("count") + 1);   // two threads read 5, both write 6 ¦ thread දෙකම 5 කියවලා, දෙකම 6 ලියනවා`;
EXAMPLES["chm:2"] = R`
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
map.merge("count", 1, Integer::sum);                     // best for counters: one atomic call ¦ counters වලට හොඳම මේක: එක atomic call එකයි
map.putIfAbsent("users", 0);                             // adds only if missing ¦ නැත්නම් විතරක් add කරනවා
map.compute("count", (k, v) -> v == null ? 1 : v + 1);   // handles the missing key itself ¦ නැති key එක එයාම handle කරගන්නවා
map.computeIfPresent("count", (k, v) -> v + 1);          // only if it's there ¦ තියෙනවා නම් විතරයි
System.out.println(map);`;
EXAMPLES["chm:5"] = R`
ConcurrentHashMap<String, UserSession> sessions = new ConcurrentHashMap<>();

void login(String userId) {
    UserSession old = sessions.putIfAbsent(userId, new UserSession(userId));
    if (old != null) throw new IllegalStateException("already logged in");   // checked and added in one step ¦ check කරන එකයි add කරන එකයි එකම step එකෙන් වෙනවා
}
void touch(String userId) {
    sessions.computeIfPresent(userId, (id, s) -> { s.touch(); return s; });  // no other thread can change it meanwhile ¦ ඒ අතරේ වෙන කිසිම thread එකකට මේක වෙනස් කරන්න බෑ
}`;
EXAMPLES["chm:6"] = R`
ConcurrentHashMap<String, String> m = new ConcurrentHashMap<>();
// m.put("k", null);        // NullPointerException: no null values (or keys) ¦ m.put("k", null);        // NullPointerException: null values (හෝ keys) බෑ
System.out.println(m.get("missing"));   // null always means "not there" ¦ null කියන්නේ හැමවෙලේම "එතන නෑ" කියන එක
System.out.println(m.size());           // only an estimate while others write ¦ අනිත් අය write කරන ගමන් ඉද්දි මේක estimate එකක් විතරයි`;
EXAMPLES["chm:7"] = R`
ConcurrentHashMap<String, Integer> m = new ConcurrentHashMap<>();
// m.compute("count", (k, v) -> v + 1);     // NullPointerException: v is null the first time ¦ m.compute("count", (k, v) -> v + 1);     // NullPointerException: පළවෙනි පාර v එක null නිසා
m.putIfAbsent("count", 0);                  // the notes' way: make sure it exists first ¦ notes වල විදියට: මුලින්ම ඒක තියෙනවා කියලා confirm කරගන්නවා
m.compute("count", (k, v) -> v + 1);
m.merge("count", 1, Integer::sum);          // simpler: merge handles a missing key ¦ ඊට වඩා ලේසියි: නැති key එක merge එකෙන්ම handle කරනවා`;
EXAMPLES["chm:8"] = R`
ConcurrentHashMap<String, Integer> m = new ConcurrentHashMap<>(Map.of("a", 1, "b", 2));
for (String k : m.keySet()) {
    m.put("c", 3);              // changing it mid-loop: no ConcurrentModificationException ¦ loop එක මැදදි වෙනස් කළත් ConcurrentModificationException එන්නේ නෑ
    System.out.println(k);      // "c" may or may not show up in this loop ¦ මේ loop එකේදි "c" පේන්නත් පුළුවන්, නොපේන්නත් පුළුවන්
}`;
EXAMPLES["cqueues:3"] = R`
ConcurrentLinkedQueue<String> q = new ConcurrentLinkedQueue<>();
q.offer("event");                       // lock-free, never waits ¦ lock-free, කවදාවත් බලාගෙන ඉන්නේ නෑ
while (running) {
    String e = q.poll();                // null when empty: there is no take() ¦ empty නම් null: මෙතන take() නෑ
    if (e == null) { Thread.sleep(10); continue; }   // so the consumer loops and sleeps ¦ ඒ නිසා consumer එක loop වෙවී sleep වෙනවා
    System.out.println(e);
}`;
EXAMPLES["cqueues:5"] = R`
ArrayBlockingQueue<Integer> q = new ArrayBlockingQueue<>(1);
q.add(1);
System.out.println(q.offer(2));   // false ¦ false
// q.add(2);                      // IllegalStateException: Queue full ¦ q.add(2);                      // IllegalStateException: Queue එක full
System.out.println(q.peek());     // 1, not removed ¦ 1, අයින් වෙන්නේ නෑ
q.poll();
System.out.println(q.poll());     // null on empty ¦ empty නම් null
// q.remove(); q.element();       // NoSuchElementException on empty ¦ q.remove(); q.element();       // empty නම් NoSuchElementException`;
EXAMPLES["cqueues:7"] = R`
import java.util.concurrent.*;

public class Kitchen {
    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<String> orders = new ArrayBlockingQueue<>(20);   // at most 20 waiting orders ¦ උපරිම waiting orders 20 යි
        Thread.ofVirtual().start(() -> {
            try {
                while (true) System.out.println("cooking " + orders.take());   // waits cheaply: unmounts while empty ¦ ලේසියෙන්ම බලන් ඉන්නවා: empty වෙලා ඉන්නකොට unmount වෙනවා
            } catch (InterruptedException e) { }
        });
        for (int i = 1; i <= 50; i++) orders.put("order " + i);   // operators wait when 20 are queued ¦ 20 ක් queue එකේ තියෙනකොට operators ලා බලන් ඉන්නවා
        Thread.sleep(500);
    }
}`;
EXAMPLES["cow:4"] = R`
CopyOnWriteArrayList<String> list = new CopyOnWriteArrayList<>(List.of("a", "b"));
list.add("c");              // copies the whole array ¦ මුළු array එකම copy කරනවා
list.set(0, "x");           // another full copy ¦ තවත් සම්පූර්ණ copy එකක්
System.out.println(list.get(0));   // reads take no lock ¦ read කරන්න lock එකක් ඕනෙ නෑ
Iterator<String> it = list.iterator();
it.next();
// it.remove();             // UnsupportedOperationException ¦ UnsupportedOperationException`;
EXAMPLES["cow:5"] = R`
import java.util.concurrent.CopyOnWriteArrayList;

public class Catalog {
    public static void main(String[] args) {
        CopyOnWriteArrayList<String> books = new CopyOnWriteArrayList<>();
        books.add("Dune"); books.add("Emma"); books.add("Ulysses");
        for (String b : books) {          // the loop holds a snapshot of 3 books ¦ මේ loop එක තියාගෙන ඉන්නේ books 3 ක snapshot එකක්
            books.add("New book");        // no exception, and not seen by this loop ¦ exception එකක් නෑ, ඒ වගේම මේ loop එකට පේන්නෙත් නෑ
            System.out.println(b);
        }
        System.out.println(books.size()); // 6: the next print shows them ¦ 6: ඊළඟ print එකේදි ඒවා පෙන්නනවා
    }
}`;
