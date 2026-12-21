import sys; sys.path.insert(0, r"C:\Users\Administrator\.claude\skills\explainer-diagrams\scripts")
from diagram_lib import *
import os
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def save(p, n): print(p.save(os.path.join(out, n + ".png")))

# ---------- 1. marks ----------
p = Pic()
p.title("Where the 100 marks are", "Code 60 · Vodcast 40 · the viva can still pull everything down")
x0, x1, y0, y1 = 40, 1240, 120, 230
segs = [("Task 1", "BookingStats", 10, BLUS, BLU), ("Task 2", "NewBookingSystem", 20, BLUS, BLU),
        ("Arrivals", "orders", 10, GRNS, GRN), ("Shifts", "handover", 10, GRNS, GRN), ("Chefs", "concurrent", 10, GRNS, GRN),
        ("Demo", "run it", 10, ORGS, ORG), ("Explain", "justify, no script", 30, PURS, PUR)]
x = x0; unit = (x1 - x0) / 100
for name, sub, m, bg, col in segs:
    w = m * unit
    p.box((x + 3, y0, x + w - 3, y1), bg, col, 3, 12)
    p.t((x + w / 2, y0 + 30), f"{m}", B(30), col)
    p.t((x + w / 2, y0 + 62), name, B(18), INK)
    p.t((x + w / 2, y0 + 86), sub, R(17), MUT)
    x += w
for a, b, lab, col in [(0, 30, "Scenario 1: hospital bookings · 30", BLU), (30, 60, "Scenario 2: Late Plate Kitchen · 30", GRN), (60, 100, "Vodcast · 40", PUR)]:
    xa, xb = x0 + a * unit + 6, x0 + b * unit - 6
    p.d.line((xa, 250, xa, 262, xb, 262, xb, 250), fill=col, width=3)
    p.t(((xa + xb) / 2, 284), lab, B(19), col)
cards = [("Deadline", ["Before 13:00", "6 January 2027", "1 day late: −10 marks", "Later: 0"], ORGS, ORG),
         ("No vodcast?", ["Whole grade is", "capped at 40%", "Code alone can't", "pass you well"], REDS, RED),
         ("Vodcast rules", ["Face on screen always", "No reading a script", "About 10 minutes", "Break one: vodcast = 0"], REDS, RED),
         ("Submit", ["surname_CW.zip", "Both projects, runnable", "as-is (no edits needed)", "Vodcast on Blackboard"], BLUS, BLU)]
cw = (1200 - 3 * 20) / 4
for i, (h, lines, bg, col) in enumerate(cards):
    cx0 = 40 + i * (cw + 20)
    p.box((cx0, 320, cx0 + cw, 590), bg, col, 3, 16)
    p.t((cx0 + cw / 2, 352), h, B(22), col)
    for j, ln in enumerate(lines):
        p.t((cx0 + cw / 2, 400 + j * 44), ln, (M(20) if "zip" in ln else B(20) if j == 1 else R(19)), INK)
p.footer([("Viva: ", B(21), PUR), ("if you can't explain your own code, marks drop or you fail, however good it is.", R(21), INK)])
save(p, "cw-marks")

# ---------- 2. the CPU clue ----------
p = Pic()
p.title("CPU stayed under 15%: the system was waiting, not working", "Each booking = 3 slow calls to other systems")
def bar(x, y, segs, h=34):
    for w, kind in segs:
        if kind == "cpu": p.box((x, y, x + w, y + h), ORG, None, 0, 4)
        else: p.box((x + 1, y, x + w - 1, y + h), GREYS, LINE, 2, 6)
        x += w
    return x
one = [(6, "cpu"), (70, "w"), (6, "cpu"), (90, "w"), (6, "cpu"), (52, "w")]  # 230 px per booking
# left: sequential
p.panel((30, 100, 630, 560), PANELS[1])
p.t((330, 132), "Old system: one booking at a time", B(22), RED)
for i in range(3):
    y = 170 + i * 56
    p.t((52, y + 17), f"P{i+1}", M(19), INK, "lm")
    sc = 0.72
    segs = [(max(4, int(w * sc)), k) for w, k in one]
    bar(95 + i * 166, y, segs)
