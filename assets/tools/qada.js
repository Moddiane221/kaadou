/* Calculateur de rattrapage (qada) : prières et jours de jeûne manqués. */
(function () {
  var $ = TQ.$, st = TQ.store("qada");
  var P = [["fajr", "Fajr", 2], ["dhuhr", "Dhuhr", 4], ["asr", "Asr", 4], ["maghrib", "Maghrib", 3], ["isha", "Isha", 4], ["witr", "Witr", 1]];
  function calc(o) {
    var days = Math.max(0, TQ.diffDays(o.from, o.to));
    var women = o.female ? Math.round(days * Math.min(15, Math.max(0, o.cycle)) / 30) : 0;
    var prayDays = Math.max(0, days - women - Math.round(o.nifasDays || 0));
    var pct = Math.min(100, Math.max(0, o.pct)) / 100;
    var missedDays = Math.round(prayDays * pct);
    var ram = Math.floor(days / 354.37);
    var fasts = Math.round(ram * 30 * pct);
    if (o.female && o.menstrual) fasts += Math.round(ram * Math.min(15, Math.max(0, o.cycle)) * (1 - pct));
    return { days: days, prayDays: prayDays, missedDays: missedDays, prayers: missedDays * 5, witr: o.witr ? missedDays : 0, fasts: fasts, ramadans: ram };
  }
  window.TQ_qada = { calc: calc };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var today = TQ.iso(TQ.today());
  app.innerHTML =
    '<div class="box"><h3>Votre situation</h3><div class="row">' +
    '<label class="f">Début de l\'obligation (puberté, conversion ou reprise)<input id="from" type="date" value="' + (st.get({}).from || "") + '"></label>' +
    '<label class="f">Date de reprise régulière de la prière<input id="to" type="date" value="' + (st.get({}).to || today) + '"></label>' +
    '<label class="f">Part des prières/jours manqués<select id="pct"><option value="100">Presque toutes (100 %)</option><option value="75">Beaucoup (75 %)</option><option value="50">La moitié (50 %)</option><option value="25">Quelques-unes (25 %)</option></select></label>' +
    '<label class="f">Vous êtes<select id="sex"><option value="m">un homme</option><option value="f">une femme</option></select></label></div>' +
    '<div id="fem" hidden class="row"><label class="f">Jours de règles par mois (en moyenne)<input id="cycle" type="number" min="0" max="15" value="6" inputmode="numeric"></label><label class="f">Jours de nifas (total sur la période)<input id="nifas" type="number" min="0" value="0" inputmode="numeric"></label></div>' +
    '<label class="chk" id="mrow" hidden><input type="checkbox" id="mens"> Je n\'ai pas encore rattrapé mes jours de jeûne manqués à cause des règles</label>' +
    '<label class="chk"><input type="checkbox" id="witr"> Compter aussi le witr (selon les écoles, il est obligatoire pour les hanafites)</label>' +
    '<label class="f">Combien de prières de rattrapage ajouter par jour ?<select id="rate"><option value="1">1 prière en plus</option><option value="2">2 prières en plus</option><option value="5" selected>5 prières (un jour entier) en plus</option><option value="10">10 prières en plus</option></select></label>' +
    '<div class="btnrow"><button class="solid" id="go" type="button">Calculer mon plan</button></div></div><div id="out" aria-live="polite"></div>' +
    '<div class="warn">Les savants s\'accordent sur le repentir sincère. La majorité exige de rattraper les prières manquées (certains savants contemporains estiment autrement pour une prière abandonnée volontairement) : en cas de doute sur votre situation, demandez à un imam. Les chiffres sont des estimations : vous pouvez les corriger.</div>';
  var s0 = st.get({});
  $("#pct").value = s0.pct || "100"; $("#sex").value = s0.sex || "m"; if (s0.cycle) $("#cycle").value = s0.cycle;
  function sync() { var f = $("#sex").value === "f"; $("#fem").hidden = !f; $("#mrow").hidden = !f; }
  $("#sex").addEventListener("change", sync); sync();
  function render() {
    var s = st.get({}), out = $("#out");
    if (!s.total) { out.innerHTML = ""; return; }
    var done = s.done || {}, h = "";
    var total = 0, left = 0;
    var items = [["Prières (5 par jour)", s.prayers, "pr"], ["Jours de jeûne de Ramadan", s.fasts, "fa"]];
    if (s.witr) items.push(["Witr", s.witr, "wi"]);
    h += '<div class="box"><h3>Votre suivi</h3>';
    items.forEach(function (it) {
      var d = Math.min(it[1], done[it[2]] || 0), r = it[1] - d; total += it[1]; left += r;
      h += '<div class="list"><div><b>' + it[0] + '</b> : ' + TQ.num(r) + ' restant(s) sur ' + TQ.num(it[1]) + '</div><div class="prog2" role="progressbar" aria-valuenow="' + (it[1] ? Math.round(d / it[1] * 100) : 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + (it[1] ? d / it[1] * 100 : 100) + '%"></i></div>' +
        '<div class="btnrow"><button class="ghostb" data-k="' + it[2] + '" data-n="1" type="button">+1 rattrapé</button><button class="ghostb" data-k="' + it[2] + '" data-n="5" type="button">+5</button><button class="ghostb" data-k="' + it[2] + '" data-n="-1" type="button">Annuler 1</button></div></div>';
    });
    var rate = s.rate || 5, perDay = rate;
    var daysLeft = Math.ceil(Math.max(0, (s.prayers - Math.min(s.prayers, done.pr || 0))) / perDay);
    var end = TQ.addDays(TQ.today(), daysLeft);
    h += '<p>À <b>' + perDay + ' prière(s) en plus par jour</b>, vous aurez terminé vos prières dans <b>' + TQ.num(daysLeft) + ' jours</b> (' + TQ.dlong(end) + ').</p>';
    h += '<p class="muted">Pour le jeûne, vous pouvez rattraper en dehors de Ramadan : les lundis et jeudis, ou en alternance. Évitez les jours interdits (les deux fêtes). Pour les jeûnes, comptez environ ' + TQ.num(s.fasts) + ' jour(s).</p></div>';
    out.innerHTML = h;
    out.querySelectorAll("[data-k]").forEach(function (b) { b.addEventListener("click", function () { var s2 = st.get({}); s2.done = s2.done || {}; var k = b.dataset.k; s2.done[k] = Math.max(0, (s2.done[k] || 0) + (+b.dataset.n)); st.set(s2); render(); }); });
  }
  $("#go").addEventListener("click", function () {
    var from = TQ.parseIso($("#from").value), to = TQ.parseIso($("#to").value);
    if (!from || !to || to <= from) { $("#out").innerHTML = '<div class="warn bad">Choisissez deux dates : le début et la reprise.</div>'; return; }
    var r = calc({ from: from, to: to, female: $("#sex").value === "f", cycle: TQ.val($("#cycle")), nifasDays: TQ.val($("#nifas")), pct: +$("#pct").value, witr: $("#witr").checked, menstrual: $("#mens").checked });
    st.set({ from: $("#from").value, to: $("#to").value, pct: $("#pct").value, sex: $("#sex").value, cycle: $("#cycle").value, prayers: r.prayers, fasts: r.fasts, witr: r.witr, rate: +$("#rate").value, total: 1, done: {} });
    render();
  });
  render();
})();
