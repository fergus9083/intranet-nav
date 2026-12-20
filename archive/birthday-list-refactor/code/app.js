/* birthday-v3 minimal progressive enhancement.
 * No inline scripts; this file is loaded via <script src defer>.
 * - auto-hide toast after 5s and clear undo query param
 * - confirm duplicate submit is handled server-side; no other critical logic depends on JS
 */
(function () {
  "use strict";

  function setupToast() {
    var toast = document.querySelector(".toast");
    if (!toast) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hideMs = 5000;
    window.setTimeout(function () {
      if (toast && toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
      // clean URL (remove undo params) without reload
      try {
        var url = new URL(window.location.href);
        if (url.searchParams.has("undo") || url.searchParams.has("undo_name")) {
          url.searchParams.delete("undo");
          url.searchParams.delete("undo_name");
          window.history.replaceState({}, "", url.pathname + (url.search ? url.search : ""));
        }
      } catch (e) {}
    }, hideMs);
  }

  function setupDeleteDetails() {
    // close other open delete popovers when one opens
    var pops = document.querySelectorAll(".delete-pop");
    if (!pops.length) return;
    pops.forEach(function (pop) {
      pop.addEventListener("toggle", function () {
        if (!pop.open) return;
        pops.forEach(function (other) {
          if (other !== pop) other.open = false;
        });
      });
    });
    document.addEventListener("click", function (e) {
      pops.forEach(function (pop) {
        if (pop.open && !pop.contains(e.target)) pop.open = false;
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        pops.forEach(function (pop) { pop.open = false; });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setupToast();
      setupDeleteDetails();
    });
  } else {
    setupToast();
    setupDeleteDetails();
  }
})();
