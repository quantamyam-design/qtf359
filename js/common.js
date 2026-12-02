/* ==========================================================================
   QTF359 v2 — shared JS (js/common.js)
   Ported from the v1 single-file script: login gate, mobile nav, toast,
   reduced-motion flag. No framework, plain JS. Page-specific logic stays
   inline on its own page (chapter self-test, home progress ring, etc.).

   Login gate — same as v1: demo ID "qtf359-hritik", plaintext password
   constant, cosmetic gate only, NOT persisted — every reload starts locked
   (body.locked hides header/main/footer, see css/style.css).
   ========================================================================== */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  /* Reduced motion — respected by smooth-scroll callers. */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Toast ---- */
  var toastTimer = null;
  function hideToast() {
    var t = $("toast");
    if (!t) return;
    t.classList.remove("show");
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  }
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg><span></span><button type="button" class="toast-close" aria-label="Dismiss">&times;</button>';
    t.querySelector("span").textContent = msg;
    t.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }
  /* Mobile fix 9 — tap anywhere on the toast to dismiss it early. Wired
     once here, not per toast() call, so the listener never accumulates. */
  var toastEl = $("toast");
  if (toastEl) toastEl.addEventListener("click", hideToast);

  /* ---- Login gate (same demo ID + password logic as v1) ---- */
  var LOGIN_ID = "qtf359-hritik";
  var LOGIN_PASS = "Qtf359@2026Free";

  function clearFieldFlags(field) {
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  }

  function doLogout() {
    document.body.classList.add("locked");
    var idF = $("loginId"), pwF = $("loginPass"), err = $("loginError");
    if (idF) { idF.value = ""; clearFieldFlags(idF); }
    if (pwF) { pwF.value = ""; clearFieldFlags(pwF); }
    if (err) err.classList.remove("show");
    closeMobileNav();
    window.scrollTo(0, 0);
    if (idF) idF.focus();
    toast("Logged out. Sign in again to keep learning.");
  }

  var loginForm = $("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var idF = $("loginId"), pwF = $("loginPass"), err = $("loginError");
      var id = idF.value.trim(), pw = pwF.value;
      if (id === LOGIN_ID && pw === LOGIN_PASS) {
        if (err) err.classList.remove("show");
        clearFieldFlags(idF);
        clearFieldFlags(pwF);
        document.body.classList.remove("locked");
        toast("Signed in. Everything on QTF359 is free.");
        var main = document.querySelector("main");
        if (main) main.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      } else {
        if (!id || !pw) {
          err.textContent = "Enter your ID and password to sign in, or tap Demo login and both fields will fill in for you.";
          if (!id) { idF.setAttribute("aria-invalid", "true"); idF.setAttribute("aria-describedby", "loginError"); }
          if (!pw) { pwF.setAttribute("aria-invalid", "true"); pwF.setAttribute("aria-describedby", "loginError"); }
          (!id ? idF : pwF).focus();
        } else {
          err.textContent = "That ID or password does not match. Check the hint on this screen, or tap Demo login and both fields will fill in for you.";
          idF.setAttribute("aria-invalid", "true"); idF.setAttribute("aria-describedby", "loginError");
          pwF.setAttribute("aria-invalid", "true"); pwF.setAttribute("aria-describedby", "loginError");
          idF.focus();
        }
        err.classList.add("show");
      }
    });
    ["loginId", "loginPass"].forEach(function (fid) {
      var f = $(fid);
      if (f) f.addEventListener("input", function () { clearFieldFlags(this); });
    });
  }

  var demoLogin = $("demoLogin");
  if (demoLogin) {
    demoLogin.addEventListener("click", function () {
      $("loginId").value = LOGIN_ID;
      $("loginPass").value = LOGIN_PASS;
      $("loginForm").dispatchEvent(new Event("submit", { cancelable: true }));
    });
  }

  var logoutBtn = $("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", doLogout);
  var logoutLink = $("logoutLink");
  if (logoutLink) {
    logoutLink.addEventListener("click", function (e) {
      e.preventDefault();
      doLogout();
    });
  }

  /* ---- Mobile nav: toggle, Escape closes, focus returns to menu button ---- */
  var menuBtn = $("menuBtn");
  var mobileNav = $("mobileNav");
  var lastFocusBeforeNav = null;

  function closeMobileNav(returnFocus) {
    if (!mobileNav || !menuBtn) return;
    if (!mobileNav.classList.contains("open")) return;
    mobileNav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    if (returnFocus) {
      (lastFocusBeforeNav || menuBtn).focus();
      lastFocusBeforeNav = null;
    }
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", function () {
      var open = mobileNav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) {
        lastFocusBeforeNav = document.activeElement;
        var firstLink = mobileNav.querySelector("a");
        if (firstLink) firstLink.focus();
      }
    });
    mobileNav.addEventListener("click", function (e) {
      if (e.target && e.target.closest("a")) closeMobileNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMobileNav(true);
    });
  }

  /* ---- Mobile fix 7 — bottom tab bar ----
     Injected once here so all 300+ pages get it with no per-page markup.
     Links resolve against this script's own location (js/common.js), so
     they work at any page depth, on file:// and on Pages. Five tabs:
     Home, Notes, Vocabulary, Mock Test, My Mistakes. The active tab
     comes from the current path. Hidden on desktop by CSS, and hidden
     while the login gate is up by body.locked. */
  (function buildBottomNav() {
    if (document.querySelector(".bottom-nav")) return;
    var scriptEl = document.currentScript;
    if (!scriptEl || !scriptEl.src) return;
    var root = scriptEl.src.replace(/js\/common\.js(\?.*)?$/, "");
    var path = window.location.pathname || "";
    function isActive(key) {
      if (key === "notes") return /\/notes\//.test(path);
      if (key === "vocab") return /\/vocab\//.test(path);
      if (key === "mocks") return /\/mocks\//.test(path);
      if (key === "mistakes") return /\/mistakes\//.test(path);
      return !/\/notes\/|\/vocab\/|\/mocks\/|\/mistakes\/|\/navodaya\/|\/faq\//.test(path);
    }
    var tabs = [
      { key: "home", label: "Home", rel: "index.html", icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>' },
      { key: "notes", label: "Notes", rel: "notes/index.html", icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
      { key: "vocab", label: "Vocabulary", rel: "vocab/index.html", icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
      { key: "mocks", label: "Mock Test", rel: "mocks/index.html", icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>' },
      { key: "mistakes", label: "My Mistakes", rel: "mistakes/index.html", icon: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>' }
    ];
    var nav = document.createElement("nav");
    nav.className = "bottom-nav";
    nav.setAttribute("aria-label", "Sections");
    nav.innerHTML = tabs.map(function (tab) {
      var current = isActive(tab.key) ? ' aria-current="page"' : "";
      return '<a href="' + root + tab.rel + '"' + current + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + tab.icon + '</svg><span>' + tab.label + '</span></a>';
    }).join("");
    document.body.appendChild(nav);
  })();

  /* ---- Shared progress helpers (same 5 localStorage keys as v1) ---- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  /* ---- Shared text / list / mistakes helpers (run 14, ponytail) ----
     One copy for every page's inline script: esc, shuffle, slugify and the
     mistakes load/save/key/add set were each defined separately on the
     home, vocab, navodaya, mocks, mistakes and class-list pages (and the
     chapter template embedded its own esc + two shuffle loops). Those pages
     now alias these. esc escapes quotes too — the strictest local version
     (class-list pages used it inside attribute values); every call site
     builds innerHTML, where &quot; decodes back to ". */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function shuffleInPlace(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function shuffleCopy(arr) { return shuffleInPlace(arr.slice()); }
  function slugify(t) {
    return String(t || "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/-+/g, "-");
  }
  var MISTAKE_KEY = "qtf359_mistakes";
  function loadMistakes() {
    try {
      var v = JSON.parse(localStorage.getItem(MISTAKE_KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveMistakes(list) {
    try { localStorage.setItem(MISTAKE_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function mistakeKey(m) { return m.type === "vocab" ? ("v:" + m.word) : ("m:" + m.q); }
  /* Add one mistake, deduped by key. Returns true when it was new. */
  function addMistake(m) {
    var list = loadMistakes();
    for (var i = 0; i < list.length; i++) {
      if (mistakeKey(list[i]) === mistakeKey(m)) return false;
    }
    list.push(m);
    saveMistakes(list);
    return true;
  }

  /* ---- Shared progress (XP / streak / enrolment), key qtf359_progress.
     Run 13 (REA): the home page read this key for XP, streak and enrolled
     tracks, but NOTHING in the tree ever wrote it — XP was always 0, the
     streak was always 0, and "My enrolled tracks" was always empty, while
     the FAQ promised 20 XP per lesson, 50 XP per passed track quiz, a
     streak and a leaderboard. This module is the single writer: track
     lessons, chapter ticks and track quizzes all go through it, so the
     dashboard, the enrolled list and the leaderboard finally show real
     numbers. XP is always DERIVED from the tick maps (never stored as a
     bare number), so it cannot drift from what was actually done.
     Shape: { enrolled:{trackId:true}, done:{"trackId|mi|ii":true},
     chapterXp:{"cls|subj|book|ch":true}, quizPassed:{trackId:true},
     streak:int, lastActive:"YYYY-MM-DD", weekStart:"YYYY-MM-DD", weekXp:int }
     Streak is real consecutive-day logic (not the v1 lesson-count formula):
     a new active day after yesterday extends it, any longer gap restarts
     it at 1. weekXp counts XP earned since Monday, for the leaderboard. */
  var PROG_KEY = "qtf359_progress";
  function readProgress() {
    var p = readJSON(PROG_KEY, null) || {};
    return {
      enrolled: (p.enrolled && typeof p.enrolled === "object") ? p.enrolled : {},
      done: (p.done && typeof p.done === "object") ? p.done : {},
      chapterXp: (p.chapterXp && typeof p.chapterXp === "object") ? p.chapterXp : {},
      quizPassed: (p.quizPassed && typeof p.quizPassed === "object") ? p.quizPassed : {},
      streak: typeof p.streak === "number" && p.streak > 0 ? p.streak : 0,
      lastActive: typeof p.lastActive === "string" ? p.lastActive : "",
      weekStart: typeof p.weekStart === "string" ? p.weekStart : "",
      weekXp: typeof p.weekXp === "number" && p.weekXp > 0 ? p.weekXp : 0
    };
  }
  function saveProgress(p) {
    try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function countTrue(map) {
    var n = 0;
    for (var k in map) { if (map[k]) n++; }
    return n;
  }
  function xpOf(p) {
    return countTrue(p.done) * 20 + countTrue(p.chapterXp) * 20 + countTrue(p.quizPassed) * 50;
  }
  function weekXpOf(p) { return p.weekXp || 0; }
  function dayStr(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function mondayStr(d) {
    var c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var dow = (c.getDay() + 6) % 7; /* Monday = 0 */
    c.setDate(c.getDate() - dow);
    return dayStr(c);
  }
  /* Record one active day: extends the streak when yesterday was active,
     restarts it after a gap, and rolls the weekly XP bucket on Mondays.
     Call it whenever XP is earned; it saves. Returns the progress object. */
  function touchDay(p) {
    var today = new Date();
    var todayS = dayStr(today);
    var y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    var yS = dayStr(y);
    if (p.lastActive !== todayS) {
      p.streak = (p.lastActive === yS) ? p.streak + 1 : 1;
      p.lastActive = todayS;
    }
    var mon = mondayStr(today);
    if (p.weekStart !== mon) { p.weekStart = mon; p.weekXp = 0; }
    saveProgress(p);
    return p;
  }
  /* Streak as the dashboard should show it: 0 once the last active day is
     older than yesterday (the streak has lapsed). */
  function effectiveStreak(p) {
    if (!p.lastActive) return 0;
    var today = new Date();
    var y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    if (p.lastActive === dayStr(today) || p.lastActive === dayStr(y)) return p.streak;
    return 0;
  }
  /* Award XP for one completed thing, once only. kind: "lesson" (track
     lesson key), "chapter" (chapter done key) or "quiz" (track id).
     Returns the XP actually added (0 when it was already earned). */
  function awardXp(p, kind, key, amount) {
    var map = kind === "chapter" ? p.chapterXp : (kind === "quiz" ? p.quizPassed : p.done);
    if (map[key]) return 0;
    map[key] = true;
    touchDay(p); /* roll the weekly bucket first, so a Monday reset cannot wipe this award */
    p.weekXp = (p.weekXp || 0) + amount;
    saveProgress(p);
    return amount;
  }
  /* Remove XP for one thing (unticking). Returns the XP removed. */
  function removeXp(p, kind, key, amount) {
    var map = kind === "chapter" ? p.chapterXp : (kind === "quiz" ? p.quizPassed : p.done);
    if (!map[key]) return 0;
    delete map[key];
    p.weekXp = Math.max(0, (p.weekXp || 0) - amount);
    saveProgress(p);
    return amount;
  }

  /* ---- Tagline reveal (B11, run 17, ai-design-skills) ----
     Any <p data-tagline> is split into per-word spans; each word fades
     from ~30% opacity to full colour as it crosses a trigger line
     (one IntersectionObserver per word, base curve in CSS). Reduced
     motion, or no IntersectionObserver, shows full colour at once.
     Reusable: any page can add <p data-tagline>...</p>. <br> line breaks
     are kept as they are. If this script never runs, the text simply
     shows at full opacity — no content is ever hidden. */
  function initTagline() {
    var els = document.querySelectorAll("[data-tagline]");
    for (var e = 0; e < els.length; e++) {
      var el = els[e];
      var words = [];
      var nodes = Array.prototype.slice.call(el.childNodes);
      for (var n = 0; n < nodes.length; n++) {
        var node = nodes[n];
        if (node.nodeType !== 3) continue; /* text nodes only; <br> stays */
        var parts = node.textContent.split(/\s+/);
        for (var w = 0; w < parts.length; w++) {
          if (!parts[w]) continue;
          var s = document.createElement("span");
          s.className = "tagline-word";
          s.textContent = parts[w];
          el.insertBefore(s, node);
          el.insertBefore(document.createTextNode(" "), node);
          words.push(s);
        }
        el.removeChild(node);
      }
      if (reduceMotion || !("IntersectionObserver" in window)) {
        words.forEach(function (w) { w.classList.add("on"); });
        continue;
      }
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add("on");
            io.unobserve(entries[i].target);
          }
        }
      }, { rootMargin: "0px 0px -35% 0px", threshold: 0 });
      words.forEach(function (w) { io.observe(w); });
    }
  }
  initTagline();

  /* ---- HyperFrames staged reveals (run 29, principles only) ----
     Deterministic, timeline-based staged reveals: one IntersectionObserver
     reveals each .hf-stage in DOM (reading) order; the stagger comes from
     the element's --i custom property, which is either set in the markup
     or derived from its index among .hf-stage siblings in the same parent
     — never from Date.now() or Math.random(). Kinetic headings (.hf-kinetic)
     are split into per-word spans (.hf-kw) with the same deterministic
     --i stagger. No infinite loops: every transition runs once.
     html.hf-js gates the hidden initial state, so if this script never
     runs the page renders exactly as before. Reduced motion (or no
     IntersectionObserver) reveals everything at once. Dynamically rendered
     content (track cards, vocab rows) calls QTF359.refreshStages() after
     rendering; already-processed elements are skipped. */
  document.documentElement.classList.add("hf-js");
  var hfObserver = null;
  function initHyperFrames() {
    var heads = document.querySelectorAll(".hf-kinetic:not([data-hf-kin])");
    for (var h = 0; h < heads.length; h++) {
      var head = heads[h];
      head.setAttribute("data-hf-kin", "1");
      var wi = 0;
      var nodes = Array.prototype.slice.call(head.childNodes);
      for (var n = 0; n < nodes.length; n++) {
        var node = nodes[n];
        if (node.nodeType !== 3) continue; /* text nodes only */
        var parts = node.textContent.split(/\s+/);
        for (var w = 0; w < parts.length; w++) {
          if (!parts[w]) continue;
          var s = document.createElement("span");
          s.className = "hf-kw";
          s.textContent = parts[w];
          s.style.setProperty("--i", String(wi++));
          head.insertBefore(s, node);
          head.insertBefore(document.createTextNode(" "), node);
        }
        head.removeChild(node);
      }
    }
    var stages = document.querySelectorAll(".hf-stage:not([data-hf])");
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s];
      st.setAttribute("data-hf", "1");
      if (!st.style.getPropertyValue("--i")) {
        var sibs = st.parentNode ? st.parentNode.querySelectorAll(":scope > .hf-stage") : [];
        var idx = 0;
        for (var k = 0; k < sibs.length; k++) { if (sibs[k] === st) { idx = k; break; } }
        st.style.setProperty("--i", String(idx));
      }
      if (reduceMotion || !("IntersectionObserver" in window)) { st.classList.add("in"); continue; }
      if (!hfObserver) {
        hfObserver = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              entries[i].target.classList.add("in");
              hfObserver.unobserve(entries[i].target);
            }
          }
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
      }
      hfObserver.observe(st);
    }
  }
  initHyperFrames();

  /* ---- Quick-jump chapter finder (run 30, aitmpl — principles only) ----
     ONE reusable component, implemented once here and mounted on the home
     page and the notes index via <section data-finder data-base="...">.
     Catalog lens: browse the existing data before adopting anything (the
     300-chapter list comes from js/data/chapters-index.js, generated from
     data/chapters/index.json by scripts/build-chapters-index.js — never
     hand-duplicated), one well-scoped component, read the existing
     component fully before reusing it (results reuse the ruled-row
     device and the .ui-field input tokens from css/style.css).
     Behaviour: type to filter all 300 chapters by title, book, subject
     or class; subject chips narrow it further; ArrowUp/ArrowDown move
     through results, Enter opens the highlighted (or first) chapter,
     Esc closes the panel; a "recently opened" list (localStorage key
     qtf359_recent_chapters, max 5) shows while the box is empty. The
     mount is hidden outright when the index data is absent, so a bad
     data file never leaves a dead search box on the page. */
  var FINDER_KEY = "qtf359_recent_chapters";
  var FINDER_MAX_RESULTS = 8;
  var FINDER_MAX_RECENT = 5;
  function initChapterFinder() {
    var mount = document.querySelector("[data-finder]");
    if (!mount) return;
    var data = window.QTF359_CHAPTER_INDEX;
    if (!Array.isArray(data) || !data.length) { mount.style.display = "none"; return; }
    var base = mount.getAttribute("data-base") || "";
    var input = mount.querySelector(".finder-input");
    var chipsBox = mount.querySelector(".finder-chips");
    var panel = mount.querySelector(".finder-panel");
    var countEl = mount.querySelector(".finder-count");
    var list = mount.querySelector(".finder-results");
    var recentBox = mount.querySelector(".finder-recent");
    var recentList = mount.querySelector(".finder-recent-list");
    if (!input || !chipsBox || !panel || !countEl || !list || !recentBox || !recentList) return;

    var activeSubj = "";
    var results = [];
    var activeIdx = -1;
    var panelOpen = false;

    /* Subjects in first-seen order, straight from the index data. */
    var subjects = [];
    data.forEach(function (c) { if (subjects.indexOf(c.subj) === -1) subjects.push(c.subj); });

    function loadRecent() {
      try {
        var v = JSON.parse(localStorage.getItem(FINDER_KEY) || "[]");
        return Array.isArray(v) ? v : [];
      } catch (e) { return []; }
    }
    function recordRecent(ch) {
      try {
        var rec = loadRecent().filter(function (r) { return r.url !== ch.url; });
        rec.unshift({ url: ch.url, title: ch.title, cls: ch.cls, subj: ch.subj, ch: ch.ch, qa: ch.qa });
        localStorage.setItem(FINDER_KEY, JSON.stringify(rec.slice(0, FINDER_MAX_RECENT)));
      } catch (e) {}
    }
    function metaLine(c) {
      return "Class " + c.cls + " \u00B7 " + c.subj + " \u00B7 Ch " + c.ch + " \u00B7 " + c.qa + (c.qa === 1 ? " question" : " questions");
    }
    function rowHtml(c, i) {
      return '<li role="option" id="finder-opt-' + i + '" aria-selected="false">' +
        '<a class="finder-row" href="' + esc(base + c.url) + '" data-url="' + esc(c.url) + '">' +
        '<span class="finder-title">' + esc(c.title) + '</span>' +
        '<span class="finder-meta">' + esc(metaLine(c)) + '</span>' +
        '</a></li>';
    }
    function setActive(i) {
      activeIdx = i;
      var items = list.querySelectorAll('[role="option"]');
      for (var k = 0; k < items.length; k++) {
        var on = k === i;
        items[k].classList.toggle("active", on);
        items[k].setAttribute("aria-selected", on ? "true" : "false");
      }
      input.setAttribute("aria-activedescendant", i >= 0 ? "finder-opt-" + i : "");
    }
    function openPanel() {
      panel.hidden = false;
      panelOpen = true;
      input.setAttribute("aria-expanded", "true");
    }
    function closePanel() {
      panel.hidden = true;
      panelOpen = false;
      input.setAttribute("aria-expanded", "false");
      setActive(-1);
    }
    function renderRecent() {
      var rec = loadRecent();
      if (!rec.length) { recentBox.hidden = true; recentList.innerHTML = ""; return; }
      recentList.innerHTML = rec.map(function (c, i) { return rowHtml(c, i); }).join("");
      recentBox.hidden = false;
    }
    function norm(s) { return String(s || "").toLowerCase().replace(/\s+/g, " ").trim(); }
    function matches(c, tokens) {
      var hay = norm(c.title + " " + c.book + " " + c.subj + " class " + c.cls + " class" + c.cls);
      for (var t = 0; t < tokens.length; t++) {
        if (hay.indexOf(tokens[t]) === -1) return false;
      }
      return true;
    }
    function render() {
      var q = norm(input.value);
      var tokens = q ? q.split(" ") : [];
      if (!q) {
        results = [];
        countEl.textContent = "300 chapters across Classes 4, 5, 6, 7 and 10. Type a title, a subject or a class to jump straight to it.";
        list.innerHTML = "";
        renderRecent();
        setActive(-1);
        return;
      }
      recentBox.hidden = true;
      recentList.innerHTML = "";
      results = data.filter(function (c) {
        return (!activeSubj || c.subj === activeSubj) && matches(c, tokens);
      });
      if (!results.length) {
        countEl.textContent = "No chapter matches \u201C" + input.value.trim() + "\u201D yet. Try a word from the chapter title, or a class like \u201CClass 6\u201D.";
        list.innerHTML = "";
        setActive(-1);
        return;
      }
      var shown = results.slice(0, FINDER_MAX_RESULTS);
      countEl.textContent = results.length + (results.length === 1 ? " chapter matches" : " chapters match") +
        (results.length > FINDER_MAX_RESULTS ? " \u2014 showing the first " + FINDER_MAX_RESULTS + ", keep typing to narrow it down." : ".");
      list.innerHTML = shown.map(function (c, i) { return rowHtml(c, i); }).join("");
      setActive(-1);
    }
    function goTo(c) {
      if (!c) return;
      recordRecent(c);
      window.location.href = base + c.url;
    }
    /* Subject chips: All + one per subject, derived from the data. */
    var chipHtml = '<button type="button" class="finder-chip is-on" data-subj="" aria-pressed="true">All subjects</button>';
    subjects.forEach(function (s) {
      chipHtml += '<button type="button" class="finder-chip" data-subj="' + esc(s) + '" aria-pressed="false">' + esc(s) + '</button>';
    });
    chipsBox.innerHTML = chipHtml;
    chipsBox.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".finder-chip") : null;
      if (!btn) return;
      activeSubj = btn.getAttribute("data-subj") || "";
      var all = chipsBox.querySelectorAll(".finder-chip");
      for (var i = 0; i < all.length; i++) {
        var on = all[i] === btn;
        all[i].classList.toggle("is-on", on);
        all[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
      render();
      openPanel();
      input.focus();
    });
    input.addEventListener("input", function () { render(); openPanel(); });
    input.addEventListener("focus", function () { render(); openPanel(); });
    input.addEventListener("keydown", function (e) {
      var shown = list.querySelectorAll('[role="option"]');
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!panelOpen) { render(); openPanel(); }
        if (!shown.length) return;
        e.preventDefault();
        var next = e.key === "ArrowDown"
          ? (activeIdx + 1) % shown.length
          : (activeIdx <= 0 ? shown.length - 1 : activeIdx - 1);
        setActive(next);
      } else if (e.key === "Enter") {
        if (!panelOpen || !norm(input.value)) return;
        e.preventDefault();
        var pick = activeIdx >= 0 ? results[activeIdx] : results[0];
        goTo(pick);
      } else if (e.key === "Escape") {
        if (panelOpen) { e.preventDefault(); closePanel(); }
      }
    });
    /* A click on a result records it as recently opened before navigating. */
    list.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a.finder-row") : null;
      if (!a) return;
      var url = a.getAttribute("data-url");
      for (var i = 0; i < data.length; i++) {
        if (data[i].url === url) { recordRecent(data[i]); break; }
      }
    });
    recentList.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a.finder-row") : null;
      if (!a) return;
      var url = a.getAttribute("data-url");
      for (var i = 0; i < data.length; i++) {
        if (data[i].url === url) { recordRecent(data[i]); break; }
      }
    });
    document.addEventListener("click", function (e) {
      if (panelOpen && !mount.contains(e.target)) closePanel();
    });
    render();
  }
  initChapterFinder();

  /* Expose the small shared surface for per-page inline scripts. */
  window.QTF359 = {
    $: $,
    toast: toast,
    esc: esc,
    shuffle: shuffleCopy,
    shuffleInPlace: shuffleInPlace,
    slugify: slugify,
    reduceMotion: reduceMotion,
    refreshStages: initHyperFrames,
    loginId: LOGIN_ID,
    logout: doLogout,
    closeMobileNav: closeMobileNav,
    readJSON: readJSON,
    mistakes: {
      load: loadMistakes,
      save: saveMistakes,
      key: mistakeKey,
      add: addMistake
    },
    progress: {
      KEY: PROG_KEY,
      read: readProgress,
      save: saveProgress,
      xpOf: xpOf,
      weekXpOf: weekXpOf,
      touchDay: touchDay,
      effectiveStreak: effectiveStreak,
      award: awardXp,
      remove: removeXp
    }
  };
})();
