/* Préparation du Hajj ou de l'Omra : budget, épargne mensuelle et liste de contrôle. */
(function () {
  var COSTS = [["Forfait agréé (voyage, hébergement, repas)", 0], ["Visa et frais administratifs", 0], ["Vaccins et visite médicale", 0], ["Tenue d'ihram, valise, chaussures adaptées", 0], ["Argent de poche sur place", 0], ["Dons, sacrifice (hady) si non inclus", 0], ["Cadeaux et imprévus", 0]];
  var CHECK = [
    ["Avant de s'engager", ["Vérifier que l'agence est agréée par les autorités du Sénégal", "Comparer au moins trois offres écrites (ce qui est inclus, dates, hôtels, distance du Haram)", "Ne jamais payer en espèces sans reçu signé", "Régler ses dettes et demander pardon aux personnes lésées", "Laisser une procuration et un testament clair"]],
    ["Documents", ["Passeport valide plus de 6 mois", "Visa et assurance", "Carnet de vaccination (méningite et autres exigées)", "Photocopies des documents, laissées à la famille", "Numéros d'urgence de l'agence et de la délégation"]],
    ["Santé", ["Visite médicale et ordonnances", "Médicaments personnels en quantité suffisante", "Crème solaire, bouchons d'oreille, masque", "Chaussures confortables déjà portées"]],
    ["Pratique spirituelle", ["Apprendre les rites pas à pas (voir le guide Hajj et Omra)", "Mémoriser la talbiya et les invocations essentielles", "Prévoir des heures de lecture du Coran et de dhikr", "S'entraîner à marcher plusieurs kilomètres"]]
  ];
  function monthly(total, months) { return months > 0 ? Math.ceil(total / months) : total; }
  window.TQ_hajj = { monthly: monthly };
  var app = typeof document === "undefined" ? null : document.getElementById("app"); if (!app) return;
  var $ = TQ.$, st = TQ.store("hajj"), S = st.get({ costs: {}, checked: {}, saved: 0, months: 24 });
  S.costs = S.costs || {}; S.checked = S.checked || {};
  var h = '<div class="box"><h3>Budget estimé (FCFA)</h3><p class="muted">Saisissez les montants des offres que vous avez reçues. Rien n\'est envoyé : tout reste sur votre appareil.</p><div class="row">' +
    COSTS.map(function (c, i) { return '<label class="f">' + TQ.esc(c[0]) + '<input type="number" min="0" data-i="' + i + '" value="' + (S.costs[i] || "") + '" inputmode="numeric"></label>'; }).join("") + '</div><div id="tot" class="res"></div></div>' +
    '<div class="box"><h3>Plan d\'épargne</h3><div class="row"><label class="f">Déjà épargné<input id="saved" type="number" min="0" value="' + (S.saved || "") + '" inputmode="numeric"></label><label class="f">Dans combien de mois voulez-vous partir ?<input id="months" type="number" min="1" max="240" value="' + (S.months || 24) + '" inputmode="numeric"></label></div><div id="plan" class="res"></div></div>' +
    '<div class="box"><h3>Liste de contrôle</h3>' + CHECK.map(function (g, gi) { return '<div class="list"><b>' + g[0] + '</b>' + g[1].map(function (t, ti) { var id = gi + "-" + ti; return '<label class="chk"><input type="checkbox" data-c="' + id + '"' + (S.checked[id] ? " checked" : "") + '> ' + TQ.esc(t) + '</label>'; }).join("") + '</div>'; }).join("") + '</div>' +
    '<div class="warn">Les conditions (quotas, âge, accompagnement, vaccins, prix) changent chaque année : vérifiez toujours auprès de l\'organisme officiel du pèlerinage de votre pays avant de payer.</div>';
  app.innerHTML = h;
  function calc() {
    var total = 0; app.querySelectorAll("[data-i]").forEach(function (i) { var v = TQ.val(i); S.costs[i.dataset.i] = v; total += v; });
    S.saved = TQ.val($("#saved")); S.months = Math.max(1, Math.floor(TQ.val($("#months")) || 1)); st.set(S);
    $("#tot").innerHTML = '<small>Total estimé</small><b class="big">' + TQ.cfa(total) + '</b>';
    var rest = Math.max(0, total - S.saved);
    $("#plan").innerHTML = rest ? '<small>Reste à épargner : ' + TQ.cfa(rest) + '</small><b class="big">' + TQ.cfa(monthly(rest, S.months)) + ' par mois</b><small>pendant ' + S.months + ' mois</small>' : '<small>Objectif atteint ou aucun montant saisi.</small>';
  }
  app.addEventListener("input", function (e) { if (e.target.matches("input[type=number]")) calc(); });
  app.addEventListener("change", function (e) { if (e.target.dataset && e.target.dataset.c) { S.checked[e.target.dataset.c] = e.target.checked; st.set(S); } });
  calc();
})();
