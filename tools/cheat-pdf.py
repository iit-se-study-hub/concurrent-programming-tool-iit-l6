"""Builds img/cheat/cheat-sheets.pdf: every cheat sheet in the order of CHEATS in app.js, one sheet per page.
The "Download all (PDF)" button on the Cheat sheets tab links to it.
Run: python tools/cheat-pdf.py        (skips the work when the PDF is newer than every sheet and app.js)
     python tools/cheat-pdf.py --force
The same script lives in both Rehearsal sites (CP and FM); ship.sh runs it before each deploy."""
import os, re, sys
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
app = open(os.path.join(root, "app.js"), encoding="utf-8").read()
block = app[app.index("const CHEATS = {"):app.index("const CHEAT_ORDER")]
sheets = list(dict.fromkeys(re.findall(r'img: "(img/cheat/[^"]+)"', block)))
out = os.path.join(root, "img", "cheat", "cheat-sheets.pdf")
srcs = [os.path.join(root, s) for s in sheets] + [os.path.join(root, "app.js")]

if "--force" not in sys.argv and os.path.exists(out) and all(os.path.getmtime(out) >= os.path.getmtime(s) for s in srcs):
    print("cheat-sheets.pdf is up to date (%d sheets)" % len(sheets)); sys.exit(0)

site = "CP" if os.path.exists(os.path.join(root, "data-w9-10.js")) else "FM"
pages = [Image.open(os.path.join(root, s)).convert("RGB") for s in sheets]
# 1280 px wide at 150 dpi is about 8.5 inches, a normal page width; the height follows each sheet.
pages[0].save(out, "PDF", save_all=True, append_images=pages[1:], resolution=150, quality=82,
              title=site + " Rehearsal cheat sheets", author=site + " Rehearsal")
print("wrote img/cheat/cheat-sheets.pdf: %d sheets, %.1f MB" % (len(sheets), os.path.getsize(out) / 1e6))
