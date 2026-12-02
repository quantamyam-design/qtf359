/* ==========================================================================
   QTF359 v2 — chapter page logic (js/chapter.js)
   Run 14 (ponytail): this was a ~180-line inline <script> copied into all
   300 generated chapter pages by templates/chapter.html (same mark-as-done
   + self-test runner, its own esc(), and the shuffle loop written twice).
   It now lives here once. The template passes the two per-chapter values
   as data attributes on #selfTest (data-done-key, data-title); the question
   bank still comes from the per-page #selfTestData JSON block.
   Loaded after js/common.js; uses QTF359.$ / .esc / .shuffleInPlace /
   .readJSON / .toast / .progress / .mistakes.
   Mark-as-done writes qtf359_ncert_done, key = cls|subj|book|ch (same form
   as v1, so ticks carry over). A finished chapter is a finished lesson:
   +20 XP once per chapter (unticking removes it), through the shared
   progress module.
   ========================================================================== */
(function () {
  "use strict";
  var $ = window.QTF359.$;
  var esc = window.QTF359.esc;
  var toast = window.QTF359.toast;
  var selfTest = $("selfTest");
  if (!selfTest) return;
  var DONE_KEY = selfTest.getAttribute("data-done-key") || "";
  var CHAPTER_TITLE = selfTest.getAttribute("data-title") || "";

  /* Mobile fix 5 — one shared done-state, two controls: the top
     #markDone and the bottom .mark-done-box above the pager. Both
     checkboxes always show the same state; either one toggles it. */
  var doneBoxes = Array.prototype.slice.call(document.querySelectorAll(".mark-done input[type=checkbox]"));
  var doneTag = $("doneTag");
  function readDone() {
    return window.QTF359.readJSON("qtf359_ncert_done", {});
  }
  function syncDone() {
    var done = readDone();
    var isDone = !!done[DONE_KEY];
    doneBoxes.forEach(function (box) { box.checked = isDone; });
    if (doneTag) doneTag.hidden = !isDone;
  }
  doneBoxes.forEach(function (box) {
    box.addEventListener("change", function () {
      var done = readDone();
      if (box.checked) { done[DONE_KEY] = true; }
      else { delete done[DONE_KEY]; }
      try { localStorage.setItem("qtf359_ncert_done", JSON.stringify(done)); } catch (e) {}
      syncDone();
      if (window.QTF359.progress) {
        var prog = window.QTF359.progress.read();
        if (box.checked) {
          var added = window.QTF359.progress.award(prog, "chapter", DONE_KEY, 20);
          toast(added ? "Marked as done. +20 XP" : "Marked as done.");
        } else {
          window.QTF359.progress.remove(prog, "chapter", DONE_KEY, 20);
          toast("Marked as not done.");
        }
      } else {
        toast(box.checked ? "Marked as done." : "Marked as not done.");
      }
    });
  });
  syncDone();

  /* Self-test: same qa bank as Book Questions, shuffled, 10 at a time. */
  var data = [];
  try { data = JSON.parse($("selfTestData").textContent || "[]"); } catch (e) { data = []; }
  var body = $("stBody");
  var progress = $("stProgress");
  var nextBtn = $("stNext");
  var order = data.map(function (_, i) { return i; });
  window.QTF359.shuffleInPlace(order);
  var shown = 0;
  var BATCH = 10;
  function renderBatch() {
    if (!data.length) {
      body.innerHTML = '<p class="st-empty">No questions in this chapter yet.</p>';
      progress.textContent = "";
      nextBtn.style.display = "none";
      return;
    }
    var slice = order.slice(shown, shown + BATCH);
    slice.forEach(function (idx) {
      var item = data[idx];
      var card = document.createElement("div");
      card.className = "selftest";
      card.style.margin = "0 0 12px";
      var q = document.createElement("p");
      q.className = "st-q";
      q.textContent = item.q;
      var a = document.createElement("p");
      a.className = "st-a";
      if (item.a) { a.innerHTML = "<b>Ans:</b> " + esc(item.a); }
      else { a.textContent = "Discuss this with your teacher. It is a personal-response question."; a.classList.add("nc-a-empty"); }
      var actions = document.createElement("div");
      actions.className = "st-actions";
      var showBtn = document.createElement("button");
      showBtn.className = "btn btn-outline btn-sm";
      showBtn.type = "button";
      showBtn.textContent = "Show answer";
      showBtn.addEventListener("click", function () {
        a.classList.add("show");
        showBtn.disabled = true;
      });
      var saveBtn = document.createElement("button");
      saveBtn.className = "btn btn-outline btn-sm";
      saveBtn.type = "button";
      saveBtn.textContent = "Save as mistake";
      saveBtn.addEventListener("click", function () {
        window.QTF359.mistakes.add({ q: item.q, a: item.a || "", sub: "Chapter: " + CHAPTER_TITLE });
        saveBtn.disabled = true;
        saveBtn.textContent = "Saved to My Mistakes";
        toast("Saved to My Mistakes.");
      });
      actions.appendChild(showBtn);
      actions.appendChild(saveBtn);
      card.appendChild(q);
      card.appendChild(a);
      card.appendChild(actions);
      body.appendChild(card);
    });
    shown += slice.length;
    progress.textContent = "Showing " + shown + " of " + data.length + " questions.";
    if (shown >= data.length) {
      nextBtn.textContent = "Start again (reshuffle)";
      nextBtn.onclick = function () {
        window.QTF359.shuffleInPlace(order);
        shown = 0;
        body.innerHTML = "";
        nextBtn.textContent = "Show next 10";
        nextBtn.onclick = null;
        renderBatch();
      };
    }
  }
  nextBtn.addEventListener("click", renderBatch);
  renderBatch();
})();
