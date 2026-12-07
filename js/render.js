/* ============================================================
   render.js — build DIR table and project cards from data
   Exposes window.ProjectRender.mount(dataset) and .fail(error)
   ============================================================ */
(function () {
  "use strict";

  var MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  var LANG_COLORS = {
    lua: "--c-bblue",
    html: "--c-yellow",
    typescript: "--c-bcyan",
    javascript: "--c-yellow",
    python: "--c-bgreen",
    svelte: "--c-bred"
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function formatDate(iso) {
    var date = new Date(iso);
    return date.getUTCFullYear() + "-" + pad(date.getUTCMonth() + 1) + "-" + pad(date.getUTCDate());
  }

  function formatShortDate(iso) {
    var date = new Date(iso);
    return pad(date.getUTCDate()) + " " + MONTHS[date.getUTCMonth()] + " " + date.getUTCFullYear();
  }

  function languageColor(language) {
    var token = LANG_COLORS[String(language).toLowerCase()];
    return token ? "var(" + token + ")" : "var(--fg-dim)";
  }

  function cardId(name) {
    return "project-" + name;
  }

  /* ---------------- DIR table ---------------- */

  function buildDirRow(project) {
    var row = el("tr");
    if (project.featured) row.className = "is-featured";

    var nameCell = el("td", "col-name");
    if (project.featured) nameCell.appendChild(el("span", "feature-star", "\u2605 "));
    var nameButton = el("button", "dir-table__name", project.name);
    nameButton.type = "button";
    nameButton.dataset.target = cardId(project.name);
    nameButton.setAttribute("aria-label", "Jump to " + project.name + " card");
    nameCell.appendChild(nameButton);
    row.appendChild(nameCell);

    var langCell = el("td", null, project.language);
    langCell.style.color = languageColor(project.language);
    langCell.dataset.label = "Language";
    row.appendChild(langCell);

    var starsCell = el("td", "col-size", String(project.stars));
    starsCell.dataset.label = "Stars";
    row.appendChild(starsCell);

    var dateCell = el("td", "col-date", formatDate(project.updated));
    dateCell.dataset.label = "Updated";
    row.appendChild(dateCell);

    return row;
  }

  function fillDirTable(dataset) {
    var body = document.getElementById("dir-body");
    if (!body) return;

    body.textContent = "";
    dataset.projects.forEach(function (project) {
      body.appendChild(buildDirRow(project));
    });

    var summaries = document.getElementById("dir-summary");
    if (summaries) {
      var languages = {};
      dataset.projects.forEach(function (project) {
        languages[project.language] = (languages[project.language] || 0) + 1;
      });
      var langCount = Object.keys(languages).length;
      summaries.textContent =
        dataset.projects.length + " file(s)  " + langCount + " language(s)  " + formatDate(dataset.syncedAt);
    }

    var foot = document.getElementById("dir-foot");
    if (foot) {
      foot.textContent =
        "     " + dataset.projects.length + " public repositories\n" +
        "     " + countLiveSites(dataset) + " with a live website\n" +
        "     All repositories owned by github.com/" + dataset.owner;
    }

    body.addEventListener("click", function (event) {
      var button = event.target.closest(".dir-table__name");
      if (!button) return;
      var card = document.getElementById(button.dataset.target);
      if (!card) return;
      card.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
      card.setAttribute("tabindex", "-1");
      card.focus({ preventScroll: true });
    });
  }

  /* ---------------- Cards ---------------- */

  function buildScreenshot(project) {
    var shot = el("div", "card__shot");

    /* Start in the NO SIGNAL state. It is only replaced once a real image
       (non-zero dimensions) successfully decodes, so empty placeholder files
       always show the fallback regardless of event timing. */
    var fallback = buildNoSignal(project);
    shot.appendChild(fallback);

    var img = el("img", "card__shot-img");
    img.alt = "Screenshot of " + project.name;
    img.decoding = "async";
    img.width = 1280;
    img.height = 720;

    img.addEventListener("load", function () {
      if (img.naturalWidth > 0) {
        img.classList.add("is-loaded");
        if (fallback.parentNode) fallback.parentNode.removeChild(fallback);
      }
    });

    shot.appendChild(img);
    img.src = project.screenshot;

    return shot;
  }

  function buildNoSignal(project) {
    var wrapper = el("div", "no-signal");
    wrapper.appendChild(el("span", "no-signal__hint", project.screenshot));
    return wrapper;
  }

  function buildCard(project) {
    var card = el("article", "card");
    card.id = cardId(project.name);
    card.setAttribute("aria-labelledby", cardId(project.name) + "-title");
    if (project.featured) card.classList.add("card--featured");

    var bar = el("div", "card__bar");
    var name = el("h3", "card__name", project.name);
    name.id = cardId(project.name) + "-title";
    bar.appendChild(name);
    if (project.featured) {
      bar.appendChild(el("span", "card__badge", "PRIMARY"));
    }
    var lang = el("span", "card__lang", project.language);
    if (!project.featured) {
      lang.style.color = languageColor(project.language);
    }
    bar.appendChild(lang);
    card.appendChild(bar);

    card.appendChild(buildScreenshot(project));

    var body = el("div", "card__body");
    body.appendChild(el("p", "card__desc", project.description));

    var meta = el("p", "card__meta");
    meta.appendChild(el("span", "meta-star", "\u2605 " + project.stars));
    meta.appendChild(el("span", null, project.language));
    meta.appendChild(el("span", null, "UPD " + formatShortDate(project.updated)));
    body.appendChild(meta);

    if (project.topics.length > 0) {
      var topics = el("ul", "card__topics");
      topics.setAttribute("aria-label", "Topics");
      project.topics.forEach(function (topic) {
        topics.appendChild(el("li", null, topic));
      });
      body.appendChild(topics);
    }

    var actions = el("div", "card__actions");

    var repo = el("a", "btn", "GitHub");
    repo.href = project.repoUrl;
    repo.target = "_blank";
    repo.rel = "noopener noreferrer";
    repo.setAttribute("aria-label", "Open " + project.name + " on GitHub");
    actions.appendChild(repo);

    var site = el("a", "btn btn--ghost", "Website");
    site.href = project.websiteUrl;
    site.target = "_blank";
    site.rel = "noopener noreferrer";
    site.setAttribute("aria-label", "Open the live site for " + project.name);
    if (project.websiteIsPlaceholder) {
      site.classList.add("btn--placeholder");
      site.title = "Placeholder link — edit data/projects.json; this repo has no known live site.";
      site.appendChild(el("span", "btn__hint", "?"));
    }
    actions.appendChild(site);

    body.appendChild(actions);
    card.appendChild(body);
    return card;
  }

  function fillCards(dataset) {
    var grid = document.getElementById("card-grid");
    if (!grid) return;

    grid.textContent = "";
    dataset.projects.forEach(function (project) {
      grid.appendChild(buildCard(project));
    });
    grid.setAttribute("aria-busy", "false");
  }

  /* ---------------- Stats ---------------- */

  function countLiveSites(dataset) {
    return dataset.projects.filter(function (project) {
      return !project.websiteIsPlaceholder;
    }).length;
  }

  function fillStats(dataset) {
    var count = String(dataset.projects.length);
    var sites = String(countLiveSites(dataset));
    var synced = dataset.syncedAt ? formatDate(dataset.syncedAt) : "unknown";

    setText("stat-count", count);
    setText("stat-sites", sites);
    setText("stat-synced", synced);
    setText("foot-count", count);
    setText("foot-sites", sites);
    setText("foot-synced", synced);
    setText("foot-year", String(new Date().getUTCFullYear()));
  }

  function setText(id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function prefersReducedMotion() {
    return (
      document.documentElement.getAttribute("data-motion") === "reduced" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  /* ---------------- Public API ---------------- */

  function mount(dataset) {
    fillDirTable(dataset);
    fillCards(dataset);
    fillStats(dataset);
    window.ProjectDataset = dataset;
  }

  function fail(error) {
    var grid = document.getElementById("card-grid");
    if (grid) {
      grid.textContent = "";
      grid.setAttribute("aria-busy", "false");
      var notice = el("div", "notice");
      notice.appendChild(el("strong", null, "Unable to load data/projects.json"));
      notice.appendChild(el("p", null, error && error.message ? error.message : String(error)));
      var hint = el("p");
      hint.appendChild(document.createTextNode("Serve the folder over HTTP (for example "));
      hint.appendChild(el("code", null, "python3 -m http.server 8080"));
      hint.appendChild(document.createTextNode(") so fetch() is allowed."));
      notice.appendChild(hint);
      grid.appendChild(notice);
    }

    var summary = document.getElementById("dir-summary");
    if (summary) summary.textContent = "directory unavailable";

    var body = document.getElementById("dir-body");
    if (body) {
      body.textContent = "";
      var row = el("tr");
      var cell = el("td", null, "ERROR: cannot read C:\\PROJECTS");
      cell.colSpan = 4;
      cell.style.color = "var(--alert)";
      row.appendChild(cell);
      body.appendChild(row);
    }

    console.error(error);
  }

  window.ProjectRender = { mount: mount, fail: fail };
})();
