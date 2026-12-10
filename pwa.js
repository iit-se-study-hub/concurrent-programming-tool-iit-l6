/* Installable app (PWA): adds the manifest and home-screen tags, registers the offline service worker (sw.js),
   and shows a "new version available" banner when a deploy is waiting. Same file on both sites. */
(function () {
  var d = document, head = d.head, nav = navigator;

  /* Home-screen tags. They live here so index.html does not have to change. */
  function tag(name, attrs) {
    var el = d.createElement(name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    head.appendChild(el);
    return el;
  }
  tag("link", { rel: "manifest", href: "/manifest.webmanifest" });
  tag("link", { rel: "icon", type: "image/png", href: "/icon-192.png" });
  tag("link", { rel: "apple-touch-icon", href: "/apple-touch-icon.png" });
  tag("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
  tag("meta", { name: "mobile-web-app-capable", content: "yes" });
  tag("meta", { name: "apple-mobile-web-app-title", content: d.title });
  tag("meta", { name: "apple-mobile-web-app-status-bar-style", content: "default" });
  var themeMeta = tag("meta", { name: "theme-color", content: "#FFFFFF" });
  function paintTheme() {
    var c = getComputedStyle(d.documentElement).getPropertyValue("--surface").trim();
    if (c) themeMeta.setAttribute("content", c);
  }
  paintTheme();
  new MutationObserver(paintTheme).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  /* Ask the browser to keep this site's saved data (last topic, "seen" popups, progress) instead of clearing it
     when space runs low or the site hasn't been opened for a while. Granted silently where the browser allows it. */
  try { if (nav.storage && nav.storage.persist) nav.storage.persisted().then(function (on) { if (!on) nav.storage.persist(); }); } catch (e) {}

  if (!("serviceWorker" in nav)) return;
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (location.protocol !== "https:" && !local) return;

  if (typeof SI_UI !== "undefined") {
    SI_UI["New version available"] = "නව සංස්කරණයක් ඇත";
    SI_UI["Refresh"] = "Refresh කරන්න";
    SI_UI["Later"] = "පසුව";
  }
  var t = function (s) { return typeof tr === "function" ? tr(s) : s; };

  /* Safety switch: if a later deploy drops sw.js, remove the offline copy so the site never gets stuck on an old version. */
  function killIfRemoved() {
    fetch("/sw.js", { cache: "no-store" }).then(function (r) {
      if (r.status !== 404) return;
      var removed = 0;
      nav.serviceWorker.getRegistrations().then(function (regs) {
        removed += regs.length;
        return Promise.all(regs.map(function (g) { return g.unregister(); }));
      }).then(function () {
        return caches.keys().then(function (ks) { removed += ks.length; return Promise.all(ks.map(function (k) { return caches.delete(k); })); });
      }).then(function () { if (removed) location.reload(); });   /* reload only once, when something was actually removed */
    }).catch(function () {});
  }

  var banner = null;
  function showBanner(worker) {
    if (banner) return;
    var css = d.createElement("style");
    css.textContent =
      ".swup { position: fixed; z-index: 40; left: 50%; transform: translateX(-50%); top: calc(env(safe-area-inset-top, 0px) + 10px); display: flex; align-items: center; gap: 10px; max-width: calc(100vw - 24px); padding: 8px 8px 8px 14px; background: var(--fg); color: var(--bg); border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.25); font: 600 14px var(--f-display) }" +
      ".swup span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }" +
      ".swup button { border: 0; border-radius: 8px; padding: 7px 12px; font: inherit; cursor: pointer }" +
      ".swup .go { background: var(--accent); color: #fff }" +
      ".swup .later { background: transparent; color: inherit; opacity: .75 }";
    head.appendChild(css);
    banner = d.createElement("div");
    banner.className = "swup";
    banner.setAttribute("role", "status");
    banner.setAttribute("data-dyn", "");
    banner.innerHTML = '<span></span><button type="button" class="go"></button><button type="button" class="later"></button>';
    banner.querySelector("span").textContent = t("New version available");
    banner.querySelector(".go").textContent = t("Refresh");
    banner.querySelector(".later").textContent = t("Later");
    banner.querySelector(".go").onclick = function () {
      this.disabled = true;
      worker.postMessage({ type: "SKIP_WAITING" });
    };
    banner.querySelector(".later").onclick = function () { banner.remove(); };
    d.body.appendChild(banner);
  }

  /* When a new version takes over, reload once to show the fresh files. Not on the very first install:
     that page already has the fresh files, and reloading it would cut off whatever the visitor just opened. */
  var reloading = false, hadController = !!nav.serviceWorker.controller;
  nav.serviceWorker.addEventListener("controllerchange", function () {
    if (reloading || !hadController) return;
    reloading = true;
    location.reload();
  });

  function start() {
    nav.serviceWorker.register("/sw.js").then(function (reg) {
      /* A version already downloaded and waiting (e.g. from an earlier visit). */
      if (reg.waiting && nav.serviceWorker.controller) showBanner(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing;
        if (!w) return;
        w.addEventListener("statechange", function () {
          /* Only offer a refresh when an older version is running; the very first install needs none. */
          if (w.state === "installed" && nav.serviceWorker.controller) showBanner(w);
        });
      });
      /* Check for a new deploy when the app comes back to the front, and every 30 minutes while open. */
      d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") reg.update().catch(function () {}); });
      setInterval(function () { reg.update().catch(function () {}); }, 30 * 60 * 1000);
    }).catch(function () {});
    killIfRemoved();
  }
  if (d.readyState === "complete") start(); else window.addEventListener("load", start);
})();
