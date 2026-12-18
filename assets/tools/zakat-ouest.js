/* Zakat adaptée à l'Afrique de l'Ouest : argent/or/commerce, récoltes, bétail, zakat al-fitr. */
(function () {
  /* ---- bétail ---- */
  function cattle(n) {
    if (n < 30) return null;
    var best = null;
    for (var b = Math.floor(n / 40); b >= 0; b--) {
      var a = Math.floor((n - 40 * b) / 30), left = n - 40 * b - 30 * a;
      if (!best || left < best.left) best = { a: a, b: b, left: left };
    }
    var p = [];
    if (best.a) p.push(best.a + " veau(x) d'un an (tabi')");
    if (best.b) p.push(best.b + " génisse(s) de deux ans (musinna)");
    return p.join(" + ");
  }
  function smallStock(n) { if (n < 40) return null; if (n <= 120) return "1 mouton ou chèvre"; if (n <= 200) return "2 moutons ou chèvres"; if (n <= 399) return "3 moutons ou chèvres"; return Math.floor(n / 100) + " moutons ou chèvres"; }
  function camels(n) {
    if (n < 5) return null; if (n <= 9) return "1 mouton ou chèvre"; if (n <= 14) return "2 moutons ou chèvres"; if (n <= 19) return "3 moutons ou chèvres"; if (n <= 24) return "4 moutons ou chèvres";
    if (n <= 35) return "1 chamelle d'un an (bint makhad)"; if (n <= 45) return "1 chamelle de deux ans (bint labun)"; if (n <= 60) return "1 chamelle de trois ans (hiqqa)";
    if (n <= 75) return "1 chamelle de quatre ans (jadha)"; if (n <= 90) return "2 chamelles de deux ans (bint labun)"; if (n <= 120) return "2 chamelles de trois ans (hiqqa)";
    return "Au-delà de 120 : une chamelle de deux ans par tranche de 40, ou de trois ans par tranche de 50 (voir un savant)";
  }
  window.TQ_zakat = { cattle: cattle, smallStock: smallStock, camels: camels };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var $ = TQ.$;
  var TABS = [["argent", "Argent, or, commerce"], ["recolte", "Récoltes"], ["betail", "Bétail"], ["fitr", "Zakat al-fitr"]];
  app.innerHTML = '<div class="tabsb" id="tabs" role="group" aria-label="Type de zakat">' + TABS.map(function (t, i) { return '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (i === 0) + '">' + t[1] + '</button>'; }).join("") + '</div><div id="pane"></div><div class="warn">La zakat est un acte d\'adoration précis. Ces calculs suivent l\'avis de la majorité des savants ; pour votre situation (dettes, associés, biens mixtes), demandez à une personne de science. Les prix et les poids sont à saisir par vos soins.</div>';
  var pane = $("#pane");
  function box(h) { pane.innerHTML = h; }
  var views = {
    argent: function () {
      box('<div class="box"><h3>Argent, or et marchandises</h3><div class="row">' +
        '<label class="f">Prix d\'un gramme d\'or (FCFA)<input id="gold" type="number" min="0" inputmode="numeric" placeholder="ex. 45000"></label>' +
        '<label class="f">Base du nisab<select id="base"><option value="or">Or : 85 g</option><option value="argent">Argent : 595 g</option></select></label>' +
        '<label class="f" id="silverL" hidden>Prix d\'un gramme d\'argent (FCFA)<input id="silver" type="number" min="0" inputmode="numeric"></label></div>' +
        '<div class="row"><label class="f">Épargne, argent liquide, comptes<input id="cash" type="number" min="0" value="0" inputmode="numeric"></label>' +
        '<label class="f">Or et argent détenus (en grammes, valeur d\'or)<input id="grams" type="number" min="0" value="0" inputmode="numeric"></label>' +
        '<label class="f">Valeur des marchandises à vendre<input id="stock" type="number" min="0" value="0" inputmode="numeric"></label>' +
        '<label class="f">Créances sûres (argent qu\'on vous doit)<input id="recv" type="number" min="0" value="0" inputmode="numeric"></label>' +
        '<label class="f">Dettes à payer prochainement<input id="debt" type="number" min="0" value="0" inputmode="numeric"></label></div>' +
        '<label class="chk"><input type="checkbox" id="hawl" checked> Un an lunaire s\'est écoulé depuis que j\'ai atteint le nisab</label>' +
        '<div class="btnrow"><button class="solid" id="go" type="button">Calculer</button></div></div><div id="out"></div>');
      $("#base").addEventListener("change", function () { $("#silverL").hidden = $("#base").value !== "argent"; });
      $("#go").addEventListener("click", function () {
        var gold = TQ.val($("#gold")), base = $("#base").value, silver = TQ.val($("#silver"));
        var price = base === "or" ? gold : silver;
        if (!price) { $("#out").innerHTML = '<div class="warn bad">Saisissez le prix du gramme (or ou argent) du jour pour calculer le nisab.</div>'; return; }
        var nisab = (base === "or" ? 85 : 595) * price;
        var total = TQ.val($("#cash")) + TQ.val($("#grams")) * gold + TQ.val($("#stock")) + TQ.val($("#recv")) - TQ.val($("#debt"));
        var due = total >= nisab && $("#hawl").checked ? total * 0.025 : 0;
        $("#out").innerHTML = '<div class="res"><small>Biens soumis à la zakat : ' + TQ.cfa(Math.max(0, total)) + ' · Nisab : ' + TQ.cfa(nisab) + '</small><b class="big">' + (due ? TQ.cfa(due) : "Pas de zakat due") + '</b><small>' + (total < nisab ? "Vos biens nets sont inférieurs au nisab." : !$("#hawl").checked ? "Attendez qu\'une année lunaire complète soit passée." : "Taux de 2,5 % sur le total.") + '</small></div>';
      });
    },
    recolte: function () {
      box('<div class="box"><h3>Récoltes (mil, riz, maïs, arachide, fruits secs…)</h3><div class="row">' +
        '<label class="f">Récolte nette (kg)<input id="kg" type="number" min="0" inputmode="numeric"></label>' +
        '<label class="f">Irrigation<select id="irr"><option value="10">Pluie ou crue (10 %)</option><option value="5">Arrosage payant, pompage (5 %)</option><option value="7.5">Les deux, à parts égales (7,5 %)</option></select></label>' +
        '<label class="f">Prix du kg (FCFA, facultatif)<input id="pk" type="number" min="0" inputmode="numeric"></label></div>' +
        '<p class="muted">Nisab : 5 awsuq, soit environ 653 kg de grain (le chiffre varie un peu selon les savants). Pour les hanafites, il n\'y a pas de nisab : la zakat est due dès la première récolte. La zakat est due le jour de la récolte, pas après un an.</p>' +
        '<div class="btnrow"><button class="solid" id="go" type="button">Calculer</button></div></div><div id="out"></div>');
      $("#go").addEventListener("click", function () {
        var kg = TQ.val($("#kg")), rate = +$("#irr").value / 100, pk = TQ.val($("#pk"));
        var due = kg >= 653 ? kg * rate : 0;
        $("#out").innerHTML = '<div class="res"><small>Récolte : ' + TQ.num(kg) + ' kg · nisab : 653 kg</small><b class="big">' + (due ? TQ.num2(due) + " kg" : "Pas de zakat (majorité)") + '</b><small>' + (due && pk ? "Soit environ " + TQ.cfa(due * pk) + "." : kg < 653 ? "Selon l'avis des hanafites, " + TQ.num2(kg * rate) + " kg seraient dus malgré tout." : "") + '</small></div>';
      });
    },
    betail: function () {
      box('<div class="box"><h3>Bétail en pâturage libre</h3><div class="row">' +
        '<label class="f">Animaux<select id="kind"><option value="b">Bovins (vaches, bœufs)</option><option value="s">Ovins et caprins (moutons, chèvres)</option><option value="c">Camélidés</option></select></label>' +
        '<label class="f">Nombre de têtes<input id="n" type="number" min="0" inputmode="numeric"></label></div>' +
        '<p class="muted">La zakat du bétail est due si les animaux paissent librement (sa\'ima) la plus grande partie de l\'année et si la personne les possède depuis un an. Pour du bétail nourri à l\'étable, ou acheté pour la revente, on applique la zakat du commerce (onglet « Argent »).</p>' +
        '<div class="btnrow"><button class="solid" id="go" type="button">Calculer</button></div></div><div id="out"></div>');
      $("#go").addEventListener("click", function () {
        var n = Math.floor(TQ.val($("#n"))), k = $("#kind").value;
        var r = k === "b" ? cattle(n) : k === "s" ? smallStock(n) : camels(n);
        $("#out").innerHTML = '<div class="res"><small>' + TQ.num(n) + ' tête(s)</small><b class="big">' + (r || "Pas de zakat") + '</b><small>' + (r ? "À remettre aux bénéficiaires ou sa valeur selon l'avis de votre école." : "Moins que le seuil.") + '</small></div>';
      });
    },
    fitr: function () {
      box('<div class="box"><h3>Zakat al-fitr</h3><div class="row">' +
        '<label class="f">Nombre de personnes à votre charge<input id="p" type="number" min="1" value="1" inputmode="numeric"></label>' +
        '<label class="f">Aliment de base<select id="w"><option value="2.5">Une mesure (sa\') ≈ 2,5 kg</option><option value="2.4">≈ 2,4 kg</option><option value="3">≈ 3 kg</option></select></label>' +
        '<label class="f">Prix du kg de riz ou mil (FCFA)<input id="pk" type="number" min="0" inputmode="numeric" placeholder="ex. 450"></label></div>' +
        '<p class="muted">Elle est due par chaque musulman pour lui et ceux qu\'il fait vivre, avant la prière de la Korité. Les malikites et plusieurs savants préfèrent donner l\'aliment lui-même ; les hanafites permettent d\'en donner la valeur. Renseignez-vous auprès de votre imam sur la mesure retenue localement.</p>' +
        '<div class="btnrow"><button class="solid" id="go" type="button">Calculer</button></div></div><div id="out"></div>');
      $("#go").addEventListener("click", function () {
        var p = Math.max(1, Math.floor(TQ.val($("#p")))), w = +$("#w").value, pk = TQ.val($("#pk")), kg = p * w;
        $("#out").innerHTML = '<div class="res"><small>' + p + ' personne(s) × ' + w + ' kg</small><b class="big">' + TQ.num2(kg) + ' kg</b><small>' + (pk ? "Soit environ " + TQ.cfa(kg * pk) + " (" + TQ.cfa(w * pk) + " par personne)." : "Saisissez le prix du kg pour obtenir la valeur en FCFA.") + '</small></div>';
      });
    }
  };
  function show(t) { $("#tabs").querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.t === t)); }); views[t](); }
  $("#tabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) show(b.dataset.t); });
  show("argent");
})();
