/* Page de dons : paiement via PayTech (Orange Money, carte bancaire), traité côté serveur. */
(function () {
  var app = document.getElementById("app"); if (!app) return;
  var $ = TQ.$, amounts = [500, 1000, 2000, 5000, 10000], cur = 1000;
  var q = new URLSearchParams(location.search).get("don");
  var msg = q === "ok" ? '<div class="warn"><b>Merci infiniment !</b> Votre don a bien été reçu. Qu\'Allah accepte votre geste et vous le rende en bien.</div>' : q === "annule" ? '<div class="warn">Le paiement a été annulé. Vous pouvez réessayer quand vous voulez.</div>' : "";
  app.innerHTML = msg +
    '<div class="box"><h3>Choisissez un montant (FCFA)</h3><div class="tabsb" id="amts">' +
    amounts.map(function (a) { return '<button type="button" data-a="' + a + '" aria-pressed="' + (a === cur) + '">' + TQ.num(a) + '</button>'; }).join("") + '</div>' +
    '<label class="f">Ou un autre montant (minimum 100)<input id="free" type="number" min="100" max="2000000" inputmode="numeric" placeholder="ex. 3000"></label>' +
    '<div class="btnrow"><button class="solid" id="pay" type="button">Faire un don</button></div>' +
    '<p class="muted">Paiement sécurisé par PayTech : Orange Money ou carte bancaire. Vous quittez brièvement le site pour payer, puis vous revenez ici. Nous ne voyons jamais vos informations de paiement.</p>' +
    '<div id="err" class="warn bad" hidden role="alert"></div></div>' +
    '<div class="warn">Taqwim est gratuit. Les dons servent à payer l\'hébergement, la relecture des contenus par des personnes de science et le développement de nouveaux outils. Un don est facultatif et n\'est pas une zakat : pour la zakat, versez-la directement à ses bénéficiaires.</div>';
  var b = document.getElementById("amts");
  b.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return;
    cur = +t.dataset.a; $("#free").value = "";
    b.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === t)); });
  });
  $("#free").addEventListener("input", function () { b.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); }); });
  $("#pay").addEventListener("click", function () {
    var free = TQ.val($("#free")), amount = free > 0 ? Math.round(free) : cur, err = $("#err"), btn = $("#pay");
    err.hidden = true;
    if (amount < 100) { err.textContent = "Le montant minimum est de 100 FCFA."; err.hidden = false; return; }
    btn.disabled = true; btn.textContent = "Redirection…";
    fetch("/api/paytech/create", { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "taqwim" }, credentials: "omit", body: JSON.stringify({ amount: amount }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.redirect_url && /^https:\/\//.test(x.d.redirect_url)) { location.href = x.d.redirect_url; return; }
        throw new Error(x.d.error || "Paiement impossible.");
      })
      .catch(function (e) { err.textContent = e.message || "Paiement impossible."; err.hidden = false; btn.disabled = false; btn.textContent = "Faire un don"; });
  });
})();
