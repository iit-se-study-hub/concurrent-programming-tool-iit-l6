# Tiny local relay for the Gemini translation round trips.
# GET  /relay.html?f=c01   page with the batch text ready to copy, and a box to paste Gemini's reply into
# GET  /send/<f>.txt       the batch (prompt + blocks) as UTF-8
# POST /save?f=c01         body = Gemini's reply, written to out/c01.txt
import http.server, os, sys, urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def guess_type(self, path):
        t = super().guess_type(path)
        return t + "; charset=utf-8" if t.startswith("text/") or t.endswith("javascript") else t

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        f = urllib.parse.parse_qs(u.query).get("f", [""])[0]
        if u.path != "/save" or not f.replace("_", "").isalnum():
            self.send_error(400); return
        body = self.rfile.read(int(self.headers.get("Content-Length", 0))).decode("utf-8")
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        with open(os.path.join(ROOT, "out", f + ".txt"), "w", encoding="utf-8", newline="\n") as fh:
            fh.write(body)
        self.send_response(200); self.send_header("Content-Type", "text/plain; charset=utf-8"); self.end_headers()
        self.wfile.write(("saved %s (%d chars)" % (f, len(body))).encode())

    def log_message(self, *a):
        pass

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
