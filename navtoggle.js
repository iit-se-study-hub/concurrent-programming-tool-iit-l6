/* Show or hide the floating lesson controls (Previous / Next, pen, dock) from the settings menu, on any screen.
   Phones can also tap the lesson to toggle them, like a video player. Hidden by default on phones only;
   the choice is remembered on this device.
   A tap does NOT toggle when it lands on something that already reacts to taps: buttons, links, form fields,
   dotted words, pictures that enlarge, questions that open, or a lesson point that the tap is selecting
   (tapping the point you are already on does toggle). Selecting text does not toggle either. */
(() => {
const nav = document.getElementById("nav"), view = document.getElementById("v-learn");
if (!nav || !view) return;
const phone = matchMedia("(max-width: 640px)");
const KEY = "rehearsal:nav-off", SEEN = "rehearsal:nav-hint";
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

const st = document.createElement("style");
st.textContent = `
/* Any screen size: the settings switch hides the lesson controls, and the lesson takes back the room they kept free. */
.nav { transition: transform .22s ease, opacity .22s ease }
body.nav-off .nav { opacity: 0; pointer-events: none }
body.nav-off .nav[data-dock="bottom"] { transform: translate(-50%, 160%) }
body.nav-off .nav[data-dock="right"] { transform: translate(160%, -50%) }
body.nav-off .nav[data-dock="left"] { transform: translate(-160%, -50%) }
body.nav-off[data-dock="right"] main.wrap { padding-right: max(16px, env(safe-area-inset-right, 0px)) }
body.nav-off[data-dock="left"] main.wrap { padding-left: max(16px, env(safe-area-inset-left, 0px)) }
body.nav-off[data-dock="bottom"] #v-learn { padding-bottom: 16px }
@media (max-width: 640px) {
  body.nav-off .nav[data-dock="bottom"] { transform: translateY(160%) }
  body.nav-off[data-dock="right"] main.wrap { padding-right: max(12px, env(safe-area-inset-right, 0px)) }
  body.nav-off[data-dock="left"] main.wrap { padding-left: max(12px, env(safe-area-inset-left, 0px)) }
}
.nt-toast { position: fixed; left: 50%; bottom: max(18px, env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 30; max-width: calc(100vw - 32px); padding: 8px 14px; border-radius: 999px;
  background: var(--fg, #0B1220); color: var(--bg, #fff); font: 600 13px/1.3 var(--f-display, system-ui, sans-serif); box-shadow: 0 6px 24px rgba(0,0,0,.3); pointer-events: none; text-align: center; transition: opacity .3s }
@media (prefers-reduced-motion: reduce) { .nav, .nt-toast { transition: none } }
`;
document.head.appendChild(st);

let toast = null, gone = 0;
function hint() {
  const n = +(get(SEEN) || 0); if (n >= 2) return;   /* explain it the first couple of times only */
  set(SEEN, String(n + 1));
  if (toast) toast.remove();
  toast = document.createElement("div"); toast.className = "nt-toast"; toast.setAttribute("role", "status");
  toast.textContent = "Controls hidden. Tap the lesson to show them again.";
  document.body.appendChild(toast);
  clearTimeout(gone); gone = setTimeout(() => { if (toast) { toast.style.opacity = "0"; setTimeout(() => { if (toast) { toast.remove(); toast = null; } }, 320); } }, 2600);
}
function setOff(off, user) {
  document.body.classList.toggle("nav-off", off);
  nav.setAttribute("aria-hidden", off ? "true" : "false");
  if (user) { set(KEY, off ? "1" : "0"); if (off) hint(); else if (toast) { toast.remove(); toast = null; } }
}
/* Until this device chooses (the Lesson buttons switch in the settings menu, topbar.js, via REHEARSAL_NAV):
   hidden on phones, shown on tablets and computers. */
const saved = get(KEY);
setOff(saved === null ? phone.matches : saved !== "0", false);
window.REHEARSAL_NAV = { get off() { return document.body.classList.contains("nav-off"); }, set: (off) => { setOff(off, false); set(KEY, off ? "1" : "0"); } };

const REACTS = "button, a, input, select, textarea, label, summary, details, canvas, video, audio, .term, .nav, [data-img], [data-ref], [role='button'], [contenteditable], .rp-dlg, .tn-sheet, .tip";
document.addEventListener("click", (e) => {
  if (!phone.matches || view.hidden || e.defaultPrevented) return;
  /* app.js handles a tap on a lesson point first and redraws the points, so by now the tapped element may be off the page.
     composedPath() still holds the elements as they were when the tap happened. */
  const path = (e.composedPath ? e.composedPath() : []).filter((n) => n.nodeType === 1);
  if (!path.includes(view) || path.some((n) => n.matches(REACTS))) return;
  /* If that tap moved to another point (or revealed one in Recall), leave the controls alone. */
  const step = path.find((n) => n.classList.contains("step"));
  const recall = !!document.querySelector('.modes button[data-mode="recall"][aria-pressed="true"]');
  if (step && (recall || !step.classList.contains("cur"))) return;
  if (window.getSelection && String(window.getSelection()).trim()) return;
  setOff(!document.body.classList.contains("nav-off"), true);
});
})();