p.arrow((95, 360), (600, 360), MUT, 3)
p.t((95, 384), "time", R(18), MUT, "lm")
p.wrap(60, 430, "Patient 2 waits for all of patient 1. With 60,000 patients the last one waits hours: the 25–40 minute queues.", R(19), 540)
# right: concurrent
p.panel((650, 100, 1250, 560), PANELS[2])
p.t((950, 132), "New system: thousands at once", B(22), GRN)
for i in range(5):
    y = 162 + i * 40
    p.t((672, y + 14), f"P{i+1}", M(18), INK, "lm")
    off = i * 6
    bar(715 + off, y, [(max(4, int(w * 0.72)), k) for w, k in one], 28)
p.t((672, 370), "…", B(22), MUT, "lm")
p.t((730, 370), "up to 250,000 rows, all overlapping", R(18), MUT, "lm")
p.arrow((715, 400), (1220, 400), MUT, 3)
p.t((715, 424), "time", R(18), MUT, "lm")
p.wrap(680, 462, "While one booking waits for a reply, others use the CPU. Total time ≈ one booking, not 250,000 of them.", R(19), 540)
# legend
p.box((420, 584, 450, 606), ORG, None, 0, 4); p.t((460, 595), "CPU working", R(19), INK, "lm")
p.box((640, 584, 670, 606), GREYS, LINE, 2, 6); p.t((680, 595), "waiting for records / scheduling / SMS", R(19), INK, "lm")
p.footer([("I/O-bound work ", B(21), PUR), ("→ run bookings concurrently. Virtual threads make 250,000 waiting tasks cheap.", R(21), INK)])
save(p, "cw-s1-clue")

# ---------- 3. scenario 1 flow ----------
p = Pic()
p.title("Scenario 1: one run of NewBookingSystem", "Task 2 builds the pipeline · Task 1 (BookingStats) counts the results")
# patients
p.box((30, 150, 200, 470), PANELS[3], BLU, 3, 16)
p.t((115, 190), "Patients", B(21), BLU)
for j, s in enumerate(["#1", "#2", "#3", "…", "#250,000"]):
    p.chip(115, 240 + j * 46, s, M(18), INK, "white", LINE, 10, 34, 2)
p.arrow((205, 310), (250, 310), INK, 3)
# executor
p.box((255, 150, 470, 470), PURS, PUR, 3, 16)
p.t((362, 190), "Executor", B(21), PUR)
p.wrap(362, 232, "one task per patient", R(18), 190, INK, center=True)
p.chip(362, 300, "submit(task)", M(18), PUR, "white", PUR, 10, 36, 2)
p.wrap(362, 360, "virtual thread per task, or a big pool", R(17), 190, MUT, center=True)
p.arrow((475, 310), (520, 310), INK, 3)
# task
p.box((525, 130, 860, 490), PANELS[1], ORG, 3, 16)
p.t((692, 165), "Each booking task", B(21), ORG)
steps = ["1  patient records DB", "2  clinic scheduling", "3  SMS / email confirm"]
for j, s in enumerate(steps):
    p.box((550, 195 + j * 62, 835, 243 + j * 62), "white", LINE, 2, 10)
    p.t((565, 219 + j * 62), s, R(19), INK, "lm")
