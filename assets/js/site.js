// Trade the Structure: small progressive enhancements. Every page works without this file.
(function () {
  "use strict";
  var doc = document.documentElement;

  // Mobile menu
  var btn = document.querySelector(".menu-btn");
  if (btn) {
    var setOpen = function (open) {
      doc.classList.toggle("nav-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    btn.addEventListener("click", function () { setOpen(!doc.classList.contains("nav-open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    document.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
  }

  // The rising bars in the "order of the method" section grow once when they come into view
  var climb = document.querySelector(".climb[data-moment]");
  if (climb) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      climb.classList.add("is-in");
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { climb.classList.add("is-in"); io.disconnect(); }
        });
      }, { threshold: 0.35 });
      io.observe(climb);
    }
  }

  // Figure viewer
  var dlg = document.querySelector("dialog.viewer");
  if (dlg && typeof dlg.showModal === "function") {
    var img = dlg.querySelector("img");
    var cap = dlg.querySelector(".viewer__text");
    document.querySelectorAll("[data-full]").forEach(function (b) {
      b.addEventListener("click", function () {
        img.src = b.getAttribute("data-full");
        img.alt = b.getAttribute("data-alt") || "";
        cap.textContent = b.getAttribute("data-alt") || "";
        dlg.showModal();
      });
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.querySelector(".viewer__close").addEventListener("click", function () { dlg.close(); });
  }

  // Glossary filter
  var q = document.getElementById("gloss-q");
  if (q) {
    var entries = Array.prototype.slice.call(document.querySelectorAll(".gloss .entry"));
    var groups = Array.prototype.slice.call(document.querySelectorAll(".gloss .group"));
    var empty = document.querySelector(".gloss-empty");
    q.addEventListener("input", function () {
      var v = q.value.trim().toLowerCase();
      var shown = 0;
      entries.forEach(function (en) {
        var hit = !v || en.textContent.toLowerCase().indexOf(v) !== -1;
        en.hidden = !hit;
        if (hit) shown++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector(".entry:not([hidden])"); });
      if (empty) empty.style.display = shown ? "none" : "block";
      if (count) count.textContent = v ? (shown === 1 ? "1 term matches" : shown + " terms match") : "";
      document.querySelectorAll(".letters").forEach(function (l) { l.style.opacity = v ? ".4" : ""; });
    });
    var count = document.querySelector(".gloss-count");
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement !== q && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
  }

  // Contents: open and close each part, or all of them
  var toggles = Array.prototype.slice.call(document.querySelectorAll(".toc-part .toc-toggle"));
  if (toggles.length) {
    var setPart = function (b, open) {
      b.setAttribute("aria-expanded", open ? "true" : "false");
      b.querySelector("span").textContent = open ? "Hide chapters" : "Show chapters";
      document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    };
    var all = document.querySelector("[data-toggle-all]");
    var syncAll = function () {
      var anyOpen = toggles.some(function (b) { return b.getAttribute("aria-expanded") === "true"; });
      all.setAttribute("aria-expanded", anyOpen ? "true" : "false");
      all.querySelector("span").textContent = anyOpen ? "Collapse all parts" : "Expand all parts";
    };
    toggles.forEach(function (b) {
      b.hidden = false;
      b.addEventListener("click", function () { setPart(b, b.getAttribute("aria-expanded") !== "true"); syncAll(); });
    });
    if (all) {
      all.hidden = false;
      all.addEventListener("click", function () { var open = all.getAttribute("aria-expanded") !== "true"; toggles.forEach(function (b) { setPart(b, open); }); syncAll(); });
    }
    // a link to a chapter inside a closed part opens that part first
    var openFor = function () {
      var id = location.hash.slice(1), el = id && document.getElementById(id);
      if (!el) return;
      var body = el.closest(".toc-part__body");
      if (body && body.hidden) { var b = document.querySelector('[aria-controls="' + body.id + '"]'); setPart(b, true); syncAll(); el.scrollIntoView(); }
    };
    window.addEventListener("hashchange", openFor);
  }
})();
