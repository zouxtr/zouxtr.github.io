/* ============================================================
   data.js — load and validate data/projects.json
   Exposes window.ProjectData.load() -> Promise<Dataset>
   ============================================================ */
(function () {
  "use strict";

  var REQUIRED_STRINGS = ["name", "description", "language", "repoUrl", "websiteUrl", "screenshot"];

  function fail(message) {
    throw new Error("[projects] " + message);
  }

  function validateUrl(value, field, name) {
    if (typeof value !== "string" || value.length === 0) {
      fail('project "' + name + '" has an empty "' + field + '"');
    }
    if (!/^https?:\/\/[^\s]+$/i.test(value)) {
      fail('project "' + name + '" has an invalid "' + field + '": ' + value);
    }
  }

  function validateProject(raw, index) {
    if (!raw || typeof raw !== "object") {
      fail("project at index " + index + " is not an object");
    }

    REQUIRED_STRINGS.forEach(function (field) {
      if (typeof raw[field] !== "string" || raw[field].trim() === "") {
        fail("project at index " + index + ' is missing "' + field + '"');
      }
    });

    validateUrl(raw.repoUrl, "repoUrl", raw.name);
    validateUrl(raw.websiteUrl, "websiteUrl", raw.name);

    if (!/^https:\/\/github\.com\/zouxtr\//i.test(raw.repoUrl)) {
      fail(
        'project "' + raw.name + '" does not point at github.com/zouxtr (found ' + raw.repoUrl + ")"
      );
    }

    if (!Number.isFinite(raw.stars)) {
      fail('project "' + raw.name + '" has a non-numeric "stars"');
    }

    if (typeof raw.websiteIsPlaceholder !== "boolean") {
      fail('project "' + raw.name + '" is missing boolean "websiteIsPlaceholder"');
    }

    if (!Array.isArray(raw.topics)) {
      fail('project "' + raw.name + '" is missing "topics" array');
    }

    if (typeof raw.updated !== "string" || Number.isNaN(Date.parse(raw.updated))) {
      fail('project "' + raw.name + '" has an invalid "updated" date');
    }

    if (raw.featured !== undefined && typeof raw.featured !== "boolean") {
      fail('project "' + raw.name + '" has a non-boolean "featured"');
    }

    return {
      name: raw.name,
      description: raw.description,
      language: raw.language,
      stars: raw.stars,
      repoUrl: raw.repoUrl,
      websiteUrl: raw.websiteUrl,
      websiteIsPlaceholder: raw.websiteIsPlaceholder,
      screenshot: raw.screenshot,
      topics: raw.topics.filter(function (t) {
        return typeof t === "string" && t.length > 0;
      }),
      updated: raw.updated,
      featured: raw.featured === true
    };
  }

  function validateDataset(raw) {
    if (!raw || typeof raw !== "object") fail("root is not an object");
    if (raw.owner !== "zouxtr") fail('owner must be "zouxtr" (found "' + raw.owner + '")');
    if (!Array.isArray(raw.projects)) fail('"projects" must be an array');
    if (raw.projects.length === 0) fail('"projects" is empty');

    var seen = Object.create(null);
    var projects = raw.projects.map(function (project, index) {
      var clean = validateProject(project, index);
      if (seen[clean.name]) fail('duplicate project name "' + clean.name + '"');
      seen[clean.name] = true;
      return clean;
    });

    projects.sort(function (a, b) {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      /* Featured projects keep the order they appear in the JSON file
         (Array.prototype.sort is stable); the rest sort newest-first. */
      if (a.featured) return 0;
      return Date.parse(b.updated) - Date.parse(a.updated);
    });

    return {
      owner: raw.owner,
      syncedAt: typeof raw.syncedAt === "string" ? raw.syncedAt : "",
      projects: projects
    };
  }

  var cache = null;

  function load() {
    if (cache) return cache;

    cache = fetch("data/projects.json", { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status + " while loading data/projects.json");
        }
        return response.json();
      })
      .then(validateDataset);

    return cache;
  }

  window.ProjectData = {
    load: load,
    validate: function (raw) {
      return validateDataset(raw);
    }
  };
})();
