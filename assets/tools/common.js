/* Taqwim : utilitaires partagés des outils (aucune dépendance). */
window.TQ = (function () {
  var NF = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
  var NF2 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function store(key) {
    return {
      get: function (d) { try { var v = localStorage.getItem("tq_" + key); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
      set: function (v) { try { localStorage.setItem("tq_" + key, JSON.stringify(v)); } catch (e) {} }
    };
  }
  function cfa(n) { return NF.format(Math.round(n)) + " FCFA"; }
  function num(n) { return NF.format(Math.round(n)); }
  function num2(n) { return NF2.format(n); }
  function val(el) { var v = parseFloat(String(el.value).replace(/\s/g, "").replace(",", ".")); return isFinite(v) ? v : 0; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function frac(n, d) { var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fadd(a, b) { return frac(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return frac(a.n * b.n, a.d * b.d); }
  function fsub(a, b) { return frac(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fval(a) { return a.n / a.d; }
  function ftxt(a) { return a.n === 0 ? "0" : a.d === 1 ? String(a.n) : a.n + "/" + a.d; }
  /* Calendrier hégirien (Umm al-Qura) via Intl */
  var HF = null;
  try { HF = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }); } catch (e) {}
  function hijri(date) {
    if (!HF) return null;
    var o = {}; HF.formatToParts(date).forEach(function (p) { if (p.type !== "literal") o[p.type] = parseInt(p.value, 10); });
    return { y: o.year, m: o.month, d: o.day };
  }
  function utc(y, m, d) { return new Date(Date.UTC(y, m, d)); }
  function today() { var n = new Date(); return utc(n.getFullYear(), n.getMonth(), n.getDate()); }
  /* Prochaine date grégorienne d'un jour hégirien (m: 1-12, d: 1-30), à partir de "from" */
  function nextHijri(m, d, from) {
    if (!HF) return null;
    var t = new Date(from.getTime());
    for (var i = 0; i < 400; i++) {
      var h = hijri(t);
      if (h && h.m === m && h.d === d) return t;
      t = new Date(t.getTime() + 86400000);
    }
    return null;
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function parseIso(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? utc(+m[1], +m[2] - 1, +m[3]) : null; }
  function addDays(d, n) { return new Date(d.getTime() + n * 86400000); }
  function diffDays(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function dlong(d) { return JOURS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MOIS[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
  var AB = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function dshort(d) { return d.getUTCDate() + " " + AB[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
  return { $: $, esc: esc, store: store, cfa: cfa, num: num, num2: num2, val: val, frac: frac, fadd: fadd, fmul: fmul, fsub: fsub, fval: fval, ftxt: ftxt, hijri: hijri, nextHijri: nextHijri, today: today, utc: utc, iso: iso, parseIso: parseIso, addDays: addDays, diffDays: diffDays, dlong: dlong, dshort: dshort, MOIS: MOIS };
})();
