/* ============================================================
   app.js — bootstrap: load data, wire toggles, clock, nav
   ============================================================ */
(function () {
  "use strict";

  var THEMES = ["vga", "amber", "green"];

  function storageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  /* ---------------- Theme ---------------- */

  function currentTheme() {
    var value = document.documentElement.getAttribute("data-theme");
    return THEMES.indexOf(value) !== -1 ? value : "vga";
  }

  function setTheme(theme) {
    if (THEMES.indexOf(theme) === -1) theme = "vga";
    document.documentElement.setAttribute("data-theme", theme);
    storageSet("zouxtr.theme", theme);
    syncThemeButton();
  }

  function cycleTheme() {
    var next = THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length];
    setTheme(next);
  }

  function syncThemeButton() {
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    var theme = currentTheme();
    button.textContent = "THEME:" + theme.toUpperCase();
    button.setAttribute("aria-label", "Switch colour theme (current: " + theme + ")");
  }

  /* ---------------- CRT ---------------- */

  function crtIsOff() {
    return document.documentElement.classList.contains("crt-off");
  }

  function setCrt(off) {
    document.documentElement.classList.toggle("crt-off", off);
    storageSet("zouxtr.crt", off ? "off" : "on");
    syncCrtButton();
  }

  function toggleCrt() {
    setCrt(!crtIsOff());
  }

  function syncCrtButton() {
    var button = document.getElementById("crt-toggle");
    if (!button) return;
    var off = crtIsOff();
    button.textContent = off ? "CRT:OFF" : "CRT:ON";
    button.dataset.state = off ? "off" : "on";
    button.setAttribute("aria-pressed", off ? "false" : "true");
    button.setAttribute("aria-label", off ? "Enable CRT effect" : "Disable CRT effect");
  }

  /* ---------------- Clock ---------------- */

  var WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function startClock() {
    var target = document.getElementById("clock");
    if (!target) return;

    function tick() {
      var now = new Date();
      target.textContent =
        WEEKDAYS[now.getDay()] + " " +
        pad(now.getDate()) + " " +
        now.toLocaleString("en-GB", { month: "short" }).toUpperCase() + " " +
        now.getFullYear() + "  " +
        pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
    }

    tick();
    window.setInterval(tick, 1000);
  }

  /* ---------------- Nav highlight ---------------- */

  function startSectionSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".menubar__item[href^='#']"));
    if (links.length === 0 || !("IntersectionObserver" in window)) return;

    var map = Object.create(null);
    links.forEach(function (link) {
      map[link.getAttribute("href").slice(1)] = link;
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var link = map[entry.target.id];
          if (!link) return;
          if (entry.isIntersecting) {
            links.forEach(function (item) {
              item.removeAttribute("aria-current");
            });
            link.setAttribute("aria-current", "true");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    Object.keys(map).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  /* ---------------- Init ---------------- */

  function init() {
    syncThemeButton();
    syncCrtButton();
    startClock();
    startSectionSpy();

    var themeButton = document.getElementById("theme-toggle");
    if (themeButton) themeButton.addEventListener("click", cycleTheme);

    var crtButton = document.getElementById("crt-toggle");
    if (crtButton) crtButton.addEventListener("click", toggleCrt);

    document.addEventListener("zouxtr:theme", syncThemeButton);
    document.addEventListener("zouxtr:crt", syncCrtButton);

    if (window.ProjectPrompt) window.ProjectPrompt.init();

    window.ProjectData.load()
      .then(function (dataset) {
        window.ProjectRender.mount(dataset);
        if (window.ProjectBoot) window.ProjectBoot.start(dataset.projects.length);
      })
      .catch(function (error) {
        window.ProjectRender.fail(error);
        if (window.ProjectBoot) window.ProjectBoot.start(0);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
