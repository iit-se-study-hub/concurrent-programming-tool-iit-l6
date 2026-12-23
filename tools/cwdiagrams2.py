"""CW tab pictures, second batch, part 1: diagrams drawn entirely in code.
Run: python cwdiagrams2.py <out_dir>   (part 2, with picture tiles, is cwtiles.py)"""
import sys, os
sys.path.insert(0, r"C:\Users\Administrator\.claude\skills\explainer-diagrams\scripts")
from diagram_lib import *
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def save(p, n): print(p.save(os.path.join(out, n + ".png")))

# ---------- late penalties ----------
p = Pic()
p.title("What handing in late costs", "Deadline: 13:00 on 6 January 2027")
cols = [(40, 420, GRNS, GRN, "Before the deadline"), (440, 840, ORGS, ORG, "Up to 24 h / 1 working day late"), (860, 1240, REDS, RED, "Later than that")]
for x0, x1, bg, col, h in cols:
    p.box((x0, 170, x1, 590), bg, col, 3, 16); p.t(((x0 + x1) / 2, 205), h, B(21), col)
for x, s in [(430, "13:00, 6 Jan"), (850, "24 hours later")]:
    p.d.line((x, 130, x, 600), fill=INK, width=4); p.chip(x, 125, s, B(19), INK, "white", INK, 12, 38, 2)
p.t((230, 300), "Your full mark", B(30), INK)
p.t((230, 370), "65 stays 65", M(24), GRN)
p.t((640, 265), "−10 marks", B(30), INK)
p.t((640, 325), "65 → 55", M(24), ORG)
p.d.line((480, 370, 800, 370), fill=ORG, width=2)
p.t((640, 405), "Mark in the 40–49 range?", B(20), INK)
p.t((640, 440), "capped at 40 instead", R(20), INK)
p.t((640, 490), "46 → 40", M(24), ORG)
p.t((1050, 300), "Zero", B(36), RED)
p.t((1050, 370), "65 → 0", M(24), RED)
p.wrap(1050, 440, "unless a Mitigating Circumstances (MC) claim is accepted", R(20), 320, INK, center=True)
p.footer([("Ill or in a crisis? ", B(21), PUR), ("Send the FST Registry an MC form with evidence.", R(21), INK)])
save(p, "cw-late")

# ---------- order of work ----------
p = Pic()
p.title("The order to work in", "Each step only needs the ones before it")
st = [("1", "BookingStats", "thread-safe counters", "Test: 10 threads × 1,000 = 10,000", BLUS, BLU, "10 marks"),
      ("2", "NewBookingSystem", "one task per patient", "Run 10,000, then 250,000", BLUS, BLU, "20 marks"),
      ("3", "Kitchen", "arrivals → queues → chefs → shifts", "Watch orders cross a shift change", GRNS, GRN, "30 marks"),
      ("4", "Vodcast", "what, why, safety, liveness, instead of", "Practise out loud, no script", PURS, PUR, "40 marks"),
      ("5", "Zip and check", "unzip somewhere clean, open, run", "Then submit before 13:00, 6 Jan", ORGS, ORG, "submit")]
for i, (n, h, a, b, bg, col, m) in enumerate(st):
    y = 100 + i * 106; x = 50 + i * 50
    p.box((x, y, x + 960, y + 88), bg, col, 3, 16)
    p.badge(x + 48, y + 44, n, 26, "white", col)
    p.t((x + 95, y + 28), h, B(23), col, "lm"); p.t((x + 95, y + 61), a, R(19), INK, "lm")
    p.t((x + 470, y + 44), b, R(19), INK, "lm")
    p.t((x + 940, y + 20), m, B(17), col, "rm")
    if i < 4: p.arrow((x + 25, y + 90), (x + 25 + 32, y + 104), col, 4, 12)
p.footer([("Leave time for step 4: ", B(21), PUR), ("the vodcast is worth more than either scenario.", R(21), INK)])
save(p, "cw-order")

