// Splits en.json into numbered batches (chunks/cNN.txt) of about 6500 characters for Gemini, and ui-en.json into uiN.txt (blocks 9001+).
const fs = require("fs"), path = require("path");
const en = require("./en.json"), keys = Object.keys(en), ui = require("./ui-en.json");
const ids = {}; keys.forEach((k, i) => ids[i + 1] = k);
fs.writeFileSync(path.join(__dirname, "ids.json"), JSON.stringify(ids, null, 1));
fs.mkdirSync(path.join(__dirname, "chunks"), { recursive: true });
fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });
const pack = (items, prefix, limit) => {
  const chunks = []; let cur = "";
  items.forEach(([n, text]) => {
    const block = "<<" + n + ">>\n" + String(text).replace(/\r/g, "") + "\n";
    if (cur && cur.length + block.length > limit) { chunks.push(cur); cur = ""; }
    cur += block;
  });
  if (cur) chunks.push(cur);
  chunks.forEach((c, i) => fs.writeFileSync(path.join(__dirname, "chunks", prefix + String(i + 1).padStart(2, "0") + ".txt"), c));
  return chunks.map((c) => c.length);
};
console.log("data", pack(keys.map((k, i) => [i + 1, en[k]]), "c", 6500).join(" "));
console.log("ui", pack(ui.map((s, i) => [9001 + i, s]), "ui", 6500).join(" "));
