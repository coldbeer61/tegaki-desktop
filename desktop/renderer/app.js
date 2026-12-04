function timestampName() {
  return 'tegaki_' + new Date().toISOString().slice(0, 19).replace(/[^0-9]/g, '_') + '.png';
}

function isReady() {
  return !!(Tegaki.bg && Tegaki.canvas);
}

// Flatten the drawing and save it through the native Save dialog.
function saveCurrent() {
  return new Promise(function (resolve) {
    Tegaki.flatten().toBlob(async function (blob) {
      const data = await blob.arrayBuffer();
      await window.desktop.saveImage(data, timestampName());
      resolve();
    }, 'image/png');
  });
}

// Open a PNG/JPEG from disk into the canvas (same path as Tegaki's own Open button).
async function openImageFile() {
  if (!isReady()) return;
  const tainted = TegakiHistory.undoStack[0] || TegakiHistory.redoStack[0];
  if ((tainted || Tegaki.saveReplay) && !confirm(TegakiStrings.confirmChangeCanvas)) {
    return;
  }
  const file = await window.desktop.openImage();
  if (!file) return;
  const type = /\.jpe?g$/i.test(file.name) ? 'image/jpeg' : 'image/png';
  const img = new Image();
  img.onload = Tegaki.onOpenImageLoaded;
  img.onerror = Tegaki.onOpenImageError;
  img.src = URL.createObjectURL(new Blob([file.data], { type: type }));
}

function openTegaki() {
  Tegaki.open({
    width: 1024,
    height: 768,

    // "Finish": save a PNG, then go back to editing.
    onDone: async function () {
      await saveCurrent();
      openTegaki(); // resumes the existing session
    },

    // "Cancel" (already confirmed by Tegaki): close the app.
    onCancel: function () {
      window.desktop.quit();
    }
  });
}

// Scroll wheel zooms the canvas. Hold Shift to scroll/pan normally instead.
(function () {
  let acc = 0;
  window.addEventListener('wheel', function (e) {
    if (!isReady() || e.shiftKey || !Tegaki.canvasCnt.contains(e.target)) return;
    e.preventDefault();
    acc += e.deltaY;
    if (Math.abs(acc) < 50) return; // smooths out touchpads
    const dir = acc < 0 ? 1 : -1;
    acc = 0;
    Tegaki.setZoom(Tegaki.zoomLevel + dir);
    TegakiCursor.updateCanvasSize();
  }, { passive: false });
})();

window.desktop.onMenuOpen(openImageFile);
window.desktop.onMenuSave(function () { if (isReady()) saveCurrent(); });

window.addEventListener('DOMContentLoaded', openTegaki);