# ---------- choosing the executor ----------
p = Pic()
p.title("250,000 bookings, about 4.5 s of waiting each", "What each way of running them does")
rows = [("new Thread() per patient", "250,000 OS threads × about 1 MB of stack each", "runs out of memory or threads", REDS, RED, False),
        ("newCachedThreadPool()", "adds an OS thread whenever all are busy", "same problem, no limit", REDS, RED, False),
        ("newFixedThreadPool(100)", "250,000 ÷ 100 = 2,500 rounds × 4.5 s", "safe, but about 3 hours", ORGS, ORG, False),
        ("newVirtualThreadPerTaskExecutor()", "250,000 cheap threads, all waiting together", "seconds, not hours", GRNS, GRN, True)]
for i, (a, b, c, bg, col, ok) in enumerate(rows):
    y = 105 + i * 128
    p.box((40, y, 1240, y + 112), bg, col, 3, 16)
    p.mark(80, y + 56, ok, 34) if ok or col == RED else p.t((80, y + 56), "~", B(40), ORG)
    p.t((125, y + 34), a, M(22), INK, "lm"); p.t((125, y + 76), b, R(20), INK, "lm")
    p.t((1215, y + 56), c, B(21), col, "rm")
p.footer([("Say in the vodcast: ", B(21), PUR), ("the work is waiting, so I need many cheap waiters, not more CPU.", R(21), INK)])
save(p, "cw-choose")

# ---------- counters ----------
p = Pic()
p.title("Two safe counters: AtomicInteger and LongAdder", "Both count every booking. They differ when many threads add at once")
p.panel((30, 100, 630, 610), PANELS[3]); p.panel((650, 100, 1250, 610), PANELS[2])
p.t((330, 135), "AtomicInteger", M(26), BLU); p.t((950, 135), "LongAdder", M(26), GRN)
p.t((330, 170), "one shared number", R(20), MUT); p.t((950, 170), "several small numbers (cells)", R(20), MUT)
for i in range(4):
    p.badge(120 + i * 140, 230, f"T{i+1}", 28, "white", BLU, B(20)); p.arrow((120 + i * 140, 262), (330 + (i - 1.5) * 34, 335), BLU)
p.box((250, 342, 410, 422), "white", BLU, 4, 12); p.t((330, 382), "10", M(38), BLU)
p.t((330, 460), "compare-and-swap:", B(20), INK)
p.wrap(330, 492, "\"still 10? then make it 11\". If another thread got there first, read again and retry.", R(20), 520, INK, center=True)
for i, v in enumerate([3, 2, 4, 1]):
    x = 740 + i * 140
    p.badge(x, 230, f"T{i+1}", 28, "white", GRN, B(20)); p.arrow((x, 262), (x, 335), GRN)
    p.box((x - 48, 342, x + 48, 422), "white", GRN, 4, 12); p.t((x, 382), str(v), M(34), GRN)
p.t((950, 460), "sum() = 3 + 2 + 4 + 1 = 10", M(22), INK)
p.wrap(950, 500, "Threads rarely collide, so there are few retries. Read the sum after all bookings finish.", R(20), 520, INK, center=True)
p.footer([("Either is right for BookingStats. ", B(21), PUR), ("LongAdder is faster under heavy contention.", R(21), INK)])
save(p, "cw-counters")

# ---------- shift timer ----------
p = Pic()
p.title("scheduleAtFixedRate(this::rotate, 12, 12, SECONDS)", "Simulated time: 1 hour = 1 real second")
x0, u = 90, 1100 / 48
for i, (s, bg, col) in enumerate([("Day", ORGS, ORG), ("Night", BLUS, BLU), ("Day", ORGS, ORG), ("Night", BLUS, BLU)]):
    a = x0 + i * 12 * u; b = a + 12 * u
    p.box((a + 3, 210, b - 3, 300), bg, col, 3, 12); p.t(((a + b) / 2, 240), f"{s} shift", B(22), col); p.t(((a + b) / 2, 275), "3 chefs", R(19), INK)
for k in range(5):
    x = x0 + k * 12 * u
    p.d.line((x, 305, x, 325), fill=INK, width=3); p.t((x, 345), f"{k*12} s", B(19), INK)
    if k in (1, 2, 3): p.arrow((x, 165), (x, 205), PUR, 4); p.chip(x, 145, "rotate()", M(19), PUR, PURS, PUR, 10, 36, 2)
