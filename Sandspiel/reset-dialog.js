const resetDialog = document.getElementById("reset-dialog");
window.askSandspielReset = function (clearWorld) {
  if (resetDialog.open) return;
  resetDialog.returnValue = "cancel";
  resetDialog.addEventListener("close", () => {
    if (resetDialog.returnValue === "clear") clearWorld();
  }, {once: true});
  resetDialog.showModal();
};
