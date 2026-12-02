#!/usr/bin/env node
/* ==========================================================================
   QTF359 v2 — chapter renderer (scripts/render-chapter.js)
   Usage (single chapter, Phase 1 behaviour):
     node scripts/render-chapter.js [chapter.json] [output.html]
     Defaults: data/chem-reactions-ch1.json
               -> notes/class-10/science/chemical-reactions-and-equations.html
   Batch use (Phase 2): required by scripts/build-all-chapters.js, which calls
     renderChapter(chapter, { outputPath, chapterSlug, prev, next, pos, total }).
     - outputPath: explicit output file (batch mode takes it from index.json,
       so the 9 duplicate-title chapters get their disambiguated filenames).
     - chapterSlug: chapter slug WITHOUT the "{cls}-{subject-slug}-" prefix
       (defaults to slug(chapter.title) — same as Phase 1 single-chapter use).
     - prev / next: { title, ch, href } sibling chapter, or null at the ends of
       a subject. Fills the CHAPTER_PAGER block in the template; a null sibling
       renders as a disabled end card ("Start of Subject" / "End of Subject").
     - pos / total: 1-based position of this chapter within its subject and
       the subject's chapter count (batch mode only). Fills the pager's
       "Chapter N of M" position line + progress bar; omitted in single-chapter
       CLI mode, where the position line is left out.
   Reads templates/chapter.html, fills it from the chapter JSON (PLAN.md §4).
   - Escapes HTML in q / a / sum / points / tip / flag text.
   - Renders worked.steps[] as RAW HTML (intentional <b>Step N — …</b> strings).
   - Splits qa into base vs PYQ by presence of grp/tag.
   - Groups PYQs by grp in the §4 order: 1 MARK, 2 MARKS, 3 MARKS, 5 MARKS,
     ASSERTION-REASONING.
   - Embeds the BASE questions only as JSON for the self-test runner.
   ========================================================================== */
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.resolve(__dirname, "..");
var DEFAULT_INPUT = path.join(ROOT, "data", "chem-reactions-ch1.json");

