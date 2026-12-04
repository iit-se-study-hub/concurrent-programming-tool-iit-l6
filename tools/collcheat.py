"""Concurrent collections cheat sheet (Week 10). Run: python -I tools/collcheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *

S = Sheet("Concurrent collections cheat sheet", "Week 10: ConcurrentHashMap, blocking vs lock-free queues, CopyOnWriteArrayList")

S.section("Why not ArrayList / HashMap?")
S.row([S.card(None, [
          ("p", "`ArrayList`, `HashMap`, `LinkedList` aren't thread-safe: lost updates, corrupted insides (old HashMaps could loop forever while resizing), `ConcurrentModificationException` while iterating. `Collections.synchronizedMap` and `Hashtable` use **one lock** for everything, so all threads queue.")],
          fill=PANELS[0], edge=None)])

S.section("ConcurrentHashMap")
S.row([S.card("Atomic updates, never get-then-put", [
          ("code", ["// ✗ check-then-act: two threads read 5, both write 6",
                    "map.put(\"count\", map.get(\"count\") + 1);",
                    "",
                    "map.merge(\"count\", 1, Integer::sum);           // best for counters",
                    "map.putIfAbsent(k, v);                           // returns old value or null",
                    "map.compute(k, (key, v) -> v == null ? 1 : v + 1);",
                    "map.computeIfPresent(k, (key, v) -> v + 1);"])]),
       S.card("Inside (Java 8+)", [("b", [
          "Reads take **no lock** (volatile reads).",
          "Write into an empty bucket: **CAS**. Into a busy bucket: lock only that bucket's head.",
          "Chains of 8+ turn into small trees; resizing is shared by helper threads."], PUR)])], [1.35, 1])
S.row([S.card(None, [("b", [
          "No `null` keys or values (`NullPointerException`): `get()` returning null means \"absent\".",
          "`compute(k, (k, v) -> v + 1)` throws NPE if the key is missing; `merge` handles that for you.",
          "`size()` is an estimate while others write. Iteration is **weakly consistent**: never throws CME, may or may not show changes."], ORG)])])

S.section("ArrayBlockingQueue vs ConcurrentLinkedQueue")
S.row([S.card(None, [("table", ["", "ArrayBlockingQueue", "ConcurrentLinkedQueue"], [
          ["size", "**bounded**, fixed circular array", "**unbounded**, linked nodes"],
          ["locking", "one `ReentrantLock` + Conditions `notEmpty`, `notFull`", "lock-free: CAS on head and tail, retry on conflict"],
          ["full / empty", "`put` / `take` **block**", "never blocks; `poll()` returns null"],
          ["backpressure", "yes: fast producers wait", "no: can grow until `OutOfMemoryError`"],
          ["`size()`", "exact", "walks the list, O(n), approximate"],
          ["good for", "producer-consumer with limits", "very high-rate events, logs"]], [0.8, 1.5, 1.5])])])
S.row([S.card("Queue method pairs", [("table", ["", "returns special value", "throws", "blocks", "times out"], [
          ["insert", "`offer(e)` → false", "`add(e)`", "`put(e)`", "`offer(e, 1, SECONDS)`"],
          ["remove", "`poll()` → null", "`remove()`", "`take()`", "`poll(1, SECONDS)`"],
          ["look", "`peek()` → null", "`element()`", "–", "–"]], [0.6, 1.3, 0.8, 0.7, 1.4]),
          ("note", "Blocking a virtual thread on `take()` is cheap: it unmounts. In a ThreadPoolExecutor, a bounded queue fills so the pool grows to max; an unbounded one never does.")])])

S.section("CopyOnWriteArrayList")
S.row([S.card(None, [
          ("p", "**Write:** take the lock → copy the whole array → change the copy → publish it with one volatile write. **Read:** grab the current array, no lock."),
          ("b", ["Iterators see a fixed **snapshot**: no CME, but no later changes either. Iterator `remove()` throws `UnsupportedOperationException`.",
                 "Every `add` / `set` / `remove` is O(n) and briefly doubles memory: only for **read-mostly** lists (listeners, config, a library catalogue)."], PUR)]),
       S.card("Choosing", [("kv", [
          ("shared map", "`ConcurrentHashMap`"),
          ("producer-consumer with limits", "`ArrayBlockingQueue`"),
          ("very high-rate events", "`ConcurrentLinkedQueue`"),
          ("read-mostly list", "`CopyOnWriteArrayList`")], 230)])])

S.watch(["Separate `get` then `put` is a race even on a ConcurrentHashMap.",
         "Don't use CopyOnWriteArrayList for write-heavy lists.",
         "Don't trust `size()` to be exact; don't store `null`.",
         "Don't ignore `InterruptedException` from blocking queues."])
S.footer(["merge()", " for counters     ", "ABQ", " bounded + blocks     ", "CLQ", " unbounded + lock-free     ", "COW", " read-mostly"])
S.save(sys.argv[1])
