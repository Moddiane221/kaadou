/* Taqwim · accueil des histoires : recherche, filtres, prophète du jour, pastilles « lu ». */
(function () {
  var cards = [].slice.call(document.querySelectorAll("#grid [data-slug]"));
  var q = document.getElementById("q"), chips = [].slice.call(document.querySelectorAll(".chip")), empty = document.getElementById("empty");
  var tag = "all";
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’`-]/g, ""); }
  function apply() {
    var t = norm(q.value.trim()), n = 0;
    cards.forEach(function (c) {
      var okTag = tag === "all" || (" " + c.getAttribute("data-tags") + " ").indexOf(" " + tag + " ") > -1;
      var okTxt = !t || norm(c.getAttribute("data-search")).indexOf(t) > -1;
      var show = okTag && okTxt; c.parentNode.hidden = !show; if (show) n++;
    });
    empty.hidden = n > 0;
  }
  q.addEventListener("input", apply);
  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      tag = b.getAttribute("data-tag");
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      apply();
    });
  });

  /* pastilles « lu » */
  var read = []; try { read = JSON.parse(localStorage.getItem("tq_read") || "[]"); } catch (e) {}
  cards.forEach(function (c) {
    if (read.indexOf(c.getAttribute("data-slug")) > -1) { var d = c.querySelector(".done"); if (d) d.hidden = false; }
  });
  var rc = document.getElementById("readCount");
  if (rc) { var total = cards.length + 1; var n = read.filter(function (s) { return s === "creation" || cards.some(function (c) { return c.getAttribute("data-slug") === s; }); }).length; if (n) { rc.hidden = false; rc.textContent = "Vous avez lu " + n + " récit" + (n > 1 ? "s" : "") + " sur " + total + "."; } }

  /* prophète du jour : change chaque jour, identique pour tous */
  var td = document.getElementById("todayLink");
  if (td && cards.length) {
    var d = new Date(), day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    var c = cards[day % cards.length];
    td.href = c.getAttribute("href");
    td.textContent = c.getAttribute("data-name");
    var lead = document.getElementById("todayLead"); if (lead) lead.textContent = c.getAttribute("data-lead");
  }
})();
