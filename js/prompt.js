/* ============================================================
   prompt.js — whitelisted C:\> command line
   Depends on window.ProjectDataset (set by render.js:mount)
   ============================================================ */
(function () {
  "use strict";

  var history = [];
  var historyIndex = 0;

  function output() {
    return document.getElementById("prompt-output");
  }

  function print(text, className) {
    var box = output();
    if (!box) return;
    var line = document.createElement("div");
    if (className) line.className = className;
    line.textContent = text;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  function echo(command) {
    print("C:\\> " + command, "out-echo");
  }

  function clear() {
    var box = output();
    if (box) box.textContent = "";
  }

  function openUrl(url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function dataset() {
    return window.ProjectDataset || { projects: [], owner: "zouxtr" };
  }

  function findProject(query) {
    if (!query) return null;
    var needle = query.toLowerCase();
    var projects = dataset().projects;
    for (var i = 0; i < projects.length; i += 1) {
      if (projects[i].name.toLowerCase() === needle) return projects[i];
    }
    for (var j = 0; j < projects.length; j += 1) {
      if (projects[j].name.toLowerCase().indexOf(needle) === 0) return projects[j];
    }
    return null;
  }

  function applyTheme(value) {
    var themes = ["vga", "amber", "green"];
    var next = value;

    if (!next) {
      var current = document.documentElement.getAttribute("data-theme") || "vga";
      next = themes[(themes.indexOf(current) + 1) % themes.length];
    }

    if (themes.indexOf(next) === -1) {
      print("THEME: expected vga, amber or green", "out-err");
      return;
    }

    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("zouxtr.theme", next);
    } catch (e) {}
    document.dispatchEvent(new CustomEvent("zouxtr:theme", { detail: next }));
    print("theme -> " + next.toUpperCase(), "out-ok");
  }

  function applyCrt(value) {
    var off;
    if (value === "on") off = false;
    else if (value === "off") off = true;
    else off = !document.documentElement.classList.contains("crt-off");

    document.documentElement.classList.toggle("crt-off", off);
    try {
      localStorage.setItem("zouxtr.crt", off ? "off" : "on");
    } catch (e) {}
    document.dispatchEvent(new CustomEvent("zouxtr:crt", { detail: off ? "off" : "on" }));
    print("CRT " + (off ? "disabled" : "enabled"), "out-ok");
  }

  var COMMANDS = {
    help: {
      usage: "HELP",
      about: "list available commands",
      run: function () {
        print("Available commands:", "out-ok");
        [
          ["HELP", "this list"],
          ["DIR / LS", "list all projects"],
          ["ABOUT", "jump to the about section"],
          ["PROJECTS", "jump to the projects section"],
          ["OPEN <name>", "open a project's GitHub repository"],
          ["SITE <name>", "open a project's live website"],
          ["GITHUB", "open github.com/zouxtr"],
          ["THEME [vga|amber|green]", "switch the phosphor palette"],
          ["CRT [on|off]", "toggle the CRT overlay"],
          ["CLEAR / CLS", "clear this output"]
        ].forEach(function (row) {
          print("  " + row[0].padEnd(24, " ") + row[1], "out-dim");
        });
      }
    },
    dir: {
      usage: "DIR",
      about: "list all projects",
      run: function () {
        var projects = dataset().projects;
        if (projects.length === 0) {
          print("No projects loaded.", "out-err");
          return;
        }
        print(" C:\\PROJECTS\\", "out-dim");
        print("", null);
        projects.forEach(function (project) {
          print(
            "  " + project.name.padEnd(28, " ") +
              project.language.padEnd(12, " ") +
              String(project.stars) + " \u2605",
            null
          );
        });
        print("", null);
        print("  " + projects.length + " file(s)", "out-ok");
      }
    },
    ls: { alias: "dir" },
    about: {
      usage: "ABOUT",
      about: "jump to the about section",
      run: function () {
        goTo("about");
        print("-> ABOUT ME", "out-ok");
      }
    },
    projects: {
      usage: "PROJECTS",
      about: "jump to the projects section",
      run: function () {
        goTo("projects");
        print("-> PROJECTS", "out-ok");
      }
    },
    github: {
      usage: "GITHUB",
      about: "open github.com/zouxtr",
      run: function () {
        openUrl("https://github.com/zouxtr");
        print("opening https://github.com/zouxtr", "out-ok");
      }
    },
    open: {
      usage: "OPEN <name>",
      about: "open a project's GitHub repository",
      run: function (args) {
        var project = findProject(args[0]);
        if (!project) return notFound(args[0]);
        openUrl(project.repoUrl);
        print("opening " + project.name + " -> " + project.repoUrl, "out-ok");
      }
    },
    site: {
      usage: "SITE <name>",
      about: "open a project's live website",
      run: function (args) {
        var project = findProject(args[0]);
        if (!project) return notFound(args[0]);
        openUrl(project.websiteUrl);
        print("opening " + project.name + " -> " + project.websiteUrl, "out-ok");
        if (project.websiteIsPlaceholder) {
          print("  note: this is a placeholder URL — edit data/projects.json", "out-dim");
        }
      }
    },
    theme: {
      usage: "THEME [vga|amber|green]",
      about: "switch the phosphor palette",
      run: function (args) {
        applyTheme(args[0]);
      }
    },
    crt: {
      usage: "CRT [on|off]",
      about: "toggle the CRT overlay",
      run: function (args) {
        if (args[0] && args[0] !== "on" && args[0] !== "off") {
          print("CRT: expected on or off", "out-err");
          return;
        }
        applyCrt(args[0]);
      }
    },
    clear: {
      usage: "CLEAR",
      about: "clear this output",
      run: clear
    },
    cls: { alias: "clear" }
  };

  function resolve(name) {
    var entry = COMMANDS[name];
    if (entry && entry.alias) entry = COMMANDS[entry.alias];
    return entry || null;
  }

  function notFound(query) {
    print('No project matches "' + (query || "") + '". Try DIR.', "out-err");
  }

  function goTo(id) {
    var target = document.getElementById(id);
    if (!target) return;
    var reduced =
      document.documentElement.getAttribute("data-motion") === "reduced" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function execute(raw) {
    var line = String(raw || "").trim();
    if (line === "") return;

    echo(line);
    history.push(line);
    if (history.length > 50) history.shift();
    historyIndex = history.length;

    var parts = line.split(/\s+/);
    var name = parts[0].toLowerCase();
    var args = parts.slice(1).map(function (part) {
      return part.toLowerCase();
    });

    var command = resolve(name);
    if (!command) {
      print("BAD COMMAND OR FILE NAME", "out-err");
      print('  "' + parts[0] + '" is not recognised. Type HELP.', "out-dim");
      return;
    }

    try {
      command.run(args);
    } catch (error) {
      print("ERROR: " + (error && error.message ? error.message : String(error)), "out-err");
      console.error(error);
    }
  }

  function init() {
    var form = document.getElementById("prompt-form");
    var input = document.getElementById("prompt-input");
    if (!form || !input) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      execute(input.value);
      input.value = "";
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "ArrowUp") {
        if (history.length === 0) return;
        event.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        input.value = history[historyIndex] || "";
        input.setSelectionRange(input.value.length, input.value.length);
      } else if (event.key === "ArrowDown") {
        if (history.length === 0) return;
        event.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        input.value = history[historyIndex] || "";
      } else if (event.key === "Escape") {
        input.value = "";
        input.blur();
      }
    });

    print("ZOUXTR-OS command interpreter ready.", "out-ok");
    print("Type HELP for the command list. Try THEME amber, CRT off or OPEN cube.", "out-dim");
  }

  window.ProjectPrompt = { init: init, execute: execute };
})();
