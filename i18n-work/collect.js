// Moves Gemini reply downloads (named *.txt or stuck as *.tmp) from Downloads into out/<batch>.txt, matched by their first <<n>> block.
// Only files modified in the last 3 hours that start with a <<n>> marker are touched.
const fs = require("fs"), path = require("path"), os = require("os");
const dl = path.join(os.homedir(), "Downloads");
const starts = fs.readdirSync(path.join(__dirname, "chunks")).filter((f) => /^(c|n|r|ui|uib|fix)\d+\.txt$/.test(f)).sort()
  .map((f) => [f, +fs.readFileSync(path.join(__dirname, "chunks", f), "utf8").match(/^<<(\d+)>>/)[1]]);
fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });
const recent = Date.now() - 3 * 3600e3;
for (const f of fs.readdirSync(dl)) {
  if (!/\.(tmp|txt)$/i.test(f)) continue;
  const p = path.join(dl, f), st = fs.statSync(p); if (!st.isFile() || st.mtimeMs < recent || st.size > 200e3) continue;
  const t = fs.readFileSync(p, "utf8").replace(/^﻿/, "");
  const m = t.match(/^\s*(?:```\w*\s*)?<<(\d+)>>/); if (!m) continue;
  const hit = starts.find(([, s]) => s === +m[1]); if (!hit) { console.log(f, "starts at", m[1], "- no batch starts there, left alone"); continue; }
  const n = (t.match(/^<<\d+>>\s*$/gm) || []).length, want = (fs.readFileSync(path.join(__dirname, "chunks", hit[0]), "utf8").match(/^<<\d+>>$/gm) || []).length;
  fs.writeFileSync(path.join(__dirname, "out", hit[0]), t); fs.unlinkSync(p);
  console.log(f, "->", "out/" + hit[0], n + "/" + want, "blocks");
}
