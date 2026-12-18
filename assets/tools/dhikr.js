/* Compteur de dhikr guidé : programmes courants + wird personnel enregistré sur l'appareil. */
(function () {
  var PRESETS = [
    { id: "salat", name: "Après chaque prière", steps: [["Soubhan Allah", "سُبْحَانَ اللَّهِ", 33], ["Al-hamdou lillah", "الْحَمْدُ لِلَّهِ", 33], ["Allahou akbar", "اللَّهُ أَكْبَرُ", 34]] },
    { id: "istighfar", name: "Istighfar (100)", steps: [["Astaghfirou Llah", "أَسْتَغْفِرُ اللَّهَ", 100]] },
    { id: "salawat", name: "Prière sur le Prophète ﷺ (100)", steps: [["Allahoumma salli 'ala Mouhammad", "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", 100]] },
    { id: "tahlil", name: "Tahlil (100)", steps: [["La ilaha illa Llah", "لَا إِلَٰهَ إِلَّا اللَّهُ", 100]] },
    { id: "hawqala", name: "La hawla wa la quwwata illa billah (100)", steps: [["La hawla wa la quwwata illa billah", "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", 100]] },
    { id: "matin", name: "Matin et soir (rappel)", steps: [["Ayat al-Kursi (2:255)", "", 1], ["Sourate al-Ikhlas", "", 3], ["Sourate al-Falaq", "", 3], ["Sourate an-Nas", "", 3]] }
  ];
  window.TQ_dhikr = { PRESETS: PRESETS };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var $ = TQ.$, st = TQ.store("dhikr"), S = st.get({ custom: [], day: {} });
  S.custom = S.custom || []; S.day = S.day || {};
  var cur = null, step = 0, count = 0, vibrate = true;
  function all() { return PRESETS.concat(S.custom.map(function (c, i) { return { id: "c" + i, name: c.name + " (personnel)", steps: c.steps, custom: i }; })); }
  function todayKey() { return TQ.iso(TQ.today()); }
  function addToday(n) { S.day[todayKey()] = (S.day[todayKey()] || 0) + n; var keys = Object.keys(S.day).sort().slice(-30), o = {}; keys.forEach(function (k) { o[k] = S.day[k]; }); S.day = o; st.set(S); }
  function menu() {
    var h = '<div class="box"><h3>Choisissez un programme</h3><div class="list">' + all().map(function (p) { return '<button class="ghostb" data-p="' + p.id + '" type="button" style="text-align:left;min-height:48px">' + TQ.esc(p.name) + '</button>'; }).join("") + '</div></div>' +
      '<div class="box"><h3>Créer mon wird personnel</h3><p class="muted">Chaque confrérie et chaque maître a sa propre pratique : saisissez ici la vôtre, telle que vous l\'avez reçue. Elle reste enregistrée sur votre appareil.</p>' +
      '<label class="f">Nom du wird<input id="cn" type="text" maxlength="60" placeholder="ex. Mon wird du matin"></label>' +
      '<div id="rows"></div><div class="btnrow"><button class="ghostb" id="add" type="button">Ajouter une étape</button><button class="solid" id="save" type="button">Enregistrer</button></div></div>' +
      '<div class="box"><h3>Aujourd\'hui</h3><p>' + (S.day[todayKey()] || 0) + ' invocation(s) comptées aujourd\'hui sur cet appareil.</p></div>';
    app.innerHTML = h; var rows = $("#rows");
    function addRow() { var d = document.createElement("div"); d.className = "row"; d.innerHTML = '<label class="f">Formule<input type="text" maxlength="80" class="fn"></label><label class="f">Nombre<input type="number" min="1" max="10000" value="100" class="fc" inputmode="numeric"></label>'; rows.appendChild(d); }
    addRow(); $("#add").addEventListener("click", addRow);
    $("#save").addEventListener("click", function () {
      var steps = []; rows.querySelectorAll(".row").forEach(function (r) { var n = r.querySelector(".fn").value.trim(), c = Math.floor(TQ.val(r.querySelector(".fc"))); if (n && c > 0) steps.push([n, "", Math.min(10000, c)]); });
      var name = $("#cn").value.trim();
      if (!name || !steps.length) { alert("Donnez un nom et au moins une formule avec son nombre."); return; }
      S.custom.push({ name: name, steps: steps }); st.set(S); menu();
    });
    app.querySelectorAll("[data-p]").forEach(function (b) { b.addEventListener("click", function () { cur = all().filter(function (p) { return p.id === b.dataset.p; })[0]; step = 0; count = 0; counter(); }); });
  }
  function counter() {
    var s = cur.steps[step], goal = s[2];
    var done = cur.steps.slice(0, step).reduce(function (a, x) { return a + x[2]; }, 0) + count, total = cur.steps.reduce(function (a, x) { return a + x[2]; }, 0);
    app.innerHTML = '<div class="counter"><div class="muted">' + TQ.esc(cur.name) + ' · étape ' + (step + 1) + '/' + cur.steps.length + '</div><b>' + TQ.esc(s[0]) + '</b>' + (s[1] ? '<div class="ar" lang="ar" dir="rtl" style="font-size:1.6rem">' + TQ.esc(s[1]) + '</div>' : '') +
      '<div class="num" aria-live="polite">' + count + ' / ' + goal + '</div><button class="tap" id="tap" type="button">Compter</button>' +
      '<div class="prog2" style="width:100%"><i style="width:' + done / total * 100 + '%"></i></div>' +
      '<div class="btnrow"><button class="ghostb" id="undo" type="button">−1</button><button class="ghostb" id="rst" type="button">Remettre à zéro</button><button class="ghostb" id="back" type="button">Quitter</button></div></div>';
    $("#tap").addEventListener("click", function () {
      count++; addToday(1); if (vibrate && navigator.vibrate) navigator.vibrate(count >= goal ? [60, 40, 60] : 15);
      if (count >= goal) { if (step + 1 < cur.steps.length) { step++; count = 0; counter(); } else { finish(); } } else counter();
      var t = $("#tap"); if (t) t.focus();
    });
    $("#undo").addEventListener("click", function () { if (count > 0) { count--; S.day[todayKey()] = Math.max(0, (S.day[todayKey()] || 0) - 1); st.set(S); counter(); } });
    $("#rst").addEventListener("click", function () { count = 0; counter(); });
    $("#back").addEventListener("click", menu);
  }
  function finish() {
    app.innerHTML = '<div class="res"><b class="big">Qu\'Allah accepte votre dhikr</b><small>' + TQ.esc(cur.name) + ' terminé.</small></div><div class="btnrow"><button class="solid" id="again" type="button">Recommencer</button><button class="ghostb" id="back" type="button">Autres programmes</button></div>' +
      (cur.custom !== undefined ? '<div class="btnrow"><button class="ghostb" id="del" type="button">Supprimer ce wird</button></div>' : "");
    $("#again").addEventListener("click", function () { step = 0; count = 0; counter(); });
    $("#back").addEventListener("click", menu);
    var d = $("#del"); if (d) d.addEventListener("click", function () { S.custom.splice(cur.custom, 1); st.set(S); menu(); });
  }
  menu();
})();
