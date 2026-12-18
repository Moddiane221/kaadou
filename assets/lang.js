/* Langue automatique selon la position du visiteur (français, anglais, arabe, chinois, espagnol, allemand).
   Les pays sans l'une de ces langues passent en anglais. Le français reste la langue d'origine du site.
   Traduction automatique par le widget Google Traduction ; les robots d'exploration voient toujours le français. */
(function () {
  "use strict";
  if (/[?&]tqraw=1/.test(location.search)) return; // éditeur de l'admin
  var BOT = /bot|crawl|spider|slurp|mediapartners|adsbot|lighthouse|pagespeed|prerender|facebookexternalhit|whatsapp/i;
  var isBot = BOT.test(navigator.userAgent || "");

  var LANGS = [["fr", "Français"], ["en", "English"], ["ar", "العربية"], ["zh-CN", "中文"], ["es", "Español"], ["de", "Deutsch"]];
  var OK = { fr: 1, en: 1, ar: 1, "zh-CN": 1, "zh-TW": 1, es: 1, de: 1 };

  function set(list, v) { list.split(" ").forEach(function (c) { MAP[c] = v; }); }
  var MAP = {};
  set("FR SN CI ML BF GN NE TG BJ CM CD CG GA TD CF MG KM DJ BI RW HT MU SC GP MQ RE GF YT NC PF MC BE LU", "fr");
  set("SA AE EG DZ MA TN LY JO IQ SY LB KW QA BH OM YE SD MR PS", "ar");
  set("CN", "zh-CN"); set("TW HK MO", "zh-TW");
  set("ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ", "es");
  set("DE AT LI", "de");
  var AMBIG = { CH: 1, BE: 1, LU: 1, CA: 1 }; // pays plurilingues : la langue du navigateur départage

  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function browserLang() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i]).toLowerCase();
      if (l.indexOf("zh") === 0) return /tw|hk|mo|hant/.test(l) ? "zh-TW" : "zh-CN";
      var b = l.split("-")[0];
      if (OK[b]) return b;
    }
    return "";
  }
  function langForCountry(c) {
    var bl = browserLang();
    if (AMBIG[c] && bl) return bl;
    if (MAP[c]) return MAP[c];
    if (AMBIG[c]) return c === "CH" ? "de" : c === "CA" ? "en" : "fr";
    return "en";
  }

  /* Cookie lu par le widget Google : /fr/<langue> */
  function cookie(val) {
    var exp = val ? "" : ";expires=Thu, 01 Jan 1970 00:00:00 GMT";
    var v = val ? "/fr/" + val : "";
    document.cookie = "googtrans=" + v + ";path=/" + exp;
    var h = location.hostname;
    if (h.indexOf(".") > 0) {
      document.cookie = "googtrans=" + v + ";path=/;domain=" + h + exp;
      document.cookie = "googtrans=" + v + ";path=/;domain=." + h.replace(/^www\./, "") + exp;
    }
  }

  function markNoTranslate() {
    var q = ".ar,.arb,.arname,[lang='ar'],[dir='rtl'],code,.brand,.logo-wordmark";
    Array.prototype.forEach.call(document.querySelectorAll(q), function (e) { e.setAttribute("translate", "no"); e.classList.add("notranslate"); });
  }

  function loadWidget(target) {
    var box = document.createElement("div");
    box.id = "tq_gt"; box.style.display = "none"; box.setAttribute("translate", "no");
    document.body.appendChild(box);
    var done = false;
    window.tqGtInit = function () {
      try {
        new google.translate.TranslateElement({ pageLanguage: "fr", includedLanguages: "en,ar,zh-CN,zh-TW,es,de", autoDisplay: false }, "tq_gt");
        done = true;
      } catch (e) {}
    };
    var s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=tqGtInit";
    s.async = true;
    s.onerror = function () { cookie(""); };
    document.head.appendChild(s);
    setTimeout(function () { if (!done) cookie(""); }, 12000);
    /* Mise en page de droite à gauche une fois la page traduite en arabe */
    new MutationObserver(function () {
      var h = document.documentElement;
      if (h.classList.contains("translated-rtl")) h.setAttribute("dir", "rtl");
      else if (h.getAttribute("dir") === "rtl" && target !== "ar") h.removeAttribute("dir");
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }

  var css = ".goog-te-banner-frame,.skiptranslate>iframe,#goog-gt-tt,.goog-te-balloon-frame,.goog-tooltip{display:none!important}" +
    "body{top:0!important}.goog-text-highlight{background:none!important;box-shadow:none!important}" +
    "#tqLang{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:55;font:600 14px/1 system-ui,sans-serif}" +
    "#tqLang>button{min-height:40px;padding:0 12px;border:1px solid var(--line,#D3DEDC);border-radius:999px;background:var(--surface,#fff);color:var(--ink,#12292E);cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18);font:inherit}" +
    "#tqLang>button:focus-visible{outline:2px solid var(--accent,#0B6E73);outline-offset:2px}" +
    "#tqLang ul{position:absolute;left:0;bottom:48px;margin:0;padding:6px;list-style:none;min-width:210px;border:1px solid var(--line,#D3DEDC);border-radius:12px;background:var(--surface,#fff);color:var(--ink,#12292E);box-shadow:0 8px 24px rgba(0,0,0,.25)}" +
    "#tqLang li button{all:unset;box-sizing:border-box;display:block;width:100%;padding:10px 12px;border-radius:8px;cursor:pointer;font:600 15px/1.2 system-ui,sans-serif}" +
    "#tqLang li button:hover,#tqLang li button[aria-current=true]{background:var(--tint,#E1EEEC)}" +
    "#tqLang li button:focus-visible{outline:2px solid var(--accent,#0B6E73)}" +
    "#tqLang small{display:block;padding:6px 12px 4px;font:400 12px/1.35 system-ui,sans-serif;color:var(--muted,#51696D)}" +
    "@media print{#tqLang{display:none}}";

  function ui(current) {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var wrap = document.createElement("div"); wrap.id = "tqLang"; wrap.setAttribute("translate", "no"); wrap.className = "notranslate";
    var btn = document.createElement("button");
    btn.type = "button"; btn.setAttribute("aria-haspopup", "true"); btn.setAttribute("aria-expanded", "false");
    var label = current.split("-")[0].toUpperCase();
    btn.textContent = "🌐 " + label; btn.setAttribute("aria-label", "Langue : " + label);
    var menu = document.createElement("ul"); menu.hidden = true;
    var saved = load("tq_lang");
    function item(code, text) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.textContent = text;
      if ((saved || "auto") === code) b.setAttribute("aria-current", "true");
      b.onclick = function () {
        if (code === "auto") store("tq_lang", null); else store("tq_lang", code);
        cookie(""); location.reload();
      };
      li.appendChild(b); menu.appendChild(li);
    }
    item("auto", "🌍 Automatique (ma position)");
    LANGS.forEach(function (l) { item(l[0], l[1]); });
    var note = document.createElement("small");
    note.textContent = "Traduction automatique : la version française fait foi. / Automatic translation: the French version prevails.";
    menu.appendChild(note);
    btn.onclick = function () { var open = menu.hidden; menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    wrap.appendChild(menu); wrap.appendChild(btn); document.body.appendChild(wrap);
  }

  function apply(target) {
    markNoTranslate();
    if (target !== "fr" && !isBot) { cookie(target); loadWidget(target); } else cookie("");
    if (!isBot) ui(target);
  }

  function run() {
    var saved = load("tq_lang");
    if (saved && OK[saved]) return apply(saved);
    if (isBot) return apply("fr");
    var g; try { g = JSON.parse(load("tq_geo") || "null"); } catch (e) { g = null; }
    if (g && g.c && Date.now() - g.t < 7 * 864e5) return apply(langForCountry(g.c));
    var fallback = function () { var b = browserLang(); apply(b || "fr"); };
    if (!window.fetch) return fallback();
    var fired = false, timer = setTimeout(function () { if (!fired) { fired = true; fallback(); } }, 4000);
    fetch("/api/geo", { credentials: "omit", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (fired) return; fired = true; clearTimeout(timer);
        if (j && j.c) { store("tq_geo", JSON.stringify({ c: j.c, t: Date.now() })); apply(langForCountry(j.c)); }
        else fallback();
      })
      .catch(function () { if (!fired) { fired = true; clearTimeout(timer); fallback(); } });
  }
  window.TQLang = { forCountry: langForCountry };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
