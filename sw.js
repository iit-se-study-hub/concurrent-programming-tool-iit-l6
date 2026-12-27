/* Offline copy of the site. Bump VERSION on every deploy: that is what makes the "new version available" banner appear. */
const VERSION = "cp-v190";
const SHELL = ["/index.html", "/app.js", "/search.js", "/report.js", "/zoom.js", "/imgview.js", "/mobile.css", "/topicnav.js", "/navtoggle.js", "/handoff.js", "/mindmap.js","/play.js", "/cw.js", "/cw-i18n.js", "/data-si-cw.js", "/cw-anim.js", "/cw-anim2.js", "/cw-spec.js", "/img/cw/clip-bar-race-bookings.webp", "/img/cw/clip-versus-count.webp", "/img/cw/clip-iso-kitchen.webp", "/img/cw/clip-zack-take.webp", "/img/cw/cw-marks.webp", "/img/cw/cw-s1-clue.webp", "/img/cw/cw-s1-flow.webp", "/img/cw/cw-s2-kitchen.webp", "/img/cw/cw-s2-shift.webp", "/img/cw/cw-vodcast.webp", "/img/cw/cw-backpressure.webp", "/img/cw/cw-choose.webp", "/img/cw/cw-counters.webp", "/img/cw/cw-handin.webp", "/img/cw/cw-isolate.webp", "/img/cw/cw-late.webp", "/img/cw/cw-lost.webp", "/img/cw/cw-order.webp", "/img/cw/cw-pin.webp", "/img/cw/cw-print.webp", "/img/cw/cw-s1-story.webp", "/img/cw/cw-s2-story.webp", "/img/cw/cw-shared.webp", "/img/cw/cw-strong.webp", "/img/cw/cw-target.webp", "/img/cw/cw-timer.webp", "/img/cw/cw-trap.webp", "/img/cw/cw-viva.webp", "/img/cw/cw-vrules.webp", "/data-basics.js", "/data-code.js", "/data-drill.js", "/data-ict.js", "/data-mcq.js", "/data-exam.js", "/data-lessons-2.js", "/data-lessons.js", "/data-si.js", "/data-si-mcq.js", "/data-figs.js", "/data-explain.js", "/data-examples.js", "/data-words.js", "/data-w9-10.js", "/img/cheat/map.webp", "/img/cheat/threads.webp", "/img/cheat/sync.webp", "/img/cheat/states.webp", "/img/cheat/locks.webp", "/img/cheat/sem.webp", "/img/cheat/liveness.webp", "/img/cheat/exec.webp", "/img/cheat/virtual.webp", "/img/cheat/synchronizers.webp", "/img/cheat/coll.webp", "/img/b1-blueprint.webp", "/img/b2-contract.webp", "/img/b3-sticky-note.webp", "/img/b4-safety-net.webp", "/img/b5-labelled-boxes.webp", "/img/b6-desks-cabinet.webp", "/img/slide-lifecycle.webp", "/img/w1-daemon.webp", "/img/w1-kitchen.webp", "/img/w1-priority.webp", "/img/w1-start-run.webp", "/img/w2-bathroom-key.webp", "/img/w2-tollbooth.webp", "/img/w2-whiteboard.webp", "/img/w3-coffee-shop.webp", "/img/w3-mailbox.webp", "/img/w3-two-queues.webp", "/img/w4-gatekeeper.webp", "/img/w4-library.webp", "/img/w4-philosophers.webp", "/img/w4-signal.webp", "/img/w4-three-sems.webp", "/img/w6-kitchen.webp", "/img/w6-rush-hour.webp", "/img/w7-ticket.webp", "/img/w8-baristas.webp", "/img/w9-waiter.webp", "/img/w9-school-bus.webp", "/img/w9-tour-group.webp", "/img/w9-checkpoints.webp", "/img/w9-van-swap.webp", "/img/w9-toolbox.webp", "/img/w10-sorting-office.webp", "/img/w10-rail-belt.webp", "/img/w10-menu-board.webp", "/i18n.js", "/fullscreen.js", "/focus.js", "/topbar.js", "/ask.js", "/ink.js", "/pwa.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/apple-touch-icon.png"];
const RUNTIME = VERSION + "-runtime";   /* slides, pictures and the Game files (loaded only when Game opens), cached the first time each is opened */
const FONTS = "cp-fonts";       /* Google Fonts, kept across versions */

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION + "-shell").then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION) && k !== FONTS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* The page sends this when the reader taps Refresh on the banner. */
self.addEventListener("message", (e) => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    if (url.pathname.startsWith("/_vercel/") || url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return;   /* /api/stats etc.: never swapped for the app page */   /* analytics and the worker itself: always network */
    if (url.pathname.endsWith(".pdf")) return;   /* the cheat-sheet PDF ("Download all"): straight from the network, never swapped for the app page */
    if (url.pathname.startsWith("/anim/")) {   /* CW clips are pages in a frame: must come before the rule that answers every page with the app */
      e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy)); } return res; })));
      return;
    }
    if (req.mode === "navigate") {
      e.respondWith(caches.match("/index.html").then((r) => r || fetch(req)));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && (/^\/(slides|img)\//.test(url.pathname) || /^\/(game|game3d|data-game)\.(js|css)$|^\/vendor\/three\./.test(url.pathname))) {
        const copy = res.clone();
        caches.open(RUNTIME).then((c) => c.put(req, copy));
      }
      return res;
    })));
    return;
  }

  /* Fonts: answer from the cache at once, refresh it in the background. Everything else (Umami) goes straight to the network. */
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then((c) => c.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
