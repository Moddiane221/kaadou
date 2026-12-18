/* Calculateur de succession (mirath) : cas courants, école sunnite majoritaire. */
(function () {
  var F = TQ.frac, add = TQ.fadd, mul = TQ.fmul, sub = TQ.fsub, fv = TQ.fval;
  var ZERO = F(0, 1), ONE = F(1, 1);

  /* in: { male: bool (défunt homme), wives, husband, sons, daughters, father, mother, fb, fs, ub }
     out: { rows:[{id,label,count,share:{n,d},each:{n,d},how}], notes:[], awl, radd, unassigned } */
  function calc(i) {
    var rows = [], notes = [];
    var hasChild = i.sons + i.daughters > 0, hasSon = i.sons > 0;
    var spouseCount = i.male ? i.wives : i.husband;
    var sib = i.fb + i.fs + i.ub;
    var fard = {}; // id -> {share, count, label, how}
    function put(id, label, count, share, how) { if (count > 0) fard[id] = { id: id, label: label, count: count, share: share, how: how, fard: true }; }
    var spouseShare = ZERO;
    if (i.male && i.wives > 0) { spouseShare = hasChild ? F(1, 8) : F(1, 4); put("wives", i.wives > 1 ? "Épouses" : "Épouse", i.wives, spouseShare, hasChild ? "1/8 car il y a des enfants" : "1/4 car il n'y a pas d'enfant"); }
    if (!i.male && i.husband > 0) { spouseShare = hasChild ? F(1, 4) : F(1, 2); put("husband", "Époux", 1, spouseShare, hasChild ? "1/4 car il y a des enfants" : "1/2 car il n'y a pas d'enfant"); }
    // mère
    if (i.mother > 0) {
      var m;
      if (hasChild || sib >= 2) m = { s: F(1, 6), how: hasChild ? "1/6 car il y a des enfants" : "1/6 car il y a deux frères et sœurs ou plus" };
      else if (i.father > 0 && spouseCount > 0) { m = { s: mul(F(1, 3), sub(ONE, spouseShare)), how: "1/3 du reste après la part du conjoint (cas dit « des deux Omar »)" }; }
      else m = { s: F(1, 3), how: "1/3 car il n'y a ni enfant ni plusieurs frères et sœurs" };
      put("mother", "Mère", 1, m.s, m.how);
    }
    // père
    var residueHeirs = [];
    if (i.father > 0) {
      if (hasSon) put("father", "Père", 1, F(1, 6), "1/6 car il y a un fils");
      else if (i.daughters > 0) { put("father", "Père", 1, F(1, 6), "1/6, plus le reste (il est héritier par le sang)"); }
    }
    // enfants
    if (!hasSon && i.daughters > 0) put("daughters", i.daughters > 1 ? "Filles" : "Fille", i.daughters, i.daughters === 1 ? F(1, 2) : F(2, 3), i.daughters === 1 ? "1/2 pour une fille seule" : "2/3 pour deux filles ou plus, à partager");
    // germains
    var fullBlocked = hasSon || i.father > 0;
    var fbEff = fullBlocked ? 0 : i.fb, fsEff = fullBlocked ? 0 : i.fs;
    if (!fullBlocked && i.fs > 0 && i.fb === 0 && i.daughters === 0)
      put("fs", i.fs > 1 ? "Sœurs germaines" : "Sœur germaine", i.fs, i.fs === 1 ? F(1, 2) : F(2, 3), i.fs === 1 ? "1/2 pour une sœur seule" : "2/3 pour deux sœurs ou plus, à partager");
    // utérins
    var ubBlocked = hasChild || i.father > 0;
    if (!ubBlocked && i.ub > 0) put("ub", i.ub > 1 ? "Frères et sœurs utérins" : "Frère ou sœur utérin(e)", i.ub, i.ub === 1 ? F(1, 6) : F(1, 3), i.ub === 1 ? "1/6 pour un seul" : "1/3 partagé à parts égales");
    if (i.ub > 0 && ubBlocked) notes.push("Les frères et sœurs utérins n'héritent pas : il y a des enfants ou un père.");
    if (fullBlocked && (i.fb + i.fs) > 0) notes.push("Les frères et sœurs germains n'héritent pas : il y a un fils ou un père.");

    var sum = ZERO; Object.keys(fard).forEach(function (k) { sum = add(sum, fard[k].share); });
    var res = { rows: [], notes: notes, awl: false, radd: false, unassigned: ZERO };
    var asaba = [];
    // héritiers par le sang (résidu)
    if (hasSon) asaba.push({ id: "children", units: i.sons * 2 + i.daughters });
    else if (i.father > 0) asaba.push({ id: "father", units: 1 });
    else if (fbEff > 0 || (fsEff > 0 && i.daughters > 0)) asaba.push({ id: "sib", units: fbEff * 2 + fsEff });

    var rest = sub(ONE, sum);
    if (fv(rest) < -1e-12) {
      res.awl = true; // réduction proportionnelle
      Object.keys(fard).forEach(function (k) { fard[k].share = mul(fard[k].share, F(sum.d, sum.n)); });
      rest = ZERO; asaba = [];
      notes.push("Les parts fixes dépassent le total : on applique la réduction proportionnelle (awl). Chaque part est diminuée dans la même proportion.");
    }
    var out = [];
    Object.keys(fard).forEach(function (k) { out.push(fard[k]); });
    if (rest.n > 0 && asaba.length) {
      var a = asaba[0];
      if (a.id === "children") {
        if (i.sons > 0) out.push({ id: "sons", label: i.sons > 1 ? "Fils" : "Fils", count: i.sons, share: mul(rest, F(i.sons * 2, a.units)), how: "le reste, deux parts pour un fils" });
        if (i.daughters > 0) out.push({ id: "daughters", label: i.daughters > 1 ? "Filles" : "Fille", count: i.daughters, share: mul(rest, F(i.daughters, a.units)), how: "le reste, une part pour une fille" });
      } else if (a.id === "father") {
        if (fard.father) { fard.father.share = add(fard.father.share, rest); fard.father.how = "1/6 plus le reste"; }
        else out.push({ id: "father", label: "Père", count: 1, share: rest, how: "le reste (héritier par le sang)" });
      } else {
        if (fbEff > 0) out.push({ id: "fb", label: fbEff > 1 ? "Frères germains" : "Frère germain", count: fbEff, share: mul(rest, F(fbEff * 2, a.units)), how: "le reste, deux parts pour un frère" });
        if (fsEff > 0) out.push({ id: "fs2", label: fsEff > 1 ? "Sœurs germaines" : "Sœur germaine", count: fsEff, share: mul(rest, F(fsEff, a.units)), how: i.daughters > 0 && fbEff === 0 ? "le reste (avec des filles, la sœur hérite du reste)" : "le reste, une part pour une sœur" });
      }
      rest = ZERO;
    }
    if (rest.n > 0) { // radd
      var baseIds = out.filter(function (r) { return r.id !== "wives" && r.id !== "husband"; });
      if (baseIds.length) {
        var bsum = ZERO; baseIds.forEach(function (r) { bsum = add(bsum, r.share); });
        baseIds.forEach(function (r) { r.share = add(r.share, mul(rest, F(r.share.n * bsum.d, r.share.d * bsum.n))); });
        res.radd = true; notes.push("Il reste une part et il n'y a pas d'héritier par le sang : elle est redistribuée entre les héritiers à part fixe, sauf le conjoint (radd).");
      } else { res.unassigned = rest; notes.push("Il reste " + TQ.ftxt(rest) + " de l'héritage sans bénéficiaire dans les cas pris en charge ici (autres proches, trésor public selon la loi). Demandez conseil à un notaire ou un juge.") }
    }
    res.rows = out.map(function (r) { return { id: r.id, label: r.label, count: r.count, share: r.share, each: mul(r.share, F(1, r.count)), how: r.how }; });
    if (i.father > 0 && i.mother > 0 && !hasChild && spouseCount > 0 && sib < 2) { /* déjà noté dans how */ }
    if (!out.length) notes.push("Aucun héritier dans les cas pris en charge.");
    return res;
  }
  window.TQ_mirath = { calc: calc };
  if (typeof document === "undefined" || !document.getElementById("app")) return;

  var app = document.getElementById("app");
  app.innerHTML =
    '<div class="box"><h3>1. Le défunt</h3><div class="row">' +
    '<label class="f">Le défunt est<select id="sex"><option value="m">un homme</option><option value="f">une femme</option></select></label>' +
    '<label class="f" id="wl">Nombre d\'épouses<input id="wives" type="number" min="0" max="4" value="0" inputmode="numeric"></label>' +
    '<label class="f" id="hl" hidden>Époux vivant<select id="husband"><option value="0">Non</option><option value="1">Oui</option></select></label></div></div>' +
    '<div class="box"><h3>2. Les héritiers vivants</h3><div class="row">' +
    '<label class="f">Fils<input id="sons" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Filles<input id="daughters" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Père<select id="father"><option value="0">Non</option><option value="1">Oui</option></select></label>' +
    '<label class="f">Mère<select id="mother"><option value="0">Non</option><option value="1">Oui</option></select></label>' +
    '<label class="f">Frères germains<input id="fb" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Sœurs germaines<input id="fs" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Frères/sœurs utérins<input id="ub" type="number" min="0" value="0" inputmode="numeric"></label></div>' +
    '<p class="muted">Germain : même père et même mère. Utérin : même mère seulement. Les enfants sont les enfants directs du défunt.</p></div>' +
    '<div class="box"><h3>3. Les biens (en FCFA)</h3><div class="row">' +
    '<label class="f">Valeur totale des biens<input id="estate" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Dettes à payer<input id="debts" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Frais d\'enterrement<input id="funeral" type="number" min="0" value="0" inputmode="numeric"></label>' +
    '<label class="f">Legs (wasiyya) à un non-héritier<input id="will" type="number" min="0" value="0" inputmode="numeric"></label></div></div>' +
    '<div class="btnrow"><button class="solid" id="go" type="button">Calculer le partage</button></div><div id="out" aria-live="polite"></div>' +
    '<div class="warn">Cet outil couvre les cas courants : conjoint, enfants, parents, frères et sœurs. Il ne traite pas les petits-enfants, les grands-parents, les frères et sœurs consanguins ni les oncles. Pour un partage officiel, consultez un notaire ou un juge compétent.</div>';
  var $ = TQ.$;
  function sync() { var m = $("#sex").value === "m"; $("#wl").hidden = !m; $("#hl").hidden = m; }
  $("#sex").addEventListener("change", sync); sync();
  function nint(id) { return Math.max(0, Math.floor(TQ.val($("#" + id)))); }
  $("#go").addEventListener("click", function () {
    var m = $("#sex").value === "m";
    var inp = { male: m, wives: m ? Math.min(4, nint("wives")) : 0, husband: m ? 0 : +$("#husband").value, sons: nint("sons"), daughters: nint("daughters"), father: +$("#father").value, mother: +$("#mother").value, fb: nint("fb"), fs: nint("fs"), ub: nint("ub") };
    var out = $("#out"), r = calc(inp);
    var estate = TQ.val($("#estate")), debts = TQ.val($("#debts")), fun = TQ.val($("#funeral")), will = TQ.val($("#will"));
    var net = Math.max(0, estate - fun - debts), cap = net / 3, w = Math.min(will, cap), after = net - w;
    var h = "";
    if (will > cap) h += '<div class="warn bad">Le legs dépasse le tiers autorisé : il est limité à ' + TQ.cfa(cap) + ' (sauf accord des héritiers).</div>';
    if (estate > 0) h += '<div class="box"><h3>Reste à partager</h3><p>Biens ' + TQ.cfa(estate) + ' − frais ' + TQ.cfa(fun) + ' − dettes ' + TQ.cfa(debts) + ' − legs ' + TQ.cfa(w) + ' = <b>' + TQ.cfa(after) + '</b></p></div>';
    if (r.rows.length) {
      h += '<div class="box" style="overflow-x:auto"><h3>Partage</h3><table><thead><tr><th>Héritier</th><th>Part</th>' + (estate > 0 ? '<th class="n">Montant</th><th class="n">Par personne</th>' : '') + '</tr></thead><tbody>';
      r.rows.forEach(function (x) {
        h += '<tr><td><b>' + TQ.esc(x.label) + (x.count > 1 ? " (" + x.count + ")" : "") + '</b><br><span class="muted">' + TQ.esc(x.how) + '</span></td><td>' + TQ.ftxt(x.share) + '<br><span class="muted">' + TQ.num2(TQ.fval(x.share) * 100) + ' %</span></td>' +
          (estate > 0 ? '<td class="n">' + TQ.cfa(after * TQ.fval(x.share)) + '</td><td class="n">' + TQ.cfa(after * TQ.fval(x.each)) + '</td>' : '') + '</tr>';
      });
      h += '</tbody></table></div>';
    }
    r.notes.forEach(function (n) { h += '<div class="warn">' + TQ.esc(n) + '</div>'; });
    out.innerHTML = h;
    out.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
})();
