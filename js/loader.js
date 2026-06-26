/**
 * Entry loader orchestration.
 * Pure CSS animation drives the visual (see styles.css .loader / #loaderPath).
 * This script only removes the loader from the layout tree after the
 * animation window closes, so it never blocks parsing, paint, or TTI.
 * Total orchestrated window: 480ms wall clock (260ms signal draw +
 * 220ms fade, overlapping), safely inside the 500ms budget. The loader
 * is purely decorative and overlays already-painted, already-interactive
 * content beneath it — the main thread is never blocked, and pointer-events
 * are disabled on the overlay so clicks pass through immediately.
 */
(function () {
  var loader = document.getElementById('loader');
  if (!loader) return;

  var TOTAL_MS = 500;

  window.setTimeout(function () {
    loader.remove();
  }, TOTAL_MS);
})();
