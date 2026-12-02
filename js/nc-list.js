/* Class notes list — SHARED by notes/class-{4,5,6,7,10}/index.html (ponytail, 2 Dec 2026:
   the five pages carried byte-identical copies of this logic; it now lives here once).
   Ported from v1 (source-snapshot.html): renderNcTabs /
   renderNcSubjects / renderNcList / ncState, NC_PAGE = 20. Differences from v1, all deliberate:
   - v1 was one page with class tabs switching state; v2 has one page per class, so the
     class tabs above are plain links to the sibling class pages.
   - v1 opened the chapter inline (openNcChapter); v2 links each row to its chapter page.
   - Chapter URLs come from NC_URLS, built at build time from data/chapters/index.json
     slugs — never re-derived from titles (9 Class 10 English titles exist in two books).
   - Done key is cls|subj|book|ch (chapter number) — the same form v1 used, so ticks
     saved on the old single-page site carry over to this list and to the chapter pages.
   Per-page data comes from each class page's small inline block:
   window.NC_CLS ("4"/"5"/"6"/"7"/"10") and window.NC_URLS (the chapter-URL map). */
(function () {
  "use strict";
  var CLS = window.NC_CLS;
  var NC_URLS = window.NC_URLS;
  var $ = QTF359.$;
  var esc = QTF359.esc;
  var slugify = QTF359.slugify;
  var NCERT_DONE_KEY = "qtf359_ncert_done";
  var ncDone = {};
  try { ncDone = JSON.parse(localStorage.getItem(NCERT_DONE_KEY) || "{}"); } catch (e) { ncDone = {}; }
  function ncKey(r) { return r.cls + "|" + r.subj + "|" + r.book + "|" + r.ch; } // v1 form, so ticks carry over
  var NC_SUBJ_ORDER = ["English", "Maths", "Science", "Social Science", "EVS"];
  var NC_PAGE = 20;
  var ncState = { subj: "All", q: "", page: 0 };
  function ncSubjects() {
    var seen = {}, list = [];
    NCERT_DATA.forEach(function (r) { if (!seen[r.subj]) { seen[r.subj] = 1; list.push(r.subj); } });
    list.sort(function (a, b) { return NC_SUBJ_ORDER.indexOf(a) - NC_SUBJ_ORDER.indexOf(b); });
    return list;
  }
  function ncFiltered() {
    var q = ncState.q.toLowerCase();
    return NCERT_DATA.filter(function (r) {
      if (ncState.subj !== "All" && r.subj !== ncState.subj) return false;
      if (q && (r.title.toLowerCase().indexOf(q) === -1 && r.book.toLowerCase().indexOf(q) === -1 && (r.sum || "").toLowerCase().indexOf(q) === -1)) return false;
      return true;
    });
  }
  function renderNcSubjects() {
    var html = '<option value="All">All subjects</option>';
    ncSubjects().forEach(function (s) { html += '<option value="' + esc(s) + '"' + (ncState.subj === s ? " selected" : "") + ">" + esc(s) + "</option>"; });
    $("ncSubject").innerHTML = html;
  }
  function chapterUrl(r) {
    var url = NC_URLS[ncKey(r)];
    if (url) return url;
    if (window.console) console.warn("QTF359: no index.json URL for chapter", ncKey(r));
    var base = slugify(r.subj) + "/" + slugify(r.title);
    if (r.book === "Words and Expressions 2") base += "-words-and-expressions-2";
    return base + ".html";
  }
  function renderNcList() {
    var list = ncFiltered();
    var pages = Math.max(1, Math.ceil(list.length / NC_PAGE));
    if (ncState.page >= pages) ncState.page = pages - 1;
    var slice = list.slice(ncState.page * NC_PAGE, (ncState.page + 1) * NC_PAGE);
    var doneCount = 0;
    NCERT_DATA.forEach(function (r) { if (ncDone[ncKey(r)]) doneCount++; });
    var totalCls = NCERT_DATA.length;
    $("ncCount").textContent = list.length + " chapters, Class " + CLS + " — " + doneCount + " of " + totalCls + " ticked done";
    $("ncPage").textContent = "Page " + (ncState.page + 1) + " of " + pages + (pages > 1 && ncState.page === 0 ? " · First page" : pages > 1 && ncState.page >= pages - 1 ? " · Last page" : "");
    $("ncPrev").disabled = ncState.page === 0;
    $("ncNext").disabled = ncState.page >= pages - 1;
    if (!slice.length) { $("ncList").innerHTML = '<p class="empty">No chapters match. Try a different subject or search word.</p>'; return; }
    $("ncList").innerHTML = slice.map(function (r) {
      var done = !!ncDone[ncKey(r)];
      var pyq = r.qa.filter(function (p) { return !!p.grp; }).length;
      var meta = esc(r.subj) + ", " + esc(r.book) + ", " + r.qa.length + " questions" + (pyq ? " &middot; " + pyq + " PYQs" : "");
      return '<a class="nc-row" href="' + esc(chapterUrl(r)) + '"><span class="step-num">' + esc(r.ch) + '</span><span><h3>' + esc(r.title) + '</h3><p>' + meta + '</p></span>' + (done ? '<span class="nc-done-tag">\u2713 Done</span>' : '<span></span>') + '</a>';
    }).join("");
  }
  $("ncSubject").addEventListener("change", function () { ncState.subj = this.value; ncState.page = 0; renderNcList(); });
  $("ncSearch").addEventListener("input", function () { ncState.q = this.value.trim(); ncState.page = 0; renderNcList(); });
  $("ncPrev").addEventListener("click", function () { if (ncState.page > 0) { ncState.page--; renderNcList(); } });
  $("ncNext").addEventListener("click", function () { if (ncState.page < Math.ceil(ncFiltered().length / NC_PAGE) - 1) { ncState.page++; renderNcList(); } });
  renderNcSubjects();
  renderNcList();
})();
