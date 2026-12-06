"use strict";
const canvas = document.querySelector("#sand-canvas");
const toggle = document.querySelector("#desktop-brush");
let enabled = false;
let stroke = false;

function endStroke() {
  if (!stroke) return;
  stroke = false;
  document.body.dispatchEvent(new MouseEvent("mouseup", {bubbles:true, button:0}));
}
toggle.addEventListener("click", () => {
  if (!window.u || !window.UI) return;
  enabled = !enabled;
  endStroke();
  if (enabled && window.paused) window.UI.play();
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.textContent = enabled ? "停止移动绘制" : "移动绘制";
});
// Use Sandspiel's own brush and wind handlers, including their undo snapshots.
canvas.addEventListener("mousemove", e => {
  if (!enabled || stroke || e.buttons) return;
  stroke = true;
  canvas.dispatchEvent(new MouseEvent("mousedown", {
    bubbles:true, cancelable:true, button:0, buttons:1,
    clientX:e.clientX, clientY:e.clientY
  }));
}, true);
canvas.addEventListener("mouseleave", endStroke);
document.addEventListener("mouseup", () => { stroke = false; });
window.addEventListener("blur", endStroke);
document.addEventListener("visibilitychange", () => { if(document.hidden) endStroke(); });
