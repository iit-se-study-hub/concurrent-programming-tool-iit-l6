"""CW tab pictures, second batch, part 2: Gemini art (no text in it) + every label drawn in code.
Run: python cwtiles.py <sheets_dir> <out_dir>
sheets_dir holds s0.jpg (vodcast), s1.jpg (kitchen), s2.jpg (clerks, patients), s3.jpg (crowd, phones, whiteboard, microphone)."""
import sys, os
sys.path.insert(0, r"C:\Users\Administrator\.claude\skills\explainer-diagrams\scripts")
from diagram_lib import *
from PIL import Image, ImageChops
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
def save(p, n): print(p.save(os.path.join(out, n + ".png")))

CUTS = {"s0": ([0, 392, 745, 1103, 1493], ["present", "script", "empty", "viva"]),
        "s1": ([0, 333, 617, 914, 1203, 1493], ["pizza", "burger", "noodle", "doze", "student"]),
        "s2": ([0, 389, 743, 1104, 1493], ["bored", "busy", "happy", "upset"]),
        "s3": ([0, 390, 751, 1094, 1493], ["crowd", "phones", "board", "mic"])}
T = {}
for s, (xs, names) in CUTS.items():
    im = Image.open(os.path.join(src, s + ".jpg")).convert("RGB")
    im = im.point(lambda v: 255 if v >= 249 else v)          # off-white paper -> pure white
    for a, b, n in zip(xs, xs[1:], names):
        t = im.crop((a, 0, b, im.height))
        mask = ImageChops.difference(t, Image.new("RGB", t.size, "white")).convert("L").point(lambda v: 255 if v > 14 else 0)
        T[n] = t.crop(mask.getbbox())

def art(p, n, x0, y0, x1, y1, col=LINE, bg="white", pad=12):
    """White card with the picture fitted inside."""
    p.box((x0, y0, x1, y1), bg, col, 3, 16)
    t = T[n]; s = min((x1 - x0 - 2 * pad) / t.width, (y1 - y0 - 2 * pad) / t.height)
    return paste_tile(p, t, (x0 + x1) / 2, (y0 + y1) / 2, w=t.width * s)

def cards(p, items, y0=100, ya=400, y1=610, gap=20):
    """Row of cards: picture on top, heading and lines below. items = (tile, heading, [lines], soft, colour, mark)"""
    w = (1220 - gap * (len(items) - 1)) / len(items)
    for i, (n, h, lines, bg, col, mk) in enumerate(items):
        x = 30 + i * (w + gap)
        p.box((x, y0, x + w, y1), bg, col, 3, 16)
        art(p, n, x + 14, y0 + 14, x + w - 14, ya, col)
        if mk is not None: p.badge(x + 44, y0 + 44, "", 24, "white", GRN if mk else RED); p.mark(x + 44, y0 + 44, mk, 26)
        p.t((x + w / 2, ya + 38), h, B(23), col)
        y = ya + 80
        for ln in lines: y = p.wrap(x + w / 2, y, ln, R(20), w - 36, INK, 28, center=True) + 8

# ---------- what you hand in ----------
p = Pic(); p.title("Three things are marked", "Two you upload, one is a conversation about your code")
w = 393
p.box((30, 100, 30 + w, 610), BLUS, BLU, 3, 16); p.box((44, 114, 16 + w, 400), "white", BLU, 3, 16)
p.box((85, 215, 370, 370), ORGS, ORG, 4, 14); p.d.polygon([(85, 225), (85, 190), (190, 190), (215, 225)], fill=ORGS, outline=ORG)
p.t((228, 155), "surname_CW.zip", M(24), INK)
for j, s in enumerate(["BookingSystem", "LatePlateKitchen"]): p.chip(228, 262 + j * 58, s, M(20), INK, "white", LINE, 14, 42, 2)
p.t((226, 438), "1. The code", B(23), BLU)
y = p.wrap(226, 480, "Both projects in one ZIP. The marker unzips it and it runs with no changes.", R(20), 350, INK, 28, center=True)
for i, (n, h, s, bg, col) in enumerate([("present", "2. The vodcast", "You on camera, running and explaining both programs. About 10 minutes, uploaded separately.", ORGS, ORG),
                                       ("viva", "3. The viva", "You answer questions about your own code. If you can't explain it, marks drop.", PURS, PUR)]):
    x = 30 + (i + 1) * (w + 20.5)
    p.box((x, 100, x + w, 610), bg, col, 3, 16); art(p, n, x + 14, 114, x + w - 14, 400, col)
    p.t((x + w / 2, 438), h, B(23), col); p.wrap(x + w / 2, 480, s, R(20), 350, INK, 28, center=True)
