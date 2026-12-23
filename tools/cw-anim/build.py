"""Builds the CW animation tests: python -I build.py  ->  the four used on the CW tab go to /anim, the rest to test/ (not deployed)."""
import os, sys, base64, io, glob
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here)
sys.path.insert(0, r"C:\Users\Administrator\.claude\skills\explainer-diagrams\scripts")
from PIL import Image, ImageDraw
def tile(x0, x1):
    im = Image.open("../cw-art/s1.jpg").convert("RGB").crop((x0, 0, x1, 640))
    im = im.point(lambda v: 255 if v >= 249 else v); big = im.copy()
    for xy in [(0, 0), (im.width-1, 0), (0, im.height-1), (im.width-1, im.height-1)]: ImageDraw.floodfill(big, xy, (255, 0, 255), thresh=14)
    a = Image.new("L", im.size, 255); a.putdata([0 if p == (255, 0, 255) else 255 for p in big.getdata()])
    im.putalpha(a); im = im.crop(a.getbbox()); b = io.BytesIO(); im.resize((im.width*2, im.height*2), Image.LANCZOS).save(b, "WEBP", quality=88)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
core = open("src/core.js", encoding="utf-8").read()
for f in glob.glob("src/*.js"):
    n = os.path.basename(f)[:-3]
    if n == "core": continue
    js = open(f, encoding="utf-8").read(); extra = ""
    if n.startswith("zack"): extra = f'<img id="doze" hidden alt="" src="{tile(914,1203)}"><img id="awake" hidden alt="" src="{tile(0,333)}">'
    imp = ""
    if n.startswith("iso"): imp, js = js.split("\n", 1)
    html = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{n}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700&family=JetBrains+Mono:wght@500;700&display=swap">
<style>html,body{{margin:0;height:100%;overflow:hidden;background:#111}}#stage{{position:absolute;left:50%;top:50%;width:1080px;height:1920px;overflow:hidden}}canvas{{display:block;cursor:pointer}}</style></head>
<body><div id="stage"><canvas id="c" width="1080" height="1920"></canvas></div>{extra}<script type="module">
{imp}
{core}
{js}</script></body></html>'''
    out = "../../anim" if n in ("bar-race-bookings", "iso-kitchen", "versus-count", "zack-take") else "test"; os.makedirs(out, exist_ok=True)
    open(f"{out}/{n}.html", "w", encoding="utf-8", newline="\n").write(html); print(n, len(html)//1024, "KB")
