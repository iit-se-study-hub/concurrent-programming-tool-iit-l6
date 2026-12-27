// Opens every CW section in English and Sinhala (headless Chrome) and reports what differs. usage: node verify.js <site url> [old site url] [screenshot dir]
const path = require("path"), cp = require("child_process"), pp = require(path.join(cp.execSync("npm root -g").toString().trim(), "puppeteer-core"));
(async () => {
  const b = await pp.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  async function run(url, lang, w) {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); await p.setViewport({ width: w, height: 900 });
    await p.evaluateOnNewDocument((l) => { localStorage.setItem("cpr:lang", JSON.stringify(l)); localStorage.setItem("cpr:seen:game-intro", "true"); }, lang);
    await p.goto(url, { waitUntil: "load" }); await p.evaluate(() => document.getElementById("m-cw").click());
    const r = await p.evaluate(async () => { const v = document.getElementById("v-cw"), o = {};
      for (const s of [...v.querySelectorAll("[data-cw-sec]")].map((x) => x.dataset.cwSec)) { v.querySelector(`[data-cw-sec="${s}"]`).click(); await new Promise((r) => setTimeout(r, 200)); v.querySelectorAll("details").forEach((d) => (d.open = true));
        const left = []; if (window.REHEARSAL_CWI && I18N.lang === "si") REHEARSAL_CWI.units(v, (k) => { if (!/[\u0D80-\u0DFF]/.test(k) && k.split(" ").length > 3) left.push(k); });
        const cl = v.querySelector("#cw-body").cloneNode(true); cl.querySelectorAll(".cwa-t, .cwa-w, input, [data-a=play], iframe, .cwa-big, .cw-clip-v").forEach((x) => x.remove());
        cl.querySelectorAll(".on").forEach((x) => x.classList.remove("on")); cl.querySelectorAll('[class=""]').forEach((x) => x.removeAttribute("class"));
        o[s] = { go: v.querySelectorAll("[data-cw-go]").length, code: v.querySelectorAll("code").length, over: document.documentElement.scrollWidth > innerWidth, raw: /«|»|\*\*|<\/?g\d|&lt;g\d/.test(v.innerText), left, html: cl.innerHTML }; }
      return o; });
    return { p, r, errs };
  }
  const [U, OLD, SHOT] = process.argv.slice(2), en = await run(U, "en", 1300), si = await run(U, "si", 1300), ph = await run(U, "si", 390), old = OLD ? await run(OLD, "en", 1300) : null;
  for (const s in en.r) { const e = en.r[s], x = si.r[s]; console.log(s, "links", e.go, x.go, "code", e.code, x.code, "overflow", x.over, ph.r[s].over, "raw marks", e.raw, x.raw, old ? "English same as before: " + (old.r[s].html === e.html) : ""); x.left.forEach((k) => console.log("   still English:", k.slice(0, 110))); }
  console.log("errors", en.errs, si.errs, ph.errs);
  const q = await si.p.evaluate(async () => { const v = document.getElementById("v-cw"), w = (n) => new Promise((r) => setTimeout(r, n)), o = {}; v.querySelector('[data-cw-sec="s1"]').click(); await w(1500);
    o.caption = v.querySelector(".cwa-t").innerText; o.play = v.querySelector("[data-a=play]").textContent;
    v.querySelector("[data-cw-spec]").click(); o.spec = document.querySelector(".cw-pop h2").innerText + " / " + document.querySelector(".sp-jump button").innerText; document.querySelector(".cw-pop-x").click();
    v.querySelector("[data-cw-go]").click(); o.point = document.querySelector(".cw-pop h2").innerText + " / " + document.querySelector(".cw-pop-f").innerText; document.querySelector(".cw-pop-x").click();
    v.querySelector("[data-cw-at]").click(); await w(300); o.line = document.querySelector(".cw-pop h2").innerText; document.querySelector(".cw-pop-x").click();
    v.querySelector("[data-cw-sec=quiz]").click(); v.querySelectorAll(".cw-q")[0].querySelectorAll(".cw-opt").forEach((x) => x.click()); o.why = v.querySelector(".cw-why").hidden === false && v.querySelector(".cw-why").innerText.slice(0, 90);
    document.querySelector('#lang [data-lang="en"]').click(); await w(200); o.toEn = document.querySelector("#v-cw .cw-nav").innerText.replace(/\n/g, " | "); document.querySelector('#lang [data-lang="si"]').click(); await w(200); o.toSi = document.querySelector("#v-cw .cw-nav").innerText.replace(/\n/g, " | "); return o; });
  console.log(q);
  if (SHOT) { for (const [n, r] of [["wide", si], ["phone", ph]]) { await r.p.evaluate(() => { document.querySelector('[data-cw-sec="s1"]').click(); }); await new Promise((r) => setTimeout(r, 2500)); await r.p.evaluate(() => { const c = document.querySelectorAll(".cw-card")[1]; scrollTo(0, c.getBoundingClientRect().top + scrollY - 130); }); await new Promise((r) => setTimeout(r, 1500)); await r.p.screenshot({ path: path.join(SHOT, "cw-" + n + ".png") }); } }
  await b.close();
})();