p.footer([("The ZIP and the vodcast both go on Blackboard ", B(21), PUR), ("before 13:00 on 6 January 2027.", R(21), INK)])
save(p, "cw-handin")

# ---------- scenario 1 story ----------
p = Pic(); p.title("8:00 am: winter flu appointments open", "Everyone books at once and the old system collapses")
cards(p, [("crowd", "Too many at once", ["60,000+ patients, 14 clinics and 3 hospitals on one old system"], BLUS, BLU, None),
          ("upset", "\"Am I booked or not?\"", ["25–40 minute waits, and thousands of requests timed out"], REDS, RED, None),
          ("phones", "Phone lines jammed", ["Patients rang the clinics instead, while some slots stayed empty"], ORGS, ORG, None)])
p.footer([("The clue: ", B(21), PUR), ("CPU never passed 15%. The servers were waiting, not working.", R(21), INK)])
save(p, "cw-s1-story")

# ---------- lost update ----------
p = Pic(); p.title("count++ from two threads: one booking disappears", "Both threads read the same old value, so both write the same new one")
bx = art(p, "board", 30, 100, 560, 610, LINE)
k = (bx[2] - bx[0]) / T["board"].width; cx = (bx[0] + bx[2]) / 2
p.box((cx - 88, bx[1] + 26 * k, cx + 88, bx[1] + 74 * k), "white", PUR, 3, 10); p.t((cx, bx[1] + 50 * k), "count = 41", M(24), PUR)
p.chip(bx[0] + 62 * k, bx[3] + 22, "Thread A", B(19), BLU, BLUS, BLU, 12, 36, 2); p.chip(bx[2] - 62 * k, bx[3] + 22, "Thread B", B(19), ORG, ORGS, ORG, 12, 36, 2)
p.t((740, 125), "Thread A", B(22), BLU); p.t((960, 125), "Thread B", B(22), ORG); p.t((1160, 125), "count", B(22), PUR)
rows = [("read 41", None, "41"), (None, "read 41", "41"), ("41 + 1 = 42", None, "41"), (None, "41 + 1 = 42", "41"), ("write 42", None, "42"), (None, "write 42", "42")]
for i, (a, b, c) in enumerate(rows):
    y = 170 + i * 58; p.t((610, y), str(i + 1), B(20), MUT)
    if a: p.box((640, y - 23, 840, y + 23), BLUS, BLU, 2, 10); p.t((740, y), a, M(20), INK)
    if b: p.box((860, y - 23, 1060, y + 23), ORGS, ORG, 2, 10); p.t((960, y), b, M(20), INK)
    p.t((1160, y), c, M(26), PUR)
p.box((590, 515, 1250, 610), REDS, RED, 3, 14); p.t((920, 543), "2 bookings made, count went up by 1", B(23), RED); p.t((920, 581), "It should say 43", R(21), INK)
p.footer([("Fix: ", B(21), PUR), ("incrementAndGet() does read, add and write as one step nobody can cut into.", R(21), INK)])
save(p, "cw-lost")

# ---------- failure isolation ----------
p = Pic(); p.title("One booking fails, the rest carry on", "Each task has its own try/catch")
for i in range(5):
    x = 130 + i * 255; bad = i == 2
    p.box((x - 112, 95, x + 112, 175), REDS if bad else GRNS, RED if bad else GRN, 3, 12)
    p.t((x, 118), f"Patient {i+1}", B(20), INK); p.mixed(x, 150, [("✗ " if bad else "✓ ", SY(20), RED if bad else GRN), ("timed out" if bad else "booked", R(20), INK)], center=True)