p.t((692, 395), "each: sleep 100 ms – 3 s (simulated)", R(17), MUT)
p.t((692, 430), "try { … } catch → failure", M(18), RED)
p.t((692, 460), "only this booking fails", R(17), MUT)
# outcomes
p.arrow((865, 250), (935, 250), GRN, 3); p.t((900, 230), "✓", SY(22), GRN)
p.arrow((865, 370), (935, 370), RED, 3); p.t((900, 350), "✗", SY(22), RED)
# stats
p.box((940, 150, 1250, 470), PANELS[2], GRN, 3, 16)
p.t((1095, 185), "BookingStats", B(22), GRN)
p.chip(1095, 240, "success.incrementAndGet()", M(17), GRN, "white", GRN, 10, 38, 2)
p.chip(1095, 300, "failed.incrementAndGet()", M(17), RED, "white", RED, 10, 38, 2)
p.wrap(1095, 352, "thread-safe counters: AtomicInteger / LongAdder", R(17), 280, INK, center=True)
p.wrap(1095, 420, "never a plain int++", B(18), 280, RED, center=True)
# bottom: wait + summary
p.box((255, 515, 860, 590), GREYS, LINE, 2, 14)
p.mixed(275, 552, [("Wait for all: ", B(19), INK), ("executor.close() / invokeAll / CountDownLatch", M(18), PUR)])
p.box((940, 515, 1250, 590), GREYS, LINE, 2, 14)
p.t((1095, 538), "Print summary", B(19), INK)
p.t((1095, 566), "time · total · ✓ · ✗ · rate %", R(17), MUT)
p.arrow((865, 552), (935, 552), INK, 3)
p.footer([("Show both runs: ", B(21), PUR), ("10,000 patients and 250,000 patients, with the total time for each.", R(21), INK)])
save(p, "cw-s1-flow")

# ---------- 4. kitchen ----------
p = Pic()
p.title("Scenario 2: the Late Plate Kitchen as threads", "One producer, three station queues, chefs who only take from their own queue")
p.box((30, 200, 250, 470), PANELS[1], ORG, 3, 16)
p.t((140, 235), "Order arrivals", B(21), ORG)
p.wrap(140, 280, "producer thread", R(18), 190, INK, center=True)
p.wrap(140, 330, "sleeps a random time, then makes a random order", R(17), 190, MUT, center=True)
p.chip(140, 430, "queue.put(order)", M(17), ORG, "white", ORG, 8, 34, 2)
stations = [("Pizza", ORGS, ORG), ("Burger", REDS, RED), ("Noodle", GRNS, GRN)]
for j, (s, bg, col) in enumerate(stations):
    y = 150 + j * 140
    p.arrow((255, 335), (330, y + 50), INK, 3)
    p.box((335, y, 760, y + 100), bg, col, 3, 14)
    p.t((355, y + 24), f"{s} queue", B(20), col, "lm")
    p.t((740, y + 24), "BlockingQueue", M(16), MUT, "rm")
    for k in range(4):
        p.chip(400 + k * 92, y + 66, f"#{j*4+k+1:02d}", M(17), INK, "white", col, 8, 34, 2)
    p.arrow((765, y + 50), (840, y + 50), INK, 3)
    p.box((845, y + 6, 1050, y + 94), "white", col, 3, 14)
    p.t((947, y + 34), f"{s} chef", B(19), col)
    p.t((947, y + 66), "take() → cook", M(16), INK)
p.box((1075, 150, 1250, 530), PANELS[3], BLU, 3, 16)
p.t((1162, 185), "Shift manager", B(19), BLU)
p.wrap(1162, 225, "scheduled thread", R(17), 160, INK, center=True)
p.chip(1162, 290, "Day · 3 chefs", B(17), INK, "white", BLU, 8, 36, 2)
p.t((1162, 330), "every 12 h", R(17), MUT)
p.t((1162, 360), "⇔", SY(26), BLU)
p.chip(1162, 395, "Night · 3 chefs", B(17), INK, "white", BLU, 8, 36, 2)
p.wrap(1162, 450, "only one shift cooks at a time", R(17), 160, MUT, center=True)
p.box((335, 570 - 5, 1050, 615), GREYS, LINE, 2, 12)
p.t((692, 590), "An empty queue blocks that chef (no busy-waiting); a full one blocks the producer.", R(18), INK)
p.footer([("Per-station queues ", B(21), PUR), ("fix the old bug: idle chefs while other stations' orders wait.", R(21), INK)])
save(p, "cw-s2-kitchen")

