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
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg><span></span>';
    t.querySelector("span").textContent = msg;
    t.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }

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
        toast("Welcome back! Everything on QTF359 is free.");
        var main = document.querySelector("main");
        if (main) main.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      } else {
        if (!id || !pw) {
          err.textContent = "Enter your ID and password to sign in \u2014 or tap Demo login and both fields will fill in for you.";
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

  /* ---- Shared progress helpers (same 5 localStorage keys as v1) ---- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  /* Expose the small shared surface for per-page inline scripts. */
  window.QTF359 = {
    toast: toast,
    reduceMotion: reduceMotion,
    loginId: LOGIN_ID,
    logout: doLogout,
    closeMobileNav: closeMobileNav,
    readJSON: readJSON
  };
})();