art(p, "upset", 30, 200, 330, 610, RED); art(p, "happy", 950, 200, 1250, 610, GRN)
p.box((355, 200, 925, 350), REDS, RED, 3, 14); p.t((640, 230), "Patient 3's task", B(21), RED)
p.t((640, 272), "catch (Exception e) {", M(21), INK); p.t((640, 306), "stats.recordFailure(); }", M(21), INK)
p.box((355, 370, 925, 470), GRNS, GRN, 3, 14); p.t((640, 400), "Patients 1, 2, 4 and 5", B(21), GRN); p.t((640, 440), "stats.recordSuccess();", M(21), INK)
p.box((355, 490, 925, 610), GREYS, LINE, 2, 14); p.t((640, 525), "Summary", B(21), INK); p.t((640, 570), "5 patients · 4 booked · 1 failed · 80%", B(22), INK)
p.footer([("Make some fail on purpose, ", B(21), PUR), ("or you can't show in the demo that this works.", R(21), INK)])
save(p, "cw-isolate")

# ---------- println ----------
p = Pic(); p.title("System.out is one microphone", "Only one thread can print at a time. Everyone else queues")
bx = art(p, "mic", 30, 100, 700, 610, LINE); k = (bx[2] - bx[0]) / T["mic"].width
p.chip(bx[0] + 45 * k, bx[1] - 4, "System.out", M(21), PUR, PURS, PUR, 12, 40, 2)
for i, fx in enumerate([.27, .47, .63, .78, .91]): p.badge(bx[0] + fx * (bx[2] - bx[0]), bx[3] + 24, f"T{i+1}", 21, "white", GRN if i == 0 else ORG, B(17))
p.box((720, 100, 1250, 330), GRNS, GRN, 3, 16); p.t((985, 135), "10,000 patients", B(25), GRN)
p.wrap(985, 185, "Print every result. The spec asks for individual results, and this run is where you show them.", R(21), 480, INK, 30, center=True)
p.box((720, 350, 1250, 610), ORGS, ORG, 3, 16); p.t((985, 385), "250,000 patients", B(25), ORG)
p.wrap(985, 435, "The queue for the console becomes the slow part. Print only the failures, for example, then the full summary. Say why you did it.", R(21), 480, INK, 30, center=True)
p.footer([("Otherwise ", R(21), INK), ("you end up timing the console, ", B(21), PUR), ("not your booking system.", R(21), INK)])
save(p, "cw-print")

# ---------- pinning ----------
p = Pic(); p.title("Pinned: waiting inside synchronized (Java 21)", "The clerk is a carrier thread. The phone call is one booking's wait")
def lock(x, y, s, col):
    p.d.arc((x - 16 * s, y - 34 * s, x + 16 * s, y + 6 * s), 180, 360, fill=col, width=int(6 * s)); p.d.rounded_rectangle((x - 24 * s, y - 14 * s, x + 24 * s, y + 24 * s), 6, fill=col)
for x, n, h, c, l, bg, col, mk in [(30, "bored", "Pinned", ["synchronized (lock) {", "  Thread.sleep(2000); }"], "The virtual thread can't leave its carrier. That carrier does nothing for 2 seconds.", REDS, RED, False),
                                   (650, "busy", "Free to switch", ["Thread.sleep(2000);", "// no synchronized here"], "The virtual thread steps off while it waits. The carrier works on other bookings.", GRNS, GRN, True)]:
    p.box((x, 100, x + 600, 610), bg, col, 3, 16); art(p, n, x + 14, 114, x + 330, 430, col)
    p.t((x + 465, 140), h, B(25), col)
    p.box((x + 345, 170, x + 586, 270), "white", col, 2, 12)
    for j, s in enumerate(c): p.t((x + 357, 202 + j * 34), s, M(17), INK, "lm")
    if mk: p.mark(x + 465, 350, True, 80)
    else: lock(x + 465, 355, 1.7, col)
    p.wrap(x + 300, 475, l, R(22), 540, INK, 32, center=True)
p.footer([("Need a lock around slow work? ", B(21), PUR), ("Use ReentrantLock: it doesn't pin.", R(21), INK)])
save(p, "cw-pin")

