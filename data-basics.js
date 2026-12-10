/* Java basics: the Java the concurrency weeks lean on, shown in the "Java basics" tab before Week 1.
   Appended to LESSONS and DRILL (never inserted) so the Sinhala paths of existing items keep their numbers.
   These points are not taught on the slides, so they are marked extra; src points to where the course first USES each idea. */
WEEKS.W0 = "Java basics · before concurrency";

LESSONS.push(
{ id: "b-classes", wk: "W0", title: "Classes, objects, fields and constructors",
  img: "b1-blueprint", cap: R`A class is the blueprint; objects are the houses built from it. Each house has its own rooms (fields), but they all follow one plan.`,
  prompt: "Flat vector illustration of an architect's blueprint on a table, with three small identical houses built from it in different colors standing behind. White background, navy and teal palette. Completely wordless: no text, no letters.",
  key: R`A **class** describes data (fields) and behaviour (methods). «new» builds an **object** from it, and the **constructor** fills in its starting values.`,
  anchors: ["class = blueprint", "new → object", "this = the current object", "static = shared by the class"],
  slides: "E7-03 P2-14 I1-07",
  pts: [
    { k: "idea", extra: true, src: "E7-03", t: R`A class is a plan, an object is a thing built from the plan. «class Employee» describes every employee; «new Employee(1, "Karthik", 10000, 20)» makes one real employee in memory.` },
    { k: "java", extra: true, src: "E7-03", t: R`Fields hold the object's data («private double basicSalary;»). Methods are what it can do («calculateSalary()»). A constructor has the class's name and no return type, and runs once when «new» is called.` },
    { k: "java", extra: true, src: "I1-07", t: R`«this» means "the object this code is running on". «this.name = name;» copies the parameter into the field of the same name.` },
    { k: "java", extra: true, src: "P2-14", t: R`Access modifiers: «private» = only this class can touch it · «public» = anyone can. Concurrency code keeps shared data «private» so every access goes through methods you can lock.` },
    { k: "java", extra: true, src: "P2-15", t: R`«static» belongs to the **class**, not to one object: one «static int totalCount» is shared by every object. Instance fields (no «static») exist once per object.` },
    { k: "pic", extra: true, src: "P2-15", t: R`Why it matters later: a «synchronized» instance method locks **one object**, a «static synchronized» method locks the **whole class**. You can only follow that if you know instance vs static.` },
    { k: "java", lv: "lx", extra: true, src: "P2-35", t: R`«final» on a field means it is assigned once and never re-pointed: «private final Object lock = new Object();». That is why lock objects are «private final».` },
    { k: "chk", extra: true, src: "P2-15", q: R`«Counter c1 = new Counter(); Counter c2 = new Counter();» Each Counter has «int count» and «static int total». How many «count» variables and how many «total» variables exist?`, a: R`Two «count» variables (one per object) and only one «total» (static, shared by the class).` }
  ] },

{ id: "b-interfaces", wk: "W0", title: "Inheritance, interfaces and @Override",
  img: "b2-contract", cap: R`An interface is a job contract: "whoever signs must be able to do run()". A class can sign many contracts but has only one parent.`,
  prompt: "Flat vector illustration of a person signing a simple contract on a desk while a parent and child figure stand on the other side, symbolising inheritance. White background, navy and teal palette. Completely wordless: no text, no letters on the paper.",
  key: R`«extends» = inherit from **one** parent class. «implements» = promise to provide an interface's methods (you may implement **many**). «@Override» replaces a parent's or interface's method.`,
  anchors: ["extends: one parent only", "implements: many interfaces", "@Override run()", "Runnable is an interface"],
  slides: "I1-02 I1-04 P2-03 P2-04",
  pts: [
    { k: "idea", extra: true, src: "I1-02", t: R`Inheritance lets a class reuse another: «class MyThread extends Thread» gets everything a Thread has, then changes the parts it needs.` },
    { k: "java", extra: true, src: "I1-02", t: R`«@Override public void run() {…}» replaces the parent's «run()». The annotation asks the compiler to check you really are overriding (a typo like «Run()» would then be an error).` },
    { k: "java", extra: true, src: "I1-04", t: R`An [[interface]] lists methods without bodies. «Runnable» has one method: «void run()». «class MyRunnable implements Runnable» must provide «run()».` },
    { k: "trap", extra: true, src: "P2-04", t: R`Java allows only **one** parent class but **many** interfaces. A class that already «extends Employee» cannot also extend «Thread», but it can still «implements Runnable». That is the main reason Runnable is preferred.` },
    { k: "java", lv: "lx", extra: true, src: "N5-19", t: R`Interfaces you will meet: «Runnable» (run), «Callable<V>» (call), «Executor» / «ExecutorService», «Lock», «BlockingQueue<E>», «ThreadFactory». You program to the interface and pick a class later («ExecutorService ex = Executors.newFixedThreadPool(3)»).` },
    { k: "pic", extra: true, src: "P2-03", t: R`Polymorphism: a «Thread» variable can hold a «MyThread» object, and calling «start()» runs **MyThread's** «run()». The object's real class decides which method runs.` },
    { dup: true, k: "chk", extra: true, src: "P2-04", q: R`«class Report extends Document» needs to run on its own thread. Can it «extends Thread»? What should it do?`, a: R`No, Java allows only one superclass and it already extends Document. It should «implements Runnable» and be passed to «new Thread(report)».` }
  ] },

{ id: "b-lambdas", wk: "W0", title: "Anonymous classes and lambdas",
  img: "b3-sticky-note", cap: R`A named class is a printed manual; a lambda is a sticky note with the one instruction you need right now.`,
  prompt: "Flat vector illustration comparing a thick printed manual on the left with a single small sticky note on the right, a hand placing the sticky note onto a machine. White background, navy and teal palette. Completely wordless: no text, no letters, blank note.",
  key: R`An anonymous class writes a one-off class inline. A lambda «() -> {…}» is the short form for an interface with **one** method, such as Runnable or Callable.`,
  anchors: ["new Runnable() {…}", "() -> {…}", "one-method interface", "effectively final"],
  slides: "I1-03 I1-04 I1-05 P2-03",
  pts: [
    { k: "java", extra: true, src: "I1-03", t: R`Anonymous class: «Runnable task = new Runnable() { public void run() { … } };» defines and creates a nameless class in one go. Handy for small, one-time jobs.` },
    { k: "java", extra: true, src: "I1-04", t: R`[[lambda|lambda]]: «Runnable task = () -> System.out.println("hi");». «()» is the parameter list (none), «->» means "does", the right side is the body. Use «{ }» for several statements.` },
    { k: "idea", extra: true, src: "I1-05", t: R`Lambdas work only for a **functional interface**: an interface with exactly one abstract method. Runnable («run») and Callable («call») qualify, so both can be lambdas.` },
    { k: "java", extra: true, src: "N5-19", t: R`A lambda that returns a value becomes a Callable: «executor.submit(() -> 6 * 7)» returns a «Future<Integer>». A lambda body without a return value is treated as a Runnable.` },
    { k: "trap", lv: "lx", extra: true, src: "P2-06", t: R`Lambdas can only use local variables that are **effectively final** (never reassigned). That is why loops copy the counter first: «final int n = i; new Thread(() -> print(n)).start();».` },
    { dup: true, k: "chk", extra: true, src: "P2-05", q: R`Why does this not compile? «for (int i = 0; i < 3; i++) new Thread(() -> System.out.println(i)).start();»`, a: R`«i» changes on every loop step, so it is not effectively final. Copy it first: «int n = i;» and print «n» inside the lambda.` }
  ] },

{ id: "b-exceptions", wk: "W0", title: "Exceptions: try, catch, finally and throws",
  img: "b4-safety-net", cap: R`try is the trapeze act, catch is the safety net, and finally is the crew that always tidies the ring afterwards, fall or no fall.`,
  prompt: "Flat vector illustration of a circus trapeze artist above a large safety net, with a stagehand sweeping the ring below. White background, navy and teal palette. Completely wordless: no text, no letters.",
  key: R`Code that can fail goes in «try». «catch» handles a specific exception. «finally» **always** runs, which is why unlocks and releases go there. Checked exceptions must be caught or declared with «throws».`,
  anchors: ["checked vs unchecked", "finally always runs", "throws InterruptedException", "getCause()"],
  slides: "I1-03 I1-08 L3-48 E7-09 V8-05",
  pts: [
    { k: "java", extra: true, src: "I1-08", t: R`«try { Thread.sleep(1000); } catch (InterruptedException e) { … }». If something in «try» throws, Java jumps to the matching «catch» and skips the rest of the «try».` },
    { k: "java", extra: true, src: "I1-08", t: R`**Checked** exceptions (like «InterruptedException», «ExecutionException») must be caught or declared: «void work() throws InterruptedException». **Unchecked** ones («RuntimeException», «IllegalStateException», «NullPointerException») don't have to be.` },
    { k: "java", extra: true, src: "L3-17", t: R`«finally { … }» runs whether the «try» finished normally, threw, or returned early. That is why every «lock.unlock()» and «sem.release()» lives in «finally».` },
    { k: "trap", extra: true, src: "L3-48", t: R`An empty «catch» or one that only prints hides the problem. For «InterruptedException» call «Thread.currentThread().interrupt();» to keep the signal.` },
    { k: "java", lv: "lx", extra: true, src: "E7-09", t: R`Wrapping: an exception thrown inside a task comes back from «future.get()» wrapped in «ExecutionException». «e.getCause()» gives the original one.` },
    { k: "java", lv: "lx", extra: true, src: "V8-05", t: R`try-with-resources: «try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) { … }» closes the resource automatically at the end of the block, even after an exception.` },
    { k: "chk", extra: true, src: "L3-17", q: R`«lock.lock(); doWork(); lock.unlock();» What goes wrong if «doWork()» throws, and how do you fix it?`, a: R`«unlock()» is skipped, so the lock stays held forever and every other thread blocks. Fix: «lock.lock(); try { doWork(); } finally { lock.unlock(); }».` }
  ] },

{ id: "b-generics", wk: "W0", title: "Generics, collections and wrapper types",
  img: "b5-labelled-boxes", cap: R`Generics are labels on storage boxes: a box marked "Integer" only takes Integers, so you never pull out a surprise.`,
  prompt: "Flat vector illustration of a shelf of storage boxes, each box with a different simple shape icon on its label (circle, square, triangle) and matching items going into the right boxes. White background, navy and teal palette. Completely wordless: no text, no letters.",
  key: R`«List<Integer>» means "a list that only holds Integers". Collections («ArrayList», «ArrayDeque», «HashMap») store objects, so primitives are boxed: «int» ↔ «Integer».`,
  anchors: ["List<T> · Queue<T> · Map<K,V>", "<> diamond", "int vs Integer", "== vs equals"],
  slides: "L3-15 L3-28 N5-19 P2-20 Q2-14",
  pts: [
    { k: "java", extra: true, src: "L3-15", t: R`Generics put the element type in angle brackets: «BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(10);». The empty «<>» (diamond) lets Java fill in «Integer» for you.` },
    { k: "java", extra: true, src: "L3-28", t: R`A class can be generic too: «class MultiSlotMailbox<T>» works for any type «T»; «MultiSlotMailbox<String>» then only accepts Strings.` },
    { k: "java", extra: true, src: "Q2-14", t: R`Collections you will see: · «List» / «ArrayList»: ordered, index-based · «Queue» / «ArrayDeque» / «LinkedList»: add at the back, remove from the front · «Map» / «HashMap»: key → value. None of these are thread-safe on their own.` },
    { k: "java", extra: true, src: "N5-19", t: R`Collections hold objects, so primitives get wrapper classes: «int» → «Integer», «double» → «Double», «boolean» → «Boolean». Java converts automatically (autoboxing). «Callable<Integer>» returns an «Integer», not an «int».` },
    { k: "trap", extra: true, src: "P2-20", t: R`«==» compares **references** (same object?), «equals()» compares **values**. «Integer» −128…127 are cached, so «==» seems to work for small numbers and then fails for 128. The same caching is why locking on an Integer or String literal is dangerous.` },
    { dup: true, k: "chk", extra: true, src: "P2-20", q: R`«Integer a = 127, b = 127; Integer c = 128, d = 128;» What do «a == b» and «c == d» print?`, a: R`«true» then «false». 127 comes from the shared Integer cache (same object); 128 creates two different objects. Use «equals()» to compare values.` }
  ] },

{ id: "b-memory", wk: "W0", title: "Stack, heap and references",
  img: "b6-desks-cabinet", cap: R`Each worker (thread) has a private desk (stack) for scratch work; the office filing cabinet (heap) is shared by everyone.`,
  prompt: "Flat vector illustration of three office workers each at their own small desk with notes, all walking to one big shared filing cabinet in the middle of the room. White background, navy and teal palette. Completely wordless: no text, no letters.",
  key: R`Local variables live on a thread's **own stack**. Objects live on the **shared heap**. Two threads holding a reference to the same object are sharing it, and that sharing is where races come from.`,
  anchors: ["stack: one per thread", "heap: shared", "variables hold references", "local = safe, shared = guard it"],
  slides: "Q2-01 P2-13 P2-18",
  pts: [
    { k: "pic", extra: true, src: "I1-01", t: R`Every thread gets its own [[stack]]: its method calls and local variables. All threads in a program share one [[heap]], where every object made with «new» lives.` },
    { k: "java", extra: true, src: "P2-13", t: R`A variable of a class type holds a **reference** (an address), not the object. «Counter a = new Counter(); Counter b = a;» gives one object and two references to it.` },
    { k: "idea", extra: true, src: "P2-13", t: R`Rule of thumb: local primitives and objects nobody else can reach are safe. Fields of an object two threads can reach (or «static» fields) are **shared** and need synchronization.` },
    { k: "java", lv: "lx", extra: true, src: "P2-18", t: R`Each CPU core may also cache heap values, so one thread can miss another's write. That is the **visibility** problem that «synchronized» and «volatile» solve in Week 2.` },
    { k: "chk", extra: true, src: "P2-13", q: R`Two threads both run «void work() { int n = 0; n++; counter.count++; }» on the same «counter» object. Which variable can race?`, a: R`Only «counter.count»: the Counter object is on the shared heap. «n» is a local on each thread's own stack, so each thread has its own copy.` }
  ] }
);