p.box((90, 395, 620, 610), GREYS, LINE, 2, 14); p.t((355, 425), "The two 12s", B(22), INK)
p.mixed(115, 475, [("first 12  ", M(21), PUR), ("wait 12 s before the first swap", R(20), INK)])
p.mixed(115, 520, [("second 12 ", M(21), PUR), ("then swap every 12 s", R(20), INK)])
p.t((115, 570), "One scheduler thread does it all.", R(20), MUT, "lm")
p.box((660, 395, 1190, 610), REDS, RED, 2, 14); p.t((925, 425), "Watch out", B(22), RED)
p.wrap(685, 470, "If rotate() throws an exception, the scheduler silently stops repeating it. Catch exceptions inside rotate(), or the kitchen stays on one shift for ever.", R(20), 480, INK)
p.footer([("Rotation is automatic: ", B(21), PUR), ("no chef has to remember to hand over.", R(21), INK)])
save(p, "cw-timer")

# ---------- 95% target ----------
p = Pic()
p.title("Did we meet the 95% target?", "Example run: 20 orders, minutes from arriving to ready (simulated)")
waits = [6, 9, 4, 12, 8, 15, 7, 5, 11, 10, 18, 6, 13, 9, 8, 14, 5, 7, 12, 10]
for i, v in enumerate(waits):
    x, y = 100 + (i % 10) * 120, 180 + (i // 10) * 125; ok = v <= 15
    p.box((x - 48, y - 45, x + 48, y + 45), GRNS if ok else REDS, GRN if ok else RED, 3, 12)
    p.t((x, y - 8), str(v), M(30), GRN if ok else RED); p.t((x, y + 25), "min", R(17), MUT)
n = sum(v <= 15 for v in waits); assert (len(waits), n) == (20, 19)
p.box((100, 400, 1180, 600), GREYS, LINE, 2, 16)
p.t((640, 435), "wait = finishedAt − arrivedAt", M(23), INK)
p.t((640, 485), "on time = wait ≤ 15 minutes", M(23), INK)
p.mixed(640, 548, [("19 on time ÷ 20 orders × 100 = ", M(26), INK), ("95%", M(30), GRN), ("  ✓ target met", B(24), GRN)], center=True)
p.footer([("Print this at the end. ", B(21), PUR), ("It shows your design solves the union's real problem.", R(21), INK)])
save(p, "cw-target")

# ---------- weak vs strong ----------
p = Pic()
p.title("Weak answer, strong answer", "Same mechanism, very different marks")
p.box((30, 100, 420, 610), REDS, RED, 3, 16); p.t((225, 135), "Weak", B(26), RED)
p.wrap(225, 220, "\"I used an AtomicInteger so it's thread-safe.\"", R(25), 330, INK, center=True)
p.d.line((70, 330, 380, 330), fill=RED, width=2)
p.t((225, 370), "What's missing", B(21), RED)
for j, s in enumerate(["what could go wrong", "how it prevents that", "what you rejected"]): p.mixed(80, 420 + j * 48, [("✗  ", SY(21), RED), (s, R(21), INK)])
p.box((450, 100, 1250, 610), GRNS, GRN, 3, 16); p.t((850, 135), "Strong: all five points", B(26), GRN)
for j, (h, s) in enumerate([("What", "AtomicInteger, updated with incrementAndGet()"), ("Why here", "thousands of bookings update one count at once"),
        ("Safety", "compare-and-swap, so no update is lost"), ("Liveness", "no lock is held, so counting can't deadlock"),
        ("Instead of", "synchronized: every thread queues for one lock")]):
    y = 175 + j * 84
    p.box((475, y, 1225, y + 70), "white", GRN, 2, 12); p.t((500, y + 35), h, B(22), GRN, "lm"); p.t((655, y + 35), s, R(21), INK, "lm")
p.footer([("Rehearse this shape ", B(21), PUR), ("for every mechanism in both programs.", R(21), INK)])
save(p, "cw-strong")