# ---------- scenario 2 story ----------
p = Pic(); p.title("The Late Plate's bad evening", "The old system handles one order at a time")
cards(p, [("student", "Students wait", ["Average wait 40 minutes. The target is 95% ready within 15"], ORGS, ORG, None),
          ("doze", "Chefs sit idle", ["No order for their station has come up, though others are queuing"], REDS, RED, None),
          ("noodle", "One chef is busy", ["Every other order waits until this one is finished"], BLUS, BLU, None)])
p.footer([("Result: ", B(21), PUR), ("47 students cancelled and walked out last Tuesday. Your job is to let all chefs cook at once.", R(21), INK)])
save(p, "cw-s2-story")

# ---------- backpressure ----------
p = Pic(); p.title("A bounded queue slows the arrivals down", "new LinkedBlockingQueue<>(5) in an evening rush")
art(p, "student", 30, 110, 290, 440, ORG); art(p, "pizza", 990, 110, 1250, 440, GRN)
p.t((160, 470), "Order producer", B(22), ORG); p.t((160, 505), "put(#6)", M(22), INK); p.t((160, 540), "waits here", B(20), RED)
p.t((1120, 470), "Pizza chef", B(22), GRN); p.t((1120, 505), "take()", M(22), INK); p.t((1120, 540), "frees one place", B(20), GRN)
p.box((400, 185, 880, 335), GREYS, INK, 3, 14); p.t((640, 160), "Pizza queue: 5 of 5 full", B(22), INK)
for i in range(5):
    x = 838 - i * 92 - 14; p.box((x - 40, 215, x + 40, 305), ORGS, ORG, 3, 10); p.t((x, 260), f"#{i+1}", M(26), INK)
p.arrow((300, 260), (392, 260), RED, 5, 18, dash=True); p.arrow((888, 260), (980, 260), GRN, 5, 18)
p.box((330, 380, 950, 610), PURS, PUR, 3, 14); p.t((640, 412), "Bounded or unbounded?", B(22), PUR)
p.wrap(350, 455, "Bounded: the producer pauses, memory stays small, and you can see the rush.", R(21), 580, INK, 30)
p.wrap(350, 535, "Unbounded: nothing pauses, but a long rush keeps piling orders up in memory.", R(21), 580, INK, 30)
p.footer([("This is backpressure: ", B(21), PUR), ("put() waits for space and no order is thrown away.", R(21), INK)])
save(p, "cw-backpressure")

# ---------- take() trap ----------
p = Pic(); p.title("The chef who never notices the shift ended", "The queue is empty and onShift has just become false")
p.box((30, 100, 630, 610), REDS, RED, 3, 16); p.box((650, 100, 1250, 610), GRNS, GRN, 3, 16)
art(p, "doze", 44, 114, 320, 400, RED)
p.t((475, 140), "take()", M(28), RED); p.t((475, 185), "waits for ever", B(22), INK)
p.wrap(475, 230, "Asleep until an order comes, so it never goes back to check the flag.", R(20), 280, INK, 29, center=True)
for j, s in enumerate(["while (onShift) {", "  cook(queue.take()); }"]): p.t((60, 450 + j * 36), s, M(23), INK, "lm")
p.t((60, 555), "The old chef stays on. Both shifts may cook.", B(20), RED, "lm")
art(p, "burger", 664, 114, 940, 400, GRN)
p.t((1095, 140), "poll(500 ms)", M(28), GRN); p.t((1095, 185), "waits, then looks up", B(22), INK)
p.wrap(1095, 230, "No order after half a second? It gets null, loops round and sees the flag.", R(20), 280, INK, 29, center=True)
for j, s in enumerate(["while (onShift) {", "  Order o = queue.poll(500, MILLISECONDS);", "  if (o != null) cook(o); }"]): p.t((675, 440 + j * 34), s, M(20), INK, "lm")
p.t((675, 570), "Leaves within half a second of being idle.", B(20), GRN, "lm")
p.footer([("Also fine: ", B(21), PUR), ("interrupt() the chef. take() then throws InterruptedException and it can go home.", R(21), INK)])
save(p, "cw-trap")