DRILL.push(
  { topic: "b-classes", src: "E7-03", see: "E7-03", own: true, q: R`What is the difference between a class and an object?`, a: R`A class is the blueprint (fields + methods). An object is one instance built from it with «new», with its own copy of the instance fields.` },
  { topic: "b-classes", src: "P2-15", see: "P2-15", own: true, q: R`What does «static» mean on a field or method?`, a: R`It belongs to the class, not to any one object: one shared copy. Static methods can be called as «ClassName.method()» without an object, and a «static synchronized» method locks the class.` },
  { topic: "b-classes", src: "I1-07", see: "I1-07", own: true, q: R`In a constructor, why write «this.name = name;»?`, a: R`The parameter «name» hides the field «name». «this.name» refers to the object's field, so the line copies the parameter into the field.` },
  { topic: "b-interfaces", src: "P2-04", see: "P2-04", own: true, q: R`Difference between «extends» and «implements»?`, a: R`«extends» inherits from one parent class (code and fields come with it). «implements» promises to provide an interface's methods; a class may implement many interfaces.` },
  { topic: "b-interfaces", src: "I1-02", see: "I1-02", own: true, q: R`What does «@Override» do, and what happens if you write «public void Run()» in a Thread subclass?`, a: R`It tells the compiler you mean to replace an inherited method. With «Run()» (capital R) and «@Override», compilation fails because no such method exists to override; without the annotation it quietly becomes a new method and «start()» runs the empty original «run()».` },
  { topic: "b-lambdas", src: "I1-04", see: "I1-04", own: true, q: R`Rewrite as a lambda:

«Runnable r = new Runnable() {»
«    public void run() { System.out.println("Hello"); }»
«};»`, a: R`«Runnable r = () -> System.out.println("Hello");»` },
  { topic: "b-lambdas", src: "N5-19", see: "N5-19", own: true, q: R`Why can both Runnable and Callable be written as lambdas, but not a class like Thread?`, a: R`A lambda needs a functional interface: an interface with exactly one abstract method. Runnable («run») and Callable («call») are; Thread is a class, so you pass a lambda to its constructor instead.` },
  { topic: "b-exceptions", src: "I1-08", see: "I1-08", own: true, q: R`Is «InterruptedException» checked or unchecked, and what does that force you to do?`, a: R`Checked. Any call that can throw it («sleep», «join», «wait», «take», «acquire») must be inside a «try/catch» or in a method that declares «throws InterruptedException».` },
  { topic: "b-exceptions", src: "L3-17", see: "L3-17", own: true, q: R`A method has «try { return 5; } finally { System.out.println("done"); }». Is "done" printed?`, a: R`Yes. «finally» runs even when the «try» block returns, right before the method actually returns 5.` },
  { topic: "b-generics", src: "L3-15", see: "L3-15", own: true, q: R`What does «BlockingQueue<Integer> q = new ArrayBlockingQueue<>(5);» declare?`, a: R`A variable of the interface type «BlockingQueue» that only holds Integers, pointing to an «ArrayBlockingQueue» with room for 5. The «<>» lets Java infer «Integer».` },
  { topic: "b-generics", src: "P2-20", see: "P2-20", own: true, q: R`Why compare two Strings with «equals()» rather than «==»?`, a: R`«==» checks whether both references point to the same object; «equals()» checks whether the text is the same. Two equal strings built at runtime are often different objects.` },
  { topic: "b-memory", src: "P2-13", see: "P2-13", own: true, q: R`Which lives on the shared heap and which on a thread's own stack: a local «int i», the object from «new ArrayList<>()», and the reference variable «list» declared inside a method?`, a: R`«i» and the reference «list» are locals, so they are on the thread's stack. The ArrayList object itself is on the shared heap; if another thread gets that reference, the list is shared.` }
);

Object.assign(WORDS, {
  "interface": { d: R`A named list of methods without bodies. A class that «implements» it promises to provide them. A class can implement many interfaces.`, sym: "interface Runnable { void run(); }", src: "I1-04" },
  "lambda": { d: R`A short way to write a one-method object: «() -> doWork()». Works for interfaces with exactly one method, such as Runnable and Callable.`, sym: "() -> { … }", src: "I1-04" },
  "checked exception": { d: R`An exception the compiler makes you handle: catch it or declare it with «throws». «InterruptedException» is one.`, src: "I1-08" },
  "generics": { d: R`Type parameters in angle brackets, like «List<Integer>», that say what a class or collection holds.`, sym: "List<Integer>", src: "L3-15" },
  "heap": { d: R`The memory area where all objects live. Shared by every thread, so objects there can be raced on.`, src: "P2-13" },
  "stack": { d: R`Each thread's private memory for its method calls and local variables. Other threads can't see it.`, src: "I1-01" }
});
