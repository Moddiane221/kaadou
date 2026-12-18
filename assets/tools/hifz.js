/* Plan de mémorisation (hifz) avec révisions espacées. */
(function () {
  var REV = [1, 3, 7, 14, 30];
  function chunk(from, to, per) {
    var out = [], a = from;
    while (a <= to) { var b = Math.min(to, a + per - 1); out.push([a, b]); a = b + 1; }
    return out;
  }
  window.TQ_hifz = { chunk: chunk, REV: REV };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var $ = TQ.$, st = TQ.store("hifz"), S = st.get({}), Q = window.TQ_Q;
  if (!Q) { app.textContent = "Chargement impossible."; return; }
  app.innerHTML =
    '<div class="box"><h3>Votre projet de mémorisation</h3><div class="row">' +
    '<label class="f">Sourate<select id="s"></select></label>' +
    '<label class="f">Du verset<input id="a" type="number" min="1" value="1" inputmode="numeric"></label>' +
    '<label class="f">Au verset<input id="b" type="number" min="1" inputmode="numeric"></label>' +
    '<label class="f">Versets nouveaux par jour<input id="per" type="number" min="1" max="50" value="' + (S.per || 5) + '" inputmode="numeric"></label>' +
    '<label class="f">Premier jour<input id="start" type="date" value="' + (S.start || TQ.iso(TQ.today())) + '"></label></div>' +
    '<div class="btnrow"><button class="solid" id="go" type="button">Créer mon plan</button><button class="ghostb" id="reset" type="button">Effacer</button></div>' +
    '<p class="muted">Chaque jour : apprendre la nouvelle portion, puis réviser celles apprises il y a 1, 3, 7, 14 et 30 jours. Récitez à un enseignant dès que possible pour corriger la prononciation.</p></div><div id="out"></div>';
  var sel = $("#s");
  Q.names.forEach(function (n, i) { var o = document.createElement("option"); o.value = i + 1; o.textContent = (i + 1) + ". " + n + " (" + Q.counts[i] + " versets)"; sel.appendChild(o); });
  sel.value = S.s || 1; $("#b").value = S.b || Q.counts[(S.s || 1) - 1];
  sel.addEventListener("change", function () { $("#a").value = 1; $("#b").value = Q.counts[sel.value - 1]; });
  function render() {
    var s = st.get({}); if (!s.start) return;
    var start = TQ.parseIso(s.start), ch = chunk(s.a, s.b, s.per), done = s.done || {}, total = ch.length;
    var todayN = TQ.diffDays(start, TQ.today()) + 1, name = Q.names[s.s - 1];
    var days = total + REV[REV.length - 1];
    var nd = Object.keys(done).filter(function (k) { return done[k]; }).length;
    var h = '<div class="box"><h3>Sourate ' + s.s + ' · ' + name + ', versets ' + s.a + ' à ' + s.b + '</h3><p>' + (s.b - s.a + 1) + ' versets en ' + total + ' jours de mémorisation, puis révisions jusqu\'au jour ' + days + '.</p>' +
      '<div class="prog2" role="progressbar" aria-valuenow="' + Math.round(nd / (total * 1) * 100) + '"><i style="width:' + Math.min(100, nd / total * 100) + '%"></i></div><p class="muted">' + nd + ' portion(s) apprise(s) sur ' + total + '</p></div><div class="list">';
    for (var d = 1; d <= days; d++) {
      var items = [];
      if (d <= total) items.push('<b>Nouveau : versets ' + ch[d - 1][0] + '–' + ch[d - 1][1] + '</b>');
      REV.forEach(function (r) { var k = d - r; if (k >= 1 && k <= total) items.push('révision J+' + r + ' : ' + ch[k - 1][0] + '–' + ch[k - 1][1]); });
      if (d === days) items.push('révision générale de toute la sourate');
      if (!items.length) continue;
      h += '<label class="day' + (done[d] ? " done" : "") + (d === todayN ? " hl" : "") + '"><input type="checkbox" data-d="' + d + '"' + (done[d] ? " checked" : "") + '><span><b>Jour ' + d + '</b> · ' + TQ.dshort(TQ.addDays(start, d - 1)) + '<br><span class="muted">' + items.join(' · ') + '</span></span></label>';
    }
    h += '</div>';
    $("#out").innerHTML = h;
    $("#out").querySelectorAll("input[data-d]").forEach(function (c) { c.addEventListener("change", function () { var s2 = st.get({}); s2.done = s2.done || {}; s2.done[c.dataset.d] = c.checked; st.set(s2); render(); }); });
  }
  $("#go").addEventListener("click", function () {
    var si = +sel.value, max = Q.counts[si - 1], a = Math.floor(TQ.val($("#a"))), b = Math.floor(TQ.val($("#b"))), per = Math.floor(TQ.val($("#per"))), start = $("#start").value;
    if (a < 1 || b > max || a > b) { $("#out").innerHTML = '<div class="warn bad">Les versets doivent être compris entre 1 et ' + max + ', le premier avant le dernier.</div>'; return; }
    if (per < 1 || !TQ.parseIso(start)) { $("#out").innerHTML = '<div class="warn bad">Vérifiez le nombre de versets par jour et la date.</div>'; return; }
    st.set({ s: si, a: a, b: b, per: per, start: start, done: {} }); render();
  });
  $("#reset").addEventListener("click", function () { st.set({}); $("#out").innerHTML = ""; });
  render();
})();