# ---------- shared vs per-station ----------
p = Pic(); p.title("One shared queue, or one per station?", "Same three chefs, same orders")
p.box((30, 100, 480, 610), REDS, RED, 3, 16); p.t((255, 132), "One shared queue", B(24), RED)
for i, (s, c, b) in enumerate([("N", GRN, GRNS), ("N", GRN, GRNS), ("P", ORG, ORGS), ("B", RED, "white")]):
    x = 120 + i * 90; p.box((x - 38, 165, x + 38, 230), b, c, 3, 10); p.t((x, 198), s, M(30), c)
p.t((120, 252), "front", R(18), MUT)
art(p, "doze", 50, 275, 250, 470, RED)
p.wrap(362, 300, "The pizza chef only finds noodle orders at the front, so he gets nothing done.", R(20), 205, INK, 29, center=True)
p.t((255, 510), "The pizza order is stuck behind them", B(20), RED); p.t((255, 545), "Taking one and putting it back wastes time", R(20), INK)
p.box((500, 100, 1250, 610), GRNS, GRN, 3, 16); p.t((875, 132), "One BlockingQueue per station", B(24), GRN)
for i, (n, s, c, b, os_) in enumerate([("pizza", "Pizza", ORG, ORGS, ["P"]), ("burger", "Burger", RED, REDS, ["B"]), ("noodle", "Noodle", GRN, GRNS, ["N", "N"])]):
    y = 160 + i * 138
    p.box((520, y, 960, y + 122), "white", c, 3, 12); p.t((540, y + 25), f"{s} queue", B(20), c, "lm")
    for j, o in enumerate(os_): p.box((870 - j * 86, y + 42, 940 - j * 86, y + 106), b, c, 3, 10); p.t((905 - j * 86, y + 74), o, M(28), c)
    p.arrow((966, y + 61), (1030, y + 61), c, 4, 14); art(p, n, 1036, y, 1232, y + 122, c, pad=6)
p.t((875, 590), "Every take() is an order that chef can cook", B(20), GRN)
p.footer([("The queue does the matching, ", B(21), PUR), ("so no chef ever picks up the wrong order.", R(21), INK)])
save(p, "cw-shared")

# ---------- vodcast rules ----------
p = Pic(); p.title("Three vodcasts, one that counts", "All 40 vodcast marks depend on this")
cards(p, [("present", "Face on, own words", ["Looks at the camera and explains code they know. About 10 minutes."], GRNS, GRN, True),
          ("script", "Reading a script", ["Not allowed. You lose all the vodcast marks."], REDS, RED, False),
          ("empty", "Nobody on screen", ["Your face must be visible the whole time, or you lose all the vodcast marks."], REDS, RED, False)])
p.footer([("No vodcast at all? ", B(21), PUR), ("Your whole coursework grade is capped at 40%.", R(21), INK)])
save(p, "cw-vrules")

# ---------- viva ----------
p = Pic(); p.title("In the viva, \"it works\" isn't an answer", "Expect why, how and what if")
art(p, "viva", 30, 100, 520, 610, PUR)
for i, (q, a, bg, col) in enumerate([("Why?", "\"Why virtual threads and not a fixed pool?\"", BLUS, BLU), ("How?", "\"How do you know every booking has finished?\"", GRNS, GRN), ("What if?", "\"What if a chef is mid-order at the shift change?\"", ORGS, ORG)]):
    y = 100 + i * 124; p.box((545, y, 1250, y + 110), bg, col, 3, 14); p.t((570, y + 34), q, B(25), col, "lm"); p.t((570, y + 76), a, R(22), INK, "lm")
p.box((545, 474, 1250, 610), PURS, PUR, 3, 14); p.t((897, 503), "A full answer", B(22), PUR)
p.t((897, 543), "names the mechanism, points to the line of code,", R(21), INK); p.t((897, 577), "and says what would break without it", R(21), INK)
p.footer([("Practise out loud: ", B(21), PUR), ("the questions below are the likely ones.", R(21), INK)])
save(p, "cw-viva")