function slug(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

function esc(text) {
  return String(text == null ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

var FALLBACK_ANSWER = "Discuss this with your teacher. It is a personal-response question.";

function answerHtml(a) {
  if (a && String(a).trim() !== "") {
    return '<p class="nw-a"><b>Ans:</b> ' + esc(a) + "</p>";
  }
  return '<p class="nw-a nc-a-empty">' + esc(FALLBACK_ANSWER) + "</p>";
}

function qaDetails(item, withTag, numLabel) {
  var tag = withTag && item.tag
    ? ' <span class="nw-tag">' + esc(item.tag) + "</span>"
    : "";
  var num = numLabel
    ? ' <span class="nw-qnum">' + esc(numLabel) + "</span>"
    : "";
  return (
    '<details class="nw-qa nc-qa-item"><summary>' +
    num +
    esc(item.q) +
    tag +
    "</summary>\n" +
    answerHtml(item.a) +
    "\n</details>"
  );
}

/* Run 28 (twenty-first-dev-mcp) — chapter pager, adapted from the
   documented shadcn/ui Pagination pattern (21st.dev catalogues shadcn
   components; no MCP server or API key is set up, so the pattern is
   applied from its documentation, not fetched live): PaginationPrevious /
   PaginationNext chevron links + the numbered position, rendered as two
   cards — direction label, sibling chapter number, sibling title — with
   an "N of M chapters · Subject" position line and thin progress bar above,
   and quiet back links below. At the ends of a subject the missing
   sibling is a disabled card, never a dead link: Pagination's disabled
   state, with words ("Start of Science") instead of a greyed-out arrow.
   The back links keep the template's BACK_CLASS_URL / BACK_NOTES_URL
   placeholders out of the pager markup by taking them as arguments. */
function pagerCard(sibling, dirLabel, isNext, subj) {
  var dir = isNext ? dirLabel + " &rarr;" : "&larr; " + dirLabel;
  if (!sibling || !sibling.href) {
    var endText = isNext ? "End of " + subj + " — this is the last chapter" : "Start of " + subj + " — this is the first chapter";
    return '<span class="pager-card pager-card--off" style="--i:' + (isNext ? 1 : 0) + '" aria-disabled="true"><span class="pager-dir">' + dir + '</span><span class="pager-title">' + esc(endText) + "</span></span>";
  }
  var chLabel = sibling.ch != null ? "Chapter " + sibling.ch : "";
  return '<a class="pager-card' + (isNext ? " pager-card--next" : "") + '" style="--i:' + (isNext ? 1 : 0) + '" href="' + esc(sibling.href) + '">' +
    '<span class="pager-dir">' + dir + "</span>" +
    (chLabel ? '<span class="pager-ch">' + esc(chLabel) + "</span>" : "") +
    '<span class="pager-title">' + esc(sibling.title) + "</span></a>";
}

function buildChapterPager(chapter, options) {
  var subj = chapter.subj;
  var pos = options.pos, total = options.total;
  var posHtml = "";
  if (pos != null && total != null && total > 0) {
    var pct = Math.max(0, Math.min(100, Math.round((pos / total) * 100)));
    /* "N of M chapters", not "Chapter N": chapter numbers restart per
       book (e.g. Class 4 English has two books sharing ch 1–12 across
       21 chapters), so the position in the subject is not the chapter
       number — the cards below carry the book chapter number instead. */
    posHtml = '<p class="chapter-pos"><span class="chapter-pos-text">' + pos + " of " + total + " chapters &middot; " + esc(subj) + '</span>' +
      '<span class="chapter-pos-bar" role="img" aria-label="' + pos + " of " + total + " chapters in " + esc(subj) + '">' +
      '<i style="width:' + pct + '%"></i></span></p>';
  }
  var rel = options.relPrefix || "";
  return '<nav class="chapter-pager hf-stage" aria-label="Chapter pages">\n        ' + posHtml +
    '\n        <div class="chapter-pager-links">\n          ' + pagerCard(options.prev, "Previous", false, subj) +
    "\n          " + pagerCard(options.next, "Next", true, subj) +
    '\n        </div>\n        <p class="chapter-back"><a href="' + esc(rel + options.backClassUrl) + '">Back to Class ' + esc(chapter.cls) + " &middot; " + esc(subj) + '</a><span aria-hidden="true">&middot;</span><a href="' + esc(rel + options.backNotesUrl) + '">Back to all notes</a></p>\n      </nav>';
}

/* Render one chapter object to one HTML file. Returns { outputPath, total,
   baseCount, pyqCount } for the caller's reporting. Every other behaviour is
   identical to the Phase 1 generator. */
function renderChapter(chapter, options) {
  options = options || {};
  var subjectSlug = slug(chapter.subj);
  var chapterSlug = options.chapterSlug || slug(chapter.title);
  var outputPath = options.outputPath
    ? path.resolve(options.outputPath)
    : path.join(ROOT, "notes", "class-" + chapter.cls, subjectSlug, chapterSlug + ".html");

  /* Split the bank: PYQs carry grp + tag; everything else is a book question. */
  var base = [];
  var pyqs = [];
  (chapter.qa || []).forEach(function (item) {
    if (item.grp || item.tag) pyqs.push(item);
    else base.push(item);
  });

  var PYQ_ORDER = ["1 MARK", "2 MARKS", "3 MARKS", "5 MARKS", "ASSERTION-REASONING"];
  var PYQ_HEADINGS = {
    "1 MARK": "PYQs: 1 mark",
    "2 MARKS": "PYQs: 2 marks",
    "3 MARKS": "PYQs: 3 marks",
    "5 MARKS": "PYQs: 5 marks",
    "ASSERTION-REASONING": "PYQs: Assertion-Reasoning"
  };

  var pyqSections = PYQ_ORDER.map(function (grp) {
    var group = pyqs.filter(function (item) { return item.grp === grp; });
    if (!group.length) return "";
    var items = group.map(function (item, i) { return qaDetails(item, true, "P" + (i + 1)); }).join("\n");
    return (
      '<h2 class="nw-pyq-head">' + PYQ_HEADINGS[grp] + "</h2>\n" + items
    );
  }).filter(Boolean).join("\n");

  /* Any PYQ whose grp is outside the known order still renders, after the rest. */
  var unknownGrp = pyqs.filter(function (item) { return PYQ_ORDER.indexOf(item.grp) === -1; });
  if (unknownGrp.length) {
    pyqSections += "\n" + '<h2 class="nw-pyq-head">PYQs</h2>\n' +
      unknownGrp.map(function (item, i) { return qaDetails(item, true, "P" + (i + 1)); }).join("\n");
  }
  if (pyqSections) {
    pyqSections = '<div class="hf-stage"><h2 class="nw-hand hf-stage hf-kinetic">Previous year questions (' + pyqs.length + ")</h2>\n" + pyqSections + "\n</div>";
  }

  var flagSection = chapter.flag
    ? '<div class="nw-flag hf-stage"><b>Note:</b> ' + esc(chapter.flag) + "</div>"
    : "";

  var k3bSection = chapter.tip
    ? '<div class="nw-k3b hf-stage"><b>Kuch Kaam Ki Baat (K\u00B3B):</b> ' + esc(chapter.tip) + "</div>"
    : "";

  var workedSection = "";
  if (chapter.worked && chapter.worked.steps && chapter.worked.steps.length) {
    var steps = chapter.worked.steps
      .map(function (step) { return "<li>" + step + "</li>"; })
      .join("\n");
    workedSection =
      '<div class="nw-worked hf-stage"><h3>' + esc(chapter.worked.title || "Lallu Problem") + "</h3>\n<ol>\n" +
      steps +
      "\n</ol></div>";
  }

  var points = (chapter.points || [])
    .map(function (point) { return "        <li>" + esc(point) + "</li>"; })
    .join("\n");

  var bookQa = base.map(function (item, i) { return qaDetails(item, false, "Q" + (i + 1)); }).join("\n");

  /* Run 16 (ui-skills): chapter stats line for the header — what this
     chapter contains, so a student sees the size of the read at a glance. */
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  var statsParts = [
    plural((chapter.points || []).length, "key point"),
    plural(base.length, "book question")
  ];
  if (pyqs.length) statsParts.push(plural(pyqs.length, "previous-year question"));
  var chapterStats = statsParts.join(" \u00B7 ");

  /* Self-test data: base questions only, embedded as JSON. Escape "</" so the
     JSON can never close its own <script type="application/json"> block. */
  var selfTestJson = JSON.stringify(base).replace(/</g, "\\u003c");

  /* Relative path from the output file back to the v2 root (css/, js/, index.html). */
  var relPrefix = path
    .relative(path.dirname(outputPath), ROOT)
    .split(path.sep)
    .join("/") + "/";
  if (relPrefix === "./" || relPrefix === "/") relPrefix = "";

  var doneKey = [chapter.cls, chapter.subj, chapter.book, chapter.ch].join("|"); // v1 ncKey form, so ticks carry over

  /* SEO pass #19 (seo-audit): disambiguate the 9 Words & Expressions
     workbook pages (same chapter.title as the main chapter — duplicate
     <title> on two live URLs); build a factual meta description carrying
     the real key-point + question counts; emit a self-referencing canonical
     as the clean URL (no .html — the live site 308-redirects .html to it). */
  var seoTitle = chapter.title + (chapter.book === "Words and Expressions 2" ? " — Words and Expressions" : "");
  var totalQa = base.length + pyqs.length;
  var metaDescription = seoTitle + " — Class " + chapter.cls + " " + chapter.subj +
    " NCERT notes on QTF359: " + (chapter.points || []).length + " key points, " +
    totalQa + " questions with answers.";
  var canonicalPath = path.relative(ROOT, outputPath).split(path.sep).join("/");
  if (canonicalPath.slice(-5) === ".html") canonicalPath = canonicalPath.slice(0, -5);
  var canonicalUrl = "https://qtf359.pages.dev/" + canonicalPath;

  var replacements = {
    PAGE_TITLE: esc(seoTitle + " \u2014 Class " + chapter.cls + " " + chapter.subj + " \u2014 QTF359"),
    META_DESCRIPTION: esc(metaDescription),
    CANONICAL_URL: esc(canonicalUrl),
    REL: relPrefix,
    CLS: esc(chapter.cls),
    SUBJ: esc(chapter.subj),
    BOOK: esc(chapter.book),
    TITLE: esc(chapter.title),
    CH: esc(chapter.ch),
    CHAPTER_SLUG: chapterSlug,
    SUBJECT_SLUG: subjectSlug,
    DONE_KEY: esc(doneKey),
    FLAG_SECTION: flagSection,
    SUMMARY: esc(chapter.sum),
    POINTS: points,
    BOOK_QA_COUNT: String(base.length),
    BOOK_QA: bookQa,
    CHAPTER_STATS: chapterStats,
    SELFTEST_JSON: selfTestJson,
    PYQ_SECTIONS: pyqSections,
    K3B_SECTION: k3bSection,
    WORKED_SECTION: workedSection,
    CHAPTER_PAGER: buildChapterPager(chapter, {
      prev: options.prev || null,
      next: options.next || null,
      pos: options.pos != null ? options.pos : null,
      total: options.total != null ? options.total : null,
      relPrefix: relPrefix,
      backClassUrl: "notes/class-" + chapter.cls + "/index.html",
      backNotesUrl: "notes/index.html"
    }),
    BACK_CLASS_URL: "notes/class-" + chapter.cls + "/index.html",
    BACK_NOTES_URL: "notes/index.html"
  };

  var template = fs.readFileSync(path.join(ROOT, "templates", "chapter.html"), "utf8");
  var html = template.replace(/\{\{([A-Z0-9_]+)\}\}/g, function (match, name) {
    if (Object.prototype.hasOwnProperty.call(replacements, name)) return replacements[name];
    throw new Error("Unknown placeholder in template: " + match);
  });

  /* Safety net: no placeholder may survive into a generated page. */
  var leftover = html.match(/\{\{[A-Z0-9_]+\}\}/);
  if (leftover) throw new Error("Unreplaced placeholder in output: " + leftover[0]);

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html, "utf8");

  if (!options.quiet) {
    console.log("Rendered " + path.relative(ROOT, outputPath));
    console.log("  chapter: Class " + chapter.cls + " " + chapter.subj + " Ch " + chapter.ch + " — " + chapter.title);
    console.log("  questions: " + (chapter.qa || []).length + " total (" + base.length + " book + " + pyqs.length + " PYQ)");
    console.log("  points: " + (chapter.points || []).length +
      " | tip: " + (chapter.tip ? "yes" : "no") +
      " | worked: " + (workedSection ? "yes" : "no") +
      " | flag: " + (chapter.flag ? "yes" : "no"));
  }

  return {
    outputPath: outputPath,
    total: (chapter.qa || []).length,
    baseCount: base.length,
    pyqCount: pyqs.length
  };
}

module.exports = { renderChapter: renderChapter, slug: slug, esc: esc, ROOT: ROOT };

/* CLI: single-chapter mode, unchanged from Phase 1 (no sibling data, so
   the pager renders only the back links, with disabled end cards and no
   position line — pos/total are batch-mode only). */
if (require.main === module) {
  var inputPath = process.argv[2]
    ? path.resolve(process.argv[2])
    : DEFAULT_INPUT;
  var chapter = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  var outputPath = process.argv[3]
    ? path.resolve(process.argv[3])
    : undefined;
  renderChapter(chapter, { outputPath: outputPath });
}
