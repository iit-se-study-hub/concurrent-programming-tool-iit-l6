// Renders the CW tab in headless Chrome (English) and collects every text to translate → en.json {"CW.n": english}.
// usage: node extract.js <site url>   Needs the global puppeteer-core. Existing numbers are kept (new text gets new ones).
const fs = require("fs"), path = require("path"), cp = require("child_process");
const pp = require(path.join(cp.execSync("npm root -g").toString().trim(), "puppeteer-core"));
(async () => {
  const b = await pp.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const p = await b.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(process.argv[2], { waitUntil: "load" });
  const got = await p.evaluate(() => {
    const out = new Set(), I = REHEARSAL_CWI, add = (s) => { s = I.toKey(s); if (/[A-Za-z]{2}/.test(s)) out.add(s); }, v = document.getElementById("v-cw"), n = {};
    REHEARSAL_CW.render();
    const secs = [...v.querySelectorAll("[data-cw-sec]")].map((x) => x.dataset.cwSec);
    const lesson = /^(Read here|Watch this line|Play clip|Animation|Play): /;   /* built from parts with cx() */
    for (const s of secs) { v.querySelector(`[data-cw-sec="${s}"]`).click(); const k = out.size; I.units(v, (key) => { if (!/^\d+ days left$/.test(key)) out.add(key); }); I.attrs(v, (t) => { if (!lesson.test(t)) add(t); }); n[s] = out.size - k; }
    for (const id of REHEARSAL_CWA.ids) { const a = REHEARSAL_CWA.kit.A[id]; add(a.title); a.steps.forEach((s) => add(s[2])); }
    v.querySelector(`[data-cw-sec="s1"]`).click(); v.querySelector("[data-cw-spec]").click(); const pop = document.querySelector(".cw-pop"); I.units(pop, (k) => out.add(k)); I.attrs(pop, (t) => { if (!lesson.test(t)) add(t); });
    pop.querySelector("[data-cw-x]").click(); v.querySelector("[data-cw-go]").click(); I.units(document.querySelector(".cw-pop-f"), (k) => out.add(k));
    return { list: [...out], n };
  });
  await b.close();
  for (const f of ["cw.js", "cw-anim.js"]) for (const m of fs.readFileSync(path.join(__dirname, "../..", f), "utf8").matchAll(/\bcx\("((?:[^"\\]|\\.)*)"/g)) got.list.push(JSON.parse(`"${m[1]}"`).trim());
  const file = path.join(__dirname, "en.json"), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {}, byText = {}; for (const k in old) byText[old[k]] = k;
  let next = Math.max(0, ...Object.keys(old).map((k) => +k.slice(3))) + 1; const en = {};
  for (const s of new Set(got.list)) en[byText[s] || "CW." + next++] = s;
  fs.writeFileSync(file, JSON.stringify(en, null, 1));
  console.log(got.n, Object.keys(en).length, "strings", Object.values(en).join("").length, "chars", errs.length ? "PAGE ERRORS " + errs.join(" | ") : "");
})();
