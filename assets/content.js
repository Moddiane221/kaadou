/* Applique les modifications de texte faites depuis l'admin (voir /admin/contenu/).
   Les textes d'origine restent dans la page : sans modification enregistrée, rien ne change. */
(function () {
  "use strict";
  var OK_TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, A: 1, BR: 1, SPAN: 1, SMALL: 1, SUP: 1, SUB: 1, MARK: 1, CODE: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, TEMPLATE: 1, SVG: 1, MATH: 1, LINK: 1, META: 1, FORM: 1, INPUT: 1, BUTTON: 1, TEXTAREA: 1, SELECT: 1 };
  var SPAN_CLASS = { n: 1, ar: 1, arb: 1, fr: 1 };

  function clean(node) {
    var kids = Array.prototype.slice.call(node.childNodes);
    kids.forEach(function (c) {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1) { node.removeChild(c); return; }
      var t = c.tagName;
      if (DROP[t]) { node.removeChild(c); return; }
      clean(c);
      if (!OK_TAGS[t]) {
        while (c.firstChild) node.insertBefore(c.firstChild, c);
        node.removeChild(c);
        return;
      }
      var keep = {};
      if (t === "A") {
        var href = (c.getAttribute("href") || "").trim();
        if (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(href)) {
          keep.href = href;
          if (/^https?:/i.test(href)) { keep.target = "_blank"; keep.rel = "noopener noreferrer"; }
        }
      } else if (t === "SPAN") {
        var cls = (c.getAttribute("class") || "").split(/\s+/).filter(function (x) { return SPAN_CLASS[x]; }).join(" ");
        if (cls) keep["class"] = cls;
        var lang = c.getAttribute("lang");
        if (lang && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(lang)) keep.lang = lang;
        var dir = c.getAttribute("dir");
        if (dir === "rtl" || dir === "ltr") keep.dir = dir;
      }
      Array.prototype.slice.call(c.attributes).forEach(function (a) { c.removeAttribute(a.name); });
      Object.keys(keep).forEach(function (k) { c.setAttribute(k, keep[k]); });
    });
  }
  function sanitize(html) {
    var tpl = document.createElement("template");
    tpl.innerHTML = String(html == null ? "" : html).slice(0, 20000);
    clean(tpl.content);
    return tpl.innerHTML;
  }

  function mkNew(el, tag, html) {
    var n = document.createElement(tag === "li" ? "li" : "p");
    n.innerHTML = sanitize(html);
    n.setAttribute("data-ed-new", "1");
    return n;
  }

  /* ov = { t:{hash:html}, hide:[hash], add:[{after,tag,html}] }.
     opts.edit : mode éditeur (les éléments masqués restent visibles, marqués). */
  function apply(root, ov, opts) {
    opts = opts || {};
    if (!ov) return;
    var t = ov.t || {}, hide = {};
    (ov.hide || []).forEach(function (h) { hide[h] = 1; });
    var els = root.querySelectorAll("[data-ed]");
    Array.prototype.forEach.call(els, function (el) {
      var h = el.getAttribute("data-ed");
      if (Object.prototype.hasOwnProperty.call(t, h)) { el.innerHTML = sanitize(t[h]); el.setAttribute("data-ovr", "1"); }
      if (hide[h]) {
        if (opts.edit) el.classList.add("tq-hidden");
        else el.style.display = "none";
      }
    });
    var last = {};
    (ov.add || []).forEach(function (a) {
      if (!a || typeof a.after !== "string") return;
      Array.prototype.forEach.call(root.querySelectorAll('[data-ed="' + a.after.replace(/[^a-f0-9]/g, "") + '"]'), function (anchor, i) {
        var key = a.after + ":" + i;
        var ref = last[key] || anchor;
        var n = mkNew(anchor, a.tag, a.html);
        ref.parentNode.insertBefore(n, ref.nextSibling);
        last[key] = n;
      });
    });
  }

  function meta(sel, attr, val) {
    var m = document.querySelector(sel);
    if (m) m.setAttribute(attr, val);
  }
  function applyAll(data) {
    if (!data) return;
    [data.global, data.page].forEach(function (ov) { apply(document, ov); });
    var p = data.page || {};
    if (typeof p.title === "string" && p.title) {
      document.title = p.title;
      meta('meta[property="og:title"]', "content", p.title);
    }
    if (typeof p.desc === "string" && p.desc) {
      meta('meta[name="description"]', "content", p.desc);
      meta('meta[property="og:description"]', "content", p.desc);
    }
  }

  window.TQC = { sanitize: sanitize, apply: apply };

  var q = location.search;
  if (/[?&]tqraw=1/.test(q)) return; // mode éditeur : l'admin applique lui-même les modifications
  if (!window.fetch) return;
  var path = location.pathname.replace(/index\.html$/, "");
  fetch("/api/content?path=" + encodeURIComponent(path), { credentials: "same-origin" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(applyAll)
    .catch(function () {});
})();
