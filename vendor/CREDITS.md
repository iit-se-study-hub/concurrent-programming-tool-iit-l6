# Third-party files

| File | What | Version | Licence | Source |
|---|---|---|---|---|
| `three.module.min.js`, `three.core.min.js` | Three.js 3D library (unmodified minified ES module build; `three.module.min.js` imports `./three.core.min.js`) | r185 (npm `three@0.185.0`) | MIT, see `three.LICENSE.txt` | https://registry.npmjs.org/three/-/three-0.185.0.tgz, `package/build/` |

Pinned at r185 because it is the newest release that still ships the minified builds (r186 and later ship only unminified files).
Loaded only by `game3d.js` (dynamic `import()`) when someone switches the Game to 3D. No model files are used: every model is built from code.
