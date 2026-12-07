/* ============================================================
   boot.js — short skippable BIOS-style boot overlay, once/session
   Exposes window.ProjectBoot.start(count)
   ============================================================ */
(function () {
  "use strict";

  var TIMEOUT_MS = 1500;
  var finished = false;

  function prefersReducedMotion() {
    return (
      document.documentElement.getAttribute("data-motion") === "reduced" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  function alreadySeen() {
    try {
      return sessionStorage.getItem("zouxtr.bootSeen") === "1";
    } catch (e) {
      return false;
    }
  }

  function markSeen() {
    try {
      sessionStorage.setItem("zouxtr.bootSeen", "1");
    } catch (e) {}
  }

  function finish(overlay, timer) {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    overlay.hidden = true;
    markSeen();
  }

  function start(count) {
    var overlay = document.getElementById("boot");
    var lines = document.getElementById("boot-lines");
    if (!overlay || !lines) return;

    if (prefersReducedMotion() || alreadySeen()) {
      overlay.hidden = true;
      markSeen();
      return;
    }

    var total = Number.isFinite(count) && count > 0 ? count : 11;

    var script = [
      { text: "ZOUXTR BIOS v1.0  (C) 2026", cls: "boot__line--head" },
      { text: "Memory test .......... 640K OK", cls: "boot__line--ok" },
      { text: "Detecting projects ... " + total + " FOUND", cls: "boot__line--ok" },
      { text: "Mounting C:\\PROJECTS .. OK", cls: "boot__line--ok" },
      { text: "Starting ZOUXTR-OS .... OK", cls: "boot__line--ok" },
      { text: "", cls: null }
    ];

    lines.textContent = "";
    overlay.hidden = false;

    var index = 0;
    var timer;

    function step() {
      if (index >= script.length) {
        finish(overlay, timer);
        return;
      }
      var entry = script[index];
      var line = document.createElement("div");
      if (entry.cls) line.className = entry.cls;
      line.textContent = entry.text;
      lines.appendChild(line);
      index += 1;
      timer = window.setTimeout(step, 180);
    }

    var skip = function () {
      finish(overlay, timer);
    };

    document.addEventListener("keydown", skip, { capture: true, once: true });
    document.addEventListener("pointerdown", skip, { capture: true, once: true });

    overlay.addEventListener("click", skip, { once: true });

    timer = window.setTimeout(step, 120);
    window.setTimeout(function () {
      if (!finished) finish(overlay, timer);
    }, TIMEOUT_MS + script.length * 180);
  }

  window.ProjectBoot = { start: start };
})();