# ---------- 5. shift handover ----------
p = Pic()
p.title("Shift handover without losing orders", "Simulate time: e.g. 1 hour = 1 second, so a 12-hour shift lasts 12 s in the demo")
p.box((60, 130, 640, 200), PANELS[1], ORG, 3, 12); p.t((350, 165), "Day shift · Pizza, Burger, Noodle chef A", B(19), ORG)
p.box((640, 130, 1220, 200), PANELS[3], BLU, 3, 12); p.t((930, 165), "Night shift · Pizza, Burger, Noodle chef B", B(19), BLU)
for x, s in [(60, "0 h"), (640, "12 h"), (1220, "24 h")]:
    p.d.line((x, 205, x, 225), fill=INK, width=3); p.t((x, 245), s, B(18), INK)
p.d.line((640, 120, 640, 290), fill=PUR, width=4)
p.t((640, 300), "handover", B(18), PUR)
steps = [("1", "Shift manager tells the day chefs to stop", "a flag or interrupt"),
         ("2", "Each day chef finishes the order in its hands", "never drops it half-cooked"),
         ("3", "Orders not started stay in the queues", "the queue outlives the chef"),
         ("4", "Night chefs start take() on the same queues", "nothing lost, nothing done twice")]
for j, (n, a, b) in enumerate(steps):
    y = 345 + j * 66
    p.badge(110, y + 22, n, 20, PURS, PUR)
    p.t((150, y + 10), a, B(20), INK, "lm")
    p.t((150, y + 38), b, R(18), MUT, "lm")
p.box((860, 345, 1220, 600), REDS, RED, 3, 14)
p.t((1040, 375), "Bugs to avoid", B(20), RED)
for j, s in enumerate(["both shifts cooking at once", "an order lost in the swap", "an order cooked twice", "a chef thread never ends"]):
    p.mixed(885, 420 + j * 42, [("✗ ", SY(20), RED), (s, R(18), INK)])
p.footer([("Shared queues + a clean stop signal ", B(21), PUR), ("= smooth handover, every order still served.", R(21), INK)])
save(p, "cw-s2-shift")

# ---------- 6. vodcast plan ----------
p = Pic()
p.title("A 10-minute vodcast plan", "Demo = 10 marks · explanation and justification = 30 marks")
plan = [(0, 1, "Intro", GREYS, INK), (1, 2.5, "Run S1", ORGS, ORG), (2.5, 5, "Explain S1 code", PURS, PUR),
        (5, 6, "Run S2", ORGS, ORG), (6, 9, "Explain S2 code", PURS, PUR), (9, 10, "Why best", GRNS, GRN)]
x0, x1 = 50, 1230; u = (x1 - x0) / 10
for a, b, s, bg, col in plan:
    p.box((x0 + a * u + 3, 120, x0 + b * u - 3, 200), bg, col, 3, 12)
    p.t((x0 + (a + b) / 2 * u, 160), s, B(19 if b - a >= 1.5 else 17), col)
for m in range(11):
    p.t((x0 + m * u, 222), f"{m}", M(17), MUT)
p.t((x0 + 5 * u, 250), "minutes", R(17), MUT)
p.box((40, 280, 620, 590), PANELS[0], PUR, 3, 16)
p.t((330, 310), "Say this for every mechanism", B(21), PUR)
for j, (h, s) in enumerate([("What", "e.g. LinkedBlockingQueue per station"), ("Why", "the problem it solves here"),
                            ("Safety", "no race, no lost update, no corruption"), ("Liveness", "no deadlock, starvation, livelock"),
                            ("Instead of", "why not synchronized / wait-notify / …")]):
    y = 352 + j * 46
    p.t((66, y), h, B(19), INK, "lm"); p.t((200, y), s, R(18), INK, "lm")
p.box((660, 280, 1240, 590), REDS, RED, 3, 16)
p.t((950, 310), "Lose all 40 marks if…", B(21), RED)
for j, s in enumerate(["your face leaves the screen", "you read from a script", "no vodcast at all → grade capped at 40%"]):
    p.mixed(690, 360 + j * 50, [("✗ ", SY(21), RED), (s, R(19), INK)])
p.wrap(690, 520, "Too shallow: \"this thread runs concurrently, booking appointments\" also loses marks.", R(18), 520, MUT)
p.footer([("Level 6 depth: ", B(21), PUR), ("name the mechanism, the hazard it prevents, and the alternative you rejected.", R(21), INK)])
save(p, "cw-vodcast")
