/* Dates des fêtes : calcul Umm al-Qura (Arabie saoudite) et date locale (Sénégal), avec dates officielles saisies par l'administrateur. */
(function () {
  var EV = [
    { k: "newyear", n: "Nouvel an hégirien (1er Muharram)", m: 1, d: 1 },
    { k: "achoura", n: "Achoura / Tamkharit (10 Muharram)", m: 1, d: 10 },
    { k: "magal", n: "Grand Magal de Touba (18 Safar)", m: 2, d: 18 },
    { k: "gamou", n: "Mawlid / Gamou (12 Rabi' al-awwal)", m: 3, d: 12 },
    { k: "miraj", n: "Isra' et Mi'raj (27 Rajab)", m: 7, d: 27 },
    { k: "ramadan", n: "Début du Ramadan (1er Ramadan)", m: 9, d: 1 },
    { k: "qadr", n: "Nuit du Destin, 27e nuit traditionnelle", m: 9, d: 27 },
    { k: "korite", n: "Korité / Aïd al-Fitr (1er Chawwal)", m: 10, d: 1 },
    { k: "arafat", n: "Jour d'Arafat (9 Dhou-l-Hijja)", m: 12, d: 9 },
    { k: "tabaski", n: "Tabaski / Aïd al-Adha (10 Dhou-l-Hijja)", m: 12, d: 10 }
  ];
  window.TQ_dates = { EV: EV };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var $ = TQ.$;
  function draw(official) {
    var t = TQ.today(), rows = EV.map(function (e) {
      var ksa = TQ.nextHijri(e.m, e.d, t), o = official && official[e.k] ? TQ.parseIso(official[e.k]) : null;
      return { e: e, ksa: ksa, off: o && o >= t ? o : null };
    }).filter(function (r) { return r.ksa; }).sort(function (a, b) { return (a.off || a.ksa) - (b.off || b.ksa); });
    if (!rows.length) { app.innerHTML = '<div class="warn bad">Votre navigateur ne gère pas le calendrier hégirien. Essayez Chrome ou Safari à jour.</div>'; return; }
    var first = rows[0], date = first.off || first.ksa, n = TQ.diffDays(t, date);
    var h = '<div class="res"><small>Prochain rendez-vous</small><b class="big">' + TQ.esc(first.e.n) + '</b><small>' + (n === 0 ? "C\'est aujourd\'hui" : "Dans " + n + " jour(s)") + ' · ' + TQ.dlong(date) + (first.off ? ' (date officielle au Sénégal)' : ' (calcul : à confirmer au Sénégal)') + '</small></div>';
    h += '<div class="box" style="overflow-x:auto"><h3>Calendrier à venir</h3><table><thead><tr><th>Événement</th><th>Arabie saoudite<br><span class="muted">(Umm al-Qura)</span></th><th>Sénégal</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var sn = r.off ? '<b>' + TQ.dlong(r.off) + '</b><br><span class="muted">annoncée officiellement</span>' : TQ.dlong(r.ksa) + ' ou ' + TQ.dlong(TQ.addDays(r.ksa, 1)) + '<br><span class="muted">selon l\'observation du croissant</span>';
      h += '<tr><td><b>' + TQ.esc(r.e.n) + '</b><br><span class="muted">dans ' + TQ.diffDays(t, r.off || r.ksa) + ' jour(s)</span></td><td>' + TQ.dlong(r.ksa) + '</td><td>' + sn + '</td></tr>';
    });
    h += '</tbody></table></div><div class="warn">L\'Arabie saoudite fixe ses mois par calcul (Umm al-Qura). Au Sénégal, le début des mois dépend de l\'observation du croissant par l\'instance nationale de concertation (CONACOC) : la date est donc <b>la même ou un jour plus tard</b>. La veille de chaque fête, l\'annonce officielle est publiée ici dès qu\'elle est saisie par l\'équipe. Les rendez-vous confrériques (Magal, Gamou) suivent les dates hégiriennes communes ; vérifiez auprès des organisateurs.</div>';
    app.innerHTML = h;
  }
  draw(null);
  fetch("/api/ads", { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && d.official) draw(d.official); }).catch(function () {});
})();
