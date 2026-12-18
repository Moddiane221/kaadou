/* Planificateur de Ramadan et de khatm (mushaf de Médine, 604 pages). */
(function () {
  var PAGES = 604;
  function juzOf(p) { return p < 22 ? 1 : Math.min(30, Math.floor((p - 2) / 20) + 1); }
  function plan(days, khatms) {
    var total = PAGES * khatms, out = [];
    for (var d = 1; d <= days; d++) {
      var a = Math.floor((d - 1) * total / days), b = Math.floor(d * total / days);
      out.push({ d: d, from: (a % PAGES) + 1, to: b === 0 ? 1 : ((b - 1) % PAGES) + 1, n: b - a, lap: Math.floor(a / PAGES) + 1 });
    }
    return out;
  }
  window.TQ_khatm = { plan: plan, juzOf: juzOf };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var $ = TQ.$, st = TQ.store("khatm"), S = st.get({});
  var next = TQ.nextHijri(9, 1, TQ.today());
  var def = S.start || (next ? TQ.iso(next) : TQ.iso(TQ.today()));
  app.innerHTML =
    '<div class="box"><h3>Votre objectif</h3><div class="row">' +
    '<label class="f">Mode<select id="mode"><option value="ram">Ramadan (30 jours)</option><option value="free">Autre période</option></select></label>' +
    '<label class="f">Premier jour<input id="start" type="date" value="' + def + '"></label>' +
    '<label class="f">Durée en jours<input id="days" type="number" min="1" max="365" value="' + (S.days || 30) + '" inputmode="numeric"></label>' +
    '<label class="f">Nombre de khatm<select id="k"><option value="1">1 khatm</option><option value="2">2 khatm</option><option value="3">3 khatm</option></select></label></div>' +
    '<div class="btnrow"><button class="solid" id="go" type="button">Créer mon programme</button><button class="ghostb" id="reset" type="button">Tout effacer</button></div>' +
    '<p class="muted">Suivi enregistré sur votre appareil. Pour Ramadan, le premier jour est calculé d\'après le calendrier Umm al-Qura : à ajuster selon l\'annonce officielle de votre pays.</p></div>' +
    '<div id="out"></div>';
  $("#k").value = String(S.k || 1); $("#mode").value = S.mode || "ram";
  function sync() { if ($("#mode").value === "ram") { $("#days").value = 30; $("#days").disabled = true; } else $("#days").disabled = false; }
  $("#mode").addEventListener("change", sync); sync();
  function render() {
    var s = st.get({}); if (!s.start) return;
    var start = TQ.parseIso(s.start); if (!start) return;
    var p = plan(s.days, s.k), done = s.done || {}, nDone = Object.keys(done).filter(function (k) { return done[k]; }).length;
    var todayN = TQ.diffDays(start, TQ.today()) + 1;
    var pagesRead = 0; p.forEach(function (x) { if (done[x.d]) pagesRead += x.n; });
    var h = '<div class="box"><h3>Programme : ' + s.k + ' khatm en ' + s.days + ' jours</h3><p>' + Math.round(PAGES * s.k / s.days * 10) / 10 + ' pages par jour environ (soit ' + (Math.round(PAGES * s.k / s.days / 5 * 10) / 10) + ' après chacune des 5 prières).</p>' +
      '<div class="prog2" role="progressbar" aria-valuenow="' + Math.round(nDone / s.days * 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + nDone / s.days * 100 + '%"></i></div><p class="muted">' + nDone + ' jour(s) accompli(s) sur ' + s.days + ' · ' + TQ.num(pagesRead) + ' pages lues</p>';
    if (todayN >= 1 && todayN <= s.days) { var t = p[todayN - 1]; h += '<div class="res"><small>Aujourd\'hui, jour ' + todayN + '</small><b class="big">Pages ' + t.from + ' à ' + t.to + '</b><small>Juz ' + juzOf(t.from) + (juzOf(t.to) !== juzOf(t.from) ? ' à ' + juzOf(t.to) : '') + ' · ' + t.n + ' pages</small></div>'; }
    else if (todayN < 1) h += '<p class="muted">Le programme commence dans ' + (1 - todayN) + ' jour(s).</p>';
    h += '</div><div class="list">';
    p.forEach(function (x) {
      var date = TQ.addDays(start, x.d - 1), last10 = s.mode === "ram" && x.d >= 21, odd = last10 && x.d % 2 === 1;
      h += '<label class="day' + (done[x.d] ? " done" : "") + (x.d === todayN ? " hl" : "") + '"><input type="checkbox" data-d="' + x.d + '"' + (done[x.d] ? " checked" : "") + '><span><b>Jour ' + x.d + '</b> · ' + TQ.dshort(date) + '<br><span class="muted">Pages ' + x.from + ' à ' + x.to + ' · Juz ' + juzOf(x.from) + (juzOf(x.to) !== juzOf(x.from) ? '–' + juzOf(x.to) : '') + (s.k > 1 ? ' · khatm ' + x.lap : '') + (odd ? ' · nuit impaire : recherchez Laylat al-Qadr' : last10 ? ' · dix dernières nuits' : '') + '</span></span></label>';
    });
    h += '</div>';
    $("#out").innerHTML = h;
    $("#out").querySelectorAll("input[data-d]").forEach(function (c) { c.addEventListener("change", function () { var s2 = st.get({}); s2.done = s2.done || {}; s2.done[c.dataset.d] = c.checked; st.set(s2); render(); }); });
  }
  $("#go").addEventListener("click", function () {
    var start = TQ.parseIso($("#start").value);
    if (!start) { $("#out").innerHTML = '<div class="warn bad">Choisissez le premier jour.</div>'; return; }
    st.set({ start: $("#start").value, days: Math.max(1, Math.min(365, Math.floor(TQ.val($("#days"))) || 30)), k: +$("#k").value, mode: $("#mode").value, done: {} });
    render();
  });
  $("#reset").addEventListener("click", function () { st.set({}); $("#out").innerHTML = ""; });
  render();
})();
