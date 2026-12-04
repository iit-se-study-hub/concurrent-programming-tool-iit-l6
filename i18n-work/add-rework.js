// Re-translation batches for English text that was REWRITTEN (not only added) since data-si.js was built.
// add-batch.js only finds brand-new paths; this also finds paths whose English changed.
// It never renumbers earlier batches (ids.json, ids2.json, ui-en*.json stay as they are).
//   data strings → chunks/rNN.txt, blocks 30001+, ids in ids3.json
//   new interface labels go in the same batches under keys "UI:<english>"
// Steps: node i18n-work/add-rework.js → translate chunks/rNN.txt in Gemini (prompt.txt) → node i18n-work/collect.js
//        → node i18n-work/build-si.js (r batches are applied after c/n batches, before fix batches).
const fs = require("fs"), path = require("path"), vm = require("vm"), cp = require("child_process");
const here = __dirname, dir = path.join(here, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(here, f), "utf8"));
const write = (f, v) => fs.writeFileSync(path.join(here, f), JSON.stringify(v, null, 1));

/* en.si.json = the English that data-si.js was translated from. Made once from en.json before the first rework run. */
if (!fs.existsSync(path.join(here, "en.si.json"))) fs.copyFileSync(path.join(here, "en.json"), path.join(here, "en.si.json"));
const base = read("en.si.json");
const oldUi = read("ui-en.json"), oldUi2 = fs.existsSync(path.join(here, "ui-en-2.json")) ? read("ui-en-2.json") : [];

cp.execFileSync(process.execPath, [path.join(here, "extract.js")], { stdio: "inherit" }); // refreshes en.json and ui-en.json
const en = read("en.json"), uiNow = read("ui-en.json");
write("ui-en.json", oldUi);                                                                // keep the original interface numbering

const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, "data-si.js"), "utf8") + ";this.SI=SI;this.SI_UI=SI_UI;", ctx);
const changed = Object.keys(en).filter((k) => !(k in ctx.SI) || base[k] !== en[k]);
const newUi = uiNow.filter((s) => !oldUi.includes(s) && !oldUi2.includes(s) && !(s in ctx.SI_UI));
const items = [...changed.map((k) => [k, en[k]]), ...newUi.map((s) => ["UI:" + s, s])];

const ids3 = {}; items.forEach(([k], i) => (ids3[30001 + i] = k));
write("ids3.json", ids3);
for (const f of fs.readdirSync(path.join(here, "chunks"))) if (/^r\d+\.txt$/.test(f)) fs.unlinkSync(path.join(here, "chunks", f));
const chunks = []; let cur = "";
items.forEach(([, t], i) => { const b = "<<" + (30001 + i) + ">>\n" + String(t).replace(/\r/g, "") + "\n"; if (cur && cur.length + b.length > 6500) { chunks.push(cur); cur = ""; } cur += b; });
if (cur) chunks.push(cur);
chunks.forEach((c, i) => fs.writeFileSync(path.join(here, "chunks", "r" + String(i + 1).padStart(2, "0") + ".txt"), c));
console.log(`changed data strings: ${changed.length} (new ${changed.filter((k) => !(k in ctx.SI)).length}), new interface labels: ${newUi.length}`);
console.log(`batches: ${chunks.map((c, i) => "r" + String(i + 1).padStart(2, "0") + " (" + c.length + " chars)").join(", ")}`);
