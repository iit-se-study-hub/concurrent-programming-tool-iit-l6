// Incremental translation: finds strings that are new since data-si.js was built and writes them as separate batches,
// so the numbering of the original batches (ids.json, ui-en.json) never changes.
//   data strings → chunks/nNN.txt, blocks 20001+, ids in ids2.json
//   interface strings → chunks/uibNN.txt, blocks 9501+, strings in ui-en-2.json
const fs = require("fs"), path = require("path"), vm = require("vm"), cp = require("child_process");
const here = __dirname, dir = path.join(here, "..");
const oldUi = JSON.parse(fs.readFileSync(path.join(here, "ui-en.json"), "utf8"));
cp.execFileSync(process.execPath, [path.join(here, "extract.js")], { stdio: "inherit" }); // refreshes en.json and ui-en.json
const newUiAll = JSON.parse(fs.readFileSync(path.join(here, "ui-en.json"), "utf8"));
fs.writeFileSync(path.join(here, "ui-en.json"), JSON.stringify(oldUi, null, 1)); // keep the original interface numbering
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(dir, "data-si.js"), "utf8") + ";this.SI=SI;this.SI_UI=SI_UI;", ctx);
const en = JSON.parse(fs.readFileSync(path.join(here, "en.json"), "utf8"));
const prev2 = fs.existsSync(path.join(here, "ui-en-2.json")) ? JSON.parse(fs.readFileSync(path.join(here, "ui-en-2.json"), "utf8")) : [];
const newKeys = Object.keys(en).filter((k) => !(k in ctx.SI));
const newUi = [...new Set([...prev2, ...newUiAll.filter((s) => !oldUi.includes(s))])];
const ids2 = {}; newKeys.forEach((k, i) => ids2[20001 + i] = k);
fs.writeFileSync(path.join(here, "ids2.json"), JSON.stringify(ids2, null, 1));
fs.writeFileSync(path.join(here, "ui-en-2.json"), JSON.stringify(newUi, null, 1));
const pack = (items, prefix, limit) => {
  for (const f of fs.readdirSync(path.join(here, "chunks"))) if (f.startsWith(prefix) && /\d+\.txt$/.test(f)) fs.unlinkSync(path.join(here, "chunks", f));
  const chunks = []; let cur = "";
  items.forEach(([n, t]) => { const b = "<<" + n + ">>\n" + String(t).replace(/\r/g, "") + "\n"; if (cur && cur.length + b.length > limit) { chunks.push(cur); cur = ""; } cur += b; });
  if (cur) chunks.push(cur);
  chunks.forEach((c, i) => fs.writeFileSync(path.join(here, "chunks", prefix + String(i + 1).padStart(2, "0") + ".txt"), c));
  return chunks.map((c) => c.length);
};
console.log("new data strings:", newKeys.length, "batches", pack(newKeys.map((k, i) => [20001 + i, en[k]]), "n", 6500).join(" "));
console.log("new ui strings:", newUi.length, "batches", pack(newUi.map((s, i) => [9501 + i, s]), "uib", 6500).join(" "));
